import { beginCustody, cellActors, fileRhythm } from './custody.mjs';
import { beginEscape } from './patrol.mjs';
import { reportIncident } from './living.mjs';
import { cut } from './moments.mjs';
import { recordDispatch } from './story-player.mjs';
import { streetExit, sites } from './premises.mjs';
import { surfaceHeight } from './island.mjs';
import { groundFits } from './habitat.mjs';
import { types, driverSeat } from './fleet.mjs';

const gate=streetExit(sites.jail);
const ramp=x=>Math.max(0,Math.min(x,1));
const smooth=x=>ramp(x)**2*(3-2*ramp(x));
const mix=(a,b,t)=>a+(b-a)*t;
const ground=s=>s.interior?0:surfaceHeight(s.x,s.z);

// Saving at any camera cut commits the booking, without moving the live player
// or replaying the arrest on reload.
export function arrestSave(s) {
  const copy={...s,arrest:null,life:{...s.life},construction:{...s.construction},
    money:s.arrest.lost,events:[],police:{...s.police},parked:{...s.parked},cutMode:'off'};
  beginCustody(copy);
  return copy;
}

function releasePoint(s,officer) {
  if(!s.inCar) return {x:s.x,z:s.z};
  const side=(officer.x-s.x)*Math.cos(s.heading)-(officer.z-s.z)*Math.sin(s.heading)>0?1:-1;
  const width=(types[s.rideType]?.radius??1)+1.22;
  for(const k of [side,-side]) for(const along of [driverSeat(s.parked).z,.34,-.6,1.2]) {
    const x=s.x+width*k*Math.cos(s.heading)+along*Math.sin(s.heading);
    const z=s.z-width*k*Math.sin(s.heading)+along*Math.cos(s.heading);
    if(groundFits(s,x,z,.36)) return {x,z};
  }
  return {x:officer.x,z:officer.z};
}

export function beginArrest(s) {
  if(s.arrest || s.jail) return;
  const source=s.arrestingOfficer || s.police.officer;
  const officer={id:'escort',name:source?.name||'Liv',variant:source?.variant??2,kind:'police',
    adult:true,visible:true,x:source?.x??s.x-1,z:source?.z??s.z,heading:0,pose:'talk',
    emotion:'angry',emotionAge:0,interior:s.interior,unit:s.unit};
  const start={x:s.x,z:s.z},out=releasePoint(s,officer);
  const bearing=Math.atan2(officer.x-out.x,officer.z-out.z);
  const car={id:'escort-car',rideType:'police',visible:true,driver:true,emergency:true,
    door:0,lights:true,speed:0,heading:s.police.heading,x:s.police.x,z:s.police.z};
  s.arrest={age:0,stage:'',start,out,officer,car,bearing,fromCar:s.inCar,
    scores:0,nextTap:0,missed:false,level:s.custodyLevel,
    origin:{x:officer.x,z:officer.z},lost:s.money,hadCar:s.police.active,hidden:false,pose:'surrender'};
  if (s.inCar) {
    Object.assign(s.parked,{x:s.x,z:s.z,heading:s.heading});
    // Stage the escort at the open side of the cabin. Walking in a line
    // from the bumper used to put an officer through the rear seat.
    const fx=Math.sin(s.heading),fz=Math.cos(s.heading);
    const dir=(out.x-start.x)*fz-(out.z-start.z)*fx<0?-1:1;
    const stance={x:out.x-fx*.83-fz*dir*.36,z:out.z-fz*.83+fx*dir*.36};
    if(groundFits(s,stance.x,stance.z,.33)){
      const lead={x:stance.x-fx*1.25,z:stance.z-fz*1.25};
      s.arrest.origin=groundFits(s,lead.x,lead.z,.33)?lead:stance;
      s.arrest.bearing=Math.atan2(stance.x-out.x,stance.z-out.z);
    }
    s.vehicleDoorAt=s.time;
  }
  Object.assign(s,{customCast:true,detained:false,inCar:false,speed:0,aiming:false,scoped:false,towId:null,
    money:0,stars:0,attentionFadesAt:0,arrestingOfficer:null,extraPeople:[officer],
    responders:[],responseVehicles:[],roadblock:null,handsetOpen:false,talkTarget:null,
    seat:null,climb:null,siren:0,report:null,cashDrops:[],openPanel:null,saveDue:true});
  Object.assign(s.police,{active:false,visible:false,officer:null,interview:null,phase:'idle',
    lastSeen:null,released:false,noMoreQuestions:false,light:null,order:null,surrender:null});
  s.life.item='none';
  updateArrest(s,0);
  if(s.arrest.fromCar){
    const heading=s.parked.heading;
    const side=Math.sign((out.x-start.x)*Math.cos(heading)-(out.z-start.z)*Math.sin(heading))||1;
    cut(s,'evicted',officer,{start,vehicle:s.parked,heading,side});
  }
}

// Same pendulum and first three marks as the cell grille. Only the initial
// portrait is playable. Ignoring the offer never adds time to the journey.
const unlockAt=.62,boardAt=3.65;
export function cuffTiming(s) {
  const a=s.arrest;
  if(!a||s.rating!=='brutal'||a.age>=boardAt)return null;
  const time=Math.max(0,a.age-unlockAt);
  const timing=fileRhythm(time,a.scores,.122);
  return {...timing,score:a.scores,left:boardAt-a.age,failed:a.missed,
    ready:!a.missed&&a.age>=Math.max(a.nextTap,unlockAt)};
}
export function slipCuffs(s) {
  const cue=cuffTiming(s);
  if(!cue?.ready)return '';
  const a=s.arrest;
  if(Math.abs(cue.meter-cue.target)>cue.tolerance) {
    a.missed=true;
    cut(s,a.scores===2?'last-link':'cuffs-miss',a.officer);
    return 'miss';
  }
  a.nextTap=a.age+.24;
  if(++a.scores<3)return 'hit';
  // Restore the real ground position and possessions, never the staged
  // transfer car. A new response leaves the depot instead of instant recapture.
  Object.assign(s,{arrest:null,customCast:false,extraPeople:[],extraVehicles:[],
    x:a.out.x,z:a.out.z,heading:a.bearing+Math.PI,money:a.lost,
    custodyLevel:0,lastTrafficHit:s.time,saveDue:true});
  beginEscape(s,Math.max(2,a.level||0),42);
  reportIncident(s,a.officer.name,'Bei der Festnahme entkommen');
  cut(s,'cuffs-out',a.officer);
  recordDispatch(s,'vacant');
  if(s.film.scene==='shelter'&&s.film.hideBy<=s.time)s.film.hideBy=s.time+60;
  if(s.film.scene==='raid'&&s.film.raid){
    Object.assign(s.film.raid,{at:s.time,warned:false,fired:false});
    s.life.item='pistol';
  }
  s.events.push({type:'subtitle',speaker:'Milo',text:'Losgerissen! Die Streife ruft Verstärkung.'});
  return 'free';
}

function title(s,stage,text) {
  if(s.arrest.stage===stage)return;
  s.arrest.stage=stage;
  s.events.push({type:'subtitle',speaker:s.arrest.officer.name,text});
}

function portrait(s,a,t) {
  const {officer:o,bearing:b,out,origin,fromCar}=a;
  const u=Math.sin(b),v=Math.cos(b);
  const step=fromCar?smooth((t-.21)/.8):1;
  a.hidden=fromCar && t<.31;
  a.pose=t<1.04 && fromCar?'walk':t<2.17?'surrender':'cuffed';
  s.x=mix(a.start.x,out.x,step);
  s.z=mix(a.start.z,out.z,step);
  s.heading=b+Math.PI*smooth((t-1.05)/1.04);
  const approach=fromCar?smooth(t/.56):smooth((t-.8)/1.46);
  o.x=mix(origin.x,out.x+u*.83,approach);
  o.z=mix(origin.z,out.z+v*.83,approach);
  o.heading=Math.atan2(s.x-o.x,s.z-o.z);
  o.pose=fromCar?(t<.52?'walk':'work'):t<.8?'talk':t<2.2?'walk':'work';
  o.y=ground(o)+.06;
  a.car.driver=false;
  s.extraVehicles=a.hadCar && !s.interior?[a.car]:[];
  // Shorten the side framing in tight streets instead of placing the lens
  // behind a solid wall. The reverse angle is usually clear at a corner.
  const cx=(out.x+o.x)*.5,cz=(out.z+o.z)*.5;
  if(!a.side){
    let best=0;
    for(const side of [1,-1]) {
      let d=.5;
      while(d<4.8 && groundFits(s,cx+v*d*side,cz-u*d*side,.12,1.6,true))d+=.35;
      if(d>best){best=d;a.side=side*Math.max(1.25,d-.35);}
    }
  }
  const radius=a.side*(1-.22*smooth(t/3.5));
  const y=ground(s);
  a.camera={eye:[cx+v*radius,y+1.9,cz-u*radius],aim:[cx,y+1.05,cz],fov:Math.abs(radius)<2.4?66:46};
  if(t<1.75)title(s,'stop',fromCar?'Motor aus. Steig aus und nimm die Hände hoch.':'Stehen bleiben. Hände hoch!');
  else title(s,'cuffs','Festnahme · '+(s.custodyLevel>=3?11:s.custodyLevel===2?8:6)+' Minuten Haft. $'+a.lost+' werden eingezogen.');
}

export function updateArrest(s,dt) {
  const a=s.arrest;
  if(!a)return;
  s.time+=dt;
  const t=a.age+=dt;
  const {officer:o,car}=a;
  if(t<boardAt) return portrait(s,a,t);
  // Exterior tracking shot on the actual avenue outside the prison. This
  // cut skips travel across the island, never steering through buildings.
  const ride=ramp((t-5.65)/3.7),walk=smooth((t-9.48)/2.05);
  Object.assign(s,{interior:null,unit:'',roomCache:null,doorAnimation:null});
  car.heading=Math.PI/2;
  car.x=gate.x-38*(1-ride)**1.55;
  car.z=-57.15;
  car.speed=15.92*(1-ride)**.55;
  car.braking=ride>.72;
  car.driver=ride<1;
  car.door=smooth((ride-.88)/.12)*(1-smooth(walk*2));
  s.extraVehicles=[car];
  if(t<5.65) {
    title(s,'board','Einsteigen. Vorsicht mit dem Kopf.');
    const elapsed=t-3.65,step=smooth((elapsed-.12)/1.32);
    car.door=smooth(elapsed/.38)*(1-smooth((elapsed-1.47)/.46));
    car.driver=false;
    s.heading=.34;
    s.x=car.x-.85+step;
    s.z=car.z-3.08+step*2.35;
    a.pose=step<.7?'walk':'cuffed';
    a.hidden=step>.91;
    o.visible=elapsed<1.95;
    Object.assign(o,{x:car.x-1.87,z:car.z-3.25+step*1.6,heading:.43+.91*step,
      pose:step<.76?'walk':'talk',interior:null,unit:'',y:ground(s)+.06});
    const y=ground(s);
    a.camera={eye:[car.x-4.55,y+2.29,car.z-5.81+step*.71],aim:[car.x-.29,y+1.02,car.z-1.12],fov:49};
    return;
  }
  o.visible=ride>=1;
  a.hidden=ride<1;
  s.x=car.x;
  s.z=ride<1?car.z:mix(car.z+1.55,gate.z-.4,walk);
  s.heading=0;
  const y=ground(s);
  if(ride<1){
    title(s,'ride','Leitstelle, wir sind mit einer Person auf dem Weg zu Trakt B.');
    s.siren=.44;
    a.camera={eye:[car.x-5+6*ride,y+3.3,car.z-6.8],aim:[car.x+.8,y+1,car.z],fov:49};
  }else{
    title(s,'arrival','Trakt B. Weiter bis zur Tür.');
    s.siren=0;
    a.pose='walk';
    Object.assign(o,{x:s.x-1.03,z:s.z-.35,heading:0,pose:'walk',interior:null,unit:'',y:y+.06});
    a.camera={eye:[gate.x+4.6,y+2.32,gate.z-6.7],aim:[gate.x-.45,y+1.16,s.z],fov:52};
  }
  // Accumulating 20 ms frames can leave the final frame just below 11.72.
  if(t>=11.72-1e-9){
    Object.assign(s,{arrest:null,money:a.lost,extraVehicles:[]});
    beginCustody(s);
    s.extraPeople=cellActors(s);
  }
}
