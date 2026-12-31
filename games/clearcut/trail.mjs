import { routeAllows } from './opening-route.mjs';
import { BLOCK, HOME_ID, cityRoadWidth, parkSurface } from './map.mjs';
import { groundFits, boxHit } from './habitat.mjs';
import { vacantAt } from './fleet.mjs';
import { terrainHeight, onCountryRoute } from './island.mjs';
import { poster, serviceGoal } from './custody.mjs';
import { computerSite } from './desk.mjs';
import { airwalk } from './outer-islands.mjs';

const gap=(a,b)=>Math.hypot(b.x-a.x,b.z-a.z);
const point=p=>({x:p.x,z:p.z});
const valid=p=>Number.isFinite(p?.x)&&Number.isFinite(p?.z);
const caches=new WeakMap();
const offsets=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]];

// The street mesh paints zebras at 30 ± 21.8 m. A 2 m outdoor grid lands
// on their centre lines. Streets cost more than pavements except at zebras.
function costAt(x,z) {
  if(x===airwalk.x&&Math.abs(z-airwalk.z)<=6)return 1.1;
  const terrain=parkSurface(x,z);
  if(terrain)return terrain==='grass'?2.15:.91;
  // Give the 2 m search grid a reason to turn with a narrow dirt path
  // instead of hugging the exposed shoulder when the trail bends.
  if((x>480||x< -270||z>480||z< -420)&&onCountryRoute(x,z,1.45,true))return 1.96;
  const i=Math.round(x/BLOCK),j=Math.round(z/BLOCK);
  const dx=Math.abs(x-i*BLOCK),dz=Math.abs(z-j*BLOCK);
  if(dx>10 && dz>10) return 1.16;
  const u=cityRoadWidth(i,Math.floor(z/BLOCK),false)/2;
  const v=cityRoadWidth(Math.floor(x/BLOCK),j,true)/2;
  if(dx<u) return dz===8 ? 1.1 : 6;
  if(dz<v) return dx===8 ? 1.1 : 6;
  return u && dx<=u+4 || v && dz<=v+4 ? 1 : 1.14;
}

// Keep the standard collision checks, with a short list of vehicles per
// 32 m cell. The 10 m margin covers vacantAt's 7 m plus at most 2.51 m
// for the expanded midpoint test. Discard the list after each search.
function nearFleet(s,x,z,sectors) {
  const i=Math.floor(x/32),j=Math.floor(z/32),key=i*1024+j;
  let local=sectors.get(key);
  if(!local) {
    const fleet=s.fleet.filter(v=>v&&Math.abs(v.x-i*32-16)<=26&&Math.abs(v.z-j*32-16)<=26);
    local={fleet,parked:s.parked,police:s.police,extraVehicles:s.extraVehicles};
    sectors.set(key,local);
  }
  return local;
}

function clearAt(s,room,x,z,r=.5,scan=null) {
  if(!room) return routeAllows(s,x,z) && groundFits(s,x,z,r,0,false,null,scan?.blocks) &&
    (!s.fleet || vacantAt(scan?nearFleet(s,x,z,scan.sectors):s,x,z,r));
  return Math.abs(x)<room.w/2-r && Math.abs(z)<room.d/2-r &&
    !room.fixtures.some(b=>boxHit(x,z,r,b));
}

// Slightly wider clearance between samples protects the corners of narrow
// obstacles. Check the endpoints too when joining an off-grid doorway.
function clearLine(s,room,a,b,scan=null) {
  const length=gap(a,b);
  // One expanded circle covers the whole segment on an open pavement.
  // Fall back to narrow samples close to a building or a fixture.
  if(length<4 && clearAt(s,room,(a.x+b.x)/2,(a.z+b.z)/2,.51+length/2,scan))return true;
  const steps=Math.ceil(length/.37);
  for(let k=1;k<=steps;k++) {
    const t=k/steps;
    if(!clearAt(s,room,a.x+(b.x-a.x)*t,a.z+(b.z-a.z)*t,.51,scan))return false;
  }
  return true;
}

function push(heap,node) {
  let i=heap.length;
  while(i>0) {
    const parent=(i-1)>>1;
    if(heap[parent].score<=node.score) break;
    heap[i]=heap[parent]; i=parent;
  }
  heap[i]=node;
}
function pop(heap) {
  const first=heap[0],last=heap.pop();
  if(heap.length) {
    let i=0;
    while(i*2+1<heap.length) {
      let child=i*2+1;
      if(child+1<heap.length && heap[child+1].score<heap[child].score) child++;
      if(heap[child].score>=last.score) break;
      heap[i]=heap[child]; i=child;
    }
    heap[i]=last;
  }
  return first;
}

// Bounded weighted A*. A remote or unreachable pin can produce a partial path.
// Return only the verified portion instead of drawing through a wall or bay.
function search(s,goal,room) {
  // The marina basin opens onto the west coast. Going via its landward
  // end avoids spending the entire search budget on the wrong quayside.
  if(!room && s.x> -440 && goal.x> -440 && ((s.z<=391&&goal.z>=408&&goal.x<-205) ||
               (goal.z<=391&&s.z>=408&&s.x<-205))){
    const crossing={x:-202,z:400};
    if(clearAt(s,null,crossing.x,crossing.z,.56)){
      const first=searchGrid(s,crossing,null);
      if(!first.partial&&gap(first.points.at(-1),crossing)<.1){
        const last=searchGrid({...s,...crossing},goal,null);
        return {points:first.points.concat(last.points.slice(1)),partial:last.partial};
      }
    }
  }
  return searchGrid(s,goal,room);
}
function searchGrid(s,goal,room,limit=room?900:1050) {
  const step=room ? .45:2;
  const origin=point(s);
  const scan=!room&&limit>70?{blocks:new Map(),sectors:new Map()}:null;
  const reachable=clearAt(s,room,goal.x,goal.z,.51,scan);
  const nodes=new Map(),queue=[];
  let best=null,remaining=limit,finish=false;
  const dx=Math.round(s.x/step),dz=Math.round(s.z/step);
  function visit(i,j,parent) {
    const key=i*8192+j;
    const old=nodes.get(key);
    if(old===null || old?.closed)return;
    const x=i*step,z=j*step;
    if(!old && !clearAt(s,room,x,z,.52,scan)){nodes.set(key,null);return;}
    const prev=parent||origin;
    const cost=(parent?.cost||0)+Math.hypot(x-prev.x,z-prev.z)*(room?1:costAt(x,z));
    if(old && cost>=old.cost)return;
    const candidate={x,z,i,j};
    if(!clearLine(s,room,prev,candidate,scan))return;
    const distance=gap(candidate,goal);
    // Keep the search directed over parks without increasing the tablet budget.
    const record={...candidate,key,cost,parent,distance,score:cost+distance*(room?1.12:1.72)};
    nodes.set(key,record);
    push(queue,record);
  }
  for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)visit(dx+i,dz+j,null);
  // If a player is on the kerb near a zebra, seed its two near-side
  // entrances as well as the nine neighbours. Otherwise the high cost of
  // short road tiles can send the player backwards around a clear corner.
  if(!room) {
    const i=Math.round(s.x/BLOCK),j=Math.round(s.z/BLOCK);
    const u=s.x-i*BLOCK,v=s.z-j*BLOCK,ax=Math.abs(u),az=Math.abs(v);
    if(ax>=4 && ax<=14 && az>=4 && az<=14){
      const street=cityRoadWidth(i,Math.floor(s.z/BLOCK),false);
      const avenue=cityRoadWidth(Math.floor(s.x/BLOCK),j,true);
      const sx=Math.sign(u),sz=Math.sign(v);
      if(street && ax>=street*.5-.75 && (!avenue||az>=avenue*.5-.75))
        visit(i*BLOCK/step+sx*Math.floor(street/(step*2)),j*BLOCK/step+sz*4,null);
      if(avenue && az>=avenue*.5-.75 && (!street||ax>=street*.5-.75))
        visit(i*BLOCK/step+sx*4,j*BLOCK/step+sz*Math.floor(avenue/(step*2)),null);
    }
  }
  while(queue.length && remaining>0) {
    const n=pop(queue);
    if(nodes.get(n.key)!==n)continue;
    n.closed=true;
    remaining--;
    if(!best || n.distance<best.distance)best=n;
    if(reachable && n.distance<step*1.7 && clearLine(s,room,n,goal,scan)) {best=n;finish=true;break;}
    if(n.distance<(room ? .85 : reachable ? 1.35 : 2.2))break;
    for(const [i,j] of offsets)visit(n.i+i,n.j+j,n);
  }
  const result=[];
  if(finish && best.distance>.02) result.push(point(goal));
  for(let n=best;n;n=n.parent)result.push(point(n));
  result.push(origin);
  result.reverse();
  return {points:result,partial:!finish && gap(best||origin,goal)>(room?1.65:2.3)};
}

function describe(points,goal,partial,room) {
  let distance=0,next=null;
  for(let k=1;k<points.length;k++){
    distance+=gap(points[k-1],points[k]);
    if(!next && distance>(room ? .78:2.3))next=points[k];
  }
  distance+=gap(points.at(-1),goal);
  return {points,next:next||points.at(-1),distance,partial};
}

// Keep two missions plus a map preview. Trimming the leading few nodes lets
// the full map, minimap, HUD and 3D path use the same decisions while walking.
export function walkingRoute(s,goal,room=null) {
  if(!valid(s)||!valid(goal)||s.inCar||s.swimming||s.ferry||s.onRoof||s.onTrain||s.climb||s.interior&&!room)return null;
  const distance=gap(s,goal);
  if(distance<.16)return null;
  const key=room?.version||'street';
  let cache=caches.get(s);
  if(!cache)caches.set(s,cache=[]);
  let plan=cache.find(p=>p.key===key&&p.room===room&&p.x===goal.x&&p.z===goal.z);
  if(plan && plan.fromX===s.x && plan.fromZ===s.z && (s.time||0)<plan.checked+1)return plan.nav;
  const step=room ? .45:2;
  let index=0;
  if(plan) {
    const pts=plan.points;
    let closest=Infinity;
    for(let k=0;k<Math.min(10,pts.length);k++){
      const d=gap(s,pts[k]);
      if(d<=closest){closest=d;index=k;}
    }
    let connected=closest<=step*1.25 && clearLine(s,room,s,pts[index]);
    // A player brushing a wall fits at .47 m, even when the old start is
    // inside the pathfinder's .51 m guard band. Walk away from the wall
    // towards a verified grid node, not back to that off-grid position.
    if(!connected && !room && closest<=step*1.25 && pts[index+1] &&
      gap(s,pts[index+1])<step*1.55 && clearLine(s,room,s,pts[index+1])) {
      pts[index]=point(s);
      connected=true;
    }
    // For a small detour, rejoin the same pavement a few corners ahead.
    // Keep the crossing costs and require an exact connection. After half
    // a block, choose the best path again from scratch.
    if(!connected && !room && distance>70 && closest<5 &&
      pts.length>index+24 && gap(s,plan.origin)<35) {
      const join=index+9;
      const patch=searchGrid(s,pts[join],null,70);
      if(!patch.partial && gap(patch.points.at(-1),pts[join])<.1) {
        pts.splice(0,join+1,...patch.points);
        connected=true;
        index=0;
      }
    }
    if(!connected || plan.partial && index>0 && pts.length-index<12)plan=null;
    else if((s.time||0)>=plan.checked+1) {
      plan.checked=s.time||0;
      for(let k=index+1;k<Math.min(pts.length,index+6);k++)
        if(!clearLine(s,room,pts[k-1],pts[k])){plan=null;break;}
    }
  }
  if(!plan) {
    const path=distance<(room?6:7) && clearLine(s,room,s,goal) ?
      {points:[point(s),point(goal)],partial:false} : search(s,goal,room);
    plan={...path,...point(goal),origin:point(s),room,key,checked:s.time||0};
    cache.unshift(plan);
    if(cache.length>3)cache.pop();
    index=0;
  }
  const pts=plan.points;
  if(index>0)pts.splice(0,index);
  let skip=gap(s,pts[0])<.1?1:0;
  if(pts.length>1 && gap(s,pts[1])<step*1.55 && clearLine(s,room,s,pts[1]))skip=1;
  plan.fromX=s.x;plan.fromZ=s.z;
  plan.nav=describe([point(s),...pts.slice(skip)],goal,plan.partial,room);
  return plan.nav;
}

export function roomDestination(s,room,goal,film) {
  if(s.unit==='tunnel'||s.unit==='metro')return null;
  if(s.jail) {
    const j=s.jail;
    if(j.transition)return null;
    if(j.key)return {x:0,z:-5.5};
    const task=serviceGoal(j);
    if(task)return {x:task.x,z:task.z};
    if(j.spoon)return poster;
    if(j.spoonHint)return {x:5.15,z:-5.48};
    if(j.file || j.scores===6)return {x:0,z:5.55};
    if(j.marked && !(j.refillAt>j.elapsed))return {x:6.62,z:-1.15};
    return {x:-2.38,z:-.48};
  }
  // The cash piles sit on solid desks. The pickup prompt belongs above
  // the money, while the walking route belongs on open floor in the aisle.
  if(room?.kind==='vault'&&film&&s.film?.scene==='vault'&&film.z>-4){
    if(film.markerOnly)return null;
    return {...film,x:0,z:Math.min(film.z,3.09)};
  }
  if(film)return film.radius>=20?null:film;
  if((goal?.nord||goal?.branch)&&goal.inside)return goal;
  if(goal?.supply&&s.unit==='night')return {x:0,z:1.65};
  if(goal?.computer&&computerSite(room))return computerSite(room);
  if(goal?.locker && s.apartments?.includes(s.interior) && (!s.unit || s.unit==='suite:1:1')){
    const closet=room.fixtures.find(f=>f.kind==='wardrobe');
    if(closet)return closet;
  }
  if((s.film?.scene==='home'||goal?.computer||goal?.teamHome||goal?.locker) && s.interior===HOME_ID) {
    if(s.unit==='lobby')return {x:-3.4,z:.35};
    if(s.unit==='stairs:1')return {x:-5.7,z:-4.3};
  }
  if(goal?.locker)return room.exit;
  if(!goal)return null;
  if(goal.id?.startsWith('career:') && !goal.label?.startsWith('Reingehen'))return goal;
  if(room.kind==='pizzeria' && goal.id==='pizzeria')return room.food;
  if(goal.id===s.interior) return null;
  return room.exit;
}

// Use a silhouette that reads from an eye-level camera and through the pixel
// filter. Both layers follow the ground and the pattern is anchored to the route.
export function paintTrail(g,nav,indoors,car,compact=false) {
  const points=nav?.points;
  if(!points || points.length<2)return;
  const stride=indoors ? 1.14:car?5.15:2.65;
  const width=indoors ? (compact ? .16 : .29):car ? .86:.47;
  const length=indoors ? (compact ? .22 : .37):car?1.52:.81;
  const reach=indoors?30:car?110:65;
  const minimum=indoors ? .44:car?2.9:.89;
  const anchor=Math.max(0,nav.distance-length);
  const height=(x,z)=>indoors ? .047:nav.channel ? -.76:terrainHeight(x,z)+.157;
  let offset=anchor%stride;
  while(offset<minimum)offset+=stride;
  let travelled=0;
  for(let i=1;i<points.length && travelled<reach;i++){
    const a=points[i-1],b=points[i],segment=gap(a,b);
    if(segment<.001)continue;
    const u=(b.x-a.x)/segment,v=(b.z-a.z)/segment;
    while(offset<=travelled+segment && offset<reach) {
      const x=a.x+(offset-travelled)*u,z=a.z+(offset-travelled)*v;
      const emphasis=Math.round((anchor-offset)/stride)%3===0;
      const size=emphasis?1:.79;
      // At room grid corners, keep the head within the clearance used by
      // the pathfinder. The selected point and heading stay on the route.
      const half=indoors?Math.min(length,.28+segment*.16):length;
      for(const outline of [true,false]) {
        const w=width*size*(outline?1:.77),d=half*size*(outline?1:.79);
        const sample=(forward,side)=>{
          const px=x+forward*u-side*v,pz=z+forward*v+side*u;
          return [px,height(px,pz)+(outline?0:.012),pz];
        };
        const base=outline?0x202735:emphasis?0xffb12b:0xf7a72a;
        const head=outline?base:emphasis?0xfff1ad:0xffd25f;
        const shoulder=-d*.16;
        g.quad(sample(-d,-w*.43),sample(shoulder,-w*.43),
          sample(shoulder,w*.43),sample(-d,w*.43),base);
        const tip=sample(d,0);
        g.quad(sample(shoulder,-w),tip,tip,sample(shoulder,w),head);
      }
      offset+=stride;
    }
    travelled+=segment;
  }
}

export function createGroundTrail(pc,app,parent,material,Geometry,navigationRoute) {
  let entity,previous='',x=Infinity,z=Infinity,at=-Infinity;
  return (s,room,goal,film)=>{
    const target=room?roomDestination(s,room,goal,film):goal;
    if(!valid(target) || s.film?.talking || s.film?.keypad || s.arrest || s.defeat ||
        s.onTrain || s.climb || s.onRoof || s.swimming || s.scoped || s.seat) {
      if(entity)entity.enabled=false;
      previous='';
      return;
    }
    const car=!!s.inCar;
    const key=[room?.id,room?.version,car?s.rideType:'walk',target.x,target.z].join('/');
    if(previous===key && s.time>=at && s.time-at<1 &&
        Math.hypot(s.x-x,s.z-z)<(room ? .3:car?2.1:.65))return;
    previous=key;x=s.x;z=s.z;at=s.time;
    const nav=room?walkingRoute(s,target,room):navigationRoute(s,target,true);
    const g=new Geometry();
    if(nav)paintTrail(g,nav,!!room,car,room?.kind==='cell');
    if(!g.positions.length) {
      if(entity)entity.enabled=false;
      return;
    }
    if(!entity) {
      entity=g.render(pc,app,parent,'Weg zum Ziel',material);
      return;
    }
    const mesh=entity.render.meshInstances[0].mesh;
    mesh.setPositions(g.positions);
    mesh.setColors32(g.colors);
    mesh.setIndices(g.indices);
    mesh.update();
    entity.enabled=true;
  };
}
