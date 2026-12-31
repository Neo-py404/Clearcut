import {bridgeDeck,deckY} from './harbor-span.mjs';
// Westkai's city is still addressed in 60 m blocks. Outside the quays the
// physical surface, map, railway and road navigation all use world metres.
import {onSand,beachHeight,surfBays} from './strand.mjs';
import {laneHeight} from './handling.mjs';
import {outerHeight,reservedOuter} from './outer-islands.mjs';
import { countryHomes, outsideGardens } from './outskirts.mjs';
import { inLicht, lichtSurface } from './licht.mjs';
import { inAlps, alpineHeight, alpineWater } from './alpen.mjs';
export const WORLD_LIMIT = 1080;
export const SEA_LEVEL = -0.9;
export const STEP = 10;
export const waterways = [
  { x: 270, z: 401, w: 28, d: 18 },
  { x: -237.5, z: 399.5, w: 65, d: 17 }
];
export const islandPortals = [
  { id: 'cave', kind: 'cave', name: 'Kristallhöhle', x: 318, z: 676 },
  { id: 'mine', kind: 'mine', name: 'Alte Kupfermine', x: 685, z: 104 }
];

// The western harbour wall is a hard edge, with beach access at its north
// end. Everywhere else the low-tide line cuts through the terrain triangles.
export const outline = [
  [-270, -420], [-270, 480], [-305, 506], [-387, 514], [-395, 559],
  [-363, 591], [-236, 570], [-208, 613], [-284, 675], [-278, 714],
  [-133, 746], [-81, 823], [-14, 859], [82, 823], [154, 864],
  [256, 853], [291, 927], [377, 949], [449, 892], [455, 830],
  [538, 811], [582, 744], [551, 674], [612, 631], [704, 689],
  [778, 665], [805, 562], [760, 526], [842, 398], [813, 316],
  [869, 259], [950, 236], [971, 120], [933, 46], [863, 44],
  [828, -41], [905, -163], [881, -275], [807, -301], [799, -368],
  [853, -435], [817, -549], [727, -601], [648, -569], [578, -666],
  [497, -691], [423, -662], [347, -745], [282, -753], [231, -703],
  [103, -725], [53, -806], [-43, -838], [-98, -791], [-108, -695],
  [-216, -669], [-330, -713], [-438, -681], [-504, -566], [-478, -519],
  [-421, -525], [-385, -467], [-304, -458]
];
const clamp = v => Math.max(0, Math.min(v, 1));
const smooth = v => { const t = clamp(v); return t * t * (3 - 2 * t); };
const mod = (v, n) => v < 0 ? (v % n + n) % n : v % n;
const dist = (a, b) => Math.hypot(b.x - a.x, b.z - a.z);
const city = (x, z) => x >= -270 && x <= 480 && z >= -420 && z <= 480;
const pool = (x, z) => waterways.some(a => Math.abs(x - a.x) <= a.w / 2 && Math.abs(z - a.z) <= a.d / 2);
const wall = (x, z) => x < -270 && z >= -420 && z <= 480;
function shore(x, z) {
  let inside = false, nearest = Infinity;
  for (let i = 0, j = outline.length - 1; i < outline.length; j = i++) {
    const [ax, az] = outline[j], [bx, bz] = outline[i];
    const dx = bx - ax, dz = bz - az;
    if ((az > z) !== (bz > z) && x < ax + (z - az) * dx / dz) inside = !inside;
    const t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz));
    nearest = Math.min(nearest, (x - ax - t * dx) ** 2 + (z - az - t * dz) ** 2);
  }
  return Math.sqrt(nearest) * (inside ? 1 : -1) +
    7 * Math.sin(x / 19 + Math.cos(z / 27)) + 4 * Math.sin(z / 11 + x / 14);
}
export const summits = [
  [345, 759, 124, 122, 103], [124, 694, 69, 88, 106], [-96, 637, 36, 82, 72],
  [722, 151, 102, 91, 139], [640, 405, 58, 112, 122], [751, -212, 74, 93, 112],
  [580, -507, 36, 85, 94], [-19, -690, 56, 94, 86], [-322, -588, 27, 74, 96]
];
export const lookouts = [
  {id:'peak-north',kind:'peak',name:'Weisse Zinne',x:345,z:759},
  {id:'peak-east',kind:'peak',name:'Kupferkopf',x:722,z:151},
  {id:'peak-south',kind:'peak',name:'Südkamm',x:-19,z:-690},
  {id:'pinewood',kind:'forest',name:'Tannenwald',x:610,z:360}
];
function elevation(x, z) {
  if (city(x, z)) return 0;
  if (wall(x, z)) return Math.max(-12, (x + 270) * 0.25) + SEA_LEVEL;
  const coast = shore(x, z);
  if (coast <= 0) return Math.max(Math.max(-12, coast * .18) + SEA_LEVEL,outerHeight(x,z));
  const rise = smooth(Math.max(x - 480, z - 480, -420 - z, -270 - x) / 84);
  let hills = 7 + 3 * Math.sin(x / 63) * Math.cos(z / 46) + 1.65 * Math.sin(x / 35 + z / 26);
  for (const [u, v, h, w, d] of summits) {
    const radius = ((x - u) / w) ** 2 + ((z - v) / d) ** 2;
    if (radius < 7) hills += h * Math.exp(-radius);
  }
  hills *= 1 + .046 * Math.sin(x / 22) * Math.cos(z / 18);
  // Sand shelves follow the real contour, including small inlets. Ease back
  // into the original hills before the ridge roads and the summits.
  const width=22+4*Math.sin(x*.012+z*.019);
  const grade = SEA_LEVEL + smooth(coast / 15) * 1.8 + rise * smooth(coast / 80) * hills;
  // Recover the old hillside before the first seeded cover props. Shifting a
  // single foothill sample can change every tree and saved hideout in a cell.
  if (grade >= SEA_LEVEL + .42) return grade;
  const beach = SEA_LEVEL + smooth(coast / width) * 1.8 + rise * smooth((coast - width * .74) / (80 - width * .74)) * hills;
  return beach + (grade - beach) * smooth((grade - SEA_LEVEL) / .42);
}

// Cubic centre lines retain the exact control points at junctions. Both
// graph routing and rendering follow the same sampled turns.
function spline(controls, loop = false, spacing = 9) {
  const points = [], n = controls.length;
  const get = i => controls[loop ? mod(i, n) : Math.max(0, Math.min(n - 1, i))];
  for (let i = 0; i < n - (loop ? 0 : 1); i++) {
    const a = get(i - 1), b = get(i), c = get(i + 1), d = get(i + 2);
    const steps = Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / spacing);
    for (let j = 0; j < steps; j++) {
      const t = j / steps;
      const sample = k => b[k] + t * .5 * ((c[k] - a[k]) + t * ((2 * a[k] - 5 * b[k] + 4 * c[k] - d[k])
        + t * (3 * (b[k] - c[k]) + d[k] - a[k])));
      points.push({ x: sample(0), z: sample(1) });
    }
  }
  const [x, z] = get(loop ? 0 : n - 1);
  points.push({ x, z });
  return points;
}
const road = (name, width, controls) => ({ name, width, points: spline(controls) });
export const parkways = [
  road('Hafenbogen', 8.4, [[-240,-120],[-254,-164],[-247,-235],[-257,-291],[-221,-337],[-204,-381],[-180,-420]]),
  road('Muschelweg', 7.8, [[-240,180],[-257,218],[-224,273],[-203,326],[-152,337],[-120,360]]),
  road('Birkenbogen', 8.4, [[-180,480],[-147,452],[-103,441],[-54,461],[0,480]]),
  road('Morgenrain', 8.6, [[240,300],[288,328],[342,311],[397,271],[451,292],[480,360]]),
  road('Hangallee', 8.2, [[300,180],[331,208],[391,222],[449,194],[457,156],[480,120]]),
  road('Osttangente', 8.3, [[300,0],[334,-24],[394,-39],[453,-92],[445,-141],[480,-180]])
];
export const countryRoads = [
  road('Panoramastrasse', 9.6, [[-180,480],[-177,517],[-80,566],[26,552],[78,582],[141,557],
    [230,598],[309,577],[422,593],[487,542],[546,510],[538,434],[560,360],[544,295],
    [595,208],[566,120],[587,53],[555,-43],[612,-116],[580,-215],[608,-297],[538,-389],
    [531,-487],[425,-548],[324,-527],[258,-562],[145,-548],[35,-575],[-51,-518],
    [-120,-532],[-187,-468],[-180,-420]]),
  road('Alte Passstrasse', 6.7, [[0,480],[0,512],[26,552],[-22,621],[19,657],[42,735],
    [106,766],[184,720],[218,652],[279,637],[296,660],[338,653],[364,621],[422,593]]),
  road('Hangweg', 7.1, [[300,480],[305,525],[309,577]]),
  road('Waldstrasse', 7.8, [[480,360],[515,362],[560,360]]),
  road('Kupferweg', 7.2, [[480,120],[522,116],[566,120],[607,74],[656,82],[709,48],
    [772,55],[784,-22],[708,-84],[612,-116]]),
  road('Südring', 10.6, [[480,-180],[522,-179],[580,-215]]),
  road('Bahnhofstrasse Süd', 7.8, [[145,-548],[155,-518],[138,-496],[130,-476]]),
  road('Rebenweg', 6.2, [[-177,517],[-154,579],[-121,599],[-114,652],[-51,688],[-22,621]]),
  road('Adlerkehre', 6.4, [[19,657],[60,634],[115,653],[141,684],[104,702],[57,684],[42,735]]),
  road('Waldheim', 7.6, [[546,510],[597,487],[663,497],[704,450],[687,395],[651,342],[595,310],[560,360]]),
  road('Weidenbogen', 6.4, [[595,208],[649,235],[661,293],[595,310]]),
  road('Fischerstrasse', 7.4, [[612,-116],[651,-144],[686,-132],[697,-82],[708,-84]]),
  road('Mühlenweg', 6.4, [[608,-297],[658,-342],[710,-332],[729,-421],[659,-467],[589,-447],[538,-389]]),
  road('Südhang', 7.7, [[425,-548],[368,-613],[301,-641],[265,-619],[258,-562]]),
  road('Klippenstrasse', 6.2, [[772,55],[818,87],[869,112],[890,163],[856,194],[818,176],[799,145]]),
  road('Schiefergrat', 6.4, [[218,652],[237,710],[210,772],[246,819],[298,825],[323,863],[356,850]]),
  road('Leuchtturmweg', 6.8, [[-120,-420],[-114,-467],[-120,-532],[-203,-574],[-284,-541],
    [-342,-586],[-396,-572]]),
  ...parkways
];
export const trails = [
  road('Kristallpfad', 2.7, [[240,480],[228,527],[230,598],[259,616],[279,637],[273,659],[304,665],[318,676]]),
  road('Grubenpfad', 3.1, [[656,82],[676,77],[694,88],[685,104]]),
  road('Gipfelgrat', 2.2, [[364,621],[425,638],[444,678],[395,670],[374,689],[408,720],
    [435,752],[404,785],[367,790],[345,759]]),
  road('Flughafenweg', 2.8, [[130,-476],[119,-478]]),
  road('Waldbahnweg', 2.8, [[515,362],[506,350]]),
  road('Berghalt', 2.8, [[305,525],[268,520],[260,537]]),
  road('Kupfersteg', 2.8, [[566,120],[548,97],[559,66],[547,43]]),
  road('Klippentreppe', 2.7, [[-180,480],[-145,527],[-53,519],[-32,531],[26,552]]),
  road('Tannenweg',2.1,[[560,360],[581,373],[603,393],[624,378],[610,360]])
];

const route = [[91,411],[100,411],[115,415],[120,430],[120,470],[125,500],
  [183,540],[260,532],[359,550],[447,511],[500,441],[501,350],[530,243],[512,158],
  [542,43],[529,-75],[544,-182],[510,-284],[501,-411],[456,-466],[366,-478],
  [250,-459],[119,-483],[10,-461],[-90,-478],[-209,-467],[-285,-430],[-304,-326],
  // The return viaduct follows the streets above Westkai and the city.
  // Straight approach sections keep carriage floors parallel to the bays.
  [-291,-170],[-309,2],[-306,33],[-290,54],[-270,60],[-220,60],[-155,60],
  [-90,60],[-53,60],[-33,60],[-15,60],[-4,64],[0,75],[0,100],[0,162],
  [0,212],[0,286],[0,363],[0,392],[5,406],[19,411],[48,411]];
export const railLine = spline(route, true, 6);
let length = 0;
for (let i = 0; i < railLine.length; i++) {
  if (i) length += dist(railLine[i - 1], railLine[i]);
  railLine[i].s = length;
}
export const railLength = length;
function trainPosition(s) {
  const target = mod(s, length);
  let lo = 0, hi = railLine.length - 1;
  while (hi - lo > 1) {
    const i = (hi + lo) >> 1;
    if (railLine[i].s > target) hi = i;
    else lo = i;
  }
  const a = railLine[lo], b = railLine[hi], t = (target - a.s) / (b.s - a.s);
  return { x: a.x + t * (b.x - a.x), z: a.z + t * (b.z - a.z), y: a.y + t * (b.y - a.y) };
}
export const trainStops = [
  ['central', 'Nordbahnhof', 0, 91, 406],
  ['pass', 'Passhöhe', 7, 260, 537],
  ['forest', 'Tannenwald', 11, 506, 350],
  ['copper', 'Kupfertal', 14, 547, 43],
  ['terminal', 'Flughafen Süd', 22, 119, -478],
  ['harbour', 'Westkai', 29, -265, 5.7],
  ['quay', 'Kaiquartier', 34, -155, 68.5],
  ['city', 'Innenstadt', 37, -33, 51.5],
  ['north', 'Nordhang', 43, -8.5, 212]
].map(([id, title, i, x, z]) => {
  const [u, v] = route[i];
  const track = railLine.find(p => p.x === u && p.z === v);
  return { id: 'rail-' + id, kind: 'train', title, name: 'Inselbahn · ' + title, x, z,
    heading: Math.atan2(u - x, v - z), track };
});
const dwell = 10, ramp = 4, cruise = 27;
let period = 0;
for (let i = 0; i < trainStops.length; i++) {
  const a = trainStops[i], b = trainStops[(i + 1) % trainStops.length];
  a.at = period;
  a.duration = mod(b.track.s - a.track.s, length) / cruise + ramp;
  period += dwell + a.duration;
}
export const trainPeriod = period;
export function trainAt(time, offset = 0) {
  const clock = mod(time, period);
  const start = trainStops.findLast(stop => stop.at <= clock);
  const next = trainStops[(trainStops.indexOf(start) + 1) % trainStops.length];
  const t = clock - start.at - dwell, end = start.duration - t;
  const speed = cruise * clamp(Math.min(t, end) / ramp);
  const travel = t <= 0 ? 0 : t < ramp ? speed * t / 2 : end < ramp
    ? (start.duration - ramp) * cruise - speed * end / 2 : (t - ramp / 2) * cruise;
  const s = start.track.s + travel + offset;
  const a = trainPosition(s - 2), b = trainPosition(s + 2);
  return { ...trainPosition(s), heading: Math.atan2(b.x - a.x, b.z - a.z),
    pitch: Math.atan2(b.y - a.y, dist(a, b)), speed, stop: t < 0 ? start : null, next, remaining: t < 0 ? -t : end };
}

// Spatial buckets keep per-frame road tests independent of total road length.
const buckets = new Map();
const key = (x, z) => (Math.floor(x / 60) + 20) * 64 + Math.floor(z / 60) + 20;
for (const line of [...countryRoads, ...trails, { points: railLine, rail: true, width: 5 }]) {
  for (let i = 1; i < line.points.length; i++) {
    const a = line.points[i - 1], b = line.points[i];
    const dx = b.x - a.x, dz = b.z - a.z;
    const edge = { a, b, dx, dz, line, size: dx * dx + dz * dz };
    for (let x = Math.min(a.x, b.x) - 13; x <= Math.max(a.x, b.x) + 73; x += 60) {
      for (let z = Math.min(a.z, b.z) - 13; z <= Math.max(a.z, b.z) + 73; z += 60) {
        const cell = key(x, z);
        if (!buckets.has(cell)) buckets.set(cell, []);
        buckets.get(cell).push(edge);
      }
    }
  }
}
export function onCountryRoute(x, z, margin = 0, all = false) {
  const edges = buckets.get(key(x, z));
  if (!edges) return false;
  for (const { a, dx, dz, size, line } of edges) {
    if (line.rail ? all !== true : !all && line.width < 4) continue;
    const t = clamp(((x - a.x) * dx + (z - a.z) * dz) / size);
    if ((x - a.x - dx * t) ** 2 + (z - a.z - dz * t) ** 2 <= (line.width * .5 + margin) ** 2) return true;
  }
  return false;
}

// Landscaped rises in the public clearings. A ten-metre flat collar leaves
// sidewalks, the original tram lines and every approach to a junction free.
const rises=new Map();
for(const [cx,cz,peak,skew] of [
  [5,7,5.3,.22],[6,7,4.2,-.13],[7,5,3.6,.2],[6,5,4.8,.12],
  [6,4,6.4,-.22],[7,4,5,.29],[7,3,5.5,.12],[6,3,3.6,-.32],
  [7,2,3.7,.08],[7,1,4.1,-.21],[6,1,5,.22],[7,0,3.4,.16],
  [6,-2,5.1,.08],[7,-3,3,-.18],[7,-4,3.9,.13],[7,-5,3.3,-.28],
  [-2,7,3.4,-.19],[-1,7,2.8,.09],[0,7,4.4,.31]
]) {
  const heights=new Float32Array(81);
  for(let j=1;j<8;j++) for(let i=1;i<8;i++) {
    const x=cx*60+10+i*5,z=cz*60+10+j*5;
    if(onCountryRoute(x,z,7,true)) continue;
    const u=i/4-1, v=j/4-1;
    const blend=(1-u*u)**2*(1-v*v)**2;
    heights[i+j*9]=peak*blend*(1+skew*u*3+.13*v);
  }
  rises.set(key(cx*60,cz*60),heights);
}
export const hillsidePlot=(cx,cz)=>rises.get(key(cx*60,cz*60));
// Two feeders climb between wooded clearings. The end junctions,
// historic plots and ten-metre collars around the hills remain untouched.
export const ridgeRoad = [[10,0],[16,.64],[25,2.43],[30,2.85],[35,2.43],[44,.64],[50,0]];
function ridgeGrade(x,z) {
  const across=Math.abs(x);
  if (across>=10 || z<=ridgeRoad[0][0] || z>=ridgeRoad.at(-1)[0]) return 0;
  for(let i=1;i<ridgeRoad.length;i++) {
    const [b,hb]=ridgeRoad[i];
    if(z>b) continue;
    const [a,ha]=ridgeRoad[i-1];
    const t=(z-a)/(b-a);
    if (across<=4.3) return ha+(hb-ha)*t;
    // Same diagonal from the start of the asphalt to the end of the bank
    // as the rendered triangle pair, also when walking up from the grass.
    const u=(across-4.3)/5.7;
    return t<u ? (1-u)*ha : (1-t)*ha+(t-u)*hb;
  }
}
function cityHeight(x,z) {
  if(z<420&&x<360) return laneHeight(x,z);
  if(x>410 && x<430 && z>60 && z<120) return ridgeGrade(x-420,z-60);
  if(x>290 && x<310 && z>420 && z<480) return ridgeGrade(x-300,z-420);
  const h=rises.get(key(x,z));
  if(!h) return 0;
  const u=(x-Math.floor(x/60)*60-10)/5, v=(z-Math.floor(z/60)*60-10)/5;
  if(u<0||v<0||u>=8||v>=8) return 0;
  const k=Math.floor(u)+9*Math.floor(v),a=u%1,b=v%1;
  return a>b?(1-a)*h[k]+(a-b)*h[k+1]+b*h[k+10]:(1-b)*h[k]+(b-a)*h[k+9]+a*h[k+10];
}

// One height field, split on the same SW–NE diagonal as the rendered mesh.
// Interpolation here avoids a visible gap between tyres and sloping roads.
const stride = 2 * WORLD_LIMIT / STEP + 1;
const field = new Float32Array(stride ** 2);
let ravine;
const index = (x, z) => ((z + WORLD_LIMIT) / STEP) * stride + (x + WORLD_LIMIT) / STEP;
for (let z = -WORLD_LIMIT; z <= WORLD_LIMIT; z += STEP) {
  for (let x = -WORLD_LIMIT; x <= WORLD_LIMIT; x += STEP) field[index(x, z)] = elevation(x, z);
}
function sampleField(surface,x,z) {
  if (city(x, z)) return cityHeight(x,z);
  if (Math.max(Math.abs(x), Math.abs(z)) >= WORLD_LIMIT) return -12;
  const u = Math.floor(x / STEP) * STEP, v = Math.floor(z / STEP) * STEP;
  const tx = (x - u) / STEP, tz = (z - v) / STEP;
  const i = index(u, v);
  const a = surface[i], c = surface[i + stride + 1];
  return tx > tz ? (1 - tx) * a + (tx - tz) * surface[i + 1] + tz * c
    : (1 - tz) * a + (tz - tx) * surface[i + stride] + tx * c;
}
export function basinHeight(x,z) {
  return sampleField(ravine||field,x,z);
}
// Share the soil and slope thresholds with the clumps painted by island-art.
export function sandPatch(x,z) {
  const noise=Math.sin(x*.069+z*.038)+Math.cos(z*.057)+Math.sin((x-z)*.118)*.35;
  return clamp((noise-1.08)*.84);
}
export function growsGrass(x,z,height,slope){
  return height>=1.37&&height<=54&&slope<=7&&sandPatch(x,z)<=.45;
}
export function ruralSurface(x,z){
  if(reservedOuter(x,z))return null;
  if(wall(x,z)||inAlps(x,z)||inLicht(x,z)||Math.abs(x)>=WORLD_LIMIT||Math.abs(z)>=WORLD_LIMIT)return null;
  if(onCountryRoute(x,z,0,'paths'))return 'path';
  const y=basinHeight(x,z);
  if(y<1.37||y>54||onCountryRoute(x,z,1.45,true))return null;
  const grid=ravine||field,i=index(Math.floor(x/STEP)*STEP,Math.floor(z/STEP)*STEP);
  const a=grid[i],b=grid[i+1],c=grid[i+stride+1],d=grid[i+stride];
  if(!growsGrass(x,z,y,Math.max(a,b,c,d)-Math.min(a,b,c,d)))return null;
  if(!outsideGardens({id:'hill:grass',x,z,w:0})||trainStops.some(p=>Math.abs(x-p.x)<12&&Math.abs(z-p.z)<12))return null;
  return 'grass';
}
export function groundLevel(x,z) {
  if(inAlps(x,z))return alpineHeight(x,z);
  if(inLicht(x,z))return lichtSurface(x,z)==='canal'?SEA_LEVEL:0;
  // The roadway keeps its engineered grade over the lowered valley bed.
  const top=sampleField(field,x,z);
  if(!ravine || !bridges.some(p=>Math.abs(x-p.x)<56&&Math.abs(z-p.z)<56)) return top;
  return onCountryRoute(x,z,.91) ? top : basinHeight(x,z);
}
export function islandWater(x, z) {
  if(bridgeDeck(x,z))return false;
  if(inAlps(x,z))return alpineWater(x,z);
  if(inLicht(x,z))return lichtSurface(x,z)==='canal';
  if(wall(x,z))return !onSand(x,z);
  return city(x, z) ? pool(x, z) : groundLevel(x, z) < SEA_LEVEL;
}
export function terrainHeight(x, z) {
  if(bridgeDeck(x,z))return deckY(x);
  if(inAlps(x,z))return alpineHeight(x,z);
  if(inLicht(x,z))return lichtSurface(x,z)==='canal'?SEA_LEVEL:0;
  if (city(x, z)) return pool(x, z) ? .116 : cityHeight(x,z);
  if(wall(x,z))return onSand(x,z)?beachHeight(x,z):SEA_LEVEL;
  return Math.max(SEA_LEVEL, groundLevel(x, z));
}
export const surfaceHeight = terrainHeight;

// Cut passes through the hills instead of draping asphalt over summits.
// Smooth the heights *along* the alignment first and blend the verges into
// the hillside. Junctions use the same height whichever road arrives first.
const heights = new Map();
for (const { points, width } of [...countryRoads, ...trails]) {
  const last = points.at(-1);
  const peak = lookouts.find(p=>p.kind==='peak' && p.x===last.x && p.z===last.z);
  let profile = points.map(p => heights.get(p.x + '/' + p.z) ?? Math.max(0, groundLevel(p.x, p.z) * (width < 4 ? .84 : .52)));
  for (let k = 0; k < 45; k++) {
    profile = points.map((p, i) => heights.get(p.x + '/' + p.z) ?? (city(p.x, p.z) ? 0 :
      ((profile[i - 1] ?? profile[i]) + profile[i] * 2 + (profile[i + 1] ?? profile[i])) * .25));
  }
  for (let pass = 0; pass < 2; pass++) {
    const grade = width < 4 ? .33 : .19;
    for (let i = 1; i < profile.length; i++) {
      profile[i] = Math.min(profile[i], profile[i - 1] + grade * dist(points[i - 1], points[i]));
    }
    for (let i = profile.length - 2; i >= 0; i--) {
      profile[i] = Math.min(profile[i], profile[i + 1] + grade * dist(points[i + 1], points[i]));
    }
  }
  if (peak) {
    // Work back from the natural summit, retaining the maximum hiking
    // grade and the exact junction height at the foot of the trail.
    profile[profile.length-1] = groundLevel(last.x,last.z);
    for (let i=profile.length-2;i>0;i--) {
      profile[i]=Math.max(profile[i],profile[i+1]-.33*dist(points[i],points[i+1]));
    }
  }
  for (let i = 0; i < points.length; i++) {
    const p = points[i];
    p.y = profile[i];
    heights.set(p.x + '/' + p.z, p.y);
  }
}
const nearest = new Float32Array(field.length).fill(Infinity);
const verge = field.slice();
for (const { points, width } of [...countryRoads, ...trails]) for (let i = 1; i < points.length; i++) {
  const p = points[i - 1], q = points[i], dx = q.x - p.x, dz = q.z - p.z;
  const a = Math.round(p.x / STEP) * STEP, b = Math.round(p.z / STEP) * STEP;
  for (let x = a - 50; x <= a + 50; x += STEP) for (let z = b - 50; z <= b + 50; z += STEP) {
    if (city(x, z)) continue;
    const j = index(x, z);
    const t = clamp(((x - p.x) * dx + (z - p.z) * dz) / (dx * dx + dz * dz));
    const d = Math.hypot(x - p.x - t * dx, z - p.z - t * dz);
    if (d >= nearest[j] || d > 44 || field[j] < 0 || (width < 4 && nearest[j] <= 13)) continue;
    nearest[j] = d;
    const h = p.y + (q.y - p.y) * t;
    verge[j] = h + (field[j] - h) * smooth((d - 13) / 31);
  }
}
field.set(verge);
// Finish the high path on a crown with a view over the town. A level
// stopping point lets the camera orbit without striking a steep bank.
for (const {x,z,kind} of lookouts) {
  const height = heights.get(x+'/'+z) ?? groundLevel(x,z);
  for (let i=Math.floor(x/STEP)-4;i<=Math.ceil(x/STEP)+4;i++) {
    for (let j=Math.floor(z/STEP)-4;j<=Math.ceil(z/STEP)+4;j++) {
      const d=Math.hypot(i*STEP-x,j*STEP-z);
      const blend=smooth((d-10)/(kind==='peak' ? 28 : 17));
      if (blend>=1) continue;
      const k=index(i*STEP,j*STEP);
      field[k]=height+(field[k]-height)*blend;
    }
  }
}
for (const { x, z } of islandPortals) {
  const nearestRoad = countryRoads.flatMap(r => r.points).sort((a, b) =>
    Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))[0];
  const y = nearestRoad.y + .12 * Math.hypot(x - nearestRoad.x, z - nearestRoad.z);
  for (let i = Math.floor(x / STEP) - 3; i <= Math.ceil(x / STEP) + 3; i++) {
    for (let j = Math.floor(z / STEP) - 3; j <= Math.ceil(z / STEP) + 3; j++) {
      const d = Math.hypot(x - i * STEP, z - j * STEP);
      const k = index(i * STEP, j * STEP);
      if (d < 16 || nearest[k] > 13) field[k] = y + smooth((d - 13) / 21) * (field[k] - y);
    }
  }
}
// Cut terraces into the same height field used by pedestrians, tyres and
// scenery. The surveyed pads are 20 m squares clear of all road surfaces.
for (const b of countryHomes) {
  const road=b.lane[2], entrance=groundLevel(road.x,road.z);
  const slope=Math.min(2,Math.hypot(road.x-b.x,road.z-b.z+10)*.10);
  b.baseY=Math.max(1,Math.min(entrance+slope,Math.max(entrance-slope,groundLevel(b.x,b.z))));
}
// Keep a gentle approach from the last bend to the porch, even where
// an adjacent homestead sits on the next contour.
for(const b of countryHomes) {
  const y=b.baseY;
  for(let i=-20;i<=20;i+=STEP) for(let j=-20;j<=20;j+=STEP) {
    const k=index(b.x+i,b.z+j);
    if(nearest[k]<=14 || field[k]<1) continue;
    field[k]=Math.max(y-2.5,Math.min(y+2.5,field[k]));
  }
}
for(const b of countryHomes) {
  for(let i=-STEP;i<=STEP;i+=STEP) for(let j=-STEP;j<=STEP;j+=STEP)
    field[index(b.x+i,b.z+j)]=b.baseY;
}
// Cut back the banks alongside the new paths. Preserve the surveyed road
// and foundation vertices, including where two neighbouring plots meet.
function blendYards() {
  const fixed=new Set(), banks=new Set();
  for(const b of countryHomes) {
    for(let i=-60;i<=60;i+=STEP) for(let j=-60;j<=60;j+=STEP) {
      const k=index(b.x+i,b.z+j);
      if(Math.max(Math.abs(i),Math.abs(j))<=STEP) fixed.add(k);
      else if(nearest[k]>14 && field[k]>1 && Math.hypot(i,j)<60) banks.add(k);
    }
  }
  for(const k of fixed) banks.delete(k);
  for(let pass=0;pass<4;pass++) for(const k of banks) {
    const low=Math.min(field[k-1],field[k+1],field[k-stride],field[k+stride]);
    field[k]=Math.min(field[k],Math.max(1,low+STEP*.65));
  }
  for(const b of countryHomes) {
    const [,a,c]=b.lane, end=groundLevel(c.x,c.z);
    const dx=c.x-a.x, dz=c.z-a.z;
    for(let i=-50;i<=50;i+=STEP) for(let j=-60;j<=10;j+=STEP) {
      const x=b.x+i,z=b.z+j,k=index(x,z);
      if(!banks.has(k)) continue;
      const t=clamp(((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz));
      const r=Math.hypot(x-a.x-t*dx,z-a.z-t*dz);
      field[k]+=(b.baseY+(end-b.baseY)*t-field[k])*smooth((20-r)/10);
    }
  }
}
blendYards();
// Two dry gullies perpendicular to existing alpine and coastal roads. Keep
// the old surface for the bridge decks and interpolate both with identical
// diagonals so that wheels and deck paint stay on the same plane.
export const bridges=[
  ['Panoramastrasse',227,'Südviadukt',9],
  ['Schiefergrat',31,'Adlerbrücke',13]
].map(([road,index,name,depth])=>{
  const line=countryRoads.find(r=>r.name===road),{x,z}=line.points[index];
  return {name,x,z,depth,line,index,points:line.points.slice(index-4,index+5)};
});
ravine=field.slice();
for(const {x,z,depth,points} of bridges) {
  const a=points[2], b=points[6], len=dist(a,b);
  const dx=(b.x-a.x)/len,dz=(b.z-a.z)/len;
  for(let u=Math.round(x/STEP)-4;u<=Math.round(x/STEP)+4;u++) {
    for(let v=Math.round(z/STEP)-4;v<=Math.round(z/STEP)+4;v++) {
      const t=(u*STEP-x)*dx+(v*STEP-z)*dz;
      const cross=(u*STEP-x)*dz-(v*STEP-z)*dx;
      const depression=smooth((21-Math.abs(t))/15)*smooth((36-Math.abs(cross))/17);
      const k=index(u*STEP,v*STEP);
      ravine[k]=Math.min(field[k],Math.max(.9,field[k]-depth*depression));
    }
  }
}
// Shape the elevated viaduct with a maximum 6% ramp and continuous clearance.
for (const p of railLine) {
  // Keep the road camera below the deck, including on long buses.
  const viaduct=p.s>=trainStops[5].track.s-32&&p.x<=1&&p.z<=393;
  // The KAI skywalk crosses the northbound track at y=15.4. Allow
  // pedestrian headroom beneath the rail deck and its steel lip.
  const skywalk=p.x===0&&p.z>=90&&p.z<=115;
  p.y=Math.max(skywalk?19:viaduct?12.8:6.6,groundLevel(p.x,p.z)+6.6);
}
const platforms = trainStops.map(stop => railLine.filter(p => {
  const d = mod(p.s-stop.track.s+length*.5,length)-length*.5;
  return d >= -24 && d <= 10;
}));
for (let pass = 0; pass < 4; pass++) {
  for (const platform of platforms) {
    const flat = Math.max(...platform.map(p => p.y));
    for (const p of platform) p.y = flat;
  }
  for (let i = 1; i < railLine.length; i++) {
    const a = railLine[i - 1], b = railLine[i];
    b.y = Math.max(b.y, a.y - (b.s - a.s) * .06);
  }
  for (let i = railLine.length - 1; i > 0; i--) {
    const a = railLine[i - 1], b = railLine[i];
    a.y = Math.max(a.y, b.y - (b.s - a.s) * .06);
  }
  railLine[0].y = railLine.at(-1).y = Math.max(railLine[0].y, railLine.at(-1).y);
}

// Keep the central carriageways and paths unobstructed under the viaduct.
// Underpasses on the quays use a longer span than the open countryside.
const fixtures = new Map();
function fixture(p) {
  const k = key(p.x,p.z);
  if (!fixtures.has(k)) fixtures.set(k,[]);
  fixtures.get(k).push(p);
}
// Mesh strips meet on a shared cross-section through each bend. A per-span
// normal would cut across the lane on one side and leave a gap on the other.
export function roadSection(line, i) {
  const p = line[i], a = line[i - 1] ?? p, b = line[i + 1] ?? p;
  const angle = Math.atan2(b.x - a.x, b.z - a.z);
  const c = Math.cos(angle), s = Math.sin(angle);
  return (side, ahead = 0) => ({ x: p.x + c * side + s * ahead, z: p.z - s * side + c * ahead });
}
export const railOffset = line => line.width/2+.32;
for(const span of bridges) {
  const {points,line}=span;
  for(let j=0;j<points.length-1;j++) {
    const start=span.index-4+j;
    const l=roadSection(line.points,start),r=roadSection(line.points,start+1);
    // Keep the original centreline count, order and IDs in saved worlds.
    const pieces=Math.ceil(dist(points[j],points[j+1])/.85);
    for(const side of [-1,1]) {
      const d=railOffset(line)*side,a=l(d),b=r(d);
      for(let k=0;k<pieces;k++) {
        const t=(k+.5)/pieces,x=a.x+(b.x-a.x)*t,z=a.z+(b.z-a.z)*t;
        fixture({id:['guard',span.index,j,side,k].join(':'),kind:'guardrail',x,z,w:.74,d:.74,h:1.12});
      }
    }
  }
}
for (let i=0; i<railLine.length-1; i+=5) {
  const p = railLine[i], {x,z} = p;
  // A longer bridge span keeps the tide survey channel clear for boats.
  if(x< -300&&x> -320&&Math.abs(z)<8){
    // Span both driving lanes instead of planting a rail column in the road.
    for(const side of [-1,1])fixture({id:'harbor-pier:'+side,kind:'railPier',x,z:side*8,
      y:SEA_LEVEL,w:1.3,d:1.3,h:p.y-SEA_LEVEL-1,beam:side===1?'z':null});
    continue;
  }
  if (x < -270 && z > 160 && z < 190) continue;
  if (city(x,z) && (z < 410 || z > 413 || Math.abs(x-Math.round(x/60)*60) < 10)) continue;
  if (onCountryRoute(x,z,3,'paths') || trainStops.some(stop => dist(stop,p)<10)) continue;
  const y = terrainHeight(x,z);
  fixture({ id:'pier:'+i,kind:'railPier',x,y,z,w:1.48,d:1.48,h:p.y-y-1 });
}
// Crossheads span the roadway. Only the two pavement columns collide.
for(const [x,z] of [[-220,60],[-90,60],[0,145],[0,270],[0,326],[0,390]]){
  const deck=railLine.reduce((a,b)=>dist(a,{x,z})<dist(b,{x,z})?a:b);
  for(const side of [-1,1]){
    const u=x?x:side*8,v=x?z+side*8:z;
    fixture({id:'viaduct:'+x+':'+z+':'+side,kind:'railPier',x:u,z:v,y:0,w:.81,d:.81,
      h:deck.y-1.05,beam:side===1?(x?'z':'x'):null});
  }
}
export function liftFor(stop) {
  const vertical = Math.abs(stop.track.x-stop.x) > Math.abs(stop.track.z-stop.z);
  const shift = stop.id === 'rail-harbour' || stop.id === 'rail-central' ? 3.12 : -3.12;
  return { x:stop.x+(vertical ? 0 : shift), z: stop.z+(vertical ? shift : 0) };
}
for (const stop of trainStops) {
  const {x,z} = liftFor(stop);
  fixture({ id:'lift:'+stop.id,kind:'railLift',x,z,w:2.58,d:2.58,h:stop.track.y-terrainHeight(x,z)+3.2 });
}
export const railFixtures = (cx,cz) => fixtures.get(key(cx*60,cz*60)) ?? [];

// A single deterministic list supplies both the physics and scenery chunks.
// No trunk may grow through an access trail, a platform, or a portal.
export function hillsideProps(cx, cz) {
  const props = [...railFixtures(cx,cz)];
  // Keep the centre of each bay free to walk straight onto the waiting
  // Jetski. Furniture is solid and shares the usual spatial index.
  for(const [i,bay] of surfBays.entries()){
    if(Math.abs(bay.x-cx*60-30)>68||Math.abs(bay.z-cz*60-30)>68)continue;
    const u=Math.sin(bay.heading),v=Math.cos(bay.heading);
    const stand=(kind,distance,side,w,d,h,n)=>{
      const x=bay.x-u*distance-v*side,z=bay.z-v*distance+u*side;
      if(Math.floor(x/60)!==cx||Math.floor(z/60)!==cz)return;
      const y=terrainHeight(x,z);
      if(y<SEA_LEVEL+.14||y>2.02||onCountryRoute(x,z,2,true))return;
      if(Math.max(Math.abs(y-terrainHeight(x+1,z)),Math.abs(y-terrainHeight(x,z+1)))>.25)return;
      props.push({id:'surf:'+i+':'+n,kind,x,y,z,w,d,h,n:i+n,surf:true});
    };
    stand('redFlag',7,-3,.15,.15,2.74,0);
    stand('lookoutBox',15,7,3.22,3.3,4.88,1);
    for(let k=0;k<8;k++){
      const flank=(3.5-k)*6.8;
      stand('seaPalm',19+Math.sin(k)*3,flank,.57,.57,4.38,k+2);
      if(k!==3&&k!==4)stand('parasol',10+Math.cos(k)*1.7,flank,.16,.16,2.52,k+10);
    }
  }
  for (const site of lookouts) {
    const x=site.x-3.8,z=site.z+1.84;
    if (Math.floor(x/60)!==cx || Math.floor(z/60)!==cz) continue;
    props.push({id:'flag:'+site.id,kind:'flag',forest:site.kind==='forest',x,y:terrainHeight(x,z),z,w:1.34,d:1.34,h:5.38});
  }
  let seed = Math.imul(cx + 39, 471121) ^ Math.imul(cz + 23, 58967);
  const random = () => ((seed = Math.imul(1664525, seed) + 1013904223 >>> 0) / 4294967296);
  // Keep the original seed sequence and ids so saved tree damage survives.
  // The denser stands flank the passes, leaving open meadows between them.
  const pinewood = cx >= 10 && cx <= 11 && cz >= 4 && cz <= 7;
  const pass = cx >= 2 && cx <= 5 && cz >= 8 && cz <= 10;
  const count = 5 + Math.floor(13 * random()) + (pinewood ? 12 : pass ? 7 : 2);
  for (let i = 0; i < count; i++) {
    const x = cx * 60 + 2 + random() * 56, z = cz * 60 + 2 + random() * 56;
    const y = terrainHeight(x, z);
    if (y < 1.7 || bridgeDeck(x,z) || reservedOuter(x,z) || onCountryRoute(x, z, 4, true) || lookouts.some(p=>Math.hypot(x-p.x,z-p.z)<4) ||
      islandPortals.some(p => Math.hypot(x - p.x, z - p.z) < 12) ||
      trainStops.some(p => Math.hypot(x - p.x, z - p.z) < 15)) continue;
    const type = random();
    const kind = y > 86 || type < .12 ? 'rock' : type < .27 ? 'shrub' :
      y > 21 || type < .6 ? 'fir' : type < .77 ? 'poplar' : 'oak';
    const rock = kind === 'rock', shrub = kind === 'shrub';
    const h = rock ? 1 + random() * 3 : shrub ? 1.2 : 5.3 + random() * 6.8;
    const w = rock ? h * 1.35 : shrub ? 1.2 : .52;
    if (props.some(p => Math.hypot(p.x - x, p.z - z) < (w + p.w) / 2 + 2)) continue;
    props.push({ id: 'hill:' + cx + ':' + cz + ':' + i, kind, x, y, z, w, d: w, h });
  }
  // A darker evergreen edge frames the Wildwechsel tracks. These use the
  // same solid trunks, regrowth and streaming rules as the rest of the pass.
  if(cx===5&&(cz===9||cz===10)){
    const firs=cz===9?[[343,569,8],[332,566,11],[341,598,9]]:
      [[355,601,8],[344,608,9],[343,614,12],[344,619,7],[348,623,11],[356,619,10],[357,612,8],[340,622,9],[343,633,12]];
    for(const [x,z,h] of firs)props.push({id:'hill:'+cx+':'+cz+':fir-'+x+'-'+z,kind:'fir',x,y:terrainHeight(x,z),z,w:.52,d:.52,h});
  }
  for (const p of islandPortals) {
    if (Math.floor(p.x / 60) !== cx || Math.floor((p.z + 5) / 60) !== cz) continue;
    props.push({ id: 'mouth:' + p.id, kind: p.id, x: p.x, z: p.z + 5, y: terrainHeight(p.x,p.z),
      w: 10, d: 6, h: 6.5 });
  }
  return props;
}

