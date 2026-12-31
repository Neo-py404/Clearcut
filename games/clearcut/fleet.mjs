import {bridgeChannel} from './harbor-span.mjs';
import {queueFire} from './wreck-fuse.mjs';
import {startGrip, gripComplete} from './vehicle-grip.mjs';
import { BLOCK, berths, cityRoadWidth, isRoad, isRunway, isWater, gateX } from './map.mjs';
import {skiBays,surfBays,islandSkis} from './strand.mjs';
import {helipad} from './summit.mjs';
import { cut, cycle } from './moments.mjs';
import { canalAxis, canalDepth, inLicht, lichtSurface } from './licht.mjs';
import { boxHit, clamp, crushProp, distance, groundFits, insideWorld, nearbyProps } from './habitat.mjs';
import { terrainHeight } from './island.mjs';
import { groundControl, handbrakeSlide, suspension } from './handling.mjs';

function vehicle(name, max, accel, brake, radius, axle, steering, cost = 0) {
  return { name, max, accel, brake, radius, axle, steering, cost };
}

export const types = {
  van: vehicle('Lieferwagen', 24, 10, 38, 1.11, 1.23, 1.95),
  car: vehicle('Coupé', 31, 13, 41, 1, 1.14, 2.1),
  coupe: vehicle('Solis GT · Sportcoupé', 38, 16, 46, 1, 1.16, 2.38),
  supercar: vehicle('Veloce R · Supersportwagen', 46, 20, 53, 1.04, 1.21, 2.23),
  taxi: vehicle('Taxi', 27, 12, 39, 1, 1.16, 2),
  truck: vehicle('Abschleppwagen', 18, 7, 27, 1.14, 1.82, 1.55),
  bus: vehicle('Linienbus', 16, 6.5, 25, 1.14, 2.65, 1.45),
  police: vehicle('Streifenwagen', 30, 14, 42, 1, 1.13, 2.12),
  fire: vehicle('Feuerwehr', 20, 8, 30, 1.15, 1.95, 1.52),
  ambulance: vehicle('Rettungswagen', 24, 10, 35, 1.12, 1.45, 1.85),
  bike: vehicle('Fahrrad', 11, 7, 22, 0.35, 0.72, 2.75),
  skate: vehicle('Skateboard', 8, 6, 15, 0.34, 0.26, 3.1),
  motorcycle: vehicle('Motorrad', 33, 16, 37, 0.51, 0.78, 2.6),
  jetski: vehicle('Jetski', 29, 15, 18, .65, .86, 2.27),
  boat: vehicle('Motorboot', 21, 7.5, 11, 1.12, 1.4, 1.35),
  helicopter: vehicle('Helikopter', 29, 10, 18, 1.52, 1.8, 1.6),
  plane: vehicle('Sportflugzeug', 39, 8.8, 19, 1.33, 2.73, 1.05)
};

const marketValues={van:220,taxi:260,car:320,truck:390,coupe:760,supercar:1480,motorcycle:180};
export function carValue(rideType){
  return Object.hasOwn(marketValues,rideType)?marketValues[rideType]:0;
}

export const paints = [
  ['Koralle', 0xe35549], ['Mint', 0x4ec7a9], ['Zitrone', 0xf9c054],
  ['Mitternacht', 0x3e5288], ['Flieder', 0xb68ddb], ['Kreide', 0xffecbd]
];
export const isAir = type => type === 'plane' || type === 'helicopter';
export const isRider = type => ['bike', 'skate', 'motorcycle','jetski'].includes(type);
export const isVessel = type => type==='boat'||type==='jetski';
export const usesFuel = type => !['bike','skate','plane','helicopter','boat','jetski'].includes(type);
export const hasCabin = type => usesFuel(type) && type !== 'motorcycle' && validRide(type);
export const canBailOut = s => s.inCar && !s.downhill && !s.towId && !(s.rideLift>.45) &&
  (s.rideType==='bike'||s.rideType==='motorcycle'||hasCabin(s.rideType)&&Math.abs(s.speed)>2.6);
export const isEmergency = type => ['police', 'fire', 'ambulance'].includes(type);
export const validRide = type => Object.hasOwn(types, type);
const trafficIds = 100;
// A scheduled bus is separate from ambient traffic. Give it a persistent
// car slot only if it becomes part of the player's fleet.
export function freeTrafficId(s,traffic) {
  const used = new Set([s.vehicleId,...s.fleet.map(v=>v.vehicleId),...s.garage.map(v=>v.vehicleId),
    ...traffic.map(v=>v.id)]);
  for(let i=trafficIds-1;i>=0;i--){
    const id='car-'+i;
    if(!used.has(id))return id;
  }
  return null;
}
export const validId = id => typeof id === 'string' && (id === 'starter' || id==='home-car' || depotIds.has(id) ||
  /^car-(?:0|[1-9]\d?)$/.test(id));

const lots = [
  ['bike', -7.5, 11], ['skate', 7.65, -15], ['taxi', -14, 5.08, -Math.PI / 2],
  ['motorcycle', 7.4, 40], ['car', 54.95, -28], ['truck', -54.9, 34],
  ['bus', -22, -54.9, Math.PI / 2], ['police', -33, -65.1, Math.PI / 2],
  ['ambulance', 28, 54.9, Math.PI / 2], ['fire', -65.05, -22],
  ['van', -25, 5.15, Math.PI / 2], ['bike', 66.95, 16], ['bike', 125.2, 382],
  ['bike', -127.25, -29], ['car', 311, -305.1, Math.PI / 2], ['taxi', 78, 365.1, Math.PI / 2],
  ['truck', 354.9, 380], ['skate', 171, 367], ['motorcycle', -245.1, 430],
  ['bus', 103, 354.9, Math.PI / 2], ['car', -192, 365, -Math.PI / 2],
  ...['boat', 'plane', 'helicopter'].map(type => [type, berths[type].x, berths[type].z, berths[type].heading]),
  // Append only: earlier lot indices are vehicle identities in existing saves.
  ['bike',96.5,406,Math.PI/2], ['motorcycle',86,406], ['bike',265,537], ['motorcycle',255,537],
  ['bike',511,350], ['motorcycle',506,355], ['bike',552,43], ['motorcycle',547,48],
  ['bike',124,-478], ['motorcycle',114,-478], ['bike',-268,9.25], ['motorcycle',-262,9.25,Math.PI],
  ['bike',-488.4,25], ['motorcycle',-488.4,35], ['car',-534,34], ['taxi',-552,5.1,Math.PI/2],
  ['van',-834.6,-98], ['bike',-653,387], ['motorcycle',-667,389], ['car',-652,92],
  ['truck',-612,-235,Math.PI/2], ['bike',-785,260], ['skate',-524,193,Math.PI/2],
  ['boat',-509,-60,-Math.PI/2], ['boat',-720,97,0],
  ...skiBays.map(b=>['jetski',b.x,b.z,b.heading]),
  ['helicopter',helipad.x,helipad.z,helipad.heading],
  ...[...surfBays,...islandSkis].map(b=>['jetski',b.x,b.z,b.heading]),
  ['bike',-150,68.5,Math.PI/2], ['motorcycle',-160,66.5,-Math.PI/2],
  ['bike',-28,51.5,Math.PI/2], ['motorcycle',-38,53.5,-Math.PI/2],
  ['bike',-8.5,217], ['motorcycle',-6.5,207,Math.PI],
  ['coupe',-77,5.2,Math.PI/2], ['supercar',-5.2,-77]
];

// The small mint coupé is a real parked vehicle, including before the first
// mission. Saved, stored and active cars replace this bay by persistent ID.
export const homeCar = { vehicleId:'home-car', rideType:'car', x:-42.5, z:6.4, heading:-Math.PI/2,
  paint:0x298f83, damage:0, fuel:100 };
export const depots = [...lots.map(([rideType, x, z, heading = 0], i) =>
  ({ vehicleId: 'lot-' + rideType + '-' + i, rideType, x, z, heading, paint: null, damage: 0 })), homeCar];
const depotIds = new Set(depots.map(v => v.vehicleId));
export const starter = () => ({ x: 2.2, z: -4, heading: 0, rideType: 'van', vehicleId: null, paint: null, damage: 0 });

export function bodyDistance(x, z, car) {
  const { axle } = types[car.rideType] ?? types.car;
  const dx = x - car.x, dz = z - car.z;
  const fx = Math.sin(car.heading), fz = Math.cos(car.heading);
  const t = clamp(dx * fx + dz * fz, -axle, axle);
  return Math.hypot(dx - fx * t, dz - fz * t);
}
function checkFootprint(ride, x, z, heading, fits) {
  const { axle } = types[ride];
  const sx = Math.sin(heading), sz = Math.cos(heading);
  if (!fits(x, z) || !fits(x + sx * axle, z + sz * axle) || !fits(x - sx * axle, z - sz * axle)) return false;
  if (ride === 'plane') for (const t of [-4.2, -2.1, 2.1, 4.2]) if (!fits(x + sz * t, z - sx * t)) return false;
  return true;
}

// A canal crossing carries two independent traffic layers. Do not turn
// bridges into water for maps, pedestrians, or wheeled vehicles.
export const waterway = (x, z) => isWater(x, z) || bridgeChannel(x,z) || lichtSurface(x, z) === 'bridge';
const inChannel = (x, z) => bridgeChannel(x,z) || !!canalAxis(x, z) && (inLicht(x, z) || canalDepth(x, z) > 0);
export const isCanalBoat = v => isVessel(v.rideType) && inChannel(v.x, v.z);
function differentDeck(ride, x, z, other) {
  if (isVessel(ride)) return !isVessel(other.rideType) && inChannel(x, z);
  return isCanalBoat(other) && (!!ride || !isWater(x, z));
}

export function footprintFree(ride, x, z, heading, state, altitude = 0, ignoreProps = null) {
  const { radius } = types[ride];
  return checkFootprint(ride, x, z, heading, (cx, cz) => {
    if (isVessel(ride)) return insideWorld(cx, cz, radius, true) && waterway(cx, cz) && groundFits(state, cx, cz, radius, 0, true)
      && waterway(cx - radius, cz) && waterway(cx + radius, cz) && waterway(cx, cz + radius) && waterway(cx, cz - radius);
    return groundFits(state, cx, cz, radius, altitude, false, ignoreProps);
  });
}

function readTuning(raw) {
  const tuning = {};
  for (const field of ['engine', 'brakes', 'grip', 'armor', 'stripe', 'wheels', 'horn']) {
    const max = ['stripe', 'wheels', 'horn'].includes(field) ? 3 : 2;
    if (Number.isInteger(raw[field]) && raw[field] > 0 && raw[field] <= max) tuning[field] = raw[field];
  }
  return tuning;
}

function readVehicle(raw, state, altitude = 0) {
  if (!raw || !Number.isFinite(raw.x) || !Number.isFinite(raw.z)) return null;
  const rideType = validRide(raw.rideType) ? raw.rideType : raw.vehicleId ? 'car' : 'van';
  const heading = Number.isFinite(raw.heading) ? raw.heading : 0;
  if (!footprintFree(rideType, raw.x, raw.z, heading, state, altitude)) return null;
  return { x: raw.x, z: raw.z, heading, rideType, vehicleId: validId(raw.vehicleId) ? raw.vehicleId : null,
    paint: paints.some(([, hex]) => hex === raw.paint) ? raw.paint :
      raw.vehicleId===homeCar.vehicleId ? homeCar.paint : null,
    damage: clamp(Number.isFinite(raw.damage) ? raw.damage : 0, 0, 100),
    ...(raw.unlocked===true ? {unlocked:true} : {}),
    ...(usesFuel(rideType) && Number.isFinite(raw.fuel) ? {fuel:clamp(raw.fuel,0,100)} : {}),
    ...readTuning(raw),
    ...(Number.isInteger(raw.crush) && [1, -1, 2, -2].includes(raw.crush) ? { crush: raw.crush } : {}) };
}

export function restoreFleet(saved, world) {
  const altitude = saved.inCar && isAir(saved.parked?.rideType) && Number.isFinite(saved.altitude) ? clamp(saved.altitude, 0, 225) : 0;
  const parked = readVehicle(saved.parked, world, altitude) || starter();
  const garage = [];
  const pool = new Map(depots.map(car => [car.vehicleId, { ...car }]));
  const soldLots=Array.isArray(saved.soldLots)?[...new Set(saved.soldLots.slice(0,depots.length)
    .filter(id=>depotIds.has(id)&&id.startsWith('lot-')&&id!==parked.vehicleId))]:[];
  if (Array.isArray(saved.fleet)) for (const raw of saved.fleet.slice(-(trafficIds + depots.length + 2))) {
    const car = readVehicle(raw, world);
    if (car && validId(car.vehicleId)) {
      // Only relocate unclaimed cycles in their old platform slots. Edited
      // positions, own rides, garage contents and tuned parts remain intact.
      const bay=pool.get(car.vehicleId);
      if(bay?.z===9.25&&((bay.x===-268&&car.x===-260&&car.z===2)||
        (bay.x===-262&&car.x===-265&&car.z===-3)))
        Object.assign(car,{x:bay.x,z:bay.z,heading:bay.heading});
      pool.set(car.vehicleId, car);
    }
  }
  if (Array.isArray(saved.garage)) for (const raw of saved.garage.slice(0, 6)) {
    const car = readVehicle(raw, world);
    if (!car || !car.vehicleId || soldLots.includes(car.vehicleId) || car.vehicleId === (parked.vehicleId ?? 'starter') || garage.some(v => v.vehicleId === car.vehicleId)) continue;
    garage.push(car);
    pool.delete(car.vehicleId);
  }
  pool.delete(parked.vehicleId ?? 'starter');
  for(const id of soldLots)pool.delete(id);
  // Keep the original van even in an old save with only the chosen traffic car.
  if (parked.vehicleId && parked.vehicleId !== 'starter' && !pool.has('starter') && !garage.some(v => v.vehicleId === 'starter')) {
    pool.set('starter', { ...starter(), vehicleId: 'starter' });
  }
  const fleet = [];
  const scene = { ...world, parked, fleet, altitude, inCar: altitude > 3.5, vehicleId: parked.vehicleId };
  for (const v of pool.values()) {
    if (!vehicleClear(scene, v.rideType, v.x, v.z, v.heading, [])) {
      const bay = findParkingSpace(scene, v, [], depots.find(d => d.vehicleId === v.vehicleId) || starter());
      if (!bay) continue;
      Object.assign(v, bay);
    }
    fleet.push(v);
  }
  const trailer = parked.rideType === 'truck' && validId(saved.towId) &&
    fleet.find(v => v.vehicleId === saved.towId && towable(v) && distance(parked, v) < 8);
  const boardingQuay = saved.inCar ? nearbyQuay(saved.boardingQuay, parked) : null;
  return { parked, fleet, garage, soldLots, boardingQuay, vehicleId: parked.vehicleId, rideType: parked.rideType,
    mirror: saved.inCar === true && hasCabin(parked.rideType) && saved.mirror !== false,
    westMerge: saved.westMerge === true && saved.inCar === true && parked.vehicleId === homeCar.vehicleId,
    towId: trailer?.vehicleId || null, steering: 0, braking: false, slip: 0, rideBounce: 0,
    altitude: isAir(parked.rideType) ? altitude : 0, lights: saved.lights === true, bank: 0, tilt: 0, hornUntil: 0 };
}

export function saveFleet(state) {
  const boardingQuay = state.inCar && nearbyQuay(state.boardingQuay, state.parked);
  return { fleet: state.fleet.map(v => ({ ...v })), garage: state.garage.map(v => ({ ...v })),
    ...(state.soldLots?.length ? {soldLots:[...state.soldLots]} : {}),
    ...(state.inCar && hasCabin(state.rideType) && state.mirror === false ? { mirror:false } : {}),
    ...(state.inCar && state.westMerge ? { westMerge:true } : {}),
    ...(boardingQuay ? { boardingQuay } : {}),
    altitude: state.altitude, lights: state.lights, towId: state.towId ?? null };
}

// Only an explicitly chosen, previously driven traffic car can go back into
// circulation. Starter, depot, current and garaged vehicles are never eligible.
export function returnTrafficCar(state, id) {
  if (!validId(id) || !id.startsWith('car-') || state.parked.vehicleId === id || state.towId === id ||
      state.garage.some(v => v.vehicleId === id)) return false;
  const i = state.fleet.findIndex(v => v.vehicleId === id);
  if (i < 0 || state.fleet[i].underTow || state.fleet[i].impounded || state.fleet[i].burnUntil!=null) return false;
  state.fleet.splice(i, 1);
  if (state.journal.waypoint?.id === id) state.journal.waypoint = null;
  return true;
}

export function vacantAt(state, x, z, r, moving = [], ignore = null, ride = null) {
  const free = v => v === ignore || !v || Math.abs(v.x - x) > 7 + r || Math.abs(v.z - z) > 7 + r ||
    bodyDistance(x, z, v) >= r + (types[v.rideType] ?? types.car).radius || differentDeck(ride, x, z, v);
  const skipPlayer = state.inCar && (!ignore || state.altitude > 3.5);
  return (skipPlayer || free(state.parked)) && (!state.police?.active || free(state.police)) && state.fleet.every(free) &&
    (!state.extraVehicles || state.extraVehicles.every(v => !v.solid || v.visible === false || free(v))) &&
    moving.every(v => v.kind !== 'car' || !v.visible || v.id === state.vehicleId || free(v));
}

// Check both ends before committing a move. A clear midpoint alone lets
// long vehicles overlap when crossing, spawning or swapping at the garage.
export function vehicleClear(state, ride, x, z, heading, traffic, ignore) {
  return checkFootprint(ride, x, z, heading,
    (a, b) => vacantAt(state, a, b, types[ride].radius, traffic, ignore, ride));
}

// The two municipal slips start in the middle of a 20 m channel. Only
// the towpath alongside the boat can call it over. Never board through
// a bridge, from the opposite block or from behind a waterfront house.
function atQuay(person, boat) {
  if (lichtSurface(person.x, person.z) !== 'land' || canalDepth(boat.x, boat.z) > 0) return false;
  const horizontal = canalAxis(boat.x, boat.z) === 'x';
  const along = horizontal ? 'x' : 'z', across = horizontal ? 'z' : 'x';
  const centre = Math.round(boat[across] / BLOCK) * BLOCK;
  return Math.abs(person[along] - boat[along]) < 6.5 && Math.abs(person[across] - centre) < 13;
}

function nearbyQuay(origin, boat) {
  return Number.isFinite(origin?.x) && Number.isFinite(origin?.z) && isCanalBoat(boat) && atQuay(origin, boat)
    ? { x:origin.x, z:origin.z } : null;
}

// Called at rest on the shared exit action. Only commit the matched
// mooring after the simulation also validates room for the player.
export function canalLandings(state, traffic = []) {
  if (!isCanalBoat(state)) return null;
  const horizontal = canalAxis(state.x, state.z) === 'x';
  const along = horizontal ? 'x' : 'z', across = horizontal ? 'z' : 'x';
  const centre = Math.round(state[across] / BLOCK) * BLOCK;
  const heading = horizontal ? (Math.sin(state.heading) < 0 ? -Math.PI/2 : Math.PI/2)
    : Math.cos(state.heading) < 0 ? Math.PI : 0;
  const candidates = [];
  // Under a covered crossing the nearest open mooring starts beyond
  // the ramps. At a channel junction, keep clear of the other waterway.
  for (const side of [-1, 1]) {
    for (let i = -10; i <= 10; i++) {
      const u = state[along] + i * 3;
      const mooring = { [along]: u, [across]: centre + side * 6.4, heading };
      const bank = { [along]: u, [across]: centre + side * 11.2, mooring };
      if (lichtSurface(mooring.x, mooring.z) !== 'canal' || !atQuay(bank, mooring)) continue;
      candidates.push(bank);
    }
  }
  // When the boat is midstream, prefer the same bank for a short round trip.
  const origin = nearbyQuay(state.boardingQuay, state) ?? state;
  candidates.sort((a, b) => distance(state, a) - distance(state, b) || distance(origin, a) - distance(origin, b));
  const clear = [];
  for (const bank of candidates) {
    const { x, z } = bank.mooring;
    if (!footprintFree(state.rideType, x, z, heading, state) ||
        !vehicleClear(state, state.rideType, x, z, heading, traffic, state.parked)) continue;
    clear.push(bank);
    if (clear.length === 6) break;
  }
  return clear;
}

export function parkAction(state, vehicleVisible = () => true) {
  let best = Infinity, result = null, quay = null;
  for (const v of [state.parked, ...state.fleet]) {
    const d = distance(state, v);
    if (v.underTow || v.burnUntil!=null || d > 14.5 || state.swimming && !isVessel(v.rideType) || !vehicleVisible(v)) continue;
    const channel = isCanalBoat(v);
    if (d >= best && !channel) continue;
    if (channel && !isWater(state.x, state.z)) {
      if (!atQuay(state, v)) continue;
    } else if (d > (v.rideType === 'boat' ? 5.9 : v.rideType==='jetski'?4.7: v.rideType === 'plane' ? 6.5 : v === state.parked ? 4.8 : 3.45)) continue;
    const action = { id: v === state.parked ? 'enter-car' : 'board:' + v.vehicleId, label: channel ? 'Boot besteigen' : isRider(v.rideType) ? 'Aufsteigen' : 'Einsteigen',
      detail: types[v.rideType].name, car: v, distance: d };
    if(v!==state.parked&&!v.unlocked&&v.vehicleId?.startsWith('lot-')&&carValue(v.rideType)>=600){
      action.locked=true;
      action.label='Auto knacken';
    }
    if(v.impounded)Object.assign(action,{label:'Auslösen · $'+v.impounded,
      locked:false,detail:state.money>=v.impounded?'Abschlepphof · Bezahlen und einsteigen':'Es fehlen $'+(v.impounded-state.money)});
    if (channel && (!quay || d < quay.distance)) quay = action;
    if (d < best) { best = d; result = action; }
  }
  // A bike or skateboard at the landing should not obscure a moored boat.
  if (quay && quay !== result) return quay.car === state.parked || state.voyage?.active?.id === 'canal'
    ? { ...quay, alternate:result } : { ...result, alternate:quay };
  return result;
}

export function board(state, vehicle, fromTraffic = false) {
  const oldId = state.parked?.vehicleId;
  if(oldId?.startsWith('lot-')&&carValue(state.parked.rideType)>=600)state.parked.unlocked=true;
  const approach=fromTraffic?null:{x:state.x,z:state.z,heading:state.heading};
  if (vehicle !== state.parked) {
    state.fleet = state.fleet.filter(v => v.vehicleId !== vehicle.vehicleId);
    const old = state.parked;
    old.vehicleId ??= 'starter';
    if (!state.fleet.some(v => v.vehicleId === old.vehicleId)) state.fleet.push(old);
  }
  const parked = fromTraffic ? { x: vehicle.x, z: vehicle.z, heading: vehicle.heading, vehicleId: vehicle.id,
    rideType: validRide(vehicle.rideType) ? vehicle.rideType : 'car', paint: vehicle.paint ?? null,
    ...readTuning(vehicle),
    damage: clamp(vehicle.damage || 0, 0, 100), ...(vehicle.crush ? { crush: vehicle.crush } : {}) } : vehicle;
  const { x, z, heading, vehicleId, rideType } = parked;
  if (oldId !== vehicleId) state.towId = null;
  state.boardingQuay = nearbyQuay(state, parked);
  state.mountFrom = null;
  Object.assign(state, { x, z, heading, vehicleId, rideType, parked, inCar: true, speed: 0, altitude: 0,
    mirror:hasCabin(rideType), westMerge:false,
    jumpAge: 0, jumpY: 0, vehicleClaim: null, vehicleDoorAt: state.time, swimming: false, aiming: false,
    bank: 0, tilt: 0, steering: 0, slip: 0, drift: 0, braking: false,
    rideGround: null, rideVelocity: 0, rideLift: 0, rideBounce: 0, rideImpact: null,
    riderSpill: null, riderHit: null, jumpMetres: 0, slideDistance: 0 });
  if (!fromTraffic) {
    const film = {bike:'mount',motorcycle:'visor',skate:'skate',boat:'helm',jetski:'mount',helicopter:'rotor',plane:'wing'};
    const side=film[rideType]?1:Math.sign((approach.x-x)*Math.cos(heading)-(approach.z-z)*Math.sin(heading))||1;
    cut(state,film[rideType]||'seat-belt',null,{vehicle:parked,heading,start:approach,side});
  }
}

const names = ['Nika', 'Bastian', 'Yasmin', 'Enno', 'Suki', 'Robin', 'Alva', 'Luan', 'Tilda', 'Kian', 'Marlo', 'Juno'];
export function driverProfile(v) {
  const i = Number(v.id?.slice(4)) || 0;
  return { name: names[i % names.length], variant: i * 3 + 4, kind: 'adult', role: v.rideType === 'motorcycle' ?
    'Motorradkurier' : v.rideType === 'taxi' ? 'Taxidienst' : v.rideType === 'bus' ? 'Busfahrer' : 'Unterwegs',
    visible: true, adult: true };
}

// A single occupant occupies the visible saddle or the actual driver's seat.
// Closed cabins draw their occupant in the windscreen until the door opens.
export function driverSeat(v) {
  const z = { truck: 1.27, bus: 2.66, fire: 2.03, van: 0.4, ambulance: 0.83 }[v.rideType] ?? -0.13;
  return isRider(v.rideType) ? { x: 0, z: 0 } : { x: 0.39, z };
}

function worldPoint(v, side, forward) {
  const c = Math.cos(v.heading), s = Math.sin(v.heading);
  return { x: v.x + side * c + forward * s, z: v.z - side * s + forward * c };
}

export function driverExit(state, car, traffic, side) {
  const { radius, axle } = types[car.rideType] ?? types.car;
  const seat = driverSeat(car);
  for (const dir of [side, -side]) for (const forward of [seat.z, 0, -axle]) {
    const p = worldPoint(car, dir * (radius + 0.73), forward);
    if (groundFits(state, p.x, p.z, 0.4) && vacantAt(state, p.x, p.z, 0.4, traffic, car)) {
      return { ...p, heading: car.heading + dir * Math.PI / 2 };
    }
  }
  return null;
}

function aroundCabin(state, car, traffic, seat, side) {
  const { radius, axle } = types[car.rideType] ?? types.car;
  const start = { x: state.x, z: state.z };
  const along = (state.x-car.x)*Math.sin(car.heading)+(state.z-car.z)*Math.cos(car.heading);
  const nearest = along < 0 ? -1 : 1;
  for (const end of [nearest, -nearest]) {
    const edge = (axle + radius + .58) * end, lane = side * (radius + .56);
    const route = [start, worldPoint(car, -lane, edge), worldPoint(car, lane, edge), worldPoint(car, lane, seat.z - .74)];
    const clear = route.slice(1).every((point, i) => {
      const previous = route[i], steps = Math.ceil(distance(previous, point) / .42);
      for (let j = 1; j <= steps; j++) {
        const x = previous.x + (point.x - previous.x) * j / steps;
        const z = previous.z + (point.z - previous.z) * j / steps;
        if (!groundFits(state, x, z, .3) || !vacantAt(state, x, z, .3, traffic, car)) return false;
      }
      return true;
    });
    if (clear) return route;
  }
  return null;
}

const exitDuration = .39;

export function vehicleKey(state,id,rideType){
  if(state.vehicleClaim?.id!==id)state.vehicleClaim=startGrip(id,state.time,carValue(rideType));
  return gripComplete(state.vehicleClaim);
}

export function claimDriver(state, car, traffic = []) {
  if (state.inCar || !car?.visible || !validId(car.id) || distance(car, state) > 4.25) return false;
  if (car.burnUntil!=null) return false;
  if (car.damage >= 100 || car.abandoned) {
    board(state, car, true);
    car.visible = false;
    return true;
  }
  car.speed = 0;
  if (!vehicleKey(state,car.id,car.rideType)) return false;
  const rider = isRider(car.rideType);
  const seat = driverSeat(car);
  const playerSide = Math.sign((state.x - car.x) * Math.cos(car.heading) - (state.z - car.z) * Math.sin(car.heading)) || 1;
  const dest = driverExit(state, car, traffic, rider ? -playerSide : 1) ??
    { x: state.x, z: state.z, heading: car.heading + playerSide * Math.PI / 2 };
  const from = car.argument ?? worldPoint(car, seat.x, seat.z);
  // Hold still through tap four, then step over the saddle. Never duplicate
  // an actor who already got out to complain about a blocked street.
  const driver = { ...driverProfile(car), id: car.argument?.id || 'driver', x: from.x, z: from.z,
    heading: car.heading, since: state.time, until: state.time + 7, pose: rider ? 'motor' : 'sit',
    exit: car.argument ? null : { start: { x: from.x, z: from.z, heading: car.heading }, dest, rider } };
  if (car.argument) {
    driver.heading = car.argument.heading;
    driver.pose = 'run';
  }
  const mount = rider && driver.exit ? {
    x: state.x, z: state.z, heading: state.heading, at: state.time, duration: exitDuration
  } : null;
  const start = { x:state.x, z:state.z, heading:state.heading };
  const arguing = !!car.argument;
  const side = Math.sign((dest.x-car.x)*Math.cos(car.heading)-(dest.z-car.z)*Math.sin(car.heading)) || 1;
  const doorRoute = !rider && !arguing && playerSide !== side ? aroundCabin(state, car, traffic, seat, side) : null;
  if (doorRoute && driver.exit) driver.exit.delay = .47;
  board(state, car, true);
  state.mountFrom = mount;
  if (mount) driver.kind = 'rider';
  car.visible = false;
  car.argument = null;
  state.fleeingDriver = driver;
  const door = !rider && !arguing ? worldPoint(car, side * (types[car.rideType] ?? types.car).radius, seat.z) : null;
  const cue = {start,vehicle:state.parked,heading:car.heading,side,door,doorRoute,priority:true};
  if (arguing) cut(state,'pull-argument',driver,cue);
  else if (rider) cycle(state,'riders',['pull-moto','pull-bike'],driver,cue);
  else if (car.rideType==='bus') cut(state,'pull-cab',driver,cue);
  else cycle(state,'drivers',['pull-car','pull-side','pull-low'],driver,cue);
  state.disturbance = { x: state.x, z: state.z, at: state.time, kind: 'crash' };
  return true;
}

export function updateDriver(state, dt, traffic = []) {
  const a = state.fleeingDriver;
  if (!a) return;
  if (state.interior || state.down?.[a.id] || a.until <= state.time) {
    state.fleeingDriver = null;
    return;
  }
  if (a.exit) {
    const { start, dest, rider, delay = 0 } = a.exit;
    const waiting = state.moment?.doorRoute && state.speed <= .45 ? delay : 0;
    const phase = clamp((state.time - a.since - waiting) / exitDuration, 0, 1);
    const progress = phase * phase * (3 - 2 * phase);
    a.x = start.x + (dest.x - start.x) * progress;
    a.z = start.z + (dest.z - start.z) * progress;
    a.heading = start.heading + (dest.heading - start.heading) * progress;
    a.pose = phase < 0.34 ? rider ? 'motor' : 'sit' : 'run';
    a.stepHeight = (rider ? 0.21 : 0.12) * Math.sin(Math.PI * phase);
    if (phase >= 1) a.exit = null;
    return;
  }
  a.pose = 'run';
  const step = Math.min(dt, 0.075) * 4.35;
  for (const offset of [0, 0.55, -0.55, 1.25, -1.25, 1.7, -1.7, Math.PI]) {
    const angle = a.heading + offset;
    const x = a.x + Math.sin(angle) * step, z = a.z + Math.cos(angle) * step;
    if (!groundFits(state, x, z, 0.36) || !vacantAt(state, x, z, 0.36, traffic, a)) continue;
    Object.assign(a, { x, z, heading: angle });
    return;
  }
  a.pose = 'idle';
}

// Storage swaps the currently parked vehicle for an available loan bike. Nothing is duplicated.
export function garageAction(state, action) {
  if (!/^(?:repair|store|get:[0-5]|paint:[0-5])$/.test(action) ||
    state.interior || state.altitude || state.onRoof || state.climb || state.swimming || Math.abs(state.speed) > 1 ||
    !atGarage(state)) return false;
  const v = state.parked;
  if (v.underTow || v.impounded || v.burnUntil!=null) return false;
  if (action === 'repair') {
    const cost = Math.ceil(v.damage / 4);
    if (!cost || state.money < cost) return false;
    state.money -= cost;
    v.damage = 0;
    delete v.crush;
    delete v.wreckAt;
    cut(state,'body-shop',null,{vehicle:v,heading:v.heading});
    return true;
  }
  if (action.startsWith('paint:')) {
    const choice = paints[Number(action.slice(6))];
    if (!choice || state.money < 10 || choice[1] === v.paint) return false;
    state.money -= 10;
    v.paint = choice[1];
    cut(state,'spray-booth',null,{vehicle:v,heading:v.heading});
    return true;
  }
  if (isAir(v.rideType) || isVessel(v.rideType) || state.towId) return false;
  const index = action === 'store' ? -1 : Number(action.slice(4));
  const available = action === 'store' ? state.fleet.find(f => f.rideType === 'bike') : state.garage[index];
  if (!available || (action === 'store' && state.garage.length >= 6)) return false;
  if (!footprintFree(available.rideType, v.x, v.z, v.heading, state) ||
      !vehicleClear(state, available.rideType, v.x, v.z, v.heading, [], v) || (!state.inCar &&
      bodyDistance(state.x, state.z, { ...v, rideType: available.rideType }) < 0.48 + types[available.rideType].radius)) return false;
  if (action === 'store') state.fleet.splice(state.fleet.indexOf(available), 1);
  else state.garage.splice(index, 1);
  state.garage.push({ ...v, vehicleId: v.vehicleId ?? 'starter' });
  Object.assign(state, { parked: { ...available, x: v.x, z: v.z, heading: v.heading }, rideType: available.rideType,
    vehicleId: available.vehicleId, speed: 0 });
  cut(state,'garage',null,{vehicle:state.parked,heading:v.heading});
  return true;
}

export const homeGarage={id:'home-bay',name:'Heimgarage · Marktgasse 17',x:-38.1,z:8.6,heading:Math.PI};
export function atGarage(s) {
  return [homeGarage,{x:-20,z:28}].some(p=>{
    const r=p===homeGarage?5.5:12;
    return distance(p,s)<=r && distance(p,s.parked)<=r;
  });
}
export function findParkingSpace(state, v, traffic, home) {
  const { heading } = home;
  for (const side of [0, 6, -6, 12, -12, 18, -18]) for (const along of [0, 9, -9, 18, -18, 27, -27]) {
    const x = home.x + side * Math.cos(heading) + along * Math.sin(heading);
    const z = home.z - side * Math.sin(heading) + along * Math.cos(heading);
    if (!footprintFree(v.rideType, x, z, heading, state) ||
        !vehicleClear(state, v.rideType, x, z, heading, traffic, v) || (!state.inCar && Number.isFinite(state.x) &&
        bodyDistance(state.x, state.z, { ...v, x, z, heading }) < 0.48 + types[v.rideType].radius)) continue;
    return { x, z, heading };
  }
  return null;
}

export function recoverVehicle(state, traffic = []) {
  if (state.parked?.underTow || state.parked?.impounded || state.parked?.burnUntil!=null || state.interior || state.onRoof || state.climb || state.jumpAge || state.seat ||
      (state.inCar && Math.abs(state.speed) > 1)) return false;
  const v = state.parked;
  // A grounded stop is required unless the aircraft is pinned against an obstacle.
  if (state.altitude > 0 && footprintFree(v.rideType, v.x + Math.sin(v.heading), v.z + Math.cos(v.heading),
      v.heading, state, state.altitude)) return false;
  const home = depots.find(item => item.vehicleId === v.vehicleId) ?? starter();
  const bay = findParkingSpace(state, v, traffic, home);
  if (!bay) return false;
  Object.assign(v, bay);
  state.towId = null;
  if (state.inCar) Object.assign(state, bay, { speed: 0, altitude: 0, bank: 0, tilt: 0 });
  state.vehicleClaim = null;
  return true;
}

export function horn(state) {
  if (!state.inCar || state.time < state.hornUntil) return false;
  state.hornUntil = state.time + 0.75;
  state.disturbance = { x: state.x, z: state.z, at: state.time, kind: 'horn' };
  return true;
}

function towable(v) {
  return v && ['car', 'coupe', 'supercar', 'taxi', 'police', 'van', 'ambulance'].includes(v.rideType);
}

function towMessage(state, text) {
  state.events.push({ type: 'notification', speaker: 'Pannendienst', text });
}

export function hitchPosition(truck, load) {
  const hook = worldPoint(truck, 0, -2.68);
  const spec = types[load.rideType];
  const gap = spec.axle + spec.radius + 0.83;
  const toward = Math.atan2(hook.x - load.x, hook.z - load.z);
  const yaw = Math.atan2(Math.sin(toward - truck.heading), Math.cos(toward - truck.heading));
  const heading = truck.heading + clamp(yaw, -0.96, 0.96);
  return { x: hook.x - gap * Math.sin(heading), z: hook.z - gap * Math.cos(heading), heading };
}

function towFits(state, tow, load, next, traffic) {
  const spec = types[load.rideType];
  if (!footprintFree(load.rideType, next.x, next.z, next.heading, state)) return false;
  let px, pz;
  const free = v => v === load || v === state.parked || !v ||
    Math.abs(v.x - px) > 9 || Math.abs(v.z - pz) > 9 ||
    bodyDistance(px, pz, v) >= spec.radius + (types[v.rideType] || types.car).radius ||
    differentDeck(load.rideType, px, pz, v);
  return checkFootprint(load.rideType, next.x, next.z, next.heading, (x, z) => {
    px = x;
    pz = z;
    return bodyDistance(x, z, tow) >= spec.radius + types.truck.radius &&
      (!state.police?.active || free(state.police)) && state.fleet.every(free) &&
      (!state.extraVehicles || state.extraVehicles.every(v => !v.solid || v.visible === false || free(v))) &&
      traffic.every(v => v.kind !== 'car' || !v.visible || v.id === state.vehicleId || free(v));
  });
}

export function towAction(state, traffic = []) {
  if (state.parked?.burnUntil!=null || !state.inCar || state.altitude || Math.abs(state.speed) > 1.25) return null;
  if (state.rideType === 'truck' && state.towId) {
    const load=state.fleet.find(v=>v.vehicleId===state.towId);
    const depot = load?.burnUntil==null && Math.hypot(state.x + 20, state.z - 28) < 13;
    return { id: 'tow:drop', label: depot ? 'Bergen' : 'Abhängen',
      detail: depot ? 'Werkstatt · Notreparatur' : 'Fahrzeug am Haken' };
  }
  if (state.parked.damage >= 100) return { id: 'tow:assist', label: 'Pannendienst',
    detail: state.money >= 25 ? 'Instand setzen · $25' : 'Kostenlose Starthilfe' };
  if (state.rideType !== 'truck') return null;
  const hook = worldPoint(state, 0, -2.68);
  let best = null, range = 6;
  for (const v of [...state.fleet, ...traffic]) {
    if (v.underTow || v.impounded || v.burnUntil!=null || !towable(v) || v === state.parked ||
      (v.kind === 'car' && (!v.visible || !(v.damage >= 100) || !validId(v.id)))) continue;
    const ahead = (v.x - state.x) * Math.sin(state.heading) + (v.z - state.z) * Math.cos(state.heading);
    if (ahead > -2.8) continue;
    const d = distance(hook, v);
    if (d >= range) continue;
    const next = hitchPosition(state, v);
    if (distance(v, next) > 2.6 || !towFits(state, state, v, next, traffic)) continue;
    best = { id: 'tow:' + (v.vehicleId || v.id), label: 'Anhängen', detail: types[v.rideType].name, car: v };
    range = d;
  }
  return best;
}

export function useTow(state, action, traffic = []) {
  const current = towAction(state, traffic);
  if (!current || action?.id !== current.id) return false;
  if (current.id === 'tow:assist') {
    const paid = state.money >= 25;
    if (paid) state.money -= 25;
    state.parked.damage = paid ? 0 : 74;
    if (paid) delete state.parked.crush;
    towMessage(state, paid ? 'Wieder fahrtüchtig. Die Rechnung beträgt $25.' : 'Fährt wieder langsam. Bring den Wagen zur Werkstatt.');
    return true;
  }
  if (current.id === 'tow:drop') {
    const load = state.fleet.find(v => v.vehicleId === state.towId);
    const service = load?.damage > 0 && load.burnUntil==null && Math.hypot(state.x + 20, state.z - 28) < 13;
    if (service) {
      load.damage = Math.max(0, load.damage - 55);
      if (!load.damage) delete load.crush;
    }
    state.towId = null;
    cut(state,'unhook',null,{vehicle:state.parked});
    towMessage(state, service ? 'Bergung abgeschlossen. Die Werkstatt hat die gröbsten Schäden behoben.' : 'Haken gelöst.');
    return true;
  }
  let load = current.car;
  const position = hitchPosition(state, load);
  if (load.kind === 'car') {
    load.visible = false;
    load = { ...position, vehicleId: load.id, rideType: load.rideType, paint: load.paint || null,
      damage: load.damage, crush: load.crush || 1 };
    state.fleet.push(load);
  } else Object.assign(load, position);
  state.towId = load.vehicleId;
  cut(state,'trailer',null,{vehicle:state.parked});
  towMessage(state, 'Am Haken. Langsam zur Werkstatt fahren oder im Stand wieder abhängen.');
  return true;
}

function damageVehicle(v, amount, from, time) {
  const old = v.damage || 0;
  v.damage = clamp(old + Math.ceil(amount * (1 - (v.armor || 0) * .1)), 0, 100);
  let face = v.crush || 1;
  if (Number.isFinite(from?.x) && Number.isFinite(from?.z)) {
    const dx = from.x - v.x, dz = from.z - v.z;
    const along = dx * Math.sin(v.heading || 0) + dz * Math.cos(v.heading || 0);
    const across = dx * Math.cos(v.heading || 0) - dz * Math.sin(v.heading || 0);
    face = Math.abs(along) >= Math.abs(across) ? Math.sign(along) || 1 : (Math.sign(across) || 1) * 2;
    // Keep the existing fold when another corner receives a lighter scrape.
    if (!v.crush || amount >= Math.max(8, old * .33) || v.damage === 100) v.crush = face;
  }
  if (Number.isFinite(time)) v.lastVehicleHit = { at: time, amount, side: face };
  return old < 100 && v.damage === 100;
}

// Only inspect the individual colliders after the cheap clearance test fails.
// Contact at either axle counts, even when both vehicle centres are far apart.
export function touchesVehicle(ride, x, z, heading, other) {
  if (differentDeck(ride, x, z, other)) return false;
  return !checkFootprint(ride, x, z, heading, (cx, cz) =>
    bodyDistance(cx, cz, other) >= types[ride].radius + (types[other.rideType] ?? types.car).radius);
}

function vehicleAt(state, ride, x, z, heading, traffic, ignore) {
  const hit = other => touchesVehicle(ride, x, z, heading, other);
  return (state.police?.active && hit(state.police) && state.police) ||
    (ignore && (!state.inCar || state.altitude <= 3.5) && hit(state.parked) && state.parked) ||
    state.fleet.find(hit) || state.extraVehicles?.find(v => v.solid && v.visible !== false && hit(v)) ||
    traffic.find(v => v !== ignore && v.kind === 'car' && v.visible && v.id !== state.vehicleId && hit(v));
}

function stopAfterCrash(v, time) {
  if (v.kind !== 'car') return;
  v.speed = 0;
  v.braking = true;
  v.crashedUntil = time + 3.5;
}

export function applyVehicleHit(state, vehicle, amount, from, { stop = false } = {}) {
  if (!vehicle || vehicle.damage >= 100 || !Number.isFinite(amount) || amount <= 0) return false;
  const wrecked = damageVehicle(vehicle, amount, from, state.time);
  if (stop || wrecked) stopAfterCrash(vehicle, state.time);
  if (wrecked) {
    vehicle.wreckAt = state.time;
    vehicle.speed = 0;
    vehicle.braking = true;
    // Emit once at the intact -> wreck transition. Defer secondary blasts
    // until the traffic pass finishes, so a chain cannot recurse into itself.
    if(state.rating==='brutal'&&!state.interior&&validRide(vehicle.rideType)&&usesFuel(vehicle.rideType)&&
       Number.isFinite(vehicle.x)&&Number.isFinite(vehicle.z)){
      let witness;
      if(vehicle.kind==='car'&&vehicle.visible&&!vehicle.argument&&!vehicle.abandoned&&!isEmergency(vehicle.rideType)){
        const id='driver-'+vehicle.id;
        const dest=!state.down?.[id]&&driverExit(state,vehicle,[],1);
        if(dest)witness={...driverProfile(vehicle),id,...dest};
      }
      queueFire(state,vehicle,witness);
    }
    if (vehicle === state.parked && state.inCar && !state.altitude) {
      state.speed = 0;
      if(!vehicle.burnUntil)towMessage(state, 'Motorschaden. Im Stand kannst du den Pannendienst rufen.');
    }
  }
  return wrecked;
}

// Radial damage is evaluated from the nearest point on each body instead of
// its centre, so a long bus can be hit at the back. An emergency vehicle can
// also appear in the scene's extras and must still only be counted once.
export function damageVehicles(state, x, z, radius = 5, power = 80, traffic = []) {
  if (state.interior || ![x, z, radius, power].every(Number.isFinite) || radius <= 0 || power <= 0) return 0;
  const seen = new Set();
  const origin = { x, z };
  let affected = 0;
  function apply(v) {
    if (!v || v.visible === false || v.damage >= 100 || !Number.isFinite(v.x) || !Number.isFinite(v.z)) return;
    const id = v.vehicleId || v.id || v;
    if (seen.has(id)) return;
    seen.add(id);
    const body = Number.isFinite(v.heading) ? v : { ...v, heading: 0 };
    const surface = Math.max(0, bodyDistance(x, z, body) - (types[v.rideType] || types.car).radius);
    const altitude = v === state.parked && state.inCar ? state.altitude : v.altitude;
    const d = Math.hypot(surface, altitude || 0);
    if (d >= radius) return;
    applyVehicleHit(state, v, power * (1 - d / radius) ** .79, origin, { stop: true });
    affected++;
  }
  apply(state.parked);
  for (const v of state.fleet || []) apply(v);
  for (const v of traffic) if (v.kind === 'car') apply(v);
  if (state.police?.active) apply(state.police);
  for (const v of state.responseVehicles || []) if (validRide(v.rideType)) apply(v);
  for (const v of state.extraVehicles || []) if (validRide(v.rideType)) apply(v);
  return affected;
}

export function strikeTraffic(state, hit, speed = Math.max(7, Math.abs(hit.speed || 0))) {
  const own = state.parked;
  const loss = Math.max(6, speed * 1.6);
  const wreck = applyVehicleHit(state, own, loss, hit);
  const otherWreck = applyVehicleHit(state, hit, loss * 0.92, own, { stop: true });
  state.collision = { kind: 'vehicle', at: state.time, x: (own.x + hit.x) / 2, z: (own.z + hit.z) / 2,
    otherId: hit.id ?? hit.vehicleId, speed, wreck: wreck || otherWreck };
  if(hit.visible && hit.kind==='car' && !otherWreck && hit.temper!=='patient' && !hit.argument)
    hit.confrontAt=state.time+1.1;
  return wreck;
}

const moveToward = (a, b, n) => a + clamp(b - a, -n, n);

// Check the door, the whole roll and the landing before letting go.
export function bailOut(s,traffic,turn=0) {
  if (!canBailOut(s) || s.health<=0 ||
      s.arrest || s.emergency || s.defeat || s.rideLift>.45 || s.towId) return false;
  const speed=Math.abs(s.speed);
  if(speed<1.3) return false;
  const ahead=Math.sign(s.speed)*clamp(speed*.46,2.1,6.4);
  const cabin=hasCabin(s.rideType);
  const reach=cabin?types[s.rideType].radius+1.56:1.52;
  const preferred=turn>0?-1:1;
  for(const length of [ahead,ahead*.6]) for(const side of [preferred,-preferred]){
    const end=worldPoint(s,side*reach,length);
    const start=cabin?worldPoint(s,side*types[s.rideType].radius,.32):s;
    let clear=true;
    const steps=Math.ceil(Math.hypot(length,reach)/.29);
    for(let i=0;i<=steps;i++){
      const x=start.x+(end.x-start.x)*i/steps,z=start.z+(end.z-start.z)*i/steps;
      if(!groundFits(s,x,z,.46)||isWater(x,z)||!vacantAt(s,x,z,.46,traffic)){
        clear=false;
        break;
      }
    }
    if(!clear)continue;
    const riderSpill={bail:true,end,x:start.x,z:start.z,side,at:s.time,lift:(s.rideLift||0)+(cabin?.28:0),
      vehicle:s.parked,heading:Math.atan2(end.x-start.x,end.z-start.z)};
    if(cabin){
      s.vehicleDoorAt=s.time;
      s.leaning=false;
      s.windowYaw=0;
      const lost=Math.min(Math.max(0,s.health-1),Math.ceil(Math.max(0,speed-7)*.95));
      s.health-=lost;
      s.events.push({type:'notification',text:'Abgerollt'+(lost?' · −'+lost+' LP':'')});
    }
    Object.assign(s,{riderSpill,inCar:false,speed:0,riseAt:s.time+.35,lastTrafficHit:s.time,
      aiming:false,scoped:false,mirror:false,braking:false,steering:0,tilt:0,bank:0,slip:0,drift:0,
      jumpY:0,jumpAge:0,rideLift:0,rideBounce:0,rideImpact:null,saveDue:true});
    advanceBail(s);
    return true;
  }
  return false;
}

export function advanceBail(s) {
  const p=s.riderSpill;
  const t=clamp(s.time-p.at,0,1);
  const mix=1-(1-t)**1.6;
  s.x=p.x+(p.end.x-p.x)*mix;
  s.z=p.z+(p.end.z-p.z)*mix;
  if(t>=1-1e-8) {
    p.bail=false;
    s.landedAt=s.time;
    s.saveDue=true;
  }
}

export function riderBailPose(s,figure) {
  const p=s.riderSpill;
  if(!p?.bail||s.inCar||s.defeat||s.arrest||s.knockedAt!=null)return;
  const t=clamp(s.time-p.at,0,1);
  const arc=Math.min(1,t/.43);
  const roll=clamp((t-.35)/.54,0,1);
  const spin=s.stillCuts?0:Math.PI*2*roll*roll*(3-2*roll);
  const jumpY=(1-arc)*(p.lift+.23)+.6*Math.sin(arc*Math.PI);
  // The rig pivots at its feet. Rotate around the tucked hips instead.
  const pivot=.87;
  const offset=pivot*Math.sin(spin);
  figure.x-=offset*Math.sin(p.heading);
  figure.z-=offset*Math.cos(p.heading);
  const lift=jumpY+pivot*(1-Math.cos(spin));
  figure.y+=lift;
  figure.contactShadow={lift,offset};
  Object.assign(figure,{pose:'jump',jumpY,jumpAge:.4*Math.min(1,.5+t*3,(1-t)*7),
    tilt:spin*180/Math.PI,bank:s.stillCuts?0:12*p.side*Math.sin(Math.PI*roll),
    heading:p.heading+Math.atan2(Math.sin(s.heading-p.heading),Math.cos(s.heading-p.heading))*t**6});
}

// showPatients supplies fresh render figures, separate from rescue and
// collision coordinates. Keep the visible fall local to this first impact.
export function reactToShot(s,actor) {
  if(actor.pose!=='down'||s.stillCuts)return;
  const e=s.down?.[actor.id],p=e?.reaction;
  if(!p||s.time-p.at>=.55)return;
  const t=clamp((s.time-p.at)/.55,0,1);
  const recoil=Math.sin(Math.PI*Math.sqrt(t))*(1-t);
  actor.x+=(p.x-e.x)*(1-t)**2+.22*recoil*Math.sin(p.heading);
  actor.z+=(p.z-e.z)*(1-t)**2+.22*recoil*Math.cos(p.heading);
  const lift=p.rider?.37*Math.sin(Math.PI*t):.055*recoil;
  actor.y+=lift;
  actor.contactShadow={lift,offset:0};
  actor.bank=p.side*(p.rider?36:17)*recoil;
  actor.tilt=-15*recoil*Math.cos(actor.heading-p.heading);
}

// A hard hit should unseat a rider, never teleport them through a shop
// window. Test the fall arc as well as the patch they will stand up on.
export function spillRider(s,speed,traffic=[]) {
  if (!s.inCar || !(speed>=9) || !isRider(s.rideType) || isVessel(s.rideType) ||
      s.health<=0 || s.arrest || s.emergency || s.defeat || s.mountFrom) return false;
  const sign=s.steering>0?-1:1;
  for (const [width,ahead] of [[1.77,1.15],[1.42,.2],[1.23,-.61],[0,-2.35]]) {
    for (const side of [sign,-sign]) {
      const spot=worldPoint(s,side*width,ahead);
      let clear=true;
      for(let step=1;step<=6;step++){
        const x=s.x+(spot.x-s.x)*step/6, z=s.z+(spot.z-s.z)*step/6;
        if (!groundFits(s,x,z,.46) || isWater(x,z) || !vacantAt(s,x,z,.46,traffic)) {
          clear=false;
          break;
        }
      }
      if (!clear || bodyDistance(spot.x,spot.z,s.parked)<types[s.rideType].radius+.46) continue;
      const riderSpill={at:s.time,side,x:s.x,z:s.z,lift:s.rideLift||0,vehicle:s.parked};
      Object.assign(s,spot,{riderSpill,inCar:false,speed:0,knockedAt:s.time,lastTrafficHit:s.time,
        aiming:false,scoped:false,mirror:false,braking:false,steering:0,tilt:0,bank:0,
        jumpY:0,jumpAge:0,rideLift:0,rideBounce:0,rideImpact:null,saveDue:true});
      cut(s,'road-hit',null,{priority:true,heading:s.heading,side});
      return true;
    }
  }
  return false;
}

function rolloverProps(state, ride, x, z, heading, speed) {
  if (speed < 3.6 || ride === 'skate') return [];
  const { radius, axle } = types[ride];
  const candidates = nearbyProps({ ...state, x, z }, axle + radius + 1.23).filter(prop =>
    !prop.crushed && (prop.kind === 'box' || prop.kind === 'bin' && !isRider(ride)) &&
    (isRider(ride) ? speed >= 6 : true) &&
    !checkFootprint(ride, x, z, heading, (a, b) => !boxHit(a, b, radius, prop)));
  if (!candidates.length) return [];
  const ids = new Set(candidates.map(p => p.id));
  return footprintFree(ride, x, z, heading, state, 0, ids) ? candidates : [];
}

// Keep a small cone of accidental thumb motion out of the steering while
// accelerating. Preserve fine control at low speed and full lock at any speed.
export function touchSteer(x,y,speed){
  const axis=Math.abs(x);
  const dead=.045+.13*Math.min(1,Math.abs(y))+.04*Math.min(1,Math.abs(speed)/18);
  if(axis<=dead)return 0;
  const t=Math.min(1,(axis-dead)/(1-dead));
  return Math.sign(x)*t*(.70+.30*t);
}

const mergeLength=22, eastStop=-BLOCK-9;
function pulloutZ(u){
  return homeCar.z - (homeCar.z+laneOffset)*u*u*(3-2*u);
}

// Use the same curve as the driving model instead of snapping the route to
// the street centre. Stay on the marked lane until the checkpoint.
export function mergeRoute(s,goal){
  if(!s.inCar||goal.id!=='inver'||!inverPriority(s)||isAir(s.rideType)||isVessel(s.rideType)||
    s.x>homeCar.x+.1||s.x<=goal.x+.5)return null;
  const points=[{x:s.x,z:s.z}];
  if(s.westMerge&&s.vehicleId===homeCar.vehicleId){
    const start=Math.max(0,Math.floor((homeCar.x-s.x)/mergeLength*10)+1);
    for(let i=start;i<=10;i++)points.push({x:homeCar.x-mergeLength*i/10,z:pulloutZ(i/10)});
  }else if(Math.abs(s.z+laneOffset)>4)return null;
  else if(s.x-goal.x>14)points.push({x:s.x-10,z:-laneOffset});
  points.push({x:goal.x,z:goal.z});
  let range=0;
  for(let i=1;i<points.length;i++)range+=distance(points[i-1],points[i]);
  const next=points.find(point=>distance(s,point)>=7)||goal;
  return {points,distance:range,next,hint:s.westMerge?'Gas halten · Ausfahrt':range<38?'Auf die A7':'A7 · West'};
}

export function drive(state, turn, throttle, input, dt, traffic, impact, info) {
  if (state.mountFrom) {
    if (state.time - state.mountFrom.at < state.mountFrom.duration) return;
    state.mountFrom = null;
  }
  const ride = state.rideType, specs = types[ride];
  if(input.jump && bailOut(state,traffic,turn))return;
  if(state.police?.jamUntil>state.time&&usesFuel(ride)){
    throttle=0;
    state.speed=moveToward(state.speed,0,dt*9);
  }
  if(usesFuel(ride)) {
    const tank=state.parked.fuel??100;
    const remaining=Math.max(0,tank-Math.abs(state.speed)*dt*(.011+Math.abs(throttle)*.002));
    state.parked.fuel=remaining;
    if(tank>15 && remaining<=15) info('Tankreserve · Noch etwa 1 km. Tanken im Stand.');
    if(tank>0 && !remaining) info('Tank leer · Anhalten und Reserve einfüllen.');
    if(!remaining) throttle=0;
  }
  const aircraft = isAir(ride), helicopter = ride === 'helicopter', plane = ride === 'plane';
  const land = !aircraft && !isVessel(ride), road = !land || isRoad(state.x, state.z);
  const load = state.towId && ride === 'truck' && state.fleet.find(v => v.vehicleId === state.towId);
  const { engine = 0, brakes = 0, grip = 0 } = state.parked;
  const traction = land ? (road ? 1 : .84 + .06 * grip) * (state.weather === 'rain' ? .76 + .09 * grip : 1) : 1;
  const damage = state.parked.damage ?? 0;
  const wreck = damage >= 100 && !state.altitude;
  // A dent affects acceleration and top speed progressively. Recover a useful
  // cruising speed after an impact while the engine is still serviceable.
  const rated = 1 - (land ? .0011*damage+.000020*damage*damage : .004*damage);
  const top = specs.max * rated * (road ? 1 : 0.55) * (load ? .66 : 1) * (1 + .05 * engine);
  const uphill = land ? (terrainHeight(state.x + Math.sin(state.heading), state.z + Math.cos(state.heading)) -
    terrainHeight(state.x - Math.sin(state.heading), state.z - Math.cos(state.heading))) / 2 : 0;
  let target = throttle * (throttle > 0 ? top : Math.min(7, top / 2));
  if (plane && state.altitude > 0) target = Math.max(target, 16);
  if (helicopter && !state.altitude && !input.up) target = 0;
  const before = state.speed, gas = Math.abs(before) < Math.abs(target) && throttle * before >= 0;
  // The throttle loses torque at high revs. Coasting, deliberate braking and
  // changing direction all feel distinct, especially on a wet downhill road.
  const power = land ? specs.accel * (.5 + rated * .5) * (load ? .69 : 1) *
    (1 - .42 * Math.min(1, Math.abs(before) / specs.max) ** 2) * Math.sqrt(traction) : specs.accel;
  const roll = land && road ? 2.1 + .009 * before ** 2 : road ? 5 : 11;
  const stoppingForce = specs.brake * traction * (1 + .1 * brakes);
  const slideBrake = land && handbrakeSlide(state,turn,throttle,input.brake);
  const verge = land && !road && throttle*before>0 && Math.abs(before)>top;
  const accel = input.brake ? stoppingForce * (slideBrake ? .155 : load ? .77 : 1) :
    gas ? power * (1 + .08 * engine) : verge ? 8 + .009*before**2 : throttle ? stoppingForce * .65 : roll;
  const gravity = uphill && !input.brake && before ? -9 * clamp(uphill, -.47, .47) * dt : 0;
  state.speed = wreck ? 0 : land && state.rideLift>0 ? before*(1-.018*dt)
    : moveToward(before + gravity, input.brake && !(plane && state.altitude) ? 0 : target, accel * dt);
  state.braking = !!input.brake || throttle * before < 0;
  const speed = Math.abs(state.speed);
  if(!land) state.steering = turn;
  // Low-speed rudder assist lets touch players turn inside a narrow canal
  // and back off a quay without needing a run-up.
  const pivot = !wreck && speed < 2.2 && (ride==='jetski'||ride==='boat'&&inChannel(state.x,state.z));
  const steer = helicopter ? 1 : pivot ? (state.speed < 0 ? -1 : 1) : clamp(speed / 2.2, 0, 1) * Math.sign(state.speed);
  const yaw = land ? groundControl(state,specs,turn,slideBrake,traction,dt)
    : state.steering * steer * specs.steering * (1 - Math.min(.55, speed * .019));
  let heading = state.heading - yaw * dt;
  if(!land) state.slip = 0;
  let x = state.x + Math.sin(heading + state.slip) * state.speed * dt;
  let z = state.z + Math.cos(heading + state.slip) * state.speed * dt;
  // The first throttle input pulls out of the parking bay on a smooth arc.
  // This is a steering aid only. Keep the real drivetrain, collisions, brakes
  // and fuel in charge. Any steering or reversing hands control straight back.
  if(state.westMerge){
    const distance = homeCar.x - state.x, length = mergeLength;
    const t=Math.min(1,distance/length), span=homeCar.z+laneOffset;
    if(!inverPriority(state) || state.vehicleId !== homeCar.vehicleId || distance < -.1 || distance >= length ||
       Math.abs(state.z-pulloutZ(t))>.1 ||
       Math.abs(turn) > .13 || throttle < 0 || state.speed < 0)state.westMerge=false;
    else if(state.speed > 0){
      const dx = speed * dt / Math.hypot(1,6 * t * (1 - t) * span / length);
      x = state.x - dx;
      const u = Math.min(1,(distance + dx) / length);
      z = pulloutZ(u);
      heading = -halfPi - Math.atan(6 * u * (1 - u) * span / length);
      state.steering = .74*(1-2*u);
      state.slip = 0;
      if(u === 1){state.westMerge=false;state.steering=0;}
    }
  }
  let altitude = state.altitude;
  const lift = Number(!!input.up) - Number(!!input.down);
  if (aircraft && lift) {
    const takeoff = !plane || state.altitude || (isRunway(x, z) && state.speed >= 15);
    if (takeoff) altitude = clamp(altitude + lift * dt * (helicopter ? 8 : 11), 0, 225);
    else info('Zum Abheben auf der Piste auf 54 km/h beschleunigen.');
    if (plane && !altitude && state.altitude && !isRunway(x, z)) {
      altitude = state.altitude;
      info('Landung nur auf der Piste am Flughafen.');
    }
    if (!altitude && isWater(x, z)) { altitude = state.altitude; info('Eine freie Landefläche suchen.'); }
  }
  if (aircraft && isWater(x, z) && altitude < 0.6) altitude = Math.max(altitude, state.altitude);
  const clear = altitude > 3.5 || vehicleClear(state, ride, x, z, heading, traffic);
  const tow = load && { x, z, heading, rideType: ride };
  const next = load && hitchPosition(tow, load);
  const hitchClear = !load || towFits(state, tow, load, next, traffic);
  const openGround = clear && hitchClear && footprintFree(ride, x, z, heading, state, altitude);
  const debris = !openGround && clear && hitchClear && land && !wreck ?
    rolloverProps(state, ride, x, z, heading, speed) : [];
  if (openGround || debris.length) {
    if (debris.length) {
      const prop = debris[0];
      for (const item of debris) crushProp(state, item);
      const side = Math.sign((prop.x - x) * Math.cos(heading) - (prop.z - z) * Math.sin(heading));
      state.rideImpact = { at: state.time, force: clamp(speed * .037, .21, .78), side };
      state.speed *= Math.max(.45, 1 - debris.length * (isRider(ride) ? .34 : prop.kind === 'bin' ? .19 : .13));
      const broken = applyVehicleHit(state, state.parked,
        Math.max(1, speed * (isRider(ride) ? .39 : prop.kind === 'bin' ? .27 : .14)), prop);
      state.collision = { kind: 'prop', x: prop.x, z: prop.z, at: state.time, speed, wreck: broken };
      state.disturbance = { kind: 'crash', x: prop.x, z: prop.z, at: state.time };
    }
    Object.assign(state, { x, z, heading, altitude });
    Object.assign(state.parked, { x, z, heading });
    if (load) Object.assign(load, next);
    const lean = aircraft ? turn * steer * 14 : state.steering * steer * Math.min(1, speed / 10) *
      (ride === 'jetski' ? 16 : ride === 'motorcycle' ? 19 : isRider(ride) ? 10 : -3.2);
    if (land) suspension(state, specs, road, Math.abs(before), Math.abs(state.speed), lean, dt, terrainHeight);
    else {
      state.bank = moveToward(state.bank, lean, dt * 75);
      const trim=ride==='jetski' ? -Math.min(5,speed*.27)*(1+.27*Math.sin(6*state.time)) : 0;
      state.tilt = moveToward(state.tilt, altitude ? -lift * 9 : trim, dt * 54);
    }
    return;
  }
  if (aircraft) {
    if (altitude > state.altitude && footprintFree(ride, state.x, state.z, state.heading, state, altitude)) state.altitude = altitude;
    if (turn && footprintFree(ride, state.x, state.z, heading, state, state.altitude)) state.heading = state.parked.heading = heading;
    info('Hindernis voraus. Höhe oder Richtung ändern.');
  }
  state.bank = moveToward(state.bank, 0, dt * 75);
  state.tilt = moveToward(state.tilt, 0, dt * 54);
  const signed = state.speed;
  state.speed = state.slip = state.drift = state.slideDistance = 0;
  if (land && state.rideLift>0) {
    state.rideVelocity = Math.min(0,state.rideVelocity);
    suspension(state,specs,road,speed,0,0,dt,terrainHeight);
  }
  const hit = !clear && vehicleAt(state, ride, x, z, heading, traffic);
  const relative = hit?.speed ? Math.hypot(Math.sin(heading) * signed - Math.sin(hit.heading) * hit.speed,
    Math.cos(heading) * signed - Math.cos(hit.heading) * hit.speed) : speed;
  if (relative < 3.2) return;
  if (land) state.rideImpact = { at: state.time, side: 0, force: clamp(relative * .055, .24, 1) };
  if (hit) {
    strikeTraffic(state, hit, relative);
  } else {
    const body = !hitchClear ? load : state.parked;
    const contact = worldPoint(body, 0, (types[body.rideType || ride].axle + types[body.rideType || ride].radius) *
      (Math.sign(signed) || 1));
    const broken = applyVehicleHit(state, body, relative * 1.4, contact);
    state.collision = { ...contact, kind: 'wall', at: state.time, speed: relative, wreck: broken };
  }
  state.disturbance = { kind: 'crash', at: state.time, x: state.x, z: state.z };
  if (relative >= 9) impact(state, relative, traffic);
}

// Shared phase for the physical traffic signals and the simulation.
export function redLight(time, horizontal) {
  return (Math.floor(time / 5.5) % 2 === 0) === horizontal;
}

// Westkai diverts traffic from the blocked A7 approach during the first drive.
// The convoy gets a green phase, but parked cars, pedestrians and damage stay real.
export function inverPriority(s) {
  return s.rating === 'brutal' && s.film?.scene === 'inver' && !s.film.inver?.foot &&
    s.x > gateX - 14 && s.x < 5 && Math.abs(s.z) < 16;
}

function onWestApproach(v) {
  return v.x > gateX - 5 && v.x < 12 &&
    (v.horizontal ? (v.sign < 0 || (v.x > eastStop && v.x < -37)) && Math.abs(v.z) < 8 : Math.abs(v.z) < 12);
}

const laneOffset = 2.74, bendStart = 6.95, halfPi = Math.PI / 2;
const headingOf = (horizontal, sign) => horizontal ? sign * halfPi : sign < 0 ? Math.PI : 0;
const hasStreet = (x, z, horizontal) => horizontal
  ? cityRoadWidth(Math.floor(x / BLOCK), Math.round(z / BLOCK), true) > 0
  : cityRoadWidth(Math.round(x / BLOCK), Math.floor(z / BLOCK), false) > 0;

function intersection(v, i, priority) {
  const cx = Math.round(v.x / BLOCK), cz = Math.round(v.z / BLOCK);
  const open = (horizontal, sign) => !(priority && horizontal && sign < 0 && !cz && cx <= 0 && cx * BLOCK > gateX) &&
    cityRoadWidth(cx - (horizontal && sign < 0 ? 1 : 0),
    cz - (!horizontal && sign < 0 ? 1 : 0), horizontal) > 0;
  const through = open(v.horizontal, v.sign);
  if (through && (cx * 11 + cz * 13 + i) % 7 !== 0) return null;
  const wish = (cx + cz + i) % 2 === 0 ? 1 : -1;
  const sign = open(!v.horizontal, wish) ? wish : open(!v.horizontal, -wish) ? -wish : 0;
  if (!sign) return through ? null : { end: true };
  const heading = headingOf(!v.horizontal, sign);
  const direction = Math.sign(Math.sin(heading - v.heading));
  const radius = bendStart + direction * laneOffset;
  // A circular turn touches both lane centrelines. It is short on the
  // inside lane and sweeps across the junction on the opposite lane.
  return { x: cx * BLOCK + (v.horizontal ? -v.sign : sign) * bendStart,
    z: cz * BLOCK + (v.horizontal ? sign : -v.sign) * bendStart,
    heading, sign, radius, direction, start: v.heading, phase: 0 };
}

function turnPosition(turn, phase) {
  const heading = turn.start + turn.direction * phase;
  return { x: turn.x - Math.cos(heading) * turn.direction * turn.radius,
    z: turn.z + Math.sin(heading) * turn.direction * turn.radius, heading };
}

// A hot-headed driver can reach a stopped car after a serious collision.
// Find a walkable line to the door and a separate clear landing for the
// occupant. No forced exit across walls, between cars or into the water.
function reachDoor(s,v,traffic){
  const a=v.argument, crash=s.collision;
  if(!s.inCar||s.rating!=='brutal'||s.film?.scene!=='free'||s.customCast||s.doorThreat||
    s.stars||s.towId||Math.abs(s.speed)>.5||s.time-(s.lastEjected??-100)<60||
    v.temper!=='angry'||crash?.otherId!==v.id||crash.speed<7||s.time-crash.at>3||
    !['car','coupe','supercar','taxi','van','truck'].includes(s.rideType))return;
  const r=types[s.rideType].radius;
  const seat=driverSeat(s.parked);
  const free=(p,margin)=>!isWater(p.x,p.z)&&groundFits(s,p.x,p.z,margin)&&vacantAt(s,p.x,p.z,margin,traffic,a);
  for(const side of [1,-1])for(const direction of [1,-1]){
    const hand=worldPoint(s,side*(r+.59),seat.z+direction*.49);
    const landing=worldPoint(s,side*(r+1.42),seat.z-direction*.49);
    const span=distance(hand,a.dest);
    if(span>6.9||!free(landing,.49))continue;
    let clear=true;
    for(let i=0,n=Math.max(1,Math.ceil(span/.35));i<=n;i++){
      const p={x:a.dest.x+(hand.x-a.dest.x)*i/n,z:a.dest.z+(hand.z-a.dest.z)*i/n};
      if(!free(p,.37)){clear=false;break;}
    }
    if(!clear)continue;
    const seconds=Math.max(.54,span/2.53);
    a.approach={hand,seconds};
    s.doorThreat={driver:v.id,vehicle:s.vehicleId,x:s.x,z:s.z,side,landing,
      at:s.time+Math.max(2.55,seconds+1.12)};
    return;
  }
}

// Called by updateGame, independently of the camera and animation settings.
export function resolveDoorThreat(s,traffic){
  const threat=s.doorThreat;
  if(!threat)return;
  const v=traffic.find(c=>c.id===threat.driver&&c.visible);
  const a=v?.argument, path=a?.approach, p=threat.landing;
  if(!path||s.down?.[a.id]||a.backAt||s.time<a.fleeUntil||s.rating!=='brutal'||
    !s.inCar||s.vehicleId!==threat.vehicle||s.vehicleDoorAt>a.since||s.film?.scene!=='free'||
    Math.abs(s.speed)>.68||distance(s,threat)>.39||s.stars||s.customCast||
    !groundFits(s,p.x,p.z,.48)||!vacantAt(s,p.x,p.z,.48,traffic,a)||
    !vacantAt(s,a.x,a.z,.35,traffic,a)&&s.time-a.since>.68){
    if(path)path.abort=s.time;
    s.doorThreat=null;
    return;
  }
  if(s.time<threat.at)return;
  s.doorThreat=null;
  if(distance(a,path.hand)>.25||s.time>threat.at+.35){path.abort=s.time;return;}
  path.pulled=s.time;
  const heading=s.heading, start=worldPoint(s,driverSeat(s.parked).x,driverSeat(s.parked).z);
  Object.assign(s,p,{heading:Math.atan2(a.x-p.x,a.z-p.z),inCar:false,speed:0,braking:false,steering:0,
    vehicleDoorAt:s.time,emotion:{name:'surprised',since:s.time},lastEjected:s.time,saveDue:true});
  s.events.push({type:'subtitle',speaker:a.name,text:'Sieh dir den Schaden an!'});
  cycle(s,'forced-exit',['dragged-out','thrown-clear'],a,{heading,side:threat.side,start,vehicle:s.parked,priority:true});
}

function startArgument(v, state, traffic) {
  const dest = driverExit(state, v, traffic, 1);
  if (!dest) return;
  const seat = driverSeat(v);
  const start = worldPoint(v, seat.x, seat.z);
  const id = 'driver-' + v.id;
  if (state.down?.[id]) return;
  const text = v.damage ? 'Diese Beule war vorher noch nicht da!' :
    v.rideType === 'bus' ? 'Mein Fahrplan hat keine Haltestelle mitten auf der Strasse.' :
    v.rideType === 'truck' ? 'Noch ein bisschen länger und ich schlepp dich ab.' : 'He, ich muss zur Arbeit! Mach bitte Platz.';
  v.argument = { ...driverProfile(v), id, ...start, start, dest, heading: v.heading, personality: 'mürrisch',
    emotion: 'angry', emotionAge: 0, since: state.time, pose: 'sit', door: 0, role: 'Fahrer', remark: text };
  v.complainAgainAt = state.time + 19;
  reachDoor(state,v,traffic);
  state.events?.push({ type: 'subtitle', person: id, speaker: v.argument.name,
    text:v.argument.approach?'Steig aus, sonst hol ich dich raus!':text });
}

function updateArgument(v, state) {
  const actor = v.argument;
  const t = state.time - actor.since;
  if (state.down?.[actor.id]) {
    v.abandoned = true;
    v.argument = null;
    return;
  }
  if (t > 1 && !actor.backAt && (!actor.approach||t>9) && (distance(state, v) > 10 || t > 5.8) &&
    !(actor.talkUntil > state.time || actor.fleeUntil > state.time)) actor.backAt = state.time;
  const elapsed = actor.backAt ? state.time - actor.backAt : t;
  const progress = clamp((elapsed - .07) / .45, 0, 1);
  const k = progress * progress * (3 - 2 * progress);
  const travel = actor.backAt ? 1 - k : k;
  actor.door = .12 + .87 * clamp(Math.min(elapsed / .19, (.75 - elapsed) / .29), 0, 1);
  actor.x = actor.start.x + (actor.dest.x - actor.start.x) * travel;
  actor.z = actor.start.z + (actor.dest.z - actor.start.z) * travel;
  actor.y = terrainHeight(actor.x, actor.z) + .1 + .11 * Math.sin(travel * Math.PI);
  actor.heading = travel < .4 ? v.heading : Math.atan2(state.x - actor.x, state.z - actor.z);
  actor.pose = travel < .36 ? 'sit' : travel < .95 ? 'walk' : t % 2 < 1.4 ? 'talk' : 'idle';
  actor.emotionAge = t;
  if(actor.approach&&!actor.backAt&&t>.57){
    const {hand,seconds,abort,pulled}=actor.approach;
    const back=abort??(pulled!=null?pulled+1.5:Infinity);
    const elapsed=Math.min(t,back-actor.since)-.57;
    const progress=clamp(clamp(elapsed/seconds,0,1)-Math.max(0,state.time-back)/seconds,0,1);
    actor.x+=(hand.x-actor.x)*progress;
    actor.z+=(hand.z-actor.z)*progress;
    actor.y=terrainHeight(actor.x,actor.z)+.1;
    const look=progress===1?state:state.time>back?actor.dest:hand;
    if(progress>0)actor.heading=Math.atan2(look.x-actor.x,look.z-actor.z);
    if(progress>0)actor.pose=progress<1?'walk':'talk';
    if(progress===0&&state.time>=back)delete actor.approach;
  }
  if (actor.backAt && elapsed >= .68) v.argument = null;
}

function trafficCrash(v, hit, state) {
  // Traffic yields to an active recovery rig, including the moving rear axle.
  if (!hit || hit.underTow || hit.municipal || v.speed < 3.8) return;
  const speed = v.speed;
  const otherSpeed = hit === state.parked && state.inCar ? state.speed : hit.speed || 0;
  const closing = Math.hypot(Math.sin(v.heading) * speed - Math.sin(hit.heading || 0) * otherSpeed,
    Math.cos(v.heading) * speed - Math.cos(hit.heading || 0) * otherSpeed);
  if (closing < 3.2) return;
  if (hit === state.parked && state.inCar) {
    strikeTraffic(state, v, closing);
    if(closing>=9 && isRider(state.rideType) && !isVessel(state.rideType))
      state.riderHit={speed:closing,vehicle:hit};
    state.speed *= .58;
  } else {
    const first = applyVehicleHit(state, v, closing * 1.68, hit, { stop: true });
    const second = applyVehicleHit(state, hit, closing * 1.31, v, { stop: true });
    state.collision = { kind: 'vehicle', at: state.time, x: (v.x + hit.x) / 2, z: (v.z + hit.z) / 2,
      otherId: hit.id ?? hit.vehicleId, speed: closing, wreck: first || second };
  }
  if (distance(state, v) < 25) state.disturbance = { x: v.x, z: v.z, at: state.time,
    kind: 'crash', ambient: !(hit===state.parked && state.inCar) };
}

// Two opposing lanes per road, with a bounded pool. A car can only be recycled
// outside the player's field of play. Claiming or parking it reserves its id.
export function createTraffic() {
  const traffic = [];
  const range = BLOCK * 1.75;
  for (const horizontal of [false, true]) for (const lane of [0, -1, 1]) for (const sign of [-1, 1]) {
    const n = traffic.length;
    const rideType = ['car', 'taxi', 'van', 'coupe', 'bus', 'motorcycle', 'car', 'van', 'ambulance', 'truck', 'fire', 'supercar'][n];
    const heading = headingOf(horizontal, sign);
    const personal = rideType === 'car' || rideType === 'motorcycle';
    traffic.push({ id: 'car-' + n, kind: 'car', rideType, horizontal, lane, sign, heading, x: 0, z: 0, speed: 0,
      temper: [0, 4, 9].includes(n) ? 'angry' : [3, 7, 11].includes(n) ? 'impatient' : 'patient',
      damage: 0, paint: personal ? paints[(n * 5 + 1) % paints.length][1] : rideType === 'van' && n % 2 ? paints[3][1] : null,
      ...(personal && n % 3 === 2 ? { wheels: 1 } : {}),
      ...(rideType === 'car' && n % 3 === 0 ? { stripe: 1 } : {}),
      cruise: (8 + n % 5 * 1.47) * (rideType === 'bus' ? .65 : rideType === 'truck' ? .83 : 1), visible: false, wait: 0 });
  }
  const wrap = (v, center) => v + 3 * BLOCK * Math.round((center - v) / (3 * BLOCK));
  function update(state, dt, people = []) {
    if (state.interior) {
      // The route changes while the player is upstairs. Recycle unseen commuters
      // there so the switch never removes a vehicle in front of the player.
      if (state.film?.scene === 'inver' && !state.film.inver?.foot) {
        for (const v of traffic) if (v.visible && onWestApproach(v) && !v.abandoned) v.visible = false;
      }
      return;
    }
    const priority = inverPriority(state);
    const step = clamp(dt, 0, 0.12);
    const claimed = state.vehicleClaim?.id;
    for (let i = 0; i < traffic.length; i++) {
      const v = traffic[i];
      if (v.id===state.busRide?.id) {v.visible=false;continue;}
      if (v.id === state.vehicleId || state.garage.some(c => c.vehicleId === v.id) || state.fleet.some(c => c.vehicleId === v.id)) {
        v.visible = false;
        // Another vehicle takes over an occupied traffic slot after a delay.
        v.replaceAt ??= state.time + 18;
        if (state.time >= v.replaceAt) {
          const used = new Set([state.vehicleId, state.busRide?.id, ...state.fleet.map(c => c.vehicleId), ...state.garage.map(c => c.vehicleId),
            ...traffic.map(c => c.id)]);
          // A well-used taxi lane can borrow a free ID from the rest of the
          // city after exhausting its own sequence. Never reuse a parked car.
          for (let offset = 0; offset < trafficIds; offset++) {
            const next = 'car-' + ((i + offset * 13) % trafficIds);
            if (used.has(next)) continue;
            v.id = next;
            delete v.replaceAt;
            break;
          }
          if (v.replaceAt) v.replaceAt = state.time + 4;
        }
        continue;
      }
      delete v.replaceAt;
      const recycle = !v.visible || (v.id !== claimed && distance(v, state) > range + 8);
      if (recycle) {
        v.horizontal = i >= 6;
        v.sign = i % 2 ? 1 : -1;
        v.heading = headingOf(v.horizontal, v.sign);
        v.argument = v.bend = null;
        delete v.confrontAt;
        delete v.burnUntil;
        delete v.wreckAt;
        delete v.lastVehicleHit;
        v.damage = v.crush = v.crashedUntil = v.bank = v.complainAgainAt = 0;
        v.abandoned = false;
      }
      const { horizontal, sign } = v;
      const along = horizontal ? 'x' : 'z', cross = horizontal ? 'z' : 'x';
      if (recycle) {
        const axis = wrap(v.lane * BLOCK + (horizontal ? sign : -sign) * laneOffset, state[cross]);
        const pos = wrap(v.lane * BLOCK + (i * 31 % 124 - 53) + (horizontal ? 19 : 0) + state.time * sign * 4, state[along]);
        v[along] = Math.abs(pos - state[along]) < 21 ? pos - sign * 47 : pos;
        v[cross] = axis;
        v.speed = v.cruise * 0.82;
        v.wait = 0;
        v.visible = !(priority && onWestApproach(v)) &&
          (inLicht(v.x,v.z) || v.z > -299 && v.z < 353 && v.x > -258 && v.x < 475) && hasStreet(v.x, v.z, horizontal) &&
          isRoad(v.x, v.z) && distance(state, v) > 18 &&
          footprintFree(v.rideType, v.x, v.z, v.heading, state) &&
          vehicleClear(state, v.rideType, v.x, v.z, v.heading, traffic, v);
        if (!v.visible) continue;
      }
      const stalled = state.pulse?.until > state.time && distance(v, state.pulse) <= 12;
      if (v.confrontAt && state.time>=v.confrontAt) {
        delete v.confrontAt;
        if(!v.abandoned && v.damage<100 && !v.argument && distance(state,v)<13 && claimed!==v.id) startArgument(v,state,traffic);
      }
      if (v.argument) { updateArgument(v,state); continue; }
      if (stalled || v.id === claimed || v.damage >= 100 || v.abandoned || state.time < v.crashedUntil || v.stationUntil>state.time) {
        v.braking = true;
        v.speed = 0;
        v.bank = moveToward(v.bank || 0, 0, step * 74);
        continue;
      }
      const coordinate = v[along] * sign;
      const toCrossing = Math.ceil(coordinate / BLOCK) * BLOCK - coordinate;
      const red = priority ? !horizontal : redLight(state.time, horizontal);
      const delta = (state[along] - v[along]) * sign;
      const lateral = Math.abs(state[cross] - v[cross]);
      const braking = types[v.rideType].brake * 0.38 * (state.weather === 'rain' ? 0.7 : 1);
      const gap = v.temper === 'impatient' ? 2.65 : v.temper === 'patient' ? 3.35 : 3;
      const ahead = Math.max(4.3, v.speed * v.speed / (braking * 2) + gap + types[v.rideType].axle);
      const blocked = (other, side, margin = 0) => {
        if (isCanalBoat(other)) return false;
        const d = (other[along] - v[along]) * sign;
        return d > 0 && d < ahead + margin && Math.abs(other[cross] - v[cross]) < side;
      };
      const onFoot = !state.inCar && !state.busRide && !state.onTrain && !state.onRoof && !state.climb;
      const crossSpeed = state.speed * (horizontal ? Math.cos(state.heading) : Math.sin(state.heading));
      const closing = (state[cross]-v[cross])*crossSpeed<0;
      const anticipation = closing ? Math.min(2.5,Math.abs(crossSpeed)*.7) : 0;
      const pedestrian = onFoot && lateral < Math.max(1.58,types[v.rideType].radius+.5)+anticipation &&
        delta > 0 && delta < ahead + anticipation;
      const offerRide = onFoot && lateral < 3.9 && delta > -1.75 && delta < 3.4;
      const trafficLight = !v.bend && red && toCrossing <= ahead + 7 && toCrossing > 6.85;
      const planned = !v.bend && toCrossing <= Math.min(28, ahead + 11) && toCrossing >= bendStart &&
        intersection(v, i, priority);
      const risk = v.temper === 'impatient' && state.rating === 'brutal' && v.speed > 3.5;
      const obstructions = people.some(p => p.visible && !p.animal && blocked(p, 1.32)) ||
        state.busRide && blocked(state.busRide,2.6,types.bus.axle) ||
        state.police?.active && blocked(state.police, 2, types.police.axle) ||
        state.towCrew && blocked(state.towCrew.truck,3.65,6) ||
        state.departingTow && blocked(state.departingTow.truck,2.45,3.2) ||
        traffic.some(o => o !== v && o.visible && blocked(o, 2, types[o.rideType].axle)) ||
        state.fleet.some(o => blocked(o, 2, types[o.rideType].axle)) ||
        blocked(state.parked, 2, types[state.rideType].axle) && state.altitude <= 3.5;
      const roadClosed = state.film?.scene==='inver' && horizontal && Math.abs(v.z)<8 &&
        (gateX-v.x)*sign>=0 && (gateX-v.x)*sign<=ahead+5;
      // From the garage Milo has to cross the eastbound lane before
      // turning west. A van spawned outside the junction can reach the
      // turn mid-arc even on a green signal. Reserve the same stop line
      // used at spawn until the player has actually cleared the crossing.
      const mergeGap=priority && state.x>homeCar.x-mergeLength && horizontal && sign>0 &&
        !v.bend && Math.abs(v.z)<8 && v.x<=eastStop ? eastStop-v.x : Infinity;
      const stop = roadClosed || mergeGap<=ahead || (!risk && (pedestrian || offerRide)) || trafficLight || obstructions || planned?.end;
      const cruise = Math.min(v.cruise * (1 - v.damage * .004) * (state.weather === 'rain' ? .91 : 1),
        planned || v.bend ? 5.8 : Infinity);
      v.braking = !!stop || v.speed > cruise + 1;
      v.speed = moveToward(v.speed, stop ? 0 : cruise, (v.braking ? braking : Math.min(4.6, types[v.rideType].accel * .34)) * step);
      v.wait = v.speed < 0.1 ? v.wait + step : 0;
      if (v.wait > 1.35 && pedestrian && v.temper === 'angry' && !trafficLight &&
          !obstructions && !(v.complainAgainAt > state.time)) {
        startArgument(v, state, traffic);
        if (v.argument) continue;
      }
      let stepLength = v.speed * step;
      if(stepLength>mergeGap){
        stepLength=mergeGap;
        v.speed=0;
      }
      // Attentive drivers also emergency-brake for a sudden step into
      // their lane. Impatient drivers in the adult campaign can hit Mina.
      if(!risk && pedestrian && !v.bend) {
        const clearance=delta-types[v.rideType].axle-types[v.rideType].radius-.66;
        if(clearance<=stepLength) {
          stepLength=Math.max(0,clearance);
          v.speed=0;
        }
      }
      if (planned && !planned.end && toCrossing <= bendStart + stepLength) {
        v.bend = planned;
        stepLength -= toCrossing - bendStart;
      }
      const phase = v.bend && Math.min(halfPi, v.bend.phase + stepLength / v.bend.radius);
      const { x, z, heading } = v.bend ? turnPosition(v.bend, phase) :
        { x: v.x + (horizontal ? sign * stepLength : 0), z: v.z + (horizontal ? 0 : sign * stepLength), heading: v.heading };
      if (!footprintFree(v.rideType, x, z, heading, state) || !inLicht(x,z) && (z < -301 || z > 355 || x < -261 || x > 477) ||
          !v.bend && !hasStreet(x, z, horizontal)) {
        v.speed = 0;
        if (distance(v, state) > 32) v.visible = false;
      } else if (v.wait > 9 && distance(v, state) > 35) v.visible = false;
      else if (!vehicleClear(state, v.rideType, x, z, heading, traffic, v)) {
        if (v.speed >= 3.8) trafficCrash(v, vehicleAt(state, v.rideType, x, z, heading, traffic, v), state);
        v.speed = 0;
      } else {
        Object.assign(v, { x, z, heading });
        if (v.bend) {
          v.bend.phase = phase;
          if (phase >= halfPi) {
            v.horizontal = !horizontal;
            v.sign = v.bend.sign;
            v.heading = v.bend.heading;
            v.bend = null;
          }
        }
      }
      v.bank = moveToward(v.bank || 0, v.bend && v.speed > 2 ? v.bend.direction *
        (v.rideType === 'motorcycle' ? -14 : 2.4) : 0, step * 60);
    }
  }
  return { traffic, update };
}
