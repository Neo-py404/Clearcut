// Deterministic close combat. Body positions use the same metres as the stage.
// A strike commits to its direction before contact. A sidestep can actually miss it.
const clamp=(x,min,max)=>Math.max(min,Math.min(max,x));
const roles={
  street:{hp:80,range:1.28,speed:1.8,pattern:['jab','hook','kick','jab','kick']},
  police:{hp:98,range:1.43,speed:2.1,pattern:['kick','jab','hook','jab','jab']},
  prison:{hp:116,range:1.36,speed:1.95,pattern:['hook','kick','hook','jab','hook']}
};
const levels={
  easy:{hp:-14,power:.78,tempo:1.22,gap:.66},
  normal:{hp:0,power:1,tempo:1,gap:.45},
  hard:{hp:18,power:1.16,tempo:.86,gap:.31}
};
const moves={
  jab:   {wind:.12,tell:.52,recovery:.25,reach:1.33,step:.29,cost:10,power:10},
  cross: {wind:.13,recovery:.27,reach:1.43,step:.35,cost:11,power:13},
  hook:  {wind:.27,tell:.75,recovery:.46,reach:1.44,step:.42,cost:26,power:19},
  kick:  {wind:.26,tell:.68,recovery:.46,reach:1.73,step:.31,cost:24,power:17},
  sweep: {wind:.3,recovery:.49,reach:1.81,step:.44,cost:30,power:26}
};
const body=(x,hp)=>({x,z:0,hp,max:hp,move:'',age:0,wind:0,duration:0,
  stagger:0,guard:false,guardTime:0,velocity:0,stride:0,walking:0,chain:0,chainTime:0,
  dx:-Math.sign(x),dz:0});
const styles={
  pressure:{speed:2.17,range:1.21,pattern:['jab','jab','kick','hook']},
  heavy:{hp:94,speed:1.66,pattern:['hook','jab','kick','hook']},
  quick:{hp:74,speed:2.33,range:1.4,pattern:['kick','jab','jab','hook']},
  patient:{hp:88,speed:1.61,range:1.39,pattern:['jab','kick','hook','kick']}
};
export function createDuel({kind,difficulty,style,opponent,rating}={}){
  const role=kind==='street'&&styles[style]?{...roles.street,...styles[style]}:roles[kind]||roles.street;
  const level=levels[difficulty]||levels.normal;
  const closeCounter=kind==='police'&&rating==='brutal'&&opponent?.kind==='police'&&
    ['patrol-officer','patrol-partner'].includes(opponent.id)&&opponent.adult===true&&!opponent.protected&&!opponent.family&&
    !opponent.responder&&!opponent.teacher&&!opponent.storyActor&&!opponent.animal;
  return {role,level,closeCounter,hero:body(-1.18,100),rival:body(1.18,role.hp+level.hp),
    time:0,lag:0,freeze:0,energy:100,charge:0,counter:0,guardLock:0,
    queued:null,events:[],turn:0,delay:.98,defend:0,resolve:0,fall:0,outcome:null,
    focusAt:0,focusUntil:0};
}
export function queueDuel(s,key){
  if(s.outcome)return;
  if(s.grip){
    // One decision per press. A touch that initiated the hold cannot
    // complete it, and an intentional sidestep cancels it without damage.
    if(key==='dodge')s.grip.escape=true;
    if(key==='grip'&&s.grip.age>=.24)s.grip.press=s.grip.age;
    return;
  }
  if(key==='grip'){
    if(gripCue(s))s.queued={key,until:s.time+s.counter};
    return;
  }
  if(!['jab','hook','kick','dodge'].includes(key))return;
  // Two quick finger taps can land on the same animation frame. Keep
  // deliberate follow-ups through recovery, never a queue of held attacks.
  const pending=s.queued;
  if(pending?.key==='jab' && pending.until>=s.time && (key==='jab'||key==='kick')){
    const follow=pending.follow??=[];
    if(follow.length<2 && follow.at(-1)!=='kick')follow.push(key);
    return;
  }
  const recovery=s.hero.move?s.hero.duration-s.hero.age:0;
  s.queued={key,until:s.time+Math.max(.195,recovery+.075)};
}
// Slow only the interactive dodge. Presentation can disable the camera
// push independently, without shrinking the time available to counter.
export function duelFocus(s){
  if(s.grip)return clamp(s.grip.age/.15,0,1);
  if(s.outcome||s.time>=s.focusUntil)return 0;
  return clamp(Math.min((s.time-s.focusAt)/.055,(s.focusUntil-s.time)/.14),0,1);
}
export function duelPace(s){
  if(s.grip)return .69;
  if(s.time<s.focusUntil&&!s.outcome)return 1-.61*duelFocus(s);
  if(!s.outcome && s.rival.move && s.rival.age<s.rival.wind)
    return s.level===levels.easy?.69:s.level===levels.normal?.83:1;
  return 1;
}
export function duelResult(s){
  const outcome={won:s.outcome==='won',fled:!s.outcome,damage:100-s.hero.hp};
  if(s.finisher&&outcome.won&&s.closeCounter)outcome.finisher='grip';
  return outcome;
}
// A short optional opening rewards a well-timed block or dodge. No
// animation chooses a move or resolves an exchange on the player's behalf.
export function gripCue(s){
  if(!s.closeCounter||s.outcome)return null;
  const finish=s.rival.hp<=Math.ceil(.54*s.rival.max);
  const g=s.grip;
  if(g){
    const ready=g.age>=g.start&&g.age<=g.end;
    return {phase:ready?'strike':'hold',finish,fill:ready?(g.end-g.age)/(g.end-g.start):g.age/g.start};
  }
  if(!s.counter||s.hero.stagger||s.hero.move&&s.hero.move!=='dodge'||
      Math.hypot(s.rival.x-s.hero.x,s.rival.z-s.hero.z)>2.67)return null;
  return {phase:'open',finish,fill:clamp(s.counter/.91,0,1)};
}
function grasp(s){
  if(!gripCue(s))return;
  const a=s.hero,b=s.rival;
  stop(a);stop(b);
  a.guard=b.guard=false;
  a.velocity=b.velocity=a.walking=b.walking=0;
  a.stagger=b.stagger=a.chain=b.chain=0;
  s.focusUntil=s.defend=s.counter=s.resolve=0;
  s.grip={age:0,start:.454,end:.454+.58*s.level.tempo,
    ax:a.x,az:a.z,bx:b.x,bz:b.z,mid:clamp((a.x+b.x)/2,-3.07,3.07)};
  s.events.push({type:'grab'});
}
function resolveGrip(s,dt){
  const {hero:a,rival:b,grip:g}=s;
  g.age+=dt;
  const t=clamp(g.age/.34,0,1),weight=t*t*(3-2*t);
  a.x=g.ax+(g.mid-.493-g.ax)*weight;
  b.x=g.bx+(g.mid+.493-g.bx)*weight;
  a.z=g.az+(g.bz-g.az)*.5*weight;
  b.z=g.bz+(g.az-g.bz)*.5*weight;
  if(g.press==null&&!g.escape&&g.age<=g.end)return;
  const timed=!g.escape&&g.press>=g.start&&g.press<=g.end;
  s.grip=null;
  s.delay=.59;
  a.velocity=timed?-.92:-3.6;
  if(!timed){
    if(!g.escape)interrupt(a,.31);
    s.events.push({type:'release',escaped:!!g.escape});
    return;
  }
  const damage=b.hp<=Math.ceil(.54*b.max)?b.hp:Math.ceil(.5*b.max);
  b.hp-=damage;
  b.velocity=3.93;
  interrupt(b,.55);
  s.breakAt=s.time;
  s.freeze=.109;
  s.events.push({type:'hit',hero:true,move:'grip',damage,counter:true,chain:1});
  if(!b.hp){
    s.finisher=true;
    s.outcome='won';
    s.queued=null;
  }
}
export function warning(s){
  const r=s.rival;
  return r.move&&r.age<r.wind?{move:r.move,left:r.wind-r.age,ratio:r.age/r.wind}:null;
}
function stop(a){
  a.move='';a.age=a.duration=a.wind=0;
}
function commit(a,b,move,tempo=0){
  const spec=moves[move],distance=Math.hypot(b.x-a.x,b.z-a.z);
  a.dx=(b.x-a.x)/distance;a.dz=(b.z-a.z)/distance;
  a.move=move;a.age=0;a.guard=false;
  a.wind=tempo?spec.tell*tempo:spec.wind;
  a.duration=a.wind+spec.recovery+(tempo?.18:0);
}
function walk(a,x,z,dt){
  a.x+=x*dt;a.z+=z*dt;
  a.walking=Math.min(1,Math.hypot(x,z));
  a.stride+=Math.hypot(x,z)*dt*5;
}
function heroControl(s,input,dt){
  const {hero:a,rival:b}=s;
  if(s.queued?.until<s.time)s.queued=null;
  if(a.stagger||a.move)return;
  let x=input.x||0,z=input.z||0;
  const length=Math.max(1,Math.hypot(x,z));
  x/=length;z/=length;
  const key=s.queued?.key;
  if(key){
    const follow=s.queued.follow;
    s.queued=null;
    if(key==='grip'){grasp(s);return;}
    const move=key==='jab'&&a.chain===1?'cross':key==='kick'&&a.chain>=2?'sweep':key;
    const cost=key==='dodge'?15:moves[move].cost;
    if(s.energy>=cost){
      s.energy-=cost;s.charge=.35;
      if(key==='dodge'){
        a.move='dodge';a.duration=.46;a.guard=false;a.age=0;
        a.dx=x||z?x:-.46;a.dz=x||z?z:0;
        const left=warning(s)?.left;
        if(left && (s.level!==levels.hard||left<=.32)) {
          // The dodge covers the incoming fist, even if the player
          // reacts immediately to the telegraph on a small touch screen.
          a.duration+=Math.max(0,left-.24);
          s.focusAt=s.time;
          s.focusUntil=s.time+Math.max(left+.29,a.duration+.075);
          s.events.push({type:'focus'});
        }
      }else{
        commit(a,b,move);
        if(follow?.length)s.queued={key:follow.shift(),follow,until:s.time+a.duration+.09};
        s.events.push({type:'swing',move});
      }
      return;
    }
    s.events.push({type:'tired'});
  }
  if(input.guard&&!s.guardLock){
    if(!a.guard)a.guardTime=0;
    a.guard=true;a.guardTime+=dt;
  }else a.guard=false;
  const velocity=a.guard?1.36:3.05;
  walk(a,x*velocity,z*velocity,dt);
}
function rivalControl(s,dt){
  const {hero:a,rival:b,role,level}=s;
  if(b.stagger||b.move)return;
  const d=Math.hypot(a.x-b.x,a.z-b.z);
  b.guard=s.defend>0&&s.resolve<3;
  if(!b.guard&&!s.delay&&d<=role.range+.17){
    const move=role.pattern[s.turn++%role.pattern.length];
    commit(b,a,move,level.tempo);
    s.events.push({type:'tell',move});
    s.delay=b.duration+level.gap;
    return;
  }
  const speed=d>role.range+.04?role.speed:d<role.range-.15&&b.guard?-.85:0;
  walk(b,(a.x-b.x)*speed/d,(a.z-b.z)*speed/d,dt);
}
function interrupt(a,seconds){
  stop(a);a.stagger=seconds;a.guard=false;a.chain=0;
}
function contact(s,a,b){
  const hero=a===s.hero,move=a.move,spec=moves[move];
  if(!hero)s.resolve=0;
  const x=b.x-a.x,z=b.z-a.z;
  const misses=Math.hypot(x,z)>spec.reach+.025||Math.abs(a.dx*z-a.dz*x)>.56;
  const evaded=b.move==='dodge'&&b.age<b.duration-.12;
  if(misses||evaded){
    if(!hero&&(evaded||b.move==='dodge'||Math.abs(z)>.6)){
      s.counter=b.move==='dodge'?Math.max(.68,b.duration-b.age+.39):.68;
      if(s.closeCounter&&evaded)s.counter=Math.max(s.counter,.99);
      s.events.push({type:'dodge',hero:true});
    }else s.events.push({type:'miss',hero});
    a.chain=0;
    return;
  }
  if(!hero&&b.guard&&b.guardTime<.19){
    interrupt(a,.72);s.counter=.85;
    s.energy=Math.min(100,s.energy+18);
    s.events.push({type:'parry',hero:true,move});s.freeze=.065;
    return;
  }
  const heavy=['hook','sweep','kick'].includes(move);
  const counter=hero&&s.counter>0;
  const broken=b.guard&&(move==='hook'||counter||move==='sweep');
  if(b.guard&&!broken){
    a.chain=0;
    if(!hero){
      s.energy=Math.max(0,s.energy-(heavy?21:12));s.charge=.32;
      if(!s.energy){s.guardLock=.65;interrupt(b,.35);}
    }
    b.velocity=hero?1.7:-1.7;
    s.events.push({type:'block',hero,move});s.freeze=.044;
    return;
  }
  const damage=Math.round(spec.power*(hero?1:s.level.power)*(counter?1.6:broken?.72:1));
  b.hp=Math.max(0,b.hp-damage);
  a.chain++;a.chainTime=.86;
  if(hero){
    s.counter=0;
    // After two consecutive hits the rival covers up. A hook or a chained
    // kick can still break through, but repeated jabs stop working.
    s.resolve++;
    s.defend=s.resolve===2?.77:0;
    s.delay=s.resolve>=3?0:Math.max(s.delay,.3);
  }else{
    s.counter=0;
    s.queued=null;
    if(broken)s.guardLock=.38;
  }
  // After the third interruption the opponent commits to a return strike.
  // It still costs HP and can be parried, sidestepped or ended by a knockout.
  if(!hero||s.resolve<=3||!b.hp){
    interrupt(b,heavy?.33:.21);
    b.velocity=(hero?1:-1)*(heavy?4.5:2.7);
  }
  s.events.push({type:'hit',hero,move,damage,counter,broken,chain:a.chain});
  s.freeze=heavy?.086:.054;
  if(!b.hp){
    s.outcome=hero?'won':'lost';s.freeze=.13;s.queued=null;
  }
}
function animate(s,a,b,dt){
  a.walking=0;
  a.stagger=Math.max(0,a.stagger-dt);
  a.x+=a.velocity*dt;a.velocity*=Math.exp(-10*dt);
  a.chainTime=Math.max(0,a.chainTime-dt);
  if(!a.chainTime)a.chain=0;
  if(!a.move)return;
  a.age+=dt;
  if(a.move==='dodge'){
    const velocity=Math.max(0,1-a.age/.33)*6.5;
    walk(a,a.dx*velocity,a.dz*velocity,dt);
  }else if(a.age<=a.wind){
    const step=Math.min(a.wind,.17);
    if(a.age>a.wind-step&&Math.hypot(a.x-b.x,a.z-b.z)>1.07){
      const velocity=moves[a.move].step/step;
      a.x+=a.dx*velocity*dt;a.z+=a.dz*velocity*dt;
    }
  }else if(a.age-dt<=a.wind)contact(s,a,b);
  if(a.age>=a.duration)stop(a);
}
function bounds(a,b){
  a.z=clamp(a.z,-1.6,1.6);b.z=clamp(b.z,-1.6,1.6);
  a.x=clamp(a.x,-3.6,3.6);b.x=clamp(b.x,-3.6,3.6);
  // Keep a readable screen side even when the fighters sidestep one another.
  const width=Math.max(.57,Math.sqrt(Math.max(0,.94**2-(b.z-a.z)**2)));
  if(b.x-a.x<width){
    a.x=clamp((a.x+b.x-width)*.5,-3.6,3.6-width);b.x=a.x+width;
  }
}
const tick=1/120;
function step(s,input){
  if(s.freeze>0){s.freeze-=tick;return;}
  const {hero:a,rival:b}=s;
  s.time+=tick;
  if(s.outcome){
    s.fall+=tick;
    const loser=a.hp?b:a;
    loser.x+=loser.velocity*tick;loser.velocity*=.94;
    return;
  }
  if(s.grip){resolveGrip(s,tick);return;}
  for(const k of ['charge','delay','counter','defend','guardLock'])s[k]=Math.max(0,s[k]-tick);
  if(!s.charge)s.energy=Math.min(100,s.energy+tick*(a.guard?7:18.5));
  // Resolve a defence pressed during the final visible warning before
  // advancing that blow across its contact frame. Consume the input once.
  const defend=!a.stagger&&!a.move && (input.guard||s.queued?.key==='dodge') &&
    b.move && b.age<b.wind && b.wind-b.age<=tick;
  if(defend)heroControl(s,input,tick);
  animate(s,a,b,tick);
  if(!s.outcome)animate(s,b,a,tick);
  if(s.outcome)return;
  bounds(a,b);
  if(!defend)heroControl(s,input,tick);
  if(!s.grip)rivalControl(s,tick);
  bounds(a,b);
}
export function advanceDuel(s,dt,input={}){
  s.events.length=0;
  s.lag+=clamp(dt,0,.1);
  while(s.lag>=tick){s.lag-=tick;step(s,input);}
  return s.events;
}
