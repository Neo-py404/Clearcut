import {shiftArt,shiftLights,stepPicture,stepWord,workIcon} from './shift-art.mjs';
import {activityPictures,transport} from './city-symbols.mjs';
import {fillPictures,streetPictures} from './shift-guide.mjs';
import {stopPhrases} from './voice-cast.mjs';
import {summitCover,stormOffer} from './summit-ui.mjs';
import {guardCount,guardsDown} from './summit.mjs';

export function shiftTime(secs){
  const left=Math.max(0,Math.ceil(secs));
  return Math.floor(left/60)+':'+String(left%60).padStart(2,'0');
}

const oneLine={
  courier:'Liefern & Rennen',robber:'Coups & Fluchten',
  hitman:'Ziele & Aufträge',officer:'Spuren & Rettung'
};
const picked={courier:'food',robber:'theft',officer:'arrest',hitman:'target'};
const longText=t=>{
  const words=t.replace(/^(Den|Das|Die|Einen|Eine|Ein) /,'');
  return words[0].toUpperCase()+words.slice(1);
};

function roleButton(tools,parent,item){
  const {node,button}=tools;
  const key=item.key;
  const tile=button(item.title,item.choose,null,'job-tile');
  tile.dataset.role=key;
  tile.disabled=item.disabled;
  // Also supports the text-only menu adapter used by the campaign.
  if(node){
    const copy=node('span');
    const stat=item.count ? item.count+'/'+item.total+' Einsätze' : oneLine[key];
    copy.append(node('strong',item.title),node('small',stat));
    const art=shiftArt(key,item.count);
    tile.replaceChildren(art,copy);
    tile.setAttribute('aria-label',item.title);
    tile.title=item.detail;
  }
  parent.append(tile);
}

function jobs(tools,parent,model){
  if(!tools.node){
    for(const role of model.roles)roleButton(tools,parent,role);
    return;
  }
  const {node}=tools;
  const list=node('div',null,'job-picker');
  for(const role of model.roles)roleButton(tools,list,role);
  parent.append(list);
}

export function travelStrip(tools,tasks,start,compact=false){
  const {node,button}=tools;
  const box=node('div',null,compact?'shift-route mini':'shift-route');
  const trail=node('div',null,'job-trail');
  trail.dataset.steps=tasks.length;
  const text=node('div',null,'stop-copy');
  text.setAttribute('role','status');
  const picks=[];
  function select(i){
    const task=tasks[i];
    if(text.querySelector('.step-audio[aria-pressed=true]'))tools.stopVoice?.();
    text.replaceChildren(node('span',(i+1)+'/'+tasks.length),node('div'));
    text.lastChild.append(node('strong',longText(task.label)),node('small',task.name));
    if(tools.speak&&tools.prefs.voice)text.append(stepVoice(tools,task));
    picks.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
  }
  tasks.forEach((task,i)=>{
    const entry=compact?node('span'):button('',()=>select(i));
    const noun=task.tycoon?'Wachen '+(i<start?guardCount:guardsDown(tools.state.profession))+'/'+guardCount:stepWord(task);
    entry.className='job-stop';
    entry.append(workIcon(stepPicture(task)));
    if(i<start)entry.classList.add('reached');
    if(i===start)entry.setAttribute('aria-current','step');
    if(!compact){
      entry.dataset.order=i;
      entry.append(node('span',noun));
      entry.setAttribute('aria-label',(i+1)+'. '+noun+' · '+task.label+' · '+task.name);
      entry.title=task.label+' · '+task.name;
      picks.push(entry);
    }
    trail.append(entry);
  });
  if(compact)trail.setAttribute('aria-label',tasks.map(t=>t.name).join(' → '));
  box.append(trail);
  if(!compact){box.append(text);select(start);}
  return box;
}

function stepVoice(tools,task,postal=false,pickup){
  const text=pickup?(pickup==='taxi'?'Das Taxi holen.':'Den Linienbus holen.'):stopPhrases(task,postal).join(' – ');
  return voiceNote(tools,text,'Wegweiser','Halt anhören',true);
}

export function voiceNote(tools,text,speaker,label='Anhören',small=false){
  const {node,button,speak,stopVoice}=tools;
  const word=node('span',label);
  const pulse=node('span',null,'note-meter');
  pulse.setAttribute('aria-hidden','true');
  for(let i=0;i<5;i++)pulse.append(node('i'));
  let playing=false;
  const show=on=>{
    playing=on;
    word.textContent=on?'Stoppen':label;
    play.setAttribute('aria-pressed',String(on));
    play.setAttribute('aria-label',(on?'Stoppen':label)+' · '+(small?text:speaker));
    if(small)play.title=on?'Stoppen':label;
  };
  const play=button('',async()=>{
    if(playing){stopVoice();return;}
    show(true);
    try{
      const result=await speak(text,speaker);
      if(result==='caption'&&play.isConnected)tools.message('Stimme nicht verfügbar. Du kannst den Text aufklappen.');
    }finally{show(false);}
  },null,small?'step-audio':'voice-note');
  if(small)play.append(workIcon('speaker'),pulse);
  else play.append(pulse,word);
  show(false);
  return play;
}

function explanation(tools,model,mission,offer=false){
  const {node}=tools;
  const info=node('details',null,'shift-info');
  const more=node('summary',offer?'Route und Auftrag':'Auftrag lesen');
  info.append(more);
  if(!offer)info.append(node('p',mission.story));
  const extra=offer?mission:model.branch;
  let route;
  if(extra){
    if(!offer){
      const choice=extra.choice||(model.key==='courier'?'Mit Eistee':'Mit Beleg');
      const alternative=node('div',null,'branch-label');
      alternative.append(node('strong','Am ersten Halt · '+choice),node('b','$'+extra.pay));
      info.append(alternative);
    }
    route=node('div',null,'offer-route');
    info.append(route,node('p',extra.story));
    if(tools.speak&&tools.prefs.voice)
      info.append(voiceNote(tools,extra.story,model.who,offer?'Anhören':'Alternative hören'));
  }
  if(!offer&&model.eligible)
    info.append(node('p','Die Bonuszeit läuft ab dem ersten Halt. Bei einem Fehler bleibt der Grundlohn erhalten.','shift-small'));
  revealBrief(tools.body,info,()=>{
    if(!route)return;
    if(info.open){
      if(!route.firstElementChild)route.append(travelStrip(tools,extra.steps,0));
    }else{
      if(info.querySelector('[aria-pressed=true]:is(.step-audio,.voice-note)'))tools.stopVoice?.();
      route.replaceChildren();
    }
  });
  return info;
}

export function revealBrief(pane,info,onChange){
  info.addEventListener('toggle',()=>{
    onChange?.();
    if(!info.open || !info.isConnected)return;
    // Reveal the text inside the handset without shifting the game or the
    // pinned return button. Keep the heading visible for very long entries.
    revealInPhone(pane,info);
  });
}

function revealInPhone(pane,info){
  const rect=info.getBoundingClientRect(), bounds=pane.getBoundingClientRect();
  const distance=Math.min(rect.top-bounds.top-4,rect.bottom-bounds.bottom+8);
  if(distance>0)pane.scrollTop+=Math.ceil(distance);
}

// Show the itinerary even before expanding an offer. All alternate stops
// and rewards are read from this edition of the job, never a sample route.
export function activityTicket(tools,card,job,accept,metres,showMap,single){
  const {node,button,state}=tools, run=job.preview, current=job.current;
  const route=current?streetPictures(state,current):activityPictures(run);
  const draw=button('',()=>{
    toggle(!open);
    if(open)revealInPhone(tools.body,card);
  },null,'city-thumbs');
  const pictures=node('span');
  fillPictures(pictures,route);
  const title=node('strong',job.title);
  const price=node('b',current?'Aktiv':'$'+run.pay);
  const row=node('span',null,'city-title');
  row.append(title,price);
  const summary=node('span',null,'city-points');
  summary.append(pictures);
  if(!current)summary.append(node('span',metres));
  draw.append(row,summary);
  draw.setAttribute('aria-label',job.title+' · '+(current?'Aktiv':job.detail)+' · Route anzeigen');
  const lower=node('div',null,'city-explain');
  lower.id='itinerary-'+run.id;
  draw.setAttribute('aria-controls',lower.id);
  card.dataset.activity=run.id;
  const preview=node('div',null,'city-stop'), words=node('span');
  const lead=job.firstStop, step=run.steps[run.index];
  const titleText=current?current.label:run.pickup?lead.mode:step.label;
  words.append(node('strong',titleText),node('small',current?.name||lead.name));
  preview.append(workIcon(route.ids[route.stage]),words);
  if(tools.prefs.voice&&tools.speak){
    preview.append(stepVoice(tools,step,run.id==='posttour',current?.pickup||(run.pickup&&step.vehicle)));
  }
  lower.append(preview);
  const actions=node('div',null,'city-controls');
  const map=button(current?'Auf Karte zeigen':'Vorschau',showMap,'map');
  if(current)map.classList.add('gold');
  actions.append(map);
  if(current)actions.append(accept);
  if(!current&&tools.prefs.voice&&tools.speak)
    actions.append(voiceNote(tools,run.story,run.who));
  lower.append(actions);
  const info=node('details',null,'mission-read');
  info.append(node('summary',current?'Alle Halte':'Mehr erfahren'));
  if(!current)info.append(node('p',job.description),node('p',job.detail));
  const path=node('ol');
  for(const [i,stop] of run.steps.entries()){
    const point=node('li',stop.label+' · '+stop.name);
    if(current&&i===run.index)point.setAttribute('aria-current','step');
    path.append(point);
  }
  info.append(path);
  lower.append(info);
  revealBrief(tools.body,info);
  const main=node('div',null,'city-offer');
  main.append(draw);
  if(!current){
    const start=node('div',null,'city-start');
    const vehicle=transport[step.vehicle]||'run';
    start.append(workIcon(vehicle),node('span',lead.mode));
    accept.setAttribute('aria-description',job.title+' · '+lead.mode);
    main.append(start,accept);
  }
  card.append(main,lower);
  let open=false;
  function toggle(on){
    open=on;
    draw.setAttribute('aria-expanded',String(open));
    lower.hidden=!open;
    if(!open){
      if(lower.querySelector('[aria-pressed=true]'))tools.stopVoice?.();
      info.open=false;
    }
  }
  toggle(!!current||single);
}

function banner(node,m){
  const card=node('header',null,'job-cover');
  const copy=node('div',null,'job-headline');
  const series=m.special?'Kira · Sturmvogel':m.liveSlot?'Funk · '+m.rank:m.finished?'Beide Staffeln geschafft':
    'Staffel '+m.season+' · Folge '+m.episode;
  const name=node('strong',m.special?m.current.title.split(' · ').at(-1):m.current?.title||m.title);
  copy.append(node('small',series),name);
  card.append(m.current?.art?summitCover(m.current.art):shiftArt(m.key,m.n),shiftLights(m.key),copy);
  if(!m.finished&&!m.liveSlot&&!m.special){
    const tick=node('div',null,'job-segments');
    tick.setAttribute('aria-hidden','true');
    for(let i=1;i<=m.size;i++)tick.append(node('i',null,i<m.episode?'past':i===m.episode?'today':''));
    card.append(tick);
  }
  return card;
}

export function renderShifts(tools,m){
  const {node,body,button,section,routeButton,heading}=tools;
  if(!m.key||m.first){
    if(heading)heading.textContent='Beruf wählen';
    if(m.roles.length)jobs(tools,body,m);
    else body.append(section('Beende zuerst die laufende Szene.'));
    if(node){
      body.append(node('p',m.first?'Später kannst du wechseln.':'Dein Fortschritt bleibt gespeichert.','job-note'));
      for(const item of m.roles){
        const info=node('details',null,'shift-info job-about');
        info.append(node('summary',item.title+' · '+item.total+' Einsätze'),node('p',item.detail));
        body.append(info);
      }
    }
    return;
  }
  const root=node('div',null,'shift-app');
  const tabs=node('div',null,'shift-nav');
  tabs.setAttribute('role','group');
  tabs.setAttribute('aria-label','Berufsmenü');
  const initial=tools.tab==='dispatch'&&m.offers.length?'dispatch':'story';
  const pages=[];
  function page(label,id){
    const target=node('div',null,'tab-content');
    target.dataset.shift=id;
    const b=button(label,()=>{
      for(const t of pages){
        t.target.hidden=t.target!==target;
        t.b.setAttribute('aria-pressed',String(t.target===target));
      }
      tools.stopVoice?.();
      body.scrollTop=0;
    });
    b.className='shift-tab';
    b.prepend(workIcon(id==='dispatch'?'radio':id==='log'?'dispatch':m.liveSlot?'timing':'cinema'));
    b.dataset.shiftTab=id;
    b.setAttribute('aria-pressed',String(id===initial));
    target.hidden=id!==initial;
    pages.push({b,target});
    tabs.append(b);
    return target;
  }
  const main=page(m.liveSlot?'Einsatz':'Story','story');
  const live=m.offers.length?page('Funk · '+m.offers.length,'dispatch'):null;
  const record=page('Laufbahn','log');
  root.append(tabs,...pages.map(x=>x.target));body.append(root);
  const left=node('div',null,'shift-picture');
  const right=node('div',null,'shift-tasks');
  main.append(left,right);
  const role=node('div',null,'role-label');
  const roleLabel=node('span',m.title);
  roleLabel.prepend(workIcon(picked[m.key]));
  role.append(roleLabel,node('span',m.n+' / '+m.total));
  left.append(role,banner(node,m));
  if(m.season===2&&!m.liveSlot&&!m.finished&&!m.special)left.append(node('span',m.arc,'arc-title'));
  if(m.finished){
    right.append(node('h2','Alle '+m.total+' Einsätze geschafft'));
    right.append(button('Noch einmal',m.restart,null,'job-primary'));
    if(live)right.append(button('Neue Funkaufträge',()=>tabs.children[1].click(),'flag'));
  }else{
    const item=m.current;
    right.append(travelStrip(tools,item.steps,m.stage));
    const chips=node('div',null,'job-pay');
    const money=node('strong','$'+item.pay);
    money.setAttribute('aria-label','Grundlohn '+item.pay+' Dollar');
    chips.append(money);
    if(m.eligible){
      const time=node('span',shiftTime(m.left));
      time.prepend(workIcon('timing'));
      time.setAttribute('aria-label','Bonuszeit '+shiftTime(m.left));
      chips.append(time,node('b','+$'+m.bonus+' Bonus'));
    }else chips.append(node('span','Grundlohn gesichert'));
    const primary=m.active?(m.goal?routeButton(m.goal,'Weiter'):null):button('Einsatz starten',m.accept,'flag');
    if(primary)primary.classList.add('job-primary');
    right.append(chips);
    if(primary&&m.active&&tools.showTrip&&tools.canPlan(m.goal)){
      const actions=node('div',null,'job-go');
      const ride=button('Anfahrt',()=>tools.showTrip(m.goal,stepPicture(item.steps[m.stage])));
      ride.classList.add('job-travel');
      ride.prepend(workIcon('map'));
      actions.append(primary,ride);
      right.append(actions);
    }
    else if(primary)right.append(primary);
    else right.append(node('p',m.block||'Sobald du wieder frei bist, geht es weiter.'));
    const more=explanation(tools,m,item);
    const footer=node('div',null,'brief-footer');
    footer.append(more);
    if(tools.speak&&tools.prefs.voice)footer.append(voiceNote(tools,item.story,m.who));
    main.append(footer);
    if(m.active)more.append(button('Einsatz zurücklegen',m.stop));
  }
  if(m.extra)right.append(stormOffer(tools,m.extra,m.launch));
  if(live){
    live.append(node('p',m.rank+' · '+m.radioCount+' beendet','job-note'));
    for(const job of m.offers){
      const card=node('article',null,'radio-offer radio-ticket');
      const top=node('div');
      top.append(node('strong',job.title),node('b','$'+job.pay));
      const action=button('Annehmen',job.accept);
      action.dataset.dispatch=job.slot;
      action.setAttribute('aria-label','Annehmen · '+job.title);
      const strip=travelStrip(tools,job.steps,0,true);
      const detail=explanation(tools,m,job,true);
      card.append(top,strip,detail,action);
      live.append(card);
    }
  }
  record.append(node('h2',m.title+' · '+m.n+'/'+m.total));
  if(!m.active&&m.roles.length>1){
    const choice=node('details',null,'work-choices shift-info');
    choice.append(node('summary','Beruf wechseln'));
    jobs(tools,choice,m);
    record.append(choice);
  }
  if(m.best)record.append(node('p','Bester Lohn · $'+m.best,'job-note'));
  if(!m.offers.length&&!m.active)record.append(node('p','Schliesse den ersten Einsatz ab, um Funkaufträge zu erhalten.','job-note'));
  for(let start=0;start<m.history.length;start+=m.size){
    const season=node('details',null,'job-season shift-info');
    const chapters=m.history.slice(start,start+m.size);
    const done=Math.max(0,Math.min(chapters.length,m.n-start));
    const label=node('summary');
    const title=start===0?'Staffel 1':'Staffel 2 · '+m.arc;
    const count=node('b',done+' / '+chapters.length);
    const marks=node('span',null,'season-marks');
    marks.setAttribute('aria-hidden','true');
    label.append(node('strong',title),count,marks);
    season.append(label);
    for(const [j,job] of chapters.entries()){
      const i=start+j;
      const line=node('div',null,'job-history');
      line.append(node('span',i<m.n?'✓':String(i+1)),node('span',job.title),node('small','$'+job.pay));
      if(i<m.n)line.classList.add('done');
      if(i===m.n)line.setAttribute('aria-current','step');
      marks.append(node('i',null,i<m.n?'past':i===m.n?'today':''));
      season.append(line);
    }
    record.append(season);
    revealBrief(body,season);
  }
}
