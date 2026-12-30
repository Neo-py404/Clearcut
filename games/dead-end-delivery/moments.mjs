// Inserts run on simulation time. A few short, authored gestures keep their
// framing. Driving, aiming, timed escapes and ordinary speech stay interactive.
import { shots } from './moment-shots.mjs';
import { railShot } from './rail-incident.mjs';

const modes=new Set(['all','story','off']);
const essential=new Set(['Westkai','Trakt B','Zellenpost']);
const whileArrested=new Set(['cuffs-miss','last-link','evicted']);
const always=new Set([...whileArrested,'cuffs-out','unlock','snatch','shake-down','give-in','caught',
  'till-take','counter','close-call','swept','draw','summit','road-hit','loose-bars','booking','long-term']);
const duos=new Set(['duet','reply','shoulder']);
const broad=new Set(['fly','wide','rear','door','cab','wheel','saddle']);
const openAir=new Set(['vista','summit']);
const bankExits=new Set(['front-exit','alley']);
const departures=new Set([...bankExits,'home-lobby','westbound']);
const uninterrupted=new Set(['booking','loose-bars','long-term','cuffs-out','unseal','safe-home',
  'blind-side','snatch','shake-down','give-in','caught','till-take','food-theft','shot-call','summit','quiet-exit',
  'stand-aside','new-life','handover','lift','wardrobe','night-market','daybreak','counter','door-open']);
export function framing(s) {
  const m=s.moment;
  if(!m||m.manual||m.afterFilm||s.stillCuts||s.arrest||s.defeat||s.aiming&&!m.held||s.scoped||
    s.jumpAge||s.jail?.transition||s.jail?.equipped||s.storyClip||s.film?.keypad||s.film?.talking||
    s.handsetOpen||m.interior!==s.interior||m.unit!==s.unit||m.inCar!==s.inCar||
    s.time-m.at>=Math.min(m.shot.seconds,3.3))return false;
  // board() has transferred ownership already. Gate the controls until the
  // actor sits down, including the longer approach around the passenger side.
  if(s.inCar)return m.shot.id.startsWith('pull-')&&Math.abs(s.speed)<.45;
  return !!m.shot.grip||uninterrupted.has(m.shot.id)||!!m.tower;
}
const closeCrime=new Set(['snatch','shake-down','give-in','caught','till-take','food-theft','refusal','resist','draw','counter','close-call','swept']);
const rad=Math.PI/180;
const clamp=x=>Math.max(0,Math.min(1,x));
const ease=x=>clamp(x)**2*(3-2*clamp(x));
const mix=(a,b,f)=>a+(b-a)*f;
const point=a=>a&&Number.isFinite(a.x)&&Number.isFinite(a.z);
export function configureCuts(s,mode,reduced=false) {
  s.cutMode=modes.has(mode)?mode:'all';
  s.stillCuts=!!reduced;
  if(s.cutMode==='off')s.moment=null;
}

export function interruptCut(s,clear=false,source='',dx=0,dy=0) {
  const m=s?.moment;
  if(!m)return;
  if(source!=='skip'&&framing(s))return;
  if(clear){s.moment=null;return;}
  // Key repeats and a drifting stick are requests to move, not to skip.
  // Judge the actual stride in sampleCut, after collision and input handling.
  if(source==='motion'||s.defeat)return;
  if(source==='look'){
    m.panX=(m.panX||0)+dx;
    m.panY=(m.panY||0)+dy;
    if(Math.hypot(m.panX,m.panY)<16)return;
  }
  m.manual=true;
}

// Continuous play only. Both cameras use this same gesture clock. None of
// these compete with a target, move a collider or acquire the view.
export function bodyLanguage(s){
  if(s.stillCuts||s.aiming||s.scoped||s.arrest||s.defeat||s.inCar||s.jumpAge||s.seat||
    s.swimming||s.swing||s.ferry||s.climb||s.plunge||s.knockedAt!=null||s.handsetOpen||
    s.talkTarget||s.film?.talking||s.guardBite?.until>s.time||s.time-s.punchAt<.42||
    s.time-s.lastShot<.29||s.moment&&!s.moment.manual&&s.time-s.moment.at<s.moment.shot.seconds)return null;
  const c=s.collision;
  if(!s.interior&&c&&s.time>=c.at&&s.time-c.at<1.19){
    const bang=c.kind==='blast'||c.wreck;
    if((bang||Math.abs(c.speed)>8)&&Math.hypot(s.x-c.x,s.z-c.z)<(bang?13:7)){
      const side=((c.x-s.x)*Math.cos(s.heading)-(c.z-s.z)*Math.sin(s.heading))<0?-1:1;
      return {act:bang?'brace-ears':'shoulder-check',side,t:(s.time-c.at)/1.19};
    }
  }
  if(s.health>0&&s.health<=24){
    const t=(s.time%4.7)/2.31;
    if(t<1)return {act:'catch-breath',t};
  }else if(!s.interior&&s.weather==='rain'&&Math.abs(s.speed)<.25&&!s.stars&&!s.onTrain&&!s.busRide){
    const t=((s.time+11)%16.3)/1.49;
    if(t<1)return {act:'rain-sleeve',t};
  }
  return null;
}

// Only the next index in each short sequence survives a save. Do not
// serialise the live shot, controls, actor references or cooldowns.
const rotationKeys=['drivers','riders','forced-exit','hold-up','handover',
  'defeat','hunger','thirst','impact','ledge','checks','hooks','kicks','defence','recovery','wallets'];
export function loadRotations(data){
  const next={};
  for(const key of rotationKeys){
    const index=data?.[key];
    if(Number.isInteger(index)&&index>0&&index<4)next[key]=index;
  }
  return next;
}

// Rotate variants without consuming randomness used by city simulation.
export function cycle(s,group,variants,target,options) {
  const index=s.variants?.[group]||0;
  const shown=cut(s,variants[index%variants.length],target,options);
  if(shown)(s.variants??={})[group]=(index+1)%variants.length;
  return shown;
}

export function cut(s,id,target,options={}) {
  const source=shots[id];
  const shot=source&&options.doorRoute?{...source,seconds:Math.max(1.95,source.seconds)}:
    source&&options.tower?{...source,seconds:2.65,act:'shield'}:source;
  if(!shot||!Number.isFinite(s?.time)||s.cutMode==='off'||!point(s))return false;
  const critical=always.has(id)||id.startsWith('pull-')||id.startsWith('fatal-')||
    options.priority||!!s.defeat;
  const story=critical||essential.has(shot.chapter)||openAir.has(shot.lens)||options.story===true;
  if(s.cutMode==='story'&&!story)return false;
  if(s.arrest&&!whileArrested.has(id))return false;
  if(s.defeat&&!critical||s.storyClip&&!options.afterFilm)return false;
  const seen=s.cutHistory??=Object.create(null);
  if(!critical){
    // No piling up or stealing the view again every time a button is tapped.
    if(seen[id]!=null&&s.time-seen[id]<(story?5:22))return false;
    if(!story&&s.time-(s.lastCut??-100)<3.7)return false;
    if(s.moment?.priority&&s.time-s.moment.at<s.moment.shot.seconds)return false;
  }
  const partner=point(target)?target:null;
  const base=Number.isFinite(options.heading)?options.heading:partner&&
    Math.hypot(partner.x-s.x,partner.z-s.z)>.2?Math.atan2(partner.x-s.x,partner.z-s.z):s.heading||0;
  const at=s.time;
  const trigger={shot,at,x:s.seat?.x??s.x,z:s.seat?.z??s.z,heading:base,interior:s.interior,unit:s.unit,partner,priority:critical,
    afterFilm:!!(options.afterFilm&&s.storyClip),
    inCar:s.inCar,manual:!!s.stillCuts,side:options.side||1,start:options.start,vehicle:options.vehicle,door:options.door,
    doorRoute:options.doorRoute,tower:options.tower,
    held:partner&&closeCrime.has(id)?{x:partner.x,z:partner.z}:null};
  s.moment=trigger;
  seen[id]=at;
  s.lastCut=at;
  return true;
}

export function currentCut(s) {
  const m=s.moment;
  if(!m)return null;
  if(m.afterFilm){
    if(s.storyClip)return null;
    // A pause, a hidden tab or a held frame should never eat the first
    // gesture back in the apartment. Start the clock on the first sample.
    m.at=s.time;
    m.afterFilm=false;
  }
  const age=s.time-m.at;
  if(age<0||age>=m.shot.seconds||m.interior!==s.interior||m.unit!==s.unit||
    m.inCar!==s.inCar||s.arrest&&!whileArrested.has(m.shot.id)||s.storyClip||s.handsetOpen||
    s.scoped||s.plunge||s.onTrain||s.busRide||s.ferry||s.crossing||s.swing||s.downhill||s.doorPuzzle||
    s.aiming&&!m.held&&m.shot.id!=='supply'&&m.shot.id!=='train-brake'&&m.shot.chapter!=='Westkai'){
    s.moment=null;
    return null;
  }
  return m;
}

export function sampleCut(s,view='third') {
  const m=currentCut(s);
  if(!m)return null;
  const t=(s.time-m.at)/m.shot.seconds;
  const focus=m.partner;
  const x=m.held?.x??focus?.x??s.x,z=m.held?.z??focus?.z??s.z;
  const d=Math.hypot(s.x-x,s.z-z);
  const stride=Math.hypot((s.seat?.x??s.x)-m.x,(s.seat?.z??s.z)-m.z);
  const free=!s.arrest&&!s.defeat&&!s.jail?.transition&&s.knockedAt==null;
  const following=departures.has(m.shot.id)&&!m.manual;
  const release=following?Infinity:(m.manual||s.inCar)?0.45:1.45;
  const engaged=s.aiming&&!m.held && !s.film?.talking && m.shot.id!=='supply' && m.shot.id!=='train-brake';
  // Never blend a gesture into running or into a new manual action. A
  // camera-only preference still allows stationary characters to perform.
  if(engaged||stride>release&&free||
    s.film?.keypad||s.jumpAge>0||s.climb){
    s.moment=null;
    return null;
  }
  const blocked=m.manual;
  const focusPair=focus&&d<5.6;
  // Track a short step, never pin a walking actor to an old mark. The
  // approach to the street and garage drive-off follow the full departure.
  const moving=free&&stride>.45;
  const eyeLevel=!blocked&&view==='first'&&bankExits.has(m.shot.id);
  return {m,t,amount:ease(t*8)*ease((1-t)*4.2),x,z,d,focusPair,blocked,moving,eyeLevel,
    heroX:free?s.seat?.x??s.x:m.x,heroZ:free?s.seat?.z??s.z:m.z};
}

// [opening distance, closing distance, opening height, closing height,
//  opening point of interest, closing point of interest, vertical FOV]
const frames={
  tight:[2.14,1.94,1.49,1.53,1.25,1.27,52],
  duet:[3.68,3.21,1.59,1.78,1.18,1.28,46], reply:[2.73,2.38,1.64,1.61,1.39,1.43,42],
  close:[2.56,2.23,1.31,1.59,1.39,1.42,41], hands:[2.42,2.17,1.51,1.18,1.19,1.23,43],
  notice:[3.06,2.64,1.44,1.31,1.3,1.32,45],
  shoulder:[2.64,2.35,1.68,1.56,1.37,1.25,48], profile:[3.35,2.53,1.24,1.45,.93,1.09,48],
  detail:[3.15,2.83,1.88,1.58,1.16,1.22,46], chase:[3.64,4.64,1.32,2.07,1.08,.98,51],
  pull:[2.31,4.64,1.33,2.17,1.32,1.05,48], rise:[3.4,5.5,.92,3.94,1.03,1.18,45],
  low:[3.11,2.68,.48,.96,.93,1.12,47], reveal:[3.26,6.15,1.28,3.88,1.24,1.3,52],
  foot:[2.39,2.94,.33,.9,.48,.84,43], tilt:[2.55,2.66,.54,1.81,.46,1.29,43],
  door:[4.91,4.75,1.95,1.53,1.05,1.08,50], wheel:[4.73,5.26,.79,1.56,.96,1.12,52],
  saddle:[3.82,4.13,1.06,1.72,1.1,1.21,49], cab:[6.36,5.41,2.61,1.81,1.41,1.15,50],
  wide:[5.67,7.62,1.22,3.06,.97,.93,50], fly:[8.68,12.55,2.56,6.33,1.81,1.22,51],
  rear:[7.39,5.4,2.67,1.44,.97,.75,51], vista:[3.28,6.84,1.31,3.62,1.37,1.53,51],
  toss:[3.01,3.76,1.69,2.13,1.36,1.09,52],
  paws:[2.98,2.64,.87,.66,.91,.87,45],
  collapse:[2.85,3.56,1.36,.76,1.17,.34,44], crash:[4.2,5.3,1.79,3.86,.81,.28,46],
  drop:[4.3,2.77,6.3,3.15,.66,.18,43], kneel:[3.25,3.72,1.34,1.91,1.13,.32,44]
};

// Cut on the glance from the compass to a crane above the cableway.
// The reverse shot starts above the terminal and clears the snow shelf.
function summitView(m,t,y,portrait){
  if(t<.32){
    const v=ease(t/.35),a=m.heading+.54-.42*v,r=2.49-.39*v+portrait;
    return {eye:[m.x+Math.sin(a)*r,y+1.16+.46*v,m.z+Math.cos(a)*r],
      aim:[m.x,y+1.26+.18*v,m.z],fov:46+portrait*9};
  }
  const lift=ease((t-.32)/.58), glide=ease((t-.23)/.83);
  const heading=m.heading, dx=Math.sin(heading), dz=Math.cos(heading);
  const across=mix(-5.7,5.1,glide), along=mix(1,35,glide);
  const height=14.6+lift*11;
  const eye=[m.x+dx*along+dz*across,y+height,m.z+dz*along-dx*across];
  const angle=heading-.14*(1-lift)+.19*glide;
  const aim=[eye[0]+Math.sin(angle)*48,eye[1]-mix(29,20.1,lift),eye[2]+Math.cos(angle)*48];
  return {eye,aim,fov:56-lift*6+portrait*9};
}
export function lensFor(frame,y,portrait=0,turn=0) {
  const {m,t,focusPair,x,z,d}=frame,{shot}=m;
  if(shot.lens==='summit')return summitView(m,t,y,portrait);
  const lens=shot.lens,plan=frames[lens];
  const v=ease(.07+.89*t),heroX=frame.heroX??m.x,heroZ=frame.heroZ??m.z;
  if(shot.id==='spotter'){
    // Tight three-quarter view on Milo's phone side. Stay this side of
    // the counter even when the call is made right next to Juri.
    const angle=m.heading+turn+mix(shot.start,shot.end,v)*rad;
    const r=1.68+.38*portrait-.15*v;
    return {eye:[heroX+Math.sin(angle)*r,y+1.81-.08*v,heroZ+Math.cos(angle)*r],
      aim:[heroX+.11*Math.cos(m.heading),y+1.43,heroZ-.11*Math.sin(m.heading)],fov:41+portrait*11};
  }
  if(point(m.door)&&point(m.start)&&point(m.vehicle)){
    const sx=Math.cos(m.heading)*m.side,sz=-Math.sin(m.heading)*m.side;
    const approach=(m.start.x-m.vehicle.x)*sx+(m.start.z-m.vehicle.z)*sz;
    const across=approach<-.35;
    const follow=ease(t*.93);
    const doorLean=Math.min(1.23,Math.max(0,(x-m.door.x)*sx+(z-m.door.z)*sz))*follow;
    const runner=m.doorRoute?doorRoutePoint(m.doorRoute,t/.46):m.start;
    const startWeight=across?(m.doorRoute?.43*(1-ease((t-.28)/.28)):.21*(1-follow)):0;
    const cx=mix(m.door.x+sx*doorLean,runner.x,startWeight);
    const cz=mix(m.door.z+sz*doorLean,runner.z,startWeight);
    // The moving eye looks directly into the opening door. On the far
    // side, lift the first framing enough to show both sides of the roof.
    const arc=across?mix(104,79,v):mix(shot.start,shot.end,v);
    const angle=m.heading+Math.max(44*rad,Math.min(138*rad,arc*rad+turn*m.side))*m.side;
    const radius=mix(plan[0],plan[1],v)*(1+portrait*.41)+(across?.47+startWeight*1.67:0);
    const height=mix(plan[2],plan[3],v)+(across?1.61*(1-follow):0);
    return {
      eye:[cx+Math.sin(angle)*radius,y+height,cz+Math.cos(angle)*radius],
      aim:[cx,y+mix(plan[4],plan[5],v)+(across?.14*(1-follow):0),cz],
      fov:plan[6]+portrait*12
    };
  }
  const vehicle=broad.has(lens);
  const duo=focusPair&&(duos.has(lens)||shot.partner||lens==='detail')&&!vehicle;
  const pull=duo?(lens==='reply'?.81:lens==='shoulder'?.59:lens==='detail'?.33:.47):0;
  const heading=m.heading;
  const forward=lens==='hands'||lens==='notice'?.23:lens==='rear'?-1.84:openAir.has(lens)?v*v*1.76:
    lens==='toss'?Math.max(.26,d*(.08+.63*ease(t*2.24))):0;
  let cx=mix(heroX,x,pull),cz=mix(heroZ,z,pull);
  if(vehicle&&point(m.vehicle)&&Math.hypot(m.vehicle.x-heroX,m.vehicle.z-heroZ)<7){
    cx=m.vehicle.x;cz=m.vehicle.z;
    if(m.shot.id.startsWith('pull-')||['evicted','dragged-out','thrown-clear'].includes(m.shot.id)){
      const driver=lens==='cab'?2.24:-.04;
      const side=(lens==='saddle'?.17:1.27)*m.side;
      cx+=Math.cos(heading)*side+Math.sin(heading)*driver;
      cz-=Math.sin(heading)*side-Math.cos(heading)*driver;
    }
  }
  const angle=heading+turn+(lens==='reply'||lens==='shoulder'?Math.PI:0)+mix(shot.start,shot.end,v)*rad*m.side;
  const radius=(mix(plan[0],plan[1],v)+(duo?Math.max(0,d-1.35)*.7:0))*(1+portrait*.41);
  let height=mix(plan[2],plan[3],v);
  const arc=Math.sin(t*Math.PI);
  if(lens==='fly'||lens==='rise')height+=arc*.81;
  const targetHeight=mix(plan[4],plan[5],lens==='collapse'||lens==='kneel'?ease(t*2.41):v)+(openAir.has(lens)?v*.65:0);
  const aim=[cx+Math.sin(heading)*forward,y+targetHeight,cz+Math.cos(heading)*forward];
  if(lens==='toss')aim[1]+=.86*Math.sin(Math.PI*clamp(t*shot.seconds/.48));
  // Portrait inserts must end inside the camera return arm (6.6 m).
  const arm=bankExits.has(shot.id)?Math.min(6.2,radius):radius;
  const eye=[cx+Math.sin(angle)*arm,y+height,cz+Math.cos(angle)*arm];
  const fov=plan[6]+portrait*12-arc*(lens==='reply'?5:2);
  return {eye,aim,fov};
}

export function doorRoutePoint(route, progress) {
  const lengths=route.slice(1).map((point,i)=>Math.hypot(point.x-route[i].x,point.z-route[i].z));
  let length=clamp(progress)*lengths.reduce((sum,segment)=>sum+segment,0);
  let segment=0;
  while(segment<lengths.length-1&&length>lengths[segment])length-=lengths[segment++];
  const from=route[segment],to=route[segment+1];
  const f=length/Math.max(.001,lengths[segment]);
  return {x:mix(from.x,to.x,f),z:mix(from.z,to.z,f),heading:Math.atan2(to.x-from.x,to.z-from.z)};
}

const range=(a,b)=>Math.hypot(a[0]-b[0],a[2]-b[2]);
const alternatives=[0,53*rad,-53*rad,99*rad,-99*rad,Math.PI];
export function frameCut(s,frame,y,portrait,clipEye) {
  if(!frame||frame.blocked||frame.eyeLevel)return null;
  const {m}=frame;
  if(m.shot.id==='train-brake'&&s.railIncident)return railShot(s,frame.t,portrait);
  if(m.shot.id==='fair'&&s.wheelUntil>s.time){
    // See the wheel above the entrance arch before switching to the cab.
    const rise=ease(frame.t);
    return {eye:[257+3*rise,7.6+3.1*rise,321.5],aim:[260,12.5,340],fov:75+portrait*8};
  }
  // Stay on the street side of the facade. A normal shoulder camera would
  // start inside the blast and miss the entire vertical movement.
  if(m.tower){
    const b=m.tower,dx=b.door.normalX||0,dz=b.door.normalZ||(!dx?-1:0);
    const retreat=8+portrait*1.5;
    const blend=ease(frame.t),across=(.48-blend*.91)*Math.min(16,b.w);
    const height=Math.max(0,b.h-2)*Math.max(0,1-Math.pow(frame.t*1.21,2));
    const eye=[b.door.x+dx*retreat+dz*across,y+22+height*1.05,b.door.z+dz*retreat-dx*across];
    const aim=[b.x+dx*2.4,y+2.2+height*.78,b.z+dz*2.4];
    return {eye,aim,fov:66+portrait*18-blend*5};
  }
  if(m.shot.lens==='summit')return summitView(m,frame.t,y,portrait);
  // Choose one line for the entire move. Test both ends and the midpoint
  // once. An open street takes three rays. Only obstructions need more.
  if(m.turn==null&&clipEye){
    let best=-Infinity;
    // For a held object, check the other shoulder before retreating
    // behind the speaker. Mirror the entire arc, not just its first frame.
    // The bank facade is beside Milo. Keep the last frame looking down
    // the escape route even if a passing vehicle masks the first shoulder.
    const turns=bankExits.has(m.shot.id)?[0,12*rad,-6*rad,25*rad]:
      m.door?[0,16*rad,-16*rad,36*rad,-36*rad]:m.shot.speakerProp?
      [0,-(m.shot.start+m.shot.end)*rad*m.side,53*rad,-53*rad,99*rad,-99*rad]:alternatives;
    for(const turn of turns){
      let score=1;
      for(const t of [0,.5,1]){
        const {eye,aim}=lensFor({...frame,t},y,portrait,turn);
        const hit=clipEye(eye,aim,true);
        const requested=range(eye,[m.x,0,m.z]);
        const reach=range(hit,[m.x,0,m.z]);
        score=Math.min(score,reach/Math.max(.01,requested),range(hit,aim)/Math.max(.01,range(eye,aim)));
        if(m.shot.grip||m.shot.lens==='tight'||m.shot.lens==='notice'||m.shot.prop&&m.shot.lens==='hands'&&!m.shot.partner){
          const angle=Math.atan2(eye[0]-m.x,eye[2]-m.z)-m.heading;
          // Profile views work in a tight corner. A view behind the cap
          // loses both the prop and the hand as it rises to eye level.
          score=Math.min(score,1.08+.61*Math.cos(angle));
        }
        // The adult towers over the animal. A perfectly clear eye behind
        // the player still loses the pet, so favour a two-shot in profile.
        if(m.shot.lens==='paws'||m.shot.partner&&frame.focusPair&&
          (m.shot.speakerProp||['duet','profile','hands'].includes(m.shot.lens))){
          const angle=Math.atan2(eye[0]-aim[0],eye[2]-aim[2])-m.heading;
          const side=Math.abs(Math.sin(angle));
          if(m.shot.speakerProp)score=Math.min(score,.09+1.64*side,.48-.89*Math.cos(angle));
          else score=Math.min(score,.58+.51*side);
        }
        if(score<best)break;
      }
      score-=Math.abs(turn)*.028;
      if(score>best){best=score;m.turn=turn;}
      if(best>=.95)break;
    }
  }
  const shot=lensFor(frame,y,portrait,m.turn||0);
  const eye=clipEye?clipEye(shot.eye,shot.aim,false):shot.eye;
  if(range(eye,shot.aim)<.89||range(eye,[s.x,0,s.z])<.83)return null;
  // Keep a face or hand in frame when the camera arm hits a solid object.
  const ratio=range(eye,shot.aim)/Math.max(.01,range(shot.eye,shot.aim));
  const fov=Math.min(69,shot.fov/Math.max(.62,Math.min(1,ratio)));
  return {...shot,eye,fov};
}
