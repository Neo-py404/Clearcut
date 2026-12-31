// One phone-friendly Web Audio graph. The category faders are independent
// from the temporary changes made by speech, cover and radio transitions.
import {sampleRate,samples,bankFrames} from './sound-bank.mjs';
import {masterLevel} from './preferences.mjs';

export const mixDefaults=Object.freeze({musicMix:74,effectsMix:85,cityMix:78,menuMix:70,filmMix:90});
const limit=(v,a,b)=>Math.max(a,Math.min(v,b));
export function mixValue(prefs,key){
  return limit(Number.isFinite(prefs?.[key])?prefs[key]:mixDefaults[key],0,100);
}
// Applied before routing so native film and MP3 fallback mix identically.
export const gainFor=(prefs,key)=>masterLevel(prefs)*(mixValue(prefs,key)/100)**2;
export function steer(param,value,time,lag=.024){
  if(!param)return;
  if(lag&&param.setTargetAtTime)param.setTargetAtTime(value,time,lag);
  else if(param.setValueAtTime)param.setValueAtTime(value,time);
  else param.value=value;
}
export async function readSounds(audio,host){
  if(!host?.fetch||!audio.decodeAudioData)return null;
  const response=await host.fetch(new URL('./assets/westkai.wav',import.meta.url));
  if(!response.ok)throw new Error('Sound bank HTTP '+response.status);
  const bank=await audio.decodeAudioData(await response.arrayBuffer());
  if(!Number.isFinite(bank?.duration)||Math.abs(bank.duration-bankFrames/sampleRate)>.002||
    bank.numberOfChannels!==1)throw new Error('Incomplete sound bank');
  return bank;
}

const groups=['effects','music','city','menu','film'];
// The receiver has a separate voice budget, but still uses the music fader.
const caps={effects:13,music:14,radio:16,city:10,menu:5,film:4};
export function createStage(audio,prefs={}){
  const master=audio.createGain(),bus={},duck={},live=new Set(),beds=new Map();
  const limiter=audio.createDynamicsCompressor?.();
  master.gain.value=1.04;
  if(limiter){
    limiter.threshold.value=-11;
    limiter.knee.value=8;
    limiter.ratio.value=8;
    limiter.attack.value=.003;
    limiter.release.value=.18;
    master.connect(limiter).connect(audio.destination);
  }else master.connect(audio.destination);
  for(const group of groups){
    bus[group]=audio.createGain();
    duck[group]=audio.createGain();
    bus[group].connect(duck[group]).connect(master);
  }
  const score=audio.createGain();
  score.connect(bus.music);
  let buffer=null,off=false,spoken=false,radio=false;
  function configure(p,instant=false){
    for(const group of groups){
      const value=gainFor(p,group+'Mix');
      const param=bus[group].gain;
      if(!value)param.cancelScheduledValues?.(audio.currentTime);
      steer(param,value,audio.currentTime,instant||value===0?0:.017);
    }
  }
  configure(prefs,true);
  function narration(active){
    steer(duck.film.gain,active?.61:1,audio.currentTime,.018);
  }
  function dialogue(talk,station){
    const now=audio.currentTime;
    if(talk!==spoken){
      spoken=talk;
      const lag=talk ? .044 : .43;
      steer(duck.music.gain,talk?.35:1,now,lag);
      steer(duck.city.gain,talk?.31:1,now,lag);
      steer(duck.effects.gain,talk?.79:1,now,lag);
    }
    if(radio!==station){
      radio=station;
      steer(score.gain,station?0:1,now,station?.072:.42);
    }
  }
  function forget(v){
    if(!live.delete(v))return;
    v.src.onended=null;
    v.src.disconnect();
    v.level.disconnect();
    v.balance?.disconnect();
    if(v.slot&&beds.get(v.slot)===v)beds.delete(v.slot);
  }
  function release(v,fade=0){
    if(!v)return;
    const now=audio.currentTime;
    if(fade>0&&v.start<now){
      v.level.gain.cancelScheduledValues(now);
      steer(v.level.gain,0,now,fade*.23);
      v.src.stop(now+fade);
      if(v.slot&&beds.get(v.slot)===v)beds.delete(v.slot);
    }else{
      try{v.src.stop(now);}catch{/* Ended between ticks. */}
      forget(v);
    }
  }
  function space(group){
    let oldest,count=0;
    for(const v of live){
      if(v.group!==group)continue;
      count++;
      if(!v.slot&&!oldest)oldest=v;
    }
    if(count<caps[group])return true;
    if(!oldest)return false;
    release(oldest);
    return true;
  }
  function trigger(name,volume,options={}){
    const sample=samples[name];
    const {group='effects',pitch=1,pan=0,delay=0,slot,fadeIn=.002}=options;
    const out=group==='radio'?options.receiver:group==='music'?score:bus[group];
    if(!buffer||off||!out||!sample||!(volume>0)||!(pitch>0)||!space(group))return null;
    const src=audio.createBufferSource(),level=audio.createGain();
    const balance=audio.createStereoPanner?.();
    src.buffer=buffer;
    src.playbackRate.value=pitch;
    const [i,n]=sample, from=i/sampleRate;
    const at=audio.currentTime+Math.max(0,delay);
    const duration=Math.min(n/(sampleRate*pitch),options.length??Infinity);
    const g=level.gain,peak=limit(volume,0,1.8);
    g.setValueAtTime(.00001,at);
    g.linearRampToValueAtTime(peak,at+Math.min(fadeIn,duration*.25));
    if(slot){
      src.loop=true;
      src.loopStart=from;
      src.loopEnd=from+n/sampleRate;
    }else{
      const tail=Math.min(duration*.45,options.tail??.012);
      g.setValueAtTime(peak,at+duration-tail);
      g.linearRampToValueAtTime(0,at+duration);
    }
    src.connect(level);
    if(balance){
      balance.pan.value=limit(pan,-1,1);
      level.connect(balance).connect(out);
    }else level.connect(out);
    const v={src,level,balance,group,name,slot,start:at,volume,pitch,pan};
    live.add(v);
    if(slot)beds.set(slot,v);
    src.onended=()=>{forget(v);options.ended?.();};
    src.start(at,from);
    if(!slot)src.stop(at+duration);
    return v;
  }
  // Loop one layer per source, continuously retuning rather than retriggering.
  function bed(slot,name,volume=0,pitch=1,pan=0,group='city',lag=.11){
    const v=beds.get(slot),now=audio.currentTime;
    if(!name||volume<=0){
      if(v)release(v,lag*2);
      return;
    }
    if(!v||v.name!==name){
      if(v)release(v,.19);
      trigger(name,volume,{group,slot,pitch,pan,fadeIn:lag});
      return;
    }
    if(Math.abs(volume-v.volume)>.0008){
      steer(v.level.gain,volume,now,lag);
      v.volume=volume;
    }
    if(Math.abs(pitch-v.pitch)>.003){
      steer(v.src.playbackRate,pitch,now,lag*.71);
      v.pitch=pitch;
    }
    if(Math.abs(pan-v.pan)>.012){
      steer(v.balance?.pan,pan,now,lag);
      v.pan=pan;
    }
  }
  function stop(group){
    for(const v of live)if(!group||v.group===group)release(v);
  }
  function dispose(){
    off=true;
    stop();
    master.disconnect();
    limiter?.disconnect();
    buffer=null;
  }
  return {bus,score,trigger,bed,configure,dialogue,narration,stop,dispose,
    bind(data){if(!off)buffer=data;},
    get ready(){return !!buffer&&!off;},
    get now(){return audio.currentTime;},
    get active(){return live.size;}
  };
}
