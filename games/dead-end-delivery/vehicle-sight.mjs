import { types, bodyDistance, applyVehicleHit, hasCabin } from './fleet.mjs';
import { groundFits, worldHeight } from './habitat.mjs';
import { terrainHeight } from './island.mjs';
import { aimHeight } from './focus.mjs';
import { railReach, trainRay } from './rail-incident.mjs';
import { aircraftRay, strikeAircraft } from './searchlight.mjs';

const windowArms=['pistol','compact','mg'];
const impactPower={pistol:23,compact:29,mg:21,sniper:61};
export const roadVehicle=s=>!!s.inCar&&hasCabin(s.rideType);
export const windowWeapon=s=>windowArms.includes(s.life?.item)&&s.life[s.life.item]?s.life.item:windowArms.find(id=>s.life?.[id]);
export function canLean(s){
  return roadVehicle(s)&&s.rating==='brutal'&&s.life?.unlocked&&!!windowWeapon(s)&&!s.interior&&
    !s.arrest&&!s.defeat&&!s.jail&&!s.police?.interview&&!s.rideView&&!(s.wheelUntil>s.time)&&!s.onTrain&&!s.busRide;
}
export const leaning=s=>!!s.leaning&&s.aiming&&canLean(s)&&windowArms.includes(s.life.item);
export function leaveWindow(s) {
  if(s.leaning)s.aiming=s.scoped=false;
  s.leaning=false;s.windowYaw=0;s.windowSide=0;
}
export function enterWindow(s,yaw=0){
  if(!canLean(s))return false;
  s.life.item=windowWeapon(s);
  s.handItem=s.supplyUse=null;
  s.aiming=s.leaning=true;
  s.scoped=false;
  // Choose a window on entry. Tiny corrections near the bonnet must never
  // teleport the camera and tracer to the far side of the vehicle.
  s.windowSide=Math.sin(yaw)<-.02?-1:1;
  s.windowYaw=s.windowSide*Math.acos(Math.cos(yaw));
  return true;
}
// The arc from bumper to bumper is continuous past ±pi. Deliberately
// changing windows mirrors the view around the car's direction of travel.
export function panWindow(s,delta=0,swap=false){
  if(!leaning(s))return 0;
  const side=s.windowSide||1;
  const angle=Math.max(-.033,Math.min(Math.PI+.033,(s.windowYaw+delta)*side));
  s.windowSide=swap?-side:side;
  return s.windowYaw=s.windowSide*angle;
}
// Unlike a walking actor, the driver's look direction and the chassis direction
// are independent. Use this same origin for the camera, tracers and hit tests.
export function firingPoint(s) {
  if(!leaning(s))return s;
  const yaw=s.windowYaw||0;
  const side=(types[s.rideType].radius+.47)*(s.windowSide||1);
  const forward={truck:1.31,bus:2.72,fire:2.11,van:.39,ambulance:.88}[s.rideType]??0;
  const sn=Math.sin(s.heading),cs=Math.cos(s.heading);
  const x=s.x+cs*side+sn*forward,z=s.z-sn*side+cs*forward;
  return {x,z,heading:s.heading+yaw};
}
export const vehicleRange=s=>({sniper:190,mg:68,compact:58})[s.life?.item]||28;
export const vehicleIntegrity=v=>Math.max(0,100-Math.ceil(v?.damage||0));
function roof(type){
  return ['truck','bus','fire','ambulance'].includes(type)?3.05:type==='van'?2.15:
    type==='skate'?.34:['bike','motorcycle'].includes(type)?1.3:1.78;
}
export function sightVehicles(s,traffic=[]){
  const cars=[];
  const seen=new Set();
  function include(v){
    if(!v||v.visible===false||!types[v.rideType]||!Number.isFinite(v.x)||!Number.isFinite(v.z))return;
    const key=v.vehicleId||v.id||v;
    if(s.inCar&&(v===s.parked||s.vehicleId&&key===s.vehicleId))return;
    if(!seen.has(key)){cars.push(v);seen.add(key);}
  }
  include(s.parked);
  for(const v of s.fleet||[])include(v);
  for(const v of traffic)if(v.kind==='car'||!v.kind)include(v);
  for(const v of s.responseVehicles||[])include(v);
  if(s.police?.active)include(s.police);
  for(const v of s.extraVehicles||[])include(v);
  return cars;
}
// Cull by the swept capsule before walking the ray. In an empty street an
// idle reticle never samples terrain at all. A protected pedestrian blocks it.
export function traceStreet(s,people=[],traffic=[],includeScenery=false){
  if(s.interior||s.inCar&&!leaning(s))return null;
  const from=firingPoint(s),dx=Math.sin(from.heading),dz=Math.cos(from.heading);
  const candidates=[],limit=vehicleRange(s);
  let furthest=includeScenery?limit:0;
  for(const v of sightVehicles(s,traffic)){
    const x=v.x-from.x,z=v.z-from.z;
    const along=x*dx+z*dz,body=types[v.rideType],half=body.axle+body.radius;
    if(along+half<.2 || along-half>limit || Math.abs(x*dz-z*dx)>half)continue;
    candidates.push({v,body:Number.isFinite(v.heading)?v:{...v,heading:0},radius:body.radius,min:along-half,max:along+half});
    furthest=Math.max(furthest,Math.min(limit,along+half));
  }
  if(!furthest&&!s.police?.air&&!railReach(s,from,limit))return null;
  const precise=Number.isFinite(s.aimPitch),base=worldHeight(s);
  const height=precise?aimHeight(s,0,base):base+1.15;
  const dy=precise?aimHeight(s,1,base)-height:0;
  const rail=trainRay(s,from,dx,dz,limit,height,dy);
  // The patrol circles 40–52 metres out. Keep the shorter ground range
  // for sidearms but let a manually elevated shot reach the flight path.
  const air=aircraftRay(s,from,dx,dz,Math.max(80,limit),height,dy);
  if(air)furthest=Math.max(furthest,air.distance);
  if(rail)furthest=Math.max(furthest,rail.distance);
  if(!furthest)return null;
  const blockers=[];
  for(const actor of people){
    if(!actor.visible||actor.interior||actor.pose==='down'||actor.id==='hero')continue;
    const ax=actor.x-from.x,az=actor.z-from.z;
    const d=ax*dx+az*dz;
    if(d<.12||d>furthest||Math.abs(ax*dz-az*dx)>.55)continue;
    const hitY=precise?aimHeight(s,d,base):base+1.15;
    const foot=actor.y??terrainHeight(actor.x,actor.z);
    if(hitY>=foot-.12&&hitY<=foot+2)blockers.push(d);
  }
  const stop=Math.min(furthest,...blockers,rail?.distance??Infinity,air?.distance??Infinity);
  for(let d=.18;d<=stop;d+=.28){
    const x=from.x+dx*d,z=from.z+dz*d;
    const elevation=precise?aimHeight(s,d,base)-terrainHeight(x,z):1.15;
    if(elevation<.04||!groundFits(s,x,z,.08,elevation,true))
      return includeScenery?{x,z,metal:false,elevation}:null;
    for(const c of candidates){
      if(d<c.min||d>c.max||bodyDistance(x,z,c.body)>c.radius)continue;
      const lift=c.v.altitude||0;
      if(elevation-lift<0||elevation-lift>roof(c.v.rideType))continue;
      return {x,z,metal:true,elevation,vehicle:c.v};
    }
  }
  if(air&&air.distance<=stop)return air;
  return rail&&rail.distance<=stop?rail:null;
}
export function hitCar(s,hit) {
  const v=hit.vehicle;
  if (hit.air) return strikeAircraft(s,v,impactPower[s.life.item]||18,hit.pilot);
  const wrecked=applyVehicleHit(s,v,impactPower[s.life.item]||18,{x:hit.x,z:hit.z});
  s.vehicleStrike={car:v,at:s.time,wrecked};
  if(v===s.parked||s.fleet?.includes(v))s.saveDue=true;
  if(wrecked){
    s.events.push({type:'notification',text:types[v.rideType].name+(v.burnUntil?' · Explosion in 5 s':' · Totalschaden')});
    s.collision={kind:v.burnUntil?'ignition':'blast',x:v.x,z:v.z,speed:21,wreck:true,at:s.time};
  }
  return wrecked;
}
