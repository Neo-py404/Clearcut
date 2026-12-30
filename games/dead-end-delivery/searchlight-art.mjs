import {surfaceHeight} from './island.mjs';

// One reusable translucent batch. The edge follows the actual detection
// circle even when the aircraft is well off-axis. Effects share the vehicle
// geometry and are allocated only after the first successful hit.
export function createSearchBeam(pc,app,parent,source,Geometry,art) {
  let beam,mesh,positions,updated=-1;
  let burn, fragments, smoke, trail=[], last=-1;
  function aftermath(s,a) {
    const hit=a?.lastVehicleHit, crash=a?.crash;
    if(!a?.damage || s.interior || s.customCast) {
      if (burn) {
        burn.enabled=fragments.enabled=false;
        for(const puff of smoke)puff.enabled=false;
        trail.length=0;
      }
      return;
    }
    if (!burn) {
      burn=art.fireball.render(pc,app,parent,'Rotor fire',source);
      fragments=art.shards.render(pc,app,parent,'Rotor sparks',source);
      smoke=Array.from({length:7},(_,i)=>art.soot.render(pc,app,parent,'Engine smoke '+i,art.material));
    }
    const landed=crash?.impact!=null;
    const age=s.time-(crash?.impact??hit.at);
    if (s.time<last) trail.length=0;
    if (s.time<last || s.time-last>(crash?.079:.245)) {
      if (!landed || age<7) {
        trail.push({x:a.x,y:a.y+(landed?.8:1.86),z:a.z,t:s.time});
        if(trail.length>smoke.length)trail.shift();
      }
      last=s.time;
    }
    burn.enabled=!!crash && !s.stillCuts && age<2.5;
    if (burn.enabled) {
      const size=landed?Math.max(.02,Math.min(4.4,.8+age*16,5.2-age*2.15)):1.18+.32*Math.sin(54*age);
      burn.setLocalScale(size,size*(landed?1.45:1),size);
      burn.setLocalPosition(a.x,a.y+(landed?age*1.1:1.08),a.z);
      burn.setLocalEulerAngles(0,age*174,0);
    }
    fragments.enabled=age<.66 && !s.stillCuts;
    if (fragments.enabled) {
      const d=(landed?9:4)*age+.5;
      fragments.setLocalScale(d,d,d);
      fragments.setLocalPosition(a.x,a.y+(landed?.73:1.7)+age*(2-age*3),a.z);
      fragments.setLocalEulerAngles(age*114,age*207,0);
    }
    for(let i=0;i<smoke.length;i++) {
      const p=smoke[i], pos=trail[i], t=pos?s.time-pos.t:10;
      p.enabled=t>=0 && t<2.3;
      if (!p.enabled) continue;
      const w=(crash?(landed?2.4:1.36):.7)*Math.min(1,2.3-t)*(.62+t*1.88);
      p.setLocalPosition(pos.x+t*(.84+i*.067),pos.y+t*2.4,pos.z+.25*t);
      p.setLocalScale(w,w*1.16,w);
      p.setLocalEulerAngles(0,62*i+t*34,0);
    }
  }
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
    const light=s.police?.light, air=s.police?.air;
    if (air && !s.interior && !s.customCast) vehicles.push(air);
    if (s.police?.airWreck && !s.interior && !s.customCast) vehicles.push(s.police.airWreck);
    if (air?.damage || burn) aftermath(s,air);
    if(!light?.strength || s.interior || s.customCast || Math.hypot(light.x-s.x,light.z-s.z)>125){
      if(beam?.enabled)beam.enabled=false;
      return;
    }
    const {heliX,heliY,heliZ,x,z}=light;
    const radius=light.radius*light.strength;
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
