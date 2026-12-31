import { lichtPorts, inLicht, canalAxis, canalDepth } from './licht.mjs';
import { alpineHeight, alpineSites, inAlps, alpineWater } from './alpen.mjs';

export const separation = (a,b) => Math.hypot(a.x-b.x,a.z-b.z);
export const isAcross = p => !!p && (inLicht(p.x,p.z) || (inAlps(p.x,p.z) && !alpineWater(p.x,p.z)));
export const ferryStops = lichtPorts.map((p,i)=>({...p,id:'strait-'+p.id,kind:'ship',
  alias:'Schnellfähre Schiff Fähranleger Hafen '+(i?'Westkai':'Lichtbrück'),heading:i?-Math.PI/2:Math.PI/2}));
export const cableStops=[alpineSites[0],alpineSites.at(-1)].map((p,i)=>({...p,heading:i?Math.PI:0,
  alias:'Himmelsgrat Bergbahn Seilbahn Gondel '+(i?'Gipfel Schnee':'Talstation Berg')}));
export function cableAt(t) {
  const x=-660-96*t,z=464+286*t;
  // The upper towers carry the cable over a convex rock face.
  const y=Math.max(alpineHeight(x,z)+1.45,1.45+372*t+Math.sin(Math.PI*t)*73);
  return {x,z,y,heading:Math.atan2(-96,286)};
}

// Closed, continuous loop. Curves and stops use the very same distance axis
// for the map, the static elevated track, the train and the rider.
const corners=[[-540,0],[-840,0],[-840,240],[-780,240],[-780,360],[-660,360],[-660,240],[-540,240]];
export const tramTrack=[];
export const trackHeight=8.3;
const push=(x,z)=>{
  const p=tramTrack.at(-1);
  tramTrack.push({x,z,s:p?p.s+Math.hypot(x-p.x,z-p.z):0});
};
for(let i=0;i<corners.length;i++) {
  const [x,z]=corners[i], [ax,az]=corners[(i+corners.length-1)%corners.length], [bx,bz]=corners[(i+1)%corners.length];
  const u=Math.sign(ax-x)*8,v=Math.sign(az-z)*8, dx=Math.sign(bx-x)*8,dz=Math.sign(bz-z)*8;
  for(let j=0;j<=6;j++) {
    const a=j*Math.PI/12;
    push(x+u*(1-Math.sin(a))+dx*(1-Math.cos(a)),z+v*(1-Math.sin(a))+dz*(1-Math.cos(a)));
  }
}
push(tramTrack[0].x,tramTrack[0].z);
export const trackLength=tramTrack.at(-1).s;
export function trackAt(metres) {
  const s=((metres%trackLength)+trackLength)%trackLength;
  let lo=0, hi=tramTrack.length-1;
  while(hi-lo>1){
    const mid=(lo+hi)>>1;
    if(tramTrack[mid].s<=s)lo=mid;else hi=mid;
  }
  const a=tramTrack[lo], b=tramTrack[hi],t=(s-a.s)/(b.s-a.s);
  return {x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t,y:trackHeight,heading:Math.atan2(b.x-a.x,b.z-a.z)};
}
const stopSpec=[
  ['tor','Osttor',-564,0,0,8], ['nadel','Nadel aus Licht',-637,0,0,8],
  ['bogen','Stadtbogen',-801,0,0,-8], ['promenade','Uferpromenade',-840,83,8,0],
  ['hain','Blütenhain',-840,212,8,0], ['atelier','Atelier 44',-780,286,8,0],
  ['tal','Zum Himmelsgrat',-660,331,8,0], ['park','Kirschpark',-570,240,0,-8],
  ['waren','Flutmarkt',-540,85,8,0]
];
export const tramStops=stopSpec.map(([id,name,u,v,dx,dz],i)=>{
  const point={x:u,z:v};
  const k=tramTrack.findIndex((b,k)=>k>0 && Math.abs(separation(tramTrack[k-1],point)+separation(b,point)-(b.s-tramTrack[k-1].s))<.005);
  if(k<1)throw new Error('Station off line: '+id);
  const s=tramTrack[k-1].s+separation(tramTrack[k-1],point);
  return {id:'rail-'+id,name,kind:'train',alias:'Lichtbrück Hochbahn Linie L Bahn Zug Tram Haltestelle',
    x:u+dx,z:v+dz,heading:Math.atan2(-dx,-dz),s,number:i+1,rail:trackAt(s)};
});
export const tramDistance=(from,to)=>{
  const forward=(to.s-from.s+trackLength)%trackLength;
  return forward>trackLength/2?forward-trackLength:forward;
};
export const waterStops=[
  ['theater','Theaterkai',-520,-48,-520,-60],['salt','Salzspeicher',-870,-48,-870,-60],
  ['berry','Obstwiese',-510,168,-510,180],['angler','Anglerhain',-870,168,-870,180],
  ['forge','Kupferring',-708,-330,-720,-330],['flower','Kirschgärten',-708,330,-720,330],
  ['spire','Hochhauskai',-708,30,-720,30],['saw','Sägewerk',-732,-150,-720,-150]
].map(([id,name,x,z,u,v])=>({id:'water-'+id,name:'Wasserbus · '+name,x,z,heading:Math.atan2(x-u,z-v),
  kind:'ship',alias:'Kanal Kanalfahrt Wassertaxi Anleger Schiff Boot',dock:{x:u,z:v}}));
// Shared by the pier meshes and camera. The signs stand just off the kerb
// on the water side, directly behind an arriving passenger.
export const waterSigns=waterStops.map(p=>({
  x:p.x+(p.dock.x-p.x)*.19,z:p.z+(p.dock.z-p.z)*.19
}));
export const nearWater=s=>waterStops.find(p=>separation(p,s)<3.6);
export const transportStops=[...ferryStops,...tramStops,...cableStops,...waterStops];
export const travelPins=[...transportStops,...alpineSites.slice(1,-1)];
export const stopById=id=>travelPins.find(p=>p.id===id);
const tramPeriod=trackLength/15+tramStops.length*5;
export function scheduledTram(time) {
  let t=(time%tramPeriod+tramPeriod)%tramPeriod;
  for(const [i,a] of tramStops.entries()){
    const b=tramStops[(i+1)%tramStops.length], trip=((b.s-a.s+trackLength)%trackLength)/15;
    if(t<5)return {...a.rail,s:a.s,stop:a};
    if(t<trip+5){
      const s=a.s+(t-5)*15;
      return {...trackAt(s),s};
    }
    t-=trip+5;
  }
  return {...tramStops[0].rail,s:tramStops[0].s};
}

// Put lift columns behind the interaction pads, never down the centre of a lane.
export const tramPillars=tramStops.map(p=>({
  id:'platform:'+p.id,kind:'railPier',x:p.x-Math.sin(p.heading)*2.16,z:p.z-Math.cos(p.heading)*2.16,
  w:1.46,d:1.46,h:8.1,y:0
}));
export const crossingPoint=(s,p)=>isAcross(s)!==isAcross(p)?ferryStops[Number(isAcross(s))]:null;

// The passenger must first reach a departure stop. In particular, walking
// directly to the required arrival stop cannot complete a ride objective.
export function railChoice(s,goal){
  if(!goal||s.inCar||s.onRoof||s.z>=420||!inLicht(s.x,s.z)||!isAcross(goal))return null;
  const target=goal.z>=420?cableStops[0]:goal;
  const forced=target.ride==='tram';
  if(!forced&&(target.ride||separation(s,target)<325))return null;
  let from=null,to=null;
  for(const p of tramStops){
    if(!to||separation(p,target)<separation(to,target))to=p;
    if(forced&&p.id===target.id)continue;
    if(!from||separation(p,s)<separation(from,s))from=p;
  }
  if(from===to||!from||!to)return null;
  const cost=separation(s,from)+separation(target,to)+20+Math.abs(tramDistance(from,to))*.23;
  if(!forced && cost>separation(s,target)*.80)return null;
  return {from,to};
}

// On either east-west canal, turn only at the main waterway, even
// though the road network has several tempting shortcuts over bridges.
export function channelRoute(s,goal){
  if(!goal.boat||!inLicht(s.x,s.z)||!inLicht(goal.x,goal.z))return null;
  const centre=p=>{
    const axis=canalAxis(p.x,p.z);
    if(axis==='z')return {x:-720,z:p.z};
    if(axis==='x')return {x:p.x,z:p.z<60?-60:180};
    return null;
  };
  const a=centre(s),b=centre(goal);
  if(!a||!b)return null;
  const points=[{x:s.x,z:s.z}];
  let distance=0;
  function add(point){
    const d=separation(point,points.at(-1));
    if(d<.04)return;
    distance+=d;points.push(point);
  }
  add(a);
  if(a.z!==b.z){
    add({x:-720,z:a.z});add({x:-720,z:b.z});
  }
  add(b);
  return {points,next:points.find(p=>separation(s,p)>8)||goal,distance,channel:true};
}

// Round the two right-angle junctions while remaining inside the canal.
// Every directed pair shares a cached, arc-length sampled route.
const routes=new Map();
export function waterLine(from,to){
  const key=from.id+'>'+to.id;
  if(routes.has(key))return routes.get(key);
  const {points}=channelRoute(from.dock,{...to.dock,boat:true});
  const path=[{...points[0],d:0}];
  const add=(x,z)=>{
    const p=path.at(-1),d=Math.hypot(x-p.x,z-p.z);
    if(d>.001)path.push({x,z,d:p.d+d});
  };
  for(let i=1;i<points.length-1;i++){
    const b=points[i],a=points[i-1],c=points[i+1];
    const r=Math.min(14,separation(a,b)*.4,separation(b,c)*.4);
    const u=r/separation(a,b),v=r/separation(c,b);
    for(let j=0;j<=12;j++){
      const t=j/12,f=u*(1-t)**2,h=v*t*t;
      add(b.x+(a.x-b.x)*f+(c.x-b.x)*h,b.z+(a.z-b.z)*f+(c.z-b.z)*h);
    }
  }
  add(to.dock.x,to.dock.z);
  const length=path.at(-1).d;
  const route={path,length,duration:4+length/12};
  routes.set(key,route);
  return route;
}
export function waterPose(route,phase){
  const {path,length}=route;
  const d=length*phase*(.52+.48*phase*(3-2*phase));
  function at(t){
    let i=1;
    while(i<path.length-1&&path[i].d<t)i++;
    const a=path[i-1],b=path[i],f=Math.min(1,Math.max(0,(t-a.d)/(b.d-a.d)));
    return {x:a.x+(b.x-a.x)*f,z:a.z+(b.z-a.z)*f};
  }
  const {x,z}=at(d),a=at(d-3),b=at(d+3);
  return {x,z,heading:Math.atan2(b.x-a.x,b.z-a.z),y:-.32-2.6*canalDepth(x,z)};
}
