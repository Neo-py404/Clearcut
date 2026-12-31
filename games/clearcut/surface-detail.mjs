// All details are opaque vertex colours in the existing street mesh. No
// decals, texture downloads or updates as the player moves.
import { BLOCK, gardenWalk, greenLink, publicSpaceFor, propsFor } from './map.mjs';
import { terrainHeight } from './island.mjs';

function tint(c, scale) {
  return Math.min(255, (.5 + (c >> 16) * scale) | 0) << 16 |
    Math.min(255, (.5 + (c >> 8 & 255) * scale) | 0) << 8 |
    Math.min(255, (.5 + (c & 255) * scale) | 0);
}

function noise(x, z, salt) {
  let s = Math.imul(x + 41, 1597334677) ^ Math.imul(z + 37, 3812015801) ^ Math.imul(salt, 251927);
  return () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296;
}

// A narrowing, forked joint. Every section shares the previous endpoints,
// including irregular changes of direction. No stacked transparent strokes.
function fracture(g, at, u, v, length, depth, asphalt, near, rand) {
  const dark = tint(asphalt, .67), grey = tint(asphalt, .80);
  let l = at(u, .009, v), r = l;
  let bx, bz;
  const direction = Math.sign(depth);
  for (let i = 1; i <= 6; i++) {
    const x = u + i * length / 6;
    const z = v + depth * (i / 6 + (rand() - .5) * .45);
    const w = i === 6 ? 0 : .016 + rand() * .025;
    const a = at(x - w, .009, z + w * direction), b = at(x + w, .009, z - w * direction);
    g.quad(l, r, b, a, i === 1 || i === 6 ? grey : dark);
    if (i === 3) { bx = x; bz = z; }
    l = a; r = b;
  }
  if (!near) return;
  const joint = (x, z) => at(bx + x, .0105, bz + depth * z);
  const a = joint(-.27, .125), b = joint(-.21, .125);
  const c = joint(-.18, .273), d = joint(-.11, .274);
  g.quad(joint(-.06, 0), joint(.04, 0), b, a, dark);
  g.quad(a, b, d, c, dark, grey);
  const end = joint(-.64, .458);
  g.quad(c, d, end, end, grey);
}

function repair(g, at, u, v, asphalt, rand, detail) {
  const shade = tint(asphalt, .73), patch = tint(asphalt, .91);
  const length = 1.42 + rand() * 1.24, width = .68 + rand() * .35;
  const p = (x, z) => at(u + x * length, .0055, v + z * width);
  g.quad(p(-1, -.75), p(-.75, -1), p(.92, -1), p(1, .8), shade);
  g.quad(p(-1, -.75), p(1, .8), p(.83, 1), p(-1, 1), shade);
  const q = (x, z) => at(u + x * length, .007, v + z * width);
  g.quad(q(-.93, -.67), q(-.73, -.9), q(.87, -.9), q(.94, .7), patch);
  g.quad(q(-.93, -.67), q(.94, .7), q(.77, .9), q(-.92, .9), patch);
  if (detail) for (let i = 0; i < 2; i++) {
    const x = i * .74 + rand() * .49 - .64;
    const s = i ? 1 : -1;
    g.quad(q(x, -.64*s), q(x + .043, -.62*s), q(x + .103, -1.18*s), q(x + .067, -1.24*s), shade);
  }
}

// at(u, height, v) spans one side of one street. East and west cities
// have different ownership of the road itself and different pavement heights.
function laneWear(g, at, rand, lane, asphalt, stone, pavementY, detail, cracked) {
  const length = 2.4 + rand() * 2.7;
  const mid = Math.min(2.73, lane * .53);
  const shift = rand();
  if (cracked) {
    const across = rand() > .5 ? 1 : -1;
    fracture(g, at, 16 + shift * 21, mid - across, length, 1.94 * across, asphalt, detail, rand);
  } else repair(g, at, 21 + shift * 21, mid, asphalt, rand, detail);
  if (!detail) return;
  const dark = tint(asphalt, .82), light = tint(asphalt, 1.18);
  const shade = tint(stone, .85), chalk = tint(stone, 1.095);
  const strip = (u, y, v, w, d, c) =>
    g.quad(at(u, y, v), at(u + w, y, v), at(u + w, y, v + d), at(u, y, v + d), c);
  for (let i = 0; i < 6; i++) {
    const u = 11 + i * 6.4 + rand() * 3.85;
    const w = .28 + rand() * 1.49;
    strip(u, .008, .5 + rand() * (lane - 1.33), w, .07 + rand() * .17, i % 3 ? dark : light);
    if (pavementY && i % 2 === 0) {
      strip(u + .26, pavementY, lane + .56 + rand() * .67, w * .39, .16, i % 4 ? shade : chalk);
    }
  }
}

// Small, crossed blade fans stay visible from both directions of approach.
// Individual blades bend out from the same root, with a lighter sunlit tip.
export function tuft(g, x, y, z, size, angle, lime) {
  const a = Math.cos(angle), b = Math.sin(angle);
  const h = size, w = size * .39;
  const leaf = (u, v, dx, dz, top, tip) => {
    const l = x - u * w * .5, r = z - v * w * .5;
    const tx = x + dx * w, tz = z + dz * w;
    g.quad([l, y, r], [l + u * w, y, r + v * w],
      [tx + u * w * .16, y + h * top, tz + v * w * .16],
      [tx, y + h * top, tz], 0x345844, tip);
  };
  const shade = lime ? 0x64864d : 0x507b4b;
  if (y < .13) g.quad([x - h, y + .008, z], [x - .24 * h, y + .008, z - h * .51],
    [x + 1.34 * h, y + .008, z - .28 * h], [x + w, y + .008, z + w], shade);
  leaf(a, b, -1.5 * a, -1.5 * b, .67, lime ? 0xc1c762 : 0x83ac59);
  leaf(-b, a, .8 * b, -.8 * a, 1, lime ? 0xa5bf60 : 0x86b267);
  leaf(a, b, 1.14 * a, 1.14 * b, .82, lime ? 0xd1d16e : 0x9abc68);
}

// Projecting quoins at the entrance-side corner. These remain legible on
// the lightweight tier without needing to draw an entire wall of bricks.
function brickwork(g, b, paint) {
  const { x, z, w, d } = b;
  const left = x - w * .5, front = z - d * .5;
  const rise = b.kind === 'warehouse' ? .40 : .30;
  for (let row = 0; row < 6; row++) {
    const y = .16 + row * rise, top = y + rise - .028;
    const span = row % 2 ? .22 : .35;
    const a = left - .021, c = front - .021;
    const tone = row % 2 ? .91 : .71;
    g.quad([a,y,c], [left+span,y,c], [left+span,top,c], [a,top,c], tint(paint,tone * .78));
    g.quad([a,y,c], [a,y,front+span], [a,top,front+span], [a,top,c], tint(paint,tone * .91));
  }
}

function lawns(g, roads, houses, budget, detail) {
  const { x, z, edge, district } = roads;
  const cx = x / BLOCK, cz = z / BLOCK;
  const plan = publicSpaceFor(cx, cz);
  const meadow = district === 'park';
  const grove = plan && (plan.kind === 'grove' || plan.kind === 'garden');
  // A repeatable candidate sequence keeps the nearest clusters in both LODs.
  const scatter = (mx, mz, w, d, n, accept, seed, y) => {
    const rand = noise(cx, cz, seed);
    const total = Math.min(Math.floor(budget / 4), detail ? n : Math.ceil(n / 3));
    for (let i = 0; i < total; i++) {
      const u = mx + (rand() - .5) * w;
      const v = mz + (rand() - .5) * d;
      const size = .215 + rand() * .295, angle = rand() * 6;
      if (!accept(u, v)) continue;
      tuft(g, u, edge ? y + terrainHeight(u, v) : y, v, size, angle, i % 3);
      budget -= 4;
    }
  };
  if (meadow) {
    const planted = (u, v) => {
      if (u < 126 || u > 294 || v < 366 || v > 414) return false;
      if (u < 171 && Math.abs(v - 390) < 13) return false;
      if (Math.abs(u - 205) < 14 && Math.abs(v - 392) < 15) return false;
      if (Math.abs(u - 270) < 14.5 && Math.abs(v - 401) < 9.5) return false;
      if (Math.abs(u - 270) < 2.4 && v < 393 || Math.abs(v - 389) < 2.4 && u > 250 && u < 290) return false;
      if (Math.abs(u - 231) < 2.1 && Math.abs(v - 389) < 1.75) return false;
      return Math.abs(v - gardenWalk(u, v > 390 ? 1 : -1)) > 2;
    };
    // The paths are mown. Taller clumps hug the outside of each bend and
    // leave sight lines to the kiosk and playground clear.
    const rand = noise(cx, cz, 773);
    for (let i = 0; i < (detail ? 43 : 12) && budget >= 4; i++) {
      const u = x + 1 + (i * 23.79 + 2.8 * rand()) % 58;
      const side = i % 2 ? 1 : -1;
      const v = gardenWalk(u, side) + (i % 4 < 2 ? side : -side) * (2.08 + rand() * 1.09);
      if (!planted(u,v)) continue;
      tuft(g, u, .096, v, .31 + .21 * rand(), rand() * 6, i % 3);
      budget -= 4;
    }
    scatter(x + 30, z + 30, 57, 46, 102, planted, 91, .096);
  } else if (grove) {
    const cross = plan.crossZ ?? plan.z;
    scatter(plan.x, plan.z, plan.w - 1.6, plan.d - 1.6, 45,
      (u,v) => Math.abs(u - plan.x) > 3.28 && Math.abs(v - cross) > 2.94, 27, .096);
  } else if (edge) {
    const margin = 10;
    scatter(x + 30, z + 30, BLOCK - margin * 2, BLOCK - margin * 2, 30,
      (u,v) => u > -268 && !houses.some(b => Math.abs(b.x - u) < b.w * .5 + 1 && Math.abs(b.z - v) < b.d * .5 + 2),
      76, .078);
  }
  for (const horizontal of [false,true]) if (greenLink(cx, cz, horizontal)) {
    for (const sign of [-1,1]) {
      const u = x + (horizontal ? 30 : sign * 5.9);
      const v = z + (horizontal ? sign * 5.9 : 30);
      scatter(u, v, horizontal ? 42 : 3.2, horizontal ? 3.2 : 42,
        9, () => true, (horizontal ? 43 : 12) + sign, .094);
    }
  }
}

export function addSurfaceDetail(g, roads, houses, detail, state, buildingPaint) {
  if (!roads) return;
  const {x, z, asphalt, stone, west, south, edge, park, district} = roads;
  if (district === 'airfield' || district === 'base' || district === 'beach') return;
  const start = g.indices.length;
  // Shadow baking subdivides large ground planes. All additions here are
  // tiny quads, already shielded by the block's normal geometry budget.
  const headroom = (detail ? 3600 : 1600) - (start + g.lights.indices.length) / 6;
  const garden = district === 'park';
  const target = detail ? (garden ? 442 : park ? 136 : 112) : garden ? 118 : 45;
  const cap = g.rayStep ? target : Math.min(headroom, target);
  const left = () => cap - (g.indices.length - start) / 6;
  const paved = !park && x >= -240 && z > -360 && z < 360;
  for (const horizontal of [false,true]) {
    const lane = horizontal ? south : west;
    if (!lane || edge && !horizontal && (x === 420 && z === 60 || x === 300 && z === 420)) continue;
    const odd = ((x / BLOCK * 7 + z / BLOCK * 17 + Number(horizontal)) & 1) !== 0;
    for (const sign of [-1,1]) {
      if (left() < 6) break;
      const at = horizontal ? (u,y,v) => [x + u, y, z + v * sign] : (u,y,v) => [x + v * sign, y, z + u];
      laneWear(g, at, noise(x, z, (horizontal ? 15 : 23) + sign), lane, asphalt, stone,
        paved ? .086 : 0, detail && left() >= 18, odd === (sign > 0));
    }
  }
  if (detail) for (const b of houses) {
    if (b.tower || b.civic || b.h > 25 || b.kind === 'shopping' || b.kind === 'office' ||
        b.kind === 'hangar' || state?.siteDamage?.closed?.[b.id]) continue;
    if (left() < 12) break;
    if (b.landmark || b.palette % 2) brickwork(g, b, buildingPaint(b));
  }
  if (left() >= 4) lawns(g, roads, houses, left(), detail);
}

export function addLichtDetail(g, cell, colors, detail, edgeFrame) {
  const {cx, cz} = cell;
  const x = cx * BLOCK, z = cz * BLOCK;
  const used = (g.indices.length + (g.lights?.indices.length ?? 0)) / 6;
  let headroom = (detail ? 3000 : 1250) - used;
  for (let side = 0; side < 4; side++) {
    if (headroom < 6) break;
    const edge = edgeFrame(g, x, z, side);
    if (edge.surface(30, 3) !== 'street') continue;
    const n = g.indices.length;
    laneWear(g, edge.at, noise(x, z, 27 + side), 6, colors[0], colors[1], .012, detail && headroom >= 18,
      (cx + cz + (side >> 1) & 1) === 0);
    headroom -= (g.indices.length - n) / 6;
  }
  if (!cell.park || headroom < 4) return;
  const rand = noise(x, z, 85);
  for (let i = 0; i < (detail ? 22 : 9) && headroom >= 4; i++) {
    const mx = x + 30 + (i % 2 ? 11.5 : -11.5), mz = z + 30 + (i % 4 < 2 ? 12.2 : -12.2);
    const u = mx + (rand() - .5) * 12.7, v = mz + (rand() - .5) * 10.5;
    if (cell.props.some(p => Math.abs(p.x-u)<p.w/2+.15 && Math.abs(p.z-v)<p.d/2+.15)) continue;
    tuft(g, u, .033, v, .22 + rand() * .2, rand() * 6, i % 3);
    headroom -= 4;
  }
}

// Only streamed exteriors use these tags. Their opaque material takes RGB
// vertex paint as before and the unused fourth byte selects one texture
// channel. Stamp only the newly emitted faces, never rescan the whole block.
export const SURFACE = {asphalt: 16, turf: 80, paving: 144, bond: 208, line: 232, tree: 242, glass: 248};

export function tagSurface(g, start, channel, vertices = Infinity) {
  const data = g.colors;
  if (!data) return;
  const end = Math.min(data.length, start + 4 * vertices);
  for (let i = start + 3; i < end; i += 4) data[i] = channel;
}

const SIZE = 128;
const byte = n => Math.max(0, Math.min(255, Math.round(n)));

// A tiny, seamless, linear-data tile. Correlated broad stains and narrow
// chips survive changes in scale. Texture mipmaps filter distant detail.
export function surfacePixels() {
  const rand = noise(453, 49, 39);
  const field = new Float32Array(SIZE * SIZE);
  for (let i = 0; i < field.length; i++) field[i] = rand() - .5;
  const value = (x,z) => field[(x & 127) + ((z & 127) << 7)];
  const octave = (x,z,step) => {
    const u = x - x % step, v = z - z % step;
    const s = (x - u) / step, t = (z - v) / step;
    return ((1-s) * value(u,v) + s * value(u+step,v)) * (1-t) +
      ((1-s) * value(u,v+step) + s * value(u+step,v+step)) * t;
  };
  const pixels = new Uint8Array(SIZE * SIZE * 4);
  let i = 0;
  for (let z = 0; z < SIZE; z++) for (let x = 0; x < SIZE; x++) {
    const chip = value(x,z), base = octave(x,z,16), grain = octave(x,z,4);
    const aggregate = chip > .432 && grain > -.06 ? 42 : chip < -.472 ? -34 : 0;
    pixels[i++] = byte(128 + base * 59 + grain * 48 + chip * 18 + aggregate);
    // Overlapping clumps of two scales, with warmer and cooler facets.
    const moss = Math.round((base + grain * .73 + chip * .19) * 5) * 16;
    pixels[i++] = byte(128 + moss + (chip < -.44 ? 29 : 0));
    const joint = (x % 16 === 0 || z % 16 === 0) ? -35 :
      (x % 16 === 1 || z % 16 === 1) ? 17 : 0;
    const tile = value(x >> 4,z >> 4);
    pixels[i++] = byte(130 + joint + tile * 32 + grain * 15 + chip * 8 + aggregate * .48);
    const u = x + ((z >> 3) % 2) * 8;
    const brick = value((u >> 4) % 8, z >> 3);
    const seam = z % 8 === 0 || u % 16 === 0;
    pixels[i++] = byte(seam ? 84 + base * 18 : 140 + (brick + .07) * 38 + chip * 6 +
      (z % 8 === 1 ? 13 : 0));
  }
  return pixels;
}

const surfaceShader = `
uniform sampler2D uSurfaceTile;
uniform vec2 uSurfaceMix;
uniform vec4 uStreetDay;
uniform vec4 uStreetLights[2];
uniform vec4 uHeadlamps;
uniform vec4 uChaseBody;

// Project the road-facing light of a lamp into a broad pool. Rain adds a
// narrower, broken streak in the direction of the viewer on the same plane.
float westLamp(vec2 pos, vec2 eye, vec2 bulb, float broken) {
  vec2 d = bulb - pos;
  float pool = max(.0, 1. - dot(d,d) * .019);
  float along = -dot(d,eye);
  float crossRoad = abs(d.x*eye.y - d.y*eye.x);
  float streak = max(.0,1. - abs(along-4.)*.11) * max(.0,1.-crossRoad*.78);
  return .25 * pool * pool + streak * streak * broken;
}

void getEmission() {
  getPaint();
  float tag = vVertexColor.a;
  float chips = .5;
  if (tag < .88 && uSurfaceMix.x > .0) {
    bool wall = tag > .72;
    vec2 uv = wall ? vec2((vPositionW.x + vPositionW.z) / 5.44, vPositionW.y / 4.32)
                   : vPositionW.xz / 12.8;
    vec4 tile = texture2D(uSurfaceTile, uv);
    chips = tile.r;
    float grit = wall ? tile.a : tag > .44 ? tile.b : tag > .20 ? tile.g : tile.r;
    float contrast = tag < .20 ? 1.38 : .98;
    dEmission *= 1.0 + (grit - .50) * contrast * uSurfaceMix.x;
    if (tag < .20)
      dEmission *= mix(vec3(1.0), vec3(.81,.89,1.02), uSurfaceMix.y * uSurfaceMix.x);
  }
  if (uStreetDay.x > .0) {
    // The original meshes are flat painted quads. Derive their normals
    // directly without storing or rebuilding vertex normals for every block.
    vec3 facet = cross(dFdx(vPositionW), dFdy(vPositionW));
    facet *= inversesqrt(max(1.e-16, dot(facet,facet)));
    float day = uStreetDay.y, sunset = uStreetDay.z, night = uStreetDay.w;
    float rain = uSurfaceMix.y;
    vec3 eye = normalize(view_position - vPositionW);
    float edge = 1.0 - clamp(dot(facet,eye),.0,1.);
    vec3 sun = vec3(.534,.717,-.448);
    float facing = max(.0,dot(facet,sun));
    vec3 lit = dEmission * mix(vec3(.74,.81,.98),vec3(1.22,1.09,.96),facing);
    lit += dEmission * vec3(.55,.16,.03) * sunset * facing;
    if (tag > .89 && tag < .94) {
      // Attenuate the long edges of road stripes as their projected
      // width approaches a pixel, leaving coarse voxel silhouettes sharp.
      vec2 local = abs(mod(vPositionW.xz+30.,60.)-30.);
      float dist = min(local.x,local.y);
      float pixel = max(.002,fwidth(dist));
      float coverage = clamp((.09-dist)/pixel+.5,.0,1.) * min(1.,.18/pixel);
      lit = mix(vec3(.037,.044,.074),dEmission,coverage);
    } else if (tag > .96 && tag < .99) {
      // A stepped sky gradient on the unlit panes. Lit rooms remain on
      // the emissive window batch and keep their original interior colours.
      float band = floor(clamp(.38 - eye.y*.88,.0,1.) * 6.) / 6.;
      vec3 sky = mix(vec3(.08,.30,.46),vec3(.44,.52,.72),band);
      sky += vec3(.55,.17,.01) * sunset * (1.-band);
      lit += sky * (.08+.38*day) * (.34+edge*edge+band*.42);
    } else if (tag < .2 || (tag > .44 && tag < .72)) {
      float road = 1.-step(.2,tag);
      float wet = rain * (.48 + road*.52);
      float gleam = edge * edge;
      float puddle = smoothstep(.37,.66,chips);
      lit *= 1.0-wet*.26;
      lit += (vec3(.08,.22,.36) + vec3(.51,.16,.06)*sunset) *
             gleam * (.055*day + wet*(.12+.5*puddle));
      if(night > .0) {
        vec2 axis = eye.xz * inversesqrt(max(.001,dot(eye.xz,eye.xz)));
        float sparkle = wet * (.11+puddle*puddle);
        float pool = westLamp(vPositionW.xz,axis,uStreetLights[0].xy,sparkle)
                   + westLamp(vPositionW.xz,axis,uStreetLights[0].zw,sparkle)
                   + westLamp(vPositionW.xz,axis,uStreetLights[1].xy,sparkle)
                   + westLamp(vPositionW.xz,axis,uStreetLights[1].zw,sparkle);
        lit += vec3(1.,.49,.165) * night * pool;
      }
      if(dot(uHeadlamps.zw,uHeadlamps.zw) > .5) {
        vec2 delta = vPositionW.xz-uHeadlamps.xy;
        float ahead = dot(delta,uHeadlamps.zw);
        float side = abs(delta.x*uHeadlamps.w-delta.y*uHeadlamps.z);
        float lengthwise = smoothstep(1.5,3.6,ahead)*(1.-smoothstep(5.,16.,ahead));
        float width = .43+max(0.,ahead)*.22;
        float beam = 1.-smoothstep(.13*width,width,abs(side-.73));
        float bounce = max(.0,1.-abs(ahead+2.9)*.36)*max(.0,1.-abs(side-.69)*1.28);
        lit += (vec3(.26,.204,.123)*beam*lengthwise + vec3(.38,.023,.013)*bounce*bounce*wet)
               * (.35+night*.65)*(.62+.67*puddle);
      }
    } else {
      float base = smoothstep(.1,3.8,vPositionW.y);
      lit *= .78+.22*base;
      lit += vec3(.13,.18,.28)*night*edge*edge*.24;
    }
    dEmission = mix(dEmission,lit,uStreetDay.x);
  }
  // A close trunk can force the chase boom to look down through a crown.
  // Clip only tagged foliage between the lens and the vehicle silhouette.
  // Screen-door the fringe so both faces agree without transparent sorting.
  if (uChaseBody.w > .0 && tag > .944 && tag < .958) {
    vec3 boom = uChaseBody.xyz - view_position;
    vec3 ray = vPositionW - view_position;
    float span = dot(boom,boom);
    float along = dot(boom,ray);
    if (along > .0 && along < span && span > uChaseBody.w*uChaseBody.w) {
      float t = along/span;
      vec3 offset = ray - t*boom;
      float radius = .48 + t*uChaseBody.w;
      vec2 grid = floor(gl_FragCoord.xy);
      vec2 cell = mod(grid, 2.);
      vec2 pair = mod(floor(grid*.5), 2.);
      float coverage = (8.*mod(cell.x+cell.y,2.) + 4.*cell.y
                        + 2.*mod(pair.x+pair.y,2.) + pair.y + .5)/16.;
      float edge = smoothstep(.81,5.76,dot(offset,offset)/(radius*radius));
      if (edge < coverage) discard;
    }
  }
}
`;

// Refresh on crossing a neighbourhood cell, not on each rendered frame.
// Four streetlights bound the fragment work even in crowded districts.
export function lampPositions(cellX,cellZ,out){
  const lamps=[];
  const x=cellX*12,z=cellZ*12;
  for(let i=Math.floor((x-48)/BLOCK);i<=Math.floor((x+48)/BLOCK);i++){
    for(let j=Math.floor((z-48)/BLOCK);j<=Math.floor((z+48)/BLOCK);j++){
      for(const p of propsFor(i,j)){
        if(p.kind!=='lamp')continue;
        const bulb=p.x+(p.x%60>30||p.x<0&&p.x%60>-30?2:-2);
        lamps.push({x:bulb,z:p.z,d:(x-bulb)**2+(z-p.z)**2});
      }
    }
  }
  lamps.sort((a,b)=>a.d-b.d);
  for(let n=0;n<4;n++){
    out[n*2]=lamps[n]?.x??8192;
    out[n*2+1]=lamps[n]?.z??8192;
  }
  return out;
}

export function streetMaterial(pc, device, material) {
  const mix = new Float32Array([1, 0]);
  const day = new Float32Array(4), lamps = new Float32Array(8);
  const headlights = new Float32Array(4), chase = new Float32Array(4);
  let cellX,cellZ;
  let texture;
  if (!device.isWebGPU && material.getShaderChunks && pc.ShaderChunks?.get) {
    const lang = pc.SHADERLANGUAGE_GLSL;
    const paint = pc.ShaderChunks.get(device, lang).get('emissivePS');
    if (paint?.includes('void getEmission()')) {
      texture = new pc.Texture(device, {
        name: 'Westkai surface tile', width: SIZE, height: SIZE,
        format: pc.PIXELFORMAT_RGBA8, mipmaps: true,
        addressU: pc.ADDRESS_REPEAT, addressV: pc.ADDRESS_REPEAT,
        // Software rasterizers spend several ms on a trilinear lookup.
        // Keep mip blending there but skip the bilinear taps within a level.
        minFilter: /SwiftShader|llvmpipe/i.test(device.unmaskedRenderer) ?
          pc.FILTER_NEAREST_MIPMAP_LINEAR : pc.FILTER_LINEAR_MIPMAP_LINEAR,
        magFilter: pc.FILTER_NEAREST
      });
      texture.lock().set(surfacePixels());
      texture.unlock();
      const code = paint.replace('void getEmission()', 'void getPaint()') + surfaceShader;
      material.getShaderChunks(lang).set('emissivePS', code);
      material.setParameter('uSurfaceTile', texture);
      material.setParameter('uSurfaceMix', mix);
      material.setParameter('uStreetDay', day);
      material.setParameter('uStreetLights[0]', lamps);
      material.setParameter('uHeadlamps', headlights);
      material.setParameter('uChaseBody', chase);
      material.update();
    }
  }
  return {
    material,
    setQuality(value,compact=false) {
      // Lowest tablet tier bypasses sampling. Adaptive changes use the same
      // linked program, ramping detail in without recompiling or popping.
      mix[0] = Math.min(1, Math.max(0, (value - .62) * 4.2));
      day[0] = !texture||compact||value<1 ? 0 : value>1 ? 1 : .79;
    },
    protectView(x,y,z,radius) {
      chase[0]=x;chase[1]=y;chase[2]=z;chase[3]=radius;
    },
    move(state) {
      chase[3]=0;
      if(!day[0])return;
      const {x,z,heading}=state;
      if(state.inCar&&(state.lights||state.night)&&state.parked?.damage<100&&
          !state.altitude&&headlightTypes.has(state.rideType)){
        headlights[0]=x;
        headlights[1]=z;
        headlights[2]=Math.sin(heading);
        headlights[3]=Math.cos(heading);
      }else headlights[2]=headlights[3]=0;
      if(!day[3])return;
      const i=Math.round(x/12),j=Math.round(z/12);
      if(i===cellX&&j===cellZ)return;
      cellX=i;cellZ=j;
      lampPositions(i,j,lamps);
    },
    light(paint, weather, intensity=1, sunset=0, night=0) {
      mix[1] = weather === 'rain' ? 1 : 0;
      day[1]=intensity;
      day[2]=sunset;
      day[3]=night;
      material.emissive.copy(paint.emissive);
      material.update();
    },
    destroy() {
      material.destroy();
      texture?.destroy();
    }
  };
}

const headlightTypes=new Set(['car','coupe','supercar','van','truck','taxi','bus','police','fire','ambulance','motorcycle']);
