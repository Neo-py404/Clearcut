import { BLOCK, buildingsFor } from './map.mjs';
import { unitLines } from './voice-cast.mjs';
import {fieldLines} from './summit.mjs';
import { cut, cycle } from './moments.mjs';
import { roomFor } from './habitat.mjs';
import { personalReply } from './district-life.mjs';
import { hostAction, playStreetAction, shiftLines } from './licht-people.mjs';
import { canalQuestion, crewWary, eligibleVictim, hasMet, keepsDistance, officer, occupationQuestion, personalityOf, remembersRobbery, resolveRobbery, sameSpace, startTalking, witnessReply } from './neighbours.mjs';
export { bumpPerson, loadNeighbours, roleAction, saveNeighbours } from './neighbours.mjs';

import { tables } from './park-tables.mjs';
export const streetGames = [
  ...tables,
  { id: 'toni', title: 'Deckelschach', name: 'Toni', x: 7.95, z: -35, bag: 5,
    invitation: 'Ari behauptet, sein König sei sicher. Setzt du ihn in einem Zug matt?' },
  { id: 'rosa', title: 'Rosas Nähatelier', name: 'Rosa', x: 76, z: 404, bag: 6,
    invitation: 'Diese Stoffstücke sind vom Markt. Schaffen wir es mit einem einzigen Faden?' }
];

export function streetChallenge(state, actor) {
  if (!actor || state.aiming || state.swimming || state.climb || state.interior ||
      state.time < actor.fleeUntil || !nearbyPerson(state, [actor])) return null;
  return streetGames.find(g => g.id === actor.id) ?? null;
}

export function finishChallenge(state, actor, edition, moves) {
  const game = streetChallenge(state, actor);
  if (!game || !Number.isSafeInteger(moves) || moves < 1 || moves > 99999) return null;
  const record = state.journal.matches[game.id];
  if (edition !== record.wins) return null;
  record.wins++;
  record.best = record.best ? Math.min(record.best, moves) : moves;
  const first = record.wins === 1;
  if (game.reward) {
    state.money += game.reward;
    state.saveDue=true;
  } else if (!state.clothes.accessory.includes(game.bag)) state.clothes.accessory.push(game.bag);
  state.emotion = { name: 'happy', since: state.time };
  actor.emotion = 'happy';
  actor.reactionUntil = state.time + 2.2;
  return { first, wins: record.wins, best: record.best };
}

const residents = {
  sofia: ['Sofia', 'Seit Lu weg ist, heize ich den Ofen selbst vor.', 'Wenn du Zeit hast, nimm eine Pizzaschicht. Die Nachbarschaft kennt dich danach.', 'Frag drinnen nach einer warmen Portion.'],
  nico: ['Nico', 'Ich kenne jede Rampe am Kai. Die kurzen Wege sind die hässlichen.', 'Für Kurierfahrten holst du bei mir Pakete. Die Ziele stehen auf dem Etikett.', 'Am Abend ist es an der Promenade am ruhigsten.'],
  mara: ['Mara', 'Das Hafenbüro hat früh offen. Wer Wasser sehen will, ist am Westkai richtig.', 'Für eine Abkürzung geh zu Fuss zwischen den Häusern durch.', 'Wenn du später wiederkommst, siehst du die Lichter am Wasser.'],
  jo: ['Jo', 'Das Gym holt mich abends aus dem Haus.', 'Trainieren hilft deiner Gesundheit. Nach einer Einheit brauchst du eine Pause.', 'Einmal bis zum Nordhang und zurück reicht mir heute auch.'],
  remy: ['Remy', 'Tempo ist gut. Saubere Kurven sind besser.', 'Die Nordring-Runde hat drei Kontrollpunkte. Du kannst sie jederzeit freiwillig starten.', 'Am Kanal lässt sich gut üben, bevor du eine Zeit nimmst.'],
  imani: ['Imani', 'Ich sammle kleine Momente wie andere Leute Briefmarken.', 'Wenn du in der Stadt eine Kamera findest, schau bei mir vorbei.', 'Sogar die alten Reklamen am Markt erzählen etwas über die Stadt.'],
  esra: ['Esra', 'Ich fotografiere die Ecken, an denen alle vorbeigehen.', 'Für die Fotowand suche ich drei Ansichten aus verschiedenen Ecken.', 'Die Treppen am Nordhang sehen von oben anders aus als von unten.'],
  lu: ['Lu', 'Einmal am Tag brauche ich ein paar Minuten ohne Telefon und offene Bestellungen.', 'Mein Imbiss braucht noch einen Namen. Der Platz dafür steht schon fest.', 'Vom Nordhang sieht man, wie der Kai im Abendlicht aussieht.'],
  toni: ['Toni', 'Ich habe gerade keine feste Wohnung. Nachmittags treffe ich hier Leute, die ich kenne.', 'Ich spiele mit Ari Schach. Unser Brett ist ein kariertes Tuch und die Figuren sind Flaschendeckel.', 'Am Nordhang ist es ruhig. Man kann dort weit übers Wasser sehen.'],
  rosa: ['Rosa', 'Ich schlafe in der Notunterkunft. Am Bahnhof nähe ich Knöpfe an.', 'Auf dem Flohmarkt gibt es gute Stoffreste. Aus einem Vorhang habe ich drei Taschen genäht.', 'Der Platz am Gleis. Die Leute kommen vorbei und erzählen mir von ihren Reisen.'],
  elif: ['Elif', 'Im Treppenhaus riecht es immer nach Knoblauch und frischen Kräutern.', 'Bring doch mal die Briefe vorbei. Nico sucht Aushilfen.', 'Die Bank am Kanal. Da kann ich lesen, bis die Lichter angehen.'],
  mina: ['Mina', 'Mein Lieblingsgeräusch ist das Klicken des Projektors, kurz bevor das Bild erscheint.', 'Unter «Geschichte» im Handy findest du meine Nachricht über eine alte Filmdose.', 'Vom Strand aus sieht der Horizont wie eine riesige Leinwand aus.'],
  taro: ['Taro', 'Ich bin früher zur See gefahren. Heute verkaufe ich, was sich so in den Schubladen sammelt.', 'Durchstöbere doch mal die Kisten. Die schönste steht unter dem Tisch.', 'In der alten Werft riecht es immer noch nach Holz und Maschinenöl.'],
  eda: ['Eda', 'Ich züchte Rosen. Miso gräbt sie wieder aus. So bleiben wir beide beschäftigt.', 'Am Teich kannst du angeln. Für den Spaziergang mit Miso findest du mich im Handy.', 'Der Park bei Sonnenaufgang. Da gehört er noch den Enten.'],
  rita: ['Rita', 'Ich pendle jeden Tag zwischen Flughafen und Bahnhof. Mittlerweile kann ich den Fahrplan auswendig.', 'Mit dem Taxi kannst du Leute wie mich abholen.', 'Am liebsten bleibe ich nach der Arbeit im Restaurant am Boulevard sitzen.'],
  vera: ['Vera', 'Erst den Motor hören, dann die Haube öffnen. Meistens weiss ich dann schon, was fehlt.', 'Bring mir zur Probefahrt einen Wagen zurück. Für unbeschädigte Autos zahle ich extra.', 'Die breite Gerade hinterm Flughafen.'],
  sandro: ['Sandro', 'Jeden Tag kommt ein neues Fenster dazu. Bald können wir das Gerüst abbauen.', 'Wir warten noch auf eine Glaslieferung per LKW.', 'Auf dem Heimweg gehe ich gern durch den Park.'],
  ari: ['Ari', 'Toni hat mich gestern mit einem einzigen Bauern mattgesetzt. Ich will eine Revanche.', 'Die Tomatenkisten sind schon gepackt. Sofia organisiert die Fahrten.', 'Im Garten wächst der beste Basilikum.'],
  robin: ['Robin', 'Gerade kontrolliere ich die Bojen. Die Möwen nehmen die roten am liebsten als Sitzplatz.', 'Vom Strand aus kannst du angeln oder der Drachenfamilie helfen.', 'Die kleine Bucht an der Werft.'],
  mika: ['Mika', 'Die nächste Maschine kommt heute etwas später.', 'In der Ankunftshalle ist heute einiges los. Fahrgäste suchen oft ein Taxi.', 'Ich zähle abends vom Nordhang aus die Lichter der Stadt.']
};

export const walkerNames = ['Nuri', 'Saskia', 'Rafi', 'Linares', 'Kian', 'Jasmin', 'Silvan', 'Nea', 'Aron', 'Derya', 'Yara', 'Lio',
  'Oskar', 'Leyla', 'Florian', 'Amélie', 'Cem', 'Liv', 'Gabriel', 'Zora', 'Armin', 'Maraike', 'Elias', 'Kim',
  'Yunus', 'Tessa', 'Milo', 'Lara', 'Eren', 'Livio', 'Fabi', 'Mira'];
const localLines = [
  'Ich bin auf dem Weg zum Abendessen. Am Kai riecht es schon nach Pizza.',
  'Die Stadt wirkt grösser, wenn man zu Fuss unterwegs ist.',
  'Ich habe heute am Nordhang gesessen. Da oben merkt man kaum etwas vom Verkehr.',
  'Auf dem Markt treffe ich immer jemanden, den ich kenne.',
  'Nach Feierabend bleibe ich gern noch draussen, bis die Schaufenster leuchten.',
  'In den kleinen Strassen fahre ich langsam. Dort kommt man leichter ins Gespräch.'
];

export const cashSpots = [
  { id: 'curb-01', x: -7.7, z: 15, amount: 5 },
  { id: 'curb-02', x: 7.7, z: -38, amount: 7 },
  { id: 'curb-03', x: 56, z: 67.8, amount: 8 },
  { id: 'curb-04', x: -88, z: -67.8, amount: 6 },
  { id: 'curb-05', x: 128, z: 112, amount: 10 },
  { id: 'curb-06', x: -188, z: 67.8, amount: 12 }
];

const encounters = {
  dog: ['Hand anbieten', 'Eine feuchte Nase stupst deine Finger an. Der Schwanz wedelt.', 'Das linke Ohr hebt sich neugierig.'],
  cat: ['Leise locken', 'Ein leises Schnurren. Dann streift ein weicher Schwanz dein Knie.', 'Zwei Augen blinzeln langsam zurück.'],
  bird: ['Still stehen', 'Der Spatz hüpft heran und pickt einen Krümel auf.', 'Mit schiefem Kopf schaut er dich an.'],
  gull: ['Flügel beobachten', 'Die Möwe breitet beide Flügel aus und schüttelt den Sand ab.', 'Sie ruft nach den anderen Möwen.'],
  duck: ['Vom Ufer winken', 'Die Ente zieht einen kleinen Kreis im Wasser.', 'Zwischen den Wellen glänzen ihre grünen Federn.'],
  fish: ['Ruhig beobachten', 'Ein silberner Rücken blitzt unter der Oberfläche auf.', 'Die Schwanzflosse malt Kreise ins Wasser.'],
};

const workday = {
  Buchbinder: 'Der Leim trocknet gerade. Ich habe Zeit für einen Spaziergang.',
  Buchhändlerin: 'Meine Stammkundin sucht immer Geschichten, die am Meer anfangen.',
  Gleisarbeiter: 'Die Weiche am Bahnhof ist wieder frei. Endlich Feierabend!',
  Musikerin: 'Meine Trompete ist zur Reparatur. Jetzt übe ich auf dem Mundstück.',
  Stadtführer: 'Wenn du die Inseln am Horizont zählen willst, geh auf den Nordhang.',
  Bäckerin: 'Der erste Teig für morgen geht schon auf.',
  Gärtner: 'Die Rosen am Teich brauchen heute noch Wasser.',
  Läuferin: 'Ich laufe heute zum Sportplatz und nehme dort die vier Ecken auf Zeit.',
  Elternteil: 'Wir spielen zusammen, bis es dunkel wird. Die Kleinen gewinnen schon wieder.',
  Hundebesitzer: 'Fips bleibt immer stehen, sobald er eine Taube entdeckt.',
  Trainerin: 'Von hier sehe ich genau, wer die Kurven zu eng nimmt.',
  Leser: 'Mir fehlen noch drei Seiten. Wer hat bloss den Kompass gestohlen?',
};

// The two occupants tell different sides of a small story about their address.
const indoorStories = {
  restaurant: ['Ich probiere ein Rezept von meinem Grossvater aus. Seine Mengenangabe für Salz war «nach Gefühl».', 'Ich komme wegen der Suppe. Sie schmeckt jedes Mal ein bisschen anders.'],
  cafe: ['Auf dem Milchschaum wollte ich einen Schwan zeichnen. Es wurde eine Ente.', 'Ich habe gerade eine Ente im Kaffee entdeckt. Fast zu schade zum Trinken.'],
  cinema: ['Ich klebe die eingerissenen Filmplakate von hinten. Vorne sieht man die Naht kaum.', 'Bei alten Plakaten suche ich immer die Knicke. Daran erkenne ich meine Lieblingsfilme.'],
  arcade: ['Ich höre am Klackern, ob eine Flipperkugel feststeckt.', 'Kurz bevor die Kugel runterfällt, halte ich jedes Mal die Luft an.'],
  station: ['Meine liebste Frage am Schalter ist «Wohin fährt der nächste Zug, egal welcher?»', 'Heute will ich einmal einfach den nächsten Zug nehmen. Das Ziel ist mir egal.'],
  gym: ['Ich zähle beim Training leise mit. In der letzten Runde zählen plötzlich alle laut.', 'Bei den letzten zwei Wiederholungen hilft es, wenn jemand mitzählt.'],
  garage: ['Das Klappern im Motorraum? Ein vergessener Löffel. Frag mich bitte nicht, wie der da hinkam.', 'Seit der Reparatur suche ich meinen kleinen Kaffeelöffel.'],
  pizzeria: ['Sofia erkennt am Rand, wer die Pizza geformt hat. Meine hat immer eine kleine Ecke.', 'Die Ecke an der Pizza esse ich zuerst. Da ist der Teig besonders knusprig.'],
  house: ['Wir ziehen Basilikum auf dem Fensterbrett. Die ganze Küche riecht danach.', 'Ich hole einen Ableger fürs Fensterbrett. Diesmal denke ich ans Giessen.'],
  apartments: ['Wir tauschen im Haus Bücher. In meinem steckte eine alte Fahrkarte als Lesezeichen.', 'Ich suche eine alte Fahrkarte. Vielleicht steckt sie noch in meinem Krimi.'],
  terminal: ['Ich erkenne die Koffer jetzt an den Bändern. Nur rote Schleifen gibt es zu viele.', 'Ich binde ein kariertes Tuch an den Koffer. Rot haben schon alle.'],
  warehouse: ['Ich sortiere die Kisten nach Gewicht. Bei den leichten muss ich am vorsichtigsten sein.', 'Ich hole Papierlaternen ab. Die Kiste wiegt fast nichts.'],
  office: ['Im Büro zeichne ich in der Pause die Dächer vom Quartier.', 'Ich würde gern wissen, wer die kleinen Häuser an den Rand der Briefe zeichnet.'],
  shopping: ['Beim Einpacken falte ich aus dem restlichen Papier kleine Schiffe.', 'Ich sammle die Papierschiffe von hier. Mir fehlt noch ein blaues.'],
  shop: ['Ich schreibe jedes Preisschild von Hand. Die Sieben gelingt mir am besten.', 'Die Schrift auf den Schildern erinnert mich an meine Schulzeit.'],
  police: ['Ich schreibe die Fundzettel. Bei Schlüsseln frage ich zuerst nach dem Anhänger.', 'Ich habe meinen Schlüssel verloren. Am Ring hängt ein winziger Schuh.'],
  hangar: ['Wenn ich eine Schraube löse, lege ich sie gleich in eine nummerierte Schale.', 'Ich schaue bei der Wartung zu. Selbst die kleinsten Teile haben ihren Platz.'],
  tower: ['An der Stimme im Funk erkenne ich manchmal schon, wer im Cockpit sitzt.', 'Ich übe die Funksprüche. Im Kopf klingen sie viel ruhiger.'],
  barracks: ['Ich flicke die Riemen der Rucksäcke. Doppelte Nähte halten länger.', 'Mein Rucksack ist älter als ich. Den gebe ich zum Flicken, solange es geht.'],
};

const filmStory = [
  'Auf dem Flohmarkt liegt eine Filmdose mit der Schrift meiner Mutter.',
  'Genau vor der Ankunft reisst der Film. Was hat die Teetasse am Rand zu bedeuten?',
  'Taro hat das Fahrtenbuch geschrieben. Er muss wissen, wo das Ende der Rolle ist.',
  'Esra hat den Anleger von der anderen Seite fotografiert. Wen sieht sie auf dem Bild?',
  'Das Kind mit dem Brief bin ich! Ob der alte Briefkasten noch im Park steht?',
  'Kino für alle, direkt am Strand. Taro soll unbedingt in der ersten Reihe sitzen.',
  'Dank dir hat unser Strandkino ein Publikum. Im Nachspiel reisen wir jetzt von Platz zu Platz.',
];

const guestStories = {
  malu: ['Fina will die alten Stadtpläne binden lassen. Ich hole sie in der Buchhandlung ab.', 'Der erste Band ist fertig. Auf Seite sieben ist unser Haus noch ein Garten.'],
  elna: ['Ich zeichne die Schaufenster der Marktgasse ab. Bei den Büchern fehlt mir immer eine Reihe.', 'Fina hat meine Zeichnung ins Fenster gehängt. Jetzt muss ich sie noch einmal zeichnen.'],
  rio: ['Für den Auftritt suche ich bei Kim eine Jacke mit Platz für die Mundharmonika.', 'Kim hat mir eine Innentasche eingenäht. Jetzt fehlt nur noch das Konzert.'],
  paco: ['Hier beginnt mein Einkaufsrundgang. Von Kims Boutique geht es zu Fuss zum Café Mokka.', 'Die Gruppe ist im Café geblieben. Ich habe zum ersten Mal eine Pause.'],
  tessa: ['Die Kanalfüchse haben mein Plakat fürs Hoffest überklebt. Jetzt drucke ich einfach ein grösseres.', 'Zora hat mir beim Kleistern geholfen. Mit den Füchsen wird es nie langweilig.'],
  levin: ['Unter dem Pflaster am Kanal liegen noch die Gleise der Werftbahn.', 'Dil konnte früher am Rattern hören, wer gerade Schicht hatte.'],
  ada: ['Der Basilikum für Sofias Fenster duftet durch das ganze Tram.', 'Lev hat zum ersten Mal selbst einen Strauss gebunden.'],
  lev: ['Ich trage die Töpfe. Ada verrät mir dafür die Namen aller Kräuter.', 'Zitronenthymian erkenne ich jetzt schon am Geruch.'],
  nela: ['Ich hole zwei Stück Pizza. Eins bringe ich meinem Bruder ins Büro.', 'Heute gab es frische Pilze. Mein Bruder hat mir das grössere Stück gelassen.'],
  dario: ['Der kleine Karton muss oben bleiben. Da ist eine Geburtstagstorte drin.', 'Alle Kerzen sind heil angekommen. Sogar die aus Zucker.'],
  jule: ['Vera hat mir die Teigmaschine repariert. Jetzt bringe ich ihr Zimtschnecken.', 'An der Werkbank war noch ein Platz für mein Blech frei.'],
  sinan: ['Ich nehme das Klappern der Werkzeuge für eine Filmszene auf.', 'Die schönste Aufnahme kam vom quietschenden Garagentor.'],
  luzia: ['Die neue Röstung soll nach Haselnuss schmecken. Ich rieche nur Schokolade.', 'Im Café haben wir abgestimmt. Unentschieden.'],
  nell: ['Ich zeichne die Kreidetafel vorm Café neu.', 'Die kleine Tasse auf der Tafel hat jetzt ein Gesicht.'],
  sven: ['Pia sucht eine Platte mit einem Wal auf dem Cover.', 'Wir haben sie gefunden. Es war ein Delfin!'],
  pia: ['Mein Set beginnt mit einem Lied, das Sven als Kind immer hörte.', 'Sven konnte noch jede Zeile mitsingen.'],
  avani: ['Ich suche eine Lupe für meine Werkbank.', 'Mit der neuen Lupe erkenne ich sogar die Gravur im Uhrwerk.'],
  bo: ['Ida und ich teilen uns vor dem Film eine Portion Pommes.', 'Ida hat mir den Abspann gezeigt. Unser Quartier steht im Dank!'],
  ida: ['Bo kennt den Film schon. Ich habe ihm verboten, das Ende zu verraten.', 'Bo hat durchgehalten. Nicht ein einziges Wort zum Ende.'],
  till: ['Die Suppe kocht. Mir fehlt nur noch ein Bund Petersilie.', 'Der letzte Teller ging an die Leute vom Bahnhof.'],
  yuki: ['Ich suche den Zug mit den grossen Panoramafenstern.', 'Die besten Plätze sind oben auf der Seeseite.'],
  carl: ['Im letzten Wagen hat jemand eine Geige vergessen.', 'Die Geigerin hat sie wieder. Sie spielte uns am Gleis ein Lied.'],
  dina: ['Ich schaffe den frühen Zug gerade noch mit einem Kaffee in der Hand.', 'Heute war ich vor dem Zug da. Das kommt selten vor.'],
  maxim: ['Mein Nachtdienst fängt an, wenn die meisten hier aussteigen.', 'Der letzte Gast hat mir eine Postkarte aus dem Süden geschenkt.'],
  kira: ['Ich zeichne auf, wann die Seerosen ihre Blüten öffnen.', 'Die erste Blüte war heute eine rosa Knospe am Ufer.'],
  oli: ['Ich trainiere für den Nordring. Heute nur eine lockere Runde.', 'Bestzeit! Und ich hatte noch Luft, den Enten zuzupfeifen.'],
  lale: ['Ich zeichne die Spiegelungen im Brunnen. Die Wellen sind schneller als mein Stift.', 'Jetzt habe ich das Wasser mit weissen Strichen angedeutet.'],
  finn: ['Toni hat mir ein Rätsel gegeben. Matt in zwei Zügen.', 'Die Lösung war ein Springerzug. Ich hatte nur auf den Turm geschaut.'],
  ines: ['Jori darf vor dem Heimweg noch eine Runde schaukeln.', 'Heute hat Jori mir den Weg gezeigt. An der Strasse warten wir aufeinander.'],
};

export function conversationFor(actor, state = {}) {
  const mood=personalityOf(actor);
  const greetingMood=actor.kind==='police'?'neutral':
    mood==='mürrisch'?'angry':mood==='herzlich'||mood==='mutig'?'happy':'neutral';
  const key = actor.venue ? null : actor.name?.toLowerCase() || actor.id;
  const record = Object.hasOwn(residents, key) ? residents[key] : null;
  const match = /^walker-(\d+)$/.exec(actor.id);
  const index = match ? Number(match[1]) : actor.variant || 0;
  const name = record?.[0] || actor.name || walkerNames[index % walkerNames.length];
  const animal = encounters[actor.kind];
  const returning = hasMet(state, { id: actor.id, name, role: actor.role });
  if (keepsDistance(state,actor) && !remembersRobbery(state, actor)) return { name, replies: [
    { choice: 'Hast du einen Moment?', text: 'Ich brauche Abstand. Schreib mir später unter «Freunde».', emotion: 'afraid' },
    { choice: 'Soll ich gehen?', text: 'Ja. Danke, dass du fragst.', emotion: 'confused' },
  ] };
  if (remembersRobbery(state, actor)) return { name, replies: [
    { choice: 'Kann ich mich entschuldigen?', text: actor.kind === 'worker' ? 'Wir haben den Überfall gemeldet. Die Kasse bleibt zu.' :
      'Ich erinnere mich genau an dich. Ich habe den Überfall gemeldet.', emotion: 'angry' },
    { choice: 'Abstand halten', text: 'Lass mir Zeit. Mir zittern immer noch die Hände.', emotion: 'afraid' }
  ] };
  if ((!actor.intruder && state.time < actor.fleeUntil) || actor.id === 'driver' && state.time < actor.until) return { name, replies: [
    { choice: 'Abstand halten', text: animal ? 'Das Tier sucht einen ruhigen Platz.' : actor.family ? 'Wir bleiben zusammen!' : 'Ich möchte erst einmal hier weg.', emotion: 'afraid' },
    { choice: 'Platz machen', text: animal ? 'Der Weg ist frei.' : 'Danke. Pass auf dich auf!', emotion: 'surprised' },
  ] };
  const matchTable=tables.find(t=>t.id===actor.id);
  if (matchTable) return {name,replies:actor.id==='park-mira'?[
    {choice:'Mit wem übst du?',text:'Luz und ich spielen zusammen. Ich liege schon wieder hinten.',emotion:'happy'},
    {choice:'Nach der Partie?',text:'Die Rosen am Teich brauchen heute noch Wasser.',emotion:'neutral'}
  ]:[
    {choice:'Wo spielt ihr im Winter?',text:'Schach im Lesesaal. Das Brett ist aus Stoff, die Figuren passen in eine Jackentasche.',emotion:'happy'},
    {choice:'Wie schaffst du das?',text:'Mit einer ruhigen Hand und dem Glück, dass niemand in dem Moment eine Frage stellt.',emotion:'neutral'}
  ]};
  if(actor.id==='k7')return {name:'K-7',replies:unitLines.map(([choice,text],i)=>({
    choice,text,emotion:['happy','neutral','confused','love','happy'][i]
  }))};
  if(actor.id==='pass-kira')return {name,replies:[
    {choice:'Wie geht es weiter?',text:fieldLines.next,emotion:'happy'}
  ]};
  if(actor.id==='flight-kira'){
    const replies=[{choice:'Wo darf ich landen?',text:fieldLines.helicopter,emotion:'neutral'}];
    if(state.profession?.stormDone){
      replies.unshift({choice:'Und der Südhof?',text:state.rating==='brutal'?fieldLines.strike:fieldLines.rescue,emotion:'happy'});
      replies.push({choice:'Hast du noch Arbeit?',text:fieldLines.next,emotion:'happy'});
    }
    return {name,replies};
  }
  if(actor.storyActor && actor.id==='licht-noa')return {name:'Noa',replies:[
    {choice:'Was machst du am Osttor?',text:'Ich fliege Rettung. Hier höre ich den Funk vom Gipfel.',emotion:'happy'},
    {choice:'Wie finde ich mich zurecht?',text:'Die Nadel aus Licht steht im Kronenviertel. Im Norden liegen die Kirschgärten, im Süden der Kupferring.',emotion:'happy'},
    {choice:'Was machst du nach Dienstschluss?',text:state.night?
      'Gleich höre ich Ivo am Parkrand zu. Seine Geige trägt bis aufs Wasser.':
      'Ich spiele manchmal mit Nola am südlichen Parkrand. Frag sie nach «Salzwind».',emotion:'love'}
  ]};
  if (actor.storyActor && actor.id === 'singer') {
    const songs = state.careers?.history.family?.length || 0;
    const concert = state.film?.chosen === 'care';
    return { name, replies: [
      { choice: 'Wie geht es dir?', text: songs === 3 ? 'Ich soll morgen wieder singen. Samira wünscht sich sogar die zweite Strophe.' :
        concert ? 'Ich singe für die Nachtschicht. Die Akustik im Hof ist fantastisch!' : 'Ein bisschen müde. Setz dich noch kurz zu mir.', emotion: 'love' },
      { choice: songs ? 'Singst du mir etwas vor?' : 'Und die Schallplatten?', text: songs === 3 ?
        (state.careers.history.family[2] ? 'Nur für dich. Genau wie damals bei unserem Tanz zu zweit.' : 'Der ganze Hof kennt jetzt den Refrain. Sogar der Hund.') :
        songs ? 'Die Nadel knistert, die Möwe lacht … die zweite Zeile fällt mir wieder ein.' :
        concert ? 'Eine fehlt mir noch. Schau auf dem Handy unter Karriere nach «Maras B-Seite».' : 'Ich hätte die gelbe behalten sollen. Die mit dem Kaffeefleck.', emotion: 'happy' },
      concert ? {choice:'Maras B-Seite · '+songs+'/3',text:[
        'Such die gelbe Hülle mit dem Kaffeering. Du findest «Maras B-Seite» im Karriere-Menü.',
        'Basil wartet im Museum. Frag ihn mal, ob sein Plattenspieler noch läuft.',
        'Die Nachtschicht hat zwanzig Minuten Pause. Schaffen wir einen Walzer?',
        'Die erste Runde Walzer hab ich geschafft. Danke, dass du immer noch vorbeikommst.'
      ][Math.min(songs,3)],emotion:'love'} :
      { choice: 'Was soll ich mitbringen?', text: 'Dich. Aber wenn du am Kiosk vorbeikommst, nimm eine Zeitung mit.', emotion: 'love' }
    ] };
  }
  if (actor.storyActor && actor.id === 'dealer') return { name, replies: [
    { choice: 'Wo kann ich gut verdienen?', text: 'Am Kai wartet ein Kran auf dich. Stapel die Fracht auf die markierten Flächen.', emotion: 'happy' },
    { choice: 'Was hast du da?', text: 'Waffen und Munition. Die Garantie endet mit dem ersten Knall.', emotion: 'happy' },
    { choice: 'Kennen wir uns?', text: state.film?.chosen === 'care' ? 'Du wohnst an der Marktgasse, oder? Sag Mara, ich hab ihre Platte noch.' : 'In diesem Laden kennt niemand jemanden. Ausser an Geburtstagen.', emotion: 'confused' }
  ] };
  if (actor.storyActor && actor.id === 'banker' && state.film?.exitRoute) return {name,replies:[
    {choice:'Wie geht es dir?',text:state.film.blast?'Der Alarm ist längst aus. Den Knall höre ich immer noch.':
      !state.film.bloodless?'Bei jedem lauten Geräusch zucke ich zusammen.':state.film.pushed?'Die Schulter tut noch weh. Lass mir bitte Platz.':'Ich verstehe es immer noch nicht. Ausgerechnet du.',emotion:'afraid'},
    {choice:'Was hast du gemeldet?',text:state.film.exitRoute==='service'?'Die grüne Tür fiel ins Schloss. Ich habe die Westgasse gemeldet.':'Du bist direkt an mir vorbei zur Glastür. Ich habe der Polizei die Wahrheit gesagt.',emotion:'confused'},
    {choice:'Es tut mir leid.',text:'Ich brauche Zeit. Wenn ich so weit bin, treffen wir uns am alten Modellschiff.',emotion:'surprised'}
  ]};
  if (actor.storyActor && actor.id === 'banker') return { name, replies: [
    { choice: 'Was machst du nach Feierabend?', text: 'Ins Museum gehen. Das Modellschiff ist so ziemlich das Einzige, was hier nicht auf Kredit schwimmt.', emotion: 'happy' },
    { choice: 'Ist das Glas sicher?', text: 'Die Scheibe schon. Mein Ruhepuls ist eine andere Geschichte.', emotion: 'confused' },
    { choice: 'Wie lange noch bis Feierabend?', text: 'Bis die Kasse stimmt. Heute könnte es ziemlich spät werden.', emotion: 'surprised' }
  ] };
  if (actor.guard && actor.kind === 'dog') return { name, replies: [
    { choice: 'Körpersprache lesen', text: 'Die Ohren liegen an. Der Wachhund knurrt und stellt sich vor die Einfahrt.', emotion: 'angry' },
    { choice: 'Auf Abstand gehen', text: 'Geh ein paar Schritte zurück. Der Hund bleibt bei seinem Revier.', emotion: 'confused' },
  ] };
  if (animal && actor.adopted) return { name, replies: [
    { choice: 'Rufen', text: name + ' spitzt die Ohren und dreht sich zu dir um.', emotion: 'love' },
    { choice: 'Was riechst du?', text: 'Schau im Handy unter Freunde und Haustier nach der nächsten Fährte.', emotion: 'happy' },
  ] };
  if (animal && actor.stray) return { name, replies: [
    { choice: 'Langsam die Hand anbieten', text: name + ' schnuppert kurz und kommt näher.', emotion: 'love', gesture:'first-sniff' },
    { choice: 'Halsband ansehen', text: 'Am Halsband hängt ein Zettel vom Tierheim. ' + name + ' sucht ein Zuhause.', emotion: 'happy', gesture:'collar' },
  ] };
  if (animal) return { name, replies: [
    { choice: animal[0], text: animal[1], emotion: 'love' },
    { choice: 'Abstand halten', text: animal[2], emotion: 'happy' },
  ] };
  if (actor.kind === 'child' && actor.housemate) return { name, replies: [
    { choice: 'Was liest du?', text: 'Eine Detektivgeschichte. Der Hund weiss schon seit Seite drei, wer es war.', emotion: 'happy' },
    { choice: 'Was habt ihr heute gemacht?', text: 'Wir waren zusammen draussen. Jetzt bin ich zu Hause bei ' +
      (actor.relative || 'meiner Familie') + '.', emotion: 'happy' },
  ] };
  if (actor.kind === 'child') return { name, replies: [
    { choice: 'Winken', text: 'Hoi! Ich bin mit ' + (actor.relative || 'meiner Familie') + ' hier.', emotion: 'happy' },
    { choice: 'Was spielt ihr?', text: ({ 'play-child': 'Wir suchen den Ball hinter der Rutsche!', 'sand-child': 'Wir lassen Drachen steigen.',
      'court-child': 'Wer zuerst drei Körbe schafft, gewinnt!', 'green-child': 'Wir zählen die Spatzen im Garten.',
      'guest-jori': 'Oma und ich suchen Buchstaben. Die Schaukel sieht von der Seite aus wie ein A!' })[actor.id] || 'Verstecken!', emotion: 'happy' },
    ...(actor.task ? [{ choice: 'Wohin geht ihr?', text: actor.task + '. Wir warten an jeder Ecke aufeinander.', emotion: 'happy' }] : []),
  ] };
  const activities = state.activities;
  const rain = state.weather === 'rain', late = state.night || state.hour >= 20 || state.hour < 6;
  const work = occupationQuestion(actor);
  const personal = personalReply(state, actor);
  const witness = witnessReply(actor, state);
  if(actor.trail){
    const {question,story,next}=actor.trail;
    return {name:actor.name,replies:[...(witness?[witness]:[]),
      {choice:question,text:story,emotion:'happy'},
      {choice:'Weg zum nächsten Schild?',text:next.name,street:'trail'},
      ...(personal?[personal]:[])]};
  }
  if(actor.duty)return {name:actor.name,replies:[...(witness?[witness]:[]),
    ...shiftLines(actor,state,returning),...(personal?[personal]:[])]};
  const canal = canalQuestion(state, actor);
  if (canal) {
    const wary = actor.crew && crewWary(state);
    const local = {
      rika: 'Wir waren die Gang aus der Werfthalle. Als die Halle dichtmachte, blieben wir im Kanalhof. Die Leute vergessen unsere alten Geschäfte nicht.',
      jaro: 'Mein Bruder wollte, dass ich den Hof verlasse. Aber wer fährt dann die Boxen zum Hoffest?',
      zora: 'Rika hat mich nach meinem ersten Set aufgenommen. Damals mussten wir uns den Strom noch bei Dil leihen.',
      dil: 'Ich habe hier gewohnt, als die Werft noch drei Schichten hatte. Jetzt spielen die Kanalfüchse meine alten Lieder.',
    };
    return { name, replies: [
      ...(witness ? [witness] : []), canal,
      { choice: 'Wie bist du hier gelandet?', text: local[actor.id], emotion: 'confused' },
      ...(!wary ? [work] : []), ...(personal && !wary ? [personal] : []),
    ] };
  }
  if(actor.usher)return {name,replies:[
    ...(witness?[witness]:[]),
    actor.lichtHost?work:{choice:'Was läuft hier?',text:'Spring und ein Kurzfilm mit einem Lama. Neu ist der Stummfilm «Das Eilpaket». Setz dich hin, dann kannst du den Film wechseln.',emotion:'happy'},
    {choice:'Wo ist noch Platz?',text:rain?'Bei dem Regen kommen alle ins Kino. Schau am Mittelgang.':
      late?'Die letzte Reihe ist nachts schön ruhig.':'Gleich rechts und links vom Gang sind noch Plätze frei.',emotion:'happy'},
    {choice:'Muss ich von vorne anfangen?',text:'Nein. Wir merken uns bei jedem Film, wo du warst.',emotion:'neutral'},
  ]};
  if(actor.roomKind==='cinema'&&actor.seatId){
    const spring=actor.variant%2===0;
    return {name,replies:[
      ...(witness?[witness]:[]),
      {choice:'Welchen Film empfiehlst du?',text:spring?'Spring. Warte, bis der ganze Wald aufwacht.':'Das Lama. Zweieinhalb Minuten und ich lach jedes Mal.',emotion:'happy'},
      {choice:'Ist hier noch frei?',text:spring?'Gleich am Mittelgang. Da ist auch die Sicht gut.':'Die leeren Sessel sind frei. Aber lass mir mein Popcorn.',emotion:'neutral'},
      ...(personal?[personal]:[]),
    ]};
  }
  if (actor.reception) {
    const own = !actor.office && state.apartments?.includes(actor.interior);
    const first = actor.office ? 'Büro 101' : 'Wohnung 101';
    return { name, replies: [
      ...(witness ? [witness] : []),
      { choice: own ? 'Wie komme ich zu mir?' : 'Wo finde ich ' + first + '?',
        text: own ? 'Wohnung 101. Wähle am Empfang «Zu mir».' :
          'Geh rechts die Treppe hoch. Im ersten Stock ist ' + first + ' die erste der drei Türen.', emotion: 'happy' },
      { choice: 'Wie viele Etagen gibt es?', text: 'Über dem Empfang liegen ' + actor.floors + ' Etagen. Auf jeder gibt es drei ' +
        (actor.office ? 'Büros.' : 'Wohnungen.'), emotion: 'happy' },
      work,
    ] };
  }
  if (actor.venue) {
    const visiting = actor.role === 'Besuch';
    const story = actor.id === 'guest-b:land:grat:1-0' ? 'Mein Vater hat jeden Morgen vom Schiefergrat aus die Sonne gemalt. Daher der Name Villa Morgenrot.' :
      actor.rural === 'villa' ? 'Unser Haus war früher ein Treffpunkt für die Maler der Insel.' :
      actor.rural === 'lodge' ? 'Aus dem Fenster sehe ich, wann die letzte Gruppe vom Berg zurückkommt.' :
      actor.rural === 'cottage' ? 'Der Honig von den Obstbäumen ist jedes Jahr als Erstes ausverkauft.' :
      actor.rural === 'terrace' ? 'In der ganzen Häuserzeile sammeln wir Papier für den nächsten Druck.' :
      actor.role === 'Buchhändlerin' ? 'Im Fenster steht heute der erste Stadtplan der Marktgasse.' :
      actor.role === 'Modedesignerin' ? 'Rio braucht noch eine Bühnenjacke für das Hoffest im Kanalhof.' :
      indoorStories[actor.roomKind]?.[Number(visiting)] ?? 'Mein Lieblingsplatz hier ist gleich am Fenster.';
    const plans = visiting ? ['Ich warte lieber, bis der Regen nachlässt.', 'Ich wollte nur kurz vorbeischauen. Jetzt ist es schon dunkel.', 'Ich lasse mir heute Zeit für den Heimweg.']
      : actor.kind === 'worker' ? ['Ich hoffe, die Schuhe sind bis zum Schichtende trocken.', 'Nachts höre ich jeden Schritt vor der Tür.', 'In der Pause gehe ich gern eine Runde ums Haus.']
        : ['Bei Regen lese ich am liebsten zu Hause.', 'Wenn es ruhig wird, schreibe ich meiner Schwester.', 'Ich will noch auf den Markt, bevor ich koche.'];
    if (actor.intruder && !actor.welcomes) return { name, replies: [
      { choice: 'Bin ich hier falsch?', text: actor.housemate ? 'Ich bin gerade nach Hause gekommen. Hat dich jemand eingeladen?' :
        visiting ? 'Ich bin hier nur zu Besuch. Woher hast du den Schlüssel?' :
        'Wer bist du? Das ist meine Wohnung! Ich war gerade beschäftigt.', emotion: 'afraid' },
      { choice: 'Entschuldigung, falsche Tür.', text: rain ? 'Draussen regnet es, ich weiss. Bitte warte im Treppenhaus.' :
        late ? 'Um diese Uhrzeit? Bitte geh jetzt. Du hast mich zu Tode erschreckt.' : 'Dann schliess bitte die Tür, wenn du rausgehst.', emotion: 'confused' },
      { choice: 'Was habe ich unterbrochen?', text: (actor.task ? actor.task + '.' : story) + ' Und jetzt brauche ich einen Moment für mich.', emotion: 'afraid' },
      ...(actor.rural ? [{ choice: 'Wem gehört das Haus?', text: 'Mir. ' + story + ' Bitte warte jetzt draussen.', emotion: 'confused' }] : []),
    ] };
    return { name, replies: [
      ...(witness ? [witness] : []),
      ...(['clinic','coach'].includes(actor.lichtHost?.service)?[hostAction(actor)]:[]),
      { choice: visiting ? 'Was führt dich her?' : 'Was machst du gerade?', text:
        (returning?'Du bist wieder da! ':'') + (actor.task ? actor.task + '.' : story), emotion: greetingMood },
      { choice: 'Was hast du noch vor?', text: plans[rain ? 0 : late ? 1 : 2], emotion: late?'tired':'neutral' },
      work,
      ...(actor.task ? [{choice:'Was gibt es hier zu entdecken?',text:story,emotion:'neutral'}] : []),
      ...(personal ? [personal] : []),
    ] };
  }
  let greeting = record?.[1] || workday[actor.role] || localLines[index % localLines.length];
  let tip = record?.[2] || 'Probier eine Lieferung, einen Fotospaziergang oder eine Runde am Nordring.';
  if (actor.family && actor.relative) greeting = actor.relative + ' und ich spielen zusammen. Ich liege schon wieder hinten.';
  if (actor.id === 'baker') greeting = returning ? 'Dein Birnenbrot ist frisch aus dem Ofen!' :
    'Mabel. Ich backe Birnenbrot. Die Mehlspuren? Auch von mir.';
  const story = actor.errandLines || actor.id?.startsWith('guest-') && guestStories[actor.id.slice(6)];
  if (story) {
    greeting = story[Number(!!returning)];
    if (actor.schoolRun && state.hour < 9) greeting = 'Jori und ich gehen zusammen zur Schule. Wir haben noch Zeit für die Schaukel.';
    tip = actor.partner ? 'Wir treffen uns hier auf dem Trottoir und gehen gemeinsam weiter.'
      : rain ? 'Ich suche gleich ein trockenes Plätzchen.' : neighbourhoodTip(actor);
  }
  if (actor.kind === 'police') {
    greeting = 'Bleib bitte stehen. Wir müssen klären, was passiert ist.';
    tip = 'Lass die Fahrbahn frei und halte Abstand zu den Autos.';
  }
  if (returning && key === 'toni') greeting = 'Ari will Revanche. Die weissen Deckel liegen bereit.';
  if (returning && key === 'rosa') greeting = 'Neue Tasche aus Stoffresten! Endlich finde ich die Schere wieder.';
  if (key === 'toni' && actor.pose === 'sleep') greeting = 'Psst. Ich schlafe heute hier draussen. Morgen um zehn bin ich wieder am Brett.';
  const matches = state.journal?.matches?.[actor.id]?.wins || 0;
  if (actor.id === 'toni' && matches) greeting = matches >= 3 ?
    'Ari hat deine drei Partien nachgespielt. Jetzt tüftelt er selbst an einer Aufgabe für unseren Schachabend.' :
    'Ich habe dein Matt gestern auf dem Tuch liegen lassen. Drei Leute sind stehen geblieben, um den Zug zu suchen.';
  if (actor.id === 'rosa' && matches) greeting = matches >= 3 ?
    'An der Bahnhofsuhr hängt jetzt unser erster Quilt. Den türkisfarbenen Flicken hat ein Lokführer beigesteuert.' :
    'Eine Schülerin hat dein Muster auf dem Rucksack gesehen. Jetzt nähen wir es zusammen auf ihre Jacke.';
  if (returning && key === 'ari') greeting = 'Gegen Toni spiele ich Weiss. Achtung, seine Bauern!';
  if (key === 'sofia' && state.luLead === 2) greeting = 'Lu hat sich gemeldet. Heute heizen wir den Ofen zusammen vor!';
  if (key === 'imani' && state.cameraJob === 3) tip = 'Dank dir habe ich die Sommerbilder wieder. Esra sucht noch Motive für die Fotowand.';
  if (key === 'esra' && state.photoJob === 2) tip = 'Deine drei Fotos hängen jetzt ganz vorne. Wir könnten zusammen am Quartierführer arbeiten.';
  if (key === 'mina') tip = filmStory[activities?.chapter ?? 0] || tip;
  if (key === 'taro' && activities?.chapter >= 3) greeting = 'Der Film ist endlich wieder ganz. Ich hätte das viel früher erzählen sollen.';
  if (key === 'eda' && activities?.counts?.walk) greeting = 'Miso hat dich sofort erkannt. Geht ihr heute wieder zusammen los?';
  const weather = rain ? 'Bei dem Regen stelle ich mich am liebsten am Bahnhof unter.'
    : late ? 'Abends sieht man vom Nordhang die Lichter am Hafen.' : localLines[(index + 2) % localLines.length];
  return {
    name,
    replies: [
      ...(witness ? [witness] : []),
      { choice: actor.role ? 'Wie läuft es bei dir?' : 'Wie geht es dir?', text: (returning && greetingMood==='happy' ? 'Hoi! ' : '') + greeting, emotion:greetingMood },
      { choice: 'Was gibt es hier zu tun?', text: tip, emotion: 'neutral' },
      work,
      ...(personal ? [personal] : []),
      ...(actor.task ? [{ choice: 'Wohin bist du unterwegs?', text: actor.task + '.', emotion: 'happy' }] : []),
      { choice: 'Welchen Ort magst du?', text: record?.[3] || weather, emotion: 'love' }
    ]
  };
}

function neighbourhoodTip(actor) {
  if (actor.homeX < -125 && actor.homeZ < 100) return 'Rika von den Kanalfüchsen wartet im Durchgang zwischen der Kanalstrasse 9 und 10.';
  if (actor.homeZ < 11 && actor.homeX > 25 && actor.homeX < 95)
    return 'Bücher bei Fina, Jacken bei Kim. Beide Läden haben einen eigenen Eingang neben der Haustür.';
  if (actor.schoolRun) return 'Hinter den Schaukeln gibt es eine Rutsche.';
  if (actor.homeZ > 360) return 'Vom Restaurant kommst du am Bahnhof vorbei bis zum Park am Weiher.';
  if (actor.homeX > 60) return 'Schau beim Café vorbei, bevor du zum Marina Center gehst.';
  return 'Am Südtor gibt es einen Garten mit einem Brunnen. Dort ist es ruhig.';
}

// Segment versus rectangle using the separating axes of the two shapes.
function blocked(a, b, box) {
  const dx = b.x - a.x, dz = b.z - a.z;
  const x = a.x + b.x - 2 * box.x, z = a.z + b.z - 2 * box.z;
  return Math.abs(x) < box.w + Math.abs(dx) && Math.abs(z) < box.d + Math.abs(dz)
    && Math.abs(dx * z - dz * x) < Math.abs(dx) * box.d + Math.abs(dz) * box.w;
}

export function separated(state, actor) {
  if (state.interior) {
    const room = roomFor(state);
    return room?.fixtures.some(f => f.id !== state.seat?.id && f.id !== actor.reception && f.id !== actor.seatId && blocked(state, actor, f));
  }
  for (let i = Math.floor(Math.min(state.x, actor.x) / BLOCK); i <= Math.floor(Math.max(state.x, actor.x) / BLOCK); i++) {
    for (let j = Math.floor(Math.min(state.z, actor.z) / BLOCK); j <= Math.floor(Math.max(state.z, actor.z) / BLOCK); j++) {
      for (const b of buildingsFor(i, j)) if (blocked(state, actor, b)) return true;
    }
  }
  return false;
}

export function canTalkTo(state, actor) {
  if(actor?.beast)return false;
  if(actor && state.stars && officer(actor) &&
      (state.police?.hidden || !state.police?.interview || actor!==state.police.officer))return false;
  if(state.unit==='tunnel'&&actor?.id==='cell-liv')return false;
  return !!actor && !state.inCar && !state.onRoof && !(state.altitude > 1) && !!actor.visible && !!actor.id &&
    actor.pose !== 'down' && (actor.pose !== 'patient' || actor.id==='patient' && actor.storyActor) &&
    !(state.down?.[actor.id]?.until > state.time) &&
    sameSpace(state, actor) &&
    (state.x - actor.x) ** 2 + (state.z - actor.z) ** 2 < 16 && !separated(state, actor);
}

export function beginConversation(state, actor, reply) {
  if (!canTalkTo(state, actor)) return false;
  if (actor.pose!=='patient') startTalking(state, actor);
  if(actor.stray&&!actor.adopted&&actor.animal&&(reply?.gesture==='first-sniff'||reply?.gesture==='collar'))
    cut(state,reply.gesture,actor);
  return true;
}

export function takeStreetTurn(s,a,action){
  if(!a?.adult || (s.interior?!a.lichtHost:!a.duty&&!a.trail) || s.talkTarget!==a || !s.neighbours || !canTalkTo(s,a) ||
    s.customCast || s.jail || s.arrest || s.onTrain || s.busRide || a.fleeUntil>s.time ||
    a.resistUntil>s.time || keepsDistance(s,a))return null;
  if(s.stars)return {text:'Lass uns weiterreden, wenn die Polizei weg ist.',emotion:'afraid'};
  if(a.trail && s.journal){
    const {id,name,x,z}=a.trail.next;
    if(action==='trail')return {text:'Von hier geht es weiter zum Wegschild bei '+name+'.',
      options:[['trail-pin',s.journal.waypoint?'Wegpunkt ersetzen':'Auf Karte markieren']]};
    if(action!=='trail-pin')return null;
    s.journal.waypoint={id,name,label:name,x,z};
    s.saveDue=true;
    return {text:name+' ist jetzt auf deiner Karte markiert. Gute Tour!',emotion:'happy'};
  }
  const outcome=playStreetAction(s,a,action);
  if(outcome)s.saveDue=true;
  return outcome;
}

export function canRob(state, actor) {
  return canTalkTo(state, actor) && eligibleVictim(state, actor);
}

export function robPerson(state, actor, food=false) {
  return canRob(state, actor) ? resolveRobbery(state, actor, food) : null;
}

export function nearbyPerson(state, environment, bearing = state.heading || 0) {
  let best = null, score = Infinity;
  const sin = Math.sin(bearing), cos = Math.cos(bearing);
  for (const actor of environment) {
    if (!canTalkTo(state, actor)) continue;
    // A passer-by just behind the camera should not steal the conversation
    // from a person we are approaching. Still allow a lone person behind us.
    const dx = actor.x - state.x, dz = actor.z - state.z;
    const d = Math.hypot(dx, dz);
    const next = d + (d - dx * sin - dz * cos) / Math.max(1, d);
    if (next >= score) continue;
    best = actor;
    score = next;
  }
  return best;
}

export function pickUpCash(state) {
  const drops=state.cashDrops;
  if(drops?.length) for(let i=drops.length-1;i>=0;i--) {
    if(drops[i].until<=state.time || state.detained || state.jail || state.rating!=='brutal') drops.splice(i,1);
  }
  if (state.inCar || state.busRide || state.onTrain || state.interior || state.onRoof || state.climb || !Array.isArray(state.collectedCash)) return null;
  if (drops?.length && !state.swimming && !(state.altitude>1)) {
    const index=drops.findIndex(item=>item.ready<=state.time && Math.hypot(state.x-item.x,state.z-item.z)<1.4 &&
      !separated(state,item));
    if(index!==-1){
      const [drop]=drops.splice(index,1);
      state.money+=drop.amount;
      cycle(state,'wallets',['loose-cash','late-fee'],drop);
      return drop.amount;
    }
  }
  const spot = cashSpots.find(item => !state.collectedCash.includes(item.id) && Math.hypot(state.x - item.x, state.z - item.z) < 1.8);
  if (!spot) return null;
  state.collectedCash.push(spot.id);
  state.money += spot.amount;
  cut(state,'found-money',spot);
  return spot.amount;
}
