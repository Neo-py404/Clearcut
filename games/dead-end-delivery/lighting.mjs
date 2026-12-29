import {BLOCK,buildingsFor,propsFor,TILE} from './map.mjs';

export const renderingPresets = Object.freeze({
  eco:      {pixels:800,  pixelRatio:1,    detail:0.66},
  balanced: {pixels:1080, pixelRatio:1,    detail:0.86},
  high:     {pixels:1360, pixelRatio:1.25, detail:1},
  ultra:    {pixels:2304, pixelRatio:2,    detail:1.25},
});
export function renderQuality(name) {
  return Object.hasOwn(renderingPresets,name)?renderingPresets[name]:renderingPresets.high;
}

// Offline-style directional light baked when the block is streamed. Only
// solid static occluders participate. Dynamic lights stay on a separate mesh.
// Parameter t is the vertical displacement towards a fixed afternoon sun.
const sunX=.69,sunZ=-.44, maxRay=190, bias=.055;
export function rayHits(x,y,z,b) {
  if (y+bias>=b.top) return false;
  const enter=Math.max(bias,b.bottom-y,(b.left-x)/sunX,(b.back-z)/sunZ);
  const exit=Math.min(maxRay,b.top-y,(b.right-x)/sunX,(b.front-z)/sunZ);
  return enter<exit;
}

function makeOccluders(cx,cz,state) {
  const grid=Array.from({length:64},()=>[]);
  const ox=cx*BLOCK,oz=cz*BLOCK;
  const cell=a=>Math.floor(a*8/BLOCK);
  function insert(x,y,z,hw,h,hd) {
    const b={left:x-hw,right:x+hw,front:z-hd,back:z+hd,bottom:y,top:y+h};
    const minX=Math.max(0,cell(b.left-ox-b.top*sunX)),maxX=Math.min(7,cell(b.right-ox));
    const minZ=Math.max(0,cell(b.front-oz)),maxZ=Math.min(7,cell(b.back-oz-b.top*sunZ));
    for(let iz=minZ;iz<=maxZ;iz++)for(let ix=minX;ix<=maxX;ix++)grid[iz*8+ix].push(b);
  }
  for(let i=Math.max(-16,cx-1);i<=Math.min(TILE,cx+3);i++){
    for(let j=Math.max(-TILE,cz-2);j<=Math.min(TILE,cz+1);j++){
      for(const b of buildingsFor(i,j)){
        if(state?.siteDamage?.closed?.[b.id])continue;
        insert(b.x,0,b.z,b.w*.499,b.h,b.d*.499);
      }
      if(i>cx+1||j<cz-1)continue;
      for(const p of propsFor(i,j)){
        if(p.kind!=='tree'||state?.construction?.trees?.[p.id]?.fallen)continue;
        const h=p.h||5;
        insert(p.x,h*.41,p.z,h*.20,h*.49,h*.20);
      }
    }
  }
  return grid;
}
export function bakeSunlight(g,cx,cz,state) {
  const grid=makeOccluders(cx,cz,state),v=g.positions,c=g.colors;
  const ox=cx*BLOCK,oz=cz*BLOCK;
  let hits=0;
  for(let i=0,j=0;i<v.length;i+=3,j+=4) {
    const x=v[i],y=v[i+1],z=v[i+2];
    const ix=Math.max(0,Math.min(7,Math.floor((x-ox)*8/BLOCK)));
    const iz=Math.max(0,Math.min(7,Math.floor((z-oz)*8/BLOCK)));
    const candidates=grid[iz*8+ix];
    for(let k=0;k<candidates.length;k++){
      if(!rayHits(x,y,z,candidates[k]))continue;
      c[j]=Math.round(c[j]*.75);
      c[j+1]=Math.round(c[j+1]*.81);
      c[j+2]=Math.round(c[j+2]*.93);
      hits++;
      break;
    }
  }
  return hits;
}
