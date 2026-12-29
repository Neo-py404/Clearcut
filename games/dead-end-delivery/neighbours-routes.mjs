import { buildingDirectory, buildingFor, busStops, isRoad } from './map.mjs';
import { distance, groundFits } from './habitat.mjs';

// A minute on the city clock is one active second. A journey begins at a
// real front door. Only residents near the player need to follow its bends.
const households = [
  ['play-parent', 'play-child', 'b:3:7:1', 18.4],
  ['court-parent', 'court-child', 'b:2:7:0', 19],
  ['green-parent', 'green-child', 'b:0:-1:3', 18.1],
  ['sand-parent', 'sand-child', 'b:-3:7:1', 17.8],
  ['guest-ines', 'guest-jori', 'b:-1:1:1', 17.1],
];
const emptyStreet = { changes: {} };

function corridor(a, b, cross) {
  const n = Math.max(1, Math.ceil(distance(a, b) * 2.5));
  for (let j = 0; j <= n; j++) {
    const f = j / n;
    const x = a.x + (b.x - a.x) * f, z = a.z + (b.z - a.z) * f;
    if ((!cross && isRoad(x, z)) || !groundFits(emptyStreet, x, z, 0.39)) return false;
  }
  return true;
}

// Select an unobstructed lane along a row of entrances. Buildings in another
// street are deliberately excluded. Dynamic obstacles still use local steering.
function pavement(a, b) {
  const z = Math.min(a.z, b.z);
  for (let margin = 0.7; margin < 6; margin += 0.72) {
    const first = { x: a.x, z: z - margin }, second = { x: b.x, z: z - margin };
    if (corridor(a, first) && corridor(first, second) && corridor(second, b)) return [a, first, second, b];
  }
  return corridor(a, b) ? [a, b] : null;
}

const occupations = { pizzeria: 'Pizzabäckerin', office: 'Büro', restaurant: 'Koch', shop: 'Verkauf', shopping: 'Verkauf',
  warehouse: 'Lagerlogistik', arcade: 'Automatentechnik', garage: 'Mechanikerin', cafe: 'Barista',
  gym: 'Sportcoach', cinema: 'Filmvorführerin', station: 'Zugbegleiter' };

let links;
export function commutes() {
  if (links) return links;
  links = [];
  const rows = new Map();
  for (const entry of buildingDirectory()) {
    const key = entry.id.slice(0, entry.id.lastIndexOf(':'));
    if (!rows.has(key)) rows.set(key, []);
    rows.get(key).push(entry);
  }
  for (const row of rows.values()) {
    const homes = row.filter(p => p.kind === 'house' || p.kind === 'apartments');
    const work = row.filter(p => Object.hasOwn(occupations, p.kind));
    for (const home of homes) {
      const shop = work.find(p => Math.abs(home.z - p.z) < 3.8 && Math.abs(home.x - p.x) < 35);
      if (!shop) continue;
      const route = pavement(home, shop);
      if (!route) continue;
      const offset = (links.length * 17 % 38) / 60;
      const starts = shop.kind === 'pizzeria' ? [6.3, 10.8, 15.45, 21.2] :
        shop.kind === 'warehouse' ? [6.4, 10.7, 12.2, 17.2] : [7.2, 11.6, 13, 17.7];
      links.push({ id: 'day-' + home.id, home, shop, role: occupations[shop.kind], route, hours: starts.map(n => n + offset) });
      break;
    }
  }
  return links;
}

export function householdFor(id) {
  return households.find(([parent, child]) => parent === id || child === id);
}

export function familyDeadline(resident) {
  return resident.household?.[3] ?? 19;
}

// The beach family goes home by bus. The school pair stays together along
// the pavement at the end of the day. Time jumps rebuild the same phase.
export function journeyHome(a, hour) {
  if (!a.household || a.parent || hour < familyDeadline(a)) return null;
  const end = a.id === 'sand-parent' ? busStops.find(s => s.id === 'bus-strand') :
    buildingFor(a.household[2])?.door;
  if (!end) return null;
  if (corridor(a, end, true)) return [end];
  const dx = end.x - a.x, dz = end.z - a.z;
  const mix = Math.hypot(dx, dz) || 1;
  for (const fraction of [0.8, 0.45, 0.2]) {
    for (const side of [2, -2, 4, -4, 6, -6, 8, -8]) {
      const middle = { x: a.x + dx * fraction - side * dz / mix, z: a.z + dz * fraction + side * dx / mix };
      if (corridor(a, middle, true) && corridor(middle, end, true)) return [middle, end];
    }
  }
  return [end];
}

// When the player followed a person all the way to the door, they arrive
// immediately. Unobserved trips finish on the timetable, even across saves.
export function visitsRoom(a, room, state) {
  if (room.unit && room.unit !== 'suite:1:1') return false;
  const hour = state.hour ?? 12, day = state.day || 1;
  if (a.household) return a.household[2] === room.id && (hour < 7 || hour >= familyDeadline(a) + 0.9 ||
    hour >= familyDeadline(a) && a.homeDay === day && a.enteredHome);
  const trip = a.commute;
  if (!trip || trip.home.id !== room.id && trip.shop.id !== room.id) return false;
  const [early, noon, late, night] = trip.hours;
  const arrived = i => hour >= trip.hours[i] + 0.8 || (hour >= trip.hours[i] && a.slot === day + '/' + i && a.enteredHome);
  return trip.home.id === room.id ? hour < early || arrived(3) || arrived(1) && hour < late :
    arrived(0) && hour < noon || arrived(2) && hour < night;
}

export function commuteActive(a, state) {
  const { commute } = a;
  const hour = state.hour ?? 12;
  const index = commute.hours.findIndex(start => hour >= start && hour < start + 0.8);
  const slot = (state.day || 1) + '/' + index;
  if (a.slot === slot) return index >= 0 && !a.enteredHome;
  a.slot = slot;
  a.enteredHome = false;
  if (index < 0) return false;
  a.route = index % 2 ? [...commute.route].reverse() : commute.route;
  const start = a.route[0];
  a.homeX = a.x = start.x;
  a.homeZ = a.z = start.z;
  a.task = ['Ich gehe zur Arbeit', 'Ich hole zu Hause mein Mittagessen', 'Ich bin auf dem Rückweg zur Arbeit',
    'Ich habe Feierabend und gehe nach Hause'][index];
  a.nextStop = 1;
  a.outAt = state.time + 0.4;
  a.goal = a.detour = null;
  a.retryAt = 0;
  a.doorId = a.route.at(-1).id;
  openDoor(state, start.id, a);
  return true;
}

export function openDoor(state, id, person) {
  if (!id || distance(person, state) > 32 || state.doorAnimation?.at + 0.96 > state.time) return;
  state.doorAnimation = { id, at: state.time, entering: false, npc: true };
}
