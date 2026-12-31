import { nordCalls,nextOrder } from './nordglas.mjs';
import { showing } from './screenings.mjs';
import { pendingShift,shiftCall } from './career-calls.mjs';
import { branchCalls,branchRing,branchRinging } from './bank-branches.mjs';
import { buildingFor, cityAttractions, HOME_ID } from './map.mjs';
import {parkEntrance,parkOffer,parkPrice,parkStation} from './park-entry.mjs';
import { cut } from './moments.mjs';
import { board, homeGarage, homeCar, findParkingSpace, usesFuel } from './fleet.mjs';
import { pumpAt, pumps } from './city-atlas.mjs';
import { isAcross } from './licht-routes.mjs';
import {sponsoredPickup} from './transit.mjs';
import {deferRentGuide,needsShift,shiftInvite} from './campaign.mjs';

const near=(a,b,r)=>Math.hypot(a.x-b.x,a.z-b.z)<r;
const integer=(n,max=1e7)=>Number.isFinite(n)?Math.max(0,Math.min(max,Math.floor(n))):0;
const notice=(s,text)=>s.events.push({type:'notification',text});
const tell=(s,speaker,text)=>s.events.push({type:'subtitle',speaker,text});
export const court={id:'basketball',name:'Freiplatz · Basketball',x:151,z:390};
export const services=[homeGarage,court,...cityAttractions];
const site=kind=>cityAttractions.find(p=>p.kind===kind);
const address=id=>{const house=buildingFor(id);return {id,...house.door,name:house.name};};
export const jobs=[
  {id:'rescue',name:'Rauch im Treppenhaus',who:'Leitstelle',text:'Die Rauchmelder schlagen an. Bring die Bewohnerin beim Ausgang in Sicherheit und begleite sie ins Spital Süd.',pay:65,
    stops:()=>[[address('b:0:0:1'),'Bewohnerin am Ausgang abholen'],[site('clinic'),'An die Notaufnahme übergeben']]},
  {id:'customs',name:'Die letzte Fähre',who:'Hafenzoll',text:'Ein Koffer wartet beim Zoll. Die Besitzerin wartet vor dem Eingang zum Lunapark.',pay:42,
    stops:()=>[[site('customs'),'Gepäckschein prüfen'],[site('fair'),'Koffer übergeben']]},
  {id:'courtside',name:'Flutlicht',who:'Lea',text:'Unsere Anzeigetafel ist ausgefallen. Hol den Ersatz im Zollamt und bring ihn zum Basketballplatz.',pay:52,
    stops:()=>[[site('customs'),'Ersatzteil übernehmen'],[court,'Anzeigetafel reparieren']]},
  {id:'print',name:'Ein Buch für Alva',who:'Fina',text:'Ein seltenes Buch ist angekommen. Kannst du es am Laden abholen und zur Villa Morgenrot bringen?',pay:62,
    stops:()=>[[address('b:0:0:store'),'Buch abholen'],[address('b:land:grat:1'),'Buch an Alva übergeben']]},
  {id:'nightshift',name:'Feierabend auf Station',who:'Liv',text:'Eine Pflegerin braucht eine Mitfahrt vom Spital Süd zur Marktgasse. Nimm einen Wagen mit Beifahrersitz mit.',pay:39,
    stops:()=>[[site('clinic'),'Pflegerin im Auto abholen'],[address(HOME_ID),'Fahrgast aussteigen lassen']]}
];
// Same residents as in the buildings. Phone work pays even after the
// express window expires. Players choose whether to race the clock.
function dispatch(id,name,who,text,pay,from,pickup,to,delivery,seconds,reply){
  return {id,name,who,text,pay,seconds,reply,
    stops:()=>[[address('b:licht:'+from),pickup],[address('b:licht:'+to),delivery]]};
}
export const lichtJobs=[
  dispatch('breadline','Die erste Schicht','Ari Costa','Das Nachtdienst-Team am Kanal hat nie Zeit fürs Frühstück. Bringst du den Korb zum Spital?',48,
    '-10:2:0','Warmen Brotkorb abholen','-10:-1:0','Korb am Personaleingang abgeben',42,'Du hörst sie schon von hier. Die haben das letzte Gipfeli geteilt.'),
  dispatch('blueglass','Der blaue Scheinwerfer','Hugo Rossi','Das Blau ist weg. Und in acht Minuten spielen wir das Meer. Im Atelier wartet ein neuer Farbfilter.',68,
    '-13:4:0','Blauen Filter einpacken','-10:0:0','Scheinwerfer am Bühnentor testen',68,'Da ist der Ozean! Zum Glück können unsere Schauspieler schwimmen.'),
  dispatch('rainmeter','Wetterpost','Noor Ali','Die Wetterstation schweigt. Oben riecht es nach Schnee. Hol die Messsonde im Atlas-Haus und bring sie zur Talstation.',92,
    '-12:-1:0','Messsonde entgegennehmen','-12:6:0','Messsonde am Bahnsteig einstecken',79,'Minus drei Grad. Mein Thermometer war doch kein Pessimist.'),
  dispatch('greenroute','Ein Garten für zwei','Leni Vogt','Zwei Gäste im Hotel haben heute ihren fünfzigsten Hochzeitstag. Ihre Lieblingsblumen stehen vor dem Glashaus.',55,
    '-14:3:0','Weisse Orchideen sichern','-10:5:0','Blumen an der Rezeption übergeben',55,'Beide haben bei mir heimlich denselben Strauss bestellt.'),
  dispatch('heartlight','Zehn Sekunden Licht','Zuri Graf','Zum Stadtfest soll die Spitze der Nadel blinken. Der Speicher hat schon ein Paket für mich bereit.',57,
    '-11:-4:0','Akkupack übernehmen','-11:0:0','Lichtsteuerung anschliessen',46,'Oben sehen sie uns jetzt sogar von Westkai aus.'),
  dispatch('keyring','Schlüssel am Fischstand','Val Simon','Am Markt ist ein Schlüsselbund liegen geblieben. Auf dem Anhänger steht nur eine Nummer der Stadtwache.',60,
    '-9:1:0','Schlüssel beim Marktstand holen','-14:0:1','Fund an der Wache melden',61,'Eine ganze Busladung Touristen kann wieder in ihre Zimmer.'),
  dispatch('sawdust','Die letzte Planke','Erik Günt','Der Boden im Sportforum hat ein Loch. Wir haben die Parkettplanke zugeschnitten. Das Finalspiel wartet.',115,
    '-13:-3:0','Ersatzparkett übernehmen','-11:5:0','Neue Planke einsetzen',92,'Hörst du die Tribüne? Das war für dich.'),
  dispatch('violin','Der leere Geigenkoffer','Cara Huber','Jemand hat nach dem Konzert im Dreiklang die Koffer vertauscht. Bring mir den mit den Kreidezeichnungen.',83,
    '-10:-2:0','Koffer mit den Sternen holen','-13:4:0','Koffer am Atelier zurückgeben',75,'Alles da. Sogar der kleine Zettel von meinem ersten Auftritt.')
];
export const phoneJobs=[...jobs,...lichtJobs];
export const jobsFor=s=>isAcross(s)?lichtJobs:jobs;
const lookup=id=>phoneJobs.find(j=>j.id===id);
export const bonusTime=s=>s.city.leg && lookup(s.city.job)?.seconds ? Math.max(0,Math.ceil(s.city.express-s.time)) : 0;
export const recoveryCalls=[
  {id:'closed-account',who:'Vera',name:'Keine Abbuchung',text:'Sofias Konto ist gesperrt. Deine Miete fällt aus. Die Abrechnung liegt in Wohnung 101.'},
  {id:'no-bag',who:'Kira',name:'Zweite Schicht',text:'Die Tasche ist weg. Komm zur Werkstatt West. Ich habe Arbeit für dich.'},
  {id:'canal-empty',who:'Tobi',name:'Lager geräumt',text:'Die Polizei hat das Lager geräumt. Komm nach Hause. Wir finden Arbeit für dich.'},
  {id:'canal-paid',who:'Tobi',name:'Lager geräumt',text:'Die Polizei hat das Lager geräumt. Dein Umschlag liegt zu Hause. Geh in Wohnung 101.'},
  {id:'last-ride',who:'Kira',name:'Taxi zum Kanal',text:'Eine Fahrt geht auf mich. Öffne die Taxi-App und wähle den Kanalhof. Im Lager an der Nummer zehn sieht dich keiner.'}
];
const storyCalls = [
  ...branchCalls,
  ...recoveryCalls,...nordCalls,
  {id:'hideout',who:'Kira',name:'Kanalhof',text:'Tor zehn am Kanalhof. Komm an den grünen Tisch. Die Tasche muss weg.'},
  {id:'dealer',who:'Nela',name:'Unter den Gleisen',text:'Unter der Bahnbrücke am Hafen. Violetter Stand in der Mitte. Waffen bei mir, Munition links bei Messing.'},
  {id:'rent-shift',who:'Sofia',name:'Eine freie Schicht',text:shiftInvite},
  {id:'pay',who:'Vera',name:'Wohnung 101',text:'Noch ist der Schlüssel deiner. Geh an deinen Küchentisch und überweis die Miete. Ich warte.'},
  {id:'home',who:'Tobi',name:'Deine Schlüssel',text:'Fahr nach Hause zur Marktgasse 17. Der Kleinwagen steht am Garagentor. Auf dem Platz vor dem Haus kannst du in Ruhe bremsen üben. Mit dem Lift geht es zur Wohnung 101.'}
];
function storyFor(s){
  const f=s.film;
  if(deferRentGuide(s)||s.stationCallUntil>s.time)return null;
  if(needsShift(s))return storyMessage('rent-shift');
  if(f.scene==='pay'&&f.rentCancelled)return storyMessage('closed-account');
  if(f.scene==='hideout'&&f.lostBag)return storyMessage('no-bag');
  if(f.scene==='shelter'&&f.handed&&sponsoredPickup(s))
    return storyMessage('last-ride');
  const order=nextOrder(s);
  if(f.scene==='free'&&!order){
    const offer=branchRinging(s);
    if(offer)return storyMessage(offer);
  }
  if(f.scene==='home'&&f.canalClosed)return storyMessage(f.entrusted?'canal-paid':'canal-empty');
  return storyMessage(order||(f.lesson?'home':f.scene));
}
const caller=id=>lookup(id)??storyMessage(id)??shiftCall(id);
export const incomingCall=s=>caller(s.city.queued);
export const storyMessage=id=>storyCalls.find(j=>j.id===id)??null;
export function loadCity(raw={},time=0) {
  const d=raw||{};
  const job=lookup(d.job);
  return {job:job?.id??'',leg:d.leg===1?1:0,completed:integer(d.completed),
    express:job?.seconds&&d.leg===1&&Number.isFinite(d.express)?Math.max(0,Math.min(time+job.seconds,d.express)):0,
    calls:integer(d.calls),queued:caller(d.queued)?.id??'',ringUntil:integer(d.ringUntil,time+25),
    offered:shiftCall(d.offered)?.id??'',
    workAt:Number.isFinite(d.workAt)?Math.max(0,Math.min(time+90,d.workAt)):time+7,
    next:Number.isFinite(d.next)?Math.min(time+180,Math.max(0,d.next)):time+38,
    last:caller(d.last)?.id??'',story:storyMessage(d.story)?.id??'',silent:!!d.silent,filmTime:integer(d.filmTime,146),
    screened:d.screened===true,
    cinemaFilm:showing(d).id,springTime:integer(d.springTime,464),parcelTime:integer(d.parcelTime,32),
    hoops:integer(d.hoops),best:integer(d.best,5),moneyMark:integer(d.moneyMark),
    owned:Array.isArray(d.owned)?[...new Set(d.owned.filter(k=>/^car-\d{1,2}$/.test(k)))].slice(0,100):[],
    log:(Array.isArray(d.log)?d.log:[]).filter(v=>typeof v==='string').slice(0,18).map(v=>v.slice(0,120))};
}
export const freeCity=s=>!s.jail && ['free','shift'].includes(s.film.scene) && !s.film.lesson;
export function cityGoal(s){
  const d=s.city,j=lookup(d?.job);
  if(!j || !freeCity(s)) return null;
  const [place,label]=j.stops()[d.leg];
  return {...place,label,progress:(d.leg+1)+'/2'};
}
function news(s,text){
  s.city.log.unshift(text);
  s.city.log.length=Math.min(18,s.city.log.length);
  notice(s,text);
}
export function cityStep(s){
  const d=s.city;
  if(s.lastStars!=null && s.stars!==s.lastStars) news(s,s.stars?'Fahndungsstufe '+s.stars+' · '+ '★'.repeat(s.stars):'Fahndung beendet');
  s.lastStars=s.stars;
  const mark=Math.floor(s.money/500);
  if(mark>d.moneyMark){d.moneyMark=mark;news(s,'Kontostand · $'+s.money+' erreicht');}
  if(d.queued && s.time>d.ringUntil) {d.queued='';s.saveDue=true;}
  if(shiftCall(d.queued)&&d.queued!==pendingShift(s)?.id)d.queued='';
  const story=storyFor(s);
  if(d.queued && storyMessage(d.queued) && d.queued!==story?.id)d.queued='';
  if(story && !s.interior && !s.stars && !s.jail && !s.onTrain && !d.silent && (d.story!==story.id||story.branch&&!d.queued)) {
    d.queued=d.story=d.last=story.id;
    d.ringUntil=Math.floor(s.time)+19;d.next=s.time+48;s.saveDue=true;
    if(story.branch)branchRing(s);
    d.workAt=s.time+39;
    d.log.unshift(story.who+' · '+story.name);
    d.log.length=Math.min(18,d.log.length);
  }
  if(!freeCity(s) || s.onTrain || s.customCast || s.stars) return;
  if(!story&&!d.silent&&!d.job&&!d.queued&&!s.interior&&!s.talkTarget&&!s.aiming&&!s.handsetOpen&&
     !s.storyClip&&!s.busRide&&!s.emergency&&!(s.stationCallUntil>s.time)&&canTakeShift(s)){
    const work=s.time>=d.workAt?pendingShift(s):null;
    const offer=work&&work.id!==d.offered;
    if(offer||s.time>=d.next){
      const local=offer?null:jobsFor(s),j=offer?work:local[d.calls%local.length];
      if(offer)d.offered=j.id;
      else {d.calls++;d.workAt=s.time+39;}
      d.queued=d.last=j.id;d.ringUntil=Math.floor(s.time)+19;d.next=s.time+(offer?82:145);
      d.log.unshift(j.who+' · '+j.name);d.log.length=Math.min(18,d.log.length);s.saveDue=true;
    }else if(s.time>=d.workAt)d.workAt=s.time+2;
  }
  if(s.inCar && near(s,homeGarage,5.5) && Math.abs(s.speed)<1 && s.vehicleId?.startsWith('car-') && !d.owned.includes(s.vehicleId)){
    d.owned.push(s.vehicleId);news(s,'Heimgarage · Dieses Auto gehört jetzt dir.');s.saveDue=true;
  }
}
export function canTakeShift(s){
  return freeCity(s)&&!(s.rating==='brutal'&&s.branches?.phase)&&!s.stars&&!s.activities.active&&!s.journeys.active&&!s.coast.active&&!s.careers.active&&
    !s.voyage?.active&&!s.voyage?.slalom?.selected&&!s.swing&&!s.crossing&&!s.ferry&&!s.onRoof&&!s.parkRound&&!s.downhill&&!s.profession?.active&&
    s.trialIndex===null&&!s.pizzaTarget&&!s.courierTarget&&s.cameraJob!==1&&s.cameraJob!==2&&s.photoJob!==1&&!(s.wheelUntil>s.time);
}
export function acceptJob(s,id) {
  const j=lookup(id);
  if(!j||s.city.job||!canTakeShift(s)) return false;
  Object.assign(s.city,{job:id,leg:0,express:0,queued:'',next:s.time+160});
  s.saveDue=true;
  s.journal.waypoint=null;
  tell(s,j.who,j.text);
  return true;
}
export function cityAction(s){
  if(s.swing||s.crossing||s.ferry||s.downhill)return null;
  if(s.wheelUntil>s.time) return ['exit','Aussteigen'];
  if(!freeCity(s)||s.onRoof||s.onTrain||s.swimming||s.climb||s.seat||s.customCast||s.altitude>0) return null;
  const goal=cityGoal(s);
  if(!s.interior && goal && near(s,goal,6) && Math.abs(s.speed)<1 && !s.stars) {
    if(s.city.job==='nightshift' && (!s.inCar || !['car','coupe','supercar','van','taxi','bus'].includes(s.rideType)))return null;
    return ['job',goal.label];
  }
  if (s.interior===site('clinic').id && s.health<100) return ['treat','Versorgen lassen'];
  if(s.interior===site('customs').id && !s.city.job) return ['customs','Zollschicht starten'];
  if(s.interior) return null;
  if(near(s,homeGarage,5.5) && Math.abs(s.speed)<1 && !s.stars) return ['garage','Heimgarage'];
  if(s.inCar && usesFuel(s.rideType) && Math.abs(s.speed)<1 && s.parked.fuel<100){
    if(openPump(s.parked,s))return ['refuel','Tanken · $'+fuelPrice(s.parked,s)];
    if(s.parked.fuel<25)return ['refuel','Tankservice'];
  }
  if(s.inCar || s.aiming || s.stars) return null;
  if(near(s,site('fair'),40))return parkOffer(s);
  if(near(s,court,20)) return ['hoops','Basketball · Preisgeld'];
  return null;
}
export function finishHoops(s,score){
  if(!Number.isInteger(score)||score<0||score>5||cityAction(s)?.[0]!=='hoops')return 0;
  const prize=score*4+(score===5?10:0);
  s.money+=prize;
  s.city.hoops++;
  s.city.best=Math.max(s.city.best,score);
  if(score)cut(s,'hoop');
  return prize;
}
export function useCity(s,id){
  if(cityAction(s)?.[0]!==id) return false;
  if(id==='job'){
    const j=lookup(s.city.job);
    if(s.city.leg===0){
      s.city.leg=1;
      if(j.id==='nightshift')cut(s,'aboard',null,{vehicle:s.parked});
      if(j.seconds)s.city.express=s.time+j.seconds;
      tell(s,j.who,j.id==='rescue'?'Hier bin ich! Danke. Bring mich bitte ins Spital Süd.':cityGoal(s).label+' · '+cityGoal(s).name);
    }else{
      const early=bonusTime(s)>0,pay=j.pay+(early?20:0);
      s.money+=pay;s.city.completed++;s.city.job='';s.city.leg=0;s.city.next=s.time+90;s.city.express=0;
      news(s,j.name+' · +$'+pay+(early?' inkl. $20 Express':''));
      if(j.reply)tell(s,j.who,j.reply);
    }
    s.journal.waypoint=null;
    s.saveDue=true;
  } else if(id==='park-pass'){
    if(s.money<parkPrice){notice(s,'Dauerkarte · Dir fehlen noch $'+(parkPrice-s.money)+'.');return false;}
    s.money-=parkPrice;
    s.parkPass=true;
    s.saveDue=true;
    notice(s,'Dauerkarte · −$'+parkPrice+' · Alle Fahrten inklusive! Folge dem roten Teppich.');
  } else if(id==='park-way'){
    Object.assign(s,parkEntrance,{speed:0,heading:0});
    s.saveDue=true;
  } else if(id==='park-juice'||id==='park-corn')s.parkMenu=id;
  else if(id==='wheel') {s.wheelFast=false;s.wheelUntil=s.time+24;cut(s,'fair',parkStation);}
  else if(id==='exit') {
    if(s.moment?.shot.id==='fair')s.moment=null;
    s.wheelUntil=0;s.rideView=null;s.wheelFast=false;
  }
  else if(id==='treat'){s.health=100;cut(s,'first-aid');tell(s,'Notaufnahme','Das hält. Die nächste Woche machst du langsam, ja?');}
  else if(id==='customs') return acceptJob(s,'customs');
  else return false;
  return true;
}
export function openPump(v,s){
  const place=pumpAt(v);
  return place&&s?.siteDamage?.closed[place.id]?null:place;
}
export function closestPump(v,s) {
  let best=null, d=Infinity;
  for (const place of pumps) {
    if (s.siteDamage?.closed?.[place.id]) continue;
    const dist=(place.x-v.x)**2 + (place.z-v.z)**2;
    if (dist<d) {d=dist;best=place;}
  }
  return best;
}
export function fuelPrice(v,s){return Math.ceil((100-(v.fuel??100))/(openPump(v,s)?8:5));}
export function refuel(s){
  const v=s.parked;
  if(!usesFuel(v.rideType)||s.interior||!near(s,v,6)||Math.abs(s.speed)>1||(v.fuel??100)>=100)return false;
  const price=fuelPrice(v,s);
  if(s.money>=price){s.money-=price;v.fuel=100;cut(s,'pump',null,{vehicle:v,heading:v.heading});notice(s,'Vollgetankt · −$'+price);return true;}
  if(v.fuel<8){v.fuel=8;notice(s,'Pannenhilfe · Gratisreserve bis zur nächsten Tankstelle');return true;}
  return false;
}
export function getHomeCar(s,traffic=[]){
  if(s.inCar||s.interior||s.onRoof||s.swimming||s.climb||s.seat||s.stars||s.towId||!near(s,homeGarage,5.5))return false;
  const car=[s.parked,...s.fleet,...s.garage].find(v=>v.vehicleId===homeCar.vehicleId);
  if(car){
    if(car.impounded||!s.fleet.includes(car)||!near(car,homeGarage,5.5))return false;
    board(s,car);
  }else{
    const bay=findParkingSpace(s,homeCar,traffic,homeGarage);
    if(!bay)return false;
    board(s,{...homeCar,...bay});
  }
  notice(s,'Dein Kleinwagen · W oder Stick nach vorne, Leertaste zum Bremsen.');
  return true;
}
