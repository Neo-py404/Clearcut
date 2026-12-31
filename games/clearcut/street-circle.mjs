import { BLOCK, buildingFor, civicSites, districtFor, entranceFor, isRoad, places } from './map.mjs';
import { butcher, ranger } from './pinewood-sites.mjs';
import { lookout, lot, south, trolley } from './outer-islands.mjs';
import { metroStop } from './metro.mjs';
import { groundFits } from './habitat.mjs';
import { keepsDistance, officer } from './neighbours.mjs';
import { streetTopics } from './street-topics.mjs';

const regulars=new Set(['guest-ada','guest-pia','guest-ida']);
const square=(a,b)=>(a.x-b.x)**2+(a.z-b.z)**2;
const professions=[
  [/Musiker|Platten|DJ|Tontechniker/i,'music'],[/Zeichner|Illustrator|Buchbinder|Drucker/i,'artist'],
  [/Koch|Köchin|Konditor|Kaffee|Bäcker/i,'food'],[/Kurier|Post/i,'courier'],
  [/Gleis|Zugbegleiter|Pendlerin|Reisende/i,'rail']
];

export function localTopic(s,a,b) {
  const period=s.night||s.hour<6||s.hour>=21?'night':s.hour<10?'morning':
    s.hour>=17?'evening':s.hour>=11&&s.hour<14?'noon':'';
  const district=districtFor(Math.floor(a.x/BLOCK),Math.floor(a.z/BLOCK));
  const roles=(a.role||'')+' '+(b.role||'');
  const fav=regulars.has(a.id)&&a.partner===b.id?a.id.slice(6):'';
  const job=professions.find(([rule])=>rule.test(roles))?.[1];
  const recent=s.heardTopics||s.neighbours?.topics||[];
  const seed=(a.variant||0)*17+(b.variant||0)*23+(s.day||1)*5+Math.floor(s.time/19);
  const tags=[fav,s.weather==='rain'?'rain':'',a.subject,period,job,district,'any'];
  // Once the neighbourhood's own anecdotes have been told, let different
  // subjects take over. Rain, changes of shift and dusk unlock new lines.
  for (const tag of tags) {
    if(!tag)continue;
    const pool=streetTopics.filter(t=>t.tag===tag&&!recent.includes(t.id));
    if(pool.length)return pool[seed%pool.length];
  }
  const local=streetTopics.filter(t=>tags.includes(t.tag));
  return local.reduce((old,t)=>recent.indexOf(t.id)<recent.indexOf(old.id)?t:old);
}

export function occupied(s) {
  return !s.neighbours || s.film?.scene!=='free' || s.film?.talking || s.film?.keypad ||
    s.stars || s.customCast || s.interior || s.onRoof || s.inCar || s.onTrain || s.busRide ||
    s.ferry || s.seat || s.climb || s.swimming || s.jail || s.aiming || s.scoped ||
    s.arrest || s.emergency || s.defeat || s.knockedAt!=null || s.streetDuelRequest ||
    s.streetResistance || s.streetDuelCall || s.conflictUntil>s.time || s.storyClip ||
    s.moment?.held && s.time-s.moment.at<s.moment.shot.seconds ||
    s.rating==='brutal' && ['pistol','sniper','compact','mg','grenade'].includes(s.life?.item);
}

export function alarmed(s,a) {
  const t=s.time;
  return !a.visible || a.interior || a.pose==='down' || a.impact || a.counter || a.fleeUntil>t ||
    a.resistUntil>t || a.bumpUntil>t || a.followUpUntil>t || a.witnessed?.callUntil>t ||
    a.startledUntil>t || s.down?.[a.id]?.until>t;
}

function available(s,a) {
  return a.kind==='person' && a.adult && !a.family && !a.animal && !a.storyActor &&
    !a.responder && !a.protected && !a.vehicle && !a.seat && !a.crew && !a.dispute &&
    !a.commute && !a.meeting && !a.contractKind && !a.careerActor && !a.lichtHost &&
    !a.duty && !a.ridge && !a.stall && !a.unhoused && !a.teacher && !a.guard && !officer(a) &&
    (a.trip || a.axis!=null || /^walker-|^lane-/.test(a.id)) && square(s,a)<17*17 &&
    !(a.talkUntil>s.time || a.chatAgain>s.time) && !alarmed(s,a) && !isRoad(a.x,a.z) && !keepsDistance(s,a);
}

// Check only the best few candidates, never every frame. A railing or the
// far corner of a shop should not become a partner in a conversation.
export function sightClear(s,a,b) {
  const n=Math.ceil(Math.sqrt(square(a,b))/.73);
  for(let i=1;i<n;i++) {
    const k=i/n;
    if(!groundFits(s,a.x+(b.x-a.x)*k,a.z+(b.z-a.z)*k,.055,1.32))return false;
  }
  return true;
}

function findPair(s,people) {
  const nearby=people.filter(a=>available(s,a));
  const matches=[];
  for(let i=0;i<nearby.length;i++)for(let j=i+1;j<nearby.length;j++) {
    const a=nearby[i], b=nearby[j], gap=square(a,b), partners=a.partner===b.id;
    if(gap<1.08 || gap>(partners?12.25:7.84) || Math.abs(a.y-b.y)>.75 ||
       !partners && (a.partner || b.partner))continue;
    const x=(a.x+b.x)/2-s.x,z=(a.z+b.z)/2-s.z;
    const forward=x*Math.sin(s.heading)+z*Math.cos(s.heading);
    matches.push({a,b,score:x*x+z*z+(forward<-.4?90:0)+(partners?-24:0)});
  }
  matches.sort((m,n)=>m.score-n.score);
  for(const {a,b} of matches.slice(0,3)) {
    if(!sightClear(s,a,b) || !sightClear(s,s,a) || !sightClear(s,s,b))continue;
    return regulars.has(b.id)?[b,a]:[a,b];
  }
}

export function circleAt(s,a) {
  const c=s.pavement;
  return c && (c.a===a || c.b===a)?c:null;
}

export function leaveCircle(s) {
  const c=s.pavement;
  if(!c)return;
  c.a.chatAgain=c.b.chatAgain=s.time+32;
  if(c.speaker)c.speaker.speechLevel=0;
  s.pavement=null;
  s.nextCircleAt=s.time+3.8;
}

export function stepStreetChat(s,people,alarm=false) {
  const t=s.time,c=s.pavement;
  if(c) {
    if(alarm || occupied(s) || t<c.at || (!c.joined && t>c.until) || s.talkTarget && s.talkTarget!==c.joined ||
       !people.includes(c.a) || !people.includes(c.b) || alarmed(s,c.a) || alarmed(s,c.b) ||
       square(s,c.a)>19*19 || square(s,c.b)>19*19 || square(c.a,c.b)>16)return leaveCircle(s);
    if(t>=c.checkAt) {
      c.checkAt=t+.34;
      if(keepsDistance(s,c.a) || keepsDistance(s,c.b) ||
         !c.joined && (!sightClear(s,s,c.a)||!sightClear(s,s,c.b)))return leaveCircle(s);
    }
    if(!c.joined) {
      const first=t-c.at<c.turn;
      if(!first && c.speaker===c.a)c.a.speechLevel=0;
      c.speaker=first?c.a:c.b;
      c.line=first?c.topic.first:c.topic.second;
    }
    return;
  }
  if(t<s.nextCircleAt)return;
  s.nextCircleAt=t+.61;
  if(alarm || occupied(s) || s.talkTarget || Math.abs(s.speed)>4.5)return;
  const pair=findPair(s,people);
  if(!pair)return;
  const [a,b]=pair, topic=localTopic(s,a,b);
  const turn=Math.max(2.85,topic.first.length/13.5);
  s.heardTopics=[...(s.heardTopics||s.neighbours.topics||[]),topic.id].slice(-14);
  s.pavement={a,b,topic,at:t,turn,until:t+turn+Math.max(3.5,topic.second.length/12),
    checkAt:t+.34,speaker:a,line:topic.first,joined:null,answered:false};
}

export function poseInCircle(s,a,dt) {
  const c=circleAt(s,a);
  if(!c)return false;
  const other=c.joined?s:(c.a===a?c.b:c.a);
  const delta=Math.atan2(other.x-a.x,other.z-a.z)-a.heading;
  a.heading+=Math.atan2(Math.sin(delta),Math.cos(delta))*(1-Math.exp(-10*dt));
  const speaking=a===c.speaker;
  a.pose=speaking?'talk':'nod';
  if(speaking && !c.joined) {
    const beat=s.time-c.at;
    a.speechLevel=beat>.16 && (beat*2.1)%1<.8 ? .39+.32*Math.sin(beat*26):0;
  }
  return true;
}

export function joinCircle(s,a) {
  const c=circleAt(s,a);
  if(!c || c.joined || occupied(s) || alarmed(s,c.a) || alarmed(s,c.b) || square(s,a)>=16 ||
     keepsDistance(s,c.a) || keepsDistance(s,c.b))return null;
  c.joined=a;
  c.speaker.speechLevel=0;
  c.speaker=null;
  return c;
}

export function answerCircle(s,a,index) {
  const c=circleAt(s,a);
  if(c?.joined!==a || c.answered || (index!==0 && index!==1) || occupied(s) ||
     alarmed(s,c.a) || alarmed(s,c.b) || keepsDistance(s,c.a) || keepsDistance(s,c.b))return null;
  c.answered=true;
  c.speaker=a;
  c.answer=index;
  // Only the topics the player actually joined belong in the save. An
  // unheard conversation from a preloaded chunk is not a player choice.
  s.neighbours.topics=[...(s.neighbours.topics||[]).filter(id=>id!==c.topic.id),c.topic.id].slice(-14);
  return c.topic.options[index];
}

// Offer a destination only for answers that actually give directions.
// Reuse existing world pins and route logic. Accepting a tip is separate
// from listening, so a conversation cannot silently replace a mission.
const tips={
  cinema:'cinema',film:'cinema',projection:'cinema',bells:ranger.point,mast:ranger.point,
  wild:ranger.point,empty:ranger.point,coffee:'cafe',noon:'restaurant',evening:lookout,
  beach:'beach',shell:'beach',docks:trolley,flights:south.desk,hairpin:'lookout',
  train:'station',sails:'quay-office',welding:'harbor',honey:'garden',race:'gym',
  brakes:'garage',match:'arcade',island:lot,departure:south.desk
};
export function suggestedStop(c) {
  if(!c?.answered)return null;
  const id=c.topic.id;
  if(c.answer===1)return id==='wild'?butcher.point:null;
  if(id==='atlas'||id==='bandage')return entranceFor(buildingFor(civicSites[id==='atlas'?'museum':'hospital']));
  if(id==='tram')return metroStop('metro:air');
  const p=tips[id];
  return typeof p==='string'?places.find(a=>a.id===p):p||null;
}
export function markStop(s,a){
  const c=circleAt(s,a);
  if(!c || c.joined!==a || c.marked || !s.journal || occupied(s) || square(s,a)>=16 || keepsDistance(s,a))return false;
  const p=suggestedStop(c);
  if(!p)return false;
  c.marked=true;
  const {id,x,z,name}=p;
  s.journal.waypoint={id,x,z,name,label:name};
  s.events.push({type:'notification',text:name+' · Route markiert'});
  s.saveDue=true;
  return true;
}
