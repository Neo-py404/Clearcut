import { groundFits } from './habitat.mjs';
import { terrainHeight } from './island.mjs';

// Orbit the last radio fix. A new fix pulls the orbit gradually, so the
// searchlight cannot jump to someone who just stepped out of cover.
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
  if(!s.night || !fix || !v.active || !s.stars || v.released || v.surrender ||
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
  light.heliX=light.cx+14*Math.sin(angle);
  light.heliZ=light.cz+14*Math.cos(angle);
  light.heliY=terrainHeight(light.cx,light.cz)+24;
  light.heading=angle+Math.PI/2;
  light.lit=!v.hidden && !s.interior && !s.customCast && !s.onTrain && !s.swimming &&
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
