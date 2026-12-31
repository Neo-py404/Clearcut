import {sign} from './city-art.mjs';
import {terrainHeight} from './island.mjs';
import {parkGate,parkWalls} from './park-entry.mjs';
import {rides,trackFor,frameAt,gateFractions,plus,cross,unit,onRide,parkSupports} from './park-rides.mjs';

const ink=0x293453,cream=0xffeed6,gold=0xffbe4e,cherry=0xd93e5e,steel=0x6177a2,navy=0x284261;
const shade=(c,f)=>((c>>16)*f|0)<<16|((c>>8&255)*f|0)<<8|(c&255)*f|0;
const up=[0,1,0];
const offset=(frame,x,y)=>plus(plus(frame.p,frame.u,y),frame.r,x);

// Square stock with individual side shading. All pieces on one line share a
// single vertex-colour batch and the rails keep their cross section in a roll.
function stock(g,a,b,w,color) {
  const f=unit(plus(b,a,-1));
  const r=unit(cross(f,Math.abs(f[1])>.97?[1,0,0]:up)),u=cross(r,f);
  const end=p=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([x,y])=>plus(plus(p,r,x*w/2),u,y*w/2));
  const c=end(a),d=end(b);
  for(let j=0;j<4;j++)g.quad(c[j],c[(j+1)%4],d[(j+1)%4],d[j],shade(color,[.56,.78,1,.86][j]));
}

function rail(frame,side) {
  return [[-.09,-.12],[.09,-.12],[.09,.09],[-.09,.09]].map(([x,y])=>offset(frame,side*.64+x,y));
}
function drawTrack(g,light,id) {
  const track=trackFor(id),ride=rides[id];
  const steps=Math.ceil(track.length/.95);
  let prev=frameAt(track,0);
  for(let i=1;i<=steps;i++){
    const next=frameAt(track,i*track.length/steps);
    for(const side of [-1,1]){
      const a=rail(prev,side),b=rail(next,side);
      for(let j=0;j<4;j++)g.quad(a[j],a[(j+1)%4],b[(j+1)%4],b[j],
        [ink,ride.tone,cream,shade(ride.tone,.7)][j]);
    }
    const top=offset(next,0,-.44);
    stock(g,offset(prev,0,-.44),top,.39,ride.tone);
    if(i%2===0){
      stock(g,offset(next,-.97,-.22),offset(next,.97,-.22),.19,ride.tone);
      if(i%6===0)for(const side of [-1,1]){
        const [x,y,z]=offset(next,side*.9,-.14);
        light.box(x,y,z,.16,.12,.14,ride.trim);
      }
    }
    prev=next;
  }
  for(const {id:line,x,h:y,z,frame,radius,top} of parkSupports()){
    if(line!==id)continue;
    const ground=terrainHeight(x,z);
    g.box(x,ground,z,.92,.68,.92,navy);
    g.box(x,ground+.6,z,.4,y-ground-.6,.4,steel,.44);
    if(radius){
      stock(g,[x,y,z],top,.42,navy);
      stock(g,[x,y-3.2,z],top,.29,steel);
    }else if(frame)for(const side of [-1,1])stock(g,[x,y-1.7,z],offset(frame,side*.94,-.29),.14,navy);
    for(let h=ground+2;h<y-3;h+=4)g.box(x,h,z,.48,.23,.48,ride.tone);
  }
  for(const fraction of gateFractions){
    const frame=frameAt(track,fraction*track.length);
    const ring=(a,r)=>offset(frame,Math.cos(a)*r,1.31+Math.sin(a)*r);
    for(let n=0;n<16;n++){
      const a=n*Math.PI/8,b=a+Math.PI/8;
      stock(g,ring(a,2.52),ring(b,2.52),.39,n%2?ink:ride.tone);
      stock(light,ring(a,2.28),ring(b,2.28),.11,n%2?ride.trim:cream);
    }
  }
  // Individual launch decks with scalloped platform edges.
  const start=frameAt(track,0);
  for(const side of [-1,1]){
    const [x,y,z]=offset(start,side*2,-.22);
    g.box(x,y-.38,z,9.5,.34,1.85,navy);
    g.box(x,y-.04,z,9.5,.1,1.84,cream);
    for(let j=-4;j<=4;j++){
      g.box(x+j,y-.64,z,1,.24,1.78,j%2?ride.tone:cream);
      g.box(x+j,y,z-side*.81,.09,1.01,.09,steel);
    }
    g.box(x,y+1,z-side*.81,8.37,.13,.12,ride.tone);
  }
}

function perimeter(g,light){
  const {x,z}=parkGate;
  for(const p of parkWalls){
    const wide=p.w>p.d,len=wide?p.w:p.d,panels=Math.ceil(len/3.3);
    function block(u,y,w,h,d,c,mesh=g){
      mesh.box(p.x+(wide?u:0),y,p.z+(wide?0:u),wide?w:d,h,wide?d:w,c);
    }
    block(0,-.06,len,.63,.62,ink);
    block(0,.57,len,2.41,.49,0x277583);
    block(0,2.98,len,.27,.66,cream);
    block(0,2.77,len,.13,.54,gold);
    for(let j=0;j<panels;j++){
      const u=-len/2+(j+.5)*len/panels;
      block(u,1.1,len/panels-.48,1.27,.51,0x318897);
      for(let k=-2;k<=2;k++)block(u,1.69+k*.14,.17+(2-Math.abs(k))*.28,.14,.54,k?cream:gold);
    }
    for(let j=0;j<=panels;j++){
      const u=(len-.38)*(j/panels-.5);
      block(u,0,.32,3.33,.59,navy);
      block(u,3.33,.33,.19,.33,gold,light);
    }
  }
  // A candy-striped pair of pilasters frames the only break in the wall.
  for(const side of [-1,1]){
    const post=x+side*2.9;
    g.box(post,0,z,.8,5.25,.8,cherry);
    for(let i=0;i<5;i++)g.box(post,.35+i*.68,z,.84,.25,.84,cream);
    g.box(post,0,z,.94,.4,.96,ink);
    light.box(post,5.25,z,.47,.48,.47,gold);
  }
  g.box(x,3.45,z,6.94,1.76,.77,ink);
  g.box(x,3.58,z,6.66,1.48,.81,cherry);
  for(const side of [-1,1]){
    sign(light,x,3.88,z+side*.42,'LUNAPARK',.176,cream,side);
    for(let j=-8;j<=8;j++)light.box(x+j*.385,4.9,z+side*.43,.125,.125,.08,gold);
  }
  g.box(254.2,1.21,z,3.89,1.23,.73,ink);
  sign(light,254.2,1.49,z-.39,'KASSE',.135,gold);
  for(let j=0;j<3;j++){
    const a=256.36+j*.16;
    light.box(a,1.41+j*.13,z-.34,.17,.83-j*.26,.18,gold);
  }
}

function station(g,light) {
  // The existing two concessions anchor the marquee. Keep the central ticket
  // lane free for the original wheel, delivery stop and pedestrians.
  for(const [x,z,color] of [[250,334,cherry],[271,337,0x218886]]){
    g.box(x,3,z,.23,4.5,.23,navy);
    g.box(x,4.1,z,3.7,1.13,.22,ink);
    sign(light,x,4.31,z-.13,x===250?'POPCORN':'MINZE',.12,cream);
    for(let j=0;j<6;j++)g.box(x+.23+j*.33,6.06+j*.082,z,.34,1.17-j*.16,.12,j%2?gold:color);
    light.box(x,7.49,z,.39,.37,.39,gold);
  }
  for(let j=0;j<36;j++){
    const p=t=>[250+21*t,6.18-Math.sin(Math.PI*t)*2.18,334+3*t];
    const a=p(j/36),b=p((j+1)/36);
    stock(g,a,b,.054,ink);
    const color=[gold,0x77ffe2,0xff8497,cream][j%4];
    if(j%2){
      const c=plus(p((j+.5)/36),up,-.55);
      g.quad(a,b,c,c,color,shade(color,.81));
    }else light.box(a[0],a[1]-.16,a[2],.145,.19,.15,color);
  }
  for(const side of [-1,1])for(let j=0;j<10;j++){
    const x=260+side*(2.35+.13*j),z=324+j*1.31;
    g.floor(x,.114,z,.3,1.19,j%2?cream:cherry);
    if(j%2===0)light.floor(x,.119,z,.19,.26,gold);
  }
  for(const side of [-1,1]){
    const x=260+side*4.6;
    g.box(x,1.12,337.91,1.68,2.67,.17,ink);
    for(let i=0;i<3;i++){
      const y=1.25+i*.8;
      g.box(x,y,337.77,1.47,.7,.16,rides[i].tone);
      sign(light,x,y+.09,337.67,'0'+(i+1),.104,cream);
    }
  }
}

function train(g,ride,rear) {
  const color=ride.tone;
  g.box(0,.2,0,1.78,.3,2.35,ink);
  g.box(0,.47,0,1.85,.28,2.24,color);
  for(const side of [-1,1]){
    g.box(side*.81,.6,0,.25,.4,2.21,color);
    g.box(side*.81,1,0,.23,.11,2.21,ride.trim);
    for(const z of [-.74,.74])g.box(side*.64,.08,z,.28,.36,.38,navy);
  }
  g.box(0,.67,-.96,1.65,.29,.38,color);
  g.box(0,.97,-.96,1.75,.08,.36,ride.trim);
  g.box(0,.86,-.78,1.12,.12,.15,ink);
  g.box(0,.7,.7,1.42,.76,.24,navy);
  g.box(0,1.048,-.96,.75,.04,.26,ink);
  for(let k=-3;k<=3;k++)g.box(k*.095,1.09,-.96,.064,.017,.14,k%2?cream:ride.tone);
  for(const side of [-1,1]){
    g.box(side*.47,1.04,-.96,.052,.024,.32,navy);
    for(const x of [.58,.69])g.box(side*x,1.04,-.96,.044,.02,.05,ink);
    g.box(side*.83,.52,.04,.22,.37,.84,ride.trim);
    g.box(side*.93,.59,.04,.06,.21,.57,navy);
    for(const z of [-.19,.04,.27])g.box(side*.966,.65,z,.025,.08,.08,cream);
  }
  if(rear)passengers(g);
}

function passengers(g,front=false) {
  for(const side of front?[0]:[-1,1]){
    const x=side*.37,skin=side>0?0x965f4a:0xe2a172,hair=side>0?0x302339:0x67332c;
    g.box(x,.74,.1,.5,.53,.43,front?cherry:side>0?cream:0x239986);
    g.box(x,1.27,.14,.44,.45,.46,skin);
    g.box(x,1.64,.14,.48,.16,.48,front?cherry:hair);
    g.box(x,1.41,.36,.47,.26,.08,hair);
    if(front)g.box(x,1.63,-.17,.49,.05,.23,cherry);
    for(const edge of [-1,1]){
      g.box(x+edge*.1,1.46,-.095,.059,.082,.016,ink);
      g.box(x+edge*.29,.94,.09,.14,.76,.16,skin);
      g.box(x+edge*.18,.86,-.175,.07,.43,.09,navy);
    }
    g.box(x,.82,-.21,.61,.12,.12,ink);
  }
}

export function createLunaPark(pc,app,root,material,lights,Geometry) {
  const park=new pc.Entity('Lunapark · Hochbahnen',app);
  root.addChild(park);
  const batch=(name,draw)=>{
    const g=new Geometry(),light=new Geometry();
    draw(g,light);
    g.render(pc,app,park,name,material);
    light.render(pc,app,park,name+' · Licht',lights);
  };
  batch('Festplatz',station);
  batch('Eingang',perimeter);
  const shutter=new Geometry();
  for(let j=0;j<12;j++){
    shutter.box(parkGate.x+(j-5.5)*.41,0,parkGate.z,.405,parkGate.h,.28,j%2?cream:cherry);
  }
  shutter.box(parkGate.x,1.08,parkGate.z,4.9,1.16,.42,ink);
  sign(shutter,parkGate.x,1.32,parkGate.z-.23,'EINGANG',.134,cream);
  const gate=shutter.render(pc,app,park,'Einlass',material);
  const lines=rides.map((ride,id)=>{
    batch(ride.name,(g,light)=>drawTrack(g,light,id));
    const cars=[0,1,2].map(index=>{
      const g=new Geometry();
      train(g,ride,index>0);
      return g.render(pc,app,park,ride.name+' · '+index,material);
    });
    const pilot=new Geometry();
    passengers(pilot,true);
    const rider=pilot.render(pc,app,cars[0],ride.name+' · Fahrer',material);
    return {cars,rider,track:trackFor(id),id};
  });
  return (s,visible)=>{
    park.enabled=visible;
    if(!visible)return;
    gate.enabled=!s.parkPass;
    for(const {cars,rider,track,id} of lines){
      const run=onRide(s)&&s.parkRide.id===id?s.parkRide:null;
      rider.enabled=!run||run.outside;
      const distance=run?run.distance:s.time*(11+id*2)+id*50;
      cars.forEach((car,i)=>{
        const frame=frameAt(track,distance-i*2.68);
        car.setPosition(...frame.p);
        car.lookAt(...plus(frame.p,frame.f),...frame.u);
      });
    }
  };
}
