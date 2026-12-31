// A duel borrows the actual loaded street. Sample a short camera corridor
// from both sides of the pair once, not every frame or during normal play.
import { BLOCK, districtFor, districtNames } from './map.mjs';
import { groundFits } from './habitat.mjs';
import { surfaceHeight } from './island.mjs';
import { cameraDistance } from './world.mjs';

const {hypot,cos,sin,PI}=Math;
export function stagePoint(site,x,z) {
  const u=site.x+x*site.c+z*site.s, v=site.z+z*site.c-x*site.s;
  return {x:u,y:surfaceHeight(u,v)+.13,z:v};
}

export function duelSite(state,opponent,traffic=[]) {
  if(!opponent || state.interior || ![state.x,state.z,opponent.x,opponent.z].every(Number.isFinite))return null;
  const dx=opponent.x-state.x, dz=opponent.z-state.z;
  const step=Math.min(.5,1.6/Math.max(.01,hypot(dx,dz)));
  const x=state.x+step*dx,z=state.z+step*dz;
  const angle=Math.atan2(-dz,dx);
  const home=surfaceHeight(x,z)+.13;
  const vehicles=[...traffic,state.parked,state.police?.active&&state.police].filter(v=>v && v.visible!==false && hypot(v.x-x,v.z-z)<10);
  const occupied=(u,v)=>vehicles.some(car=>{
    const a=car.heading||0,wx=u-car.x,wz=v-car.z;
    return Math.abs(wx*cos(a)-wz*sin(a))<1.27 && Math.abs(wx*sin(a)+wz*cos(a))<2.7;
  });
  const name=districtNames[districtFor(Math.floor(x/BLOCK),Math.floor(z/BLOCK))]||'Westkai';
  let best,score=-Infinity;
  // Preserve both actors' original axis if it has a clear view. The opposite
  // sidewalk, then oblique angles, handle parked cars and cramped shopfronts.
  for(const offset of [0,6,1,-1,5,7,2,-2,4,-4,3,-3]){
    const yaw=angle+offset*PI/6, c=cos(yaw),s=sin(yaw);
    const site={x,z,c,s,yaw,name};
    const corridor=cameraDistance(x,z,s,c,6.6,1.95,home,state);
    const background=cameraDistance(x,z,-s,-c,15,2.5,home,state);
    let value=Math.min(corridor.limit,5.6)*7+cos(yaw-angle)*1.75+background.limit*.33;
    if(corridor.limit<3.3)value-=30;
    if(value<score)continue;
    for(const side of [-1,1])for(const span of [1.18,2.4,3.5]){
      const p=stagePoint(site,side*span,0);
      if(!groundFits(state,p.x,p.z,.41)||occupied(p.x,p.z))value-=span<1.5?50:6;
      value-=Math.abs(p.y-home)*3;
    }
    if(value<score)continue;
    for(const depth of [1.1,2.4,3.8,5.2]){
      for(const side of [-1,0,1]){
        const p=stagePoint(site,side*(depth<3?1.44:.9),depth);
        if(occupied(p.x,p.z)||!groundFits(state,p.x,p.z,.3,depth<2?.42:1.05,true))value-=side?5:9;
      }
    }
    if(value<score)continue;
    // The centre can be clear while a tree covers an entire fighter.
    // Trace each shoulder towards the lens as the frustum narrows.
    site.eye=Math.max(3.3,Math.min(corridor.limit-.22,5.6));
    site.ceiling=corridor.ceiling;
    const lens=stagePoint(site,0,site.eye);
    for(const side of [-1,1]){
      const p=stagePoint(site,1.27*side,0);
      const dx=lens.x-p.x,dz=lens.z-p.z,span=hypot(dx,dz);
      const view=cameraDistance(p.x,p.z,dx/span,dz/span,span,1.76,p.y,state);
      if(view.limit<span-.02)value-=25;
      site.ceiling=Math.min(site.ceiling,view.ceiling);
    }
    if(value>score){
      score=value;
      best=site;
      if(score>45.87)break;
    }
  }
  return best;
}
