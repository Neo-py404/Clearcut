// Keep voices consistent through a change of job, clothing or location.
// These are casting IDs, independent of local device voice names.
export const voiceSamples=[
  ['Milo','Sieben Dollar. Mehr ist nicht da.','Kurier'],
  ['Mara','Die Nadel knistert, die Möwe lacht … die zweite Zeile fällt mir wieder ein.','Sängerin'],
  ['Juri','Einspruch? Klar. Kostet 180 Dollar.','Stadtbank'],
  ['Kira','Für die Miete. Versprochen.','Werkstatt West'],
  ['Nela','Essen, Werkzeug und ein paar Dinge mit sehr kurzer Garantie. Vorn am Tresen liegt die Liste.','Nachtmarkt'],
  ['Tobi','Ich bleib dran. Zehn Sekunden vor der Streife melde ich mich. Die Westtür ist hinten im Personalgang.','Fahrlehrer'],
  ['Sofia','Seit Lu weg ist, heize ich den Ofen selbst vor.','Pizzeria'],
  ['Mabel','Mabel. Ich backe Birnenbrot. Die Mehlspuren? Auch von mir.','Bäckerei'],
  ['Leitstelle','Dreizehn, bitte kommen.','Funk'],
  ['Rosi','Der Leiter persönlich.','Trakt B'],
  ['Polizei','Polizei! Machen Sie auf!','Streife'],
  ['Kenan','Zweimal läuten.','Hafen'],
  ['Nico','Ich kenne jede Rampe am Kai. Die kurzen Wege sind die hässlichen.','Kurier'],
  ['K-7','Ich habe zwei Herzen. Eins aus Titan. Das andere war im Angebot.','Servicetechniker'],
  ['Enna','Um Punkt zwölf schaut die ganze Stadt zu.','Radio Nachtbus'],
  ['Frau Frei','Wer entdeckt die alte Hafenbahn?','Schule'],
  ['Esra','Ich fotografiere die Ecken, an denen alle vorbeigehen.','Fotografin'],
  ['Elif','Die Bank am Kanal. Da kann ich lesen, bis die Lichter angehen.','Post'],
  ['Jo','Einmal bis zum Nordhang und zurück reicht mir heute auch.','Sport'],
  ['Taro','In der alten Werft riecht es immer noch nach Holz und Maschinenöl.','Flohmarkt'],
  ['Tom','Einsteigen. Vorsicht mit dem Kopf.','Streife'],
  ['Rettung','Die Trage ist frei. Wir bringen dich ins Spital Westkai.','Sanitäter']
];

const roles=new Map();
for(const [id,aliases] of Object.entries({
  milo:['Ich','Du','Wegweiser'],mina:['Mina'],mara:['Mara'],town1:['Vera','Hausverwaltung'],juri:['Juri','Schalter'],
  kira:['Kira','Kira & Tobi'],nela:['Nela'],tobi:['Tobi'],sofia:['Sofia'],mabel:['Mabel'],
  desk:['Leitstelle','Notruf','Durchsage'],rosi:['Rosi','Rosie'],teacher:['Frau Frei','Frau Aebi'],
  police:['Polizei','Streife','Funk','Zoll','Levin'],kenan:['Kenan','Auktion','Zugchef'],
  nico:['Nico'],unit:['K-7','K7'],host:['Enna','Dana','Linie 0','Nachtbus'],rescue:['Rettung','Sanitäter'],
  guard:['Wärter','Wache','Justiz','Tom']
}))for(const name of aliases)roles.set(name.toLowerCase(),id);
const women=new Set(('Ada Amélie Ariane Avani Ayla Cara Derya Dina Eda Elif Elna Esra Finnja Frau Imani Ines Jana Jasmin Jule Lara Lale Leyla Liv Lina Livia Lu Luzia Mabel Maraike Mira Nea Nola Pia Rita Rio Rosa Samira Saskia Sila Sima Tessa Vera Yara Yuki Zora Zuri').toLowerCase().split(' '));
const men=new Set(('Ari Aron Armin Basil Bo Carl Cem Dario Elias Eren Erik Fabi Finn Florian Gabriel Ivo Jo Kian Lev Levin Lio Livio Maxim Mika Milo Nuri Oli Oskar Paco Rafi Remy Robin Sandro Silvan Sinan Taro Till Toni Yunus').toLowerCase().split(' '));
for(const name of 'Leonie Ela Ida Hanna Iva Belle Dil Nora Rima Romy Anja Ruth Rahel Noor Jori'.toLowerCase().split(' '))women.add(name);
for(const name of 'Hugo Miro Carlos Felix'.toLowerCase().split(' '))men.add(name);
const extras=['town1','town2','town3','town4'];
// Contacts are addressed by their full name. A neighbour with the same
// first name (for example Soraya M.) keeps her original voice.
const contacts=new Map([['ravi','ravi'],['jutta','jutta'],['linh','linh'],['basil','basil'],['soraya','soraya'],
  ['enno','town4'],['mette','town1']]);
export function voiceHash(value){
  let h=2166136261;
  for(let i=0;i<value.length;i++)h=Math.imul(h^value.charCodeAt(i),16777619);
  return (h>>>0).toString(36);
}
export function castFor(speaker='',person=''){
  const name=String(speaker||'').split(/\s*[·|]\s*/,1)[0].trim().toLowerCase();
  if(person==='k7')return 'unit';
  if(person==='singer')return 'mara';
  if(person==='landlord')return 'town1';
  if(person==='banker')return 'juri';
  if(person==='dog-owner')return 'town3';
  if(person==='quay-office')return 'town2';
  if(person==='cinema')return 'town1';
  if(person==='guest-nela'||person==='guest-kira')return 'town2';
  if(name==='kaimauer'||name==='lio')return 'town3';
  if(contacts.has(name))return contacts.get(name);
  if(name==='bitkiosk')return castFor('Nuri');
  if(name==='leuchtfeuer')return castFor('Pia');
  if(roles.has(name))return roles.get(name);
  const first=name.split(/\s/)[0];
  // Ambient residents can share the player's name. Their stable IDs keep their cast.
  if(first==='milo'&&!person)return 'milo';
  if(roles.has(first))return roles.get(first);
  const v=parseInt(voiceHash(name||String(person)),36);
  if(women.has(first))return extras[v%2];
  if(men.has(first))return extras[2+v%2];
  return extras[v%extras.length];
}
export function lineText(text){
  return String(text??'').normalize('NFC').replace(/\s+/g,' ').trim();
}
export const lineKey=(id,text)=>voiceHash(id+'|'+lineText(text));

// Stop names and actions are independent recordings. Recombining only
// complete phrases keeps the downloadable audio small on random routes.
export function stopPhrases(task,postal=false){
  const label=task.label.replace(/[.!?]+$/,'')+'.';
  if(postal||!task.name)return [label];
  return ['Nächster Halt, '+task.name.replaceAll(' · ',', ')+'.',label];
}

// Juri reads the four digits from the current conversation, never from a file
// name or a saved profile. Repeated and leading zeroes remain independent cues.
export const numberWords='Null Eins Zwei Drei Vier Fünf Sechs Sieben Acht Neun'.split(' ');
export const bankIntro='Der Code ist';
export const bankEnd='Bitte lass die anderen gehen.';
export const unitLines=[
  ['Warum hast du zwei Herzen?',voiceSamples.find(([name])=>name==='K-7')[1]],
  ['Bist du ein Mensch?','Zur Hälfte. Mein Vater war Uhrmacher. Meine Mutter nennt mich immer noch ihren kleinen Wecker.'],
  ['Was hörst du gerade?','Deinen Puls. Die Tram. Und im dritten Stock streitet jemand mit einem Drucker. Der Drucker gewinnt.'],
  ['Was ist dein schönster Fehler?','Ich sollte die letzte Sprachnachricht löschen. Ich habe sie behalten. Da lacht meine Mutter.'],
  ['Was empfiehlst du mir?','Bei Sofia gibt es Pizza. Sag ihr, der Toaster vermisst sie. Sie weiss, was ich meine.']
];
export const technician={id:'k7',name:'K-7 · Servicetechniker',x:30.5,z:9.2,
  alias:'Roboter Robotermensch K7 Kybernetik Stimmen Pizzeria'};
