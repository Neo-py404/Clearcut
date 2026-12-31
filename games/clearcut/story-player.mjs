import { showFeed } from './caller-feed.mjs';
import { renderSpeech } from './speech-text.mjs';
import { sleepFilm } from './sleep-film.mjs';
import { filmText } from './story-captions.mjs';

// The Pages bundle fills these hashes at build time. Keep local film
// URLs unmodified so the authoring server can swap a take directly.
const filmTags=import.meta.westkaiFilms;
function filmSource(id){
  const tag=filmTags?.[id];
  return './assets/story-'+id+'.mp4'+(tag?'?v='+tag:'');
}

export const scenes = {
  skyline:['00  /  Westkai', 28, '[Die Stadt erwacht]', '[Marktgasse 17]'],
  ward: ['01  /  Marktgasse 17 · Wohnung 101', 2.9,
    'Sieben Dollar. Mehr ist nicht da.',
    'Hundertachtzig bis morgen früh. Sonst flieg ich raus.'],
  notice: ['01  /  Letzte Mahnung', 2,
    'Sofia will die Miete.', 'Morgen tauscht sie das Schloss.'],
  decision: ['01  /  Die Entscheidung', 2.62,
    'Dreimal hab ich um Kredit gebeten.',
    'Gut. Dann frag ich eben nicht mehr.'],
  bank: ['02  /  Stadtbank · Spätschicht', 6.8,
    'Geld holen. Raus.',
    'Mist. Ausgerechnet Juri.'],
  draw:['02  /  Schalter zwei', 2.7,
    '[Der Reissverschluss öffnet sich]', 'Hände hoch, Juri.'],
  witness:['02  /  Stiller Alarm', 2,
    '[Freizeichen]', 'Polizei? In der Bank ist ein Mann mit einer Waffe!'],
  dispatch: ['02  /  Leitstelle Westkai', 2.08,
    'Bankalarm. Westkai.', 'Wagen dreizehn ist unterwegs.'],
  charge: ['02  /  Der letzte Ausweg', 1,
    'Sie sitzt.', 'Weg hier!'],
  blast: ['02  /  Hinter Stahl', .73,
    '[Knall]', 'Freie Bahn!'],
  spark: ['02  /  Keine Rückkehr', .91,
    'Hab’s!', 'Lauf!'],
  echo: ['02  /  Nachhall', .42,
    '[Knall]', 'Scheisse!'],
  lookout: ['03  /  Garage am Kanalhof', 2.25,
    'Tor zu. Da kommt die Streife.',
    'Sie fahren weiter. Kira wartet am Tisch.'],
  arrival: ['03  /  Der Hinterraum', 1,
    '[Schritte]', 'Komm rein. Hier am Tisch.'],
  parcel: ['03  /  Am Tisch von Kira', 1.63,
    'Kira, die Tasche.', 'Für deine Miete.'],
  knock: ['03  /  Kanalhof', 1.86,
    'Die Strasse war doch leer …', 'Polizei! Machen Sie auf!'],
  warning: ['04  /  Tobi ruft an', 2,
    'Die Polizei kennt deine Adresse.', 'Nimm dein Auto. Über die A7 nach Inver!'],
  checkpoint:['04  /  Kontrollstelle A7', 5,
    'Das ist er. Milo!', 'Hier spricht die Polizei! Steigen Sie aus. Sie sind festgenommen!'],
  backseat: ['04  /  Auf der Rückbank', 1.375,
    'Unter der Jacke!', 'Die ist von Kira.'],
  contract: ['05  /  Der erste Auftrag', 1.708,
    'Du brauchst ein Zielfernrohr.', 'Hol die Sniper bei Nela.'],
  inver: ['04  /  Die letzte Kufe', 5.62,
    'Festhalten, Milo! Wir fliegen über den Hafen.', 'Nächstes Mal nehm ich den Bus.'],
  shower: ['04  /  Marktgasse 17', 1.69,
    'Endlich zu Hause.', 'Für einen Moment ist alles still.'],
  cancelled: ['05  /  Offene Rechnung', 1.85,
    'Sofia ist tot.', 'Deine Mietschuld ist gelöscht.'],
  vanish: ['Unter Westkai  /  Die Spur', 1.48,
    'Ein Loch!', 'Er ist im Kanal!'],
  barred: ['Unter Westkai  /  Die offene Zelle', 2.07,
    'Das Gitter ist offen!', 'Ich gehe runter.'],
  nordglas: ['07  /  Die letzte Mahnung', 9,
    'Turm geräumt. Alle draussen.', 'Das Signal ist weg.'],
  tracker: ['Felsenpass  /  Das Signal', 1.54,
    'Bigfoot.', 'Was blinkt da am Hals?'],
  airstrip: ['Flugfeld  /  H7', 1.84,
    'Kiste sicher.', 'Nimm den H sieben!'],
  reprise: ['05  /  Die Quittung', 1.86,
    'Die Miete ist bezahlt.', 'Warum zittere ich immer noch?'],
  drain: ['Trakt B  /  Unter der Stadt', 1.15,
    'Bin durch.', 'Mist, ist das kalt!'],
  hatch: ['Trakt B  /  Wieder oben', 1.23,
    'Nur noch der Deckel …', 'Endlich Luft!'],
  receipt: ['Stadtbank  /  Der vierte Antrag', 1,
    'Einspruch?', 'Kostet extra.'],
  silence: ['Kanalhof  /  Funkstille', 1.58,
    'Dreizehn, bitte kommen.', 'Schickt Hilfe!'],
  pulse: ['Notaufnahme  /  Übergabe', 1.34,
    'Schusswunde. Platz da!', 'Puls da. Weiter!'],
  vacant: ['Nachtstreife  /  Beweisstück A', 1.39,
    'Wir haben die Handschellen.', 'Und wo ist der Rest?'],
  bounced: ['Trakt B  /  Auf dem Dienstweg', 1.24,
    'Wer liest das?', 'Der Leiter persönlich.'],
  sleeve: ['Wachdienst  /  Die Trophäe', .93,
    'Ist er weg?', 'Ja. Mit meiner Hose.'],
  poppy: ['Komet  /  Wieder in der Backstube', 1.64,
    'Mohn? Wo warst du denn?', '[Schnurren]'],
  line13: ['Liegeplatz 13  /  Erste Fahrt', 1.12,
    'Zweimal läuten.', 'Ab heute fährt die Dreizehn für uns alle.'],
  gala13: ['Liegeplatz 13  /  Gästeliste', 1.5,
    'Licht an!', 'Einsteigen nur mit Zimmerschlüssel.'],
  projector: ['Die fehlende Minute  /  Matinee', 1.63,
    'Licht aus, Klasse.', 'Seht ihr die Hafenbahn?'],
  broadcast: ['Die fehlende Minute  /  Auf Sendung', 1.31,
    'Und los!', 'Westkai sieht zu!'],
  ladle: ['Der goldene Löffel  /  Mittagstisch', 1.16,
    'Die Suppe ist fertig!', 'Und da hängt der Preis.'],
  gavel: ['Der goldene Löffel  /  Los 13', 1.25,
    'Zum Dritten!', 'Ab jetzt nur noch hinter Glas.'],
  courtyard: ['Maras B-Seite  /  Im Hof', 1.79,
    'Milo, dreh mal lauter.', 'Heute tanzt der ganze Hof mit.'],
  waltz: ['Maras B-Seite  /  Nur wir zwei', 1.82,
    'Deine Platte, Mara.', 'Dann leg doch die A-Seite auf.']
};

const bothModes=['poppy','line13','gala13','projector','broadcast'];
const neutral=[...bothModes,'airstrip'];
const endings=[...bothModes,'ladle','gavel','courtyard','waltz'];
export const dispatchFilms=['receipt','silence','pulse','vacant','bounced','sleeve'];
export const leadIn={checkpoint:2};
export const speakers={
  witness:['Liv','Liv'],draw:['Milo','Milo'],checkpoint:['Polizei','Polizei'],
  arrival:['Milo','Kira'],cancelled:['Vera','Vera'],vanish:['Liv','Liv'],barred:['Liv','Liv'],
  nordglas:['Kira','Kira'],tracker:['Milo','Milo'],airstrip:['Kira','Kira'],
  notice:['Milo','Vera'],dispatch:['Leitstelle','Polizei'],warning:['Tobi','Tobi'],
  backseat:['Tobi','Milo'],contract:['Kira','Kira'],lookout:['Milo','Tobi'],
  inver:['Tobi','Milo'],
  parcel:['Milo','Kira'],knock:['Milo','Polizei'],reprise:['Milo','Milo'],
  receipt:['Milo','Juri'],silence:['Leitstelle','Leitstelle'],pulse:['Rettung','Leitstelle'],
  vacant:['Polizei','Leitstelle'],bounced:['Milo','Rosi'],sleeve:['Kira','Milo'],
  poppy:['Sofia'],line13:['Kenan','Milo'],gala13:['Milo','Kenan'],projector:['Frau Frei','Frau Frei'],
  broadcast:['Enna','Enna'],ladle:['Sofia','Milo'],gavel:['Auktion','Milo'],
  courtyard:['Mara','Milo'],waltz:['Milo','Mara']
};
const extras=['skyline','draw','witness','checkpoint','arrival','cancelled','vanish','barred','tracker','airstrip','nordglas','notice','dispatch','warning','backseat','contract','charge','blast','spark','echo','parcel','knock','inver','reprise','drain','hatch',...dispatchFilms,...endings];
export const isEpilogue=id=>endings.includes(id);
export const filmHistory=data=>Array.isArray(data)?extras.filter(id=>data.includes(id)):[];
export function storyInsert(s,id,play=true) {
  if(!s.film||!extras.includes(id)||(s.rating!=='brutal'&&!neutral.includes(id)))return;
  if(isEpilogue(id)&&s.film.reels?.includes(id))return;
  s.film.reels=filmHistory([...(s.film.reels||[]),id]);
  if(play)s.storyClip=id;
  s.saveDue=true;
}

// Record a consequence immediately. Its preview is disposable and can never
// become an input lock, delay the next objective or replace a story film.
export function recordDispatch(s,id) {
  if(s.rating!=='brutal'||!s.film||s.film.scene==='shift'||!dispatchFilms.includes(id)||
    s.film.reels?.includes(id))return false;
  storyInsert(s,id,false);
  // The current host may follow up once, even when visual cutaways are off.
  // A fresh incident replaces stale news. Only the *aired* clip is saved.
  s.wire={id,at:s.time};
  if(s.liveNews===true&&s.cutMode!=='off'&&!s.stillCuts) {
    const hot=id==='silence'||id==='vacant';
    s.cutaway={id,from:s.time+1.2,until:s.time+(hot?105:38)};
  }
  return true;
}

export function canPreview(s,id) {
  if(s.liveNews!==true||!dispatchFilms.includes(id)||s.rating!=='brutal'||!s.film?.reels?.includes(id)||
    s.cutMode==='off'||s.stillCuts||s.cutMode==='story'&&!['silence','receipt'].includes(id))return false;
  return !s.aiming&&!s.scoped&&!s.stars&&!s.storyClip&&!s.arrest&&!s.detained&&!s.defeat&&
    !s.jumpAge&&!s.plunge&&!s.swing&&!s.vehicleClaim&&!s.handsetOpen&&!s.talkTarget&&
    !s.film.talking&&!s.film.keypad&&!s.police?.interview&&!s.police?.order&&
    !s.film.hideBy&&!s.film.retreatAt&&!(s.film.dispatchAt>s.time)&&!s.film.raid&&!s.inCar&&
    !['vault','return','leave','service','evade','hideout','shelter','stand','raid','fuse'].includes(s.film.scene)&&
    !s.crossing&&!s.downhill&&!s.onTrain&&!s.busRide&&!s.swimming&&!s.ferry&&s.knockedAt==null&&
    !s.climb&&!s.doorPuzzle&&!s.construction?.operating&&!s.parkRound&&
    (!s.moment||s.time-s.moment.at>=s.moment.shot.seconds)&&
    (s.lastShot==null||s.time-s.lastShot>4)&&s.health>20&&
    (!s.jail||id==='bounced'&&!s.jail.equipped&&s.jail.elapsed%300<270&&
      (s.jail.elapsed<300||s.jail.elapsed%300>40));
}

// An optional, input-transparent cutaway. Only request video once there is
// room between navigation and the touch controls. No hidden media element
// keeps decoding after the player turns to a threat or leaves the screen.
export function dispatchPlayer(routeFilm,speak,stopVoice,captionLanguage) {
  const panel=document.getElementById('cutaway'), video=panel.querySelector('video');
  const label=panel.querySelector('b'), line=panel.querySelector('span');
  const nav=document.querySelector('.on-road'), controls=document.querySelector('.game-bottom');
  let showing='',generation=0,stopAt=0,recheckAt=0;
  let voiced='',subtitles;
  function stop(natural=false) {
    if(!showing)return;
    if(natural!==true)stopVoice?.();
    voiced='';
    generation++;
    showing='';
    panel.hidden=true;
    video.pause();
    video.removeAttribute('src');
    video.load();
  }
  function frame() {
    if(!showing)return;
    const [,split,a,b]=scenes[showing];
    const second=voiced===b||video.currentTime>=split;
    const next=second?b:a,display=subtitles[second?2:1];
    if(line.textContent!==display)line.textContent=display;
    if(!video.paused&&!panel.hidden&&next!==voiced){
      const end=second?video.duration:split;
      speak?.(next,speakers[showing]?.[second?1:0]||'Milo',end-video.currentTime,second&&!!voiced);
      voiced=next;
    }
  }
  function place(){
    if(innerWidth<700||innerHeight<540)return false;
    const top=nav.getBoundingClientRect().bottom+9;
    const bottom=controls.getBoundingClientRect().top-10;
    const textSpace=80; // Heading, two XL lines, padding and border.
    const width=Math.min(innerWidth*.267,320,(bottom-top-textSpace)*2.25);
    if(width<218)return false;
    panel.style.width=Math.floor(width)+'px';
    panel.style.top=Math.ceil(Math.max(top,(bottom+top-width/2.25-textSpace)*.5))+'px';
    return true;
  }
  function update(s,ready,sound){
    const request=s.cutaway;
    if(!showing&&!request)return;
    if(request&&(request.until<s.time||s.stillCuts||s.cutMode==='off'))delete s.cutaway;
    if(showing){
      if(!ready||!canPreview(s,showing)||s.time>stopAt){stop();return;}
      if(s.time>recheckAt){
        recheckAt=s.time+.26;
        if(!place()){stop();return;}
      }
      frame();
      return;
    }
    if(!s.cutaway||s.time<request.from||!ready||!canPreview(s,request.id))return;
    if(!place()){request.from=s.time+1;return;}
    delete s.cutaway;
    showing=request.id;
    const stamp=++generation;
    stopAt=s.time+6;
    panel.dataset.movie=showing;
    const text=filmText(showing,scenes[showing],captionLanguage?.());
    label.lang=line.lang=text.lang;
    subtitles=text.lines;
    label.textContent=subtitles[0].split('  /  ')[0];
    frame();
    video.muted=true;
    video.src=filmSource(showing);
    if(sound)routeFilm(video);
    video.play()?.catch(()=>{
      if(stamp!==generation)return;
      if(video.muted){stop();return;}
      video.muted=true;
      video.play()?.catch(()=>{if(stamp===generation)stop();});
    });
  }
  video.addEventListener('playing',()=>{if(showing){panel.hidden=false;frame();}});
  video.addEventListener('ended',()=>stop(true));
  video.addEventListener('error',()=>{if(video.hasAttribute('src'))stop();});
  return {stop,update,active:()=>!!showing};
}

// Existing saves can replay the scenes they have reached. Do not advance
// objectives or leak the bank storyline into the family campaign.
export function availableFilms(s) {
  const {scene,sawPatrol}=s.film, clips=[];
  if(s.rating==='brutal'&&scene!=='shift') {
    clips.push('ward');
    if(!s.film.peaceful&&!['ward','letter','choice','promise'].includes(scene))clips.push('decision');
    if(!s.film.peaceful&&!['ward','letter','choice','promise','approach'].includes(scene)&&
      (scene!=='bag'||s.film.directed))clips.push('bank');
    if(!s.film.peaceful&&(sawPatrol||['home','inver','landing','profession','dealer','pay','end','free'].includes(scene)))clips.push('lookout');
    clips.push(...filmHistory(s.film.reels));
  }else clips.push(...filmHistory(s.film.reels).filter(id=>neutral.includes(id)));
  if(s.life.showerDay>0)clips.push('shower');
  return Object.keys(scenes).filter(id=>clips.includes(id)).map(id=>({id,title:scenes[id][0]}));
}

// Keep text and input outside the movie so it works with silent iPads,
// selectable UI scale and keyboard navigation. The world clock stops too.
export function storyPlayer({ pause, resume, returnToScene, speak, stopVoice, routeFilm, warm, holdVoice, captionLanguage }) {
  const panel=document.getElementById('story-film');
  const video=panel.querySelector('video'), caption=panel.querySelector('p');
  const skip=document.getElementById('film-skip'), hold=document.getElementById('film-pause');
  const hud=document.getElementById('hud');
  const heading=panel.querySelector('h2');
  const buffer=document.getElementById('film-buffer'),status=buffer.querySelector('span');
  const retry=document.getElementById('film-retry'),leave=document.getElementById('film-resume');
  const travel=document.getElementById('film-journey');
  const medal=document.getElementById('film-medal');
  let streamError=false,wantsSound=false,feed;
  let scene, subtitles, line, watchdog, paused, bedroom, session=0;
  // Only a deliberate skip can leave a film. Short story inserts play to the
  // end, even if the player still has a thumb or the interaction key down.
  const brief=new Set(['draw','witness','checkpoint','arrival','cancelled','vanish','barred','tracker','airstrip','nordglas','notice','charge','blast','spark','echo','dispatch','backseat','parcel','knock','hatch','drain','warning','lookout','contract','bank']);
  let protectedFilm=false, replaying=false, returning=false;
  // A location change or gallery replay must not show the destination
  // early. Local inserts can hold the last rendered pose until decode.
  const localCuts=new Set(['draw','witness','checkpoint','notice','decision','charge','blast','spark','echo','lookout',
    'arrival','parcel','knock','warning','backseat','contract','shower','nordglas','tracker','barred']);
  function awaitPicture(name){
    panel.classList.add('waiting-frame');
    panel.classList.toggle('hold-scene',!replaying&&localCuts.has(name));
  }
  function revealPicture(){
    if(active()&&!bedroom&&video.readyState>=2){
      panel.classList.remove('waiting-frame','hold-scene');
    }
  }
  const skippable=()=>!protectedFilm&&(bedroom||video.currentTime>=1.15);
  function requestSkip(){ if(active()&&skippable())finish(); }
  panel.tabIndex=-1;
  const active=()=>!panel.hidden;
  function finish(natural=false) {
    if(!active()||returning) return;
    const id=++session;
    clearTimeout(watchdog);
    let blend=false;
    if(!replaying&&!bedroom){
      // An optional preview frame cannot be allowed to hold the HUD inert.
      try{blend=returnToScene?.(panel.dataset.movie,natural===true);}
      catch(error){console.warn('Film preview unavailable, restoring play.',error);}
    }
    if(blend&&natural===true&&panel.animate) {
      // Keep the very last decoded frame composited until PlayCanvas has
      // actually drawn. Opening a paused movie never unpauses a checkpoint.
      returning=true;
      let fade;
      const reveal=()=>{
        if(session!==id||!returning)return;
        returning=false;
        clearTimeout(watchdog);
        fade?.cancel();
        release(natural);
      };
      watchdog=setTimeout(reveal,520);
      requestAnimationFrame(()=>requestAnimationFrame(()=>{
        if(session!==id||!returning)return;
        fade=panel.animate([{opacity:1},{opacity:0}],{duration:210,easing:'ease-in-out',fill:'forwards'});
        fade.onfinish=reveal;
      }));
      return;
    }
    release(natural);
  }
  function release(natural){
    if(natural!==true)stopVoice();
    panel.hidden=true;
    feed?.dispose();
    feed=null;
    panel.classList.remove('waiting-frame','hold-scene');
    dismissBuffer();
    if(bedroom){
      bedroom.stop();
      bedroom=null;
      video.hidden=false;
      caption.hidden=false;
    }else{
      video.pause();
      video.removeAttribute('src');
      video.load();
    }
    hud.inert=false;
    document.getElementById('canvas').focus({preventScroll:true});
    resume();
  }
  // A slow or interrupted transfer is not the end of a scene. Keep waiting
  // for the same stream, offering recovery without advancing the campaign.
  function dismissBuffer(){
    streamError=false;
    buffer.hidden=leave.hidden=retry.hidden=true;
    hold.hidden=false;
  }
  function stalled(failed=false){
    if(!active()||returning||bedroom)return;
    feed?.pause();
    clearTimeout(watchdog);
    const en=captionLanguage?.()==='en';
    streamError=failed;
    status.textContent=failed?(en?'Film unavailable':'Film konnte nicht geladen werden'):
      (en?'Loading film …':'Film lädt …');
    retry.textContent=en?'Try again':'Nochmal laden';
    leave.textContent=en?'Resume game':'Weiterspielen';
    buffer.hidden=false;
    hold.hidden=failed;
    retry.hidden=leave.hidden=!failed;
    holdVoice?.(true);
    if(!failed)watchdog=setTimeout(()=>{retry.hidden=leave.hidden=false;},3700);
  }
  function watch(){
    clearTimeout(watchdog);
    watchdog=setTimeout(stalled,1500);
  }
  function follow() {
    if (!active() || returning || paused || bedroom || document.hidden || streamError || video.readyState<2) return;
    if(!buffer.hidden){dismissBuffer();holdVoice?.(false);feed?.play();}
    skip.disabled=!skippable();
    // A final WebKit timeupdate can briefly report zero before ended.
    // These clips have no seeking. Never restart the first cue after the cut.
    const id=panel.dataset.movie;
    if(id==='skyline'&&Number.isFinite(video.duration)){
      // Tie the place cards to the film clock. Pausing or rebuffering must
      // not skip the address, and the first half ends with a full bar.
      const t=video.currentTime;
      travel.value=Math.min(1,t/scene[1]);
      if(t>=scene[1]+.45)travel.hidden=true;
      const card=t>=1.7&&t<9.7?'title':t>=34&&t<42?'address':'';
      if(panel.dataset.card!==card)panel.dataset.card=card;
    }
    if(leadIn[id]&&video.currentTime<leadIn[id]){watch();return;}
    const second=line===scene[3]||video.currentTime>=scene[1];
    const next=scene[second?3:2];
    if(line!==next) {
      const continues=second&&line===scene[2];
      line=next;
      // Only the screen text changes. Trigger the recorded line with its
      // German source key, speaker and authored cut time in either language.
      const display=subtitles[second?2:1];
      if(caption.textContent!==display)renderSpeech(caption,display);
      const actor=speakers[panel.dataset.movie]?.[second?1:0]||'Milo';
      const end=second?video.duration:scene[1];
      if(!line.startsWith('['))speak(line,actor,Number.isFinite(end)?(end-video.currentTime)/video.playbackRate:0,continues,id);
    }
    watch();
  }
  function play(sound=false) {
    hold.textContent='Pause';
    paused=false;
    holdVoice?.(false);
    if(bedroom){bedroom.play();return;}
    const id=session;
    if(sound&&routeFilm)routeFilm(video);
    else video.muted=!sound;
    watch();
    video.play()?.catch(()=>{
      if(id!==session || document.hidden || paused || streamError) return;
      if(sound) play(false);
      else stalled(true);
    });
  }
  function freeze() {
    paused=true;
    feed?.pause();
    if(bedroom)bedroom.pause();
    else video.pause();
    clearTimeout(watchdog);
    if(holdVoice)holdVoice(true);
    else stopVoice();
    hold.textContent='Weiter';
  }
  function toggle() {
    if(!active()||returning||streamError)return;
    if(paused)play(!video.muted);
    else freeze();
  }
  skip.addEventListener('click',requestSkip);
  hold.addEventListener('click',toggle);
  leave.addEventListener('click',()=>{if(!buffer.hidden&&!leave.hidden)finish();});
  retry.addEventListener('click',()=>{
    if(buffer.hidden||retry.hidden||!active()||returning||bedroom)return;
    session++;
    stopVoice();
    line=null;
    dismissBuffer();
    awaitPicture(panel.dataset.movie);
    renderSpeech(caption,leadIn[panel.dataset.movie]?'':subtitles[1]);
    video.load();
    play(wantsSound);
    panel.focus({preventScroll:true});
  });
  video.addEventListener('ended',()=>{if(!bedroom)finish(true);});
  video.addEventListener('error',()=>{if(video.hasAttribute('src'))stalled(true);});
  video.addEventListener('loadeddata',revealPicture);
  video.addEventListener('playing',()=>{revealPicture();if(!paused)feed?.play();follow();});
  video.addEventListener('timeupdate',follow);
  document.addEventListener('visibilitychange',()=>{
    if(!active()||returning)return;
    if(document.hidden){
      feed?.pause();
      if(bedroom)bedroom.pause();
      else video.pause();
      clearTimeout(watchdog);
      if(holdVoice)holdVoice(true);
      else stopVoice();
    }
    else if(!paused&&!streamError)play(!video.muted);
  });
  window.addEventListener('keydown',e=>{
    if(!active() || e.altKey || e.ctrlKey || e.metaKey || e.key==='Tab')return;
    if(!e.repeat&&e.key==='Enter'&&e.target.id==='study-return')return;
    if(!e.repeat && (e.key==='Enter'||e.key===' ') && (e.target===hold||e.target===skip||e.target===retry||e.target===leave))return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if(e.repeat)return;
    if(e.key==='Escape') requestSkip();
    if(e.code==='KeyK'||e.key==='MediaPlayPause')toggle();
  },true);
  return {
    active,
    start(name,sound,replay=false,rentReady=false,streetCall=false) {
      if(name!=='sleep'&&!Object.hasOwn(scenes,name) || active())return;
      session++;
      pause();
      dismissBuffer();
      wantsSound=sound;
      replaying=replay;
      panel.dataset.movie=name;
      delete panel.dataset.card;
      travel.hidden=name!=='skyline';
      travel.value=0;
      medal.hidden=name!=='parcel'||replay||!rentReady;
      if(name==='warning'||name==='contract')feed=showFeed(panel,speakers[name][0]);
      const english=captionLanguage?.()==='en';
      if(name==='skyline'){
        document.querySelector('#film-address span').textContent=english?'Flat 101':'Wohnung 101';
        travel.setAttribute('aria-label',english?'Approach to Westkai':'Anflug auf Westkai');
      }
      medal.querySelector('b').textContent=english?'Rent money secured':'Genügend Geld gesammelt';
      medal.querySelector('small').textContent=english?'Achievement':'Erfolg freigeschaltet';
      protectedFilm=brief.has(name)&&!replay;
      skip.hidden=protectedFilm;
      skip.disabled=name!=='sleep';
      line=null;
      hud.inert=true;
      panel.hidden=false;
      if(name==='sleep'){
        bedroom=sleepFilm(panel,finish);
        const en=captionLanguage?.()==='en';
        heading.lang=en?'en':'de';
        heading.textContent=en?'Westkai  /  Before the alarm':'Westkai  /  Vor dem Wecker';
        caption.hidden=video.hidden=true;
      }else{
        scene=streetCall&&name==='dispatch'?['Leitstelle Westkai',2.08,'Überfall gemeldet.','Wagen dreizehn ist unterwegs.']:scenes[name];
        awaitPicture(name);
        for(const i of [0,1])warm?.(scene[i+2],speakers[name]?.[i]||'Milo');
        const text=filmText(name,scene,captionLanguage?.());
        heading.lang=caption.lang=text.lang;
        subtitles=streetCall?(english?['Westkai dispatch','Robbery reported.','Unit 13 is on the way.']: [scene[0],scene[2],scene[3]]):text.lines;
        heading.textContent=subtitles[0];
        renderSpeech(caption,leadIn[name]?'':subtitles[1]);
        video.defaultPlaybackRate=name==='warning'?.59:name==='contract'?.78:1;
        video.src=filmSource(name);
      }
      play(sound);
      // Avoid granting the next Enter (including a held menu key) to Skip.
      // Tab still reaches Pause and Skip in their visual order.
      panel.focus({preventScroll:true});
    }
  };
}
