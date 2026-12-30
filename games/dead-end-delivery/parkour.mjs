import { BLOCK, buildingsFor } from './map.mjs';
import { groundReach } from './habitat.mjs';
import { legInjury } from './injuries.mjs';

const limit=.36;
const clamp=t=>Math.min(1,Math.max(0,t));

// This is the same face numbering used by the street mesh and camera.
export function hasAwning(b,face) {
  if(b.tower||face===3)return false;
  if((face===0||face===2)&&(b.landmark==='pizzeria'||b.landmark==='gym'))return true;
  return !b.civic && b.id!=='b:-1:0:0' && (b.palette+face)%3===0;
}

function eligible(s){
  return s.film?.scene==='free'&&!s.inCar&&!s.interior&&!s.onRoof&&!s.climb&&!s.seat&&!s.swimming&&
    !s.dizzy&&!s.aiming&&!s.carrying&&!s.leap&&!s.busRide&&!s.onTrain&&!s.downhill&&!s.crossing&&
    !s.swing&&!s.skateSession&&!s.ferry&&!s.plunge&&!s.jail&&!s.arrest&&!s.defeat&&!s.emergency&&
    !s.parkRound&&!s.construction?.operating&&s.knockedAt==null&&!legInjury(s)&&s.time-s.riseAt>=.65;
}

// Contact follows a building face, never a traffic capsule, a tree or a
// person. Keep the camera heading intact when gliding along a diagonal wall.
function besideWall(s){
  const reach=groundReach(s.x,s.z,1.15);
  const vx=Math.sin(s.heading),vz=Math.cos(s.heading);
  for(let i=Math.floor((s.x-reach)/BLOCK);i<=Math.floor((s.x+reach)/BLOCK);i++){
    for(let j=Math.floor((s.z-reach)/BLOCK);j<=Math.floor((s.z+reach)/BLOCK);j++){
      for(const b of buildingsFor(i,j)){
        const x=s.x-b.x,z=s.z-b.z;
        const dx=Math.abs(x)-b.w/2,dz=Math.abs(z)-b.d/2;
        if(b.h<3.8||s.siteDamage?.closed?.[b.id]||Math.max(dx,dz)>1.13||Math.min(dx,dz)>-.15)continue;
        const nx=dx>0?Math.sign(x):0,nz=dz>0?Math.sign(z):0;
        if(!b.style&&hasAwning(b,nx>0?3:nx<0?2:nz>0?1:0))continue;
        const dot=vx*nx+vz*nz;
        if(dot>.39||dot<-.92||Math.max(dx,dz)<.46)continue;
        const tx=nx?0:Math.sign(vx),tz=nz?0:Math.sign(vz);
        return {nx,nz,tx,tz,side:tx*nz-tz*nx,x:s.x,z:s.z,at:s.time,
          edge:nx?b.z+tz*(b.d/2-.19):b.x+tx*(b.w/2-.19),gap:Math.max(dx,dz)};
      }
    }
  }
}

export function parkourBoost(s){
  const p=s.parkour;
  if(!p||s.time-p.at>4.6||!eligible(s))return 0;
  return Math.max(0,p.value-Math.max(0,s.time-p.at-.82)*.097);
}

function reward(s,kind,amount){
  const current=parkourBoost(s);
  s.parkour={at:s.time,kind,count:current?s.parkour.count+1:1,value:Math.min(limit,current+amount)};
}

// A single takeoff can earn one wall contact and one deliberate push-off.
// The live jump owns all temporary data. Saves use the normal safe footing.
export function parkourStep(s,sprint,kick,dt){
  const ground=s.jumpGround;
  if(!ground||!s.jumpAge)return;
  if(!eligible(s)){
    delete ground.run;
    return;
  }
  if(!ground.run&&sprint&&s.jumpAge<.08)ground.run={};
  const p=ground.run;
  if(!p)return;
  if(!sprint)p.stopped=true;
  if(!p.wall&&!p.released&&!p.stopped&&s.jumpAge>=.11&&s.jumpAge<.47){
    p.wall=besideWall(s);
  }
  const w=p.wall;
  if(!w)return;
  const elapsed=s.time-w.at;
  const travel=(s.x-w.x)*w.tx+(s.z-w.z)*w.tz;
  const tangent=w.tx*Math.sin(s.heading)+w.tz*Math.cos(s.heading);
  const edge=(w.edge-(w.nx?s.z:s.x))*(w.nx?w.tz:w.tx);
  if(!p.earned&&travel>1.12){
    p.earned=true;
    reward(s,'wall',.13);
  }
  if(p.stopped||tangent<.31||edge<=.14||elapsed>=1.14||kick||elapsed>.16&&s.speed<1){
    if(kick&&p.earned){
      p.kick={at:s.time,nx:w.nx,nz:w.nz};
      reward(s,'kick',.095);
    }
    p.wall=null;
    p.released=true;
    return;
  }
  // Suspend the normal descent during contact. On release the same jump
  // resumes, including the existing clearance, landing and rescue checks.
  s.jumpAge=Math.min(s.jumpAge,.398-dt);
}

export function parkourLift(s){
  const p=s.jumpGround?.run;
  if(!p)return 0;
  const w=p.wall;
  if(w)p.lift=.45*clamp((s.time-w.at)*3.6);
  const kick=p.kick?Math.sin(Math.PI*clamp((s.time-p.kick.at)/.4))*.49:0;
  return ((p.lift||0)+kick)*clamp((.8-s.jumpAge)/.31);
}

export function parkourVelocity(s,forward){
  const p=s.jumpGround?.run,w=p?.wall;
  if(w){
    const gap=w.gap+(s.x-w.x)*w.nx+(s.z-w.z)*w.nz;
    const adjust=Math.min(2,Math.max(0,gap-.58)*8);
    const speed=forward*1.14;
    return {x:w.tx*speed-w.nx*adjust,z:w.tz*speed-w.nz*adjust};
  }
  if(p?.kick){
    const k=p.kick,force=8.2*clamp(1-(s.time-k.at)/.49);
    return {x:Math.sin(s.heading)*forward*.75+k.nx*force,z:Math.cos(s.heading)*forward*.75+k.nz*force};
  }
}

export function landedParkour(s,clear){
  const g=s.jumpGround,p=g?.run;
  if(!p||p.stopped||p.earned||!clear||!eligible(s)||Math.hypot(g.x-s.x,g.z-s.z)<4.1)return;
  reward(s,p.vault?'vault':'jump',p.vault?.13:.085);
}

export function parkourPose(s,figure){
  const p=s.jumpGround?.run,w=p?.wall;
  if(!p||figure.pose!=='jump')return;
  if(w){
    const weight=clamp((s.time-w.at)*6);
    figure.wallSide=w.side;
    figure.wallBeat=(s.time-w.at)*15.2;
    figure.heading=Math.atan2(w.tx,w.tz);
    figure.bank=w.side*weight*(s.stillCuts?8:21);
    figure.contactShadow={lift:figure.jumpY,offset:0};
  }else if(p.kick){
    const t=clamp((s.time-p.kick.at)/.4);
    figure.bank=(s.stillCuts?0:17)*Math.sin(Math.PI*t)*
      Math.sign(p.kick.nx*Math.cos(s.heading)-p.kick.nz*Math.sin(s.heading));
    figure.contactShadow={lift:figure.jumpY,offset:0};
  }
}

const labels={wall:'Wandlauf',kick:'Wandsprung',jump:'Weitsprung',vault:'Hürde'};
const english={wall:'Wall run',kick:'Kick-off',jump:'Long jump',vault:'Vault'};
let meter,title,fill,prompt;
export function paintParkour(s,travel,touch,en){
  const w=s.jumpGround?.run?.wall;
  const boost=parkourBoost(s);
  const hint=!w&&!s.jumpAge&&eligible(s)&&s.speed>3&&besideWall(s);
  if(!w&&!boost&&!hint){
    if(meter)meter.hidden=true;
    return;
  }
  if(!meter){
    meter=document.createElement('div');
    meter.id='parkour-meter';
    title=document.createElement('strong');
    fill=document.createElement('i');
    prompt=document.createElement('span');
    meter.append(title,fill,prompt);
    travel.after(meter);
  }
  const key=touch?(en?'Jump':'Springen'):(en?'Space':'Leertaste');
  const sprint=touch?'Sprint':en?'Shift':'Umschalt';
  const kind=w?'wall':s.parkour?.kind;
  const word=boost||w?(en?english:labels)[kind]:'Parkour';
  const desc=w?key+(en?' · Push off':' · Abstossen'):hint?
    sprint+' + '+key+(en?' · Wall run':' · Wandlauf'):'';
  const text=word+(boost?' ×'+s.parkour.count+'  +'+Math.round(boost*100)+' %':'');
  if(title.textContent!==text)title.textContent=text;
  if(prompt.textContent!==desc)prompt.textContent=desc;
  fill.hidden=!boost;
  fill.style.transform='scaleX('+boost/limit+')';
  meter.hidden=false;
}
