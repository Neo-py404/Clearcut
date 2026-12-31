import { lichtBlocks, lichtOutline } from './licht.mjs';
import { alpineOutline, alpineSites, alpineTrail, inAlps } from './alpen.mjs';
import { cableStops, ferryStops, tramTrack, tramStops, separation, waterStops } from './licht-routes.mjs';

const paints={spires:'#584e68',foundry:'#715556',garden:'#45695f',tide:'#42526c'};
const heights=['#387260','#4a7958','#75835a','#817869','#a59f90','#cddcce','#f3eed0'];
const relief=heights.map((color,i)=>({
  color,shape:Array.from({length:33},(_,j)=>{
    const t=j*Math.PI/16;
    const r=(1-i*.138)*(1+.061*Math.sin(3*t+i*.23)+.045*Math.sin(7*t+i*.5));
    return [-752+240*r*Math.cos(t),745+247*r*Math.sin(t)];
  })
}));
export function drawLichtChart(ctx,view,{rect,path,dot,pixel,from,to,compact}){
  if(from.x> -241||to.x< -1075)return;
  const {scale}=view;
  const line=(points,color,w)=>path(ctx,points.map(p=>pixel(p.x,p.z)),color,w);
  const coast=(shape,color,w)=>path(ctx,shape.map(p=>pixel(...p)),color,w,true);
  if(to.z>=405){
    coast(alpineOutline,'#2d8791',22*scale);
    coast(alpineOutline,'#ddbe87',9*scale);
    coast(alpineOutline,'#356357',0);
    for(const {color,shape} of relief)coast(shape,color,0);
    if(!compact||scale<1.5){
      line(alpineTrail,'#1e3947',Math.max(2.8,scale*4.6));
      line(alpineTrail,'#fed596',Math.max(1.3,scale*2.7));
    }else {
      const trail=alpineTrail.filter(p=>p.x>from.x-10&&p.x<to.x+10&&p.z>from.z-10&&p.z<to.z+10);
      for(let i=1;i<trail.length;i++)if(separation(trail[i-1],trail[i])<9)line([trail[i-1],trail[i]],'#f8d194',3*scale);
    }
    line(cableStops,'#192637',Math.max(2.7,scale*2.5));
    ctx.setLineDash([4,3]);
    line(cableStops,'#ffdeaa',Math.max(1.4,scale*1.3));
    ctx.setLineDash([]);
  }
  if(from.z>422||to.z< -422)return;
  coast(lichtOutline,'#2b8a95',20*scale);
  coast(lichtOutline,'#ddbc99',7*scale);
  coast(lichtOutline,'#21283e',0);
  for(const b of lichtBlocks){
    const x=b.cx*60,z=b.cz*60;
    if(x>to.x||z>to.z||x+60<from.x||z+60<from.z)continue;
    const gapLeft=x===-720?10:6,gapRight=x===-780?10:6;
    const low=z===-60||z===180?10:6,high=z===-120||z===120?10:6;
    const w=60-gapLeft-gapRight,d=60-low-high;
    rect(x+gapLeft,z+low,w,d,b.park?'#43956a':paints[b.district]);
    if(gapLeft===10||gapRight===10){
      const left=x+(gapLeft===10?0:50);
      rect(left,z,10,60,'#218aa2');
      if(low===6)rect(left,z,10,6,'#9c836f');
      if(high===6)rect(left,z+54,10,6,'#9c836f');
    }
    if(low===10||high===10){
      const bottom=z+(low===10?0:50);
      rect(x,bottom,60,10,'#218aa2');
      if(gapLeft===6)rect(x,bottom,6,10,'#9c836f');
      if(gapRight===6)rect(x+54,bottom,6,10,'#9c836f');
    }
    if(b.park){
      rect(x+29,z+low,2,d,'#9dbe8c');
      rect(x+gapLeft,z+29,w,2,'#9dbe8c');
    }
    for(const p of b.buildings){
      rect(p.x-p.w/2,p.z-p.d/2,p.w,p.d,p.tower?'#98aee5':p.kind==='house'?'#ca978a':p.kind==='shop'?'#f1aa63':'#9794ab');
      if(p.tower)rect(p.x-p.w*.23,p.z-p.d*.2,p.w*.46,p.d*.4,'#cdeaf4');
      if(scale>1.3)rect(p.door.x-1.6,p.door.z-.2,3.2,1.7,'#ffcf67');
    }
    if(scale>.86)for(const p of b.props)if(p.kind==='tree')dot(ctx,...pixel(p.x,p.z),1.8*scale,'#28634d');
  }
  line(tramTrack,'#122133',Math.max(2.9,3.1*scale));
  line(tramTrack,'#ff9970',Math.max(1.35,1.34*scale));
  for(const p of tramStops)dot(ctx,...pixel(p.rail.x,p.rail.z),Math.max(1.45,scale*2.4),'#ffe4c9');
  if(scale>.52)for(const p of waterStops){
    dot(ctx,...pixel(p.x,p.z),Math.max(2.5,scale*2.3),'#0c3545');
    dot(ctx,...pixel(p.x,p.z),Math.max(1.5,scale*1.6),'#61f7ef');
  }
  ctx.setLineDash([6,4]);
  line(ferryStops,'#95ebff',Math.max(1.6,scale*1.3));
  ctx.setLineDash([]);
}

// Trail routing follows the marked switchbacks rather than sending pedestrians
// straight up the cliff. The first and last metres still allow a free approach.
export function mountainRoute(s,goal){
  if(!inAlps(s.x,s.z)||!inAlps(goal.x,goal.z))return null;
  let a=0,b=0,d1=Infinity,d2=Infinity;
  for(const [i,p] of alpineTrail.entries()){
    const d=separation(p,s),e=separation(p,goal);
    if(d<d1){d1=d;a=i;}
    if(e<d2){d2=e;b=i;}
  }
  if(d1>18||d2>18||Math.abs(a-b)<2)return null;
  const trail=alpineTrail.slice(Math.min(a,b),Math.max(a,b)+1);
  const points=[{x:s.x,z:s.z},...(a>b?trail.reverse():trail),{x:goal.x,z:goal.z}];
  let distance=0;
  for(let i=1;i<points.length;i++)distance+=separation(points[i-1],points[i]);
  return {points,distance,next:points.find(p=>separation(s,p)>3)||goal};
}
export const westMapLabels=[
  {id:'licht-city',name:'Lichtbrück',kind:'quarter',alias:'Westinsel Hochhausstadt Skyline',x:-510,z:30},
  {...alpineSites.at(-1),name:'Himmelsgrat · 372 m'},
  {...alpineSites[0],name:'Gipfelbahn'}
];
