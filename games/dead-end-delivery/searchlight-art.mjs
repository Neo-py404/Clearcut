import {surfaceHeight} from './island.mjs';

// One reusable translucent batch. The edge follows the actual detection
// circle even when the aircraft is well off-axis. Nothing runs by day.
export function createSearchBeam(pc,app,parent,source,Geometry) {
  let beam,mesh,positions,updated=-1;
  const corners=[], sides=24;
  const ring=Array.from({length:sides},(_,i)=>[Math.cos(Math.PI*2*i/sides),Math.sin(Math.PI*2*i/sides)]);
  function build(){
    const coat=source.clone();
    coat.blendType=pc.BLEND_ADDITIVEALPHA;
    coat.opacity=.36;
    coat.depthWrite=false;
    coat.useFog=false;
    coat.update();
    const g=new Geometry();
    const origin=[0,0,0];
    for(let i=0;i<sides;i++){
      const a=ring[i],b=ring[(i+1)%sides];
      function strip(inner,outer,color0,color1,top=false){
        for(const [d,r] of [[a,inner],[b,inner],[b,outer],[a,outer]])
          corners.push([d[0]*r,d[1]*r,top&&r===inner]);
        g.quad(origin,origin,origin,origin,color0,color1);
      }
      strip(.023,1,0x8b989b,0x2a364a,true);
      strip(0,.75,0xfff6be,0xe5d9a4);
      strip(.75,1,0xe5d9a4,0x998a66);
      strip(1,1.15,0x998a66,0x000000);
    }
    positions=new Float32Array(g.positions.length);
    beam=g.render(pc,app,parent,'Police · moving search cone',coat);
    mesh=beam.render.meshInstances[0].mesh;
  }
  return (s,vehicles,quality)=>{
    const light=s.police?.light;
    if(!light || s.interior || s.customCast || Math.hypot(light.x-s.x,light.z-s.z)>125){
      if(beam?.enabled)beam.enabled=false;
      return;
    }
    const {heliX,heliY,heliZ,x,z,heading,radius}=light;
    const base=surfaceHeight(heliX,heliZ);
    vehicles.push({id:'police-air',rideType:'helicopter',paint:0x415482,driver:true,emergency:true,lights:true,
      x:heliX,z:heliZ,y:heliY,groundY:base,heading,altitude:heliY-base,speed:6,tilt:-4,bank:7});
    if(!beam)build();
    if(beam.enabled && s.time>=updated && s.time-updated<(quality<.8?.07:.035))return;
    beam.enabled=true;
    updated=s.time;
    // The ground fan is shallower than the cone to keep it on the road.
    // Only the centre and four slopes need terrain sampling.
    const y=surfaceHeight(x,z)+.183;
    const dx=(surfaceHeight(x+radius,z)-surfaceHeight(x-radius,z))/2;
    const dz=(surfaceHeight(x,z+radius)-surfaceHeight(x,z-radius))/2;
    for(let i=0;i<corners.length;i++){
      const [u,v,top]=corners[i];
      positions[3*i]=(top?heliX:x)+u*radius;
      positions[3*i+1]=top?heliY+.29:y+u*dx+v*dz;
      positions[3*i+2]=(top?heliZ:z)+v*radius;
    }
    mesh.setPositions(positions);
    mesh.update();
  };
}
