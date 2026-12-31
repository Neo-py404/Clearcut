// Keep the ticket lane clear of the curved road on the north side. The
// perimeter follows the public square, not the elevated rails over the city.
export const parkPrice=5;
export const parkEntrance={x:260,z:321};
export const parkStation={x:260,z:331};
export const parkGate={x:260,z:323.4,w:5,d:.56,h:3.45};
const wall=(x1,z1,x2,z2)=>({x:(x1+x2)/2,z:(z1+z2)/2,w:Math.abs(x2-x1)||.56,d:Math.abs(z2-z1)||.56,h:3.25});
export const parkWalls=[
  wall(246.8,323.4,257.5,323.4),wall(262.5,323.4,264.5,323.4),
  wall(264.5,323.4,264.5,327.5),wall(264.5,327.5,271,327.5),
  wall(271,327.5,271,330.5),wall(271,330.5,279,330.5),
  wall(279,330.5,279,350.5),wall(246.8,350.5,279,350.5),wall(246.8,323.4,246.8,350.5)
];
export function insidePark({x,z}){
  return x>246.8 && x<279 && z<350.5 && z>(x>271?330.5:x>264.5?327.5:parkGate.z);
}
export function parkOffer(s){
  if(!s.parkPass){
    // Old saves and aerial arrivals always have a free exit.
    if(insidePark(s))return ['park-way','Zum Eingang'];
    if(Math.abs(s.x-260)<3.8 && Math.abs(s.z-parkGate.z)<5.5)
      return ['park-pass','Dauerkarte · $'+parkPrice];
    return null;
  }
  if(!insidePark(s))return null;
  const stand=stands.find(k=>Math.hypot(s.x-k.x,s.z-k.z)<3.75);
  if(stand)return ['park-'+stand.id,stand.name];
  if(Math.hypot(s.x-parkStation.x,s.z-parkStation.z)<6)return ['wheel','Riesenrad · 24 s'];
  return null;
}

// One small tasting per product per in-game day, shared across sellers.
export function loadSamples(raw){
  const day=Number.isSafeInteger(raw?.day)&&raw.day>0?raw.day:0;
  const items=Array.isArray(raw?.items)?raw.items.filter(v=>typeof v==='string'&&v.length<=36).slice(0,32):[];
  return {day,items};
}
export const sampled=(s,label)=>s.samples?.day===(s.day||1) && s.samples.items.includes(label);
export function taste(s,label,need){
  if(sampled(s,label))return 'Heute schon probiert. Morgen gibt es wieder eine Probe.';
  if(s.samples?.day!==(s.day||1))s.samples={day:s.day||1,items:[]};
  s.samples.items.push(label);
  const value=s.life[need];
  s.life[need]=Math.min(100,value+6);
  s.dizzy=Math.min(s.life.food,s.life.drink)<=10;
  s.gesture={pose:need==='drink'?'sip':'collect',at:s.time};
  s.saveDue=true;
  const gain=Math.ceil(s.life[need])-Math.ceil(value);
  return label+' probiert · gratis'+(gain?' · '+(need==='drink'?'Wasser':'Essen')+' +'+gain:'');
}
export const stands=[
  {id:'corn',x:250,z:331.5,name:'Popcorn',menu:[{label:'Popcorn',need:'food',price:2}]},
  {id:'juice',x:271,z:334.5,name:'Minze & Saft',menu:[
    {label:'Minze',need:'drink',price:3,basket:true},{label:'Apfelsaft',need:'drink',price:2}
  ]}
];
export function serveStand(s,stand,item,sample=false){
  if(!stands.includes(stand)||!stand.menu.includes(item)||s.interior||s.inCar||s.stars||s.wheelUntil>s.time||
     parkOffer(s)?.[0]!=='park-'+stand.id)return '';
  const {label,need,price,basket}=item;
  if(sample)return taste(s,label,need);
  if(s.money<price)return 'Dir fehlen noch $'+(price-s.money)+'.';
  if(basket){
    // Same crop index and capacity as the garden harvest basket.
    if(s.gardens.stock[1]>=30)return 'Dein Erntekorb ist voll.';
    s.gardens.stock[1]++;
  }else{
    if(s.life[need]>=100)return need==='drink'?'Du hast keinen Durst.':'Du bist satt.';
    s.life[need]=Math.min(100,s.life[need]+38);
    s.dizzy=Math.min(s.life.food,s.life.drink)<=10;
  }
  s.gesture={pose:basket||need==='food'?'collect':'sip',at:s.time};
  s.money-=price;
  s.saveDue=true;
  return label+(basket?' im Erntekorb':'')+' · −$'+price;
}
