// Local, reusable meshes. Only the jib, trolley, cable and raised container
// move, regardless of the number of braces on the tower.
import { terrainHeight } from './island.mjs';
import { craneTarget } from './construction.mjs';
import { cityConsequences } from './city-damage-art.mjs';

const steel = 0x596277, dark = 0x28293e, pale = 0xfff0cd, orange = 0xf08326, gold = 0xffbf38;
const teal = 0x247383, sky = 0x88c6d1, scarlet = 0xe65039, green = 0x46ffc4;
const sides = [-1, 1], rad = 180 / Math.PI;
const { cos, sin, hypot, min, max } = Math;

// Build each diagonal as an actual prism so the crane remains readable
// both from the cab and when looking up at the underside from the street.
function beam(g, a, b, width, colour) {
  const x = b[0] - a[0], y = b[1] - a[1], z = b[2] - a[2];
  const len = hypot(x, y, z), horizontal = hypot(x, z), r = width / 2;
  if (!len) return;
  const ux = horizontal ? z / horizontal : 1, uz = horizontal ? -x / horizontal : 0;
  const vx = y * uz / len, vy = (z * ux - x * uz) / len, vz = -y * ux / len;
  function ring(p) {
    return [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([u, v]) => [
      p[0] + (ux * u + vx * v) * r, p[1] + vy * v * r, p[2] + (uz * u + vz * v) * r
    ]);
  }
  const lo = ring(a), hi = ring(b);
  for (let i = 0; i < 4; i++) {
    const next = (i + 1) % 4;
    const c = i % 2 ? colour : ((colour >> 1) & 0x7f7f7f) + ((colour >> 2) & 0x3f3f3f);
    g.quad(lo[i], lo[next], hi[next], hi[i], c);
  }
}

function tower(g, detail) {
  g.box(0, 0, 0, 3.07, .43, 3.07, steel);
  g.box(0, .43, 0, 2.87, .184, 2.87, dark);
  for (const s of sides) for (const t of sides) {
    g.box(s * 1.075, .565, t * 1.075, .244, 19.85, .244, orange);
    g.box(s * 1.075, .49, t * 1.075, .38, .347, .38, gold);
  }
  const segments = detail ? 8 : 5;
  for (let i = 0; i < segments; i++) {
    const y = .733 + 19.38 * i / segments, top = y + 19.38 / segments;
    const dx = i % 2 ? 1.048 : -1.048;
    for (const s of sides) {
      g.box(0, y, s * 1.075, 2.22, .128, .142, gold);
      g.box(s * 1.075, y, 0, .142, .128, 2.22, gold);
      beam(g, [dx, y, s * 1.075], [-dx, top, s * 1.075], .138, gold);
      beam(g, [s * 1.075, y, dx], [s * 1.075, top, -dx], .138, gold);
    }
  }
  if (detail) {
    for (const s of sides) g.box(s * .254, .41, 0, .077, 19.55, .077, steel);
    for (let y = .63; y < 19.8; y += .435) g.box(0, y, 0, .563, .062, .074, pale);
    g.box(0, 1.04, -1.213, 1.19, .756, .214, dark);
    for (const s of sides) g.box(s * .283, 1.316, -1.335, .207, .198, .056, s === 1 ? green : scarlet);
    g.box(0, 1.787, -1.218, 1.339, .111, .348, orange);
  }
  g.box(0, 19.775, 0, 3.104, .332, 3.104, steel);
  g.box(0, 20.096, 0, 2.423, .253, 2.423, dark);
}

function boom(g, detail) {
  // Local origin on the swing ring. The operator's cab is on the left
  // and the positive Z end is the working end of the jib.
  g.box(0, -.128, 0, 3.217, .357, 3.355, gold);
  for (const side of sides) g.box(side * .706, .046, 8.727, .155, .164, 33.6, orange);
  g.box(0, 1.179, 8.727, .227, .227, 33.6, gold);
  const segments = detail ? 16 : 9, stride = 33.6 / segments;
  for (let i = 0; i < segments; i++) {
    const z = -8.07 + stride * i;
    g.box(0, .063, z, 1.537, .149, .116, orange);
    for (const s of sides) {
      beam(g, [s * .691, .143, z], [0, 1.244, z + stride * .5], .094, gold);
      beam(g, [0, 1.244, z + stride * .5], [s * .691, .143, z + stride], .094, gold);
    }
  }
  for (const s of sides) {
    beam(g, [s * .775, .023, -1], [0, 4.651, 0], .206, orange);
    beam(g, [s * .775, .023, 1], [0, 4.651, 0], .206, gold);
    beam(g, [0, 4.523, 0], [s * .692, .194, 21.864], .055, steel);
    beam(g, [0, 4.523, 0], [s * .692, .194, -7.228], .06, dark);
  }
  g.box(0, 4.6, 0, .263, .363, .263, scarlet);
  for (let j = 0; j < 4; j++) g.box(0, -1.691, -7.468 + j * .81, 2.398, 1.774, .773, j % 2 ? steel : dark);
  g.box(0, -.032, -6.24, 2.508, .148, 3.69, gold);
  g.box(-1.18, -2.17, 2.37, 1.82, 2.234, 2.827, orange);
  g.box(-1.18, -1.63, 2.395, 1.879, 1.332, 2.859, teal);
  g.box(-1.18, -1.604, 3.827, 1.716, 1.155, .039, sky);
  g.box(-1.18, -.266, 2.397, 2.036, .206, 3.109, gold);
  g.box(-1.18, -2.251, 2.397, 1.982, .149, 2.981, dark);
  for (const s of sides) for (let j = 0; j < 3; j++) {
    g.box(-1.18 + .938 * s, -1.599, 1.477 + .913 * j, .031, 1.175, .787, sky);
  }
  if (detail) {
    g.box(-1.18, -1.604, 3.857, .102, 1.325, .074, dark);
    for (let i = 0; i < 5; i++) g.box(-2.151, -2.048, 1.283 + .463 * i, .108, .267, .231, dark);
    for (let i = 0; i < 8; i++) g.box(0, .247, 24.534 + .119 * i, 1.5, .223, .122, i % 2 ? dark : gold);
  }
}

function trolley(g) {
  g.box(0, -.324, 0, 1.941, .363, 1.175, dark);
  g.box(0, -.232, 0, 2.154, .212, .796, gold);
  for (const s of sides) g.box(s * .529, -.528, 0, .252, .333, .591, steel);
}

function cable(g) {
  for (const s of sides) g.box(s * .524, 0, 0, .062, 1, .06, dark);
}

function hook(g, held) {
  const c = held ? green : gold;
  g.box(0, .087, 0, 1.318, .358, .558, dark);
  g.box(0, .132, 0, 1.352, .169, .603, c);
  g.box(0, -.185, 0, .166, .342, .231, steel);
  g.box(.088, -.307, 0, .359, .148, .223, c);
  g.box(.246, -.273, 0, .081, .201, .179, c);
  if (!held) return;
  for (const s of sides) for (const t of sides) {
    beam(g, [s * .49, .189, .053 * t], [s * 3.036, -.281, t * 1.062], .057, dark);
    g.box(s * 3.036, -.325, t * 1.062, .224, .175, .192, gold);
  }
}

function container(g, p, detail) {
  const colour = [0x237f84, 0xb35245, 0x4768a0][p.index];
  g.box(0, 0, 0, p.w, p.h, p.d, colour, .82);
  for (const side of sides) {
    for (const y of [.027, 2.469]) g.box(0, y, 1.344 * side, 7.067, .102, .109, dark);
    for (const x of [-3.443, 3.443]) g.box(x, 0, side * 1.32, .144, p.h, .153, steel);
    if (!detail) continue;
    for (let j = -6; j <= 6; j++) {
      g.box(j * .496, .156, 1.313 * side, .113, 2.282, .076, colour, .649);
      if (side > 0) g.box(j * .496, 2.607, 0, .113, .039, 2.281, steel);
    }
    for (const t of sides) {
      g.box(3.531 * side, .086, .624 * t, .061, 2.413, 1.197, colour, .876);
      g.box(3.609 * side, .114, .329 * t, .082, 2.341, .092, steel);
      g.box(3.64 * side, 1.01, .424 * t, .083, .121, .543, pale);
    }
    g.box(-2.171, 1.448, 1.374 * side, 1.475, .604, .061, pale);
    for (let j = 0; j <= p.index; j++) g.box(-2.545 + j * .384, 1.577, 1.414 * side, .206, .36, .041, dark);
  }
}

function apron(g, rig) {
  const quay = rig.id === 'quay';
  const slab = quay ? 0x787e83 : 0x9b7e68;
  // Painted bays stay on the ground when a load leaves. Group the tyre
  // tracks, dark expansion joints and hazard markings into one mesh.
  for (const p of rig.loads) for (const end of [p.home, p.bay]) {
    const x = end.x - rig.x, z = end.z - rig.z;
    const source = end === p.home;
    g.floor(x, .004, z, 8.47, 3.567, slab);
    for (const side of sides) {
      g.floor(x + side * 4.103, .019, z, .082, 3.46, dark);
      g.floor(x, .019, z + side * 1.667, 8.218, .081, dark);
      g.floor(x, .022, z + side * 1.526, 7.916, .126, source ? gold : pale);
      for (let j = 0; j < 4; j++) {
        const a = x + side * 3.828, b = z - 1.373 + .703 * j;
        g.quad([a - .204, .025, b], [a + .204, .025, b + .252],
          [a + .204, .025, b + .485], [a - .204, .025, b + .236], source ? gold : pale);
      }
    }
    for (let j = 0; j <= p.index; j++) g.floor(x - .415 * p.index + j * .83, .025, z, .369, 1.563, pale);
  }
  const cenX = (rig.cx + .5) * 60 - rig.x, cenZ = (rig.cz + .5) * 60 - rig.z;
  for (const s of sides) {
    for (let i = 0; i < 10; i++) {
      const z = cenZ - 19.61 + 4.325 * i;
      g.floor(cenX + s * 20.165, .007, z, .135, 2.214, pale);
      for (const side of sides) {
        const x = cenX + s * (18.12 + side * .886);
        g.floor(x, .006, z, .233, 4.23, quay ? 0x77747f : 0xa88060);
      }
    }
  }
  for (let i = 0; i < 24; i++) {
    const a = i * Math.PI / 12, b = a + Math.PI / 12;
    const ring = (angle, r) => [cos(angle) * r, .019, sin(angle) * r];
    g.quad(ring(a, 3.23), ring(a, 3.696), ring(b, 3.696), ring(b, 3.23), i % 2 ? dark : gold);
  }
}

function guideLine(g) {
  for (let i = 1; i < 12; i++) {
    g.floor(0, 0, i / 12, .158, .044, green);
  }
}

function outline(g, w, d, c) {
  for (const s of sides) {
    g.floor(0, -.006, s * d / 2, w, .422, dark);
    g.floor(s * w / 2, -.006, 0, .422, d, dark);
    g.floor(0, 0, s * d / 2, w, .269, c);
    g.floor(s * w / 2, 0, 0, .269, d, c);
    for (const t of sides) {
      g.floor(s * (w / 2 - .366), .016, t * (d / 2 - .112), .771, .286, pale);
      g.floor(s * (w / 2 - .074), .016, t * (d / 2 - .376), .228, .729, pale);
    }
  }
  g.floor(0, .019, 0, .197, .877, c);
  g.floor(0, .019, 0, .886, .193, c);
}

function warning(g) {
  g.box(0, .093, 0, .32, .37, .32, gold);
  g.box(0, .496, 0, .16, .126, .16, pale);
  for (const s of sides) beam(g, [0, -.078, 0], [.266 * s, .096, 0], .08, pale);
}

// Each work zone occupies a single lane. Paving and paint follow progress.
function workZone(g, phase) {
  g.floor(0, .009, 0, 2.844, 9.609, phase > 1 ? 0x383949 : 0x675452);
  if (phase <= 1) {
    for (let j = 0; j < 20; j++) g.box(sin(j * 17) * .979, .011, -3.84 + .394 * j, .377 + .166 * (j % 3), .125, .51,
      j % 2 ? 0x975e43 : 0x856652);
  }
  if (phase === 3) {
    g.floor(-1.146, .022, 0, .142, 8.991, pale);
    for (const s of sides) g.floor(1.206, .019, s * 2.621, .122, 2.983, gold);
    return;
  }
  for (const sign of sides) {
    const z = sign * 4.611;
    for (const side of sides) {
      g.box(side * 1.106, .025, z, .142, .919, .135, steel);
      g.box(side * 1.106, .013, z, .468, .115, .396, dark);
      g.box(side * 1.106, .945, z, .168, .177, .155, gold);
      for (let j = -1; j <= 1; j++) {
        const x = 1.213 * side, f = j * 2.873;
        g.box(x, .024, f, .318, .092, .323, dark);
        g.box(x, .116, f, .234, .185, .233, orange);
        g.box(x, .301, f, .179, .133, .183, pale);
        g.box(x, .431, f, .116, .153, .106, orange);
      }
    }
    for (let i = 0; i < 9; i++) g.box(-1.171 + i * .292, .502, z, .298, .304, .179, i % 2 ? pale : scarlet);
  }
}

function brokenTree(g, p) {
  const r = p.w * .42;
  g.box(0, 0, 0, r * 2, p.h * .677, r * 2, 0x855240, .72);
  g.box(0, -.01, 0, r * 1.61, .126, r * 1.63, 0xffc188);
  for (const side of sides) {
    beam(g, [0, p.h * .317, 0], [side * .982, p.h * .634, .163], .151, 0x664238);
    g.box(side * .573, p.h * .574, -.123, 1.234, max(.883, p.h * .168), .801,
      side > 0 ? 0x2e7753 : 0x36855c, .816);
  }
  g.box(0, p.h * .687, -.132, 1.523, p.h * .216, .84, 0x589656);
  for (let i = -1; i <= 1; i++) g.box(i * .317, p.h * .645, -.51, .496, p.h * .149, .425, 0x60a96a);
}

function stump(g, p) {
  g.box(0, 0, 0, p.w * .91, .198, p.w * .94, 0x825239);
  g.floor(0, .202, 0, p.w * .746, p.w * .73, 0xe7b373);
  g.floor(0, .213, 0, p.w * .338, p.w * .314, 0xbf8154);
  for (let i = -2; i <= 2; i++) {
    g.box(.849 * sin(i * 3.9), .024, .647 * cos(i * 4), .144, .058, .089, 0xdeb76e);
  }
}

function damagedWall(g, stage) {
  const line = (x1, y1, x2, y2, width) => beam(g, [x1, y1, .184], [x2, y2, .184], width, dark);
  line(-.395, .273, .028, .833, .078);
  line(.028, .833, -.102, 1.199, .065);
  line(-.102, 1.199, .287, 1.686, .053);
  if (stage >= 2) {
    line(.028, .833, .725, 1.021, .068);
    line(.725, 1.021, .858, .603, .052);
    line(-.102, 1.199, -.743, 1.489, .037);
    for (let j = 0; j < 7; j++) g.box((j - 3) * .291, .076, .134 + .244 * absSin(j),
      .182 + .036 * (j % 3), .14 + .092 * absSin(j + 2), .263, j % 2 ? 0xb77c60 : 0x756973);
  }
  if (stage >= 3) {
    g.box(0, .373, .107, 1.61, .688, .128, 0x594859);
    for (let i = 0; i < 4; i++) g.box(-.634 + i * .425, .441, .196, .374, .229, .105, 0xa5604a);
    for (let i = 0; i < 3; i++) g.box(-.416 + i * .428, .702, .202, .374, .227, .105, 0x915341);
    line(.287, 1.686, -.031, 2.338, .067);
  }
  if (stage === 4) {
    for (const s of sides) beam(g, [s * -.977, .329, .335], [s * .962, 1.641, .335], .184, 0x975839);
    g.box(-.979, 1.259, .187, .469, .571, .164, gold);
    g.box(-.979, 1.453, .288, .073, .234, .074, dark);
    g.box(-.979, 1.35, .288, .069, .065, .081, dark);
  }
}
const absSin = i => Math.abs(sin(i * 1.829));

export function createConstruction(pc, app, outdoors, material, Geometry) {
  const active = new Map();
  let frame = 0;
  function item(id, key, build, x, y, z, heading = 0, tilt = 0) {
    let old = active.get(id);
    if (old?.key !== key) {
      old?.entity.destroy();
      const g = new Geometry();
      build(g);
      old = { key, entity: g.render(pc, app, outdoors, 'Works ' + id, material) };
      active.set(id, old);
    }
    old.frame = frame;
    const entity = old.entity;
    entity.setLocalPosition(x, y, z);
    entity.setLocalEulerAngles(tilt * rad, heading * rad, 0);
    return entity;
  }
  function renderRig(state, rig, d, target) {
    const { id, x, z, reach, heading, lift, held } = rig;
    const y = terrainHeight(x, z) + .116;
    const detailed = d < 72;
    item(id + ':apron', 1, g => apron(g, rig), x, y, z);
    if(rig.damage) {
      const stage=Math.ceil(rig.damage/25);
      item(id+':scar',stage,g=>{
        for(let n=0;n<stage;n++){
          g.box(0,.56+n*.54,0,2.83,.28,2.83,n%2?dark:steel);
          g.box(.16,.67+n*.54,0,2.84,.09,2.84,scarlet);
        }
      },x,y,z);
    }
    if((rig.damage>=100 || rig.repairing) && !held) {
      // A failed hoist locks the load in place. Retract the ruined mast
      // inside the original footprint and keep the yard navigable.
      const age=min(1,max(0,(state.time-(rig.brokenAt??-2))/1.1));
      const factor=1-age*age*.86;
      item(id+':broken',1,g=>tower(g,false),x,y,z).setLocalScale(1,factor,1);
      item(id+':folded',1,g=>boom(g,false),x,y+20.35*factor,z,heading,.05*age).setLocalScale(1,1,factor);
      item(id+':alert',1,warning,x,y+4.8+.18*sin(state.time*4),z,state.time*2);
      for(const p of rig.loads)item(p.id,detailed,g=>container(g,p,detailed),p.x,y+p.y,p.z);
      return;
    }
    item(id + ':mast', detailed, g => tower(g, detailed), x, y, z);
    item(id + ':boom', detailed, g => boom(g, detailed), x, y + 20.35, z, heading);
    const hx = x + sin(heading) * reach, hz = z + cos(heading) * reach;
    const hookY = lift + 2.911;
    item(id + ':trolley', 1, trolley, hx, y + 20.35, hz, heading);
    item(id + ':cable', 1, cable, hx, y + hookY + .391, hz).setLocalScale(1, 19.61 - hookY, 1);
    item(id + ':hook', !!held, g => hook(g, !!held), hx, y + hookY, hz);
    for (const p of rig.loads) {
      item(p.id, detailed, g => container(g, p, detailed), p.x, y + p.y, p.z);
    }
    if (target && state.construction.operating === id) {
      const active = !!held;
      item('crane:land', active, g => outline(g, 7.63, 3.11, active ? green : gold), target.goalX, y + .055, target.goalZ);
      item('crane:cross', 1, g => outline(g, 1.656, 1.056, gold), hx, y + .097, hz);
      const dx = target.goalX - hx, dz = target.goalZ - hz;
      if (active && hypot(dx, dz) > 2.1) {
        const line = item('crane:route', 1, guideLine, hx, y + .049, hz, Math.atan2(dx, dz));
        line.setLocalScale(1, 1, hypot(dx, dz));
      }
      const arrow = item('crane:arrow', 1, warning, target.goalX, y + 3.26 + sin(state.time * 5) * .21, target.goalZ, state.time * 2.3);
      arrow.setLocalScale(1.87, 1.87, 1.87);
    }
  }
  function update(state) {
    frame++;
    const c = state.construction;
    if (!state.interior && c) {
      cityConsequences(state,item);
      const range = p => hypot(p.x - state.x, p.z - state.z);
      const target = craneTarget(state);
      for (const rig of c.rigs) {
        const d = range(rig);
        if (d < 144) renderRig(state, rig, d, target);
      }
      const w = c.works;
      if (w && range(w) < 87) {
        const y = terrainHeight(w.x, w.z) + .107;
        item('road', w.phase, g => workZone(g, w.phase), w.x, y, w.z, w.horizontal ? Math.PI / 2 : 0);
        const station = w.stations[w.phase];
        if (station) item('road:marker', 1, warning, station.x, y + 2.12 + .113 * sin(state.time * 6), station.z, state.time * 1.7);
      }
      for (const p of Object.values(c.walls)) {
        if (range(p) > 69||state.siteDamage?.closed[p.id]) continue;
        const stage = p.damage > 81 ? 4 : p.damage > 53 ? 3 : p.damage > 24 ? 2 : 1;
        item(p.id, stage, g => damagedWall(g, stage), p.x, terrainHeight(p.x, p.z) + .082, p.z, p.heading);
      }
      for (const p of Object.values(c.trees)) {
        if (range(p) > 87) continue;
        const y = terrainHeight(p.x, p.z) + .079;
        if (!p.fallen) {
          item(p.id + ':bark', 1, g => {
            for (const s of sides) g.box(s * .057, .38 + s * .11, -p.w * .448, .191, .214, .077, 0xe4ab70);
          }, p.x, y, p.z, p.heading);
          continue;
        }
        item(p.id + ':stump', 1, g => stump(g, p), p.x, y, p.z);
        if (!p.cleared) {
          const t = max(0, min(1, (state.time - p.droppedAt) / .84));
          const distance = p.h * .768;
          const endY = terrainHeight(p.x + sin(p.heading) * distance, p.z + cos(p.heading) * distance);
          const pitch = Math.atan2(distance, endY - y + .227);
          const ease = t < .85 ? (t / .85) ** 2 : 1 - .039 * sin((t - .85) * Math.PI / .15);
          item(p.id + ':log', 1, g => brokenTree(g, p), p.x, y + p.w * .471, p.z, p.heading, pitch * ease);
        }
      }
    }
    for (const [id, entry] of active) if (entry.frame !== frame) {
      entry.entity.destroy();
      active.delete(id);
    }
  }
  function destroy() {
    for (const entry of active.values()) entry.entity.destroy();
    active.clear();
  }
  return { update, destroy };
}
