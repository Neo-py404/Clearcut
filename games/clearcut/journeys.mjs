// Short driving-school challenges start from the current vehicle. Gates are
// relative to its actual heading, so the same exercise can be repeated on
// different streets without teleporting, respawning or starting a delivery.
import { berths, isRoad, isRunway, places } from './map.mjs';
import { shopPrice, savingLabel } from './social-credit.mjs';
import { footprintFree, isAir, types, validId, validRide, vehicleClear } from './fleet.mjs';
import { WORLD_LIMIT } from './island.mjs';

const { hypot, sin, cos, abs, min, max, PI } = Math;
const distance = (a, b) => hypot(a.x - b.x, a.z - b.z);
const number = (n, ceiling = 1e7) => Number.isFinite(n) ? max(0, min(n, ceiling)) : 0;
const count = (n, ceiling) => Math.floor(number(n, ceiling));
const angle = a => Math.atan2(sin(a), cos(a));
const message = (s, text) => s.events?.push({ type: 'notification', speaker: 'Fahrschule', text });
const vehicleKey = s => s.parked?.vehicleId || 'starter';
const road = type => validRide(type) && !isAir(type) && type !== 'skate' && type !== 'boat' && type !== 'bike';
const workshop = places.find(p => p.id === 'garage');
const badges = ['Offen', 'Bronze', 'Silber', 'Gold'];
const labels = { road: 'Strasse', motorcycle: 'Motorrad', boat: 'Hafen', plane: 'Flugzeug', helicopter: 'Helikopter' };
const courses = [
  { id: 'brake', title: 'Punktlandung', type: 'road', time: [4.8, 7, 26], shape: 'stop',
    text: 'Auf 30 km/h beschleunigen, im Feld bremsen und kurz stehen bleiben.', legs: [{ d: 23, r: 2.72, hold: .76 }] },
  { id: 'reverse', title: 'Im Rückspiegel', type: 'road', time: [4.3, 7, 27], shape: 'stop',
    text: 'Rückwärts 12 m fahren und gerade im Feld anhalten. Die Kamera lässt sich drehen.',
    legs: [{ d: -12, r: 2.27, hold: .89 }] },
  { id: 'pace', title: 'Grüne Welle', type: 'road', time: [5.7, 8.6, 24], shape: 'gate',
    text: 'Mit 20–42, 32–54 und 20–40 km/h durch drei Messstellen fahren.',
    legs: [{ d: 12, r: 2.64, min: 20, max: 42 }, { d: 28, r: 2.64, min: 32, max: 54 },
      { d: 47, r: 2.64, min: 20, max: 40 }] },
  { id: 'sway', title: 'Pendelverkehr', type: 'road', time: [5.2, 8.4, 25], shape: 'gate',
    text: 'Drei seitlich wandernde Tore. Ihre Mitte zählt, die Randpfosten geben die Breite vor.',
    legs: [{ d: 15, r: 1.94, swing: 1.75 }, { d: 31, r: 1.84, swing: 2.1 }, { d: 48, r: 1.81, swing: 2.23 }] },
  { id:'slalom', title:'S-Kurve mit Bremsprobe', type:'road', time:[9,14,32], shape:'gate',
    text:'Auf breiter Strasse mittig starten. Links und rechts durch die Tore lenken, dann gerade im Feld bremsen.',
    legs:[{d:14,x:2.1,r:1.76},{d:30,x:-2.1,r:1.76},{d:46,r:2.65,hold:.8,shape:'stop'}] },
  { id: 'weave', title: 'Schräglage', type: 'motorcycle', time: [5.2, 8.9, 28], shape: 'gate',
    text: 'Das Motorrad abwechselnd nach rechts und links neigen und durch beide Tore fahren.',
    legs: [{ d: 21, r: 2.25, lean: 1, x: -.94 }, { d: 45, r: 2.25, lean: -1, x: .94 }] },
  { id: 'swell', title: 'Tanz der Bojen', type: 'boat', time: [5.2, 8.3, 25], shape: 'buoy',
    text: 'Im Wellengang durch drei Bojenpaare fahren. Am letzten Tor 18–34 km/h, dann bremsen.',
    legs: [{ d: 9, r: 1.98, swing: 1.4, min: 18 }, { d: 19, r: 1.99, swing: 1.69, min: 18 },
      { d: 28, r: 1.95, swing: 1.83, min: 18, max: 34 }] },
  { id: 'glide', title: 'Ohne Kielwasser', type: 'boat', time: [6.1, 9.4, 32], shape: 'dock',
    text: 'Auf 24 km/h kommen, dann ohne Antrieb in die schwimmende Box gleiten. Eine Sekunde ruhig bleiben.',
    legs: [{ d: 26, r: 3.07, swing: 1.06, hold: 1.04 }] },
  { id: 'dive', title: 'Himmelsleiter', type: 'plane', time: [9.3, 13, 27], shape: 'air',
    text: 'An der Piste starten und drei wandernde Ringe auf etwa 11, 20 und 12 m Höhe durchfliegen.',
    legs: [{ d: 63, r: 8.1, alt: 11, bob: 1.12 }, { d: 145, r: 8.94, alt: 20, bob: 2.17, swing: 3.1 },
      { d: 233, r: 8.34, alt: 12, bob: 1.63, swing: 3.86 }] },
  { id: 'hover', title: 'Auf der Stelle', type: 'helicopter', time: [11, 17, 48], shape: 'pad',
    text: 'Drei schwebende Kreise anfliegen und jeweils eine Sekunde ruhig darin halten.',
    legs: [{ d: 0, r: 4.31, alt: 9, hold: .93 }, { d: 16, r: 4.81, alt: 12, swing: 2.2, hold: .93 },
      { d: 32, r: 4.71, alt: 7, swing: 2.78, hold: .93 }] },
  { id: 'pirouette', title: 'Windrose', type: 'helicopter', time: [5.6, 8, 24], shape: 'pad',
    text: 'Bei 13 m Höhe im Schwebeflug eine volle Drehung ausführen. Die Richtung bleibt dir überlassen.',
    legs: [{ d: 0, r: 5.1, alt: 13, bob: 1.32, spin: true }] }
];
const find = id => courses.find(c => c.id === id);
const matches = (type, ride) => type === 'road' ? road(ride) : type === ride;
const tiers = [
  { at: 0, name: 'Lernausweis', benefit: 'Nach 750 unfallfreien Metern gibt es $8.' },
  { at: 1, name: 'Stadtlizenz', benefit: 'Neue Felgenfarben und 10 % Rabatt auf Tuning.' },
  { at: 3, name: 'Küstenlizenz', benefit: 'Zweite Ausbaustufe und $12 für 750 saubere Meter.' },
  { at: 6, name: 'Insellizenz', benefit: '20 % Rabatt und die Minz-Folierung.' },
  { at: 10, name: 'Stuntprofi', benefit: 'Zehn Prüfungen bestanden. Ein Reparatursatz je 750 saubere Meter.' }
];

function restoreAttempt(raw) {
  const c = find(raw?.id);
  if (!c || !validId(raw.vehicle) || !matches(c.type, raw.ride) || ![raw.x, raw.z, raw.heading].every(Number.isFinite) ||
      max(abs(raw.x), abs(raw.z)) >= WORLD_LIMIT || raw.index >= c.legs.length || raw.elapsed >= c.time[2]) return null;
  return { id: c.id, x: raw.x, z: raw.z, heading: raw.heading, vehicle: raw.vehicle, ride: raw.ride,
    index: count(raw.index, c.legs.length - 1), elapsed: number(raw.elapsed, c.time[2]),
    highest: number(raw.highest, 55), held: number(raw.held, 1.04), quality: number(raw.quality, c.legs.length),
    turn: Number.isFinite(raw.turn) ? max(-2 * PI, min(2 * PI, raw.turn)) : 0,
    lean: raw.lean === true, braked: raw.braked === true, gliding: number(raw.gliding, 4) };
}

export function restoreJourneys(raw) {
  const best = {};
  for (const c of courses) {
    const record = raw?.best?.[c.id];
    if (!record || !count(record.medal, 3) || !number(record.seconds)) continue;
    best[c.id] = { medal: count(record.medal, 3), seconds: number(record.seconds, c.time[2]),
      wins: max(1, count(record.wins, 99999)) };
  }
  return { best, active: restoreAttempt(raw?.active), kits: count(raw?.kits, 5),
    clean: number(raw?.clean, 749.999), metres: number(raw?.metres, 1e9), runs: count(raw?.runs),
    previous: null, result: '' };
}

export function saveJourneys(state) {
  const j = state.journeys;
  if (!j) return null;
  const { best, active, clean, kits, metres, runs } = restoreJourneys(j);
  return { best, active, clean, kits, metres, runs };
}

export function licence(state) {
  const best = state.journeys?.best || {};
  const passed = Object.keys(best).length;
  const level = tiers.reduce((tier, t, i) => passed >= t.at ? i : tier, 0);
  return { passed, level, ...tiers[level], next: tiers[level + 1] };
}

function point(a, d, lateral = 0) {
  return { x: a.x + d * sin(a.heading) + lateral * cos(a.heading),
    z: a.z + d * cos(a.heading) - lateral * sin(a.heading) };
}

function otherJob(s) {
  return s.activities?.active || s.trialIndex != null || s.careers?.active && !s.careers.active.paused ||
    s.pizzaTarget || s.courierTarget;
}

function prerequisite(s, course) {
  if (!course || !s.journeys || s.journeys.active) return 'Es läuft schon eine Fahrprüfung.';
  if (s.profession?.active) return 'Beende zuerst deinen Einsatz unter Missionen · Beruf.';
  if (s.jail || s.onTrain || s.interior || s.construction?.operating) return 'Zuerst ins Freie gehen.';
  if (otherJob(s)) return 'Zuerst den anderen Auftrag abschliessen oder pausieren.';
  if (!s.inCar || !matches(course.type, s.rideType)) return 'Passendes Fahrzeug wählen.';
  if (s.parked.damage >= 100 || s.towId) return 'Erst reparieren oder die Last abhängen.';
  if (s.altitude || abs(s.speed) > 1.2) return 'Zum Start anhalten und landen.';
  if (course.type === 'plane' && (!isRunway(s.x, s.z) || abs(cos(s.heading)) > .13)) return 'Am Pistenanfang gerade ausrichten.';
  if (course.type === 'helicopter') return '';
  if (course.id==='slalom' && course.legs.some(step=>{
    const p=point(s,step.d,step.x);
    return !isRoad(p.x,p.z) || !footprintFree(s.rideType,p.x,p.z,s.heading,s);
  })) return 'Für die S-Kurve mittig auf einer breiten Strasse starten.';
  const length = course.type === 'plane' ? 37 : course.legs.at(-1).d;
  const samples = Math.ceil(abs(length) / 3);
  for (let i = 0; i <= samples; i++) {
    const p = point(s, length * i / samples);
    if ((course.type !== 'boat' && !isRoad(p.x, p.z)) ||
        !footprintFree(s.rideType, p.x, p.z, s.heading, s) ||
        !vehicleClear(s, s.rideType, p.x, p.z, s.heading, [])) {
      return course.type === 'boat' ? 'Richtung offenes Wasser ausrichten.' :
        Math.ceil(abs(length)) + ' m freie Strasse ' + (length < 0 ? 'hinter' : 'vor') + ' dir suchen.';
    }
  }
  return '';
}

export function startJourney(state, id) {
  const course = find(id);
  if (prerequisite(state, course)) return false;
  const j = state.journeys;
  j.active = restoreAttempt({ x: state.x, z: state.z, heading: state.heading, id, ride: state.rideType,
    vehicle: vehicleKey(state), elapsed: 0, index: 0 });
  if (!j.active) return false;
  j.result = '';
  j.previous = sample(state);
  if (state.journal) state.journal.waypoint = null;
  message(state, course.title + ' · ' + instruction(j.active, course.legs[0], journeyGate(state)));
  return true;
}

function target(course, run, index) {
  const step = course.legs[index];
  const t = run.elapsed;
  const lateral = (step.x || 0) + (step.swing || 0) * sin(1.03 * t + index * 2.27);
  const altitude = (step.alt || 0) + (step.bob || 0) * sin(.92 * t + index * 1.26);
  return { ...point(run, step.d, lateral), altitude, heading: run.heading, radius: step.r, shape: step.shape || course.shape };
}

export function journeyGate(state, ahead = 0) {
  const run = state.journeys?.active;
  if (!run) return null;
  const course = find(run.id), i = run.index + ahead;
  return course?.legs[i] ? target(course, run, i) : null;
}

function instruction(run, step, gate) {
  if (step.lean) return run.lean ? 'Durch das Tor' : step.lean > 0 ? 'Rechts neigen' : 'Links neigen';
  if (step.spin) return Math.round(gate.altitude) + ' m · Drehen · ' + Math.floor(abs(run.turn) * 180 / PI) + '° / 360°';
  if (run.held > 0) return 'Halten · ' + Math.round(100 * run.held / step.hold) + ' %';
  if (step.alt) return 'Höhe ' + Math.round(gate.altitude) + ' m' + (step.hold ? ' · schweben' : '');
  if (run.id === 'brake') return run.highest < 30 / 3.6 ? '30 km/h erreichen' : 'Im Feld bremsen';
  if (run.id === 'slalom') return step.hold?'Gerade ausrichten und bremsen':step.x>0?'Ins linke Tor':'Ins rechte Tor';
  if (run.id === 'reverse') return 'Rückwärts einparken';
  if (run.id === 'glide') return run.highest < 24 / 3.6 ? '24 km/h erreichen' : 'Ausrollen lassen';
  if (step.min) return (step.max ? step.min + '–' + step.max : 'Ab ' + step.min) + ' km/h';
  return 'Bewegliches Tor';
}

export function journeyObjective(state) {
  const run = state.journeys?.active;
  if (!run) return null;
  const course = find(run.id), gate = journeyGate(state);
  if (!gate) return null;
  return { ...gate, id: 'journey:' + run.id + ':' + run.index, name: course.title, journey: true, vehicle: run.ride,
    progress: (run.index + 1) + '/' + course.legs.length, label: instruction(run, course.legs[run.index], gate) +
      ' · ' + Math.ceil(course.time[2] - run.elapsed) + ' s' };
}

function finish(s, reason) {
  const j = s.journeys;
  const a = j.active, c = find(a.id);
  j.active = null;
  if (reason) {
    j.result = c.title + ' · ' + reason;
  } else {
    const accuracy = a.quality / c.legs.length;
    const grade = a.elapsed <= c.time[0] && accuracy >= .51 ? 3 : a.elapsed <= c.time[1] && accuracy >= .23 ? 2 : 1;
    const old = j.best[c.id];
    const pay = 6 + grade * 3 + (!old ? 16 : grade > old.medal ? 9 : 0);
    const kit = (!old || grade === 3 && old.medal < 3) && j.kits < 5;
    if (kit) j.kits++;
    j.best[c.id] = { medal: max(old?.medal || 0, grade), seconds: min(old?.seconds || Infinity, a.elapsed),
      wins: (old?.wins || 0) + 1 };
    s.money += pay;
    j.result = c.title + ' · ' + badges[grade] + ' · ' + a.elapsed.toFixed(1) + ' s · +$' + pay +
      (kit ? ' · +1 Reparatursatz' : '');
  }
  message(s, j.result);
  s.saveDue = true;
}

function sample(state) {
  return { x: state.x, z: state.z, heading: state.heading, speed: state.speed, altitude: state.altitude || 0,
    damage: state.parked.damage || 0, vehicle: vehicleKey(state), driving: !!state.inCar, health: state.health };
}

function updateOdometer(s, prev, now, travelled, collision) {
  const j = s.journeys;
  if (!prev?.driving || !now.driving || now.vehicle !== prev.vehicle || !road(s.rideType)) return;
  if (collision || s.stars || s.lastTrafficHit >= s.time - .1) j.clean = 0;
  if (collision || travelled <= 0 || abs(now.speed) < 1) return;
  j.metres += travelled;
  if (s.stars || now.speed < 2 || !isRoad(now.x, now.z)) return;
  j.clean += travelled;
  if (j.clean >= 750) {
    const rank = licence(s), pay = rank.level >= 2 ? 12 : 8;
    j.clean -= 750;
    j.runs++;
    s.money += pay;
    if (rank.level === 4) j.kits = min(5, j.kits + 1);
    message(s, '750 m unfallfrei · +$' + pay);
    s.saveDue = true;
  }
}

export function journeyStep(s, seconds) {
  const j = s.journeys;
  if (!j || !s.parked) return;
  if (!s.inCar && !j.active) { j.previous = null; return; }
  const prev = j.previous, now = sample(s);
  j.previous = now;
  const dt = min(.15, number(seconds)), travelled = prev ? distance(prev, now) : 0;
  const moved = prev && travelled > (max(abs(prev.speed), abs(now.speed)) + 5) * dt + .54;
  const collision = prev?.vehicle === now.vehicle && (now.damage > prev.damage || now.health < prev.health);
  if (prev && !moved) updateOdometer(s, prev, now, travelled, collision);
  const run = j.active;
  if (!run) return;
  if (otherJob(s)) return finish(s, 'Andere Aufgabe gestartet.');
  if (!now.driving || run.vehicle !== now.vehicle || run.ride !== s.rideType || moved ||
      distance(run, now) > 415 || s.towId || s.jail) return finish(s, 'Fahrzeug verlassen.');
  if (collision || now.damage >= 100) return finish(s, 'Aufprall. Versuch es noch einmal.');
  if (!prev || !dt || (!run.elapsed && abs(now.speed) < .15 && !now.altitude)) return;
  const course = find(run.id), i = run.index, step = course.legs[i];
  run.elapsed += dt;
  if (run.elapsed >= course.time[2]) return finish(s, 'Zeit abgelaufen.');
  const gate = target(course, run, i);
  const along = p => (p.x - gate.x) * sin(run.heading) + (p.z - gate.z) * cos(run.heading);
  const side = p => (p.x - gate.x) * cos(run.heading) - (p.z - gate.z) * sin(run.heading);
  run.highest = max(run.highest, run.id === 'reverse' ? -now.speed : now.speed);
  if (s.braking && abs(prev.speed) > 1.6) run.braked = true;
  if (step.lean && s.bank * step.lean > 5) run.lean = true;
  if (run.id === 'glide') {
    if (now.speed > prev.speed || s.braking && now.speed > .81) run.gliding = 0;
    else if (!s.braking && now.speed > .2 && prev.speed > now.speed) run.gliding += dt;
  }
  let error = 0;
  if (step.hold || step.spin) {
    const altitude = abs(now.altitude - gate.altitude);
    const fit = distance(now, gate) < step.r && altitude < 2.65 &&
      abs(now.speed) < (step.alt ? 2.2 : run.id === 'glide' ? .81 : .39);
    const ready = run.id === 'brake' ? run.highest >= 30 / 3.6 && run.braked :
      run.id === 'slalom' ? run.braked && abs(angle(run.heading-now.heading))<.34 :
      run.id === 'reverse' ? run.highest >= 2.7 && abs(angle(run.heading - now.heading)) < .34 :
      run.id === 'glide' ? run.highest >= 24 / 3.6 && run.gliding >= .44 : true;
    if (step.spin) {
      if (fit) run.turn += angle(now.heading - prev.heading);
      if (abs(run.turn) < 2 * PI) return;
    } else {
      run.held = fit && ready ? run.held + dt : 0;
      if (run.held < step.hold) return;
    }
    error = max(distance(now, gate) / step.r, altitude / 2.65);
  } else {
    // Interpolate at the gate plane: fast aircraft can traverse several
    // metres in one frame. A nearby pass on the wrong side never scores.
    const a = along(prev), b = along(now);
    if (b < 0) return;
    if (a >= 0 || b - a <= .0001) return finish(s, 'Tor verpasst.');
    const k = -a / (b - a);
    const offset = side(prev) + k * (side(now) - side(prev));
    const up = prev.altitude + k * (now.altitude - prev.altitude) - gate.altitude;
    error = hypot(offset, up) / step.r;
    if (error > 1) return finish(s, 'Am Tor vorbei.');
    if (step.lean && !run.lean) return finish(s, 'Die Schräglage hat gefehlt.');
    const pace = Math.round(3.6 * (prev.speed + k * (now.speed - prev.speed)));
    if (pace < (step.min || 1) || pace > (step.max || 999)) return finish(s, pace + ' km/h · Falsches Tempo.');
  }
  run.quality += 1 - error;
  run.index++;
  if (run.id==='slalom') run.braked=false;
  run.held = 0;
  run.lean = false;
  if (run.index === course.legs.length) finish(s);
}

// The workshop controls affect only the actual vehicle at its service point.
// Kits travel with the player, while upgrades stay on the chassis when sold,
// swapped into storage or parked in the street.
const upgrades = [
  ['engine', 'Antrieb', '+8 % Anzug und +5 % Spitze', 24],
  ['brakes', 'Bremsen', '+10 % Bremskraft', 19],
  ['grip', 'Reifen', 'Mehr Haftung im Regen, weniger Seitendrift', 21],
  ['armor', 'Verstärkung', '10 % weniger Karosserieschaden', 23]
];
const styles = {
  stripe: ['Ohne Folie', 'Rallyeweiss', 'Sonnenpfeil', 'Minzstreifen'],
  wheels: ['Serienfelgen', 'Graphit', 'Kupfer', 'Eisblau'],
  horn: ['Serie', 'Doppelton', 'Hafenruf', 'Spielhalle']
};
function servicePoint(type) {
  return isAir(type) || type === 'boat' ? { ...berths[type], id: 'service-' + type,
    name: type === 'boat' ? 'Service am Steg' : 'Flughafenservice' } : workshop;
}
function available(state, field = false) {
  const v = state.parked;
  if (!v || v.burnUntil!=null || v.underTow || v.impounded || state.interior || state.onTrain || state.onRoof || state.swimming || state.climb || state.jail ||
    state.construction?.operating || state.altitude || abs(state.speed) > 1 || state.journeys?.active) return false;
  if (field) return distance(state, v) <= 5;
  const p = servicePoint(v.rideType);
  return distance(state, p) <= 12 && distance(v, p) <= 12;
}
function upgradeOptions(type) {
  return upgrades.filter(([key]) => key !== 'grip' || road(type) || type === 'bike');
}
const price = (s, base) => Math.ceil(base * (licence(s).level >= 3 ? .8 : licence(s).level >= 1 ? .9 : 1));
function upgradePrice(s, entry) {
  const rank = s.parked[entry[0]] || 0;
  return price(s, entry[3] * (1 + .65 * rank));
}
function stylePrice(state, key, i) {
  return i ? price(state, key === 'horn' ? 6 : 11) : 0;
}

export function serviceVehicle(state, action) {
  const j = state.journeys, v = state.parked;
  if (!j || typeof action !== 'string' || !available(state, action === 'patch')) return false;
  if (action === 'patch') {
    if (!j.kits || !v.damage) return false;
    j.kits--;
    v.damage = max(0, v.damage - 40);
    if (!v.damage) delete v.crush;
    return true;
  }
  if (action === 'kit') {
    const price=shopPrice(state,11);
    if (j.kits >= 5 || state.money < price) return false;
    state.money -= price;
    j.kits++;
    return true;
  }
  const rank = licence(state);
  const upgrade = upgradeOptions(v.rideType).find(([key]) => key === action);
  if (upgrade) {
    const cost = upgradePrice(state, upgrade);
    const before = v[action] || 0;
    if (before >= 2 || before === 1 && rank.level < 2 || state.money < cost) return false;
    state.money -= cost;
    v[action] = before + 1;
    return true;
  }
  const style = /^(stripe|wheels|horn):([0-3])$/.exec(action);
  if (!style) return false;
  const key = style[1], i = Number(style[2]), fee = stylePrice(state, key, i);
  if ((v[key] || 0) === i || state.money < fee ||
    key === 'wheels' && (!road(v.rideType) && v.rideType !== 'bike' || i > 1 && rank.level < 1) ||
    key === 'stripe' && i === 3 && rank.level < 3 || key === 'horn' && v.rideType === 'skate') return false;
  state.money -= fee;
  if (i) v[key] = i;
  else delete v[key];
  return true;
}

function nearestVehicle(s, course) {
  let best, nearest = Infinity;
  for (const car of [s.parked, ...s.fleet]) {
    if (!matches(course.type, car.rideType)) continue;
    const d = distance(s, car);
    if (d < nearest) {
      nearest = d;
      best = { x: car.x, z: car.z, id: car.vehicleId || 'starter', name: types[car.rideType].name };
    }
  }
  return best;
}

export function renderJourneys(tools, tab = 'lessons') {
  const { state: s, body, node, button, line, section, caption, message: tell, changed, done, close, routeButton, panel } = tools;
  const j = s.journeys, v = s.parked, rank = licence(s), format = n => n.toFixed(1) + ' s';
  const tabs = node('div', null, 'phone-tabs');
  for (const [key, name] of [['lessons', 'Prüfungen'], ['licence', 'Ausweis'], ['workshop', 'Werkstatt']]) {
    const tabButton = button(name, () => panel('journeys', key));
    tabButton.setAttribute('aria-pressed', String(tab === key));
    tabs.append(tabButton);
  }
  body.append(tabs, line(rank.name + ' · ' + rank.passed + '/' + courses.length,
    types[v.rideType].name + ' · $' + s.money + ' · ' + j.kits + ' Reparatursätze'));
  if (j.active) {
    const course = find(j.active.id);
    body.append(line(course.title + ' · ' + format(j.active.elapsed), course.text, button('Beenden', () => {
      finish(s, 'Beendet.');
      panel('journeys', tab);
      changed();
    }, 'stop')));
  }
  if (tab === 'workshop') {
    const at = available(s), p = servicePoint(v.rideType);
    const buy = (id, label) => {
      if (!serviceVehicle(s, id)) { tell('Platz, Guthaben oder Freischaltung prüfen.'); return; }
      const scroll = body.scrollTop;
      panel('journeys', 'workshop');
      body.scrollTop = scroll;
      changed(label);
    };
    body.append(line(p.name, at ? 'Werkstatt bereit · Preise mit Lizenzrabatt.' :
      'Mit dem gewählten Fahrzeug vor der Werkstatt anhalten.', routeButton(p)));
    const patch = button('Anwenden', () => buy('patch', 'Reparatursatz verwendet.'));
    patch.disabled = !available(s, true) || !j.kits || !v.damage;
    body.append(line('Schaden ' + Math.ceil(v.damage) + ' %', 'Unterwegs im Stand bis zu 40 Punkte reparieren.', patch));
    const price=shopPrice(s,11);
    const add = button('Kaufen · $'+price, () => {
      if(price!==shopPrice(s,11))return panel('journeys','workshop');
      buy('kit', 'Reparatursatz eingepackt.');
    });
    add.disabled = !at || j.kits >= 5 || s.money < price;
    body.append(line('Ersatzteile'+savingLabel(11,price), j.kits + ' von 5 Reparatursätzen dabei.', add), section('Leistung'));
    for (const option of upgradeOptions(v.rideType)) {
      const [key, title, info] = option;
      const cost = upgradePrice(s, option), level = v[key] || 0;
      const locked = level === 1 && rank.level < 2;
      const control = button(level === 2 ? 'Fertig' : locked ? '3 Prüfungen' : '$' + cost,
        () => buy(key, title + ' eingebaut.'), level === 2 ? 'shield' : 'add');
      control.disabled = !at || level === 2 || locked || s.money < cost;
      body.append(line(title + ' · ' + level + '/2', info + ' pro Stufe.', control));
    }
    for (const [key, title] of [['stripe', 'Folierung'], ['wheels', 'Felgen'], ['horn', 'Hupe']]) {
      if (key === 'wheels' && !road(v.rideType) && v.rideType !== 'bike' || key === 'horn' && v.rideType === 'skate') continue;
      const choices = node('div', null, 'phone-tabs');
      styles[key].forEach((label, i) => {
        const active = (v[key] || 0) === i, cost = stylePrice(s, key, i);
        const need = key === 'stripe' && i === 3 ? 6 : key === 'wheels' && i > 1 ? 1 : 0;
        const locked = need > rank.passed;
        const b = button(label + (active ? ' ✓' : locked ? ' · ' + need + ' Prüf.' : cost ? ' · $' + cost : ''),
          () => buy(key + ':' + i, label + ' gewählt.'));
        b.setAttribute('aria-pressed', String(active));
        b.disabled = active || !at || locked || cost > s.money;
        choices.append(b);
      });
      body.append(section(title), choices);
    }
    body.append(caption('Umbauten bleiben beim Fahrzeug. Ein Reparatursatz passt zu jedem Fahrzeug.'));
  } else if (tab === 'licence') {
    body.append(line('Unfallfrei · ' + Math.floor(j.clean) + ' / 750 m',
      (j.metres / 1000).toFixed(2) + ' km gefahren · ' + j.runs + ' Sicherheitsprämien. Nur vorwärts auf der Strasse ohne Fahndung.'),
      section('Freischaltungen'));
    for (const tier of tiers) body.append(line(tier.name + (rank.passed >= tier.at ? ' ✓' : ' · ab ' + tier.at), tier.benefit));
    body.append(section('Bestzeiten'));
    for (const course of courses) {
      const best = j.best[course.id];
      body.append(line(course.title, best ? badges[best.medal] + ' · ' + format(best.seconds) + ' · ' + best.wins + '×' :
        'Offen · Gold bis ' + format(course.time[0])));
    }
  } else {
    if (j.result) body.append(caption(j.result));
    body.append(caption('Auf freier Strecke anhalten und starten. Gold markiert das nächste Tor, Türkis das übernächste. Die Zeit läuft erst beim Losfahren. Für Gold zählen Zeit und Präzision.'));
    let group = '';
    for (const course of courses) {
      if (group !== course.type) body.append(section(labels[group = course.type]));
      const record = j.best[course.id], eligible = matches(course.type, v.rideType) && s.inCar;
      const car = eligible ? null : nearestVehicle(s, course);
      const control = car ? routeButton(car, 'Fahrzeug') : button('Start', () => {
        const issue = prerequisite(s, course);
        if (issue) return tell(issue);
        if (startJourney(s, course.id)) { close(); done(); }
      }, 'flag', 'gold');
      control.disabled = !!j.active;
      body.append(line(course.title + (record ? ' · ' + badges[record.medal] : ''), course.text, control));
    }
  }
}
