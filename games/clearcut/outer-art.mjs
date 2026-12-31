import {airports,south,harbour,haven,cabin,plotSign,walls,furniture,bundles,bags,trolley,ridgeFlag,underCabinRoof} from './outer-islands.mjs';

const navy=0x223349, ocean=0x117a8e, mint=0x6bdfc2, gold=0xffbd4a, orange=0xd25436;
const ivory=0xffefd4, wood=0x9b5940, timber=0xd89152, glass=0x30647c, dark=0x33293a;
const both=[-1,1];
function planeMark(g,x,y,z,scale,color) {
  g.box(x,y-.5*scale,z,.14*scale,scale,.04,color);
  g.box(x,y+.04*scale,z,.92*scale,.14*scale,.04,color);
  g.box(x,y-.48*scale,z,.46*scale,.11*scale,.04,color);
  for(const side of both)g.box(x+.38*scale*side,y-.05*scale,z,.14*scale,.1*scale,.04,color);
}
function terminal(g,a){
  const {x,z,y,desk}=a;
  const lodge=a===haven, large=a===harbour;
  const color=lodge?wood:ocean;
  for(const p of a.frame) {
    const {x,y,z,w,h,d}=p;
    switch(p.role){
      case 'belt':
        g.box(x,y,z,w,.36,d,navy);
        g.box(x,y+.36,z,w,.21,d,0x959ba8);
        for(let i=-7;i<=7;i++)g.box(x+i*.197,y+.54,z,.17,.09,d-.12,dark);
        for(const side of both)g.box(x+side*1.52,y+.53,z,.11,.18,d+.06,gold);
        break;
      case 'back':
        g.box(x,y,z,w,h,d,lodge?timber:glass,.72);
        for(let i=-Math.floor(w/3.8);i<=w/3.8;i++){
          g.box(x+i*1.85,y,z, .095,h,d+.13,lodge?wood:navy);
          if(!lodge)g.box(x+i*1.85+.49,y+1.17,z+.18,.73,h*.35,.045,0x6998a1);
        }
        g.box(x,y+.25,z,w,.69,d+.14,color);
        g.box(x,y+h-.98,z,w,.16,d+.15,mint);
        break;
      case 'column':
        g.box(x,y,z,w,h,d,ivory,.72);
        g.box(x,y,z,.58,.64,.58,color);
        g.box(x,y+h-.47,z,.67,.47,.67,navy);
        break;
      case 'roof':
        g.box(x,y,z,w,h,d,navy);
        g.box(x,y+.19,z,w+.12,.32,d+.12,color);
        g.box(x,y+.63,z,w+.41,.13,d+.32,ivory);
        g.floor(x,y+.765,z,w-.37,d-.54,large?glass:color);
        g.box(x,y-.58,z+d*.5,4.35,1.27,.26,navy);
        planeMark(g,x-1.33,y+.08,z+d*.5+.16,.92,ivory);
        for(let j=0;j<3;j++)g.box(x-.24+j*.72,y-.23,z+d*.5+.16,.48,.63,.06,j===0?gold:mint);
        break;
      case 'kiosk':
        g.box(x,y,z,w,h,d,navy);
        g.box(x,y+.31,z,w+.04,.39,d+.08,color);
        g.box(x,y+h-.13,z,w+.16,.13,d+.14,ivory);
        g.box(x-.73,y+h,z,.81,.59,.14,navy);
        g.box(x-.73,y+h+.04,z+.08,.72,.5,.04,mint);
        g.box(x-.91,y+h+.3,z+.11,.3,.13,.04,ocean);
        g.box(x-.73,y+h+.15,z+.11,.6,.06,.04,navy);
        g.box(x+.94,y+h,z+.2,.6,.16,.43,ivory);
        g.box(x+.94,y+h+.16,z+.2,.44,.023,.15,gold);
        g.box(x,y+h+.39,z-1,.39,.76,.32,navy);
        g.box(x,y+h+1.05,z-1,.59,.34,.31,gold);
        g.box(x,y+h+1.16,z-.82,.33,.082,.04,navy);
        break;
      case 'bench':
        for(const k of both)g.box(x+1.32*k,y,z,.12,.47,.48,navy);
        for(let j=-1;j<=1;j++){
          g.box(x+j*1.11,y+.43,z,1.05,.11,.73,gold);
          g.box(x+j*1.11,y+.52,z-.32,1.05,.48,.13,orange);
        }
        break;
      case 'pole':
        g.box(x,y,z,w,h,d,navy);
        g.box(x,y,z,.61,.41,.61,ivory);
        g.box(x,y+2.17,z,1.52,1.42,.33,ocean);
        planeMark(g,x,y+2.87,z+.191,1.09,ivory);
        planeMark(g,x,y+2.87,z-.191,1.09,ivory);
        g.box(x,y+3.59,z,1.61,.13,.42,gold);
        break;
      case 'tower':
        g.box(x,y,z,w,h-4,d,ivory,.68);
        for(let i=1;i<20;i+=2)g.box(x,y+i,z,w+.06,.54,d+.06,ocean);
        g.box(x,y+19.7,z,11,.65,11,navy);
        g.box(x,y+20.35,z,10,3.64,10,glass);
        for(let i=-4;i<=4;i+=2){
          g.box(x+i,y+20.35,z,.13,3.66,10.1,mint);
          g.box(x,y+20.35,z+i,10.1,3.66,.13,mint);
        }
        g.box(x,y+24,z,11.3,.92,11.3,navy);
        g.box(x,y+24.72,z,11.34,.32,11.34,gold);
        g.box(x,y+25,z,3,1.85,3,ivory);
        g.box(x,y+26.84,z,.29,5,.29,navy);
        g.box(x,y+31.77,z,.56,.62,.56,orange);
        break;
      case 'hangar':
        g.box(x,y,z,w,h,d,0x9baca7,.7);
        g.box(x,y,z,w-3,h-2,d+.03,navy);
        for(let i=-12;i<=12;i+=3)g.box(x+i,y,z,2.86,h-2.1,d+.12,glass);
        g.box(x,y+h-1.75,z,w+.3,.53,d+.36,orange);
        for(let i=0;i<4;i++)g.box(x,y+h+i*.85,z,w+1-i*3.9,.85,d+.5,ivory);
        break;
    }
  }
  const paving=lodge?0xb99064:0x727986;
  // The city runway has a raised concrete verge. Keep its painted markings
  // above the grass while leaving the existing runway edge stripe intact.
  const base=y+(a===south?.104:0);
  g.floor(desk.x+8,base+.038,z-2,large?53:36,large?29:9,paving);
  if(!lodge){
    const length=large?28:8;
    for(let i=-4;i<=3;i++)g.floor(desk.x+11+i*4.2,base+.05,z-2,.031,length,0x585d6b);
    g.floor(desk.x+4,base+.049,z+1.2,19,.086,ivory);
    for(const k of both)g.floor(desk.x+4,base+.052,z+k*.92,16.6,.068,gold);
  }
  g.floor(x,base+.045,a.apronZ+(a===south?3.9:0),19,a===south?8:16,paving);
  g.floor(x,base+.055,(a.apronZ+z)/2,5,z-a.apronZ,0x484951);
  g.floor(x,base+.067,z,4.41,3.22,ocean);
  g.floor(x,base+.075,z,3.97,2.78,navy);
  for(const k of both)g.floor(x+1.57*k,base+.082,z,.15,2.5,ivory);
  for(let u=0;u<6;u++){
    const dx=x-17+u*2.58;
    for(const k of both)for(let j=0;j<3;j++)g.floor(dx+j*.21,base+.064,z+k*(2-j)*.24,.26,.34,gold);
  }
  if(large){
    g.floor(x+23,y+.027,z+5,31,19,0x646d7a);
    for(const k of both)g.floor(x+23,y+.054,z+5+k*8.85,30.8,.16,gold);
    g.floor(x-44,y+.032,z+3,12,19,0x6f7686);
    g.box(trolley.x,y+.6,trolley.z-1.5,1.29,1.14,.54,navy);
    g.box(trolley.x,y+1.72,trolley.z-1.5,1.41,.16,.68,gold);
    g.box(trolley.x,y+1.09,trolley.z-1.19,.71,.44,.09,mint);
    g.box(trolley.x,y+1.49,trolley.z-1.19,.36,.13,.09,mint);
    for(const bag of bags){
      for(const k of both){
        g.floor(bag.stop.x,base+.076,bag.stop.z+k*1.52,3.24,.18,bag.color);
        g.floor(bag.stop.x+k*1.52,base+.076,bag.stop.z,.18,3.24,bag.color);
      }
    }
    g.floor(x,y+.018,z+17,86,24,0x5c5861);
    for(let i=-8;i<=8;i++)g.floor(x+i*4.9,y+.03,z+23,2.3,.19,ivory);
    for(let i=0;i<=8;i++)g.floor(desk.x-3+i*.82,y+.047,z+21,.44,14,ivory);
    for(const side of both){
      for(let j=0;j<4;j++){
        const u=x+side*(58+j*17);
        g.floor(u,y+.04,z-6,16.91,39,0x757880);
        g.floor(u,y+.052,z-10,12,.14,ivory);
        g.floor(u,y+.054,z-12,.12,21,gold);
      }
    }
    for(let i=0;i<8;i++){
      const u=x+11+i*2.8;
      g.floor(u,y+.042,z+16,2.48,6.1,0x556578);
      g.floor(u-1.29,y+.045,z+16,.11,6.2,ivory);
    }
  }
}
function runway(g,a,inside){
  const {x,runZ:z,halfWidth:r}=a;
  const y=a.y+.021,small=a===haven;
  const half=small?7:12;
  for(let j=-r;j<r;j+=8){
    const u=x+j+4;
    if(!inside(u,z))continue;
    g.floor(u,y,z,8,2*half,small?0x807254:0x47485b);
    g.floor(u,y+.013,z,4,.28,ivory);
    for(const k of both){
      g.floor(u,y+.011,z+k*(half-.56),8,.16,small?gold:ivory);
      g.box(u,y,z+k*(half-.08),.27,.12,.27,Math.abs(j+4)>r-21?orange:mint);
      if(Math.abs(j+4)>r-11)for(let i=1;i<=4;i++)g.floor(u,y+.019,z+k*half*i*.175,5.7,half*.105,ivory);
    }
  }
}
export function drawOuter(g,x,z,size) {
  if(z> -325)return;
  const inside=(a,b)=>a>=x&&a<x+size&&b>=z&&b<z+size;
  for(const a of airports){
    if(inside(a.x,a.z))terminal(g,a);
    if(a!==south&&a.runZ>=z&&a.runZ<z+size)runway(g,a,inside);
  }
  if(inside(cabin.x,cabin.z)){
    // A driftwood boardwalk connects the landing field to the building site.
    // Inset planks keep the entire trail walkable.
    for(let i=0;i<30;i++){
      const t=i/29,u=haven.x+2*t+1.44*Math.sin(t*Math.PI),v=haven.z+4+21*t;
      g.floor(u,haven.y+.028,v,2.14+.22*Math.sin(i*2),.61,i%3?0xb78454:0xc89a65);
      for(const side of both)g.floor(u+.81*side,haven.y+.034,v,.1,.11,wood);
    }
    for(let i=0;i<42;i++){
      const angle=i*1.52,u=cabin.x+Math.cos(angle)*(10+(i%6)*2.57),v=cabin.z-7+Math.sin(angle)*(7+(i%4)*2);
      if(Math.abs(u-cabin.x)<6.8||v>cabin.z+5||Math.abs(u+795)<2&&Math.abs(v+764)<3)continue;
      const tint=i%4?0x637c48:0x3f7754;
      g.box(u,haven.y-.19,v,.93,.45,.82,tint);
      g.box(u+.24,haven.y+.18,v-.25,.64,.31,.67,tint);
      if(i%3===0)for(const side of both)g.box(u+side*.37,haven.y+.32,v+.12,.21,.16,.18,i%2?0xf5ae57:ivory);
    }
  }
  if(inside(ridgeFlag.x,ridgeFlag.z)){
    const {x,y,z}=ridgeFlag;
    g.box(x,y-.8,z,.28,4.67,.28,ivory);
    for(let i=0;i<4;i++)g.box(x+.27+i*.39,y+2.51+i*.11,z+Math.sin(i)*.17,.43,1.23-i*.12,.17,i%2?gold:orange);
    g.box(x,y+3.79,z,.41,.27,.41,gold);
    g.box(x,y+.34,z,.81,.32,.81,navy);
  }
}

const livery=[ocean,0xb84937,0x396951,0xe9a42f],cloth=[glass,timber,0x843d66];
function house(g,d,front){
  const {x,y,z}=cabin,color=livery[d.paint],cushion=cloth[d.decor];
  const s=plotSign;
  g.box(s.x,s.y,s.z,.14,1.57,.14,wood);
  g.box(s.x,s.y+.64,s.z,s.w,.96,s.d,navy);
  g.box(s.x,s.y+.82,s.z-.14,.56,.4,.06,d.stage===4?mint:gold);
  for(let i=0;i<4;i++)g.box(s.x,s.y+1.23+i*.07,s.z-.14,.79-i*.18,.08,.06,ivory);
  g.box(s.x,s.y+.82,s.z-.18,.16,.27,.06,navy);
  for(let i=0;i<4;i++)g.floor(x,y+.026,z-5.38-i*1.48,2.57,1.14,0xcbac85);
  if(d.stage<2){
    for(const u of both)for(const v of both){
      g.box(x+5.3*u,y,z+3.8*v,.21,.65,.21,wood);
      g.box(x+5.3*u,y+.46,z+3.8*v,.26,.22,.26,gold);
    }
    for(let i=0;i<10;i++)for(const k of both)g.floor(x+i-4.5,y+.03,z+k*3.8,.7,.1,ivory);
    if(!d.stage)return;
    g.box(x-2,y,z,2.9,.51,1.25,wood);
    for(let j=0;j<4;j++)g.box(x-2,y+.51,z-.48+j*.32,3.2,.12,.29,timber);
    return;
  }
  g.box(x,y-.14,z,12,.22,9.3,wood);
  for(let i=0;i<28;i++)g.floor(x,y+.087,z+(i-13.5)*.324,11.76,.3,i%2?0xc97f4b:timber);
  if(d.stage===2){
    for(const k of both)for(const j of both)g.box(x+k*5.4,y,z+j*3.9,.26,2.16,.26,wood);
    return;
  }
  for(const p of walls){
    const target=p.role==='front'?front:g;
    target.box(p.x,p.y,p.z,p.w,p.h,p.d,color,.68);
    for(let j=1;j<9;j++)target.box(p.x,p.y+j*.36,p.z,p.w+.032,.029,p.d+.032,wood);
  }
  for(const k of both){
    for(const v of both)g.box(x+k*5.4,y,z+v*3.9,.32,3.45,.32,ivory);
    front.box(x+k*1.34,y,z-3.9,.16,3.25,.34,ivory);
    for(const v of both){
      const u=x+k*3.48, w=z+v*3.9;
      const target=v<0?front:g;
      target.box(u,y+1.05,w,2.12,1.54,.34,ivory);
      target.box(u,y+1.14,w,1.93,1.34,.38,v<0&&d.stage===4?0xf8b057:glass);
      target.box(u,y+1.12,w,.09,1.37,.41,ivory);
      target.box(u,y+1.71,w,2,.084,.41,ivory);
      target.box(u,y+.99,w,2.4,.15,.64,wood);
    }
  }
  front.box(x,y+2.86,z-3.9,2.81,.47,.32,ivory);
  if(d.stage<4)return;
  for(const side of both){
    const u=x+side*1.74;
    front.box(u,y+1.55,z-4.14,.42,.61,.33,navy);
    front.box(u,y+1.63,z-4.17,.46,.39,.36,gold);
    front.box(u,y+2.14,z-4.18,.56,.12,.51,wood);
    front.box(x+side*3.4,y+.64,z-4.34,2,.28,.49,wood);
    for(let j=-2;j<=2;j++)front.box(x+side*3.4+j*.38,y+.89,z-4.34,.29,.28+(j%2)*.12,.33,j%2?0x71934f:0x417257);
  }
  for(const p of furniture){
    const {x,y,z,w,d}=p;
    g.box(x,y+.08,z,w,.44,d,wood);
    if(p.role==='bed'){
      g.box(x,y+.52,z,w,.19,d,ivory);
      g.box(x,y+.69,z-.44,w,.13,d-.85,cushion);
      g.box(x,y+.71,z+.92,w-.54,.19,.65,0xfff7e6);
      g.box(x,y+.83,z-.8,w,.03,.21,gold);
    }else if(p.role==='chair'){
      g.box(x,y+.51,z,w,.24,d,cushion);
      g.box(x,y+.62,z+.46,w,.73,.53,cushion);
      for(const k of both)g.box(x+k*1.63,y+.56,z,.26,.51,d,ivory);
    }else{
      g.box(x,y+.53,z,w,.49,d,timber);
      g.box(x,y+1,z,w+.08,.15,d+.07,dark);
      for(let i=0;i<4;i++)g.box(x,y+1.16,z+(i-1.5)*.51,.42,.45,.42,livery[i]);
    }
  }
  g.floor(x,y+.1,z,3.6,3.1,cushion);
  for(const k of both)g.floor(x,y+.11,z+k*1.16,3.28,.13,ivory);
  g.box(x,y+1.32,z+3.69,1.93,1.47,.13,wood);
  g.box(x,y+1.45,z+3.61,1.69,1.21,.05,mint);
  g.box(x,y+1.47,z+3.57,1.68,.5,.04,glass);
  g.box(x-.43,y+2.08,z+3.57,.34,.34,.04,gold);
  g.box(x+.27,y+1.91,z+3.54,.14,.62,.04,ivory);
  g.box(x+.27,y+2.32,z+3.51,.19,.21,.04,orange);
  g.box(x+.27,y+1.87,z+3.49,.52,.13,.03,navy);
}
function roof(g,d){
  const {x,y,z}=cabin;
  // Line the pitched roof on the inside. Everything shares the roof's mesh
  // so the overhead camera can lift the whole assembly off in a single go.
  for(const k of both){
    const end=x+k*5.4;
    g.quad([end,y+3.18,z-3.93],[end,y+3.18,z+3.93],[x,y+5.25,z+3.93],[x,y+5.25,z-3.93],wood,0xffbe7b);
    for(let i=1;i<6;i++){
      const u=x+k*i*.86,h=y+5.25-i*.33;
      g.box(u,h-.088,z,.075,.12,7.75,wood);
    }
  }
  for(const dz of [-2.58,0,2.58]){
    g.box(x,y+3.24,z+dz,10.74,.2,.22,wood);
    g.floor(x,y+3.24,z+dz,10.74,.22,0x683b32);
  }
  g.box(x,y+2.89,z,.051,.35,.051,navy);
  g.box(x,y+2.82,z,.48,.12,.48,navy);
  g.box(x,y+2.63,z,.37,.19,.37,0xffd578);
  g.floor(x,y+2.63,z,.37,.37,ivory);
  for(const k of both){
    const u=x+k*6.25,v=z+4.75,t=z-4.75;
    g.quad([u,y+3.31,t],[u,y+3.31,v],[x,y+5.62,v],[x,y+5.62,t],navy,glass);
    for(let j=0;j<10;j++){
      const h=y+3.21+2.32*j/10;
      g.box(x+(10-j)*.625*k,h,z,.13,.21,9.54,navy);
    }
    for(const side of both)g.quad([u,y+3.26,z+side*3.9],[x,y+3.26,z+side*3.9],[x,y+5.63,z+side*3.9],[x,y+5.63,z+side*3.9],livery[d.paint],timber);
  }
  g.box(x,y+5.57,z,.31,.19,9.75,navy);
  g.box(x+3.2,y+4,z+2.71,.76,2.26,.81,wood);
  g.box(x+3.2,y+6.17,z+2.71,.96,.24,1.06,ivory);
}
function materials(g,d,height){
  if(d.stage<=0||d.stage>=4)return;
  for(let i=(d.stage-1)*2;i<d.stage*2;i++){
    if(d.mask&(1<<i))continue;
    const p=bundles[i],{x,z}=p,y=height(x,z);
    const tint=p.type==='wood'?timber:p.type==='stone'?0x8394a0:p.type==='glass'?mint:glass;
    for(let j=0;j<3;j++)g.box(x,y-.24+j*.29,z,1.92-j*.23,.26,1.08,tint);
    for(const k of both)g.box(x+k*.48,y-.2,z,.095,.85,1.09,navy);
    g.box(x,y+1.09,z,.26,.34,.26,gold);
    g.box(x,y+1.35,z,.62,.17,.55,gold);
  }
}

function aircraft(g) {
  // Local +Z is the nose, so the same mesh serves gate, cruise and approach.
  g.box(0,.69,0,1.83,1.74,7.46,ivory,.79);
  g.box(0,.62,.51,1.44,.18,7.17,navy);
  g.box(0,2.35,-.18,1.56,.29,6.74,ivory);
  g.box(0,1.01,-.1,1.89,.38,7.34,ocean);
  g.box(0,1.41,-.1,1.87,.095,7.43,gold);
  for(const k of both){
    g.box(.65*k,.08,-1.1,.13,.68,.13,glass);
    g.box(.65*k,0,-1.1,.32,.42,.44,dark);
    g.box(.75*k,.14,-1.1,.18,.17,.24,0x958886);
    for(let j=0;j<6;j++){
      g.box(.924*k,1.65,-2.46+j*.82,.064,.49,.54,navy);
      g.box(.96*k,1.93,-2.44+j*.82,.02,.147,.46,glass);
    }
    g.box(.917*k,1.68,2.86,.078,.67,1.32,navy);
    g.box(.47*k,1.7,3.75,.81,.65,.13,glass);
    // Stepped wing tips and a bright leading edge give the plane a
    // distinguishable silhouette at cruising distance.
    g.box(3.42*k,1.34,.32,5.42,.31,2.28,ocean);
    g.box(3.42*k,1.52,1.35,5.51,.13,.31,ivory);
    g.box(6.26*k,1.35,.23,1.13,.29,1.8,gold);
    g.box(6.78*k,1.39,.16,.15,.87,1.26,orange);
    g.box(2.53*k,1.14,.96,.85,.78,2.57,navy);
    g.box(2.53*k,1.19,2.17,.79,.68,.26,gold);
    g.box(2.53*k,1.38,2.31,.29,.3,.47,glass);
    g.box(1.11*k,1.99,-4.31,2.17,.17,1.13,ivory);
    g.box(2.12*k,2,-4.31,.38,.2,1.13,orange);
  }
  g.box(0,.82,4.11,1.59,.87,.83,ocean);
  g.box(0,.98,4.65,1.16,.57,.43,gold);
  g.box(0,1.16,4.94,.72,.28,.28,ivory);
  g.box(0,.26,3.11,.16,.62,.16,glass);
  g.box(0,0,3.11,.39,.39,.43,dark);
  g.box(0,1.51,-4.35,1,.83,1.41,ivory);
  g.box(0,2.25,-4.61,.28,1.78,1.19,ocean);
  g.box(0,3.77,-4.75,.29,.58,.93,orange);
  g.box(0,3.38,-4.6,.31,.21,1.23,gold);
}
function propeller(g){
  g.box(0,-1.12,0,.14,2.24,.08,navy);
  g.box(0,-.074,0,2.24,.15,.08,navy);
  for(const k of both){
    g.box(k*1.02,-.075,0,.23,.15,.09,ivory);
    g.box(0,k*1.02-.112,0,.15,.224,.09,ivory);
  }
}

function suitcase(g,tint) {
  g.box(0,.12,0,.71,.74,.44,tint);
  for(const side of both){
    g.box(side*.21,.12,0,.075,.75,.46,navy);
    g.box(side*.28,0,0,.12,.16,.15,navy);
    g.box(side*.14,.82,0,.05,.26,.05,dark);
  }
  g.box(0,1.05,0,.33,.062,.07,dark);
  g.box(.09,.47,0,.19,.21,.49,ivory);
}
export function createOuterArt(pc,app,parent,material,Geometry,height) {
  function mesh(root,name,draw){
    const g=new Geometry();
    draw(g);
    return g.indices.length?g.render(pc,app,root,name,material):null;
  }
  let shell,props,retreat,cap,wall,key,shadow,luggage;
  return function update(s,first,eye) {
    const ride=s.crossing?.mode==='flight'?s.crossing:null;
    let a;
    if(!ride&&s.z< -210)a=airports.find(p=>Math.abs(p.x-s.x)<182&&Math.abs(p.z-s.z)<182);
    if(ride&&!first||a){
      if(!shell){
        shell=new pc.Entity('Inselflug',app);
        parent.addChild(shell);
        mesh(shell,'Küstenkurier',aircraft);
        shadow=mesh(parent,'Schatten',g=>{
          g.floor(0,0,0,2.06,9.58,0x444154);
          g.floor(0,0,.31,13.32,2.17,0x444154);
          g.floor(0,0,-4,4.24,.94,0x444154);
        });
        props=both.map(k=>{
          const prop=mesh(shell,'Rotor',propeller);
          prop.setLocalPosition(k*2.53,1.54,2.58);
          return prop;
        });
      }
      shell.enabled=true;
      shadow.enabled=!ride||ride.y<4;
      if(shadow.enabled){
        const position=ride?s:a;
        const z=ride?s.z:a.apronZ;
        shadow.setLocalPosition(position.x,height(position.x,z)+(z> -600?.191:.092),z);
        shadow.setLocalEulerAngles(0,ride?s.heading*57.296:90,0);
      }
      if(ride){
        shell.setLocalPosition(s.x,ride.y,s.z);
        shell.setLocalEulerAngles(-ride.pitch*57.296,s.heading*57.296,ride.roll*57.296);
      }else{
        shell.setLocalPosition(a.x,a.y,a.apronZ);
        shell.setLocalEulerAngles(0,a===harbour?-90:90,0);
      }
      const angle=ride?ride.elapsed*1260:24;
      props[0].setLocalEulerAngles(0,0,angle);
      props[1].setLocalEulerAngles(0,0,-angle);
    }else if(shell)shell.enabled=shadow.enabled=false;

    if(a===harbour){
      if(!luggage)luggage=bags.map(b=>mesh(parent,b.name,g=>suitcase(g,b.color)));
      for(const [i,node] of luggage.entries()){
        const b=bags[i];
        const rolling=!s.inCar&&!s.swimming&&s.islands?.bag===2&&s.islands.jobs%bags.length===i;
        node.enabled=true;
        if(rolling){
          const u=Math.sin(s.heading),v=Math.cos(s.heading);
          const x=s.x-.68*u+.48*v,z=s.z-.68*v-.48*u;
          node.setLocalPosition(x,height(x,z)+.07,z);
          node.setLocalEulerAngles(Math.min(18,Math.abs(s.speed)*4),s.heading*57.296,0);
        }else{
          node.setLocalPosition(b.x,a.y+.63,b.z-1.58);
          node.setLocalEulerAngles(0,i*18,0);
        }
      }
    }else if(luggage)for(const node of luggage)node.enabled=false;

    const visible=s.islands&&Math.abs(s.x-cabin.x)<183&&Math.abs(s.z-cabin.z)<183;
    if(!visible){
      if(retreat)retreat.enabled=false;
      return;
    }
    const d=s.islands;
    const fresh=d.stage*65536+d.mask*256+d.paint*16+d.decor;
    if(key!==fresh){
      key=fresh;
      retreat?.destroy();
      retreat=new pc.Entity('Möwenholm',app);
      parent.addChild(retreat);
      const front=new Geometry();
      mesh(retreat,'Haus am Meer',g=>{house(g,d,front);materials(g,d,height);});
      wall=front.indices.length?front.render(pc,app,retreat,'Veranda',material):null;
      cap=d.stage===4?mesh(retreat,'Satteldach',g=>roof(g,d)):null;
    }
    retreat.enabled=true;
    const inside=!ride&&!s.inCar&&Math.abs(s.x-cabin.x)<5.33&&Math.abs(s.z-cabin.z)<4;
    if(cap)cap.enabled=!underCabinRoof(s)||first||!!eye&&eye.y<cabin.y+3.15;
    if(wall)wall.enabled=!inside||first||!eye||eye.z>cabin.z-3.9;
  };
}
