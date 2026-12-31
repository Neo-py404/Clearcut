// Nordglas marks follow the same sign, colours and offset as the film set.
// Static triangles join the surrounding block. Only the evidence and the
// projected sight-line pulse while the player is nearby.
import {lookout} from './nordglas.mjs';
const petrol=0x123649, trim=0xf6ba59, mint=0x96ffeb, dark=0x172335;
const glass=0x24506b, rubble=[0x585060,0x393b4f,0x504c5d,0x615963,0x45465b];
function logo(g,x,y,z,w,tilt=0){
  const point=(u,v,d)=>[x-u*w,y+v*w,z+v*w*tilt-d*w];
  const face=(l,b,r,t,d,color)=>g.quad(point(l,b,d),point(r,b,d),point(r,t,d),point(l,t,d),color);
  face(-.51,-.51,.51,.51,0,dark);
  face(-.49,-.49,.49,.49,.008,trim);
  face(-.462,-.462,.462,.462,.012,petrol);
  const light=g.lights||g;
  const stripe=(l,b,r,t)=>light.quad(point(l,b,.018),point(r,b,.018),point(r,t,.018),point(l,t,.018),mint);
  stripe(-.30,-.292,-.203,.29);
  stripe(.203,-.292,.30,.29);
  light.quad(point(-.205,.29,.019),point(.205,-.13,.019),point(.205,-.29,.019),point(-.205,.13,.019),mint);
  face(.339,-.38,.381,-.337,.02,trim);
}
export function nordSign(g,b) {
  const front=b.z-b.d/2-.71;
  for(const [size,level] of [[10.1,18.3],[12.5,b.h-12]]){
    g.box(b.x,level-size*.51,front+.24,size*1.02,size*1.02,.43,dark);
    logo(g,b.x,level,front,size);
    for(const dir of [-1,1]){
      g.box(b.x+dir*(size*.55),level-size*.4,front+.12,.17,size*.88,.14,trim);
      (g.lights||g).box(b.x+dir*11.75,level-6,front+.42,.16,12,.16,mint);
    }
  }
  logo(g,b.x+2.35,2.08,front,1.45);
}
export function nordLobby(g){
  // Black glass on the rear wall, gold inlays on the floor and the thirteen
  // original contracts on the reception counter.
  g.box(-4.9,.08,6.22,5.82,5.31,.24,petrol);
  for(let i=0;i<8;i++)g.box(-7.65+i*.8,.12,6.06,.031,5.19,.08,glass);
  logo(g,-4.65,3.21,5.94,2.65);
  for(const side of [-1,1])g.floor(side*.93,.031,0,.046,10.8,trim);
  g.floor(-1.66,.033,.3,3.32,.056,trim);
  g.box(1.17,1.21,5.71,.44,.68,.14,dark);
  g.box(1.17,1.53,5.625,.34,.25,.034,trim);
  g.box(1.17,1.32,5.62,.20,.12,.042,mint);
  for(let i=0;i<13;i++){
    const x=-3.4+Math.sin(i*3.74)*.04,y=1.028+i*.023;
    g.box(x,y,1.356,.49,.022,.33,i%3?0xe8d4ad:0xe88d43);
  }
  g.floor(-3.4,1.33,1.35,.24,.11,0xd44835);
}
export function nordRubble(g,b,detail){
  const {x,z}=b;
  g.box(x,.016,z,b.w,.83,b.d,0x39394a);
  for(let k=0;k<4;k++){
    const ax=x-1.6-k*.43,y=.82+k*.84;
    g.box(ax,y,z,24-k*1.96,.39,17-k*2.12,k%2?0x626372:dark);
    for(let i=0;i<8-k;i++){
      const cx=ax-(10-k)+2.71*i;
      g.box(cx,y+.37,z+.23,.65+((k*7+i)%3)*.33,.48,14-k*2,rubble[(i+3*k)%5]);
    }
  }
  for(let i=0;i<(detail?74:33);i++){
    const a=i*2.3972,r=.43+.56*((i*67)%41)/41;
    const px=x+Math.cos(a)*r*12-1.05,pz=z+Math.sin(a)*r*7.8;
    const py=1.1+(1-r)*3.28,dy=.51+.93*Math.abs(Math.sin(i*3.2+1));
    g.box(px,py,pz,1.24+(i%6)*.388,dy,.85+(i%3)*.4,i%4?rubble[i%5]:glass);
    if(i%4===0)g.box(px,py+dy,pz,1.77,.11,.6,i%12?0x90aeb8:trim);
  }
  for(let i=0;i<13;i++){
    const left=i%2===0;
    g.box(x+(left?-12:11)+(i%3),.215,z-8.3+i*1.37,.12,1.34+(i%4)*.72,.16,0x9a745e);
  }
  // A slanted five-metre enamel sign. This blocker is shared with groundFits.
  const sx=-702.33,sz=-105.78;
  g.box(sx,.06,sz+.51,5.21,1.15,2.15,dark);
  g.box(sx,1.19,sz+1.03,5.19,1.45,1.91,dark);
  g.box(sx,2.62,sz+1.42,5.12,2.51,.72,dark);
  logo(g,sx,2.64,sz,5.04,.38);
  if(detail)for(let k=0;k<37;k++){
    const u=k*.73;
    g.box(sx+Math.sin(u)*3,.137,sz-1.7-Math.cos(k*4)*.81,.09+k%5*.086,.07,.18,
      k%7===0?trim:k%2?glass:0x728594);
  }
}

export function nordActivity(s,item){
  const phase=s.nordglas?.stage;
  if(!phase||phase===6||s.x> -530||s.z>80||s.z< -310)return;
  if(phase===3||phase===4){
    item('nord:aim',1,g=>{
      for(const x of [-1,1])for(const z of [-1,1]){
        g.floor(1.08*x,0,1.43*z,.83,.115,trim);
        g.floor(1.44*x,0,1.08*z,.115,.83,trim);
      }
      g.floor(0,0,.05,.92,.127,mint);
      g.floor(0,.002,.05,.127,.92,mint);
    },lookout.x,.15,lookout.z,0);
  }
  if(phase===5&&Math.hypot(s.x+702,s.z+106)<58){
    item('nord:files',1,g=>{
      g.box(0,0,0,.49,.09,.34,0xdb782e);
      g.box(.02,.07,0,.49,.072,.34,0xffe2a2);
      g.floor(.02,.145,0,.26,.11,0xca4642);
      for(let i=-1;i<=1;i++)g.box(i*.16,.32-Math.abs(i)*.08,0,.04,.12,.04,trim);
    },-701.31,.22+(s.stillCuts?0:.046*Math.sin(s.time*3)),-107.68,.34);
  }
}
