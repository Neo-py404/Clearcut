import {changeTrust} from './social-credit.mjs';
import {buildingFor,civicSites,isLand,isRoad} from './map.mjs';
import {islandPort,south,airwalk} from './outer-islands.mjs';
import {riderAct,linePlatform} from './passenger-life.mjs';

// Pins are on the public pavement. The canopy stands another 2.4 m behind
// the pin, so a route always ends in front of the entrance.
const stops = [
  ['air','Flughafen',airwalk.x-2.86,-335], ['art','Inselmuseum',22.5,-112.5],
  // Keep the east pavement clear for pedestrians turning towards the bank.
  ['old','Altmarkt',14.5,-66.75], ['hub','Zentrum',27,19],
  ['med','Spital Westkai',-109,29], ['bay','Sichelstrand',-263.1,208],
  ['licht','Lichtbrück',-530.5,26], ['dock','Hafen',-127.75,-83],
  ['mall','Marina Center',164,11], ['grove','Höhenweg',343,118],
  ['park','Abenteuerpark',236,376], ['rail','Nordbahnhof',98,373],
  ['film','Kino',-37,371.5], ['yard','Kupferallee',-686,-311],
  ['south','Am Kran',-697,-170], ['tower','Helioturm',-734,70],
  ['work','Panoramaweg',-770.5,310], ['alp','Gipfelbahn',-651,455],
  ['pass','Birkenpass',251,527], ['copper','Kupferrain',537,46],
  ['anchor','Ankerhof',-232,-271], ['freight','Frachthof',-90,-308],
  ['delta','Südring',316,-258], ['east','Ostmarkt',412,-92]
];
export const metroStops=stops.map(([key,label,x,z])=>({
  id:'metro:'+key, kind:'metro', name:'Metro · '+label, label, x,z:z-2.4,gateZ:z,
  alias:'U-Bahn Ubahn Untergrundbahn Metrostation Zug Bahnhof '+(x<-500?'Lichtbrück':'Westkai'),
  lines:[]
}));
const byId=new Map(metroStops.map(p=>[p.id,p]));
export const metroStop=id=>byId.get(id);
export const metroLines=[
  ['M1','Küste',0x38e8d2,'air art old hub med bay licht'],
  ['M2','Nordring',0xffbe54,'dock hub mall grove park rail film bay'],
  ['M3','Hochstadt',0xec8cce,'yard south licht tower work alp'],
  ['M4','Höhenzug',0x92caff,'pass park grove copper'],
  ['M5','Flughafenlinie',0xff8e70,'yard anchor freight air delta east copper']
].map(([id,name,color,keys])=>{
  const stations=keys.split(' ').map(key=>metroStop('metro:'+key));
  for(const p of stations)p.lines.push(id);
  return {id,name,color,stations};
});
export const metroLine=p=>metroLines.find(line=>line.id===p.lines[0]);
// Two services share the park–hills track. Keep through trains on their
// approach line even where both platforms have two different signs.
export function metroLink(path,i=1,via){
  const a=path[i-1],b=path[i];
  if(a.lines.length===1)return metroLine(a);
  if(b.lines.length===1)return metroLine(b);
  const services=metroLines.filter(({id})=>a.lines.includes(id)&&b.lines.includes(id));
  return services.length===1?services[0]:
    services.find(({id})=>id===via)||
    services.find(({id})=>path[i-2]?.lines.includes(id))||
    services.find(({id})=>path[i+1]?.lines.includes(id))||services[0];
}
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const sameIsland=(a,b)=>(a.x< -440)===(b.x< -440);
export function metroDestination(goal){
  if(!goal)return null;
  const exact=metroStop(goal.id);
  if(exact)return exact;
  if(!Number.isFinite(goal.x)||!Number.isFinite(goal.z))return null;
  if(islandPort(goal.x,goal.z)!==south)return metroStop('metro:air');
  let closest=null,limit=86;
  for(const p of metroStops){
    if(!sameIsland(goal,p))continue;
    const d=distance(goal,p);
    if(d<limit){closest=p;limit=d;}
  }
  return closest;
}

// For a distant station use a nearby entrance on the same shore first.
// A trip never reroutes a player who is already close enough to walk.
export function metroTransfer(s,goal){
  if(!goal||s.inCar||s.interior)return null;
  if(islandPort(s.x,s.z)!==south)return null;
  // The gate is in the flat forecourt shared with the valley cable car.
  // Further up the mountain, its trail and gondola directions take priority.
  if(s.x< -440&&s.z>=420&&distance(s,metroStop('metro:alp'))>22)return null;
  // Offer a shortcut for an explicit map pin, never for a timed objective.
  const exact=metroStop(goal.id);
  if(!exact&&(!goal.id||goal.id!==s.journal?.waypoint?.id))return null;
  const through=islandPort(goal.x,goal.z)!==south;
  const foot=through?south.desk:goal;
  const direct=distance(s,foot);
  if(direct<(exact?86:150))return null;
  const destination=exact||metroDestination(goal);
  if(!destination)return null;
  let best=null,limit=exact?direct*.7:Math.min(112,direct*.55-distance(foot,destination));
  for(const p of metroStops){
    if(!sameIsland(p,s))continue;
    const d=distance(s,p);
    if(d>=limit)continue;
    best=p;
    limit=d;
  }
  return best!==destination?best:null;
}

// The same network connects the map, timetable, route steps and journey time.
// Through carriages keep the passenger in the train at interchange stops.
export function metroRoute(from,to,via){
  const first=metroStop(from),last=metroStop(to);
  if(!first||!last||to===from)return [];
  // A line tab selects its direct train. "All" takes the shortest path,
  // including through services that change lines without a platform change.
  if(via&&first.lines.includes(via)&&last.lines.includes(via)){
    const {stations}=metroLines.find(line=>line.id===via);
    const a=stations.indexOf(first),b=stations.indexOf(last);
    return a<b?stations.slice(a,b+1):stations.slice(b,a+1).reverse();
  }
  const queue=[[first]],seen=new Set([first]);
  for(const path of queue){
    const here=path.at(-1);
    for(const {stations} of metroLines){
      const i=stations.indexOf(here);
      if(i<0)continue;
      for(const stop of [stations[i-1],stations[i+1]]){
        if(!stop||seen.has(stop))continue;
        if(stop.id===to)return [...path,stop];
        seen.add(stop);
        queue.push([...path,stop]);
      }
    }
  }
  return [];
}
export const metroSeconds=path=>path.length>1?3.6+(path.length-1)*1.42:0;
// Show the next interchange only for a pinned, distant destination. Arriving
// at a through service never replaces the actual pin or starts a new trip.
const connections=new WeakMap();
export function busConnection(s,stop=linePlatform(s.busRide)){
  const pin=s.journal?.waypoint,ride=s.busRide;
  if(!stop||!pin||!ride||ride.requested)return null;
  const last=connections.get(ride);
  if(last?.stop===stop&&last.pin===pin&&last.id===pin.id&&last.x===pin.x&&last.z===pin.z)return last.link;
  const station=metroTransfer({x:stop.x,z:stop.z,journal:s.journal},pin);
  let link=null;
  if(station){
    const to=metroDestination(pin),path=metroRoute(station.id,to.id);
    if(path.length>1)link={stop,station,to,path,service:metroLink(path),walk:Math.round(distance(station,stop))};
  }
  connections.set(ride,{stop,pin,id:pin.id,x:pin.x,z:pin.z,link});
  return link;
}
const buckets=new Map();
const zone=(x,z)=>Math.floor(x/32)*1024+Math.floor(z/32);
for(const p of metroStops)for(let x=p.x-8;x<=p.x+8;x+=16)for(let z=p.gateZ-8;z<=p.gateZ+8;z+=16){
  const k=zone(x,z);
  if(!buckets.has(k))buckets.set(k,new Set());
  buckets.get(k).add(p);
}
export function metroFits(x,z,r){
  const near=buckets.get(zone(x,z));
  if(near)for(const p of near)
    if(Math.abs(x-p.x)<1.43+r&&Math.abs(z-p.gateZ)<1.16+r)return false;
  return true;
}
export function metroEntrance(s){
  const near=buckets.get(zone(s.x,s.z));
  if(near)for(const p of near){
    if(Math.abs(s.x-p.x)>2.62||Math.abs(s.z-p.gateZ)>3.82)continue;
    return {id:'metro:enter',stop:p.id,label:'Zur Metro',detail:'↓ Treppe · '+p.label+' · '+p.lines.join(' / '),x:p.x,z:p.z};
  }
}
export const metroExit=p=>({x:p.x,z:p.z,normalX:0,normalZ:-1,heading:Math.PI});
const landmarks={'metro:art':civicSites.museum,'metro:med':civicSites.hospital,'metro:film':'b:-1:6:landmark'};
const westExit=new Set(['metro:bay','metro:dock','metro:tower','metro:east']);
// safeFooting also accepts the carriageway, which is useful on foot but
// unsafe when a returning passenger has not even seen the traffic yet.
function pavement(spot){
  return spot&&isLand(spot.x,spot.z)&&!isRoad(spot.x,spot.z)&&
    !isRoad(spot.x-.48,spot.z)&&!isRoad(spot.x+.48,spot.z)&&
    !isRoad(spot.x,spot.z-.48)&&!isRoad(spot.x,spot.z+.48);
}
function facePin(spot,pin,land){
  if(!pin||distance(spot,pin)<1)return;
  const angle=Math.atan2(pin.x-spot.x,pin.z-spot.z);
  // Point the player at the pin only if both the first steps and the
  // camera behind them are clear. The pin can be right across a road.
  for(const d of [1.15,2.2]){
    const dx=Math.sin(angle)*d,dz=Math.cos(angle)*d;
    const ahead={x:spot.x+dx,z:spot.z+dz,heading:angle};
    const behind={x:spot.x-dx,z:spot.z-dz,heading:angle};
    if(!metroFits(behind.x,behind.z,.48)||!pavement(ahead))return;
    for(const point of [ahead,behind]){
      const clear=land(point);
      if(!clear||distance(clear,point)>.01)return;
    }
  }
  return angle;
}
function streetLanding(stop,pin,land){
  const target=pin&&pin.id!==stop.id&&metroDestination(pin)===stop?
    stop.id==='metro:air'&&islandPort(pin.x,pin.z)!==south?south.desk:pin:null;
  const door=landmarks[stop.id]?buildingFor(landmarks[stop.id])?.door:null;
  const side=door?Math.sign(door.x-stop.x)||1:westExit.has(stop.id)?-1:1;
  // Both sides of each canopy have pedestrian space. A passing vehicle
  // can temporarily occupy one, so recheck the actual resolved coordinates.
  for(const dx of [2.76*side,-2.76*side,0,4*side,-4*side]){
    const spot=land({x:stop.x+dx,z:stop.z,heading:Math.PI});
    if(!pavement(spot)||distance(stop,spot)>5.5)continue;
    const out=Math.sign(spot.x-stop.x)||side;
    let heading=stop.id==='metro:hub'?Math.PI:out*Math.PI/2;
    if(door&&distance(spot,door)>1){
      const a=Math.atan2(door.x-spot.x,door.z-spot.z);
      // Stick forward must not immediately push into the canopy.
      if(metroFits(spot.x+2*Math.sin(a),spot.z+2*Math.cos(a),.55))heading=a;
    }
    return {x:spot.x,z:spot.z,heading:facePin(spot,target,land)??heading};
  }
  return null;
}
export const metroFloor=z=>Math.max(0,Math.min(3.8,(-1.2-z)*.5));
const rooms=new Map();
export function metroRoom(id){
  if(rooms.has(id))return rooms.get(id);
  const stop=metroStop(id);
  if(!stop)return null;
  const fixtures=[];
  function block(x,z,w,d,h){
    fixtures.push({id:'m'+fixtures.length,kind:'partition',x,z,w,d,h});
  }
  for(const side of [-1,1]){
    block(7.55*side,-7.2,10.1,11.6,7.8);
    block(7.08*side,5.5,10.84,.24,4.45);
    block(6.78*side,9.75,7.8,1,.63);
    block(6.78*side,6.24,7.8,.94,.63);
    block(7.2*side,1.15,.92,.92,4.8);
  }
  block(0,11.62,25,2.76,4.45);
  const room={id,unit:'metro',name:stop.name,kind:'metro',version:id,stop,
    w:25,d:26,fixtures,seats:[],exit:{x:0,z:-11.78},spawn:{x:0,z:-10.68,heading:0}};
  rooms.set(id,room);
  return room;
}
export const metroOnboard=s=>s.z>=6.22;
export const canBoard=s=>s.unit==='metro'&&metroOnboard(s)&&!s.metro?.ride&&!s.metro?.boarding;
const idle=()=>({ride:null,guest:null,arrived:false});
function route(from,to,start,via) {
  const path=metroRoute(from,to,via);
  if(path.length<2)return null;
  if(!path[0].lines.includes(via)||!path.at(-1).lines.includes(via))via=undefined;
  return {start,path,via,duration:metroSeconds(path)};
}
const guestAt=(x,z,status)=>({x,z,status,heading:-Math.PI/2,speed:0});
export function departMetro(s,to,roll=Math.random,via){
  if(!canBoard(s)||s.metro?.guest?.status==='guided')return false;
  const ride=route(s.interior,to,s.time,via);
  if(!ride)return false;
  // Roll once at departure. Saving, opening the menu or walking around in
  // a moving carriage must not reroll this encounter.
  const guest=roll()<.2?guestAt(4.3,8.65,'waiting'):null;
  s.metro={ride,guest,arrived:false,enteredAt:s.metro?.enteredAt};
  s.heading=s.x>3?-Math.PI/2:Math.PI/2;
  s.speed=0;
  s.events.push({type:'notification',text:'Nächste Fahrt · '+ride.path.at(-1).label});
  s.saveDue=true;
  return true;
}
export function saveMetro(s){
  if(s.unit!=='metro'||!s.metro)return null;
  const {ride,arrived,guest}=s.metro;
  return {to:ride?.path.at(-1).id,start:ride?.start,via:ride?.via,arrived,guest:guest?.status,
    enteredAt:s.metro.enteredAt};
}
export function restoreMetro(s,data){
  // Older bookmarks hold coordinates from before the kiosks moved off
  // the road. Resolve station IDs on foot as well as during a journey.
  for(const pin of [s.journal?.waypoint,...(s.journal?.saved||[])]){
    const stop=metroStop(pin?.id);
    if(stop){pin.x=stop.x;pin.z=stop.z;}
  }
  if(s.unit!=='metro'||!metroStop(s.interior))return;
  const start=Number.isFinite(data?.start)?Math.max(0,Math.min(s.time,data.start)):s.time;
  const ride=metroOnboard(s)?route(s.interior,data?.to,start,data?.via):null;
  const arrived=!ride&&data?.arrived===true;
  const guest=(ride||arrived)&&['waiting','following','guided'].includes(data?.guest)
    ?guestAt(s.z<5.6?0:1.6,Math.min(8.12,s.z+1.82),data.guest):null;
  s.metro={ride,arrived,guest};
  if(Number.isFinite(data?.enteredAt))s.metro.enteredAt=Math.max(0,Math.min(s.time,data.enteredAt));
  else if(!ride&&!arrived&&s.z< -1.2)s.metro.enteredAt=s.time;
}
export function metroTiming(s){
  const ride=s.metro?.ride;
  if(!ride)return null;
  const {start,duration,path}=ride,elapsed=s.time-start;
  const ratio=Math.max(0,Math.min(1,(elapsed-.76)/(duration-1.6)));
  const index=Math.min(path.length-1,Math.floor(ratio*(path.length-1))+1);
  return {next:path[index],from:path[index-1],service:metroLink(path,index,ride.via),ratio,
    seconds:Math.ceil(Math.max(0,duration-elapsed)),
    doors:Math.max(0,Math.min(1,elapsed/.62,(duration-elapsed)/.72))};
}

// The carriage and its seated passengers use one braking curve. The first
// walker does not cross the threshold until both doors have slid apart.
export function metroArrival(s){
  const m=s.metro;
  if(!m||m.ride||m.arrived||!Number.isFinite(m.enteredAt)||s.z>=4.4)return null;
  const age=Math.max(0,s.time-m.enteredAt);
  if(age>=1.96)return null;
  return {x:age<1.51?-25*(1-age/1.51)**2:0,doors:Math.min(1,(1.96-age)/.45)};
}
const tell=(s,text)=>s.events.push({type:'notification',text});
export const fieteLines=[
  'Hey, ich bin Fiete. Ich bin blind. Zeigst du mir den Ausgang?',
  'Kein Zuhause, aber vier Linien. Mein Wohnzimmer ist riesig.',
  'Ich frag am Schalter. Gute Fahrt!',
  'Danke! Wenn du unten Mundharmonika hörst, das bin ich.'
];
const speak=(s,i)=>s.events.push({type:'subtitle',speaker:'Fiete',text:fieteLines[i]});
function follow(s,g,dt){
  // Guide through the carriage door before following onto the stairs.
  let x=s.x,z=s.z,space=1.38;
  if(s.z>=6.22&&g.z>5.4&&Math.abs(s.x)<2.1){
    // Stand across the aisle from the player instead of directly behind
    // their shoulder, where the partner and cane disappear from view.
    if(s.preferredView==='first'){
      // On boarding, the first-person camera looks along the carriage.
      // Give the request room beside the centre handrail, inside that view.
      x=Math.min(4.28,s.x+2.08);
      z=Math.max(7.43,Math.min(8.53,s.z+(s.z>8.1?-.83:.83)));
    }else{
      x=s.x+1.18;
      z=s.z>8.1?6.97:8.94;
    }
    space=.06;
  } else if(s.z<6&&g.z>5.4&&(Math.abs(g.x)>1.1||Math.abs(s.x)>1.1)){
    x=0;z=g.z>6.18&&Math.abs(g.x)>1.1?7.55:4.84;space=.08;
  } else if(s.z<-.6&&g.z>-.8&&Math.abs(g.x)>1.94){
    x=0;z=-.48;space=.1;
  } else if(g.z<5.35&&s.z>5.8){
    x=0;z=Math.abs(g.x)>1.1?4.5:6.62;space=.1;
  } else if(s.z<4.8&&Math.abs(s.x)<2.1){
    x=s.x>.28?s.x-1.23:s.x+1.23;
    z=s.z+1.04;
    space=.12;
  }
  const dx=x-g.x,dz=z-g.z,d=Math.hypot(dx,dz);
  g.heading=Math.atan2(s.x-g.x,s.z-g.z);
  g.speed=d>space+.05?Math.min((d-space)/dt,4.88):0;
  if(g.speed){
    g.heading=Math.atan2(dx,dz);
    const gx=g.x+dx/d*g.speed*dt;
    g.z+=dz/d*g.speed*dt;
    const mx=g.z<-.95?1.96:g.z>5.1&&g.z<6.2?1.1:11.82;
    g.x=Math.max(-mx,Math.min(mx,gx));
  }
}
// A tap assists only the short, flat walk through the open middle door.
// Approach from the centre of the unobstructed platform before crossing
// the sill, even when the passenger starts next to a partition.
const atPlatform=s=>!s.metro.arrived&&!s.metro.guest&&!s.metro.ride&&
  s.z>=-1.2&&s.z<5.72&&Math.abs(s.x)<5.8;
function boardStep(s,dt){
  const m=s.metro;
  if(s.speed||!Number.isFinite(dt)||dt<=0){
    delete m.boarding;
    return;
  }
  const through=m.boarding.through;
  const x=-s.x,z=(through?7.84:4.42)-s.z;
  const distance=Math.hypot(x,z),speed=s.carrying?2.1:3.65;
  const step=Math.min(speed*dt,distance);
  if(distance>0){
    s.heading=Math.atan2(x,z);
    s.x+=x*step/distance;
    s.z+=z*step/distance;
    s.speed=speed;
  }
  if(step===distance){
    if(!through)m.boarding.through=true;
    else{
      s.speed=0;
      delete m.boarding;
      s.saveDue=true;
    }
  }
}
export function stepMetro(s,dt){
  const m=s.metro;
  if(m.boarding)boardStep(s,dt);
  const {ride,guest}=m;
  if(guest){
    if(guest.status==='waiting'&&(!ride||s.time-ride.start>=1.35)){
      guest.status='following';
      speak(s,0);
    }
    if(guest.status!=='waiting')follow(s,guest,dt);
  }
  if(ride&&s.time-ride.start>=ride.duration){
    const stop=ride.path.at(-1);
    s.interior=stop.id;
    m.ride=null;
    m.arrived=true;
    if(!m.guest)m.arrivedAt=s.time;
    tell(s,'Ankunft · '+stop.label+' · Türen offen');
    s.saveDue=true;
  }
}
export function metroAction(s){
  const {ride,guest,arrived}=s.metro;
  if(s.metro.boarding)return {id:'metro:stop',label:'Anhalten',detail:'Zum Wagen'};
  const question=guest?.status==='following'&&Math.hypot(s.x-guest.x,s.z-guest.z)<3.65;
  if(!ride&&s.z<-8.82){
    const exit={id:'metro:exit',label:guest?.status==='guided'?'Fiete hinausführen':arrived?'Zur Strasse':'Zurück zur Strasse',detail:metroStop(s.interior).label};
    if(question)exit.alternate={id:'metro:guide',label:'Fiete helfen',detail:'Zum Ausgang begleiten'};
    return exit;
  }
  if(question)return {
    id:'metro:guide',label:'Fiete helfen',detail:'Zum Ausgang begleiten',
    alternate:{id:'metro:decline',label:'Alleine weiter',detail:'Fiete fragt am Schalter'}
  };
  if(ride){
    const t=metroTiming(s);
    return {id:'metro:ride',label:ride.path.at(-1).label+' · '+t.seconds+' s',detail:'Nächster Halt · '+t.next.label,disabled:true};
  }
  const alight={id:'metro:alight',label:'Aussteigen',detail:metroStop(s.interior).label};
  if(canBoard(s)||arrived&&metroOnboard(s)){
    if(guest?.status==='guided'||!canBoard(s))return alight;
    const trip={id:'metro:choose',label:'Fahrziel wählen',detail:'Metro · Kostenlos'};
    return arrived?{...alight,alternate:trip}:trip;
  }
  const leaving=arrived||guest?.status==='guided';
  if(atPlatform(s))return {id:'metro:board',label:'Einsteigen',detail:'Im Wagen Ziel wählen'};
  return {id:'metro:walk',disabled:true,label:leaving?'Treppe hoch':'In den Zug',detail:leaving?'Ausgang':'Mittlere Tür · Geradeaus'};
}
export function useMetro(s,action,land){
  const id=action.id;
  if(id==='metro:enter'){
    const stop=metroStop(action.stop);
    const room=metroRoom(stop.id);
    Object.assign(s,room.spawn,{interior:stop.id,unit:'metro',speed:0,metro:idle(),aiming:false,scoped:false});
    s.metro.enteredAt=s.time;
    if(s.journal.waypoint?.id===stop.id)s.journal.waypoint=null;
    tell(s,'Treppe hinunter · Im Zug das Ziel wählen');
  }else if(id==='metro:board'&&atPlatform(s)){
    s.speed=0;
    s.metro.boarding={through:Math.abs(s.x)<1.05};
  }else if(id==='metro:stop'){
    delete s.metro.boarding;
    s.speed=0;
  }else if(id==='metro:choose'&&canBoard(s))s.openPanel='metro';
  else if(id==='metro:alight'){
    Object.assign(s,{x:0,z:4.24,heading:Math.PI,speed:0});
    if(s.metro.guest)Object.assign(s.metro.guest,{x:1.016,z:5.57});
  }else if(id==='metro:guide'){
    s.metro.guest.status='guided';
    speak(s,1);
  }else if(id==='metro:decline'){
    s.metro.guest=null;
    speak(s,2);
  }else if(id==='metro:exit'){
    const stop=metroStop(s.interior);
    const spot=streetLanding(stop,s.journal.waypoint,land);
    if(!spot){tell(s,'Ausgang blockiert · Kurz warten');return;}
    if(s.journal.waypoint?.id===stop.id)s.journal.waypoint=null;
    if(s.metro.guest?.status==='guided'){
      changeTrust(s,3,'Fiete am Ausgang');
      speak(s,3);
    }
    Object.assign(s,{...spot,interior:null,unit:'',speed:0});
    delete s.metro;
  }
  s.saveDue=true;
}
// A commuter gets up before the doors open, follows the aisle, then turns
// onto the platform. Leave the aisle to Fiete during an assisted journey.
function commuter(s,actor){
  const m=s.metro;
  if(!m||m.guest||!m.ride&&!Number.isFinite(m.arrivedAt))return;
  const t=s.time-(m.ride?m.ride.start+m.ride.duration:m.arrivedAt);
  if(t< -4.1)return;
  const ease=f=>Math.max(0,Math.min(1,f));
  const seat=ease((t+4.1)/.7),aisle=ease((t+3.4)/3.28),step=ease((t-.17)/2.25),platform=ease((t-2.42)/2);
  const walking=t<-.12||t>.17&&t<4.42;
  const x=7.26-6.21*aisle+3.51*platform,z=9.4-1.41*seat-4.14*step-.86*platform;
  // Keep the passage clear if the player walks along this side of the aisle.
  const avoid=Math.max(0,.84-Math.hypot(x-s.x,z-s.z));
  const turn=ease((t+3.6)/.41)-ease((t+.36)/.44);
  const heading=Math.PI+turn*1.56-1.33*ease((t-2.17)/.47)-1.81*ease((t-4.28)/.5);
  Object.assign(actor,{x:x+(x>s.x?1:-1)*Math.min(avoid,.38),z,heading,
    pose:walking?'walk':'idle',speed:walking?1.91:0,seated:false,y:.02});
}
// A local boards ahead of Milo. Once the doors close the same passenger
// stays in the left-hand bay for the journey, including after a save.
function boardingRider(s){
  const t=s.time-(s.metro?.enteredAt??-8);
  const ramp=(from,length)=>Math.max(0,Math.min(1,(t-from)/length));
  const platform=ramp(0,1.15),door=ramp(1.15,1.98),aisle=ramp(3.13,1.22),seat=ramp(4.35,.7);
  const x=-3.46+2.44*platform-2.4*aisle,z=2.53+1.15*platform+4.31*door+1.41*seat;
  const seated=t>=5.05;
  const heading=1.13*(1-ramp(.96,.38))-1.57*ramp(2.94,.38)+1.57*ramp(4.12,.44)+Math.PI*ramp(4.73,.32);
  return {id:'metro:local',kind:'person',variant:13,x,z,y:.02,pose:seated?'sit':'walk',seated,heading,speed:seated?0:2.13};
}
export function metroRiders(s){
  const actors=[
    [-5.34,9.4,2],[-8.23,6.65,7],[7.26,9.4,9],[5.34,6.65,3],
    [3.42,9.4,5],[-5.34,6.65,4]
  ].map(([x,z,variant],i)=>riderAct(s,{id:'metro:rider'+i,kind:'person',variant,x,z,y:.02,
    pose:'sit',seated:true,heading:z>8?Math.PI:0,speed:0},Math.sign((z-8)*x),i,variant===5,!s.metro?.ride));
  commuter(s,actors[2]);
  const arrival=metroArrival(s);
  if(arrival)for(const actor of actors)actor.x+=arrival.x;
  actors.push(boardingRider(s));
  const g=s.metro?.guest;
  if(g)actors.push({...g,id:'metro:fiete',kind:'person',variant:11,y:metroFloor(g.z),
    pose:g.speed>.1?'walk':g.status==='following'?'talk':'idle',outfit:{top:5,accessory:1}});
  return actors;
}
