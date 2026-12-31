import {bridgeChannel,hitsGuardrail} from './harbor-span.mjs';
import { outfitSet } from './cast-art.mjs';
import { cabinFits } from './pinewood-sites.mjs';
import { shopPrice } from './social-credit.mjs';
import { clearPark } from './park-rides.mjs';
import {metroFloor,metroFits} from './metro.mjs';
import { branchVariant } from './bank-branches.mjs';
import { BLOCK, APARTMENT_IDS, HOME_ID, buildingFor, buildingsFor, interiorFor, propsFor, isLand, isWater, TILE, skywalks } from './map.mjs';
import { roomLayout, myRoom, roofLanding } from './premises.mjs';
import { cut } from './moments.mjs';
import { WORLD_LIMIT, terrainHeight } from './island.mjs';
import { SEA_LIMIT, surfaceSwell } from './strand.mjs';
import { inLicht, canalDepth } from './licht.mjs';
import { constructionFits, propCondition } from './construction.mjs';
import { bookcase } from './district-life.mjs';

export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const distance = (a, b) => Math.hypot(b.x - a.x, b.z - a.z);
// Walking this close must have the same result regardless of who moves first.
export const passingDistance = actor => actor.animal ? 0.46 : actor.kind === 'child' ? 0.62 : 0.73;
const slots = { hair: 6, top: 6, shoes: 5, accessory: 7 };
export const wardrobePrices = { hair: 12, top: 22, shoes: 16, accessory: 9 };
export const finishes = [
  { label: 'Abendrot', wall: 0xe8b798 },
  { label: 'Segelhafen', wall: 0xa3c8cd },
  { label: 'Waldhaus', wall: 0xc6cfac },
  { label: 'Stadtlichter', wall: 0xbca6c5 },
  { label: 'Terrakotta', wall: 0xeabb92 },
  { label: 'Bergsee', wall: 0xadcbc4 }
];

export function decorate(state, index) {
  if (!myRoom(state) || state.crewFlat?.id===state.interior || !Number.isInteger(index) || !finishes[index]) return false;
  state.finishes[state.interior] = index;
  state.fixtureRevision++;
  return true;
}
export const furniture = {
  chair: { label: 'Lesesessel', w: 0.92, d: 0.86, h: 0.53, color: 0x459b91, price: 14 },
  table: { label: 'Beistelltisch', w: 1.1, d: 0.8, h: 0.65, color: 0xc78253, price: 20 },
  planter: { label: 'Zimmerpalme', w: 0.66, d: 0.66, h: 0.63, color: 0xe99667, price: 11 },
  shelf: { label: 'Plattenregal', w: 1.26, d: 0.54, h: 1.24, color: 0x65629e, price: 28 }
};
export const homes = [
  [HOME_ID, 'Wohnung am Kai', 0, 'Marktgasse 17 · Wohnung 101'],
  [APARTMENT_IDS[1], 'Studio über der Pizzeria', 165, 'Altstadt · Wohnung 101'],
  [APARTMENT_IDS[2], 'Loft am Markt', 340, 'Marktquartier · Wohnung 101'],
  ['b:land:ufer:2', 'Landhaus am Wasser', 520, 'Fischerdorf · Eigenes Haus'],
  ['b:land:wald:5', 'Chalet in Waldheim', 790, 'Waldheim · Eigenes Haus'],
  ['b:land:klippe:2', 'Villa Panorama', 1240, 'Klippenbucht · Eigenes Haus'],
].map(([id, name, price, description]) => ({ id, name, price, description, ...buildingFor(id)?.door }));

const validOption = (key, value) => Number.isInteger(value) && value >= 0 && value < slots[key];
function loadOutfit(saved) {
  const outfit = {}, clothes = {};
  for (const key in slots) {
    const purchased = saved.clothes?.[key];
    clothes[key] = [...new Set([0, ...(Array.isArray(purchased) ? purchased.filter(v => validOption(key, v)) : [])])];
    if (key === 'accessory') {
      clothes[key] = clothes[key].filter(v => v < 5);
      for (const [i, id] of ['toni', 'rosa'].entries()) {
        const wins = saved.journal?.matches?.[id]?.wins;
        if (Number.isSafeInteger(wins) && wins > 0) clothes[key].push(5 + i);
      }
    }
    outfit[key] = clothes[key].includes(saved.outfit?.[key]) ? saved.outfit[key] : 0;
  }
  const sets = Array.isArray(saved.locker?.sets) ? [...new Set(saved.locker.sets.filter(outfitSet))] : [];
  const locker = { sets, changed: sets.length > 0 && saved.locker.changed === true };
  if (locker.changed && sets.includes(saved.outfit?.set) && outfitSet(saved.outfit.set).top === outfit.top)
    outfit.set = saved.outfit.set;
  return { outfit, clothes, locker };
}

export function useOutfit(state, key, value) {
  if (typeof key !== 'string' || !Object.hasOwn(slots, key) || !validOption(key, value)) return false;
  if (key === 'top' && state.highStreet?.laundry?.top === value) return false;
  const { clothes, outfit } = state;
  if (!clothes[key].includes(value)) {
    if (key === 'accessory' && value >= 5) return false;
    const price = key==='accessory' && value===4 ? 0 : shopPrice(state,wardrobePrices[key]);
    if (state.money < price) return false;
    state.money -= price;
    clothes[key].push(value);
  }
  outfit[key] = value;
  if (key === 'top') delete outfit.set;
  if(key==='accessory'&&state.life)state.life.outfitName='custom';
  state.emotion = { name: 'happy', since: state.time };
  return true;
}

export function buyHome(state, id) {
  const home = homes.find(item => item.id === id);
  if (!home || !Number.isFinite(home.x) || state.apartments.includes(id) || state.money < home.price) return false;
  state.money -= home.price;
  state.apartments.push(id);
  return true;
}

export function boxHit(x, z, radius, b) {
  const dx = Math.max(0, Math.abs(x - b.x) - b.w / 2);
  const dz = Math.max(0, Math.abs(z - b.z) - b.d / 2);
  return dx * dx + dz * dz < radius * radius;
}

function furnishingsValid(room, existing, f) {
  // Keep a permanent central path clear from the entrance to the rear wall.
  if (!room || !Number.isFinite(f.x) || !Number.isFinite(f.z) || Math.abs(f.x) < 0.94 + f.w / 2 ||
      Math.abs(f.x) + f.w / 2 > room.w / 2 - 0.25 || Math.abs(f.z) + f.d / 2 > room.d / 2 - 0.25) return false;
  const overlaps = p => Math.abs(p.x - f.x) < (p.w + f.w) / 2 + 0.08 && Math.abs(p.z - f.z) < (p.d + f.d) / 2 + 0.08;
  return !room.fixtures.some(overlaps) && !existing.some(overlaps);
}

function fixture(kind, x, z, id) {
  return { kind, x, z, id, ...furniture[kind] };
}

export function furnish(state, kind, x, z) {
  if (state.crewFlat?.id===state.interior) return false;
  if (typeof kind !== 'string' || !Object.hasOwn(furniture, kind) || !Number.isFinite(x) || !Number.isFinite(z) ||
      !myRoom(state)) return false;
  const room = roomFor(state);
  const current = state.furnishings[room.id] || [];
  const f = fixture(kind, Math.round(x * 4) / 4, Math.round(z * 4) / 4, 'own:' + (state.fixtureRevision + 1));
  if (current.length >= 18 || state.money < f.price || !furnishingsValid(room, current, f) ||
      boxHit(state.x, state.z, 0.55, f) || state.seat && boxHit(state.seat.x, state.seat.z, 0.5, f)) return false;
  state.money -= f.price;
  state.fixtureRevision++;
  state.furnishings[room.id] = [...current, f];
  return true;
}

export function takeBackFurniture(state, index) {
  if (!myRoom(state) || state.crewFlat?.id===state.interior) return false;
  const items = state.furnishings[state.interior];
  if (!Number.isInteger(index) || !items?.[index] || state.seat?.id === items[index].id) return false;
  const [item] = items.splice(index, 1);
  state.money += item.price;
  state.fixtureRevision++;
  return true;
}

// Respect furniture from earlier saves. Only fix the new amenities in clear
// space and keep the centre aisle, kitchen, bookcase and bed approachable.
function homeFittings(room, added) {
  const fitted=[];
  function place(kind,w,d,h,color,anchors) {
    const f={id:'flat:'+kind,kind,w,d,h,color};
    for(const [x,z] of anchors) {
      Object.assign(f,{x,z});
      if(furnishingsValid(room,added.concat(fitted),f)) {fitted.push(f);return;}
    }
  }
  if (room.id === HOME_ID) {
    place('shower',1.84,1.57,2.55,0x276974,[[2.54,5.08],[-2.53,5.08],[5.94,.77],[-5.97,.21],[2.81,-4.99]]);
    // Keep the first walk and its existing checkpoints clear of the bench.
    place('equipment',1.84,.98,.45,0x385779,[[-2.62,5.28],[2.32,2.1],[-5.98,.68],[4.21,-5.24],[-2.97,.37]]);
    place('gym-mat',1.31,1.74,.064,0x227b79,[[-5.8,1.37],[-2.65,2.68],[5.8,.84],[3.77,.51],[-2.51,.78]]);
  }
  // Scale the wardrobe positions to narrow flats as well as detached homes.
  const side = room.w / 2 - 1.16;
  const wardrobeAnchors = [.24, -.24, .59, 1, -.59, -1].flatMap(fraction =>
    [-side, side].map(x => [x, fraction * (room.d / 2 - 1.05)]));
  const before = fitted.length;
  place('wardrobe',1.48,.58,2.16,0x936848,wardrobeAnchors);
  if (fitted.length === before) {
    const cabinet = room.fixtures.find(f => f.kind === 'cabinet');
    if (cabinet) fitted.push({ ...cabinet, id: 'flat:wardrobe', kind: 'wardrobe', h: 2.16 });
  }
  return fitted;
}

const stockHomes = new WeakMap();
export function roomFor(state) {
  if (!state.interior) return null;
  const room = roomLayout(state.interior, state.unit);
  if(room?.branch)return branchVariant(room,state);
  if (!room || state.unit && state.unit !== 'suite:1:1') return room;
  const shared = state.crewFlat?.id === room.id ? state.crewFlat : null;
  const added = shared?.items ?? state.furnishings?.[state.interior] ?? [];
  const finish = shared ? shared.finish : state.finishes?.[room.id];
  const privateHome=myRoom(state);
  if (!added.length && finish === undefined) {
    if(!privateHome)return room;
    if(!stockHomes.has(room))stockHomes.set(room,{...room,version:(room.unit||'')+'/private',
      fixtures:withHomeFittings(room,[])});
    return stockHomes.get(room);
  }
  const version = (room.unit || '') + '/' + state.fixtureRevision + (shared?.revision || '');
  if (state.roomCache?.version !== version || state.roomCache?.id !== room.id) {
    state.roomCache = { ...room, version, finish, wallColor: finishes[finish]?.wall ?? room.wallColor,
      fixtures: privateHome?withHomeFittings(room,added):room.fixtures.concat(added),
      seats: room.seats.concat(added.filter(item => item.kind === 'chair')) };
  }
  return state.roomCache;
}

function withHomeFittings(room, added) {
  const fitted = homeFittings(room, added);
  const wardrobe = fitted.find(f => f.kind === 'wardrobe');
  const fixtures = room.fixtures.filter(f => f.kind !== 'cabinet' || f.x !== wardrobe?.x || f.z !== wardrobe?.z);
  return fixtures.concat(added, fitted);
}

// One day lasts 24 minutes of active play. Pausing or closing the tab cannot expire an order.
export function updateClock(state) {
  const elapsed = state.time + state.clockOffset * 60;
  const total = elapsed + 930;
  state.hour = total % 1440 / 60;
  state.day = 1 + Math.floor(total / 1440);
  state.weather = ['sun', 'cloud', 'rain', 'cloud', 'sun', 'sun', 'rain', 'sun', 'cloud'][
    Math.floor(elapsed / 210) % 9];
  state.night = state.hour >= 20 || state.hour < 6;
}

export function timeLabel(state) {
  const digits = n => String(Math.floor(n)).padStart(2, '0');
  const minute = Math.floor(state.hour * 60 + 1e-9) % 1440;
  return digits(minute / 60) + ':' + digits(minute % 60);
}

export function restAtHome(state) {
  if (!myRoom(state)) return false;
  state.clockOffset += 6;
  state.health = 100;
  if (state.life) Object.assign(state.life, {food:100,drink:100});
  state.dizzy = false;
  updateClock(state);
  return true;
}

export function loadHabitat(saved) {
  saved ??= {};
  const apartments = [HOME_ID, ...homes.slice(1).map(home => home.id)
    .filter(id => Array.isArray(saved.apartments) && saved.apartments.includes(id))];
  const furnishings = {};
  const styles = {};
  let fixtureRevision = 0;
  for (const id of apartments) {
    const finish = saved.finishes?.[id];
    if (Number.isInteger(finish) && finishes[finish]) styles[id] = finish;
    const room = interiorFor(id), list = saved.furnishings?.[id];
    if (!Array.isArray(list)) continue;
    const items = furnishings[id] = [];
    for (const f of list.slice(0, 18)) {
      if (typeof f?.kind !== 'string' || !Object.hasOwn(furniture, f.kind)) continue;
      const item = fixture(f.kind, f.x, f.z, 'own:' + (++fixtureRevision));
      if (furnishingsValid(room, items, item)) items.push(item);
    }
  }
  const changes = Object.create(null);
  for (const [id, value] of Object.entries(saved.changes || {}).slice(-160)) {
    const [kind, a, b] = id.split(':');
    const x = Number(a), z = Number(b);
    if (!['bin', 'box'].includes(kind) || !value || !insideWorld(x, z)) continue;
    const base = propsFor(Math.floor(x / BLOCK), Math.floor(z / BLOCK)).find(p => p.id === id);
    if (!base) continue;
    if (kind === 'bin' && value.tipped === true) {
      changes[id] = { tipped: true, ...(value.crushed === true ? { crushed: true } : {}) };
    }
    if (kind === 'box' && Number.isFinite(value.x) && Number.isFinite(value.z) && distance(base, value) < 6 &&
        (value.crushed === true ? isLand(value.x, value.z) : canMoveBox({ changes }, base, value.x, value.z))) {
      changes[id] = { x: value.x, z: value.z, ...(value.crushed === true ? { crushed: true } : {}) };
    }
  }
  return { ...loadOutfit(saved), apartments, finishes: styles, furnishings, fixtureRevision, changes, seat: null, climb: null, onRoof: null,
    clockOffset: Number.isFinite(saved.clockOffset) ? clamp(saved.clockOffset, 0, 1e6) : 0,
    swimming: false, doorAnimation: null };
}

export function saveHabitat(state) {
  const furnishings = {};
  for (const [id, items] of Object.entries(state.furnishings)) {
    furnishings[id] = items.map(({ kind, x, z }) => ({ kind, x, z }));
  }
  const changes = Object.fromEntries(Object.entries(state.changes).map(([id, change]) => [id, { ...change }]));
  return { apartments: [...state.apartments], finishes: { ...state.finishes }, furnishings, changes, clockOffset: state.clockOffset,
    outfit: { ...state.outfit }, clothes: Object.fromEntries(Object.entries(state.clothes).map(([k, v]) => [k, [...v]])),
    ...(state.locker?.sets.length ? { locker: { sets: [...state.locker.sets], changed: state.locker.changed } } : {}),
    onRoof: state.onRoof };
}

export function propPose(state, prop) {
  const change = state?.changes?.[prop.id];
  if (!change) return prop;
  if (change.tipped) return { ...prop, ...change, h: prop.d, d: prop.h };
  if (change.crushed) return { ...prop, ...change, h: prop.h * .23 };
  return { ...prop, ...change };
}

export function insideWorld(x, z, r = 0, marine = false) {
  return Math.max(Math.abs(x), Math.abs(z)) < (marine ? SEA_LIMIT : WORLD_LIMIT) - r;
}

import { atlasFits } from './city-atlas.mjs';
import {hut,frame as hutFrame} from './ridge-hut.mjs';
import {outerFits} from './outer-islands.mjs';

const fallenSeal={x:-702.33,z:-105.78,w:5.3,d:2.82};
// Some houses, fences and props extend beyond the tile storing their centre.
import { tableBounds } from './park-tables.mjs';

// Keep the collision query and the subsequent contact response in sync.
export function groundReach(x,z,radius) {
  return radius + (x > 475 || x < -265 || z > 475 || z < -415 ? 11 : 6);
}

export function groundFits(state, x, z, radius, clearance = 0, swim = false, ignoreId = null, walkBlocks = null) {
  if(clearance<.96&&x>252&&x<265&&z>372&&z<382&&tableBounds.some(t=>boxHit(x,z,radius,t)))return false;
  if(x>170&&x<365&&z>295&&z<420&&!clearPark(x,z,radius,clearance,boxHit,state))return false;
  if(!swim&&hitsGuardrail(x,z,radius,clearance))return false;
  if(!outerFits(state,x,z,radius,clearance))return false;
  if(x>535&&x<646&&z>285&&z<431&&!cabinFits(x,z,radius,clearance,boxHit))return false;
  if(x< -690&&state?.nordglas?.stage>=5&&clearance<5.22&&boxHit(x,z,radius,fallenSeal))return false;
  if(z>518-radius&&z<528+radius&&x>41-radius&&x<51+radius&&clearance<hut.apex+.36){
    if(clearance>1.37&&boxHit(x,z,radius,hut))return false;
    if(hutFrame.some(p=>clearance<p.h+.13&&boxHit(x,z,radius,p)))return false;
  }
  const library=state.districtLife?.project?.stage;
  if(library && clearance<(library===1 ? .46 : 2.12) && boxHit(x,z,radius,bookcase))return false;
  if(clearance<3.18&&!metroFits(x,z,radius))return false;
  if(!atlasFits(x,z,radius,clearance))return false;
  if (!insideWorld(x, z, radius, swim && clearance<.01) || !constructionFits(state,x,z,radius,clearance)) return false;
  if(clearance>2)for(const bridge of skywalks) {
    if(clearance+2.3>=bridge.bottom && clearance<=bridge.top && boxHit(x,z,radius,bridge))return false;
  }
  if (!swim && clearance < 0.01 && (!isLand(x, z) || !isLand(x - radius, z) || !isLand(x + radius, z)
      || !isLand(x, z - radius) || !isLand(x, z + radius))) return false;
  const reach = groundReach(x,z,radius);
  for (let cx = Math.floor((x - reach) / BLOCK); cx <= Math.floor((x + reach) / BLOCK); cx++) {
    for (let cz = Math.floor((z - reach) / BLOCK); cz <= Math.floor((z + reach) / BLOCK); cz++) {
      for (const b of buildingsFor(cx, cz)) {
        if(state?.siteDamage?.closed[b.id]){
          if(clearance<=5.2&&boxHit(x,z,radius,b))return false;
          continue;
        }
        if (b.h + (b.roof === 'gable' ? 2 : b.h > 7 ? 2.1 : 0.36) >= clearance && boxHit(x, z, radius, b)) return false;
        if(b.crownHeight && b.h+b.crownHeight>=clearance && boxHit(x,z,radius,
          {x:b.x+1.1,z:b.z+1.4,w:b.w*.45,d:b.d*.37}))return false;
      }
      // A walking search samples the same block thousands of times. Resolve
      // moved, felled and tipped objects once, only for this synchronous walk.
      if (walkBlocks && clearance===0 && !ignoreId) {
        const key=cx*1024+cz;
        let poses=walkBlocks.get(key);
        if (!poses) {
          poses=[];
          for (const base of propsFor(cx,cz)) {
            if (!propCondition(state,base)) continue;
            const p=propPose(state,base);
            if (!p.crushed && p.h>=-.02) poses.push(p);
          }
          walkBlocks.set(key,poses);
        }
        for (const p of poses) if (boxHit(x,z,radius,p)) return false;
        continue;
      }
      for (const base of propsFor(cx, cz)) {
        if (base.id === ignoreId || ignoreId?.has?.(base.id) || !propCondition(state,base)) continue;
        const p = propPose(state, base);
        if (!p.crushed && p.h >= clearance - 0.02 && boxHit(x, z, radius, p)) return false;
      }
    }
  }
  return true;
}

function canMoveBox(state, base, x, z) {
  const r = Math.hypot(base.w, base.d) * 0.5;
  if (!groundFits(state, x, z, r, 0, false, base.id)) return false;
  if (state.parked && distance(state.parked, { x, z }) < 3) return false;
  const cx = Math.floor(x / BLOCK), cz = Math.floor(z / BLOCK);
  for (let i = cx - 1; i <= cx + 1; i++) for (let j = cz - 1; j <= cz + 1; j++) {
    if (buildingsFor(i, j).some(b => Math.hypot(x - b.door.x, z - b.door.z) < 2.6)) return false;
  }
  return true;
}

export function nearbyProps(state, range = 2.25) {
  const objects = [];
  const reach = range + 6;
  for (let cx = Math.floor((state.x - reach) / BLOCK); cx <= Math.floor((state.x + reach) / BLOCK); cx++) {
    for (let cz = Math.floor((state.z - reach) / BLOCK); cz <= Math.floor((state.z + reach) / BLOCK); cz++) {
      for (const base of propsFor(cx, cz)) {
        const prop = propPose(state, base);
        if (distance(state, prop) <= range) objects.push(prop);
      }
    }
  }
  return objects;
}

export function rooftopFits(building, x, z, allowLift=true) {
  if (!building || building.roof === 'gable' || !Number.isFinite(x) || !Number.isFinite(z)) return false;
  // An old map or a damaged save may name a roof that has no way down.
  if (!(allowLift && roofLanding(building)) && !propsFor(Math.floor(building.x / BLOCK), Math.floor(building.z / BLOCK))
      .some(p => p.kind === 'ladder' && p.buildingId === building.id)) return false;
  const dx = x - building.x, dz = z - building.z;
  if (Math.abs(dx) >= building.w / 2 - 0.58 || Math.abs(dz) >= building.d / 2 - 0.58) return false;
  if (building.roof === 'terrace' && (dx < -building.w * 0.39 + 0.45 || dz < -building.d * 0.43 + 0.45)) return false;
  if (building.h > 7 && Math.abs(dx - 1.1) < building.w * 0.225 + 0.48 && Math.abs(dz - 1.4) < building.d * 0.185 + 0.48) return false;
  return building.h <= 8 || building.palette % 2 !== 0 || Math.hypot(dx + 3, dz + 2.5) > 0.48;
}

export function worldHeight(state) {
  if(state.plunge?.open)return state.plunge.y;
  if(state.crossing)return state.crossing.y;
  if(state.swing)return state.swing.y;
  if(state.plunge)return terrainHeight(state.x,state.z)+Math.max(0,state.plunge.height-8.15*(state.time-state.plunge.at)**2);
  if (state.railDeck) return state.railDeck.y;
  if (state.onTrain) return state.railY || 0;
  if (state.seat) return state.seat.y - 0.43;
  if(state.interior&&state.unit==='metro')return metroFloor(state.z);
  if (state.interior) return 0;
  if (state.climb) return state.climb.y;
  if (state.onRoof) return (buildingFor(state.onRoof)?.h ?? 0) + 0.28;
  if(state.ferry&&bridgeChannel(state.x,state.z))return -.9;
  if(state.inCar&&(state.rideType==='boat'||state.rideType==='jetski')){
    if(bridgeChannel(state.x,state.z))return -.9;
    const depth=canalDepth(state.x,state.z);
    if(depth||inLicht(state.x,state.z))return -.9-depth*2.6;
    if(state.seaJump)return terrainHeight(state.x,state.z)+.02+state.seaJump.y;
  }
  const y = terrainHeight(state.x, state.z);
  if(state.swimming && !state.inCar && state.dive?.bed>0){
    const swell=state.stillCuts||state.dive.depth>.85?0:surfaceSwell(state.x,state.z,state.time);
    return y+.02-state.dive.depth+swell;
  }
  if (state.inCar && state.rideType !== 'boat' && state.rideType !== 'jetski') return y + (state.altitude || 0);
  return y + (isWater(state.x, state.z) ? 0.02 : 0.13);
}

export function objectAction(state) {
  if (state.seat) return { id: 'stand', label: 'Aufstehen', detail: 'Sitzplatz' };
  if (state.inCar || state.climb || state.jumpAge) return null;
  if (state.onRoof) {
    const building = buildingFor(state.onRoof);
    const roof=roofLanding(building);
    if(roof&&distance(state,roof)<2.7)return {id:'lift',label:'Aufzug',detail:'Mit Fallschirm · Über die Kante springen',...roof};
    const point = { x: building.x, z: building.z + building.d / 2 - 1 };
    return distance(state, point) < 2.65 ? { id: 'down', label: 'Absteigen', detail: building.name, building } : null;
  }
  const room = roomFor(state);
  // Keep the inner seats within reach along the middle aisle between rows.
  const reach = room?.kind==='cinema' ? 2.58 : 2.1;
  const near = room ? room.seats.filter(s => !s.reserved&&distance(s, state) < reach) : nearbyProps(state, 2.38);
  near.sort((a, b) => distance(state, a) - distance(state, b));
  for (const p of near) {
    if (p.crushed) continue;
    const label = { bench: 'Hinsetzen', chair: 'Hinsetzen', sofa: 'Hinsetzen', ladder: 'Aufs Dach',
      bin: p.tipped ? 'Aufrichten' : 'Umkippen', box: 'Schieben' }[p.kind];
    if (!label) continue;
    const detail = { bench: 'Parkbank', chair: 'Stuhl', sofa: 'Sofa', ladder: 'Leiter',
      bin: 'Müllkübel', box: 'Karton' }[p.kind];
    return { id: 'use:' + p.id, label, detail:p.auditorium?'Kinosessel · '+p.number:detail, prop: p };
  }
  return null;
}

// The first rung is also reachable from either side of the fire escape.
// If a direct approach would cross a rail, walk around its outer corner.
function ladderApproach(s, anchor, clear) {
  const from={x:s.x,z:s.z};
  const free=(a,b)=>{
    const steps=Math.ceil(distance(a,b)/.1);
    for(let i=1;i<=steps;i++){
      if(!clear(a.x+(b.x-a.x)*i/steps,a.z+(b.z-a.z)*i/steps))return false;
    }
    return true;
  };
  let bend=anchor;
  if(!free(from,anchor)){
    bend=[{x:s.x,z:anchor.z},{x:anchor.x,z:s.z}].find(p=>free(from,p)&&free(p,anchor));
    if(!bend)return null;
  }
  const first=distance(from,bend), length=first+distance(bend,anchor);
  const yaw=s.heading, delta=Math.atan2(Math.sin(Math.PI-yaw),Math.cos(Math.PI-yaw));
  const duration=Math.max(.12,length/4.6,Math.abs(delta)/5.6);
  return {from,bend,first,length,yaw,delta,duration};
}

const smoothStep=t=>t*t*(3-2*t);
function alignLadder(s,c,elapsed) {
  const a=c.approach, t=smoothStep(clamp(elapsed/a.duration,0,1));
  const walk=t*a.length, first=walk<=a.first;
  const start=first?a.from:a.bend;
  const end=first?a.bend:c.up?c.foot:c.roof;
  const u=first?walk/(a.first||1):(walk-a.first)/(a.length-a.first);
  s.x=start.x+(end.x-start.x)*u;
  s.z=start.z+(end.z-start.z)*u;
  s.heading=a.yaw+t*a.delta;
}

export function useObject(state, action, fits) {
  const { id, prop } = action;
  if (id === 'stand') {
    state.seat = null;
    return true;
  }
  if (id === 'down' || prop?.kind === 'ladder') {
    const up = id !== 'down';
    const b = action.building || buildingFor(prop.buildingId);
    const foot = { x: b.x, z: b.z + b.d / 2 + 1.24 };
    const roof = { x: b.x, z: b.z + b.d / 2 - 1 };
    if (!fits(foot.x, foot.z) || !rooftopFits(b, roof.x, roof.z)) return false;
    const approach=ladderApproach(state,up?foot:roof,up?fits:(x,z)=>rooftopFits(b,x,z));
    if(!approach)return false;
    const height=b.h+.28, ground=terrainHeight(foot.x,foot.z)+.13;
    // Crossing the last 1.67 m of the parapet takes the same time even on a low roof.
    const rise=clamp(b.h/3.65,1,4.08), travel=rise+.42;
    // Limit the cadence on tall towers to avoid a strobe in the covered shaft.
    const steps=Math.min(Math.round((height-ground)/.43),Math.round(rise*4));
    state.climb = { up, foot, roof, fits, height, ground, building:b.id, start:state.time,
      approach, rise, travel, duration:approach.duration+travel, y:worldHeight(state),
      aligning:true, rung:-1, beat:0, grip:0, steps };
    state.speed = 0;
    return true;
  }
  if (['chair', 'sofa', 'bench'].includes(prop?.kind)) {
    // Match the seat surface and backrest in city-art. Keep the standing pose free for dismount.
    const sofa = prop.kind === 'sofa';
    const y = sofa ? prop.h * 0.88 : prop.kind === 'bench' ? 0.58 : prop.h + 0.055;
    state.seat = { id: prop.id, x: prop.x, z: sofa ? prop.z - prop.d / 2 + 0.31 : prop.z,
      y, heading: sofa ? Math.PI : prop.heading ?? 0 };
    if(prop.auditorium)state.seat.number=prop.number;
    state.speed = 0;
    if(prop.kind==='bench')cut(state,'bench',null,{heading:state.seat.heading});
    return true;
  }
  if (!prop || prop.crushed) return false;
  let value;
  if (prop.kind === 'bin') {
    value = prop.tipped ? null : { tipped: true };
    if (value && boxHit(state.x, state.z, 0.47, { ...prop, d: prop.h })) return false;
  } else if (prop.kind === 'box') {
    const [, x, z] = prop.id.split(':').map(Number);
    const length = Math.max(0.01, distance(state, prop));
    value = { x: prop.x + (prop.x - state.x) / length * 1.1, z: prop.z + (prop.z - state.z) / length * 1.1 };
    if (Math.hypot(value.x - x, value.z - z) >= 6 || !canMoveBox(state, prop, value.x, value.z) ||
        (fits && !fits(value.x, value.z))) return false;
  } else return false;
  setPropChange(state, prop, value);
  if(value&&prop.kind==='bin')cut(state,'bin',prop);
  state.disturbance = { x: prop.x, z: prop.z, at: state.time, kind: 'noise' };
  return true;
}

function setPropChange(state, prop, value) {
  const changes = state.changes ??= Object.create(null);
  if (value) changes[prop.id] = value;
  else delete changes[prop.id];
  if (Object.keys(changes).length > 160) delete changes[Object.keys(changes)[0]];
  state.propMotion = { prop, start: state.time };
}

export function crushProp(state, prop) {
  if (prop.crushed) return;
  const value = prop.kind === 'bin' ? { tipped: true, crushed: true } : { x: prop.x, z: prop.z, crushed: true };
  setPropChange(state, prop, value);
}

export function climbStep(state) {
  const c = state.climb;
  const elapsed=state.time-c.start;
  if(elapsed<c.approach.duration){
    alignLadder(state,c,elapsed);
    return;
  }
  const t=elapsed>=c.duration-1e-8 ? 1 : clamp((elapsed-c.approach.duration)/c.travel,0,1);
  const progress=(c.up?t:1-t)*c.travel;
  const lift=clamp(progress/c.rise,0,1);
  const reach=smoothStep(clamp(progress/.22,0,1));
  const over=smoothStep(clamp((progress-c.rise)/(c.travel-c.rise),0,1));
  const pace=(c.up?lift:1-lift)*c.steps;
  c.aligning=false;
  c.rung=Math.floor(pace);
  c.beat=pace*Math.PI;
  c.grip=reach*(1-over);
  state.heading=Math.PI;
  state.x=c.roof.x;
  c.y=c.ground+lift*(c.height-c.ground);
  // The last hand-over-hand step clears the parapet before stepping forward.
  state.z=c.foot.z-.57*reach-1.67*over;
  if (t < 1) return;
  // Traffic can move into the landing during the descent. Leave the ladder available for a retry.
  const roof = c.up || !c.fits(c.foot.x, c.foot.z);
  Object.assign(state, roof ? c.roof : c.foot, { onRoof: roof ? c.building : null, climb: null, speed: 0 });
  if(c.up&&roof&&c.height>7)cut(state,'rooftop',null,{heading:Math.atan2(-state.x,-state.z)});
}
