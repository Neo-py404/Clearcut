import {stepOperation} from './operations.mjs';

// Keep three short input windows and a single winning take in memory. A
// checkpoint includes navigation and random-sequence counters, so the same
// commands give the same hit, shell casings and splash on a slower display.
// Neither a screen recording nor a camera/microphone permission is needed.
const pre=1.46,post=1.38;
const copy=run=>structuredClone({...run,events:[]});

function merit(r,before){
  const air=r.stats.air-before.air,frags=r.stats.kills-before.kills;
  if(!frags)return;
  const hit=r.contact?.hit;
  const blast=r.stats.blast>before.blast,boss=hit?.role==='chief',spin=r.stats.spins>before.spins;
  const counter=r.reflex?.connected;
  const pair=counter&&r.reflex.kind==='cross';
  const value=frags*110+air*91+Math.min(7,r.leap?.hits||0)*54+Math.min(10,r.combo)*6+
    (counter?(pair?490:r.reflex.kind==='follow'?410:190):0)+
    (blast?81:0)+(boss?216:0)+(spin?135:0)+(r.contact?.head?25:0);
  const title=pair?'Kreuzfeuer':counter?(r.reflex.salvo?'Salvenkonter · '+hit.commander:r.reflex.kind==='follow'?'Tritt und Nachschuss':r.reflex.kind==='vault'?'Luftwechsel':'Kugelzeit'):
    boss?hit.commander+' am Boden':spin?'Luftrolle':air&&r.leap?.hits>1?'Luftserie ×'+r.leap.hits:
    air?'Treffer im Flug':blast?'Druckwelle':r.combo>1?'Serie ×'+r.combo:r.contact?.head?'Volltreffer':'Gegenangriff';
  return {value,title,actor:hit?.id,at:r.clock,lead:pair?r.reflex.firstHit-.24:r.clock-pre};
}
function playStep(r,command){
  r.heading=command.heading;r.pitch=command.pitch;r.touch=command.touch;
  r.autoFocus=command.autoFocus;r.cutMode=command.cuts;
  stepOperation(r,command.input,command.dt);
}

export function createRecorder(){
  let windows=[],take=null,filling=false;
  let enabled=typeof structuredClone==='function';
  const split=()=>{windows=[];filling=false;};
  function clear(){
    split();
    take=null;
  }
  function step(r,input,seconds){
    if(r.cine||r.phase!=='active'||!enabled||!(seconds>0)){
      if(r.cine)split();
      stepOperation(r,input,seconds);
      return;
    }
    if(!windows.length||r.clock-windows.at(-1).state.clock>=1.12){
      // A browser that cannot clone this particular world must still play.
      try{windows.push({state:copy(r),commands:[]});}
      catch{clear();enabled=false;stepOperation(r,input,seconds);return;}
      if(windows.length>3)windows.shift();
    }
    const dt=Math.min(.12,seconds);
    const command={input:{...input},dt,heading:r.heading,pitch:r.pitch,touch:r.touch,
      autoFocus:r.autoFocus,cuts:r.cutMode};
    windows.at(-1).commands.push(command);
    const before={kills:r.stats.kills,air:r.stats.air,blast:r.stats.blast,spins:r.stats.spins};
    stepOperation(r,input,dt);
    if(filling){
      take.commands.push(command);
      if(r.clock>=take.at+post)filling=false;
    }
    const shot=merit(r,before);
    if(shot&&(!take||shot.value>take.value)){
      const from=Math.max(windows[0].state.clock,Math.min(r.clock-pre,shot.lead));
      const clips=windows.slice(windows.findLastIndex(w=>w.state.clock<=from));
      take={...shot,origin:clips[0].state,from,commands:clips.flatMap(w=>w.commands)};
      filling=true;
    }
    if(r.cine||r.phase!=='active')split();
  }
  function play(){
    if(!take)return null;
    const {origin,commands,at,title,actor,from}=take;
    const r=copy(origin);
    let index=0,elapsed=0;
    while(index<commands.length&&r.clock<from){
      playStep(r,commands[index++]);
      r.events.length=0;
    }
    // Replay an independent simulation. It has no profile, saving callback
    // or payout path. Do not enable a queued full-length cut in the replay.
    const start=r.clock;
    function advance(dt){
      const speed=Math.abs(r.clock-at)<.32?.54:.89;
      elapsed+=Math.min(.12,dt)*speed;
      for(;index<commands.length&&r.clock<start+elapsed;){
        playStep(r,commands[index++]);
        if(r.cine||r.phase!=='active')break;
      }
      r.cine=null;
      return index<commands.length&&!r.cine&&r.phase==='active';
    }
    return {run:r,at,actor,title,advance};
  }
  return {step,play,clear,split,get ready(){return !!take;},get title(){return take?.title??'';}};
}
