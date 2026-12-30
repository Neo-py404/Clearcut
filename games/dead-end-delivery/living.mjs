import { dressWounds, activeInjury, legInjury, refreshLeg } from './injuries.mjs';
import { buildingFor, SCHOOL_ID } from './map.mjs';
import { myRoom, roomLayout } from './premises.mjs';
import { cut } from './moments.mjs';
import { magazines, validMagazine } from './rounds.mjs';
import { shopPrice } from './social-credit.mjs';

const limited = (n, high, fallback = 0) => Number.isFinite(n) ? Math.min(high, Math.max(0, n)) : fallback;
const count = (n, fallback) => Math.floor(limited(n, 999, fallback));
const numbers = (v, n) => Object.fromEntries(Object.entries(v || {}).filter(([key, value]) =>
  /^[a-z0-9:/.-]{1,86}$/i.test(key) && Number.isFinite(value) && value >= 0).slice(-n));
export const goods = [
  { id: 'water', name: 'Wasserflasche', fee: 2, amount: 1, description: 'Stillt 70 Durstpunkte' },
  { id: 'meal', name: 'Käsesandwich', fee: 5, amount: 1, description: '60 Sättigung und 12 Leben' },
  { id: 'kit', name: 'Verbandstasche', fee: 14, amount: 1, description: '+45 Leben und Verletzungen versorgen' },
  { id: 'ammo', name: 'Patronen', fee: 14, amount: 12, description: 'Gemeinsamer Munitionsvorrat' },
  ...magazines,
  { id: 'flare', name: 'Nebelgranate', fee: 19, amount: 1, description: 'Unterbricht die Sicht der Streife' },
  { id: 'grenade', name: 'Granate', fee: 42, amount: 1, description: 'Flächenschaden an Fahrzeugen und Hindernissen' },
  { id: 'pulse', name: 'Impulsbombe', fee: 58, amount: 1, description: 'Legt Fahrzeuge im Umkreis kurzzeitig still' },
  { id: 'tnt', name: 'TNT', fee: 135, amount: 1, description: 'Westkai und Lichtbrück · Startet am Eingang freigegebener Türme einen Abriss-Countdown' },
  { id: 'file', name: 'Alte Feile', fee: 13, amount: 1, description: 'Öffnet den Seitengang im Zellentrakt' },
  { id: 'compact', name: 'Kurzkarabiner', fee: 65, amount: 1, description: 'Kurze Schussfolge · Reichweite 58 m · inklusive 18 Schuss' },
  { id: 'mg', name: 'Maschinengewehr M50', fee: 145, amount: 1, description: 'Für Dauerfeuer gedrückt halten · inklusive 72 Schuss' },
  { id: 'sniper', name: 'Sniper', fee: 110, amount: 1, description: '6× Visier · 190 m · 8 Schuss' }
];

export function loadLife(v) {
  const raw = v && typeof v === 'object' ? v : {};
  return { food: limited(raw.food, 100, 100), drink: limited(raw.drink, 100, 100),
    deprived: limited(raw.deprived,48),
    unlocked: raw.unlocked !== false, training: raw.training === true,
    item: ['none','pistol','flare','grenade','pulse'].includes(raw.item) ||
      ['sniper','compact','mg'].includes(raw.item) && count(raw[raw.item]) ? raw.item : 'none',
    mg:Math.min(1,count(raw.mg)),
    compact:Math.min(1,count(raw.compact)),sniper:Math.min(1,count(raw.sniper)),pistol:raw.pistol!==0?1:0,
    ammo: count(raw.ammo, 24), meal: count(raw.meal, 1), water: count(raw.water, 2), kit: count(raw.kit, 0),
    fogRounds:count(raw.fogRounds), pulseRounds:count(raw.pulseRounds),
    magazine:validMagazine(raw,raw.magazine)&&count(raw[raw.magazine])?raw.magazine:null,
    receivedAdvance:raw.receivedAdvance===true,
    grenade: count(raw.grenade), flare: count(raw.flare), pulse: count(raw.pulse), file: count(raw.file), tnt: count(raw.tnt),
    drawers: numbers(raw.drawers, 180), finds: numbers(raw.finds, 80), shopDays: numbers(raw.shopDays, 80),
    history: (Array.isArray(raw.history) ? raw.history : []).filter(v => v && typeof v.who === 'string' && typeof v.reason === 'string')
      .slice(-32).map(v => ({ who: v.who.slice(0,55), reason: v.reason.slice(0,85), level: Math.floor(limited(v.level,5)),
        at: limited(v.at, 1e9), day: limited(v.day, 1e8,1), hour: limited(v.hour,24) })),
    stamps: count(raw.stamps), paid: count(raw.paid), drills: count(raw.drills), trips: count(raw.trips),
    deposits: Math.floor(limited(raw.deposits, 9999999)), reputation: Math.floor(limited(raw.reputation, 100, 45)),
    glasses: raw.glasses === true, strength: count(raw.strength), rhythm: count(raw.rhythm), repair: count(raw.repair),
    lifts: count(raw.lifts) % 5, steps: count(raw.steps) % 5,
    books: Array.isArray(raw.books) ? [...new Set(raw.books.filter(id=>['pass','fox','tide'].includes(id)))] : [],
    showerDay:Math.floor(limited(raw.showerDay,1e8)),
    outfitName: typeof raw.outfitName === 'string' ? raw.outfitName.slice(0,24) : '' };
}
export function reportIncident(s, who, reason, level = s.stars) {
  if (!s.life) return;
  const last = s.life.history.at(-1);
  if (!who || last?.who === who && last.reason === reason && s.time - last.at < 6) return;
  s.life.history.push({ who, reason, level, at: s.time, day: s.day, hour: s.hour });
  if (s.life.history.length > 32) s.life.history.shift();
  s.life.reputation = Math.max(0, s.life.reputation - 1);
}
export function exerciseTiming(phase,reps,level) {
  return {meter:.5-.5*Math.cos(phase),target:[.35,.7,.45,.28,.6][reps],tolerance:.19-Math.min(6,level)*.009};
}
export function gymAction(s, room) {
  if (!room || (room.kind !== 'gym' && !myRoom(s)) || s.jumpAge || s.aiming) return null;
  let nearest, range = 2.28;
  for (const f of room.fixtures) {
    if (f.kind !== 'equipment' && f.kind !== 'gym-mat') continue;
    const d = Math.hypot(s.x - f.x, s.z - f.z);
    if (d < range) { nearest = f; range = d; }
  }
  if (!nearest) return null;
  const weight = nearest.kind === 'equipment';
  const reps = weight ? s.life.lifts : s.life.steps;
  const level = Math.min(6, weight ? s.life.strength : s.life.rhythm);
  const phase = s.time * (weight ? 3.25 : 3.95);
  return { id: weight ? 'fitness:lift' : 'fitness:step', x: nearest.x, z: nearest.z,
    label: weight ? 'Hantel heben' : 'Schrittkombi', detail: (weight?'Bankdrücken · ':'Gold treffen · ') + reps + '/5',
    ...exerciseTiming(phase,reps,level),
    disabled: s.time < s.nextRep };
}

export function exercise(s, action) {
  const lift = action.id === 'fitness:lift';
  const skill = lift ? 'strength' : 'rhythm', reps = lift ? 'lifts' : 'steps';
  s.nextRep = s.time + .5;
  if (Math.abs(action.target - action.meter) > action.tolerance) {
    s.events.push({type:'notification', text:'Knapp daneben · Warte auf das goldene Feld'});
    return;
  }
  s.heading = Math.atan2(action.x - s.x, action.z - s.z);
  if(!action.onBench)s.rep = { lift, since: s.time };
  if (++s.life[reps] < 5) return;
  s.life[reps] = 0;
  const improved = s.life[skill] < 6;
  if (improved) s.life[skill]++;
  s.health = Math.min(100, s.health + 8);
  if(!action.onBench)cut(s,lift?'strength':'rhythm');
  const bonus = lift ? 'Kraft · Weniger Schaden im Verkehr' : 'Koordination · Höhere Sprünge';
  s.events.push({type:'subtitle', speaker:myRoom(s)?'Heimtraining':'Jo', text:improved ? bonus + ' · Stufe ' + s.life[skill] + '/6' :
    'Sauberer Satz! Du hältst deine Form.'});
}

export function stepNeeds(s, dt) {
  const a = s.life;
  const {food,drink} = a;
  const prior = Math.min(drink, food);
  const exercise = !s.inCar && Math.abs(s.speed) > 5 ? 1.12 : 1;
  a.drink = Math.max(0, a.drink - dt * exercise / 10.8);
  a.food = Math.max(0, a.food - dt * exercise / 13.8);
  const vital = Math.min(a.drink, a.food);
  if (prior > 25 && vital <= 25) s.events.push({ type:'notification', text:'Denk an Proviant · Im Inventar kannst du essen und trinken.' });
  if (prior > 10 && vital <= 10) s.events.push({ type:'notification', text:'Dir ist schwindlig. Iss oder trink etwas, um wieder schneller zu laufen.' });
  s.dizzy = vital <= 10;
  if(vital>0)a.deprived=0;
  // Never punish the player while locked inside a tutorial or a vehicle
  // they do not control. A depleted bar leaves a further 45 s to get help.
  if(s.jail||s.arrest||s.detained||s.storyClip||s.crossing||s.busRide||s.onTrain||
    s.ferry||s.swing||s.downhill||s.doorPuzzle||!a.unlocked||s.film&&s.film.scene!=='free')return;
  if(!s.inCar&&!s.stars&&!s.aiming) {
    if(food>10&&a.food<=10)cut(s,'empty-stomach');
    else if(drink>10&&a.drink<=10)cut(s,'last-drop');
  }
  if(vital>0||s.rating!=='brutal')return;
  if(!a.deprived)s.events.push({type:'notification',text:(!a.drink?'Trink Wasser':'Iss etwas')+' · In 45 Sekunden verlierst du Leben.'});
  a.deprived=(a.deprived||0)+dt;
  while(a.deprived>=48){
    a.deprived-=3;
    s.health=Math.max(0,s.health-2);
    if(!s.health)return !a.drink?'Verdurstet':'Verhungert';
  }
}
export function eat(s, drink, points) {
  if(points>0)refreshLeg(s);
  const key = drink ? 'drink' : 'food';
  s.life[key] = Math.min(100, s.life[key] + points);
  if (!drink) s.life.drink = Math.min(100, s.life.drink + points * 0.12);
  if(s.life.drink>0&&s.life.food>0)s.life.deprived=0;
  s.dizzy = Math.min(s.life.food,s.life.drink) <= 10;
}
export function consume(s, id, { inHand = false } = {}) {
  if (!s.life.unlocked || !['meal','water','kit'].includes(id) || s.life[id] < 1) return false;
  if (!legInjury(s)&&(id === 'meal' && s.life.food > 99 && s.health >= 100 || id === 'water' && s.life.drink > 99) ||
      id === 'kit' && s.health >= 100 && !activeInjury(s)) return false;
  const critical=s.health<=25 && (id==='meal'?s.life.food<=10:id==='water'?s.life.drink<=10:true);
  if (id !== 'kit') eat(s, id === 'water', id === 'water' ? 70 : 60);
  s.health = Math.min(100, s.health + (id === 'kit' ? 45 : id === 'meal' ? 12 : 0));
  if(id==='kit')dressWounds(s);
  s.life[id]--;
  if (inHand) s.supplyUse = { id, at: s.time };
  if(!inHand&&!s.inCar&&!s.aiming&&!s.stars){
    const shots=critical?{meal:'last-crust',water:'bottoms-up',kit:'tourniquet'}:
      {meal:'bite',water:'refreshed',kit:'bandage'};
    cut(s,shots[id]);
  }
  return true;
}

export const recipes = [
  { name: 'Leitungswasser', price: 0, drink: 100 },
  { name: 'Tomatensuppe', price: 2, food: 32, drink: 30 },
  { name: 'Hafenpfanne', price: 5, food: 84, health: 18 },
  { name: 'Lunchbox packen', price: 7, packed: true }
];

export function cook(s, dish) {
  if (!myRoom(s) || !recipes.includes(dish) || s.money < dish.price) return false;
  if (dish.packed) {
    if (!s.life.unlocked || s.life.meal > 997) return false;
    s.life.meal += 2;
  } else {
    if (!(dish.food && s.life.food < 99 || dish.drink && s.life.drink < 99 || dish.health && s.health < 100 ||
        (dish.food||dish.drink)&&legInjury(s))) return false;
    if (dish.food) eat(s, false, dish.food);
    if (dish.drink) eat(s, true, dish.drink);
    if (dish.health) s.health = Math.min(100, s.health + dish.health);
  }
  s.money -= dish.price;
  const index=recipes.indexOf(dish);
  const counter=roomLayout(s.interior,s.unit)?.fixtures.find(f=>f.kind==='kitchen');
  // Face the fixture for the gesture, even if the player backed up to it.
  // The renderer alone turns Mina, leaving the walking and look axes intact.
  const target=counter&&{x:counter.x+[-.34,.21,.21,0][index],z:counter.z};
  cut(s,['sink','tomato','pan','lunchbox'][index],target);
  return true;
}

const basicGoods=['meal','water','kit'];
// Nela covers most of the first contract weapon. Returning to the apartment
// on foot must still leave the player enough for the rent after this purchase.
export function supplyBase(s,g){
  return g.id==='sniper' && s.profession?.role==='hitman' && !s.profession?.cleared?.hitman &&
    !s.life.receivedAdvance && !s.life.sniper ? 35 : g.fee;
}
export const supplyPrice=(s,g)=>shopPrice(s,supplyBase(s,g));
export function stocked(s,id) {
  if(!s.interior)return false;
  if(s.unit==='night')return s.rating==='brutal' && !basicGoods.includes(id) && id!=='file';
  const kind=buildingFor(s.interior)?.kind;
  if(id==='file')return s.rating==='brutal'&&['shop','shopping'].includes(kind);
  return basicGoods.includes(id)&&['shop','shopping','station','cafe','restaurant','pizzeria'].includes(kind);
}
export function buySupply(s, id) {
  const g = goods.find(o => o.id === id);
  if (!g || s.money < supplyPrice(s,g) || s.life[id] + g.amount > 999 || !s.interior || !s.life.unlocked) return false;
  const gun=['sniper','compact','mg'].includes(id);
  if(!stocked(s,id) || (gun&&s.life[id]))return false;
  const fee=supplyPrice(s,g);
  s.money -= fee;
  if(supplyBase(s,g)<g.fee)s.life.receivedAdvance=true;
  s.life[id] += g.amount;
  if(id==='ammo')s.life.pistol=1;
  if(magazines.some(g=>g.id===id)&&!s.life.magazine)s.life.magazine=id;
  if(id==='file'&&!s.aiming)cut(s,'lifeline');
  if(gun)s.life.ammo=Math.min(999,s.life.ammo+({sniper:8,compact:18,mg:72})[id]);
  if(['water','meal','kit'].includes(id)&&!s.aiming)cut(s,'buy-'+id,null,{story:true});
  if(s.unit==='night'&&s.rating==='brutal'&&!s.aiming){
    if(gun)cut(s,'cut-seal');
    else if(id==='ammo')cut(s,'not-a-receipt');
  }
  return true;
}
export function stashAction(s, room) {
  if (!room || room.id===SCHOOL_ID || !['apartments','house','office','warehouse','shop','shopping'].includes(room.kind)) return null;
  let best = null, score = 2.12;
  for (const f of room.fixtures) {
    const type = ({ shelf: 'Schrank', desk: 'Schublade', box: 'Kiste', counter: 'Kasse', table:'Tischfach', cabinet:'Kommode' })[f.kind];
    if (!type) continue;
    const dx = Math.max(0, Math.abs(s.x - f.x) - f.w * .5), dz = Math.max(0, Math.abs(s.z - f.z) - f.d * .5);
    const d = Math.hypot(dx,dz);
    if (d >= score) continue;
    const key = room.id + '/' + (s.unit || 'base') + '/' + room.fixtures.indexOf(f);
    const home = myRoom(s);
    score = d;
    best = { id:'stash:' + key, key, label: home ? 'Versteck öffnen' : type + ' durchsuchen',
      detail: home ? 'Dein Zuhause' : s.life.drawers[key] === s.day ? 'Für heute leer' : 'Fremdes Eigentum',
      disabled: !home && s.life.drawers[key] === s.day, x:f.x,z:f.z, home };
  }
  return best;
}
export function searchStash(s, action) {
  if (action.home) { s.openPanel = 'stash'; return 0; }
  const key = action.key;
  if (!key || s.life.drawers[key] === s.day) return 0;
  s.life.drawers[key] = s.day;
  let v = s.day;
  for (const c of key) v = (v * 33 + c.charCodeAt(0)) >>> 0;
  const amount = 3 + v % 17;
  s.money += amount;
  cut(s,v%5===0?'wrong-pocket':'drawers',action);
  if (v % 5 === 0) s.life.kit++;
  s.events.push({ type:'notification', text:'+$' + amount + (v % 5 === 0 ? ' und eine Verbandstasche' : '') + ' gefunden' });
  return amount;
}
export function transfer(s, n) {
  if (!myRoom(s) || !Number.isSafeInteger(n) || !n || n > s.money || -n > s.life.deposits || s.life.deposits + n > 9999999) return false;
  s.money -= n;
  s.life.deposits += n;
  cut(s,n>0?'pay-in':'pay-out');
  return true;
}
