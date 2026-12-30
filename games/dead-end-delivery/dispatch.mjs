import { BLOCK, buildingFor, civicSites, isRoad, places } from './map.mjs';
import { groundFits, distance, clamp } from './habitat.mjs';
import { bodyDistance, footprintFree, types, vacantAt, vehicleClear } from './fleet.mjs';
import { streetRoute } from './district-map.mjs';
import { islandPortals, terrainHeight } from './island.mjs';

const station = places.find(p => p.id === 'police');
const hospital = buildingFor(civicSites.hospital).door;

// Both depots use a bay on the closest street, in view of the actual building.
// Parked cars at the station and clinic are still available to the player.
export const policeBay = { x: station.x, z: Math.round(station.z / BLOCK) * BLOCK, heading: Math.PI / 2 };
export const hospitalBay = { x: Math.round(hospital.x / BLOCK) * BLOCK, z: hospital.z, heading: Math.PI };
const cityPolice = {x:-800,z:0,heading:Math.PI/2};
const cityHospital = {x:-600,z:-32,heading:0};
export function localDepot(point,defaultBay){
  const {x,z}=incidentPoint(point);
  return x< -470 && z> -460 ? defaultBay===policeBay?cityPolice:cityHospital : defaultBay;
}
const direction = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);

export function incidentPoint(point) {
  const p = point.interior && (buildingFor(point.interior)?.door || islandPortals.find(v => v.id === point.interior));
  return { x: p?.x ?? point.x, z: p?.z ?? point.z };
}

export function disabled(state, vehicle) {
  return state.pulse?.until > state.time && distance(vehicle, state.pulse) < 12;
}

function carFits(state, v, x, z, heading, traffic) {
  if (!footprintFree(v.rideType, x, z, heading, state) || !vehicleClear(state, v.rideType, x, z, heading, traffic, v)) return false;
  const body = { rideType: v.rideType, x, z, heading };
  const hits = p => Math.abs(p.x - x) < 4 && Math.abs(p.z - z) < 4 &&
    bodyDistance(p.x, p.z, body) < types[v.rideType].radius + 0.53;
  for (const id in state.down) {
    const p = state.down[id];
    if (!p.transported && !p.interior && p.until > state.time && hits(p)) return false;
  }
  if (state.extraPeople?.some(p => p.responder && p.visible && !p.interior && hits(p))) return false;
  if (state.interior || state.inCar || state.onRoof || state.jumpY > 2) return true;
  const dx = state.x - x, dz = state.z - z;
  if (dx * dx + dz * dz > 20) return true;
  return bodyDistance(state.x, state.z, body) > types[v.rideType].radius + 0.6;
}

export function depart(state, v, depot, traffic, delay = 1.4) {
  const dx = Math.sin(depot.heading), dz = Math.cos(depot.heading);
  for (const offset of [0, -6, 6, -12, 12]) {
    const x = depot.x + offset * dx, z = depot.z + offset * dz;
    if (state.responseVehicles?.some(other => other !== v && Math.hypot(x - other.x, z - other.z) < 5.5)) continue;
    if (!carFits(state, v, x, z, depot.heading, traffic)) continue;
    Object.assign(v, { x, z, heading: depot.heading, active: true, visible: true, speed: 0, driver: true,
      damage:0,crush:0,burnUntil:undefined,wreckAt:undefined,lastVehicleHit:undefined,
      emergency: true, lights: true, solid: true, door: 0, route: null, phase: 'dispatch',
      leaveAt: state.time + delay, stuck: 0, sidestep: 0, bypass: null, recovery: null, checkAt: 0, officer: null });
    return true;
  }
  return false;
}

function plan(v, target, time) {
  // Reuse the navigator's city and mountain road graph. Never use its final
  // off-road bearing for an ambulance. A person covers that stretch on foot.
  const route = streetRoute({ x: v.x, z: v.z, rideType: v.rideType, inCar: true }, target);
  const points = route?.points ?? [{ x: target.x, z: target.z }];
  v.route = { points, index: 0, x: target.x, z: target.z, refresh: time + 0.8 };
  return v.route;
}

function clearQueue(state, v, point, traffic) {
  // At an obstructed intersection simply turning away may trap the car
  // against a second queue. Check progress infrequently and find a short
  // path that can include reversing into the free lane.
  if (v.checkAt > state.time || v.recovery?.length) return;
  if (v.lastCheck && distance(v, v.lastCheck) < 4 && distance(v, point) > 4) {
    const dir = direction(v, point), ahead = Math.min(14, distance(v, point));
    const goal = { x: v.x + Math.sin(dir) * ahead, z: v.z + Math.cos(dir) * ahead };
    const heading = carFits(state, v, v.x, v.z, dir, traffic) ? dir : v.heading;
    const free = (x, z) => isRoad(x, z) && carFits(state, v, x, z, heading, traffic);
    const path = localPath(v, goal, 1.65, free, 235);
    if (path.length && distance(path[0], goal) < ahead - 2) {
      v.bypass = null;
      v.recovery = path;
      v.heading = heading;
    }
  }
  v.lastCheck = { x: v.x, z: v.z };
  v.checkAt = state.time + 2.35;
}

// Routes last until the destination moves appreciably. Swept substeps keep
// narrow crossings, parked vans, pedestrians and other responders solid.
export function driveTo(state, v, target, dt, traffic, speed, stop = 4.7) {
  if(v.damage>=100&&v.rideType==='police'){v.speed=0;return false;}
  if (v.leaveAt > state.time || disabled(state, v)) {
    v.speed = 0;
    return false;
  }
  let route = v.route;
  if (!route || route.refresh <= state.time && distance(route, target) > 6) route = plan(v, target, state.time);
  const end = route.points.at(-1);
  let point = route.points[route.index];
  function passedCorner() {
    const gap = distance(v, point);
    return gap <= 2.05 || gap <= 5.25 && !vacantAt(state, point.x, point.z, 1.65, traffic, v);
  }
  while (point !== end && passedCorner()) point = route.points[++route.index];
  const remaining = distance(v, end);
  if ((point === end && remaining <= stop) || distance(v, target) <= stop ||
      route.points.length === 1 && remaining < 24 && !isRoad(target.x, target.z)) {
    v.speed = 0;
    v.recovery = v.bypass = null;
    return true;
  }
  clearQueue(state, v, point, traffic);
  const corner = point !== end && distance(v, point) < 7;
  const pace = Math.min(speed, v.recovery?.length ? 4.8 : corner ? 12 : speed, Math.max(4, (remaining - stop + 1) * 3.8));
  v.speed = clamp(pace, Math.max(0, v.speed - dt * 34), v.speed + dt * 17);
  const steps = Math.max(1, Math.ceil(dt * v.speed / 0.46));
  const amount = dt * v.speed / steps;
  for (let k = 0; k < steps; k++) {
    if (v.recovery?.length) {
      const p = v.recovery.at(-1), ratio = Math.min(1, amount / Math.max(0.001, distance(v, p)));
      const x = v.x + (p.x - v.x) * ratio, z = v.z + (p.z - v.z) * ratio;
      if (carFits(state, v, x, z, v.heading, traffic)) {
        v.x = x;
        v.z = z;
        if (ratio === 1) v.recovery.pop();
        continue;
      }
      v.recovery = null;
    }
    if (v.bypass) {
      const p = v.bypass, step = Math.min(amount, p.left);
      const x = v.x + p.dx * step, z = v.z + p.dz * step;
      if (isRoad(x, z) && carFits(state, v, x, z, v.heading, traffic)) {
        v.x = x;
        v.z = z;
        if ((p.left -= step) < 0.001) v.bypass = null;
        continue;
      }
      v.bypass = null;
    }
    if (point !== end && passedCorner()) point = route.points[++route.index];
    if (point === end && distance(v, end) <= stop) break;
    const dir = direction(v, point);
    const side = v.sidestep || 1;
    let moved = false;
    for (const turn of [0, 0.48, -0.48, 0.98, -0.98]) {
      const angle = dir + turn * side;
      const x = v.x + Math.sin(angle) * amount, z = v.z + Math.cos(angle) * amount;
      if (!isRoad(x, z) && (route.points.length > 1 || !isRoad(point.x, point.z))) continue;
      const heading = Math.abs(turn) > 0.7 ? dir : angle;
      if (!carFits(state, v, x, z, heading, traffic)) continue;
      v.x = x;
      v.z = z;
      v.heading = heading;
      v.sidestep = Math.sign(turn) * side || v.sidestep;
      moved = true;
      break;
    }
    if (!moved) {
      // Keep the vehicle's orientation while easing around a stopped queue.
      // Turning in place here can swing the rear axle into the next car.
      for (const turn of [1.58, -1.58, 1.97, -1.97]) {
        const dx = Math.sin(dir + turn * side), dz = Math.cos(dir + turn * side);
        const x = v.x + dx * 0.5, z = v.z + dz * 0.5;
        if (isRoad(x, z) && carFits(state, v, x, z, v.heading, traffic)) {
          v.bypass = { dx, dz, left: 1.55 };
          v.sidestep = Math.sign(turn) * side;
          v.speed = Math.min(3.25, v.speed);
          break;
        }
      }
      if (v.bypass) return false;
      v.speed = 0;
      v.stuck += dt;
      if (v.stuck > 1.2) {
        v.route = null;
        v.sidestep = -side;
        v.stuck = 0;
      }
      return remaining < 9.5 || distance(v, target) < 12;
    }
    v.stuck = 0;
  }
  return false;
}

function footClear(state, actor, x, z, traffic) {
  return groundFits(state, x, z, 0.38) && vacantAt(state, x, z, 0.38, traffic, actor);
}

function doorApproach(state, vehicle, role, traffic, target, outside = []) {
  let best;
  const doors=vehicle.tactical?[2.55,-2.3,1.36,-1.12,.12]:[0.55, -0.75, 1.3, -1.65];
  for (const side of [-1, 1]) for (const along of doors) {
    const offset = (types[vehicle.rideType].radius + 0.71) * side;
    const x = vehicle.x + offset * Math.cos(vehicle.heading) + along * Math.sin(vehicle.heading);
    const z = vehicle.z - offset * Math.sin(vehicle.heading) + along * Math.cos(vehicle.heading);
    if (outside.some(a=>Math.hypot(x-a.x,z-a.z)<.89)||!footClear(state, role, x, z, traffic)) continue;
    const d = distance({ x, z }, target);
    if (!best || d < best.d) best = { x, z, d, side };
  }
  return best;
}

export function getOut(state, vehicle, role, traffic, target, outside) {
  const best = doorApproach(state, vehicle, role, traffic, target, outside);
  if (!best) return null;
  vehicle.driver = false;
  vehicle.door = 1;
  vehicle.doorSide = best.side;
  return { ...role, x: best.x, z: best.z, heading: direction(best, target), visible: true, adult: true, pose: 'run',
    y: terrainHeight(best.x, best.z) + 0.08, emotion: 'neutral', interior: null, nextPath: 0 };
}

export function walkBack(state, vehicle, actor, door, dt, traffic, pace) {
  if (bodyDistance(actor.x, actor.z, vehicle) <= 2.08) return true;
  if (!footClear(state, actor, door.x, door.z, traffic)) {
    const alternative = doorApproach(state, vehicle, actor, traffic, actor);
    if (alternative) {
      Object.assign(door, alternative);
      actor.path = null;
    }
  }
  return onFoot(state, actor, door, dt, traffic, pace, 0.38);
}

// A bounded local search handles blocked crossings and the final walk around
// courtyard walls or vehicles. Every segment also checks between grid cells.
function localPath(a, goal, stop, free, budget) {
  const side = 0.92, extent = 47, width = 2 * extent + 1;
  const origin = { i: 0, j: 0, x: a.x, z: a.z, cost: 0, score: 0 };
  const frontier = [origin], seen = new Set([0]);
  let best = origin, bestGap = distance(a, goal);
  for (let n = 0; n < budget && frontier.length; n++) {
    let index = 0;
    for (let i = 1; i < frontier.length; i++) if (frontier[i].score < frontier[index].score) index = i;
    const node = frontier[index];
    frontier[index] = frontier.at(-1);
    frontier.pop();
    const gap = distance(node, goal);
    if (gap < bestGap) {
      best = node;
      bestGap = gap;
      if (gap < stop + 0.25) break;
    }
    for (let u = -1; u <= 1; u++) for (let w = -1; w <= 1; w++) {
      const i = node.i + u, j = node.j + w;
      if (Math.abs(i) > extent || Math.abs(j) > extent) continue;
      const key = i * width + j;
      if (seen.has(key)) continue;
      const x = a.x + i * side, z = a.z + j * side;
      // A diagonal can graze a corner before the first quarter of the
      // segment, repeatedly replanning a route the pedestrian cannot walk.
      if (!free(x, z) || !free((node.x + x) / 2, (node.z + z) / 2) ||
          !free((3 * node.x + x) / 4, (3 * node.z + z) / 4) || !free((node.x + 3 * x) / 4, (node.z + 3 * z) / 4) ||
          u && w && (!free((7*node.x+x)/8,(7*node.z+z)/8) || !free((node.x+7*x)/8,(node.z+7*z)/8))) continue;
      seen.add(key);
      const cost = node.cost + (u && w ? 1.414 : 1) * side;
      frontier.push({ i, j, x, z, cost, score: cost + Math.hypot(goal.x - x, goal.z - z) * 1.2, before: node });
    }
  }
  const path = [];
  while (best.before) {
    path.push({ x: best.x, z: best.z });
    best = best.before;
  }
  return path;
}

export function onFoot(state, a, goal, dt, traffic, pace = 5, stop = 1.35) {
  if (distance(a, goal) <= stop) {
    a.path = null;
    return true;
  }
  if (a.pathGoal && distance(a.pathGoal, goal) > 3.2) a.path = null;
  let left = pace * dt;
  while (left > 0.001) {
    const next = a.path?.at(-1) ?? goal;
    const heading = direction(a, next);
    const step = Math.min(0.32, left, distance(a, next));
    const x = a.x + step * Math.sin(heading), z = a.z + step * Math.cos(heading);
    if (!footClear(state, a, x, z, traffic)) {
      if (state.time >= a.nextPath) {
        a.path = localPath(a, goal, stop, (x, z) => footClear(state, a, x, z, traffic), 480);
        a.pathGoal = { x: goal.x, z: goal.z };
        a.nextPath = state.time + 1.45;
      }
      break;
    }
    Object.assign(a, { x, z, heading, y: terrainHeight(x, z) + 0.08, pose: pace > 3.8 ? 'run' : 'walk' });
    if (next !== goal && distance(a, next) < 0.04) a.path.pop();
    if (distance(a, goal) <= stop) {
      a.path = null;
      return true;
    }
    if (step < 0.001 && next === goal) break;
    left -= step;
  }
  return false;
}
