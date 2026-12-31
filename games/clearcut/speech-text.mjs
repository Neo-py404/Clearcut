// Keep original text in the journal and never inject user-provided HTML.
// Highlight at most two short anchors. Never crop a code, price or direction.
const emphasis=/(?:\$\d+|\b\d+ (?:Dollar|Sekunden|Minuten|Meter)\b|\b\d{1,3}(?:[.,]\d+)?\s?(?:m|km\/h)\b|\b(?:Vera|Spital|Mahnung|Sieben Dollar|Hundertachtzig|Kredit|Miete|Küchentisch|Juri|Stadtbank|Werkstatt West|Kanalstrasse 10|Marktgasse 17|Wohnung 101|Tresor(?:code)?|Schalter|Eingang|Schwarzmarkt|Nachtmarkt|Fahrschule|Pistole|Streife|Polizei|Rot|Grün|Feile|Schrank|Schlüssel|Bahnhof|Kira|Sofia|Pizzeria|Bündel|Personalgang|Westtür|Glastür|Verbandstasche|Garage|Kamera|Kino|Museum|Rucksack|Smartphone|Apotheke|Bühne|Konzert|Training|Dusche|Wasser|Essen|Tür|Code|Zeit|Bett|Tasche|drei Schritte|Schule|Schaltkasten|Brot|Hafen|Norden|Osten|Süden|Westen|links|rechts|geradeaus|Reihe|Flucht|Schüsse|Raub|Waffe|Fahrbahn|Werkstatt|Gym|Handy|Zu mir|Pizzaschicht|Freunde|Trinken|Blaulicht|Scheinwerfer|Kanalhof|Birnenbrot|Ofen|Erster Stock|über die Strasse)\b)/giu;

export function speechParts(text) {
  const pieces=[];
  let index=0, count=0;
  for(const match of text.matchAll(emphasis)) {
    if(match.index>index)pieces.push({text:text.slice(index,match.index)});
    pieces.push({text:match[0],strong:true});
    index=match.index+match[0].length;
    if(++count===2)break;
  }
  if(index<text.length)pieces.push({text:text.slice(index)});
  if(!count && text.length>11) {
    const word=Array.from(text.matchAll(/\p{Lu}\p{Ll}{3,}/gu)).find(m=>
      m.index>0 && !/^(?:Dann|Aber|Jetzt|Heute|Morgen|Bitte|Diese|Warte|Noch|Wenn|Deine|Mein|Meine|Dort)$/.test(m[0]));
    if(word)return [{text:text.slice(0,word.index)},{text:word[0],strong:true},
      {text:text.slice(word.index+word[0].length)}];
  }
  return pieces;
}

export function renderSpeech(element,text,prefix='') {
  const nodes=prefix?[prefix]:[];
  for(const p of speechParts(String(text??''))) {
    if(!p.strong){nodes.push(p.text);continue;}
    const mark=document.createElement('strong');
    mark.className='spoken-key';
    mark.textContent=p.text;
    nodes.push(mark);
  }
  element.replaceChildren(...nodes);
}

// The system reads the original subtitles. Prefer local German voices
// when exposed by the device. Keep an individual rhythm even with one voice.
const parts=[
  [/\b(Mina|Milo|Ich)\b/i,0,1.04,1.02],
  [/\b(Vera|Mara|Hausverwaltung)\b/i,1,.99,.88],
  [/\b(Juri|Schalter)\b/i,2,.94,1.08],
  [/\b(Kira|Enna|Nachtbus)\b/i,3,1.09,1.04],
  [/\b(Polizei|Streife|Wache|Wärter|Justiz)\b/i,2,.86,.98],
  [/\b(Leitstelle|Notruf|Rettung)\b/i,1,1.03,1.1],
  [/\b(Rosi|Rosie|Pia|Leuchtfeuer)\b/i,3,.97,.91],
  [/\b(Sofia|Nuri|Bitkiosk)\b/i,0,1.12,1.09],
  [/\b(Lio|Kaimauer|Kenan)\b/i,2,.92,.94]
];
export function reading(text,speaker='',tempo=1,windowSeconds=0,voices=[]){
  if(!text||/^\s*\[[^\]]+\]\s*$/.test(text))return null;
  const role=parts.find(([pattern])=>pattern.test(speaker));
  let key=0;
  for(const char of String(speaker))key=(key*31+char.charCodeAt(0))>>>0;
  const [,index,pitch,base]=role||[null,key,.94+(key%11)*.013,.95+(key%7)*.012];
  const german=voices.filter(v=>v.localService===true&&/^de(?:-|_|$)/i.test(v.lang))
    .sort((a,b)=>Number(/^de[-_]ch/i.test(b.lang))-Number(/^de[-_]ch/i.test(a.lang))||
      (a.name||'').localeCompare(b.name||''));
  const voice=german.length?german[index%german.length]:undefined;
  const duration=windowSeconds>0?Math.max(.7,windowSeconds-.14):0;
  const pace=duration?Math.min(1.2,text.length/(16.8*duration)):base;
  const urgent=/[!?]$/.test(text)?.043:0;
  const rate=Math.max(.76,Math.min(1.29,(Math.max(base,pace)+urgent)*tempo));
  return {voice,pitch,rate};
}
