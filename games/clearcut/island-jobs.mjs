import { berths } from './map.mjs';
import { islandPortals, lookouts, trainStops } from './island.mjs';
import { inOpening } from './campaign.mjs';

const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const clamp=(n,max)=>Number.isFinite(n) ? Math.min(Math.max(n,0),max) : 0;
const count=(n,max=999999)=>Math.floor(clamp(n,max));
const vehicleNames={boat:'Motorboot',plane:'Sportflugzeug',helicopter:'Helikopter'};
const forecast={sun:'klar',cloud:'bewölkt',rain:'Regen'};
const point=(x,z,name,model,label,extras={})=>({x,z,name,model,label,radius:3,...extras});
const cargo=(x,z,name,index,model)=>point(x,z,name,model,'Einsammeln',{bit:1<<index});
const cycle=(list,offset)=>[...list.slice(offset),...list.slice(0,offset)];
const landing=()=>point(-281,440,'Bootssteg','buoy','Am Steg übergeben',{radius:8,limit:2.8});
const instruction=p=>p.answer===undefined ? '' : p.choices[p.answer];
const tide=(a)=>a.forecast==='rain'?1.4:a.forecast==='cloud'?1.15:1;

// A dispatch fixes its forecast and locations on acceptance. Reopening the
// phone or saving across midnight must never move a party to another island.
const jobs=[
  {
    id:'adrift',title:'Ein roter Handschuh',who:'Nika',ride:'boat',pay:68,target:64,
    text:'Eine Schwimmerin treibt vor der Mole. Langsam neben sie fahren, Rettungsring werfen und zum Steg zurück. Sie winkt mit dem Handschuh.',
    finish:'Pia sitzt schon wieder trocken. Der zweite Handschuh war in ihrer Tasche.',
    steps:a=>[
      point(-347-a.variant*19,359-a.variant*37,'Pia in der Brandung','swimmer','Ring werfen',
        {drift:1,radius:9,limit:3}),
      {...landing(),label:'Pia übergeben'}
    ]
  },
  {
    id:'channel',title:'Drei Bojen, ein Kanal',who:'Jonas',ride:'boat',pay:83,target:88,
    text:'Die Lichter sind durcheinander. An jeder Boje abbremsen und ihre Leuchtfarbe bestätigen. Jonas meldet die Sollfarbe mit dem Funkspruch.',
    finish:'Alle Lichter stimmen. Der Lotse hat sich bedankt. Sogar mit ganzen Sätzen.',
    steps:a=>[0,1,2].map(i=>{
      const answer=[0,1,1,0,0,1][(i+a.variant*2+Number(a.night))%6];
      return point(-327-i*46-a.variant*7,422-i*72+a.variant*9,'Boje '+(i+1),
        answer ? 'amber' : 'cyan','Farbe melden',{answer,choices:['Türkis','Bernstein'],radius:8,limit:3});
    })
  },
  {
    id:'nets',title:'Netze auf Abwegen',who:'Nika',ride:'boat',pay:75,target:86,
    text:'Drei Treibnetze treiben zwischen den Kuttern. Fahre mit 6–43 km/h dicht daran vorbei. Die Reihenfolge ist frei. Bring alle drei zum Steg.',
    finish:'Drei Netze raus, zwölf Krebse frei. Einer wollte unbedingt an Bord bleiben.',
    steps:a=>[
      ...[[-349,411],[-384,342],[-312,287]].map(([x,z],i)=>({
        ...cargo(x-a.variant*15,z+a.variant*9,'Treibnetz '+(i+1),i,'net'),mode:'sweep',
        drift:i+1,radius:10,label:'Netz bergen · 6–43 km/h'})),
      landing()
    ]
  },
  {
    id:'winch',title:'Zwischen zwei Wolken',who:'Toni',ride:'helicopter',pay:122,target:145,
    text:'Ein Wanderer sitzt fest. Über der Rauchfahne in 12–34 m Höhe über Grund ruhig schweben. Danach zum Helikopterplatz zurück und landen.',
    finish:'Miro ist wohlauf. Das nächste Mal bekommt sein Wanderstock eine eigene Fahrkarte.',
    steps:a=>{
      const p=lookouts[[1,2,0][a.variant]];
      return [
        point(p.x,p.z,p.name,'flare','Winde · 12–34 m, schweben',{mode:'hover',radius:15,seconds:a.forecast==='rain'?3.5:2.6}),
        point(berths.helicopter.x,berths.helicopter.z,'Flughafen Süd','pad','Landen und absetzen',
          {mode:'land',radius:11,seconds:1.15})
      ];
    }
  },
  {
    id:'survey',title:'Die verschollene Küstenlinie',who:'Toni',ride:'plane',pay:89,target:53,
    text:'Die Flut hat die Dünen verschoben. Vom Flughafen nach Osten abheben und drei Luftbilder über den Leuchtkreisen aufnehmen. Die Kamera löst automatisch aus.',
    finish:'Alle Aufnahmen scharf. Das dritte Bild zeigt auch den Hut des Vermessers.',
    steps:a=>[204,368,559].map((x,i)=>{
      const low=i===0 ? 7 : a.forecast==='rain' ? 15 : 20;
      const high=i===0 ? 56 : a.forecast==='rain' ? 49 : 67;
      return point(x,-390+[0,-34,33][a.variant]*(i===0?0:i===1?.3:1),
        ['Pistenende','Küstensaum','Dünenfeld'][i],'survey','Luftbild · '+low+'–'+high+' m',
        {mode:'photo',radius:37,low,high});
    })
  },
  {
    id:'cleanup',title:'Nach dem Picknick',who:'Edda',pay:42,target:52,
    text:'Edda hat Pfandmarken für drei Fundstücke. Sammle sie in beliebiger Reihenfolge ein und bring sie zum Sortiertisch am Spielplatz.',
    finish:'Die Wiese ist frei. Und der Becher von der Eröffnung vor neun Jahren ist wieder da.',
    steps:a=>[
      ...[[[139,373],[147,394],[166,404]],[[182,382],[207,390],[229,388]],[[248,404],[288,388],[258,391]]]
        .map((group,i)=>cargo(...group[(i+a.variant)%3],['Dose','Thermobecher','Flasche'][i],i,['can','flask','bottle'][i])),
      point(229,388,'Sortiertisch','basket','Pfand abgeben')
    ]
  },
  {
    id:'birds',title:'Die geduldige Möwe',who:'Edda',pay:51,target:69,
    text:'Am Teich drei auffällige Möwen beobachten. Halte 4–12 m Abstand, schau zum Vogel und bleib kurz stehen. Ist die Möwe nervös, geh ein paar Schritte zurück.',
    finish:'Zwei Jungvögel und die alte Else. Ihr Ring ist noch lesbar.',
    steps:a=>cycle([[259,399],[276,406],[282,397]],a.variant).map(([x,z],i)=>
      point(x,z,'Möwe '+(i+1),'gull','Ansehen · 4–12 m Abstand',
        {mode:'watch',radius:12,seconds:a.night?3.5:2.25}))
  },
  {
    id:'cache',title:'Die Schachtel vom Grat',who:'Levin',pay:76,target:62,
    text:'Beim Höhleneingang wartet ein versiegelter Hinweis. Folge der beschriebenen Himmelsrichtung. Der Peilsender nennt dir die Entfernung, die Kiste ist erst aus der Nähe sichtbar.',
    finish:'Ein Glas mit alten Busbilletten! Jetzt haben wir endlich das Eröffnungsdatum der Linie.',
    steps:a=>{
      const p=islandPortals[0], [x,z,dir]=[[300,665,'Südwest'],[303,672,'West'],[323,662,'Südost']][a.variant];
      return [
        point(p.x,p.z,'Kristallhöhle','mail','Hinweis lesen'),
        point(x,z,'Versteck','chest','Kiste öffnen',{hidden:true,dir,origin:p}),
        point(p.x,p.z,'Postfach am Höhlentor','mail','Fund versiegeln')
      ];
    }
  },
  {
    id:'relay',title:'Funkloch auf Schienen',who:'Jonas',pay:78,target:76,
    text:'Am Startbahnhof Sender einschalten, dort einsteigen und eine Station mitfahren. Unterwegs messen wir das Signal. Steig beim nächsten Halt aus und bestätige die gesendete Zahl.',
    finish:'Der Empfang steht wieder. Jetzt hören wir sogar, wer in der Kantine Besteck sortiert.',
    steps:a=>{
      const i=[0,2,4][a.variant], start=trainStops[i], end=trainStops[i+1];
      const answer=(a.variant+Number(a.night))%2;
      return [
        point(start.x,start.z,start.title,'radio','Sender einschalten'),
        point(end.x,end.z,end.title,'radio','Im Zug messen',{mode:'ride',start,seconds:2,answer,choices:['Vier','Sieben']}),
        point(end.x,end.z,end.title,'radio','Kennzahl melden',{answer,choices:['Vier','Sieben']})
      ];
    }
  },
  {
    id:'pulse',title:'Leuchtfeuer im Takt',who:'Levin',pay:49,target:46,
    text:'Die Solarlampen am Strand laufen auseinander. Stelle dich neben jede Lampe und drücke beim türkisfarbenen Puls. Warte bei Rot auf das nächste Signal.',
    finish:'Alle drei Lampen blinken im Takt. Der Strandchor versucht es noch.',
    steps:a=>cycle([[-256,436],[-249,445],[-259,456]],a.variant).map(([x,z],i)=>
      point(x,z,'Strandlicht '+(i+1),'pulse','Takt treffen',{mode:'pulse'}))
  }
];
const catalogue=new Map(jobs.map(j=>[j.id,j]));
const plans=new WeakMap();
function steps(a) {
  if(!plans.has(a)) plans.set(a,catalogue.get(a.id).steps(a));
  return plans.get(a);
}

function assignment(id,variant,sky,night) {
  return {id,variant,forecast:sky,night,index:0,mask:0,elapsed:0,held:0,mistakes:0,
    paused:false,started:false};
}
function restore(raw) {
  if (!catalogue.has(raw?.id)) return null;
  const a=assignment(raw.id,count(raw.variant,2),Object.hasOwn(forecast,raw.forecast)?raw.forecast:'sun',raw.night===true);
  const list=steps(a);
  if(!Number.isInteger(raw.index) || raw.index<0 || raw.index>=list.length) return null;
  const group=list.filter(p=>p.bit);
  const mask=count(raw.mask,7);
  if (group.filter(p=>mask&p.bit).length!==Math.min(raw.index,group.length)) return null;
  return {...a,index:raw.index,mask:group.length?mask:0,paused:raw.paused===true,
    elapsed:clamp(raw.elapsed,999999),held:clamp(raw.held,list[raw.index].seconds||0),
    started:raw.started===true || raw.index>0,mistakes:count(raw.mistakes,99)};
}

export function loadCoast(raw) {
  const records={};
  for(const {id} of jobs) {
    const r=raw?.records?.[id],wins=count(r?.wins),best=clamp(r?.best,999999);
    if(wins) records[id]={wins,best,clean:Math.min(wins,count(r.clean))};
  }
  const done=raw?.last;
  const last=catalogue.has(done?.id) ? {id:done.id,earnings:count(done.earnings,500),
    seconds:clamp(done.seconds,999999),mistakes:count(done.mistakes,99)} : null;
  return {records,income:count(raw?.income,999999999),active:restore(raw?.active),last};
}
export const saveCoast=s=>loadCoast(s.coast);
const busy=s=>!!(s.jail || s.unit==='cell' || s.trialIndex!=null || s.activities?.active ||
  (s.profession?.active && (!s.coast?.active || s.coast.active.paused)) ||
  s.journeys?.active || (s.careers?.active && !s.careers.active.paused) ||
  (s.film && inOpening(s)));
const running=s=>s.coast?.active && !s.coast.active.paused && !busy(s) ? s.coast.active : null;
const sky=s=>Object.hasOwn(forecast,s.weather) ? s.weather : 'sun';
const award=(s,a)=>catalogue.get(a.id).pay+(a.night?8:0)+(a.forecast==='rain'?12:0)+Math.min(10,Object.keys(s.coast.records).length);
const offer=(s,j)=>assignment(j.id,((s.coast.records[j.id]?.wins||0)+Math.floor(clamp(s.hour,23.99)/8))%3,sky(s),!!s.night);
export function coastList(s) {
  if(!s.coast) return [];
  return jobs.map(j=>{
    const a=offer(s,j),p=steps(a)[0];
    return {id:j.id,title:j.title,name:j.title+' · '+p.name,x:p.x,z:p.z,kind:'coast',reward:award(s,a)};
  });
}
const notice=(s,text,who='Küstenwache')=>s.events?.push({type:'notification',speaker:who,text});
const pulse=a=>((a.elapsed+(a.variant+2*a.index)*.69)/(a.forecast==='rain'?2.6:3.25))%1>=.49;

function shift(a,p) {
  if(!p.drift) return p;
  const phase=a.elapsed*.085*tide(a)+p.drift*2.1;
  return {...p,x:p.x+Math.sin(phase)*9,z:p.z+Math.cos(phase*.77)*7};
}
function pending(a) {
  const list=steps(a);
  if(list[a.index].bit) return list.filter(p=>p.bit && !(p.bit&a.mask)).map(p=>shift(a,p));
  return [shift(a,list[a.index])];
}
function closest(s,a) {
  return pending(a).reduce((p,q)=>gap(s,p)<=gap(s,q)?p:q);
}
function nearestRide(s,ride) {
  const choices=[s.parked,...(s.fleet||[])].filter(v=>v?.rideType===ride);
  return choices.sort((p,q)=>gap(s,p)-gap(s,q))[0] || berths[ride];
}
function isRiding(s,ride) {
  return s.inCar && s.rideType===ride;
}
function onFoot(s) {
  return !(s.inCar||s.onTrain||s.swimming||s.jumpAge||s.climb||s.onRoof||s.seat||s.construction?.operating);
}
function canReach(s,p,j) {
  if(s.interior || s.jail || s.construction?.operating) return false;
  if(p.mode==='ride') return s.onTrain && s.boardedAt===p.start.id;
  return (j.ride ? isRiding(s,j.ride) : onFoot(s)) && gap(s,p)<=p.radius;
}
function facing(s,p) {
  const angle=Math.atan2(p.x-s.x,p.z-s.z);
  return Math.cos(angle-(s.heading||0))>.73;
}
function label(s,a,p) {
  const d=gap(s,p);
  if(p.hidden && d>6) return p.dir+' · noch '+Math.ceil(d)+' m';
  if(p.mode==='ride') {
    if(s.stars && !s.onTrain) return 'Erst Fahndung beenden';
    if(!s.onTrain) return 'Am Start einsteigen';
    return s.boardedAt===p.start.id ? 'Messfahrt · Kennzahl '+instruction(p) : 'Am Start neu einsteigen';
  }
  if(a.id==='relay' && a.index===2 && s.onTrain) return 'Aussteigen · Kennzahl '+instruction(p);
  if(p.limit && d<=p.radius && Math.abs(s.speed)>p.limit) return 'Bremsen · unter '+Math.floor(p.limit*3.6)+' km/h';
  if(p.mode==='pulse' && d<=p.radius) return pulse(a)?'Türkis · jetzt!':'Rot · warten';
  if(p.mode==='watch' && d<=12) {
    if(d<4) return 'Zu nah · zurückgehen';
    if(!facing(s,p)) return 'Zur Möwe drehen';
  }
  if(p.seconds && a.held>0) return p.label+' · '+Math.round(100*a.held/p.seconds)+' %';
  return p.label;
}
export function coastObjective(s) {
  const a=running(s);
  if(!a) return null;
  const j=catalogue.get(a.id),p=closest(s,a);
  let pos=p,name=p.name,text=label(s,a,p);
  if(j.ride && !isRiding(s,j.ride)) {
    pos=nearestRide(s,j.ride);
    name=vehicleNames[j.ride];
    text='Einsteigen · '+j.title;
  } else if(p.mode==='ride' && (!s.onTrain || s.boardedAt!==p.start.id)) {
    pos=p.start;
    name=p.start.title;
  } else if(p.hidden && gap(s,p)>6) {
    pos=p.origin;
    name='Peilsender';
  }
  return {id:'coast:'+a.id+':'+a.index,kind:'coast',name,label:text,x:pos.x,z:pos.z,
    radius:p.radius,progress:(a.index+1)+'/'+steps(a).length};
}

function radio(a,p) {
  if(p.mode==='ride') return 'Steig am '+p.start.title+' ein. Kennzahl '+instruction(p)+' merken. Beim nächsten Halt aussteigen.';
  if(p.hidden) return 'Vom Höhlentor Richtung '+p.dir+'. Die Entfernung zum Fund siehst du am Peilsender.';
  if(p.mode==='pulse') return 'Türkis treffen. Rot bedeutet warten.';
  if(a.id==='channel') return 'Sollfarbe '+instruction(p)+'.';
  if(p.mode==='watch') return '4–12 m Abstand halten. Zur Möwe schauen und stillstehen.';
  return p.label+' · '+p.name;
}
function advance(s,a,p) {
  const c=s.coast,j=catalogue.get(a.id);
  // Automatic camera, winch, wildlife and rail checkpoints never pass
  // through interact(), which normally saves a completed action.
  if(p.mode && p.mode!=='pulse') s.saveDue=true;
  a.index++;
  a.held=0;
  if(p.bit) a.mask|=p.bit;
  if(a.index<steps(a).length) {
    const next=closest(s,a);
    notice(s,p.mode==='ride' ? 'Messung fertig. Am '+next.name+' aussteigen. Kennzahl '+instruction(next)+'.' : radio(a,next),j.who);
    return;
  }
  const record=c.records[a.id]||{wins:0,clean:0,best:0};
  const earned=award(s,a)+(a.elapsed<=j.target?12:0)+(a.mistakes===0?8:0);
  c.records[a.id]={wins:record.wins+1,clean:record.clean+Number(!a.mistakes),
    best:record.best?Math.min(record.best,a.elapsed):a.elapsed};
  c.income+=earned;
  c.last={id:a.id,earnings:earned,seconds:a.elapsed,mistakes:a.mistakes};
  c.active=null;
  s.money+=earned;
  notice(s,'+$'+earned+' · '+j.finish,j.who);
}

const previous=new WeakMap();
export function coastStep(s,duration) {
  const a=running(s);
  if(!a || a.paused || !Number.isFinite(duration) || duration<=0) return;
  const dt=Math.min(duration,.15),p=closest(s,a),j=catalogue.get(a.id);
  if(!a.started && !s.interior && (j.ride?isRiding(s,j.ride):onFoot(s) && gap(s,p)<=10)) a.started=true;
  if(a.started) a.elapsed=Math.min(999999,a.elapsed+dt);
  if(!p.mode || p.mode==='pulse') return;
  const last=previous.get(a);
  previous.set(a,{x:s.x,z:s.z});
  if(!canReach(s,p,j)) {a.held=0;return;}
  const v=Math.abs(s.speed||0), y=s.altitude||0;
  let ok=false;
  switch(p.mode) {
    case 'photo': ok=y>=p.low && y<=p.high && v>=12; break;
    case 'sweep': ok=v>=1.6 && v<=12.1; break;
    case 'hover': ok=y>=12 && y<=34 && v<4; break;
    case 'land': ok=y===0 && v<1.8; break;
    case 'ride': ok=v>3; break;
    case 'watch': ok=gap(s,p)>=4 && facing(s,p) && (!last || gap(s,last)<dt*.55); break;
  }
  a.held=ok?a.held+dt:0;
  if(ok && a.held>=(p.seconds||0)) advance(s,a,p);
}

export function coastAction(s) {
  const a=running(s);
  if(!a) return null;
  const j=catalogue.get(a.id),p=closest(s,a);
  if(p.mode && p.mode!=='pulse' || !canReach(s,p,j) || p.limit && Math.abs(s.speed)>p.limit) return null;
  const id='coast:do:'+a.id+':'+a.index+':'+(p.bit||0);
  const detail=a.id==='channel' ? 'Sollfarbe '+instruction(p) : p.mode==='pulse' ? label(s,a,p) : p.label;
  return p.choices ? {id,label:p.choices[0],detail,alternate:{id:id+':b',label:p.choices[1],detail}}
    : {id,label:p.label,detail:p.mode==='pulse'?detail:p.name};
}

export function useCoast(s,id) {
  const c=s.coast;
  if(!c || typeof id!=='string') return false;
  const a=c.active;
  if(id.startsWith('coast:start:')) {
    const j=catalogue.get(id.slice(12));
    if(!j || a || busy(s)) return false;
    c.active=offer(s,j);
    if(s.journal) s.journal.waypoint=null;
    notice(s,radio(c.active,closest(s,c.active)),j.who);
    return true;
  }
  if(!a) return false;
  if(id==='coast:drop') {c.active=null;return true;}
  if(id==='coast:pause' && !a.paused) { a.paused=true; a.held=0;return true; }
  if(id==='coast:resume' && a.paused && !busy(s)) {
    a.paused=false;
    if(s.journal) s.journal.waypoint=null;
    return true;
  }
  const action=coastAction(s);
  if(!action || (action.id!==id && action.alternate?.id!==id)) return false;
  const p=closest(s,a);
  if((p.choices && p.answer!==Number(action.id!==id)) || (p.mode==='pulse' && !pulse(a))) {
    a.mistakes=Math.min(99,a.mistakes+1);
    notice(s,p.mode==='pulse'?'Zu früh. Warte auf Türkis.':'Noch einmal · '+instruction(p),catalogue.get(a.id).who);
    return true;
  }
  a.started=true;
  advance(s,a,p);
  return true;
}

export function coastVisuals(s) {
  const a=running(s);
  if(!a || s.interior) return [];
  return pending(a).filter(p=>gap(p,s)<(p.hidden?6:p.mode==='photo'?400:230)).map(p=>({
    x:p.x,z:p.z,kind:p.mode==='pulse'?(pulse(a)?'green':'red'):p.model,
    yOffset:p.mode==='photo'?(p.low+p.high)/2:0,
    airborne:p.mode==='photo',wave:!!p.drift || p.model==='gull' || p.model==='buoy' || a.id==='channel'
  }));
}

const duration=n=>n.toFixed(1)+' s';
export function renderCoast(tools,tab='jobs') {
  const {state:s,body,node,button,line,section,caption,changed,done,close,routeButton,panel,heading,message}=tools;
  const c=s.coast,a=c.active;
  heading.textContent='Küstenwache';
  const controls=node('div',null,'phone-tabs');
  for(const [key,name] of [['jobs','Funk'],['book','Logbuch']]) {
    const b=button(name,()=>panel('coast',key));
    b.setAttribute('aria-pressed',String(tab===key));
    controls.append(b);
  }
  const types=Object.keys(c.records).length, wins=Object.values(c.records).reduce((n,r)=>n+r.wins,0);
  const rank=types===jobs.length?'Einsatzleitung':types>=6?'Wachleitung':types>=3?'Stammwache':'Anwärter';
  body.append(controls,line(rank+' · '+types+'/'+jobs.length,(wins===1?'1 Einsatz':wins+' Einsätze')+' · $'+c.income+' verdient'));
  if(tab==='book') {
    if(c.last) {
      const j=catalogue.get(c.last.id);
      body.append(section('Letzter Funkspruch'),line(j.who+' · +$'+c.last.earnings,j.finish));
    }
    body.append(section('Persönliche Bestzeiten'));
    for(const j of jobs) {
      const r=c.records[j.id];
      body.append(line(j.title,r?r.wins+'× erledigt · '+r.clean+' ohne Fehlversuch · '+duration(r.best):'Noch offen'));
    }
    body.append(caption('Jede neue Einsatzart erhöht alle künftigen Prämien um $1.'));
    return;
  }
  function command(id,exit=false) {
    if(!useCoast(s,id)) {message('Erst die andere Aufgabe abschliessen oder pausieren.');return;}
    if(exit) {close();done?.();}
    else {panel('coast','jobs');changed();}
  }
  if(a) {
    const j=catalogue.get(a.id),p=closest(s,a),goal=coastObjective(s);
    body.append(section(j.title),line(j.who+' · $'+award(s,a),j.text));
    if(goal) {
      body.append(line(goal.progress+' · '+goal.label,goal.name,routeButton(goal,'Zum Ziel')));
      body.append(caption(radio(a,p)));
    } else if(!a.paused) body.append(caption('Während der anderen Aufgabe ruht dein Einsatz.'));
    const mistakes=a.mistakes===1?'1 Fehlversuch':a.mistakes+' Fehlversuche';
    body.append(line('Einsatzzeit · '+duration(a.elapsed),'Zeitbonus bis '+j.target+' s · '+mistakes));
    const row=node('div',null,'phone-tabs');
    const toggle=button(a.paused?'Fortsetzen':'Pausieren',()=>command(a.paused?'coast:resume':'coast:pause',a.paused));
    toggle.disabled=a.paused && busy(s);
    row.append(toggle,button('Zurückgeben',()=>command('coast:drop'),'stop'));
    body.append(row);
    return;
  }
  const lock=busy(s);
  if(lock) body.append(caption('Beende oder pausiere erst deine andere Aufgabe.'));
  body.append(section((s.night?'Nachtwache':'Tagwache')+' · '+forecast[sky(s)]));
  body.append(caption('Der Betrag enthält Wetter- und Wachzulagen. Für Tempo gibt es $12 extra, ohne Fehlversuch weitere $8. Die Uhr startet erst im Einsatzfahrzeug oder am ersten Ort.'));
  const offers=coastList(s).sort((u,v)=>gap(u,s)-gap(v,s));
  for(const item of offers) {
    const j=catalogue.get(item.id),a=offer(s,j),p=steps(a)[0];
    const start=button('Annehmen',()=>command('coast:start:'+j.id,true),'flag');
    start.disabled=lock;
    const where=j.ride?vehicleNames[j.ride]:p.name;
    body.append(line(j.title+' · $'+item.reward,where+' · '+j.target+' s',start),caption(j.text));
  }
}

