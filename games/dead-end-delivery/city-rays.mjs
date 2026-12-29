// Ambient visibility for streamed pavement and the bases of façades.
// Trace a ring of short sky rays once on the CPU. Distances fade to zero
// before the next block, so neighbouring tiles can load independently.
import {BLOCK,buildingsFor,propsFor} from './map.mjs';

const reach=7, slope=.76, bias=.045, cells=8;
const directions=Array.from({length:8},(_,n)=>{
  const angle=(n+.5)*Math.PI/4;
  return [1/Math.cos(angle),1/Math.sin(angle)];
});

// Axis-aligned slab intersection. Each ray contributes its nearest surface
// only. Hits on the inside of the emitting wall do not self-shadow.
export function ambientVisibility(x,y,z,boxes){
  let sum=0;
  for(let n=0;n<directions.length;n++){
    const ix=directions[n][0], iz=directions[n][1];
    let closest=reach;
    for(let k=0;k<boxes.length;k++){
      const b=boxes[k];
      if(b.top<=y+bias)continue;
      const firstX=((ix>0?b.left:b.right)-x)*ix;
      const firstZ=((iz>0?b.front:b.back)-z)*iz;
      if(firstX<-.08&&firstZ<-.08&&b.bottom<=y+bias)continue;
      const entry=Math.max(firstX,firstZ,(b.bottom-y)/slope);
      if(entry<-.08||entry>=closest)continue;
      const lastX=((ix>0?b.right:b.left)-x)*ix;
      const lastZ=((iz>0?b.back:b.front)-z)*iz;
      if(Math.min(lastX,lastZ,(b.top-y)/slope)>Math.max(entry,bias))closest=Math.max(entry,bias);
    }
    sum+=closest;
  }
  return sum/(reach*directions.length);
}

export function bakeAmbient(geometry,cx,cz,state){
  const ox=cx*BLOCK,oz=cz*BLOCK;
  const bins=Array.from({length:cells*cells},()=>[]);
  const bin=a=>Math.floor(a*cells/BLOCK);
  function add(x,z,w,d,bottom,top){
    const b={left:x-w/2,right:x+w/2,front:z-d/2,back:z+d/2,bottom,top};
    const firstX=Math.max(0,bin(b.left-ox-reach)),lastX=Math.min(cells-1,bin(b.right-ox+reach));
    const firstZ=Math.max(0,bin(b.front-oz-reach)),lastZ=Math.min(cells-1,bin(b.back-oz+reach));
    for(let j=firstZ;j<=lastZ;j++)for(let i=firstX;i<=lastX;i++)bins[i+j*cells].push(b);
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
    if(!boxes.length)continue;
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
