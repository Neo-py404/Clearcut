// Original small-format pixel scenes for the work phone. They use the same
// palette ramps and bitmap lettering as the title sequence.
import {board,random,tint} from './title-pixels.mjs';
import {drawCityIcon} from './city-symbols.mjs';
import {gearArt} from './gear-art.mjs';

const coal='#10142b',navy='#243051',steel='#517899',blue='#55b6ea',ice='#a9e6fc';
const red='#ed544d',rust='#9c3746',sun='#ffb443',milk='#fff0bc',white='#fff7e2';
const jade='#2c9077',mint='#61e9bc',lavender='#c7bcf7',violet='#7766b1',pink='#fb7ba5';
const moods={
  courier:['#453378','#fe9166','#682f57',sun],
  robber:['#281f57','#e66a94','#55305b',pink],
  officer:['#102150','#4fb6ce','#243963',ice],
  hitman:['#161c3c','#917cc9','#393364',red]
};
export function shiftArt(role,episode=0){
  const b=board(192,72),{image,rect:r,line:l,disk:d,poly:p,glow:g,text}=b;
  const [sky,haze,far,lit]=moods[role],rand=random(194+episode*33+lit.length*5);
  image.setAttribute('aria-hidden','true');
  image.className='shift-art';
  b.ramp(0,50,sky,haze,12);
  for(let i=0;i<38;i++)r('#ffffff8c',rand(192),rand(22),1+rand(2));
  const moon=role==='hitman'?135:100+rand(20);
  g(moon,18,23,lit,.33);
  d(milk,moon,18,11);r(haze,moon-9,21,21,1);r(haze,moon-10,24,20,2);
  for(let i=0;i<20;i++)r('#ffdea140',rand(175),rand(16)+12,7+rand(27));
  for(let layer=0;layer<2;layer++){
    const paint=layer?navy:far;
    for(let x=0;x<193;){
      const w=6+rand(11),h=10+rand(23)+(!layer&&x>119?9:0);
      const y=49-h+5*layer;
      r(paint,x,y,w,55-y);
      r(tint(paint,sky,.42),x,y,3,55-y);
      if(rand(4)===0){
        r(paint,x+2,y-3,w-5,4);l(paint,x+4,y-10,x+4,y-2);r(red,x+4,y-10);
      }
      for(let i=2;i<w-1;i+=3)for(let j=2;j<h;j+=4){
        if(rand(4))r(rand(5)?tint(paint,haze,.26):lit,x+i,y+j,1+rand(2),2);
      }
      x+=w+1;
    }
  }
  r(coal,0,53,192,19);
  for(let i=0;i<117;i++)r([navy,far,'#444b70'][rand(3)],rand(192),54+rand(18),2+rand(8));
  for(let i=0;i<25;i++)r(i%3?lit:milk,106+rand(85),57+rand(15),1+rand(5),1);
  if(role==='courier'){
    // Stair-stepped facade with a wood-burning oven, tiled awning and
    // a little delivery scooter parked under the illuminated shop sign.
    r(coal,130,4,65,52);r('#553057',133,7,60,47);
    r('#c95148',135,10,58,43);r('#f68953',136,25,57,28);
    r(coal,131,4,61,3);r(sun,135,7,57);
    r(coal,136,10,55,13);r(rust,137,11,52,11);
    text('SOFIA',147,13,coal);text('SOFIA',147,12,milk);
    d(sun,141,16,3);d(red,141,16,1);d(sun,183,16,3);d(red,183,16,1);
    r(coal,138,30,53,23);r(rust,139,32,35,16);r('#ff794b',141,33,31,14);
    g(152,40,18,sun,.5);
    d(coal,164,42,6,5);r(red,160,41,9,5);r(sun,161,42,6,4);r(milk,163,44,3,2);
    r(milk,141,45,31,2);r(coal,153,32,2,16);r(coal,177,32,12,21);
    r('#498692',178,34,10,13);p(mint,178,40,188,35,188,38,178,44);
    r(milk,178,44,2);r(rust,137,49,37,3);
    for(let i=0;i<10;i++){
      const x=134+6*i,c=i%2?milk:red;
      p(c,x,24,x+6,24,x+2,31,x-4,31);r(c,x-4,30,6,3);r(i%2?sun:rust,x-3,33,4);
    }
    r(coal,130,23,62);r(sun,131,24,61);
    for(const x of [118,142]){d(coal,x,59,6);d(steel,x,59,4);d(navy,x,59,2);r(ice,x,58,2);}
    r(coal,109,38,16,14);r(rust,110,39,14,12);r(red,110,41,13,8);r(milk,110,42,13,2);
    r(coal,112,49,18,3);r(sun,110,53,21,4);r(red,110,56,29,2);
    p(sun,133,58,139,44,142,44,145,53,139,58);l(coal,139,47,136,42,132,42);
    r(white,141,45,3,2);g(144,46,7,milk,.65);
    r(white,112,53,10);r(red,109,53,3,3);
    l(coal,101,13,112,18,121,18,132,14);
    for(const [x,y] of [[104,15],[112,18],[120,18],[127,16]]){r(milk,x,y,1,2);g(x,y,4,sun,.45);}
  }else if(role==='robber'){
    // Bank frontage with marble steps and a cutaway of the safe.
    p(coal,104,23,145,3,188,23);p(steel,110,21,145,6,182,21);
    p(navy,116,20,145,9,175,20);text('BANK',134,13,milk);
    r(coal,105,22,82,34);r(lavender,107,22,78,2);r(violet,109,24,74);
    for(let i=0;i<5;i++){const x=111+i*16;r(steel,x,26,5,24);r(ice,x,26,2,24);r(white,x-2,25,9,2);r(lavender,x-1,49,7,2);}
    for(let i=0;i<3;i++)r(i%2?steel:lavender,108-2*i,51+i*2,76+i*4,2);
    r(coal,131,27,31,29);r(rust,133,29,27,26);r(sun,135,31,23,24);
    g(143,43,16,sun,.5);r(milk,140,48,15,4);r(sun,136,51,18,3);
    for(const [w,c] of [[19,coal],[17,steel],[15,ice],[14,navy],[12,steel],[10,navy]])d(c,161,46,w);
    for(const [x,y] of [[161,34],[161,58],[149,46],[173,46],[153,38],[169,38],[153,54],[169,54]]){
      l(steel,161,46,x,y);r(ice,x,y,2,2);
    }
    d(coal,161,46,6);d(lavender,161,46,5);d(steel,161,46,4);d(coal,161,46,2);
    r(coal,113,52,24,11);r(jade,114,53,22,8);r(mint,116,54,18,4);r(milk,122,53,5,9);
  }else if(role==='officer'){
    // Blue lights reflected in the road, glass, two wheels, divided body.
    p(coal,100,48,114,43,127,31,159,30,172,41,187,44,190,58,100,58);
    p(white,103,48,117,45,129,33,157,33,171,43,186,46,186,53,103,54);
    p(navy,122,44,130,35,144,35,144,44);p(navy,147,35,156,35,166,44,147,44);
    p(steel,131,35,136,35,129,44,123,44);p(blue,147,35,155,35,161,41,147,38);
    r(blue,101,48,85,5);r(ice,105,49,75);r(red,181,44,6,4);
    r(milk,101,46,12,3);g(104,48,12,milk,.57);r(steel,100,54,90,2);
    for(const x of [120,170]){d(coal,x,56,7);d(steel,x,56,4);d(navy,x,56,2);r(white,x-2,54,3);}
    r(coal,132,29,20,3);r(red,133,27,8,3);r(blue,143,27,8,3);
    for(let i=0;i<3;i++){g(136,28,15,red,.45,8);g(148,28,15,blue,.35,9);}
    r(white,135,27,3);r(white,145,27,3);
    p(sun,140,47,143,45,147,47,147,51,143,54,140,51);
    for(let i=0;i<9;i++)r(i%2?blue:red,105+rand(80),62+rand(10),4+rand(9));
  }else{
    // Rooftop lookout, wind-blown coat and an aerial against the moon.
    r(coal,97,56,95,16);r(steel,98,55,96,2);
    l(coal,176,55,176,3);r(lavender,176,4,1,19);r(coal,165,8,24);r(coal,168,12,18);
    l(navy,166,55,176,22,185,55);
    p(coal,133,26,144,24,151,28,160,44,172,49,152,49,150,56,132,56,135,39,128,35);
    p(navy,146,28,153,42,162,47,150,47);p(violet,135,26,143,24,137,31);
    d(coal,141,20,6,7);r(coal,133,16,13,4);r(lavender,134,21,4,1);
    l(red,135,25,144,26,155,23,164,25);l(rust,140,26,145,27,154,25,160,24,166,27);
    r(coal,118,28,21,4);r(steel,117,28,13);r(coal,122,26,6,2);
    d(red,121,29,2);g(121,29,6,red,.6);
  }
  for(const x of [23,74]){r(coal,x,19,2,39);r(coal,x-4,21,10,2);}
  l(coal,0,22,24,20,45,26,56,26,74,20,88,23,108,24);
  const ctx=image.getContext('2d'),shadow=ctx.createLinearGradient(0,0,144,0);
  shadow.addColorStop(0,'#0a1025fd');shadow.addColorStop(.4,'#13142edb');
  shadow.addColorStop(.83,'#17142a38');shadow.addColorStop(1,'#17142a00');
  ctx.fillStyle=shadow;ctx.fillRect(0,0,192,72);
  return image;
}

// One transparent cel aligned to the illustration. The phone fades this in
// and out twice when the story opens. No render loop while reading a brief.
export function shiftLights(role){
  const {image,rect:r,line:l,glow:g,poly:p}=board(192,72);
  image.setAttribute('aria-hidden','true');
  image.className='shift-art shift-lights';
  if(role==='courier'){
    p('#ffed9438',144,45,190,41,192,55,144,47);
    r(milk,141,45,4,2);g(144,46,11,sun,.84,6);g(181,58,27,sun,.35,3);
    for(const x of [141,183])g(x,16,9,sun,.67);
  }else if(role==='robber'){
    for(const [x,y] of [[153,31],[132,54],[169,54]]){
      g(x,y,7,ice,.65);l(white,x-2,y,x+2,y);l(white,x,y-2,x,y+2);
    }
    g(145,18,24,milk,.33,6);
  }else if(role==='officer'){
    g(136,28,23,red,.73,15);g(148,28,22,blue,.77,15);
    for(let i=0;i<4;i++)r(i%2?ice:white,133+i*5,27,2,2);
    g(127,66,24,red,.45,3);g(158,65,21,blue,.52,4);
  }else{
    r(red,176,3,2,1);g(177,4,6,red,.64);
    g(121,29,17,red,.68,6);l('#ffae9c',116,29,126,29);r(white,120,28,2,3);
  }
  return image;
}

// Classify by the concrete object first. A courier can handle a register,
// collect a printed receipt and work on a computer in the very same episode.
const symbols={
  badge:'Ausweis',report:'Bericht',medkit:'Notfallset',chart:'Karte',bread:'Brot',
  rotor:'Heli',apron:'Landen',relay:'Südhof',sole:'Spur',collar:'Sender',case:'Kiste',
  till:'Kasse',slip:'Beleg',signal:'PC',cinema:'Kino',train:'Bahn',fly:'Flug',
  drive:'Fahrt',timing:'Timing',quiet:'Deckung',inspect:'Prüfen',target:'Ziel',
  take:'Abholen',drop:'Abgeben',theft:'Beute',rescue:'Helfen',arrest:'Zugriff',
  food:'Pizza',letter:'Post',coffee:'Café',record:'Musik',photo:'Foto',key:'Schlüssel',
  tool:'Werkzeug',bank:'Bank',home:'Haus',radio:'Funk',dispatch:'Beruf',
  talk:'Reden',door:'Ausgang',pack:'Tasche',safe:'Tresor',call:'Anruf',coast:'Küste',bridge:'Brücke',guard:'Wache'
};
export function stepPicture(t){
  if(t.air)return t.air==='drop'?'relay':t.air==='land'?'apron':'rotor';
  if(t.clue==='case')return 'case';
  if(t.clue==='track')return 'sole';
  if(t.clue==='beacon')return 'collar';
  if(['signal','drive','fly','train','target','rescue','quiet','arrest','timing'].includes(t.kind))return t.kind;
  if(t.at==='cinema')return 'cinema';
  const label=t.label||'';
  if(/ausweis/i.test(label))return 'badge';
  if(/befragen|(?:er)?fragen\b|sprechen\b|aussage aufnehmen|einweisen\b/i.test(label))return 'talk';
  if(/bericht|aussagen abgeben|fall abschliessen|meldung ergänzen|beweise vorlegen|dossier|vertrag\b/i.test(label))return 'report';
  if(/rettungsset/i.test(label))return 'medkit';
  if(/flugkarte|wetterkarte/i.test(label))return 'chart';
  if(/peilsender/i.test(label))return 'collar';
  if(/kiste|kühlbox/i.test(label))return 'case';
  if(/brot\b|brote\b/i.test(label))return 'bread';
  if(/margherita/i.test(label))return 'food';
  if(/kasse|wechselgeld/i.test(label))return 'till';
  if(/bon\b|ticket|zettel|quittung|beleg|rechnung|formular|liste/i.test(label))return 'slip';
  if(/schlüssel/i.test(label))return 'key';
  if(/foto|kamera|bild|filmdose/i.test(label))return 'photo';
  if(/pizza|ofen|blech|calzone/i.test(label))return 'food';
  if(/brief|umschlag|postkarte/i.test(label))return 'letter';
  if(/tasse|kaffee|eistee|limonade/i.test(label))return 'coffee';
  if(/schallplatte|musik|vinyl/i.test(label))return 'record';
  if(/radio|funkgerät|funkkanal/i.test(label))return 'radio';
  if(/werkzeug|reparieren|schraub|kit\b/i.test(label))return 'tool';
  if(t.kind==='inspect'&&t.at==='bank')return 'bank';
  if(t.kind==='inspect'&&t.at==='flat')return 'home';
  return symbols[t.kind]?t.kind:'inspect';
}
export const stepWord=t=>symbols[stepPicture(t)];
export function workIcon(id){
  if(id==='pistol'||id==='file'||id==='cash'||id==='bag'||id==='phone'){
    const image=gearArt(id);
    image.className='work-icon';
    return image;
  }
  const {image,rect:r,line:l,poly:p,disk:d}=board(24,24);
  image.className='work-icon';
  image.setAttribute('aria-hidden','true');
  d('#08102473',12,21,9,1);
  const box=(x,y,w,h,c)=>{r(coal,x-1,y-1,w+2,h+2);r(c,x,y,w,h);};
  if(id==='badge'){
    box(2,6,20,14,blue);r(white,3,7,18,11);r(navy,3,7,18,2);box(10,2,4,5,steel);r(ice,11,3,2,2);
    r(steel,4,10,7,7);r(sun,6,11,3,3);r(navy,5,14,5,3);
    r(steel,13,11,6,2);r(blue,13,14,4);r(steel,13,16,7);
  }else if(id==='report'){
    box(4,4,15,18,rust);r(sun,4,4,14,16);r(white,6,6,10,13);box(8,2,7,4,steel);r(ice,10,3,3,1);
    for(let i=0;i<3;i++)r(steel,8,9+3*i,7-i);
    d(navy,17,16,6);d(jade,17,16,5);
    for(let i=0;i<2;i++)l(mint,14,16+i,16,18+i,20,13+i);
  }else if(id==='medkit'){
    box(8,3,8,5,ice);r(navy,10,4,4,3);box(2,7,20,14,rust);r(red,3,7,17,12);r(sun,4,8,15);
    r(white,10,9,4,9);r(white,7,12,10,3);r(milk,2,12,2,3);r(milk,20,12,2,3);
  }else if(id==='chart'){
    p(coal,1,5,8,2,15,5,23,2,23,19,16,22,9,19,1,22);
    p(milk,2,6,8,4,15,7,22,4,22,18,16,20,9,17,2,20);p(mint,9,4,15,7,15,20,9,17);
    l(blue,2,18,7,11,13,14,17,8,21,8);d(rust,16,9,4);d(red,16,8,3);d(white,16,8,1);p(rust,13,11,19,11,16,15);
  }else if(id==='bread'){
    d(coal,12,13,11,7);d(rust,12,13,10,6);d(sun,12,12,9,5);
    for(const x of [6,10,14]){l(rust,x,13,x+2,9);l(milk,x+1,13,x+3,9);}
  }else if(id==='crane'){
    box(6,5,4,15,sun);r(rust,6,5,1,15);r(white,9,6,1,13);
    for(let i=7;i<=17;i+=4)l(rust,6,i,9,i+2);
    l(milk,8,1,19,6);l(milk,8,1,2,6);r(red,7,1,3,2);
    box(2,5,20,2,sun);box(2,8,4,4,steel);box(8,8,5,5,navy);r(ice,9,8,3,3);
    r(white,18,7,1,6);r(sun,17,12,3,2);l(white,15,16,18,14);l(white,21,16,18,14);
    box(14,16,9,5,jade);r(mint,14,16,9);r(white,16,17,1,3);r(ice,20,17,1,3);r(steel,4,20,8,2);
  }else if(id==='workzone'){
    box(2,7,20,9,milk);r(white,3,8,17,2);
    for(const x of [3,10,17])p(red,x,14,x+3,8,x+5,8,x+2,14);
    for(const x of [4,17]){r(steel,x,16,3,6);r(coal,x-2,20,7,2);d(sun,x+1,5,3);d(white,x,4,1);}
  }else if(id==='rotor'){
    r(white,2,4,17);r(steel,9,5,2,4);r(sun,9,3,2,2);
    p(mint,2,13,6,8,14,8,17,11,21,8,23,8,22,13,15,14,13,17,4,17);
    p(navy,3,13,7,9,10,9,9,13);r(steel,11,9,3,4);r(jade,6,15,8,2);
    r(red,20,7,3,2);r(white,6,17,1,2);r(white,12,17,1,2);
    r(white,4,19,12);r(sun,4,14,3);
  }else if(id==='apron'){
    d(mint,12,12,10);d(navy,12,12,8);
    r(milk,7,7,3,11);r(milk,14,7,3,11);r(milk,9,11,6,3);
  }else if(id==='relay'){
    box(5,11,14,9,white);r(steel,9,14,5,6);r(sun,10,15,3,4);
    r(steel,17,3,2,8);r(red,16,2,4,3);r(milk,17,2,2);
    p(rust,1,13,11,4,13,4,23,13);p(red,2,11,11,4,13,4,22,11);
    r(milk,9,8,5);
  }else if(id==='case'){
    box(8,5,8,4,steel);r(navy,10,6,4,3);box(3,8,18,12,rust);
    r('#d67b32',3,8,18,10);r(navy,3,12,18);r(sun,10,8,4,12);r(milk,10,8,4);
    for(const x of [5,17]){r(steel,x,8,2,12);r(ice,x,11,2,4);}
  }else if(id==='sole'){
    d(rust,13,17,4);d(milk,13,17,3);d(milk,12,12,4,3);d(sun,11,10,7,3);
    for(let i=0;i<4;i++)d(milk,4+i*5,6-Math.min(i,2),i?1.8:2.4);
  }else if(id==='collar'){
    r(ice,7,2,2,6);box(5,6,14,15,steel);r(coal,6,7,12,13);r(red,7,8,10,5);r(milk,9,9,4);
    for(let i=0;i<3;i++)r(ice,8,14+i*2,8);
  }else if(id==='fuel'){
    box(3,3,12,17,red);
    r(milk,3,3,12,1);r(rust,13,5,2,15);box(5,6,7,5,ice);r(white,6,6,4,1);
    r(steel,2,19,15,3);r(white,4,19,11,1);
    for(let i=0;i<2;i++)l(ice,15,12+i,17,12+i,17,17+i,21,17+i,21,8+i,17,4+i);
    r(sun,19,7,4,4);r(milk,20,7,1,3);r(milk,6,14,5,2);
  }else if(id==='cell'){
    box(2,3,20,18,navy);
    for(const x of [3,8,13,18]){r(steel,x,4,3,16);r(ice,x,4,1,16);}
    r(ice,2,3,20,2);r(steel,2,18,20,2);
    box(14,10,7,6,sun);r(coal,17,12,2,3);
  }else if(id==='ladder'){
    for(const x of [5,16]){box(x,2,3,20,rust);r(sun,x,2,1,20);}
    for(let y=4;y<=19;y+=5){r(sun,6,y,11,2);r(milk,6,y,11,1);}
  }else if(id==='pass'){
    box(2,5,20,14,ice);r(blue,2,5,20,3);
    d(rust,7,12,2);d(rust,7,17,4,2);
    for(let y=10;y<16;y+=3)r(navy,13,y,7,1);
    r(sun,15,16,5,2);
  }else if(id==='till'){
    box(6,4,10,7,steel);r(coal,7,5,8,4);r(mint,9,6,5,2);
    r(white,17,4,3,7);r(violet,17,6,3,1);r(violet,17,8,3,1);
    box(3,14,18,6,rust);r(red,3,15,18,3);r(milk,10,18,4,1);
    p(ice,6,10,19,10,21,15,3,15);
    for(let i=0;i<3;i++){r(navy,6+i*3,11,2);r(steel,5+i*3,13,2);}
    r(jade,15,11,3,3);
  }else if(id==='slip'){
    box(5,4,14,16,milk);r(white,5,4,12,14);r(sun,5,4,14,3);
    for(let x=5;x<19;x+=4)r(coal,x,19,2,2);
    for(let y=9;y<15;y+=2){r(steel,7,y,6);r(navy,15,y,2);}
    r(rust,11,16,6);r(white,7,3,2);
  }else if(id==='signal'){
    box(3,4,18,13,steel);r(ice,3,4,18,11);r(navy,5,6,14,8);
    l(mint,6,11,9,11,9,8,13,8,13,11,17,11);r(milk,6,10,2,2);r(sun,16,10,2,2);
    r(white,18,15,2);r(steel,10,17,4,2);r(coal,2,19,20,3);r(white,3,19,18,2);
    for(let i=4;i<20;i+=3)r(steel,i,19,2);
  }else if(id==='cinema'){
    box(3,10,18,10,navy);r(milk,3,10,18,2);r(coal,3,13,18);
    r(red,3,15,18,4);r(pink,4,15,5,2);r(sun,11,15,7,2);
    l(coal,2,7,20,2,21,5,3,10,2,7);
    for(let i=0;i<6;i++){const x=3+3*i,y=7-Math.round(i*.87);r(i%2?white:navy,x,y,3,3);}
    for(let i=0;i<6;i++)r(i%2?white:navy,3+i*3,10,3,2);
  }else if(id==='train'){
    box(5,3,14,15,red);r(white,6,3,12,13);r(rust,8,4,8,2);r(milk,10,4,4);
    r(navy,6,7,12,6);r(blue,7,7,4,4);r(ice,13,7,4,4);
    r(red,6,13,12,4);r(milk,7,14,2,2);r(milk,15,14,2,2);
    l(ice,8,18,5,21);l(ice,16,18,19,21);r(steel,7,20,10);
  }else if(id==='drive'){
    box(3,10,18,8,red);p(milk,4,10,7,5,17,5,20,10);
    p(blue,6,10,8,6,16,6,18,10);r(white,7,9,4);
    r(navy,8,14,8,2);r(milk,4,12,3,2);r(milk,17,12,3,2);
    r(steel,3,17,18);r(coal,4,18,4,3);r(coal,16,18,4,3);
  }else if(id==='fly'){
    p(ice,3,12,3,9,11,7,16,2,20,2,21,5,16,10,15,20,12,22,11,14,7,17,7,21,4,21,3,16,7,12);
    p(white,4,9,12,7,18,2,20,3,7,15);l(blue,15,11,13,20);r(red,3,9,2,2);r(red,12,19,3,2);
  }else if(id==='timing'||id==='quiet'){
    if(id==='timing'){r(steel,10,2,4,5);r(milk,9,2,6,2);}
    d(coal,12,13,9);d(id==='timing'?sun:mint,12,13,8);d(navy,12,13,6);
    if(id==='timing'){l(white,12,8,12,13,16,15);r(red,11,12,3,2);}
    else {d(white,12,13,5,3);d(navy,12,13,2);l(coal,5,4,20,19);l(red,5,5,20,20);}
  }else if(id==='target'||id==='inspect'){
    if(id==='inspect'){
      for(let i=0;i<4;i++)l(i===1?sun:rust,12+i,14,18+i,20);
      d(coal,10,10,8);d(ice,10,10,7);d(steel,10,10,5);r(white,7,8,3,2);r(ice,6,10,2);
    }else{
      d(white,12,12,9);d(red,12,12,8);d(navy,12,12,6);d(sun,12,12,2);
      for(let i=1;i<=5;i++){r(white,i,12,2);r(white,22-i,12,2);r(white,12,i,1,2);r(white,12,22-i,1,2);}
    }
  }else if(id==='rescue'){
    box(8,5,8,4,ice);r(navy,10,6,4,2);box(3,8,18,12,red);r(rust,3,18,18,2);
    r(white,10,10,4,8);r(white,8,12,8,4);
  }else if(id==='arrest'){
    for(const x of [7,17]){d(ice,x,13,5);d(navy,x,13,3);r(steel,x-2,6,4,3);r(sun,x,7);}
    l(ice,7,6,11,4,16,6);r(white,4,9,3);r(white,14,9,3);
  }else if(id==='theft'){
    p(jade,6,4,18,4,15,8,21,16,20,20,5,20,3,17,9,8);
    r(sun,8,7,9,2);d(mint,12,15,6,5);d(sun,12,15,4);
    r(milk,11,12,2,6);r(rust,10,14,4);r(rust,10,16,4);
  }else if(id==='food'){
    p(rust,3,4,22,4,13,22);p(milk,4,5,20,5,13,20);p(sun,5,6,19,6,13,18);
    r('#ff8845',3,4,18,3);r(milk,5,4,15);d(red,10,9,2);d(red,15,10,2);d(red,13,15,1);
  }else if(id==='letter'){
    box(3,6,18,13,ice);r(white,3,6,18,4);l(steel,3,7,12,13,20,7);l(steel,3,18,9,12);l(steel,20,18,15,12);d(red,12,13,2);
  }else if(id==='coffee'){
    box(15,9,6,7,white);r(navy,16,11,4,3);box(4,8,13,11,milk);r(red,4,11,13,5);
    r(white,6,8,2,9);r(white,3,19,16);l(ice,9,6,8,4,9,2);l(ice,13,6,12,4,13,3);
  }else if(id==='record'){
    d(coal,12,12,10);d(violet,12,12,9);d(navy,12,12,8);p(lavender,12,12,3,10,7,5);
    p(steel,12,12,21,15,18,18);d(pink,12,12,4);d(milk,12,12,1);
  }else if(id==='photo'){
    box(8,5,8,3,steel);box(3,8,18,11,ice);r(navy,3,11,18,6);d(coal,12,13,5);
    d(blue,12,13,3);r(white,11,11,2,2);r(red,17,9,2,1);
  }else if(id==='key'){
    d(sun,8,8,6);d(navy,8,8,3);
    for(let i=0;i<4;i++)l(i%2?milk:sun,9+i,11,17+i,19);r(sun,15,18,4,3);r(sun,13,15,2,4);
  }else if(id==='tool'){
    for(let i=0;i<4;i++)l(i===2?white:ice,3+i,18,15+i,6);d(ice,16,7,5);r(navy,16,2,6,5);
    d(steel,5,18,3);r(white,4,17,2,2);
  }else if(id==='radio'){
    r(white,7,2,2,6);box(5,7,14,14,steel);r(navy,7,9,10,5);r(mint,8,10,8,3);
    for(let i=0;i<3;i++)r(ice,8,15+2*i,8);r(red,13,6,4,2);
  }else if(id==='bank'||id==='home'){
    const bank=id==='bank';
    p(bank?ice:red,2,10,12,2,22,10);r(bank?steel:milk,5,10,14,9);
    for(let i=0;i<3;i++)r(bank?white:navy,6+5*i,11,2,bank?8:4);
    if(!bank)r(rust,10,12,4,7);
    r(white,3,19,18,2);
  }else if(id==='call'){
    box(6,2,12,20,steel);r(ice,7,4,10,14);r(blue,8,6,8,7);r(coal,10,2,4);r(milk,11,19,2,2);
    for(const i of [8,9,10,11,12,13])r(mint,i,14,1,2);
    for(const x of [2,20]){r(mint,x,9,2,6);r(milk,x===2?0:23,10,1,4);}
  }else if(id==='speaker'){
    r(ice,2,9,5,7);p(white,6,9,13,4,13,21,6,16);
    l(mint,15,9,17,11,17,14,15,16);
    l(mint,17,6,21,10,21,15,17,19);
    l(mint,18,6,22,10,22,15,18,19);
  }else if(id==='talk'){
    box(10,10,12,8,jade);r(jade,16,18,3,3);r(mint,11,11,10,5);
    box(2,4,15,9,white);r(white,5,13,3,3);for(let i=0;i<3;i++)r(navy,5+i*4,8,2,2);
  }else if(id==='pack'){
    box(8,3,8,4,steel);r(coal,10,4,4,2);box(4,7,16,14,rust);r(red,5,7,14,12);
    r(sun,6,8,12,1);box(6,14,12,6,rust);r(sun,7,14,10,1);r(white,14,14,2,2);
    r(milk,10,10,4,2);
  }else if(id==='stairs'){
    for(let i=0;i<4;i++){
      r(steel,2+5*i,17-4*i,5,4+i*4);r(ice,2+5*i,17-4*i,5,2);
      r(navy,6+5*i,19-4*i,1,2+i*4);
    }
    for(let i=0;i<3;i++)l(mint,11,2+i,4,9+i);
    r(milk,3,5,2,7);r(milk,3,10,7,2);
  }else if(id==='door'){
    box(4,3,13,18,ice);r(navy,6,5,9,16);p(steel,6,5,12,7,12,19,6,21);r(milk,9,12,2,2);
    r(jade,12,11,10,4);r(mint,12,11,10,2);p(mint,18,7,23,12,18,17);
  }else if(id==='safe'){
    box(3,4,18,16,steel);r(ice,4,4,15,1);box(5,7,14,11,navy);
    for(const y of [7,14])r(ice,3,y,4,3);
    d(white,13,12,5);d(steel,13,12,4);r(navy,11,11,5,2);r(sun,12,10,2,4);
  }else if(id==='coast'){
    for(let i=0;i<3;i++)r(i%2?ice:blue,2,18+2*i,20,1);
    p(rust,2,12,22,12,18,18,6,18);r(white,3,12,18,2);box(7,8,10,4,milk);
    r(steel,8,9,5,2);r(mint,14,9,2,2);r(white,10,3,2,5);r(red,12,3,5,3);
  }else if(id==='bridge'){
    r(blue,1,19,22,3);r(ice,12,20,7,1);r(mint,4,19,5,1);
    for(const x of [5,17]){r(rust,x-1,4,4,17);r(red,x,4,2,17);r(milk,x,3,2,2);}
    l(sun,0,13,6,5,11,10,13,10,18,5,23,13);r(ice,1,14,22,2);r(steel,1,16,22,1);
    for(const x of [8,11,14,16])r(white,x,10,1,4);
  }else if(id==='guard'){
    p(milk,4,5,12,2,20,5,19,15,12,22,5,15);p(blue,6,6,12,4,18,6,17,14,12,19,7,14);
    p(white,12,6,14,10,17,10,14,12,15,16,12,14,9,16,10,12,7,10,10,10);
  }else if(id==='dispatch'){
    box(8,4,8,5,sun);r(coal,10,6,4,2);box(3,8,18,12,rust);r(sun,3,8,18,5);r(milk,10,12,4,4);
  }else if(id==='fork'){
    for(let i=0;i<3;i++){
      l(mint,11+i,21,11+i,13,4+i,6);
      l(sun,11+i,15,19+i,7);
    }
    p(mint,2,4,11,4,2,13);p(sun,22,4,22,13,13,4);
    r(white,4,5,4,1);r(milk,17,5,4,1);
  }else if(id==='spoons'){
    d(coal,10,7,6,7);d(rust,10,7,5,6);d(sun,9,6,4,5);r(milk,7,4,2,4);r(white,9,2,2,1);
    r(coal,8,12,5,10);r(sun,9,11,3,10);r(milk,9,13,1,6);
    l(white,15,12,21,12);l(white,18,9,18,15);r(milk,17,11,3,3);
  }else if(id==='plate'){
    d(steel,12,18,11,3);d(ice,12,17,11,2);d(blue,12,17,8,1);
    p(rust,3,11,20,11,16,17,7,17);p(red,4,11,18,11,14,16,8,16);
    r(white,3,10,17,2);r(milk,8,12,1,3);
    for(const x of [6,11,16])l(ice,x,8,x+2,6,x,4,x+1,3);
  }else if(id==='icecream'){
    p(rust,5,10,19,10,12,23);p(sun,6,11,17,11,12,21);
    for(const y of [13,16,19])r(milk,y-5,y,3,1);
    d(milk,8,9,5);d(pink,15,9,5);d(mint,12,5,4);
    r(white,10,3,3,2);r(red,17,5,2,3);r(white,6,7,2,2);
  }else if(id==='umbrella'){
    l(sun,12,3,12,19,10,21,8,19,8,17);r(milk,13,4,1,15);
    p(rust,1,13,4,7,10,4,14,4,20,7,23,13);
    p(red,1,12,4,7,11,4,18,6,20,12);p(milk,7,12,9,7,12,4,15,7,17,12);
    for(const [x,y] of [[2,2],[17,1],[19,15],[2,15]])l(ice,x,y+2,x+1,y);
  }else if(id==='bear'||id==='cat'){
    const cat=id==='cat',fur=cat?'#ffad61':'#d48655',dark=cat?rust:'#934147';
    for(const x of [5,18]){
      if(cat){p(fur,x-3,12,x-2,2,x+4,9);r(pink,x-1,6,2,3);}
      else {d(dark,x,6,4);d(fur,x,6,3);d(pink,x,6,2);}
    }
    d(dark,12,13,10,8);d(fur,12,12,9,8);d(milk,12,15,5,3);
    for(const x of [7,15]){r(coal,x,10,2,3);r(white,x,10,1,1);}
    r(coal,11,13,3,2);r(red,8,19,8,2);
    if(cat)for(const y of [14,16]){r(milk,1,y,5,1);r(milk,18,y,5,1);}
  }else if(!drawCityIcon(id,{rect:r,line:l,poly:p,disk:d})){
    box(4,7,16,13,'#cb7a4b');r(sun,4,7,16,7);r(milk,10,7,4,6);r(rust,4,13,16);r(white,6,15,4,3);
    const put=id==='drop';
    for(let i=0;i<2;i++){
      r(put?mint:ice,15,put?2:3,3,6);
      l(put?mint:ice,12+i,put?5:6,16,put?9:2,20-i,put?5:6);
    }
  }
  return image;
}

