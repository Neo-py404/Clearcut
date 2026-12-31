import { BLOCK, TILE, APARTMENT_IDS, buildingFor, buildingsFor, cityRoadWidth, districtFor, militaryZone, publicSpaceFor, greenLink, greenWalk, greenJunction, civicSites,
  isLand, isMilitary, isRoad, isRunway, places, propsFor, waterways, gardenWalk, berths, entranceFor } from './map.mjs';
import { countryRoads, trails, railLine, trainStops, trainAt, outline, summits, bridges, lookouts } from './island.mjs';
import { forestPins } from './pinewood-sites.mjs';
import { portals } from './premises.mjs';
import { walkingRoute } from './trail.mjs';
import {outerPins,outerShores,islandPort,south,haven,lot,lookout,trolley} from './outer-islands.mjs';
import {flightConnection,flightPose} from './island-flights.mjs';
import { mergeRoute } from './fleet.mjs';
import { sideGames } from './side-games.mjs';
import { parkingSpaces } from './parking.mjs';
import { carDealer } from './car-dealer.mjs';
import { isCityFringe, cityAttractions } from './map.mjs';
import { countryHomes, hamlets, countryBlock } from './outskirts.mjs';
import {bridgeDeck,harborBridge} from './harbor-span.mjs';
import { lichtBlocks } from './licht.mjs';
import { crossingPoint, travelPins, scheduledTram, railChoice, channelRoute, cableStops, ferryStops, isAcross, tramDistance, trackAt } from './licht-routes.mjs';
import {sandEdge,surfGates} from './strand.mjs';
import {wrecks} from './dive.mjs';
import {metroLines,metroStops,metroLine,metroTransfer,metroRoute,metroDestination,metroLink,busConnection} from './metro.mjs';
import {railDelay} from './rail-incident.mjs';
import {travelBlock} from './crossing.mjs';
import { drawLichtChart, mountainRoute, westMapLabels } from './licht-map.mjs';

export const quarterPins=[
  {id:'quarter:kanal',name:'Kanalhof',kind:'quarter',x:-151,z:87},
  {id:'b:0:0:store',name:'Innenstadt · Marktgasse',kind:'quarter',...buildingFor('b:0:0:store').door},
  ...countryHomes.filter(b=>b.number===1).map(b=>({id:b.id,kind:'quarter',name:hamlets[b.district],...b.door}))
];

const civicPins = Object.entries(civicSites).map(([kind,id]) => {
  const {name, door:{x,z}} = buildingFor(id);
  return {id,kind,name,x,z};
}).concat(cityAttractions,bridges.map(({name,x,z},i)=>({id:'bridge:'+i,name,x,z,kind:'bridge'})));
civicPins.push(harborBridge);
const passagePins = portals.map(p => ({...p, kind:'passage'}));
const gamePins = sideGames.map(({id,title,x,z,place}) => ({id:'game:'+id,kind:'game',name:title+' · '+place,title,x,z}));
const naturePins=[...lookouts,...forestPins];
export const islandSites = [
  ...civicPins,...passagePins,...gamePins,...naturePins,...outerPins,
  ...trainStops.map(({id,kind,name,title,x,z}) => ({id,kind,name,title,x,z}))
];

const navy = '#131d34', ink = '#0d172b', mint = '#80f5cc', cream = '#fff1cd';
const gold = '#ffbe51', cyan = '#79d8f0', sea = '#1a6478', shallow = '#288795';
const districts = {
  center: '#564961', coast: '#41536b', heights: '#344f51', residential: '#3a5560',
  market: '#654b5d', beach: '#ac8860', airfield: '#435265', base: '#4d5352',
  docks: '#4b4b60', park: '#326354', boulevard: '#4b4960'
};
const roofs = {
  house: '#b18b79', apartments: '#9692a2', shop: '#d28b68', warehouse: '#71909c',
  office: '#8588ad', cafe: '#d39771'
};
const commonColors = {
  grove: '#357a5d', court: '#4b886b', garden: '#459772', square: '#579077',
  play: '#61986b', wharf: '#687384', bazaar: '#a66756'
};

// Roads define the edge of the neighbourhood. At island scale show roofs and
// pockets of woodland directly on land so the hills meet the outer streets.
const overviewRoofs = {
  coast: '#73958f', heights: '#88a78a', center: '#a89499', residential: '#89a29b',
  market: '#ad8983', beach: '#cfb37a', airfield: '#83999d', base: '#85866a',
  docks: '#908893', park: '#519775', boulevard: '#979ca3'
};
const overviewNames = {
  pizzeria: 'Pizzeria', garage: 'Werkstatt', mall: 'Marina Center', station: 'Nordbahnhof',
  beach: 'Muschelstrand', park: 'Seepark', airport: 'Flughafen', military: 'Sperrgebiet'
};
const captions = [
  ['WESTKAI', -200, 118], ['NORDHANG', 230, 264], ['SONNENHÖFE', 320, -166],
  ['INNENSTADT', 1, -108], ['MARKTVIERTEL', 192, -75], ['INDUSTRIEHAFEN', -136, -342],
  ['KRISTALLGRAT', 345, 768], ['KUPFERTAL', 734, 169], ['SÜDKAP', -42, -711]
];
const finitePoint = point => Number.isFinite(point?.x) && Number.isFinite(point?.z);
const validZoom = value => Number.isFinite(value) && value > 0 ? value : 1;

const gap = (a, b) => Math.hypot(b.x - a.x, b.z - a.z);
let streetEdges;
const directions = [];

// A small, static graph of street intersections. Sample the whole block so
// that an inlet, runway or fenced compound can break an otherwise valid edge.
function streets() {
  if (streetEdges) return streetEdges;
  streetEdges = [];
  const nodes = new Map();
  function node(x, z) {
    const key = x + '/' + z;
    if (!nodes.has(key)) nodes.set(key, { x, z, links: [] });
    return nodes.get(key);
  }
  function connect(x, z, dx, dz) {
    for (let i = 0; i <= BLOCK; i += 2) {
      const u = x + i * dx, v = z + i * dz;
      if (!isRoad(u, v) || isRunway(u, v) || isMilitary(u, v)
        || !isLand(u - 2, v - 2) || !isLand(u + 2, v + 2)) return;
    }
    const a = node(x, z), b = node(x + dx * BLOCK, z + dz * BLOCK);
    a.links.push(b);
    b.links.push(a);
    streetEdges.push({ a, b, dx, dz, length: BLOCK });
  }
  for (let i = -TILE; i <= TILE; i++) for (let j = -TILE; j <= TILE; j++) {
    connect(i * BLOCK, j * BLOCK, 1, 0);
    connect(i * BLOCK, j * BLOCK, 0, 1);
  }
  connect(-8*BLOCK,0,1,0);
  for (const {cx,cz} of lichtBlocks) {
    if(cityRoadWidth(cx,cz,true))connect(cx*BLOCK,cz*BLOCK,1,0);
    if(cityRoadWidth(cx,cz,false))connect(cx*BLOCK,cz*BLOCK,0,1);
  }
  for (const { points } of countryRoads) for (let i = 1; i < points.length; i++) {
    const u = points[i - 1], v = points[i], a = node(u.x, u.z), b = node(v.x, v.z);
    const length = gap(a,b);
    a.links.push(b);
    b.links.push(a);
    streetEdges.push({ a, b, length, dx: (b.x-a.x)/length, dz: (b.z-a.z)/length });
  }
  return streetEdges;
}

// A door can face away from the closest road. Prefer a clear final walk.
function openApproach(a, b) {
  const steps = Math.ceil(gap(a, b));
  for (let i = 0; i <= steps; i++) {
    const t = i / (steps || 1), x = a.x + (b.x - a.x) * t, z = a.z + (b.z - a.z) * t;
    if (!isLand(x, z) || isMilitary(x, z) || isRunway(x, z)) return false;
    const cx = Math.floor(x / BLOCK), cz = Math.floor(z / BLOCK);
    const covers = p => Math.abs(p.x - x) < p.w / 2 + 0.49 && Math.abs(p.z - z) < p.d / 2 + 0.49;
    if (buildingsFor(cx, cz).some(covers) || propsFor(cx, cz).some(covers)) return false;
  }
  return true;
}

function access(point, destination) {
  const choices = [];
  const range = destination ? BLOCK : gap(point,berths.dock)<=16 ? 31 : 14;
  for (const edge of streets()) {
    const { a, dx, dz, length } = edge;
    const t = Math.min(length, Math.max(0, (point.x - a.x) * dx + (point.z - a.z) * dz));
    const x = a.x + t * dx, z = a.z + t * dz;
    const cost = (point.x - x) ** 2 + (point.z - z) ** 2;
    if (cost <= range ** 2) choices.push({ edge, x, z, cost });
  }
  choices.sort((a, b) => a.cost - b.cost);
  return choices.find(p => (!destination && p.cost <= 36) || openApproach(p, point))
    ?? (destination ? choices[0] : null);
}

// Reverse search per destination, reused while driving, including after a
// missed turn. Retain just the selected pin and current mission at a time.
function towards(goal) {
  const cached = directions.find(d => d.x === goal.x && d.z === goal.z);
  if (cached) return cached;
  const end = access(goal, true), costs = new Map(), next = new Map();
  const result = { x: goal.x, z: goal.z, end, costs, next };
  directions.unshift(result);
  if (directions.length > 2) directions.pop();
  if (!end) return result;
  const queue = [end.edge.a, end.edge.b].sort((a, b) => gap(a, end) - gap(b, end));
  for (const node of queue) costs.set(node, gap(node, end));
  for (let i = 0; i < queue.length; i++) {
    const node = queue[i];
    for (const adjacent of node.links) {
      const cost = costs.get(node) + gap(node,adjacent);
      if (cost >= (costs.get(adjacent) ?? Infinity)) continue;
      costs.set(adjacent, cost);
      next.set(adjacent, node);
      queue.push(adjacent);
    }
  }
  return result;
}

// Only street segments are solid. The approach before/after them is a bearing,
// including custom pins placed in water or inside a building.
export function streetRoute(state, goal) {
  if (!finitePoint(goal) || !finitePoint(state) || !state.inCar || state.interior ||
    ['plane', 'helicopter', 'boat','jetski'].includes(state.rideType) || gap(state, goal) < 24) return null;
  const { end, costs, next } = towards(goal);
  if (!end) return null;
  const start = access(state, false);
  if (!start) return null;
  const points = [{ x: start.x, z: start.z }];
  const append = ({ x, z }) => {
    const prev = points.at(-1), before = points.at(-2);
    if (prev.x === x && prev.z === z) return;
    if (before && ((before.x === x && prev.x === x) || (before.z === z && prev.z === z))) points.pop();
    points.push({ x, z });
  };
  if (start.edge !== end.edge) {
    const { a, b } = start.edge;
    if (!costs.has(a)) return null;
    let node = gap(start, a) + costs.get(a) < gap(start, b) + costs.get(b) ? a : b;
    while (node) {
      append(node);
      node = next.get(node);
    }
  }
  append(end);
  if (points.length < 2) return null;
  let distance = gap(state, start) + gap(end, goal);
  for (let i = 1; i < points.length; i++) distance += gap(points[i - 1], points[i]);
  const steering = points.find(p => gap(state, p) > 8);
  return steering ? { points, distance, next: steering } : null;
}

// The map, HUD and ground markers all use the same navigation decisions.
// Preserve streetRoute's street-only result for vehicle simulations.
export function navigationRoute(state,goal,ground=false) {
  if (!finitePoint(state) || !finitePoint(goal) || state.interior) return null;
  if(state.swing||state.crossing)return null;
  // Never draw a walking trail from a moving bus across the city. For a
  // pinned interchange, the bus panel, radar and arrows follow the same leg.
  if(state.busRide&&goal.id&&state.journal?.waypoint?.id===goal.id){
    const link=busConnection(state);
    if(link){
      const {stop,station,service,to,path,walk}=link,b=state.busRide;
      const onward={metro:station,metroEnd:to,metroPath:path,flight:flightConnection(state,goal)};
      if(b.atStop)return {...onward,points:[stop,station],next:station,distance:walk,hint:service.id+' · Ab Haltestelle'};
      const nav=streetRoute({x:b.x,z:b.z,inCar:true,rideType:'bus'},stop);
      return {...onward,points:nav?.points||[stop],next:nav?.next||stop,distance:nav?.distance??gap(b,stop),
        hint:stop.title+' · '+service.id};
    }
  }
  if(state.inCar&&(state.rideType==='boat'||state.rideType==='jetski'))return channelRoute(state,goal);
  if(state.inCar&&goal.id==='inver'){
    const departure=mergeRoute(state,goal);
    if(departure)return departure;
  }
  if(!state.inCar || !['plane','helicopter','boat','jetski'].includes(state.rideType)){
    const toward=(via,hint)=>{
      const nav=state.inCar?streetRoute(state,via):walkingRoute(state,via);
      const fallback={points:[{x:state.x,z:state.z},via],next:via,distance:gap(state,via)};
      return {...(nav||fallback),hint,via};
    };
    const flight=flightConnection(state,goal);
    if(flight){
      // A through train to the airport also works from Lichtbrück. Keep
      // the original island pin so the last leg leads to the check-in.
      const gate=flight.from===south&&metroTransfer(state,goal);
      if(gate&&state.film&&!travelBlock(state)){
        const end=metroDestination(goal),metroPath=metroRoute(gate.id,end.id);
        return {...toward(gate,metroLink(metroPath).id+' · Flughafen'),metro:gate,metroEnd:end,metroPath,flight};
      }
      if(flight.from===south&&isAcross(state))return navigationRoute(state,south.desk,ground);
      return {...toward(flight.via,flight.hint),flight};
    }
    if(islandPort(state.x,state.z)!==south)return walkingRoute(state,goal);
    // This is a view from the opposite ridge. A walking trail to the balcony
    // would lead players right out of the 100 m assignment area.
    if(goal.balcony&&goal.lookout){
      if(gap(state,goal.lookout)>5)return toward(goal.lookout,'Zum Fernrohr');
      return {points:[],next:goal,distance:gap(state,goal),hint:'Balkon · Visier'};
    }
    if(goal.beast&&gap(state,goal)<26)return {points:[],next:goal,distance:gap(state,goal),hint:'Zur Lichtung schauen'};
    const gate=metroTransfer(state,goal);
    if(gate&&state.film&&!travelBlock(state)){
      const end=metroDestination(goal);
      const metroPath=metroRoute(gate.id,end.id);
      const hint=end.id===goal.id?gate.name:metroLink(metroPath).id+' · '+gate.label;
      return {...toward(gate,hint),metro:gate,metroEnd:end,metroPath};
    }
    const [base,summit]=cableStops;
    const hereMountain=state.x< -440&&state.z>=420;
    const thereMountain=goal.x< -440&&goal.z>=420;
    if(hereMountain&&!state.inCar){
      const target=thereMountain?goal:base;
      if(gap(state,summit)<4.3 && (target===base||target.id===base.id))return toward(summit,'Gondel ins Tal');
      if(gap(state,base)<4.3 && target.id===summit.id&&!target.walk)return toward(base,'Gondel zum Gipfel');
      const path=mountainRoute(state,target);
      if(path)return {...path,hint:thereMountain?'Höhenweg':'Talstation'};
    }
    const dock=crossingPoint(state,goal);
    if(state.inCar&&(dock||bridgeDeck(state.x,state.z)||bridgeDeck(goal.x,goal.z))){
      const road=streetRoute(state,goal);
      if(road)return {...road,hint:'Über die Inverbrücke'};
    }
    if(dock&&!state.inCar&&!bridgeDeck(state.x,state.z)&&!bridgeDeck(goal.x,goal.z)){
      return {...toward(dock,'Zur Fähre'),transfer:dock};
    }
    if(goal.roof&&goal.roof!==state.onRoof){
      const roof=buildingFor(goal.roof);
      if(roof&&!state.inCar){
        if(state.voyage?.wear&&gap(state,goal)<=128){
          return {points:[],next:goal,distance:gap(state,goal),hint:'Haken · '+Math.round(roof.h)+' m hoch'};
        }
        if(!state.onRoof)return toward({x:roof.x,z:roof.z+roof.d*.5+1.48},'Zur Dachleiter');
      }
    }
    if(goal.boat&&!state.inCar&&isAcross(state)){
      const vessels=[state.parked,...(state.fleet||[])].filter(v=>v?.rideType==='boat'&&isAcross(v));
      const boat=vessels.sort((a,b)=>gap(goal,a)-gap(goal,b))[0];
      if(boat){
        const berth=Math.abs(boat.x+720)<10?{x:state.x< -720?-731:-709,z:boat.z}:
          {x:boat.x,z:Math.round(boat.z/60)*60+(state.z>boat.z?11:-11)};
        return toward(berth,'Zum Boot am Ufer');
      }
    }
    const rail=railChoice(state,goal);
    if(rail)return {...toward(rail.from,'L → '+rail.to.name),rail};
    if(!hereMountain&&thereMountain&&isAcross(state)){
      return toward(base,goal.walk?'Zum Höhenweg':'Zur Talstation');
    }
  }
  if (!state.inCar) return walkingRoute(state,goal);
  if (['plane','helicopter','boat','jetski'].includes(state.rideType)) return null;
  const nav=streetRoute(state,goal);
  if(!ground)return nav;
  const here={x:state.x,z:state.z};
  if(!nav) {
    const d=gap(here,goal);
    return d<24 && openApproach(here,goal) ? {points:[here,goal],distance:d,next:goal} : null;
  }
  if(openApproach(here,nav.points[0]))nav.points.unshift(here);
  if(openApproach(nav.points.at(-1),goal))nav.points.push(goal);
  return nav;
}

function path(ctx, points, color, width, closed = false) {
  ctx.beginPath();
  for (const [i, point] of points.entries()) {
    if (!i) ctx.moveTo(...point);
    else ctx.lineTo(...point);
  }
  if (closed) ctx.closePath();
  if (width) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
  } else {
    ctx.fillStyle = color;
    ctx.fill();
  }
}

function dot(ctx, x, y, r, color) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
}

function drawMetro(ctx,toPixel){
  const paint=line=>'#'+line.color.toString(16).padStart(6,'0');
  for(const line of metroLines){
    const points=line.stations.map(stop=>{const p=toPixel(stop.x,stop.z);return [p.x,p.y];});
    path(ctx,points,ink,6);
    path(ctx,points,paint(line),3);
  }
  // The Park / Höhenweg link serves two routes. Give both colours equal
  // width, including at the smallest overview scale.
  const [north,ridge]=['M2','M4'].map(id=>metroLines.find(line=>line.id===id));
  const [a,b]=ridge.stations.filter(stop=>stop.lines.includes(north.id)).map(stop=>toPixel(stop.x,stop.z));
  if(!a||!b)return;
  const scale=2/Math.max(.01,Math.hypot(b.x-a.x,b.y-a.y));
  const dx=(b.y-a.y)*scale,dy=(a.x-b.x)*scale;
  path(ctx,[[a.x,a.y],[b.x,b.y]],ink,10);
  path(ctx,[[a.x+dx,a.y+dy],[b.x+dx,b.y+dy]],paint(north),3);
  path(ctx,[[a.x-dx,a.y-dy],[b.x-dx,b.y-dy]],paint(ridge),3);
}

function chart(ctx, view, compact) {
  const { width, height, scale, toPoint, toPixel } = view;
  const from = toPoint(0, height), to = toPoint(width, 0);
  const rect = (x, z, w, d, color) => {
    if (x + w < from.x || z + d < from.z || x > to.x || z > to.z) return;
    const point = toPixel(x, z + d);
    ctx.fillStyle = color;
    ctx.fillRect(point.x, point.y, w * scale, d * scale);
  };
  ctx.fillStyle = sea;
  ctx.fillRect(0, 0, width, height);
  const pixel = (x,z) => {
    const p = toPixel(x,z);
    return [p.x,p.y];
  };
  const line = (points,color,w) => {
    const span = [];
    const flush = () => {
      if (span.length >= 2) path(ctx,span,color,w);
      span.length = 0;
    };
    for (const { x,z } of points) {
      if (x < from.x-20 || x > to.x+20 || z < from.z-20 || z > to.z+20) flush();
      else span.push(pixel(x,z));
    }
    flush();
  };
  const overview = !compact && scale < .69;
  if (!compact) {
    const ripple = Math.max(28,Math.round(45/scale));
    for (let x = Math.floor(from.x/ripple)*ripple; x<to.x; x+=ripple)
      for (let z = Math.floor(from.z/ripple)*ripple; z<to.z; z+=ripple) {
        const p = toPixel(x+.27*ripple*Math.sin(z*.045),z+.24*ripple*Math.cos(x*.1));
        path(ctx,[[p.x-7,p.y],[p.x-4,p.y+1.8],[p.x,p.y],[p.x+4,p.y+1.8],[p.x+7,p.y]],'#28798c',1.4);
      }
  }
  const coastLine = outline.map(([x,z]) => pixel(x,z));
  path(ctx,coastLine,'#227589',scale*82,true);
  path(ctx,coastLine,shallow,scale*42,true);
  path(ctx,coastLine,'#e3be81',scale*13,true);
  path(ctx,coastLine,'#37775d',0,true);
  for(const {stop:a,points} of outerShores){
    if(a.x+234<from.x||a.x-234>to.x||a.z+153<from.z||a.z-153>to.z)continue;
    const strip=points.map(([x,z])=>pixel(x,z));
    path(ctx,strip,shallow,scale*39,true);
    path(ctx,strip,'#ebc98e',scale*17,true);
    path(ctx,strip,a===haven?'#48845e':'#5c8059',0,true);
    const half=a===haven?7:12;
    rect(a.x-a.halfWidth,a.runZ-half,2*a.halfWidth,half*2,'#3b4452');
    rect(a.x-a.halfWidth+3,a.runZ-1,2*a.halfWidth-6,2,'#dec796');
    rect(a.x-29,a.runZ+half,42,a.z-a.runZ-half+4,'#788678');
    rect(a.desk.x-6,a.z-8,12,7,'#39697b');
    if(a===haven)rect(lot.x-6,lot.z+6,12,9,'#df9463');
  }
  if(from.x< -270&&to.x> -310&&from.z<386&&to.z>50){
    const edge=sandEdge.map(p=>pixel(p.x,p.z));
    path(ctx,edge,'#71c9bf',6*scale);
    path(ctx,edge,'#f0cf8b',0,true);
  }
  if (!compact) {
    // Irregular forest bands follow the pinewood, the pass and the south ridge.
    for (const [x,z,w,d] of [[640,348,116,178],[191,649,183,94],[369,-579,165,53],[-131,-567,93,63],[666,-182,83,170]]) {
      if (x-w*1.2>to.x || x+w*1.2<from.x || z-d*1.2>to.z || z+d*1.2<from.z) continue;
      const border = Array.from({ length: 32 }, (_,i) => {
        const a = i * Math.PI / 16, r = 1 + .126 * Math.sin(7*a+x) + .07 * Math.cos(11*a+z);
        return pixel(x+w*r*Math.cos(a),z+d*r*Math.sin(a));
      });
      path(ctx,border,'#286550',0,true);
    }
  }
  for (const [x,z,h,w,d] of summits) {
    if (x+w < from.x || x-w > to.x || z+d < from.z || z-d > to.z) continue;
    for (const [size,color] of [[.95,'#386551'],[.66,'#42634f'],[.43,'#707552'],[.24,'#ad936b'],[.12,h>90?'#f2dfbc':'#c4aa7a']]) {
      const contour = Array.from({ length: 18 },(_,i) => {
        const t=i*Math.PI/9, r=size*(1+.1*Math.sin(5*t+x));
        return pixel(x+Math.cos(t)*w*r,z+Math.sin(t)*d*r);
      });
      path(ctx,contour,color,0,true);
      if (h > 50) path(ctx,contour,'#91aa7b',.68,true);
    }
  }
  for (const road of countryRoads) line(road.points,navy,Math.max(2.8,road.width*scale+1.5));
  for (const road of countryRoads) line(road.points,road.width>9 ? '#d9a673' : '#84979a', Math.max(1.3,road.width*scale));
  for(const span of bridges) {
    line(span.points,'#563052',Math.max(3,span.line.width*scale+2));
    line(span.points,'#ffc56c',Math.max(1.9,span.line.width*scale));
  }
  ctx.setLineDash([3,3]);
  for (const trail of trails) line(trail.points,'#ffda96',Math.max(1.3,trail.width*scale));
  ctx.setLineDash([]);
  // The villages, their driveways and the district map share physical lots.
  const paintHome = b => {
    const color=({villa:'#ffdda4',cottage:'#d6946b',lodge:'#deab80',terrace:'#dc9c87'})[b.style];
    line(b.lane,'#acb18a',Math.max(1,2.1*scale));
    rect(b.x-b.w/2-1.5,b.z-b.d/2-1.5,b.w+3,b.d+3,'#203f40');
    rect(b.x-b.w/2,b.z-b.d/2,b.w,b.d,color);
    if(scale>1) rect(b.x-.82,b.door.z,1.64,2,cream);
  };
  if(!compact) for(const b of countryHomes) paintHome(b);
  else for(let x=Math.floor(from.x/BLOCK)-1;x<=Math.floor(to.x/BLOCK)+1;x++)
    for(let z=Math.floor(from.z/BLOCK)-1;z<=Math.floor(to.z/BLOCK)+1;z++)
      for(const b of countryBlock(x,z)) paintHome(b);
  // Clip work to the visible cells. Compact HUD redraws only touch nearby blocks.
  const west = Math.max(-5, Math.floor(from.x / BLOCK)), east = Math.min(TILE, Math.floor(to.x / BLOCK));
  const south = Math.max(-TILE, Math.floor(from.z / BLOCK)), north = Math.min(TILE, Math.floor(to.z / BLOCK));
  for (let i = west; i <= east; i++) for (let j = south; j <= north; j++) {
    const x = i * BLOCK, z = j * BLOCK;
    const coast = i === -5, left = coast ? -270 : x;
    const district = districtFor(i, j), color = districts[district];
    const apron = district === 'base' || district === 'airfield' || district === 'beach';
    const l = apron ? 0 : cityRoadWidth(i,j,false)/2, r = apron ? 0 : cityRoadWidth(i+1,j,false)/2;
    const s = apron ? 0 : cityRoadWidth(i,j,true)/2, n = apron ? 0 : cityRoadWidth(i,j+1,true)/2;
    const fringe=isCityFringe(i,j);
    if(!fringe) {
      if(!overview) rect(left+l,z+s,x+BLOCK-left-l-r,BLOCK-s-n,color);
      else if(coast || apron || district==='docks') rect(left,z,x+BLOCK-left,BLOCK,color);
    } else if(!compact) {
      for(const tree of propsFor(i,j)) if(tree.kind==='tree') {
        const centre=toPixel(tree.x,tree.z);
        dot(ctx,centre.x,centre.y,Math.max(1.4,5.5*scale),'#2b6046');
      }
    }
    // Leave service lanes thin at island scale so the arterials stand out.
    const stroke = half => !overview || half>6 ? half : half>5 ? 3.5 : 2;
    const ink = half => !overview ? navy : half>6 ? '#d6a576' : half>5 ? '#243e49' : '#284e4b';
    if (l) rect(x-stroke(l),z-l,2*stroke(l),BLOCK+2*l,ink(l));
    if (s) rect(left-s,z-stroke(s),x+BLOCK-left+2*s,2*stroke(s),ink(s));
    const plan = publicSpaceFor(i, j);
    if (plan) {
      const { x: u, z: v, w, d, kind } = plan;
      rect(u - w / 2, v - d / 2, w, d, commonColors[kind]);
      if (kind === 'wharf') {
        rect(u - 4, v - 12, 8, 24, '#404359');
        rect(u - 16, v, 8, 6, '#4f9ca5');
        rect(u + 10, v - 6, 8, 4, '#ba7660');
      } else if (kind === 'play') {
        rect(u - 14.5, v - 3, 9, 12, '#e7af6e');
        rect(u + 3.5, v - 8, 16, 8, '#c77464');
      } else if (kind === 'bazaar') {
        rect(u - 22, v - 2.5, 44, 5, '#e9b67c');
        if (!compact) for (const dx of [-14, -7, 7, 14]) rect(u + dx - 2, v + 3, 4, 4, cream);
      } else {
        rect(u - w / 2, (plan.crossZ ?? v) - 2, w, 4, '#8ca775');
        rect(u - 2, v - d / 2, 4, d, '#8ca775');
        if (kind === 'square' || kind === 'garden') {
          const p = toPixel(kind === 'garden' ? 32 : u, kind === 'garden' ? -42 : v);
          dot(ctx, p.x, p.y, scale * 8, '#d4a682');
          dot(ctx, p.x, p.y, scale * 4, '#5ab6bc');
        }
      }
    }
    if (!apron && !compact && scale > 0.88) {
      if (l) rect(x - 0.38, z + 8, 0.76, 44, '#364361');
      if (s) rect(left + 8, z - 0.38, x + BLOCK - left - 16, 0.76, '#364361');
    }
    for (const b of buildingsFor(i, j)) {
      const u = b.x - b.w / 2, v = b.z - b.d / 2;
      const key = b.civic || b.id.endsWith(':landmark') || APARTMENT_IDS.includes(b.id);
      const roof = i===-3 && j===1 ? '#de755e' : overview ? overviewRoofs[district] : roofs[b.kind] ?? '#73758b';
      rect(u, v, b.w, b.d, key ? '#e5ba76' : roof);
      if (!compact && scale > 0.75) {
        rect(u, v, b.w, 1.65, '#302b43');
        if (scale > 1.6) rect(b.door.x - 0.76, b.door.z, 1.52, 1.65, cream);
      }
    }
  }
  // Both sides of the boundary must be painted before the continuous paths.
  const walks = [];
  for (let i = west-1; i <= east+1; i++) for (let j = south-1; j <= north+1; j++) {
    const x = i*BLOCK, z = j*BLOCK;
    if (greenJunction(i,j)) rect(x-8.5,z-8.5,17,17,'#52905e');
    for (const horizontal of [false,true]) if (greenLink(i,j,horizontal)) {
      if (horizontal) rect(x+6.55,z-8.5,46.9,17,'#52905e');
      else rect(x-8.5,z+6.55,17,46.9,'#52905e');
      walks.push(greenWalk(i,j,horizontal));
    }
  }
  for (const walk of walks) line(walk,'#dbba89',Math.max(overview ? .8 : 1.2,2.32*scale));
  if(!compact) for(const x of [44,82,102,151]) rect(x-3,10,6,2.8,'#ffbd6a');
  for (const a of waterways) rect(a.x - a.w / 2, a.z - a.d / 2, a.w, a.d, shallow);
  rect(-244.3,420,8.6,60,navy);
  rect(-240,415.7,60,8.6,navy);
  rect(-270,438,26,4,'#b58361');
  rect(10, -403, 340, 26, '#283147');
  for (let i = 20; i < 350; i += 23) rect(i, -391, 12, 2, '#acb7be');
  rect(319, -342, 20, 20, '#26384c');
  rect(324, -338, 2, 12, gold);
  rect(332, -338, 2, 12, gold);
  rect(324, -333, 10, 2, gold);
  if (!overview && to.z>=365 && from.z<=415) for (const s of [-1,1]) {
    const walk = Array.from({length:57},(_,i)=>({x:126+3*i,z:gardenWalk(126+3*i,s)}));
    line(walk,'#d5b27b',Math.max(1.3,3*scale));
  }
  rect(131, 378, 38, 24, '#c4805b');
  rect(133, 380, 34, 20, '#367572');
  rect(149, 380, 2, 20, '#f4c886');
  rect(192, 378, 26, 28, '#bf895f');
  rect(369, 368, 42, 44, '#94634d');
  const { minX, maxX, minZ, maxZ } = militaryZone;
  rect(minX, minZ, maxX - minX, 2, '#de8368');
  rect(minX, maxZ - 2, 44, 2, '#de8368');
  rect(maxX - 44, maxZ - 2, 44, 2, '#de8368');
  for (const x of [minX, maxX - 2]) rect(x, minZ, 2, maxZ - minZ, '#de8368');
  line(railLine,ink,Math.max(2.8,scale*5));
  ctx.setLineDash([5,3]);
  line(railLine,'#f6b66e',Math.max(1.48,scale*2));
  ctx.setLineDash([]);
  drawLichtChart(ctx,view,{rect,path,dot,pixel,from,to,compact});
  if(from.x< -239&&to.x> -481){
    const span=Array.from({length:25},(_,i)=>({x:-480+i*10,z:0}));
    line(span,'#17253a',Math.max(3.2,scale*13));
    line(span,'#cc9c75',Math.max(1.7,scale*8));
    for(const x of [-420,-330])rect(x-2.6,-8,5.2,16,'#ec6549');
  }
}

function playerArrow(ctx, x, y, heading, size, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(heading);
  const polygon = [[0, -size], [size * 0.75, size * 0.75], [0, size * 0.47], [-size * 0.75, size * 0.75]];
  path(ctx, polygon, ink, 4, true);
  path(ctx, polygon, color, 0, true);
  ctx.restore();
}

function marker(ctx, point, type, color, radius) {
  const { x, y } = point;
  dot(ctx, x, y, radius + 1.6, ink);
  dot(ctx, x, y, radius, color);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(radius / 9, radius / 9);
  ctx.fillStyle = ink;
  if (type==='parking') {
    ctx.fillRect(-4,-6,2.5,12);
    path(ctx,[[-2,-5],[4,-5],[4,1],[-2,1]],ink,2.3);
  } else if(type==='crew'){
    dot(ctx,0,-2.9,2.45,ink);
    path(ctx,[[-4.8,4.4],[-4.8,2],[-2.6,.8],[2.6,.8],[4.8,2],[4.8,4.4]],ink);
  } else if(type==='wreck'){
    ctx.fillRect(-4,-5,1.6,11);
    path(ctx,[[-2.4,-5],[5,-5],[5,1],[-2.4,1]],ink);
    path(ctx,[[-2.4,-5],[-.48,-5],[5,-.7],[5,1],[3,1],[-2.4,-3.4]],color);
  } else if(type==='beach'){
    path(ctx,[[-6,1],[-4,-3],[0,-5],[4,-3],[6,1]],ink);
    ctx.fillRect(-1,0,2,5);
    ctx.fillRect(-5,4,10,1.6);
  } else if (type === 'home' || type==='quarter') {
    path(ctx, [[-6, 0], [0, -6], [6, 0], [4, 0], [4, 5], [1, 5], [1, 1], [-1, 1], [-1, 5], [-4, 5], [-4, 0]], ink);
  } else if (type === 'game') {
    ctx.fillRect(-6,-1,6,2);
    ctx.fillRect(-4,-3,2,6);
    dot(ctx,3.8,-2,1.6,ink);
    dot(ctx,2.3,2,1.6,ink);
  } else if (type === 'operation') {
    path(ctx,[[-1,-6],[4,-6],[1,-1],[5,-1],[-3,7],[-1,1],[-5,1]],ink);
  } else if (type === 'hospital') {
    ctx.fillRect(-5,-2,10,4);
    ctx.fillRect(-2,-5,4,10);
  } else if (type === 'passage') {
    path(ctx,[[-6,4],[-4,-2],[0,-6],[4,-2],[6,4],[2,4],[1,-1],[-1,-1],[-2,4]],ink);
  } else if (type === 'peak' || type === 'forest') {
    path(ctx,[[-6,4],[0,-6],[6,4]],ink);
    if (type==='peak') path(ctx,[[-2.5,-.5],[0,-4.5],[2.5,-.5],[.3,-1.7]],color);
    else ctx.fillRect(-1,3,2,3);
  } else if (type === 'bank' || type === 'museum' || type === 'justice') {
    path(ctx,[[-6,-2],[0,-6],[6,-2]],ink);
    for (const x of [-4,0,4]) ctx.fillRect(x-1,-1,2,5);
    ctx.fillRect(-6,4,12,1.5);
  } else if (type === 'nightMarket') {
    path(ctx,[[-4,-5],[4,-5],[6,0],[-6,0]],ink);
    ctx.fillRect(-4,1,8,4);
  } else if (type === 'train') {
    ctx.fillRect(-5,-5,10,8);
    ctx.fillRect(-4,4,8,1.4);
    ctx.fillStyle = color;
    ctx.fillRect(-3.4,-3.6,6.8,3.1);
  } else if(type==='metro'){
    path(ctx,[[-4.5,5],[-4.5,-4.5],[0,1],[4.5,-4.5],[4.5,5]],ink,2.34);
  } else if (type === 'bus') {
    ctx.fillRect(-5, -5, 2.5, 10);
    ctx.fillRect(2.5, -5, 2.5, 10);
    ctx.fillRect(-3, -1, 6, 2);
  } else if (type === 'car' || type === 'garage') {
    ctx.fillRect(-6, -1, 12, 4);
    ctx.fillRect(-5, 3, 2, 2);
    ctx.fillRect(3, 3, 2, 2);
    path(ctx, [[-4, -1], [-3, -4], [3, -4], [4, -1]], ink, 1.65);
  } else if (type === 'target') {
    path(ctx, [[0, -6], [5, -1], [0, 6], [-5, -1]], ink);
    dot(ctx, 0, -1, 1.7, color);
  } else if (type === 'police') {
    path(ctx, [[0, -6], [5, -4], [4, 2], [0, 6], [-4, 2], [-5, -4]], ink);
  } else if (type === 'airport' || type === 'plane') {
    path(ctx, [[0, -7], [1, -2], [6, 1], [6, 2], [1, 1], [1, 4], [3, 6], [-3, 6], [-1, 4], [-1, 1], [-6, 2], [-6, 1], [-1, -2]], ink);
  } else {
    dot(ctx, 0, 0, 3, ink);
  }
  ctx.restore();
}

function overlaps(a, b) {
  return a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
}

// One small snapshot for the phone. Keep both endpoints and any transfers
// inside the bezel, even on a long north-south trip. No per-frame redraws.
export function drawTripPreview(canvas,start,goal,via=[],mode='walk'){
  const ctx=canvas.getContext('2d');
  const {width,height}=canvas;
  const foot={...start,inCar:false};
  let pathPoints=via;
  if(mode==='walk')pathPoints=navigationRoute(foot,goal)?.points||[];
  else if(mode==='taxi'||mode==='car'){
    const taxi=mode==='taxi',pickup=taxi?start:via[0]||start,drop=taxi?via[0]||goal:goal;
    const drive=streetRoute({...pickup,inCar:true,rideType:taxi?'car':pickup.rideType},drop);
    pathPoints=[...(pickup===start?[]:[...(walkingRoute(foot,pickup)?.points||[]),pickup]),
      ...(drive?.points||[]),drop];
    if(drop!==goal&&gap(drop,goal)>4)pathPoints.push(...(walkingRoute({...foot,x:drop.x,z:drop.z},goal)?.points||[]));
  }
  const route=[start,...pathPoints,goal].filter(finitePoint);
  const xx=route.map(p=>p.x),zz=route.map(p=>p.z);
  const west=Math.min(...xx),east=Math.max(...xx),north=Math.max(...zz),south=Math.min(...zz);
  const scale=Math.min((width-58)/Math.max(east-west,1),(height-50)/Math.max(north-south,1),3.4);
  const cx=(west+east)/2,cz=(south+north)/2;
  const toPoint=(x,y)=>({x:cx+(x-width/2)/scale,z:cz-(y-height/2)/scale});
  const toPixel=(x,z)=>({x:width/2+(x-cx)*scale,y:height/2-(z-cz)*scale});
  ctx.save();
  ctx.lineJoin=ctx.lineCap='round';
  chart(ctx,{width,height,scale,toPoint,toPixel},true);
  ctx.fillStyle='#0a13334d';
  ctx.fillRect(0,0,width,height);
  const xy=route.map(p=>toPixel(p.x,p.z));
  const segments=xy.map(p=>[p.x,p.y]);
  path(ctx,segments,ink,7);
  ctx.setLineDash(['taxi','rail','bus'].includes(mode)?[6,6]:[]);
  path(ctx,segments,gold,4);
  ctx.setLineDash([]);
  for(const stop of via){
    const p=toPixel(stop.x,stop.z);
    dot(ctx,p.x,p.y,6,ink);dot(ctx,p.x,p.y,3.5,cream);
  }
  marker(ctx,xy.at(-1),'target',gold,13);
  playerArrow(ctx,xy[0].x,xy[0].y,start.heading||0,12,mint);
  ctx.restore();
}

export function drawDistrictMap(canvas, state, target, {
  zoom = 1, route = null, center = null, markers = [], compact = false, layer = '', crew = null
} = {}) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const { width, height } = canvas;
  const level = Math.max(0.5, validZoom(zoom));
  const marine=state.swimming||state.inCar&&(state.rideType==='boat'||state.rideType==='jetski');
  const span = marine?Math.max(2080,2*(Math.max(Math.abs(state.x-30),Math.abs(state.z-30))+58)):2080;
  const scale = (compact ? width / 160 : Math.max(1, Math.min(width, height) - 36) / span) * level;
  const focus = finitePoint(center) ? center : compact || level > 1 ? state : { x: 30, z: 30 };
  // Snapshot the camera so a later simulation tick cannot move the previous tap transform.
  const { x: originX, z: originZ } = focus;
  const toPoint = (u, v) => ({ x: originX + (u - width / 2) / scale, z: originZ - (v - height / 2) / scale });
  const toPixel = (x, z) => ({ x: width / 2 + (x - originX) * scale, y: height / 2 - (z - originZ) * scale });
  const view = { toPoint, toPixel, scale, width, height };
  const hitAreas = [];
  if (!compact) view.at = (x, y) => hitAreas.find(({box:b}) =>
    x >= b.x && x <= b.x+b.w && y >= b.y && y <= b.y+b.h)?.destination;
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  chart(ctx, view, compact);
  if(layer==='metro')drawMetro(ctx,toPixel);
  const player = toPixel(state.x, state.z);
  const placesInUse = new Set();
  const reserved = [{ x: player.x - 12, y: player.y - 12, w: 24, h: 24 },
    { x: width - 46, y: 0, w: 46, h: 52 }];
  const overview = !compact && level <= 1.5;
  const size = compact ? 14 : Math.round(Math.min(18, Math.max(14, width / 46)));
  const visible = (point, pad = 0) => point.x >= pad && point.y >= pad &&
    point.x < width - pad && point.y < height - pad;
  const free = box => box.x >= 5 && box.y >= 5 && box.x + box.w < width - 5 &&
    box.y + box.h < height - 5 && !reserved.some(other => overlaps(box, other));

  function label(text, p, color, radius, district = false) {
    if (!text || compact) return;
    const font = district ? size + 1 : size;
    ctx.font = '700 ' + font + 'px system-ui, sans-serif';
    const w = Math.ceil(ctx.measureText(text).width) + 12, h = font + 8;
    const offsets = district ? [[-w / 2, -h / 2], [-w / 2, -h * 1.6], [-w / 2, h * 0.6]] :
      [[radius + 3, -h / 2], [-w - radius - 3, -h / 2], [-w / 2, -h - radius - 3], [-w / 2, radius + 3],
       [radius + 1, -h - radius - 1], [-w - radius - 1, radius + 1], [radius + 1, radius + 1], [-w - radius - 1, -h - radius - 1]];
    for (const [dx, dy] of offsets) {
      const x = Math.round(p.x + dx), y = Math.round(p.y + dy);
      if (!free({ x, y, w, h })) continue;
      ctx.fillStyle = district ? '#132135ad' : '#0f192fef';
      ctx.fillRect(x, y, w, h);
      ctx.fillStyle = color;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, x + w / 2, y + h / 2);
      reserved.push({ x: x - 2, y: y - 2, w: w + 4, h: h + 4 });
      return { x, y, w, h };
    }
  }

  function pin(location, kind, color, text, radius, force = false, p = toPixel(location.x,location.z)) {
    if (!visible(p, radius)) return;
    const box = { x: p.x - radius, y: p.y - radius, w: 2 * radius, h: 2 * radius };
    if (!force && !free(box)) return;
    marker(ctx, p, kind, color, radius);
    reserved.push(box);
    const caption = label(text, p, color, radius);
    if (!compact && (location.name || text || location.label)) {
      const destination = { ...location, name: location.name || text || location.label };
      hitAreas.push({ box, destination });
      if (caption) hitAreas.push({ box: caption, destination });
    }
  }

  const goals = [target, route].filter(finitePoint);
  if (goals.length > 1 && ((target.id && target.id === route.id) ||
    (target.x === route.x && target.z === route.z))) goals.pop();
  for (const [i, goal] of goals.entries()) {
    placesInUse.add(goal.id);
    const color = i ? cream : gold, p = toPixel(goal.x, goal.z);
    const nav = navigationRoute(state, goal);
    const line = nav?.points.length ? nav.points.map(point => toPixel(point.x, point.z)) : null;
    const weight = i ? 1.5 : compact ? 4 : 3.5;
    if (line) {
      const pixels = line.map(q => [q.x, q.y]);
      if (!i) path(ctx, pixels, ink, weight + 2);
      path(ctx, pixels, color, weight);
    }
    ctx.setLineDash(line || i ? [2, 6] : [6, 6]);
    if (line) path(ctx, [[player.x, player.y], [line[0].x, line[0].y]], color, 2);
    let last = line?.at(-1) ?? player;
    if(nav?.rail||nav?.transfer||nav?.metro||nav?.flight){
      const part=[[last.x,last.y]];
      const add=q=>{last=toPixel(q.x,q.z);part.push([last.x,last.y]);};
      if(nav.flight){
        if(nav.metro)for(const p of nav.metroPath)add(p);
        add(nav.flight.via);
        for(let i=0;i<=24;i++)add(flightPose({...nav.flight,phase:i/24}));
        add(nav.flight.to);
      }else if(nav.metro){
        for(const p of nav.metroPath)add(p);
      }else if(nav.rail){
        const {from,to}=nav.rail,ds=tramDistance(from,to),segments=Math.ceil(Math.abs(ds)/14);
        for(let step=0;step<=segments;step++)add(trackAt(from.s+ds*step/segments));
        add(to);
      }else add(ferryStops.find(p=>p!==nav.transfer));
      ctx.setLineDash([8,4]);
      path(ctx,part,'#83ffed',compact?2.5:3);
      ctx.setLineDash([2,6]);
      for(const q of [part[0],part.at(-1)])dot(ctx,q[0],q[1],compact?3:5,'#83ffed');
    }
    path(ctx, [[last.x, last.y], [p.x, p.y]], color, i ? 1.5 : 2.5);
    ctx.setLineDash([]);
    if (visible(p, 14)) {
      pin(goal, 'target', color, goal.name ?? goal.label ?? 'Wegpunkt', compact ? 9 : 11, true);
    } else {
      let anchor = { x: width / 2, y: height / 2 }, out = p;
      if (line && visible(player, 17)) {
        anchor = player;
        for (const q of line) {
          if (!visible(q, 17)) { out = q; break; }
          anchor = q;
        }
      }
      const a = out.x - anchor.x, b = out.y - anchor.y;
      const factor = Math.min(a ? ((a > 0 ? width - 17 : 17) - anchor.x) / a : Infinity,
        b ? ((b > 0 ? height - 17 : 17) - anchor.y) / b : Infinity);
      const edge = { x: anchor.x + a * factor, y: anchor.y + b * factor };
      playerArrow(ctx, edge.x, edge.y, Math.atan2(a, -b), 10, color);
      reserved.push({ x: edge.x - 11, y: edge.y - 11, w: 22, h: 22 });
      label(Math.round(nav?.distance ?? gap(state, goal)) + ' m', edge, color, 11);
    }
  }
  if(!compact && layer!=='metro' && state.nordglas?.stage>=6){
    pin({x:-702.33,z:-108.5,name:'Nordglas · Ruine'},'target','#f9b66b','Nordglas · Ruine',9);
  }
  // A close unit can otherwise disappear entirely below the player arrow at
  // island scale. Keep the real tap target and lead the badge back to it.
  function responsePin(a,kind,color,name,radius){
    if(!finitePoint(a))return;
    const p=toPixel(a.x,a.z);
    if(!visible(p,radius))return;
    let badge=p;
    if(Math.hypot(p.x-player.x,p.y-player.y)<radius+15 ||
        kind==='crew'&&!free({x:p.x-radius,y:p.y-radius,w:2*radius,h:2*radius})){
      const angle=Math.atan2(p.y-player.y,p.x-player.x);
      const base=Math.hypot(p.x-player.x,p.y-player.y)<radius+15?player:p;
      for(const turn of [0,1,-1,2,-2,3]){
        const x=base.x+Math.cos(angle+turn)*(radius+21),y=base.y+Math.sin(angle+turn)*(radius+21);
        if(!free({x:x-radius,y:y-radius,w:2*radius,h:2*radius}))continue;
        badge={x,y};
        path(ctx,[[p.x,p.y],[x,y]],color,2);
        break;
      }
    }
    pin({x:a.x,z:a.z,id:a.id},kind,color,name,radius,true,badge);
  }
  const unit=state.police;
  if(state.stars && unit && !unit.released && !(unit.graceUntil>state.time)){
    if(unit.air && !unit.air.crash && unit.air.age>1)
      responsePin(unit.air,'helicopter','#9fd4ff','Polizeihelikopter',compact?9:12);
    if(unit.armour?.active&&unit.armour.emergency)
      responsePin(unit.armour,'car','#ff946c','Kettenpanzer',compact?9:12);
    if(unit.rapid?.active&&unit.rapid.emergency)
      responsePin(unit.rapid.officer||unit.rapid,'police','#e1a0ff',unit.rapid.officer?'Agentin Mira':'Einsatzwagen',compact?8:10);
  }
  if(crew&&!layer)for(const member of crew){
    responsePin(member,'crew',member.color,member.name,compact?8:10);
  }
  if(layer==='metro')for(const p of metroStops){
    const {x,y}=toPixel(p.x,p.z);
    if(p.lines.length>1){
      const other=metroLines.find(line=>line.id===p.lines[1]);
      dot(ctx,x,y,15.3,ink);
      dot(ctx,x,y,14,'#'+other.color.toString(16).padStart(6,'0'));
    }
    reserved.push({x:x-13,y:y-13,w:26,h:26});
  }
  if(compact||layer==='metro'||!layer&&!overview)for(const p of metroStops){
    if(placesInUse.has(p.id))continue;
    pin(p,'metro','#'+metroLine(p).color.toString(16).padStart(6,'0'),
      compact?'':p.label,compact?7:10,layer==='metro');
    placesInUse.add(p.id);
  }
  const showcase=layer==='scenes'||layer==='metro',focused=showcase||layer==='operations';
  if(focused){
    // Reserve every emblem before placing labels near adjacent sites.
    const pins=markers.filter(m=>(showcase||m.kind==='operation')&&!placesInUse.has(m.id));
    for(const m of pins){
      const {x,y}=toPixel(m.x,m.z);
      reserved.push({x:x-10,y:y-10,w:20,h:20});
    }
    for(const m of pins){
      pin(m,m.kind||(showcase?'car':'target'),showcase?'#ffcf7a':'#ff8b70',m.name,10,true);
      placesInUse.add(m.id);
    }
  }
  if (overview) {
    reserved.push({ x: player.x - 32, y: player.y - 32, w: 64, h: 64 });
  }
  if ((!layer||layer==='workshops')&&!placesInUse.has(carDealer.id)&&(!compact||gap(state,carDealer)<85)) {
    pin(carDealer,'car','#ffce65',compact?'':'Autohändler',9,true);
  }
  if (layer!=='metro' && finitePoint(state.parked) && !state.inCar) {
    const nearby = gap(state, state.parked) * scale < 26;
    pin(state.parked, 'car', state.parked.impounded?'#ffb154':cyan,
      nearby ? '' : state.parked.impounded ? 'Abschlepphof · $'+state.parked.impounded : 'Fahrzeug', compact ? 8 : 9, !nearby);
  }
  if (!layer && (compact ? state.inCar && Math.abs(state.speed)<12 || state.towNotices?.length : level>4)) {
    for (const spot of parkingSpaces()) {
      if (Math.abs(spot.x-originX)*scale>width/2 || Math.abs(spot.z-originZ)*scale>height/2) continue;
      pin(spot,'parking',spot.yard?'#ffb154':'#89cfff',spot.yard&&!compact?spot.yard:'',compact?7:8);
    }
  }
  const palette = {train:'#ffcf7a',game:'#efadff',hospital:'#ff9495',nightMarket:'#f4aed4',passage:'#9ee9ed',peak:'#f6ddb6',forest:'#b7efa3'};
  function sites(pins, priority) {
    for (const site of pins) {
      if (placesInUse.has(site.id)) continue;
      const {kind,title,name} = site;
      const text = priority || !overview || kind === 'passage' ? title || name : '';
      pin(site,kind,palette[kind] || mint,text,priority ? 10 : overview ? 6 : 8);
      placesInUse.add(site.id);
    }
  }
  if(!layer)for(const p of outerPins){
    if(placesInUse.has(p.id)||overview&&(p===south.desk||p===haven.desk||p===lookout||p===trolley))continue;
    const kind=p===lot?'home':p===lookout?'peak':p===trolley?'game':'plane';
    pin(p,kind,p===lot?gold:cyan,compact?'':p===lot?'Möwenholm':p.name.split(' · ')[0],compact?6:9);
    placesInUse.add(p.id);
  }
  if(!layer&&marine){
    for(const p of wrecks)if(!placesInUse.has(p.id)&&!state.collectedCash?.includes(p.id)){
      pin(p,'wreck','#ff9c64',compact?'':'Wrack · '+p.name,compact?6:8);
      placesInUse.add(p.id);
    }
    for(const p of surfGates)if(!placesInUse.has(p.id)){
      pin(p,'beach',cream,compact?'':p.name,compact?6:8);
      placesInUse.add(p.id);
    }
  }
  const layers = {civic:[...civicPins,...outerPins],game:gamePins,train:trainStops,passage:passagePins,nature:[...naturePins,lookout],quarter:quarterPins};
  if(!showcase&&(!layer||layer==='licht')&&(!overview||layer==='licht')){
    for(const p of travelPins)if(!placesInUse.has(p.id)){
      pin(p,p.kind,p.kind==='train'?'#ffb388':p.kind==='peak'?cream:cyan,compact?'':p.name,compact?6:8);
      placesInUse.add(p.id);
    }
    pin(scheduledTram(state.time||0),'train','#f98369','',6);
  }
  if (layer && Object.hasOwn(layers,layer)) {
    const ranked=[...layers[layer]].sort((a,b)=>gap(focus,a)-gap(focus,b));
    sites(ranked,true);
  }
  for (const m of markers) {
    if (!finitePoint(m) || (m.id && placesInUse.has(m.id))) continue;
    const minor = overview && markers.length > 5 && !['plane', 'helicopter', 'boat','jetski'].includes(m.kind);
    pin(m, m.kind, m.kind==='operation'?'#ff8b70':cyan, minor ? '' : m.name, compact || minor ? 6 : 8);
    placesInUse.add(m.id);
  }
  if(layer!=='metro')for (const id of APARTMENT_IDS) {
    const b = buildingFor(id);
    if (placesInUse.has('home') && id === APARTMENT_IDS[0]) continue;
    const owned = id === APARTMENT_IDS[0] || state.apartments?.includes(id);
    if (owned || (!compact && level > 1.5)) pin({ ...b.door, id, name:b.name }, 'home', owned ? mint : cream, owned ? 'Zuhause' : 'Wohnung', 8);
  }
  if(!layer && overview)for(const p of westMapLabels){
    if(!placesInUse.has(p.id))pin(p,p.kind,p.kind==='peak'?cream:mint,p.name,8);
  }
  const train = trainAt((state.time || 0)+(state.railOffset || 0));
  if(!compact && !layer) for(const site of quarterPins) {
    if(overview && !['Kanalhof','Adlerhöhe','Schiefergrat','Waldheim','Südhof','Innenstadt · Marktgasse'].includes(site.name)) continue;
    if(!placesInUse.has(site.id)) pin(site,site.kind,site.name==='Kanalhof'?'#ff9074':'#ffdc96',overview && site.id==='b:0:0:store'?'Marktgasse':site.name,7);
  }
  const delay=Math.ceil(railDelay(state));
  if(layer!=='metro')pin(train,'train',delay?'#ff966e':gold,delay?'Reparatur · '+delay+' s':'',8);
  if(!focused){
    sites(trainStops);
    if (!overview) sites(civicPins);
    sites(passagePins);
    if (!overview) sites(gamePins);
  }
  if (!compact) {
    if (level > 1.5) for (const [text, x, z] of captions) label(text, toPixel(x, z), '#c8dce2', 0, true);
    for (const site of places) {
      if(focused)break;
      if(site.id==='cinema' && placesInUse.has(site.id)) continue;
      const place=site.id==='cinema'?entranceFor(buildingFor('b:-1:6:landmark')):site;
      if (place.id === 'home' || placesInUse.has(place.id) || (place.hiddenUnlessObjective && level < 2)) continue;
      const point = toPixel(place.x, place.z);
      if (!visible(point, 5)) continue;
      const title = overview ? overviewNames[place.id] : place.name;
      if (title || level > 1.5) pin(place, place.kind, cream, title, 7);
      else if (free({ x: point.x - 3, y: point.y - 3, w: 6, h: 6 })) dot(ctx, point.x, point.y, 2.5, cream);
    }
    if (overview && !focused) {
      sites(civicPins);
      sites(gamePins);
    }
    if(!focused)sites(naturePins);
    const meters = [200, 100, 50, 25, 10, 5].find(length => length * scale <= width * 0.15) ?? 1;
    const line = meters * scale;
    const barWidth=Math.max(70, line + 18);
    if (free({ x: 10, y: height - 43, w: barWidth, h: 34 })) {
      ctx.fillStyle = '#101c32cf';
      ctx.fillRect(10, height - 43, barWidth, 34);
      ctx.font = '700 12px system-ui, sans-serif';
      ctx.fillStyle = cream;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(meters + ' m', 19, height - 31);
      path(ctx, [[19, height - 21], [19, height - 17], [19 + line, height - 17], [19 + line, height - 21]], cream, 2);
    }
  }
  if(state.stars && unit?.active && !unit.released && !(unit.graceUntil>state.time)){
    const spot=unit.light;
    if(spot && finitePoint(spot)){
      const p=toPixel(spot.x,spot.z), r=Math.max(5,spot.radius*scale);
      dot(ctx,p.x,p.y,r,spot.lit?'#ffd163aa':'#fff4be42');
      ctx.beginPath();ctx.arc(p.x,p.y,r,0,Math.PI*2);
      ctx.lineWidth=1.75;ctx.strokeStyle=spot.lit?'#ffd260':'#fff5b2';
      ctx.stroke();
    }
    const onFoot=unit.officer && finitePoint(unit.officer);
    if(finitePoint(unit))pin(unit,'car','#86caff',onFoot?'':'Streifenwagen',compact?9:11,true);
    if(onFoot)pin(unit.officer,'police','#ff8085','Streife',compact?8:10,true);
    for(const extra of state.extraVehicles||[])if(extra.id==='perimeter-car'&&finitePoint(extra))
      pin(extra,'police','#92a9ff','Sperre',compact?7:9,true);
  }
  if (visible(player, -12)) {
    dot(ctx, player.x, player.y, compact ? 14 : 12, '#0b1431a8');
    playerArrow(ctx, player.x, player.y, state.heading || 0, compact ? 12 : 10, mint);
  }
  const north = compact ? width * 0.68 : width - 24;
  dot(ctx, north, 21, 13, navy);
  ctx.fillStyle = mint;
  ctx.font = '800 14px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('N', north, 21);
  ctx.restore();
  return view;
}

