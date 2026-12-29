import {board,W,H,int,mod,random,wave,tint} from './title-pixels.mjs';
import {tram} from './title-scenes.mjs';

const ink='#090d20',coal='#101a31',blue='#203557',jade='#21606b',teal='#40bab2',mint='#94ffcd';
const violet='#432743',wine='#792845',pink='#eb475c',amber='#ff933f',sun='#ffea88';
const street=164;

function alley(){
  const b=board(W,street),{rect:r,poly:p,line:l,disk:d,glow:g,text}=b,rnd=random(772);
  b.ramp(0,160,'#161e42','#399991',10);
  // A slice of the inner city behind the railway.
  for(let x=5;x<384;x+=15+rnd(12)){
    const y=4+rnd(46);
    r(blue,x,y,18,147-y);r(coal,x,y,5,136-y);
    r(coal,x+6,y-7,8,8);r(coal,x+9,y-16,1,10);
    for(let v=y+2;v<75;v+=5)for(let j=x+6;j<x+17;j+=4){
      r([teal,jade,amber,jade,jade,mint][rnd(6)],j,v,2,2);
    }
  }
  // Thin openings between the layers of the lane.
  r(ink,0,47,W,8);r('#535376',0,48,W);r(ink,0,43,W,2);
  for(let x=0;x<W;x+=6){r(ink,x,43,1,5);r(jade,x,50,3);}
  for(let x=76;x<384;x+=75){
    p(coal,x,54,x+61,54,x+37,72,x+37,144,x+28,144,x+28,71);
    l(blue,x+2,55,x+29,71,x+29,159);
    r(ink,x+32,71,3,76);
  }
  r(blue,0,117,W,47);r('#306374',145,120,144,42);
  r('#388c88',175,130,64,32);r('#45ab9b',191,139,37,22);
  for(const [x,w,y] of [[120,43,81],[151,28,111],[171,14,129],[183,10,135],[236,24,74],[227,16,113],[219,10,133]]){
    r(blue,x,y,w,165-y);
    r(jade,x+1,y+2,w-3,157-y);
    for(let i=0;i<3;i++){
      r(ink,x+2,y+7+i*14,w-2,9);
      r(i%2?amber:teal,x+3,y+8+i*14,w-5,4);
    }
  }
  for(let x=117;x<276;x+=26){
    r(coal,x,150,7,14);r(sun,x+1,151,5,6);
  }
  // Criss-crossing power lines and incandescent paper lanterns.
  for(const [top,depth] of [[17,18],[25,14],[41,26],[36,22],[71,19],[90,17],[112,12]]){
    for(let i=0;i<=210;i++){
      const x=101+i,y=int(top+depth*(1-((i-105)/105)**2));
      r(ink,x,y);
      if(i%21===9&&top===71){
        r(ink,x,y,1,6);d(wine,x,y+8,4,5);d(pink,x,y+8,3,4);
        r(amber,x-1,y+5,3,6);r(sun,x,y+7,1,3);r(ink,x-1,y+13,3);
        g(x,y+8,10,amber,.24);
      }else if(i%12===5&&top===112)r(sun,x,y+1,2,2);
    }
  }
  r(coal,0,0,139,164);r(violet,123,0,18,164);
  p(coal,132,0,150,9,151,164,125,164);
  for(let y=15;y<155;y+=12){r(blue,121,y,23,6);r(ink,121,y+8,25,1);}
  r(ink,130,53,37,71);r(pink,132,55,33,66);r(wine,133,56,31,64);
  for(const [i,letter] of [...'NELA'].entries())text(letter,144,62+i*14,sun);
  l(ink,147,124,147,144,157,149,157,161);
  r(ink,246,37,44,128);r(jade,249,40,18,114);
  r(ink,238,82,23,34);r(teal,239,83,21,32);r(blue,240,84,19,30);
  text('24',244,89,mint);text('H',247,101,amber);
  p(ink,17,119,122,116,179,145,16,148);
  p(wine,31,122,122,121,175,144,25,144);
  for(let i=0;i<4;i++)r(pink,92+i*19,122+i*4,12,4);
  r(ink,101,144,75,6);r(amber,101,146,75,2);
  r(ink,116,147,2,21);r(ink,170,147,2,25);
  r(ink,32,154,128,10);r(violet,111,158,62,6);
  for(const [x,y] of [[191,142],[223,135],[177,133]]){
    d(ink,x,y,2,3);r(ink,x-2,y+3,5,8);
    r(ink,x-2,y+11,2,7);r(ink,x+1,y+11,2,7);r(jade,x-1,y+4,3,4);
  }
  g(206,137,37,mint,.14);
  g(154,88,25,pink,.16,40);
  r(ink,274,0,110,165);
  return b;
}

function stalls(){
  const b=board(),{rect:r,line:l,poly:p,disk:d,glow:g,text}=b,rnd=random(17);
  // Right frontage. Roll-up shutter, tiled counter and a neon trafo.
  r(ink,281,0,103,190);r(blue,284,0,82,163);
  for(let x=286;x<380;x+=14){
    r(jade,x,0,9,56);r(coal,x+1,0,7,54);r(teal,x,39,8,2);
  }
  p(ink,257,80,288,38,384,21,384,201,283,182,283,89);
  r(wine,280,81,104,79);
  for(let i=0;i<17;i++)r('#542741',279,80+i*4,96,2);
  r('#42203a',275,108,100,34);r('#994243',275,109,94,21);
  for(let j=0;j<12;j++){
    const x=279+j*8,s=rnd(3),h=6+rnd(11);
    r('#492137',x,131-h,6,h);r([amber,jade,pink][s],x+1,133-h,4,h-4);
    r(sun,x+1,131-h,3,1);
  }
  for(let i=0;i<3;i++){
    r(ink,307+i*14,96,9,15);r('#585975',308+i*14,98,6,7);
    r(sun,310+i*14,101,2);
  }
  r('#f97545',276,132,99,3);
  r(ink,273,135,111,6);r(wine,277,141,101,5);
  p(blue,279,148,383,148,383,195,279,174);
  for(let i=0;i<9;i++)l(ink,280+i*11,151,280+i*11,175+i*2);
  r(jade,280,153,101,2);r(ink,277,142,6,36);
  // Angled striped canvas below the lettering.
  p(ink,256,83,279,59,384,56,384,92,256,94);
  for(let i=0;i<7;i++){
    const x=260+i*19,primary=i%2?wine:pink;
    p(primary,x,82,x+18,62,x+36,62,x+17,83);
    p(i%2?'#5f263b':'#b33350',x,83,x+17,83,x+17,89,x+13,92,x+4,92,x,89);
    l(i%2?pink:amber,x,82,x+16,82);
  }
  r(ink,261,41,122,29);r(pink,262,42,119,26);r('#4e2039',263,43,117,24);
  r(ink,265,45,113,20);
  text('NACHTMARKT',267,49,pink,2,1);text('NACHTMARKT',267,48,'#ffb76d',2,1);
  g(322,54,75,pink,.18,27);
  for(const x of [272,360]){
    r(ink,x,86,2,12);d(wine,x,107,9,13);d('#fa5844',x,107,7,12);d(amber,x,107,4,11);
    for(let j=0;j<5;j++)r(j===2?sun:'#bf3d36',x-6,99+j*4,13);
    r(sun,x-1,98,2,18);r(coal,x-4,94,9,3);r(coal,x-3,119,7,2);r(pink,x,120,1,4);
    g(x,109,23,amber,.31,28);
  }
  for(const x of [378,381]){r(ink,x,0,4,208);r(jade,x,25,1,168);}
  r(ink,337,161,54,39);r(jade,339,163,41,22);
  for(let i=0;i<5;i++)r(coal,340,167+i*4,40,2);
  r(ink,340,163,4,35);r(ink,375,163,4,35);
  r('#4b4358',356,171,12,8);r(amber,358,173,6,3);
  // Drinks machine and street clutter opposite the stall.
  r(ink,83,109,59,87);r(blue,85,111,55,80);
  r('#428b93',89,116,47,6);r(mint,92,116,39,4);
  for(let j=0;j<3;j++)for(let i=0;i<5;i++){
    const x=91+i*8,y=125+11*j;
    r([amber,mint,pink][rnd(3)],x,y,5,9);r(ink,x,y+5,5,2);r(sun,x+2,y-1,2);
  }
  r(ink,90,162,42,19);r(teal,125,165,3,3);
  p(ink,0,46,89,73,89,288,0,288);
  r(ink,146,152,14,26);r(jade,148,157,11,3);r(ink,143,154,19,3);
  return b;
}

function buyer(){
  const b=board(71,95),{poly:p,rect:r,disk:d,line:l}=b;
  // Looking right, into the light of the stand.
  p(ink,12,89,14,46,23,36,44,29,56,37,63,68,59,85,52,87,50,94,18,94);
  p('#22263d',15,76,15,47,25,36,49,34,54,40,39,73,44,87,16,89);
  p(violet,43,49,51,38,57,41,61,64,56,80,50,82,51,57);
  l(amber,47,33,56,38,62,60,61,74);
  l(teal,12,79,13,49,17,42,25,37);
  // Collar and headphones.
  p(ink,13,39,14,32,21,28,52,28,50,41,27,47);
  p(violet,16,37,16,33,25,31,48,31,46,39,27,43);
  l('#5c3d5d',15,35,27,40,37,39);
  l('#6abdae',14,37,14,32,25,29);
  d(ink,34,20,14,16);
  p('#a23a3d',39,14,46,16,48,21,51,24,48,25,47,29,42,30,39,27);
  p(ink,38,22,42,25,43,28,48,28,47,32,42,32,37,29);
  l(amber,47,21,50,24,48,24);
  r(ink,45,20,4);r(sun,46,21);r(amber,48,26,2);
  d('#48253d',40,22,2,3);d('#d75e47',41,22,1,2);
  p(ink,19,16,21,7,28,3,39,1,46,6,49,13,59,16,58,18,44,17,38,15,21,20);
  p(pink,20,15,22,8,29,4,38,2,45,7,48,13,58,16,42,14,24,17);
  p('#a62643',22,16,23,9,29,5,37,4,41,13);
  r(ink,24,11,8,4);r(amber,25,15,5);
  l(amber,37,2,45,7,48,13,58,16);l(teal,20,13,22,7,29,3);
  d(ink,43,33,6);d('#aa5a41',44,33,4);d(amber,45,32,3);d(ink,44,33,2);
  d(ink,31,21,7);l(blue,21,17,30,20,37,18);
  // Dark teal pack and worn zipper.
  p(ink,3,89,7,54,15,46,36,44,45,51,42,90,28,95,7,94);
  p('#18334a',5,89,9,56,16,48,35,46,41,50,39,88,21,92,9,91);
  p('#225465',8,66,10,55,17,48,35,47,39,51,18,55,14,62);
  l(teal,5,83,8,57,16,47,32,45);
  l(ink,31,91,33,53,40,51);l('#934046',39,81,42,52);
  r(coal,8,69,21,18);r('#20435a',9,71,19,15);
  r(ink,7,67,21,4);r('#3a6373',10,67,16);r(amber,24,68,2,4);
  for(let i=0;i<9;i++)r('#2e4d63',12+(i*9)%13,74+i);
  l(ink,42,44,48,43,52,52,52,84);l('#b95148',47,44,51,52);
  r('#bd764a',47,64,6,5);r(ink,48,65,4,3);
  return b;
}

function wetStreet(alley,shops){
  const b=board(),{rect:r,line:l}=b,rnd=random(5);
  b.stamp(alley);
  b.ramp(street,H,'#226071','#0d0c24',10);
  // Each puddle samples the same reversed section of the street once. Animation
  // changes a few highlights, never the underlying pavement texture.
  const inverted=board();inverted.stamp(alley);inverted.stamp(shops);
  for(let y=164;y<H;y++){
    const v=163-int((y-164)*.79);
    const dx=rnd(5)-2;
    b.wash(.43,()=>b.slice(inverted,0,v,W,1,dx,y));
  }
  for(let i=0;i<9;i++)l(ink,130+i*19,165,-84+i*72,H);
  for(const y of [170,179,193,217,251])r(coal,0,y,W);
  for(let i=0;i<1750;i++){
    const x=rnd(W),y=165+rnd(121);
    r(x>277?[coal,violet,wine,'#c44255','#94404e'][rnd(5)]:[coal,blue,jade,'#4b8790'][rnd(4)],x,y,2+rnd(11));
  }
  for(let i=0;i<165;i++){
    const y=rnd(119),x=rnd(4);
    r([teal,mint,pink,amber][x],[196,209,310,275][x]+rnd(10+int(y/4))-int(y/8),164+y,2+rnd(7));
  }
  b.stamp(shops);
  return b;
}

function cat(b,t){
  const {poly:p,line:l,disk:d,rect:r}=b;
  r(ink,306,213,55,4);r(violet,310,217,43,2);
  d(ink,332,204,10,10);d(ink,326,198,7,12);
  p(ink,321,187,321,179,327,186,331,184,335,179,336,192,330,197,322,193);
  p('#713443',328,195,332,191,335,201,339,203,340,207,332,204);
  r(ink,319,210,9,4);l(amber,321,184,322,180,326,185,331,184,335,180,335,188);
  l(pink,335,195,340,202,341,206);
  const c=int(wave(t,3)*3);
  for(let j=0;j<3;j++)l(ink,335,210+j,350,213+j,357,210+j,360+c,199+j);
  l('#e88c4d',344,210,351,212,357,208,360+c,199);
  if(wave(t,3.9)<.97){r(mint,321,189,2);r(mint,327,189,2);}
}

export function market(canvas){
  const b=board(W,H,canvas),base=wetStreet(alley(),stalls()),man=buyer(),train=tram();
  const {rect:r,poly:p,stamp,line:l,disk:d,glow:g}=b,rnd=random(904);
  const rain=Array.from({length:190},()=>[rnd(W),rnd(H),rnd(4)+1]);
  return t=>{
    stamp(base);
    const x=int(mod(60*t+67,387))-78;
    const u=Math.max(0,151-x),w=Math.min(90-u,275-x-u);
    if(w>0)b.slice(train,u,0,w,6,x+u,37);
    for(let i=0;i<46;i++){
      const [u,v]=rain[i],j=mod(t*1.7+v/17,1),xx=123+u%256,yy=167+v%98;
      if(j<.62)r(xx>275?'#ff9e65':teal,xx-int(j*6),yy,1+int(j*12));
      if(j<.14)r(mint,xx,yy-2,1);
    }
    // Steam rises off a vent in front of the market.
    for(let i=0;i<14;i++){
      const j=mod(t*.35+i*.15,1),dx=314+int(5*wave(t,3,i)+j*10);
      b.wash(.12*(1-j),()=>d('#ffbd90',dx,133-int(j*52),2+int(7*j),4+int(11*j)));
    }
    g(320,56,53,'#ff6648',.11+.05*wave(t,2.5),17);
    g(254,92,16,mint,.11+.07*wave(t,3),28);
    d(ink,248,218,34,4);
    // Legs, coat hem and a case, with the head and shoulders rising subtly.
    const y=int(.82+.8*wave(t,4));
    p(ink,224,156,258,156,264,208,271,212,272,218,252,218,241,177,234,217,216,216,215,211,221,207);
    p(blue,223,163,236,166,230,191,226,206,223,205,226,180);
    l(jade,223,161,219,203);l('#a4474d',258,160,264,209,270,212);
    r('#886170',250,218,22);r('#367e84',216,216,19);
    stamp(man,207,72+y);
    r(ink,256,155+y,12,11);r('#77516b',257,156+y,8,4);
    r(ink,245,162+y,35,26);r(violet,247,164+y,31,21);
    r(coal,248,166+y,28,17);r(amber,277,164+y,2,19);
    r('#d58945',252,165+y,4,3);r('#d58945',270,165+y,4,3);
    r(ink,256,160+y,12,3);r(amber,259,160+y,6);
    for(let i=0;i<14;i++)r(ink,221+i%3+int(wave(t,1.7,i)*3),221+i*4,16+(i*5)%19,2);
    cat(b,t);
    for(const [x,y,v] of rain){
      const u=mod(x-(19+v*5)*t,W),j=mod(y+(140+v*36)*t,H);
      l(v>3?'#d1ffef58':'#80d1ed45',u,j,u-1,j+v+1);
    }
  };
}
