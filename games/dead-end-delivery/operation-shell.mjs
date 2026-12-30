import {connectStick} from '../shared/touch-stick.mjs';
import {createOperation,stepOperation,cue,skipCue,startIncident,nearTask} from './operations.mjs';
import {createRecorder} from './operation-replay.mjs';
import {radioLine} from './operation-reflex.mjs';
import {operations,operationFor,settleOperation,nextSite} from './operation-sites.mjs';
import {createStageArt} from './operation-art.mjs';
import {createOpsUI} from './operation-ui.mjs';
import {createOperationMix} from './operation-audio.mjs';
import {stations,tuneRadio} from './radio.mjs';
import {facingRear} from './operation-route.mjs';

const clamp=(n,a,b)=>Math.max(a,Math.min(n,b));
const actions={Space:'jump',KeyE:'use',KeyX:'reflex',KeyG:'toss',KeyQ:'change',KeyL:'reload',KeyC:'view',KeyF:'roll'};
const held=['KeyW','KeyS','KeyA','KeyD','KeyR','ShiftLeft','ShiftRight','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'];

export function mountOperations(ctx,id){
  const {pc,app,canvas,root,prefs,profile,sound}=ctx;
  const story=id==='inver';
  const ui=createOpsUI(root,profile,prefs),mix=createOperationMix(sound,profile);
  const recorder=createRecorder();
  let replay=null;
  const guard=new AbortController();
  const on=(target,type,fn,flags={})=>target.addEventListener(type,fn,{...(flags===true?{capture:true}:flags),signal:guard.signal});
  const config={touch:ctx.touch,details:prefs.graphicHits!==false,cuts:prefs.cuts,mode:'action',sound:ctx.enabled&&sound.supported,
    difficulty:prefs.difficulty,paint:profile?.parked?.paint,ride:profile?.parked?.rideType,
    first:ctx.first,entrySpeed:ctx.entrySpeed,
    supported:sound.supported,voice:ctx.voice&&ctx.voiceAvailable,voiceAvailable:ctx.voiceAvailable,
    autoFocus:prefs.autoFocus!==false,still:matchMedia('(prefers-reduced-motion: reduce)').matches,
    outfit:profile?.outfit};
  const pressed=new Set(),pointers=new Map();
  let pending={},gun=false,precise=false,zoomed=false,velocityX=0,velocityY=0,sprint=false;
  let r,art,screen='',result=null,playingReel=false,closed=false,elapsed=0,readout='';
  let activeScene=null,lastLine=null;
  const visits=new Map();
  const stick=ui.ids.stick,resetStick=connectStick(stick,(x,y)=>{
    velocityX=x;velocityY=y;
  });
  const keys=()=>({
    ...pending,fire:gun||pending.fire||pressed.has('KeyR'),
    ...(r.drive?{brake:pressed.has('Space')}:{}),
    forward:velocityY+Number(pressed.has('KeyW')||r.drive&&pressed.has('ArrowUp'))-
      Number(pressed.has('KeyS')||r.drive&&pressed.has('ArrowDown')),
    strafe:velocityX+Number(pressed.has('KeyD'))-Number(pressed.has('KeyA')),
    turn:Number(pressed.has('ArrowLeft'))-Number(pressed.has('ArrowRight')),
    tilt:Number(pressed.has('ArrowUp'))-Number(pressed.has('ArrowDown')),
    sprint:sprint||pressed.has('ShiftLeft')||pressed.has('ShiftRight')
  });
  function release(){
    resetStick();pressed.clear();pending={};zoomed=false;
    releasePointers();
  }
  function releasePointers(){
    gun=precise=false;
    for(const [id,data] of pointers){
      if(data.el.hasPointerCapture(id))data.el.releasePointerCapture(id);
    }
    pointers.clear();
  }
  function unlock(){
    if(document.pointerLockElement===canvas)document.exitPointerLock?.();
  }
  function audio(on){
    if(on)try{config.sound=sound.enable(true);}catch{config.sound=false;}
    else{mix.pause();sound.enable(false);config.sound=false;}
    ui.options(config);
  }
  function mode(next){
    if(screen===next&&next!=='film'&&next!=='select')return;
    release();
    const previous=screen;
    screen=next;
    const moving=next==='film'||next==='play'||next==='highlight';
    if(!moving){
      unlock();
      ctx.stopVoice();mix.pause();
    }else if(previous==='film'&&next!=='film')ctx.stopVoice();
    ui.state(next,r,result,recorder.title);
    if(next==='film'&&r.cine!==activeScene){
      activeScene=r.cine;
      if(config.voice)ctx.speak(ui.lineFor(r),story?'Tobi':'Nela',r.cine.duration);
    }
    app.autoRender=moving||next==='select';
    app.renderNextFrame=true;
    if(moving)canvas.focus({preventScroll:true});
    ctx.resetMeter();
  }
  function select(site){
    if(!operationFor(site))return;
    reset(site);
    ui.location(r);
    mode('select');
  }
  function reset(site,practice=false){
    release();mix.pause();ctx.stopVoice();
    recorder.clear();replay=null;
    art?.destroy();
    lastLine=null;
    r=createOperation(site,{...config,intro:false,practice,variation:visits.get(site)||0,
      motorway:story&&profile.film.inver.bridge===false,inspection:story&&profile.film.inver.inspection,
      cleared:story?profile.film.inver.cleared:0});
    art=createStageArt(pc,app,r,profile);
    result=null;playingReel=false;activeScene=null;
    elapsed=0;readout='';sprint=false;
    ui.buttons.sprint.setAttribute('aria-pressed','false');
    draw(true);
  }
  function start(replay,practice=false){
    const site=story?id:r.site.id;
    reset(site,practice);
    if(!replay)visits.set(site,r.variation+1);
    if(config.sound)audio(true);
    if(replay){
      playingReel=true;
      r.cutMode='all';
      if(replay==='squad')r.team=1;
      if(replay==='alarm'){
        if(site==='dach'){r.x=-5;r.z=26;}
        startIncident(r,undefined,true);
      }
      if(replay==='twist'){
        r.twist=true;
        if(r.site.id==='posten')r.team=4;
      }
      if(replay==='twist'||replay==='extract'){
        for(const t of r.targets){t.done=true;if(t.wall)t.wall.destroyed=true;}
      }
      if(replay==='extract'){
        [r.x,r.z]=r.site.exit;
        r.z-=1.41;r.phase='won';
        if(site==='werft')r.walls.find(w=>w.kind==='lift').lift=6;
        if(site==='posten')r.walls.find(w=>w.kind==='gate').lift=4.4;
        if(site==='dach')for(const e of r.enemies)e.rope=false;
        for(const e of r.enemies){e.health=0;e.downAt=-10;}
      }
      cue(r,replay);
    }else if(!r.practice&&!r.cine&&!r.drive)cue(r,r.inver&&r.team?'squad':'arrival');
    mode(r.cine?'film':'play');
    if(document.activeElement!==canvas)canvas.focus({preventScroll:true});
  }
  function resume(){
    if(screen==='settings'){mode('select');return;}
    if(screen==='result'&&r.phase==='won'){
      if(r.practice)start();
      else select(nextSite(r.site).id);
      return;
    }
    if(screen!=='pause')return;
    if(config.sound)audio(true);
    if(r.cine&&config.cuts==='off')skipCue(r);
    if(story&&r.phase==='won'){exit(true);return;}
    mode(r.cine?'film':'play');
  }
  function pause(){
    if(screen==='highlight'){endHighlight();return;}
    if(screen==='play'||screen==='film')mode('pause');
    release();
  }
  function rememberView(){
    // Read the player's camera toggle from the simulation, never the temporary
    // close-up used for a roll, shot, replay, or a wall behind the vehicle.
    config.first=r.first;
    ctx.setViewPreference?.(r.first);
  }
  function exit(won=false){
    if(closed)return;
    closed=true;
    guard.abort();
    release();unlock();mix.pause();ctx.stopVoice();
    art.destroy();root.replaceChildren();root.hidden=true;
    try{sound.enable(profile&&prefs.sound||false);}catch{ /* Silent return if the device disappeared. */ }
    ctx.returnToCity(story&&won===true);
  }
  function skip(){
    if(screen==='highlight'){endHighlight();return;}
    if(screen!=='film'||story)return;
    skipCue(r);
    if(story&&r.phase==='won'){exit(true);return;}
    settleScreen();
  }
  function saveInspection(){
    profile.film.inver.inspection={lane:r.drive.lane,bonus:r.drive.bonus};
    ctx.save();
  }
  // The officers finish their announcement before handing the view to
  // the player. A reload at this point must still require a manual pickup.
  function finishSeat(){
    if(closed||screen!=='backseat')return;
    saveInspection();
    root.hidden=false;
    if(config.sound)audio(true);
    mode(r.cine?'film':'play');
    draw();
  }
  function settleScreen(){
    if(r.cine){
      if(activeScene!==r.cine)mode('film');
      return;
    }
    if(playingReel){select(r.site.id);mode('settings');return;}
    if(r.phase!=='active'){
      mode('result');return;
    }
    if(screen!=='play')mode('play');
  }
  function draw(preview=false){
    const frame={preview,precise:precise||zoomed,time:elapsed};
    art.update(r,frame);
    if(screen==='play'&&!preview)ui.live(r,frame,art,readout);
  }
  function startHighlight(){
    if(screen!=='result'||!recorder.ready)return;
    replay=recorder.play();
    if(!replay)return;
    if(config.sound)audio(true);
    mode('highlight');
  }
  function endHighlight(){
    replay=null;
    draw();
    mode('result');
  }
  function update(dt){
    if(closed||document.hidden)return;
    if(screen==='highlight'){
      if(!replay.advance(dt)){endHighlight();return;}
      const playback=replay.run;
      if(config.sound)mix.update(playback,playback.events);
      playback.events.length=0;
      art.update(playback,{time:playback.clock,preview:false,precise:false,replay});
      return;
    }
    if(screen==='select'){
      elapsed+=dt;draw(true);return;
    }
    if(screen!=='play'&&screen!=='film')return;
    elapsed+=dt;
    const input=keys();pending={};
    const wasFirst=r.first;
    if(story){
      if(r.drive&&!r.drive.stopped&&input.radio){
        const next=stations.findIndex(s=>s.id===profile.radio?.station)+1;
        tuneRadio(profile,stations[next]?.id??null);
      }
      stepOperation(r,input,dt);
      if(input.view&&r.first!==wasFirst)rememberView();
      for(const event of r.events){
        if(event.type==='checkpoint')ctx.checkpoint(event.cleared);
        if(event.type==='inspection'){
          release();
          if(ctx.seatFilm&&config.cuts!=='off'){
            r.events.length=0;
            mode('backseat');
            root.hidden=true;
            ctx.seatFilm(true,config.sound);
            return;
          }
          if(ctx.seatFilm)ctx.seatFilm(false,false);
          saveInspection();
        }
        if(event.type==='bridge'){
          profile.film.inver.bridge=true;
          delete profile.film.inver.inspection;
          release();
          ctx.save();
        }
      }
      if(r.phase==='won'){exit(true);return;}
    }else {
      recorder.step(r,input,dt);
      if(input.view&&r.first!==wasFirst)rememberView();
    }
    if(!playingReel&&r.phase==='won'&&!result){
      result=settleOperation(r.practice?null:profile,r);
      if(profile&&result&&!r.practice)ctx.save();
    }
    if(config.voice&&screen==='play'&&r.quip!==lastLine&&radioLine(r)&&!nearTask(r)){
      lastLine=r.quip;
      const left=r.quip.until-r.clock;
      if(left>1.25&&!ctx.speaking?.()){
        const [actor,text]=r.quip.text.split(' · ');
        if(text)ctx.speak(text,actor,left);
      }
    }
    if(config.sound)mix.update(r,r.events,!!(config.voice&&ctx.speaking?.()));
    r.events.length=0;
    const sample=ctx.readMeter();
    if(prefs.telemetry&&sample)readout=sample;
    settleScreen();
    if(screen==='play'||screen==='film')draw();
  }
  function rotate(dx,dy,touch=false,locked=false){
    if(screen!=='play'||r.reflex)return;
    const sensitivity=clamp(prefs.sensitivity,.2,3)*(precise||zoomed?.47:1);
    const k=touch?3.74/Math.min(innerWidth,innerHeight):locked?.00261:.00401;
    if(r.drive){
      pending.lookX=(pending.lookX||0)-k*dx*sensitivity*1.52;
      pending.lookY=(pending.lookY||0)-k*dy*sensitivity*.68;
      return;
    }
    r.heading-=k*dx*sensitivity;
    r.pitch=clamp(r.pitch-k*dy*sensitivity*.68,-.76,.62);
  }
  function toggleLock(){
    if(document.pointerLockElement===canvas){unlock();return;}
    if(screen!=='play')return;
    try{canvas.requestPointerLock?.()?.catch(()=>{});}catch{ /* Drag input stays available. */ }
  }
  function device(touch){
    if(config.touch===touch)return;
    config.touch=touch;r.touch=touch;ui.instructions(touch);
  }
  function beginPointer(event,fire=false){
    if(screen!=='play')return;
    const touch=event.pointerType!=='mouse';
    if(event.button!==0&&(touch||event.button!==2))return;
    device(touch);event.preventDefault();
    const id=event.pointerId,el=event.currentTarget;
    if(document.pointerLockElement!==canvas)el.setPointerCapture(id);
    const firing=fire||!touch&&event.button===0;
    const pickup=r.drive?.seat==='search'&&facingRear(r.drive)&&event.button===0;
    pointers.set(id,{x:event.clientX,y:event.clientY,el,touch,fire:firing,zoom:!touch&&event.button===2,
      pickup:pickup?[event.clientX,event.clientY]:null});
    if(!touch&&event.button===2)precise=true;
    if(firing){gun=true;pending.fire=true;pending.trigger=true;}
  }
  function movePointer(event){
    if(screen!=='play')return;
    const data=pointers.get(event.pointerId);
    if(data&&!data.touch){
      // A second mouse button changes the buttons bitmask on pointermove.
      // There is no second pointerdown or pointerup while zoom is held.
      const firing=!!(event.buttons&1),zoom=!!(event.buttons&2);
      if(firing!==data.fire||zoom!==data.zoom){
        if(firing&&!data.fire){pending.fire=true;pending.trigger=true;}
        data.fire=firing;data.zoom=zoom;
        syncPointers();
      }
    }
    if(document.pointerLockElement===canvas){
      rotate(event.movementX,event.movementY,false,true);
      return;
    }
    if(!data)return;
    rotate(event.clientX-data.x,event.clientY-data.y,data.touch);
    data.x=event.clientX;data.y=event.clientY;
  }
  function endPointer(event){
    if(!pointers.has(event.pointerId))return;
    const {pickup}=pointers.get(event.pointerId);
    if(pickup&&event.type==='pointerup'&&r.drive?.seat==='search'&&Math.hypot(pickup[0]-event.clientX,pickup[1]-event.clientY)<9){
      const point=art.project(r.drive.lane-.045,1.03,r.drive.z-1.06);
      const box=canvas.getBoundingClientRect();
      if(point&&Math.abs(event.clientX-box.left-point.x*box.width)<box.height*.27&&
        Math.abs(event.clientY-box.top-point.y*box.height)<box.height*.11)pending.use=true;
    }
    pointers.delete(event.pointerId);
    syncPointers();
  }
  function syncPointers(){
    gun=[...pointers.values()].some(p=>p.fire);
    precise=[...pointers.values()].some(p=>p.zoom);
  }

  on(canvas,'pointerdown',e=>beginPointer(e));
  on(ui.buttons.fire,'pointerdown',e=>beginPointer(e,true));
  on(document,'pointermove',movePointer);
  for(const event of ['pointerup','pointercancel','lostpointercapture'])on(document,event,endPointer,true);
  // Lock changes arrive asynchronously. Clearing the key set here can drop
  // an already held throttle or a new W press just after Alt was released.
  on(document,'pointerlockchange',releasePointers);
  // A second finger may never generate a click. A long hold can generate
  // one when the next beat has already re-enabled the same button.
  // Count contact only. Keep native keyboard and assistive activation.
  const onContact=new Set(['jump','toss','roll','change','use','view','reload','reflex','trigger','horn','rear','radio']);
  on(root,'pointerdown',event=>{
    if(event.pointerType==='touch'||event.pointerType==='pen')device(true);
    const b=event.target.closest('button');
    if(screen!=='play'||event.button!==0||!b||b.disabled)return;
    const key=b.dataset.act;
    if(onContact.has(key))pending[key]=true;
  },{passive:true,capture:true});
  on(root,'click',event=>{
    const b=event.target.closest('button');
    if(!b||b.disabled)return;
    const {act,site,mode:level,replay}=b.dataset;
    if(story&&(site||level||replay||['settings','list','practice','highlight','start'].includes(act)))return;
    if(onContact.has(act)&&(event.detail||event.pointerType))return;
    if(level&&screen==='select'){config.mode=level;r.mode=level;ui.options(config);return;}
    if(site&&screen==='select'){select(site);return;}
    if(replay&&screen==='settings'){start(replay);return;}
    if(act==='leave')exit();
    else if(act==='highlight')startHighlight();
    else if(act==='settings')mode('settings');
    else if(act==='audio')audio(!config.sound);
    else if(act==='practice'&&screen==='settings')start(null,true);
    else if(act==='start'||act==='restart')start(null,act==='restart'&&r.practice);
    else if(act==='list')select(r.site.id);
    else if(act==='continue')resume();
    else if(act==='pause')pause();
    else if(act==='skip')skip();
    else if(act==='sprint'){
      sprint=!sprint;b.setAttribute('aria-pressed',String(sprint));
    }else if(act==='fire'){
      if(event.detail===0&&screen==='play')pending.fire=true;
    }else if(act&&screen==='play')pending[act]=true;
  });
  on(ui.ids.fx,'change',()=>audio(ui.ids.fx.checked));
  on(ui.ids.voices,'change',()=>{
    config.voice=ui.ids.voices.checked&&config.voiceAvailable;
    ctx.enableVoice(config.voice);
  });
  on(ui.ids.focus,'change',()=>{config.autoFocus=r.autoFocus=ui.ids.focus.checked;});
  on(ui.ids.cuts,'change',()=>{config.cuts=r.cutMode=ui.ids.cuts.value;});
  on(ui.ids.detail,'change',()=>{
    recorder.clear();
    config.details=r.details=ui.ids.detail.value==='full';
    if(!r.details){
      r.marks=[];
      r.fly=r.fly.filter(p=>!['red','boot','arm'].includes(p.kind));
      for(const e of r.enemies){e.missing=null;e.both=false;}
    }
  });
  on(window,'keydown',event=>{
    if(screen==='play'&&event.code==='AltLeft'&&!event.ctrlKey&&!event.metaKey){
      event.preventDefault();
      if(!event.repeat)toggleLock();
      return;
    }
    if(event.ctrlKey||event.altKey||event.metaKey)return;
    const code=event.code;
    if(code==='Escape'&&!event.repeat){
      event.preventDefault();
      if(screen==='film'||screen==='highlight')skip();
      else if(screen==='pause'||screen==='settings')resume();
      else if(screen==='select')exit();
      else if(screen==='result'){if(story)exit();else select(r.site.id);}
      else pause();
      return;
    }
    if(event.target.matches?.('select,input,textarea'))return;
    if(screen==='select'&&!event.repeat){
      if(code==='Enter'&&!event.target.closest('button')){event.preventDefault();start();}
      if(code==='ArrowLeft'||code==='ArrowRight'){
        event.preventDefault();
        const i=operations.indexOf(r.site);
        select(operations[(i+(code==='ArrowLeft'?-1:1)+operations.length)%operations.length].id);
      }
      return;
    }
    if((screen==='film'||screen==='highlight')&&['Space','Enter'].includes(code)){
      event.preventDefault();
      if(!event.repeat)skip();
      return;
    }
    if(screen==='play'&&r.drive&&['KeyB','KeyH','KeyR'].includes(code)){
      event.preventDefault();device(false);
      if(!event.repeat)pending[{KeyB:'rear',KeyH:'horn',KeyR:'radio'}[code]]=true;
      return;
    }
    if(screen!=='play'||!(actions[code]||held.includes(code)||code==='KeyV'))return;
    event.preventDefault();
    device(false);
    if(code==='KeyV'&&!event.repeat)zoomed=!zoomed;
    if(code==='KeyR'&&!event.repeat){
      // Keyup can arrive before update(). Keep the first shot for one
      // simulation step. The held-key set handles subsequent rounds.
      pending.fire=true;
      if(r.reflex)pending.trigger=true;
    }
    if(actions[code]&&!event.repeat)pending[actions[code]]=true;
    pressed.add(code);
  });
  on(window,'keyup',event=>pressed.delete(event.code));
  on(window,'blur',pause);
  root.hidden=false;
  ctx.enableVoice(config.voice);
  ui.options(config);ui.instructions(config.touch);
  if(story){
    root.dataset.site='inver';
    root.style.setProperty('--op','#ffbb54');
    start();
    if(ctx.entryThrottle&&r.drive&&!r.drive.stopped)pressed.add(ctx.entryThrottle);
  }else select(id);
  return {update,pause,exit,finishSeat,get playing(){return ['play','film','select','highlight'].includes(screen);}};
}
