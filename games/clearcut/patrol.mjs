import { injureHero } from './injuries.mjs';
import {underCover} from './ridge-hut.mjs';
import { BLOCK, isMilitary, isLand, isRoad, militaryZone } from './map.mjs';
import { distance, groundFits, roomFor, nearbyProps, boxHit } from './habitat.mjs';
import { footprintFree, bodyDistance, types, vehicleClear, vacantAt, freeTrafficId } from './fleet.mjs';
import { reportIncident } from './living.mjs';
import { inOpening } from './campaign.mjs';
import { holdingDoor, respondToShot } from './warehouse.mjs';
import { cut } from './moments.mjs';
import { damageTrust } from './district-life.mjs';
import { atSchool, claimWallet, officer as isOfficer } from './neighbours.mjs';
import { depart, disabled, driveTo, getOut, incidentPoint, localDepot, onFoot, policeBay, walkBack } from './dispatch.mjs';
import { canBeInjured, checkTraffic, requestAid, updateMedical, registerHit, mortalHit, blastPatients } from './dispatch-medical.mjs';
import { terrainHeight } from './island.mjs';
import { worldHeight } from './habitat.mjs';
import { aimHeight, canAirFire, jumpLift, triggerAge, dodgingShot } from './focus.mjs';
import { contactPoint, detailedImpact, impactPiece } from './impact.mjs';
import { sweep, advanceAircraft } from './searchlight.mjs';
import { deployUnits, escalation, masked, maxStars, pursuitCue, restorePursuit, revealCoat, savePursuit, searchArea, sightRange, wantedNames } from './pursuit.mjs';
import { leaning, firingPoint, vehicleRange, sightVehicles, traceStreet } from './vehicle-sight.mjs';
import { huntingTargets,claimShot } from './pinewood.mjs';

// A full sprint starts at 7.1 m/s and the starter van reaches 24 m/s.
const levels={
  easy:   {sight:26,run:4.05,drive:16,contact:3.6,lock:2.8,aim:.45},
  normal: {sight:36,run:4.85,drive:19,contact:2.9,lock:2.1,aim:.71},
  hard:   {sight:47,run:5.9,drive:22,contact:2.3,lock:1.5,aim:.9}
};
const difficulty=s=>s.difficulty==='hard'?levels.hard:s.difficulty==='easy'?levels.easy:levels.normal;

export function createPatrol() {
  return { ...policeBay, id:'patrol',speed: 0, rideType: 'police', active: false, contact: 0, officer: null, lastSeen: null, phase: 'idle', hidden: '', light:null, graceUntil:0 };
}

// Keep the phone journal, but leave its closed reports out of future cases,
// even if an unrelated incident occurs in the very same simulation frame.
export function clearCase(s) {
  const police=createPatrol();
  police.closedReport=s.life?.history.at(-1);
  Object.assign(s,{police,stars:0,attentionFadesAt:0,siren:0,roadblock:null,
    detained:false,arrestingOfficer:null,report:null,disturbance:null,collision:null});
  for(const key of ['extraPeople','responders','extraVehicles','responseVehicles']){
    if(s[key]?.length)s[key]=s[key].filter(a=>!a.tactical&&!['perimeter-car','perimeter-officer','perimeter-partner','patrol','patrol-officer','patrol-partner','rapid-agent','rapid-partner','rapid-car','armour-car'].includes(a.id));
  }
}

export function beginEscape(s,level=2,seconds=38) {
  clearCase(s);
  raiseAlarm(s,level,seconds);
  s.police.graceUntil=s.time+10;
  s.police.noMoreQuestions=true;
  s.saveDue=true;
}

function notify(state, text, speaker = 'Funk') {
  state.events.push({ type: 'notification', speaker, text });
}

export function pursuitLabel(s){
  const v=s.police;
  const rank=s.stars+'/'+maxStars(s)+' · ';
  if (v.reporting && v.graceUntil>s.time) return 'Notruf in '+Math.ceil(v.graceUntil-s.time)+' s · Deckung suchen';
  if(v.graceUntil>s.time)return rank+'Vorsprung · '+Math.ceil(v.graceUntil-s.time)+' s';
  if(v.light?.lit)return rank+(v.light.spotted?'Standort gemeldet':'Raus aus dem Licht · '+Math.floor(100*v.light.exposure)+' %');
  if(v.interview)return rank+'Aussage · '+Math.max(0,Math.ceil(v.interview.until-s.time))+' s';
  if(s.film.scene==='evade' && s.time<s.film.dispatchAt)return rank+'Alarm gemeldet';
  if(v.surrender)return rank+'Übergabe · Hier warten';
  // The player needs to know the moment a hiding place starts working,
  // even when Mira or the tank is still searching the area.
  if(v.hidden&&!v.released){
    const seconds=Math.max(0,Math.ceil(s.attentionFadesAt-s.time));
    if(s.film.scene==='evade'&&s.interior&&!s.film.cover)return 'Im Haus bleiben · −1★ in '+seconds+' s';
    return rank+'Versteckt · '+v.hidden+' · '+seconds+' s';
  }
  const cue=pursuitCue(s);
  if(cue)return rank+cue;
  if(v.order && v.officer)return rank+'Halt · '+Math.ceil(distance(v.officer,s))+' m';
  const block=s.roadblock;
  if(block?.target && block.phase!=='return' && s.inCar){
    const d=Math.ceil(distance(s,block.target));
    if(d<110)return rank+(block.phase==='hold'?'Strassensperre':'Sperre gemeldet')+' · '+d+' m';
  }
  const label=v.released?'Kontrolle beendet':
    v.phase==='chase'&&v.officer?'Zu Fuss · '+Math.ceil(distance(v.officer,s))+' m':
    ({chase:'Sichtkontakt',dispatch:'Streife unterwegs',search:'Suche'})[v.phase]||'Fahndung';
  return rank+label+' · '+Math.max(0,Math.ceil(s.attentionFadesAt-s.time))+' s';
}

export function caseSnapshot(s){
  if(!s.stars)return null;
  const v=s.police;
  return {...savePursuit(s),released:!!v.released,noMoreQuestions:!!v.noMoreQuestions,credible:v.credible??null,
    grace:Math.max(0,v.graceUntil-s.time),reporting:!!v.reporting && v.graceUntil>s.time,
    grounded:Math.max(0,(v.groundedUntil||0)-s.time),lastSeen:v.lastSeen&&{...v.lastSeen},
    closed:s.life.history.indexOf(v.closedReport),defeated:!!v.surrender?.defeated,
    wait:v.surrender?Math.max(0,30-(s.time-v.surrender.since)):0,
    ride:v.vehicleNote?.until>s.time?v.vehicleNote.ride:null,until:v.vehicleNote?.until||0};
}
export function resumeCase(s,data){
  if(s.jail)return;
  const v=s.police;
  if(!s.stars){v.closedReport=s.life.history.at(-1);return;}
  if(!data)return;
  restorePursuit(s,data);
  if(Number.isInteger(data.closed))v.closedReport=s.life.history[data.closed];
  if(Number.isFinite(data.grace) && data.grace>0)v.graceUntil=s.time+Math.min(10,data.grace);
  v.reporting=data.reporting===true && v.graceUntil>s.time && data.grace<=5;
  if (Number.isFinite(data.grounded) && data.grounded>0) v.groundedUntil=s.time+Math.min(75,data.grounded);
  const point=data.lastSeen;
  if(Number.isFinite(point?.x) && Number.isFinite(point.z) && Math.abs(point.x)<5000 && Math.abs(point.z)<5000)
    v.lastSeen={x:point.x,z:point.z,time:Number.isFinite(point.time)?Math.min(s.time,point.time):s.time};
  v.released=data.released===true && s.stars===1 && !evidence(s).detain;
  v.noMoreQuestions=data.noMoreQuestions===true;
  v.credible=typeof data.credible==='boolean'?data.credible:null;
  if(Number.isFinite(data.wait) && data.wait>0 && !s.interior && !s.inCar && !v.released){
    v.surrender={x:s.x,z:s.z,since:s.time-30+Math.min(30,data.wait),defeated:data.defeated===true};
    v.lastSeen={x:s.x,z:s.z,time:s.time};
  }
  if(Object.hasOwn(types,data.ride) && Number.isFinite(data.until) && data.until>s.time)
    v.vehicleNote={ride:data.ride,until:Math.min(data.until,s.time+24)};
}

export function raiseAlarm(state, level, seconds = 32, violent = false) {
  const prior=state.stars;
  if(!prior || state.police.released) {
    state.police.caseSince=state.time;
    state.police.noMoreQuestions=false;
    state.police.order=null;
    state.police.surrender=null;
    state.police.vehicleNote=null;
    state.police.credible=null;
    state.police.approachAt=null;
    state.police.light=null;
    state.police.graceUntil=0;
    state.police.reporting=false;
  }
  if(violent)revealCoat(state);
  state.stars = escalation(state,level,violent);
  state.attentionFadesAt = Math.max(state.attentionFadesAt, state.time + seconds);
  state.police.lastSeen = { ...incidentPoint(state), time: state.time };
  state.police.released = false;
  if(state.rating==='brutal' && state.stars>prior)state.saveDue=true;
}

// The opening has its own dispatch clock and on-site cast.
const inBankScene = s => (s.unit==='bank' || s.unit==='vault' || s.unit==='service') && s.film && inOpening(s);

function clearLine(state, from, target, y, vehicles = [], ray=null) {
  const room = roomFor(state);
  const steps = Math.ceil(distance(from, target) * 2.4);
  for (let i = 1; i < steps; i++) {
    const x = from.x + (target.x - from.x) * i / steps;
    const z = from.z + (target.z - from.z) * i / steps;
    const height=ray ? ray.start+(ray.end-ray.start)*(i/steps)-(room?0:terrainHeight(x,z)) : y;
    if(height<.04)return false;
    if (room) {
      if (room.fixtures.some(f => f.h >= height && boxHit(x, z, 0.1, f))) return false;
    } else if (!groundFits(state, x, z, 0.09, height, true) ||
        height<2.85 && vehicles.some(v => Math.abs(v.x - x) < 5 && Math.abs(v.z - z) < 5 &&
          bodyDistance(x, z, v) <= types[v.rideType].radius)) return false;
  }
  return true;
}

// Cast only in the character's forward cone. Occlusion, a protected bystander
// or a closed door must stop a shot before it can reach an adult behind them.
export function aimTarget(state, people, traffic = []) {
  if ((state.inCar&&!leaning(state)) || state.climb || state.seat || state.swimming || !canAirFire(state)) return null;
  const precise=Number.isFinite(state.aimPitch), eyeBase=worldHeight(state),start=eyeBase+1.61+jumpLift(state);
  const range=vehicleRange(state),from=firingPoint(state);
  const sx = Math.sin(from.heading), sz = Math.cos(from.heading);
  const vehicles = state.interior ? [] : sightVehicles(state,traffic).filter(v=>types[v.rideType].radius>.6);
  let best = null, bestScore = Infinity;
  const wildlife=state.x>523-range?huntingTargets(state,range):null;
  for (const actor of wildlife?people.concat(wildlife):people) {
    const game=actor.wildlife&&wildlife?.includes(actor);
    const injured=state.down[actor.id];
    const beast=actor.kind==='beast'&&actor.beast&&actor.visible&&actor.contractKind==='target'&&actor.pose!=='down';
    const onGround=injured?.patient && injured.until>state.time && actor.pose==='down' &&
      (!injured.fatal || state.graphicHits!==false) &&
      state.rating==='brutal' && precise && state.aimPitch>.02 && actor.visible && actor.adult===true &&
      !injured.transported && !injured.carried && !actor.family && !actor.animal && !actor.storyActor &&
      !actor.responder && !actor.protected && !actor.teacher && actor.kind!=='child' && actor.kind!=='medic';
    if ((!onGround&&(!game&&!beast&&!canBeInjured(actor)||injured?.until>state.time)) || (actor.interior ?? null)!==state.interior ||
        (actor.unit || '') !== (state.unit || '')) continue;
    const dx = actor.x - from.x, dz = actor.z - from.z, d = Math.hypot(dx, dz);
    const forward = dx * sx + dz * sz;
    const offset = Math.abs(dx * sz - dz * sx);
    const score = d + offset * 5;
    const allowance=precise?(state.scoped?.32+forward*.0024:.44+forward*.021)+(beast?.31:game?.23:0):.52+forward*.19;
    if (d > range || forward < 0.25 || offset > allowance+(onGround?.75:0) || score >= bestScore) continue;
    const base=actor.y??(state.interior?0:terrainHeight(actor.x,actor.z)+.1);
    const height=precise?aimHeight(state,forward,eyeBase):base+1.15;
    let point=actor,end=height;
    if(onGround&&(injured.settled||state.time-injured.injuredAt>.73)){
      const drop=(start-height)/(forward-.11);
      const contact=contactPoint(from,actor,height-base,drop,true);
      if(contact.error>1.8&&(offset>allowance||height<base-.06||height>base+.74))continue;
      point={x:actor.x+contact.x,z:actor.z+contact.z};
      end=base+contact.y;
    }else if(game){
      if(precise&&(height<base-.03||height>base+actor.den.height+.1))continue;
      if(!precise)end=base+actor.den.height*.62;
    }else if(precise&&(height<base-.06||height>base+(beast?2.86:1.96)))continue;
    if (!clearLine(state, from, point, 1.15, vehicles,precise||game?{start,end}:null)) continue;
    const between = (other, r) => {
      const along = ((other.x - from.x) * dx + (other.z - from.z) * dz) / d;
      if(precise && other.y!=null && start+(height-start)*(along/d)>other.y+2)return false;
      return along >= 0 && along < d && Math.abs((other.x - from.x) * dz - (other.z - from.z) * dx) < r * d;
    };
    if (people.some(other => other !== actor && other.visible && other.pose !== 'down' &&
        (other.interior ?? null) === state.interior && (other.unit || '') === (state.unit || '') && between(other, 0.52))) continue;
    if(game){
      const obstacle=traceStreet(state,people,traffic);
      if(obstacle&&(obstacle.distance??distance(from,obstacle))<d)continue;
    }
    best = actor;
    bestScore = score;
  }
  return best;
}

// Only a failed handover leaves loose cash. Compliant residents have already
// paid, and passers-by, officers and scripted scenes never create loot.
export function dropWallet(s,actor) {
  const counter=actor.counter;
  if(s.rating!=='brutal' || s.interior || actor.interior || !counter?.cash ||
    !(actor.resistUntil>s.time) || !actor.adult || actor.family || actor.storyActor ||
    actor.responder || actor.protected || actor.teacher || actor.kind==='child' || isOfficer(actor) || !claimWallet(s,actor)) return;
  const angle=Math.atan2(actor.x-s.x,actor.z-s.z);
  let {x,z}=actor;
  // A fallen body remains solid. Keep the wallet within reach from the
  // approach side, on either flank if there is space.
  for (const turn of [Math.PI/2,-Math.PI/2]) {
    const dx=.76*Math.sin(angle+turn),dz=.76*Math.cos(angle+turn);
    if (!groundFits(s,x+dx*.5,z+dz*.5,.28) || !groundFits(s,x+dx,z+dz,.35)) continue;
    x+=dx;
    z+=dz;
    break;
  }
  const drops=s.cashDrops ??= [];
  if(drops.length>=6) drops.shift();
  drops.push({ x,z,id:'wallet-'+actor.id,amount:counter.cash,ready:s.time+.65,until:s.time+45 });
  actor.counter=null;
  notify(s,'Bargeld auf dem Boden · Zum $ laufen');
}

// Aiming is prediction. Only a confirmed injury can start a performance.
// Keep a small history so a second shot cannot cancel the first fall.
function recordImpact(s,actor,contact){
  const e=s.shot;
  if(!actor || actor.pose!=='down' || actor.injuredAt!==s.time){
    e.hit=null;e.hitId=undefined;
    return;
  }
  if(s.rating!=='brutal')return;
  const dx=actor.x-e.x,dz=actor.z-e.z;
  const angle=Math.atan2(dx,dz), heading=actor.heading||0;
  const ground=actor.y??(s.interior?.05:terrainHeight(actor.x,actor.z)+.1);
  e.blood=true;
  if(s.leap)s.leap.hits++;
  e.hitHeight=contact?.y??1.17;
  e.fragmentSide=contact?.side??(Math.sin(angle-heading)<0?-1:1);
  if(contact){
    e.zone=contact.zone;
    e.offsetX=contact.x;
    e.offsetZ=contact.z;
  }
  const order=s.impactCount??0;
  s.impactCount=(order+1)%3;
  const impacts=s.liveImpacts??=[];
  if(impacts.length>=6)impacts.shift();
  e.fragment=impactPiece(s,actor,e);
  registerHit(s,actor,e);
  const style=e.zone==='leg'?1:e.zone==='head'?2:e.zone==='arm'?0:order;
  impacts.push({id:actor.id,at:s.time,interior:s.interior,unit:s.unit,style,angle,heading,
    fragment:e.fragment,zone:e.zone,
    radio:actor.raidOfficer&&actor.id==='kanal-1',
    side:e.fragmentSide,height:e.hitHeight,x:actor.x,z:actor.z,ground});
}

export function shoot(state, people, traffic = [], interval=.48) {
  // During a leap the trigger and player input keep real time. The world
  // clock still owns bullet effects, NPC movement and the landing.
  if (atSchool(state) || !state.aiming || triggerAge(state)<interval || (state.inCar&&!leaning(state)) || state.climb ||
      state.seat || state.swimming || !canAirFire(state) || state.life?.item==='mg'&&state.rating!=='brutal') return false;
  const target = aimTarget(state, people, traffic);
  state.lastShot = state.time;
  state.disturbance = { kind: 'shot', at: state.time, x: state.x, z: state.z };
  const from=firingPoint(state);
  state.shot = { x: from.x, z: from.z, heading: from.heading, at: state.time,
    hit: target ? { x: target.x, z: target.z } : null,hitId:target?.id,interior: state.interior,
    unit:state.unit, weapon:state.life?.item, player:true, blood:false };
  if(target?.wildlife&&claimShot(state,target))return true;
  const entry=target&&state.down[target.id];
  let contact;
  if(target&&Number.isFinite(state.aimPitch)&&!target.beast){
    const d=(target.x-from.x)*Math.sin(from.heading)+(target.z-from.z)*Math.cos(from.heading);
    const eye=worldHeight(state),height=aimHeight(state,d,eye);
    const base=target.y??(state.interior?0:terrainHeight(target.x,target.z)+.1);
    contact=contactPoint(from,target,height-base,(1.61+jumpLift(state)+eye-height)/(d-.11),
      entry?.patient&&(entry.settled||state.time-entry.injuredAt>.73));
  }
  if(respondToShot(state,target)){recordImpact(state,target,contact);return true;}
  if(entry?.patient&&target.pose==='down'&&!entry.transported){
    state.shot.secondImpact=true;
    mortalHit(state,entry);
    recordImpact(state,{...target,injuredAt:state.time},contact);
  }else if(target?.beast){
    // The creature has a separate rig and fall. A human injury here would
    // register a second body, radio for a stretcher and drop a wallet.
    target.pose='down';
    target.injuredAt=state.time;
    state.shot.blood=state.rating==='brutal';
  }else if (target && requestAid(state, target, 'shot')) {
    if(!state.inCar&&!Number.isFinite(state.aimPitch))state.heading = Math.atan2(target.x - state.x, target.z - state.z);
    reportIncident(state, target.name || 'Notruf', 'Schussverletzung', 3);
    damageTrust(state, target);
    dropWallet(state,target);
    target.injuredAt=state.time;
    recordImpact(state,target,contact);
  }
  if (inBankScene(state)) {
    notify(state, 'Alarm in der Bank · Achte auf die Einsatzzeit.');
    return true;
  }
  const prior=state.stars;
  raiseAlarm(state, target?.beast?1:target ? 3 : Math.min(3, state.stars + 1), target?.beast?24:target ? 52 : 30,!!target);
  // A civilian call takes time. Never restart this clock on a burst, delay
  // an eyewitness officer or compete with the prologue and escape clocks.
  const unit=state.police;
  if (!prior && state.rating==='brutal' && state.film?.scene==='free' && !target?.beast &&
      !isOfficer(target||{}) && !(unit.active && detect(state,unit.officer||unit))) {
    unit.reporting=true;
    unit.graceUntil=state.time+5;
  }
  if(state.stars>=4&&state.stars>prior)reportIncident(state,'Leitstelle',wantedNames[state.stars]+' angefordert');
  revealCoat(state);
  if(target||state.life?.item!=='mg'||!(state.burstReport>state.time))
    notify(state, target?.beast?'Bigfoot getroffen · Rotes Funklicht suchen':target ? 'Person getroffen · Rettungsdienst alarmiert' :
      unit.reporting && unit.graceUntil>state.time ? 'Schuss gehört · Notruf läuft' : 'Schuss gemeldet · Polizei unterwegs');
  return true;
}

function secureBase(state) {
  if (state.interior) return;
  const mission=state.profession;
  if(mission?.active&&mission.storm==='rescue'&&state.rating==='friendly'){
    state.trespassing=false;
    return;
  }
  const zone = militaryZone;
  const near = state.x >= zone.minX - 13 && state.x <= zone.maxX + 13 && state.z >= zone.minZ - 13 && state.z <= zone.maxZ + 13;
  if (near && !state.baseWarning) notify(state, 'Militärbasis · Sperrgebiet hinter dem Zaun. Umkehren!');
  state.baseWarning = near;
  const inside = isMilitary(state.x, state.z);
  if (inside) {
    if (!state.trespassing) {
      notify(state, 'Wachschutz · Verlasse sofort die Basis!');
      reportIncident(state, 'Wachschutz', 'Sperrgebiet betreten', 2);
    }
    raiseAlarm(state, 2);
  }
  state.trespassing = inside;
}

const cover = new Set(['shrub', 'bush', 'oak', 'fir', 'poplar', 'tree', 'hedge', 'planter']);

function concealment(s) {
  if (s.interior) return 'Gebäude';
  if (s.onRoof || s.swimming || s.altitude > 1) return '';
  if (s.smokeUntil > s.time && Math.hypot(s.x - s.smokeX, s.z - s.smokeZ) < 10) return 'Rauch';
  if (underCover(s)&&!(s.time-s.lastShot<1.2)&&!s.aiming)return 'Unterstand';
  if (s.inCar || s.jumpAge || Math.abs(s.speed) > 4.45 || s.aiming || s.time-s.lastShot<1.2) return '';
  return nearbyProps(s, 5.6).some(p => cover.has(p.kind) && !p.tipped && !p.felled &&
    boxHit(s.x,s.z,1.3,p)) ? 'Gebüsch' : '';
}

export function detect(s, source) {
  if (!source || source.visible===false || source.pose==='down' || s.customCast || s.interior ||
      s.police.hidden || s.onTrain || s.busRide || s.swimming || s.climb || s.onRoof || s.altitude>=4)return false;
  const range=difficulty(s).sight*(s.night ? .82 : 1)*(s.inCar ? 1.42 : 1);
  return distance(source,s)<sightRange(s,source,range) && isLand(s.x,s.z) && clearLine(s,source,s,1.45);
}

function leaveVehicle(s, v, traffic, target, backup = false) {
  const treating=Object.values(s.down).filter(e=>e.patient?.kind==='police'&&e.until>s.time);
  const replacement=treating.length&&!backup?
    ['Liv','Noa','Jana','Sam'].find(name=>!treating.some(e=>e.patient.name===name))||'Einsatzleitung':'Liv';
  const rapid=v===s.police.rapid;
  const prefix=rapid?'rapid-':backup?'perimeter-':'patrol-';
  const lead=rapid?{id:'rapid-agent',name:'Mira',kind:'police',role:'Agentin',variant:8,special:true}:
    {id:prefix+'officer',kind:'police',name:backup?'Tom':replacement,role:'Polizist',variant:backup?7:replacement==='Liv'?2:5};
  const officer = getOut(s, v, v.survivor||lead, traffic, target);
  if (!officer) return;
  if(!v.survivor){
    // Try the opposite side first. A wall may force both out of the same door.
    const other={x:2*v.x-officer.x,z:2*v.z-officer.z};
    v.partner=getOut(s,v,{id:prefix+'partner',kind:'police',role:'Polizist',special:rapid,
      name:rapid?'Lars':backup?'Pia':'Jan',variant:backup?4:6},traffic,other,[officer]);
    if(!v.partner){v.driver=true;return;}
    v.partnerDoor={x:v.partner.x,z:v.partner.z};
  }
  v.paired=true;
  v.officer = officer;
  v.returnTo = { x: officer.x, z: officer.z };
  v.speed = 0;
  officer.pose = backup ? 'phone' : 'run';
  if(!backup) {
    v.approachAt=null;
    v.contact=s.time+.52;
    if(!s.interior && distance(v,s)<30)notify(s,'Streife hält · Die Polizei steigt aus.');
  }
}

// Keep the surviving officer in the same car. Medical crews retain their own
// patient records, even when both occupants are hit during the same tick.
function checkCrew(s,v,traffic){
  if(!v?.paired||v.driver)return;
  if(v.partner?.pose==='down')v.partner=null;
  if(v.officer?.pose==='down')v.officer=null;
  if(v.partner&&v.officer)return;
  if(v.partner){
    if(v.graceUntil>s.time)return;
    v.officer=v.partner;
    v.returnTo=v.partnerDoor;
    v.partner=null;
    v.approachAt=v.closeSince=null;
  }
  if(v.officer){
    const {id,name,kind,role,variant,special}=v.officer;
    v.survivor??={id,name,kind,role,variant,special};
    return;
  }
  v.speed=0;
  v.emergency=false;
  const vehicleId=freeTrafficId(s,traffic);
  if(!vehicleId||v.burnUntil!=null)return;
  const {x,z,heading,rideType,damage,crush,paint}=v;
  s.fleet.push({vehicleId,x,z,heading,rideType,damage,crush,paint});
  Object.assign(v,{active:false,visible:false,solid:false,paired:false,survivor:null,phase:'idle',route:null,order:null,interview:null});
  if(v===s.roadblock)s.roadblock=null;
  if(v===s.police.rapid)s.police.rapid=null;
  s.saveDue=true;
  if(damage<100)notify(s,'Streifenwagen frei · Du kannst einsteigen.');
}

function coverPartner(s,v,dt,traffic){
  const a=v?.partner;
  if(!a)return;
  s.responders.push(a);
  if(v.phase==='return'||!v.officer||v.graceUntil>s.time||s.inCar&&Math.abs(s.speed)>2||!detect(s,a))return;
  const angle=Math.atan2(v.x-s.x,v.z-s.z)+.85;
  const r=s.inCar?4.5:2.1;
  const flank={x:s.x+Math.sin(angle)*r,z:s.z+Math.cos(angle)*r};
  if(onFoot(s,a,flank,dt,traffic,difficulty(s).run,.48)){
    a.heading=Math.atan2(s.x-a.x,s.z-a.z);
    a.pose='talk';
  }
}

function boardAgain(s, v, dt, traffic) {
  if (!v.officer) return true;
  const second=!v.partner||walkBack(s,v,v.partner,v.partnerDoor,dt,traffic,4.4);
  if (!walkBack(s, v, v.officer, v.returnTo, dt, traffic, 4.4)||!second) return false;
  v.officer = null;
  v.partner = null;
  v.driver = true;
  v.door = 1;
  v.leaveAt = s.time + 0.7;
  v.route = null;
  return true;
}

function goBack(s, v, dt, traffic) {
  if(!v.officer&&v.driver===false&&s.down['patrol-officer']?.patient)return;
  v.phase = 'return';
  v.emergency = false;
  const offscreen = !s.interior && distance(v, s) > 145;
  if (!offscreen && (v.contact > s.time || !boardAgain(s, v, dt, traffic) ||
      !driveTo(s, v, localDepot(v,policeBay), dt, traffic, 18.5, 2.5))) return;
  v.officer = null;
  v.partner=v.survivor=null;
  v.paired=false;
  Object.assign(v, { active: false, phase: 'idle', route: null, speed: 0, visible: false, solid: false });
}

// Keep severity separate from the search intensity. Stars can fade while
// dispatch is still en route. The phone's incident history survives a reload.
export function recordRobbery(s,outcome,food=false) {
  const v=s.police;
  const observed=!s.interior && v.active && !(v.graceUntil>s.time) && detect(s,v.officer || (v.driver!==false && v));
  const level=food?1:observed||outcome.shop||outcome.brave?2:1;
  raiseAlarm(s,level,36);
  reportIncident(s,outcome.name,food?'Diebstahl':outcome.shop?'Ladenüberfall':'Raub gemeldet');
  if(observed)reportIncident(s,v.officer?.name||'Streife','Raub beobachtet');
}

function evidence(s) {
  const since=s.police.caseSince??s.time-120;
  const closed=s.life.history.indexOf(s.police.closedReport);
  const reports=s.life.history.filter((h,i)=>i>closed && h.at>=since-.05 && h.at<=s.time && h.reason);
  const claim=reports.find(h=>h.reason==='Raub gemeldet');
  const level=reports.reduce((n,h)=>Math.max(n,h.level),s.stars);
  const unconfirmed=claim && reports.length===1 && !s.police.noMoreQuestions && level<3;
  const confirmed=s.police.noMoreQuestions || reports.length && !unconfirmed;
  return {claim:unconfirmed?claim:null,level,detain:level>=3 || !!confirmed};
}

function takeIntoCustody(s,officer,level) {
  s.detained=true;
  s.custodyLevel=level;
  s.arrestingOfficer=officer;
  s.aiming=false;
  s.stars=0;
  s.police.interview=null;
  s.police.light=null;
  s.police.order=null;
  s.police.released=true;
  notify(s,'Festnahme · Du wirst zur Wache gebracht.',officer.name);
}

function conclude(s, v, detain=false) {
  v.interview=null;
  v.order=null;
  v.surrender=null;
  const level = s.stars;
  v.contact = s.time + 2.2;
  v.released = true;
  v.route = null;
  v.officer.pose = 'talk';
  v.officer.heading = Math.atan2(s.x - v.officer.x, s.z - v.officer.z);
  const proof=evidence(s);
  if (level>=3 || s.rating==='brutal' && (detain || proof.detain)) {
    takeIntoCustody(s,v.officer,proof.level);
    return;
  }
  const fine = level === 2 ? Math.min(s.money, 16) : 0;
  s.money-=fine;
  s.stars=level===2?1:0;
  s.attentionFadesAt=s.time+20;
  notify(s,fine?'Polizeikontrolle · $'+fine+' Busse':'Verwarnung · Pass bitte auf die Leute auf.',v.officer.name);
}

// Only the patrol can impose the outcome. The phone signals a voluntary stop,
// without moving the officer or bypassing documentary evidence.
export function caseDetails(s) {
  const v=s.police, proof=evidence(s);
  const fine=Math.min(s.money,16);
  const detain=proof.detain && s.rating==='brutal' || s.stars>=3;
  const eligible=s.stars>0 && s.rating==='brutal' && !v.released && !v.interview && !v.surrender &&
    !(v.graceUntil>s.time) &&
    !s.detained && !s.arrest && !s.jail && !s.defeat && !s.interior && !s.inCar && !s.onTrain &&
    !s.busRide && !s.climb && !s.onRoof && !s.swimming && !s.jumpAge && !s.seat &&
    !s.construction?.operating && !inOpening(s) && !(s.film.scene==='evade' && s.time<s.film.dispatchAt);
  return {eligible,detain,claim:proof.claim,level:proof.level,preview:detain?
    'Festnahme · '+(proof.level>=3?11:proof.level===2?8:6)+' Min. Haft · $'+s.money+' Bargeld eingezogen':
    s.stars===2 && fine?'Kooperation · $'+fine+' Busse':'Kooperation · Verwarnung'};
}

export function offerSurrender(s) {
  if(!caseDetails(s).eligible)return false;
  const v=s.police;
  s.aiming=s.scoped=false;
  s.life.item='none';
  v.surrender={x:s.x,z:s.z,since:s.time};
  cut(s,'surrender');
  v.lastSeen={x:s.x,z:s.z,time:s.time};
  s.saveDue=true;
  notify(s,'Standort übermittelt. Warte auf die Streife. Weglaufen gilt als Flucht.');
  return true;
}

// The optional duel is only available against the visible, approaching
// patrol officer. Draw the button and accept input under identical conditions.
export function duelOfficer(s) {
  const v=s.police, a=v.officer;
  if (s.rating!=='brutal' || !s.stars || !v.active || v.released || v.interview || v.surrender ||
      v.graceUntil>s.time || s.detained || s.arrest || s.jail || s.defeat || s.inCar || s.jumpAge ||
      s.seat || s.construction?.operating || atSchool(s) || !['patrol-officer','patrol-partner'].includes(a?.id) ||
      !canBeInjured(a) || distance(a,s)>14 || !detect(s,a))return null;
  return a;
}

function officerDown(s,a,fall){
  // The visible duel may start as soon as a patrol leaves its vehicle. The
  // officer belongs where the round ended, not back at the old car door.
  const valid=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.z)&&distance(s,p)<5.4&&
    distance(s,p)>.92&&groundFits(s,p.x,p.z,.42)&&vacantAt(s,p.x,p.z,.4)&&clearLine(s,s,p,1.3);
  if(!valid(fall)){
    fall=null;
    const facing=Math.atan2(a.x-s.x,a.z-s.z);
    search:for(const radius of [1.92,1.34,2.5])for(const turn of [0,1,-1,2,-2,3,-3,4]){
      const angle=facing+turn*Math.PI/4;
      const p={x:s.x+Math.sin(angle)*radius,z:s.z+Math.cos(angle)*radius};
      if(valid(p)){fall=p;break search;}
    }
  }
  if(fall){
    const {x,z}=fall;
    Object.assign(a,{x,z,y:terrainHeight(x,z)+.08,heading:Math.atan2(s.x-x,s.z-z)});
  }
  requestAid(s,a,'fight');
}

export function settlePoliceDuel(s,{won=false,fled=false,damage=0,fall=null,finisher=''}={}) {
  const a=duelOfficer(s);
  if(!a)return false;
  const v=s.police;
  if(Number.isFinite(damage)&&damage>0){
    s.health=Math.max(1,s.health-Math.round(damage));
    injureHero(s,damage>35?'arm':'bruise',22);
  }
  s.aiming=s.scoped=false;
  s.saveDue=true;
  reportIncident(s,a.name,'Angriff auf die Streife',3);
  if(!won && !fled) {
    takeIntoCustody(s,a,3);
    return true;
  }
  raiseAlarm(s,3,48);
  v.noMoreQuestions=true;
  v.order=v.light=v.approachAt=null;
  v.graceUntil=s.time+(won?10:3);
  if(won){
    officerDown(s,a,fall);
    const patient=s.down[a.id];
    if(patient?.patient){
      // The fight already showed the officer falling. Resume on the
      // pavement at the end pose without replaying the fall.
      patient.settled=true;
      if(finisher==='grip'&&detailedImpact(s,a)){
        patient.wound='arm+';
        patient.losses=(patient.losses||0)|8;
      }
    }
  }
  else a.pose='phone';
  notify(s,won?'Streife ruft Verstärkung · 10 s Vorsprung':'Losgerissen · 3 s Vorsprung');
  return true;
}

export function dispatchStreetDuel(s,actor,{detain=false}={}) {
  if(s.rating!=='brutal' || s.interior || s.jail || s.arrest || s.detained || s.defeat ||
      !canBeInjured(actor) || isOfficer(actor))return false;
  raiseAlarm(s,2,42);
  reportIncident(s,actor.name||'Passant','Überfall gemeldet',2);
  s.police.noMoreQuestions=true;
  if(detain) {
    s.police.surrender={x:s.x,z:s.z,since:s.time,defeated:true};
    s.aiming=s.scoped=false;
    s.life.item='none';
  }
  s.saveDue=true;
  notify(s,detain?'Polizei gerufen · Warte auf die Streife.':'Überfall gemeldet · Streife unterwegs.');
  return true;
}

export function canChallengeOfficer(s,actor) {
  if(s.stars&&s.police?.hidden)return false;
  if (s.rating!=='brutal' || s.inCar || s.jail || atSchool(s) || !actor?.visible || actor.teacher || actor.protected ||
      !isOfficer(actor) || !canBeInjured(actor) || (actor.unit||'')!==(s.unit||'') ||
      (actor.interior||null)!==(s.interior||null) || distance(s,actor)>=4 || !clearLine(s,actor,s,1.45)) return false;
  return true;
}

export function challengeOfficer(s,actor) {
  if(!canChallengeOfficer(s,actor))return false;
  s.police.interview=null;
  actor.pose='talk';
  actor.heading=Math.atan2(s.x-actor.x,s.z-actor.z);
  actor.talkUntil=s.time+2;
  reportIncident(s,actor.name,'Angriff auf die Streife',3);
  takeIntoCustody(s,actor,Math.max(3,s.stars));
  return true;
}

// Only one uncorroborated street complaint permits bargaining. Establish
// credibility at the stop so reopening the speech bubble cannot reroll it.
export function answerOfficer(s,choice) {
  const v=s.police, stop=v?.interview;
  if (!stop || !v.officer || s.time>=stop.until || distance(s,v.officer)>=4 ||
      !['cooperate','explain','threat'].includes(choice)) return false;
  if (choice==='threat') return challengeOfficer(s,v.officer);
  if (choice==='explain' && !stop.credible) {
    conclude(s,v,true);
    return true;
  }
  if (choice==='cooperate') {
    s.aiming=false;
    s.life.item='none';
  } else s.stars=1;
  cut(s,'believed',v.officer,{priority:true});
  conclude(s,v);
  return true;
}

function flee(s) {
  const v=s.police;
  v.surrender=null;
  v.noMoreQuestions=true;
  v.order=null;
  raiseAlarm(s,Math.min(3,s.stars+1));
  reportIncident(s,v.officer?.name || 'Streife','Flucht vor der Kontrolle');
  notify(s,'Kontrolle abgebrochen · Die Streife folgt dir.');
}

function pursue(s, dt, traffic) {
  const v = s.police;
  const tuning=difficulty(s);
  if(v.surrender){
    if(!s.stars || v.released)v.surrender=null;
    else if(s.time-v.surrender.since>=30){
      v.surrender=null;
      notify(s,'Keine Streife am Treffpunkt. Die normale Fahndung läuft weiter.');
    }
    else if(s.interior||s.inCar||s.aiming||s.onTrain||s.busRide||s.lastShot>v.surrender.since||distance(v.surrender,s)>4)flee(s);
    else {
      v.lastSeen={x:s.x,z:s.z,time:s.time};
      // Keep the case active briefly. A blocked unit cannot suspend the clock forever.
      s.attentionFadesAt=Math.max(s.attentionFadesAt,s.time+2);
    }
  }
  if (v.interview) {
    const stop=v.interview;
    if (!detect(s,v.officer) || s.inCar || !s.stars || s.lastShot>=stop.since ||
        distance(v.officer,s)>=3.8 || s.stars!==stop.level) {
      v.interview=null;
      if(s.stars) flee(s);
    } else {
      v.officer.heading=Math.atan2(s.x-v.officer.x,s.z-v.officer.z);
      if (s.time>=stop.until) conclude(s,v,true);
      return;
    }
  }
  v.door = Math.max(0, (v.door || 0) - dt);
  const previous = v.hidden;
  v.hidden = s.stars && !v.surrender && !v.released ? concealment(s) : '';
  if(v.hidden==='Gebüsch'&&!previous)cut(s,'bush');
  if (v.hidden && !previous) notify(s, v.hidden + ' · Du bist ausser Sicht.');
  if(s.stars && v.graceUntil>s.time){
    v.emergency=false;
    v.light=null;
    v.phase='grace';
    v.speed=0;
    return;
  }
  v.reporting=false;
  if (s.stars && s.time >= s.attentionFadesAt) {
    s.stars--;
    s.attentionFadesAt = s.time + 20;
    s.saveDue=true;
    if (!s.stars) {
      v.serious=[];
      v.disguise=null;
      notify(s, 'Fahndung beendet.');
    }
  }
  if (!s.stars || v.released) {
    v.light=null;
    v.approachAt=null;
    v.closedReport=s.life.history.at(-1);
    v.surrender=null;
    v.noMoreQuestions=false;
    v.order=null;
    if (v.active) goBack(s, v, dt, traffic);
    return;
  }
  if (!v.active) {
    if(s.down['patrol-officer']||s.down['patrol-partner'])return;
    if (!depart(s, v, localDepot(s,policeBay), traffic, s.stars >= 3 ? 1.35 : 2.25)) return;
    v.lastSeen ??= { ...incidentPoint(s), time: s.time };
  }
  v.emergency = true;
  // Empty cars cannot see through walls or arrest someone on the officer's
  // behalf. A helicopter fix updates the route, never the arrest predicate.
  const observer=v.officer || (v.driver!==false && !disabled(s,v) && v);
  const visible=detect(s,observer);
  const spotted=sweep(s,dt,tuning.lock);
  if(spotted){
    revealCoat(s);
    v.lastSeen={x:s.x,z:s.z,time:s.time};
    s.attentionFadesAt=Math.max(s.attentionFadesAt,s.time+12);
    notify(s,'Standort an die Streife gemeldet.');
  }
  if (visible) {
    if(masked(s)&&distance(observer,s)<5)revealCoat(s);
    v.lastSeen = { x: s.x, z: s.z, time: s.time };
    if(s.inCar && types[s.rideType])v.vehicleNote={ride:s.rideType,until:s.time+24};
    if (s.stars > 1) s.attentionFadesAt = Math.max(s.attentionFadesAt, s.time + 12);
  }
  if (!v.officer && (s.time < v.leaveAt || disabled(s, v) || !v.survivor&&s.down['patrol-officer'])) {
    v.speed = 0;
    v.phase = s.interior || s.swimming || v.hidden ? 'search' : 'dispatch';
    return;
  }
  v.phase = visible ? 'chase' : 'search';
  const target = v.lastSeen;
  const moving = visible && s.inCar && Math.abs(s.speed) > 2;
  if(!v.officer || !visible || moving){
    v.approachAt=null;
    v.closeSince=null;
    if(!visible)v.order=null;
  }
  if(v.officer && visible && !moving && distance(v.officer,s)<14)v.approachAt??=s.time;
  if (s.rating==='brutal' && !v.noMoreQuestions && !v.surrender && v.officer) {
    if (v.order && (distance(v.order,s)>6 || moving)) flee(s);
    else if (!v.order && visible && !moving && distance(v.officer,s)<12) {
      v.order={x:s.x,z:s.z};
      cut(s,'order',v.officer);
      notify(s,'Polizei! Stehen bleiben. Flucht verschärft die Fahndung.',v.officer.name);
    }
  }
  if(v.damage>=100&&!v.officer) {leaveVehicle(s,v,traffic,target);return;}
  if (v.officer && !(v.damage>=100) && (moving || distance(v,target)>50 && distance(v.officer,target)>28)) {
    if (!boardAgain(s, v, dt, traffic)) return;
  }
  if (!v.officer) {
    // Approach the lane ahead of a visible driver. A driver who turns or
    // breaks line of sight can still evade the interception.
    const lead=moving&&s.stars>=2&&s.speed>4?Math.min(28,s.speed*1.5):0;
    const aim={x:s.x+lead*Math.sin(s.heading),z:s.z+lead*Math.cos(s.heading)};
    const cutOff=lead&&isRoad(aim.x,aim.z)&&distance(v,aim)<distance(v,s)+lead*.6;
    const parked=driveTo(s,v,cutOff?aim:target,dt,traffic,tuning.drive+s.stars*.45,cutOff?1.8:moving?6:11.6);
    if(moving || distance(v,target)>50 || !parked && (distance(v,target)>29 || v.speed>3.5))return;
    leaveVehicle(s, v, traffic, target);
    return;
  }
  const officer = v.officer;
  if(s.time<v.contact)return;
  if(searchArea(s,officer,target,visible,dt,traffic)){
    v.closeSince=null;
    return;
  }
  const range = s.inCar && visible ? (types[s.rideType]?.axle ?? 1.2) + 1.72 : 1.68;
  if (!onFoot(s,officer,target,dt,traffic,tuning.run,range)){
    v.closeSince=null;
    return;
  }
  if (!visible || s.jumpAge || distance(officer,s)>range || !detect(s,officer)) {
    v.closeSince=null;
    officer.pose = 'phone';
    return;
  }
  officer.pose='talk';
  officer.heading=Math.atan2(s.x-officer.x,s.z-officer.z);
  v.closeSince??=s.time;
  if(v.approachAt==null || s.time-v.approachAt<tuning.contact || s.time-v.closeSince<.52)return;
  const claim=evidence(s).claim;
  if (s.rating==='brutal' && claim && !v.surrender && !s.inCar && !s.jail && !s.customCast) {
    const roll=(Math.floor(claim.at*10)+claim.who.length+(s.day||1))%5;
    v.credible??=roll<2 && !s.aiming;
    v.interview={since:s.time,until:s.time+14,level:s.stars,credible:v.credible};
    cut(s,'report',v.officer,{priority:true});
    v.phase='interview';
    v.light=null;
    v.officer.pose='talk';
    v.officer.heading=Math.atan2(s.x-v.officer.x,s.z-v.officer.z);
    s.attentionFadesAt=Math.max(s.attentionFadesAt,s.time+16);
    notify(s,'Polizeikontrolle · 14 Sekunden für deine Aussage.',v.officer.name);
  } else conclude(s, v);
}

// A second car comes from the station and turns across the next clear
// stretch of street. The closure has a real footprint and can be outflanked.
function junctionAhead(s) {
  const horizontal = Math.abs(Math.sin(s.heading)) > 0.7;
  const sign = Math.sign((horizontal ? Math.sin(s.heading) : Math.cos(s.heading)) * (s.speed || 1)) || 1;
  const axis = horizontal ? 'x' : 'z', cross = horizontal ? 'z' : 'x';
  const heading = horizontal ? 0 : Math.PI / 2;
  const lead=Math.max(76,Math.min(210,Math.abs(s.speed)*10));
  for (const ahead of [lead,lead*.81,54,36,93]) {
    const xz = { [axis]: s[axis] + sign * ahead, [cross]: s[cross] };
    if (Math.abs(xz[axis] / BLOCK - Math.round(xz[axis] / BLOCK)) < 0.14 ||
        !isRoad(xz.x, xz.z) || !footprintFree('police', xz.x, xz.z, heading, s)) continue;
    return { ...xz, heading };
  }
  return null;
}

function perimeter(s, dt, traffic) {
  let v = s.roadblock;
  const needed = s.stars >= 2 && !s.police.released && !(s.police.graceUntil>s.time);
  if (!v && needed && !s.down['perimeter-officer']&&!s.down['perimeter-partner'] && !s.interior && !s.swimming && s.inCar && Math.abs(s.speed) > 4) {
    const target = junctionAhead(s);
    if (target) {
      v = { id: 'perimeter-car', rideType: 'police', target };
      if (!depart(s, v, localDepot(s,policeBay), traffic, 3.25)) return;
      s.roadblock = v;
      notify(s,'Sperre gemeldet · '+Math.ceil(distance(s,target))+' m');
    }
  }
  if (!v) return;
  v.door = Math.max(0, v.door - dt);
  if(needed&&v.phase==='screen'&&s.inCar&&s.speed>4&&
      (v.target.x-s.x)*Math.sin(s.heading)+(v.target.z-s.z)*Math.cos(s.heading)<-6){
    const target=junctionAhead(s);
    if(target){v.target=target;v.route=null;}
  }
  if (!needed || v.phase === 'return') {
    goBack(s, v, dt, traffic);
    if (!v.active) {
      s.roadblock = null;
      return;
    }
  } else if(v.phase==='hold'){
    if(!v.officer)leaveVehicle(s,v,traffic,s,true);
    else if(!s.inCar&&detect(s,v.officer)&&distance(v,s)<18){
      const near=onFoot(s,v.officer,s,dt,traffic,difficulty(s).run,1.55);
      if(!near||s.jumpAge)v.closeSince=null;
      else if((s.time-(v.closeSince??=s.time))>difficulty(s).contact&&s.stars>=3)takeIntoCustody(s,v.officer,s.stars);
    }else v.closeSince=null;
  } else if (!disabled(s, v) && s.time >= v.leaveAt) {
    v.phase = 'screen';
    if (driveTo(s, v, v.target, dt, traffic, 27.8, 1.6)) {
      const heading = v.target.heading;
      if (footprintFree('police', v.x, v.z, heading, s) && vehicleClear(s, 'police', v.x, v.z, heading, traffic, v)) {
        v.heading = heading;
        v.phase = 'hold';
        leaveVehicle(s, v, traffic, s, true);
        notify(s, 'Die zweite Streife hat eine Strassensperre aufgebaut.');
      }
    }
  }
  if (v.officer) s.responders.push(v.officer);
  coverPartner(s,v,dt,traffic);
  s.responseVehicles.push(v);
}

// Only the resident being threatened can fight back. Clear sight, a short
// wind-up and two attempts keep retreat possible without a modal prompt.
function response(s,actor,people,traffic) {
  const counter=actor.counter;
  if(!counter || s.rating!=='brutal' || atSchool(s) || !canBeInjured(actor) || actor.resistUntil<=s.time ||
      actor.fleeUntil>s.time || s.inCar || s.climb || s.onRoof ||
      (actor.interior||null)!==(s.interior||null) || (actor.unit||'')!==(s.unit||'') ||
      s.time<counter.at || counter.hits>=2) return;
  const range=distance(s,actor);
  if(range>(counter.armed?11:1.9)) return;
  counter.at=s.time+.18;
  const vehicles=s.interior?[]:[s.parked,...s.fleet,...traffic].filter(v=>v?.visible!==false && types[v?.rideType]);
  if(!clearLine(s,actor,s,1.17,vehicles)) return;
  const dx=s.x-actor.x,dz=s.z-actor.z;
  if(people.some(a=>{
    if(a===actor || !a.visible || (a.interior||null)!==(s.interior||null)) return false;
    const t=((a.x-actor.x)*dx+(a.z-actor.z)*dz)/(range*range||1);
    return t>0 && t<1 && Math.hypot(actor.x+t*dx-a.x,actor.z+t*dz-a.z)<.68;
  })) return;
  counter.at=s.time+1.8;
  counter.hits++;
  actor.swingAt=s.time;
  const tuning=difficulty(s);
  if(counter.armed){
    // Reproducible across frame rates. Running and distance penalise aim,
    // with a reliable point-blank shot against a stationary target.
    const chance=tuning.aim+Math.max(0,3-range)*.2-Math.max(0,range-4)*.038-Math.min(.25,Math.abs(s.speed)*.04);
    const roll=(Math.abs(Math.floor(actor.resistUntil*10)*37+(actor.variant||0)*13+counter.hits*67)%100)/100;
    const avoided=dodgingShot(s);
    if(avoided||roll>=chance){
      s.shot={x:actor.x,z:actor.z,heading:Math.atan2(dx,dz)+.32,at:s.time,
        hit:null,interior:s.interior,unit:s.unit,blood:false};
      notify(s,avoided?'Ausgewichen!':'Gegenfeuer · Knapp daneben!');
      return;
    }
  }
  const damage=counter.armed?(tuning===levels.easy?9:tuning===levels.hard?18:14):6;
  s.health=Math.max(0,s.health-damage);
  injureHero(s,counter.armed?'arm':'bruise',counter.armed?19:12);
  if(counter.armed) s.shot={x:actor.x,z:actor.z,heading:Math.atan2(dx,dz),at:s.time,
    hit:{x:s.x,z:s.z},hitId:'hero',interior:s.interior,unit:s.unit,blood:true};
  notify(s,(counter.armed?'Gegenfeuer':'Gegenschlag')+' · '+s.health+' Leben · Geh auf Abstand.');
}

function checkPoliceCrash(s,traffic) {
  const hit=s.collision,v=s.police;
  if(v.stopUntil<=s.time)v.stoppedCar=null;
  if (!s.inCar || hit?.kind!=='vehicle' || !hit.otherId ||
      hit.at===v.crashAt || s.time-hit.at>.25 || Math.hypot(s.x-hit.x,s.z-hit.z)>6) return;
  const patrol=[v,s.roadblock,v.rapid,v.armour,v.tactical].find(car=>car?.active&&hit.otherId===car.id);
  if(!patrol && !s.fleet.some(car=>car.rideType==='police' && car.vehicleId===hit.otherId)) return;
  const stopped=patrol&&s.stars&&patrol.emergency&&!v.released&&!(v.graceUntil>s.time)&&
    !s.customCast&&s.film?.scene==='free'&&hit.speed>=3.2&&
    (patrol.x-s.x)*Math.sin(s.heading)+(patrol.z-s.z)*Math.cos(s.heading)>1;
  if(s.rating!=='brutal'&&!stopped)return;
  v.crashAt=hit.at;
  raiseAlarm(s,hit.speed>=16?3:2,42,hit.speed>=16);
  reportIncident(s,'Streife','Kollision mit einem Polizeiauto');
  v.noMoreQuestions=true;
  v.contact=s.time+2;
  if(stopped){
    s.speed=s.slip=s.drift=patrol.speed=0;
    v.stopUntil=s.time+2.5;
    v.stoppedCar=s.parked;
    patrol.leaveAt=v.stopUntil;
    if(patrol===s.roadblock)patrol.phase='hold';
    if((patrol===v||patrol===s.roadblock)&&!patrol.officer)leaveVehicle(s,patrol,traffic,s,patrol!==v);
    notify(s,'Polizei blockiert die Fahrt · Aussteigen!');
  }else notify(s,'Streifenwagen gerammt · Polizei nimmt die Verfolgung auf.');
}

const unitBehaviour={detect,boardAgain,goBack,takeIntoCustody,leaveVehicle,coverPartner};
export function updatePatrol(state, dt, traffic = [], people = []) {
  advanceAircraft(state,dt,traffic);
  state.responders ??= [];
  if(state.rating!=='brutal'&&state.stars>3)state.stars=3;
  // The scene may keep the previous response list as its collision input.
  if (!state.responseVehicles || state.extraVehicles === state.responseVehicles && state.responseVehicles.length)
    state.responseVehicles = [];
  state.responders.length = state.responseVehicles.length = 0;
  if(state.jail || state.arrest) {
    state.siren=0;
    state.report=null;
    state.police.light=null;
    if(state.jail)updateMedical(state,dt,traffic);
    return;
  }
  if(holdingDoor(state)){
    state.police.light=null;
    state.siren=state.film.scene==='raid'?.41:0;
    return;
  }
  if (inBankScene(state) || (state.film?.scene==='evade' && state.time<state.film.dispatchAt)) {
    state.police.light=null;
    if(inBankScene(state)) for(const e of Object.values(state.down))
      if(e.unit==='bank' && !e.transported) e.until=Math.max(e.until,state.time+8);
    if (state.stars && state.film.dispatchAt)
      state.attentionFadesAt=Math.max(state.attentionFadesAt,state.film.dispatchAt+32);
    state.siren=0;
    state.report=null;
    return;
  }
  checkPoliceCrash(state,traffic);
  for (const [id, entry] of Object.entries(state.down))
    if (state.time > entry.until + 8 && (!entry.patient||entry.hospitalAt&&!entry.vehicle)) delete state.down[id];
  if (state.report) {
    raiseAlarm(state, Math.max(1, state.stars), 30);
    const witness = state.report.witness || 'Passant';
    reportIncident(state, witness, 'Schuss gemeldet', state.stars);
    notify(state, witness + ' hat die Polizei gerufen.');
    state.report = null;
  }
  const blast=blastPatients(state,people);
  const victim = checkTraffic(state, dt, traffic, people) || blast;
  for(const a of people) if(a.counter) response(state,a,people,traffic);
  if (victim) {
    damageTrust(state, victim);
    raiseAlarm(state, Math.min(3, Math.max(2, state.stars + 1)), 42,true);
    reportIncident(state, victim.name || 'Verkehrszentrale', victim===blast?'Explosion mit Verletzten':'Verkehrsunfall mit Verletzten', state.stars);
  }
  secureBase(state);
  checkCrew(state,state.police,traffic);
  checkCrew(state,state.roadblock,traffic);
  checkCrew(state,state.police.rapid,traffic);
  if(!state.detained || state.police.released) pursue(state, dt, traffic);
  coverPartner(state,state.police,dt,traffic);
  perimeter(state, dt, traffic);
  if(state.stars>=3||state.police.tactical||state.police.rapid||state.police.armour)deployUnits(state,dt,traffic,unitBehaviour);
  updateMedical(state, dt, traffic);
  state.siren = 0;
  if (!state.interior) {
    for (const car of [state.police, ...state.responseVehicles]) {
      if (car.active && car.emergency && !disabled(state, car)) state.siren = Math.max(state.siren, 1 - distance(car, state) / 70);
    }
  }
}
