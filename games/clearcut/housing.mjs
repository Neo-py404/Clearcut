import { dressWounds } from './injuries.mjs';
import { distance, roomFor, timeLabel, updateClock, useObject, useOutfit } from './habitat.mjs';
import { HOME_ID, buildingFor, entranceFor } from './map.mjs';
import { terrainHeight } from './island.mjs';
import { outfitSet } from './cast-art.mjs';
import { separated } from './street.mjs';
import { cut } from './moments.mjs';
import { myRoom } from './premises.mjs';

const wakeMinute = 7 * 60 + 30;
const safeScenes = ['free', 'end'];
const meal = { food: 54, water: 27, health: 24 };

export function loadLifestyle(raw) {
  const restDay = Number.isSafeInteger(raw?.restDay) ? Math.max(0, Math.min(1e8, raw.restDay)) : 0;
  const restaurant = ['prep', 'dine', 'done'].includes(raw?.restaurant) ? raw.restaurant : 'offer';
  return { restDay, restaurant };
}

const lifestyle = state => state.lifestyle ??= loadLifestyle();
const nearby = (state, fixtures, radius) => fixtures.reduce((nearest, fixture) => {
  const gap = distance(state, fixture);
  return gap < radius && (!nearest || gap < distance(state, nearest)) ? fixture : nearest;
}, null);

function onFoot(state) {
  return !(state.inCar || state.seat || state.jail || state.detained || state.arrest || state.aiming ||
    state.defeat || state.knockedAt != null || state.climb || state.onRoof || state.jumpAge || state.storyClip);
}

function inverMorning(state) {
  return state.film?.scene === 'inver' && state.interior === HOME_ID && !state.film.inver?.foot;
}

export function sleepRestriction(state) {
  if (!onFoot(state) || !myRoom(state)) return 'Nur am eigenen Bett.';
  if (state.stars > 0 || state.police?.active || state.film?.hideBy > state.time)
    return 'Warte, bis die Fahndung vorbei ist.';
  if (state.film && !safeScenes.includes(state.film.scene) && !inverMorning(state))
    return 'Deine aktuelle Mission ist noch offen.';
  if (state.pizzaTarget || state.courierTarget || state.activities?.active || state.profession?.active ||
    state.journeys?.active || state.coast?.active || state.careers?.active || state.trialIndex != null)
    return 'Schliesse zuerst deinen laufenden Auftrag ab.';
  if (state.lifestyle?.restDay === state.day && state.hour < 17)
    return 'Du hast heute schon geschlafen.';
  return null;
}

export function isClothesShop(state, room = roomFor(state)) {
  return !!(room && onFoot(state) && (room.kind === 'shopping' || room.id === 'b:1:0:store') &&
    nearby(state, room.fixtures.filter(f => f.kind === 'counter'), 3.25));
}

function restaurantOpen(state) {
  return state.hour >= 6 && state.hour < 23;
}

export function restaurantStep(state, room = roomFor(state)) {
  if (!onFoot(state) || room?.kind !== 'restaurant' || !restaurantOpen(state) || state.stars ||
      state.film && !safeScenes.includes(state.film.scene)) return null;
  const stage = state.lifestyle?.restaurant || 'offer';
  if (stage === 'offer' && room.food && distance(state, room.food) < 2.9)
    return { id: 'restaurant:offer', label: 'In der Küche helfen', detail: 'Tagesmenü als Dank', ...room.food };
  if (stage === 'prep') {
    const oven = nearby(state, room.fixtures.filter(f => f.kind === 'oven'), 2.55);
    if (oven) return { id: 'restaurant:prep', label: 'Tagesmenü anrichten', detail: 'Zum Seestern · An der Küche', x: oven.x, z: oven.z };
  }
  if (stage === 'dine') {
    const chair = nearby(state, room.seats, 2.15);
    if (chair) return { id: 'restaurant:dine', label: 'Tagesmenü essen', detail: 'Zum Seestern · Am Tisch', x: chair.x, z: chair.z, chair };
  }
  return null;
}

export function restaurantStatus(state) {
  return ({ offer: 'Hilf in der Küche und iss anschliessend am Tisch.', prep: 'Geh zum Ofen und richte das Tagesmenü an.',
    dine: 'Dein Essen ist fertig. Such dir einen Platz am Tisch.', done: 'Auftrag abgeschlossen. Du kannst weiterhin von der Karte bestellen.' })[state.lifestyle?.restaurant || 'offer'];
}

// A living patient always belongs to the rescue interaction. Once dispatch
// assigns a crew, its treatment and stretcher sequence have sole control.
export function outfitAction(s) {
  if (s.rating!=='brutal' || s.film?.scene!=='free' || !onFoot(s) || s.swimming || s.carrying ||
      s.emergency || s.police?.surrender || s.police?.interview || s.onTrain || s.busRide) return null;
  let pick=null, nearest=1.85;
  for (const id in s.down) {
    const e=s.down[id];
    if (!e.fatal || !e.outfitId || e.taken || e.transported || e.carried || e.medic || e.vehicle ||
        e.until<=s.time || e.interior!==s.interior || e.unit!==(s.unit||'') || s.police?.disguise?.id===id ||
        !e.patient || !['person','worker'].includes(e.patient.kind) || s.locker.sets.includes(e.outfitId)) continue;
    const gap=distance(s,e);
    if (gap>nearest || Math.abs(e.height-(s.interior?0:terrainHeight(s.x,s.z)))>1.35 || separated(s,e)) continue;
    const set=outfitSet(e.outfitId);
    if (!set) continue;
    nearest=gap;
    pick={id:'outfit:take',person:id,label:'Outfit stehlen',detail:set.name+' · In den Kleiderschrank',x:e.x,z:e.z};
  }
  return pick;
}

export function takeOutfit(s,person) {
  if (!person || outfitAction(s)?.person!==person) return false;
  const e=s.down[person], locker=s.locker;
  locker.sets.unshift(e.outfitId);
  e.taken=true;
  s.gesture={at:s.time,pose:'work'};
  s.saveDue=true;
  s.events.push({type:'notification',text:outfitSet(e.outfitId).name+' im Kleiderschrank'+
    (locker.sets.length===1?' · Geh nach Hause und zieh das Outfit an.':'')});
  return true;
}

export function lockerGoal(s) {
  if (s.rating!=='brutal' || s.film?.scene!=='free' || !s.locker?.sets.length || s.locker.changed) return null;
  return {...entranceFor(buildingFor(HOME_ID)),locker:true,label:'Kleiderwechsel · Nach Hause'};
}

export function wearSet(s,id) {
  const set=outfitSet(id);
  if (!set || s.rating!=='brutal' || !s.locker.sets.includes(id) || homeLifestyleAction(s)?.id!=='home:wardrobe' ||
      s.highStreet?.laundry?.top===set.top) return false;
  for (const slot of ['top','shoes','accessory']) {
    if (!s.clothes[slot].includes(set[slot])) s.clothes[slot].push(set[slot]);
    useOutfit(s,slot,set[slot]);
  }
  s.outfit.set=id;
  if (!s.locker.changed) s.events.push({type:'notification',text:'Kleiderwechsel abgeschlossen · '+set.name+' angezogen'});
  s.locker.changed=true;
  s.saveDue=true;
  return true;
}

export function homeLifestyleAction(state, room = roomFor(state)) {
  if (!onFoot(state) || !room) return null;
  const service = restaurantStep(state, room);
  if (service && service.id !== 'restaurant:offer') return service;
  if (isClothesShop(state, room)) return { id: 'wardrobe', label: 'Kleidung kaufen', detail: room.name };
  if (!myRoom(state)) return null;
  const furniture = nearby(state, room.fixtures.filter(f => ['bed', 'wardrobe'].includes(f.kind)), 1.95);
  if (!furniture) return null;
  const { x, z } = furniture;
  if (furniture.kind === 'wardrobe') return { id: 'home:wardrobe', label: 'Kleiderschrank öffnen',
    detail: lockerGoal(state)?'Neues Outfit anziehen':'Kleidung wechseln', x, z };
  const restriction = sleepRestriction(state);
  return { id: 'home:sleep', label: 'Bis 07:30 schlafen', detail: restriction || 'Leben wiederherstellen', x, z,
    disabled: !!restriction };
}

function sleepAtBed(state) {
  const before = state.health;
  const passed = Math.round((state.time + state.clockOffset * 60 + 930) * 1e6) / 1e6;
  const nextMorning = (Math.floor((passed - wakeMinute) / 1440) + 1) * 1440 + wakeMinute;
  state.clockOffset = (nextMorning - 930 - state.time) / 60;
  state.health = 100;
  dressWounds(state);
  state.speed = 0;
  updateClock(state);
  lifestyle(state).restDay = state.day;
  const inver = inverMorning(state);
  if (state.cutMode !== 'off' && !state.stillCuts) state.storyClip = 'sleep';
  if (inver) cut(state, 'morning-shift', null, { story: true, afterFilm: true });
  state.saveDue = true;
  const recovery = before < 100 ? ' · Volle Gesundheit' : '';
  const morning = inver ? ' · Die Werft in Inver sucht Leute.' : '';
  state.events.push({ type: 'notification', text: `${timeLabel(state)} · Ausgeschlafen${recovery}${morning}` });
  return true;
}

export function useRestaurant(state, id) {
  const action = restaurantStep(state);
  if (action?.id !== id) return false;
  const life = lifestyle(state);
  let text;
  if (id === 'restaurant:offer') {
    life.restaurant = 'prep';
    text = 'Auftrag angenommen · Richte das Tagesmenü am Ofen an.';
  } else if (id === 'restaurant:prep') {
    life.restaurant = 'dine';
    state.heading = Math.atan2(action.x - state.x, action.z - state.z);
    state.gesture = { pose: 'cook', at: state.time };
    text = 'Das Essen ist fertig · Such dir einen Platz am Tisch.';
  } else {
    useObject(state, { id: 'use:' + action.chair.id, prop: action.chair });
    life.restaurant = 'done';
    const before = { food: state.life.food, water: state.life.drink, health: state.health };
    state.life.food = Math.min(100, before.food + meal.food);
    state.life.drink = Math.min(100, before.water + meal.water);
    state.health = Math.min(100, before.health + meal.health);
    state.emotion = { name: 'happy', since: state.time };
    cut(state, 'restaurant-meal', null, { heading: state.seat.heading });
    const gains = [[state.life.food - before.food, 'Essen'], [state.life.drink - before.water, 'Wasser'],
      [state.health - before.health, 'Leben']].filter(([amount]) => amount >= 1)
      .map(([amount, label]) => `+${Math.floor(amount)} ${label}`);
    text = ['Tagesmenü gegessen', ...gains].join(' · ');
  }
  state.saveDue = true;
  state.events.push({ type: 'notification', text });
  return true;
}

export function useHomeLifestyle(state, id) {
  if (id.startsWith('restaurant:')) return useRestaurant(state, id);
  const action = homeLifestyleAction(state);
  if (action?.id !== id || action.disabled) return false;
  if (id === 'home:sleep') return sleepAtBed(state);
  if (id !== 'home:wardrobe') return false;
  state.openPanel = 'wardrobe';
  return true;
}

export function gymSummary(state) {
  const strength = Math.min(6, state.life.strength);
  const rhythm = Math.min(6, state.life.rhythm);
  const lift = strength ? `Verkehrsschaden zu Fuss −${strength}` : 'Schützt bei Kollisionen';
  const steps = rhythm ? `Sprunghöhe +${Math.round(rhythm * 3.5)} cm` : 'Für höhere Sprünge';
  return `Kraft ${strength}/6 · ${lift} | Koordination ${rhythm}/6 · ${steps}`;
}
