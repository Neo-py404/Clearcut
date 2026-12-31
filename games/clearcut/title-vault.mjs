import {board,W,H,int,random,wave,mod,tint} from './title-pixels.mjs';
import {lookout} from './title-actors.mjs';

// Stadtbank. Keep the masonry, the moving steel slab and the wheel independent.
// The glove follows one spoke until all the pins retract.
const black='#080e20',iron='#182239',navy='#293853',steel='#3d5871',blue='#63919e',ice='#a1d2bb';
const gold='#f5ac4d',light='#ffdf88',red='#ed5645';
const tau=Math.PI*2;
const clamp=n=>Math.max(0,Math.min(n,1));
const ease=n=>{const k=clamp(n);return k*k*(3-2*k);};

function notes(b,x,y){
  const {rect:r,line:l}=b;
  r('#301b2b',x,y,24,9);
  r('#48705b',x+1,y+1,21,6);
  r('#9bc276',x+1,y+2,20,3);
  r('#607f4d',x+3,y+3,14);
  r('#ffdd87',x+9,y+1,4,6);
  l('#ffefab',x,y,x+22,y,x+23,y+1);
  r('#936443',x+9,y+6,4,2);
  r('#33464a',x+21,y+2,2,6);
}
function strongroom(){
  const b=board(),{rect:r,disk:d,poly:p,line:l,text,glow}=b,rnd=random(42);
  b.ramp(0,247,steel,iron,11);b.ramp(247,H,iron,black,5);
  for(let u=0;u<W;u+=44){
    r(black,u,0,1,H);r(blue,u+1,0,1,H);
    for(let y=0;y<260;y+=46){
      r(black,u,y,44,2);r(steel,u+1,y+2,43);
      for(const a of [5,39]){d(black,u+a,y+6,1);r(blue,u+a,y+5);}
    }
  }
  // A caged work light and conduit behind the cap.
  r(black,314,0,69,H);r(iron,318,0,63,H);
  for(const x of [321,329,374]){
    r(black,x,0,5,242);r(navy,x+1,0,3,241);r(steel,x+1,0,1,238);
    for(let y=17;y<245;y+=53)r(black,x-1,y,7,4);
  }
  r(black,340,23,26,103);r(blue,344,27,17,92);r(ice,347,30,11,89);r('#fff4ca',349,32,7,85);
  for(let i=37;i<120;i+=15)r(black,343,i,19,2);
  glow(353,60,31,ice,.24,59);
  // A ring of retaining bolts stays on the wall when the door moves.
  for(const [rad,color,dy] of [[113,black,5],[112,black,0],[109,blue,-2],[109,navy,0],[102,steel,1],[100,ice,-1],[100,black,1],[96,iron,1],[91,black,0]])d(color,203,137+dy,rad);
  for(let i=0;i<36;i++){
    const x=203+Math.round(105*Math.cos(i*tau/36)),y=137+Math.round(105*Math.sin(i*tau/36));
    d(black,x,y,2);r(blue,x-1,y-1,3);r(steel,x-1,y,2);
  }
  // The lit safety deposit boxes are only visible through this aperture.
  for(let y=49;y<=225;y++){
    const span=int(Math.sqrt(88**2-(y-137)**2));
    r(tint('#ffbc54','#522536',Math.abs(y-135)/94),203-span,y,2*span+1);
  }
  for(let j=0;j<5;j++)for(let i=0;i<5;i++){
    const x=131+i*29,y=68+j*23;
    if((!i||i===4)&&!j)continue;
    r(black,x,y,28,22);r('#643344',x+1,y+1,26,19);
    r('#ad5743',x+2,y+2,24,16);r('#ffac4c',x+2,y+1,24);
    r('#86403d',x+3,y+10,22,8);r('#4a2632',x+10,y+7,8,5);
    r(light,x+10,y+6,8);r(gold,x+20,y+11,3,3);
    if(rnd(5)===1)r('#ff9653',x+4,y+3,3);
  }
  p('#572335',144,160,265,160,250,206,155,206);
  r('#38182a',124,163,157,11);r(light,125,163,155);
  r('#a65838',151,195,104,7);r(gold,152,195,101);
  for(let i=0;i<5;i++)for(let k=0;k<[1,4,3,5,2][i];k++)notes(b,144+i*24+rnd(3),154-k*8);
  for(let i=0;i<3;i++)for(let k=0;k<i+1;k++)notes(b,172+i*24+rnd(3),186-k*8);
  glow(219,145,79,'#ffae43',.32);
  r(black,128,5,150,15);r(iron,130,7,146,11);r(gold,139,11,16);r(gold,249,11,16);
  text('STADTBANK',164,9,light,1,4);
  r(black,0,246,384,6);r(steel,0,247,384);r('#506577',0,252,384);
  for(let i=-12;i<=12;i++)l(black,203+i*23,252,203+i*35,287);
  return b;
}

function slab(){
  const b=board(224,214),{rect:r,disk:d,poly:p,line:l}=b;
  const x=116,y=107,rnd=random(18);
  for(const [rad,ink,dx,dy] of [[99,black,-2,1],[97,steel,-1,0],[96,blue,-1,-1],[95,black,0,0],[93,navy,0,0],[88,steel,0,0],[85,blue,0,0],[84,navy,0,1],[82,steel,0,1]])d(ink,x+dx,y+dy,rad);
  for(let i=0;i<60;i++){
    const a=tau*i/60;
    const u=Math.round(90*Math.cos(a)),v=Math.round(90*Math.sin(a));
    if(i%5===0){d(black,x+u,y+v,3);d(blue,x+u,y+v-1,2);r(iron,x+u-1,y+v-1,3);}
    else r(i%2?blue:iron,x+u,y+v,2);
  }
  // Interrupted specular bands on blue steel.
  for(let j=-79;j<=79;j++){
    const reach=int(Math.sqrt(80**2-j*j));
    const right=x+reach,left=x-reach;
    for(const [offset,width,color] of [[7,30,'#466980'],[41,5,'#548192'],[-48,23,'#35516a'],[-23,4,'#345067']]){
      const u=Math.max(left,int(x+offset-j*.54)),v=Math.min(right,int(x+offset+width-j*.54));
      if(u<v)r(color,u,y+j,v-u);
    }
  }
  for(let i=0;i<76;i++){
    const a=tau*rnd(360)/360;
    r(i%3?blue:navy,x+int(73*Math.cos(a)),y+int(73*Math.sin(a)),rnd(4)+1);
  }
  for(const j of [46,132]){
    r(black,0,j,48,35);r(steel,2,j+3,43,26);r(blue,4,j+3,40,3);
    r(iron,3,j+17,42,12);r(black,10,j-4,13,41);r(blue,13,j-2,7,36);
    r(ice,14,j-1,2,33);r(black,11,j+14,11,3);
    d(black,37,j+17,5);d(blue,36,j+16,3);
  }
  d(navy,x,y,59);d(black,x,y,56);d('#1c2b44',x,y,52);
  for(let i=0;i<48;i++){
    const a=tau*i/48;
    const px=dist=>x+Math.round(dist*Math.cos(a)),py=dist=>y+Math.round(dist*Math.sin(a));
    l(i%4?steel:ice,px(52),py(52),px(i%4?50:47),py(i%4?50:47));
  }
  p(black,92,37,97,32,135,32,140,37,140,46,92,46);
  r(iron,95,37,42,7);
  for(let i=0;i<3;i++)r('#4c3440',98+i*13,38,10,4);
  b.text('07',110,171,ice);
  return b;
}

function wheel(b,x,y,a){
  const {disk:d,poly:p,line:l,rect:r}=b;
  // Three spokes and a turned brass rim. Leave the gaps transparent.
  for(let i=0;i<3;i++){
    const angle=a+i*tau/3;
    const point=(u,v)=>[Math.round(x+u*Math.cos(angle)-v*Math.sin(angle)),Math.round(y+u*Math.sin(angle)+v*Math.cos(angle))];
    p(black,...point(0,6),...point(44,6),...point(44,-6),...point(0,-6));
    p('#974434',...point(0,4),...point(42,4),...point(42,-4),...point(0,-4));
    p(gold,...point(0,0),...point(42,0),...point(42,-4),...point(0,-4));
    l(light,...point(12,-3),...point(40,-3));
  }
  for(let i=-46;i<=46;i++){
    const u=Math.round(Math.sqrt(46**2-i*i)),v=Math.round(Math.sqrt(Math.max(0,37**2-i*i)));
    if(!v){
      r(black,x-u,y+i,2*u+1);
      if(Math.abs(i)<46)r(Math.abs(i)>38?light:gold,x-u+2,y+i,2*u-3);
      continue;
    }
    for(const j of [-1,1]){
      const start=x+(j<0?-u:v),w=u-v+1;
      r(black,start,y+i+3,w);
      r(black,start,y+i,w);
      if(w>2&&Math.abs(i)<46)r(i>9?'#aa5031':gold,start+1,y+i,w-2);
      if(w>4&&Math.abs(i)<45)r((i>21||i< -31)?light:'#e98736',start+2,y+i,w-4);
    }
  }
  for(let i=0;i<3;i++){
    const j=a+i*tau/3,u=x+Math.round(41*Math.cos(j)),v=y+Math.round(41*Math.sin(j));
    d(black,u,v,6);d(gold,u,v-1,5);d('#883c2f',u,v,3);r(light,u-2,v-4,5);
  }
  d(black,x,y,17);d('#ae5433',x,y-1,15);d(gold,x,y-3,13);d(light,x-1,y-5,11);
  d('#63313a',x,y-3,10);d(black,x,y-3,7);d('#314059',x,y-4,4);
}

function coat(){
  const b=board(159,201),{poly:p,line:l,rect:r}=b;
  p(black,0,201,21,132,28,56,43,36,50,20,78,24,105,5,132,15,145,14,152,30,147,53,159,61,159,201);
  p('#292643',8,201,24,135,31,61,48,40,80,47,90,130,71,200);
  p('#3d3955',9,194,26,138,27,110,42,78,35,140,21,160,29,155);
  p('#63263b',32,57,42,34,52,22,83,33,88,46,52,39);
  p('#383650',42,36,53,18,82,23,110,8,133,18,145,17,149,27,144,47,130,54,89,62,66,44);
  p('#1e1e38',48,35,74,30,96,45,122,38,145,24,140,39,119,49,90,52,65,40);
  l('#898297',84,52,102,55,129,45,143,31);l('#b67458',85,57,99,60,134,50);
  // A flat webbing strap, brass hardware and a weathered teal rucksack.
  p('#132838',81,196,91,97,105,64,133,53,154,58,159,62,159,201);
  p('#235064',89,189,96,95,111,67,136,58,154,61,159,65,159,118,121,126,119,193);
  p('#367783',93,139,99,95,112,70,136,60,156,61,126,70,111,83,103,105,99,148);
  l('#79b9ac',104,91,113,70,135,59,156,62);
  l(black,114,173,114,99,120,86,138,75,158,77);
  l('#478d85',116,131,116,99,122,87,138,77,158,79);
  r(black,127,107,36,5);r(gold,130,107,30);r(light,132,108,3,7);
  p(black,80,63,95,71,76,113,69,151,66,201,43,201,61,111);
  p('#38616e',83,66,90,71,70,116,55,201,48,201,64,112);
  r(black,54,130,19,15);r('#a7653b',55,132,17,11);r(light,55,132,17);r(black,59,135,10,5);
  l(red,12,175,26,121,31,63,44,34,53,21);
  return b;
}

function arm(b,x,y,sy){
  const {poly:p,line:l,rect:r}=b;
  // Two equal bones. Keep both lengths constant as the wrist travels.
  const dx=x-293,dy=y-170-sy,d=Math.hypot(dx,dy);
  const lift=Math.sqrt(Math.max(0,65**2-d*d/4))/d;
  const e=Math.round(293+dx/2+dy*lift),f=Math.round(170+sy+dy/2-dx*lift);
  // Elbow to wrist, with glove knuckles wrapped around the grip.
  p(black,312,151+sy,320,184+sy,e+19,f+21,e-10,f+21,e-24,f+2,x-14,y+5,x-15,y-7,x-6,y-14,x+9,y-11,x+18,y+5,e+4,f-23,283,151+sy);
  p('#342e50',305,157+sy,314,180+sy,e+12,f+14,e-11,f+14,e-20,f,x-10,y+11,x+13,y+6,e+2,f-9,279,160+sy);
  p('#4b4560',281,156+sy,302,152+sy,289,173+sy,e+8,f+9,e+17,f-16);
  p('#211e38',295,156+sy,310,178+sy,e+12,f+16,e-10,f+16,e+5,f+6,e+22,f-29,280,176+sy);
  p('#6f3443',x-9,y+15,x-1,y+14,e-9,f-8,e-22,f-17);
  l('#fe9850',x-10,y+15,e-20,f-5,e-11,f+9);
  l('#77617a',e-14,f-1,e+1,f+1,e+8,f-5);
  l('#615a76',277,178+sy,284,159+sy,296,153+sy);
  p(black,x-12,y+13,x-15,y-5,x-9,y-12,x+6,y-11,x+14,y-3,x+15,y+12,x-2,y+20);
  p('#323451',x-10,y-4,x-7,y-10,x+3,y-8,x+11,y-3,x+12,y+9,x-3,y+14);
  for(let j=0;j<4;j++){
    r('#745567',x-12+j,y-7+j*5,10,3);
    r(j<2?light:red,x-12+j,y-7+j*5,4);
    r('#231f39',x-5+j,y-6+j*5,5,3);
  }
  l('#fc9350',x-12,y-7,x-7,y-12,x+6,y-10,x+9,y-7);
  l('#65818c',x+6,y-3,x+10,y,x+10,y+5);
  l('#8f5e57',x-6,y+21,x+13,y+13);
}

export function vault(canvas){
  const b=board(W,H,canvas),base=strongroom(),door=slab(),body=coat(),{head}=lookout(true);
  const {rect:r,stamp,glow:g}=b;
  const rnd=random(58);
  const dust=Array.from({length:38},()=>[rnd(140),rnd(160),2+rnd(6)]);
  return time=>{
    const t=mod(time,10),breath=int(wave(t,4.7)*.83+.87);
    const turn=ease((t-.5)/1.65),release=ease((t-2.45)/.85);
    const open=ease((t-3.15)/2.45);
    const cx=203-Math.round(open*163),cy=137;
    const a=-.69+turn*1.34+wave(t,.55)*.016*(1-turn);
    stamp(base);
    if(open>0){
      for(const [x,y,v] of dust){
        const u=135+mod(x+v*t,140),w=59+mod(y-v*t,154);
        if((u-203)**2+(w-cy)**2<82**2)r(v>4?'#ffe999':'#ffb744',u,w);
      }
    }
    stamp(door,cx-116,cy-107);
    for(let i=0;i<3;i++){
      const active=t>=.72+i*.66;
      const x=cx-18+i*13,color=active?'#63ffb8':'#fd493b';
      r(color,x,cy-69,10,4);r(active?'#d2ffb6':'#ffae79',x,cy-69,10);
      if(active||wave(t,1)>.1)g(x+5,cy-67,12,color,.34);
    }
    wheel(b,cx,cy,a);
    const bx=235+int(4*release);
    stamp(body,bx,99+breath);
    const nod=int(4*turn-7*release);
    stamp(head,264+int(4*release),59+breath+nod);
    const gx=203+Math.round(Math.cos(a)*41),gy=cy+Math.round(Math.sin(a)*41);
    arm(b,Math.round(gx+(209-gx)*release),Math.round(gy+(195-gy)*release)+int(release*breath),breath);
    if(open>0)g(230,143,89,'#ff9537',.25*open);
    if(t>2.55){
      // The top of the open bag comes into frame after the wheel stops.
      const y=H-int(72*release),{line:l,poly:p}=b;
      p(black,144,H,145,y+15,161,y+2,235,y,248,y+10,255,H);
      p('#23505b',147,H,149,y+17,164,y+4,232,y+3,246,y+16,252,H);
      p(black,149,y+22,162,y+8,234,y+6,245,y+18);
      l(gold,149,y+21,164,y+6,232,y+4,240,y+9);
      l('#4c8990',148,y+26,239,y+22);
      r(black,159,y+22,10,62);r(black,224,y+19,10,62);
      r(gold,225,y+35,8,4);r(light,225,y+35,8);
      l(black,164,y+24,172,y-10,185,y-16,215,y-16,227,y-8,229,y+20);
      l('#3f6972',165,y+24,173,y-9,185,y-15,215,y-15,225,y-7,228,y+20);
      r(black,183,y-18,34,7);r(steel,184,y-18,32,2);
    }
  };
}
