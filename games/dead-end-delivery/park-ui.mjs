import {rides,boardRide,exitRide,trackFor,nextGate,onRide,laps} from './park-rides.mjs';
import {stands,serveStand,sampled} from './park-entry.mjs';

export function createParkUI({state:s,done,sound,bindAction}) {
  const hud=document.getElementById('hud'),axis=document.getElementById('city-action');
  const add=(parent,tag,text,cls='')=>{
    const n=document.createElement(tag);
    n.className=cls;
    n.textContent=text;
    parent.append(n);
    return n;
  };
  const button=(parent,text,fn,cls='')=>{
    const b=add(parent,'button',text,'game-button '+cls);
    b.type='button';
    if(fn)bindAction(b,fn);
    return b;
  };
  const board=add(hud,'section','','park-board');
  board.hidden=true;
  const counter=add(hud,'section','','park-board park-counter');
  counter.hidden=true;
  function showStand(stand,feedback=''){
    counter.hidden=false;
    counter.replaceChildren();
    const row=add(counter,'div','','park-row');
    add(row,'strong',stand.name+' · $'+s.money);
    button(row,'Zurück',()=>{s.parkMenu=null;counter.hidden=true;});
    for(const item of stand.menu){
      const {label,price,basket,need}=item;
      if(stand.menu.length>1)add(counter,'strong',label);
      add(counter,'small',basket?'Zum Mitnehmen · Erntekorb '+s.gardens.stock[1]+'/30':
        (need==='drink'?'Wasser':'Essen')+' +38');
      const controls=add(counter,'div','','park-row');
      function order(sample){
        if(counter.hidden||s.parkMenu!=='park-'+stand.id)return;
        const result=serveStand(s,stand,item,sample);
        if(!result)return;
        sound.play('select');
        showStand(stand,result);
        done();
      }
      const tasted=sampled(s,label);
      const taste=button(controls,tasted?'Heute probiert':'Gratis probieren',()=>order(true));
      taste.disabled=tasted;
      taste.setAttribute('aria-label',label+' gratis probieren');
      const buy=button(controls,'Kaufen · $'+price,()=>order(false));
      buy.setAttribute('aria-label',label+' kaufen für $'+price);
    }
    add(counter,'p',feedback||'Eine Gratisprobe je Sorte und Tag.').role='status';
  }
  const ticket=button(axis.parentNode,'Achterbahnen',()=>{
    if(axis.dataset.id==='exit'){
      s.wheelFast=!s.wheelFast;
      sound.play('select');
      return;
    }
    board.hidden=!board.hidden;
    if(!board.hidden){sound.play('select');board.querySelector('.park-choice')?.focus({preventScroll:true});}
  });
  ticket.id='park-ticket';
  ticket.hidden=true;
  axis.before(ticket);
  const head=add(board,'div','','park-row');
  add(head,'strong','LUNAPARK');
  button(head,'Zurück',()=>{board.hidden=true;});
  let express=true;
  const modes=add(board,'div','','park-row park-modes');
  const turbo=button(modes,'Express',()=>setMode(true));
  const gates=button(modes,'Torrennen',()=>setMode(false));
  let outside=!!s.stillCuts;
  const viewLabel=()=>outside?'Aussenansicht':'Vordersitz';
  const switchView=()=>{
    outside=!outside;
    view.textContent=viewLabel();
    if(onRide(s))s.parkRide.outside=outside;
    sound.play('select');
  };
  for(const [id,ride] of rides.entries()){
    const choice=button(board,'',()=>{
      if(board.hidden||axis.dataset.id!=='wheel'||!boardRide(s,id,outside,express))return;
      board.hidden=true;
      sound.play('trainBell');
      done();
    },'park-choice');
    choice.dataset.ride=String(id);
    const copy=add(choice,'span','');
    add(copy,'strong',ride.name);
    add(copy,'small',ride.detail);
    add(choice,'b',Math.round(ride.max*3.6)+' km/h');
  }
  const control=add(board,'div','','park-row');
  add(control,'span','Kamera');
  const view=button(control,viewLabel(),switchView);
  const rules=add(board,'p','');
  add(board,'small','Bremse halten oder Schub geben · S / W');
  function setMode(fast){
    express=fast;
    turbo.setAttribute('aria-pressed',String(fast));
    gates.setAttribute('aria-pressed',String(!fast));
    board.querySelectorAll('.park-choice b').forEach((b,id)=>{
      b.textContent=Math.round((fast?rides[id].express:rides[id].max)*3.6)+' km/h';
    });
    rules.textContent=fast?'Drei Runden ohne Tempolimit. Halte Schub für Höchsttempo.':
      'Drei Runden, neun Tore. Triff im Tor das grüne Tempo für Preisgeld. Dreimal zu schnell löst den Notstopp aus.';
  }
  setMode(true);
  const race=add(hud,'section','','park-race');
  race.hidden=true;
  const info=add(race,'div','','park-meter');
  const place=add(info,'div','','park-row');
  const title=add(place,'strong',''),lap=add(place,'span','');
  const status=add(info,'div','','park-row');
  const speed=add(status,'strong',''),target=add(status,'span','');
  const rail=add(info,'div','','park-rail');
  const band=add(rail,'span',''),needle=add(rail,'i','');
  const stats=add(info,'div','','park-row');
  const points=add(stats,'span',''),message=add(stats,'strong',''),risk=add(stats,'span','');
  message.role='status';
  const nav=add(race,'div','','park-nav');
  button(nav,'Kamera',switchView);
  function stop(){
    if(onRide(s)){exitRide(s);done();}
  }
  button(nav,'Aussteigen',stop);
  const brake=button(race,'Bremsen',null,'park-brake');
  const boost=button(race,'Schub',null,'park-boost');
  const input=(key,value)=>{
    if(!onRide(s))return;
    s.parkRide[key]=value;
    (key==='brake'?brake:boost).setAttribute('aria-pressed',String(value));
  };
  for(const [control,key] of [[brake,'brake'],[boost,'boost']]){
    control.addEventListener('pointerdown',e=>{
      if(e.button!==0)return;
      e.preventDefault();
      control.setPointerCapture(e.pointerId);
      input(key,true);
    });
    for(const type of ['pointerup','pointercancel','lostpointercapture'])
      control.addEventListener(type,()=>input(key,false));
  }
  for(const type of ['keydown','keyup'])window.addEventListener(type,e=>{
    if(e.altKey || e.ctrlKey || e.metaKey || document.querySelector('dialog[open]'))return;
    const down=type==='keydown',k=e.key.toLowerCase();
    if((!board.hidden||!counter.hidden) && k==='escape'){
      board.hidden=counter.hidden=true;s.parkMenu=null;
      e.preventDefault();e.stopImmediatePropagation();return;
    }
    if(!onRide(s) || k==='tab')return;
    if(k==='enter' && nav.contains(e.target))return;
    e.preventDefault();e.stopImmediatePropagation();
    if(k==='s'||k==='arrowdown'||(k===' '||k==='enter')&&e.target===brake)input('brake',down);
    if(k==='w'||k==='arrowup'||(k===' '||k==='enter')&&e.target===boost)input('boost',down);
    if(down&&!e.repeat&&k==='c')switchView();
    if(down&&!e.repeat&&k==='escape')stop();
  },true);
  window.addEventListener('blur',()=>{input('brake',false);input('boost',false);});
  let lastRun,lastGate,windAt=0;
  function label(n,value){if(n.textContent!==value)n.textContent=value;}
  return ()=>{
    const active=!!onRide(s);
    const wheel=axis.dataset.id==='exit' && s.wheelUntil>s.time && !active;
    ticket.hidden=active || axis.hidden || axis.dataset.id!=='wheel'&&!wheel;
    if(ticket.hidden||wheel)board.hidden=true;
    if(!ticket.hidden)label(ticket,wheel?s.wheelFast?'Tempo 1×':'Turbo 3×':'Achterbahnen');
    if(s.parkMenu && !axis.hidden && axis.dataset.id===s.parkMenu){
      if(counter.hidden)showStand(stands.find(k=>'park-'+k.id===s.parkMenu));
    }else{
      s.parkMenu=null;
      counter.hidden=true;
    }
    race.hidden=!active;
    hud.classList.toggle('park-active',active);
    if(!active){lastRun=null;return;}
    const run=s.parkRide,ride=rides[run.id],gate=nextGate(run);
    if(lastRun!==run){
      lastRun=run;lastGate=0;windAt=s.time;
      title.textContent=ride.name;
      input('boost',false);input('brake',false);
    }
    const limit=run.express?ride.express:ride.max;
    if(run.speed>limit*.67 && windAt<=s.time){sound.play('wind');windAt=s.time+1.12;}
    if(lastGate!==run.gate){
      lastGate=run.gate;
      sound.play(run.express||run.feedback==='Treffer!'?'key2':'static');
    }
    const kmh=Math.round(run.speed*3.6),max=limit*3.6;
    const course=trackFor(run.id);
    label(speed,kmh+' km/h');
    label(lap,'Runde '+(1+Math.floor(run.distance/course.length))+'/'+laps);
    if(run.express){
      label(points,'Express');
      label(risk,'Spitze '+Math.round(run.peak*3.6));
      label(target,Math.ceil(course.length*laps-run.distance)+' m bis ins Ziel');
      label(message,run.brake?'Bremsen':run.speed>=limit-.01?'Vollgas!':run.boost?'Schub':'');
      band.hidden=false;
      band.style.left='0';
      band.style.width=run.speed/limit*100+'%';
      needle.style.left=band.style.width;
      return;
    }
    label(points,run.hits+'/9 Tore');
    label(risk,'Risiko '+run.faults+'/3');
    label(target,gate?gate.min+'–'+gate.max+' · '+Math.ceil(gate.distance-run.distance)+' m':'Zielgerade');
    label(message,run.until>s.time?run.feedback:!gate?'':kmh>gate.max?'Bremsen':kmh<gate.min?'Schub':'Passt');
    band.hidden=!gate;
    if(gate){
      band.style.left=gate.min/max*100+'%';
      band.style.width=(gate.max-gate.min)/max*100+'%';
    }
    needle.style.left=kmh/max*100+'%';
  };
}
