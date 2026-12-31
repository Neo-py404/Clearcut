import { busStops, busTrip, buildingDirectory, buildingFor, isRoad, isWater, nearestStop } from './map.mjs';
import {coveredRide} from './campaign.mjs';
import {refuge} from './warehouse.mjs';
import { cut } from './moments.mjs';
import { clamp, distance, groundFits } from './habitat.mjs';
import { trainAt, trainPeriod, trainStops, WORLD_LIMIT } from './island.mjs';
import { railDelay, railForecast, loadRailIncident } from './rail-incident.mjs';
import { claimDriver, footprintFree, freeTrafficId, validId, vacantAt, vehicleClear } from './fleet.mjs';
import { streetRoute } from './district-map.mjs';
import { driveTo } from './dispatch.mjs';
import { reportIncident } from './living.mjs';
import { raiseAlarm } from './patrol.mjs';
import { countryHomes, hamlets } from './outskirts.mjs';
import {busConnection} from './metro.mjs';
import {stationStep,stairPlan,headway} from './rail-station.mjs';

export function busRestriction(state) {
  if (state.crossing || state.swing) return 'Warte auf festen Boden.';
  if (state.ferry) return 'Warte, bis die Fähre anlegt.';
  if (state.stars) return 'Warte, bis die Fahndung vorbei ist.';
  if (state.trialIndex !== null) return 'Beende zuerst die Zeitfahrt.';
  const route = state.activities.active;
  if (state.pizzaTarget || state.courierTarget || state.cameraJob === 2 ||
      route && (route.index || route.hits || route.distance || route.held)) {
    return 'Bring zuerst deinen laufenden Auftrag zu Ende.';
  }
  return '';
}

export function taxiRestriction(state) {
  if (state.interior || state.inCar || state.onTrain || state.busRide || state.onRoof || state.seat || state.climb ||
      state.swimming || state.jumpAge || state.aiming || state.vehicleClaim || state.construction.operating)
    return 'Geh zu Fuss nach draussen, um ein Taxi zu rufen.';
  if (state.journeys.active || state.activities.active || state.coast?.active || state.careers?.active)
    return 'Beende zuerst deinen Auftrag.';
  return busRestriction(state);
}

// During the escape there's no cross-town shortcut. Once the pursuit
// actually ends a meter may take Milo to Kira, nowhere else.
export function garageTransfer(s){
  const f=s.film;
  return f?.directed&&!f.arrived&&!f.lostBag&&f.scene==='hideout';
}

export function taxiQuote(state,id){
  const f=state.film;
  if(f?.scene==='approach'||f?.directed&&!f.arrived&&!f.lostBag&&f.scene==='evade'||
      garageTransfer(state)&&id!==refuge)return null;
  const door=buildingFor(id)?.door;
  if(!door)return null;
  const metres=distance(state,door);
  if(metres<8)return null;
  const price=3+Math.ceil(metres/65),minutes=2+Math.ceil(metres/35);
  return state.money<price&&id===coveredRide(state)?{price:0,minutes,voucher:true}:{price,minutes};
}

// Use the actual destination and meter, including fares above the minimum.
export function sponsoredPickup(s){
  const id=coveredRide(s);
  return !!id&&!s.jail&&!s.arrest&&!taxiRestriction(s)&&!!taxiQuote(s,id)?.voucher;
}

// One real street entrance per hamlet. Save only stamp IDs, and always
// resolve their coordinates and reward from the local directory.
export const villageStops=Object.entries(hamlets).map(([key,name])=>{
  const {door}=countryHomes.find(home=>home.district===key);
  return {id:'hamlet:'+key,name,x:door.x,z:door.z};
});

export function villageStamp(s,id) {
  const stop=villageStops.find(p=>p.id===id);
  if (!stop || s.life.finds[id] || s.inCar || s.busRide || s.ferry || s.onTrain || s.interior ||
      s.onRoof || s.swimming || s.climb || s.stars || distance(s,stop)>4) return false;
  s.life.finds[id]=1;
  s.money+=8;
  if(s.journal.waypoint?.id===id)s.journal.waypoint=null;
  return true;
}

// The local service stays on continuous streets. All twelve express links
// remain available via Stadtbus, including the airport apron and coast.
const line=['mitte','west','markt','bahnhof','park','hang','marina','sport']
  .map(id=>busStops.find(p=>p.id==='bus-'+id));
const info=(s,text)=>s.events.push({type:'notification',text});
const angle=(a,b)=>Math.atan2(b.x-a.x,b.z-a.z);
const delta=a=>Math.atan2(Math.sin(a),Math.cos(a));
const nextStop=p=>line[(line.indexOf(p)+1)%line.length];
export function localLine(stop) {
  const index=line.indexOf(stop);
  return index<0 ? [] : [...line.slice(index),...line.slice(0,index),stop];
}

// The H marks the pedestrian pad. The bus parks on the parallel roadside
// lane, leaving space for passengers to reach its front door.
export function busDuty(edition) {
  const stops=localLine(line[(2+edition)%line.length]).slice(0,3);
  let due=0;
  return stops.map((pad,i)=>{
    const previous=stops[i-1];
    if (previous) due+=14+Math.ceil((Math.abs(pad.x-previous.x)+Math.abs(pad.z-previous.z))/8);
    const vertical=['bus-mitte','bus-hang','bus-sport'].includes(pad.id);
    const axis=vertical ? pad.x : pad.z;
    const centre=Math.round(axis/60)*60;
    const lane=centre+Math.sign(axis-centre)*3.2;
    return {place:pad.id,kind:'bus',name:pad.title,vehicle:'bus',platform:pad,vertical,due,
      x:vertical?lane:pad.x,z:vertical?pad.z:lane,radius:4.6,still:4,
      label:['Fahrgäste aufnehmen','Fahrgastwechsel','Alle aussteigen lassen'][i],
      speaker:'Leitstelle',line:i<2?'Nächster Halt · '+stops[i+1].title:undefined};
  });
}

export function serviceStop(state,step) {
  const cross=step.vertical ? state.x-step.x : state.z-step.z;
  const tilt=step.vertical ? Math.sin(state.heading) : Math.cos(state.heading);
  return !state.stars && Math.abs(cross)<1.95 && Math.abs(tilt)<.42 && isRoad(state.x,state.z)
    && distance(state,step)<=step.radius;
}
const destination=bus=>line.find(p=>p.id===bus.to);
const bounded=(value,lo,hi)=>Number.isFinite(value)?clamp(value,lo,hi):lo;

export function expressStops(from,to) {
  const trip=busTrip(from,to);
  if (!trip) return [];
  const start=busStops.indexOf(from), n=busStops.length;
  const direction=busStops[(start+1)%n].title===trip.via ? 1 : -1;
  return Array.from({length:trip.stops},(_,i)=>busStops[(start+direction*(i+1)+n)%n]);
}

const railPhase = time => (time % trainPeriod + trainPeriod) % trainPeriod;
const railDwell = trainStops[1].at - trainStops[0].at - trainStops[0].duration;

export function railDepartures(s,allServices=false) {
  const {clock:time,delay}=railForecast(s);
  if(allServices&&!s.onTrain)return trainStops.map(stop=>{
    const since=((time-stop.at)%headway+headway)%headway;
    const waiting=since<railDwell;
    const arrival=delay+(waiting?0:headway-since);
    return {stop,present:waiting&&!delay,arrival,departure:waiting?delay+railDwell-since:arrival+railDwell};
  }).sort((a,b)=>a.arrival-b.arrival);
  const phase = railPhase(time);
  const train = trainAt(time);
  return trainStops.map(stop => {
    const waiting = train.stop === stop;
    const arrival = delay+(waiting ? 0 : railPhase(stop.at - phase));
    return { stop, present:waiting&&!delay, arrival, departure:waiting ? delay+train.remaining : arrival + railDwell };
  }).sort((a,b)=>a.arrival-b.arrival);
}

function railWaypoint(p) {
  if(!p || typeof p.id!=='string' || typeof p.name!=='string' ||
    ![p.x,p.z].every(n=>Number.isFinite(n) && Math.abs(n)<=WORLD_LIMIT))return null;
  const name=p.name.slice(0,90);
  return {id:p.id.slice(0,90),x:p.x,z:p.z,name,label:name};
}

export function chooseRailExit(s,id,goal) {
  if (id !== null && !trainStops.some(stop=>stop.id===id)) return false;
  if (s.cab||s.alighting) return false;
  s.railExit = id;
  s.railAfter = id ? railWaypoint(goal) : null;
  s.stopRequested = false;
  return true;
}

// One second of active play advances the game clock by one minute.
// Distances to stops are estimates. Scheduled minutes come from the simulation.
export function travelPlan(origin,goal) {
  const nearest=(list,p)=>list.reduce((a,b)=>distance(a,p)<=distance(b,p)?a:b);
  const walk=(a,b)=>Math.ceil(distance(a,b)/4.4);
  const from=nearestStop(origin), to=nearestStop(goal);
  const bus=busTrip(from,to);
  const station=nearest(trainStops,origin), exit=nearest(trainStops,goal);
  const hub=busStops.find(p=>p.id==='bus-bahnhof');
  const link=busTrip(from,hub);
  const connection=link && walk(origin,from)+link.minutes+walk(hub,trainStops[0]);
  // A nearby city platform can mean several extra legs around the loop.
  // Compare the time to reach the hub by train with the bus connection.
  const viaHub=station.at>exit.at ? trainPeriod-station.at : 0;
  const transfer=connection && exit!==trainStops[0] && distance(origin,station)>3.35 &&
    connection<walk(origin,station)+viaHub;
  const entry=transfer?trainStops[0]:station;
  const rail=[];
  for(let i=trainStops.indexOf(entry);trainStops[i]!==exit;) {
    i=(i+1)%trainStops.length;
    rail.push(trainStops[i]);
  }
  const access=transfer?connection:walk(origin,entry);
  // An express ride jumps the city clock, but the train advances only
  // during active movement and when called to a station.
  const {clock,delay}=railForecast(origin);
  const walkTime=access-(transfer?link.minutes:0);
  const time=clock+Math.max(0,walkTime-delay);
  const at=trainAt(time);
  const wait=Math.max(0,delay-walkTime)+(at.stop===entry ? 0 : railPhase(entry.at-time));
  const duration=(exit.at-entry.at+trainPeriod)%trainPeriod;
  const remaining=at.stop===entry ? duration-(railDwell-at.remaining) : duration;
  const doors=buildingDirectory();
  const door=doors.find(p=>p.id===goal.id) || nearest(doors,goal);
  return {from,to,bus,walk:walk(origin,goal),door,
    busTime:bus && walk(origin,from)+bus.minutes+walk(to,goal),
    entry,exit,rail,wait:Math.ceil(wait),transfer:transfer?hub:null,
    railTime:rail.length ? Math.ceil(access+wait+remaining)+walk(exit,goal) : null};
}

export function saveTransit(s) {
  const guide={railGuide:!!s.railGuide,railExit:trainStops.some(p=>p.id===s.railExit)?s.railExit:null};
  if(s.railDeck)guide.railDeck={id:s.railDeck.id,progress:s.railDeck.progress};
  if(s.railTicket)guide.railTicket=true;
  if(s.onTrain)Object.assign(guide,{inspection:s.inspection,railThreat:!!s.railThreat,
    inspectionWait:Math.max(0,(s.inspectAt||s.time)-s.time)});
  if(s.railIncident)guide.railIncident=loadRailIncident(s.railIncident);
  if(s.passengerPass===1||s.passengerPass===2)guide.passengerPass=s.passengerPass;
  if(guide.railExit && s.railAfter)guide.railAfter=railWaypoint(s.railAfter);
  if(s.onTrain)return {...guide,cab:!!s.cab,cabRate:s.cabRate,stopRequested:!!s.stopRequested,
    railPeriod:trainPeriod,railApproach:s.railApproach,boardingAge:s.time-s.transitAt,
    aisle:s.aisle&&{x:s.aisle.x,z:s.aisle.z,heading:s.aisle.heading}};
  const b=s.busRide;
  if(!b)return guide;
  const {x,z,heading,speed,to,id,damage}=b;
  return {...guide,busRide:{x,z,heading,speed,to,id,damage,legLength:b.legLength,dwell:b.dwell,
    boardX:b.boardX,boardZ:b.boardZ,boardingAge:s.time-s.transitAt,
    delay:Math.max(0,b.leaveAt-s.time),atStop:!!b.atStop,requested:!!b.requested}};
}

export function restoreTransit(s,saved) {
  s.railTicket=saved.railTicket===true;
  const pad=trainStops.find(p=>p.id===saved.railDeck?.id);
  if(pad&&!s.onTrain&&!s.interior&&!s.inCar&&!s.onRoof&&!s.jail&&!s.stars){
    s.railDeck={id:pad.id,progress:bounded(saved.railDeck.progress,0,stairPlan(pad).length)};
    stationStep(s,{},0);
  }
  if(s.onTrain&&['valid','fined','alarm'].includes(saved.inspection))s.inspection=saved.inspection;
  if(s.onTrain){
    s.inspectAt=s.time+bounded(saved.inspectionWait,0,5.5);
    s.railThreat=saved.railThreat===true;
    s.railDetain=s.inspection==='alarm';
  }
  s.railGuide=saved.railGuide===true;
  // A save's age rating is validated by the slot loader after restore.
  s.railIncident=loadRailIncident(saved.railIncident);
  s.passengerPass=saved.passengerPass===1||saved.passengerPass===2?saved.passengerPass:0;
  s.railExit=trainStops.some(p=>p.id===saved.railExit)?saved.railExit:null;
  s.railAfter=s.railExit?railWaypoint(saved.railAfter):null;
  s.busRide=null;
  s.cab=s.onTrain && saved.cab===true;
  if(s.cab){s.railExit=null;s.railAfter=null;}
  s.cabRate=s.cab?bounded(saved.cabRate,0,1):1;
  s.stopRequested=s.onTrain && saved.stopRequested===true;
  s.transitAt=s.time-5;
  if(s.onTrain){
    // Six-stop saves used a shorter loop. Preserve the old phase up to
    // Westkai and map the replaced coastal arc to the extended return leg.
    if(!saved.railPeriod && s.boardedAt && Number.isFinite(saved.railOffset)){
      const oldPeriod=212.73541947920165, old=(s.time+saved.railOffset)%oldPeriod;
      const junction=trainStops.find(p=>p.id==='rail-harbour').at+railDwell;
      const phase=old<=junction?old:junction+(old-junction)*(trainPeriod-junction)/(oldPeriod-junction);
      s.railOffset=railPhase(phase-s.time);
      if(old>junction&&s.stopRequested&&!s.cab){s.stopRequested=false;s.railExit=trainStops[0].id;}
    }
    const t=trainAt(s.time+s.railOffset);
    if(!s.cab&&saved.railApproach>0&&!t.stop&&t.next.id===s.boardedAt&&t.remaining<=2.5){
      s.railApproach=bounded(saved.railApproach,0,2.5);
      s.transitAt=s.time+t.remaining;
    }else if(Number.isFinite(saved.boardingAge))s.transitAt=s.time-bounded(saved.boardingAge,0,5);
    const a=saved.aisle;
    if(!s.cab&&a&&[a.x,a.z,a.heading].every(Number.isFinite))s.aisle=aislePosition(a.x,a.z,a.heading);
  }
  const b=saved.busRide;
  if(!b || s.onTrain || s.interior || s.inCar || s.onRoof || !destination(b) ||
    ![b.x,b.z,b.heading].every(Number.isFinite) || !isRoad(b.x,b.z) ||
    !footprintFree('bus',b.x,b.z,b.heading,s)) return;
  const speed=bounded(b.speed,0,16);
  const claimed=s.vehicleId===b.id || [...s.fleet,...s.garage].some(v=>v.vehicleId===b.id);
  const id=!claimed && validId(b.id) && b.id.startsWith('car-')?b.id:'local-line';
  const legLength=Math.max(distance(b,destination(b)),bounded(b.legLength,0,1600));
  const dwell=b.dwell===8||b.dwell===3.5?b.dwell:5;
  if(b.atStop&&Number.isFinite(b.boardingAge))s.transitAt=s.time-bounded(b.boardingAge,0,5);
  s.busRide={x:b.x,z:b.z,heading:b.heading,id,rideType:'bus',to:b.to,legLength,speed,atStop:b.atStop===true,dwell,
    boardX:Number.isFinite(b.boardX)?clamp(b.boardX,-16,16):-3,boardZ:bounded(b.boardZ,-12,12),
    damage:bounded(b.damage,0,99),stuck:0,leaveAt:s.time+bounded(b.delay,0,dwell),requested:b.requested===true && !b.atStop};
  align(s,s.busRide);
}

export function busPassenger(s,car) {
  if(car.rideType!=='bus'||car.abandoned||car.argument||car.damage>=100||!car.visible||s.stars)return null;
  return {id:'bus:ride',label:'Im Bus mitfahren',detail:'Fahrgast · kostenlos',car,x:car.x,z:car.z,
    alternate:{id:'claim-'+car.id,label:'Bus übernehmen',detail:'Schlüssel holen'}};
}

export function lineAction(s,stop) {
  if(!stop || !line.includes(stop))return null;
  const transfer=stop.id==='bus-bahnhof' && !s.journal?.waypoint && trainStops[0];
  return {id:'bus:ride',label:'Linienbus nehmen',detail:'Mitfahren · '+nextStop(stop).title,
    alternate:transfer?{id:'bus:transfer',label:'Zum Zug · '+Math.round(distance(s,transfer))+' m',stop}:null,
    x:stop.x,z:stop.z,stop};
}

function boardingPoint(s,from,to,traffic) {
  const points=streetRoute({...from,inCar:true,rideType:'bus'},to)?.points;
  if(!points?.[1])return null;
  const heading=angle(points[0],points[1]);
  for(const along of [0,4,-4,8,-8])for(const side of [0,2.2,-2.2]) {
    const x=points[0].x+along*Math.sin(heading)+side*Math.cos(heading);
    const z=points[0].z+along*Math.cos(heading)-side*Math.sin(heading);
    if(isRoad(x,z) && footprintFree('bus',x,z,heading,s) && vehicleClear(s,'bus',x,z,heading,traffic))
      return {id:'local-line',x,z,heading};
  }
  return null;
}

function align(s,bus) {
  s.x=bus.x;
  s.z=bus.z;
  s.speed=bus.speed;
  s.heading=bus.heading;
  s.swimming=false;
}

export function boardBus(s,action,traffic) {
  if(s.stars || s.busRide || s.inCar || s.onTrain || s.interior || s.aiming)return;
  const from=action.stop;
  let to,car=action.car;
  if(from) {
    if(nearestStop(s)!==from || distance(s,from)>3.35)return;
    to=nextStop(from);
    car=boardingPoint(s,from,to,traffic);
    if(!car){info(s,'Die Haltestelle ist blockiert. Versuche es gleich noch einmal.');return;}
  }else{
    if(!car || !busPassenger(s,car) || distance(s,car)>4.25)return;
    // Route a passing bus to a real stop ahead instead of turning it around
    // to reach the closest platform behind the passenger.
    const score=p=>distance(car,p)+Math.abs(delta(angle(car,p)-car.heading))*80+(distance(car,p)<22?200:0);
    to=line.reduce((a,b)=>score(a)<score(b)?a:b);
    car.visible=false;
  }
  const dx=s.x-car.x,dz=s.z-car.z,sin=Math.sin(car.heading),cos=Math.cos(car.heading);
  s.busRide={id:car.id,x:car.x,z:car.z,heading:car.heading,speed:0,rideType:'bus',
    boardX:dx*cos-dz*sin,boardZ:dx*sin+dz*cos,
    to:to.id,legLength:distance(car,to),damage:car.damage||0,stuck:0,dwell:3.5,leaveAt:s.time+3.5,atStop:true};
  s.vehicleClaim=null;
  s.transitAt=s.time;
  s.saveDue=true;
  align(s,s.busRide);
  info(s,'Linie 8 · Nächster Halt '+to.title+' · Dein Fahrzeug bleibt hier.');
}

export function busRideAction(s) {
  const b=s.busRide;
  if(!b)return null;
  const link=b.atStop&&busConnection(s);
  const cue=link?'Zur '+link.service.id+' · ':'Weiter in ';
  return {id:b.atStop?'bus:off':'bus:halt',label:b.atStop?'Aussteigen':b.requested?'Halt gewählt':'Zwischenhalt',disabled:!!b.requested,
    alternate:b.atStop && s.rating==='brutal'?{id:'bus:cab',label:'Bus übernehmen',detail:'Schlüssel holen'}:null,
    detail:b.atStop?cue+Math.max(0,Math.ceil(b.leaveAt-s.time))+' s':b.requested?'Nächster freier Gehweg':'Früher aussteigen'};
}

function safeStop(s,b,traffic) {
  const pad=nearestStop(b);
  const choices=[];
  if(distance(pad,b)<14)choices.push(pad);
  // Also allow a requested stop between stations, on a free pavement.
  for(const d of [6.8,8.1,5.4,9.4,11,4,3])for(const side of [1,-1])for(const ahead of [0,2.5,-2.5,5,-5]){
    choices.push({x:b.x+side*d*Math.cos(b.heading)+ahead*Math.sin(b.heading),
      z:b.z-side*d*Math.sin(b.heading)+ahead*Math.cos(b.heading)});
  }
  return choices.find(({x,z})=>!isRoad(x,z) && !isWater(x,z) && groundFits(s,x,z,.49) && vacantAt(s,x,z,.49,traffic));
}

export function useBusAction(s,action,traffic) {
  if(action.id==='bus:transfer'){
    if(s.journal.waypoint || s.busRide || s.onTrain || action.stop!==nearestStop(s) ||
        action.stop.id!=='bus-bahnhof' || distance(s,action.stop)>3.35)return;
    const {x,z,id}=trainStops[0];
    s.journal.waypoint={x,z,id,name:'Nordbahnhof · Bahnsteig'};
    s.saveDue=true;
    info(s,'Folge der Markierung zum Bahnsteig. Dort kannst du die Inselbahn rufen.');
    return;
  }
  const b=s.busRide;
  if(!b)return;
  if(action.id==='bus:halt'){
    b.requested=true;
    info(s,'Haltewunsch · Der Bus hält am nächsten freien Gehweg.');
    return;
  }
  if(!b.atStop)return;
  if(action.id==='bus:cab' && s.rating==='brutal'){
    const id=b.id==='local-line'?freeTrafficId(s,traffic):b.id;
    if(!id){info(s,'Kein freier Stellplatz. Gib zuerst ein Fahrzeug zurück.');return;}
    b.dwell=5;
    b.leaveAt=s.time+b.dwell;
    // Reuse the street takeover animation and ownership hand-off. Hold the
    // ID through the key challenge even if a nearby traffic slot is reassigned.
    b.id=id;
    if(!claimDriver(s,{...b,visible:true},traffic))return;
    s.busRide=null;
    s.saveDue=true;
    raiseAlarm(s,1);
    reportIncident(s,s.fleeingDriver?.name || 'Busfahrer','Fahrzeugübernahme');
    info(s,'Bus übernommen · Die Leitstelle hat die Polizei gerufen.');
    return;
  }
  const landing=safeStop(s,b,traffic);
  if(!landing){info(s,'Hier ist der Gehweg blockiert. Bitte bis zum nächsten Halt warten.');return;}
  // Return the occupied bus to its real traffic slot, or reuse an off-screen
  // one for a stop-based ride. Never remove a second visible service.
  const bus=traffic.find(v=>v.rideType==='bus' && (v.id===b.id || !v.visible &&
    v.id!==s.vehicleId && ![...s.fleet,...s.garage].some(c=>c.vehicleId===v.id)));
  if(bus){
    const horizontal=Math.abs(Math.sin(b.heading))>.707;
    const sign=Math.sign(horizontal?Math.sin(b.heading):Math.cos(b.heading));
    Object.assign(bus,{visible:true,x:b.x,z:b.z,heading:b.heading,speed:0,wait:0,horizontal,sign,
      stationUntil:s.time+5,bend:null,crashedUntil:0,abandoned:false,argument:null});
  }
  const stop=nearestStop(landing),link=distance(stop,landing)<15&&busConnection(s,stop);
  Object.assign(s,{x:landing.x,z:landing.z,heading:link?angle(landing,link.station):angle(b,landing),
    busRide:null,vehicleClaim:null,speed:0,saveDue:true});
  cut(s,'coach',null,{heading:b.heading});
  s.life.trips++;
  info(s,link?link.service.id+' · '+link.station.label+' → '+link.to.label:distance(s,stop)<15?'Ausgestiegen · '+stop.title+
    (stop.id==='bus-bahnhof'?' · Anschluss zur Inselbahn':''):'Ausgestiegen · Zwischenhalt');
}

export function stepBus(s,dt,traffic,people) {
  const b=s.busRide;
  if(!b || s.time<b.leaveAt)return;
  if(b.atStop)s.vehicleClaim=null;
  b.atStop=false;
  const target=destination(b);
  const previous=b.heading;
  // Dispatch navigation already handles bends, blocked lanes, buildings and
  // parked vehicles. The passenger is inside this vehicle, not in its path.
  const scene=Object.create(s);
  scene.inCar=true;
  scene.extraPeople=people;
  const ahead=people.some(p=>p.visible && !p.animal && !p.interior && distance(p,b)<6.3 &&
    Math.abs(delta(angle(b,p)-b.heading))<.33);
  const brake=b.requested && safeStop(s,b,traffic);
  let arrived=false;
  if(ahead||brake)b.speed=Math.max(0,b.speed-dt*17);
  else arrived=driveTo(scene,b,target,dt,traffic,13.1,3.2);
  b.heading=previous+delta(b.heading-previous);
  if(arrived || brake && !b.speed || b.speed===0 && (b.blocked=(b.blocked||0)+dt)>3){
    b.atStop=true;
    b.blocked=0;
    b.requested=false;
    const link=arrived&&busConnection(s,target);
    b.dwell=link?8:5;
    b.leaveAt=s.time+b.dwell;
    b.speed=0;
    b.route=null;
    if(arrived) b.to=nextStop(target).id;
    b.legLength=distance(b,destination(b));
    info(s,link?'Hier aussteigen · '+link.service.id+' → '+link.to.label:
      arrived?target.title+' · Weiter nach '+destination(b).title:'Zwischenhalt · Aussteigen möglich');
    s.saveDue=true;
  }else if(b.speed>0)b.blocked=0;
  align(s,b);
}

export function cabAction(s,pad) {
  if(s.stars || s.cab || s.railDetain || s.railThreat || railDelay(s))return null;
  const count=s.railClaim?.id===pad.id && s.railClaim.until>s.time?s.railClaim.count:0;
  return {id:'rail:cab',label:s.rating==='brutal'?'Zug übernehmen · '+count+'/5':'Zug selbst fahren',pad};
}

export function enterCab(s,pad) {
  if(!cabAction(s,pad))return false;
  const prev=s.railClaim;
  const count=(prev?.id===pad.id && prev.until>s.time?prev.count:0)+1;
  s.railClaim={id:pad.id,count,until:s.time+5};
  if(s.rating==='brutal' && count<5)return false;
  s.railClaim=null;
  s.cab=true;
  s.aisle=null;
  s.cabRate=0;
  s.railExit=null;
  s.railAfter=null;
  info(s,'Führerstand · Vorwärts zum Anfahren, zurück zum Bremsen. Automatischer Halt an jedem Bahnhof.');
  return true;
}

// The simulation and the map stay on the shared rail spline. Only the
// passenger moves in this local frame, bounded by benches and the console.
function aislePosition(x,z,heading){
  z=clamp(z,-12.66,2.17);
  const half=Math.min(Math.abs(z),Math.abs(z+9.1))<.89?1.08:.37;
  return {x:clamp(x,-half,half),z,heading,speed:0};
}
export function walkAisle(s,input,dt){
  if(s.cab||!dt||s.time-s.transitAt<1.46||s.alighting)return;
  const forward=input.moveY||Number(!!input.forward)-Number(!!input.backward);
  const right=input.moveX||Number(!!input.right)-Number(!!input.left);
  const force=Math.hypot(forward,right);
  if(force<.1){
    if(s.aisle)s.aisle.speed=0;
    return;
  }
  const yaw=input.trainView||0,sin=Math.sin(yaw),cos=Math.cos(yaw);
  const dx=forward*sin-right*cos,dz=forward*cos+right*sin;
  const scale=dt*2.39/Math.max(1,force);
  const boarding=clamp((s.time-s.transitAt-1.41)/.58,0,1);
  const a=s.aisle||{x:s.time-s.transitAt>=2.1 ? .34 : 0,z:-1.91*boarding};
  const next=aislePosition(a.x+dx*scale,a.z+dz*scale,Math.atan2(dx,dz));
  // Slide along the end of a bench instead of snapping sideways past it.
  const centre=a.z< -4.55?-9.1:0;
  if(Math.abs(a.x)>.37&&Math.abs(next.z-centre)>=.89){
    next.z=centre+Math.sign(next.z-centre)*.88;
    next.x=clamp(a.x+dx*scale,-1.08,1.08);
  }
  next.speed=Math.hypot(next.x-a.x,next.z-a.z)/dt;
  s.aisle=next;
}

// Control the clock driving the existing rail spline, keeping every coach,
// the map, station names and the physical player on the same timetable.
export function driveTrain(s,input,dt) {
  if(!s.cab || !dt || railDelay(s))return;
  const before=s.time+s.railOffset-dt;
  const t=trainAt(before);
  const throttle=(input.moveY || Number(!!input.forward)-Number(!!input.backward));
  const rate=t.stop?0:clamp(s.cabRate+dt*(throttle>0 ? .68 : throttle<0||input.brake ? -1.25 : 0),0,1);
  // Let doors open before holding the clock. Freezing on the exact loop
  // boundary can round backwards into the previous leg of the timetable.
  let change=t.stop && t.remaining>8?0:(rate-1)*dt;
  s.cabRate=rate;
  if(t.stop && throttle>.12 && s.time-s.transitAt>.65 && !(s.cabPauseUntil>s.time)){
    change=t.remaining+.01-dt;
    s.cabRate=.66;
  }
  s.railOffset=(s.railOffset+change+trainPeriod)%trainPeriod;
  if(!t.stop && trainAt(s.time+s.railOffset).stop)s.cabPauseUntil=s.time+3.5;
}

export function leaveTrain(s) {
  if(s.railThreat&&!s.railDetain){
    raiseAlarm(s,1);
    reportIncident(s,'Bahnpolizei','Fahrgäste bedroht');
  }
  s.jumpAge=s.jumpY=0;
  delete s.inspection;
  delete s.inspectAt;
  delete s.railThreat;
  delete s.railDetain;
  if(s.cab && s.rating==='brutal'){
    raiseAlarm(s,2,36);
    reportIncident(s,'Bahnleitstelle','Zug übernommen');
  }
  s.cab=false;
  s.railApproach=0;
  s.aisle=s.alighting=null;
  s.cabRate=1;
  s.railExit=null;
  s.railAfter=null;
  s.railClaim=null;
  s.saveDue=true;
}
