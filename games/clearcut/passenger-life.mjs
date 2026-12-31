import {busStops,nearestStop} from './map.mjs';
import {trainAt,trainStops} from './island.mjs';
import {south,islandPort} from './outer-islands.mjs';
import {railDelay} from './rail-incident.mjs';
import {changeTrust} from './social-credit.mjs';

const desk=south.desk;
const lostCard={...desk,label:'Ausweis · Fundbüro Süd',name:'Flughafen Süd · Fundbüro'};
const far=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const clamp=x=>Math.min(1,Math.max(0,x));
const doors=(s,t)=>s.onTrain?!!t.stop:!!s.busRide?.atStop;
const boarded=s=>!s.cab&&(s.busRide||s.onTrain||s.metro?.ride);
const destination=b=>busStops.find(stop=>stop.id===b.to);
export function linePlatform(b){
  if(!b)return null;
  if(!b.atStop)return destination(b);
  const pad=nearestStop(b);
  return far(pad,b)<14?pad:null;
}
const hints=[
  'Der Pilot in Nordlicht sucht noch Hilfe am Gepäckband.',
  'Auf Möwenholm steht ein Bauplatz leer. Material liegt am Strand.',
  'Im Süden treffen sich M1 und M5. Vom Ausgang siehst du den Check-in.',
  'Erst paddeln, dann fliegen? In Nordlicht liegt ein Jetski am Südufer.'
];

// One optional favour shared by all three lines. No automatic interruption,
// no reroll on boarding, no replacement of a pinned route or a requested stop.
export function passengerOffer(s,action){
  if(s.onTrain&&!s.cab&&s.rating==='brutal'&&!s.alighting&&s.time-s.transitAt>2&&!s.railDetain&&action){
    const options=[];
    if(!s.railThreat)options.push({id:'rail:threat',label:'Fahrgäste bedrohen',detail:'Bahnpolizei wird alarmiert'});
    if(s.life.pistol&&s.life.ammo>0&&s.time>=s.inspectAt-2)options.push({id:'rail:inspector',label:'Kontrolleur beschiessen',detail:'Festnahme am nächsten Halt'});
    if(options.length)action={...action,more:options};
  }
  if(!action||action.alternate||!boarded(s)||s.metro?.guest||s.stars||
    s.onTrain&&action.id!=='rail:request'||s.busRide&&action.id!=='bus:halt'||
    s.metro?.ride&&action.id!=='metro:ride'||s.time-s.passengerAt<3){
      if(action?.more?.length&&!action.alternate){const [alternate,...more]=action.more;return {...action,alternate,more};}
      return action;
    }
  const ask=!s.passengerPass;
  const label=ask?'Sami · Fundstück':s.passengerPass===1?'Sami · Wohin?':'Sami · Reisetipp';
  return {...action,alternate:{id:'rider:ask',label,detail:ask?'Zum Fundbüro · $34':'Unterwegs'}};
}
export function handInOffer(s,action){
  if(s.passengerPass!==1||!action?.id.startsWith('island:')||far(s,desk)>4)return action;
  const {alternate,more,...next}=action;
  return {id:'rider:return',x:desk.x,z:desk.z,label:'Ausweis abgeben',detail:'Fundbüro · $34',
    alternate:next,more:[alternate,...(more||[])].filter(Boolean)};
}
export function lostCardGoal(s){
  return s.passengerPass===1&&!boarded(s)&&!s.interior&&!s.inCar&&!s.swimming&&!s.crossing&&!s.ferry&&
    !s.onTrain&&islandPort(s.x,s.z)===south?lostCard:null;
}
export function usePassenger(s,id){
  if(id==='rider:return'&&s.passengerPass===1&&far(s,desk)<=4&&!s.interior){
    s.passengerPass=2;
    if(s.journal.waypoint?.name===lostCard.name)s.journal.waypoint=null;
    s.money+=34;
    changeTrust(s,3,'Ehrlicher Finder');
    s.events.push({type:'subtitle',speaker:'Fundbüro',text:'Danke! Der Pilot hat schon das ganze Terminal abgesucht. Hier ist dein Finderlohn.'});
    s.saveDue=true;
    return;
  }
  if(id!=='rider:ask'||!boarded(s))return;
  s.passengerAt=s.time;
  let text;
  if(!s.passengerPass){
    s.passengerPass=1;
    s.saveDue=true;
    text='Ein Pilotenausweis unter dem Sitz! Gib ihn am Check-in vom Flughafen Süd ab.';
  }else if(s.passengerPass===1){
    text=s.onTrain?'Steig am Flughafen Süd aus. Das Fundbüro ist am Check-in.':
      'M1 oder M5 zum Flughafen, dann geradeaus zum Check-in. Es gibt $34 Finderlohn.';
  }else{
    s.passengerTip=((s.passengerTip??-1)+1)%hints.length;
    text=hints[s.passengerTip];
  }
  if(s.passengerPass===1&&!s.journal.waypoint)s.journal.waypoint={...lostCard};
  s.events.push({type:'subtitle',speaker:'Sami',text});
}

// Reuse seating and gait rigs. Turning is relative to the moving car, never
// world yaw. Nodding and a raised forearm do not detach feet from their seat.
export function riderAct(s,actor,side,index,host,arriving){
  if(actor.pose!=='sit'||actor.kind==='player')return actor;
  const age=s.time-s.passengerAt;
  const talking=host&&age>=0&&age<3;
  const cue=Math.sin(s.time*1.28+index*2.7),look=arriving ? .58 : clamp((cue-.54)*2);
  const tilt=Math.sin(s.time*3.39+index*.2)*.042*clamp(Math.abs(s.speed||0)/7+(s.metro?.ride ? .23 : 0));
  if(talking){
    actor.emotion='happy';
    actor.emotionAge=age;
  }
  if(host)actor.name='Sami';
  const reply=talking?clamp(age*4)*clamp((3-age)*3):0;
  actor.ridePose=joints=>{
    const {chest,head,arm1}=joints;
    if(!chest||!head)return;
    chest.roll+=tilt;
    chest.yaw+=side*(.12*look+.21*reply);
    head.yaw+=side*(.31*look+.46*reply);
    if(reply)head.pitch+=reply*.13*Math.sin(age*10);
    if(arm1&&reply){arm1.pitch-=reply*(1.26+.28*Math.sin(age*6));arm1.roll-=.24*reply;}
  };
  return actor;
}
export function serviceBoard(s){
  if(s.railDeck){
    const p=trainStops.find(a=>a.id===s.railDeck.id);
    return {hint:p.title+' · '+(s.railTicket?'Billet ✓':'Ohne Billet · $50 Busse'),color:'#ffc769',ratio:clamp(s.railDeck.progress/30)};
  }
  if(!s.busRide&&!s.onTrain)return null;
  const b=s.busRide,t=s.onTrain?trainAt(s.time+(s.railOffset||0)):null;
  const color=b?'#50e4c4':'#ffc769',name=b?'8':'Inselbahn';
  if(t&&s.railApproach)return {hint:t.next.title+' · Einfahrt',color,ratio:clamp(1-t.remaining/s.railApproach)};
  const repair=Math.ceil(railDelay(s));
  if(t&&repair&&!t.stop)return {hint:'Reparatur · '+repair+' s',color:'#ff856c',ratio:1-repair/28};
  if(doors(s,t)){
    const left=t?t.remaining:b.leaveAt-s.time;
    // On arrival b.to already points to the following stop. Only show
    // the current pavement, never label a drop-off with the next district.
    const stop=t?t.stop:linePlatform(b);
    const where=stop?.title||'Zwischenhalt';
    return {hint:where+' · Aussteigen '+Math.max(0,Math.ceil(left))+' s',color,
      ratio:left/(t?10:b.dwell||5),busStop:t?null:stop};
  }
  const end=t?t.next:destination(b);
  if(!end)return null;
  const value=t?Math.ceil(t.remaining)+' s':Math.round(far(b,end))+' m';
  const previous=t&&trainStops[(trainStops.indexOf(end)+trainStops.length-1)%trainStops.length];
  const ratio=t?1-t.remaining/previous.duration:1-far(b,end)/Math.max(1,b.legLength||290);
  const ending=b?.requested||s.stopRequested||s.railExit===end.id;
  return {hint:(ending?'Halt ✓':name)+' → '+end.title+' · '+value,color,ratio,busStop:t?null:end};
}
