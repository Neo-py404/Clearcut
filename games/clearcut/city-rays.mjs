// Ambient visibility for streamed pavement and the bases of façades.
// Trace a ring of short sky rays once on the CPU. Distances fade to zero
// before the next block, so neighbouring tiles can load independently.
import {BLOCK,buildingsFor,propsFor} from './map.mjs';

const reach=7, slope=.76, bias=.045, cells=16;
const directions=Array.from({length:8},(_,n)=>{
  const angle=(n+.5)*Math.PI/4;
  return [1/Math.cos(angle),1/Math.sin(angle)];
});

// Axis-aligned slab intersection. Each ray contributes its nearest surface
// only. Hits on the inside of the emitting wall do not self-shadow.
// The synchronous bake uses the same eight distances for every vertex.
const nearest=new Float64Array(directions.length);
export function ambientVisibility(x,y,z,boxes){
  nearest.fill(reach);
  const floor=y+bias;
  for(let k=0;k<boxes.length;k++){
    const b=boxes[k];
    if(b.top<=floor||b.bottom-y>=reach*slope)continue;
    const left=b.left-x,right=b.right-x,front=b.front-z,back=b.back-z;
    const mx=Math.max(left,-right),mz=Math.max(front,-back);
    if(mx>=reach||mz>=reach||mx<-.08&&mz<-.08&&b.bottom<=floor)continue;
    const lo=(b.bottom-y)/slope,hi=(b.top-y)/slope;
    for(let n=0;n<directions.length;n++){
      const ix=directions[n][0],iz=directions[n][1];
      const firstX=(ix>0?left:right)*ix,firstZ=(iz>0?front:back)*iz;
      if(firstX<-.08&&firstZ<-.08&&b.bottom<=floor)continue;
      const entry=Math.max(firstX,firstZ,lo);
      if(entry<-.08||entry>=nearest[n])continue;
      const lastX=(ix>0?right:left)*ix,lastZ=(iz>0?back:front)*iz;
      if(Math.min(lastX,lastZ,hi)>Math.max(entry,bias))nearest[n]=Math.max(entry,bias);
    }
  }
  let sum=0;
  for(let n=0;n<directions.length;n++)sum+=nearest[n];
  return sum/(reach*directions.length);
}

export function bakeAmbient(geometry,cx,cz,state){
  const ox=cx*BLOCK,oz=cz*BLOCK;
  const bins=new Array(cells*cells);
  const bin=a=>Math.floor(a*cells/BLOCK);
  function add(x,z,w,d,bottom,top){
    const b={left:x-w/2,right:x+w/2,front:z-d/2,back:z+d/2,bottom,top};
    const firstX=Math.max(0,bin(b.left-ox-reach)),lastX=Math.min(cells-1,bin(b.right-ox+reach));
    const firstZ=Math.max(0,bin(b.front-oz-reach)),lastZ=Math.min(cells-1,bin(b.back-oz+reach));
    for(let j=firstZ;j<=lastZ;j++)for(let i=firstX;i<=lastX;i++)(bins[i+j*cells]??=[]).push(b);
  }
  for(let i=cx-1;i<=cx+1;i++)for(let j=cz-1;j<=cz+1;j++){
    for(const b of buildingsFor(i,j)){
      if(!state?.siteDamage?.closed?.[b.id])add(b.x,b.z,b.w,b.d,0,b.h);
    }
    for(const p of propsFor(i,j)){
      if(p.kind!=='tree'||state?.construction?.trees?.[p.id]?.fallen)continue;
      const h=p.h||5;
      add(p.x,p.z,.42,.42,0,h*.67);
      add(p.x,p.z,h*.49,h*.49,h*.42,h*.98);
    }
  }
  const v=geometry.positions,c=geometry.colors;
  const samples=new Map();
  let hits=0;
  for(let i=0,j=0;i<v.length;i+=3,j+=4){
    const y=v[i+1];
    if(y<-.08||y>3.6)continue;
    const x=v[i],z=v[i+2];
    const boxes=bins[Math.max(0,Math.min(cells-1,bin(x-ox)))+cells*Math.max(0,Math.min(cells-1,bin(z-oz)))];
    if(!boxes?.length)continue;
    // Quantize all three components, including height, before tracing.
    // Shared samples give the same result regardless of mesh order.
    const qx=Math.round(x*4), qy=Math.round(y*4), qz=Math.round(z*4);
    const key=(qx*32768+qz)*32+qy;
    let occlusion=samples.get(key);
    if(occlusion===undefined){
      occlusion=(1-ambientVisibility(qx/4,qy/4,qz/4,boxes))*(1-qy/15);
      samples.set(key,occlusion);
    }
    if(occlusion<=0)continue;
    c[j]=Math.round(c[j]*(1-.45*occlusion));
    c[j+1]=Math.round(c[j+1]*(1-.38*occlusion));
    c[j+2]=Math.round(c[j+2]*(1-.27*occlusion));
    hits++;
  }
  return hits;
}
