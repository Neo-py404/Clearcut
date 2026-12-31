import { injureHero } from './injuries.mjs';
import { outfitSet, streetOutfit } from './cast-art.mjs';
import { detailedImpact, detachPiece, validLosses } from './impact.mjs';
import { distance, groundFits } from './habitat.mjs';
import { recordDispatch } from './story-player.mjs';
import { footprintFree, types, vacantAt, vehicleClear } from './fleet.mjs';
import { countryRoads, terrainHeight } from './island.mjs';
import { isRoad } from './map.mjs';
import { inLicht } from './licht.mjs';
import { inAlps } from './alpen.mjs';
import { cableStops } from './licht-routes.mjs';
import { depart, driveTo, getOut, hospitalBay, incidentPoint, localDepot, onFoot, walkBack } from './dispatch.mjs';

export function canBeInjured(a) {
  return a?.visible && a.adult === true && a.id && !a.animal && !a.family && !a.storyActor && !a.responder &&
    !a.protected && !a.teacher &&
    a.kind !== 'child' && a.kind !== 'medic' && a.pose !== 'down' && a.pose !== 'patient';
}

// A person on a balcony shares an X/Z footprint with the road below it.
// A parked car must not relocate them, and a road crew cannot climb to them.
const elevated=(p,y)=>!p.interior&&Number.isFinite(y)&&y>terrainHeight(p.x,p.z)+1.7;

export function requestAid(s, actor, cause) {
  if (!canBeInjured(actor) || s.down[actor.id]?.until > s.time) return false;
  // A pedestrian spawned at a landmark may share a parked car's footprint.
  // Find the nearest reachable pavement before dispatching a stretcher.
  if(!actor.interior && !elevated(actor,actor.y) && !vacantAt(s,actor.x,actor.z,.38)){
    search:for(const radius of [.6,1.2,1.8,2.4,3.2,4.2])for(let i=0;i<16;i++){
      const x=actor.x+Math.sin(i*Math.PI/8)*radius,z=actor.z+Math.cos(i*Math.PI/8)*radius;
      if(!groundFits(s,x,z,.38)||!vacantAt(s,x,z,.38))continue;
      Object.assign(actor,{x,z,y:terrainHeight(x,z)+.08});
      break search;
    }
  }
  const { id, name, variant, kind, x, z } = actor;
  const entry=s.down[id]={ x, z, unit: actor.unit || '', interior: actor.interior ?? null, until: s.time + 17,
    // Keep the suit through treatment, without giving a patient the active
    // contract flag again (the mission may already be on its next step).
    injuredAt: s.time, patient: { id, name, variant, kind, role:actor.role, look:actor.tycoon?'host':actor.look },
    heading:actor.heading || 0, height:actor.y, cause, destination: incidentPoint(actor) };
  if (s.rating==='brutal' && (kind==='person'||kind==='worker') &&
      !actor.unhoused && !actor.crew && !actor.contractKind && !actor.stall && !actor.tycoon &&
      s.police?.disguise?.id!==id) entry.outfitId=streetOutfit(actor)?.id;
  Object.assign(actor, { pose: 'down', emotion: 'neutral', talkUntil: 0, fleeUntil: 0 });
  if(id==='patrol-officer'||id==='patrol-partner'){
    if(s.police.officer===actor)s.police.officer=null;
    s.police.driver=false;
    s.police.speed=0;
    entry.radioAt=s.time+1.1;
    entry.reliefAt=s.time+9;
  }
  if(s.rating==='brutal'&&cause==='crash')entry.wound='leg-';
  if(s.rating==='brutal'&&cause==='fight')entry.wound='bruise';
  s.saveDue=true;
  return true;
}

// No scene handles, path graphs or live actors belong in a save. A returning
// ambulance only needs a discharge time; an outstanding call can be rerouted.
const validCoord=n=>Number.isFinite(n)&&Math.abs(n)<3000;
const safeLabel=(s,max=48)=>typeof s==='string'?s.slice(0,max):'';
export function savePatients(s){
  const saved=[];
  for(const [id,e] of Object.entries(s.down)){
    if(!e.patient||e.transported&&e.until<=s.time)continue;
    const {x,z,unit,interior,heading,height,cause,patient,injuredAt,wound,fatal,previousX,previousZ,callAt,reliefAt,radioAt}=e;
    saved.push({id,x,z,unit,interior,heading,height,cause,patient,injuredAt,wound,fatal,previousX,previousZ,callAt,reliefAt,
      radioAt,losses:validLosses(e.losses),helped:e.helped===true,called:e.called===true,
      ...(e.settled?{settled:true}:{}),
      ...(e.outfitId?{outfitId:e.outfitId,taken:e.taken===true}:{}),
      ...(e.impactAt!=null?{impactAt:e.impactAt,impactSide:e.impactSide}:{}),
      discharge:e.transported?(e.hospitalAt?e.until:s.time+30):undefined});
  }
  return saved.slice(-48);
}

export function loadPatients(raw,now){
  const down=Object.create(null);
  for(const e of Array.isArray(raw)?raw.slice(-48):[]){
    if(!e?.patient||typeof e.id!=='string'||!/^[-a-z0-9_:.]{1,96}$/i.test(e.id)|| !validCoord(e.x)||!validCoord(e.z) ||
       !Number.isFinite(e.injuredAt)||e.injuredAt<0||e.injuredAt>now)continue;
    const p=e.patient;
    if(p.kind==='child'||p.kind==='medic'||e.id==='hero')continue;
    const patient={id:e.id,name:safeLabel(p.name),role:safeLabel(p.role),
      kind:safeLabel(p.kind,24)||'person',variant:Number.isInteger(p.variant)?Math.min(996,Math.max(0,p.variant)):0,
      look:safeLabel(p.look,32)};
    const time=v=>Number.isFinite(v)?Math.min(v,now+130):undefined;
    const discharge=time(e.discharge);
    if(discharge<=now)continue;
    const entry=down[e.id]={patient,x:e.x,z:e.z,unit:safeLabel(e.unit),interior:safeLabel(e.interior,90)||null,
      heading:Number.isFinite(e.heading)?e.heading:0,height:validCoord(e.height)?e.height:undefined,
      cause:['crash','fight','shot','blast'].includes(e.cause)?e.cause:'fight',
      injuredAt:e.injuredAt,until:discharge||now+17,transported:!!discharge,hospitalAt:discharge?now||.01:undefined,
      fatal:e.fatal===true,wound:/^(?:bruise|(?:arm|boot|leg|shoulder|chest|head)[+-])$/.test(e.wound)?e.wound:undefined,
      losses:validLosses(e.losses),settled:e.settled===true,
      previousX:validCoord(e.previousX)?e.previousX:undefined,previousZ:validCoord(e.previousZ)?e.previousZ:undefined,
      radioAt:time(e.radioAt),reliefAt:time(e.reliefAt),callAt:time(e.callAt),helped:e.helped===true,called:e.called===true};
    if ((patient.kind==='person'||patient.kind==='worker') && outfitSet(e.outfitId)) {
      entry.outfitId=e.outfitId;
      entry.taken=entry.fatal&&e.taken===true;
    }
    if(entry.fatal&&!entry.interior&&Number.isFinite(e.impactAt)&&e.impactAt>=entry.injuredAt&&e.impactAt<=now){
      entry.impactAt=entry.lastImpact=e.impactAt;
      entry.impactSide=e.impactSide<0?-1:1;
    }
    entry.destination=incidentPoint(entry);
  }
  return down;
}

export function mortalHit(s,e){
  if(e.fatal||s.rating!=='brutal')return;
  e.fatal=true;
  if(e.patient?.id==='pizzeria'&&e.cause==='shot'&&s.film&&!s.film.chosen&&
    !['free','shift','end'].includes(s.film.scene)&&!s.film.rentCancelled){
    s.film.rentCancelled=true;
    s.events.push({type:'notification',text:'Sofia ist tot · Die Verwaltung hat den Mietauftrag gestoppt.'});
  }
  e.crawling=false;
  e.until=s.time+135;
  // Living patients take priority. Keep the scene until the second crew can
  // collect the body. If help has already arrived do not withdraw the crew.
  if(!e.vehicle)e.callAt=s.time+104;
  s.lastFatality={x:e.x,z:e.z,y:e.height??(e.interior?.08:terrainHeight(e.x,e.z)),interior:e.interior,unit:e.unit,at:s.time};
  s.saveDue=true;
}

export function registerHit(s,actor,shot){
  const e=s.down[actor.id];
  if(!e||s.rating!=='brutal')return;
  // Local effects use the floor the character is actually standing on.
  // Lock that plane on impact so a later airlift cannot move the mark.
  if(elevated(e,e.height))shot.hitBase=e.height;
  if(!detailedImpact(s,actor))shot.fragment=undefined;
  detachPiece(e,shot);
  const side=shot.fragmentSide<0?'-':'+';
  const leg=shot.zone?shot.zone==='leg':shot.hitHeight<.82;
  const zone=shot.zone==='arm'?'shoulder':shot.zone;
  e.wound=(shot.fragment||zone||(leg?'leg':shot.hitHeight>1.41?'shoulder':'chest'))+side;
  if(leg&&!e.interior&&!e.fatal&&!actor.contractKind&&!elevated(e,e.height)){
    e.previousX=e.x;e.previousZ=e.z;
    // A low hit drops the actor on their own facing axis. Redirecting them
    // toward the shooter here would rotate the body as the animation ends.
    if(!shot.zone)e.heading=shot.heading;
  }
  if(!leg && !actor.contractKind && (shot.zone==='head'||actor.kind!=='police'&&
      (shot.hitHeight>1.55||shot.weapon==='sniper'||shot.weapon==='mg')))mortalHit(s,e);
  s.saveDue=true;
}

function crawl(s,e,dt,traffic){
  const age=s.time-e.injuredAt;
  e.crawling=age>1.05&&age<12.8&&!e.fatal&&!e.interior&&e.vehicle?.phase!=='treat'&&
    e.previousX!=null&&e.previousZ!=null&&!e.carried;
  if(!e.crawling)return;
  const stride=(.055+.25*(.5+.5*Math.sin(age*4.7)))*dt;
  const x=e.x+Math.sin(e.heading)*stride,z=e.z+Math.cos(e.heading)*stride;
  if(!groundFits(s,x,z,.42)||!vacantAt(s,x,z,.42,traffic))return;
  e.x=e.destination.x=x;
  e.z=e.destination.z=z;
  e.height=terrainHeight(x,z)+.085;
}

// A transient task actor or car passenger can leave the ambient pool on the
// very next frame. Draw an equivalent detached patient only when necessary.
export function showPatients(s,people){
  for(const id in s.down){
    const e=s.down[id];
    if(!e.patient||e.transported||e.interior!==s.interior||e.unit!==(s.unit||''))continue;
    const carried=e.carried&&id===s.carrying;
    const i=people.findIndex(a=>a.id===id);
    const actor=i>=0?people[i]:e.patient;
    if(i<0 && distance(e,s)>Math.max(75,s.scoped?200:0))continue;
    const graphic=s.rating==='brutal'&&s.graphicHits!==false;
    const impact=graphic&&e.fatal&&e.impactAt!=null;
    const figure={...actor,visible:true,pose:carried?'patient':'down',adult:true,emotion:'neutral',
      injury:graphic?e.wound:undefined,losses:graphic?e.losses||0:0,
      trafficFall:!s.stillCuts&&e.cause==='crash'&&!e.settled,
      impactAge:impact?(s.stillCuts?1:s.time-e.impactAt):undefined,
      impactSide:impact?e.impactSide:undefined,
      fatal:!!e.fatal,noJacket:e.taken===true,injuryCrawl:e.crawling,requesting:e.radioAt!=null&&!e.fatal&&s.time-e.radioAt<4,
      x:e.x,z:e.z,heading:e.heading,injuredAt:e.injuredAt-(e.settled?.82:0),interior:e.interior,unit:e.unit,
      y:e.height??(e.interior?.04:terrainHeight(e.x,e.z)+.08)};
    if(e.crashFrom&&figure.trafficFall&&!carried&&s.time-e.injuredAt<.93){
      const t=Math.max(0,(s.time-e.injuredAt)/.93),carry=(1-t)**2;
      figure.x+=(e.crashFrom.x-e.x)*carry;
      figure.z+=(e.crashFrom.z-e.z)*carry;
      figure.y+=Math.sin(Math.PI*t)*e.crashFrom.lift;
    }
    if(carried)Object.assign(figure,{x:s.x+Math.sin(s.heading)*.22,z:s.z+Math.cos(s.heading)*.22,
      y:terrainHeight(s.x,s.z)+1.21,heading:s.heading+Math.PI/2,protected:true});
    if(e.toss&&s.time-e.toss.at<.62){
      const t=Math.max(0,(s.time-e.toss.at)/.62);
      Object.assign(figure,{pose:'patient',protected:true,
        x:e.toss.x+(e.x-e.toss.x)*t,z:e.toss.z+(e.z-e.toss.z)*t,
        y:e.toss.y+(e.height-e.toss.y)*t+1.88*t*(1-t),heading:e.heading+(1-t)*Math.PI/2});
    }
    if(i<0)people.push(figure);
    else people[i]=figure;
  }
}

// Check the length travelled since the last tick as well as the current
// chassis. This matters at low frame rates and also when reversing.
function contact(v, a, dt, body) {
  const dx = a.x - v.x, dz = a.z - v.z;
  const span = body.axle + body.radius + 0.36 + Math.abs(v.speed) * dt;
  if (Math.abs(dx) > span || Math.abs(dz) > span) return false;
  if(elevated(a,a.y))return false;
  const sx = Math.sin(v.heading), sz = Math.cos(v.heading);
  const lateral = dx * sz - dz * sx, along = dx * sx + dz * sz;
  const old = -v.speed * dt;
  const ahead = Math.max(0, along - body.axle - Math.max(old, 0), Math.min(0, old) - body.axle - along);
  return lateral * lateral + ahead * ahead < (body.radius + 0.31) ** 2;
}

function pushAside(s, vehicle, actor, traffic, people) {
  const sx = Math.sin(vehicle.heading), sz = Math.cos(vehicle.heading);
  const side = Math.sign((actor.x - vehicle.x) * sz - (actor.z - vehicle.z) * sx) || 1;
  const { radius, axle } = types[vehicle.rideType] ?? types.car;
  const along = Math.max(-axle, Math.min(axle, (actor.x - vehicle.x) * sx + (actor.z - vehicle.z) * sz));
  for (const sign of [side, -side]) for (const offset of [0, 0.92, -0.92, 1.84, -1.84]) {
    const x = vehicle.x + (along + offset) * sx + sign * (radius + 0.75) * sz;
    const z = vehicle.z + (along + offset) * sz - sign * (radius + 0.75) * sx;
    if (!groundFits(s, x, z, 0.38) || !vacantAt(s, x, z, 0.38, traffic, vehicle) ||
        people.some(p => p !== actor && p.visible && Math.hypot(p.x - x, p.z - z) < 0.7)) continue;
    actor.x = x;
    actor.z = z;
    return true;
  }
  return false;
}

function stopBefore(s, v, traffic, dt) {
  const ride = v.rideType ?? 'car';
  // The simulation calls this after integrating the car. Rewind just the
  // last step when safe so that a held accelerator cannot push through.
  const x = v.x - Math.sin(v.heading) * v.speed * dt, z = v.z - Math.cos(v.heading) * v.speed * dt;
  if (footprintFree(ride, x, z, v.heading, s) && vehicleClear(s, ride, x, z, v.heading, traffic, v === s ? s.parked : v)) {
    v.x = x;
    v.z = z;
    if (v === s) Object.assign(s.parked, { x, z });
  }
  v.braking = true;
  v.speed = 0;
}

function collide(s, v, people, traffic, dt) {
  if (!Number.isFinite(v.heading) || !(Math.abs(v.speed) > 0.01) || v.altitude > 1.6 ||
      v.rideType === 'boat' || v.rideType === 'skate') return null;
  const body = types[v.rideType] ?? types.car;
  for (const actor of people) {
    if (!actor?.visible || actor.interior || actor.pose === 'fly' || actor.pose === 'patient' ||
        actor.kind === 'fish' || actor.kind === 'duck' || !contact(v, actor, dt, body)) continue;
    const fast = Math.abs(v.speed) >= 3.7 && v.rideType !== 'bike';
    const wasDown = s.down[actor.id]?.until > s.time || actor.pose === 'down';
    if (wasDown || !canBeInjured(actor)) {
      // Once stopped, allow a vehicle already touching a patient to back away.
      const vx = Math.sin(v.heading), vz = Math.cos(v.heading);
      if (((actor.x - v.x) * vx + (actor.z - v.z) * vz) * v.speed < 0) continue;
      const e=s.down[actor.id];
      const repeat=v===s&&s.rating==='brutal'&&e?.patient&&!e.transported&&!e.carried&&
        actor.adult&&!actor.family&&!actor.protected&&!actor.animal&&actor.kind!=='child'&&!actor.responder&&
        e.vehicle?.phase!=='treat';
      if(repeat&&fast&&s.time-(e.lastImpact??e.injuredAt)>.84){
        e.lastImpact=s.time;
        const lateral=(actor.x-v.x)*vz-(actor.z-v.z)*vx;
        const side=lateral<0?-1:1;
        if(Math.abs(v.speed)>=8&&body.radius>=.9&&Math.abs(lateral)<body.radius&&e.impactAt==null){
          // A second, centred collision has its own grounded voxel pose.
          // Keep a single patient and collection point through the impact.
          e.impactAt=s.time;
          e.impactSide=side;
          s.saveDue=true;
        }
        if(e.fatal&&e.impactAt!=null&&detailedImpact(s,actor)){
          const fragment=(e.losses&15)===15?'head':(e.losses&3)===3?'arm':'boot';
          detachPiece(e,{fragment,fragmentSide:side});
          s.saveDue=true;
        }
        e.wound=side===1?'chest+':'chest-';
        s.rideImpact={at:s.time,force:.88,side};
        const already=e.fatal;
        mortalHit(s,e);
        // A wheel strike loads the suspension once. Do not pin the driver to
        // an invisible barrier or register a new incident on every frame.
        v.speed*=.64;
        return already?null:actor;
      }
      if(repeat&&e.fatal)continue;
      stopBefore(s, v, traffic, dt);
      break;
    }
    const origin=fast?{x:actor.x,z:actor.z,lift:Math.min(.42,Math.abs(v.speed)*.024)}:null;
    const moved = pushAside(s, v, actor, traffic, people);
    if (!moved) stopBefore(s, v, traffic, dt);
    else v.speed *= fast ? 0.26 : 0;
    v.braking = true;
    if (v !== s) v.crashedUntil = s.time + 1.5;
    if (!fast) {
      actor.emotion = 'surprised';
      actor.emotionAge = 0;
      actor.reactionUntil = s.time + 1.6;
      break;
    }
    if (!requestAid(s, actor, 'crash')) break;
    s.down[actor.id].crashFrom=origin;
    s.disturbance = { kind: 'crash', at: s.time, x: v.x, z: v.z, victim: actor.id };
    s.events.push({ type: 'notification', text: 'Verkehrsunfall · Rettungswagen unterwegs' });
    return actor;
  }
  return null;
}

export function blastPatients(s,people){
  if(!s.blastVictims?.length)return null;
  const shocks=s.blastVictims.splice(0);
  if(s.rating!=='brutal'||s.interior)return null;
  let first;
  for(const event of shocks){
    const {kind,x,z,radius,at}=event;
    if(s.time-at>2 || !(radius>0&&radius<=12))continue;
    const near=distance(s,event);
    if(kind==='vehicle'&&!(s.blastGrace>at)&&!event.occupied&&near<radius&&!s.onRoof&&!(s.altitude>3)){
      s.health=Math.max(0,s.health-Math.ceil((radius-near)*(s.inCar?4:9)));
      injureHero(s,s.inCar?'arm':'leg',Math.ceil(12+(radius-near)*2));
      s.rideImpact={at:s.time,force:.97,side:Math.sign(x-s.x)};
    }
    const crowd=event.driver?[...people,{...event.driver,visible:true,adult:true,pose:'idle',kind:'person'}]:people;
    for(const actor of crowd){
      if(!canBeInjured(actor)||actor.interior||actor.pose==='fly'||actor.y>terrainHeight(x,z)+4 ||
        distance(actor,event)>radius||!requestAid(s,actor,'blast'))continue;
      const entry=s.down[actor.id];
      entry.wound='shoulder-';
      if(distance(entry,event)<radius*.43&&!actor.contractKind)mortalHit(s,entry);
      first??=actor;
    }
  }
  return first;
}

export function checkTraffic(s, dt, traffic, people) {
  if (s.interior || s.onTrain || s.customCast || !people.length) return null;
  const injured = s.inCar ? collide(s, s, people, traffic, dt) : null;
  for (const v of traffic) {
    if (v.visible && v.kind === 'car' && v.id !== s.vehicleId && !v.abandoned) collide(s, v, people, traffic, dt);
  }
  return injured;
}

function sendAmbulance(s, entry, traffic) {
  const id = 'rescue-' + entry.patient.id;
  const v = { id, rideType: 'ambulance' };
  const goal=entry.destination;
  // The Himmelsgrat switchbacks are trails, not connected city roads.
  // Use a winch rather than letting either one of the two crews get stuck.
  const alpine=inAlps(goal.x,goal.z);
  const base=localDepot(goal,hospitalBay);
  if(alpine||entry.airlift||elevated(entry,entry.height)||entry.patient.id==='hero'&&!entry.interior&&distance(goal,base)>294){
    entry.depot=base;
    const gate=alpine?cableStops.findIndex(p=>distance(p,goal)<9):-1;
    entry.vehicle={id,rideType:'helicopter',air:true,active:true,emergency:true,lights:true,
      gate:gate===0?-1:gate===1?1:0,
      paint:0xe94b37,visible:true,solid:false,driver:true,phase:'outbound',started:s.time,
      span:Math.min(11,Math.max(4,distance(goal,base)/41)),heading:0,bank:0,tilt:0,
      x:base.x,z:base.z,door:0};
    return;
  }
  const beyondCity=Math.max(Math.abs(goal.x),Math.abs(goal.z))>420&&!inLicht(goal.x,goal.z);
  const depot=beyondCity?hospitalBay:localDepot(goal,hospitalBay);
  if (!depart(s, v, depot, traffic, 1.55)) return;
  entry.depot=depot;
  // In the hills a distant field can be outside the street graph's endpoint
  // search. Route the vehicle to a real pull-off and walk the final stretch.
  if(beyondCity&&!isRoad(goal.x,goal.z)){
    let best=Infinity;
    for(const road of countryRoads)for(const p of road.points){
      const gap=(p.x-goal.x)**2+(p.z-goal.z)**2;
      if(gap<best&&isRoad(p.x,p.z)){entry.pullOff=p;best=gap;}
    }
  }
  entry.vehicle = v;
}

function flyRescue(s,entry){
  const {vehicle:v,destination:g,depot}=entry;
  const age=s.time-v.started;
  const incoming=v.phase==='outbound',returning=v.phase==='inbound';
  const u=Math.min(1,age/v.span), ease=u*u*(3-2*u);
  const progress=incoming?ease:returning?1-ease:1;
  // Clear the overhead beam and lower the winch beyond the gondola cable.
  const dx=g.x-depot.x+(v.gate?.94:0),dz=g.z-depot.z+v.gate*1.71;
  v.x=depot.x+dx*progress;
  v.z=depot.z+dz*progress;
  v.heading=Math.atan2(dx,dz)+(returning?Math.PI:0);
  v.speed=incoming||returning?Math.hypot(dx,dz)*6*u*(1-u)/v.span:0;
  v.tilt=Math.min(7,v.speed*.17);
  v.groundY=terrainHeight(v.x,v.z)+.09;
  const level=entry.interior?v.groundY:Math.max(v.groundY,(entry.height||0)*progress);
  v.y=level+(v.gate?9.1:5.6)+Math.min(62,(1-progress)*88)+Math.sin(s.time*3.5)*.072;
  v.altitude=v.y-v.groundY;
  if(incoming&&u===1){
    v.phase='approach';v.started=s.time;
    entry.medic={id:v.id+'-medic',kind:'medic',name:'Amira',variant:3,responder:true,
      role:'Bergrettung',visible:true,adult:true,pose:'climb',heading:v.gate?(v.gate===1?Math.PI:0):Math.PI/2};
  }else if(v.phase==='approach'&&age>=1.86&&!entry.carried&&!(entry.toss?.at>s.time-.65)){
    v.phase='treat';v.started=s.time;
    entry.medic.pose='kneel';
  }else if(v.phase==='treat'&&age>=2.4){
    entry.transported=true;
    v.phase='carry';v.started=s.time;
    entry.medic.pose='climb';
  }else if(v.phase==='carry'&&age>=2.55){
    v.phase='inbound';v.started=s.time;
    entry.medic=null;
    v.winch=null;
  }
  if(entry.medic){
    const elapsed=s.time-v.started;
    const lift=v.phase==='approach'?Math.max(0,1-elapsed/1.86):v.phase==='carry'?Math.min(1,elapsed/2.55):0;
    const x=v.x-.93,z=v.z+.21;
    const floor=Math.max(terrainHeight(x,z)+.08,level);
    // Ease the first and last centimetres of cable travel as the crew
    // settles on the ground or swings the basket into the cabin.
    const y=floor+lift*lift*(3-2*lift)*(v.y-floor-.43);
    Object.assign(entry.medic,{x,y,z,speed:lift>0?1:0});
    v.winch={x,y:y+.89,z,top:v.y+.25};
  }
  return returning&&u===1;
}

function handOver(s,entry){
  const {vehicle:v,patient}=entry;
  v.phase='handover';
  v.door=1;
  v.readyAt=s.time+2.5;
  v.driver=false;
  entry.hospitalAt=s.time;
  if(entry.cause==='shot'&&!entry.fatal)recordDispatch(s,'pulse');
  s.hospitalArrivals??=[];
  s.hospitalArrivals.push({id:patient.id,name:patient.name,at:s.time});
  if(s.hospitalArrivals.length>12)s.hospitalArrivals.shift();
  s.events.push({type:'notification',text:(patient.name||'Eine Person')+
    (entry.fatal?' · Abtransport abgeschlossen.':' · Im Spital angekommen.')});
}

function medicAtDoor(s, v, entry, traffic) {
  const medic = getOut(s, v, { id: v.id + '-medic', kind: 'medic', name: 'Amira', variant: 3,
    responder: true, role: 'Rettungsdienst' }, traffic, entry.destination);
  if (!medic) return;
  v.phase = 'approach';
  entry.medic = medic;
  entry.loading = { x: medic.x, z: medic.z };
}

function transport(s, entry, dt, traffic) {
  const { vehicle: v, patient, medic, destination } = entry;
  v.door = Math.max(0, v.door - dt * 0.92);
  if (v.phase === 'dispatch' && s.time >= v.leaveAt) v.phase = 'outbound';
  if(v.air&&v.phase!=='handover'){
    if(flyRescue(s,entry))handOver(s,entry);
  } else if (v.phase === 'outbound') {
    if (driveTo(s, v, entry.pullOff||destination, dt, traffic, 23.5, 5.55)) medicAtDoor(s, v, entry, traffic);
  } else if (v.phase === 'approach') {
    if (onFoot(s, medic, destination, dt, traffic, 5.25, 1.1) && !entry.carried && !(entry.toss?.at>s.time-.65)) {
      v.phase = 'treat';
      v.readyAt = s.time + (entry.interior ? 3.8 : 2.4);
      medic.heading = Math.atan2(destination.x - medic.x, destination.z - medic.z);
      medic.pose = 'kneel';
    }
  } else if (v.phase === 'treat' && s.time >= v.readyAt) {
    entry.transported = true;
    v.phase = 'carry';
    medic.pose = 'walk';
    medic.path = null;
  } else if (v.phase === 'carry') {
    if (walkBack(s, v, medic, entry.loading, dt, traffic, 2.65)) {
      v.phase = 'inbound';
      v.route = null;
      v.door = 1;
      v.driver = true;
      v.leaveAt = s.time + 1.2;
      entry.medic = null;
    }
  } else if (v.phase === 'inbound') {
    if (driveTo(s, v, entry.depot||localDepot(v,hospitalBay), dt, traffic, 23.5, 2.45)) {
      handOver(s,entry);
    }
  } else if (v.phase === 'handover' && s.time >= v.readyAt) {
    entry.until = s.time + (entry.fatal ? 100 : 7);
    entry.vehicle = null;
    return;
  }
  s.responseVehicles.push(v);
  if (entry.medic) s.responders.push(entry.medic);
  if (v.phase === 'carry'&&patient.id!=='hero') {
    const x = medic.x + Math.cos(medic.heading) * 0.63, z = medic.z - Math.sin(medic.heading) * 0.63;
    const graphic = s.rating==='brutal' && s.graphicHits!==false;
    const raise = v.air ? Math.min(1,(s.time-v.started)/.48) : 0;
    s.responders.push({ ...patient, x, z, id: v.id + '-patient', heading: medic.heading, noJacket:entry.taken===true,
      y: v.air ? medic.y + .18 + .57 * raise : terrainHeight(x, z) + 0.85, airlift: !!v.air,
      injury: graphic ? entry.wound : undefined, losses: graphic ? entry.losses || 0 : 0,
      visible: true, responder: true, stretcher: true, pose: 'patient', emotion: 'neutral' });
  }
}

function callBackup(s,e){
  if(e.radioAt==null)return;
  if(s.time>=e.radioAt&&!e.called&&!e.fatal){
    e.called=true;
    const text=e.cause==='fight'?'Streife am Boden. Brauche Verstärkung!':
      e.patient.name!=='Liv'?'Brauche Verstärkung und einen Rettungswagen!':
      e.cause==='crash'?'Hier Liv! Unfall, brauche einen Rettungswagen!':'Hier Liv! Bin getroffen. Brauche Verstärkung!';
    s.events.push({type:'subtitle',speaker:'Streifenfunk',text});
    if(s.stars)s.police.noMoreQuestions=true;
  }
  const original=e.patient.id;
  if(s.time<e.reliefAt||s.down[original]!==e)return;
  // Transfer the same actor to the medical team. Preserve the original
  // investigation, but the unoccupied car cannot drive or see the player.
  const v=s.police;
  if(v.active&&!v.officer&&!v.paired&&v.driver===false){
    e.car={id:'empty-patrol-'+e.injuredAt,rideType:'police',x:v.x,z:v.z,heading:v.heading,
      solid:true,visible:true,lights:true,door:.82,driver:false,damage:v.damage||0,speed:0};
    Object.assign(v,{active:false,officer:null,driver:true,phase:'idle',speed:0,damage:0,route:null,contact:0});
  }
  const id='relieved-'+original+'-'+e.injuredAt;
  e.patient.id=id;
  delete s.down[original];
  s.down[id]=e;
  delete e.radioAt;
  delete e.reliefAt;
  if(s.stars)s.events.push({type:'notification',text:'Verstärkung rückt von der Wache aus.'});
}

// The hero uses the same street route, parked-car checks, walking medics and
// treatment as NPCs. A hand-off to the operating room follows the first aid.
export function respondToPlayer(s,e,dt,traffic){
  if(!e.vehicle)sendAmbulance(s,e,traffic);
  if(e.vehicle)transport(s,e,dt,traffic);
}

// Keep two active crews. The rest of the queue remains at the scene until a
// crew is free. No injury timers elapse during pause because time is simulated.
export function updateMedical(s, dt, traffic) {
  const entries = Object.values(s.down);
  let active = entries.reduce((count, e) => count + !!e.vehicle, 0);
  for (const entry of entries) {
    if (!entry.patient || entry.hospitalAt && !entry.vehicle) continue;
    callBackup(s,entry);
    if(entry.car&&!entry.transported)s.responseVehicles.push(entry.car);
    entry.until = Math.max(entry.until, s.time + 8);
    crawl(s,entry,dt,traffic);
    if (!entry.vehicle && active < 2 && !(entry.callAt>s.time)) {
      sendAmbulance(s, entry, traffic);
      if (entry.vehicle) active++;
    }
    if (entry.vehicle) transport(s, entry, dt, traffic);
  }
}
