import { carValue, types, validId } from './fleet.mjs';
import { cancelParking } from './parking.mjs';

// The existing Hafentrödel auction stall faces the road. Aim the route at
// the kerb so even a tow truck can reach the hand-over without driving indoors.
export const carDealer={
  id:'car-dealer', name:'Autohändler · Hafentrödel',kind:'car',x:-138,z:-5,
  alias:'Auto verkaufen Wagen Verkauf Ankauf Gebrauchtwagen gestohlen Fahrzeug Motorrad Händler Loïc'
};
const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const unavailable=v=>v.underTow || v.impounded || v.burnUntil!=null || v.damage>=100;
const replacement=s=>s.fleet.find(v=>v.vehicleId==='starter'&&!unavailable(v)) ||
  s.fleet.find(v=>v.rideType==='bike'&&!unavailable(v));

export function canQuote(s){
  const v=s.parked,id=v?.vehicleId;
  return !s.interior && !s.onRoof && !s.swimming && !s.jail && !s.arrest && !s.defeat &&
    !s.rideLift && !s.towId && !s.vehicleClaim && !s.busRide && !s.onTrain &&
    !s.profession?.active && s.trialIndex==null && s.film?.scene==='free' &&
    Math.abs(s.speed)<=1 && gap(s,carDealer)<=9 && gap(v,carDealer)<=5 &&
    gap(s,v)<=5 && validId(id) && id===s.vehicleId && !unavailable(v) &&
    (id.startsWith('car-')||id.startsWith('lot-')) && !s.soldLots?.includes(id) &&
    carValue(v.rideType)>0 && !!replacement(s);
}

export function dealerAction(s){
  if(!canQuote(s))return null;
  return {...carDealer,label:s.rideType==='motorcycle'?'Motorrad verkaufen':'Auto verkaufen',detail:'Loïc · Preis verhandeln'};
}

export function quote(s){
  if(!canQuote(s))return null;
  const car=s.parked,stolen=car.vehicleId.startsWith('car-')||car.unlocked===true;
  const condition=Math.max(.1,1-car.damage/100);
  const market=carValue(car.rideType);
  const value=market*(stolen ? .58 : .88)*condition;
  // Same counteroffers all day. Closing the menu cannot reroll the price.
  const stock=Number(car.vehicleId.split('-').at(-1));
  const limit=Math.round(value*(.88+((stock+s.day)%4)*.04));
  return {car,market,stolen,limit,amount:Math.round(value*.73),round:0};
}

export function counter(bid,bold=false){
  if(!bid||bid.round>=2)return bid;
  const ask=Math.round(bid.amount*(bold?1.22:1.09));
  const final=ask>bid.limit;
  const amount=final?Math.round((bid.limit+bid.amount)/2):ask;
  return {...bid,amount,round:final?2:bid.round+1,
    text:final?'So hoch gehe ich nicht. Letztes Angebot.':bold?'Gut, der geht hier schnell weg.':'In Ordnung. So viel ist er mir wert.'};
}

export function sell(s,bid){
  if(!bid||s.inCar||s.parked!==bid.car||!canQuote(s))return false;
  const fresh=quote(s);
  if(!Number.isSafeInteger(bid.amount)||bid.amount<fresh.amount||bid.amount>fresh.limit)return false;
  const id=s.vehicleId,other=replacement(s);
  cancelParking(s,id);
  if(id.startsWith('lot-'))(s.soldLots??=[]).push(id);
  s.fleet=s.fleet.filter(v=>v!==other && v.vehicleId!==id);
  s.garage=s.garage.filter(v=>v.vehicleId!==id);
  Object.assign(s,{parked:other,vehicleId:other.vehicleId,rideType:other.rideType,
    money:s.money+bid.amount,vehicleDoorAt:-Infinity,doorThreat:null,saveDue:true});
  if([id,carDealer.id,'my-ride'].includes(s.journal.waypoint?.id))s.journal.waypoint=null;
  return true;
}

export function renderDealer({state:s,body,line,button,section,caption,node,changed,close,routeButton}){
  let bid=quote(s);
  const draw=()=>{
    body.replaceChildren();
    if(!bid||s.inCar){
      body.append(line('Loïc · Hafentrödel','Mit dem Wagen am Stand anhalten und aussteigen.',routeButton(carDealer)));
      return;
    }
    const {car,market,stolen,amount,round,text}=bid;
    const accept=button('Verkaufen · $'+amount,()=>{
      if(!sell(s,bid)){body.replaceChildren(caption('Angebot abgelaufen. Prüfe deinen Wagen.'));return;}
      body.replaceChildren(section('Verkauft · +$'+amount),line(types[car.rideType].name,'Kontostand · $'+s.money,button('Fertig',close,'back')));
      changed();
    },'car','gold');
    body.append(line(types[car.rideType].name,'Marktwert $'+market+' · '+Math.round(car.damage)+' % Schaden'+(stolen?' · Ohne Papiere':' · Gebrauchtwagen')),
      line('Loïc · '+(round===2?'Letztes Angebot':'Angebot '+(round+1)),text||(stolen?'Ohne Papiere bleibt das Risiko bei mir.':'Schlag ein oder nenn mir deinen Preis.'),accept));
    const buttons=node('div',null,'phone-tabs');
    if(round<2)for(const bold of [false,true]){
      const ask=Math.round(amount*(bold?1.22:1.09));
      buttons.append(button('$'+ask+' verlangen',()=>{bid=counter(bid,bold);draw();},'chat'));
    }
    buttons.append(button('Ablehnen',close,'back'));
    body.append(buttons);
  };
  draw();
}
