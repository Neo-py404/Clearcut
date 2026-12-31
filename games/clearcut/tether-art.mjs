import { selectedCourse } from './skyway.mjs';

// Reuse three hoops. A dark rim stays legible against snow and tower lights.
function hoop(pc,app,parent,lights,Geometry,index){
  const g=new Geometry(),tone=[0x60ffcd,0xffc04e,0x82c9ed][index];
  const point=(a,r)=>[Math.cos(a)*r,Math.sin(a)*r,0];
  for(let i=0;i<48;i++){
    const a=i*Math.PI/24,b=(i+1)*Math.PI/24;
    function arc(r,t,color){g.quad(point(a,r),point(b,r),point(b,t),point(a,t),color);}
    arc(.967,1,0x143047);
    arc(1,1.08,i%6===0?0xfffbe6:tone);
    arc(1.08,1.105,0x143047);
    if(i%12===0||i%12===11)arc(1.105,1.25,tone);
    if(!index&&i%3===0)arc(.28,.307,0xfff9ca);
  }
  return g.render(pc,app,parent,'Komet · slalom '+index,lights);
}

// Each polarity emits a pair of rotating bands and a short spark trail.
function inductionWave(pc,app,parent,lights,Geometry,key){
  const g=new Geometry(),tone=[0xff8763,0x65dffe,0xffcc49,0x65ffcd][key];
  for(let i=0;i<48;i++){
    const point=(a,r,h)=>[Math.cos(a)*r,h,Math.sin(a)*r];
    const a=i*Math.PI/24,b=(i+1)*Math.PI/24,white=i%6===0;
    for(let j=0;j<2;j++){
      if(j&&i%12>7)continue;
      const h=j*.32,r=j?.84:1,c=white?0xfffadb:tone;
      const v=[point(a,r,h),point(b,r,h),point(b,r-.074,h+.04),point(a,r-.074,h+.04)];
      g.quad(...v,c);g.quad(...v.reverse(),c);
    }
    if(i%3===0)g.box(Math.sin(a)*.6,.12+i%5*.16,Math.cos(a)*.6,.022,.145,.022,white?0xfffcee:tone);
  }
  return g.render(pc,app,parent,'Komet · pulse '+key,lights);
}

// Keep a single reusable mesh for the powered rescue line. Its near endpoint
// follows the animated gauntlet joint instead of the centre of the player.
export function createTetherArt(pc,app,parent,lights,Geometry) {
  let cable,hook;
  const rings=[],waves=[];
  let current;
  function build(){
    const rope=new Geometry(),magnet=new Geometry();
    rope.box(0,-.023,0,.046,.046,1,0x184352);
    rope.box(0,-.012,0,.055,.024,.998,0xffdf94);
    for(let i=0;i<18;i++)rope.box(0,-.034,i/18-.472,.068,.068,.013,i%2?0x58ffcf:0xffae3d);
    magnet.box(0,0,0,.21,.32,.21,0x274658);
    magnet.box(0,.21,0,.25,.072,.25,0x7efedd);
    magnet.box(0,.32,0,.36,.058,.36,0xffb059);
    cable=rope.render(pc,app,parent,'Komet · rescue line',lights);
    hook=magnet.render(pc,app,parent,'Komet · anchor',lights);
  }
  return function update(s,socket){
    const f=s.swing,a=f?.anchor;
    const wave=s.induction;
    if(current)current.enabled=false;
    if(wave&&s.time-wave.at<(wave.complete?.87:.41)){
      const key=wave.complete?3:!wave.good?0:wave.positive?1:2;
      const phase=(s.time-wave.at)/(wave.complete?.87:.41);
      const r=.31+phase*(wave.complete?5.4:wave.good?2.86:1.1);
      current=waves[key]??=inductionWave(pc,app,parent,lights,Geometry,key);
      current.enabled=true;
      current.setLocalScale(r,Math.max(.05,1-phase)*2,r);
      current.setEulerAngles(0,(wave.positive?1:-1)*220*phase,0);
      current.setPosition(wave.x,wave.y+.15*Math.sin(phase*Math.PI),wave.z);
    }
    if(f?.course||rings.length){
      const c=f?.course&&selectedCourse(s);
      for(let i=0;i<3;i++){
        const gate=c?.gates?.[f?.index+i];
        if(!gate){if(rings[i])rings[i].enabled=false;continue;}
        const r=rings[i]??=hoop(pc,app,parent,lights,Geometry,i);
        r.enabled=true;
        r.setLocalScale(c.radius,c.radius,1);
        r.setPosition(gate.x,gate.y,gate.z);
        r.setEulerAngles(0,c.angle*180/Math.PI,0);
      }
    }
    if(!a){
      if(cable)cable.enabled=hook.enabled=false;
      return;
    }
    if(!cable)build();
    const sn=Math.sin(s.heading),cs=Math.cos(s.heading);
    const p=socket??{x:s.x+.106*sn+.451*cs,y:f.y+1.642,z:s.z+.106*cs-.451*sn};
    const reach=Math.min(1,(s.time-f.at)/.13);
    const x=(a.x-p.x)*reach,y=(a.y-p.y)*reach,z=(a.z-p.z)*reach;
    const length=Math.hypot(x,y,z);
    cable.enabled=hook.enabled=length>.26;
    if(!cable.enabled)return;
    cable.setPosition(p.x+x*.5,p.y+y*.5,p.z+z*.5);
    cable.setLocalScale(1,1,length);
    cable.lookAt(p.x+x,p.y+y,p.z+z);
    hook.setPosition(p.x+x,p.y+y-.23,p.z+z);
  };
}
