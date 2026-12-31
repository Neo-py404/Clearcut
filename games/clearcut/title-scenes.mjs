import {board,W,H,int,mod,random,wave,tint} from './title-pixels.mjs';
import {lookout} from './title-actors.mjs';

// A single evening at the west quays. All layers are built once per light
// change. Only small sprite passes and the water are updated during play.
const palettes=[
  ['#201938','#583557','#bf5066','#ff8955','#ffd480','#634058','#343052','#242341','#121329','#825166','#252345','#ffe1a1','#ffd68f'],
  ['#08152b','#1d2850','#424274','#935782','#e39187','#37355c','#282b50','#151f3c','#0a142a','#3d426a','#1c2140','#9ad6dc','#ffc672'],
  ['#071121','#11233e','#1a3961','#395877','#6d8091','#344964','#243658','#172942','#0b172f','#24506a','#0e2237','#76cfd0','#ffbb7d']
];
function skyline(b,scene){
  const [night,top,mid,coral,apricot,distant,hill,shade,ink,water,bottom,neon,amber]=palettes[scene];
  const {ramp,rect:r,poly:p,line:l,disk:d,glow:g}=b;
  const rnd=random(312);
  ramp(0,47,night,top,6);ramp(47,92,top,mid,8);ramp(92,121,mid,coral,7);ramp(121,156,coral,apricot,7);
  for(let i=0;i<130;i++){
    const x=rnd(384),y=rnd(86);
    r(i%8===0?neon:tint(top,neon,.38),x,y);
    if(i%36===0){r(neon,x-1,y,3);r(neon,x,y-1,1,3);}
  }
  const sx=203,sy=[120,83,65][scene],radius=scene?16:23;
  const sun=['#ffe895','#ffe9bc','#b5ebf2'][scene];
  g(sx,sy,61,sun,.23);d(sun,sx,sy,radius);g(sx,sy,radius+8,sun,.26);
  if(scene===0){
    r('#ffab5d',179,125,49);r('#ffab5d',181,130,44,2);r('#ff9a5a',185,135,36);
  }else{
    d('#00000012',208,sy+1,5,3);d('#00000012',197,sy-6,2,2);
  }
  // Cloud banks are drawn from discrete clusters, varied shadow lips and wisps.
  for(const [cx,y,size] of [[86,78,74],[251,44,82],[350,66,94],[112,105,67],[277,88,56],[346,119,111],[156,121,25],[231,112,28],[256,125,33]]){
    const dark=tint(top,mid,Math.max(0,(y-48)/74)),light=tint(dark,apricot,.49);
    for(let i=0;i<22;i++){
      const x=cx+rnd(size*2)-size,high=int((1-Math.abs(x-cx)/size)*size*.21);
      const w=5+rnd(17),h=1+rnd(Math.max(2,high));
      const base=y+rnd(4);
      d(light,x,base-h,w,h);
      d(dark,x,base-h-1,w,h);
      r(dark,x-w,base-h,w*2,h-1);
    }
    for(let i=0;i<13;i++)r(light,cx-size+rnd(2*size),y+3+rnd(6),1+rnd(13));
  }
  // Alpine ridgeline across the strait.
  function ridge(points,base,light){
    for(let j=2;j<points.length;j+=2){
      const x0=points[j-2],y0=points[j-1],x1=points[j],y1=points[j+1];
      for(let x=x0;x<x1;x++){
        const y=Math.round(y0+(x-x0)*(y1-y0)/(x1-x0))+rnd(3);
        r(base,x,y,1,165-y);
        if(y1>y0)r(light,x,y,1,1+rnd(4));
      }
    }
  }
  ridge([0,63,89,114,116,106,167,136,179,133,196,144,232,134,243,121,248,123,280,93,291,98,328,65,384,109],distant,tint(distant,apricot,.3));
  ridge([0,81,98,132,123,121,170,146,200,151,239,144,269,125,318,116,345,102,384,100],hill,distant);
  const lamps=[];
  function towers(base,depth,lo,hi,front,edge){
    for(let x=lo;x<hi;){
      const width=4+rnd(depth+6);
      const y=base-5-rnd(8+depth*5);
      r(front,x,y,width,base-y);r(edge,x,y,width);
      r(edge,x,y,Math.max(1,int(width*.25)),base-y);
      if(rnd(3)===1)r(front,x+2,y-3,int(width/2),3);
      if(rnd(4)===0)r(front,x+2,y-8,1,10);
      for(let u=x+2;u<x+width-1;u+=3)for(let v=y+3;v<base;v+=4){
        if(rnd(5)>2)continue;
        const col=[edge,edge,neon,amber,coral][rnd(5)];
        r(col,u,v,1+rnd(2),1);
        if(rnd(11)===0)lamps.push([u,v,col]);
      }
      x+=width+rnd(2);
    }
  }
  towers(158,3,0,176,shade,hill);towers(157,3,217,384,shade,hill);
  towers(160,6,6,132,ink,shade);towers(160,6,262,384,ink,shade);
  // Stepped financial district, illuminated crown and aerial.
  for(const [x,y,w] of [[332,33,17],[351,62,19],[239,102,11],[126,90,13],[141,114,10],[368,89,20]]){
    r(shade,x,y,w,159-y);r(ink,x+3,y+1,w-3,159-y);r(ink,x+3,y-6,w-6,6);
    const m=x+int(w/2);
    r(ink,m,y-21,1,21);r(amber,m,y-21);
    r(neon,x+3,y-5,w-6,1);r(neon,x,y,w);
    for(let v=y+4;v<157;v+=4)for(let u=x+1;u<x+w;u+=3)r(rnd(5)===0?neon:(rnd(3)?hill:coral),u,v,2,1);
  }
  r(ink,0,159,W,6);
  for(let i=0;i<145;i++){
    const x=rnd(W);r(rnd(2)?amber:neon,x,159+rnd(3),1+rnd(2));
  }
  // Water, breakwaters and long shutter reflections.
  ramp(164,H,water,bottom,10);
  for(let i=0;i<1200;i++){
    const y=164+rnd(104);
    r([water,bottom,shade,tint(water,neon,.21)][rnd(4)],rnd(W),y,1+rnd(11));
  }
  for(let x=68;x<354;x+=3+rnd(11)){
    const col=rnd(3)?coral:neon;
    for(let i=0;i<17;i++)r(tint(col,water,rnd(8)/10),x+rnd(11)-5,164+rnd(34),1+rnd(5));
  }
  for(let i=0;i<210;i++){
    const y=rnd(69),w=int(6+y/3);
    r(tint(sun,water,(y+rnd(46))/113),sx+rnd(w*2)-w,164+y,2+rnd(11));
  }
  // Drawbridge, cable hangers and a two-track elevated line.
  for(const x of [154,243]){
    r(ink,x,123,4,68);r(ink,x+7,123,4,68);
    r(hill,x+3,125,1,64);r(hill,x+9,125,1,65);
    for(const y of [126,132,148,169])r(ink,x,y,10,2);
    r(amber,x+1,122);r(amber,x+8,122);r(ink,x-3,190,17,3);
    for(let a=-44;a<45;a++){
      const y=126+int(22*(1-((44-Math.abs(a))/44)**2));
      r(shade,x+2+a,y,2);if(a%6===0)r(shade,x+2+a,y,1,153-y);
    }
  }
  r(ink,0,153,265,4);r(hill,0,157,245);
  for(let x=14;x<259;x+=9){r(ink,x,150,1,4);r(amber,x,150,2);}
  // Near industrial silhouettes.
  for(const x of [84,108,357]){
    const y=x===357?119:153;
    r(ink,x,y-12,3,53);r(ink,x-4,y-9,12,6);
    l(ink,x-13,y,x+27,y-26,x+24,y-20,x-10,y+1);
    l(ink,x-11,y-1,x,y-15,x+24,y-23,x+25,y-2);
    r(ink,x+24,y-2,3,2);r(coral,x+27,y-26);
  }
  p(ink,0,176,84,195,128,210,165,261,182,288,0,288);
  for(let x=0;x<116;x+=12){
    r(shade,x,189+rnd(38),14,70);r(ink,x+2,196,9,38);
    for(let j=0;j<4;j++)r(amber,x+3,204+rnd(24),2);
  }
  return lamps;
}
function rail(){
  const b=board(),{rect:r,poly:p,line:l}=b;
  const dark='#0a0c20';
  p(dark,0,258,384,209,384,219,0,269);
  l('#ad4750',0,257,384,208);l('#f39b5c',143,239,245,226);
  l('#39304a',0,262,384,213);
  for(let i=0;i<8;i++){
    const x=120+i*43,y=int(257-x*.128);
    r(dark,x,y,5,81);r('#282139',x,y+9,1,45);r(dark,x-2,y,9,4);
  }
  // Rooftop trolley lines frame the view.
  r(dark,374,0,6,288);
  for(const offset of [0,3,11]){
    for(let x=0;x<W;x++){
      const y=22+offset-int((x-208)*(x-208)/865)+int((x-205)/18);
      r(dark,x,y);
      if(x%77===0)r(dark,x-1,y-1,3,3);
    }
  }
  for(const x of [221,226,229,233,308,311])r(dark,x,19+int((x-205)/18),1,9);
  return b;
}
export function tram(){
  const b=board(90,8),r=b.rect;
  for(let j=0;j<5;j++){
    const x=j*18;
    r('#17152b',x,1,17,6);r('#a33c46',x,4,17,2);r('#ffbc75',x,1,17);
    for(let i=0;i<5;i++)r('#ffdf99',x+1+i*3,2,2,2);
    r('#0c1126',x+2,7,12);r('#221b31',x+3,0,7);
  }
  r('#ff554f',0,5,2);r('#ffe3a7',87,5,2);
  return b;
}
export function chopper(b,x,y,t){
  const {rect:r,poly:p,line:l}=b,ink='#101329';
  b.wash(.12,()=>p('#fff2b1',x+4,y+6,x+7,y+6,x+46,y+67,x+26,y+67));
  p(ink,x-6,y-1,x+3,y-2,x+9,y+2,x+7,y+5,x-4,y+5,x-9,y+1,x-19,y,x-22,y-5,x-20,y-6,x-17,y-2);
  r('#528490',x+2,y,3,2);r('#f6ab70',x+5,y+2,2);
  l(ink,x-5,y+4,x-4,y+7,x+7,y+7,x+8,y+6);r(ink,x+4,y+4,1,3);
  r(ink,x-1,y-5,2,4);
  const wide=4+int(10*Math.abs(wave(t,.26)));
  r(ink,x-wide,y-5,wide*2,1);
  if(wave(t,1.23)>.47)r('#ff503a',x-20,y-6,2,1);
  r('#ffeaac',x+5,y+5,2);
}
export function harbor(canvas,scene){
  const out=board(W,H,canvas),base=board(),lamps=skyline(base,scene);
  const foreground=rail(),train=tram(),{body,head}=lookout();
  const {rect:r,line:l,stamp,glow:g}=out;
  const palette=palettes[scene],rand=random(31);
  const dots=Array.from({length:130},()=>[rand(W),rand(90),rand(6)+1]);
  return t=>{
    stamp(base);
    for(const [x,y,col] of lamps)if(wave(t,6,x+y)>.65)r(col,x,y,2);
    for(const [x,y,v] of dots){
      const white=wave(t,1+x%4,x)>.34;
      const dx=int(3*wave(t,4+v,x));
      r(white?palette[5]:palette[10],x+dx,165+y,v);
      if(y<54)r(white?palette[11]:palette[3],200+dx+int((x%35-17)*y/48),165+y,v);
    }
    const trainX=mod(t*11+126,410)-90;
    if(trainX<262){
      out.slice(train,0,0,Math.min(90,262-int(trainX)),8,trainX,145);
      for(const x of [154,161,243,250])r(palette[8],x,145,4,9);
    }
    const boat=int(221-mod(t*4,183)),by=201+int(wave(t,2.7));
    r('#14142c',boat,by,22,2);r('#14142c',boat+2,by+2,17,1);
    r('#34304a',boat+6,by-4,12,4);r('#ffc472',boat+8,by-3,7,1);r('#23192d',boat+12,by-8,1,6);
    for(let i=0;i<6;i++)r('#cd8f87',boat+21+mod(i*4+t*8,21),by+1+i%3,3);
    const hx=int(190+mod(t*10,498))-18;
    chopper(out,mod(hx+105,498)-105,59+int(4*wave(t,6)),t);
    stamp(foreground);
    const breath=int(.88+.8*wave(t,4.6));
    stamp(body,209,116+breath);
    stamp(head,256+int(.5+.59*wave(t,11)),67+breath);
    if(scene===2){
      for(const [x,y,v] of dots){
        const a=mod(x-t*(26+v*5),W),b=mod(y*4+t*(125+23*v),H);
        l(v>3?'#a1c7d559':'#869ed136',a,b,a-1,b+v);
      }
    }else if(scene===0)g(205,126,27,'#ffc34d',.11);
    for(let i=0;i<4;i++){
      const x=int(mod(t*7+233+i*10,W+50)-25),y=40+int(3*wave(t,4,i))+i*4;
      const d=int(2.5*wave(t,.84,i));
      l('#232039',x-3,y-d,x,y+1,x+3,y-d);
    }
  };
}
