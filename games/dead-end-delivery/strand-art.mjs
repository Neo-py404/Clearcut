import {beachHeight,beachObjects,beachWidth,patrolFish,sandEdge} from './strand.mjs';
import {sign} from './city-art.mjs';

const cream=0xffe9bd, red=0xde4a46, teal=0x227378, dark=0x25314a, amber=0xf5aa32;
const cloth=[red,teal,amber,0x9e5da2];
const sides=[-1,1];
function shade(g,x,z,r,d,c,offset=.023){
  const point=(s,t)=>{
    const u=x+s*r,v=z+t*d;
    return [u,beachHeight(u,v)+offset,v];
  };
  g.quad(point(-1,-1),point(1,-1),point(1,1),point(-1,1),c);
}

export function drawFurniture(g,p){
  const {x,y,z,kind,n}=p,paint=cloth[n%4];
  const b=(a,v,c,w,h,d,col)=>g.box(x+a,y+v,z+c,w,h,d,col,.81);
  if(kind==='redFlag'){
    b(0,-.06,0,.097,2.78,.097,cream);
    g.quad([x,y+2.69,z],[x,y+2,z],[x+.26,y+2.15,z-1.15],[x+.26,y+2.15,z-1.15],red);
    b(0,1.09,0,.17,.35,.17,red);
    return;
  }
  if(kind==='seaPalm'){
    if(!p.surf)shade(g,x+.11,z+.4,.38,.85,0xc58c61);
    const height=3.2+Math.sin(n)*.56;
    for(let i=0;i<6;i++)b(i*.055,-.14+i*height/6,0,.42,height/6+.05,.4,i%2?0x8e5940:0xba8054);
    for(let i=0;i<11;i++){
      const t=n+i*2.39, u=Math.sin(t),v=Math.cos(t),h=y+height;
      const point=(a,c,d)=>[x+.27+a*u-d*v,h+c,z+a*v+d*u];
      const reach=1.74+i%4*.22,top=.39+i%3*.25;
      const leaf=[0x23644a,0x348660,0x50985c,0x74a855][i%4];
      g.quad(point(.03,0,0),point(.03,0,0),point(reach*.49,top,.36),point(reach*.49,top,-.36),0x217456,leaf);
      g.quad(point(reach*.49,top,.36),point(reach*.49,top,-.36),point(reach,-.38+i%3*.29,-.056),point(reach,-.38+i%3*.29,.056),leaf,0x41824f);
    }
    for(const s of sides)b(.29*s+.2,height-.34,.22*s,.28,.28,.28,0x735133);
    return;
  }
  if(kind==='parasol'){
    if(!p.surf)shade(g,x+.12,z+.35,1.03,.96,0xc59563);
    b(0,-.04,0,.085,2.56,.085,cream);
    const tip=[x,y+2.53,z],point=(i,h)=>[x+1.43*Math.sin(i*Math.PI/6),y+h,z+1.43*Math.cos(i*Math.PI/6)];
    for(let i=0;i<12;i++){
      const color=i%2?cream:paint;
      g.quad(point(i,2.05),point(i+1,2.05),tip,tip,color);
      g.quad(point(i,1.896),point(i+1,1.896),point(i+1,2.05),point(i,2.05),color);
    }
    return;
  }
  if(kind==='sunBed'){
    b(-.09,.225,0,1.59,.092,.72,cream);
    for(const s of sides)b(.56*s,-.12,0,.1,.36,.66,dark);
    for(let i=0;i<6;i++){
      b(-.43+i*.16,.32,0,.162,.024,.61,i%2?paint:cream);
    }
    g.quad([x+.58,y+.32,z-.35],[x+.58,y+.32,z+.35],[x+.98,y+.63,z+.35],[x+.98,y+.63,z-.35],cream);
    return;
  }
  const hue=[teal,red,0x2b6aa5][n%3];
  if(!p.surf)shade(g,x+.7,z+.43,1.98,1.86,0xbc895e);
  for(const a of sides)for(const c of sides){
    b(a*1.18,-.21,c*1.15,.167,2.21,.167,0x84573d);
    b(a*1.19,1.28,c*1.18,.21,.39,.21,cream);
  }
  b(0,1.61,0,3.2,.25,3.3,cream);
  b(0,1.86,0,2.78,1.1,2.61,hue);
  for(let i=0;i<4;i++)b(0,1.94+i*.24,0,2.82,.045,2.66,cream);
  b(0,2.96,0,2.75,.93,2.55,0x2e465d);
  for(const a of sides)for(const c of sides)b(1.33*a,2.91,1.27*c,.142,1,.143,cream);
  b(0,3.89,0,3.18,.194,3.11,hue);
  b(0,4.085,0,3.23,.115,3.18,cream);
  b(.86,4.19,0,.091,.91,.091,dark);
  b(.86,5,0,.265,.173,.265,red);
  b(-1.43,2.26,0,.04,.16,.57,red);b(-1.44,2.06,0,.045,.55,.17,red);
  for(const a of sides){
    b(0,2.17,1.36*a,2.02,.61,.08,dark);
    sign(g,x,y+2.311,z+1.41*a,'JET SKI',.061,cream,a);
    b(0,.12,.89*a,2.4,1.47,.058,0xba7d57);
  }
  for(const s of sides)b(1.48,-.013,s*.356,.11,1.71,.09,red);
  for(let i=0;i<6;i++)b(1.5,.08+i*.28,0,.19,.085,.68,cream);
}

// Render a narrow set of clamped strips. Both the physics edge and the
// drawn shoreline interpolate the same samples between streaming chunks.
export function drawBeach(g,cx,cz){
  if(cx!==-360||cz>=384||cz+120<=51)return;
  for(let i=1;i<sandEdge.length;i++){
    const a=sandEdge[i-1],b=sandEdge[i];
    if(a.z<cz||a.z>=cz+120)continue;
    const point=(p,t)=>[-270+(p.x+270)*t,.06-.96*(t*.26+t*t*.74),p.z];
    const band=(l,r,c,d=c)=>g.quad(point(a,l),point(b,l),point(b,r),point(a,r),c,d);
    band(0,.38,0xecbb7a,0xffde9d);
    band(.38,.74,0xffde9d,0xf9d69a);
    band(.74,.905,0xf9d69a,0xd9a66b);
    band(.905,1,0xd9a66b,0xbb8b67);
    g.quad([a.x,-.861,a.z],[b.x,-.861,b.z],[b.x-1.6,-.867,b.z],[a.x-1.6,-.867,a.z],0xb8ecd9,0x69c7c1);
    g.quad([a.x-1.6,-.867,a.z],[b.x-1.6,-.867,b.z],[b.x-5,-.886,b.z],[a.x-5,-.886,a.z],0x69c7c1,0x289ca4);
    for(let k=0;k<7;k++){
      const z=a.z+.49+k*.31,w=beachWidth(z);
      if(w<3.3)continue;
      const x=-270-w*(.083+.69*((i*73+k*37)%71)/71);
      shade(g,x,z,.18+.24*Math.abs(Math.sin(i*k)),.06,(k+i)%3?0xeac283:0xffebb7);
    }
  }
  for(const item of beachObjects)if(item.z>=cz&&item.z<cz+120)drawFurniture(g,item);
}

export function jetHull(r,v,c){
  const {hull,box,strut}=r;
  hull(0,-.19,0,.93,.39,2.89,dark,.38,1.22,-.084,-.15);
  hull(0,.19,0,1.27,.085,2.96,cream,.32);
  hull(0,.276,.32,1.12,.125,2.12,c,.33,1.05);
  hull(0,.397,.76,.96,.169,1.18,c,.215,.72,.05,.18);
  hull(0,.326,-.403,.45,.23,1.432,dark,.109,.38);
  hull(0,.552,-.429,.412,.094,1.39,cream,.115);
  hull(0,.55,.628,.446,.23,.396,dark,.08,.28,-.11,.1);
  strut(0,.649,.529,.964,.377,.081,dark);
  box(0,.995,.384,.84,.087,.086,dark);
  hull(0,.753,.847,.74,.213,.239,0x264760,.07,.641,-.093,.08);
  box(0,.362,-1.432,.48,.119,.045,v.lights?0xff4938:red);
  for(const side of sides){
    box(.538*side,.266,-.477,.131,.123,1.469,c);
    box(.449*side,.322,.765,.075,.055,.676,cream);
    box(.181*side,.554,1.14,.241,.082,.105,v.lights?0xffebb3:cream);
    box(.365*side,1.001,.384,.215,.099,.093,0x282434);
  }
}

function reef(g){
  const point=(s,t,z)=>[s,t,z];
  const sections=[[-1.8,.048,.052],[-.62,.31,.27],[.33,.415,.38],[1.149,.28,.27],[1.59,.043,.081]];
  for(let j=1;j<sections.length;j++)for(let i=0;i<8;i++){
    const edge=([z,w,h],n)=>point(Math.sin(n*Math.PI/4)*w,Math.cos(n*Math.PI/4)*h-.13,z);
    const c=[0x284360,0x415d78,0x617984,cream,cream,0x617984,0x415d78,0x284360][i];
    g.quad(edge(sections[j-1],i),edge(sections[j-1],i+1),edge(sections[j],i+1),edge(sections[j],i),c);
  }
  for(const s of sides){
    const fin=[.03*s,.79,-.37];
    g.quad([s*.108,.115,.37],[s*.087,.115,-.46],fin,fin,0x233451,0x526c7a);
    g.quad([s*.32,-.08,.31],[s*.285,-.11,-.14],[s*.925,-.036,-.53],[s*.925,-.036,-.53],0x2f4e64);
    g.quad([0,-.12,-1.32],[0,-.151,-1.86],[0,.53*s-.071,-2.2],[0,.53*s-.071,-2.2],0x2b4866);
    g.box(s*.26,.031,.98,.066,.052,.07,dark);
    for(let i=0;i<7;i++){
      const x=(.4+.153*i)*s,z=.27-.36*i;
      g.floor(x,.042,z,.131+i*.01,.12+(i%2)*.094,i%3?0xc7fff0:0x88dbdb);
      g.floor(x*.711,.067,z-.14,.1,.064,0x89d3df);
    }
    g.quad([s*.09,.231,-.036],[s*.03,.79,-.37],[s*.024,.719,-.263],[s*.081,.311,.02],0xc0dae0);
  }
}

export function finDisplay(pc,app,outdoors,Geometry,material){
  const group=[];
  return s=>{
    const near=s.x< -219&&s.x> -460&&s.z>23&&s.z<432;
    const ocean=s.fin?.index===3;
    if((near||ocean)&&!group.length){
      const mesh=new Geometry();reef(mesh);
      for(let i=0;i<4;i++)group.push(mesh.render(pc,app,outdoors,'Riffhai '+i,material));
    }
    for(const [i,item] of group.entries()){
      if(i===3?!ocean:!near){item.enabled=false;continue;}
      const active=s.fin?.index===i;
      const fish=active?s.fin:patrolFish(i,s.time);
      item.enabled=active||Math.hypot(fish.x-s.x,fish.z-s.z)<66;
      if(!item.enabled)continue;
      const rise=fish.phase==='warn'?.15:fish.phase==='rush'?.39*Math.sin(Math.min(1,fish.age/1.3)*Math.PI):fish.phase==='dive'?-1.57*fish.age:0;
      item.setPosition(fish.x,-.905-(fish.depth||0)+.031*Math.sin(s.time*3.8)+rise,fish.z);
      item.setEulerAngles(-rise*21,fish.heading*180/Math.PI+Math.sin(s.time*6+i)*3,0);
    }
  };
}
