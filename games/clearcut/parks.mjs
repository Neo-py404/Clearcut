// The sixteen gardens form an outdoor circuit. Props, the phone, actions
// and map pins use one address per game. Only completed results are saved.
const courses={
  compass:[[30,18],[18,30],[30,42],[38,30],[30,30]],
  dock:[[30,25],[14,30],[30,42],[30,29],[30,15],[44,30]],
  lantern:[[30,43],[30,17],[14,30],[44,30],[30,44],[30,30]],
  copper:[[16,30],[30,44],[30,16],[44,30],[30,30],[14,30],[38,30]]
};
const signups=[
  [-9,0,'compass','Kompasslauf','run','Kompasspark','NORD',0x3acba5,20],
  [-13,0,'punch','Pratzenwechsel','box','Platz der Sportler','BOX',0xeb624a,22],
  [-12,4,'bell','Das Glockenspiel','notes','Glockenhof','KLANG',0x8155aa,32],
  [-14,-3,'valve','Druckprobe','precision','Wasserturmpark','BAR',0x338aca,23],
  [-9,-4,'dock','Leuchtturmsprint','run','Lotsenpark','WEST',0xf19735,24],
  [-11,-5,'roll','Rad im Gleichgewicht','tilt','Walzgarten','RAD',0xbf5a37,25],
  [-10,3,'orchard','Die Apfelernte','sort','Obstwiese','OBST',0xe37639,28],
  [-15,2,'cast','Uferangeln','precision','Anglerhain','FANG',0x279aaa,22],
  [-13,5,'lantern','Laternenlauf','run','Lichterhain','NACHT',0xe44f6d,27],
  [-16,-4,'letters','Die Inselpost','sort','Posthof','POST',0xdfac23,27],
  [-14,1,'drum','Ruf der Trommeln','notes','Trommelkreis','TAKT',0x467db6,30],
  [-11,2,'basket','Freiwurfserie','precision','Orionfeld','DREI',0xdf583d,24],
  [-15,4,'sail','Windschatten','tilt','Windspielgarten','WIND',0x27888e,25],
  [-13,-1,'champ','Die rote Ecke','box','Boxclub Rotgold','RING',0xc74455,20],
  [-11,6,'horn','Echo am Grat','notes','Alphornwiese','ECHO',0xb17639,34],
  [-12,-6,'copper','Kupferstaffel','run','Platz der Giesser','ERZ',0xd56e43,31]
];
const hints={
  run:'Lauf durch die goldenen Kreise. Die gestrichelte Spur zeigt den Weg.',
  box:'Triff die angezeigte Pratze mit links oder rechts, bevor die Zeit abläuft.',
  notes:'Merk dir die Tonfolge und spiele sie mit den zwei Tasten nach.',
  precision:'Triff viermal das grüne Feld. Nach jedem Treffer verschiebt es sich.',
  tilt:'Halte die Marke fünf Sekunden im Grünen. Links und rechts geben kleine Schubser.',
  sort:'Lies das Schild und entscheide, in welche Kiste die Lieferung gehört.'
};
export const parkSites=signups.map(([cx,cz,key,name,mode,park,sign,color,limit],n)=>({
  id:'park:'+key,key,cx,cz,x:cx*60+38,z:cz*60+33.6,name,mode,park,sign,color,limit,n,
  plot:{id:'bed:'+key,x:cx*60+24,z:cz*60+24,w:3.75,d:1.45,h:1.2,kind:'gardenBed',n},
  kind:'parkGame',label:park,alias:'Parkliga Spiele Garten '+park+' '+sign+' '+(mode==='box'?'Boxen Training':key==='basket'?'Basketball':key==='cast'?'Angeln Fischen':''),
  hint:hints[mode],fee:35+(n%4)*5+(mode==='run'?15:0)
}));
const byId=new Map(parkSites.map(site=>[site.id,site]));
export const parkByBlock=new Map(parkSites.map(site=>[site.cx+'/'+site.cz,site]));
export const suitNames=['Tiefsee','Gletscher','Kupfer','Nachtflug','Polarlicht'];
export const rankByWins=n=>n>=16?4:n>=10?3:n>=6?2:n>=2?1:0;
export const nextRank=[2,6,10,16];
export function loadLeague(data){
  const best={};
  for(const p of parkSites){
    const score=data?.best?.[p.id];
    if(Number.isFinite(score)&&score>.3&&score<=p.limit+.1)best[p.id]=score;
  }
  const suit=data?.suit;
  return {best,suit:Number.isInteger(suit)&&suit>=0&&suit<=rankByWins(Object.keys(best).length)?suit:0};
}
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const notice=(s,text)=>s.events.push({type:'notification',text});
const voice=(s,text)=>s.events.push({type:'subtitle',speaker:'Parkliga',text});
// One host per game day. A signed-up player keeps that host past midnight.
// The two tasks may be done in either order and don't consume the harvest.
export const festivalPay=85;
export function festivalSite(s){
  const f=s.gardens?.festival;
  const day=f&&f.done!==3?f.day:s.day;
  return parkSites[((day-1)*7+1)%parkSites.length];
}
export function joinFestival(s){
  const f=s.gardens.festival;
  if(!Number.isSafeInteger(s.day)||s.day<1||f&&(f.done!==3||f.day>=s.day))return false;
  s.gardens.festival={day:s.day,done:0,follow:true};
  s.journal.waypoint=null;
  s.saveDue=true;
  voice(s,'Heute feiern wir hier: '+festivalSite(s).park+'. Hilf bei der Ernte und gewinne das Spiel.');
  return true;
}
export function festivalGoal(s){
  const f=s.gardens?.festival;
  if(!f||f.done===3)return null;
  const p=festivalSite(s);
  const game=f.done===1||(!f.done&&s.gardens.beds[p.n]?.at>s.time);
  const target=game?p:{id:p.plot.id,x:p.plot.x,z:p.plot.z+1.92};
  return {...target,name:p.park,progress:(f.done?2:1)+'/2',
    label:game?p.name+' gewinnen':'Festbeet ernten'};
}
export function festivalTask(s,n,task){
  const f=s.gardens?.festival;
  if(!f||f.done===3||festivalSite(s).n!==n||!['harvest','win'].includes(task))return;
  const bit=task==='harvest'?1:2;
  if(f.done&bit)return;
  f.done|=bit;
  s.saveDue=true;
  if(f.done===3){
    s.money+=festivalPay;
    notice(s,'Lichterfest · +$'+festivalPay);
    voice(s,'Die Mannschaft hat gewonnen und der Festtisch ist gedeckt. Die Ernte darfst du behalten!');
  }else voice(s,bit===1?'Das Buffet ist bereit. Fehlt noch ein Sieg bei der Parkliga!':'Toller Sieg! Jetzt fehlt noch die Ernte unter den Lampions.');
}
const bits=(p,day)=>Array.from({length:18},(_,i)=>Number(Math.sin((i+1)*(p.n+37)+day*6.92+i*i*.34)>=0));
const symbol=(p,b)=>p.key==='bell'?['Tief','Hoch'][b]:p.key==='horn'?['Tal','Berg'][b]:['Bass','Rand'][b];
const hands=['Links','Rechts'];
const inventory={
  orchard:[['Apfel','Birne'],['Gala','Williams'],['Granny Smith','Kaiserbirne'],['Boskoop','Abate'],['Elstar','Gute Luise']],
  letters:[['Westkai','Lichtbrück'],['Marktgasse','Atlas-Haus'],['Hafenturm','Himmelsgrat'],['Sofias Pizza','Nadel aus Licht'],['Werkstatt West','Hotel Morgenrot']]
};
function eligible(s){
  return s.x< -440&&!s.inCar&&!s.interior&&!s.jail&&!s.stars&&!s.onTrain&&!s.busRide&&!s.climb&&!s.plunge&&!s.onRoof&&
    !s.crossing&&!s.swing&&!s.ferry&&!s.swimming&&!s.aiming&&!s.seat&&!s.arrest&&!s.defeat&&s.knockedAt==null&&!s.detained&&
    !s.skateSession&&!s.film?.lesson&&['free','shift','end'].includes(s.film?.scene)&&s.trialIndex===null&&
    !s.pizzaTarget&&!s.courierTarget&&!s.voyage.active&&!s.voyage.slalom.selected&&!s.city.job&&!s.activities.active&&
    !s.careers.active&&!s.journeys.active&&!s.profession?.active&&!s.coast.active;
}
function pos(p,n){
  const [u,v]=courses[p.key][n];
  return {x:p.cx*60+u,z:p.cz*60+v};
}
export function parkGoal(s){
  const r=s.parkRound;
  if(r?.p.mode!=='run')return null;
  const p=r.p;
  return {...pos(p,r.index),id:p.id+'-'+r.index,name:p.name,label:'Durch den Kreis laufen',progress:(r.index+1)+'/'+courses[p.key].length};
}
function gauge(s,r){
  const p=r.p;
  if(p.mode==='tilt')return {meter:r.level,target:.5,tolerance:p.key==='sail'?.15:.19};
  const target=[.32,.68,.45,.74,.22][(r.index+p.n)%5];
  const phase=(s.time-r.at)*(.95+r.index*.07+(p.n%3)*.14);
  return {meter:.5-.5*Math.cos(phase*2.65),target,tolerance:r.index<2?.17:.125};
}
function nextCue(r){
  const {p,index,series,round}=r;
  if(p.mode==='notes')return series.slice(0,round+3).map(v=>symbol(p,v)).join('  ·  ');
  if(p.mode==='sort')return inventory[p.key][1+index%4][series[index]];
  return hands[series[index]];
}
export function parkCue(s){
  const r=s.parkRound;
  if(!r)return null;
  const {p,index,round}=r, left=Math.max(0,Math.ceil(r.until-s.time));
  const ok=r.last!=null&&s.time-r.last<.43;
  let cue='',detail='';
  switch(p.mode){
    case 'run': cue=(index+1)+' / '+courses[p.key].length+' · Zum nächsten Kreis';break;
    case 'precision':cue=ok?(r.good?'Treffer!':'Vorbei'):'Im grünen Feld drücken';detail=index+'/4';break;
    case 'tilt':cue=r.level>.63?'Nach links':r.level<.37?'Nach rechts':'Im Gleichgewicht';detail=r.held.toFixed(1)+' / 5 s';break;
    case 'notes':
      cue=r.show>s.time?nextCue(r):'Nachspielen  '+Array.from({length:round+3},(_,j)=>j<index?'●':'○').join(' ');
      detail='Folge '+(round+1)+'/3';break;
    case 'sort':case 'box':
      cue=nextCue(r);detail=index+'/8 · '+(3-r.faults)+' Versuche';break;
  }
  return {title:p.name+' · '+left+' s',cue,detail,miss:ok&&!r.good};
}
export function parkActionOffer(s){
  const r=s.parkRound;
  if(!r){
    if(s.x> -440||s.z>420||s.time<s.parkRest||!eligible(s))return null;
    const p=parkByBlock.get(Math.floor(s.x/60)+'/'+Math.floor(s.z/60));
    if(!p||distance(s,p)>3.45)return null;
    const fee=s.voyage.league.best[p.id]?Math.round(p.fee*.6):p.fee;
    return {id:p.id,label:p.name,detail:'Parkliga · $'+fee+' · '+p.limit+' s',x:p.x,z:p.z};
  }
  const p=r.p,prefix='round:'+p.key+':';
  const quit={id:prefix+'quit',label:'Runde beenden',detail:'Ohne Preisgeld'};
  if(p.mode==='run')return quit;
  const pos={x:p.x,z:p.z};
  const cooldown=r.last!=null&&s.time-r.last<(p.key==='basket'?.94:.23);
  if(p.mode==='precision'){
    const label=p.key==='basket'?'Werfen':p.key==='cast'?'Einholen':'Ventil schliessen';
    return {...pos,id:prefix+'0',label,...gauge(s,r),disabled:cooldown,alternate:quit};
  }
  const names=p.mode==='notes'?hands.map((_,i)=>symbol(p,i)):p.mode==='sort'?inventory[p.key][0]:hands;
  const disabled=!!(cooldown||r.show>s.time);
  return {...pos,id:prefix+'0',label:names[0],disabled,alternate:{id:prefix+'1',label:names[1],disabled},
    ...(p.mode==='tilt'?gauge(s,r):{}),more:[quit]};
}
function finish(s,won){
  const {p,at}=s.parkRound;
  s.parkRound=null;
  s.parkRest=s.time+.65;
  if(!won){notice(s,p.name+' · Runde beendet. Gleich nochmals?');return;}
  const book=s.voyage.league,old=book.best[p.id],score=Math.max(.31,Math.round((s.time-at)*100)/100);
  const count=Object.keys(book.best).length;
  const record=!old||score<old;
  const before=rankByWins(count),after=rankByWins(count+Number(!old));
  const bonus=after>before?after*50:0;
  if(record)book.best[p.id]=score;
  const pay=(old?Math.round(p.fee*.6):p.fee)+bonus;
  s.money+=pay;
  s.saveDue=true;
  if(p.key!=='basket')s.gesture={pose:'cheer',at:s.time,duration:1.3};
  notice(s,(record?'Bestzeit! ':'')+score+' s · +$'+pay+' · '+Object.keys(book.best).length+'/16 Parks');
  if(bonus && s.voyage.foundCase)voice(s,'Neue Farbe für Komet! '+suitNames[after]+' findest du im Handy unter Lichtbrück und Komet.');
  festivalTask(s,p.n,'win');
}
export function playPark(s,id){
  const offer=parkActionOffer(s);
  if(!offer)return false;
  if(!s.parkRound){
    const p=byId.get(id);
    if(!p||offer.id!==id||s.time<s.parkRest)return false;
    s.city.queued='';
    s.parkRound={p,at:s.time,until:s.time+p.limit,series:bits(p,s.day),level:.48,held:0,round:0,index:0,faults:0,
      show:p.mode==='notes'?s.time+3.15:0};
    s.journal.waypoint=null;
    const aim=p.mode==='run'?pos(p,0):{x:p.x,z:p.z+2.4};
    s.heading=Math.atan2(aim.x-s.x,aim.z-s.z);
    s.speed=0;
    voice(s,p.hint);
    return true;
  }
  const r=s.parkRound,p=r.p;
  if(id==='round:'+p.key+':quit'){finish(s,false);return true;}
  if(offer.disabled||!eligible(s)||s.time>=r.until||id!==offer.id&&id!==offer.alternate?.id)return false;
  const b=id.endsWith(':1')?1:0;
  r.last=s.time;
  r.good=true;
  s.heading=Math.atan2(p.x-s.x,p.z+2.4-s.z);
  const gesture=pose=>{s.gesture={pose,at:s.time,duration:pose==='punch'?.32:.7};};
  switch(p.mode){
    case 'precision':{
      const {meter,target,tolerance}=gauge(s,r);
      r.good=Math.abs(meter-target)<=tolerance;
      gesture(p.key==='basket'?'freeThrow':p.key==='cast'?'fishing':'repair');
      if(p.key==='basket'){
        const side=r.good?0:Math.sign(meter-target);
        s.parkShot={x:s.x,z:s.z,heading:s.heading,at:s.time,toX:p.x+side*.94,toZ:p.z+1.95,hit:r.good};
      }
      if(r.good&&++r.index===4)finish(s,true);
      break;
    }
    case 'tilt':r.level=Math.max(0,Math.min(1,r.level+(b?.139:-.139)));gesture('wind');break;
    case 'notes':
      gesture('clap');
      if(r.series[r.index]===b){
        if(++r.index===r.round+3){
          if(++r.round===3)finish(s,true);
          else {r.index=0;r.show=s.time+2.9;}
        }
      }else{r.good=false;r.index=0;r.show=s.time+2.5;}
      break;
    case 'box':case 'sort':
      gesture(p.mode==='box'?(b?'crossRight':'jabLeft'):'handover');
      if(r.series[r.index]===b){if(++r.index===8)finish(s,true);}
      else {r.good=false;if(++r.faults===3)finish(s,false);}
      break;
  }
  return true;
}

// A repeatable flight under constant gravity. Release follows the two-hand
// set shot, with a short drop through the open rim on a hit.
export function parkBall(s){
  const shot=s.parkShot;
  if(!shot||s.interior||s.time<shot.at||s.time-shot.at>1.08)return null;
  const t=Math.max(0,(s.time-shot.at-.2)/.67);
  const x=shot.x+.48*Math.sin(shot.heading),z=shot.z+.48*Math.cos(shot.heading);
  const u=shot.hit?Math.min(t,1):t;
  return {x:x+(shot.toX-x)*u,z:z+(shot.toZ-z)*u,y:1.74+3.73*t*(1-t)-Math.max(0,.2-s.time+shot.at)*1.32,turn:t*430};
}
export function stepPark(s,dt){
  const r=s.parkRound;
  if(!r)return;
  const p=r.p;
  if(!eligible(s)||s.time>=r.until||distance(p,s)>(p.mode==='run'?31:4.25)){finish(s,false);return;}
  if(p.mode==='run'&&distance(s,pos(p,r.index))<2.55){
    r.last=s.time;r.good=true;
    if(++r.index===courses[p.key].length)finish(s,true);
    else s.parkPoint=s.time;
  }else if(p.mode==='tilt'){
    const t=s.time-r.at;
    r.level+=dt*(.31*Math.sin(1.65*t)+.15*Math.cos(.85*t+p.n)+.046);
    r.level=Math.max(0,Math.min(1,r.level));
    if(Math.abs(r.level-.5)<=gauge(s,r).tolerance)r.held+=dt;
    if(r.held>=5)finish(s,true);
  }
}
