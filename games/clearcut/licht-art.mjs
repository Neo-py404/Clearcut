// Geometry for Lichtbrück. One static batch and one emissive batch per block.
// The region owns all physical dimensions, addresses and navigation geometry.
import { nordSign,nordRubble } from './nordglas-art.mjs';
import { branchAt } from './bank-branches.mjs';
import { bridgeInset, lichtBlock, lichtBlocks, lichtSurface } from './licht.mjs';
import {closedSite} from './city-damage-art.mjs';
import { lathe } from './canopy.mjs';
import { sign } from './city-art.mjs';
import { addLichtDetail, SURFACE, tagSurface } from './surface-detail.mjs';
import { isFelled } from './construction.mjs';
import { parkBall } from './parks.mjs';
import { planter } from './garden-art.mjs';

const {abs,cos,floor,max,min,round,sin,PI,imul}=Math;
const TAU=PI*2, size=60;
const ink=0x202b40, brass=0xd49b57, ivory=0xffecc7, warm=0xffbc61, aqua=0x6feae0;
const lit=g=>g.lights||g;
const shade=(c,k)=>{
  const channel=n=>min(255,round(((c>>n)&255)*k));
  return channel(16)<<16|channel(8)<<8|channel(0);
};

// Gradients have a consistent axis even on rotated paving and water details.
function tile(g,x,y,z,w,d,c,top=c) {
  const l=x-w/2,r=x+w/2,a=z-d/2,b=z+d/2;
  g.quad([l,y,a],[r,y,a],[r,y,b],[l,y,b],c,top);
}

const wood=[0x513937,0x97604a,0xc68957];
const foliage={
  cherry:[0x7b414d,0xbd5c7c,0xf68fa8,0xffcfbd],
  willow:[0x154942,0x397b5d,0x83b66a,0xbfd680],
  cedar:[0x123340,0x1c5356,0x36806d,0x81b291],
  lime:[0x26483d,0x4e8240,0x89bd52,0xcada6d],
  pine:[0x153344,0x225562,0x3a7e79,0x70aea1],
  palm:[0x194b47,0x218764,0x68ad5b,0xb6d975],
  copper:[0x61383d,0x9e4d3c,0xea7844,0xfbbb60],
  maple:[0x773045,0xb83d49,0xe85b43,0xff9458]
};
const bowl=[[0,0,0],[.28,1,1],[.72,.85,2],[1,0,3]];
const crowns={
  copper:[[0,0,0],[.46,1,1],[.78,.91,2],[1,0,3]],
  pine:[[0,0,0],[.06,1,1],[.46,.46,2],[.39,.73,0],[.72,.29,2],[.65,.47,1],[1,0,3]],
  cedar:[[0,0,0],[.15,.88,1],[.64,1,2],[.85,.7,2],[1,0,3]],
  willow:[[0,0,0],[.37,.96,1],[.74,1,2],[.9,.64,3],[1,0,3]],
  cherry:[[0,0,0],[.19,.89,1],[.58,1,2],[.86,.69,3],[1,0,3]],
  maple:[[0,0,0],[.32,.88,1],[.56,1,2],[.76,.6,2],[1,0,3]]
};

function palmFronds(g,x,y,z,h,turn,detail) {
  const count=detail?10:6, palette=foliage.palm;
  for(let i=0;i<count;i++) {
    const a=turn+i*TAU/count, dx=cos(a)*h,dz=sin(a)*h;
    const reach=(i%2?.3:.39)+.03*sin(a*7+turn);
    const point=(u,v,w)=>[x+dx*u-dz*w,y+v*h,z+dz*u+dx*w];
    const root=point(0,-.095,0), left=point(reach*.51,0,-.061), right=point(reach*.51,0,.061);
    const tip=point(reach,(i%2?-.12:-.24)+.04*cos(a*4),0);
    g.quad(root,left,tip,right,palette[i%2],palette[2+i%2]);
    if(detail) {
      g.quad(point(.02,-.081,0),point(reach*.5,.026,-.009),point(reach*.89,i%2?-.085:-.17,0),
        point(reach*.5,.026,.009),palette[1],palette[3]);
    }
  }
}

export function drawLichtPlant(g,p,detail) {
  const {x,z,y=0,h,species}=p, palette=foliage[species]||foliage.lime;
  const turn=sin(2.143*x+.973*z)*PI;
  if(p.kind==='bush') {
    const radius=max(.38,p.w*.52);
    lathe(g,x,y,z,h,radius,turn,detail?6:4,bowl,palette,.06,.13);
    if(detail) lathe(g,x+radius*.62,y,z-.17,h*.78,radius*.6,turn+.6,5,bowl,palette,0,.13);
    return;
  }
  const palm=species==='palm',willow=species==='willow',cedar=species==='cedar',pine=species==='pine';
  const bend=(palm?.18:.045)*h*sin(turn);
  const start=h*(palm?.91:pine?.23:cedar?.32:willow?.28:.4);
  const width=h*(pine?.24:cedar?.17:willow?.42:species==='cherry'?.39:.325);
  const r=min(.36,max(.115,p.w*.43));
  lathe(g,x,y-.12,z,palm?start+.12:start+h*.18,r,turn,detail?6:4,
    detail?[[0,1.3,0],[.22,.94,1],[1,.52,2]]:[[0,1,0],[1,.54,1]],wood,bend,.02);
  if(palm) {
    palmFronds(g,x+bend,y+h,z,h,turn,detail);
    return;
  }
  lathe(g,x+bend,y+start,z,h-start,width,turn,detail?7:5,crowns[species]||bowl,palette,0,.12);
  if(willow) {
    const n=detail?14:6;
    for(let i=0;i<n;i++) {
      const a=turn+i*TAU/n,dx=cos(a)*width,dz=sin(a)*width;
      const point=(d,level,side)=>[x+bend+dx*d-dz*side,y+level*h,z+dz*d+dx*side];
      const base=.27+.12*sin(a*5+turn);
      g.quad(point(1.06,base,0),point(1.08,base+.085,.09),point(.84,.84,.23),point(.81,.84,-.16),
        palette[1],palette[2+i%2]);
    }
  } else if(detail && !pine && !cedar) {
    for(const side of [-1,1]){
      const a=turn+side*1.46;
      lathe(g,x+bend+cos(a)*width*.76,y+start+h*.034,z+sin(a)*width*.76,
        h*(side===1?.37:.28),width*.64,a,5,bowl,palette,.12*side,.13);
    }
  }
}

const streets={
  spires:[0x30374d,0xb7aaa0,0x7f7978,0xb0eced],
  tide:[0x354655,0xe2c79f,0xb18e79,0x57efcb],
  garden:[0x44515b,0xcdbea5,0x948e81,0xffd988],
  foundry:[0x403e4a,0xb39481,0x84685d,0xff9559]
};

// A side owns the half-street (or half-canal) from this block's boundary.
// u runs along the road, v inwards. Inspect points *between* the cut lines
// so the painted asphalt and exposed water agree with the collision mask.
function edgeFrame(g,x,z,face) {
  const vertical=face<2, sign=face%2===0?1:-1;
  const start=(vertical?x:z)+(sign<0?size:0);
  const at=(u,y,v)=>vertical?[start+sign*v,y,z+u]:[x+u,y,start+sign*v];
  function surface(u,v) {
    const [a,,b]=at(u,0,v);
    return lichtSurface(a,b);
  }
  function strip(u,y,v,w,d,c,top=c,batch=g) {
    const a=u-w/2,b=u+w/2,l=v-d/2,r=v+d/2;
    batch.quad(at(a,y,l),at(b,y,l),at(b,y,r),at(a,y,r),c,top);
  }
  function wall(u,y,v,w,h,c,top=c,batch=g) {
    const a=u-w/2,b=u+w/2;
    batch.quad(at(a,y,v),at(b,y,v),at(b,y+h,v),at(a,y+h,v),c,top);
  }
  function box(u,y,v,w,h,d,c,batch=g) {
    batch.box(...at(u,y,v),vertical?d:w,h,vertical?w:d,c);
  }
  return {at,surface,strip,wall,box,direction:vertical?-sign:sign};
}

function crossing(edge,u) {
  for(let i=0;i<6;i++)edge.strip(u,.052,.64+i*.85,2.68,.44,0xefe4ce);
}

function avenue(g,edge,colors,detail) {
  const {surface,strip,wall}=edge;
  const [,stone,trim,accent]=colors;
  // At a canal the kerb stops at the bridge's abutment.
  const a=surface(8,7)==='canal'?10:6,b=surface(52,7)==='canal'?50:54;
  const mid=(a+b)/2,n=b-a;
  strip(mid,.021,5.49,n,.77,0x2b3443);
  strip(mid,.032,5.08,n,.14,0xf1dfbc);
  strip(mid,.029,6.21,n,.39,trim,stone);
  wall(mid,-.015,6,n,.045,trim);
  strip(mid,.019,9.15,n,.16,trim);
  for(let u=12;u<=48;u+=6)strip(u,.025,.125,3.45,.115,0xf4bd6c);
  for(const end of [-1,1]){
    const u=end<0?8:52;
    if(surface(u,4)==='street') crossing(edge,u);
    else {
      strip(u,.036,.126,4,.124,0xffca6f);
      strip(u,.043,5.21,4,.17,ivory);
    }
  }
  if(surface(30,-1)==='sea') {
    // Keep the northern road crossing open to the mountain approach.
    const mountain=u=>{
      const [x,,z]=edge.at(u,0,0);
      return z===420&&x===-660;
    };
    const start=mountain(0)?6:0,end=mountain(60)?54:60;
    wall((start+end)/2,-1.25,0,end-start,1.25,0x263946,0x765a54);
    strip((start+end)/2,.05,.6,end-start,.18,ivory);
    for(let u=5;u<60;u+=10)if(u>start&&u<end)strip(u,.062,.4,2,.21,accent,accent,lit(g));
  }
  if(!detail)return;
  // Expansion joints, recessed drains and small studs along the cycle lane.
  for(let u=12;u<51;u+=3) {
    strip(u,.025,7.72,.047,2.6,trim);
    if(u%6===0) strip(u,.037,5.51,1.4,.19,ink);
    else strip(u,.043,5.06,.23,.22,accent,accent,lit(g));
  }
  for(const u of [18,42]){
    const s=edge.direction;
    strip(u-.18*s,.04,2.55,2.62,.22,0xe7dcc5);
    for(const k of [-1,1]){
      g.quad(edge.at(u+.57*s,.047,2.55),edge.at(u-.21*s,.047,2.55+k*.76),
        edge.at(u+.24*s,.047,2.55+k*.76),edge.at(u+1.11*s,.047,2.55),0xe7dcc5);
    }
  }
}

function bridge(g,edge,u,sign,detail) {
  const {at,strip,box}=edge;
  // A continuous light code for each waterway, even at district boundaries.
  const [x,,z]=at(u,0,0);
  const accent=x===-720?aqua:z===180?warm:0xff806e;
  const metal=x===-720?0x359390:z===180?brass:0xcb604e;
  // Continue the adjoining avenue's paint over the six-metre centre panel.
  const centre=u-sign*6;
  strip(centre+sign*.126,.036,3,.124,6,0xffca6f);
  strip(centre+sign*5.21,.043,3,.17,6,ivory);
  function beam(depth,y,h,c,top,batch=g) {
    const a=u+sign*depth;
    batch.quad(at(a,y,0),at(a,y,10),at(a,y+h,10),at(a,y+h,0),c,top);
  }
  beam(0,-.64,.64,0x253041,0x805c51);
  beam(.035,-.17,.14,brass,ivory);
  strip(u,-.64,5,.22,10,ink);
  // Keep the ends open for the towing path. The low rail follows the road
  // edge and never runs across a drivable lane.
  const line=u-bridgeInset*sign;
  function rail(y,w,h,c) {
    // Both adjoining blocks own ten metres. A cap at the middle of a
    // continuous rail would produce two coplanar faces on the block seam.
    for(const k of [-1,1])beam(-bridgeInset+k*w/2,y,h,shade(c,.68),c);
    strip(line,y+h,5,w,10,c);
    edge.wall(line,y,10,w,h,c);
    if(edge.surface(line,-1)==='sea')edge.wall(line,y,0,w,h,c);
  }
  rail(0,.41,.22,0x41445a);
  rail(.82,.19,.095,metal);
  beam(-.087,.745,.062,accent,ivory,lit(g));
  for(const v of [.66,4.84,9.38]){
    const entry=v>9;
    box(line,.21,v,.32,.61,.32,ink);
    if(detail)box(line,.915,v,.28,entry?.66:.16,.29,accent,lit(g));
  }
  for(const v of [2.76,7.08])edge.wall(line,.21,v,.17,.61,ink,metal);
  if(!detail)return;
  box(line,1.575,9.38,.38,.11,.42,ink);
  beam(-.18,.433,.055,0x805245,metal);
  for(let i=0;i<9;i++) {
    const p=u-.37*sign;
    const low=i%2?.73:.27,high=1-low;
    g.quad(at(p,low,i+.32),at(p,low,i+.48),at(p,high,i+1.48),at(p,high,i+1.32),metal,ivory);
  }
}

function canal(g,edge,colors,detail,seed) {
  const {surface,strip,wall,box}=edge, accent=colors[3];
  const a=surface(3,4)==='bridge'?6:10,b=surface(57,4)==='bridge'?54:50;
  const mid=(a+b)/2,n=b-a;
  // At a water junction the perpendicular retaining walls meet at (10,10).
  wall(mid,-1.19,10,n,1.19,0x254455,0x97766a);
  wall(mid,-.28,9.96,n,.24,0x655e62,0xe3cd9e);
  strip(mid,.026,10.26,n-1.14,.62,0xf1d7ab);
  strip(mid,.022,11.32,n-2.8,.16,colors[2]);
  if(a===6)bridge(g,edge,6,1,detail);
  if(b===54)bridge(g,edge,54,-1,detail);
  for(let u=14;u<50;u+=8){
    box(u,-1.13,9.78,.72,1.24,.56,0x375061);
    box(u,.107,9.79,.81,.12,.64,brass);
    wall(u,-.58,9.464,.37,.16,accent,ivory,lit(g));
    if(detail){
      // Worn bollards on the waterside of the curb and pale flood marks.
      box(u,.22,9.79,.29,.31,.29,ink);
      box(u,.53,9.79,.56,.12,.32,0x353649);
      for(let j=0;j<3;j++)wall(u,-.74+j*.07,9.446,.19,.025,ivory);
    }
  }
  // Broken bands of building colour on the water. Leave the middle clear
  // for the moving current and for boats travelling between both quays.
  for(let i=0;i<(detail?44:15);i++){
    const u=11+((i*73+seed)%379)*.1,v=8.86-((i*47+seed)%71)*.094;
    const c=i%5===0?accent:i%3===0?0x378b96:0x5bafaf;
    strip(u,-.805-(i%4)*.014,v,.44+(i%6)*.39,.086+(i%4)*.035,c);
  }
  if(detail) {
    const u=34;
    for(const s of [-1,1])box(u+s*.43,-1.06,9.68,.087,1.54,.1,0xf2a734);
    for(let i=0;i<5;i++)box(u,.3-i*.27,9.68,.81,.062,.065,brass);
    for(let i=12;i<=48;i+=3)strip(i,.036,10.29,.042,.52,colors[2]);
  }
}

function ground(g,cell,detail) {
  const x=cell.cx*size,z=cell.cz*size,colors=streets[cell.district];
  const cuts=[0,6,10,50,54,60];
  for(let i=1;i<cuts.length;i++)for(let j=1;j<cuts.length;j++){
    const u=x+(cuts[i-1]+cuts[i])/2,v=z+(cuts[j-1]+cuts[j])/2;
    const type=lichtSurface(u,v);
    if(type==='canal'||type==='sea')continue;
    const c=type==='land'?colors[1]:type==='bridge'?0x4d5063:colors[0];
    const w=cuts[i]-cuts[i-1],d=cuts[j]-cuts[j-1];
    // Subdivide long faces for baked shadows. The small junction panels
    // already have edges every four to six metres.
    const start = g.colors?.length;
    if(w<=6&&d<=6)tile(g,u,0,v,w,d,c);
    else g.floor(u,0,v,w,d,c);
    tagSurface(g, start, type === 'land' ? SURFACE.paving : SURFACE.asphalt);
  }
  for(let face=0;face<4;face++) {
    const edge=edgeFrame(g,x,z,face);
    if(edge.surface(30,3)==='canal')canal(g,edge,colors,detail,cell.seed+face*23);
    else avenue(g,edge,colors,detail);
  }
}

// Stone, glazing, sky reflection, metal, luminous trim. Facades facing the
// eastern harbour catch more pink, those facing inland reflect cooler blues.
const finishes=[
  [0x383e59,0x163954,0x76d2d6,0xe2ae6f,0x7dfae6],
  [0x284453,0x152a44,0x899cdc,0xbbe1db,0xffc162],
  [0x57516a,0x403756,0xe19599,0xedc489,0xff867a],
  [0x304d64,0x103f52,0x48bcb9,0x9dc9bc,0xfdc366],
  [0x545268,0x334767,0x96c9e0,0xf8c68a,0xff986c],
  [0x434568,0x362c56,0xb998dc,0xe0c3a5,0x7de9ec]
];
const plaster={
  spires:[0xe5bd88,0xc8a5a1,0x689290],
  foundry:[0xb96443,0x86515a,0xb47651],
  garden:[0xffd692,0xbadaaf,0xd88478],
  tide:[0x8ac5b7,0xf0bd91,0xd77e68]
};
function finish(b) {
  if(b.name==='Nadel aus Licht')return [0x513957,0x432840,0xfaaa71,0xffcc71,0xffba57];
  const c=finishes[b.palette];
  return b.tower ? c : [plaster[b.district][b.palette%3],...c.slice(1)];
}
export { finish as lichtFinish };

// One stepped silhouette for all three levels of detail. When the permanent
// skyline and the streamed block overlap, the smaller shell is entirely inside.
function pinnacle(g,b,skyline) {
  if(!b.crownHeight)return;
  const [,glass,,metal,neon]=finish(b);
  const h=b.crownHeight,w=b.w*.39,d=b.d*.39;
  const twin=b.name==='Zwillingskrone',spire=b.name==='Nadel aus Licht';
  const offset=skyline?.18:0;
  function step(dx,base,top,width,depth,c,glow=false) {
    const x=b.x+1.1+dx*w,z=b.z+1.4,y=b.h+h*base-offset;
    const sx=w*width-2*offset,sz=d*depth-2*offset;
    (glow?lit(g):g).box(x,y,z,sx,(top-base)*h,sz,c,.75);
    if(!skyline&&!glow) {
      for(const k of [-1,1]) {
        const z1=z+k*(sz/2+.03), x1=x+k*(sx/2+.03);
        for(const m of [-.31,0,.31]) {
          const y2=b.h+top*h;
          const a=x+m*sx,v=z+m*sz;
          lit(g).quad([a-.1,y,z1],[a+.1,y,z1],[a+.1,y2,z1],[a-.1,y2,z1],neon,ivory);
          lit(g).quad([x1,y,v-.1],[x1,y,v+.1],[x1,y2,v+.1],[x1,y2,v-.1],neon,ivory);
        }
      }
    }
  }
  step(0,0,.21,1,1,glass);
  step(0,.21,.26,.97,.97,metal,true);
  if(twin){
    for(const k of [-.26,.26]){
      step(k,.26,.91,.36,.7,glass);
      step(k,.91,1,.31,.63,neon,true);
    }
  }else if(spire){
    step(0,.26,.52,.71,.71,glass);
    step(0,.52,.77,.34,.34,metal);
    step(0,.77,1,.074,.085,warm,true);
  }else if(b.name==='Helioturm'||b.palette===4){
    step(0,.26,.74,.69,.69,glass);
    step(0,.74,.86,skyline?.68:.95,skyline?.68:.95,neon,true);
    step(0,.86,1,.62,.62,metal);
  }else{
    step(0,.26,.64,.71,.71,glass);
    step(0,.64,.9,.44,.44,metal);
    step(0,.9,1,.29,.29,neon,true);
  }
}

export function drawLichtSkyline(g,closed) {
  for(const cell of lichtBlocks)for(const b of cell.buildings) {
    if(closed?.[b.id])continue;
    const [wall,glass,sky]=finish(b);
    g.box(b.x,-.38,b.z,b.w-.58,b.h+.14,b.d-.58,b.tower?sky:wall,.48);
    if(b.tower) {
      for(let face=0;face<4;face++){
        const {panel,width}=facade(g,b,face);
        panel(0,3,-.24,width*.62,b.h-4,glass,sky);
        const lines=b.h>135?7:3;
        for(let j=1;j<=lines;j++){
          panel(0,j*b.h/(lines+1),-.21,width*.84,b.h*.018,glass,sky);
        }
      }
      pinnacle(g,b,true);
    }
  }
}

function facade(g,b,face) {
  const front=face===0,alongX=face<2,dir=face%2?1:-1;
  const width=alongX?b.w:b.d,depth=(alongX?b.d:b.w)/2;
  const at=(u,y,v)=>alongX?[b.x+u*dir,y,b.z+dir*(depth+v)]:[b.x+dir*(depth+v),y,b.z-u*dir];
  function panel(u,y,v,w,h,c,top=c,batch=g) {
    const a=u-w/2,r=u+w/2;
    batch.quad(at(a,y,v),at(r,y,v),at(r,y+h,v),at(a,y+h,v),c,top);
  }
  return {at,panel,width,front,face};
}

// The bands get more sky colour above the neighbouring rooftops. Tall
// elevations use single gradients per floor with a few lit office bays.
function upperFloors(g,b,side,detail,finish) {
  const {panel,width,face}=side;
  const [,glass,sky,metal,neon]=finish;
  const base=4.7, span=b.h-base-1.1;
  if(span<1)return;
  const rows=max(1,round(span/(b.tower?3.65:3.25))),dy=span/rows;
  const cols=max(3,round((width-2)/(b.tower?2.47:3.17))),dx=(width-2)/cols;
  const stagger=b.seed+face*7,alt=b.palette%2===0;
  const tint=shade(sky,[.85,1.02,.76,1.1][face]);
  const stride=!detail&&rows>9?3:1;
  for(let i=0;i<rows;i+=stride){
    const mix=imul(stagger+397*i,0x45d9f3b);
    const k=((mix^mix>>>16)>>>0)%cols;
    const y=base+dy*i, h=dy*min(stride,rows-i);
    const reflection=shade(tint,.6+.5*i/rows+(k%3)*.08);
    if(b.tower||!detail) {
      panel(0,y,.046,width-1.82,h*.79,glass,reflection);
      if((mix&3)!==0||i%4===0) {
        const u=(k+.5-cols/2)*dx;
        panel(u,y+h*.08,.082,dx*.73,h*(detail?.59:.25),k%2?0xff9d68:0x88c6ce,ivory,lit(g));
      }
      if(detail&&i%3===0)panel(0,y+h*.82,.07,width-1.4,.12,ink,metal);
    }else{
      for(let j=0;j<cols;j++){
        const u=(j+.5-cols/2)*dx, light=(j+stagger+i*7)%5===1;
        const w=dx*.66;
        panel(u,y,.04,w+.31,h*.78,ink);
        panel(u,y+.13,.068,w,h*.66,light?warm:glass,light?ivory:reflection,light?lit(g):g);
        panel(u,y-.09,.1,w+.42,.18,metal,ivory);
        panel(u,y+.1,.103,.094,h*.69,ink);
      }
    }
  }
  if(b.tower) {
    for(let j=0;j<=cols;j++) {
      const u=(j-cols/2)*dx;
      panel(u,base-.46,.14,alt?.22:.31,span+.84,ink,metal);
      if(detail&&j%3===1)panel(u+.18,base,.16,.08,span,metal,ivory);
    }
    for(const s of [-1,1]){
      const u=s*(width/2-.51);
      panel(u,base-.5,.11,.71,span+.95,metal,ivory);
      panel(u,base-.25,.17,.15,span+.65,neon,ivory,lit(g));
      if(alt||b.name==='Meridian'){
        for(let j=0;j<3;j++){
          const h=min(15,span*.28)-j*2.1;
          panel(u-s*(1+j*.64),b.h-h-.3,.185,.37,h,glass,metal);
        }
      }
    }
  }
  panel(0,b.h-.99,.093,width,.69,ink,metal);
  panel(0,b.h-.35,.114,width,.17,neon,ivory,lit(g));
}

const names={
  'Nadel aus Licht':'LICHT','Zwillingskrone':'KRONE','Helioturm':'HELIO','Atlas-Haus':'ATLAS',
  'Meridian':'MERIDIAN','Theater am Strom':'THEATER','Binnenmarkt':'MARKT','Sägewerk 12':'WERK 12',
  'Kupferbogen':'KUPFER','Stromspeicher':'STROM','Hotel Morgenrot':'MORGENROT',
  'Gipfelstation Süd':'GIPFEL','Zum Salzfass':'SALZFASS','Dreiklang':'DREIKLANG',
  'Glashaus':'GLASHAUS','Bäckerei am Ufer':'BACKSTUBE','Blaue Stunde':'BLAUE STUNDE',
  'Atelier 44':'ATELIER 44','Sportforum':'SPORT'
};
const trades={cafe:'CAFE',restaurant:'BISTRO',shop:'LADEN',garage:'MOTOR',warehouse:'DEPOT',
  clinic:'SPITAL SUEDKANAL',police:'WACHE'};

function entrance(g,b,finish,detail) {
  const {x,z,w,d,kind}=b;
  const [,,,metal,neon]=finish;
  const front=z-d/2;
  const branch=branchAt(b.id);
  const label=branch?.sign||names[b.name]||trades[kind]||b.name.match(/\d+$/)?.[0]||'HALLE';
  const shop=kind in trades||kind==='cinema'||kind==='arcade';
  const awning=kind==='cafe'||kind==='restaurant'||kind==='shop'||kind==='shopping';
  const hi=branch?branch.signal:kind==='police'?0x64bbff:kind==='clinic'?aqua:kind==='cinema'||kind==='arcade'?0xff6484:neon;
  const span=min(w-1.2,shop||awning?w*.8:10.4);
  const v=front-.32;
  // A chamfered marquee lit from below, with a brass frame around the doors.
  g.box(x,3.07,v,span,1.28,.62,ink);
  g.box(x,4.34,v,span+.22,.12,.72,metal);
  lit(g).box(x,2.95,v,span+.2,.13,.7,hi);
  // The scene owns a 1.35 m hinged leaf. Frame an unlit recess here to
  // avoid a second, stationary door when that leaf swings outwards.
  const {panel}=facade(g,b,0);
  panel(0,.02,.21,2.14,2.86,ink,metal);
  panel(0,.045,.25,1.58,2.47,0x201d31,0x101b2e);
  panel(0,2.58,.27,1.58,.17,ink,ivory);
  if(!detail)return;
  const cell=min(.18,(span-.85)/(4*label.length-1));
  sign(lit(g),x,3.715-cell*2.5,front-.677,label,cell,ivory);
  if(kind==='clinic'||kind==='police') {
    for(const k of [-1,1]){
      const u=x+k*(span/2-1.12);
      if(kind==='clinic') {
        lit(g).box(u,3.27,front-.72,.27,.9,.06,hi);
        lit(g).box(u,3.57,front-.75,.89,.27,.06,hi);
      }else{
        lit(g).quad([u,3.26,front-.71],[u+.41,3.8,front-.71],[u,4.15,front-.71],[u-.41,3.8,front-.71],hi,ivory);
      }
    }
  }
  for(const k of [-1,1]) {
    panel(k*.894,.04,.31,.12,2.78,brass,ivory);
    panel(k*(span/2-.23),3.24,.68,.055,.87,hi,ivory,lit(g));
    g.box(x+k*1.76,1.45,front-.19,.18,.71,.16,warm);
  }
  tile(g,x,.04,front-.89,3.26,1.57,ink);
  tile(g,x,.047,front-1.54,3.09,.091,metal);
  if(awning) {
    const n=round(span/1.08)*2+1;
    const color=b.district==='garden'?0x36735a:b.palette%2?0xc14847:0x168788;
    for(let j=0;j<n;j++) {
      const a=x+span*(j/n-.5),r=x+span*((j+1)/n-.5),c=j%2?ivory:color;
      g.quad([a,2.62,front-1.81],[r,2.62,front-1.81],[r,3.07,front-.72],[a,3.07,front-.72],c,shade(c,.82));
      g.quad([a,2.4,front-1.81],[r,2.4,front-1.81],[r,2.62,front-1.81],[a,2.62,front-1.81],shade(c,.75),c);
    }
  }else{
    g.box(x,2.81,front-.82,5.3,.13,1.62,metal);
    tile(lit(g),x,2.795,front-1.22,4.93,.58,hi);
  }
}

function lobby(g,b,side,detail,finish) {
  const {panel,width,front,face}=side;
  const [,glass,sky,metal,neon]=finish;
  const workshop=b.kind==='garage'||b.kind==='warehouse';
  const display=['shop','shopping','cafe','restaurant','arcade'].includes(b.kind);
  panel(0,.02,.018,width,4.57,ink,glass);
  panel(0,.34,.047,width-1,3.35,glass,sky);
  panel(0,3.61,.073,width,.66,ink,metal);
  panel(0,4.24,.092,width,.14,neon,ivory,lit(g));
  const bays=2*floor(width/6), pitch=(width-1)/bays;
  for(let i=0;i<bays;i++){
    const u=pitch*(i+.5-bays/2);
    if(front&&abs(u)<1.65)continue;
    if(workshop&&face!==1) {
      panel(u,.04,.09,pitch-.22,3.27,ink,0x948a81);
      panel(u,2.23,.11,pitch-.39,.38,0x9e7263,ivory);
      if(detail)for(let j=1;j<8;j++)panel(u,j*.28,.113,pitch-.32,.068,0x424751);
    }else if(detail) {
      const c=(i+face+b.palette)%4;
      panel(u,.46,.081,pitch-.16,2.87,display?0x5e3140:glass,c===1?0xe4946d:sky);
      panel(u,3.07,.095,pitch-.33,.095,c===3?neon:warm,ivory,lit(g));
      if(display&&face!==1) {
        for(let j=-1;j<=1;j++) {
          const h=.28+((j+2)*7+3*i+b.seed)%5*.14;
          panel(u+j*.54,.74,.11,.46,h,ink,[neon,warm,ivory][j+1]);
        }
        panel(u,.63,.13,pitch-.22,.13,ink,metal);
      }
    }
  }
  for(let i=0;i<=bays;i++){
    if(front&&i===bays/2)continue;
    const corner=i===0||i===bays;
    panel(pitch*(i-bays/2),0,.154,corner?.81:.15,4.01,ink,metal);
    if(detail&&corner)panel(pitch*(i-bays/2),.24,.172,.14,3.18,neon,ivory,lit(g));
  }
  if(detail&&front&&b.kind==='cinema'){
    // Paired film posters under the marquee, each with an illustrated skyline.
    for(const k of [-1,1]){
      const u=k*5;
      const sky=k===1?0xcf6871:0x4f7ba6;
      panel(u,.31,.2,2.34,2.54,ink,metal);
      panel(u,.42,.23,2.12,2.31,0xf9a657,sky);
      panel(u-.34,1.71,.26,.64,.61,warm,ivory,lit(g));
      for(let j=-2;j<=2;j++){
        const h=.41+((j*k+4)*5)%7*.11;
        panel(u+j*.391,.53,.29,.36,h,ink,glass);
        panel(u+j*.391,.39+h,.32,.21,.059,neon,ivory,lit(g));
      }
      panel(u,.51,.34,1.89,.24,ink);
    }
  }
}

function building(g,b,detail,stone) {
  const colors=finish(b), {x,z,w,h,d}=b;
  // Keep the roof plane clear for the climber. Paving bands sit entirely
  // below the player's feet and the back edge marks the ladder mouth.
  tile(g,x,.014,z,w+1.16,d+1.16,shade(stone,.71),shade(stone,.9));
  g.box(x,0,z,w,h,d,colors[0],.59);
  tile(g,x,h+.018,z,w-1.02,d-1.02,0x666b75,0x82878a);
  if(detail){
    for(const k of [-1,1]){
      tile(g,x+k*(w/2-.88),h+.036,z,.12,d-1.64,brass);
      tile(g,x,h+.036,z+k*(d/2-.88),w-1.88,.12,brass);
      for(const j of [-1,1]){
        tile(lit(g),x+j*(w/2-.86),h+.052,z+k*(d/2-1.68),.21,.78,colors[4]);
      }
    }
    for(let i=-1;i<=1;i++)tile(g,x+i*w*.22,h+.029,z,.052,d-2.08,ink);
  }
  tile(g,x,h+.044,z+d/2-1.36,1.56,2.46,0xd99351);
  for(let face=0;face<4;face++){
    const side=facade(g,b,face);
    lobby(g,b,side,detail,colors);
    upperFloors(g,b,side,detail,colors);
  }
  entrance(g,b,colors,detail);
  pinnacle(g,b,false);
}

function rootShadow(g,x,z,r,color) {
  const point=(u,v)=>[x+u*r,.041,z+v*r*.83];
  g.quad(point(-.68,-.7),point(.53,-.7),point(.73,.63),point(-.51,.63),color);
  for(const k of [-1,1]) {
    const a=k<0?-.68:.53,b=k<0?-.51:.73;
    g.quad(point(a,-.7),point(k*.95,-.34),point(k*.98,.29),point(b,.63),color);
    const v=k<0?-.7:.63;
    g.quad(point(k<0?-.68:-.51,v),point(-.35,k*.93),point(.29,k),point(k<0?.53:.73,v),color);
  }
}

// A solid base, two upright supports and a readable front make the
// collision footprint visible from the path. Details stay in the block batch.
function parkStand(g,p,detail){
  const {x,z,site}=p,{color,key,mode}=site;
  const box=(u,y,v,w,h,d,c,mat=g)=>mat.box(x+u,y,z+v,w,h,d,c);
  const beam=(a,b,w,color,mat=g)=>{
    const [u,y,v]=a,[q,r,t]=b;
    const l=Math.hypot(q-u,r-y)||1,k=w*(y-r)*.5/l,n=w*(q-u)*.5/l;
    mat.quad([x+u-k,y-n,z+v],[x+u+k,y+n,z+v],[x+q+k,r+n,z+t],[x+q-k,r-n,z+t],color);
  };
  const circle=(u,y,v,r,w,color,segments=12)=>{
    const at=i=>[u+cos(i*TAU/segments)*r,y+sin(i*TAU/segments)*r,v];
    for(let j=0;j<segments;j++)beam(at(j),at(j+1),w,color);
  };
  tile(g,x,.067,z,4.2,3.02,0x28414f);
  tile(g,x,.071,z-2.26,2.8,1.35,ink);
  for(let i=-1;i<=1;i++)tile(g,x+i*.8,.078,z-2.28,.51,.16,i?color:ivory);
  box(0,.07,0,3.57,.24,2.45,ink);
  box(0,.31,0,3.55,.078,2.44,color);
  box(0,.39,0,3.49,.075,2.39,0x946456);
  const post=mode==='run'||mode==='box';
  const warmLight=lit(g);
  for(const k of [-1,1]){
    box(k*1.52,.43,.69,.185,2.69,.2,ink);
    box(k*1.52,.62,.69,.2,1.79,.22,color);
    box(k*1.52,2.49,.69,.19,.48,.22,warm,warmLight);
  }
  box(0,2.76,.49,3.49,.64,.65,ink);
  box(0,3.4,.49,3.61,.12,.81,color);
  box(0,2.69,.49,3.58,.07,.72,warm,warmLight);
  if(!detail)return;
  const cell=min(.114,3.08/(site.sign.length*4-1));
  sign(warmLight,x,3.08-cell*2.5,z+.155,site.sign,cell,ivory);
  if(post)for(let i=0;i<12;i++)box(-1.38+.25*i,.455,-1.12,.19,.03,.19,i%2?ink:ivory);
  if(mode==='run'){
    const kind=key==='dock'?1:key==='lantern'?2:key==='copper'?3:0;
    for(let i=-1;i<=1;i++){
      const h=i===0?1.03:i<0?.71:.49;
      box(i*.91,.46,0,.88,h,1.48,color);
      box(i*.91,.46+h,0,.92,.06,1.55,ivory);
      sign(g,x+i*.91,.56,z-.751,String(i===0?1:i<0?2:3),.069,ivory);
    }
    if(kind===0||kind===3){
      circle(0,2.06,.16,.48,.092,warm);
      if(kind===3)circle(0,2.06,.16,.24,.087,color);
      else beam([-.18,1.7,.13],[.18,2.43,.13],.17,ivory);
    }else if(kind===1){
      box(0,1.54,0,.41,.63,.42,ivory);
      box(0,1.79,0,.45,.15,.45,color);
      box(0,2.17,0,.38,.29,.39,0xffdb62,warmLight);
      box(0,2.46,0,.52,.086,.49,ink);
    }else for(let i=-1;i<=1;i++){
      box(i*.84,1.89,0,.34,.5,.35,0xff9161,warmLight);
      box(i*.84,2.39,0,.19,.34,.19,ink);
    }
  }else if(mode==='box'){
    for(const k of [-1,1]){
      box(k*1.51,.49,-1.02,.14,1.45,.15,color);
      for(let j=0;j<3;j++)box(k*1.5,.83+.38*j,-.15,.047,.055,1.72,j===1?ivory:color);
      box(k*.42,1.43,-.36,.37,.51,.36,k===-1?0x53c6d6:0xfd8051);
      box(k*.42,1.58,-.554,.22,.21,.05,ivory);
      box(k*.42,1.31,-.36,.31,.12,.32,ink);
    }
    box(0,2.21,.25,.078,.52,.078,brass);
    box(0,.82,.25,.62,1.56,.65,key==='champ'?ink:color);
    box(0,1.96,.25,.66,.11,.69,ivory);
  }else if(mode==='sort'){
    for(const side of [-1,1]){
      const u=.8*side;
      box(u,.45,0,1.45,.72,1.45,key==='letters'?color:0xb77952);
      for(let i=0;i<3;i++)box(u,.56+i*.21,-.74,1.41,.038,.052,0x774e41);
      if(key==='letters'){
        box(u,1.17,0,1.26,.79,1.17,side<0?0x257292:0xb53b32);
        box(u,1.66,-.595,.85,.14,.035,ink);
        box(u,1.74,-.625,.89,.064,.072,ivory);
      }else for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
        box(u+i*.4,1.15,j*.4,.34,side<0?.34:.43,.33,side<0?0xdd5433:0xcede5c);
        box(u+i*.4,side<0?1.49:1.58,j*.4,.12,.085,.085,0x346941);
      }
    }
  }else if(mode==='notes'){
    if(key==='bell'){
      for(let i=-3;i<=3;i++){
        const h=1.67-i*.19;
        box(i*.385,2.67-h,.11,.205,h,.24,i%2?warm:aqua);
        box(i*.385,2.64-h,.11,.243,.09,.26,ink);
      }
    }else for(const k of [-1,1]){
      if(key==='drum'){
        box(k*.74,.47,0,1.25,.93,1.2,color);
        box(k*.74,1.4,0,1.34,.109,1.25,ivory);
        for(let j=0;j<4;j++)box(k*.74+(j-1.5)*.3,.48,-.62,.05,.93,.052,brass);
      }else{
        box(k*.83,.47,0,.125,.86,.125,ink);
        circle(k*.83,1.75,-.22,k<0?.58:.47,.25,warm);
        circle(k*.83,1.75,-.24,k<0?.38:.27,.14,ink);
        beam([k*.83,1.2,-.21],[0,2.32,.12],.14,brass);
      }
    }
  }else if(key==='basket'){
    box(0,1.52,.07,2.52,1.19,.09,ivory);
    box(0,1.64,.01,.94,.78,.055,color);
    box(0,1.71,-.026,.78,.64,.038,ivory);
    for(let i=0;i<16;i++){
      const a=i*TAU/16,b=(i+1)*TAU/16;
      const rim=(t,r,y)=>[x+cos(t)*r,y,z-.45+sin(t)*r];
      g.quad(rim(a,.42,1.69),rim(b,.42,1.69),rim(b,.42,1.79),rim(a,.42,1.79),0xc04d27,0xfe8243);
      g.quad(rim(a,.42,1.79),rim(b,.42,1.79),rim(b,.33,1.79),rim(a,.33,1.79),0xed5423,0xff9446);
      if(i%2)continue;
      const next=rim(b,.26,1.16),prev=rim(a,.4,1.7);
      g.quad(prev,rim(a+.095,.4,1.7),rim(b+.095,.26,1.16),next,0xd1e6dd);
      g.quad(rim(a,.26,1.16),next,rim(b,.26,1.2),rim(a,.26,1.2),ivory);
    }
    for(let i=0;i<3;i++)box(-.56+i*.56,.47,-.57,.41,.4,.42,0xed822b);
  }else if(key==='cast'){
    box(0,.45,0,3.13,.43,1.91,0x277589);
    box(0,.88,0,3.03,.05,1.81,aqua);
    for(let i=-1;i<=1;i++){
      box(i*.74,.91,i*.18,.33,.13,.19,i?0xfc8e48:ivory);
      beam([i*.87,.84,-.91],[i*1.27,2.53,.14],.054,ink);
    }
  }else if(key==='valve'){
    box(0,.45,0,1.89,1.97,1.37,color);
    for(const h of [.57,2.18])box(0,h,0,2.04,.15,1.55,brass);
    circle(0,1.41,-.73,.53,.1,0xfa6053);
    for(let i=0;i<6;i++)beam([0,1.41,-.73],[.52*cos(i*PI/3),1.41+.52*sin(i*PI/3),-.73],.072,ivory);
  }else{
    box(0,.46,0,.33,1.73,.33,ink);
    if(key==='sail'){
      for(let i=0;i<6;i++){
        const a=i*PI/3;
        beam([0,1.62,-.23],[.96*cos(a),1.62+.96*sin(a),-.23],.29,i%2?ivory:color);
      }
      box(0,1.5,-.26,.25,.25,.19,warm);
    }else{
      circle(0,1.55,-.25,.94,.19,ink,16);
      circle(0,1.55,-.26,.68,.24,color,16);
      box(0,1.46,-.27,2.66,.19,.13,brass);
    }
  }
}

function prop(g,p,detail,accent,park) {
  const {kind,x,z,h,w}=p;
  if(kind==='parkGame')return parkStand(g,p,detail);
  if(kind==='gardenBed')return planter(g,p,detail);
  if(kind==='tree'||kind==='bush') {
    if(kind==='tree'){
      rootShadow(g,x,z,min(park?2.24:1.56,h*.32),park?0x365f4a:0x8c7770);
      if(!park){
        tile(g,x,.053,z,1.54,1.54,ink,brass);
        tile(g,x,.058,z,1.37,1.37,0x443b40);
      }
    }
    drawLichtPlant(g,p,detail);
  }else if(kind==='lamp') {
    const side=x-Math.floor(x/size)*size>30?1:-1,bulb=x+side*2;
    g.box(x,0,z,.17,h-.05,.17,ink);
    g.box(x,0,z,.34,.42,.34,brass);
    g.box(x+side,h-.16,z,2.14,.14,.23,brass);
    g.box(bulb,h-.74,z,.47,.13,.47,ink);
    lit(g).box(bulb,h-.62,z,.31,.5,.31,ivory);
    g.box(bulb,h-.17,z,.5,.17,.5,brass);
    if(detail)lit(g).box(x,1.54,z,.18,.07,.18,accent);
  }else if(kind==='bench') {
    for(const k of [-1,1])g.box(x+k*.8,0,z,.14,.42,.57,ink);
    g.box(x,.42,z,w,.106,.69,0xb06141);
    g.box(x,.5,z+.28,w,.38,.1,0xcc8454);
    if(detail) {
      for(const k of [-1,1])g.box(x+k*.92,.43,z+.28,.099,.45,.143,ink);
      for(const k of [-1,1])tile(g,x,.532,z+k*.095,w,.034,0x5e3933);
    }
  }else if(kind==='ladder') {
    for(const k of [-1,1])g.box(x+k*.51,0,z,.093,h,.11,brass);
    const step=detail?.42:2.37;
    for(let y=.37;y<h-.66;y+=step) {
      g.quad([x-.5,y,z],[x+.5,y,z],[x+.5,y+.082,z],[x-.5,y+.082,z],ink,ivory);
    }
    if(detail) {
      for(const k of [-1,1]){
        g.box(x+k*.51,h-.18,z-.19,.12,.13,.52,warm);
        g.box(x+k*.51,.88,z,.12,.29,.14,warm);
      }
    }
  }
}

// Pool the two small moving parts across all sixteen parks. Everything
// fixed, including the sets of drums, stays in the static block batches.
export function createParkArt(pc,app,parent,material,lights,Geometry){
  let ball,indicator;
  function makeBall(){
    const g=new Geometry(),r=.172;
    const a=(i,j)=>{
      const u=i*TAU/12,v=PI*(j/8-.5);
      return [r*cos(u)*cos(v),r*sin(v),r*sin(u)*cos(v)];
    };
    for(let j=0;j<8;j++)for(let i=0;i<12;i++){
      const c=i%6===0||j===3?0x503432:0xf58430;
      g.quad(a(i,j),a(i+1,j),a(i+1,j+1),a(i,j+1),shade(c,.55+j*.065),shade(c,.65+j*.06));
    }
    return g.render(pc,app,parent,'Parkliga · Ball',material);
  }
  function makeLight(){
    const g=new Geometry();
    g.box(0,0,0,.42,.066,.16,0x73ffdf);
    g.box(0,.066,0,.24,.067,.13,0xfffac5);
    return g.render(pc,app,parent,'Parkliga · Signal',lights);
  }
  return function update(state){
    const center=parkBall(state);
    if(center){
      ball??=makeBall();
      ball.enabled=true;
      ball.setPosition(center.x,center.y,center.z);
      ball.setEulerAngles(center.turn,center.turn*.4,0);
    }else if(ball)ball.enabled=false;
    const r=state.parkRound;
    if(indicator)indicator.enabled=false;
    if(!r||state.interior)return;
    const {p}=r;
    let x=p.x,y=2.18,z=p.z+1.65;
    const dir=r.series[r.index]?1:-1;
    switch(p.mode){
      case 'box':x-=.42*dir;y=2.04;z=p.z+1.68;break;
      case 'sort':x-=.8*dir;y=2.16;z=p.z+1.85;break;
      case 'tilt':x-=2.4*(r.level-.5);y=2.55;break;
      case 'notes':{
        if(r.show<state.time)return;
        const index=Math.floor((state.time-r.show+2.45)/.44);
        if(index<0||index>=r.round+3)return;
        x-=r.series[index]?.78:-.78;y=1.75;z=p.z+1.31;break;
      }
      default:return;
    }
    indicator??=makeLight();
    indicator.enabled=true;
    indicator.setPosition(x,y+.06*sin(state.time*7),z);
  };
}

function garden(g,cell,detail) {
  const x=cell.cx*60+30,z=cell.cz*60+30;
  const lawn=cell.district==='tide'?0x64a47a:0x779d5a;
  for(const sx of [-1,1])for(const sz of [-1,1]) {
    const cx=x+sx*11.5,cz=z+sz*12.2;
    tile(g,cx,.026,cz,14.7,12.66,ivory);
    const start = g.colors?.length;
    tile(g,cx,.033,cz,14.1,12.06,shade(lawn,.74),lawn);
    tagSurface(g, start, SURFACE.turf);
    if(detail)for(let i=0;i<26;i++){
      const angle=cell.seed+sx*19+sz*7+i*2.398;
      const a=cos(angle)*(1+i*.184);
      const b=sin(angle)*(1+i*.15);
      const u=cx+a,v=cz+b;
      const c=[0xf89687,ivory,warm][i%3];
      if(cell.props.some(p=>p.kind==='tree'?abs(p.x-u)<.86&&abs(p.z-v)<.86:
        (p.kind==='gardenBed'||p.kind==='parkGame')&&abs(p.x-u)<p.w/2+.15&&abs(p.z-v)<p.d/2+.15))continue;
      tile(g,u,.054,v,.36,.19,shade(lawn,1.12));
      g.quad([u-.07,.044,v],[u+.08,.044,v],[u+.17,.28,v],[u-.09,.28,v],0x54864d,0x9acc6b);
      g.quad([u-.03,.044,v],[u+.04,.044,v],[u-.09,.22,v+.09],[u-.16,.22,v+.09],0x54864d,0x9acc6b);
      tile(g,u+.06,.28,v,.19,.18,c,ivory);
      tile(g,u-.13,.22,v+.09,.12,.14,c);
    }
  }
  // Inlaid compass rose leaves the central tram and walking paths open.
  const palette=streets[cell.district];
  for(let i=0;i<16;i++){
    const a=i*TAU/16;
    const point=(r,da)=>[x+cos(a+da)*r,.034,z+sin(a+da)*r];
    g.quad(point(.37,0),point(1.72,-.18),point(i%2===0?3.4:2.4,0),point(1.72,.18),palette[2],i%2?ivory:palette[3]);
  }
}

export function drawLichtBlock(g,cx,cz,detail,state) {
  const cell=lichtBlock(cx,cz);
  if(!cell)return;
  ground(g,cell,detail);
  const colors=streets[cell.district];
  if(cell.park)garden(g,cell,detail);
  for(const b of cell.buildings){
    if(state?.siteDamage?.closed[b.id]?.memorial)nordRubble(g,b,detail);
    else if(state?.siteDamage?.closed[b.id])closedSite(g,b,detail);
    else{
      building(g,b,detail,colors[1]);
      if(b.id==='b:licht:-12:-2:0')nordSign(g,b);
    }
  }
  for(const p of cell.props){
    if(p.kind==='ladder'&&state?.siteDamage?.closed[p.buildingId])continue;
    // Movable bins are drawn by scene-life at their current pose.
    if(p.kind==='bin'||(p.kind==='tree'&&isFelled(state,p.id)))continue;
    prop(g,p,detail,colors[3],cell.park);
  }
  addLichtDetail(g, cell, colors, detail, edgeFrame);
}
