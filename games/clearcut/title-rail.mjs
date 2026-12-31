import {lookout} from './title-actors.mjs';
import {board,W,H,int,mod,random,wave} from './title-pixels.mjs';

const ink='#090e24',blue='#1a2441',rock='#293866',slate='#49669a',ice='#73b4ce';
const cream='#ffedb0',honey='#ffa95b',rim='#cfffeb',orange='#ef493b',berry='#992b4d';
const steel='#516582',wine='#7d3544';

function valley(){
  const b=board(),rnd=random(731);
  const {rect:r,poly:p,line:l,disk:d,glow:g}=b;
  b.ramp(0,68,'#0a1335','#304587',9);b.ramp(68,145,'#304587','#7dcdd0',9);
  for(let i=0;i<176;i++){
    const x=rnd(W),y=rnd(102);
    r(i%5===0?rim:slate,x,y);
    if(i%31===4){r(ice,x-1,y,3);r(ice,x,y-1,1,3);r(rim,x,y);}
  }
  g(197,69,57,'#6cedfc',.32);
  d('#afe7dc',197,69,25);d(rim,197,68,24);
  for(let k=0;k<35;k++){
    const a=rnd(6),x=rnd(40)-20,y=rnd(41)-21;
    if(x*x+y*y<320)d('#b9e9dd',197+x,69+y,int(a*.68),int(a*.6));
  }
  for(const [x,y] of [[115,60],[140,85],[296,67],[231,29],[161,79],[324,57],[50,38]]){
    for(let i=0;i<9;i++)r(i%3?slate:ice,x+rnd(43),y+rnd(4),6+rnd(18));
  }
  // Separate the far snow ridges from the lower, wooded banks.
  p('#416791',0,113,48,67,84,89,113,43,132,76,148,71,196,116,235,94,252,104,279,85,298,89,327,49,342,69,353,65,384,102,384,152,0,152);
  p(ice,48,67,63,79,50,74,44,83,45,75,25,88);
  p(ice,78,93,113,43,132,76,114,59,121,82,109,69,94,92,102,67);
  p(rim,101,60,113,43,118,53,113,51,110,60,109,56);
  p(ice,126,81,148,71,169,91,147,80,144,84,139,81);
  p(ice,293,99,327,49,343,71,328,61,332,87,321,74,310,96,315,70);
  p(rim,311,72,327,49,333,57,328,54,322,68,322,58);
  p(ice,337,77,353,65,368,82,354,73,352,79,347,73);
  p('#304a79',0,80,64,99,99,76,132,105,155,86,186,113,209,105,229,114,250,110,294,68,313,105,384,80,384,162,0,165);
  p(slate,251,109,294,68,306,92,293,81,282,84,274,99,278,89);
  b.ramp(139,202,'#50799b',rock,5);
  for(let i=0;i<320;i++){
    const x=rnd(W);
    r(Math.abs(x-196)<17?ice:rock,x,138+rnd(40),2+rnd(11));
  }
  for(let x=0;x<W;x+=5){
    const y=int(132-24*Math.abs(Math.sin(x/69+2))-rnd(6));
    if(x<164||x>228){
      r(rock,x,y,5,143-y);
      if(rnd(4)===2){r(blue,x,y-2,6,10);r(ice,x,y-2,5);r(honey,x+1,y+2,2,2);}
    }
  }
  for(const x of [139,259,327]){
    l(rock,x-5,133,x,86,x+6,132,x-3,110,x+3,110,x-5,134);
    r(rock,x-8,101,17,2);r(rock,x-5,95,11);r(orange,x,85);
  }
  return b;
}

function shore(){
  const b=board(506,102),{rect:r,poly:p,line:l}=b,rnd=random(201);
  for(let x=0;x<506;x+=3){
    const step=int(24+19*Math.cos(x*Math.PI*2/253));
    r(blue,x,step+22,3,89);
    if(rnd(10)<4){
      const high=step+rnd(12);
      r(ink,x,high,1,40);
      for(let k=0;k<4;k++)p(ink,x,high+4*k,x-2-k,high+9+k*5,x+k+3,high+9+k*5);
    }else if(x>150&&x<220){
      const y=step+13;
      r(ink,x,y,12,18);p(ink,x-3,y,x+5,y-7,x+15,y);
      r(slate,x-1,y,14);r(honey,x+1,y+2,2,3);r(cream,x+5,y+2,2,3);
    }
  }
  // Viaduct piers and an arch are cut out of the silhouette.
  r(ink,0,77,506,8);r(slate,0,77,506);r(rock,0,80,506);
  for(let x=0;x<506;x+=46){
    r(ink,x,80,6,22);r(rock,x,82,2,19);
    l(ink,x+6,96,x+14,86,x+32,86,x+46,95);
    r(honey,x+6,75,2,2);
  }
  return b;
}

function carriages(){
  const b=board(310,126),{rect:r,poly:p,line:l}=b;
  r(ink,0,0,310,126);r(slate,3,1,303,14);r(ice,4,1,302,2);
  r(blue,4,6,302,3);r(rock,16,10,270,4);r('#7b2c49',3,17,303,107);
  r('#d74c48',4,19,301,26);r('#b23947',5,34,300,44);
  r(honey,5,20,298);r('#ff7950',7,24,290,2);
  r(blue,5,37,300,53);r(ink,8,40,292,45);
  for(let x=12;x<290;x+=43){
    r('#d36343',x,43,36,35);r('#ffaa57',x+1,44,34,27);
    r(cream,x+1,44,34,4);r(ink,x+1,50,35);
    p('#ffca69',x+2,51,x+16,51,x+3,67);
    r(wine,x+25,60,8,20);r(wine,x+18,73,13,6);
    l(steel,x+2,80,x+36,80,x+36,45);
    r(ink,x+11,44,2,34);
  }
  r('#9f3748',6,90,295,16);r(cream,6,92,295,2);r('#fa6950',6,97,295,4);
  r(blue,5,107,300,14);
  for(let x=9;x<297;x+=26){r(steel,x,5,2);r(ink,x,12,3,2);r(ink,x+3,110,12,7);}
  return b;
}

const blend=n=>{const k=Math.min(1,Math.max(0,n));return k*k*(3-2*k);};
const mix=(a,b,k)=>a*(1-k)+b*k;
const floor=175;
const cycle=.76,stride=116;
function runner(b,t,low){
  const {rect:r,poly:p,line:l,disk:d}=b;
  const phase=mod(t/cycle,1),bounce=Math.cos(4*Math.PI*(phase-.15));
  const x=267,y=int(mix(137+3*bounce,151,low));
  const shoulder=[x-10-18*low,y-27+14*low];
  const convert=(x,y)=>[Math.round(x),Math.round(y)];
  // Pin the boot to the roof during stance. Solve two rigid segments for
  // each knee so the contact point travels at exactly the carriage speed.
  function joint(a,z,len,side){
    const dx=z[0]-a[0],dy=z[1]-a[1],dist=Math.hypot(dx,dy);
    const h=side*Math.sqrt(Math.max(0,len*len-dist*dist/4))/Math.max(1,dist);
    return [(a[0]+z[0])*.5-dy*h,(a[1]+z[1])*.5+dx*h];
  }
  function bone(a,z,w,u,color,edge){
    const dx=z[0]-a[0],dy=z[1]-a[1],k=1/Math.max(1,Math.hypot(dx,dy));
    const corner=(start,size)=>convert(start[0]+dy*k*size,start[1]-dx*k*size);
    const edgeA=corner(a,-w),edgeZ=corner(z,-u);
    p(color,...edgeA,...edgeZ,...corner(z,u),...corner(a,w));
    d(color,...convert(...a),w);d(color,...convert(...z),u);
    l(edge,...edgeA,...edgeZ);
  }
  function leg(f,front){
    const k=mod(phase+f,1);
    let u=(k-.16)*stride,v=0;
    if(k>.32){
      const s=(k-.32)/.68;
      u=stride*.16*Math.cos(s*Math.PI)+12*Math.sin(s*2*Math.PI);
      v=Math.sin(s*Math.PI)*(19+7*Math.cos(s*Math.PI));
    }
    const a=[x,y],foot=[x+mix(u,front?-17:27,low),floor-6-mix(v,front?0:2,low)];
    const knee=joint(a,foot,21,1);
    const fill=front?'#3a3c5b':'#212e4e';
    bone(a,knee,8,6,ink,front?ice:slate);
    bone(knee,foot,6,4,ink,front?ice:slate);
    bone(a,knee,6,4,fill,front?'#b9574e':steel);
    bone(knee,foot,4,3,fill,front?steel:slate);
    const [u0,v0]=convert(...foot);
    p(ink,u0+4,v0-3,u0+5,v0+6,u0-12,v0+6,u0-12,v0+2,u0-5,v0);
    r(front?berry:blue,u0-4,v0-1,7,4);r(front?cream:ice,u0-11,v0+4,15,2);
  }
  function arm(back){
    const q=(back?-1:1)*Math.cos((phase-.04)*Math.PI*2);
    const a=mix(.18+.99*q,back?1.49:.16,low);
    const f=mix(.14+.94*q,back?2.84:.41,low);
    const elbow=[shoulder[0]+18*Math.sin(a),shoulder[1]+18*Math.cos(a)];
    const hand=[elbow[0]-16*Math.cos(f),elbow[1]+16*Math.sin(f)];
    const col=back?'#25223e':'#494469';
    bone(shoulder,elbow,7,5,ink,slate);
    bone(elbow,hand,5,4,ink,ice);
    bone(shoulder,elbow,6,5,col,back?steel:slate);
    bone(elbow,hand,4,3,col,back?slate:ice);
    d(col,...convert(...elbow),4);
    d(ink,...convert(...hand),4);
    r(berry,hand[0]-2,hand[1]-4,5,3);
  }
  d(ink,x,176,28,2);
  arm(true);leg(.5,false);leg(0,true);
  bone(shoulder,[x,y],11,9,ink,berry);
  bone(shoulder,[x,y],10,7,'#1b2940',slate);
  r(ink,x-9,y-4,18,5);r('#db874d',x-8,y-3,4,3);
  const [u,v]=convert(...shoulder);
  // Pack and scarf trail the running direction.
  bone([u+8,v-4],[x+7,y-14],7,7,ink,ice);
  bone([u+9,v-4],[x+7,y-14],5,5,'#195264','#448790');
  l('#5ec8bc',u+12,v-6,x+11,y-14);
  r(honey,u+11,v-5,3,3);r('#91af94',u+9,v-3,2,4);
  arm(false);
  const a=u-8,j=v-14+int(6*low);
  p(berry,u,v-5,u+17,v-10,u+31,v-6+int(3*wave(t,.48)),u+22,v-4,u+13,v-5,u+2,v);
  d(ink,a,j,12,11);
  p('#c95444',a-8,j-3,a-2,j-5,a+2,j+2,a-3,j+6,a-10,j+4,a-13,j+2);
  r(honey,a-12,j+1,4,3);r(ink,a-10,j-2,6,2);r(cream,a-9,j);
  r(ink,a-9,j+5,9,4);r('#e07749',a-10,j+4,3);
  d(ink,a+1,j+8,5);d('#b4784b',a+1,j+8,4);d(blue,a,j+8,2);
  p(berry,a-17,j-3,a-10,j-7,a-6,j-12,a+3,j-13,a+9,j-9,a+11,j-3,a-6,j-5);
  p(orange,a-17,j-3,a-9,j-7,a-7,j-11,a+2,j-12,a-2,j-6);
  l(cream,a-17,j-3,a-10,j-7,a-6,j-12,a+1,j-13);
}

function signal(){
  const b=board(58,109),{rect:r,line:l,poly:p,disk:d}=b;
  for(let j=0;j<2;j++){
    l(ink,24,j*19,34,j*19+19,24,j*19+19);
    r(blue,25,j*19,8,2);
  }
  r(ink,21,0,4,40);r(ink,34,0,4,40);r(slate,37,0,1,40);
  r(ink,4,35,49,64);r(rock,6,38,44,58);r(blue,8,39,42,54);
  r(ink,10,42,38,47);r('#4a293f',14,47,29,37);
  d(ink,29,65,13);d(berry,29,65,10);d(orange,29,65,8);d('#ffaf66',29,65,5);
  r(ink,0,96,58,13);
  for(let i=0;i<5;i++)p(orange,2+i*11,106,8+i*11,98,13+i*11,98,7+i*11,106);
  return b;
}

function windowSeat(){
  const b=board(),{rect:r,poly:p,line:l}=b;
  // The day shift rides inside. Vertical dividers delineate an actual window.
  r(ink,0,0,384,19);r(blue,0,6,384,8);r(steel,0,18,384);
  r(ink,60,12,12,149);r(blue,64,13,4,148);
  r(ink,359,0,25,H);r(blue,360,0,6,160);
  r(ink,0,161,W,H-161);r(steel,0,162,W,3);r(rock,0,165,W,7);
  r('#703047',0,173,W,69);r(berry,0,177,W,2);r('#b05848',0,222,W,3);
  p(ink,321,288,327,131,342,114,384,114,384,288);
  p(wine,334,288,339,134,346,121,384,121,384,288);
  l(honey,332,157,335,131,344,119,383,119);
  p('#d6fff519',222,19,247,19,148,160,119,160);p('#b2ffff27',257,19,263,19,162,160,156,160);
  l(slate,9,115,359,115);
  b.text('KUPFERTAL',252,5,cream,1,3);
  return b;
}

export function rail(canvas,night=true){
  const b=board(W,H,canvas),base=valley(),trees=shore(),{stamp,rect:r,glow:g,line:l}=b;
  const train=night?carriages():null,bar=night?signal():null;
  const window=night?null:windowSeat(),passenger=night?null:lookout();
  return t=>{
    stamp(base);
    const u=int(mod(t*43,506));
    stamp(trees,u-506,84);stamp(trees,u,84);
    for(let i=0;i<5;i++){
      const x=mod(200+t*26+36*i,405)-10,y=25+int(4*wave(t,6,i)),h=int(2*wave(t,.81,i));
      l(ice,x-2,y-h,x,y+1,x+2,y-h);
    }
    if(!night){
      const j=int(1+.81*wave(t,4));
      stamp(window);
      stamp(passenger.body,204,115+j);
      stamp(passenger.head,251,66+j);
      r(ink,0,233,276,11);r(slate,0,233,276,2);r(blue,0,239,276,3);
      // A gloved hand and a punched island railway ticket on the table.
      b.poly(ink,177,219,204,214,227,220,230,233,170,233);
      b.poly('#635068',177,221,191,217,206,217,213,221,206,231,174,231);
      r(cream,154,224,40,8);r(orange,155,224,6,8);
      for(let i=0;i<3;i++)r(ink,166+3*i,225,1,5);
      for(let i=0;i<3;i++){r(blue,185+i*7,221,6,10);r(ice,185+i*7,221,4);}
      r(ink,177,226,2,2);
      return;
    }
    const x=int(mod(77+t*stride/cycle,310));
    for(const offset of [x-310,x,x+310])if(offset<W)stamp(train,offset,floor);
    for(let i=0;i<6;i++)r(i%2?ice:slate,mod(265*t+77*i,434)-50,116+7*i,6+3*i);
    const sx=int(mod(226*t+80,920)-387);
    const low=blend((sx-100)/65)*blend((325-sx)/50);
    runner(b,t,low);
    if(sx>-58&&sx<W){
      stamp(bar,sx,0);
      g(sx+29,65,32,'#ff3540',.4+.18*wave(t,.65));
      r(honey,sx+26,63,7,3);
    }
  };
}
