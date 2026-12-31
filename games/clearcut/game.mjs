import { createParkUI } from './park-ui.mjs';
import { createCoop } from './coop.mjs';
import { beltItem, quickKeys } from './quick-slots.mjs';
import { injuryHint } from './injuries.mjs';
import { createGameSession, bindStudyReturn } from '../shared/session.mjs';
import { diveHud, isSubmerged, tapDive } from './dive.mjs';
import { worldChooser, worldName, difficultyOf, preferredWorld, recentKey } from './world-slots.mjs';
import { createTitleShow } from './title-show.mjs';
import { createGameVoice } from './voice-player.mjs';
import { connectStick } from '../shared/touch-stick.mjs';
import { footAxes, scaleFootStick, walkInView, wrapView } from './on-foot.mjs';
import { bindCallVoice, showFeed } from './caller-feed.mjs';
import { storyPlayer, storyInsert, dispatchPlayer, isEpilogue } from './story-player.mjs';
import { cuffTiming, slipCuffs } from './arrest.mjs';
import { configureCuts, interruptCut, framing } from './moments.mjs';
import { nightGuide } from './night-guide.mjs';
import {summitHud} from './summit-ui.mjs';
import { emergencyUI } from './emergency-ui.mjs';
import { renderSpeech } from './speech-text.mjs';
import { createWorld } from './world.mjs';
import { buildingFor, buildingDirectory, BLOCK, districtFor, districtNames, HOME_ID } from './map.mjs';
import { localDistrict } from './outskirts.mjs';
import { drawDistrictMap, navigationRoute } from './district-map.mjs';
import { nearbyPerson, canTalkTo, pickUpCash } from './street.mjs';
import { createDialogue } from './dialogue.mjs';
import { rentChoice } from './opening-choice.mjs';
import { decideRent, createGameState, updateGame, interact, getInteraction, getObjective, serializeGame, drainEvents, localStop, refreshCast, availableActions,landFromInver } from './simulation.mjs';
import {atInver,inverMilestones,motorwayEntry} from './inver.mjs';
import { distance, timeLabel, clamp, roomFor } from './habitat.mjs';
import {beachName} from './strand.mjs';
import {islandPort,south} from './outer-islands.mjs';
import { isAir, isRider, isVessel, horn, types, usesFuel, touchSteer, canBailOut } from './fleet.mjs';
import { aimTarget, pursuitLabel, duelOfficer, settlePoliceDuel } from './patrol.mjs';
import { maxStars, wantedStars, wantedNames } from './pursuit.mjs';
import { mountDuel } from './duel.mjs';
import { settleStreetDuel } from './street-duels.mjs';
import { chamber, magazines, roundsLeft } from './rounds.mjs';
import {metroHud} from './metro-ui.mjs';
import { fireWeapon, firearm, shotActors, arm, lowerWeapon, gearNames, readyToAim, reloadTime } from './equipment.mjs';
import { roadVehicle, canLean, enterWindow, leaveWindow, panWindow, leaning, vehicleIntegrity } from './vehicle-sight.mjs';
import { displayTarget, drivingWaypoint, paintFuelGuide, useFuelGuide } from './road-view.mjs';
import { stuntLabel } from './handling.mjs';
import { venueFor } from './venues.mjs';
import { showing, nextFilm } from './screenings.mjs';
import { archive, createPhone, foodFor, isPhonePanel } from './phone.mjs';
import { pulseCue } from './voyage.mjs';
import { parkCue } from './parks.mjs';
import { alpineSnow } from './street-art.mjs';
import { terrainHeight } from './island.mjs';
import { canLaunch, launch } from './tether.mjs';
import { createEffects } from './audio.mjs';
import { mixDefaults, mixValue } from './sound-stage.mjs';
import { createRadio,toggleCarRadio } from './radio.mjs';
import { decorate, icon } from './ui-art.mjs';
import { ALBUM_KEY, loadAlbum, photoStop, savePicture, snapshot, stamp } from './city-pass.mjs';
import { finishPhoto } from './walks.mjs';
import { createFrameReport, createDeliveryMeter, frameProfile, loadReports, reportKey } from './frame-report.mjs';
import { filmPoint, filmCue, inOpening, newCampaign, equipItem, tellerReply, scenes as storyChapters } from './campaign.mjs';
import { myRoom,sites,streetExit } from './premises.mjs';
import { updateHints, inputHint, toggleHint, paintTravel } from './handset.mjs';
import { gripDialog } from './vehicle-grip.mjs';
import { paintParkour } from './parkour.mjs';
import {contractRoom,focusPicture,paintWorkTrail,paintWorkReceipt} from './shift-guide.mjs';
import {workIcon} from './shift-art.mjs';
import { nearbyGames } from './side-games.mjs';
import { consume } from './living.mjs';
import { createVaultUI } from './vault-ui.mjs';
import { createCityUI } from './city-ui.mjs';
import { portrait } from './voice-stage.mjs';
import { custodyProgress, useCustody, custodyStep, settleCellDuel } from './custody.mjs';
import { fileHud, undergroundHud } from './underworks-ui.mjs';
import { gearArt } from './gear-art.mjs';
import { carriedSupply, supplies, supplyGesture, supplyNames } from './inventory.mjs';
import { renderQuality } from './lighting.mjs';
import { displayDefaults, validateDisplay, drawingSize, presetDistance } from './preferences.mjs';
import {bridgeDeck} from './harbor-span.mjs';
import { parkingLabel } from './parking.mjs';
import { fireWarning } from './wreck-fuse.mjs';
import { chaptersFor, replayStart } from './story-chapters.mjs';
import { createSettings } from './game-settings.mjs';
import { boardTrick } from './city-atlas.mjs';
import { focusReady, focusSpan, airSignal, touchAimGain, lookLimit, sightPitch } from './focus.mjs';
import { operationFor, availableOperation } from './operation-sites.mjs';
import { mountOperations } from './operation-shell.mjs';

decorate();
const byId = id => document.getElementById(id);
byId('ammo').firstElementChild.replaceWith(gearArt('bag'));
for(const name of ['meal','water','kit','gear']){
  const glyph=byId('quick-'+name).firstElementChild;
  glyph.replaceWith(gearArt(name==='gear'?'pistol':name));
}
const canvas = byId('canvas'), begin = byId('begin'), startup = byId('startup');
const menu = byId('menu'), startLook = byId('start-look'), stick = byId('joystick');
const quickDialog=byId('quick-settings');
const interaction = byId('interact'), alternate = byId('alternate'), detail = byId('interaction-detail');
const cameraButton = byId('camera-mode'), talkButton = byId('talk');
const reticle = byId('reticle');
const venueIcons={cinema:'reel',gym:'weight',sports:'leap',arcade:'take',cafe:'coffee',restaurant:'plate'};
byId('sidegames').prepend(workIcon('arcade'));
const voice = createGameVoice(), sound = createEffects();
bindCallVoice(name=>voice.articulation(name));
const broadcast = createRadio(globalThis,sound.radioOutput);
document.addEventListener('pointerdown',sound.wake,{capture:true,passive:true});
document.addEventListener('keydown',sound.wake,true);
document.addEventListener('pointerdown',voice.wake,{capture:true,passive:true});
document.addEventListener('keydown',voice.wake,true);
const meter = createDeliveryMeter();
const report = createFrameReport();
let reports = [];
try { reports = loadReports(JSON.parse(localStorage.getItem(reportKey))); } catch { /* Memory only. */ }
let album = [], pendingPhoto = null;
try { album = loadAlbum(JSON.parse(localStorage.getItem(ALBUM_KEY))); } catch { /* Session album only. */ }
const params = new URLSearchParams(location.search);
// Old audition and standalone training bookmarks are normal game links now.
if(params.has('stimmen')||params.has('einsatz')){
  const link=new URL(location.href);
  for(const key of ['stimmen','einsatz']){params.delete(key);link.searchParams.delete(key);}
  history.replaceState(history.state,'',link);
}
const baseKey = 'studyflow-dead-end-v1';
let key = baseKey;
let backupKey = key + '-manual';
const preferencesKey = baseKey + '-controls';
const legacyLookKey = 'studyflow-dead-end-look-v1';
const defaults = {
  hudScale: 1.18, size: 1, inset: 22, lift: 26, captions: 1.02, background: 'dark', captionLanguage:'de', lefty: false,
  zoom: 1, sensitivity: 1, voice: false, sound: false, look: 'pixel', radar: true, adaptive: true, telemetry: false,
  rendering:'high', rayLight:false,marketSeason:'1',cuts:'all',speechTempo:1,voiceVolume:100,deviceVoice:true,
  autoFocus:true,touchAssist:true,driveAssist:true,graphicHits:true,difficulty:'normal',...mixDefaults,...displayDefaults,
};
const prefs = { ...defaults };
let hasSave = false, unreadableSlot = false;
try {
  const settings = JSON.parse(localStorage.getItem(preferencesKey));
  for (const name of Object.keys(prefs)) {
    const val = settings?.[name];
    if (typeof val === typeof defaults[name] && (typeof val !== 'number' || Number.isFinite(val))) prefs[name] = val;
  }
  if (localStorage.getItem(legacyLookKey) === 'sunset') prefs.look = 'sunset';
} catch { /* The game remains playable when browser storage is restricted. */ }
if (['pixel', 'sunset'].includes(params.get('style'))) prefs.look = params.get('style');
if (params.get('perf') === '1') prefs.telemetry = true;
for(const name of Object.keys(mixDefaults))prefs[name]=mixValue(prefs,name);
validateDisplay(prefs);
if(prefs.captionLanguage!=='en')prefs.captionLanguage='de';
if(![.86,1,1.13].includes(prefs.speechTempo))prefs.speechTempo=1;
const startDifficulty=byId('start-difficulty');
prefs.difficulty=difficultyOf(prefs.difficulty);

function restoreOrStart(saved) {
  // createGameSession passes null for an empty slot and calls without a
  // value on a read or parse failure. Never silently replace the latter.
  unreadableSlot = saved !== null && saved?.version !== 1;
  hasSave = saved?.version === 1;
  if (hasSave) return createGameState(saved);
  return emptyWorld();
}
function emptyWorld() {
  // Walking straight ahead reaches the ring next to Sofia, clear of the awning.
  return createGameState({ version: 1, x: 8.45, z: 12.9, heading: 0.19, parked: { x: 4.85, z: 12.2, heading: 0 } });
}
let session = createGameSession(key, restoreOrStart, serializeGame, () => state);
const state = session.state;
const rescue = emergencyUI(state,sound);
const paintFire=fireWarning(byId('motor-fire'),sound);
const guide = nightGuide(state);
const pressed = new Set(), hold = new Set(), input = { moveX: 0, moveY: 0 };
let gunPointer=null;
const keyBindings = { w: 'forward', arrowup: 'forward', s: 'backward', arrowdown: 'backward',
  a: 'left', arrowleft: 'left', d: 'right', arrowright: 'right', shift: 'sprint', i: 'up', k: 'down' };
let app, world, phone, coop, dialogue, vaultUI, updateCityUI;
let resize = () => {};
let elapsed = 0, messageEnds = 0, toastEnds = 0, receiptEnds = 0, lastHud = 0, lastSave = 0, lastRadar = -1;
const followUpLines = [];
let replayOrigin = null, replayValue = null;
let entered = false, cameraMode = 'third', jumpQueued = false, sprint = false, nearbyActor;
let graphicsLost = false, loadingSince = 0;
let ops=null,openOperation,openDuel,duelActive=false;
let lookOffset = 0, pitch = 0, drag, armedFocus = null, vaultTurn = null;
const summitCue=summitHud(byId('hud'));
let walkTo=null, hasMouse=matchMedia('(any-pointer:fine) and (any-hover:hover)').matches;
let cashBalance, gainUntil=0, lastNeed='', lastLock='', heartIndex=-1, touchMode=navigator.maxTouchPoints>0;
let renderLabel = 'WebGL 2', latestFrame = '', lastWeather, lastDistrict, saveFailed = false;
const resetStick = connectStick(stick, (x, y) => {
  if(x||y)walkTo=null;
  // The on-screen centre can be between physical pixels. Ignore sub-pixel
  // offsets on the minor axis so a straight push stays straight.
  input.moveX = Math.abs(x)<.018 ? 0 : x;
  input.moveY = Math.abs(y)<.018 ? 0 : y;
});

let heardOnPhone=null;
function readLine(text,actor,options={}){
  // Text emitted on the very tick a movie starts already enters the journal.
  // Never launch that reading just to cut it off with the opening frame.
  if(!voice.available||!prefs.voice)return;
  // During back-to-back films storyClip already holds the *next* shot.
  // The current film still owns the speaker until the last frame.
  if(options.owner!=='film'&&(state.storyClip||movie.active()))return;
  const playback=voice.speak(text,actor,{tempo:prefs.speechTempo,...options});
  if(options.owner==='phone'){
    heardOnPhone=null;
    const world=state;
    playback.then(result=>{
      if((result==='recorded'||result==='device')&&world===state)
        heardOnPhone={text,actor,until:performance.now()+30000};
    });
  }
  return playback;
}
const filmLine=owner=>(text,actor,seconds,continueLine,shot)=>readLine(text,actor,{
  seconds,continueLine,owner,...(shot==='warning'?{tempo:prefs.speechTempo*.91}:{})
});
const captionLanguage=()=>prefs.captionLanguage;
let landingDelay = 0;
function returnToScene(id, natural) {
  landingDelay = 0;
  if(!app||ops||graphicsLost||!entered||menu.open||state.storyClip||document.hidden)return false;
  // The film still covers the canvas. Render the new pose before lifting it.
  world.prepareReturn(id,state);
  world.setView(lookOffset,pitch,prefs.zoom);
  world.update(state,0);
  const blend = !state.stillCuts && state.cutMode!=='off';
  if (natural && blend && id==='inver') {
    // Pose the new neighbourhood and draw it on separate frames. The
    // player's two-frame dissolve lead still covers the first GPU pass.
    requestAnimationFrame(()=>{
      if (movie.active() && !graphicsLost && !ops) app.renderNextFrame = true;
    });
  } else app.renderNextFrame = true;
  return blend;
}
const movie=storyPlayer({pause:()=>pause('film'),resume,returnToScene,captionLanguage,speak:filmLine('film'),stopVoice:()=>voice.stop(),warm:voice.warm,holdVoice:voice.hold,
  routeFilm:video=>sound.routeFilm(video,voice.available&&prefs.voice&&prefs.voiceVolume>0)});
const cutaway=dispatchPlayer(sound.routeFilm,filmLine('cutaway'),()=>voice.stop('cutaway'),captionLanguage);
let speakerActor,callPortrait;
function syncLips(){
  if(callPortrait){
    if(elapsed>=messageEnds||!callPortrait.face.isConnected){
      callPortrait.feed?.dispose();
      callPortrait=null;
    }
    else if(!callPortrait.face.parentElement.hidden && elapsed>=callPortrait.next){
      const t=elapsed-callPortrait.since;
      const level=voice.speaking?voice.level():!prefs.voice&&t<4.8?.34+.32*Math.sin(23*t):0;
      callPortrait.draw(level,t*1000);
      callPortrait.next=elapsed+.075;
    }
  }
  const id=voice.person;
  const actor=id&&(state.extraPeople?.find(a=>a.id===id)||world.people.find(a=>a.id===id));
  if(speakerActor&&speakerActor!==actor){
    speakerActor.speechLevel=0;
    speakerActor.speechBrightness=0;
  }
  speakerActor=actor;
  if(actor){
    const shape=voice.articulation();
    actor.speechLevel=shape?.open||0;
    actor.speechBrightness=shape?.bright||0;
  }
}
const choiceDialog=byId('rent-choice');
const takeover=byId('vehicle-grip'), openGrip=gripDialog(takeover,sound);
const openRentChoice=rentChoice(choiceDialog,path=>{
  if(!decideRent(state,path))return;
  choiceDialog.close();
  clearInput();
  sound.play('select');
  lookOffset=pitch=0;
  world.setView(0,0,prefs.zoom);
  done();
  resume();
});
function running() { return !takeover.open && !choiceDialog.open && !ops && entered && !graphicsLost && !menu.open && !quickDialog.open && !document.hidden && !movie.active(); }
function showScene() {
  if(!running())return false;
  const reportCall=state.dispatchPreview;
  if(reportCall){
    if(state.time>reportCall.until||!state.stars||state.arrest||state.jail||state.defeat||state.detained)
      delete state.dispatchPreview;
    else if(state.time>=reportCall.after&&!state.storyClip&&!state.moment?.held&&!state.streetResistance&&
      !state.inCar&&!state.scoped&&!state.leap&&!state.police.interview&&!state.talkTarget&&!state.emergency&&
      !pressed.has('r')&&!hold.has('burst')&&!(state.conflictUntil>state.time)){
      delete state.dispatchPreview;
      state.dispatchAgain=state.time+45;
      movie.start('dispatch',prefs.sound,false,false,true);
      return true;
    }
  }
  if(!state.storyClip){
    if(state.film.scene!=='choice')return false;
    lendMouse();
    pause();
    messageEnds=0;
    byId('subtitle').hidden=true;
    openRentChoice();
    return true;
  }
  const clip=state.storyClip;
  delete state.storyClip;
  if(state.nextStoryClip){
    state.storyClip=state.nextStoryClip;
    delete state.nextStoryClip;
  }
  if(clip==='decision'||clip==='bank'||clip==='draw'){
    lookOffset=pitch=0;
    world.setView(0,0,prefs.zoom);
  }
  if(clip==='knock' && state.film.scene==='raid'){
    // takePosition has already lined up Milo with the doorway.
    lookOffset=0;
    pitch=0;
    world.setView(lookOffset,pitch,prefs.zoom);
  }
  state.manualView=(clip==='lookout'||clip==='arrival')&&state.film.scene==='hideout'?'':state.film.scene;
  // The chapter payout is still readable when the last shot fades.
  if(!isEpilogue(clip))messageEnds=0;
  save();
  report.pause();
  landingDelay = clip==='inver' ? .5 : 0;
  movie.start(clip,prefs.sound,false,state.film.entrusted>=180);
  return true;
}
function setText(element, text) {
  if (element.textContent !== text) element.textContent = text;
}
function show(id, on) { const element = byId(id); if (element.hidden === !!on) element.hidden = !on; }
// Menus need a cursor. Only explicit Alt/Escape releases cancel the
// preference. A movie can hold the lock throughout its whole playback.
let restoreMouse=false;
function lendMouse(){
  if(document.pointerLockElement!==canvas)return;
  restoreMouse=true;
  document.exitPointerLock();
}
function reclaimMouse(){
  if(!restoreMouse||!running()||ops||lockedView()||touchMode||document.pointerLockElement||
     state.film.talking||state.film.keypad||state.talkTarget||state.police.interview||
     state.doorPuzzle||!document.hasFocus())return;
  restoreMouse=false;
  try{canvas.requestPointerLock()?.catch(()=>{restoreMouse=true;});}catch{restoreMouse=true;}
}
function clearInput(keepMouse=false) {
  vaultTurn=null;
  pressed.clear();
  hold.clear();
  gunPointer=null;
  jumpQueued = false;
  drag = null;
  walkTo = null;
  if (!keepMouse) lendMouse();
  resetStick();
}

function save(retry = false) {
  if (replayOrigin || !entered) return true;
  // A managed browser may later grant access to a pre-existing save that
  // could not be read at launch. Only an explicit retry may replace it.
  if (saveFailed && retry !== true) return false;
  const ok = (!unreadableSlot || retry === true) && session.save();
  if (ok) {
    unreadableSlot=false;
    if(rememberedSlot!==key&&slots.value!=='archive'){
      try{
        localStorage.setItem(recentKey(slotMode),slots.value);
        rememberedSlot=key;
      }catch{ /* A full preferences store does not invalidate a world save. */ }
    }
  }
  if (!ok && !saveFailed) say({ type: 'notification', text: 'Speichern pausiert · Sichere deinen Stand unter Handy → Speichern als Datei.' });
  saveFailed = !ok;
  return ok;
}
function manualSave() {
  if(replayOrigin)return false;
  try {
    localStorage.setItem(backupKey, JSON.stringify({ date: new Date().toISOString(), data: serializeGame(state) }));
    return true;
  } catch { return false; }
}
function backupInfo() {
  try {
    const file = JSON.parse(localStorage.getItem(backupKey));
    return file?.data?.version === 1 ? new Date(file.date).toLocaleString('de-CH') + ' · $' + file.data.money : '';
  } catch { return ''; }
}
function restore(imported = null) {
  if(replayOrigin)return false;
  try {
    const file = imported ? null : JSON.parse(localStorage.getItem(backupKey));
    if (!imported && file?.data?.version !== 1) return false;
    const next = imported || createGameState(file.data);
    if (next.film.scene !== 'free' && (next.film.scene === 'shift') !== (state.rating === 'friendly')) return false;
    next.rating = state.rating;
    next.stars=Math.min(next.stars,maxStars(next));
    if (!saveFailed) localStorage.setItem(key, JSON.stringify(serializeGame(next)));
    installWorld(next);
    say({ type: 'notification', text: saveFailed ? 'Nur für diese Runde geladen · Vor dem Verlassen exportieren.' :
      imported ? 'Spielstand aus Datei geladen.' : 'Manueller Spielstand geladen.' });
    return true;
  } catch { return false; }
}
function installWorld(next) {
    coop?.leave();
    for (const k of Object.keys(state)) delete state[k];
    Object.assign(state, next);
    configureCuts(state,prefs.cuts,matchMedia('(prefers-reduced-motion: reduce)').matches);
    state.autoFocus=prefs.autoFocus;state.graphicHits=prefs.graphicHits;state.liveNews=prefs.liveNews;
    state.difficulty=prefs.difficulty;
    cashBalance=state.money;
    gainUntil=receiptEnds=0;
    pendingPhoto = null;
    sprint = false;
    armedFocus = null;
    reticle.classList.remove('lock');
    reticle.style.left = reticle.style.top = '';
    broadcast.pause();
    sound.pause?.();
    sound.reset();
    world.reset();
    restoreView();
    dialogue.clear();
    followUpLines.length = 0;
    lookOffset = pitch = messageEnds = toastEnds = 0;
    world.setView(0, 0, prefs.zoom);
    vaultTurn=null;
    phone.close();
}

// Rehearse from a clean checkpoint. The original live state is held apart
// until the player returns. Storage and co-op always belong to the main story.
function chapterMenu(){
  const reason=unreadableSlot?'damaged':saveFailed?'storage':(!entered&&!hasSave)?'empty':
    coop?.busy()?'crew':!app||!world||graphicsLost||(!entered&&begin.disabled)||ops||movie.active()?'wait':'';
  return {reason,replay:state.chapterReplay,rows:chaptersFor(replayOrigin||state,slotMode)};
}
function prepareChapter(id){
  if(chapterMenu().reason)return null;
  let next=id==='resume'?replayOrigin:replayStart(replayOrigin||state,id,slotMode);
  if(!next)return null;
  if(!replayOrigin&&entered&&!save())return null;
  let newer=false;
  if(id==='resume'){
    // Another tab may have advanced or replaced the selected slot while this
    // branch was running. Never commit the old in-memory snapshot over it.
    try{
      const raw=localStorage.getItem(key);
      if(raw!==replayValue){
        const data=JSON.parse(raw);
        if(data?.version!==1)return ()=>location.reload();
        next=createGameState(data);
        newer=true;
      }
    }catch{
      // Keep replayOrigin set so blur/pagehide cannot write a stale world.
      return ()=>location.reload();
    }
    replayOrigin=replayValue=null;
  }else{
    if(!replayOrigin){
      try{replayValue=localStorage.getItem(key);}
      catch{saveFailed=true;return null;}
      replayOrigin={...state,openPanel:null,handsetOpen:false};
    }
    next.chapterReplay=id;
  }
  if(menu.open)phone.close();
  next.rating=slotMode?'brutal':'friendly';
  installWorld(next);
  byId('hud').toggleAttribute('data-replay',!!replayOrigin);
  return ()=>{
    if(newer)say({type:'notification',text:'Neuerer Spielstand aus einem anderen Tab geladen.'});
    if(!entered)beginPlay(true);
    else {
      firstStop=state.film.scene==='shift'&&state.film.help;
      refreshCast(state);
      canvas.focus({preventScroll:true});
      resume();
      events();
    }
  };
}

function applySettings(changed) {
  let stored=true;
  if(changed==='rayLight'&&!prefs.rayLight)prefs.rayDepth=prefs.surfaceRays=false;
  if(report.active&&report.profile!==frameProfile(prefs))report.stop();
  voice.configure(prefs);
  if(Object.hasOwn(mixDefaults,changed)||changed==='masterMix'||changed==='voiceVolume'){
    if(Object.hasOwn(mixDefaults,changed))prefs[changed]=mixValue(prefs,changed);
    sound.configure(prefs);
    try{localStorage.setItem(preferencesKey,JSON.stringify(prefs));}catch{stored=false;}
    return stored;
  }
  configureCuts(state,prefs.cuts,matchMedia('(prefers-reduced-motion: reduce)').matches);
  state.autoFocus=prefs.autoFocus;
  state.graphicHits=prefs.graphicHits;
  if(!entered)updateRatingDetail();
  state.liveNews=prefs.liveNews;
  state.marketSeason=prefs.marketSeason;
  startDifficulty.value=state.difficulty=difficultyOf(prefs.difficulty);
  const css = document.documentElement.style;
  css.setProperty('--hud-scale', [1,1.18,1.34].includes(prefs.hudScale)?prefs.hudScale:defaults.hudScale);
  css.setProperty('--size', clamp(prefs.size, 0.88, 1.3));
  css.setProperty('--pad-x', clamp(prefs.inset, 8, 62) + 'px');
  css.setProperty('--pad-y', clamp(prefs.lift, 10, 90) + 'px');
  css.setProperty('--caption-size', clamp(prefs.captions, 0.87, 1.5) + 'rem');
  css.setProperty('--caption-bg', prefs.background === 'solid' ? '#03040b' : prefs.background === 'soft' ? '#10132299' : '#101529ed');
  document.querySelector('.game-bottom').classList.toggle('lefty', prefs.lefty);
  startLook.value = prefs.look;
  if (changed === 'voice' || changed === 'start') voice.enable(prefs.voice);
  if (changed === 'sound' || changed === 'start') {
    sound.configure(prefs);
    // Native film playback is independent of Web Audio availability.
    if(sound.supported||sound.records.native){
      try { prefs.sound = sound.enable(prefs.sound); } catch { prefs.sound = false; }
    }
    if(!quickDialog.open)broadcast.configure(state,prefs);
    if (changed === 'sound' && prefs.sound) sound.play('notice');
  }
  if (changed) {
    try {
      localStorage.setItem(legacyLookKey, prefs.look);
      localStorage.setItem(preferencesKey, JSON.stringify(prefs));
    } catch { stored=false; }
  }
  if (!world) return stored;
  world.setView(lookOffset, pitch, prefs.zoom);
  world.setStyle(prefs.look);
  // The initial resize and ResizeObserver already applied the title settings.
  // Reading clientWidth here immediately after showing the HUD would make the
  // browser lay out the whole page synchronously for a second time.
  if(changed!=='start')resize();
  meter.reset();
  latestFrame = '';
  lastRadar = -1;
  show('telemetry', prefs.telemetry || report.active);
  return stored;
}
function startReport(quick=false) {
  const distance=prefs.viewDistance||presetDistance(renderQuality(prefs.rendering).detail);
  report.start(renderLabel + ' · ' + (prefs.look === 'pixel' ? 'Pixelstadt' : 'Küstenstadt') +
    (prefs.adaptive ? ' · Adaptiv' : ' · Fix') + ' · ' + canvas.clientWidth + '×' + canvas.clientHeight+
    ' · '+prefs.rendering+' · '+prefs.renderScale+' % · '+distance+' m',frameProfile(prefs),quick);
  show('telemetry', true);
  say({ type: 'notification', text: quick?(prefs.uiLanguage==='en'?'FPS test · Play normally for 15 seconds.':'FPS-Test · Spiele 15 Sekunden weiter.'):
    'FPS-Test läuft · Spiele eine Minute wie gewohnt.' });
}
function takePhoto(tripName) {
  if (!running() || pendingPhoto || state.aiming || state.time - state.lastShot < 1) return;
  const spot = photoStop(state);
  const title=typeof tripName==='string'?tripName:null;
  pendingPhoto = { title: title || spot?.title || lastDistrict || 'Westkai', spot: spot?.id,
    when: 'Tag ' + state.day + ' · ' + timeLabel(state), mode: state.rating };
}
function captureFrame() {
  if (!pendingPhoto) return;
  const photo = pendingPhoto;
  pendingPhoto = null;
  try {
    let frame;
    if(photo.wildlife){
      const {x,z,lift}=photo.wildlife;
      const point={x,z,y:terrainHeight(x,z)};
      const {x:u,y:v}=world.projectSpot(point,lift);
      const span=Math.abs(v-world.projectSpot(point).y)*3.53;
      frame={x:u,y:v,span};
      delete photo.wildlife;
    }
    photo.image = snapshot(canvas,frame);
    sound.play('camera');
    let storage;
    try { storage = localStorage; } catch { /* Keep the picture in memory. */ }
    const saved = savePicture(album, storage, photo);
    const earned = stamp(state, photo.spot);
    if (finishPhoto(state,photo.title) || earned) save();
    const title = earned ? 'Neuer Fotostempel' : 'Foto aufgenommen';
    say({ type: 'notification', text: title + ' · ' + photo.title + (saved ? '' : ' · Nur diese Runde') });
    sound.play('select');
  } catch {
    say({ type: 'notification', text: 'Das Bild konnte nicht aufgenommen werden.' });
  }
}
applySettings();
byId('start-sound').checked=prefs.sound;
byId('start-voice').checked=prefs.voice && voice.available;
byId('start-voice').disabled=!voice.available;
// Open the selected audio device on the user's own gesture, before the city
// and controls need their first paint. No music or samples play on the menu.
function primeOutput(){
  if(entered)return;
  if(byId('start-sound').checked&&sound.supported){
    try{sound.configure(prefs);sound.enable(true);}catch{/* Retry on Play. */}
  }
  if(byId('start-voice').checked&&voice.available)voice.enable(true);
}
for(const id of ['begin','world-proceed'])byId(id).addEventListener('pointerdown',primeOutput);
byId('start-sound').addEventListener('change',e=>{
  if(e.target.checked)primeOutput();
  else sound.enable(false);
});
byId('start-voice').addEventListener('change',e=>{
  if(e.target.checked)primeOutput();
  else voice.enable(false);
});
startLook.addEventListener('change', () => { prefs.look = startLook.value; applySettings('look'); });
startDifficulty.addEventListener('change',()=>{ prefs.difficulty=difficultyOf(startDifficulty.value);applySettings('difficulty'); });
const slots = byId('start-slot');
const titleShow=createTitleShow(startup);
const quickSettings=createSettings({chapterMenu,prepareChapter,prefs,defaults,apply:applySettings,pause,resume,sound,voice,
  report,reports,startQuickTest(){if(menu.open)phone.close();startReport(true);},
  entered:()=>entered,readout:()=>({width:canvas.width,height:canvas.height,backend:renderLabel})});
if(params.get('mode')==='friendly')document.querySelector('[name=rating][value=friendly]').checked=true;
let slotMode,rememberedSlot;
const startLabel = () => hasSave ? 'Weiterspielen' : 'Spielen';
function slotKey(night, number) {
  const prefix = baseKey + (night ? '-afterdark' : '');
  // The old city preview used -slot4. Preserve that save and its manual backup in place.
  if (number === 'archive') return prefix + '-slot4';
  if (number === '4') return prefix + '-slot4-story';
  return prefix + (number === '1' ? '' : '-slot' + number);
}
function listSlots(night) {
  const archive = slots.querySelector('[value="archive"]');
  let available = false;
  try {
    const oldKey = slotKey(night, 'archive');
    available = localStorage.getItem(oldKey) !== null || localStorage.getItem(oldKey + '-manual') !== null;
  } catch { /* Nothing to list if storage is unavailable. */ }
  if (available && !archive) slots.add(new Option('Archiv', 'archive'));
  if (!available && archive) {
    if (slots.value === 'archive') slots.value = '4';
    archive.remove();
  }
  for (const option of slots.options) {
    const number = option.value;
    const name = number === 'archive' ? 'Archiv' : number;
    try {
      const data = JSON.parse(localStorage.getItem(slotKey(night, number)));
      const label = !data ? 'Neu' : data.version === 1 ? worldName(data.worldName)||'$' + data.money : 'Unbekannt';
      setText(option, name + ' · ' + label);
    } catch { setText(option, name + ' · Lokal'); }
  }
}
function updateRatingDetail(){
  const night=document.querySelector('[name=rating]:checked').value==='brutal';
  setText(byId('rating-detail'),night?'Mietschulden & Banküberfall · '+(prefs.graphicHits?'sichtbares Blut':'Gore aus'):
    'Pizzaschicht bei Sofia · Treffer ohne Blut');
}
function selectSlot(force=false) {
  if (entered) return;
  const night = document.querySelector('[name=rating]:checked').value === 'brutal';
  startup.classList.toggle('afterdark', night);
  updateRatingDetail();
  listSlots(night);
  if(slotMode!==night){
    slotMode=night;
    slots.value=preferredWorld(params,night,slotKey,k=>localStorage.getItem(k));
  }
  const selected = slotKey(night, slots.value);
  if (selected === key && force!==true) return;
  key = selected;
  backupKey = key + '-manual';
  session = createGameSession(key, restoreOrStart, serializeGame, () => state);
  coop?.leave();
  for (const k of Object.keys(state)) delete state[k];
  Object.assign(state, session.state);
  titleShow.choose(night,state.film);
  if (!begin.disabled) setText(begin.firstElementChild,startLabel());
}
selectSlot();
slots.addEventListener('change', selectSlot);
for (const radio of document.querySelectorAll('[name=rating]')) radio.addEventListener('change', selectSlot);
const newWorld = byId('new-world'),worldDialog=byId('world-dialog');
worldChooser({opener:newWorld,dialog:worldDialog,slots,slotKey,scenes:storyChapters,
  nightMode:()=>document.querySelector('[name=rating]:checked').value==='brutal',
  prepare(night,name){
    if(entered||begin.disabled)throw Error('Game unavailable');
    const fresh=emptyWorld();
    newCampaign(fresh,night?'brutal':'friendly',true);
    fresh.worldName=name;
    return {state:fresh,save:serializeGame(fresh)};
  },
  launch(number,fresh){
    slots.value=number;
    selectSlot(true);
    // Keep a reload on the new world even when a bookmark selected a different slot.
    const link=new URL(location.href);
    link.searchParams.set('slot',number);
    if(startup.classList.contains('afterdark'))link.searchParams.delete('mode');
    else link.searchParams.set('mode','friendly');
    history.replaceState(history.state,'',link);
    // Keep the unsaved opening cue, which is deliberately absent on reload.
    Object.assign(state,fresh);
    saveFailed=unreadableSlot=false;
    beginPlay(true);
  }
});

function presentLine(event) {
  const target = byId('subtitle');
  dialogue?.speaker(event);
  callPortrait?.feed?.dispose();
  renderSpeech(target,event.text,event.speaker ? event.speaker + ' · ' : '');
  callPortrait=null;
  if(event.caller==='tobi'){
    const face=document.createElement('canvas');
    face.width=112;face.height=64;
    face.setAttribute('aria-hidden','true');
    target.prepend(face);
    const draw=portrait(face,1,event.caller);
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
      const feed=showFeed(target,'Tobi',event.text);
      callPortrait={face,draw,feed,since:elapsed,next:elapsed};
      feed.play();
    }
  }
  target.hidden = false;
  messageEnds = elapsed + Math.max(4, event.text.length / 13);
  // A completed preview counts once. Still archive and caption the briefing.
  const recent=heardOnPhone;
  heardOnPhone=null;
  if(recent&&recent.text===event.text&&recent.actor===event.speaker&&performance.now()<recent.until)return;
  if (!event.radio || prefs.sound) readLine(event.text,event.speaker,{person:event.person});
}
function say(event) {
  if (event.type === 'subtitle') {
    followUpLines.length = 0;
    archive(state, event.speaker, event.text, event.person);
    // Closing the bag can synchronously start the bank film before done().
    // Keep the chapter entry, but don't read it over the film or after it.
    if(event.film&&movie.active())return;
    if (event.local) { messageEnds=0; dialogue?.speaker(event); readLine(event.text,event.speaker,{person:event.person,owner:'street'}); return; }
    presentLine(event);
  } else if(event.receipt) {
    paintWorkReceipt(byId('work-receipt'),event);
    receiptEnds=elapsed+5.5;
  } else {
    setText(byId('toast'), event.text);
    byId('toast').classList.toggle('star-update',event.text.startsWith('Fahndungsstufe '));
    show('toast', true);
    toastEnds = elapsed + 3.5;
    if (event.text.includes('Fahndung') || event.text.includes('Hilferuf')) sound.play('notice');
  }
}
function events() {
  let spoken = false;
  for (const event of drainEvents(state)) {
    // A recipient and the dispatcher may speak on the same delivery. Save
    // both right away, then let them share the subtitle slot in order.
    if (spoken && event.type === 'subtitle') {
      archive(state, event.speaker, event.text, event.person);
      followUpLines.push(event);
    } else {
      say(event);
      if (event.type === 'subtitle') spoken = true;
    }
  }
}
function done() {
  if(state.streetDuelRequest && !ops){
    const challenge=state.streetDuelRequest;
    delete state.streetDuelRequest;
    openDuel(challenge);
    return;
  }
  events();
  save();
  if (!menu.open) {
    world.setWaypoint(drivingWaypoint(state));
    world.update(state, 0);
    refreshHud();
  }
}
// First-person interaction must refer to a vehicle visible in the view.
// Sample the body, not just its centre, for close vehicles at screen edges.
function visibleInteractionVehicle(car) {
  if (cameraMode !== 'first' || state.inCar || state.swimming) return true;
  const body=types[car.rideType] || types.car, heading=car.heading || 0;
  const forwardX=Math.sin(world.cameraBearing), forwardZ=Math.cos(world.cameraBearing);
  const sx=Math.cos(heading), sz=-Math.sin(heading), fx=Math.sin(heading), fz=Math.cos(heading);
  for (const side of [-body.radius, 0, body.radius]) for (const along of [-body.axle, 0, body.axle]) {
    const x=car.x+sx*side+fx*along, z=car.z+sz*side+fz*along;
    if ((x-state.x)*forwardX+(z-state.z)*forwardZ <= .05) continue;
    for (const lift of [.5,1.4]) {
      const p=world.projectSpot({x,z,y:car.y ?? terrainHeight(car.x,car.z)},lift);
      if(p.x>=0 && p.x<=1 && p.y>=0 && p.y<=1) return true;
    }
  }
  return false;
}
function currentInteraction() {
  if(dialogue?.active||framing(state))return null;
  const candidate=getInteraction(state, world.ambient, visibleInteractionVehicle, world.people);
  if(candidate?.id.startsWith('pine:photo:')){
    const {x,z,lift}=candidate;
    const view=world.projectSpot({x,z,y:terrainHeight(x,z)},lift);
    const ahead=(x-state.x)*Math.sin(world.cameraBearing)+(z-state.z)*Math.cos(world.cameraBearing);
    if(cameraMode==='first'&&ahead<=0||view.x<.075||view.x>.925||view.y<.105||view.y>.895){
      return {...candidate,label:'Tier ins Bild nehmen',disabled:true};
    }
  }
  return candidate;
}
function action(requested) {
  if(framing(state))return;
  if(running()&&state.film.talking&&state.film.answerUntil&&!requested) {
    tellerReply(state,'exit');
    return;
  }
  if (!running() || dialogue?.active || state.police.interview || state.film.talking || state.film.keypad || state.wheelUntil>state.time) return;
  if(!requested&&!byId('stop-options').hidden)return revealStop();
  const primary = currentInteraction();
  if(primary?.disabled&&primary.id.startsWith('pine:photo:'))return;
  if(primary?.id==='fitness:lift'&&(!requested||requested===primary.id)){
    if(!primary.disabled)phone.open('bench',interaction,primary);
    return;
  }
  if(primary?.id.startsWith('fight-')&&(!requested||requested===primary.id)){
    openOperation(primary.id.slice(6));
    return;
  }
  if (!requested && !primary && !byId('vault-turn').hidden) return faceVaultExit();
  if (!requested && !primary && nearbyActor) { dialogue.start(); return; }
  if (state.jail && primary) {
    if(primary.pickAction && (!requested || requested===primary.id)){
      showChoices(primary,interaction);
      return;
    }
    const choice=requested ? availableActions(primary).find(item=>item.id===requested) : primary;
    if(choice?.talkTo){
      const actor=state.cellmates?.find(a=>a.id===choice.talkTo);
      if(actor&&!choice.disabled)dialogue.start(actor);
      return;
    }
  }
  const money = state.money, wasInside = state.interior, oldUnit = state.unit, wasInCar = state.inCar;
  const previousLook=footView();
  const subject = state.activities.active?.id;
  const selected = interact(state, requested, world.ambient, world.people, visibleInteractionVehicle);
  if(selected?.id==='cell:duel' && state.jail?.duel){
    openDuel({kind:'prison',name:'Dario'});
    return;
  }
  if(state.walkPhoto){takePhoto(state.walkPhoto);state.walkPhoto=null;}
  if(['cell:bars','cell:dig','cell:burrow'].includes(selected?.id)&&!selected.disabled)sound.play('file');
  if(['cell:cover','cell:spoon','cell:poster'].includes(selected?.id)&&!selected.disabled)sound.play('zip');
  if (selected && !selected.disabled) {
    if(state.seat&&selected.prop?.kind==='chair'&&roomFor(state)?.kind==='cinema'){
      resetStick();
      walkTo=null;
      state.heading=state.seat.heading;
      pitch=lookOffset=0;
      world.setView(0,0,prefs.zoom);
    }
    if(selected.id.startsWith('contract:')&&state.summitLook?.at===state.time){
      clearInput();
      lookOffset=-viewOffset();
      pitch=state.summitLook.balcony?-.35:-.47;
      world.setView(lookOffset,pitch,prefs.zoom);
      sound.play(state.summitLook.balcony?'scope':'tuned');
      delete state.summitLook;
    }
    if(selected.id==='film:stand'){
      clearInput();
      lookOffset=pitch=0;
      world.setView(0,0,prefs.zoom);
    }
    if(selected.id==='descent:stop')clearInput();
    if(selected.id.startsWith('slalom:')){
      resetStick();walkTo=null;lookOffset=pitch=0;
      world.setView(0,0,prefs.zoom);
    }
    if(selected.id.startsWith('park:')&&state.parkRound){
      resetStick();walkTo=null;lookOffset=pitch=0;
      world.setView(0,0,prefs.zoom);dialogue.clear();
    }
    if(selected.id.startsWith('pine:photo:')&&!pendingPhoto){
      takePhoto(selected.detail);
      if(pendingPhoto){
        pendingPhoto.wildlife=selected;
        if(!state.stillCuts)canvas.animate?.([{opacity:.2},{opacity:1}],{duration:135,easing:'ease-out'});
      }
    }
    if (selected.id.startsWith('photo-') && selected.id !== 'photo-board' ||
        selected.id.startsWith('activity:') && ['portrait', 'voices', 'steam', 'birds'].includes(subject) &&
        /Foto|fotografieren|Auslöser|aufnehmen/.test(selected.label)) takePhoto();
    const transition = wasInside !== state.interior || wasInCar !== state.inCar || state.unit !== oldUnit;
    if(selected.id==='metro:alight'||selected.id==='metro:choose'||selected.id==='metro:board'||
      ['rail:stairs','rail:street','rail:on','rail:off','bus:ride','bus:off'].includes(selected.id)){
      resetStick();
      walkTo=null;
      lookOffset=state.onTrain||state.busRide?0:-viewOffset();
      pitch=0;
      world.setView(lookOffset,0,prefs.zoom);
    }
    if(selected.pulse&&state.induction?.at===state.time){
      const {complete,positive,good}=state.induction;
      sound.play(good?'magnet':'static',complete?2:Number(positive));
    }else if((selected.id.startsWith('voyage:')||selected.id==='film:hideout'||selected.radio)&&selected.meter!=null)
      sound.play(state.gesture?.pose===(selected.radio?'receiver':'repair')&&state.gesture.at===state.time?'tuned':'static');
    else if(selected.id.startsWith('round:')&&state.parkRound){
      const r=state.parkRound;
      sound.play(!r.good?'static':r.p.mode==='box'?'strike':selected.id.endsWith(':0')?'key0':'key2');
    }
    else if(wasInCar!==state.inCar) {
      // A filmed door closes at the actual point of contact. Free
      // boarding and exit still get feedback with inserts switched off.
      const cue=state.moment;
      if(!cue||cue.manual||cue.at!==state.time||!(cue.shot.id.startsWith('pull-')||cue.shot.id==='seat-belt')){
        sound.play(state.rideType==='bike'?'bike':['skate','boat','jetski','motorcycle'].includes(state.rideType)?'strap':'car-door');
      }
    }
    else if(selected.id==='repel'){
      if(!state.moment||state.moment.manual||state.moment.at!==state.time)sound.play('strap');
    }else sound.play(transition ? 'door' : state.money > money ? 'coin' : 'select');
    if (transition) {
      dialogue.clear();
      resetStick();
      walkTo=null;
      if(!wasInCar && state.inCar){
        // Orbit in foot mode is relative to the last walking direction.
        // Start each new ride facing forward, keeping the chosen camera mode.
        lookOffset=pitch=0;
      }else if(wasInside!==state.interior || oldUnit!==state.unit){
        if(!selected.id.startsWith('metro:')&&roomFor(state)?.kind!=='cinema'&&state.film.scene==='free'&&!state.jail&&!state.onTrain&&!state.inCar&&!state.arrest&&state.manualView==='free'){
          // Preserve the player's last manual view through ordinary doors.
          // Authored sequences still set a ready-to-play direction on arrival.
          if(cameraMode==='first')state.heading=previousLook;
          else lookOffset=wrapView(previousLook-state.heading-viewOffset());
        }else{
          // A story door sets an authored heading. Cancel the decorative
          // pixel-camera offset here so moving sideways follows the pavement.
          lookOffset=-viewOffset();
          pitch=0;
        }
      }
      world.setView(lookOffset, pitch, prefs.zoom);
      lastRadar = -1;
    }
    if (state.money > money) state.emotion = { name: 'happy', since: state.time };
    if (state.vehicleClaim && (selected.id.startsWith('claim-car-') || selected.id==='bus:cab' || selected.id.startsWith('board:'))) {
      const claim = state.vehicleClaim;
      clearInput();
      app.autoRender=false;
      openGrip(claim, success => {
        clearInput();
        if (success && state.vehicleClaim === claim) action(selected.id);
        if (state.vehicleClaim === claim) state.vehicleClaim = null;
        resume();
      });
      return;
    }
  }
  done();
  if(wasInCar&&!state.inCar&&selected?.id==='exit-car'&&atInver(state)){
    openOperation('inver');
    return;
  }
  if (state.openPanel) {
    const pending = state.openPanel;
    state.openPanel = null;
    phone.open(pending, interaction);
  }
}
function restoreView() {
  cameraMode = state.preferredView || 'third';
  world.setCameraMode(cameraMode,false);
  setText(cameraButton.querySelector('span'), cameraMode === 'first' ? '1. Person' : '3. Person');
  cameraButton.setAttribute('aria-pressed', String(cameraMode === 'first'));
}
function switchCamera() {
  if (!running()||framing(state)) return;
  if(state.leaning){toggleWindow();return;}
  interruptCut(state,true);
  walkTo=null;
  const view=footView();
  cameraMode = cameraMode === 'third' ? 'first' : 'third';
  state.preferredView=cameraMode;
  state.saveDue=true;
  state.scoped=false;
  if(!state.inCar && !state.seat && !state.onTrain && !state.busRide) {
    state.heading=view;
    lookOffset=-viewOffset();
    state.manualView=state.film.scene;
  } else if(state.inCar) {
    // The cinematic chase bias belongs to the exterior shot only. Discard
    // it at the windscreen. Preserve a deliberate manual orbit.
    lookOffset=wrapView(lookOffset);
  } else lookOffset=pitch=0;
  world.setView(lookOffset, pitch, prefs.zoom);
  world.setCameraMode(cameraMode);
  setText(cameraButton.querySelector('span'), cameraMode === 'first' ? '1. Person' : '3. Person');
  cameraButton.setAttribute('aria-pressed', String(cameraMode === 'first'));
  sound.play('select');
}
function currentObjective() {
  if(state.film.scene==='approach'||state.film.directed&&!state.film.arrived&&['evade','hideout'].includes(state.film.scene)||state.swing?.course||state.crossing||state.downhill)return getObjective(state);
  return (state.trialIndex === null ? drivingWaypoint(state) : null) || getObjective(state);
}
function updateNavigation(next) {
  const waypoint = state.fuelStop ? null : state.journal.waypoint;
  if (!state.interior && waypoint && distance(state, waypoint) < (waypoint.id?.startsWith('b:') ? 2 : 4)) {
    state.journal.waypoint = null;
    say({ type: 'notification', text: 'Angekommen · ' + waypoint.name });
  }
  const room = roomFor(state), goal = currentObjective();
  const fin=state.fin,alert=state.swimming&&(fin?.phase==='warn'||fin?.phase==='rush');
  const port=islandPort(state.x,state.z);
  const district = state.plunge?.pack ? (state.plunge.open?'Fallschirm · '+Math.ceil(state.plunge.y)+' m':'Freier Fall') : state.metro?.ride ? 'Metro · Unterwegs' : room ? room.name : state.swimming ? (alert?directionArrow(fin)+' '+fin.species.name+' · Ausweichen!':isSubmerged(state)?'Unter Wasser':'Im Wasser') : state.onRoof ? 'Dach · ' + buildingFor(state.onRoof).name
    : state.crossing?.mode==='flight'?'Inselflug · '+state.crossing.to.name:port!==south?port.name
    : state.seaJump?.vy!=null?'Sprung · '+state.seaJump.y.toFixed(1).replace('.',',')+' m'
    : state.inCar&&state.rideType==='jetski'?'Jetski · Küste':bridgeDeck(state.x,state.z)?'Inverbrücke':beachName(state.x,state.z) || localDistrict(state.x,state.z) || districtNames[districtFor(Math.floor(state.x / BLOCK), Math.floor(state.z / BLOCK))] || 'Westkai';
  if (lastDistrict !== district) {
    byId('district').classList.toggle('fin-alert',alert);
    lastDistrict = district;
    setText(byId('district'), district.replace(/^(.+) · (Wohnung \d+)$/, '$2 · $1'));
  }
  show('district', true);
  metroHud(byId('metro-route'),state);
  if (world.pending > 4 && !room) loadingSince ||= elapsed;
  else loadingSince = 0;
  show('stream-status', loadingSince && elapsed - loadingSince > 0.25);
  const inside=contractRoom(state,room,goal);
  const inReach=inside && (inside.action===next?.id || inside.action===next?.alternate?.id);
  const objectiveText=inside?(inReach?'':directionArrow(inside)+' ')+inside.label:goal&&!room?
    (goal.progress&&!state.city.job?goal.progress+' · ':'')+(goal.label||goal.name):'';
  const workGoal=goal?.cityStep||state.profession?.active&&goal?.id?.startsWith('contract:') ||
    state.careers?.active&&!state.careers.active.paused&&goal?.id?.startsWith('career:') &&
    !state.inCar&&!state.onTrain&&!state.busRide&&!state.ferry&&!state.construction?.operating;
  const work=(!room||inside)&&workGoal&&paintWorkTrail(byId('work-trail'),state,goal,objectiveText);
  show('work-trail',!!work);
  if(work||state.jail||state.arrest||state.defeat||state.profession?.active)receiptEnds=0;
  show('work-receipt',receiptEnds>elapsed||receiptEnds>0&&document.activeElement===byId('work-receipt'));
  show('objective', !!goal && !room && !work);
  show('direction', !!goal && !room);
  show('radar', prefs.radar && !room);
  if (goal && !room) {
    const route = state.crossing||state.swing||state.downhill?null:navigationRoute(state, goal);
    const aimAt = route?.next ?? goal;
    const arrow=directionArrow(aimAt);
    setText(byId('objective'),objectiveText);
    const via=route?.hint?' · '+route.hint:goal.name && goal.name!==goal.label?' · '+goal.name:'';
    setText(byId('direction'), arrow + ' ' + Math.round(route?.distance ?? distance(state, goal)) + ' m'+via);
  }
  if (prefs.radar && !room && elapsed - lastRadar >= 0.22) {
    lastRadar = elapsed;
    drawDistrictMap(byId('mini'), state, goal, { compact: true, route: getObjective(state),crew:coop?.positions() });
  }
  show('travel', state.inCar);
  paintParkour(state,byId('travel'),touchMode,prefs.uiLanguage==='en');
  paintFuelGuide(state,byId('fuel-guide'),prefs.uiLanguage==='en');
  stick.classList.toggle('pull-out',!!(state.inCar&&state.westMerge&&Math.abs(state.speed)<1.5));
  if (state.inCar) {
    paintTravel(stuntLabel(state,prefs.uiLanguage==='en')||types[state.rideType].name,Math.round(Math.abs(state.speed)*3.6),
      isAir(state.rideType)?Math.round(state.altitude):null,
      usesFuel(state.rideType)?Math.ceil(state.parked.fuel??100):null,vehicleIntegrity(state.parked));
  }
  return inside;
}
function directionArrow(aimAt){
  const angle=world.cameraBearing-Math.atan2(aimAt.x-state.x,aimAt.z-state.z);
  return ['↑','↗','→','↘','↓','↙','←','↖'][(Math.round(angle/(Math.PI/4))%8+8)%8];
}

function setPressed(id, on) {
  const b = byId(id);
  if (b.getAttribute('aria-pressed') !== String(on)) b.setAttribute('aria-pressed', String(on));
}
function bestContact() {
  const visible = world.people.filter(actor=>{
    if (!actor.visible || Math.abs(actor.x-state.x)>4 || Math.abs(actor.z-state.z)>4) return false;
    // Leave the centre aisle clear. A guest in another row should not
    // greet a new arrival or interrupt the projector when Milo sits down.
    if (actor.roomKind==='cinema' && actor.seat && !state.talkTarget) {
      const dx=actor.x-state.x,dz=actor.z-state.z;
      if (dx*dx+dz*dz>1.88*1.88 || state.seat &&
          dx*Math.sin(world.cameraBearing)+dz*Math.cos(world.cameraBearing)<.52) return false;
    }
    if (cameraMode!=='first') return true;
    const p=world.projectActor(actor);
    return p.x>=-.03 && p.x<=1.03 && p.y>=-.16 && p.y<=1.22 &&
      Math.sin(world.cameraBearing)*(actor.x-state.x)+Math.cos(world.cameraBearing)*(actor.z-state.z)>.03;
  });
  const goal=getObjective(state);
  const lead=visible.find(a=>a.id===goal?.id && canTalkTo(state,a));
  if (lead) return lead;
  const primary=nearbyPerson(state,visible,world.cameraBearing);
  const pair=state.pavement;
  if(pair && !pair.joined && (primary===pair.a || primary===pair.b) &&
      visible.includes(pair.a) && canTalkTo(state,pair.a))return pair.a;
  if (primary?.animal && distance(state,primary)>1.24) {
    const local=nearbyPerson(state,visible.filter(a=>!a.animal),world.cameraBearing);
    if (local) return local;
  }
  return primary;
}
function lockedView() {
  if(state.liftTrip)return 'lift';
  if(state.defeat)return 'defeat';
  if(state.emergency)return state.emergency.phase==='street'?'aid':'care';
  if(state.arrest)return 'arrest';
  if(state.streetDuelCall?.detain || state.police.surrender?.defeated)return 'wait';
  if(state.knockedAt!=null || state.time-state.riseAt<.65)return 'down';
  return '';
}
function cuffHud() {
  const cue=cuffTiming(state);
  show('break-free',!!cue);
  if(!cue)return;
  const button=byId('break-free');
  button.classList.toggle('missed',cue.failed);
  const reading=state.arrest.age<.62;
  button.classList.toggle('briefing',reading);
  const onMark=cue.ready&&Math.abs(cue.meter-cue.target)<=cue.tolerance;
  button.classList.toggle('on-mark',onMark);
  setText(byId('cuff-key'),onMark?(touchMode?'JETZT!':'E · JETZT'):(touchMode?'Tippen':'E'));
  setText(byId('cuff-time'),reading?'Zeitlupe':cue.left.toFixed(1)+' s');
  setText(byId('cuff-score'),cue.failed?'Verpasst':cue.score+' / 3');
  setText(byId('cuff-guide'),cue.failed?'Die Handschellen sitzen.':reading?
    (touchMode?'3× bei Gold tippen':'3× E bei Gold'):
    touchMode?'Bei Gold hier tippen':'Bei Gold E drücken');
  setTimingBar(button.querySelector('.cuff-rail'),cue);
}
function attemptEscape() {
  const result=slipCuffs(state);
  if(!result)return;
  sound.play(result==='free'?'tuned':result==='miss'?'cuffs':'key2');
  if(result==='free'){
    cashBalance=state.money;
    lookOffset=pitch=0;
    refreshCast(state);
    done();
  }
  cuffHud();
}
function setTimingBar(bar,active) {
  const zone=bar.firstElementChild,cursor=bar.lastElementChild;
  const low=Math.max(0,active.target-active.tolerance);
  zone.style.left=low*100+'%';
  zone.style.width=(Math.min(1,active.target+active.tolerance)-low)*100+'%';
  cursor.style.left=active.meter*98+'%';
}
function statusOverlays() {
  const lock=lockedView(), hud=byId('hud');
  if(lastLock!==lock){
    if(lock) {
      hud.dataset.locked=lock;
      dialogue?.clear();
      clearInput();
      followUpLines.length=0;
      if(state.emergency){
        walkTo=null;
        pitch=lookOffset=0;
        if(document.pointerLockElement===canvas)document.exitPointerLock();
      }
      if(lock==='arrest'){
        sound.play('cuffs');
        if(document.pointerLockElement===canvas)document.exitPointerLock();
      }
    } else {
      delete hud.dataset.locked;
      if(lastLock==='defeat'||lastLock==='care') {sound.play('revive'); pitch=lookOffset=0;}
    }
    lastLock=lock;
    heartIndex=-1;
  }
  show('rise',lock==='down' && state.knockedAt!=null);
  if(lock==='down') {
    byId('rise').disabled=state.time-state.knockedAt<.65;
    setText(byId('rise'),touchMode?'Aufstehen':'E · Aufstehen');
  }
  show('recovery',lock==='defeat');
  if(state.defeat) {
    const age=state.time-state.defeat.at, remaining=Math.max(0,15-age);
    const panel=byId('recovery'), beat=Math.floor(age/1.22);
    if(beat!==heartIndex && age<7){sound.play('heartbeat');heartIndex=beat;}
    panel.style.setProperty('--remaining',remaining/15);
    panel.style.setProperty('--shade',clamp((age-.5)/14,0,.87));
    setText(byId('recovery-event'),'Westkai · '+state.defeat.reason);
    setText(byId('recovery-title'),age<1.4?'':age<11?'Du bist gestorben':'Spital Westkai');
    setText(byId('recovery-detail'),age<1.4?'':(age<11?'Bargeld und Ausrüstung gehen verloren. ':'')+'Wiederbelebung in '+Math.ceil(remaining)+' s');
  }
  if(cashBalance!=null && state.money>cashBalance && !lock) {
    setText(byId('gain'),'+$'+(state.money-cashBalance));
    gainUntil=elapsed+2.6;
  }
  cashBalance=state.money;
  show('gain',gainUntil>elapsed);
  const {food,drink,meal,water}=state.life;
  const hungry=food<=25, thirsty=drink<=25;
  const need=hungry && thirsty?'Hunger und Durst':hungry?'Zu wenig gegessen':thirsty?'Zu wenig getrunken':'';
  const warn=!!need && !state.jail && !inOpening(state) && !lock;
  show('need-warning',warn);
  if(warn) {
    const key=thirsty && (!hungry || drink<=food)?'water':'meal';
    const has=key==='water'?water:meal;
    const grace=state.life.deprived, warning=grace>0&&state.rating==='brutal'?
      (grace<45?'Noch '+Math.ceil(45-grace)+' s':'Du verlierst Leben'):need;
    setText(byId('need-warning'),warning+' · '+(has && state.life.unlocked ? (key==='water'?'Trinken':'Essen')+' ('+has+')':'Vorräte suchen'));
    byId('need-warning').dataset.use=has && state.life.unlocked?key:'find';
    if(lastNeed!==need)sound.play('hunger');
  }
  lastNeed=warn?need:'';
  const guard=custodyProgress(state);
  undergroundHud(state,guard,name=>sound.play(name),()=>{
    if(!running()||world.insertActive||state.storyClip||state.film.talking)return false;
    phone.open('inventory',byId('sewer-plan'),'sewerPlan');
    return menu.open;
  });
  show('cell-watch',!!(guard?.guardClock||guard?.hint));
  if(guard?.guardClock||guard?.hint) {
    const box=byId('cell-watch');
    setText(box.firstElementChild,guard.guardClock||'Fluchtweg');
    setText(box.children[1],guard.hint||'');
    show('cell-stow',!!state.jail?.equipped);
  }
  return !!lock;
}
let alertedPatrol=null, approachBanner, announcedLevel=0;
function streetHud(locked) {
  const crossing=state.signal;
  const walking=crossing && !locked && !state.interior && !state.inCar && !state.stars &&
    !state.busRide && !state.onTrain && !state.swing && !state.crossing && !state.onRoof;
  show('walk-signal',!!walking);
  if(walking) {
    const label=byId('walk-signal');
    label.classList.toggle('red',crossing.red);
    setText(label,Math.abs(crossing.across)<crossing.lane?'Zebrastreifen · Weitergehen':
      crossing.red?'Rot · Bitte warten':'Grün · Jetzt gehen');
  }
  const patrol=state.police, chase=byId('chase');
  const active=state.stars>0 && patrol.active && !patrol.released && !locked && !(patrol.graceUntil>state.time);
  const officer=active&&duelOfficer(state);
  byId('hud').classList.toggle('approached',!!officer);
  show('police-duel',!!officer);
  if(officer)setText(byId('police-duel'),touchMode?'Zweikampf':'H · Zweikampf');
  const gap=active ? Math.round(distance(state,patrol.officer || patrol)):Infinity;
  const lit=active && patrol.light?.lit;
  const close=gap<72 && !state.interior && !patrol.interview && !(patrol.graceUntil>state.time);
  show('patrol-distance',close || lit || locked && lockedView()==='wait');
  if(close || lit || locked)setText(byId('patrol-distance'),lit?
    (patrol.light.spotted?'Standort gemeldet':'Raus aus dem Licht · '+Math.floor(100*patrol.light.exposure)+' %'):
    (locked?'Du hast verloren · Die Streife kommt':'Polizei in der Nähe · '+gap+' m'));
  const reporting=state.stars>0&&patrol.reporting&&patrol.graceUntil>state.time;
  chase.classList.toggle('reporting',!!reporting);
  chase.classList.toggle('concealed',!!patrol.hidden&&!reporting&&!patrol.released);
  if(reporting)chase.style.setProperty('--report-time',String(Math.min(1,(patrol.graceUntil-state.time)/5)));
  // The vault countdown already shows the only active dispatch while escaping.
  const bankCountdown=state.film.scene==='evade'&&state.time<state.film.dispatchAt;
  byId('hud').classList.toggle('bank-run',state.film.scene==='evade'&&!state.interior&&!state.inCar&&state.time-state.film.since<6);
  show('chase',state.stars>0&&!bankCountdown);
  if(!active) {
    alertedPatrol=null;
    announcedLevel=0;
    approachBanner?.cancel();
    approachBanner=null;
  }
  if(!state.stars)return;
  const launch=active && (alertedPatrol!==patrol||state.stars>=4&&announcedLevel<state.stars) &&
    !movie.active() && !state.storyClip && !byId('hud').hidden;
  const unit=state.stars>=4?wantedNames[state.stars]:'Polizei';
  setText(byId('chase-label'),launch||approachBanner?unit+' unterwegs · '+state.stars+'★':lit?'Luftsuche · '+state.stars+'★':pursuitLabel(state));
  if(state.stars<announcedLevel)announcedLevel=state.stars;
  if(!launch)return;
  alertedPatrol=patrol;
  announcedLevel=state.stars;
  approachBanner?.cancel();
  approachBanner=null;
  // Use the badge's actual dock. It moves when the screen rotates, the
  // telemetry changes, or mouse controls take the place of touch controls.
  if(!chase.animate||matchMedia('(prefers-reduced-motion:reduce)').matches)return;
  const rect=chase.getBoundingClientRect();
  // The hands and the driver's door are at the centre during a cutaway.
  // Give the same warning a higher starting point for that shot only.
  const insert=state.moment&&!state.moment.manual&&state.time<state.moment.at+state.moment.shot.seconds;
  const high=innerWidth<780?Math.min(114,innerHeight*.23):Math.max(46,innerHeight*.09);
  const busy=!byId('speech').hidden||!!nearbyActor||state.aiming;
  const dock=document.querySelector('.quick-actions').getBoundingClientRect();
  const spot=Math.max(Math.min(innerHeight*.46,dock.bottom+rect.height+12),
    insert?high:innerHeight*(busy?.318:.413));
  const shift='translate('+(innerWidth/2-rect.x-rect.width/2)+'px,'+(spot-rect.y-rect.height/2)+'px)';
  const scale=insert?Math.min(1.53,innerWidth*.55/Math.max(1,rect.width)):Math.min(2.1,innerWidth*.86/Math.max(1,rect.width));
  const centre={transform:shift+' scale('+scale+')',backgroundColor:'#921d3a',color:'#fff'};
  const approach={transform:'translate(0px,'+Math.max(0,spot-rect.y-rect.height/2)+'px)',offset:.88};
  approachBanner=chase.animate([centre,{...centre,offset:.63},approach,{transform:'none'}],
    {duration:insert?1540:2100,easing:'ease-in-out'});
  approachBanner.onfinish=()=>{approachBanner=null;};
}

let lastLife=null,hitUntil=0,hitStart=0,harm=0;
// The first step in the day story is walking to Sofia. Leave the bus,
// parked van and bystanders one tap away without hiding the ring.
let firstStop=false;
function revealStop(){
  firstStop=false;
  refreshHud();
}
function refreshHud() {
  const locked=statusOverlays();
  paintFire(state,prefs.uiLanguage==='en');
  const parking=parkingLabel(state,prefs.uiLanguage==='en'),note=byId('parking-note');
  if (note.hidden !== !parking) note.hidden=!parking;
  if (parking && note.lastElementChild.textContent!==parking) note.lastElementChild.textContent=parking;
  const health = Math.ceil(state.health);
  if(lastLife!=null && health<lastLife && !state.defeat){
    harm=lastLife-health+(hitUntil>elapsed?harm:0);
    hitStart=elapsed;
    hitUntil=elapsed+1.15;
    setText(byId('lost-health'),'−'+harm+' ♥');
  }
  lastLife=health;
  const wounded=hitUntil>elapsed&&!locked;
  show('lost-health',wounded);
  show('wound',wounded && elapsed-hitStart<.43);
  if(wounded)byId('wound').style.opacity=Math.max(0,1-(elapsed-hitStart)/.43);
  setText(byId('health'), '♥ ' + health);
  const condition=injuryHint(state);
  byId('health').setAttribute('aria-label','Leben '+health+(condition?' · '+condition:''));
  show('injury-status',!!condition&&!locked);
  setText(byId('injury-status'),condition);
  setText(byId('money'), '$' + state.money);
  byId('money').setAttribute('aria-label', 'Geld ' + state.money + ' Dollar');
  setText(byId('stars'), wantedStars(state));
  byId('stars').setAttribute('aria-label', 'Fahndungsstufe ' + state.stars+' von '+maxStars(state));
  const clock = byId('clock'), weather = state.weather==='rain'&&alpineSnow(state)?'snow':state.weather === 'sun' && state.night ? 'moon' : state.weather;
  if (weather !== lastWeather) {
    clock.replaceChildren(icon(weather), document.createElement('span'));
    lastWeather = weather;
  }
  setText(clock.lastElementChild, timeLabel(state));
  streetHud(locked);
  if(document.pointerLockElement===canvas && (state.film.talking || state.film.keypad || state.police.interview ||
    state.talkTarget || state.doorPuzzle)) lendMouse();
  const stop=localStop(state);
  const offer=state.police.interview || state.film.talking || state.film.keypad || state.wheelUntil>state.time ? null : currentInteraction();
  if(firstStop && (stop?.id!=='bus-mitte'||state.film.scene!=='shift'||state.talkTarget||state.journal.waypoint))firstStop=false;
  const folded=firstStop && offer?.id==='bus:ride' && offer.stop===stop;
  show('stop-options',folded);
  const next=folded?null:offer;
  const inside=updateNavigation(next);
  coop?.paint(locked||state.inCar||state.jail||state.arrest||state.defeat||state.police.interview||state.parkRound||state.downhill);
  alternate.hidden = !next?.alternate;
  alternate.disabled=!!next?.alternate?.disabled;
  show('action-list',!!next?.more?.length);
  if(next?.more?.length)setText(byId('action-list'),state.parkRound?'Beenden':'Alle '+((next.pickAction?1:2)+next.more.length));
  if (next?.alternate) {
    alternate.dataset.action = next.alternate.id;
    setText(alternate, next.alternate.label);
  }
  interaction.hidden = !next || next.id==='metro:walk'||next.id==='metro:ride';
  const actionId=next?.id??'';
  if(interaction.dataset.action!==actionId)interaction.dataset.action=actionId;
  const storyPoint = filmPoint(state);
  const waitInside=next?.id==='exit-building'&&(
    state.film.scene==='evade'&&state.stars>0&&!!state.police.hidden ||
    state.film.scene==='hideout'&&!state.film.lostBag&&!!storyPoint);
  interaction.classList.toggle('risky-exit',waitInside);
  detail.hidden = waitInside||interaction.hidden||!next?.detail || next.id==='cell:file' || next.id==='film:bag' && state.film.help;
  if (next) {
    setText(interaction, next.label);
    const roomIcon=inside?.action===next.id?inside.icon:
      next.id==='desk'?'signal':next.id==='enter-'+HOME_ID&&currentObjective()?.computer?'home':null;
    focusPicture(interaction,state,next.id==='film:'+state.film.scene?storyPoint:null,next,roomIcon);
    if (next.detail) setText(detail, next.id==='stand'&&state.seat?.number?
      state.seat.number+' · '+showing(state.city).title:next.detail);
    interaction.disabled = !!next.disabled;
  }
  const driving = state.inCar, rig = state.construction?.operating, riding=!!state.ferry||!!state.crossing||!!state.swing||!!state.downhill||state.wheelUntil>state.time;
  const pilot=canLaunch(state)&&!state.talkTarget;
  const park=parkCue(state)||pulseCue(state,next);
  show('park-cue',!!park);
  if(park){
    const cue=byId('park-cue');
    setText(cue.children[0],park.title);
    setText(cue.children[1],park.cue);
    setText(cue.children[2],park.detail);
    cue.classList.toggle('miss',park.miss);
  }
  const race=state.swing?.course?state.swing:null;
  show('air-score',!!race||!!state.downhill);
  if(state.downhill){
    const r=state.downhill,miss=state.time-r.miss<.72;
    const cue=miss?'Verpasst':r.boost>state.time?'Turbo':state.time-r.hit<.78?'Serie ×'+r.combo:'Abfahrt';
    setText(byId('air-score'),cue+' · '+Math.round(r.pace*3.6)+' km/h  /  '+(state.time-r.at).toFixed(1)+' s');
    byId('air-score').classList.toggle('miss',miss);
  }
  if(race){
    const label=state.time-race.miss<.76?'Vorbei':state.time-race.pulse<.76?'Treffer ×'+race.run:'Komet';
    setText(byId('air-score'),label+' · '+race.hits+(race.hits===1?' Ring':' Ringe')+'  /  '+Math.round(race.pace*3.6)+' km/h');
    byId('air-score').classList.toggle('miss',label==='Vorbei');
  }
  show('tether',pilot);
  show('cable',pilot);
  setPressed('cable',!!state.swing?.winch);
  show('land',pilot && (state.onRoof||state.swing));
  byId('tether').setAttribute('aria-label',state.swing&&!state.swing.free?'Seil lösen':'Magnetseil einhaken');
  byId('tether').classList.toggle('linked',!!state.swing&&!state.swing.free);
  const seaControls=diveHud(byId('hud'),state,touchMode,world.cameraBearing);
  show('up', seaControls || !!rig || driving && isAir(state.rideType));
  show('down', seaControls || !!rig || driving && isAir(state.rideType));
  show('brake', driving||!!state.swing?.free||!!state.downhill);
  show('jump', canBail()||!riding && !driving && !rig && !state.busRide && !state.cab && !state.climb && !state.swimming && !state.seat);
  const loaded=focusReady(state);
  byId('jump').classList.toggle('focus-ready',!!loaded);
  byId('jump').setAttribute('aria-label',canBail()?'Abspringen und abrollen':loaded?'Zeitlupensprung':'Springen');
  show('sprint', !riding && !driving && !state.busRide && !state.onTrain && !state.climb && !state.seat);
  const tools=roadVehicle(state)&&!locked&&!riding&&!state.police.interview;
  byId('hud').classList.toggle('at-wheel',!!tools);
  show('road-tools',tools);
  show('mirror-toggle',tools&&!state.leaning);
  show('window-side',tools&&state.leaning);
  show('lean-toggle',tools&&canLean(state));
  setPressed('mirror-toggle',!!state.mirror);
  setPressed('lean-toggle',!!state.leaning);
  setText(byId('lean-toggle'),state.leaning?'Zurück · '+roundsLeft(state):'Hinauslehnen');
  show('equip', !driving && !state.parkRound && !riding && readyToAim(state));
  const id=state.life.item;
  const ready=!state.parkRound && !riding && readyToAim(state);
  show('ammo',!riding && !driving && !state.jail && !state.film.firstSteps);
  refreshQuickSlots(!driving && ready && !locked && !state.police.interview && !state.film.keypad && !state.film.talking);
  displayTarget(state,world,locked||!!armedFocus&&state.aiming);
  const gun=firearm(id);
  const exposed=ready&&!locked&&!state.police.interview&&!state.film.keypad&&!state.doorPuzzle&&
    (!state.film.talking||state.unit==='bank')&&!Number.isFinite(state.film.collectingAt);
  const actionName=id==='mg'?'Dauerfeuer':gun?'Schiessen':'Werfen';
  byId('shoot').setAttribute('aria-label',id==='mg'?'Dauerfeuer halten':actionName);
  setText(byId('shoot').querySelector('span'),actionName);
  if(!state.aiming || !gun)state.scoped=false;
  const magnification=id==='sniper'?'6×':'2×';
  show('scope',!driving&&gun&&exposed&&(id==='sniper'||state.aiming)&&!state.film.talking);
  setText(byId('scope'),magnification);
  setText(byId('lens').querySelector('b'),magnification);
  setPressed('scope',!!state.scoped);
  show('lens',!!state.scoped && !state.talkTarget);
  byId('hud').classList.toggle('scoping',!!state.scoped&&!state.talkTarget);
  reticle.classList.toggle('precise',!!state.scoped);
  show('shoot',exposed&&(state.aiming||gun));
  show('lights', driving && !isRider(state.rideType));
  show('horn', driving && state.rideType !== 'skate');
  const hasRadio=driving&&!isRider(state.rideType)&&!isVessel(state.rideType)&&!isAir(state.rideType)&&!state.leaning;
  show('car-radio',hasRadio);
  if(hasRadio)setPressed('car-radio',!!state.radio.station);
  setPressed('lights', state.lights);
  setPressed('sprint', sprint);
  setPressed('equip', state.aiming);
  nearbyActor = state.parkRound || state.wheelUntil>state.time || inOpening(state) || rig || state.onTrain || state.busRide || state.inCar || state.aiming && id!=='pistol' ? null : bestContact();
  if(state.film.talking || state.film.keypad || locked || state.skateSession || riding || state.film.scene==='raid'||next?.id==='repel') nearbyActor=null;
  if(nearbyActor?.id==='licht-noa'&&next?.id.startsWith('voyage:')&&next.id!=='voyage:noa')nearbyActor=null;
  if(nearbyActor?.reception&&!state.talkTarget&&next?.id.startsWith('branch:'))nearbyActor=null;
  // A pet following Milo may be behind the parked car or well outside
  // the frame. Don't let its passive prompt displace the active front door.
  if(nearbyActor?.animal&&!state.talkTarget&&next?.id.startsWith('enter-')&&
      next.id==='enter-'+currentObjective()?.id)nearbyActor=null;
  show('food', !!foodFor(state));
  const venue = venueFor(state);
  const watching=venue?.id==='cinema'&&!!state.seat?.number;
  byId('hud').classList.toggle('watching',watching);
  show('film-next',watching);
  const offers = !inOpening(state) && nearbyGames(state);
  show('sidegames', offers?.length && !(venue?.id==='cinema' && (state.seat || !state.interior || innerHeight<460)));
  if (offers?.length) setText(byId('sidegames').lastElementChild, offers.length === 1 ? offers[0].title : 'Minispiele · ' + offers.length);
  show('venue', !!venue);
  if (venue) {
    const pick=byId('venue');
    if(pick.dataset.venue!==venue.id){
      pick.dataset.venue=venue.id;
      pick.querySelector('canvas')?.remove();
      pick.prepend(workIcon(venueIcons[venue.id]||'flag'));
    }
    setText(pick.lastElementChild,watching?'Programm':venue.label);
  }
  const home = !inOpening(state) && myRoom(state);
  const canPark = !state.interior && !state.onRoof && !state.altitude && Math.hypot(state.x + 20, state.z - 28) <= 12 && Math.abs(state.speed) < 1;
  const wardrobe = roomFor(state)?.kind === 'shopping';
  show('nearby', !folded && !!(home || canPark || wardrobe || stop));
  if (home || canPark || wardrobe || stop) {
    const button=byId('nearby');
    const page=home?'home':canPark?'garage':wardrobe?'wardrobe':'bus';
    if(button.dataset.page!==page){
      const label=document.createElement('span');
      label.textContent=home?'Einrichten':canPark?'Werkstatt':wardrobe?'Kleidung':'Stadtbus';
      button.dataset.page=page;
      button.title=label.textContent;
      button.replaceChildren(icon(home?'house':canPark?'car':wardrobe?'shirt':'bus'),label);
    }
  }
  if (followUpLines.length && messageEnds <= elapsed) presentLine(followUpLines.shift());
  byId('subtitle').hidden = messageEnds <= elapsed || !!state.film.talking || !!state.film.keypad;
  byId('toast').hidden = toastEnds <= elapsed;
  // Anchor only once the local venue, inventory and captions are laid out.
  const speaker=folded?null:nearbyActor;
  dialogue.update(speaker,next);
  updateHints(state, world, state.parkRound||state.downhill||next?.pulse?null:next, speaker, currentObjective(), storyPoint, filmCue(state),inside);
  const turnBack=!vaultTurn && storyPoint && state.film.scene==='return' && !framing(state) && !next &&
    Math.cos(footView()-Math.atan2(storyPoint.x-state.x,storyPoint.z-state.z))<-.60;
  show('vault-turn',turnBack);
  if (turnBack || vaultTurn) byId('focus-action').hidden=true;
  vaultUI?.update();
  guide.update(next,running());
  updateCityUI?.();
  byId('hud').classList.toggle('at-charger',!!state.film.firstSteps);
  document.querySelector('.phone-button').classList.toggle('pending', !!state.activities.offer);
}

// A browser may omit click for the second finger while the stick is held.
// Use the corresponding pointer release and suppress its synthetic mouse click.
function bindAction(button, callback) {
  let touchId, lastTouch = -Infinity, pressedAction, scoredOnPress=false;
  const run = pointer => {
    // A passing car or pedestrian can replace a projected action under a finger.
    if(pointer && (scoredOnPress||pressedAction!==button.dataset.action))return;
    if (!running()||framing(state)) return;
    callback();
    if (pointer && running()) canvas.focus({ preventScroll: true });
  };
  button.addEventListener('touchstart', event => event.preventDefault(), { passive: false });
  button.addEventListener('pointerdown', event => {
    if(touchId!=null||event.button!==0)return;
    pressedAction=button.dataset.action;
    scoredOnPress=false;
    if(!running())return;
    if(event.pointerType==='touch'){
      button.setPointerCapture(event.pointerId);
      touchId=event.pointerId;
    }
    // A timed beat belongs to contact, even on a long touchscreen press.
    // Consume just this press. Its release must not fire the next beat.
    if((button===interaction||button.id==='focus-action')&&!button.disabled&&
      !byId('timing').hidden&&pressedAction&&pressedAction===interaction.dataset.action&&
      currentInteraction()?.meter!=null){
      run(true);
      scoredOnPress=true;
    }
  });
  button.addEventListener('pointerup', event => {
    if (event.pointerId !== touchId) return;
    touchId = undefined;
    lastTouch = performance.now();
    const { left, right, top, bottom } = button.getBoundingClientRect();
    if (event.clientX >= left && event.clientX <= right && event.clientY >= top && event.clientY <= bottom) run(true);
  });
  for (const event of ['pointercancel', 'lostpointercapture']) button.addEventListener(event, e => {
    if (e.pointerId === touchId) touchId = undefined;
  });
  button.addEventListener('click', event => {
    if (event.detail && event.pointerType !== 'mouse' && performance.now() - lastTouch < 550) return;
    run(event.detail > 0);
  });
}
function control(id, callback) { bindAction(byId(id), callback); }
function holdControl(id) {
  const button = byId(id);
  const vertical=id==='up'||id==='down';
  let downAt;
  button.addEventListener('pointerdown', event => {
    if (event.button !== 0 || !running()) return;
    button.setPointerCapture(event.pointerId);
    if(vertical)downAt=state.swimming?event.timeStamp:null;
    hold.add(id);
  });
  if(vertical)button.addEventListener('pointerup',event=>{
    if(downAt!=null&&hold.has(id)&&event.timeStamp-downAt<220&&running())tapDive(state,id);
  });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) button.addEventListener(type, () => hold.delete(id));
}
function canBail(){return canBailOut(state);}
function jump() {
  if(state.skateSession && state.jumpAge){
    if(boardTrick(state))sound.play('jump');
    return;
  }
  if (state.wheelUntil>state.time || state.inCar&&!canBail() ||
    state.jumpAge&&!state.jumpGround?.run?.wall || state.swimming || state.climb || state.downhill) return;
  jumpQueued = true;
  sound.play('jump');
}
function toggleWindow(){
  if(!running()||lockedView())return;
  if(state.leaning){
    leaveWindow(state);
    lookOffset=pitch=0;
  }else{
    if(!canLean(state))return;
    interruptCut(state,true);
    if(!enterWindow(state,lookOffset))return;
    lookOffset=state.windowYaw;
    dialogue.clear();
    state.aimPitch=sightPitch(pitch);
    sound.play('strap');
  }
  world.setView(lookOffset,pitch,prefs.zoom);
  refreshHud();
}
function toggleMirror(){
  if(!running()||!roadVehicle(state)||lockedView())return;
  if(state.leaning){
    lookOffset=panWindow(state,0,true);
    world.setView(lookOffset,pitch,prefs.zoom);
    sound.play('strap');
    return;
  }
  state.mirror=!state.mirror;
  sound.play('select');
  refreshHud();
}
function aim() {
  if(framing(state))return;
  if(state.inCar){toggleWindow();return;}
  interruptCut(state,true);
  if(state.crossing||state.swing)return;
  if (state.wheelUntil>state.time || !state.aiming && !arm(state)) return;
  const view=footView();
  if(state.aiming)lowerWeapon(state);
  else state.aiming=true;
  if (state.aiming) {
    if (cameraMode === 'third') state.heading = view;
    lookOffset = 0;
    if(firearm(state.life.item))enterSight();
    world.setView(0, pitch, prefs.zoom);
  } else lookOffset=-viewOffset();
  refreshHud();
}
function enterSight() {
  const savedPitch=pitch;
  // A weapon can be selected in a paused inventory. Do not call switchCamera,
  // which intentionally ignores input while a dialog owns the screen.
  if(cameraMode!=='first'&&!state.preferredView){
    cameraMode='first';
    world.setCameraMode(cameraMode);
    setText(cameraButton.querySelector('span'),'1. Person');
    cameraButton.setAttribute('aria-pressed','true');
    walkTo=null;
  }
  pitch=savedPitch;
  lookOffset=0;
  state.aimPitch=sightPitch(pitch);
  world.setView(0,pitch,prefs.zoom);
}
function scope() {
  if(state.inCar){toggleMirror();return;}
  if(!readyToAim(state)||!firearm(state.life.item)||state.film.keypad||state.film.talking)return;
  if(!state.aiming)aim();
  if(!state.aiming)return;
  dialogue.clear();
  enterSight();
  state.scoped=!state.scoped;
  sound.play('scope');
  refreshHud();
}
function drawForShot(){
  if(!readyToAim(state)||state.police.interview||state.film.keypad||state.doorPuzzle||
    Number.isFinite(state.film.collectingAt)||lockedView())return false;
  if(state.film.talking){
    if(state.unit!=='bank'||!['counter','till'].includes(state.film.scene))return false;
    // In an over-the-shoulder conversation it is the other person, not
    // the old orbit angle, that is framed in the centre of the camera.
    const teller=world.people.find(a=>a.id==='banker'&&a.visible&&a.pose!=='down');
    if(!teller||!firearm(state.life.item))return false;
    state.heading=Math.atan2(teller.x-state.x,teller.z-state.z);
    state.film.talking=false;
    state.film.reply='';
    state.aiming=true;
    lookOffset=pitch=0;
    world.setView(0,0,prefs.zoom);
    voice.stop('vault');
  }
  if(!state.aiming&&firearm(state.life.item))aim();
  return state.aiming;
}
function fire(automatic=false) {
  if(framing(state))return;
  if(!drawForShot())return;
  if(state.wheelUntil>state.time || !state.aiming || lockedView())return;
  interruptCut(state,true);
  const gun=firearm(state.life.item);
  if(gun) {
    dialogue.clear();
    // Resolve against the same visible reticle as the preceding frame.
    // Changing to the narrower first-person cone early could lose the lock.
    state.aimPitch=cameraMode==='first'||state.scoped||state.leap||state.leaning?sightPitch(pitch):world.airSight(state);
  }
  if (fireWeapon(state, world.people, world.ambient)) {
    if(gun&&!state.leap&&!state.inCar&&cameraMode!=='first')enterSight();
    sound.play(gun?'shot':state.throwFX?.item||'shot',state);
    if(automatic){
      if(!roundsLeft(state)&&!state.leap)lowerWeapon(state);
      if(!roundsLeft(state)||state.shot?.hitId)state.saveDue=true;
    }else done();
    return true;
  }
  if(gun&&!roundsLeft(state))sound.play('dry');
  events();
  return false;
}
function honk() {
  if (!byId('horn').hidden && horn(state)) {
    sound.play('horn',state.parked.horn||0);
    say({ type: 'notification', text: state.rideType === 'bike' ? 'Klingeling!' : 'Hup, hup!' });
  }
}
function carRadio(){
  if(byId('car-radio').hidden)return;
  const preset=toggleCarRadio(state);
  if(preset===undefined)return;
  setPressed('car-radio',!!preset);
  const audible=broadcast.configure(state,prefs);
  if(audible)sound.play('tuned');
  const title=preset?preset.frequency.toFixed(1)+' FM · '+preset.name+(audible?'':' · Stumm'):'Autoradio aus';
  say({type:'notification',text:title});
}
function headlights() {
  if (byId('lights').hidden) return;
  state.lights = !state.lights;
  setPressed('lights', state.lights);
  say({ type: 'notification', text: state.lights ? 'Licht an' : state.night ? 'Nachtlicht automatisch' : 'Licht aus' });
}

control('interact', () => action());
control('crew-target',()=>coop?.deliver());
control('file-pulse',()=>action('cell:file'));
control('break-free',attemptEscape);
function fightOfficer(){
  const opponent=running() && duelOfficer(state);
  if(opponent)openDuel({kind:'police',opponent,name:opponent.name});
}
control('police-duel',fightOfficer);
control('rise',()=>action());
control('cell-stow',()=>{if(state.jail?.equipped){useCustody(state,'cell:stow');sound.play('zip');done();}});
control('need-warning',()=>{
  const item=byId('need-warning').dataset.use;
  if(item==='find') {
    const open=state.hour>=6 && state.hour<23;
    const venue=foodFor(state), needsFood=state.life.food<=25;
    if(venue&&(!needsFood||venue!=='cart')&&(open||venue==='pizzeria'))return phone.open('food',byId('need-warning'));
    if(myRoom(state))return phone.open('kitchen',byId('need-warning'));
    const origin=buildingFor(state.interior||state.onRoof)?.door||state;
    const places=buildingDirectory('all').filter(p=>p.id===HOME_ID || p.kind==='pizzeria' || open && ['cafe','restaurant'].includes(p.kind));
    if(open&&!needsFood)places.push({id:'street-cart',name:'Imbisswagen',x:27.75,z:11.25});
    const place=places.sort((a,b)=>distance(origin,a)-distance(origin,b))[0];
    if(!place)return phone.open('map',byId('need-warning'));
    const name=place.id===HOME_ID?'Zuhause · Küche':place.name;
    state.journal.waypoint={...place,name,label:name};
    say({type:'notification',text:'Route zu Essen und Wasser · '+name});
    done();
  }
  else if(consume(state,item)){
    sound.play('select');
    say({type:'notification',text:supplies[item]+' · '+state.life[item]+' übrig'});
    done();
  }
});
// Turning is an explicit shortcut. Walking through the vault and choosing
// an exit are still the player's actions. A new look gesture wins immediately.
function faceVaultExit(){
  if(state.film.scene!=='return'||vaultTurn||byId('vault-turn').hidden)return;
  const target=filmPoint(state);
  if(!target)return;
  const from=footView();
  walkTo=null;
  vaultTurn={elapsed:0,from,pitch,delta:wrapView(Math.atan2(target.x-state.x,target.z-state.z)-from),
    duration:matchMedia('(prefers-reduced-motion: reduce)').matches?.001:.42};
  state.manualView=state.film.scene;
}
control('vault-turn',faceVaultExit);
control('focus-action', () => {
  const id=byId('focus-action').dataset.action;
  if(id && currentInteraction()?.id===id)action();
});
control('lesson-toggle',toggleHint);
function showChoices(main,anchor){
  const choices=availableActions(main).slice(main?.pickAction?1:0);
  if(choices.length>1)phone.open('choices',anchor,main.pickAction?
    {title:main.label,prompt:main.detail,options:choices}:choices);
}
function chooseNearby(){
  if(!running()||lockedView())return;
  if(state.parkRound){action('round:'+state.parkRound.p.key+':quit');return;}
  showChoices(currentInteraction(),byId('action-list'));
}
control('stop-options',revealStop);
control('action-list',chooseNearby);
control('alternate', () => action(alternate.dataset.action));
control('jump', jump);
// The timed target must respond on contact, even if the player keeps the
// finger on the screen until after landing. Keep keyboard activation native.
const airClock=byId('air-clock');
function timedShot(){
  if(running()&&state.leap&&state.aiming&&!airClock.disabled)fire();
}
airClock.addEventListener('pointerdown',event=>{
  if(event.button!==0)return;
  event.preventDefault();
  timedShot();
});
airClock.addEventListener('click',event=>{if(event.detail===0&&!event.pointerType)timedShot();});
function useTether(down=false){
  if(!running()||lockedView()||!canLaunch(state))return;
  const angle=cameraMode==='first'?state.heading:world.cameraBearing;
  if(!launch(state,angle,down,world.ambient)){events();return;}
  dialogue.clear();
  walkTo=null;
  resetStick();
  lookOffset=pitch=0;
  done();
}
control('tether',()=>useTether());
control('land',()=>useTether(true));
control('camera-mode', switchCamera);
control('sprint', () => { sprint = !sprint; setPressed('sprint', sprint); });
control('talk', () => dialogue.start());
control('local-use', () => {
  if (currentInteraction()?.id === byId('local-use').dataset.action) action();
});
control('food', () => phone.open('food', byId('food')));
control('venue', () => phone.open('venue', byId('venue')));
control('film-next',()=>{
  if(!state.seat?.number||venueFor(state)?.id!=='cinema')return;
  state.city.cinemaFilm=nextFilm(state.city).id;
  save();
});
control('sidegames', () => {
  const offers = nearbyGames(state);
  if (offers.length) phone.open(offers.length === 1 ? 'sideplay' : 'sidegames', byId('sidegames'), offers.length === 1 ? offers[0].id : 'local');
});
control('nearby', () => phone.open(byId('nearby').dataset.page, byId('nearby')));
control('horn', honk);
control('car-radio',carRadio);
control('lights', headlights);
control('equip', aim);
control('scope', scope);
control('mirror-toggle',toggleMirror);
control('window-side',toggleMirror);
control('fuel-guide',()=>{
  if(!useFuelGuide(state))say({type:'notification',text:'Halte zum Tanken an und prüfe dein Guthaben.'});
  else {sound.play('select');done();}
});
control('lean-toggle',toggleWindow);
function changeGear(item) {
  const view=footView(), wasAiming=state.aiming, previous=state.life.item;
  if(!equipItem(state,item))return false;
  state.handItem = state.supplyUse = null;
  if (item !== 'none') state.hotbarGear = item;
  else if (previous !== 'none') state.hotbarGear = previous;
  if(item!=='none' && readyToAim(state)) {
    state.heading=view;
    state.aiming=true;
    lookOffset=0;
    if(firearm(item))enterSight();
  } else if(wasAiming) lookOffset=-viewOffset();
  world.setView(lookOffset,pitch,prefs.zoom);
  return true;
}
const beltButtons=quickKeys.map(k=>byId('quick-'+k));
function refreshQuickSlots(ready) {
  const held=carriedSupply(state), starter=state.film.scene==='bag';
  const visible=ready&&!inOpening(state);
  for(let i=0;i<beltButtons.length;i++){
    const button=beltButtons[i], showItem=i===0?(ready||starter):visible;
    if(button.hidden===!!showItem)button.hidden=!showItem;
    if(!showItem)continue;
    const id=beltItem(state,i), food=Object.hasOwn(supplies,id), gun=firearm(id);
    const count=gun?roundsLeft(state):state.life[id]||0;
    const active=food?held===id:!held&&state.aiming&&state.life.item===id;
    const empty=id==='none'||(!state.life[id]&&!starter);
    const type=gun&&state.life.magazine?chamber(state):'';
    // A stationary belt used to rewrite titles + accessibility labels 4x
    // every frame. Touch only the button whose display actually changed.
    const status=id+'/'+count+'/'+active+'/'+type+'/'+empty;
    if(button.beltStatus===status)continue;
    button.beltStatus=status;
    if(button.firstElementChild.dataset.item!==id)button.firstElementChild.replaceWith(gearArt(id));
    const special=type&&magazines.find(g=>g.id===type);
    const label=(food?supplyNames[id]:gearNames[id])+(special?' · '+special.name:'')+
      (empty?' · Leer':food?' · '+count+' · '+(active?supplies[id]:'In die Hand nehmen'):
        (active?' wegstecken':' ausrüsten')+' · '+count+(gun?' Schuss':' Stück'));
    button.title=label;
    button.classList.toggle('depleted',empty);
    button.setAttribute('aria-label',label);
    setPressed(button.id,active);
    setText(button.lastElementChild,id==='none'?'':empty?'0':(special?special.mark+' ':'')+count);
  }
  show('quick-use', visible && !!held);
  show('quick-held', visible && !!held);
  if (held) {
    setText(byId('quick-use'), supplies[held]);
    setText(byId('quick-held'), supplyNames[held]+' in der Hand');
  }
}
function useSlot(index,use=false) {
  if(beltButtons[index].hidden||!running()||lockedView())return;
  const id=beltItem(state,index);
  if(Object.hasOwn(supplies,id))return selectSupply(id,use);
  if(id==='none'&&!state.aiming&&!carriedSupply(state))return;
  if(id!=='none'&&!state.life[id]&&state.film.scene!=='bag'){
    say({type:'notification',text:gearNames[id]+' · Leer'});
    return;
  }
  if(changeGear(state.aiming&&state.life.item===id?'none':id))done();
}
function selectSupply(item, use = false) {
  if (!item || !running() || lockedView() || inOpening(state) ||
      !readyToAim(state) || state.police.interview || state.film.keypad || state.film.talking) return;
  if (!state.life[item]) return say({type:'notification',text:supplyNames[item]+' · Leer'});
  const current = carriedSupply(state);
  if (current !== item) {
    if (state.life.item !== 'none' && !changeGear('none')) return;
    state.handItem = item;
    state.supplyUse = null;
    if (!use) {
      sound.play('zip');
      refreshHud();
      return;
    }
  }
  if (supplyGesture(state)) return;
  if(!consume(state,item,{inHand:true})){
    refreshHud();
    return say({type:'notification',text:'Du bist schon gut versorgt.'});
  }
  sound.play('select');
  say({type:'notification',text:supplies[item]+' · '+state.life[item]+' übrig'});
  done();
  refreshHud();
}
beltButtons.forEach((button,index)=>{
  control(button.id,()=>useSlot(index));
  button.addEventListener('contextmenu',event=>{
    event.preventDefault();
    if(Object.hasOwn(supplies,beltItem(state,index)))useSlot(index,true);
  });
});
control('quick-use',()=>selectSupply(carriedSupply(state),true));
const firing=byId('shoot');
function beginBurst(event){
  if(gunPointer!==null||event.button!==0||!running()||state.life.item!=='mg'||lockedView()||framing(state))return false;
  if(!state.aiming&&(event.currentTarget!==firing||!drawForShot()))return false;
  event.preventDefault();
  if(document.pointerLockElement!==canvas){
    event.currentTarget.setPointerCapture(event.pointerId);
    if(!drag)drag={id:event.pointerId,x:event.clientX,y:event.clientY,distance:8,burst:true,at:event.timeStamp};
  }
  gunPointer=event.pointerId;
  hold.add('burst');
  fire(true);
  return true;
}
function releaseBurst(event){
  if(gunPointer!==event.pointerId)return;
  if(drag?.burst&&drag.id===event.pointerId)drag=null;
  gunPointer=null;
  if(hold.delete('burst'))state.saveDue=true;
}
for(const type of ['pointerup','pointercancel','lostpointercapture'])document.addEventListener(type,releaseBurst,true);
firing.addEventListener('pointerdown',event=>{
  if(beginBurst(event))event.stopImmediatePropagation();
});
firing.addEventListener('click',event=>{
  if(state.life.item==='mg'&&event.detail)event.stopImmediatePropagation();
});
control('shoot',()=>fire());
control('work-receipt',()=>{
  const tab=byId('work-receipt').dataset.next;
  receiptEnds=0;
  show('work-receipt',false);
  phone.open('profession',document.querySelector('.phone-button'),{tab});
});
for (const key of ['brake', 'up', 'down','cable']) holdControl(key);
for (const b of document.querySelectorAll('[data-panel]')) {
  bindAction(b, () => phone.open(b.dataset.panel, b));
}

const mouseButton=byId('mouse-view');
function mouseHint(){
  const locked=document.pointerLockElement===canvas;
  mouseButton.hidden=(!locked && (touchMode || !hasMouse)) || !canvas.requestPointerLock;
  mouseButton.setAttribute('aria-pressed',String(locked));
  setText(mouseButton.lastElementChild,locked?'Esc · Lösen':'Maus · Alt');
  document.body.classList.toggle('locked-mouse',locked);
}
mouseButton.addEventListener('click',lockMouse);
document.addEventListener('pointerlockchange',()=>{drag=null;mouseHint();});
window.addEventListener('keydown',e=>{
  if(e.key==='Escape')restoreMouse=false;
  else if(!e.repeat&&!e.altKey&&!e.ctrlKey&&!e.metaKey&&/^(Key[WASD]|Arrow|Space)/.test(e.code))reclaimMouse();
},true);
canvas.addEventListener('click',reclaimMouse);
mouseHint();
document.addEventListener('pointerdown', event => {
  touchMode=event.pointerType==='touch' || event.pointerType==='pen';
  if (event.pointerType==='mouse') hasMouse=true;
  mouseHint();
  inputHint(event.pointerType);
  walkTo=null;
}, {passive:true,capture:true});
function selectInWorld(x,y) {
  if(framing(state)||state.film.talking||state.film.keypad)return;
  if(running()&&leaning(state))return fire();
  if (!running() || state.construction?.operating || state.inCar || state.onTrain || state.busRide || state.crossing || state.swing) return;
  if (state.aiming) return fire();
  if (!inOpening(state)) {
    let selected, best=56;
    for(const actor of world.people) {
      if(!canTalkTo(state,actor))continue;
      const p=world.projectActor(actor);
      const delta=Math.hypot(p.x*innerWidth-x,p.y*innerHeight-y);
      if(delta<best) {best=delta; selected=actor;}
    }
    if (selected) {
      if(selected.id==='licht-noa' && currentInteraction()?.id.startsWith('voyage:'))action();
      else dialogue.start(selected);
      return;
    }
  }
  dialogue.dismiss();
  if (cameraMode==='first' || document.pointerLockElement===canvas) return;
  const box=canvas.getBoundingClientRect();
  const goal=world.groundPoint((x-box.left)/box.width,(y-box.top)/box.height);
  if (goal) walkTo={...goal,angle:world.cameraBearing,until:state.time+7,remaining:distance(state,goal),blocked:0};
}
function lockMouse() {
  if (!running() || !hasMouse || !canvas.requestPointerLock || state.film.talking || state.film.keypad || state.talkTarget) return;
  restoreMouse=false;
  if (document.pointerLockElement===canvas) {document.exitPointerLock();return;}
  const failed=()=>say({type:'notification',text:'Maus nicht verfügbar · Ziehen zum Umsehen.'});
  canvas.focus({preventScroll:true});
  try { canvas.requestPointerLock()?.catch(failed); } catch { failed(); }
}
canvas.addEventListener('contextmenu',e=>e.preventDefault());
canvas.addEventListener('wheel',e=>{
  if (!running() || !hasMouse || e.ctrlKey || cameraMode==='first') return;
  interruptCut(state);
  e.preventDefault();
  prefs.zoom=clamp(prefs.zoom+Math.sign(e.deltaY)*.075,.7,1.6);
  world.setView(lookOffset,pitch,prefs.zoom);
},{passive:false});
canvas.addEventListener('pointerdown', event => {
  if (!running() || drag || framing(state)) return;
  if (event.pointerType==='mouse' && event.button===2) {if(!state.inCar&&state.life.item==='sniper')scope();else aim();return;}
  if (event.button !== 0) return;
  if(event.pointerType==='mouse'&&beginBurst(event))return;
  if (document.pointerLockElement===canvas) {if(state.aiming)fire();else action();return;}
  canvas.setPointerCapture(event.pointerId);
  drag = { id:event.pointerId, x:event.clientX, y:event.clientY, distance:0, at:event.timeStamp };
});
function dragAim(event){
  if(framing(state)||state.film.talking||state.film.keypad||state.talkTarget||state.police.interview)return;
  const locked=document.pointerLockElement===canvas;
  if (!running() || (!locked && (!drag || drag.id!==event.pointerId))) return;
  const mx=locked?event.movementX:event.clientX-drag.x, my=locked?event.movementY:event.clientY-drag.y;
  if(mx||my){vaultTurn=null;interruptCut(state,false,'look',mx,my);}
  let gain=state.scoped?(state.life.item==='sniper'?.155:.49):1;
  if(state.viewZoom)gain/=1.75;
  if(!locked && event.pointerType==='touch' && prefs.touchAssist && state.aiming && firearm(state.life.item))
    gain*=touchAimGain(Math.hypot(mx,my),event.timeStamp-drag.at,!!armedFocus);
  if(!locked)drag.at=event.timeStamp;
  const dx=mx*(locked?.003:.008)*prefs.sensitivity*gain,dy=my*(locked?.0025:.005)*prefs.sensitivity*gain;
  if (!locked) {drag.distance+=Math.hypot(mx,my);drag.x=event.clientX;drag.y=event.clientY;}
  const freeLook=cameraMode==='first'||state.scoped||state.leaning||state.leap;
  pitch = clamp(pitch + dy, freeLook?-lookLimit:-.95, freeLook?lookLimit:1.1);
  if(mx || my)state.manualView=state.film.scene;
  if (!state.onTrain && !state.busRide && !state.inCar && (state.aiming || cameraMode === 'first' && !state.seat)) {
    state.heading -= dx;
  } else {
    lookOffset = state.leaning ? panWindow(state,-dx) : Math.atan2(Math.sin(lookOffset - dx), Math.cos(lookOffset - dx));
  }
  world.setView(lookOffset, pitch, prefs.zoom);
}
canvas.addEventListener('pointermove',dragAim);
firing.addEventListener('pointermove',e=>{if(drag?.burst)dragAim(e);});
for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(type, event => {
  if (event.pointerId !== drag?.id) return;
  const click=drag.distance<7 && type==='pointerup' && event.pointerType==='mouse';
  drag=null;
  if (click) selectInWorld(event.clientX,event.clientY);
});
const shortcuts = { m: 'map', j: 'missions', p: 'phone', b: 'inventory', t: 'bus', n:'voyage' };
window.addEventListener('keydown', event => {
  if(ops||quickDialog.open||choiceDialog.open||takeover.open)return;
  if(event.code==='AltLeft'&&!event.ctrlKey&&!event.metaKey&&entered&&running()&&!framing(state)&&!lockedView()){
    event.preventDefault();
    if(!event.repeat)lockMouse();
    return;
  }
  if (event.altKey || event.ctrlKey || event.metaKey) return;
  if(event.key==='F2'&&!event.repeat&&!worldDialog.open&&!graphicsLost&&(!entered||running())){
    event.preventDefault();
    quickSettings.open(entered?byId('hud-settings'):byId('title-settings'));
    return;
  }
  inputHint('keyboard');
  touchMode=false;
  if(!event.repeat)mouseHint();
  const k = event.key.toLowerCase();
  if (!entered) {
    if(worldDialog.open)return;
    if (k === 'enter' && !begin.disabled && !event.target.matches('a,button,select,input')) begin.click();
    return;
  }
  if (menu.open) {
    if (event.target.matches('input,select,textarea')) return;
    if ((shortcuts[k] === phone.current || k==='m'&&state.unit==='tunnel'&&phone.current==='inventory') && !event.repeat) { event.preventDefault(); phone.close(); }
    return;
  }
  if (!running()) return;
  if(k==='p'&&!byId('incoming').hidden&&!event.repeat&&!framing(state)){
    event.preventDefault();byId('incoming').click();return;
  }
  if(k==='escape'&&state.moment&&world.insertActive){
    if(!framing(state)||state.time-state.moment.at>1.45)interruptCut(state,true,'skip');
    event.preventDefault();
    return;
  }
  if(framing(state)){
    event.preventDefault();
    // A held direction can resume naturally. One-shot actions such as E,
    // Space or a hotbar slot must never be replayed when the shot ends.
    if(Object.hasOwn(keyBindings,k))pressed.add(k);
    return;
  }
  if (lockedView()) {
    if(state.emergency?.phase==='street' && Object.hasOwn(keyBindings,k)){
      event.preventDefault();
      pressed.add(k);
    }
    if(state.emergency?.phase==='surgery'&&!event.repeat&&(k==='e'||k==='x')){
      event.preventDefault();
      rescue.choose(k==='e'?'stay':'leave');
    }
    if(k==='e'&&state.arrest&&!event.repeat){event.preventDefault();attemptEscape();}
    if(k==='e' && state.knockedAt!=null && !event.repeat)action();
    return;
  }
  if (k!=='shift') walkTo=null;
  if(k==='v'){
    event.preventDefault();
    if(!event.repeat){
      state.viewZoom=!state.viewZoom;
      say({type:'notification',text:state.viewZoom?'Zoom · 1,75×':'Zoom · 1×'});
    }
    return;
  }
  if (k==='h' && !event.repeat && !byId('police-duel').hidden) { fightOfficer();return; }
  if (k==='y' && !event.repeat && !alternate.hidden) { chooseNearby();return; }
  if (/^[1-4]$/.test(k)) {
    event.preventDefault();
    if (!event.repeat) {
      if(dialogue.chooseJoined(Number(k)-1))return;
      useSlot(Number(k)-1);
    }
    return;
  }
  if (k === ' ' && event.target.matches(':is(button,a):focus-visible') && !pressed.size) return;
  if (Object.hasOwn(keyBindings, k) || k === ' ') {
    event.preventDefault();
    if(event.repeat&&!pressed.has(k))return;
    pressed.add(k);
    // Space is the handbrake in a car. Use the door action (E) or touch
    // roll button to bail without accidentally ejecting while drifting.
    if (k === ' ' && !event.repeat && (!state.inCar||canBail()&&isRider(state.rideType))) jump();
    return;
  }
  if (event.repeat) return;
  if (Object.hasOwn(shortcuts, k)) phone.open(shortcuts[k], canvas);
  else if(k==='u'||k==='o')useTether(k==='o');
  else if (k === 'e') state.leap&&state.aiming?fire():action();
  else if (k === 'x' && !alternate.hidden) action(alternate.dataset.action);
  else if (k === 'c') switchCamera();
  else if (k === 'z') takePhoto();
  else if (k === 'f' && nearbyActor) {
    if(!byId('stop-options').hidden)revealStop();
    dialogue.start();
  }
  else if (k === 'q') aim();
  else if (k === 'g') scope();
  else if (k === 'r') {
    if(state.life.item==='mg'&&drawForShot())pressed.add('r');
    fire(pressed.has('r'));
  }
  else if (k === 'h') honk();
  else if (k === '5') carRadio();
  else if (k === 'l') headlights();
  else if (k === 'escape') {
    if(document.pointerLockElement===canvas){document.exitPointerLock();return;}
    if (dialogue.dismiss()) return;
    if(state.aiming)aim();
    else if(state.film.firstSteps)quickSettings.open(byId('hud-settings'));
    else phone.open('phone', canvas);
  }
});
window.addEventListener('keyup', event => {
  const k=event.key.toLowerCase();
  if(pressed.delete(k)&&k==='r')state.saveDue=true;
});
function pause(source) {
  world?.pauseScreen();
  ops?.pause();
  cutaway.stop();
  broadcast.pause();
  sound.pause?.(source==='handset');
  clearInput(source==='motorway'||source==='film');
  meter.reset();
  report.pause();
  if (app) app.autoRender = false;
  if(!movie.active())voice.stop();
}
let zoomFrame = 0;
const phoneSpace=()=>menu.offsetLeft/Math.max(1,canvas.clientWidth);
function frameHandset(force=false){
  if(!state.handsetOpen||!app||graphicsLost)return;
  const gap=phoneSpace();
  if(!force&&state.handsetGap===gap)return;
  state.handsetGap=gap;
  world.update(state,0);
  app.renderNextFrame=true;
}
// A brief wrist movement on deliberate selections. The paused world needs
// no ongoing render loop. The response shares the lift's cancellation path.
function phoneTap(){
  if(zoomFrame||!app||graphicsLost||!state.handsetOpen||state.handsetGap<.25||
    matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const start=performance.now();
  let last=start-50;
  function press(now){
    zoomFrame=0;
    if(graphicsLost||!state.handsetOpen){state.handsetPress=0;return;}
    const t=Math.min(1,(now-start)/238);
    if(t===1||now-last>=35){
      last=now;
      state.handsetPress=t===1?0:Math.sin(Math.PI*t);
      world.update(state,0);
      app.renderNextFrame=true;
    }
    if(t<1)zoomFrame=requestAnimationFrame(press);
  }
  zoomFrame=requestAnimationFrame(press);
}
function handset(kind) {
  const active = isPhonePanel(kind) &&
    !state.seat && !state.inCar && !state.onTrain && !state.busRide && !state.ferry && !state.swing && !state.crossing && !state.climb && !state.construction?.operating;
  if (!!state.handsetOpen === active) {
    if(active)frameHandset();
    return;
  }
  cancelAnimationFrame(zoomFrame);
  zoomFrame=0;
  state.handsetPress=0;
  state.handsetOpen = active;
  if(active)sound.play('phone');
  if (!app || graphicsLost) return;
  if(active)state.handsetGap=phoneSpace();
  const start = performance.now();
  const animate = active && !matchMedia('(prefers-reduced-motion: reduce)').matches;
  function reveal(now) {
    zoomFrame=0;
    if (graphicsLost) return;
    const t = animate ? clamp((now - start) / 335,0,1) : 1;
    state.handsetMix = t*t*(3-2*t);
    world.update(state,0);
    app.renderNextFrame = true;
    if (t < 1) zoomFrame = requestAnimationFrame(reveal);
  }
  reveal(start);
}
function resume() {
  voice.wake();
  clearInput(true);
  sound.previewEnd();
  sound.wake();
  meter.reset();
  if (!app) return;
  if(ops){
    if(!movie.active())ops.finishSeat?.();
    app.autoRender=ops.playing;app.renderNextFrame=true;return;
  }
  app.autoRender = running();
  lastRadar = -1;
  if (running()) {
    if(showScene())return;
    broadcast.configure(state,prefs);
    world.setWaypoint(drivingWaypoint(state));
    world.update(state, 0);
    refreshHud();
    reclaimMouse();
  }
}
window.addEventListener('storage',event=>{
  if(replayOrigin || (event.key!==null && event.key!==key))return;
  if(!entered){selectSlot(true);return;}
  // An active game keeps running locally. Only an explicit confirmed retry
  // in the phone can replace a save from another tab.
  if(!saveFailed)say({type:'notification',text:'Welt in anderem Tab geändert · Speichern pausiert. Stand im Handy exportieren.'});
  saveFailed=true;
});
window.addEventListener('blur', () => { clearInput(); if (entered) save(); });
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { pause(); save(); }
  else resume();
});
function exit() { pause(); broadcast.dispose(); save(); }
window.addEventListener('pagehide', exit);
window.addEventListener('pageshow', e => { if (e.persisted) resume(); });
bindStudyReturn(byId('study-return'), exit);
bindStudyReturn(byId('quick-return'), exit);
bindStudyReturn(byId('rent-return'), exit);
bindStudyReturn(document.querySelector('.dialog-return'), exit);

function beginPlay(prepared=false) {
  if(entered||worldDialog.open||quickDialog.open)return;
  prefs.sound=byId('start-sound').checked;
  prefs.voice=byId('start-voice').checked;
  state.rating = document.querySelector('input[name="rating"]:checked').value === 'brutal' ? 'brutal' : 'friendly';
  state.stars=Math.min(state.stars,maxStars(state));
  if (!hasSave&&!prepared) newCampaign(state, state.rating,true);
  firstStop=(!hasSave||prepared) && state.film.scene==='shift' && state.film.help;
  refreshCast(state);
  world.reset(state);
  restoreView();
  entered = true;
  titleShow.stop();
  startup.hidden = true;
  show('hud', true);
  applySettings('start');
  world.update(state, 0);
  canvas.focus({ preventScroll: true });
  app.autoRender = true;
  refreshHud();
  if ((!hasSave||prepared) && state.rating === 'friendly') say({ type: 'subtitle', speaker: 'Sofia', text: 'Hey! Lust auf eine Schicht? Komm zum goldenen Ring. Der rote Lieferwagen gehört dir.' });
  else if (hasSave && !prepared && filmCue(state)) {
    const cue = filmCue(state);
    presentLine({ speaker: cue.speaker, text: cue.line });
  }
  events();
  save();
  showScene();
}

function viewOffset(){
  return prefs.look==='pixel' && !state.interior && !state.inCar && cameraMode==='third' && !state.aiming ? .32 : 0;
}
function footView(){
  return wrapView(state.heading+(cameraMode==='first'?0:lookOffset+viewOffset()));
}
function readControls(dt) {
  state.lookPitch=pitch;
  if(state.emergency?.phase==='street'){
    const crawl={...input};
    for(const k of pressed)if(Object.hasOwn(keyBindings,k))crawl[keyBindings[k]]=true;
    return crawl;
  }
  if(lockedView()||framing(state)){jumpQueued=false;return {};}
  if(vaultTurn){
    const t=vaultTurn;
    const f=clamp((t.elapsed+=dt)/t.duration,0,1);
    if(state.film.scene!=='return'||pressed.has('arrowleft')||pressed.has('arrowright'))vaultTurn=null;
    else{
      const mix=f*f*(3-2*f);
      state.heading=wrapView(t.from+t.delta*mix);
      lookOffset=0;
      pitch=t.pitch*(1-mix);
      if(f>=1)vaultTurn=null;
    }
  }
  const controls = { ...input, brake: hold.has('brake') || pressed.has(' '), up: hold.has('up'), down: hold.has('down'),
    jump: jumpQueued, sprint };
  for (const k of pressed) if (Object.hasOwn(keyBindings, k)) controls[keyBindings[k]] = true;
  jumpQueued = false;
  controls.cable=(hold.has('cable')||pressed.has('k'))&&canLaunch(state);
  if(controls.cable&&!state.holdingCable){
    controls.cableHeading=world.cameraBearing;
    walkTo=null;
    dialogue.clear();
    lookOffset=0;
  }
  if(state.railDeck)return controls;
  if(state.onTrain&&!state.cab){
    lookOffset=wrapView(lookOffset+dt*2*(Number(pressed.has('arrowleft'))-Number(pressed.has('arrowright'))));
    controls.left=pressed.has('a');
    controls.right=pressed.has('d');
    controls.trainView=lookOffset;
  }
  if (state.plunge || state.liftTrip || state.construction?.operating || state.onTrain || state.busRide || state.ferry || state.crossing || state.swing || state.downhill) return controls;
  if (walkTo && !state.inCar && !state.aiming && !state.seat && !state.climb && !state.onTrain && !state.busRide) {
    const remaining=distance(state,walkTo);
    walkTo.blocked=remaining>=walkTo.remaining-.002 ? walkTo.blocked+dt : 0;
    if (remaining<.23 || walkTo.until<=state.time || walkTo.blocked>.39) {walkTo=null;return controls;}
    walkTo.remaining=remaining;
    state.heading=Math.atan2(walkTo.x-state.x,walkTo.z-state.z);
    const yaw=walkTo.angle-state.heading-viewOffset();
    lookOffset=Math.atan2(Math.sin(yaw),Math.cos(yaw));
    controls.cameraBearing=walkTo.angle;
    controls.moveY=Math.min(1,remaining/Math.max(.7,dt*8));
    return controls;
  }
  if (!state.inCar && !state.climb) scaleFootStick(controls);
  if(state.inCar&&prefs.driveAssist&&!isAir(state.rideType)&&!isVessel(state.rideType))
    controls.moveX=touchSteer(controls.moveX,controls.moveY,state.speed);
  if (!state.inCar && (cameraMode === 'first' || state.aiming)) {
    // The left thumb moves and the right one looks. Arrow keys still turn.
    const axes = footAxes({ ...controls, left: pressed.has('a'), right: pressed.has('d') });
    controls.strafe = axes.x;
    controls.moveY = axes.y;
    controls.moveX = 0;
    controls.forward = controls.backward = false;
    controls.left = pressed.has('arrowleft');
    controls.right = pressed.has('arrowright');
  } else if (!state.inCar && !state.climb) {
    controls.left=pressed.has('a');
    controls.right=pressed.has('d');
    controls.rotateLeft=pressed.has('arrowleft');
    controls.rotateRight=pressed.has('arrowright');
    const motion=walkInView(controls,footView(),viewOffset(),dt,state.heading);
    if(motion) {
      state.heading=motion.heading;
      lookOffset=motion.orbit;
      state.manualView=state.film.scene;
    }
  }
  if (Math.abs(lookOffset) < 0.001) lookOffset = 0;
  return controls;
}

function updateAirClock(target){
  const f=state.leap,raid=state.film.scene==='raid'?state.film.raid:null;
  const signal=airSignal(state,target,reloadTime(state.life.item));
  const cleared=signal==='clear';
  const steps=byId('air-steps');
  steps.hidden=!raid;
  if(raid)steps.dataset.hits=String(raid.hits);
  airClock.disabled=cleared||signal==='wait'||signal==='empty';
  airClock.dataset.signal=signal;
  airClock.style.setProperty('--remaining',String(Math.max(0,1-f.elapsed/focusSpan)));
  const count=f.hits?f.hits+' TREFFER':'ZEITLUPE';
  const action=cleared?'TÜR FREI':signal==='wait'?'WARTEN':signal==='aim'?'ZIELEN':
    signal==='empty'?'LEER':touchMode?'SCHIESSEN':'E SCHUSS';
  setText(byId('air-hits'),count+' · '+action);
  const left=byId('air-left');
  left.hidden=cleared;
  setText(left,cleared?'':Math.max(.1,focusSpan-f.elapsed).toFixed(1).replace('.',',')+' s');
}

function playFrame(dt) {
  if (!running() || showScene()) return;
  elapsed += Math.min(dt, 0.15);
  const controls = readControls(dt);
  if(state.moment&&(controls.forward||controls.backward||controls.left||controls.right||
    controls.rotateLeft||controls.rotateRight||controls.jump||controls.strafe||
    Math.hypot(controls.moveX||0,controls.moveY||0)>.09))interruptCut(state,false,'motion');
  const before = state.money, health = state.health, descending=!!state.downhill;
  const previousLeap=state.leap,worldStart=state.time;
  const briefing=state.arrest?.age<.62&&state.rating==='brutal';
  const wasOnTrain=state.onTrain,wasRiding=state.inCar;
  updateGame(state, controls, briefing?dt*.29:dt, world.ambient, world.people);
  if(!wasRiding&&state.inCar){
    lookOffset=pitch=0;
    controls.cameraBearing=undefined;
  }
  if(wasOnTrain&&!state.onTrain){
    resetStick();walkTo=null;pitch=0;lookOffset=-viewOffset();
  }
  if(motorwayEntry(state)){
    // Keep the safe city-side recovery point and carry the moving car into
    // the A7 scene without a second button press or a false door sound.
    const entrySpeed=Math.abs(state.speed);
    interact(state,'exit-car',world.ambient,world.people,visibleInteractionVehicle);
    if(atInver(state)){openOperation('inver',entrySpeed);return;}
  }
  if(state.leaning&&!leaning(state))leaveWindow(state);
  if(state.mirror&&!roadVehicle(state))state.mirror=false;
  if(state.leap&&!previousLeap)sound.play('rush');
  if(previousLeap&&!state.leap&&state.landedAt>=worldStart){
    sound.play('land-dive');
    if(state.aiming&&state.life.item==='mg'&&!roundsLeft(state))lowerWeapon(state);
  }
  if(!state.aiming||state.life.item!=='mg'||lockedView()){
    hold.delete('burst');
    pressed.delete('r');
  }else if((hold.has('burst')||pressed.has('r'))&&roundsLeft(state))fire(true);
  const inFlight=!!state.leap&&state.aiming&&!state.defeat&&!state.arrest;
  show('air-clock',inFlight);
  byId('hud').classList.toggle('airborne',inFlight&&!state.stillCuts);
  if(state.arrest||!byId('break-free').hidden)cuffHud();
  if(descending&&!state.downhill)clearInput();
  if(state.downhill){
    const r=state.downhill;
    if(r.hit===state.time)sound.play(r.boost>state.time?'tuned':'key'+(r.combo%4));
    if(r.miss===state.time)sound.play('static');
  }
  if(state.parkPoint!=null){sound.play('key2');state.parkPoint=null;}
  const round=state.parkRound;
  if(round?.show>state.time){
    const index=Math.floor((state.time-round.show+2.45)/.44);
    if(index>=0&&index<round.round+3&&round.played!==index){
      sound.play(round.series[index]?'key2':'key0');
      round.played=index;
    }
  }
  const amount = lockedView()||state.swing||state.crossing||state.onRoof||state.downhill?0:pickUpCash(state);
  if (amount) {
    say({ type: 'notification', text: '+$' + amount + ' eingesammelt' });
    save();
  }
  if (state.money > before) { sound.play('coin'); state.emotion = { name: 'happy', since: state.time }; }
  if (state.health < health) sound.play('hit');
  sound.update(state,world.ambient,world.people,world.cameraBearing,
    cutaway.active()||messageEnds>elapsed||!!followUpLines.length||!byId('speech').hidden||voice.speaking);
  syncLips();
  world.setView(lookOffset, pitch, prefs.zoom, controls.cameraBearing);
  world.setWaypoint(state.trialIndex === null ? drivingWaypoint(state) : null);
  world.update(state, state.leap?Math.max(0,state.time-worldStart):dt,!!pendingPhoto?.wildlife);
  rescue.render(world,touchMode);
  byId('hud').classList.toggle('insert',world.insertActive);
    byId('hud').classList.toggle('framed',framing(state)&&world.insertActive);
  byId('hud').classList.toggle('survey-site',world.insertActive&&!!state.moment?.tower);
  if (nearbyActor) dialogue.position();
  events();
  dialogue.bubbles(world.insertActive || cutaway.active() || !byId('incoming').hidden || !byId('timing').hidden);
  const quiet=!state.emergency&&messageEnds<=elapsed&&!followUpLines.length&&byId('speech').hidden&&!world.insertActive;
  cutaway.update(state,quiet&&running()&&byId('incoming').hidden&&byId('timing').hidden&&
    (!voice.speaking||voice.owner==='cutaway'),prefs.sound);
  const bulletin=broadcast.update(state,dt,prefs,quiet&&!cutaway.active()&&!state.customCast&&!state.jail&&
    !inOpening(state)&&byId('incoming').hidden&&byId('timing').hidden&&
    !voice.speaking);
  if (bulletin) presentLine(bulletin);
  const indoorTiming = state.nordglas?.stage===4 || state.jail || state.profession?.active || state.voyage.active || state.parkRound || state.film.scene==='hideout' ||
    state.interior && (myRoom(state) || roomFor(state)?.kind === 'gym');
  const active = indoorTiming ? getInteraction(state) : state.activities.active ? getObjective(state) : null;
  const timed = active?.meter != null && active.id!=='fitness:lift' && (indoorTiming || !state.interior && !state.onRoof && !state.climb && distance(state, active) < active.radius);
  show('timing', timed);
  fileHud(state,active);
  if (timed) {
    byId('timing').classList.toggle('komet-frequency',!!state.parkRound||active.id?.startsWith('voyage:')||false);
    setTimingBar(byId('timing'),active);
  }
  show('reticle', state.aiming&&!world.insertActive);
  if (state.aiming) {
    state.aimPitch=cameraMode==='first'||state.scoped||inFlight||state.leaning?sightPitch(pitch):world.airSight(state);
    const target = firearm(state.life.item) ? aimTarget(state, shotActors(state, world.people, world.ambient), world.ambient) : null;
    if(inFlight)updateAirClock(target);
    if (target !== armedFocus) {
      armedFocus = target;
      reticle.classList.toggle('lock', !!target);
      if (!target) reticle.style.left = reticle.style.top = '';
    }
    if (cameraMode==='first'||state.scoped||inFlight||state.leaning) reticle.style.left=reticle.style.top='';
    else if (target) {
      const point = world.projectActor(target);
      reticle.style.left = (100 * clamp(point.x, 0.03, 0.97)).toFixed(2) + '%';
      reticle.style.top = (100 * clamp(point.y, 0.04, 0.96)).toFixed(2) + '%';
    }
  }
  summitCue(state,world,!world.insertActive&&!state.emergency&&!state.storyClip&&running(),state.aiming&&armedFocus);
  if (elapsed - lastHud >= (timed ? 0.04 : 0.11)) { refreshHud(); lastHud = elapsed; }
  const now = performance.now();
  const reading = meter.frame(now, prefs.adaptive);
  if (reading) {
    latestFrame = Math.round(reading.fps) + ' FPS · P95 ' + reading.p95.toFixed(1) + ' ms';
    if (reading.changed) resize();
  }
  if (report.active && report.sample(now, Math.max(canvas.width, canvas.height))) {
    const score = report.result();
    reports.push(score);
    if (reports.length > 3) reports.shift();
    try { localStorage.setItem(reportKey, JSON.stringify(reports)); } catch { /* Keep results in this session. */ }
    show('telemetry', prefs.telemetry);
    say({ type: 'notification', text: prefs.uiLanguage==='en'?'Test complete · '+score.fps.toFixed(1)+' FPS · See settings':
      'Test fertig · Ø ' + score.fps.toFixed(1) + ' FPS · Details unter Einstellungen' });
  }
  if (prefs.telemetry || report.active) setText(byId('telemetry'), renderLabel + ' · ' + (latestFrame || 'misst …') + ' · ' +
    canvas.width + '×' + canvas.height + ' · ' + (report.active ? 'Test ' + report.remaining + ' s' : world.chunks + ' Blöcke'));
  if (state.saveDue || elapsed - lastSave >= 7) { save(); lastSave = elapsed; state.saveDue=false; }
}

async function initialise() {
  const feedback = text => setText(byId('start-status'), text);
  const pc = await import('./vendor/playcanvas-2.24.3/playcanvas.min.mjs');
  const wantsWebgpu = params.get('gpu') === 'webgpu';
  const device = await pc.createGraphicsDevice(canvas, {
    deviceTypes: wantsWebgpu ? [pc.DEVICETYPE_WEBGPU, pc.DEVICETYPE_WEBGL2] : [pc.DEVICETYPE_WEBGL2],
    antialias: false, alpha: false, stencil: false
  });
  if (!device.isWebGPU && device.deviceType !== pc.DEVICETYPE_WEBGL2) throw new Error('3D device unavailable');
  renderLabel = device.isWebGPU ? 'WebGPU' : wantsWebgpu ? 'WebGL 2 (Fallback)' : 'WebGL 2';
  feedback('Häuser und Fahrzeuge werden geladen …');
  app = new pc.Application(canvas, { graphicsDevice: device });
  app.autoRender = false;
  // The Windows WebKit port can stop presenting a live WebGL layer after
  // its drawing buffer changes size. Keep input on the original canvas.
  // No extra surface or copy on iPad, macOS, Chromium, Firefox or WebGPU.
  if(navigator.platform==='Win32' && navigator.vendor==='Apple Computer, Inc.' && !device.isWebGPU){
    let width, height, copy;
    app.on('postrender',()=>{
      if(!width){width=canvas.width;height=canvas.height;return;}
      if(!copy){
        if(width===canvas.width && height===canvas.height)return;
        const screen=document.createElement('canvas');
        screen.className='webgl-copy';
        screen.setAttribute('aria-hidden','true');
        copy=screen.getContext('2d',{alpha:false});
        if(!copy)return;
        canvas.after(screen);
        // Let WebKit composite just the copy. Opacity keeps the original
        // pointer target and GL drawing buffer active for camera drags.
        canvas.style.opacity='0';
      }
      if(copy.canvas.width!==canvas.width)copy.canvas.width=canvas.width;
      if(copy.canvas.height!==canvas.height)copy.canvas.height=canvas.height;
      copy.drawImage(canvas,0,0);
    });
  }
  app.setCanvasFillMode(pc.FILLMODE_NONE);
  app.setCanvasResolution(pc.RESOLUTION_FIXED);
  world = createWorld(pc, app);
  const opsRoot=byId('operations');
  openDuel=challenge=>{
    if(!running()||!challenge)return;
    const root=byId('duel');
    const prison=challenge.kind==='prison';
    pause();
    save();
    dialogue.clear();
    cancelAnimationFrame(zoomFrame);
    if(document.pointerLockElement===canvas)document.exitPointerLock?.();
    if(prison||state.interior)world.setVisible(false);
    show('hud',false);
    duelActive=true;
    let stopReason=null;
    const finish=result=>{
      ops=null;
      duelActive=false;
      if(result.damage>0)sound.play('hit');
      root.hidden=true;
      const outcome=stopReason?{...result,won:false,...stopReason}:result;
      if(prison)settleCellDuel(state,outcome);
      else if(challenge.kind==='police')settlePoliceDuel(state,outcome);
      else settleStreetDuel(state,challenge.opponent,outcome);
      refreshCast(state);
      world.setVisible(true);
      show('hud',true);
      resume();
      done();
      app.renderNextFrame=true;
    };
    try {
      const duel=mountDuel({pc,app,canvas,root,world,prefs,profile:state,sound,enabled:prefs.sound,
        touch:touchMode,returnToCity:finish},{...challenge,difficulty:prefs.difficulty});
      ops=duel;
      if(prison){
        const caption=root.querySelector('.duel-rival strong');
        const tick=duel.update;
        duel.update=dt=>{
          if(!duel.playing || document.hidden)return tick(dt);
          const step=clamp(dt,0,.1);
          state.time+=step;
          custodyStep(state,step);
          const info=custodyProgress(state);
          if(!info || !info.duelRemaining){
            stopReason=info?.guardActive?{interrupted:true}:{fled:true};
            return duel.exit();
          }
          setText(caption,(info.guardWarning?'Kontrolle in ':'Hof · ')+Math.ceil(info.duelRemaining)+' s');
          caption.classList.toggle('danger',!!info.guardWarning);
          tick(dt);
        };
      }
    }catch(error){
      finish({won:false,fled:true,damage:0});
      say({type:'notification',text:'Kampf konnte nicht gestartet werden.'});
      console.error(error);
    }
  };
  openOperation=(id,entrySpeed)=>{
    const inver=id==='inver';
    if(ops||graphicsLost||!entered)return;
    if(inver?!atInver(state):!operationFor(id)||!availableOperation(state))return;
    const carryMouse=inver&&state.film.inver?.bridge===false;
    const entryThrottle=carryMouse&&(pressed.has('w')?'KeyW':pressed.has('arrowup')?'ArrowUp':null);
    pause(carryMouse?'motorway':undefined);
    // Save the city position as it was on entry. A device loss during the
    // encounter should restore this same checkpoint, not an older street.
    save();
    cancelAnimationFrame(zoomFrame);
    if(!carryMouse&&document.pointerLockElement===canvas)document.exitPointerLock?.();
    world.setVisible(false);
    show('hud',false);
    show('startup',false);
    const back=won=>{
      ops=null;
      voice.enable(prefs.voice);
      if(inver&&won&&landFromInver(state,world.ambient)){
        dialogue.clear();lookOffset=pitch=0;walkTo=null;
        world.setView(0,0,prefs.zoom);
        events();save();
      }
      world.setVisible(true);
      show('hud',true);
      resume();
      if(inver&&won)showScene();
      app.renderNextFrame=true;
    };
    try{
      ops=mountOperations({pc,app,canvas,root:opsRoot,prefs,profile:state,
        first:cameraMode==='first',entrySpeed,entryThrottle,
        setViewPreference(first){
          const before=footView();
          state.preferredView=first?'first':'third';
          restoreView();
          if(!state.inCar&&!state.onTrain&&!state.busRide&&!state.seat){
            state.heading=before;
            lookOffset=-viewOffset();
            world.setView(lookOffset,pitch,prefs.zoom);
          }
          save();
        },
        seatFilm:(enabled,soundOn)=>{
          storyInsert(state,'checkpoint',false);
          save();
          if(enabled)movie.start('checkpoint',soundOn);
        },
        checkpoint:n=>{
          const road=state.film.inver;
          if(inver&&inverMilestones.includes(n)&&n>road.cleared){
            road.cleared=n;save();
          }
        },
        enabled:prefs.sound,sound,save,
        touch:touchMode,voiceAvailable:voice.available,enableVoice:voice.enable,voice:prefs.voice,
        speak:(text,actor,seconds)=>voice.speak(text,actor,{tempo:prefs.speechTempo,seconds,owner:'operation'}),
        speaking:()=>voice.speaking,
        stopVoice:()=>voice.stop(),returnToCity:back,
        resetMeter:()=>meter.reset(),readMeter(){
          const reading=meter.frame(performance.now(),prefs.adaptive);
          if(reading?.changed)resize();
          return reading?Math.round(reading.fps)+' FPS':'';
        }},id);
    }catch(error){
      opsRoot.hidden=true;back();
      feedback('Sperrfeuer konnte nicht geladen werden.');
      console.error(error);
    }
  };
  coop = createCoop({state,save,say,world});
  phone = createPhone({ state, world, coop, prefs, radio:broadcast, save, done, say, refresh: refreshHud, applySettings, pause, resume, handset,
    deviceSettings:quickSettings.open,
    openOperation,
    chooseAction:action,effect:(cue,variant)=>{
      if(cue==='work-stop'||cue==='work-page')phoneTap();
      sound.play(cue,variant);
    },changeGear,
    previewMix:sound.checkMix,stopPreview:sound.previewEnd,routeFilm:sound.routeFilm,mixSupported:sound.supported,records:sound.records,
    replayClip:name=>movie.start(name,prefs.sound,true),
    speak:(text,actor,person)=>readLine(text,actor,{person,owner:'phone'}),stopVoice:()=>voice.stop('phone'),
    voiceLevel:voice.phoneLevel,voiceRecorded:voice.recorded,
    get slot() { return slots.value === 'archive' ? 'Archiv' : slots.value; },
    get saveFailed() { return saveFailed; },
    arrive() {
      lookOffset = pitch = messageEnds = 0;
      followUpLines.length = 0;
      world.setView(0, 0, prefs.zoom);
      sound.play('door');
    },
    voiceAvailable: voice.available, manualSave, restore, backupInfo, report, reports, startReport, takePhoto, album });
  dialogue = createDialogue({state,world,phone,say,done,save,running,fire,stopVoice:()=>voice.stop('street')});
  vaultUI=createVaultUI({state,save,refresh:refreshHud,done,
    speak:(text,actor,person)=>readLine(text,actor,{person,owner:'vault'}),stopVoice:()=>voice.stop('vault'),
    voiceLevel:()=>voice.person==='landlord'?voice.level():0});
  const updateCity=createCityUI({state,phone,done,sound,bindAction});
  const updatePark=createParkUI({state,done,sound,bindAction});
  updateCityUI=()=>{updateCity();updatePark();};
  resize = () => {
    const width = canvas.clientWidth, height = canvas.clientHeight;
    if (!width || !height) return;
    const preset=renderQuality(prefs.rendering);
    const quality=prefs.adaptive?meter.scale():1;
    const [drawWidth,drawHeight]=drawingSize(width,height,devicePixelRatio,preset,prefs.renderScale,quality);
    if (canvas.width !== drawWidth || canvas.height !== drawHeight) device.resizeCanvas(drawWidth, drawHeight);
    // Pixel resolution adapts independently from world range and visibility.
    // Sustained overload can simplify neighboring facades at the same range.
    const rays=prefs.rayLight&&(prefs.rayDepth?'deep':true);
    world.setQuality(preset.detail,rays,prefs.adaptive && meter.compact(),prefs.viewDistance,prefs.surfaceRays);
    app.renderNextFrame = true;
  };
  // Safari can reclaim a GPU context while the tab is in the background.
  // Keep the simulation and all timers frozen until the renderer is ready.
  device.on('devicelost', () => {
    graphicsLost = true;
    pendingPhoto = null;
    pause();
    if(quickDialog.open)quickDialog.close();
    phone.close();
    const stored = save();
    latestFrame = '';
    begin.disabled = true;
    opsRoot.hidden=true;
    show('hud', false);
    show('startup', false);
    setText(byId('graphics-detail'), !stored ? 'Speichern fehlgeschlagen. Bitte auf die Wiederherstellung warten.' :
      entered ? 'Spiel pausiert und gespeichert. Bei Bedarf kannst du neu laden.' : 'Der Start pausiert kurz.');
    byId('graphics-reload').disabled = !stored;
    show('graphics-pause', true);
  });
  byId('graphics-reload').addEventListener('click', () => location.reload());
  device.on('devicerestored', () => {
    graphicsLost = false;
    show('graphics-pause', false);
    show('startup', !entered&&!ops);
    show('hud', entered&&!ops);
    opsRoot.hidden=!ops||duelActive;
    byId('duel').hidden=!duelActive;
    begin.disabled = false;
    feedback('');
    resize();
    resume();
  });
  const observer = new ResizeObserver(() => { resize(); frameHandset(true); meter.reset(); latestFrame = ''; });
  observer.observe(canvas);
  // The toolbar changes width with input type, font, locale and HUD scale.
  // Keep the lesson in its own column, outside the frame-by-frame loop.
  const instructions=byId('lesson');
  const metrics=document.querySelector('.game-metrics');
  const toolbarSize=new ResizeObserver(()=>{
    const {width,height}=metrics.getBoundingClientRect();
    if (width>0) {
      const clearance=Math.ceil(width+12)+'px';
      // At phone heights the controls can collapse into a single, very wide row.
      instructions.classList.toggle('below-tools',innerWidth-width<450);
      instructions.style.setProperty('--tools-height',Math.ceil(height)+'px');
      instructions.style.setProperty('--lesson-clearance',clearance);
      byId('hud').style.setProperty('--toolbar-span',clearance);
    }
  });
  toolbarSize.observe(metrics);
  toolbarSize.observe(byId('hud'));
  applySettings();
  // Compile both sides of the first door behind the title. WebGL can otherwise
  // wait for the whole street program when the player steps outside. The
  // disposable street never enters a slot or advances the simulation clock.
  let preview, previewKey;
  function previewSlot(){
    if(previewKey!==key){
      previewKey=key;
      preview=state;
      if(!hasSave && key.includes('afterdark')){
        preview=createGameState();
        newCampaign(preview,'brutal');
        refreshCast(preview);
      }
    }
    return preview;
  }
  function titleFrame(){
    world.update(previewSlot(),0);
  }
  const initial=previewSlot();
  let leadFrame=!!initial.interior;
  if(leadFrame){
    const opening=initial.interior===HOME_ID&&['ward','promise','bag'].includes(initial.film.scene);
    const door=opening?streetExit(sites.bank):streetExit(initial.interior,initial.unit);
    const street=createGameState({version:1,time:initial.time,film:{scene:'free'},
      x:door?door.x+door.normalX*1.6:8.45,z:door?door.z+door.normalZ*1.6:12.9,
      heading:door?Math.atan2(door.normalX,door.normalZ):.19});
    street.marketSeason=initial.marketSeason;
    world.update(street,0);
  }else titleFrame();
  app.renderNextFrame=true;
  let primed=false,refreshTitle=false;
  function presentTitle(){
    if(primed)return;
    if(leadFrame){
      leadFrame=false;
      refreshTitle=true;
      return;
    }
    primed=true;
    setText(begin.firstElementChild,startLabel());
    setText(byId('telemetry'),renderLabel);
    feedback('');
    begin.disabled=false;
    newWorld.disabled=false;
  }
  app.on('postrender',presentTitle);
  app.on('postrender', captureFrame);
  let previousAssets = world.assetStatus;
  app.on('update', dt => {
    if (graphicsLost || leadFrame) return;
    if(ops){ops.update(dt);return;}
    // While Tobi flies across town the movie fully covers the scene. Only
    // stream geometry. No time, camera, physics or checkpoint advances here.
    if (landingDelay) {
      if (!movie.active()) landingDelay = 0;
      else if (!document.hidden) {
        landingDelay -= dt;
        if (landingDelay<=0) landingDelay = world.prepareLanding(state) ? .065 : 0;
      }
    }
    if(entered)preview=null;
    if (!entered && (refreshTitle || key!==previewKey || world.pending || world.assetStatus !== previousAssets)) {
      refreshTitle=false;
      previousAssets = world.assetStatus;
      titleFrame();
      if (!primed || !world.pending) app.renderNextFrame = true;
      if (world.assetStatus === 'fallback') feedback('Einzelne Details konnten nicht geladen werden.');
    }
    playFrame(dt);
  });
  begin.addEventListener('click', () => beginPlay(), { once: true });
  app.start();
}

initialise().catch(error => {
  console.error(error);
  setText(byId('start-status'), '3D konnte nicht starten. Prüfe WebGL 2 und die Verbindung und lade das Spiel neu.');
  setText(begin.firstElementChild, 'Neu laden');
  begin.disabled = false;
  begin.addEventListener('click', () => location.reload(), { once: true });
});
