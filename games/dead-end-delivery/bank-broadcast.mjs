import { branches,branchCalls,currentBranch,nextBranch,branchStart,branchCancel,branchReward,
  openSignal,stepSignal,pressSignal,bellNote,rollTarget,rollPosition,rollRoom } from './bank-branches.mjs';

const badges=['▥','♩','▦'];
const hints=['In Gold stoppen','Reihenfolge merken','Alle Fenster an'];
const notes=['▲','◆','●','■'];
const instructions=[
  'Stopp die Rolle dreimal im goldenen Feld.',
  'Merke dir die Töne. Spiel erst drei, dann vier nach.',
  'Jeder Druck schaltet auch direkte Nachbarn um.'
];
const flags=['STOPP','ECHO','LICHT'];
const target=s=>branchCalls[s.branches?.done??0];
const theme=(el,i)=>{
  el.dataset.branch=branches[i].key;
  return el;
};

export function offerBranch(t,story){
  const {state:s,body,node,button,changed,close,message}=t;
  const i=branchCalls.findIndex(b=>b.id===story.id);
  if(i<0)return;
  const b=branches[i],card=theme(node('div',null,'branch-ticket'),i);
  card.append(node('strong',badges[i]+'  '+b.name),node('span',b.district+' · '+(i+1)+'/3'));
  const chain=node('div',null,'branch-chain');
  for(const [symbol,text] of [[badges[i],hints[i]],['▣','Tasche'],['⚑','Abgabe']]){
    const tile=node('span');
    tile.append(node('b',symbol),node('small',text));
    chain.append(tile);
  }
  card.append(chain);
  if(nextBranch(s)===story.id){
    const take=button('Annehmen · $'+b.base,()=>{
      if(!branchStart(s,story.id)){message('Beende zuerst den laufenden Auftrag.');return;}
      changed();close();
    },'flag','gold');
    take.dataset.accept=story.id;
    card.append(take,node('small','Fehlerfrei · +$'+b.bonus+' und kein Alarm'));
  }else if(s.branches?.phase&&currentBranch(s)===b)branchControls(t,card);
  else card.append(node('span','Erst den laufenden Auftrag beenden.'));
  body.append(card,button('Auflegen',close));
}

function branchControls(t,card){
  const {state:s,button,changed,panel,routeButton,objective,node}=t;
  const g=objective(),b=currentBranch(s);
  if(g?.branch===b.key){
    if(g.inside)card.append(button('Zum Ziel',t.close,'pin','gold'));
    else card.append(routeButton(g,'Route · '+g.label));
  }else card.append(node('small','Pausiert bis zum Ende des laufenden Einsatzes.'));
  const cancel=button('Auftrag zurückgeben',()=>{
    if(!cancel.dataset.again){
      cancel.dataset.again='1';
      cancel.textContent='Wirklich zurückgeben?';
      return;
    }
    branchCancel(s);changed();panel('calls');
  });
  card.append(cancel);
}

export function showBranchCall(t){
  const {state:s,body,button,node,line,panel}=t;
  const b=currentBranch(s);
  if(!b)return;
  if(s.branches?.phase){
    const card=theme(node('div',null,'branch-ticket'),s.branches.done);
    card.append(node('strong',badges[s.branches.done]+'  '+b.job+' · $'+branchReward(s)));
    branchControls(t,card);
    body.append(card);
  }else if(nextBranch(s)){
    const id=target(s).id;
    const call=button('Anrufen',()=>panel('calls',id),'phone');
    call.dataset.callback=id;
    body.append(line('Kira · '+b.job,b.name+' · '+((s.branches?.done??0)+1)+'/3',call));
  }
}

// Long pauses, background tabs and system dialogs never consume an echo.
// One native button press corresponds to one input, on both input paths.
export function mountSignal(t,ctx){
  const {state:s,node,button,body,heading,changed,close}=t;
  let p=openSignal(s);
  if(!p){body.append(node('p','Am Schalter starten.'));return;}
  const b=currentBranch(s),kind=p.key;
  const board=theme(node('div',null,'branch-deck'),kind);
  const top=node('div',null,'signal-readout'),badge=node('strong',badges[kind]+'  '+b.name);
  const count=node('span'),title=node('h2'),hint=node('p'),notice=node('small');
  const tray=node('div',null,'signal-tray');
  const action=button('Start',()=>command(kind===0&&p.phase==='play'?0:'start'),null,'gold signal-key');
  const controls=node('div',null,'signal-controls');
  const meter=node('div',null,'signal-meter'),gold=node('span'),pin=node('i');
  const feedback=node('p',null,'signal-result');
  const pads=[];
  let last=0,frame,lit=-1,ping='',until=0,stamp='';
  heading.textContent=b.game;
  action.dataset.signal='go';
  notice.setAttribute('aria-live','polite');
  feedback.setAttribute('role','status');
  top.append(badge,count);
  if(kind===0){
    meter.append(gold,pin);
    tray.append(meter);
  }else for(let i=0;i<(kind===1?4:9);i++){
    const key=button('',()=>command(i),null,'signal-pad');
    key.append(node('b',kind===1?notes[i]:'◆'),node('kbd',i+1));
    key.dataset.key=i;
    if(kind===1)key.setAttribute('aria-label','Ton '+(i+1));
    pads.push(key);
    tray.append(key);
  }
  controls.append(action,notice);
  board.append(top,title,hint,tray,feedback,controls);
  body.append(board);
  function mark(text){
    ping=text;until=performance.now()+590;
  }
  function command(key){
    if(p.phase==='won'){if(key==='start')close();return;}
    if(p.phase==='lost'){
      if(key!=='start')return;
      p=openSignal(s);
      if(!p)return close();
      last=0;lit=-1;
    }
    const event=pressSignal(s,p,key);
    if(!event)return;
    if(event==='miss'||event==='lost'){
      mark('Falsches Signal');
      ctx.effect?.('static');
      changed();
    }else{
      mark(event==='hit'?'Treffer':'');
      ctx.effect?.(event==='won'?'cash':kind===1&&event==='hit'?'key'+key:'tuned');
      if(event==='won')changed();
    }
    draw(performance.now());
  }
  function draw(now){
    const play=p.phase==='play',watch=p.phase==='listen',done=p.phase==='won',lost=p.phase==='lost';
    const note=bellNote(p);
    if(note!==lit){
      lit=note;
      if(lit>=0)ctx.effect?.('key'+lit);
    }
    const token=[p.phase,p.index,p.round,p.mistakes,note,ping&&until>now,p.board].join('/');
    if(stamp!==token){
      stamp=token;
      board.dataset.phase=p.phase;
      const label=done?'Offen':lost?'Neuer Versuch':watch?'Zuschauen':play?
        ['Jetzt stoppen','Jetzt du','Fenster einschalten'][kind]:flags[kind];
      title.textContent=label;
      count.textContent=done?'✓':kind===2?Math.max(0,p.limit-p.index)+' Züge':
        kind===1?'Runde '+Math.min(2,p.round+1)+'/2':p.index+'/3';
      hint.textContent=done?'Hol die Tasche hinter dem Schalter.':lost?
        'Alarm am Ausgang. Du kannst es erneut versuchen.':instructions[kind];
      feedback.textContent=done?'$'+branchReward(s)+' bei Abgabe':lost?'Noch keine Beute':
        until>now&&ping?ping:kind===1&&watch?'♪ '+(note<0?'…':notes[note]+'  '+(note+1)):
          kind===1&&play?'Folge · '+p.pattern.map((n,i)=>i<p.index?notes[n]:'_').join(' '):
          kind===2?'Leuchtend · '+p.board.toString(2).replaceAll('0','').length+'/9':
          kind===0?'Treffer · '+p.index+'/3':'';
      tray.hidden=done||lost;
      action.hidden=watch||play&&kind!==0;
      action.textContent=done?'Zur Tasche':lost?'Nochmal':play?'Stopp':'Los';
      notice.textContent=done?(s.branches.misses?'Alarm am Ausgang':'Kein Alarm'):
        lost?'Beim Schliessen bleibt der Auftrag aktiv.':
        watch?'Merken …':play&&kind===0?'Tippen oder Leertaste':play?'Tippen oder Ziffer drücken':
        'Fehlerfrei · +$'+b.bonus+' und kein Alarm';
      pads.forEach((key,i)=>{
        key.disabled=!play;
        const on=kind===1?note===i:!!(p.board&(1<<i));
        key.classList.toggle('lit',on);
        if(kind===2){
          key.firstChild.textContent=on?'◆':'◇';
          key.setAttribute('aria-label','Fenster '+(i+1));
          key.setAttribute('aria-pressed',String(on));
        }
      });
      if(kind===0){
        gold.style.left=(rollTarget(p)-rollRoom(p))*100+'%';
        gold.style.width=rollRoom(p)*200+'%';
      }
    }
    if(kind===0)pin.style.left=rollPosition(p)*100+'%';
  }
  function tick(now){
    if(!document.hidden&&last)stepSignal(p,Math.min((now-last)/1000,.075));
    last=document.hidden?0:now;
    draw(now);
    frame=requestAnimationFrame(tick);
  }
  const keys=e=>{
    if(e.altKey||e.ctrlKey||e.metaKey)return;
    const n=Number(e.key);
    const index=n>=1&&n<=pads.length?n-1:e.key===' '||e.key==='Enter'?'start':null;
    if(index==null)return;
    e.preventDefault();
    e.stopPropagation();
    if(!e.repeat)command(index==='start'&&kind===0&&p.phase==='play'?0:index);
  };
  document.addEventListener('keydown',keys,true);
  draw(performance.now());
  frame=requestAnimationFrame(tick);
  return ()=>{cancelAnimationFrame(frame);document.removeEventListener('keydown',keys,true);};
}
