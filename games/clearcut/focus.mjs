import { handDrift } from './injuries.mjs';
import { roundsLeft } from './rounds.mjs';

// Time dilates around the apex. The primitive has the same area at any
// frame rate. An ordinary 0.8 s ballistic arc takes 2.55 s of real input.
export const focusSpan=2.55;
export const flightSpan=.8;
const clamp=x=>Math.max(0,Math.min(1,x));

// Only slow deliberate finger motion. A fast swipe must still turn the player
// immediately, even while a target crosses the centre of the screen.
export function touchAimGain(pixels,ms,locked){
  const speed=pixels/Math.max(1,Math.min(48,ms));
  const f=clamp((speed-.075)/.68);
  const fine=locked?.39:.68;
  return fine+(1-fine)*f*f*(3-2*f);
}
export function airTime(real){
  const u=clamp(real/focusSpan);
  return flightSpan*u*(1+.96*(1-u)*(1-2*u))+Math.max(0,real-focusSpan);
}
export function launchFocus(subject,direction=0){
  const side=Math.sign(direction)||-(subject.lastDive||-1);
  subject.lastDive=side;
  subject.leap={at:subject.time,elapsed:0,side,hits:0};
}
export function focusStep(subject,dt){
  const f=subject.leap;
  if(!f)return dt;
  const prev=f.elapsed;
  f.elapsed+=dt;
  return airTime(f.elapsed)-airTime(prev);
}
export function canLeap(s){
  return s.rating==='brutal'&&s.aiming&&!s.scoped&&(roundsLeft(s)>0||!!s.leap)&&
    ['pistol','compact','sniper','mg'].includes(s.life.item)&&s.life[s.life.item]&&
    (s.film?.scene==='raid'||s.film?.scene==='free')&&
    !s.defeat&&!s.detained&&!s.arrest&&!s.talkTarget&&!s.jail&&!s.police?.interview&&
    !s.inCar&&!s.climb&&!s.seat&&!s.swimming&&!s.onTrain&&!s.busRide&&!s.ferry&&
    !s.downhill&&!s.crossing&&!s.plunge&&!s.swing&&!s.parkRound&&!s.construction?.operating&&
    s.knockedAt==null&&s.autoFocus!==false;
}
const doorCleared=s=>s.film?.scene==='raid'&&s.film.raid?.hits===2;
export function focusReady(s){
  return canLeap(s)&&!doorCleared(s)&&!s.jumpAge&&!(s.focusUntil>s.time);
}
export function cityStepTime(s,input,dt){
  // Eligibility is a takeoff check. Passing within conversation range,
  // a fresh movement gesture or an empty magazine must not cut the arc.
  // Still respect death, an explicit holster and real scene changes.
  if(s.leap&&(!s.jumpAge||!s.aiming||s.rating!=='brutal'||s.defeat||s.detained||s.arrest||
    s.emergency||s.knockedAt!=null||s.swimming||s.inCar||s.jail||s.plunge||s.onTrain||
    s.busRide||s.climb||s.crossing||s.swing||s.scoped||s.seat||s.ferry||
    !['raid','free'].includes(s.film?.scene)))s.leap=null;
  if(input.jump&&!s.jumpHeld&&focusReady(s)){
    launchFocus(s,input.strafe);
    s.focusUntil=s.time+(s.film?.scene==='raid'?1.42:4.9);
  }
  if(!s.leap)return dt;
  const world=focusStep(s,dt);
  // Keep recoil, patrol AI and pose timing on the world clock. Only the
  // current trigger interval carries the extra real seconds past landing.
  if(Number.isFinite(s.lastShot)){
    if(s.triggerClock?.shot!==s.lastShot)s.triggerClock={shot:s.lastShot,extra:0};
    s.triggerClock.extra+=dt-world;
  }
  return world;
}
export const triggerAge=s=>s.lastShot==null?Infinity:
  s.time-s.lastShot+(s.triggerClock?.shot===s.lastShot?s.triggerClock.extra:0);
export const canAirFire=s=>!doorCleared(s)&&(!s.jumpAge||!!(s.leap&&canLeap(s)));
export function airSignal(s,target,interval){
  if(doorCleared(s))return 'clear';
  if(!roundsLeft(s))return 'empty';
  if(s.film?.scene==='raid'){
    if(triggerAge(s)<interval||!s.extraPeople?.some(a=>a.raidOfficer&&a.pose!=='down'))return 'wait';
    if(!target?.raidOfficer)return 'aim';
  }
  return 'ready';
}
export const jumpLift=s=>s.leap?s.jumpY||0:0;
// Lower the sight around a fixed distance as the eye rises. Never query
// an actor position to steer the camera or turn a miss into a hit.
export function sightDrop(s){
  return handDrift(s)+jumpLift(s)/(s.film?.scene==='raid'?3.45:s.interior?6:12);
}
// Preserve the original street-level sensitivity and zero. Beyond the old
// shoulder range, move in angles, not directly in the tangent of the angle.
// Both the renderer and the projectile consume this same calibrated value.
export const lookLimit=1.68;
export function sightPitch(input){
  const direction=Math.sign(input), start=.8;
  const length=Math.min(lookLimit,Math.abs(input));
  if(length<=start)return input;
  const slope=(start*9+direction*.48)/13.89;
  const angle=Math.atan(slope),span=lookLimit-start;
  const t=(length-start)/span;
  const tangent=span*9/13.89/(1+slope*slope);
  const radians=angle+t*(tangent+t*(Math.PI*87.5/180-angle-tangent));
  return (direction*Math.tan(radians)*13.89-.48)/9;
}
export function aimHeight(s,d,base){
  return base+1.61+jumpLift(s)-((.48+s.aimPitch*9)/13.89+sightDrop(s))*(d-.11);
}
// Third-person ground targeting uses the broad street cone. When the player
// looks up at a patrol, zero the sight on a fixed plane downrange. The
// shoulder camera can retract near a wall, so its slider alone is not a ray.
// Never use an aircraft position to alter the player's shot.
export function overheadPitch(s,base,eye,forward){
  const horizontal=Math.hypot(forward.x,forward.z);
  if(horizontal<.01||forward.y<=horizontal*.09)return;
  const range=46;
  const behind=((s.x-eye.x)*forward.x+(s.z-eye.z)*forward.z)/horizontal;
  const y=eye.y+(behind+range)*forward.y/horizontal;
  return ((base+1.61-y)*13.89/(range-.11)-.48)/9;
}
export const focusStrength=s=>s.leap?Math.sin(Math.PI*clamp(s.leap.elapsed/focusSpan)):0;
export const dodgingShot=s=>!!s.leap&&s.jumpY>.69&&s.leap.elapsed<=focusSpan;
