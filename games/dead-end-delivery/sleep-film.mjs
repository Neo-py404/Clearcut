// A silent insert for the optional night in 101. The simulation has already
// advanced the clock. This painted clock is never written back to a save.
import {board,random,tint,wave} from './title-pixels.mjs';

const ink='#0b0e20',slate='#1a213d',blue='#32395e',cream='#fff2c1',gold='#ffbc67';
const width=360,height=160;
const fade=(t,a,b)=>Math.max(0,Math.min(1,(t-a)/(b-a)));
export const sleepDuration=5.6;

function windowView(b,t,light){
  const {rect:r,line:l,disk:d,glow:g}=b,rand=random(101);
  const sky=tint('#121740','#fba487',light);
  b.ramp(0,81,sky,tint('#594163','#ffe799',light),13);
  b.wash(1-light,()=>{
    for(let j=0;j<39;j++)r(j%3?cream:'#fda6a5',rand(width),rand(46));
    d(cream,104-13*t,16+11*t,9);d(sky,100-13*t,13+11*t,8);
    g(104-13*t,16+11*t,24,'#b7e5ff',.26);
  });
  const sunY=79-57*light;
  d(cream,251,sunY,13);g(251,sunY,57,cream,.61*light);
  for(let i=0;i<15;i++){
    const x=(rand(width)+t*(3+i%5))%width,y=rand(56);
    r(tint('#34305a','#ffcf9a',light),x,y,10+rand(37),1+i%2);
  }
  // The harbour cranes are visible through the upper pane.
  for(const [x,y] of [[195,21],[151,34],[300,29]]){
    r(blue,x,y,3,49);r(blue,x-11,y+7,47,2);
    l(blue,x-10,y+7,x+1,y,x+33,y+7,x+33,y+19);
    r(blue,x-8,y+9,6,5);r(blue,x+32,y+18,3,3);
    if(wave(t,1.35,x)>.3)r('#ff6368',x+1,y-1);
  }
  for(let i=0;i<2;i++){
    const body=i?slate:tint('#31305a','#a76b73',light);
    for(let x=0;x<width;x+=13+rand(12)){
      const y=29+rand(28)+i*22;
      r(body,x,y,21,89-y);r(body,x+2,y-4,7,5);
      for(let n=x+3;n<x+17;n+=5)for(let v=y+4;v<86;v+=6){
        const glow=rand(12);
        r(glow>5+light*5?glow%2?gold:cream:i?blue:'#513d5b',n,v,3,2);
      }
    }
  }
  r(ink,0,78,width,4);
  for(let x=0;x<width;x+=37)r(ink,x,82,7,14);
  const train=-138+107*t;
  for(let i=0;i<3;i++){
    const x=train+42*i;
    r(ink,x,69,41,9);r('#c25050',x,70,40,6);
    for(let j=2;j<38;j+=6)r(cream,x+j,71,4,3);
    if(i===2)r(cream,x+39,74,2,2);
  }
  for(let x=39;x<355;x+=93){
    r(ink,x,0,7,94);r(tint(blue,gold,light),x,0,1,94);
  }
  r(ink,0,91,width,16);r(tint(blue,gold,light),0,90,width,2);
  for(const x of [0,331]){
    for(let j=0;j<6;j++){
      const w=j*6+x+Math.round(2*wave(t,3.4,j*.12));
      r(j%2?slate:'#4a233e',w,0,7,93);
      r(tint('#6e294b','#d2544d',light),w,0,1,93);
    }
  }
}

function sleeper(b,t,light){
  const {rect:r,poly:p,disk:d,line:l}=b;
  const wake=fade(t,4.23,4.7),breath=Math.round(1.3*wave(t,2.34));
  // Pillow, creases, and the dark wooden headboard.
  r(ink,0,74,14,86);r('#4b2d3d',0,74,12,3);
  r(slate,0,125,220,35);d(blue,78,114,75,22);
  d(tint('#59668b','#f5cb9d',light),76,110,69,18);
  l(blue,12,115,27,110,35,111);l(blue,25,123,41,119,54,120);
  const x=54+Math.round(3*wake),y=78-Math.round(5*wake)+breath;
  const skin=tint('#a86960','#e59a66',light),shine=tint('#d6906f','#ffcd87',light);
  r(slate,x+8,y+31,51,15);r('#724335',x+13,y+30,21,12);
  r(ink,x-8,y+4,51,32);r(ink,x-3,y-4,40,37);r(ink,x+3,y-8,26,9);
  r('#432337',x-5,y+3,46,7);r('#432337',x,y-2,31,7);
  r(skin,x,y+9,40,28);r(skin,x+4,y+36,33,4);
  r(shine,x+12,y+10,28,23);r(shine,x+15,y+31,21,6);
  r(skin,x-5,y+20,7,10);r('#8f4e4c',x-3,y+22,3,5);
  r(ink,x-2,y+8,8,16);r(ink,x+5,y+7,11,7);r(ink,x+15,y+6,7,4);
  r(ink,x+10,y+16,10,2);r(ink,x+28,y+15,9,2);
  const eyes=wake>.43&&!(t>4.87&&t<5.02);
  for(const xx of [x+12,x+29]){
    if(eyes){
      r(cream,xx,y+20,7,6);r(ink,xx+3,y+20,4,6);r(cream,xx+4,y+20);
    }else r(ink,xx,y+23,7,2);
  }
  r(skin,x+22,y+24,5,5);r('#884246',x+20,y+32,8,2);
  r('#763a40',x+21,y+34,6,wake?0:1);
  const h=102+breath;
  p('#14223e',0,123,80,122,118,h+3,176,h-6,223,h+16,226,160,0,160);
  p('#20526a',0,128,80,126,117,h+8,173,h-2,213,h+16,218,147,0,151);
  p('#377587',84,124,120,h+6,166,h-3,185,h+3,136,h+9,110,126);
  p('#193452',80,146,139,120,123,137,160,129,139,145);
  l('#54969b',8,128,80,125,117,h+6,172,h-4,203,h+10);
  const hand=58+Math.round(17*wake),edge=125-Math.round(3*wake)+breath;
  d(skin,hand,edge,12,5);r(shine,hand-6,edge-5,13,4);
  for(let i=0;i<3;i++)r('#914b42',hand-6+i*5,edge,1,4);
  b.wash(.24*light,()=>p(cream,188,89,235,89,127,160,79,160));
}

function nightstand(b,t,light){
  const {rect:r,disk:d,line:l,text,glow:g}=b;
  const bell=t>=4,shake=bell&&t<4.8?Math.round(wave(t,.22)):0;
  r(ink,190,129,170,33);r('#77424d',194,131,166,14);
  r(tint('#a9625d',gold,light),194,131,166,2);
  r('#422338',194,145,166,3);r('#422338',213,152,98,11);
  // The same red cap and gold headphones as the title hero.
  d(ink,230,130,35,4);
  r('#982542',212,110,41,17);r('#bf3043',216,105,34,18);
  r('#e64a4c',223,102,22,20);r('#fb7551',226,102,17,3);
  r(ink,209,125,44,5);r('#d83846',197,122,49,4);
  r('#ff7850',198,122,39,1);r(cream,225,112,10,6);r('#c12840',227,114,6,2);
  d(ink,338,120,20,19);d('#995c3d',338,120,18,17);d(slate,338,120,16,15);
  r(ink,316,119,43,13);r(gold,317,118,10,13);r('#df7739',344,118,12,13);
  r(ink,260+shake,103,52,27);r(blue,262+shake,104,48,22);
  r(ink,264+shake,107,44,16);
  const color=bell?cream:'#90ffd0';
  if(bell)g(286,114,41,gold,.34,30);
  const minutes=Math.min(449,120+Math.floor(330*fade(t,.42,3.64)));
  const digits=n=>String(n).padStart(2,'0');
  text(bell?'07 30':digits(Math.floor(minutes/60))+' '+digits(minutes%60),272+shake,111,color);
  if(bell||t%1<.58)for(const y of [112,116])r(color,286+shake,y,2,2);
  if(shake)for(const x of [268,303])l(cream,x,100,x+shake*3,95);
}

export function paintSleep(b,t){
  const f=fade(t,.8,3.92),light=f*f*(3-2*f);
  windowView(b,t,light);
  sleeper(b,t,light);
  nightstand(b,t,light);
  b.wash(.22*(1-light),()=>b.rect('#101c4c',0,0,width,height));
}

export function sleepFilm(panel,finish){
  const b=board(width,height);
  b.image.setAttribute('aria-label','Milo schläft. Über dem Hafen geht die Sonne auf.');
  panel.prepend(b.image);
  let elapsed=0,start,handle,last=-1;
  function step(now){
    const time=elapsed+(now-start)/1000;
    if(time>=sleepDuration){finish(true);return;}
    const frame=Math.floor(time*24);
    if(frame!==last){
      paintSleep(b,frame/24);
      last=frame;
    }
    handle=requestAnimationFrame(step);
  }
  function pause(){
    if(start==null)return;
    cancelAnimationFrame(handle);
    elapsed+=(performance.now()-start)/1000;
    start=null;
  }
  return {
    play(){if(start==null){start=performance.now();step(start);}},
    pause,
    stop(){pause();b.image.remove();}
  };
}
