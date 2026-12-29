import { distance, groundFits } from './habitat.mjs';
import { recordDispatch } from './story-player.mjs';
import { footprintFree, types, vacantAt, vehicleClear } from './fleet.mjs';
import { terrainHeight } from './island.mjs';
import { depart, driveTo, getOut, hospitalBay, incidentPoint, localDepot, onFoot, walkBack } from './dispatch.mjs';

export function canBeInjured(a) {
  return a?.visible && a.adult === true && a.id && !a.animal && !a.family && !a.storyActor && !a.responder &&
    !a.protected && !a.teacher &&
    a.kind !== 'child' && a.kind !== 'medic' && a.pose !== 'down' && a.pose !== 'patient';
}

export function requestAid(s, actor, cause) {
  if (!canBeInjured(actor) || s.down[actor.id]?.until > s.time) return false;
  const { id, name, variant, kind, x, z } = actor;
  s.down[id] = { x, z, unit: actor.unit, interior: actor.interior ?? null, until: s.time + 17,
    injuredAt: s.time, patient: { id, name, variant, kind }, cause, destination: incidentPoint(actor) };
  Object.assign(actor, { pose: 'down', emotion: 'neutral', talkUntil: 0, fleeUntil: 0 });
  if (id === 'patrol-officer') s.police.officer = null;
  return true;
}

// Check the length travelled since the last tick as well as the current
// chassis. This matters at low frame rates and also when reversing.
function contact(v, a, dt, body) {
  const dx = a.x - v.x, dz = a.z - v.z;
  const span = body.axle + body.radius + 0.36 + Math.abs(v.speed) * dt;
  if (Math.abs(dx) > span || Math.abs(dz) > span) return false;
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
      stopBefore(s, v, traffic, dt);
      break;
    }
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
    s.disturbance = { kind: 'crash', at: s.time, x: v.x, z: v.z, victim: actor.id };
    s.events.push({ type: 'notification', text: 'Verkehrsunfall · Rettungswagen unterwegs' });
    return actor;
  }
  return null;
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
  if (!depart(s, v, localDepot(entry.patient,hospitalBay), traffic, 1.55)) return;
  entry.vehicle = v;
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
  if (v.phase === 'outbound') {
    if (driveTo(s, v, destination, dt, traffic, 23.5, 5.55)) medicAtDoor(s, v, entry, traffic);
  } else if (v.phase === 'approach') {
    if (onFoot(s, medic, destination, dt, traffic, 5.25, 1.1)) {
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
    if (driveTo(s, v, localDepot(v,hospitalBay), dt, traffic, 23.5, 2.45)) {
      v.phase = 'handover';
      v.door = 1;
      v.readyAt = s.time + 2.5;
      v.driver = false;
      entry.hospitalAt = s.time;
      if(entry.cause==='shot')recordDispatch(s,'pulse');
      s.hospitalArrivals ??= [];
      s.hospitalArrivals.push({ id: patient.id, name: patient.name, at: s.time });
      if (s.hospitalArrivals.length > 12) s.hospitalArrivals.shift();
      s.events.push({ type: 'notification', text: (patient.name || 'Eine Person') + ' ist im Krankenhaus Westkai angekommen.' });
    }
  } else if (v.phase === 'handover' && s.time >= v.readyAt) {
    entry.until = s.time + 7;
    entry.vehicle = null;
    return;
  }
  s.responseVehicles.push(v);
  if (entry.medic) s.responders.push(entry.medic);
  if (v.phase === 'carry') {
    const x = medic.x + Math.cos(medic.heading) * 0.63, z = medic.z - Math.sin(medic.heading) * 0.63;
    s.responders.push({ ...patient, x, z, id: v.id + '-patient', heading: medic.heading, y: terrainHeight(x, z) + 0.85,
      visible: true, responder: true, stretcher: true, pose: 'patient', emotion: 'neutral' });
  }
}

// Keep two active crews. The rest of the queue remains at the scene until a
// crew is free. No injury timers elapse during pause because time is simulated.
export function updateMedical(s, dt, traffic) {
  const entries = Object.values(s.down);
  let active = entries.reduce((count, e) => count + !!e.vehicle, 0);
  for (const entry of entries) {
    if (!entry.patient || entry.hospitalAt && !entry.vehicle) continue;
    entry.until = Math.max(entry.until, s.time + 8);
    if (!entry.vehicle && active < 2) {
      sendAmbulance(s, entry, traffic);
      if (entry.vehicle) active++;
    }
    if (entry.vehicle) transport(s, entry, dt, traffic);
    const detached = entry.patient.id === 'patrol-officer' || /^driver($|-)/.test(entry.patient.id);
    if (detached && !entry.transported) {
      s.responders.push({ ...entry.patient, visible: true, pose: 'down', emotion: 'neutral', x: entry.x, z: entry.z,
        y: terrainHeight(entry.x, entry.z) + 0.08, responder: true, adult: true });
    }
  }
}
