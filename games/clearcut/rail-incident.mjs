import {trainAt,trainPeriod,terrainHeight} from './island.mjs';
import {changeTrust} from './social-credit.mjs';

// Use the same rigid carriages as the island renderer. An incident
// slows their shared clock, so the map and arrivals never show a second train.
export const trainCars=[0,-9.1,-18.2,-27.3,-36.4];
const brakeTime=2.25,standstill=23,restart=2.2,total=brakeTime+standstill+restart;
const clamp=(v,hi)=>Math.max(0,Math.min(hi,v));
const notify=(s,text)=>s.events.push({type:'notification',text});
const near=(s,p,r)=>Math.abs(s.x-p.x)<r&&Math.abs(s.z-p.z)<r;
export function railDelay(s){
  const r=s.railIncident;
  return r?.damage===100?Math.max(0,total-r.elapsed):0;
}
export function railMotion(s){
  const r=s.railIncident;
  if(!r||r.damage<100)return 1;
  return Math.max(0,1-r.elapsed/brakeTime,1-(total-r.elapsed)/restart);
}
export function loadRailIncident(data){
  if(!Number.isFinite(data?.damage)||!Number.isFinite(data?.elapsed)||data.damage<=0)return null;
  const damage=clamp(data.damage,100);
  const elapsed=clamp(data.elapsed,damage>=100?total:18);
  if(elapsed===(damage>=100?total:18))return null;
  return {damage,elapsed,coach:trainCars[data.coach]!=null&&Number.isInteger(data.coach)?data.coach:0,
    side:data.side===-1?-1:1};
}
// Include the inner-city return viaduct in the broad phase.
export function railReach(s,from,limit){
  return s.rating==='brutal'&&s.aiming&&!s.onTrain&&!s.interior&&!s.busRide&&!s.crossing&&!s.ferry&&
    (Math.abs(from.x)>=210-limit||Math.abs(from.z)>=320-limit||
      from.x<limit+12&&Math.abs(from.z-60)<limit+12||from.z>48-limit&&Math.abs(from.x)<limit+12);
}
// A precise 3D slab intersection accounts for the pitch at each carriage,
// including a leading and trailing coach on different parts of a curve.
export function trainRay(s,from,dx,dz,limit,height,slope){
  if(!railReach(s,from,limit))return null;
  let nearest=null;
  const time=s.time+(s.railOffset||0);
  for(let i=0;i<trainCars.length;i++){
    const p=trainAt(time,trainCars[i]);
    if(!near(from,p,limit+6))continue;
    const sin=Math.sin(p.heading),cos=Math.cos(p.heading);
    const x=from.x-p.x,z=from.z-p.z;
    const flat=x*sin+z*cos,along=dx*sin+dz*cos;
    const y=height-p.y,pitch=Math.sin(p.pitch),level=Math.cos(p.pitch);
    const right=x*cos-z*sin,across=dx*cos-dz*sin;
    let start=.18,end=nearest?.distance??limit;
    function slab(origin,ray,min,max){
      if(Math.abs(ray)<1e-7)return origin>=min&&origin<=max;
      const a=(min-origin)/ray,b=(max-origin)/ray;
      start=Math.max(start,Math.min(a,b));
      end=Math.min(end,Math.max(a,b));
      return start<=end;
    }
    if(!slab(right,across,-1.52,1.52)||
      !slab(flat*level+y*pitch,along*level+slope*pitch,-4.26,4.26)||
      !slab(y*level-flat*pitch,slope*level-along*pitch,.14,3.48))continue;
    const u=from.x+dx*start,v=from.z+dz*start;
    nearest={x:u,z:v,metal:true,rail:true,coach:i,distance:start,side:right+across*start<0?-1:1,
      elevation:height+slope*start-terrainHeight(u,v)};
  }
  return nearest;
}
export function strikeTrain(s,hit,cut){
  if(!hit.rail||s.rating!=='brutal'||s.onTrain)return;
  const old=s.railIncident;
  if(old?.damage===100)return;
  const damage=Math.min(100,(old?.damage||0)+({mg:14,pistol:23,compact:25,sniper:55}[s.life.item]||0));
  s.railIncident={damage,elapsed:0,coach:hit.coach,side:hit.side};
  s.saveDue=true;
  if(damage===100){
    changeTrust(s,-6,'Streckensperre');
    notify(s,'Inselbahn · Notbremsung · Reparatur '+Math.ceil(total)+' s');
    // Do not override a scoped first person view or an active incident.
    if(!s.scoped&&!s.leaning&&!s.inCar)cut(s,'train-brake');
  }else if(!old)notify(s,'Inselbahn · Schaden '+damage+' %');
}
// Integrate the exact eased clock, even when a long frame spans a phase change.
function travel(t){
  const decel=clamp(t,brakeTime),accel=clamp(t-brakeTime-standstill,restart);
  return decel-decel*decel/(2*brakeTime)+accel*accel/(2*restart)+Math.max(0,t-total);
}
// Once the brakes close, a train at the platform is not boardable until
// the restart is complete. A nearby platform may have passed by then.
export function railForecast(s){
  const delay=railDelay(s);
  const clock=(s.time||0)+(s.railOffset||0);
  return {delay,clock:delay?clock+travel(total)-travel(s.railIncident.elapsed):clock};
}
export function stepRailIncident(s,dt){
  const r=s.railIncident;
  if(!r)return;
  const t=r.elapsed;
  r.elapsed+=dt;
  if(r.damage<100){
    if(r.elapsed>=18)s.railIncident=null;
    return;
  }
  s.railOffset=((s.railOffset||0)+travel(r.elapsed)-travel(t)-dt+trainPeriod)%trainPeriod;
  if(r.elapsed>=total){
    s.railIncident=null;
    s.saveDue=true;
    if(s.onTrain||near(s,trainAt(s.time+s.railOffset),105))notify(s,'Inselbahn · Strecke wieder frei');
  }
}
export function railShot(s,t,portrait){
  const r=s.railIncident;
  if(!r)return null;
  const p=trainAt(s.time+(s.railOffset||0),trainCars[r.coach]);
  const sin=Math.sin(p.heading),cos=Math.cos(p.heading);
  const sweep=t*t*(3-2*t);
  const side=r.side*(7.8+portrait*2.7+sweep*3.2),forward=6.1-9.7*sweep;
  const u=p.x+side*cos+forward*sin,v=p.z-side*sin+forward*cos;
  return {eye:[u,Math.max(terrainHeight(u,v)+2.2,p.y+2.94+4*sweep),v],
    aim:[p.x,p.y+1.56,p.z],fov:57+portrait*13};
}
export function createRailEffects(pc,app,root,Geometry,material){
  let node,sparks,puffs;
  function build(){
    node=new pc.Entity('Inselbahn · Notbremsung',app);
    root.addChild(node);
    const fire=new Geometry();
    for(let i=0;i<15;i++){
      const x=1.48+.7*Math.sin(i*.7)**2;
      const y=.19+.73*(i%5)/5;
      fire.box(x,y,-(i%3)*.59,.05,.048,.27+(i%3)*.18,i%3?0xff9b2f:0xfff8a4);
    }
    sparks=fire.render(pc,app,node,'Bremsfunken',material);
    puffs=Array.from({length:4},(_,i)=>{
      const g=new Geometry();
      g.box(0,0,0,.71,.59,.68,i%2?0x6b6371:0x4c4b63);
      g.box(.21,.16,.19,.61,.41,.62,i%2?0x92848a:0x6e7786);
      return g.render(pc,app,node,'Rauch',material);
    });
  }
  return (s,reach)=>{
    const r=s.railIncident;
    if(!r||r.damage<100&&r.elapsed>.55){if(node)node.enabled=false;return;}
    const p=trainAt(s.time+(s.railOffset||0),trainCars[r.coach]);
    if(!near(s,p,reach)){if(node)node.enabled=false;return;}
    if(!node)build();
    node.enabled=true;
    node.setPosition(p.x,p.y,p.z);
    node.setEulerAngles(-p.pitch*57.296,p.heading*57.296,0);
    sparks.enabled=r.elapsed<brakeTime||r.elapsed%3<.35;
    sparks.setLocalScale(r.side,1,.8+.34*Math.sin(r.elapsed*27));
    sparks.setLocalPosition(0,.07*Math.cos(r.elapsed*23),1.75+.52*Math.sin(r.elapsed*18));
    for(let i=0;i<4;i++){
      const puff=puffs[i],phase=(r.elapsed*.63+i*.25)%1;
      puff.enabled=r.damage===100&&r.elapsed<total-restart;
      if(!puff.enabled)continue;
      const sc=.11+Math.sin(phase*Math.PI)*1.3;
      puff.setLocalScale(sc,sc,sc);
      puff.setLocalPosition((1.38+phase*.56)*r.side,1+phase*4.4,1.31-phase*(1.57+railMotion(s)*4));
    }
  };
}
