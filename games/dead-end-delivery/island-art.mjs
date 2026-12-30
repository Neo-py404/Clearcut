import { looseStones } from './on-foot.mjs';
import { createLunaPark } from './park-art.mjs';
import { onRide } from './park-rides.mjs';
import { countryRoads, groundLevel, basinHeight, bridges, roadSection as section, railOffset, liftFor, onCountryRoute, railLine, SEA_LEVEL, STEP, terrainHeight,
  parkways, trails, trainAt, trainStops, waterways, WORLD_LIMIT, sandPatch, growsGrass } from './island.mjs';
import { createRailEffects, trainCars } from './rail-incident.mjs';
import { propsFor } from './map.mjs';
import { countryBlock, outsideGardens } from './outskirts.mjs';
import { countrysideHouse } from './outskirts-art.mjs';
import { closedSite } from './city-damage-art.mjs';
import {relayId,storms} from './summit.mjs';
import {landingFields} from './summit-art.mjs';
import { sign } from './city-art.mjs';
import { canopy } from './canopy.mjs';
import { lichtBlock } from './licht.mjs';
import { inAlps } from './alpen.mjs';
import {drawBeach,drawFurniture} from './strand-art.mjs';
import {reservedOuter} from './outer-islands.mjs';
import {drawOuter} from './outer-art.mjs';
import {waterDepth} from './dive.mjs';
import { drawAlps } from './alpen-art.mjs';
import { pineTree,createForest } from './pinewood-art.mjs';
import { inWoods } from './pinewood-sites.mjs';

const CHUNK = 120, DEG = 180 / Math.PI;
const ink = 0x32344c, cream = 0xffebbd, teal = 0x1b686e, gold = 0xffbe43, rust = 0xcd5742;
const inChunk = (p, x, z) => p.x >= x && p.z >= z && p.x < x + CHUNK && p.z < z + CHUNK;
const mix = (a, b, t) => {
  const v = Math.max(0, Math.min(t, 1));
  const ch = n => Math.round(((a >> n) & 255) * (1 - v) + ((b >> n) & 255) * v);
  return ch(16) << 16 | ch(8) << 8 | ch(0);
};

// Geometry.quad defaults to two colour bands. Sloping ground, root shadows
// and alternating tips need an independent colour at each corner.
function shadedQuad(g,a,b,c,d,ca,cb,cc,cd) {
  g.quad(a,b,c,d,ca,cc);
  const i=g.colors.length;
  for(const [j,color] of [[i-12,cb],[i-4,cd]]){
    g.colors[j]=color>>16;
    g.colors[j+1]=color>>8&255;
    g.colors[j+2]=color&255;
  }
}

// Intersect shoreline triangles with the sea plane rather than painting
// straight strips on a tile grid. The retreating foam points toward water.
function breaker(g,a,b,c){
  const line=[];
  const cut=(u,v)=>{
    if((u[1]<SEA_LEVEL)===(v[1]<SEA_LEVEL))return;
    const t=(SEA_LEVEL-u[1])/(v[1]-u[1]);
    line.push([u[0]+(v[0]-u[0])*t,u[2]+(v[2]-u[2])*t]);
  };
  cut(a,b);cut(b,c);cut(c,a);
  if(line.length!==2)return;
  const [m,n]=line,dx=n[0]-m[0],dz=n[1]-m[1],d=Math.hypot(dx,dz);
  if(d<.22)return;
  const low=a[1]<SEA_LEVEL?a:b[1]<SEA_LEVEL?b:c;
  const sign=Math.sign(dz*(low[0]-m[0])-dx*(low[2]-m[1]));
  const pt=(t,w,h)=>[m[0]+dx*t+sign*w*dz/d,SEA_LEVEL+h,m[1]+dz*t-sign*w*dx/d];
  const width=.4+.17*Math.sin(m[0]*.63+m[1]*.53);
  g.quad(pt(0,0,.029),pt(1,0,.029),pt(1,width,.019),pt(0,width,.019),0xfff6ce,0x99e5cd);
  for(let i=0;i<d/1.26;i++){
    if(i%3===2)continue;
    const t=(i+.11)*1.26/d,t1=Math.min(1,t+.83/d),w=.8+.6*Math.sin(i*m[1]+m[0])**2;
    if(t1>t)g.quad(pt(t,w,.047),pt(t1,w,.047),pt(t1,w+.13,.044),pt(t,w+.13,.044),0xc8f3e3);
  }
}

// The terrain uses the very same triangle diagonal and samples as groundLevel.
// Interpolate a separate tint at each corner so neighbouring chunks share
// their contours. Depth bands fade from foam to teal to open ocean.
function terrain(g, x, z, rich) {
  const tints=new Map();
  const vertex = (u, v) => {
    const y = basinHeight(u,v);
    const meadow = mix(0x588a56, 0xaeb655, .5 + Math.sin(u * .046) * Math.cos(v * .051) * .47+
      .18*Math.sin(u*.219+v*.287));
    const dry=sandPatch(u,v);
    const forest=mix(0x326454,0x799850,.48+.39*Math.sin(u*.136+v*.067));
    const grove=inWoods(u,v);
    const undergrowth=grove?mix(0x22433f,0x65734b,.42+Math.sin(u*.22+v*.19)*.43):forest;
    const leaf = mix(mix(meadow, undergrowth, grove?.92:(y - 8) / 28),0xba905c,dry);
    const step = basinHeight(u - 5, v + 5) - basinHeight(u + 5, v - 5);
    const scree = mix(0x716971,0xac8b72,.5+.47*Math.sin(u*.13-v*.1));
    const stone = mix(scree, 0xffedce, (y - 70) / 48);
    const shore=mix(0xb88758,0xf9da93,(y-SEA_LEVEL)*.91);
    const exposed=Math.max((y-40)/31, (Math.abs(step)-3.7)*.19);
    const land = mix(mix(shore, leaf, (y - 1.08) / 2.92), stone, exposed);
    const lit = step * .022;
    const sea = mix(mix(0x255579, 0x168699, (y + 12) / 9), 0x9de3bf, (y + 3) / 2.5);
    return { p: [u, y, v], wave: [u, SEA_LEVEL, v], sea, color: mix(land, lit < 0 ? ink : cream, Math.abs(lit)) };
  };
  function quad(a, b, c, d, surface, tint) {
    shadedQuad(g,a[surface],b[surface],c[surface],d[surface],a[tint],b[tint],c[tint],d[tint]);
  }
  const row = v => Array.from({ length: CHUNK / STEP + 1 }, (_, i) => vertex(x + i * STEP, v));
  let south = row(z);
  for (let v = z; v < z + CHUNK; v += STEP) {
    const north = row(v + STEP);
    for (let i = 0; i < north.length - 1; i++) {
      const u = x + i * STEP;
      if(inAlps(u+STEP/2,v+STEP/2))continue;
      if (u >= -270 && u < 480 && v >= -420 && v < 480) continue;
      const a = south[i], b = south[i + 1], c = north[i + 1], d = north[i];
      const high = Math.max(a.p[1], b.p[1], c.p[1], d.p[1]);
      if (high <= -12) continue;
      if (high > SEA_LEVEL && !(u < -270 && v >= -420 && v < 480)) quad(a,b,c,d,'p','color');
      if (Math.min(a.p[1], b.p[1], c.p[1], d.p[1]) <= SEA_LEVEL) {
        quad(a,b,c,d,'wave','sea');
        if(high>SEA_LEVEL && !(u < -270 && v >= -420 && v < 480)){
          breaker(g,a.p,b.p,c.p);
          breaker(g,c.p,d.p,a.p);
        }
      }
      if (high > SEA_LEVEL && high < 97 && !(u < -270 && v >= -420 && v < 480)) {
        tints.set(u*4096+v,[a.color,b.color,c.color,d.color]);
        const k = Math.abs((u * 7919 ^ v * 13981) >> 3);
        const tx = u + 1.4 + (k % 73) * .1, tz = v + 1.4 + (k % 61) * .12;
        const ty = basinHeight(tx,tz);
        if(ty<SEA_LEVEL+.05||reservedOuter(tx,tz)||onCountryRoute(tx,tz,1.45,true)||!outsideGardens({id:'hill:grass',x:tx,z:tz,w:0}))continue;
        const slope=high-Math.min(a.p[1],b.p[1],c.p[1],d.p[1]);
        if(!growsGrass(tx,tz,ty,slope)) {
          if(k%3)gravel(g,tx,ty,tz,k);
          else if(ty<1.37)reeds(g,tx,ty,tz,k);
        }else {
          grass(g,tx,tz,k);
          if(rich)undergrowth(g,u,v,slope,k);
        }
      }
    }
    south = north;
  }
  return tints;
}

// A soft contact shadow within a single walkable triangle. Use the same
// interpolated rim colour as the actual slope and avoid roads and seams.
function roots(g,tints,p) {
  const u=Math.floor(p.x/STEP)*STEP,v=Math.floor(p.z/STEP)*STEP;
  const colors=tints?.get(u*4096+v);
  if(!colors)return;
  const dx=p.x-u,dz=p.z-v;
  const radius=Math.min(p.kind==='shrub'?1:1.45,dx,dz,STEP-dx,STEP-dz,Math.abs(dx-dz)*.7);
  if(radius<.41)return;
  const [a,b,c,d]=colors,side=dx>dz?b:d;
  const tint=(x,z)=>{
    const t=Math.min(x,z)/STEP;
    return mix(mix(a,side,Math.abs(x-z)/(STEP*(1-t))),c,t);
  };
  const middle=[p.x,p.y+.045,p.z];
  const rim=Array.from({length:6},(_,i)=>{
    const x=radius*Math.cos(i*Math.PI/3),z=radius*Math.sin(i*Math.PI/3);
    return {pos:[p.x+x,basinHeight(p.x+x,p.z+z)+.045,p.z+z],c:tint(dx+x,dz+z)};
  });
  const dark=mix(tint(dx,dz),0x292030,.68);
  for(let j=0;j<6;j+=2){
    const left=rim[j],mid=rim[j+1],right=rim[(j+2)%6];
    shadedQuad(g,middle,left.pos,mid.pos,right.pos,dark,left.c,mid.c,right.c);
  }
}

// A small tilted chip rooted in the same triangle field as the ground.
// It replaces a tuft on dry banks rather than adding a collidable boulder.
function gravel(g,x,y,z,k) {
  const r=.24+(k%7)*.062;
  const points=[];
  for(let j=0;j<4;j++){
    const a=k+j*Math.PI/2,u=x+r*Math.cos(a),v=z+r*.74*Math.sin(a);
    points.push([u,basinHeight(u,v)-.08,v]);
  }
  const peak=[x,y+.32*r,z];
  for(let i=0;i<4;i++)g.quad(points[i],points[(i+1)%4],peak,peak,
    i%2?0x716164:0x94816f,y<3?0xe7cb9c:0xb5a598);
}

function reeds(g,x,y,z,k) {
  for(let i=-1;i<=1;i++){
    const u=x+i*.16;
    const tip=[u+i*.24,y+.52+((k+i+3)%5)*.108,z+i*.11];
    g.quad([u-.1,y-.24,z],[u+.1,y-.24,z+.09],tip,tip,0x2c5d46,0xc9c76c);
  }
  const head=y+.52+(k%5)*.108;
  g.quad([x-.062,head-.065,z],[x+.062,head-.065,z+.062],
    [x+.062,head+.24,z+.062],[x-.062,head+.24,z],0x773f32,0xe5b36d);
}

// The shallow park pond has nine existing stepping stones in its western
// half. Frame the two opposite banks and leave the centre free for play.
function pondMargin(g,pond) {
  const x=pond.x,z=pond.z;
  for(const k of [-1,1]){
    for(let i=0;i<6;i++){
      reeds(g,x+k*(pond.w/2-.41-(i%2)*.37),.15,z+1+i*1.21,13*i);
      if(i<3)reeds(g,x+k*(pond.w/2-1.15-i*1.18),.15,z+pond.d/2-.42,i+3);
    }
  }
  for(let i=0;i<13;i++){
    const u=x+pond.w/2-2.25-(i*13%9)*.74,v=z-5.4+i*.83;
    const r=.31+(i%4)*.072;
    const point=a=>[u+Math.cos(a+i)*r,.153,v+Math.sin(a+i)*.77*r];
    // Leave a notch between the two fans of the lily pad.
    const centre=[u,.153,v];
    for(let j=0;j<3;j++)g.quad(centre,point(j*1.88),point(j*1.88+.94),point((j+1)*1.88),
      0x256352,i%2?0x76a95f:0x90b967);
    if(i%3===0)for(let j=0;j<4;j++){
      const dx=Math.cos(j*1.57),dz=Math.sin(j*1.57);
      g.quad(centre,[u+dx*.13-dz*.11,.215,v+dz*.13+dx*.11],[u+dx*.23,.34,v+dz*.23],
        [u+dx*.13+dz*.11,.215,v+dz*.13-dx*.11],0xff968c,0xffefcb);
    }
  }
}

function grass(g,x,z,k) {
  const flower=k%4===0;
  for(let i=0;i<3;i++) {
    const a=k+i*2.37,dx=Math.cos(a),dz=Math.sin(a);
    const px=x+dx*.59,pz=z+dz*.59,y=basinHeight(px,pz);
    const tip=[px+dx*.29-dz*.19,y+.34+(k+i)%4*.128,pz+dz*.29+dx*.19];
    const leaf=[px-dx*.17+dz*.32,y+.27+(k+i)%3*.092,pz-dz*.17-dx*.32];
    shadedQuad(g,[px-dz*.21,y-.18,pz+dx*.21],tip,[px+dz*.21,y-.18,pz-dx*.21],leaf,
      0x285b45,y>38?0xcbb570:0xb4be58,0x39734c,0x92aa50);
    if(flower&&i!==1){
      const [u,h,v]=tip;
      g.quad([u-.2,h,v-.1],[u,h+.17,v],[u+.2,h,v+.1],[u,h-.04,v+.13],
        [gold,0xf78982,0x9780cb][k%3],cream);
    }
  }
}

// Small clumps between the larger silhouettes. Reuse the terrain draw
// call and its exact triangle samples. A second, independent seed avoids
// shifting destructible trees, old saves or the road clearance.
function undergrowth(g,u,v,slope,k) {
  let seed=(Math.imul(u,3241)^Math.imul(v,8713)^k)>>>0;
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const band=Math.sin(u*.082+v*.017)+Math.cos(v*.109-u*.052);
  const count=band<-.75?1:band>.44?4:2;
  for(let i=0;i<count;i++) {
    const x=u+1+(i%2)*4+rand()*4,z=v+1+Math.floor(i/2)*4+rand()*4;
    const y=basinHeight(x,z);
    if(!growsGrass(x,z,y,slope)||onCountryRoute(x,z,1.48,true)||
       !outsideGardens({id:'hill:fern',x,z,w:.7})||trainStops.some(p=>Math.abs(x-p.x)<12&&Math.abs(z-p.z)<12))continue;
    const turn=rand()*6.28, tall=y<25&&slope<3.6&&rand()<.28;
    const size=(.62+.52*rand())*(tall?1:.66);
    const shade=y>32?0x536a42:band>0?0x20604d:0x446d3c;
    const tips=y>32?0xd0bc66:band>0?0x88c05d:0xc3ce5c;
    for(let n=0;n<(tall?5:3);n++) {
      const a=turn+n*2.39,dx=Math.cos(a)*size,dz=Math.sin(a)*size;
      const r=.44+rand()*.35, h=(tall?.48:.24)+rand()*.28;
      const tip=[x+dx*r,y+size*h,z+dz*r];
      const root=[x,y-.084,z];
      // Broad, slightly twisted fern leaves versus narrow blades in dry sun.
      const point=(d,t,up)=>[x+dx*d-dz*t,y+size*up,z+dz*d+dx*t];
      if(tall){
        const left=point(r*.41,.122,h*.82),right=point(r*.42,-.085,h*.71);
        shadedQuad(g,root,left,tip,right,shade,0x4f974e,tips,0x387d49);
        const end=point(r*1.31,0,h*.74);
        g.quad(right,point(r,-.057,h*.87),end,tip,0x428343,tips);
      }else g.quad(root,point(.16,.06,-.02),tip,point(r*.42,-.06,h*.42),shade,tips);
    }
    if(!tall&&slope<4&&rand()<.31) {
      const top=y+.69*size, bloom=band>.64?0xd67294:band<-.25?0xe49438:0x9679c6;
      for(let n=0;n<2;n++) {
        const a=turn+n*1.57,dx=Math.cos(a),dz=Math.sin(a);
        const stem=(d,h)=>[x+dx*d*size,top+size*h,z+dz*d*size];
        g.quad(stem(-.027,-.79),stem(.027,-.79),stem(.019,0),stem(-.019,0),shade,tips);
        g.quad(stem(-.09,-.07),stem(.09,-.07),stem(.165,.132),stem(-.165,.132),bloom,0xffecc0);
      }
    }
  }
}

// Split each strip along grid edges and diagonals. Every resulting polygon
// sits in a single terrain triangle, even at a switchback crest.
function drape(g, corners, offset, color) {
  let faces = [corners];
  for (const axis of [p => p.x, p => p.z, p => p.x - p.z]) {
    const values = corners.map(axis), max = Math.max(...values);
    for (let edge = (Math.floor(Math.min(...values) / STEP) + 1) * STEP; edge < max; edge += STEP) {
      const cut = [];
      for (const face of faces) {
        const left = [], right = [];
        let prev = face.at(-1), d0 = axis(prev) - edge;
        for (const p of face) {
          const d1 = axis(p) - edge;
          if (d0 * d1 < 0) {
            const t = d0 / (d0 - d1);
            const q = { x: prev.x + t * (p.x - prev.x), z: prev.z + t * (p.z - prev.z) };
            left.push(q);
            right.push(q);
          }
          if (d1 <= 0) left.push(p);
          if (d1 >= 0) right.push(p);
          prev = p;
          d0 = d1;
        }
        if (left.length >= 3) cut.push(left);
        if (right.length >= 3) cut.push(right);
      }
      faces = cut;
    }
  }
  for (const face of faces) {
    const v = face.map(({ x, z }) => [x, groundLevel(x,z) + offset, z]);
    for (let i = 1; i < v.length - 1; i += 2) g.quad(v[0], v[i], v[i + 1], v[i + 2] ?? v[i + 1], color);
  }
}

// A spline knot may also be the start or end of an access road.
const roadKnots = new Set(countryRoads.slice(1).flatMap(road => road.points.map(p=>p.x+'/'+p.z)));
const junctions = countryRoads[0].points.filter(p=>roadKnots.has(p.x+'/'+p.z));
// Heights above grade at each road knot. The four old diagonal bars per
// bay pay for the cables. The suspension stays double as railing posts.
const viaduct={height:[4.52,8.7,4.85,2.42,1.2],base:0x8f3531,steel:0xce5039,trim:0xffb55b,light:0xffdf83};
const alpineSpan={height:[1.26,5.12,3.8,2.5,1.2],base:0x173d58,steel:0x226285,trim:0x72d4d1,light:0xcafff3};
function drawWay(g, line, i) {
  const { width, points } = line;
  const l = section(points, i), r = section(points, i+1);
  const path = width < 4, w = width / 2;
  const strip = (a,b,h,c) => drape(g,[l(a),l(b),r(b),r(a)],h,c);
  // Separate junction layers on both axes. A side street's gravel shoulder
  // and kerb must not cover a continuous main road through a T junction.
  const trunk = line === countryRoads[0], y = parkways.includes(line) ? .152 : path ? .034 : trunk ? .102 : .069;
  const open = trunk && junctions.some(p=>Math.hypot(p.x-points[i].x,p.z-points[i].z)<12);
  strip(-w-.55,w+.55,open ? .045 : y-.019,path ? 0x937454 : 0xb89c74);
  strip(-w,w,y,path ? 0xe5bb80 : width > 9 ? 0x464958 : 0x605964);
  if (!path && width > 8 && i % 2 === 0) strip(-.11,.11,y+.014,0xffce75);
  if (width > 8 && !open) for (const d of [-1,1]) {
    const edge=(w-.26)*d;
    strip(edge-.086,edge+.086,y+.014,0xf4e1b7);
  }
  const bridge=bridges.find(b=>b.line===line && i>=b.index-4 && i<b.index+4);
  if(bridge) {
    const at=(p,h)=>[p.x,groundLevel(p.x,p.z)+h,p.z];
    const width=railOffset(line),k=i-bridge.index;
    const alpine=line.name==='Schiefergrat',mast=Math.abs(k)===1;
    const {height,base,steel,trim,light}=alpine?alpineSpan:viaduct;
    const rise=height[Math.abs(k)],end=height[Math.abs(k+1)];
    // Close the exposed deck from below. The edge spines, bearing plates
    // and rail posts all share the same end points across chunk seams.
    g.quad(at(l(-width),-.86),at(l(width),-.86),at(r(width),-.86),at(r(-width),-.86),0x3c4552);
    for(const side of [-1,1]) {
      const d=width*side,a=l(d),b=r(d);
      g.quad(at(a,-.86),at(b,-.86),at(b,.18),at(a,.18),ink,cream);
      const ay=groundLevel(a.x,a.z),by=groundLevel(b.x,b.z);
      const span=(t,h,offset=0)=>{
        const p=offset?l(d+offset):a,q=offset?r(d+offset):b;
        return [p.x+(q.x-p.x)*t,ay+(by-ay)*t+h,p.z+(q.z-p.z)*t];
      };
      // Offset the two bands from the stay planes to avoid distant shimmer.
      for(const h of [.54,.99]) {
        const inner=-.075*side;
        g.quad(span(0,h,inner),span(1,h,inner),span(1,h+.14,inner),span(0,h+.14,inner),steel,trim);
      }
      const sag=alpine?0:(k===-1||k===0)?1.045:.16;
      const crown=t=>rise+(end-rise)*t-sag*(1-Math.abs(2*t-1));
      const step=alpine?1:.5;
      for(let start=0;start<1;start+=step){
        const stop=start+step,lo=crown(start),hi=crown(stop);
        g.quad(span(start,lo),span(stop,hi),span(stop,hi+.18),span(start,lo+.18),base,steel);
        g.quad(span(start,lo+.18,-.094),span(stop,hi+.18,-.094),
          span(stop,hi+.18,.094),span(start,lo+.18,.094),trim);
      }
      for(const t of [.25,.75]){
        const u=alpine?.5:t,bottom=alpine?1.07:.18;
        g.quad(span(u-.009,bottom),span(u+.009,bottom),
          span(t+.009,crown(t+.009)),span(t-.009,crown(t-.009)),steel,trim);
      }
      const baseWidth=mast?.74:.31;
      g.box(a.x,ay,a.z,baseWidth,1.16,baseWidth,ink);
      g.box(a.x,ay+1.08,a.z,baseWidth+.04,.13,baseWidth+.04,light);
      for(const t of alpine?[.25,.5,.75]:[.5]){
        g.quad(span(t-.007,.18),span(t+.007,.18),span(t+.007,1.08),span(t-.007,1.08),ink);
      }
      if(i===bridge.index+3)g.box(b.x,groundLevel(b.x,b.z),b.z,.31,1.16,.31,ink);
      if(mast) {
        const foot=basinHeight(a.x,a.z),top=groundLevel(a.x,a.z);
        g.box(a.x,foot-2,a.z,1.51,top-foot+2,1.51,alpine?0x688499:0xa4735f,.57);
        g.box(a.x,top-1.37,a.z,1.97,.66,1.97,cream);
        g.box(a.x,foot-.73,a.z,2.15,1.08,2.15,ink);
        g.box(a.x,top+1.2,a.z,.54,rise-.86,.54,steel,.66);
        g.box(a.x,top+rise+.34,a.z,.59,.65,.59,light,.76);
        g.box(a.x,top+rise+.99,a.z,.74,.17,.74,base);
      }
    }
  } else if (!path && i % 4 === 0) {
    for (const s of [-1,1]) {
      const { x,z } = l((w + .98) * s);
      const y = groundLevel(x,z);
      if (onCountryRoute(x,z,.38,'paths')) continue;
      g.box(x,y-.09,z,.2,.96,.2,cream);
      g.box(x,y+.51,z,.22,.22,.22,ink);
      g.box(x,y+.57,z,.23,.08,.23,gold);
    }
  }
}

function drawRail(g, i) {
  const p = railLine[i], q = railLine[i+1];
  const sectionAt = (index, height) => {
    const sample = section(railLine,index);
    return (side, h) => {
      const { x, z } = sample(side);
      return [x, height + h, z];
    };
  };
  const a = sectionAt(i,p.y), b = sectionAt(i+1,q.y);
  const deck = (u,v,h,c) => g.quad(a(u,h),a(v,h),b(v,h),b(u,h),c);
  deck(-2.1,2.1,-.17,0x79717a);
  deck(-2.1,2.1,-1.12,ink);
  for (const side of [-1,1]) {
    const edge = side * 2.1;
    g.quad(a(edge,-1.12), b(edge,-1.12), b(edge,-.15), a(edge,-.15),0x5a5265,0xd0b099);
    deck(edge-.15,edge+.15,-.1,cream);
    deck(side * .94-.09,side * .94+.09,0,0xd9e3d7);
    // A riveted lattice and handrail on exposed spans over the quays.
    if ((p.x < -260 || (p.y-groundLevel(p.x,p.z)>10 && p.z>480)) &&
      !trainStops.some(stop=>Math.abs(stop.track.s-p.s)<14)) {
      const at = (t,h)=>{
        const u=a(edge,h),v=b(edge,h);
        return u.map((n,j)=>n+(v[j]-n)*t);
      };
      g.quad(at(0,.95),at(1,.95),at(1,1.1),at(0,1.1),rust,gold);
      g.quad(at(0,-.14),at(.033,-.14),at(.033,.98),at(0,.98),rust);
      for (let j=0;j<4;j++) {
        const lo=j%2===0?0:.9, hi=.9-lo;
        g.quad(at(j/4,lo),at((j+1)/4,hi),at((j+1)/4,hi+.11),at(j/4,lo+.11),cream);
      }
    }
  }
  const point = (d,t) => {
    const u = a(d,-.095), v = b(d,-.095);
    return u.map((n,j) => n + (v[j] - n) * t);
  };
  for (let t = 0; t < .99; t += .25) g.quad(point(-1.45,t), point(1.45,t),point(1.45,t+.06),point(-1.45,t+.06),0x493841);
}
function station(g, stop) {
  const { x, z, track } = stop;
  const y = terrainHeight(x,z);
  const east = Math.abs(track.x - x) > Math.abs(track.z - z);
  const sx = Math.sign(x - track.x), sz = Math.sign(z - track.z);
  const u = track.x + (east ? sx * 3.65 : 0), v = track.z + (east ? 0 : sz * 3.65);
  const deck = track.y + .52;
  const pad = (h, w, d, height, c) => g.box(u,h,v,east ? d : w,height,east ? w : d,c);
  pad(deck-.66,22,3.6,.66,cream);
  // Leave a sightline through the middle bay for the platform camera.
  const edge=east?sx:sz;
  const detail=(along,across,h,w,d,height,color)=>g.box(u+(east?across:along),deck+h,
    v+(east?along:across),east?d:w,height,east?w:d,color);
  detail(0,-edge*1.48,.005,21.9,.24,.035,gold);
  detail(0,-edge*1.71,.005,21.9,.09,.04,ink);
  const label=stop.title.toUpperCase().replaceAll('Ü','UE').replaceAll('Ö','OE');
  const glyphs=east?{quad:(a,b,c,d,color)=>g.quad(...[a,b,c,d].map(([x,y,z])=>[u-z,y,v+x]),color)}:g;
  for (const side of [-1,1]) {
    const run=side*7.38;
    detail(run,0,3.2,6.8,3.92,.22,teal);
    detail(run,0,3.42,7,4,.11,gold);
    detail(run,-edge,3.11,5.1,.18,.09,0xfff1bf);
    for(const end of [-1,1])detail(run+end*2.8,edge*.93,0,.21,.21,3.25,ink);
    detail(run,edge*1.13,1.7,5.7,.13,.91,ink);
    detail(run,edge*1.13,1.68,5.76,.16,.075,gold);
    const face=east?edge:-edge;
    sign(glyphs,(east?0:u)+run,deck+1.9,(east?0:v)-face*1.05,label,.103,cream,face);
    detail(run,edge*.65,.41,4.1,.63,.15,teal);
    for(const end of [-1,1])detail(run+end*1.41,edge*.65,0,.14,.52,.41,ink);
  }
  const span=Math.hypot(x-u,z-v);
  if(span>1.9){
    detail(0,edge*span/2,-.5,2.78,span+1,.5,cream);
    for(const s of [-1,1]){
      detail(s*1.26,edge*(span+1.63)/2,.85,.14,span-1.63,.16,gold);
      for(let d=1.78;d<span;d+=3)detail(s*1.26,edge*d,0,.12,.12,.88,teal);
    }
  }
  // The quay entrance turns onto the pavement to clear the bridge lane.
  if(stop.id==='rail-harbour'){
    g.box(x,deck-.5,(z+v)*.5,2.78,.5,Math.abs(z-v)+1.05,cream);
    g.box(x+1.3,deck+.79,(z+v)*.5,.12,.16,Math.abs(z-v)+.73,gold);
  }
  // Glass lift enclosure with an inset, accessible ground-level ticket pad.
  const lift = liftFor(stop), dx = lift.x-x, dz = lift.z-z;
  g.box(x+dx,y-.25,z+dz,2.58,deck-y+2.9,2.58,0x387683,.56);
  for (const s of [-1,1]) g.box(x+dx+s*1.25,y,z+dz, .24,deck-y+2.71,2.76,teal);
  // Face the actual platform mark, even where the station runs north–south.
  const door=(along,base,depth,width,height,c)=>{
    const ix=dx ? lift.x-Math.sign(dx)*depth : x+along;
    const iz=dz ? lift.z-Math.sign(dz)*depth : z+along;
    g.box(ix,y+base,iz,dx ? .05 : width,height,dz ? .05 : width,c);
  };
  door(0,0,1.391,2.16,3.21,ink);
  for(const s of [-1,1]){
    door(s*.48,.115,1.417,.904,2.42,teal);
    door(s*.48,1.31,1.448,.72,.91,0x83ccca);
    door(s*.14,2.84,1.431,.14,.1,gold);
  }
  door(0,2.96,1.431,.14,.105,gold);
  door(0,.1,1.466,1.88,.093,gold);
  g.box(x+dx,deck+2.65,z+dz,2.88,.27,2.88,gold);
  g.box(x,y+.09,z,3.1,.09,3.1,teal);
  g.floor(x,y+.2,z,2.6,2.6,gold);
  g.floor(x,y+.22,z,2.28,2.28,ink);
  for (const s of [-1,1]) g.floor(x+s*.48,y+.24,z,.16,1.84,cream);
  for (const i of [-1,0,1]) g.floor(x,y+.23,z+i*.48,1.7,.14,gold);
}

function ring(g,x,y,z,r1,r2,height,color,tip,n=6,lean=0) {
  const p = (i,r,h) => [x+Math.cos(i*2*Math.PI/n)*r + (h ? lean : 0),y+h,z+Math.sin(i*2*Math.PI/n)*r];
  for (let i = 0; i < n; i++) g.quad(p(i,r1,0),p(i+1,r1,0),p(i+1,r2,height),p(i,r2,height),color,tip);
}
export function woodland(g, { x,y=0,z,h,kind,w },detail=false) {
  if (kind === 'rock') {
    ring(g,x,y-h*.4,z,w*.6,w*.45,h*.93,0x574f56,0x998679,5);
    ring(g,x,y+h*.53,z,w*.45,0,h*.47,0xa39683,0xd1b599,5,.26);
    return;
  }
  const stand=x>=480&&x<720&&z>=240&&z<480;
  canopy(g,{x,y,z,h,kind,w},stand?'stand':'',detail);
}

function portal(g,p) {
  const {x,y,z,kind} = p;
  g.box(x,y-.36,z,9.8,6.1,5.9,0x544956);
  for (let i=0;i<9;i++) {
    const angle = Math.PI*i/8;
    const u = Math.cos(angle)*4.6, v = Math.sin(angle)*4.5;
    g.box(x+u,y+v-1,z-1,3.2,3.3,4.4,i%2 ? 0x85746f : 0x726973,.63);
  }
  g.box(x,y,z-3.24,4.8,4.4,.14,0x121a30);
  for (const side of [-1,1]) {
    const u = x+side*2.41;
    if (kind === 'mine') {
      g.box(u,y,z-3.4,.48,4.62,.46,0x9c5a41);
      g.box(u,y+2.36,z-3.8,.36,.67,.48,gold);
      g.box(x+side*.88,y+.09,z-5.7,.18,.1,4.58,0x898e93);
    } else {
      for (let j=0;j<4;j++) ring(g,u+side*j*.45,y,z-3.8-j*.26,.52,0,1.5+j*.66,
        j%2 ? 0x4368c0 : 0x3794bc,0x91ffef,5,side*.52);
      ring(g,x+side*1.36,y+4.8,z-3.6,.49,0,-1.4,0x4462a7,0x96fbff,5);
    }
  }
  if (kind === 'mine') {
    g.box(x,y+4.34,z-3.5,6.22,.63,.62,0xb67b4b);
    for (let i=0;i<5;i++) g.box(x,y,z-3.94-i*.89,2.64,.11,.3,0x80534a);
  }
}

function lookout(g,{x,y,z,forest}) {
  const c=forest?teal:rust;
  // Survey flag on a stone cairn. The cut-out pennant is double-sided.
  ring(g,x,y-.28,z,.93,.51,.66,0x504956,0xa08470,7);
  ring(g,x,y+.38,z,.51,.089,.27,0x746460,0xe2c1a4,7);
  g.box(x,y+.43,z,.14,4.78,.14,ink);
  g.box(x,y+5.19,z,.19,.19,.19,gold);
  const panel=(u,v)=>[x+u,y+4+v+.15*Math.sin(u*2),z+.34*Math.sin(u*2)];
  for (let i=0;i<6;i++) {
    const u=i*.41,v=u+.41;
    g.quad(panel(u,u*.2),panel(v,v*.2),panel(v,1.14-v*.2),panel(u,1.14-u*.2),i===1 ? cream : c,i===1 ? cream : gold);
  }
  g.box(x,y+1.84,z,1.25,1.21,.17,c);
  for (const s of [-1,1]) {
    const v=z+s*.095;
    for (const side of [-1,1]) {
      g.quad([x+side*.49,y+2.09,v],[x,y+2.72,v],[x,y+2.93,v],[x+side*.49,y+2.31,v],cream);
    }
    if (forest) g.quad([x-.43,y+2.07,v],[x+.43,y+2.07,v],[x,y+2.55,v],[x,y+2.55,v],gold);
  }
}

export function islandChunk(Geometry,x,z,construction,rich=false) {
  const g = new Geometry();
  if(inChunk(waterways[0],x,z))pondMargin(g,waterways[0]);
  if(x< -440 && z+CHUNK>420)drawAlps(g,x,z,construction);
  const urbanChunk=x>=-270&&x+CHUNK<=480&&z>=-420&&z+CHUNK<=480;
  const tints=urbanChunk?null:terrain(g,x,z,rich);
  for(const p of looseStones) if(inChunk(p,x,z)){
    const base=terrainHeight(p.x,p.z)+(p.z>480||p.x>480||p.z< -420?.05:.137);
    for(const [dx,dz,k] of [[0,0,1],[.22,.08,.57],[-.23,-.1,.41]]){
      const u=p.x+dx*p.side,v=p.z+dz;
      g.box(u,base-.06,v,.325*k,.163*k+.06,.258*k,0x6b5960,.65);
      g.box(u+.024*k,base+.158*k,v-.032*k,.233*k,.064*k,.136*k,0xb59577,.68);
    }
  }
  drawBeach(g,x,z);
  drawOuter(g,x,z,CHUNK);

  for (const road of [...countryRoads,...trails]) {
    for (let i=0;i<road.points.length-1;i++) if (inChunk(road.points[i],x,z)) drawWay(g,road,i);
  }
  for (let i=0;i<railLine.length-1;i++) if (inChunk(railLine[i],x,z)) drawRail(g,i);
  for (const stop of trainStops) if (inChunk(stop,x,z)) station(g,stop);
  for (let i=x/60;i<(x+CHUNK)/60;i++) for (let j=z/60;j<(z+CHUNK)/60;j++) {
    if(lichtBlock(i,j) || i<=-8 && j>=7)continue;
    const urban = i>=-5 && i<=7 && j>=-7 && j<=7;
    for (const p of propsFor(i,j)) {
      if (p.kind === 'railPier') {
        const depth=p.y<=SEA_LEVEL?waterDepth(p.x,p.z):0;
        g.box(p.x,p.y-depth-1,p.z,p.w,p.h+depth+1,p.d,0x9f877e,.54);
        g.box(p.x,p.y+p.h-.65,p.z,2.76,.58,2.76,cream);
        if(p.beam){
          const alongX=p.beam==='x',x=p.x-(alongX?8:0),z=p.z-(alongX?0:8);
          g.box(x,p.h-.98,z,alongX?17.9:1.32,.98,alongX?1.32:17.9,teal);
          g.box(x,p.h-1.04,z,alongX?17.92:1.36,.13,alongX?1.36:17.92,gold);
        }
        if(depth>1){
          g.box(p.x,p.y-depth-.58,p.z,2.37,1.57,2.37,0x324e5c);
          g.box(p.x,p.y-.77,p.z,1.74,1.05,1.74,0x335e67);
          g.box(p.x,p.y+.28,p.z,1.79,.14,1.79,0xffc04e);
          for(const side of [-1,1]){
            const x1=p.x+side*.64,x2=p.x+side*1.34,y=p.y+p.h;
            g.quad([x1,y-2.5,p.z],[x2,y-.65,p.z],[x1,y-.65,p.z],[x1,y-2.5,p.z],0x524654,cream);
          }
        }
        continue;
      }
      if (urban || p.kind === 'railLift' || p.kind==='guardrail') continue;
      if (construction?.trees?.[p.id]?.fallen) continue;
      if (p.surf) drawFurniture(g,p);
      else if (p.kind==='flag') lookout(g,p);
      else if (p.kind === 'mine' || p.kind === 'cave') portal(g,p);
      else {
        roots(g,tints,p);
        if(p.pine!==undefined)pineTree(g,p,rich);
        else woodland(g,p,rich);
      }
    }
  }
  return g;
}

// Join each front step to its own point on the road. Split the paving at
// terrain edges like the mountain roads, so it never floats above a slope.
export function settlement(g,x,z,closed) {
  landingFields(g,x,z,CHUNK);
  for(let u=x/60;u<(x+CHUNK)/60;u++) for(let v=z/60;v<(z+CHUNK)/60;v++) {
    for(const b of countryBlock(u,v)) {
      const y=b.baseY, front=b.z-b.d/2;
      const walk=b.lane;
      for(let i=0;i<2;i++) {
        const a=section(walk,i), c=section(walk,i+1);
        if(b.style==='villa') {
          drape(g,[a(-1.46),a(1.46),c(1.46),c(-1.46)],.014,0x625856);
          for(const side of [-1,1]) {
            const t=side*1.29;
            drape(g,[a(t-.06),a(t+.06),c(t+.06),c(t-.06)],.024,0xffbd69);
          }
        }
        drape(g,[a(-1.12),a(1.12),c(1.12),c(-1.12)],.027,b.style==='villa'?0xe8ceae:0xbe966b);
      }
      if(closed?.[b.id]){
        g.box(b.x,y-3,b.z,b.w,3.16,b.d,0x554e5a);
        closedSite(g,b,true,y);
        continue;
      }
      countrysideHouse(g,b);
      g.box(b.x,y,front-.065,1.64,2.52,.19,0x3b2d3a);
      g.box(b.x,y+.01,front-.143,1.36,2.36,.05,0x121421);
      g.box(b.x,y+.028,front-.47,1.94,.06,.86,0xd0bb9f);
      g.box(b.x+1.15,y+1.45,front-.125,.64,.54,.12,ink);
      sign(g,b.x+1.15,y+1.55,front-.2,String(b.number),.065,cream);
    }
  }
  return g;
}

export function carriage(Geometry, cab, open=false) {
  const g = new Geometry();
  g.box(0,.13,0,2.82,.41,8.46,ink);
  g.floor(0,.55,0,2.85,8.4,0x85716a);
  g.floor(0,.56,0,1.42,8.4,0x5f5a65);
  if(!open)g.box(0,3.06,0,2.99,.29,8.65,cream);
  if(!open)g.box(0,3.35,0,2.35,.16,5.8,ink);
  if(!open)for (let i=-2;i<=2;i++) {
    const color=i%2 ? 0x60798c : 0x496577;
    g.box(0,3.51,i*1.1,2.18,.05,1.02,color);
    for (const s of [-1,1]) g.box(s*.59,3.56,i*1.1,.036,.024,1.01,0x91acbb);
  }
  for (const s of [-1,1]) {
    const x = s*1.47;
    // Both waist rails must break at the sliding door.
    for(const end of [-1,1]){
      g.box(x,.54,end*2.42,.1,.86,3.68,teal);
      g.box(x,1.24,end*2.42,.11,.24,3.68,gold);
    }
    for (const side of [-1,1]) {
      g.box(s*1.04,.56,side*2.53,.69,.4,2.35,rust);
      g.box(s*1.33,.93,side*2.53,.14,.48,2.35,rust);
      g.box(s*.73,.56,side*1.24,.06,2.5,.06,gold);
    }
    if(!open)g.box(s*.65,3.01,0,.14,.05,7.86,0xffe3a2);
    g.box(0,.02,s*2.9,2.14,.35,1.92,ink);
    g.box(0,.35,s*4.45,1.02,.23,.59,ink);
    if(open)for(const end of [-1,1])g.box(x,2.83,end*2.86,.14,.24,2.78,rust);
    else g.box(x,2.83,0,.14,.24,8.5,rust);
    for (let i=-3;i<=3;i++) {
      const z = i*1.2;
      if (i !== 0) {
        if (!cab) g.box(x,1.46,z,.06,1.46,1.18,0x35495d,.49);
        if(!open||Math.abs(i)>1)g.box(x,2.59,z,.08,.24,1.12,0x668499);
        g.box(x,1.43,z+.58,.14,1.45,.12,cream);
      } else if(!open) {
        g.box(x, .56,z,.15,2.44,1.29,rust);
        g.box(x,1.37,z,.18,1.24,.82,0x213344);
      }
    }
    const front = s === 1 && cab;
    g.box(0,.54,s*4.21,2.92,.89,.13,teal);
    if (!front && !open) g.box(0,1.43,s*4.21,2.92,1.59,.13,teal);
    if (front) {
      g.box(0,2.65,4.21,2.92,.41,.13,ink);
      g.box(0,1.43,3.82,2.8,.19,.83,ink);
      g.box(0,2.62,4.31,1.72,.31,.09,gold);
      for (const k of [-1,1]) {
        g.box(k*1.34,1.43,4.21,.24,1.22,.13,ink);
        g.box(k*.67,1.61,3.79,.57,.08,.32,teal);
        g.box(k*1.05,.85,4.28,.46,.26,.17,cream);
      }
    }
  }
  return g;
}

const rideDuration=24;
const wheelRadius=11;
export function wheelEye(remaining) {
  const angle=-Math.PI/2+Math.PI*2*(1-remaining/rideDuration);
  return {x:260+wheelRadius*Math.cos(angle),y:14.12+wheelRadius*Math.sin(angle),z:338.64};
}

// All spokes share one rotating mesh. Cabs stay level in world space.
function buildWheel(pc,app,root,material,Geometry) {
  const mesh=new Geometry(), colors=[rust,teal,gold,0xdb657c,0x458abc];
  const p=(angle,r,z)=>[Math.cos(angle)*r,Math.sin(angle)*r,z];
  for(let i=0;i<40;i++) {
    const a=i*Math.PI/20, b=a+Math.PI/20;
    for(const z of [-.58,.58]) {
      mesh.quad(p(a,10.7,z),p(a,11.23,z),p(b,11.23,z),p(b,10.7,z),0xc44954,cream);
      if(i%2===0) mesh.quad(p(a-.084,.89,z),p(a+.084,.89,z),p(a+.009,10.87,z),p(a-.009,10.87,z),cream,0xc39072);
      mesh.quad(p(a,11.26,z),p(a,11.43,z),p(b,11.43,z),p(b,11.26,z),i%2?gold:cream);
    }
    mesh.quad(p(a,11.23,-.58),p(b,11.23,-.58),p(b,11.23,.58),p(a,11.23,.58),rust);
    mesh.quad(p(a,1.4,-.86),p(b,1.4,-.86),[0,0,-.97],[0,0,-.97],i%2?cream:gold,rust);
  }
  const rim=mesh.render(pc,app,root,'Lunapark',material);
  rim.setPosition(260,13.5,340);
  const cabs=Array.from({length:10},(_,i)=>{
    const g=new Geometry(), color=colors[i%colors.length];
    g.box(0,-.84,0,2.24,.93,1.98,color,.65);
    g.box(0,.08,0,2.3,.09,2.04,cream);
    for(const side of [-1,1]) g.box(side*.92,.16,0,.1,.86,.1,ink);
    g.box(0,1,0,2.48,.22,2.18,color);
    return g.render(pc,app,root,'Gondel '+i,material);
  });
  return (active,t,close,riding)=>{
    rim.enabled=active;
    if(active) rim.setEulerAngles(0,0,t*360/rideDuration);
    for(let i=0;i<cabs.length;i++){
      const cab=cabs[i];
      cab.enabled=active && close && (i!==0||!riding);
      if(!cab.enabled) continue;
      const eye=wheelEye(rideDuration-t-i*rideDuration/cabs.length);
      cab.setPosition(eye.x,eye.y-.62,340);
    }
  };
}

// Kupferkopf straddles four stream tiles. From Tannenwald, two diagonally
// opposite tiles can arrive first and leave a hole through the mountainside.
// Match the real triangles just below the surface so the detailed tile hides
// its own outline as soon as it arrives. No additional terrain is streamed.
export function summitBackdrop(Geometry) {
  const g=new Geometry();
  const point=(x,z)=>[x,basinHeight(x,z)-.43,z];
  for(let x=650;x<790;x+=STEP)for(let z=80;z<240;z+=STEP) {
    const a=point(x,z),b=point(x+STEP,z),c=point(x+STEP,z+STEP),d=point(x,z+STEP);
    if(Math.max(a[1],b[1],c[1],d[1])>26)g.quad(a,b,c,d,0x68697a);
  }
  return g;
}

// Cache adjacent terrain separately from the denser downtown street blocks.
// A spawn or transfer loads only its immediate surroundings synchronously.
export function createIsland(pc,app,root,material,Geometry,lights=material) {
  const forest=createForest(pc,app,root,material,lights,Geometry);
  let wheel,peak,luna;
  const railEffects=createRailEffects(pc,app,root,Geometry,material);
  const cars = trainCars.map((offset,i) => ({
    offset, node: carriage(Geometry,!i).render(pc,app,root,'Inselbahn '+i,material)
  }));
  const chunks = new Map();
  const relay=storms.strike.steps[2];
  const cell=v=>Math.floor(v/CHUNK)*CHUNK;
  const relayKey=cell(relay.x)+'/'+cell(relay.z);
  let lastClosure=false;
  let lastX = Infinity, lastZ = Infinity, lastRadius, queue = [], lastRevision, lastTrees, lastDetail;
  return function updateIsland(state, radius, detailed=false) {
    const { x,z,time } = state;
    forest(state,radius);
    const dist=Math.hypot(x-260,z-340);
    const coaster=onRide(state);
    const riding=state.wheelUntil>time&&!coaster;
    if(!coaster)state.rideView=riding?wheelEye(state.wheelUntil-time):null;
    const nearby=dist<Math.min(radius+95,215);
    if(nearby && !luna)luna=createLunaPark(pc,app,root,material,lights,Geometry);
    if(luna)luna(state,nearby);
    if(dist<radius+26 && !wheel) wheel=buildWheel(pc,app,root,material,Geometry);
    if(wheel) wheel(dist<radius+26,riding?rideDuration+time-state.wheelUntil:time,dist<110,riding);
    const trees = state.construction?.trees, revision = state.construction?.revision;
    const closed=state.siteDamage?.closed;
    if(lastClosure!==!!closed?.[relayId]){
      lastClosure=!!closed?.[relayId];
      chunks.get(relayKey)?.node?.destroy();
      chunks.delete(relayKey);
      lastRadius=undefined;
    }
    if (trees !== lastTrees || revision !== lastRevision) {
      for (const [key,item] of chunks) {
        const changed = item.ids?.some(id => !!trees?.[id]?.fallen !== item.fallen.has(id));
        if (!changed) continue;
        item.node?.destroy();
        chunks.delete(key);
        lastRadius=undefined;
      }
      lastTrees=trees;
      lastRevision=revision;
    }
    const reach = radius + Math.min(100, Math.round(state.altitude/10)*30) + 30;
    const moved = Math.hypot(x-lastX,z-lastZ);
    const shifted=moved>12||reach!==lastRadius||detailed!==lastDetail;
    if (shifted) {
      lastDetail=detailed;
      lastX=x;
      lastZ=z;
      lastRadius=reach;
      const gap = (u,v) => Math.hypot(Math.max(u-x,0,x-u-CHUNK),Math.max(v-z,0,z-v-CHUNK));
      for (const [key,item] of chunks) if (gap(item.u,item.v) > reach + 75) {
        item.node?.destroy();
        chunks.delete(key);
      }
      queue = [];
      const start = a => Math.max(-WORLD_LIMIT,Math.floor((a-reach)/CHUNK)*CHUNK);
      for (let u=start(x);u<=x+reach && u<WORLD_LIMIT;u+=CHUNK) {
        for (let v=start(z);v<=z+reach && v<WORLD_LIMIT;v+=CHUNK) {
          const distance=gap(u,v), key=u+'/'+v;
          if (distance>reach)continue;
          const old=chunks.get(key);
          // Stream the upgraded geometry near the camera, retaining the
          // previous mesh until its replacement exists. Use hysteresis at
          // chunk edges so small steps never rebuild the same patch twice.
          const rural=u< -270||u+CHUNK>480||v< -420||v+CHUNK>480;
          const rich=detailed&&rural&&distance<(old?.rich?107:78);
          if (!old||old.rich!==rich)queue.push({key,u,v,distance,rich});
        }
      }
      queue.sort((a,b) => b.distance-a.distance);
    }
    const checkPeak=shifted||queue.length;
    let budget = moved > CHUNK/2 ? 4 : 1;
    while (queue.length && (budget-- > 0 || queue.at(-1).distance < 28)) {
      const {key,u,v,rich} = queue.pop();
      const mesh = settlement(islandChunk(Geometry,u,v,state.construction,rich),u,v,closed);
      const node = mesh.indices.length ? mesh.render(pc,app,root,'Island '+key,material) : null;
      const ids=[];
      for (let i=u/60; i<(u+CHUNK)/60; i++) for (let j=v/60; j<(v+CHUNK)/60; j++) {
        if (i>=-5 && i<=7 && j>=-7 && j<=7) continue;
        for (const p of propsFor(i,j)) if (['fir','oak','poplar'].includes(p.kind)) ids.push(p.id);
      }
      chunks.get(key)?.node?.destroy();
      chunks.set(key,{u,v,node,ids,rich,fallen:new Set(ids.filter(id=>trees?.[id]?.fallen))});
    }
    if(checkPeak){
      const nearPeak=x>335&&Math.abs(z-160)<410;
      const show=nearPeak&&!(chunks.has('600/0')&&chunks.has('720/0')&&
        chunks.has('600/120')&&chunks.has('720/120'));
      if(show&&!peak)peak=summitBackdrop(Geometry).render(pc,app,root,'Kupferkopf',material);
      if(peak)peak.enabled=show;
    }
    for (const { offset,node } of cars) {
      const pose=trainAt(time+(state.railOffset||0),offset);
      node.enabled=!(state.onTrain && offset===0) && Math.hypot(pose.x-x,pose.z-z)<reach;
      if (node.enabled) {
        node.setPosition(pose.x,pose.y,pose.z);
        node.setEulerAngles(-pose.pitch*DEG,pose.heading*DEG,0);
      }
    }
    railEffects(state,reach);
  };
}

