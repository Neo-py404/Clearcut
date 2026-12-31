import { BLOCK, districtFor, districtNames } from './map.mjs';
import { isAcross } from './licht-routes.mjs';
import {savedMusic} from './soundtrack.mjs';
import {mountListeningRoom} from './listening-room.mjs';

// Original four-bar themes in eighth notes. Each tune has an answering
// phrase, three arrangements and its own kick, bass and percussion pattern.
export const stations = [
  { id: 'kai', frequency: 88.4, name: 'Kaimauer', host: 'Lio', genre: 'Hafensoul', bpm: 84, swing: .16,
    titles: ['Rost und Honig', 'Zwei Tassen am Kai', 'Die letzte Fähre'],
    key: 53, wave: 'triangle', root: [0, -3, -5, -7], bass: [0, 3, 6], kick: [0, 5], hat: [1, 3, 7],
    hook: [4, null, 7, 9, null, 7, 4, 2, 0, null, 4, 7, null, 9, 7, null,
      9, null, 12, 14, 12, 9, null, 7, 4, null, 2, null, 0, null, null, 2] },
  { id: 'nacht', frequency: 94.7, name: 'Nachtbus', host: 'Enna', genre: 'Synthwave', bpm: 116, swing: 0,
    titles: ['Neon im Regen', 'Fensterplatz', 'Kurz vor fünf'],
    key: 50, wave: 'sawtooth', root: [0, -4, 3, -2], bass: [0, 2, 3, 4, 6, 7], kick: [0, 2, 4, 6], hat: [1, 3, 5, 7],
    hook: [0, 7, 12, null, 10, null, 7, 5, 3, 7, null, 12, 10, 7, null, null,
      12, 15, 12, 10, null, 7, 5, 3, 2, null, 5, null, 7, 5, 2, null] },
  { id: 'pixel', frequency: 101.3, name: 'Bitkiosk', host: 'Nuri', genre: 'Chiptunes', bpm: 138, swing: .035,
    titles: ['Kaugummi-Automat', 'Knopf Nummer vier', 'Bonusleben'],
    key: 55, wave: 'square', root: [0, 5, 2, -5], bass: [0, 2, 4, 6], kick: [0, 3, 6], hat: [1, 5],
    hook: [0, 4, 7, 12, 11, 7, 4, null, 9, 5, 9, 12, 14, null, 12, 9,
      2, 5, 9, null, 7, 5, 2, 4, 7, 11, 14, 11, 7, 4, 2, null] },
  { id: 'licht', frequency: 106.1, name: 'Leuchtfeuer', host: 'Pia', genre: 'Nachtklavier', bpm: 68, swing: .09,
    titles: ['Salz auf den Tasten', 'Zimmer mit Mond', 'Bis der Nebel geht'],
    key: 48, wave: 'sine', root: [0, -5, -2, -7], bass: [0, 5], kick: [], hat: [],
    hook: [12, null, null, 16, 19, null, null, 14, 12, null, 9, null, null, 7, 9, null,
      14, null, 17, null, 16, null, 12, null, 11, null, null, 9, 7, null, null, null] },
];

// The answers are facts in this fictional serial. They are always available
// in the transcript, so the quiz can be played with the device muted.
export const episodes = [
  ['Fundstück', 'Mabel findet im Brotkorb einen blauen Fahrschein. Darauf steht «Linie 0 · nur bei Ebbe».',
    'Wo lag der Fahrschein?', ['Im Spind', 'Im Brotkorb', 'Im Briefkasten'], 1],
  ['Verkehrsmeldung', 'Rita kennt keine Linie null. Der Schaffner auf dem Foto ist aber eindeutig ihr Grossvater.',
    'Wen erkennt Rita auf dem Foto?', ['Ihren Grossvater', 'Ihren Chef', 'Den Bürgermeister'], 0],
  ['Fahrplan', 'Toni dreht das Foto um. Unter einem Kaffeefleck steht die Abfahrtszeit. Drei Minuten nach Mitternacht.',
    'Wann fährt die Linie null?', ['12.03 Uhr', '03.00 Uhr', '00.03 Uhr'], 2],
  ['Die falsche Tür', 'Am Bahnhof warten alle. Nur Nico steht am Hafen. Aus dem alten Briefkasten kommt ein leises Tuten.',
    'Wer wartet am Hafen?', ['Rita', 'Nico', 'Toni'], 1],
  ['Fahrzeugwechsel', 'Aus dem Nebel tuckert ein gelbes Postboot. Am Steuer sitzt eine Frau in einem Mantel voller Briefmarken.',
    'Was kommt aus dem Nebel?', ['Ein gelbes Postboot', 'Ein roter Bus', 'Eine blaue Fähre'], 0],
  ['Bordpost', 'Rosa öffnet den letzten Postsack. Darin liegen Briefe an die Stadt, die nie jemand beantwortet hat.',
    'Für wen waren die Briefe bestimmt?', ['Für Mabel', 'Für den Schaffner', 'Für die Stadt'], 2],
  ['Eilantrag', 'Der älteste Brief fordert eine Bank am Kai. Bearbeitungszeit laut Stempel genau siebenundvierzig Jahre.',
    'Was wünschte sich die Person?', ['Einen Leuchtturm', 'Eine Sitzbank', 'Einen Parkplatz'], 1],
  ['Endstation', 'Am Morgen sitzt Rita auf der neuen Bank. Unter dem Sitz klebt der erste Antwortbrief. «Danke, Opa.»',
    'Was klebt unter der Bank?', ['Ein Kaugummi', 'Ein Fahrplan', 'Ein Antwortbrief'], 2],
];

const stationFor = id => stations.find(item => item.id === id);
const limit = (n, hi, fallback = 0) => Number.isFinite(n) ? Math.min(hi, Math.max(0, n)) : fallback;
const integer = (n, hi = 1e8) => Math.floor(limit(n, hi));
const dayOf = s => integer(s.day) || 1;
const clock = s => {
  const minute = Math.floor((s.hour ?? 0) * 60 + 1e-6) % 1440;
  return String(Math.floor(minute / 60)).padStart(2, '0') + ':' + String(minute % 60).padStart(2, '0');
};

export function loadRadio(saved) {
  const station = stationFor(saved?.station)?.id ?? null;
  const heard = integer(saved?.heard, episodes.length), solved = integer(saved?.solved, heard);
  const clips = [];
  for (const clip of Array.isArray(saved?.clips) ? saved.clips.slice(-12) : []) {
    if (!stationFor(clip?.station) || typeof clip.text !== 'string' || typeof clip.at !== 'string' ||
        !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(clip.at)) continue;
    clips.push({ station: clip.station, day: integer(clip.day), at: clip.at, text: clip.text.slice(0, 158) });
  }
  return { station, dial: station || stationFor(saved?.dial)?.id || stations[0].id,
    ...(typeof saved?.headset==='boolean'?{headset:saved.headset}:{}),
    music:savedMusic(saved?.music),
    volume: [1, 2, 3].includes(saved?.volume) ? saved.volume : 2,
    seconds: stations.map((_, i) => limit(saved?.seconds?.[i], 1e8)),
    heard, solved, clips, cycle: integer(saved?.cycle), paid: integer(saved?.paid),
    next: limit(saved?.next, 36, 3), quiet: limit(saved?.quiet, 11), retry: limit(saved?.retry, 12),
    storyIn: limit(saved?.storyIn, 55, 13), replayDay: integer(saved?.replayDay) };
}
export const saveRadio = state => loadRadio(state.radio);

// This is a temporary listening layer. Taking the headphones off restores
// the wardrobe accessory instead of permanently selling or replacing it.
export function wearingHeadset(s) {
  const choice=s.radio?.headset;
  if(typeof choice==='boolean')return choice;
  return s.outfit?.accessory===1||s.rating==='brutal'&&!s.pizzaTarget&&
    !s.outfit?.accessory&&s.life?.outfitName!=='custom';
}
export function setHeadset(s,on){
  if(!s.radio||s.jail||s.unit==='cell')return false;
  s.radio.headset=!!on;
  if(on&&!s.radio.station)tuneRadio(s,s.radio.dial);
  if(!on&&!s.inCar)tuneRadio(s,null);
  s.saveDue=true;
  return true;
}
export function toggleCarRadio(s){
  if(!s.inCar||!s.radio)return;
  const r=s.radio;
  if(!tuneRadio(s,r.station?null:r.dial))return;
  s.saveDue=true;
  return stationFor(r.station)??null;
}

export function tuneRadio(s, id) {
  const r = s.radio;
  if (!r || (id !== null && !stationFor(id))) return false;
  if (id) {
    r.dial = id;
    if(!s.inCar&&s.outfit)r.headset=true;
    if (r.station !== id) r.next = Math.min(4, r.next);
  }
  r.station = id;
  return true;
}

function track(r, station) {
  const seconds = r.seconds[stations.indexOf(station)];
  return Math.floor(seconds * station.bpm / (60 * 64)) % station.titles.length;
}

function localNews(s) {
  if(isAcross(s)){
    if(s.voyage?.foundCase && s.voyage.rescues)return 'Nachricht von Noa. Schon '+s.voyage.rescues+' Rettungseinsätze im Logbuch von Komet. Im Kompasspark brennt noch Licht.';
    if(s.voyage?.foundCase && s.voyage.slalom?.medals?.alps)return 'Die Flugschule meldet eine Medaille am Gletscher. Wer da oben fliegt, grüsst bitte die Bergstation.';
    return ['In der Bäckerei am Ufer wird für die Nachtschicht gebacken. Ari sucht noch jemanden für den Weg zum Spital.',
      'Vor dem Atelier 44 wächst ein Kreidebild. Die Kinder zeichnen jeden Tag einen Stern dazu.',
      'Am Osttor legt die Fähre nach Westkai ab. Wer zum Bergviertel will, nimmt die Hochbahn.'][(dayOf(s)+Math.floor(s.radio.cycle/4))%3];
  }
  const pet = s.districtLife?.pet;
  if (pet) return pet.home ? pet.name + ' macht gerade Pause. Das Sofa hat den Antrag einstimmig angenommen.' :
    pet.name + ' war schon ' + Math.floor(pet.walked) + ' Meter mit dir unterwegs. Gute Nasen brauchen frische Luft.';
  const contact = s.districtLife?.friends?.find(f => f.trust >= 3 && !f.hurt);
  if (contact) return 'Ein Gruss aus der Nachbarschaft von ' + contact.name + '. Kleine Gefallen machen grosse Umwege kürzer.';
  return s.hour >= 21 || s.hour < 6 ? 'Die Stadt schläft. Im Hafen zählt ein Nachtportier die Lichter der Schiffe.' :
    'Zuhause gesucht. Ein kleiner Hund wartet im Kanalgarten, eine Katze hinter Sofias Pizzeria.';
}

function trafficNews(s) {
  if (s.roadblock?.phase === 'hold') return 'Verkehrsfunk · Eine Strassensperre ist eingerichtet. Bitte lasst die Kreuzung frei.';
  if (s.responseVehicles?.some(v => v.rideType === 'ambulance' && v.phase === 'inbound'))
    return 'Ein Rettungswagen fährt zum Krankenhaus Westkai. Bitte macht Platz.';
  if (s.police?.active && s.stars) return 'Die Wache meldet einen Einsatz. Heute fahren die Streifen ihre Runde mit Blaulicht.';
  if(s.crossing?.mode==='strait')return 'Auf der Schnellfähre nach '+(s.crossing.to.x< -440?'Lichtbrück':'Westkai')+' fahren heute alle zum Nulltarif.';
  if(isAcross(s)){
    if(s.z>420)return 'Am Himmelsgrat ist der Höhenweg offen. Wer müde Beine hat, fährt mit der Gondel zurück.';
    if(s.inCar&&s.rideType==='boat')return 'Auf den Kanälen ist genug Platz zum Anlegen. Achtet unter den Brücken auf die Pfeiler.';
    return 'Verkehr aus Lichtbrück. Die Hochbahn L bedient alle neun Halte. Linienplan und Abfahrten findet ihr im Handy.';
  }
  if (s.onTrain) return 'Schöne Grüsse an alle im Zug. Wer aussteigen will, kann den nächsten Halt vormerken.';
  if (s.inCar && s.parked?.damage >= 55) return 'Ein Gruss aus Veras Werkstatt. Falls etwas klappert, bitte vor dem nächsten Tunnel anhalten.';
  const district = districtNames[districtFor(Math.floor(s.x / BLOCK), Math.floor(s.z / BLOCK))];
  return 'Heute unterwegs · ' + district + '. Wer die Aussicht geniessen will, nimmt sich an der nächsten Haltestelle eine Pause.';
}

// These short links are spoken between tracks. The hosts each have a beat
// in the city, so a record or friendship changes what their listeners hear.
function stationLink(s, station) {
  const issue = (dayOf(s) + Math.floor(s.radio.cycle / 4)) % 3;
  if (station.id === 'kai') {
    const wins = Object.values(s.coast?.records || {}).reduce((n, record) => n + integer(record.wins), 0);
    if (wins && issue !== 2) return 'Die Küstenwache bedankt sich für ' + wins +
      (wins === 1 ? ' Einsatz' : ' Einsätze') + '. Der nächste Kaffee geht aufs Haus.';
    return ['Der Hafenmeister sucht seine Mütze. Eine Möwe trägt heute auffällig viel Gold.',
      'Flaschenpost vom Südkai. «Bitte leer zurück. Wir sammeln Pfand.»',
      'Die Werft hat ihr leisestes Boot getauft. Keiner hat den Namen verstanden.'][issue];
  }
  if (station.id === 'nacht') {
    if (s.onTrain) return 'Fensterplatz für alle im Zug. Heute fährt der Mond ein Stück mit.';
    if (s.deliveries && issue !== 2) return 'Sofia meldet ' + integer(s.deliveries) +
      (s.deliveries === 1 ? ' gelieferte Pizza.' : ' gelieferte Pizzen.') + ' Eine davon war noch warm, als sie bei mir ankam.';
    return ['An der Endstation wartet ein Mann im Pyjama. Er sagt, er sei Frühaufsteher.',
      'Fundsache im Nachtbus. Ein Regenschirm für zwei. Darunter lag eine Telefonnummer.',
      'Grüsse an den letzten Fahrgast. Der Fahrer singt immer, wenn er sich allein glaubt.'][issue];
  }
  if (station.id === 'pixel') {
    const wins = Object.values(s.arcade?.wins || {}).reduce((n, score) => n + integer(score), 0);
    if (wins && issue !== 2) return 'Am Automaten stehen ' + wins + (wins === 1 ? ' Sieg.' : ' Siege.') +
      ' Ich übe noch. Mein Daumen hat schon Muskelkater.';
    return ['Der Greifarm hat heute etwas festgehalten. Leider mein Wechselgeld.',
      'Die Flipperkugel ist verschwunden. Heute spielen wir zu zweit Tischfussball.',
      'Meine Initialen stehen endlich ganz oben. Jemand hat die Bestenliste umgedreht.'][issue];
  }
  const friends = s.districtLife?.friends?.filter(f => f.trust >= 3 && !f.hurt) || [];
  if (friends.length && issue !== 2) return 'Musikwunsch von ' + friends[(dayOf(s) + issue) % friends.length].name +
    '. «Für die Person, die Zeit für mich hatte.»';
  return ['Tagebucheintrag aus dem Leuchtturm. Gestern hat ein Schiff mit Licht geantwortet.',
    'Mabel hat uns ein Gedicht geschickt. «Zwei Tassen Tee. Der Stuhl bleibt warm.»',
    'Ein Gruss an alle, die noch am Fenster stehen. Ich lasse das Licht an.'][issue];
}

export function radioReport(s, station = stationFor(s.radio?.station) || stations[0]) {
  const hour = s.hour ?? 12;
  const weather = s.weather === 'rain' ? 'Es regnet. Spiegelglanz auf der Strasse, nasse Socken am Kai.' :
    s.weather === 'cloud' ? 'Wolken über der Stadt. Das Licht ist heute weich genug für ein Foto.' :
    hour < 6 || hour >= 20 ? 'Klare Nacht. Vom Nordhang aus sieht man die Lichter der Stadt.' :
      'Sonne über der Insel. Die Möwen haben alle Plätze am Wasser reserviert.';
  const clockLine = clock(s) + ' Uhr · ' + weather;
  const cycle = (s.radio.cycle + stations.indexOf(station)) % 4;
  if (cycle === 0) return clockLine;
  if (cycle === 1) return trafficNews(s);
  if (cycle === 2) return localNews(s);
  return station.name + ' spielt «' + station.titles[track(s.radio, station)] + '». ' + stationLink(s, station);
}

// Each host gets their own take on what actually happened. Keep the dock
// report grave and let the others make fun of the city's bureaucracy.
export const wireStories={
  receipt:[
    'Die Stadtbank nimmt Beschwerden jetzt per Flaschenpost. Bitte vorher das Porto überweisen.',
    'Wer den letzten Bus verpasst hat, kann bei der Stadtbank Einspruch einlegen. Ein Taxi wäre billiger.',
    'Die Stadtbank hat einen neuen Endgegner. Er sitzt hinter Glas und hat einen Stempel.',
    'Juri hat einen neuen Stempel. «Gebührenfrei». Er liegt seit Dienstag noch in der Verpackung.'
  ],
  silence:[
    'Kanalhof, Tor zehn. Haltet die Zufahrt frei. Der Rettungswagen muss durch.',
    'Die Linie acht lässt den Kanalhof aus. Wer dort jemanden erwartet, ruft bitte die Leitstelle an.',
    'Wir unterbrechen die Wunschliste. Am Kanalhof läuft ein Rettungseinsatz. Bitte fahrt aussen herum.',
    'Am Kanalhof hat jemand immer wieder nach der Dreizehn gerufen. Das nächste Stück ist für die Nachtschicht.'
  ],
  pulse:[
    'Die Spätschicht im Spital hat gerade Entwarnung gegeben. Die Kaffeemaschine bleibt auf Intensiv.',
    'Ein Fahrgast wollte mit Blaulicht ins Spital. Jetzt hat er die Rechnung gesehen. Puls wieder oben.',
    'Neue Bestzeit in der Notaufnahme. Der Patient war schon wieder wach, bevor der Drucker bereit war.',
    'Ein Gruss aus der Notaufnahme. Das schönste Instrument heute Nacht spielt immer denselben Ton. Piep.'
  ],
  vacant:[
    'Die Streife hat ihr Einsatzgewicht geprüft. Zwei Handschellen zu viel. Ein Fahrgast zu wenig.',
    'Durchsage an die Nachtstreife. Bitte beim Aussteigen auch die mitgebrachten Personen mitnehmen.',
    'Die Polizei hat ihr Inventar geöffnet. Handschellen da, Schlüssel da. Bei «Gefangene» steht eine Null.',
    'In einem Streifenwagen klappert es noch. Die Handschellen fahren heute allein nach Hause.'
  ],
  bounced:[
    'Der Hafen bestellt Aktenvernichter aus Trakt B. Laut Hersteller gehen da ganze Beschwerden durch.',
    'Die Post für die Gefängnisleitung kommt pünktlich. In sehr vielen schmalen Umschlägen.',
    'Trakt B hat den Rekord geknackt. 300 Beschwerden, in acht Sekunden erledigt. Der Motor qualmt noch.',
    'In Trakt B schneit es, sagt Rosie. Auf einer Flocke stand «Sehr geehrte Damen».'
  ],
  sleeve:[
    'Der Wachhund bekommt eine eigene Spindnummer. Inzwischen hat er drei Hosen und eine halbe Uniform.',
    'Eine Hose ist im Fundbüro abgegeben worden. Bitte selbst mit dem Hund verhandeln. Wir haben es versucht.',
    'Der Wachdienst meldet seinen ersten Textildiebstahl. Der Täter sitzt schon. Auf Kommando sogar.',
    'Heute in der Vermisstenrubrik ein Hosenbein. Sein Zwilling wartet in der Schneiderei.'
  ]
};
function localFollowUp(s,station) {
  const request=s.wire;
  if(!request)return null;
  const age=s.time-request.at;
  if(!(age>=0&&age<=300)||s.rating!=='brutal'||s.film?.scene==='shift'||
    !s.film?.reels?.includes(request.id)||!Object.hasOwn(wireStories,request.id)){
    delete s.wire;
    return null;
  }
  if(age<7)return null;
  delete s.wire;
  return wireStories[request.id][stations.indexOf(station)];
}

// The game supplies its existing dialogue availability. Waiting never burns
// an episode, adds to the voice queue or clobbers a character's subtitle.
export function advanceRadio(s, dt, available) {
  const r = s.radio, station = stationFor(r?.station);
  if (!station || !(dt > 0) || !Number.isFinite(dt)) return null;
  dt = Math.min(0.15, dt);
  r.seconds[stations.indexOf(station)] += dt;
  r.next = Math.max(0, r.next - dt);
  r.quiet = Math.max(0, r.quiet - dt);
  r.retry = Math.max(0, r.retry - dt);
  r.storyIn = Math.max(0, r.storyIn - dt);
  if (!available || r.quiet > 0 || s.arrest || s.defeat || s.aiming || s.stars ||
      s.talkTarget || s.police?.interview || s.lastShot!=null&&s.time-s.lastShot<4) return null;
  const story = r.heard < episodes.length && r.storyIn <= 0;
  if (!story && r.next > 0) return null;
  const speaker = story ? 'Linie 0 · Teil ' + (r.heard + 1) : station.name + ' · ' + station.host;
  let text;
  if (story) {
    text = episodes[r.heard++][1];
    r.storyIn = 48;
  } else {
    text = localFollowUp(s, station) || radioReport(s, station);
    r.cycle++;
    r.next = 29;
  }
  r.quiet = 11;
  r.clips.push({ station: station.id, day: dayOf(s), at: clock(s), text });
  if (r.clips.length > 12) r.clips.shift();
  return { speaker, text, radio: true };
}

function questionIndex(s) {
  const r = s.radio;
  if (r.solved < r.heard) return r.solved;
  if (r.solved === episodes.length && dayOf(s) > r.replayDay) return (dayOf(s) + 3) % episodes.length;
  return -1;
}

export function answerRadio(s, index, choice) {
  const r = s.radio;
  if (!r || index < 0 || index !== questionIndex(s) || r.retry > 0 || !Number.isInteger(choice) || choice < 0 || choice > 2) return null;
  if (episodes[index][4] !== choice) {
    r.retry = 12;
    return { correct: false, amount: 0 };
  }
  const repeat = r.solved === episodes.length;
  if (!repeat) r.solved++;
  if (r.solved === episodes.length) r.replayDay = dayOf(s);
  const amount = repeat ? 3 : r.solved === episodes.length ? 12 : 5;
  s.money += amount;
  r.paid += amount;
  return { correct: true, amount };
}

const frequency = semitones => 440 * 2 ** ((semitones - 69) / 12);
const level = [0, 0.075, 0.135, 0.2];

// The component owns no timers, global listeners or permanent oscillators.
// Schedule at most 190 ms ahead of each game frame. A menu preview is four
// eighth notes and never advances the programme or unlocks a prize.
export function createRadio(host = globalThis, sharedOutput) {
  let audio = null, bus = null, current = null, previewing = false, failed = false;
  let band=null, previewNotes=0;
  const outputLevel=(station,position)=>level[position]*(band?.ready?
    ({kai:1.82,nacht:1.16,pixel:1.93,licht:2})[station.id]:1);
  let next = 0, index = 0, lastVolume = -1;
  const live = new Set();
  function silence() {
    band?.stop('radio');
    band=null;
    previewNotes=0;
    if (bus) bus.disconnect();
    bus = current = null;
    lastVolume = -1;
    for (const { osc, gain } of live) {
      osc.onended = null;
      try { osc.stop(); } catch { /* already retired */ }
      osc.disconnect();
      gain.disconnect();
    }
    live.clear();
    previewing = false;
  }
  function pause() {
    silence();
    const pending = audio;
    // A quick re-open on touch can install a new bus while suspension is pending.
    if (!sharedOutput && pending?.state === 'running') pending.suspend()?.then(() => {
      if (audio === pending && bus && pending.state === 'suspended' && !host.document?.hidden) wake();
    }, () => {});
  }
  function wake() {
    const pending = audio, target = bus;
    pending.resume()?.then(() => {
      if (audio === pending && !bus && pending.state === 'running') pause();
    }, () => {
      if (audio !== pending || bus !== target) return;
      failed = true;
      silence();
    });
  }
  function dispose() {
    silence();
    if (!sharedOutput && audio && audio.state !== 'closed') audio.close()?.catch(() => {});
    audio = null;
    failed = false;
  }
  function configure(s, prefs) {
    const station = stationFor(s.radio?.station);
    if (!prefs?.sound || !station || host.document?.hidden) {
      pause();
      return false;
    }
    if (bus && current === station && !previewing && audio?.state === 'running') return true;
    silence();
    try {
      const Context = host.AudioContext || host.webkitAudioContext;
      if (!Context) { failed = true; return false; }
      const shared=sharedOutput?.();
      if(sharedOutput&&!shared)return false;
      if(shared)audio=shared.audio;
      else if (!audio || audio.state === 'closed') audio = new Context();
      band=shared?.stage;
      bus = audio.createGain();
      bus.gain.value = outputLevel(station,s.radio.volume);
      bus.connect(shared?.target||audio.destination);
      next = audio.currentTime + 0.022;
      index = Math.floor(s.radio.seconds[stations.indexOf(station)] * station.bpm / 30);
      current = station;
      failed = false;
      if (audio.state !== 'running') wake();
      return true;
    } catch {
      failed = true;
      silence();
      return false;
    }
  }

  function note(start, hz, wave, seconds, amplitude, tail = hz) {
    if (!bus || live.size >= 18) return;
    const osc = audio.createOscillator(), gain = audio.createGain(), pair = { osc, gain };
    live.add(pair);
    osc.type = wave;
    osc.frequency.setValueAtTime(hz, start);
    if (tail !== hz) osc.frequency.exponentialRampToValueAtTime(tail, start + seconds);
    const end = start + seconds;
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(amplitude, start + Math.min(0.009, seconds * 0.22));
    gain.gain.exponentialRampToValueAtTime(0.0001, end);
    osc.connect(gain);
    gain.connect(bus);
    osc.onended = () => {
      osc.disconnect();
      gain.disconnect();
      live.delete(pair);
      if (previewing && !live.size && !previewNotes) pause();
    };
    osc.start(start);
    osc.stop(end + 0.004);
  }

  // Perform the station's written hook with the same instruments as the city.
  // No second download or AudioContext. Keep the small synth for slow starts.
  function instrument(id,t,gain,pan=0,pitch=1,length){
    const ended=previewing?()=>{
      previewNotes--;
      if(!previewNotes&&previewing&&!live.size)pause();
    }:undefined;
    const v=band.trigger(id,gain,{group:'radio',receiver:bus,delay:t-audio.currentTime,
      pitch,pan,length,ended,tail:length?Math.min(length*.3,.19):.025});
    if(v&&previewing)previewNotes++;
  }
  function arrange(station,t,eighth,beat,bar,variation,bass,lead){
    const dock=station.id==='kai', busLine=station.id==='nacht', chips=station.id==='pixel';
    const piano=station.id==='licht', toPitch=delta=>2**(delta/12);
    const part=bar+4*variation;
    if(station.kick.includes(beat))instrument('kick',t,.84,0,dock?.86:1.02);
    if(station.hat.includes(beat))instrument('tick',t,.172,beat<4?-.48:.43,1+.04*beat);
    if(!piano&&(beat===2||beat===6)&&(!chips||variation!==2)){
      instrument(dock?'rim':'snap',t+(dock?.021:0),dock?.29:.42,.2,dock?.88:1.13);
    }
    if(station.bass.includes(beat)){
      const root=bass+(beat%2&&!piano?12:0);
      instrument(busLine?'sub':'feltBass',t,piano?.57:.79,-.06,toPitch(root-(busLine?36:48)),eighth*(piano?4.1:1.28));
    }
    if(!beat&&!chips){
      instrument(piano?'strings':dock?'brassWave':'bow1',t+.027,piano?.42:.28,-.38,
        toPitch(bass+(dock?12:19)-(dock?36:48)),eighth*(dock?2.7:7.6));
      if(variation!==2)instrument(piano?'felt':'strings',t+.047,.31,.43,
        toPitch(bass+19-(piano?60:48)),eighth*4.4);
    }
    if(dock){
      // Soft off-beat chords behind the plucked melody and a brushed pickup.
      if(beat===1||beat===5){
        const third=bar===1?3:4;
        instrument('felt',t+.016,.32,-.36,toPitch(bass+12+third-60),eighth*2.34);
        instrument('felt',t+.038,.26,.33,toPitch(bass+19-60),eighth*1.96);
      }
      if(beat===4)instrument('feltBass',t+.022,.46,.09,toPitch(bass+7-48),eighth*1.36);
      if(beat===7)instrument('snap',t+.056,.154,-.45,.69);
    }
    if(chips){
      const interval=[0,7,12,7,0,7,12,19][beat];
      note(t+eighth*.49,frequency(bass+interval+12),'triangle',eighth*.61,.197);
      if(variation===3&&beat%2)instrument('tick',t+eighth*.54,.18,.34,1.41);
    }
    if(piano&&lead==null&&beat%4===3){
      instrument('felt',t+.082,.36,-.21,toPitch(bass+(beat===3?19:12)-60),eighth*3.45);
    }
    if(lead!=null){
      if(chips){
        note(t,frequency(lead),'square',eighth*.86,.14);
        if(beat%2===0)instrument('pluck',t+.048,.39,.31,toPitch(lead-72),eighth*.64);
      }else{
        const tone=dock?'pluck':piano?'felt':'glassKeys';
        const side=beat%4<2?-.19:.22;
        instrument(tone,t,dock?.784:piano?.92:.76,side,toPitch(lead-60),eighth*(piano?3.46:dock?1.68:1.95));
        if(piano&&beat%4===0)instrument('felt',t+.045,.34,.41,toPitch(lead-72),eighth*3);
        if(busLine&&beat%2===0)instrument('glassKeys',t+eighth*1.5,.19,-.51,toPitch(lead-60),eighth);
      }
      if(variation===1&&beat%2===0)instrument('glassKeys',t+eighth*.46,.34,-.47,toPitch(lead-72),eighth*1.21);
    }
    if(beat===7&&part%4===3&&!piano){
      instrument(dock?'rim':'floorTom',t,.36,-.29,.95);
      instrument('rim',t+eighth*.43,.28,.38,1.13);
    }
  }
  function beat(station, i, t) {
    const eighth = 30 / station.bpm, beat = i % 8, bar = Math.floor(i / 8) % 4;
    const variation = Math.floor(i / 32) % 4, arrangement = Math.floor(i / 128) % 3;
    const key = station.key + [0, 2, -3][arrangement];
    const bass = key - 12 + station.root[bar];
    const pitch = station.hook[(i + (arrangement === 1 ? 16 : 0)) % 32];
    const mellow = station.id === 'licht';
    const interval=eighth*(1+(beat%2?-1:1)*station.swing);
    const melody=pitch!=null&&(variation!==2||beat%2===0||mellow)
      ?key+12+pitch+(variation===3&&beat>=4?-12:0):null;
    if(band?.ready){
      arrange(station,t,eighth,beat,bar,variation,bass,melody);
      return interval;
    }
    if (station.kick.includes(beat)) note(t, 135, 'sine', 0.15, 0.35, 46);
    if (station.hat.includes(beat)) note(t, 2380, 'triangle', 0.045, 0.044, 980);
    if (station.bass.includes(beat)) {
      const octave = (beat % 2 && !mellow) ? 12 : 0;
      note(t, frequency(bass + octave), 'triangle', eighth * (mellow ? 3.5 : 1.14), mellow ? 0.2 : 0.32);
    }
    if (melody!=null) {
      const lead=melody;
      const duration = eighth * (mellow ? 3.25 : station.id === 'pixel' ? 0.8 : 1.32);
      const gain = { kai: 0.29, licht: 0.24, nacht: 0.13, pixel: 0.11 }[station.id];
      note(t, frequency(lead), station.wave, duration, gain);
      if (variation === 1 && beat % 2 === 0) note(t + eighth * 0.46, frequency(lead - 12), 'sine', duration * 0.84, 0.12);
    }
    if ((mellow || arrangement === 2) && beat === 0)
      note(t, frequency(bass + 19), 'sine', eighth * 4.6, 0.18);
    return interval;
  }

  function preview(s, prefs) {
    silence();
    if (!configure(s, prefs)) return false;
    previewing = true;
    try {
      for (let i = 0; i < 4; i++) next += beat(current, i, next);
      return true;
    } catch {
      failed = true;
      silence();
      return false;
    }
  }

  function update(s, dt, prefs, available = false) {
    if (host.document?.hidden) {
      if (bus) pause();
      return null;
    }
    const station = stationFor(s.radio?.station);
    if (!station || !prefs?.sound) {
      if (bus) pause();
    } else if (!failed) {
      if (!bus || current !== station || previewing) configure(s, prefs);
      if (audio?.state === 'running' && bus) {
        try {
          const now = audio.currentTime;
          const volume = outputLevel(station,s.radio.volume) *
            (available && !s.radio.quiet && !(s.siren > 0.3) && !s.aiming && !s.defeat && !s.arrest ? 1 : 0.32);
          if (volume !== lastVolume) {
            bus.gain.setTargetAtTime(volume, now, volume < lastVolume ? 0.035 : 0.12);
            lastVolume = volume;
          }
          if (next < now) next = now + 0.015;
          while (next < now + 0.19) next += beat(station, index++, next);
        } catch {
          failed = true;
          silence();
        }
      }
    }
    return advanceRadio(s, dt, available);
  }
  const supported = () => !failed && !!(host.AudioContext || host.webkitAudioContext);
  return { configure, pause, dispose, update, preview, supported };
}

export function renderRadio(tools, tab = 'tune') {
  const { body, state: s, prefs, radio, node, button, caption, section, line, panel, changed } = tools;
  const r = s.radio, station = stationFor(r.dial), question = questionIndex(s);
  const supported = radio?.supported?.() !== false;
  const root = node('div', null, 'wave-app');
  const switchTab = (key, selector) => {
    tools.leaveRoom?.();
    const scroll = selector ? body.scrollTop : 0;
    const restoreFocus = root.contains(body.ownerDocument.activeElement);
    body.replaceChildren();
    renderRadio(tools, key);
    body.scrollTop = scroll;
    if (restoreFocus) body.querySelector(selector || '.wave-tab[aria-pressed="true"]')?.focus({ preventScroll: true });
  };
  const tabs = node('div', null, 'wave-tabs');
  tabs.setAttribute('role', 'group');
  tabs.setAttribute('aria-label', 'Wellenfunk');
  for (const [id, label] of [['tune', 'Sender'], ['music','Musik'], ['serial', question >= 0 ? 'Linie 0 · Quiz' : 'Linie 0'], ['archive', 'Archiv']]) {
    const control = button(label, () => switchTab(id), null, 'wave-tab');
    control.setAttribute('aria-pressed', String(tab === id));
    tabs.append(control);
  }
  root.append(tabs);
  body.append(root);
  if(tab==='music'){
    tools.leaveRoom=mountListeningRoom(root,tools);
    return;
  }

  function tune(id) {
    if (!tuneRadio(s, id)) return;
    const preview = id && radio?.preview(s, prefs);
    if (!id) radio?.pause();
    switchTab('tune', '.wave-preset[data-station="' + r.dial + '"]');
    changed(!id ? 'Radio aus.' : preview ? stationFor(id).name + ' läuft weiter, sobald du das Handy schliesst.' :
      stationFor(id).name + ' sendet mit Untertiteln, sobald du das Handy schliesst.');
  }

  if (tab === 'tune') {
    const deck = node('div', null, 'wave-deck');
    deck.dataset.station = r.station || 'off';
    const top = node('div', null, 'wave-readout');
    top.append(node('span', r.station ? station.name : 'Radio aus'), node('strong', station.frequency.toFixed(1) + ' FM'));
    const dial = node('div', null, 'wave-dial');
    dial.setAttribute('aria-hidden', 'true');
    dial.style.setProperty('--needle', (station.frequency - 87) / 21 * 100 + '%');
    const ticks = node('div', null, 'wave-scale');
    ticks.setAttribute('aria-hidden', 'true');
    for (const n of [87, 92, 97, 102, 108]) ticks.append(node('span', n));
    const title = r.station ? station.titles[track(r, station)] : 'Wähle eine Frequenz';
    const detail = r.station ? station.genre + ' · Moderation ' + station.host :
      'Vier Sender aus Westkai · Auch lautlos spielbar';
    deck.append(top, dial, ticks, node('strong', title, 'wave-track'), node('small', detail));
    const choices = node('div', null, 'wave-presets');
    for (const item of stations) {
      const preset = button('', () => tune(item.id), null, 'wave-preset');
      preset.dataset.station = item.id;
      preset.setAttribute('aria-pressed', String(r.station === item.id));
      preset.append(node('small', item.frequency.toFixed(1) + ' FM'), node('strong', item.name), node('span', item.genre));
      choices.append(preset);
    }
    const strip = node('div', null, 'wave-volume');
    const off = button('Aus', () => tune(null), null, 'wave-off');
    off.disabled = !r.station;
    strip.append(off);
    if (supported && prefs?.sound) {
      for (const [i, label] of ['Leise', 'Normal', 'Laut'].entries()) {
        const control = button(label, () => {
          r.volume = i + 1;
          if (r.station) radio?.preview(s, prefs);
          switchTab('tune', '.wave-volume [aria-pressed="true"]');
          changed('Lautstärke · ' + label);
        });
        control.setAttribute('aria-pressed', String(r.volume === i + 1));
        strip.append(control);
      }
    } else if (supported) strip.append(button('Toneinstellungen', () => panel('settings')));
    root.append(deck, choices, strip);
    if (!supported) root.append(caption(tools.records?.native?'Sender zum Mitlesen · Unter „Musik“ hörst du die Titel.':
      'Audio ist hier nicht verfügbar. Die Sendungen kannst du mitlesen und das Quiz bleibt spielbar.'));
    else if (!prefs?.sound) root.append(caption('Lautlos · Meldungen und Hörspiel erscheinen als Text. Du kannst das Quiz auch ohne Ton lösen.'));
    const remaining = Math.ceil(Math.max(r.storyIn, r.quiet));
    const when = remaining > 0 ? ' nach ' + remaining + (remaining === 1 ? ' Sekunde' : ' Sekunden') +
      ' Spielzeit mit eingeschaltetem Radio. Gespräche haben Vorrang.' :
      ' ist bereit. ' + (r.station ? 'Geh ein paar Schritte weg von laufenden Gesprächen.' : 'Wähle einen Sender und geh zurück ins Spiel.');
    root.append(caption(r.heard < episodes.length ? 'Linie 0 · Folge ' + (r.heard + 1) + when :
      'Linie 0 · Alle Folgen sind im Handy nachlesbar.'));
    return;
  }

  if (tab === 'archive') {
    root.append(section('Zuletzt gesendet'));
    if (!r.clips.length) root.append(caption('Schalte einen Sender ein und geh zurück ins Spiel. Die letzten zwölf Beiträge bleiben hier.'));
    for (const clip of [...r.clips].reverse()) {
      root.append(line(stationFor(clip.station).name + ' · Tag ' + clip.day, clip.text, node('small', clip.at)));
    }
    root.append(section('Deine Hörzeit'));
    for (const [i, item] of stations.entries()) {
      const n = Math.floor(r.seconds[i]);
      root.append(line(item.name, item.genre, node('small', Math.floor(n / 60) + ' min ' + n % 60 + ' s')));
    }
    return;
  }

  root.append(section('Linie 0 · Die Post bei Ebbe'),
    caption(r.heard + ' von ' + episodes.length + ' Folgen · ' + r.solved + ' gelöst · $' + r.paid + ' gewonnen'));
  if (question >= 0) {
    const episode = episodes[question], quiz = node('div', null, 'wave-quiz');
    const prize = r.solved === episodes.length ? 3 : question === episodes.length - 1 ? 12 : 5;
    quiz.append(node('small', (r.solved === episodes.length ? 'Tagesfrage' : 'Hörquiz · Folge ' + (question + 1)) + ' · $' + prize),
      node('strong', episode[2]));
    for (const [i, name] of episode[3].entries()) {
      const choice = button(name, () => {
        const result = answerRadio(s, question, i);
        if (!result) return;
        switchTab('serial');
        changed(result.correct ? 'Richtig! +$' + result.amount : 'Fast. Lies die Folge noch einmal.');
      });
      choice.disabled = r.retry > 0;
      quiz.append(choice);
    }
    if (r.retry > 0) quiz.append(caption('Nächster Versuch nach ' + Math.ceil(r.retry) + ' Sekunden mit Radio im Spiel.'));
    root.append(quiz);
  } else root.append(caption(r.heard === episodes.length ? 'Morgen gibt es eine neue Tagesfrage.' :
    'Höre einen beliebigen Sender im Spiel. Nach jeder Folge wartet hier eine Frage auf dich.'));
  for (let i = r.heard - 1; i >= 0; i--) root.append(line((i + 1) + ' · ' + episodes[i][0], episodes[i][1]));
}
