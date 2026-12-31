// Public planters grow on the game clock. Only altered beds and real basket
// contents are saved. The customer list and payouts always come from the world.
import { parkSites, festivalTask } from './parks.mjs';
import { lichtAddress } from './licht.mjs';
import { teaHut } from './alpen.mjs';
import { cut } from './moments.mjs';

export const crops=[
  {name:'Erdbeeren',key:'berry',color:0xff4d61,seconds:75,food:12},
  {name:'Minze',key:'mint',color:0x4ed198,seconds:55,drink:16},
  {name:'Tomaten',key:'tomato',color:0xff7041,seconds:95,food:14},
  {name:'Sonnenblumen',key:'sun',color:0xffcd39,seconds:124},
  {name:'Lavendel',key:'lavender',color:0xbd89ff,seconds:108},
  {name:'Heidelbeeren',key:'blue',color:0x799bff,seconds:82,food:12}
];
export const gardens=parkSites.map(p=>({id:p.plot.id,name:'Beet · '+p.park,x:p.plot.x,z:p.plot.z+1.92,
  n:p.n,source:p.plot,initial:p.n%crops.length,kind:'garden',alias:'Stadtgarten Hochbeet Pflanzen Ernten Gemeinschaftsgarten'}));
const orders=[
  [-10,2,'Erdbeertörtchen',[0,0],28,'Ari hat dir ein Törtchen eingepackt.','meal'],
  [-14,3,'Eistee im Glashaus',[1,1],24,'Die erste Kanne geht aufs Haus.','water'],
  [-15,0,'Marktsuppe',[2,2],36,'Zum Dank bekommst du Suppe für unterwegs.','meal'],
  [-13,4,'Stillleben im Atelier',[3,3],48,'Das gelbe Licht in den Blüten fehlte dem Bild.'],
  [-10,5,'Duftkissen im Hotel',[4,4],46,'Die ganze Etage duftet jetzt nach Sommer.'],
  [-11,5,'Beerenshake',[5,5],32,'Eine kalte Flasche für den Rückweg.','water'],
  [-10,-1,'Gruss aus dem Park',[3,4],64,'Die Blumen stehen jetzt am Fenster auf Station drei.'],
  [-12,2,'Terrassenmenü',[1,2],58,'Die Tische auf der Terrasse sind alle besetzt.'],
  [-10,0,'Premierenbouquet',[3,4,3],92,'Das Publikum hat noch eine Zugabe bekommen.'],
  [-9,1,'Marmeladenstand',[0,5,0],86,'Der erste Topf ist schon fast ausverkauft.'],
  [-11,0,'Frühstück über der Stadt',[0,1,5],98,'Die erste Schicht im Turm hat jetzt Pause.'],
  [null,null,'Gipfeltee',[1,4,5],168,'Die Hütte verteilt jetzt heissen Tee am Ausgang.','water']
];
export const kitchens=orders.map(([x,z,title,items,fee,text,gift],n)=>{
  const b=x===null?{...teaHut,z:teaHut.z-2.79}:lichtAddress('b:licht:'+x+':'+z+':0');
  const p=b.door||b;
  return {id:'harvest:'+n,x:p.x,z:p.z,name:title+' · '+b.name,n,title,items,fee,text,gift,kind:'harvest',
    alias:'Ernte Garten Lieferung '+items.map(i=>crops[i].name).join(' ')};
});
const distance=(s,p)=>Math.hypot(s.x-p.x,s.z-p.z);
const smallCount=(v,max)=>Number.isInteger(v)&&v>0?Math.min(v,max):0;
const tell=(s,text)=>s.events.push({type:'notification',text});
const cropFor=(s,p)=>s.gardens.beds[p.n]?.crop??p.initial;
export const ready=(s,p)=>(s.gardens.beds[p.n]?.at??0)<=s.time;
const tasks=(s,o)=>o.items.every((i,n)=>s.gardens.stock[i]>=o.items.slice(0,n+1).filter(j=>j===i).length);
export function restoreGardens(raw,time){
  const data={beds:{},stock:crops.map((_,i)=>smallCount(raw?.stock?.[i],30)),
    sales:kitchens.map((_,i)=>smallCount(raw?.sales?.[i],1e6)),picks:smallCount(raw?.picks,1e7)};
  const f=raw?.festival;
  data.festival=Number.isSafeInteger(f?.day)&&f.day>0&&f.day<10000000&&[0,1,2,3].includes(f.done)
    ?{day:f.day,done:f.done,follow:f.follow!==false}:null;
  for(const p of gardens){
    const b=raw?.beds?.[p.n];
    if(!Number.isInteger(b?.crop)||!crops[b.crop]||!Number.isFinite(b.at))continue;
    data.beds[p.n]={crop:b.crop,at:Math.max(0,Math.min(b.at,time+crops[b.crop].seconds)),wet:b.wet===true};
  }
  return data;
}
export function gardenPhase(s,p){
  const crop=cropFor(s,p),bed=s.gardens.beds[p.n];
  const left=Math.max(0,(bed?.at||0)-s.time);
  return {crop,left:Math.ceil(left),phase:!left?2:left>crops[crop].seconds*.66?0:1,wet:!!bed?.wet};
}
function water(s,b){
  b.wet=true;
  b.at=s.time+.54*(b.at-s.time);
  s.saveDue=true;
}
export function waterInRain(s){
  if(s.weather!=='rain'||s.rainTick===Math.floor(s.time))return;
  s.rainTick=Math.floor(s.time);
  for(const b of Object.values(s.gardens.beds))if(!b.wet&&s.time<b.at)water(s,b);
}
const onFoot=s=>!s.interior&&!s.inCar&&!s.onRoof&&!s.swimming&&!s.jumpAge&&!s.swing&&!s.crossing&&!s.parkRound&&!s.downhill&&
  !s.seat&&!s.aiming&&!s.stars&&!s.climb&&!s.defeat&&!s.jail&&!s.detained&&!s.onTrain&&!s.busRide;
export function localGarden(s){
  if(!onFoot(s))return null;
  return gardens.find(p=>Math.abs(p.source.x-s.x)<3.32&&distance(s,p.source)<3.35);
}
export function plant(s,p,i){
  if(localGarden(s)!==p||!Number.isInteger(i)||!crops[i]||ready(s,p)||cropFor(s,p)===i)return false;
  s.gardens.beds[p.n]={at:s.time+crops[i].seconds,crop:i,wet:false};
  s.gesture={pose:'plant',at:s.time};
  s.saveDue=true;
  return true;
}
export function gardenAction(s){
  if(!s.gardens||s.x> -465||!onFoot(s))return null;
  const p=localGarden(s);
  if(p){
    const {crop,left,wet}=gardenPhase(s,p),name=crops[crop].name;
    const info={id:'garden:book:'+p.n,label:'Gartenbuch',x:p.x,z:p.z};
    if(!left&&s.gardens.stock[crop]>=29)return {...info,detail:name+' · Korb voll'};
    if(left&&wet)return {...info,detail:name+' · reif in '+left+' s'};
    return {id:(left?'garden:water:':'garden:pick:')+p.n,label:left?'Beet giessen':name+' ernten',
      detail:left?name+' · noch '+left+' s':'Zwei Portionen · '+p.name,x:p.x,z:p.z,alternate:info};
  }
  const order=kitchens.find(o=>Math.abs(o.x-s.x)<3&&distance(s,o)<3&&tasks(s,o));
  if(order)return {id:'garden:sell:'+order.n,label:'Ernte abgeben',detail:order.title+' · $'+order.fee,x:order.x,z:order.z};
  const kiosk=kitchens.at(-1);
  if(distance(s,kiosk)<3)return {
    id:'garden:tea:0',label:'Gipfeltee · $4',detail:teaHut.name,x:kiosk.x,z:kiosk.z,
    disabled:s.money<4||s.life.drink>=100,
    alternate:{id:'garden:soup:0',label:'Suppe · $7',disabled:s.money<7||s.life.food>=100}
  };
  return null;
}
export function useGarden(s,id){
  const a=gardenAction(s);
  if(!a||(id!==a.id&&id!==a.alternate?.id))return false;
  const [,verb,num]=id.split(':'),i=Number(num),g=s.gardens;
  if(verb==='book'){s.openPanel='gardens';return true;}
  if(verb==='tea'||verb==='soup'){
    const tea=verb==='tea',stat=tea?'drink':'food',cost=tea?4:7;
    if(s.money<cost||s.life[stat]>=100)return false;
    s.money-=cost;
    s.life[stat]=Math.min(100,s.life[stat]+(tea?42:48));
    s.dizzy=Math.min(s.life.food,s.life.drink)<=10;
    s.gesture={pose:tea?'sip':'collect',at:s.time};
    cut(s,tea?'peak-tea':'stew');
    tell(s,(tea?'Gipfeltee · Trinken ':'Suppe · Essen ')+Math.ceil(s.life[stat])+'/100');
  }else if(verb==='sell'){
    const o=kitchens[i];
    for(const key of o.items)g.stock[key]--;
    g.sales[i]++;
    const complete=g.sales[i]===1&&g.sales.every(Boolean),gain=o.fee+(complete?240:0);
    cut(s,complete?'all-orders':'produce',o,{priority:complete});
    s.money+=gain;
    if(o.gift)s.life[o.gift]=Math.min(999,s.life[o.gift]+1);
    tell(s,'+$'+gain+' · '+(complete?'Alle zwölf Bestellungen!':o.title));
    s.events.push({type:'subtitle',speaker:o.name.slice(o.title.length+3),text:o.text});
    s.gesture={pose:'handover',at:s.time};
  }else{
    const p=gardens[i],crop=cropFor(s,p);
    if(verb==='pick'){
      g.stock[crop]+=2;
      g.picks++;
      g.beds[i]={at:s.time+crops[crop].seconds,crop,wet:false};
      tell(s,'+2 '+crops[crop].name+' · Gartenbuch mit X');
      festivalTask(s,p.n,'harvest');
    }else{
      water(s,g.beds[i]);
      s.sprinkler={at:s.time,plot:i};
      tell(s,'Gegossen · noch '+Math.ceil(g.beds[i].at-s.time)+' s');
    }
    s.gesture={pose:verb==='pick'?'collect':'plant',at:s.time};
    s.heading=Math.atan2(p.source.x-s.x,p.source.z-s.z);
    cut(s,verb==='pick'?'basket':'watering',p.source);
  }
  s.saveDue=true;
  return true;
}
export function taste(s,i){
  const item=crops[i];
  if(!Number.isInteger(i)||!item||!s.gardens.stock[i]||s.defeat||s.jail||s.arrest||s.detained)return false;
  const stat=item.food?'food':item.drink?'drink':null;
  if(!stat||s.life[stat]>=100)return false;
  s.life[stat]=Math.min(100,s.life[stat]+item[stat]);
  s.gardens.stock[i]--;
  s.dizzy=Math.min(s.life.food,s.life.drink)<=10;
  s.gesture={pose:stat==='food'?'collect':'sip',at:s.time};
  s.saveDue=true;
  return true;
}

export function gardenPanel(ctx){
  const {state:s,node,body,line,button,caption,section,routeButton,panel,changed,message,close}=ctx;
  const book=s.gardens,here=localGarden(s);
  const refresh=()=>panel('voyage','gardens');
  const swatch=(node,c)=>{
    node.classList.add('seed');
    node.style.setProperty('--swatch','#'+c.color.toString(16).padStart(6,'0'));
    return node;
  };
  const sorted=[...gardens].sort((a,b)=>Number(ready(s,b))-Number(ready(s,a))||distance(a,s)-distance(b,s));
  if(here&&!ready(s,here)){
    body.append(section('Neue Saat · '+here.name),caption('Saatwechsel startet die Wachstumszeit neu. Wasser und Regen verkürzen die restliche Wartezeit.'));
    const choice=node('div',null,'voyage-group garden-seeds');
    for(const [i,item] of crops.entries()){
      const btn=swatch(button(item.name,()=>{
        if(!plant(s,here,i))return message('Geh zum Beet oder ernte zuerst.');
        changed('Gesät · '+item.name);
        close();
      }),item);
      btn.disabled=cropFor(s,here)===i;
      choice.append(btn);
    }
    body.append(choice);
  }
  body.append(section('Erntekorb · '+book.picks+' Ernten'),
    caption('Ernte an den Holzbeeten in den Parks jeweils zwei Portionen. Gib sie an der Tür des Betriebs ab. Das Beet wächst von selbst nach.'));
  const basket=node('div',null,'harvest-stock');
  for(const [i,crop] of crops.entries()){
    const plot=sorted.find(p=>cropFor(s,p)===i);
    const entry=node('div');
    entry.append(swatch(node('strong',crop.name+' ×'+book.stock[i]),crop));
    if(plot)entry.append(routeButton(plot,ready(s,plot)?'Zum Beet':gardenPhase(s,plot).left+' s'));
    if(book.stock[i]&&(crop.food||crop.drink)){
      const eat=button(crop.food?'Essen':'Tee',()=>{
        if(!taste(s,i))return message('Du hast gerade genug.');
        changed(crop.name+' · +'+(crop.food||crop.drink));
        refresh();
      });
      entry.append(eat);
    }
    if(!plot)entry.append(node('small','Aussaat am Beet'));
    basket.append(entry);
  }
  body.append(basket);
  body.append(section('Bestellungen · '+book.sales.filter(Boolean).length+' / '+kitchens.length),
    caption(book.sales.every(Boolean)?'Alle beliefert! Du kannst weiter verkaufen.':'Beliefere alle zwölf Adressen für $240 extra. Regen giesst alle Beete.'));
  const rank=o=>Number(!tasks(s,o))*2+Number(!!book.sales[o.n]);
  for(const o of [...kitchens].sort((a,b)=>rank(a)-rank(b)||distance(s,a)-distance(s,b))){
    const available=tasks(s,o);
    const ingredients=crops.map((c,i)=>{
      const n=o.items.filter(j=>j===i).length;
      return n?(book.stock[i]>=n?'✓ ':'')+n+'× '+c.name:'';
    }).filter(Boolean).join(' · ');
    const title=(book.sales[o.n]?'✓ ':'')+o.title+' · $'+o.fee;
    const row=line(title,ingredients+'  /  '+o.name.slice(o.title.length+3),routeButton(o,available?'Zum Ziel':'Route'));
    if(available)row.classList.add('harvest-ready');
    body.append(row);
  }
}
