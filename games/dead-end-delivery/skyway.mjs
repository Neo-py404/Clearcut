// Short assisted-descent slaloms. The pilot controls bank and speed.
// Each run has fixed gates, a fair restart and its own personal best.
import { buildingFor } from './map.mjs';
import { terrainHeight } from './island.mjs';
import { separation, cableStops } from './licht-routes.mjs';
import { travelBlock } from './crossing.mjs';

function takeoff(id){
  const b=buildingFor(id);
  return {x:b.x,z:b.z+b.d/2-1.4,y:b.h+.28,roof:id,name:b.name};
}
function course(id,name,level,start,angle,drop,spacing,radius,offsets,fee) {
  const dx=Math.sin(angle),dz=Math.cos(angle);
  const gates=offsets.map((offset,i)=>{
    const d=spacing*(i+1),x=start.x+d*dx-offset*dz,z=start.z+d*dz+offset*dx;
    return {x,z,y:altitude(d,start,drop)+1.1,offset,d};
  });
  return {id,name,level,start,angle,dx,dz,drop,spacing,radius,gates,fee,
    distance:gates.at(-1).d,qualify:Math.ceil(gates.length*.7)};
}
// Lift clear of the takeoff platform before losing altitude.
const altitude=(d,start,drop)=>start.y+(start.roof?7.8:21)*(1-Math.exp(-d/8))-Math.max(0,d-18)*drop;
export const flightCourses=[
  course('docks','Über den Docks','Einstieg',takeoff('b:1:1:landmark'),0,.37,42,9,[0,3,-6,5,-9,4],135),
  course('needle','Kronenflug','Leicht',takeoff('b:licht:-11:0:0'),.075,.45,45,8,[0,-8,8,14,4,-7,-11,3],185),
  course('needlewest','Abendrot','Sport',takeoff('b:licht:-11:0:0'),-1.58,.37,36,7,[0,10,2,-12,-5,13,6,-10],225),
  course('alps','Gletscherwind','Profi',{...cableStops[1],y:terrainHeight(cableStops[1].x,cableStops[1].z)+.13},Math.PI-.22,.46,46,7,
    [0,-11,-16,8,15,2,-15,4,17,3,-12],340)
];
const lookup=id=>flightCourses.find(c=>c.id===id);
const notice=(s,text)=>s.events.push({type:'notification',text});
export function loadSlalom(raw,licence){
  const result={selected:licence?lookup(raw?.selected)?.id??'':'',best:{},starts:[],medals:{}};
  if(!licence)return result;
  for(const c of flightCourses){
    const t=raw?.best?.[c.id];
    if(Number.isFinite(t)&&t>0&&t<180)result.best[c.id]=t;
    if(Array.isArray(raw?.starts)&&raw.starts.includes(c.id))result.starts.push(c.id);
    const medal=raw?.medals?.[c.id];
    if(Number.isInteger(medal)&&medal>0&&medal<=3)result.medals[c.id]=medal;
  }
  return result;
}
export function selectedCourse(s){return lookup(s.voyage?.slalom?.selected);}
export function flightGoal(s){
  const c=selectedCourse(s);
  if(!c)return null;
  const f=s.swing;
  if(!f?.course)return {...c.start,id:'sky:'+c.id,label:c.start.roof?'Zum Start aufs Dach':'Zum Start auf dem Gipfel'};
  const gate=c.gates[f.index],difference=gate.offset-f.offset;
  const guide=Math.abs(difference)<c.radius*.58?'Geradeaus':difference>0?'Nach rechts':'Nach links';
  return {id:'gate:'+c.id,...gate,label:guide,name:c.name,progress:(f.index+1)+'/'+c.gates.length};
}
const onPad=(s,c)=>!s.interior&&!s.inCar&&!s.swing&&!s.jumpAge&&!s.crossing&&!s.ferry&&!s.jail&&!s.stars&&!s.aiming&&
  !s.seat&&!s.climb&&!s.plunge&&!s.defeat&&!s.onTrain&&!s.busRide&&s.knockedAt==null&&
  (s.onRoof||null)===(c.start.roof||null)&&separation(s,c.start)<4.1;
export function flightRestriction(s){
  if(!s.voyage?.foundCase)return 'Kurs nicht verfügbar.';
  if(s.voyage.active||s.city.job||s.pizzaTarget||s.courierTarget||s.activities.active)return 'Schliesse zuerst den Auftrag ab.';
  if(s.onRoof&&!s.swing&&!s.stars&&!s.plunge&&!s.aiming&&!s.arrest&&!s.defeat&&!s.jumpAge&&s.knockedAt==null)return '';
  return travelBlock(s);
}
export function selectCourse(s,id,repeat=false){
  const c=lookup(id);
  if(!c||flightRestriction(s))return false;
  if(repeat && !s.voyage.slalom.starts.includes(id))return false;
  s.voyage.slalom.selected=id;
  s.city.queued='';
  s.voyage.wear=true;
  s.journal.waypoint=null;
  s.saveDue=true;
  if(repeat){
    Object.assign(s,{x:c.start.x,z:c.start.z,onRoof:c.start.roof??null,heading:c.angle,speed:0,swimming:false});
  }
  return true;
}
export function courseAction(s){
  const c=selectedCourse(s);
  if(!c||!onPad(s,c))return null;
  return {id:'slalom:'+c.id,label:'Flug beginnen',detail:c.name+' · '+c.gates.length+' Ringe'};
}
export function startCourse(s,id){
  const c=selectedCourse(s);
  if(!c||id!=='slalom:'+c.id||!onPad(s,c))return false;
  const d=s.voyage.slalom;
  if(!d.starts.includes(c.id))d.starts.push(c.id);
  Object.assign(s,{x:c.start.x,z:c.start.z,heading:c.angle,onRoof:null,speed:0,saveDue:true,
    swing:{course:c.id,lastSafe:c.start,phase:'glide',free:true,at:s.time,y:c.start.y,progress:0,vx:0,vy:0,vz:0,
      offset:0,d:0,index:0,hits:0,run:0,perfect:0,longest:0,side:0,pace:17,to:c.start}});
  s.events.push({type:'subtitle',speaker:'Noa',text:'Links und rechts durch die Ringe. Vorwärts gibt Tempo, zurück bremst. '+c.qualify+' Treffer für die Prämie.'});
  return true;
}
export function returnToPad(s){
  const c=selectedCourse(s);
  if(!c||s.swing?.course!==c.id)return false;
  Object.assign(s,{x:c.start.x,z:c.start.z,onRoof:c.start.roof??null,heading:c.angle,swing:null,speed:0,saveDue:true});
  notice(s,'Zurück am Start · '+c.name);
  return true;
}
function finish(s,f,c){
  const book=s.voyage.slalom;
  book.selected='';
  const t=Math.max(.01,Math.round((s.time-f.at)*100)/100);
  const par=Math.round(c.distance/19.5*100)/100;
  if(f.hits>=c.qualify){
    const medal=f.hits===c.gates.length?(t<=par?3:2):1;
    book.best[c.id]=Math.min(book.best[c.id]||Infinity,t);
    book.medals[c.id]=Math.max(book.medals[c.id]||0,medal);
    const reward=c.fee+f.perfect*5+f.longest*2+(medal===3?60:0);
    s.money+=reward;
    notice(s,['','Bronze','Silber','Gold'][medal]+' · '+f.hits+'/'+c.gates.length+' · '+t+' s · +$'+reward);
  }else notice(s,f.hits+'/'+c.gates.length+' Ringe · Noch einmal über Komet im Handy');
  Object.assign(f,{course:null,free:true,at:s.time,phase:'glide',vy:-4,vx:c.dx*15,vz:c.dz*15});
  s.heading=c.angle;
  s.saveDue=true;
}
export function raceStep(s,dt,{turn,stride,strafe,brake}){
  const f=s.swing,c=lookup(f.course);
  if(!c)return;
  const steps=Math.ceil(dt*80),tick=dt/steps;
  for(let i=0;i<steps;i++){
    // Steering follows screen-right rather than world X in both flight directions.
    f.side+=(Math.max(-1,Math.min(1,turn+strafe))*19-f.side)*(1-Math.exp(-8*tick));
    f.pace+=((brake?11:17+stride*8)-f.pace)*(1-Math.exp(-3*tick));
    const span=Math.min(26,Math.max(1.2,(f.d-10)*.87));
    f.offset=Math.max(-span,Math.min(span,f.offset+f.side*tick));
    f.d+=tick*f.pace;
    f.progress=f.d/c.distance;
    f.y=altitude(f.d,c.start,c.drop);
    s.voyage.bestHeight=Math.max(s.voyage.bestHeight,Math.round(f.y));
    s.x=c.start.x+c.dx*f.d-c.dz*f.offset;
    s.z=c.start.z+c.dz*f.d+c.dx*f.offset;
    f.vx=c.dx*f.pace-c.dz*f.side;
    f.vz=c.dz*f.pace+c.dx*f.side;
    const gate=c.gates[f.index];
    if(f.d<gate.d)continue;
    const error=Math.abs(f.offset-gate.offset);
    if(error<c.radius-.36){
      f.hits++;f.run++;
      if(error<c.radius*.3)f.perfect++;
      f.longest=Math.max(f.longest,f.run);
      f.pulse=s.time;
    }else{
      f.run=0;f.miss=s.time;
    }
    f.index++;
    if(f.index===c.gates.length){finish(s,f,c);return;}
  }
}
