import { inRoute } from './opening-route.mjs';
import { buildingFor, entranceFor, HOME_ID, places } from './map.mjs';
import { sites, placeInside, roomLayout, myRoom } from './premises.mjs';
import { updateClock } from './habitat.mjs';
import { filmHistory, recordDispatch, storyInsert } from './story-player.mjs';
import { cut } from './moments.mjs';
import {safePickups,handoffDuration} from './moment-shots.mjs';
import {inverObjective,readInver,inverTotal,atInver,canCatchUp} from './inver.mjs';
import { refuge, atWarehouse, loadRaid, guardPoint, takePosition, stepRaid, finishRaid } from './warehouse.mjs';

const validScenes = ['free', 'fuse', 'shift', 'ward', 'letter', 'choice', 'promise', 'approach', 'bag', 'counter', 'till', 'unlocked', 'vault', 'return', 'leave', 'service', 'evade', 'hideout', 'shelter', 'stand', 'raid', 'home', 'inver', 'landing', 'profession', 'dealer', 'pay', 'end'];
// These checkpoint names also exist in older slots. The opening always
// takes place at the kitchen table of the player's own home.
const openingFlat = ['ward', 'letter', 'choice', 'promise'];
const apartment = 'suite:1:1';
const desk = roomLayout(HOME_ID,apartment).fixtures.find(f=>f.kind==='table');
const startInFlat = s => placeInside(s,HOME_ID,apartment,{x:desk.x,z:s.film.firstSteps?4.18:1.78,heading:Math.PI});
export const charger=roomLayout(HOME_ID,apartment).fixtures.find(f=>f.kind==='charger');
const calls={
  warning:{scene:'inver',who:'Tobi',name:'Dringend',id:'warning'},
  contract:{scene:'dealer',who:'Kira',name:'Erster Auftrag',id:'contract'}
};
export function storyRing(s){
  const call=calls[s.film.ring];
  return call?.scene===s.film.scene?call:null;
}
export function takeCall(s){
  const call=storyRing(s);
  if(!call||s.storyClip||s.handsetOpen||s.defeat||s.arrest||s.jail)return false;
  s.film.ring='';
  if(call.id==='warning'&&!s.film.inver.extra&&home(s))s.film.tour=1;
  storyInsert(s,call.id);
  s.saveDue=true;
  return true;
}
const bank = ['bag', 'counter', 'till', 'fuse', 'unlocked', 'vault', 'return', 'leave', 'service'];
const garage = 'b:-1:0:landmark';
// Kira settles one direct ride per checkpoint if Milo lost the cash. Never
// issue a transferable balance or burn the offer on a blocked doorway.
export function coveredRide(s) {
  const f=s.film;
  if (!f || f.usedRide===f.scene || (!f.lostBag && !f.handed)) return null;
  if (f.scene==='hideout') return f.lostBag?garage:refuge;
  if (f.scene==='shelter') return refuge;
  if (f.scene==='home') return HOME_ID;
  return null;
}
const bundles = [70,85,90];
const collection = ['Bündel nehmen','Geld einpacken','Tasche schultern'];
export const packingTime=handoffDuration;
const bankCast=['banker','client','concierge'];
// These times belong to the simulation. Pausing the game pauses the gesture too.
export const maskProgress=s=>s.film.scene==='bag' && Number.isFinite(s.film.maskAt) ?
  between((s.time-s.film.maskAt)/1.45,0,1) : 1;
const responseTime=f=>f.bloodless?36:f.bankHits?.length?14-2*f.bankHits.length:16;
const hasLoot=s=>!!(s.film.code || s.film.blast || s.film.keycard);
const moneyPoints=roomLayout(sites.bank,'vault').fixtures.filter(f=>f.tag==='money');
const pickedUp=count=>bundles.slice(0,count).reduce((sum,n)=>sum+n,0);
export function carryingTake(s){
  const f=s.film;
  return !!(f?.bundles && !f.handed && !f.lostBag &&
    (f.scene==='return'||f.scene==='leave'||f.scene==='service'||f.scene==='evade'||f.scene==='hideout'));
}
export const initialTake=s=>carryingTake(s)?pickedUp(s.film.bundles):0;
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
// Keep both the teller and the two door actions in the player's field of
// view. Old saves inside the clearance always allow a step out or sideways.
export function bankApproachBlocked(s,x,z){
  if(s.interior!==sites.bank)return false;
  if(s.unit==='vault')return z< -4.76&&z<s.z&&Math.abs(x)<1.52;
  if(s.unit!=='bank')return false;
  const f=s.film;
  if((f.scene==='bag'||f.scene==='counter')&&!f.juriDown){
    const a=castMember(s,'banker')??teller;
    const r2=(x-a.x)**2+(z-a.z)**2;
    if(r2<1.42**2&&r2<(s.x-a.x)**2+(s.z-a.z)**2)return true;
  }
  if(f.scene==='till'||f.scene==='unlocked'||f.scene==='fuse'){
    if(z>bankDoor.z-1.46&&z>s.z&&Math.abs(x-bankDoor.x)<1.54)return true;
  }
  return f.scene==='leave'&&z< -5.22&&z<s.z&&Math.abs(x)<1.25;
}
const tellDistance = s => Math.hypot(s.x-2.16,s.z-3.9);
const askRange=2.33;
export const tellerCode = code => 'Der Code ist '+code.split('').join(' ')+'. Bitte lass die anderen gehen.';
const onLock = s => Math.hypot(s.x-bankDoor.x,s.z-bankDoor.z)<=2.27;
// The centre aisle always belongs to the door. Juri has a separate spot on
// the right. Never switch the active owner of an already open number pad.
const canAskAgain = s => s.film.scene==='till' && !s.film.juriDown && !s.film.keypad &&
  tellDistance(s)<=askRange && s.x>1.3 && (!onLock(s)||tellDistance(s)+.44<Math.hypot(s.x-bankDoor.x,s.z-bankDoor.z));
const canTakeCard = s => s.film.juriDown && !s.film.code && !s.film.keycard && s.z<2.85 &&
  Math.hypot(s.x-teller.x,s.z-teller.z)<2.2;
const home = s => s.interior===HOME_ID && myRoom(s);
const castMember=(s,id)=>s.extraPeople?.find(a=>a.id===id);
export const inWard = state => openingFlat.includes(state.film.scene);
export const inOpening = state => inWard(state) || state.film.scene==='approach' || bank.includes(state.film.scene);
export const lockedInScene = inOpening;
const between = (v, low, high) => Number.isFinite(v) ? Math.max(low, Math.min(high, v)) : low;
export const scenes = {
  ward: ['01', 'Miete fällig', 'Milo · Marktgasse 17', 'Schon wieder Post.'],
  letter: ['01', 'Letzte Mahnung', 'Vera · Hausverwaltung', 'Lies die rote Zeile. Morgen um acht brauche ich die Miete.'],
  choice: ['01','Miete fällig','Milo','Sofia hat noch eine Schicht frei. Oder ich ziehe Kiras Plan durch.'],
  approach: ['02','Marktgasse','Milo','Raus aus der Wohnung. Die Bank ist gleich um die Ecke.'],
  promise: ['01', 'Die Entscheidung', 'Milo · Wohnung 101', 'Siebzehn Schichten. Und doch fehlen mir 173 Dollar. Mein Rucksack steht an der Tür.'],
  bag: ['02', 'Die Stadtbank', 'Milo · Hinter der Glastür', 'Los.'],
  counter: ['02', 'Vor Ladenschluss', 'Milo', 'Juri kennt mich seit der Schulzeit. Ausgerechnet er hat heute Spätschicht.'],
  till: ['02', 'Hinter dem Schalter', 'Juri', 'Der Weg zur runden Tür ist frei.'],
  fuse: ['02', 'In Deckung', 'Juri', 'Runter vom Schalter! Lauf zurück zum Eingang!'],
  unlocked: ['02', 'Grünes Licht', 'Milo', 'Offen.'],
  vault: ['02', 'Hinter Stahl', 'Milo', 'Links das erste Bündel, rechts das zweite. Die Tasche steht ganz hinten.'],
  return: ['02', 'Volle Tasche', 'Milo', 'Alles drin. Zurück in die Schalterhalle!'],
  leave: ['02', 'Kein Beleg', 'Milo', 'Geradeaus zur Glastür oder durch die grüne Personaltür?'],
  service: ['02', 'Schichtwechsel', 'Milo', 'Hinten ist die Westtür. Wenn der Alarm abläuft, ist die ganze Gasse voll Blaulicht.'],
  evade: ['03', 'Blaulicht', 'Kira · Nachricht', 'Ab in die Garage am Kanalhof! Ich lasse das Tor offen.'],
  hideout: ['03', 'Am grünen Tisch', 'Kira', 'Kanalhof, Tor 10. Bring mir die Tasche an den Tisch.'],
  shelter: ['03', 'Fünf Minuten', 'Kira', 'Sie haben das Kennzeichen. In fünf Minuten sind sie am Kanal. Versteck dich im Lager an der Kanalstrasse 10.'],
  stand: ['03', 'Allein am Kanal', 'Milo', 'Keiner hier. Schritte draussen. Ich gehe zur gelben Linie vor der Tür.'],
  raid: ['03', 'Drei Schläge', 'Milo', 'Zwei von der Streife. Pistole bereithalten und selbst zielen.'],
  home: ['04', 'Funkstille', 'Tobi · Nachricht', 'Kira bringt deinen Umschlag nach Hause. Hol ihn in Wohnung 101 an der Marktgasse 17.'],
  inver: ['04', 'Raus aus Westkai', 'Tobi · Funk', 'Deine Adresse ist aufgeflogen. Nimm den Wagen und fahr über die A7 nach Inver!'],
  landing: ['04', 'Fester Boden', 'Tobi · Funk', 'Die Küstenstrasse bleibt dicht. Vergiss die Werft. Kira hat dir Stellen hier in Westkai rausgesucht. Schau in Wohnung 101 nach.'],
  profession: ['05', 'Der erste Auftrag', 'Milo', 'So kann es nicht weitergehen. Ich brauche Arbeit. Was will ich morgen machen?'],
  dealer: ['05', 'Unter den Gleisen', 'Nela · Nachricht', 'Unter der Bahnbrücke am Hafen, mittlerer Stand mit violettem Dach. Bring Bargeld mit und lass genug für die Miete übrig.'],
  pay: ['05', 'Der erste Schlüssel', 'Nela · Nachtmarkt', 'Überweis die 180 am Küchentisch. Wenn es nicht reicht, hat Sofia noch eine Schicht für dich.'],
  end: ['05', 'Der Schlüssel bleibt', 'Vera · Hausverwaltung', 'Die 180 sind da. Du kannst bleiben. Nächsten Monat bitte pünktlich.']
};
export function loadFilm(data, time) {
  const bankHits=bankCast.filter(id=>Array.isArray(data?.bankHits)&&data.bankHits.includes(id));
  return { scene: validScenes.includes(data?.scene) ? data.scene : 'free',
    reels:filmHistory(data?.reels),
    directed:data?.directed===true||data?.scene==='choice'||data?.scene==='approach',
    peaceful:data?.peaceful===true&&['pay','end','free'].includes(data.scene),
    firstSteps:data?.scene==='ward'&&data.firstSteps===true,
    ring:data&&Object.hasOwn(calls,data.ring)&&calls[data.ring].scene===data.scene?data.ring:'',
    tour:data?.scene==='inver'&&[1,2,3,4].includes(data.tour)&&!data.ring?data.tour:0,
    rentCancelled:data?.rentCancelled===true,
    inver:readInver(data?.inver,data?.scene),
    raid:data?.scene==='raid'?loadRaid(data?.raid,time):null,
    since: between(data?.since, 0, time), bloodless: !bankHits.length && data?.bloodless !== false,
    bankHits,juriDown:bankHits.includes('banker'),keycard:bankHits.includes('banker')&&data?.keycard===true,
    packed:['water','meal'].includes(data?.packed)?data.packed:'',
    collectingAt:data?.scene==='vault'&&data.bundles<3&&Number.isFinite(data.collectingAt)?
      between(data.collectingAt,0,time):null,
    code: typeof data?.code==='string' && /^\d{4}$/.test(data.code) ? data.code : '',
    pushed:data?.pushed===true, blast:data?.blast===true, handed:data?.handed===true,
    lostBag:data?.lostBag===true,arrived:data?.arrived===true,
    canalClosed:data?.scene==='home'&&(data.canalClosed===true||data.handed===true&&data.lesson==='home'),
    usedRide:['hideout','shelter','home'].includes(data?.usedRide)?data.usedRide:'',
    workStep:data?.lostBag===true?Math.floor(between(data?.workStep,0,4)):0,
    // The spare story prop is spent once, on one side of this same gate.
    retreatAt:data?.blast===true&&['leave','service','evade'].includes(data?.scene)?
      between(data?.retreatAt,0,time+5):0,
    viaSide:data?.viaSide===true, lookout:data?.lookout===true, warned:data?.warned===true, sawPatrol:data?.sawPatrol===true,
    bagHint:data?.bagHint===true,
    exitRoute:['front','service'].includes(data?.exitRoute)?data.exitRoute:'',
    reassured:data?.reassured===true, cover:Math.floor(between(data?.cover,0,hideTasks.length)),
    entrusted:Math.floor(between(data?.entrusted,0,180)),
    hideBy:between(data?.hideBy,0,time+300),
    traced:data?.scene==='shelter' && data.traced===true,
    dispatchAt: between(data?.dispatchAt,0,time+36), bundles: Math.floor(between(data?.bundles,0,3)),
    lesson: ['home','drive','stop'].includes(data?.lesson) ? data.lesson : '',
    help: data?.help !== false, chosen: data?.chosen === 'care' ? 'care' : '' };
}
// A shift may pay for the rent. Keep one route and one spoken objective
// while it runs, without clearing the unpaid bill or its optional action.
export function deferRentGuide(s){
  if(s.film.scene!=='pay'&&s.film.scene!=='end')return false;
  const duty=s.careers?.active,coast=s.coast?.active;
  return !!(s.profession?.active||duty&&!duty.paused||coast&&!coast.paused||
    s.activities?.active||s.pizzaTarget||s.courierTarget||s.city?.job||s.journeys?.active||s.trialIndex!=null);
}
// The two openings share the physical stairs, but delivery work stays
// unrestricted once the player steps outside.
export function firstShiftExit(s){
  return s.film.peaceful&&s.film.scene==='pay'&&s.money<180&&s.interior===HOME_ID&&
    [apartment,'stairs:1','lobby'].includes(s.unit)&&s.profession?.active&&
    s.profession.role==='courier'&&!s.profession.stage&&!s.profession.cleared.courier;
}
export const needsShift=s=>s.film.scene==='pay'&&s.film.peaceful&&
  !s.film.rentCancelled&&s.money<180&&!deferRentGuide(s);
const pizzeria=places.find(p=>p.id==='pizzeria');
export const shiftInvite='Hol die nächste Bestellung bei mir ab. Mit jeder Lieferung kommst du der Miete näher.';
export function filmCue(state) {
  if(deferRentGuide(state))return null;
  const cue = needsShift(state)?['01','Die nächste Schicht','Sofia',shiftInvite]:sceneCue(state.film,state.film.scene);
  if(storyRing(state)||state.film.tour)return null;
  if(state.film.scene==='inver'&&(state.film.inver?.foot||state.inCar))return null;
  if (!cue) return null;
  const age = state.time - state.film.since;
  return { chapter: cue[0], title: cue[1], speaker: cue[2], line: cue[3], age,
    wide: state.manualView!==state.film.scene && ['ward', 'bag', 'end'].includes(state.film.scene) && age < 3.7 };
}
function sceneCue(f,scene){
  if(f.peaceful&&scene==='pay')return ['05','Letzte Mahnung','Vera','Noch ist der Schlüssel deiner. Geh an deinen Küchentisch und überweis die Miete. Ich warte.'];
  if(f.rentCancelled){
    if(scene==='pay')return ['05','Kein Dauerauftrag','Vera · Hausverwaltung','Sofias Konto ist gesperrt. Schau zu Hause auf die Abrechnung.'];
    if(scene==='end')return ['05','Die leere Zeile','Milo · Wohnung 101','Null Dollar. Und trotzdem ist es verdammt teuer geworden.'];
  }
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
  if(scene==='promise'&&state.film.directed&&state.film.scene!=='choice')scene='choice';
  if (scene==='ward') state.storyClip='ward';
  if (scene==='approach')state.storyClip='decision';
  if (scene==='bag') state.storyClip=state.film.directed?'bank':'decision';
  if (scene==='counter') {
    if(state.film.directed)storyInsert(state,'draw');
    else state.storyClip='bank';
  }
  if (scene==='fuse') storyInsert(state,'charge');
  if (scene==='unlocked' && state.film.scene==='fuse') storyInsert(state,'blast');
  if (scene==='shelter'&&state.film.entrusted) storyInsert(state,'parcel');
  if (scene==='vault') {
    // Never cut to a witness who was just removed from the room.
    const witness=state.film.directed&&!state.film.bankHits.includes('client');
    storyInsert(state,witness?'witness':'dispatch');
    if(witness){
      storyInsert(state,'dispatch',false);
      state.nextStoryClip='dispatch';
    }
  }
  state.film.ring=scene==='inver'?'warning':
    scene==='dealer'&&state.profession?.role==='hitman'&&!state.life.sniper?'contract':'';
  state.film.tour=0;
  if (scene==='end') storyInsert(state,state.film.rentCancelled?'cancelled':'reprise');
  delete state.film.answerUntil;
  state.film.talking = state.film.keypad = false;
  state.saveDue=true;
  state.film.reply='';
  state.film.scene = scene;
  state.film.since = state.time;
  state.shotStartX = state.x;
  state.shotStartZ = state.z;
  const cue = sceneCue(state.film,scene);
  if (cue&&!state.film.ring&&!(scene==='pay'&&state.film.peaceful)) state.events.push({ type: 'subtitle', speaker: cue[2], text: line || cue[3], film: true });
}
export function newCampaign(s, mode, guided=false) {
  s.film.directed=mode==='brutal'&&guided;
  s.film.peaceful=false;
  s.film.firstSteps=mode==='brutal'&&guided;
  s.film.rentCancelled=false;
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
    if(guided){
      storyInsert(s,'skyline');
      s.nextStoryClip='ward';
    }
  } else advance(s, 'shift');
}

export function choosePath(s,route){
  if(s.film.scene!=='choice'||!home(s)||s.rating!=='brutal'||s.storyClip)return false;
  if(route==='bank')advance(s,'promise');
  else if(route==='courier'){
    s.film.peaceful=true;
    s.life.unlocked=true;
    s.life.training=false;
    s.life.ammo=s.life.pistol=0;
    s.life.item='none';
    s.aiming=s.scoped=false;
    s.profession.role='courier';
    s.heading=Math.atan2(-s.x,roomLayout(HOME_ID,apartment).exit.z-s.z);
    advance(s,'pay');
  }else return false;
  s.journal.waypoint=null;
  return true;
}
export function briefingLocked(s){
  return s.film?.scene==='inver'&&home(s)&&!!(s.film.tour||s.film.ring==='warning');
}
const approachExit=unit=>unit===apartment?'Zum Treppenhaus':unit==='lobby'?'Zur Haustür':'Zum Empfang';
const streetBank=entranceFor(buildingFor(sites.bank));

export function resumeCampaign(s) {
  if(s.jail || !s.money)loseBag(s);
  // The slot applies its rating *after* deserialisation. Keep story checkpoints
  // intact here and validate the mode at each entrance and when importing.
  // The side door did not exist in older saves. An incomplete new checkpoint
  // may have lost its payload, so recover in the vault before allowing escape.
  if(s.film.scene==='service' && !s.film.bundles) s.film.scene='vault';
  if (inWard(s) && (s.interior !== HOME_ID || s.unit !== apartment)) startInFlat(s);
  if(s.film.scene==='approach'){
    // Old or interrupted saves must never skip the walk or strand a player.
    const indoors=s.interior===HOME_ID&&[apartment,'stairs:1','lobby'].includes(s.unit);
    if(!indoors&&(s.interior||s.inCar||!inRoute('approach',s.x,s.z)))startInFlat(s);
  }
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
export function filmPoint(s,forAction=false) {
  const shift=!forAction&&firstShiftExit(s);
  if(!shift&&!forAction&&deferRentGuide(s))return null;
  switch (shift?'approach':s.film.scene) {
    case 'inver':
      if(storyRing(s)||s.film.tour)return null;
      if(s.interior===HOME_ID){
        const {exit}=roomLayout(s.interior,s.unit);
        return {...exit,label:s.unit==='lobby'?'Zur Heimgarage':s.unit.startsWith('stairs:')?'Zum Empfang':'Zum Treppenhaus',
          detail:'Inver · Auto holen',markerOnly:true};
      }
      return null;
    case 'approach':{
      if(!s.interior)return null;
      const exit=roomLayout(s.interior,s.unit).exit;
      return {...exit,label:approachExit(s.unit),detail:s.unit===apartment?'Wohnungstür':s.unit==='lobby'?'Ausgang':'Tür zum Erdgeschoss',
        action:s.unit===apartment?'visit:stairs:1':s.unit==='lobby'?'exit-building':'visit:lobby',markerOnly:true};
    }
    case 'ward': return s.film.firstSteps?
      {...point(charger.x,charger.z,'Handy holen','Beim Sofa',1.35),markerOnly:true}:
      point(desk.x,desk.z,'Zum Brief','Küchentisch · Miete',2.27);
    case 'letter': return point(desk.x,desk.z,'Mahnung lesen','Miete · $180 bis morgen',2.57);
    case 'promise': return point(-1.45,-4.03,'Rucksack nehmen','Zur Stadtbank aufbrechen',2.17);
    case 'bag': return point(0, .35, 'Inventar öffnen', 'Pistole ausrüsten', 30);
    case 'counter': return point(teller.x,teller.z,'Juri ansprechen','Schalter 2',2.88);
    case 'till':
      if(canTakeCard(s)) return point(teller.x,teller.z,'Dienstkarte nehmen','Schalter 2 · Alternative zur Granate',2.2);
      if(canAskAgain(s)) return point(2.16,3.9,'Juri erneut fragen','Tresorcode',askRange);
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
      if(atWarehouse(s)&&!s.film.lostBag)return point(0,.12,'Kira ansprechen','Tasche am grünen Tisch abgeben',2.66);
      if(s.interior!==garage)return null;
      const t=workTask(s.film);
      return t?point(t[0],t[1],t[2],s.film.workStep+'/3 · '+t[3],1.77):
        point(0,.2,'Kira ansprechen','Hebebühne',2.5);
    }
    case 'stand': case 'raid': return atWarehouse(s)?guardPoint(s):null;
    case 'home': if(atWarehouse(s))return {...roomLayout(refuge,'').exit,label:'Lager verlassen',detail:'Marktgasse 17 · Wohnung 101',markerOnly:true}; return null;
    case 'profession': return home(s) ? {...point(0,0,'Beruf wählen','Stellenangebote',30),fixed:true} : null;
    case 'dealer': return s.unit === 'night' ? point(0, 1.65, 'Nela ansprechen', 'Nachtmarkt', 2.85) : null;
    case 'pay': return !home(s)||needsShift(s)?null:s.film.rentCancelled?
      point(desk.x,desk.z,'Abrechnung lesen','Keine Abbuchung · $0',2.57):
      point(desk.x,desk.z,'Miete überweisen','$180 · Wohnung 101',2.57);
    default: return null;
  }
}
export function filmObjective(s) {
  if(deferRentGuide(s))return null;
  const stage = s.film.scene;
  if(needsShift(s))return {...pizzeria,label:'Nächste Schicht · Bei Sofia'};
  if(stage==='approach')return {...streetBank,label:'Zur Stadtbank · Goldene Spur'};
  if(stage==='inver')return storyRing(s)||s.film.tour?null:inverObjective(s);
  if(stage==='landing')return {...entranceFor(buildingFor(HOME_ID)),label:'Zur Wohnung 101 · Beruf wählen'};
  if(stage==='evade' && hasLoot(s) && !s.film.lostBag)return {...entranceFor(buildingFor(refuge)),label:'Verstecken · Garage am Kanalhof'};
  if(stage==='hideout') {
    if(atWarehouse(s)&&!s.film.lostBag)return filmPoint(s);
    if(s.film.lostBag)return {...entranceFor(buildingFor(garage)),label:workTask(s.film)?.[2]||'Werkstatt West · Nachtschicht'};
    return {...entranceFor(buildingFor(refuge)),label:'Kira treffen · Garage am Kanalhof'};
  }
  if(stage==='shelter') return {...entranceFor(buildingFor(refuge)),label:'Verstecken · Kanalstrasse 10'};
  if(stage==='stand'||stage==='raid')return filmPoint(s);
  if(stage==='home'||stage==='profession'||(stage==='free' && s.film.lesson)) return {...entranceFor(buildingFor(HOME_ID)),label:'Heimweg · Nach Hause'};
  const id = stage === 'dealer' ? sites.night : stage === 'pay' ? HOME_ID : null;
  if (!id) return null;
  if(stage==='pay'&&s.film.rentCancelled)return {...entranceFor(buildingFor(id)),label:'Abrechnung · Wohnung 101'};
  return { ...entranceFor(buildingFor(id)), label: stage === 'dealer' ? 'Nela am Nachtmarkt treffen · Unter der Bahnbrücke' : 'Miete zahlen · Marktgasse 17, Wohnung 101' };
}
export function filmAction(s) {
  const p = filmPoint(s,true);
  if (!p || p.markerOnly || Math.hypot(s.x - p.x, s.z - p.z) > p.radius) return null;
  const action={ ...p, id: 'film:' + s.film.scene };
  if(s.film.scene==='ward')action.alternate={id:'film:call-vera',label:'Vera anrufen'};
  if(s.film.scene==='till'&&!s.film.juriDown&&onLock(s)&&canAskAgain(s))
    action.alternate={id:'film:open-pad',label:'Tresor öffnen'};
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
    s.events.push({type:'subtitle',speaker:'Tobi · Anruf',caller:'tobi',text:'Ich bleib dran. Zehn Sekunden vor der Streife melde ich mich. Die Westtür ist hinten im Personalgang.'});
    s.saveDue=true;
    return true;
  }
  if (stage==='ward' && id!=='film:call-vera'){
    advance(s,'promise');
    storyInsert(s,'notice');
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
    if(s.film.directed){
      s.life.item='none';
      s.life.pistol=1;
      s.aiming=s.scoped=false;
      s.journal.waypoint=null;
      s.heading=Math.atan2(-s.x,roomLayout(HOME_ID,apartment).exit.z-s.z);
      advance(s,'approach');
      return true;
    }
    s.clockOffset += 38 / 60;
    updateClock(s);
    placeInside(s, sites.bank, 'bank');
    // The hood is already on in the final frame of the decision film.
    delete s.film.maskAt;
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
    delete s.film.answerUntil;
  }
  if (stage === 'till') {
    delete s.film.answerUntil;
    s.aiming=false;
    s.film.reply='';
    if(canTakeCard(s)){
      s.film.keycard=true;
      s.saveDue=true;
      s.events.push({type:'notification',text:'Dienstkarte · Am Tresor einsetzen'});
    }else if(id!=='film:open-pad'&&canAskAgain(s)) s.film.talking=true;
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
    cut(s,safePickups[i],moneyPoints[i],{story:true});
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
    s.heading=atWarehouse(s)?Math.atan2(-s.x,3.06-s.z):Math.atan2(.55-s.x,1.37-s.z);
  }
  if(stage==='profession') s.openPanel='profession';
  if (stage === 'dealer') {
    s.life.training = false;
    advance(s, 'pay');
    cut(s,'night-market',castMember(s,'dealer'));
    s.openPanel = 'market';
  }
  if (stage === 'pay') {
    if(s.film.rentCancelled){
      s.film.chosen='care';
      advance(s,'end');
      s.events.push({type:'notification',text:'Miete ausgesetzt · Keine Abbuchung'});
      return true;
    }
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
    } else if(['counter','till'].includes(f.scene)&&f.code)finishCode(s);
    else f.talking=false;
    return true;
  }
  if(choice==='back') {delete f.answerUntil;f.reply='';return true;}
  if(f.scene==='ward' && f.reply && choice==='read'){
    // "Mahnung lesen" is a continuation of the current reply. Go straight
    // to the same film as the walk-up trigger instead of opening a new menu.
    advance(s,'promise');
    storyInsert(s,'notice');
    return true;
  }
  if(f.reply && choice!=='aside') return false;
  if(f.scene==='promise'){
    if(f.packed||!['water','meal'].includes(choice))return false;
    f.packed=choice;
    s.life[choice]++;
    f.talking=false;
    s.saveDue=true;
    s.events.push({type:'notification',text:(choice==='water'?'Wasser':'Proviant')+' im Rucksack · Kira wartet am Kanalhof.'});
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
    if(f.lostBag&&choice==='work'&&!f.workStep&&!atWarehouse(s)){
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
      if(atWarehouse(s)&&s.rating==='brutal'){
        // One room, one handover. The shot of the group leaving is followed
        // by the knock in the same doorway. No second waypoint or travel.
        f.hideBy=0;
        if(f.entrusted)storyInsert(s,'parcel',false);
        f.scene='stand';
        if(takePosition(s)){
          advance(s,'raid');
          if(f.entrusted){s.storyClip='parcel';s.nextStoryClip='knock';}
        }
      }else{
        f.hideBy=s.time+300;
        advance(s,'shelter');
      }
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
        (f.rentCancelled?'':missing?' Für die Miete fehlen $'+missing+'. Sofia sucht noch Kuriere.':' Das reicht für die Miete.')+
        (f.juriDown?'':f.exitRoute==='service'?' Juri hat die Westtür gemeldet.':f.exitRoute==='front'?' Juri hat dich am Eingang gesehen.':'');
    } else if(choice==='ask' || choice==='loan') {
      if(choice==='loan')cut(s,'enough',castMember(s,'kira-garage'));
      f.reply=choice==='ask'?'Handy → Fahrschule → Punktlandung. Fahr 30 und bremse im gelben Feld.':
        f.lostBag&&f.workStep===0?'Für die Nachtschicht gibt es neunzig Dollar. Den Rest verdienst du mit Aufträgen.':
        f.rentCancelled?'Ich bringe den Umschlag zu dir nach Hause.':'Ich behalte bis zu 180 Dollar für die Miete. Zu Hause kriegst du sie zurück.';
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
    f.reply=tellerCode(f.code);
    f.answerUntil=s.time+4.15;
    f.answerX=s.x;
    f.answerZ=s.z;
    s.saveDue=true;
  } else if(f.scene==='counter' && (choice==='shove'||(choice==='aside' && f.code))) {
    f.pushed=choice==='shove';
    if(f.pushed)cut(s,'stand-aside',castMember(s,'banker'));
    else cut(s,'quiet-exit',castMember(s,'banker'),{story:true});
    advance(s,'till',f.pushed?'Hey! Schon gut. Ich gehe zur Seite.':'Ich gehe zur Seite. Dahinter ist die runde Tür.');
  } else return false;
  return true;
}

function finishCode(s){
  const f=s.film;
  delete f.answerUntil;
  if(f.scene==='counter'){
    advance(s,'till','Ich mach Platz.');
    s.heading=Math.atan2(-s.x,bankDoor.z-s.z);
  }else{
    f.reply='';
    f.talking=false;
  }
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
  // The west exit opens onto another facade. Frame the route north along
  // the lane, keeping the third-person boom clear of the bank behind Milo.
  if(s.film.exitRoute==='service'){
    const bank=buildingFor(sites.bank);
    const clearance=bank.x-bank.w*.5-s.x-.48;
    s.heading=-Math.atan2(Math.max(0,Math.min(1.6,clearance)),5.4);
  }else{
    // The front door opens on a narrow pavement. Face west along the
    // escape route so the third-person lens cannot collapse into the wall.
    s.heading=-Math.PI/2;
  }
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
  if(f.scene==='approach'&&!s.interior&&!s.inCar&&!s.storyClip&&!s.arrest&&!s.defeat&&
     s.knockedAt==null&&!s.jail&&Math.hypot(s.x-streetBank.x,s.z-streetBank.z)<2.1){
    placeInside(s,sites.bank,'bank');
    delete f.maskAt;
    s.life.unlocked=true;
    s.life.pistol=1;
    s.life.item='none';
    s.journal.waypoint=null;
    advance(s,'bag');
    return;
  }
  if(f.firstSteps&&f.scene==='ward'&&!s.storyClip&&!s.handsetOpen&&
      Math.hypot(s.x-charger.x,s.z-charger.z)<1.55){
    f.firstSteps=false;
    s.events.push({type:'notification',text:'Handy eingesteckt'});
    s.saveDue=true;
  }
  if(f.tour&&!home(s)&&!s.jail&&!s.defeat&&!s.arrest){f.tour=0;s.saveDue=true;}
  if(f.scene==='ward' && !f.firstSteps && !f.talking && !s.storyClip && !s.handsetOpen &&
      s.time-f.since>.55 && Math.hypot(s.x-desk.x,s.z-desk.z)<1.72){
    useFilm(s,'film:ward');
  }
  if(f.talking&&f.answerUntil&&f.code&&['counter','till'].includes(f.scene)&&
      (s.time>=f.answerUntil||Math.hypot(s.x-f.answerX,s.z-f.answerZ)>.46||!filmAction(s)||s.aiming))finishCode(s);
  if(atWarehouse(s)&&!f.lostBag&&['evade','hideout'].includes(f.scene)&&!s.arrest&&!s.detained&&!s.defeat&&!s.police.interview){
    if(f.scene==='evade'||!f.arrived){
      f.arrived=true;
      f.dispatchAt=0;
      s.insideKanalhof=true;
      // The arrival film crosses the threshold. Resume beyond the open door.
      s.z=Math.max(s.z,-3.04);
      s.life.item='none';
      s.aiming=s.scoped=false;
      if(f.scene!=='hideout')advance(s,'hideout');
      if(!f.sawPatrol){
        s.storyClip='lookout';
        f.sawPatrol=true;
        storyInsert(s,'arrival',false);
        s.nextStoryClip='arrival';
      }
      s.saveDue=true;
    }
  }
  if(!f.lostBag && (s.jail || !s.money))loseBag(s);
  // Only a completed lift credits the balance. A mid-lift save resumes the
  // same bundle, and the next interactive target appears after settlement.
  if(f.scene==='vault' && Number.isFinite(f.collectingAt) && s.time-f.collectingAt>=packingTime){
    f.collectingAt=null;
    // The balance HUD announces the gain. An extra toast would carry the
    // previous bundle's count into the next lift.
    s.money+=bundles[f.bundles++];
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
  // The older workshop route also uses the passing patrol shot.
  if(f.scene==='evade' && !f.sawPatrol && s.stars && s.police.active && s.interior &&
    s.interior===garage && !s.jail && !s.arrest && !s.detained && !s.defeat &&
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
  if(f.keypad && (!onLock(s)||s.aiming)) f.keypad=false;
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
    s.events.push({type:'subtitle',speaker:'Tobi · Funk',text:remaining>0?'Noch '+remaining+' Sekunden! Kira wartet am Kanalhof.':'Sie sind unterwegs! Melde dich bei Kira.'});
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
    const firstJob=Object.values(s.profession?.cleared||{}).some(count=>count>0);
    s.events.push({ type:'notification',text:firstJob&&!s.profession.stormDone?
      'Wohnung gesichert · Kiras Sonderflug im Handy unter Beruf → Sturmvogel':
      'Wohnung gesichert · Neue Aufträge unter Karriere → Maras B-Seite' });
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
  if(shot==='hideout'&&s.manualView!==shot&&atWarehouse(s)&&!s.film.lostBag&&!s.film.talking&&
      !s.aiming&&!s.stillCuts&&!s.jumpAge&&s.z<-.7&&Math.cos(s.heading)>.52){
    // The wall is close behind the entrance. See the faces at the far end
    // over Milo's shoulder instead of aiming into the floor at his feet.
    const blend=between((s.z+2.9)/2.2,0,1);
    return {eye:[s.x-.90,2.09,s.z-1.47],aim:[0,1.28,2.5],mix:blend,fov:62};
  }
  if(s.film.talking && shot==='hideout') return atWarehouse(s)?
    {eye:[s.x-.86,2.13,s.z-1.37],aim:[0,1.22,3.06],mix:0,fov:49}:
    {eye:[s.x-.87,1.97,s.z-1.76],aim:[.21,1.28,1.37],mix:0};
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
  if (shot === 'bag') return { eye: [1.18 - .47*t,2.53 - .23*t,-6.41], aim: [-.2,1.52,1.65], mix };
  if (shot === 'letter') return { eye: [desk.x+.59,2.14,desk.z+.24], aim: [desk.x,.77,desk.z], mix };
  return null;
}
