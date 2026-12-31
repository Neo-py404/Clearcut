import {board,W,H,int,mod,wave,random,tint} from './title-pixels.mjs';
import {chopper} from './title-scenes.mjs';

const ink='#0b1023',deep='#1d203a',steel='#39405d',chrome='#8bafb7',shine='#ffe49d';
const red='#eb4539',lacquer='#b72c3f',shade='#702039',ruby='#ff8146',lemon='#fff7be';
const lineY=195;

function coast(){
  const b=board(),{rect:r,disk:d,poly:p,line:l,glow:g}=b,rnd=random(323);
  b.ramp(0,64,'#29406d','#d57472',10);
  b.ramp(64,119,'#d57472','#ffcb79',9);
  b.ramp(119,146,'#7894a0','#445679',6);
  d(shine,212,91,24);g(212,91,61,'#ffb850',.33);
  for(let i=0;i<28;i++){
    const x=rnd(W),y=10+rnd(83);
    const color=y<41?'#53507a':y<71?'#bc6164':'#ef9962';
    for(let k=0;k<5;k++)r(color,x+rnd(29),y+rnd(5),8+rnd(25));
    r(tint(color,shine,.46),x+14,y+5,rnd(31)+6);
  }
  p('#a05b6c',0,90,42,75,69,84,92,70,110,75,131,69,148,82,168,87,178,99,188,102,197,111,238,100,255,86,274,82,304,62,340,85,363,64,384,72,384,119,0,119);
  p('#834d66',0,94,68,88,114,103,144,91,164,102,204,114,235,109,263,91,283,99,349,72,384,95,384,119,0,119);
  for(let x=0;x<W;x+=2+rnd(7)){
    if(x>171&&x<249)continue;
    const y=108-rnd(x>300?43:23);
    r('#614467',x,y,3+rnd(6),119-y);
    if(rnd(3)===1){r('#614467',x+2,y-6,1,7);r('#ffc861',x+2,y-7);}
  }
  r('#563b59',0,117,384,3);
  for(let i=0;i<330;i++){
    const x=rnd(W),y=120+rnd(24);
    r(Math.abs(x-210)<8+rnd(21)?shine:rnd(2)?'#e38b73':steel,x,y,2+rnd(10));
  }
  // Low trestle in the strait, freight terminal and moving-road shadows.
  r('#393257',0,113,W,3);
  for(let x=0;x<W;x+=14){r('#393257',x,114,2,14);r(shine,x+1,112,1);}
  for(const x of [89,263,312,338]){
    r('#342d53',x,88,3,26);
    l('#342d53',x-9,94,x+21,82,x+23,86,x-9,96,x,85,x+22,85);
    r('#342d53',x+19,85,1,11);r(ruby,x+22,81);
  }
  b.ramp(146,216,'#2e304a','#52465b',6);
  b.ramp(216,H,'#453e53','#17182d',7);
  r('#ffa565',0,149,W);r('#73374f',0,151,W);r('#ffb172',0,160,W,2);
  r('#6f464e',0,228,W,2);r('#a36055',0,221,W);
  return b;
}
function bridge(){
  const b=board(488,154),{rect:r,line:l,poly:p,text}=b;
  for(let x=-2;x<488;x++){
    const y=int(87-96*Math.pow(Math.abs(x-244)/244,2));
    r(steel,x,y,1,3);r('#fb9064',x,y+3);
    if(x%31===4)r('#534661',x,y,1,144-y);
  }
  for(const x of [0,474]){
    r(ink,x,0,14,147);r(steel,x+2,0,6,143);r('#985262',x+10,0,2,143);
    r('#ffae67',x+13,0,1,143);
    for(let y=0;y<135;y+=22){r(deep,x+2,y,6,3);r(chrome,x+5,y+1);}
  }
  for(let x=0;x<488;x+=61){
    r(deep,x,128,2,14);r(shine,x,129,3);r(ink,x+1,138,6,11);
  }
  r(deep,0,131,488,3);r(ink,0,139,488,11);r('#bb6969',0,139,488);
  r(steel,0,142,488);r('#c36854',0,149,488);
  for(let i=0;i<2;i++){
    const x=45+i*244;
    r(deep,x,15,3,118);r('#cf7870',x+2,16,1,116);
    l(deep,x+1,16,x+7,11,x+33,11,x+35,14,x+5,14);
    r(shine,x+15,14,18,2);
    r(ink,x-2,113,7,23);
  }
  // Overhead direction board. One complete pass remains readable at game speed.
  r(ink,191,2,5,133);r(steel,194,2,1,133);r(ink,190,2,97,4);
  r(ink,204,5,78,31);r(chrome,205,6,76,28);r('#18404b',206,7,74,26);
  r('#235866',208,9,70,20);r('#306b68',208,9,70,3);
  text('INVER',232,16,'#ffefb5',1,3);
  p('#ffefb5',211,19,218,13,218,17,226,17,226,21,218,21,218,25);
  for(let x=208;x<276;x+=32){r(ink,x,4,6,5);r(shine,x+1,7,4);}
  return b;
}

function driver(b){
  const {rect:r,disk:d,poly:p,line:l}=b;
  // A smaller profile for the car, with the same beard, cap and headphones.
  p(ink,105,52,112,38,125,31,132,24,153,29,169,48,169,53);
  p('#273953',110,51,120,41,133,35,152,32,158,37,142,39,135,50);
  p(steel,126,36,136,32,153,33,162,42,149,38,144,41);
  p(ink,115,26,118,19,140,14,144,24,140,31,145,34,135,41,123,38,117,34,117,29,113,28);
  p('#b9513c',118,22,132,19,133,27,127,31,118,33,119,29,115,28);
  r('#ffab58',117,26,4,3);r('#ffca74',117,29,4);r('#ffaf58',118,31,3);
  r(ink,119,23,5,2);r(shine,120,24);l('#ee8049',119,34,123,35,127,35);
  d(ink,139,25,7,6);d('#753643',133,26,3,4);r('#dd6d44',131,24,2);
  p(ink,107,22,119,17,123,10,131,7,143,10,148,17,148,22,132,21,118,23);
  p(red,108,21,120,17,124,11,131,8,142,11,146,17,146,20,130,18);
  p(shade,133,10,141,12,146,17,146,20,135,18);
  l(ruby,109,21,121,17,125,11,132,9);r(shine,113,19,7);
  d(ink,137,36,6);d('#bf7340',136,36,4);d('#473046',136,36,2);r(shine,134,33,3);
  p(ink,138,42,133,49,100,45,94,33,101,30,111,36,121,36,130,38);
  p('#454561',134,42,121,42,107,40,99,33,101,32,110,37,122,37);
  l('#e17254',110,35,119,35,125,37);
  l(ink,89,40,96,29,101,29,107,45);l(ink,90,40,97,30,101,30,106,45);
  r(ink,96,29,8,7);r(ruby,97,29,5);r('#744054',97,31,5,3);
}

function coupe(){
  const b=board(255,89),{poly:p,rect:r,line:l,disk:d}=b;
  // Long bonnet, dropped roofline, three separated glass panels.
  p(ink,1,74,4,56,11,47,61,38,99,8,117,1,164,2,210,32,243,37,248,43,246,59,252,61,250,76,226,79,218,84,21,85);
  p(shade,14,48,64,39,103,11,120,7,163,8,211,34,243,39,245,56,5,65);
  p(red,45,44,64,39,103,9,117,3,165,4,216,37,202,40,156,13,112,14,77,41);
  p(ink,66,42,105,11,118,6,158,7,200,39);
  p('#497985',69,39,106,15,114,14,83,39);
  p('#b7ceaa',71,39,106,15,110,14,78,39);
  p('#334460',90,38,118,12,153,12,153,40);
  p('#63808c',98,35,119,13,132,13,111,35);
  p(ink,142,37,148,22,156,21,160,38);
  p('#33516a',160,15,193,36,161,36);
  p('#426f80',163,18,178,27,170,36,163,36);
  l(shine,67,36,103,8,118,3,161,4);l(ruby,161,4,181,16);
  driver(b);
  p(ink,59,43,244,36,244,40,69,50);l(chrome,89,42,154,39,154,10);
  p(red,5,56,11,47,82,44,241,37,245,55,242,68,199,72,11,71);
  p(lacquer,4,59,241,54,243,68,195,72,76,77,5,69);
  p(shade,5,64,235,61,239,71,8,78);
  p(ink,3,68,65,71,227,67,248,62,250,75,220,78,75,84,2,80);
  p('#8c2339',7,70,77,73,197,69,240,68,240,72,6,78);
  p('#d5343e',63,74,184,70,180,73,71,78);
  p(ruby,11,47,76,43,240,37,224,42,52,49);
  l(lemon,12,46,63,39,77,39,83,43,148,41);l(shine,102,46,238,41);
  l('#fc6350',89,55,230,51);l('#ff7570',86,76,173,73);
  l(ink,84,43,87,70,153,68,159,40);l('#ee7061',90,70,153,69);
  r(ink,139,45,13,4);r(chrome,140,45,11);r(shade,139,48,12);
  p(ink,66,40,70,33,83,33,88,40,93,42,84,44,83,40);
  r(lacquer,70,35,13,5);r(shine,71,35,10);r(red,70,36,13,2);
  r(ink,7,51,24,13);r('#d28c4a',9,52,19,10);r(lemon,10,53,15,6);r(shine,11,59,13);
  r(ink,1,65,33,7);r(steel,2,66,29,2);r(ruby,7,67,8,3);r(steel,3,74,26,3);
  r(ink,223,43,22,14);r('#f83146',225,45,19,9);r('#ffd27c',229,46,15,2);r('#f29050',227,53,14);
  for(let i=0;i<4;i++)r('#8e2438',225+i*5,45,1,9);
  r(ink,225,61,26,7);r('#77718a',226,62,23);
  r(chrome,231,76,20,3);r(ink,244,77,7);
  r(ink,222,29,5,8);r(ink,213,26,34,5);r('#fd6c44',215,25,31);r(ruby,242,26,4,2);
  for(const x of [55,201]){
    d(lacquer,x,71,27,26);d(ruby,x,70,26,24);d(shade,x,72,26,24);d(ink,x,72,24,23);
    r(ink,x-24,72,48,12);r('#59223d',x-26,68,2,10);
  }
  r(shine,22,47,21);r('#ed8145',97,61,35);
  return b;
}

function tire(b,x,y,t){
  const {disk:d,line:l}=b;
  d(ink,x,y,21);d(deep,x,y,18);d(steel,x,y,15);d('#b78b74',x,y-1,14);
  d(ink,x,y,13);d(steel,x,y,10);
  for(let i=0;i<6;i++){
    // Counter-rotating highlights, offset from the contact patch.
    const a=i*Math.PI/3-9.45*t;
    const u=Math.round(12*Math.cos(a)),v=Math.round(12*Math.sin(a));
    l(chrome,x+u,y+v,x-int(v*.4),y+int(u*.4));
    l('#90817c',x+u+1,y+v,x-int(v*.4)+1,y+int(u*.4));
  }
  d(deep,x,y,5);d(chrome,x,y,3);d(ink,x,y,2);b.rect(shine,x-10,y-11,5);
}

// The road races by while the camera is locked to the driver's door.
export function drive(canvas){
  const b=board(W,H,canvas),water=coast(),truss=bridge(),car=coupe(),rnd=random(808);
  const heli=board(77,85);
  const {rect:r,stamp,poly:p,glow:g,line:l,disk:d}=b;
  const streaks=Array.from({length:110},()=>[rnd(W),161+rnd(116),rnd(14)+3]);
  return t=>{
    stamp(water);
    for(let i=0;i<8;i++){
      const x=int(172+mod(t*8+i*14,172)),y=int(50+wave(t,6,i)*7+(i%3)*5),f=int(2*wave(t,.9,i));
      l('#4b3256',x-3,y-f,x,y+1,x+3,y-f);
    }
    heli.clear();
    chopper(heli,25,8,t);
    stamp(heli,271-9*t+8*wave(t,8),39+8*wave(t,7),true);
    const off=int(mod(4+t*64,488));
    stamp(truss,off-488);stamp(truss,off);
    for(const [x,y,k] of streaks)r(y%2?'#694956':'#392f48',mod(x+t*(y-115)*2.6,W+30)-29,y,k);
    for(let i=0;i<4;i++){
      const u=int(mod(207*t+162*i,648))-145;
      p('#ffb372',u,217,u+92,217,u+100,221,u+5,221);
      r('#d67552',mod(u*1.25,570)-150,257,128,6);
    }
    const x=117+int(wave(t,8.2)*10-3*wave(t,3.7)),y=lineY-70+int(.86*wave(t,.64)+.5);
    d('#151428',x+128,lineY+16,127,8);d(ink,x+128,lineY+16,93,6);
    r('#75283b',x+47,lineY+18,163,1);
    b.wash(.19,()=>p('#ffd180',x+23,y+53,x+23,y+59,3,y+90,1,y+62));
    stamp(car,x,y);
    tire(b,x+55,lineY,t);tire(b,x+201,lineY,t);
    g(x+14,y+56,25,'#ffe494',.48,16);g(x+240,y+48,21,'#ff2f3f',.44,10);
    r('#fff6c3',x+1,y+55,22);r('#fff6c3',x-13,y+55,10);
    // Motion in the glass, brake lights and passing support shadows.
    const ref=int(86+mod(t*90,95));
    if(ref<105)l('#fee3a088',x+ref,y+39,x+ref+25,y+15);
    if(ref>157&&ref<177)l('#79bec588',x+ref-1,y+35,x+ref+4,y+27);
    const a=mod(t*160+272,648)-142;
    b.wash(.22,()=>p('#181433',a,0,a+33,0,a+172,H,a+128,H));
    g(213,90,41,'#ff9646',.18);
    // Near guard rail catches the sunset as it runs past.
    r(ink,0,267,W,21);r(steel,0,269,W,5);r('#fa8758',0,268,W);r('#a64144',0,273,W);
    for(let i=0;i<5;i++){
      const u=mod(380*t+105*i,525)-70;
      r(ink,u,256,11,32);r('#5e4560',u+3,258,6,13);r('#f58249',u+4,258,4,6);
    }
  };
}
