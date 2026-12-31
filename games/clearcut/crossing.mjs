import { inAlps, alpineWater } from './alpen.mjs';
import { cut } from './moments.mjs';
import { ferryStops, cableStops, tramStops, tramDistance, trackAt, cableAt, separation, isAcross, waterStops, waterLine, waterPose } from './licht-routes.mjs';
import { groundFits } from './habitat.mjs';
import { vacantAt } from './fleet.mjs';
import {airports} from './outer-islands.mjs';
import {flightDuration,flightPose} from './island-flights.mjs';

const line = {strait:ferryStops,tram:tramStops,cable:cableStops,water:waterStops,flight:airports};
const names = {strait:'Schnellfähre',tram:'Hochbahn L',cable:'Gipfelbahn',water:'Wasserbus',flight:'Inselflug'};
const range=mode=>mode==='tram'?3.8:mode==='water'?3.6:4.3;
export const nearPlatform = s=>tramStops.find(p=>separation(s,p)<=3.8);
export function travelBlock(s){
  if(s.downhill)return 'Steig zuerst vom Mountainbike ab.';
  if(s.parkRound)return 'Beende zuerst die Runde im Park.';
  if(s.crossing)return 'Du bist bereits unterwegs.';
  if(s.stars || s.police?.interview || s.jail || s.arrest || s.detained)return 'Warte, bis die Fahndung vorbei ist.';
  if(s.defeat || s.knockedAt!=null || s.plunge || s.escapeRoute)return 'Komm zuerst wieder auf die Beine.';
  if(s.interior)return 'Geh zuerst nach draussen.';
  if(s.inCar)return 'Steig zuerst aus.';
  if(s.swimming||s.seat||s.onRoof||s.climb||s.swing||s.jumpAge||s.wheelUntil>s.time||s.vehicleClaim||
    s.ferry||s.onTrain||s.busRide||s.construction?.operating||s.skateSession)return 'Geh zuerst auf festen Boden.';
  if(s.trialIndex!==null || s.journeys?.active || s.profession?.active || s.coast?.active ||
    !['free','shift','end'].includes(s.film.scene))return 'Schliesse zuerst deinen aktuellen Einsatz ab.';
  if(s.activities?.active?.until || s.activities?.active?.end)return 'Beende zuerst die Zeitaufgabe.';
  return '';
}

export function crossingAction(s){
  if(s.crossing){
    const {to,mode,duration,elapsed}=s.crossing;
    if(mode==='flight')return elapsed<4?null:{id:'cross:arrive',label:'Landung vorziehen',detail:to.name+' · '+Math.ceil(duration-elapsed)+' s',ride:names[mode]};
    return {id:'cross:arrive',label:'Fahrt abkürzen',detail:to.name+' · '+Math.ceil(duration-elapsed)+' s',ride:names[mode]};
  }
  if(s.interior||s.inCar||s.jumpAge||s.onRoof||s.swing||s.swimming||s.seat||s.x> -255)return null;
  const limit=travelBlock(s);
  for(const [mode,stops] of Object.entries(line)){
    if(mode==='flight')continue; // A separate check-in issues the boarding pass.
    const index=stops.findIndex(p=>separation(p,s)<range(mode));
    if(index<0)continue;
    const p=stops[index];
    const label=mode==='water'?'Wasserbus · Ziel wählen':mode==='tram'?'Hochbahn · Ziel wählen':mode==='cable'?(index?'Ins Tal fahren':'Zum Gipfel fahren'):
      index?'Nach Westkai':'Nach Lichtbrück';
    return {id:'cross:'+mode,x:p.x,z:p.z,label,detail:limit||names[mode]+' · kostenlos',disabled:!!limit};
  }
  return null;
}

export function crossingRideTime(mode,from,to){
  if(mode==='flight')return flightDuration(from,to);
  if(mode==='water')return waterLine(from,to).duration;
  if(mode==='tram')return 3+Math.abs(tramDistance(from,to))/19;
  return mode==='strait'?17:34;
}

function makeRide(mode,from,to){
  if(!from || !to || from===to || !Object.hasOwn(line,mode)||!line[mode].includes(from)||!line[mode].includes(to))return null;
  const delta=mode==='tram'?tramDistance(from,to):0;
  const duration=crossingRideTime(mode,from,to);
  return {mode,from,to,elapsed:0,phase:0,delta,duration,y:0};
}

function updatePose(s){
  const r=s.crossing;
  const t=r.phase=Math.min(1,r.elapsed/r.duration);
  const f=t*t*(3-2*t);
  let p;
  if(r.mode==='flight'){
    p=flightPose(r);
    r.pitch=p.pitch;
    r.roll=p.roll;
  }else if(r.mode==='water'){
    p=waterPose(waterLine(r.from,r.to),t);
  }else if(r.mode==='strait'){
    const west=r.from===ferryStops[0], dir=west?-1:1;
    p={x:west?-277-196*f:-473+196*f,z:16+Math.sin(f*Math.PI)*13,
      heading:Math.atan2(dir*196,Math.PI*13*Math.cos(f*Math.PI)),y:.42+.075*Math.sin(s.time*1.9)};
  }else if(r.mode==='cable'){
    const down=r.to===cableStops[0];
    p=cableAt(down?1-f:f);
    if(down)p.heading+=Math.PI;
  }else{
    const tEase=.5*(f+t);
    p=trackAt(r.from.s+r.delta*tEase);
    if(r.delta<0)p.heading+=Math.PI;
  }
  Object.assign(s,{x:p.x,z:p.z,heading:p.heading,speed:0,aiming:false,swimming:false});
  r.y=p.y;
}
function arrive(s,traffic){
  const {to,mode}=s.crossing;
  let landing=null;
  for(const radius of [0,1.5,2.5,4,6,10]){
    for(let i=0;i<12;i++){
      const a=to.heading+i*Math.PI/6, x=to.x+Math.sin(a)*radius, z=to.z+Math.cos(a)*radius;
      if(groundFits(s,x,z,.47)&&vacantAt(s,x,z,.47,traffic)){landing={x,z};break;}
    }
    if(landing)break;
  }
  if(!landing)return false;
  Object.assign(s,landing,{heading:to.heading+(mode==='tram'?2.18:0),crossing:null,speed:0,lastTrafficHit:s.time,saveDue:true});
  if(mode==='flight')s.islands.flights++;
  else if(s.voyage){
    const v=s.voyage;
    v.trips[mode]++;
    if(!v.visited.includes(to.id))v.visited.push(to.id);
    if(mode==='strait'&&to===ferryStops[1])v.introduced=true;
  }
  if(s.journal?.waypoint && separation(to,s.journal.waypoint)<6)s.journal.waypoint=null;
  if(mode==='cable'&&to===cableStops[1]){
    cut(s,'cable-car',null,{heading:Math.atan2(96,-286)});
    s.scenicStop=to.id;
  }else if(mode==='tram')cut(s,'tram');
  else if(mode==='water'||mode==='strait')cut(s,'ferry');
  s.events.push({type:'notification',text:to.name+' · Angekommen'});
  return true;
}
export function boardCrossing(s,mode,destination,shuttle=false) {
  if(travelBlock(s)||!Object.hasOwn(line,mode))return false;
  const stops=line[mode];
  const from=mode==='strait'&&shuttle ? stops[Number(isAcross(s))] :
    stops.find(p=>separation(s,p)<range(mode));
  const to=destination?stops.find(p=>p.id===destination):mode==='tram'||mode==='water'?null:stops.find(p=>p!==from);
  const ride=makeRide(mode,from,to);
  if(!ride)return false;
  if(mode==='flight'&&(s.islands?.from!==from.id||s.islands?.to!==to.id))return false;
  if(mode==='strait'&&isAcross(s)&&inAlps(s.x,s.z)&&alpineWater(s.x,s.z))return false;
  if(s.journal.waypoint&&separation(from,s.journal.waypoint)<4)s.journal.waypoint=null;
  Object.assign(s,{crossing:ride,aiming:false,scoped:false,gesture:null,swimming:false,saveDue:true});
  updatePose(s);
  s.events.push({type:'subtitle',speaker:names[mode],text:'Nächster Halt · '+ride.to.name+
    (mode==='cable'?ride.to===cableStops[1]?' · 372 m über dem Meer':' · Zurück zum Talweg':'')});
  return true;
}
export function useCrossing(s,id,traffic=[]){
  const action=crossingAction(s);
  if(!action||action.id!==id||action.disabled)return false;
  const mode=id.slice(6);
  if(mode==='arrive')return arrive(s,traffic);
  if(mode==='tram'){s.openPanel='railway';return true;}
  if(mode==='water'){s.openPanel='waterbus';return true;}
  return boardCrossing(s,mode);
}
export function stepCrossing(s,dt,traffic=[]){
  const ride=s.crossing;
  if(!ride)return;
  ride.elapsed=Math.min(ride.duration,ride.elapsed+dt);
  updatePose(s);
  if(ride.phase===1)arrive(s,traffic);
}
export function crossingSave(s) {
  const r=s.crossing;
  return r?{mode:r.mode,from:r.from.id,to:r.to.id,elapsed:r.elapsed}:null;
}
export function resumeCrossing(s,data) {
  if(!data || !Object.hasOwn(line,data.mode) || !Number.isFinite(data.elapsed)||travelBlock(s))return;
  const stops=line[data.mode], from=stops.find(p=>p.id===data.from),to=stops.find(p=>p.id===data.to);
  const ride=makeRide(data.mode,from,to);
  if(!ride||separation(from,s)>5||data.elapsed<0||data.elapsed>ride.duration)return;
  ride.elapsed=data.elapsed;
  s.crossing=ride;
  updatePose(s);
}
