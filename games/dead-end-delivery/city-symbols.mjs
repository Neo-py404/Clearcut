// Pictograms for the concrete stops in each activity. No UI state or
// translations are used to pick a stage. The current route owns the order.
const stops={
  can:'reel cinema',steam:'photo stamp book',spool:'key inspect tool',
  negative:'photo photo cinema',later:'inspect key map',premiere:'talk reel cinema cinema',
  mail:'letter mailbox drop',produce:'tomato drop',line8:'bus talk door',taxi:'taxi door',
  garage:'key drive',cycle:'pack bike drop',green:'water plant',sweep:'bottle slip bin',
  portrait:'photo photo',truck:'tool drop',guide:'talk photo bus',bakery:'bread drop',
  van:'take drop',moto:'reel motor drop',flower:'plant bouquet',
  tide:'radio buoy buoy buoy coast',medevac:'rescue drop drop helicopter',
  panorama:'photo fly gate gate gate gate gate runway',
  perimeter:'radio gate gate gate gate gate radio',
  fish:'rod fish',track:'run gate gate gate flag',jump:'run gate leap gate leap',
  skate:'skate gate gate flag',ride:'bike plate',treasure:'map inspect key',
  cafe:'coffee',dinner:'plate',film:'slip cinema',arcade:'arcade', 'market-hunt':'inspect take',
  birds:'bird photo',walk:'dog plant dog',cat:'take cat talk',ball:'ball drop',
  kite:'take kite',glasses:'inspect glasses','lost-dog':'talk dog',paper:'slip sail',
  umbrella:'take umbrella',lock:'bike',notice:'slip board drop',
  tour:'van drop cinema',voices:'photo photo cinema',relay:'reel gate bike drop'
};
for(const id of Object.keys(stops))stops[id]=stops[id].split(' ');

const mailArt=['letter','slip','drop','letter','photo','book','letter'];
export const transport={bus:'bus',taxi:'taxi',van:'van',truck:'truck',car:'drive',bike:'bike',
  motorcycle:'motor',skate:'skate',plane:'fly',helicopter:'helicopter',boat:'coast'};

export function activityPictures(run){
  if(!run)return null;
  let ids=stops[run.id];
  if(run.id==='posttour')ids=run.steps.map(s=>s.hits?'stamp':mailArt[s.parcel]);
  if(run.id==='premiere'&&run.cut)ids=['talk','photo','cinema','cinema'];
  return ids ? {ids,stage:run.index} : null;
}

// Paint on the same 24 px canvas as the profession app. These are also
// used in the world, so keep a strong silhouette and a transparent margin.
// Concrete choices get a picture. Leave free-form dialogue and important
// decisions alone so that an illustration never hints at a "right" answer.
const contactIcons={
  map:['Wanderkarte','Tourentipp','Geheimtipp','Ortstipp','Weg fragen','Hausplan lesen','Karte zeigen'],
  glasses:['Aussicht','Fensterblick'],photo:['Foto anbieten','Motiv suchen','Modell stehen'],
  stamp:['Poststempel','Stempeln'],letter:['Karte verschenken','Gratulieren'],
  talk:['Grüssen','Treffen','Hausklatsch','Abstand halten','Nachfragen','Weiterfragen','Weiterreden','Tipp tauschen','Auskunft'],
  heart:['Entschuldigen','Um Verzeihung bitten','Adoptieren','Helfen'],
  music:['Mithören','Rhythmus','Tonprobe','Song wünschen','Echo rufen'],
  shirt:['Stoff fühlen','Stoff prüfen','Lack prüfen','Etikett lesen'],
  board:['Farbe prüfen','Bauplan','Schichtplan','Skizze ansehen','Schild lesen','Meldungen ansehen'],
  radio:['Hafenfunk','Towerfunk','Streife bedrohen'],tool:['Motor anhören','Motor hören','Klingeln prüfen'],
  drive:['Ideallinie'],bike:['Klingeltest'],run:['Tempo fühlen','Startzeichen'],
  fly:['Ankunftstafel','Windsack'],gate:['Fahrplan lesen'],train:['Gleiswechsel'],
  weight:['Aufwärmen','Dehnen'],ball:['Mitspielen','Wurfhaltung'],
  book:['Buchtipp','Seite merken','Buch tauschen','Papier fühlen'],
  record:['Hülle drehen'],reel:['Filmtrick','Bild schärfen','Zur Filmgeschichte'],
  cinema:['Platz tauschen'],timing:['Weckruf','Uhr stellen'],
  key:['Fundsachen','Fundstück'],inspect:['Erz ansehen','Blatt prüfen','Rätsel lösen'],
  bread:['Brot prüfen','Ofen prüfen','Zuckerguss','Essen stehlen'],jar:['Honigglas'],
  plate:['Abschmecken','Tisch teilen','Sauce kosten','Abendessen'],
  food:['Pizza stehlen'],icecream:['Lieblingssorte'],coffee:['Latte-Art','Aromaprobe','Duftprobe','Tee servieren'],
  bottle:['Saft des Tages','Wasserstand'],plant:['Saat bestimmen','Blüte zählen'],bouquet:['Strauss binden'],
  paw:['Pfote geben','Streicheln','Füttern'],slip:['Billett zeigen','Checkliste'],
  take:['Kiste heben','Bestand zählen'],arcade:['Minispiele','Minispiele vor Ort','Spielen','Knöpfe testen'],
  chess:['Schachtrick'],basket:['Einkaufen','Markttipp'],dispatch:['Annehmen','Schwarzmarkt'],
  theft:['Laden ausrauben','Berauben'],pistol:['Schiessen'],glove:['Konflikt','Schlagen','Kämpfen'],
  hand:['Schubsen','Abklatschen','Platz machen'],shoe:['Treten'],back:['Zurückweichen','Zurück','Später','Gespräch beenden']
};
const contactIndex=new Map(Object.entries(contactIcons).flatMap(([id,words])=>words.map(word=>[word,id])));
export const contactPicture=title=>contactIndex.get(title);

export function drawCityIcon(id,{rect:r,line:l,disk:d,poly:p}){
  const dark='#111733',slate='#4e6288',ice='#9fdeff',blue='#4483df',white='#fffae5',red='#ed554d';
  const rose='#fb91b5',mint='#68f2bc',leaf='#28a076',gold='#ffc452',cream='#ffeba1',brown='#924448';
  const wheel=(x,y,radius=3)=>{d(dark,x,y,radius+1);d(slate,x,y,radius);d(dark,x,y,radius-1);r(ice,x,y);};
  if(id==='reel'){
    d(dark,11,11,10);d(ice,11,11,9);d(slate,11,11,8);
    for(const [x,y] of [[11,6],[6,10],[16,10],[8,15],[14,15]])d(dark,x,y,2);
    d(cream,11,11,1);l(white,11,20,22,20,22,17);
  }else if(id==='stamp'){
    r(ice,3,18,18,3);r(dark,6,19,12);r(red,4,15,16,2);r(cream,4,12,16,3);
    r(brown,9,6,6,6);d(red,12,6,5,4);r(rose,9,4,5);
  }else if(id==='book'){
    for(const x of [2,12]){r(blue,x,5,10,15);r(white,x+1,4,8,13);for(let i=0;i<3;i++)r(slate,x+2,7+i*3,6);}
    r(red,10,5,2,16);r(gold,16,4,2,8);
  }else if(id==='map'){
    for(let i=0;i<3;i++){const x=2+i*7,y=i===1?3:6;r(i===1?gold:cream,x,y,7,14);r(leaf,x+2,y+3,3,2);}
    l(blue,2,16,9,11,14,13,22,9);l(red,15,14,19,18);l(red,19,14,15,18);
  }else if(id==='mailbox'){
    r(brown,9,13,4,9);d(blue,8,9,6);r(blue,7,3,11,12);
    r(white,5,6,6,9);r(dark,6,7,4,2);r(cream,14,2,2,9);r(red,15,2,7,4);
  }else if(['van','bus','taxi','truck'].includes(id)){
    const bus=id==='bus',truck=id==='truck',taxi=id==='taxi';
    const c=bus?mint:truck?red:taxi?gold:ice;
    r(c,2,10,20,8);r(c,3,taxi?7:5,16,taxi?5:7);
    if(taxi){r(white,9,4,6,3);r(dark,10,5,4);}
    if(truck){r(dark,2,5,10,7);l(gold,4,12,11,4,5,6,5,9);r(slate,1,13,11,3);}
    else if(!bus&&!taxi){r(white,5,8,6,5);r(red,6,9,4,3);}
    else for(const x of [4,9])r(dark,x,7,4,4);
    r(dark,14,7,4,4);r(ice,14,7,3);r(white,20,13,2,2);r(red,2,15,2,2);
    if(taxi)for(let i=0;i<5;i++)r(dark,5+i*3,12+i%2,2,1);
    wheel(6,18,2);wheel(17,18,2);
  }else if(id==='bike'||id==='motor'){
    wheel(5,16,4);wheel(18,16,4);l(gold,5,16,10,16,15,10,8,10,5,16);
    l(white,10,16,7,7,5,7);l(ice,18,16,14,5,18,5);
    if(id==='motor'){r(red,8,9,9,5);r(slate,9,13,5,4);r(white,16,7,4,3);r(red,2,8,5,3);}
  }else if(id==='water'||id==='bottle'){
    r(white,9,2,6,2);r(ice,10,4,4,4);r(ice,7,8,10,13);r(blue,8,11,8,9);r(white,8,9,2,5);
    if(id==='bottle')r(red,7,12,10,5);
    else{p(mint,18,4,15,9,21,9);d(mint,18,9,3);}
  }else if(id==='tomato'){
    d(red,12,13,9,8);d(rose,7,11,2);l(mint,5,5,12,7,18,4);r(leaf,11,2,3,6);
  }else if(id==='plant'||id==='bouquet'){
    r(mint,11,5,2,13);d(leaf,7,10,5,3);d(mint,16,7,5,3);
    if(id==='bouquet'){
      for(const x of [6,12,18]){d(x===12?red:rose,x,x===12?5:9,4);d(cream,x,x===12?5:9,1);}
      p(cream,4,12,20,12,14,22,10,22);r(red,8,16,8,2);
    }else{p(brown,6,15,18,15,16,21,8,21);r(gold,5,14,14,3);}
  }else if(id==='bin'){
    r(leaf,6,7,13,14);r(mint,4,5,17,3);r(ice,9,3,6,2);r(white,9,10,2,8);r(white,14,10,2,8);
  }else if(id==='bread'){
    p(brown,2,10,17,4,22,8,21,15,6,21,2,18);p(gold,2,10,17,4,21,8,19,12,4,18,2,16);
    for(let i=0;i<3;i++)l(cream,6+i*4,9-i*2,9+i*4,12-i*2);
  }else if(id==='buoy'){
    d(gold,12,4,2);r(white,11,6,3,5);p(red,7,10,17,10,21,18,3,18);r(cream,7,13,10,2);
    for(const x of [1,9,17])l(ice,x,20,x+3,18,x+6,20);
  }else if(id==='helicopter'){
    r(white,2,3,19);r(slate,11,4,2,5);r(gold,2,9,13,4);r(red,2,6,3,6);
    d(red,14,12,8,6);r(ice,14,8,6,5);r(white,15,8,3);
    r(cream,9,17,2,3);r(cream,17,17,2,3);r(ice,6,20,16);
  }else if(id==='gate'||id==='flag'||id==='runway'){
    if(id==='gate'){
      for(const x of [3,18]){r(red,x,4,3,17);for(const y of [7,14])r(white,x,y,3,3);}
      r(gold,4,3,16,3);p(mint,12,9,7,15,17,15);r(mint,10,14,4,6);
    }else if(id==='flag'){
      r(ice,4,2,2,20);for(let x=0;x<5;x++)for(let y=0;y<4;y++)r((x+y)%2?dark:white,6+x*3,3+y*3,3,3);
    }else{
      p(slate,8,3,16,3,22,21,2,21);l(white,8,3,2,21);l(white,16,3,22,21);
      for(const y of [5,10,16])r(cream,11,y,2,3);
    }
  }else if(id==='rod'||id==='fish'){
    if(id==='rod'){l(gold,3,21,13,4,18,2);l(ice,18,2,18,15,14,15,14,12);d(red,7,17,3);d(cream,7,17,1);}
    else{p(blue,2,6,10,12,2,18);d(ice,14,12,8,6);p(blue,8,7,12,3,16,7);r(dark,17,10,2,2);r(red,14,10,1,5);}
  }else if(id==='run'||id==='leap'){
    d(cream,15,4,3);l(mint,4,11,8,7,15,7,18,11,22,8);p(red,10,6,16,8,13,14,7,14);
    for(let j=0;j<2;j++){
      l(ice,10,13+j,6,18+j,1,16+j);
      if(id==='run')l(ice,10,13+j,17,15+j,15,21+j);
      else l(ice,10,13+j,16,11+j,21,15+j);
    }
    if(id==='leap')r(gold,9,18,13,3);
  }else if(id==='skate'){
    for(let i=0;i<3;i++)l(red,2,9+i,6,13+i,18,13+i,22,9+i);
    d(cream,7,18,2);d(cream,17,18,2);r(mint,8,11,8,2);
  }else if(id==='arcade'){
    r(ice,3,13,18,7);r(blue,3,18,18,3);r(white,7,7,3,8);d(red,8,6,4);r(rose,6,4,3);
    r(gold,14,11,3,3);r(red,18,10,3,3);
  }else if(id==='bird'){
    p(leaf,3,4,16,12,9,14);d(ice,12,14,7,5);d(blue,16,9,5);p(gold,20,8,24,10,20,12);
    p(blue,2,20,8,13,14,14);r(white,16,7,2,2);r(dark,17,8);
  }else if(id==='dog'){
    d(gold,12,11,9,8);d(brown,5,10,4,7);d(brown,19,10,4,7);d(cream,12,15,5,4);
    for(const x of [9,14])r(dark,x,9,2,3);
    r(rose,11,17,3,4);r(dark,10,13,5,2);
  }else if(id==='ball'){
    d(gold,12,12,10);d(red,12,12,9);r(brown,11,3,2,18);r(brown,3,11,18,2);
    for(const s of [-1,1])l(brown,12+s*6,5,12+s*4,11,12+s*6,19);
  }else if(id==='kite'){
    p(cream,2,8,13,2,21,8,12,18);p(red,2,8,13,2,12,8,21,8,12,18,12,8);
    l(ice,12,18,11,21,5,20,3,22);r(mint,6,19,3,3);
  }else if(id==='glasses'){
    r(white,2,9,20,2);
    for(const x of [6,18]){d(cream,x,13,5);d(blue,x,13,4);r(ice,x-2,11,3,2);}
  }else if(id==='sail'){
    p(white,11,2,11,14,2,14);p(ice,13,6,21,14,13,14);p(red,1,16,23,16,17,21,6,21);
  }else if(id==='board'){
    r(brown,2,4,20,16);r(gold,3,5,18,14);r(white,5,7,8,9);r(ice,14,9,5,8);
    r(red,8,6,2,2);r(blue,16,8,2,2);r(slate,6,10,6);r(slate,6,12,4);
  }else if(id==='basket'){
    p(leaf,2,10,22,10,19,20,5,20);
    l(cream,5,10,10,3,11,3,6,10);l(cream,18,10,13,3,12,3,17,10);
    r(mint,2,9,20,3);r(white,3,9,7);r(mint,5,18,14);
    for(const x of [6,11,16])r(dark,x,13,2,4);
  }else if(id==='music'){
    r(gold,7,6,3,12);r(gold,18,3,3,12);p(cream,7,6,21,2,21,6,7,10);
    d(cream,6,18,4,3);d(gold,17,15,4,3);r(white,4,17,4);r(cream,15,14,3);
  }else if(id==='shirt'){
    p(blue,2,7,8,3,16,3,22,7,20,13,18,11,18,21,6,21,6,11,4,13);
    r(ice,7,5,9,14);r(white,7,5,2,14);r(white,5,6,3,4);
    r(dark,9,3,6,3);r(slate,10,6,4);r(red,12,9,3,3);
  }else if(id==='weight'){
    r(slate,1,11,22,4);r(white,1,11,22);
    for(const x of [3,18])r(blue,x,7,3,11);
    for(const x of [6,15]){r(ice,x,5,3,15);r(white,x,5,1,12);}
  }else if(id==='jar'){
    r(brown,5,6,14,15);r(gold,6,7,12,12);r(rose,5,3,14,3);
    r(white,5,3,14);r(cream,6,11,12,5);r(white,7,7,2,5);r(brown,11,12,4,3);r(gold,12,12,2,2);
  }else if(id==='paw'){
    for(const [x,y] of [[4,10],[9,6],[15,6],[20,10]])d(cream,x,y,2,3);
    d(gold,12,15,5,4);d(gold,8,17,4,3);d(gold,16,17,4,3);r(cream,10,12,4,2);
  }else if(id==='heart'){
    p(red,2,7,6,3,10,3,12,6,15,3,19,3,22,7,22,11,12,21,2,11);
    p(rose,3,7,6,4,10,4,12,7,15,4,19,4,20,8,18,11,10,17,3,10);r(white,5,6,4,2);
  }else if(id==='chess'){
    r(slate,3,17,18,4);r(white,4,17,16,2);r(cream,6,14,12,3);
    p(white,5,5,8,5,8,8,10,8,10,5,14,5,14,8,16,8,16,5,19,5,19,10,16,11,16,16,8,16,8,11,5,10);
    r(ice,14,10,2,5);r(slate,7,10,10);
  }else if(id==='hand'){
    for(const [x,y] of [[6,6],[9,3],[12,2],[15,5]])r(cream,x,y,2,11);
    r(gold,6,11,11,7);r(cream,7,9,10,6);
    l(cream,6,16,2,10,4,10,9,14);r(ice,8,18,8,3);r(blue,13,18,3,3);
  }else if(id==='shoe'){
    p(red,3,6,11,6,14,12,21,14,22,20,2,20);
    r(white,2,17,20,3);r(ice,2,19,20);r(blue,3,6,8,3);
    for(let k=0;k<3;k++)r(white,7+k*2,10+k*2,5);
  }else if(id==='glove'){
    r(brown,5,5,15,13);d(red,12,9,8,7);r(red,6,9,13,7);
    d(brown,6,13,4,4);d(red,5,12,3,4);r(rose,7,4,8,2);r(white,7,4,4,1);
    r(cream,8,17,10,4);r(blue,11,18,4,2);r(red,8,21,10);
  }else if(id==='back'){
    p(ice,2,11,11,3,11,8,20,8,22,10,22,19,18,19,18,13,11,13,11,18);
    r(white,6,10,13,2);
  }else return false;
  return true;
}
