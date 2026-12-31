import { APARTMENT_IDS, BLOCK, HOME_ID, berths, buildingFor, civicSites, cityRoadWidth, districtFor, gardenWalk, greenJunction, greenLink, isCityFringe, propsFor, publicSpaceFor, shopTrade as tradeFor, waterways } from './map.mjs';
import { highStreet } from './high-street.mjs';
import { SURFACE, tagSurface } from './surface-detail.mjs';
import { gateWidth, gateHeight } from './warehouse.mjs';
import { portals, bookShelf } from './premises.mjs';
import { curbInlet } from './underworks.mjs';
import { canopy, lathe } from './canopy.mjs';
import {hillsidePlot, terrainHeight} from './island.mjs';

// Static scenery shares the block's vertex-colour batch. Each silhouette survives
// the distance cut, small lettering and surface details only appear up close.
import {auditorium,aisle,cinemaSeat} from './projection.mjs';
import { branchAt } from './bank-branches.mjs';
import { airwalk } from './outer-islands.mjs';
const ink = 0x30344c, cream = 0xffe4b6, rust = 0xb85647, gold = 0xffbb4d;
const sea = 0x27818b, mint = 0x92d6be, teal = 0x286270, steel = 0x7c91a0;
const accents = [0x9a6277, 0xcd6550, 0x397485, 0x729458, 0x526693, 0x9e614f];
const letters = {
  A: '25755', B: '65656', C: '34443', D: '65556', E: '74647', F: '74644',
  G: '34553', H: '55755', I: '72227', J: '11152', K: '55655', L: '44447',
  M: [17,27,21,17,17], N: [17,25,21,19,17], O: '25552', P: '65644', Q: '25573', R: '65655',
  S: '34216', T: '72222', U: '55557', V: '55552', W: [17,17,21,21,10], X: '55255',
  Y: '55222', Z: '71247', '0': '75557', '1': '26227', '2': '71247', '7': '71122',
  '3': '71717', '4':'55711', '5':'74717', '6':'74757', '8':'75757', '9':'75717',
  '!': '22202', ' ': '00000'
};

function panel(g, x, y, z, w, h, color, top = color) {
  const l = x - w / 2, r = x + w / 2;
  g.quad([l, y, z], [r, y, z], [r, y + h, z], [l, y + h, z], color, top);
}

export function sign(g, x, y, z, text, cell, color, side = -1) {
  // Looking along +Z, screen right is -X. Merge runs on each scanline.
  // M, N and W need five columns for their diagonals. Fit the entire
  // word in its old panel so the same signs still clear frames and trim.
  const units=text.length*4-1;
  let width=units;
  for(const ch of text)if(Array.isArray(letters[ch]))width+=2;
  const step=cell*units/width;
  let left=-width*.5;
  for (const ch of text) {
    const glyph=letters[ch],columns=Array.isArray(glyph)?5:3,mask=1<<(columns-1);
    for (let row = 0; row < 5; row++) {
      const bits = Number(glyph[row]);
      for (let i = 0; i < columns; i++) {
        if (!(bits & (mask >> i))) continue;
        const from = i;
        while (i+1<columns && bits & (mask >> (i + 1))) i++;
        panel(g, x + side * (left + (from + i + 1) / 2) * step, y + (4 - row) * cell,
          z, step * (i - from + 1), cell, color);
      }
    }
    left += columns+1;
  }
}

function water(g, x, z, w, d, detail) {
  g.floor(x, 0.112, z, w, d, sea);
  g.floor(x, 0.116, z, w - 1.1, d - 1.1, 0x317383);
  if (!detail) return;
  for (let i = 0; i < 21; i++) {
    g.floor(x + (i * 17 % 29 / 29 - 0.5) * (w - 4), 0.122,
      z + (i * 13 % 23 / 23 - 0.5) * (d - 3), 0.4 + i % 3, 0.16, i % 3 ? 0x559899 : mint);
  }
}

function runway(g, cx, x, detail) {
  // Separate the grass and asphalt. A four-millimetre overlap flickered
  // badly at oblique viewing angles with a small mobile depth buffer.
  g.floor(x, 0.106, -390, 60, 26, 0x555765);
  // The north-side access road straddles the tile seam. Keep the airport
  // half on tarmac all the way to the check-in, clear of the grass verge.
  const lane=cityRoadWidth(cx,-6,true)*.5;
  for (const s of [-1, 1]) {
    const strip=s===1?17-lane:17;
    g.floor(x, 0.106, -390 + s * (13+strip*.5), 60, strip, 0x7c9472);
    g.floor(x, 0.145, -390 + s * 11.5, 60, 0.42, cream);
    g.floor(x + s * 15, 0.145, -390, 10, 0.55, cream);
    if (detail) for (let i = -25; i < 30; i += 10) {
      g.floor(x + i, 0.148, -390 + s * 12.2, 0.66, 0.68, gold);
    }
  }
  if(lane){
    g.floor(x,.02,airwalk.z-lane*.5,60,lane,0x4a4959);
    g.floor(x,.04,airwalk.z-lane+.42,46,.13,0xbba298);
  }
  if (cx === 0 || cx === 5) {
    const edge = cx === 0 ? 10 : 350;
    for (let i = -9; i <= 9; i += 2) g.floor(edge, 0.145, -390 + i, 7, 1, cream);
  }
}

// Flat, cut-corner ellipses take three quads and work even on small screens.
function oval(g, x, y, z, w, d, color) {
  const a = w / 2, b = d / 2;
  g.floor(x, y, z, w, d * 0.52, color);
  for (const s of [-1, 1]) {
    const v = z + s * b, u = z + s * b * 0.52;
    g.quad([x - a, y, u], [x + a, y, u], [x + a * 0.54, y, v], [x - a * 0.54, y, v], color);
  }
}

function ring(g, x, y, z, r, width, color, start = 0, sweep = Math.PI * 2) {
  const steps = Math.ceil(sweep * 3.8);
  const point = (a, radius) => [x + Math.cos(a) * radius, y, z + Math.sin(a) * radius];
  for (let i = 0; i < steps; i++) {
    const a = start + i * sweep / steps, b = start + (i + 1) * sweep / steps;
    g.quad(point(a, r), point(b, r), point(b, r - width), point(a, r - width), color);
  }
}

// Deterministic patches of mown turf. Little tufts and buds are ankle-high,
// passable detail. Clipping to a parcel keeps them off paths and courts.
function garden(g, x, z, w, d, count) {
  let seed = (x * 7919 + z * 3331) | 0;
  const rand = () => ((seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296);
  for (let i = 0; i < count; i++) {
    const u = x + (rand() - 0.5) * (w - 1.6), v = z + (rand() - 0.5) * (d - 1.2);
    const flower = i % 4 === 0;
    const y = 0.114 + (i % 5) * 0.001;
    g.floor(u, y, v, 0.4 + rand(), 0.19 + rand() * 0.41, i % 2 ? 0x668850 : 0x869f5f);
    g.floor(u - 0.28, y + 0.006, v + 0.18, 0.41, 0.24, 0x658354);
    if (i % 3 && !flower) continue;
    for (const s of [-1, 1]) {
      const a = u + s * 0.09, b = a + s * 0.13, h = 0.21 + rand() * 0.13;
      g.quad([a - 0.06, 0.12, v], [a + 0.06, 0.12, v], [b + 0.06, h, v + 0.08],
        [b - 0.06, h, v + 0.08], 0x446c46, 0xafc967);
      if (flower) g.floor(b, h + 0.01, v + 0.08, 0.14, 0.14, [gold, 0xff946b, cream][i % 3]);
    }
  }
}

const shrubShape = [[0, .62, 0], [.38, 1, 1], [.84, .70, 2], [1, 0, 3]];
const shrubColors = [
  [0x284b48, 0x4b7d56, 0x749450, 0x9bb460],
  [0x284f53, 0x46775f, 0x709a6a, 0xa0b778]
];

function gardenShrubs(g, x, z, pocketWidth, pocketDepth, seed) {
  const horizontal = pocketWidth >= pocketDepth;
  for (const side of [-1, 1]) {
    const u = x + (horizontal ? side * pocketWidth * .27 : .29 * side);
    const v = z + (horizontal ? .31 * side : side * pocketDepth * .27);
    const turn = seed + .9 * side;
    const height = .46 + .22 * (Math.sin(turn) * .5 + .5);
    const width = .46 + .08 * side;
    lathe(g, u, .105, v, height, width, turn, 5,
      shrubShape, shrubColors[side < 0 ? 0 : 1], .095 * side, .17);
    for (const blade of [-1, 1]) {
      const a = turn + blade * 1.26, dx = Math.cos(a), dz = Math.sin(a);
      const x = u + .08 * side + dx * width * .47, z = v + dz * width * .47;
      const y = .105 + height * .87;
      g.quad([x - dz * .070, y - .025, z + dx * .070],
        [x + dx * .13, y + .035, z + dz * .13],
        [x + dz * .07, y + .082, z - dx * .07],
        [x - dx * .085, y + .025, z - dz * .085],
        0x779958, 0xc0bc6d);
    }
  }
}

function promenade(g, cx, cz) {
  if (cx === 0 && cz === -1) {
    for (const side of [-1, 1]) {
      garden(g, 19, -42 + side * 6.6, 20, 7.6, 39);
      garden(g, 43, -42 + side * 6.6, 16, 7.6, 30);
      g.floor(30, 0.119, -42 + side * 2.31, 43, 0.17, 0xb58a62);
      g.floor(32 + side * 2.45, 0.121, -42, 0.17, 21, 0xb58a62);
    }
    // Reset the crossing and pick out the fountain inlaid paving.
    g.floor(32, 0.124, -42, 5.1, 4.72, 0xe4bb89);
    for (let i = 0; i < 21; i++) {
      g.floor(10 + i * 2, 0.127, -42, 0.047, 4.5, 0xd2a376);
      g.floor(10.7 + i * 2, 0.128, -42 + i * 7 % 4 - 1.5, 0.42, 0.13, 0xeec995);
    }
    g.floor(32, 0.13, -42, 6, 6, 0xc69572);
    ring(g, 32, 0.136, -42, 3.72, 0.18, cream);
  }
  if (cz === 6 && cx >= 2 && cx <= 4) {
    const x = cx * BLOCK + 30;
    for (const s of [-1, 1]) {
      if (cx === 2) garden(g, x, 390 + s * 17, 41, 7, 48);
      if (cx === 3) garden(g, 205, 392 + s * 17, 32, 5, 32);
      if (cx === 4) {
        garden(g, 270 + s * 12, 377, 17, 17, 70);
        garden(g, 270 + s * 18, 401, 6, 18, 24);
      }
    }
  }
  if (cz === 7 && (cx === -5 || cx === -4)) {
    const x = cx === -5 ? -255 : -210;
    for (let i = 0; i < 82; i++) {
      const u = x + (i * 13 % 73 / 73 - 0.5) * (cx === -5 ? 24 : 53);
      const v = 422 + (i * 31 % 113) * 0.48;
      g.floor(u, 0.113, v, 0.26 + i % 5 * 0.22, 0.16, i % 3 ? 0xe7ad72 : 0xffda92);
      if (i % 3 === 0) g.floor(u + 0.3, 0.114, v + 0.2, 0.35, 0.12, cream);
    }
    if (cx === -5) for (let i = 0; i < 17; i++) {
      const z = 424 + 3.1 * i;
      for (const s of [-1, 1]) oval(g, -255 + 1.4 * Math.sin(i * 0.7) + s * 0.18, 0.119,
        z + s * 0.42, 0.21, 0.39, 0xc79066);
    }
  }
}

// One ground plan supplies both distance levels. Keep the large colour fields
// and paths in the distance, add only small surface marks on approach.
function drawCommon(g, plan, detail) {
  const { x, z, w, d, kind } = plan;
  const pad = (dx, dz, width, depth, color, height = 0.101) =>
    g.floor(x + dx, height, z + dz, width, depth, color);
  const turf = {orchard:0x81a65c,coast:0x709777,alpine:0x538565,market:0x819957}[plan.theme]
    ?? (kind === 'grove' ? 0x659358 : 0x80a065);
  const start = g.colors?.length;
  pad(0, 0, w, d, kind === 'wharf' ? 0x82767a : turf, 0.096);
  if (kind !== 'wharf') tagSurface(g, start, SURFACE.turf);
  if (kind === 'wharf') {
    pad(0, 0, 8, 24, 0x666372);
    for (const s of [-1, 1]) {
      pad(s * 4, 0, 0.18, 24, gold, 0.105);
      pad(s * 13, -s * 3, 12, 12, 0x64596a);
      if (detail) for (let i = 0; i < 7; i++) {
        pad(s * (6 + i * 2), s * 9, 0.84, 1.45, i % 2 ? ink : gold);
      }
    }
  } else if (kind === 'square') {
    pad(0, 0, 44, 6, 0xd9af8d);
    pad(0, 0, 19, 24, 0xbe826c, 0.104);
    oval(g, x, 0.108, z, 16, 16, 0xeac294);
    oval(g, x, 0.111, z, 13, 13, 0xbc846b);
    oval(g, x, 0.113, z, 11.6, 11.6, 0xeac294);
    if (detail) {
      ring(g, x, 0.123, z, 5.2, 0.16, cream);
      for (let i = -8; i <= 8; i++) pad(i * 1.12, 0, 0.042, 24, 0xaf7864, 0.106);
    }
  } else if (kind === 'play') {
    pad(-10, 3, 9, 12, 0xffc177);
    pad(11.5, -4, 16, 8, 0xb85f57);
    pad(0, 0, 4, 24, 0xe4bd8a);
    if (detail) {
      oval(g, x - 10, 0.108, z + 4, 7, 6, 0xdba05f);
      for (let i = -4; i <= 4; i++) {
        const color = [teal, rust, gold][(i + 4) % 3];
        pad(i % 2 * 0.55, i * 1.54, 1.27, 1.28, color, 0.109);
        pad(i % 2 * 0.55, i * 1.54, 0.95, 0.94, cream, 0.113);
      }
    }
  } else if (kind === 'bazaar') {
    pad(0, 0, 36, 17, 0xbe775f);
    pad(0, 0, 44, 5, 0xe4af76, 0.106);
    if (detail) {
      for (let i = -10; i <= 10; i++) pad(i * 1.7, 0, 0.06, 17, 0x9e5a51, 0.104);
      for (const s of [-1, 1]) pad(0, s * 2.4, 44, 0.16, cream, 0.107);
    }
  } else if (kind === 'court') {
    pad(0, 0, 6, 44, 0xdfb298);
    pad(0, 0, 20, 5, 0xdba47c, 0.103);
    oval(g, x, 0.108, z, 10, 10, 0xad6e5d);
    oval(g, x, 0.111, z, 8.6, 8.6, 0xe0b089);
    if (detail) for (const s of [-1, 1]) garden(g, x + s * 6.6, z, 6, 40, 28);
  } else {
    const path=plan.theme==='market'?0xc88564:plan.theme==='coast'?0xe0c192:0xc5ab7a;
    const crossZ=plan.crossZ ?? z;
    pad(0, crossZ-z, w, 3.5, path);
    pad(0, 0, 3.5, d, path, 0.104);
    if (plan.theme) {
      oval(g,x,.106,crossZ,7,7,path);
      if (detail) {
        ring(g,x,.109,crossZ,3.05,.16,cream);
        for (const s of [-1,1]) {
          if (plan.theme==='market') {
            for (let i=0;i<7;i++) pad(i-3,s*1.18,.75,.41,i%2?gold:cream,.112);
          } else if (plan.theme==='coast') {
            for (let i=0;i<8;i++) pad(s*(3.7+i*.8),0,.73,3.45,0xb88c61,.112);
          } else {
            oval(g,x+s*6,.108,z-s*6,6,5,plan.theme==='alpine'?0x446e53:0x709652);
          }
        }
      }
    }
    if (detail) for (const s of [-1, 1]) for (const t of [-1, 1]) {
      const patches = greenJunction(Math.floor(x/BLOCK),Math.floor(z/BLOCK)) ? 8 : 12;
      garden(g,x+s*(w/4+1),(z+crossZ)/2+t*(d/4+1),w/2-3,d/2-3+t*(z-crossZ),patches);
    }
  }
}

export function drawDistrict(g, cx, cz, detail) {
  if (cx < -5) return;
  const x = cx * BLOCK + 30, z = cz * BLOCK + 30;
  if (isCityFringe(cx,cz)) {
    const rise=hillsidePlot(cx,cz);
    if(rise) {
      // Neighbouring faces share their slope colour. Fade to the actual
      // lawn tint at the foot of the hill, including the cut-outs for paths.
      const start=g.colors?.length;
      const v=(i,j)=>[x-20+i*5,.094+rise[i+9*j],z-20+j*5];
      const colors=new Uint32Array(81);
      for(let j=0;j<=8;j++)for(let i=0;i<=8;i++){
        const k=i+j*9, w=Math.min(1,rise[k]*1.4);
        const slope=w ? (rise[k-1]-rise[k+1])*.42+(rise[k+9]-rise[k-9])*.25 : 0;
        const light=Math.max(-18,Math.min(24,12*slope))*w;
        const sun=w*Math.max(0,Math.sin((x+z-40+5*(i+j))*.052)-.6);
        colors[k]=Math.round(100+light+sun*76)<<16 | Math.round(135+light*.7+sun*23)<<8 | Math.round(78+light*.33);
      }
      for(let j=0;j<8;j++) for(let i=0;i<8;i++){
        const a=v(i,j),b=v(i+1,j),c=v(i+1,j+1),d=v(i,j+1);
        if(Math.max(a[1],b[1],c[1],d[1])<.095) continue;
        const k=i+9*j;
        g.quad(a,b,c,d,colors[k],colors[k+9]);
        if(g.colors){
          const n=g.colors.length;
          for(const [m,rgb] of [[n-12,colors[k+1]],[n-8,colors[k+10]]]){
            g.colors[m]=rgb>>16;g.colors[m+1]=rgb>>8&255;g.colors[m+2]=rgb&255;
          }
        }
      }
      tagSurface(g,start,SURFACE.turf);
    }
    if(cx===4 && cz===5) {
      oval(g,260,.097,338,30,19,0xc39064);
      oval(g,260,.099,338,27,16,0xe2bb83);
      g.floor(260,.105,330,3.2,13,0xaf5853);
      for(const s of [-1,1]) g.floor(260+s*1.42,.112,330,.15,13,gold);
      for(let i=-5;i<=5;i++) {
        const y=4.18+.06*i*i;
        const bulbX=260+i*1.77;
        if(i!==5) panel(g,bulbX+.88,y,333,1.78,.08,ink);
        (g.lights||g).box(bulbX,y-.31,333,.26,.35,.26,i%2?cream:gold);
      }
    }
    // Soft clearings around the actual tree colliders. The old city slab
    // and frontage lines must not appear in either level of detail.
    for (const p of propsFor(cx,cz)) {
      if (p.kind!=='tree' || Math.abs(x-p.x)>21 || Math.abs(z-p.z)>21) continue;
      if(rise&&terrainHeight(p.x,p.z)>.01) continue;
      const edge=Math.min(p.x+270,30-Math.abs(x-p.x),30-Math.abs(z-p.z));
      const radius=Math.min(7,edge-2);
      if (radius<2) continue;
      const dry=Math.sin(p.x*.035+p.z*.081)>.43;
      oval(g,p.x,.083,p.z,radius*1.95,radius*1.47,dry?0x9d8c5d:0x537849);
      if (detail) garden(g,p.x,p.z,radius*1.6,radius*1.3,4);
    }
    return;
  }
  const district = districtFor(cx, cz);
  const plan = publicSpaceFor(cx, cz);
  if (plan && plan.kind !== 'garden') drawCommon(g, plan, detail);
  if (detail) promenade(g, cx, cz);
  const floor = (x, z, w, d, color, y = 0.103) => g.floor(x, y, z, w, d, color);
  if (district === 'airfield') {
    if (cz === -7) return runway(g, cx, x, detail);
    // Limit apron paving to the actual curb. The old slab painted over
    // the streets and the city-facing half of each pedestrian crossing.
    const west=cityRoadWidth(cx,cz,false)*.5, east=cityRoadWidth(cx+1,cz,false)*.5;
    const inset=x+(west-east)/2, width=60-west-east-.25;
    floor(inset,-330,width,48.8,0x898993);
    floor(inset,-349,width,.35,gold,.134);
    floor(inset,-352,width,3.8,0x516470,.122);
    for(let j=0;j<5;j++) floor(inset-20+j*10,-352,4,.18,cream,.136);
    if(Math.abs(x-airwalk.x)<30){
      const {x:axis,z:road,w}=airwalk;
      for(let i=-4;i<=4;i++)floor(axis,road+i*1.11,w,.57,0xffdf94,.062);
      // The airport bus pad borders this strip. Keep its H unobscured.
      const path=axis-.28;
      floor(path,road+14.05,2.12,17.32,0x50576a,.16);
      floor(axis,road-6.52,w,2.29,0x727986,.18);
      for(const side of [-1,1]){
        floor(path+side*.98,road+14.1,.075,17.1,mint,.18);
        for(let j=8;j<23;j+=3)floor(path+side*.81,road+j,.16,.47,cream,.18);
      }
    }
    if(cx<5) {
      floor(inset,-309,width,6.8,0xb5b09f,.124);
      for(let i=-2;i<=2;i++) {
        floor(inset+i*9,-309,.13,6.6,cream,.137);
        floor(inset+i*9+2,-306.4,3.9,.18,i%2?cream:gold,.137);
      }
    }
    if(cx%2) {
      const u=x-30;
      for(const s of [-1,1]) {
        floor(u+s*4.08,-330,.19,34,gold,.128);
        floor(u+s*5.06,-330,.35,34,0xf6d88f,.129);
      }
      for(const [s,v] of [[1,-343],[-1,-316]]) {
        const a=u+s*2.2;
        floor(a,v,.35,3.14,cream,.123);
        g.quad([a-1,.126,v+s],[a+1,.126,v+s],[a,.126,v+s*2.55],[a,.126,v+s*2.55],cream);
      }
    }
    if (cx === 5) {
      const { x, z } = berths.helicopter;
      floor(x, z, 20, 20, ink, 0.113);
      floor(x, z, 18, 18, gold, 0.116);
      floor(x, z, 17, 17, 0x485568, 0.12);
      floor(x, z, 8, 1.8, cream, 0.125);
      for (const s of [-1, 1]) floor(x + s * 4, z, 1.8, 11, cream, 0.125);
    }
  } else if (district === 'base') {
    floor(x, z, 60, 60, 0x7c816c);
    floor(x, -310 + (cz === -7 ? -80 : -20), 42, 28, 0x737379, 0.111);
    if (cz === -6) {
      floor(cx === 6 ? 417 : 423, -330, 6, 60, 0x565462, 0.111);
      for (let i = 0; i < 5; i++) floor(cx === 6 ? 414.6 + i * 1.2 : 420.6 + i * 1.2, -310,
        0.7, 1.2, gold, 0.122);
    }
  } else if (district === 'beach') {
    if (cx === -5) {
      floor(-255, z, 30, 60, 0xf5c682);
      for (let i = 0; i < 12; i++) {
        const width = [1.7, 2.5, 1.3, 0.7, 1.5][i % 5];
        floor(-270 + width / 2, z - 27.5 + i * 5, width, 5, 0xffdf9f, 0.111);
      }
      if (cz === 7) {
        for (let i = 0; i < 47; i++) floor(-269.75 + i * 0.55, 440, 0.53, 3.9, i % 3 ? 0x996453 : 0xa47159, 0.122);
        for (const s of [-1,1]) floor(-257,440+s*1.78,25.8,.15,cream,.128);
        for (const x of [-261, -254]) floor(x, 453, 1.1, 2.25, x === -261 ? rust : teal, 0.12);
      }
    } else floor(x, z, 60, 60, cz === 6 ? 0x9c8980 : 0xe7be88);
    if (cx===-4 && cz===7) {
      floor(-240,450,8.6,60,0x806d65,.13);
      floor(-210,420,60,8.6,0x806d65,.131);
      for (const s of [-1,1]) {
        floor(-240+s*3.98,452, .2,56,cream,.142);
        floor(-210,420+s*3.98,52,.2,cream,.142);
      }
      for (let i=0;i<7;i++) {
        floor(-240,428+i*7.5,.16,3.7,gold,.139);
        floor(-232+i*7.5,420,3.7,.16,gold,.139);
      }
    }
    if (cz === 6) water(g, cx === -5 ? -255 : -222.5, waterways[1].z, cx === -5 ? 30 : 35, 17, detail);
  } else if (district === 'park') {
    // One lawn spans the sports court, playground and lily pond. The two
    // cross-block paths meet at the exact same elevation on either side.
    const west = cx === 2 ? 6 : 0, east = cx === 4 ? 6 : 0;
    const start = g.colors?.length;
    floor(x+(west-east)/2,z,60-west-east,48,0x78955d,.096);
    tagSurface(g, start, SURFACE.turf);
    for (const s of [-1,1]) for (let a=x-30+west; a<x+30-east; a+=3) {
      const edge = (u,v) => [u,.126,gardenWalk(u,s)+v*s];
      g.quad(edge(a,-1.53),edge(a,1.53),edge(a+3,1.53),edge(a+3,-1.53),0xe2ba84);
      if (detail) g.quad(edge(a,1.53),edge(a,1.7),edge(a+3,1.7),edge(a+3,1.53),0xb58660);
    }
    if (cx === 2) {
      floor(x, z, 39, 25, rust, 0.11);
      floor(x, z, 37, 23, cream, 0.113);
      for (const s of [-1, 1]) {
        floor(x + 9.2 * s, z, 18, 22.35, teal, 0.116);
        floor(x + 14.5 * s, z, 7, 8, 0xdb8057, 0.12);
      }
      oval(g, x, 0.123, z, 6, 6, cream);
      oval(g, x, 0.126, z, 5.4, 5.4, 0xdb8057);
      if (detail) for (const s of [-1, 1]) {
        ring(g, x + s * 11, 0.13, z, 3.7, 0.19, cream);
        ring(g, x + s * 16, 0.131, z, 8.5, 0.2, cream, s > 0 ? Math.PI / 2 : -Math.PI / 2, Math.PI);
        for (let i = -4; i <= 4; i++) floor(x + s * 6, z + i * 2.24, 0.48, 0.085, 0x44777a, 0.127);
      }
    } else if (cx === 3) {
      floor(205, 392, 26, 28, 0xe7b976, 0.111);
      floor(205, 386, 23, 9, 0xb96357, 0.118);
    } else {
      floor(270, 380, 4, 25, 0xe3bf92, 0.11);
      floor(270, 389, 38, 4, 0xe3bf92, 0.111);
      water(g, 270, 401, 28, 18, detail);
      for (let i = 0; i < 9; i++) floor(259 + i * 0.85, 395 + i % 4, 0.7, 0.7, 0x799858, 0.126);
    }
  } else if (cx === 0 && cz === -1) {
    const start = g.colors?.length;
    floor(30, -41, 43, 21, 0x75925a);
    tagSurface(g, start, SURFACE.turf);
    floor(30, -42, 43, 4.7, 0xe4bb89, 0.109);
    floor(32, -42, 5, 22, 0xe4bb89, 0.11);
  } else if (cx === 1 && cz === 6) {
    floor(x,406,44,12,0xb99f88);
    floor(x,401,44,.36,gold,.117);
  } else if (cx === 6 && cz === 6) {
    floor(x, z, 44, 44, 0xaf845f);
    for (let i = -16; i <= 16; i += 4) floor(x + i, 403, 1.6, 7, 0xd9a46b, 0.113);
  } else if (cx !== -5) {
    const colors = { heights: 0x849367, residential: 0x99986e, market: 0xb67968,
      docks: 0x766f72, coast: 0x95867a, center: 0xb9857d, boulevard: 0xc09377 };
    floor(x, z, 40, 40, colors[district], 0.086);
    if (detail) {
      for (const s of [-1, 1]) floor(x + s * 22, z, 0.27, 40, cream, 0.088);
      if (district === 'center' || district === 'market') {
        for (let i = -14; i <= 14; i += 4) floor(x + i, z + 21.5, 2.4, 0.87, rust, 0.09);
      }
    }
  }
}

const signs = {
  shopping: ['MALL', 0x396897], cafe: ['MOKKA', 0x935744], garage: ['GARAGE', 0xd05640],
  police: ['POLIZEI', 0x344e84], station: ['BAHNHOF', teal], cinema: ['KINO', 0xae4263],
  arcade: ['ARCADE', 0x7f4983], restaurant: ['SEESTERN', teal], terminal: ['AIRPORT', 0x436c89],
  tower: ['TOWER', 0x306576], barracks: ['FORT', 0x62694e], hangar: ['HANGAR', 0x625d59]
};

// Nine by seven pixels, shared by enamel window panels and large roof murals.
// The three inks are the venue colour, ivory and amber. Merge horizontal runs.
const emblems = {
  TEE:    ['..b.b....','...b.b...','aaaaaabb.','aaaaaa.b.','aaaaaabb.','.aaaa....','bbbbbbb..'],
  DELI:   ['..ccccc..','.ccccccc.','.........','aaaaaaaaa','.bbbbbbb.','.........','ccccccccc'],
  BUCH:   ['.aa...aa.','bbba.abbb','bbbbabbbb','bbbbabbbb','bbbbabbbb','aaaabaaaa','...aaa...'],
  OBST:   ['....b.aa.','....baa..','.ccc.ccc.','ccccccccc','cbccccccc','.ccccccc.','..cc.cc..'],
  KIOSK:  ['bbbbbbbb.','baaaaaab.','bbbbbbbb.','bcccbaaba','bcccbbbba','baaaaaaba','.bbbbbbb.'],
  MODE:   ['..a...a..','.aabbbaa.','aaaaaaaaa','aa.aaa.aa','..aaaaa..','..aaaaa..','..bbbbb..'],
  gym:    ['.........','..a...a..','.ca...ac.','bcabbbacb','.ca...ac.','..a...a..','.........'],
  shopping: ['...bbb...','..b...b..','.aaaaaaa.','.abaaaba.','.aaaaaaa.','.accccca.','.aaaaaaa.'],
  restaurant: ['....cc...','a..aaaa..','aaaaaaba.','.aacccaaa','aaaaaaa..','a...cc...','.........'],
  cinema: ['......bbb','...bbbaaa','bbbaaa...','.........','bbbaabbba','aaaaaaaaa','aaaaaaaaa'],
  arcade: ['...ccc...','...ccc...','....b....','....b..c.','.aaaaaaa.','aabbbbbaa','aaaaaaaaa'],
  police: ['.bbbbbbb.','.baacaab.','.bacccab.','.baacaab.','..baaab..','...bab...','....b....'],
  station: ['..ccccc..','.bbbbbbb.','.baa.aab.','.baa.aab.','.bbbbbbb.','.bcbbbcb.','..b...b..'],
  terminal: ['....b....','....b....','..aabaa..','bbbbbbbbb','....b....','...ccc...','....b....'],
};
const trades = ['TEE', 'DELI', 'BUCH', 'OBST', 'KIOSK', 'MODE'];
const tradeColors = [mint, 0xff8362, 0x77b9ef, 0x98d676, 0x5fb7ae, 0xf580ae];
const counterColors = [
  [0x437c74, 0xaebc87, 0xc67d51],
  [0xb96448, 0xd9824e, 0xe6ad6e],
  [0x638ab0, 0xb86b6b, 0xcbb272],
  [0xb75448, 0xdca64d, 0x84ab63],
  [0x77a3a3, 0xc8a163, 0xc06e56],
  [0xb4698e, 0x6597a2, 0xb89168]
];
const cinemaRose = 0xda8da6, arcadeTeal = 0x8abeb1;

function paintEmblem(key, draw) {
  const color = { a: tradeColors[trades.indexOf(key)] ?? mint, b: cream, c: gold };
  emblems[key].forEach((row, i) => {
    for (let x = 0; x < row.length;) {
      const start = x, ink = row[x++];
      while (row[x] === ink) x++;
      if (ink !== '.') draw((x + start - 9) / 2, 3 - i, x - start, color[ink]);
    }
  });
}

// Work on the faces of the existing plant room. A runner still has the
// whole deck around it, and far blocks retain their single-box silhouette.
function roofVent(g,{x,z,w,d,h,palette}) {
  const cx=x+1.1, cz=z+1.4, face=cz+d*.185;
  const width=w*.45, depth=d*.37;
  const line=[0x5fadb2,0xc77751,0x699c7b][palette%3];
  const lid=h+1.99;
  g.floor(cx,lid,cz,width,depth,0x455169);
  for(const side of [-1,1]){
    const u=cx+side*width*.238;
    g.floor(u,lid+.021,cz,width*.431,depth*.88,0x253146);
    // Vent grilles alternate with blue collector panels across the district.
    if(palette%2){
      for(let i=-1;i<=1;i++)g.floor(u,lid+.045,cz+i*depth*.283,width*.398,depth*.255,i===0?0x446f91:0x527ea0);
      g.floor(u,lid+.066,cz,.055,depth*.845,0xb7d1c7);
    }else{
      for(let i=-2;i<=2;i++)g.floor(u,lid+.043,cz+i*depth*.16,width*.38,depth*.09,steel);
    }
  }
  const x0=cx-width*.086;
  panel(g,cx,h+.3,face+.018,width,1.66,0x3b4558,0x51627a);
  panel(g,cx,h+1.81,face+.047,width,.118,line);
  panel(g,x0,h+.52,face+.042,width*.734,1.12,ink);
  for(let i=0;i<5;i++)panel(g,x0,h+.61+i*.203,face+.066,width*.68,.114,0x596875,0xaac0c0);
  const u=cx+width*.39;
  panel(g,u,h+.55,face+.046,width*.139,1.05,0x758895,0xb8c9c3);
  panel(g,u,h+1.11,face+.066,width*.104,.28,ink);
  panel(g.lights||g,u-width*.022,h+1.18,face+.087,width*.026,.112,mint);
  panel(g,u,h+.7,face+.073,width*.077,.123,ink);
}

function venueArt(g, b, detail) {
  const { x, z, w, d, h, kind } = b;
  if (!emblems[kind]) return;
  // Paint on top of the existing plant room where present. No new roof obstacles.
  if (kind !== 'station') {
    const plant = h > 7;
    const cx = x + (plant ? 1.1 : 0), cz = z + (plant ? 1.4 : 0);
    const y = h + (plant ? 1.98 : .295), cell = Math.min(w, d) * (plant ? .038 : .074);
    g.floor(cx, y, cz, cell * 11, cell * 9, ink);
    paintEmblem(kind, (u, v, width, color) =>
      g.floor(cx - u * cell, y + .018, cz + v * cell, cell * width, cell, color));
  }
  if (!detail || kind === 'restaurant') return;
  const cols = Math.floor(w / (kind === 'shopping' ? 5.3 : 3.34));
  const step = w / cols, cell = Math.min(.205, step * .063);
  const front = z - d / 2;
  for (const side of [-1, 1]) {
    const cx = x + side * (w - step) / 2;
    panel(g, cx, .56, front - .09, cell * 12, 1.85, signs[kind]?.[1] ?? rust);
    panel(g, cx, .63, front - .12, cell * 11, 1.71, ink);
    paintEmblem(kind, (u, v, width, color) =>
      panel(g.lights || g, cx - u * cell, 1.485 + (v - .5) * cell, front - .15, width * cell, cell, color));
  }
}

// Shop window art follows the same local coordinates as the facade glass.
// All decorations are wall-mounted, inside the existing awning depth.
function windowDisplay(g, b, side) {
  const pizza = b.kind === 'pizzeria';
  const trade = b.kind === 'shop' ? tradeFor(b) : b.kind === 'cafe' ? 0 : -1;
  const shop = highStreet[b.id];
  const span = side ? b.d : b.w, cols = Math.floor(span / 3.34), step = span / cols;
  const point = (u, y, out) => side ? [b.x - b.w / 2 - out, y, b.z + u] : [b.x - u, y, b.z - b.d / 2 - out];
  const tile = (u, y, w, h, out, color, top = color) => {
    g.quad(point(u - w / 2, y, out), point(u + w / 2, y, out),
      point(u + w / 2, y + h, out), point(u - w / 2, y + h, out), color, top);
  };
  if (pizza) {
    const n = 17, stripe = (span - 1) / n;
    for (let i = 0; i < n; i++) {
      const u = (i - 8) * stripe;
      tile(u, 2.43, stripe * 0.81, 0.08, 1.044, i % 2 ? 0xffd99b : 0xbb433c);
      tile(u, 2.38, stripe * 0.54, 0.065, 1.046, i % 2 ? 0xffd99b : 0xbb433c);
    }
  }
  for (let i = 0; i < cols; i++) {
    const u = (i + 0.5) * step - span / 2;
    if (!side && Math.abs(u) < 1.25) continue;
    const direction = u < 0 ? -1 : 1;
    const a = u + (side ? 0 : direction * 0.44);
    const width = side ? 0.74 * step : 0.48 * step;
    tile(a, 0.54, width, 0.31, 0.093, 0x653944, 0xa65a42);
    tile(a, 0.81, width + 0.06, 0.075, 0.115, 0xffcd7a);
    if (shop) {
      tile(a,1.22,width,.095,.13,ink,cream);
      tile(a,1.39,width*.78,.50,.15,0x2e616d,0x4a8890);
      for (const x of [-.28,0,.28]) tile(a+x*width,1.48,width*.16,.32,.17,shop.color,cream);
      if (!side && i === 0)
        panel(g.lights || g,b.x-a,1.94,b.z-b.d/2-.18,width*.62,.09,shop.color);
      continue;
    }
    if (!pizza && i === 0) {
      const key = trade >= 0 ? trades[trade] : 'restaurant';
      tile(a, .95, 1.62, 1.39, .14, ink);
      paintEmblem(key, (x, y, w, color) =>
        panel(g.lights || g, b.x - a - x * .16, 1.645 + (y - .5) * .16, b.z - b.d / 2 - .17,
          w * .16, .16, color));
      continue;
    }
    const light = a + 0.32 * direction;
    tile(light, 2.05, 0.04, 0.38, 0.11, ink);
    tile(light, 1.98, 0.22, 0.15, 0.13, teal);
    tile(light, 1.87, 0.49, 0.14, 0.14, teal);
    tile(light, 1.79, 0.23, 0.1, 0.15, 0xfff2b8);
    if (pizza && (i === 0 || i === cols - 1)) {
      // Painted cheese slice, basil flecks and tomato rounds on dark enamel.
      const c = a - 0.23 * direction;
      tile(c, 0.94, 1.12, 1.05, 0.12, 0x853e36);
      tile(c, 1, 1, 0.93, 0.14, ink);
      for (let j = 0; j < 5; j++) tile(c, 1.07 + j * 0.128, 0.14 + j * 0.151, 0.13, 0.16, gold);
      tile(c, 1.71, 0.86, 0.13, 0.17, 0xff9862);
      for (const [dx, y] of [[-0.18, 1.55], [0.13, 1.54], [0, 1.28]]) tile(c + dx, y, 0.14, 0.13, 0.18, 0xc43d32);
      tile(c, 1.46, 0.09, 0.08, 0.19, mint);
    } else if (trade >= 0) {
      const deck = trade === 5 ? 1.67 : 1.09;
      tile(a, deck, width, .079, .13, ink, cream);
      const products = counterColors[trade];
      for (let j = 0; j < 3; j++) {
        const t = a + (j - 1) * width * .26;
        const y = trade === 5 ? deck - .48 : deck + .072;
        const itemWidth = Math.min(.27, width * .23);
        const height = trade === 2 ? [.38, .54, .44][j] : trade === 3 ? .19 : .28;
        tile(t, y, itemWidth, height, .15, products[j], 0xffd1a3);
        if (trade === 0) tile(t + itemWidth * .5, y + .15, .10, .083, .16, 0xf2d5a6);
        if (trade === 2 || trade === 4) tile(t, y + height * .37, itemWidth * .79, .079, .155, cream);
        if (trade === 3) tile(t, y + height, itemWidth * .5, .092, .155, 0x659571);
        if (trade === 5) {
          tile(t, y + .23, itemWidth * 1.45, .16, .157, products[j]);
          tile(t, y + .39, .052, .12, .14, steel);
        }
      }
    } else {
      for (const s of [-1, 1]) {
        tile(a + s * 0.34, 0.89, 0.39, 0.23, 0.13, 0x934535, rust);
        tile(a + s * 0.34, 1.07, 0.45, 0.08, 0.145, cream);
        for (let n = -1; n <= 1; n++) {
          tile(a + s * 0.34 + n * 0.16, 1.15, 0.17, n ? 0.21 : 0.37, 0.16, 0x246953, n ? 0x78ae59 : 0xb1c362);
        }
      }
    }
  }
}

const civicSigns = {
  hospital: ['KLINIK',0x23837c], bank: ['BANK',0x305b6b], museum: ['MUSEUM',0x934b46],
  justice: ['JUSTIZ',0x42526b], nightMarket: ['NACHTMARKT',0x7b365a]
};

// The striped rim and rolled-back grille mark the two walkable sewer triggers.
function hatch(g,{x,z,id},detail) {
  const trim = id==='sewer' ? gold : mint;
  oval(g,x,.126,z,2.54,2.54,ink);
  oval(g,x,.135,z,2.31,2.31,trim);
  oval(g,x,.145,z,1.98,1.98,0x121c2e);
  if (!detail) return;
  for (const s of [-1,1]) g.floor(x+.46*s,.151,z,.1,1.54,steel);
  for (let i=-2;i<=2;i++) g.floor(x,.16,z+.31*i,1.02,.085,0xb8aba2);
  oval(g,x,.169,z+1.58,1.88,1.88,ink);
  oval(g,x,.177,z+1.58,1.72,1.72,steel);
  for (let i=-3;i<=3;i++) g.floor(x+i*.19,.186,z+1.58,.093,1.38-Math.abs(i)*.14,ink);
  for (const s of [-1,1]) {
    g.floor(x+s*.65,.128,z-1.85,.65,.15,trim);
    g.floor(x+s*.89,.128,z-1.62,.17,.47,trim);
  }
}

// Use existing street posts so the boards never introduce new hit boxes.
function guide(g,post,b) {
  const [text,accent]=civicSigns[b.civic];
  const side = b.door.x>post.x ? 1 : -1, cell = .109;
  const w=(4*text.length+1)*cell, x=post.x, z=post.z;
  g.box(x,2.89,z,.12,.56,.12,steel);
  g.box(x,3.05,z,w+1.17,.96,.18,accent);
  for (const dir of [-1,1]) {
    sign(g.lights||g,x-side*.4,3.24,z+dir*.105,text,cell,cream,dir);
    const v=z+dir*.11, u=x+side*(w/2-.08);
    panel(g,x+side*(w/2-.11),3.47,v,.57,.11,gold);
    g.quad([u,3.2,v],[u,3.84,v],[u+.42*side,3.52,v],[u+.42*side,3.52,v],gold);
  }
}

export function drawStreetDetails(g,cx,cz,detail) {
  const here = p=>Math.floor(p.x/BLOCK)===cx && Math.floor(p.z/BLOCK)===cz;
  for (const p of portals) if ((p.id==='sewer' || p.id==='outfall') && here(p)) hatch(g,p,detail);
  if (!detail) return;
  // Recessed curb inlets along the downhill edge of a paved segment.
  const lid=curbInlet(cx,cz);
  if(lid) {
    const {x,z}=lid;
    g.floor(x,.036,z,1.52,.68,0x767483);
    g.floor(x,.043,z,1.39,.58,0x292635);
    for(let i=-3;i<=3;i++) g.floor(x+i*.18,.048,z,.07,.6,0x646476);
    panel(g,x,.07,z+.43,1.52,.085,ink);
    for(const side of [-1,1])g.floor(x+side*.73,.052,z,.11,.6,0x58d9c9);
  }
  const props = propsFor(cx,cz);
  for (const id of Object.values(civicSites)) {
    const b=buildingFor(id);
    if (!here(b)) continue;
    const post=props.find(p=>p.kind==='roadSign');
    if (post) guide(g,post,b);
    const {x,z}=b.door;
    const trim=b.civic==='nightMarket' ? 0xe68ac1 : b.civic==='hospital' ? mint : gold;
    for (const s of [-1,1]) g.floor(x+s*1.31,.138,z-1.24,.17,3.15,trim);
    for (let k=0;k<2;k++) {
      const v=z-2.81+k*.63;
      for (const s of [-1,1]) g.quad([x,.14,v],[x,.14,v+.19],[x+s*.63,.14,v-.18],[x+s*.63,.14,v-.37],trim);
    }
  }
  const park=districtFor(cx,cz)==='park';
  if (park) {
    for (const p of props) if (p.kind==='tree') {
      oval(g,p.x+.31,.109,p.z+.14,3.39,2.51,0x638450);
      const shrubs = p.h > 5.2;
      garden(g,p.x,p.z,5.14,4.1,shrubs ? 3 : 7);
      if (shrubs) gardenShrubs(g,p.x,p.z,3.38,2.5,p.x*.67+p.z);
    }
    // Chalk hopscotch and woven picnic cloths beside the playground.
    if (cx===3) {
      for (let k=0;k<7;k++) for (const s of (k%3===1?[-1,1]:[0])) {
        const x=223+s*.57, z=391+k*1.17;
        g.floor(x,.124,z,1.1,1.1,cream);
        g.floor(x,.132,z,.93,.93,[teal,0xe98974,gold][k%3]);
      }
      for (const [x,z,c] of [[188,385,0xcc6757],[231,389,teal]]) {
        g.floor(x,.124,z,3.3,2.4,c);
        for (let k=-2;k<=2;k++) g.floor(x+k*.63,.132,z,.14,2.4,cream);
        for (let k=-1;k<=1;k++) g.floor(x,.132,z+k*.72,3.3,.13,cream);
        g.box(x+1,.139,z-.64,.6,.36,.59,0xac7148);
        g.box(x+1,.5,z-.64,.65,.053,.61,0xf2be75);
        oval(g,x-.67,.142,z,.65,.65,cream);
        oval(g,x-.67,.149,z,.45,.45,gold);
      }
    }
  } else {
    let planted = publicSpaceFor(cx,cz)?.kind === 'grove';
    for (const horizontal of [false,true]) if (greenLink(cx,cz,horizontal)) {
      for (const s of [-1,1]) {
        const a=30+9*s;
        const offset=(cx+cz)%2 ? -s*5 : s*5;
        const x=cx*BLOCK+(horizontal ? a : offset), z=cz*BLOCK+(horizontal ? offset : a);
        const lawn=g.colors?.length;
        oval(g,x,.106,z,horizontal?12:3,horizontal?3:12,0x6a9256);
        tagSurface(g,lawn,SURFACE.turf);
        garden(g,x,z,horizontal?12:3,horizontal?3:12,planted ? 5 : 2);
        if (!planted) {
          gardenShrubs(g,x,z,horizontal?8.8:2.3,horizontal?2.3:8.8,x+z*.73);
          planted = true;
        }
      }
    }
  }
}

function civicFront(g,b,detail) {
  const { x,z,w,d,h,civic } = b;
  const [label,accent] = civicSigns[civic];
  const front = z-d/2;
  const cell = Math.min(.32,(w-2)/(label.length*4+2));
  const width = (label.length*4+2)*cell;
  g.box(x,2.73,front-.79,w-.42,.24,1.62,accent);
  g.box(x,2.96,front-.48,width+.38,7*cell+.32,.98,accent);
  panel(g,x,3.12,front-.98,width,7*cell,ink);
  sign(g.lights||g,x,3.12+cell,front-1,label,cell,cream);
  if (civic === 'hospital') {
    for (const side of [-1,1]) {
      const u=x+side*(w/2-2);
      panel(g,u,.18,front-.18,3.47,h-.36,teal,0x3c9090);
      for (const y of [3.3,h-4]) {
        panel(g.lights||g,u,y,front-.22,2.6,.81,cream);
        panel(g.lights||g,u,y-.9,front-.22,.81,2.6,cream);
      }
    }
  } else if (civic === 'museum' || civic === 'bank') {
    for (const s of [-1,1]) for (const k of [1,2]) {
      const u=x+s*(w*.46-2.5*(k-1));
      g.box(u,.19,front-.28,.65,5.62,.68,cream,.66);
      if (detail) for (const y of [.15,5.52]) g.box(u,y,front-.34,1.04,.42,.86,gold);
    }
    g.box(x,5.94,front-.31,w,.46,.98,cream);
    g.quad([x-w*.5,6.4,front-.84],[x+w*.5,6.4,front-.84],[x,8.4,front-.84],[x,8.4,front-.84],accent);
    if (civic === 'bank') {
      for (const y of [15,30,45]) g.box(x,y,z,w+.8,.6,d+.8,gold);
      // West wall above the service landing. This leaf only opens from the inside.
      const west=x-w/2;
      g.box(west-.12,.09,z,.19,3.07,2.71,ink);
      g.box(west-.19,.16,z,.12,2.47,2.34,0x187b6c);
      if(detail){
        g.box(west-.24,.17,z,.1,2.47,.043,0x14514d);
        g.box(west-.22,.24,z,.11,.32,2.33,steel);
        g.box(west-.29,3.16,z,.62,.137,2.99,ink);
        (g.lights||g).box(west-.39,3.07,z,.27,.087,2.19,0x89fac1);
        const turn=([u,v])=>[west-.236,v,z+u];
        sign({quad(a,b,c,d,color){(g.lights||g).quad(turn(a),turn(b),turn(c),turn(d),color);}},
          0,2.72,0,'NUR AUSGANG',.057,cream,1);
      }
    }
  } else if (civic === 'justice') {
    for (const s of [-1,1]) panel(g,x+s*(w-.95)/2,0,front-.23,.95,h,steel);
    for (let row=2;row*3.1<h-2;row++) panel(g,x,row*3.1+1.6,front-.16,w-.9,.24,ink);
  } else {
    for (let i=-5;i<=5;i++) {
      const u=x+i*1.35, y=2.25+.22*Math.sin(i);
      g.box(u,y,front-1.52,.04,2.78-y,.04,ink);
      (g.lights||g).box(u,y-.35,front-1.52,.42,.45,.42,i%2 ? gold : 0xe66796);
    }
  }
}

// Storefront letterboxes project beyond the wall. Share their real mesh
// bounds with the camera, including the raised awning a player can walk under.
const fascia=new WeakMap();
export function facadeSign(b){
  if(fascia.has(b))return fascia.get(b);
  const {x,z,w,d,kind}=b,front=z-d*.5;
  const clinic=b.id==='b:6:-5:0', customs=b.id==='b:-3:-6:1';
  const branch=branchAt(b.id);
  const brand = branch?[branch.sign,branch.floor]:clinic?['SPITAL',teal]:customs?['ZOLL',0x37477b]:signs[kind];
  if(!brand){fascia.set(b,null);return null;}
  const [label,color]=brand;
  const name=kind==='shopping'?(b.name==='Marina Center'?'MARINA':'PARK'):label;
  const cell=Math.min(.42,(w-2.6)/(name.length*4)),width=cell*(name.length*4+2);
  const result={name,color,cell,width,
    board:{x,z:front-.53,w:width+.6,d:1.14,bottom:3.22,h:cell*7+.44},
    canopy:{x,z:front-1.02,w:w*.96,d:2.08,bottom:2.82,h:.24}};
  fascia.set(b,result);
  return result;
}

export function drawArchitecture(g, b, detail) {
  const { x, z, w, d, h, kind, palette } = b;
  const front = z - d / 2, accent = accents[palette];
  const clinic=b.id==='b:6:-5:0',brand=facadeSign(b);
  venueArt(g, b, detail);
  if(b.id===APARTMENT_IDS[0]) {
    const u=-38.1;
    g.box(u,.07,front-.12,5.52,3.71,.42,ink);
    panel(g,u,.11,front-.35,5.12,2.76,0x355566,0x658590);
    panel(g,u,1.65,front-.42,5.1,.72,teal);
    if(detail){
      for(let i=0;i<9;i++) panel(g,u,.28+i*.295,front-.36,5.11,.035,0x283449);
      sign(g.lights||g,u,1.75,front-.44,'GARAGE 17',.108,cream);
      for(const s of [-1,1]) {
        g.floor(u+s*2.57,.121,8.68,.11,5.31,cream);
        g.quad([u,.137,8.45],[u,.137,8.74],[u+s*.92,.137,8.05],[u+s*.92,.137,7.76],mint);
        panel(g.lights||g,u+s*2.65,1.2,front-.36,.13,.7,0xffc46d);
      }
    }
  }
  if (b.civic) civicFront(g,b,detail);
  if (detail && ['pizzeria', 'restaurant', 'cafe', 'shop'].includes(kind)) {
    windowDisplay(g, b, false);
    if (kind === 'pizzeria') windowDisplay(g, b, true);
  }
  if (brand) {
    const {name,color,cell,width,board,canopy:awning}=brand;
    const trim = kind === 'cinema' ? cinemaRose : kind === 'arcade' ? arcadeTeal : 0xe0b789;
    g.box(x,board.bottom,board.z,board.w,board.h,board.d,color);
    panel(g, x, 3.44, front - 1.14, width, cell * 7, ink);
    if (detail) {
      sign(g.lights || g, x, 3.44 + cell, front - 1.18, name, cell, cream);
      panel(g.lights || g, x, 3.49, front - 1.17, width - .34, .07, trim);
      panel(g.lights || g, x, 3.33 + cell * 7, front - 1.17, width - .34, .07, trim);
    }
    g.box(x,awning.bottom,awning.z,awning.w,awning.h,awning.d,color);
    g.floor(x,awning.bottom,awning.z,awning.w,awning.d,ink);
    (g.lights || g).box(x,awning.bottom+.02,awning.z-awning.d*.5-.02,awning.w,.066,.1,trim);
  }
  if (b.tower) return; // Skyline renderer owns upper storeys and roof equipment.
  if (kind === 'tower') {
    g.box(x, h - 4.8, z, w + 4, 4, d + 4, teal, 0.48);
    g.box(x, h - 1.3, z, w + 5, 1.6, d + 5, cream);
    for (let i = 0; i < 6; i++) g.box(x - 3, h + i * 1.5, z, 0.47, 1.5, 0.47, i % 2 ? cream : rust);
    g.box(x - 3, h + 9, z, 0.7, 0.5, 0.7, gold);
  } else if (clinic) {
    const lights=g.lights||g;
    for(const side of [-1,1]) {
      const u=x+side*(w/2-1.66);
      panel(g,u,.25,front-.27,3,h-.3,teal,mint);
      panel(lights,u,5.5,front-.32,2.16,.68,cream);
      panel(lights,u,4.76,front-.33,.68,2.16,cream);
    }
    g.box(x,h,z,3,.86,3,teal);
    (g.lights||g).box(x,h+.86,z,1.12,.34,1.12,0xff7366);
  } else if (kind === 'station') {
    g.box(x, h, z - 5, 6, 6, 5, 0xa25742);
    g.box(x, h + 6, z - 5, 7, 0.65, 6, ink);
    panel(g, x, h + 0.72, z - 7.54, 4.6, 4.6, cream);
    panel(g, x, h + 2.8, z - 7.58, 0.26, 2.05, ink);
    panel(g, x + 0.67, h + 2.8, z - 7.58, 1.55, 0.28, ink);
  } else if (kind === 'hangar' || kind === 'warehouse' || kind === 'garage') {
    for (let i = 0; i < 3; i++) {
      const step = w / 3, l = x - w / 2 + i * step, r = l + step, y = h + 0.34;
      g.quad([l, y, front], [l, y, front + d], [r, y + 1.7, front + d], [r, y + 1.7, front], steel, cream);
      g.quad([r, y, front], [r, y, front + d], [r, y + 1.7, front + d], [r, y + 1.7, front], teal);
      g.quad([l, y, front], [r, y, front], [r, y + 1.7, front], [l, y, front], ink);
    }
    if (detail) for (const s of [-1, 1]) {
      const u = x + s * w * 0.282;
      panel(g, u, 0.1, front - 0.18, w * 0.27, 2.65, 0x4b5562, 0x87969b);
      for (let i = 1; i < 6; i++) panel(g, u, i * 0.43, front - 0.20, w * 0.27, 0.04, ink);
    }
  } else if (kind === 'cinema' || kind === 'arcade') {
    if(kind==='cinema') {
      for(let i=0;i<3;i++) {
        const band=w*(.65-.15*i);
        g.box(x,h+i*1.2,z,band,1.22,d*.69-i,0x984966,.71);
        (g.lights||g).box(x,h+.94+i*1.2,z,band+.18,.105,d*.69-i+.18,cinemaRose);
      }
      const tower=x+w*.256;
      g.box(tower,6,front-.46,3.8,h-3,1.26,0x833653);
      panel(g,tower,6.3,front-1.16,3.34,h-3.6,ink);
      for(const [j,ch] of [...'KINO'].entries()) {
        sign(g.lights||g,tower,h-.7-4*j,front-1.25,ch,.56,cream);
      }
      for(const side of [-1,1]) (g.lights||g).box(tower+1.68*side,6.36,front-1.16,.08,h-3.62,.085,cinemaRose);
    }
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) {
      g.box(x + s * (w / 2 - i * 1.5 - 1), 3, front - 0.24, 0.64, h - 2 + i, 0.6, i % 2 ? mint : gold);
    }
    if (detail) for (let i = -12; i <= 12; i++) {
      panel(g, x + i * 0.93, 2.87, front - 2.19, 0.26, 0.19, cream);
    }
  } else if (kind === 'office') {
    // Graduated setbacks break up the silhouettes on the skyline.
    // Keep walkable roofs clear outside the existing plant-room collider.
    const climbable = palette % 3 === 0;
    const roofX = x + (climbable ? 1.1 : 0), roofZ = z + (climbable ? 1.4 : 0);
    const rw = w * (climbable ? 0.45 : 0.68), rd = d * (climbable ? 0.37 : 0.66);
    g.box(roofX, h + 0.3, roofZ, rw, h * 0.14, rd, accent);
    g.box(roofX, h * 1.14, roofZ, rw + 0.16, 0.46, rd + 0.16, cream);
    if (detail && !b.civic) for (const s of [-1, 1]) {
      g.box(x + s * (w / 2 - 0.42), 0, front - 0.12, 0.68, h, 0.26, accent);
    }
  } else if (kind === 'apartments') {
    if(detail && h>7 && b.roof!=='gable')roofVent(g,b);
    for (let level = 3.2; level < h - 1; level += 3.2) {
      const wing = (palette + Math.round(level/3.2)) % 2 ? -1 : 1;
      const center = x + wing * w * .21;
      g.box(center, level, front - 0.55, w * 0.43, 0.22, 1.26, cream);
      if(detail) g.floor(center,level,front-.55,w*.43,1.26,0x9f7770);
      panel(g, center, level + 0.2, front - 1.19, w * 0.43, 0.74, accent, mint);
      if (detail) {
        g.box(center, level + .93, front - 1.2, w * .44, .1, .13, ink);
        for (const s of [-1,1]) {
          const u=center+s*w*.21;
          g.quad([u,level+.2,front],[u,level+.2,front-1.2],
            [u,level+.92,front-1.2],[u,level+.92,front],accent,mint);
          panel(g,u,level+.21,front-1.22,.08,.76,ink);
        }
        if (wing > 0) {
          panel(g,center,level+.55,front-1.27,1.6,.35,rust);
          panel(g,center,level+.9,front-1.27,1.38,.28,0x609454);
          for (let i=-1;i<=1;i++) panel(g,center+i*.52,level+1.1,front-1.3,.23,.23,i ? gold : cream);
        }
      }
    }
  } else if (kind === 'house') {
    g.box(x + w * 0.28, h, z + d * 0.26, 0.96, 2.2, 0.95, rust);
    g.box(x + w * 0.28, h + 2.2, z + d * 0.26, 1.18, 0.22, 1.16, cream);
    if (detail) {
      g.box(x, 2.7, front - 0.55, 2.85, 0.15, 1.3, accent);
      // Two-tone shutters only on the outer bays, clear of the real doorway.
      const count = Math.floor(w / 3.34), bay = w / count;
      for (const s of [-1, 1]) {
        const center = x + s * (w - bay) / 2;
        for (const edge of [-1, 1]) {
          if (edge === s || count > 2) panel(g, center + edge * bay * .37, .49, front - .09, bay * .17, 1.99, ink, accent);
        }
        if (palette % 2) panel(g, center, 2.07, front - .1, bay * .51, .38, accent, cream);
      }
    }
  } else if (kind === 'shop' && detail) {
    const trade = tradeFor(b);
    const shop = highStreet[b.id];
    const color = shop?.color ?? tradeColors[trade], light = g.lights || g;
    panel(g, x, 2.78, front - 1.13, 6.18, 1.62, ink);
    panel(g, x, 4.29, front - 1.16, 5.88, .07, color);
    const label = shop?.sign || trades[trade];
    sign(light, x, 3.06, front - 1.21, label, Math.min(.22,5.7/(label.length*4)), color);
  }
}

export function highStreetDisplay(g, f) {
  const { x,z,w,d,color,display,secondary } = f;
  const wood = 0x83523d, paper = 0xffe9c5;
  const deck = .69;
  const part = (dx, rise, dz, width, height, depth, shade) => g.box(x+dx,deck+rise,z+dz,width,height,depth,shade,.8);
  g.box(x,0,z,w-.09,deck,d-.09,wood,.61);
  g.box(x,deck-.09,z,w,.09,d,color,.88);
  g.box(x,.12,z-d*.48,w*.76,.18,.055,color,.76);
  const set = secondary ? [.37,-.08,-.48] : [-.43,0,.43];
  switch (display) {
    case 'bakery':
    case 'produce':
    case 'fish':
      part(0,0,0,1.36,.09,.71,display==='fish'?0x8ecfd9:0x9f674b);
      set.forEach((a,i)=>{
        const tint = display==='bakery'?[0xd58d47,0xe9a856,0xad5c34][i]:display==='fish'?0x7a9ba0:[0xde5145,0x92a34c,0xf5bc50][i];
        part(a,.089,0,.30,display==='fish'?.082:.20,.48,tint);
        part(a-.015,display==='fish'?.143:.28,-.055,.16,.052,.28,display==='produce'?0x6d9d40:paper);
      });
      break;
    case 'flower':
      set.forEach((a,i)=>{
        part(a,0,0,.27,.23,.28,0xa76750);
        part(a,.23,0,.045,.28,.05,0x57774d);
        part(a,.43,0,.19,.12,.18,[0xf3ae57,0xf3d69c,0xde8bac][i]);
        part(a-.065,.28,.015,.18,.037,.14,0x73ad63);
      });
      break;
    case 'cafe':
      part(0,.05,.10,.88,.43,.43,0x4a574f);
      part(0,.26,-.15,.66,.14,.12,color);
      for (const a of [-.54,-.19,.21,.55]) part(a,0,-.24,.15,.17,.16,paper);
      break;
    case 'tailor':
    case 'shoe':
      set.forEach((a,i)=>{
        const hue = [0x4f767b,0x9c5794,0xcb7e5d][i];
        part(a,0,0,.31,.14,.53,hue);
        part(a,display==='shoe'?.13:.15,display==='shoe'?.11:0,.29,.11,display==='shoe'?.26:.45,display==='shoe'?0x58443e:paper);
      });
      break;
    case 'laundry':
      part(0,0,0,1.16,.60,.74,0xb4d0ce);
      for (const a of [-.29,.29]) {
        part(a,.11,-.365,.43,.38,.023,0x657285);
        part(a,.17,-.388,.29,.26,.021,0x4d728d);
        part(a,.52,-.37,.11,.032,.027,color);
      }
      break;
    case 'pharmacy':
    case 'barber':
    case 'kiosk':
      set.forEach((a,i)=>{
        const hue = [0x78a2a5,0xc77c72,0xe9b566][i];
        part(a,0,.07,.215,.31,.21,hue);
        part(a,.31,.07,.15,.06,.16,ink);
        part(a,.085,-.04,.14,.09,.016,paper);
      });
      if (display === 'pharmacy') {
        part(0,0,-.27,.42,.09,.19,0x568779);
        part(0,.09,-.27,.2,.026,.046,paper);
        part(0,.09,-.27,.045,.026,.16,paper);
      }
      break;
    case 'watch':
      set.forEach((a,i)=>{
        part(a,0,0,.14,.09,.48,i%2?0x536f7e:0x976950);
        part(a,.088,0,.215,.06,.23,0xcea663);
        part(a,.148,0,.16,.029,.17,paper);
        part(a+.009,.177,.016,.018,.012,.10,ink);
      });
      break;
    case 'bike':
      for (const a of [-.45,.45]) {
        const rings = [[0,.8,0],[.15,1,0],[.85,1,0],[1,.8,1],[1,.54,1],[.12,.54,0]];
        lathe(g,x+a,deck,z,.14,.235,0,10,rings,[ink,0x859ca5],0,0);
      }
      part(0,0,0,.51,.14,.48,color);
      part(0,.11,.22,.36,.049,.06,0xb7beb9);
      break;
    case 'record':
    case 'print':
    case 'post':
      set.forEach((a,i)=>{
        const hue = [color,paper,0xd49477][i];
        if (display==='record') {
          part(a,0,0,.34,.38,.10,hue);
          part(a,.065,-.05,.22,.23,.024,ink);
          part(a,.135,-.07,.068,.074,.02,0xe9b86d);
        } else {
          part(a,0,0,.33,display==='post'?.28:.11,.48,hue);
          part(a,display==='post'?.28:.11,0,.16,.025,.29,display==='post'?paper:ink);
        }
      });
      break;
  }
}

function fence(g, p, detail) {
  const { x, z, w, d } = p;
  const eastWest = w > d, length = Math.max(w, d);
  const point = (s, y) => [x + (eastWest ? s : 0), y, z + (eastWest ? 0 : s)];
  const strand = (s, t, y, h, width, color) => {
    const [a, , b] = point(s, y), [c, , e] = point(t, h);
    g.quad([a, y, b], [c, h, e], [c, h + width, e], [a, y + width, b], color);
  };
  for (const level of [0.18, 1.3, 2.33, 2.72]) strand(-length / 2, length / 2, level, level, 0.1, ink);
  for (let i = -length / 2; i <= length / 2; i += 4) {
    const [u, , v] = point(i, 0);
    g.box(u, 0, v, 0.23, 2.95, 0.23, ink);
    if (i + 4 <= length / 2) {
      strand(i, i + 4, 0.2, 2.32, 0.08, steel);
      strand(i, i + 4, 2.32, 0.2, 0.08, steel);
    }
  }
  if (detail) for (let i = -length / 2; i < length / 2; i++) {
    strand(i, i + 0.42, 2.54, 2.94, 0.062, ink);
    strand(i, i + 0.42, 2.94, 2.54, 0.062, ink);
  }
}

export function drawCityProp(g, p, detail) {
  const { x, z, w, d, h, kind } = p;
  if (detail) {
    if (kind === 'tree') oval(g, x + 0.42, 0.14, z - 0.26, 2.56, 1.96, z > 420 && x < -180 ? 0xc68c64 : 0x55634f);
    if (kind === 'parasol') oval(g, x + 0.57, 0.14, z - 0.42, 4.12, 3.85, 0xc58c67);
    if (kind === 'bench') oval(g, x + 0.17, 0.139, z - 0.15, 2.06, 1.04, 0x735d58);
    if (kind === 'slide' || kind === 'swing') oval(g, x + 0.33, 0.141, z - 0.31, w + 0.74, d + 0.17, 0xb27a60);
  }
  const box = (a, y, b, width, height, depth, color) => g.box(x + a, y, z + b, width, height, depth, color);
  switch (kind) {
    case 'wheel': {
      box(0,.09,0,12,.72,4,0x683953);
      box(0,.81,0,12,.16,4,cream);
      for(const s of [-1,1]) for(const k of [-1,1]) {
        const leg=(dx,dy)=>[x+dx,y0+dy,z+1.4*k];
        const y0=.92;
        g.quad(leg(s*5.7,0),leg(s*4.8,0),leg(-s*.43,12.56),leg(s*.44,12.56),teal,mint);
      }
      box(0,13,-.1,1.2,1.1,4.54,ink);
      panel(g,x,1,z-2.01,6,1.5,rust);
      sign(g.lights||g,x,1.25,z-2.08,'LUNAPARK',.17,cream);
      break;
    }
    case 'kiosk': {
      const bright=x>260?0xc54e64:teal;
      box(0,.07,0,w,1.08,d,bright);
      box(0,1.15,0,w+.2,.12,d+.23,cream);
      for(const s of [-1,1]) box(s*1.77,1.26,0,.15,1.4,.15,ink);
      for(let n=-4;n<=4;n++) box(n*.48,2.52,0,.48,.6-Math.abs(n)*.062,d+.4,n%2?cream:bright);
      if(detail) {
        for(let n=-3;n<=3;n++) box(n*.38,1.27,-.8,.28,.26+.09*(n%2),.36,n%2?gold:rust);
        panel(g,x,.21,z-1.54,3.1,.8,ink);
        sign(g.lights||g,x,.34,z-1.56,x>260?'MINZE':'MAIS',.1,cream);
        if(x>260)for(const a of [-1.08,-.36,.36,1.08]){
          box(a,1.26,-1.31,.25,.23,.23,teal);
          box(a,1.49,-1.31,.06,.32,.06,0x356941);
          for(const side of [-1,1])box(a+side*.09,1.54+(side+1)*.073,-1.31,.16,.12,.13,side>0?mint:0x58cb6b);
        }
      }
      break;
    }
    case 'tree': {
      const plan = publicSpaceFor(Math.floor(x / BLOCK), Math.floor(z / BLOCK));
      if (!plan || plan.kind === 'wharf' || plan.kind === 'bazaar') return false;
      canopy(g,{x,y:.08,z,w,h,kind:plan.theme==='alpine'?'fir':'oak'},plan.theme,detail,true);
      break;
    }
    case 'quayPost': break; // Modelled by the existing waterfront wall.
    case 'fence': fence(g, p, detail); break;
    case 'warning':
      box(0, 0, 0, 0.2, 2.8, 0.21, ink);
      box(0, 1.3, 0, w, 2.2, d, gold);
      for (const s of [-1, 1]) {
        panel(g, x, 1.42, z + s * 0.15, 2.16, 1.96, rust);
        sign(g, x, 2.48, z + s * 0.17, '!', 0.156, cream, s);
        sign(g, x, 1.6, z + s * 0.17, 'STOP', 0.126, cream, s);
      }
      break;
    case 'tower':
      for (const a of [-1.7, 1.7]) for (const b of [-1.7, 1.7]) box(a, 0, b, 0.36, 6.3, 0.36, 0x4f574c);
      box(0, 6, 0, 4.8, 1.3, 4.8, 0x63694d);
      box(0, 7.3, 0, 4.3, 1.5, 4.3, teal);
      box(0, 8.8, 0, 5, 0.23, 5, ink);
      box(0, 8, 2.44, 1.36, 0.42, 0.62, cream);
      break;
    case 'ladder':
      for (const s of [-1, 1]) box(s * 0.5, 0.2, 0, 0.1, h - 0.2, 0.16, gold);
      if (detail && h>=35) {
        // A covered shaft between the exposed landings keeps the climb
        // continuous without hundreds of subpixel rungs on each tower.
        panel(g,x,8.44,z+.081,.96,h-13.56,0x39465c,steel);
        for (const side of [-1,1]) panel(g,x+side*.38,8.44,z+.1,.043,h-13.56,cream);
        for(let y=8.44;y<h-5.13;y+=2.23) panel(g,x,y,z+.11,.94,.12,gold);
        for(let y=.35;y<8.44;y+=.43) panel(g,x,y,z+.02,1,.095,steel);
        for(let y=h-5.12;y<h;y+=.43) panel(g,x,y,z+.02,1,.095,steel);
      } else if (h < 35) {
        for(let y=.35;y<h;y+=detail?.43:.85) panel(g,x,y,z+.02,1,.095,steel);
      } else {
        panel(g,x,.35,z+.02,.8,h-.35,steel);
      }
      break;
    case 'lamp': {
      const s = x % 60 > 30 || (x < 0 && x % 60 > -30) ? 1 : -1;
      box(0, 0, 0, w, 0.72, d, ink);
      box(0, 0.72, 0, 0.14, 4, 0.14, ink);
      box(s, 4.63, 0, 2.1, 0.15, 0.15, ink);
      (g.lights || g).box(x + s * 2, 4.43, z, 0.96, 0.22, 0.52, 0xffdf91);
      break;
    }
    case 'bench':
      if (!detail) {
        box(0, 0.1, 0, w, 0.48, d, 0xac6b50);
        box(0, 0.58, -0.3, w, 0.33, 0.14, 0xb87c54);
        break;
      }
      for (const s of [-1, 1]) box(s * 0.68, 0, 0, 0.11, 0.45, 0.6, ink);
      box(0, 0.45, 0, w, 0.13, d, 0xac6b50);
      box(0, 0.58, -0.3, w, 0.33, 0.14, 0xb87c54);
      if (detail) {
        for (const s of [-1, 1]) {
          g.floor(x, 0.59, z + s * 0.12, w, 0.034, 0x754636);
          g.floor(x + s * 0.67, 0.595, z + 0.23, 0.066, 0.068, ink);
          panel(g, x, 0.72, z - 0.3 + s * 0.08, w, 0.036, 0x71433c);
        }
      }
      break;
    case 'mailbox':
      box(0, 0, 0, 0.13, 0.86, 0.13, ink);
      box(0, 0.86, 0, w, 0.48, d, rust);
      panel(g, x, 1.13, z - 0.24, 0.44, 0.08, ink);
      break;
    case 'roadSign':
      box(0, 0, 0, 0.13, 2.74, 0.13, steel);
      box(0, 2.24, 0, 1.55, 0.65, 0.14, teal);
      if (detail) {
        panel(g, x, 2.52, z - 0.08, 1.05, 0.09, cream);
        panel(g, x + 0.31, 2.39, z - 0.08, 0.15, 0.34, cream);
      }
      break;
    case 'parasol':
      box(0, 0, 0, 0.12, 2.65, 0.12, cream);
      for (let i = 0; i < 8; i++) {
        const edge = j => [x + Math.cos(j * Math.PI / 4) * 2.12, 2.14, z + Math.sin(j * Math.PI / 4) * 2.12];
        const peak = [x, 2.85, z];
        g.quad(edge(i), edge(i + 1), peak, peak, i % 2 ? cream : x % 2 ? rust : teal);
      }
      break;
    case 'crane':
      for (const s of [-1, 1]) box(s * 1.2, 0, 0, 0.47, 24, 2.2, gold);
      for (let y = 1; y < 24; y += 2.8) box(0, y, 0, 2.5, 0.3, 2.2, gold);
      box(6, 21, 0, 32, 1.12, 1.4, gold);
      box(-8, 19, 0, 4, 2, 2.1, ink);
      box(2.8, 18.6, 0, 3, 2.4, 2.3, teal);
      box(19, 9, 0, 0.13, 12, 0.13, ink);
      box(19, 8, 0, 0.87, 1, 0.87, rust);
      break;
    case 'container':
      box(0, 0, 0, w, h, d, z % 3 ? teal : rust);
      if (detail) for (let i = -3; i <= 3; i++) box(i, 0, 0, 0.12, h, d + 0.12, ink);
      break;
    case 'canopy':
      box(0, 0, 0, w, 0.89, d, 0x95644f);
      for (const s of [-1, 1]) box(s * 1.7, 0.86, 0, 0.14, 1.7, 0.14, ink);
      if (!detail) {
        box(0, 2.4, 0, 4.12, 0.32, 2.56, z % 2 ? teal : rust);
        g.floor(x, 2.735, z, 1.26, 2.56, cream);
        break;
      }
      // Adjacent stripes share edges. Close the two ends and the underside
      // once, without the coplanar overlaps and hidden internal partitions.
      for(let i=-3;i<=3;i++){
        const u=x+i*.59, color=i%2?cream:z%2?teal:rust;
        g.floor(u,2.72,z,.59,2.56,color);
        for(const side of [-1,1])panel(g,u,2.4,z+side*1.28,.59,.32,color);
        box(i*.42,.89,0,.35,i%2?.3:.5,.72,accents[i+3]??gold);
      }
      for(const side of [-1,1]){
        const u=x+side*2.065;
        g.quad([u,2.4,z-1.28],[u,2.4,z+1.28],[u,2.72,z+1.28],[u,2.72,z-1.28],cream);
      }
      g.floor(x,2.4,z,4.13,2.56,0xdbbc93);
      break;
    case 'hoop': {
      const s = x < 150 ? 1 : -1;
      box(0, 0, 0, w, 3.28, d, ink);
      box(0, 2.64, 0, 0.15, 1.38, 2.24, cream);
      box(0.52 * s, 2.71, 0, 0.92, 0.12, 0.91, rust);
      box(0.55 * s, 2.71, 0, 0.66, 0.13, 0.65, ink);
      break;
    }
    case 'barrier':
      for (const s of [-1, 1]) box(s, 0, 0, 0.26, 1, 0.54, ink);
      for (let i = -3; i <= 3; i++) box(i * 0.45, 0.58, 0, 0.45, 0.55, 0.22, i % 2 ? cream : rust);
      break;
    case 'slide':
      for (const s of [-1, 1]) box(s * 0.91, 0, -1.6, 0.24, h, 0.2, teal);
      for (let i = 0; i < 5; i++) box(0, 0.28 + i * 0.34, -1.6, 1.8, 0.12, 0.23, gold);
      g.quad([x - 1, 0.29, z + 2], [x + 1, 0.29, z + 2], [x + 1, 1.89, z - 1.6],
        [x - 1, 1.89, z - 1.6], rust, gold);
      break;
    case 'swing':
      box(0, 2.8, 0, 4, 0.23, 0.24, gold);
      for (const s of [-1, 1]) {
        box(s * 1.88, 0, 0, 0.2, 2.9, 0.4, rust);
        box(s * 0.86, 0.55, 0, 1.08, 0.16, 0.65, teal);
        for (const a of [-1, 1]) box(s * 0.86 + a * 0.48, 0.65, 0, 0.05, 2.2, 0.05, ink);
      }
      break;
    case 'fountain':
      box(0, 0, 0, w, 0.64, d, cream);
      box(0, 0.64, 0, w - 0.62, 0.045, d - 0.62, sea);
      box(0, 0.67, 0, 1.48, 0.52, 1.48, 0xbb8772);
      oval(g, x, 1.20, z, 1.92, 1.92, cream);
      oval(g, x, 1.22, z, 1.68, 1.68, sea);
      box(0, 1.22, 0, 0.32, 0.62, 0.32, mint);
      if (detail) {
        ring(g, x, 0.702, z, 1.75, 0.059, 0x63b7ae);
        for (let i = 0; i < 8; i++) {
          const a = i * Math.PI / 4, dx = Math.sin(a), dz = Math.cos(a);
          const jet = (r, y, t) => [x + r * dx + t * dz, y, z + r * dz - t * dx];
          g.quad(jet(1.33, 0.7, -0.09), jet(1.33, 0.7, 0.09), jet(0.87, 1.23, 0.13), jet(0.87, 1.23, -0.13), mint, 0xc6f7db);
          oval(g, x + 1.33 * dx, 0.72, z + 1.33 * dz, 0.48, 0.38, mint);
          g.quad(jet(0.47, 2.05, -0.035), jet(0.47, 2.05, 0.035), jet(0, 1.73, 0.09), jet(0, 1.73, -0.09), 0xc6f7db, mint);
          g.quad(jet(0.73, 1.23, -0.03), jet(0.73, 1.23, 0.03), jet(0.47, 2.05, 0.035), jet(0.47, 2.05, -0.035), mint, 0xc6f7db);
        }
      }
      break;
    default: return false;
  }
  return true;
}

const interiors = [
  { art: 'sunset', trim: 0x764e54, cloth: teal, light: 0x508894, accent: gold },
  { art: 'sail', trim: 0x304f6a, cloth: 0x325e88, light: 0x6dbccc, accent: 0xff9c67, tiles: [0xba9377, 0xcba889, 0xb48a70] },
  { art: 'forest', trim: 0x473c3d, cloth: 0x38634d, light: 0x96bd77, accent: 0xf7cb72, tiles: [0x765346, 0x886149] },
  { art: 'skyline', trim: 0x473658, cloth: 0x713e6a, light: 0xc26b88, accent: 0xffbc96, tiles: [0x5f4f61, 0x665668, 0x70586b] },
  { art: 'desert', trim: 0x824736, cloth: 0xb2503b, light: 0xe89b56, accent: 0xffda8f, tiles: [0xc28864, 0xb97956, 0xbe805f] },
  { art: 'alpine', trim: 0x335968, cloth: 0x317b7d, light: 0x7ad6bc, accent: 0xe5f6d9, tiles: [0x768895, 0x8c9ba1] },
];

function interiorStyle(room) {
  if (interiors[room.finish]) return interiors[room.finish];
  // Give the three purchasable addresses different looks regardless of district.
  const owned = APARTMENT_IDS.indexOf(room.id);
  if (owned >= 0) return interiors[[0, 1, 3][owned]];
  let seed = room.wallColor;
  for (const ch of room.district + room.id) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0;
  return interiors[seed % interiors.length];
}

function homeFloor(g, room, style, scale=1) {
  const { w, d } = room;
  const { art, tiles, cloth, light, accent, trim } = style;
  const plank = art === 'sail' || art === 'skyline';
  const across = art === 'skyline';
  const unit = art === 'forest' ? 1.23 : 1.05;
  const cols = Math.ceil(w / ((plank ? across ? 3.4 : .63 : unit)*scale));
  const rows = Math.ceil(d / ((plank ? across ? .65 : 3 : unit)*scale));
  const dx = w / cols, dz = d / rows;
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
    const x = (i + .5) * dx - w / 2, z = (j + .5) * dz - d / 2;
    const color = tiles[(i + j * (art === 'desert' ? 2 : 1)) % tiles.length];
    if (art === 'forest') {
      // Basket weave, alternating the grain of adjacent parquet squares.
      const turn = (i + j) % 2;
      for (const s of [-1, 1]) g.floor(x + (turn ? s * dx / 4 : 0), .004, z + (turn ? 0 : s * dz / 4),
        dx / (turn ? 2 : 1) - .018, dz / (turn ? 1 : 2) - .018, color);
    } else g.floor(x, .004, z, dx - .022, dz - .022, color);
  }
  if (art === 'skyline') {
    const rings = [[.45, .36, trim], [.41, .32, accent], [.39, .3, cloth], [.27, .2, light], [.21, .14, trim]];
    for (const [i, [rw, rd, color]] of rings.entries()) {
      oval(g, 0, .013 + i * .002, 0, w * rw, d * rd, color);
    }
  } else if (art === 'forest' || art === 'desert') {
    const rw = w * (art === 'forest' ? .43 : .29), rd = d * (art === 'forest' ? .29 : .51);
    g.floor(0, .013, 0, rw, rd, trim);
    g.floor(0, .016, 0, rw - .19, rd - .19, cloth);
    for (let i = -3; i <= 3; i++) {
      const width = rw * (.48 - .12 * Math.abs(i));
      g.floor(0, .019, i * rd * .09, width, rd * .09, accent);
      if (Math.abs(i) < 2) g.floor(0, .021, i * rd * .09, width * .38, rd * .09, light);
    }
    for (const s of [-1, 1]) g.floor(s * rw * .38, .019, 0, .07, rd * .83, light);
  } else {
    const nautical = art === 'sail';
    const rw = w * (nautical ? .45 : .24), rd = d * (nautical ? .3 : .52);
    g.floor(0, .013, 0, rw, rd, cloth);
    for (let i = -3; i <= 3; i++) g.floor(0, .017, rd * i * .133, rw, rd * (nautical ? .064 : .027),
      Math.abs(i) === 2 ? light : cream);
    for (const s of [-1, 1]) g.floor(s * rw * .41, .02, 0, .09, rd, accent);
  }
}

function wallPrint(g, back, style) {
  const { art, trim, light, accent } = style;
  const y = 1.17, z = back - .06;
  if (art === 'sunset') {
    panel(g, 0, y, z, 1.36, .76, gold, 0xe97862);
    panel(g, -.28, 1.43, z - .01, .29, .29, cream);
    panel(g, 0, y, z - .02, 1.36, .28, teal, mint);
    return;
  }
  panel(g, 0, y, z, 1.36, .76, accent, art === 'skyline' ? trim : light);
  if (art === 'sail') {
    panel(g, 0, y, z - .01, 1.36, .23, trim, sea);
    panel(g, 0, y + .19, z - .02, .73, .09, ink);
    for (let i = 0; i < 5; i++) {
      const width = .36 - i * .07;
      panel(g, width / 2, y + .3 + i * .08, z - .02, width, .08, cream);
      if (i < 4) panel(g, -.04 - width * .34, y + .3 + i * .08, z - .02, width * .68, .08, rust);
    }
  } else if (art === 'skyline') {
    for (let i = -3; i <= 3; i++) {
      const h = [.21, .42, .33, .59, .27, .47, .19][i + 3];
      panel(g, i * .192, y, z - .01, .192, h, ink);
      panel(g, i * .192, y + h - .11, z - .02, .065, .065, gold);
    }
  } else if (art === 'desert') {
    panel(g, .32, y + .41, z - .01, .23, .23, cream);
    panel(g, 0, y, z - .01, 1.36, .18, trim, rust);
    panel(g, -.2, y + .11, z - .02, .1, .5, teal);
    for (const side of [-1, 1]) {
      const base = y + .31 + side * .05;
      panel(g, -.2 + side * .12, base, z - .02, .14, .08, teal);
      panel(g, -.2 + side * .15, base + .08, z - .02, .08, .1, teal);
    }
  } else {
    const forest = art === 'forest';
    for (const i of [-1, 1, 0]) for (let j = 0; j < 6; j++) {
      const h = i ? .084 : .111;
      const width = forest ? [.08, .4, .26, .32, .19, .09][j] : .56 * (6 - j) / 6;
      const color = i ? trim : style.cloth;
      panel(g, i * .4, y + j * h, z - (i ? .01 : .02), width, h, !forest && j > 3 ? cream : color);
    }
  }
}

function classicFloor(g, room, scale=1) {
  const { w, d } = room;
  const colors = [0x915e54, 0x84544f, 0x875953, 0x906056, 0x835650, 0x956555];
  const rows = Math.ceil(d / (0.43*scale)), step = d / rows;
  for (let i = 0; i < rows; i++) {
    const z = -d / 2 + (i + 0.5) * step;
    let left = -w / 2;
    for (let j = 0; left < w / 2; j++) {
      const right = Math.min(w / 2, left + (j ? 3.3 : 1.1 + (i % 3) * 1.1)*scale);
      const width = right - left;
      if (width > 0.04) {
        g.floor((left + right) / 2, 0.004, z, width - 0.025, step - 0.022, colors[(i * 7 + j * 5) % colors.length]);
        if (scale<=1.18 && width > 1.4 && (i + j) % 2) g.floor(left + 0.62, 0.006, z + 0.07, 0.85, 0.026, 0xa26c5c);
      }
      left = right;
    }
  }
  g.floor(0, 0.014, 0, w * 0.39, d * 0.4, cream);
  g.floor(0, 0.017, 0, w * 0.39 - 0.32, d * 0.4 - 0.32, 0x975563);
  for (let i = -2; i <= 2; i++) g.floor(0, 0.02, i * d * 0.063, 1.4 - Math.abs(i) * 0.4, 0.28, gold);
  for (const s of [-1, 1]) for (let i = -4; i <= 4; i+=scale>1.18?2:1) {
    g.floor(w * 0.133 * s, 0.021, d * i * 0.034, 0.12, 0.15, 0xe7b794);
    g.floor(w * i * 0.041, 0.013, d * 0.2 * s, 0.12, 0.22, cream);
  }
}

function houseplant(g, x, y, z) {
  g.box(x, y, z, 0.32, 0.28, 0.32, rust);
  g.box(x, y + 0.24, z, 0.38, 0.08, 0.38, cream);
  for (let i = 0; i < 7; i++) {
    const a = i * Math.PI * 2 / 7, dx = Math.cos(a), dz = Math.sin(a);
    const leaf = (r, h, t) => [x + dx * r + dz * t, y + h, z + dz * r - dx * t];
    const height = i % 2 ? 0.93 : 0.66;
    g.quad(leaf(0, 0.31, 0), leaf(0.2, 0.58, -0.12), leaf(i % 2 ? 0.25 : 0.46, height, 0),
      leaf(0.2, 0.58, 0.12), 0x266156, i % 2 ? 0x89b652 : 0x6eaa76);
  }
}

// Carry the shutter, windows and yellow loading paint from the patrol insert
// into the playable room. All of this shares the original room's static batch.
function canalDepot(g, { w, d, fixtures }) {
  const back = d / 2 - .16, front = -back, width = w - .26, navy = 0x182639;
  const stripe = (x, z, direction) => {
    panel(g, x, .04, z, .29, 2.53, navy);
    for (let j = 0; j < 5; j++) {
      const y = .15 + j * .48, rise = direction * .14;
      g.quad([x-.14,y,z+.01], [x+.14,y+rise,z+.01],
        [x+.14,y+rise+.22,z+.01], [x-.14,y+.22,z+.01], 0xe98b32, gold);
    }
  };
  panel(g, 0, 0, back, width, 5.5, 0x273f53, 0x316579);
  panel(g, 0, gateHeight, front, width,5.5-gateHeight, 0x365568, 0x1e354b);
  for (const side of [-1, 1]) {
    const x = side * (w / 2 - .16);
    g.quad([x,0,front], [x,0,back], [x,5.5,back], [x,5.5,front], 0x27394b, 0x397080);
    const span = (width-gateWidth)/2, centre=side*(gateWidth+span)/2;
    panel(g, centre, 0, front, span,gateHeight,0x1e2a40,0x3c6171);
    for (let i = 1; i <= 9; i++) {
      const at = side * (.67 * i + .56);
      if(i>1)panel(g, at, .06, front + .014, .047, 5.32, 0x21314a, 0x245066);
      panel(g, at, .06, back - .014, .047, 5.32, 0x1e3349, 0x2d485d);
    }
    for (const z of [front, back]) {
      const offset = z < 0 ? .03 : -.03;
      panel(g, centre, .82, z + offset, span, .113, 0xc57938);
      panel(g, centre, .11, z + offset, span, .22, navy);
      const windowX = side * (z < 0 ? 4.22 : 4.67);
      panel(g, windowX, 1.48, z + 2*offset, 3.01, 1.56, navy);
      for (let j = -1; j <= 1; j++) for (let row = 0; row < 2; row++) {
        const warm = z > 0 && side > 0;
        panel(g, windowX + j * .965, 1.55 + row * .748, z + 2.5*offset, .90, .65,
          warm ? 0xffb070 : 0x285c84, warm ? 0xdb7c77 : 0x548d9e);
      }
    }
    g.box(side * 2.18, 0, back - .13, .22, 3.71, .14, 0x122133);
    const jamb=side*(gateWidth/2+.18);
    g.box(jamb,0,front+.15,.32,gateHeight,.27,0x243246);
    stripe(jamb,front+.29,side);
    g.box(side*1.93,2.98,front+.16,.27,.55,.16,navy);
    panel(g,side*1.93,3.05,front+.25,.17,.41,0xffe7af,0xfffce2);
    g.floor(side * 2.94, .016, 0, .112, d - .4, gold);
    for (let i = -2; i <= 2; i++) {
      const z = i * 2.32;
      g.box(x - side * .05, 0, z, .14, 5.41, .19, 0x192d44);
      g.floor(side * 3.39, .016, z, .78, .097, 0xc89257);
    }
  }
  for (const z of [-3.94, 0, 3.94]) {
    g.box(0, 4.66, z, width, .35, .17, navy);
    g.box(0, 4.55, z, 3.87, .12, .24, 0xafcbd3);
    g.floor(0, 4.54, z, 3.76, .18, 0xfff6dc);
  }
  panel(g, 0, 0, back - .08, 4.2, 3.3, 0x132838);
  for (let i = 0; i < 14; i++) panel(g, 0, .06 + i * .221, back - .11, 4.12, .201,
    i === 4 ? 0xd08030 : 0x1c4f70, i === 4 ? 0xffc54b : 0x326d8b);
  panel(g, 0, 3.11, back - .21, 4.61, .84, navy);
  sign(g, 0, 3.26, back - .24, 'KANALHOF', .108, gold);
  panel(g,0,2.99,front+.18,3.12,.732,navy);
  sign(g,0,3.116,front+.21,'TOR 10',.094,gold,1);
  for (const f of fixtures) {
    const { x, z, h } = f;
    g.floor(x, .015, z, f.w + .35, f.d + .23, 0x313247);
    if (f.kind === 'crate') {
      for (const side of [-1, 1]) {
        const rim = x + side * .55;
        g.floor(rim, h + .01, z, .093, f.d, gold);
        for (const edge of [-1, 1]) panel(g, rim, 0, z + edge * (f.d / 2 + .01), .093, h, 0xd28143, gold);
      }
      g.box(x + f.w / 2, .43, z - .19, .04, .26, .39, cream);
    } else if (f.kind === 'shelf') {
      for (let i = 0; i < 3; i++) {
        const level = h * [.3, .63, .94][i] + .065;
        g.box(x - .43, level, z, .23, .25, .85, [rust, 0xbc815c, steel][i], .64);
        g.box(x - .55, level + .07, z, .018, .11, .29, cream);
      }
    }
  }
}

// The room shell and collision-aligned furniture bases are supplied by world.mjs.
// The taps, backsplash and cupboard fronts stay in the room batch. The
// stream and the hot ring are the only moving parts of the kitchen.
function galley(g,{x,z,w,d,h},style){
  const {cloth,accent,light,trim}=style;
  const front=z+d/2,back=z-d/2+.035;
  g.box(x,h-.052,z,w+.031,.066,d+.029,0xf5cb8d);
  for(let i=0;i<4;i++){
    const k=x+(i-1.5)*w/4;
    panel(g,k,.058,front+.008,w/4-.025,h-.127,trim,cloth);
    panel(g,k,h-.22,front+.018,.256,.034,accent);
  }
  const oven=x+.64;
  panel(g,oven,.131,front+.022,1.14,.634,ink);
  panel(g,oven,.207,front+.026,.976,.452,0x312736,0x694039);
  g.box(oven,.61,front+.045,.87,.043,.063,steel);
  for(let i=0;i<3;i++)panel(g,oven-.29+.294*i,.337,front+.031,.192,.035,0xff9252);
  panel(g,x-.94,.24,front+.027,.341,.47,cream);
  for(let j=0;j<2;j++)panel(g,x-.94,.29+j*.063,front+.033,.34,.034,rust);
  g.box(x,h,back,w,1.161,.068,trim);
  for(let i=0;i<7;i++)for(let j=0;j<3;j++){
    const color=(i+j)%3===2?light:cloth;
    panel(g,x+(i-3)*w/7,h+.023+j*.329,back+.04,w/7-.013,.316,color,light);
  }
  g.box(x,1.935,back+.122,w+.027,.694,.371,trim);
  g.floor(x,1.934,back+.122,w+.023,.371,0xffdf8a);
  panel(g,x,1.94,back+.312,w-.035,.04,0xffdf8a);
  for(let i=0;i<4;i++){
    const xx=x+(i-1.5)*w/4;
    panel(g,xx,2.001,back+.314,w/4-.018,.601,cloth,light);
    panel(g,xx+(i%2?-.224:.224),2.083,back+.322,.029,.152,accent);
  }
  // One recessed sink with a bent tap, a soap dispenser and two hotplates.
  const tap=x-.63;
  g.floor(tap,h+.024,z,.83,.615,steel);
  g.floor(tap,h+.026,z,.68,.472,ink);
  g.floor(tap,h+.03,z,.571,.39,teal);
  g.box(tap,h+.014,z-.29,.061,.38,.067,steel);
  g.box(tap,h+.374,z-.161,.068,.056,.323,0xbad7e0);
  g.box(tap,h+.304,z-.024,.067,.082,.078,steel);
  for(const k of [-1,1])panel(g,tap+k*.174,h+.019,z-.281,.091,.085,k>0?rust:0x4faee0);
  g.floor(oven,h+.022,z,.965,.718,ink);
  for(const k of [-1,1]){
    oval(g,oven+k*.218,h+.026,z,.349,.349,steel);
    oval(g,oven+k*.218,h+.03,z,.287,.287,0x263146);
    g.floor(oven+k*.218,h+.025,z+.283,.09,.028,rust);
  }
  panel(g,x+.739,h+.484,back+.124,.876,.025,steel);
  for(let i=-1;i<=1;i++){
    const col=x+.739+i*.246;
    panel(g,col,h+.231,back+.14,.022,.273,cream);
    panel(g,col,h+.159,back+.148,.093,.127,i?steel:accent);
  }
}

export function drawRoomDetails(g, room) {
  if (room.id === 'b:-3:1:1') return canalDepot(g, room);
  const { kind, w, d, fixtures } = room;
  const back = d / 2 - 0.16;
  const industrial = ['warehouse', 'garage', 'hangar', 'barracks'].includes(kind);
  const home = kind === 'house' || kind === 'apartments';
  const style = home ? interiorStyle(room) : null;
  const trim = industrial ? gold : style?.trim ?? teal;
  const added=home?fixtures.filter(f=>f.id?.startsWith('own:')).length:0;
  const privateSuite=home&&fixtures.some(f=>f.id==='flat:shower'||f.id==='flat:equipment');
  // Keep the same collision boxes, print, rug and furnishings. Wider floor
  // boards leave room for the extra shower, gym and player-built furniture.
  const scale=privateSuite?(added>4?2.05:1.57):added>4?1.32:1;
  panel(g, 0, 0.06, back, w, 0.16, trim);
  panel(g, 0, 2.22, back, w, 0.19, trim);
  if (home) {
    if (style.art === 'sunset') classicFloor(g, room, scale);
    else homeFloor(g, room, style, scale);
    for (const s of [-1, 1]) {
      const cx = w * s * 0.284;
      for (const edge of [-1, 1]) {
        panel(g, cx + edge * w * 0.12, 0.75, back - 0.15, 0.32, 1.48, style.cloth, style.light);
        panel(g, cx + edge * w * 0.12, 1.32, back - 0.16, 0.34, 0.095, style.accent);
      }
      g.box(cx, 0.81, back - 0.13, w * 0.24 + 0.47, 0.1, 0.29, cream);
    }
    panel(g, 0, 1.03, back - 0.04, 1.64, 1.04, ink);
    panel(g, 0, 1.1, back - 0.05, 1.5, 0.9, cream);
    wallPrint(g, back, style);
  } else if(kind==='cinema'){
    aisle(g,w,d);
  } else if (industrial) {
    for (const s of [-1, 1]) g.floor(s * 2.9, 0.016, 0, 0.12, d, gold);
  } else {
    for (let i = 1; i < d; i++) g.floor(0, 0.01, i - d / 2, w, 0.033, 0x483e58);
    for (let i = 1; i < w; i++) g.floor(i - w / 2, 0.01, 0, 0.033, d, 0x483e58);
  }
  if (kind !== 'cinema') {
    for (const s of [-1, 1]) {
      const x = s * w * 0.284;
      panel(g, x, 0.89, back - 0.04, w * 0.24, 1.16, ink);
      panel(g, x, 0.99, back - 0.06, w * 0.24 - 0.22, 0.96, 0xf6b385, 0x6c95ab);
      for (let i = 0; i < 6; i++) panel(g, x + (i - 2.5) * (w * 0.24 - 0.22) / 6,
        0.99, back - 0.08, (w * 0.24 - 0.22) / 6, 0.14 + (i * 7 % 4) * 0.108, 0x505973);
      panel(g, x, 0.99, back - 0.1, 0.075, 0.96, ink);
    }
    const label = ({'b:0:0:store':'FINA','b:1:0:store':'STUDIO','b:6:-5:0':'SPITAL','b:-3:-6:1':'ZOLL'})[room.id] ??
      signs[kind]?.[0] ?? ({ pizzeria: 'PIZZA', gym: 'GYM', warehouse: 'LAGER' })[kind];
    if (label) {
      const c = Math.min(0.16, w * 0.29 / (label.length * 4));
      panel(g, 0, 1.29, back - 0.06, w * 0.31, 0.94, ink);
      sign(g, 0, 1.76 - 2.5 * c, back - 0.1, label, c, gold);
    }
  }
  const furnished = added>4||privateSuite;
  const secret = bookShelf(room);
  for (const f of fixtures) {
    const { x, z, w, h, d, color } = f;
    const compact = furnished && f.id?.startsWith('own:');
    const face = z - d / 2 - 0.018;
    g.floor(x + 0.09, home ? 0.009 : 0.014, z - 0.08, w + 0.24, d + 0.22, home ? 0x623f43 : 0x403750);
    switch (f.kind) {
      case 'shower': {
        const wall=z+d/2-.134;
        for(let ix=-1;ix<=1;ix++)for(let iy=0;iy<5;iy++)
          panel(g,x+ix*.54,.12+.472*iy,wall-.018,.528,.462,(ix+iy)%2?0x2d7185:0x296779);
        panel(g,x-.22,1.06,wall-.065,.045,1.21,steel);
        g.box(x-.22,2.25,wall-.29,.045,.052,.49,steel);
        g.box(x-.22,2.18,wall-.51,.397,.092,.39,cream);
        g.floor(x-.22,2.159,wall-.51,.34,.34,teal);
        panel(g,x-.22,1,wall-.091,.32,.09,steel);
        for(const side of [-1,1])panel(g,x-.22+side*.121,1.02,wall-.144,.056,.09,side>0?0x44b4ec:rust);
        g.box(x+.48,1.47,wall-.114,.45,.058,.213,cream);
        for(const side of [-1,1])panel(g,x+.48+side*.087,1.53,wall-.134,.095,.21-.043*side,side>0?gold:teal);
        g.box(x,2.37,face,w,.14,.095,steel);
        for(let i=0;i<5;i++)panel(g,x+w/2-.082-i*.121,.159,face-.031*(i%2),.144,2.216,i%2?0x69b9bc:0xa2e3d7);
        g.floor(x-.21,.107,z,.31,.31,steel);
        g.floor(x,.023,face-.39,1.17,.68,0x5496a5);
        break;
      }
      case 'gym-mat':
        if(f.id==='flat:gym-mat') {
          for(const side of [-1,1])g.floor(x+side*.54,h+.003,z,.04,d-.18,cream);
          for(const side of [-1,1])g.floor(x,h+.003,z+side*.68,.94,.037,cream);
          g.floor(x,h+.004,z,.22,.22,gold);
        }
        break;
      case 'cabinet':
        houseplant(g, x, h, z);
        break;
      case 'sofa':
        for (const s of [-1, 1]) {
          g.box(x + s * w * 0.44, h * 0.5, z, 0.19, h * 0.36, d * 0.92, 0x854e42);
          const cushion = style && style.art !== 'sunset' ? style.light : 0x499a91;
          g.box(x + s * w * 0.20, h * 0.88, z + d * 0.13, 0.47, 0.19, 0.52, s > 0 ? style?.accent ?? gold : cushion);
        }
        break;
      case 'table':
        if (home) {
          // The kitchen in apartment 101 has the props from the opening film.
          if(room.id===HOME_ID&&room.unit==='suite:1:1'&&!f.id?.startsWith('own:'))break;
          if (!compact) {
            g.box(x - 0.2, h, z, 0.54, 0.06, 0.38, teal);
            g.box(x - 0.2, h + 0.06, z, 0.48, 0.034, 0.32, cream);
          }
          g.box(x + 0.29, h, z + 0.12, 0.22, 0.21, 0.22, cream);
          g.floor(x + 0.29, h + 0.215, z + 0.12, 0.15, 0.15, 0x432737);
        } else if (kind === 'pizzeria' || kind === 'restaurant' || kind === 'cafe') {
          g.floor(x, h + 0.01, z, w * 0.42, d, rust);
          oval(g, x, h + 0.02, z, 0.75, 0.75, cream);
          oval(g, x, h + 0.03, z, 0.63, 0.63, gold);
          for (let i = 0; i < 5; i++) g.floor(x + Math.cos(i * 1.26) * 0.18, h + 0.04,
            z + Math.sin(i * 1.26) * 0.18, 0.105, 0.105, rust);
        }
        break;
      case 'partition':
        panel(g, x, 1, face, 1.28, 0.98, 0x66434d);
        panel(g, x, 1.08, face - 0.02, 1.12, 0.82, 0xffbd75, 0xdf7764);
        panel(g, x - 0.25, 1.43, face - 0.04, 0.27, 0.28, cream);
        for (let i = -3; i <= 3; i++) panel(g, x + 0.16 * i, 1.08, face - 0.06,
          0.16, 0.31 - Math.abs(i - 1) * 0.047, teal);
        break;
      case 'chair':
        if(kind==='cinema'){cinemaSeat(g,x,z,w,d,h);break;}
        g.box(x, h, z + (f.heading ? 1 : -1) * d * 0.41, w, 0.58, 0.14, color);
        if(compact)g.floor(x,h+.012,z,w*.89,d*.72,cream);
        else g.box(x, h, z, w * 0.89, 0.055, d * 0.72, cream);
        break;
      case 'bed':
        g.box(x, h * 0.88, z + d * 0.23, w * 0.69, 0.09, 0.42, cream);
        g.box(x, h * 0.88, z - d * 0.16, w * 0.91, 0.06, d * 0.53, style?.cloth ?? teal);
        break;
      case 'desk':
      case 'counter':
        g.box(x, h, z, 0.17, 0.31, 0.14, ink);
        g.box(x, h + 0.25, z, 0.84, 0.56, 0.14, ink);
        panel(g, x, h + 0.31, z - 0.08, 0.7, 0.43, teal, mint);
        for (let i = 0; i < 3; i++) panel(g, x - 0.11, h + 0.39 + i * 0.11, z - 0.09, 0.29, 0.04, cream);
        g.box(x, h, z - d * 0.34, 0.59, 0.05, 0.18, ink);
        break;
      case 'shelf':
        if (f === secret) {
          // A loose blue volume with a little brass star on the room-facing spine.
          const edge = x - w * .5, base = h * .63 + .066;
          const stripe=(offset,y,center,width,height,tone)=>{
            const at=edge-offset,l=center-width/2,r=center+width/2;
            g.quad([at,y,l],[at,y,r],[at,y+height,r],[at,y+height,l],tone,tone);
          };
          for (let i = -3; i <= 3; i++) {
            if (i === 0) continue;
            stripe(.042,base,z+i*.19,.16,.232+(i&1)*.06,
              [cream, rust, mint, ink, steel, cream, rust][i+3]);
          }
          g.box(edge - .08,base,z,.17,.313,.188,0x16549a);
          for (const dy of [.028,.262]) stripe(.17,base+dy,z,.187,.018,gold);
          stripe(.171,base+.087,z,.032,.134,gold);
          stripe(.175,base+.136,z,.122,.036,gold);
        }
        if(kind==='shop'||kind==='shopping') {
          const palette=[0xf3ca77,0x97cead,0xf28a57,0xcc5358,0x7bbcdf,0x734482];
          const stripe=palette[(f.id.length+w|0)%palette.length];
          g.box(x,h,z,w,.09,d,stripe);
          for(let i=-2;i<=2;i++) {
            const tone=palette[(i+3)%6];
            const offset=w>d?i*w*.17:0;
            g.box(x+offset,h+.09,z+(w>d?0:i*d*.17),Math.min(w*.145,.32),.21+(i%2)*.06,Math.min(d*.14,.32),tone);
          }
          if(d>w) for(const side of [-1,1]) for(let i=-2;i<=2;i++){
            const px=x+side*(w*.5+.02),pz=z+i*d*.18,span=d*.074;
            for(let row=0;row<2;row++){
              const y=h*(.11+row*.44);
              g.quad([px,y,pz-span],[px,y,pz+span],[px,y+h*.32,pz+span],[px,y+h*.32,pz-span],
                palette[(i+2+row)%6],cream);
            }
          }
        }
        if(room.id==='b:1:0:store') {
          panel(g,x,h*.14,face,w*.88,h*.79,0x201e37);
          for(let i=-1;i<=1;i++) {
            const c=[0xef7056,0x59d0b7,0xf5b666][i+1],cx=x+i*w*.28;
            panel(g,cx,h*.23,face-.02,w*.21,h*.57,c);
            panel(g,cx,h*.61,face-.03,w*.268,h*.14,c);
            panel(g,cx,h*.74,face-.04,w*.08,h*.09,0x26203a);
          }
          break;
        }
        if(room.id==='b:0:0:store') {
          for(let row=0;row<3;row++) for(let i=0;i<10;i++) {
            const shade=[0xee9651,0xffdb95,0x517998,0x82c2b3,0xcc4b55][(row*3+7*i)%5];
            panel(g,x+(i-4.5)*w*.093,h*(.06+row*.31),face-.03,w*.081,h*(.16+((row+i)%3)*.032),shade);
          }
          break;
        }
        if(room.id==='b:6:-5:0') {
          panel(g,x,h*.42,face,w,.22,cream);
          panel(g,x,h*.22,face-.01,.22,h*.52,cream);
        }
        if (home && !compact) houseplant(g, x, h, z);
        for (let row = 0; row < 2; row++) for (let j = 0; j < 5; j+=compact?2:1) {
          panel(g, x + (j - 2) * w * 0.18, h * (0.32 + row * 0.32), face,
            w * 0.145, h * (j % 2 ? 0.22 : 0.16), [rust, mint, cream, gold, steel][(j + row) % 5]);
        }
        break;
      case 'screen':
        auditorium(g,x,face,w);
        // The fallback skyline stays behind the widest projected image.
        panel(g,x,1.12,face-.114,7.67,3.17,0xffad74,0x70578f);
        panel(g,x,2.27,face-.115,1.31,1.18,gold);
        for(let i=0;i<25;i++)panel(g,x+(i-12)*.304,1.12,face-.116,.307,.33+i*11%8*.16,ink);
        break;
      case 'arcade':
      case 'ticket':
        panel(g, x, h * 0.37, face, w * 0.8, h * 0.47, ink);
        for (let j = -2; j <= 2; j++) panel(g, x + j * w * 0.12, h * 0.58 + (j % 2) * 0.09,
          face - 0.02, w * 0.08, 0.095, j % 2 ? gold : mint);
        panel(g, x, h * 0.27, face, w * 0.77, 0.11, gold);
        break;
      case 'oven':
      case 'kitchen':
        if (f.kind === 'kitchen') {
          galley(g,f,style||interiorStyle(room));
          break;
        }
        panel(g, x, 0.21, face, w * 0.78, h * 0.5, ink);
        for (const side of [-1, 1]) {
          panel(g, x + side * 0.2, 0.38, face - 0.02, 0.21, 0.13, rust, gold);
          g.box(x + side * 0.32, h, z, 0.47, 0.04, 0.43, ink);
        }
        break;
      case 'equipment':
        if(f.id==='flat:equipment') {
          g.box(x,h,z,w,.107,d,ink);
          g.floor(x,h+.114,z,w-.16,d-.15,0xcb6243);
          for(const side of [-1,1]) {
            g.box(x+side*.54,h,z+.18,.093,.947,.102,steel);
            panel(g,x+side*.54,1.339,z+.113,.125,.071,ink);
            g.box(x+side*.736,1.27,z+.04,.174,.43,.43,ink);
            g.box(x+side*.866,1.348,z+.04,.063,.268,.285,gold);
          }
          g.box(x,1.434,z+.04,1.83,.074,.076,steel);
          panel(g,x,1.833,z+.39,1.29,.451,ink);
          sign(g,x,1.892,z+.351,'GYM',.065,gold);
          break;
        }
        g.box(x, h, z, 0.14, 0.67, 0.18, ink);
        g.box(x, h + 0.64, z, 1.73, 0.12, 0.1, steel);
        for (const s of [-1, 1]) g.box(x + s * 0.72, h + 0.45, z, 0.21, 0.5, 0.47, ink);
        break;
      case 'tools':
      case 'locker':
        for (let i = 0; i < 4; i++) panel(g, x, h * (0.51 + 0.1 * i), face, w * 0.65, 0.052, ink);
        break;
      case 'crate':
        for (const s of [-1, 1]) g.box(x + s * w * 0.33, 0, z, 0.09, h + 0.02, d + 0.04, ink);
        break;
      case 'planter':
        g.box(x, h, z, w * 0.67, 0.38, d * 0.66, 0x668757);
        if(compact)panel(g,x,h+.36,z,w*.43,.35,0x668757,0x89a969);
        else g.box(x, h + 0.36, z, w * 0.43, 0.35, d * 0.47, 0x89a969);
        break;
    }
  }
}
