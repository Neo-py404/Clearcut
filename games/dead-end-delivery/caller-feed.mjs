// No video fetch on the ringing screen. The clip and the audio are local,
// independently pausable, and never require a microphone or camera.
const crew=new Set(['tobi','kira','vera','nela','sofia','leitstelle','lea','fina','liv','ari','hugo','noor','leni','zuri','val','erik','cara']);
export function callerFile(name) {
  const key=String(name).trim().split(/\s+/)[0].toLowerCase();
  return './assets/call-'+(crew.has(key)?key:key==='hafenzoll'?'zoll':'unknown')+'.mp4';
}

export function showFeed(parent,name) {
  const card=document.createElement(parent.tagName==='P'?'span':'aside'),video=document.createElement('video');
  card.className='call-feed';
  card.setAttribute('aria-hidden','true');
  const badge=document.createElement('b');
  badge.textContent=name;
  video.playsInline=true;
  video.disablePictureInPicture=true;
  video.loop=true;
  video.muted=video.defaultMuted=true;
  video.tabIndex=-1;
  video.preload='auto';
  video.src=callerFile(name);
  const still=matchMedia('(prefers-reduced-motion:reduce)').matches;
  let gone=false;
  function show(){
    if(gone||!video.videoWidth)return;
    parent.classList.add('feed-on');
  }
  function dispose(){
    if(gone)return;
    gone=true;
    parent.classList.remove('feed-on');
    video.pause();
    video.removeAttribute('src');
    video.load();
    card.remove();
  }
  card.append(video,badge);
  if(parent.tagName==='P'||parent.classList.contains('vault-speaker'))parent.prepend(card);
  else parent.append(card);
  video.addEventListener('error',dispose,{once:true});
  video.addEventListener('loadeddata',show,{once:true});
  const play=()=>{
    if(gone||document.hidden)return;
    if(still) {if(!video.readyState)video.load();return;}
    video.play()?.catch(()=>{if(video.error)dispose();});
  };
  card.release=dispose;
  return {play,pause:()=>video.pause(),dispose};
}
export function closeFeeds(panel){
  for(const card of panel.querySelectorAll('.call-feed'))card.release();
}
