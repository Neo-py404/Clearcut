import { nordActivity } from './nordglas-art.mjs';
import { buildingFor } from './map.mjs';
import {terrainHeight} from './island.mjs';
import {lathe} from './canopy.mjs';
import {relayId} from './summit.mjs';
import {relayRoof} from './summit-art.mjs';

const bloom=[[0,0,0],[.22,.92,1],[.54,1,2],[.78,.71,3],[1,0,4]];
const flame=[[0xa42a25,0xff5f32,0xffb852,0xffed9f,0xff803c],
  [0xc32f2a,0xe34625,0xff7939,0xfdc364,0xffe794]];
const dust=[0x463f52,0x615869,0x817682,0x95888b,0xc3a599];

function fallingSection(g,b,section,i){
  const width=b.w-.14,depth=b.d-.16,glass=b.tower==='jade'?0x315568:0x414865;
  g.box(0,0,0,width-.17,section,depth-.16,i%2?0x696877:0x827a84);
  const floors=Math.max(1,Math.min(7,Math.round(section/3.3))),pitch=section/floors;
  for(let j=0;j<floors;j++){
    const y=pitch*(j+.21);
    g.box(0,y,0,width,pitch*.61,depth,glass);
    g.box(0,y+pitch*.61,0,width+.07,pitch*.088,depth+.06,0xa6a0a1);
    for(const side of [-1,1]){
      const lit=(j*3+i+side)%5;
      if(lit>0)g.box(width*(lit-2.5)*.19,y,side*(depth/2+.014),width*.17,pitch*.6,.045,lit===1?0xffbb70:0x76b4be);
      if((i+j)%3===1)g.box(side*(width/2+.014),y,depth*.19,width*.004,pitch*.6,depth*.37,0xd59d71);
    }
  }
  for(let j=-2;j<=2;j++){
    g.box(j*width*.19,0,0,.22,section,depth+.14,0xb2a49a);
    g.box(0,0,j*depth*.19,width+.14,section,.22,0x817683);
  }
  g.box(0,section-.34,0,width+.34,.36,depth+.3,0xa79794);
  if(i===3){
    g.box(0,section,0,width*.92,.14,depth*.92,0x4b4757);
    g.box(-width*.22,section+.12,-depth*.17,width*.32,1.3,depth*.4,0x93888c);
    for(let k=0;k<3;k++){
      g.box(width*.24,section+.12,depth*(k-.8)*.18,1.84,1.04,1.64,0x88808a);
      g.box(width*.24,section+1.17,depth*(k-.8)*.18,1.37,.08,1.28,0x3e4354);
    }
    g.box(width*.3,section+.15,-depth*.33,.19,3.2,.19,0x97868a);
    g.box(width*.3,section+3.25,-depth*.33,.32,.4,.32,0xff6051);
  }
}

// Baked into the regular streamed tile. The concrete podium matches the
// original footprint so low walls never turn into invisible blockers.
export function closedSite(mesh,b,detail,baseY=0){
  const g=baseY?{box:(x,y,z,...rest)=>mesh.box(x,y+baseY,z,...rest)}:mesh;
  const pump=b.kind==='fuel',x=b.x,z=b.base??b.z;
  const w=pump?3.38:b.w,d=pump?1.14:b.d,h=pump?.81:2.8;
  g.box(x,.13,z,w,h*.72,d,0x403946);
  const narrow=pump?.02:.19;
  g.box(x,.15+h*.6,z,w+narrow,.22,d+narrow,0x645662);
  const n=pump?3:6;
  for(let i=0;i<n;i++){
    const k=Math.sin(31.4*x+z*3.81+i*2.39);
    const px=x+w*((i+.5)/n-.5);
    g.box(px,h*.63,z-k*d*.15,w/n*.91,(.5+.33*k)*h,d*(.42+Math.abs(k)*.23),i%2?0x736472:0x554e5a);
    if(!pump)g.box(px,h*.67,z+d*.36,w*.025,h*(1.26+.6*k),.38,0x4e4246);
  }
  if(!detail)return;
  const y=pump?.58:1.3;
  const sw=pump?.39:1.12;
  for(const side of [-1,1]){
    const edge=z+(d*.5+.052)*side;
    g.box(x,y,edge,sw*6,.42,.084,0x241f2c);
    for(let i=0;i<6;i++)g.box(x+(i-2.5)*sw,y+.01,edge+side*.046,sw*.59,.4,.04,0xe99746);
  }
}

// Four masonry sections settle on separate curves, followed by expanding
// dust and airborne pixel fragments. No per-frame buffers; timed parts are
// returned to the existing worksite pool after the last ember fades.
export function cityConsequences(s,item){
  const d=s.siteDamage;
  if(!d)return;
  const time=s.time;
  if(s.nordglas)nordActivity(s,item);
  if(d.pending){
    const b=buildingFor(d.pending.id);
    if(b&&Math.hypot(s.x-b.door.x,s.z-b.door.z)<35){
      const p=b.door;
      item('site:signal','armed',g=>{
        g.box(0,0,0,.62,.58,.54,0xd7514d);g.box(0,.14,0,.64,.24,.565,0xf6dfb3);
        g.box(0,.59,0,.25,.06,.21,0xffb63c);
      },p.x,terrainHeight(p.x,p.z)+.12,p.z+.29);
      if(Math.sin(time*18)>0&&!s.stillCuts)item('site:light','dot',g=>g.box(0,0,0,.12,.11,.12,0xfff6be),p.x,.82,p.z+.29);
    }
  }
  for(const p of Object.values(d.closed)){
    const age=time-p.at;
    if(age<0||age>5.2||Math.hypot(p.x-s.x,p.z-s.z)>105)continue;
    const b=buildingFor(p.id),x=p.x,z=p.z,base=b?.baseY??terrainHeight(x,z),key='dust-'+p.id;
    if(p.id===relayId&&!s.stillCuts){
      for(const i of [-1,1]){
        const t=age/(1.08+i*.09);
        if(t>=1)continue;
        const y=base+b.h+5.4*t-(b.h+5.4)*t*t;
        item(key+'gable'+i,p.at,g=>{
          relayRoof(g,i);
          g.box(i*.076,-.09,0,.15,.14,b.d,0xe6c59d);
          g.box(i*6.16,-1.61,0,.35,.19,b.d,0x895441);
        },x+i*t*2,y,z+i*t*.61,i*t*.27,i*t*.53);
      }
    }else if(b&&!s.stillCuts&&!p.memorial){
      const section=(b.h-2)/4;
      let y=base+2.5;
      for(let i=0;i<4;i++){
        const t=Math.max(0,(age-i*.17)/(1.14+i*.16));
        if(t>=1)continue;
        const off=Math.sin(i*7.36)*t*t*2;
        const block=item(key+'floor'+i,p.at,g=>fallingSection(g,b,section,i),x+off,y,z+off*.7,off*.021,off*.043);
        const scale=Math.max(.025,1-t*t);
        block.setLocalScale(1,scale,1);
        y+=section*scale;
      }
    }
    if(s.stillCuts)continue;
    if(age<1.4&&!p.memorial){
      const phase=age/1.4;
      const size=.21+Math.sin(Math.PI*Math.sqrt(phase));
      const target=p.id===relayId?p:b?.door||p;
      const flare=item(key+'burst',p.at,g=>{
        for(let i=0;i<9;i++){
          const a=i*2.4,h=1.85+i*.32;
          lathe(g,Math.sin(a)*1.38,.25*i,Math.cos(a)*1.27,h,1+i*.07,a,6,bloom,flame[i%2],.2,.125);
          const r=1.6+.3*i;
          g.box(Math.cos(a)*r,.57*i+.6,Math.sin(a)*r,.14,.24,.14,0xffdc7c);
        }
      },target.x,base+(p.id===relayId?b.h*.52:.18),target.z,age);
      flare.setLocalScale(size,size,size);
    }
    const count=b?6:3;
    for(let i=0;i<count;i++){
      const t=(age-i*.146)/4.04;
      if(t<0||t>=1)continue;
      const a=i*2.4,rad=(b?b.w*.39:1.1)+t*(b?7:2.2);
      const part=item(key+'cloud'+i,p.at,g=>{
        lathe(g,0,0,0,1,.6,i,7,bloom,dust,.14,.09);
        lathe(g,-.32,.29,.1,.89,.43,a,6,bloom,dust,.12,.12);
        for(let k=0;k<4;k++)g.box(.67*Math.sin(a+k*3.72),k*.17,.66*Math.cos(a+k*3.72),.069,.065,.059,0x464254);
      },x+Math.sin(a)*rad+t*1.4,base+.15+t*(b?7:4),z+Math.cos(a)*rad,a+t,t*.14);
      const size=Math.max(.04,(b?6.25:2.18)*Math.sin(Math.PI*Math.sqrt(t)));
      part.setLocalScale(size,size,size);
    }
  }
}
