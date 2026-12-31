// Arcade rules for destructible sites. A damaged high-rise keeps a low,
// collidable foundation until the crew reopens it. No map object is mutated.
import {takeFires} from './wreck-fuse.mjs';
import { nordId } from './nordglas.mjs';
import {buildingFor, HOME_ID, SCHOOL_ID} from './map.mjs';
import {pumps} from './city-atlas.mjs';
import {damageArea} from './construction.mjs';
import {damageVehicles} from './fleet.mjs';
import {raiseAlarm} from './patrol.mjs';
import {reportIncident} from './living.mjs';
import {cut} from './moments.mjs';
import {relayId} from './summit.mjs';
const pumpFor=new Map(pumps.map(v=>[v.id,v]));
const MAX_SITES=9;
const lifetime=p=>p.kind==='fuel'?105:360;
const range=(s,p)=>Math.hypot(s.x-p.x,s.z-(p.base??p.z));
function structure(p){
  return p?.tower&&p.id!==nordId&&p.id!==HOME_ID&&p.id!==SCHOOL_ID&&!p.civic&&
    !['school','hospital','clinic','police','bank','justice'].includes(p.kind);
}
const allowed=(s,p)=>structure(p)&&!s.apartments?.includes(p.id);
const site=id=>pumpFor.get(id)||buildingFor(id);
const notify=(s,text)=>s.events.push({type:'notification',text});
const canUse=s=>s.rating==='brutal'&&s.life.unlocked&&s.life.tnt>0&&
  !s.jail&&!s.arrest&&!s.defeat&&!s.onRoof&&!s.climb&&!s.seat&&!s.inCar&&!s.interior&&
  !s.onTrain&&!s.busRide&&!s.swimming&&!s.construction.operating&&!s.plunge&&
  ['end','free','pay'].includes(s.film.scene);
export function loadDamage(raw,time){
  const closed=Object.create(null),pumpsHit=Object.create(null);
  for(const item of (Array.isArray(raw?.closed)?raw.closed:[]).slice(-MAX_SITES)){
    const p=site(item?.id);
    if(!p||(!structure(p)&&p.kind!=='fuel'&&p.id!==relayId)||!Number.isFinite(item.left)||item.left<=0)continue;
    closed[p.id]={id:p.id,x:p.x,z:p.base??p.z,until:time+Math.min(lifetime(p),item.left),at:-Infinity,
      stage:Number.isInteger(item.stage)?Math.min(2,Math.max(0,item.stage)):0};
  }
  for(const p of pumps){
    const hit=raw?.pumpsHit?.[p.id];
    if(!closed[p.id]&&Number.isFinite(hit)&&hit>0&&hit<100)pumpsHit[p.id]=Math.floor(hit);
  }
  const id=raw?.pending?.id;
  const pending=structure(buildingFor(id))&&!closed[id]&&Number.isFinite(raw.pending.left)?
    {id,until:time+Math.min(5,Math.max(.08,raw.pending.left))}:null;
  return {closed,pumpsHit,pending,revision:0};
}
export function saveDamage(s){
  const d=s.siteDamage;
  const pending=d?.pending;
  return {closed:Object.values(d?.closed||{}).filter(p=>!p.memorial).map(p=>({id:p.id,left:p.until-s.time,stage:p.stage})),
    pumpsHit:{...d?.pumpsHit},pending:pending?{id:pending.id,left:pending.until-s.time}:null};
}
export function chooseDemo(s){
  if(s.demoSelected){s.demoSelected=false;return true;}
  if(!s.life.tnt||!s.life.unlocked||s.rating!=='brutal'||s.siteDamage?.pending||s.jail||s.inCar||
      !['free','pay','end'].includes(s.film.scene))return false;
  s.aiming=s.scoped=false;
  s.demoSelected=true;
  notify(s,'TNT ausgewählt · Bei einem Büroturm erscheint die Aktion am Eingang.');
  return true;
}
export function damageAction(s,b,doorDistance){
  if(!s.siteDamage)return null;
  const d=s.siteDamage.closed[b.id];
  if(d?.memorial)return {id:'nord:closed',disabled:true,label:'Nordglas · Ruine',detail:'Haus gesperrt',...b.door};
  if(d)return recovery(s,b,d,b.door);
  if(s.siteDamage.pending?.id===b.id)return {id:'site:cancel',label:'Abbrechen',detail:'TNT wieder einpacken',...b.door};
  if(!s.demoSelected||!canUse(s)||!allowed(s,b)||doorDistance>2.35||s.siteDamage.pending)return null;
  return {id:'site:start:'+b.id,label:'TNT einsetzen',detail:(b.beacon||b.name)+' · 5 s bis zum Einsturz',x:b.door.x,z:b.door.z};
}
function recovery(s,p,d,where){
  const left=Math.max(1,Math.ceil(d.until-s.time));
  const work=['Absperrung aufstellen','Schutt abholen lassen','Baustelle freigeben'][d.stage];
  return {id:'site:work:'+p.id+':'+d.stage,label:work,detail:'Wiederaufbau '+(d.stage+1)+'/3 · Sonst noch '+left+' s',
    disabled:s.time-d.at<3||d.next>s.time,x:where.x,z:where.z};
}
export function pumpWork(s){
  if(!s.siteDamage||s.inCar||s.interior||s.aiming||s.climb||s.onRoof||s.swimming)return null;
  for(const p of pumps){
    const d=s.siteDamage.closed[p.id];
    if(d&&range(s,p)<4)return recovery(s,p,d,{x:p.x,z:p.base});
  }
  return null;
}
function rebuild(s,id){
  const d=s.siteDamage;
  delete d.closed[id];
  delete s.construction.walls[id];
  d.revision++;
  s.construction.revision++;
  s.saveDue=true;
}
export function workSite(s,id){
  const d=s.siteDamage;
  if(!d)return false;
  if(id==='site:cancel'){
    if(!d.pending||range(s,buildingFor(d.pending.id).door)>2.35)return false;
    d.pending=null;
    s.life.tnt=Math.min(999,s.life.tnt+1);s.saveDue=true;
    notify(s,'Abgebrochen · TNT wieder im Rucksack.');
    return true;
  }
  const [,mode,...bits]=id.split(':');
  const stage=mode==='work'?Number(bits.pop()):0;
  const p=site(bits.join(':'));
  if(!p||s.interior||s.inCar||s.jail||s.defeat||s.onRoof||range(s,p.door||p)>(p.door?2.35:4))return false;
  if(mode==='work'){
    const current=d.closed[p.id];
    if(!current||current.memorial||current.stage!==stage||recovery(s,p,current,p).disabled)return false;
    s.gesture={pose:'repair',at:s.time};s.saveDue=true;
    current.stage++;
    if(current.stage===3){
      rebuild(s,p.id);
      notify(s,p.name+' · Wieder geöffnet');
    }else current.next=s.time+.85;
    return true;
  }
  if(mode!=='start'||damageAction(s,p,range(s,p.door||p))?.id!==id)return false;
  s.life.tnt--;s.demoSelected=false;s.saveDue=true;
  d.pending={id:p.id,until:s.time+5};
  s.gesture={pose:'collect',at:s.time};
  notify(s,'Noch 5 Sekunden · Weg vom Gebäude!');
  return true;
}
export function strikeRelay(s){
  const p=buildingFor(relayId);
  if(!p||s.rating!=='brutal'||s.profession?.storm!=='strike'||!s.profession.active||s.profession.stage!==2||
    !s.inCar||s.rideType!=='helicopter'||!(s.altitude>=14&&s.altitude<=55)||Math.abs(s.speed)>18||range(s,p)>25||
    s.apartments?.includes(p.id)||s.siteDamage?.closed?.[p.id])return false;
  destroy(s,p,[]);
  return true;
}

function destroy(s,p,traffic){
  const d=s.siteDamage;
  if(d.closed[p.id])return;
  const sites=Object.keys(d.closed).filter(id=>!d.closed[id].memorial);
  if(sites.length>=MAX_SITES)rebuild(s,sites[0]);
  const fuel=p.kind==='fuel';
  const z=p.base??p.z;
  const scar={id:p.id,x:p.x,z,until:s.time+lifetime(p),at:s.time,stage:0};
  d.closed[p.id]=scar;d.revision++;delete d.pumpsHit[p.id];
  s.construction.revision++;
  const origin=fuel||p.id===relayId?scar:p.door;
  const {x,z:impactZ}=origin;
  if(fuel)(s.blastVictims??=[]).push({x,z:impactZ,radius:7.5,at:s.time,kind:'fuel'});
  damageArea(s,x,impactZ,6.3,102);
  damageVehicles(s,x,impactZ,fuel?6.5:10,130,traffic);
  s.collision={kind:'blast',x,z:impactZ,speed:26,wreck:true,at:s.time};
  s.disturbance={kind:'shot',at:s.time,x,z:impactZ};s.saveDue=true;
  const near=range(s,origin);
  if(!s.interior&&!s.onRoof&&!(s.altitude>8)&&near<7.5&&!s.defeat){
    s.health=Math.max(0,s.health-Math.ceil((7.5-near)*(s.inCar?4:9)));
  }
  raiseAlarm(s,3,55,true);
  reportIncident(s,'Feuerwehr',fuel?'Tankstelle gesperrt':'Gebäude evakuiert',s.stars);
  notify(s,(p.beacon||p.name)+' · Gesperrt bis zum Wiederaufbau');
  if(!s.aiming&&!s.inCar&&!s.interior&&!s.defeat&&near<36&&!s.moment){
    cut(s,'aftershock',origin,{heading:Math.atan2(x-s.x,impactZ-s.z),tower:fuel?null:p});
  }
}
export function strikePump(s,x,z,power,traffic=[],radius=0){
  if(!s.siteDamage||s.rating!=='brutal'||s.interior||!(power>0))return false;
  const p=pumps.find(p=>Math.hypot(Math.max(0,Math.abs(p.x-x)-1.81),Math.max(0,Math.abs(p.base-z)-.84))<=radius+.12);
  if(!p||s.siteDamage.closed[p.id])return false;
  const progress=s.siteDamage.pumpsHit;
  progress[p.id]=(progress[p.id]||0)+power;s.saveDue=true;
  if(progress[p.id]>=100)destroy(s,p,traffic);
  else notify(s,'Zapfsäule · '+(100-progress[p.id])+' %');
  return true;
}
export function stepDamage(s,traffic=[]){
  const d=s.siteDamage;
  if(!d)return;
  if(s.pendingWrecks?.length){
    // Process at most four shocks per frame. A neighbouring wreck or
    // dispenser can ignite the next one without blocking the tablet UI.
    for(const blast of takeFires(s)){
      const {x,z,radius}=blast;
      (s.blastVictims??=[]).push(blast);
      damageArea(s,x,z,radius,79);
      damageVehicles(s,x,z,radius,79,traffic);
      strikePump(s,x,z,110,traffic,3.6);
      if(s.blastGrace>s.time)s.health=Math.max(s.health,1);
      if(s.inCar&&Math.hypot(s.x-x,s.z-z)<radius)s.rideImpact={at:s.time,force:.95,side:Math.sign(x-s.x)};
      s.saveDue=true;
    }
  }
  if(d.pending&&s.time>=d.pending.until){
    const p=buildingFor(d.pending.id);
    d.pending=null;s.saveDue=true;
    if(allowed(s,p)&&s.rating==='brutal'&&!s.jail&&!s.defeat&&!s.arrest&&s.interior!==p.id&&s.onRoof!==p.id)destroy(s,p,traffic);
  }
  for(const id in d.closed)if(s.time>=d.closed[id].until)rebuild(s,id);
}
