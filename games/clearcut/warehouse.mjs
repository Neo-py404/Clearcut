// Story encounter in the actual Kanalhof room. No ambient tenants or cloned
// second play space. Coordinates use the room's entrance as the local origin.
import { injureHero } from './injuries.mjs';
import { dodgingShot } from './focus.mjs';
import { roomLayout } from './premises.mjs';
import { recordDispatch, storyInsert } from './story-player.mjs';
import { reportIncident } from './living.mjs';
import { cut } from './moments.mjs';

export const refuge='b:-3:1:1';
export const doorZ=roomLayout(refuge,'').exit.z;
export const lineZ=doorZ+3.97;
const squad=['Levin','Dana'];
const clip=v=>Math.max(0,Math.min(v,1));
export const atWarehouse=s=>s.interior===refuge && !s.jail;
export const holdingDoor=s=>atWarehouse(s)&&['stand','raid'].includes(s.film?.scene);
const elapsed=s=>s.time-s.film.raid.at;
const notice=(s,text,speaker='Milo')=>s.events.push({type:'subtitle',text,speaker});
export const gateWidth=3.08,gateHeight=2.73,gateTravel=3.34;
// The clock stops under both films. Only the initial entry moves the leaf.
// The second officer has an independent clock and never recloses the gate.
export function shutterProgress(s){
  if(!atWarehouse(s))return 0;
  if(s.warehouseAfter||s.film?.scene==='home')return 1;
  const r=s.film?.raid;
  if(!r||s.film.scene!=='raid')return 0;
  if(r.hits)return 1;
  const t=clip((elapsed(s)-.13)/.695);
  return t*t*(3-2*t);
}
export const openingDoor=s=>shutterProgress(s)>0;

export function loadRaid(data,time) {
  if(!data)return null;
  const hits=Number.isInteger(data.hits)?Math.max(0,Math.min(2,data.hits)):0;
  const drops=Array.isArray(data.drops)?data.drops.slice(0,hits).map(clipWalk=>Number.isFinite(clipWalk)?clip(clipWalk):1):[];
  return {hits,drops,at:Number.isFinite(data.at)?Math.max(0,Math.min(time,data.at)):time,
    warned:data.warned===true,fired:data.fired===true};
}

function officer(s,index,down) {
  const age=elapsed(s);
  const walk=down?(s.film.raid.drops?.[index]??1):clip((age-.86)/1.84);
  const side=index===0?-1:1;
  const fallAge=down?age+(s.film.raid.hits-index-1)*4:0;
  const slip=clip((fallAge-.14)/.6),settled=slip*slip*(3-2*slip);
  const x=side*(.065+walk*walk*.96+settled*(1-walk)*.411);
  const z=doorZ-.55+walk*1.76+settled*(1-walk)*(.22+index*.206);
  const firedAt=s.film.raid.shotAt;
  const firing=!down&&Number.isFinite(firedAt)&&s.time-firedAt<.36;
  return {id:'kanal-'+index,name:squad[index],kind:'police',role:'Streife',variant:index?5:2,
    visible:true,adult:true,interior:refuge,unit:'',y:.05,x,z,raidOfficer:true,
    heading:down?-side*(.194+.43*walk):Math.atan2(s.x-x,s.z-z),
    emotion:down?'tired':'angry',emotionAge:Math.max(0,age-.86),
    pose:down?'down':walk<1?'run':firing?'shoot':'aim',speed:walk<1?2.8:0,
    injuredAt:down?s.time-Math.max(0,fallAge):undefined,
    gameGear:down?'none':'pistol'};
}
export function warehouseCast(s) {
  if(!atWarehouse(s)){
    if(s.warehouseAfter)delete s.warehouseAfter;
    return null;
  }
  s.customCast=true;
  if(s.warehouseAfter)return s.warehouseAfter;
  if(s.film.scene==='hideout') {
    // Keep the same actors throughout the exchange so a conversation or
    // a gesture never loses its target on the next simulation tick.
    if(!s.canalCrew)s.canalCrew=[
      ['kira-garage','Kira',0,3.22,6,'talk'],
      ['tobi-garage','Tobi',-3.1,1.51,1,'phone'],
      ['canal-driver','Mara',3.04,1.87,4,'read']
    ].map(([id,name,x,z,variant,pose])=>({id,name,x,z,y:.04,variant,pose,adult:true,kind:'person',
      interior:refuge,unit:'',role:'Kanalhof',visible:true,storyActor:true,personality:'aufmerksam',
      heading:Math.atan2(-x,.12-z),emotion:'neutral',emotionAge:0,speed:0}));
    return s.canalCrew;
  }
  if(s.canalCrew)delete s.canalCrew;
  if(s.film.scene!=='raid'||!s.film.raid)return [];
  const {hits}=s.film.raid;
  const actors=squad.slice(0,hits).map((_,i)=>officer(s,i,true));
  if(hits<2 && elapsed(s)>=.86 && shutterProgress(s)===1)actors.push(officer(s,hits,false));
  return actors;
}

export function guardPoint(s) {
  if(s.film.scene==='stand')return {x:0,z:lineZ,radius:1.18,label:'Stellung beziehen',detail:'Zur gelben Linie · Pistole bereithalten'};
  const hits=s.film.raid?.hits||0;
  if(hits<2&&!s.life.ammo)
    return {x:0,z:lineZ,radius:2.08,label:'Ersatzmagazin nehmen',detail:'Gelbe Linie · Pistole'};
  const label=hits===2?'Tür frei':!s.aiming||s.life.item!=='pistol'?'Pistole ziehen':elapsed(s)<.86?'An der Tür bleiben':'Streife an der Tür · '+hits+'/2';
  const jump=s.autoFocus!==false&&!s.jumpAge&&!(s.focusUntil>s.time);
  const detail=!s.aiming?'Taste 1 oder Pistole antippen':jump?'Springen für Zeitlupe':'Selbst zielen und schiessen';
  return {x:0,z:doorZ,markerOnly:true,label,detail:hits===2?'Gleich raus hier!':detail};
}
export function takePosition(s) {
  if(!atWarehouse(s)||s.rating!=='brutal')return false;
  const first=s.film.scene==='stand';
  if(!first&&(s.film.scene!=='raid'||s.life.ammo))return false;
  s.life.unlocked=true;
  s.life.pistol=1;
  s.life.item='pistol';
  s.life.ammo=Math.max(first?8:4,s.life.ammo);
  s.aiming=true;
  s.scoped=false;
  s.speed=0;
  s.saveDue=true;
  if(first) {
    s.heading=Math.atan2(-s.x,doorZ-s.z);
    s.film.raid={hits:0,drops:[],at:s.time,warned:false,fired:false};
    storyInsert(s,'knock');
  }else cut(s,'supply');
  return true;
}
export function respondToShot(s,actor) {
  if(!holdingDoor(s))return false;
  const raid=s.film.raid;
  if(!actor?.raidOfficer||!raid||s.film.scene!=='raid')return true;
  if(s.life.item!=='pistol') {
    s.events.push({type:'notification',text:'Für diese Begegnung brauchst du die Pistole.'});
    return true;
  }
  if(actor.id!=='kanal-'+raid.hits||shutterProgress(s)<1||elapsed(s)<.86)return true;
  raid.drops[raid.hits]=clip((elapsed(s)-.86)/1.84);
  delete raid.shotAt;
  // The next silhouette steps in sooner on an airborne hit. There is still
  // a second manual shot to make.
  const overlap=s.leap&&raid.hits===0 ? .628 : 0;
  Object.assign(raid,{hits:raid.hits+1,at:s.time-overlap,warned:false,fired:false});
  actor.pose='down';
  actor.injuredAt=s.time;
  s.film.bloodless=false;
  s.saveDue=true;
  reportIncident(s,actor.name,'Einsatz im Kanalhof',3);
  notice(s,raid.hits===1?'Noch einer!':
    s.leap?.hits===1?'Scheisse. Zwei auf einen Sprung.':'Das waren beide.');
  return true;
}

// Let the player move and shoot throughout. The responder can wound or detain
// a player who hesitates. No automatic hits or victories for the player.
export function stepRaid(s) {
  const raid=s.film.raid;
  if(!raid||s.film.scene!=='raid'||!atWarehouse(s)||s.arrest||s.detained||s.defeat)return false;
  const age=elapsed(s);
  if(raid.hits===2)return age>=1.46;
  if(age>=3.45&&!raid.warned) {
    raid.warned=true;
    notice(s,'Waffe weg! Letzte Warnung.',squad[raid.hits]);
  }
  const easy=s.difficulty==='easy',hard=s.difficulty==='hard';
  if(age>=(easy?8.1:hard?4.85:6.35)&&!raid.fired) {
    raid.fired=true;
    raid.shotAt=s.time;
    const a=officer(s,raid.hits,false);
    const dodge=dodgingShot(s)||easy&&Math.abs(s.speed)>2.5;
    const cover=Math.abs(s.x)>4.12||dodge;
    const damage=easy?13:hard?32:24;
    s.shot={x:a.x,z:a.z,heading:a.heading,at:s.time,interior:refuge,unit:s.unit,
      hit:cover?null:{x:s.x,z:s.z},blood:!cover,hitId:cover?undefined:'hero'};
    if(!cover){
      s.health=Math.max(0,s.health-damage);
      injureHero(s,'arm',12);
    }
    s.events.push({type:'notification',text:dodge?'Knapp ausgewichen!':cover?'Am Regal abgeprallt!':'Getroffen · −'+damage+' Leben'});
    s.saveDue=true;
  }
  if(age>=(easy?15:hard?9:11)&&s.health>0) {
    s.detained=true;
    s.custodyLevel=3;
    s.arrestingOfficer=officer(s,raid.hits,false);
    s.aiming=false;
  }
  return false;
}
export function finishRaid(s) {
  if(s.film.raid?.hits===2)recordDispatch(s,'silence');
  s.warehouseAfter=warehouseCast(s);
  s.aiming=s.scoped=false;
  s.life.item='none';
  s.film.raid=null;
  s.film.lesson='home';
  s.stars=2;
  s.attentionFadesAt=s.time+26;
  s.police.caseSince=s.time;
  s.police.noMoreQuestions=true;
  reportIncident(s,'Leitstelle','Verstärkung am Kanalhof',3);
}
