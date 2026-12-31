// Markings, navigation and the towing crew share the same parking spaces.
// The road graph owns the centre line. Only the wider streets have kerb space.
import { BLOCK, busStops, cityRoadWidth, isRoad, isCityFringe, districtFor } from './map.mjs';
import { jumpLanes } from './handling.mjs';
import { depart, driveTo } from './dispatch.mjs';
import { distance, clamp } from './habitat.mjs';
import { depots, starter, homeGarage, types, usesFuel, footprintFree, vehicleClear, hitchPosition } from './fleet.mjs';

const byBlock = new Map();
let spaces;
const grace = 30;
const keyOf = v => v.vehicleId ?? 'starter';
const sameCity = (a,b) => (a.x < -470) === (b.x < -470);
const yards=[
  {x:43,z:5.2,name:'Abschlepphof Westkai'}, {x:-677,z:54.94,name:'Abschlepphof Lichtbrück'},
  {x:-823,z:-185.06,name:'Abschlepphof Lichtbrück Nord'}, {x:-785.06,z:223,name:'Abschlepphof Lichtbrück Süd'},
  {x:-197,z:-185.2,name:'Abschlepphof Nordwest'}, {x:257,z:-185.2,name:'Abschlepphof Nordost'},
  {x:-137,z:354.8,name:'Abschlepphof Südwest'}, {x:343,z:354.8,name:'Abschlepphof Südost'}
];
const yard = v => yards.reduce((best,p)=>sameCity(v,p)&&(!best||distance(v,p)<distance(v,best))?p:best,null);
const releaseFee = 25;

export function parkingSpaces() {
  if (spaces) return spaces;
  spaces = [];
  const keepClear = [...busStops, ...jumpLanes, ...depots, starter()];
  for (let cx = -16; cx <= 6; cx++) for (let cz = -6; cz <= 6; cz++) {
    if (cx > -9 && cx < -4 || isCityFringe(cx,cz) || ['airfield','base','park','beach'].includes(districtFor(cx,cz))) continue;
    const block = [];
    for (const horizontal of [true,false]) {
      const width = cityRoadWidth(cx,cz,horizontal);
      if (width < 12) continue;
      const seed = (cx + 20) * 13 + (cz + 10) * 7 + (horizontal ? 1 : 0);
      if (cx <= -9 && seed % 2 !== 0) continue;
      for (const flip of [1,-1]) {
        const side = (seed % 2 ? 1 : -1) * flip;
        const edge = (width/2 - (cx <= -9 ? .94 : 1.3)) * side;
        const along = seed % 4 < 2 ? 17 : 43;
        const x = cx * BLOCK + (horizontal ? along : edge), z = cz * BLOCK + (horizontal ? edge : along);
        const heading = horizontal ? side * Math.PI/2 : side < 0 ? 0 : Math.PI;
        const spot = { x, z, heading, horizontal, id: 'parking-' + cx + '-' + cz + (horizontal ? '-h' : '-v') };
        if (!isRoad(x,z) || keepClear.some(p=>distance(p,spot)<8.7)) continue;
        const label = (cx <= -9 ? 'L' : 'W') + (spaces.length+1);
        Object.assign(spot, {label, name:'Parkplatz ' + label, alias:'Parkieren Parken Parking Abschleppdienst'});
        block.push(spot);
        spaces.push(spot);
        // Longer Westkai boulevards have a second pocket at the far end.
        if (width>=13 && seed%3!==0) {
          const second={...spot,id:spot.id+'-b',x:horizontal?cx*BLOCK+BLOCK-along:x,z:horizontal?z:cz*BLOCK+BLOCK-along};
          if (isRoad(second.x,second.z) && !keepClear.some(p=>distance(p,second)<8.7)) {
            second.label='W'+(spaces.length+1);
            second.name='Parkplatz '+second.label;
            block.push(second);
            spaces.push(second);
          }
        }
        break;
      }
    }
    if (block.length) byBlock.set(cx + '/' + cz,block);
  }
  for(const bay of spaces)if(distance(bay,yard(bay))<1){
    bay.yard=yard(bay).name;
    bay.alias+=' '+bay.yard+' Sicherstellung Auslösen';
    bay.name+=' · '+bay.yard;
  }
  return spaces;
}

export function drawParking(g,cx,cz,detail) {
  if (!detail) return;
  parkingSpaces();
  for (const {x,z,horizontal,yard} of byBlock.get(cx + '/' + cz) || []) {
    const stripe=(a,b,w,d,y,colour) => g.floor(x + a,y,z + b,w,d,colour);
    const frame=(a,b,w,d) => horizontal
      ? stripe(a,b,w,d,.054,yard?0xffb154:0xdce9db) : stripe(b,a,d,w,.054,yard?0xffb154:0xdce9db);
    // A dark inset interrupts the cycle stripe, avoiding arrows through the P.
    stripe(0,0,horizontal?8.9:2.39,horizontal?2.39:8.9,.047,0x334456);
    for (const i of [-1,1]) {
      frame(i*3.84,0,.13,2.43);
      for (const j of [-1,1]) frame(i*3.36,j*1.15,.88,.13);
    }
    stripe(0,0,1.87,1.87,.053,yard?0xbe551c:0x236594);
    if(yard)for(const sign of [-1,1])for(let i=0;i<5;i++)frame(sign*(1.33+.52*i),0,.21,1.86);
    const letter=(a,b,w,d) => stripe(a,b,w,d,.066,0xf6f4de);
    letter(-.32,0,.22,1.28);
    letter(.13,-.53,.68,.22);
    letter(.13,.05,.68,.22);
    letter(.36,-.24,.22,.36);
  }
}

export function inParkingSpace(v) {
  return parkingSpaces().find(p=>Math.abs(v.x-p.x)<(p.horizontal?2.9:1.45) &&
    Math.abs(v.z-p.z)<(p.horizontal?1.45:2.9));
}

const legal = v => !!inParkingSpace(v) || distance(v,homeGarage)<5.7 || distance(v,{x:-20,z:28})<11 ||
  distance(v,starter())<3.4 || depots.some(p=>distance(p,v)<2.8);
function urban(v) {
  const {x,z}=v;
  if ((x < -253 || x>420) && (x < -950 || x> -492) || z < -350 || z > 410) return false;
  const cx=Math.floor(x/BLOCK), cz=Math.floor(z/BLOCK);
  return !isCityFringe(cx,cz) && (isRoad(x,z) ||
    Math.abs(x-Math.round(x/BLOCK)*BLOCK)<10 && cityRoadWidth(Math.round(x/BLOCK),cz,false)>0 ||
    Math.abs(z-Math.round(z/BLOCK)*BLOCK)<10 && cityRoadWidth(cx,Math.round(z/BLOCK),true)>0);
}
function canTow(s,v) {
  return v && usesFuel(v.rideType) && !(s.inCar && v === s.parked) && !(v.damage >= 100) &&
    keyOf(v) !== s.towId && !(v===s.parked && s.towId);
}
function getCar(s,id) {
  return keyOf(s.parked)===id ? s.parked : s.fleet.find(v=>v.vehicleId===id);
}
const notify=(s,text)=>s.events.push({type:'notification',text});
export function recordParking(s) {
  const v=s.parked;
  if (!canTow(s,v) || !urban(v) || ['approach','evade','hideout','raid','stand','shelter','home','inver','landing'].includes(s.film?.scene)) return;
  const id=keyOf(v);
  cancelParking(s,id);
  if (legal(v)) return;
  (s.towNotices ??= []).push({id,due:s.time+grace});
  s.saveDue=true;
  notify(s,'Falsch geparkt · 30 s zum Umparken. Suche ein blaues P.');
}
export function cancelParking(s,id) {
  if (s.towNotices?.length) s.towNotices=s.towNotices.filter(n=>n.id!==id);
  if (s.towCrew?.id===id) {
    const v=getCar(s,id);
    if (v) delete v.underTow;
    delete s.towCrew;
  }
  if (s.towReceipt?.id===id) delete s.towReceipt;
}

export function saveParking(s) {
  const data={};
  if (s.towNotices?.length) data.towNotices=s.towNotices.map(({id,due})=>({id,left:clamp(due-s.time,0,grace)}));
  if (s.towReceipt) data.towReceipt=s.towReceipt.id;
  const held=[s.parked,...s.fleet].filter(v=>v?.impounded).map(keyOf);
  if(held.length)data.impounds=held;
  return data;
}
export function restoreParking(s,saved) {
  if(Array.isArray(saved.impounds))for(const id of saved.impounds.slice(0,s.fleet.length+1)){
    const v=typeof id==='string'&&getCar(s,id);
    if(canTow(s,v)&&inParkingSpace(v))v.impounded=releaseFee;
  }
  if (typeof saved.towReceipt==='string') {
    const v=getCar(s,saved.towReceipt), bay=v && inParkingSpace(v);
    if (bay && canTow(s,v)) {
      s.towReceipt={id:keyOf(v),bay};
      v.impounded=releaseFee;
    }
  }
  if (!Array.isArray(saved.towNotices)) return;
  for (const entry of saved.towNotices.slice(0,s.fleet.length+1)) {
    if (typeof entry?.id!=='string'||!Number.isFinite(entry.left)||s.towNotices?.some(n=>n.id===entry.id)) continue;
    const v=getCar(s,entry.id);
    if (!canTow(s,v)||!urban(v)||legal(v)) continue;
    (s.towNotices ??= []).push({id:entry.id,due:s.time+clamp(entry.left,0,grace)});
  }
}

function destination(s,v,traffic) {
  const depot=yard(v);
  return parkingSpaces().filter(b=>sameCity(b,v)).sort((a,b)=>distance(a,depot)-distance(b,depot))
    .find(b=>footprintFree(v.rideType,b.x,b.z,b.heading,s) && vehicleClear(s,v.rideType,b.x,b.z,b.heading,traffic,v) &&
      (s.interior || distance(b,s)>3.5));
}

function callCrew(s,v,traffic) {
  const truck={kind:'car',id:'city-tow',rideType:'truck',paint:0xf8a432,municipal:true};
  const {x,z}=v;
  const nearby=[];
  // Start on a road about a block away. This keeps response times local to
  // each city and never spawns a truck next to the player or the target.
  for (const offset of [-49,49,-34,34,-72,72]) {
    nearby.push({x:x+offset,z:Math.round(z/BLOCK)*BLOCK,heading:-Math.sign(offset)*Math.PI/2},
      {x:Math.round(x/BLOCK)*BLOCK,z:z+offset,heading:offset<0?0:Math.PI});
  }
  const bay=destination(s,v,traffic);
  if (!bay) return;
  nearby.sort((a,b)=>(distance(a,v)+.66*distance(a,bay))-(distance(b,v)+.66*distance(b,bay)));
  for (const p of nearby) {
    if (!isRoad(p.x,p.z)||!sameCity(p,v)||!s.interior && distance(p,s)<26) continue;
    if (!depart(s,truck,p,traffic,.3)) continue;
    s.towCrew={id:keyOf(v),phase:'approach',truck,bay,since:s.time};
    notify(s,'Abschleppdienst unterwegs');
    return;
  }
}
const angle=a=>Math.atan2(Math.sin(a),Math.cos(a));
const pose=v=>({x:v.x,z:v.z,heading:v.heading});
function slide(v,from,to,t) {
  t=clamp(t,0,1);
  const u=t*t*(3-2*t);
  v.x=from.x+(to.x-from.x)*u;
  v.z=from.z+(to.z-from.z)*u;
  v.heading=from.heading+angle(to.heading-from.heading)*u;
}
function dropOff(s,crew,v) {
  const {bay,id}=crew;
  Object.assign(v,pose(bay));
  const wp=s.journal?.waypoint;
  if (wp && (wp.id===id || wp.id==='my-ride' && v===s.parked)) Object.assign(wp,{x:v.x,z:v.z});
  cancelParking(s,id);
  s.towReceipt={id,bay};
  v.impounded=releaseFee;
  crew.truck.route=null;
  crew.truck.towing=false;
  const sign=Math.cos(crew.truck.heading)>0?1:-1;
  const options=parkingSpaces().filter(p=>sameCity(p,bay)&&distance(p,bay)>105&&distance(p,bay)<200);
  const next=options.find(p=>(p.z-bay.z)*sign>40) || options[0];
  if (next) s.departingTow={truck:crew.truck,next,at:s.time};
  notify(s,yard(bay).name+' · '+bay.label+' · $'+releaseFee+' · Karte → Fahrzeuge');
  s.saveDue=true;
}
export function stepParking(s,dt,traffic=[]) {
  const returned=s.departingTow;
  if (returned) {
    const {truck,next,at}=returned;
    if (s.interior || distance(s,truck)>100 || s.time-at>35 || truck.damage>=100 ||
        driveTo(s,truck,next,dt,traffic,12,4)) delete s.departingTow;
  }
  const receipt=s.towReceipt;
  if (receipt) {
    const v=getCar(s,receipt.id);
    if (!canTow(s,v)||distance(v,receipt.bay)>3) delete s.towReceipt;
  }
  const notice=s.towNotices?.[0];
  if (!notice) return;
  const v=getCar(s,notice.id);
  if (!canTow(s,v)||!v.underTow && (legal(v)||!urban(v))) { cancelParking(s,notice.id);return; }
  if (notice.due>s.time) return;
  const crew=s.towCrew;
  if (!crew) {
    if (s.departingTow) return;
    callCrew(s,v,traffic);
    if (!s.towCrew) notice.due=s.time+2;
    return;
  }
  const {truck}=crew, age=s.time-crew.since;
  if (truck.damage>=100) {
    delete v.underTow;
    if (!truck.burnUntil && s.time-truck.wreckAt>6) {
      delete s.towCrew;
      notice.due=s.time+15;
    }
    return;
  }
  // Once unloaded from the streamed city, a frozen traffic queue must not
  // strand a mission vehicle forever. Never relocate a visible rig this way.
  if (age>38 && (s.interior || distance(s,truck)>112 && distance(s,v)>112)) {
    const bay=destination(s,v,traffic);
    if (bay && (s.interior || distance(s,bay)>112)) {crew.bay=bay;dropOff(s,crew,v);return;}
  }
  if (crew.phase==='approach') {
    const near=driveTo(s,truck,v,dt,traffic,13,6.4);
    if (!near || distance(v,truck)>12.5) return;
    const bay=destination(s,v,traffic);
    if (!bay) return;
    const heading=Math.atan2(truck.x-v.x,truck.z-v.z);
    const start=pose(v);
    const next=hitchPosition({...truck,heading},v);
    Object.assign(crew,{phase:'hook',bay,start,heading,next,turn:truck.heading,since:s.time});
    truck.route=null;
    v.underTow=true;
  } else if (crew.phase==='hook') {
    truck.heading=crew.turn+angle(crew.heading-crew.turn)*Math.min(1,age/1.25);
    slide(v,crew.start,crew.next,(age-.85)/1.5);
    if (age<2.35) return;
    truck.towing=true;
    crew.phase='haul';
    crew.since=s.time;
  } else if (crew.phase==='haul') {
    const {bay}=crew;
    // Unload from the middle of the road. Driving into the actual bay
    // would let the truck reserve it against its own trailer.
    const lane=crew.lane ??= bay.horizontal ?
      {x:bay.x,z:Math.round(bay.z/BLOCK)*BLOCK} :
      {x:Math.round(bay.x/BLOCK)*BLOCK,z:bay.z};
    const atBay=driveTo(s,truck,lane,dt,traffic,distance(truck,lane)>24?12:8,1.9);
    const target=hitchPosition(truck,v);
    const u=Math.min(1,dt*11);
    v.x+=(target.x-v.x)*u;v.z+=(target.z-v.z)*u;
    v.heading+=angle(target.heading-v.heading)*u;
    if (!atBay) return;
    if (distance(truck,bay)>13) {
      // A short dead end on a waterfront can be outside the street graph.
      // Re-plan the last few metres from its junction, still collision tested.
      truck.route=null;
      return;
    }
    if (!vehicleClear(s,v.rideType,bay.x,bay.z,bay.heading,traffic,v) ||
        !s.interior && distance(s,bay)<3.5) {
      const other=destination(s,v,traffic);
      if (other) {crew.bay=other;crew.lane=null;truck.route=null;}
      return;
    }
    truck.towing=false;
    crew.phase='unload';crew.start=pose(v);crew.since=s.time;
  } else {
    slide(v,crew.start,crew.bay,age/2.4);
    if (age>=2.4) dropOff(s,crew,v);
  }
  const waypoint=s.journal?.waypoint;
  if (waypoint && (waypoint.id===notice.id || waypoint.id==='my-ride' && v===s.parked)) Object.assign(waypoint,{x:v.x,z:v.z});
}

export function vehicleTitle(s,v,title) {
  const id=keyOf(v);
  if (v.impounded) {
    const bay=inParkingSpace(v);
    return title+' · Abgeschleppt · '+(bay?.name||'Parkplatz')+(bay?.yard?'':' · '+yard(v).name)+' · $'+releaseFee;
  }
  return id===s.towCrew?.id ? title+' · Abschleppdienst' : title;
}

export function parkingLabel(s,en) {
  const first=s.towNotices?.[0];
  if (s.interior || s.onTrain || s.jail || s.arrest || s.emergency || s.defeat || s.aiming) return '';
  if (first) {
    if (s.towCrew?.phase==='approach') return en?'Tow truck coming':'Abschlepper kommt';
    if (s.towCrew) return en?'Towing…':'Wird abgeschleppt …';
    const left=Math.ceil(Math.max(0,first.due-s.time));
    return (en?'Move car · ':'Umparken · ')+left+' s';
  }
  if (s.inCar && Math.abs(s.speed)<5 && usesFuel(s.rideType) && inParkingSpace(s))
    return en?'Park here':'Parkplatz';
  return '';
}
