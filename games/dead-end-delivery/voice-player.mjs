import {castFor,lineKey,lineText,bankIntro,bankEnd,numberWords} from './voice-cast.mjs';
import {packs,cues} from './voice-index.mjs';
import {portraitFps,quietLines} from './call-motion.mjs';
import {reading} from './speech-text.mjs';
import {masterLevel} from './preferences.mjs';

// Build only complete performances. Never read an unrelated actor's take or
// substitute arbitrary digits from a similarly worded line.
export function voicePlan(text,speaker,person=''){
  const role=castFor(speaker,person);
  const cue=line=>cues[lineKey(role,line)];
  const line=lineText(text);
  const direct=cue(line);
  if(direct)return [direct];
  if(speaker==='Wegweiser'){
    const parts=line.split(' – ').map(cue);
    return parts.length===2&&parts.every(Boolean)?parts:null;
  }
  const code=/^Der Code ist (\d)\s*(\d)\s*(\d)\s*(\d)\. Bitte lass die anderen gehen\.$/.exec(line);
  if(role==='juri'&&code){
    const plan=[bankIntro,...code.slice(1).map(n=>numberWords[Number(n)]),bankEnd].map(cue);
    return plan.every(Boolean)?plan:null;
  }
  if(role==='kira'&&/^\d\/3 Bündel /.test(line)){
    // The exact balance stays on screen. Her voice reports the cash collected
    // at the bank, the state of the deposit and the remembered exit door.
    // Several phrases were performed as two sentences in a single take.
    // Accumulate complete sentences until a recording matches the whole phrase.
    const report=line.replace(/Für die Miete fehlen \$\d+\./,'Für die Miete fehlt noch Geld.');
    let phrase='';
    const plan=[];
    if(!report.endsWith('.'))return null;
    for(const sentence of report.slice(0,-1).split('. ')){
      phrase+=(phrase?' ':'')+sentence+'.';
      const part=cue(phrase);
      if(part){plan.push(part);phrase='';}
    }
    return !phrase&&plan.length?plan:null;
  }
  // Keep non-spoken score, clock and payout annotations in the captions.
  const words=line.replace(/(?: ·)? \+\$\d+$/,'').replace(/ · (?:\+\$\d+|Im Handy unter «Stadtleben»\.).*$/,'')
    .replace(/^\d+:\d+ Uhr · /,'').replace(/^(Festnahme · \d+ Minuten Haft\.) \$\d+ werden eingezogen\.$/,'$1');
  const spoken=cue(words.replace(/^\+\$\d+ · (?=Mit Bonus\. |Richtig wäre «)/,''));
  return spoken?[spoken]:null;
}

export const bankURL=i=>new URL('./assets/voices/'+packs[i]+'.mp3',import.meta.url).href;
const MAX_BANKS=6, MAX_BYTES=16*1024*1024;
const ends=new Uint32Array(packs.length);
for(const [i,at,ms] of Object.values(cues))ends[i]=Math.max(ends[i],at+ms+144);
// The atlas uses the pre-encode timeline. Some MPEG decoders leave one
// synthesis delay (or that delay plus an encoder frame) in the decoded PCM.
export function cueStart(bank,ms,seconds){
  const residual=seconds-ends[bank]/1000;
  for(const samples of [529,1105]){
    if(Math.abs(residual-samples/24000)<.001)return ms/1000+samples/24000;
  }
  return ms/1000;
}

// A separate graph lets the player opt in to dialogue with all effects muted.
// No model, microphone or speech API is involved in playing the local banks.
export function createGameVoice(host=globalThis){
  const Context=host.AudioContext||host.webkitAudioContext;
  const web=Boolean(Context&&host.fetch);
  const native=!web&&!!host.Audio&&!!host.document?.createElement('audio').canPlayType?.('audio/mpeg');
  const synthesis=host.speechSynthesis;
  const fallback=!!(synthesis&&host.SpeechSynthesisUtterance);
  const available=web||native||fallback;
  const banks=new Map(),pending=new Map();
  let enabled=false,context,bus,media,current,waiting=[],memory=0,volume=1,canRead=true;
  let held=false;
  function hold(value){
    if(!enabled||held===value)return;
    held=value;
    if(current?.media)current.freeze(value);
    else if(!held)wake();
    else if(current?.system)stop();
    else context?.suspend()?.then(()=>{if(!held)wake();},()=>{});
  }
  function wake(){
    if(!enabled||!web||held)return;
    try{
      if(!context){
        context=new Context();
        bus=context.createGain();
        bus.gain.value=volume;
        bus.connect(context.destination);
      }
      if(context.state!=='running')context.resume()?.catch(()=>{});
    }catch{/* A disabled output leaves the transcript available. */}
  }
  function configure(prefs={}){
    volume=masterLevel(prefs)*Math.max(0,Math.min(1,Number.isFinite(prefs.voiceVolume)?prefs.voiceVolume/100:1));
    canRead=prefs.deviceVoice!==false;
    if(bus)bus.gain.value=volume;
    if(media)media.volume=volume;
    if(!volume||!canRead&&current?.system)stop();
  }
  function enable(value){
    enabled=available&&!!value;
    if(enabled)wake();
    else{
      stop();
      for(const task of pending.values())task.abort.abort();
      pending.clear();
      banks.clear();
      memory=0;
      if(context?.state==='running')context.suspend()?.then(()=>{if(enabled)wake();},()=>{});
    }
    return enabled;
  }
  function load(i){
    if(banks.has(i)){
      const value=banks.get(i);
      banks.delete(i);banks.set(i,value);
      return Promise.resolve(value);
    }
    if(pending.has(i))return pending.get(i).promise;
    const abort=new AbortController();
    const timer=setTimeout(()=>abort.abort(),4000);
    const promise=(async()=>{
      const res=await host.fetch(bankURL(i),{signal:abort.signal,mode:'same-origin'});
      if(!res.ok)throw Error('Missing dialogue bank');
      const data=await res.arrayBuffer();
      if(abort.signal.aborted)throw Error('Cancelled');
      const clip=await context.decodeAudioData(data);
      if(abort.signal.aborted)throw Error('Cancelled');
      banks.set(i,clip);
      memory+=clip.length*clip.numberOfChannels*4;
      while(banks.size>MAX_BANKS||memory>MAX_BYTES){
        const key=banks.keys().next().value,old=banks.get(key);
        memory-=old.length*old.numberOfChannels*4;
        banks.delete(key);
      }
      return clip;
    })().finally(()=>{
      clearTimeout(timer);
      if(pending.get(i)?.abort===abort)pending.delete(i);
    });
    pending.set(i,{abort,promise});
    return promise;
  }
  function warm(text,speaker,person){
    if(!enabled||!context||!volume)return;
    for(const [i] of voicePlan(text,speaker,person)||[])load(i).catch(()=>{});
  }
  function release(job,cancelled){
    clearTimeout(job.timer);
    clearInterval(job.poll);
    if(job.parts)for(const {source} of job.parts){
      source.onended=null;
      if(cancelled)try{source.stop();}catch{}
      source.disconnect();
    }
    if(job.system){
      job.system.onend=job.system.onerror=null;
      if(cancelled)synthesis.cancel();
    }
    if(job.media){
      media.onended=media.onerror=media.onloadedmetadata=media.onseeked=null;
      media.pause();
      media.muted=true;
    }
  }
  function stop(owner){
    if(owner&&current?.owner!==owner)return;
    held=false;
    const job=current;
    current=null;
    for(const next of waiting)next.resolve('stopped');
    waiting=[];
    if(!job)return;
    release(job,true);
    job.resolve('stopped');
  }
  function finish(job,result){
    if(job!==current)return;
    current=null;
    release(job,false);
    job.resolve(result);
    if(waiting.length)begin(waiting.shift());
  }
  function device(job){
    if(job!==current)return;
    if(!fallback||!canRead||job.recordedOnly)return finish(job,'caption');
    try{
      const options=reading(job.text,job.speaker,job.tempo,job.seconds,synthesis.getVoices?.()||[]);
      if(!options?.voice)return finish(job,'caption');
      const line=job.system=new host.SpeechSynthesisUtterance(job.text);
      Object.assign(line,options,{volume,lang:options.voice.lang});
      line.onend=()=>finish(job,'device');
      line.onerror=()=>finish(job,'caption');
      synthesis.speak(line);
      job.timer=setTimeout(()=>{if(current===job){synthesis.cancel();finish(job,'caption');}},Math.max(11000,job.text.length*175));
    }catch{finish(job,'caption');}
  }
  function html(job,index=0,fresh=false){
    if(job!==current)return;
    const [bank,at,duration]=job.plan[index];
    const a=media??=new host.Audio();
    job.media=true;
    // Native media exposes the seek clock but not the decoded samples.
    // Use the same measured envelopes as silent calls. Keep the face at
    // rest during seeks and throughout a failed backend's quiet retry.
    const track=quietLines[lineKey(castFor(job.speaker,job.person),job.text)];
    let start=at/1000,end=(at+duration)/1000;
    let positioned=false,loaded=false,retries=0;
    job.mouth=()=>{
      if(!positioned||a.muted||a.seeking||a.paused)return 0;
      if(!track)return null;
      const frame=Math.floor(Math.max(0,a.currentTime-start)*portraitFps);
      return {open:parseInt(track[frame]||'0',16)/15,bright:0};
    };
    const active=()=>job===current&&job.index===index&&media===a;
    const failed=()=>{
      if(!active())return;
      release(job,true);
      job.media=false;
      if(index)finish(job,'caption');
      else device(job);
    };
    const next=()=>{
      if(!active())return;
      release(job,false);
      if(index+1<job.plan.length)html(job,index+1);
      else finish(job,'recorded');
    };
    job.index=index;
    a.muted=true;
    a.volume=volume;
    a.onerror=failed;
    a.onended=()=>{if(positioned)next();};
    const seek=()=>{
      if(!active())return;
      loaded=true;
      start=cueStart(bank,at,a.duration);
      end=start+duration/1000;
      a.currentTime=start;
    };
    const ready=()=>{
      if(!active()||!loaded||a.seeking||positioned)return;
      if(Math.abs(a.currentTime-start)>.075){
        if(++retries>2){
          // Some WebKit backends carry a zero seek from the previous bank
          // even after loadedmetadata. Never make the wrong line audible.
          if(fresh)return failed();
          release(job,true);
          media=null;
          return html(job,index,true);
        }
        seek();
        return;
      }
      positioned=true;
      a.muted=false;
    };
    a.onseeked=ready;
    const url=bankURL(bank);
    // A code can visit the same bank six times in a row. Reloading it can
    // produce a stale seek to 0 in WebKit, or replay the first digit.
    if(a.src===url&&a.readyState>=1&&!a.error)seek();
    else{
      a.onloadedmetadata=seek;
      a.src=url;
    }
    a.playbackRate=job.tempo;
    job.poll=setInterval(()=>{
      if(held||!active())return;
      if(!positioned)ready();
      else if(a.currentTime>=end)next();
    },20);
    job.freeze=value=>{
      clearTimeout(job.timer);
      if(value)return a.pause();
      job.timer=setTimeout(failed,4000+duration/job.tempo);
      a.play()?.catch(err=>{if(!held&&err?.name!=='AbortError')failed();});
    };
    job.freeze(held);
  }
  async function buffers(job){
    const list=await Promise.all(job.plan.map(([i])=>load(i)));
    if(job!==current)return;
    if(!held&&context.state!=='running')throw Error('Voice playback is suspended');
    // Schedule a composite line on the audio clock. This avoids a round trip to
    // the game loop between repeated digits, even during a slow frame.
    let at=context.currentTime+.012;
    job.parts=[];
    for(let n=0;n<list.length;n++){
      const buffer=list[n], [bank,msStart,ms]=job.plan[n];
      const offset=cueStart(bank,msStart,buffer.duration);
      if(buffer.duration<offset+ms/1000-.02)throw Error('Truncated voice bank');
      const source=context.createBufferSource();
      source.buffer=buffer;
      source.playbackRate.value=job.tempo;
      source.connect(bus);
      job.parts.push({source,buffer,at,offset,duration:ms/1000});
      if(n===list.length-1)source.onended=()=>finish(job,'recorded');
      source.start(at,offset,ms/1000);
      at+=ms/1000/job.tempo+.022;
    }
  }
  function begin(job){
    current=job;
    if(!job.plan)return device(job);
    if(native){
      try{return html(job);}catch{return device(job);}
    }
    if(!context)return device(job);
    buffers(job).catch(()=>{
      if(job!==current)return;
      release(job,true);
      job.parts=null;
      device(job);
    });
  }
  function speak(text,speaker='',opts={}){
    if(!enabled||!volume||!text||/^\s*\[[^\]]+\]\s*$/.test(text))return Promise.resolve('caption');
    const {person='',owner='line',seconds=0,tempo=1,continueLine=false,recordedOnly=false}=opts;
    const plan=voicePlan(text,speaker,person);
    return new Promise(resolve=>{
      // Device voices expose no portable gender metadata for Milo's performance.
      const job={text,speaker,person,owner,plan,seconds,tempo,resolve,
        recordedOnly:recordedOnly||castFor(speaker,person)==='milo'};
      if(continueLine&&current?.owner===owner){
        waiting.push(job);
        warm(text,speaker,person);
      }else{
        stop();
        wake();
        begin(job);
      }
    });
  }
  // Sample the scheduled source, before the volume fader. An upcoming
  // consonant narrows the jaw even when the waveform is still quite loud.
  function articulation(name){
    if(!enabled||!volume)return null;
    if(held||!current)return 0;
    if(name&&current.speaker.split(' ')[0]!==name.split(' ')[0])return 0;
    if(current.media)return current.mouth();
    if(!current.parts)return current.system?null:0;
    const now=context.currentTime;
    for(const p of current.parts){
      const t=(now-p.at)*current.tempo;
      if(t<0||t>=p.duration)continue;
      const data=p.buffer.getChannelData(0);
      const i=Math.floor((p.offset+t)*p.buffer.sampleRate);
      const end=Math.min(data.length,i+Math.floor(p.buffer.sampleRate*Math.min(.042,p.duration-t)));
      let sum=0,changes=0;
      const stride=Math.max(1,Math.floor(p.buffer.sampleRate/12000));
      for(let k=i;k<end;k+=stride){
        sum+=data[k]*data[k];
        if(k>i&&data[k]*data[k-stride]<0)changes++;
      }
      const count=Math.max(1,(end-i)/stride);
      const bright=Math.min(1,changes/count*4);
      const open=Math.min(1,Math.max(0,7*Math.sqrt(sum/count)-.04))*(1-.44*bright);
      return {open,bright};
    }
    return 0;
  }
  function level(){return articulation()?.open||0;}
  return {available,recorded:web||native,speak,enable,configure,stop,wake,warm,level,articulation,hold,
    phoneLevel:()=>current?.owner==='phone'&&current.plan&&context?level():null,
    get owner(){return current?.owner;},get person(){return current?.person;},get speaking(){return !!current;}};
}
