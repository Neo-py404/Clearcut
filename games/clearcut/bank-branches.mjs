// Public lobby addresses stay stable. The lift, apartments and street door
// remain usable, even in the middle of a job. No changes to Juri's bank.
export const branches=[
  {key:'mark',id:'b:3:-1:3',name:'Marktbank',district:'Marktviertel',sign:'MARKTBANK',
   job:'Doppelter Bon',game:'Bonrolle',collect:'Zweite Kasse',ticker:'Doppelter Bon',
   base:285,bonus:55,x:197,z:-52.5,drop:'Sitzbank am Markt',
   wall:0x759490,floor:0x375967,signal:0x86ffe1,trim:0xeeb76a,
   text:'Die Marktbank kassiert jede Miete doppelt. Stoppe die Bonrolle auf Gold und hol die zweite Kasse.'},
  {key:'bell',id:'b:licht:-13:-5:1',name:'Kupferbank',district:'Lichtbrück · Giesserei',sign:'KUPFERBANK',
   job:'Nachhall',game:'Glockenspiel',collect:'Kupferkoffer',ticker:'Kupferkoffer',
   base:510,bonus:95,x:-704,z:-313.4,drop:'Sitzbank bei der Giesserei',
   wall:0xa16654,floor:0x463349,signal:0xffb454,trim:0xf5854c,
   text:'Das Geld ist in Lichtbrück. Spiel an der Kupferbank die Glocken nach. Im Koffer steckt die nächste Spur.'},
  {key:'grid',id:'b:licht:-14:-2:0',name:'Polarbank',district:'Lichtbrück · Hochstadt',sign:'POLARBANK',
   job:'Letztes Licht',game:'Nachtfenster',collect:'Schwarzer Fonds',ticker:'Schwarzer Fonds',
   base:850,bonus:175,x:-799,z:-155.4,drop:'Sitzbank am Hochbahnpark',
   wall:0x455687,floor:0x24274c,signal:0xc5a2ff,trim:0x60dbfb,
   text:'Die Polarbank hütet den Rest der Mieten. Lass jedes Fenster leuchten. Dann räumen wir den Fonds leer.'}
];
const byBuilding=new Map(branches.map(b=>[b.id,b]));
export const branchAt=id=>byBuilding.get(id);
export const branchCalls=branches.map(b=>({id:'branch-'+b.key,branch:true,who:'Kira',name:b.job,text:b.text}));
const valid=(v,max)=>Number.isInteger(v)&&v>=0&&v<=max?v:0;
const atLobby=(s,b)=>s.interior===b.id&&s.unit==='lobby';
const gap=(s,t)=>Math.hypot(t.x-s.x,t.z-s.z);
const free=s=>s.rating==='brutal'&&s.film?.scene==='free'&&!s.film.lesson&&!s.jail&&!s.arrest&&
  !s.emergency&&!s.defeat&&!s.profession?.active&&!s.ferry&&!s.swing&&!s.downhill&&!s.parkRound&&
  !s.pizzaTarget&&!s.courierTarget&&!s.city?.job&&!s.activities?.active&&!s.journeys?.active&&
  !s.voyage?.active&&!s.walks?.active&&s.trialIndex==null&&!(s.careers?.active&&!s.careers.active.paused)&&
  !(s.coast?.active&&!s.coast.active.paused)&&!(s.nordglas?.stage>0&&s.nordglas.stage<6);
const info=(s,text)=>s.events.push({type:'notification',text});
function remember(s,text){
  s.journal.waypoint=null;
  s.saveDue=true;
  if(text)info(s,text);
}

export function loadBranches(record){
  if(!record)return;
  const done=valid(record.done,branches.length);
  const phase=done===branches.length?0:valid(record.phase,3);
  return {done,phase,misses:phase?valid(record.misses,9):0,tries:phase?valid(record.tries,999):0,
    reported:phase===3&&record.reported===true,reminders:valid(record.reminders,2)};
}
const fresh=()=>loadBranches({});
export const currentBranch=s=>s.rating==='brutal'?branches[s.branches?.done??0]:undefined;
const variants=new WeakMap();
export function branchVariant(room,s){
  if(!room.branch||!s.branches?.phase||room.branch!==currentBranch(s))return room;
  const n=s.branches.phase;
  if(!variants.has(room))variants.set(room,[]);
  const frames=variants.get(room);
  return frames[n]??={...room,branchPhase:n,version:room.version+'/branch/'+n};
}
export function nextBranch(s){
  if(!free(s)||!s.profession?.role||s.branches?.phase||s.stars||s.busRide||s.onTrain||s.onRoof||s.crossing)return '';
  return branchCalls[s.branches?.done??0]?.id||'';
}
export function branchRinging(s){
  if(!s.city.queued&&(s.time<s.city.next||s.branches?.reminders===2||s.customCast||s.handsetOpen||
    s.stationCallUntil>s.time||s.talkTarget||s.aiming||s.storyClip))return '';
  const id=nextBranch(s);
  return s.city.queued&&s.city.queued!==id?'':id;
}
export function branchRing(s){
  const r=s.branches??=fresh();
  r.reminders=Math.min(2,r.reminders+1);
  s.city.next=s.time+85;
}
export function branchStart(s,id){
  if(!id||id!==nextBranch(s))return false;
  const r=s.branches??=fresh();
  r.phase=1;
  s.city.queued='';
  remember(s,currentBranch(s).name+' · Zum Schalter');
  return true;
}
export function branchCancel(s){
  const r=s.branches;
  if(!r?.phase)return false;
  s.branches={...fresh(),done:r.done,reminders:2};
  s.city.next=s.time+50;
  remember(s,'Auftrag zurückgegeben · Rückruf im Handy');
  return true;
}
const consolePoint={x:-3.4,z:.35};
const strongbox={x:-3.4,z:4.64};
export function branchGoal(s,lookup){
  const b=currentBranch(s),r=s.branches;
  if(!r?.phase||!b||!free(s))return null;
  const base={branch:b.key,progress:r.phase+'/3',detail:b.name};
  if(r.phase<3){
    if(atLobby(s,b)){
      const point=r.phase===1?consolePoint:strongbox;
      const label=r.phase===1?b.game+' starten':b.collect+' nehmen';
      return {...base,...point,inside:true,action:'branch:'+r.phase,icon:r.phase===1?'signal':'bag',
        label,name:label,detail:r.phase===1?'Am Schalter':'Hinter dem Schalter · Leuchtring'};
    }
    const door=lookup(b.id)?.door;
    const closed=s.siteDamage?.closed?.[b.id];
    return door&&{...base,...door,id:b.id,label:b.name+(closed?' · Wiederaufbau':' · Zum Schalter'),name:b.name};
  }
  if(atLobby(s,b))return {...base,x:0,z:-5.55,inside:true,action:'exit-building',icon:'door',label:'Mit der Tasche raus',name:'Ausgang'};
  return {...base,x:b.x,z:b.z,name:b.drop,label:'Tasche abgeben',detail:b.drop};
}
export function branchAction(s){
  const b=currentBranch(s),r=s.branches;
  if(!r?.phase||!b||s.seat||s.inCar||s.climb||s.onRoof||s.onTrain||s.busRide||s.construction?.operating||!free(s))return null;
  if(r.phase===3?s.interior||s.swimming:!atLobby(s,b))return null;
  const target=branchGoal(s);
  if(!target||gap(s,target)>(r.phase===3?2.6:1.82))return null;
  return {...target,id:'branch:'+r.phase,siteIcon:target.icon||'cash',pinHeight:r.phase===2?2.23:1.64,
    detail:r.phase===3?'Kira · $'+branchReward(s):target.detail};
}
export function branchReward(s){
  const b=currentBranch(s);
  return b?b.base+(s.branches?.misses?0:b.bonus):0;
}
export function useBranch(s,id){
  const a=branchAction(s),r=s.branches;
  if(!a||a.id!==id||s.storyClip)return false;
  if(r.phase===1){
    s.speed=0;
    s.openPanel='signal';
    return true;
  }
  s.gesture={pose:'repair',at:s.time};
  if(r.phase===2){
    r.phase=3;
    remember(s,r.misses?'Alarm an der Tür · Raus mit der Tasche':'Tasche gesichert · Zum Ausgang');
    return true;
  }
  const b=currentBranch(s),money=branchReward(s);
  s.money+=money;
  s.branches={...fresh(),done:r.done+1};
  s.city.next=s.time+32;
  s.city.log.unshift(b.job+' · +$'+money);
  s.city.log.length=Math.min(s.city.log.length,18);
  remember(s,'+$'+money+' · '+b.job+' · '+s.branches.done+'/3');
  return true;
}
export function branchStep(s,alert){
  const r=s.branches;
  if(!r?.phase||s.rating!=='brutal')return;
  if(s.jail||s.emergency||s.defeat){
    if(r.phase>1){
      r.phase=1;
      r.reported=false;
      remember(s,'Tasche verloren · Am Schalter neu starten');
    }
    return;
  }
  if(r.phase===3&&!r.reported&&!s.interior&&currentBranch(s)){
    r.reported=true;
    if(r.misses)alert(s,Math.max(s.stars,1+r.done),29+6*r.done);
    s.saveDue=true;
  }
}

// All three puzzles run on the same pause-aware clock. The third is a
// reversible light board: one press flips a window and adjacent windows.
const shapes=[0b000001011,0b000010111,0b000100110,0b001011001,0b010111010,
  0b100110100,0b011001000,0b111010000,0b110100000];
function mix(n){
  n=Math.imul(n^n>>>16,0x21f0aaad);
  n=Math.imul(n^n>>>15,0x735a2d97);
  return (n^n>>>15)>>>0;
}
function pattern(seed,count,size){
  const deck=Array.from({length:size},(_,i)=>i);
  const out=[];
  while(out.length<count){
    if(!deck.length)deck.push(...Array.from({length:size},(_,i)=>i));
    const key=mix(seed+out.length)%deck.length;
    out.push(deck.splice(key,1)[0]);
  }
  return out;
}
export function openSignal(s){
  if(branchAction(s)?.id!=='branch:1')return null;
  const r=s.branches,seed=mix(r.tries+31*(s.day||1)+r.done*999);
  const grid=r.done===2;
  return {key:r.done,attempt:r.tries,seed,phase:'intro',age:0,round:0,index:0,
    pattern:[],limit:grid?9:3,mistakes:0,
    board:grid?pattern(seed,4+seed%2,9).reduce((mask,i)=>mask^shapes[i],511):0};
}
function showPattern(p){
  p.pattern=pattern(p.seed+97*p.round,3+p.round,4);
  p.age=p.index=0;
  p.phase='listen';
}
export function stepSignal(p,seconds){
  if(!['play','listen'].includes(p.phase))return;
  p.age+=Math.max(0,seconds);
  if(p.phase==='listen'&&p.age>=p.pattern.length*.76+.44){
    p.phase='play';
    p.age=0;
  }
}
export const bellNote=p=>p.phase==='listen'&&p.age%.76<.56?p.pattern[Math.floor(p.age/.76)]??-1:-1;
export const rollTarget=p=>[.23,.74,.39][p.index]??.5;
export const rollPosition=p=>.5-.474*Math.cos(p.age*(2.55+p.index*.48));
export const rollRoom=p=>.132-p.index*.016;
export function pressSignal(s,p,key){
  const r=s.branches;
  if(!p||!r||p.key!==r.done||p.attempt!==r.tries||branchAction(s)?.id!=='branch:1')return false;
  if(p.phase==='intro'&&key==='start'){
    if(p.key===1)showPattern(p);else p.phase='play';
    return 'start';
  }
  if(p.phase!=='play'||!Number.isInteger(key)||key<0||key>=[1,4,9][p.key])return false;
  let mistake=false,won=false;
  if(p.key===0){
    if(Math.abs(rollPosition(p)-rollTarget(p))<=rollRoom(p)){
      p.index++;
      p.age=0;
      won=p.index===3;
    }else mistake=true;
  }else if(p.key===1){
    if(key!==p.pattern[p.index]){
      mistake=true;
      showPattern(p);
    }else if(++p.index===p.pattern.length){
      won=++p.round===2;
      if(!won)showPattern(p);
    }
  }else{
    p.board^=shapes[key];
    won=p.board===511;
    if(++p.index>=p.limit&&!won)mistake=true;
  }
  if(mistake){
    r.misses=Math.min(9,r.misses+1);
    s.saveDue=true;
    if(++p.mistakes>=p.limit||p.key===2){
      r.tries=(r.tries+1)%1000;
      p.phase='lost';
      return 'lost';
    }
    return 'miss';
  }
  if(!won)return 'hit';
  p.phase='won';
  r.phase=2;
  remember(s,currentBranch(s).collect+' · Hinter dem Schalter');
  return 'won';
}
