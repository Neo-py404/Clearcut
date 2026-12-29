import { buildingFor, entranceFor, HOME_ID } from './map.mjs';
import { sites, placeInside, roomLayout, myRoom } from './premises.mjs';
import { updateClock } from './habitat.mjs';
import { filmHistory, recordDispatch, storyInsert } from './story-player.mjs';
import { cut } from './moments.mjs';
import {inverObjective,readInver,inverTotal,atInver,canCatchUp} from './inver.mjs';
import { refuge, atWarehouse, loadRaid, guardPoint, takePosition, stepRaid, finishRaid } from './warehouse.mjs';

const validScenes = ['free', 'fuse', 'shift', 'ward', 'letter', 'promise', 'bag', 'counter', 'till', 'unlocked', 'vault', 'return', 'leave', 'service', 'evade', 'hideout', 'shelter', 'stand', 'raid', 'home', 'inver', 'landing', 'profession', 'dealer', 'pay', 'end'];
// These checkpoint names also exist in older slots. The opening always
// takes place at the kitchen table of the player's own home.
const openingFlat = ['ward', 'letter', 'promise'];
const apartment = 'suite:1:1';
const desk = roomLayout(HOME_ID,apartment).fixtures.find(f=>f.kind==='table');
const startInFlat = s => placeInside(s,HOME_ID,apartment,{x:desk.x,z:1.78,heading:Math.PI});
const bank = ['bag', 'counter', 'till', 'fuse', 'unlocked', 'vault', 'return', 'leave', 'service'];
const garage = 'b:-1:0:landmark';
// Kira settles one direct ride per checkpoint if Milo lost the cash. Never
// issue a transferable balance or burn the offer on a blocked doorway.
export function coveredRide(s) {
  const f=s.film;
  if (!f || f.usedRide===f.scene || (!f.lostBag && !f.handed)) return null;
  if (f.scene==='hideout') return garage;
  if (f.scene==='shelter') return refuge;
  if (f.scene==='home') return HOME_ID;
  return null;
}
const bundles = [70,85,90];
const collection = ['Bündel nehmen','Geld einpacken','Tasche schultern'];
export const packingTime=1.25;
const bankCast=['banker','client','concierge'];
// These times belong to the simulation. Pausing the game pauses the gesture too.
export const maskProgress=s=>s.film.scene==='bag' && Number.isFinite(s.film.maskAt) ?
  between((s.time-s.film.maskAt)/1.45,0,1) : 1;
const responseTime=f=>f.bloodless?36:f.bankHits?.length?14-2*f.bankHits.length:16;
const hasLoot=s=>!!(s.film.code || s.film.blast || s.film.keycard);
const moneyPoints=roomLayout(sites.bank,'vault').fixtures.filter(f=>f.tag==='money');
const pickedUp=count=>bundles.slice(0,count).reduce((sum,n)=>sum+n,0);
const earlyExit=s=>s.film.bundles>0 && s.z<=-3.45;
const hideTasks=[
  [0,-2.45,'Rolltor schliessen','Vor der Hebebühne'],
  [6.76,-2,'Licht ausschalten','Beim Werkzeug'],
  [-5.05,4.17,'Funk abhören','Am Schreibtisch']
];
// A confiscated bag stays gone. Kira can pay the player for a separate
// shift, which uses the existing garage floor plan, HUD and timing bar.
const afterHours=[
  [6.41,-2,'Werkzeug nehmen','Rechts am Werkzeugwagen','collect'],
  [0,-1.47,'Hebebühne justieren','Im goldenen Feld drücken','repair'],
  [-5.05,4,'Auftrag abstempeln','Am Schreibtisch','stamp']
];
const workTask=f=>f.lostBag&&afterHours[f.workStep-1];
export function loseBag(s){
  if(s.film&&!s.film.handed&&s.film.bundles>0&&['evade','hideout'].includes(s.film.scene)){
    s.film.lostBag=true;
  }
}
const insideHideout=s=>s.interior===garage && !!s.stars && !s.jail && !s.detained && !s.arrest &&
  !s.defeat && !s.police.interview && !s.police.order;
// Both ways of opening the vault use the same door behind the teller.
const vaultGate = roomLayout(sites.bank,'bank').fixtures.find(f=>f.tag==='vault-gate');
const bankDoor = { x:vaultGate.x, z:vaultGate.z-vaultGate.d/2-.385 };
const teller = { x:0, z:2.73 };
const tellDistance = s => Math.hypot(s.x-2.16,s.z-3.9);
const canAskAgain = s => s.film.scene==='till' && !s.film.juriDown && tellDistance(s)<1.92 && s.x>1.05;
const canTakeCard = s => s.film.juriDown && !s.film.code && !s.film.keycard && s.z<2.85 &&
  Math.hypot(s.x-teller.x,s.z-teller.z)<2.2;
const home = s => s.interior===HOME_ID && myRoom(s);
const castMember=(s,id)=>s.extraPeople?.find(a=>a.id===id);
export const inWard = state => openingFlat.includes(state.film.scene);
export const inOpening = state => inWard(state) || bank.includes(state.film.scene);
export const lockedInScene = inOpening;
const between = (v, low, high) => Number.isFinite(v) ? Math.max(low, Math.min(high, v)) : low;
export const scenes = {
  ward: ['01', 'Sieben Dollar', 'Milo · Marktgasse 17', 'Schon drei Anrufe von der Hausverwaltung. Mein Handy liegt auf dem Küchentisch.'],
  letter: ['01', 'Letzte Mahnung', 'Vera · Hausverwaltung', 'Lies die rote Zeile. Morgen um acht brauche ich die Miete.'],
  promise: ['01', 'Die Entscheidung', 'Milo · Wohnung 101', 'Siebzehn Schichten. Und doch fehlen mir 173 Dollar. Mein Rucksack steht an der Tür.'],
  bag: ['02', 'Die Stadtbank', 'Milo · 38 Minuten später', 'Diesmal bin ich nicht wegen eines Kredits hier.'],
  counter: ['02', 'Vor Ladenschluss', 'Milo', 'Juri kennt mich seit der Schulzeit. Ausgerechnet er hat heute Spätschicht.'],
  till: ['02', 'Hinter dem Schalter', 'Juri', 'Der Weg zur runden Tür ist frei.'],
  fuse: ['02', 'In Deckung', 'Juri', 'Runter vom Schalter! Lauf zurück zum Eingang!'],
  unlocked: ['02', 'Grünes Licht', 'Milo', 'Die Tür ist auf. Sobald ich drin bin, geht der Alarm los.'],
  vault: ['02', 'Hinter Stahl', 'Milo', 'Links das erste Bündel, rechts das zweite. Die Tasche steht ganz hinten.'],
  return: ['02', 'Volle Tasche', 'Milo', 'Alles drin. Zurück in die Schalterhalle!'],
  leave: ['02', 'Kein Beleg', 'Milo', 'Geradeaus zur Glastür oder durch die grüne Personaltür?'],
  service: ['02', 'Schichtwechsel', 'Milo', 'Hinten ist die Westtür. Wenn der Alarm abläuft, ist die ganze Gasse voll Blaulicht.'],
  evade: ['03', 'Blaulicht', 'Nela · Nachricht', 'Die Streife sucht dich. Kira hat die Werkstatt West aufgelassen. Schliess dort das Rolltor oder tauch unterwegs unter.'],
  hideout: ['03', 'Unter dem Rolltor', 'Kira · Nachricht', 'Die Luft ist rein. Komm mit der Tasche zur Werkstatt West.'],
  shelter: ['03', 'Fünf Minuten', 'Kira', 'Sie haben das Kennzeichen. In fünf Minuten sind sie am Kanal. Versteck dich im Lager an der Kanalstrasse 10.'],
  stand: ['03', 'Allein am Kanal', 'Milo', 'Keiner hier. Schritte draussen. Ich gehe zur gelben Linie vor der Tür.'],
  raid: ['03', 'Drei Schläge', 'Milo', 'Zwei von der Streife. Pistole bereithalten und selbst zielen.'],
  home: ['04', 'Funkstille', 'Tobi · Nachricht', 'Kira bringt deinen Umschlag nach Hause. Hol ihn in Wohnung 101 an der Marktgasse 17.'],
  inver: ['04', 'Die Sperre von Inver', 'Tobi · Funk', 'Die Werft hinter Inver sucht Leute. Hol dein Auto aus der Heimgarage. Über die Westbrücke kommst du aus der Stadt.'],
  landing: ['04', 'Fester Boden', 'Tobi · Funk', 'Die Küstenstrasse bleibt dicht. Vergiss die Werft. Kira hat dir Stellen hier in Westkai rausgesucht. Schau in Wohnung 101 nach.'],
  profession: ['04', 'Der erste Auftrag', 'Milo', 'So kann es nicht weitergehen. Ich brauche Arbeit. Was will ich morgen machen?'],
  dealer: ['05', 'Unter den Gleisen', 'Nela · Nachricht', 'Am Schwarzmarkt gibt es Proviant und Ausrüstung. Leg die Miete zur Seite.'],
  pay: ['05', 'Der erste Schlüssel', 'Nela · Nachtmarkt', 'Überweis die 180 am Küchentisch. Wenn es nicht reicht, hat Sofia noch eine Schicht für dich.'],
  end: ['05', 'Der Schlüssel bleibt', 'Vera · Hausverwaltung', 'Die 180 sind da. Du kannst bleiben. Nächsten Monat bitte pünktlich.']
};
export function loadFilm(data, time) {
  const bankHits=bankCast.filter(id=>Array.isArray(data?.bankHits)&&data.bankHits.includes(id));
  return { scene: validScenes.includes(data?.scene) ? data.scene : 'free',
    reels:filmHistory(data?.reels),
    inver:readInver(data?.inver,data?.scene),
    raid:data?.scene==='raid'?loadRaid(data?.raid,time):null,
    since: between(data?.since, 0, time), bloodless: !bankHits.length && data?.bloodless !== false,
    bankHits,juriDown:bankHits.includes('banker'),keycard:bankHits.includes('banker')&&data?.keycard===true,
    packed:['water','meal'].includes(data?.packed)?data.packed:'',
    collectingAt:data?.scene==='vault'&&data.bundles<3&&Number.isFinite(data.collectingAt)?
      between(data.collectingAt,0,time):null,
    code: typeof data?.code==='string' && /^\d{4}$/.test(data.code) ? data.code : '',
    pushed:data?.pushed===true, blast:data?.blast===true, handed:data?.handed===true,
    lostBag:data?.lostBag===true,
    canalClosed:data?.scene==='home'&&(data.canalClosed===true||data.handed===true&&data.lesson==='home'),
    usedRide:['hideout','shelter','home'].includes(data?.usedRide)?data.usedRide:'',
    workStep:data?.lostBag===true?Math.floor(between(data?.workStep,0,4)):0,
    // The spare story prop is spent once, on one side of this same gate.
    retreatAt:data?.blast===true&&['leave','service','evade'].includes(data?.scene)?
      between(data?.retreatAt,0,time+5):0,
    viaSide:data?.viaSide===true, lookout:data?.lookout===true, warned:data?.warned===true, sawPatrol:data?.sawPatrol===true,
    exitRoute:['front','service'].includes(data?.exitRoute)?data.exitRoute:'',
    reassured:data?.reassured===true, cover:Math.floor(between(data?.cover,0,hideTasks.length)),
    entrusted:Math.floor(between(data?.entrusted,0,180)),
    hideBy:between(data?.hideBy,0,time+300),
    traced:data?.scene==='shelter' && data.traced===true,
    dispatchAt: between(data?.dispatchAt,0,time+36), bundles: Math.floor(between(data?.bundles,0,3)),
    lesson: ['home','drive','stop'].includes(data?.lesson) ? data.lesson : '',
    help: data?.help !== false, chosen: data?.chosen === 'care' ? 'care' : '' };
}
export function filmCue(state) {
  const cue = sceneCue(state.film,state.film.scene);
  if(state.film.scene==='inver'&&(state.film.inver?.foot||state.inCar))return null;
  if (!cue) return null;
  const age = state.time - state.film.since;
  return { chapter: cue[0], title: cue[1], speaker: cue[2], line: cue[3], age,
    wide: state.manualView!==state.film.scene && ['ward', 'bag', 'end'].includes(state.film.scene) && age < 3.7 };
}
function sceneCue(f,scene){
  if(scene==='hideout'&&f.lostBag)return ['03','Zweite Schicht','Kira · Nachricht','Die Tasche ist weg. Komm zur Werkstatt West. Ich habe Arbeit für dich.'];
  if(scene==='home'&&f.canalClosed)return ['04','Lager geräumt','Tobi · Nachricht',f.entrusted?
    'Die Polizei hat das Lager geräumt. Dein Umschlag liegt zu Hause. Geh in Wohnung 101.':
    'Die Polizei hat das Lager geräumt. Komm nach Hause. Wir finden Arbeit für dich.'];
  if(scene==='home'&&f.handed&&!f.entrusted)return ['04','Neuer Anlauf','Tobi · Nachricht','Geh zurück in deine Wohnung. Dein Schlüssel liegt noch in der Schale.'];
  if(f.juriDown){
    if(scene==='till')return ['02','Stiller Alarm','Milo',f.code?'Ich habe den Code. Jetzt zur runden Tür.':
      f.keycard?'Die Dienstkarte passt am Tresor.':'Juri ist verletzt. Seine Dienstkarte liegt am Schalter.'];
    if(scene==='fuse')return ['02','In Deckung','Milo','Weg hier! Zurück zum Eingang!'];
  }
  return scenes[scene];
}
function advance(state, scene, line) {
  // Transient presentation cues. Reloading a checkpoint never replays a cut.
  if (scene==='ward') state.storyClip='ward';
  if (scene==='bag') state.storyClip='decision';
  if (scene==='counter') state.storyClip='bank';
  if (scene==='fuse') storyInsert(state,'charge');
  if (scene==='unlocked' && state.film.scene==='fuse') storyInsert(state,'blast');
  if (scene==='shelter'&&state.film.entrusted) storyInsert(state,'parcel');
  if (scene==='end') storyInsert(state,'reprise');
  state.film.talking = state.film.keypad = false;
  state.saveDue=true;
  state.film.reply='';
  state.film.scene = scene;
  state.film.since = state.time;
  state.shotStartX = state.x;
  state.shotStartZ = state.z;
  const cue = sceneCue(state.film,scene);
  if (cue) state.events.push({ type: 'subtitle', speaker: cue[2], text: line || cue[3], film: true });
}
export function newCampaign(s, mode) {
  s.life.unlocked = false;
  s.life.item = 'none';
  s.life.ammo = mode === 'brutal' ? 12 : 18;
  s.life.training = true;
  if (mode === 'brutal') {
    s.rating = mode;
    s.money = 7;
    s.clockOffset = 4 + 5 / 60;
    updateClock(s);
    s.outfit.top = 5;
    s.outfit.accessory = 1;
    s.clothes.top = [...new Set([...s.clothes.top, 5])];
    s.clothes.accessory = [...new Set([...s.clothes.accessory, 1])];
    startInFlat(s);
    advance(s, 'ward');
  } else advance(s, 'shift');
}

export function resumeCampaign(s) {
  if(s.jail || !s.money)loseBag(s);
  // The slot applies its rating *after* deserialisation. Keep story checkpoints
  // intact here and validate the mode at each entrance and when importing.
  // The side door did not exist in older saves. An incomplete new checkpoint
  // may have lost its payload, so recover in the vault before allowing escape.
  if(s.film.scene==='service' && !s.film.bundles) s.film.scene='vault';
  if (inWard(s) && (s.interior !== HOME_ID || s.unit !== apartment)) startInFlat(s);
  if(s.film.scene!=='evade'||s.interior!==garage)s.film.cover=0;
  const unit=['vault','return'].includes(s.film.scene) ? 'vault' : s.film.scene==='service' ? 'service' : 'bank';
  if (bank.includes(s.film.scene) && (s.interior !== sites.bank || s.unit !== unit)) placeInside(s, sites.bank, unit);
  if (['vault','service'].includes(s.unit) && unit!==s.unit) placeInside(s, sites.bank, 'bank');
  if (s.film.scene==='counter' && s.film.juriDown) s.film.scene='till';
  if (s.film.scene==='till' && !s.film.juriDown && !s.film.code && !s.film.pushed) s.film.scene='counter';
  if (s.film.scene==='vault' && s.film.bundles===3) s.film.scene='return';
  if (bank.includes(s.film.scene)) {
    s.life.unlocked=true;
    if (['bag','counter','till','unlocked','fuse'].includes(s.film.scene)) s.film.dispatchAt=0;
    else if (!s.film.dispatchAt) s.film.dispatchAt=s.time+responseTime(s.film);
  }
  if (s.film.scene==='shelter' && !s.film.hideBy && !s.film.traced) s.film.hideBy=s.time+300;
  if(['stand','raid'].includes(s.film.scene)&&!s.jail) {
    if(!atWarehouse(s)){
      s.film.scene='shelter';
      s.film.raid=null;
      s.film.hideBy=s.time+300;
    }else if(s.film.scene==='raid'){
      if(!s.film.raid)s.film.scene='stand';
      else if(s.film.raid.hits<2){
        s.life.unlocked=true;
        s.life.pistol=1;
        s.life.item='pistol';
        s.aiming=true;
      }
    }
  }
  s.shotStartX = s.x;
  s.shotStartZ = s.z;
}
export function equipItem(s, id) {
  if(s.film.scene==='raid'&&id!=='pistol'&&id!=='none')return false;
  if(id==='mg'&&s.rating!=='brutal')return false;
  if (!s.life.unlocked || !['none','pistol','compact','sniper','mg','flare','grenade','pulse'].includes(id) || s.jail || s.unit === 'cell') return false;
  if(id==='pistol' && !s.life.pistol && s.film.scene!=='bag')return false;
  if(id==='pistol' && s.film.scene==='bag')s.life.pistol=1;
  s.scoped=false;
  if (id !== 'none' && id !== 'pistol' && !s.life[id]) return false;
  if (s.film.scene === 'bag' && id !== 'pistol') return false;
  s.life.item = id;
  s.aiming = false;
  if (id === 'pistol' && s.film.scene === 'bag') {
    if(!s.life.ammo) s.life.ammo=12;
    advance(s,'counter');
  }
  return true;
}

const point = (x, z, label, detail, radius = 2.65) => ({ x, z, label, detail, radius });
export const bankSearchLevel=(s,side)=>!s.film.bloodless?3:!side?2:s.time<s.film.dispatchAt?1:3;
export function recordBankHit(s){
  const f=s.film,id=s.shot?.hitId;
  if(s.rating!=='brutal'||s.interior!==sites.bank||s.unit!=='bank'||!bank.includes(f.scene)||
    !bankCast.includes(id)||f.bankHits.includes(id)||s.down[id]?.injuredAt!==s.time)return false;
  f.bankHits.push(id);
  f.bloodless=false;
  if(id==='banker'){
    f.juriDown=true;
    if(f.scene==='counter'||f.scene==='till')advance(s,'till');
  }
  if(f.dispatchAt)f.dispatchAt=Math.min(f.dispatchAt,s.time+responseTime(f));
  s.events.push({type:'notification',text:'Notruf · 3 Sterne · '+(f.dispatchAt?
    'Streife in '+Math.max(0,Math.ceil(f.dispatchAt-s.time))+' s':responseTime(f)+' s ab Tresoreintritt')});
  s.saveDue=true;
  return true;
}
const sideRisk=s=>bankSearchLevel(s,true)===1?'Vor Ablauf 1 Stern · danach 3':'Hohe Fahndung · 3 Sterne';
export function filmPoint(s) {
  switch (s.film.scene) {
    case 'inver':
      if(s.interior===HOME_ID){
        const {exit}=roomLayout(s.interior,s.unit);
        return {...exit,label:s.unit==='lobby'?'Zur Heimgarage':s.unit.startsWith('stairs:')?'Zum Empfang':'Zum Treppenhaus',
          detail:'Inver · Auto holen',markerOnly:true};
      }
      return null;
    case 'ward': return point(desk.x,desk.z,'Vera anrufen','Hausverwaltung · Handy am Tisch',2.27);
    case 'letter': return point(desk.x,desk.z,'Mahnung lesen','Miete · $180 bis morgen',2.57);
    case 'promise': return point(-1.45,-4.03,'Rucksack nehmen','Zur Stadtbank aufbrechen',2.17);
    case 'bag': return point(0, .35, 'Inventar öffnen', 'Pistole ausrüsten', 30);
    case 'counter': return point(teller.x,teller.z,'Juri ansprechen','Schalter 2',2.88);
    case 'till':
      if(canTakeCard(s)) return point(teller.x,teller.z,'Dienstkarte nehmen','Schalter 2 · Alternative zur Granate',2.2);
      if(canAskAgain(s)) return point(2.16,3.9,'Juri erneut fragen','Tresorcode',1.92);
      return point(bankDoor.x,bankDoor.z,'Tresor öffnen',s.film.keycard?'Dienstkarte einsetzen':'Runde Stahltür',2.27);
    case 'fuse': return {x:0,z:-4.75,label:'Deckung suchen',detail:'Zum Eingang',markerOnly:true};
    case 'unlocked': return point(bankDoor.x,bankDoor.z,'Tresor betreten','Entriegelt',2.27);
    case 'vault': {
      const i=s.film.bundles;
      if(Number.isFinite(s.film.collectingAt))return {...moneyPoints[i],label:'Einpacken · '+(i+1)+'/3',detail:'$'+bundles[i],markerOnly:true};
      if(earlyExit(s))return point(0,-5.7,'Mit $'+pickedUp(i)+' raus','$'+(pickedUp(3)-pickedUp(i))+' bleiben zurück',2.3);
      const spot=moneyPoints[i];
      // Neighbouring pickups have disjoint ranges so two taps never collect two piles.
      return spot ? point(spot.x,spot.z,collection[i]+' · '+(i+1)+'/3','Beute · $'+bundles[i],1.75) : null;
    }
    case 'return': return point(0, -5.7, 'Zur Schalterhalle', 'Zurück durch die Stahltür', 2.3);
    case 'leave': {
      const front={...point(0,-6.2,'Durch die Tür','Haupteingang · '+bankSearchLevel(s,false)+' Sterne',2.4),street:true};
      // Selecting a route changes guidance, never the physical access to either door.
      if (Math.hypot(s.x,s.z+6.2)<=front.radius) return front;
      if (s.film.viaSide || Math.hypot(s.x+8.13,s.z+1.25)<=1.95) return point(-8.13,-1.25,'Personalgang',sideRisk(s),1.95);
      return front;
    }
    case 'service': return s.z < -7.05 ? point(0,-8.1,'Zurück zur Halle','Zur Glastür',1.95) :
      {...point(0,8.1,'Zur Westgasse',sideRisk(s),2.05),street:true};
    case 'evade': {
      const task=hideTasks[s.film.cover];
      if(!task||!insideHideout(s))return null;
      const [x,z,label,where]=task;
      return point(x,z,label,(s.film.cover+1)+'/3 · '+where,1.85);
    }
    case 'hideout': {
      if(s.interior!==garage)return null;
      const t=workTask(s.film);
      return t?point(t[0],t[1],t[2],s.film.workStep+'/3 · '+t[3],1.77):
        point(0,.2,'Kira ansprechen','Hebebühne',2.5);
    }
    case 'stand': case 'raid': return atWarehouse(s)?guardPoint(s):null;
    case 'home': if(atWarehouse(s))return {...roomLayout(refuge,'').exit,label:'Lager verlassen',detail:'Marktgasse 17 · Wohnung 101',markerOnly:true}; return null;
    case 'profession': return home(s) ? point(0,0,'Beruf wählen','Stellenangebote',30) : null;
    case 'dealer': return s.unit === 'night' ? point(0, 1.65, 'Nela ansprechen', 'Nachtmarkt', 2.85) : null;
    case 'pay': return home(s) ? point(desk.x, desk.z, 'Miete überweisen', '$180 · Wohnung 101',2.57) : null;
    default: return null;
  }
}
export function filmObjective(s) {
  const stage = s.film.scene;
  if(stage==='inver')return inverObjective(s);
  if(stage==='landing')return {...entranceFor(buildingFor(HOME_ID)),label:'Zur Wohnung 101 · Beruf wählen'};
  if(stage==='evade' && hasLoot(s))return {...entranceFor(buildingFor(garage)),label:'Werkstatt West · Deckung suchen'};
  if(stage==='hideout') return {...entranceFor(buildingFor(garage)),label:workTask(s.film)?.[2]||'Versteck · Kira treffen'};
  if(stage==='shelter') return {...entranceFor(buildingFor(refuge)),label:'Verstecken · Kanalstrasse 10'};
  if(stage==='stand'||stage==='raid')return filmPoint(s);
  if(stage==='home'||stage==='profession'||(stage==='free' && s.film.lesson)) return {...entranceFor(buildingFor(HOME_ID)),label:'Heimweg · Nach Hause'};
  const id = stage === 'dealer' ? sites.night : stage === 'pay' ? HOME_ID : null;
  if (!id) return null;
  return { ...entranceFor(buildingFor(id)), label: stage === 'dealer' ? 'Nela am Nachtmarkt treffen' : 'Miete zahlen · Marktgasse 17, Wohnung 101' };
}
export function filmAction(s) {
  const p = filmPoint(s);
  if (!p || p.markerOnly || Math.hypot(s.x - p.x, s.z - p.z) > p.radius) return null;
  const action={ ...p, id: 'film:' + s.film.scene };
  if(s.film.scene==='hideout'&&s.film.workStep===2&&s.film.lostBag)
    Object.assign(action,{meter:.5+.5*Math.sin(3.3*s.time),target:.53,tolerance:.226});
  if(s.film.scene==='return' || (s.film.scene==='vault' && earlyExit(s)))
    action.alternate={id:'film:via-side',label:'Über den Personalgang',detail:sideRisk(s)};
  if(s.film.scene==='bag' && !s.film.lookout)
    action.alternate={id:'film:call-tobi',label:'Tobi anrufen',detail:'Funkhilfe anfragen'};
  if(s.film.scene==='promise' && !s.film.packed)
    action.alternate={id:'film:pack',label:'Proviant einpacken',detail:'Kiras Nachricht'};
  return action;
}
export function useFilm(s, id) {
  const action=filmAction(s);
  if (!id || !action || action.street || (action.id!==id && action.alternate?.id!==id) || s.film.talking || s.film.keypad) return false;
  const stage = s.film.scene;
  if(stage==='stand'||stage==='raid') {
    if(!takePosition(s))return false;
    if(stage==='stand')advance(s,'raid');
    return true;
  }
  if (id==='film:call-tobi') {
    cut(s,'spotter');
    s.film.lookout=true;
    s.events.push({type:'subtitle',speaker:'Tobi · Anruf',text:'Ich bleib dran. Zehn Sekunden vor der Streife melde ich mich. Die Westtür ist hinten im Personalgang.'});
    s.saveDue=true;
    return true;
  }
  if (stage === 'ward') {
    s.film.talking=true;
    s.film.callAt=s.time;
    s.film.callHeading=Math.atan2(desk.x-s.x,desk.z-s.z);
    s.film.reply='';
  }
  if (stage === 'letter') {
    advance(s,'promise');
    cut(s,'envelope');
  }
  if (stage === 'promise') {
    if(id==='film:pack'){
      s.film.talking=true;
      s.film.reply='';
      return true;
    }
    s.clockOffset += 38 / 60;
    updateClock(s);
    placeInside(s, sites.bank, 'bank');
    s.film.maskAt=s.time;
    s.life.unlocked = true;
    advance(s, 'bag');
  }
  if (stage === 'bag') s.openPanel = 'inventory';
  if (stage === 'counter') {
    if (s.life.item !== 'pistol') {
      s.openPanel = 'inventory';
      return true;
    }
    s.aiming = false;
    s.heading=Math.atan2(-s.x,teller.z-s.z);
    s.film.talking=true;
    s.film.reply='';
  }
  if (stage === 'till') {
    s.aiming=false;
    s.film.reply='';
    if(canTakeCard(s)){
      s.film.keycard=true;
      s.saveDue=true;
      s.events.push({type:'notification',text:'Dienstkarte · Am Tresor einsetzen'});
    }else if(canAskAgain(s)) s.film.talking=true;
    else s.film.keypad=true;
  }
  if (stage === 'unlocked') {
    placeInside(s,sites.bank,'vault');
    s.film.dispatchAt=s.time+responseTime(s.film);
    advance(s,'vault');
  }
  if (stage==='return' || (stage==='vault' && earlyExit(s))) {
    s.film.viaSide=id==='film:via-side';
    placeInside(s,sites.bank,'bank',{x:0,z:4.48,heading:Math.PI});
    s.life.item = 'none';
    s.aiming = false;
    advance(s, 'leave',s.film.viaSide?'Mit $'+pickedUp(s.film.bundles)+' zur grünen Tür an der Seitenwand.':
      stage==='vault'?'Ich nehme $'+pickedUp(s.film.bundles)+' mit. Den Rest für die Miete verdiene ich mir.':undefined);
    if(stage==='vault')cut(s,'early');
  } else if (stage === 'vault' && s.film.bundles<bundles.length) {
    const i=s.film.bundles;
    s.aiming=s.scoped=false;
    s.film.collectingAt=s.time;
    cut(s,['first-notes','second-notes','last-bundle'][i],moneyPoints[i],{story:true});
    s.saveDue=true;
  }
  if(stage==='evade') {
    const next=hideTasks[++s.film.cover];
    cut(s,['shutter','blackout','scanner'][s.film.cover-1]);
    s.events.push({type:'notification',text:next?next[2]+' · '+next[3]:'Funk läuft · Bleib in der Werkstatt, bis die Suche endet.'});
    s.saveDue=true;
  }
  if (stage==='leave') {
    placeInside(s,sites.bank,'service');
    advance(s,'service');
    cut(s,'service');
  } else if (stage==='service') {
    placeInside(s,sites.bank,'bank',{x:-5.72,z:-1.25,heading:Math.PI/2});
    s.film.viaSide=false;
    advance(s,'leave','Zurück in der Halle. Jetzt zum Haupteingang.');
  }
  if (stage === 'hideout') {
    const f=s.film,task=workTask(f);
    if(task){
      if(action.meter!=null&&Math.abs(action.meter-action.target)>action.tolerance){
        s.events.push({type:'notification',text:'Hebebühne blockiert · Noch einmal im goldenen Feld drücken.'});
        return true;
      }
      s.gesture={pose:task[4],at:s.time};
      f.workStep++;
      if(f.workStep===4){
        s.money+=90;
        cut(s,'pay-out');
      }
      s.events.push({type:'notification',text:workTask(f)?.[2]||'Nachtschicht · +$90 · Geh zurück zu Kira.'});
      s.saveDue=true;
      return true;
    }
    s.aiming=false;
    s.film.talking=true;
    s.film.reply='';
    s.heading=Math.atan2(.55-s.x,1.37-s.z);
  }
  if(stage==='profession') s.openPanel='profession';
  if (stage === 'dealer') {
    s.life.water++;
    s.life.meal++;
    s.life.training = false;
    advance(s, 'pay');
    cut(s,'night-market',castMember(s,'dealer'));
    s.openPanel = 'market';
  }
  if (stage === 'pay') {
    if (s.money < 180) {
      s.events.push({ type: 'notification', text: 'Dir fehlen noch $' + (180 - s.money) + ' · Unter Missionen findest du bezahlte Arbeit.' });
      return true;
    }
    s.money -= 180;
    s.film.chosen = 'care';
    if (s.film.bloodless) s.money += 35;
    advance(s, 'end',s.film.reassured?'Pünktlich wie versprochen. Wo hast du das Geld so schnell aufgetrieben?':undefined);
    s.events.push({type:'notification',text:'Miete bezahlt · −$180'+(s.film.bloodless?' · +$35 ohne Schüsse':'')+' · Noch $'+s.money});
  }
  return true;
}
export function tellerReply(s,choice) {
  const f=s.film;
  if(!f.talking || !filmAction(s)) return false;
  if(choice==='exit') {
    if(f.scene==='ward'){
      // Hanging up always completes the call. Never require a second call
      // simply because the player asked about the overdue rent first.
      advance(s,'letter');
      cut(s,'farewell',desk);
    } else f.talking=false;
    return true;
  }
  if(choice==='back') {f.reply='';return true;}
  if(f.reply && choice!=='aside') return false;
  if(f.scene==='promise'){
    if(f.packed||!['water','meal'].includes(choice))return false;
    f.packed=choice;
    s.life[choice]++;
    f.talking=false;
    s.saveDue=true;
    s.events.push({type:'notification',text:(choice==='water'?'Wasser':'Proviant')+' im Rucksack · Kira wartet in der Werkstatt West.'});
    return true;
  }
  if(f.scene==='ward') {
    if(choice==='ask') f.reply='Die letzte Miete fehlt. Es sind genau 180 Dollar.';
    else if(choice==='loan') f.reply='Ich hab dir schon zwei Wochen gegeben. Morgen um acht ist Schluss.';
    else if(choice==='promise'){
      f.reassured=true;
      s.saveDue=true;
      f.reply='Gut, bis morgen. Ich lass den Schlüsseldienst noch mal umdrehen.';
    }
    else if(choice==='code') advance(s,'letter');
    else return false;
    cut(s,{ask:'concert',loan:'steps',promise:'promise',code:'farewell'}[choice],desk);
    return true;
  }
  if(f.scene==='hideout') {
    if(f.lostBag&&choice==='work'&&!f.workStep){
      f.workStep=1;
      f.talking=false;
      f.reply='';
      s.events.push({type:'subtitle',speaker:'Kira',text:'Das Werkzeug liegt rechts. Die Hebebühne klemmt.'});
      s.saveDue=true;
      return true;
    }
    if(choice==='code') {
      // Keep the deposit out of the spendable balance until Milo reaches home.
      f.handed=true;
      f.entrusted=Math.min(180,s.money);
      s.money-=f.entrusted;
      s.life.kit++;
      f.hideBy=s.time+300;
      advance(s,'shelter');
      s.events.push({type:'notification',text:f.entrusted?'Kira verwahrt $'+f.entrusted+' · Verbandstasche erhalten':'Verbandstasche erhalten · Lohn gibt es auch nach der Flucht.'});
    } else if(choice==='recap'){
      cut(s,'recap',castMember(s,'kira-garage'));
      if(f.lostBag){
        f.reply='Die Beute ist weg. Was du jetzt verdienst, gehört dir.';
        return true;
      }
      const loot=pickedUp(f.bundles);
      const missing=Math.max(0,180-s.money);
      f.reply=f.bundles+'/3 Bündel · $'+loot+'. '+(f.blast?'Die ganze Strasse hat den Knall gehört.':f.bloodless?
        'Kein Schuss. Juri hat die Leute rausgebracht.':'Nach den Schüssen war das Viertel voller Blaulicht.')+
        (missing?' Für die Miete fehlen $'+missing+'. Sofia sucht noch Kuriere.':' Das reicht für die Miete.')+
        (f.juriDown?'':f.exitRoute==='service'?' Juri hat die Westtür gemeldet.':f.exitRoute==='front'?' Juri hat dich am Eingang gesehen.':'');
    } else if(choice==='ask' || choice==='loan') {
      if(choice==='loan')cut(s,'enough',castMember(s,'kira-garage'));
      f.reply=choice==='ask'?'Handy → Fahrschule → Punktlandung. Fahr 30 und bremse im gelben Feld.':
        f.lostBag&&f.workStep===0?'Für die Nachtschicht gibt es neunzig Dollar. Den Rest verdienst du mit Aufträgen.':
        'Ich behalte bis zu 180 Dollar für die Miete. Zu Hause kriegst du sie zurück.';
    } else return false;
    return true;
  }
  if(f.juriDown || (f.scene!=='counter' && !(f.scene==='till' && canAskAgain(s)))) return false;
  if(choice==='ask' || choice==='loan') {
    cut(s,choice==='ask'?'juris-shift':'loan',castMember(s,'banker'));
    if(choice==='loan')recordDispatch(s,'receipt');
    f.reply=choice==='ask'?'Bis eben war es ruhig. Bitte nimm die Waffe runter.':
      'Die Kredite prüft jetzt ein Computer. Er hat sogar meinen abgelehnt.';
  } else if(choice==='code' && (s.life.item==='pistol'||f.scene==='till')) {
    cut(s,f.code?'reminder':'the-number',castMember(s,'banker'));
    f.code ||= String(1000+Math.floor(Math.random()*9000));
    f.reply='Der Code ist '+f.code.split('').join(' ')+'. Bitte lass die anderen gehen.';
    s.saveDue=true;
  } else if(f.scene==='counter' && (choice==='shove'||(choice==='aside' && f.code))) {
    f.pushed=choice==='shove';
    if(f.pushed)cut(s,'stand-aside',castMember(s,'banker'));
    else cut(s,'quiet-exit',castMember(s,'banker'),{story:true});
    advance(s,'till',f.pushed?'Hey! Schon gut. Ich gehe zur Seite.':'Ich gehe zur Seite. Dahinter ist die runde Tür.');
  } else return false;
  return true;
}

export function enterVaultCode(s,code) {
  if(!s.film.keypad || !s.film.code || code!==s.film.code || canAskAgain(s) || filmAction(s)?.id!=='film:till') return false;
  advance(s,'unlocked');
  cut(s,'pin',bankDoor);
  return true;
}

export function useKeycard(s){
  if(!s.film.juriDown||!s.film.keycard||!s.film.keypad||filmAction(s)?.id!=='film:till')return false;
  advance(s,'unlocked');
  cut(s,'pin',bankDoor);
  return true;
}

// The mission charge is a one-use story action, separate from throwable inventory.
export function startFuse(s) {
  if(s.film.blast || !s.film.keypad || canAskAgain(s) || filmAction(s)?.id!=='film:till') return false;
  s.film.bloodless=false;
  s.film.blast=true;
  advance(s,'fuse');
  s.checkClock=true;
  return true;
}

export function canLeaveCharge(s) {
  const f=s.film;
  return s.rating==='brutal'&&f.scene==='leave'&&s.unit==='bank'&&s.interior===sites.bank&&
    (!!f.code||f.keycard)&&!f.blast&&f.bundles>0&&!s.storyClip&&!s.jail&&!s.defeat&&!s.arrest&&!s.detained&&
    Math.hypot(s.x-bankDoor.x,s.z-bankDoor.z)<2.15;
}

export function leaveCharge(s) {
  if(!canLeaveCharge(s))return false;
  const f=s.film;
  f.blast=true;
  f.bloodless=false;
  f.retreatAt=s.time+5;
  f.dispatchAt=Math.min(f.dispatchAt||Infinity,s.time+responseTime(f));
  storyInsert(s,'spark');
  return true;
}

export function filmExit(s) {
  if (!['leave','service'].includes(s.film.scene)) return false;
  s.film.exitRoute=s.film.scene==='service'?'service':'front';
  cut(s,s.film.exitRoute==='front'?'front-exit':'alley');
  s.film.viaSide=false;
  s.life.training = false;
  advance(s, 'evade');
  return true;
}
function startInver(s,extra=false){
  s.journal.waypoint=null;
  s.film.inver={foot:false,cleared:0,done:false,extra};
  advance(s,'inver');
}
export function acceptInver(s){
  if(!canCatchUp(s))return false;
  startInver(s,true);
  return true;
}
export function finishInver(s){
  if(!atInver(s)||s.film.inver.cleared!==inverTotal||s.film.inver.done)return false;
  s.film.inver.done=true;
  s.film.inver.foot=false;
  s.journal.waypoint=null;
  advance(s,s.film.inver.extra?'free':'landing');
  storyInsert(s,'inver');
  return true;
}
export function filmStep(s) {
  const f=s.film;
  if(!f.lostBag && (s.jail || !s.money))loseBag(s);
  // Only a completed lift credits the balance. A mid-lift save resumes the
  // same bundle, and the next interactive target appears after settlement.
  if(f.scene==='vault' && Number.isFinite(f.collectingAt) && s.time-f.collectingAt>=packingTime){
    f.collectingAt=null;
    const amount=bundles[f.bundles++];
    s.money+=amount;
    s.events.push({type:'notification',text:'+$'+amount+' · '+f.bundles+'/3 Bündel · $'+s.money+' dabei'});
    s.saveDue=true;
    if(f.bundles===bundles.length)advance(s,'return');
  }
  // After the film, respond only if the player has stayed to watch. The
  // countdown continues and a sprint out of the room never cuts back.
  if(!s.storyClip&&s.checkClock&&s.time-f.since>=1.12){
    s.checkClock=false;
    if(f.scene==='fuse'&&s.time-f.since<2.1&&!s.aiming&&Math.abs(s.speed)<.4&&
        s.interior===sites.bank&&s.unit==='bank')cut(s,'fast-clock',bankDoor,{story:true});
  }
  if(!s.storyClip&&s.afterBlast){
    const beat=s.afterBlast;
    s.afterBlast=null;
    if(s.interior===sites.bank&&s.unit==='bank'&&f.scene==='unlocked'&&s.time-beat.at<.28&&
      !s.aiming&&!s.jumpAge&&Math.abs(s.speed)<.4)cut(s,beat.id,bankDoor,{story:true});
  }
  if(f.retreatAt&&s.time>=f.retreatAt){
    f.retreatAt=0;
    const hall=s.interior===sites.bank&&s.unit==='bank'&&f.scene==='leave';
    const unsafe=hall&&Math.hypot(s.x-bankDoor.x,s.z-bankDoor.z)<5.15;
    if(unsafe){
      s.health=Math.max(1,s.health-45);
      s.emotion={name:'afraid',since:s.time};
    }
    // Keep the street chase, player aim and any arrest fully in control.
    // If already outside, save this angle to the archive without a takeover.
    const show=s.interior===sites.bank&&!s.storyClip&&!s.arrest&&!s.detained&&!s.defeat&&
      !s.aiming&&!s.scoped&&!s.inCar&&!s.jail;
    storyInsert(s,'echo',show);
    if(hall)s.bankEchoAt=s.time;
    if(!s.jail&&!s.arrest&&!s.defeat)s.events.push({type:'notification',
      text:unsafe?'Zu nah am Tresor! · '+s.health+' Leben':'Knall in der Stadtbank · 3 Sterne'});
  }
  // The first place the player actually waits indoors gets the window shot.
  // Never interrupt the bank, replay on reload, or trigger in the street.
  if(f.scene==='evade' && !f.sawPatrol && s.stars && s.police.active && s.interior &&
    s.interior!==sites.bank && !s.jail && !s.arrest && !s.detained && !s.defeat &&
    !s.police.interview && !s.police.order && s.time>=f.dispatchAt+2.3) {
    s.storyClip='lookout';
    f.sawPatrol=true;
    s.saveDue=true;
  }
  if(f.scene==='evade' && f.cover) {
    if(!insideHideout(s)) f.cover=0;
    else if(f.cover===hideTasks.length && s.time>=f.dispatchAt) {
      // The patrol still owns recognition and star removal. Never skip dispatch.
      s.attentionFadesAt=Math.min(s.attentionFadesAt,s.time+3);
    }
  }
  if(f.talking && (!filmAction(s)||s.aiming||(f.scene==='counter' && s.life.item!=='pistol')||(f.scene==='till'&&!canAskAgain(s)))) f.talking=false;
  if(f.keypad && (!filmAction(s)||s.aiming||canAskAgain(s))) f.keypad=false;
  if(f.scene==='fuse' && s.time-f.since>=5) {
    const unsafe=Math.hypot(s.x-bankDoor.x,s.z-bankDoor.z)<5.15;
    if(unsafe) {
      s.health=Math.max(1,s.health-45);
      s.emotion={name:'afraid',since:s.time};
    }
    if(!s.aiming && Math.abs(s.speed)<.4)s.afterBlast={at:s.time,id:unsafe?'lost-hearing':'all-clear'};
    advance(s,'unlocked',unsafe?'Zu nah! Die Tür ist offen. Meine Ohren machen jetzt Alarm.':'Die Tür ist offen. Ich höre schon den Alarm.');
  }
  if(['vault','return','leave','service'].includes(f.scene) && !f.bloodless)
    f.dispatchAt=Math.min(f.dispatchAt||Infinity,s.time+responseTime(f));
  if(f.lookout && !f.warned && f.dispatchAt && f.dispatchAt-s.time<=10 && ['vault','return','leave','service','evade'].includes(f.scene)) {
    f.warned=true;
    s.saveDue=true;
    const remaining=Math.ceil(f.dispatchAt-s.time);
    s.events.push({type:'subtitle',speaker:'Tobi · Funk',text:remaining>0?'Noch '+remaining+' Sekunden! Kira wartet in der Werkstatt West.':'Sie sind unterwegs! Melde dich bei Kira.'});
  }
  if(s.jail&&['shelter','stand','raid'].includes(f.scene)) {
    f.raid=null;
    f.hideBy=0;
    f.canalClosed=true;
    f.traced=false;
    f.lesson='home';
    advance(s,'home');
  }else if(f.scene==='shelter' && !s.arrest) {
    if(atWarehouse(s) && (s.time<=f.hideBy || f.traced)) {
      f.hideBy=0;
      if(s.rating==='brutal'){
        advance(s,'stand');
        cut(s,'unseal');
      }
      else advance(s,'home');
    } else if(!f.traced && s.time>=f.hideBy && !s.detained) {
      f.traced=true;
      f.hideBy=0;
      s.refugeDispatch=true;
      s.events.push({type:'notification',text:'Kennzeichen erkannt · Eine Streife sucht dich. Erreiche das Lager!'});
    }
  }
  if(stepRaid(s)) {
    finishRaid(s);
    cut(s,'clear');
    advance(s,'home',f.entrusted?'Raus aus dem Lager! Kira hat den Umschlag in Wohnung 101 an der Marktgasse 17 hinterlegt.':undefined);
  }
  if(f.scene==='home' && home(s)) {
    f.lesson='';
    if(f.entrusted) {
      cut(s,'safe-home');
      s.money+=f.entrusted;
      s.events.push({type:'notification',text:'Kiras Umschlag · +$'+f.entrusted});
      f.entrusted=0;
    }
    if(s.rating==='brutal'&&f.handed&&!f.inver?.done)startInver(s);
    else advance(s,'profession');
  }
  if(f.scene==='landing'&&home(s))advance(s,'profession');
  if(f.scene==='profession' && s.profession?.role) advance(s,'dealer');
  if (s.film.scene === 'shift' && (s.pizzaTarget || s.deliveries || s.time - s.film.since > 90)) {
    s.life.unlocked = true;
    s.life.training = false;
    advance(s, 'free');
    s.events.push({ type: 'notification', text: 'Rucksack freigeschaltet · Inventar über B oder das Handy öffnen.' });
  }
  if (s.film.scene === 'evade' && !s.stars && !s.jail) advance(s, hasLoot(s)?'hideout':'dealer');
  if (s.film.scene === 'end' && s.time - s.film.since > 9) {
    if(s.film.code && !s.film.handed) s.film.lesson='home';
    advance(s, 'free');
    s.events.push({ type: 'notification', text: 'Wohnung gesichert · Neue Aufträge unter Karriere → Maras B-Seite' });
  }
  if(['free','home'].includes(s.film.scene) && s.film.lesson) {
    if(s.film.scene==='free' && s.interior===HOME_ID) {
      s.film.lesson='';
      s.events.push({type:'subtitle',speaker:'Kira',text:'Zu Hause! In deiner Wohnung kannst du kochen, schlafen und Geld sicher verwahren.'});
    } else if(s.inCar && s.film.lesson==='home') s.film.lesson='drive';
    else if(s.film.lesson==='drive' && Math.abs(s.speed)>6) s.film.lesson='stop';
  }
}

// Angle, push-in and lift relative to the base call camera. Each reaction
// eases back to the same shoulder so a conversation never crosses the axis.
const callShots={concert:[.135,.17,-.03],steps:[-.13,.28,.09],promise:[.055,.37,-.09]};
export function sceneCamera(s,frame) {
  const shot = s.film.scene;
  if(s.film.talking && shot==='promise')return {eye:[s.x+1.8,1.88,s.z+1.93],aim:[s.x-.42,1.18,s.z],mix:0,fov:48};
  if(maskProgress(s)<1 && !s.stillCuts && s.cutMode!=='off' && !s.aiming && Math.abs(s.speed)<.4){
    const t=maskProgress(s);
    return {eye:[s.x-.76+.38*t,1.68,s.z+1.95+.4*t],aim:[s.x,1.47,s.z],mix:0,fov:42};
  }
  if(s.film.talking && shot==='hideout') return {eye:[s.x-.87,1.97,s.z-1.76],aim:[.21,1.28,1.37],mix:0};
  if(s.film.talking && shot==='ward') {
    // A three-quarter view towards the hand holding the phone. Follow the
    // player's position without changing the stick direction or camera orbit.
    const move=frame&&!frame.blocked&&!s.stillCuts&&callShots[frame.m.shot.id];
    const amount=move?Math.sin(Math.PI*frame.t)**2:0;
    const a=(s.film.callHeading??s.heading)+(move?move[0]*amount:0);
    const dx=Math.sin(a),dz=Math.cos(a);
    const span=2.06+(s.stillCuts?0:.38*Math.max(0,1-(s.time-(s.film.callAt??s.time))/.57)**2)-(move?move[1]*amount:0);
    const side=1.28-.12*amount;
    return {eye:[s.x+span*dx+side*dz,1.76+(move?move[2]*amount:0),s.z+span*dz-side*dx],
      aim:[s.x+.42*dz,1.35+.047*amount,s.z-.42*dx],mix:0,fov:40-2.6*amount};
  }
  if(s.film.talking && shot==='till') return {eye:[-.72,2.11,.53],aim:[2,1.37,3.84],mix:0};
  if(s.film.talking) return {eye:[s.x-1,1.94,s.z-1.63],aim:[-.52,1.45,teller.z],mix:0};
  if ((!inOpening(s) && shot !== 'end') || s.manualView === shot) return null;
  const age = s.time - s.film.since;
  if (age > 4) return null;
  const moved = Math.hypot(s.x - (s.shotStartX ?? s.x), s.z - (s.shotStartZ ?? s.z));
  const t = Math.min(1, age / 3.8), out = Math.min(1, Math.max(moved / 2.5, (age - 1.5) / 2.1));
  const mix = out * out * (3 - 2 * out);
  if (shot === 'ward' || shot === 'end') return { eye: [-.9-t*.44, 2.84, 3.52-t*.1], aim: [desk.x,1.06,-.678], mix };
  if (shot === 'bag') return { eye: [5.8 - 2.9 * t,3.68,-3.8], aim: [-0.6,1.13,2.8], mix };
  if (shot === 'letter') return { eye: [desk.x+.59,2.14,desk.z+.24], aim: [desk.x,.77,desk.z], mix };
  return null;
}
