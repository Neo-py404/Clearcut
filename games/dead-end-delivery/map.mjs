import { WORLD_LIMIT, islandWater, onCountryRoute, hillsideProps, waterways, railFixtures, ruralSurface } from './island.mjs';
import { branchAt } from './bank-branches.mjs';
import { addPines } from './pinewood-sites.mjs';
export { waterways };
import {beachObjects} from './strand.mjs';
import { countryHomes, countryAt, countryAddress, countryBlock, outsideGardens, hamlets } from './outskirts.mjs';
import { lichtAddress, lichtBlock, lichtBuildings, lichtBlocks, lichtDistricts, lichtSurface } from './licht.mjs';
import { alpineProps } from './alpen.mjs';
import { tramPillars } from './licht-routes.mjs';
import { highStreet } from './high-street.mjs';

export const BLOCK = 60;
export const gateX = -221;
export const TILE = 7;
export const HOME_ID = 'b:-1:0:0';
export const APARTMENT_IDS = [HOME_ID, 'b:0:0:1', 'b:1:0:0'];
// Clockwise order of the municipal bus loop. The pads are flat pavement
// markings off the traffic lanes. Both directions use the same boarding area.
export const busStops = [
  ['mitte', 'Sofias Ecke', 7.9, 11, 0.47],
  ['west', 'Westkai', -187.8, -53.5, 0],
  ['strand', 'Muschelstrand', -249, 431, -1.14],
  ['markt', 'Flohmarkt', -150, 367.5, 0],
  ['bahnhof', 'Nordbahnhof', 91, 367.8, 0],
  ['park', 'Seegärten', 267, 367.6, 0],
  ['hang', 'Nordhang', 128, 130, -1.57],
  ['marina', 'Marina Center', 142, 8, 1.27],
  ['sport', 'Dockside Gym', 52, -19, 1.57],
  ['heli', 'Heliplatz', 323, -322, 2.6],
  ['airport', 'Flughafen Süd', 154, -345, 0],
  ['hafen', 'Industriehafen', -170, -366.5, 0],
].map(([id, title, x, z, heading]) => ({ id: 'bus-' + id, kind: 'bus', title, name: 'Bus · ' + title, x, z, heading }));

export function nearestStop(point) {
  let stop, best = Infinity;
  for (const candidate of busStops) {
    const d = (candidate.x - point.x) ** 2 + (candidate.z - point.z) ** 2;
    if (d < best) { stop = candidate; best = d; }
  }
  return stop;
}

export function busTrip(from, to) {
  const start = busStops.indexOf(from), end = busStops.indexOf(to);
  if (start < 0 || end < 0 || start === end) return null;
  const n = busStops.length;
  const direction = (end - start + n) % n <= n / 2 ? 1 : -1;
  let minutes = 0, stops = 0;
  for (let i = start; i !== end;) {
    const a = busStops[i];
    i = (i + direction + n) % n;
    const b = busStops[i];
    minutes += 1 + Math.ceil((Math.abs(a.x - b.x) + Math.abs(a.z - b.z)) / 95);
    stops++;
  }
  return { minutes, stops, via: busStops[(start + direction + n) % n].title };
}
export const berths = {
  plane: { x: 38, z: -390, heading: Math.PI / 2 },
  helicopter: { x: 329, z: -332, heading: 0 },
  boat: { x: -273, z: 440, heading: 0 },
  dock: { x: -268, z: 440, heading: 0 }
};

export const militaryZone = { minX: 370, maxX: 470, minZ: -410, maxZ: -310 };
export function isMilitary(x, z) {
  return x >= militaryZone.minX && x <= militaryZone.maxX && z >= militaryZone.minZ && z <= militaryZone.maxZ;
}

import {outerRunway} from './outer-islands.mjs';
export function isRunway(x, z) {
  return x >= 10 && x <= 350 && Math.abs(z + 390) <= 13 || outerRunway(x,z);
}

export const civicSites = {
  hospital: 'b:-2:0:0', bank: 'b:0:0:3', museum: 'b:0:-2:1',
  nightMarket: 'b:-3:-7:3', justice: 'b:-1:-1:1'
};
const civicNames = {
  hospital: 'Krankenhaus Westkai', bank: 'Stadtbank', museum: 'Inselmuseum',
  nightMarket: 'Nachtmarkt', justice: 'Justizanstalt'
};

export const places = [
  { id: 'pizzeria', name: 'Sofia’s Pizzeria', kind: 'food', x: 8, z: 19 },
  { id: 'delivery', name: 'Haus am Kanal', kind: 'delivery', x: -14, z: 64 },
  { id: 'gym', name: 'Dockside Gym', kind: 'gym', x: 67, z: -22 },
  { id: 'courier', name: 'Kurier am Westkai', kind: 'courier', x: -67, z: 17 },
  { id: 'quay-office', name: 'Hafenbüro am Westkai', kind: 'harbor', x: -67, z: 31 },
  { id: 'lookout', name: 'Aussicht am Nordhang', kind: 'lookout', x: 124, z: 130 },
  { id: 'market', name: 'Markt am Südtor', kind: 'market', x: 23, z: -66 },
  { id: 'harbor', name: 'Lager am Hafen', kind: 'harbor', x: -120, z: -69 },
  { id: 'time-trial', name: 'Remy am Nordring', kind: 'courier', x: 5, z: 116, radius: 9 },
  { id: 'trial-east', name: 'Nordring Ost', kind: 'courier', x: 3, z: 178, hiddenUnlessObjective: true },
  { id: 'trial-west', name: 'Nordring West', kind: 'courier', x: -58, z: 178, hiddenUnlessObjective: true },
  { id: 'trial-finish', name: 'Ziel am Nordring', kind: 'courier', x: -62, z: 120, hiddenUnlessObjective: true },
  { id: 'tea-kiosk', name: 'Imanis Teestand', kind: 'market', x: 67, z: 46 },
  { id: 'lost-camera', name: 'Bank am Kanal', kind: 'lookout', x: 77, z: 68 },
  { id: 'photo-board', name: 'Esras Fotowand', kind: 'market', x: -67, z: -92 },
  { id: 'photo-promenade', name: 'Westpromenade', kind: 'lookout', x: -193, z: -59 },
  { id: 'photo-canal', name: 'Kanalbrücke', kind: 'lookout', x: -15, z: 110 },
  { id: 'photo-hillside', name: 'Treppen am Nordhang', kind: 'lookout', x: 139, z: 133 },
  ...[
    ['home', 'Wohnung am Kai', -43, 7],
    ['garage', 'Werkstatt West', -20, 28],
    ['police', 'Polizeiwache', -42, -54],
    ['garden', 'Garten am Südtor', 22, -42, true],
    ['cafe', 'Café Mokka', 102, 7, true],
    ['mall', 'Marina Center', 151, 10],
    ['airport', 'Flughafen Süd', 152, -338],
    ['military', 'Sperrgebiet Südost', 420, -304],
    ['beach', 'Muschelstrand', -250, 440],
    ['shipyard', 'Alte Werft', -200, 372],
    ['flea-market', 'Flohmarkt', -150, 375, true],
    ['arcade', 'Pixelhalle', -90, 370, true],
    ['cinema', 'Lichtspielhaus', -30, 370],
    ['restaurant', 'Zum Seestern', 27, 370, true],
    ['station', 'Nordbahnhof', 91, 369],
    ['sports', 'Sportplatz', 157, 390, true],
    ['playground', 'Abenteuerspielplatz', 223, 390, true],
    ['park', 'Seerosenpark', 270, 369],
    ['pond', 'Weiher', 270, 386, true],
    ['construction', 'Baustelle Ost', 400, 369, true]
  ].map(([id, name, x, z, hiddenUnlessObjective = false]) => ({ id, name, kind: id, x, z, hiddenUnlessObjective }))
];

export const isWater = islandWater;

export function isLand(x, z) {
  return Math.max(Math.abs(x), Math.abs(z)) < WORLD_LIMIT && !isWater(x, z);
}

// The old rectangular address grid remains the save index. These parcels
// now belong to the wooded coastal and mountain edge of the island.
const fringe = new Set();
for (const [z,columns] of [
  [7,[-3,-2,-1,0,3,4,5,6,7]], [6,[7]], [5,[-5,-4,-3,4,5,6,7]],
  [4,[-5,-4,6,7]], [3,[-5,5,6,7]], [2,[7]], [1,[6,7]], [0,[7]],
  [-1,[5,6,7]], [-2,[6,7]], [-3,[-5,7]], [-4,[-5,7]], [-5,[-5,7]],
  [-6,[-5,-4]], [-7,[-5,-4]]
]) for (const x of columns) fringe.add(x+'/'+z);

export function isCityFringe(cx,cz) {
  return fringe.has(cx+'/'+cz);
}

// Remove complete street segments, including their markings, from the map,
// the route graph, the driving surface and the distant aircraft silhouette.
const gardens = new Set(['3/6','4/6','3/3','3/4','-3/4','-3/5','6/2','6/1',
  '-4/1','-4/2','3/-1','-1/-3','6/-3','6/-4','-1/1','1/7']);
const promenades = new Set(['-1/-2','3/5','3/4','6/2','-3/5','2/-1',
  '-4/2','-3/-4','7/1','5/3','-1/3','0/3','3/3','4/7']);
// Remove all four approaches to the pedestrian squares together. The
// perimeter streets remain through routes for traffic and emergency services.
const squares = new Set();
for (const [x,z] of [
  [-3,5],[-1,5],[1,5],[3,4],[3,5],[5,5],
  [6,2],[6,3],[4,1],[4,3],[5,-1],[4,-1],[3,-1],
  // The old freight alignment is now a chain of walkable courtyards.
  [-3,-4],[-2,-4],[-2,-3],[-1,-3],[1,-4],[2,-4],[2,-3],
  [-3,3],[-2,3],[1,3]
]) {
  squares.add(x+'/'+z);
  gardens.add(x+'/'+z);
  gardens.add(x+'/'+(z-1));
  promenades.add(x+'/'+z);
  promenades.add((x-1)+'/'+z);
}
export function greenJunction(cx,cz) {
  return squares.has(cx+'/'+cz);
}
export function greenLink(cx, cz, horizontal) {
  return (horizontal ? promenades : gardens).has(cx + '/' + cz);
}

// The pavement and the map use the same centre line. Alternating bends
// leave room for planting on the outside of each turn.
export function greenWalk(cx,cz,horizontal) {
  const bend=(cx+cz)%2 ? -2.1 : 2.1;
  const points=Array.from({length:13},(_,i)=>{
    const along=6.5+i*47/12, across=Math.sin(i*Math.PI/6)*bend;
    return {x:cx*BLOCK+(horizontal?along:across),z:cz*BLOCK+(horizontal?across:along)};
  });
  if (greenJunction(cx,cz)) points.unshift({x:cx*BLOCK,z:cz*BLOCK});
  const nx=cx+Number(horizontal), nz=cz+Number(!horizontal);
  if (greenJunction(nx,nz)) points.push({x:nx*BLOCK,z:nz*BLOCK});
  return points;
}

// Two continuous walks weave through all three gardens. The same centre
// lines are drawn in 3D and on the street map.
export function gardenWalk(x,side) {
  const t = x-126;
  return 390+side*(19.9+1.27*Math.sin(t*.096)+.67*Math.sin(t*.2));
}

// Use the same vertices as the paving mesh. The classifier is shared by
// movement, sounds, tyre debris and pedestrian routing. The grid never
// allocates a new walk polyline per pathfinding node.
const linkLines=new Map();
function isOnLink(cx,cz,horizontal,x,z){
  const key=cx*65536+cz*2+Number(horizontal);
  let line=linkLines.get(key);
  if(!line)linkLines.set(key,line=greenWalk(cx,cz,horizontal));
  const u=horizontal?'x':'z',v=horizontal?'z':'x',along=horizontal?x:z;
  for(let i=1;i<line.length;i++){
    const a=line[i-1],b=line[i];
    if(b[u]<along)continue;
    const t=(along-a[u])/(b[u]-a[u]);
    return t>=0&&Math.abs((horizontal?z:x)-a[v]-(b[v]-a[v])*t)<=1.16;
  }
  return false;
}
export function parkSurface(x,z){
  if(x< -270||z< -420||x>480||z>480)return ruralSurface(x,z);
  const u=x/BLOCK,v=z/BLOCK,cx=Math.floor(u),cz=Math.floor(v);
  const i=Math.round(u),j=Math.round(v);
  const dx=Math.abs(x-i*BLOCK),dz=Math.abs(z-j*BLOCK);
  const lake=x>=126&&x<=294&&z>=366&&z<=414;
  // Both walks remain paved through the junction. Their sand-coloured
  // surface is drawn slightly above the north-south link and lawn.
  if(lake&&Math.abs(z-gardenWalk(x,z>390?1:-1))<=1.53)return 'path';
  if(dx<=8.5&&dz>=6.5&&greenLink(i,cz,false))return isOnLink(i,cz,false,x,z)?'path':'grass';
  if(dz<=8.5&&dx>=6.5&&greenLink(cx,j,true))return isOnLink(cx,j,true,x,z)?'path':'grass';
  if(lake){
    const court=x<171&&Math.abs(z-390)<13;
    const play=Math.abs(x-205)<14&&Math.abs(z-392)<15;
    if(court||play)return null;
    return 'grass';
  }
  const g=publicSpaceFor(cx,cz);
  if(!g || g.kind!=='grove'&&g.kind!=='garden' || Math.abs(g.x-x)>g.w*.5||Math.abs(g.z-z)>g.d*.5)return null;
  if(g.kind==='garden')return Math.abs(z+42)<=2.4||Math.abs(x-32)<=3&&Math.abs(z+42)<=3?'path':'grass';
  const cross=g.crossZ??g.z;
  return Math.abs(x-g.x)<=1.75 || Math.abs(z-cross)<=1.75 ||
    g.theme && Math.hypot(x-g.x,z-cross)<3.5 ? 'path':'grass';
}

export function cityRoadWidth(cx, cz, horizontal) {
  if(horizontal&&cz===0&&cx===-5)return 11.8;
  if(cx<=-8){
    if(horizontal ? cz===-1||cz===3 : cx===-12)return 0;
    return lichtBlock(cx,cz)&&lichtBlock(cx-(horizontal?0:1),cz-(horizontal?1:0)) ? 12 : 0;
  }
  if (cx < -4 || cx > 7 || cz < -7 || cz > 7 || greenLink(cx, cz, horizontal)) return 0;
  // End the eastern feeder at the turn to Kupferweg.
  if (!horizontal && cx===7 && cz===2) return 0;
  if (isCityFringe(cx,cz) && (horizontal && cz===-7 ||
      isCityFringe(horizontal?cx:cx-1,horizontal?cz-1:cz))) {
    // Preserve the patrol loop, northern passes and eastern mountain roads.
    const feeder = horizontal ? cx===7 && [6,2,-3].includes(cz)
      : (cz===7 && [-3,0,5].includes(cx)) || (cx===7 && cz<2 && cz>=-5);
    return feeder ? 8.6 : 0;
  }
  if (cz === -6 && cx >= 0 && cx < 6) return horizontal || cx % 2 === 1 ? 10.8 : 0;
  if (cz < -5 && cx >= 0 || cx === -4 && cz === 6 && !horizontal) return 0;
  const axis = horizontal ? cz : cx;
  if (axis === 0 || axis === -3 || axis === 6) return 13;
  if (axis === 2 || axis === -1 || axis === 4) return 10.8;
  return 8.6;
}

export function isRoad(x, z) {
  if(x>=-480&&x<=-270&&Math.abs(z)<5.98)return true;
  if(x< -475 && z<420) {
    const type=lichtSurface(x,z);
    if(type!=='sea')return type==='street'||type==='bridge';
  }
  if (!isLand(x, z)) return false;
  if (isRunway(x, z)) return true;
  const u = Math.round(x / BLOCK), v = Math.round(z / BLOCK);
  const dx = Math.abs(x - u * BLOCK), dz = Math.abs(z - v * BLOCK);
  if (dz < cityRoadWidth(Math.floor(x / BLOCK), v, true) / 2 ||
    dx < cityRoadWidth(u, Math.floor(z / BLOCK), false) / 2) return true;
  if (dx < 6.5 && dz < 6.5 && (dx < cityRoadWidth(u, v - 1, false) / 2 ||
    dz < cityRoadWidth(u - 1, v, true) / 2)) return true;
  return onCountryRoute(x, z);
}

function cellNoise(cx, cz, slot) {
  const seed = Math.imul(cx + 40, 1836311903) ^ Math.imul(cz + 40, 2971215073) ^ Math.imul(slot + 1, 1597334677);
  return ((seed ^ seed >>> 15) >>> 0) / 4294967296;
}

const blockBuildings = new Map();
const blockProps = new Map();
const rooms = new Map();
export const districtNames = {
  ...lichtDistricts,
  ...hamlets, kanal:'Kanalhof',
  coast: 'Westkai',
  heights: 'Nordhang',
  center: 'Innenstadt',
  market: 'Marktviertel',
  residential: 'Sonnenhöfe',
  airfield: 'Flughafen Süd', base: 'Fort Südost', docks: 'Industriehafen', park: 'Seegärten',
  beach: 'Muschelstrand', boulevard: 'Nordboulevard'
};
const streets = ['Startbahnweg', 'Werftstrasse', 'Ankerweg', 'Finkenweg', 'Kastanienallee',
  'Möwenweg', 'Gartenstrasse', 'Marktgasse', 'Kanalstrasse', 'Höhenweg', 'Sonnenrain',
  'Bergstrasse', 'Lindenweg', 'Nordboulevard', 'Strandweg'];
export const shopTrade = b => b.palette === 4 && Math.floor(b.x / BLOCK) % 2 ? 5 : b.palette;
const shopNames = ['Teehaus', 'Delikatessen', 'Buchladen', 'Obstladen', 'Kiosk', 'Mode'];
const purpose = { apartments: 'Wohnblock', house: 'Wohnhaus', warehouse: 'Lager', office: 'Büro',
  shopping: 'Einkaufszentrum', cafe: 'Café', cinema: 'Kino', arcade: 'Spielhalle', gym: 'Fitnessstudio',
  police: 'Polizei', garage: 'Garage', station: 'Bahnhof', restaurant: 'Restaurant', pizzeria: 'Pizza',
  terminal: 'Terminal', hangar: 'Hangar', tower: 'Tower', barracks: 'Militärbasis' };

export function entranceFor(b) {
  const shop = highStreet[b.id];
  const kind = b.kind === 'shop' ? shopNames[shopTrade(b)] : purpose[b.kind];
  const name = shop || branchAt(b.id) ? b.name :
    b.style || b.civic || b.name.toLowerCase().includes(kind.toLowerCase()) ? b.name : kind + ' · ' + b.name;
  return { id: b.id, x: b.door.x, z: b.door.z, name, district: districtNames[b.district], kind: b.kind };
}

// Two leased shopfronts share a facade with apartments. Their street
// addresses and interiors are separate from the residential lift.
export const retail = new Map();
export function doorsFor(cx,cz) {
  const group=buildingsFor(cx,cz);
  if (cz!==0 || (cx!==0 && cx!==1)) return group;
  const id='b:'+cx+':0:store';
  if(!retail.has(id)) {
    const block=group.find(b=>b.id===APARTMENT_IDS[cx+1]);
    const x=block.x+4;
    retail.set(id,{id,x,z:block.z-block.d/2+1,w:14,d:13,h:3.4,kind:'shop',district:'center',
      name:cx?'Studio Kim':'Buchladen Fina',palette:cx?4:2,frontage:true,
      door:{x,z:block.door.z,normalX:0,normalZ:-1}});
  }
  return [...group,retail.get(id)];
}
let directory, otherBank, completeDirectory;
// Keep the original circuit in precisely the same order for old postal saves.
export function buildingDirectory(city='westkai') {
  if(city==='licht')return otherBank??=lichtBuildings.map(entranceFor);
  if(city==='all')return completeDirectory??=[...buildingDirectory(),...buildingDirectory('licht')];
  if (directory) return directory;
  directory = [];
  for (let x = -5; x <= TILE; x++) for (let z = -TILE; z <= TILE; z++) {
    for (const b of doorsFor(x, z)) directory.push(entranceFor(b));
  }
  for(const home of countryHomes) directory.push(entranceFor(home));
  return directory;
}

// A route can have a contract ID instead of a building ID. Match the actual
// doorstep, including the separate shops that share a residential facade.
export function doorstepAt(x, z) {
  const matches = b => b && Math.abs(b.door.x-x)<.05 && Math.abs(b.door.z-z)<.05;
  const local = doorsFor(Math.floor(x/BLOCK), Math.floor(z/BLOCK)).find(matches);
  if (local) return local.door;
  // A country front may cross into another block. Query just inside the wall.
  const home = countryAt(x, z+1.5);
  return matches(home) ? home.door : null;
}

export function entranceAt(x, z) {
  const cx=Math.floor(x / BLOCK),cz=Math.floor(z / BLOCK);
  if(cz===0 && (cx===0 || cx===1)) {
    const store=doorsFor(cx,cz).at(-1);
    if(Math.abs(store.x-x)<=1.8 && Math.abs(store.z-z)<=1.7) return entranceFor(store);
  }
  const b = countryAt(x,z) ?? buildingsFor(cx,cz)
    .find(b => Math.abs(x - b.x) <= b.w / 2 && Math.abs(z - b.z) <= b.d / 2);
  return b ? entranceFor(b) : null;
}

export function districtFor(cx, cz) {
  if(cx<=-8 && cz>=7)return 'alpen';
  const quay=lichtBlock(cx,cz);
  if(quay)return quay.district;
  if (cz <= -6) return cx < 0 ? 'docks' : cx < 6 ? 'airfield' : 'base';
  if (cz >= 6 && cx <= -4) return 'beach';
  if (cz === 6) return cx >= 2 && cx <= 4 ? 'park' : 'boulevard';
  if (cx < -2) return 'coast';
  if (cz >= 2) return 'heights';
  if (cx >= 1 && cz < 1) return 'market';
  if (Math.abs(cx) + Math.abs(cz) < 3) return 'center';
  return 'residential';
}

const landmarks = new Map([
  ['0/0', { x: 18, z: 19, w: 14, d: 15, h: 5, palette: 1, landmark: 'pizzeria', kind: 'pizzeria', name: 'Sofia’s Pizzeria' }],
  ['1/-1', { x: 78, z: -22, w: 14, d: 15, h: 7, palette: 2, landmark: 'gym', kind: 'gym', name: 'Dockside Gym' }],
  ['2/0', { x: 151, z: 27, w: 40, d: 24, h: 9, palette: 4, landmark: 'shopping', kind: 'shopping', name: 'Marina Center' }],
  ['1/1', { x: 103, z: 100, w: 18, d: 18, h: 68, palette: 0, kind: 'office', name: 'Hafenturm' }],
  ['-3/0', { x: -151, z: 22, w: 29, d: 16, h: 6, palette: 2, kind: 'warehouse', name: 'Werfthalle West' }],
  ['-1/0', { x: -20, z: 41, w: 19, d: 14, h: 5, palette: 3, kind: 'garage', name: 'Werkstatt West' }],
  ['-1/-1', { x: -42, z: -42, w: 17, d: 13, h: 9, palette: 4, kind: 'police', name: 'Polizeiwache' }],
  ['-2/6', { x: -90, z: 392, w: 31, d: 26, h: 7, palette: 0, kind: 'arcade', name: 'Pixelhalle' }],
  ['-1/6', { x: -30, z: 392, w: 38, d: 29, h: 21, palette: 5, kind: 'cinema', name: 'Lichtspielhaus' }],
  ['0/6', { x: 27, z: 389, w: 23, d: 21, h: 6, palette: 1, kind: 'restaurant', name: 'Zum Seestern' }],
  ['1/6', { x: 91, z: 388, w: 37, d: 22, h: 8, palette: 2, kind: 'station', name: 'Nordbahnhof' }],
  ['5/6', { x: 330, z: 390, w: 38, d: 30, h: 8, palette: 4, kind: 'shopping', name: 'Parkpassage' }],
  ['0/-6', { x: 31, z: -328, w: 39, d: 26, h: 8, palette: 2, kind: 'hangar', name: 'Hangar 01' }],
  ['1/-6', { x: 93, z: -328, w: 34, d: 21, h: 15, palette: 4, kind: 'terminal', name: 'Terminal West' }],
  ['2/-6', { x: 152, z: -321, w: 41, d: 21, h: 9, palette: 4, kind: 'terminal', name: 'Flughafen Süd' }],
  ['4/-6', { x: 272, z: -320, w: 16, d: 15, h: 22, palette: 4, kind: 'tower', name: 'Flugleitung' }],
  ['6/-7', { x: 395, z: -385, w: 26, d: 20, h: 6, palette: 3, kind: 'barracks', name: 'Kaserne' }],
  ['7/-7', { x: 446, z: -385, w: 28, d: 20, h: 8, palette: 2, kind: 'hangar', name: 'Depot 07' }]
]);

// Glass concourses span real streets. Their ends are recessed into the
// adjacent structures and the lower deck is above the tall bus camera.
export const skywalks = [
  {x:63.25, z:-328, w:26, d:16, bottom:7.1, top:11.6, label:'AIRPORT', cx:1, cz:-6},
  {x:0, z:101.3, w:17.75, d:9.8, bottom:9, top:15.4, label:'KAI', cx:0, cz:1}
];

// Preserve the existing street addresses, footprints, doors and save IDs.
// The names below are the illuminated building signs, not new destinations.
const towers = new Map([
  ['b:1:1:landmark', [168, 'spire', 'HAFEN']],
  ['b:1:1:2', [94, 'quartz', 'KADE']],
  ['b:1:1:1', [61, 'copper', 'LOFT']],
  ['b:0:1:1', [76, 'jade', 'KAI']],
  ['b:0:1:3', [108, 'quartz', 'AURORA']],
  ['b:-1:1:0', [92, 'spire', 'WOLKENKAI']],
  ['b:-1:1:2', [59, 'jade', 'KAI']],
  ['b:0:0:2', [71, 'jade', 'NOVA']],
  ['b:0:0:3', [114, 'copper', 'BANK']],
  ['b:-2:0:0', [42, 'quartz', 'SPITAL']],
  ['b:-1:-1:2', [54, 'copper', 'WEST']],
  ['b:0:-1:2', [128, 'spire', 'MERIDIAN']],
  ['b:1:-2:2', [68, 'copper', 'OPAL']],
  ['b:1:-2:3', [98, 'jade', 'ATLAS']],
  ['b:2:-2:3', [58, 'quartz', 'PALAS']],
  ['b:3:0:2', [51, 'jade', 'ECHO']],
  ['b:3:0:3', [73, 'quartz', 'FORUM']]
]);

export const SCHOOL_ID='b:-1:0:3';
const publicOffices={
  [SCHOOL_ID]:{kind:'school',name:'Schule am Kai'},
  'b:6:-5:0': {kind:'clinic',name:'Spital Süd'},
  'b:-3:-6:1': {kind:'customs',name:'Zollamt Hafen'}
};
function addressBuilding(candidate, cx, cz, slot, district) {
  const id = 'b:' + cx + ':' + cz + ':' + slot;
  const civic = Object.keys(civicSites).find(key => civicSites[key] === id);
  const [h, tower, beacon] = towers.get(id) ?? [candidate.h];
  const shop = highStreet[id];
  const brand=shop?.title??branchAt(id)?.name;
  const name = brand ? brand + ' · ' + candidate.name : (publicOffices[id]?.name ?? civicNames[civic] ?? candidate.name);
  return {
    ...candidate,
    id, civic, name, h, tower, beacon,
    district, crownHeight: tower === 'spire' ? 22 : tower === 'copper' ? 10 : tower ? 6 : 0,
    roof: candidate.kind === 'house' ? 'gable'
      : candidate.kind === 'apartments' || candidate.kind === 'shopping' ? 'terrace' : 'flat',
    door: { x: candidate.x, z: candidate.z - candidate.d / 2 - 0.85, normalX: 0, normalZ: -1 }
  };
}

function buildingKind(district, sample, slot) {
  if (district === 'coast') return sample < 0.46 ? 'warehouse' : 'house';
  if (district === 'heights' || district === 'residential') return sample < 0.65 ? 'house' : 'apartments';
  if (district === 'market' && (slot === 1 || sample < 0.35)) return 'shop';
  if (sample > 0.64) return 'office';
  return 'apartments';
}

const heightsByKind = { house: [3.2, 3.4], apartments: [7, 9], office: [13, 15], shop: [3.5, 3.5], warehouse: [3.5, 3] };

// Shared parcel plans for the city mesh, collision props and the two map scales.
// Reorganise existing addresses around public space without dropping saved IDs.
const commons = new Map();
for (const [kind, cells] of Object.entries({
  square: [[0, 1], [-2, 2], [2, -3], [4, 3], [6, -2], [0, 5], [-1, -4]],
  play: [[-1, 1], [2, 1], [-2, -3], [2, 4], [5, -4], [7, 2], [4, 7]],
  bazaar: [[0, -2], [2, -1], [3, -1], [4, -3], [5, 0], [7, -4], [-2, 4], [1, 7]],
  wharf: [[-2, 0], [-3, -1], [-4, 1], [-4, 2], [-4, -4], [-3, -5], [-2, -5], [-4, 5]],
  court: [[-2, 1], [-2, -1], [1, -2], [1, 3], [4, 1], [5, 4], [7, 5], [3, -5], [0, -4], [6, 7]],
  grove: [[-1, 2], [0, 2], [-1, 3], [2, 3], [3, 3], [3, 4], [3, 5], [-3, 4], [-3, 5],
    [5, 2], [6, 2], [6, 1], [7, 0], [6, -3], [6, -4], [7, -5], [-1, -2], [-1, -3],
    [2, -2], [3, -2], [3, -3], [-3, -3], [0, 7], [5, 7]],
  garden: [[0, -1]]
})) {
  for (const [cx, cz] of cells) {
    const side = kind === 'garden' ? -1 : kind === 'square' || cellNoise(cx, cz, 6) < 0.5 ? -1 : 1;
    const court = kind === 'court';
    commons.set(cx + '/' + cz, {
      kind, side, x: cx * BLOCK + 30, z: cz * BLOCK + (court ? 30 : 30 + side * 10),
      w: court ? 20 : 44, d: court ? 44 : 24
    });
  }
}

// Infill only vacant parcels. These parks never reorganise saved addresses.
for (const [x,z,theme,d=20] of [
  [-78,-90,'orchard',44],[-138,222,'coast'],[42,198,'alpine'],[42,282,'alpine'],
  [78,-138,'market'],[198,102,'orchard'],[222,162,'alpine'],[282,42,'market'],[282,258,'orchard']
]) {
  // The eastern mailbox or western crate sits one metre north of centre.
  const crossZ=[-90,198,258].includes(z) ? z-1.4 : z;
  commons.set(Math.floor(x/BLOCK)+'/'+Math.floor(z/BLOCK),{kind:'grove',x,z,w:20,d,theme,crossZ});
}

export function publicSpaceFor(cx, cz) {
  return isCityFringe(cx,cz) ? undefined : commons.get(cx + '/' + cz);
}

function arrangeAddresses(buildings, plan, cx, cz) {
  const { kind, side } = plan;
  const count = buildings.length;
  for (let i = 0; i < count; i++) {
    const b = buildings[i];
    const wing = i % 2 ? 1 : -1;
    if (kind === 'court') {
      b.x = plan.x + wing * 16;
      b.z = plan.z + (i < 2 ? -11 : 11);
      b.w = 10.8;
      b.d = 16;
    } else {
      const pitch = 44 / count;
      b.x = cx * BLOCK + 8 + (i + 0.5) * pitch;
      b.z = cz * BLOCK + 30 - side * (12.5 + wing * 1.2);
      b.w = pitch - (kind === 'grove' ? 2.6 : 1.4);
      b.d = kind === 'grove' ? 11 : 13;
    }
    b.door.x = b.x;
    b.door.z = b.z - b.d / 2 - 0.85;
  }
}

// Two households have scripted commutes to the beach and playground.
const familyHomes = new Set(['b:3:7:1','b:-3:7:1']);

export function buildingsFor(cx, cz) {
  if(cx<=-9 && cz<7)return lichtBlock(cx,cz)?.buildings??[];
  if(cx>7 || cz>7 || cx< -5 || cz< -7) return countryBlock(cx,cz);
  const key = cx + '/' + cz;
  if (blockBuildings.has(key)) return blockBuildings.get(key);
  if (cx < -TILE || cz < -TILE || cx > TILE || cz > TILE) return [];
  const buildings=isCityFringe(cx,cz) ?
    (cz===7 && Math.abs(cx)===3 ? originalBlock(cx,cz,key).filter(b=>familyHomes.has(b.id)) : [])
    : originalBlock(cx,cz,key);
  blockBuildings.set(key,buildings);
  return buildings;
}

export function retiredDoor(id) {
  const match=typeof id==='string' && /^b:(-?[0-7]):(-?[0-7]):[0-3]$/.exec(id);
  if (!match || familyHomes.has(id)) return null;
  const cx=Number(match[1]), cz=Number(match[2]);
  if (!isCityFringe(cx,cz)) return null;
  const b=originalBlock(cx,cz,cx+'/'+cz).find(b=>b.id===id);
  return b ? {x:b.door.x,z:b.door.z,heading:Math.PI} : null;
}

function originalBlock(cx,cz,key) {
  const district = districtFor(cx, cz);
  const landmark = landmarks.get(key);
  const buildings = landmark ? [addressBuilding(landmark, cx, cz, 'landmark', district)] : [];
  if(cx===-1 && cz===0) buildings.push(addressBuilding({x:-42,z:43,w:11.6,d:11,h:7.8,palette:4,kind:'office',style:'school',name:'Schule am Kai'},cx,cz,3,district));
  // Reserve whole blocks for the harbour, airfield and public spaces.
  if ((cz <= -6 && cx >= 0) || (cz === 6 && cx < 7) || district === 'beach' || cx < -5) {
    return buildings;
  }
  for (let slot = 0; slot < 4; slot++) {
    const a = cellNoise(cx, cz, slot);
    const b = cellNoise(cz + 12, cx, slot);
    // Whole plots are left open in every district, with smaller pockets between houses.
    if ((cx === -1 && cz === 0 && slot > 0) || (cx === 0 && cz === -1 && slot < 2) ||
        (!landmark && a < 0.14 && !(cx === 0 && cz === 0))) continue;
    const x = cx * BLOCK + 18 + (slot % 2) * 24 + (a - 0.5) * 4;
    const z = cz * BLOCK + 18 + Math.floor(slot / 2) * 24 + (b - 0.5) * 4;
    if (!isLand(x - 10, z - 10) || !isLand(x + 10, z + 10)) continue;
    const kind = cx === 1 && cz === 0 && slot === 1 ? 'cafe'
      : district === 'docks' ? 'warehouse' : buildingKind(district, a, slot);
    const w = kind === 'house' ? 8.6 + b * 4 : 12 + b * 6;
    const d = kind === 'house' ? 9 + a * 4 : 12 + a * 4;
    if (landmark && Math.abs(landmark.x - x) < (landmark.w + w) / 2 + 3.5 &&
      Math.abs(landmark.z - z) < (landmark.d + d) / 2 + 3.5) continue;
    if (places.some(place => !['home', 'cafe', 'police', 'garage', 'garden'].includes(place.id) &&
      Math.abs(place.x - x) < w / 2 + 5 && Math.abs(place.z - z) < d / 2 + 5)) continue;
    const [base, variation] = heightsByKind[kind === 'cafe' ? 'shop' : kind];
    const h = base + b * variation;
    const palette = ((Math.floor(b * 5) + (district === 'coast' ? 2 : 0)) % 6);
    const name = kind === 'cafe' ? 'Café Mokka' : streets[cz + TILE] + ' ' + ((cx + 5) * 4 + slot + 1);
    buildings.push(addressBuilding({ x, z, w, d, h, palette, kind, name }, cx, cz, slot, district));
  }
  const plan = commons.get(key);
  if (plan && !plan.theme && plan.kind !== 'garden') arrangeAddresses(buildings, plan, cx, cz);
  return buildings;
}

export function buildingFor(id) {
  if (typeof id !== 'string') return null;
  if(id.startsWith('b:licht:'))return lichtAddress(id)??null;
  if(id.startsWith('b:land:')) return countryAddress(id);
  if(id==='b:0:0:store' || id==='b:1:0:store') return doorsFor(Number(id[2]),0).at(-1);
  const parsed = /^b:(-?[0-7]):(-?[0-7]):(landmark|[0-3])$/.exec(id);
  if (!parsed) return null;
  return buildingsFor(Number(parsed[1]), Number(parsed[2])).find(building => building.id === id) ?? null;
}

import {parkEntrance} from './park-entry.mjs';
export const cityAttractions = [
  {id:'fair',kind:'fair',name:'Lunapark am See · Eingang',...parkEntrance},
  ...Object.entries(publicOffices).map(([id,site])=>({id,...site,...buildingFor(id).door}))
];

const propSizes = {
  wheel:[12,4,26], kiosk:[4,3,3.3],
  cart: [2.6, 1.6, 2.54], beacon: [2.9, 2.9, 5.96],
  tree: [0.7, 0.7, 4.7], bin: [0.8, 0.8, 0.98], planter: [1.5, 1.5, 0.65],
  bench: [1.85, 0.75, 0.88], bollard: [0.29, 0.29, 0.67],
  box: [0.84, 0.78, 0.73], lamp: [0.28, 0.28, 4.8], mailbox: [0.6, 0.45, 1.3],
  roadSign: [0.25, 0.25, 2.9], canopy: [3.8, 2.1, 2.7], parasol: [0.24, 0.24, 2.85],
  crane: [3, 3, 24], container: [7, 2.6, 2.6], hoop: [0.35, 0.35, 3.6],
  slide: [2.3, 4.3, 2.3], swing: [4, 1.7, 3], fountain: [4.7, 4.7, 1.15],
  barrier: [3.2, 0.6, 1.12], warning: [2.4, 0.26, 3.5], tower: [4, 4, 9]
};

// Authored street furniture uses the same footprints as the renderer and physics.
const streetScenes = {
  '0/-6': [['tree',19,-309],['tree',40,-309],['lamp',53,-310],['tree',47,-309]],
  '1/-6': [['tree',70,-309],['tree',82,-309],['tree',106,-309],['lamp',67,-313],['tree',114,-309]],
  '2/-6': [['tree',126,-309],['tree',135,-309],['tree',173,-309],['lamp',173,-315]],
  '3/-6': [['tree',188,-309],['tree',208,-309],['tree',227,-309],['lamp',188,-315]],
  '4/-6': [['tree',245,-309],['tree',259,-309],['tree',289,-309],['lamp',293,-315]],
  '4/5': [['wheel',260,340],['kiosk',250,334],['kiosk',271,337],['bench',250,342],['bench',270,345]],
  '0/0': [['cart', 27.7, 9.8]],
  '0/-1': [['fountain', 32, -42], ['bench', 22, -49], ['slide', 43, -43], ['tree', 13, -34],
    ['tree', 47, -35], ['tree', 38, -50], ['bench', 31, -36]],
  '-1/0': [['box', -9, 38], ['bin', -30, 33], ['bench', -37, 35], ['box', -33, 40]],
  '-5/7': [['beacon', -264, 459], ['parasol', -261, 451], ['parasol', -254, 451], ['parasol', -263, 431], ['bench', -258, 460]],
  '-4/7': [['tree', -226, 430], ['tree', -220, 432], ['bench', -218, 449], ['parasol', -212, 449]],
  '-4/6': [['crane', -215, 382], ['container', -226, 378], ['container', -226, 382],
    ['container', -200, 398], ['box', -198, 383], ['box', -199, 385]],
  '-3/6': Array.from({ length: 8 }, (_, i) => ['canopy', -166 + (i % 4) * 10.5, i < 4 ? 384 : 399]),
  '1/6': [['bench', 76, 404], ['bench', 106, 404], ['lamp', 83, 405]],
  '2/6': [['hoop', 132, 390], ['hoop', 168, 390], ['bench', 150, 406], ['bench', 146, 406],
    ['tree',131,375],['tree',153,375],['tree',173,405],['tree',173,381],['bench',157,375]],
  '3/6': [['swing', 201, 386], ['slide', 210, 399], ['slide', 197, 399], ['tree', 230, 402],
    ['tree', 192, 377], ['bench', 216, 379], ['bench', 222, 379],['tree',186,396],
    ['tree',229,377],['tree',222,405],['tree',185,379],['bench',225,389]],
  '4/6': [['tree', 251, 376], ['tree', 255, 380], ['tree', 286, 382], ['bench', 264, 389],
    ['bench', 276, 389], ['tree', 289, 406], ['tree', 252, 405],['tree',247,392],['tree',289,376]],
  '6/6': [['crane', 385, 390], ['container', 391, 383], ['container', 391, 387],
    ['barrier', 376, 374], ['barrier', 381, 374], ['barrier', 386, 374], ['box', 380, 388]],
  '6/-6': [['tower', 379, -320], ['warning', 410, -309]],
  '7/-6': [['tower', 461, -320], ['warning', 430, -309], ['container', 447, -341]]
};

const landscape = {
  square: [['fountain', 0, 0], ['bench', -6, -5], ['bench', 6, -5], ['bench', -6, 5], ['bench', 6, 5],
    ['tree', -15, -6], ['tree', -15, 6], ['tree', 15, -6], ['tree', 15, 6], ['lamp', 0, 8]],
  play: [['slide', -10, 3], ['swing', 8, -4], ['swing', 15, -4], ['bench', 6, 7],
    ['bench', 11, 7], ['tree', -17, -7], ['tree', -15, 7], ['tree', 17, 6], ['tree', 0, -8]],
  bazaar: [['canopy', -14, 5], ['canopy', -7, 5], ['canopy', 7, 5], ['canopy', 14, 5],
    ['canopy', -10, -5], ['canopy', 10, -5], ['tree', -19, 0], ['tree', 19, 0], ['bench', 0, -6]],
  wharf: [['container', -12, 5], ['container', -12, 1], ['container', 14, -4],
    ['box', -5, 3], ['box', 10, 1], ['barrier', -9, -7], ['lamp', 15, 7], ['bench', 8, 7]],
  court: [['bench', -5, -6], ['bench', 5, 6], ['tree', -5, -14], ['tree', 5, -14],
    ['tree', -5, 14], ['tree', 5, 14], ['planter', 0, 0], ['lamp', -7, 3]],
  grove: [['tree', -18, -7], ['tree', -10, -6], ['tree', -8, -8], ['tree', -15, 4],
    ['tree', -11, 6], ['tree', -4, 7], ['tree', 10, 4], ['tree', 17, 7], ['tree', 8, -7],
    ['tree', 14, -5], ['tree', 18, -8], ['bench', -6, -3], ['bench', 5, 3], ['lamp', 16, 2]]
};

export function propsFor(cx, cz) {
  if(cx<=-8 && cz>=7)return alpineProps(cx,cz);
  const quay=lichtBlock(cx,cz);
  if(quay){
    if(!quay.scenery)quay.scenery=quay.props.concat(tramPillars.filter(p=>Math.floor(p.x/BLOCK)===cx&&Math.floor(p.z/BLOCK)===cz));
    return quay.scenery;
  }
  const key = cx + '/' + cz;
  if (blockProps.has(key)) return blockProps.get(key);
  if (cx < -5 || cz < -TILE || cx > TILE || cz > TILE) {
    if (Math.max(Math.abs(cx), Math.abs(cz)) > WORLD_LIMIT / BLOCK) return [];
    const props = hillsideProps(cx, cz).filter(outsideGardens);
    if(cx>=8&&cx<=10&&cz>=4&&cz<=7)addPines(props,cx,cz);
    blockProps.set(key, props);
    return props;
  }
  const district = districtFor(cx, cz);
  const buildings = buildingsFor(cx, cz);
  const props = [...railFixtures(cx,cz)];
  if(cx===-5)for(const item of beachObjects)if(Math.floor(item.z/BLOCK)===cz)props.push(item);
  function add(kind, x, z, [w, d, h] = propSizes[kind], buildingId) {
    const id = [kind, x, z].join(':');
    props.push({ id, kind, x, z, w, d, h, buildingId });
  }
  for (const [kind, x, z] of streetScenes[key] ?? []) add(kind, x, z);
  // Each adjoining parcel owns the tree in its corner. Keep the centre
  // open for crossing and use normal collision and tree-regrowth records.
  for (const i of [0,1]) for (const j of [0,1]) {
    if (!greenJunction(cx+i,cz+j)) continue;
    add('tree',(cx+i)*BLOCK+(i?-5:5),(cz+j)*BLOCK+(j?-5:5));
  }
  if (isCityFringe(cx,cz)) {
    const former=originalBlock(cx,cz,key);
    // Loose copses leave broad meadow clearings and preserve every historic
    // doorstep. World-space noise avoids matching rows on adjacent parcels.
    for (let i=0;i<26;i++) {
      const x=cx*BLOCK+10+Math.round(40*cellNoise(cx,cz,48+i));
      const z=cz*BLOCK+10+Math.round(40*cellNoise(cz,cx+13,76+i));
      if(key==='4/5' && x<275 && z>=326) continue;
      if (x < -267 || !isLand(x,z) || isRoad(x,z) || onCountryRoute(x,z,2.5)) continue;
      if (Math.sin(x*.081+z*.042)+Math.cos(z*.123-x*.018)<-.4) continue;
      if (former.some(b=>Math.hypot(b.door.x-x,b.door.z-z)<2.5)) continue;
      if (buildings.some(b=>Math.abs(b.x-x)<b.w/2+2 && Math.abs(b.z-z)<b.d/2+2)) continue;
      if (props.some(p=>Math.hypot(p.x-x,p.z-z)<4.5)) continue;
      add('tree',x,z);
    }
    for (const b of buildings) {
      if (b.roof!=='gable' && !(b.palette%3)) add('ladder', b.x, b.z+b.d/2+.24, [1.12,.38,b.h+.85],b.id);
    }
    blockProps.set(key,props);
    return props;
  }
  const plan = publicSpaceFor(cx, cz);
  const planting = plan?.theme ? [
    ['tree',-6,-6],['tree',6,-6],['tree',-6,6],['tree',6,6],['bench',4,3],['lamp',-3,-4],
    ...(plan.theme==='market' ? [['parasol',-5,4],['bench',-5,3]] : []),
    ...(plan.d>20 ? [['tree',-5,-17],['tree',6,-15],['tree',-6,15],['tree',5,17],['bench',-5,10]] : [])
  ] : landscape[plan?.kind] ?? [];
  for (const [kind, dx, dz] of planting) {
    const x = plan.x + dx, z = plan.z + dz;
    if (!places.some(p => Math.hypot(p.x - x, p.z - z) < 4.5)) add(kind, x, z);
  }
  if (district === 'base') {
    const left = cx === 6;
    add('fence', left ? 370 : 470, cz === -7 ? -385 : -335, [0.26, 50, 2.95]);
    if (cz === -7) add('fence', left ? 395 : 445, -410, [50, 0.26, 2.95]);
    else add('fence', left ? 392 : 448, -310, [44, 0.26, 2.95]);
  }
  if (cx === -5 && cz < 6) {
    for (let i = 4; i < BLOCK; i += 8) if(Math.abs(cz*BLOCK+i)>6.2)add('quayPost', -269.5, cz * BLOCK + i, [0.65, 0.65, 1.09]);
  }
  for (const b of buildings) {
    if (b.roof === 'gable' || (!b.tower && !b.landmark && b.palette % 3 && !APARTMENT_IDS.includes(b.id))) continue;
    const z = b.z + b.d / 2 + 0.24;
    if (!buildings.some(other => Math.hypot(other.door.x - b.x, other.door.z - z) < 3)) {
      if (!['hangar', 'garage', 'warehouse', 'tower', 'station'].includes(b.kind)) {
        add('ladder', b.x, z, [1.12, 0.38, b.h + 0.85], b.id);
      }
    }
  }
  if (['base', 'airfield', 'beach', 'park', 'boulevard'].includes(district)) {
    blockProps.set(key, props);
    return props;
  }
  const propKinds = district === 'coast' ? ['bin', 'bollard', 'bench', 'tree']
    : district === 'market' || district === 'center' ? ['bin', 'bench', 'planter', 'bollard']
      : ['tree', 'tree', 'bench', 'mailbox'];
  propKinds.push('lamp', 'lamp', 'roadSign', 'box');
  for (let slot = 0; slot < propKinds.length; slot++) {
    const x = cx * BLOCK + [9.1, 17, 48, 51.1, 7.8, 52.2, 8, 33][slot];
    const z = cz * BLOCK + [32, 8.9, 51, 19, 7.8, 52.2, 49, 31][slot];
    const kind = propKinds[slot];
    const [w, d, h] = propSizes[kind];
    if (!isLand(x - w / 2, z - d / 2) || !isLand(x + w / 2, z + d / 2)) continue;
    if (buildings.some(b => Math.abs(b.x - x) < (b.w + w) / 2 + 0.5 && Math.abs(b.z - z) < (b.d + d) / 2 + 0.5
      || Math.hypot(b.door.x - x, b.door.z - z) < 3)) continue;
    if (places.some(place => Math.hypot(place.x - x, place.z - z) < 4.5)) continue;
    if (props.some(p => Math.abs(p.x - x) < (p.w + w) / 2 + 1 && Math.abs(p.z - z) < (p.d + d) / 2 + 1)) continue;
    add(kind, x, z);
  }
  // Trees are solid and saved by coordinate. Plant only in open sidewalk
  // bays and never crowd a shop exit, pedestrian path or delivery marker.
  if (cx > -5 && district !== 'docks' && !plan?.theme && plan?.kind!=='garden') {
    const bays = [13,23,36,47];
    const count = district === 'market' ? 4 : district === 'center' ? 5 : 6;
    let planted=0;
    for (let i=0;i<16 && planted<count;i++) {
      const axis=(i+cx+cz)&3, along=bays[(Math.floor(i/4)+axis)%4];
      const near=axis<2?9.3:50.7;
      const x=cx*BLOCK+(axis%2 ? near : along);
      const z=cz*BLOCK+(axis%2 ? along : near);
      if ((axis%2 ? greenLink(cx+(axis===3?1:0),cz,false) : greenLink(cx,cz+(axis===2?1:0),true))) continue;
      if (!isLand(x,z) || (cx===-1 && cz===0 && x<-33 && z<15)) continue;
      if (buildings.some(b=>(Math.abs(b.x-x)<b.w/2+2 && Math.abs(b.z-z)<b.d/2+2) ||
        Math.hypot(b.door.x-x,b.door.z-z)<4)) continue;
      if (props.some(p=>Math.hypot(p.x-x,p.z-z)<Math.max(p.w,p.d)*.5+3.3)) continue;
      if (places.some(p=>Math.hypot(p.x-x,p.z-z)<5) || busStops.some(p=>Math.hypot(p.x-x,p.z-z)<4)) continue;
      const height=5.6+cellNoise(cx,cz,135+i)*1.8;
      add('tree',x,z,[.59,.59,height]);
      planted++;
    }
  }
  blockProps.set(key, props);
  return props;
}

export function ladders(city='westkai') {
  if(city==='licht')return lichtBlocks.flatMap(b=>b.props.filter(p=>p.kind==='ladder'));
  const result = [];
  for (let cx = -5; cx <= TILE; cx++) for (let cz = -TILE; cz <= TILE; cz++) {
    for (const p of propsFor(cx, cz)) if (p.kind === 'ladder') result.push(p);
  }
  return result;
}

const roomPalettes = [
  [0xa47765, 0x51435d, 0xe3a574], [0xbaa48c, 0x685052, 0x758e86],
  [0x807467, 0x413c57, 0xc7966d], [0xb68878, 0x574258, 0x9c7049],
  [0x9c8c7c, 0x514e66, 0x67759a], [0xb59a7f, 0x655246, 0x70988b]
];

export function interiorFor(id) {
  if (rooms.has(id)) return rooms.get(id);
  const building = buildingFor(id);
  if (!building) return null;
  const { kind, name, palette } = building;
  const shop = highStreet[id];
  const w = Math.min(28, building.w - 1);
  const d = Math.min(22, building.d - 1);
  const [wallColor, floorColor, furnishing] = roomPalettes[palette];
  const fixtures = [];
  const seed = Array.from(id).reduce((sum, char) => Math.imul(sum, 31) + char.charCodeAt(0), 0) >>> 0;
  const offset = (seed % 17 - 8) * 0.075;
  const direction = seed % 2 ? 1 : -1;
  const add = (kind, x, z, w, d, h, color = furnishing) => {
    fixtures.push({ id: id + ':' + kind + ':' + fixtures.length, kind, x, z, w, d, h, color });
  };
  const chair = (x, z, color) => add('chair', x, z, 0.79, 0.78, 0.48, color);
  const side = (w / 2 - 1.08) * direction;
  const back = d / 2 - 1.18;
  let food = null;

  if(id===SCHOOL_ID) {
    for(const x of [-2.55,2.55]) for(const z of [-1.55,.78]){
      add('desk',x,z,2.05,.8,.72,0xcb8957);
      chair(x,z-.83,0x3b7988);
    }
    add('shelf',-4.75,1.8,.55,3.6,1.89,0x99643e);
    add('desk',2.47,3.18,2.7,.87,.88,0x538677);
  } else if (['shopping', 'shop', 'pizzeria', 'cafe', 'restaurant'].includes(kind)) {
    const dining = !['shopping', 'shop'].includes(kind);
    const counterX = side * 0.65 + offset;
    add('counter', counterX, back - 0.6, Math.min(w * 0.3, 4.7), 0.85, 1);
    if(!building.frontage && !shop) food = { x: counterX, z: back - 2.25 };
    if(building.frontage) {
      add('shelf',-side*.78,back,3,.85,2.05,0x71414b);
      add('shelf',side*.81,-d/4,2.04,1.13,1.56,0x695161);
      add('table',-side*.39,back-.92,1.84,1.04,.85,0xa06548);
    }
    for (let i = 0; i < (kind === 'shopping' ? 4 : 2); i++) {
      const tx = -side * 0.69 + offset, tz = -d / 4 + i * (dining ? 3.4 : 2.4);
      if (shop) {
        add('shop-display',tx,tz,1.62,1.02,1.31,shop.color);
        Object.assign(fixtures.at(-1), {display:shop.display, secondary:i > 0});
      } else add(dining ? 'table' : 'shelf', tx, tz, 1.5, 1.02, dining ? 0.78 : 0.82 + (i % 2) * 0.45);
      if (dining) {
        chair(tx, tz + 1.1);
        fixtures.at(-1).heading=Math.PI;
        chair(tx, tz - 1.1);
      }
    }
    if(kind==='shop'&&!building.frontage) {
      add('shelf',side,-d*.15,1.03,d*.28,1.36,0x744c43);
      add('shelf',-side*.65,back,w*.29,.82,1.9,0x705046);
    }
    if (kind === 'shopping') {
      add('planter', 0, back - 0.75, 2.3, 1.2, 0.72, 0x718564);
      for (const x of [3, 7, 11]) add('shelf', direction * x, -4, 1, 5, 1.6, 0xad756c);
    }
    if (dining) add('oven', side, -d / 4, 1.45, 2.3, 1.55, 0x805054);
  } else if (kind === 'cinema') {
    add('screen', 0, back, w * 0.7, 0.5, 2.36, 0x344057);
    for (let row = 0; row < 4; row++) {
      for(const side of [-1,1])for(const x of [1.98,3.26,5.74,7.02,8.3,9.58])
        add('chair',side*x,-6+row*3.2,1.095,.86,.48,0x672840);
    }
  } else if (kind === 'arcade') {
    for (let row = 0; row < 4; row++) for (const sign of [-1, 1]) {
      add('arcade', sign * 7, -6 + row * 4, 1.85, 1.6, 1.85, row % 2 ? 0x326376 : 0x764060);
    }
    add('counter', 0, back, 5, 1, 0.94);
  } else if (kind === 'garage' || kind === 'hangar') {
    for (const sign of [-1, 1]) {
      add('lift', sign * 2.2, 0, 0.55, 3.7, 0.32, 0xf2a34a);
      add('tools', sign * side, -2, 1.38, 2, 1.12, 0xbb4742);
    }
    add('desk', side * 0.64, back, 3.75, 1.15, 0.85);
  } else if (kind === 'terminal' || kind === 'station') {
    for (const sign of [-1, 1]) {
      for (let i = 0; i < 5; i++) chair(sign * (3 + i * 1.8), -1, 0x39768b);
      add('counter', sign * 6, back - 1, 7.5, 1.12, 1.15);
      add('ticket', sign * 11, -6, 1.1, 1, 1.87, 0xb97548);
    }
  } else if (kind === 'barracks') {
    for (let i = 0; i < 4; i++) {
      add('bed', -side * 0.7, i * 4 - 6, 1.6, 2.12, 0.54, 0x58685c);
      add('locker', side, i * 4 - 6, 1.1, 1.25, 2.15, 0x657370);
    }
  } else if (kind === 'gym') {
    for (let i = 0; i < 3; i++) {
      add('equipment', side * 0.73, -d / 4 + i * 2.35, 1.7, 1.1, 1.1, 0x485982);
      add('gym-mat', -side * 0.78, -d / 4 + i * 2.3, 1.35, 1.4, 0.2, 0x8d6378);
    }
  } else if (kind==='clinic'||publicOffices[id]?.kind==='clinic') {
    add('desk',side*.5,back-1,3.7,1.24,.93,0x4d909b);
    add('shelf',side,0,.91,2,1.83,0x4d909b);
    for(let i=-1;i<=1;i++) add('bed',-side*.79,i*d*.27,1.74,2.51,.56,0x599b98);
    for(let i=0;i<3;i++) chair(side*(.34+i*.25),-d*.29,0x618ab7);
  } else if (id==='b:-3:1:1') {
    // The entrance and front of the table remain one continuous clear aisle.
    add('table',0,1.81,4.45,1.72,.81,0x61352a);
    for(const x of [-1.7,1.7])chair(x,3.07,0x643047);
    for(const side of [-1,1]){
      add('shelf',side*5.96,2.57,.8,4.42,2.17,0x47313c);
      add('crate',side*5.42,-2.61,1.3,1.17,.8,0x986437);
      add('cabinet',side*3.92,5.16,2.58,.68,.96,0x492d38);
    }
  } else if (['office', 'police', 'tower', 'warehouse'].includes(kind)) {
    for (let i = 0; i < 3; i++) {
      add(kind === 'warehouse' ? 'crate' : 'desk', side * 0.78, (i - 1) * d / 5, 1.7, 1.3,
        kind === 'warehouse' ? 0.92 + (i % 2) * 0.55 : 0.81);
      add(kind === 'police' ? 'locker' : 'shelf', -side * 0.81, (i - 1) * d / 5, 1, 1.25, 1.15);
    }
    if (kind !== 'warehouse') chair(side * 0.78, -d / 5 - 1.3);
  } else {
    if(building.style==='villa') {
      add('sofa',side*.51,back-.36,2.85,1.09,.78,0xebd8b0);
      add('table',side*.55,back-2.12,2.5,1.25,.49,0x95543b);
      add('planter',side,back-1.93,.88,.9,.69,0x63867b);
      add('shelf',-side*.52,-d*.31,2.65,.72,1.47,0x533e44);
      add('desk',-side*.52,-.82,2.8,1.26,.88,0x92543a);
      chair(-side*.52,-2.05,0xd39754);
    }
    add('sofa', side * 0.8, back - 0.1, 1.45, 2.25, 0.83);
    add('table', side * 0.59, -d / 6 + offset, 1.25, 1.25, 0.76);
    add('bed', -side * 0.73, back + 0.15, 1.6, 1.85, 0.49, 0xd7b9a9);
    add('shelf', -side, -d / 5 + offset, 0.9, 1.5, 1.28);
    if (d > 10.5 && w > 10) {
      add('partition', -side * 0.8, back - 2, 3.2, 0.18, 2.28, wallColor);
      add('kitchen', side * 0.74, -d / 2 + 0.78, 2.6, 0.95, 0.94);
    }
  }
  add('cabinet', -direction * (w / 2 - 0.63), -d / 2 + 0.67, 0.65, 0.53, 0.87);
  const room = {
    id, name:shop?.title || name, kind, district: building.district, w, d, fixtures, food, wallColor, floorColor,
    seats: fixtures.filter(item => item.kind === 'chair' || item.kind === 'sofa'),
    spawn: { x: 0, z: -d / 2 + 1.75, heading: 0 },
    exit: { x: 0, z: -d / 2 + 0.8 }
  };
  if(id==='b:-3:1:1')Object.assign(room,{wallColor:0x39414c,floorColor:0x513540});
  if(kind==='cinema'){
    Object.assign(room,{wallColor:0x3a213d,floorColor:0x221d34});
    // Leave the central aisle and the nearest pair of seats open. A single
    // set of reservations drives the audience and the player's seat picker.
    for(const index of [1,9,14,19,28,32,37,45])room.seats[index].reserved=true;
    room.seats.forEach((chair,i)=>{
      // Front row A, numbered from left to right when looking at the screen.
      const row='DCBA'[Math.floor(i/12)], place=i%12;
      Object.assign(chair,{auditorium:true,number:row+(place<6?7+place:12-place),
        heading:Math.atan2(-chair.x,back-chair.z)});
    });
    room.spawn.z=room.exit.z+2.20;
  }
  rooms.set(id, room);
  return room;
}
