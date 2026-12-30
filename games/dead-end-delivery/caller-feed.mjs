// No video fetch on the ringing screen. The clip and the audio are local,
// independently pausable, and never require a microphone or camera.
import {lips,portraitFps,quietCalls,quietLines} from './call-motion.mjs';
import {lineKey,castFor} from './voice-cast.mjs';

const crew=new Set(['tobi','kira','vera','nela','sofia','leitstelle','lea','fina','liv','ari','hugo','noor','leni','zuri','val','erik','cara']);
let sampleVoice;
export function bindCallVoice(sample){sampleVoice=sample;}
function callerId(name) {
  const key=String(name).trim().split(/\s+/)[0].toLowerCase();
  return crew.has(key)?key:key==='hafenzoll'?'zoll':'unknown';
}
export function callerFile(name){
  const id='call-'+callerId(name);
  const tag=import.meta.westkaiFilms?.[id];
  return './assets/'+id+'.mp4'+(tag?'?v='+tag:'');
}

// Common calls use the original recorded speech even in silent mode. For
// variable dialogue, follow the displayed words and close on punctuation.
function silentLine(name,text){
  const track=quietLines[lineKey(castFor(name),text)];
  if(track)return t=>parseInt(track[Math.floor(t*portraitFps)]||'0',16)/15;
  const words=text.toLowerCase();
  return t=>{
    const letter=words[Math.floor(t*15)];
    return !letter||/[\s.,!?…mbp]/.test(letter)?0:/[aeiouäöü]/.test(letter)?.82:.32;
  };
}

function mouthLayer(card,anonymous){
  const svg=tag=>document.createElementNS('http://www.w3.org/2000/svg',tag);
  const layer=svg('svg'),jaw=svg('g');
  layer.setAttribute('viewBox','0 0 270 336');
  layer.setAttribute('class','call-mouth');
  layer.setAttribute('preserveAspectRatio','xMidYMid slice');
  // Preserve the anonymous silhouette. A voice meter sits in the corner.
  for(const [fill,path] of anonymous?[
    ['#82f2cd','M-10 -4H-6V4H-10Z M-2 -9H2V9H-2Z M6 -6H10V6H6Z']
  ]:[
    ['#39171a66','M-13 0H13V10H-13Z'],
    ['#632b2b','M-13 -2L-12 -3H12L13 -2V8L12 9H-12L-13 8Z'],
    ['#38151b','M-12 -1H12V7H-12Z'],
    ['#d7aa8e','M-10 -1H10V.5H-10Z'],
    ['#994547','M-8 7V5H6V7Z']
  ]){
    const piece=svg('path');
    piece.setAttribute('fill',fill);
    piece.setAttribute('d',path);
    jaw.append(piece);
  }
  jaw.setAttribute('visibility','hidden');
  layer.append(jaw);
  card.append(layer);
  return jaw;
}

export function showFeed(parent,name,text='') {
  const card=document.createElement(parent.tagName==='P'?'span':'aside'),video=document.createElement('video');
  card.className='call-feed';
  card.setAttribute('aria-hidden','true');
  const badge=document.createElement('b');
  badge.textContent=name;
  video.playsInline=true;
  video.disablePictureInPicture=true;
  video.muted=video.defaultMuted=true;
  video.tabIndex=-1;
  video.preload='auto';
  video.src=callerFile(name);
  const still=matchMedia('(prefers-reduced-motion:reduce)').matches;
  const id=callerId(name),points=lips[id];
  const film=parent.id==='story-film'?parent.querySelector('video'):null;
  const quiet=quietCalls[parent.dataset.movie];
  const videoFrames=typeof video.requestVideoFrameCallback==='function';
  let gone=false,wanted=false,frame,previous=0,start=0,pausedAt=0,silent=silentLine(name,text);
  card.append(video);
  const jaw=still?null:mouthLayer(card,id==='unknown');
  card.append(badge);
  function schedule(){
    if(frame!=null||gone||!jaw||video.paused)return;
    frame=videoFrames?video.requestVideoFrameCallback(animate):requestAnimationFrame(animate);
  }
  function animate(now,metadata){
    frame=null;
    if(gone||video.paused)return;
    if(!card.isConnected)return dispose();
    // Use the presented portrait frame for position. Audio and the wider
    // cutaway each have their own independently pausable clock.
    const mediaTime=metadata?.mediaTime??video.currentTime;
    const index=(2*Math.round(mediaTime*portraitFps))%points.length;
    const live=sampleVoice?.(name);
    const energy=live!=null?live.open||0:film&&quiet?
      (quiet[Math.floor(film.currentTime*48)]||0)/100:silent((now-start)/1000);
    const open=energy*.78+previous*.22;
    previous=energy;
    jaw.setAttribute('visibility',open>.055?'visible':'hidden');
    if(open>.055){
      const x=id==='unknown'?242:135+points[index]/4,y=id==='unknown'?26:168+points[index+1]/4;
      const width=.79+.19*open+.22*(live?.bright||0);
      jaw.setAttribute('transform','translate('+x+' '+y+') scale('+width+' '+(.32+open)+')');
    }
    schedule();
  }
  function pause(){
    if(wanted&&start)pausedAt=performance.now();
    wanted=false;
    video.pause();
    if(frame!=null){
      if(videoFrames)video.cancelVideoFrameCallback(frame);
      else cancelAnimationFrame(frame);
      frame=null;
    }
    previous=0;
    jaw?.setAttribute('visibility','hidden');
  }
  function show(){
    if(gone||!video.videoWidth)return;
    parent.classList.add('feed-on');
  }
  function dispose(){
    if(gone)return;
    gone=true;
    parent.classList.remove('feed-on');
    pause();
    video.removeAttribute('src');
    video.load();
    card.remove();
  }
  if(parent.tagName==='P'||parent.classList.contains('vault-speaker'))parent.prepend(card);
  else parent.append(card);
  video.addEventListener('error',dispose,{once:true});
  video.addEventListener('loadeddata',show,{once:true});
  video.addEventListener('playing',schedule);
  const play=line=>{
    if(gone||document.hidden)return;
    if(still) {if(!video.readyState)video.load();return;}
    wanted=true;
    if(line)silent=silentLine(name,line);
    if(!start||line)start=performance.now();
    else if(pausedAt)start+=performance.now()-pausedAt;
    pausedAt=0;
    video.play()?.catch(()=>{if(video.error)dispose();});
    schedule();
  };
  // Some WebKit backends seek a native muted loop to zero and stop.
  // Rewind explicitly without resetting the separate speech clock.
  video.addEventListener('ended',()=>{
    if(gone||!wanted||document.hidden)return;
    if(!card.isConnected)return dispose();
    video.currentTime=0;
    play();
  });
  card.release=dispose;
  return {play,pause,dispose};
}
export function closeFeeds(panel){
  for(const card of panel.querySelectorAll('.call-feed'))card.release();
}
