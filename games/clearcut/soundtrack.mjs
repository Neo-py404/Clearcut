import {tracks} from './recordings.mjs';
import {originals} from './mixtape.mjs';

export const catalogue=[...tracks,...originals];
const byId=new Map(catalogue.map(track=>[track.id,track]));
const themes=new Map(originals.flatMap(t=>t.moods.map(m=>[m,t])));
export const originalFor=mood=>themes.get(mood);
export const recording=id=>byId.get(id);
export function savedMusic(raw){
  const likes=Array.isArray(raw?.likes)?raw.likes:[];
  return {
    mode:['tape','retro'].includes(raw?.mode)?raw.mode:'auto',
    id:byId.has(raw?.id)?raw.id:'night-passage',
    likes:[...new Set(likes.slice(0,catalogue.length).filter(id=>byId.has(id)))]
  };
}

// Radio hosts and live street musicians get the stage to themselves.
// The soundtrack follows the location, not the instantaneous speed of a car.
export const programs={
  ...Object.fromEntries(originals.map(t=>['chip-'+t.id,[t.id]])),
  room:['undertow','passage-of-time'],
  vault:['omega','the-climb'],
  alarm:['ignis','terminus'],
  shelter:['passage-of-time','undertow'],
  pursuit:['terminus','ignis','legionnaire'],
  prison:['light-in-dark-places','undertow'],
  breakout:['the-climb','omega'],
  lost:['chasing-daylight'],
  home:['resolutions','phoenix'],
  peak:['the-climb','echoes'],
  coast:['baikal','echoes','the-way'],
  train:['night-passage','the-way','nighttime-stroll'],
  day:['the-way','baikal','chop-chops','nighttime-stroll'],
  night:['nighttime-stroll','night-passage','valley','run-free'],
  ride:['run-free','homestead','chop-chops','the-way'],
  express:['valley','run-free','night-passage','homestead'],
  bridge:['homestead','valley'],
  showdown:['legionnaire','terminus','ignis'],
  landing:['phoenix','resolutions']
};
const urgent=new Set(['vault','alarm','pursuit','lost','breakout','showdown','landing']);
export function scoreProgram(s,mood,native=false){
  if (s.radio?.station || s.talkTarget?.duty?.stage || s.city?.job==='stage' || s.parkRound) return null;
  const choice=s.radio?.music;
  if (choice?.mode==='retro') {
    const theme=native&&originalFor(mood);
    return theme?'chip-'+theme.id:null;
  }
  if (choice?.mode==='tape' && byId.has(choice.id)) return 'tape';
  if (s.defeat||s.arrest||s.jail) return mood;
  if (s.film?.scene==='raid') return 'showdown';
  if (s.film?.scene==='landing') return 'landing';
  if (s.film?.scene==='inver' && s.inCar) return 'bridge';
  if (s.stars||!['day','night','ride','peak'].includes(mood))return mood;
  if (s.onTrain||s.busRide) return 'train';
  if (s.ferry||s.rideType==='boat'&&s.inCar) return 'coast';
  if (s.inCar || mood==='ride')return s.night?'express':'ride';
  return mood;
}
export function nextRecord(music,delta=1){
  const shelf=recording(music.id)?.moods?originals:tracks;
  const list=music.likes.length>1&&music.likes.includes(music.id)?music.likes:shelf.map(t=>t.id);
  return list[(list.indexOf(music.id)+delta+list.length)%list.length];
}

// Stream into the existing ducked music bus. Two small media players are
// reused for every crossfade, never a multi-minute decoded PCM per song.
export function createSoundtrack(audio,stage,host){
  if (!host?.Audio || audio&&(!audio.createMediaElementSource||!stage?.score))return null;
  const clock=audio?()=>audio.currentTime:()=>host.performance.now()/1000;
  let mix=1;
  const decks=[];
  const cursor=new Map(),offsets=new Map();
  let active,loading,program='',pending='',since=0,muted=false,broken=false;
  let currentChoice,manual=false,paused=true,disposed=false,number=0,quiet=false;
  function make(){
    const media=new host.Audio();
    media.preload='none';
    media.loop=false;
    const source=audio?.createMediaElementSource(media),level=audio?.createGain();
    if(level){
      level.gain.value=0;
      source.connect(level);level.connect(stage.score);
    }else media.volume=0;
    const slot={media,source,level,id:null,serial:0,retireAt:0,gain:0,fade:null};
    decks.push(slot);
    return slot;
  }
  function volume(slot,to,duration=0){
    if(!audio){
      // Native MP3s use the game tick for fades. A phone preview can run
      // with the world paused, so its level has to take effect immediately.
      if(duration&&!manual&&!quiet){
        slot.fade={from:slot.gain,to,at:clock(),duration};
      }else{
        slot.fade=null;
        slot.gain=to;
        slot.media.volume=to*mix;
      }
      return;
    }
    const param=slot.level.gain,now=audio.currentTime;
    const previous=param.value;
    if(param.cancelAndHoldAtTime)param.cancelAndHoldAtTime(now);
    else {param.cancelScheduledValues(now);param.setValueAtTime(previous,now);}
    if(duration)param.linearRampToValueAtTime(to,now+duration);
    else param.setValueAtTime(to,now);
  }
  function remember(slot){
    const {media,id}=slot;
    const position=media.currentTime;
    if(id)offsets.set(id,position>0&&byId.get(id).length-position>4&&!media.ended?position:0);
  }
  function stop(slot){
    if(!slot)return;
    // Only the audible deck owns the playhead. An older faded copy, a failed
    // load or a second pause must never overwrite that song's saved position.
    if(active===slot)remember(slot);
    const {media}=slot;
    volume(slot,0);
    slot.serial=++number;
    slot.retireAt=0;
    media.onended=media.onerror=null;
    media.pause();
    slot.ratio=1;
    slot.reduced=false;
    if(active===slot)active=null;
    if(loading===slot)loading=null;
  }
  function pause(){
    for(const slot of decks)stop(slot);
    paused=true;quiet=false;pending='';program='';manual=false;currentChoice=null;
  }
  // Pause the world without starting, duplicating or looping a song just
  // for the phone. The running stream can finish naturally under the menu.
  function browse(){
    if(!active||active.retireAt||manual||muted||disposed||broken)return pause();
    for(const slot of decks)if(slot!==active)stop(slot);
    quiet=true;
    volume(active,.21,.25);
  }
  function leaveBrowser(){
    if(quiet)pause();
  }
  function configure(allowed,level=1){
    muted=!allowed;
    mix=Math.min(1,Math.max(0,level));
    if(muted)pause();
    else if(!audio)for(const slot of decks)slot.media.volume=mix*slot.gain;
  }
  function dispose(){
    pause();disposed=true;
    for(const {media,level,source} of decks){
      source?.disconnect();level?.disconnect();
      media.removeAttribute('src');media.load();
    }
    decks.length=0;
  }
  function start(id,group,quick=false){
    const track=recording(id);
    if(!track||muted||broken||disposed)return false;
    if(loading)stop(loading);
    const released=active;
    // An unfinished transition can only reclaim the quieter, older deck.
    let slot=decks.find(deck=>deck!==active && deck.id===id) || decks.find(deck=>deck!==active);
    try {
      slot??=make();
      stop(slot);
      loading=slot;
      const {media}=slot,serial=slot.serial;
      const valid=()=>serial===slot.serial&&!paused&&!disposed;
      function fail(){
        if(!valid())return;
        // If streaming is unavailable, make room for the original live score.
        // Another user gesture can retry the media path.
        broken=true;
        pause();
      }
      media.onerror=fail;
      if(slot.id!==id){
        slot.id=id;
        media.src=new URL('./assets/music/'+track.hash+'.mp3',import.meta.url).href;
      }
      const offset=manual?0:offsets.get(id)||0;
      if(Math.abs(media.currentTime-offset)>.25 || media.ended)media.currentTime=offset;
      program=group;
      pending='';
      slot.started=clock();
      const begin=()=>{
        if(!valid()||loading!==slot)return;
        if(released&&released!==slot&&released.id!==slot.id)remember(released);
        active=slot;
        loading=null;
        const fade=manual?.12:quick?.36:released?1.32:.65;
        volume(slot,.83,fade);
        if(released && released!==slot){
          volume(released,0,fade);
          released.retireAt=clock()+fade+.03;
        }
      };
      const result=media.play();
      if(result?.then)result.then(begin,fail);
      else begin();
      return true;
    }catch{
      broken=true;pause();
      return false;
    }
  }
  function audition(id){
    if(muted||disposed)return false;
    pause();broken=false;paused=false;manual=true;
    return start(id,'preview');
  }
  function retry(){broken=false;}
  function update(s,mood,focus=0){
    if(disposed||broken||muted)return false;
    const group=scoreProgram(s,mood,!audio),now=clock();
    if(manual)pause();
    if(quiet){
      quiet=false;
      if(active)volume(active,.83*active.ratio,.32);
    }
    for(const slot of decks){
      if(slot.retireAt&&slot.retireAt<=now)stop(slot);
      else if(slot.fade){
        const {from,to,at,duration}=slot.fade;
        const t=Math.max(0,Math.min(1,(now-at)/duration));
        slot.gain=from+(to-from)*t;
        slot.media.volume=slot.gain*mix;
        if(t===1)slot.fade=null;
      }
    }
    if(loading&&now-loading.started>6){
      pause();broken=true;return false;
    }
    if(!group||group!=='tape'&&!Object.hasOwn(programs,group)){
      if(loading)stop(loading);
      if(active&&!active.retireAt){
        volume(active,0,.42);
        active.retireAt=now+.45;
      }
      program=pending='';
      return false;
    }
    paused=false;
    currentChoice=s.radio?.music;
    const tape=group==='tape',list=programs[group];
    const id=tape?currentChoice.id:list[cursor.get(group)||0];
    if(active?.retireAt && !loading && active.id===id){
      active.retireAt=0;
      volume(active,.83*active.ratio,.22);
      program=group;
      pending='';
    }
    const current=loading||active;
    if(!current||id!==current.id||group!==program||current.retireAt){
      const quick=urgent.has(group)||tape||group==='chip-blaulicht';
      if(group!==pending){pending=group;since=now;}
      if(!current||current.retireAt||quick||now-since>1.45){
        if(current?.id===id&&!current.retireAt){
          program=group;
          pending='';
        }else start(id,group,quick);
      }
    }else pending='';
    if(active&&!loading && program===group && !active.retireAt){
      const ratio=Math.max(.25,1-.66*focus);
      if(active.ratio!==ratio){
        active.ratio=ratio;
        if(ratio!==1||active.reduced)volume(active,.83*ratio,.15);
        active.reduced=ratio!==1;
      }
      const media=active.media;
      if(media.ended||media.currentTime>=recording(active.id).length-1.6){
        let next;
        if(tape)currentChoice.id=next=nextRecord(currentChoice);
        else {
          const i=((cursor.get(group)||0)+1)%list.length;
          cursor.set(group,i);
          next=list[i];
        }
        offsets.set(next,0);
        start(next,group);
      }
    }
    // Keep the generated music until the first stream is actually playing.
    return !!active;
  }
  const status=()=>{
    const slot=loading||active;
    return slot?{id:slot.id,position:slot.media.currentTime,loading:!!loading,playing:!slot.media.paused}:
      {id:null,playing:false,blocked:broken};
  };
  return {update,configure,pause,browse,leaveBrowser,dispose,retry,audition,status};
}
