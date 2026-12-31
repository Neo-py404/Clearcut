import {liftFor,terrainHeight,trainAt,trainPeriod,trainStops} from './island.mjs';

// Each station has its own switchback stair and a short, level footbridge.
// The same survey generates the steps and the player's bounded walking path.
const plans=new Map();
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const fare=4;
export const headway=trainPeriod/8;
const mod=(t,p)=>(t%p+p)%p;
const tell=(s,text)=>s.events.push({type:'notification',text});
export function stairPlan(p){
  if(plans.has(p))return plans.get(p);
  const lift=liftFor(p),dx=Math.sign(lift.x-p.x),dz=Math.sign(lift.z-p.z);
  const intoX=dz?Math.sign(p.track.x-p.x):0,intoZ=dx?Math.sign(p.track.z-p.z):0;
  const bottom=terrainHeight(p.x,p.z)+.24,top=p.track.y+.52;
  const flights=Math.max(2,2*Math.floor((top-bottom)/5.2));
  const rise=(top-bottom)/flights,steps=Math.ceil(rise/.285);
  const point=(run,cross,y)=>({x:p.x+dx*run+intoX*cross,z:p.z+dz*run+intoZ*cross,y});
  const path=[point(0,0,bottom)];
  function add(b){
    const a=path.at(-1);
    b.distance=(a.distance||0)+Math.hypot(b.x-a.x,b.y-a.y,b.z-a.z);
    path.push(b);
  }
  path[0].distance=0;
  for(let j=0;j<flights;j++){
    const back=j%2;
    add(point(back?4.72:1.52,back?.64:-.64,bottom+j*rise));
    add(point(back?1.52:4.72,back?.64:-.64,bottom+(j+1)*rise));
  }
  add(point(0,0,top));
  if(p.id==='rail-harbour')add({x:p.x,y:top,z:p.track.z});
  const start=path.at(-1);
  add({x:p.track.x-intoX*3.44,z:p.track.z-intoZ*3.44,y:top});
  const plan={path,steps,flights,point,dx,dz,intoX,intoZ,top,bottom,rise,length:path.at(-1).distance,start};
  plans.set(p,plan);
  return plan;
}
export function stairMesh(g,p){
  const {point,dx,steps,flights,bottom,top,rise}=stairPlan(p);
  const gold=0xf1b84e,steel=0x25465a,teal=0x388283;
  function box(run,cross,y,w,d,h,c){
    const a=point(run,cross,y);
    g.box(a.x,y,a.z,dx?w:d,h,dx?d:w,c);
  }
  const vertex=(run,cross,y)=>{
    const p=point(run,cross,y);
    return [p.x,y,p.z];
  };
  for(const run of [1.05,5.18])for(const side of [-1,1])
    box(run,side*1.22,bottom-.4,.11,.11,top-bottom+1.36,steel);
  for(let i=0;i<=flights;i++){
    const y=bottom+i*rise,back=i%2;
    box(back?5.11:1.11,0,y-.18,.9,2.53,.18,teal);
    if(i===flights)break;
    // Two exposed faces per step and continuous stringers instead of a
    // stack of overlapping boxes. The city material is double-sided.
    const side=back?1:-1;
    const at=(t,c,h)=>vertex((back?4.72:1.52)-side*t*3.2,c*side,y+t*rise+h);
    const pitch=rise/steps;
    for(let j=0;j<steps;j++){
      const a=j/steps,b=(j+1)/steps;
      g.quad(at(a,.02,0),at(a,1.26,0),at(a,1.26,pitch),at(a,.02,pitch),0x82796e);
      g.quad(at(a,.02,pitch),at(a,1.26,pitch),at(b,1.26,0),at(b,.02,0),j%2?0xcbc5ad:0xb1aa9b);
    }
    for(const c of [.02,1.26])
      g.quad(at(0,c,-.15),at(1,c,-.15),at(1,c,pitch),at(0,c,pitch),steel,teal);
    g.quad(at(0,1.22,.84),at(1,1.22,.84),at(1,1.22,.97),at(0,1.22,.97),gold);
    for(const t of [.03,.5,.97])
      g.quad(at(t-.01,1.22,0),at(t+.01,1.22,0),at(t+.01,1.22,.85),at(t-.01,1.22,.85),steel);
  }
  // Ticket machine facing the pavement.
  box(.76,.94,bottom,.53,.54,1.49,teal);
  function panel(h,w,d,c){
    const v=(u,y)=>vertex(.49-h*.002,.94+u*w/2,bottom+h+y);
    g.quad(v(-1,0),v(1,0),v(1,d),v(-1,d),c);
  }
  panel(.78,.41,.49,steel);
  panel(.9,.3,.26,0x83eddd);
  panel(.52,.33,.07,gold);
}
export function stationOffer(s,p){
  const ticket=s.railTicket?null:{id:'rail:ticket',label:'Billet · $'+fare,detail:'Einzelfahrt · Ohne Billet $50 Busse',disabled:s.money<fare};
  if(!s.railDeck)return {id:'rail:stairs',label:'Treppe hoch',pad:p,x:p.x,z:p.z,disabled:!!s.stars,
    detail:s.stars?'Fahndung aktiv':s.railTicket?'Billet ✓ · '+p.title:'Ohne Billet · $50 Busse',alternate:ticket};
  const back={id:'rail:street',label:'Zur Strasse',pad:p};
  const d=s.railDeck,train=trainAt(s.time+s.railOffset);
  const wait=Math.ceil(mod(p.at-s.time-s.railOffset,headway));
  if(d.progress<stairPlan(p).length-.01)return {id:'rail:walk',label:'Vorwärts laufen',disabled:true,
    detail:d.y<stairPlan(p).top?'Treppe hoch':'Zum Perron',alternate:back};
  if(train.stop!==p)return {id:'rail:wait',label:'Zug in '+wait+' s',detail:p.title+' · Perron 1',disabled:true,
    alternate:ticket||back,more:ticket?[back]:[]};
  return {id:'rail:on',label:'Einsteigen',pad:p,detail:Math.ceil(train.remaining)+' s · '+(s.railTicket?'Billet ✓':'Ohne Billet'),
    alternate:ticket||back,more:ticket?[back]:[]};
}
export function stationStep(s,input,dt){
  const d=s.railDeck,p=trainStops.find(x=>x.id===d.id),plan=stairPlan(p);
  const speed=clamp(input.moveY||Number(!!input.forward)-Number(!!input.backward),-1,1)*(input.sprint?6.8:4.7);
  const prev=d.progress;
  d.progress=clamp(prev+speed*dt,0,plan.length);
  const i=plan.path.findIndex((v,j)=>j>0&&v.distance>=d.progress);
  const a=plan.path[i-1],b=plan.path[i],t=(d.progress-a.distance)/(b.distance-a.distance);
  s.speed=d.progress===prev?0:speed;
  s.heading=Math.atan2(b.x-a.x,b.z-a.z)+(speed<0?Math.PI:0);
  s.x=a.x+(b.x-a.x)*t;s.z=a.z+(b.z-a.z)*t;d.y=a.y+(b.y-a.y)*t;
  if(d.progress===0&&speed<0){leaveStation(s,p);return;}
  // Services run on a fixed headway. Select the next consist only after the
  // previous one clears the station, never advance a passenger's world clock.
  const since=mod(s.time+s.railOffset-p.at,trainPeriod);
  if(since>19&&since<19.6)s.railOffset=mod(s.railOffset-headway,trainPeriod);
}
function leaveStation(s,p){
  s.x=p.x;s.z=p.z;s.heading=p.heading+Math.PI;
  delete s.railDeck;s.speed=s.jumpY=s.jumpAge=0;s.saveDue=true;
}
export function useStation(s,a){
  if(a.id==='rail:ticket'&&!s.railTicket&&s.money>=fare){
    s.railTicket=true;s.money-=fare;tell(s,'Billet gelöst · Nächste Fahrt');
  }else if(a.id==='rail:street')leaveStation(s,a.pad);
  else if(a.id==='rail:stairs'){
    const since=mod(s.time+s.railOffset-a.pad.at,trainPeriod);
    s.railOffset=mod(s.railOffset-Math.floor((since+headway-19)/headway)*headway,trainPeriod);
    s.railDeck={id:a.pad.id,progress:0};s.aiming=s.scoped=false;
    stationStep(s,{},0);
    tell(s,'Stick nach vorne oder W · Zurück zum Absteigen');
  }else return false;
  s.saveDue=true;
  return true;
}
export function stationCamera(s,first){
  const {x,z,heading}=s,d=s.railDeck;
  const plan=stairPlan(trainStops.find(p=>p.id===d.id));
  const {intoX,intoZ,dx,dz}=plan,y=d.y+s.jumpY;
  if(first)return {eye:[x,y+1.51,z],aim:[x+Math.sin(heading),y+1.39,z+Math.cos(heading)],fov:77};
  const f=clamp((d.progress-plan.start.distance+1)/Math.min(3,plan.length-plan.start.distance+1),0,1);
  const side=4.8*(1-f)+3.24*f;
  return {eye:[x-intoX*side-dx*3.4*f,y+2.4,z-intoZ*side-dz*3.4*f],
    aim:[x+intoX*1.5*f,y+.84,z+intoZ*1.5*f],fov:64};
}
export function trainJump(s,input,dt){
  if(input.jump&&(!s.onTrain||s.time-s.transitAt>=2.2)&&!s.jumpAge&&!s.cab&&!s.alighting&&!s.railApproach){
    s.jumpAge=.001;
    if(s.onTrain&&!s.aisle)s.aisle={x:0,z:-1.91,heading:0,speed:0};
  }
  if(s.jumpAge){
    s.jumpAge+=dt;
    const f=s.jumpAge/.54;
    s.jumpY=Math.max(0,1.65*f*(1-f));
    if(f>=1)s.jumpAge=s.jumpY=0;
  }
}
