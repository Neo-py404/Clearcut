// The westbound lane runs from the home garage to the old coast road.
// The campaign owns the journey. Combat uses its own arena and loan inventory.
import {homeGarage,homeCar,board,footprintFree,vehicleClear} from './fleet.mjs';
import {distance} from './habitat.mjs';
import {gateX} from './map.mjs';

export const checkpoint={id:'inver',name:'Inver · Westsperre',x:-214,z:-2.8,alias:'Inver Brücke Zoll Küstenstrasse'};
export {gateX};
export const helipad={x:-23,z:23,heading:-2.11};
export const inverRoster=[5,6,6,7];
export const inverMilestones=[0];
for(const n of inverRoster)inverMilestones.push(inverMilestones.at(-1)+n);
export const inverTotal=inverMilestones.at(-1);
export function readInver(data,scene){
  const cleared=inverMilestones.includes(data?.cleared)?data.cleared:0;
  const seat=data?.inspection;
  return {cleared,foot:scene==='inver'&&data?.foot===true,
    // Foot saves from before the A7 already reached the bridge.
    ...(scene==='inver'&&!cleared&&typeof data?.bridge==='boolean'?{bridge:data.bridge}:{}),
    ...(scene==='inver'&&!cleared&&data?.bridge===false&&Number.isFinite(seat?.lane)&&Number.isInteger(seat.bonus)?
      {inspection:{lane:Math.min(-1.35,Math.max(-6.94,seat.lane)),bonus:Math.max(0,Math.min(20,seat.bonus))}}:{}),
    done:scene==='landing'||(scene!=='inver'&&data?.done===true),extra:data?.extra===true};
}
export const inverRoute=s=>s.rating==='brutal'&&s.film?.scene==='inver';
export const atBarrier=s=>!s.interior&&!s.onRoof&&!s.altitude&&s.x>gateX&&s.x<gateX+16&&Math.abs(s.z)<8.2;
const onGround=s=>!s.interior&&!s.inCar&&!s.jail&&!s.onRoof&&!s.seat&&!s.arrest&&!s.defeat&&!s.climb&&!s.plunge&&
  !s.jumpAge&&!s.swimming&&!s.downhill&&!s.crossing&&!s.skateSession&&!s.onTrain&&!s.busRide&&!s.ferry&&
  !s.swing&&!s.parkRound&&!s.detained&&!s.construction?.operating&&!s.police?.interview&&s.knockedAt==null&&s.health>0;
export const atInver=s=>inverRoute(s)&&onGround(s)&&s.film.inver.foot&&distance(s,checkpoint)<15;
export function missedInver(s){
  return s.rating==='brutal'&&s.film?.scene==='free'&&s.film.chosen==='care'&&!s.film.peaceful&&!s.film.inver?.done&&
    !s.film.reels?.includes('inver');
}
export function canCatchUp(s){
  // Keep the optional offer at the garage. The front door next to it has
  // a 2.35 m interaction zone that includes the taxi drop-off.
  return missedInver(s)&&!s.stars&&onGround(s)&&distance(s,homeGarage)<2.65;
}
export function isRoadCar(s){
  return s.inCar&&['car','coupe','supercar','van','taxi','truck','police'].includes(s.rideType)&&!s.towId;
}
// Cross the painted approach bands to enter. Old saves can already be
// stopped up against the arm. Never take a detour on a bike or on foot.
export const motorwayEntry=s=>inverRoute(s)&&!s.film.ring&&isRoadCar(s)&&atBarrier(s)&&s.x<=checkpoint.x+1&&
  !s.arrest&&!s.detained&&!s.police?.interview&&!s.defeat&&!s.emergency&&s.health>0;
function nearbyCar(s){
  const car=[s.parked,...s.fleet].find(v=>v.vehicleId==='home-car');
  return car&&car.damage<100&&car.fuel!==0&&distance(s,car)<distance(s,homeGarage)+20?car:null;
}
export function inverObjective(s){
  if(!inverRoute(s))return null;
  if(s.film.inver.foot&&!s.inCar){
    return {...checkpoint,label:bridgeLabel(s)};
  }
  if(!isRoadCar(s)){
    const car=!s.interior&&!s.inCar&&nearbyCar(s);
    if(s.stars&&!s.inCar&&!car)return {...homeGarage,label:'Garage gesperrt · Erst Fahndung abschütteln'};
    return car?{x:car.x,z:car.z,id:'inver-car',label:distance(car,homeGarage)<5.7?'Inver · Einsteigen':'Inver · Wieder einsteigen'}:
      {...homeGarage,label:s.inCar?'Aussteigen · Auto holen':'Heimgarage · Auto für Inver'};
  }
  const label=atBarrier(s)?Math.abs(s.speed)>2.6?'A7 · Einfahrt':'Auf die A7':
    distance(s,checkpoint)<44?'Inver · Auffahrt A7':'Nach Inver · A7 West';
  return {...checkpoint,label};
}
function bridgeLabel(s){
  const {bridge,cleared}=s.film.inver;
  return cleared===inverTotal?'Zum Helikopter':s.film.inver.inspection?'Zurück zur Kontrolle':bridge===false?'Auf die A7':'Sperre durchbrechen';
}
export function roadAction(s){
  if(canCatchUp(s))return {id:'inver:late',label:'Fahrt nach Inver',detail:'Tobi · Noch ein Auftrag'};
  if(!inverRoute(s))return null;
  if(motorwayEntry(s)){
    return {id:'exit-car',label:'Auf die A7',detail:'Westkai verlassen · Inver'};
  }
  if(!onGround(s))return null;
  if(atInver(s))return {id:'fight-inver',label:bridgeLabel(s),
    detail:'Inver · '+s.film.inver.cleared+' / '+inverTotal};
  const car=nearbyCar(s);
  if(!s.stars&&car&&distance(car,homeGarage)<5.7&&(distance(s,car)<3.7||distance(s,homeGarage)<5.7))
    return {id:'inver:car',label:'Einsteigen · Inver',detail:'Heimgarage · Westausfahrt',x:car.x,z:car.z};
  if(distance(s,homeGarage)<5.7&&!s.stars)return {id:'inver:car',label:'Auto für Inver holen',detail:'Heimgarage · Westausfahrt'};
  return null;
}

// Use the existing car, even if it was put into storage. Only move it once
// a clear bay has been found. Never strand the player or duplicate ownership.
export function takeRoadCar(s,traffic=[]){
  if(roadAction(s)?.id!=='inver:car')return false;
  const car=[s.parked,...s.fleet,...s.garage].find(v=>v.vehicleId==='home-car')||{...homeCar};
  if(car.underTow || car.burnUntil!=null)return false;
  const {heading}=homeCar;
  const bays=[homeCar,...[-2.8,-4.8,-.6].flatMap(z=>[-44,-50,-38,-55,-32,-65].map(x=>({x,z})))];
  for(const {x,z} of bays){
    if(!footprintFree('car',x,z,heading,s)||!vehicleClear(s,'car',x,z,heading,traffic,car))continue;
    s.garage=s.garage.filter(v=>v!==car);
    s.towId=null;
    if(car.damage>=100){car.damage=40;delete car.crush;}
    Object.assign(car,{x,z,heading,fuel:Math.max(15,car.fuel??100)});
    board(s,car);
    s.westMerge=x===homeCar.x&&z===homeCar.z;
    if(!s.film.inver.cleared)s.film.inver.bridge??=s.film.inver.foot;
    s.film.inver.foot=false;
    s.saveDue=true;
    return true;
  }
  return false;
}

export function reachInver(s){
  if(!inverRoute(s)||!onGround(s)||distance(s,checkpoint)>15)return false;
  if(!s.film.inver.cleared)s.film.inver.bridge??=s.film.inver.foot;
  s.film.inver.foot=true;
  s.aiming=s.scoped=false;
  s.saveDue=true;
  return true;
}

// Prevent a fast car from tunnelling through the arm even at the lowest
// supported frame rate. Reverse and lateral movement remain available.
export function applyBarrier(s,from,extent,fromZ=s.z){
  if(!inverRoute(s)||s.interior||s.onRoof||s.altitude>2)return;
  const dir=from>=gateX?1:-1;
  if((s.x-gateX)*dir>=extent||dir*(from-s.x)<=0)return;
  // Sweep the leading edge, including a diagonal entry from the shoulder.
  const t=Math.max(0,(gateX+dir*extent-from)/(s.x-from));
  const edgeZ=fromZ+(s.z-fromZ)*t;
  if(Math.abs(edgeZ)>7.35+(s.inCar?1:.46))return;
  if(s.inCar&&Math.abs(s.speed)>4){
    s.rideImpact={at:s.time,side:0,force:Math.min(1,Math.abs(s.speed)/28)};
    s.z=s.parked.z=edgeZ;
  }
  s.x=gateX+dir*extent;
  s.speed=0;
  if(s.inCar){s.parked.x=s.x;s.braking=true;}
}

