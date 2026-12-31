// Logical crane loads, street repairs and persistent damage. Keep the
// simulation independent of PlayCanvas and share footprints with the renderer.
import { BLOCK, buildingFor, buildingsFor, isLand, propsFor } from './map.mjs';
import { WORLD_LIMIT } from './island.mjs';
import { cut } from './moments.mjs';

const { sin, cos, atan2, hypot, abs, min, max, PI } = Math;
const clamp = (v, lo, hi) => min(hi, max(lo, v));
const finite = (v, fallback = 0) => Number.isFinite(v) ? v : fallback;
const gap = (a, b) => hypot(a.x - b.x, a.z - b.z);
const angleDelta = (a, b) => atan2(sin(a - b), cos(a - b));
const wrap = a => abs(a) <= PI ? a : angleDelta(a, 0);
const approach = (a, b, step) => a + clamp(b - a, -step, step);
const note = (s, text, speaker = 'Bauleitung') => s.events?.push({ type: 'notification', speaker, text });
const day = s => s.day || 1;
const cargoIds = new Set();
const treeKinds = new Set(['tree', 'oak', 'poplar', 'fir']);
const limit = 80;

function site(id, name, cx, cz, targets) {
  const props = propsFor(cx, cz);
  const base = props.find(p => p.kind === 'crane');
  const loads = props.filter(p => p.kind === 'container').map((p, i) => {
    cargoIds.add(p.id);
    const [x, z] = targets[i];
    return { ...p, bay: { x, z }, home: { x: p.x, z: p.z }, index: i };
  });
  return { id, name, x: base.x, z: base.z, loads, props, cx, cz };
}
const locations = [
  site('quay', 'Alte Werft', -4, 6, [[-204, 378], [-204, 382], [-223, 398]]),
  site('east', 'Baustelle Ost', 6, 6, [[395, 401], [383, 402]])
];

export const isCargo = prop => prop?.kind === 'container' && cargoIds.has(prop.id);
export const isFelled = (state, id) => !!state?.construction?.trees?.[id]?.fallen;
export const propCondition = (state, prop) => !state?.construction ? prop :
  isCargo(prop) || prop.kind==='ladder'&&state.siteDamage?.closed[prop.buildingId] ||
  (treeKinds.has(prop.kind) && isFelled(state, prop.id)) ? null : prop;

const reachMin = 5.95, reachMax = 23.6, liftMax = 14.2, travelHeight = 4.9;
const azimuth = (rig, target) => atan2(target.x - rig.x, target.z - rig.z);
const hookAt = (r, angle = r.heading, reach = r.reach) =>
  ({ x: r.x + sin(angle) * reach, z: r.z + cos(angle) * reach });
const hitBox = (x, z, w, d, p, pad) =>
  abs(p.x - x) < (w + p.w) / 2 + pad && abs(p.z - z) < (d + p.d) / 2 + pad;
const boxDistance = (x, z, p) => hypot(max(0, abs(x - p.x) - p.w / 2), max(0, abs(z - p.z) - p.d / 2));

// The operator cannot lose a load by swinging into a neighbouring block.
// A low load must also clear the other containers and the tower's own legs.
function withinYard(rig, load, p, y, state) {
  const { x, z } = p, { w, d } = load;
  const reach = gap(rig, p);
  if (!(reach >= reachMin - .01 && reach <= reachMax + .01) ||
    x < rig.cx * BLOCK + w / 2 + 4.6 || x > (rig.cx + 1) * BLOCK - w / 2 - 4.6 ||
    z < rig.cz * BLOCK + d / 2 + 4.6 || z > (rig.cz + 1) * BLOCK - d / 2 - 4.6 ||
    !isLand(x, z)) return false;
  for (const prop of rig.props) {
    if (isCargo(prop)) continue;
    const change = state?.changes?.[prop.id];
    const obstacle = change?.x != null ? { ...prop, ...change } : prop;
    if (obstacle.h + .18 > y && hitBox(x, z, w, d, obstacle, .19)) return false;
  }
  return !rig.loads.some(other => other !== load && other.y + other.h + .18 > y && y + load.h + .18 > other.y &&
    hitBox(x, z, w, d, other, .19));
}

function positionFree(rig, load, p, y, state, traffic, people) {
  if (!withinYard(rig, load, p, y, state)) return false;
  if (y > 3.95) return true;
  const close = (obj, radius) => obj && obj.visible !== false &&
    abs(obj.x - p.x) < load.w / 2 + radius && abs(obj.z - p.z) < load.d / 2 + radius;
  if (y <= 2.3 && (close(state, .56) || people.some(actor => close(actor, .5)))) return false;
  const automobile = car => close(car, car?.rideType === 'bus' ? 4 : car?.rideType === 'bike' ? 1 : 2.67);
  return !automobile(state.parked) && !state.fleet?.some(automobile) && !traffic.some(automobile) &&
    !state.extraVehicles?.some(automobile) && !(state.police?.active && automobile(state.police));
}

function restoreRig(site, raw) {
  const loads = site.loads.map(p => ({ ...p, y: 0, outbound: true }));
  const rig = { ...site, loads, damage:clamp(finite(raw?.damage),0,100), heading: azimuth(site, loads[0]), reach: gap(site, loads[0]),
    lift: travelHeight, held: null, task: null,repairing:raw?.repairing===true && finite(raw?.damage)>0 };
  if (!raw) return rig;
  // Validate the entire layout together. A corrupt later record cannot drop
  // a second crate onto an already restored crate or into the street.
  const next = loads.map((load, i) => {
    const item = raw.loads?.[i];
    return { ...load, x: finite(item?.x, load.x), z: finite(item?.z, load.z),
      outbound: item?.outbound !== false };
  });
  const held = next.find(load => load.id === raw.held);
  const heading = wrap(finite(raw.heading, rig.heading));
  const reach = clamp(finite(raw.reach, rig.reach), reachMin, reachMax);
  const lift = clamp(finite(raw.lift, travelHeight), 0, liftMax);
  if (held) Object.assign(held, hookAt(rig, heading, reach), { y: lift });
  const restored = { ...rig, heading, reach, lift, loads: next, held: held?.id || null };
  return next.every(load => withinYard(restored, load, load, load.y)) ? restored : rig;
}

const roadSections = [
  { name: 'Westkai', x: -117.86, z: 26, horizontal: false },
  { name: 'Kanalbrücke', x: 86, z: 122.42, horizontal: true },
  { name: 'Seestrasse', x: 242.42, z: 33, horizontal: false },
  { name: 'Sportallee', x: 274, z: -62.43, horizontal: true },
  { name: 'Ostring', x: 297.86, z: 91, horizontal: false }
];
function roadWork(shift, phase = 0) {
  const info = roadSections[shift % roadSections.length];
  const stations = [-5.6, 0, 5.6].map(offset => ({
    x: info.x + (info.horizontal ? offset : 0), z: info.z + (info.horizontal ? 0 : offset)
  }));
  return { ...info, shift, phase, stations, w: info.horizontal ? 9.6 : 2.85, d: info.horizontal ? 2.85 : 9.6 };
}

function findTree(id) {
  if (typeof id !== 'string' || id.length > 72) return null;
  const [kind, u, v] = id.split(':');
  const cellId=kind==='hill'||kind==='licht';
  const cx = cellId ? Number(u) : Math.floor(Number(u) / BLOCK);
  const cz = cellId ? Number(v) : Math.floor(Number(v) / BLOCK);
  if (!Number.isInteger(cx) || !Number.isInteger(cz) || max(abs(cx), abs(cz)) >= 18) return null;
  return propsFor(cx, cz).find(p => p.id === id && treeKinds.has(p.kind)) ?? null;
}

function fallenSegment(tree) {
  const len = tree.h * .77;
  const dx = sin(tree.heading), dz = cos(tree.heading);
  return { x: tree.x, z: tree.z, dx, dz, len, radius: max(.23, tree.w * .43) };
}

function refreshLogs(c) {
  c.logs = Object.values(c.trees).filter(t => t.fallen && !t.cleared).map(fallenSegment);
  c.revision++;
}

function wallScar(b, point, damage) {
  const dx = point.x - b.x, dz = point.z - b.z;
  const side = abs(dx) - b.w / 2 > abs(dz) - b.d / 2;
  const nx = side ? Math.sign(dx) || 1 : 0, nz = side ? 0 : Math.sign(dz) || 1;
  const x = b.x + (nx ? nx * b.w / 2 : clamp(dx, -b.w / 2 + 1.2, b.w / 2 - 1.2));
  const z = b.z + (nz ? nz * b.d / 2 : clamp(dz, -b.d / 2 + 1.2, b.d / 2 - 1.2));
  return { id: b.id, x, z, heading: atan2(nx, nz), damage };
}

export function restoreConstruction(raw) {
  const c = { rigs: locations.map((p, i) => restoreRig(p, raw?.rigs?.[i])),
    trees: Object.create(null), walls: Object.create(null), logs: [], revision: 0,
    operating: null, works: null, lastImpact: null, lastDay: 0, moved: 0, repairs: 0 };
  if (!raw) return c;
  c.moved = clamp(Math.floor(finite(raw.moved)), 0, 999999);
  c.repairs = clamp(Math.floor(finite(raw.repairs)), 0, 999999);
  if (c.rigs.some(p => p.id === raw.operating && p.damage<100 && !p.repairing)) c.operating = raw.operating;
  if (Number.isSafeInteger(raw.works?.shift) && raw.works.shift >= 0) {
    c.works = roadWork(raw.works.shift, clamp(Math.floor(finite(raw.works.phase)), 0, 3));
  }
  if (Array.isArray(raw.trees)) for (const item of raw.trees.slice(-limit)) {
    const p = findTree(item?.id);
    if (!p || !Number.isFinite(item.damage) || item.damage <= 0) continue;
    const fallen = item.damage >= 100;
    c.trees[p.id] = { ...p, damage: min(100, item.damage), fallen, cleared: fallen && item.cleared === true,
      heading: wrap(finite(item.heading)), droppedAt: -1, regrow: max(1, finite(item.regrow, 1)) };
  }
  if (Array.isArray(raw.walls)) for (const item of raw.walls.slice(-limit)) {
    const b = buildingFor(item?.id);
    if (!b || !Number.isFinite(item.damage) || item.damage <= 0 || !Number.isFinite(item.x) || !Number.isFinite(item.z)) continue;
    c.walls[b.id] = wallScar(b, item, min(100, item.damage));
  }
  if (Object.keys(c.trees).length) refreshLogs(c);
  return c;
}

export function saveConstruction(state) {
  const c = state.construction;
  if (!c) return null;
  return {
    moved: c.moved, repairs: c.repairs, operating: c.operating,
    works: c.works && { shift: c.works.shift, phase: c.works.phase },
    rigs: c.rigs.map(({ heading, reach, lift, held, loads, damage, repairing }) => ({ heading, reach, lift, held, damage, repairing,
      loads: loads.map(({ x, z, outbound }) => ({ x, z, outbound })) })),
    trees: Object.values(c.trees).map(({ id, damage, heading, regrow, cleared }) =>
      ({ id, damage, heading, regrow, cleared })),
    walls: Object.values(c.walls).map(({ id, x, z, damage }) => ({ id, x, z, damage }))
  };
}

export function constructionFits(state, x, z, radius, clearance = 0) {
  const c = state?.construction;
  if (!c || clearance > 19) return true;
  if (c.works && c.works.phase < 3 && clearance < 1.03 && boxDistance(x, z, c.works) < radius) return false;
  for (const rig of c.rigs) {
    if (abs(rig.x - x) > 29 + radius || abs(rig.z - z) > 29 + radius) continue;
    for (const load of rig.loads) {
      if (clearance <= load.y + load.h && clearance + max(1.87, radius * 2.67) >= load.y &&
          boxDistance(x, z, load) < radius) return false;
    }
  }
  if (clearance < .74) for (const log of c.logs) {
    const dx = x - log.x, dz = z - log.z;
    if (abs(dx) > log.len + radius || abs(dz) > log.len + radius) continue;
    const d = clamp(dx * log.dx + dz * log.dz, 0, log.len);
    if ((dx - log.dx * d) ** 2 + (dz - log.dz * d) ** 2 < (radius + log.radius) ** 2) return false;
  }
  return true;
}

function remember(map, value) {
  map[value.id] = value;
  const keys = Object.keys(map);
  if (keys.length > limit) delete map[keys[0]];
}

// Power is expressed in damage points at the centre. Trees lose strength
// faster than masonry, and a wall keeps its first damaged panel until mended.
export function damageArea(state, x, z, radius = 4.8, power = 90) {
  const c = state?.construction;
  if (!c || state.interior || ![x, z, power, radius].every(Number.isFinite) ||
      max(abs(x), abs(z)) > WORLD_LIMIT + 25 || power <= 0) return 0;
  const range = clamp(radius, .35, 25), padding = range + 6;
  let damaged = 0, changedTree = false;
  const force = d => d > range ? 0 : max(1, Math.round(power * (1 - .65 * d / range)));
  for(const rig of c.rigs){
    const amount=force(boxDistance(x,z,rig.props.find(p=>p.kind==='crane')));
    if(!amount || rig.damage>=100)continue;
    rig.damage=min(100,rig.damage+amount);
    damaged++;
    if(rig.damage===100) {
      if(c.operating===rig.id)c.operating=null;
      rig.task=null;
      rig.brokenAt=state.time;
      note(state,rig.name+' · Kran ausgefallen. Reparatur am Sockel.');
    }else note(state,rig.name+' · Kranschaden '+Math.round(rig.damage)+' %');
  }
  for (let cx = Math.floor((x - padding) / BLOCK); cx <= Math.floor((x + padding) / BLOCK); cx++) {
    for (let cz = Math.floor((z - padding) / BLOCK); cz <= Math.floor((z + padding) / BLOCK); cz++) {
      for (const prop of propsFor(cx, cz)) {
        if (!treeKinds.has(prop.kind) || c.trees[prop.id]?.fallen) continue;
        const amount = force(boxDistance(x, z, prop));
        if (!amount) continue;
        const damage = min(100, (c.trees[prop.id]?.damage || 0) + amount);
        const heading = hypot(prop.x - x, prop.z - z) > .08 ? atan2(prop.x - x, prop.z - z) : state.heading || 0;
        remember(c.trees, { ...prop, heading, damage, fallen: damage >= 100, cleared: false,
          droppedAt: state.time, regrow: day(state) + 3 });
        changedTree = true;
        damaged++;
      }
      for (const b of buildingsFor(cx, cz)) {
        const amount = force(boxDistance(x, z, b));
        if (!amount) continue;
        const scar = c.walls[b.id] ?? wallScar(b, { x, z }, 0);
        scar.damage = min(100, scar.damage + Math.ceil(amount * .295));
        remember(c.walls, scar);
        damaged++;
      }
    }
  }
  if (changedTree) refreshLogs(c);
  return damaged;
}

function canWork(s) {
  return !s.interior && !s.inCar && !s.onTrain && !s.onRoof && !s.climb && !s.seat && !s.swimming && !s.jumpAge;
}

function activeRig(state) {
  const c = state.construction;
  return c?.operating && c.rigs.find(r => r.id === c.operating);
}

function nearestLoad(rig) {
  const point = hookAt(rig);
  let nearest = null, dist = Infinity;
  for (const load of rig.loads) {
    const d = gap(point, load);
    if (d < dist) { nearest = load; dist = d; }
  }
  return { load: nearest, dist };
}

const goal = load => load.outbound ? load.bay : load.home;

export function craneTarget(state) {
  const rig = activeRig(state);
  if (!rig) return null;
  const load = rig.loads.find(p => p.id === rig.held);
  const target = load ? goal(load) : nearestLoad(rig).load;
  return { ...hookAt(rig), y: rig.lift + 2.9, baseX: rig.x, baseZ: rig.z, heading: rig.heading,
    goalX: target.x, goalZ: target.z, load: load?.id ?? null, label: rig.name };
}

const roadSteps = ['Absperrung prüfen', 'Asphalt verdichten', 'Markierung ziehen'];
const leave = { id: 'build:leave', label: 'Absteigen' };
const anchorAt=({x,z},siteIcon,height)=>({x,z,siteIcon,pinHeight:height});

function directions(rig, p) {
  const delta = Math.round(angleDelta(azimuth(rig, p), rig.heading) * 180 / PI);
  const length = gap(rig, p) - rig.reach;
  const angleText = abs(delta) < 4 ? '' : (delta < 0 ? '← ' : '→ ') + abs(delta) + '°';
  const reachText = abs(length) < .68 ? '' : (length < 0 ? '↓ ' : '↑ ') + abs(length).toFixed(1) + ' m';
  return [angleText, reachText].filter(Boolean).join('  ') || 'Ziel erreicht';
}

export function constructionAction(state) {
  const c = state.construction;
  if (!c || !canWork(state)) return null;
  const rig = activeRig(state);
  if (rig) {
    if (rig.task) return { id: 'build:stop', label: 'Stopp', detail: rig.task.kind === 'raise' ?
      'Last anheben' : rig.task.kind === 'drop' ? 'Last absetzen' : 'Kranhaken ausrichten', alternate: leave };
    const load = rig.loads.find(item => item.id === rig.held);
    if (load) {
      const target = goal(load), ready = gap(load, target) <= 2.1;
      return { id: 'build:drop', label: ready ? 'Abliefern · $38' : 'Absetzen',
        ...anchorAt(load,'drop',rig.lift+2.85),
        detail: ready ? 'Auf die grüne Fläche' : directions(rig, target), alternate: leave };
    }
    const near = nearestLoad(rig);
    const at=anchorAt(near.load,'crane',2.9);
    return near.dist > 2.1 ? { ...at,id: 'build:seek', label: 'Zur Ladung', detail: directions(rig, near.load), alternate: leave } :
      { ...at,id: 'build:grab', label: 'Einhängen', detail: 'Container ' + (near.load.index + 1) + ' · $38', alternate: leave };
  }
  for (const tower of c.rigs) if (gap(tower, state) < 4.15) {
    const at=anchorAt(tower,'crane',2.32);
    const repair={...at,id:'build:fix:'+tower.id,label:'Kran reparieren',detail:tower.name+' · '+Math.ceil(tower.damage/25)+' Schritte'};
    return tower.damage>=100 || tower.repairing ? repair : {...at,id:'build:operate:'+tower.id,
      label:'Kran bedienen',detail:tower.name+' · $38 pro Fracht',...(tower.damage?{alternate:repair}:{})};
  }
  const w = c.works;
  if (w && w.phase < 3 && boxDistance(state.x, state.z, w) < 2.48) {
    const close = gap(w.stations[w.phase], state) < 3.15;
    return { ...anchorAt(w.stations[w.phase],'workzone',1.3),id: 'build:road:' + w.shift + ':' + w.phase, label: roadSteps[w.phase],
      detail: close ? (w.phase + 1) + '/3 · Lohn $36' : 'Zum Licht · ' + Math.ceil(gap(w.stations[w.phase], state)) + ' m' };
  }
  for (const p of Object.values(c.trees)) if (p.fallen && !p.cleared && gap(p, state) < 3.45) {
    return { ...anchorAt(p,'workzone',1.22),id: 'build:clear:' + p.id, label: 'Stamm zersägen', detail: 'Weg freimachen' };
  }
  for (const p of Object.values(c.walls)) if (!state.siteDamage?.closed[p.id] && gap(p, state) < 3.4) return { id: 'build:wall:' + p.id,
    ...anchorAt(p,'workzone',2.15),label: 'Fassade reparieren', detail: Math.ceil(p.damage) + ' % Schaden' };
  return null;
}

export function useConstruction(state, request) {
  const action = constructionAction(state);
  const id = typeof request === 'string' ? request : request?.id;
  if (!id || !action || (action.id !== id && action.alternate?.id !== id)) return false;
  const c = state.construction;
  if(id.startsWith('build:fix:')) {
    const rig=c.rigs.find(r=>r.id===id.slice('build:fix:'.length));
    rig.damage=max(0,rig.damage-25);
    rig.repairing=rig.damage>0;
    if(!rig.damage){
      c.repairs++;
      cut(state,'lift-repair',rig);
      note(state,'Kran wieder einsatzbereit.');
    }
  } else if (id.startsWith('build:operate:')) {
    c.operating = id.slice('build:operate:'.length);
    state.speed = 0;
    state.aiming = false;
    note(state, 'Links/rechts schwenken, vor/zurück die Laufkatze bewegen. Beim Einhängen hebt der Kran automatisch an.');
  } else if (id === 'build:leave') {
    const rig = activeRig(state);
    rig.task = null;
    c.operating = null;
  } else if (id.startsWith('build:road:')) {
    const work = c.works;
    if (gap(work.stations[work.phase], state) >= 3.15) {
      note(state, 'Geh zur blinkenden Markierung.');
      return false;
    }
    work.phase++;
    if (work.phase === 3) {
      c.repairs++;
      state.money += 36;
      cut(state,'paving',work.stations[2]);
      note(state, 'Fahrbahn freigegeben. $36 für die Schicht.');
    } else note(state, 'Weiter zur nächsten Markierung.');
  } else if (id.startsWith('build:wall:')) {
    const panel = c.walls[id.slice('build:wall:'.length)];
    panel.damage -= 35;
    if (panel.damage <= 0) {
      delete c.walls[panel.id];
      c.repairs++;
      cut(state,'plaster',panel);
      note(state, 'Fassade wieder instand gesetzt.');
    }
  } else if (id.startsWith('build:clear:')) {
    const tree = c.trees[id.slice('build:clear:'.length)];
    tree.cleared = true;
    cut(state,'tree-cleared',tree);
    refreshLogs(c);
    c.repairs++;
    note(state, 'Die Fahrbahn ist frei. Der junge Baum braucht noch etwas Zeit.');
  } else {
    const rig = activeRig(state);
    if (id === 'build:stop') rig.task = null;
    else if (id === 'build:drop') {
      const load = rig.loads.find(p => p.id === rig.held);
      const target = goal(load);
      const deliver = gap(load, target) <= 2.1;
      rig.task = { kind: 'drop', id: load.id, target: deliver ? target : { x: load.x, z: load.z }, deliver };
    } else {
      const { load } = nearestLoad(rig);
      rig.task = { kind: id === 'build:grab' ? 'grab' : 'seek', id: load.id, target: { x: load.x, z: load.z } };
    }
  }
  return true;
}

function operate(state, rig, input, dt, traffic, people) {
  const task = rig.task;
  const load = rig.loads.find(p => p.id === rig.held);
  let { reach, heading, lift } = rig;
  let arrived = false;
  if (task) {
    if (task.kind === 'raise') {
      lift = approach(lift, travelHeight, 5.2 * dt);
      arrived = lift === travelHeight;
    } else {
      const { target } = task;
      const delta = angleDelta(azimuth(rig, target), heading);
      heading += clamp(delta, -1.35 * dt, 1.35 * dt);
      reach = approach(reach, gap(rig, target), 8.1 * dt);
      const aligned = gap(hookAt(rig, heading, reach), target) < .015;
      lift = approach(lift, aligned && task.kind !== 'seek' ? 0 : travelHeight, 5.3 * dt);
      arrived = aligned && (task.kind === 'seek' || lift === 0);
    }
  } else {
    const axis = (analog, positive, negative) => clamp(finite(analog) || Number(!!positive) - Number(!!negative), -1, 1);
    const turn = axis(input.moveX || input.strafe, input.right, input.left);
    const rail = axis(input.moveY, input.forward, input.backward);
    const vertical = axis(0, input.up, input.down || input.brake);
    const slow = input.sprint ? .37 : 1;
    heading += turn * dt * slow * min(1.34, 12.9 / rig.reach);
    reach = clamp(reach + rail * dt * 7.6 * slow, reachMin, reachMax);
    lift = clamp(lift + vertical * dt * 5.2, 0, liftMax);
  }
  heading = wrap(heading);
  const point = hookAt(rig, heading, reach);
  const raising = lift > rig.lift && abs(reach - rig.reach) < .001 && abs(heading - rig.heading) < .001;
  if (load && !raising && !positionFree(rig, load, point, lift, state, traffic, people)) {
    if (task || !(state.time < rig.alertAt)) {
      note(state, 'Hier ist kein Platz. Heb die Last an oder schwenke zurück.');
      rig.alertAt = state.time + 2.5;
    }
    rig.task = null;
    return;
  }
  Object.assign(rig, { heading, reach, lift });
  if (load) Object.assign(load, point, { y: lift });
  if (!arrived) return;
  rig.task = null;
  if (task.kind === 'grab') {
    rig.held = task.id;
    rig.task = { kind: 'raise' };
    note(state, 'Last gesichert. Schwenke zur grünen Fläche und setze den Container ab.');
  } else if (task.kind === 'drop') {
    Object.assign(load, task.target, { y: 0 });
    rig.held = null;
    rig.task = { kind: 'raise' };
    if (task.deliver) {
      load.outbound = !load.outbound;
      state.construction.moved++;
      state.money += 38;
      note(state, 'Fracht angekommen. $38 gutgeschrieben.');
    } else note(state, 'Container abgestellt. Die markierte Lieferfläche bleibt frei.');
  }
}

export function constructionStep(state, input = {}, seconds = 0, traffic = [], people = []) {
  const c = state.construction;
  if (!c) return;
  const collision = state.collision;
  if (collision && c.lastImpact !== collision) {
    c.lastImpact = collision;
    if (collision.kind === 'wall' && collision.speed > 3) {
      damageArea(state, collision.x, collision.z, 1.27, (collision.speed - 2) * 7.4);
    }
  }
  const shift = Math.floor((state.time + (state.clockOffset || 0) * 60) / 168);
  if (!c.works || c.works.shift !== shift) {
    const next = roadWork(shift);
    const free = obj => !obj || obj.visible === false || boxDistance(obj.x, obj.z, next) > 4.6;
    if (free(state) && free(state.parked) && (!state.fleet || state.fleet.every(free)) &&
      traffic.every(free) && people.every(free)) c.works = next;
  }
  if (c.lastDay !== day(state)) {
    c.lastDay = day(state);
    let change = false;
    for (const tree of Object.values(c.trees)) {
      if (c.lastDay < tree.regrow || gap(tree, state) < 6 ||
          state.fleet?.some(v => gap(tree, v) < 4) || (state.parked && gap(tree, state.parked) < 4)) continue;
      delete c.trees[tree.id];
      change = true;
    }
    if (change) refreshLogs(c);
  }
  const rig = activeRig(state);
  if (!rig) return;
  if (!canWork(state) || gap(state, rig) > 4.3) {
    c.operating = null;
    rig.task = null;
    return;
  }
  const duration = clamp(finite(seconds), 0, .2);
  const steps = Math.ceil(duration * 30);
  for (let i = 0; i < steps; i++) operate(state, rig, input, duration / steps, traffic, people);
}
