// Small world-space details under the already existing falling rain.
// One reusable mesh. No textures, transparent overlays or particle entities.
import { BLOCK, greenLink, isRoad, isRunway, isWater, publicSpaceFor } from './map.mjs';
import { surfaceHeight } from './island.mjs';
import { alpineHeight, inAlps } from './alpen.mjs';
import { alpineFlagNear, windRibbon } from './alpen-art.mjs';

const { abs, cos, floor, hypot, min, max, sin } = Math;
const FRACTION = 1 / 4294967296, LIMIT = 144;
const fract = n => n - floor(n);
const clip = n => max(0, min(1, n));
const rural = (x, z) => x < -270 || z < -420 || x > 480 || z > 480;
const circle = Array.from({ length: 7 }, (_, i) => [cos(i * Math.PI / 3), sin(i * Math.PI / 3)]);
const single = new Set(['bike', 'skate', 'motorcycle']);
const other = new Set(['boat', 'helicopter', 'plane']);
const rear = { bus: 2.26, truck: 1.67, fire: 2.1, ambulance: 1.47, van: 1.41, motorcycle: .8, bike: .8, skate: .3 };

function noise(i, k) {
  let n = Math.imul(i, 0x9e3779b1) ^ Math.imul(k, 0x85ebca77);
  n = Math.imul(n ^ n >>> 16, 0x7feb352d);
  n = Math.imul(n ^ n >>> 15, 0x846ca68b);
  return ((n ^ n >>> 16) >>> 0) * FRACTION;
}

// Match the actual planted beds, park and unpaved green connections rather
// than tinting every neighbourhood in the city with the same effect.
function meadow(x, z) {
  if (rural(x, z)) return false;
  if (x > 126 && x < 294 && z > 367 && z < 413) {
    const court = x < 171 && abs(z - 390) < 13;
    const play = abs(x - 205) < 14 && abs(z - 392) < 15;
    return !court && !play;
  }
  const u = x / BLOCK, v = z / BLOCK, i = floor(u), k = floor(v);
  const garden = publicSpaceFor(i, k);
  if ((garden?.kind === 'grove' || garden?.kind === 'garden') &&
      abs(garden.x - x) < garden.w * .5 && abs(garden.z - z) < garden.d * .5) return true;
  const dx = abs(x - Math.round(u) * BLOCK), dz = abs(z - Math.round(v) * BLOCK);
  return dx < 7 && dz > 8 && greenLink(Math.round(u), k, false) ||
    dz < 7 && dx > 8 && greenLink(i, Math.round(v), true);
}

function contactHeight(x, z) {
  if (isWater(x, z)) return surfaceHeight(x, z) + .019;
  if (rural(x, z)) return surfaceHeight(x, z) + .124;
  if (isRunway(x, z) || x < -178 && z > 416) return .152;
  return isRoad(x, z) ? .014 : .146;
}

// Anchor each drop and light in its own small world cell. Moving the camera,
// changing resolution and restoring a save preserve phase and location.
function anchors(cx, cz, wet) {
  const points = [], grid = wet ? 3.65 : 4.4;
  const u = Math.round(cx / grid), v = Math.round(cz / grid);
  for (let i = u - 5; i <= u + 5; i++) for (let k = v - 5; k <= v + 5; k++) {
    const seed = noise(i + 503, k - 109);
    const x = (i + .87 * (seed - .5)) * grid;
    const z = (k + .87 * (noise(k + 101, 2 - i) - .5)) * grid;
    const dist = (x - cx) ** 2 + (z - cz) ** 2;
    if (dist > 353) continue;
    if (!wet) {
      if (meadow(x, z)) points.push({ x, z, y: .31 + .72 * seed, seed, dist });
      continue;
    }
    const water = isWater(x, z), country = rural(x, z);
    if (!water && !isRoad(x, z)) continue;
    // Keep lane markings, cycle lanes and zebra crossings legible.
    const dx = abs(x - Math.round(x / BLOCK) * BLOCK), dz = abs(z - Math.round(z / BLOCK) * BLOCK);
    const pool = !water && !country && !isRunway(x, z) && min(dx, dz) > .93 && min(dx, dz) < 3.46 &&
      abs(max(dx, dz) - 8.2) > 2.3 && seed < .83;
    const y = contactHeight(x, z);
    if (country && !water && (abs(surfaceHeight(x - .32, z) - surfaceHeight(x + .32, z)) > .055 ||
      abs(surfaceHeight(x, z - .32) - surfaceHeight(x, z + .32)) > .055)) continue;
    points.push({ x, z, y, seed, water, pool, dist });
  }
  return points.sort((a, b) => a.dist - b.dist);
}

function effectsMesh(pc, app, root, material, Geometry) {
  const geometry = new Geometry(), zero = [0, 0, 0];
  // Upper bound: 10 puddles of 12 quads and 24 spray particles. Dry
  // scenes substitute at most 22 pairs of fireflies for the puddles.
  // Above the pass, 112 flakes + 8 ribbon panels + 24 powder puffs.
  for (let i = 0; i < LIMIT; i++) geometry.quad(zero, zero, zero, zero, 0);
  const vertices = geometry.positions = new Float32Array(LIMIT * 12);
  const colors = geometry.colors = new Uint8Array(LIMIT * 16);
  const palette = new Int32Array(LIMIT).fill(-1);
  let entity, mesh, count = 0, last = 0, changed = false;
  function quad(c, ax, ay, az, bx, by, bz, cx, cy, cz, dx, dy, dz) {
    if (count >= LIMIT) return;
    let i = count * 12;
    vertices[i++] = ax; vertices[i++] = ay; vertices[i++] = az;
    vertices[i++] = bx; vertices[i++] = by; vertices[i++] = bz;
    vertices[i++] = cx; vertices[i++] = cy; vertices[i++] = cz;
    vertices[i++] = dx; vertices[i++] = dy; vertices[i] = dz;
    if (palette[count] !== c) {
      palette[count] = c;
      changed = true;
      for (let j = count * 16; j < count * 16 + 16; j += 4) {
        colors[j] = c >> 16;
        colors[j + 1] = c >> 8 & 255;
        colors[j + 2] = c & 255;
        colors[j + 3] = 255;
      }
    }
    count++;
  }
  function finish(x, z) {
    if (count < last) vertices.fill(0, count * 12, last * 12);
    if (count && !entity) {
      entity = geometry.render(pc, app, root, 'Weather at street level', material);
      mesh = entity.render.meshInstances[0].mesh;
    } else if (count) {
      mesh.setPositions(vertices);
      if (changed) mesh.setColors32(colors);
      mesh.update();
    }
    if (entity) {
      if (count) entity.setLocalPosition(x, 0, z);
      entity.enabled = !!count;
    }
    last = count;
    count = 0;
    changed = false;
  }
  function hide() { if (entity) entity.enabled = false; }
  return { quad, finish, hide, destroy: () => entity?.destroy() };
}

// Thin angular rings fit the low-poly art. Each ripple loses thickness as it
// spreads. The small, stepped reflections stay still on the same asphalt.
function ripple(quad, x, y, z, p, time, night) {
  const t = fract(p.seed * 49 + time * (.91 + p.seed * .66));
  const r = .05 + (p.water ? .42 : .295) * (1 - (1 - t) ** 2);
  const inner = r - .05 * (1 - t);
  if (p.pool) {
    const w = .44 + p.seed * .43, d = .32 + fract(p.seed * 91) * .42;
    const color = night ? 0x24344d : 0x394359;
    const left = x-w, right = x+w, a1 = z-d*.42, b1 = z+d*.34;
    quad(color, left, y, a1, right, y, a1, right, y, b1, left, y, b1);
    quad(color, x-w*.62, y, z-d, x+w*.19, y, z-d*.87, right, y, a1, left, y, a1);
    quad(color, left, y, b1, right, y, b1, x+w*.55, y, z+d, x-w*.38, y, z+d*.84);
    const reflected = night && p.seed < .38 ? 0xcf9565 : night ? 0x58739c : 0x8197ac;
    const length = w * (.55 + .06 * sin(time * 5 + p.seed * 4));
    const a = x-w*.53, b = z-d*.66;
    quad(reflected, a, y+.003, b, a+length, y+.003, b, a+length, y+.003, b+.061, a, y+.003, b+.061);
    quad(reflected, x, y+.003, z+d*.38, x+w*.69, y+.003, z+d*.38,
      x+w*.69, y+.003, z+d*.47, x, y+.003, z+d*.47);
    y += .008;
  }
  const water = p.water ? 0x94c3c3 : night ? 0x7590b3 : 0x91a6bc;
  for (let i = 0; i < 6; i++) {
    const a = circle[i], b = circle[i+1];
    quad(i === 4 ? 0xc9dae0 : water, x+a[0]*r, y, z+a[1]*r, x+b[0]*r, y, z+b[1]*r,
      x+b[0]*inner, y, z+b[1]*inner, x+a[0]*inner, y, z+a[1]*inner);
  }
  if (t < .25) {
    const h = .137 * sin(t * Math.PI * 4);
    quad(0xb5d2e2, x-.032,y,z, x+.032,y,z, x+.065,y+h,z+.019, x+.017,y+h,z+.019);
  }
}

function mote(quad, camera, x, y, z, ox, oz, size, color, glow) {
  const dx = camera.x - x, dz = camera.z - z;
  const r = hypot(dx, dz);
  if (r < .83) return;
  const scale = size * min(1, r / 3);
  const u = dz * scale / r, v = -dx * scale / r;
  x -= ox;
  z -= oz;
  quad(color, x-u, y, z-v, x, y+scale, z, x+u, y, z+v, x, y-scale, z);
  if (glow) {
    x += dx * .009 / r;
    z += dz * .009 / r;
    quad(0xfffac9, x-u*.46, y+.1*scale, z-v*.46, x, y+.68*scale, z,
      x+u*.46, y+.1*scale, z+v*.46, x, y-.48*scale, z);
  }
}

const mountainLevel=s=>s.crossing?.y??s.swing?.y??alpineHeight(s.x,s.z);
export const alpineSnow=s=>!s.interior&&inAlps(s.x,s.z)&&mountainLevel(s)>=226;

// Wrap world-anchored flakes around the player. Walking across the pass or
// taking the lift moves through the shower rather than dragging it along.
function flurry(quad,s,eye,fine,quality,y,gust) {
  const storm=s.weather==='rain',cloud=s.weather==='cloud';
  const amount=storm?1:cloud?.56:.12+.16*gust;
  const count=floor((fine?112:quality>=.7?84:42)*amount);
  const width=22,height=13,time=s.time;
  const wind=time*1.18+1.4*sin(time*.73)+.88*sin(time*1.47);
  for(let i=0;i<count;i++){
    const seed=noise(i,47),phase=seed*85+time*(1.27+seed);
    const drift=wind*(.84+seed*.47)+sin(phase)*.43;
    const dx=width*(fract(noise(i,34)+(drift-s.x)/width)-.5);
    const dz=width*(fract(noise(i,25)+(.46*cos(phase)+time*.22-s.z)/width)-.5);
    const dy=height*(fract(noise(i,16)-((storm?1.68:.76)*time*(.71+.55*seed)+y)/height)-.29);
    if(s.crossing&&abs(dx)<1.97&&abs(dz)<1.97&&dy<2.67)continue;
    const fade=clip((width*.5-max(abs(dx),abs(dz)))*.68)*clip((height*.71-dy)*.58);
    const size=(.027+.048*seed)*fade;
    if(size<.008)continue;
    mote(quad,eye,s.x+dx,y+dy,s.z+dz,s.x,s.z,size,
      i%3===0?0xc0deef:i%3===1?0xe8f8ff:0xfff8ee,false);
  }
}

export function createAtmosphere(pc, app, outdoors, material, lights, Geometry) {
  const batch = effectsMesh(pc, app, outdoors, lights || material, Geometry);
  const trail = Array.from({ length: 24 }, () => ({ start: -Infinity }));
  let slot = 0, next = 0, emitted = -Infinity, last = -Infinity;
  let zoneX, zoneZ, mode, points = [], previousX, previousZ, active = false;
  function reset() {
    if (!active) return;
    for (const p of trail) p.start = -Infinity;
    slot = 0;
    next = emitted = last = -Infinity;
    mode = undefined;
    active = false;
    batch.hide();
  }
  function spray(s, wet, speed, snow) {
    const time = s.time, ride = s.rideType;
    if (speed < 2.9 || time - emitted < (s.inCar ? .055 : .215) || s.swimming || s.jumpAge ||
        s.seat || s.climb || s.crossing || s.swing || s.inCar && other.has(ride)) return;
    const sand = s.x < -180 && s.z > 420;
    const grass = !wet && meadow(s.x, s.z);
    if (!snow && !wet && (!s.inCar || (!sand && !grass && !rural(s.x, s.z)) || isRoad(s.x, s.z))) return;
    const direction = Math.sign(s.speed), dx = sin(s.heading), dz = cos(s.heading);
    const axle = s.inCar ? (rear[ride] ?? 1.239) * direction : 0;
    const lateral = !s.inCar ? .13 : single.has(ride) ? .086 : ride === 'car' || ride === 'taxi' ? .825 : .923;
    const power = clip(speed / 19);
    const sides = s.inCar ? 2 : 1;
    for (let i = 0; i < sides; i++) {
      const p = trail[slot], sign = sides === 2 ? i * 2 - 1 : slot % 2 ? 1 : -1;
      const seed = noise(slot + 723, floor(time * 12));
      const across = (lateral + seed * .21) * sign;
      const along = axle - (seed - .5) * .29;
      p.x = s.x - dx * along + dz * across;
      p.z = s.z - dz * along - dx * across;
      p.y = contactHeight(p.x, p.z) + .028;
      const spread = sign * (.35 + power * (1.32 + seed));
      p.vx = dz * spread - dx * direction * seed;
      p.vz = -dx * spread - dz * direction * seed;
      p.lifetime = (.21 + .26 * power + .12 * seed) * (wet ? 1 : 1.46);
      p.start = time;
      p.size = (.041 + seed * .048) * (wet ? 1 : 1.38);
      p.color = snow ? seed > .43 ? 0xb7d8e8 : 0xf5fbff : wet ? seed > .43 ? 0x92b6c9 : 0xcce1e8 :
        grass ? seed > .46 ? 0xc3b948 : 0x97ad68 : sand ? 0xf3cc96 : 0xc5a579;
      slot = (slot + 1) % trail.length;
    }
    emitted = time;
  }
  function update(s, camera, quality = 1) {
    const snow=alpineSnow(s);
    if ((quality < .7&&!snow) || s.interior || s.onTrain || s.onRoof || (s.altitude > 2&&!snow) || s.handsetOpen ||
        s.construction?.operating || !Number.isFinite(s.x + s.z + s.time)) {
      reset();
      return;
    }
    const x = s.x, z = s.z, now = s.time, wet = s.weather === 'rain', speed = abs(s.speed || 0);
    const flag=inAlps(x,z)?alpineFlagNear(x,z):null;
    const mood = snow?'snow':wet ? 'rain' : s.night && speed < 8 ? 'dusk' : 'dry';
    if (now < last || now - last > .6 || (x - previousX) ** 2 + (z - previousZ) ** 2 > 64) reset();
    if (now < next && mode === mood) return;
    if (!flag&&mood === 'dry' && (!s.inCar || speed < 3 || other.has(s.rideType)) && now - emitted > .95) {
      reset();
      return;
    }
    const fine = quality >= .9;
    const ax = Math.round(x / 5), az = Math.round(z / 5);
    if (mode !== mood || ax !== zoneX || az !== zoneZ) {
      points = snow||mood === 'dry' ? [] : anchors(ax * 5, az * 5, wet);
      zoneX = ax;
      zoneZ = az;
      mode = mood;
    }
    active = true;
    last = now;
    next = now + (fine ? 1/24 : 1/14) - .0001;
    previousX = x;
    previousZ = z;
    const eye = camera || s;
    const limit = wet ? (fine ? (flag ? 9 : 10) : 6) : (fine ? 22 : 11);
    if(snow||flag){
      const gust=.54+.32*sin(now*.73)+.14*cos(now*1.47);
      if(flag)windRibbon(batch.quad,flag,x,z,now,gust);
      if(snow)flurry(batch.quad,s,eye,fine,quality,mountainLevel(s),gust);
    }
    for (let i = 0; i < min(limit, points.length); i++) {
      const p = points[i];
      if (wet) ripple(batch.quad, p.x - x, p.y, p.z - z, p, now, s.night);
      else for (let j = 0; j < 2; j++) {
        const phase = now * (.78 + .35 * p.seed + j * .097) + p.seed * 107 + j * 3.45;
        const pulse = clip(.47 + .66 * sin(phase * 2.7));
        if (pulse < .07) continue;
        const glow = .028 + .059 * pulse;
        const u = p.x + cos(phase * .91) + j * .55, v = p.z + .78 * sin(phase);
        mote(batch.quad, eye, u, p.y + .184 * sin(phase * 1.72) + j * .29,
          v, x, z, glow, p.seed < .5 ? 0xa9da59 : 0xf6bf4d, true);
        if (!j && pulse > .61 && isWater(u, v)) {
          const h = surfaceHeight(u, v) + .018, a = u - x, b = v - z;
          batch.quad(0xb2c579, a-glow*1.3,h,b, a+glow,h,b, a+glow,h,b+.042, a-glow*1.3,h,b+.042);
        }
      }
    }
    spray(s, wet, speed, snow);
    for (const p of trail) {
      if (p.start === -Infinity) continue;
      const age = now - p.start;
      if (age < 0 || age >= p.lifetime) continue;
      const t = age / p.lifetime;
      const height = p.y + 4.905 * age * (p.lifetime - age);
      mote(batch.quad, eye, p.x + p.vx * age, height, p.z + p.vz * age,
        x, z, p.size * (1 - t * t), p.color, false);
    }
    batch.finish(x, z);
  }
  update.reset = reset;
  update.destroy = () => { reset(); batch.destroy(); };
  return update;
}
