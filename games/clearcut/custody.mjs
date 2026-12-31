import { dressWounds } from './injuries.mjs';
import { placeInside, sites, streetExit } from './premises.mjs';
import { climbPose, discoveryAt, drainStart, ladderOffer, patrolEdge, patrolPosition, pursue,
  searchShot, surfaceLanding, shaftForCode } from './underworks.mjs';
import { eat, reportIncident } from './living.mjs';
import { recordDispatch, storyInsert } from './story-player.mjs';
import { cut } from './moments.mjs';
import { beginEscape, clearCase } from './patrol.mjs';

export const sentence = 360;
const watch=75, confiscation=150, visit=30, doorWindow=15, guardNotice=12, fightLimit=27;
const guardTime=c=>c.elapsed%watch;
const onDuty=c=>!c.key && c.elapsed>=watch && guardTime(c)<visit;
const atDoor=c=>onDuty(c) && guardTime(c)<doorWindow;
const clock=t=>Math.floor(Math.ceil(t)/60)+':'+String(Math.ceil(t)%60).padStart(2,'0');
const secondsLeft=c=>Math.max(0,Math.ceil(c.term-c.elapsed-c.credit));
const near = (s,x,z,r) => Math.hypot(s.x-x,s.z-z) <= r;
const finite = (n,max) => Number.isFinite(n) ? Math.max(0,Math.min(n,max)) : 0;
const say = (s,text,speaker='Liv') => s.events.push({type:'subtitle',speaker,text});
const library={x:-5.1,z:-5.48}, kitchen={x:5.15,z:-5.48}, table={x:-4.76,z:.91};
export const poster={x:-7.35,z:1.84};
const digTime=60, inspection=3;
const atPoster=s=>near(s,poster.x,poster.z,1.64);
const readingCorner={x:-6.87,z:-4.45}, gate={x:0,z:-5.8}, fightSpot={x:5.55,z:1.45};
const stockCredit=35,stockInterval=40,stockLimit=5;
const stockLists=[['Becher',12,5,8],['Schalen',10,4,5],['Löffel',16,5,12],['Tabletts',9,3,7],
  ['Schüsseln',15,7,9],['Krüge',11,4,6],['Teller',14,8,7]];
const errands={
  rosi:[
    [library,'Schachbuch suchen','Titel mit 64 Feldern','64 Felder','64 Rezepte',0],
    [table,'Schachzug wählen','Springer ab B1 · Zwei Reihen vor und eine Spalte zur Seite','Zug B3','Zug C3',1],
    [library,'Buch zurückgeben','Lesekarte abstempeln']
  ],
  kenan:[
    [library,'Rezept nachschlagen','Suppe für sechs statt zwei · 2 Becher pro Paar','4 Becher','6 Becher',1],
    [kitchen,'Suppe umrühren','Im goldenen Feld drücken'],
    [table,'Suppe verteilen','Eine Portion für jede Person']
  ]
};
const names={rosi:'Rosi',kenan:'Kenan'};
const canReview=c=>c.rosi && c.kenan && !c.reviewed && !c.penalty && !c.key && !c.scores;
const reviewSpot={x:-2.79,z:-5.45};
const canCountStock=c=>c.term>=480 && c.stockRounds<stockLimit && !c.key && !c.reviewed && c.scores<6;
function stockEntry(c) {
  const [name,count,taken,wrong]=stockLists[(c.stockRounds*3+c.stockStep-1)%stockLists.length];
  const which=(c.stockRounds+c.stockStep)%2;
  const options=which?[wrong,count-taken]:[count-taken,wrong];
  return {detail:name+' · '+count+' am Morgen · '+taken+' ausgegeben',options,which};
}
export function serviceGoal(c) {
  if(c.key || c.transition || c.scores===6)return null;
  if(c.reviewed && !c.penalty)return {...gate,label:'Entlassung bestätigen',detail:'Am Haupttor · Kein Fahndungsalarm'};
  const step=errands[c.help]?.[c.step];
  if(step)return {...step[0],label:step[1],detail:step[2]};
  if(c.stockStep && canCountStock(c))return c.stockStep===3 ?
    {...kitchen,label:'Vorratsliste abgeben',detail:'Küchenausgabe · −35 s'} :
    {...table,label:'Bestand eintragen',detail:stockEntry(c).detail+' · '+c.stockStep+'/2'};
  if(canReview(c))return {...reviewSpot,label:'Entlassung beantragen',detail:'Sprechanlage · Rosi und Kenan bestätigen deine Hilfe'};
  return null;
}
export function assistInmate(s,actor,request){
  const c=s.jail;
  if(!c||s.unit!=='cell'||c.key||c.transition||!actor?.visible||
    actor.id!=='cell-'+request||!Object.hasOwn(errands,request)||c[request]||!near(s,actor.x,actor.z,4))return false;
  if(c.help && c.help!==request)return false;
  c.help=c.help?'':request;
  c.step=0;
  if(c.help)cut(s,c.help==='rosi'?'chess-help':'kitchen-help',actor);
  s.saveDue=true;
  return true;
}
export function loadCustody(data,cell) {
  if (!cell) return null;
  const term=Math.max(sentence,finite(data?.term,1800));
  const rosi=data?.rosi===true,kenan=data?.kenan===true,reviewed=rosi && kenan && data.reviewed===true;
  const help=Object.hasOwn(errands,data?.help) && data[data.help]!==true?data.help:'';
  const stockRounds=Math.floor(finite(data?.stockRounds,stockLimit));
  return { term,elapsed:finite(data?.elapsed,term), credit:finite(data?.credit,90+(rosi?30:0)+(kenan?30:0)+(reviewed?75:0)+stockRounds*stockCredit),
    rosi,kenan,reviewed,help,step:help?Math.floor(finite(data.step,2)):0,penalty:data?.penalty===true,
    marked:data?.marked===true,equipped:data?.file===true && data?.equipped===true,
    refillAt:finite(data?.refillAt,term+confiscation),
    scores:Math.floor(finite(data?.scores,6)), guardHits:Math.floor(finite(data?.guardHits,5)),
    file:data?.file===true, meal:data?.meal===true, key:data?.key===true,
    nextStroke:finite(data?.nextStroke,term+1), lastHit:finite(data?.lastHit,term+1),
    work:Math.floor(finite(data?.work,6)), search:data?.search===true,
    stockRounds,stockStep:term>=480&&stockRounds<stockLimit?Math.floor(finite(data?.stockStep,3)):0,
    stockReadyAt:finite(data?.stockReadyAt,term+stockInterval),
    spoon:data?.spoon===true,spoonHint:data?.spoonHint===true,dug:finite(data?.dug,digTime),exposed:data?.exposed===true,
    inspect:finite(data?.inspect,inspection),escapeAge:finite(data?.escapeAge,86400),
    pursuit:data?.pursuit?patrolEdge(data.pursuit):null,
    duelWon:data?.duelWon===true,duelReadyAt:finite(data?.duelReadyAt,term+fightLimit) };
}
export function beginCustody(s) {
  const lost=s.money;
  s.detained=false;
  if (s.unit==='cell') return;
  if (s.inCar) Object.assign(s.parked,{x:s.x,z:s.z,heading:s.heading});
  s.money=0;
  s.towId=null;
  clearCase(s);
  s.speed=0;
  s.life.item='none';
  dressWounds(s);
  s.life.food=100;
  s.life.drink=100;
  s.life.deprived=0;
  s.dizzy=false;
  s.trialIndex=null;
  s.onTrain=false;
  s.construction.operating=null;
  s.openPanel=null;
  s.jail=loadCustody(null,true);
  s.jail.term=s.custodyLevel>=3?660:s.custodyLevel===2?480:sentence;
  s.custodyLevel=0;
  s.jail.file = s.life.file>0;
  s.cellmates=null;
  placeInside(s,sites.jail,'cell');
  if(!s.arrest)cut(s,s.jail.term>=660?'long-term':'booking');
  say(s,(s.jail.term/60)+' Minuten Haft. $'+lost+' eingezogen. Essen und Wasser aufgefüllt. Rosi und Kenan helfen dir beim Entlassungsantrag.');
  s.saveDue=true;
}
function exit(s,why,findLanding,code) {
  const c=s.jail;
  const gate=streetExit(sites.jail);
  const base = code?surfaceLanding(code):
    {x:gate.x+gate.normalX,z:gate.z+gate.normalZ,heading:Math.PI};
  const landing=findLanding(base);
  if (!landing) return;
  if (code) {
    // Street traffic streams back in on the frame after the landing check.
    // Give the climber the same clearance as a player standing up in traffic.
    s.lastTrafficHit=s.emergedAt=s.time;
    s.life.finds.sewerPlan=1;
    if (c&&shaftForCode(code).street.id==='sewer')storyInsert(s,'hatch');
  }
  const breakOut=why==='ladder'||why==='key';
  Object.assign(s,landing,{jail:null,shaftMove:null,cellmates:null,seat:null,interior:null,unit:'',speed:0,aiming:false,
    escapeRoute:null,customCast:false,talkTarget:null,roomCache:null,
    doorAnimation:null,jumpAge:0,jumpY:0});
  if(!code)cut(s,breakOut?'unlock':'freedom');
  if(!c){s.saveDue=true;return;}
  if (breakOut) {
    beginEscape(s);
    reportIncident(s,'Wache Liv','Ausbruch aus Trakt B');
    say(s,(code?shaftForCode(code).title+'!':'Das Haupttor ist offen.')+' Zehn Sekunden Vorsprung.','Du');
  } else if(c.reviewed) {
    s.life.reputation=Math.min(100,s.life.reputation+4);
    say(s,'Entlassung bestätigt. Rosi und Kenan haben für dich gebürgt. Ansehen +4.');
  } else say(s,'Zeit um. Deine Sachen liegen am Ausgang. Die Rechnung schicken wir dir.');
  s.saveDue=true;
}
export function riseFromDrain(s,findLanding){
  const move=s.shaftMove,age=s.time-move.at;
  move.climbY=climbPose(s,move,age);
  if(age<2.3)return;
  exit(s,'street',findLanding,move.code);
  if(s.shaftMove){
    s.shaftMove=null;
    say(s,'Der Deckel klemmt. Versuch eine andere Leiter.','Du');
  }
}
function confiscate(s,c) {
  cut(s,'caught-file',s.cellmates?.find(a=>a.id==='cell-liv'));
  c.penalty=true;
  c.file=c.equipped=c.search=false;
  c.marked=true;
  c.strokeUntil=0;
  c.refillAt=c.elapsed+confiscation;
  // Leave enough playable time to retrieve the replacement even after work credits.
  c.term=Math.min(1800,Math.max(c.term,c.refillAt+c.credit+48));
  if (s.life.file>0)s.life.file--;
  say(s,'Feile beschlagnahmt. Ersatz kommt in 2:30 mit der Wäsche. Restzeit '+clock(secondsLeft(c))+'.');
  s.saveDue=true;
}

// Opening the grate and climbing are short authored movements. Reloading in
// either animation puts the player on the same side with the action available.
function passage(s,c,findLanding) {
  const move=c.transition;
  if(move.kind==='pursuit'){
    if(c.elapsed-move.at>=searchShot){
      c.transition=null;
      c.pursuit=patrolEdge();
      s.saveDue=true;
    }
    return;
  }
  const ladder=move.kind==='ladder', duration=ladder?2.3:1.15;
  const t=Math.min(1,(c.elapsed-move.at)/duration);
  const u=Math.min(1,t*(ladder?4:1.3));
  s.speed=0;
  if(ladder)c.climbY=climbPose(s,move,c.elapsed-move.at);
  else if(move.kind==='burrow'){
    s.heading=-Math.PI/2;
    s.x=move.x+(-7.94-move.x)*u;
    s.z=move.z+(poster.z-move.z)*u;
  } else {
    s.heading=0;
    s.x=move.x*(1-u);
    s.z=move.z+(5.8-move.z)*u;
    c.open=Math.min(1,t*1.25);
  }
  if(t<1)return;
  if(ladder) {
    exit(s,'ladder',findLanding,move.code);
    if(s.jail){
      c.transition=null;
      c.climbY=0;
      say(s,'Der Deckel ist blockiert. Versuch es noch einmal.','Du');
    }
  } else {
    placeInside(s,sites.jail,'tunnel');
    storyInsert(s,'drain');
    c.exposed=move.kind==='burrow';
    c.transition=null;
    c.escapeAge=0;
    c.pursuit=null;
    c.digging=c.spoon=false;
    s.life.finds.sewerPlan=1;
    if(c.file && s.life.file>0)s.life.file--;
    c.file=c.equipped=false;
    say(s,'Rot bist du. Such auf der Skizze eine gelbe Leiter!','Kenan');
    s.saveDue=true;
  }
}
function underWatch(s,c,dt){
  c.escapeAge+=dt;
  if(!c.pursuit && c.escapeAge>=discoveryAt) {
    s.speed=0;
    if(s.rating==='brutal'&&s.film){
      // The video replaces the live discovery. Persist the start of the chase
      // now so reloading during the movie does not replay or skip the search.
      c.pursuit=patrolEdge();
      storyInsert(s,c.exposed?'vanish':'barred');
    }else{
      c.transition={kind:'pursuit',at:c.elapsed};
      say(s,c.exposed?'Ein Loch hinter dem Poster! Ich gehe runter.':'Das Gitter ist offen! Ich gehe runter.');
    }
  } else if(c.pursuit && pursue(c.pursuit,s,dt)){
    placeInside(s,sites.jail,'cell');
    Object.assign(c,{elapsed:Math.min(c.elapsed,1560),pursuit:null,escapeAge:0,penalty:true,
      open:0,scores:0,dug:0,spoon:false,exposed:false,inspect:0,key:false,file:false,search:false,marked:true,refillAt:0});
    c.term=Math.min(1800,Math.max(c.term+60,c.elapsed+c.credit+120));
    if(secondsLeft(c)<120)c.elapsed=Math.max(0,c.term-c.credit-120);
    s.cellmates=null;
    s.saveDue=true;
    say(s,'Erwischt! Zurück in die Zelle. Die Durchgänge sind wieder zu.');
  }
}
function digStep(s,c,dt){
  if(c.digging && (!atPoster(s)||Math.abs(s.speed)>.1||s.jumpAge||c.duel))c.digging=false;
  if(c.digging){
    s.heading=-Math.PI/2;
    const pull=Math.min(1,dt*6);
    s.x+=(-7.51-s.x)*pull;
    s.z+=(poster.z-s.z)*pull;
    const previous=c.dug;
    c.dug=Math.min(digTime,c.dug+dt);
    if(Math.floor(previous/5)!==Math.floor(c.dug/5))s.saveDue=true;
    if(c.dug>=digTime){
      c.digging=false;
      say(s,'Geschafft. Dahinter rauscht Wasser!','Du');
    }
  }
  if(!c.exposed || !onDuty(c)){
    c.inspect=0;
    return;
  }
  c.inspect+=dt;
  if(c.inspect>=inspection) {
    c.inspect=0;
    c.digging=c.spoon=c.exposed=false;
    c.dug=Math.max(0,c.dug-15);
    c.penalty=true;
    c.term=Math.min(1800,c.term+45);
    say(s,'Loch entdeckt! Löffel weg, 45 Sekunden mehr Haft.');
    s.saveDue=true;
  }
}
export function custodyStep(s,dt,findLanding) {
  const c=s.jail;
  if (!c) return;
  const t = c.elapsed;
  c.elapsed+=dt;
  if(c.transition)return passage(s,c,findLanding);
  // Past the grate the player is already escaping. Do not teleport them
  // back to the prison entrance if their sentence ends mid-walk.
  if(s.unit==='tunnel')return underWatch(s,c,dt);
  if(c.digging||c.exposed)digStep(s,c,dt);
  if(c.reach) {
    const r=c.reach,t=Math.min(1,(c.elapsed-r.at)/.27);
    s.x=r.x*(1-t);
    s.z=r.z+(5.41-r.z)*t;
    s.heading=0;
    if(t===1)c.reach=null;
  }
  if (c.guardHits && !c.key && c.elapsed-c.lastHit>2.3) c.guardHits=0;
  if (!c.key) {
    if (Math.floor(t/watch)<Math.floor(c.elapsed/watch)) {
      c.meal=false;
      c.guardHits=0;
      if(!c.equipped&&!c.duel)say(s,'Zellenkontrolle. An der Tür gibt es jetzt Essen und Wasser.');
    }
    if (Math.floor((t+guardNotice)/watch)<Math.floor((c.elapsed+guardNotice)/watch) && !onDuty(c))
      say(s,c.exposed||c.spoon?'Liv kommt! Lass das Poster vor dem Loch.':
        'Liv kontrolliert die Zelle in '+guardNotice+' Sekunden. Steck die Feile weg und lass die Fäuste unten!','Kenan');
    if (onDuty(c) && c.equipped)confiscate(s,c);
    if (c.refillAt && c.elapsed>=c.refillAt) {
      c.refillAt=0;
      cut(s,'wash');
      say(s,'Die Wäsche ist da! Schau im markierten Schrank nach.','Rosi');
    }
  }
  if(c.duel && onDuty(c))c.duel.interrupted=true;
  if(c.duel)return;
  if (s.escapeRoute) exit(s,s.escapeRoute,findLanding);
  else if (c.elapsed+c.credit>=c.term) exit(s,'time',findLanding);
  if (!s.jail) s.escapeRoute=null;
}
function inmate(id,name,role,x,z,variant,pose,kind='person') {
  return {id,name,role,x,z,y:.02,variant,kind,pose,heading:Math.PI,adult:true,visible:true,
    interior:sites.jail,unit:'cell',emotion:'neutral',emotionAge:0,storyActor:true};
}
export function cellActors(s) {
  const c=s.jail;
  if (!c) return [];
  if(s.unit==='tunnel'){
    const shot=c.transition?.kind==='pursuit';
    if(!c.pursuit&&!shot)return [];
    const t=shot?(c.elapsed-c.transition.at)/searchShot:0;
    const pos=shot?{x:0,z:drainStart.z-2.23+Math.max(0,t-.43)*3.9,heading:Math.PI*Math.max(0,Math.min(1,(.55-t)*5))}
      :patrolPosition(c.pursuit);
    return [{...inmate('cell-liv','Liv','Wärterin',pos.x,pos.z,5,shot&&t<.38?'kneel':'walk','guard'),
      unit:'tunnel',heading:pos.heading,speed:shot?1.4:3.45}];
  }
  if (!s.cellmates) s.cellmates=[
    inmate('cell-rosi','Rosi','Insassin · Schachprofi',-3.06,-.47,7,'read'),
    inmate('cell-kenan','Kenan','Insasse · Koch',3.71,2.83,2,'idle'),
    inmate('cell-liv','Liv','Wärterin',0,-5.52,5,'idle','guard'),
    inmate('cell-dario','Dario','Insasse · Faustkampf',fightSpot.x,fightSpot.z,4,'idle')
  ];
  const [rosi,kenan,liv,dario]=s.cellmates;
  if (!(rosi.talkUntil>s.time)) { rosi.pose='read'; rosi.heading=-Math.PI/2; }
  if (!(kenan.talkUntil>s.time)) {
    const pace=Math.sin(c.elapsed*.68)*1.34;
    kenan.pose=Math.abs(pace)<1?'walk':'idle';
    kenan.z=1.72+Math.max(-1,Math.min(1,pace))*2.28;
    kenan.heading=Math.cos(c.elapsed*.68)>0?0:Math.PI;
  }
  dario.visible=!c.duelWon;
  dario.heading=-Math.PI/2;
  liv.visible=onDuty(c)||c.key;
  const walk=Math.max(0,Math.min(1,(guardTime(c)-doorWindow)/(visit-doorWindow)));
  const path=Math.sin(Math.PI*walk);
  liv.x=1.93*Math.sin(walk*Math.PI*2);
  liv.z=-5.52+path*9.36;
  liv.heading=Math.atan2(3.86*Math.cos(walk*Math.PI*2),9.36*Math.cos(Math.PI*walk));
  if(!walk)liv.heading=0;
  liv.pose=c.key?'kneel':walk?'walk':c.meal?'idle':'work';
  if(c.key) Object.assign(liv,{x:.73,z:-5.52,heading:Math.PI/2});
  return s.cellmates;
}
export function inmateAnswer(s,a,option){
  if(!s.jail||s.unit!=='cell'||option.request)return;
  if(option.cupboard&&a.id==='cell-rosi'){
    if(!s.jail.marked)cut(s,'rosi',a);
    s.jail.marked=true;
  }
  if(option.cue)cut(s,option.cue,a);
  else if(a.id==='cell-kenan')cut(s,'kenan',a);
}

export function inmateTalk(s,a) {
  if (!s.jail || !a.id?.startsWith('cell-')) return null;
  const who=a.id.slice(5);
  const responses={
    rosi:[['Hast du eine Feile?','Im gelben Wäscheschrank gegenüber. Folge den Pfeilen. Steck die Feile vor der Kontrolle weg!'],
      ['Wie komme ich hier raus?','Hinten am Gitter im goldenen Bereich feilen. Sechs Treffer, dann öffnet sich der Seitengang.'],
      ['Kann ich die Zeit verkürzen?','Am Tisch hilfst du mir, Beschwerden zu sortieren. Die legen wir nachher alphabetisch in den Müll.']],
    kenan:[['Wann gibt es Essen?','Alle 75 Sekunden kommt Liv. Sie bringt Essen und bleibt 15 Sekunden am Haupttor.'],
      ['Was kochst du?','Die Nudel hat morgen Haftprüfung. Heute gibt’s Auflauf.'],
      ['Wo endet der Seitengang?','Der führt zum Gully am Markt. Geh nach dem Ausbruch nicht direkt zur Wache.']],
    liv:[['Wie lange noch?', 'Noch '+clock(secondsLeft(s.jail))+'. Jede sortierte Beschwerde spart dir 15 Sekunden.'],
      ['Was ist auf dem Tablett?','Tagessuppe. Wenn sie sich bewegt, ist sie auf Bewährung.']],
    dario:[['Was willst du?','Eine Runde mit blossen Fäusten. Geh auf Abstand, wenn ich aushole. Wenn Liv uns erwischt, verlängert sie die Haft.']]
  };
  if(!Object.hasOwn(responses,who))return null;
  const cues={rosi:['','behind-bars','appeal'],kenan:['','casserole','way-below'],liv:['guard-clock','what-soup']};
  const replies=responses[who].map(([choice,text],i)=>({choice,text,emotion:i===2?'neutral':'happy',
    cupboard:who==='rosi'&&i===0,cue:cues[who]?.[i]}));
  const c=s.jail;
  if(who==='liv') replies.push({choice:'Wie zählt gute Führung?',text:'Hilf Rosi und Kenan. Die Sprechanlage nimmt dann deinen Entlassungsantrag entgegen. Nach einem Regelverstoss entfällt die Prüfung.'});
  else if(who==='dario')return {name:a.name,replies};
  else if(c[who])replies.push({choice:'Alles erledigt?',text:who==='rosi'?'Mein erstes Schachturnier war im Westkai. Im Buch steckte noch Maras Konzertkarte.':'Heute haben alle warm gegessen. Du hast einen Platz in meiner Küche.'});
  else if(!c.key && (!c.help || c.help===who)) {
    const cancel=!!c.help;
    replies.push({choice:cancel?'Hilfe abbrechen':who==='rosi'?'Beim Schach helfen · −30 s':'Beim Kochen helfen · −30 s',request:who,
      text:cancel?'In Ordnung. Frag mich später wieder.':who==='rosi'?'Hol aus dem Regal «64 Felder». Lass uns die erste Partie nachspielen.':
        'Finde im Regal das Rezept für sechs Personen. Danach rühren wir die Suppe in der Küche.'});
  }
  if(who==='rosi' && canCountStock(c))replies.push({choice:'Gibt es noch Arbeit?',
    text:'Hol an der Küchenausgabe eine Vorratsliste. Trag zwei Zahlen am Tisch ein und gib sie in der Küche ab. Dafür bekommst du 35 Sekunden gutgeschrieben.'});
  return {name:a.name,replies};
}
const fileTargets=[.5,.67,.4,.59,.47,.35];
export function fileRhythm(elapsed,score,tolerance=.24) {
  return {meter:.5-.5*Math.cos(elapsed*2.3),target:fileTargets[score%fileTargets.length],tolerance};
}
export function settleCellDuel(s,{won=false,fled=false,damage=0,interrupted=false}={}) {
  const c=s.jail;
  if(!c?.duel)return false;
  const caught=interrupted || c.duel.interrupted || onDuty(c);
  c.duel=null;
  c.duelWon=won&&!caught;
  c.duelReadyAt=c.elapsed+fightLimit;
  s.health=Math.max(Math.min(5,s.health),s.health-finite(damage,85));
  if(caught || (!won&&!fled)) {
    const penalty=caught?60:35;
    c.penalty=true;
    c.term=Math.min(1800,c.term+penalty);
    say(s,caught?'Schluss jetzt! Ich trenne euch. +'+penalty+' Sekunden Haft.':
      'Du bist am Boden gelandet. +'+penalty+' Sekunden Haft.',caught?'Liv':'Dario');
  } else if(won) {
    say(s,'Du hast gewonnen. Lass mich jetzt in Ruhe.','Dario');
  } else say(s,'Du weichst zurück. Ich lass dich gehen.','Dario');
  s.saveDue=true;
  return true;
}
export function custodyProgress(s) {
  const c=s.jail;
  if (!c) return null;
  const remaining=secondsLeft(c);
  const tunnel=s.unit==='tunnel';
  const guardActive=tunnel?!!c.pursuit||c.transition?.kind==='pursuit':onDuty(c);
  const guardRemaining=tunnel?Math.max(0,discoveryAt-c.escapeAge):c.key?null:guardActive?visit-guardTime(c):watch-guardTime(c);
  const guardWarning=!guardActive&&guardRemaining!==null&&guardRemaining<=guardNotice;
  const guardClock=tunnel?c.pursuit?'Liv folgt dir':guardActive?'Flucht entdeckt!':'Kontrolle in '+clock(guardRemaining):
    guardRemaining===null?'':guardActive&&c.exposed?'Poster! '+clock(inspection-c.inspect):
    (guardActive?'Kontrolle ':'Wache in ')+clock(guardRemaining);
  const job=serviceGoal(c);
  const wallWork=!tunnel&&c.spoon&&atPoster(s);
  const officer=c.pursuit&&patrolPosition(c.pursuit);
  const hint=tunnel?(officer?Math.ceil(Math.hypot(officer.x-s.x,officer.z-s.z))+' m · ':'')+'Gelbe Leiter suchen':
    c.transition?.kind==='burrow'?'Hinab in den Kanal':
    c.exposed&&(guardWarning||guardActive)?'Loch mit Poster verdecken!':
    c.digging?'Graben · '+clock(digTime-c.dug):c.key?'Zum Haupttor · Mit Schlüssel aufschliessen':
    wallWork?(c.dug===digTime?'Durchgang frei':c.dug?(c.exposed?'Loch offen':'Verdeckt')+' · '+Math.floor(c.dug/digTime*100)+' %':'Löffel bereit'):
    job?job.label+(c.help?' · '+(c.step+1)+'/3':''):
    c.spoon?'Poster neben dem Bett · '+Math.floor(c.dug/digTime*100)+' %':
    c.scores===6?'Gitter öffnen':c.refillAt>c.elapsed?'Neue Feile in '+clock(Math.ceil(c.refillAt-c.elapsed)):
    c.equipped?'Feile vor Kontrolle wegstecken':c.file?'Feile im Inventar · zum Gitter':
    c.marked?'Pfeile zum gelben Schrank':c.reviewed?'Gute Führung · −75 s':c.rosi?'Frag Kenan nach der Suppe':'Frag Rosi am Tisch';
  const duelRemaining=c.duel?Math.max(0,c.duel.interrupted?0:Math.min(c.duel.until-c.elapsed,guardRemaining??fightLimit)):null;
  return {remaining,clock:clock(remaining),guardClock,guardRemaining,guardActive,guardWarning,duelRemaining,wallWork,hint,...fileRhythm(c.elapsed*.78,c.scores,.28)};
}
export function custodyAction(s) {
  const c=s.jail;
  if (!c || c.transition || c.duel) return null;
  const a=(name,label,detail,x,z)=>({id:'cell:'+name,label,detail,x,z});
  if(s.unit==='tunnel')return ladderOffer(s);
  const task=serviceGoal(c);
  const rosi=s.cellmates?.find(actor=>actor.id==='cell-rosi');
  const talk=rosi?.visible && near(s,rosi.x,rosi.z,2.2) ?
    {...a('talk:rosi','Mit Rosi reden','Schach und Hilfe im Trakt',rosi.x,rosi.z),talkTo:rosi.id} : null;
  const work=near(s,-4.76,-.3,2.74) && c.work<6 ?
    a('work','Beschwerden sortieren','−15 s pro Beschwerde · '+c.work+'/6',-4.76,-.35) : null;
  const add=(primary,...options)=>{
    const [alternate,...more]=options.filter(Boolean);
    return {...primary,...(alternate?{alternate}:{}),...(more.length?{more}:{})};
  };
  if(atPoster(s)){
    const art=(id,label,detail)=>a(id,label,detail,-8.34,poster.z);
    const cover=art('cover','Poster aufhängen','Loch vor Liv verstecken');
    if(!c.spoon)return art('poster','Poster anheben','Riss in der Wand');
    if(c.digging)return {...cover,detail:'Graben pausieren · '+clock(digTime-c.dug)};
    const danger=!c.key&&(onDuty(c)||watch-guardTime(c)<=guardNotice);
    const reminder=danger?'Liv abwarten':c.exposed?'Loch offen':c.dug?'Loch verdeckt':'Hinter dem Poster';
    const dig=c.dug>=digTime ? art('burrow','Durchs Loch','Hinunter ins Kanalnetz'):
      art('dig',c.dug?'Weitergraben':'Mit Löffel graben','Noch '+clock(digTime-c.dug)+' · '+reminder);
    if(c.exposed&&danger&&c.dug<digTime)return add(cover,dig);
    return add(dig,c.exposed&&cover);
  }
  if(c.reviewed && !c.penalty && !c.key && near(s,gate.x,gate.z,2.35))
    return a('release','Entlassung bestätigen','Haupttor · Reguläre Entlassung ohne Alarm',gate.x,gate.z);
  if(canReview(c) && near(s,reviewSpot.x,reviewSpot.z,1.58))
    return a('review','Entlassung beantragen','Sprechanlage · Rosi und Kenan bestätigen deine Hilfe',reviewSpot.x,reviewSpot.z);
  if(task && !c.reviewed && near(s,task.x,task.z,1.58)) {
    if(c.help){
      const step=errands[c.help][c.step],id='cell:help:'+c.help+':'+c.step;
      if(step[3])return add({...task,id:'cell:choose',pickAction:true},
        {...task,id,label:step[3],detail:''}, {...task,id:id+':alt',label:step[4],detail:''},talk);
      if(c.help==='kenan' && c.step===1) {
        const meter=.5+.5*Math.sin(c.elapsed*2.1);
        return {...task,id,meter,target:.53,tolerance:.28,detail:Math.abs(meter-.53)<.28?'Jetzt umrühren!':'Umrühren, sobald der Zeiger im goldenen Feld ist'};
      }
      return add({...task,id},talk);
    }
    if(c.stockStep===3)return {...task,id:'cell:stock:submit'};
    const prefix='cell:stock:answer:'+c.stockRounds+':'+c.stockStep+':';
    const answers=stockEntry(c).options.map((count,i)=>({...task,id:prefix+i,label:count+' Stück',detail:''}));
    return add({...task,id:'cell:choose',pickAction:true},...answers,talk);
  }
  if (near(s,0,5.6,3.05)) {
    if (c.scores===6) return a('bars','Gitter zum Seitengang öffnen','Aktion drücken · In den Seitengang steigen',0,6.2);
    if (!c.file) return a('hint','Gitter prüfen','Feile fehlt',0,6.2);
    const timing=custodyProgress(s);
    const now=Math.abs(timing.meter-timing.target)<=timing.tolerance && c.nextStroke<=c.elapsed;
    return {...a('file','Gitter feilen',(now?'Jetzt drücken!':'Warte, bis der Zeiger im goldenen Feld ist')+' · '+c.scores+'/6',0,6.2),...timing};
  }
  if (!c.file && !c.search && c.refillAt<=c.elapsed && near(s,7.65,-1.15,2.79)) return a('search','Schrank durchsuchen','Zwischen den Handtüchern',7.65,-1.15);
  if(talk && (!work || near(s,rosi.x,rosi.z,1.65)))return add(talk,work);
  if(work)return add(work,talk);
  const spoon=!c.spoon&&near(s,kitchen.x,kitchen.z,1.65)?
    a('spoon','Löffel nehmen','Locker im Griff · Für den Riss hinter dem Poster',kitchen.x,kitchen.z):null;
  if(canCountStock(c) && !c.help && !c.stockStep && near(s,kitchen.x,kitchen.z,1.58)){
    const ready=c.stockReadyAt-c.elapsed;
    if(ready>0)return add({id:'cell:stock:wait',label:'Neue Vorratsliste in '+clock(ready),detail:'Küchenausgabe',disabled:true},spoon);
    return add(a('stock:start','Vorratsliste übernehmen','Zwei Einträge prüfen · −35 s nach Abgabe',kitchen.x,kitchen.z),spoon);
  }
  if(spoon)return spoon;
  if (near(s,readingCorner.x,readingCorner.z,1.85))
    return a('library','Ein Buch lesen','Bibliothek · Kostenlose Lesetexte',readingCorner.x,readingCorner.z);
  if (!c.key && !c.duelWon && near(s,fightSpot.x,fightSpot.z,2.04)) {
    const ready=c.duelReadyAt??0;
    if(onDuty(c))return a('duel:wait','Dario · Kontrolle','Warte, bis Liv die Zelle verlässt',fightSpot.x,fightSpot.z);
    if(c.elapsed<ready)return a('duel:wait','Dario · Verschnaufpause','Bereit in '+clock(ready-c.elapsed),fightSpot.x,fightSpot.z);
    return a('duel','Dario herausfordern','Faustkampf · Bei der Kontrolle droht Haftverlängerung',fightSpot.x,fightSpot.z);
  }
  if (near(s,gate.x,gate.z,3.25)) {
    if (c.key) return a('key','Haupttor aufschliessen','Aktion drücken · Wachschlüssel benutzen',gate.x,gate.z);
    if (!atDoor(c)) return a('wait','Haupttor prüfen',onDuty(c)?'Liv kontrolliert gerade die Zelle':'Kontrolle in '+clock(watch-guardTime(c)),gate.x,gate.z);
    const key=a('overpower','Wache überwältigen',c.guardHits+'/5 · Fünfmal rasch drücken · Wachschlüssel',gate.x,gate.z);
    return c.meal || c.guardHits ? key : {...a('meal','Essen annehmen','Suppe und Wasser',gate.x,gate.z),alternate:key};
  }
  return null;
}
export function useCustody(s,id) {
  const c=s.jail;
  if(c?.equipped && id==='cell:stow' && !c.transition) {
    cut(s,'hidden-file');
    c.equipped=false;
    c.strokeUntil=0;
    s.saveDue=true;
    return true;
  }
  const current=custodyAction(s);
  const near=current && [current,current.alternate,...current.more||[]].find(item=>item?.id===id);
  if (!c || !id || !near || near.disabled || near.pickAction || near.talkTo) return false;
  if(id.startsWith('cell:help:')) {
    const step=errands[c.help][c.step];
    const missed=step[3]?Number(id.endsWith(':alt'))!==step[5]:
      near.meter!=null && Math.abs(near.meter-near.target)>near.tolerance;
    if(missed) {
      say(s,near.meter!=null?'Noch nicht! Warte auf das goldene Feld.':
        c.help==='kenan'?'Sechs Personen ergeben drei Paare. Versuchs nochmals.':
        c.step?'Der Springer zieht in L-Form.':'Ein Schachbrett hat acht mal acht Felder.',names[c.help]);
      return false;
    }
    c.step++;
    if(c.step===errands[c.help].length){
      const who=c.help;
      cut(s,who==='kenan'?'records':'chess');
      c[who]=true;
      c.help='';
      c.step=0;
      c.credit+=30;
      if(who==='kenan')eat(s,false,25);
      say(s,(who==='kenan'?'Deine Suppe kommt gut an! ':'Im Buch steckt eine Konzertkarte von Mara. ')+
        '30 Sekunden weniger Haft.'+(canReview(c)?' Melde dich an der Sprechanlage.':''),names[who]);
    }else say(s,serviceGoal(c).label+' · '+serviceGoal(c).detail,names[c.help]);
    s.saveDue=true;
    return true;
  }
  if(id.startsWith('cell:stock:answer:')){
    if(Number(id.at(-1))!==stockEntry(c).which){
      say(s,'Zieh die ausgegebenen Stücke vom Morgenbestand ab.');
      return false;
    }
    c.stockStep++;
    const next=serviceGoal(c);
    if(next)say(s,next.label+' · '+next.detail);
    s.saveDue=true;
    return true;
  }
  switch (id.slice(5)) {
    case 'stock:start':
      c.stockStep=1;
      say(s,'Trag am grossen Tisch die beiden Restbestände ein. Bring die Liste danach wieder zur Küche.');
      break;
    case 'stock:submit':
      c.stockStep=0;
      c.stockRounds++;
      c.stockReadyAt=c.elapsed+stockInterval;
      c.credit+=stockCredit;
      say(s,'Vorratsliste geprüft. 35 Sekunden weniger Haft.'+(c.stockRounds<stockLimit?' Die nächste Liste kommt in 40 Sekunden.':''));
      break;
    case 'review':
      cut(s,'goodwill');
      c.reviewed=true;
      c.credit+=75;
      say(s,'Dein Antrag wurde genehmigt. Geh zum Haupttor und bestätige die Entlassung.');
      break;
    case 'release': s.escapeRoute='release'; break;
    case 'library': return true;
    case 'poster':
      say(s,'Die Wand bröckelt. Hol dir einen Löffel an der Essensausgabe.','Kenan');
      c.spoonHint=true;
      break;
    case 'spoon':
      c.spoon=true;
      c.equipped=false;
      say(s,'Beim linken Bett hängt ein Poster. Dahinter ist ein Riss.','Kenan');
      break;
    case 'dig':
      c.digging=c.exposed=true;
      c.digAt=s.time;
      c.equipped=false;
      s.speed=0;
      s.heading=-Math.PI/2;
      break;
    case 'cover':
      c.digging=c.exposed=false;
      c.inspect=0;
      say(s,'Hängt gerade. Fast.','Du');
      break;
    case 'duel:wait': say(s,near.detail,'Dario'); return true;
    case 'duel':
      c.duel={until:c.elapsed+fightLimit,interrupted:false};
      c.equipped=false;
      s.speed=0;
      return true;
    case 'search':
      cut(s,'found-file');
      c.file=c.search=true;
      c.equipped=!onDuty(c);
      s.life.file=Math.min(999,(s.life.file||0)+1);
      say(s,c.equipped?'Feile gefunden! Am Gitter im goldenen Bereich drücken.':'Feile versteckt. Warte, bis Liv geht.','Rosi');
      break;
    case 'hint': cut(s,'grip-slip',near);say(s,'Ohne Feile geht das nicht. Rosi weiss, wo eine liegt.','Du'); break;
    case 'file':
      if (c.nextStroke>c.elapsed) return false;
      c.equipped=true;
      c.penalty=true;
      if(onDuty(c)){confiscate(s,c);break;}
      c.strokeUntil=s.time+.38;
      c.nextStroke=c.elapsed+.26;
      c.reach={x:s.x,z:s.z,at:c.elapsed};
      s.heading=Math.atan2(-s.x,6.26-s.z);
      if (Math.abs(near.meter-near.target)<=near.tolerance) {
        c.scores++;
        if(c.scores===6){c.equipped=false;cut(s,'grate',near);say(s,'Das Gitter ist lose. Jetzt oder nie!','Du');}
      } else s.events.push({type:'notification',text:'Im goldenen Bereich drücken.'});
      break;
    case 'work':
      c.work++; c.credit+=15;
      if(c.work===1)cut(s,'night-mail',near);
      if(c.work===6){
        recordDispatch(s,'bounced');
        if(cut(s,'wastebasket',near))say(s,'Alle sechs Beschwerden erledigt. Der Papierkorb wurde befördert.','Rosi');
      }
      s.events.push({type:'notification',text:'Haft um 15 Sekunden verkürzt.'}); break;
    case 'meal': c.meal=true; cut(s,'soup'); eat(s,false,88); eat(s,true,100); s.health=Math.min(100,s.health+36); say(s,'Wenigstens ist die Suppe warm.','Du'); break;
    case 'overpower':
      c.penalty=true;
      c.lastHit=c.elapsed;
      c.guardHits++;
      if (c.guardHits===5) { c.key=true; cut(s,'keyring',s.cellmates?.find(a=>a.id==='cell-liv')); say(s,'Du hast den Wachschlüssel.','Kenan'); }
      break;
    case 'bars': case 'ladder': case 'burrow':
      if(id==='cell:bars')cut(s,'loose-bars',near);
      if(id==='cell:burrow')c.exposed=true;
      c.reach=null;
      c.transition={kind:id.slice(5),at:c.elapsed,x:s.x,z:s.z,code:near.code};
      break;
    case 'key': s.escapeRoute='key'; break;
    case 'wait':say(s,'Liv trägt den Schlüssel. Für eine reguläre Entlassung hilfst du zuerst Rosi und Kenan.','Rosi');break;
    default:return false;
  }
  s.saveDue=true;
  return true;
}
