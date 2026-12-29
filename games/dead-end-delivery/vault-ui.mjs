import {renderSpeech} from './speech-text.mjs';
import {gearArt} from './gear-art.mjs';
import {portrait} from './voice-stage.mjs';
import {enterVaultCode,tellerReply,startFuse,canLeaveCharge,leaveCharge,useKeycard,packingTime} from './campaign.mjs';

// Local prompts never stop the player. Moving away closes a conversation or pad.
export function createVaultUI({state:s,done,save,refresh,speak,stopVoice,voiceLevel}) {
  const hud=document.getElementById('hud');
  function node(type,parent,content='') {
    const el=document.createElement(type);
    el.textContent=content;
    parent.append(el);
    return el;
  }
  const finish=()=>{ if(done) done(); else { save(); refresh(); } };
  function button(parent,text,run) {
    const b=node('button',parent,text);
    b.type='button';
    b.addEventListener('click',run);
    return b;
  }
  function panel(id) {
    const el=node('section',hud);
    el.id=id;
    el.className='vault-prompt';
    el.hidden=true;
    return el;
  }
  const talk=panel('teller');
  talk.setAttribute('role','dialog');
  talk.setAttribute('aria-labelledby','teller-name');
  const header=node('div',talk);
  header.className='vault-speaker';
  const face=node('canvas',header);
  face.setAttribute('aria-hidden','true');
  face.width=112;
  face.height=64;
  const speaker=node('b',header);
  let drawFace,portraitTime=-1;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  speaker.id='teller-name';
  const answer=node('div',talk);
  answer.setAttribute('aria-live','polite');
  answer.setAttribute('aria-atomic','true');
  const options=node('div',talk);
  options.className='vault-options';
  let talkSignature='';
  function renderChoices(f) {
    const signature=f.scene+'|'+f.reply+'|'+!!f.code;
    if(signature===talkSignature) return;
    const greeting=!talkSignature;
    talkSignature=signature;
    const garage=f.scene==='hideout',ward=f.scene==='ward',told=f.scene==='till',packing=f.scene==='promise';
    face.hidden=!ward;
    if(ward&&!drawFace)drawFace=portrait(face,2,'vera');
    speaker.textContent=ward?'Vera · Hausverwaltung':packing?'Kira · Nachricht':garage?'Kira & Tobi · Werkstatt':'Juri · Schalter 2';
    renderSpeech(answer,f.reply || (packing?'Milo, pack was ein. Im Rucksack ist noch Platz für eins. Wenn du nicht weiterweisst, komm in die Werkstatt West.':
      ward?'Milo? Na endlich. Es geht um deine Wohnung.':garage?f.lostBag?
        (f.workStep===4?'Die Bühne läuft wieder. Soll ich etwas für deine Miete zurücklegen?':'Die Tasche ist weg. Willst du dir hier etwas verdienen?'):'Hast du die Tasche dabei?':
      told?'Was gibt es noch?':'Bitte bleib ruhig. Was willst du?'));
    if(f.reply?.startsWith('Der Code ist ') && f.code){
      answer.textContent='Der Code ist ';
      node('strong',answer,f.code.split('').join(' ')).className='vault-code';
      answer.append('. Bitte lass die anderen gehen.');
    }
    const tobi=garage&&f.reply?.startsWith('Handy');
    if(greeting||f.reply)speak?.(answer.textContent,ward?'Vera':packing||garage?tobi?'Tobi':'Kira':'Juri',
      ward?'landlord':packing||garage?tobi?'tobi-garage':'kira-garage':'banker');
    else stopVoice?.();
    const keepFocus=options.contains(document.activeElement);
    options.replaceChildren();
    function choice(id,label,primary=false) {
      const b=button(options,label,()=>{if(b.isConnected && tellerReply(s,id))finish();});
      b.dataset.reply=id;
      if(primary)b.className='vault-primary';
    }
    if(f.reply) {
      if(f.scene==='counter' && f.code) choice('aside','Bitte geh zur Seite',true);
      choice('back','Weitere Frage');
    } else if(packing) {
      choice('water','Wasser mitnehmen');
      choice('meal','Sandwich einpacken');
    } else if(ward) {
      choice('ask','Wie viel fehlt noch?');
      choice('loan','Kann ich später zahlen?');
      choice('promise','Morgen hast du das Geld.');
    } else if(garage) {
      if(f.lostBag&&!f.workStep)choice('work','Nachtschicht · +$90',true);
      choice('ask','Tobi, wie übe ich Fahren?');
      choice('loan','Was ist mit der Miete?');
      choice('recap','Wie lief es in der Bank?');
      choice('code',!s.money?'Ohne Geld zum Lager':'Geld an Kira übergeben',!f.lostBag||!!f.workStep);
    } else {
      if(!told) {
        choice('ask','Wie geht es dir?');
        choice('loan','Noch eine Chance auf Kredit?');
      }
      choice('code',f.code?'Wie war der Code?':'Sag mir den Tresorcode',true);
      if(!told && f.code) choice('aside','Bitte geh zur Seite');
      if(!told) choice('shove','Juri beiseiteschieben');
    }
    if(ward)choice(f.reply?'exit':'code','Auflegen und Mahnung prüfen',true);
    else {
      choice('exit',packing?'Zurück zum Rucksack':'Gespräch beenden');
      options.lastElementChild.className='vault-close';
    }
    talk.scrollTop=0;
    if(keepFocus)options.firstElementChild.focus({preventScroll:true});
  }
  const pad=panel('vault-pad');
  pad.setAttribute('role','dialog');
  pad.setAttribute('aria-labelledby','vault-pad-title');
  pad.tabIndex=-1;
  const title=node('b',pad);
  title.id='vault-pad-title';
  const display=node('output',pad);
  display.setAttribute('aria-live','polite');
  display.setAttribute('aria-atomic','true');
  display.setAttribute('aria-label','Codeeingabe');
  const keys=node('div',pad);
  keys.className='vault-keys';
  let input='';
  function digit(key) {
    if (!s.film.keypad) return;
    if(key==='Escape') {input='';s.film.keypad=false; update(); refresh?.(); return;}
    if(keys.hidden) return;
    if(key==='Backspace') input=input.slice(0,-1);
    else if(key==='Enter') {
      if(enterVaultCode(s,input)) {finish();return;}
      display.textContent=input.length===4?'Falscher Code':'Vier Zahlen nötig';
      if(input.length===4) input='';
      return;
    } else if(input.length<4 && /^[0-9]$/.test(key)) input+=key;
    display.textContent=input.padEnd(4,'–').split('').join('   ');
  }
  const hint=node('small',pad);
  const card=button(pad,'Dienstkarte einsetzen',()=>{if(useKeycard(s))finish();});
  card.className='vault-primary';
  for(const key of ['1','2','3','4','5','6','7','8','9','Backspace','0','Enter']) {
    const b=button(keys,key==='Backspace'?'⌫':key==='Enter'?'OK':key,()=>digit(key));
    if(key==='Backspace') b.setAttribute('aria-label','Ziffer löschen');
  }
  const charge=button(pad,'Granate legen · 5 s',()=>{
    if(!s.film.keypad) return;
    if(!charge.dataset.confirm) {
      charge.dataset.confirm='yes';
      charge.textContent='Jetzt Granate legen';
      title.textContent='Tresor sprengen?';
      display.textContent='5 s · 3 Sterne';
      hint.textContent='Milo legt die Granate. Lauf danach sofort zurück zum Eingang!';
      keys.hidden=true;
      card.hidden=true;
      pad.classList.add('ready');
    } else if(startFuse(s)) finish();
  });
  charge.className='vault-charge';
  button(pad,'Schliessen',()=>digit('Escape'));
  // Reuse the hint's reserved area, leaving subtitles and hands unobstructed.
  const guide=document.getElementById('lesson');
  const packing=document.createElement('div');
  guide.append(packing);
  packing.id='vault-packing';
  packing.hidden=true;
  const packingRow=node('div',packing);
  packingRow.className='vault-goods';
  const parcels=['cash','cash','bag'].map(id=>{
    const slot=node('span',packingRow);
    slot.setAttribute('aria-hidden','true');
    slot.append(gearArt(id));
    return slot;
  });
  const packingLabel=node('b',packingRow);
  const packingProgress=node('progress',packing);
  packingProgress.setAttribute('aria-label','Beute einpacken');
  packingProgress.max=packingTime;
  // Separate from E and the route buttons. Repeating a pickup or leaving
  // through a door must not choose the loud route by accident.
  let confirmUntil=0;
  const spare=button(hud,'',()=>{
    if(hud.inert||!canLeaveCharge(s)||spare.hidden)return;
    if(confirmUntil>s.time){
      if(leaveCharge(s)){
        confirmUntil=0;
        spare.hidden=true;
        finish();
      }
    }else{
      confirmUntil=s.time+4;
      update();
    }
  });
  spare.id='escape-charge';
  spare.hidden=true;
  spare.setAttribute('aria-keyshortcuts','K');
  const actionText=node('strong',spare);
  node('small',spare,'Optional · 3 Sterne');
  const timer=node('div',guide.parentElement);
  timer.id='vault-clock';
  timer.setAttribute('role','timer');
  timer.hidden=true;
  const driving=node('div',guide.parentElement);
  driving.id='ride-lesson';
  driving.hidden=true;
  function update() {
    const f=s.film;
    packing.hidden=f.scene!=='vault'||!Number.isFinite(f.collectingAt);
    guide.classList.toggle('packing',!packing.hidden);
    if(!packing.hidden){
      const label=(f.bundles===2?'Tasche':'Bündel')+' '+(f.bundles+1)+'/3';
      if(packingLabel.textContent!==label){
        packingLabel.textContent=label;
        packingProgress.setAttribute('aria-label',label+' einpacken');
        parcels.forEach((slot,i)=>{
          slot.dataset.step=i<f.bundles?'packed':i===f.bundles?'lifting':'next';
        });
      }
      packingProgress.value=s.time-f.collectingAt;
    }
    spare.hidden=!canLeaveCharge(s)||s.aiming||s.handsetOpen;
    if(spare.hidden)confirmUntil=0;
    else {
      const confirm=confirmUntil>s.time;
      const text=confirm?'Jetzt legen und laufen':'Granate legen · 5 s';
      if(actionText.textContent!==text)actionText.textContent=text;
      spare.classList.toggle('confirm',confirm);
    }
    talk.hidden=!f.talking;
    if(!talk.hidden) {
      renderChoices(f);
      if(!face.hidden&&!reduced.matches&&Math.abs(s.time-portraitTime)>.06){
        drawFace(voiceLevel?.()||0,s.time*1000);
        portraitTime=s.time;
      }
    }
    else if(talkSignature){talkSignature='';stopVoice?.();}
    const opening=f.keypad && pad.hidden;
    const closing=!f.keypad && !pad.hidden;
    if(opening) {
      const locked=f.juriDown&&!f.code;
      pad.classList.remove('ready');
      title.textContent=locked?'Tresor · Zugang':'Tresor · Vierstelliger Code';
      hint.textContent=f.keycard?'Dienstkarte am Leser verwenden.':locked?
        'Juris Dienstkarte liegt am Schalter. Hol sie oder wähle die Granate.':f.juriDown?
        'Du hast den Code von Juri. Als Alternative bleibt die Granate.':'Code vergessen? Schliesse das Feld und frag Juri neben der Tür.';
      charge.textContent='Granate legen · 5 s';
      delete charge.dataset.confirm;
      keys.hidden=locked;
      card.hidden=!f.keycard;
      input='';
      if(locked)display.textContent=f.keycard?'Karte bereit':'Kein Code';
      else digit('Backspace');
    }
    pad.hidden=!f.keypad;
    if(opening)pad.focus({preventScroll:true});
    if(closing) {
      input='';
      display.textContent='';
      const action=document.getElementById('interact');
      if(action && !action.hidden)action.focus({preventScroll:true});
    }
    const fleeing=f.scene==='shelter';
    const fuse=f.scene==='fuse';
    const retreat=f.retreatAt>s.time;
    const deadline=fleeing?f.hideBy:fuse?f.since+5:retreat?f.retreatAt:f.dispatchAt;
    const remaining=Math.max(0,Math.ceil(deadline-s.time));
    timer.hidden=!deadline || !!s.jail || !!s.arrest || !!s.defeat || !['fuse','vault','return','leave','service','evade','shelter'].includes(f.scene)
      || (!remaining && f.scene==='evade');
    if(!timer.hidden) {
      const clock=Math.floor(remaining/60)+':'+String(remaining%60).padStart(2,'0');
      const text=retreat?'Granate · '+clock+(f.scene==='leave'?' · Weg vom Tresor!':''):
        fuse?'Zum Eingang! · '+clock:fleeing?'Zum Kanalhof · '+clock:
        remaining?'Polizei startet in '+clock:'Polizei alarmiert';
      if(timer.textContent!==text) timer.textContent=text;
      timer.classList.toggle('urgent',remaining<10);
      const urgentPatrol=!fuse&&!retreat&&!fleeing&&remaining>0&&remaining<=5;
      timer.classList.toggle('intro',!urgentPatrol&&(fuse||f.scene==='vault'&&!Number.isFinite(f.collectingAt)&&!f.bundles||fleeing)&&s.time-f.since<2.2);
      timer.classList.toggle('last-call',urgentPatrol);
    }
    driving.hidden=!!(!f.lesson || s.interior || s.stars || s.journal.waypoint || s.activities.active || s.careers.active ||
      s.journeys.active || s.coast?.active || s.pizzaTarget || s.courierTarget || s.trialIndex!==null);
    if(!driving.hidden) {
      const text=!s.inCar?'Nach Hause · Folge der Markierung oder ruf ein Taxi':
        f.lesson==='stop'?'Am Ziel bremsen · Im Stand aussteigen':'Vorwärts beschleunigen · Links und rechts lenken';
      if(driving.textContent!==text) driving.textContent=text;
    }
  }
  function handleKey(event) {
    if(hud.hidden || hud.inert || document.getElementById('menu')?.open || event.altKey || event.metaKey || event.ctrlKey) return;
    if(!spare.hidden&&(event.key.toLowerCase()==='k'||(confirmUntil>s.time&&event.key==='Escape'))){
      event.preventDefault();
      event.stopImmediatePropagation();
      if(event.key==='Escape'){confirmUntil=0;update();}
      else if(!event.repeat)spare.click();
    }else if(!pad.hidden && event.key==='Tab'){
      const controls=[...pad.querySelectorAll('button')].filter(b=>!b.closest('[hidden]') && !b.disabled);
      const i=controls.indexOf(document.activeElement);
      const next=event.shiftKey?(i<=0?controls.length-1:i-1):(i+1)%controls.length;
      event.preventDefault();
      event.stopImmediatePropagation();
      controls[next]?.focus();
    }else if(!pad.hidden && /^(?:[0-9]|Enter|Backspace|Escape)$/.test(event.key)) {
      event.preventDefault();
      event.stopImmediatePropagation();
      if(event.repeat)return;
      if(event.key==='Enter' && pad.contains(event.target) && event.target.matches('button:focus-visible'))event.target.click();
      else {
        pad.focus({preventScroll:true});
        digit(event.key);
      }
    } else if(!talk.hidden && /^(?:[1-6]|Escape)$/.test(event.key)) {
      event.preventDefault();
      event.stopImmediatePropagation();
      if(!event.repeat) (event.key==='Escape'?options.lastElementChild:options.children[Number(event.key)-1])?.click();
    }
  }
  window.addEventListener('keydown',handleKey,true);
  return {update};
}
