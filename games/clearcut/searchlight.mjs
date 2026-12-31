import { groundFits } from './habitat.mjs';
import { terrainHeight, surfaceHeight } from './island.mjs';
import { buildingsFor } from './map.mjs';
import { damageVehicles } from './fleet.mjs';

export function advanceAircraft(s,dt,traffic) {
  const v=s.police, air=v.air;
  if(v.airWreck && Math.hypot(v.airWreck.x-s.x,v.airWreck.z-s.z)>195)v.airWreck=null;
  if (!air) return;
  if (!air.crash) {
    if (v.light) return;
    // Leave the search area instead of blinking out at the end of a call.
    air.y+=dt*10;
    const x=air.x+Math.sin(air.heading)*dt*26,z=air.z+Math.cos(air.heading)*dt*26;
    if(flightFloor(s,x,z,5)+3<=air.y){air.x=x;air.z=z;}
    air.groundY=surfaceHeight(air.x,air.z);
    air.altitude=air.y-air.groundY;
    air.departing=(air.departing||0)+dt;
    if (air.departing>6 && Math.hypot(air.x-s.x,air.z-s.z,air.altitude)>208) v.air=null;
    return;
  }
  const fall=air.crash;
  if (fall.impact!=null) {
    if(s.time-fall.impact>13){
      // A new patrol may spawn later. Keep the old wreck visible until
      // it has actually left even the long-range sight.
      v.airWreck={...air,id:'police-wreck',lights:false,emergency:false};
      v.air=null;
    }
    return;
  }
  const t=s.time-fall.at;
  // The rotor can strike the side of a tower while falling. Stop the
  // sideways drift at the last clear sample and fall down that facade.
  // Only a surface approached from above is a valid landing height.
  const previous=air.y;
  air.y=fall.y+1.3*t-4.9*t*t;
  if(!fall.blocked){
    const x=fall.x+fall.dx*t+1.8*Math.sin(t*2.55);
    const z=fall.z+fall.dz*t+1.4*(Math.cos(t*2.55)-1);
    if(flightFloor(s,x,z,.85)+.65>Math.max(previous,air.y)+.001)fall.blocked=true;
    else {air.x=x;air.z=z;}
  }
  air.heading+=dt*(1.35+t*2.8);
  air.bank=Math.min(91,12+36*t)+Math.sin(t*7)*9+(fall.bank-12)*Math.exp(-9*t);
  air.tilt=8+Math.min(44,t*21)+(fall.tilt-8)*Math.exp(-9*t);
  air.speed=fall.blocked?0:Math.max(0,14-t*5);
  const hit=flightFloor(s,air.x,air.z,0);
  air.groundY=surfaceHeight(air.x,air.z);
  air.altitude=air.y-air.groundY;
  if (air.y>hit+.65) return;
  air.y=hit+.65;
  air.altitude=air.y-air.groundY;
  air.bank=99; air.tilt=5; air.speed=0;
  fall.impact=s.time;
  if (air.altitude<2) {
    (s.blastVictims??=[]).push({x:air.x,z:air.z,radius:7,at:s.time,kind:'vehicle'});
    damageVehicles(s,air.x,air.z,7,125,traffic);
  }
}

function flightFloor(s,x,z,pad) {
  let y=surfaceHeight(x,z);
  for(const b of buildingsFor(Math.floor(x/60),Math.floor(z/60))) {
    if (Math.abs(x-b.x)>b.w/2+pad || Math.abs(z-b.z)>b.d/2+pad) continue;
    y=Math.max(y,(b.baseY||0)+(s.siteDamage?.closed?.[b.id]?5:b.h));
  }
  return y;
}

const clamp=t=>Math.max(0,Math.min(1,t));
const approach=(a,b,step)=>a+Math.sign(b-a)*Math.min(Math.abs(a-b),step);
const lane=t=>Math.round(t/60)*60-t;

// Intersect the cabin, not the spinning disc or its shadow. The caller
// still limits this distance against walls, people, trains and road traffic.
export function aircraftRay(s,from,dx,dz,limit,height,dy) {
  const a=s.police?.air;
  if (!a || a.departing || a.crash || s.rating!=='brutal' || s.film?.scene!=='free') return null;
  const x=from.x-a.x, z=from.z-a.z;
  if (x*x+z*z>(limit+4)**2) return null;
  const c=Math.cos(a.heading), q=Math.sin(a.heading);
  const u=(c*x-q*z)/1.35, v=(height-a.y-1.48)/1.27, w=(q*x+c*z-.28)/3.05;
  const rx=(c*dx-q*dz)/1.35, ry=dy/1.27, rz=(q*dx+c*dz)/3.05;
  const k=rx*rx+ry*ry+rz*rz, b=rx*u+ry*v+rz*w;
  const disc=b*b-k*(u*u+v*v+w*w-1);
  if (disc<0) return null;
  const d=(-b-Math.sqrt(disc))/k;
  if (d<.11 || d>limit) return null;
  const px=from.x+d*dx, pz=from.z+d*dz;
  // Rotate the cockpit with the banking helicopter. Project only the
  // visible seat onto the shot. Centre and rear hits damage the hull.
  const forward=q*dx+c*dz;
  const tilt=(a.tilt||0)*Math.PI/180,bank=(a.bank||0)*Math.PI/180;
  const high=1.75*Math.cos(tilt)-2.55*Math.sin(tilt);
  const side=.49*Math.cos(bank)-high*Math.sin(bank),up=.49*Math.sin(bank)+high*Math.cos(bank);
  const nose=1.75*Math.sin(tilt)+2.55*Math.cos(tilt);
  const ax=c*side+q*nose-x,az=c*nose-q*side-z,along=ax*dx+az*dz;
  const pilot=!!a.driver&&forward<-.32&&along>0&&along<limit&&
    ((ax*dz-az*dx)/.32)**2+((height+dy*along-a.y-up)/.42)**2<=1;
  return {air:true,vehicle:a,pilot,distance:d,x:px,z:pz,metal:true,elevation:height+d*dy-terrainHeight(px,pz)};
}

export function strikeAircraft(s,air,pilot=false) {
  const v=s.police;
  if (!air || air!==v.air || air.crash || air.departing) return false;
  // Each confirmed hit removes one of five hull segments, including cockpit hits.
  const amount=20;
  air.damage=Math.min(100,(air.damage||0)+amount);
  air.lastVehicleHit={amount,at:s.time,side:2};
  const wrecked=air.damage===100;
  s.vehicleStrike={car:air,at:s.time,wrecked,pilot};
  if (!wrecked) return false;
  air.driver=false;
  air.crash={x:air.x,y:air.y,z:air.z,at:s.time,bank:air.bank||0,tilt:air.tilt||0,
    dx:6*Math.sin(air.heading),dz:6*Math.cos(air.heading)};
  v.light=null;
  v.groundedUntil=s.time+75;
  s.events.push({type:'notification',text:pilot?'Pilot getroffen · Luftsuche unterbrochen':'Rotor ausgefallen · Luftsuche unterbrochen'});
  s.saveDue=true;
  return true;
}

// Fly in along the nearest avenue from beyond the fog. Keep to a slow
// search pass, leaving the pilot room to turn and the player room to aim.
function patrolFlight(s,l,dt) {
  const v=s.police;
  const alongZ=Math.abs(lane(l.cx))<=Math.abs(lane(l.cz));
  const air=v.air??={
    id:'police-air',rideType:'helicopter',paint:0x415482,driver:true,lights:true,emergency:true,
    age:0,damage:0,alongZ,sign:(alongZ?l.cz:l.cx)>320?-1:1,bank:0,tilt:0
  };
  const fresh=!Number.isFinite(air.x)||!Number.isFinite(air.z)||!Number.isFinite(air.y);
  air.age=(air.age||0)+dt;
  air.departing=0;
  const fly=clamp(1-air.age/5.4);
  // The rotor clears even the narrowest pair of downtown facades.
  const side=2.25*Math.sin(air.age*.48);
  const range=air.sign*(46+6*Math.cos(air.age*.39)+146*fly*fly);
  // Stay above the gap between two blocks. When the search crosses a
  // block, change avenue at a junction. Lock that crossing until clear
  // so a moving witness fix cannot send the aircraft back and forth.
  const across=air.alongZ?l.cx:l.cz, through=air.alongZ?l.cz:l.cx;
  air.lane??=across+lane(across);
  let lateral=air.lane+side, forward=through+range;
  if(!fresh){
    const u=air.alongZ?air.x:air.z,w=air.alongZ?air.z:air.x;
    if(!air.cross && Math.abs(across-air.lane)>37){
      const next=air.lane+Math.sign(across-air.lane)*60;
      air.cross={next,at:forward+lane(forward),turning:false};
    }
    if(air.cross){
      const j=air.cross;
      if(Math.abs(w-j.at)<.95)j.turning=true;
      forward=j.at;
      lateral=j.turning?j.next:air.lane;
      if(j.turning&&Math.abs(u-j.next)<.9){air.lane=j.next;air.cross=null;}
    }
  }
  const tx=air.alongZ?lateral:forward,tz=air.alongZ?forward:lateral;
  const speed=14+58*fly;
  const dx=fresh?0:tx-air.x,dz=fresh?0:tz-air.z;
  const dist=Math.hypot(dx,dz);
  const k=Math.min(1,dt*speed/Math.max(.0001,dist));
  let x=fresh?tx:air.x+dx*k,z=fresh?tz:air.z+dz*k;
  // Sample the actual velocity, including the lateral leg. A tall roof
  // can require more time than the lookahead. In that case hold outside
  // its footprint until the climb is complete instead of snapping up.
  const safe=flightFloor(s,x,z,5)+4;
  const target=Math.max(surfaceHeight(x,z)+18,terrainHeight(l.cx,l.cz)+19+fly*47+Math.sin(air.age*1.2),safe);
  if(fresh||!(air.checkAt>air.age)){
    air.checkAt=air.age+.12;
    air.required=target;
    for(let i=1;i<=7&&dist>0;i++){
      const f=Math.min(1,i*.18*speed/dist);
      const h=flightFloor(s,x+dx*f,z+dz*f,5.3);
      air.required=Math.max(air.required,h+5-i*.85);
      if(f===1)break;
    }
  }
  const required=Math.max(air.required,target);
  if(fresh)air.y=required;
  else{
    const next=approach(air.y,required,dt*(air.y<required?14:12));
    if(next<safe){
      x=air.x;z=air.z;
      air.y=Math.max(next,Math.min(air.y+dt*14,flightFloor(s,x,z,5)+4));
    }else air.y=next;
  }
  air.x=x;air.z=z;
  air.groundY=surfaceHeight(x,z);
  air.altitude=air.y-air.groundY;
  air.speed=5+fly*44;
  air.bank=5*Math.sin(air.age*.71);
  air.tilt=-4-fly*7;
  const yaw=Math.atan2(l.cx-x,l.cz-z),turn=yaw-(air.heading??yaw);
  air.heading=fresh||air.heading==null?yaw:air.heading+approach(0,Math.atan2(Math.sin(turn),Math.cos(turn)),dt*1.25);
  l.heliX=x; l.heliZ=z; l.heliY=air.y; l.heading=air.heading;
}

// The fix, not the live position, drives both the light and the pilot.
function sightline(s, light) {
  const base=terrainHeight(s.x,s.z)+1.25;
  const dx=light.heliX-s.x, dz=light.heliZ-s.z;
  const steps=Math.ceil(Math.hypot(dx,dz)*1.5);
  for(let i=1;i<steps;i++){
    const t=i/steps, x=s.x+dx*t, z=s.z+dz*t;
    const clearance=base+(light.heliY-base)*t-terrainHeight(x,z);
    if(clearance<0 || !groundFits(s,x,z,.08,clearance,true))return false;
  }
  return true;
}

export function sweep(s,dt,lockTime) {
  const v=s.police, fix=v.lastSeen;
  if((!s.night && s.stars<4) || !fix || !v.active || !s.stars || v.released || v.surrender ||
      v.groundedUntil>s.time || v.air?.crash ||
      v.interview || s.jail || s.arrest || s.detained || v.graceUntil>s.time) {
    v.light=null;
    return false;
  }
  const light=v.light??={age:0,cx:fix.x,cz:fix.z,radius:6.8,exposure:0,spotted:false};
  light.age+=dt;
  const k=Math.min(1,dt*11/Math.max(1,Math.hypot(fix.x-light.cx,fix.z-light.cz)));
  light.cx+=(fix.x-light.cx)*k;
  light.cz+=(fix.z-light.cz)*k;
  const angle=light.age*.24;
  const across=Math.cos(light.age*.285)*15;
  // Two passes per circle, each crossing the last known position. No use
  // of live player coordinates for either the beam or the flight path.
  light.x=light.cx+across*Math.cos(angle);
  light.z=light.cz+across*Math.sin(angle);
  patrolFlight(s,light,dt);
  light.strength=s.night?clamp((light.age-2.65)/1.05):0;
  light.lit=light.strength>=.99 && !v.hidden && !s.interior && !s.customCast && !s.onTrain && !s.swimming &&
    !s.climb && !s.onRoof && s.altitude<4 &&
    Math.hypot(s.x-light.x,s.z-light.z)<=light.radius && sightline(s,light);
  if(!light.lit) {
    light.exposure=0;
    light.spotted=false;
    return false;
  }
  light.exposure=Math.min(1,light.exposure+dt/lockTime);
  if(light.exposure<1 || light.spotted)return false;
  light.spotted=true;
  return true;
}
