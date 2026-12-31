import { BLOCK, TILE, HOME_ID, buildingFor, places, propsFor, isWater, isLand, isRoad, isMilitary, isRunway } from './map.mjs';
import { towerFloors } from './premises.mjs';
import { districtHome, gathering, homeVisitor, invited, strays, welcomes } from './district-life.mjs';
import { groundFits, boxHit, roomFor, distance, passingDistance } from './habitat.mjs';
import { behind } from './pursuit.mjs';
import { nearbyPerson, walkerNames, streetGames } from './street.mjs';
import { technician } from './voice-cast.mjs';
import { bodyDistance, isAir, isCanalBoat, isVessel, types } from './fleet.mjs';
import { reportIncident } from './living.mjs';
import { surfaceHeight, islandPortals, trainStops } from './island.mjs';
import { countryHomes } from './outskirts.mjs';
import { canalCrew, crewWary, hasMet, keepsDistance, officer, personalityOf } from './neighbours.mjs';
import { leaveCircle, poseInCircle, stepStreetChat } from './street-circle.mjs';
import { stationStories, stationWalks } from './street-topics.mjs';
import { commutes, commuteActive, householdFor, familyDeadline, visitsRoom, journeyHome, openDoor } from './neighbours-routes.mjs';
import { createStreetShifts, localHost, regionalClear, workShift } from './licht-people.mjs';
import { disputeResidents, disputePose } from './street-peace.mjs';

const landmarks = new Map(places.map(p => [p.id, p]));
const locals = [
  ['pizzeria', 'Sofia', 'Pizzabäckerin'], ['delivery', 'Elif', 'Nachbarin'], ['gym', 'Jo', 'Trainer'],
  ['courier', 'Nico', 'Kurier'], ['quay-office', 'Mara', 'Hafenmeisterin'], ['lookout', 'Lu', 'Köchin'],
  ['time-trial', 'Remy', 'Rennfahrer'], ['tea-kiosk', 'Imani', 'Teeverkäuferin'], ['photo-board', 'Esra', 'Fotografin'],
  ['cinema', 'Mina', 'Filmvorführerin'], ['flea-market', 'Taro', 'Trödler'], ['park', 'Eda', 'Gärtnerin'],
  ['station', 'Rita', 'Pendlerin'], ['construction', 'Sandro', 'Bauleiter'], ['garage', 'Vera', 'Mechanikerin'],
  ['market', 'Ari', 'Gemüsehändler'], ['beach', 'Robin', 'Rettungsschwimmer'], ['airport', 'Mika', 'Flugbegleiter'],
];
const roles = ['Buchbinder', 'Buchhändlerin', 'Gleisarbeiter', 'Musikerin', 'Stadtführer', 'Bäckerin', 'Gärtner', 'Läuferin'];
const occupations = {
  pizzeria: 'Pizzabäckerin', cafe: 'Barista', restaurant: 'Koch', gym: 'Sportcoach', shopping: 'Verkauf',
  house: 'Hausbewohner', apartments: 'Nachbar', cinema: 'Filmvorführung', office: 'Büro', shop: 'Verkauf',
  warehouse: 'Lagerlogistik', garage: 'Werkstatt', police: 'Polizist', terminal: 'Bodencrew',
  station: 'Reiseauskunft', arcade: 'Automatentechnik', hangar: 'Flugtechnik', tower: 'Flugleitung', barracks: 'Materialdienst',
};
const pets = new Set(['dog', 'cat', 'gull', 'bird', 'duck', 'fish']);
// Stairs are circulation space. These other units have their own cast or
// deliberately remain empty, even during the tick before a scene refresh.
const dedicatedUnits = new Set(['clinic', 'bank', 'night', 'museum', 'jail', 'cell', 'cave', 'mine', 'sewer', 'outfall']);
const water = a => a.kind === 'fish' || a.kind === 'duck';
const winged = a => a.kind === 'bird' || a.kind === 'gull';
const face = (a, p) => Math.atan2(p.x - a.x, p.z - a.z);
// Keep the knees over the cushion. Only the head and shoulders follow a
// visitor behind a fixed seat, with a stable side directly behind the row.
function cinemaTurn(a,surface,dt,visitor){
  const target=visitor?face(a,visitor):a.screenBearing;
  const yaw=Math.abs(target)>3.04?(a.seatTurn<0?-1.86:1.86):Math.max(-1.86,Math.min(1.86,target));
  a.seatTurn=yaw+((a.seatTurn??a.screenBearing)-yaw)*Math.exp(-15*dt);
  a.heading=0;
  a.y=surface+.105;
  a.pose='sit';
}
const variantOf = id => {
  let seed = 11;
  for (const ch of id) seed = (Math.imul(seed, 31) + ch.charCodeAt(0)) >>> 0;
  return seed % 997;
};

function resident(id, name, kind, x, z, options) {
  const animal = pets.has(kind);
  return {
    id, name, kind, x, z, y: 0.05, homeX: x, homeZ: z, heading: 0, variant: variantOf(id), personality: personalityOf({ id }),
    visible: true, adult: !animal && kind !== 'child', animal, interior: null,
    pose: 'idle', emotion: 'neutral', emotionAge: 0, reactionUntil: 0, fleeUntil: 0, nextGoal: 0,
    ...options,
  };
}

// Each errand runs between actual destinations on one continuous pavement.
// Partners have separate lanes and pause facing one another at their stops.
function neighbourhoodGuests(list) {
  function trip(id, name, role, from, to, open, close, pose, partner) {
    list.push(resident('guest-' + id, name, 'person', ...from, {
      role, trip: { x: to[0], z: to[1] }, open, close, stopPose: pose, partner: partner && 'guest-' + partner,
    }));
  }
  trip('ada', 'Ada', 'Floristin', [9.5, 12], [9.5, 29], 8, 19, 'talk', 'lev');
  trip('lev', 'Lev', 'Gehilfe', [7.7, 14.25], [7.7, 29.5], 8, 19, 'talk', 'ada');
  trip('nela', 'Nela', 'Mittagsgast', [13, 9.3], [24, 9.3], 11, 17, 'shop');
  trip('dario', 'Dario', 'Velokurier', [49, 8.6], [31, 8.6], 10, 22, 'shop');
  trip('malu', 'Malu', 'Buchbinder', [27, 7.7], [43.5, 8.7], 8, 18, 'read');
  trip('elna', 'Elna', 'Zeichnerin', [50, 9.6], [33, 9.6], 11, 20, 'shop');
  trip('rio', 'Rio', 'Musikerin', [71, 8], [82, 8], 9, 21, 'shop');
  trip('paco', 'Paco', 'Stadtführer', [92, 8.3], [79, 8.3], 9, 19, 'wave');
  trip('tessa', 'Tessa', 'Druckerin', [-165, 89], [-152, 89], 7, 19, 'work');
  trip('levin', 'Levin', 'Gleisarbeiter', [-132, 69], [-146, 69], 5, 17, 'phone');
  trip('jule', 'Jule', 'Konditorin', [-9.7, 14], [-9.7, 33], 6, 18, 'shop');
  trip('sinan', 'Sinan', 'Tontechniker', [-8, 46], [-8, 25], 14, 23, 'idle');
  trip('luzia', 'Luzia', 'Kaffeerösterin', [110, 9.6], [91, 9.6], 7, 18, 'shop');
  trip('nell', 'Nell', 'Illustratorin', [112, 39], [112, 15], 9, 20, 'shop');
  trip('sven', 'Sven', 'Plattensammler', [132, 11.5], [153, 11.5], 9, 20, 'talk', 'pia');
  trip('pia', 'Pia', 'DJ', [133, 13], [154, 13], 9, 20, 'talk', 'sven');
  trip('avani', 'Avani', 'Uhrmacherin', [170, 10.5], [156, 10.5], 9, 20, 'shop');
  trip('bo', 'Bo', 'Kinogast', [12, 373], [32, 373], 11, 23, 'talk', 'ida');
  trip('ida', 'Ida', 'Kinogast', [12, 374.5], [32, 374.5], 11, 23, 'talk', 'bo');
  trip('till', 'Till', 'Koch', [46, 370], [46, 392], 6, 17, 'work');
  trip('yuki', 'Yuki', 'Reisende', [72, 373], [90, 373], 5, 22, 'idle');
  trip('carl', 'Carl', 'Zugbegleiter', [110, 375], [94, 375], 5, 23, 'work');
  trip('dina', 'Dina', 'Pendlerin', [70, 405], [70, 370], 6, 10, 'idle');
  trip('maxim', 'Maxim', 'Nachtportier', [110, 370], [87, 370], 17, 24, 'wave');
  trip('kira', 'Kira', 'Botanikerin', [257, 384], [283, 384], 7, 19, 'shop');
  trip('oli', 'Oli', 'Läufer', [248, 373], [248, 410], 6, 20, 'idle');
  trip('lale', 'Lale', 'Zeichnerin', [18, 71], [42, 71], 9, 19, 'idle');
  trip('finn', 'Finn', 'Schachspieler', [39, 90], [16, 90], 10, 18, 'idle');
  for(const [site,subject,open,close,x,z,dx,dz,ox,oz,name,role,other,work] of stationWalks) {
    const id='station-'+site;
    trip(id+'-a',name,role,[x,z],[x+dx,z+dz],open,close,'talk',id+'-b');
    Object.assign(list.at(-1),{subject,errandLines:stationStories[site].slice(0,2)});
    trip(id+'-b',other,work,[x+ox,z+oz],[x+dx+ox,z+dz+oz],open,close,'talk',id+'-a');
    Object.assign(list.at(-1),{subject,errandLines:stationStories[site].slice(2)});
  }
  trip('ines', 'Ines', 'Grossmutter', [-35, 78], [-26, 82], 7, 18, 'talk');
  const carer = list.at(-1);
  Object.assign(carer, { family: true, relative: 'Jori', schoolRun: true });
  list.push(resident('guest-jori', 'Jori', 'child', -34, 77,
    { parent: carer.id, family: true, relative: carer.name, role: 'Schulkind', schoolRun: true }));
}

export function districtCast() {
  const list = [];
  for (const [id, name, role] of locals) {
    const p = landmarks.get(id);
    list.push(resident(id, name, ['delivery', 'lookout', 'station', 'time-trial'].includes(id) ? 'person' : 'worker',
      p.x + 1.15 * Math.sign(p.x % BLOCK || 1), p.z + 0.85, { role, local: true }));
  }
  list.push(
    resident(technician.id,'K-7','person',technician.x,technician.z,{role:'Servicetechniker',local:true,
      protected:true,storyActor:true,personality:'herzlich',heading:Math.PI,variant:28}),
    resident('licht-noa','Noa','person',-510,30,{role:'Rettungspilotin',local:true,protected:true,
      storyActor:true,personality:'mutig',heading:Math.PI,variant:47}),
    resident('luna-corn','Sila','worker',250,331.5,{local:true,heading:Math.PI,role:'Popcornverkäuferin',stall:'Popcorn'}),
    resident('luna-juice','Nuri','worker',271,334.5,{local:true,heading:Math.PI,role:'Saftmixer',stall:'Apfelsaft'}),
    ...canalCrew.map(([id, name, role, x, z, personality]) =>
      resident(id, name, 'person', x, z, { local: true, crew: true, personality, role: 'Kanalfüchse · ' + role })),
    resident('dil', 'Dil', 'person', -161, 69, { local: true, role: 'Musikerin' }),
    resident('baker', 'Mabel', 'worker', -18, 8.5, { local: true, role: 'Bäckerin' }),
    ...disputeResidents(resident),
    ...strays.map(a => resident(a.id, a.name, a.kind, a.x, a.z, { stray: true, role: 'Sucht ein Zuhause' })),
    ...streetGames.map(g => resident(g.id, g.name, 'person', g.x, g.z,
      { local: true, unhoused: !g.reward, seat: !!g.reward || g.id === 'rosa', role: g.id === 'rosa' ? 'Schneiderin' : 'Schachspieler' })),
    resident('reading', 'Miro', 'person', 22, -49, { seat: true, role: 'Leser' }),
    resident('coach', 'Lea', 'person', 150, 406, { seat: true, role: 'Trainerin' }),
    resident('dog-owner', 'Noa', 'person', 27, -44, { role: 'Hundebesitzer' }),
    resident('dog-fips', 'Fips', 'dog', 26, -43, { parent: 'dog-owner' }),
    resident('dog-miso', 'Miso', 'dog', 268, 370, { parent: 'park' }),
    resident('cat-pippa', 'Pippa', 'cat', 266, 386),
    resident('cat-nova', 'Nova', 'cat', -40, 9),
    resident('cat-uma', 'Uma', 'cat', 8, 24),
    resident('bird-mika', 'Spatz', 'bird', 9, 23),
    resident('bird-stubbs', 'Spatz', 'bird', -39, 10),
    resident('bird-pip', 'Spatz', 'bird', 265, 384),
    resident('dog-kalle', 'Kalle', 'dog', -172, -370, { guard: true }),
    resident('dog-blitz', 'Blitz', 'dog', 392, 369, { guard: true }),
  );
  for (const [id, x, z, adult, child] of [
    ['play', 220, 385, 'Nora', 'Lina'], ['court', 138, 394, 'Ben', 'Eli'],
    ['green', 31, -40, 'Ayla', 'Luz'], ['sand', -245, 446, 'Sami', 'Timo'],
  ]) {
    list.push(resident(id + '-parent', adult, 'person', x, z, { family: true, relative: child, role: 'Elternteil' }),
      resident(id + '-child', child, 'child', x + 1.25, z, { family: true, relative: adult, parent: id + '-parent', role: 'Kind' }));
  }
  for (const [kind, x, z, n] of [
    ['gull', -251, 437, 4], ['gull', -201, -59, 3], ['bird', 24, -39, 3], ['bird', 154, 12, 3],
    ['duck', 270, 395, 3], ['fish', 271, 399, 4], ['fish', -234, 400, 3], ['fish', -275, 439, 3],
  ]) {
    for (let j = 0; j < n; j++) {
      const name = { gull: 'Möwe', bird: 'Spatz', fish: 'Fisch', duck: 'Ente' }[kind];
      list.push(resident(kind + '-' + x + '-' + j, name, kind, x + (j - 1) * 2, z + j % 2));
    }
  }
  neighbourhoodGuests(list);
  // A short morning delivery and an afternoon walk per settlement. End
  // before the road verge and let the normal walker AI handle obstructions.
  for(const b of countryHomes) {
    if(b.number>2) continue;
    const [,a,c]=b.lane, morning=b.number===2;
    const along=t=>({x:a.x+(c.x-a.x)*t,z:a.z+(c.z-a.z)*t});
    const start=along(.12);
    list.push(resident('lane-'+b.district+b.number,walkerNames[b.seed%walkerNames.length],
      'person',start.x,start.z,{trip:along(.6),open:morning?6:12,close:morning?13:20,
        role:morning?'Landpost':'Wanderin',stopPose:morning?'work':'phone'}));
    if(morning) list.push(resident('cat-'+b.district,'Minka','cat',a.x+2.2,a.z));
  }
  for (const a of list) if (a.family) a.household = householdFor(a.id);
  for (const [i, commute] of commutes().entries()) {
    const { home } = commute;
    list.push(resident(commute.id, walkerNames[(i * 13 + 4) % walkerNames.length], 'person', home.x, home.z,
      { commute, role: commute.role }));
  }
  for (const portal of islandPortals) {
    const mine = portal.id === 'mine';
    list.push(resident('guide-' + portal.id, mine ? 'Bela' : 'Pia', 'worker', portal.x + 2.7, portal.z + 1,
      { role: mine ? 'Bergmann' : 'Höhlenführerin', local: true }));
    list.push(resident('bird-' + portal.id, 'Spatz', 'bird', portal.x - 4.2, portal.z + 2));
  }
  for (const [i, stop] of trainStops.entries()) {
    list.push(resident('platform-' + stop.id, ['Nino', 'Rima', 'Lola', 'Finn', 'Ada', 'Ruth'][i % 6], 'person',
      stop.x + 2.8, stop.z + 1.6, { role: i % 2 ? 'Reisende' : 'Zugbegleiter', platform: true }));
  }
  // Two pavement routes per block. Only nearby walkers are simulated.
  for (let i = -5; i <= TILE; i++) for (let j = -TILE; j <= TILE; j++) {
    for (let axis = 0; axis < 2; axis++) {
      const index = ((i + 5) * 15 + j + TILE) * 2 + axis;
      const offset = 17 + (index * 17 % 26);
      const x = i * BLOCK + (axis ? offset : (index % 3 ? 8.2 : 51.8));
      const z = j * BLOCK + (axis ? (index % 3 ? 51.8 : 8.2) : offset);
      if (!isLand(x, z) || isMilitary(x, z) || isRunway(x, z)) continue;
      const nameIndex = (i + 5) * 8 + (j + TILE) * 2 + axis;
      list.push(resident('walker-' + index, walkerNames[nameIndex % walkerNames.length], 'person', x, z,
        { axis, role: roles[(nameIndex + i + 5) % roles.length] }));
    }
  }
  for (const a of list) a.address = districtHome(a);
  return list;
}

function vehicleBlocks(v, x, z, r) {
  if (!v || Math.abs(v.x - x) > 6 || Math.abs(v.z - z) > 6 || isCanalBoat(v)) return false;
  const body = Number.isFinite(v.heading) ? v : { ...v, heading: 0 };
  return bodyDistance(x, z, body) < r + (types[v.rideType] ?? types.car).radius;
}

function clear(state, room, a, x, z) {
  if (room) return Math.abs(x) < room.w / 2 - 0.5 && Math.abs(z) < room.d / 2 - 0.5 &&
    !room.fixtures.some(b => boxHit(x, z, 0.39, b));
  if (!regionalClear(a,x,z)) return false;
  if (water(a)) return isWater(x, z);
  if (a.family || a.commute || a.trip || a.duty || a.axis != null || a.kind === 'dog' || a.kind === 'cat') {
    if (isRoad(x, z)) {
      // A leashed dog may cross to the owner's block but must not use the
      // traffic lane as a bypass when both are still on the same sidewalk.
      if (!a.crossing && (!a.follow || (!isRoad(state.x, state.z) && !isRoad(a.x, a.z) &&
        Math.floor(state.x / BLOCK) === Math.floor(a.x / BLOCK) &&
        Math.floor(state.z / BLOCK) === Math.floor(a.z / BLOCK)))) return false;
    }
  }
  const r = a.animal ? 0.25 : 0.36;
  if (!groundFits(state, x, z, r)) return false;
  if (!state.inCar && vehicleBlocks(state.parked, x, z, r)) return false;
  if (state.inCar && !(state.altitude > 2) && vehicleBlocks(state, x, z, r)) return false;
  if (state.fleet) for (const v of state.fleet) if (vehicleBlocks(v, x, z, r)) return false;
  return true;
}

function tooClose(state, a, x, z) {
  return !state.onRoof && !state.inCar && a.pose !== 'fly' && !water(a) &&
    (state.x - x) ** 2 + (state.z - z) ** 2 < passingDistance(a) ** 2;
}

function locate(state, room, a, x, z, radius = 4, occupied) {
  for (let i = 0; i <= radius * 8; i++) {
    const d = Math.ceil(i / 8) * 0.85;
    const px = x + d * Math.cos(i * Math.PI / 4), pz = z + d * Math.sin(i * Math.PI / 4);
    if (!tooClose(state, a, px, pz) && clear(state, room, a, px, pz) &&
        !occupied?.some(b => (b.x - px) ** 2 + (b.z - pz) ** 2 < 0.88 ** 2)) {
      a.x = px;
      a.z = pz;
      return true;
    }
  }
  return false;
}

const chores = {
  charts:['read','Ich gehe die Belegung der Zimmer durch','desk','shelf'],
  round:['handover','Ich bringe der nächsten Station frische Verbände','bed','desk'],
  fitness:['stretch','Ich zeige die nächste Übung','gym-mat','equipment'],
  bind: ['read', 'Ich prüfe die Bindung der neuen Bücher', 'shelf', 'counter'],
  display: ['work', 'Ich lege die neuen Jacken nach Grössen aus', 'counter', 'shelf'],
  orderBooks: ['work', 'Ich packe die bestellten Krimis ein', 'counter'],
  tailor: ['repair', 'Ich nähe einen losen Knopf am Mantel fest', 'counter'],
  breakfast: ['cook', 'Ich mache Frühstück', 'kitchen', 'table'],
  cook: ['cook', 'Ich rühre die Sauce für heute Abend', 'kitchen', 'oven', 'table'],
  pour: ['cook', 'Ich schäume Milch für den nächsten Kaffee auf', 'counter'],
  read: ['read', 'Ich lese das letzte Kapitel', 'shelf', 'sofa', 'table'],
  night: ['read', 'Ich konnte nicht schlafen und lese noch ein paar Seiten', 'bed'],
  dust: ['sweep', 'Ich fege gerade den Boden', 'cabinet', 'table'],
  call: ['phone', 'Ich telefoniere mit meiner Schwester', 'sofa', 'desk'],
  order: ['work', 'Ich sortiere die neuen Bestellungen', 'counter', 'desk'],
  records: ['read', 'Ich gleiche die Buchungen mit der Liste ab', 'desk', 'counter'],
  clean: ['sweep', 'Ich mache den Laden für morgen sauber', 'counter'],
  repair: ['repair', 'Ich ziehe die letzten Schrauben nach', 'lift', 'tools', 'arcade', 'equipment'],
  garden: ['kneel', 'Ich giesse die Pflanzen', 'planter'],
  register: ['shop', 'Ich sortiere die Münzen für die Kasse', 'counter'],
  stock: ['kneel', 'Ich kontrolliere die unterste Reihe', 'shelf', 'crate', 'locker'],
  queue: ['phone', 'Ich warte auf einen Rückruf', 'ticket', 'counter'],
  hinge: ['repair', 'Ich ziehe ein loses Scharnier am Schrank nach', 'cabinet', 'shelf'],
  puzzle: ['kneel', 'Ich suche das letzte Puzzleteil unter dem Sofa', 'sofa'],
  letters: ['read', 'Ich lese die alten Briefe meiner Grosseltern', 'shelf', 'table'],
  accounts: ['work', 'Ich rechne aus, wohin mein ganzer Lohn verschwunden ist', 'table', 'desk'],
  music: ['phone', 'Ich stelle eine Playlist für die nächste Hausparty zusammen', 'sofa', 'table'],
};
const afternoon = ['hinge', 'read', 'letters', 'puzzle', 'call', 'dust', 'accounts', 'music'];

function assignChore(a, room, hour, day = 1) {
  const home = room.kind === 'house' || room.kind === 'apartments';
  const period = hour < 6 || hour >= 22 ? 0 : hour < 10 ? 1 : hour < 14 ? 2 : hour < 18 ? 3 : 4;
  const turn = Math.floor(hour * 2);
  a.choreTurn = turn;
  a.choreDay = day;
  if (a.reception) {
    const index = (turn + a.variant) % 3;
    a.chore = ['read', 'phone', 'work'][index];
    a.task = ['Ich prüfe die Liste der Lieferungen', 'Ich melde einen Besuch an', 'Ich sortiere die Schlüssel'][index];
    return;
  }
  let name;
  if (a.kind === 'child') name = 'read';
  else if (a.role === 'Besuch') name = ['queue', 'read', 'call'][turn % 3];
  else if (a.lichtHost?.service==='clinic') name=turn%2?'charts':'round';
  else if (a.lichtHost?.service==='coach') name=turn%2?'fitness':'repair';
  else if (a.housemate) name = a.family && period === 4 ? 'garden' : ['night', 'breakfast', 'cook', 'read', 'dust'][period];
  else if (a.shift) name = ['pizzeria', 'restaurant', 'cafe'].includes(room.kind) ? 'order' :
    ['warehouse', 'shop', 'shopping'].includes(room.kind) ? 'dust' : turn % 2 ? 'call' : 'records';
  else if (home) name = ['night', 'breakfast', 'dust', afternoon[(turn + a.variant + day) % afternoon.length], 'cook'][period];
  else if (period === 0) name = 'clean';
  else if (a.role === 'Buchhändlerin') name = turn % 2 ? 'bind' : 'orderBooks';
  else if (a.role === 'Modedesignerin') name = turn % 2 ? 'display' : 'tailor';
  else if (['garage', 'hangar', 'arcade', 'gym'].includes(room.kind)) name = 'repair';
  else if (['pizzeria', 'restaurant'].includes(room.kind)) name = 'cook';
  else if (room.kind === 'cafe') name = 'pour';
  else if (['shop', 'shopping'].includes(room.kind)) name = turn % 2 ? 'register' : 'stock';
  else if (['warehouse', 'barracks'].includes(room.kind)) name = 'stock';
  else name = turn % 2 ? 'records' : 'order';
  const [pose, task, ...targets] = chores[name];
  a.choreName = name;
  a.chore = pose;
  a.task = task;
  a.station = null;
  for (const kind of targets) {
    const f = room.fixtures.find(item => item.kind === kind);
    if (!f) continue;
    const side = Math.sign(f.x) || 1;
    for (const [x, z] of [[f.x, f.z - Math.sign(f.z || 1) * (f.d * 0.5 + 0.65)], [f.x - side * (f.w * 0.5 + 0.65), f.z]]) {
      if (clear(null, room, a, x, z) && distance({ x, z }, room.spawn) > 1.2 && distance({ x, z }, room.exit) > 1.35) {
        a.station = { x, z, target: f };
        return;
      }
    }
  }
}

function performChore(state, room, a, dt, people) {
  const hour = state.hour ?? 12;
  if (a.choreTurn !== Math.floor(hour * 2) || a.choreDay !== (state.day ?? 1)) assignChore(a, room, hour, state.day);
  const target = a.station;
  if (a.intruder && !a.noticeAt) {
    a.pose = 'phone';
    a.task = 'Ich rufe meine Nachbarn an';
    a.heading = face(a, state);
    return;
  }
  if (target && !a.noticeAt && distance(a, target) > 0.36 &&
      walk(state, room, a, target, dt * 1.1, people, 0.3)) {
    a.pose = 'walk';
    return;
  }
  if (target) a.heading = face(a, target.target);
  a.pose = a.chore;
}

function reception(state, room) {
  const desk = room.fixtures.find(f => f.tag === 'reception');
  if (!desk) return [];
  const b = buildingFor(room.id), id = 'reception-' + room.id;
  const lichtHost=localHost(room.id);
  const name = lichtHost?.name ?? walkerNames[variantOf(id) % walkerNames.length];
  const x = desk.x, z = desk.z + desk.d / 2 + 0.68;
  const a = resident(id, name, 'worker', x, z, { role:room.branch?'Bankschalter':'Rezeption', heading: Math.PI, interior: room.id, unit: room.unit,
    venue: room.name, roomKind: room.kind, reception: desk.id, station: { x, z, target: desk }, office: b.kind === 'office',
    floors: towerFloors(b), welcomes: true, intruder: false,lichtHost });
  if (!locate(state, room, a, x, z, 3)) return [];
  assignChore(a, room, state.hour ?? 12, state.day);
  return [a];
}

const shopOwners = {
  'b:0:0:store': ['Fina', 'Buchhändlerin', 'books'],
  'b:1:0:store': ['Kim', 'Modedesignerin', 'wardrobe'],
};
const ruralRoles = { villa: 'Villenbesitzerin', lodge: 'Bergführer', cottage: 'Imkerin', terrace: 'Druckerin' };
export function guests(state, room) {
  if (room.kind === 'lobby') return reception(state, room);
  if(room.kind==='cinema'){
    const venue={interior:room.id,unit:room.unit,venue:room.name,roomKind:room.kind,welcomes:true};
    const lichtHost=localHost(room.id);
    const usher=resident('guest-'+room.id+'-0',lichtHost?.name??'Nuri','worker',-4.49,-1.13,{
      ...venue,lichtHost,role:lichtHost?'Theaterleiter':'Platzanweiser',
      task:lichtHost?'Ich bereite die nächste Vorstellung vor':'Ich prüfe die Kinokarten',usher:true
    });
    const crowd=room.seats.filter(seat=>seat.reserved).map((seat,i)=>{
      const name=walkerNames[(variantOf(room.id)+i*5+5)%walkerNames.length];
      return resident('guest-'+room.id+'-'+(i+1),name,'person',seat.x,seat.z,{
        ...venue,role:'Kinogast',seat:true,seatId:seat.id,screenBearing:seat.heading,
        task:'Ich schaue mir den Film an',heading:seat.heading,pose:'sit'
      });
    });
    return [usher,...crowd];
  }
  const owned = (room.id===HOME_ID && room.unit==='suite:1:1') || state.apartments?.includes(room.id) && (!room.unit || room.unit === 'suite:1:1');
  if (owned) return []; // Invited guests and adopted pets arrive through their own routines.
  const residential = room.kind === 'house' || room.kind === 'apartments';
  const unitId = room.id + (room.unit && room.unit !== 'suite:1:1' ? '/' + room.unit : '');
  const occupants = [], seed = variantOf(unitId);
  const style = residential && room.id.startsWith('b:land:') ? buildingFor(room.id)?.style : null;
  for (let i = 0; i < (room.w >= 13 && room.d >= 11 ? 2 : 1); i++) {
    const owner = !i && room.kind === 'shop' ? shopOwners[room.id] : null;
    const lichtHost=!i && !room.unit?localHost(room.id):null;
    const name = !i && room.id === 'b:land:grat:1' ? 'Alva' :
      lichtHost?.name ?? owner?.[0] ?? walkerNames[(seed + i * 5) % walkerNames.length];
    const job = lichtHost?.service==='clinic'?'Ärztin':lichtHost?.service==='desk'?'Polizistin':
      owner?.[1] ?? ruralRoles[style] ?? occupations[room.kind] ?? 'Empfang';
    const worker = !i && !residential;
    const a = resident('guest-' + unitId + '-' + i, name, worker ? 'worker' : 'person', 0, 0,
      { role: i ? 'Besuch' : job, interior: room.id, unit: room.unit, venue: room.name, roomKind: room.kind,
        retail: owner?.[2], rural: !i && style,lichtHost });
    if (!locate(state, room, a, (i ? -1 : 1) * room.w * 0.19, room.d * 0.12, 12, occupants)) continue;
    a.homeX = a.x;
    a.homeZ = a.z;
    a.heading = Math.PI;
    a.welcomes = !residential || !!owned || (invited(state, room) || welcomes(state, a, hasMet(state, a))) && !keepsDistance(state, a);
    a.intruder = !a.welcomes;
    assignChore(a, room, state.hour ?? 12, state.day);
    if (residential && a.station && !tooClose(state, a, a.station.x, a.station.z) &&
        !occupants.some(other => distance(other, a.station) < 0.88)) {
      a.x = a.homeX = a.station.x;
      a.z = a.homeZ = a.station.z;
    }
    if (a.intruder) {
      // Let the visitor see what the occupant was doing before they react.
      a.noticeAt = state.time + 0.52 + i * 0.22;
      a.speaksFirst = !i;
    }
    occupants.push(a);
  }
  return occupants;
}

function updateShifts(state, room, neighbours, occupants, cast, entered) {
  if ((room.id===HOME_ID && room.unit==='suite:1:1') || state.apartments?.includes(room.id) || room.kind === 'lobby') return;
  for (const outside of neighbours) {
    const current = cast.get(outside.id);
    const staying = outside.address ? outside.address === room.id && (!room.unit || room.unit === 'suite:1:1') && offDuty(outside, state) :
      visitsRoom(outside, room, state);
    if (!staying) {
      if (current && !(current.talkUntil > state.time || current.fleeUntil > state.time || state.down?.[outside.id]?.until > state.time)) {
        occupants.splice(occupants.indexOf(current), 1);
        cast.delete(outside.id);
      }
      continue;
    }
    if (current) continue;
    const shift = outside.commute?.shop.id === room.id;
    const a = resident(outside.id, outside.name, shift ? 'worker' : outside.kind, 0, 0, { role: outside.role, family: outside.family,
      parent: outside.parent, relative: outside.relative, interior: room.id, unit: room.unit, roomKind: room.kind,
      venue: room.name, variant: outside.variant, welcomes: shift || (invited(state, room) ||
        welcomes(state, outside, hasMet(state, outside))) && !keepsDistance(state, outside),
      housemate: !shift, shift, commuteHome: outside.commute?.home.id, retail: shopOwners[room.id]?.[2] });
    const start = entered ? { x: (a.parent ? -1 : 1) * 1.25, z: room.d * 0.27 } : room.spawn;
    if (!locate(state, room, a, start.x, start.z, 8, occupants)) continue;
    a.homeX = a.x;
    a.homeZ = a.z;
    a.intruder = !a.welcomes && a.adult;
    if (a.intruder) a.noticeAt = state.time + 0.8;
    assignChore(a, room, state.hour ?? 12, state.day);
    occupants.push(a);
    cast.set(a.id, a);
  }
}

function offDuty(a, state) {
  if (!a.address || !state.districtLife || !(state.hour >= 21 || state.hour < 6)) return false;
  const run = state.activities?.active;
  return run?.steps?.[run.index]?.person !== a.id;
}

function react(a, emotion, until) {
  a.emotion = emotion;
  a.emotionAge = 0;
  a.reactionUntil = until;
}

function frighten(a, threat, time, danger) {
  if(threat.kind==='shot'&&a.adult&&!a.animal)a.duckAt=time;
  if(a.id==='licht-noa'||a.id==='k7'){
    a.heading=face(a,threat);
    a.radioUntil=time+2.8;
    return;
  }
  a.talkUntil = a.bumpUntil = 0;
  if(a.duty)a.performUntil=0;
  a.followUpUntil=0;
  a.resistUntil=0;
  a.counter=null;
  if(officer(a)){
    a.pose='phone';
    a.heading=face(a,threat);
    a.resistUntil=time+3;
    react(a,'angry',time+3);
    return;
  }
  if (danger && a.adult && !a.storyActor && !a.animal) {
    a.witnessed = { kind: threat.kind, at: time };
  }
  a.detour = null;
  a.retryAt = 0;
  const angle = face(threat, a);
  a.escape = { x: a.x + Math.sin(angle) * 8, z: a.z + Math.cos(angle) * 8 };
  a.nextEscape=danger ? 0 : time+1.4;
  // Give a startled pedestrian time to turn towards the sound. Any
  // approaching vehicle or real danger interrupts this brief pause.
  const startled = !danger && !a.animal && (threat.kind === 'horn' || threat.kind === 'noise');
  a.startledUntil = startled ? time + 0.96 : 0;
  if (startled) a.heading = face(a, threat);
  a.fleeUntil = time + (danger ? 3.6 : startled ? 2.36 : 1.4);
  react(a, danger ? 'afraid' : 'surprised', a.fleeUntil + 0.6);
}

// A regular commuter periodically misses the approaching car while looking
// at the phone. Keep it deterministic across frame rates, never for a child.
export function checkingPhone(a,time){
  return a.adult===true&&!a.animal&&!a.family&&!a.responder&&!a.protected&&!officer(a)&&
    (a.pose==='phone'||(!a.duty&&!a.follow&&!a.meeting&&!a.crew&&
      (a.pose==='walk'||a.pose==='idle') && (time+(a.variant||0)*3)%19<4));
}
function movingClose(a, car) {
  if (car.visible === false || Math.abs(car.speed) < 2 || car.altitude > 1 || isCanalBoat(car)) return false;
  const dx = a.x - car.x, dz = a.z - car.z;
  if (dx * dx + dz * dz > 12 * 12) return false;
  const sin = Math.sin(car.heading), cos = Math.cos(car.heading);
  const forward = (dx * sin + dz * cos) * Math.sign(car.speed);
  return forward >= 0 && forward < 2 + Math.abs(car.speed) * 0.65 && Math.abs(dx * cos - dz * sin) < 2.2;
}

// A cat can clear a tyre track in a few strides. Use the whole vehicle
// footprint and look ahead in seconds, even at parking speed or in reverse.
function approachingCat(a, car) {
  const speed = Math.abs(car.speed);
  if (!(speed > .05) || car.visible === false || car.altitude > 1 ||
      isVessel(car.rideType) || isAir(car.rideType)) return false;
  const { axle, radius } = types[car.rideType] ?? types.car;
  const dx = a.x - car.x, dz = a.z - car.z;
  const reach = axle + radius + 1 + speed * .88;
  if (Math.abs(dx) > reach || Math.abs(dz) > reach) return false;
  const sin = Math.sin(car.heading), cos = Math.cos(car.heading);
  const ahead = (dx * sin + dz * cos) * Math.sign(car.speed);
  return ahead >= -axle && ahead < reach && Math.abs(dx * cos - dz * sin) < radius + .77;
}

function dodgeCar(state, a, car, traffic, people) {
  const sin = Math.sin(car.heading), cos = Math.cos(car.heading);
  const lateral = (a.x - car.x) * cos - (a.z - car.z) * sin;
  const preferred = Math.sign(lateral) || 1;
  const clearance = (types[car.rideType] ?? types.car).radius + 1.15;
  if (a.dodgeUntil > state.time && a.escape && a.pose === 'run') {
    const end = (a.escape.x - car.x) * cos - (a.escape.z - car.z) * sin;
    if (Math.abs(end) >= clearance - .3) return;
  }
  let best = Math.abs(lateral), goal;
  // Check the path before committing. A wall on the near side may make
  // crossing the projected track the only way out.
  for (const side of [preferred, -preferred]) {
    for (let step = .3; step <= 4.5; step += .3) {
      const x = a.x + side * step * cos, z = a.z - side * step * sin;
      if (!clear(state, null, a, x, z) ||
          traffic.some(v => v.visible !== false && vehicleBlocks(v, x, z, .5)) ||
          people.some(b => b !== a && (x-b.x)**2 + (z-b.z)**2 < .65**2)) break;
      const space = side * lateral + step;
      if (space > best) {
        best = space;
        goal = { x, z };
      }
      if (space >= clearance) break;
    }
    if (best >= clearance - .3) break;
  }
  if (!(a.fleeUntil > state.time)) frighten(a, car, state.time, false);
  a.fleeUntil = Math.max(a.fleeUntil, state.time + .8);
  a.prey = a.yieldGoal = null;
  a.huntAt = state.time + 2;
  a.dodgeUntil = state.time + .72;
  if (goal) a.escape = goal;
}

// Probe two short parallel lanes only on contact. Commit to a reachable flank
// instead of oscillating along a van's side, and recheck each actual footstep.
function sidestep(a, goal, free) {
  const dx = goal.x - a.x, dz = goal.z - a.z;
  const ux = Math.abs(dx) >= Math.abs(dz) ? Math.sign(dx) : 0;
  const uz = ux ? 0 : Math.sign(dz);
  const ahead = Math.min(2.8, Math.max(Math.abs(dx), Math.abs(dz)));
  const lanes = [1, -1];
  for (let n = 1; n <= 12 && lanes.length; n++) {
    for (let i = lanes.length - 1; i >= 0; i--) {
      const side = lanes[i] * n * 0.38;
      const x = a.x + uz * side, z = a.z - ux * side;
      if (!free(x, z)) {
        lanes.splice(i, 1);
        continue;
      }
      let clearLane = true;
      for (let t = 0.35; t <= ahead + 0.01; t += 0.35) {
        if (!free(x + ux * t, z + uz * t)) {
          clearLane = false;
          break;
        }
      }
      if (clearLane) return { x, z, after: { x: x + ux * ahead, z: z + uz * ahead } };
    }
  }
  return null;
}

function walk(state, room, a, goal, step, people, stop = 0.25) {
  const pavement = !room && state.time >= a.fleeUntil && (a.axis != null || a.trip || a.commute || a.duty || a.family || a.kind === 'dog' || a.kind === 'cat');
  if (pavement && a.retryAt > state.time) return false;
  if (a.detour && (!pavement || state.time > a.detourUntil || distance(a, goal) < stop + 0.2)) a.detour = null;
  if (a.detour && distance(a, a.detour) < 0.035) a.detour = a.detour.after;
  if (a.detour) {
    goal = a.detour;
    stop = 0;
  }
  const length = distance(a, goal);
  if (length <= stop + 0.001) return false;
  const amount = Math.min(step, length - stop), angle = face(a, goal);
  function free(x, z) {
    if (!clear(state, room, a, x, z)) return false;
    if ((a.follow || a.crossing || a.hostPose || a.meeting || a.duty || a.fleeUntil>state.time) &&
        a.traffic?.some(v => v.visible !== false && vehicleBlocks(v, x, z, 0.5))) return false;
    if (tooClose(state, a, x, z) &&
      (state.x - x) ** 2 + (state.z - z) ** 2 < (state.x - a.x) ** 2 + (state.z - a.z) ** 2) return false;
    return !people.some(b => b !== a && !water(b) && b.pose !== 'fly' && (x - b.x) ** 2 + (z - b.z) ** 2 < 0.65 ** 2
      && (x - b.x) ** 2 + (z - b.z) ** 2 < (a.x - b.x) ** 2 + (a.z - b.z) ** 2);
  }
  // Once alongside a long vehicle, keep walking parallel until the direct
  // approach clears its far end. Don't turn back into the body every frame.
  const parallel = Math.round(angle / (Math.PI / 2)) * (Math.PI / 2);
  for (const turn of pavement ? [0, parallel - angle] : [0, 0.8, -0.8, 1.52, -1.52, 1.83, -1.83]) {
    const x = a.x + Math.sin(angle + turn) * amount, z = a.z + Math.cos(angle + turn) * amount;
    if (!free(x, z) || (amount > 0.45 && !free((a.x + x) / 2, (a.z + z) / 2))) continue;
    a.heading = angle + turn;
    a.x = x;
    a.z = z;
    return true;
  }
  if (pavement) {
    a.detour = !a.detour && length > 1.2 ? sidestep(a, goal, free) : null;
    a.detourUntil = state.time + 8;
    if (!a.detour) a.retryAt = state.time + 0.4;
  } else a.nextGoal = 0;
  return false;
}

// Pick a dry spot once per spell of rain, close to the original pavement route.
function findShelter(a, state) {
  const x = a.homeX, z = a.homeZ;
  let nearest = 12, spot = null;
  for (let i = Math.floor((x - 12) / BLOCK); i <= Math.floor((x + 12) / BLOCK); i++) {
    for (let j = Math.floor((z - 12) / BLOCK); j <= Math.floor((z + 12) / BLOCK); j++) {
      for (const prop of propsFor(i, j)) {
        if (prop.kind !== 'tree' && prop.kind !== 'parasol') continue;
        const d = Math.hypot(x - prop.x, z - prop.z);
        if (d >= nearest || d < 0.1) continue;
        // Give companions opposite sides of the tree, leaving the side
        // facing the street open to a passer-by looking for the same cover.
        const angle=a.subject?(a.id.endsWith('-a')?-1.45:1.45):0;
        const dx=(x-prop.x)/d,dz=(z-prop.z)/d;
        const px=prop.x+dx*Math.cos(angle)-dz*Math.sin(angle);
        const pz=prop.z+dz*Math.cos(angle)+dx*Math.sin(angle);
        if (!isRoad(px, pz) && clear(state, null, a, px, pz)) {
          nearest = d;
          spot = { x: px, z: pz };
        }
      }
    }
  }
  return spot;
}

function goalFor(a, state, parent, room) {
  const t = state.time, phase = t * 0.31 + a.variant;
  if (parent) {
    const d = a.animal ? 1.45 : 2.4;
    return { x: parent.x + d * Math.sin(phase), z: parent.z + d * Math.cos(phase) };
  }
  if (a.trip) return a.returning ? { x: a.homeX, z: a.homeZ } : a.trip;
  if (a.axis != null) {
    const x = a.homeX, z = a.homeZ;
    const along = (a.axis ? x : z);
    const start = Math.floor(along / BLOCK) * BLOCK;
    const target = start + ((a.axis ? a.x : a.z) < start + 30 ? 50 : 10);
    return a.axis ? { x: target, z } : { x, z: target };
  }
  const range = room ? 1.35 : a.family ? 1.5 : a.local ? 0.8 : a.searchPet ? 1.8 : a.animal ? 3.5 : 2;
  return { x: a.homeX + Math.sin(phase) * range, z: a.homeZ + Math.cos(phase) * range };
}

function followItinerary(a, state, dt, people, parent) {
  if (parent) {
    a.crossing = true;
    a.task = parent.task;
    if (parent.enteredHome) { a.enteredHome = true; return; }
    if (a.detour && distance(a.detour, parent) > 3.1) a.detour = null;
    a.pose = walk(state, null, a, parent, dt * 2.2, people, 1.05) ? 'walk' : 'idle';
    a.heading = face(a, parent);
    return;
  }
  if (!a.route) {
    a.route = journeyHome(a, state.hour ?? 12);
    a.nextStop = 0;
    a.doorId = a.id === 'sand-parent' ? null : a.household[2];
    a.task = a.doorId ? 'Wir gehen zum Abendessen nach Hause' : 'Wir nehmen den Bus nach Hause';
    a.crossing = true;
    a.detour = a.goal = a.shelter = null;
    a.retryAt = 0;
  }
  const next = a.route?.[a.nextStop];
  if (!next || a.enteredHome || state.time < a.outAt) {
    a.pose = 'idle';
    return;
  }
  const child = a.family && people.find(c => c.parent === a.id);
  if (child && distance(a, child) > 2.8) {
    a.pose = 'wave';
    a.heading = face(a, child);
    return;
  }
  // A person waiting at the corner may occupy the waypoint itself. Rounding
  // that turn early still runs every step through the usual collision test.
  const radius = tooClose(state, a, next.x, next.z) ||
    people.some(b => b !== a && b.pose !== 'fly' && distance(b, next) < 0.65) ? 1.12 : 0.26;
  if (distance(a, next) < radius) {
    if (a.nextStop + 1 < a.route.length) {
      a.nextStop++;
      a.detour = null;
    } else if (!child || distance(a, child) < 1.65) {
      if (a.doorId) openDoor(state, a.doorId, a);
      a.enteredHome = true;
      if (child) child.enteredHome = true;
      a.pose = 'idle';
    }
    return;
  }
  const pace = a.personality === 'eilig' ? 1.84 : 1.56;
  a.pose = walk(state, null, a, next, pace * dt, people, 0.13) ? 'walk' : 'idle';
}

// A small pet is below the shoulder camera. Give it a physical escape
// step to the side before a pedestrian would collide with it. Guard dogs,
// quest animals and pets that are being greeted keep their scripted poses.
function giveWay(a,state,dt,people,near){
  if(near>2.3||state.interior||state.inCar||state.onRoof||state.swimming||state.talkTarget||
      a.guard||a.searchPet||a.follow||a.stray||a.talkUntil>state.time||
      (a.kind!=='cat'&&a.kind!=='dog'))return false;
  return sideStep(a,state,dt,people,near,false);
}

function sideStep(a,state,dt,people,near,pedestrian){
  const pace=pedestrian?2.35:4.2;
  if(a.yieldGoal&&a.yieldUntil>state.time){
    if(walk(state,null,a,a.yieldGoal,dt*pace,people,.1)){a.pose=pedestrian?'step':'run';return true;}
    a.yieldGoal=null;
  }
  if(!pedestrian&&state.speed<1.3&&near>.68)return false;
  const angle=pedestrian?Math.atan2(a.x-state.x,a.z-state.z):state.heading;
  const fx=Math.sin(angle),fz=Math.cos(angle);
  const x=a.x-state.x,z=a.z-state.z,lateral=x*fz-z*fx;
  if(x*fx+z*fz<0||Math.abs(lateral)>.68)return false;
  const sign=lateral<0?-1:1;
  for(const side of [sign,-sign]){
    const goal={x:a.x+fz*side*1.05,z:a.z-fx*side*1.05};
    if(!clear(state,null,a,goal.x,goal.z)||isRoad(goal.x,goal.z))continue;
    a.detour=null;
    a.retryAt=0;
    if(!walk(state,null,a,goal,dt*pace,people,.1))continue;
    a.yieldGoal=goal;
    a.yieldUntil=state.time+.55;
    a.pose=pedestrian?'step':'run';
    a.prey=null;
    a.huntAt=state.time+2;
    return true;
  }
  return false;
}

function animalRoutine(a, state, dt, people, near) {
  const t = state.time;
  if(giveWay(a,state,dt,people,near))return true;
  if (a.kind === 'cat' && !a.searchPet && !a.shelter) {
    if (a.chaseUntil > t && a.prey && people.includes(a.prey)) {
      if (distance(a, a.prey) < 2.3 && !(a.prey.fleeUntil > t)) {
        frighten(a.prey, a, t, false);
      }
      if (a.prey.pose === 'fly' && a.prey.y > a.prey.base + 1.2) {
        a.prey = null;
        a.pose = 'sit';
        react(a, 'confused', t + 1.1);
        return true;
      }
      a.pose = walk(state, null, a, a.prey, dt * 3.35, people, 0.8) ? 'run' : 'sit';
      a.heading = face(a, a.prey);
      return true;
    }
    if (!(a.huntAt > t)) {
      a.huntAt = t + 7 + a.variant % 5;
      a.prey = people.find(b => winged(b) && !(b.fleeUntil > t) && distance(a, b) < 7.5 && b.pose !== 'fly');
      if (a.prey) {
        a.chaseUntil = t + 2.4;
        a.detour = null;
        a.retryAt = 0;
        react(a, 'happy', t + 1.7);
      }
    }
  }
  if (a.guard && !(a.keepAway>t) && !state.defeat && !state.arrest && !state.seat && !state.climb &&
      !state.inCar && !state.onRoof && !state.swimming && near < 3.4 &&
      Math.hypot(state.x - a.homeX, state.z - a.homeZ) < 5 && nearbyPerson(state, [a])) {
    if (!a.warningAt) {
      a.warningAt = t;
      react(a, 'angry', t + 2.4);
      state.events?.push({ type: 'subtitle', speaker: a.name, text: 'Der Wachhund knurrt. Geh ein paar Schritte zurück.' });
    }
    a.heading = face(a, state);
    const advance = t - a.warningAt > 1.2;
    a.pose = advance && walk(state, null, a, state, dt * 2.7, people, 0.69) ? 'run' : 'idle';
    if (advance && near < 0.93 && !state.jumpY && !(a.biteAgain > t)) {
      a.biteAgain = t + 4.1;
      state.guardBite={at:t,until:t+2.65,dog:a};
      state.health = Math.max(state.rating==='brutal'?0:1, (state.health ?? 100) - 4);
      state.emotion = { name: 'surprised', since: t };
      state.events?.push({ type: 'notification', text: a.name+' schnappt zu · Abwehren oder zurückweichen' });
      react(a, 'angry', t + 2);
    }
    return true;
  }
  if (a.guard) a.warningAt = 0;
  return false;
}

// Sample short, unobstructed corridors when panic starts. A blocked exit
// should send the person around a counter instead of vibrating at the wall.
function escapeGoal(state,room,a) {
  let best=-Infinity, point={x:a.x,z:a.z};
  const direction=face(state,a);
  for(const offset of [0,.5,-.5,1,-1,1.55,-1.55,2.08,-2.08,2.65,-2.65,Math.PI]) {
    const dx=Math.sin(direction+offset), dz=Math.cos(direction+offset);
    for(let i=1;i<=18;i++){
      const x=a.x+dx*i*.39,z=a.z+dz*i*.39;
      if(!clear(state,room,a,x,z) || tooClose(state,a,x,z)) break;
      const score=Math.hypot(x-state.x,z-state.z)+i*.095;
      if(score>best) { best=score; point={x,z}; }
    }
    if(offset===0 && best>distance(a,state)+8) break;
  }
  a.nextEscape=state.time+1.2;
  return point;
}

// Recoil runs in the pedestrian simulation. Sweep in small increments, so
// a low frame rate cannot put somebody on the other side of a wall.
function recoil(a,state,room,people) {
  const impact=a.impact;
  if(!impact)return false;
  const age=state.time-impact.at;
  if(age<0){a.pose='talk';return true;}
  const t=Math.min(1,age/.32);
  const target=impact.push*(1-(1-t)**3);
  let remaining=target-(impact.moved||0);
  while(remaining>.0001 && !impact.blocked && !(a.seat && !a.leftSeat)){
    const step=Math.min(.09,remaining);
    const x=a.x+step*Math.sin(impact.heading),z=a.z+step*Math.cos(impact.heading);
    if(!clear(state,room,a,x,z) || tooClose(state,a,x,z) ||
        a.traffic?.some(v=>v.visible!==false && vehicleBlocks(v,x,z,.4)) ||
        people.some(p=>p!==a && Math.hypot(p.x-x,p.z-z)<.69)) {
      impact.blocked=true;
      break;
    }
    a.x=x;a.z=z;
    remaining-=step;
  }
  impact.moved=target;
  a.pose=a.cryUntil>state.time?'cry':'step';
  if(t===1)a.impact=null;
  return true;
}

function routine(a, state, dt, room, people, parent) {
  const t = state.time, near = distance(a, state);
  const scared = t < a.fleeUntil || (a.family && parent && t < parent.fleeUntil);
  const wet = water(a);
  const raining = state.weather === 'rain' && !room;
  const hour = state.hour ?? 12;
  const evening = state.night || hour < 6 || hour >= 20;
  const phase = (t + a.variant * 0.73) % 22;
  const speed = (a.dodgeUntil > t ? 7 : scared ? 4.6 : a.kind === 'child' ? 2.2 : a.animal ? 1 : raining ? 2.1 : evening ? 1.6 : 1.25);
  const surface = room ? 0 : surfaceHeight(a.x, a.z);
  const previousHeight = a.y - (a.base ?? surface);
  a.base = surface;
  a.y = surface + (wet ? a.kind === 'duck' ? 0.052 : -0.04 + 0.065 * Math.sin(t * 2 + a.variant) : 0.05);
  if(recoil(a,state,room,people))return;
  // Leave time for the paw to hit the ground before picking an actual
  // clear escape path. A vehicle or louder disturbance still wins.
  if(a.guard && a.repelledAt!=null){
    if(!scared && !room && t-a.repelledAt<.51){
      a.heading=face(a,state);
      a.pose='idle';
      return;
    }
    a.repelledAt=null;
    if(!scared && !room){
      a.escape=escapeGoal(state,null,a);
      a.fleeUntil=t+1.3;
      a.detour=null;
      a.retryAt=0;
      a.nextGoal=0;
      return;
    }
  }
  if(a.cryUntil>t && scared){a.pose='cry';return;}

  if (a.counter && (a.resistUntil<=t || scared)) a.counter=null;
  if (a.counter && state.rating==='brutal') {
    const hit=t-a.swingAt<.32;
    a.heading=face(a,state);
    if (a.counter.armed) a.pose=hit?'shoot':'aim';
    else if (hit) a.pose='punch';
    else a.pose=near<4 && walk(state,room,a,state,dt*1.4,people,1.2)?'walk':'talk';
    return;
  }
  if (!scared && a.followUpUntil>t && !state.inCar && !state.onRoof && near<9) {
    a.pose=walk(state,room,a,state,dt*2.25,people,1.45)?'walk':'talk';
    a.heading=face(a,state);
    return;
  }
  // One witness stops at a safe distance to place the call. Talking or
  // another scare takes precedence over watching the scene.
  const call=a.witnessed;
  if (!scared && call?.callUntil>t && !(a.talkUntil>t || a.bumpUntil>t || a.resistUntil>t)) {
    a.heading=face(a,call);
    a.pose='phone';
    return;
  }
  if(!scared && a.duty && a.performUntil>t && !(a.resistUntil>t || a.bumpUntil>t)){
    workShift(a,state,dt,people,walk);
    return;
  }
  // Street walkers still react on contact. While saying their line they
  // can step to a vacant side of the pavement instead of blocking both lanes.
  if(!room&&!scared&&a.axis!=null&&!a.seat&&!a.family&&near<1.85&&a.bumpAgainAt>t+5.95&&
      !(a.talkUntil>t||a.resistUntil>t||a.impact)&&
      (a.yieldUntil>t||near<.92)&&sideStep(a,state,dt,people,near,true))return;
  if (a.resistUntil > t || !scared && (a.talkUntil > t || a.bumpUntil > t)) {
    if(a.seatId&&!a.leftSeat&&!(a.resistUntil>t))return cinemaTurn(a,surface,dt,state);
    a.heading = face(a, state);
    a.pose = a.resistUntil > t ? a.streetResistance?.pose || 'phone' : a.seat && !a.leftSeat ? 'sit' : 'talk';
    return;
  }
  if(a.dispute && !room && !scared && disputePose(state,a,people))return;
  if(state.pavement && !room && !scared && poseInCircle(state,a,dt))return;
  if(a.adult && !a.animal && !a.storyActor && !scared && near<3.7 && keepsDistance(state,a) &&
      !a.seat && !a.family && !a.duty && !a.commute && !a.intruder && !a.dispute && !a.impact) {
    if(!a.greeted || a.emotion==='happy')react(a,personalityOf(a)==='mutig'?'angry':'afraid',t+2.2);
    a.greeted=true;
    if(near<2.25) {
      // The step back uses the same clear pavement and body separation
      // checks as a normal walk. Counter staff stay at their post.
      const retreat=!room && (a.trip || a.axis!=null) && near<1.98 && near>.01 &&
        !a.detour && walk(state,room,a,{x:a.x+(a.x-state.x)/near,z:a.z+(a.z-state.z)/near},
          Math.min(.98*dt,2-near),people);
      a.heading=face(a,state);
      a.pose=retreat?'walk':'idle';
      return;
    }
  }
  if(a.id==='licht-noa'||a.id==='k7'){
    if(a.radioUntil>t){a.pose='phone';return;}
    const home={x:a.homeX,z:a.homeZ};
    if(distance(a,home)>.35 && !tooClose(state,a,home.x,home.z) && clear(state,null,a,home.x,home.z)){
      a.pose=walk(state,null,a,home,dt*1.55,people,.25)?'walk':'survey';
    }else{
      a.pose=near<3.5?'wave':phase<5?(a.id==='k7'?'work':'phone'):'survey';
      a.heading=near<6?face(a,state):Math.PI;
    }
    return;
  }
  if(!scared && a.homeGuest){
    a.heading=face(a,state);
    a.pose=state.districtLife.visit?.served?(t%7<2?'sip':'talk'):'wave';
    return;
  }
  if(!scared && a.meeting){
    const home={x:a.homeX,z:a.homeZ};
    if(distance(home,a)>.2){
      a.pose=walk(state,null,a,home,dt*1.7,people,.19)?'walk':'idle';
    }else{
      const v=state.districtLife.invitation;
      a.pose=v?.finished?(v.until-t>25?'clap':'talk'):v?.pick!=null?a.meetingPose:'wave';
      a.heading=near<6?face(a,state):Math.PI;
    }
    return;
  }
  if (!scared && a.atHome) {
    a.pose = 'sit';
    a.heading = face(a, state);
    return;
  }
  if (!scared && a.id === 'toni' && (hour >= 22 || hour < 6)) {
    a.pose = 'sleep';
    a.task = 'Ich habe meinen Schlafsack draussen ausgerollt';
    return;
  }
  if (a.id === 'toni') a.task = null;

  const occupied = a.seat && state.seat && Math.hypot(state.seat.x - a.homeX, state.seat.z - a.homeZ) < 0.9;
  if (a.seat && !scared && !a.leftSeat && !occupied) {
    if(a.seatId)return cinemaTurn(a,surface,dt);
    a.pose = 'sit';
    a.heading = 0;
    a.y = surface + .15;
    return;
  }
  if (a.seat && !a.leftSeat) {
    a.leftSeat = locate(state, room, a, a.homeX, a.homeZ - 1.3);
    if (!a.leftSeat) return;
  }
  if (a.leftSeat && !scared && !occupied && distance(a, { x: a.homeX, z: a.homeZ }) < 1.8) {
    a.leftSeat = false;
    a.x = a.homeX;
    a.z = a.homeZ;
    if(a.seatId)return cinemaTurn(a,surface,dt);
    a.pose = 'sit';
    a.heading = 0;
    a.y = surface + .15;
    return;
  }
  if (a.startledUntil > t && a.emotion === 'surprised') {
    a.pose = 'idle';
    return;
  }
  if (winged(a) && (scared || previousHeight > 0.06)) {
    a.pose = 'fly';
    a.y = surface + (scared ? Math.min(2.8, previousHeight + dt * 3.3) : Math.max(0.05, previousHeight - dt * 1.75));
    if (scared) walk(state, room, a, a.escape, speed * dt, people);
    return;
  }
  if (!scared && !a.guard && (a.kind === 'cat' || a.kind === 'dog') && a.emotion === 'love' &&
      near < 4 && !state.swimming && nearbyPerson(state, [a])) {
    a.pose = walk(state, room, a, state, dt * 1.6, people, 0.85) ? 'walk' : 'sit';
    a.heading = face(a, state);
    return;
  }
  if (a.follow && !scared) {
    const pace = Math.min(7, Math.max(near > 5 ? 4.5 : 2.5, Math.abs(state.speed || 0) + 1.7));
    const moved = walk(state, room, a, state, dt * pace, people, 1.35);
    a.pose = moved ? near > 2 ? 'run' : 'walk' : 'sit';
    return;
  }
  if (a.animal && !scared && animalRoutine(a, state, dt, people, near)) return;
  if(!room && a.duty && !scared){
    workShift(a,state,dt,people,walk);
    return;
  }
  if (!scared && !room && (a.commute || a.household && hour >= familyDeadline(a))) {
    followItinerary(a, state, dt, people, parent);
    return;
  }
  if (a.family && !room) {
    a.task = a.schoolRun ? hour < 9 ? 'Wir gehen zur Schule' : 'Wir kommen von der Schule und gehen noch zur Schaukel' :
      a.id.startsWith('court-') ? 'Wir üben Korbwürfe' : a.id.startsWith('sand-') ? 'Wir lassen am Strand Drachen steigen' :
        'Wir spielen hier bis zum Abendessen';
  }
  if (a.schoolRun && parent && !scared) {
    // Trail the carer's actual path. A stale roaming target on the other side
    // of a long vehicle can otherwise lead a child away from a waiting adult.
    if (a.detour && distance(a.detour, parent) > 2.8) a.detour = null;
    a.pose = walk(state, room, a, parent, speed * dt, people, 1.15) ? 'walk' : 'idle';
    a.heading = face(a, parent);
    return;
  }
  if (room && !scared && a.venue) {
    if(a.usher){
      a.pose=near<2.4?'wave':phase<4?'read':'idle';
      a.heading=near<4?face(a,state):2.18;
      return;
    }
    performChore(state, room, a, dt, people);
    return;
  }
  if (!scared && !wet && (a.local || a.animal) && near < 2.4 && !state.swimming &&
      !(state.rating==='brutal' && state.stars && a.adult && !a.animal && behind(state,a)) &&
      nearbyPerson(state,[a])) {
    if (!a.greeted && near > 0.7) {
      a.greeted = true;
      const wary = keepsDistance(state,a) || a.crew && crewWary(state);
      const mood=personalityOf(a);
      if (t >= a.reactionUntil) react(a, wary || !a.animal && mood==='mürrisch' ? 'angry' :
        a.animal || mood==='herzlich' ? 'happy' : mood==='vorsichtig' ? 'confused' : 'neutral',t+1.5);
      if (a.id === 'rika' && !(state.hofGreetingUntil > t) && !(state.neighbours?.canal > 0) && !state.inCar) {
        state.hofGreetingUntil = t + 90;
        state.events?.push({ type: 'subtitle', speaker: a.name, person: a.id,
          text: wary ? 'Heute hältst du besser Abstand.' : 'Hey! Suchst du die Kanalfüchse? Ich hätte was für dich.' });
      }
    }
    a.pose = a.animal ? 'sit' : t < a.reactionUntil && a.emotion === 'happy' ? 'wave' : 'talk';
    a.heading = face(a, state);
    return;
  }
  if (near > 5) a.greeted = false;
  if (a.raining !== raining) {
    a.raining = raining;
    a.shelter = raining && !parent && !a.ridge && !a.garden && (a.axis != null || a.trip || a.family || a.kind === 'cat' && !a.searchPet)
      ? findShelter(a, state) : null;
    a.nextGoal = 0;
  }
  if (!a.goal || t >= a.nextGoal || (parent && distance(a, parent) > 4)) {
    a.goal = goalFor(a, state, parent, room);
    a.nextGoal = t + (parent ? 2.7 : a.axis != null ? 38 : 6 + a.variant % 5);
  }
  if(scared && a.adult && !a.family && (!a.escape || !a.nextEscape || t>=a.nextEscape))
    a.escape=escapeGoal(state,room,a);
  const goal = scared ? (a.family && parent ? parent : a.escape) : a.leftSeat ? { x: a.homeX, z: a.homeZ - 1.2 } : a.shelter || a.goal;
  if (a.trip && !scared && !a.shelter && distance(a, goal) < 0.45) {
    a.pauseUntil ??= t + 3.5;
    const friend = a.partner && people.find(b => b.id === a.partner && distance(a, b) < 3);
    a.pose = friend ? 'talk' : a.partner ? 'idle' : a.stopPose;
    if (friend) a.heading = face(a, friend);
    if (t >= a.pauseUntil) {
      a.returning = !a.returning;
      a.pauseUntil = null;
      a.nextGoal = 0;
    }
    return;
  }
  const waiting = a.schoolRun && a.adult && people.some(child => child.parent === a.id && distance(a, child) > 2.8);
  const pause = waiting || !a.trip && !scared && !a.shelter && !a.leftSeat && !parent && !wet &&
    (a.local || a.kind === 'worker' ? phase < 17 : a.axis != null ? phase < (raining ? 1 : 4) : phase < 7);
  const moved = !pause && walk(state, room, a, goal, speed * dt, people);
  if (wet) a.pose = 'swim';
  else if (moved) a.pose = speed > 2 ? 'run' : 'walk';
  else if (a.animal) a.pose = phase < 5 ? 'eat' : 'sit';
  else if (a.shelter) a.pose = 'idle';
  else if (a.crew) a.pose = phase < 8 ? 'phone' : a.id === 'zora' ? 'work' : 'idle';
  else if (a.kind === 'worker' && (!evening || room)) a.pose = 'work';
  else if (a.axis != null && hour > 8 && hour < 19) a.pose = 'shop';
  else a.pose = 'idle';
}

function petsFor(state, actors) {
  const r = state.activities?.active;
  const s = r?.steps[r.index];
  const miso = actors.get('dog-miso'), pippa = actors.get('cat-pippa');
  const following = s?.follower === 'dog' && !state.inCar && !state.swimming && !state.interior;
  const missing = r?.id === 'lost-dog' && !r.index;
  miso.searchPet = missing;
  pippa.searchPet = r?.id === 'cat';
  const joining = following && !miso.follow;
  miso.follow = following;
  miso.parent = following || missing ? null : 'park';
  for (const [a, x, z] of [
    [miso, following ? state.x : missing ? s.x : 268, following ? state.z : missing ? s.z : 370],
    [pippa, r?.id === 'cat' ? r.steps[1].x : 266, r?.id === 'cat' ? r.steps[1].z : 386],
  ]) {
    if (Math.hypot(a.homeX - x, a.homeZ - z) > 0.5) {
      a.homeX = x;
      a.homeZ = z;
      if (!a.follow || joining && distance(a, state) > 8) {
        locate(state, null, a, x + 1, z);
        a.detour = null;
      }
      a.goal = null;
      a.raining = undefined;
    }
  }
  const pet = state.districtLife?.pet;
  for (const source of strays) {
    const a = actors.get(source.id);
    a.adopted = pet?.id === source.id;
    a.role = a.adopted ? a.kind === 'dog' ? 'Dein Hund' : 'Deine Katze' : 'Sucht ein Zuhause';
    a.name = a.adopted ? pet.name : source.name;
    a.away = a.adopted && (pet.home || state.inCar || state.swimming || state.onRoof || state.onTrain);
    a.follow = a.adopted && !a.away;
    if (a.follow && distance(a, state) > 28) {
      locate(state, null, a, state.x - Math.sin(state.heading || 0) * 1.8, state.z - Math.cos(state.heading || 0) * 1.8, 7);
      a.goal = a.detour = null;
      a.fleeUntil = 0;
    }
  }
}

function petAtHome(state, room, occupants, cast) {
  const pet = state.districtLife?.pet;
  if (!pet || room.id !== HOME_ID || room.unit && room.unit !== 'suite:1:1') return;
  if (cast.has(pet.id)) {
    cast.get(pet.id).name = pet.name;
    return;
  }
  const a = resident(pet.id, pet.name, pet.kind, 0, 0, { adopted: true, atHome: true,
    interior: room.id, unit: room.unit, role: pet.kind === 'dog' ? 'Dein Hund' : 'Deine Katze' });
  if (!locate(state, room, a, -1.2, room.spawn.z + 1.5, 9, occupants)) return;
  occupants.push(a);
  cast.set(a.id, a);
}

// Preserve the public array and actor objects so UI selection and animation
// stay stable. Reconsider the wider neighbourhood only a few times per second.
// Venue staff are rendered via the extra cast, outside the 24 pedestrian
// slots. Reuse pedestrian movement while they react, then retrace safe
// steps back to the stand rather than cutting through its counter.
function updateHosts(s,dt,people,traffic,event,witness){
  const t=s.time;
  let peers;
  for(const a of s.extraPeople||[]){
    if(!a.hostPose || a.protected || a.pose==='down' || a.visible===false)continue;
    a.emotionAge+=dt;
    if(a.emotion!=='neutral' && a.reactionUntil<t)a.emotion='neutral';
    if(event && event.victim!==a.id && ['shot','crash','fight','robbery'].includes(event.kind) &&
       distance(a,event)<(event.kind==='shot'?32:13)){
      frighten(a,event,t,true);
      if(!witness && (s.rating==='brutal'||event.kind==='shot'))witness=a;
    }
    const busy=a.fleeUntil>t || a.resistUntil>t || a.talkUntil>t || a.bumpUntil>t ||
      a.followUpUntil>t || a.witnessed?.callUntil>t || a.impact;
    const returning=a.returnSteps?.length;
    if(!busy && !returning){
      a.counter=null;
      a.traffic=null;
      a.pose=a.hostPose;
      a.task=null;
      a.heading=Math.PI;
      continue;
    }
    peers??=[...people,...s.extraPeople];
    a.traffic=traffic;
    if(busy) {
      const {x,z}=a;
      routine(a,s,dt,null,peers);
      if(x!==a.x || z!==a.z){
        const steps=a.returnSteps??=[];
        if(!steps.length || distance(a,steps.at(-1))>.6){
          if(steps.length>=64)steps.splice(1,1);
          steps.push({x,z});
        }
      }
    } else {
      // A shift worker can be standing exactly on a remembered footstep.
      // Walk around the occupied intermediate step. Keep the stall itself
      // and still check each step against walls, props and other people.
      while(a.returnSteps.length>1 && distance(a,a.returnSteps.at(-1))<1.4 &&
        peers.some(b=>b!==a && distance(b,a.returnSteps.at(-1))<.72))a.returnSteps.pop();
      const goal=a.returnSteps.at(-1);
      a.task='Zurück zum Stand';
      a.pose=walk(s,null,a,goal,dt*1.84,peers,.04)?'walk':'idle';
      if(distance(a,goal)<.06)a.returnSteps.pop();
    }
    a.y=surfaceHeight(a.x,a.z)+.05;
  }
  return witness;
}

export function createPopulation() {
  const people = [], roster = districtCast(), actors = new Map(roster.map(a => [a.id, a]));
  const shifts=createStreetShifts(resident,roster,groundFits);
  let currentMeet=null,guestsAtMeet=[];
  let currentVisit=null,visitor=null;
  const neighbours = roster.filter(a => a.commute || a.household || a.address);
  let room = null, indoor = [], cast = actors, nextRefresh = -1, lastX = Infinity, lastZ = Infinity;
  let lastEvent = null, lastJob, lastTime = -1, nextSpeech = 0;
  function update(state, dt = 0, traffic = []) {
    if (state.customCast || state.interior && (dedicatedUnits.has(state.unit) || state.unit?.startsWith('stairs:'))) {
      leaveCircle(state);
      people.length = 0;
      state.districtPet = null;
      state.districtStrays = [];
      room = null;
      indoor = [];
      cast = actors;
      nextRefresh = -1;
      return;
    }
    const time = state.time;
    const invitation=state.districtLife?.invitation;
    const meeting=invitation?.accepted && invitation.until>time?invitation:null;
    if(currentMeet!==meeting){
      currentMeet=meeting;
      nextRefresh=-1;
      const plan=meeting && gathering(state);
      guestsAtMeet=plan?plan.group.map((f,i)=>{
        const usual=actors.get(f.id);
        const x=plan.site.x+(plan.group.length===2?(i ? .95 : -.95):0);
        return resident(f.id,f.name,'person',x,plan.site.z,{
          variant:usual?.variant??variantOf(f.id),role:f.role,meeting:true,protected:true,
          meetingPose:plan.site.pose,heading:Math.PI
        });
      }):[];
    }
    const roomNow = roomFor(state);
    const visit=roomNow && homeVisitor(state)?state.districtLife.visit:null;
    if(currentVisit!==visit){
      currentVisit=visit;
      visitor=null;
      nextRefresh=-1;
    }
    const active = state.activities?.active;
    const job = active ? active.id + '/' + active.index + '/' + !!state.inCar : '';
    if (roomNow !== room || lastJob !== job || time < lastTime || time >= nextRefresh
      || Math.abs(state.x - lastX) > 6 || Math.abs(state.z - lastZ) > 6) {
      let entered = false;
      if (room !== roomNow) {
        const sameRoom = room && room.id === roomNow?.id && room.unit === roomNow?.unit;
        room = roomNow;
        if (!sameRoom) {
          entered = true;
          indoor = room ? guests(state, room) : [];
          cast = room ? new Map(indoor.map(a => [a.id, a])) : actors;
        }
      }
      lastX = state.x;
      lastZ = state.z;
      nextRefresh = time + 0.48;
      lastJob = job;
      if (!room) petsFor(state, actors);
      else {
        updateShifts(state, room, neighbours, indoor, cast, entered);
        petAtHome(state, room, indoor, cast);
      }
      const candidates = [];
      const hour = state.hour ?? 12;
      if(visit){
        const f=homeVisitor(state);
        visitor??=resident(f.id,f.name,'person',state.x,state.z,{
          role:f.role,homeGuest:true,protected:true,interior:room.id,unit:room.unit,
          priority:-40,variant:actors.get(f.id)?.variant??variantOf(f.id)
        });
        if(visitor.placed && clear(state,room,visitor,visitor.x,visitor.z) ||
          locate(state,room,visitor,state.x+Math.sin(state.heading)*1.65,state.z+Math.cos(state.heading)*1.65,10,indoor)){
          visitor.placed=true;
          candidates.push(visitor);
        }
      }
      if(!room)for(const a of guestsAtMeet){
        const d=distance(a,state);
        if(d>60)continue;
        if(!clear(state,null,a,a.x,a.z) && !locate(state,null,a,a.homeX,a.homeZ))continue;
        a.priority=d-40;
        candidates.push(a);
      }
      for (const a of room ? indoor : roster.concat(shifts(state))) {
        if(visitor && a.id===visitor.id)continue;
        if(guestsAtMeet.length && guestsAtMeet.some(guest=>guest.id===a.id))continue;
        const down = state.down?.[a.id];
        if(a.id==='pizzeria'&&state.film?.rentCancelled&&!(down?.until>time))continue;
        if (down && a.adult && down.until > time) {
          if (down.transported || (down.interior || null) !== (room?.id || null) ||
              (down.unit || '') !== (room?.unit || '')) continue;
          a.x = down.x;
          a.z = down.z;
          const d = distance(a, state);
          if (d <= 65) {
            a.priority = d - 45;
            candidates.push(a);
          }
          continue;
        }
        if (a.away || !room && offDuty(a, state)) continue;
        if (!room && a.family && (state.night || hour < 7 || hour >= 20 || (a.parent && state.down?.[a.parent]?.until > time))) continue;
        // The extra walking groups are a free-roam encounter. They should
        // never displace a story actor, an injured resident or a mission lead.
        if(a.subject && (state.film?.scene!=='free' || Math.abs(state.x-a.x)>40 || Math.abs(state.z-a.z)>40))continue;
        if(a.trip && (hour<a.open || hour>=a.close) && !(a.subject && a.close===24 && hour<4)) {
          const inCircle=state.pavement?.joined && (state.pavement.a===a || state.pavement.b===a);
          if(!inCircle && !((a.ridge || a.subject) && (a.talkUntil>time || state.talkTarget===a)))continue;
        }
        if (a.schoolRun && (hour >= 9 && hour < 14 || hour >= 18)) continue;
        if (a.axis != null && state.night && a.variant % 3 === 0) continue;
        if (a.platform && hour < 5) continue;
        if (a.commute && (Math.abs(state.x - a.homeX) > 100 || Math.abs(state.z - a.homeZ) > 100 || !commuteActive(a, state))) continue;
        if (a.household) {
          if (hour >= familyDeadline(a) + 0.9) continue;
          const day = state.day || 1;
          if ((a.homeDay && a.homeDay !== day) || (a.crossing && hour < familyDeadline(a))) {
            a.x = a.homeX;
            a.z = a.homeZ;
            a.route = a.detour = a.goal = null;
            a.enteredHome = a.crossing = false;
          }
          a.homeDay = day;
          if (a.enteredHome || a.parent && actors.get(a.parent)?.enteredHome) continue;
        }
        if (Math.abs(state.x - a.x) > 65 || Math.abs(state.z - a.z) > 65) continue;
        const d = distance(a, state);
        if (d > 65) continue;
        // A save can reopen on a pedestrian's initial position. Move only
        // the newly appearing character, never the player or a walking peer.
        if (!a.seat && !down && (!clear(state, room, a, a.x, a.z) ||
            (tooClose(state, a, a.x, a.z) && !people.includes(a))) && !locate(state, room, a, a.x, a.z)) continue;
        a.priority = d - (a.follow ? 70 : a.duty?.stage ? 12 : a.local ? 6 : a.trip ? 10 : a.axis != null && state.weather === 'rain' ? 14 : a.family && !a.parent ? 7 :
          room && a.kind === 'worker' && !a.shift ? 5 : 0);
        candidates.push(a);
      }
      candidates.sort((a, b) => a.priority - b.priority);
      people.length = 0;
      for (const a of candidates) {
        if (a.parent && !candidates.includes(cast.get(a.parent))) continue;
        if (a.kind === 'child' && !people.includes(cast.get(a.parent))) continue;
        people.push(a);
        if (people.length >= 24) break;
      }
      state.districtStrays = people.filter(a => a.stray && !a.adopted);
      state.districtPet = people.find(a => a.adopted) || null;
    }
    lastTime = time;
    const event = state.disturbance;
    const fresh = event && event !== lastEvent && event.at <= time && time - event.at <= 0.75 &&
      !(room&&event.ambient);
    if (fresh) lastEvent = event;
    if(dt>0 || state.pavement)stepStreetChat(state,people,fresh && !event.ambient && distance(state,event)<24);
    let witness;
    for (let i = people.length - 1; i >= 0; i--) {
      const a = people[i], down = state.down?.[a.id];
      if (a.kind === 'child') {
        const parent = cast.get(a.parent);
        if (!people.includes(parent) || state.down?.[a.parent]?.until > time || parent.downUntil > 0) {
          people.splice(i, 1);
          continue;
        }
      }
      if (a.adult && down?.until > time) {
        if (down.transported) {
          people.splice(i, 1);
          continue;
        }
        a.downUntil = down.until;
        a.injuredAt = down.injuredAt;
        a.counter = null;
        a.followUpUntil = a.resistUntil = 0;
        a.x = down.x;
        a.z = down.z;
        a.emotion = 'neutral';
        a.pose = 'down';
        continue;
      }
      if (a.downUntil) {
        if (time < a.downUntil + 3) {
          people.splice(i, 1);
          continue;
        }
        a.downUntil = 0;
        if (!a.seat) locate(state, room, a, a.homeX, a.homeZ);
        a.fleeUntil = 0;
      }
      a.emotionAge += dt;
      if (a.emotion !== 'neutral' && time > a.reactionUntil) a.emotion = 'neutral';
      // Give the handover its contact beat before the actual flight. The
      // reaction only belongs to the participant, not the surrounding crowd.
      const cut=state.moment;
      if(cut?.held && cut.partner===a && !cut.manual && time-cut.at<cut.shot.seconds*.67 &&
        !a.counter && !a.impact && !a.vehicle && a.pose!=='down')continue;
      if (fresh && event.victim !== a.id && distance(a, event) < (event.kind === 'shot' ? 32 : 13)) {
        if (event.kind === 'shot' || event.kind === 'crash' || event.kind === 'robbery' || event.kind==='fight') {
          frighten(a, event, time, true);
          if (a.witnessed?.at===time && (event.kind==='shot' ||
              state.rating==='brutal' && !a.family && !a.intruder && !a.seat && !a.atHome &&
              (!witness || distance(a,event)<distance(witness,event)))) witness=a;
        } else if (a.animal || distance(a, event) < 6) frighten(a, event, time, false);
        else react(a, event.kind === 'horn' ? 'angry' : 'confused', time + 2);
      } else if (a.channel && time>=a.fleeUntil && !state.swing && !state.crossing && !state.onRoof &&
          distance(a,state)<3.2 && (state.swimming || Math.abs(state.speed)>1.5)) {
        frighten(a,state,time,false);
      } else if (!room && a.kind !== 'cat' && (time >= a.fleeUntil || time < a.startledUntil) && !water(a)) {
        const car = state.inCar && movingClose(a, state) ? state : traffic.find(car => movingClose(a, car));
        if (car && !checkingPhone(a,time)) {
          frighten(a, car, time, false);
          const side = Math.sign((a.x - car.x) * Math.cos(car.heading) - (a.z - car.z) * Math.sin(car.heading)) || 1;
          a.escape = { x: a.x + side * 4 * Math.cos(car.heading), z: a.z - side * 4 * Math.sin(car.heading) };
          a.nextEscape=time+1.2;
        } else if (winged(a) && distance(a, state) < 2 && Math.abs(state.speed) > 1) frighten(a, state, time, false);
      }
      if (!room && a.kind === 'cat') {
        const car = state.inCar && approachingCat(a, state) ? state : traffic.find(v => approachingCat(a, v));
        if (car) dodgeCar(state, a, car, traffic, people);
      }
      if (a.noticeAt && time >= a.noticeAt) {
        a.noticeAt = 0;
        if (!(a.resistUntil > time || a.fleeUntil > time)) {
          a.talkUntil = 0;
          frighten(a, { x: state.x, z: state.z, kind: 'noise' }, time, false);
          a.fleeUntil = time + 3.7;
          a.task = 'Ich suche einen sicheren Platz';
          if (a.speaksFirst) state.events?.push({ type: 'subtitle', speaker: a.name, person: a.id,
            text: a.personality === 'mutig' ? 'Stopp! Wer hat dich hereingelassen?' :
              state.night ? 'Mitten in der Nacht? Raus aus meiner Wohnung!' : 'Wer bist du? Wie bist du hier reingekommen?' });
        }
      }
      if (a.intruder && a.emotion === 'surprised' && a.startledUntil < time && a.fleeUntil > time) {
        react(a, 'afraid', a.fleeUntil + 3);
      }
      if (a.follow || a.family || a.impact || a.duty || a.fleeUntil>time) a.traffic = room?null:traffic;
      routine(a, state, Math.min(0.15, dt), room, people, cast.get(a.parent));
      if(!room && a.pose==='idle' && checkingPhone(a,time))a.pose='phone';
    }
    if(!room)witness=updateHosts(state,Math.min(.15,dt),people,traffic,fresh?event:null,witness);
    if (witness && event.kind==='shot') {
      witness.witnessed.reported = true;
      state.report = { x: event.x, z: event.z, at: time, witness: witness.name };
      if (time >= nextSpeech) {
        state.events.push({ type: 'subtitle', speaker: witness.name, person:witness.id, text: 'Ich rufe die Polizei. Geht in Deckung!' });
        nextSpeech = time + 12;
      }
    } else if(witness) {
      Object.assign(witness.witnessed,{x:event.x,z:event.z,callUntil:time+7});
      if(event.contact)reportIncident(state,witness.name,'Angriff beobachtet');
      // Witnesses still call from the pavement, but their words must not
      // sound like a citation for a collision between two unrelated drivers.
      if(time>=nextSpeech && (!event.ambient || distance(state,event)<11 && !state.talkTarget)) {
        const warning=event.ambient ? 'Zwei Wagen sind zusammengestossen. Ich hole Hilfe!' :
          event.kind==='crash' ? 'Zurück auf den Gehweg! Ich melde den Unfall.' :
          event.contact ? 'Ich habe das gesehen. Ich rufe die Polizei!' :
          event.kind==='fight' ? 'Macht Platz für die Sanität!' :
          witness.kind==='worker' ? 'Hier raus, schnell! Die Wache hat schon Bescheid.' : 'Alle weg hier! Ich rufe die Wache.';
        state.events?.push({type:'subtitle',speaker:witness.name,person:witness.id,text:warning});
        nextSpeech=time+9;
      }
    }
  }
  return { people, update };
}
