// The westbound lane runs from the home garage to the old coast road.
// The campaign owns the journey. Combat uses its own arena and loan inventory.
import {homeGarage,board,footprintFree,vehicleClear} from './fleet.mjs';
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
  return {cleared,foot:scene==='inver'&&data?.foot===true,
    // Foot saves from before the A7 already reached the bridge.
    ...(scene==='inver'&&!cleared&&typeof data?.bridge==='boolean'?{bridge:data.bridge}:{}),
    done:scene==='landing'||(scene!=='inver'&&data?.done===true),extra:data?.extra===true};
}
export const inverRoute=s=>s.rating==='brutal'&&s.film?.scene==='inver';
export const atBarrier=s=>!s.interior&&!s.onRoof&&!s.altitude&&s.x>gateX&&s.x<gateX+16&&Math.abs(s.z)<8.2;
const onGround=s=>!s.interior&&!s.inCar&&!s.jail&&!s.onRoof&&!s.seat&&!s.arrest&&!s.defeat&&!s.climb&&!s.plunge&&
  !s.jumpAge&&!s.swimming&&!s.downhill&&!s.crossing&&!s.skateSession&&!s.onTrain&&!s.busRide&&!s.ferry&&
  !s.swing&&!s.parkRound&&!s.detained&&!s.construction?.operating&&!s.police?.interview&&s.knockedAt==null&&s.health>0;
export const atInver=s=>inverRoute(s)&&onGround(s)&&s.film.inver.foot&&distance(s,checkpoint)<15;
export function missedInver(s){
  return s.rating==='brutal'&&s.film?.scene==='free'&&s.film.chosen==='care'&&!s.film.inver?.done&&
    !s.film.reels?.includes('inver');
}
export function canCatchUp(s){
  return missedInver(s)&&!s.stars&&onGround(s)&&distance(s,homeGarage)<5.7;
}
export function isRoadCar(s){
  return s.inCar&&['car','van','taxi','truck','police'].includes(s.rideType)&&!s.towId;
}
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
    return car?{x:car.x,z:car.z,id:'inver-car',label:'Inver · Wieder einsteigen'}:
      {...homeGarage,label:s.inCar?'Aussteigen · Auto holen':'Heimgarage · Auto für Inver'};
  }
  const label=atBarrier(s)?Math.abs(s.speed)>2.6?'A7 · Einfahrt':'Auf die A7':
    distance(s,checkpoint)<44?'Inver · Auffahrt A7':'Nach Inver · A7 West';
  return {...checkpoint,label};
}
function bridgeLabel(s){
  const {bridge,cleared}=s.film.inver;
  return cleared===inverTotal?'Zum Helikopter':bridge===false?'Auf die A7':'Sperre durchbrechen';
}
export function roadAction(s){
  if(canCatchUp(s))return {id:'inver:late',label:'Fahrt nach Inver',detail:'Tobi · Noch ein Auftrag'};
  if(!inverRoute(s))return null;
  if(isRoadCar(s)&&atBarrier(s)&&Math.abs(s.speed)<=2.6){
    return {id:'exit-car',label:'Auf die A7',detail:'Westkai verlassen · Inver'};
  }
  if(!onGround(s))return null;
  if(atInver(s))return {id:'fight-inver',label:bridgeLabel(s),
    detail:'Inver · '+s.film.inver.cleared+' / '+inverTotal};
  if(distance(s,homeGarage)<5.7&&!s.stars)return {id:'inver:car',label:'Auto für Inver holen',detail:'Heimgarage · Westausfahrt'};
  return null;
}

// Use the existing car, even if it was put into storage. Only move it once
// a clear bay has been found. Never strand the player or duplicate ownership.
export function takeRoadCar(s,traffic=[]){
  if(roadAction(s)?.id!=='inver:car')return false;
  const car=[s.parked,...s.fleet,...s.garage].find(v=>v.vehicleId==='home-car')||
    {vehicleId:'home-car',rideType:'car',damage:0,paint:null,fuel:100};
  const heading=-Math.PI/2;
  for(const z of [-2.8,-4.8,-.6])for(const x of [-44,-50,-38,-55,-32,-65]){
    if(!footprintFree('car',x,z,heading,s)||!vehicleClear(s,'car',x,z,heading,traffic,car))continue;
    s.garage=s.garage.filter(v=>v!==car);
    s.towId=null;
    if(car.damage>=100){car.damage=40;delete car.crush;}
    Object.assign(car,{x,z,heading,fuel:Math.max(15,car.fuel??100)});
    board(s,car);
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
export function applyBarrier(s,from,extent){
  if(!inverRoute(s)||s.interior||s.onRoof||s.altitude>2||Math.abs(s.z)>7.35)return;
  const dir=from>=gateX?1:-1;
  if((s.x-gateX)*dir>=extent||dir*(from-s.x)<=0)return;
  s.x=gateX+dir*extent;
  s.speed=0;
  if(s.inCar){s.parked.x=s.x;s.braking=true;}
}

