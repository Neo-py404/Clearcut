import { trainAt, trainStops, trainPeriod } from './island.mjs';
import { marketStalls } from './underpass.mjs';
import { railDelay, railMotion } from './rail-incident.mjs';
import {stationOffer,useStation,trainJump} from './rail-station.mjs';
import { cut } from './moments.mjs';
import { cabAction, driveTrain, enterCab, leaveTrain, walkAisle } from './transit.mjs';
import { contractRailStop,arriveForWork } from './profession.mjs';
import { portals, placeInside, fieldPoints as sites, roomLayout, bookShelf } from './premises.mjs';
import { nearbyInlet, shaftForLid, descendAt } from './underworks.mjs';

export const museumPieces = [
  ['Der blaue Splitter', 'Die Adern im Berg klingen beim Berühren. Finde die Kristallhöhle und die alte Kupfermine.'],
  ['Ein Modell für alle', 'Die Stadt im Massstab 1:500 hat bezahlbare Wohnungen. Im Massstab 1:1 arbeiten wir noch daran.'],
  ['Wirbel aus Glas', 'Beim Bau des Tunnels fanden die Arbeiter dieses Gebilde. Niemand vermisst den Kronleuchter im Rathaus.'],
  ['Die Gezeitenmaschine', 'Sie lief dreissig Jahre minutengenau. Dann wechselte jemand die Batterie.'],
  ['Der letzte Schlepper', 'Der Schlepper Pina zog 1974 ein ganzes Kino in den Hafen. Das Publikum blieb bis zum Abspann an Bord.']
];
const sector = kind => kind === 'outfall' ? 'sewer' : kind;

export function relics(room) {
  if (!room) return [];
  if (room.kind === 'museum') return room.fixtures.filter(f => f.tag?.startsWith('exhibit'))
    .map((p,i) => ({ ...p, title: museumPieces[i][0] }));
  return (sites[sector(room.kind)] || []).map(([x,z,title]) => ({ x,z,title }));
}

const distance = (s,p) => Math.hypot(s.x-p.x,s.z-p.z);
function nearest(s, group) {
  let best, d = 3.45;
  for (const item of group) {
    const n = distance(s,item);
    if (n < d) { best = item; d = n; }
  }
  return best;
}
export function transitAction(s) {
  if(s.railDeck)return stationOffer(s,trainStops.find(p=>p.id===s.railDeck.id));
  if (s.onTrain) {
    const t = trainAt(s.time + (s.railOffset || 0));
    if(s.railApproach)return {id:'rail:off',label:'Abbrechen',detail:'Einfahrt · '+t.next.title};
    if(s.alighting)return {id:'rail:off',label:'Aussteigen',detail:t.stop?.title,disabled:true};
    const exit = trainStops.find(p=>p.id===s.railExit);
    return t.stop ? { id:'rail:off',label:'Aussteigen',detail:t.stop.title,alternate:cabAction(s,t.stop) } :
      { id:'rail:request', label:s.stopRequested ? 'Halt gewählt' : 'Nächster Halt', disabled:s.stopRequested,
        detail:t.next.title + ' · ' + (s.cab ? Math.round(s.speed*3.6)+' km/h' : Math.ceil(t.remaining) + ' s')+
          (exit && exit!==t.next ? ' · Ausstieg '+exit.title : '') };
  }
  if (s.inCar || s.interior || s.onRoof || s.jumpAge || s.swimming || s.climb || s.seat) return null;
  const pad = nearest(s, trainStops);
  if (pad) {
    const repair=Math.ceil(railDelay(s));
    if(repair)return {id:'rail:repair',label:'Gleis gesperrt',detail:'Reparatur · '+repair+' s',disabled:true,x:pad.x,z:pad.z};
    return stationOffer(s,pad);
  }
  const p = nearbyInlet(s) || nearest(s,portals);
  if (!p) return null;
  const m = shaftForLid(p.id);
  const passage = { id:'passage:'+p.id,label:m?'Pumpwerk':'Betreten',detail:p.name,x:p.x,z:p.z };
  if (!m) return passage;
  const entry = { id:'passage:gallery:'+p.id,label:'Hinabsteigen',detail:'Kanalnetz · '+m.label,x:p.x,z:p.z };
  if (p.id==='sewer'||p.id==='outfall') entry.alternate={...passage,detail:'Drei Ventile · Abkürzung'};
  return entry;
}

function notify(s,text,speaker = '') {
  s.events.push({ type: speaker ? 'subtitle':'notification', speaker,text });
}
const railLandmarks={
  'rail-central':'Am Nordbahnhof geht es mit der Linie 8 weiter in die Stadt.',
  'rail-pass':'Am Pass zweigt der Weg zur Kristallhöhle ab.',
  'rail-forest':'Hinter dem Tannenwald liegt die alte Bergbauregion.',
  'rail-copper':'Früher fuhr das Kupfer aus der Mine mit dieser Bahn zum Hafen.',
  'rail-terminal':'Beim Flughafen Süd stehen die Flugzeuge hinter der Landebahn.',
  'rail-harbour':'Am Westkai kannst du den Frachtschiffen zusehen.',
  'rail-quay':'Hier biegt die Inselbahn vom Wasser in die Stadt ab.',
  'rail-city':'Von hier ist es ein kurzer Weg zur Schule am Kai.',
  'rail-north':'Am Nordhang führt die Strasse weiter zum Nordboulevard.'
};
const scenicNotes={
  'rail-central':'An den Gleisen beginnt der Nordboulevard. Von dort führt die Buslinie in die Seegärten.',
  'rail-pass':'Oben am Schiefergrat liegt die Villa Morgenrot. Vom Pass führt ein Weg weiter zu den Häusern.',
  'rail-forest':'Zwischen den Tannen stehen die Chalets von Waldheim. Hol dir dort einen Stempel für dein Inselheft.',
  'rail-copper':'Unter dem Kupfertal liegt das alte Schichtbuch. Der letzte Eintrag wartet noch in der Mine.',
  'rail-terminal':'Die lange Gerade hinter dem Terminal ist die Startbahn. Am Flughafen kannst du selbst fliegen lernen.',
  'rail-harbour':'Die Kräne markieren den Industriehafen. Schau im Museum nach dem Modell des Schleppers Pina.',
  'rail-quay':'Auf dem Viadukt über dem Kaiquartier fahren wir direkt über den Strassenverkehr.',
  'rail-city':'Die Schule steht gleich an der Kurve. Hinter den Häusern liegt Sofias Ecke.',
  'rail-north':'Bis zur letzten Kurve vor dem Nordbahnhof fährt die Bahn genau nach Norden.'
};

const landingOffsets=[[0,0],[1,0],[0,1],[-1,0],[0,-1],[2,0],[-2,0],[0,2],[0,-2],[3,0],[-3,0]];
const platformExit=(p,canExit)=>landingOffsets.find(([dx,dz])=>canExit(p.x+dx,p.z+dz));
export function trainStep(s, canExit,input={},duration=0) {
  if (!s.onTrain) return;
  driveTrain(s,input,duration);
  let t = trainAt(s.time + (s.railOffset || 0));
  if(s.railApproach){
    if(!t.stop){
      // Stay at the platform as all three carriages follow the real spline.
      const p=t.next;
      Object.assign(s,{x:p.track.x,z:p.track.z,heading:trainAt(p.at).heading,railY:p.track.y+.58,speed:0});
      return;
    }
    // Count the approach against the called service's ten-second slot.
    // Only consume time while stationary, never skip a moving frame.
    s.railOffset=(s.railOffset+s.railApproach)%trainPeriod;
    s.railApproach=0;
    t=trainAt(s.time+s.railOffset);
  }
  walkAisle(s,input,duration);
  if(!s.cab&&duration>0){
    trainJump(s,input,duration);
    if(!t.stop&&!s.inspection&&s.time>=s.inspectAt){
      s.inspection=s.railTicket?'valid':'fined';
      s.railTicket=false;
      if(s.inspection==='fined')s.money=Math.max(0,s.money-50);
      s.events.push({type:'subtitle',speaker:'Kontrolleur',text:s.inspection==='valid'?'Billet gültig. Gute Fahrt!':'Kein Billet · $50 Busse'});
      s.saveDue=true;
    }
  }
  if(duration>0 && !t.stop && !s.cab && !s.stopRequested && s.lastAnnouncement!==t.next.id){
    s.lastAnnouncement=t.next.id;
    s.guideAt=s.time+Math.max(4,t.remaining*.48);
    s.events.push({type:'subtitle',speaker:'Inselbahn',text:'Nächster Halt '+t.next.title+'. '+railLandmarks[t.next.id]});
  }
  if(duration>0 && !t.stop && !s.cab && s.railGuide && s.time>=s.guideAt && t.remaining>3) {
    s.guideAt=Infinity;
    s.events.push({type:'subtitle',speaker:'Inselführung',text:scenicNotes[t.next.id]});
  }
  if(duration>0 && t.stop && s.lastAnnouncement===t.stop.id){
    s.lastAnnouncement=null;
    notify(s,t.stop.title+' · Umstieg auf Velo oder Motorrad am Bahnsteig.','Inselbahn');
  }
  if (t.stop && (s.stopRequested || !s.cab && s.railExit===t.stop.id)) {
    const p = t.stop;
    const landing=platformExit(p,canExit);
    if(landing&&!s.cab&&p.id!==s.boardedAt&&!s.alighting&&t.remaining>1.6){
      s.alighting={at:s.time};
    }
    if (landing&&(!s.alighting||s.time-s.alighting.at>=1.45)) {
      const onward=s.railExit===p.id && s.railAfter;
      arriveForWork(s,p);
      if(onward && !s.journal.waypoint && distance(p,onward)>5)s.journal.waypoint=onward;
      const x=p.x+landing[0],z=p.z+landing[1],pin=s.journal.waypoint;
      const heading=pin&&distance(p,pin)>2?Math.atan2(pin.x-x,pin.z-z):p.heading;
      Object.assign(s,{ onTrain:false, stopRequested:false, x,z,heading, speed:0, railY:0, swimming:false });
      if(s.railDetain){
        s.detained=true;s.custodyLevel=3;
        s.arrestingOfficer={name:'Bahnpolizei',variant:2,x:x+1,z};
      }
      leaveTrain(s);
      if (s.boardedAt !== p.id) {
        cut(s,'platform');
        s.life.trips++;
        if (!s.life.finds[p.id]) {
          s.life.finds[p.id] = 1;
          s.money += 6;
          notify(s,p.title + ' · Neuer Bahnhofsstempel · +$6');
        }
      }
      return;
    }
  }
  if(!t.stop)s.alighting=null;
  Object.assign(s,{x:t.x,z:t.z,heading:t.heading,speed:t.speed*railMotion(s)*(s.cab?s.cabRate:1),railY:t.y+0.58,swimming:false});
}
export function useTransit(s,a,canExit) {
  if(!s.onTrain&&a.id.startsWith('rail:')&&railDelay(s))return;
  if(a.id.startsWith('rail:')&&useStation(s,a))return;
  if(a.id==='rail:threat'&&s.onTrain){
    s.railThreat=true;s.saveDue=true;
    s.events.push({type:'subtitle',speaker:'Fahrgast',text:'Lass uns in Ruhe! Ich rufe die Bahnpolizei!'});
    return;
  }
  if(a.id==='rail:inspector'&&s.onTrain&&s.life.ammo>0){
    s.life.ammo--;
    s.railDetain=true;
    s.stopRequested=true;
    s.inspection='alarm';s.saveDue=true;
    s.events.push({type:'sound',id:'shot'},{type:'subtitle',speaker:'Leitstelle',text:'Notruf! Bahnpolizei am nächsten Halt.'});
    return;
  }
  if (a.id.startsWith('passage:gallery:')) {
    const shaft=shaftForLid(a.id.slice('passage:gallery:'.length));
    if (!shaft || distance(s,shaft.street)>3.45) return;
    placeInside(s,'sewer','tunnel',descendAt(shaft));
    s.life.finds.sewerPlan=1;
    notify(s,'Kanalskizze im Inventar · '+shaft.code);
  } else if (a.id.startsWith('passage:')) {
    const id = a.id.slice(8);
    placeInside(s,id,id);
    const description = id === 'cave' ? 'Bring die drei Kristalle von tief nach hoch zum Klingen.' :
      id === 'mine' ? 'Suche das Schichtbuch, die Laterne und die Medaille.' :
        'Dreh alle drei Ventile auf. Am Ende des Gangs kommst du auf der anderen Seite der Stadt raus.';
    notify(s,description,'Inselpass');
  } else if (a.id === 'rail:off' || a.id === 'rail:request') {
    if(s.railApproach){
      const p=trainStops.find(stop=>stop.id===s.boardedAt);
      const landing=platformExit(p,canExit);
      if(!landing){notify(s,'Ausgang blockiert · Kurz warten.');return;}
      Object.assign(s,{onTrain:false,x:p.x+landing[0],z:p.z+landing[1],heading:p.heading,speed:0,railY:0});
      leaveTrain(s);
      return;
    }
    s.railExit = null;
    s.railAfter = null;
    s.stopRequested = true;
    trainStep(s,canExit);
  } else {
    if (!a.pad || s.stars) return;
    const cab=a.id==='rail:cab';
    if(!s.onTrain&&s.railDeck?.id!==a.pad.id)return;
    const remaining=trainAt(s.time+s.railOffset);
    if(remaining.stop!==a.pad)return;
    if(!cab&&remaining.remaining<2.8)s.railOffset=(s.railOffset+trainPeriod+remaining.remaining-2.8)%trainPeriod;
    if(cab && !enterCab(s,a.pad))return;
    delete s.railDeck;
    s.jumpAge=0;
    s.inspectAt=s.time+5.5;
    const workStop=!cab&&!s.railExit&&contractRailStop(s);
    if(workStop&&workStop!==a.pad.id)s.railExit=workStop;
    if(s.journal.waypoint?.id===a.pad.id)s.journal.waypoint=null;
    Object.assign(s,{onTrain:true,boardedAt:a.pad.id,stopRequested:false,aiming:false,speed:0,jumpY:0,
      transitAt:s.time,railApproach:0,aisle:null,alighting:null,railClaim:null,lastAnnouncement:null,saveDue:true});
    trainStep(s,canExit);
    if(!cab){
      const exit=trainStops.find(p=>p.id===s.railExit);
      notify(s,exit?'Inselbahn · Ausstieg '+exit.title:'Im Wagen mit Stick oder WASD gehen.');
    }
  }
}
export function bookAction(s, room) {
  const shelf = bookShelf(room);
  if (!shelf || s.voyage.foundCase || s.aiming || s.jumpAge || s.seat) return null;
  const { x, z } = shelf;
  const d = distance(s, shelf);
  if (d > 2.1 || (x-s.x)*Math.sin(s.heading) + (z-s.z)*Math.cos(s.heading) < .55*d) return null;
  const age = s.time - s.bookAt;
  if (age >= 0 && age < 12) return { id:'relic:case', label:'Geheimfach öffnen', x, z, disabled:age < .55 };
  return { id:'relic:book', label:'Blaues Buch ziehen', x, z };
}
export function discoveryAction(s, room) {
  if (!room) return null;
  const type = sector(room.kind);
  if (type === 'sewer' && s.z > 10) return {id:'relic:cross',label:'Leiter hoch',detail:room.kind === 'sewer' ? 'Hafen' : 'Markt',x:0,z:12};
  if (!sites[type] && type !== 'museum') return null;
  const points = relics(room), p = nearest(s,points);
  if (!p || distance(s,p)>2.85) return null;
  const i = points.indexOf(p), seen = s.life.finds[type + i];
  return {id:'relic:' + i, label:type === 'museum' ? 'Ansehen' : type === 'sewer' ? 'Ventil drehen' :
    type === 'cave' ? 'Anschlagen' : 'Untersuchen', detail:p.title + (seen ? ' ✓' : ''), x:p.x,z:p.z };
}
export function useDiscovery(s, a, room) {
  if (a.id === 'relic:book' || a.id === 'relic:case') {
    const offer = bookAction(s, room);
    if (!offer || offer.id !== a.id || offer.disabled) return;
    s.gesture = { pose:'repair', at:s.time, duration:.8 };
    if (a.id === 'relic:book') {
      s.bookAt = s.time;
      cut(s,'book',a);
      notify(s,'Klick. Hinter dem Buch ist ein kleines Fach.');
    } else {
      delete s.bookAt;
      s.voyage.foundCase = true;
      cut(s,'compartment',a,{priority:true});
      s.saveDue = true;
      notify(s,'Komet entdeckt. Den Gurt kannst du unter Handy › Lichtbrück › Komet anlegen.', 'Geheimfach');
    }
    return;
  }
  const type = sector(room.kind);
  if (a.id === 'relic:cross') {
    const p = portals.find(p => p.id === (room.kind === 'sewer' ? 'outfall' : 'sewer'));
    Object.assign(s,{interior:null,unit:'',x:p.x,z:p.z-1,heading:Math.PI,speed:0,seat:null,aiming:false});
    s.lastTrafficHit=s.emergedAt=s.time;
    cut(s,'drain-exit');
    notify(s,p.name + ' · Die Schuhe kannst du jetzt wegwerfen.');
    return;
  }
  const n = +a.id.split(':')[1];
  const points = relics(room), finds = s.life.finds;
  if (!points[n]) return;
  if (type === 'cave' && n && !finds[type + (n-1)]) {
    notify(s,'Der Kristall schweigt. Versuch zuerst den tieferen Ton am Eingang.'); return;
  }
  if (type === 'museum') notify(s,museumPieces[n][1],museumPieces[n][0]);
  const fresh=!finds[type+n];
  s.lastDiscovery = { id: type, index: n, at: s.time };
  finds[type + n] = 1;
  const total = points.filter((_,i) => finds[type+i]).length;
  if (total === points.length && !finds[type]) {
    const reward = type === 'museum' ? 34 : 42;
    finds[type] = 1; s.money += reward;
    notify(s,'Inselpass · ' + room.name + ' vollständig · +$' + reward);
  } else notify(s,points[n].title + ' · ' + total + '/' + points.length);
  if (!finds.grand && ['museum','cave','mine','sewer'].every(id => finds[id])) {
    finds.grand = 1; s.money += 90;
    cut(s,'island-key',null,{priority:true});
    notify(s,'Vier verborgene Orte · Inselschlüssel und $90 erhalten.');
  }else if(fresh)cut(s,{museum:'museum',mine:'mine',cave:'cave',sewer:'valve'}[type],points[n]);
}
// Two clear lanes connect the counter and entrance. Stop for a player who
// steps across the route, rather than sliding through them or the furniture.
function shelterInBank(s,a) {
  if(a.id==='banker') {
    // Step backwards clear of the counter before crossing behind the desk.
    const final = s.film.scene==='leave' || s.film.scene==='unlocked';
    const t=final ? 1 : Math.min(1,Math.max(0,(s.time-s.film.since)/(s.film.pushed ? .5 : .95)));
    a.z=a.homeZ+1.17*Math.min(1,t*2.25);
    a.x=2.16*Math.max(0,t*2-1);
    a.heading=Math.atan2(s.x-a.x,s.z-a.z);
    a.pose=t<1 ? (s.film.pushed?'run':'walk') : 'talk';
    a.speed=t<1?2.9:0;
    return;
  }
  const client=a.id==='client';
  const target=client?-5.57:1.48;
  const elapsed=Math.max(0,Math.min(.15,s.time-(a.escapeAt??s.time)));
  a.escapeAt=s.time;
  const z=s.film.scene==='leave'?target:Math.max(target,a.z-elapsed*(client?3.9:3.35));
  if(Math.hypot(s.x-a.x,s.z-z)>.76) a.z=z;
  a.heading=a.z===target?0:Math.PI;
  if(a.z===target || !elapsed) { a.pose='kneel'; a.speed=0; }
  else { a.pose='run'; a.speed=3.5; }
}

export function specialActors(s) {
  const visiting=s.interior==='b:-1:0:landmark' && (s.film.scene==='hideout' ||
    (s.film.scene==='shelter' && s.cast?.type==='hideout'));
  const type = visiting ? 'hideout' : s.unit;
  s.customCast = ['clinic','bank','vault','service','hideout','cell','tunnel','night','museum','cave','mine','sewer','outfall'].includes(type);
  if (!s.customCast || type === 'cell' || type === 'tunnel' || type==='service') return [];
  const concert = type === 'clinic' && s.film.chosen === 'care' && s.film.scene === 'free';
  if (s.cast?.type !== type || s.cast.concert !== concert) {
    const actors = [];
    function add(id, name, role, x, z, variant, pose, heading, y = 0.04) {
      actors.push({id,name,role,x,z,y,heading,homeX:x,homeZ:z,variant,pose,kind:id === 'doctor' ? 'medic' : 'person',visible:true,adult:true,
        interior:s.interior, emotion:'neutral',emotionAge:0,personality:'aufmerksam',storyActor:true});
    }
    if (type === 'clinic') {
      if (concert) add('singer','Mara','Sängerin',-2.5,1.1,3,'read',Math.PI);
      else add('patient','Elena','Patientin',2.15,2.9,3,'patient',Math.PI,.68);
      add('doctor','Samira','Ärztin',-4.65, 4.94,7,'read',Math.PI);
    }
    if (type === 'bank') {
      add('banker','Juri','Kassierer',0,2.73,3,'work',Math.PI);
      add('client','Karla','Grafikerin',-3.8,.7,10,'read',0);
      add('concierge','Tomás','Bankberater',6.2,4.47,8,'phone',Math.PI);
      for(const a of actors)Object.assign(a,{storyActor:a.id==='banker',unit:'bank'});
    }
    if(type==='hideout') {
      add('kira-garage','Kira','Mechanikerin',.55,1.37,6,'wave',Math.PI);
      add('tob-garage','Tobi','Fahrer',-3.64,.3,1,'phone',1.24);
    }
    if (type === 'night') {
      for(const stall of marketStalls)add(stall.id,stall.name,stall.role,stall.x,stall.z+1.08,stall.variant,'work',Math.PI);
      add('velvet','Elio','Aufpasser',-2.53,-2.91,12,'phone',2.21);
      add('quartz','Quarz','Sammler',2.99,-2.36,9,'read',-2.09);
      add('market-fox','Asche','Kurierin',-4.93,-.72,6,'read',.07);
      add('market-mole','Motten','Pfandleiher',5.18,-1.66,4,'phone',-1.88);
      add('market-seal','Silber','Fälscherin',-3.66,-4.46,3,'phone',.74);
      for(const a of actors){
        a.storyActor=a.id==='dealer';
        a.unit='night';
        a.initialPose=a.pose;
        if(['velvet','market-mole','market-fog'].includes(a.id))a.personality='wortkarg';
        if(a.id==='market-brass'||a.id==='market-fog')a.reception=roomLayout(s.interior,s.unit)?.fixtures.find(f=>f.tag===a.id)?.id;
      }
    }
    if (type === 'museum') add('guide','Astrid','Kuratorin',3.8,0,11,'wave',-Math.PI/2);
    const fixtureFor = {patient:'hospital',doctor:'flowers',dealer:'nightshop',banker:'teller'};
    for (const a of actors) if (fixtureFor[a.id]) {
      a.reception=roomLayout(s.interior,s.unit)?.fixtures.find(f=>f.tag===fixtureFor[a.id])?.id;
      a.initialPose=a.pose;
    }
    s.cast = {type, actors, concert};
  }
  for (const a of s.cast.actors) {
    const afraid = ['till','fuse','unlocked','leave'].includes(s.film.scene) ||
      (!s.film.bloodless && s.film.scene==='counter');
    const down=s.down[a.id];
    if(type==='bank'&&a.id==='banker'){
      // Only the active hold-up has an alternate route past an absent teller.
      a.storyActor=!(s.rating==='brutal'&&['counter','till','unlocked','fuse','leave'].includes(s.film.scene));
      if(!a.storyActor&&s.film.juriDown&&!(down?.until>s.time)){
        a.visible=false;
        continue;
      }
      if(a.storyActor)a.visible=true;
    }
    if (down?.until > s.time) {
      Object.assign(a,{pose:'down',x:down.x,z:down.z,injuredAt:down.injuredAt,visible:!down.transported});
      continue;
    }
    if (a.pose === 'down') {a.pose = 'idle';a.visible=true;}
    if (type === 'bank' && afraid) {
      a.emotion = a.id === 'banker' ? 'afraid' : 'surprised';
      a.emotionAge = s.time - s.film.since;
      shelterInBank(s,a);
    } else if (!(a.talkUntil > s.time || a.reactionUntil > s.time)) {
      a.emotion='neutral';
      if(a.initialPose) a.pose=a.initialPose;
    }
  }
  return s.cast.actors;
}
