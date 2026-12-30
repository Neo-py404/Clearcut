// The escorted walk uses the pavements on the south of the bank block.
// On the return leg the playable area spans several complete blocks.
import {terrainHeight} from './island.mjs';

const pavement=[[-43,10],[-29,10],[-22,14],[-16,14],[-7,8],[28,8],[32,11],[32,21],[42,32],[43,35]];
const edges=pavement.slice(1).map(([x,z],i)=>{
  const [u,v]=pavement[i],dx=x-u,dz=z-v;
  return {u,v,dx,dz,sq:dx*dx+dz*dz};
});
const chase={minX:-166,maxX:74,minZ:-32,maxZ:141};
export function streetStage(s){
  if(s.interior||s.jail||s.arrest||s.detained||s.defeat||s.emergency||s.film?.lostBag)return '';
  if(s.film?.scene==='approach')return 'approach';
  return s.film?.directed&&!s.film.arrived&&['evade','hideout'].includes(s.film.scene)?'escape':'';
}
export function inRoute(stage,x,z) {
  if(stage==='escape')return x>=chase.minX&&x<=chase.maxX&&z>=chase.minZ&&z<=chase.maxZ;
  if(stage!=='approach')return true;
  for(const e of edges){
    const a=x-e.u,b=z-e.v,t=Math.max(0,Math.min(1,(a*e.dx+b*e.dz)/e.sq));
    if((a-t*e.dx)**2+(b-t*e.dz)**2<=5.4**2)return true;
  }
  return false;
}
export function routeAllows(s,x,z){
  const stage=streetStage(s);
  return !stage||inRoute(stage,x,z);
}
// Last line of defence for impact impulses and the get-away car. Return to
// the last valid physics sub-step, never to a waypoint or the building.
export function guardRoute(s,previousX,previousZ){
  const stage=streetStage(s);
  if(!stage||inRoute(stage,s.x,s.z)||!inRoute(stage,previousX,previousZ))return;
  s.x=previousX;s.z=previousZ;s.speed=0;
  if(s.inCar){
    s.parked.x=s.x;s.parked.z=s.z;
    s.drift=s.slip=0;
  }
  routeHint(s);
}
export function routeHint(s){
  if(s.routeHintAt>s.time-4)return;
  s.routeHintAt=s.time;
  s.events.push({type:'notification',text:s.film.scene==='approach'?
    'Baustelle · Folge der goldenen Spur zur Stadtbank.':'Strasse gesperrt · Zum Kanalhof!'});
}

function rail(g,x,z,turned,wide) {
  const h=terrainHeight(x,z)+.12,cream=0xffeed0,feet=0x25263b,coral=0xe96142;
  const box=(u,y,w,b,d,c)=>turned?g.box(x,h+y,z+u,d,b,w,c):g.box(x+u,h+y,z,w,b,d,c);
  const count=wide?8:5;
  for(const side of [-1,1]){
    const pos=side*(count*.305-.17);
    box(pos,0,.33,.12,.54,feet);
    box(pos,.11,.081,.89,.094,cream);
    box(pos,1,.136,.104,.109,0xffbb52);
  }
  for(let i=0;i<count;i++){
    const u=.61*(i-(count-1)*.5);
    box(u,.57,.61,.212,.08,i%2?cream:coral);
    box(u,.285,.61,.09,.071,i%2?coral:cream);
  }
}
export function createStreetClosure(pc,app,root,material,Geometry){
  let mesh,active='';
  return s=>{
    const stage=streetStage(s);
    if(stage===active)return;
    mesh?.destroy();
    mesh=null;active=stage;
    if(!stage)return;
    const g=new Geometry();
    if(stage==='approach'){
      // Only close side lanes. Keep the active pedestrian crossing clear.
      for(const [x,z,turned] of [[-48.5,9,1],[-25,6.6,0],[-17,8.45,0],[-8,14.9,0],
        [-6,2.3,0],[-2,2.3,0],[2,2.3,0],[6,2.3,0],[0,13.75,0],[13,2.3,0],
        [24,2.3,0],[37.9,11,1],[26.2,17,1],[30,27.4,0],[45.3,26.82,0],[48.7,33,1]]){
        rail(g,x,z,turned,false);
      }
    }else{
      for(const off of [-5,0,5]){
        for(const z of [0,60,120])for(const x of [chase.minX-.3,chase.maxX+.3])rail(g,x,z+off,true,true);
        for(const x of [-120,-60,0,60])for(const z of [chase.minZ-.3,chase.maxZ+.3])rail(g,x+off,z,false,true);
      }
    }
    mesh=g.render(pc,app,root,'Westkai · Umleitung',material);
  };
}
