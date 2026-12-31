import {stepPicture,workIcon} from './shift-art.mjs';
import {assignmentOf,missingGear} from './summit.mjs';
import {professionGoal,workRoute} from './profession.mjs';
import {standing,trustScore} from './social-credit.mjs';
import {board} from './title-pixels.mjs';

// Instant prints from Kira's dossier. Use the same purple lapels, gold
// tie and hair as the balcony figure, and the white bolt from the shack.
export function ridgePrint(subject){
  const {image,rect:r,line:l,poly:p,disk:d}=board(44,41);
  const ink='#181d35',gold='#ffc340',cream='#fff4dc',wood='#824737';
  image.className='instant-print';
  image.setAttribute('aria-hidden','true');
  r(cream,0,0,44,41);
  r('#db9371',2,2,40,34);
  d('#ffdf97',34,10,6);
  p('#886182',2,16,9,9,23,19,32,12,42,21,42,34,2,34);
  if(subject==='viktor'){
    r('#28263d',2,22,40,14);
    r('#593859',3,23,38,13);
    for(let i=4;i<43;i+=6)r('#ffd088',i,24,2,6);
    r(ink,14,6,16,16);r(ink,12,10,20,10);
    r('#764436',14,10,16,12);r('#ae6250',15,10,12,12);
    r('#bd7258',13,16,2,3);r('#8c513b',29,16,2,3);
    r('#de9345',13,7,18,5);r('#de9345',13,10,3,5);r('#c37c3c',28,9,3,6);
    r('#ffbf59',16,5,12,5);r('#ffbf59',13,8,12,4);
    r('#ffe797',17,6,8);r('#fff4c9',15,8,5);
    for(const x of [16,24]){
      r(ink,x,13,4);r(cream,x,15,4,3);r(ink,x+2,15,2,3);
    }
    r('#68313b',20,20,5);r('#774339',21,17,2,2);
    r(ink,12,23,20,13);r(ink,9,26,26,10);
    r('#514266',10,27,24,9);r('#514266',13,24,18,11);
    p(cream,17,23,27,23,22,35);
    for(const side of [-1,1])p('#73618a',22+side*6,23,22+side*9,27,22+side*2,34);
    r(gold,20,25,4,3);r(gold,21,28,2,7);r('#ffea8e',22,28,1,6);
    r(cream,28,30,4);
    r(ink,4,31,5,5);r('#cedee1',5,30,3,3);r('#ae3340',5,32,3,2);r('#cedee1',6,34,1,2);
  }else{
    p('#394656',2,25,13,14,19,18,33,12,42,19,42,33,2,33);
    r('#346864',2,29,40,7);
    for(const x of [6,36,39]){
      r(ink,x,15,1,18);
      for(let i=0;i<3;i++)p('#213446',x,9+i*4,Math.max(2,x-3-i),17+i*4,Math.min(41,x+3+i),17+i*4);
    }
    r(wood,9,20,26,13);r(ink,12,20,20,13);
    p(ink,5,21,22,8,39,21);
    p('#ca473a',5,19,22,7,39,19);
    l('#ff9c53',5,19,22,7,39,19);
    r('#c54c35',18,16,9,7);l(cream,24,15,21,19,24,19,21,22);
    r('#bb7950',12,28,8,2);r('#365569',14,24,6,4);r('#90f6be',15,25,4,1);
    for(const x of [10,32])r(gold,x,22,2,3);
    p('#bd9067',19,31,25,31,32,35,14,35);
  }
  r('#7a5847',7,38,15);r('#ad8570',23,38,9);
  return image;
}

const get=id=>document.getElementById(id);
// A tank lock and spotlight sweep can start a few frames apart. Neither may
// hide the other's remaining reaction window. Switch the text in place.
export function searchWarning(s){
  if(!s.stars||s.interior||s.police.hidden||s.police.released||s.emergency||s.jail||s.arrest||s.detained)return '';
  const beam=s.police.light?.lit&&!s.police.light.spotted,scan=s.police.armour?.lock>0;
  return beam?(scan?'both':'beam'):scan?'scan':'';
}
// Give the first use of a control a direct path to its permanent position.
// Only the temporary prompt moves. The actual action never leaves its dock.
export function nightGuide(s){
  const hud=get('hud'), prompt=document.createElement('button');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  prompt.type='button';
  prompt.id='night-tip';
  prompt.hidden=true;
  hud.append(prompt);
  let animation,lockedUntil=0,job='',kind='';
  let warning='',beamMeter,scanMeter;
  const trust=get('social-credits');
  let social=-1,lastLife=null;
  function updateTrust(){
    const score=trustScore(s);
    if(score===social&&lastLife===s.life)return;
    const diff=score-social;
    trust.querySelector('b').textContent=String(score);
    trust.dataset.mood=score<35?'wary':score>=60?'known':'ordinary';
    trust.title='Social Credits · '+standing(s)+' · '+score+' / 100';
    trust.setAttribute('aria-label',trust.title);
    if(lastLife===s.life&&!reduced.matches&&trust.animate){
      trust.animate([{transform:'scale(1)'},{transform:'scale(1.2)',color:diff>0?'#a0ffb6':'#ff8382'},
        {transform:'scale(1)'}],{duration:920,easing:'ease-out'});
    }
    social=score;
    lastLife=s.life;
  }
  function clear(){
    animation?.cancel();
    animation=null;
    prompt.hidden=true;
    prompt.onclick=null;
    warning='';
    kind='';
  }
  function bar(name,caption){
    const row=document.createElement('span'),label=document.createElement('span');
    const rail=document.createElement('i'),fill=document.createElement('i'),value=document.createElement('strong');
    row.className='alarm-level '+name;
    label.textContent=caption;
    rail.setAttribute('aria-hidden','true');
    rail.append(fill);
    row.append(label,rail,value);
    let last=-1;
    return {row,paint(f){
      const pct=Math.max(0,Math.min(100,Math.floor(f*100)));
      if(last===pct)return;
      last=pct;
      fill.style.transform='scaleX('+pct/100+')';
      value.textContent=pct+' %';
    }};
  }
  function warn(code){
    const beam=code!=='scan',scan=code!=='beam';
    if(warning!==code){
      if(!warning){
        clear();
        beamMeter=bar('beam','Licht');
        scanMeter=bar('scan','Panzer');
        const detail=document.createElement('span');
        detail.className='alarm-bars';
        detail.append(document.createElement('small'),document.createElement('b'),beamMeter.row,scanMeter.row);
        prompt.replaceChildren(workIcon('guard'),detail);
        prompt.classList.remove('dossier');
        prompt.disabled=true;
        prompt.hidden=false;
      }
      const detail=prompt.lastElementChild;
      detail.firstElementChild.textContent=beam?'BEI 100 % WIRST DU GEORTET':s.inCar?'ANTRIEB IN GEFAHR':'PANZER SUCHT DICH';
      detail.children[1].textContent=beam?'Raus aus dem Licht!':'Geh in Deckung!';
      beamMeter.row.hidden=!beam;
      scanMeter.row.hidden=!scan;
      prompt.dataset.hint=kind=beam?'beam':'scan';
      warning=code;
    }
    if(beam)beamMeter.paint(s.police.light.exposure);
    if(scan)scanMeter.paint(s.police.armour.lock);
  }
  function announce(id,picture,caption,label,target,duration=2800){
    clear();
    const details=document.createElement('span'), title=document.createElement('b'),text=document.createElement('small');
    title.textContent=label;
    text.textContent=caption;
    details.append(text,title);
    const print=picture==='viktor'||picture==='ridge';
    prompt.replaceChildren(print?ridgePrint(picture):workIcon(picture),details);
    prompt.classList.toggle('dossier',print);
    prompt.dataset.hint=kind=id;
    prompt.hidden=false;
    prompt.disabled=!target;
    if(target)prompt.onclick=()=>{clear();target.click();};
    lockedUntil=s.time+duration/1000;
    if(!prompt.animate||reduced.matches)return;
    const frames=[{opacity:0,transform:'scale(.84)'},{opacity:1,transform:'none',offset:.14},{opacity:1,transform:'none',offset:.71}];
    if(id==='inventory'&&target){
      const dst=target.getBoundingClientRect(), src=prompt.getBoundingClientRect();
      frames.push({opacity:.5,transform:'translate('+(dst.left+dst.width*.5-src.left-src.width*.5)+'px,'+
        (dst.top+dst.height*.5-src.top-src.height*.5)+'px) scale(.26)'});
    }else frames.push({opacity:0,transform:'translateY(-20px)'});
    animation=prompt.animate(frames,{duration,easing:'ease-in-out'});
    animation.onfinish=clear;
  }
  function update(next,running){
    updateTrust();
    if(!running||s.storyClip||s.arrest||s.defeat||s.handsetOpen||s.film.talking||s.film.keypad){
      if(kind)clear();
      return;
    }
    const danger=searchWarning(s);
    if(danger){warn(danger);return;}
    if(kind&&(warning||s.time>=lockedUntil||kind==='inventory'&&s.film.scene!=='bag'))clear();
    if(s.film.scene==='bag'&&!s.film.bagHint&&next?.id==='film:bag'){
      s.film.bagHint=true;
      s.saveDue=true;
      announce('inventory','bag','PISTOLE AUSRÜSTEN','Inventar öffnen',get('interact'),2630);
    }
    const p=s.profession;
    if(!p?.active){job='';return;}
    const special=assignmentOf(s);
    const signature=p.role+'-'+(p.storm||p.slot)+'-'+p.stage+missingGear(s,special,p.stage);
    if(job===signature||kind||s.jail||s.film.scene==='raid')return;
    const goal=professionGoal(s);
    if(!goal)return;
    job=signature;
    // Use the same next action as the phone and HUD, even when e.g. a
    // courier needs the computer instead of another pizza.
    if(special?.art==='skyline'&&!goal.supply&&p.stage){
      const portrait=p.stage===1;
      announce('job',portrait?'viktor':'ridge',portrait?'VIKTOR GLANZ · BALKON':'SÜDKOPF · UNTERSTAND',
        portrait?'Erst die Wachen, dann die goldene Krawatte':'Zum roten Dach',get('work-trail').hidden?null:get('work-trail'),portrait?4800:3550);
      return;
    }
    const symbol=goal.supply?'talk':stepPicture(workRoute(s).steps[p.stage]);
    announce('job',symbol,p.stage?'NÄCHSTER HALT':'AUFTRAG ANGENOMMEN',goal.name||goal.label,get('work-trail').hidden?null:get('work-trail'));
  }
  return {update,clear};
}
