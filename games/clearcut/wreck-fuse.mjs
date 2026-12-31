// Vehicle fires use simulation time. Menus, calls and a suspended tab freeze
// the rescue window; resuming a save never rerolls the five seconds.
export const escapeSeconds=5;
const radius=5.5;
export function queueFire(s,v,driver){
  const until=s.time+escapeSeconds;
  v.burnUntil=until;
  const fire={vehicle:v,until};
  if(driver)fire.driver=driver;
  (s.pendingWrecks??=[]).push(fire);
  s.saveDue=true;
}
export function restoreFires(s,saved){
  if(saved.wreckSurvivor===true&&s.health===1&&!s.emergency)s.wreckSurvivor=true;
  if(!Array.isArray(saved.fuses))return;
  const fleet=[s.parked,...s.fleet];
  for(const row of saved.fuses.slice(0,fleet.length)){
    if(!Number.isFinite(row?.left)||row.left<=0||row.left>escapeSeconds||typeof row.id!=='string')continue;
    const v=fleet.find(v=>(v.vehicleId??'starter')===row.id);
    if(!v||v.damage<100||v.burnUntil!=null)continue;
    v.burnUntil=s.time+row.left;
    v.wreckAt=v.burnUntil-escapeSeconds;
    (s.pendingWrecks??=[]).push({vehicle:v,until:v.burnUntil});
  }
}
export function saveFires(s){
  const saved={};
  if(s.wreckSurvivor&&s.health===1)saved.wreckSurvivor=true;
  if(!s.pendingWrecks?.length)return saved;
  const fuses=[];
  for(const {vehicle:v,until} of s.pendingWrecks){
    if(v.burnUntil===until&&v.damage>=100&&(v===s.parked||s.fleet.includes(v)))
      fuses.push({id:v.vehicleId??'starter',left:Math.max(.001,Math.min(escapeSeconds,until-s.time))});
  }
  if(fuses.length)saved.fuses=fuses;
  return saved;
}
// A reused traffic slot cannot set its replacement on fire. Keep newly
// triggered chain reactions outside this frame's processing budget.
export function takeFires(s){
  const queue=s.pendingWrecks,events=[];
  let keep=0;
  for(const task of queue){
    const {vehicle:v,until,driver}=task;
    if(v.burnUntil!==until)continue;
    if(v.damage<100){
      // A cancelled fire cannot keep an otherwise usable vehicle locked.
      delete v.burnUntil;
      delete v.wreckAt;
      continue;
    }
    if(until>s.time+1e-7||events.length===4){queue[keep++]=task;continue;}
    delete v.burnUntil;
    v.wreckAt=s.time;
    if(s.rating!=='brutal'||s.interior)continue;
    const {x,z}=v;
    const occupied=s.inCar&&s.parked===v;
    events.push({kind:'vehicle',vehicleId:v.vehicleId??v.id??'starter',x,z,radius,at:s.time,occupied,driver});
    if(occupied&&s.health>0){
      s.health=1;s.wreckSurvivor=true;s.blastGrace=s.time+.45;s.speed=0;
      s.events.push({type:'notification',text:'1 LP · Motor ausgebrannt. Jetzt verarzten!'});
    }
    if(Math.hypot(x-s.x,z-s.z)<32)s.collision={kind:'blast',x,z,speed:22,wreck:true,at:s.time};
  }
  queue.length=keep;
  return events;
}
export function closestFire(s){
  if(!s.pendingWrecks?.length||s.interior||s.onRoof||s.arrest||s.defeat||s.emergency||s.rating!=='brutal')return null;
  let best;
  for(const fire of s.pendingWrecks){
    const {vehicle:v,until}=fire;
    if(v.burnUntil!==until||v.damage<100)continue;
    const aboard=s.inCar&&v===s.parked;
    if(!aboard&&Math.hypot(s.x-v.x,s.z-v.z)>radius+1.5)continue;
    if(aboard||!best||until<best.until)best=fire;
    if(aboard)break;
  }
  return best;
}
export function fireWarning(node,sound){
  const amount=node.querySelector('b'),action=node.querySelector('strong');
  let last='';
  return (s,english)=>{
    const fire=closestFire(s);
    if(!fire){
      if(last){node.hidden=true;last='';}
      return;
    }
    const left=Math.max(.001,fire.until-s.time),seconds=Math.ceil(left);
    const aboard=s.inCar&&s.parked===fire.vehicle;
    const next=[seconds,aboard,english].join('-');
    node.style.setProperty('--left',String(left/escapeSeconds));
    if(last===next)return;
    amount.textContent=seconds+' s';
    action.textContent=english?(aboard?'Get out!':'Move away!'):(aboard?'Aussteigen!':'Abstand halten!');
    node.hidden=false;
    if(!last||seconds<=2)sound.play('notice');
    last=next;
  };
}
