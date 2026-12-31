// Standalone incident simulation. City time, saves and civilians stay outside
// this instance. 'clock' is unscaled input time, 'time' is local physics time.
import {operationFor,layout,modes,unitCount,inverSite} from './operation-sites.mjs';
import {inverMilestones} from './inver.mjs';
import {motorway,stepMotorway} from './operation-route.mjs';
import {flightSpan,focusStep,focusSpan,launchFocus} from './focus.mjs';
import {openCounter,advanceCounter,advanceSalvo,salvoRounds,followCounter,crossCounter,quip,dispatch,terminals} from './operation-reflex.mjs';

export const roles={
  patrol:{name:'Streife',life:43,speed:2.35,aim:.94,cycle:2.25,burst:1,shot:14,power:8},
  shield:{name:'Schild',life:72,speed:1.87,aim:1.12,cycle:2.8,burst:2,shot:13,power:6},
  agent:{name:'Geheimdienst',life:63,speed:3.32,aim:.76,cycle:2.5,burst:2,shot:17,power:6},
  heavy:{name:'Einsatzleitung',life:114,speed:1.73,aim:1.34,cycle:3.6,burst:5,shot:14,power:6},
  chief:{name:'Voss',life:228,speed:2.42,aim:1.19,cycle:2.8,burst:6,shot:19,power:8}
};
export const arsenal={
  mg:{name:'M50',mag:50,interval:.093,reload:1.37,power:23},
  pistol:{name:'Pistole',mag:12,interval:.239,reload:.84,power:27}
};
const waves50=['pppppppssa','pppppppssa','pppppssaah','pppssaaaah','ppaaaaaahc'];
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const mark=(r,type,data={})=>r.events.push({type,...data});
const cap=(array,limit,item)=>{if(array.length>=limit)array.shift();array.push(item);};
const lerp=(a,b,t)=>a+(b-a)*t;
const roll=(seed)=>{const n=Math.sin(21.71934*seed+.18)*46274.51;return n-Math.floor(n);};
const wing=(i)=>i%2===0?1:-1;
const angle=(a,b)=>Math.atan2(b.x-a.x,b.z-a.z);
export const bossShield=(r,e)=>e.role==='chief'&&r.site.id==='dach'&&r.targets.some(t=>!t.done);
export const opponentName=e=>e.commander||roles[e.role].name;
export const focusCharge=r=>clamp(1-(r.focusUntil-r.clock)/5,0,1);
export const expressSpeed=18.5;
export const inSignalLane=(h,x)=>Math.abs(h.x-x)<3.28;
const spinDuration=.76;
export const canSpin=r=>!!r.leap&&!r.leap.spin&&r.leap.elapsed+spinDuration<=focusSpan&&r.rollReady<=r.clock;
// Integrate a smooth sidestep in real time. Turning to keep a target in
// sight must not bend the dodge back into the path of an incoming round.
export function spinProgress(r,at=r.clock){
  const spin=r.leap?.spin;
  if(!spin)return 0;
  const t=clamp((at-spin.at)/spinDuration,0,1);
  return t*t*(3-2*t);
}

function intersects(w,x,z,pad){
  return !w.destroyed&&w.kind!=='load'&&!(w.lift>2.1)&&Math.abs(w.x-x)<w.w*.5+pad&&Math.abs(w.z-z)<w.d*.5+pad;
}
const vaultable=w=>w.kind==='block'||w.kind==='bench'||w.kind==='crate';
function surface(r){
  let h=0;
  for(const w of r.walls)if(vaultable(w)&&intersects(w,r.x,r.z,.36))h=Math.max(h,w.h);
  return h;
}
export function space(r,x,z,pad=.39,low=0){
  return Math.abs(x)<=r.site.width*.5-pad&&z>=pad&&z<=r.site.length-pad&&
    !r.walls.some(w=>(w.h>low||!vaultable(w))&&intersects(w,x,z,pad));
}
// Distances are horizontal metres along unit bearing (u,v) and vertical slope k.
// A covered target cannot win a hit test against a nearer wall, even in a dive.
export function wallDistance(w,x,y,z,u,k,v,limit){
  if(w.destroyed)return Infinity;
  let start=0,end=limit;
  const a=w.w*.5,b=w.d*.5,h=w.lift||0;
  if(Math.abs(u)<1e-7){
    if(Math.abs(w.x-x)>a)return Infinity;
  }else{
    const p=(w.x-x)/u,q=a/Math.abs(u);
    start=Math.max(start,p-q);end=Math.min(end,p+q);
  }
  if(Math.abs(v)<1e-7){
    if(Math.abs(w.z-z)>b)return Infinity;
  }else{
    const p=(w.z-z)/v,q=b/Math.abs(v);
    start=Math.max(start,p-q);end=Math.min(end,p+q);
  }
  if(start>end)return Infinity;
  if(Math.abs(k)<1e-7){
    if(y<h||y>h+w.h)return Infinity;
  }else{
    const p=(h+w.h*.5-y)/k,q=w.h*.5/Math.abs(k);
    start=Math.max(start,p-q);end=Math.min(end,p+q);
  }
  return start<=end?start:Infinity;
}
export function blockRay(r,x,y,z,u,k,v,length,ignore){
  let hit=null,d=length;
  for(const w of r.walls){
    if(ignore===w)continue;
    const value=wallDistance(w,x,y,z,u,k,v,d);
    if(value<=d){hit=w;d=value;}
  }
  if(r.train?.moving){
    const value=wallDistance(r.train,x,y,z,u,k,v,d);
    if(value<=d){hit=r.train;d=value;}
  }
  return {wall:hit,d};
}

function pickRole(site,wave,i){
  if(site.id==='zentrale')return wave===0?'agent':wave===1?'heavy':wave===2?'shield':
    ['agent','shield','agent','patrol','patrol','heavy','agent'][i];
  if(site.id==='posten')return ({p:'patrol',s:'shield',a:'agent',h:'heavy',c:'chief'})[waves50[wave][i]];
  if(site.id==='inver'){
    if(wave===1&&i===0)return 'shield';
    if(wave===2&&i===0)return 'agent';
    if(wave===3&&i===0)return 'chief';
  }
  if(site.id==='dach'&&wave===2&&i===0)return 'chief';
  if(wave>0&&i===site.roster[wave]-1)return 'heavy';
  if(i===1||i===5)return 'shield';
  if(site.id==='dach'||site.id==='express'&&i>1||(i+wave)%3===2)return 'agent';
  return 'patrol';
}
function spawnTeam(r){
  const site=r.site;
  for(const [team,size] of site.roster.entries()){
    if(r.inver&&team<r.stats.groups)continue;
    const span=site.id==='inver'?10:site.id==='linie'?15:site.id==='posten'?10.7:13;
    const level=team*span+(site.id==='linie'?10:11);
    for(let i=0;i<size;i++){
      const id=r.enemies.length,role=pickRole(site,team,i);
      const x0=site.id==='express'?[0,3.25,-3.25,1.72,-1.72,0][i]*wing(team):
        site.id==='linie'?[8,-8,4,-4,11,-11][i]:
        [0,4.2,-4.2,9,-9,13,-13,17,-17,2.4][i]*wing(team);
      const z0=level+(i%3)*1.52+roll(id)*1.2+(site.id==='express'&&i>=3?3.6:0);
      const home=role==='chief'&&site.id==='dach';
      const ox=home?0:x0,oz=home?41:z0;
      let x=ox,z=oz;
      if(site.id==='zentrale'){
        [x,z]=[[0,10.7],[3.65,7.64],[-2.16,13.97],[0,30],[4,26],[-4,26],
          [6.28,33],[-6.28,33],[1.8,37],[-1.8,37]][id];
      }
      const startX=x,startZ=z;
      for(let k=0;k<280;k++){
        if(space(r,x,z,.61)&&!r.enemies.some(e=>Math.hypot(x-e.x,z-e.z)<2.05)&&
          !r.targets.some(e=>Math.hypot(x-e.x,z-e.z)<2)&&
          !r.supplies.some(e=>Math.hypot(x-e.x,z-e.z)<1.16))break;
        const radius=.42*Math.sqrt(k+1);
        x=startX+Math.cos(k*2.4)*radius;
        z=startZ+Math.sin(k*2.4)*radius;
      }
      const max=roles[role].life;
      r.enemies.push({id,team,role,x,z,y:home?7.3:0,homeX:x,homeZ:z,health:max,max,
        commander:role==='chief'?(r.inver?'Brandt':home?'Voss':'Roth'):null,
        armor:role==='shield'?32:0,heading:Math.PI,active:team===r.team,step:0,stride:0,
        fireAt:.97+.17*i+roll(id)*1.2,hitAt:-10,shotAt:-10,rollAt:-10,downAt:null,
        aim:null,burst:0,missing:null,brainAt:0,dirX:0,dirZ:0,rope:home,side:wing(id),
        fallSide:1,fallForce:1,hitSide:1});
    }
  }
}
export function createOperation(id,options={}){
  const site=id==='inver'?inverSite:operationFor(id);
  if(!site)throw new Error('Unknown operation');
  const mode=id==='inver'?'story':Object.hasOwn(modes,options.mode)?options.mode:'action';
  const r={
    site,mode,...layout(site),phase:'active',paid:false,clock:0,time:0,frame:0,
    rating:'brutal',film:{scene:'free'},outfit:options.outfit||{},aiming:true,aimPitch:0,first:!!options.first,
    x:id==='linie'?8:0,z:2.9,heading:0,pitch:-.017,speed:0,walk:0,
    jumpY:0,jumpAge:0,jumpBase:0,fallSpeed:0,leap:null,focusUntil:0,rollUntil:0,rollReady:0,landAt:-9,grenadeAt:-9,
    health:100,armor:mode==='story'?45:25,hitAt:-6,safeUntil:0,
    life:{item:'mg',mg:1,pistol:1,ammo:50},clips:{mg:50,pistol:12},
    reserve:id==='posten'?200:100,grenades:id==='posten'?5:3,grenadeReady:0,loadAt:0,
    fireAt:0,lastShot:-4,shot:null,damageAngle:0,score:0,combo:0,comboUntil:0,styleAt:-9,
    reflex:null,reflexAt:0,serial:0,lines:{},quip:null,fireHeld:false,actionHeld:false,triggerHeld:false,waitRelease:false,
    connection:null,retry:false,variation:options.variation||0,
    stats:{kills:0,shots:0,hits:0,head:0,air:0,chain:0,blast:0,groups:0,vaults:0,evades:0,breaks:0,spins:0,
      quick:0,kicks:0,follow:0,perfect:0,late:0,duels:0,pairs:0,
      cargo:false,surge:false,platform:false,bossAir:false,evadedStrike:false,van:false,bestJump:0,clearSignals:0},
    details:options.details!==false,touch:!!options.touch,stillCuts:!!options.still,
    cutMode:options.cuts||'all',cine:null,cutLog:[],team:0,teamTime:0,twist:false,twistAt:0,
    enemies:[],shots:[],traces:[],lob:[],events:[],fly:[],marks:[],bursts:[],rings:[],drops:[],
    aimNext:0,flow:null,flowAt:0,flowDirty:true,flySeed:0,train:null,
    count:unitCount(site),hurtCause:'',autoFocus:options.autoFocus!==false,
    hint:'',hintUntil:0,hazard:null,incidentCount:0,lastManual:-10,insert:null,awaitLanding:false
  };
  if(id==='inver'){
    const groups=Math.max(0,inverMilestones.indexOf(options.cleared));
    const difficulty=options.difficulty==='hard'?1:options.difficulty==='easy'?-1:0;
    r.inver={counterTeam:-1,secondAt:Infinity,clearAt:null,arrival:null,closeAt:-10,escapes:0,difficulty,
      paint:options.paint,ride:options.ride||'car',parked:-6,approachAt:groups===4?-8:groups===3?0:null};
    if(!groups&&options.motorway){
      r.drive=motorway(options.entrySpeed,difficulty,options.inspection);
      r.armor=Math.min(65,r.armor+r.drive.bonus);
    }
    r.stats.groups=groups;r.stats.kills=inverMilestones[groups];
    r.team=Math.min(groups,site.roster.length-1);
    r.z+=10*groups;r.reserve=200;
  }
  spawnTeam(r);
  if(r.inver){
    // Keep future squads out of raycasts, explosions, radar and camera tracking.
    r.inver.waiting=r.enemies.splice(site.roster[r.team]);
    if(r.stats.kills===r.count){
      r.inver.arrival=0;
      cue(r,'pickup');
      return r;
    }
  }
  const leader=options.practice&&r.enemies.find(e=>e.commander);
  if(leader){
    // Rehearse a single wind-up with an open lane. Only the training
    // version clears the portable divider in front of the commander.
    r.practice=true;
    r.team=leader.team;r.count=1;r.twist=true;r.twistAt=-4;
    r.enemies=[leader];r.z=id==='posten'?46.33:31.96;
    r.walls=r.walls.filter(w=>w.kind!=='block'||w.z<=r.z||w.z>r.z+9.1);
    for(const t of r.targets){t.done=true;if(t.wall)t.wall.destroyed=true;}
    positionSetPiece(r,1);
    Object.assign(leader,{id:0,x:0,z:r.z+9.1,active:true,fireAt:1.26});
    return r;
  }
  if(id==='linie')r.train={kind:'train',moving:false,alert:false,z:-19,x:0,w:4.18,d:31,h:3.95,until:5};
  if(id==='express'){r.signalAt=1.55;r.track=0;}
  if(options.intro!==false&&!r.drive)cue(r,'arrival');
  return r;
}

export const cutDurations={arrival:3.8,squad:1.84,alarm:2.12,twist:2.68,extract:3.2,defeat:1.85,pickup:2.82,lift:2.12};
export function cue(r,kind){
  if(!Object.hasOwn(cutDurations,kind)||r.cutMode==='off'||kind==='lift'&&!r.inver)return false;
  if((kind==='squad'||kind==='alarm')&&(r.cutMode==='story'||r.cine))return false;
  r.insert=null;
  r.cine={kind,elapsed:0,duration:r.inver&&kind==='squad'?2.65:cutDurations[kind],team:r.team};
  if((kind==='arrival'||kind==='squad'||kind==='twist'&&r.site.id==='posten')&&!r.stillCuts){
    // Stage the entrance backwards from the playable blocking. Everyone
    // stops at their actual simulation position, even if the shot is skipped.
    const take=r.cine.paths=new Map();
    for(const e of r.enemies){
      if(!e.health||e.rope||e.team!==r.team||e.active&&kind!=='arrival'&&e.aim)continue;
      const dx=-Math.sin(e.heading),dz=-Math.cos(e.heading);
      let d=0;
      for(;d<1.99;){
        const next=d+.18,x=e.x+dx*next,z=e.z+dz*next;
        if(!space(r,x,z,.45)||r.enemies.some(o=>o!==e&&o.health&&Math.hypot(o.x-x,o.z-z)<.9))break;
        d=next;
      }
      take.set(e.id,{dx,dz,d,delay:roll(e.id)*.12});
    }
  }
  r.cutLog.push(kind);
  mark(r,'cue',{kind});
  return true;
}
export function entrancePose(r,e){
  const c=r.cine,path=c?.paths?.get(e.id);
  if(!path)return e;
  const f=clamp((c.elapsed/c.duration-path.delay)/(c.kind==='arrival'?.61:.76),0,1);
  const stop=f*f*(3-2*f);
  const back=path.d*(1-stop);
  return {...e,x:e.x+path.dx*back,z:e.z+path.dz*back,
    step:e.step+(path.d-back)*5,stride:Math.min(1,path.d)*Math.sin(f*Math.PI),
    raise:clamp((.8-f)*2,0,1),entry:true};
}
export function skipCue(r){
  if(!r.cine)return;
  const kind=r.cine.kind;
  r.cine=null;
  if(kind==='lift')r.phase='won';
  if(kind==='twist'){r.twistAt=r.time-2.2;r.flowDirty=true;}
  if(kind==='twist'&&r.site.id==='werft')r.walls.find(w=>w.kind==='lift').lift=6;
  if(kind==='twist'&&r.site.id==='posten')r.walls.find(w=>w.kind==='gate').lift=4.4;
  if(kind==='twist'&&r.site.id==='dach'){
    const boss=r.enemies.find(e=>e.role==='chief');
    boss.y=0;boss.rope=false;
  }
  mark(r,'cutEnd',{kind});
}
function message(r,text,seconds=2){
  r.hint=text;r.hintUntil=r.clock+seconds;
}

// One periodically refreshed flow field for the whole team. No path search
// per enemy. The train is dynamic and handled by the crossing logic below.
function buildFlow(r){
  const width=Math.round(r.site.width*1.25)+1,height=Math.round(r.site.length*1.25)+1,n=width*height;
  const nav=r.flow??={width,height,steps:new Int16Array(n),free:new Uint8Array(n),queue:new Uint16Array(n)};
  const {free,steps,queue}=nav;
  if(r.flowDirty){
    for(let i=0;i<n;i++)free[i]=space(r,(i%width)*.8-r.site.width*.5,Math.floor(i/width)*.8,.45)?1:0;
    r.flowDirty=false;
  }
  let closest=Infinity,origin=0;
  const cx=(r.x+r.site.width*.5)/.8,cz=r.z/.8;
  for(let i=0;i<n;i++){
    if(!free[i])continue;
    const delta=(i%width-cx)**2+(Math.floor(i/width)-cz)**2;
    if(delta<closest){closest=delta;origin=i;}
  }
  steps.fill(-1);steps[origin]=0;queue[0]=origin;
  let current=0,tail=1;
  const visit=(j,weight)=>{
    if(free[j]&&steps[j]===-1){steps[j]=weight;queue[tail++]=j;}
  };
  while(current<tail){
    const i=queue[current++],weight=steps[i]+1;
    visit(i-width,weight);visit(i+width,weight);visit(i+1,weight);visit(i-1,weight);
  }
  r.flowAt=r.time+.41;
}
function towardsPlayer(r,e,d){
  const {width,steps}=r.flow;
  const cx=Math.round((e.x+r.site.width*.5)/.8),cz=Math.round(e.z/.8);
  let weight=Infinity,dx=r.x-e.x,dz=r.z-e.z;
  for(let iz=cz-1;iz<=cz+1;iz++){
    for(let ix=cx-1;ix<=cx+1;ix++){
      const value=steps[iz*width+ix];
      if(!(value>=0))continue;
      const x=ix*.8-r.site.width*.5,z=iz*.8;
      const t=value+Math.hypot(x-e.x,z-e.z)*.29+Math.hypot(r.x-x,r.z-z)*.15;
      if(t>=weight||!space(r,(e.x+x)*.5,(e.z+z)*.5,.39))continue;
      weight=t;dx=x-e.x;dz=z-e.z;
    }
  }
  const dist=Math.max(.001,Math.hypot(dx,dz));
  e.dirX=dx/dist;e.dirZ=dz/dist;
  if(d<.9){e.dirX=0;e.dirZ=0;}
}
function move(r,a,dx,dz,pad,low=0){
  const x=a.x,z=a.z,train=r.train;
  const free=(xx,zz)=>space(r,xx,zz,pad,low)&&!(train?.moving&&intersects(train,xx,zz,pad));
  if(free(x+dx,z))a.x+=dx;
  if(free(a.x,z+dz))a.z+=dz;
  return Math.hypot(a.x-x,a.z-z);
}
// The bright sight lines and the live projectiles use exactly the same
// bearings. They stay locked to the original position, even in slow motion.
function commandVolley(r,e){
  const d=Math.max(1,distance(e,r)),a=angle(e,r);
  const low=e.commander==='Roth';
  const rays=[];
  const side=wing(e.salvo||0);
  e.salvo=(e.salvo||0)+1;
  for(const i of low?[-3,-2,-1,0,1,2,3]:[0,1,-1]){
    const bearing=a+side*i*(low?.087:Math.atan2(1.67,d));
    const u=Math.sin(bearing),v=Math.cos(bearing);
    const dy=((low?.71:1.25)-1.33)/d;
    rays.push({u,v,dy,length:Math.min(d+1,blockRay(r,e.x,1.33,e.z,u,dy,v,d+1).d)});
  }
  return rays;
}
function guardedMove(r,e,dt){
  const alive=e.health>0;
  if(!alive||e.rope)return;
  if(r.site.id==='posten'&&e.team===4&&!r.twist&&!e.active&&e.z>52&&e.z<57&&Math.abs(e.x-1.12)<3.7)return;
  const d=distance(e,r);
  const spec=roles[e.role];
  if(!e.active){
    if(r.site.id==='zentrale'&&e.team>r.team)return;
    if(d<10&&r.time>1.2){
      e.active=true;
      e.fireAt=r.time+.56;
    }else{
      e.heading=Math.PI+.24*Math.sin(r.time*.81+e.id);
      return;
    }
  }
  e.heading=angle(e,r);
  if(e.stagger>r.time)return;
  if(r.site.id==='zentrale'&&e.team===1&&!e.challenged&&r.time-r.teamTime<4){
    // The second operator physically closes the gap. A wall or a player
    // who runs away can prevent a kick. Normal combat takes over then.
    const speed=Math.min(Math.max(0,d-1.38),5.1*dt);
    const moved=move(r,e,Math.sin(e.heading)*speed,Math.cos(e.heading)*speed,.385);
    e.step+=moved*4.1;e.stride=moved>0?1:0;
    return;
  }
  if(e.brainAt<=r.time){
    e.brainAt=r.time+.145+.087*roll(e.id);
    const u=Math.sin(e.heading),v=Math.cos(e.heading);
    const clear=!blockRay(r,e.x,1.32,e.z,u,-.04/Math.max(.1,d),v,d).wall;
    if(d>18||!clear){
      towardsPlayer(r,e,d);
    }else{
      const flank=e.role==='agent';
      const radial=d<(e.role==='shield'?2.15:4.3)?-.81:d>(e.role==='shield'?4:flank?7:10)?.86:0;
      let side=wing(e.id+Math.floor(r.time/(flank?2.4:3.67)))*(flank?.83:e.role==='shield'?.14:.4);
      if(d>14)side*=.53;
      e.dirX=u*radial+v*side;
      e.dirZ=v*radial-u*side;
    }
    if(!e.aim&&!e.burst&&r.time>=e.fireAt&&r.time-e.rollAt>.51&&clear&&d<26&&r.time>r.aimNext&&
        r.enemies.filter(b=>b.aim||b.burst).length<(r.mode==='risk'?5:4)){
      // Commit to a visible aim point. Stepping aside or leaping
      // during the wind-up can evade the entire burst.
      e.aim={x:r.x,z:r.z,y:1.04+Math.min(.88,r.jumpY),start:r.time,end:r.time+modes[r.mode].cycle*spec.aim};
      if(e.commander){
        if(r.practice)e.aim.end+=1.56;
        e.aim.rays=commandVolley(r,e);
        mark(r,'charge',{e});
      }
      r.aimNext=r.time+(r.mode==='risk'?.21:.34);
      mark(r,'lock',{e});
    }
  }
  if(e.aim&&r.time>=e.aim.end&&!e.burst){
    e.burst=e.aim.rays?.length||spec.burst;e.nextShot=r.time;
  }
  if(e.burst&&r.time>=e.nextShot){
    const a=e.aim;
    const bearing=angle(e,a)+(.5-roll(5*e.id+e.burst+Math.floor(r.time)))*.032;
    const ray=a.rays?.[a.rays.length-e.burst];
    const u=ray?.u??Math.sin(bearing),v=ray?.v??Math.cos(bearing);
    const dy=ray?.dy??(a.y-1.33)/Math.max(1,distance(e,a));
    const high=e.commander==='Voss';
    r.shots.push({x:e.x,y:1.33,z:e.z,u,v,dy,speed:high?24:spec.shot,power:high?16:spec.power,owner:e,ttl:3});
    e.shotAt=r.time;e.burst--;e.nextShot=r.time+(ray?.086:.132);
    mark(r,'enemyShot',{e});
    if(!e.burst){
      e.fireAt=r.time+spec.cycle*modes[r.mode].cycle;
      e.aim=null;
      if(high){e.rollAt=r.time;e.side*=-1;}
    }
  }
  let dx=e.dirX,dz=e.dirZ;
  if(e.aim||r.time-e.hitAt<.16){dx*=.14;dz*=.14;}
  if(e.role==='agent'&&!e.aim&&e.hitAt>e.rollAt&&r.time-e.rollAt>4&&r.time-e.hitAt<.5&&e.health<e.max){
    e.rollAt=r.time;
  }
  if(r.time-e.rollAt<.5){
    const dodge=e.commander?2.95:1.83;
    dx=Math.cos(e.heading)*e.side*dodge;dz=-Math.sin(e.heading)*e.side*dodge;
  }
  for(const other of r.enemies){
    if(other===e||other.health<=0||other.rope||Math.abs(other.x-e.x)>1.42||Math.abs(other.z-e.z)>1.42)continue;
    const len=Math.max(.001,distance(e,other));
    const f=Math.max(0,1.38-len)/len;
    dx+=(e.x-other.x)*f;dz+=(e.z-other.z)*f;
  }
  if(d<1.4){
    dx-=(r.x-e.x)*1.25;dz-=(r.z-e.z)*1.25;
  }
  if(r.train?.alert&&Math.abs(e.x)<3.12){
    dx=(Math.sign(e.x)||e.side)*2.37;dz=0;
  }
  const speed=spec.speed*dt;
  if(e.aim?.rays)dx=dz=0;
  const moved=move(r,e,dx*speed,dz*speed,.385);
  e.stride=lerp(e.stride,Math.min(1,moved/Math.max(.001,dt*2.4)),Math.min(1,dt*12));
  e.step+=moved*4.1;
}
function injure(r,amount,from,cause){
  if(r.phase!=='active'||r.clock<r.safeUntil||r.clock<r.rollUntil)return;
  const factor=r.inver?1+.22*r.inver.difficulty-.09*Math.min(3,r.inver.escapes):1;
  const raw=Math.round(amount*modes[r.mode].damage*factor);
  const armor=Math.min(r.armor,raw);
  r.armor-=armor;
  r.health=Math.max(0,r.health-(raw-armor));
  if(r.health&&r.health<=20&&r.health+raw-armor>20&&!r.reflex)dispatch(r,'close');
  r.hitAt=r.clock;
  r.damageAngle=angle(r,from);
  r.safeUntil=r.clock+.19;
  r.hurtCause=cause;
  mark(r,'wound',{armor,from});
  if(!r.health&&r.inver){
    // A last breath on this bridge only. Nothing here can defeat an enemy,
    // consume city supplies or save an injured player back to the city.
    r.health=1;
    r.inver.closeAt=r.clock;r.inver.escapes++;
    r.safeUntil=r.clock+4.8;
    r.quip=null;
    message(r,'Ein letzter Atemzug · Beweg dich!',1.78);
    mark(r,'breath');
    return;
  }
  if(r.health===0){
    r.phase='lost';r.leap=null;r.jumpAge=0;r.jumpY=surface(r);
    cue(r,'defeat');mark(r,'lost');
  }
}
function incoming(r,dt){
  for(let i=r.shots.length-1;i>=0;i--){
    const b=r.shots[i],step=b.speed*dt;
    b.ttl-=dt;
    const {wall,d}=blockRay(r,b.x,b.y,b.z,b.u,b.dy,b.v,step,b.ignore);
    const a=clamp((r.x-b.x)*b.u+(r.z-b.z)*b.v,0,d);
    const h=b.y+b.dy*a-r.jumpY;
    const hit=Math.hypot(r.x-b.x-b.u*a,r.z-b.z-b.v*a)<.448&&h>=0&&h<1.89;
    b.x+=b.u*d;b.z+=b.v*d;b.y+=b.dy*d;
    if(!hit&&!wall&&!b.passed&&r.leap&&h<-.03&&h>-.95&&
      Math.hypot(r.x-b.x,r.z-b.z)<.79){
      b.passed=true;
      r.stats.evades++;
      r.score+=50;
      if(r.clock-r.styleAt>.68){
        r.styleAt=r.clock;r.styleText='Haarscharf · +50';
      }
      mark(r,'pass');
    }
    if(hit)injure(r,b.power,b.owner,opponentName(b.owner));
    if(wall)spray(r,b.x,b.y,b.z,'spark',2);
    if(hit||wall||b.ttl<=0||b.y<0)r.shots.splice(i,1);
  }
}

function fragment(r,x,y,z,kind,scale,owner=null,boost=1){
  const n=r.flySeed++,arc=roll(n)*Math.PI*2;
  const solid=kind==='arm'||kind==='boot'||kind==='visor'||kind==='rifle';
  const radius=(solid?1.3:1.9)+roll(n+.17)*3.12;
  cap(r.fly,152,{kind,x,y,z,scale,owner,angle:arc,spin:wing(n)*(roll(n+1.11)+.45)*7,
    vx:Math.sin(arc)*radius*boost,vy:(solid?4.6:2)*boost+roll(n+1.7)*3.8,
    vz:Math.cos(arc)*radius*boost,bounces:solid?2:0,settled:false,ttl:solid?4.9:1.3});
}
function spray(r,x,y,z,kind,count,boost=1){
  for(let i=0;i<count;i++)fragment(r,x,y,z,kind,.034+roll(r.flySeed+.23)*.075,null,boost);
}
function debris(r,dt){
  for(let i=r.fly.length-1;i>=0;i--){
    const p=r.fly[i];p.ttl-=dt;
    if(!p.settled){
      p.vy-=16*dt;
      p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;p.angle+=dt*p.spin;
      if(p.y<.055){
        if(p.bounces>0){
          p.y=.08;p.vy=-p.vy*.42;p.vx*=.55;p.vz*=.55;p.spin*=-.6;
          if(!--p.bounces){p.y=.1;p.settled=true;}
        }else{
          if(p.kind==='red')cap(r.marks,100,{x:p.x,z:p.z,w:p.scale*1.43,d:p.scale*1.95,at:r.time});
          p.ttl=0;
        }
      }
    }
    if(p.ttl<=0)r.fly.splice(i,1);
  }
  for(const [list,duration] of [[r.traces,.104],[r.bursts,.77],[r.rings,1.32],[r.marks,19]]){
    while(list.length&&list[0].at+duration<r.time)list.shift();
  }
}
function harm(r,e,damage,kind,contact){
  if(e.health<=0)return false;
  if(bossShield(r,e)||e.rope){
    message(r,'Voss ist geschützt · beide Sender treffen');
    spray(r,e.x,e.y+1.64,e.z,'blue',6);
    return false;
  }
  e.active=true;
  const {x,y,z,offset}=contact;
  const head=y>1.59&&kind!=='blast'&&kind!=='train'&&kind!=='kick';
  const guarded=e.armor>0&&kind!=='blast'&&kind!=='train'&&kind!=='kick'&&y<1.62&&y>.47&&
    Math.cos(angle(e,r)-e.heading)>.5;
  const amount=Math.round(damage*(head?1.71:1));
  if(guarded){
    e.armor=Math.max(0,e.armor-amount);
    if(!e.armor)fragment(r,x,y,z,'visor',1,e);
  }else{
    e.health=Math.max(0,e.health-amount);
    e.hitAt=r.time;e.hitSide=offset<0?-1:1;
  }
  if(kind!=='blast'&&kind!=='train'&&kind!=='kick'){
    r.stats.hits++;
    if(r.train&&e.x*r.x<0&&Math.min(Math.abs(e.x),Math.abs(r.x))>2.65)r.stats.platform=true;
    if(head)r.stats.head++;
  }
  const dead=!e.health,blood=!guarded&&r.details;
  if(e.aim?.rays&&r.leap&&(kind==='mg'||kind==='pistol')){
    e.aim=null;e.burst=0;e.fireAt=r.time+2.35;
    r.stats.breaks++;r.score+=250;
    r.styleAt=r.clock;r.styleText='Salve gestoppt · +250';
    mark(r,'counter',{e});
  }
  spray(r,x,y,z,blood?'red':'spark',dead?13:5);
  r.contact={at:r.clock,hit:e,guarded,dead,head};
  mark(r,'contact',{e,guarded,dead,head});
  if(!dead)return true;
  e.aim=null;e.burst=0;e.downAt=r.time;
  e.fall=angle(r,e);e.fallSide=wing(e.id);e.fallForce=kind==='blast'?1.52:kind==='kick'?1.42:r.reflex?1.33:1;
  r.stats.kills++;
  if(kind==='blast')r.stats.blast++;
  if(r.leap&&kind!=='train'){
    r.leap.hits++;r.stats.air++;
    r.stats.bestJump=Math.max(r.stats.bestJump,r.leap.hits);
    if(e.role==='chief'&&kind!=='blast')r.stats.bossAir=true;
    r.focusUntil=Math.max(r.clock+1,r.focusUntil-.86);
  }
  r.combo=r.clock<=r.comboUntil?r.combo+1:1;
  r.comboUntil=r.clock+3.2;
  r.stats.chain=Math.max(r.stats.chain,r.combo);
  r.score+=Math.round((e.max+57)*(r.leap?2:1)*(head?1.3:1)*Math.min(2,1+.1*(r.combo-1)));
  r.styleAt=r.clock;
  r.styleText=r.leap?(r.leap.hits>1?'Luftserie ×'+r.leap.hits:'Im Flug'):
    kind==='blast'?'Druckwelle':kind==='train'?'Gleiswechsel':head?'Volltreffer':r.combo>1?'Serie ×'+r.combo:opponentName(e);
  const spin=r.leap?.spin;
  if(spin&&!spin.scored&&(kind==='mg'||kind==='pistol')&&spinProgress(r)<1){
    spin.scored=true;
    r.stats.spins++;r.score+=200;r.styleText='Luftrolle · +200';
    mark(r,'spinHit',{side:spin.side});
    dispatch(r,'spin');
  }
  if(kind==='blast'&&!r.practice)dispatch(r,'blast');
  if(blood){
    cap(r.marks,100,{x:e.x,z:e.z,w:.62,d:.9,at:r.time});
    if(kind==='blast'||kind==='mg'||kind==='train'||r.reflex&&kind==='pistol'){
      e.missing=(kind==='blast'||y<.89||e.id%4===2)?'boot':'arm';
      e.missingSide=offset<0?-1:1;
      fragment(r,x,y,z,e.missing,1,e,kind==='blast'?1.55:1);
      if(!r.reflex&&r.stats.kills%6===2)dispatch(r,'limb');
      if(kind==='blast'){
        fragment(r,e.x,1.12,e.z,'arm',1,e,1.46);
        e.both=true;
      }
    }
  }
  fragment(r,e.x,1.64,e.z,e.id%2?'visor':'rifle',1,e);
  if(e.role==='heavy'||e.role==='chief'||(e.id+1)%6===0){
    r.drops.push({kind:e.role==='heavy'?'armor':'ammo',x:e.x,z:e.z,used:false});
  }
  return true;
}
function expose(r,t){
  if(t.done)return;
  t.done=true;
  if(t.wall){
    t.wall.destroyed=true;r.flowDirty=true;
    cap(r.bursts,10,{x:t.x,y:t.top,z:t.z,radius:1.8,at:r.time,electric:true});
    spray(r,t.x,t.top,t.z,'blue',18);
  }
  mark(r,'task',{t});
  r.score+=240;
  message(r,t.label+' · erledigt');
  if(r.site.id!=='express'&&(t.kind==='panel'||t.kind==='mast'||t.kind==='case')&&!r.hazard)startIncident(r,t);
  if(r.targets.every(target=>target.done))twist(r);
}
function twist(r){
  if(r.twist)return;
  if(r.site.id==='dach')r.hazard=null;
  r.insert=null;
  // Finish the player's airborne burst before moving the camera. Delaying
  // the staged entrance also keeps the rope and the boss in the same shot.
  // The free-brake insert can be requested by an exploding drum while the
  // signal is closing. Leave the evasion and its immediate aftermath live.
  const passing=r.hazard?.kind==='express'&&r.hazard.z>r.z-4;
  r.awaitLanding=r.cutMode!=='off'&&!!(r.jumpAge||r.fallSpeed||r.clock<r.rollUntil||passing);
  if(r.awaitLanding)return;
  r.twist=true;r.twistAt=r.time;
  if(r.site.id==='dach'){
    r.enemies.find(e=>e.role==='chief').active=true;
  }
  cue(r,'twist');
  mark(r,'twist');
}
function damageWall(r,w,power){
  if(w.destroyed)return;
  if(w.kind==='load'){
    if(!r.hazard){startIncident(r,w);r.stats.cargo=true;}
    else if(!r.hazard.early&&r.time-r.hazard.start<1.8){
      r.hazard.early=true;r.hazard.start=r.time;
      r.insert=null;r.stats.cargo=true;
    }
    return;
  }
  const t=r.targets.find(t=>t.wall===w);
  if(t){
    t.hp=Math.max(0,t.hp-power);
    if(!t.hp)expose(r,t);
    else message(r,t.label+' · '+t.hp+' Treffer fehlen',1.2);
  }else if(w.hp){
    w.hp=Math.max(0,w.hp-power);
    if(w.hp===0){
      w.destroyed=true;r.flowDirty=true;
      if(w.kind==='van'){
        r.hazard=null;r.stats.van=true;
        r.score+=500;
        message(r,'Transporter gestoppt · +500 P');
        dispatch(r,'van');
      }
      explode(r,w.x,w.h*.51,w.z,w.kind==='van'?7.3:w.kind==='car'?6.7:5.65);
    }
  }
}
function explode(r,x,y,z,radius){
  cap(r.bursts,10,{x,y,z,radius,at:r.time});
  spray(r,x,y,z,'ember',22,1.62);
  spray(r,x,y,z,'scrap',12,1.28);
  mark(r,'boom',{x,z});
  const open=(t,ignore)=>{
    const d=Math.max(.01,distance({x,z},t));
    if(d>radius)return 0;
    const a=angle({x,z},t);
    return blockRay(r,x,y,z,Math.sin(a),(1.19-y)/d,Math.cos(a),d,ignore).wall?0:1-d/radius;
  };
  for(const e of r.enemies){
    if(e.health<=0||e.rope)continue;
    const factor=open(e);
    if(factor>0)harm(r,e,40+180*factor,'blast',{x:e.x,y:1.13,z:e.z,offset:x-e.x});
  }
  const risk=open(r);
  if(risk>0)injure(r,10+40*risk,{x,z},'Druckwelle');
  for(const w of r.walls){
    if(w.destroyed||!w.hp||w.kind==='load')continue;
    const factor=open(w,w);
    if(factor>0)damageWall(r,w,Math.ceil(factor*19));
  }
}

export const eyeHeight=r=>1.55+r.jumpY-(r.clock<r.rollUntil?.45:0);
export const aimSlope=r=>Math.tan(r.pitch)-r.jumpY/12;
export function sight(r,heading=r.heading,pitch=r.pitch){
  const x=r.x,y=eyeHeight(r),z=r.z;
  const u=Math.sin(heading),v=Math.cos(heading),k=Math.tan(pitch)-r.jumpY/12;
  const max=Math.min(80,k<0?-y/k:80);
  let {d,wall}=blockRay(r,x,y,z,u,k,v,max);
  let enemy=null,offset=0;
  const slack=modes[r.mode].aim+(r.touch?.128:0)+(r.inver?.difficulty===-1?.085:0);
  for(const e of r.enemies){
    if(e.health<=0||e.rope)continue;
    const dx=e.x-x,dz=e.z-z;
    const along=dx*u+dz*v,side=dz*u-dx*v;
    if(along<.04||along>d+.1||Math.abs(side)>.63+slack)continue;
    const h=y+k*along-e.y;
    const radius=(e.armor?.6:e.role==='heavy'||e.role==='chief'?.5:h>1.62?.32:.41)+slack;
    if(h<.05-slack||h>1.98+slack||Math.abs(side)>radius)continue;
    const front=Math.max(.01,along-Math.sqrt(Math.max(0,radius*radius-side*side))*.68);
    if(front>=d)continue;
    d=front;offset=side;enemy=e;wall=null;
  }
  return {wall,enemy,d,u,v,x:x+u*d,y:y+k*d,z:z+v*d,offset};
}
export function reload(r){
  const weapon=r.life.item;
  if(r.phase!=='active'||r.loadAt||r.cine||r.clips[weapon]>=arsenal[weapon].mag)return false;
  if(weapon==='mg'&&!r.reserve){
    message(r,'M50 leer · zur Pistole wechseln');
    dispatch(r,'empty');
    return false;
  }
  r.loadAt=r.clock+arsenal[weapon].reload;
  mark(r,'reload');
  return true;
}
export function changeGun(r){
  if(r.cine||r.phase!=='active')return;
  r.loadAt=0;
  r.life.item=r.life.item==='mg'?'pistol':'mg';
  r.life.ammo=r.clips[r.life.item];r.fireAt=r.clock+.13;
  mark(r,'swap');
}
function shoot(r,duel=false){
  if(r.loadAt||r.fireAt>r.clock||r.rollUntil>r.clock)return;
  const weapon=r.life.item,spec=arsenal[weapon];
  if(r.clips[weapon]===0){
    if(!reload(r)&&weapon==='mg')changeGun(r);
    return;
  }
  r.life.ammo=--r.clips[weapon];
  r.fireAt=r.clock+spec.interval;
  r.lastShot=r.time;
  const hit=sight(r);
  r.shot={player:true,at:r.time,weapon};
  r.stats.shots++;
  const side=r.first?.19:-.27;
  const x=r.x+.53*hit.u-side*hit.v,z=r.z+.53*hit.v+side*hit.u,y=eyeHeight(r)-.195;
  cap(r.traces,12,{x,y,z,ex:hit.x,ey:hit.y,ez:hit.z,at:r.time});
  mark(r,'shoot',{weapon});
  if(hit.enemy)harm(r,hit.enemy,duel?76:spec.power,weapon,hit);
  else if(hit.wall){
    spray(r,hit.x,hit.y,hit.z,'spark',5);
    damageWall(r,hit.wall,1);
    mark(r,'metal',{x:hit.x,z:hit.z});
  }
  if(r.life.ammo===0&&!r.cine)reload(r);
  return hit.enemy;
}
function toss(r){
  if(r.grenadeReady>r.clock||r.rollUntil>r.clock)return;
  if(!r.grenades){message(r,'Keine Granaten · Nachschub in gelben Kisten');return;}
  r.grenades--;r.grenadeAt=r.clock;r.grenadeReady=r.clock+1.15;
  r.lob.push({x:r.x,y:eyeHeight(r),z:r.z,vx:Math.sin(r.heading)*12,vy:5.6+Math.sin(r.pitch)*9,
    vz:Math.cos(r.heading)*12,ttl:1.26});
  mark(r,'toss');
}
function grenades(r,dt){
  for(let i=r.lob.length-1;i>=0;i--){
    const g=r.lob[i];
    g.ttl-=dt;g.vy-=15*dt;
    const px=g.x+g.vx*dt,pz=g.z+g.vz*dt;
    const wall=r.walls.find(w=>g.y<(w.lift||0)+w.h&&intersects(w,px,pz,.11))||
      (r.train?.moving&&intersects(r.train,px,pz,.1)&&r.train);
    if(wall){
      if(g.y>wall.h-.16&&g.vy<0){g.y=wall.h+.025;g.vy*=-.52;}
      else{g.vx*=-.39;g.vz*=-.39;}
    }else{
      if(Math.abs(px)>r.site.width*.5-.1)g.vx*=-.47;else g.x=px;
      if(pz<0||pz>r.site.length)g.vz*=-.51;else g.z=pz;
    }
    g.y+=g.vy*dt;
    if(g.y<.12){
      g.y=.13;g.vy=Math.abs(g.vy)*.37;g.vx*=.69;g.vz*=.69;mark(r,'pin',{x:g.x,z:g.z});
    }
    if(g.ttl<=0){
      r.lob.splice(i,1);
      explode(r,g.x,Math.max(g.y,.71),g.z,6.2);
    }
  }
}

function setTeam(r,index){
  if(index<=r.team||index>=r.site.roster.length)return;
  r.team=index;r.teamTime=r.time;
  if(r.inver)r.enemies.push(...r.inver.waiting.splice(0,r.site.roster[index]));
  for(const e of r.enemies){
    if(e.team<=index&&!e.active){
      e.active=true;e.fireAt=r.time+.8+roll(e.id)*2;
    }
  }
  mark(r,'team',{index});
  if(r.site.id==='posten'&&index===2)startIncident(r);
  if(r.site.id==='zentrale'&&index===2)startIncident(r);
  if(r.site.id==='zentrale'&&index===3){
    twist(r);r.quip=null;
    message(r,'Pulte vor dir · Rot gibt einen zweiten Versuch, Blau heilt',5);
    return;
  }
  if(r.site.id==='posten'&&index===4)twist(r);
  else message(r,r.site.waves[index]+' · Gruppe '+(index+1));
  if(r.inver){
    if(index===3)r.inver.approachAt=r.clock;
    const tips=['','Schildwall · Über die Schilde zielen','Zwei Flanken · Suche das Kreuzfeuer',
      'Brandt · Bei den roten Linien ausweichen oder kontern'];
    message(r,tips[index],3.2);
  }else if(index%2===1)dispatch(r,r.site.id);
}
function reinforcements(r){
  if(r.inver){
    const scene=r.inver;
    if(scene.arrival!==null||r.enemies.some(e=>e.health))return;
    if(scene.clearAt===null){
      r.stats.groups=r.team+1;
      r.shots.length=0;
      scene.clearAt=r.clock;
      mark(r,'checkpoint',{cleared:r.stats.kills});
    }
    if(r.clock-scene.clearAt<.86||r.jumpAge||r.reflex)return;
    const relief=Math.min(3,scene.escapes);
    r.health=Math.max(r.health,48+relief*6-scene.difficulty*10);
    r.armor=Math.max(r.armor,12+relief*4-scene.difficulty*6);
    if(r.stats.kills===r.count){
      scene.arrival=r.clock;
      r.quip=null;r.hintUntil=0;
      cue(r,'pickup');
    }else{
      scene.clearAt=null;
      r.reserve=Math.max(r.reserve,72);
      setTeam(r,r.team+1);
      if(r.team===2)cue(r,'squad');
    }
    return;
  }
  if(r.practice){
    const leader=r.enemies[0];
    if(!leader.health&&r.time-leader.downAt>.82&&!r.jumpAge){
      r.phase='won';mark(r,'won');
    }
    return;
  }
  let live=0,front=0;
  for(const e of r.enemies){
    if(!e.health||e.rope)continue;
    if(e.team<=r.team)live++;
    if(e.active)front++;
  }
  if(live===0)r.stats.groups=Math.max(r.stats.groups,r.team+1);
  if(r.team+1>=r.site.roster.length)return;
  if(!live||r.site.id!=='zentrale'&&r.z>(r.team+1)*(r.site.id==='posten'?11:13)+3){
    setTeam(r,r.team+1);
    if(!front&&r.team===1&&r.cutMode==='all')r.insert={kind:'squad',until:r.clock+1.72};
  }
}
// Optional inserts get one short window after the triggering action. Never
// steal the view while the player is committed, under fire or on the tracks.
function inserts(r){
  if(r.awaitLanding){twist(r);return;}
  const next=r.insert;
  if(!next)return;
  if(r.clock>next.until||r.cutMode!=='all'||(next.kind==='squad'?r.team!==1:!r.hazard)){
    r.insert=null;
    return;
  }
  if(r.jumpAge||r.fallSpeed||r.clock<r.rollUntil||r.clock-r.lastManual<.52||r.time-r.lastShot<.52||
    r.clock-r.hitAt<1||r.lob.length||r.shots.length||r.enemies.some(e=>e.aim||e.burst)||
    (r.train&&Math.abs(r.x)<3.6))return;
  cue(r,next.kind);
}
function pickup(r,p){
  if(p.used||distance(r,p)>1.44)return;
  if(p.kind==='health'){
    if(r.health===100&&r.armor>=35)return;
    const bonus=Math.min(100-r.health,45);
    r.health+=bonus;r.armor=Math.min(55,r.armor+12);
    message(r,(bonus?'+'+bonus+' Leben · ':'')+'Schutz verstärkt',1.45);
  }else if(p.kind==='armor'){
    if(r.armor>=60)return;
    r.armor=Math.min(65,r.armor+35);
    message(r,'Schutzweste angelegt',1.45);
  }else{
    r.reserve=Math.min(450,r.reserve+50);
    r.grenades=Math.min(8,r.grenades+1);
    message(r,'+50 M50 · +1 Granate',1.45);
  }
  p.used=true;
  mark(r,'supply',{p});
}
function crossing(r,dt){
  const train=r.train;
  if(!train)return;
  const cycle=r.time%11.5;
  if(cycle>=3&&cycle<5&&!train.alert)mark(r,'chime');
  if(cycle>=5&&cycle<9&&!train.moving)mark(r,'train');
  train.alert=cycle>=3&&cycle<5;
  train.moving=cycle>=5&&cycle<9;
  train.until=cycle<5?5-cycle:cycle<9?9-cycle:16.5-cycle;
  train.z=-16+(cycle-5)*20.3;
  if(!train.moving)return;
  if(intersects(train,r.x,r.z,.37)){
    r.x=(Math.sign(r.x)||1)*2.69;
    r.rollUntil=r.clock;
    injure(r,51,{x:0,z:r.z-1},'Linie 13');
    message(r,'Einsteigen nur bei Stillstand.',2.5);
  }
  for(const e of r.enemies){
    if(!e.health||!intersects(train,e.x,e.z,.39))continue;
    harm(r,e,400,'train',{x:e.x,y:.95,z:e.z,offset:e.x});
  }
}

// A set piece uses the same clock, cover and collision space as the fight.
// The preview reel also calls this function, but never pays or steps combat.
export function startIncident(r,trigger=r.targets[0],preview=false){
  if(r.hazard)return;
  const id=r.site.id;
  const active={start:r.time,kind:id};
  if(id==='zentrale'){
    Object.assign(active,{x:0,z:41.31,state:'rest'});
  }else if(id==='werft'){
    const w=r.walls.find(w=>w.kind==='load');
    if(w.destroyed)return;
    Object.assign(active,{x:w.x,z:w.z,radius:4.8,body:w,early:trigger===w});
  }else if(id==='linie'){
    Object.assign(active,{x:Math.sign(trigger.x)*8.15,z:48.01,hits:new Set()});
  }else if(id==='express'){
    const front=r.z+expressSpeed*2.45;
    Object.assign(active,{x:(Math.sign(r.x)||wing(r.incidentCount))*3,z:front,front,hits:new Set()});
    r.signalAt=r.time+(r.mode==='risk'?6.6:r.mode==='story'?10:8);
  }else if(id==='dach'){
    Object.assign(active,{x:r.x,z:r.z,radius:3.75,state:'scan'});
  }else{
    const w=r.walls.find(w=>w.kind==='van');
    if(w.destroyed)return;
    Object.assign(active,{x:w.x,z:w.z,body:w,state:'approach'});
  }
  r.hazard=active;
  r.incidentCount++;
  mark(r,'alarm',{x:active.x,z:active.z});
  if(!preview&&r.incidentCount===1&&r.cutMode==='all'&&!active.early)
    r.insert={kind:'alarm',until:r.clock+1.03};
}
function lanePush(r,a,w){
  if(!intersects(w,a.x,a.z,.41))return false;
  const side=a.z>w.z?1:-1;
  // Choose a clear shoulder even next to a parked car or a guard booth.
  for(const dx of [0,.8,-.8,1.6,-1.6,2.4,-2.4]){
    for(const s of [side,-side]){
      const z=w.z+s*(w.d/2+.57);
      if(!space(r,a.x+dx,z,.42))continue;
      a.z=z;a.x+=dx;
      return true;
    }
  }
  return false;
}
export function airSource(time){
  return {x:-1.55+Math.cos(time*1.23)*.235,y:10.72+Math.sin(time*1.47)*.229,z:41};
}
function incidentStep(r){
  const h=r.hazard;
  const age=r.time-h.start;
  if(h.kind==='zentrale'){
    if(age>2.12)r.hazard=null;
  }else if(h.kind==='werft'){
    const f=clamp((age-(h.early?.21:1.8))/.86,0,1);
    h.body.lift=6.3*(1-f*f);
    if(f<1)return;
    h.body.destroyed=true;r.hazard=null;
    mark(r,'slam',{x:h.x,z:h.z});
    dispatch(r,'cargo');
    explode(r,h.x,.87,h.z,h.radius);
  }else if(h.kind==='linie'){
    const before=h.z;
    h.z=48.01-Math.max(0,age-1.4)*9.7;
    if(h.z<0){r.hazard=null;return;}
    const crosses=a=>Math.abs(h.x-a.x)<6.08&&a.z>=h.z-.26&&a.z<before+.26;
    if(!h.hits.has(-1)&&crosses(r)){
      h.hits.add(-1);
      if(r.jumpY>.41||r.rollUntil>r.clock){
        r.stats.surge=true;
        r.score+=135;message(r,'Sauber drüber · +135 P');
        dispatch(r,'platform');
        mark(r,'pass');
      }else injure(r,23,h,'Kurzschluss');
    }
    for(const e of r.enemies){
      if(!e.health||h.hits.has(e.id)||!crosses(e))continue;
      h.hits.add(e.id);
      e.fireAt=r.time+1.85;e.aim=null;e.burst=0;e.hitAt=r.time;
      spray(r,e.x,.32,e.z,'blue',9);
    }
  }else if(h.kind==='express'){
    // Sweep the beam across both actors' travel between simulation steps.
    // Evading at the same speed as a focus jump is possible at 20 FPS.
    const before=h.z;
    h.z=h.front-expressSpeed*age;
    if(h.z<-7){r.hazard=null;return;}
    const crossing=a=>a.z>=h.z-.17&&a.z<=before+.29;
    if(!h.hits.has(-1)&&crossing(r)){
      h.hits.add(-1);
      const lane=inSignalLane(h,r.x);
      const duck=r.rollUntil>r.clock&&r.jumpY<.1;
      if(!lane||duck||r.jumpY>1.65){
        r.stats.clearSignals++;
        if(r.stats.clearSignals<=4){
          r.score+=lane?160:80;
          message(r,!lane?'Spurwechsel · +80 P':duck?'Unter dem Signal · +160 P':'Über dem Signal · +160 P',1.1);
        }
        mark(r,'pass');
        dispatch(r,'signal');
      }else{
        injure(r,28,h,'Tiefes Signal');
        spray(r,r.x,1.38,r.z,'spark',9);
      }
      mark(r,'railPass',{x:h.x,z:r.z});
    }
    for(const e of r.enemies){
      if(!e.health||h.hits.has(e.id)||!crossing(e)||!inSignalLane(h,e.x))continue;
      h.hits.add(e.id);
      e.aim=null;e.burst=0;e.fireAt=r.time+1.34;e.hitAt=r.time;
      spray(r,e.x,1.45,e.z,'spark',5);
    }
  }else if(h.kind==='dach'){
    if(h.state==='rest'){
      if(age>12.3){
        r.hazard=null;
        if(!r.twist)startIncident(r);
      }
      return;
    }
    if(r.twist){r.hazard=null;return;}
    if(age<1.36){h.x=r.x;h.z=r.z;return;}
    if(h.state==='scan'){
      h.state='locked';mark(r,'siren',{x:h.x,z:h.z});
    }
    if(age>2.68&&h.state==='locked'){
      const origin=airSource(r.time),d=Math.max(.001,distance(h,origin));
      const u=(h.x-origin.x)/d,v=(h.z-origin.z)/d,k=(.19-origin.y)/d;
      const hit=blockRay(r,origin.x,origin.y,origin.z,u,k,v,d);
      h.source=origin;
      h.impact={x:origin.x+u*hit.d,y:origin.y+k*hit.d,z:origin.z+v*hit.d};
      h.state='flight';
      mark(r,'launch',{x:origin.x,z:origin.z});
    }
    if(age>=3.25){
      const p=h.impact,vitality=r.health+r.armor;
      if(p.y>.32){
        // A ventilation housing in the line of flight catches the strike.
        cap(r.bursts,10,{...p,radius:2.5,at:r.time});
        spray(r,p.x,p.y,p.z,'ember',12);
        mark(r,'boom',{x:p.x,z:p.z});
      }else explode(r,p.x,.38,p.z,h.radius);
      if(r.health+r.armor===vitality){r.stats.evadedStrike=true;dispatch(r,'rotor');}
      h.state='rest';
    }
  }else{
    const w=h.body;
    if(w.destroyed){r.hazard=null;return;}
    if(age<1.29)return;
    if(h.state==='approach'){
      h.state='crossing';
      mark(r,'slam',{x:-22,z:w.z});
      spray(r,-21.4,1,w.z,'scrap',18,1.54);
    }
    if(h.state==='crossing'){
      const f=clamp((age-1.29)/3.64,0,1);
      const x=w.x;
      h.x=w.x=-26.2+44*(f<.78?f/.89:1-(1-f)**2/.3916);
      if(Math.floor(x/2)!==Math.floor(w.x/2))r.flowDirty=true;
      if(lanePush(r,r,w))injure(r,36,w,'Transporter');
      for(const e of r.enemies)if(e.health&&lanePush(r,e,w)){
        e.aim=null;e.burst=0;e.fireAt=r.time+1.23;e.hitAt=r.time;
        spray(r,e.x,.94,e.z,'spark',4);
      }
      if(f===1){
        h.state='parked';h.next=r.time+1.36;
        mark(r,'brake',{x:w.x,z:w.z});
      }
      return;
    }
    if(!h.target){
      if(r.time<h.next||distance(w,r)>24)return;
      const a=angle(w,r),d=Math.max(1,distance(w,r));
      if(blockRay(r,w.x,2.75,w.z,Math.sin(a),-1.6/d,Math.cos(a),d,w).wall)return;
      h.target={x:r.x,y:1.15,z:r.z,at:r.time};h.left=5;h.next=r.time+1.36;
      mark(r,'siren',{x:h.x,z:h.z});
    }else if(r.time>=h.next){
      const a=angle(w,h.target)+.054*(h.left-3),u=Math.sin(a),v=Math.cos(a);
      const d=Math.max(1,distance(w,h.target)),owner={x:w.x,z:w.z,role:'heavy'};
      r.shots.push({x:w.x,y:2.87,z:w.z,u,v,dy:-1.7/d,speed:18,power:7,owner,ignore:w,ttl:2.1});
      h.next=r.time+.087;mark(r,'enemyShot',{e:owner});
      if(!--h.left){
        h.next=r.time+4.35;h.target=null;
      }
    }
  }
}

export function objective(r){
  if(r.inver){
    const [x,z]=r.site.exit;
    if(r.inver.arrival!==null)return {x,z,kind:'exit',label:r.site.exitName,sub:'Tobis Heli · Landeplatz H'};
    let closest=null;
    for(const e of r.enemies)if(e.health&&(!closest||distance(e,r)<distance(closest,r)))closest=e;
    if(!closest)return {x,z,kind:'fight',label:r.stats.kills===r.count?'Tobi holt dich ab':'Abschnitt gesichert',sub:'Inver'};
    return {x:closest.x,z:closest.z,kind:'fight',label:r.site.waves[r.team],sub:'Gruppe '+(r.team+1)+' / '+r.site.roster.length};
  }
  if(r.practice){
    const e=r.enemies[0];
    const sub=!e.health?'Duell entschieden':e.aim?.rays&&!e.burst?
      (r.touch?'Salvenkonter antippen':'X für Salvenkonter'):'Warte auf die Ziellinien';
    return {x:e.x,z:e.z,kind:'fight',label:'Training · '+e.commander,sub};
  }
  let t=null;
  if((r.site.id==='posten'||r.site.id==='zentrale')&&r.stats.kills<r.count){
    for(const e of r.enemies){
      if(!e.health||r.site.id==='zentrale'&&e.team>r.team)continue;
      if(!t||distance(e,r)<distance(t,r))t=e;
    }
    if(t)return {label:r.site.waves[r.team],sub:(r.count-r.stats.kills)+' Gegner übrig',kind:'fight',x:t.x,z:t.z};
  }
  for(const target of r.targets){
    if(target.done)continue;
    if(target.kind==='lever'&&!r.targets.slice(0,2).every(o=>o.done))continue;
    if(!t||distance(target,r)<distance(t,r))t=target;
  }
  if(t)return {...t,sub:t.full?'Gelbes Ziel treffen · '+(t.full-t.hp)+'/'+t.full:t.kind==='case'?'Koffer aufnehmen':'Fracht anheben'};
  if(r.site.id==='dach'){
    const chief=r.enemies.find(e=>e.role==='chief');
    if(chief?.health)return {x:chief.x,z:chief.z,label:'Voss stoppen',sub:'Leitung · '+chief.health,kind:'chief'};
  }
  const [x,z]=r.site.exit;
  return {label:r.site.exitName,kind:'exit',sub:r.site.id==='dach'?'Funkgerät sichern':'Einsatz abschliessen',x,z};
}
export function nearTask(r){
  if(r.leap)return null;
  if(r.site.id==='zentrale'&&r.team===3&&!r.connection){
    const terminal=terminals.find(t=>distance(r,t)<2.18);
    if(terminal)return terminal;
  }
  const t=objective(r);
  return ['exit','case','lever'].includes(t.kind)&&distance(r,t)<2.5?t:null;
}
function use(r){
  const target=nearTask(r);
  if(!target){
    const t=objective(r);
    message(r,t.label+' · '+Math.ceil(distance(r,t))+' m');
    return;
  }
  if(target.kind==='terminal'){
    r.connection=target.id;r.quip=null;
    if(target.id==='red'){
      r.reflexAt=r.clock;r.focusUntil=r.clock;r.retry=true;
      message(r,'Déjà-vu · Dein nächster verpasster Konter läuft einmal zurück.',3.25);
    }else{
      r.health=100;r.armor=65;
      message(r,'Leben und Schutz voll. Die Krankenkasse hasst diesen Trick.',3.25);
    }
    mark(r,'wire',target);
  }else if(target.kind==='exit'){
    r.leap=null;r.jumpAge=0;r.jumpY=surface(r);
    if(!r.inver||!cue(r,'lift'))r.phase='won';
    if(!r.inver)cue(r,'extract');
    mark(r,'won');
  }else expose(r,r.targets.find(t=>t.id===target.id));
}
function positionSetPiece(r,f){
  if(r.site.id==='posten'){
    const gate=r.walls.find(w=>w.kind==='gate');
    const before=gate.lift;
    gate.lift=4.4*Math.min(1,f*1.87);
    if(before<2.1&&gate.lift>=2.1)r.flowDirty=true;
  }else if(r.site.id==='werft'){
    r.walls.find(w=>w.kind==='lift').lift=6*f;
  }else if(r.site.id==='dach'){
    const e=r.enemies.find(e=>e.role==='chief');
    e.y=(1-f)*7.3;
    if(f>=1)e.rope=false;
  }
}

// Manual counter. A shot uses the current magazine and the normal raycast.
// Camera motion never picks targets for ordinary, free-aim jump shots.
function clearCounter(r,e,kind){
  if(!e?.health||!e.active||e.rope||bossShield(r,e)||e.stagger>r.time)return false;
  if(e.aim?.rays&&kind!=='volley')return false;
  const d=distance(e,r);
  if(d<.45||d>19||kind==='kick'&&d>1.93)return false;
  const h=angle(r,e),y=kind==='vault'?1.79:1.28;
  const pitch=Math.atan((y-eyeHeight(r))/d);
  return sight(r,h,pitch).enemy===e;
}
function availableCounter(r,automatic){
  return r.phase==='active'&&!r.cine&&!r.reflex&&!r.awaitLanding&&
    (automatic||r.clock>=r.reflexAt)&&r.clock>=r.fireAt&&!r.loadAt&&r.life.ammo>0&&
    !r.jumpAge&&!r.fallSpeed&&r.jumpY===0&&r.rollUntil<=r.clock&&
    !r.lob.length&&
    !(r.train&&(r.train.alert||r.train.moving)&&Math.abs(r.x)<3.8)&&
    (!r.hazard||r.hazard.state==='rest'||r.hazard.state==='parked'&&!r.hazard.target);
}
export function reflexTarget(r){
  if(!availableCounter(r,false))return null;
  // Only a pending volley can be challenged. Once the first real round
  // leaves the barrel all of them must keep their original trajectories.
  const chief=r.enemies.find(e=>e.aim?.rays);
  if(chief){
    if(!chief.commander||chief.burst||r.time>=chief.aim.end||distance(r,chief)<2.5||
        r.life.ammo<salvoRounds(chief)||Math.cos(angle(r,chief)-r.heading)<.8||
        !clearCounter(r,chief,'volley'))return null;
    return {e:chief,kind:'volley'};
  }
  if(r.practice)return null;
  let choice=null,best=Infinity;
  for(const e of r.enemies){
    if(!e.active||!e.health)continue;
    const d=distance(r,e),face=Math.cos(angle(r,e)-r.heading);
    if(d>19||face<(d<=1.93?.24:.83))continue;
    const score=d*.08+(1-face)*6-(e.aim?.end ? .5 : 0);
    if(score>=best)continue;
    const kind=d<=1.93?'kick':e.armor||r.serial%3===2?'vault':'sway';
    if(clearCounter(r,e,kind)){choice={e,kind};best=score;}
  }
  return choice;
}
// Reserve a second *visible* line only at the start of an ordinary counter.
// It remains a bonus opportunity even if the player ignores it completely.
function crossTarget(r,c,e){
  if(r.life.ammo<2||c.scripted&&!r.inver||r.practice||!['sway','vault'].includes(c.kind)||
      e.commander||e.health>(c.kind==='vault'?129:76))return;
  let best=Infinity,second;
  for(const next of r.enemies){
    if(e===next||next.commander||next.armor||!next.active||!next.health||next.health>76)continue;
    const h=angle(r,next),cos=Math.cos(h-c.heading);
    const d=distance(r,next);
    if(d<3.3||cos<.24||cos>.975||Math.cos(h-r.heading)<.2)continue;
    const merit=d+Math.abs(cos-.78)*12;
    if(merit>=best||!clearCounter(r,next,'cross'))continue;
    best=merit;second=next.id;
  }
  return second;
}
function startCounter(r,input){
  if(r.reflex||r.cine)return false;
  let option,scripted=false;
  if(r.inver&&r.time-r.teamTime>.65&&availableCounter(r,true)){
    const scene=r.inver,first=scene.counterTeam!==r.team;
    // One opening per wave and a second only after normal play has resumed.
    // Brandt uses the same line checks, ammunition and manual shots as a
    // live volley. Taking him out early or breaking sight cancels the duel.
    if(first||r.time>=scene.secondAt){
      for(const e of r.enemies){
        if(!e.health||Math.cos(angle(r,e)-r.heading)<.45)continue;
        const d=distance(r,e);
        if(e.commander&&d>=2.5&&!e.burst&&r.life.ammo>=salvoRounds(e)&&clearCounter(r,e,'volley')){
          if(!e.aim?.rays)e.aim={rays:commandVolley(r,e)};
          option={e,kind:'volley'};
          break;
        }
        const overhead=e.armor||(first?r.team===1:r.team!==1);
        const kind=d<1.82?'kick':overhead?'vault':'sway';
        if((!option||d<distance(r,option.e))&&clearCounter(r,e,kind))option={e,kind};
      }
      if(option){
        scripted=true;scene.counterTeam=r.team;
        scene.secondAt=first&&r.team>0&&option.kind!=='volley'?r.time+3.2:Infinity;
      }
    }
  }
  if(r.site.id==='zentrale'&&r.team<3){
    const e=r.enemies[r.team],kind=['sway','kick','vault'][r.team];
    const deadline=r.team===1?4.2:3.5;
    if(!e.challenged&&e.health&&r.time-r.teamTime<deadline&&
      (kind!=='kick'||distance(r,e)<=1.57)&&availableCounter(r,true)&&clearCounter(r,e,kind)){
      option={e,kind};scripted=true;
    }
  }
  if(!option&&input.reflex)option=reflexTarget(r);
  if(!option)return false;
  const {e,kind}=option;
  const rays=kind==='volley'?e.aim.rays.map(ray=>({...ray,
    stop:blockRay(r,e.x,1.33,e.z,ray.u,ray.dy,ray.v,distance(r,e)+4).d})):null;
  e.aim=null;e.burst=0;e.challenged=true;e.heading=angle(e,r);e.stride=0;
  e.fireAt=r.time+1.62;
  r.insert=null;r.lastManual=r.clock;r.speed=0;r.quip=null;
  const c=openCounter(r,e,kind,scripted,rays);
  c.partner=crossTarget(r,c,e);
  if(r.inver&&r.team===2&&c.partner!=null)c.linked=true;
  if(kind!=='kick')e.shotAt=r.time;
  mark(r,'challenge',{e,kind});
  return true;
}
function resolveCounter(r,c,e){
  const kick=c.kind==='kick';
  if(!clearCounter(r,e,c.kind))return;
  if(kick){
    if(e.armor){e.armor=0;fragment(r,e.x,1.1,e.z,'visor',1,e);}
    harm(r,e,54,'kick',{x:e.x,y:1.27,z:e.z,offset:c.side*.14});
    if(e.health)c.pushed=0;
    r.stats.kicks++;mark(r,'karate',{e});
  }else{
    const h=r.heading,p=r.pitch;
    r.heading=angle(r,e);
    r.pitch=Math.atan(((c.kind==='vault'?1.79:1.28)-eyeHeight(r))/Math.max(.01,distance(r,e)));
    const hit=shoot(r,true);
    r.heading=h;r.pitch=p;
    if(hit!==e)return;
    r.stats.quick++;
    if(c.kind==='follow')r.stats.follow++;
  }
  if(c.gold){r.stats.perfect++;mark(r,'perfect');}
  const finish=c.salvo&&!e.health;
  const pair=c.kind==='cross'&&!e.health;
  const bonus=(finish?500:pair?400:kick?150:c.kind==='follow'?350:180)+(c.gold?250:0);
  c.award=bonus;r.score+=bonus;r.styleAt=r.clock;
  r.styleText=(finish?'Salve gebrochen':pair?'Kreuzfeuer':c.gold?'Perfekt':kick?'Wirbeltritt':c.kind==='follow'?'Doppelpack':'Konter')+' · +'+bonus;
  if(pair){r.stats.pairs++;mark(r,'pair',{e,side:c.side});}
  c.impactAt=r.clock;
  if(finish){r.stats.duels++;mark(r,'counter',{e});}
  if(!c.salvo||finish)quip(r,c.repeated?'reverse':c.kind);
  c.connected=true;
}
function stepCounter(r,press,real){
  const c=r.reflex,e=r.enemies[c.id];
  r.clock+=real;
  // Stopped in the aiming window, then advance a fraction of a second
  // through contact. No extra AI, collision or live player input tick.
  // Slow the tracer and the body together. The opening to react still
  // measures wall time and every round requires a separate press.
  const dodge=r.inver&&!r.stillCuts&&c.phase==='move'&&!['kick','follow'].includes(c.kind);
  const flip=c.kind==='vault'||c.salvo?.index===1;
  const apex=dodge?Math.sin(Math.PI*clamp(c.anim/c.length,0,1))**2:0;
  const actionTime=real*(1-(flip?.82:.69)*apex);
  const dt=actionTime*(c.phase==='wait'?.032:c.hit?.74:.31);
  r.time+=dt;
  if(r.track!=null)r.track+=dt*expressSpeed;
  debris(r,dt);
  const event=advanceCounter(c,press,actionTime);
  // Integrate the recoil along the floor. The target's feet, hit box,
  // shadow and the camera all follow the same collision-checked position.
  if(c.kind==='kick'&&c.pushed!=null&&e.health){
    const desired=1.08*(1-(1-clamp((c.anim-.438)/.36,0,1))**2);
    const u=Math.sin(c.heading),v=Math.cos(c.heading);
    while(c.pushed<desired){
      const m=Math.min(.115,desired-c.pushed);
      if(r.enemies.some(o=>o!==e&&o.health&&Math.hypot(o.x-e.x-u*m,o.z-e.z-v*m)<.84)){c.pushed=1.08;break;}
      move(r,e,u*m,v*m,.4);
      c.pushed+=m;
    }
  }
  if(event==='tick')mark(r,'ready');
  if(event==='again')mark(r,'challenge',{e,kind:c.kind});
  if(event==='start')mark(r,'weave',{kind:c.kind,side:c.side});
  if(event==='impact')resolveCounter(r,c,e);
  if(event==='miss'&&c.kind==='cross'){
    // No return shot on an expired bonus. Keep the first hit and any retry.
    c.length=.28;
    r.styleAt=r.clock;r.styleText='Bonus verpasst';
    return;
  }
  if(event==='miss'){
    if(r.retry){
      r.retry=false;c.repeated=true;
      c.phase='rewind';c.difficulty=r.mode;c.length=.59;
      mark(r,'rewind');
      return;
    }
    r.stats.late++;
    injure(r,c.salvo?23:r.mode==='risk'?16:11,e,opponentName(e));
    if(!r.health){r.reflex=null;return;}
    e.fireAt=r.time+1.06;
    r.styleAt=r.clock;r.styleText='Zu spät';quip(r,'miss');
    mark(r,'late',{e});
  }
  if(event!=='end')return;
  if(c.partner!=null&&c.connected&&(c.gold||c.linked)&&!c.repeated&&!e.health&&r.life.ammo&&
      clearCounter(r,r.enemies[c.partner],'cross')){
    const next=r.enemies[c.partner];
    next.heading=angle(next,r);next.stride=0;
    crossCounter(r,next);
    mark(r,'challenge',{e:next,kind:'cross',side:r.reflex.side});
    return;
  }
  if(c.salvo&&c.connected&&c.salvo.index+1<c.salvo.count&&
      r.life.ammo&&clearCounter(r,e,'volley')){
    advanceSalvo(r);e.shotAt=r.time;
    mark(r,'challenge',{e,kind:'volley',beat:c.salvo.index});
    return;
  }
  if(c.kind==='kick'&&c.connected&&e.health>0&&r.life.ammo&&clearCounter(r,e,'follow')){
    c.connected=false;followCounter(r);
    e.shotAt=r.time;
    mark(r,'challenge',{e,kind:'follow'});
    return;
  }
  if(e.health)e.stagger=r.time+.48;
  r.reflex=null;r.reflexAt=r.clock+6.2;r.lastManual=r.clock;
  r.waitRelease=r.fireHeld;
  if(r.phase==='active')reinforcements(r);
}

function stepHero(r,input,real,dt){
  if(r.loadAt&&r.clock>=r.loadAt){
    const id=r.life.item,capacity=arsenal[id].mag-r.clips[id];
    const add=id==='mg'?Math.min(r.reserve,capacity):capacity;
    if(id==='mg')r.reserve-=add;
    r.clips[id]+=add;r.life.ammo=r.clips[id];r.loadAt=0;
    mark(r,'loaded');
  }
  if(input.change)changeGun(r);
  if(input.reload)reload(r);
  if(input.view)r.first=!r.first;
  r.heading+=(input.turn||0)*real*2.37;
  r.pitch=clamp(r.pitch+(input.tilt||0)*real*1.5,-.76,.62);
  if(r.jumpAge>0){
    r.jumpAge+=dt;
    if(r.jumpAge>=flightSpan){
      r.jumpAge=0;r.jumpY=Math.max(surface(r),r.jumpBase);r.landAt=r.clock;
      if(r.leap)mark(r,'landing',{hits:r.leap.hits});
      r.leap=null;
    }else{
      const f=r.jumpAge/flightSpan;
      r.jumpY=Math.max(surface(r),r.jumpBase+4*f*(1-f)*(r.leap?1.73:1.22));
    }
  }
  if(input.roll&&canSpin(r)){
    const side=Math.sign(input.strafe||0)||r.leap.side;
    r.leap.spin={side,at:r.clock-real,heading:r.heading,scored:false};
    r.rollReady=r.clock+1.81;
    mark(r,'spin',{side});
  }else if(input.roll&&!r.jumpAge&&!r.fallSpeed&&r.rollReady<=r.clock){
    r.rollUntil=r.clock+.423;r.rollReady=r.clock+1.81;
    r.rollDir=Math.sign(input.strafe||0)||-(r.rollDir||-1);
    mark(r,'roll');
  }
  const tumbling=r.rollUntil>r.clock;
  const u=Math.sin(r.heading),v=Math.cos(r.heading);
  const right=tumbling?r.rollDir:input.strafe||0,forward=tumbling?0:input.forward||0;
  const speed=tumbling?9.93:input.sprint?7.44:5.21;
  const scale=speed*dt/Math.max(1,Math.hypot(right,forward));
  const dive=r.leap&&!input.strafe?r.leap.side*Math.sin(Math.PI*r.jumpAge/flightSpan)*dt*1.9:0;
  let dx=(u*forward-v*right)*scale-v*dive,dz=(v*forward+u*right)*scale+u*dive;
  const spin=r.leap?.spin;
  if(spin){
    const slide=spin.side*2.55*(spinProgress(r)-spinProgress(r,r.clock-real));
    dx-=Math.cos(spin.heading)*slide;dz+=Math.sin(spin.heading)*slide;
  }
  let moved=0;
  if(dx||dz){
    moved=move(r,r,dx,dz,.36,r.jumpY);
    for(const e of r.enemies){
      if(!e.health||e.rope||Math.abs(e.x-r.x)>.93||Math.abs(e.z-r.z)>.93)continue;
      const d=distance(e,r);
      if(d>.83||d<.0001)continue;
      move(r,r,(r.x-e.x)*(.83-d)/d,(r.z-e.z)*(.83-d)/d,.36,r.jumpY);
    }
  }
  if(r.jumpY>0){
    const floor=surface(r);
    if(r.jumpAge&&!r.vaulted&&floor>r.jumpBase){
      r.vaulted=true;r.stats.vaults++;r.score+=40;
      mark(r,'vault');
    }
    if(!r.jumpAge){
      if(r.jumpY>floor){
        r.fallSpeed+=18.8*dt;
        r.jumpY=Math.max(floor,r.jumpY-r.fallSpeed*dt);
      }
      if(r.jumpY<=floor&&r.fallSpeed){
        r.fallSpeed=0;r.landAt=r.clock;mark(r,'landing',{hits:0});
      }
    }
  }
  if(Math.floor(r.walk/1.54)!==Math.floor((r.walk+moved)/1.54)&&!r.jumpAge&&!tumbling)mark(r,'step');
  r.walk+=moved;r.speed=moved/Math.max(.00001,dt);
  r.strafe=right;
  if(input.toss)toss(r);
  if(input.fire&&!r.waitRelease||input.use&&r.leap)shoot(r);
  if(input.use&&!r.leap&&!r.cine&&!r.awaitLanding&&r.phase==='active')use(r);
  if(input.fire||input.toss||input.use||input.roll||input.jump||input.change)r.lastManual=r.clock;
  for(const p of r.supplies)pickup(r,p);
  for(const p of r.drops)pickup(r,p);
}

function physics(r,input,real){
  r.clock+=real;
  if(input.jump&&!r.jumpAge&&!r.fallSpeed&&r.rollUntil<=r.clock){
    r.jumpAge=.00001;r.jumpBase=r.jumpY;r.vaulted=false;
    if(r.autoFocus&&r.clock>=r.focusUntil){
      launchFocus(r,input.strafe);
      r.focusUntil=r.clock+5;
      mark(r,'focus');
    }else mark(r,'hop');
  }
  const breath=r.inver?r.clock-r.inver.closeAt:Infinity;
  if(breath>=1.65&&breath<4.8)r.health=Math.max(36,r.health);
  const dt=focusStep(r,real)*(breath<1.65?.24+.76*(breath/1.65)**2:1);
  r.time+=dt;
  if(r.track!=null)r.track+=dt*expressSpeed;
  if(r.twist&&r.time-r.twistAt<2.1){
    if(r.time-r.twistAt<=1.65&&r.time-r.twistAt+dt>1.65)r.flowDirty=true;
    positionSetPiece(r,Math.min(1,(r.time-r.twistAt)/1.65));
  }
  crossing(r,dt);
  if(r.site.id==='express'&&!r.hazard&&r.time>=r.signalAt)startIncident(r);
  if(r.hazard&&r.phase==='active')incidentStep(r);
  if(r.phase!=='active')return;
  stepHero(r,input,real,dt);
  if(r.cine||r.phase!=='active')return;
  if(r.flowAt<=r.time||r.flowDirty)buildFlow(r);
  for(const e of r.enemies)guardedMove(r,e,dt);
  incoming(r,dt);
  if(r.phase!=='active')return;
  grenades(r,dt);
  debris(r,dt);
  if(r.phase==='active'&&!r.cine)reinforcements(r);
  if(r.phase==='active'&&!r.cine&&!r.practice)inserts(r);
}
// Bound physics steps on slower devices. Edge actions are consumed exactly
// once, continuous movement and held triggers are sampled in each substep.
export function stepOperation(r,input={},seconds=1/60){
  r.frame++;
  if(r.events.length>128)r.events.splice(0,r.events.length-128);
  const dt=clamp(seconds,0,.12);
  if(r.drive){
    if(stepMotorway(r,input,dt)){
      r.inver.parked=r.drive.lane;
      r.drive=null;
      mark(r,'bridge');
      cue(r,'arrival');
    }
    return;
  }
  if(r.cine){
    const c=r.cine;c.elapsed+=dt;
    if(r.track!=null){
      const brake=c.kind==='extract'?clamp((c.elapsed-1.08)/1.89,0,1):0;
      r.track+=dt*expressSpeed*(1-brake);
    }
    if(c.kind==='arrival'&&!input.skip){
      for(const [beat,at] of [1.49,1.91,2.32].entries())
        if(c.elapsed>=at&&c.elapsed-dt<at)mark(r,'advance',{beat});
    }
    if(c.kind==='extract'&&!input.skip){
      const times={werft:[.86,1.59,2.01],linie:[.45,2.19,2.99],express:[.63,1.08,2.47],
        dach:[.32,1.41,2.4],posten:[.34,1.63,2.35],zentrale:[.21,1.02,2.29]};
      for(const [beat,at] of times[r.site.id].entries())
        if(c.elapsed>=at&&c.elapsed-dt<at)mark(r,'outro',{beat});
    }
    if(c.kind==='twist')positionSetPiece(r,clamp((c.elapsed-.23)/(c.duration-.52),0,1));
    if(input.skip||c.elapsed>=c.duration)skipCue(r);
    return;
  }
  if(r.phase!=='active'||!dt)return;
  const press=input.use&&!r.actionHeld||input.fire&&!r.fireHeld||input.trigger&&!r.triggerHeld;
  r.triggerHeld=!!input.trigger;
  r.actionHeld=!!input.use;
  r.fireHeld=!!input.fire;
  if(!r.fireHeld)r.waitRelease=false;
  // The press starting a move cannot also perform it. Holding a trigger
  // across a prompt never supplies the next required button press.
  if(r.reflex){stepCounter(r,press,dt);return;}
  if(startCounter(r,input))return;
  const steps=Math.ceil(dt*60);
  for(let i=0;i<steps;i++){
    physics(r,i===0?input:{strafe:input.strafe,forward:input.forward,sprint:input.sprint,
      turn:input.turn,tilt:input.tilt,fire:input.fire},dt/steps);
    if(r.phase!=='active'||r.cine)break;
  }
}
