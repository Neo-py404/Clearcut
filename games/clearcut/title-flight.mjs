// The flight home. This picture unlocks after the playable Inver pickup.
// All motion runs from the title clock. No timers, world state or media.
import {board,W,H,int,wave,random,mod} from './title-pixels.mjs';

const ink='#0b1126',slate='#202844',blue='#264765',rim='#78bec9',mint='#c3f8eb';
const gold='#ffbd55',cream='#fff2b5',rust='#a94842',red='#ed4838';
const smooth=t=>t<=0?0:t>=1?1:t*t*(3-2*t);
const rnd=Math.round;

function skylight(){
  const b=board(),{rect:r,glow:g,line:l}=b,rand=random(7810);
  b.ramp(0,115,'#37305c','#db767c',12);
  b.ramp(115,195,'#db767c','#ffdb8a',12);
  b.ramp(195,H,'#ffdb8a','#98607b');
  b.disk(cream,311,124,46);
  g(311,124,88,'#ffb865',.52);
  for(let i=0;i<34;i++){
    const x=rand(W),y=5+rand(147),len=11+rand(65);
    const tint=y<60?'#a75d81':'#ffad84';
    b.wash(.49,()=>{
      r(tint,x,y,len,2);
      r(tint,x+5,y-2,int(.43*len),2);r(tint,x-6,y+3,len+3);
    });
  }
  for(let x=0;x<W;){
    const top=122+rand(72),w=6+rand(12);
    r('#965475',x,top,w,145);
    r('#ec917b',x+w-3,top,3,100);
    l('#ae6578',x+4,top-10,x+4,top);
    for(let y=top+3;y<205;y+=7)if(rand(3))r('#e78579',x+1,y,w-5);
    x+=w+rand(4);
  }
  return b;
}

function towers(){
  const b=board(512,H),{rect:r,line:l}=b,rand=random(8859);
  for(let x=0;x<489;){
    const top=77+rand(102),w=14+rand(19);
    const glass=rand(2)?'#34335a':'#553a60';
    r(glass,x,top,w,H-top);r('#914d6c',x+w-5,top,5,H-top);
    r('#ffb97c',x+w-1,top,1,88);
    r(glass,x+3,top-4,w-11,4);
    l(glass,x+5,top-19,x+5,top-3);r('#ffb58e',x+5,top-19,1,2);
    for(let y=top+4;y<256;y+=6)for(let u=2;u<w-6;u+=5){
      r(rand(7)===0?'#ffd089':rand(2)?'#875273':'#46416e',x+u,y,3,2);
    }
    x+=w+2+rand(18);
  }
  return b;
}

// Four shutters, inset strip lights and the H from the workshop landing pad.
function landing(){
  const b=board(450,196),{rect:r,line:l,poly:p,text:label}=b;
  r(ink,0,15,450,181);r(slate,0,18,450,36);
  r(blue,0,17,450,2);r('#ef8a60',0,14,450);
  r(ink,156,1,170,20);r(rim,157,1,168);
  label('WERKSTATT WEST',165,4,mint,2);
  for(let i=0;i<4;i++){
    const x=17+i*85;
    r(ink,x-2,26,78,34);r(blue,x,28,74,32);
    for(let j=1;j<8;j++)r(slate,x,29+j*4,74);
    for(let j=0;j<8;j++)r(j%3?cream:gold,x+j*9,22,8,3);
    r('#db8851',x-5,51,3,8);r(gold,x-5,51,3,2);
    label('0'+(i+1),x+31,34,'#adbfcc');
    r('#ba704d',x-1,25,74);
  }
  b.ramp(60,142,'#30345a','#111d3a',7);
  p('#2b465d',136,76,324,76,411,119,61,119);
  for(const x of [135,325])l(rim,x,76,x<200?58:414,119);
  r(rim,135,76,191);r(rim,59,119,355);
  for(const x of [188,251])p(mint,x,81,x+20,81,x+20,105,x-5,105);
  p(mint,195,89,263,89,263,94,191,94);
  for(let i=0;i<11;i++)r(mint,18+i*39,68,11,2);
  for(let i=0;i<10;i++)r('#425d74',i*48,71,28);
  for(let x=0;x<450;x+=48){
    r(slate,x,147,46,48);r('#131b34',x+4,151,36,44);
    r('#42556d',x,146,46);r(gold,x+9,137,15,2);
    r('#38475e',x,125,22);
  }
  l('#566179',0,136,450,136);
  for(let x=26;x<450;x+=98){r(ink,x,128,3,42);r('#774552',x+1,128,1,32);}
  return b;
}

// TK 09 in side elevation. Coordinates are relative to the rotor mast.
function fuselage(){
  const b=board(270,99),{rect:r,disk:d,line:l,poly:p}=b;
  // Far landing skid and tailplane.
  r(ink,124,86,104,3);l(ink,224,88,234,83);
  p(ink,10,13,24,11,41,34,133,38,137,60,29,42,23,52,13,52,21,38);
  p('#1a5968',13,14,23,13,38,34,30,36,21,29);
  p(blue,28,35,132,40,133,55,27,40);
  l(rim,13,13,23,12,40,34,126,39);
  p(gold,46,35,50,35,52,45,48,44);
  p(gold,54,36,57,36,59,46,56,45);
  b.text('TK 09',75,39,mint);
  // Mast, panels and grilles.
  r(ink,158,4,9,19);r(rim,165,7,2,9);
  r('#426277',151,9,23,4);r(ink,152,12,22,4);
  p(ink,106,23,117,23,125,15,178,15,191,24,213,24,231,31,253,47,261,58,261,65,251,73,217,78,128,78,107,65);
  p('#175466',108,24,121,24,127,17,176,17,188,26,213,26,229,32,250,48,257,59,246,66,122,65,108,56);
  l('#97c2bf',108,24,121,24,127,16,176,16,189,25,212,25,229,31,250,47);
  r(slate,112,26,15,35);
  for(let y=28;y<53;y+=4)r(ink,113,y,12,2);
  r(blue,129,19,49,5);
  for(let x=132;x<162;x+=4)r(ink,x,19,2,6);
  p(blue,121,66,255,66,246,70,213,75,132,75);
  r(gold,128,62,93,3);r('#f7924a',116,64,12,2);
  for(const x of [130,157,188]){
    const w=x===188?29:24;
    r(ink,x,29,w,23);
    p('#2d6778',x+2,31,x+w-4,31,x+6,49,x+2,49);
    p('#68989d',x+2,31,x+w-7,31,x+2,37);
    r(rim,x+1,32,1,14);
    r(ink,x-2,28,1,33);r('#78aaad',x+1,53,6);
    r(blue,x+2,58,w-4,2);
  }
  // Warm reflections across the windscreen, with a pilot in silhouette.
  p(ink,219,31,226,31,248,47,255,56,235,56,221,50);
  p('#eb8d62',223,32,226,33,247,48,250,51,239,50,223,40);
  d(ink,228,39,4);r('#9be5d3',230,38,4);
  l(cream,227,32,246,46);r(mint,254,57,5,2);
  r(ink,135,68,62,3);r('#447785',136,68,44);
  for(const x of [143,211]){
    p(ink,x,73,x+7,73,x+10,95,x+4,95);
    l(rim,x+6,77,x+9,94);
  }
  p(ink,116,92,231,92,239,87,242,88,233,97,116,97);
  r('#48677a',118,92,112);r('#061027',119,96,107);
  for(const x of [120,151,194,224])r(gold,x,92,4,5);
  return b;
}

function rotors(b,x,y,t){
  const {rect:r,line:l,disk:d}=b;
  // Stroboscopic blades with two faint exposure samples.
  for(let j=2;j>=0;j--){
    const phase=t*15-j*.45,dx=rnd(Math.cos(phase)*123),dy=rnd(Math.sin(phase)*6);
    b.wash(j===0?1:.21,()=>{
      for(const dir of [-1,1]){
        const u=x+162,v=y+5;
        l(ink,u,v,u+dx*dir,v+dy*dir);
        l(ink,u,v+1,u+dx*dir,v+dy*dir+1);
        l(gold,u+rnd(.91*dx*dir),v+rnd(.91*dy*dir),u+dx*dir,v+dy*dir);
      }
    });
  }
  r(ink,x+150,y+3,25,5);r(rim,x+153,y+3,17);
  const ax=x+24,ay=y+34;
  for(let i=0;i<3;i++){
    const phase=23*t+i*Math.PI*2/3;
    const dx=rnd(Math.sin(phase)*18),dy=rnd(16*Math.cos(phase));
    l(ink,ax,ay,ax+dx,ay+dy);l(ink,ax+1,ay,ax+dx+1,ay+dy);
    r(gold,ax+dx,ay+dy,2,2);
  }
  d('#17253a',ax,ay,5,4);d('#719b97',ax+1,ay,2);
  const pulse=wave(t,.88)>.53;
  if(pulse)b.glow(x+13,y+11,12,red,.44);
  r(pulse?cream:red,x+11,y+10,5,2);
  b.glow(x+257,y+58,10,cream,.28);
}

function passenger(b,t,u,v){
  const {rect:r,disk:d,line:l,poly:p}=b;
  const release=smooth((t-5.88)/.38),impact=smooth((t-6.26)/.11)*(1-smooth((t-6.37)/.39));
  const free=1-release,hang=wave(t,2.38),settle=smooth((t-6.26)/.59);
  const x=rnd(u+free*(hang*6-5));
  const y=rnd(v+20+(156-v-20)*release*release+impact*9);
  const handX=rnd(u+(x-u)*release);
  function segment(ax,ay,zx,zy,width,color,edge){
    for(let i=-width;i<=width;i++){
      const shallow=Math.abs(ax-zx)>Math.abs(ay-zy);
      const dx=shallow?0:i,dy=shallow?i:0;
      l(Math.abs(i)===width?ink:i===width-1?edge:color,rnd(ax)+dx,rnd(ay)+dy,rnd(zx)+dx,rnd(zy)+dy);
    }
    d(color,rnd(zx),rnd(zy),width-1);
  }
  function arm(dir){
    const ax=x+dir*7,ay=y+12;
    const px=handX+dir*(16-2*settle+release*(1-settle)*10);
    const py=v+release*(y+12+18*settle-v);
    const ex=(ax+px)*.5+dir*(3+impact*5),ey=(ay+py)*.5+1;
    segment(ax,ay,ex,ey,4,blue,rim);
    segment(ex,ey,px,py,3,slate,'#936857');
    d(ink,rnd(px),rnd(py),4,3);r('#bd6441',px-2,py-2,5,3);r(gold,px-2,py-2,5);
  }
  function leg(dir){
    const sway=(hang*9-7)*free;
    const kx=x+dir*6+sway*.35+impact*dir*6;
    const ky=y+38+impact;
    const fx=x+dir*(10+3*impact)+sway;
    const fy=rnd((y+51+(dir===1?1:-3+wave(t,1.8)*2))*free+release*207);
    segment(x+dir*4,y+27,kx,ky,5,dir===1?'#464066':slate,rust);
    segment(kx,ky,fx,fy-3,4,slate,rim);
    r(ink,fx-5,fy-5,14,6);r(red,fx-4,fy-4,9,3);r(cream,fx-5,fy,14,2);
  }
  arm(1);leg(1);leg(-1);
  p(ink,x-10,y+6,x+9,y+6,x+11,y+30,x-8,y+30);
  p(blue,x-8,y+6,x+8,y+7,x+9,y+27,x-8,y+24);
  p(slate,x-8,y+15,x+9,y+23,x+9,y+28,x-8,y+26);
  l(cream,x-6,y+8,x+2,y+15,x+7,y+9);l(rim,x+2,y+15,x+2,y+26);
  r(gold,x+5,y+16,3,2);r(ink,x-10,y+26,20,4);r(gold,x-1,y+26,5,3);
  arm(-1);
  d(ink,x,y,11,10);
  p('#c05e43',x-6,y-5,x+9,y-4,x+10,y+3,x+6,y+9,x-3,y+8,x-6,y+3);
  p('#ef9254',x+2,y-2,x+9,y-3,x+10,y+3,x+3,y+5);
  r(ink,x+1,y,6,2);r(ink,x+4,y+5,5);
  d(ink,x-7,y+2,4,5);r(gold,x-9,y-1,3,6);
  p('#922944',x-11,y-3,x-9,y-9,x-5,y-12,x+5,y-12,x+10,y-7,x+10,y-4);
  p(red,x-2,y-12,x+6,y-12,x+10,y-8,x+17,y-6,x+17,y-4,x-3,y-5);
  l(cream,x-6,y-12,x+5,y-12,x+10,y-8,x+16,y-6);
}

export function flight(canvas){
  const b=board(W,H,canvas),sky=skylight(),city=towers(),shop=landing(),body=fuselage();
  const {rect:r,stamp,disk:d}=b;
  return t=>{
    const approach=smooth((t-2.6)/3.3),depart=smooth((t-6.16)/1.97);
    const x=rnd(87+9*wave(t,5)*(1-approach)+118*depart);
    const y=rnd(23+5*wave(t,3.2)*(1-approach)-17*approach-142*depart);
    const travel=24*(t<=3?t:t<6?t-(t-3)**2/6:4.5);
    stamp(sky);
    stamp(city,-int(travel));
    b.wash(.12,()=>r('#ba5c71',0,132,W,156));
    stamp(shop,397-rnd(365*approach),112+rnd((1-approach)*58));
    if(approach>.8){
      const reach=smooth((t-5.86)/.4);
      b.wash(.78*smooth((approach-.8)*5),()=>d(ink,262,209,rnd(26-11*reach),rnd(5-2*reach)));
      for(let i=0;i<23;i++){
        const phase=mod(t*1.18+i*.63,1);
        const px=259+(i%2?1:-1)*(7+phase*150+depart*180);
        const py=201+8*wave(i,7)-phase*phase*26;
        r(i%3?rim:gold,px,py,2+i%4);
      }
    }
    if(t<6.48)b.wash(.12,()=>b.poly(cream,x+253,y+59,x+259,y+59,x+332,H,x+253,H));
    stamp(body,x,y);
    rotors(b,x,y,t);
    passenger(b,t,t<6.16?x+175:262,t<6.16?y+94:100);
  };
}
