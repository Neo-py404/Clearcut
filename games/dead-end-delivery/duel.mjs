import {connectStick} from '../shared/touch-stick.mjs';
import {advanceDuel,createDuel,duelFocus,duelPace,duelResult,gripCue,queueDuel,warning} from './duel-core.mjs';
import {createDuelScene} from './duel-scene.mjs';
import {streetHealthAfter} from './street-duels.mjs';
import {workIcon} from './shift-art.mjs';

const attacks={jab:'Faust',hook:'Haken',kick:'Tritt',dodge:'Ausweichen',guard:'Block'};
const commands={j:'jab',k:'kick',l:'hook',' ':'guard',shift:'dodge',e:'grip'};
const techniques={jab:'Gerade',cross:'Rechte',kick:'Tritt',sweep:'Drehkick',hook:'Aufwärtshaken'};
const arena={street:'Westkai · Strasse',prison:'Zellenhof',police:'Polizeisperre'};
const icons={jab:'glove',kick:'shoe',hook:'glove',dodge:'run',guard:'guard',grip:'glove'};
function moveIcon(action){
  const icon=workIcon(icons[action]);
  icon.classList.add('move-'+action);
  return icon;
}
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
      <div class="duel-tip" role="status"></div>
      <div class="duel-combo" aria-label="Drehkick mit Faust, Faust, Tritt"></div>
      <button class="duel-grip" type="button" data-action="grip" hidden>
        <kbd>E</kbd><b aria-live="polite">Zugreifen</b><i></i></button>
      <div class="duel-pad">${action('guard','Leertaste')}${action('dodge','Shift')}
        ${action('jab','J')}${action('kick','K')}${action('hook','L')}</div>
    </div>
    <div class="duel-sheet" hidden>
      <div><small></small><h2></h2><p></p><strong class="duel-life" hidden></strong>
      <button type="button" data-menu="resume">Weiterkämpfen</button>
      <button type="button" data-menu="restart">Neu starten</button>
      <button type="button" data-menu="exit">Aufgeben</button></div>
    </div>`;
}

export function mountDuel(ctx,challenge){
  const {root,app,canvas,sound}=ctx;
  const still=!!ctx.profile?.stillCuts||matchMedia('(prefers-reduced-motion: reduce)').matches;
  const options={...challenge,rating:ctx.profile?.rating};
  const scene=createDuelScene(ctx,challenge,still);
  const keys=new Set(),pointers=new Map(),listeners=new AbortController();
  let state=createDuel(options),mode='live',stickX=0,stickZ=0,until=0,tipUntil=0,blockUntil=0;
  root.innerHTML=markup();root.hidden=false;
  const find=selector=>root.querySelector(selector);
  const menu=name=>find('[data-menu="'+name+'"]');
  const controls=Array.from(root.querySelectorAll('[data-action]'));
  const call=find('.duel-call'),tell=find('.duel-tell'),tip=find('.duel-tip'),sheet=find('.duel-sheet');
  const combo=find('.duel-combo');
  const comboKeys=['jab','jab','kick'].map(action=>{
    const step=document.createElement('span');
    step.append(moveIcon(action),attacks[action]);
    combo.append(step);
    return step;
  });
  for(const button of controls)button.prepend(moveIcon(button.dataset.action));
  const dodgeButton=find('[data-action="dodge"]');
  const grip=find('.duel-grip'),gripBar=find('.duel-grip i'),gripText=find('.duel-grip b');
  const set=(node,text)=>{if(node.textContent!==text)node.textContent=text;};
  const place=scene.place||arena[challenge.kind],name=challenge.name||challenge.opponent?.name||'Gegner';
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
    if(action==='guard')blockUntil=state.time+Math.max(.24,(warning(state)?.left??0)+.045);
    else queueDuel(state,action);
  }
  function audio(cue){if(ctx.enabled)sound?.play(cue);}
  function screen(next){
    mode=next;release();
    const live=mode==='live',done=mode==='done',street=challenge.kind==='street';
    app.autoRender=live;app.renderNextFrame=true;
    sheet.hidden=live;find('.duel-live').hidden=!live;menu('pause').hidden=!live;
    find('.duel-bars').hidden=done&&street;
    call.hidden=tell.hidden=true;
    if(live){canvas.focus({preventScroll:true});return;}
    set(find('.duel-sheet h2'),done?(state.outcome==='won'?'Gewonnen':'Geschlagen'):'Pause');
    const life=find('.duel-life');
    life.hidden=!done||!street;
    if(done){
      const {won,damage}=duelResult(state);
      if(street){
        set(find('.duel-sheet p'),name+(won?' gibt dir die Geldbörse.':' ruft die Polizei.'));
        const before=ctx.profile.health,after=Math.ceil(streetHealthAfter(before,damage));
        const lost=Math.ceil(before)-after;
        life.classList.toggle('hurt',lost>0);
        set(life,'♥ '+after+' / 100  ·  '+(lost?'−'+lost+' Leben':'Kein Schaden'));
      }else{
        set(find('.duel-sheet p'),(won?'Du hast dich durchgesetzt.':'Du gehst zu Boden.')+'  ·  '+damage+' Schaden');
      }
    }else{
      set(find('.duel-sheet p'),state.closeCounter?
        'Weiche aus oder blocke kurz vor dem Treffer. Greif zu und drücke bei Grün erneut. Ausweichen löst den Griff.':
        'Rote Warnung? Weiche aus und kontere in Zeitlupe. Ein Haken bricht die Deckung. Faust, Faust, Tritt ergibt einen Drehkick.');
    }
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
    root.classList.remove('duel-focus');
    const result=duelResult(state);
    if(challenge.kind==='police'&&result.won)result.fall=scene.streetPosition(state.rival);
    scene.destroy();root.replaceChildren();root.hidden=true;
    root.classList.remove('duel-touch');
    ctx.returnToCity(result);
  }
  function notify(text,style='good',duration=.72){
    set(call,text);call.dataset.tone=style;until=state.time+duration;
  }
  function note(event){
    const {type,move,hero,damage,chain,broken,counter}=event;
    if(type==='tell'||type==='swing')audio('zip');
    if(type==='focus'){audio('scope');return;}
    if(type==='grab'){audio('zip');notify('Bei Grün drücken','neutral',1.21);return;}
    if(type==='release'){audio('zip');notify(event.escaped?'Losgelassen':'Griff verloren','neutral');return;}
    if(type==='tired'){tipUntil=state.time+.65;return;}
    if(type==='miss'&&hero){notify('Näher ran','neutral',.4);return;}
    if(type==='dodge'||type==='parry'){
      if(type==='parry')audio('scope');
      notify(type==='dodge'?'Ausgewichen · Konter!':'Pariert · Konter!');return;
    }
    if(type==='block'){
      audio('strike');notify(hero?'Abgewehrt · Haken!':'Geblockt',hero?'neutral':'good',.48);return;
    }
    if(type!=='hit')return;
    audio(damage>=16?'hit':'strike');
    const prefix=move==='grip'?(state.finisher?'Schlussgriff':'Armhebel'):counter?'Konter':broken?'Deckung gebrochen':techniques[move];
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
    const focused=duelFocus(state)>0;
    const cue=gripCue(state);
    grip.hidden=!cue;
    if(cue){
      grip.dataset.phase=cue.phase;
      set(gripText,cue.phase==='open'?'Zugreifen':cue.phase==='hold'?'Warten …':cue.finish?'Finish!':'Kontern!');
      gripBar.style.transform='scaleX('+cue.fill+')';
    }
    root.classList.toggle('duel-focus',focused);
    const dodgeNow=!!wind&&(state.level.tempo>=1||wind.left<=.32);
    dodgeButton.classList.toggle('ready',dodgeNow&&!focused&&state.energy>=15);
    tell.hidden=!wind;
    if(wind){
      tell.classList.toggle('now',dodgeNow&&!focused);
      set(label,focused?'Zeitlupe':techniques[wind.move]+(dodgeNow?' · Ausweichen!':' · Warte …'));
      timer.style.transform='scaleX('+wind.ratio+')';
    }
    call.hidden=!!wind||cue?.phase==='strike'||state.time>until||!until;
    const low=state.energy<10||state.time<tipUntil;
    const hint=low?'Kraft sammeln':state.counter?'Jetzt zuschlagen!':
      state.rival.guard&&state.hero.chain!==2?'Haken bricht den Block':'';
    set(tip,hint);
    tip.hidden=!hint||!!cue;
    combo.hidden=!!hint||!!wind||!!cue;
    const chain=Math.min(2,state.hero.chain);
    for(let i=0;i<comboKeys.length;i++)comboKeys[i].classList.toggle('done',i<chain);
    for(const button of controls){
      const action=button.dataset.action;
      const suggested=state.counter?action==='hook':chain===2?action==='kick':state.rival.guard&&action==='hook';
      button.classList.toggle('next',!wind&&!cue&&!!suggested&&!low);
    }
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
    const events=advanceDuel(state,Math.min(dt,.1)*duelPace(state),{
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
    state=createDuel(options);until=tipUntil=0;screen('live');draw();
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
