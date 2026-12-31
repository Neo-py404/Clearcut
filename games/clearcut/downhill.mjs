// The rental runs follow the same surveyed centre line and terrain triangles
// as walkers. The rider picks a line, pedals and brakes through the corners.
import { alpineHeight, alpineSites, alpineTrail } from './alpen.mjs';
import { cut } from './moments.mjs';
import { travelBlock } from './crossing.mjs';
import { groundFits } from './habitat.mjs';
import { vacantAt } from './fleet.mjs';

const clamp=(n,l,h)=>Math.max(l,Math.min(n,h));
const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const notify=(s,text)=>s.events.push({type:'notification',text});
const road=[];
for(let i=alpineTrail.length-1;i>=0;i--){
  const p=alpineTrail[i],last=road.at(-1);
  road.push({...p,d:last?last.d+gap(p,last):0});
  if(!gap(p,alpineSites[0]))break;
}
const total=road.at(-1).d;
function center(d){
  const t=clamp(d,0,total);
  let a=0,b=road.length-1;
  while(b-a>1){
    const mid=(a+b)>>1;
    if(road[mid].d>t)b=mid;
    else a=mid;
  }
  const p=road[a],q=road[b],u=(t-p.d)/(q.d-p.d);
  return {x:p.x+(q.x-p.x)*u,z:p.z+(q.z-p.z)*u};
}
export function trailAt(d,offset=0){
  const p=center(d),a=center(d-4.5),b=center(d+4.5),length=Math.max(.01,gap(a,b));
  const dx=(b.x-a.x)/length,dz=(b.z-a.z)/length;
  const x=p.x-dz*offset,z=p.z+dx*offset;
  return {x,z,y:alpineHeight(x,z),dx,dz,angle:Math.atan2(dx,dz)};
}
function run(id,name,from,to,n,fee,pattern){
  const start=alpineSites[from],end=alpineSites[to];
  const begin=road.find(p=>gap(start,p)<.01).d,finish=road.find(p=>gap(end,p)<.01).d;
  const length=finish-begin;
  const gates=Array.from({length:n},(_,i)=>{
    const d=begin+length*(i+1)/(n+1);
    const offset=pattern[i%pattern.length]*1.04, boost=i%5===3;
    return {...trailAt(d,offset),offset,d,boost,id:'down:'+id+':'+i};
  });
  return {id,name,begin,finish,start,end,length,fee,gates,required:Math.ceil(n*.6)};
}
export const slopes=[
  run('glacier','Gletschersprint',6,4,9,95,[0,1,1,-1,0,1,-1,-1,0]),
  run('stone','Steinbockkurven',4,2,12,140,[-1,1,0,-1,1,1,-1,0]),
  run('grove','Durch die Birken',2,0,14,165,[1,0,-1,1,-1,-1,1]),
  run('crown','Vom Gipfel zum Meer',6,0,36,410,[1,-1,1,0,-1,0,1,1,-1,-1])
];
export const descentPins=slopes.map(c=>({...c.start,id:'down:'+c.id,name:c.name+' · '+c.start.name,alias:'Bike Mountainbike Velo Fahrrad Downhill Abfahrt Rennen'}));
export function loadHill(raw){
  const result={};
  for(const c of slopes){
    const r=raw?.[c.id];
    if(!Number.isFinite(r?.time)||r.time<c.length/30||r.time>c.length/2||!Number.isInteger(r.hits)||
       r.hits<c.required||r.hits>c.gates.length)continue;
    result[c.id]={time:r.time,hits:r.hits,medal:[1,2,3].includes(r.medal)?r.medal:1};
  }
  return result;
}
export function slopeBlock(s){
  if(s.downhill)return 'Du fährst bereits.';
  if(s.aiming||s.onRoof||s.voyage?.slalom?.selected||s.voyage?.active||s.city?.job||s.pizzaTarget||s.courierTarget||
     s.activities?.active||s.careers?.active||s.walks?.active)return 'Beende zuerst deine laufende Aufgabe.';
  return travelBlock(s);
}
export function hillAction(s){
  const r=s.downhill;
  if(r)return {id:'descent:stop',label:'Absteigen',detail:Math.round(r.course.finish-r.d)+' m ins Ziel',
    alternate:{id:'descent:retry',label:'Neustart'}};
  if(s.z<452||s.x> -450||slopeBlock(s))return null;
  const c=slopes.find(c=>gap(s,c.start)<4.3);
  return c?{id:'descent:choose',label:'Mountainbike',detail:'Abfahrt · gratis',x:c.start.x,z:c.start.z}:null;
}
export function launchDescent(s,id){
  const course=slopes.find(c=>c.id===id);
  if(!course||slopeBlock(s)||gap(s,course.start)>=4.3)return false;
  s.journal.waypoint=null;
  s.city.queued='';
  s.gesture=s.talkTarget=null;
  s.aiming=s.scoped=false;
  s.jumpAge=s.jumpY=0;
  const p=trailAt(course.begin);
  Object.assign(s,{x:p.x,z:p.z,heading:p.angle,speed:0,saveDue:true});
  s.downhill={course,d:course.begin,at:s.time,offset:0,side:0,bank:0,tilt:0,hits:0,index:0,combo:0,best:0,
    pace:6,boost:-1,hit:-1,miss:-1};
  s.events.push({type:'subtitle',speaker:'Rennleitung',text:'Lenke links und rechts durch die Fahnen. Vorwärts gibt Tempo. Bremse mit der Leertaste oder dem Pedal.'});
  return true;
}
function clear(s,traffic){
  const fit=(x,z)=>groundFits(s,x,z,.46,0,true)&&vacantAt(s,x,z,.46,traffic);
  if(!fit(s.x,s.z)){
    for(const off of [0,1,-1,2,-2,3,-3,6,-6,12,-12]){
      const p=trailAt(s.downhill.d+off);
      if(fit(p.x,p.z)){s.x=p.x;s.z=p.z;break;}
    }
  }
  Object.assign(s,{speed:0,downhill:null,lastTrafficHit:s.time,saveDue:true});
}
export function useHill(s,id,traffic=[]){
  if(id==='descent:choose'&&hillAction(s)?.id===id){s.openPanel='downhill';return true;}
  if(!s.downhill)return false;
  if(id==='descent:stop'){
    clear(s,traffic);
    notify(s,'Leihvelo zurückgegeben · Lauf beendet');
    return true;
  }
  if(id!=='descent:retry')return false;
  const c=s.downhill.course;
  clear(s,traffic);
  s.x=c.start.x;s.z=c.start.z;
  return launchDescent(s,c.id);
}
function finish(s,r,traffic){
  const c=r.course;
  const time=+(s.time-r.at).toFixed(2);
  const score=r.hits+'/'+c.gates.length+' Tore · '+time+' s';
  if(r.hits>=c.required){
    const medal=r.hits===c.gates.length&&time<=c.length/16?3:r.hits>=c.gates.length*.83?2:1;
    const last=s.hill[c.id],fresh=!last;
    s.hill[c.id]={hits:Math.max(last?.hits||0,r.hits),time:Math.min(last?.time||Infinity,time),medal:Math.max(last?.medal||0,medal)};
    const fee=(fresh?c.fee:Math.round(c.fee*.55))+r.best*2+(medal===3?50:0);
    s.money+=fee;
    notify(s,['','Bronze','Silber','Gold'][medal]+' · '+score+' · +$'+fee);
  }else notify(s,score+' · '+c.required+' für die Prämie');
  clear(s,traffic);
  if(r.hits>=c.required)cut(s,'hill-win');
}
export function stepDownhill(s,dt,{turn,stride,strafe,brake},traffic=[]){
  const r=s.downhill,c=r.course;
  const steer=clamp(turn+strafe,-1,1);
  const a=trailAt(r.d),b=trailAt(r.d+5);
  const bend=clamp(a.dz*b.dx-a.dx*b.dz,-.6,.6);
  const slope=clamp((a.y-b.y)/5,0,.48);
  // Heading is assisted so the narrow, winding path remains rideable on
  // touch. Speed, braking, camber and timed gate crossings are simulated.
  const steps=Math.ceil(dt*80),h=dt/steps;
  for(let i=0;i<steps;i++){
    r.side+=(steer*3.6-r.side)*(1-Math.exp(-13*h));
    r.offset=clamp(r.offset+r.side*h,-1.48,1.48);
    const pedal=Math.max(0,stride),drag=.011*r.pace*r.pace;
    const brakeForce=(brake?15:Math.max(0,-stride)*11)+Math.abs(bend)*5;
    r.pace=clamp(r.pace+(1.25+9.81*slope+pedal*3.65-drag-brakeForce)*h,5,r.boost>s.time?28:23);
    r.d=Math.min(c.finish,r.d+r.pace*h);
    const gate=c.gates[r.index];
    if(gate&&r.d>=gate.d){
      if(Math.abs(r.offset-gate.offset)<.73){
        r.hits++;r.combo++;r.best=Math.max(r.best,r.combo);r.hit=s.time;
        if(gate.boost){r.boost=s.time+1.7;r.pace=Math.min(28,r.pace+5);}
      }else{
        r.combo=0;r.miss=s.time;r.pace=Math.max(5,r.pace*.74);
      }
      r.index++;
    }
  }
  const p=trailAt(r.d,r.offset);
  const tilt=Math.atan2(alpineHeight(p.x-.7*p.dx,p.z-.7*p.dz)-alpineHeight(p.x+.7*p.dx,p.z+.7*p.dz),1.4)*180/Math.PI;
  r.tilt+=(clamp(tilt,-15,28)-r.tilt)*(1-Math.exp(-10*dt));
  r.bank+=(clamp(bend*33+steer*9,-24,24)-r.bank)*(1-Math.exp(-8*dt));
  Object.assign(s,{x:p.x,z:p.z,heading:p.angle-Math.atan2(r.side,r.pace)*.43,speed:r.pace});
  if(r.d>=c.finish)finish(s,r,traffic);
}
export function descentGoal(s){
  const r=s.downhill,gate=r.course.gates[r.index],p=gate||r.course.end;
  const label=!gate?'Ziel':(gate.boost?'Turbo · ':'Tor · ')+(gate.offset>0?'rechts':gate.offset<0?'links':'Mitte');
  return {...p,name:r.course.name,label,progress:r.hits+'/'+r.course.gates.length,hill:true};
}

export function downhillPanel(ctx){
  const {state:s,heading,body,node,caption,button,routeButton,line,done,message,close}=ctx;
  heading.textContent='Mountainbike';
  const hero=node('div',null,'voyage-banner');
  hero.append(node('small','HIMMELSGRAT  /  372 M'),node('strong','Ab ins Tal'),
    node('span',Object.keys(s.hill).length+' von 4 Strecken · Leihvelo inklusive'));
  body.append(hero,caption('Links und rechts lenken, vorwärts treten. Bremse mit dem Pedal oder der Leertaste. Goldene Tore geben Schub. Verfehlte Tore kosten Tempo.'));
  const blocked=slopeBlock(s);
  if(blocked)body.append(caption(blocked));
  const near=c=>gap(s,c.start)<4.3&&!s.interior;
  const order=slopes.map((c,i)=>({c,i})).sort((a,b)=>Number(near(b.c))-Number(near(a.c)));
  for(const {c,i} of order){
    const best=s.hill[c.id];
    const summary=(best?['','Bronze','Silber','Gold'][best.medal]+' · '+best.hits+' Tore · '+best.time+' s  /  ':'')+
      Math.round(c.length)+' m · '+c.required+' von '+c.gates.length+' Toren für $'+(best?Math.round(c.fee*.55):c.fee)+
      ' · Gold bis '+(c.length/16).toFixed(1)+' s mit allen Toren';
    const start=button('Los',()=>{
      if(!launchDescent(s,c.id))return message(slopeBlock(s)||'Geh zuerst zum Start.');
      close();done();
    },'next','gold');
    start.disabled=!!blocked;
    body.append(line(c.name+' · '+c.start.name,summary,near(c)?start:routeButton(descentPins[i],'Zum Start')));
  }
  body.append(caption('Absteigen beendet den Lauf. Beim Laden während der Abfahrt stehst du wieder am Start. Die Gondel verbindet die Talstation mit dem Gipfel.'));
}

// Follow the local grade with an uphill chase boom. Look through a bend
// rather than spinning the camera with every small tap on the stick.
export function descentView(s,first,zoom){
  const r=s.downhill;
  const near=trailAt(r.d-5,r.offset*.8),ahead=trailAt(r.d+(first?9:12),r.offset*.36);
  const angle=Math.atan2(ahead.x-near.x,ahead.z-near.z);
  const span=first?0:5.4*zoom;
  const x=s.x-Math.sin(angle)*span,z=s.z-Math.cos(angle)*span;
  const ground=alpineHeight(s.x,s.z);
  const y=first?ground+1.62:Math.max(ground+3.5,alpineHeight(x,z)+3.1);
  return {angle,eye:[x,y,z],look:[ahead.x,ahead.y+(first?1.25:.17),ahead.z]};
}
export function createGateArt(pc,app,parent,lights,Geometry){
  const pool=[];
  function make(i,gold){
    const g=new Geometry(),tone=gold?0xffb33c:0x28ddb8,white=0xfff4b5,navy=0x142d49;
    for(const k of [-1,1]){
      g.box(k*.93,-.4,0,.079,2.52,.079,navy);
      for(let n=0;n<6;n++)g.box(k*.93,n*.32,0,.097,.31,.096,n%2?tone:white);
      g.box(k*1.21,1.24,0,.49,.72,.06,tone);
      g.box(k*1.21,1.55,0,.36,.093,.083,navy);
      if(gold)g.box(k*1.21,1.42,0,.092,.36,.083,navy);
      g.box(k*.93,2.08,0,.14,.14,.13,white);
    }
    g.box(0,2.12,0,1.82,.081,.079,tone);
    return g.render(pc,app,parent,'Abfahrt · '+i,lights);
  }
  return s=>{
    const r=s.downhill;
    if(!r&&!pool.length)return;
    for(const m of pool)if(m)m.enabled=false;
    if(!r)return;
    for(let i=0;i<3;i++){
      const gate=r.course.gates[r.index+i];
      if(!gate)continue;
      const idx=i*2+Number(gate.boost),m=pool[idx]??=make(idx,gate.boost);
      m.enabled=true;
      m.setPosition(gate.x,gate.y,gate.z);
      m.setEulerAngles(0,gate.angle*180/Math.PI,0);
    }
  };
}
