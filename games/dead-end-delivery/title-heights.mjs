import {board,W,H,int,mod,random,wave,tint} from './title-pixels.mjs';
import {chopper,tram} from './title-scenes.mjs';

const ink='#0c1429',slate='#243655',ridge='#3a5579',snow='#fff2d2',glacier='#9accca',frost='#bbe4de';
const amber='#ffb64e',light='#ffde85',coral='#ee5140',rust='#9f3544';

function massif(){
  const b=board(),rng=random(886);
  const {rect:r,poly:p,line:l,disk:d,glow:g}=b;
  b.ramp(0,64,'#276093','#ffb988',12);b.ramp(64,150,'#ffb988','#ffe099',9);
  d('#fff7bc',266,52,26);g(266,52,60,'#ffe76b',.46);
  for(let i=0;i<18;i++){
    const x=rng(384),y=rng(68);
    for(let j=0;j<7;j++){
      const u=x+rng(36),v=y+rng(5);
      r(y<34?'#c58b92':'#f78b69',u,v,2+rng(31));
      r(y<34?'#f0a27c':snow,u,v+2,1+rng(23));
    }
  }
  // The north face is cold. Thin ribbons of sunlight break across the ridge.
  p('#9e8090',0,76,23,56,78,94,111,65,132,93,171,67,249,96,285,60,316,89,354,41,384,70,384,173,0,173);
  p('#ffd699',278,84,285,60,306,81,293,73,297,85,289,78,289,91);
  p('#ffbf8c',319,87,354,41,384,70,356,54,358,66,350,61,332,88);
  p('#5f6693',0,91,51,74,66,83,108,54,136,90,146,77,152,79,179,48,186,46,201,21,205,26,210,28,230,68,236,65,251,85,258,86,274,109,320,73,346,97,384,78,384,179,0,179);
  p('#7c8fac',82,83,108,54,120,84,108,65,99,91,100,72);
  p(frost,68,83,108,54,102,62,110,72,102,67,80,83,92,71);
  p('#adabb9',135,98,179,48,186,46,201,21,202,31,198,41,199,56,187,69,184,86,178,80,158,111,165,92,143,113,151,95);
  p('#e6c1ba',184,49,201,21,218,46,223,63,199,45,203,39,197,38,193,52);
  p(snow,170,63,178,49,185,47,201,21,196,40,191,37,186,54,178,55,177,64);
  p(snow,201,21,211,30,230,68,236,65,251,85,245,83,235,71,240,87,222,66,207,53,216,56,208,37);
  p('#ffa876',206,42,227,67,218,65,232,87,222,80);
  p('#616694',203,54,211,61,222,99,229,89,241,124,167,133,175,108,201,74,194,91,209,72);
  p('#444e7f',202,33,205,51,211,60,198,53,193,66,176,80,184,66,189,65,197,49);
  p('#434f7c',210,70,214,75,209,77,203,96,202,86,193,92);
  p('#eabbb2',159,84,176,66,165,86,168,92,150,111,159,95,146,103);
  for(let i=0;i<90;i++){
    const x=141+rng(80),y=55+rng(58);
    if(x>183-(y-51)*.83 && x<198+(y-52)*.41)r(rng(2)?'#8582a3':'#cdc1bb',x,y,rng(3)+1);
  }
  p('#4c6188',0,101,48,96,79,114,112,84,134,111,142,105,196,147,271,90,283,99,330,79,384,113,384,224,0,238);
  p('#73829c',39,123,112,84,128,103,112,95,103,108,106,99,94,111);
  p('#7688a6',226,141,271,90,299,119,269,105,261,118,263,107);
  p('#8c9fb0',0,110,53,112,89,134,137,126,167,139,179,124,201,138,229,123,260,133,336,118,384,133,384,230,0,230);
  for(let i=0;i<110;i++){
    const y=124+rng(54);
    r(i%2?glacier:'#7d91a8',rng(W),y,3+rng(38),1);
  }
  // Tree lines recede into the haze and leave a winding wash of snow.
  for(let j=0;j<3;j++){
    const color=['#516b8c','#334e74','#1b3457'][j];
    for(let x=0;x<384;x++){
      const y=int(146+25*j-Math.abs(x-209)*.23+12*wave(x,187,j));
      const h=rng(5+6*j);
      r(color,x,y-h,1,H-y+h);
      if(x%5===0)p(color,x,y-h-8,x-3,y+3,x+3,y+4);
    }
  }
  p(glacier,187,170,193,165,228,165,196,180,216,181,233,174,230,186,181,189,192,181,205,174,197,172,213,167,200,167);
  // Curved cable and two high supports. The cabin uses the same height function.
  for(let x=0;x<W;x++){r(ink,x,cable(x));r(slate,x,cable(x)+3);}
  for(let x of [96,359]){
    const y=cable(x)-2;
    p(ink,x-2,y,x+2,y,x+13,225,x-14,225);
    p(ridge,x,y+5,x+2,y+6,x+7,213,x,218);
    l(ink,x-17,y+4,x+13,y-7,x+5,y+11,x-17,y+4);
    for(let j=-3;j<=3;j++)d(ink,x+j*4,cable(x+j*4)-2,2);
    r(coral,x-1,y-8,3,4);
  }
  return b;
}
const cable=x=>int(158-.34*x-.00023*x*x);

function cabin(){
  const b=board(49,59),{rect:r,poly:p,line:l}=b;
  p(ink,11,6,31,0,35,2,21,9,28,20,20,20,16,9,12,10);
  p(ink,2,22,13,17,41,17,47,24,47,47,41,54,9,54,2,49);
  r(coral,11,20,30,32);r(rust,4,23,10,26);r(amber,14,20,26);
  r(ink,4,25,41,16);r(ridge,15,26,11,13);r(ridge,28,26,14,13);
  p('#8bbbb9',16,27,24,27,17,38);p('#8bbbb9',29,27,39,27,34,31,33,30,29,37);
  r(slate,6,26,6,14);r(ink,26,41,1,11);r(light,5,42,39);
  r(snow,35,44,2,6);r(snow,33,46,6,2);
  l(snow,3,22,13,18,41,18,45,23);
  return b;
}

function summitEdge(){
  const b=board(),{rect:r,poly:p,line:l,disk:d}=b,rnd=random(323);
  p(ink,0,265,88,247,154,239,192,217,235,215,316,209,384,186,384,288,0,288);
  p('#2a4870',0,251,123,231,183,220,227,213,302,214,384,187,369,225,346,231,356,260,199,245,152,274,97,262,0,280);
  p(glacier,0,249,57,235,89,248,149,227,181,222,240,207,316,204,384,185,384,202,333,221,260,219,243,231,208,227,157,243,118,240,94,259);
  p(snow,126,236,145,224,174,219,194,215,224,215,240,207,312,204,351,192,385,185,359,199,362,203,314,216,257,216,233,222,190,222,181,228,148,230);
  for(let i=0;i<86;i++){
    const x=117+rnd(276),y=245+rnd(35)-int((x-120)*.12);
    r(i%4?ridge:iceTint,x,y,2+rnd(11),2);
  }
  for(const [x,y] of [[67,228],[102,215],[137,224]]){
    r(ink,x,y,3,28);
    for(let j=0;j<6;j++){
      p(ink,x,y-51+j*10,x-6-j*3,y-30+j*10,x+6+j*3,y-30+j*10);
      l(slate,x,y-47+j*10,x+5+j*2,y-31+j*10);
    }
  }
  r(ink,351,94,5,111);r('#875052',352,96,2,110);r(light,352,96,1,107);
  for(const j of [104,145]){
    r(ink,350,j,7,6);r(amber,350,j+1,6,2);
  }
  p(ink,328,122,338,114,378,114,378,132,338,132);
  p('#7d3e45',330,122,338,116,376,116,376,130,338,130);
  b.text('372 M',342,120,snow);l(snow,331,119,337,114,378,114);d(ink,353,94,3);
  return b;
}
const iceTint='#71a5b0';
function tube(b,ink,x,y,a,c,w){
  // Four-sided strokes retain a hard pixel edge for oblique frame members.
  const dist=Math.max(1,Math.hypot(a-x,c-y));
  const u=Math.round((c-y)*w/dist),v=Math.round((x-a)*w/dist);
  b.poly(ink,x-u,y-v,x+u,y+v,a+u,c+v,a-u,c-v);
  b.disk(ink,x,y,w);b.disk(ink,a,c,w);
}
function trailBike(){
  const b=board(),{disk:d,line:l,poly:p,rect:r}=b;
  d('#50607b',272,216,75,3);
  for(const x of [232,313]){
    for(let i=0;i<16;i++){
      const a=i*Math.PI/8;
      l(ridge,x,191,x+Math.round(Math.sin(a)*23),191+Math.round(Math.cos(a)*23));
    }
    // Open wheel centers reveal the real landscape.
    for(let i=0;i<174;i++){
      const a=i*2*Math.PI/174,u=x+Math.round(Math.cos(a)*23),v=191+Math.round(Math.sin(a)*23);
      d(ink,u,v,2);if(i%3===0)d(slate,u,v,1);
    }
    d(ink,x,191,5);d('#8b9da1',x,191,3);d(slate,x,191,2);
    l('#7390a4',x-21,182,x-15,174,x-9,170);
  }
  l(ink,274,192,313,188,316,195,276,201,274,192);
  tube(b,ink,286,149,262,162,6);
  tube(b,ink,262,162,265,185,4);
  tube(b,slate,284,151,261,163,3);
  r(ink,253,182,17,7);r('#91645f',253,187,15);
  for(const [x,y,u,v] of [[275,197,313,191],[313,191,283,165],[283,165,249,159],[249,159,275,197],[275,197,287,151],[232,191,254,147]]){
    tube(b,ink,x,y,u,v,3);
    tube(b,coral,x,y,u,v,1);
    l(amber,x,y-1,u,v-1);
  }
  tube(b,ink,233,190,244,169,3);l(frost,234,187,241,173);
  tube(b,ink,254,148,236,145,2);r(ink,278,151,22,4);
  d(ink,275,197,6);d(ridge,275,197,4);l(ink,275,197,285,208);r(ink,280,208,12,2);
  // One foot on the ground at the start of the descent.
  tube(b,ink,289,147,270,175,7);tube(b,ink,270,175,276,210,5);
  tube(b,'#333451',289,148,270,175,5);tube(b,'#39415e',270,175,276,207,3);
  l('#a17875',278,154,265,173,268,190);
  p(ink,272,202,281,203,282,216,260,216,261,210,272,208);
  r('#984346',266,211,11,3);r(snow,261,215,19);
  return b;
}
function rider(b,t){
  const {rect:r,poly:p,line:l,disk:d}=b;
  const y=int(1+1.1*wave(t,4));
  p(ink,267,109+y,285,117+y,302,145,291,153,278,152,261,129+y);
  p('#205267',267,112+y,283,120+y,298,141,290,146,277,137);
  tube(b,ink,288,107+y,302,128+y,10);
  tube(b,'#275a67',288,107+y,302,128+y,8);
  l('#74bba9',289,98+y,298,104+y,309,121+y);
  l(ink,288,108+y,304,130+y);r(amber,301,117+y,4,3);
  tube(b,ink,274,117+y,258,136,8);
  tube(b,ink,258,136,240,144,5);
  tube(b,slate,273,119+y,258,136,5);
  tube(b,slate,258,136,242,143,3);
  l('#89919a',265,116+y,253,132,240,139);
  d(ink,237,145,5);r(coral,233,142,6,2);
  d(ink,262,100+y,15,15);
  p('#a4463f',249,99+y,259,97+y,263,105+y,257,109+y,246,105+y);
  r(honey,246,103+y,3,3);r(ink,249,99+y,7,2);r(snow,250,101+y);
  p(ink,238,97+y,250,91+y,258,82+y,269,85+y,276,95+y,274,99+y,256,96+y);
  p(coral,240,96+y,250,92+y,258,84+y,267,85+y,274,92+y,274,97+y,259,94+y);
  p(rust,259,94+y,262,86+y,271,90+y,274,97+y);l(light,238,97+y,250,91+y,258,83+y,267,85+y);
  d(ink,262,114+y,7);d(amber,262,114+y,5);d(rust,262,114+y,3);
  r(snow,261,111+y,3,1);
}
const honey='#ff9742';

export function summit(canvas){
  const b=board(W,H,canvas),base=massif(),lift=cabin(),edge=summitEdge(),bike=trailBike(),rng=random(102);
  const {stamp,rect:r,poly:p,line:l}=b;
  const flakes=Array.from({length:115},()=>[rng(W),rng(H),rng(3)+1]);
  return t=>{
    stamp(base);
    const x=int(159+t*6.5);
    stamp(lift,x-21,cable(x)-4);
    stamp(edge);
    for(let i=0;i<29;i++){
      const y=98+int(wave(t,1.75,-i*.26)*(1+i*.1));
      r(i%12<6?coral:rust,356+i,y,1,13-int(i*.44));
    }
    for(let i=0;i<3;i++){
      const u=183+i*12+int(t*3),v=54+int(3*wave(t,6,i))+i*5,h=int(wave(t,1.36,i)*2.6);
      l(ink,u-5,v-h,u,v+1,u+5,v-h);
    }
    stamp(bike);
    rider(b,t);
    for(const [x,y,z] of flakes){
      const a=mod(x-t*16*z,W),c=mod(y+t*8*z+wave(t,4,x)*3,H);
      if(z<3)r('#fffddb96',a,c,z);else p('#fffddb9c',a,c,a+5,c-1,a+2,c+1);
    }
  };
}

// The needle and the double crown use the violet-and-pink palette of Roof 78.
const plum='#37255c',lilac='#9d75b9',rose='#ff87c8',neon='#68e9e2',night='#100f29';
function metropolis(){
  const b=board(),rnd=random(333),lights=[];
  const {rect:r,poly:p,line:l,glow:g}=b;
  b.ramp(0,56,'#170f34','#60377a',8);b.ramp(56,118,'#60377a','#fc7793',9);
  b.ramp(118,183,'#d6668f','#48245b',8);b.ramp(183,H,'#48245b','#170e31',8);
  for(let i=0;i<130;i++)r(i%7?lilac:'#ffe4dd',rnd(W),rnd(66));
  for(let i=0;i<27;i++){
    const x=rnd(W),y=rnd(72)+19;
    for(let j=0;j<7;j++)r(y<49?'#4a275e':'#9a4381',x+rnd(23),y+rnd(3),rnd(32)+1);
  }
  for(let j=0;j<3;j++)for(let x=0;x<W;x+=4+rnd(9)){
    const u=4+rnd(9),y=64+rnd(39)+j*23,c=['#9b447f','#713775','#45295d'][j];
    r(c,x,y,u,90);r(c,x+2,y-2,u-3,2);
    r(c,x+3,y-rnd(19),1,35);
    for(let i=0;i<30;i++)r([rose,'#c76b9e','#aa5189'][j],x+rnd(u),y+rnd(53),1+rnd(2));
  }
  function tower(x,y,w,base,band,sign=0){
    const shade=tint(base,'#120e2d',.55),shine=tint(base,lilac,.27);
    const side=int(w*.35),d=int(w*.19),end=H-y;
    r(shade,x,y,w,end);
    p(base,x+w,y,x+w+side,y-d,x+w+side,H,x+w,H);
    p(shine,x,y,x+side,y-d,x+w+side,y-d,x+w,y);
    l(band,x,y,x+w,y,x+w+side,y-d);
    r(base,x+3,y-5,side+3,5);r(shade,x+4,y-5,side,2);
    if(sign){
      r(band,x+w-2,y+2,1,Math.min(113,end));g(x+w,y+34,9,band,.29,37);
      if(sign===2){
        for(const offset of [4,19]){
          r(base,x+offset,y-14,5,12);r(band,x+offset,y-15,5,2);
          r(band,x+offset+2,y-20,1,6);
        }
      }else{
        for(let i=0;i<4;i++){
          r(shade,x+2+i*3,y-i*7-7,w-4-i*5,7);
          r(band,x+2+i*3,y-i*7-7,w-4-i*5,2);
        }
        r(shade,x+int(w*.53),y-47,2,21);r(rose,x+int(w*.53),y-48,2,4);
      }
    }
    const span=sign?4:3;
    for(let v=y+3;v<H;v+=span){
      const line=rnd(9);
      if(!line)r(shine,x,v,w-2);
      for(let u=x+2;u<x+w-3;u+=4)if(rnd(5)<3){
        const c=line===1?band:[shine,shine,base,band,amber,'#ec9ca9'][rnd(6)];
        r(c,u,v,2,sign?2:1);
        if(rnd(26)===0&&u>111)lights.push([u,v]);
      }
      for(let j=2;j<side;j+=3)if(rnd(3)!==0)r(rnd(9)===0?band:shine,x+w+j,v-int(j*.48),1,2);
    }
  }
  for(let x=0;x<390;x+=16+rnd(17))tower(x,112+rnd(50),12+rnd(12),'#533071',rnd(2)?rose:'#ef9886');
  tower(63,109,29,plum,neon);tower(128,87,19,plum,'#9c8edb');tower(281,100,17,plum,rose);
  tower(334,74,27,plum,rose,2);tower(179,66,32,'#352451',neon,1);
  tower(158,101,15,'#442460',neon);tower(215,132,18,'#422455','#beb1fe');
  tower(251,151,24,plum,rose);tower(302,138,22,slate,neon);
  tower(107,156,30,'#2b214b',rose);
  // Headlights in the gap between towers, and an elevated crossing.
  p('#151330',227,273,232,196,251,196,295,288);
  l('#e99685',237,198,254,287);l(rose,246,198,282,287);
  r(night,88,188,296,6);r(lilac,88,188,296);r('#ef7e94',88,194,296);
  for(let x=94;x<384;x+=34){r(night,x,195,5,93);r('#734581',x,196,1,92);}
  tower(193,208,30,'#272145','#f6589b');tower(145,175,39,'#22203e','#917cdf');
  r(night,198,215,21,53);r(rose,199,216,19,51);r('#522152',200,217,17,49);
  b.text('7',204,223,'#ffc49d',2);b.text('8',204,244,'#ffc49d',2);
  return {b,lights};
}

function roof(){
  const b=board(),{rect:r,poly:p,line:l}=b;
  p(night,229,215,338,185,384,188,384,288,242,288,242,237,229,237);
  p('#544381',229,215,338,185,384,188,384,203,257,226);
  p('#2d2854',230,218,351,190,384,193,384,200,257,227);
  l(rose,229,215,338,185,383,188);
  l('#97648b',260,228,383,202);
  l(slate,231,221,259,229,259,239);
  for(let x=260;x<384;x+=24){
    const y=225-int(.21*(x-260));
    p(plum,x,y+8,x+16,y+5,x+16,y+11,x,y+15);
  }
  r(night,363,112,11,105);r(slate,365,112,2,93);r(rose,362,111,13,4);
  r(slate,366,46,4,72);r(night,366,23,2,57);
  r(rose,366,22,2,2);r(ink,358,68,18,5);r(ink,354,78,26,6);
  r(slate,355,79,24);l(ink,356,80,366,104,371,89,379,80);
  return b;
}

function lookoutOnRoof(b,t,afterDark){
  const {rect:r,poly:p,disk:d,line:l}=b;
  const bob=int(.78+.7*wave(t,3.6)),y=104+bob;
  d(night,296,207,42,4);
  // One knee against the ledge, the other foot braced on the parapet.
  p(ink,292,149,318,153,329,171,322,183,308,189,336,194,333,202,287,205,283,196,291,181,274,173,267,198,253,205,260,167,269,155);
  p('#353051',278,159,304,156,311,176,293,188,303,184,288,201,285,196,294,177,280,170,269,173,261,198,257,197,263,165);
  p('#51406c',264,168,274,162,299,163,282,167,269,166,265,183);
  l(rose,254,199,261,166,270,156,294,156);l(lilac,265,197,271,174,279,173);
  r(ink,245,203,24,9);r(ink,256,196,12,12);
  r('#b15367',252,206,14,3);r(rose,245,211,24);r(neon,297,203,23);
  p(night,272,y+32,277,y+11,302,y+4,315,y+11,334,y+53,318,y+69,286,y+65);
  p('#2d2447',275,y+31,282,y+15,306,y+12,320,y+55,304,y+57,287,y+50);
  l(rose,277,y+35,277,y+18,291,y+8);
  // The wind lifts the tail of the rain jacket.
  p(ink,304,y+44,332,y+38,358,y+56+int(6*wave(t,2)),347,y+59,363,y+72+int(3*wave(t,2)),323,y+69);
  tube(b,ink,312,y+21,325,y+39,13);tube(b,'#154658',312,y+21,325,y+39,10);
  l(neon,306,y+13,313,y+10,325,y+15,336,y+32,336,y+40);
  l(ink,314,y+14,328,y+34,332,y+49);r(amber,323,y+23,3,5);
  // The red cap dips toward the radio when its status light comes on.
  const h=y+int(3*wave(t,7));
  d(night,282,h,17,19);
  p('#883443',264,h-2,279,h-7,283,h+5,270,h+14,265,h+12,265,h+6,260,h+5);
  p('#d8574c',264,h-3,275,h-4,270,h+4,270,h+8,264,h+7,260,h+5);
  p(ink,266,h+9,274,h+10,280,h+4,290,h+8,281,h+17,268,h+15);
  r(light,262,h+4,4);r(ink,264,h-2,9,2);r(light,265,h,2);
  r(coral,266,h+8,4);d('#9a454a',280,h+2,3,4);
  p(ink,247,h-2,264,h-11,274,h-20,287,h-21,301,h-10,302,h-1,270,h-4);
  p(coral,248,h-3,265,h-11,275,h-18,286,h-19,299,h-9,300,h-3,270,h-6);
  p(rust,278,h-6,281,h-18,290,h-15,299,h-3);
  l(light,250,h-4,264,h-11,275,h-19,287,h-20);
  l(rose,289,h-19,300,h-11,301,h-3);
  d(night,290,h+17,9);d(rust,290,h+17,7);d(amber,289,h+16,6);d(ink,289,h+16,4);r(light,285,h+12,4);
  const u=afterDark?262:253,v=afterDark?h+26:166;
  tube(b,ink,298,y+25,276,159,9);
  tube(b,ink,276,159,u,v,7);
  tube(b,'#42345d',298,y+25,276,159,6);tube(b,'#392d54',276,159,u,v,5);
  l(lilac,298,y+20,280,145,275,152);
  if(afterDark){
    r(ink,u-7,v-12,10,19);r(ink,u-5,v-24,2,12);r(lilac,u-7,v-12,1,15);
    const on=wave(t,.95)>.4;
    r(on?neon:slate,u-4,v-10,5,3);
    if(on)b.glow(u-3,v-9,8,neon,.32);
  }
  d(ink,u,v,6);r('#a44d67',u-5,v-3,6,3);r(rose,u-5,v-3,4);
}

export function spire(canvas,afterDark=true){
  const b=board(W,H,canvas),{b:city,lights}=metropolis(),edge=roof(),rail=tram();
  const {rect:r,poly:p,stamp,glow:g}=b;
  return t=>{
    stamp(city);
    for(const [x,y] of lights)if(wave(t,3+x%4,y)>.79)r(neon,x,y,2);
    for(let i=0;i<6;i++){
      const k=mod(t*17+i*23,83);
      r(i%2?coral:amber,239+int(k*.27),200+k,2,3);
    }
    const tx=int(mod(88*t+140,505))-95;
    stamp(rail,tx,180);
    if(afterDark){
      const x=int(268+37*wave(t,9,.45)),y=int(49+5*wave(t,4));
      const a=int(226+73*wave(t,6));
      b.wash(.11,()=>p('#fffada',x+5,y+5,x+7,y+5,a+29,213,a-30,222));
      chopper(b,x,y,t);
      g(x+6,y+5,10,snow,.42);
      g(a,213,25,light,.33,7);
    }else{
      const x=int(179+74*wave(t,13));
      b.wash(.34,()=>p('#f6d8ff',x,144,x+9,144,310,0,282,0));
    }
    stamp(edge);
    if(wave(t,2)>.23)g(368,110,21,rose,.6);
    lookoutOnRoof(b,t,afterDark);
  };
}
