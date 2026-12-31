// The western islands have an independent dispatch board. Targets are derived
// from fixed world identifiers so old saves cannot create arbitrary payouts.
import { lichtAddress } from './licht.mjs';
import { buildingFor } from './map.mjs';
import { transportStops, stopById, separation } from './licht-routes.mjs';
import { travelBlock } from './crossing.mjs';
import { loadSlalom } from './skyway.mjs';
import { loadLeague } from './parks.mjs';
import { storyInsert } from './story-player.mjs';

export const compass = {id:'licht-noa',x:-510,z:30,name:'Noa · Kompasspark'};
const site=(point,label,text,more={})=>({...point,label,text,...more});
const at=(id,label,text,more)=>site(stopById(id),label,text,more);
const on=(u,v,label,text,roof=false,more={})=>{
  const b=lichtAddress('b:licht:'+u+':'+v+':0');
  const p=roof?{x:b.x,z:b.z+b.d/2-1}:b.door;
  return site({...p,id:b.id,name:(roof?'Dach · ':'')+b.name},label,text,roof?{roof:b.id,...more}:more);
};
const meet=(label,text)=>site(compass,label,text);
const job=(id,group,name,fee,intro,steps,limit=0)=>({id,group,name,fee,intro,steps,limit});
const snap={photo:true};
const arrive=(point,label,text)=>site(point,label,text,{walk:true});
const tube=(id,text)=>at(id,'Mit der L aussteigen',text,{ride:'tram'});
const fly=(b,x,z,label,text)=>on(x,z,label,text,true,{rescue:b});
function west(address,label,text,roof,options){
  const b=buildingFor('b:'+address);
  const p=roof?{x:b.x,z:b.z+b.d/2-1,roof:b.id}:b.door;
  return site({...p,id:b.id,name:'Westkai · '+(roof?'Dach · ':'')+b.name},label,text,roof||options);
}
export const usesHarness=m=>m?.group==='Komet'||m?.group==='Notruf';

export const voyages=[
  job('comet','Komet','Der erste Sprung',120,'Noa sucht jemanden für die Höhenrettung. Das Theater hat beim Sturm seine Antenne verloren.',[
    meet('Noa kennenlernen','Siehst du das Theater vor dir? Drück auf den Haken. Der Gurt zieht dich bis aufs Dach.'),
    on(-10,0,'Antenne ausrichten','Das Funkeln über dem Markt ist unser zweiter Sender. Blick zum nächsten Dach, dann wieder den Haken drücken.',true,{tune:true}),
    on(-9,1,'Funkprobe am Binnenmarkt','Laut und deutlich! Zum Absteigen gleitest du mit dem Flügel zum Park. Ich warte unten.',true),
    meet('Bei Noa melden','Der Rufname Komet gehört jetzt dir. Schau im Handy unter Lichtbrück nach den nächsten Einsätzen.')
  ]),
  job('lantern','Komet','Über den Lichtern',245,'Ein Monteur sitzt mit einem verletzten Fuss auf der höchsten Antenne fest.',[
    on(-10,-1,'Tragegurt holen','Der Monteur sitzt auf der Nadel. Du erkennst sie an der goldenen Spitze.'),
    fly('Monteur',-11,0,'Monteur sichern','Jetzt sind wir zu zweit am Gurt. Setz mich bitte vor dem Spital ab.'),
    on(-10,-1,'An den Notdienst übergeben','Fester Boden! Weiss jetzt wieder, warum ich Aufzüge mag.')
  ]),
  job('twins','Komet','Funkstille',300,'Drei Hausdächer, ein ausgefallener Sender. Behalte die Frequenz im grünen Bereich.',[
    on(-11,-1,'Signal am Meridian finden','Der Empfang ist klar. Die Zwillingskrone empfängt uns noch nicht.',true,{tune:true}),
    on(-12,1,'Verstärker koppeln','Ein letzter Kontakt fehlt, westlich über dem Kanal.',true,{tune:true}),
    on(-13,1,'Sendeturm zuschalten','Lichtbrück hört dich wieder. Und die halbe Küste gleich mit.',true,{tune:true})
  ]),
  job('cat','Komet','Die Katze der Bäckerin',155,'Mohn ist durch die Dachluke entwischt. Die Bäckerin hat ihr Lieblingsfutter.',[
    on(-10,2,'Leckerli mitnehmen','Hörst du das Miauen? Oben auf dem Hotel, direkt an der Kante.'),
    fly('Mohn',-10,5,'Mohn in die Tasche locken','Sie schnurrt. Bring sie heil zurück.'),
    on(-10,2,'Mohn zurückbringen','Einmal freier Kaffee. Für dich. Mohn bekommt bis morgen Hausarrest.')
  ]),
  job('relay','Komet','Blaulichtstaffel',360,'Bring den gemeinsamen Notkanal der drei Wolkenkratzer in weniger als zwei Minuten ans Netz.',[
    on(-12,-1,'Relais starten','Die Uhr läuft. Meridian liegt gleich nebenan.',true),
    on(-11,-1,'Zum Meridian wechseln','Sprung zur Nadel. Schau vor dem Absprung zu ihrer Spitze.',true),
    on(-11,0,'Relais bestätigen','Der ganze Hafen leuchtet. Komet, das war schnell!',true)
  ],120),
  job('negative','Komet','Stadt aus Glas',260,'Eine Fotografin braucht die Aussicht auf die drei Kanäle von oben.',[
    on(-10,0,'Osttor fotografieren','Weiter nach Westen, zur Doppelspitze.',true,snap),
    on(-12,1,'Kanalkreuz aufnehmen','Fehlt noch das Alpenpanorama über dem Hotel.',true,snap),
    on(-10,5,'Gipfelpanorama aufnehmen','Die Ausstellung ist gerettet.',true,snap)
  ]),
  job('short','Notruf','Funken über dem Theater',285,'Das Notlicht flackert. Noa bringt dir am Theater bei, wie der Gurt ein Magnetfeld umpolt.',[
    meet('Spulenmodul abholen','Auf dem Theater brennt der Verteiler. Drücke dort die angezeigten Zeichen von links nach rechts.'),
    on(-10,0,'Verteiler abschalten','Die Flammen sind aus. Die Bühnenmeisterin wartet am Dachrand.',true,{pulse:'+-+'}),
    fly('Jana',-10,0,'Jana einhängen','Kannst du mich zum Kompasspark fliegen? Ich muss erst mal sitzen.'),
    meet('Jana bei Noa absetzen','Alle sind draussen. Die Vorstellung verschieben wir auf morgen.')
  ]),
  job('coolant','Notruf','Kühlkette',345,'Ein Kühlraum im Spital läuft auf Reserve. Starte die Hilfsleitung, bevor das Eis taut.',[
    on(-10,-1,'Temperatur prüfen','Drei Minuten bleiben uns. Der Hilfskreis führt übers Dach nebenan.'),
    on(-11,-2,'Hilfskreis trennen','Eine Sicherung fehlt am fernen Ende der Leitung.',true,{pulse:'--+'}),
    on(-12,-2,'Strom umlenken','Die Kühler laufen! Bestätige vom Spital aus die Temperatur.',true,{pulse:'++--'}),
    on(-10,-1,'Temperatur bestätigen','Minus achtzehn. Das Eis ist gerettet. Und die Laborproben auch.')
  ],180),
  job('loft','Notruf','Das letzte Negativ',375,'Über dem Atelier steht eine Rauchsäule. Die Fotografin lässt ihr Archiv nicht zurück.',[
    on(-13,4,'Speicherkoffer holen','Der Scan liegt im Koffer. Auf dem Nachbardach ist ein Kabel durchgebrannt.'),
    on(-13,2,'Kabel sichern','Die Funken sind weg. Sag Ada, dass du ihre Fotos dabeihast.',true,{pulse:'-++-'}),
    fly('Ada',-13,2,'Ada am Gurt sichern','Alle vierzig Jahre sind da drin. Bring mich bitte zur Blauen Stunde.'),
    on(-12,2,'Ada mit Archiv absetzen','Ich schulde dir ein Porträt. Dieses Mal ohne Rauch.')
  ]),
  job('harbour','Notruf','Wache am Hafenturm',420,'In Westkai steht der höchste Turm in Flammen. Die Leuchtfeuer brauchen wieder Strom.',[
    west('1:1:landmark','Am Turm melden','Die Feuerwehr sichert das Treppenhaus. Du übernimmst den Schalter auf dem Dach.'),
    west('1:1:landmark','Turmbrand stoppen','Oben am Geländer wartet der Leuchtturmwärter.',{pulse:'-+-+'}),
    west('1:1:landmark','Wärter retten','Danke! Die Sanitäter warten unten auf dem Vorplatz.',{rescue:'Sam'}),
    west('1:1:landmark','Sam an Sanitäter übergeben','Der Turm ist frei. Die nächste Fähre kann wieder anlegen.')
  ]),
  job('oven','Notruf','Ein Ofen zu viel',295,'In Westkai hat Sofia den Blitz im Schornstein gesehen. Eine zweite Rauchwolke zieht über den Markt.',[
    west('0:0:landmark','Mit Sofia sprechen','Mein Ofen ist aus, aber oben raucht es weiter.'),
    west('0:0:landmark','Abzug abkühlen','Der Abzug ist sicher. Schau am Hochhaus gegenüber nach der Zuleitung.',{pulse:'+--'}),
    west('0:0:2','Zuleitung sichern','Alle Lichter sind wieder an. Sofia hat noch etwas für dich.',{pulse:'-+-'}),
    west('0:0:landmark','Bei Sofia vorbeischauen','Eine Pizza aufs Haus. Die dunklen Stellen sind Absicht.',null,{meal:true})
  ]),
  job('medic','Notruf','Die goldene Minute',490,'Die Rettungsleitstelle Westkai braucht einen Lufttransport zwischen den Dächern am Kanal.',[
    west('-2:0:0','Erste Hilfe abholen','Das Dach am Kanal. Erst das Störsignal abschalten, dann Liv einhängen.'),
    west('-1:1:0','Störsignal löschen','Strom ist weg. Liv ist direkt hinter dir.',{pulse:'++-+-'}),
    west('-1:1:0','Liv einhängen','Zum Spital, bitte. Landen wir gleich oben auf dem Dach?',{rescue:'Liv'}),
    west('-2:0:0','Liv ans Notfallteam übergeben','Die Sanitäter übernehmen. Gut geflogen!',{})
  ],110),
  job('siren','Notruf','Eine Sirene zu viel',390,'Alle Alarme am Möwenweg heulen seit einer Stunde. Finde die falsche Frequenz über Westkai.',[
    west('1:-2:2','Sirene einmessen','Das Echo ist lauter als das Signal. Isoliere den Sender nebenan.',{tune:true}),
    west('1:-2:3','Sender entkoppeln','Jetzt auf der anderen Strassenseite die Antenne neu einstellen.',{pulse:'--++-'}),
    west('2:-2:3','Empfang prüfen','Ruhe! Schick dem Leitstand noch ein Foto vom Sender.',{tune:true}),
    west('1:-2:3','Sender dokumentieren','Die Nachtschicht bedankt sich. Endlich kann man ausschlafen.',snap)
  ]),
  job('blackout','Notruf','Zwei Ufer, ein Netz',650,'Eine Störung wandert durch das Unterseekabel. Verbinde die Stromnetze beider Städte wieder.',[
    on(-11,-4,'Speicher isolieren','Die Leitung ist frei. Aktiviere die Reserve am Meridian.',true,{pulse:'+-++-'}),
    on(-11,-1,'Reserve synchronisieren','Fahr mit der Fähre nach Westkai. Dort fehlt die zweite Hälfte des Signals.',true,{tune:true}),
    at('strait-west','In Westkai aussteigen','Das Spital läuft nur noch mit Batterie. Nimm den Notkreis auf dem Dach.',{ride:'strait'}),
    west('-2:0:0','Notkreis freischalten','Ein letzter Sprung zur Gartenstrasse. Dort sitzt das Hauptrelais.',{pulse:'-++--'}),
    west('-1:-1:2','Netze verbinden','Beide Ufer haben wieder Licht. Noa an Komet, Feierabend!',{pulse:'++-+--'})
  ]),
  job('glass','Stadt','Gläserne Gärten',145,'Das Gewächshaus schickt seltene Setzlinge ins Restaurant und in den Markt.',[
    on(-14,3,'Setzlinge einladen','Die erste Kiste geht ins Salzfass. Bitte aufrecht halten.'),
    on(-15,0,'Kräutertopf abstellen','Jetzt noch die Sumpflilien zum Binnenmarkt. Dort wachsen sie direkt im Wasser.'),
    on(-9,1,'Lilien verteilen','Der Stand duftet nach Frühling. Danke für die Hilfe!')
  ]),
  job('premiere','Stadt','Vorhang auf',195,'Die Filmrolle ist im falschen Haus gelandet. Schaffst du es bis zur Premiere?',[
    on(-10,-2,'Filmrolle einpacken','Noch drei Minuten. Die Kinokarte liegt schon für dich bereit.'),
    on(-10,0,'Rolle an der Kasse abgeben','Die Leiter hinten am Theater führt zum Projektor auf dem Dach.'),
    on(-10,0,'Projektor einschalten','Licht aus, Film ab. Diesmal sogar in der richtigen Reihenfolge.',true,{tune:true})
  ],180),
  job('express','Stadt','Letzte Bahn',205,'Ein vergessener Instrumentenkoffer reist mit der Hochbahn zum Konzert.',[
    at('rail-tor','Koffer am Osttor holen','Steig hier mit E in die Hochbahn L und wähle Atelier 44.'),
    tube('rail-atelier','Gleich um die Ecke ist der Auftritt im Sportforum.'),
    on(-11,5,'Koffer übergeben','Gerade noch rechtzeitig. Ohne Bass wären wir bloss drei Leute mit Kabeln.')
  ]),
  job('inspector','Stadt','Unter Strom',225,'Der Fahrdienst prüft drei Streckenabschnitte. Starte an einer beliebigen Station der L.',[
    tube('rail-nadel','Keine Störung am ersten Halt. Nächster Test am westlichen Bogen.'),
    tube('rail-bogen','Weiche frei. Weiter zum südlichen Park.'),
    tube('rail-park','Alle drei Abschnitte sind wieder freigegeben.')
  ]),
  job('festival','Stadt','Hafenfest',150,'Dokumentiere das Leben an der Hochbahn für das neue Stadtplakat.',[
    at('rail-waren','Flutmarkt fotografieren','Der Stand ist im Bild. Jetzt zur grünen Seite.',snap),
    at('rail-hain','Blütenhain aufnehmen','Noch eine Aufnahme vom Atelier.',snap),
    at('rail-atelier','Das Plakatmotiv aufnehmen','Gedruckt wird morgen. Dein Name steht unten rechts.',snap)
  ]),
  job('crosspost','Stadt','Brief über die Bucht',235,'Ein versiegelter Brief muss mit der Fähre nach Westkai und die Antwort wieder zurück.',[
    at('strait-east','Brief an Bord nehmen','Nimm die Fähre nach Westkai und hol die Antwort am Steg ab.'),
    at('strait-west','In Westkai aussteigen','Der Hafenmeister hat unterschrieben. Zurück nach Lichtbrück.',{ride:'strait'}),
    at('strait-east','Zurück über die Bucht','Beide Inseln machen beim Hafenfest mit.',{ride:'strait'})
  ]),
  job('water','Kanäle','Die Farbe des Wassers',165,'Das Labor sucht die Quelle der Trübung. Sammle Proben an drei Brücken.',[
    site({id:'probe-1',x:-540,z:-60,name:'Ostbrücke'},'Wasserprobe füllen','Ein leichter Kupferton. Prüfe die nächste Schleuse.'),
    site({id:'probe-2',x:-720,z:120,name:'Mühlensteg'},'Messgerät kalibrieren','Das Gerät zeigt nach Süden. Noch eine Messung.',{tune:true}),
    site({id:'probe-3',x:-840,z:180,name:'Gartenbrücke'},'Laborwerte senden','Es sind Blütenpollen. Der Kanal bleibt geöffnet.')
  ]),
  job('canal','Kanäle','Unter den Brücken',200,'Die Kontrolle vom Boot aus ist heute deine Aufgabe. Ein Boot liegt im Ostkanal.',[
    site({id:'slip',x:-509,z:-60,name:'Ostkanal'},'Ins Boot steigen','Folge dem Kanal nach Westen. Die gelben Bögen markieren die Brücken.',{boat:true}),
    site({id:'pier-2',x:-640,z:-60,name:'Nordkanal'},'Schleuse passieren','Beim Kreuz nach Süden abbiegen.',{boat:true}),
    site({id:'pier-3',x:-720,z:95,name:'Westkanal'},'Am Bootshaus anlegen','Keine Schäden. Die Brücken bleiben offen.',{boat:true})
  ]),
  job('beacon','Kanäle','Baken im Nebel',170,'Zwei Leuchtfeuer sind ausgefallen. Richte die Frequenz an beiden Ufern aus.',[
    at('rail-promenade','Westbake synchronisieren','Das Signal reicht bis zum anderen Ufer.',{tune:true}),
    at('rail-waren','Ostbake synchronisieren','Funkfeuer verbunden. Die Schiffe finden den Weg.',{tune:true})
  ]),
  job('soundings','Kanäle','Echolot',195,'Der Wasserbus vermisst den Südkanal. Hol die Sonde am Theaterkai ab und geh mit ihr an Bord.',[
    at('water-theater','Sonde abholen','Fahr mit dem Wasserbus zum Salzspeicher. Unter den Brücken läuft die Messung.'),
    at('water-salt','Am Salzspeicher aussteigen','Der Tiefenmesser hat etwas gefunden. Stell die Frequenz ein.',{ride:'water'}),
    at('water-salt','Signal prüfen','Ein ganzes Velo! Die Hafenmeisterin schickt morgen den Kran.',{tune:true})
  ]),
  job('launchday','Kanäle','Eine Bühne auf dem Wasser',315,'Drei Anleger, ein Konzert. Begleite die erste Probe vom Hochhauskai bis in die Kirschgärten.',[
    at('water-spire','Mikrofon testen','Erste Station ist der Anglerhain. Nimm den Wasserbus.',{tune:true}),
    at('water-angler','Am Anglerhain aussteigen','Das Publikum steht schon an der Wiese. Weiter mit dem Wasserbus.',{ride:'water'}),
    at('water-berry','An der Obstwiese aussteigen','Die Zugabe gibt es in den Kirschgärten. Steig noch mal ein.',{ride:'water'}),
    at('water-flower','In den Kirschgärten aussteigen','Die Leute haben von den Brücken aus mitgesungen. Wir machen das nächstes Jahr wieder!',{ride:'water'})
  ]),
  job('summit','Berge','Über den Wolken',280,'Fahre mit der Seilbahn zum Himmelsgrat und sende ein Foto vom Gipfel.',[
    at('grat-tal','Bergpass stempeln','Steig in die Gondel. Die Station liegt direkt neben dir.'),
    at('himmelsgrat','Am Gipfel aussteigen','Dreh dich zum Meer und mach ein Bild.',{ride:'cable'}),
    at('himmelsgrat','Gipfelfoto aufnehmen','372 Meter über der Brandung. So klein sieht der Hafen von hier aus!',snap)
  ]),
  job('hike','Berge','Die grosse Runde',480,'Fünf Wegmarken am Berg. Folge dem Wanderweg vom Tal über die südliche Flanke.',[
    ...['grat-birken','grat-laerchen','grat-adler','grat-schnee','himmelsgrat'].map((id,i)=>arrive(stopById(id),'Wegmarke '+(i+1)+' erreichen',[
      'Weiter nach Süden, zu den goldenen Lärchen.','Die Adlerkanzel liegt auf dem Westgrat.','Nur noch der Pass und der Gipfel.',
      'Gleich geschafft! Die letzte Markierung liegt oben.','Fünf Stempel. Willkommen auf dem Dach der Insel.'][i]))
  ]),
  job('melt','Berge','Das Gletscherauge',345,'Vermesse den alten Eissee. Auf dem Grat steht ein zweites Messgerät.',[
    at('grat-eis','Eisrand aufnehmen','Die Markierung wandert. Übertrage den Wert vom Grat.',snap),
    at('grat-schnee','Messwerte übertragen','Das Tal bestätigt den Empfang. Bring die Karte zur Talstation.',{tune:true}),
    at('grat-tal','Speicherkarte abgeben','Aus deinen Fotos wird unsere neue Wanderkarte.')
  ]),
  job('wind','Berge','Rückenwind',310,'Die Wetterstation braucht Ersatzteile. Übernimm die Lieferung vom letzten Zug.',[
    at('rail-tal','Paket abholen','Bring die Sensoren zur Seilbahn.'),
    at('grat-tal','Paket registrieren','Mit der Kabine oder zu Fuss, das Paket muss ganz nach oben.'),
    at('himmelsgrat','Wetterstation einschalten','Der Wind dreht nach Nordwesten. Beste Sicht auf die Skyline.',{tune:true})
  ]),
  job('return','Berge','Morgenpost',255,'Der erste Kurier des Tages nimmt die Talbahn und liefert die Post an die Bäckerei.',[
    at('himmelsgrat','Gipfelpost einsammeln','Nimm die Gondel ins Tal.'),
    at('grat-tal','Im Tal aussteigen','Die letzte Tasche muss zur Bäckerei.',{ride:'cable'}),
    on(-10,2,'Post verteilen','Die erste Lieferung des Tages! Wir haben noch warme Brötchen.')
  ])
];

const byId=new Map(voyages.map(m=>[m.id,m]));
const publicJobs=voyages.filter(m=>!usesHarness(m));
export const visibleVoyages=s=>s.voyage.foundCase?voyages:publicJobs;
export function voyageProgress(s){
  const jobs=visibleVoyages(s);
  return {done:jobs.filter(m=>s.voyage.complete.includes(m.id)).length,total:jobs.length};
}
const count=n=>Number.isSafeInteger(n)&&n>0?Math.min(n,1e7):0;
const history=(values,items)=>Array.isArray(values)?items.map(x=>x.id).filter(id=>values.includes(id)):[];
const say=(s,text)=>s.events.push({type:'subtitle',speaker:'Noa',text});
const notice=(s,text)=>s.events.push({type:'notification',text});
export const currentVoyage=s=>byId.get(s.voyage?.active?.id);
export const voyageStage=s=>currentVoyage(s)?.steps[s.voyage.active.index];
export function restoreVoyage(raw,time=0){
  const v=raw||{}, a=v.active, mission=byId.get(a?.id);
  const trips={strait:count(v.trips?.strait),tram:count(v.trips?.tram),cable:count(v.trips?.cable),water:count(v.trips?.water)};
  // Legacy licences were awarded by the old introduction. They are not a house discovery.
  const foundCase=v.foundCase===true;
  const result={foundCase,wear:foundCase && v.wear===true,introduced:v.introduced===true,trips,
    complete:history(v.complete,voyages),visited:history(v.visited,transportStops),active:null,
    bestHeight:Math.min(525,count(v.bestHeight)),flights:count(v.flights),rescues:count(v.rescues),
    slalom:loadSlalom(v.slalom,true),league:loadLeague(v.league),records:{}};
  // Retain previous medals and records, but never start a course from a legacy preview.
  if(!foundCase)result.slalom.selected='';
  for(const m of voyages)if(m.limit&&Number.isFinite(v.records?.[m.id])&&v.records[m.id]>0&&v.records[m.id]<=m.limit)
    result.records[m.id]=v.records[m.id];
  if(mission&&Number.isInteger(a.index)&&mission.steps[a.index]&&Number.isFinite(a.since)&&a.since>=0&&a.since<=time &&
     (!usesHarness(mission) || foundCase)){
    result.active={id:a.id,index:a.index,since:a.since,boarded:Math.min(count(a.boarded),trips[mission.steps[a.index].ride]||0)};
    if(usesHarness(mission))result.wear=true;
    const sequence=mission.steps[a.index].pulse;
    if(sequence&&count(a.charge)<sequence.length)result.active.charge=count(a.charge);
    result.slalom.selected='';
  }
  return result;
}
export function voyageBlock(s,m){
  if(!m || (usesHarness(m) && !s.voyage.foundCase))return 'Auftrag nicht gefunden.';
  if(s.parkRound)return 'Beende zuerst die Runde im Park.';
  if(s.voyage.slalom.selected)return 'Beende zuerst den Flugkurs unter Komet.';
  if(s.city.job||s.pizzaTarget||s.courierTarget||s.activities.active)return 'Beende zuerst deinen aktuellen Auftrag.';
  if(s.voyage.active)return 'Du hast bereits einen Einsatz. Du kannst ihn hier abbrechen.';
  if(s.onRoof&&!s.stars&&!s.plunge&&!s.swing&&!s.defeat)return '';
  return travelBlock(s);
}
export function acceptVoyage(s,id) {
  const m=byId.get(id);
  if(voyageBlock(s,m))return false;
  s.voyage.active={id,index:0,since:s.time,boarded:s.voyage.trips[m.steps[0].ride]||0};
  s.city.queued='';
  if(usesHarness(m))s.voyage.wear=true;
  s.journal.waypoint=null;
  s.saveDue=true;
  say(s,m.intro);
  return true;
}
export function cancelVoyage(s) {
  s.voyage.active=null;
  s.saveDue=true;
}
export function voyageGoal(s){
  const a=s.voyage?.active, m=currentVoyage(s);
  if(!m)return null;
  const step=m.steps[a.index], left=m.limit && a.index?Math.max(0,Math.ceil(m.limit-s.time+a.since)):0;
  return {...step,progress:(a.index+1)+'/'+m.steps.length+(left?' · '+left+' s':'')};
}
export function voyageAction(s){
  if(!s.voyage||s.interior||s.swimming||s.climb||s.seat||s.inCar||s.jumpAge||s.aiming||s.swing||s.stars)return null;
  const a=s.voyage.active;
  if(!a){
    if(s.voyage.foundCase && !s.onRoof && separation(s,compass)<3.5&&!travelBlock(s))
      return {id:'voyage:noa',label:'Einsätze ansehen',detail:'Noa · Höhenrettung',x:compass.x,z:compass.z};
    return null;
  }
  const step=voyageStage(s);
  if(!step||step.walk||step.boat||step.ride||(step.roof||null)!==(s.onRoof||null)||
      separation(s,step)>(step.roof?5:3.65))return null;
  if(step.pulse){
    const id='voyage:'+a.id+':'+a.index+':'+(a.charge||0)+':';
    const hot=s.time-s.induction?.at<.34;
    return {id:id+'+',label:'Plus  +',detail:'Zeichen der Reihe nach',x:step.x,z:step.z,
      disabled:hot,pulse:step.pulse,alternate:{id:id+'-',label:'Minus  −',disabled:hot,pulse:step.pulse}};
  }
  const timing=step.tune?{target:.47+.15*Math.sin(a.index*4),tolerance:.17,meter:.5+.5*Math.sin((s.time-a.since)*2.85)}:{};
  return {id:'voyage:'+a.id+':'+a.index,label:step.label,detail:step.tune?'Im grünen Feld drücken':step.name,x:step.x,z:step.z,...timing};
}
function completeStep(s){
  const v=s.voyage,a=v.active,m=byId.get(a.id),step=m.steps[a.index];
  if(a.index===0)a.since=s.time;
  if(step.photo)s.walkPhoto=step.name;
  if(step.meal)s.life.meal=Math.min(99,s.life.meal+1);
  delete a.charge;
  if(step.tune)s.gesture={pose:'repair',at:s.time,duration:1};
  if(m.steps[a.index-1]?.rescue)v.rescues++;
  say(s,step.text);
  a.index++;
  s.saveDue=true;
  if(a.index===m.steps.length) {
    const already=v.complete.includes(m.id);
    if(!already)v.complete.push(m.id);
    if(!already&&m.id==='cat')storyInsert(s,'poppy');
    const bonus=already?Math.round(m.fee*.6):m.fee;
    s.money+=bonus;
    if(m.limit)v.records[m.id]=Math.min(v.records[m.id]||m.limit,+Math.max(.1,s.time-a.since).toFixed(1));
    const progress=voyageProgress(s);
    notice(s,'+$'+bonus+' · '+m.name+' · '+progress.done+'/'+progress.total);
    v.active=null;
  }else{
    const next=m.steps[a.index];
    a.boarded=v.trips[next.ride]||0;
    if(a.id==='comet'&&a.index===2)s.heading=Math.atan2(next.x-s.x,next.z-s.z);
  }
}
export function pulseCue(s,action){
  if(!action?.pulse)return null;
  const a=s.voyage.active, n=a.charge||0, seq=action.pulse, miss=s.time-s.induction?.at<.5&&!s.induction?.good;
  const symbol=c=>c==='+'?'＋':'−';
  return {title:'Magnetfeld  ·  '+n+' / '+seq.length,
    cue:Array.from(seq,(c,i)=>i<n?'✓':i===n?'['+symbol(c)+']':symbol(c)).join('  '),
    detail:miss?'Falscher Pol · noch einmal':seq[n]==='+'?'Plus drücken  ·  E':'Minus drücken  ·  X',miss};
}
function discharge(s,id,seq){
  const a=s.voyage.active, n=a.charge||0, good=seq[n]===id.at(-1);
  a.charge=good?n+1:Math.max(0,n-1);
  const complete=a.charge===seq.length;
  s.induction={at:s.time,good,complete,x:s.x,z:s.z,y:buildingFor(s.onRoof).h+.8,positive:id.endsWith('+')};
  s.gesture={pose:good?'shove':'shake',at:s.time,duration:complete?.83:.39};
  s.saveDue=true;
  return complete;
}
export function useVoyage(s,id){
  const act=voyageAction(s);
  if(!act||act.disabled||(act.id!==id&&act.alternate?.id!==id))return false;
  if(act.pulse&&!discharge(s,id,act.pulse))return true;
  if(id==='voyage:noa'){s.openPanel='voyage';return true;}
  if(act.meter!=null&&Math.abs(act.meter-act.target)>act.tolerance){
    notice(s,'Noch kein Empfang · im grünen Feld drücken');
    return false;
  }
  completeStep(s);
  return true;
}
export function stepVoyage(s){
  const a=s.voyage?.active;
  if(!a)return;
  const m=currentVoyage(s),step=m.steps[a.index];
  if(m.limit&&a.index&&s.time-a.since>m.limit){
    cancelVoyage(s);
    notice(s,'Zeit abgelaufen · Neuer Versuch unter Handy › Lichtbrück');
    return;
  }
  if(s.crossing||s.interior||s.swing||s.onRoof||s.jail||s.climb||s.defeat)return;
  if(step.ride&&s.voyage.trips[step.ride]>a.boarded&&separation(s,step)<11 ||
     step.walk&&!s.inCar&&!s.swimming&&!s.onTrain&&separation(s,step)<7 ||
     step.boat&&s.inCar&&s.rideType==='boat'&&separation(s,step)<12)completeStep(s);
}
