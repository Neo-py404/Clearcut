// A local, interruptible walk in Tannenwald. No new global simulation tick.
// Animal position is sampled from the world clock by the view and the sight.
import { terrainHeight } from './island.mjs';
import { changeTrust } from './social-credit.mjs';
import { groundFits,updateClock } from './habitat.mjs';
import { bell,butcher,dens,mast,ranger } from './pinewood-sites.mjs';

const byId=new Map(dens.map(d=>[d.id,d]));
const rescue=dens.find(d=>d.rescue);
const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const clamp=(v,max)=>Number.isFinite(v)?Math.max(0,Math.min(max,v)):0;
const index=(v,max)=>Math.floor(clamp(v,max));
const active=s=>s.rating==='brutal' && (!s.film||s.film.scene==='free');
const writable=s=>!s.film||['free','shift'].includes(s.film.scene);
const isWild=d=>d&&!d.rescue;
const nearby=(s,margin=0)=>s.x>=523-margin&&s.x<=651+margin&&s.z>=282-margin&&s.z<=446+margin;
const names=['links','Mitte','rechts'];
export const chimes=[1,0,2];
const code='Mitte · links · rechts';
const DEN_RECOVERY=180;

export function loadPinewood(raw,time=0) {
  const step=index(raw?.step,5),caught=byId.get(raw?.bag?.id),fell=byId.get(raw?.fall?.id);
  const kind=raw?.bag?.kind;
  const bag=isWild(caught)&&(kind==='meat'||kind==='photo') ? {id:caught.id,kind}:null;
  const fall=isWild(fell)&&!bag&&Number.isFinite(raw.fall.at)&&raw.fall.at+DEN_RECOVERY>time?
    {id:fell.id,at:clamp(raw.fall.at,time)}:null;
  const records={},cool={},album=[];
  for(const d of dens)if(!d.rescue){
    const again=raw?.records?.[d.id],pause=raw?.cool?.[d.id];
    if(Number.isFinite(pause)&&pause>time)cool[d.id]=Math.min(time+70,pause);
    if(Number.isFinite(again)&&again>time)records[d.id]=Math.min(time+DEN_RECOVERY,again);
    if(Array.isArray(raw?.album)&&raw.album.includes(d.id))album.push(d.id);
  }
  return {step,dial:step===2?index(raw.dial,2):0,bag,fall,records,cool,album};
}
export function savePinewood(s) {
  const data=loadPinewood(s.pinewood,s.time);
  if(s.rating!=='brutal'){
    data.fall=null;
    if(data.bag?.kind==='meat')data.bag=null;
  }
  return data;
}

const herds=new WeakMap();
function grazing(d,time,a){
  const k=d.x*.77+d.z*.56;
  const phase=time*(d.kind==='boar'?.51:.38)+k;
  const drift=Math.sin(phase);
  a.x=d.x+d.reach*drift;
  a.z=d.z+d.reach*.28*Math.cos(phase*1.1);
  a.y=terrainHeight(a.x,a.z);
  const dx=Math.cos(phase),dz=-.31*Math.sin(phase*1.1);
  a.heading=d.rescue?-.47:Math.atan2(dx,dz);
  a.speed=d.reach*Math.hypot(dx,dz)*.41;
  a.stride=time*(d.kind==='boar'?8.1:6.2)+k;
  return a;
}
function fallen(s) {
  const f=s.pinewood.fall;
  return f&&s.rating==='brutal'&&f.at+DEN_RECOVERY>s.time ? f:null;
}
export function forestHerd(s,range=0){
  if(!s.pinewood||s.interior||!nearby(s,range))return null;
  let herd=herds.get(s);
  if(!herd){
    herd=dens.map(den=>({id:'wild:'+den.id,name:den.name,den,visible:false,animal:true,wildlife:true}));
    herds.set(s,herd);
  }
  const fall=fallen(s),p=s.pinewood;
  for(const a of herd){
    const d=a.den;
    a.down=fall?.id===d.id;
    a.visible=d.rescue?p.step===3:a.down||!(p.records[d.id]>s.time);
    if(!a.visible)continue;
    grazing(d,a.down?fall.at:s.time,a);
    a.age=a.down?s.time-fall.at:0;
  }
  return herd;
}

// Wildlife uses the same reticle, bystander obstruction and ammunition as
// other shots. One load at a time. A wounded animal never respawns on save.
export const wildlifeRange=s=>s.scoped?190:s.aiming?69:44;
export function huntingTargets(s,range){
  if(!active(s)||!s.pinewood||s.inCar||s.pinewood.bag||fallen(s))return null;
  const sight=Math.min(range,wildlifeRange(s));
  return forestHerd(s,sight)?.filter(a=>a.visible&&!a.down&&!a.den.rescue&&gap(s,a)<sight);
}
function signal(s,id,point){
  s.pinewood.cue={id,at:s.time,x:point.x,z:point.z};
}
function notice(s,text,speaker='Forstwache'){
  s.events?.push({type:'notification',speaker,text});
}
function clearMarker(s){
  if(s.journal?.waypoint?.id?.startsWith('pine:'))s.journal.waypoint=null;
}
export function claimShot(s,target){
  if(!active(s)||!target?.wildlife||!target.visible||target.down||!isWild(target.den)||
    !s.pinewood||s.pinewood.bag||fallen(s))return false;
  const d=target.den;
  s.pinewood.fall={id:d.id,at:s.time};
  s.pinewood.records[d.id]=s.time+DEN_RECOVERY;
  s.shot.blood=true;
  s.shot.hitHeight=d.height*.62;
  s.saveDue=true;
  clearMarker(s);
  notice(s,d.name+' · Wild aufnehmen und zu Fink bringen.');
  return true;
}

function goal(point,label,progress='',radius=2.4){
  return {id:point.id??'pine:rescue',kind:'forest',name:point.name,x:point.x,z:point.z,label,progress,radius};
}
export function pineObjective(s) {
  const p=s.pinewood;
  if(!p||!writable(s))return null;
  const f=fallen(s);
  if(f){
    const d=byId.get(f.id);
    return goal(grazing(d,f.at,{id:'pine:collect',name:d.name}),'Wild aufnehmen','',2);
  }
  if(p.bag){
    const d=byId.get(p.bag.id);
    if(p.bag.kind==='photo')return goal(ranger.point,'Foto abgeben · $'+d.photo);
    if(s.rating==='brutal')return goal(butcher.point,'Wild verkaufen · $'+d.meat);
  }
  switch(p.step){
    case 1:return goal(bell.point,'Glocke läuten','1/4');
    case 2:return goal(mast.point,'Funktaste · '+names[chimes[p.dial]],(p.dial+1)+'/3');
    case 3:return goal({...rescue,id:'pine:rescue'},'Leuchtendes Halsband lösen','3/4');
    case 4:return goal(ranger.point,'Sender abgeben','4/4');
    default:return null;
  }
}
function atPorch(s,h){
  const depth=(s.z-h.z)*h.facing;
  return depth>-.42 && depth<4.8 && Math.abs(s.x-h.x)<2.04;
}
function offer(id,label,detail,point,alternate){
  return {id:'pine:'+id,label,detail,x:point.x,z:point.z,...(alternate?{alternate}:{})};
}
function photoLine(s,d) {
  const steps=Math.ceil(gap(s,d)*2.6);
  const start=terrainHeight(s.x,s.z)+1.55,end=d.y+d.den.height*.66;
  for(let i=1;i<steps;i++){
    const t=i/steps,x=s.x+(d.x-s.x)*t,z=s.z+(d.z-s.z)*t;
    const y=start+(end-start)*t-terrainHeight(x,z);
    if(y<.12||!groundFits(s,x,z,.085,y))return false;
  }
  return true;
}
function notes(s){
  return chimes.map((ch,i)=>(i<s.pinewood.dial?'✓ ':'')+names[ch]).join(' · ');
}
export function pineAction(s) {
  const p=s.pinewood;
  if(!p||!nearby(s)||!writable(s)||s.interior||s.inCar||s.seat||s.swimming||s.jumpAge||s.onRoof||
     s.defeat||s.onTrain||s.jail||s.climb||s.crossing||s.carrying||s.arrest)return null;
  const loaded=p.bag?.kind==='meat'&&s.rating==='brutal';
  if(atPorch(s,butcher)){
    if(loaded){
      const d=byId.get(p.bag.id);
      return offer('sell','Wild verkaufen · $'+d.meat,d.name,butcher.point);
    }
    return offer('ask',s.rating==='brutal'?'Nach Wild fragen':'Fototipp holen','Metzgerei Fink',butcher.point);
  }
  if(atPorch(s,ranger)){
    if(p.bag?.kind==='photo'){
      const d=byId.get(p.bag.id);
      return offer('print','Foto abgeben · $'+d.photo,d.name,ranger.point);
    }
    if(!p.step&&!p.bag&&!fallen(s)&&!s.stars){
      const dark=s.night&&s.hour<5||s.hour>=20;
      return offer('start',dark?'Drei Klopfer':'Nachtwache starten',
        dark?'Nachtbuch öffnen':'Bis 21 Uhr warten',ranger.point);
    }
    if(p.step===4)return offer('finish','Sender abgeben · $180','Drei Klopfer',ranger.point);
    return offer('trail','Wildwechsel suchen','Forstwache · '+p.album.length+'/7 Fotos',ranger.point);
  }
  if(atPorch(s,bell)){
    return p.step===1||p.step===2?offer('ring','Glocke läuten','Drei Klopfer',bell.point):
      offer('log','Kerbe lesen','Glockenhütte',bell.point);
  }
  if(atPorch(s,mast)){
    if(p.step!==2)return offer('log','Kerbe lesen','Funkhütte',mast.point);
    // Facing the south porch the player's left corresponds to negative X.
    const pad=s.x<mast.x-.65?0:s.x>mast.x+.65?2:1;
    return offer('key:'+pad,'Funktaste · '+names[pad],notes(s),{x:mast.x+(pad-1)*1.35,z:mast.z+1.12});
  }
  const herd=forestHerd(s);
  for(const d of herd){
    if(!d.visible)continue;
    const distance=gap(s,d);
    if(d.down && distance<2.22&&d.age>=.62)return offer('collect','Wild aufnehmen',d.name,d);
    if(d.den.rescue && distance<2.22)return offer('free','Halsband lösen',d.name,d);
  }
  if(p.bag||fallen(s)||s.aiming||s.time-s.lastShot<1||p.step>0&&p.step<5)return null;
  const best=herd.find(a=>a.visible&&!a.den.rescue&&!a.down&&!(p.cool[a.den.id]>s.time)&&gap(s,a)<6.6&&photoLine(s,a));
  return best?{...offer('photo:'+best.den.id,'Tierfoto · $'+best.den.photo,best.name,best),lift:best.den.height*.65}:null;
}

function guide(s,point){
  if(s.journal)s.journal.waypoint={...point,label:point.name};
}
function sighting(s) {
  const herd=forestHerd(s),p=s.pinewood;
  const avail=d=>d.visible&&!d.den.rescue&&!d.down&&!(p.cool?.[d.den.id]>s.time);
  const a=herd.find(d=>avail(d)&&!p.album.includes(d.den.id))||herd.find(avail);
  if(!a)return notice(s,'Die Lichtung ist leer. Versuch es in drei Minuten wieder.');
  guide(s,{id:'pine:view',name:a.name+' · Wildwechsel',x:a.den.x,z:a.den.z});
  notice(s,a.name+' · Nah ran fürs Foto.'+(s.rating==='brutal'?' Fink kauft Wild.':''));
}

export function usePinewood(s,id){
  const current=pineAction(s);
  if(!current||current.id!==id)return false;
  const p=s.pinewood;
  clearMarker(s);
  if(id==='pine:ask'||id==='pine:trail'){
    if(p.bag||fallen(s))notice(s,p.bag?.kind==='photo'?'Dein Foto gehört zur Forstwache.':'Bring das Wild an Finks Theke.');
    else if(p.step>0&&p.step<5)notice(s,pineObjective(s).label);
    else sighting(s);
  }else if(id==='pine:log'){
    if(!p.step)guide(s,ranger.point);
    notice(s,p.step===5?'Seit der Rettung ist es still.':p.step?pineObjective(s).label:'Drei Kerben. Das Nachtbuch liegt in der Forstwache.');
  }else if(id==='pine:start'){
    if(!s.night||s.hour>=5&&s.hour<20){
      s.clockOffset+=21-s.hour;
      updateClock(s);
    }
    p.step=1;
    signal(s,'knock',ranger);
    notice(s,'Drei Schläge. Seit Tagen ist die rote Hütte leer.');
  }else if(id==='pine:ring'){
    p.step=2;p.dial=0;
    signal(s,'ring',bell);
    notice(s,'Antwort vom Funkmast. '+code+'.');
  }else if(id.startsWith('pine:key:')){
    const key=Number(id.slice(-1));
    if(key!==chimes[p.dial]){
      p.dial=0;
      signal(s,'static',mast);
      notice(s,'Nur Rauschen. Geh zur Mitte und probier es nochmal.');
    }else if(++p.dial===3){
      p.step=3;p.dial=0;
      signal(s,'found',mast);
      notice(s,'Signal gefunden. Etwas bewegt sich im Tal.');
    }else{
      signal(s,'key'+key,mast);
      notice(s,'Nächste Taste · '+names[chimes[p.dial]]);
    }
  }else if(id==='pine:free'){
    p.step=4;signal(s,'release',rescue);
    notice(s,'Ein defekter Sender. Bring ihn zur Forstwache.');
  }else if(id==='pine:finish'){
    p.step=5;s.money+=180;
    const trust=changeTrust(s,5);
    signal(s,'reward',ranger);
    notice(s,'Der weisse Hirsch ist frei. +$180'+(trust?' · +'+trust+' Social Credits':''));
  }else if(id.startsWith('pine:photo:')){
    const d=byId.get(id.slice(11));
    p.bag={id:d.id,kind:'photo'};
    p.cool[d.id]=s.time+70;
    signal(s,'camera',d);
    notice(s,d.name+' im Bild · zur Forstwache.');
  }else if(id==='pine:print'){
    const d=byId.get(p.bag.id);
    p.bag=null;
    const novel=!p.album.includes(d.id);
    if(novel)p.album.push(d.id);
    const complete=novel&&p.album.length===dens.length-1;
    const amount=d.photo+(complete?120:0);
    s.money+=amount;
    if(novel)changeTrust(s,complete?3:1);
    signal(s,'reward',ranger);
    notice(s,(complete?'Waldalbum voll':'Waldalbum · '+p.album.length+'/7')+' · +$'+amount);
  }else if(id==='pine:collect'){
    p.bag={id:p.fall.id,kind:'meat'};p.fall=null;
    signal(s,'pickup',s);
    notice(s,'Wild verpackt · Metzgerei Fink.');
  }else if(id==='pine:sell'){
    const den=byId.get(p.bag.id);
    p.bag=null;s.money+=den.meat;
    signal(s,'reward',butcher);
    notice(s,den.name+' verkauft · +$'+den.meat,'Fink');
  }else return false;
  s.saveDue=true;
  return true;
}
