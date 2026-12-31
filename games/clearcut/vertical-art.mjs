import {sign} from './city-art.mjs';
import {hospitalWing,roofLanding} from './premises.mjs';
import {buildingFor} from './map.mjs';

const navy=0x1c2a41,steel=0x50627b,gold=0xffbb57,mint=0x8af1cd,white=0xfff2de;
function panel(g,x,y,z,name,color=mint,width=2.8){
  g.box(x,y,z,width,.49,.11,navy);
  const size=Math.min(.063,(width-.22)/(name.length*4));
  sign(g,x,y+(.49-5*size)/2,z-.065,name,size,color);
}
function cross(g,x,y,z){
  g.box(x,y,z,.2,.65,.08,white);
  g.box(x,y+.22,z-.01,.64,.2,.09,white);
}
export function drawWard(g,r){
  if(!hospitalWing(r.id))return;
  const back=r.d/2-.34;
  if(!r.kind.startsWith('ward-')){
    if(r.unit&&r.unit!=='lobby'&&r.unit!=='clinic')return;
    const x=r.id==='b:6:-5:0'?2.46:0;
    g.box(x,0,back,1.86,2.38,.18,0x277a82);
    cross(g,x,1.29,back-.12);
    panel(g,x,2.25,back-.15,'EMPFANG',mint,2.09);
    return;
  }
  for(const side of [-1,1]){
    g.box(side*(r.w/2-.18),1,0,.11,.25,r.d-.32,0x307881);
    g.floor(side*.83,.025,0,.1,r.d-.47,0xe9daa0);
  }
  for(const f of r.fixtures){
    const {kind,x,z,w,h,color,tag}=f;
    if(kind==='wing-door'){
      const name=tag.toUpperCase();
      panel(g,x,2.08,z-.22,name,white,2.86);
      for(const side of [-1,1]){
        g.box(x+side*.46,1.42,z-.16,.65,.57,.08,0xaddad8);
        g.box(x+side*.11,.92,z-.18,.06,.38,.13,white);
      }
      for(let i=0;i<4;i++)g.floor(x,.027,back-.57-i*.78,.51,.53,color);
    }else if(kind==='scanner'){
      for(let i=0;i<16;i++){
        const t=i*Math.PI/8;
        g.box(Math.sin(t)*1.04,1.4+Math.cos(t)*1.04,z-.77,.48,.42,.23,white);
      }
      g.box(x,1.35,z-.71,1.29,.15,.075,mint);
    }else if(kind==='bars-physio'){
      g.box(x,0,z,w+.04,h+.06,4.05,0x75b9ae);
      for(let i=-3;i<=3;i++)g.floor(x,h+.065,z+i*.53,w-.28,.11,white);
      for(const side of [-1,1])g.box(x+side*.76,h+.05,z,.11,.14,4,0xe8ba79);
    }else if(kind==='bed'){
      g.box(x,h*.89,z+1,w*.68,.13,.63,white);
      g.box(x,h*.9,z-.43,w*.89,.08,1.78,0x5784a4);
    }else if(kind==='desk'&&r.kind==='ward-cafe'){
      for(let i=-3;i<=3;i++){
        g.box(i*.69,h,z,.5,.06,.47,white);
        g.box(i*.69,h+.06,z,.38,.11,.34,i%2?0xcb7449:0x71bb70);
      }
    }else if(kind==='desk'){
      g.box(x,h,z,.08,.35,.1,steel);
      g.box(x,h+.23,z,.81,.52,.12,navy);
      for(let i=-5;i<=5;i++)g.box(x+i*.06,h+.46+.07*Math.sin(i*2),z-.08,.059,.046,.06,mint);
    }
  }
  if(r.kind!=='ward-hall'){
    panel(g,0,2.64,back,r.name.split(' · ').at(-1).toUpperCase(),white,4.21);
    cross(g,0,1.68,back);
    g.floor(0,.032,r.kind==='ward-xray'?-1:1.6,1.47,.69,0x29897c);
  }
}

function cabin(g){
  g.box(0,-.2,0,5,.2,6,steel);
  g.box(0,3.47,0,5,.15,6,0x28364e);
  g.box(0,0,2.19,5,3.5,.19,navy);
  for(const side of [-1,1]){
    g.box(side*2.13,0,0,.2,3.5,5,0x755044);
    for(let i=0;i<14;i++)g.box(side*2,.1,-2.1+i*.31,.07,3.31,.25,0x9e6650);
    g.box(side*1.91,.9,0,.16,.1,4.5,gold);
    g.box(side*1.49,3.26,0,.23,.18,4.5,white);
    g.box(side*1.55,0,2.02,.86,3.45,.22,steel);
    g.box(side*1.2,0,1.9,.11,3.41,.15,gold);
    g.box(side*1.55,1.12,1.86,.47,.97,.15,navy);
    for(let i=0;i<4;i++)for(const x of [-.09,.09])g.box(side*1.55+x,1.24+i*.21,1.76,.087,.08,.08,i===2?gold:white);
    g.box(side*.88,0,2.05,.07,2.7,.12,white);
  }
  g.box(0,.26,2.05,2.2,2.41,.1,0x284764);
  g.box(0,2.64,1.74,2.27,.71,.12,navy);
}
function canopy(g){
  const colors=[navy,0xeb583d,gold,white,0xe54530,white,gold,0xeb583d,navy];
  const point=(i,z)=>[(i-4.5)*.7,4.63-.062*(i-4.5)**2-.14*z*z,z];
  for(let i=0;i<9;i++){
    for(let k=-2;k<2;k++){
      const z=k*.65,l=z+.65;
      g.quad(point(i,z),point(i+1,z),point(i+1,l),point(i,l),colors[i]);
    }
    for(const z of [-1.3,1.3]){
      const a=point(i,z),b=point(i+1,z);
      g.quad(a,b,[b[0],b[1]-.17,z],[a[0],a[1]-.17,z],colors[i]);
    }
  }
  for(const side of [-1,1])for(const z of [-1.1,1.1])for(const i of [0,2,4]){
    const [x,y]=point(i,z),p=side*.24;
    g.quad([p,1.28,0],[p+.032,1.28,0],[side*x+.032,y,z],[side*x,y,z],navy);
  }
}
export function verticalScenes(pc,app,root,Geometry,material,cameraDistance){
  const mesh=(name,fn,parent=root)=>{
    const g=new Geometry();
    fn(g);
    return g.render(pc,app,parent,name,material);
  };
  let car,door,display,number,chute,landing;
  return (s,camera,height,portrait)=>{
    const ride=s.liftTrip,f=s.plunge;
    if(car)car.enabled=!!ride;
    if(chute)chute.enabled=!!f?.open;
    if(landing)landing.enabled=!!s.onRoof&&!f;
    if(ride){
      if(!car){
        car=mesh('Lift cabin',cabin);
        car.setPosition(0,-38,0);
        door=[-1,1].map(side=>mesh('Sliding lift door',g=>{
          g.box(0,0,0,1.12,2.68,.16,0x9daec2);
          g.box(-side*.5,.03,-.096,.045,2.6,.04,steel);
          g.box(0,.2,-.086,.83,.11,.03,gold);
          g.box(0,1.35,-.086,.83,.81,.04,steel);
        },car));
      }
      const t=(s.time-ride.at)/ride.duration;
      const p=Math.max(0,Math.min(1,(t-.11)/.75));
      const level=Math.round(ride.from+(ride.to-ride.from)*p*p*(3-2*p));
      const label=ride.level==='roof'&&level===ride.to?'DACH':level?'ETAGE '+level:'EG';
      if(number!==label){
        display?.destroy();
        display=mesh('Floor display',g=>sign(g,0,2.797,1.654,label,.079,gold),car);
        number=label;
      }
      const offset=Math.max(0,1-Math.min(t,1-t)*7);
      door.forEach((d,i)=>d.setLocalPosition((i?1:-1)*(.57+offset*.9),0,1.94));
      camera.camera.fov=67+portrait*11;
      camera.setPosition(0,-36.34+.072*Math.sin(p*Math.PI*2),-1.34);
      camera.lookAt(0,-35.92,1.96);
      return true;
    }
    if(s.onRoof&&!f){
      const pos=roofLanding(buildingFor(s.onRoof));
      if(pos){
        if(!landing)landing=mesh('Roof station',g=>{
          g.floor(0,.04,0,1.88,1.84,gold);
          g.floor(0,.05,0,1.57,1.55,navy);
          for(let i=0;i<4;i++)g.floor(0,.06,.4-i*.17,.16+i*.23,.15,gold);
        });
        landing.enabled=true;
        landing.setPosition(pos.x,height,pos.z);
      }else if(landing)landing.enabled=false;
    }
    if(f?.pack&&!f.open){
      const x=Math.sin(f.yaw),z=Math.cos(f.yaw);
      camera.camera.fov=61+portrait*12;
      camera.setPosition(s.x+3.4*x+z*2.65,height+3.3,s.z+3.4*z-x*2.65);
      camera.lookAt(s.x,height+.45,s.z);
      return true;
    }
    if(f?.open){
      if(!chute)chute=mesh('Westkai rescue wing',canopy);
      const k=Math.max(.01,Math.min(1,(s.time-f.began)*2.8));
      chute.setLocalScale(k,.35+.65*k,k);
      chute.setPosition(s.x,height,s.z);
      chute.setEulerAngles(0,f.yaw*180/Math.PI,2.3*Math.sin(s.time*2));
      const x=Math.sin(f.yaw),z=Math.cos(f.yaw);
      camera.camera.fov=64+portrait*14;
      const reach=Math.min(7.4,Math.max(2,(s.time-f.began)*7));
      const arm=cameraDistance(s.x,s.z,-x,-z,reach,5.5,height,s).limit;
      camera.setPosition(s.x-x*arm,height+5.5,s.z-z*arm);
      camera.lookAt(s.x+x*2.4,height+.7,s.z+z*2.4);
      return true;
    }
    return false;
  };
}
