import {isRoad,parkSurface,retiredDoor} from './map.mjs';
import {parkGate,parkWalls,parkOffer} from './park-entry.mjs';

// Positions are in world metres. The fourth coordinate is authored roll in degrees.
const tau=Math.PI*2;
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
export const plus=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k];
const minus=(a,b)=>plus(a,b,-1);
const mix=(a,b,t)=>plus(a,minus(b,a),t);
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
export const unit=a=>{const n=Math.hypot(...a)||1;return a.map(x=>x/n);};
export const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const reject=(a,b)=>unit(plus(a,b,-dot(a,b)));
const up=[0,1,0];
// Keep the elevated rides above normal street traffic and the game's
// nine-metre overhead pixel camera, including its approach to the ticket lane.
const deckLift=7;
function loop(x,y,z,r,lateral) {
  return Array.from({length:21},(_,i)=>{
    const t=i/20,a=t*tau;
    return [x+r*Math.sin(a),y+r*(1-Math.cos(a)),z+lateral*t,0];
  });
}

export const rides=[
  {name:'Möwenflug',detail:'Wellen & Steilkurven',tone:0x20c2bc,trim:0xffdb75,max:23,express:40,reward:12,
    nodes:[[255,9.9,316,0],[268,10,316,0],[281,14,319,-18],[290,17,315,-52],[290,10,308,-54],
      [280,7.5,303,-14],[268,13,304,18],[255,8,307,4],[244,6,308,-31],
      [239,10,313,-52],[244,9.5,316,-32]]},
  {name:'Feuerfuchs',detail:'Looping & Herzrolle',tone:0xf0543c,trim:0xffd76c,max:30,express:52,reward:21,
    nodes:[[291,8,335,0],[302,8,335,0],...loop(316,8,335,11,-6),[327,8,329,0],
      [344,9,329,36],[355,17,334,62],[355,25,345,68],[342,20,352,35],
      [327,9,352,0],[316,10,352,-85],[305,13,352,-180],[294,10,352,-278],
      [284,8,352,-360],[277,10,349,-316],[276,10,341,-296],[282,8,335,-326]]},
  {name:'Nachtsturz',detail:'Tiefsturz, Looping & Doppelschraube',tone:0x9956d9,trim:0x72ffdf,max:37,express:65,reward:32,
    nodes:[[256,8.7,371,0],[272,13,371,0],[284,36,372,8],[291,48,377,41],
      [293,49,390,68],[286,39,401,62],[278,14,407,17],[267,8,409,0],
      [255,10,409,90],[243,13,409,180],[231,10,409,270],[219,8,409,360],
      [207,9,409,450],[195,13,408,540],[184,12,404,630],[179,10,395,695],
      [181,15,380,768],[193,22,367,772],[205,13,359,752],[214,9,358,720],
      ...loop(227,9,358,16,12).map(([x,y,z])=>[x,y,z,720]),[241,9,371,720]]}
];

// Smooth the centreline first, then use arc length for speed and transport a
// continuous frame through vertical sections. No horizon flip at a loop apex.
function buildTrack(nodes) {
  const points=[],n=nodes.length,twist=Math.round((nodes.at(-1)[3]-nodes[0][3])/360)*360;
  const knot=(i,k)=>nodes[(i+n)%n][k]+(k===3?Math.floor(i/n)*twist:0);
  let distance=0;
  for(let i=0;i<n;i++){
    const count=Math.max(8,Math.ceil(Math.hypot(...minus(nodes[i],nodes[(i+1)%n]))*2.5));
    for(let j=0;j<count;j++){
      const t=j/count;
      const p=[0,1,2,3].map(k=>{
        const a=knot(i-1,k),b=knot(i,k),c=knot(i+1,k),d=knot(i+2,k);
        return b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a)));
      });
      const roll=p.pop()*Math.PI/180;
      p[1]+=deckLift;
      if(points.length)distance+=Math.hypot(...minus(p,points.at(-1).p));
      points.push({p,roll,distance});
    }
  }
  const length=distance+Math.hypot(...minus(points.at(-1).p,points[0].p));
  let normal=up;
  for(let i=0;i<points.length;i++){
    const frame=points[i];
    frame.f=unit(minus(points[(i+1)%points.length].p,points.at(i-1).p));
    normal=frame.u=reject(normal,frame.f);
  }
  const start=points[0];
  const error=Math.atan2(dot(cross(normal,start.u),start.f),dot(normal,start.u));
  for(const frame of points){
    const angle=frame.roll+error*frame.distance/length;
    frame.u=unit(plus(plus([0,0,0],frame.u,Math.cos(angle)),cross(frame.f,frame.u),Math.sin(angle)));
    frame.r=cross(frame.f,frame.u);
  }
  points.push({...points[0],distance:length});
  return {points,length};
}
export function trackFor(index) {
  const ride=rides[index];
  return ride.track??=buildTrack(ride.nodes);
}
export function frameAt(track,distance) {
  const {points,length}=track;
  const d=(distance%length+length)%length;
  let lo=0,hi=points.length-1;
  while(hi-lo>1){const mid=(lo+hi)>>1;if(points[mid].distance<=d)lo=mid;else hi=mid;}
  const a=points[lo],b=points[hi],t=(d-a.distance)/(b.distance-a.distance);
  const f=unit(mix(a.f,b.f,t)),u=reject(mix(a.u,b.u,t),f);
  return {p:mix(a.p,b.p,t),f,u,r:cross(f,u)};
}

// Build the same supports for physics, camera and render, only on first entry
// into the district. Keep a margin beside the traffic lanes and fair entrance.
let supports,spans;
export function parkSupports() {
  if(supports)return supports;
  supports=[];spans=[];
  const retired=[];
  for(let i=2;i<=6;i++)for(let j=4;j<=7;j++)for(let k=0;k<4;k++){
    const door=retiredDoor('b:'+i+':'+j+':'+k);
    if(door)retired.push(door);
  }
  function clear(x,z){
    if(x<174||x>360||z<298||z>416)return;
    if(Math.abs(x-260)<7 && z>307 && z<340)return;
    if(Math.abs(x-260)<13 && Math.abs(z-340)<4)return;
    if(Math.abs(x-205)<15&&Math.abs(z-392)<16)return;
    if([[0,0],[1.4,0],[-1.4,0],[0,1.4],[0,-1.4]].some(([a,b])=>
      isRoad(x+a,z+b)||parkSurface(x+a,z+b)==='path'))return;
    if(retired.some(d=>Math.hypot(x-d.x,z-d.z)<2))return;
    return !supports.some(p=>Math.hypot(x-p.x,z-p.z)<2.4);
  }
  for(const id of rides.keys()){
    const track=trackFor(id),steps=Math.ceil(track.length/.95);
    const lower=track.points.filter((_,i)=>i%4===0);
    function post(x0,h,z0,frame){
      // A cantilever keeps the footing off the path when a line crosses it.
      for(let radius=0;radius<=8;radius+=2)for(let n=0;n<(radius?8:1);n++){
        const x=x0+Math.cos(n*Math.PI/4)*radius,z=z0+Math.sin(n*Math.PI/4)*radius;
        if(!clear(x,z)||lower.some(({p})=>p[1]<h-2&&Math.hypot(p[0]-x,p[2]-z)<2.65))continue;
        supports.push({id,x,h,z,frame,w:.92,d:.92,top:[x0,h,z0],radius});
        return;
      }
    }
    for(let i=0;i<steps;i+=3){
      const f=frameAt(track,i*track.length/steps);
      const [x,h,z]=plus(f.p,f.u,-.44);
      spans.push({x,z,h});
      if(i%9===0 && f.u[1]>.57 &&
        !lower.some(({p})=>p[1]<h-2&&Math.hypot(p[0]-x,p[2]-z)<2.65))post(x,h,z,f);
    }
    const start=frameAt(track,0);
    for(const side of [-1,1]){
      const [x,h,z]=plus(plus(start.p,start.r,side*2),start.u,-.22);
      for(const end of [-1,1])post(x+end*4,h-.36,z);
    }
  }
  return supports;
}
export function clearPark(x,z,radius,height,hit,s){
  if(x>244-radius&&x<281+radius&&z>322-radius&&z<352+radius){
    for(const p of parkWalls)if(height<=p.h && hit(x,z,radius,p))return false;
    if(!s?.parkPass && height<=parkGate.h && hit(x,z,radius,parkGate))return false;
  }
  for(const p of parkSupports()){
    if(Math.abs(x-p.x)>radius+.5 || Math.abs(z-p.z)>radius+.5 || height>p.h)continue;
    if(hit(x,z,radius,p))return false;
  }
  return true;
}
export function clipPark(x,z,limit,clip,s){
  for(const p of parkWalls)clip(p,p.w,p.d,p.h);
  clip(parkGate,parkGate.w,.72,5.1,s?.parkPass?parkGate.h:0);
  for(const p of parkSupports())if(Math.abs(x-p.x)<limit+1&&Math.abs(z-p.z)<limit+1)clip(p,.43,.43,p.h);
  for(const p of spans)if(Math.abs(x-p.x)<limit+2&&Math.abs(z-p.z)<limit+2)clip(p,3.4,3.4,p.h+2,p.h-.4);
}

export const laps=3;
export const gateFractions=[.26,.57,.87];
const speedTargets=[.78,.55,.76,.61,.86,.63,.88,.64,.84];
export function nextGate(run) {
  const ride=rides[run.id];
  if(run.express||run.gate>=speedTargets.length)return null;
  const distance=(Math.floor(run.gate/3)+gateFractions[run.gate%3])*trackFor(run.id).length;
  const target=Math.round(ride.max*speedTargets[run.gate]*3.6);
  const margin=12-run.id*1.5-Math.floor(run.gate/3);
  return {distance,min:Math.round(target-margin),max:Math.round(target+margin)};
}
export const onRide=s=>s.parkRide && s.parkRide.end===s.wheelUntil && s.wheelUntil>s.time;
// A single circular orbit crosses the rails during the inversions. These
// evenly spaced dolly keys follow the clear side of each loop. Interpolate
// across the lap seam as well, so even an express train never cuts cameras.
const dolly=[
  null,
  {yaw:[-26,-39,-71,-108,-145,-163,-167,-162,-148,-127,-104,-85,-81,-104,-72,-35],
   lift:[7,5,4,3,2,3,5,6,7,7,6,6,1,-3,9,10]},
  {yaw:[-16,-36,-57,-77,-95,-107,-108,-80,-91,-91,-64,-9,46,85,73,48,32,21,11,-1],
   lift:[6,6,7,7,6,4,2,0,1,3,4,4,3,1,3,5,6,6,6,6]}
];
function blendArc(points,phase) {
  const n=points.length,i=Math.floor(phase),t=phase-i;
  const a=points[(i+n-1)%n],b=points[i%n],c=points[(i+1)%n],d=points[(i+2)%n];
  return b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a)));
}
export function rideCamera(run) {
  const track=trackFor(run.id),frame=frameAt(track,run.distance);
  if(run.outside) {
    // Stable spectator view keeps the horizon level through both rolls.
    if(run.still){
      const [x,y,z]=[[266,36,341],[317,62,381],[238,87,446]][run.id];
      const aim=[[266,11,312],[317,16,337],[238,23,380]][run.id];
      return {x,y:y+deckLift,z,look:[...plus(aim,up,deckLift),0,1,0],fov:72};
    }
    const arc=dolly[run.id];
    if(arc){
      const phase=((run.distance%track.length+track.length)%track.length)/track.length*arc.yaw.length;
      const angle=blendArc(arc.yaw,phase)*Math.PI/180;
      const rear=frameAt(track,run.distance-5.36);
      const target=plus(plus(mix(frame.p,rear.p,.42),frame.u,.48),rear.u,.43);
      const [x,y,z]=plus(target,[Math.sin(angle)*12.5,blendArc(arc.lift,phase),Math.cos(angle)*12.5]);
      return {x,y,z,look:[...target,0,1,0],fov:65};
    }
    const angle=run.distance/track.length*tau;
    const [x,y,z]=plus(frame.p,[Math.sin(angle)*13,9,Math.cos(angle)*13]);
    return {x,y,z,look:[...frame.p,0,1,0],fov:67};
  }
  const [x,y,z]=plus(frame.p,frame.u,1.77);
  const aim=plus(plus([x,y,z],frame.f,8),frame.u,-1.25);
  return {x,y,z,look:[...aim,...frame.u],fov:72+run.speed*.39};
}
export function boardRide(s,id,outside=false,express=false) {
  if(!Number.isInteger(id) || !rides[id] || s.wheelUntil>s.time || s.interior || s.inCar ||
     s.stars || s.aiming || s.seat || s.swimming || s.onRoof || s.jumpAge || s.climb || s.onTrain ||
     parkOffer(s)?.[0]!=='wheel')return false;
  s.wheelUntil=s.time+240;
  s.parkRide={id,distance:0,speed:express?14:8,gate:0,hits:0,faults:0,boost:false,brake:false,express,peak:0,
    end:s.wheelUntil,outside,still:!!s.stillCuts,feedback:'',until:0};
  s.rideView=rideCamera(s.parkRide);
  s.speed=0;
  return true;
}
export function exitRide(s,reason='Ausstieg') {
  const run=s.parkRide;
  if(!run)return;
  const complete=reason==='Ziel';
  const reward=complete?Math.round(rides[run.id].reward*run.hits/speedTargets.length):0;
  const result=run.express?'Spitze '+Math.round(run.peak*3.6)+' km/h':run.hits+'/9 Tore'+(reward?' · +$'+reward:'');
  const text=rides[run.id].name+' · '+reason+' · '+result;
  s.money+=reward;
  s.saveDue=true;
  s.wheelUntil=0;
  s.rideView=null;
  s.parkRide=null;
  s.events.push({type:'notification',text});
}
export function stepRide(s,dt) {
  if(!onRide(s))return;
  const run=s.parkRide,ride=rides[run.id],track=trackFor(run.id);
  const limit=run.express?ride.express:ride.max;
  // Integrate gravity along the rail. Magnetic launch and anti-rollback drives
  // keep the car moving even if a player holds the brakes on an incline.
  for(let left=dt;left>1e-8;left-=1/90){
    const h=Math.min(left,1/90),frame=frameAt(track,run.distance);
    const drive=run.express
      ? run.brake?-26:run.boost?32:clamp(1.8*(limit*.72-run.speed),-6,19)
      : (run.brake?-15:run.boost?14:0)-.24*(run.speed-ride.max*.66);
    run.speed=clamp(run.speed+(drive-9.81*frame.f[1])*h,8,limit);
    run.peak=Math.max(run.peak,run.speed);
    run.distance+=run.speed*h;
    const gate=nextGate(run);
    if(run.express){
      if(run.distance>=(Math.floor(run.gate/3)+gateFractions[run.gate%3])*track.length)run.gate++;
    }else if(gate && run.distance>=gate.distance){
      const kmh=Math.round(run.speed*3.6);
      if(kmh>gate.max){
        run.feedback='Zu schnell';
        if(++run.faults>=3){exitRide(s,'Notstopp');return;}
      }else if(kmh<gate.min)run.feedback='Zu langsam';
      else{run.hits++;run.feedback='Treffer!';}
      run.until=s.time+.9;
      run.gate++;
    }
    if(run.distance>=laps*track.length){exitRide(s,'Ziel');return;}
  }
  s.rideView=rideCamera(run);
}
