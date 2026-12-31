import { chamber, spendRound } from './rounds.mjs';
import { inWard, recordBankHit } from './campaign.mjs';
import { cut,cycle } from './moments.mjs';
import { shoot, raiseAlarm, dropWallet, canChallengeOfficer } from './patrol.mjs';
import { behind } from './pursuit.mjs';
import { damageVehicles, vacantAt, driverExit, driverProfile } from './fleet.mjs';
import { traceStreet, hitCar, leaning, leaveWindow, firingPoint } from './vehicle-sight.mjs';
import { strikeTrain } from './rail-incident.mjs';
import {strikePump} from './city-damage.mjs';
import { damageArea } from './construction.mjs';
import { canTalkTo } from './street.mjs';
import { atSchool, civilianTarget, personalityOf } from './neighbours.mjs';
import { damageTrust } from './district-life.mjs';
import { requestAid } from './dispatch-medical.mjs';
import { groundFits, worldHeight } from './habitat.mjs';
import { terrainHeight } from './island.mjs';
import { reportIncident } from './living.mjs';
import { contractHit } from './profession.mjs';
import { canAirFire, aimHeight } from './focus.mjs';

export const gearNames = Object.freeze({pistol:'Pistole',compact:'Kurzkarabiner',mg:'Maschinengewehr M50',sniper:'Sniper',pulse:'Impulsbombe',flare:'Nebelgranate',grenade:'Granate',none:'Leere Hände'});
export const firearm=id=>['pistol','compact','sniper','mg'].includes(id);
export const reloadTime=id=>id==='mg'?.108:id==='compact'?.195:id==='sniper'?1.06:.48;
const notify=(s,text)=>s.events.push({type:'notification',text});

const contactMoves={
  shove:{reach:1.85,wait:.14,push:1.07,level:1,reason:'Schubsen'},
  punch:{reach:1.7,wait:.09,push:.52,level:2,reason:'Faustschlag'},
  kick:{reach:2,wait:.23,push:.91,level:2,reason:'Tritt'}
};
export function canConfront(s,a) {
  return s.rating==='brutal' && civilianTarget(s,a) && canTalkTo(s,a) &&
    !(a.fleeUntil>s.time || a.resistUntil>s.time || s.conflictUntil>s.time || s.detained || s.arrest ||
      s.police?.interview || s.defeat || s.knockedAt!=null || s.jumpAge || s.seat || s.construction?.operating);
}

// Rear approaches use the same visibility cone as patrols. The narrow action
// is offered before the greeting, while the passer-by still faces away.
export function canSeize(s,a){
  if(s.rating!=='brutal'||!a?.adult||!a.visible||s.interior||s.jail||s.seat||s.onRoof||
    s.climb||s.jumpAge||s.carrying||s.streetResistance||s.streetDuelCall||s.conflictUntil>s.time||
    s.defeat||s.emergency||s.arrest||s.detained||s.police?.interview||s.police?.surrender||
    s.knockedAt!=null||s.storyClip||s.customCast||a.impact||a.vehicle||a.seat||a.stall||a.crew||
    a.fleeUntil>s.time||a.resistUntil>s.time||a.contractKind||a.interior||a.storyActor||
    a.pose==='sit'||a.pose==='down'||a.pose==='patient'||s.down?.[a.id]||
    Math.hypot(s.x-a.x,s.z-a.z)>2.15||!behind(s,a))return false;
  return canConfront(s,a)||canChallengeOfficer(s,a);
}
export function seize(s,a,people=[],traffic=[]){
  if(!canSeize(s,a)||!closeEnough(s,a,2.15,people,traffic))return false;
  const patrol=canChallengeOfficer(s,a);
  if(!requestAid(s,a,'fight'))return false;
  const t=s.time;
  s.heading=Math.atan2(a.x-s.x,a.z-s.z);
  s.speed=0;
  s.scoped=s.aiming=false;
  s.life.item='none';
  s.conflictUntil=t+2.38;
  s.disturbance={kind:'fight',victim:a.id,at:t,x:a.x,z:a.z,contact:'grab',contactAt:t+.59};
  damageTrust(s,a);
  const e=s.down[a.id];
  e.heading=s.heading;
  if(patrol&&e.radioAt)e.radioAt=t+2.85;
  const witness=people.find(p=>p!==a&&p.visible&&p.adult&&!p.animal&&!p.interior&&p.pose!=='down'&&
    canTalkTo(s,p));
  if(patrol||witness){
    raiseAlarm(s,patrol?3:2,patrol?52:36,true);
    reportIncident(s,witness?.name||'Streifenfunk','Übergriff',patrol?3:2);
  }
  cut(s,'blind-side',a,{priority:true});
  s.saveDue=true;
  return true;
}

function closeEnough(s,a,reach,people,traffic) {
  const dx=a.x-s.x,dz=a.z-s.z;
  if(Math.hypot(dx,dz)>reach)return false;
  for(const t of [.25,.5,.75]){
    const x=s.x+t*dx,z=s.z+t*dz;
    if(!s.interior && (!groundFits(s,x,z,.12,1.04,true) || !vacantAt(s,x,z,.12,traffic)))return false;
    if(people.some(p=>p!==a && p.visible && (p.interior||null)===(s.interior||null) &&
      (p.unit||'')===(s.unit||'') && Math.hypot(p.x-x,p.z-z)<.4))return false;
  }
  return true;
}

export function confront(s,a,pose,people=[],traffic=[]) {
  if(!Object.hasOwn(contactMoves,pose) || !canConfront(s,a))return false;
  const move=contactMoves[pose],t=s.time;
  if(!closeEnough(s,a,move.reach,people,traffic))return false;
  const heading=Math.atan2(a.x-s.x,a.z-s.z);
  const mood=personalityOf(a);
  const resists=mood==='mutig' || mood==='mürrisch' && pose!=='shove';
  const cry=!resists && (mood==='vorsichtig'||mood==='herzlich');
  const impact=t+move.wait;
  Object.assign(s,{aiming:false,scoped:false,heading,gesture:{pose,at:t},conflictUntil:t+.92,
    disturbance:{kind:'fight',contact:pose,victim:a.id,x:a.x,z:a.z,at:t,contactAt:impact},saveDue:true});
  Object.assign(a,{
    talkUntil:0,bumpUntil:0,startledUntil:0,followUpUntil:0,noticeAt:0,detour:null,retryAt:0,nextEscape:0,
    heading:heading+Math.PI,emotion:resists?'angry':'afraid',emotionAge:0,reactionUntil:t+6,
    impact:{at:impact,heading,push:move.push},cryUntil:cry?impact+1.32:0,
    fleeUntil:resists?0:t+5.7,resistUntil:resists?t+4.3:0,
    counter:resists?{armed:false,at:t+1.7,hits:0}:null,
    task:resists?'Wehrt sich':cry?'Braucht Hilfe':'Flieht vor dem Angriff'
  });
  damageTrust(s,a);
  raiseAlarm(s,move.level,move.level===1?34:43);
  reportIncident(s,a.name||'Notruf',move.reason);
  if(pose==='punch')cycle(s,'hooks',['street-hit','southpaw'],a);
  else if(pose==='shove')cycle(s,'checks',['street-shove','body-check'],a);
  else cycle(s,'kicks',['street-kick','low-kick'],a);
  const text=resists?'Lass das! Bleib zurück!':cry?'Bitte hör auf! Kann mir jemand helfen?':'Hilfe! Ruft die Polizei!';
  s.events.push({type:'subtitle',speaker:a.name,person:a.id,text});
  return true;
}

export function strikeBack(s,actor) {
  if (s.rating!=='brutal' || !civilianTarget(s,actor) || !actor?.counter || !(actor.resistUntil>s.time) ||
      !canTalkTo(s,actor) || Math.hypot(s.x-actor.x,s.z-actor.z)>1.85 ||
      !requestAid(s,actor,'fight')) return false;
  actor.injuredAt=s.time;
  dropWallet(s,actor);
  actor.counter=null;
  actor.resistUntil=0;
  s.aiming=false;
  s.punchAt=s.time;
  s.heading=Math.atan2(actor.x-s.x,actor.z-s.z);
  s.disturbance={kind:'fight',at:s.time,x:s.x,z:s.z,victim:actor.id,contact:'counter',contactAt:s.time+.1};
  raiseAlarm(s,2,36);
  reportIncident(s,actor.name,'Schlägerei',2);
  cycle(s,'defence',['counter','close-call','swept'],actor);
  return true;
}
export function readyToAim(s) {
  if(s.life?.item==='mg'&&s.rating!=='brutal')return false;
  if(s.unit==='metro'||s.crossing||s.swing||s.downhill||s.parkRound)return false;
  return !!s.life?.unlocked && !atSchool(s) && !inWard(s) && !s.jail && !s.onTrain && !s.busRide && !s.ferry && (!s.inCar||leaning(s)) && !s.swimming &&
    !s.defeat && !s.arrest && !s.plunge && s.knockedAt==null &&
    !s.seat && !s.climb && !s.construction?.operating && s.film.scene !== 'bag';
}
export function arm(s) {
  if (!readyToAim(s)) return false;
  if (s.life.item==='none') {
    if(!s.life.pistol)return false;
    s.life.item='pistol';
  }
  return true;
}
// Voluntary release only. Firing, zoom and taking cover never turn the
// camera. Old hits and health changes after the fight cannot trigger a cut.
export function lowerWeapon(s){
  const hit=s.liveImpacts?.at(-1);
  if(!s.aiming)return false;
  if(s.leaning){leaveWindow(s);return true;}
  s.aiming=s.scoped=false;
  if(s.rating!=='brutal'||!hit||hit===s.lastHolster||s.time-hit.at<0||s.time-hit.at>5||
    hit.interior!==s.interior||hit.unit!==s.unit||s.film?.scene!=='free'||
    s.conflictUntil>s.time||s.siren>.44||s.police?.interview||Math.abs(s.speed)>.25)return false;
  s.lastHolster=hit;
  return cycle(s,'recovery',['hot-hand','steady-now']);
}
function streetImpact(s,people,traffic) {
  const hit=traceStreet(s,people,traffic,true);
  if(!hit)return;
  const {x,z,metal,elevation}=hit;
  s.shot.surface={x,z,metal,elevation};
  if(hit.rail)strikeTrain(s,hit,cut);
  else if(hit.air) {
    const down=hitCar(s,hit);
    raiseAlarm(s,down?5:4,down?65:45,true);
    if(down)reportIncident(s,'Flugwache','Helikopter abgestürzt',s.stars);
  }
  else if(metal)hitCar(s,hit);
  else if(elevation>=.04&&!strikePump(s,x,z,s.life.item==='sniper'?75:36,traffic))damageArea(s,x,z,.39,22);
}
// Traffic riders normally exist only on the render list. Include the
// occupied saddle in the same sight test as other visible pedestrians.
export function shotActors(s,people,traffic) {
  if(s.rating!=='brutal'||s.film?.scene!=='free'||s.interior)return people;
  let targets=people;
  const from=firingPoint(s),sn=Math.sin(from.heading),cs=Math.cos(from.heading);
  for(const v of traffic){
    if(v.kind!=='car'||v.rideType!=='motorcycle'||!v.visible||v.abandoned||v.argument||
      v.damage>=100||v.id===s.vehicleId||v.protected||v.family||v.responder)continue;
    const dx=v.x-from.x,dz=v.z-from.z,along=dx*sn+dz*cs;
    if(along<.25||Math.abs(dx*cs-dz*sn)>.46)continue;
    const y=v.y??terrainHeight(v.x,v.z)+.117;
    if(Number.isFinite(s.aimPitch)){
      const point=aimHeight(s,along,worldHeight(s))-y;
      if(point<.86||point>1.91)continue;
    }
    const id='riding-'+v.id;
    if(s.down[id]?.until>s.time||people.some(a=>a.id===id))continue;
    if(targets===people)targets=people.slice();
    targets.push({...driverProfile(v),id,x:v.x,z:v.z,y,heading:v.heading,pose:'motor',motorcycle:v});
  }
  return targets;
}

function shotReaction(s,actor,traffic) {
  if(s.rating!=='brutal'||!actor?.adult||!s.shot.blood||actor.animal||actor.protected)return;
  s.shot.reaction=Math.abs(Math.trunc(actor.variant||0))%3;
  const entry=s.down[actor.id];
  if(!entry?.patient||s.shot.secondImpact)return;
  const v=actor.motorcycle,side=s.shot.fragmentSide||1;
  entry.reaction={at:s.time,x:s.shot.hit.x,z:s.shot.hit.z,heading:s.shot.heading,side,rider:!!v};
  if(!v)return;
  const dest=driverExit(s,v,traffic,side);
  if(dest){
    const {x,z}=dest;
    Object.assign(entry,{x,z,height:terrainHeight(x,z)+.08,destination:{x,z}});
  }
  Object.assign(v,{abandoned:true,speed:0,bend:null,bank:0,tilt:0});
  delete v.confrontAt;
  if(s.vehicleClaim?.id===v.id)s.vehicleClaim=null;
}

export function fireWeapon(s,people=[],traffic=[]) {
  if (!s.aiming || !readyToAim(s) || !canAirFire(s)) return false;
  const item=s.life.item;
  if (firearm(item)) {
    if(!s.life[item])return false;
    const magazine=chamber(s);
    if (!s.life[magazine]) {
      notify(s,s.film.scene==='raid'?'Leer · Ersatzmagazin an der gelben Linie':'Leer · Nachschub am Nachtmarkt');
      if(s.leap)return false;
      s.aiming=s.scoped=false;
      if(s.leaning)leaveWindow(s);
      else if(s.rating==='brutal'&&s.film?.scene==='free'&&Math.abs(s.speed)<.25)cut(s,'last-click');
      return false;
    }
    const targets=shotActors(s,people,traffic);
    if (!shoot(s,targets,traffic,reloadTime(item))) return false;
    if(s.shot?.hitId) {
      const victim=targets.find(a=>a.id===s.shot.hitId);
      shotReaction(s,victim,traffic);
      if(victim?.contractKind==='target' && !contractHit(s,victim))
        notify(s,'Visier und Mindestabstand nötig · Neuer Versuch in 60 s.');
    }
    s.film.bloodless=false;
    if(s.shot?.hitId)recordBankHit(s);
    if (!s.shot?.hit) {
      if(!s.interior)streetImpact(s,people,traffic);
      if(item!=='mg'||!(s.burstReport>s.time)){
        reportIncident(s,'Notruf','Schuss gemeldet');
        if(item==='mg')s.burstReport=s.time+2;
      }
    }
    spendRound(s,magazine);
    return true;
  }
  if (!['grenade','pulse','flare'].includes(item) || !s.life[item] || s.time-s.lastShot<reloadTime(item)) return false;
  if (s.interior) { notify(s,'Nur im Freien einsetzbar.'); return false; }
  const dx = Math.sin(s.heading), dz = Math.cos(s.heading);
  let reach = 0;
  for (let d=.3; d <= (item==='flare' ? 3.5 : 10); d+=.3) {
    if (!groundFits(s,s.x+dx*d,s.z+dz*d,.12,1.1,true)) break;
    reach=d;
  }
  const x=s.x+reach*dx, z=s.z+reach*dz;
  s.lastShot=s.time;
  s.life[item]--;
  s.aiming=false;
  if (!s.life[item]) s.life.item='none';
  s.throwFX={x,z,startX:s.x,startZ:s.z,at:s.time,item};
  // Only after the throw has been committed. Movement, aiming again or
  // turning away can always dismiss the view without cancelling the throw.
  cut(s,({grenade:'aftershock',pulse:'black-start',flare:'smoke-screen'})[item],s.throwFX,{heading:s.heading});
  return true;
}
export function stepEquipment(s,traffic) {
  const toss=s.throwFX;
  if (!toss || s.time < toss.at+.48) return;
  const {x,z,item}=toss;
  s.throwFX=null;
  if (s.interior || s.jail) return;
  if (item==='grenade') {
    const hits=damageVehicles(s,x,z,5.9,130,traffic);
    const marks=damageArea(s,x,z,5.8,110);
    strikePump(s,x,z,115,traffic,4.9);
    s.collision={kind:'blast',x,z,speed:24,wreck:true,at:s.time};
    s.disturbance={kind:'shot',at:s.time,x,z};
    notify(s,'Explosion · '+hits+' Fahrzeuge · '+marks+' Spuren');
    s.film.bloodless=false;
    raiseAlarm(s,3,46,true);
    reportIncident(s,'Leitstelle','Explosion');
  } else if(item==='pulse') {
    s.pulse={x,z,at:s.time,until:s.time+7};
    notify(s,'Impuls aktiv · 7 Sekunden');
    raiseAlarm(s,2,28);
    reportIncident(s,'Verkehrszentrale','Störung im Strassenverkehr');
  } else {
    s.smokeX=x; s.smokeZ=z; s.smokeUntil=s.time+12;
    notify(s,'Nebel · 12 Sekunden Deckung');
  }
}
