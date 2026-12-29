import {changeTrust} from './social-credit.mjs';
import {buildingFor,civicSites,isLand,isRoad} from './map.mjs';

// Pins are on the public pavement. The canopy stands another 2.4 m behind
// the pin, so a route always ends in front of the entrance.
const stops = [
  ['air','Flughafen',145,-335], ['art','Inselmuseum',22.5,-112.5],
  ['old','Altmarkt',14.5,-66.75], ['hub','Zentrum',30,19],
  ['med','Spital Westkai',-109,29], ['bay','Sichelstrand',-263.1,208],
  ['licht','Lichtbrück',-530.5,26], ['dock','Hafen',-127.75,-83],
  ['mall','Marina Center',164,11], ['grove','Höhenweg',343,118],
  ['park','Abenteuerpark',236,376], ['rail','Nordbahnhof',98,373],
  ['film','Kino',-37,371.5], ['yard','Kupferallee',-686,-311],
  ['south','Am Kran',-697,-170], ['tower','Helioturm',-734,70],
  ['work','Panoramaweg',-770.5,310], ['alp','Gipfelbahn',-651,455],
  ['pass','Birkenpass',251,527], ['copper','Kupferrain',537,46]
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
  ['M4','Höhenzug',0x92caff,'pass park grove copper']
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
  // The gate is in the flat forecourt shared with the valley cable car.
  // Further up the mountain, its trail and gondola directions take priority.
  if(s.x< -440&&s.z>=420&&distance(s,metroStop('metro:alp'))>22)return null;
  // Offer a shortcut for an explicit map pin, never for a timed objective.
  const exact=metroStop(goal.id);
  if(!exact&&(!goal.id||goal.id!==s.journal?.waypoint?.id))return null;
  const direct=distance(s,goal);
  if(direct<(exact?86:150))return null;
  const destination=exact||metroDestination(goal);
  if(!destination)return null;
  let best=null,limit=exact?direct*.7:Math.min(112,direct*.55-distance(goal,destination));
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
    return {id:'metro:enter',stop:p.id,label:'Zur Metro',detail:p.label+' · '+p.lines.join(' / '),x:p.x,z:p.z};
  }
}
export const metroExit=p=>({x:p.x,z:p.z,normalX:0,normalZ:-1,heading:Math.PI});
const landmarks={'metro:art':civicSites.museum,'metro:med':civicSites.hospital,'metro:film':'b:-1:6:landmark'};
const westExit=new Set(['metro:bay','metro:dock','metro:tower']);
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
  const target=pin&&pin.id!==stop.id&&metroDestination(pin)===stop?pin:null;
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
export const canBoard=s=>s.unit==='metro'&&metroOnboard(s)&&!s.metro?.ride;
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
  s.metro={ride,guest,arrived:false};
  s.heading=s.x>3?-Math.PI/2:Math.PI/2;
  s.speed=0;
  s.events.push({type:'notification',text:'Nächste Fahrt · '+ride.path.at(-1).label});
  s.saveDue=true;
  return true;
}
export function saveMetro(s){
  if(s.unit!=='metro'||!s.metro)return null;
  const {ride,arrived,guest}=s.metro;
  return {to:ride?.path.at(-1).id,start:ride?.start,via:ride?.via,arrived,guest:guest?.status};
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
    x=s.x+1.18;
    z=s.z>8.1?6.97:8.94;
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
export function stepMetro(s,dt){
  const m=s.metro;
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
    tell(s,'Ankunft · '+stop.label+' · Türen offen');
    s.saveDue=true;
  }
}
export function metroAction(s){
  const {ride,guest,arrived}=s.metro;
  const question=guest?.status==='following'&&Math.hypot(s.x-guest.x,s.z-guest.z)<3.65;
  if(!ride&&s.z<-8.82){
    const exit={id:'metro:exit',label:guest?.status==='guided'?'Fiete hinausführen':'Zur Strasse',detail:metroStop(s.interior).label};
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
  return {id:'metro:walk',disabled:true,label:leaving?'Treppe hoch':'In den Zug',detail:leaving?'Ausgang':'Mittlere Tür · Geradeaus'};
}
export function useMetro(s,action,land){
  const id=action.id;
  if(id==='metro:enter'){
    const stop=metroStop(action.stop);
    const room=metroRoom(stop.id);
    Object.assign(s,room.spawn,{interior:stop.id,unit:'metro',speed:0,metro:idle(),aiming:false,scoped:false});
    if(s.journal.waypoint?.id===stop.id)s.journal.waypoint=null;
    tell(s,'Treppe hinunter · Im Zug das Ziel wählen');
  }else if(id==='metro:choose')s.openPanel='metro';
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
export function metroRiders(s){
  const actors=[
    [-5.18,9.4,2],[-8.65,6.65,7],[7.61,9.4,9],[5.67,6.65,3]
  ].map(([x,z,variant],i)=>({id:'metro:rider'+i,kind:'person',variant,x,z,y:.06,
    pose:'sit',seated:true,heading:z>8?Math.PI:0,speed:0}));
  const g=s.metro?.guest;
  if(g)actors.push({...g,id:'metro:fiete',kind:'person',variant:11,y:metroFloor(g.z),
    pose:g.speed>.1?'walk':g.status==='following'?'talk':'idle',outfit:{top:5,accessory:1}});
  return actors;
}
