// Komet is a powered rescue harness. Its winch first clears the skyline,
// then swings over the chosen landing. Release keeps momentum for gliding.
import { BLOCK, buildingsFor, buildingFor, isWater } from './map.mjs';
import { terrainHeight } from './island.mjs';
import { groundFits, rooftopFits, worldHeight } from './habitat.mjs';
import { vacantAt } from './fleet.mjs';
import { currentVoyage, usesHarness, voyageStage } from './voyage.mjs';
import { isAcross, separation } from './licht-routes.mjs';
import { flightGoal, raceStep } from './skyway.mjs';

const clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
const ease=x=>x*x*(3-2*x);
const notify=(s,text)=>s.events.push({type:'notification',text});
const safe=(s,x,z,traffic)=>groundFits(s,x,z,.47,0,true)&&vacantAt(s,x,z,.47,traffic);
const pad=b=>({x:b.x,z:b.z+b.d/2-1.3,y:b.h+.28,roof:b.id,name:b.name});
const height=p=>terrainHeight(p.x,p.z)+(isWater(p.x,p.z)?.02:.13);
const inBounds=(p,b,r=.48)=>Math.abs(p.x-b.x)<b.w/2+r && Math.abs(p.z-b.z)<b.d/2+r;
const top=b=>b.h+(b.crownHeight||2.25);
const airborne=s=>!s.inCar&&!s.interior&&!s.defeat&&!s.arrest&&!s.detained&&!s.jail&&!s.seat&&!s.climb&&!s.busRide&&
  !s.onTrain&&!s.construction?.operating&&!s.skateSession&&!s.ferry&&!s.crossing&&!s.aiming&&!s.plunge&&s.knockedAt==null&&
  !(s.wheelUntil>s.time)&&!s.vehicleClaim&&!s.film?.talking&&!s.police?.interview;
export const canLaunch=s=>s.voyage?.foundCase && s.voyage.wear && !s.parkRound && !s.downhill && !s.swing?.course && airborne(s);
function buildings(x,z,span){
  const result=[];
  for(let i=Math.floor((x-span)/BLOCK);i<=Math.floor((x+span)/BLOCK);i++)
    for(let j=Math.floor((z-span)/BLOCK);j<=Math.floor((z+span)/BLOCK);j++)
      result.push(...buildingsFor(i,j));
  return result;
}
function pickRoof(s,heading,goal,relay){
  let best=null,score=Infinity;
  const range=relay?separation(s,goal):0;
  const sin=Math.sin(heading),cos=Math.cos(heading);
  for(const b of buildings(s.x,s.z,132)){
    if(b.id===s.onRoof||b.roof==='gable'||b.baseY)continue;
    const p=pad(b),x=p.x-s.x,z=p.z-s.z,d=Math.hypot(x,z);
    if(d>128||d<2)continue;
    const forward=(sin*x+cos*z)/d, wanted=b.id===goal?.roof;
    const remaining=relay?separation(p,goal):Infinity;
    const closer=remaining<range-8;
    if(!wanted&&!closer&&(relay||forward<.24))continue;
    const priority=wanted?-1e5:closer?remaining-range+Math.abs(p.y-worldHeight(s))*.045-32:d*(1.8-forward)+63*(1-forward);
    if(priority>=score||!rooftopFits(b,p.x,p.z))continue;
    best=p;
    score=priority;
  }
  return best;
}
function nearLanding(s,heading,goal,traffic){
  if(goal&&!goal.roof&&Math.hypot(goal.x-s.x,goal.z-s.z)<123){
    for(const offset of [0,1.75,-1.75,3,-3]) {
      const p={x:goal.x+offset,z:goal.z+(goal.id==='licht-noa'?1.7:0)};
      if(!isWater(p.x,p.z)&&safe(s,p.x,p.z,traffic))return {...p,y:height(p),name:goal.name};
    }
  }
  for(const d of [32,24,18,42,54,13,8])for(const a of [0,.28,-.28,.71,-.71,1.4,-1.4,Math.PI]){
    const x=s.x+Math.sin(heading+a)*d,z=s.z+Math.cos(heading+a)*d;
    if(!isWater(x,z)&&safe(s,x,z,traffic))return {x,z,y:height({x,z}),name:'Landung'};
  }
  return null;
}
export function tetherTarget(s,heading=s.heading,descend=false,traffic=[]){
  if(!canLaunch(s))return null;
  const goal=flightGoal(s)||voyageStage(s);
  if(descend||goal&&!goal.roof&&s.onRoof&&Math.hypot(goal.x-s.x,goal.z-s.z)<=123)
    return nearLanding(s,heading,goal,traffic);
  // A tap favours an intermediate roof, or a clear street on the way if
  // the harbour has no roofs. The held cable remains entirely aim-driven.
  const relay=goal&&!goal.ride&&usesHarness(currentVoyage(s))&&isAcross(s)===isAcross(goal)
    &&separation(s,goal)>(goal.roof?128:123);
  return pickRoof(s,heading,goal,relay) ||
    nearLanding(s,relay?Math.atan2(goal.x-s.x,goal.z-s.z):heading,goal,traffic);
}

// Find how high the winch needs to reel before crossing a facade, including
// roofs in between the player and a marker. This is done only at launch.
function climbPlan(from,to){
  const dx=to.x-from.x,dz=to.z-from.z;
  const span=Math.hypot(dx,dz);
  let apex=Math.max(from.y,to.y)+Math.max(8,span*.21);
  let clearStart=.32,clearEnd=.68;
  for(const b of buildings((to.x+from.x)/2,(to.z+from.z)/2,span/2+23)) {
    const left=(b.x-b.w/2-.9-from.x)/(dx||1e-8),right=(b.x+b.w/2+.9-from.x)/(dx||1e-8);
    const front=(b.z-b.d/2-.9-from.z)/(dz||1e-8),back=(b.z+b.d/2+.9-from.z)/(dz||1e-8);
    const entry=Math.max(0,Math.min(left,right),Math.min(front,back));
    const exit=Math.min(1,Math.max(left,right),Math.max(front,back));
    if(entry>exit)continue;
    apex=Math.max(apex,top(b)+3.5);
    if(top(b)>from.y-.2)clearStart=Math.min(clearStart,entry);
    if(top(b)>to.y-.2)clearEnd=Math.max(clearEnd,exit);
  }
  // The pass and rooftop crowns can be higher than either endpoint.
  for(let i=1;i<32;i++){
    const q=i/32,ground=terrainHeight(from.x+q*dx,from.z+q*dz);
    if(ground>from.y+.5)clearStart=Math.min(clearStart,q*.8);
    if(ground>to.y+.5)clearEnd=Math.max(clearEnd,1-(1-q)*.8);
    apex=Math.max(apex,ground+7);
  }
  const up=apex-from.y,down=apex-to.y;
  const rise=Math.max(.58,up/35,clearStart*span/20),fall=Math.max(.56,down/33,(1-clearEnd)*span/20);
  const cruise=Math.max(.65,(clearEnd-clearStart)*span/(span>75?27:21));
  return {apex,rise,cruise,fall,clearStart,clearEnd};
}
// Hermite interpolation with matched positive slopes prevents a momentary
// stop between the climb, the forward swing and the landing flare.
function sweep(f,t){
  const {rise,cruise,fall,clearStart:a,clearEnd:b}=f;
  const m=(b-a)/cruise,u=Math.min(a/rise,m),v=Math.min((1-b)/fall,m);
  const arc=(p,q,A,B,r,dt)=>p+(q-p)*ease(r)+dt*r*(1-r)*(A*(1-r)-B*r);
  return t<rise?arc(0,a,0,u,t/rise,rise):t<rise+cruise?
    arc(a,b,u,v,(t-rise)/cruise,cruise):arc(b,1,v,0,(t-rise-cruise)/fall,fall);
}
export function launch(s,heading=s.heading,descend=false,traffic=[]){
  if(!canLaunch(s))return false;
  if(s.swing&&!s.swing.free&&!descend)return release(s);
  const to=tetherTarget(s,heading,descend,traffic);
  if(!to){notify(s,'Kein freies Ziel · wende dich zu einem anderen Dach');return false;}
  const from={x:s.x,z:s.z,y:worldHeight(s)+(s.jumpY||0),roof:s.onRoof};
  const plan=climbPlan(from,to);
  const lastSafe=s.swing?.lastSafe || (s.jumpGround?{x:s.jumpGround.x,z:s.jumpGround.z,roof:s.onRoof}:from);
  const bearing=Math.atan2(to.x-s.x,to.z-s.z);
  const swing={from,to,lastSafe,at:s.time,y:from.y,bearing,...plan,progress:0,vx:0,vy:0,vz:0,
    anchor:to.roof?{x:to.x,z:to.z-1.2,y:to.y+1.15}:null,phase:'reel',free:false};
  Object.assign(s,{swing,heading:bearing,swimming:false,onRoof:null,jumpAge:0,jumpY:0,jumpGround:null,
    speed:0,gesture:null,talkTarget:null,saveDue:true});
  notify(s,(to.roof?'Magnetseil · ':'Gleitflug · ')+to.name);
  return true;
}
// A held grapple is independent of assisted roof-to-roof travel. A capped,
// retracting cable pulls only when taut. Letting go keeps tangential velocity.
function grabPoint(s,h,y){
  const sn=Math.sin(h),cs=Math.cos(h);
  let best,lowest=Infinity;
  for(const b of buildings(s.x,s.z,92)){
    if(b.id===s.onRoof||b.h-y<8||b.baseY)continue;
    const dx=b.x-s.x,dz=b.z-s.z,forward=dx*sn+dz*cs;
    if(forward<6)continue;
    const d=Math.hypot(dx,dz);
    if(d>98||d<1)continue;
    // Intersect the sightline with the first facade, or a corner on
    // the direction-of-travel side for an anchor alongside a street.
    const t=1-Math.min((b.w/2+.22)/Math.max(.01,Math.abs(dx)),(b.d/2+.22)/Math.max(.01,Math.abs(dz)));
    if(t<=0)continue;
    const x=b.x-s.x,z=b.z-s.z;
    const a={x:b.x+clamp(-x*(1-t)+sn*(b.w*.34),-b.w/2,b.w/2),
      z:b.z+clamp(-z*(1-t)+cs*(b.d*.34),-b.d/2,b.d/2),
      y:Math.min(b.h-.27,y+22+d*.29),name:b.name};
    if(Math.abs(dx)/b.w>Math.abs(dz)/b.d)a.x=b.x-Math.sign(dx)*(b.w/2+.12);
    else a.z=b.z-Math.sign(dz)*(b.d/2+.12);
    const reach=Math.hypot(a.x-s.x,a.z-s.z);
    if(reach<4||reach>80||a.y<y+7)continue;
    const score=Math.abs(reach-32)*.63+(1-forward/d)*45+Math.max(0,23-(a.y-y))*.87;
    if(score>=lowest)continue;
    let clear=true;
    const steps=Math.ceil(reach/2);
    for(let i=1;i<steps&&clear;i++){
      const f=i/steps;
      const p={x:s.x+(a.x-s.x)*f,z:s.z+(a.z-s.z)*f};
      const level=y+1.6+(a.y-y-1.6)*f;
      if(buildingsFor(Math.floor(p.x/BLOCK),Math.floor(p.z/BLOCK)).some(o=>o!==b&&o.id!==s.onRoof&&inBounds(p,o)&&o.h>level))clear=false;
    }
    if(clear){best=a;lowest=score;}
  }
  return best;
}
export function hookLine(s,h=s.heading){
  if(!canLaunch(s))return false;
  const prev=s.swing,y=worldHeight(s)+(s.jumpY||0);
  const anchor=grabPoint(s,h,y);
  if(!anchor){
    notify(s,'Kein Hochpunkt in Sicht · schau zur nächsten Fassade');
    return false;
  }
  const lastSafe=prev?.lastSafe??{x:s.jumpGround?.x??s.x,z:s.jumpGround?.z??s.z,roof:s.onRoof,y};
  const length=Math.hypot(anchor.x-s.x,anchor.y-y-1.54,anchor.z-s.z);
  const vx=clamp((prev?.vx||0)*.65+Math.sin(h)*12,-30,30);
  const vz=clamp((prev?.vz||0)*.65+Math.cos(h)*12,-30,30);
  const vy=clamp((prev?.vy||0)*.4+14.8,7,18);
  Object.assign(s,{heading:h,swimming:false,onRoof:null,jumpAge:0,jumpY:0,jumpGround:null,speed:0,gesture:null,
    talkTarget:null,swing:{anchor,lastSafe,at:s.time,phase:'reel',y,vx,vy,vz,free:false,winch:true,
      length,minimum:Math.max(4.8,Math.min(22,length*.42)),to:anchor,progress:0}});
  return true;
}
function tension(s,f,dt,turn,stride,strafe,traffic){
  const a=f.anchor;
  s.heading-=turn*dt*2.6;
  const sn=Math.sin(s.heading),cs=Math.cos(s.heading),age=s.time-f.at;
  f.progress=clamp(age/3.6,0,1);
  f.vx+=(sn*(4+stride*10)-cs*strafe*8-f.vx*.13)*dt;
  f.vz+=(cs*(4+stride*10)+sn*strafe*8-f.vz*.13)*dt;
  f.vy-=18.4*dt;
  const nextLength=Math.max(f.minimum,f.length-22.3*dt);
  const speed=(f.length-nextLength)/dt;
  f.length=nextLength;
  const p={x:s.x+f.vx*dt,y:f.y+f.vy*dt,z:s.z+f.vz*dt};
  const x=p.x-a.x,y=p.y+1.54-a.y,z=p.z-a.z,d=Math.hypot(x,y,z);
  if(d>f.length){
    const excess=1-f.length/d;
    p.x-=x*excess;p.y-=y*excess;p.z-=z*excess;
    const pull=Math.max(0,(x*f.vx+y*f.vy+z*f.vz)/d+speed)/d;
    f.vx-=x*pull;f.vy-=y*pull;f.vz-=z*pull;
  }
  const surface=height(p);
  if(p.y<surface&&age>.2){settle(s,p,traffic);return;}
  if(p.y<surface||!groundFits(s,p.x,p.z,.47,p.y-surface+.18,true)){
    if(age<.3){f.y+=Math.max(0,f.vy)*dt;return;}
    // Rebound off a wall and open the wing. Never cross the facade.
    f.vx*=-.16;f.vz*=-.16;
    release(s);
    return;
  }
  s.x=p.x;s.z=p.z;f.y=p.y;
  if(age>3.6||age>.5&&(a.x-s.x)*sn+(a.z-s.z)*cs< -2)release(s);
}

export function release(s){
  const f=s.swing;
  if(!f||f.free)return false;
  f.free=true;
  f.winch=false;
  f.anchor=null;
  f.phase='glide';
  f.at=s.time;
  f.vy=clamp(f.vy,-10,6);
  if(Math.hypot(f.vx,f.vz)<4){f.vx=8*Math.sin(s.heading);f.vz=8*Math.cos(s.heading);}
  notify(s,'Segeln · steuern oder erneut einhaken');
  return true;
}
export function swingAction(s){
  if(s.swing?.course)return {id:'slalom:reset',label:'Zurück zum Start',detail:s.swing.hits+' Treffer · '+Math.ceil(s.time-s.swing.at)+' s'};
  return s.swing?.free ? {id:'tether:land',label:'Sanft landen',detail:'Komet · Gleitflug'} :
    {id:'tether:release',label:'Seil lösen',detail:s.swing?.to.name};
}
function settle(s,p,traffic){
  s.voyage.flights++;
  let roof=p.roof||null;
  if(!roof&&!safe(s,p.x,p.z,traffic)){
    let empty;
    for(const d of [1.4,2.6,4.2,6.8,12]){
      for(let i=0;i<16;i++){
        const x=p.x+Math.sin(i*Math.PI/8)*d,z=p.z+Math.cos(i*Math.PI/8)*d;
        if(safe(s,x,z,traffic)){empty={x,z};break;}
      }
      if(empty)break;
    }
    p=empty||s.swing.lastSafe;
    roof=p.roof||null;
  }
  Object.assign(s,{x:p.x,z:p.z,onRoof:roof,swing:null,speed:0,lastTrafficHit:s.time,
    landedAt:s.time,swimming:!roof&&isWater(p.x,p.z),saveDue:true});
  if(roof)notify(s,'Auf dem Dach · '+Math.round(p.y)+' m');
}

function flyFree(s,f,dt,turn,stride,strafe,brake,traffic){
  s.heading-=turn*dt*2.2;
  const speed=brake?0:stride<0?2:12+stride*9;
  const sn=Math.sin(s.heading),cs=Math.cos(s.heading),drag=1-Math.exp(-(brake||turn||strafe?3.35:1.6)*dt);
  f.vx+=(sn*speed-cs*strafe*8-f.vx)*drag;
  f.vz+=(cs*speed+sn*strafe*8-f.vz)*drag;
  f.vy=Math.max(brake?-22:-6.3,f.vy-dt*14);
  const p={x:s.x+f.vx*dt,z:s.z+f.vz*dt,y:f.y+f.vy*dt};
  const land=height(p);
  const candidates=buildings(p.x,p.z,23);
  for(const b of candidates){
    if(!inBounds(p,b)||p.y>top(b)+.35)continue;
    if(rooftopFits(b,p.x,p.z)&&p.y<=b.h+.28&&f.y>b.h-.6){
      settle(s,{...p,roof:b.id,y:b.h+.28},traffic);
      return;
    }
    if(p.y<b.h+.3||inBounds(p,{x:b.x+1.1,z:b.z+1.4,w:b.w*.45,d:b.d*.37})&&p.y<top(b)+.12){
      if(f.y>=b.h-.4&&rooftopFits(b,s.x,s.z)){
        settle(s,{x:s.x,z:s.z,y:b.h+.28,roof:b.id},traffic);
        return;
      }
      if(f.y>=b.h-.4){
        // Caught the parapet. The retracting line brings the pilot onto
        // the nearest accessible roof instead of passing through concrete.
        const target=pad(b);
        if(rooftopFits(b,target.x,target.z)){
          settle(s,target,traffic);
          return;
        }
      }
      p.x=s.x;p.z=s.z;f.vx=f.vz=0;
      break;
    }
  }
  if(p.y<=land||s.time-f.at>95){settle(s,p,traffic);return;}
  if(groundFits(s,p.x,p.z,.43,p.y-land,true)){
    s.x=p.x;s.z=p.z;
  }
  f.y=p.y;
}
export function stepTether(s,dt,controls,traffic=[]){
  const f=s.swing;
  if(!f)return;
  if(f.course){raceStep(s,dt,controls);return;}
  if(f.winch&&!controls.cable)release(s);
  if(f.winch){
    const substeps=Math.ceil(dt*96);
    for(let i=0;i<substeps&&s.swing?.winch;i++)tension(s,f,dt/substeps,controls.turn,controls.stride,controls.strafe,traffic);
  }else if(f.free){
    const n=Math.ceil(dt*60);
    for(let i=0;i<n&&s.swing;i++)flyFree(s,f,dt/n,controls.turn,controls.stride,controls.strafe,controls.brake,traffic);
  }else{
    const t=s.time-f.at,{rise,cruise,fall,from,to,apex}=f;
    const total=rise+cruise+fall;
    if(t>=total){settle(s,to,traffic);return;}
    f.progress=t/total;
    // Short powered ascent, a suspended arc over the city, then a flare
    // above the actual collision-safe pad. Preserve release velocities.
    const u=clamp((t-rise)/cruise,0,1), c=sweep(f,t);
    const y=t<rise?from.y+(apex-from.y)*ease(t/rise):
      t<rise+cruise?apex+Math.sin(u*Math.PI)**2*Math.min(5,cruise*1.55):
      apex+(to.y-apex)*ease((t-rise-cruise)/fall);
    const x=from.x+(to.x-from.x)*c,z=from.z+(to.z-from.z)*c;
    f.vx=(x-s.x)/dt;f.vz=(z-s.z)/dt;f.vy=(y-f.y)/dt;
    f.phase=t<rise?'reel':t<rise+cruise?'sail':'land';
    if(f.phase==='land'||u>.56)f.anchor=null;
    s.heading=f.bearing;
    s.x=x;s.z=z;f.y=y;
  }
  s.voyage.bestHeight=Math.max(s.voyage.bestHeight,Math.round(f.y));
}
