import {connectStick} from '../shared/touch-stick.mjs';
import {advanceDuel,createDuel,duelResult,queueDuel,warning} from './duel-core.mjs';
import {createDuelScene} from './duel-scene.mjs';

const attacks={jab:'Faust',hook:'Haken',kick:'Tritt',dodge:'Ausweichen',guard:'Block'};
const commands={j:'jab',k:'kick',l:'hook',' ':'guard',shift:'dodge'};
const techniques={jab:'Gerade',cross:'Rechte',kick:'Tritt',sweep:'Drehkick',hook:'Aufwärtshaken'};
const arena={street:'Westkai · Strasse',prison:'Zellenhof',police:'Polizeisperre'};
function markup(){
  const fighter=(owner,label)=>`<div class="duel-fighter duel-${owner}">
    <div><b>${label}</b><span></span></div><div class="duel-health"><i></i></div>
    <small>${owner==='hero'?'<em></em> Kraft':'<strong></strong>'}</small></div>`;
  const action=(key,label)=>`<button type="button" data-action="${key}"><kbd>${label}</kbd>${attacks[key]}</button>`;
  return `<div class="duel-bars">${fighter('hero','Du')}
    <button type="button" data-menu="pause" aria-label="Pause und Steuerung">Ⅱ</button>${fighter('rival','')}</div>
    <div class="duel-call" role="status" hidden></div>
    <div class="duel-tell" hidden><b></b><i></i></div>
    <div class="duel-live">
      <div class="duel-stick" aria-label="Bewegen"><span class="joystick-knob"></span></div>
      <div class="duel-key"><kbd>WASD</kbd> Bewegen</div>
      <div class="duel-tip"></div>
      <div class="duel-pad">${action('guard','Leertaste')}${action('dodge','Shift')}
        ${action('jab','J')}${action('kick','K')}${action('hook','L')}</div>
    </div>
    <div class="duel-sheet" hidden>
      <div><small></small><h2></h2><p></p>
      <button type="button" data-menu="resume">Weiterkämpfen</button>
      <button type="button" data-menu="restart">Neu starten</button>
      <button type="button" data-menu="exit">Aufgeben</button></div>
    </div>`;
}

export function mountDuel(ctx,challenge){
  const {root,app,canvas,sound}=ctx;
  const still=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const scene=createDuelScene(ctx,challenge.kind,still);
  const keys=new Set(),pointers=new Map(),listeners=new AbortController();
  let state=createDuel(challenge),mode='live',stickX=0,stickZ=0,until=0,tipUntil=0,blockUntil=0;
  root.innerHTML=markup();root.hidden=false;
  const find=selector=>root.querySelector(selector);
  const menu=name=>find('[data-menu="'+name+'"]');
  const controls=Array.from(root.querySelectorAll('[data-action]'));
  const call=find('.duel-call'),tell=find('.duel-tell'),tip=find('.duel-tip'),sheet=find('.duel-sheet');
  const set=(node,text)=>{if(node.textContent!==text)node.textContent=text;};
  const place=arena[challenge.kind],name=challenge.name||challenge.opponent?.name||'Gegner';
  set(find('.duel-rival b'),name);set(find('.duel-rival strong'),place);
  set(find('.duel-sheet small'),place+' · '+name);
  const resetStick=connectStick(find('.duel-stick'),(x,y)=>{stickX=x;stickZ=-y;});
  function listen(el,type,fn){el.addEventListener(type,fn,{signal:listeners.signal});}
  function device(touch){root.classList.toggle('duel-touch',touch);}
  function pressed(action){
    for(const value of pointers.values())if(value===action)return true;
    for(const key of keys)if(commands[key]===action)return true;
    return false;
  }
  function highlight(){
    for(const button of controls)button.classList.toggle('held',pressed(button.dataset.action));
  }
  function release(){
    keys.clear();pointers.clear();resetStick();highlight();state.queued=null;blockUntil=0;
  }
  function press(action){
    // A short touch can begin and end between two animation frames.
    if(action==='guard')blockUntil=state.time+.135;
    else queueDuel(state,action);
  }
  function audio(cue){if(ctx.enabled)sound?.play(cue);}
  function screen(next){
    mode=next;release();
    const live=mode==='live',done=mode==='done';
    app.autoRender=live;app.renderNextFrame=true;
    sheet.hidden=live;find('.duel-live').hidden=!live;menu('pause').hidden=!live;
    call.hidden=tell.hidden=true;
    if(live){canvas.focus({preventScroll:true});return;}
    set(find('.duel-sheet h2'),done?(state.outcome==='won'?'Gewonnen':'Geschlagen'):'Pause');
    set(find('.duel-sheet p'),done?
      (state.outcome==='won'?'Du hast dich durchgesetzt.':'Du gehst zu Boden.')+'  ·  '+(100-state.hero.hp)+' Schaden':
      'Faust, Faust, Tritt ergibt einen Drehkick. Der Haken bricht die Deckung. Block kurz vor dem Treffer öffnet ein Konterfenster.');
    menu('resume').hidden=done;
    menu('restart').hidden=done||state.hero.hp<100||state.rival.hp<state.rival.max;
    set(menu('exit'),done?'Weiter':'Aufgeben');
    (done?menu('exit'):menu('resume')).focus({preventScroll:true});
  }
  function pause(){
    if(mode!=='live')return;
    screen(state.outcome?'done':'paused');
  }
  function exit(){
    if(mode==='closed')return;
    mode='closed';release();listeners.abort();
    scene.destroy();root.replaceChildren();root.hidden=true;
    root.classList.remove('duel-touch');
    ctx.returnToCity(duelResult(state));
  }
  function notify(text,style='good',duration=.72){
    set(call,text);call.dataset.tone=style;until=state.time+duration;
  }
  function note(event){
    const {type,move,hero,damage,chain,broken,counter}=event;
    if(type==='tell'||type==='swing')audio('zip');
    if(type==='tired'){tipUntil=state.time+.65;return;}
    if(type==='miss'&&hero){notify('Näher ran','neutral',.4);return;}
    if(type==='dodge'||type==='parry'){
      audio('scope');notify(type==='dodge'?'Ausgewichen · Konter!':'Pariert · Konter!');return;
    }
    if(type==='block'){
      audio('strike');notify(hero?'Abgewehrt · Haken!':'Geblockt',hero?'neutral':'good',.48);return;
    }
    if(type!=='hit')return;
    audio(damage>=16?'hit':'strike');
    const prefix=counter?'Konter':broken?'Deckung gebrochen':techniques[move];
    notify((hero&&chain>1?chain+'× ':'')+prefix+'  −'+damage,hero?'good':'bad');
  }
  const gauges=['hero','rival'].map(id=>({id,hp:find('.duel-'+id+' span'),bar:find('.duel-'+id+' i')}));
  const power=find('.duel-hero em'),timer=find('.duel-tell i'),label=find('.duel-tell b');
  function draw(){
    scene.draw(state);
    for(const {id,hp,bar} of gauges){
      const a=state[id];set(hp,a.hp+' / '+a.max);
      bar.style.transform='scaleX('+a.hp/a.max+')';
    }
    power.style.transform='scaleX('+state.energy/100+')';
    const wind=warning(state);
    tell.hidden=!wind;
    if(wind){
      const hook=wind.move==='hook';
      const now=wind.left<(hook?.31:.18);
      tell.classList.toggle('now',now);
      set(label,techniques[wind.move]+' · '+(hook?'Ausweichen':now?'Parieren!':'Block'));
      timer.style.transform='scaleX('+wind.ratio+')';
    }
    call.hidden=!!wind||state.time>until||!until;
    const low=state.energy<10||state.time<tipUntil;
    set(tip,low?'Kraft sammeln':state.counter?'Konter! Jetzt zuschlagen':
      state.hero.chain===2?'Jetzt Tritt für Drehkick':state.rival.guard?'Haken bricht den Block':'Faust + Faust + Tritt');
    tip.classList.toggle('urgent',low||!!state.counter);
    if(state.outcome){
      find('.duel-live').hidden=true;
      if(state.fall>=1.14)screen('done');
    }
  }
  function update(dt){
    if(mode!=='live')return;
    if(document.hidden){pause();return;}
    const dir=(a,b)=>Number(keys.has(a)||keys.has(b));
    const events=advanceDuel(state,dt,{
      x:stickX+dir('d','arrowright')-dir('a','arrowleft'),
      z:stickZ+dir('s','arrowdown')-dir('w','arrowup'),guard:pressed('guard')||state.time<blockUntil
    });
    for(const event of events)note(event);
    draw();
  }
  listen(root,'pointerdown',e=>{if(e.pointerType==='touch'||e.pointerType==='pen')device(true);});
  listen(root,'contextmenu',e=>e.preventDefault());
  for(const button of controls){
    const action=button.dataset.action;
    listen(button,'pointerdown',e=>{
      if(mode!=='live'||e.button!==0)return;
      e.preventDefault();button.setPointerCapture(e.pointerId);pointers.set(e.pointerId,action);
      press(action);highlight();
    });
    for(const type of ['pointerup','pointercancel','lostpointercapture']){
      listen(button,type,e=>{pointers.delete(e.pointerId);highlight();});
    }
    listen(button,'click',e=>{if(!e.detail&&mode==='live')press(action);});
  }
  listen(menu('pause'),'click',pause);
  listen(menu('resume'),'click',()=>{if(mode==='paused')screen('live');});
  listen(menu('restart'),'click',()=>{
    if(mode!=='paused'||menu('restart').hidden)return;
    state=createDuel(challenge);until=tipUntil=0;screen('live');draw();
  });
  listen(menu('exit'),'click',exit);
  listen(window,'keydown',e=>{
    const key=e.key.toLowerCase();
    if(e.ctrlKey||e.metaKey||e.altKey)return;
    if(key==='escape'){
      e.preventDefault();
      if(!e.repeat){
        if(mode==='paused')screen('live');else pause();
      }
      return;
    }
    if(mode!=='live'||(!commands[key]&&!['a','s','w','d','arrowleft','arrowright','arrowup','arrowdown'].includes(key)))return;
    e.preventDefault();
    if(e.repeat||keys.has(key))return;
    device(false);keys.add(key);press(commands[key]);highlight();
  });
  listen(window,'keyup',e=>{if(keys.delete(e.key.toLowerCase()))highlight();});
  listen(window,'blur',pause);
  listen(document,'visibilitychange',()=>{if(document.hidden)pause();});
  device(ctx.touch);screen('live');draw();
  return {update,pause,exit,get playing(){return mode==='live';}};
}
