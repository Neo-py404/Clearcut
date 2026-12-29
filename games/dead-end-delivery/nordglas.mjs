// Westkai, chapter 7. A player can put the case down and resume after a
// job, custody, crossing, or reload. No scripted change to player position.
import { buildingFor } from './map.mjs';
import { storyInsert } from './story-player.mjs';
import { changeTrust } from './social-credit.mjs';

export const nordId='b:licht:-12:-2:0';
// The gold window is played standing still. Keep the entire usable disc
// clear of both traffic lanes, including the corner of the crosswalk.
export const lookout={x:-651,z:-189};
export const seal={x:-702.33,z:-105.78};
export const nordCalls=[
  {id:'storm-order',who:'Kira',name:'Sturmvogel',text:'Deine Mahnung ist gefälscht. Am Flugfeld liegt ein Beweisband. Hol es, bevor die Spur kalt wird.'},
  {id:'nord-order',who:'Kira',name:'Nordglas',text:'Die Firma auf dem Band heisst Nordglas. Sie hat die Häuser leergekauft. Hol das Mietregister in Lichtbrück.'}
];
export const nordLines=[
  ['Milo','Wohnung 101. Und die anderen zwölf Adressen. Alle mit der gleichen Unterschrift.'],
  ['Kira','Die Stadt hat den Turm gesperrt. Schick die Nachtschicht raus. Der Aufzug ist hinten.'],
  ['Kira','Geh zur gelben Markierung am Kran. Von dort hast du den ganzen Turm im Blick.'],
  ['Kira','Alle sind draussen. Du entscheidest, wann der Turm fällt.'],
  ['Milo','Ein Konzern weniger. Das Original liegt unter dem goldenen Schild.'],
  ['Kira','Dreizehn Wohnungen. Wir haben die Verträge. Deine nächste Miete geht an einen echten Vermieter.']
];
const gap=(s,p)=>Math.hypot(s.x-p.x,s.z-p.z);
const mark=(x,z,label,detail='Nordglas · Lichtbrück')=>({x,z,label,detail,name:label,nord:true});
const desk=mark(-3.42,.20,'Mietregister sichern','Empfang · Kopie 13');
const lift=mark(0,5.12,'Nachtschicht warnen','Sprechanlage am Lift');
const station=mark(lookout.x,lookout.z,'Zur Aussichtsmarke','Am Kran · Gelber Ring');
const evidence=mark(seal.x,seal.z-2.72,'Originale bergen','Vor dem goldenen N');
const inLobby=s=>s.interior===nordId&&s.unit==='lobby';
const ready=s=>s.rating==='brutal'&&s.film?.scene==='free'&&!s.jail&&!s.arrest&&
  !s.emergency&&!s.defeat&&!s.profession?.active&&!s.crossing&&!s.onTrain&&!s.busRide&&
  !s.swing&&!s.onRoof&&!s.voyage?.active&&!s.downhill&&!s.parkRound&&!s.ferry;
const channelOpen=s=>ready(s)&&!s.pizzaTarget&&!s.courierTarget&&!s.city?.job&&!s.activities?.active&&
  !(s.careers?.active&&!s.careers.active.paused)&&!(s.coast?.active&&!s.coast.active.paused)&&
  s.trialIndex==null&&!s.journeys?.active&&!s.walks?.active;

export function nextOrder(s){
  if(!s.profession?.role||s.nordglas?.stage||s.branches?.phase||!channelOpen(s))return '';
  if(s.profession.stormDone)return 'nord-order';
  return Object.values(s.profession.cleared||{}).some(Boolean)?'storm-order':'';
}
export function takeOrder(s){
  if(nextOrder(s)!=='nord-order'||s.apartments?.includes(nordId))return false;
  s.nordglas={stage:1,beat:0,until:0};
  s.journal.waypoint=null;
  s.saveDue=true;
  return true;
}
function collapse(s,now){
  const tower=buildingFor(nordId),d=s.siteDamage;
  if(!tower||!d)return;
  if(d.pending?.id===nordId)d.pending=null;
  d.closed[nordId]={id:nordId,x:tower.x,z:tower.z,at:now?s.time:-Infinity,
    stage:0,until:Infinity,memorial:true};
  d.revision++;
  s.construction.revision++;
}
export function restoreNordglas(s,record){
  if(!s.profession?.stormDone||!record||s.apartments?.includes(nordId)||
      !Number.isInteger(record.stage)||record.stage<1||record.stage>6)return;
  const stage=record.stage;
  const beat=stage===4&&record.beat===1?1:0;
  const wait=stage===3&&Number.isFinite(record.left)?Math.max(0,Math.min(32,record.left)):0;
  s.nordglas={stage,beat,until:s.time+wait};
  if(stage>=5)collapse(s,false);
}
export function saveNordglas(s){
  const n=s.nordglas;
  if(n)return {stage:n.stage,beat:n.beat,left:Math.max(0,n.until-s.time)};
}
const exterior=s=>!s.interior&&!s.swimming&&!s.onRoof;
export function nordGoal(s){
  const n=s.nordglas;
  if(!n||n.stage>=6||!ready(s))return null;
  if(n.stage<3){
    if(inLobby(s))return {...(n.stage===1?desk:lift),inside:true,action:'nord:'+n.stage};
    const b=buildingFor(nordId);
    return {...b.door,label:'Nordglas · Empfang',name:'Nordglas · Eingang',nord:true};
  }
  if(n.stage===5)return evidence;
  if(n.stage===4)return {...station,label:'Signal auf Gold · '+n.beat+'/2'};
  return {...station,label:n.until>s.time?'Räumung · '+Math.ceil(n.until-s.time)+' s':'Gelbe Aussichtsmarke'};
}
export function nordAction(s){
  const n=s.nordglas;
  if(!n||n.stage>=6||s.inCar||s.seat||s.climb||s.construction?.operating||!ready(s))return null;
  if(n.stage<3?!inLobby(s):!exterior(s))return null;
  const goal=nordGoal(s);
  if(!goal||gap(s,goal)>(n.stage===5?2.45:1.99))return null;
  const id='nord:'+n.stage;
  if(n.stage===3)return {...goal,id,disabled:n.until>s.time,
    label:n.until>s.time?'Räumung · '+Math.ceil(n.until-s.time)+' s':'Turm prüfen',detail:'Alle draussen?'};
  if(n.stage===4)return {...goal,id,radio:true,label:'Signal auf Gold · '+n.beat+'/2',
    detail:n.beat?'Turm freigeben':'Signal bestätigen',meter:.5+.5*Math.sin((s.time-n.until)*2.2),
    target:n.beat?.26:.72,tolerance:.19,disabled:n.until>s.time};
  return {...goal,id};
}
export function useNordglas(s,id){
  const a=nordAction(s),n=s.nordglas;
  if(!a||a.disabled||a.id!==id||s.storyClip)return false;
  function speak(i){
    const [speaker,text]=nordLines[i];
    s.events.push({type:'subtitle',speaker,text});
  }
  s.saveDue=true;
  s.gesture={pose:n.stage===4?'receiver':'repair',at:s.time};
  s.journal.waypoint=null;
  switch(n.stage){
    case 1:speak(0);speak(1);break;
    case 2:n.until=s.time+32;speak(2);break;
    case 3:n.until=s.time;speak(3);break;
    case 4:{
      if(Math.abs(a.meter-a.target)>a.tolerance){
        s.events.push({type:'notification',text:'Signal verpasst · Im goldenen Feld tippen'});
        return false;
      }
      if(!n.beat){
        n.beat=1;n.until=s.time+.35;
        return true;
      }
      s.aiming=s.scoped=false;
      s.speed=0;
      collapse(s,true);
      storyInsert(s,'nordglas');
      break;
    }
    case 5:
      s.money+=430;
      if(s.city)s.city.workAt=s.time+14;
      changeTrust(s,12,'Dreizehn Mietverträge gerettet');
      speak(5);
      break;
  }
  n.stage++;
  n.beat=0;
  return true;
}
export function nordStep(s){
  const n=s.nordglas;
  if(!n||n.stage>=6)return;
  if(n.stage===5&&!n.notified&&!s.storyClip&&s.time-(s.siteDamage?.closed?.[nordId]?.at??-Infinity)>1.25){
    n.notified=true;
    if(Number.isFinite(s.siteDamage.closed[nordId].at)){
      const [speaker,text]=nordLines[4];
      s.events.push({type:'subtitle',speaker,text});
    }
  }
}
