import { storyInsert } from './story-player.mjs';
import { roundsLeft } from './rounds.mjs';
import {skyline,tracks,storms,hasClearance,forestActor,airTarget,airHint,airAction,stormSpeaker,
  resupply,fieldLines,relayId,villaId,collarSite,balconyActors,guardCount,guardsDown,sentryId} from './summit.mjs';
import {strikeRelay} from './city-damage.mjs';
import {renderShifts,shiftTime} from './shift-ui.mjs';
import { places, buildingFor, berths, HOME_ID } from './map.mjs';
import { terrainHeight,trainStops } from './island.mjs';
import { highStreet } from './high-street.mjs';
import { secondShift,shiftTitle } from './signal-stories.mjs';
import { computerAction,deskMove } from './desk.mjs';
import { roomFor } from './habitat.mjs';
import { raiseAlarm } from './patrol.mjs';
import { reportIncident } from './living.mjs';
import {ticket,gradeFor} from './dispatch-board.mjs';
import {stationSignal,underCover} from './ridge-hut.mjs';

export const roles = {
  courier: ['Pizza-Kurier','Mit Sofia die Stadt kennenlernen. Halte die Pizza warm und finde neue Kunden.','food'],
  robber: ['Räuber','Für Kira riskante Coups planen, Beute abholen und die Verfolger abschütteln.','bag'],
  hitman: ['Hitman','Ziele identifizieren, den Auftrag erfüllen und Westkai lebend verlassen.','aim'],
  officer: ['Polizist','Spuren sichern, Menschen retten und Verdächtige festnehmen.','shield']
};
const keys=Object.keys(roles);
export const supervisors={courier:'Sofia',robber:'Kira',officer:'Leitstelle',hitman:'Unbekannt'};
export const endOfShift={
  courier:'Der letzte Tisch ist leer. Zum ersten Mal rieche ich das Meer statt Knoblauch.',
  robber:'Auf Papier gehört die Stadt jetzt uns. Die Miete ist trotzdem am Ersten fällig.',
  officer:'Das Licht ist wieder da. Ausgerechnet die Kaffeemaschine bleibt dunkel.',
  hitman:'Endlich Ruhe. Ich lasse das Telefon noch ein bisschen klingeln.'
};
export const accepted={
  courier:'Gut. Eine warme Mahlzeit für eine halbe Stadt. Was kann schon schiefgehen?',
  robber:'Kira hat Arbeit. Dafür brauche ich heute wohl mehr als nur einen Schlüssel.',
  officer:'Erste Nacht auf Streife. Ich sollte wohl erst mal das Blaulicht finden.',
  hitman:'Keine Namen im Telefon. Nur eine Stimme und der nächste Treffpunkt.'
};
const int=(n,limit)=>Number.isInteger(n)?Math.max(0,Math.min(limit,n)):0;
export function restoreProfession(raw,time=Infinity,rating,loadingSave=false){
  const role=keys.includes(raw?.role) && (rating!=='friendly'||raw.role==='courier')?raw.role:null;
  const cleared=Object.fromEntries(keys.map(k=>[k,int(raw?.cleared?.[k],missions[k].length)]));
  const rank=role?cleared[role]:0;
  const completed=Object.fromEntries(keys.map(k=>[k,int(raw?.completed?.[k],9999999)]));
  const replayed=Object.fromEntries(keys.map(k=>[k,int(raw?.replayed?.[k],9999)]));
  const slot=role && (rank||replayed[role]||completed[role]) && Number.isInteger(raw?.slot) && raw.slot>=0 && raw.slot<=2?raw.slot:null;
  const storm=role&&slot==null&&raw?.stormDone!==true&&Object.hasOwn(storms,raw?.storm)&&
    (!rating||raw.storm===(rating==='friendly'?'rescue':'strike'))?raw.storm:null;
  // Pre-update jobs have different step coordinates. Keep the route, pay and
  // targets of an accepted contract, then switch to the new series on finish.
  const legacy=role==='hitman'&&slot==null&&!storm&&Object.hasOwn(oldJobs,rank)&&
    (raw?.legacy===true||loadingSave&&raw?.edition==null);
  const main=role && (slot!=null?boardJob(role,completed[role],slot):storm?storms[storm]:legacy?oldJobs[rank]:missions[role][rank]);
  const branch=raw?.branch===true && raw.stage>0 && branches.get(main);
  const active=!!main && (raw?.storm==null||!!storm) && raw?.active===true && Number.isInteger(raw.stage) &&
    raw.stage>=0 && raw.stage<(branch||main).steps.length;
  return {role,cleared,completed,replayed,slot:active?slot:null,active,stage:active?raw.stage:0,branch:active && !!branch,
    edition:1,legacy:active&&legacy,storm:active?storm:null,stormDone:raw?.stormDone===true,
    started:active && Number.isFinite(raw.started)?Math.min(time,Math.max(0,raw.started)):0,
    retryAt:active && Number.isFinite(raw.retryAt) && raw.retryAt>time?
      Math.min(time+((branch||main).steps[raw.stage].kind==='target'?60:.45),raw.retryAt):0,
    attempt:active?int(raw.attempt,999999):0,
    ...(active&&main===skyline&&raw.stage===1&&Array.isArray(raw.guards)?
      {guards:[...new Set(raw.guards.slice(0,guardCount).filter(i=>Number.isInteger(i)&&i>=0&&i<guardCount))]}:{}),
    ...(active&&main===tracks&&raw.stage>=3&&Number.isFinite(raw.beastAt)?
      {beastAt:Math.max(0,Math.min(time,raw.beastAt))}:{}),
    mistakes:active?int(raw.mistakes,99):0,best:int(raw?.best,999999),rounds:int(raw?.rounds,9999)};
}
function allowed(s,k){
  if(s.film.peaceful&&s.film.scene==='pay'&&k!=='courier')return false;
  return (s.rating==='brutal'||k==='courier') && ['profession','free','pay','end'].includes(s.film.scene) && !s.jail && !s.arrest && !s.defeat;
}
export function join(s,k){
  if(!Object.hasOwn(roles,k)||!allowed(s,k)||s.profession.active)return false;
  s.profession.role=k;
  if(s.city){s.city.workAt=s.time+7;s.city.offered='';}
  s.journal.waypoint=null;
  s.saveDue=true;
  // The first selection cuts directly to Nela's call. Avoid two simultaneous lines.
  if(s.film?.scene!=='profession')s.events.push({type:'subtitle',speaker:'Milo',text:accepted[k]});
  return true;
}
export function renderProfession(tools) {
  const {state:s,close,changed,panel,message}=tools;
  const p=s.profession,key=p.role,first=s.film.scene==='profession';
  const history=missions[key]||[],n=p.cleared[key]||0;
  const ready=hasRadio(p),active=!!p.active;
  const liveSlot=active&&p.slot!=null;
  const special=active&&p.storm;
  const stage=active?p.stage:0;
  const branch=branches.get(history[n]);
  const current=liveSlot?boardJob(key,p.completed[key],p.slot):special?storms[special]:p.legacy?oldJobs[n]:(p.branch&&branch)||history[n];
  const left=current?bonusSeconds(s,current):0;
  function accept(slot){
    if(slot==null?!startContract(s):!startDispatch(s,slot)){
      message(blockedBy(s)||'Beende zuerst das laufende Kapitel.');
      return;
    }
    changed();
    close();
  }
  const picks=keys.filter(k=>allowed(s,k)).map(k=>({
    key:k,title:roles[k][0],detail:roles[k][1],disabled:!first&&p.role===k,count:p.cleared[k],total:missions[k].length,
    choose(){
      if(!join(s,k))return;
      changed();
      if(first)close();else panel('profession');
    }
  }));
  const offers=ready&&!active?[0,1,2].map(slot=>({
    ...boardJob(key,p.completed[key],slot),slot,accept:()=>accept(slot)
  })):[];
  renderShifts(tools,{
    key,first,n,liveSlot,active,stage,current,history,offers,roles:picks,special,
    extra:!active&&hasClearance(s)&&!p.stormDone?storms[s.rating==='friendly'?'rescue':'strike']:null,
    launch(){
      const closed=s.siteDamage?.closed?.[relayId];
      if(closed&&s.rating==='brutal'){
        message('Südhof gesperrt · Noch '+shiftTime(Math.max(0,Math.ceil(closed.until-s.time))));
        return;
      }
      if(!startStorm(s)){message(blockedBy(s)||'Beende zuerst den aktuellen Einsatz.');return;}
      changed();close();
    },
    title:roles[key]?.[0],total:history.length,size:firstShiftSize,finished:!current,
    arc:shiftTitle,season:n<firstShiftSize?1:2,episode:n%firstShiftSize+1,
    best:p.best,rank:gradeFor(p.completed[key]||0),radioCount:p.completed[key]||0,
    who:special?stormSpeaker:supervisors[key],branch:!liveSlot&&!special&&!stage?branch:null,goal:active?professionGoal(s):null,
    eligible:!p.mistakes&&left>0,left,bonus:current?bonusPay(current):0,
    block:blockedBy(s),accept:()=>accept(null),
    stop(){
      if(!p.active)return;
      resetContract(p);s.journal.waypoint=null;changed();panel('profession');
    },
    restart(){
      if(p.active||p.cleared[key]!==history.length)return;
      p.replayed[key]++;p.cleared[key]=0;p.rounds++;if(s.city){s.city.offered='';s.city.workAt=s.time+7;}changed();panel('profession');
    }
  });
}

const locations=new Map(places.map(o=>[o.id,o]));
for(const [id,shop] of Object.entries(highStreet)){
  const building=buildingFor(id);
  if(building)locations.set(locations.has(shop.display)?'shop-'+shop.display:shop.display,{...building.door,name:shop.title});
}
for(const stop of trainStops)locations.set(stop.id,stop);
locations.set('flat-pc',{...buildingFor(HOME_ID).door,name:'Wohnung 101 · Computer'});
for(const [key,bid] of Object.entries({clinic:'b:-2:0:0',bank:'b:0:0:3',museum:'b:0:-2:1',dealer:'b:-3:-7:3',villa:'b:land:adler:4',farm:'b:land:reben:1',hide:'b:-3:1:1'})){
  const b=buildingFor(bid);
  if(b)locations.set(key,{...b.door,name:b.name});
}
for(const [id,name,x,z] of [['ridge','Südkopf · Aussicht',52.1,549.5],['pass','Passhöhe',260,537],
    ['air','Startbahn West',berths.plane.x,berths.plane.z],['flight','Über der Küste',-25,-390],
    ['hangar','Westlicher Hangar',60,-335],['buoy','Nordboje',-306,410],['pier','Bootssteg',-268,440]]){
  locations.set(id,{x,z,name});
}

const step=(at,label,kind='use',extra={})=>{
  if(!locations.has(at))throw Error('Unknown contract location '+at);
  const {x,z,name}=locations.get(at);
  return {at,x,z,name,label,kind,...extra};
};
const take=(a,l)=>step(a,l,'take'), drop=(a,l)=>step(a,l,'drop');
const time=(a,l)=>step(a,l,'timing'), drive=(a,l)=>step(a,l,'drive');
const quiet=(a,l)=>step(a,l,'quiet'), steal=(a,l)=>step(a,l,'theft');
const inspect=(a,l)=>step(a,l,'inspect'), rescue=(a,l)=>step(a,l,'rescue');
const suspect=(a,l)=>step(a,l,'arrest'), target=(a,name,range=0)=>step(a,name+' identifizieren und treffen','target',{target:name,range});
const fly=(a,l)=>step(a,l,'fly');
const signal=(author,subject,answer)=>step('flat-pc','Am PC ein Signal verbinden','signal',{mail:{author,subject,answer}});
function train(from,to){
  const dest=locations.get('rail-'+to);
  if(!dest||from===to)throw Error('Invalid train assignment');
  return step('rail-'+from,'Inselbahn nach '+dest.title,'train',{arrival:dest});
}
const mission=(title,story,pay,...steps)=>({title,story,pay,steps});

const oldJobs={
  0:mission('Roter Faden','Ein Bandenmitglied trägt die rote Jacke. Verwechsle niemanden.',66,take('dealer','Auftragsfoto holen'),target('harbor','Viktor'),quiet('hide','Verfolger abschütteln')),
  2:mission('Kleingeld','Ein Erpresser lauert am Kiosk.',84,inspect('cafe','Hinweis abholen'),target('tea-kiosk','Bernd'),quiet('garden','Spuren verwischen'))
};
export const specialBriefs=[...Object.values(oldJobs),...Object.values(storms)];

export const missions={
  courier:[
    mission('Noch warm','Hol die Margherita bei mir ab und bring sie Lu am Kanal.',28,take('pizzeria','Margherita abholen'),drop('delivery','Lu die Pizza übergeben')),
    mission('Vier Käse, zwei Türen','Die Werkstatt macht Pause. Teile die Bestellung am Kiosk auf.',38,take('pizzeria','Familienpizza abholen'),time('tea-kiosk','Stücke gleichmässig teilen'),drop('garage','Dem Team servieren')),
    mission('Das fehlende Basilikum','Mein Basilikum ist alle. Frag Ari am letzten Marktstand.',46,take('market','Basilikum holen'),time('pizzeria','Teig schwenken'),drop('cafe','Zur Mittagspause liefern')),
    mission('Schichtwechsel','Die Leitstelle wartet auf sechs Kartons. Bring einen Wagen mit.',55,take('pizzeria','Grossbestellung einladen'),drive('police','Zur Wache fahren'),drop('police','Schichtleiterin beliefern')),
    mission('Vor dem Abpfiff','Zwei Teams, zwei Tore. Verteile die Bestellungen vor dem Finale.',64,take('pizzeria','Stadionbox holen'),drive('sports','Zum Sportplatz fahren'),drop('sports','Heimteam bedienen'),drop('park','Gäste im Park finden')),
    mission('Über den Dächern','Das Foto-Team hat Hunger. Geh die letzte Serpentine zu Fuss.',75,take('cafe','Kühlbox holen'),drive('lookout','Zum Aussichtspunkt fahren'),time('photo-hillside','Box ausbalancieren'),drop('lookout','Den Fotografen beliefern')),
    mission('Kein Trinkgeld in Münzen','Die Musiker am Pier bezahlen mit einer Schallplatte.',83,take('pizzeria','Pizza Bianco holen'),drop('harbor','Die Band beliefern'),take('quay-office','Single abholen'),drop('home','Platte heimbringen')),
    mission('Die Kinopremiere','Zur Premiere riecht der ganze Saal nach Knoblauch.',94,take('market','Knoblauchöl holen'),time('restaurant','Pizzabrote rösten'),drop('cinema','Zur Premiere servieren')),
    mission('Nachtfähre','Von der Werft über den Markt. Lass nichts vom Stapel fallen.',103,take('restaurant','Spätschicht einpacken'),drive('shipyard','Zur Werft fahren'),time('shipyard','Kartons stapeln'),drop('flea-market','Letzte Kiste ausliefern')),
    mission('Rote Augen','Eine Nachtschicht am Flughafen. Du kennst die Abkürzung.',114,take('pizzeria','Zwei Bleche abholen'),drive('hangar','Unter der Zufahrt durchfahren'),drop('airport','Crews am Terminal beliefern')),
    mission('Dünne Luft','Der Ofen im Bergdorf ist kaputt. Übernimm die ganze Runde.',132,take('restaurant','Bergmenü einladen'),drive('pass','Passhöhe erreichen'),drop('farm','Im Weinberg liefern'),drop('villa','Letzten Karton abgeben')),
    mission('Sofias Schlüssel','Erst zum Sportstudio, dann zum Bahnhof. Wenn du zurück bist, gehört dir der Schlüssel.',175,time('pizzeria','Ofen einstellen'),take('pizzeria','Bestellungen sortieren'),drop('gym','Erster Halt'),drop('station','Zweiter Halt'),drive('pizzeria','Zurück zum Laden'),drop('pizzeria','Schicht abschliessen'))
  ],
  robber:[
    mission('Pfandflaschen','Mein Lagerbuch ist weg. Sieh in der roten Kiste am Markt nach.',43,inspect('market','Die rote Kiste prüfen'),steal('quay-office','Lagerbuch mitnehmen'),quiet('hide','Buch verstecken')),
    mission('Falsche Fracht','Im Hafen hat jemand die Etiketten vertauscht.',52,time('harbor','Kranzeichen lesen'),steal('courier','Paket entwenden'),quiet('garage','Kira das Paket geben')),
    mission('Die Schattenkopie','Das Museum will seine alte Inventarliste zurück.',68,take('dealer','Leere Rolle abholen'),time('museum','Siegel abzeichnen'),steal('museum','Kopie einstecken'),quiet('garden','Kopie deponieren')),
    mission('Schlüssel ohne Zimmer','Vor dem Kino liegt ein Garderobenschlüssel.',79,take('cinema','Schlüssel aufheben'),steal('arcade','Gewinnmarken holen'),drive('station','Zum Bahnhof fahren'),quiet('restaurant','Marken tauschen')),
    mission('Der vierte Umschlag','Das Paket darf die Stadt keinesfalls mit dem Zug verlassen.',87,inspect('station','Gleis prüfen'),time('flea-market','Schliessfach zuordnen'),steal('station','Umschlag sichern'),quiet('park','Übergabe im Grünen')),
    mission('Die letzte Vorstellung','Ein Sammler hat die Originalrolle versteckt.',98,inspect('cinema','Auf das Signal warten'),steal('shipyard','Filmrolle beschaffen'),quiet('beach','Film am Strand abgeben')),
    mission('Samt und Staub','Ein falsches Gemälde soll eine echte Fälschung ersetzen.',108,take('garage','Attrappe abholen'),time('villa','Rahmen ausrichten'),steal('villa','Bilder tauschen'),quiet('farm','Rückzug zum Hof')),
    mission('Doppelboden','Ein Schmuggler hat den Beleg unter dem Boden versteckt.',122,drive('construction','Zum Bauzaun fahren'),inspect('sports','Kreidemarke finden'),time('construction','Bodenplatte anheben'),steal('construction','Beleg bergen'),quiet('hide','Untertauchen')),
    mission('Blinde Passagiere','Zwei Koffer müssen vor dem Abflug weg.',135,steal('airport','Koffer A holen'),steal('hangar','Koffer B holen'),drive('dealer','Am Nachtmarkt halten'),quiet('garage','Koffer aufteilen')),
    mission('Scherben bringen Glück','Ich brauche drei Stücke Glas. Hol zuerst das blaue aus dem Einkaufszentrum.',148,steal('mall','Blaues Glas holen'),time('museum','Farbe prüfen'),steal('cafe','Rotes Glas holen'),steal('market','Grünes Glas holen'),quiet('home','Mosaik sichern')),
    mission('Luftpost','Ein Funktransponder soll über der Küste aktiviert werden.',162,take('hangar','Sender einstecken'),fly('flight','Mit dem Flugzeug zum Abwurfpunkt'),time('airport','Sendecode bestätigen'),quiet('dealer','Funkgerät abgeben')),
    mission('Kiras letzter Coup','Eine letzte Runde durch die Bankfiliale, diesmal mit falschen Diamanten.',215,take('villa','Ersatzsteine holen'),inspect('bank','Wachwechsel beobachten'),time('bank','Steine abwiegen'),steal('bank','Diamanten sichern'),drive('harbor','Ans Wasser fahren'),quiet('garage','Beute teilen'))
  ],
  officer:[
    mission('Erste Streife','Zwei Aussagen passen nicht zusammen. Prüfe die Spuren.',34,take('police','Dienstausweis abholen'),inspect('cafe','Zeugin befragen'),drop('police','Bericht abgeben')),
    mission('Blechschaden','Am Kanal steht ein Unfallwagen quer.',47,drive('delivery','Zum Kanal fahren'),rescue('delivery','Fahrerin helfen'),inspect('courier','Kennzeichen aufnehmen')),
    mission('Taschenspieler','Ein Trickbetrüger gibt sich als Künstler aus.',58,inspect('market','Händler befragen'),suspect('tea-kiosk','Verdächtigen stellen'),drop('police','Aussagen abgeben')),
    mission('Kalte Spur','Ein Rad ist vom Bahnhof verschwunden.',66,inspect('station','Reifenspuren prüfen'),time('park','Profil vergleichen'),suspect('arcade','Dieb festnehmen')),
    mission('Küstenwache','Ein Notruf vom Strand. Die Bootscrew braucht Hilfe.',79,take('clinic','Rettungsset holen'),drive('beach','Zum Strand fahren'),rescue('pier','Matrosen retten'),drop('clinic','Fundstücke abgeben')),
    mission('Das Phantom','In der letzten Kinoreihe sitzt ein Erpresser.',88,inspect('cinema','Mit der Platzanweiserin reden'),time('arcade','Stimmen abgleichen'),suspect('cinema','Erpresser stellen')),
    mission('Nebelbank','Suche den vermissten Wanderer auf dem Pass.',99,inspect('lookout','Fernglas einstellen'),drive('pass','Zur Passhöhe fahren'),rescue('ridge','Wanderer versorgen'),drop('farm','Funkgerät abgeben')),
    mission('Baukontrolle','An der Baustelle fehlen Warnschilder.',112,drive('construction','Einsatzort erreichen'),time('construction','Absperrung aufstellen'),inspect('pond','Spur verfolgen'),suspect('sports','Saboteur stellen')),
    mission('Nachtschicht','Die Wache meldet drei Notfälle in einer Schicht.',125,rescue('gym','Sportler helfen'),inspect('bank','Alarm prüfen'),suspect('garage','Fahrer festnehmen'),drop('police','Schichtbericht senden')),
    mission('Die falsche Kiste','Jemand hat die Frachtpapiere der Werft gefälscht.',143,inspect('shipyard','Kiste fotografieren'),time('flea-market','Frachtbrief prüfen'),suspect('station','Kurier stellen'),drive('police','Zur Wache fahren')),
    mission('Über den Wolken','Ein Flugzeug meldet einen defekten Sender.',158,take('airport','Peilsender abholen'),fly('flight','Flugsignal über der Küste empfangen'),rescue('hangar','Crew versorgen'),time('airport','Flugbericht abschicken')),
    mission('Blaulicht','Die Hafenbande ist zurück. Koordiniere den Einsatz.',204,inspect('harbor','Hafenmeister befragen'),drive('quay-office','Spur verfolgen'),rescue('courier','Geisel helfen'),suspect('hide','Fahrer stellen'),suspect('dealer','Anführer festnehmen'),drop('police','Fall abschliessen'))
  ],
  hitman:[
    skyline,
    mission('Kalte Pizza','Die Bande bedroht die Pizzeria. Sofia hat einen Namen.',79,inspect('pizzeria','Sofia befragen'),target('market','Rico'),quiet('garage','Kira Bericht erstatten')),
    tracks,
    mission('Letzter Zug','Ein Kurier wartet auf den letzten Zug.',101,drive('station','Zum Nordbahnhof fahren'),target('cinema','Vito'),quiet('park','Am Teich untertauchen')),
    mission('Schwarzer Regen','Am Ufer treffen sich zwei Rivalen.',118,inspect('shipyard','Foto abgleichen'),target('flea-market','Lenn'),target('pier','Nico Grau'),quiet('beach','Anruf bestätigen')),
    mission('Fernblick','Nela hat eine Sniper. Teste das Visier auf freier Strecke.',133,take('dealer','Präzisionsauftrag abholen'),target('sports','Falk',32),quiet('park','Im Park warten')),
    mission('Adlerhöhe','Ein Schmugglerboss tritt zum Trinken auf seinen Balkon. Halte mindestens 95 m Abstand.',154,inspect('ridge','Aussichtspunkt erreichen'),target('villa','Silvio',95),quiet('pass','Zum Pass zurückziehen')),
    mission('Die zweite Uhr','Ein Doppelgänger am Strand warnt den Boss.',168,inspect('beach','Uhren vergleichen'),target('shipyard','Renzo',28),quiet('restaurant','Im Lokal melden')),
    mission('König der Kurven','Jemand verkauft die Pläne für die Rennstrecke.',185,drive('time-trial','Zur Startlinie fahren'),target('trial-east','Jonas'),target('trial-west','Eli'),quiet('trial-finish','Am Ziel aussteigen')),
    mission('Nachtflug','Bestätige das Signal aus der Luft. Die Spur führt zum Hangar.',204,fly('flight','Signal aus der Luft finden'),target('hangar','Benno',35),quiet('dealer','Den Sender zurückbringen')),
    mission('Letztes Licht','Zwei Wachen haben den Treffpunkt verlassen.',228,inspect('villa','Spuren auf der Terrasse prüfen'),target('farm','Vasco'),target('pass','Loris'),quiet('ridge','Bei der Aussicht warten')),
    mission('Funkstille','Die Hafenbande will Kira aus der Stadt vertreiben. Dies ist ihr letzter Auftrag.',275,take('garage','Das schwarze Dossier holen'),target('harbor','Otto'),drive('airport','Zum Flughafen fahren'),target('hangar','Mik'),target('villa','Rafael',95),quiet('home','Kira anrufen'))
  ]
};
export const firstShiftSize=missions.courier.length;
const shift=secondShift({mission,take,drop,drive,fly,time,inspect,rescue,quiet,steal,suspect,target,signal,train});
for(const role of keys)missions[role].push(...shift.episodes[role]);
// Both routes start at the same place. Only the explicit second action opts in.
const branches=new Map([
  [missions.courier[0],mission('Noch warm · Menü','Lu bestellt noch einen Eistee vom Kiosk.',40,
    missions.courier[0].steps[0],time('tea-kiosk','Eistee abfüllen'),drop('delivery','Menü an Lu übergeben'))],
  [missions.robber[0],mission('Pfandflaschen · Rückgabe','Mit dem Beleg vom Bahnhof gibt das Lager das Buch ohne Alarm heraus.',54,
    missions.robber[0].steps[0],inspect('station','Den Pfandbeleg suchen'),time('quay-office','Beleg am Schalter scannen'),quiet('hide','Kira das Original bringen'))]
]);
for(const [main,label,branch] of shift.variants)branches.set(main,{...branch,choice:label});
export const alternateMission=mission=>branches.get(mission);
function calculateLimit(m){
  let seconds=50;
  for(const [i,t] of m.steps.entries()){
    const prev=m.steps[i-1];
    if(prev)seconds+=Math.hypot(t.x-prev.x,t.z-prev.z)/4;
    seconds+=({theft:40,fly:85,target:65,drive:25,quiet:35,signal:90,train:140})[t.kind]||10;
  }
  return Math.ceil(seconds/5)*5;
}
const timeLimit=m=>m.limit || calculateLimit(m);
// Materialise only the offers on screen and the currently tracked job.
// A small bounded cache keeps navigation and active NPC queries allocation-free.
const jobs=new Map();
export function boardJob(role,n,slot){
  const id=role+'-'+n+'-'+slot;
  if(jobs.has(id))return jobs.get(id);
  const brief=ticket(role,n,slot);
  if(!brief)return null;
  const steps=brief.steps.map(t=>step(t.at,t.label,t.kind,t));
  const m={...brief,steps};
  m.limit=calculateLimit(m);
  m.pay=22+Math.min(55,n)*2+Math.ceil(m.limit/7)+({courier:0,officer:12,robber:18,hitman:25})[role];
  if(jobs.size>=16)jobs.delete(jobs.keys().next().value);
  jobs.set(id,m);
  return m;
}
const bonusPay=m=>Math.ceil(m.pay*.15);
const bonusSeconds=(s,m)=>Math.max(0,Math.ceil(timeLimit(m)-(s.profession.stage?s.time-s.profession.started:0)));
function resetContract(p){
  p.slot=null;
  delete p.beastAt;
  delete p.guards;
  Object.assign(p,{active:false,stage:0,branch:false,started:0,mistakes:0,retryAt:0,attempt:0,storm:null,legacy:false});
}
function blockedBy(s){
  if(s.pizzaTarget||s.courierTarget)return 'Schliesse zuerst deine Lieferung ab.';
  if(s.journeys?.active || s.trialIndex!=null)return 'Beende zuerst deine Fahrt.';
  if(s.careers?.active && !s.careers.active.paused)return 'Pausiere die laufende Schicht unter Karriere.';
  if(s.coast?.active && !s.coast.active.paused)return 'Pausiere zuerst die Küstenwache.';
  if(s.activities?.active)return 'Beende zuerst die laufende Aktivität.';
  return '';
}
// First equipment purchase at Nela's counter. The rent remains payable, but
// the active job guides the player back to the street, even after custody.
export function firstMarketContract(s,id){
  const p=s.profession;
  if(!p?.role || s.unit!=='night' || p.cleared[p.role] || p.replayed[p.role] ||
     p.active || s.detained || s.rating!=='brutal')return false;
  if(p.role==='hitman' && id==='sniper')return startContract(s);
  if(p.role!=='robber'||s.film.scene!=='pay'||!['ammo','sniper','compact','mg','grenade'].includes(id))return false;
  if(!startContract(s))return false;
  s.events.push({type:'notification',text:'Kira · Rote Kiste am Markt. Die Miete hat bis danach Zeit.'});
  return true;
}
export function startContract(s){
  const p=s.profession;
  if(!p.role||p.active||!allowed(s,p.role)||s.film.scene==='profession'||blockedBy(s)||!missions[p.role][p.cleared[p.role]])return false;
  resetContract(p);
  p.active=true;
  s.saveDue=true;
  s.journal.waypoint=null;
  s.events.push({type:'subtitle',speaker:supervisors[p.role],text:missions[p.role][p.cleared[p.role]].story});
  s.events.push({type:'notification',text:'Zeitbonus ab dem ersten Halt · '+professionGoal(s).name});
  return true;
}
export function startStorm(s){
  const p=s.profession;
  if(!hasClearance(s)||p.active||p.stormDone||!allowed(s,p.role)||s.film.scene==='profession'||blockedBy(s))return false;
  if(s.rating==='brutal'&&s.siteDamage?.closed?.[relayId])return false;
  resetContract(p);
  p.active=true;
  p.storm=s.rating==='friendly'?'rescue':'strike';
  s.journal.waypoint=null;s.saveDue=true;
  s.events.push({type:'subtitle',speaker:stormSpeaker,text:storms[p.storm].story});
  return true;
}
const hasRadio=p=>!!(p?.role && (p.cleared[p.role]||p.replayed[p.role]||p.completed[p.role]));
export function startDispatch(s,slot){
  const p=s.profession;
  if(!hasRadio(p) || p.active || s.film.scene==='profession' ||
      !allowed(s,p.role)||blockedBy(s)||!Number.isInteger(slot)||slot<0||slot>2)return false;
  resetContract(p);
  p.slot=slot;
  p.active=true;
  s.journal.waypoint=null;
  s.saveDue=true;
  s.events.push({type:'subtitle',speaker:supervisors[p.role],text:boardJob(p.role,p.completed[p.role],slot).story});
  s.events.push({type:'notification',text:'Funkauftrag · '+professionGoal(s).label});
  return true;
}
function current(s){
  const p=s.profession;
  if(!p?.active||!allowed(s,p.role)||blockedBy(s))return null;
  if(p.slot!=null){
    const serial=p.completed[p.role],mission=boardJob(p.role,serial,p.slot);
    if(!mission?.steps[p.stage])return null;
    return {p,rank:Math.min(11,1+Math.floor(serial/3)),serial:'f'+serial+'-'+p.slot,mission,task:mission.steps[p.stage]};
  }
  if(p.storm){
    const mission=storms[p.storm];
    if(p.storm!==(s.rating==='friendly'?'rescue':'strike')||!mission?.steps[p.stage])return null;
    return {p,rank:1,serial:'storm',mission,task:mission.steps[p.stage]};
  }
  const rank=p.cleared[p.role], main=p.legacy?oldJobs[rank]:missions[p.role][rank];
  const mission=p.branch && branches.get(main) || main;
  if(!mission?.steps[p.stage])return null;
  return {p,rank,mission,task:mission.steps[p.stage]};
}
const actorId=({p,rank,serial})=>'brief-'+p.role+'-'+(serial??rank)+'-'+p.stage+(p.attempt?'-'+p.attempt:'');
const aircraft=s=>['plane','helicopter'].includes(s.rideType);
const driving=s=>s.inCar && !aircraft(s) && !['boat','skate'].includes(s.rideType);
function hint(s,c){
  const t=c.task;
  if(t.air)return airHint(s,t);
  if(t.kind==='train')return s.stars?'Erst Fahndung loswerden':s.onTrain?'Ausstieg '+t.arrival.title:'Als Fahrgast einsteigen';
  if(t.kind==='signal')return s.interior===HOME_ID?'Wohnung 101 · Tisch':'Zu Hause oder im Büro';
  if(t.kind==='target'){
    if(c.p.retryAt>s.time)return 'Neuer Versuch in '+Math.ceil(c.p.retryAt-s.time)+' s';
    const down=s.down?.[actorId(c)];
    if(down)return 'Neuer Versuch in '+Math.max(1,Math.ceil(down.until+8-s.time))+' s';
    if(t.tycoon)return s.life.item!=='sniper'?'Sniper wählen':!s.scoped?'6× antippen':
      guardsDown(c.p)<guardCount?'Viktor geschützt':'Goldene Krawatte';
    if(t.range)return !s.life.sniper?'Sniper bei Nela':'Visier ab '+t.range+' m';
    if(!roundsLeft(s))return 'Munition bei Nela';
  }
  if(t.kind==='fly')return !s.inCar||!aircraft(s)?'Flugzeug oder Heli':'Mind. 10 m Höhe';
  if(t.kind==='drive')return !driving(s)?'Auto oder Rad':'Am Ziel anhalten';
  if(t.at==='refuge-stone'&&s.stars)return underCover(s)?'Funkgerät':'Rotes Dach';
  if(t.kind==='quiet' && s.stars)return 'Erst Fahndung loswerden';
  if(s.inCar && Math.hypot(t.x-s.x,t.z-s.z)<15)return 'Aussteigen';
  return '';
}
// Shared by the phone and the compact in-world task strip. The actual
// contract, including a branch or a radio offer, owns the ordered steps.
export function workRoute(s){
  const job=current(s);
  return job ? {steps:job.mission.steps,stage:job.p.stage,title:job.mission.title} : null;
}
export function professionGoal(s){
  const c=current(s);if(!c)return null;
  const {p,task,mission}=c;
  const supply=resupply(s,c);
  if(supply)return {...supply,id:'contract:resupply:'+p.stage};
  const extra=hint(s,c);
  const left=p.stage && !p.mistakes && bonusSeconds(s,mission);
  const stop=task.air?airTarget(s,task):task.clue==='beacon'?{...task,...collarSite(s)}:
    s.onTrain&&task.kind==='train'?task.arrival:task;
  const shelter=task.at==='refuge-stone';
  const progress=task.tycoon?'Wachen '+guardsDown(p)+'/'+guardCount:(p.stage+1)+'/'+mission.steps.length;
  const label=progress+' · '+task.label;
  return {x:stop.x,z:stop.z,id:'contract:'+p.role+':'+(c.serial??c.rank)+':'+p.stage,name:stop.name,computer:task.kind==='signal',
    ...(task.air?{air:task.air}:{}),...(task.tycoon?{balcony:true,lookout:skyline.steps[0]}:{}),
    ...(task.beast?{beast:true}:{}),...(shelter?{shelter:true}:{}),
    progress:left?'Bonus '+shiftTime(left):'',label:extra?label+' · '+extra:label};
}
export function professionAction(s){
  const c=current(s);
  if(!c||s.interior||s.onRoof||s.swimming||s.seat||s.climb||s.onTrain||s.busRide||s.jumpAge||s.wheelUntil>s.time||
    s.knockedAt!=null||s.construction?.operating||s.plunge)return null;
  const {p,task,mission,rank}=c;
  if(resupply(s,c))return null;
  if(task.air){
    const operation=airAction(s,task);
    return operation?{...professionGoal(s),...operation}:null;
  }
  if(task.kind==='target'||task.kind==='signal'||task.kind==='train')return null;
  const point=task.clue==='beacon'?collarSite(s):task;
  const dist=Math.hypot(s.x-point.x,s.z-point.z);
  if(dist>(task.kind==='fly'?60:task.kind==='drive'?17:task.at==='pier'?8:3.75))return null;
  const a={...professionGoal(s),label:task.label,detail:mission.title+' · '+(p.stage+1)+'/'+mission.steps.length};
  if(task.kind==='drive'||task.kind==='fly'){
    if(!s.inCar)return null;
    if(task.kind==='fly' && (!aircraft(s)||!(s.altitude>=10)))return null;
    if(task.kind==='drive' && (!driving(s)||Math.abs(s.speed)>2))return null;
  } else if(s.inCar)return null;
  if(a.shelter){
    if(s.stars>0)return {...a,...stationSignal(s)};
    return {...a,label:'Kira anrufen',detail:'Funkgerät · 3/3'};
  }
  if(task.kind==='quiet' && s.stars>0)return {...a,disabled:true,detail:'Verfolger abschütteln · '+s.stars+(s.stars===1?' Stern':' Sterne')};
  if(!p.stage && branches.has(mission))a.alternate={...a,id:a.id+':extra',
    label:(branches.get(mission).choice||(p.role==='courier'?'Mit Eistee':'Mit Beleg'))+' · $'+branches.get(mission).pay};
  if(['timing','arrest','rescue'].includes(task.kind)){
    // Late episodes add more stages. Keep each timing window playable at 30 Hz.
    const challenge=Math.min(12,rank);
    const meter=.5+.5*Math.sin(s.time*(3+.11*challenge));
    return {...a,meter,target:.48+.15*Math.cos(rank),tolerance:.26-.008*challenge,disabled:p.retryAt>s.time,
      detail:p.retryAt>s.time?'Kurz warten …':'Im goldenen Feld drücken'};
  }
  return a;
}
function finishStep(s,c){
  const {p,mission,rank,task}=c;
  if(task.kind==='theft'){raiseAlarm(s,rank>6?2:1,26);reportIncident(s,'Sicherheitsdienst','Einbruch',s.stars);}
  if(!p.stage)p.started=s.time;
  p.stage++;
  p.retryAt=0;
  p.attempt=0;
  if(task.tycoon)delete p.guards;
  if(task.clue==='scope'){
    // An abandoned attempt may still have patients awaiting evacuation.
    // Give the replacement detail distinct identities until they clear.
    const patients=Object.keys(s.down);
    while(patients.some(key=>key===actorId(c)||key.startsWith(actorId(c)+'-guard-')))p.attempt++;
  }
  s.journal.waypoint=null;
  s.saveDue=true;
  s.gesture={pose:({take:'collect',drop:'handover',inspect:'survey',rescue:'resuscitate',arrest:'cuff',theft:'pry',timing:'wind'})[task.kind]||'nod',at:s.time};
  if(p.stage>=mission.steps.length){
    if(mission===tracks){s.passUntil=s.time+60;s.gesture.pose='handover';}
    const bonus=bonusSeconds(s,mission)>0 && p.mistakes===0?bonusPay(mission):0;
    if(p.storm){
      s.events.push({type:'subtitle',speaker:stormSpeaker,text:fieldLines[p.storm]});
      p.stormDone=true;
      resetContract(p);
      p.best=Math.max(p.best,mission.pay+bonus);
      s.money+=mission.pay+bonus;
      s.events.push({type:'notification',receipt:{pay:mission.pay,bonus,radio:false,unlock:'Sturmvogel'},
        text:mission.title+' · Geschafft! +$'+(mission.pay+bonus)});
      return;
    }
    const radio=p.slot!=null;
    if(radio)p.completed[p.role]++;
    else p.cleared[p.role]++;
    if(s.city)s.city.workAt=s.time+14;
    resetContract(p);
    p.best=Math.max(p.best,mission.pay+bonus);
    s.money+=mission.pay+bonus;
    const next=missions[p.role][p.cleared[p.role]];
    const tip=radio||!next?' Drei neue Funkaufträge im Handy.':p.cleared[p.role]===firstShiftSize?
      ' Staffel 2 freigeschaltet · '+shiftTitle+'.':p.cleared[p.role]===1?
      ' Funkaufträge im Handy freigeschaltet!':' Im Handy wartet «'+next.title+'».';
    // Keep the readable briefing for assistive technology. The on-street
    // receipt uses the actual award, including the route chosen at stop one.
    const receipt={pay:mission.pay,bonus,radio:radio||!next,
      unlock:!radio&&p.cleared[p.role]===firstShiftSize?'Staffel 2':
        !radio&&p.cleared[p.role]===1?'Funk frei':''};
    s.events.push({type:'notification',receipt,text:mission.title+' geschafft. +$'+mission.pay+
      (bonus?' und $'+bonus+' Zeitbonus.':'.')+tip});
    if(!radio&&rank===0&&!p.stormDone&&s.film?.scene!=='pay')s.events.push({type:'notification',text:'Kira hat einen Sonderflug für dich · Handy → Beruf → Sturmvogel'});
    if(!radio&&!next)s.events.push({type:'subtitle',speaker:'Milo',text:endOfShift[p.role]});
  }else if(!mission.art)s.events.push({type:'notification',text:task.kind==='signal'?'Signal verbunden':professionGoal(s).label});
  if(mission===skyline){
    if(task.at==='refuge-stone'){
      s.gesture={pose:'receiver',at:s.time};
      s.stationCallUntil=s.time+3.6;
    }
    const text=task.tycoon?fieldLines.shelter:task.clue==='scope'?fieldLines.balcony:fieldLines.safe;
    s.events.push({type:'subtitle',speaker:stormSpeaker,text});
  }
}
export function doContract(s,id){
  const action=professionAction(s),c=current(s);
  if(!c||!action||action.disabled)return false;
  if(action.alternate && action.alternate.id===id){
    c.p.branch=true;
    c.mission=branches.get(c.mission);
    s.events.push({type:'subtitle',speaker:supervisors[c.p.role],text:c.mission.story});
  } else if(action.id!==id)return false;
  if(action.meter!=null && Math.abs(action.meter-action.target)>action.tolerance){
    c.p.mistakes=Math.min(99,c.p.mistakes+1);
    c.p.retryAt=s.time+.45;
    s.saveDue=true;
    s.events.push({type:'notification',text:'Knapp daneben. Warte auf die goldene Zone.'});
    return false;
  }
  if(action.radio){
    c.p.retryAt=s.time+.41;
    s.attentionFadesAt=Math.min(s.attentionFadesAt,s.time+.18);
    s.gesture={pose:'receiver',at:s.time};
    s.events.push({type:'notification',text:s.stars>1?'Signal empfangen · Noch '+(s.stars-1)+'×':'Kira ist auf Empfang.'});
    s.saveDue=true;
    return true;
  }
  if(c.task.air==='drop'){
    if(c.p.storm==='strike'&&!strikeRelay(s))return false;
    s.stormDrop={at:s.time,x:s.x,z:s.z,altitude:s.altitude,rescue:c.p.storm==='rescue'};
  }
  finishStep(s,c);
  if(c.task.clue==='whistle')storyInsert(s,'tracker');
  if(c.task.clue==='case')storyInsert(s,'airstrip');
  if(c.task.clue==='scope'||c.task.clue==='whistle'){
    const next=c.mission.steps[c.p.stage];
    s.heading=Math.atan2(next.x-s.x,next.z-s.z);
    s.summitLook={at:s.time,balcony:!!next.tycoon};
  }
  return true;
}
export function updateContract(s){
  if(!s.profession?.active||!s.profession.storm||!s.inCar||s.rideType!=='helicopter'||s.altitude<12||s.parked?.damage>=100)return;
  const c=current(s);
  if(c?.task.air==='launch')finishStep(s,c);
}
// External steps are completed only by the actual game action, never by
// tapping a waypoint outside the building or near a railway station.
export function contractMail(s){
  const c=current(s);
  if(c?.task.kind!=='signal')return null;
  return {...c.task.mail,title:c.mission.title};
}
export function completedMail(s,index){
  const record=s.desk.history?.find(row=>row.index===index);
  if(!record||!keys.includes(record.role)||s.rating==='friendly'&&record.role!=='courier')return null;
  const main=missions[record.role][record.rank];
  const mission=record.branch?branches.get(main):main;
  const task=mission?.steps.find(step=>step.kind==='signal');
  if(!task)return null;
  return {...task.mail,title:mission.title};
}
export function playDeskTile(s,board,cell){
  const c=current(s);
  if(c?.task.kind==='signal'&&!computerAction(s,roomFor(s)))return null;
  const result=deskMove(s,board,cell);
  if(c?.task.kind==='signal'&&result?.complete){
    (s.desk.history??=[]).push({index:board.index,rank:c.rank,role:c.p.role,branch:c.p.branch});
    finishStep(s,c);
  }
  return result;
}
export function contractRailStop(s){
  const c=current(s);
  return c?.task.kind==='train'?c.task.arrival.id:null;
}
export function arriveForWork(s,pad){
  if(s.cab||!s.onTrain||!s.boardedAt||s.boardedAt===pad.id)return;
  const c=current(s);
  if(c?.task.kind==='train'&&c.task.arrival.id===pad.id)finishStep(s,c);
}
export function professionActors(s){
  const c=current(s);
  if(!c||s.interior)return [];
  const {p,rank,task}=c;
  if(task.clue||resupply(s,c)||!['rescue','arrest','target','drop','inspect'].includes(task.kind))return [];
  const mark=task.kind==='target',balcony=mark && task.at==='villa';
  const distance=Math.hypot(task.x-s.x,task.z-s.z);
  if(distance>(mark?196:50))return [];
  const x=task.x+(balcony?Math.sin(s.time*.49)*.39:.57),z=task.z+(balcony?-.25:.31);
  const id=actorId(c);
  if(s.down?.[id]||mark&&p.retryAt>s.time)return [];
  if(task.beast)return [forestActor(s,task,id)];
  if(task.tycoon)return balconyActors(s,id);
  const kind=task.kind==='arrest'?'suspect':mark?'target':'resident';
  const contact=task.target || (p.role==='courier' && !rank?'Lu':task.at==='pizzeria'?'Sofia':
    ['Ari','Nora','Dario','Lena','Miro','Liv'][(rank+p.stage)%6]);
  return [{id,x,z,heading:balcony?Math.PI:Math.atan2(s.x-x,s.z-z),kind:'adult',name:contact,
    role:mark?'Zielperson':kind==='suspect'?'Verdächtiger':'Auftrag',adult:true,visible:true,contractKind:kind,
    storyActor:!mark,tycoon:!!task.tycoon,variant:mark?4:rank+2,pose:balcony?'sip':task.kind==='rescue'?'kneel':kind==='suspect'?'surrender':'wave',
    y:balcony?buildingFor(villaId).baseY+buildingFor(villaId).h*.45+.27:terrainHeight(x,z)+.12,
    emotion:mark&&!task.tycoon?'angry':'neutral',emotionAge:0}];
}
export function contractHit(s,actor){
  const c=current(s);
  if(!c||c.task.kind!=='target'||actor?.contractKind!=='target'||actor.protected||c.p.retryAt>s.time||
    s.shot?.hitId!==actor.id||s.shot.at!==s.time||s.lastShot!==s.time||s.interior)return false;
  const sentry=c.task.tycoon&&guardsDown(c.p)<guardCount;
  if(sentry){
    const i=actor.sentry;
    if(!Number.isInteger(i)||i<0||i>=guardCount||c.p.guards?.includes(i)||actor.id!==sentryId(actorId(c),i))return false;
  }else if(actor.id!==actorId(c))return false;
  const d=Math.hypot(s.x-actor.x,s.z-actor.z);
  if(c.task.range && (d<c.task.range||s.life.item!=='sniper'||!s.scoped)){
    c.p.mistakes=Math.min(99,c.p.mistakes+1);
    // The medical system owns the prior casualty until treatment. A blocked
    // ambulance must not lock the contract or silently despawn its patient.
    c.p.attempt=(c.p.attempt+1)%1000000;
    c.p.retryAt=s.time+60;
    s.saveDue=true;
    return false;
  }
  if(sentry){
    (c.p.guards??=[]).push(actor.sentry);
    s.saveDue=true;
    if(guardsDown(c.p)===guardCount)s.events.push({type:'notification',text:'5/5 Wachen · Viktor ist jetzt ungeschützt.'});
    return true;
  }
  finishStep(s,c);
  if(actor.beast){
    c.p.beastAt=s.time;
    s.beastFall={x:actor.x,z:actor.z,y:actor.y,heading:actor.heading,at:s.time};
  }
  return true;
}
