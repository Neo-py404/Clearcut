// The three linked Westkai assignments keep ordinary navigation, gear and
// vehicle rules. No checkpoint, target or aircraft gets moved to the player.
import {buildingFor} from './map.mjs';
import {terrainHeight} from './island.mjs';
import {roundsLeft} from './rounds.mjs';
import {hut} from './ridge-hut.mjs';

export const relayId='b:land:sued:5';
export const villaId='b:land:adler:4';
export const helipad={x:420,z:-336,heading:Math.atan2(-40,-174)};
export const returnPad={x:316,z:-330};
export const stormSpeaker='Kira';
export const fieldLines={
  balcony:'Das ist Viktor mit der goldenen Krawatte. Bleib am Fernrohr.',
  shelter:'Zurück zum roten Dach. Drinnen steht mein Funkgerät.',
  safe:'Ich hab dich. Die Luft ist rein. Dein Geld ist unterwegs.',
  rescue:'Die Kiste ist da. Am Südhof gibt es wieder warmes Essen.',
  strike:'Das Band beweist, wer die Mahnungen gefälscht hat. Ich bringe es zur Zeitung.',
  helicopter:'Grün ist unser Landeplatz. Gelb gehört dem Stützpunkt.',
  next:'Im Handy unter Beruf wartet dein nächster Auftrag.'
};

// The handover desk is still staffed when the player gets out or returns
// later. No one stands on the landing marker or underneath the rotors.
export function crewChief(s){
  const p=s.profession;
  if(!p||s.jail||s.interior)return null;
  if(s.rating==='brutal'&&(s.passUntil>s.time||p.stage===4&&assignmentOf(s)===tracks)){
    const stop=tracks.steps[4],x=stop.x+1.46,z=stop.z+1;
    if(Math.hypot(x-s.x,z-s.z)<50)return {id:'pass-kira',name:stormSpeaker,role:'Passhöhe',
      x,z,y:terrainHeight(x,z)+.11,heading:Math.atan2(s.x-x,s.z-z),variant:6,kind:'adult',adult:true,
      visible:true,storyActor:true,pose:s.passUntil>s.time?'phone':'wave',emotion:'neutral',emotionAge:0};
  }
  if(!p.stormDone&&!(p.storm&&p.active&&p.stage===3))return null;
  const x=returnPad.x+8,z=returnPad.z+14;
  if(Math.hypot(x-s.x,z-s.z)>58)return null;
  const onDuty=!p.stormDone;
  return {id:'flight-kira',x,z,y:.125,heading:Math.atan2(s.x-x,s.z-z),name:stormSpeaker,
    role:'Flugtechnik',variant:6,kind:'adult',adult:true,visible:true,storyActor:true,
    pose:onDuty?'wave':'survey',emotion:'neutral',emotionAge:0};
}
const home=buildingFor(villaId);
const radio=buildingFor(relayId);
const dealer=buildingFor('b:-3:-7:3').door;
const stop=(at,name,x,z,kind,label,extra)=>({at,name,x,z,kind,label,...extra});
const job=(art,title,story,pay,steps)=>({art,title,story,pay,steps});
const between=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export const skyline=job('skyline','Ein Glas auf die Miete',
  'Viktor Glanz kauft geräumte Wohnungen. Dein Haus steht auf seiner Liste. Heute trinkt er auf dem Balkon.',126,[
    stop('signal-rock','Südkopf · Fernrohr',52.1,547.5,'inspect','Viktors Foto prüfen',{clue:'scope'}),
    stop('villa',home.name,home.door.x,home.door.z,'target','Viktor am Balkon · 100 m',{target:'Viktor Glanz',range:100,tycoon:true}),
    stop('refuge-stone','Südkopf · Unterstand',hut.x,hut.z,'quiet','Untertauchen und Kira anrufen')
  ]);
export const tracks=job('tracks','Schritte im Nebel',
  'Seit Glanz weg ist, bewacht Bigfoot sein Versteck. Folge den riesigen Spuren. Wir brauchen das Funkgerät am Halsband.',164,[
    stop('gamepath','Wildwechsel',340,570,'inspect','Fussspur untersuchen',{clue:'track'}),
    stop('gamehide','An der Waldkante',350,594,'timing','Lockruf im goldenen Feld',{clue:'whistle'}),
    stop('bigfoot','Wacholderlichtung',350,615,'target','Bigfoot im Wald treffen',{target:'Bigfoot',beast:true,range:0}),
    stop('receiver','Den roten Sender finden',350,615,'take','Sender vom Halsband lösen',{clue:'beacon'}),
    stop('lodge','Passhöhe',268,536,'quiet','Kira den Sender geben')
  ]);
function flight(rescue){
  return job('storm',rescue?'Sturmvogel · Hilfsflug':'Sturmvogel · Funkstille',
    rescue?'Der Südhof ist abgeschnitten. Hol die Hilfskiste am Stützpunkt und flieg sie zum roten Dach. Wir warten auf Feld B.':
      'Die falschen Mahnungen kommen vom Südhof. Hol das Beweisband aus der Basis. Das leere Sendehaus muss weg.',rescue?145:265,[
      stop('evidence','Tor 7 · Stützpunkt',420,-323,rescue?'take':'theft',rescue?'Hilfskiste einladen':'Beweisband stehlen',{clue:'case'}),
      stop('rotor','Hubschrauber H7',helipad.x,helipad.z,'fly','Einsteigen und auf 12 m steigen',{air:'launch'}),
      stop('relay','Südhof 5 · Rotes Dach',radio.x,radio.z,'fly',rescue?'Hilfskiste abwerfen':'Leeres Haus sprengen',{air:'drop'}),
      stop('hangar-b','Flughafen · Feld B',returnPad.x,returnPad.z,'fly',rescue?'Auf Feld B landen':'Landen und Band übergeben',{air:'land'})
    ]);
}
export const storms={strike:flight(false),rescue:flight(true)};
export function hasClearance(s){
  const p=s.profession;
  return !!p?.role && (s.film?.chosen==='care'||s.film?.handed||p.stormDone||
    Object.values(p.cleared).some(n=>n>0)||Object.values(p.replayed).some(n=>n>0));
}
export function assignmentOf(s){
  const p=s.profession;
  if(!p?.active||p.slot!=null||p.legacy||s.jail||s.arrest||s.defeat)return null;
  if(p.storm)return storms[p.storm]||null;
  if(p.role!=='hitman'||s.rating!=='brutal')return null;
  return p.cleared.hitman===0?skyline:p.cleared.hitman===2?tracks:null;
}

export function missingGear(s,mission,stage){
  if(mission===skyline){
    if(stage>1)return '';
    if(!s.life.sniper)return 'Sniper bei Nela kaufen';
  }else if(mission===tracks){
    if(stage>2)return '';
    if(!s.life.pistol&&!s.life.compact&&!s.life.mg&&!s.life.sniper)return 'Waffe bei Nela kaufen';
  }else return '';
  return roundsLeft(s)?'':'Munition bei Nela holen';
}
export function resupply(s,c){
  const label=missingGear(s,c.mission,c.p.stage);
  return label?{...dealer,at:'dealer',kind:'take',name:'Nela · Nachtmarkt',label,supply:true}:null;
}

// Separate patrol lanes leave a clear shot from the telescope throughout
// every turn. Only the defeated indices belong in the save, never positions.
const sentries=[
  ['Sandro',-7.35,.83],['Noel',-4.65,.74],['Ava',-2.08,.68],
  ['Lino',3.65,.92],['Alma',6.87,1.12]
];
export const guardCount=sentries.length;
export const guardsDown=p=>p.guards?.length||0;
export const sentryId=(id,index)=>id+'-guard-'+index;

export function balconyActors(s,id){
  const {guards=[]}=s.profession;
  const task=skyline.steps[1],actors=[];
  function patrol(key,name,centre,radius,lane,tycoon){
    const rate=tycoon?.71:1.07+.09*(lane%3);
    const phase=s.time*rate+lane*2.37;
    const velocity=radius*rate*Math.cos(phase);
    const x=task.x+centre+radius*Math.sin(phase);
    const z=task.z+(tycoon?.24:-.47)+.12*Math.cos(phase);
    const paused=Math.abs(velocity)<.22;
    actors.push({id:key,x,z,y:home.baseY+home.h*.45+.27,heading:Math.PI-1.41*Math.tanh(velocity*2.3),
      speed:Math.abs(velocity),kind:'adult',adult:true,visible:true,contractKind:'target',name,
      variant:tycoon?4:lane+6,role:tycoon?'Zielperson':'Leibwache',tycoon,
      protected:tycoon&&guards.length<guardCount,sentry:tycoon?undefined:lane,
      ...(tycoon?{supply:'water',supplyLift:Math.sin(phase)**8}:{}),
      pose:paused?'idle':'walk',emotion:'neutral',emotionAge:0});
  }
  sentries.forEach(([name,centre,radius],i)=>{
    if(!guards.includes(i))patrol(sentryId(id,i),name,centre,radius,i,false);
  });
  patrol(id,task.target,.56,1.08,guardCount,true);
  return actors;
}

export function forestActor(s,t,id,time=s.time){
  const x=t.x+2.28*Math.sin(time*.76),z=t.z+.52*Math.cos(time*1.52);
  return {id,x,z,y:terrainHeight(x,z)+.095,heading:.18+Math.sin(time*.76)*.26+Math.PI,
    name:t.target,variant:0,kind:'beast',visible:true,role:'Bigfoot',
    pose:'run',beast:true,contractKind:'target'};
}

// Movement is deterministic. One timestamp restores both the body and
// the collar's position without accepting arbitrary coordinates from saves.
export function collarSite(s){
  if(s.beastFall)return s.beastFall;
  const at=s.profession?.beastAt;
  if(!Number.isFinite(at)){
    const {x,z}=tracks.steps[2];
    return {x,z,y:terrainHeight(x,z)+.095,at:-Infinity};
  }
  const {x,y,z,heading}=forestActor(s,tracks.steps[2],null,at);
  return {x,y,z,heading,at};
}

export function airTarget(s,task){
  if(!task.air)return task;
  if(s.inCar&&s.rideType==='helicopter'){
    if(s.parked?.damage>=100&&!s.altitude)return {...task,x:s.x,z:s.z,name:'Pannendienst'};
    return task.air==='launch'?{...task,x:s.x,z:s.z}:task;
  }
  // Track the closest working aircraft. When both are wrecked, players can
  // still board the nearer one and use the ordinary breakdown service.
  let best,wreck;
  for(const v of [s.parked,...s.fleet]){
    if(v?.rideType!=='helicopter')continue;
    if(v.damage>=100){
      if(!wreck||between(v,s)<between(wreck,s))wreck=v;
    }else if(!best||between(v,s)<between(best,s))best=v;
  }
  const v=best||wreck||helipad;
  return {...task,x:v.x,z:v.z,name:!best&&wreck?'Helikopter · Pannendienst':between(v,helipad)<5?'Feld H7':'Helikopter'};
}
// The map has north on the positive Z axis. Looking north, increasing X
// appears on the left. Positive screen rotation means turn right.
export function courseTo(s,t){
  const heading=s.heading-Math.atan2(t.x-s.x,t.z-s.z);
  return Math.atan2(Math.sin(heading),Math.cos(heading))*180/Math.PI;
}
export function airHint(s,task){
  if(!s.inCar||s.rideType!=='helicopter')return 'Zum Helikopter';
  if(s.parked?.damage>=100)return s.altitude?'Zur Reparatur landen':'Pannendienst rufen';
  if(task.air==='launch')return 'Steigen halten';
  const gap=between(s,task);
  if(task.air==='land'){
    if(gap>11)return 'Zum H auf dem Vorfeld';
    if(Math.abs(s.speed)>2)return 'Abbremsen';
    return s.altitude>0?'Sinken halten':'Abgeben';
  }
  if(gap>25)return 'Zum roten Dach';
  if(s.altitude<14)return 'Auf 14 m steigen';
  if(s.altitude>55)return 'Unter 55 m sinken';
  if(Math.abs(s.speed)>18)return 'Langsamer fliegen';
  return s.profession.storm==='rescue'?'Jetzt abwerfen':'Ziel bestätigen';
}
export function airAction(s,task){
  if(!s.inCar||s.rideType!=='helicopter'||s.parked?.damage>=100||task.air==='launch')return null;
  const land=task.air==='land';
  if(between(s,task)>(land?11:25))return null;
  const disabled=land?s.altitude>0||Math.abs(s.speed)>2:
    s.altitude<14||s.altitude>55||Math.abs(s.speed)>18;
  return {label:land?'Einsatz abschliessen':s.profession.storm==='rescue'?'Kiste abwerfen':'Abwurf',
    disabled,detail:airHint(s,task)};
}
