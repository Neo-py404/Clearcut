// Night shift dispatches. Coordinates here are actual pedestrian locations.
// Each operation has a self-contained incident area, like a building interior.
import {inverRoster,checkpoint} from './inver.mjs';

// Only reachable from the physical barrier. Never a dispatch or a training level.
export const inverSite={...checkpoint,id:'inver',name:'Die Sperre von Inver',site:'Inver',place:'Westkai · Küstenbrücke',
  width:34,length:54,roster:inverRoster,exit:[0,50],exitName:'Kufe greifen',fee:0,color:0xffbb54,
  short:'Küstenbrücke',brief:'Kämpf dich über die Brücke. Tobi holt dich auf der anderen Seite ab.',
  opening:'Milo, lauf über die Brücke. Ich hol dich drüben ab!',
  danger:'Bleib bei mir, Milo. Atmen. Noch mal!',twist:'Da bin ich! Pack die Kufe!',
  ending:'Und du sagst immer, ich wär zu spät.',waves:['Strassensperre','Schildwall','Kreuzfeuer','Brandts Salve']};

export const operations=[
  {id:'werft',site:'Alte Werft',name:'Am Haken',x:-204,z:375,width:32,length:45,roster:[4,5,5],fee:85,
    short:'Containerkran',place:'Westkai · Pier 09',color:0xff994e,
    brief:'Nela hat die Frachtpapiere gefunden. Triff die zwei gelben Schaltkästen, heb den Container an und geh zum Boot.',
    opening:'Der Zoll hat Maras Akte auf eine sehr lange Reise geschickt. Hol sie zurück.',
    danger:'Die Last kommt runter. Raus aus dem gelben Kreis!',
    twist:'Die Fracht ist oben. Kopf einziehen, der Kran kennt keine Pause.',
    ending:'Laut Lieferschein wiegt ein schlechtes Gewissen zwölf Tonnen.',
    exit:[0,42],exitName:'Zum Boot',waves:['Streife am Kai','Die Verladung','Hafenschutz']},
  {id:'linie',site:'Nordbahnhof',name:'Letzter Halt',x:96,z:371,width:29,length:49,roster:[6,6,6],fee:115,
    short:'Schnellzug',place:'Linie 13 · Nordbahnhof',color:0x62efca,
    brief:'Hol die beiden Aktenkoffer. Wechsle zwischen den Bahnsteigen, wenn die Schienen frei sind. Hinten wartet der Lift.',
    opening:'Zwei identische Koffer für den Geheimdienst. Einer davon ist mein Mittagessen.',
    danger:'Kurzschluss! Spring über die blaue Welle.',
    twist:'Beide Koffer da. Der Lift kommt. Beim nächsten Zug stimmt sogar die Verspätung.',
    ending:'Die Akte ist echt. Das Sandwich hat den Einsatz leider nicht überlebt.',
    exit:[8,46],exitName:'Zum Lift',waves:['Fahrkarten bitte','Gegengleis','Letzte Verbindung']},
  {id:'express',site:'Kupfertal',name:'Nachtzug',x:537,z:43,width:12,length:49,roster:[5,5,6],fee:145,
    short:'Zugdach',place:'Kupfertal · Viadukt',color:0x7fcfff,
    brief:'Der Nachtzug rast aufs Viadukt. Zerschiesse beide gelben Sperren und zieh vorn die Notbremse. Wechsle bei Rot die Dachseite oder rolle unter dem Signal durch.',
    opening:'Die Akte fährt erster Klasse. Wir fahren auf dem Dach.',
    danger:'Tiefes Signal! Raus aus der roten Spur oder abrollen!',
    twist:'Beide Sicherungen sind durch. Die Notbremse ist frei!',
    ending:'Kupfertal. Ausstieg in Fahrtrichtung senkrecht nach unten.',
    exit:[0,46],exitName:'Notbremse ziehen',waves:['Nachtwache','Wagenkontrolle','Begleitschutz']},
  {id:'dach',site:'Lichtbrück',name:'Über den Wolken',x:-630,z:10,width:35,length:47,roster:[6,7,9],fee:155,
    short:'Dachlandung',place:'Lichtbrück · Dach 78',color:0xcda1ff,
    brief:'Zerschiesse die beiden Störsender. Solange sie funken, ist der Chef geschützt. Stoppe ihn am Landeplatz und sichere sein Funkgerät.',
    opening:'Voss verkauft Krankenakten. Der Mistkerl hat sogar ein Treueprogramm.',
    danger:'Das Suchlicht! Wenn es rot wird, wegrollen.',
    twist:'Das Störfeld ist weg. Voss lässt sich vom Heli abseilen.',
    ending:'Voss hat seine Stelle verloren. Beste Aussicht auf ein Verfahren.',
    exit:[0,42],exitName:'Zum Landeplatz',waves:['Empfangskomitee','Agenten in Schwarz','Chefetage']},
  {id:'zentrale',site:'Zentrale',name:'Freizeichen',x:216,z:-54,width:23,length:43,roster:[1,1,1,7],fee:190,
    short:'Reflexduell',place:'Westkai · Vermittlung 09',color:0x83ffba,
    brief:'In Zeitlupe selbst reagieren. Drücke E oder tippe auf die Aktion, bevor die Zeit abläuft. Jeder Tritt und jeder Schuss braucht einen neuen Druck.',
    opening:'Nela hat eine Leitung angezapft. Und wir hängen seit drei verdammten Stunden in der Warteschleife.',
    danger:'Die Leitung ist tot. Hinten blinkt noch ein Anschluss.',
    twist:'Scheisse, die Nachtschicht! Rot gibt dir eine zweite Chance. Blau heilt.',
    ending:'Für Beschwerden drücken Sie die Eins. Für den Bestatter bleiben Sie am Apparat.',
    exit:[0,40],exitName:'Anruf annehmen',waves:['Gegen die Uhr','Armlänge','Sicherung raus','Nachtschicht']},
  {id:'posten',site:'Zollamt Hafen',name:'Posten 50',x:-136,z:-354,width:44,length:64,roster:[10,10,10,10,10],fee:250,
    short:'50 Gegner',place:'Zollamt · Sperrbezirk',color:0xff7862,
    brief:'Fünf Gruppen sichern den Posten. Bleib in Bewegung, nutze die Zeitlupe und schalte alle 50 Gegner aus. Hinter dem letzten Tor liegt Maras Originalakte.',
    opening:'Fünfzig Leute bewachen ein Blatt Papier. Die Bürokratie hat aufgerüstet.',
    danger:'Transporter von der Seite. Weg von der gelben Spur!',
    twist:'Roth hat deine Beschwerde gelesen. Das Arschloch antwortet mit Blei.',
    ending:'Antrag angenommen. Bearbeitungszeit deutlich unter sechs Wochen.',
    exit:[0,61],exitName:'Akte holen',waves:['Vorkontrolle','Sperrriegel','Sondereinsatz','Geheimdienst','Direktion']}
];
export const operationFor=id=>operations.find(item=>item.id===id);
export const unitCount=site=>site.roster.reduce((n,i)=>n+i,0);
export const modes={
  story:{title:'Locker',damage:.66,cycle:1.24,aim:.16},
  action:{title:'Action',damage:1,cycle:1,aim:.085},
  risk:{title:'Hart',damage:1.26,cycle:.86,aim:0}
};
export function availableOperation(s){
  return s.rating==='brutal'&&s.film?.scene==='free'&&!s.stars&&!s.jail&&!s.inCar&&!s.arrest&&!s.defeat&&
    !s.interior&&!s.skateSession&&!s.seat&&!s.onRoof&&!s.climb&&!s.plunge&&!s.swimming&&!s.jumpAge&&!s.onTrain&&!s.busRide&&!s.swing&&
    !s.ferry&&!s.detained&&!s.aiming&&!s.police?.interview&&!s.downhill&&!s.crossing&&!s.parkRound&&
    !s.construction?.operating&&!s.film?.talking&&!s.doorPuzzle&&!(s.wheelUntil>s.time)&&s.knockedAt==null&&s.health>0;
}
export function operationPoint(op){
  return {id:'fight-'+op.id,name:op.name,label:op.name,x:op.x,z:op.z,radius:3.2,kind:'operation',
    alias:['Sperrfeuer Einsatz Action Gefecht Zeitlupe',op.place,op.site,op.short,op.id==='posten'?'M50 Maschinengewehr Zoll Geheimdienst':''].join(' ')};
}
// Stable order within a site. Persist only three bits per record. The
// predicates stay outside the simulation snapshots used for slow replays.
export const stunts={
  zentrale:[
    ['Kein Anschluss','Lande zwei Schüsse im Zeitfenster.',r=>r.stats.quick>=2],
    ['Besetzt','Verbinde einen Karatetritt mit einem zweiten Tastendruck zum Schuss.',r=>r.stats.follow>0],
    ['Letzte Sekunde','Triff im goldenen Abschnitt der Anzeige.',r=>r.stats.perfect>0]
  ],
  werft:[
    ['Expressfracht','Schiesse den hängenden Container 08 selbst los.',r=>r.stats.cargo],
    ['Hürdenlauf','Überspringe zwei Hindernisse.',r=>r.stats.vaults>=2],
    ['Doppelwumms','Schalte zwei Gegner durch Explosionen aus.',r=>r.stats.blast>=2]
  ],
  linie:[
    ['Hochspannung','Entkomme der Stromwelle per Sprung oder Rolle.',r=>r.stats.surge],
    ['Gleiswechsel','Triff vom anderen Bahnsteig aus einen Gegner.',r=>r.stats.platform],
    ['Pünktlich','Erreiche den Lift in unter einer Minute.',r=>r.phase==='won'&&r.clock<60]
  ],
  express:[
    ['Dämmerschlaf','Passiere ein tiefes Signal unbeschadet.',r=>r.stats.clearSignals>0],
    ['Überholspur','Erledige zwei Gegner im Flug.',r=>r.stats.air>=2],
    ['Kein Halt','Zieh die Notbremse in unter 55 Sekunden.',r=>r.phase==='won'&&r.clock<55]
  ],
  dach:[
    ['Funkstille','Stoppe Voss mit einem Schuss im Zeitsprung.',r=>r.stats.bossAir],
    ['Fehlalarm','Überstehe einen Helikopterangriff ohne Schaden.',r=>r.stats.evadedStrike],
    ['Dreifach','Schalte drei Gegner in einem Zeitsprung aus.',r=>r.stats.bestJump>=3]
  ],
  posten:[
    ['Parkverbot','Zerstöre den gepanzerten Transporter.',r=>r.stats.van],
    ['Gegenfeuer','Triff Roth im Zeitsprung, während er anlegt.',r=>r.stats.breaks>0],
    ['Durchmarsch','Schalte acht Gegner in einer Serie aus.',r=>r.stats.chain>=8]
  ]
};
export const stuntMask=run=>stunts[run.site.id].reduce((bits,[,,met],i)=>met(run)?bits|1<<i:bits,0);
export const stuntCount=bits=>(bits&1)+(bits>>1&1)+(bits>>2&1);
export const nextSite=site=>operations[(operations.findIndex(o=>o.id===site.id)+1)%operations.length];
const rankOf=mode=>Object.keys(modes).indexOf(mode)+1;
export const operationPay=(site,mode,repeat)=>Math.round(site.fee*(.6+.2*rankOf(mode))*(repeat?.45:1));
export function operationRecords(value){
  const saved={};
  for(const {id} of operations){
    const entry=value?.[id];
    if(!entry||!Number.isSafeInteger(entry.wins)||entry.wins<1)continue;
    const integer=(v,max)=>Number.isFinite(v)?Math.floor(Math.min(max,Math.max(0,v))):0;
    saved[id]={wins:integer(entry.wins,999),best:integer(entry.best,1e7),air:integer(entry.air,50),
      quickest:integer(entry.quickest,360000),rank:integer(entry.rank,3),stunts:integer(entry.stunts,7)};
  }
  return saved;
}

// One result token per completely played encounter. The isolated test link
// never passes in the player's world and cannot award campaign money.
export function settleOperation(world,run){
  if(!run||run.phase!=='won'||run.paid)return null;
  run.paid=true;
  const id=run.site.id;
  const base=rankOf(run.mode),earned=run.practice?0:stuntMask(run),bonus=250*stuntCount(earned);
  const score=bonus+Math.max(0,Math.round((run.score+Math.max(0,1500-3*run.clock)+run.health*9)*(.7+base*.15)));
  let pay=0,unlocked=false,prior=0;
  if(!run.practice&&world&&world.rating==='brutal'){
    const records=world.operations??={};
    const record=records[id]||{wins:0,best:0,air:0,quickest:0,rank:0};
    const duration=Math.max(1,Math.round(run.clock*10));
    prior=record.stunts||0;
    pay=operationPay(run.site,run.mode,record.wins);
    world.money=Math.min(9999999,world.money+pay);
    records[id]={wins:Math.min(record.wins+1,999),best:Math.max(score,record.best),stunts:prior|earned,
      air:Math.max(record.air,run.stats.air),quickest:Math.min(duration,record.quickest||duration),rank:Math.max(base,record.rank)};
    if(id==='posten'&&!world.life.mg){
      world.life.mg=1;
      world.life.ammo=Math.min(999,world.life.ammo+72);
      unlocked=true;
    }
    world.saveDue=true;
  }
  return {pay,score,unlocked,earned,bonus,prior};
}

export function layout(site){
  const walls=[],targets=[],supplies=[];
  function solid(kind,x,z,w,d,h,look=0){
    const item={kind,x,z,w,d,h,look,id:'wall-'+walls.length};
    if(kind==='drum')item.hp=1;
    if(kind==='car')item.hp=12;
    walls.push(item);
    return item;
  }
  const aid=(x,z,kind)=>supplies.push({x,z,kind,used:false});
  function target(kind,x,z,label,amount=0){
    const t={kind,x,z,label,top:kind==='mast'?2.22:1.27,hp:amount,full:amount,done:false,id:'task-'+targets.length};
    if(amount)t.wall=solid(kind,x,z,1.36,1.21,t.top+.57);
    targets.push(t);
  }
  const barrier=(x,z,rot=false,style=0)=>solid('block',x,z,rot?1:3.6,rot?3.6:.95,1.08,style);
  const box=(x,z,h=1.56)=>solid('crate',x,z,1.72,1.72,h);
  const barrel=(x,z)=>solid('drum',x,z,.91,.91,1.24);
  if(site.id==='werft'){
    for(const [x,z,rot,hue] of [[-12,9,1,0],[11,14,0,1],[5.4,22,1,2],[-8,24,0,3],[11,32,1,0],[-11,33,1,1]])
      solid('container',x,z,rot?3:7.2,rot?7.2:3,3.24,hue);
    for(const [x,z] of [[5,7],[-3,14],[9,18],[-10,17],[-6,29],[4,34],[-4,37]])box(x,z);
    barrier(-3,6);barrier(5,28);barrier(-1,20);
    for(const [x,z] of [[-6,12],[6,16],[-2,25],[6.3,32]])barrel(x,z);
    target('panel',-12,19,'Stromkasten West',2);
    target('panel',10,25,'Stromkasten Ost',2);
    target('lever',0,30,'Kran bedienen');
    const lift=solid('lift',0,36,8.3,3.1,3.38,2);
    lift.lift=0;
    // This second load hangs above the open north aisle. It breaks apart
    // on impact. It never becomes an invisible wall on the dock.
    const load=solid('load',.6,15.9,4.4,2.31,2.18,1);
    load.lift=6.3;
    load.hp=1;
    aid(-11,12,'health');aid(8,22,'ammo');aid(-3,31,'health');
  }else if(site.id==='linie'){
    solid('cabin',8,48.04,4.38,1.9,3.57);
    for(const side of [-1,1]){
      for(const z of [9,21,33,42])solid('column',side*6,z,1.37,1.37,6.3);
      for(const z of [14,27,38]){
        solid('bench',side*10,z,3.48,1.12,1.1);
        box(side*4.25,z+2,1.23);
      }
      solid('vendor',side*13,18,1.52,2.16,2.55,side);
      solid('vendor',side*13,35,1.52,2.16,2.55,-side);
    }
    target('case',-10,18,'Koffer A');
    target('case',10,32,'Koffer B');
    aid(12,9,'health');aid(-11,24,'ammo');aid(6.9,35,'health');
  }else if(site.id==='express'){
    // Paired maintenance decks. Keep a clear path from side to side between
    // the staggered vents when a hinged signal arm blocks one half.
    barrier(-3.64,6.5);box(3.83,8.67,1.23);
    box(-4.2,15.7,1.5);barrier(.41,19.94);
    box(4.02,24.49,1.45);box(-4.31,28.41,1.19);
    barrier(-.76,34.65);barrier(3.66,40.34);
    barrel(-2.4,12.26);barrel(3.58,28.93);barrel(-4.62,40.4);
    target('panel',4.95,16.7,'Sperre 01',3);
    target('panel',-4.92,32.1,'Sperre 02',3);
    solid('desk',0,47.46,1.21,1.23,2.15);
    aid(-4.64,19.75,'health');aid(4.83,34.75,'ammo');aid(-2.26,43,'health');
  }else if(site.id==='zentrale'){
    for(const side of [-1,1]){
      for(const z of [6,14,22,30,38])solid('pillar',side*7.68,z,1.27,1.27,7.55);
      for(const z of [11,25,34])solid('rack',side*10.69,z,1.57,3.9,2.97);
      solid('console',side*4.22,18,3.14,1.25,1.56);
      solid('console',side*4.22,31,3.14,1.25,1.56);
      barrier(side*2.47,25);
      barrel(side*6,28);barrel(side*4.61,37);
      aid(side*8.34,18,'health');
    }
    solid('payphone',0,41.31,1.57,.94,2.83);
    aid(0,21,'ammo');aid(5.9,34,'armor');
  }else if(site.id==='inver'){
    for(const side of [-1,1]){
      solid('booth',side*13.85,6.5,4.48,4.7,4.07);
      barrier(side*4.82,7);
      barrier(side*8.94,17.3,true);
      barrier(side*4.1,27.1);
      barrier(side*11.12,37.8);
      solid('car',side*6.75,side===1?35.6:15.95,5.35,2.52,1.68);
      box(side*14.5,24.4);box(side*12.7,25.8,1.23);
      barrel(side*8,13);barrel(side*6,31.8);barrel(side*12.9,43.9);
      // A rack brings the bright band to default aiming height. These stay
      // off the centre lane and provide a target in each gap between covers.
      for(const [x,z] of [[2.9,11.2],[6.4,20.63],[6.42,40.72]]){
        const drum=barrel(side*x,z);
        drum.h+=.49;
      }
    }
    aid(-2.7,10.3,'armor');aid(2.45,15.9,'ammo');aid(-2.75,24,'health');
    aid(2.38,35.7,'ammo');aid(-2.1,40.5,'health');
  }else if(site.id==='dach'){
    for(const [x,z,w,d,h] of [[-8,7,4,3,2.3],[8,12,5,3.4,2.3],[0,17,4.8,2.5,2.1],
      [-8,25,4.2,4.8,2.4],[8,26,3,5,2.2],[-12,36,3,4,2.1],[12.8,36,3,4,2.1]])
      solid('vent',x,z,w,d,h);
    barrier(4.2,6);barrier(-3,11,true);barrier(3,23);barrier(-3.1,30);barrier(2,35);
    target('mast',-13.4,17.5,'Sender West',4);
    target('mast',13.4,22,'Sender Ost',4);
    barrel(-7,13);barrel(6,20);barrel(-2,26);barrel(-9,35);
    aid(-12,10,'health');aid(4,17,'ammo');aid(-7,30,'health');aid(13,29,'ammo');
  }else{
    // Three lanes in front, a pair of guard huts, then a staggered
    // motorcade. The spaces between them stay wide enough for a dive.
    for(const [x,z] of [[6,8],[-10,16],[14,24],[-6,29],[4,40],[-15,48],[10,54]])
      solid('car',x,z,5.35,2.52,1.68);
    for(const [x,z] of [[-4,6],[-14,9],[13,13],[1.9,16],[-2,22],[7,28],[-12,30],[3,33],
      [-6,38],[14,39],[1,50],[16,48],[-12,56]])barrier(x,z);
    const van=solid('van',-26.2,45.65,5.8,2.23,2.74);
    van.hp=18;
    solid('desk',0,61,1.95,1.24,.936);
    for(const [x,z] of [[-17,20],[8,19],[-16,37],[16,32]])solid('booth',x,z,4.48,4.7,4.07);
    solid('gate',1.12,51.78,7.4,.37,4.18).lift=0;
    for(const side of [-1,1])solid('railwall',1.12+side*3.95,54.28,.5,5.79,4.49);
    for(const [x,z] of [[-7.3,11],[15,17],[-5.4,23],[10.5,31],[-4,35],[-10,40],[12,44],[-4,52],[6.1,55]])barrel(x,z);
    for(const [x,z] of [[2,12],[-16,14],[16,28],[-4,43],[7.5,51],[-17,53]])box(x,z);
    aid(11,9,'health');aid(-1,13,'ammo');aid(-14,23,'health');aid(11,27,'ammo');
    aid(6,34,'health');aid(-12,44,'ammo');aid(14,46,'health');aid(-4,54,'ammo');
  }
  return {walls,targets,supplies};
}
