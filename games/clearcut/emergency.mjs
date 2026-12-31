import { dressWounds } from './injuries.mjs';
import { groundFits, distance, worldHeight } from './habitat.mjs';
import { vacantAt } from './fleet.mjs';
import { sites, placeInside } from './premises.mjs';
import { incidentPoint } from './dispatch.mjs';
import { respondToPlayer } from './dispatch-medical.mjs';
import { terrainHeight } from './island.mjs';
import { changeTrust, trustScore } from './social-credit.mjs';
import { reportIncident } from './living.mjs';

const phases=['street','transfer','surgery','sleep','release'];
export const theatreTime=8.5;
export const atClinic=s=>['surgery','sleep','release'].includes(s.emergency?.phase);
const safeAge=(n,max=24)=>Number.isFinite(n)?Math.max(0,Math.min(max,n)):0;
const cue=(s,text)=>s.events.push({type:'notification',text});

function setPhase(s,phase){
  Object.assign(s.emergency,{phase,since:s.time,confirm:0});
  s.saveDue=true;
}

export function saveEmergency(s){
  const e=s.emergency;
  return e?{phase:e.phase,age:s.time-e.since,elapsed:s.time-e.began,confirm:e.confirm,escaped:e.escaped}:null;
}

export function restoreEmergency(s,raw){
  if(!phases.includes(raw?.phase)||s.health<=0||s.health>=10||s.jail||s.inCar||s.defeat)return;
  if(!['street','transfer'].includes(raw.phase)&&!(s.interior===sites.clinic&&s.unit==='clinic'))return;
  s.emergency={phase:raw.phase,since:s.time-safeAge(raw.age),began:s.time-safeAge(raw.elapsed,48),
    heading:s.heading,confirm:raw.phase==='surgery'?Math.floor(safeAge(raw.confirm,1)):0,escaped:raw.escaped===true};
  s.knockedAt=null;
  s.speed=0;
}

export function needRescue(s){
  // Never interrupt a checkpoint, tutorial or custody sequence. The caller
  // retries as soon as it becomes safe. Zero HP belongs to the defeat timer.
  return s.rating==='brutal' && s.health>0 && s.health<10 && !(s.wreckSurvivor&&s.health===1) && !(s.inCar&&s.parked?.burnUntil) && !s.defeat && !s.plunge &&
    !s.jail && !s.arrest && !s.detained && !s.streetDuelCall && !s.police?.surrender &&
    !s.onTrain && !s.busRide && !s.ferry && !s.crossing && !s.swing && !s.downhill &&
    !s.construction?.operating && !s.shaftMove && !s.storyClip && !s.film.talking && !(s.altitude>2) &&
    ['free','pay','dealer','end','home','landing','profession'].includes(s.film.scene);
}

export function startRescue(s){
  releasePatient(s);
  Object.assign(s,{speed:0,plunge:null,knockedAt:null,vehicleClaim:null,seat:null,climb:null,inRecoveryRoom:false,recoveryStaff:null,
    aiming:false,scoped:false,leap:null,moment:null,jumpAge:0,jumpY:0,skateSession:null,parkRound:null,
    handsetOpen:false,wheelUntil:0,talkTarget:null,doorPuzzle:null,leaning:false,
    emergency:{phase:'street',since:s.time,began:s.time,heading:s.heading,confirm:0},saveDue:true});
}

// Keep the camera below trees, shop valances and rail bridges. In a tight
// street, hold one clear shoulder rather than orbiting through the wreck
// as the driver approaches. A player crawling out can change the sightline.
const rescueShots=new WeakMap();
export function streetRescueLens(s,height,probe,heading,span,rise,mix){
  const {x,z,emergency:e}=s;
  const view=a=>{
    const dx=-Math.sin(a),dz=-Math.cos(a);
    const {limit,ceiling}=probe(x,z,dx,dz,span,rise,height,s);
    let range=limit;
    for(let r=.75;r<limit;r+=.54){
      if(vacantAt(s,x+r*dx,z+r*dz,.27))continue;
      range=Math.max(.45,r-.39);
      break;
    }
    return {a,dx,dz,range,level:Math.min(ceiling,rise),x,z};
  };
  const last=rescueShots.get(e);
  let shot=view(last?.a??heading);
  if(last?shot.range<2.55 && Math.hypot(x-last.x,z-last.z)>.6 :
      shot.range<span-.1 || shot.level<rise){
    // A crash places Milo beside the vehicle. Use the outside shoulder,
    // leaving the aisle beside the door visible for the incoming medic.
    const car=s.parked;
    const side=car&&distance(car,s)<6?Math.sign((car.x-x)*Math.cos(e.heading)-(car.z-z)*Math.sin(e.heading)):0;
    const start=last?.a??e.heading+(side ? .55*side : .32);
    let best=-Infinity;
    for(const offset of [0,-1,1,-2,2,-3,3,-4,4,-5,5,-6,6,-7,7,8]){
      const v=view(start+offset*Math.PI/8);
      const score=v.range-.12*Math.abs(offset);
      if(score>best){best=score;shot=v;}
      if(best>=Math.min(4.05,span))break;
    }
    rescueShots.set(e,shot);
  }
  const {dx,dz,range,level}=shot;
  const lead=mix*Math.min(.84,range*.19);
  return {eye:[x+dx*range,height+level,z+dz*range],aim:[x-dx*lead,height+.44,z-dz*lead]};
}

function crawl(s,e,dt,turn,stride){
  const age=s.time-e.began;
  s.speed=0;
  if(age<.82||s.swimming||s.onRoof||s.interior||e.call?.vehicle?.phase==='treat')return;
  s.heading-=turn*dt*1.6;
  const pace=stride*(.35+.14*Math.sin(age*5.4));
  const x=s.x+Math.sin(s.heading)*pace*dt,z=s.z+Math.cos(s.heading)*pace*dt;
  if(pace&&groundFits(s,x,z,.42)&&vacantAt(s,x,z,.42,s.extraVehicles)){
    s.x=x;s.z=z;s.speed=pace;
  }
}

function evacuate(s,dt,traffic,turn,stride){
  const e=s.emergency,age=s.time-e.since;
  crawl(s,e,dt,turn,stride);
  const call=e.call??={patient:{id:'hero',name:'Milo'},interior:s.interior,unit:s.unit,
    destination:incidentPoint(s),airlift:!!s.onRoof||s.swimming,height:worldHeight(s)};
  if(!s.interior&&call.vehicle?.phase!=='treat')Object.assign(call.destination,{x:s.x,z:s.z});
  s.responders=[];
  s.responseVehicles=[];
  respondToPlayer(s,call,dt,traffic);
  s.siren=call.vehicle&&!s.interior?Math.max(0,1-distance(call.vehicle,s)/65):0;
  // Rooftops, islands and private rooms do not have a street entrance the
  // vehicle can drive onto. Finish as a retrieval team if the route stalls.
  if(call.transported || age>22 ||
     (s.interior&&call.vehicle?.phase==='treat'&&age>6)){
    // A street ambulance shares its carry state with NPC handovers, but
    // the player fades out here. Keep the medic at the bedside until black.
    if(call.transported && call.medic && !call.vehicle?.air)call.medic.pose='kneel';
    s.speed=0;
    s.siren=0;
    setPhase(s,'transfer');
  }
}

export function chooseTreatment(s,choice){
  const e=s.emergency;
  if(e?.phase!=='surgery'||s.time-e.since<1.1)return false;
  if(choice==='stay'){
    e.escaped=false;
    setPhase(s,'sleep');
    return true;
  }
  if(choice!=='leave'||e.cooldown>s.time)return false;
  if(!e.confirm){
    e.confirm=1;
    e.cooldown=s.time+.55;
    s.saveDue=true;
    return true;
  }
  e.escaped=true;
  setPhase(s,'sleep');
  return true;
}

export const fee=s=>Math.min(s.money,s.emergency?.escaped?9:28);

function release(s){
  const escaped=s.emergency.escaped,price=fee(s);
  s.emergency=null;
  s.health=escaped?24:100;
  s.money-=price;
  s.lastTrafficHit=s.time;
  dressWounds(s);
  s.recoverUntil=escaped?s.time+42:0;
  s.speed=0;
  s.life.food=Math.max(65,s.life.food);
  s.life.drink=Math.max(76,s.life.drink);
  s.life.deprived=0;
  s.dizzy=false;
  s.saveDue=true;
  s.cast=null;
  s.inRecoveryRoom=true;
  s.recoveryStaff=null;
  // South-facing aisle beside the bed. The player can leave by walking
  // straight through the real clinic door, not via a hidden menu action.
  Object.assign(s,{x:0,z:1.58,heading:Math.PI,doorAnimation:null});
  cue(s,(escaped?'Vorzeitig entlassen · 42 s humpeln':'Spital Westkai · Entlassen')+
    ' · −$'+price+' · '+s.health+' ♥');
}

export function stepRescue(s,dt,traffic,turn,stride){
  const e=s.emergency;
  s.time+=dt;
  const age=s.time-e.since;
  if(e.phase==='street')evacuate(s,dt,traffic,turn,stride);
  else if(e.phase==='transfer' && age>1.35){
    s.responders=[];
    s.responseVehicles=[];
    e.call=null;
    placeInside(s,sites.clinic,'clinic',{x:0,z:1.58,heading:Math.PI});
    s.doorAnimation=null;
    setPhase(s,'surgery');
  }else if(e.phase==='surgery' && age>theatreTime+(e.confirm?3:0)){
    chooseTreatment(s,'stay');
  }else if(e.phase==='sleep' && age>1.45)setPhase(s,'release');
  else if(e.phase==='release' && age>2.75)release(s);
}

export function emergencyCast(s){
  const phase=s.emergency?.phase;
  if(s.inRecoveryRoom&&s.unit!=='clinic'){
    s.inRecoveryRoom=false;
    s.recoveryStaff=null;
  }
  if(!atClinic(s)&&!s.inRecoveryRoom)return null;
  if(s.inRecoveryRoom&&s.recoveryStaff)return s.recoveryStaff;
  const staff=(id,name,x,z,variant,heading)=>({id,kind:'medic',name,x,z,y:.04,heading,variant,emotion:'neutral',
    adult:true,storyActor:true,visible:true,interior:sites.clinic,unit:'clinic',pose:'work',
    role:'Spital',surgeon:true,treating:phase==='surgery'||phase==='sleep'});
  if(phase==='release'||s.inRecoveryRoom)return s.recoveryStaff??=[staff('doctor','Samira',-1.33,1.32,3,1.98)];
  return [staff('duty','Samira',1.04,2.12,3,1.18),staff('nurse','Luca',3.26,2.24,6,-1.18)];
}

export function carryAction(s){
  if(s.carrying)return {id:'aid:release',label:'Absetzen',detail:'Sicher ablegen',
    alternate:{id:'aid:toss',label:'Wegwerfen',detail:'−5 Social Credits'}};
  if(s.rating!=='brutal'||s.interior||s.inCar||s.aiming||s.onRoof||s.swimming||s.seat||
      s.jumpAge||s.emergency||s.film.scene!=='free')return null;
  for(const id in s.down){
    const e=s.down[id];
    if(e.interior||!e.patient||e.fatal||e.transported||e.until<=s.time||e.vehicle?.phase==='treat'||e.toss?.at>s.time-3||
       e.patient.kind==='police'||e.height>terrainHeight(e.x,e.z)+1||distance(s,e)>1.68)continue;
    return {id:'aid:lift',person:id,label:'Aufheben',detail:e.patient.name||'Verletzte Person',x:e.x,z:e.z};
  }
  return null;
}

// Never pass a patient through a wall or another actor. The landing point is
// authoritative immediately so a checkpoint during the arc is safe to load.
export function tossPatient(s,traffic,people){
  const e=s.down[s.carrying];
  if(!e?.carried||e.transported||s.rating!=='brutal'||s.interior)return false;
  const dx=Math.sin(s.heading),dz=Math.cos(s.heading);
  let landing;
  const start=terrainHeight(s.x,s.z);
  for(let step=1;step<=10;step++){
    const x=s.x+dx*.32*step,z=s.z+dz*.32*step;
    if(!groundFits(s,x,z,.57)||!vacantAt(s,x,z,.57,traffic)||Math.abs(terrainHeight(x,z)-start)>.32||
      people.some(a=>a.visible&&a.id!==s.carrying&&Math.hypot(a.x-x,a.z-z)<.93))break;
    if(step>=6)landing={x,z};
  }
  if(!landing){
    cue(s,'Zu wenig Platz · Drehen oder absetzen');
    return false;
  }
  s.tossAt=s.time;
  s.carrying=null;
  Object.assign(e,landing,{destination:landing,height:terrainHeight(landing.x,landing.z)+.08,heading:s.heading,
    toss:{at:s.time,x:s.x+dx*.22,z:s.z+dz*.22,y:start+1.21},carried:false,helped:true,previousX:undefined,previousZ:undefined});
  // An incident can cost one point by itself and duplicate reports merge.
  // Include either case in the five-point total shown on the action.
  const before=trustScore(s);
  reportIncident(s,'Notruf','Verletzte Person geworfen',Math.max(1,s.stars));
  changeTrust(s,before-trustScore(s)-5);
  cue(s,'Notruf · −'+(before-trustScore(s))+' Social Credits');
  s.saveDue=true;
  return true;
}

export function releasePatient(s,traffic=[]){
  if(!s.carrying)return;
  const e=s.down[s.carrying];
  s.carrying=null;
  if(!e)return;
  e.carried=false;
  const away=[0,.67,-.67,Math.PI/2,-Math.PI/2,Math.PI];
  for(const angle of away){
    const x=s.x+Math.sin(s.heading+angle)*1.2,z=s.z+Math.cos(s.heading+angle)*1.2;
    if(!groundFits(s,x,z,.45)||!vacantAt(s,x,z,.42,traffic))continue;
    Object.assign(e,{x,z,height:terrainHeight(x,z)+.08,destination:{x,z},previousX:undefined,previousZ:undefined});
    break;
  }
  if(!e.helped&&e.medic&&distance(e,e.medic)<4.2&&distance(e,s)>1){
    e.helped=true;
    changeTrust(s,3,'Rettung unterstützt');
  }
  s.saveDue=true;
}

export function carryPatient(s,action,traffic){
  if(action.id==='aid:release'){releasePatient(s,traffic);return;}
  const e=s.down[action.person];
  if(!e||e.fatal||e.transported)return;
  s.carrying=action.person;
  s.aiming=s.scoped=false;
  e.carried=true;
  e.pickup=s.time;
  s.saveDue=true;
}

export function movePatient(s,traffic){
  const e=s.down[s.carrying];
  if(!e||e.transported||s.inCar||s.interior||s.swimming||s.onRoof||s.aiming||s.knockedAt!=null||
      s.time-e.pickup>30){releasePatient(s,traffic);return;}
  Object.assign(e,{x:s.x,z:s.z,height:terrainHeight(s.x,s.z)+.08});
  Object.assign(e.destination,{x:e.x,z:e.z});
}
