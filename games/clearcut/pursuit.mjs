// The special units share the city's physical road, vehicle and foot routing.
// A dispatch report supplies a last known position. No unit can see the player
// through a building, read a fresh location from the map or skip its approach.
import { distance, groundFits } from './habitat.mjs';
import { isRoad } from './map.mjs';
import { usesFuel, vacantAt } from './fleet.mjs';
import { depart, disabled, driveTo, getOut, localDepot, onFoot, policeBay, walkBack } from './dispatch.mjs';
import { trusted, changeTrust } from './social-credit.mjs';

export const wantedNames=['','Kontrolle','Verfolgung','Festnahme','Spezialeinheit','Kettenpanzer'];
export const maxStars=s=>s.rating==='brutal'?5:3;
export function wantedStars(s){
  const cap=maxStars(s), n=Math.min(cap,Math.max(0,s.stars||0));
  return '★'.repeat(n)+'☆'.repeat(cap-n);
}
const tell=(s,text)=>s.events.push({type:'notification',speaker:'Leitstelle',text});
const clip=(n,max)=>Number.isFinite(n)?Math.max(0,Math.min(max,n)):0;
const runTime=45, gap=2.5, maskTime=32;
const freeNight=s=>s.rating==='brutal'&&s.film?.scene==='free'&&!s.jail&&!s.arrest&&!s.detained;

// Count separate violent incidents, not rounds in a burst or several victims
// of the same collision. Lesser offences can never manufacture a fourth star.
export function escalation(s,level,violent=false){
  const v=s.police,night=freeNight(s);
  let next=Math.min(night?5:3,Math.max(0,Math.trunc(level)||0));
  if(!s.stars||v.released){
    v.serious=[];
    v.disguise=null;
  }
  if(violent&&night&&next>=3){
    const hits=(v.serious||[]).filter(t=>s.time-t<runTime);
    if(!hits.length||s.time-hits.at(-1)>=gap)hits.push(s.time);
    v.serious=hits.slice(-5);
    if(hits.length>=3)next=Math.max(next,hits.length>=5?5:4);
  }
  return Math.min(maxStars(s),Math.max(s.stars,next));
}
export function savePursuit(s){
  const v=s.police,m=v.disguise;
  return {serious:(v.serious||[]).filter(t=>s.time-t<runTime).map(t=>s.time-t),
    disguise:m?{id:m.id,top:m.top,remaining:clip(m.until-s.time,maskTime)}:null,
    jam:clip(v.jamUntil-s.time,1.6),rearm:clip(v.rearmAt-s.time,11)};
}
export function restorePursuit(s,data){
  const v=s.police;
  if(Array.isArray(data.serious)){
    const ages=data.serious.slice(-5).filter(t=>Number.isFinite(t)&&t>=0&&t<=Math.min(s.time,runTime)).sort((a,b)=>b-a);
    v.serious=[];
    for(const age of ages)if(!v.serious.length||s.time-age-v.serious.at(-1)>=gap-.001)v.serious.push(s.time-age);
  }
  const m=data.disguise;
  if(m&&typeof m.id==='string'&&/^[\w:.-]{1,85}$/.test(m.id)&&Number.isInteger(m.top)&&m.top>=0&&m.top<=5){
    v.disguise={id:m.id,top:m.top,until:s.time+clip(m.remaining,maskTime)};
  }
  if(s.stars===5){
    v.jamUntil=s.time+clip(data.jam,1.6);
    v.rearmAt=s.time+clip(data.rearm,11);
  }
}

// A slow footstep behind somebody is quieter than a sprint or a raised gun.
// A person can still notice contact. The player sees exactly when the rear
// approach is close enough through the contextual coat action.
export function behind(s,a){
  if(!Number.isFinite(a?.heading)||s.inCar||s.swimming||s.aiming||s.jumpAge||
    Math.abs(s.speed)>4.46||s.time-s.lastShot<1.5)return false;
  return (s.x-a.x)*Math.sin(a.heading)+(s.z-a.z)*Math.cos(a.heading)<-.46*distance(s,a);
}
export const masked=s=>s.rating==='brutal'&&s.stars>0&&s.police?.disguise?.until>s.time;
export function sightRange(s,a,standard){
  if(s.rating!=='brutal'||s.inCar||s.police.surrender||s.police.interview)return standard;
  let range=standard;
  if(masked(s)&&!s.aiming)range*=a.special?.54:.34;
  if(behind(s,a))range=Math.min(range,a.special?5.4:a.rideType?3.7:2.45);
  return Math.max(2.2,range);
}
export function coatAction(s,a){
  if(!s.stars||!freeNight(s)||s.interior||s.onRoof||s.climb||s.onTrain||s.busRide||s.seat||
    s.police.disguise||s.police.surrender||s.police.interview||s.police.released||s.defeat||
    !a?.id||a.kind!=='person'||!a.visible||!a.adult||a.storyActor||a.protected||a.family||
    a.animal||a.responder||a.unhoused||a.teacher||a.crew||a.stall||a.interior||a.contractKind||
    a.fleeUntil>s.time||a.resistUntil>s.time||a.pose==='down'||a.pose==='patient'||a.pose==='fight'||
    s.down?.[a.id]||distance(s,a)>2.85||!behind(s,a))return '';
  return trusted(s)?'Jacke leihen':'Jacke nehmen';
}
export function takeCoat(s,a){
  if(!coatAction(s,a))return false;
  const v=s.police,loan=trusted(s);
  const n=Math.abs(Math.trunc(a.variant||0));
  v.disguise={id:a.id,top:(n*5+Math.floor(n/3))%6,until:s.time+maskTime};
  s.gesture={at:s.time,pose:'work'};
  s.saveDue=true;
  if(loan){
    a.pose='wave';
    a.emotion='happy';
    a.talkUntil=s.time+1.8;
  }else{
    a.emotion='surprised';
    a.talkUntil=0;
    a.fleeUntil=s.time+6;
    changeTrust(s,-4);
  }
  a.emotionAge=0;
  a.reactionUntil=s.time+1.8;
  tell(s,(loan?'Jacke geliehen':'Jacke genommen · −4 SC')+' · 32 s Tarnung. Abstand halten!');
  return true;
}
export function revealCoat(s){
  if(!masked(s))return;
  s.police.disguise.until=s.time;
  s.saveDue=true;
  tell(s,'Tarnung erkannt · Geh in Deckung!');
}
export function pursuitCue(s){
  const v=s.police;
  if(v.jamUntil>s.time&&s.inCar&&usesFuel(s.rideType))return 'Antrieb gesperrt · '+(v.jamUntil-s.time).toFixed(1)+' s';
  const armour=v.armour;
  if(armour?.lock>0)return 'Panzer erfasst dich · '+Math.floor(armour.lock*100)+' %';
  if(masked(s))return 'Getarnt · '+Math.ceil(v.disguise.until-s.time)+' s';
  const car=v.armour?.emergency?v.armour:v.rapid?.emergency?v.rapid:null;
  if(!car||s.interior)return '';
  const observer=car.officer||car;
  if(distance(observer,s)>140)return '';
  return (car.armoured?'Panzer':car.officer?'Agentin':'Einsatzwagen')+' · '+Math.ceil(distance(observer,s))+' m';
}

const specials=[
  {id:'rapid',rank:4,speed:22.3,paint:0x272944,delay:2.35},
  {id:'armour',rank:5,speed:13.7,paint:0x374658,delay:3.75}
];
const chaseable=s=>!s.interior&&!s.onRoof&&!s.swimming&&!s.onTrain&&!s.busRide&&!s.customCast;
function transmit(s,a){
  s.police.lastSeen={x:s.x,z:s.z,time:s.time};
  s.attentionFadesAt=Math.max(s.attentionFadesAt,s.time+9);
  if(masked(s)&&distance(s,a)<5)revealCoat(s);
}

function armouredSweep(s,v,seen,goal,dt){
  // A visible, avoidable lock rather than an instant hit. Smoke, cover or
  // breaking line of sight resets it. The engine cut preserves steering.
  v.bearing=Math.atan2(goal.x-v.x,goal.z-v.z);
  if(!seen||distance(v,s)>27||s.police.rearmAt>s.time||s.police.surrender||!chaseable(s)){
    v.lock=0;
    return;
  }
  v.lock=Math.min(1,(v.lock||0)+dt/(s.difficulty==='easy'?3.4:s.difficulty==='hard'?2.1:2.8));
  if(v.lock<1)return;
  v.lock=0;
  s.police.rearmAt=s.time+11;
  transmit(s,v);
  if(s.inCar&&s.altitude<.8&&usesFuel(s.rideType)){
    s.police.jamUntil=s.time+1.6;
    tell(s,'Antrieb unterbrochen · Lenken bleibt möglich');
  }else{
    revealCoat(s);
    s.attentionFadesAt=Math.max(s.attentionFadesAt,s.time+18);
    tell(s,'Panzer hat deine Position gemeldet');
  }
}

// Stay on the same pavement and keep clear of the spot just searched.
function searchLane(s,a,fix,x,z){
  const dx=x-a.x,dz=z-a.z,len2=dx*dx+dz*dz;
  if(len2<9||isRoad(x,z)||!groundFits(s,x,z,.48))return false;
  const closest=((fix.x-a.x)*dx+(fix.z-a.z)*dz)/len2;
  if(closest>0&&closest<1&&Math.hypot(a.x+dx*closest-fix.x,a.z+dz*closest-fix.z)<2.15)return false;
  let road=isRoad(a.x,a.z);
  for(let n=1;n<=4;n++){
    const u=a.x+dx*n/5,w=a.z+dz*n/5;
    const crossing=isRoad(u,w);
    if(crossing&&!road||!groundFits(s,u,w,.42))return false;
    road=crossing;
  }
  return true;
}

// Search around the last radio fix, never Milo's live position. Once the
// officers reach a dead end, they fan out in different directions instead
// of standing on the hiding place. A new sighting cancels this immediately.
export function searchArea(s,a,fix,seen,dt,traffic){
  if(a.search && (seen||a.search.fix!==fix||s.police.surrender)){
    a.path=null;
    a.search=null;
  }
  if(seen||s.police.surrender||!fix)return false;
  if(!a.search){
    if(distance(a,fix)>3.35)return false;
    a.search={fix,wait:s.time+.83,bearing:a.heading,dir:a.special?-1:1};
    a.path=null;
  }
  const q=a.search;
  if(s.time<q.wait){
    a.pose='phone';
    a.heading=q.bearing+q.dir*.62*Math.sin((q.wait-s.time)*3.8);
    return true;
  }
  if(!q.next){
    // Sample at most eight destinations per stop. The normal walking solver
    // still checks collisions on every segment, including moving traffic.
    for(let i=0;i<8;i++){
      q.bearing+=q.dir*(i===0?1.42:Math.PI/4);
      const radius=i<4?(a.special?9:6.75):4.6;
      const x=fix.x+radius*Math.sin(q.bearing),z=fix.z+radius*Math.cos(q.bearing);
      if(!searchLane(s,a,fix,x,z)||!vacantAt(s,x,z,.48,traffic,a))continue;
      q.next={x,z};
      q.until=s.time+6;
      break;
    }
  }
  if(!q.next||s.time>=q.until||onFoot(s,a,q.next,dt,traffic,2.38,.58)){
    a.pose='phone';
    a.path=null;
    q.next=null;
    q.wait=s.time+1.43;
  }
  return true;
}

function approach(s,v,unit,traffic,dt,{detect,boardAgain,takeIntoCustody,leaveVehicle}){
  if(v.officer&&s.down[v.officer.id]){
    v.officer=null;
    v.abandoned=true;
  }
  if(v.abandoned||v.damage>=100&&!v.officer||v.leaveAt>s.time||disabled(s,v)){
    v.lock=0;
    v.speed=0;
    return;
  }
  const a=v.officer||v;
  const seen=chaseable(s)&&detect(s,a);
  if(seen&&!v.armoured)transmit(s,a);
  const goal=s.police.lastSeen;
  if(!goal)return;
  v.phase=seen?'chase':'search';
  const moving=seen&&s.inCar&&Math.abs(s.speed)>2;
  if(v.officer){
    if(moving||distance(v,goal)>45&&distance(a,goal)>22){
      v.closeSince=null;
      if(v.damage<100)boardAgain(s,v,dt,traffic);
      return;
    }
    if(searchArea(s,a,goal,seen,dt,traffic)){
      v.closeSince=null;
      return;
    }
    const reached=onFoot(s,a,goal,dt,traffic,s.difficulty==='easy'?4.1:s.difficulty==='hard'?6.05:5.25,1.44);
    if(!reached||!seen||!detect(s,a)||s.jumpAge||s.inCar||distance(s,a)>1.8){
      v.closeSince=null;
      if(reached)a.pose='phone';
      return;
    }
    a.pose='talk';
    a.heading=Math.atan2(s.x-a.x,s.z-a.z);
    if(!v.closeSince){
      v.closeSince=s.time;
      tell(s,'Agentin am Zugriff · Geh auf Abstand!');
    }else if(s.time-v.closeSince>2.3)takeIntoCustody(s,a,Math.max(4,s.stars));
    return;
  }
  const parked=driveTo(s,v,goal,dt,traffic,unit.speed,v.armoured?14:8.7);
  if(v.armoured){
    armouredSweep(s,v,seen,goal,dt);
    return;
  }
  if(moving||distance(v,goal)>35||!parked&&(distance(v,goal)>23||v.speed>3.5))return;
  leaveVehicle(s,v,traffic,goal,true);
}

const squad=['Alex','Kim','Bela','Ria','Nico','Eli','Emil','Romy','Leon','Iris'];

// Use the long passenger chassis for ten seats and a real turning circle.
// Each pair exits at clear doors. Never place officers at the suspect.
function deploySquad(s,dt,traffic,{detect,takeIntoCustody}){
  const p=s.police;
  const needed=s.stars>=3&&s.film?.scene==='free'&&!s.customCast&&!p.released&&!p.surrender&&
    !p.interview&&!(p.graceUntil>s.time)&&!!p.lastSeen;
  let v=p.tactical;
  if(!v){
    if(!needed||s.interior||s.swimming||s.onRoof)return;
    if(squad.some((_,slot)=>s.down['tactical-'+slot]))return;
    v={id:'tactical-car',rideType:'bus',tactical:true,paint:0x223e67,crew:[],seats:squad.map((_,i)=>i)};
    // Let the faster specialist unit clear the bay at four and five stars.
    if(!depart(s,v,localDepot(s,policeBay),traffic,s.stars>=4?4.5:2.05))return;
    p.tactical=v;
    tell(s,'Mannschaftswagen unterwegs · Zehn Einsatzkräfte');
  }
  v.door=Math.max(0,v.door-dt);
  if(v.crew.some(a=>a.pose==='down'))v.crew=v.crew.filter(a=>a.pose!=='down');
  v.emergency=needed&&v.damage<100&&(v.seats.length>0||v.crew.length>0);
  const moving=s.inCar&&Math.abs(s.speed)>2;
  const board=!needed||moving&&distance(v,p.lastSeen)>25;
  if(board&&v.damage<100){
    let ready=true;
    for(const a of v.crew){
      a.closeSince=null;
      if(!walkBack(s,v,a,a.door,dt,traffic,4.9))ready=false;
    }
    if(ready&&v.crew.length){
      v.driver=true;
      v.seats.unshift(...v.crew.map(a=>a.slot));
      v.crew=[];
      v.route=null;
      v.leaveAt=s.time+.65;
    }
    if(!needed&&ready&&v.driver&&driveTo(s,v,localDepot(v,policeBay),dt,traffic,16,3.5))v.active=false;
  }
  if(!needed&&(!v.active||distance(v,s)>145&&!s.interior)){
    p.tactical=null;
    return;
  }
  if(needed&&v.driver&&v.damage<100&&!disabled(s,v)){
    const goal=p.lastSeen;
    const near=driveTo(s,v,goal,dt,traffic,21.5,moving?7:15);
    if(!moving&&s.time>=v.leaveAt&&distance(v,goal)<31&&(near||v.speed<3.5)){
      v.speed=0;
      v.driver=false;
      v.phase='deploy';
      v.nextPair=s.time;
      tell(s,'Einsatzkräfte steigen aus · Geh in Deckung!');
    }
  }
  if(needed&&!board&&!v.driver&&v.seats.length&&v.damage<100&&s.time>=v.nextPair){
    for(let i=0;i<2;i++){
      const slot=v.seats[0];
      if(slot==null)break;
      const side=slot%2?1:-1;
      const target={x:v.x+Math.cos(v.heading)*side*5,z:v.z-Math.sin(v.heading)*side*5};
      const id='tactical-'+slot;
      const a=getOut(s,v,{id,name:squad[slot],slot,kind:'police',role:'Polizist',
        special:true,tactical:true,variant:slot%9},traffic,target,v.crew);
      if(!a)break;
      a.door={x:a.x,z:a.z};
      v.crew.push(a);
      v.seats.shift();
    }
    v.nextPair=s.time+.23;
  }
  for(const a of v.crew){
    s.responders.push(a);
    if(!needed||board||s.detained)continue;
    const seen=detect(s,a);
    if(seen)transmit(s,a);
    const goal=p.lastSeen;
    const angle=a.slot*Math.PI/5;
    const radius=s.inCar?3.9:1.55;
    const flank={x:goal.x+Math.sin(angle)*radius,z:goal.z+Math.cos(angle)*radius};
    const clear=groundFits(s,flank.x,flank.z,.38)&&vacantAt(s,flank.x,flank.z,.38,traffic,a);
    const reached=onFoot(s,a,clear?flank:goal,dt,traffic,s.difficulty==='easy'?4.1:s.difficulty==='hard'?6.1:5.3,clear?.32:1.5);
    if(!seen||!reached||s.jumpAge||moving||distance(a,s)>radius+.33||!detect(s,a)){
      a.closeSince=null;
      if(reached)a.pose='phone';
      continue;
    }
    a.heading=Math.atan2(s.x-a.x,s.z-a.z);
    a.pose='talk';
    a.closeSince??=s.time;
    if(s.time-a.closeSince>2.6)takeIntoCustody(s,a,s.stars);
  }
  s.responseVehicles.push(v);
}

export function deployUnits(s,dt,traffic,behaviour){
  const p=s.police;
  for(const unit of specials){
    let v=p[unit.id];
    const needed=s.stars>=unit.rank&&freeNight(s)&&!p.released&&!p.surrender&&!p.interview&&
      !(p.graceUntil>s.time)&&!!p.lastSeen;
    if(!v){
      if(!needed||unit.id==='rapid'&&(s.down?.['rapid-agent']||s.down?.['rapid-partner']))continue;
      v={id:unit.id+'-car',rideType:'police',special:true,armoured:unit.id==='armour',
        armor:unit.id==='armour'?7:3,paint:unit.paint};
      if(!depart(s,v,localDepot(s,policeBay),traffic,unit.delay))continue;
      p[unit.id]=v;
      tell(s,v.armoured?'★★★★★ · Kettenpanzer unterwegs! Versteck dich vor dem Scan.':'Agentin Mira rückt von der Wache aus.');
    }
    v.door=Math.max(0,v.door-dt);
    if(needed){
      v.emergency=!v.abandoned&&v.damage<100;
      approach(s,v,unit,traffic,dt,behaviour);
    }
    else{
      v.lock=0;
      v.closeSince=null;
      if(v.abandoned||v.damage>=100){
        v.emergency=false;
        if(s.interior||distance(v,s)>105)v.active=false;
      }else behaviour.goBack(s,v,dt,traffic);
      if(!v.active){p[unit.id]=null;continue;}
    }
    if(v.officer)s.responders.push(v.officer);
    if(v.partner)behaviour.coverPartner(s,v,dt,traffic);
    s.responseVehicles.push(v);
  }
  deploySquad(s,dt,traffic,behaviour);
}
