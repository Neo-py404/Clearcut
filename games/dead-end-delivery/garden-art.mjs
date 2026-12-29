import { gardens, gardenPhase, crops } from './gardens.mjs';
import { festivalSite } from './parks.mjs';
import { sign } from './city-art.mjs';
import { lathe } from './canopy.mjs';

const {sin,cos,PI}=Math;
const wood=0x995135,leaf=0x439863,cream=0xfff3be;
export function planter(g,p,detail){
  const {x,z}=p;
  g.box(x,.068,z,3.68,.48,1.32,wood,.68);
  g.box(x,.55,z,3.62,.025,1.32,0x573636);
  for(const k of [-1,1]){
    g.box(x+.01,.51,z+k*.684,3.72,.13,.095,0xe59d5a);
    g.box(x+k*1.81,.52,z,.12,.12,1.28,0xde975a);
    if(!detail)continue;
    for(const u of [-1.71,0,1.71]){
      g.box(x+u,.05,z+k*.663,.105,.49,.085,0x552f34);
      g.box(x+u,.35,z+k*.664,.138,.063,.101,0x529086);
    }
    g.box(x,.25,z+k*.664,3.64,.041,.038,0x713d37);
    g.box(x+k*1.6,.56,z,.079,1.29,.088,0xe9ba7b);
    g.box(x+k*1.6,1.87,z,.14,.1,.14,cream);
  }
  if(!detail)return;
  g.box(x,1.73,z,3.51,.072,.091,wood);
  for(let i=-4;i<=4;i++){
    const u=x+.337*i;
    g.quad([u-.13,1.72,z],[u+.13,1.72,z],[u+.022,1.51,z+.029],[u-.018,1.51,z+.029],
      [0xffac35,0x22c398,0xff5c53][(i+6)%3],cream);
  }
  g.box(x,1.59,z,1.2,.39,.113,0x254949);
  for(const k of [-1,1])sign(g.lights||g,x,1.665,z+k*.062,'BEET',.051,cream,k);
}

const berry=[[0,0,0],[.3,.86,1],[.66,1,2],[.95,.69,3],[1,0,2]];
const drop=[[0,0,0],[.66,1,2],[1,0,3]];
const round=[[0,0,0],[.52,1,2],[1,0,3]];
const bud=[[0,0,0],[.31,1,1],[.78,.74,2],[1,0,3]];
function seedling(g,type,phase,x,z,seed){
  const height=[.43,.53,.78,.83,.63,.55][type]*(1+sin(seed)*.09)*[.32,.7,1][phase];
  g.box(x,0,z,.034,height,.033,0x4d783e);
  for(let i=0;i<(phase?6:5);i++){
    const a=seed+i*2.39,dx=cos(a),dz=sin(a),y=height*(.23+i*.068);
    const l=(phase?.33:.172)*(1-i*.039);
    const p=(u,h,v)=>[x+l*(dx*u+dz*v),y+l*h,z+l*(dz*u-dx*v)];
    const start=p(0,0,0),tip=p(1,.17,0),peak=p(.47,.39,0);
    const bright=type===1?0xb4ff93:0x99c65d;
    g.quad(start,p(.47,.18,-.39),tip,peak,i%2?0x28744a:leaf,bright);
    g.quad(start,peak,tip,p(.47,.18,.39),leaf,i%2?0x4bb24c:0x80af55);
  }
  if(phase!==2)return;
  if(type===3){
    for(let i=0;i<12;i++){
      const a=i*PI/6;
      const p=(r,da)=>[x+r*cos(a+da),height+r*sin(a+da),z+.05*sin(a*6+1)*r];
      g.quad(p(.059,0),p(.144,-.32),p(.228,0),p(.149,.32),0xe88f31,i%2?0xffd021:0xfff083);
    }
    lathe(g,x,height-.085,z,.17,.088,seed,6,berry,[0x662f1c,0x803f19,0x9f5627,0x572915],0,0);
  }else if(type===1||type===4){
    const lavender=type===4;
    const pal=lavender?[0x5e4093,0x8b5bcf,0xbf87fc,0xf7d1ff]:[0x168c52,0x4fbc77,0xa9ee91,0xe8ffae];
    for(const j of [-1,1]){
      const h=height-Math.abs(j)*.086;
      g.box(x+j*.116,h-.25,z,.024,.32,.027,leaf);
      lathe(g,x+j*.116,h,z,lavender?.29:.18,lavender?.069:.092,seed,4,bud,pal,j*.058,.09);
    }
  }else{
    const colors=type===5?[0x22397b,0x4755aa,0x778cdd,0xb1d3fc]:[0x9d283b,0xdd3940,crops[type].color,0xffab77];
    for(let k=0;k<(type===5?4:3);k++){
      const a=k*2.39+seed,u=x+.154*cos(a),v=z+.16*sin(a);
      const r=type===2?.113:type===0?.089:.067,y=height*(.55+.25*sin(a*1.7));
      lathe(g,u,y,v,r*2.17,r,a,type===5?4:5,type===0?drop:round,colors,0,.035);
      g.floor(u,y+r*2.05,v,r*.98,r*.75,0x6bb841);
    }
  }
}

// Centres are at least 60 m apart. Reuse at most 18 local meshes and
// one watering effect, independent of the number of beds in the saved city.
export function createGardenArt(pc,app,parent,material,lights,Geometry){
  const cache=[];
  let visible,spray,lanterns,arch;
  return s=>{
    const p=!s.interior&&s.x< -470&&gardens.find(b=>Math.abs(s.x-b.source.x)<30&&Math.abs(s.z-b.source.z)<30);
    const festival=p&&festivalSite(s)?.n===p.n;
    if(festival){
      if(!lanterns){
        const g=new Geometry(),beam=new Geometry();
        for(const k of [-1,1])beam.box(k*1.6,1.88,0,.087,1.62,.087,wood);
        const colors=[0xff585a,0xffcd61,0x57edcd,0xff8150];
        for(let i=-4;i<=4;i++){
          const x=i*.36,y=3.14+i*i*.016;
          beam.box(x,y,0,.37,.043,.044,0x4c2836);
          beam.box(x,y-.12,0,.044,.14,.044,wood);
          g.box(x,y-.34,0,.212,.234,.212,colors[(i+4)%4]);
          g.box(x,y-.28,0,.23,.035,.23,cream);
          g.box(x,y-.4,0,.044,.069,.044,0xffae48);
        }
        arch=beam.render(pc,app,parent,'Lichterfest · Bogen',material);
        lanterns=g.render(pc,app,parent,'Lichterfest · Lampions',lights);
      }
      arch.setPosition(p.source.x,.58,p.source.z);
      lanterns.setPosition(p.source.x,.58,p.source.z+.039*sin(s.time*2));
    }
    if(arch)arch.enabled=lanterns.enabled=!!festival;
    if(!p||!s.gardens){
      if(visible)visible.enabled=false;
      if(spray)spray.enabled=false;
      return;
    }
    const {crop,phase}=gardenPhase(s,p),k=crop*3+phase;
    if(!cache[k]){
      const g=new Geometry();
      for(let i=0;i<12;i++)seedling(g,crop,phase,((i%6)-2.5)*.516,i<6?-.285:.285,i*3.67);
      cache[k]=g.render(pc,app,parent,'Garten · '+crops[crop].name+' '+phase,material);
    }
    if(visible&&visible!==cache[k])visible.enabled=false;
    visible=cache[k];
    visible.enabled=true;
    visible.setPosition(p.source.x,.578,p.source.z);
    visible.setLocalScale(1,1+.023*sin(s.time*2.74+p.n),1);
    const age=s.time-s.sprinkler?.at;
    if(s.sprinkler?.plot===p.n&&age<1.38){
      if(!spray){
        const g=new Geometry();
        for(let i=0;i<38;i++)g.box(1.41*sin(i*12.2),.5+cos(i*6.59)*.5,.5*sin(i*4.9),.028,.084,.027,i%2?0x76eaff:cream);
        spray=g.render(pc,app,parent,'Garten · Wasser',lights);
      }
      spray.enabled=true;
      spray.setPosition(p.source.x,.64,p.source.z);
      spray.setLocalScale(1,.18+Math.sin(PI*age/1.38),1);
    }else if(spray)spray.enabled=false;
  };
}
