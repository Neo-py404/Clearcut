import { BLOCK, berths, buildingDirectory, isMilitary, isRoad, isRunway, places } from './map.mjs';
import { busDuty, serviceStop } from './transit.mjs';
import { inOpening } from './campaign.mjs';

// Each contract builds its route from its saved edition. Keep only progress, never
// coordinates, strings for future objectives, or rewards, in the active save.
const byId = new Map(places.map(p => [p.id, p]));
const choose = (n, ...values) => values[n % values.length];
const at = (place, label, options) => ({ place, label, ...options });
const beat = (place, label, hits = 1, options) => at(place, label, { hits, ...options });
const focus = (place, label = 'Foto aufnehmen', still = 1.5) => at(place, label, { still });
const ride = (place, label, vehicle, options) => at(place, label, { vehicle, ...options });
const gate = (place, vehicle, options) => ride(place, 'Tor passieren', vehicle, { auto: true, ...options });
const say = (place, label, speaker, line) => at(place, label, { speaker, line });
const story = 'Geschichte', work = 'Aufträge', play = 'Freizeit', city = 'Stadtleben', after = 'Nachspiel';
const chapters = [
  {
    id: 'can', title: 'Eine Dose ohne Adresse', who: 'Mina', pay: 32,
    intro: 'Auf dem Flohmarkt liegt eine Filmdose mit der Schrift meiner Mutter. Ich kann hier oben im Vorführraum nicht weg.',
    steps: () => [
      say('flea-market', 'Filmdose abholen', 'Taro', 'Auf dem Deckel steht «Linie Null». Keine Sorge, ich habe sie im Dunkeln gelassen.'),
      beat('cinema', 'Film einfädeln', 2),
    ],
    end: 'Da ist meine Mutter am Steuer der letzten Hafenfähre! Aber der Film reisst vor der Ankunft. Auf dem Rand steht eine Teetasse.',
  },
  {
    id: 'steam', title: 'Der Abdruck', who: 'Imani', pay: 38,
    intro: 'Eine Tasse? Unsere alten Teetickets hatten genau so einen Stempel. Am Kanal hängt noch ein Plakat.',
    steps: () => [
      focus('photo-canal', 'Stempel fotografieren'),
      say('tea-kiosk', 'Abdruck vergleichen', 'Imani', 'Siehst du den Sprung im Henkel? Den Stempel hat Taro geschnitzt. Er war damals der Schiffsjunge.'),
      at('quay-office', 'Im Fahrtenbuch nachsehen'),
    ],
    end: 'Letzter Eintrag in Taros Handschrift: «Alle von Bord. Der Rest bleibt bei mir.» Frag ihn, was er damit meinte.',
  },
  {
    id: 'spool', title: 'Zwei linke Hände', who: 'Taro', pay: 46,
    intro: 'Ich habe beim Aufwickeln das Ende abgerissen. Drei Meter Schande in einer Keksdose. Hilfst du mir, die Werkbank frei zu räumen?',
    steps: () => [
      say('flea-market', 'Werkstattschlüssel holen', 'Taro', 'Damals hab ich allen erzählt, der Film wäre ins Wasser gefallen. Sogar deiner Mina.'),
      focus('shipyard', 'Unter der Werkbank suchen', 2),
      beat('shipyard', 'Klebenaht ausrichten', 3),
    ],
    end: 'Auf dem letzten Bild steht jemand ganz allein am Anleger. Das kann doch nicht sein. Esra hat von Land aus fotografiert.',
  },
  {
    id: 'negative', title: 'Eine Person zu viel', who: 'Esra', pay: 48,
    intro: 'Auf meinem Negativ sind zwei Personen. Stell dich an die alte Mole und nimm das Geländer mit ins Bild.',
    steps: () => [
      at('photo-board', 'Negativ ausleihen'),
      focus('photo-promenade', 'Bildausschnitt nachstellen', 2),
      beat('photo-board', 'Bilder übereinanderlegen', 2),
    ],
    end: 'Die zweite Person ist ein Kind, hinter dem Poller fast unsichtbar. Die kleine Mina hält einen Brief hoch. Auf dem Umschlag steht «Für später».',
  },
  {
    id: 'later', title: 'Für später', who: 'Mina', pay: 54,
    intro: 'Das war mein erster Kinoplan! Mama steckte ihn in den Briefkasten der Fähre. Der steht jetzt im Park, bei den Enten.',
    steps: () => [
      focus('pond', 'Messingschild entziffern'),
      beat('park', 'Klemmendes Schloss lösen', 2),
      say('playground', 'Plan entfalten', 'Mina', '«Kino für alle. Eintritt eine Geschichte.» Ich würde das heute noch genauso machen. Am liebsten am Strand.'),
    ],
    end: 'Taro hat den Projektor schon aus dem Keller geholt. Sag ihm bitte, er soll zur Premiere kommen. Und in der ersten Reihe sitzen.',
  },
  {
    id: 'premiere', title: 'Eintritt eine Geschichte', who: 'Mina', pay: 95,
    intro: 'Am Strand ist Platz für die ganze Stadt. Hol Taro ab und such dir fürs Schlussbild eine der beiden Filmrollen aus.',
    steps: (n, cut) => [
      say('cinema', 'Taro einladen', 'Taro', 'Also gut. Aber das Ende bestimmst du. Mein Stück Film oder Esras Foto? Im Handy kannst du die Fassung wechseln.'),
      at(cut ? 'photo-board' : 'shipyard', cut ? 'Esras Bild einpacken' : 'Taros Rolle einpacken'),
      beat('beach', 'Bild scharfstellen', 2),
      focus('beach', 'Abspann ansehen', 3),
    ],
    end: cut => cut
      ? 'Auf Esras Foto erkennt man sogar meine Zahnlücke. Taro hat das lauteste Lachen. Ab jetzt sammeln wir neue Geschichten für unser Strandkino.'
      : 'Am Ende von Taros Film wackelt die Kamera. Mama winkt mir zu. Das habe ich ganz vergessen. Ab jetzt sammeln wir neue Geschichten fürs Strandkino.',
  },
].map(c => ({ ...c, group: story }));

const contract = (id, group, title, who, pay, intro, steps, end, options) =>
  ({ id, group, title, who, pay, intro, steps, end, ...options });
// These sites have no storefront. Keep the exact position, including over water.
const site = (id, name, vehicle, { x, z }, radius, label, options) =>
  ride(id, label, vehicle, { name, x, z, radius, kind: vehicle, ...options });
const berth = (vehicle, name, label, radius) => site('berth-' + vehicle, name, vehicle, berths[vehicle], radius, label);
const buoy = (id, name, x, z) => site(id, name, 'boat', { x, z }, 17, 'Messboje passieren', { auto: true });
const flyover = (id, name, x, z, altitude, label = 'Überflug') =>
  site(id, name, 'plane', { x, z }, 55, label, { auto: true, altitude });
const drop = (place, altitude) => gate(place, 'helicopter',
  { label: 'Für Abwurf schweben', altitude, radius: 26, still: 1.5 });
const checkpoint = (id, name, x, z) => site(id, name, 'motorcycle', { x, z }, 9, 'Kontrollpunkt passieren',
  { kind: 'airport', auto: true });

const postStops = 4;
let postalLoop;

// Insert each entrance where it adds the least walking to the loop. Directory
// order breaks ties, and centimetres keep the same order across saved games.
function postLoop() {
  if (postalLoop) return postalLoop;
  const doors = buildingDirectory().filter(p => !isMilitary(p.x, p.z));
  const cm = (a, b) => Math.round(dist(a, b) * 100);
  const loop = [];
  for (const door of doors) {
    let cost = Infinity, index = 0;
    for (let i = 0; i < loop.length; i++) {
      const a = loop[i], b = loop[(i + 1) % loop.length];
      const extra = cm(a, door) + cm(door, b) - cm(a, b);
      if (extra < cost) { cost = extra; index = i + 1; }
    }
    loop.splice(index, 0, door);
  }
  const first = loop.findIndex(p => p.kind === 'pizzeria');
  postalLoop = loop.slice(first).concat(loop.slice(0, first));
  // A short insertion can still leave a long return leg across a valley.
  // Reverse local stretches to reduce long legs, preserving Sofia's first run.
  const cost=(a,b)=>Math.round(100*((a.x-b.x)**2+(a.z-b.z)**2));
  for(let sweep=0;sweep<5;sweep++) {
    let changed=false;
    for(let i=3;i<postalLoop.length-1;i++) for(let j=i+2;j<Math.min(postalLoop.length,i+80);j++) {
      const a=postalLoop[i],b=postalLoop[i+1],c=postalLoop[j],d=postalLoop[(j+1)%postalLoop.length];
      if(cost(a,c)+cost(b,d)>=cost(a,b)+cost(c,d)) continue;
      postalLoop.splice(i+1,j-i,...postalLoop.slice(i+1,j+1).reverse());
      changed=true;
    }
    if(!changed) break;
  }
  return postalLoop;
}

function postPosition(n) {
  const total = postLoop().length, perRound = Math.ceil(total / postStops);
  const index=n%perRound, short=perRound*postStops-total;
  // Distribute the incomplete final round across the last few routes so
  // even a single additional address still gets a full neighbourhood run.
  const transition=perRound-short;
  return { delivered:index*postStops-Math.max(0,index-transition), total, round: 1 + Math.floor(n / perRound) };
}

// A cancelled tour can be retried. Only completed tours and the active
// step index contribute to this round, so older saves need no extra fields.
export function postProgress(state) {
  const a = state.activities;
  const progress = postPosition(a?.counts?.posttour ?? 0);
  if (a?.active?.id === 'posttour') progress.delivered += a.active.index;
  return progress;
}

const postMail = [
  ['Postkarte übergeben', 'Das ist ja die Fähre, mit der wir früher zur Schule fuhren!'],
  ['Einschreiben quittieren', 'Endlich der Bescheid. Ich habe den Platz in der Musikschule!'],
  ['Päckli abgeben', 'Die Ersatzteile! Heute Abend läuft das alte Radio wieder.'],
  ['Einladung überreichen', 'Ein Fest am Hafen? Ich bringe meinen Zitronenkuchen mit.'],
  ['Fotos zustellen', 'Schau, die ganze Mannschaft auf einem Bild. Das rahme ich ein.'],
  ['Zeitung abgeben', 'Gleich mal nachsehen, ob mein Leserbrief drinsteht.'],
  ['Brief überreichen', 'Die Handschrift kenne ich. Meine Schwester schreibt wieder von See.'],
];

function postTour(n) {
  const { delivered: offset, total, round } = postPosition(n);
  const loop = postLoop(), lap = round - 1;
  const size = (postPosition(n+1).delivered||total) - offset;
  return Array.from({ length: size }, (_, i) => {
    // Shift the starting door on each circuit so neighbours get new groupings.
    const door = loop[(offset + i + lap) % total];
    const parcel=(offset + i + 2 * lap) % postMail.length;
    const [label, line] = postMail[parcel];
    const timed = i === (n + 1) % size;
    const reply = timed ? 'Das Datum ist gut zu lesen. Danke fürs Abstempeln!' : line;
    return at(door.id, timed ? 'Poststempel setzen' : label, {
      ...door, parcel, radius: 2.4, hits: timed ? 1 : undefined,
      // Nico reports the final delivery and payout in the same subtitle slot.
      speaker: door.name, line: i < size - 1 ? reply : undefined,
    });
  });
}

const jobs = [
  contract('mail', work, 'Post für zwei', 'Nico', 35, 'Die roten Umschläge gehen zuerst raus. Die letzte Adresse wechselt bei jeder Tour.',
    n => [at('courier', 'Briefe sortieren'), at(choose(n, 'home', 'delivery', 'cafe'), 'Eilbrief einwerfen'),
      at(choose(n, 'gym', 'mall', 'tea-kiosk'), 'Post ausliefern')], 'Alles im Kasten. Die nächste Runde liegt schon bereit.'),
  contract('posttour', work, 'Quartierpost', 'Nico', 43,
    'Gib die Post direkt an den Haustüren ab. Setze den Stempel bei «JETZT!». Die Expresszeit läuft ab der ersten Zustellung.',
    postTour, 'Die Tasche ist leer. Die nächste Tour liegt bereit.', { seconds: 95 }),
  contract('produce', work, 'Kiste mit Aussicht', 'Sofia', 39, 'Die Tomaten müssen heil ankommen. Für eine Fahrt ohne Stoss gibt es Trinkgeld.',
    n => [beat('market', 'Tomaten polstern', 2), at(choose(n, 'pizzeria', 'cafe', 'restaurant'), 'Kiste abstellen')],
    'Die kommen gleich auf den Grill.', { fragile: true }),
  contract('line8',work,'Linie 8 · Fahrdienst','Leitstelle',92,
    'Hol einen Linienbus. Halte parallel am Fahrbahnrand, warte vier Sekunden und bestätige die Abfahrt. Drei Halte pro Schicht.',
    busDuty,'Alle Fahrgäste sind am Ziel. Schicht beendet!',{seconds:90,fragile:true}),
  contract('taxi', work, 'Die letzte Verbindung', 'Taxizentrale', 61, 'Dein Fahrgast hat einen Anschluss. Bei pünktlicher Ankunft gibt es einen Zuschlag.',
    n => {
      const name=choose(n,'Rita','Luca','Mara','Noah');
      return [ride(choose(n, 'station', 'airport', 'cinema','gym'), name+' einsteigen lassen', 'taxi',
        {speaker:name,line:choose(n,'Ich muss zum Flughafen.','Mein Zug fährt gleich.','Bitte zur Werkstatt.','Der Film beginnt bald.')}),
        ride(choose(n, 'airport', 'station', 'garage','cinema'), name+' aussteigen lassen', 'taxi', { follower: 'passenger' })];
    },
    'Perfekt, den Rest schaffe ich zu Fuss!', { seconds: 85 }),
  contract('garage', work, 'Probefahrt', 'Taro', 53, 'Überführe den Wagen zur Werkstatt. Auf dem Prüfstück muss er mindestens 70 m selbst rollen.',
    n => [ride(choose(n, 'market', 'mall', 'courier'), 'Schlüssel übernehmen', 'car'),
      ride('garage', 'Wagen abstellen', 'car', { metres: 70 })], 'Du hörst das auch, oder? Das Klappern hinten rechts.', { fragile: true }),
  contract('cycle', work, 'Kurierrad', 'Nico', 41, 'Im Sattel durch zwei Kontrollpunkte. Für die Expresszeit gibt es einen Zuschlag.',
    n => [ride('courier', 'Kuriertasche packen', 'bike'), gate(choose(n, 'garage', 'market', 'delivery'), 'bike'),
      ride(choose(n, 'cafe', 'gym', 'tea-kiosk'), 'Tasche übergeben', 'bike')], 'So schnell ist sonst nur die Rohrpost.', { seconds: 43 }),
  contract('green', work, 'Frische Triebe', 'Eda', 29, 'Fülle die Kanne am Teich und dosiere das Wasser für die jungen Bäume.',
    n => [at('pond', 'Wasser schöpfen'), beat('park', 'Setzling giessen', 2 + n % 2)], 'Schau in ein paar Jahren wieder vorbei. Dann stehen wir hier im Schatten.'),
  contract('sweep', work, 'Nach dem Markt', 'Eda', 28, 'Sammle die Reste ein und trenne das Glas vom Papier.',
    n => [at(choose(n, 'flea-market', 'restaurant', 'cinema'), 'Leergut sammeln'),
      at(choose(n, 'arcade', 'station', 'restaurant'), 'Papier sammeln'), beat('flea-market', 'Glas aussortieren', 2)], 'Das Pfand gehört dir.'),
  contract('portrait', work, 'Schaufenster', 'Esra', 34, 'Zwei Bilder für den Quartierführer. Halte die Kamera ganz ruhig.',
    n => [focus(choose(n, 'pizzeria', 'cafe', 'market')), focus(choose(n, 'tea-kiosk', 'mall', 'gym'))],
    'Schönes Licht! Das zweite nehme ich fürs Titelblatt.'),
  contract('truck', work, 'Glasfracht', 'Mara', 76, 'Die neuen Scheiben sind schwer. Bring sie per LKW zur Baustelle. Eine ruhige Fahrt lohnt sich.',
    n => [ride(choose(n, 'shipyard', 'harbor', 'garage'), 'Gestell sichern', 'truck'),
      ride('construction', 'Scheiben abladen', 'truck', { metres: 120 })], 'Die erste Fensterfront ist fertig.', { fragile: true }),
  contract('guide', work, 'Panoramafahrt', 'Rita', 68, 'Nimm die Reisegruppe im Bus mit. Bleib an jeder Sehenswürdigkeit für ein Foto stehen.',
    n => [ride('station', 'Gruppe begrüssen', 'bus'),
      ride(choose(n, 'lookout', 'beach', 'photo-canal'), 'Fotopause', 'bus', { still: 2, follower: 'passenger' }),
      ride(choose(n, 'park', 'shipyard', 'cinema'), 'Tour abschliessen', 'bus', { follower: 'passenger' })], 'Das Bild vom Ausflug hängt morgen im Vereinsheim.'),
  contract('bakery', work, 'Morgenschicht', 'Sofia', 23, 'Zeit für die erste Ladung Fladenbrot. Dreh den Teig im richtigen Moment.',
    n => [beat('pizzeria', 'Brot wenden', 3 + n % 2), at(choose(n, 'cafe', 'market', 'delivery'), 'Korb abgeben')], 'Aussen knusprig, innen luftig. So muss das sein.'),
  contract('van', work, 'Kulissenwechsel', 'Mina', 58, 'Hol die Requisiten im Lieferwagen ab. Die Proben beginnen bald.',
    n => [ride(choose(n, 'garage', 'mall', 'harbor'), 'Kulissen einladen', 'van'), ride('cinema', 'Bühne beliefern', 'van', { metres: 90 })],
    'Endlich kann der Vorhang aufgehen.', { seconds: 64 }),
  contract('moto', work, 'Schnitt auf Rädern', 'Esra', 54, 'Mit dem Motorrad ins Labor und weiter zum Kunden. Die Uhr läuft ab der Abholung.',
    n => [ride('photo-board', 'Film übernehmen', 'motorcycle'), gate('mall', 'motorcycle'),
      ride(choose(n, 'airport', 'lookout', 'courier'), 'Abzüge abgeben', 'motorcycle')], 'Die Farben sind genau richtig.', { seconds: 54 }),
  contract('flower', work, 'Blumen für den ersten Tisch', 'Eda', 48, 'Schneide die Blumen erst kurz vor der Fahrt. Am Ziel warten leere Vasen.',
    n => [beat('park', 'Stiele kürzen', 2), at(choose(n, 'restaurant', 'cafe', 'cinema'), 'Strauss aufstellen')],
    'Wenn wir die Stiele schräg anschneiden, halten sie länger.', { seconds: 60 }),
  contract('tide', work, 'Die Strömung am Westkai', 'Mara', 72,
    'Am Muschelstrand wartet ein Motorboot. Fahr nach Westen aufs Meer, lies drei Messbojen im Vorbeifahren aus und bring die Daten zurück.',
    n => [berth('boat', 'Steg am Muschelstrand', 'Empfänger einschalten', 10),
      buoy('outer-buoy', 'Äussere Boje', -367, 430),
      buoy('current-buoy', 'Strömungsmesser', -363, choose(n, 180, 95, 140)),
      buoy('coast-buoy', 'Küstenboje', -303, choose(n, 276, 220, 315)),
      berth('boat', 'Steg am Muschelstrand', 'Anlegen und Daten senden', 10)],
    'Jetzt wissen wir, wann die Fischer sicher auslaufen können.', { seconds: 54 }),
  contract('medevac', work, 'Erste Hilfe aus der Luft', 'Rita', 98,
    'Zwei Teams brauchen Verbandsmaterial. Halte den Helikopter über jedem Ziel kurz ruhig und lande danach wieder beim H am Flughafen.',
    n => [berth('helicopter', 'Heliplatz Süd', 'Notfallkisten sichern', 13),
      drop(choose(n, 'sports', 'construction', 'photo-promenade'), 38), drop(choose(n, 'mall', 'lookout', 'market'), 32),
      berth('helicopter', 'Heliplatz Süd', 'Auf dem H landen und abmelden', 13)],
    'Beide Teams haben ihre Kisten. Danke für den ruhigen Flug!', { seconds: 87 }),
  contract('panorama', work, 'Postkartenflug', 'Esra', 125,
    'Starte auf der Piste nach Osten. Ab 54 km/h steigen, dann zur Stadt drehen. Die Kamera löst in jedem Tor selbst aus. Lande von Westen.',
    n => [berth('plane', 'Pistenanfang West', 'Kamera montieren', 22),
      flyover('departure', 'Piste Ost', 180, -390, 26, 'Ab 54 km/h steigen'),
      flyover('skyline', 'Stadtsilhouette', 339, -52, 42, 'Am Ostrand zur Stadt drehen'),
      flyover('ridge', 'Nordpanorama', 118, choose(n, 240, 320, 170), 48),
      flyover('promenade', 'Westpromenade', -142, choose(n, 170, 245, 103), 36),
      flyover('coast', 'Küstenbogen', -268, -170, 40),
      flyover('approach', 'Anflug West', -112, -390, 34, 'Zur Piste eindrehen'),
      site('runway', 'Piste Süd', 'plane', { x: 180, z: berths.plane.z }, 170, 'Auf Piste landen und stoppen', { runway: true })],
    'Vom Nordhang bis zur Küste auf einem Film. Der geht direkt in die Druckerei.', { fragile: true }),
  contract('perimeter', work, 'Zaunrunde Südost', 'Taro', 61,
    'Prüfe mit dem Motorrad die Zufahrten am Flughafen. Bleib auf den öffentlichen Strassen vor dem Militärzaun. Für eine schnelle Runde zahle ich extra.',
    n => [ride('airport', 'Funkgerät abholen', 'motorcycle', { dx: 28, dz: -22 }),
      checkpoint('terminal-turn', 'Terminal Ost', 300, -360),
      checkpoint('airfield-turn', 'Ostzufahrt', 300, -300),
      checkpoint('base-road', 'Vor dem Militärtor', 420, -300),
      checkpoint('east-turn', 'Umfahrung Ost', 420, choose(n, -240, -180, -120)),
      checkpoint('return-turn', 'Rückweg zum Terminal', 180, choose(n, -240, -180, -120)),
      ride('airport', 'Funkgerät abgeben', 'motorcycle', { dx: 28, dz: -22 })],
    'Alle Zufahrten sind frei. Der nächste Shuttle kann los.', { seconds: 61 }),
];

const lane = (place, dx, dz, label, options) => at(place, label, { dx, dz, radius: 2.4, ...options });
const circuit = (place, n, jump = false) => {
  const side = n % 2 ? -1 : 1;
  return [at(place, 'Lauf starten'), ...[[-6, -4], [6, -4], [6, 5], [-6, 5]].map(([x, z], index) =>
    lane(place, x * side, z, jump && index % 2 ? 'Im Sprung durchs Tor' : 'Tor durchlaufen',
      { auto: true, jump: jump && index % 2 === 1 }))];
};
const fish = ['Rotauge', 'Karpfen', 'Flussbarsch', 'Seezunge', 'Makrele', 'Meeräsche'];
const finds = ['Messingkompass', 'Grüne Flaschenpost', 'Möwenpin', 'Schiffsglocke', 'Kupfermünze', 'Ankerknopf'];
const tickets = ['Mond über Kai 9', 'Nebelpost', 'Drei Plätze am Fenster', 'Das blaue Boot'];
const leisure = [
  contract('fish', play, 'Petri Heil', 'Eda', 14, 'Wirf die Leine vom Ufer aus und zieh erst, wenn der Schwimmer im Zielfeld ist.',
    n => {
      const spot = n % 2 ? 'beach' : 'pond';
      return [at(spot, 'Angel auswerfen'), beat(spot, 'Schnur einholen', 2 + n % 3)];
    }, 'Ein Foto für dein Fangbuch, dann darf der Fisch wieder schwimmen.', { items: [fish[0], fish[3], fish[1], fish[4], fish[2], fish[5]] }),
  contract('track', play, 'Vier Ecken', 'Jo', 17, 'Sprinte durch vier Tore auf dem Sportplatz. Die Laufrichtung wechselt.',
    n => circuit('sports', n), 'Geschafft! Atme erst einmal durch.', { seconds: 13 }),
  contract('jump', play, 'Sprungfolge', 'Jo', 21, 'Nimm die Tore zwei und vier im Sprung. Ein verpasstes Tor kannst du erneut anlaufen.',
    n => circuit('sports', n + 1, true), 'Saubere Landung.', { seconds: 18 }),
  contract('skate', play, 'Brett am Kai', 'Remy', 38, 'Fahr auf dem Skateboard durch drei Strassentore am Kai.',
    n => [ride('flea-market', 'Boardlauf starten', 'skate'), ...choose(n, ['arcade', 'cinema', 'restaurant'], ['shipyard', 'flea-market', 'arcade']).map(id => gate(id, 'skate'))],
    'Du hast das Kopfsteinpflaster überlebt!', { seconds: 33 }),
  contract('ride', play, 'Radtour', 'Jo', 28, 'Pedale statt Stoppuhr. Sammle auf dem Fahrrad mindestens 160 Meter bis zum Picknick.',
    n => [ride('gym', 'Ausfahrt starten', 'bike'), ride(choose(n, 'park', 'beach', 'photo-promenade'), 'Picknick auspacken', 'bike', { metres: 160 })],
    'Ein schattiges Plätzchen und ein freier Nachmittag.'),
  contract('treasure', play, 'Flaschenpost', 'Taro', 36, 'Folge der alten Karte. Finde die zwei Hälften und lege den Fund frei.',
    n => [focus(choose(n, 'photo-promenade', 'construction', 'park'), 'Kartenhälfte suchen'),
      focus(choose(n, 'shipyard', 'lookout', 'station'), 'Zweite Hälfte suchen'), beat(choose(n, 'beach', 'pond', 'flea-market'), 'Sand abpinseln', 2)],
    'Ein weiteres Stück Hafenvergangenheit für deine Vitrine.', { items: finds }),
  contract('cafe', play, 'Milchschaum', 'Imani', 11, 'Zeichne eine Figur in den Schaum. Jeder Treffer ist ein Pinselstrich.',
    n => [beat('cafe', choose(n, 'Herz giessen', 'Blatt giessen', 'Welle giessen'), 2 + n % 3)], 'Das ist fast zu schade zum Trinken.'),
  contract('dinner', play, 'Kleiner Tisch am Meer', 'Sofia', 12, 'Lass dir Zeit und probiere das Tagesgericht auf der Terrasse.',
    n => [focus('restaurant', choose(n, 'Risotto probieren', 'Tarte kosten', 'Suppe probieren'), 3)], 'Der nächste Tisch ist schon reserviert.'),
  contract('film', play, 'Matinée', 'Mina', 10, 'Der Kurzfilm läuft an der Aussenwand. Bleib bis zum Abspann und sammle die Kinokarten.',
    n => [at('cinema', 'Karte lösen'), focus('cinema', '«' + choose(n, ...tickets) + '» ansehen', 5)],
    'Deine Karte ist gestempelt. Morgen läuft ein anderer Film.', { items: tickets }),
  contract('arcade', play, 'Flipperfieber', 'Remy', 19, 'Triff den Ball im Zielfeld. Die Abschläge werden schneller. Jeder Fehlversuch kostet den Präzisionsbonus.',
    n => [beat('arcade', 'Flipper drücken', 4 + n % 3, { rush: true })], 'Auf der Anzeige blinkt dein Name!'),
  contract('market-hunt', play, 'Unterm Wühltisch', 'Taro', 13, 'Durchsuche die Kisten. Zieh das Fundstück vorsichtig unter den Schallplatten hervor.',
    n => [focus('flea-market', 'Kiste durchsuchen'), beat('flea-market', 'Fund herausziehen', 1 + n % 2)],
    'Ein Original vom alten Jahrmarkt!', { items: ['Zinnfähre', 'Blechroboter', 'Rotes Kaleidoskop', 'Taschenuhr'] }),
  contract('birds', play, 'Vogelwarte', 'Esra', 26, 'Bleib ruhig stehen, bis sich der Vogel wieder aus dem Versteck traut.',
    n => [focus(choose(n, 'pond', 'beach', 'park', 'shipyard'), 'Vogel beobachten', 3), beat(choose(n, 'pond', 'beach', 'park', 'shipyard'), 'Auslöser drücken')],
    'Dein erstes Bild vom heutigen Ausflug ist im Album.', { items: ['Stockente', 'Silbermöwe', 'Amsel', 'Kormoran'] }),
  contract('walk', play, 'Gassi mit Miso', 'Eda', 22, 'Miso mag kurze Runden. Geh mit ihm zu Fuss und bleib an den Schnüffelstellen stehen.',
    n => [at('park', 'Leine nehmen'), at(choose(n, 'playground', 'pond'), 'Schnüffelpause', { follower: 'dog', metres: 12, still: 2 }),
      at('park', 'Leine zurückgeben', { follower: 'dog', metres: 12 })], 'Miso schläft heute bestimmt früh ein.'),
];

const neighbourhood = [
  contract('cat', city, 'Ein Ohr im Gebüsch', 'Eda', 25, 'Meine Katze Pippa versteckt sich am Teich. Sie kommt heraus, wenn du still wartest.',
    n => [at('park', 'Leckerli holen'), lane('pond', choose(n, -3, 3), 0, 'Pippa anlocken', { still: 3 }), at('park', 'Eda Bescheid geben')],
    'Da kommt sie ja schon angerannt!'),
  contract('ball', city, 'Ball gesucht', 'Jo', 18, 'Beim Familienfest ist ein Ball ins Aus gerollt. Die Kinder warten mit ihren Eltern am Spielplatz.',
    n => [lane('playground', choose(n, -6, 6), 5, 'Ball aufheben'), beat('playground', 'Zu den Eltern rollen', 2)], 'Gute Vorlage. Jetzt spielt die ganze Familie mit.'),
  contract('kite', city, 'Drachenpost', 'Rita', 21, 'Mein Sohn und ich bekommen den Drachen nicht in die Luft. Hältst du die Spule?',
    n => [at('beach', 'Spule nehmen'), beat('beach', 'Schnur freigeben', 2 + n % 2)], 'Siehst du ihn? Fast so hoch wie die Möwen!'),
  contract('glasses', city, 'Die Lesebrille', 'Imani', 24, 'An der Bank ist mir die Brille aus der Tasche gefallen. Die Fassung ist fast durchsichtig.',
    n => [focus('lost-camera', 'Zwischen den Brettern suchen', 2 + n % 2), at('tea-kiosk', 'Brille abgeben')], 'Jetzt erkenne ich endlich wieder die Preise.'),
  contract('lost-dog', city, 'Ein Hund auf Abwegen', 'Taro', 32, 'Miso ist mir entwischt! Geh ruhig auf ihn zu und bring ihn zum Markt zurück.',
    n => [focus(choose(n, 'cinema', 'arcade'), 'Miso rufen', 2), at('flea-market', 'Hund zurückbringen', { follower: 'dog', metres: 40 })],
    'Heute lasse ich die Leine nicht mehr los.'),
  contract('paper', city, 'Papierflotte', 'Eda', 19, 'Die Familien bauen kleine Boote für den Teich. Uns fehlt noch ein Segel.',
    n => [at('playground', 'Buntpapier mitnehmen'), beat('pond', 'Segel falten', 2 + n % 2)], 'Das grüne Boot hat sogar einen Namen. Es heisst Gurke.'),
  contract('umbrella', city, 'Ein Dach auf Zeit', 'Rita', 24, 'Am Bahnhof warten Leute im Freien. Der Imbiss hat noch einen grossen Schirm.',
    n => [at('restaurant', 'Schirm holen'), beat('station', 'Schirm aufspannen', 1 + n % 2)], 'Danke! Darunter passt sogar der Kinderwagen.'),
  contract('lock', city, 'Die streikende Kette', 'Nico', 17, 'Die Kette ist abgesprungen. Drehst du das Pedal, während ich sie auflege?',
    n => [beat('courier', 'Pedal drehen', 2 + n % 3)], 'Läuft wieder wie geschmiert.'),
  contract('notice', city, 'Ein Platz für Musik', 'Esra', 25, 'Das Nachbarschaftsorchester sucht Verstärkung. Kannst du die Aushänge verteilen?',
    n => [at('photo-board', 'Aushänge mitnehmen'), at(choose(n, 'home', 'gym'), 'Plakat aufhängen'), at(choose(n, 'cafe', 'market'), 'Zettel verteilen')],
    'Wer weiss, vielleicht finden wir endlich jemanden für die Tuba.'),
];

const screenings = [
  contract('tour', after, 'Wanderkino', 'Mina', 88, 'Die Premiere war erst der Anfang. Lade den Projektor in den Lieferwagen und richte die Leinwand vor Ort aus.',
    n => [ride('cinema', 'Projektor verladen', 'van'), ride(choose(n, 'playground', 'photo-board', 'shipyard'), 'Projektor abladen', 'van'),
      beat(choose(n, 'playground', 'photo-board', 'shipyard'), 'Bild ausrichten', 3)],
    'Heute sassen sie sogar auf den Fensterbänken.', { fragile: true }),
  contract('voices', after, 'Das Stadtarchiv', 'Esra', 62, 'Erweitere den Abspann um ein Stadtporträt. Halte an zwei Orten die Stimmung fest.',
    n => [focus(choose(n, 'lookout', 'pond', 'harbor', 'market'), 'Totale aufnehmen', 2),
      focus(choose(n, 'photo-hillside', 'sports', 'photo-promenade', 'cafe'), 'Detail aufnehmen', 2),
      beat('cinema', 'Szene schneiden', 2)], 'Der neue Kurzfilm läuft als Vorprogramm.', { items: ['Über den Dächern', 'Auswärtsspiel', 'Schichtwechsel', 'Der frühe Tisch'] }),
  contract('relay', after, 'Stafette der letzten Fähre', 'Taro', 104, 'Erst mit dem Rad, dann zu Fuss. Schaffst du die Strecke vor Vorstellungsbeginn?',
    n => [ride('cinema', 'Filmrolle nehmen', 'bike'), gate(choose(n, 'arcade', 'flea-market'), 'bike'),
      ride('shipyard', 'Rad abstellen', 'bike'), at('beach', 'Rolle abliefern', { metres: 38 })],
    'Die letzte Fähre fährt wieder. Wenigstens auf der Leinwand.', { seconds: 60 }),
];

const all = [...chapters, ...jobs, ...leisure, ...neighbourhood, ...screenings];
export { all as activityScripts };
const catalogue = new Map(all.map(c => [c.id, c]));
export const activityTitle = id => catalogue.get(id)?.title ?? 'Aktivität';
const album = all.flatMap(c => c.items ?? []);
const ranks = ['Neuling', 'Ortskundig', 'Stadtprofi', 'Hafenlegende', 'Ehrenmitglied'];
const vehicles = {
  van: 'Lieferwagen', truck: 'Abschleppwagen', car: 'Coupé', taxi: 'Taxi', bus: 'Linienbus',
  skate: 'Skateboard', bike: 'Fahrrad', motorcycle: 'Motorrad',
  boat: 'Motorboot', helicopter: 'Helikopter', plane: 'Sportflugzeug',
};
const bound = (n, max = 1e8) => Number.isFinite(n) ? Math.max(0, Math.min(max, n)) : 0;
const count = (n, max) => Math.floor(bound(n, max));
const level = a => Math.min(ranks.length - 1, Math.floor(Math.sqrt(a.xp / 100)));
const permitted = (a, c) => (c.group !== story || chapters[a.chapter] === c)
  && (c.group !== after || a.chapter === chapters.length);
function extraDistance(c,steps) {
  if(c.id!=='posttour') return 0;
  const metres=steps.reduce((sum,p,i)=>i ? sum+dist(p,steps[i-1]) : 0,0);
  return Math.max(0,Math.ceil((metres-170)/10));
}
const deadline=(c,steps)=>c.id==='line8' ? steps.at(-1).due : c.seconds && c.seconds+extraDistance(c,steps)*3;
const reward = (a,c,steps) => c.pay + level(a)*2 + Math.min(5,a.counts[c.id] || 0) + extraDistance(c,steps);
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

function route(c, edition, cut) {
  return c.steps(edition, cut).map(s => {
    const fixed = s.x != null;
    const p = fixed ? s : byId.get(s.place);
    let x = p.x + (s.dx ?? 0), z = p.z + (s.dz ?? 0);
    // Put a vehicle target on the adjacent road, not inside a storefront.
    if (s.vehicle && !fixed && !s.altitude) {
      const rx = Math.round(x / BLOCK) * BLOCK, rz = Math.round(z / BLOCK) * BLOCK;
      // A former cross street may now be a pedestrian path through a park.
      const near = Math.abs(x - rx) < Math.abs(z - rz);
      const axes = near ? [[rx,z],[x,rz]] : [[x,rz],[rx,z]];
      const road = axes.find(([u,v]) => isRoad(u,v) && !isMilitary(u,v) && !isRunway(u,v));
      if (road) [x,z] = road;
    }
    return { ...s, x, z, name: p.name, kind: p.kind, radius: s.radius ?? (s.vehicle ? 9 : 4) };
  });
}

function runFor(a, c, saved = {}) {
  const edition = a.counts[c.id] ?? 0;
  const cut = c.id === 'premiere' && saved.cut === true;
  const steps = route(c, edition, cut);
  const index = count(saved.index, steps.length - 1);
  return {
    id: c.id, steps, index, cut, elapsed: bound(saved.elapsed), phase: bound(saved.phase, 2),
    hits: count(saved.hits, (steps[index].hits ?? 1) - 1), misses: count(saved.misses),
    damaged: !!saved.damaged, distance: bound(saved.distance, steps[index].metres ?? 0),
    held: 0, last: null,
  };
}

export function createActivities(saved) {
  const a = {
    chapter: count(saved?.chapter, chapters.length), xp: count(saved?.xp),
    collection: album.filter(item => Array.isArray(saved?.collection) && saved.collection.includes(item)),
    journal: Array.isArray(saved?.journal) ? saved.journal.slice(-36)
      .filter(m => typeof m?.text === 'string' && typeof m.speaker === 'string')
      .map(m => ({ text: m.text.slice(0, 420), speaker: m.speaker.slice(0, 50) })) : [],
    counts: {}, best: {}, active: null,
    offer: catalogue.get(saved?.offer)?.group === city ? saved.offer : null,
    wait: Number.isFinite(saved?.wait) ? bound(saved.wait, 120) : 45 + Math.random() * 35,
  };
  for (const c of all) {
    if (count(saved?.counts?.[c.id])) a.counts[c.id] = count(saved.counts[c.id]);
    if (c.seconds && bound(saved?.best?.[c.id])) a.best[c.id] = bound(saved.best[c.id]);
  }
  const c = catalogue.get(saved?.active?.id);
  if (c && permitted(a, c)) a.active = runFor(a, c, saved.active);
  return a;
}

export function saveActivities(state) {
  const a = state.activities;
  const { steps, last, held, ...progress } = a.active ?? {};
  return {
    chapter: a.chapter, xp: a.xp, counts: { ...a.counts }, best: { ...a.best },
    journal: a.journal.map(m => ({ ...m })), collection: [...a.collection],
    active: a.active ? progress : null, offer: a.offer, wait: a.wait,
  };
}

export function activitySummary(state) {
  const a = state.activities;
  return {
    rank: ranks[level(a)], xp: a.xp, chapter: a.chapter, totalChapters: chapters.length,
    found: a.collection.length, totalItems: album.length, completed: Object.values(a.counts).reduce((x, y) => x + y, 0),
    distinct: Object.keys(a.counts).length, available: all.length,
  };
}

function speak(state, speaker, text) {
  const entry = { speaker, text };
  state.events.push({ ...entry, type: 'subtitle' });
  state.activities.journal.push(entry);
  if (state.activities.journal.length > 36) state.activities.journal.shift();
}

function validMode(state, s) {
  if (state.interior || state.onRoof || state.swimming) return false;
  if (s.altitude ? (state.altitude ?? 0) < s.altitude : state.altitude > 0) return false;
  return s.vehicle ? state.inCar && (state.rideType === s.vehicle ||
    s.vehicle==='car' && ['coupe','supercar'].includes(state.rideType)) : !state.inCar;
}

const atGoal = (state, s) => s.platform ? serviceStop(state,s) : s.runway ? isRunway(state.x, state.z) : dist(state, s) <= s.radius;

function ready(state, r, s) {
  return validMode(state, s) && atGoal(state, s)
    && (s.auto || !s.vehicle || Math.abs(state.speed) < 1)
    && (!s.jump || state.jumpY > 0)
    && (!s.metres || r.distance >= s.metres)
    && (!s.still || r.held >= s.still);
}

function gauge(a, r, s) {
  const meter = 1 - Math.abs(r.phase - 1);
  const target = [0.5, 0.77, 0.26, 0.62, 0.34][(r.hits + (a.counts[r.id] || 0)) % 5];
  // Broaden the window for repeated misses, keeping it playable at low frame rates.
  const tolerance = Math.min(0.35, (s.rush ? 0.15 : 0.2) + r.misses * 0.03);
  return { meter, target, tolerance, hit: Math.abs(meter - target) <= tolerance };
}

function describe(state, r, s, c, g) {
  const near = atGoal(state, s);
  if (s.platform) {
    if (state.stars) return 'Fahndung abwarten';
    if (!validMode(state,s)) return 'Linienbus holen · '+s.name;
    const wait=Math.max(0,s.still-r.held);
    const action=!near ? (dist(state,s)<10?'Parallel am Rand halten':'Linie 8') :
      Math.abs(state.speed)>=.25?'Bremsen':wait>0?'Türen offen · '+wait.toFixed(1)+' s':s.label;
    const left=Math.ceil(s.due-r.elapsed);
    return s.name+' · '+action+(s.due?' · '+(r.misses?'Ohne Zeitbonus':left>=0?left+' s':'+'+(-left)+' s verspätet'):'');
  }
  let instruction = s.label;
  if (s.altitude && state.inCar && state.rideType === s.vehicle) {
    if (near && s.still && state.altitude >= s.altitude && Math.abs(state.speed) < 0.25)
      instruction = 'Abwurf in ' + (s.still - r.held).toFixed(1) + ' s';
    instruction += ' · mind. ' + s.altitude + ' m hoch';
  } else if (!validMode(state, s)) {
    if (state.inCar && state.rideType === s.vehicle && state.altitude) {
      if (s.runway && near) instruction = 'Jetzt sinken · Nach Landung bremsen';
    } else instruction += ' · ' + (vehicles[s.vehicle] ?? 'Zu Fuss im Freien');
  } else if (s.metres && r.distance < s.metres) instruction += ' · Noch ' + Math.ceil(s.metres - r.distance) + ' m ' + (s.vehicle ? 'fahren' : 'gehen');
  else if (near && !s.auto && s.vehicle && Math.abs(state.speed) >= 1) instruction += ' · Anhalten';
  else if (near && s.still && r.held < s.still) instruction = 'Stillhalten · ' + (s.still - r.held).toFixed(1) + ' s';
  else if (g) instruction += ' · ' + r.hits + '/' + s.hits + (near ? g.hit ? ' · JETZT!' : ' · Warten …' : '');
  if (c.seconds && r.index > 0) {
    const remaining=deadline(c,r.steps)-r.elapsed;
    instruction += remaining<0 ? ' · Ohne Zeitbonus' : ' · ' + Math.ceil(remaining) + ' s';
  }
  if (c.fragile && r.index > 0) instruction += r.damaged ? ' · Ohne Trinkgeld' : ' · Ohne Stoss +$15';
  return instruction;
}

function pickupFor(state,id,s){
  if((id!=='line8'&&id!=='taxi')||!state.fleet||(state.inCar&&state.rideType===s.vehicle))return null;
  let nearest=state.parked?.rideType===s.vehicle&&state.parked.damage<100 ? state.parked : null;
  for(const v of state.fleet){
    if(v.rideType===s.vehicle&&v.damage<100&&(!nearest||dist(state,v)<dist(state,nearest)))nearest=v;
  }
  return nearest;
}
// Custody covers the escape tunnel too. Freeze any shift accepted before
// arrest or entering the A7, but keep jobs available for rent and free play.
export const activitiesOnHold = s => !!(s.jail || s.unit === 'cell' || s.film && (inOpening(s) || s.film.scene==='inver'));

export function activityObjective(state) {
  if (activitiesOnHold(state)) return null;
  const a = state.activities, r = a.active;
  if (!r) return null;
  const s = r.steps[r.index], c = catalogue.get(r.id);
  const g = s.hits ? gauge(a, r, s) : null;
  const detail = describe(state, r, s, c, g);
  const nearest=pickupFor(state,r.id,s);
  if(nearest){
    const task=vehicles[s.vehicle]+' holen · '+s.name;
    return {id:nearest.vehicleId,x:nearest.x,z:nearest.z,name:vehicles[s.vehicle],kind:'car',radius:3,
      cityStep:'activity:'+r.id+':pickup',pickup:s.vehicle,
      title:c.title,task,label:task,detail:task,progress:(r.index+1)+'/'+r.steps.length};
  }
  return {
    id: s.place, x: s.x, z: s.z, name: s.name, kind: s.kind, radius: s.radius,
    cityStep:'activity:'+r.id+':'+r.index+':'+Number(r.cut),
    altitude: s.altitude ?? 0, vehicle: s.vehicle, auto: !!s.auto,
    ...(r.id === 'posttour' && { district: s.district, post: postProgress(state) }),
    title: c.title, detail, task: detail, label: detail, progress: (r.index + 1) + '/' + r.steps.length,
    follower: s.follower, ...g,
  };
}

export function activityInteraction(state) {
  if (activitiesOnHold(state)) return null;
  const r = state.activities.active;
  if (!r) return null;
  const s = r.steps[r.index];
  if (s.auto || !ready(state, r, s)) return null;
  const objective = activityObjective(state);
  const action = 'activity:step:' + r.id + ':' + r.index + ':' + r.hits;
  return {
    action, id: action, label: s.platform ? (r.index===2?'Schicht abschliessen':'Abfahren') :
      s.hits ? (objective.hit ? 'JETZT! ' : 'Warten · ') + s.label : s.label,
    detail: objective.detail, ...s.vehicle && { alternate: { id: 'exit-car', label: 'Aussteigen' } },
  };
}

function complete(state, c, r) {
  const a = state.activities, oldLevel = level(a);
  const previous = a.counts[c.id] ?? 0;
  const precise = !r.misses && r.steps.some(s => s.hits);
  const paid = reward(a,c,r.steps) + (c.fragile && !r.damaged ? 15 : 0)
    + (c.seconds && r.elapsed <= deadline(c,r.steps) && (c.id!=='line8' || !r.misses) ? 20 : 0) + (precise ? 5 : 0);
  const xp = (previous ? 8 : 20) + (c.group === story ? 15 : 0);
  a.counts[c.id] = previous + 1;
  a.xp += xp;
  state.money += paid;
  const result = ['+$' + paid, '+' + xp + ' XP'];
  if (c.group === story) a.chapter++;
  if (c.seconds && r.elapsed > 0 && (!a.best[c.id] || a.best[c.id] > r.elapsed)) {
    a.best[c.id] = r.elapsed;
    result.push('Bestzeit ' + r.elapsed.toFixed(1) + ' s');
  }
  if (c.items) {
    const item = choose(previous, ...c.items);
    if (!a.collection.includes(item)) {
      a.collection.push(item);
      result.push(item);
    }
  }
  if (level(a) > oldLevel) result.push(ranks[level(a)]);
  if (c.id === 'premiere') result.push('Nachspiel freigeschaltet');
  if (c.id === 'posttour') {
    const { delivered, total, round } = postPosition(previous + 1);
    result.push(delivered ? delivered + '/' + total + ' Adressen' : 'Runde ' + (round - 1) + ' komplett!');
  }
  a.active = null;
  const ending = typeof c.end === 'function' ? c.end(r.cut) : c.end;
  speak(state, c.who, ending + ' · ' + result.join(' · '));
}

function advance(state) {
  const r = state.activities.active, s = r.steps[r.index];
  if (s.platform && s.due && r.elapsed>s.due) r.misses++;
  if (s.line) speak(state, s.speaker, s.line);
  if (++r.index === r.steps.length) return complete(state, catalogue.get(r.id), r);
  r.phase = r.hits = r.held = r.distance = 0;
  r.last = null;
}

export function doActivity(state, action) {
  if (typeof action !== 'string' || !action.startsWith('activity:')) return false;
  if (activitiesOnHold(state) || state.arrest || state.detained || state.defeat) return false;
  const a = state.activities, r = a.active;
  if (!r) {
    if (state.profession?.active) return false;
    const c = catalogue.get(action.slice('activity:'.length));
    if (!c || !permitted(a, c)) return false;
    a.active = runFor(a, c);
    if (a.offer === c.id) {
      a.offer = null;
      a.wait = 50 + Math.random() * 50;
    }
    speak(state, c.who, c.intro);
    return true;
  }
  if (action === 'activity:cancel') {
    a.active = null;
    speak(state, 'Handy', 'Abgebrochen · ' + catalogue.get(r.id).title + '. Du kannst später neu starten.');
    return true;
  }
  if (action === 'activity:cut' && r.id === 'premiere' && r.index === 1) {
    r.cut = !r.cut;
    r.steps = route(catalogue.get(r.id), 0, r.cut);
    speak(state, 'Mina', r.cut ? 'Dann endet der Film mit Esras Bild.' : 'Wir nehmen Taros Filmrolle.');
    return true;
  }
  if (activityInteraction(state)?.action !== action) return false;
  const s = r.steps[r.index];
  if (s.hits) {
    if (!gauge(a, r, s).hit) {
      r.misses++;
      state.events.push({ type: 'notification', text: 'Knapp daneben. Warte auf «JETZT!».' });
      return true;
    }
    r.phase = 0;
    if (++r.hits < s.hits) return true;
  }
  advance(state);
  return true;
}

function offerHelp(state, dt) {
  const a = state.activities;
  if (state.interior || state.onRoof || state.swimming || state.trialIndex != null
    || state.pizzaTarget || state.courierTarget || state.cameraJob === 1 || state.cameraJob === 2 || state.photoJob === 1) return;
  a.wait -= dt;
  if (a.wait > 0) return;
  if (a.offer) {
    a.offer = null;
    a.wait = 50 + 50 * Math.random();
    return;
  }
  // Favour nearby residents, without tying an encounter to a single street.
  const nearby = neighbourhood.map(c => ({
    c, score: dist(state, byId.get(c.steps(a.counts[c.id] ?? 0)[0].place))
      + Math.random() * 175 + 20 * (a.counts[c.id] ?? 0)
      - (state.weather === 'rain' && c.id === 'umbrella' ? 200 : 0),
  })).sort((x, y) => x.score - y.score);
  const c = nearby[0].c;
  a.offer = c.id;
  a.wait = 110;
  speak(state, c.who, c.intro + ' · Im Handy unter «Stadtleben».');
}

export function updateActivities(state, dt) {
  if (activitiesOnHold(state) || !Number.isFinite(dt) || dt <= 0) return;
  const r = state.activities.active;
  if (!r) return offerHelp(state, dt);
  const s = r.steps[r.index];
  if (r.index > 0) {
    r.elapsed += dt;
    if (Number.isFinite(state.lastImpactAt) && state.time - state.lastImpactAt < dt) r.damaged = true;
  }
  if (!validMode(state, s)) {
    r.held = 0;
    r.last = null;
    return;
  }
  if (s.metres) {
    if (r.last) {
      const delta = dist(state, r.last);
      if (delta < (s.vehicle ? 60 : 12) * dt + 0.2) r.distance = Math.min(s.metres, r.distance + delta);
    }
    r.last = { x: state.x, z: state.z };
  }
  const near = atGoal(state, s);
  if (s.still) r.held = near && Math.abs(state.speed) < 0.25 ? Math.min(s.still, r.held + dt) : 0;
  if (s.hits && near) r.phase = (r.phase + dt * (0.77 + (s.rush ? 0.18 * r.hits : 0))) % 2;
  if (s.auto && ready(state, r, s)) advance(state);
}

function row(state,c) {
  const a=state.activities;
  const n = a.counts[c.id] || 0;
  const steps = route(c,n,false);
  const first = steps[0];
  const pick=pickupFor(state,c.id,first);
  const bits = [c.who, first.name ?? byId.get(first.place).name, vehicles[first.vehicle] ?? 'Zu Fuss', '$' + reward(a,c,steps)];
  if(extraDistance(c,steps)) bits.push('Mit Wegzulage');
  if (c.seconds) bits.push('+$20 bis ' + deadline(c,steps) + ' s');
  if (c.fragile) bits.push('+$15 ohne Stoss');
  if (steps.some(s => s.hits)) bits.push('+$5 fehlerfrei');
  if (a.best[c.id]) bits.push('Bestzeit ' + a.best[c.id].toFixed(1) + ' s');
  if (n) bits.push(n + '× erledigt');
  if (c.items) bits.push(Math.min(n, c.items.length) + '/' + c.items.length + ' gesammelt');
  return {
    id: c.id, title: (c.group === story ? (a.chapter + 1) + '/' + chapters.length + ' · ' : '') + c.title,
    preview:{id:c.id,steps,index:0,who:c.who,story:c.intro,pay:reward(a,c,steps),pickup:!!pick},
    firstStop:pick?{x:pick.x,z:pick.z,name:vehicles[first.vehicle],id:pick.vehicleId,mode:vehicles[first.vehicle]+' holen'}:
      {x:first.x,z:first.z,name:first.name,id:first.place,mode:vehicles[first.vehicle]??'Zu Fuss'},
    group: c.group, detail: bits.join(' · '), description: c.id === 'posttour'
      ? first.district + ' · ' + steps.length + ' Adressen. ' + c.intro : c.intro,
    action: a.active ? null : 'activity:' + c.id, label: a.active ? 'Belegt' : 'Starten', disabled: !!a.active,
  };
}

export function activityList(state) {
  if (activitiesOnHold(state)) return [];
  const a = state.activities, r = a.active;
  const rows = [];
  if (r) {
    const o = activityObjective(state);
    rows.push({ id: 'cancel', title: o.title + ' · ' + o.progress, detail: o.name + ' · ' + o.detail,
      preview:r, current:o,
      action: 'activity:cancel', label: 'Abbrechen', disabled: false, group: 'Aktiv' });
    if (r.id === 'premiere' && r.index === 1) {
      rows.push({ id: 'cut', title: 'Schlussbild wechseln', detail: r.cut ? 'Statt Foto die Rolle aus der Werft holen.' : 'Statt Filmrolle das Foto von Esra holen.',
        action: 'activity:cut', label: r.cut ? 'Film wählen' : 'Foto wählen', disabled: false, group: 'Aktiv' });
    }
  }
  if (a.offer) {
    const offer = row(state, catalogue.get(a.offer));
    rows.push({ ...offer, title: 'Hilferuf · ' + offer.title, detail: offer.description + ' · ' + offer.detail });
  }
  for (const c of all) {
    if (c.id !== r?.id && c.id !== a.offer && permitted(a, c)) rows.push(row(state, c));
  }
  return rows;
}
