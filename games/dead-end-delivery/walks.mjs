// Optional neighbourhood outings. A checkpoint id is a reference to a real
// stall, pier or object. No positions, prices or script text come from saves.
import { workshops as sites } from './city-atlas.mjs';
import { shopPrice } from './social-credit.mjs';
import { cut } from './moments.mjs';

const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const spot=(id,name,x,z)=>({id,name,x,z});
const validDay=n=>Number.isInteger(n)&&n>=0&&n<1e6;
export const landings=[
  spot('pier-sand','Muschelstrand · Anlegestelle',-265,432),
  spot('pier-west','Westkai · Alte Mole',-265,-74)
];
export const litter=[
  spot('shore-net','Altes Netz',-254,420),
  spot('shore-can','Getränkedosen',-249,445),
  spot('shore-bottle','Flaschen am Wasser',-265,453)
];
export const murals=[
  [91,'Komet über dem Kanal','Ada','Der Komet ist ein abgerissener Knopf von Papas Uniform. Den Schweif hat er selbst gemalt.'],
  [90,'Die Nachtfähre','Yuri','Für die letzte Fähre malte ich jeden Fahrgast als ein einziges Licht. Das letzte brennt für mich.'],
  [99,'Welle mit Ohren','Kora','Die Katze in der Welle gehört der ganzen Strasse. Sie hört die Dosen schon im nächsten Viertel.']
].map(([rank,name,artist,note])=>({...spot('wall-'+rank,name,sites[rank].x,sites[rank].siteZ+2.05),rank,artist,note}));
export const views=[
  [4,'Kanal 7','Wo die Schiffe früher entladen wurden, holt die Band heute ihre Instrumente aus dem Keller.'],
  [10,'Der erste Ofen','Kurz vor Sonnenaufgang ziehen die ersten Brotwagen durch den Markt. Der Duft bleibt bis Mittag.'],
  [7,'Das lange Fenster','Am längsten Tisch der Stadt ist immer ein Platz für eine Person mehr frei.'],
  [15,'Die blauen Räder','Ersatzteile aus dem Hafen halten die Velos der halben Insel in Bewegung.'],
  [76,'Über den Gärten','Von der Mosterei aus zählt man die Treppen, die vom Hang zur Innenstadt führen.'],
  [72,'Im Anflug','Die erste Landepiste war kaum breiter als die Strasse, auf der du jetzt stehst.'],
  [110,'Rote Kräne','Bei Schichtwechsel antworten die Nebelhörner auf die Glocke des Fährbüros.'],
  [5,'Die erste Reihe','Zwischen den Songs hört man die Wellen. Die Abendvorstellung findet auch bei Regen statt.'],
  [20,'Im Gegenlicht','Die Fotografin entwickelt hier noch Filme und hängt sie in der Sonne des Boulevards auf.'],
  [18,'Der Takt des Sees','Wenn der Wind richtig steht, hört man das Schlagzeug bis zum anderen Ufer.']
].map(([i,title,note],n)=>({site:sites[i],title,note,stamp:n+1}));
const routePoints=[...sites,...litter,...murals,...landings];
const byId=new Map(routePoints.map(p=>[p.id,p]));
export const walkPoint=id=>byId.get(id);
export const fairSites=[10,4,18,76,5,7,15];
export function fairSite(s){return sites[fairSites[(s.day-1)%fairSites.length]];}
export function fairItem(s){
  const menu=[['Frisch gepresster Most','water',3],['Mohnbrötli','meal',5],['Zitronenwasser','water',2],['Birnenbrot','meal',4],['Kräutertee','water',2],['Gemüsetasche','meal',5],['Beerenlimonade','water',3]];
  const [name,item,base]=menu[(s.day-1)%menu.length];
  return [name,item,shopPrice(s,base),base];
}
const delivery=['parcel','lunch'];
export const trips={
  nearby:['Drei um die Ecke','Tagesrunde mit Ida · 3 kurze Wege ab deinem Standort','Ida',23],
  walk:['Auf der Frühschicht','Mit Bäcker Loïc vom Markt an die Bühne','Loïc',36],
  after:['Lichter der Stadt','Mit Sima durch Ateliers und Nachtlokale','Sima',42],
  bike:['Auf zwei Rädern','3 Sehenswürdigkeiten mit dem Velo · ohne Zeitdruck','Tilo',54],
  parcel:['Zerbrechliche Post','Lege drei Stopps fest und beachte die Lieferwünsche.','Yu',39],
  lunch:['Mittagsrunde','Wähle die Reihenfolge. Für passende Beilagen gibt es Trinkgeld.','Uma',36],
  wall:['Kunst im Hinterhof','Drei versteckte Gemälde und ihre Geschichten','Kora',50],
  shore:['Sauberes Ufer','Sammle am Strand drei liegen gebliebene Dinge ein.','Nuno',35],
  photo:['Insel im Sucher','Drei Motive für dein Fotoalbum','Esra',33],
  outing:['Noch eine Runde?','Ein Spaziergang zu zweit nach der Schicht','Mara',27],
  favour:['Eine kleine Bitte','Ein Nachbar braucht Hilfe.','Liam',18],
  ferry:['Mit der Hafenfähre','Panoramafahrt zwischen Strand und Alter Mole','Jaro',12]
};
const favours=[
  [6,7,'Warme Suppe zur Wärmestube','Thermobox fassen','Suppe übergeben'],
  [2,4,'Eine Saite für Kanal 7','Saite einpacken','Gitarre bespannen'],
  [28,40,'Grünzeug für die Katzen','Katzengras holen','Futternapf füllen'],
  [14,8,'Eine Pumpe für die Post','Luftpumpe holen','Veloreifen aufpumpen']
];
const shoots=[
  ['Bühnen der Stadt',4,18,5],['Arbeit am Wasser',100,15,90],['Vom Korn zum Brot',76,10,94],['Von Hand gemacht',2,52,62]
];
const spoken={
  nearby:['Hör kurz hin. Jeder dieser Stände hat seinen eigenen Rhythmus.','Du kannst hier eine Schicht spielen. Am nächsten Ort wartet schon jemand auf uns.','Das war unsere kleine Runde. Morgen zeige ich dir eine andere Ecke.'],
  walk:['Alles beginnt mit Mehl an den Schuhen.','Jeder Wagen hier bekommt zuerst einen Kaffee.','Am Ende landet das übrige Brot bei der Crew.'],
  after:['Licht an. Dieses Schild ist älter als die Besitzerin.','Tagsüber läuft hier der Unterricht, nachts gehören uns die Tasten.','Das letzte Stück spielen sie nur für die Nachtschicht.'],
  outing:['Nach einer langen Schicht tut ein kleiner Umweg gut. Komm, hier entlang!','Du übernimmst morgen meine Runde, ja? Nur ein Witz. Danke für heute.']
};
const poses={bike:'cheer',nearby:'wave',walk:'wave',after:'dance',wall:'sketch',photo:'camera',shore:'collect',favour:'repair',outing:'cheer'};
const marketChoices=['Frühling','Sommer','Herbst','Winter'];
export const seasons=marketChoices.map((label,n)=>[String(n),label]);
export function loadWalks(raw){
  const unique=(values,from)=>Array.isArray(values)?from.filter(id=>values.includes(id)):[];
  const dayMap=(values,keys)=>Object.fromEntries(keys.filter(k=>validDay(values?.[k])).map(k=>[k,values[k]]));
  const obj={active:null,cards:unique(raw?.cards,views.map(v=>v.site.id)),murals:unique(raw?.murals,murals.map(v=>v.id)),
    cleared:dayMap(raw?.cleared,litter.map(p=>p.id)),paid:dayMap(raw?.paid,Object.keys(trips)),
    market:validDay(raw?.market)?raw.market:0,completed:validDay(raw?.completed)?raw.completed:0};
  const a=raw?.active;
  if(a&&Object.hasOwn(trips,a.kind)&&validDay(a.day)&&Number.isInteger(a.step)&&a.step>=0&&
    Array.isArray(a.stops)&&a.stops.length===(['outing','favour','ferry'].includes(a.kind)?2:3)&&
    a.step<a.stops.length&&new Set(a.stops).size===a.stops.length&&a.stops.every(id=>byId.has(id))){
    const pool=a.kind==='wall'?murals:a.kind==='shore'?litter:a.kind==='ferry'?landings:sites;
    if(a.stops.every(id=>pool.includes(byId.get(id))))obj.active={
      kind:a.kind,stops:[...a.stops],step:a.step,day:a.day,
      tips:delivery.includes(a.kind)&&Number.isInteger(a.tips)&&a.tips%5===0&&a.tips>=0&&a.tips<=a.step*5?a.tips:0};
  }
  return obj;
}

function siteIds(indexes){return indexes.map(n=>sites[n].id);}
function nearest(s,day){
  const ranked=sites.slice().sort((a,b)=>gap(s,a)-gap(s,b)).slice(0,7);
  const head=ranked.splice((day-1)%4,1)[0];
  ranked.sort((a,b)=>gap(head,a)-gap(head,b));
  return [head,ranked[(day+1)%3],ranked[3+day%3]].map(p=>p.id);
}
export function board(s){
  const d=s.day;
  const local=nearest(s,d),shoot=shoots[d%shoots.length],fav=favours[d%favours.length];
  const night=s.hour<6||s.hour>=18;
  const rows=[
    ['nearby',local],['favour',siteIds(fav.slice(0,2)),fav[2]],
    night?['after',siteIds([83,104,18])]:['walk',siteIds([10,12,4])],
    ['lunch',siteIds(d%2?[8,6,1]:[88,12,10])],['parcel',siteIds(d%2?[7,8,15]:[2,10,4])],
    ['photo',siteIds(shoot.slice(1)),shoot[0]],['bike',siteIds([1,10,76])],
    ['shore',litter.map(p=>p.id)],['wall',murals.map(p=>p.id)],
    ['ferry',landings.slice().sort((a,b)=>gap(a,s)-gap(b,s)).map(p=>p.id)]
  ];
  if(s.deliveries||s.courierRuns||s.atlas?.completed||s.atlas?.routes.length||s.walks.completed)
    rows.splice(1,0,['outing',local.slice(0,2)]);
  return rows.map(([kind,stops,caption])=>{
    // A cancelled clean-up leaves the beach clean. Resume at the first item
    // that still exists in today's scenery, including across a save/reload.
    const step=kind==='shore'?stops.findIndex(id=>s.walks.cleared[id]!==d):0;
    return {kind,stops,step:Math.max(step,0),title:trips[kind][0],detail:caption||trips[kind][1],
      amount:s.walks.paid[kind]===d||step<0?0:trips[kind][3],order:delivery.includes(kind)};
  });
}

function outside(s){
  return !!s.walks&&!s.interior&&!s.jail&&!s.arrest&&!s.defeat&&!s.onRoof&&!s.onTrain&&!s.busRide&&!s.climb&&!s.seat&&
    !s.crossing&&!s.swing&&!s.plunge&&!s.detained&&s.knockedAt==null&&!s.skateSession&&!(s.wheelUntil>s.time)&&
    !s.swimming&&!s.altitude&&!s.construction?.operating&&['free','shift'].includes(s.film?.scene);
}
export function walkPause(s){
  if(s.crossing)return 'Warte, bis du ausgestiegen bist.';
  if(s.swing||s.plunge)return 'Lande zuerst auf festem Boden.';
  if(s.voyage?.active)return 'Schliesse zuerst den Einsatz in Lichtbrück ab.';
  if(s.voyage?.slalom?.selected)return 'Beende zuerst den Flugslalom.';
  if(s.journeys?.active||s.coast?.active||s.careers?.active||s.profession?.active||s.trialIndex!=null||
    s.activities?.active||s.pizzaTarget||s.courierTarget||s.cameraJob===1||s.cameraJob===2||s.photoJob===1||s.city?.job||s.atlas?.parcel)
    return 'Schliesse deinen aktuellen Auftrag zuerst ab.';
  return '';
}
export function walkBusy(s){
  return walkPause(s)||(!outside(s)||s.ferry||s.stars||s.jumpAge?'Starte draussen in einer ruhigen Minute.':
    s.walks.active?'Eine Runde läuft bereits.':'');
}
export function startWalk(s,kind,order){
  if(walkBusy(s))return false;
  const row=board(s).find(r=>r.kind===kind);
  if(!row)return false;
  if(!row.amount&&['shore','favour'].includes(kind))return false;
  const stops=row.order&&order?order:row.stops;
  if(!Array.isArray(stops)||stops.length!==row.stops.length||new Set(stops).size!==stops.length||
    stops.some(id=>!row.stops.includes(id)))return false;
  s.walks.active={kind,day:s.day,stops:[...stops],step:row.step,tips:0};
  s.journal.waypoint=null;
  s.saveDue=true;
  return true;
}
export function stopWalk(s){
  if(s.ferry||!s.walks?.active)return false;
  const active=s.walks.active;
  if(s.journal.waypoint?.id===active.stops[active.step])s.journal.waypoint=null;
  s.walks.active=null;
  s.walkGuest=null;
  s.walkOrder=null;
  s.walkPhoto=null;
  s.saveDue=true;
  return true;
}

const prompts={nearby:'Ida begrüssen',walk:'Loïc zuhören',after:'Sima zuhören',bike:'Velostempel holen',
  wall:'Signatur lesen',photo:'Motiv aufnehmen',shore:'Aufsammeln',parcel:'Post abgeben',lunch:'Essen verteilen',
  outing:'Mit Mara plaudern',ferry:'Fähre nehmen'};
export function walkGoal(s){
  const a=s.walks?.active;
  if(!a||s.jail||s.arrest)return null;
  const p=byId.get(a.stops[a.step]);
  if(!p)return null;
  let label=a.kind==='favour'?favours[a.day%favours.length][a.step+3]:prompts[a.kind];
  if(a.kind==='ferry'&&s.ferry)label='Ankunft in '+Math.ceil(Math.max(0,1-s.ferry.phase)*36)+' s';
  return {id:p.id,name:p.name,x:p.x,z:p.z,label,progress:(a.step+1)+'/'+a.stops.length};
}
function say(s,text,speaker){
  s.events.push({type:'subtitle',speaker,text});
}
function card(s,p){
  const view=views.find(v=>v.site===p);
  if(!view||s.walks.cards.includes(p.id))return false;
  s.walks.cards.push(p.id);
  s.events.push({type:'notification',text:'Neue Ansichtskarte · '+p.district+' · '+s.walks.cards.length+'/10'});
  s.saveDue=true;
  return true;
}
export function walkAction(s){
  if(s.ferry)return {id:'walk:land',label:'Fahrt abkürzen',detail:walkGoal(s)?.label};
  if(!outside(s)||s.jumpAge||s.aiming)return null;
  const a=s.walks.active;
  if(a&&!walkPause(s)){
    const p=byId.get(a.stops[a.step]);
    if(a.kind==='bike'&&s.inCar){
      if(s.rideType==='bike'&&Math.abs(s.speed)<3&&gap(s,p)<5)
        return {id:'walk:step',label:prompts.bike,detail:p.name,x:p.x,z:p.z};
    }else if(a.kind!=='bike'&&!s.inCar&&gap(s,p)<(a.kind==='photo'?5:2.8)){
      const goal=walkGoal(s);
      return {id:'walk:step',label:goal.label,detail:p.name,x:p.x,z:p.z};
    }
  }
  if(s.inCar)return null;
  const pier=landings.find(p=>gap(p,s)<2.9);
  if(!a&&pier&&!walkBusy(s))return {id:'walk:sail',label:'Fähre nehmen',detail:pier.name,x:pier.x,z:pier.z};
  const market=fairSite(s);
  if(market&&gap(s,market)<2.55&&s.walks.market!==s.day){
    const [name,,cost]=fairItem(s);
    return {id:'walk:fair',label:'Wandermarkt',detail:name+' · $'+cost,x:market.x,z:market.z};
  }
  const wall=murals.find(p=>!s.walks.murals.includes(p.id)&&gap(s,p)<1.49);
  return wall?{id:'walk:wall',label:'Signatur lesen',detail:wall.name,x:wall.x,z:wall.z}:null;
}
function finishStep(s,text,speaker){
  const a=s.walks.active;
  const [title,,name,reward]=trips[a.kind];
  const p=byId.get(a.stops[a.step]);
  card(s,p);
  if(s.journal.waypoint?.id===p.id)s.journal.waypoint=null;
  s.gesture={pose:poses[a.kind]||'collect',at:s.time,duration:1.82};
  if(++a.step===a.stops.length){
    const earned=s.walks.paid[a.kind]===s.day?0:reward+a.tips;
    s.money+=earned;
    s.walks.completed++;
    s.walks.paid[a.kind]=s.day;
    s.walks.active=null;
    s.walkGuest=null;
    s.events.push({type:'notification',text:title+' geschafft'+(earned?' · +$'+earned:' · Morgen wieder mit Lohn')});
  }
  if(text)say(s,text,speaker||name);
  s.saveDue=true;
  return true;
}
export function orderFor(s){
  const a=s.walks.active;
  if(!a||!delivery.includes(a.kind))return null;
  const p=byId.get(a.stops[a.step]);
  const choices=a.kind==='parcel'?['Persönlich','Abholfach','Nachbarin']:['Apfelschnitze','Joghurtsauce','Brot'];
  const preferred=(p.rank+a.day)%3;
  const wish=a.kind==='parcel'?['Bitte nur gegen Unterschrift.','Ich bin schon weg. Mein Fach ist frei.','Nebenan ist jemand zu Hause.']:
    ['Ich hätte gerne etwas Fruchtiges.','Hast du noch etwas zum Dippen?','Am liebsten etwas mit Kruste.'];
  return {p,choices,preferred,note:wish[preferred]};
}
export function deliverOrder(s,choice,expected){
  const row=orderFor(s);
  if(!row||expected!==row.p.id||walkAction(s)?.id!=='walk:step'||!Number.isInteger(choice)||!row.choices[choice])return false;
  const hit=choice===row.preferred;
  if(hit)s.walks.active.tips+=5;
  return finishStep(s,hit?'Genau so habe ich es bestellt. Danke!':'Das hatte ich anders bestellt. Für heute geht es schon.',row.p.host);
}
function readWall(s,p){
  if(!s.walks.murals.includes(p.id))s.walks.murals.push(p.id);
  s.saveDue=true;
  say(s,p.note,p.artist);
}
export function useWalk(s,id){
  if(!id||id!==walkAction(s)?.id)return false;
  if(id==='walk:land')return arriveFerry(s);
  if(id==='walk:wall'){
    readWall(s,murals.find(w=>!s.walks.murals.includes(w.id)&&gap(s,w)<1.49));
    return true;
  }
  if(id==='walk:fair'){s.openPanel='walkfair';return true;}
  if(id==='walk:sail'&&!startWalk(s,'ferry'))return false;
  const a=s.walks.active,p=byId.get(a.stops[a.step]);
  if(a.kind==='ferry'){
    if(s.stars||s.inCar)return false;
    s.ferry={origin:p,goal:byId.get(a.stops[1]),phase:0};
    s.aiming=s.scoped=false;
    s.speed=0;
    a.step=1;
    s.saveDue=true;
    say(s,'Nimm Platz. Die Dächer und die Kräne siehst du am besten auf der Landseite.','Jaro');
    return true;
  }
  if(delivery.includes(a.kind)){s.openPanel='walkorder';return true;}
  if(a.kind==='wall')readWall(s,p);
  if(a.kind==='shore'){
    s.walks.cleared[p.id]=s.day;
    s.walksRevision=(s.walksRevision||0)+1;
  }
  if(a.kind==='photo'){s.walkPhoto=p.name;return true;}
  return finishStep(s,spoken[a.kind]?.[a.step]|| (a.kind==='shore'?p.name+' weggeräumt. Danke fürs Mithelfen!':''));
}
export function finishPhoto(s,title){
  const a=s.walks.active;
  if(a?.kind!=='photo'||walkGoal(s)?.name!==title||!outside(s)||walkPause(s)||s.inCar||s.jumpAge||
    gap(s,byId.get(a.stops[a.step]))>5.5)return false;
  return finishStep(s,'Das Bild kommt ins Album.','Esra');
}
export function buyMarket(s){
  if(walkAction(s)?.id!=='walk:fair')return false;
  const [name,item,price]=fairItem(s);
  if(s.money<price||s.life[item]>=9)return false;
  s.money-=price;
  s.life[item]++;
  s.walks.market=s.day;
  s.saveDue=true;
  say(s,name+' findest du jetzt im Inventar.',fairSite(s).host);
  return true;
}

function arriveFerry(s){
  const p=s.ferry.goal;
  Object.assign(s,{x:p.x,z:p.z,heading:Math.PI/2,swimming:false,speed:0,ferry:null});
  cut(s,'ferry');
  return finishStep(s,'Wir legen an. Lass den nächsten Fahrgästen bitte den Steg frei.');
}
export function sail(s,seconds){
  const ride=s.ferry;
  if(!ride)return false;
  const t=ride.phase=Math.min(1,ride.phase+seconds/36);
  const bend=Math.PI*t;
  // Cross beneath the centre between the Inver bridge pylons. Mirroring
  // the phase keeps both directions and restored trips on one channel.
  const beam=125;
  const dx=-beam*Math.PI*Math.cos(bend),dz=(ride.goal.z-ride.origin.z)*(1-Math.cos(bend*2));
  s.x=-273.7-beam*Math.sin(bend);
  s.z=ride.origin.z+(ride.goal.z-ride.origin.z)*(t-Math.sin(bend*2)/(Math.PI*2));
  s.heading=Math.atan2(dx,dz);
  if(!ride.mid&&t>=.49){
    ride.mid=true;
    say(s,'Früher waren die Lichter am Kai Öllampen. Bei Sturm gingen hier alle mit Laternen ans Wasser.','Jaro');
  }
  if(t>=1)arriveFerry(s);
  return true;
}
export function resumeFerry(s,savedPhase){
  const a=s.walks.active;
  if(a?.kind!=='ferry'||a.step!==1)return;
  if(!Number.isFinite(savedPhase)||!outside(s)||walkPause(s)||s.stars||s.inCar){
    a.step=0;
    return;
  }
  const phase=Math.max(0,Math.min(.9999,savedPhase));
  s.ferry={origin:byId.get(a.stops[0]),goal:byId.get(a.stops[1]),phase,mid:phase>=.49};
  sail(s,0);
}
export function visitWalks(s){
  if(!outside(s)||s.ferry||s.inCar||s.jumpAge){
    s.walkGuest=null;
    return;
  }
  if(s.walks.cards.length<views.length){
    for(const v of views)if(Math.abs(v.site.x-s.x)<3.5&&gap(v.site,s)<3.5)card(s,v.site);
  }
  const a=s.walks.active;
  if(a?.kind!=='outing')return;
  // Follow a queue of known walkable footsteps. No interpolation through
  // house corners and no offscreen simulation cost while taking a bus.
  if(walkPause(s)||s.aiming||s.stars){s.walkGuest=null;return;}
  const queue=s.walkGuest??=[];
  if(!queue.length||gap(queue.at(-1),s)>.28)queue.push({x:s.x,z:s.z,heading:s.heading});
  while(queue.length>7)queue.shift();
}
export function guides(s){
  const a=s.walks?.active;
  if(!a||!outside(s)||walkPause(s)||s.inCar||s.ferry||s.stars||!spoken[a.kind])return [];
  const p=byId.get(a.stops[a.step]);
  const guest=a.kind==='outing';
  const dst=guest?s.walkGuest?.[0]:{x:p.x,z:p.z-1.43};
  if(!dst||gap(dst,s)>32||gap(dst,s)<.62)return [];
  const walking=guest&&gap(dst,s)>1&&Math.abs(s.speed)>.1;
  return [{id:'guide-'+a.kind,x:dst.x,z:dst.z,heading:walking?dst.heading:Math.atan2(s.x-dst.x,s.z-dst.z),
    name:trips[a.kind][2],role:guest?'Begleitung':'Stadtführung',kind:'adult',visible:true,adult:true,storyActor:true,protected:true,
    variant:{outing:7,walk:5,after:8,nearby:2}[a.kind],pose:walking?'walk':'wave',speed:walking?3:0}];
}
