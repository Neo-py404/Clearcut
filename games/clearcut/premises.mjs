import {metroStop,metroRoom,metroExit} from './metro.mjs';
import { marketFixtures } from './underpass.mjs';
import { branchAt } from './bank-branches.mjs';
import { buildingFor, interiorFor, APARTMENT_IDS, HOME_ID } from './map.mjs';
import { drainMouths, drainWidth, drainDepth, fitDrains } from './underworks.mjs';

// Keep street identifiers stable. A floor and door are additional save data.
export const sites = Object.freeze({
  clinic: 'b:-2:0:0', bank: 'b:0:0:3', museum: 'b:0:-2:1',
  night: 'b:-3:-7:3', jail: 'b:-1:-1:1'
});
const functions = Object.fromEntries(Object.entries(sites).map(([kind, id]) => [id, kind]));
export const portals = [
  { id: 'cave', name: 'Kristallhöhle', x: 318, z: 676 },
  { id: 'mine', name: 'Alte Kupfermine', x: 685, z: 104 },
  ...drainMouths
];

// Art, proximity tests and blockers share the same placements.
export const fieldPoints = {
  cave: [[-2.7,-3.5,'Tiefer Ton'],[3.2,4.7,'Heller Ton'],[-2.4,8.1,'Echo der Insel']],
  mine: [[2.7,-5.8,'Schichtbuch'],[-2.8,0.9,'Vermisste Laterne'],[1.7,8.2,'Kupfermedaille']],
  sewer: [[-2.6,-4.2,'Ventil West'],[2.9,0,'Ventil Mitte'],[-2.8,4.1,'Ventil Ost']]
};
export function streetExit(id,unit) {
  if(metroStop(id))return metroExit(metroStop(id));
  if(id===sites.bank && unit==='service'){
    const b=buildingFor(id);
    return {x:b.x-b.w/2-1,z:b.z,normalX:-1,normalZ:0};
  }
  const gate = portals.find(p => p.id === id);
  return gate ? { ...gate, normalX: 0, normalZ: -1 } : buildingFor(id)?.door;
}

export function towerFloors(building) {
  if (!building || functions[building.id]) return 0;
  if (building.kind !== 'apartments' && !(building.kind === 'office' && building.h >= 10)) return 0;
  return Math.min(32, Math.max(2, Math.floor((building.h - 1) / 3)));
}

export function entranceUnit(id) {
  return functions[id] || (towerFloors(buildingFor(id)) ? 'lobby' : '');
}

export const hospitalWing=id=>id===sites.clinic||id==='b:6:-5:0'||id==='b:licht:-10:-1:0';
const wards = ['ward-hall','ward-xray','ward-care','ward-rehab','ward-cafe'];
const wings = [
  ['Radiologie',-5], ['Bettenstation',-1.65], ['Physiotherapie',1.65], ['Cafeteria',5]
];
const wingColors=[0x527d9e,0x479380,0xc57945,0xac5876];
export function roofLanding(b){
  if(!towerFloors(b)||b.h<15||b.roof==='gable')return null;
  return {x:b.x-b.w*.31,z:b.z+b.d/2-1.32,heading:0};
}

export function validUnit(id, unit) {
  if(metroStop(id))return 'metro';
  if (!id || typeof unit !== 'string') return '';
  if (hospitalWing(id)&&wards.includes(unit)) return unit;
  if (id === 'sewer' && unit === 'tunnel') return unit;
  if (portals.some(p => p.id === id)) return id;
  if ((unit === 'cell' || unit==='tunnel') && id === sites.jail) return unit;
  if ((unit === 'vault' || unit==='service') && id === sites.bank) return unit;
  if (functions[id]) return unit === functions[id] ? unit : '';
  const floors = towerFloors(buildingFor(id));
  if (!floors) return '';
  if (unit === 'lobby') return unit;
  const match = /^(?:stairs:([1-9]\d?)|suite:([1-9]\d?):[1-3])$/.exec(unit);
  return match && Number(match[1] || match[2]) <= floors ? unit : '';
}

export function myRoom(state) {
  return state.apartments?.includes(state.interior) && (!state.unit || state.unit === 'suite:1:1');
}

// The prop and the positional sound follow the same two short pulses.
export function deskPhone(table) {
  return {x:table.x+.371,z:table.z+.079};
}
export function missedCallPulse(s) {
  if(s.film?.scene!=='ward'||s.interior!==HOME_ID||s.unit!=='suite:1:1'||
    s.film.talking||s.handsetOpen||s.storyClip||s.talkTarget||s.defeat)return 0;
  const t=(s.time-(s.film.since||0)-3.8)%13;
  if(t<0)return 0;
  return t<.32?1:t>=.54&&t<.86?2:0;
}

// Both the small cover detail and the interaction follow the original built-in shelf.
export function bookShelf(room) {
  if (room?.id !== HOME_ID || room.unit !== 'suite:1:1') return null;
  return room.fixtures.find(f => f.kind === 'shelf' && !f.id?.startsWith('own:'));
}

const layouts = new Map();
const rooms = {
  clinic: ['Spital Westkai · Zimmer 307', 13, 12, 0xa6cbc6, 0x8ea6ab],
  bank: ['Stadtbank · Schalterhalle', 18, 14, 0x436c75, 0x7e958c],
  vault: ['Stadtbank · Tresor', 12, 13, 0x384558, 0x607789],
  service: ['Stadtbank · Personalgang', 6.4, 17.8, 0x314354, 0x66878b],
  museum: ['Inselmuseum · Spuren der Flut', 19, 16, 0x4e5268, 0x8f7562],
  night: ['Nachtmarkt · Unter den Gleisen', 16, 13, 0x4c4168, 0x413857],
  jail: ['Justizanstalt · Besuchsraum', 16, 13, 0x697e84, 0x757b78],
  cell: ['Justizanstalt · Trakt B', 17, 14, 0x54646c, 0x717777],
  tunnel: ['Kanalnetz · Westkai', drainWidth, drainDepth, 0x1a2933, 0x334849],
  cave: ['Kristallhöhle · Die Orgel', 24, 21, 0x3c4257, 0x3f4861],
  mine: ['Alte Kupfermine · Schacht 9', 22, 23, 0x5c4852, 0x594541],
  sewer: ['Unter dem Markt · Pumpwerk', 13, 28, 0x3d5364, 0x596456],
  outfall: ['Hafensiel · Pumpwerk', 13, 28, 0x3d5364, 0x596456]
};
function setRoom(id, unit, kind, data) {
  const [name, w, d, wallColor, floorColor] = data;
  const b = buildingFor(id);
  const room = { id, unit, version: unit, name, kind, district: b?.district ?? 'caves', w, d, wallColor, floorColor,
    noDoor: ['cell','tunnel','cave','mine','sewer','outfall','bank','vault','night'].includes(kind),
    fixtures: [], seats: [], spawn: { x: 0, z: -d / 2 + 2.15, heading: 0 }, exit: { x: 0, z: -d / 2 + 0.8 } };
  function item(kind, x, z, w, d, h, color, tag) {
    const obj = { id: id + '/' + unit + '/' + room.fixtures.length, kind, x, z, w, d, h, color, tag };
    room.fixtures.push(obj);
    if (kind === 'chair' || kind === 'sofa') room.seats.push(obj);
  }
  if (kind === 'ward-hall') {
    for (const [i,[name,x]] of wings.entries())item('wing-door',x,d/2-.22,2,.28,2.52,wingColors[i],name);
    for (const s of [-1,1]) {
      item('sofa',s*6.77,-1.4,1.1,3.3,.77,0x397988);
      item('planter',s*6.72,1.67,.82,.82,.84,0x3c675d);
    }
    item('desk',-4.4,-3.67,3.42,.87,.95,0x3b9792);
  } else if (kind === 'ward-xray') {
    item('scanner',0,3.15,3.53,1.33,3.28,0x789eb0);
    item('bed',0,1.15,1.19,3.4,.92,0xbadfe6);
    item('desk',-4,1.3,2.35,.95,.96,0x4f7d8a);
    item('chair',-4,-.17,.78,.78,.52,0x466879);
  } else if (kind === 'ward-care') {
    for (const side of [-1,1])for(const z of [-2.57,2.63]){
      item('bed',side*3.89,z,1.8,3.19,.91,0xbddad2);
      item('desk',side*2.35,z+.78,.89,.73,.96,0x489683);
    }
  } else if (kind === 'ward-rehab') {
    for (const x of [-3,3]) {
      item('bars-physio',x,1.02,1.58,4,1.13,0x26505d);
      item('chair',x,-2.66,.83,.7,.58,0xd0744a);
    }
  } else if(kind==='ward-cafe'){
    item('desk',0,3.86,6.1,1.36,1.02,0xaa694c);
    for (const x of [-3.5,3.5]) {
      item('table',x,-1,1.84,1.33,.85,0xd7aa67);
      for (const s of [-1,1])item('chair',x,-1+s*1.39,.88,.76,.58,0xa04f57);
    }
  } else if (kind === 'clinic') {
    item('bed', 2.15, 2.65, 1.95, 3.55, 0.75, 0xcbdad6, 'hospital');
    item('desk', -2.05, 2.28, 2.15, 1, 0.88, 0x539295, 'flowers');
    item('shelf', -5.78, -2.4, 0.85, 2, 1.92, 0x507e83);
    item('table', 4.64, 3.42, 0.94, 0.82, 0.8, 0x538e90, 'ecg');
    item('chair', -3.74, 4.2, 0.75, 0.8, 0.5, 0x447879);
    item('sofa', 5.34, -2.3, 1.2, 2.25, 0.62, 0x4f9691);
  } else if (kind === 'bank') {
    // The centre aisle leads directly from Juri to the round strongroom door.
    item('gate',0,5.98,4.08,.95,3.5,0x1f3946,'vault-gate');
    item('door',-8.79,-1.25,.24,2.38,2.65,0x147666,'staff');
    for (const side of [-1,1]) {
      item('desk',side*3.72,2.5,4.46,1.12,1.04,0x2d5556,'teller');
      item('shelf',side*3.79,6.1,3.1,.8,2.1,0x536975,'lockers');
      if(side>0) item('desk', side * 7.21, -1.3, 1.5, 4.2, 1.13, 0x8e6346, 'writing');
      item('pillar', side * 5.22, 4.7, 0.81, 0.81, 2.5, 0xe1ccb3);
      item('planter', side * 5.22, -4.8, 1.02, 1.02, 0.7, 0x66594f);
    }
  } else if (kind === 'service') {
    for (const side of [-1,1]) {
      item('shelf',side*2.59,side*4.26,.84,4.28,2.24,0x41606e,'staff-lockers');
      item('box',side*2.1,-side*3.12,1.73,1.62,1.26,0xa47252,'staff-box');
      item('box',side*2.47,-side*4.73,.95,1.38,.86,0xbe9066,'staff-box');
    }
  } else if (kind === 'vault') {
    item('table',1.31,-1.75,1.15,1,.91,0x394659,'money');
    item('table',-1.31,1.18,1.15,1,.91,0x394659,'money');
    item('table',0,4.5,3.4,1.45,.91,0x394659,'money');
    for(const side of [-1,1]) {
      item('locker',side*5.24,.5,1.26,10.75,2.7,0x263948);
      item('box',side*3.87,4.92,1.25,1.48,.98,0x987952);
    }
  } else if (kind === 'night') {
    marketFixtures(item);
  } else if (kind === 'museum') {
    for (const [n, x, z] of [[1,-5,-3],[2,5,-3],[3,-5,3],[4,5,3],[5,0,5.6]]) {
      item('plinth', x, z, 2.42, 1.74, 0.9, 0xe7c39c, 'exhibit' + n);
    }
    item('sofa', -1.5, 0, 2, 0.9, 0.63, 0x85535f);
  } else if (kind === 'cell') {
    for (const x of [-6.8, -4.6, 6.8]) item('bed', x, 4.94, 1.76, 3.3, 0.67, 0x6f888e);
    item('table', -4.76, -0.35, 2.7, 1.28, 0.85, 0xa78869);
    item('chair', -4.7, -1.5, 0.7, 0.7, 0.5, 0x708b95);
    item('shelf', 7.87, -1.15, 0.8, 3.8, 1.65, 0x567680,'laundry');
    item('shelf',-5.1,-6.45,2.61,.68,1.96,0x79544c,'prison-books');
    item('desk',5.15,-6.45,3.12,.78,.86,0x389082,'prison-soup');
    item('bars', 0, 6.26, 5.85, 0.16, 2.44, 0x2c3746, 'gate');
    room.spawn.z = -1.5;
  } else if (kind==='tunnel') {
    fitDrains(room,item);
  } else if (kind === 'jail') {
    item('desk', -1.4, 2.5, 9.8, 1.05, 1.1, 0x8195a1);
    for (const x of [-3, 3]) item('sofa', x, -2.85, 2.5, 1, 0.64, 0x907262);
  } else if (kind === 'lobby') {
    const branch=branchAt(id);
    if(branch){
      room.branch=branch;
      room.floorColor=branch.floor;
      room.wallColor=branch.wall;
      item('strongbox',-3.4,5.9,2.9,1.1,3.43,branch.trim,'branch');
    }
    item('lift',0,6.03,2.8,.45,2.47,0x47616d,'lift');
    item('desk', -3.4, 1.7, 4.75, 1.34, 1.02, branch?.floor??0x956847, 'reception');
    item('sofa', -5.2, -2.48, 3.08, 1.23, 0.72, 0x5a7b83);
    item('planter', 6.7, -3.5, 1, 1, 0.63, 0x4d7b66);
    item('steps', 4.62, 4.35, 3.9, 3.19, 1.95, 0x918477, 'steps');
    item('shelf', -5.97, 5.36, 2.73, 0.41, 1.67, 0x435567, 'lockers');
  } else if (kind === 'stairs') {
    item('lift',0,6.55,2.8,.45,2.47,0x47616d,'lift');
    item('steps', 5.92, 3.41, 3.3, 4.48, 2.11, 0x847063, 'steps');
    item('rail', 5.92, -3.5, 3.3, 4, 0.95, 0x303e50, 'return');
    for (let i = -1; i <= 1; i++) item('door', -7.75, i * 4.3, 0.23, 1.9, 2.35, 0x855538, 'suite' + (i + 2));
    room.spawn = { x: 1.5, z: 0, heading: -Math.PI / 2 };
  } else if (kind === 'sewer' || kind === 'outfall') {
    for (let k = 0; k < 5; k++) {
      const z = k * 4 - 7;
      item('grate', k % 2 ? -3.77 : 3.77, z, 5.35, 0.58, 1.57, 0x786957);
    }
  } else if (kind === 'cave' || kind === 'mine') {
    for (let i = 0; i < 16; i++) {
      const x = (i % 2 ? 1 : -1) * (5 + (i * 7) % 4), z = Math.floor(i / 2) * 2.5 - 8;
      item('rock', x, z, 2.6, 1.8, 1.3 + i % 3 * 0.46, i % 2 ? 0x53566f : 0x483f4f, 'stone');
    }
  }
  const pickups=fieldPoints[kind==='outfall'?'sewer':kind];
  pickups?.forEach(([x,z],index)=>{
    item('artifact',x,z,1.06,.88,kind==='cave'?1.8:1.14,0x353851,'find'+index);
  });
  return room;
}

function layout(id, unit) {
  if (wards.includes(unit)) {
    const n=wards.indexOf(unit)-1;
    return setRoom(id,unit,unit,[n<0?'Spital · Empfang':'Spital · '+wings[n][0],n<0?15:12,12,
      [0xa4cbc4,0x98b9cc,0xa5caba,0xe8c59e,0xd7ada2][n+1],0x8a969d]);
  }
  if (rooms[unit]) return setRoom(id, unit, unit, rooms[unit]);
  const b = buildingFor(id);
  if (!b) return null;
  const [, level, index] = unit.split(':');
  if (unit === 'lobby') return setRoom(id, unit, 'lobby', [b.name + ' · Empfang',16,13,0xd9b9a0,0x88705b]);
  if (unit.startsWith('stairs:')) return setRoom(id, unit, 'stairs',
    [b.name + ' · Etage ' + level + '/' + towerFloors(b),16,14,0xdac6a9,0x726753]);
  if (unit.startsWith('suite:')) {
    const ownable = APARTMENT_IDS.includes(id) && unit === 'suite:1:1';
    const base = interiorFor(id);
    const variation = Number(level) * 3 + Number(index);
    const type = b.kind === 'office' ? 'Büro' : 'Wohnung';
    const title = b.name + ' · ' + type + ' ' + level + '0' + index;
    const flip = ownable || variation % 2 ? 1 : -1;
    const fixtures = ownable ? base.fixtures : base.fixtures.map((o, i) => ({
      ...o, x: flip * o.x, color: i % 2 ? o.color : [0xb48060,0x538386,0x7b708c,0xa0727f][(i + variation) % 4]
    }));
    const furnishing=id===HOME_ID&&ownable ? fixtures.concat({
      id:'flat:charger',kind:'charger',x:fixtures.find(f=>f.kind==='table').x-.88,z:2.26,w:.57,d:.57,h:.64,color:0xc68453
    }) : fixtures;
    return { ...base, unit, version: unit, name: title, fixtures:furnishing,
      seats: fixtures.filter(f => f.kind === 'sofa' || f.kind === 'chair'),
      wallColor: [0xa0b0aa, 0x96768a, 0xb79577, 0x83a5b2][variation % 4] };
  }
  return null;
}

// A bounded cache avoids allocating all storeys when the map is opened.
export function roomLayout(id, unit = '') {
  if(metroStop(id))return metroRoom(id);
  if (!unit) return interiorFor(id);
  const key = id + '/' + unit;
  if (!layouts.has(key)) {
    if (!validUnit(id, unit)) return interiorFor(id);
    if (layouts.size >= 12) layouts.delete(layouts.keys().next().value);
    layouts.set(key, layout(id, unit));
  }
  return layouts.get(key);
}

export function placeInside(state, id, unit, position) {
  const room = roomLayout(id, unit);
  if (!room) return false;
  Object.assign(state, { interior: id, unit, speed: 0, jumpAge: 0, jumpY: 0, heading: 0,
    seat: null, climb: null, onRoof: null, inCar: false, altitude: 0, aiming: false,
    swimming: false, vehicleClaim: null, roomCache: null, disturbance: null,
    doorAnimation: { id, at: state.time, entering: true } }, position || room.spawn);
  return true;
}

const near = (s, x, z, r) => Math.hypot(s.x - x, s.z - z) <= r;
export function rideLift(state,level) {
  const room=roomLayout(state.interior,state.unit);
  if (!Number.isInteger(level) || level<0 || level>towerFloors(buildingFor(state.interior)) ||
      state.seat || state.inCar || state.jail || floorAction(state,room)?.id!=='lift') return false;
  const unit=level?'stairs:'+level:'lobby';
  if (unit===state.unit) return false;
  return placeInside(state,state.interior,unit,{x:0,z:roomLayout(state.interior,unit).d/2-2.17,heading:Math.PI});
}

// The cabin is transient. A save made in transit stays at the departure door.
export function beginLift(s,level){
  if(s.liftTrip||s.seat||s.jail||s.inCar||s.plunge||s.jumpAge||s.arrest||s.emergency)return false;
  const b=buildingFor(s.interior||s.onRoof), roof=roofLanding(b);
  const top=towerFloors(b);
  if(!top||level==='roof'&&!roof||level!=='roof'&&(!Number.isInteger(level)||level<0||level>top))return false;
  if(s.onRoof){
    if(!roof||!near(s,roof.x,roof.z,2.7))return false;
  }else if(floorAction(s,roomLayout(s.interior,s.unit))?.id!=='lift')return false;
  const from=s.onRoof?top+1:Number(s.unit.split(':')[1])||0;
  const to=level==='roof'?top+1:level;
  if(from===to)return false;
  s.liftTrip={id:b.id,from,to,level,at:s.time,duration:1.65+Math.sqrt(Math.abs(to-from))*.39};
  s.speed=0;
  s.aiming=s.scoped=false;
  s.talkTarget=null;
  return true;
}

export function advanceLift(s,dt){
  const ride=s.liftTrip;
  s.time+=dt;
  if(s.time-ride.at<ride.duration)return;
  s.liftTrip=null;
  const {id,level}=ride;
  if((s.interior||s.onRoof)!==id)return;
  if(level==='roof'){
    Object.assign(s,roofLanding(buildingFor(id)),{interior:null,unit:'',onRoof:id,
      doorAnimation:null,roomCache:null,disturbance:null,speed:0,vehicleClaim:null});
  }else{
    const unit=level?'stairs:'+level:'lobby';
    placeInside(s,id,unit,{x:0,z:roomLayout(id,unit).d/2-2.17,heading:Math.PI});
  }
}
function go(label, detail, to, x, z, position) {
  return { id: 'visit:' + to, label, detail, to, x, z, position };
}
export function floorAction(state, room) {
  if (!room) return null;
  if(hospitalWing(room.id)){
    const i=wards.indexOf(room.unit);
    const x=room.id==='b:6:-5:0'?2.46:0;
    if(i===-1&&(!state.unit||state.unit==='lobby'||state.unit==='clinic')&&near(state,x,room.d/2-.62,1.94))
      return go('Zum Empfang','Spital · vier Abteilungen',wards[0],x,room.d/2-.62);
    if(i===0){
      if(state.z>room.d/2-3.05){
        const j=wings.findIndex(([,x])=>Math.abs(state.x-x)<=1.65);
        if(j!==-1)return go(wings[j][0],'Abteilung betreten',wards[j+1],wings[j][1],room.d/2-.48);
      }
      if(near(state,room.exit.x,room.exit.z,2.4))return go('Zurück','Hauptgebäude',entranceUnit(room.id),0,room.exit.z);
    }
    if(i>0&&near(state,room.exit.x,room.exit.z,2.4))return go('Zum Empfang','Abteilung verlassen',wards[0],0,room.exit.z,{x:wings[i-1][1],z:3.4,heading:Math.PI});
    if(i>0&&near(state,0,i===1?-1:1.6,1.85)){
      const label=['Röntgenbild ansehen','Verband wechseln','Knie trainieren','Tagesmenü · $6'][i-1];
      return {id:'ward-service',label,detail:room.name,x:0,z:i===1?-1:1.6};
    }
  }
  if (!state.unit) return null;
  const b = buildingFor(room.id);
  const unit = state.unit;
  if ((unit === 'lobby' || unit.startsWith('stairs:')) && near(state,0,room.d/2-.8,2.45)) {
    return {id:'lift',label:'Etage wählen',detail:'Aufzug · '+towerFloors(b)+' Etagen',x:0,z:room.d/2-.8};
  }
  if (unit === 'lobby') {
    if (near(state, 4.62, 2.06, 2.9)) return go('Treppe hoch', '1. Etage', 'stairs:1', 4.62, 2.06);
    if (near(state, -3.4, 0.56, 2.7)) {
      return state.apartments.includes(room.id) ? go('Zu mir', 'Wohnung 101', 'suite:1:1', -3.4, 1) :
        go('Zum Treppenhaus', 'Empfang · ' + towerFloors(b) + ' Etagen', 'stairs:1', -3.4, 1);
    }
  }
  if (unit.startsWith('stairs:')) {
    const n = Number(unit.slice(7));
    if (state.x < -4.38) {
      const apt = state.z < -2.15 ? 1 : state.z > 2.15 ? 3 : 2;
      return go('Tür ' + n + '0' + apt + ' öffnen', b.kind === 'office' ? 'Büro' : 'Wohnung', 'suite:' + n + ':' + apt, -7.5, (apt - 2) * 4.3);
    }
    if (near(state, 4, 2.8, 3.2) && state.z >= 0 && n < towerFloors(b)) return go('Etage ' + (n + 1), 'Treppe hoch', 'stairs:' + (n + 1), 4, 2.8);
    if (near(state, 4, -2.8, 3.2) && state.z < 0) return go(n === 1 ? 'Zum Empfang' : 'Etage ' + (n - 1), 'Treppe runter', n === 1 ? 'lobby' : 'stairs:' + (n - 1), 4, -2.8);
    if (near(state, room.exit.x, room.exit.z, 2.4)) return go('Zum Empfang', 'Erdgeschoss', 'lobby', 0, room.exit.z);
  }
  if (unit.startsWith('suite:') && near(state, room.exit.x, room.exit.z, 2.4)) {
    const [, level, door] = unit.split(':');
    return go('Treppenhaus', 'Etage ' + level, 'stairs:' + level, 0, room.exit.z, { x: -4, z: (Number(door) - 2) * 4.3, heading: Math.PI / 2 });
  }
  return null;
}
