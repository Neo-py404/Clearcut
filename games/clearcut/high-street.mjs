import {shopPrice,savingLabel,shopDiscount} from './social-credit.mjs';
import {sampled,taste} from './park-entry.mjs';

// The same directory entry drives the shop sign, the room and its counter.
export const highStreet = {
  'b:1:-1:0': { title:'Bäckerei Morgenkruste', sign:'BACKEREI', color:0xf2b469, hours:[5,18], display:'bakery', service:'bread', job:'bakery' },
  'b:1:-1:3': { title:'Schneiderei Nadel & Faden', sign:'ATELIER', color:0xc996d6, hours:[9,19], display:'tailor', service:'tailor', job:'tailor' },
  'b:1:0:3': { title:'Café Morgentau', sign:'CAFE', color:0xeab995, hours:[6,20], display:'cafe', service:'coffee', job:'cafe' },
  'b:1:-1:1': { title:'Blumenladen Dahlia', sign:'BLUMEN', color:0xeda2be, hours:[8,19], display:'flower', service:'gift', job:'flower' },
  'b:2:-1:0': { title:'Apotheke Lindenblatt', sign:'APOTHEKE', color:0x79dcab, hours:[7,21], display:'pharmacy', service:'pharmacy' },
  'b:1:-2:1': { title:'Friseur Hafenhaar', sign:'FRISEUR', color:0xf6a077, hours:[9,20], display:'barber', service:'barber' },
  'b:2:-1:1': { title:'Postfiliale Markt-Nord', sign:'POST', color:0xf8cb6d, hours:[7,19], display:'post', service:'post' },
  'b:1:-3:0': { title:'Waschsalon Schaumbad', sign:'WASCHEN', color:0x8cdde3, hours:[6,23], display:'laundry', service:'laundry', job:'laundry' },
  'b:2:-3:0': { title:'Fischtheke Nordpier', sign:'FISCH', color:0x75ced4, hours:[5,17], display:'fish', service:'fish', job:'fish' },
  'b:1:-3:1': { title:'Uhrenwerk Sekundenzeiger', sign:'UHREN', color:0xe9c592, hours:[10,18], display:'watch', job:'watch' },
  'b:3:-1:1': { title:'Schuhmacherei Sohlwerk', sign:'SOHLWERK', color:0xe3a47b, hours:[9,18], display:'shoe', service:'shoe' },
  'b:2:-3:1': { title:'Velowerk Speiche', sign:'VELO', color:0x8fd6aa, hours:[8,20], display:'bike', service:'bike' },
  'b:3:0:1': { title:'Druckerei Farbpapier', sign:'DRUCK', color:0xdab6f1, hours:[7,21], display:'print', service:'print', job:'print' },
  'b:3:-2:1': { title:'Plattenladen Nadelton', sign:'PLATTEN', color:0xb7acd9, hours:[11,22], display:'record', job:'record' },
  'b:3:-2:2': { title:'Obststand Kistenweise', sign:'OBST', color:0xf0a56b, hours:[6,18], display:'produce', service:'produce' },
  'b:1:-4:0': { title:'Rund um die Uhr · Kiosk', sign:'KIOSK', color:0xe79ea0, hours:[0,24], display:'kiosk', service:'kiosk' },
};

export function loadHighStreet(raw) {
  const shifts = {};
  for (const [id, shop] of Object.entries(highStreet)) {
    if (shop.job && Number.isSafeInteger(raw?.shifts?.[id]) && raw.shifts[id] > 0)
      shifts[id] = Math.min(raw.shifts[id], 1e8);
  }
  const parcel = [1, 2, 3].includes(raw?.parcel) ? raw.parcel : 0;
  const order = raw?.laundry;
  const laundry = Number.isFinite(order?.ready) && order.ready >= 0 && order.ready <= 1e9 &&
    Number.isInteger(order.top) && order.top > 0 && order.top < 6 ? { ready:order.ready, top:order.top } : null;
  return { shifts, parcel, laundry };
}

const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const onFoot = s => !s.inCar && !s.aiming && !s.seat && !s.jumpAge && !s.jail && !s.detained &&
  !s.arrest && !s.defeat && s.knockedAt == null && !s.storyClip;

export function openShop(shop, hour) {
  return hour >= shop.hours[0] && hour < shop.hours[1];
}

export function highStreetAction(state, room) {
  const shop = highStreet[room?.id];
  if (!shop || state.interior !== room.id || !onFoot(state)) return null;
  const counter = room.fixtures.find(f => f.kind === 'counter');
  if (!counter || distance(state, counter) >= 2.65) return null;
  return { id:'high-street', label:'Zur Ladentheke', detail:shop.title, x:counter.x, z:counter.z };
}

const post = 'b:2:-1:1', print = 'b:3:0:1';
const work = {
  bakery: { title:'Backstube · Bestellung', pay:14, pose:'cook', orders:[
    ['Ein Gast bestellt vier Brötchen und zwei Gipfeli.', ['4 Brötchen + 2 Gipfeli','2 Brötchen + 4 Gipfeli','6 Brötchen'],0],
    ['Der Teig ist aufgegangen. Die Bleche sind frei. Was kommt als Nächstes?', ['Glasieren','Formen und aufs Blech legen','Die fertige Ware einpacken'],1]] },
  tailor: { title:'Saum abstecken', pay:18, pose:'tinker', orders:[
    ['Die Stoffhose soll zwei Zentimeter kürzer werden. Wo legst du die neue Saumlinie an?', ['2 cm unter der alten Linie','Am Bund','2 cm über der alten Linie'],2],
    ['Der Ärmel ist am Handgelenk eingerissen. Welche Arbeit steht auf dem Zettel?', ['Ärmel flicken','Knopf ersetzen','Reissverschluss kürzen'],0]] },
  cafe: { title:'Eine Schicht am Tresen', pay:17, pose:'serve', orders:[
    ['Bon 06 · Ein Cappuccino mit Hafermilch, ohne Zucker.', ['Cappuccino · Milch + Zucker','Cappuccino · Hafermilch','Espresso · Hafermilch'],1],
    ['Bon 07 · Zwei Espressi und ein Glas Wasser.', ['2 Espressi + 1 Wasser','2 Cappuccini + 1 Wasser','1 Espresso + 2 Wasser'],0]] },
  flower: { title:'Einen Strauss binden', pay:13, pose:'plant', orders:[
    ['Gelbe Blumen und Grün, bitte. Der Strauss kommt in eine schmale Vase.', ['3 Sonnenblumen + gebündeltes Grün','Rote Rosen + breiter Fächer','Weisse Lilien + breiter Fächer'],0],
    ['Weisse Blumen zur Taufe. Jemand verträgt keine stark duftenden Blumen.', ['Weisse Lilien','Weisse Nelken','Duftwicken'],1]] },
  laundry: { title:'Wäsche sortieren', pay:15, pose:'collect', orders:[
    ['Etikett · Wolle, Handwäsche kalt. In welchen Korb kommt das Stück?', ['Kochwäsche','Handwäsche kalt','Schnellprogramm warm'],1],
    ['Die Körbe sind weiss, dunkel und bunt. Wo kommen die schwarzen Jeans hin?', ['Weiss','Bunt','Dunkel'],2]] },
  fish: { title:'Bestellung einpacken', pay:15, pose:'serve', orders:[
    ['Die Kundin bestellt zwei Forellenfilets für die Fahrt nach Hause.', ['2 Forellenfilets · Kühlbeutel','2 Makrelen · Papiertüte','1 Forelle · Warmhaltebox'],0],
    ['Restaurantauftrag · Ein Kilo frische Muscheln auf Eis.', ['1 kg Lachs in Folie','1 kg Muscheln in der Kühlbox','2 kg Garnelen in der Kühlbox'],1]] },
  watch: { title:'Eine Uhr einstellen', pay:16, pose:'wind', orders:[
    ['Die Uhr geht fünf Minuten vor. Sie zeigt 14:40. Welche Zeit stellst du ein?', ['14:45','14:35','14:40'],1],
    ['Auftrag · Die Uhr geht zehn Minuten nach. Sie zeigt 09:50.', ['09:40','10:10','10:00'],2]] },
  print: { title:'Druckauftrag freigeben', pay:16, pose:'survey', orders:[
    ['20 Einladungen, vorne farbig, hinten leer. Welcher Auftrag geht an die Maschine?', ['20 · Farbe · einseitig','20 · Schwarz · doppelseitig','40 · Farbe · doppelseitig'],0],
    ['Bestellt sind fünf A3-Plakate. Der Stapel am Drucker ist A4.', ['Im A4-Format starten','A3 einlegen und 5 Exemplare einstellen','A4 beidseitig bedrucken'],1]] },
  record: { title:'Platten einsortieren', pay:14, pose:'read', orders:[
    ['Auf der Hülle steht «Westkai Trio · Jazz». In welches Fach kommt sie?', ['Filmmusik','Jazz','Klassik'],1],
    ['Hülle und Scheibe tragen unterschiedliche Katalognummern. Was machst du?', ['Die Hülle allein einsortieren','Die Scheibe ungeprüft verkaufen','Hülle und Platte zur Prüfung zurücklegen'],2]] },
};

function shiftPrompt(shop, day) {
  const job = work[shop.job];
  if (!job) return null;
  return { job, order:job.orders[day % job.orders.length] };
}

const stateFor = s => s.highStreet ??= loadHighStreet();
function tell(s, text, pose) {
  if (pose) s.gesture = { pose, at:s.time };
  s.saveDue = true;
  return text;
}

const products = {
  bread:[['roll','Laugenbrötchen',4,'Sättigung +26'],['packed','Sandwich einpacken',5,'1 Sandwich im Rucksack']],
  coffee:[['coffee','Milchkaffee',4,'Wasser +34 · Leben +2']],
  pharmacy:[['kit','Verbandstasche',12,'1 Verbandstasche im Rucksack'],['bandage','Wunde versorgen lassen',9,'Leben +22']],
  gift:[['bouquet','Blumengruss mit Karte',7,'1 Grusskarte zum Verschenken']],
  fish:[['fish','Forellenbrötchen',9,'Sättigung +42 · Leben +5']],
  kiosk:[['water','Wasser einpacken',2,'1 Wasserflasche im Rucksack']],
  produce:[['pear','Birne vom Stand',3,'Sättigung +18 · Wasser +12']],
};
const effects = {
  roll:{ food:26 }, coffee:{ drink:34, health:2 }, bandage:{ health:22 }, fish:{ food:42, health:5 }, pear:{ food:18, drink:12 },
};
const carried = { packed:['meal',9], kit:['kit',5], water:['water',9] };

function productStatus(s, id) {
  if (id === 'bouquet') return s.districtLife?.cards < 12 ? '' : 'Geschenktasche voll';
  if (carried[id]) {
    const [key, cap] = carried[id];
    return s.life[key] < cap ? '' : 'Rucksack voll';
  }
  const stats = { food:s.life.food, drink:s.life.drink, health:s.health };
  return Object.keys(effects[id]).some(key => stats[key] < 100) ? '' : 'Schon gut versorgt';
}

function applyProduct(s, id) {
  if (id === 'bouquet') s.districtLife.cards++;
  else if (carried[id]) s.life[carried[id][0]]++;
  else for (const [key, amount] of Object.entries(effects[id])) {
    const stats = key === 'health' ? s : s.life;
    stats[key] = Math.min(100, stats[key] + amount);
  }
}

const bikeTypes = ['bike','motorcycle'];
const bikeAt = (s, door) => bikeTypes.includes(s.parked?.rideType) && distance(s.parked,door) < 10;

export function serveShop(s, room, action, { door, outfit, clothes } = {}) {
  if (typeof action !== 'string' || !highStreetAction(s,room) || !s.life.unlocked || s.stars > 0) return '';
  const shop = highStreet[room.id];
  if (!openShop(shop,s.hour)) return '';
  const progress = stateFor(s);
  const [kind, value] = action.split(':');
  if (kind === 'shift') {
    const challenge = shiftPrompt(shop,s.day);
    if (!challenge || progress.shifts[room.id] === s.day) return '';
    if (String(challenge.order[2]) !== value) return 'Prüfe den Auftrag noch einmal.';
    s.money += challenge.job.pay;
    progress.shifts[room.id] = s.day;
    return tell(s,'Schicht erledigt · +$'+challenge.job.pay,challenge.job.pose);
  }
  if (kind === 'parcel') {
    if (room.id === post && progress.parcel === 0) {
      progress.parcel = 1;
      return tell(s,'Bring das adressierte Paket zur Druckerei.');
    }
    if (room.id === print && progress.parcel === 1) {
      progress.parcel = 2;
      return tell(s,'Die Druckerei hat quittiert. Bring den Empfangsschein zurück zur Post.','handover');
    }
    if (room.id === post && progress.parcel === 2) {
      progress.parcel = 3;
      s.money += 32;
      return tell(s,'Zustellung quittiert · +$32','handover');
    }
    return '';
  }
  if (shop.service === 'laundry' && kind === 'laundry') {
    if (progress.laundry) {
      if (s.time < progress.laundry.ready) return '';
      if (s.clothes.top.includes(progress.laundry.top)) s.outfit.top = progress.laundry.top;
      progress.laundry = null;
      return tell(s,'Die frisch gewaschene Jacke ist angezogen.','collect');
    }
    const price=shopPrice(s,12);
    if (s.outfit.top === 0 || s.money < price) return '';
    progress.laundry = { top:s.outfit.top, ready:s.time + 35 };
    s.money -= price;
    s.outfit.top = 0;
    delete s.outfit.set;
    return tell(s,'Die Reinigung dauert 35 Sekunden aktiver Spielzeit.','handover');
  }
  if (shop.service === 'bike' && kind === 'bike') {
    const price=shopPrice(s,9);
    if (!door || !bikeAt(s,door) || !s.parked.damage || s.money < price) return '';
    s.money -= price;
    const repaired = Math.min(s.parked.damage,35);
    s.parked.damage -= repaired;
    if (!s.parked.damage) delete s.parked.crush;
    return tell(s,'Repariert · '+Math.round(repaired)+' Schadenspunkte behoben','repair');
  }
  if (kind === 'wear') {
    const item = styles[shop.service];
    const index = Number(value);
    if (!item || !item.options.includes(index) || !clothes?.(item.key,index)) return '';
    return tell(s,outfit[item.key][index]+' angezogen.');
  }
  if(kind==='sample'){
    const product=products[shop.service]?.find(([id])=>id===value);
    const stats=Object.hasOwn(effects,value)&&effects[value];
    if(!product||!stats||!stats.food&&!stats.drink)return '';
    return taste(s,product[1],stats.food?'food':'drink');
  }
  const item = products[shop.service]?.find(([id]) => id === kind);
  if (!item || productStatus(s,kind)) return '';
  const price=shopPrice(s,item[2]);
  if (s.money < price) return '';
  s.money -= price;
  applyProduct(s,kind);
  return tell(s,item[1]+' · '+item[3],carried[kind] || kind === 'bouquet' ? 'collect' : undefined);
}

const styles = {
  tailor:{ key:'top', heading:'Jacken anpassen', options:[2,3,5] },
  barber:{ key:'hair', heading:'Frisuren', options:[1,2,3,5] },
  shoe:{ key:'shoes', heading:'Neue Sohlen', options:[1,2,3,4] },
};

export function renderHighStreet(t, context) {
  const { state:s, body, heading, line, section, caption, button, routeButton, message, changed, panel } = t;
  const { room, outfit, prices, point, clothes } = context;
  const shop = highStreet[room?.id];
  if (!shop || !highStreetAction(s,room)) { t.close(); return; }
  const progress = stateFor(s);
  const [opens, closes] = shop.hours;
  const clock = h => String(h).padStart(2,'0')+':00';
  heading.textContent = shop.title;
  body.append(caption((opens === 0 && closes === 24 ? 'Rund um die Uhr geöffnet' : clock(opens)+'–'+clock(closes)+' Uhr')+' · Guthaben $'+s.money));
  if (!openShop(shop,s.hour)) { body.append(line('Geschlossen','Komm ab '+clock(opens)+' Uhr wieder.')); return; }
  if (!s.life.unlocked || s.stars > 0) { body.append(line('Bedienung gerade nicht möglich')); return; }
  const discount=shopDiscount(s);
  function order(action) {
    if(discount!==shopDiscount(s))return panel('high-street');
    const text = serveShop(s,room,action,{ door:point(room.id), outfit, clothes });
    if (!text) return message('Prüfe das Guthaben und die Bedingungen am Tresen.');
    if (text === 'Prüfe den Auftrag noch einmal.') return message(text);
    panel('high-street');
    changed(text);
  }
  for (const [id,title,base,effect] of products[shop.service] || []) {
    const price=shopPrice(s,base);
    const unavailable = productStatus(s,id);
    const buy = button('Kaufen · $'+price,()=>order(id));
    buy.disabled = !!unavailable || s.money < price;
    body.append(line(title,(unavailable || effect)+savingLabel(base,price),buy));
    if((effects[id]?.food||effects[id]?.drink)&&!sampled(s,title))
      body.append(button(title+' gratis probieren',()=>order('sample:'+id)));
  }
  const style = styles[shop.service];
  if (style) {
    body.append(section(style.heading));
    for (const index of style.options) {
      const worn = s.outfit[style.key] === index;
      const owned = s.clothes[style.key].includes(index);
      const price = owned ? 0 : shopPrice(s,prices[style.key]);
      const pick = button(worn ? 'Aktiv' : owned ? 'Anziehen' : 'Kaufen · $'+price,()=>order('wear:'+index));
      pick.disabled = worn || s.money < price || style.key === 'top' && s.highStreet?.laundry?.top === index;
      body.append(line(outfit[style.key][index]+(owned?'':savingLabel(prices[style.key],price)),null,pick));
    }
  }
  if (shop.service === 'bike') {
    const available = bikeAt(s,point(room.id));
    const price=shopPrice(s,9);
    const fix = button('Reparieren · $'+price,()=>order('bike'));
    fix.disabled = !available || !s.parked?.damage || s.money < price;
    body.append(line('Pannenservice'+savingLabel(9,price),available ? 'Bis zu 35 Schadenspunkte reparieren.' : 'Stell dein Velo oder Motorrad vor den Laden.',fix));
  }
  if (shop.service === 'laundry') {
    const waiting = Math.max(0,Math.ceil((progress.laundry?.ready ?? s.time)-s.time));
    const price=shopPrice(s,12);
    const wash = button(progress.laundry ? 'Abholen' : 'Abgeben · $'+price,()=>order('laundry'));
    wash.disabled = progress.laundry ? waiting > 0 : s.outfit.top === 0 || s.money < price;
    body.append(line('Jackenreinigung'+(progress.laundry?'':savingLabel(12,price)),progress.laundry ? waiting ? `Fertig in ${waiting} s Spielzeit.` : 'Deine Jacke liegt bereit.' :
      s.outfit.top ? 'Du bekommst für die Wartezeit deine Kurierjacke.' : 'Zieh für diesen Service eine gekaufte Jacke an.',wash));
  }
  if (room.id === post || room.id === print) {
    const routes = { 1:print, 2:post };
    const valid = room.id === post ? [0,2].includes(progress.parcel) : progress.parcel === 1;
    const labels = ['Paket übernehmen','Paket abgeben','Empfangsschein abgeben','Erledigt'];
    if (valid) body.append(line('Ein Paket für die Druckerei',progress.parcel ? 'Empfang quittieren' : 'Bring das Paket zur Druckerei und den Empfangsschein zurück. · $32',
      button(labels[progress.parcel],()=>order('parcel'))));
    else if (routes[progress.parcel]) body.append(line('Ein Paket für die Druckerei',progress.parcel === 1 ? 'Die Druckerei wartet auf das Paket.' : 'Die Post wartet auf den Empfangsschein.',routeButton(point(routes[progress.parcel]))));
    else if (progress.parcel === 3) body.append(line('Ein Paket für die Druckerei','Zustellung abgeschlossen.'));
  }
  const challenge = shiftPrompt(shop,s.day);
  if (!challenge) return;
  const { job, order: [request, choices] } = challenge;
  body.append(section(job.title));
  if (progress.shifts[room.id] === s.day) { body.append(caption('Schicht abgeschlossen · Morgen ist eine neue Bestellung da.')); return; }
  body.append(caption(request+' · Lohn $'+job.pay));
  choices.forEach((label,index) => body.append(button(label,()=>order('shift:'+index))));
}
