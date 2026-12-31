// Outdoor workers use short pavements within a single block. The normal
// population controller still owns movement, fear, injuries and conversation.
import { BLOCK, buildingsFor, districtFor, districtNames, isCityFringe, isLand, isMilitary, isRoad, isRunway } from './map.mjs';
import { lichtBlock, lichtBlocks, lichtDistricts, lichtSurface } from './licht.mjs';
import { alpineSites, trailClear } from './alpen.mjs';
import {sampled,taste} from './park-entry.mjs';

// A stage has a stable location and a different musician on the late shift.
// A successful duet belongs to the venue, friendship belongs to the person.
export const stages=[
  {district:'tide',x:-500,z:10,place:'Park am Inselkai',instrument:'violin',title:'Salzwind',pattern:[0,1,1,0],
    pair:[['Nola Brand','Ich spiele, bis die Fähre anlegt. Mein Bruder schickt mir vom Deck immer den ersten Ton.'],
      ['Ivo Klee','Anfangs hat der Wind meine Noten ins Wasser getragen. Jetzt kenne ich jedes Stück auswendig.']]},
  {district:'spires',x:-641,z:10,place:'Nadel aus Licht',instrument:'guitar',title:'Wolkenfenster',pattern:[1,0,1,0,0],
    pair:[['Zita Mohr','Jeden Mittag öffnet sich da oben ein Fenster. Ich sehe nur eine Hand, die den Takt schlägt.'],
      ['Mads Rüegg','Alle wollen ganz nach oben. Ich mag den Klang hier unten zwischen den Türmen.']]},
  {district:'garden',x:-759,z:250,place:'Atelier 44',instrument:'violin',title:'Kirschregen',pattern:[1,1,0,0,1],
    pair:[['Emi Lang','Die Kinder malen beim Spielen Kreidespuren um meinen Koffer. Einmal war es ein ganzer Garten.'],
      ['Siro Blum','Wenn die letzte Tram weg ist, singt manchmal ein Vogel meinen Refrain zurück.']]},
  {district:'foundry',x:-741,z:-170,place:'Sägewerk 12',instrument:'drum',title:'Kupferfunken',pattern:[0,0,1,0,1,1],
    pair:[['Léon Kilian','Auf der anderen Seite der Halle übt mein Vater auf zwei leeren Fässern mit.'],
      ['Vera Stein','Den Rhythmus haben mir die Maschinen beigebracht. Die Nachtschicht hat den Refrain erfunden.']]}
];

// Portable stock only. No counter is required to buy from a walking seller.
const vendors={
  soup:['Suppenküche','cook','Ich bringe heisse Suppe zur Schichtübergabe','Suppe','food',3,46,
    'Unsere Kürbisse kommen von der anderen Seite des Kanals. Ein Löffel Ingwer hilft gegen den Wind.'],
  roll:['Bäckerei','handover','Ich verteile das erste Blech','Mohnbrötchen','food',2,32,
    'Wenn das Brot knistert, halte ich es ans Ohr. Meine Oma sagte immer, das sei der Applaus.'],
  fruit:['Obsthandel','collect','Ich trage die reifen Früchte zum Platz','Kirschen','food',2,29,
    'Im Frühling markieren wir den ersten blühenden Ast mit einer bunten Schleife.'],
  tea:['Teeküche','sip','Ich fülle die Thermoskannen auf','Minztee','drink',2,55,
    'Der Duft hängt den ganzen Abend im Mantel. Sogar die Katze läuft mir auf dem Heimweg nach.'],
  juice:['Saftbar','serve','Ich bringe die gekühlten Flaschen zu den Pendlern','Apfelschorle','drink',2,49,
    'Die erste Flasche teile ich mit der Frühschicht. Der Rest muss bis zur nächsten Lieferung reichen.'],
};

// A small job uses a request, two decisions and the response to a good one.
// The order of the choices varies per person rather than per frame.
const trades={
  clock:['Uhrendienst','tinker','Ich gleiche die Uhren an der Haltestelle ab','Die Bahnhofsuhr geht zwei Minuten vor. Was soll ich tun?',
    'Zwei Minuten zurück','Zwei Minuten vor','Jetzt erwischt hier niemand mehr die falsche Tram.'],
  letter:['Kurierdienst','deliver','Ich sortiere die Briefe nach Hausnummern','Ich trage erst die gerade Strassenseite aus. Welcher Brief gehört dazu?',
    'Haus 16','Haus 13','Danke! Den zweiten Umschlag nehme ich auf dem Rückweg mit.'],
  garden:['Gärtnerei','plant','Ich setze junge Bäume und sammle die leeren Töpfe ein','Die Kresse auf der hinteren Fensterbank wird ganz blass. Was fehlt ihr?',
    'Licht','Ein grösseres Schild','Sie kommt ans Fenster. Wenn sie grün ist, bringe ich dir ein paar Blätter.'],
  paint:['Schildermalerei','paint','Ich bessere alte Wegweiser aus','Ich brauche Grün für den Parkpfeil. Was mischen wir zum gelben Farbtopf?',
    'Blau','Rot','Das sieht man sogar vom anderen Ufer.'],
  photo:['Fotografie','camera','Ich sammle Bilder der alten Fassaden','Ich will das Spiegelbild der Häuser aufnehmen. Welches Motiv passt?',
    'Die ruhige Wasserfläche','Die raue Backsteinwand','Gut gesehen. Auf dem Bild stehen die Häuser jetzt Kopf.'],
  docks:['Lagerlogistik','lift','Ich prüfe die Lieferscheine am Kai','Die Lieferung umfasst zwölf Kisten. Sieben sind schon da. Wie viele fehlen?',
    'Fünf Kisten','Vier Kisten','Ich melde der zweiten Schicht, wie viel Platz sie freihalten soll.'],
  scrap:['Werkstatt','repair','Ich hole kaputte Velos ab','Wir haben drei alte Zweiräder und fünf brauchbare Räder. Wie viele fehlen noch?',
    'Ein Rad','Zwei Räder','Ein Ersatzrad habe ich noch im Lager. Damit sind alle wieder unterwegs.'],
  clean:['Stadtreinigung','sweep','Ich räume das Kopfsteinpflaster frei','Eine Glasflasche steht neben dem Papierstapel. Wohin damit?',
    'Zum Altglas','Zum Papier','So bleibt das Papier sauber und wir können beides verwerten.'],
  atlas:['Vermessung','survey','Ich zeichne die Wege der Nachtschicht ein','Oben auf dem Plan ist Norden. Wo zeichne ich den Sonnenaufgang ein?',
    'Rechts','Links','Danke, jetzt stimmt die Legende wieder.'],
  box:['Paketdienst','box','Ich suche den nächsten Hauseingang','Drei Päckchen für Haus 4, zwei für Haus 6. Wie viele sind das zusammen?',
    'Fünf','Sechs','Alle da. Die Thermoskanne gehört mir, die wäre fast mitgegangen.'],
  paper:['Buchhandel','read','Ich tausche Bücher mit den Wartenden','Ein Buch hat 80 Seiten. Ich bin bei der Hälfte. Auf welcher Seite bin ich?',
    'Seite 40','Seite 20','Danke, ich hatte beim Vorlesen das Lesezeichen verloren.'],
  chalk:['Plakatkunst','chalk','Ich zeichne Spielwege für die Kinder','Meine Spielfläche hat vier gleich lange Seiten und vier rechte Winkel. Was wird das?',
    'Ein Quadrat','Ein Dreieck','Fertig! Das wird das erste Feld für unser Hüpfspiel.']
};
const jobs={
  spires:['clock','letter','photo','paper'],tide:['docks','paint','photo','letter'],
  garden:['garden','paper','chalk','atlas'],foundry:['scrap','docks','box','paint'],
  docks:['box','docks','scrap','paint'],market:['letter','paper','box','clock'],
  coast:['paint','photo','atlas','docks'],heights:['atlas','garden','letter','photo']
};
const common=['paper','scrap','chalk','garden'];
const late=['clean','box','clock','letter'];
const food=['roll','tea','fruit','juice','soup'];
const first=['Nina','Ciro','Aras','Gaia','Bela','Luz','Irma','Fynn','Nesrin','Robin','Lou','Malik',
  'Samira','Reto','Dilan','Mona','Alma','Aiko','Bea','Milan','Anouk','Till','René','Helena','Nico','Loris',
  'Liv','Dario','Alex','Eli','Sven','Farah','Tom','Noura','Zoë','Jule','Matti','Sören','Tilda','Nicole'];
const last=['Kim','Suter','Graf','Melo','Ilic','Meier','Roth','Ríos','Bernasconi','Wang','Hauser','Erni',
  'Shah','Morel','Winter','Koch','Pinto','Hess','Perrin','Kuhn','Dahl','Hug','Oda','Rossi','Senn','Costa','Moser',
  'Khan','Sato','Soto','Ott','Gloor','Lim','Neri','Herzog','Clerc','Lüthi','Ziegler','Mayer','Paul'];

// Pairs by block, with a unique line of local history for the regulars.
const regulars={
  '-9/1':[['Deniz Abt','roll','Meine Mutter hat am Binnenmarkt mit einem Korb angefangen. Der Korb steht heute noch hier.'],
    ['Jonna Bach','soup','Die Markthalle gehört nach Feierabend den Leuten vom Putzdienst. Für sie koche ich die erste Runde.']],
  '-10/0':[['Salma Voss','paint','Heute male ich die Namen der Statisten genauso gross wie den der Hauptrolle.'],
    ['Finn Alder','tea','Beim letzten Vorhang sind alle heiser. Um diese Zeit verkaufe ich den meisten Tee.']],
  '-14/-4':[['Otto Merz','scrap','Mein erstes Velo am Kupferbogen hatte zwei verschieden grosse Räder. Das hat man gemerkt.'],
    ['Zeina Furrer','docks','Beim Kupferbogen gibt es nachts mehr Gabelstapler als Autos.']],
  '-14/3':[['Miro Cattin','fruit','Im Glashaus haben wir letztes Jahr eine weisse Kirsche gezogen.'],
    ['Ria Nguyen','garden','Das Glashaus speichert tagsüber Wärme. Nachts riecht es hier nach Sommer.']],
  '-12/6':[['Ida Vela','atlas','Vom Gipfel aus sehen die Kanäle aus wie drei Striche mit blauem Stift.'],
    ['Hadi Gmür','tea','Hier oben warten wir mit den letzten Leuten vom Berg auf die Tram.']],
  '-15/0':[['Joana Frei','juice','Im Salzfass wird jede neue Apfelsorte erst mal blind probiert.'],
    ['Daan Elmer','clean','Im Salzfass macht das letzte Licht immer der Koch aus. Ich sehe ihn von hier.']]
};

// First contact at notable addresses. For towers this is the lobby only,
// never the occupants of the individual flats or offices above it.
const venues={
  '-11:0:0':['Zuri Graf','Wie weit sieht man von oben?','Bei gutem Wetter bis zum Inselkai. Der Aufzug schafft es schneller als mein Kaffee kalt wird.'],
  '-12:1:0':['Romy Zahn','Wieso zwei Türme?','Wir haben das letzte Stockwerk doppelt geplant. Zum Glück hat es auch für zwei Aufzüge gereicht.'],
  '-13:1:0':['Felix May','Wann leuchtet der Helioturm?','Morgens wandert das Licht von Fenster zu Fenster. Stell dich zum Fotografieren auf die andere Kanalseite.'],
  '-12:-1:0':['Anya Vogt','Warum Atlas?','Beim Einzug haben alle ihren Heimatort auf einer Weltkarte markiert. Platz ist nur noch im Meer.'],
  '-11:-1:0':['Carlos Rey','Trefft ihr euch hier mittags?','Um zwölf fällt die Sonne genau über den Empfang. Dann haben wir sechs Minuten Mittagspause im Licht.'],
  '-10:5:0':['Céline Widmer','Wer kommt zuerst zum Frühstück?','Die erste Kanne ist für die Leute vom Sportforum. Wer zum Gipfel will, verschläft meistens.'],
  '-10:0:0':['Hugo Rossi','Was wird heute geprobt?','Am Lichtpult braucht es eine ruhige Hand. Beim Orchester musst du den Einsatz treffen.','games'],
  '-10:-2:0':['Lina Imhof','Welcher Automat ist der älteste?','Die Neonreparatur. Wir haben die defekten Schalter einfach zum Spiel erklärt.','games'],
  '-11:5:0':['Mara Bel','Was kann ich hier trainieren?','Hanteln steigern deine Kraft. Auf den Matten übst du Schrittkombis für höhere Sprünge.','coach'],
  '-10:-1:0':['Dr. Lima','Warum ist es hier so hell?','Durch die Oberlichter fällt selbst im Winter Sonne auf die Betten. Die Patientinnen haben dafür gesammelt.','clinic'],
  '-14:0:1':['Anja Kohl','Welcher Fall ist noch offen?','Zwei Kisten voller einzelner Handschuhe. Falls du ein passendes Paar findest, bist du eingestellt.','desk'],
  '-9:1:0':['Val Simon','Was lohnt sich am Binnenmarkt?','Deniz bringt morgens Mohnbrötchen. Abends kocht Jonna Kürbissuppe für die letzte Schicht.'],
  '-13:-3:0':['Erik Günt','Wer trommelt da draussen?','Léon und Vera wechseln sich ab. Jeder hier hat schon einmal zu ihrem Takt gearbeitet.'],
  '-14:-4:0':['Ruth Keller','Warum sammelt ihr alte Räder?','Wir geben den Kindern aus der Nachbarschaft ein Velo, sobald sie fahren können.'],
  '-11:-4:0':['Noé Haller','Was war früher hier?','Erst stand hier nur ein Turbinenrad. Das Büro haben wir später drum herum gebaut.'],
  '-12:6:0':['Noor Ali','Wie finde ich den Weg hinauf?','Folge dem Weg zur Gipfelstation. Vom Grat siehst du, wie schmal die Brücken unten sind.'],
  '-15:0:0':['Elio Frei','Was kommt ins Salzfass?','Nur die Zitronen. Den Namen hatten wir lange vor der ersten Speisekarte.'],
  '-14:3:0':['Leni Vogt','Was wächst im Glashaus?','Ria zieht weisse Kirschen. Wir versuchen schon den ganzen Sommer, Eis daraus zu machen.'],
  '-10:2:0':['Ari Costa','Warum duftet es bis zum Kanal?','Unser erster Ofen steht am offenen Fenster. Die Möwen kennen die Backzeiten inzwischen besser als ich.'],
  '-12:2:0':['Mika Baur','Wann ist die blaue Stunde?','Kurz bevor die Laternen angehen. Wir lassen dann das Licht aus und setzen alle ans Fenster.'],
  '-13:4:0':['Cara Huber','Wer zeichnet den Geigenkoffer?','Die Kinder vom Platz. Ich gebe ihnen jeden Morgen ein Stück Kreide mit.']
};
export function localHost(id){
  if(!id?.startsWith('b:licht:'))return null;
  const entry=venues[id.slice(8)];
  if(!entry)return null;
  const [name,choice,text,service]=entry;
  return {name,choice,text,service};
}
export function hostAction(a){
  const {service,choice,text}=a.lichtHost;
  if(service==='clinic')return {choice:'Behandlung',street:'clinic',text};
  if(service==='coach')return {choice:'Trainingsplan',street:'coach',text};
  return {choice,text,emotion:'happy'};
}

function activeNight(hour,seed){
  const start=6+seed%8*.2;
  return hour<start || hour>=start+12;
}

function onFoot(x,z,licht){
  return licht?lichtSurface(x,z)==='land':
    isLand(x,z) && !isRoad(x,z) && !isMilitary(x,z) && !isRunway(x,z);
}

// Keep the long edges free of tram junctions, door pads and planted corners.
// Canal banks are wider than the roads and use a second inset.
function lane(i,j,side,licht,seed,free){
  const vertical=side>1;
  for(const inset of licht?[8.5,11.45]:[7.5,8.5,11.45]){
    const offset=side%2?60-inset:inset;
    const at=n=>({x:i*BLOCK+(vertical?offset:n),z:j*BLOCK+(vertical?n:offset)});
    const stops=i===-5 && side===0?[34,41,49]:[19+seed%5,28+seed%6,42-seed%4];
    const path=stops.map(n=>[0,1,-1,2,-2].map(d=>at(n+d))
      .find(p=>onFoot(p.x,p.z,licht) && free(p)));
    if(path.every(Boolean))return path;
  }
  return null;
}

function makeShift(resident,slot,night){
  const {seed,area,district,code,side,stage,path,west}=slot;
  const shift=night?1:0;
  const special=stage?.pair[shift] || (!west && !side && regulars[code]?.[shift]);
  const sellers=!side && !west || west && seed%4===0;
  const options=sellers?(night?['soup','tea','roll']:food):night && side!==2?late:jobs[district]||common;
  const job=stage?null:special?.[1] || options[(seed+shift)%options.length];
  const detail=stage?['Strassenmusik',stage.instrument,'Ich spiele «'+stage.title+'»']:
    vendors[job]||trades[job];
  const part=stage?stage.district:code.replace('/',':')+':'+side;
  const id=(west?'kai:':'licht:')+part+(night?':night':':day');
  // Shuffle a distinct first/surname pair for each permanent address and
  // shift. Calling two regulars should not produce an ambiguous contact list.
  const serial=(slot.address+shift)*733+97;
  const name=special?.[0] || first[serial%first.length]+' '+last[Math.floor(serial/first.length)%last.length];
  const index=stage?1:(seed+shift)%path.length,p=path[index];
  const a=resident(id,name,'person',p.x,p.z,{
    role:detail[0],task:detail[2],act:detail[1],duty:{code,job,area,path,stage,night,side,seed,
      story:stage?special[1]:special?.[2]},post:index,direction:index===2?-1:1,heading:side===0?Math.PI:0
  });
  return a;
}

function blockSlots(i,j,existing,free){
  const city=lichtBlock(i,j);
  const west=!city;
  if(west && (i< -5 || i>7 || j< -7 || j>7 || isCityFringe(i,j) || j<=-6 && i>=0 ||
    !buildingsFor(i,j).length || Math.abs(i)+Math.abs(j)<2 && j<=0))return [];
  const seed=city?.seed ?? (i+7)*563+(j+10)*139;
  const district=city?.district || districtFor(i,j);
  const code=i+'/'+j,area=(city?lichtDistricts:districtNames)[district] || 'Westkai';
  const slots=[];
  const add=(side,path,stage,nightOnly=false)=>{
    const address=west?672+((i+5)*15+j+7)*4+(side===2?2:0):((i+16)*14+j+7)*6+side*2;
    if(path)slots.push({seed:seed+side*197,district,area,code,side,stage,path,nightOnly,west,address});
  };
  if(west){
    const x=i*BLOCK+30,z=j*BLOCK+8.5;
    const front=existing.filter(a=>a.adult && !a.commute && !a.trip && !a.family &&
      Math.abs(a.homeX-x)<19 && Math.abs(a.homeZ-z)<15);
    const allNight=front.some(a=>a.axis!=null && a.variant%3!==0);
    if(!allNight || district==='docks')add(0,lane(i,j,0,false,seed,free),null,front.length>0 && district!=='docks');
    if(district==='docks')add(2,lane(i,j,2,false,seed,free));
    return slots;
  }
  const stage=stages.find(p=>Math.floor(p.x/BLOCK)===i && Math.floor(p.z/BLOCK)===j);
  if(stage)add(0,[-1.4,0,1.4].map(d=>({x:stage.x+d,z:stage.z})),stage);
  else add(0,lane(i,j,0,true,seed,free));
  add(2,lane(i,j,2,true,seed,free));
  if(city.park || district==='foundry' || seed%3!==0)add(1,lane(i,j,1,true,seed,free));
  return slots;
}

// Use the public trail pins for directions and keep the cast off the centre
// line. Each person remembers a different stretch of the mountain.
const keepers=[
  ['Andrin','Bergführer',-666,463,'Wo fängt der Aufstieg an?','Hinter der Talstation biegt der Weg nach links zum Birkentor. Ich zähle morgens die Leute und abends die vergessenen Wanderstöcke.'],
  ['Elna','Försterin',-533,662,'Was suchst du am Boden?','Birkensamen. In jedem kleinen Flügel steckt ein ganzer Baum. Oben auf der Alp haben die Lärchen das Sagen.'],
  ['Silas','Alphirt',-682,911,'Wem gehört die Glocke?','Die gehört Bruna. Sie steht morgens als Erste am Gatter. Mein Wecker ist seit zwei Sommern kaputt.'],
  ['Ylva','Vogelwartin',-895,781,'Warum bist du so still?','Ich zähle Vögel. Wenn du rennst, fliegen sie auf und ich zähle denselben dreimal.'],
  ['Nevin','Wetterbeobachter',-770,659,'Wie hoch sind wir?','Hier am Schneepass sind es 260 Meter. Meine Mütze hat es gestern mit einer Windböe fast bis zum Gipfel geschafft.'],
  ['Leda','Fotografin',-721,796,'Worauf wartest du?','Auf das letzte Licht am Gletscherauge. Auf den ersten sechs Bildern war mein Handschuh im Weg.'],
  ['Pia','Bahnbegleiterin',-748,753,'Wie komme ich hinunter?','Die Gondel fährt direkt ins Tal. Für den Fussweg zum Gletscherauge nehme ich immer einen Tee vom Stand neben mir mit.']
];

function ridgeCast(resident){
  const people=[];
  function add(index,name,role,x,z,question,story,options={}){
    const next=alpineSites[index===alpineSites.length-1?index-1:index+1];
    people.push(resident('licht:ridge:'+name,name,'person',x,z,{
      role,local:true,ridge:true,trail:{question,story,next,index},...options
    }));
  }
  keepers.forEach((row,i)=>add(i,...row,{watch:'day'}));
  add(0,'Ronja','Nachtwache',-666,463,'Ist die Bahn noch offen?',
    'Die Gondel fährt auch nachts. Ich habe hier unten eine ganze Schublade voller einzelner Handschuhe.',{watch:'night'});
  add(3,'Sinan','Naturfotograf',-895,781,'Was fotografierst du nachts?',
    'Die letzten Lichter im Tal. Wenn ich lange genug still bleibe, hüpfen die Vögel direkt auf mein Stativ.',{watch:'night'});
  add(6,'Levin','Sternwart',-748,753,'Was sieht man vom Grat?',
    'Unten leuchten die Fenster von Lichtbrück. Von hier kann man die ganze Hochbahn an den Lichtern verfolgen.',{watch:'night'});
  // Two hikers per walk. They stop and turn towards one another at the ends.
  for(const [index,x,z,length,names] of [[0,-653,450,16,['Neva','Matti']],[3,-894,775,15,['Luz','Gian']],[6,-767,744,12,['Dalia','Pepe']]]){
    for(const i of [0,1]){
      const other=names[1-i],lane=x+i*2;
      add(index,names[i],'Wandergruppe',lane,z,i?'Und wie läuft es?':'Mit wem bist du hier?',
        i?other+' hat das Picknick im Tal vergessen. Ich habe vorsichtshalber zwei Brötchen dabei.':
          other+' und ich wollen alle sieben Schilder am Grat finden. Das erste steht schon unten am Lift.',
        {local:false,trip:{x:lane,z:z+length},partner:'licht:ridge:'+other,open:6,close:20,stopPose:'idle'});
    }
  }
  const birds=[[-575,539],[-545,756],[-565,854],[-791,916],[-882,863],[-878,679],[-802,764]];
  birds.forEach(([x,z],i)=>people.push(resident('wild:grat:'+i,'Bergspatz','bird',x,z,{ridge:true})));
  for(const [name,x,z] of [['Balu',-667,468],['Flocke',-750,746]]){
    people.push(resident('wild:grat:'+name,name,'dog',x,z,{ridge:true}));
  }
  return people;
}

function canalCast(resident){
  const animals=[];
  // Keep a free margin at every bridge. Each water group starts close to
  // a bank so the player can observe the animals without entering a boat.
  for(const b of lichtBlocks){
    const x=b.cx*BLOCK,z=b.cz*BLOCK,id='wild:licht:'+b.cx+':'+b.cz+':';
    if(b.park){
      animals.push(resident(id+'cat','Parkkatze','cat',x+15,z+20,{garden:true}),
        resident(id+'bird','Spatz','bird',x+21,z+20,{garden:true}));
    }
    if(b.cx!==-12 && b.cz!==-1 && b.cz!==3)continue;
    const vertical=b.cx===-12;
    for(const i of [0,1]){
      const bank=(b.seed%2?-1:1)*(8.3-i*1.3);
      const u=x+(vertical?bank:24+i*5),v=z+(vertical?24+i*5:bank);
      if(lichtSurface(u,v)!=='canal')continue;
      animals.push(resident(id+i,i?'Forelle':'Stockente',i?'fish':'duck',u,v,{channel:true}));
    }
  }
  return animals;
}

export function regionalClear(a,x,z){
  if(a.channel)return lichtSurface(x,z)==='canal';
  if(a.garden)return Math.abs(x-a.homeX)<6 && Math.abs(z-a.homeZ)<6;
  if(a.ridge)return trailClear(x,z,2.6) && Math.abs(x-a.homeX)<4 &&
    z>a.homeZ-4 && z<(a.trip?.z??a.homeZ)+4;
  return true;
}

function engaged(a,s){
  return a.talkUntil>s.time || a.fleeUntil>s.time || a.resistUntil>s.time ||
    a.performUntil>s.time || a.followUpUntil>s.time || s.down?.[a.id]?.until>s.time || s.talkTarget===a;
}

export function createStreetShifts(resident,existing,groundFits){
  // Only visit intersecting blocks on a population refresh. Inactive shifts
  // cost no per-frame work. Retain identities across a nearby round trip.
  const cells=new Map();
  let animals,hikers;
  return function around(s){
    const people=[];
    if(s.x< -415){
      if(s.z<485){
        animals??=canalCast(resident);
        for(const a of animals)if(Math.abs(s.x-a.x)<=65 && Math.abs(s.z-a.z)<=65)people.push(a);
      }
      if(s.z>355){
        const hour=s.hour??12, shift=hour>=6 && hour<20?'day':'night';
        hikers??=ridgeCast(resident);
        // The relief keeper waits for an ongoing conversation to finish.
        const late=hikers.filter(a=>a.watch && a.watch!==shift && engaged(a,s));
        for(const a of hikers){
          if(a.watch && (a.watch!==shift || late.some(b=>a.trail.index===b.trail.index)))continue;
          people.push(a);
        }
        people.push(...late);
      }
    }
    for(let i=Math.floor((s.x-65)/BLOCK);i<=Math.floor((s.x+65)/BLOCK);i++)
      for(let j=Math.floor((s.z-65)/BLOCK);j<=Math.floor((s.z+65)/BLOCK);j++){
        if(i< -16 || i>7 || i> -9 && i< -5 || j< -7 || j>7)continue;
        const key=i+'/'+j;
        let slots=cells.get(key);
        if(!slots){
          slots=blockSlots(i,j,existing,p=>groundFits(s,p.x,p.z,.42));
          cells.set(key,slots);
        }
        for(const slot of slots){
          const night=activeNight(s.hour??12,slot.seed);
          const a=slot.current;
          const busy=a && engaged(a,s);
          if(!busy && !night && slot.nightOnly)continue;
          if(!a || !busy && a.duty.night!==night)slot.current=makeShift(resident,slot,night);
          people.push(slot.current);
        }
      }
    return people;
  };
}

export function workShift(a,s,dt,people,walk){
  const {path,side,stage,seed}=a.duty;
  const t=s.time;
  if(a.performUntil>t){
    a.pose=a.performance;
    a.heading=Math.atan2(s.x-a.x,s.z-a.z);
    return;
  }
  const goal=path[a.post];
  if(Math.hypot(goal.x-a.x,goal.z-a.z)<.45){
    if(a.stopUntil==null)a.stopUntil=t+(stage?16:2)+(a.post+seed)%5;
    if(t<a.stopUntil){
      // Bystanders enjoy a set on a break, without interrupting a walk.
      const musician=!stage && people.find(b=>b.duty?.stage && b.pose===b.act &&
        (a.x-b.x)**2+(a.z-b.z)**2<72);
      if(musician){
        a.pose=seed%2?'clap':'dance';
        a.heading=Math.atan2(musician.x-a.x,musician.z-a.z);
        return;
      }
      a.pose=stage || a.post!==1?a.act:s.weather==='rain'?'phone':a.duty.night?'sip':'stretch';
      a.heading=side===0?Math.PI:side===1?0:-Math.PI*.5;
      return;
    }
    if(a.post===0 || a.post===2)a.direction=a.post===0?1:-1;
    a.post+=a.direction;
    a.stopUntil=null;
    a.blockedSince=null;
  }
  const pace=s.weather==='rain'?1.85:1.1+(seed%7)*.09;
  const moved=walk(s,null,a,path[a.post],dt*pace,people,.2);
  a.pose=moved?'walk':a.act;
  if(moved)a.blockedSince=null;
  else if(t-(a.blockedSince??=t)>4){
    a.direction=a.post===0?1:a.post===2?-1:-a.direction;
    a.post+=a.direction;
    a.blockedSince=null;
    a.detour=null;
  }
}

const today=s=>s.day || 1;
const count=v=>Number.isSafeInteger(v) && v>0 && v<=1e8?v:0;
const districtIds=stages.map(p=>p.district);
const cleanList=(v,n,ok)=>Array.isArray(v)?[...new Set(v.slice(0,n).filter(ok))]:[];
const helpLimit=8;

export function loadStreetRecord(raw){
  const stamps=cleanList(raw?.stamps,4,item=>districtIds.includes(item));
  const plan=raw?.plan;
  return {stamps,rounds:count(raw?.rounds),finished:stamps.length===4?count(raw?.finished):0,
    clinicDay:count(raw?.clinicDay),gymDay:count(raw?.gymDay),
    plan:['strength','rhythm','rally'].includes(plan?.skill)?{skill:plan.skill,start:count(plan.start)}:null,
    helped:cleanList(raw?.helped,helpLimit,id=>typeof id==='string' && /^(licht|kai):-?\d{1,2}:-?\d:[012]:(day|night)$/.test(id)),
    tips:cleanList(raw?.tips,4,item=>districtIds.includes(item)),day:count(raw?.day)};
}

function clinic(s,a,action,record){
  if(action!=='clinic' && action!=='care')return null;
  if(s.health>=100)return {text:'Du bist bei 100 Leben. Heute brauchst du keinen Verband.'};
  const covered=record.clinicDay!==today(s);
  const fee=covered?0:5,amount=Math.min(100-s.health,45);
  if(s.money<fee)return {text:'Die erste Behandlung am Tag ist gratis. Für die nächste fehlen dir $'+(fee-s.money)+'.'};
  if(action==='clinic')return {text:'Du hast '+Math.ceil(s.health)+'/100 Leben. Die erste Behandlung am Tag ist gratis.',
    options:[['care','+'+Math.ceil(amount)+' Leben · '+(covered?'Gratis':'$'+fee)]]};
  record.clinicDay=today(s);
  s.money-=fee;
  s.health+=amount;
  join(s,a,'nod','handover');
  return {text:'Versorgt · '+Math.ceil(s.health)+'/100 Leben. Gute Heimreise!',emotion:'happy'};
}

function training(s,a,action,record){
  if(action!=='coach' && action!=='enrol')return null;
  if(record.gymDay===today(s))return {text:'Deine Prämie für heute hast du schon. Morgen bekommst du ein neues Ziel.'};
  const {strength,rhythm}=s.life;
  const skill=record.plan?.skill || (Math.min(strength,rhythm)>=6?'rally':strength<=rhythm?'strength':'rhythm');
  const value=skill==='rally'?s.arcade.wins.rally:s.life[skill];
  const target=skill==='rally'?'Gewinne ein Rückspiel.':skill==='strength'?
    'Triff fünfmal Gold an den Hanteln.':'Triff fünfmal Gold auf den Matten.';
  if(!record.plan){
    if(action==='coach')return {text:'Kraft '+strength+'/6 · Koordination '+rhythm+'/6. '+target,
      options:[['enrol','Trainingsziel annehmen · +$8']]};
    record.plan={skill,start:value};
    join(s,a,'nod','stretch');
    return {text:target+' Komm danach wieder zu mir. Dein Ziel bleibt gespeichert.',emotion:'happy'};
  }
  if(value<=record.plan.start)return {text:target+' '+(skill==='rally'?'Nutze „Vor Ort“.':
    'Treffer im Satz: '+(skill==='strength'?s.life.lifts:s.life.steps)+'/5.')};
  record.plan=null;
  record.gymDay=today(s);
  s.money+=8;
  join(s,a,'cheer','clap');
  creditFriend(s,a);
  return {text:'Ziel erreicht! +$8 · Nächste Prämie morgen.',emotion:'love'};
}
function stampsToday(s){
  const record=s.neighbours?.streets;
  return !record || record.stamps.length===4 && record.finished!==today(s)?[]:record.stamps;
}
function nextConcert(s,a){
  const earned=stampsToday(s);
  let target=null,nearest=Infinity;
  for(const place of stages){
    if(earned.includes(place.district) || a.duty.stage===place)continue;
    const d=(place.x-a.x)**2+(place.z-a.z)**2;
    if(d<nearest){nearest=d;target=place;}
  }
  return target;
}

const venueId=stage=>'licht-music:'+stage.district;
export function shiftChoice(a,s){
  const {stage,job}=a.duty;
  if(stage)return {choice:'Mitspielen',text:'Spiel meine Folge nach. Es gibt zwei Töne.',street:'duet'};
  const offer=vendors[job];
  if(offer)return {choice:offer[3]+' · $'+offer[5],text:'Möchtest du etwas?',street:'price'};
  const complete=s.neighbours?.streets?.day===today(s) && s.neighbours.streets.helped.includes(a.id);
  return complete?{choice:'Wie lief die Schicht?',text:trades[job][6],emotion:'happy'}:
    {choice:'Kurz helfen · +$4',text:trades[job][3],street:'ask'};
}
export function shiftLines(a,s,known){
  const {area,story,stage,night,job}=a.duty;
  const greeting=known?'Schön, dich wiederzusehen! ':night?'Ich habe heute die Spätschicht. ':'Hoi! ';
  const about=story || vendors[job]?.[7] || (s.weather==='rain'?
    'Wenn der Regen aufhört, geht meine Runde weiter.':'Ich arbeite hier im Viertel. Kennst du die Leute von der anderen Schicht?');
  const answers=[shiftChoice(a,s),
    {choice:known?'Wie läuft deine Runde?':'Was machst du hier?',text:greeting+a.task+'.',emotion:'happy'},
    {choice:stage?'Wie kamst du zur Musik?':'Erzähl mir vom Viertel.',text:area+' · '+about,emotion:'love'}];
  if(stage)answers.push({choice:'Trinkgeld · $1',text:'Eine Münze für das nächste Konzert?',street:'tip'});
  const next=nextConcert(s,a);
  if(next)answers.push({choice:'Strassenmusik · '+stampsToday(s).length+'/4',text:next.place,street:'directions'});
  else if(stampsToday(s).length===4)answers.push({choice:'Vier Auftritte geschafft!',text:'Du hast die ganze Runde gespielt. Morgen treffen wir uns wieder!',emotion:'happy'});
  return answers;
}

function join(s,a,pose,partner,duration=2){
  s.gesture={pose,at:s.time,duration};
  a.performUntil=s.time+duration;
  a.performance=partner;
}
function creditFriend(s,a){
  const f=s.districtLife?.friends.find(f=>f.id===a.id);
  if(f && !f.hurt)f.trust=Math.min(12,f.trust+1);
}
function duetPrompt(s,stage){
  const notes=stage.pattern.slice(s.streetDuet.step).map(value=>value?'Hoch':'Tief');
  return {text:'«'+stage.title+'» · '+s.streetDuet.step+'/'+stage.pattern.length+' · Spiele nach: '+notes.join(' · '),
    options:[['low','Tief'],['high','Hoch']]};
}

function playDuet(s,a,action,record){
  const {stage}=a.duty;
  if(action==='tip'){
    if(record.tips.includes(stage.district))return {text:'Du hast heute schon etwas gegeben. Spiel lieber mit!'};
    if(s.money<1)return {text:'Lass gut sein. Du kannst auch ohne Geld mitspielen.'};
    s.money--;
    record.tips.push(stage.district);
    creditFriend(s,a);
    join(s,a,'handover','cheer');
    return {text:'Danke! Das nächste Stück spiele ich für dich.',emotion:'love'};
  }
  if(action==='duet'){
    s.streetDuet={id:a.id,step:0};
    join(s,a,'nod',stage.instrument,2.5);
    return duetPrompt(s,stage);
  }
  if(!['low','high'].includes(action) || s.streetDuet?.id!==a.id)return null;
  const note=Number(action==='high');
  s.streetBeat={at:s.time,instrument:stage.instrument,note};
  if(stage.pattern[s.streetDuet.step]!==note){
    s.streetDuet=null;
    return {text:'Fast! Fang noch mal beim ersten Ton an.',options:[['duet','Erneut spielen']]};
  }
  join(s,a,'clap',stage.instrument,1.6);
  if(++s.streetDuet.step<stage.pattern.length)return duetPrompt(s,stage);
  s.streetDuet=null;
  join(s,a,'dance',stage.instrument,3.9);
  if(s.journal?.waypoint?.id===venueId(stage))s.journal.waypoint=null;
  record.stamps=stampsToday(s);
  if(record.stamps.includes(stage.district))
    return {text:'Zugabe! Den Stempel für dieses Viertel hast du schon.',emotion:'happy'};
  record.stamps.push(stage.district);
  creditFriend(s,a);
  const last=record.stamps.length===4;
  s.money+=last?23:5;
  if(last){
    record.finished=today(s);
    record.rounds++;
    return {text:'Alle vier Bühnen! Dein Anteil mit Tourbonus: $23. Ab morgen kannst du wieder antreten.',emotion:'love'};
  }
  return {text:'Das Publikum klatscht! +$5 · '+record.stamps.length+'/4 Bühnen in Lichtbrück.',
    options:[['directions','Nächste Bühne']]};
}

// Called through street.mjs after reach and partner checks. Only rewards
// survive a save. A half-finished menu is never restored.
export function playStreetAction(s,a,action){
  const record=s.neighbours.streets??=loadStreetRecord();
  if(a.lichtHost?.service==='clinic')return clinic(s,a,action,record);
  if(a.lichtHost?.service==='coach')return training(s,a,action,record);
  if(!a.duty)return null;
  const {stage,job,seed}=a.duty;
  if(record.day!==today(s)){
    record.day=today(s);
    record.helped=[];
    record.tips=[];
  }
  if(action==='directions' || action==='route'){
    const next=nextConcert(s,a);
    if(!next || !s.journal)return null;
    const name='Strassenmusik · '+next.place;
    if(action==='directions'){
      const replacing=s.journal.waypoint && s.journal.waypoint.id!==venueId(next);
      return {text:'In jedem der vier Viertel wartet ein Duett. Nächste Bühne: '+next.place+'.',
        options:[['route',replacing?'Wegpunkt ersetzen':'Auf Karte markieren']]};
    }
    s.journal.waypoint={id:venueId(next),name,label:name,x:next.x,z:next.z};
    return {text:'Auf deiner Karte markiert: '+next.place+'. Die Besetzung wechselt abends.',emotion:'happy'};
  }
  if(stage)return playDuet(s,a,action,record);
  if(vendors[job]){
    const [,,,label,need,price,gain]=vendors[job];
    if(!s.life || !['price','buy','sample'].includes(action))return null;
    if(action==='sample')return {text:taste(s,label,need),emotion:'happy'};
    const unavailable=s.life[need]>=100?(need==='food'?'Du bist noch satt.':'Du hast keinen Durst.'):
      s.money<price?'Dir fehlen noch $'+(price-s.money)+'.':'';
    if(action==='price'){
      const options=unavailable?[]:[['buy','Jetzt kaufen']];
      if(!sampled(s,label))options.push(['sample','Gratis probieren']);
      return {text:unavailable||label+' für $'+price+' · '+(need==='food'?'Essen':'Trinken')+' +'+
        Math.min(gain,Math.ceil(100-s.life[need]))+' · Du hast $'+s.money+'.',options:options.length?options:undefined};
    }
    if(unavailable)return {text:unavailable};
    s.money-=price;
    s.life[need]=Math.min(100,s.life[need]+gain);
    s.dizzy=Math.min(s.life.food,s.life.drink)<=10;
    join(s,a,need==='food'?'collect':'sip','handover');
    return {text:label+' · −$'+price+' · '+(need==='food'?'Essen':'Trinken')+' '+Math.ceil(s.life[need])+'/100',emotion:'happy'};
  }
  const task=trades[job];
  if(!task || !['ask','first','second'].includes(action))return null;
  if(record.helped.includes(a.id))return {text:'Danke, für heute bin ich versorgt.'};
  if(record.helped.length>=helpLimit)return {text:'Die heutigen Aushilfen sind vergeben. Morgen geht es weiter.'};
  const swap=seed%2;
  if(action==='ask')return {text:task[3],options:[['first',task[4+swap]],['second',task[5-swap]]]};
  if(Number(action==='second')!==swap)return {text:'Das geht noch nicht auf. Probieren wir es noch einmal?',options:[['ask','Noch einmal']]};
  record.helped.push(a.id);
  s.money+=4;
  creditFriend(s,a);
  join(s,a,a.act,'clap');
  return {text:task[6]+' · +$4',emotion:'happy'};
}
