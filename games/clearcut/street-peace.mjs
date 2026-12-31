import {changeTrust} from './social-credit.mjs';

// A pair has a home pavement, a genuine reason for disagreeing, and one
// shared settlement per game day. The actors rejoin normal routines when
// a crisis, an injury or the player's intervention ends the exchange.
const rows=[
  {x:8.5,z:-20, people:[['Matti','Rennfahrer'],['Rena','Kurierin']],
    line:'Der Spiegel ist ab. Du bist einfach weitergefahren!',reply:'Okay, wir tauschen die Nummern. Danke.'},
  {x:68.4,z:28, people:[['Pino','Musiker'],['Vito','Koch']],
    line:'Du hast mein Trinkgeld eingesteckt!',reply:'Zwei Schalen. Eine für die Band, eine für die Küche.'},
  {x:-18,z:368.2,people:[['Rico','Filmvorführer'],['Jana','Fotografin']],
    line:'Moment, wir haben beide Platz zwölf!',reply:'Reihe A und Reihe B. Ach, verdammt. Sorry.'}
];

export function disputeResidents(make){
  return rows.flatMap(({x,z,people},index)=>people.map(([name,role],side)=>make(
    'quay-'+index+'-'+side,name,'person',x+(side-.5)*1.14,z+(index===2?0:(side-.5)*.26),
    {local:true,role,dispute:{index,side},personality:side?'trocken':'eilig'}
  )));
}

function safe(s,a){
  return a?.visible&&a.adult===true&&!a.storyActor&&!a.protected&&!a.animal&&!a.family&&
    a.kind==='person'&&a.pose!=='down'&&!(s.down?.[a.id]?.until>s.time)&&
    !a.impact&&!a.counter&&!(a.fleeUntil>s.time||a.resistUntil>s.time||a.bumpUntil>s.time);
}

function settled(s,index){
  const record=s.neighbours?.peace;
  return record?.day===(s.day||1) && !!(record.mask & (1<<index));
}

// Offer only public meeting places. Use the same day mask and actors as
// the street, and never place a marker on a casualty or an active chase.
export function nearestDispute(s,origin=s){
  if(s.rating!=='brutal'||s.film?.scene!=='free'||s.stars||s.arrest||s.jail||s.detained||
      s.defeat||s.customCast||s.streetResistance||s.streetDuelCall)return null;
  let best=null;
  rows.forEach(({x,z,people},i)=>{
    if(settled(s,i)||[0,1].some(k=>s.down?.['quay-'+i+'-'+k]?.until>s.time))return;
    const d=Math.hypot(origin.x-x,origin.z-z);
    if(!best||best.distance>d)best={id:'dispute-'+i,x,z,distance:d,
      name:people[0][0]+' & '+people[1][0],reason:['Blechschaden','Trinkgeld','Kinokarten'][i]};
  });
  return best;
}

export function disputant(s,a,people){
  if(!a?.dispute || !rows[a.dispute.index] || s.rating!=='brutal' || s.film?.scene!=='free' ||
      s.interior || s.stars || s.arrest || s.jail || s.defeat || s.detained || s.customCast ||
      s.streetResistance || s.streetDuelCall || !safe(s,a) || settled(s,a.dispute.index))return null;
  const other=people.find(b=>b.dispute?.index===a.dispute.index&&b.dispute.side!==a.dispute.side);
  if(!safe(s,other)||Math.hypot(other.x-a.x,other.z-a.z)>1.55)return null;
  return other;
}

export function disputePose(s,a,people){
  const other=disputant(s,a,people);
  if(!other || s.talkTarget===other || other.talkUntil>s.time)return false;
  const {index,side}=a.dispute;
  const t=s.time,phase=(t+index*.57)%5.4, turn=phase<2.7?0:1, age=phase%2.7;
  if(!side && !s.inCar && !s.talkTarget && !s.moment && Math.hypot(a.x-s.x,a.z-s.z)<7 &&
      (!a.spokeUntil||t>a.spokeUntil)){
    a.spokeUntil=t+120;
    s.events?.push({type:'subtitle',speaker:a.name,person:a.id,text:rows[index].line});
  }
  a.heading=Math.atan2(other.x-a.x,other.z-a.z);
  a.emotion='angry';
  a.reactionUntil=t+.34;
  a.task='Streit mit '+other.name;
  // Wind-up, strike, recoil and answer. Do not damage an unrelated NPC.
  a.pose=side===turn && age<.32?'punch':side!==turn && age>=.13&&age<.48?'step':
    side===turn||age>.95?'talk':'idle';
  return true;
}

export function settleDispute(s,a,people){
  const other=disputant(s,a,people);
  if(!other || s.inCar || s.onTrain || s.busRide || s.swimming ||
    !(Math.hypot(s.x-a.x,s.z-a.z)<4))return null;
  const index=a.dispute.index, day=s.day||1;
  const journal=s.neighbours??={};
  const mask=journal.peace?.day===day?journal.peace.mask:0;
  journal.peace={day,mask:mask|(1<<index)};
  if(s.journal?.waypoint?.id==='dispute-'+index)s.journal.waypoint=null;
  for(const person of [a,other]){
    person.pose='talk';
    person.heading=Math.atan2(s.x-person.x,s.z-person.z);
    person.talkUntil=s.time+2.1;
    person.task='Wieder versöhnt';
    person.emotion='happy';
    person.emotionAge=0;
    person.reactionUntil=s.time+2.1;
  }
  s.gesture={pose:'wave',at:s.time,duration:.86};
  s.saveDue=true;
  changeTrust(s,6,'Streit geschlichtet');
  return {text:rows[index].reply,emotion:'happy'};
}
