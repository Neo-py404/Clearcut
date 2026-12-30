import {rides,boardRide,exitRide,trackFor,nextGate,onRide,laps} from './park-rides.mjs';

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
  const ticket=button(axis.parentNode,'Achterbahnen',()=>{
    board.hidden=!board.hidden;
    if(!board.hidden){sound.play('select');board.querySelector('.park-choice')?.focus({preventScroll:true});}
  });
  ticket.id='park-ticket';
  ticket.hidden=true;
  axis.before(ticket);
  const head=add(board,'div','','park-row');
  add(head,'strong','LUNAPARK');
  button(head,'Zurück',()=>{board.hidden=true;});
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
      if(board.hidden||axis.dataset.id!=='wheel'||!boardRide(s,id,outside))return;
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
  add(board,'p','Drei Runden, neun Tore. Triff im Tor das grüne Tempo für Preisgeld. Dreimal zu schnell löst den Notstopp aus.');
  add(board,'small','Bremse halten oder Schub geben · S / W');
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
    if(!board.hidden && k==='escape'){board.hidden=true;e.preventDefault();e.stopImmediatePropagation();return;}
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
    ticket.hidden=active || axis.hidden || axis.dataset.id!=='wheel';
    if(ticket.hidden)board.hidden=true;
    race.hidden=!active;
    hud.classList.toggle('park-active',active);
    if(!active){lastRun=null;return;}
    const run=s.parkRide,ride=rides[run.id],gate=nextGate(run);
    if(lastRun!==run){
      lastRun=run;lastGate=0;windAt=s.time;
      title.textContent=ride.name;
      input('boost',false);input('brake',false);
    }
    if(run.speed>ride.max*.67 && windAt<=s.time){sound.play('wind');windAt=s.time+1.12;}
    if(lastGate!==run.gate){
      lastGate=run.gate;
      sound.play(run.feedback==='Treffer!'?'key2':'static');
    }
    const kmh=Math.round(run.speed*3.6),max=ride.max*3.6;
    const course=trackFor(run.id);
    label(speed,kmh+' km/h');
    label(lap,'Runde '+(1+Math.floor(run.distance/course.length))+'/'+laps);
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
