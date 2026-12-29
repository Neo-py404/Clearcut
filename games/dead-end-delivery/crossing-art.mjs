// Lichtbrück's elevated L, strait ferries and Himmelsgrat cableway.
// Local vehicle coordinates are +Z forward, Y=0 at the rider's feet.
import { tramTrack, trackHeight, tramStops, tramPillars, scheduledTram, trackAt,
  ferryStops, cableStops, cableAt, waterStops, waterSigns, waterLine, waterPose } from './licht-routes.mjs';
import { alpineHeight } from './alpen.mjs';
import { sign } from './city-art.mjs';

const {sin,cos,PI,hypot,abs,min,max,ceil}=Math, degrees=180/PI;
const navy=0x1d2a41, teal=0x127e83, blue=0x306585, steel=0x55667a;
const white=0xffefcf, gold=0xe5a14e, glow=0xffbc60, aqua=0x63f6df, coral=0xc94644;
const illuminant=g=>g.lights||g;
const point=(p,dx,dy,dz)=>[p.x+dx,p.y+dy,p.z+dz];

function panel(g,x,y,z,w,h,color,top=color) {
  const a=x-w/2,b=x+w/2;
  g.quad([a,y,z],[b,y,z],[b,y+h,z],[a,y+h,z],color,top);
}

// Geometry.box leaves its bottom open. Anything above a street also needs
// a soffit because foot traffic, bikes and cars travel below it.
function slab(g,x,y,z,w,h,d,c) {
  g.box(x,y,z,w,h,d,c);
  g.floor(x,y,z,w,d,navy);
}

// Bake repeated local structures into the same material pair once. No
// per-station scene graph, vertex buffers or rotations during gameplay.
function place(g,p,angle,draw) {
  const batches=g.lights?[g,g.lights]:[g];
  const start=batches.map(b=>b.positions.length);
  draw();
  const c=cos(angle),s=sin(angle);
  batches.forEach((batch,j)=>{
    const v=batch.positions;
    for(let i=start[j];i<v.length;i+=3) {
      const x=v[i],z=v[i+2];
      v[i]=p.x+x*c+z*s;
      v[i+1]+=p.y||0;
      v[i+2]=p.z+z*c-x*s;
    }
  });
}

// Box section open at the joints. Horizontal normal stays well-defined on
// the steepest part of the ascent.
function beam(g,a,b,w,h,c,edge=c) {
  const [x,y,z]=a,[u,v,t]=b;
  const k=w*.5/hypot(u-x,t-z),dx=(t-z)*k,dz=(x-u)*k;
  const l=[x-dx,y,z-dz],r=[x+dx,y,z+dz],m=[u-dx,v,t-dz],n=[u+dx,v,t+dz];
  const lt=[x-dx,y+h,z-dz],rt=[x+dx,y+h,z+dz],mt=[u-dx,v+h,t-dz],nt=[u+dx,v+h,t+dz];
  g.quad(l,r,n,m,c);
  g.quad(l,m,mt,lt,c,edge);
  g.quad(r,n,nt,rt,c,edge);
  g.quad(lt,rt,nt,mt,edge);
}

function passenger(g,x,z,i,seat=false) {
  const skin=[0xd08154,0xffc392,0x88504a,0xd5976c][i%4];
  const suit=[coral,teal,0xfbbf61,0x775582,blue][i%5];
  const hip=seat?.46:.68;
  for(const k of [-1,1]){
    g.box(x+.112*k,.07,z+(seat?.32:0),.162,hip,.18,navy);
    g.box(x+.112*k,0,z+(seat?.356:.036),.176,.089,.238,0x24203a);
    if(seat)g.box(x+.112*k,hip,z+.14,.172,.14,.44,steel);
    g.box(x+.26*k,hip+.14,z+.02,.103,.44,.16,suit);
  }
  g.box(x,hip,z,.43,.59,.32,suit,.76);
  g.box(x,hip+.6,z,.33,.35,.31,skin,.77);
  const hair=i%2?navy:0x5f3831;
  g.box(x,hip+.91,z-.03,.37,.136,.39,hair);
  panel(g,x,hip+.75,z-.164,.329,.19,hair);
  for(const k of [-1,1])panel(g,x+.084*k,hip+.76,z+.164,.052,.041,navy);
  panel(g,x,hip+.41,z-.17,.38,.037,i%2?gold:white);
}

// Mitred nodes keep both rails and the luminous reveal continuous through
// all eight bends, including the closing seam of the loop.
function guideway(g) {
  const count=tramTrack.length-1;
  const normals=tramTrack.slice(0,count).map((p,i)=>{
    const q=tramTrack[i+1],k=1/(q.s-p.s);
    return [(q.z-p.z)*k,(p.x-q.x)*k];
  });
  const rows=normals.map(([nx,nz],i)=>{
    const p=tramTrack[i],[ax,az]=normals[(i+count-1)%count];
    const m=1/(1+ax*nx+az*nz);
    return (u,v)=>[p.x+u*(nx+ax)*m,trackHeight+v,p.z+u*(nz+az)*m];
  });
  for(let i=0;i<count;i++) {
    const a=rows[i],b=rows[(i+1)%count];
    const band=(u,v,x,y,c,top=c,batch=g)=>batch.quad(a(u,v),b(u,v),b(x,y),a(x,y),c,top);
    band(-1.46,-.48,1.46,-.48,steel);
    band(-.94,-1.31,.94,-1.31,navy);
    for(const k of [-1,1]){
      band(k*.94,-1.31,k*1.46,-.81,navy,blue);
      band(k*1.46,-.81,k*1.46,-.48,steel,white);
      band(k*1.47,-.69,k*1.47,-.59,teal,aqua,illuminant(g));
      band(k*.82,-.48,k*.82,-.3,navy,steel);
      band(k*.82,-.3,k*.66,-.3,white);
      band(k*.66,-.3,k*.66,-.48,navy,steel);
    }
  }
  // Unit sleepers at regular arc distances, including curved sections.
  const length=tramTrack.at(-1).s, ties=ceil(length/2.7);
  for(let i=0;i<ties;i++){
    const p=trackAt(i*length/ties);
    const at=(u,v,h)=>point(p,u*cos(p.heading)+v*sin(p.heading),h,-u*sin(p.heading)+v*cos(p.heading));
    g.quad(at(-1.22,-.1,-.45),at(1.22,-.1,-.45),at(1.22,.1,-.45),at(-1.22,.1,-.45),navy);
    if(i%4===0){
      g.quad(at(-.9,-.23,-1.33),at(.9,-.23,-1.33),at(.9,.23,-1.33),at(-.9,.23,-1.33),steel);
      illuminant(g).quad(at(-.59,-.11,-1.34),at(.59,-.11,-1.34),at(.59,.11,-1.34),at(-.59,.11,-1.34),white);
    }
  }
}

// Cantilever platforms overhang the edge of the boulevard. The rear
// elevator is the single ground obstacle, shared with the street collider.
function station(g,p,pier) {
  const lights=illuminant(g), y=trackHeight;
  const v=(pier.x-p.x)*sin(p.heading)+(pier.z-p.z)*cos(p.heading);
  const text='L '+p.number;
  g.box(0,0,v,pier.w,pier.h,pier.d,blue,.65);
  g.box(0,.02,v,pier.w+.04,.26,pier.d+.04,navy);
  for(const k of [-1,1]) {
    g.box(k*.61,.25,v+.72,.1,6.93,.12,gold);
    panel(g,k*.25,.29,v+.748,.48,2.17,navy,steel);
    lights.box(k*.55,2.62,v+.764,.07,.86,.07,aqua);
  }
  panel(g,0,2.54,v+.747,1.07,1.07,navy);
  sign(lights,0,2.7,v+.784,'L',.15,aqua,1);
  lights.box(.43,1.22,v+.791,.1,.19,.044,glow);
  // The square target is level with the walkable pad, clear of the lift.
  g.floor(0,.073,0,2.56,2.23,navy);
  g.floor(0,.082,0,2.43,2.12,teal);
  lights.floor(-.27,.093,0,.25,1.32,white);
  lights.floor(.16,.093,.55,.61,.22,white);
  slab(g,0,4.13,v,3.58,1.16,1.61,navy);
  for(const k of [-1,1]){
    sign(lights,0,4.32,v+.84*k,text,.153,white,k);
    g.box(k*1.55,4.22,v,.16,.97,1.67,gold);
    place(g,{x:k*1.81,z:v},k*PI/2,()=>sign(lights,0,4.37,0,'L',.14,aqua,1));
    beam(g,[0,4.8,v],[k*4.92,y-.74,2.9],.43,.41,steel,blue);
    beam(g,[k*.49,4.52,v],[k*.49,y-1.53,7.95],.33,.36,teal,steel);
  }
  slab(g,0,y-.61,1.72,13.6,.61,9.08,0x8e979b);
  slab(g,0,y-1.55,3.67,1.87,.24,11.36,blue);
  slab(g,0,y-.04,5.89,13.72,.057,.42,gold);
  lights.floor(0,y+.031,5.57,13.31,.09,white);
  for(const x of [-5.95,0,5.95])g.box(x,y,-1.99,.23,2.83,.23,navy);
  for(const x of [-5.95,5.95])g.box(x,y,3.47,.23,2.83,.23,navy);
  slab(g,0,y+2.77,.73,13.72,.22,6.84,teal);
  lights.floor(0,y+2.742,3.5,12.92,.15,white);
  panel(g,0,y+.07,-2.21,12.72,2.6,blue,teal);
  sign(lights,0,y+1.02,-2.17,text,.18,white,1);
  sign(lights,0,y+1.02,-2.25,text,.18,white);
  for(const k of [-1,1]){
    g.box(k*3.5,y,1.28,2.86,.5,.63,steel);
    g.box(k*6.68,y+.9,1.59,.11,.1,8.48,navy);
    for(const z of [-2.59,1.79,5.73])g.box(k*6.68,y,z,.09,.98,.11,navy);
    passenger(g,k*3.14,2.81,p.number+(k>0?1:0));
  }
}

// Each crossing spans the water from piers just outside the bridge rail.
// The boat channel and all traffic lanes stay open.
function channelSpan(g) {
  for(const x of [-8.4,8.4]){
    for(const z of [-6.78,6.78]){
      g.box(x,-1.25,z,.85,7.58,.83,blue,.55);
      g.box(x,-.34,z,.95,.36,.94,gold);
      g.box(x,4.84,z,.92,.44,.89,navy);
      beam(g,[x,4.98,z],[x,6.37,z*.46],.56,.39,teal,steel);
    }
    slab(g,x,6.29,0,1.24,.67,14.61,steel);
  }
  for(const k of [-1,1]){
    for(let i=0;i<4;i++){
      const a=-8.4+i*4.2;
      beam(g,[a,6.86,k*6.78],[a+2.1,9.12,k*6.78],.24,.22,teal,white);
      beam(g,[a+2.1,9.12,k*6.78],[a+4.2,6.86,k*6.78],.24,.22,teal,white);
    }
    g.box(0,6.83,k*6.78,17.1,.25,.34,navy);
    g.box(0,9.09,k*6.78,12.81,.31,.3,teal);
    illuminant(g).box(0,9.39,k*6.78,12.66,.084,.17,aqua);
  }
}

export function drawElevatedLine(g, stationMesh = () => g) {
  guideway(g);
  for (const [i,p] of tramStops.entries()) {
    const platform = stationMesh(p.id);
    place(platform,p,p.heading,()=>station(platform,p,tramPillars[i]));
  }
  for(const p of [{x:-720,z:0},{x:-840,z:180},{x:-540,z:180}])
    place(g,p,p.z===0?0:PI/2,()=>channelSpan(g));
}

const hanger=5.46;
const supportStops=[.11,.26,.43,.59,.74,.84];
function cableTower(g,t) {
  const p=cableAt(t);
  const x=p.x+2.85*cos(p.heading),z=p.z-2.85*sin(p.heading),y=alpineHeight(x,z);
  const h=p.y+hanger-y;
  place(g,{x,y,z},p.heading,()=>{
    g.box(0,-3,0,1.34,4,1.34,steel);
    g.box(0,.67,0,.72,h-.87,.72,navy,.78);
    for(const k of [-1,1])g.box(k*.39,.73,0,.14,h-.76,.89,0x7c91a1);
    for(let i=5;i<h-3;i+=8)g.box(0,i,0,1,.46,.99,coral);
    beam(g,[0,h-3.51,0],[-1.95,h-.58,0],.27,.41,coral,white);
    slab(g,-1.47,h-.54,0,4,.34,.76,coral);
    g.box(-2.85,h-.22,0,.6,.24,.34,steel);
    illuminant(g).box(0,h-.15,0,.28,.28,.28,glow);
  });
}

function terminal(g,summit) {
  const lights=illuminant(g);
  // The alpine compass already marks the centre of the upper platform.
  if(!summit){
    g.floor(0,.086,0,3.89,3.67,navy);
    g.floor(0,.099,0,3.51,3.26,0xb24d44);
  }
  for(const k of [-1,1]){
    g.box(2.44*k,-.77,0,.37,7.42,.76,steel);
    g.box(2.44*k,.28,0,.43,.63,.84,coral);
    beam(g,[2.44*k,4.72,0],[1.03*k,hanger+1.23,0],.36,.28,coral,white);
    if(!summit)lights.floor(1.49*k,.116,0,.117,2.81,white);
  }
  slab(g,0,hanger+1.11,0,5.62,.52,1.63,navy);
  g.box(0,hanger+1.59,0,.42,.63,.49,coral);
  for(const k of [-1,1]) {
    const x=2.44*k,name=k===1?(summit?'372 M':'0 M'):(summit?'GRAT':'TAL');
    slab(g,x,2.61,0,1.94,.94,.94,coral);
    for(const j of [-1,1])sign(lights,x,2.85,j*.49,name,.088,white,j);
  }
}

export function drawCableway(g) {
  // Sample the same piecewise terrain constraint as the rider. Endpoint
  // heights are gondola deck heights, the haul rope sits above the car.
  let a=cableAt(0);
  for(let i=1;i<=144;i++) {
    const b=cableAt(i/144);
    beam(g,point(a,0,hanger,0),point(b,0,hanger,0),.11,.092,navy,steel);
    a=b;
  }
  for(const t of supportStops)cableTower(g,t);
  for(const [i,p] of cableStops.entries()){
    const y=alpineHeight(p.x,p.z);
    place(g,{...p,y},cableAt(i).heading,()=>terminal(g,i===1));
  }
}

function pier(g,p,index) {
  const gap=index?7:3;
  const lights=illuminant(g);
  // The street stays level. All posts, piles and landing boards start on
  // the wet side of the shore at -270 and -480 metres.
  g.floor(0,.078,0,2.33,2.23,navy);
  g.floor(0,.088,0,2.19,2.08,teal);
  for(const u of [-1,1]){
    lights.floor(u*.94,.102,0,.068,1.86,white);
    lights.quad([0,.11,.68],[u*.62,.11,-.12],[u*.62,.11,-.49],[0,.11,.32],white);
  }
  slab(g,0,-.46,gap+.68,9.73,.62,1.48,0xa36b4f);
  for(let i=0;i<25;i++)g.floor((i-12)*.38,.173,gap+.68,.34,1.4,0xc79764);
  for(const k of [-1,1]) {
    const u=k*4.3;
    slab(g,u,-.41,gap+5.67,1.1,.72,8.46,0x885d50);
    for(let i=0;i<19;i++)g.floor(u,.327,gap+1.77+i*.43,1.09,.37,0xc79764);
    for(const v of [.34,3.51,6.86,9.92]){
      g.box(u,-1.27,gap+v,.47,2.08,.47,navy);
      g.box(u,.68,gap+v,.55,.17,.55,gold);
      lights.box(u,.86,gap+v,.27,.11,.27,white);
    }
    g.box(u,0,gap+1.2,.17,3.51,.17,steel);
    g.box(u,2.29,gap+1.2,2.66,1.04,.34,teal);
    sign(lights,u,2.57,gap+1,'FAEHRE',.092,white);
    lights.box(u,3.31,gap+1.2,2.72,.079,.42,aqua);
  }
}

export function drawFerryPiers(g) {
  for(const [i,p] of ferryStops.entries())place(g,p,-p.heading,()=>pier(g,p,i));
}

function tramBody(g) {
  slab(g,0,-.25,0,2.64,.25,4.62,teal);
  for(const k of [-1,1]){
    slab(g,0,-.156,k*2.27,2.49,.127,1.12,navy);
    g.box(k*.76,-.31,0,.28,.12,3.64,navy);
    for(const m of [-1,1]){
      const z=m*1.58;
      g.box(1.27*k,0,z,.14,.72,1.56,white);
      g.box(1.34*k,.49,z,.036,.17,1.55,teal);
      g.box(k*.88,.06,z,.58,.38,1.48,steel);
    }
  }
  passenger(g,-.88,1.37,3,true);
  passenger(g,.92,-1.58,1,true);
}

function tramRoof(g) {
  slab(g,0,2.35,0,2.71,.23,4.55,teal);
  slab(g,0,2.57,0,2.24,.12,4.39,white);
  g.box(0,2.69,0,1.5,.17,2.69,steel);
}

function tramFrame(g) {
  for(const k of [-1,1]){
    for(const i of [-2.22,-.77,.77,2.22])g.box(k*1.26,.67,i,.1,1.68,.096,navy);
    g.box(k*1.257,2.25,0,.14,.1,4.47,navy);
    illuminant(g).box(k*1.329,2.19,0,.044,.065,4.39,aqua);
    g.box(k*1.258,.69,0,.1,.06,4.55,gold);
  }
}

function tramDoor(g) {
  g.box(0,0,0,.091,.66,.77,teal);
  g.box(0,.67,0,.078,1.38,.73,blue);
  for(const k of [-1,1])g.box(0,.61,k*.364,.12,1.52,.034,white);
  illuminant(g).box(0,.51,0,.112,.052,.77,aqua);
}

// End modules follow points on the curve instead of swinging their noses
// into a platform. The forward view opens for the first-person rider.
function tramCab(g) {
  slab(g,0,-.24,0,2.6,.225,2.54,teal);
  g.box(0,0,1.21,2.59,.78,.18,white);
  g.box(0,.15,1.3,2.46,.11,.12,teal);
  for(const k of [-1,1]){
    g.box(k*.76,-.31,0,.27,.19,1.9,navy);
    g.box(k*1.24,0,0,.14,.73,2.41,white);
    g.box(k*1.32,.49,0,.035,.17,2.51,teal);
    illuminant(g).box(k*.94,.35,1.31,.42,.14,.07,white);
    g.box(k*1.197,.74,1.171,.093,1.59,.087,teal);
    g.box(1.22*k,2.23,0,.108,.11,2.47,navy);
  }
  slab(g,0,2.23,1.18,2.44,.111,.11,teal);
}

function tramWindscreen(g) {
  const lights=illuminant(g);
  slab(g,0,2.35,0,2.65,.24,2.51,teal);
  slab(g,0,2.57,0,2.21,.11,2.33,white);
  g.box(0,.74,1.14,2.43,1.6,.08,navy);
  panel(g,0,.8,1.188,2.32,1.12,0x203652,0x5da5ae);
  g.box(0,.79,1.21,.082,1.15,.065,navy);
  panel(g,-.74,.96,1.192,.22,.91,blue,0x91ded8);
  panel(g,0,1.956,1.24,1.24,.388,navy);
  sign(lights,0,1.978,1.254,'L',.065,glow,1);
  for(const k of [-1,1]){
    panel(lights,k*.382,2.087,1.254,.24,.076,glow);
    g.box(1.24*k,.7,-1.16,.13,1.7,.18,navy);
  }
  passenger(g,.6,.16,4);
}

function ferry(g) {
  const lights=illuminant(g);
  // Twin hulls meet a raised, open passenger deck. Taper both ends so the
  // same ship can depart from either landing without turning at the quay.
  slab(g,0,-.63,0,4.16,.63,8.34,teal);
  g.floor(0,.014,0,4.02,8.15,0xb9845d);
  for(let j=-4;j<=4;j++)g.floor(j*.41,.023,0,.032,8.14,0x69464a);
  for(const k of [-1,1]){
    const x=1.59*k;
    g.box(x,-1.82,0,1.06,1.44,8.23,navy);
    g.box(x,-.59,0,1.13,.42,8.31,white);
    g.box(1.96*k,0,0,.16,.66,8.1,white);
    g.box(2.05*k,.31,0,.057,.18,8.06,coral);
    for(const m of [-1,1]) {
      const a=4.12*m,b=5.22*m;
      g.quad([x-.53,-1.77,a],[x+.53,-1.77,a],[x+.08,-.98,b],[x-.08,-.98,b],navy,blue);
      for(const s of [-1,1])g.quad([x+.53*s,-1.77,a],[x+s*.08,-.98,b],
        [x+s*.08,-.32,b],[x+s*.53,-.39,a],navy,blue);
      g.quad([x-.53,-.39,a],[x+.53,-.39,a],[x+.08,-.32,b],[x-.08,-.32,b],white);
      g.box(x,.09,3.73*m,.17,.83,.19,teal);
      lights.box(x,.91,3.73*m,.19,.09,.21,m>0?white:coral);
      g.box(1.53*k,.08,2.12*m,.56,.35,1.44,navy);
      g.box(1.76*k,.43,2.12*m,.12,.38,1.44,blue);
    }
    g.box(0,.07,4.04*k,3.93,.41,.14,white);
    g.box(0,.5,4.04*k,3.93,.075,.14,navy);
    for(const z of [-.37,1.45])g.box(1.95*k,.57,z,.12,2.17,.14,teal);
    slab(g,1.73*k,2.72,.52,.73,.12,2.07,white);
    g.box(2.086*k,.14,0,.096,.81,.84,coral);
    g.box(2.115*k,.31,0,.107,.46,.49,white);
  }
  passenger(g,1.48,-2.37,3,true);
  passenger(g,-1.48,1.89,2,true);
  passenger(g,1.48,1.55,0,true);
  // Offset helm keeps the forward view clear in first person.
  g.box(1.21,.06,3.46,1.39,.83,.62,teal);
  g.box(1.21,.9,3.46,1.49,.08,.68,navy);
  passenger(g,1.21,3.04,4);
  for(const k of [-1,1])g.box(1.21+.73*k,.58,3.69,.082,1.66,.088,teal);
  slab(g,1.21,2.21,3.07,1.78,.14,1.73,white);
  g.box(1.21,2.34,3.07,.12,.7,.1,steel);
  lights.box(1.21,3.04,3.07,.2,.12,.2,glow);
}

function wash(g) {
  for(const k of [-1,1])for(let i=0;i<18;i++){
    const z=-2-i*.54,x=k*(2.05+i*.172);
    const h=i%3*.011,w=(i%4+1)*.093;
    const point=(u,v)=>[x+k*u,h,z+v];
    g.quad(point(0,.13),point(w,.15),point(.48,-.77),point(.35,-.72),i%3?0xb1ecdd:0x5fbabd,0x388596);
  }
}

function gondola(g) {
  slab(g,0,-.41,0,2.21,.41,2.27,navy);
  for(const k of [-1,1]){
    g.box(1.18*k,-.21,0,.18,.89,2.61,coral);
    g.box(0,-.19,1.19*k,2.26,.87,.18,coral);
    g.box(1.26*k,.43,0,.074,.15,2.52,white);
    g.box(0,.42,1.28*k,2.52,.16,.093,white);
    illuminant(g).box(k*.86,.14,1.29,.26,.14,.054,glow);
    g.box(k*.91,.02,0,.36,.42,1.98,steel);
  }
}

function gondolaRoof(g) {
  slab(g,0,2.48,0,2.56,.16,2.61,coral);
  slab(g,0,2.64,0,2.23,.091,2.27,white);
  for(const k of [-1,1]){
    for(const m of [-1,1])g.box(k*1.17,.63,m*1.17,.103,1.86,.118,navy);
    g.box(1.2*k,2.36,0,.16,.12,2.49,steel);
    g.box(0,2.36,1.21*k,2.52,.12,.16,navy);
    beam(g,[k*.94,2.7,0],[k*.09,3.54,0],.14,.19,steel,white);
  }
  g.box(0,3.47,0,.19,hanger-3.46,.22,steel);
  g.box(0,hanger-.11,0,.41,.32,.46,navy);
}

function riderPose(s) {
  return {x:s.x,z:s.z,y:s.crossing.y,heading:s.heading};
}

function tramPose(s) {
  const r=s.crossing;
  if(r?.mode!=='tram')return {...scheduledTram(s.time),dir:1};
  // Spectators use the timetable. When aboard, the centre section
  // follows the simulation exactly, including a shorter reverse journey.
  const t=r.phase;
  return {...riderPose(s),dir:r.delta<0?-1:1,
    s:r.from.s+r.delta*.5*(t+t*t*(3-2*t))};
}

function move(node,p) {
  node.setLocalPosition(p.x,p.y,p.z);
  node.setLocalEulerAngles(0,p.heading*degrees,0);
}

function trains(parent,entity,mesh) {
  // The continuous guideway retains its seams. Each platform has its own
  // bounds so both cameras can cull the stations they cannot see.
  drawElevatedLine(mesh(parent,'L guideway'),name=>mesh(parent,name));
  const body=entity(parent,'L passenger section');
  const deck=mesh(body,'L deck');
  tramBody(deck);
  tramFrame(deck);
  const roof=entity(body,'L ceiling');
  tramRoof(mesh(roof,'L roof'));
  const doors=[],ends=[];
  for(const k of [-1,1]){
    const cab=entity(parent,'L end '+k);
    tramCab(mesh(cab,'L bogie'));
    const shell=entity(cab,'L cab roof');
    tramWindscreen(mesh(shell,'L cab'));
    ends.push({k,cab,shell});
    for(const j of [-1,1]){
      const door=entity(roof,'L door');
      tramDoor(mesh(door,'L sliding panel'));
      doors.push({k,j,door});
    }
  }
  let lastStop,stoppedAt=0;
  return (s,first)=>{
    const p=tramPose(s), occupied=s.crossing?.mode==='tram';
    move(body,p);
    roof.enabled=!occupied;
    for(const {k,cab,shell} of ends){
      const end=trackAt(p.s+k*p.dir*3.49);
      if(k*p.dir<0)end.heading+=PI;
      move(cab,end);
      shell.enabled=!occupied||!first;
    }
    if(lastStop!==p.stop){
      lastStop=p.stop;
      stoppedAt=s.time;
    }
    const side=p.stop?Math.sign((p.stop.x-p.x)*cos(p.heading)-(p.stop.z-p.z)*sin(p.heading)):0;
    const slide=p.stop?max(0,min(1,(s.time-stoppedAt)*3,(4.97-s.time+stoppedAt)*3)):0;
    for(const {k,j,door} of doors)door.setLocalPosition(k*1.265,0,j*(.39+(k===side?.81*slide:0)));
  };
}

function ferries(parent,entity,mesh) {
  drawFerryPiers(mesh(parent,'Ferry piers'));
  const wake=entity(parent,'Catamaran wake');
  wash(mesh(wake,'White water'));
  const fleet=ferryStops.map(p=>{
    const hull=entity(parent,p.name);
    ferry(mesh(hull,'Catamaran'));
    return hull;
  });
  return s=>{
    const r=s.crossing?.mode==='strait'?s.crossing:null;
    wake.enabled=!!r&&r.phase>.13&&r.phase<.87;
    if(wake.enabled){
      move(wake,{...riderPose(s),y:-.788});
      wake.setLocalScale(1+.021*sin(s.time*10),1,sin(r.phase*PI));
    }
    for(const [i,p] of ferryStops.entries()) {
      const hull=fleet[i];
      hull.enabled=!r||r.from===p;
      if(!hull.enabled)continue;
      if(r)move(hull,riderPose(s));
      else move(hull,{x:p.x+(i?14:-10),z:p.z,y:.42+.075*sin(s.time*1.9),heading:-p.heading});
    }
  };
}

function cableway(parent,entity,mesh) {
  drawCableway(mesh(parent,'Haul rope and towers'));
  const body=entity(parent,'Gipfelbahn');
  const cabin=mesh(body,'Cabin');
  gondola(cabin);
  gondolaRoof(cabin);
  const visitors=entity(body,'Cabin passengers');
  const people=mesh(visitors,'Hikers');
  passenger(people,.82,-.23,0,true);
  passenger(people,-.82,.18,4,true);
  return s=>{
    const occupied=s.crossing?.mode==='cable';
    if(occupied) {
      move(body,riderPose(s));
    }else{
      const phase=(s.time%76)/38,down=phase>1;
      const t=min(1,(down?2-phase:phase)*38/34);
      const p=cableAt(t*t*(3-2*t));
      if(down)p.heading+=PI;
      // Keep the idle cabin out of the standing player's head at the pads.
      body.enabled=hypot(s.x-p.x,s.z-p.z)>3.86||p.y>alpineHeight(s.x,s.z)+2.52;
      move(body,p);
    }
    if(occupied)body.enabled=true;
    visitors.enabled=!occupied;
  };
}

function canalService(parent,entity,mesh){
  const signs=mesh(parent,'Waterbus landings');
  for(const [index,p] of waterStops.entries()){
    const {x,z}=p;
    signs.floor(x,.066,z,3.24,2.45,navy);
    signs.floor(x,.069,z,3.08,2.29,teal);
    for(const k of [-1,1])signs.floor(x+1.34*k,.074,z,.067,1.82,aqua);
    for(let i=0;i<12;i++){
      const u=(i-5.5)*.154,v=Math.abs(i%6-2.5)*.2;
      signs.floor(x+u,.079,z+v-.31,.16,.25,white);
    }
    // The lit marker is placed over water so it does not block the pavement.
    const {x:u,z:v}=waterSigns[index];
    signs.box(u,-1.1,v,.126,3.56,.126,navy);
    signs.box(u,2.18,v,1.13,1.12,.18,teal);
    // A 7-column W keeps the two valleys distinct at street level.
    for(const k of [-1,1]){
      const face=v+k*.103;
      for(const side of [-1,1]){
        signs.lights.box(u+side*.393,2.51,face,.134,.58,.01,white);
        signs.lights.box(u+side*.212,2.386,face,.229,.134,.01,white);
      }
      signs.lights.box(u,2.514,face,.206,.34,.01,white);
    }
    signs.lights.box(u,3.29,v,1.23,.082,.23,aqua);
  }
  const boat=entity(parent,'Canal launch');
  const g=mesh(boat,'Waterbus and passengers');
  for(const side of [-1,1]){
    g.box(side*1.03,-.82,0,.51,.69,6.4,navy);
    g.box(side*1.26,-.35,0,.074,.28,6.63,coral);
    g.box(side*1.28,.018,0,.095,.24,6.42,teal);
    for(let i=-1;i<=1;i++){
      g.box(side*1.28,.19,i*2.9,.09,.57,.1,navy);
      g.box(side*1.05,.014,i*2.13,.39,.42,.61,white);
    }
    g.box(side*1.28,.75,0,.079,.065,5.87,white);
    passenger(g,side*.86,-1.93,side===1?3:4,true);
    g.lights.box(side*.93,.31,3.15,.31,.14,.1,white);
    g.lights.box(side*1.12,.21,-3.22,.12,.24,.1,coral);
  }
  g.box(0,-.38,0,2.53,.38,6.41,white);
  g.box(0,0,2.83,2.45,.33,.82,teal);
  g.box(.72,.32,2.51,.9,.49,.32,navy);
  passenger(g,.71,1.95,0,false);
  g.box(0,.04,-2.88,2.42,.46,.29,teal);
  g.box(0,-.22,-3.39,.77,.61,.58,navy);
  const idle=waterLine(waterStops[0],waterStops[3]);
  return s=>{
    if(s.crossing?.mode==='water'){
      boat.enabled=true;
      move(boat,riderPose(s));
      return;
    }
    const phase=(s.time/idle.duration)%2,back=phase>1;
    const p=waterPose(idle,back?2-phase:phase);
    if(back)p.heading+=PI;
    const avoid=(s.swimming||s.inCar&&s.rideType==='boat')&&hypot(p.x-s.x,p.z-s.z)<18;
    boat.enabled=!avoid&&hypot(s.x-p.x,s.z-p.z)<165;
    if(boat.enabled)move(boat,p);
  };
}

export function createCrossingArt(pc,app,outdoors,material,lights,Geometry) {
  function entity(parent,name) {
    const node=new pc.Entity(name,app);
    parent.addChild(node);
    return node;
  }
  const root=entity(outdoors,'Regional crossings');
  // Lazy construction keeps the original island start free of additional
  // meshes. Once created, only transforms and visibility change per frame.
  function zone(name,build,near) {
    const region=entity(root,name);
    let animate;
    return (s,first)=>{
      region.enabled=near(s);
      if(!region.enabled)return;
      if(!animate) {
        const buffers=[];
        const mesh=(parent,label)=>{
          const g=new Geometry();
          g.lights=new Geometry();
          buffers.push({g,label,parent});
          return g;
        };
        animate=build(region,entity,mesh);
        for(const {g,parent,label} of buffers){
          if(g.indices.length)g.render(pc,app,parent,label,material);
          if(g.lights.indices.length)g.lights.render(pc,app,parent,label+' glow',lights);
        }
      }
      animate(s,first);
    };
  }
  const line=zone('Hochbahn L',trains,s=>s.x< -268&&s.z> -280&&s.z<640);
  const ferry=zone('Schnellfähre',ferries,s=>s.x< -95&&s.x> -680&&abs(s.z-16)<210);
  const summit=zone('Himmelsgrat',cableway,s=>s.x< -285&&s.z>133);
  const canal=zone('Wasserbus',canalService,s=>s.x< -330&&s.z> -480&&s.z<480);
  return {
    update(s,first=false){
      root.enabled=!s.interior;
      if(!root.enabled)return;
      line(s,first);
      ferry(s);
      summit(s);
      canal(s);
    },
    destroy(){root.destroy();}
  };
}
