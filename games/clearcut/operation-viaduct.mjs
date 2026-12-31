// The only moving part of the scenery is the visibility window. One batch
// per 64 metres keeps a four-kilometre road out of the tablet's draw list.
import {profile,tunnel,hazards,finish,rampLength,rampHeight} from './operation-route.mjs';

const ink=0x1a2039,steel=0x50586c,rail=0xa4a4ab,white=0xffefda,red=0xff493d,
  gold=0xffb02d,green=0x116664,mint=0x7dfce0,burgundy=0x853345;
const sides=[-1,1];
const size=64;
const pick=n=>{const x=Math.sin(53.93*n+21.9)*43758.4535;return x-Math.floor(x);};

function surface(g,z,p){
  const m=z+2,under=tunnel(z),asphalt=under?0x292c44:p.road;
  g.floor(0,0,m,20,4,asphalt);
  if(z<-28){
    g.box(0,0,m,.55,.79,4,steel);
    g.box(0,.79,m,.61,.08,4,under?0xc5ab8b:rail);
  }
  for(const s of sides){
    const edge=s*9.85;
    if(z<-28)g.floor(s*.67,.012,m,.14,4,gold);
    // Faded wheel tracks, expansion joints, drainage and shoulder paint.
    g.floor(s*8.92,.012,m,1.78,4,under||p.night?ink:0x30324a);
    g.floor(s*4,.018,m,.13,2.16,white);
    g.floor(s*8,.018,m,.17,4,white);
    if(s<0&&z<-28){
      g.floor(-8.2,.021,m,.24,4,steel);
      for(const k of [-1.5,-.5,.5,1.5])g.floor(-8.2,.026,m+k,.24,.44,white);
    }
    for(const x of [1.24,2.84,5.19,6.81])g.floor(x*s,.008,m,.39,4,under?0x252841:p.night?0x1e2337:0x34354f);
    const t=pick(s*m);
    g.floor(s*(1+t*6.3),.015,m+t-.5,.18+t*.88,.1,under?ink:p.night?0x31384e:0x414158);
    if(z%16===0){
      g.floor(s*4.91,.024,z+.32,9.1,.079,ink);
      g.floor(s*8.85,.019,m,.64,1.16,ink);
      for(let i=-2;i<3;i++)g.floor(s*8.85,.024,m+.2*i,.61,.072,steel);
    }
    if(under)continue;
    // Broken reflections lead to each lamp. Leave the lane dividers and
    // chevrons at their original contrast, especially for braking cues.
    if(p.rain){
      const k=(-z)%24,dx=s*(6.92+.37*t);
      const tint=k<4?0xaca994:k<10?0x687888:p.glint;
      g.floor(dx,.013,m,.21+t*.41,.39+1.17*t,tint);
      if(k<=12)g.floor(dx-s*.52,.013,m+.92,.13+.14*t,.24+t*.64,p.glint);
      if(k<=8)g.floor(s*8.94,.017,m-t,.27,.39+.42*t,s>0?0xbc8451:0x9a4552);
    }
    g.box(edge,-1,m,.42,1.78,4,steel);
    g.box(edge,.78,m,.46,.12,4,rail);
    g.box(edge,.9,m,.14,.29,.14,steel);
    g.box(edge,1.18,m,.16,.15,.17,s>0?gold:red);
    if(z%24===0){
      g.box(edge,.84,m,.19,6.68,.19,steel);
      g.beam(edge,7.39,m,s*7.21,8.4,m,.16,steel);
      g.box(s*7,8.18,m,1.25,.19,.38,rail);
      g.floor(s*7,8.17,m,1.22,.37,white);
      if(p.night)g.box(s*7,8.12,m,1.17,.086,.41,0xffe5ac);
    }
  }
}

function gantry(g,z,text,limit=false){
  const stop=text==='STOP';
  for(const s of sides){
    g.box(s*9.21,0,z,.36,7.95,.4,steel);
    g.box(s*9.21,.12,z,.59,1.01,.63,gold);
  }
  g.box(0,7.65,z,18.4,.43,.48,steel);
  g.box(-4.6,5.36,z,8.65,3.15,.39,white);
  g.box(-4.6,5.47,z-.16,8.45,2.93,.28,stop?burgundy:limit?0x254e84:green);
  g.label(text,-4.6,7.42,z-.411,.223,white);
  for(const x of [-2.35,-6.85]){
    const c=stop?red:limit?gold:mint;
    for(const side of sides)g.beam(x+.34*side,6.29,z-.37,x,5.92,z-.37,.14,c);
    g.box(x,6,z-.37,.132,.53,.07,c);
  }
}

function harbour(g,z,p){
  const m=z+32;
  for(const s of sides){
    const x=s*30;
    g.box(x,-14,m,31,9,64,steel);
    for(let i=0;i<4;i++){
      const a=x+s*(i%2?2:-4),b=z+i*16+7,h=2+Math.floor(4*pick(m+i*s));
      for(let j=0;j<h;j++){
        const color=[0xb44843,0x286270,0xca8646,0x674869][Math.floor(pick(a+b+j*9)*4)];
        g.box(a,-5+2.72*j,b,6.1,2.63,13.7,color);
        for(const k of sides)g.box(a+1.23*k,-4.8+2.72*j,b-6.93,.12,2.26,.087,rail);
      }
    }
    for(let i=0;i<3;i++){
      const h=14+pick(z+i*7+s)*28,b=z+12+16*i;
      g.box(44*s,-11,b,10,h,12,p.near,.66);
      for(let j=2;j<h-10;j+=3)g.box(44*s,j,b-6.1,8.61,.81,.14,j%5===0?0xf3ae75:p.tower);
    }
  }
  // Dockside gantry crane, pulleys and a chain-slung container.
  const x=(z%128?1:-1)*17;
  for(const a of sides){
    g.beam(x+3*a,-5,m,x+1*a,17,m,.76,0xb84836);
    g.beam(x,24,m,x+8*a,18,m,.15,ink);
  }
  g.box(x,16,m,3.26,3.41,3.23,gold);
  g.box(x,17,m-1.65,2.88,1.31,.19,ink);
  g.box(x,18,m,.37,6.1,.37,0xbc4b3f);
  g.box(x,17.51,m,20,.78,.68,0xd65e36);
  g.box(x-7*Math.sign(x),11,m,.087,6.99,.078,ink);
  g.box(x-7*Math.sign(x),9,m,4.2,2.03,2.25,0x288188);
}

function ridge(g,z){
  for(let i=0;i<5;i++)for(const s of sides){
    const w=pick(z+i*23+s);
    const k=z+5.5+i*12.5;
    const h=5+16*w;
    const x=s*(19+8*w);
    g.box(x,-12,k,13,12+h,15,0x61546b,.49);
    g.box(x,h-.29,k,13.2,.42,15,0x4d6060);
    const t=1+2*w;
    for(let j=0;j<3;j++)g.box(x+3*s,h+j*t,k,(3-j)*t,t*1.25,(3-j)*t,j===1?0x214647:0x255254);
    g.box(x*1.85,-13,k,20,h+27,17,0x534761,.45);
  }
}

function bore(g,z){
  const m=z+4;
  g.floor(0,9.26,m,20.6,8,ink);
  g.box(0,8.44,m,.45,.79,8,steel);
  for(const s of sides){
    const x=10*s;
    g.box(x,-3,m,.43,12.28,8,0x464258);
    g.box(x*.974,.81,m,.19,.18,8,mint);
    g.box(x*.974,2.64,m,.19,.26,8,0xbe6c49);
    g.beam(x,6.8,m,s*7.5,9.26,m,.42,0x685564);
    g.box(x*.968,0,m,.26,7,.31,steel);
    g.box(s*5.24,8.95,m,.38,.18,4.8,gold);
    g.floor(s*5.24,8.94,m,.35,4.76,0xffe6a5);
    if(z%32===0){
      g.box(s*9.52,.1,m,.32,3,2.27,green);
      g.box(s*9.52,3.2,m,.41,.24,2.59,mint);
      g.box(s*9.29,1.5,m,.17,.14,.49,white);
    }
  }
  if(z===-1408||z===-1192){
    const a=z===-1408?z:z+8;
    g.box(0,9.26,a,48,8.22,3.42,0x5d5365);
    g.box(0,9.12,a,21,.72,3.62,steel);
    g.box(0,9.23,a,20,.09,3.86,mint);
    for(const s of sides){
      g.box(17*s,-9,a,14,18.26,3.42,0x766578);
      g.box(10.4*s,.03,a,.87,9.21,3.61,steel);
      for(let n=0;n<7;n++)g.box(10.4*s,1.24*n,a,.91,.45,3.65,gold);
    }
    g.label('FELSENTUNNEL',0,12.7,a-1.82,.39,white);
  }
}

function suspension(g,m){
  // A warm pair of suspension towers. Cable spans stop and start at the
  // same heights, so driving through a chunk boundary never cuts a cable.
  const coral=0xb44545,light=0xffac80;
  for(const s of sides){
    const x=s*10.84;
    g.box(x,-25,m,2.18,51.41,2.49,coral,.71);
    g.box(x,26.4,m,2.39,.53,2.77,light);
    g.box(x,26.95,m,.61,.62,.73,red);
    g.box(x,2.64,m-1.26,.32,21.4,.09,light);
    for(const k of sides){
      const y=t=>25-19.9*(1-(1-t/64)**2);
      for(let t=8;t<=64;t+=8){
        g.beam(x,y(t-8),m+k*(t-8),x,y(t),m+k*t,.23,light);
        g.box(x,.5,m+k*t,.073,y(t)-.5,.073,0xead7a7);
      }
    }
    g.beam(x,9.46,m,6.11*s,14.52,m,1.34,coral);
    g.beam(x,23.2,m,-x,14.55,m,.51,coral);
  }
  for(const y of [14.17,23.54]){
    g.box(0,y,m,22,1.07,1.53,coral);
    g.box(0,y+.13,m-.79,22,.12,.17,light);
  }
}

function toll(g,z,p){
  for(const s of sides){
    if(z>=-128&&s===-1)continue;
    g.box(22*s,-13,z+32,18,12.4,64,p.tower);
    for(let n=0;n<4;n++){
      const k=z+8+n*16;
      const h=5+pick(k+s)*15;
      g.box(22*s,-.6,k,12,h,11,p.near,.83);
      g.box(22*s,h-.6,k,12.18,.39,11.23,rail);
      for(let y=1;y<h-2;y+=2.36){
        const light=pick(y+k)>.6?0xf2a863:0x38516a;
        g.box(22*s,y,k-5.58,10.94,.81,.08,light);
        g.box(15.94*s,y,k,.12,.81,9.84,light);
      }
      g.box(22*s,h-.4,k,2.6,1.45,2.24,steel);
    }
    for(let n=0;n<8;n++){
      const k=z+n*8+4;
      g.box(10.53*s,.18,k,.49,2.54,8,steel);
      g.box(10.25*s,.47,k,.14,.24,8,n%2?white:burgundy);
      g.box(10.53*s,2.66,k,.54,.16,8,rail);
    }
  }
}

function breakwater(g,z,p){
  const m=z+32;
  for(const s of sides){
    g.box(14*s,-15,m,8,13,64,0x45475d);
    for(let i=0;i<9;i++){
      const k=z+3+i*7;
      g.box(18*s,-12,k,6+pick(k)*7,9+pick(i)*2,7,0x525769);
      g.floor((26+pick(k)*26)*s,-11.93,k,5+pick(i)*8,.81,p.glint);
    }
  }
  if(z<-2496){
    // Fixed beacons mark the protected side of the shipping channel.
    const x=z%128?-15:15;
    g.box(x,-2,m,1.6,7,1.6,red);
    g.box(x,2,m,1.69,1.5,1.69,white);
    g.box(x,5,m,2,.24,2,ink);
    g.box(x,5.24,m,1.31,.77,1.31,gold);
    g.box(x,6,m,1.59,.24,1.59,red);
  }else{
    const x=z%128?-37:37;
    g.box(x,-12,m,1.9,34,1.9,rail);
    g.box(x,21,m,2.52,2.27,5.3,white);
    g.box(x,21.32,m-3.48,1.84,1.47,1.42,red);
  }
}
function launchRamp(g,{z,lane:x}){
  const foot=z-rampLength;
  // The deck and the tyre model share the same incline and take-off point.
  const y=k=>.037+rampHeight*(k-foot)/rampLength;
  g.quad([x-1.62,y(foot),foot],[x-1.62,y(z),z],[x+1.62,y(z),z],[x+1.62,y(foot),foot],0x175b62);
  g.box(x,0,z,3.24,rampHeight,.12,ink);
  for(const s of sides){
    const edge=x+1.62*s;
    g.quad([edge,0,foot],[edge,y(foot),foot],[edge,y(z),z],[edge,0,z],steel);
    g.beam(edge,y(foot),foot,edge,y(z),z,.126,gold);
    for(let i=1;i<=5;i++){
      const k=z-3*i;
      g.beam(x+1.25*s,y(k)+.034,k,x,y(k+1.6)+.034,k+1.6,.3,mint);
      g.floor(x+s*1.44,.026,foot-2*i,.25,1.34,mint);
    }
  }
}

function roadSection(Mesh,z,p){
  const g=new Mesh();
  for(let k=z;k<z+size;k+=4)surface(g,k,p);
  if(z>=-3008&&z<-1984)breakwater(g,z,p);
  else if(z<-1536)harbour(g,z,p);
  else if(z<-1088){
    for(let k=z;k<z+size;k+=8)if(tunnel(k))bore(g,k);
    if(!tunnel(z)||!tunnel(z+size-1))ridge(g,z);
  }else if(z<-576){
    if(z%128===0)suspension(g,z);
    for(const s of sides)for(let n=0;n<6;n++){
      const x=(19+pick(z+n+s)*44)*s;
      g.floor(x,-17,z+5+n*10,4+pick(x)*8,1.1,n%3?p.glint:0xd99e83);
    }
  }else if(z<-64)toll(g,z,p);
  for(const [k,text] of [[-4754,'A7 INVER'],[-4024,'BOOST'],[-3552,'KAI'],[-3032,'DEICH'],[-2930,'MAX 95'],[-2480,'WINDPARK'],
    [-1938,'BOOST'],[-1584,'NORD'],[-1392,'MAX 95'],[-1112,'A7 INVER'],
    [-853,'INVER'],[-558,'ZOLL'],[-444,'MAX 95'],[-82,'STOP']]){
    if(k>=z&&k<z+size)gantry(g,k,text,text==='MAX 95');
  }
  for(const block of hazards){
    if(block.z<z||block.z>=z+size||block.kind==='freight')continue;
    if(block.kind==='ramp'){
      launchRamp(g,block);
      continue;
    }
    if(block.kind==='work')for(let j=0;j<5;j++){
      const x=block.lane+(block.lane===-6?-1:1)*(1.53-j*.65),a=block.z-13+j*2;
      g.box(x,0,a,.41,.14,.41,ink);
      g.box(x,.14,a,.29,.36,.29,0xff7536);
      g.box(x,.5,a,.3,.17,.3,white);
      g.box(x,.67,a,.22,.19,.22,red);
    }
    for(let i=0;i<3;i++)g.floor(block.lane||-4,.031,block.z-16-i*2,block.lane?3.32:7.15,.38,gold);
  }
  if(z===-64){
    for(let i=0;i<16;i++)for(let j=0;j<2;j++){
      g.floor(-7.75+i*.5,.039,finish+j*.5,.5,.5,(i+j)%2?ink:white);
    }
    for(const x of [-8.4,.28]){
      g.box(x,0,finish,.22,3,.22,steel);
      g.box(x,.55,finish,.3,2.18,.3,mint);
    }
    g.floor(-4,.031,-1.6,8,.44,white);
    for(let i=0;i<5;i++)g.floor(-4,.027,-14-i*2,8,.27,gold);
    for(const x of [-9,1.74,9]){
      g.box(x,0,-.39,.71,2.31,.82,ink);
      g.box(x,1.92,-.39,.75,.23,.86,white);
      g.box(x,2.34,-.39,.51,.36,.54,red);
    }
  }
  const offsets=new Map(),v=g.positions;
  for(let i=0;i<v.length;i+=3){
    const k=v[i+2];
    if(!offsets.has(k))offsets.set(k,profile(k));
    const offset=offsets.get(k);
    v[i]+=offset.x;v[i+1]+=offset.y;
  }
  g.floor(0,-12,z+size/2,280,size,0x25455f);
  return g;
}

export function viaduct(Mesh,show,p){
  const active=new Map();
  return (d,loose,still)=>{
    // The chase eye trails by 10 m. Beyond the 174 m fog limit allow for
    // 20 m of road paint, or the full 64 m cable leading into a bridge tower.
    // Keep the two exit pieces for the reverse shot after dismounting.
    const behind=Math.abs(d?.head)>1?195:24;
    const from=d?Math.min(-128,Math.floor((d.z-behind)/size)*size):-128;
    const ahead=d&&d.z>=-1280&&d.z<-640?240:195;
    const to=d?Math.min(-64,Math.floor((d.z+ahead)/size)*size):-64;
    for(const [z,entity] of active){
      if(z>=from&&z<=to)continue;
      entity.destroy();active.delete(z);
    }
    for(let z=from;z<=to;z+=size){
      if(!active.has(z))active.set(z,show(roadSection(Mesh,z,p),'A7 · '+z));
      if(!loose||z< -2496||z>=-1984)continue;
      const m=z+29,road=profile(m),x=road.x+(z%128?-37:37),y=road.y+22;
      for(let i=0;i<3;i++){
        const angle=pick(z)*6.28+i*Math.PI*2/3+(still?0:d.age*.73);
        const dx=Math.cos(angle),dy=Math.sin(angle);
        loose.beam(x,y,m,x+dx*14,y+dy*14,m,.86,white);
        loose.beam(x+dx*14,y+dy*14,m,x+dx*16,y+dy*16,m,.72,red);
      }
    }
  };
}
