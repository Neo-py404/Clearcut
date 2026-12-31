import { HOME_ID, buildingFor, places } from './map.mjs';
import { myRoom } from './premises.mjs';
import { cut } from './moments.mjs';
import {trustScore,standing,trusted as knownAroundTown,wary,changeTrust} from './social-credit.mjs';

// Social progress belongs to a resident, never to a display name. A person
// coming home from work keeps the same history as on the street.
const homes = {
  pizzeria: 'b:-1:-2:3', delivery: 'b:0:2:0', 'tea-kiosk': 'b:0:2:3', market: 'b:-1:-2:1',
  gym: 'b:0:-3:2', park: 'b:3:5:3', cinema: 'b:-1:5:2', garage: 'b:-2:-1:1',
  baker: 'b:-2:1:0', 'guest-jule': 'b:-2:1:2', courier: 'b:-2:-1:0',
};

export const strays = [
  { id: 'stray-pepper', name: 'Pfeffer', kind: 'cat', x: 8, z: 33, place: 'Hinter Sofias Pizzeria' },
  { id: 'stray-dot', name: 'Pünktli', kind: 'dog', x: 28, z: -45, place: 'Im Kanalgarten' }
];
const byId = id => strays.find(a => a.id === id);
const place = id => places.find(p => p.id === id);
const day = s => Math.max(1, s.day || 1);
const number = (v, max, fallback = 0) => Number.isFinite(v) ? Math.max(0, Math.min(max, v)) : fallback;
const count = (v, max = 1e8) => Math.floor(number(v, max));
const validId = id => typeof id === 'string' && /^[a-z0-9][a-z0-9:/-]{0,95}$/i.test(id);
const clean = (value, max = 32) => typeof value === 'string' ?
  value.normalize('NFC').replace(/[^\p{L}\p{M}\p{N} ’'·.\-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, max) : '';
const spot = p => ({ x: p.x, z: p.z });
const near = (p, q, r) => p && q && (p.x - q.x) ** 2 + (p.z - q.z) ** 2 <= r * r;
const friend = (s, id) => s.districtLife?.friends.find(f => f.id === id);
const trusted = f => !!f && f.trust >= 3 && f.days >= 2 && !f.hurt;
export const callableFriends=s=>s.districtLife.friends.filter(trusted);
const homeOf = (id, roomId) => Object.hasOwn(homes, id) ? homes[id] : roomId;
const nameOf = f => f.hurt ? 'Verletzt' : trusted(f) ? f.trust >= 8 ? 'Eng befreundet' : 'Befreundet' :
  f.trust > 0 ? 'Bekannt' : 'Auf Abstand';

// Destination, small favour, outcome, return message and a personal gift.
const stories = {
  stage:['b:licht:-10:0:0','Bring den Spielplan zum Theater am Strom.','Das Theater hat uns einen Probentag geschenkt.','Jetzt proben wir den Refrain mit dem ganzen Orchester.','Notenheft','Wie läuft eure Probe?'],
  orchard:['b:licht:-14:3:0','Hol ein Glas Kirschkerne beim Glashaus ab.','Das Glas steht im ersten Sonnenlicht.','Schon der erste kleine Trieb hat zwei Blätter.','Pflanztopf','Ist etwas gewachsen?'],
  basket:['b:licht:-9:1:0','Hol das bestellte Mehl am Binnenmarkt ab.','Die Küche ist schon voll mit Teigschüsseln.','Die nächste Schicht bekommt warmes Brot.','Backform','Ist das Brot fertig?'],
  wheels:['b:licht:-14:-4:0','Bring die alte Veloglocke zum Kupferbogen.','Die Werkstatt hat eine passende Feder gefunden.','Ich werde auf dem Heimweg schon am Klingeln erkannt.','Speichenschlüssel','Klingelt sie wieder?'],
  print:['b:licht:-13:4:0','Gib die Zeichnungen im Atelier 44 ab.','Die Bilder hängen jetzt im Schaufenster.','Der Druck ist fertig. Dein Name steht klein am Rand.','Zeichenstift','Wo hängen die Bilder?'],
  rika: ['quay-office', 'Gib Mara am Kai die Liste der verschwundenen Radios.', 'Ein Radio fehlt noch. Es spielt jeden Morgen die Nachrichten in unserem Büro. Peinlich.', 'Wir haben jetzt ein Radio mit Quittung. Jaro lässt sie einrahmen.', 'Fuchs-Pin', 'Sind die Radios zurück?'],
  jaro: ['garage', 'Gib der Werkstatt die Farbnummer vom Lieferwagen.', 'Der Lack heisst Morgennebel. Auf der Rechnung steht trotzdem Grau.', 'Die Delle bleibt. Zora sagt, daran erkennt sie mich von der Bühne aus.', 'Autopolitur', 'Was macht der Wagen?'],
  zora: ['arcade', 'Leg meine Demo am Musikautomaten in der Spielhalle ab.', 'Mein Song läuft, wenn du den Rekord knackst. Bis jetzt hat ihn nur der Techniker gehört.', 'Jaro hat sich den Highscore geholt. Jetzt summe ich meinen eigenen Song beim Einschlafen.', 'Kopfhörer', 'Läuft die Demo?'],
  dil: ['cinema', 'Bring die alte Filmrolle vom Hoffest ins Kino.', 'Die Rolle ist gerettet. Sogar der Moment, als der Strom ausfiel.', 'Wir spielen nächste Woche im Foyer. Diesmal mit Verlängerungskabel.', 'Notenheft', 'Was zeigt das Kino?'],
  fashion: ['flea-market', 'Zeig Taro am Flohmarkt meine Stoffmuster.', 'Taro hat den gestreiften Stoff gefunden. Er war sein Tischläufer.', 'Der erste Mantel ist fertig. Die Taschen sind gross genug für zwei Taschenbücher.', 'Stoffband', 'Hast du neuen Stoff?'],
  villa: ['station', 'Bring meinen Vorschlag für einen Abendbus zum Bahnhof.', 'Die erste Probefahrt war ausgebucht. Meine Nachbarn kamen alle mit.', 'Wir haben an der Haltestelle eine Bücherkiste aufgestellt.', 'Bergpostkarte', 'Wie war die Probefahrt?'],
  trail: ['lookout', 'Häng die neue Wanderkarte am Aussichtspunkt auf.', 'Endlich endet die rote Route am Gipfel und nicht im Geräteschuppen.', 'Die ersten Gäste haben ein Gipfelbuch hinterlegt.', 'Kompass', 'Finden alle den Gipfel?'],
  bees: ['market', 'Gib Ari die Probe vom dunklen Waldhonig.', 'Ari hat den Honig im Tee getestet. Fünf Tassen lang.', 'Die Gläser gehen jetzt schon vor Mittag aus.', 'Bienenwachs', 'Wie läuft der Verkauf?'],
  press: ['cinema', 'Bring den ersten Plakatabzug zum Kino.', 'Der Titel stimmt. Beim Datum waren wir ein Jahr zu früh.', 'Die korrigierten Plakate hängen jetzt am ganzen Hafen.', 'Druckfarbe', 'Hängen die Plakate?'],
  pizzeria: ['market', 'Gib Ari die leeren Tomatenkisten zurück.', 'Ari hat jede Kiste mit Basilikum gefüllt. Mein Ofen riecht zum ersten Mal nach Garten.', 'Lu und ich lassen dich über die nächste Pizza entscheiden. Eine Stimme hat schon der Hund abgegeben.', 'Oregano'],
  baker: ['cafe', 'Bring die Probe vom Birnenbrot ins Café.', 'Die erste Scheibe liegt neben der Kasse. Die anderen sind beim Probieren verschwunden.', 'Ich habe dein Brot zur Seite gelegt. Das mit dem kleinen Stern aus Mehl.', 'Birnen'],
  'guest-jule': ['tea-kiosk', 'Bring Imani meine Teesterne zum Probieren.', 'Sie will zwölf Stück. Ich bin schon beim dreizehnten. Qualitätskontrolle.', 'Der erste Teestern ist nach dir benannt. Er überlebt den Nachmittag wohl kaum.', 'Zimt'],
  delivery: ['courier', 'Leg den falsch zugestellten Brief bei Nico ab.', 'Die Postkarte hat es endlich zur richtigen Elif geschafft. Wir sind drei in einer Strasse.', 'Heute hatte ich wieder fremde Post. Diesmal war es eine Einladung von der anderen Elif.', 'Briefmarken'],
  toni: ['market', 'Bring Ari meine nächste Schachaufgabe.', 'Ari hat es in zwei Zügen geschafft. Für seine Ausrede brauchte er sechs.', 'Mein Schlafsack ist endlich wieder trocken. Morgen bauen wir das Schachbrett früher auf, wenn du Zeit hast.', 'Holzfiguren'],
  rosa: ['flea-market', 'Gib Taro den Schnitt für die bunten Stofftaschen.', 'Wir dürfen am Samstag einen Stand teilen. Ich habe schon das Schild genäht.', 'Die Nähmaschine hat heute die ganze Unterkunft geweckt. Drei Bestellungen schon vor dem Frühstück.', 'Nähgarn'],
  'guest-ines': ['playground', 'Schau auf dem Spielplatz nach Joris Kreide.', 'Die Kreide ist zurück. Jori beschriftet jetzt sämtliche Möbel.', 'Jori hat heute ein Q auf die Schaukel gemalt. Das O brauchte seiner Meinung nach einen Griff.', 'Strassenkreide'],
  family: ['playground', 'Hol den vergessenen Ball am Spielplatz ab.', 'Das nächste Tor zählt doppelt. Du bekommst den Ehrenanpfiff.', 'Heute malt die ganze Familie eine Stadt auf den Gehweg. Deine Haustür ist schon fertig.', 'Buntstifte'],
  gym: ['garden', 'Sieh im Garten nach, ob unsere Laufstrecke frei ist.', 'Die erste Runde geht auf mich. Bei der zweiten reden wir noch einmal.', 'Heute macht die halbe Gruppe Pause. Ich nenne das meinen beliebtesten Kurs.', 'Sporttuch'],
  market: ['pizzeria', 'Bring Sofia eine Kiste der ersten kleinen Tomaten.', 'Sie hat eine Pizza daraus gemacht. Die Rechnung kam als Stück mit extra Käse.', 'Unser längster Kürbis hat jetzt einen eigenen Stuhl. Bald verlangt er Stimmrecht.', 'Saatgut'],
  'tea-kiosk': ['photo-board', 'Steck das Foto vom alten Kiosk an die Fotowand.', 'Esra hat das kleine Gesicht im Hintergrund entdeckt. Das bin ich mit fünf.', 'Für meine neue Teedose fehlt noch ein Bild. Dein Platz an der Fotowand bleibt reserviert.', 'Teedose'],
  'photo-board': ['photo-canal', 'Such am Kanal nach dem Standort des alten Fotos.', 'Das Geländer ist neu. Die beiden eingeritzten Herzen sind immer noch da.', 'Wir stellen die alten und neuen Ansichten nebeneinander aus. Ich schreibe deinen Namen dazu.', 'Fotopapier'],
  garage: ['courier', 'Gib Nico seinen Ersatzschlüssel zurück.', 'Er hat das Paket fünf Minuten lang im eigenen Wagen gesucht.', 'Der Lieferwagen schnurrt wieder. Das Radio hält sich für eine Opernsängerin.', 'Arbeitstuch'],
  park: ['pond', 'Schau am Teich nach den jungen Enten.', 'Alle Küken sind da. Miso hält sich jetzt für den Reiseleiter.', 'Ein Vogel hat mein Pflanzenetikett geklaut. Irgendwo wächst jetzt ein Nest namens Thymian.', 'Gartenhandschuhe'],
  cinema: ['station', 'Bring das vergessene Programmheft ans Fundbüro.', 'Die alte Dame am Schalter kannte den Film noch. Sie hat damals mitgespielt.', 'Am Sonntag zeigen wir den ersten Film ohne Ton. Der Projektor klappert schon vor Vorfreude.', 'Filmplakat'],
  courier: ['delivery', 'Bring den letzten Brief zu Elif ans Kanalhaus.', 'Elif hat mir den ersten Kaffee seit Schichtbeginn hingestellt. Ich verdanke dir zwei Minuten Ruhe.', 'Heute waren alle Adressen lesbar. Ich hätte beinahe beim Amt nachgefragt, ob das erlaubt ist.', 'Velolicht'],
  visitor: ['garden', 'Gib die geliehene Giesskanne im Garten zurück.', 'Die Kanne steht wieder am richtigen Platz. Danke fürs Mitnehmen!', 'Die ersten Kräuter wachsen. Ich habe einen kleinen Ableger für deine Fensterbank.', 'Kräutertopf'],
  sale: ['flea-market', 'Bring Taro die Jacke aus unserer Fundkiste.', 'Das war tatsächlich Taros Jacke. In der Tasche steckte noch sein erster Kassenzettel.', 'Taro hat mir einen Kleiderständer gebaut. Jetzt schauen alle zuerst bei den Fundsachen vorbei.', 'Kleiderbügel', 'Was wurde aus der Jacke?'],
  coffee: ['tea-kiosk', 'Lass Imani meine neuen Kaffeebohnen riechen.', 'Imani hat sofort die Haselnuss gerochen. Ich musste dafür drei Tassen trinken.', 'Imani und ich tauschen heute die Stände. Sie hat mir einen Spickzettel für den Tee geschrieben.', 'Espressotasse', 'Wie läuft der Austausch mit Imani?'],
  freight: ['quay-office', 'Bring Mara den Lieferschein für die blaue Kiste.', 'Mara hat die Kiste gefunden. Sie war grün. Ich räume jetzt die Farbstifte auf.', 'Die neuen Kisten tragen Nummern. Mara hat mir einen blauen Stift geschenkt.', 'Farbstifte', 'Was macht die blaue Kiste?'],
  files: ['courier', 'Gib Nico die Hausnummern für seine neue Runde.', 'Nico war vor der Mittagspause fertig. Er hat die Liste gleich ans Lenkrad geklemmt.', 'Jetzt sortiere ich die Adressen nach Steigung. Nico fährt neuerdings Velo.', 'Notizblock', 'Wie läuft Nicos neue Runde?'],
  books: ['station', 'Leg meinen Krimi ins Tauschregal am Bahnhof.', 'Im Tausch kam ein Fahrplan von 1953. Die Linie zum Hafen gab es damals schon.', 'Ich habe die alte Hafenlinie auf eine Karte gezeichnet. Beim nächsten Spaziergang nehme ich sie mit.', 'Lesezeichen', 'Was liest du zurzeit?'],
  kitchen: ['market', 'Frag Ari nach den kleinen gelben Tomaten für die Sauce.', 'Ari hat einen ganzen Korb geschickt. Meine erste gelbe Sauce schmeckt nach Sommer.', 'Wir kochen heute mit zwei Saucen. Die Kinder malen damit Sonnen auf ihre Teller.', 'Kochlöffel', 'Wie kommt die gelbe Sauce an?'],
  repair: ['construction', 'Bring Sandro seinen kleinen Schraubenschlüssel zurück.', 'Sandro hatte ihn schon überall gesucht. Jetzt hängt er an seinem Gürtel.', 'Sandro hat mir einen Werkzeugkasten gebaut. Für den Schlüssel gibt es sogar ein eigenes Fach.', 'Massband', 'Was hat Sandro gebaut?'],
};
const roleStories = {
  Wanderin:'trail', Landpost:'files',
  Modedesignerin:'fashion', Villenbesitzerin:'villa', Bergführer:'trail', Imkerin:'bees', Druckerin:'press',
  Verkauf: 'sale', Barista: 'coffee', Lagerlogistik: 'freight', Büro: 'files', Hausbewohner: 'books',
  Nachbar: 'books', Buchbinder: 'books', Buchhändlerin: 'books', Koch: 'kitchen', Pizzabäckerin: 'kitchen',
  Werkstatt: 'repair', Mechanikerin: 'repair', Automatentechnik: 'repair', Sportcoach: 'gym',
  Filmvorführung: 'cinema', Velokurier: 'courier', Gärtner: 'park', Gärtnerin: 'park',
};

// A tiny illustrated diary. Saves contain just the motif key, never image
// data or links. Friends also use these shared interests to match a guest.
const interests={
  bread:['Backen','Die erste Ladung ist fertig.','Das Blech ist noch warm. Was soll ich morgen am Stand anbieten?',
    ['Brot zum Teilen','Ich backe ein grosses Rad mit kleinen Stücken zum Abbrechen.'],
    ['Etwas für unterwegs','Ich mache Taschen mit Birnen. Dann kleben die Finger im Bus nicht.']],
  music:['Musik','Soundcheck vor der ersten Vorstellung.','Beim Auftritt zittert mir die Stimme. Was würdest du tun?',
    ['Mit einem Duett anfangen','Ich frage die Frau am Klavier. Die singt immer hinter dem Vorhang mit.'],
    ['Das Publikum einbeziehen','Ich lasse sie den Takt klatschen. Dann habe ich etwas zum Festhalten.']],
  tools:['Tüfteln','Die Werkbank vor dem Feierabend.','Zwei Leute wollen gleichzeitig die letzte Werkbank. Wie teilen wir sie auf?',
    ['Gemeinsam reparieren','Stimmt, beide bauen ein Velo. Ich stelle die Rahmen nebeneinander.'],
    ['Zwei Schichten','Ich zeichne einen Kalender an die Wand. Dann sieht man die freien Stunden.']],
  garden:['Gärtnern','Auf dem Rückweg durchs Grün.','Das Beet vor der Tür ist zu klein geworden. Hast du eine Idee?',
    ['Kräuter ans Fenster','Ich hänge die alten Teedosen auf. Basilikum duftet gut am Fenster.'],
    ['Pflanzen verschenken','Ich frage nebenan. Die wollten schon lange eigene Tomaten.']],
  books:['Lesen','Eine ruhige Minute in der Pause.','Bei der Lesung fehlen uns Stühle für die halbe Klasse. Was machen wir?',
    ['Auf die Wiese gehen','Dann packe ich Decken ein. Unter der Linde hört man die Züge kaum.'],
    ['Zweimal vorlesen','Gute Idee! Ich lasse die zweite Gruppe ein anderes Ende erfinden.']]
};
function motif(f){
  const role=f.role||'';
  if(/Bäcker|Koch|Köch|Barista|Kiosk|Küche|Verkauf|Gastro|Saftbar/i.test(role))return 'bread';
  if(/Musik|Film|Kino|Sänger|Ton|Tanz/i.test(role))return 'music';
  if(/Werkstatt|Technik|Mechanik|Bau|Logistik|Fahrer|Kurier|Velo|Uhrendienst/i.test(role))return 'tools';
  if(/Gärtner|Hund|Berg|Imker|Park|Sport|Wander|Trainer|Obsthandel/i.test(role))return 'garden';
  return 'books';
}
const sharedTopic=(a,b)=>b && motif(a)===motif(b)?interests[motif(a)][0]:null;
function workdayImage(node,m){
  if(!m.picture || !Object.hasOwn(interests,m.picture))return;
  const frame=node('canvas');
  const ctx=frame.getContext?.('2d');
  if(!ctx)return;
  frame.width=96;
  frame.height=36;
  frame.style.cssText='width:100%;max-width:24rem;image-rendering:pixelated;border-radius:8px;display:block;margin:6px auto';
  frame.setAttribute('role','img');
  frame.setAttribute('aria-label',m.from+' · '+interests[m.picture][1]);
  const rect=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h);};
  const ink='#282441',gold='#ffb84f',paper='#ffebbc',teal='#39ac99',red='#e56554';
  rect(0,0,96,36,m.day%2?'#74649a':'#496582');
  rect(0,20,96,5,ink);
  rect(0,25,96,11,'#b36a51');
  rect(6,0,33,21,ink);
  rect(8,0,29,19,m.day%2?'#ff9581':'#8dd6d1');
  rect(24,4,5,5,paper);
  for(let i=0;i<7;i++)rect(8+4*i,12+i*3%5,4,7-i*3%5,'#554066');
  rect(18,0,2,20,ink);
  rect(75,0,1,9,ink);
  rect(72,8,7,3,red);
  rect(70,11,11,2,gold);
  rect(74,13,3,2,paper);
  rect(17,29,61,3,ink);
  switch(m.picture){
    case 'bread':
      for(const x of [20,43]){
        rect(x,21,23,8,'#d66b37');rect(x+2,18,19,8,gold);rect(x+5,16,13,2,gold);
        for(let i=5;i<19;i+=5)rect(x+i,18,2,4,paper);
      }
      break;
    case 'music':
      rect(27,16,43,13,ink);rect(30,18,25,9,teal);rect(34,17,17,11,ink);rect(41,21,4,3,red);
      rect(58,18,9,2,gold);rect(60,23,4,4,paper);
      for(const x of [40,51]){rect(x,10,4,3,gold);rect(x+3,5,1,6,gold);rect(x+4,5,3,2,gold);}
      break;
    case 'tools':
      rect(25,16,32,13,red);rect(32,12,16,4,ink);rect(35,14,10,2,gold);
      rect(25,21,32,2,ink);rect(38,20,5,4,paper);rect(63,14,3,15,gold);rect(59,12,12,5,ink);
      break;
    case 'garden':
      for(const x of [23,41,59]){
        rect(x,21,11,8,red);rect(x-1,20,13,2,gold);rect(x+5,11,2,9,ink);
        rect(x+6,14,6,3,teal);rect(x,17,6,2,teal);rect(x+3,8,6,5,paper);rect(x+5,9,2,2,red);
      }
      break;
    case 'books':
      for(let i=0;i<4;i++){rect(23+i%2*3,13+i*4,27,4,[red,ink,teal,gold][i]);rect(24+i%2*3,14+i*4,24,2,paper);}
      rect(59,20,11,9,ink);rect(67,22,6,5,ink);rect(59,20,11,2,red);rect(63,14,2,4,paper);
  }
  return frame;
}
const lichtResident=f=>f.id?.startsWith('licht:') || f.id?.includes('-b:licht:');
function firstFavour(f) {
  if(!f.legacyErrand && lichtResident(f)){
    const key={music:'stage',garden:'orchard',bread:'basket',tools:'wheels',books:'print'}[motif(f)];
    return stories[key];
  }
  return Object.hasOwn(stories, f.id) ? stories[f.id] : f.family ? stories.family :
    f.role === 'Bäckerin' ? stories.baker : f.legacyErrand || !Object.hasOwn(roleStories, f.role) ?
      stories.visitor : stories[roleStories[f.role]];
}
const followUps={
  stage:['b:licht:-13:4:0','Bring das Konzertplakat zum Atelier 44.','Die Musiker haben alle unterschrieben.','Das erste Plakat hängt schon am Park.'],
  orchard:['b:licht:-9:1:0','Besorg einen Obstkorb am Binnenmarkt.','Darin verschicken wir die ersten Kirschen.','Das Glashaus hat die nächste Ernte bestellt.'],
  basket:['b:licht:-10:2:0','Bring das neue Rezept zur Bäckerei am Ufer.','Sie probieren es schon morgen früh.','Unser Brot steht jetzt auf der Karte.'],
  wheels:['b:licht:-13:-3:0','Hol den Fahrradkorb beim Sägewerk 12 ab.','Das Holz riecht noch nach Wald.','Das erste Picknick passt genau in den Korb.'],
  print:['b:licht:-10:0:0','Häng die Zeichnungen vor dem Theater am Strom auf.','Die erste Aufführung ist ausgebucht.','Nach dem Stück gab es eine Führung durch die Ausstellung.'],
  baker:['market','Frag Ari am Markt nach Birnen für den nächsten Backtag.','Ari bringt einen ganzen Korb. Für den zweiten muss ich ihm das Rezept verraten.','Die neue Ernte ist süsser. Ich brauche nur noch halb so viel Zucker.'],
  pizzeria:['garden','Bring meine Basilikumsetzlinge in den Kanalgarten.','Zwei Töpfe sind schon eingepflanzt. Ein dritter steht jetzt am Fenster.','Unser Garten riecht nach Pizzeria. Oder ist es umgekehrt?'],
  cinema:['station','Häng unser Programm am Nordbahnhof auf.','Die ersten Gäste kommen mit dem Abendzug.','Die Spätvorstellung ist bis in die erste Reihe besetzt.'],
  books:['cinema','Bring das Drehbuch zum Kino.','Man hat mir einen Sitz in der ersten Reihe reserviert.','Die Romanvorlage ist bis nächsten Monat ausgeliehen.'],
  repair:['garage','Hol in der Werkstatt die alte Werkzeugrolle ab.','Unter dem Öl war noch mein Name zu lesen.','Die Rolle hängt jetzt neben dem Werkzeugkasten.'],
  coffee:['market','Frag Ari nach der neuen Zimtsorte.','Ein Teelöffel davon reicht fürs ganze Café.','Die Gäste bestellen neuerdings ihren Zimt mit Kaffee.']
};
function nextFavour(f){
  const base=firstFavour(f);
  const key=Object.keys(followUps).find(id=>stories[id]===base);
  return key?[...followUps[key],base[4]]:null;
}
const story=f=>f.followUp?nextFavour(f)||firstFavour(f):firstFavour(f);
const offerFor=f=>trusted(f) && f.helped && !f.followUp?nextFavour(f)||firstFavour(f):firstFavour(f);
function news(f) {
  const details = story(f);
  return !f.helped ? 'Ich könnte deine Hilfe brauchen. ' + details[1] : details[3];
}

// These optional conversations unlock after a favour, in person. Store the
// selected line, not free-form dialogue or the current location of the NPC.
const memories={
  baker:['Der Mehlstern','Meine Oma hat auf jedes Brot einen Stern gestäubt. Soll ich das wieder machen?',
    ['Ja, für deine Oma.', 'Mein erster Stern hatte sieben Zacken. Oma sagte, der sei für die Nachtschicht.'],
    ['Erfinde dein eigenes Zeichen.', 'Eine kleine Birne vielleicht. Oma hätte bestimmt als Erste eine reingebissen.']],
  pizzeria:['Die neue Pizza','Lu will die neue Pizza nach unserem Viertel benennen. Was kommt drauf?',
    ['Basilikum vom Markt.', 'Genau wie früher! Mein Vater hatte einen Basilikumtopf auf dem Lieferwagen.'],
    ['Birnen von Mabel.', 'Die hat mir Mabel schon zur Schulzeit zugesteckt, wenn mein Pausenbrot zu trocken war.']],
  cinema:['Nach dem Abspann','Beim allerersten Film blieben die Leute sitzen. Weisst du, warum?',
    ['Wegen der Musik?', 'Mein Bruder spielte am Klavier weiter. Er hatte die letzte Szene verschlafen.'],
    ['Weil es regnete?', 'Draussen schüttete es. Wir haben die Eingangshalle zum Tanzsaal gemacht.']],
  rika:['Das alte Radio','Am Gehäuse steht noch der Name meines Vaters. Soll es hier im Hof bleiben?',
    ['Im Hof hört es jeder.', 'Dann läuft es am Sonntag beim Frühstück. Wie in Papas Werkstatt.'],
    ['Nimm es mit nach Hause.', 'Gute Idee. Papa hörte nachts immer die Schiffe im Hafen ankommen.']],
  zora:['Die B-Seite','Für die B-Seite fehlt mir noch ein Geräusch aus dem Viertel.',
    ['Die Inselbahn.', 'Als Kind zählte ich ihre Räder zum Einschlafen. Der Rhythmus sitzt heute noch.'],
    ['Jaro und seine Autotür.', 'Einmal blieb ich damit mitten im Refrain stecken. Das Publikum klatschte weiter.']],
  bees:['Der erste Schwarm','Mein erster Bienenschwarm sass mitten im Dorf. Wo hättest du zuerst gesucht?',
    ['Am Brunnen.', 'Genau da, im Holzdach. Ich habe den ganzen Sommer beim Abschöpfen geholfen.'],
    ['Beim Blumenstand.', 'Ada hat mir damals einen Sonnenhut geliehen. Den habe ich heute noch.']],
  garage:['Erste Fahrt','Mein erster Auftrag war ein rotes Velo. Was hättest du zuerst ersetzt?',
    ['Die Klingel.', 'Die klingt noch wie damals. Am ersten Tag habe ich damit die ganze Strasse geweckt.'],
    ['Die Reifen.', 'Die hat mir der Briefträger geschenkt. Ich durfte dafür zwei Wochen die Post sortieren.']],
  guest:['Die Kiste am Gleis','Im Tauschregal am Nordbahnhof ist noch Platz. Was soll ich hinlegen?',
    ['Eine alte Postkarte.', 'Ich kenne eine vom Hafen, da steht noch der Kiosk meiner Eltern.'],
    ['Ein Buch mit Widmung.', 'Mein erster Krimi beginnt mit einer Wegbeschreibung. Ich fand ihn damals in einem Bus.']]
};
function memoryKey(f){
  if(Object.hasOwn(memories,f.id))return f.id;
  const type=roleStories[f.role];
  if(f.role==='Bäckerin')return 'baker';
  if(type==='repair')return 'garage';
  return Object.hasOwn(memories,type)?type:'guest';
}
function savedMemory(value){
  if(typeof value!=='string')return null;
  const [id,index]=value.split('#');
  return Object.hasOwn(memories,id) && ['0','1'].includes(index) && value===id+'#'+index ?
    {title:memories[id][0],text:memories[id][2+Number(index)][1]}:null;
}
export function friendStory(s,a){
  const f=friend(s,a.id);
  if(!trusted(f) || !f.helped || f.memory || s.districtLife.errand===f.id || s.jail ||
    !a.visible || !a.adult || a.storyActor || a.intruder || a.fleeUntil>s.time || a.pose==='down' ||
    !near(s,a,4) || (s.interior||null)!==(a.interior||null) || (s.unit||'')!==(a.unit||''))return null;
  const [title,prompt,...options]=memories[memoryKey(f)];
  return {title,prompt,choices:options.map(o=>o[0])};
}
export function rememberChoice(s,a,index){
  if((index!==0 && index!==1) || !friendStory(s,a))return null;
  const f=friend(s,a.id);
  f.memory=memoryKey(f)+'#'+index;
  f.trust=Math.min(12,f.trust+1);
  const {text}=savedMemory(f.memory);
  post(s,f.name,text);
  cut(s,'keepsake',a);
  return text;
}

export function friendAdvice(s,a){
  const f=friend(s,a?.id);
  if(!trusted(f) || f.advised || s.jail || s.stars || s.arrest || s.inCar || !a.visible ||
    !a.adult || a.storyActor || a.intruder || a.pose==='down' || a.fleeUntil>s.time || !near(s,a,4) ||
    (s.interior||null)!==(a.interior||null) || (s.unit||'')!==(a.unit||''))return null;
  const [, ,prompt,...answers]=interests[motif(f)];
  return {title:'Rat geben',prompt,choices:answers.map(o=>o[0])};
}
export function giveAdvice(s,a,index){
  if((index!==0 && index!==1) || !friendAdvice(s,a))return null;
  const f=friend(s,a.id);
  f.advised=day(s);
  f.trust=Math.min(12,f.trust+1);
  const text=interests[motif(f)][3+index][1];
  post(s,f.name,text);
  cut(s,'advice',a);
  s.saveDue=true;
  return text;
}

export function loadDistrictLife(raw) {
  const friends = [];
  for (const a of Array.isArray(raw?.friends) ? raw.friends.slice(-48) : []) {
    if (!validId(a?.id) || !clean(a.name) || friends.some(f => f.id === a.id)) continue;
    const home = validId(a.home) && buildingFor(a.home);
    friends.push({ id: a.id, name: clean(a.name), role: clean(a.role), family: a.family === true,
      home: homeOf(a.id, home && ['apartments', 'house'].includes(home.kind) ? a.home : null),
      unit: typeof a.unit === 'string' && /^suite:\d{1,2}:\d{1,2}$/.test(a.unit) ? a.unit : '',
      // Preserve the destination of an active pre-profession errand.
      legacyErrand: raw.errand === a.id && a.legacyErrand !== false,
      ...(a.helped>0 && savedMemory(a.memory)?{memory:a.memory}:{}),
      birthday:count(a.birthday),advised:count(a.advised),
      followUp:a.followUp===true,
      ...(raw.errand===a.id && typeof a.previousFavour==='boolean'?{previousFavour:a.previousFavour}:{}),
      trust: count(a.trust, 12), days: count(a.days), talked: count(a.talked), gift: count(a.gift),
      helped: count(a.helped), hurt: count(a.hurt), repair: count(a.repair), visits: count(a.visits), bonus: count(a.bonus) });
  }
  const mail = [];
  for (const m of Array.isArray(raw?.mail) ? raw.mail.slice(-24) : []) {
    if (clean(m?.from) && typeof m.text === 'string') mail.push({
      from: clean(m.from), day: count(m.day), text: m.text.slice(0, 215),
      ...(typeof m.picture==='string' && Object.hasOwn(interests,m.picture)?{picture:m.picture}:{}),
    });
  }
  const source = raw?.pet, animal = byId(source?.id);
  const pet = animal ? { id: animal.id, name: clean(source.name, 16) || animal.name, kind: animal.kind,
    home: source.home === true, bond: count(source.bond, 20), meal: count(source.meal), pat: count(source.pat),
    fed: number(source.fed, 100, 85), walked: number(source.walked, 1e8), progress: number(source.progress, 200),
    findDay: count(source.findDay), finds: count(source.finds), dayFinds: count(source.dayFinds, 3) } : null;
  const hurt = (Array.isArray(raw?.hurt) ? raw.hurt.slice(-64) : [])
    .filter(a=>validId(a?.id) && count(a.day)>0)
    .map(a=>({id:a.id,day:count(a.day)}));
  return { friends, mail, pet, letterDay: count(raw?.letterDay), ...(hurt.length?{hurt}:{}),
    project:loadProject(raw?.project),
    visit:loadVisit(raw?.visit,friends),visitDay:count(raw?.visitDay),
    cards:count(raw?.cards,12),favourites:Object.fromEntries(['cart','cafe','pizzeria','restaurant'].flatMap(kind=>{
      const i=raw?.favourites?.[kind];
      return Number.isInteger(i)&&i>=0&&i<=3?[[kind,i]]:[];
    })),
    invitation:loadInvitation(raw?.invitation,friends),inviteDay:count(raw?.inviteDay),outings:count(raw?.outings),
    errand: friends.some(f => f.id === raw?.errand && !f.hurt) ? raw.errand : null };
}

export const saveDistrictLife = s => loadDistrictLife(s.districtLife);

function post(s, from, text, picture) {
  const m = s.districtLife.mail;
  m.push({ day: day(s), from, text, ...(picture?{picture}:{}) });
  if (m.length > 24) m.shift();
}
function notify(s, text) {
  s.events?.push({ type: 'notification', text });
}

function remember(s, a) {
  const d = s.districtLife;
  if (!d || !validId(a?.id) || !clean(a.name) || !a.adult || a.storyActor || a.animal || a.responder ||
      ['child', 'police', 'medic', 'guard'].includes(a.kind) || a.id === 'driver' || a.id.startsWith('driver-')) return null;
  const room = a.interior && ['house', 'apartments'].includes(a.roomKind) ? a.interior : a.household?.[2] || a.commute?.home.id || a.commuteHome;
  const unit = a.commuteHome || a.commute ? '' : a.unit || '';
  const known = friend(s, a.id);
  if (known) {
    // Older saves may have first met a commuter at the counter.
    if (!known.home && room) {
      known.home = room;
      known.unit = unit;
    }
    return known;
  }
  if (d.friends.length === 48) {
    const i = d.friends.findIndex(f => !trusted(f) && !f.hurt && f.id !== d.errand);
    if (i < 0) return null;
    d.friends.splice(i, 1);
  }
  const f = { id: a.id, name: clean(a.name), role: clean(a.role), family: !!a.family, home: homeOf(a.id, room || null),
    unit, legacyErrand: false, trust: 0, days: 0, talked: 0, gift: 0, helped: 0, hurt: 0, repair: 0, visits: 0, bonus: 0 };
  d.friends.push(f);
  return f;
}

export function meetNeighbour(s, a) {
  const f = remember(s, a);
  if (!f || f.hurt || a.fleeUntil > s.time) return;
  if (f.talked !== day(s)) {
    f.talked = day(s);
    f.days++;
    if (!a.intruder) {
      // Only the first impression changes. Existing friendships and personal
      // disputes count more than a district-wide reputation.
      const first=f.days===1;
      f.trust=Math.min(12,f.trust+(first&&wary(s)?0:first&&knownAroundTown(s)?2:1));
      if(first){
        post(s,f.name,wary(s)?'Man erzählt sich einiges. Reden wir morgen noch einmal.':
          'Hoi, hier ist '+f.name+'. '+story(f)[1]+' Hast du mal Zeit?');
        if(trustScore(s)>=80&&s.life.food<35&&s.life.drink>=s.life.food){
          s.life.food=Math.min(100,s.life.food+30);
          notify(s,f.name+' teilt ein Sandwich mit dir · +30 Sättigung');
        }else if(knownAroundTown(s)&&s.life.drink<35){
          s.life.drink=Math.min(100,s.life.drink+30);
          notify(s,f.name+' teilt das Wasser mit dir · +30 Durstpunkte');
        }
      }
    }
  }
  if (a.interior && f.home === a.interior && trusted(f) && !a.intruder && f.visits !== day(s)) {
    f.visits = day(s);
    if (s.life) s.life.food = Math.min(100, s.life.food + 12);
    notify(s, f.name + ' teilt das Abendessen mit dir.');
  }
}

export function personalReply(s, a) {
  const f = friend(s, a.id);
  if (!f || f.hurt) return null;
  if (s.districtLife.errand === f.id)
    return { choice: 'Was war nochmal der Gefallen?', text: story(f)[1], emotion: 'happy' };
  if (f.helped && f.helped === day(s))
    return { choice: 'Hat alles geklappt?', text: story(f)[2], emotion: 'love' };
  if (trusted(f))
    return { choice: f.helped && story(f)[5] || 'Was gibt es bei dir Neues?', text: news(f), emotion: 'happy' };
  if(f.days===1&&wary(s))return {choice:'Warum so vorsichtig?',text:'Hier kennen alle deinen Ruf. Hilf jemandem im Viertel. Dann reden wir.',emotion:'afraid'};
  if(f.days===1&&knownAroundTown(s))return {choice:'Hast du einen Tipp?',text:story(f)[1],emotion:'happy'};
  return null;
}

export function districtHome(a) {
  return homeOf(a.id, null);
}
export function invited(s, room) {
  return s.districtLife?.friends.some(f => trusted(f) && f.home === room.id &&
    (f.unit || 'suite:1:1') === (room.unit || 'suite:1:1')) || false;
}
export function welcomes(s, a, legacy) {
  const f = friend(s, a.id);
  return f ? trusted(f) : legacy;
}
export function hasGrudge(s,a) {
  return !!friend(s,a.id)?.hurt || !!s.districtLife?.hurt?.some(it=>it.id===a.id &&
    it.day<=day(s) && it.day>=day(s)-1);
}
export function damageTrust(s, a) {
  const f = remember(s, a);
  // The address book holds 48 friends. A full book must not make the
  // next victim greet the player cheerfully as soon as the alarm clears.
  if(!f && s.districtLife && validId(a?.id) && a.adult && !a.storyActor && !a.animal && !a.responder) {
    const recent=(s.districtLife.hurt||[]).filter(it=>it.id!==a.id && it.day>=day(s)-1);
    s.districtLife.hurt=[...recent,{id:a.id,day:day(s)}].slice(-64);
  }
  if (!f || f.hurt === day(s)) return;
  f.trust = 0;
  f.hurt = day(s);
  if (s.districtLife.errand === f.id) endErrand(s);
  const invite=s.districtLife.invitation;
  if(invite && [invite.host,invite.guest].includes(f.id))clearInvitation(s);
  if(s.districtLife.visit?.guest===f.id)s.districtLife.visit=null;
  post(s, f.name, 'Nach dem, was passiert ist, brauche ich Abstand. Gib mir zwei Tage, dann können wir reden.');
}
export function damageHousehold(s) {
  for (const f of s.districtLife?.friends || []) {
    if (f.home === s.interior && (f.unit || 'suite:1:1') === (s.unit || 'suite:1:1')) damageTrust(s, { ...f, adult: true });
  }
}

export function socialOptions(s, a) {
  if (!s.districtLife || !a || a.storyActor || a.pose === 'down' || a.fleeUntil > s.time) return [];
  if (!s.districtLife.pet && byId(a.id)) return [{ id: 'adopt#' + a.id, label: 'Adoptieren', detail: 'Ein Zuhause geben', disabled: false }];
  if (s.districtLife.pet?.id === a.id) return petOptions(s).filter(o => o.id === 'pet' || o.id === 'feed');
  const f = friend(s, a.id);
  return f ? options(s, f).slice(0, 3) : [];
}

const option = (id, label, detail, disabled = false) => ({ id, label, detail, disabled });
const reply = (speaker, text, ok = true) => ({ speaker, text, ok });
function options(s, f) {
  const d = s.districtLife, today = day(s), [,task, , ,gift] = offerFor(f);
  if (f.hurt) return [option('repair#' + f.id, 'Entschuldigen', 'Zwei Tage Abstand, dann $8 für die Wiedergutmachung.',
    today < f.hurt + 2 || s.money < 8)];
  const out = [];
  if(isBirthday(s,f) && f.birthday!==today)out.push(option('birthday#'+f.id,'Gratulieren','Heute hat '+f.name+' Geburtstag!'));
  if (f.talked && !f.trust && f.repair !== today)
    out.push(option('apology#' + f.id, 'Um Verzeihung bitten', 'Eine falsche Tür kann jedem passieren.'));
  if (!d.errand && f.helped !== today && f.trust > 0)
    out.push(option('help#' + f.id, 'Helfen', task));
  if (d.cards && f.gift!==today && f.trust>0)
    out.push(option('card#'+f.id,'Karte verschenken','Selbst gemacht beim letzten Treffen. Kostenlos.'));
  if (f.gift !== today && f.trust > 0)
    out.push(option('gift#' + f.id, gift + ' · $3', 'Kleines Geschenk an ' + f.name, s.money < 3));
  if (trusted(f) && f.bonus !== today && s.districtLife.pet)
    out.push(option('photo#' + f.id, 'Tierfoto schicken', 'Ein neuer Schnappschuss von ' + d.pet.name));
  return out;
}

function petOptions(s) {
  const p = s.districtLife.pet;
  return [option('pet', 'Streicheln', 'Ein bisschen Zuwendung', !petNear(s)),
    option('feed', 'Füttern · $2', 'Futter vom Kiosk', p.fed >= 99 || s.money < 2),
    option('follow', p.home ? 'Mitnehmen' : 'Zu Hause ausruhen', p.home ? 'Beim nächsten Spaziergang dabei.' : 'Ein Nickerchen in deiner Wohnung.')];
}

function endErrand(s,completed=false) {
  const f = friend(s, s.districtLife.errand);
  if(f){
    if(!completed && f.previousFavour!=null)f.followUp=f.previousFavour;
    delete f.previousFavour;
    f.legacyErrand=false;
  }
  if (s.journal?.waypoint?.id === 'neighbour-help') s.journal.waypoint = null;
  s.districtLife.errand = null;
}
function favourGoal(f) {
  const id=story(f)[0],building=id.startsWith('b:licht:')?buildingFor(id):null;
  const p = building?{name:building.name,...spot(building.door)}:place(id);
  const name = f.name + ' · ' + p.name;
  return { id: 'neighbour-help', name, label: name, ...spot(p) };
}
export const favourRoute=s=>{
  const f=friend(s,s.districtLife?.errand);
  return f?favourGoal(f):null;
};

// Westkai celebrates on a short in-game calendar. A stable resident ID
// keeps a birthday unchanged across shifts, duplicate names and reloads.
const birthdayOf=f=>[...f.id].reduce((n,c)=>(n*31+c.charCodeAt(0))%12,0);
const birthdayIn=(s,f)=>(birthdayOf(f)+12-day(s)%12)%12;
const isBirthday=(s,f)=>birthdayIn(s,f)===0;
export function friendshipHint(s,f){
  if(f.hurt)return day(s)<f.hurt+2?'Ab Tag '+(f.hurt+2)+' ist eine Entschuldigung möglich.':'Wiedergutmachung kostet $8.';
  const days=Math.min(2,f.days),trust=Math.min(3,f.trust),until=birthdayIn(s,f);
  const progress=trusted(f)?'Anruf möglich':'Gesprächstage '+days+'/2 · Vertrauen '+trust+'/3';
  const gift=f.gift===day(s)?'Geschenk wieder ab 00:00':s.money<3?'Für ein Geschenk fehlen $'+(3-s.money):'Geschenk $3';
  const birthday=until?'Geburtstag in '+until+' '+(until===1?'Tag':'Tagen'):f.birthday===day(s)?'Heute gratuliert':'Heute Geburtstag!';
  return [progress,f.talked===day(s)?'Heute gesprochen':'Heute noch offen',gift,birthday].join(' · ');
}

// Walkable gathering spaces outside shop counters and workshop footprints.
const gatherings=[
  {name:'Picknick im Kanalgarten',x:18,z:-42,pose:'cook',question:'Was kommt auf das warme Brot?',
    options:['Honig und Birnen','Basilikum und Tomaten'],finish:'Brot aufteilen',
    endings:['Die Birnen knacken sogar unter dem Honig.','Meine Hände riechen bis morgen nach Basilikum.']},
  {name:'Teerunde am Kiosk',x:67,z:42,pose:'sip',question:'Welche Mischung probieren wir?',
    options:['Minze mit Limette','Apfel mit Zimt'],finish:'Tassen füllen',
    endings:['Ein Schluck und ich bin wieder am Meer.','So roch es vor der Schule immer im Treppenhaus.']},
  {name:'Lesepause am Nordbahnhof',x:87,z:369,pose:'read',question:'Was legen wir ins Tauschregal?',
    options:['Den alten Fahrplan','Eine Flaschenpost'],finish:'Widmung schreiben',
    endings:['Auf Gleis drei steht noch die alte Bahnhofsuhr.','Vielleicht landet der Brief diesmal in den Bergen.']},
  {name:'Abendbrot am Markt',x:19,z:-66,pose:'cook',question:'Das Gemüse ist geschnitten. Was machen wir daraus?',
    options:['Eine scharfe Suppe','Einen bunten Salat'],finish:'Schüsseln verteilen',
    endings:['Bis zur letzten Kelle leer. Morgen nehmen wir den grossen Topf.','Die letzte gelbe Tomate gehört dir.']},
  {name:'Musik vor dem Kino',x:-34,z:370,pose:'clap',question:'Wie fangen wir an?',
    options:['Im Takt der Bahn','Mit einem leisen Summen'],finish:'Gemeinsam einsetzen',
    endings:['Sogar die Leute in der Schlange haben mitgeklatscht.','Von drinnen kam eine zweite Stimme dazu.']},
  {name:'Malen in den Kirschgärten',x:-690,z:253.5,pose:'paint',question:'Was malen wir auf das Plakat?',
    options:['Den Himmelsgrat','Die erste Kirschblüte'],finish:'Plakat signieren',
    endings:['Man erkennt sogar den Weg zum Gipfel.','Das Rosa nehme ich fürs nächste Konzert gleich noch mal.']},
  {name:'Suppenpause im Kupferring',x:-810,z:-166.5,pose:'cook',question:'Was geben wir zum Kürbis?',
    options:['Geröstete Kerne','Eine Prise Ingwer'],finish:'Suppe verteilen',
    endings:['Endlich etwas zum Knuspern.','Das wärmt sogar nach der Nachtschicht.']},
  {name:'Tramkonzert am Südkanal',x:-750,z:-46.5,pose:'drum',question:'Wer spielt den ersten Takt?',
    options:['Die Trommel','Unsere Hände'],finish:'Refrain spielen',
    endings:['Die letzte Tram hat im Takt geklingelt.','Beim nächsten Mal machen die Leute am gegenüberliegenden Ufer mit.']}
];
function loadInvitation(v,friends){
  if(!v || !Number.isInteger(v.place) || !gatherings[v.place] || !Number.isFinite(v.until) ||
    !friends.some(f=>f.id===v.host && trusted(f) && !f.family))return null;
  const guest=v.guest!==v.host && friends.some(f=>f.id===v.guest && trusted(f) && !f.family)?v.guest:null;
  return {host:v.host,guest,place:v.place,until:number(v.until,1e8),accepted:v.accepted===true,
    introduced:!!guest && v.introduced===true,pick:[0,1].includes(v.pick)?v.pick:null,finished:v.finished===true};
}
function clearInvitation(s){
  if(s.journal?.waypoint?.id==='friend-meet')s.journal.waypoint=null;
  s.districtLife.invitation=null;
}
export function gathering(s){
  const v=s.districtLife?.invitation;
  if(!v || v.until<=s.time)return null;
  const host=friend(s,v.host),guest=v.guest && friend(s,v.guest);
  if(!trusted(host) || guest && !trusted(guest))return null;
  const site=gatherings[v.place];
  const group=guest?[host,guest]:[host],topic=sharedTopic(host,guest);
  return {v,site,group,goal:{id:'friend-meet',...spot(site),name:site.name},
    detail:group.map(f=>f.name).join(' & ')+(topic?' · '+topic:'')+' · noch '+Math.ceil(v.until-s.time)+' s Spielzeit'};
}
function planGathering(s,today){
  const d=s.districtLife,v=d.invitation;
  if(v && v.until<=s.time){
    if(v.accepted&&!v.finished)notify(s,'Treffen verpasst · Morgen gibt es eine neue Gelegenheit.');
    clearInvitation(s);
  }
  if(d.invitation || d.inviteDay===today || d.visit || s.customCast || s.jail || s.stars || s.arrest)return;
  if(s.time<(s.nextInvitationCheck||0))return;
  s.nextInvitationCheck=s.time+2;
  const people=callableFriends(s).filter(f=>!f.family && !f.id.startsWith('artisan:') && !s.down?.[f.id]);
  if(!people.length)return;
  const host=people[today%people.length];
  const local=lichtResident(host);
  const nearby=people.filter(f=>f!==host && lichtResident(f)===local);
  const guest=nearby.find(f=>sharedTopic(host,f)) || nearby.find(f=>f.role!==host.role) || nearby[0];
  d.inviteDay=today;
  const firstLocal=5,outings=d.outings||0;
  const place=local?firstLocal+outings%(gatherings.length-firstLocal):outings%firstLocal;
  d.invitation={host:host.id,guest:guest?.id||null,place,
    accepted:false,introduced:false,pick:null,finished:false,until:s.time+300};
  const {site,detail}=gathering(s);
  const topic=sharedTopic(host,guest);
  const tip=topic?'Bring doch '+guest.name+' mit! Wir mögen beide '+topic+'. ':'';
  post(s,host.name,tip+'Kommst du mit? '+site.name+'. Du kannst im Handy unter Freunde zusagen.');
  notify(s,site.name+' · '+detail+' · Handy → Freunde');
  s.saveDue=true;
}
export function gatheringChoices(s,a){
  const event=gathering(s);
  if(!event || !event.v.accepted || event.v.finished || s.interior || s.stars || s.inCar || s.onTrain ||
    s.busRide || s.jail || !a?.meeting || !a.visible || !near(a,s,4) || !near(s,event.site,5) ||
    !event.group.some(f=>f.id===a.id))return [];
  const {v,site,group}=event;
  if(v.guest&&!v.introduced)return [{id:'introduce',label:group[0].name+' und '+group[1].name+' vorstellen'}];
  if(v.pick===null)return site.options.map((label,i)=>({id:'choose'+i,label,prompt:site.question}));
  return [{id:'share',label:site.finish}];
}
export function joinGathering(s,a,id){
  if(!gatheringChoices(s,a).some(o=>o.id===id))return null;
  const {v,site,group}=gathering(s);
  s.saveDue=true;
  if(id==='introduce'){
    v.introduced=true;
    cut(s,'introductions',a);
    const [first,second]=group;
    return first.name+' kennt jetzt '+second.name+'. '+site.question;
  }
  if(id.startsWith('choose')){
    v.pick=Number(id.at(-1));
    s.gesture={pose:site.pose,at:s.time,duration:1.8};
    return site.options[v.pick]+' – gute Idee. Machst du den letzten Schritt mit mir?';
  }
  v.finished=true;
  cut(s,'together',a);
  v.until=s.time+28;
  s.districtLife.outings=(s.districtLife.outings||0)+1;
  s.districtLife.cards=Math.min(12,(s.districtLife.cards||0)+1);
  s.gesture={pose:'clap',at:s.time,duration:1.6};
  if(s.journal?.waypoint?.id==='friend-meet')s.journal.waypoint=null;
  const meal=site.pose==='cook';
  if(s.life){
    if(meal)s.life.food=Math.min(100,s.life.food+42);
    s.life.drink=Math.min(100,s.life.drink+(site.pose==='sip'?60:20));
    s.dizzy=Math.min(s.life.drink,s.life.food)<=10;
  }
  for(const f of group){
    f.trust=Math.min(12,f.trust+1);
    const line=f.helped?story(f)[3]:'Beim nächsten Treffen bringe ich '+story(f)[4]+' mit.';
    post(s,f.name,site.name+' · '+line);
    if(f.id!==a.id)s.events.push({type:'subtitle',speaker:f.name,text:line,person:f.id});
  }
  return site.endings[v.pick]+' '+(meal?'Essen und Wasser aufgefüllt. ':'')+'Vertrauen gestärkt. Du kannst eine Karte verschenken.';
}
function petNear(s) {
  const animal = s.districtPet;
  return s.districtLife.pet && animal?.id === s.districtLife.pet.id &&
    (animal.interior || null) === (s.interior || null) && near(s, animal, 4);
}

function loadVisit(v,friends){
  if(!v || !Number.isFinite(v.until) || !validId(v.room) || !buildingFor(v.room) ||
    !friends.some(f=>f.id===v.guest && trusted(f) && !f.family))return null;
  return {guest:v.guest,room:v.room,until:count(v.until),served:v.served===true};
}
function canHost(s,f){
  const d=s.districtLife;
  return myRoom(s) && trusted(f) && !f.family && !s.down?.[f.id] && !d.visit && d.visitDay!==day(s) &&
    !d.invitation?.accepted && !s.stars && !s.jail && !s.arrest && !s.customCast;
}
export function homeVisitor(s){
  const v=s.districtLife?.visit;
  if(!v || s.time>=v.until || s.interior!==v.room || !myRoom(s) || s.jail || s.arrest || s.customCast ||
    s.stars || s.down?.[v.guest])return null;
  const f=friend(s,v.guest);
  return trusted(f)?f:null;
}
export function serveTea(s,a){
  const f=homeVisitor(s);
  if(!f || !a?.homeGuest || !a.visible || a.id!==f.id || a.interior!==s.interior || !near(a,s,4) ||
    (a.unit||'')!==(s.unit||'') || a.fleeUntil>s.time || s.districtLife.visit.served)return null;
  s.districtLife.visit.served=true;
  cut(s,'pour-tea',a);
  s.gesture={pose:'sip',at:s.time,duration:2};
  f.trust=Math.min(12,f.trust+1);
  if(s.life){
    s.life.drink=Math.min(100,s.life.drink+45);
    s.dizzy=Math.min(s.life.food,s.life.drink)<=10;
  }
  const text='Danke für den Tee. Ich schicke dir ein Bild aus meiner Schicht.';
  post(s,f.name,'Für deinen Kühlschrank. Danke für die Einladung!',motif(f));
  s.saveDue=true;
  return text;
}

// The route ends in front of the shelf, away from the entrance and the
// reading group. The slab, painted frame and stocked shelves are separate
// milestones. Keep the three contribution dates even after many loans.
export const bookcase={x:81,z:374,w:1.84,d:.68};
export const bookGoal={id:'street-library',name:'Tauschregal · Nordbahnhof',x:bookcase.x,z:bookcase.z-1.9};
const books=[
  ['Gleis null','An freien Tagen fährt Ruth einen leeren Zug bis zur Küste. Im letzten Wagen sitzt ihre alte Schulklasse. Einmal im Jahr holt sie alle zum Baden ab.'],
  ['Die letzte Birne','Mabel legt die letzte Birne auf den Fenstersims. Als sie zurückkommt, steht ein Glas Konfitüre daneben. Der Zettel sagt nur «Bis zur nächsten Ernte!».'],
  ['Hinterm Vorhang','Der Pianist übt jede Nacht für einen leeren Saal. Erst im Frühling öffnet er die Fenster. Von zwanzig Balkonen summt ihm seine Melodie entgegen.']
];
function loadProject(raw){
  const stage=count(raw?.stage,3);
  const loan=raw?.loan;
  return {stage, dates:Array.from({length:stage},(_,i)=>count(raw?.dates?.[i])),
    coral:stage>=2 && raw?.coral===true,card:stage===3 && raw?.card===true,
    returned:count(raw?.returned),rewardDay:count(raw?.rewardDay),
    loan:stage===3 && Number.isInteger(loan?.index) && books[loan.index]?
      {index:loan.index,read:loan.read===true}:null};
}
export function byShelf(s){
  return !s.interior && !s.inCar && !s.onTrain && !s.busRide && !s.onRoof && !s.arrest &&
    !s.swimming && !s.stars && !s.jail && !s.customCast && near(s,bookcase,4.5);
}
function projectOptions(s){
  const d=s.districtLife,p=d.project;
  const act=(id,label,disabled=false)=>option('library#'+id,label,label,disabled);
  if(p.loan && !p.loan.read)return [act('read','Buch lesen')];
  if(!byShelf(s))return [];
  if(!p.stage){
    const occupied=near(s,bookcase,1.52) || near(s.parked,bookcase,4) || s.fleet?.some(v=>near(v,bookcase,4));
    return [act('base',occupied?'Platz freimachen':'Holzsockel bauen',occupied)];
  }
  if(p.stage===1)return [act('teal','Türkis streichen'),act('coral','Koralle streichen')];
  if(p.stage===2)return [act('donate','Bücher spenden · $4',s.money<4),act('card','1 Geschenkkarte spenden',!d.cards)];
  if(p.loan)return [act('return','Buch zurückgeben')];
  return books.map(([title],i)=>act('loan'+i,title+' ausleihen'));
}
function libraryAction(s,id){
  if(!projectOptions(s).some(o=>o.id==='library#'+id && !o.disabled))return null;
  const d=s.districtLife,p=d.project;
  let text;
  if(p.stage<3){
    if(p.stage===1)p.coral=id==='coral';
    if(p.stage===2){
      p.card=id==='card';
      if(p.card)d.cards--;
      else s.money-=4;
    }
    p.dates.push(day(s));
    text=['Der Sockel steht. Welche Farbe soll der Rahmen haben?','Der Rahmen ist fertig. Jetzt fehlen noch Bücher.',
      'Das Tauschregal ist eröffnet! Leih dir ein Buch aus.'][p.stage];
    p.stage++;
    const gained=changeTrust(s,2);
    if(gained)text+=' · +'+gained+' SC';
    if(s.journal?.waypoint?.id===bookGoal.id)s.journal.waypoint=null;
    if(p.stage===3)post(s,'Nordbahnhof','Danke für deine Spende. Die erste Rückgabe am Tag bringt dir eine Geschenkkarte.');
  }else if(id==='read'){
    p.loan.read=true;
    text='Gelesen · '+books[p.loan.index][0];
    s.gesture={pose:'read',at:s.time,duration:3};
  }else if(id==='return'){
    p.loan=null;
    p.returned++;
    text='Danke für die Rückgabe!';
    if(p.rewardDay!==day(s) && d.cards<12){
      d.cards++;
      p.rewardDay=day(s);
      text+=' · +1 Geschenkkarte';
      if(changeTrust(s,1))text+=' · +1 SC';
    }
  }else{
    p.loan={index:Number(id.at(-1)),read:false};
    text='Du kannst das Buch überall im Handy unter Freunde → Quartier lesen.';
  }
  if(s.journal?.waypoint?.id===bookGoal.id && byShelf(s))s.journal.waypoint=null;
  s.saveDue=true;
  return reply('Nordbahnhof',text);
}

export function socialAction(s, id, value) {
  const d = s.districtLife;
  if (!d || s.jail || s.customCast || typeof id !== 'string') return null;
  const [key, target] = id.split('#');
  const today = day(s);
  if(key==='library')return libraryAction(s,target);
  if(key==='visit'){
    const f=friend(s,target);
    if(!canHost(s,f))return null;
    d.visit={guest:f.id,room:s.interior,until:Math.ceil(s.time+240),served:false};
    d.visitDay=today;
    s.saveDue=true;
    return reply(f.name,f.name+' ist da. Sprich mit deinem Gast, um Tee zu servieren.');
  }
  if(key==='farewell'){
    const f=homeVisitor(s);
    if(!f || f.id!==target)return null;
    d.visit=null;
    s.saveDue=true;
    return reply(f.name,'Bis zum nächsten Mal!');
  }
  if(key==='meet' || key==='decline'){
    const event=gathering(s);
    if(!event || event.v.host!==target || event.v.finished)return null;
    if(key==='decline'){
      clearInvitation(s);
      return reply(event.group[0].name,'Alles gut. Wir sehen uns ein anderes Mal.');
    }
    if(event.v.accepted || s.stars || d.visit)return null;
    event.v.accepted=true;
    if(s.journal && !s.journal.waypoint)s.journal.waypoint=event.goal;
    return reply(event.group[0].name,'Bis gleich! Sprich uns dort an. '+event.site.name);
  }
  if (key === 'adopt') {
    const which = byId(target), current = value || s.districtStrays?.find(a => a.id === target);
    if (d.pet || !which || !current || current.id !== target || !current.visible || current.fleeUntil > s.time ||
        s.interior || s.inCar || s.swimming || s.onRoof || !near(s, current, 4)) return null;
    d.pet = { id: target, name: which.name, kind: which.kind, bond: 1, fed: 85, home: false,
      meal: 0, pat: 0, walked: 0, progress: 0, finds: 0, dayFinds: 0, findDay: 0 };
    s.districtPet = current;
    cut(s,which.kind==='cat'?'new-cat':'new-dog',current);
    post(s, 'Eda', 'Im Handy kannst du deinem Tier einen Namen geben. Geht zu Fuss los und folgt der ersten Fährte.');
    return reply('Eda', which.name + ' hat jetzt ein Zuhause bei dir.');
  }
  if (key === 'cancel' && d.errand) {
    endErrand(s);
    return reply('Quartier', 'Der Gefallen kann warten.');
  }
  const p = d.pet;
  if (key === 'name' && p) {
    const name = clean(value, 16);
    if (!name || !/[\p{L}\p{N}]/u.test(name)) return reply('Eda', 'Gib deinem Tier einen Namen mit Buchstaben oder Zahlen.', false);
    p.name = name;
    if (s.districtPet) s.districtPet.name = name;
    return reply('Eda', 'Ab jetzt heisst dein Tier ' + name + '.');
  }
  if (p && petOptions(s).some(o => o.id === id && !o.disabled)) {
    if (key === 'pet') {
      if (p.pat !== today) p.bond = Math.min(20, p.bond + 1);
      p.pat = today;
      Object.assign(s.districtPet, { emotion: 'love', emotionAge: 0, reactionUntil: s.time + 2 });
      if(value?.id===p.id)cut(s,p.kind==='cat'?'chin-scratch':'high-paw',s.districtPet);
      return reply(p.name, p.kind === 'dog' ? 'Der ganze Hund wedelt mit.' : 'Das Schnurren ist bis zur Haustür zu hören.');
    }
    if (key === 'feed') {
      s.money -= 2;
      p.fed = Math.min(100, p.fed + 38);
      if (p.meal !== today) p.bond = Math.min(20, p.bond + 1);
      p.meal = today;
      if(value?.id===p.id&&petNear(s))cut(s,'bowl',s.districtPet);
      return reply(p.name, 'Die Schale ist leer. Der Blick sagt etwas anderes.');
    }
    p.home = !p.home;
    s.districtTrail = null;
    return reply('Eda', p.home ? p.name + ' ruht sich zu Hause aus.' : p.name + ' kommt beim nächsten Spaziergang mit.');
  }
  const f = friend(s, target);
  if (!f || !options(s, f).some(o => o.id === id && !o.disabled)) return null;
  const offer=offerFor(f);
  const [,task, , ,gift] = offer;
  // A phone message is not a face-to-face encounter.
  const present=value?.id===f.id&&value.visible&&near(s,value,4)&&
    (value.interior||null)===(s.interior||null)&&(value.unit||'')===(s.unit||'');
  if(key==='birthday'){
    f.birthday=today;
    if(present)cut(s,'birthday',value);
    f.trust=Math.min(12,f.trust+1);
    const text='Du hast daran gedacht! Ich hebe dir ein Stück Kuchen auf.';
    post(s,f.name,text);
    return reply(f.name,text);
  }
  if (key === 'help') {
    f.previousFavour=!!f.followUp;
    f.followUp=offer!==firstFavour(f);
    d.errand = f.id;
    if (s.journal && !s.journal.waypoint) s.journal.waypoint = favourGoal(f);
    return reply(f.name, task + ' Du findest das Ziel im Handy unter Freunde.');
  }
  if (key === 'repair' || key === 'apology') {
    if (key === 'repair') s.money -= 8;
    f.repair = today;
    if(present)cut(s,'reconcile',value);
    f.hurt = 0;
    f.trust = 1;
    post(s, f.name, 'Danke für die Entschuldigung. Lass uns langsam wieder anfangen.');
    return reply(f.name, key === 'repair' ? 'Danke. Ich brauche noch Zeit, bis ich dir wieder vertrauen kann.' : 'Nächstes Mal klingelst du bitte.');
  }
  if (key === 'gift' || key==='card') {
    if(key==='gift')s.money -= 3;
    else d.cards--;
    f.gift = today;
    if(present)cut(s,key==='card'?'postcard':'little-gift',value);
    f.trust = Math.min(12, f.trust + 1);
    const text = (key==='gift'?gift+' kann ich wirklich brauchen. Danke! · −$3':'Die Karte stelle ich aufs Fensterbrett. Danke!')+' · Vertrauen '+f.trust+'/12';
    post(s, f.name, text);
    return reply(f.name, text);
  }
  f.bonus = today;
  f.trust = Math.min(12, f.trust + 1);
  const text = p.name + ' hat den gleichen Blick wie ich am Montagmorgen. Schick mir bitte noch eins!';
  post(s, f.name, text);
  return reply(f.name, text);
}

const scents = [
  ['garden', 'ein alter Messingknopf', 4], ['pizzeria', 'das Trinkgeld vom Freitag', 6],
  ['market', 'eine verbeulte Spendendose', 5], ['tea-kiosk', 'zwei Münzen unter einer Serviette', 3],
  ['playground', 'ein Anhänger mit einem winzigen Fussball', 7], ['station', 'ein vergessener Kofferschlüssel', 8],
  ['park', 'eine Brosche in Form einer Pfote', 9], ['beach', 'eine Flaschenpost von Rosa', 10],
];
export function scentGoal(p) {
  const [id, find, value] = scents[p.finds % scents.length];
  return { id: 'pet-scent', name: 'Fährte · ' + place(id).name, ...spot(place(id)), find, value };
}

export function districtStep(s, dt) {
  if (!s.districtLife || !Number.isFinite(dt) || dt <= 0) return;
  const d = s.districtLife, today = day(s);
  if(d.visit && !homeVisitor(s)){
    if(s.time>=d.visit.until && myRoom(s))notify(s,'Dein Gast hat sich verabschiedet.');
    d.visit=null;
    s.saveDue=true;
  }
  planGathering(s,today);
  if (d.letterDay !== today) {
    d.letterDay = today;
    const list = d.friends.filter(trusted);
    if (list.length) {
      const f = list[today % list.length];
      const picture=motif(f);
      post(s, f.name, interests[picture][1]+' '+(d.errand===f.id?story(f)[1]:news(f)),picture);
      notify(s, 'Nachricht von ' + f.name + ' · Freunde');
    }
  }
  const walking = !s.interior && !s.inCar && !s.onTrain && !s.busRide && !s.swimming && !s.climb && !s.onRoof && !s.customCast;
  const f = d.errand && friend(s, d.errand);
  if (f && walking && near(s, favourGoal(f), 4.2)) {
    f.helped = today;
    f.trust = Math.min(12, f.trust + 2);
    const amount = f.id === 'toni' || f.id === 'rosa' ? 0 : 5;
    s.money += amount;
    changeTrust(s,amount?1:3);
    post(s, f.name, story(f)[2]);
    notify(s, f.name + ' bedankt sich · ' + (amount ? '+$5' : '+3 Social Credits') + ' · +2 Vertrauen');
    endErrand(s,true);
  }
  const p = d.pet;
  if (!p) return;
  if (p.findDay !== today) {
    p.findDay = today;
    p.dayFinds = 0;
  }
  p.fed = Math.max(0, p.fed - Math.min(dt, 0.15) * (p.home ? 0.014 : 0.064));
  const prev = s.districtTrail;
  if (p.home || !walking || s.districtPet?.id !== p.id || !near(s, s.districtPet, 9)) {
    s.districtTrail = null;
    return;
  }
  s.districtTrail = spot(s);
  if (!prev) return;
  const step = Math.hypot(s.x - prev.x, s.z - prev.z);
  if (step > 10 * dt + 0.25) return;
  p.walked += step;
  p.progress = Math.min(200, p.progress + step);
  if (p.progress < 16 || p.dayFinds >= 3 || p.fed <= 10) return;
  const goal = scentGoal(p);
  if (!near(s, goal, 5.5) || !near(s.districtPet, goal, 7)) return;
  p.finds++;
  p.dayFinds++;
  p.progress = 0;
  p.bond = Math.min(20, p.bond + 1);
  const cash = goal.value + Math.floor(p.bond / 5);
  s.money += cash;
  if (s.journal?.waypoint?.id === goal.id) s.journal.waypoint = null;
  const text = 'Gefunden · ' + goal.find + ' · Fundprämie +$' + cash;
  post(s, p.name, text);
  notify(s, p.name + ' hat etwas entdeckt! +$' + cash);
}

export function renderDistrictLife(s, helpers, tab = 'people') {
  const { body, node, button, line, section, caption, message, changed, routeButton } = helpers;
  const d = s.districtLife;
  const reopen = next => {
    body.replaceChildren();
    renderDistrictLife(s, helpers, next);
  };
  const tabs = node('div', null, 'phone-tabs');
  for (const [key, title] of [['people', 'Freunde'], ['pet', 'Haustier'], ['letters', 'Post'], ['project','Quartier']]) {
    const control = button(title, () => reopen(key), null, tab === key ? 'gold' : '');
    control.setAttribute('aria-pressed', String(tab === key));
    tabs.append(control);
  }
  body.append(tabs);
  if(tab==='people'){
    const meter=node('meter',null,'trust-meter');
    meter.min=0;meter.max=100;meter.value=trustScore(s);
    meter.setAttribute('aria-label','Social Credits');
    body.append(line('Social Credits · '+meter.value+' / 100 · '+standing(s),
      'Ab 60 teilen neue Bekannte ihr Wasser. Tippe im Spiel oben auf SC, um zu helfen.',meter));
  }
  function commit(id, value) {
    const result = socialAction(s, id, value);
    if (!result?.ok) {
      message(result?.text || 'Das geht gerade nicht.');
      return;
    }
    reopen(tab);
    changed(result.text);
  }
  function controls(items) {
    const row = node('div', null, 'phone-tabs');
    for (const opt of items) {
      const control = button(opt.label, () => commit(opt.id));
      control.disabled = opt.disabled || !!s.jail || !!s.customCast;
      control.title = opt.detail;
      row.append(control);
    }
    return row;
  }
  if(tab==='project'){
    const p=d.project;
    const next=['Stell dich vor die gelbe Bodenmarkierung. Gemeinsam bauen wir einen Bücherschrank.',
      'Montiere die Regalbretter und wähle den Anstrich.',
      'Fülle das Regal mit Büchern. Du hast $'+s.money+' und '+d.cards+' Geschenkkarten.',
      'Die erste Rückgabe pro Tag bringt dir eine Geschenkkarte. Bisherige Rückgaben: '+p.returned+'.'];
    body.append(section('Tauschregal · '+p.stage+'/3'),line('Nordbahnhof',next[p.stage],byShelf(s)?null:routeButton(bookGoal,'Zum Regal')));
    if(!byShelf(s))body.append(caption('Gehe zu Fuss zum Regal und öffne hier wieder „Quartier“.'));
    if(p.loan){
      const [title,page]=books[p.loan.index];
      body.append(line(title,p.loan.read?page:'Ausgeliehen · Lies es, wo du möchtest.'));
    }
    const list=projectOptions(s);
    if(list.length)body.append(controls(list));
    if(!p.stage && list[0]?.disabled)body.append(caption('Lass zwei Meter Abstand und stelle Fahrzeuge weiter weg.'));
    if(p.stage){
      body.append(section('Deine Beiträge'));
      const entries=['Holzsockel gebaut',p.coral?'Korallenrot gestrichen':'Türkis gestrichen',
        p.card?'1 Geschenkkarte für Bücher gespendet':'$4 für Bücher gespendet'];
      p.dates.forEach((date,i)=>body.append(line('Tag '+date,entries[i])));
    }
    return;
  }
  if (tab === 'letters') {
    body.append(section('Post aus dem Quartier'));
    if (!d.mail.length) body.append(caption('Deine ersten Nachrichten kommen nach einem Gespräch in der Stadt.'));
    for (const m of d.mail.slice().reverse()) {
      const image=workdayImage(node,m);
      if(image)body.append(image);
      body.append(line(m.from, m.text, node('small', 'Tag ' + m.day)));
    }
    return;
  }
  if (tab === 'pet') {
    const p = d.pet;
    if (!p) {
      body.append(section('Ein Zuhause gesucht'), caption('Geh zu einem der beiden Tiere und wähle «Reden» oder «Ansehen». Du kannst ein Tier bei dir aufnehmen.'));
      for (const a of strays) body.append(line(a.name + (a.kind === 'cat' ? ' · Katze' : ' · Hund'), a.place, routeButton(a)));
      return;
    }
    body.append(section(p.name), caption('Bindung ' + p.bond + '/20 · Satt ' + Math.ceil(p.fed) +
      '% · Gemeinsam ' + Math.floor(p.walked) + ' m · ' + p.finds + ' Funde'), controls(petOptions(s)));
    const naming = node('div', null, 'phone-tabs');
    const input = node('input');
    input.type = 'text';
    input.value = p.name;
    input.maxLength = 16;
    input.autocomplete = 'off';
    input.setAttribute('aria-label', 'Name deines Haustiers');
    Object.assign(input.style, { font: 'inherit', fontSize: '16px', color: 'inherit', border: '1px solid #94aac877',
      background: '#0b1427', borderRadius: '10px', width: '9em', maxWidth: '100%', padding: '10px' });
    naming.append(input, button('Umbenennen', () => commit('name', input.value)));
    body.append(line('Tiername'), naming);
    const goal = scentGoal(p);
    if (p.home) body.append(line('Zu Hause', 'Dein Tier ruht sich in der ersten Wohnung aus.',
      routeButton({ ...spot(buildingFor(HOME_ID).door), id: HOME_ID, name: 'Zuhause' })));
    else if (p.fed <= 10) body.append(caption('Eine kleine Stärkung vor dem nächsten Fund tut gut.'));
    else if (p.dayFinds >= 3) body.append(caption('Drei Funde! Morgen gibt es eine frische Spur.'));
    else body.append(line(goal.name, 'Geh mit ' + p.name + ' zu Fuss hin. ' + Math.min(16, Math.floor(p.progress)) +
      '/16 m auf der Spur.', routeButton(goal)));
    return;
  }
  const visitor=homeVisitor(s);
  if(visitor){
    const hint=d.visit.served?'Tee serviert.':'Sprich mit deinem Gast und serviere Tee.';
    body.append(section('Besuch zu Hause'),line(visitor.name,hint+' Noch '+Math.ceil(d.visit.until-s.time)+' s.',
      button('Verabschieden',()=>commit('farewell#'+visitor.id))));
  }
  const event=gathering(s);
  if(event && !event.v.finished && !visitor){
    const {v,site,goal,detail}=event;
    const card=node('div',null,'task-card');
    card.append(line(site.name,detail,v.accepted?routeButton(goal,'Zum Treffen'):null));
    if(v.accepted)card.append(caption('Sprich am Treffpunkt mit '+event.group[0].name+'.'));
    const list=[];
    if(!v.accepted)list.push(option('meet#'+v.host,'Zusagen',s.stars?'Zuerst die Fahndung beenden.':'Gemeinsam etwas unternehmen.',!!s.stars));
    list.push(option('decline#'+v.host,v.accepted?'Absagen':'Heute nicht','Heute auslassen, ohne Vertrauen zu verlieren.'));
    card.append(controls(list));
    body.append(section(v.accepted?'Verabredung':'Einladung'),card);
  }
  const active = friend(s, d.errand);
  if (active) {
    body.append(section('Offener Gefallen'), line(active.name, story(active)[1], routeButton(favourGoal(active),'Zum Gefallen')),
      button('Später erledigen', () => commit('cancel')));
    if(s.journal?.waypoint && s.journal.waypoint.id!=='neighbour-help')
      body.append(caption('Deine Karte zeigt noch '+s.journal.waypoint.name+'. Mit „Zum Gefallen“ wechselst du die Route.'));
  }
  body.append(section('Westkai & Lichtbrück · $'+s.money),
    caption('Ab 3 Vertrauen und zwei Gesprächstagen könnt ihr telefonieren. Erstes Gespräch am Tag, Treffen und Geschenke geben je +1 Vertrauen. Ein Gefallen gibt +2.'));
  if(d.outings)body.append(caption('Gemeinsame Treffen · '+d.outings+' · Geschenkkarten '+d.cards+'/12'));
  if(!visitor && callableFriends(s).length)body.append(caption(d.visitDay===day(s)?
    'Morgen kannst du wieder Besuch empfangen.':d.invitation?.accepted?'Besuch zu Hause ist nach der Verabredung möglich.':
    'In deiner Wohnung kannst du einmal täglich jemanden zum Tee einladen. Beim Hinausgehen endet der Besuch.'));
  if (!d.friends.length) body.append(line('Mabel · Bäckerin', 'Tagsüber am Trottoir gegenüber von Sofias Pizzeria.',
    routeButton({ id: 'baker', name: 'Mabel', x: -18, z: 8.5 })));
  const ordered = [...d.friends].sort((a, b) => b.talked - a.talked || b.trust - a.trust);
  for (const f of ordered) {
    const list = options(s, f);
    if(canHost(s,f))list.unshift(option('visit#'+f.id,'Zum Tee einladen','Vier Minuten Besuch bei dir zu Hause.'));
    const prompt = f.hurt ? 'Zeit zum Versöhnen ab Tag ' + (f.hurt + 2) :
      list.find(o => o.id.startsWith('help#'))?.detail || (f.helped === day(s) ? 'Heute schon geholfen.' : f.role);
    const card = node('div', null, 'task-card');
    card.append(line(f.name + ' · ' + nameOf(f), prompt, node('small', f.trust + '/12')));
    card.append(line(f.role||'Kontakt',friendshipHint(s,f),trusted(f) && helpers.panel ?
      button('Anrufen',()=>helpers.panel('calls','friend:'+f.id),'phone'):null));
    const memory=savedMemory(f.memory);
    if(memory)card.append(line('Erinnerung · '+memory.title,memory.text));
    else if(trusted(f) && f.helped && d.errand!==f.id)
      card.append(node('small',f.name+' möchte dir beim nächsten Treffen etwas erzählen.'));
    if (list.length) card.append(controls(list));
    if (trusted(f) && f.home && buildingFor(f.home)) {
      const home = buildingFor(f.home), label = f.name + ' · Zuhause';
      const schedule = districtHome(f) ? 'Besuch ab 21 Uhr' : f.unit ? 'Wohnung ' + f.unit.split(':').slice(1).join('.') : 'Am Abend vorbeischauen';
      card.append(line(schedule, home.name, routeButton({ id: f.home, name: label, ...spot(home.door) })));
    }
    body.append(card);
  }
}
