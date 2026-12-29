import { buildingFor } from './map.mjs';
import { placeInside, entranceUnit } from './premises.mjs';
import { raiseAlarm } from './patrol.mjs';
import { reportIncident } from './living.mjs';

const patterns=['echo','mosaic','pulse'];
const randomIndex=(n,random)=>Math.floor(random()*n);
export function privateEntry(s,action){
  if(!action||s.rating!=='brutal'||s.jail||s.inCar||s.onTrain||s.busRide)return null;
  const street=action.id.startsWith('enter-b:'), suite=action.id.startsWith('visit:suite:');
  if(!street&&!suite)return null;
  const id=street?action.id.slice(6):s.interior, b=buildingFor(id);
  if(!b||street && b.kind!=='house' || suite && b.kind!=='apartments')return null;
  const unit=suite?action.to:entranceUnit(id);
  if(s.apartments?.includes(id) && (!unit||unit==='suite:1:1'))return null;
  return {id,unit,name:suite?action.detail+' · '+action.label.split(' ')[1]:b.name,x:action.x,z:action.z};
}

// A shuffled deck plays every puzzle once before any can return.
export function nextPuzzle(s,entry,random=Math.random){
  if(!s.doorDeck?.length){
    s.doorDeck=patterns.slice();
    for(let i=2;i>0;i--){
      const j=randomIndex(i+1,random);
      [s.doorDeck[i],s.doorDeck[j]]=[s.doorDeck[j],s.doorDeck[i]];
    }
    if(s.doorDeck.at(-1)===s.lastPuzzle)s.doorDeck.reverse();
  }
  const type=s.lastPuzzle=s.doorDeck.pop();
  return s.doorPuzzle={type,entry,progress:0,attempts:0,solved:false,started:s.time,
    tiles:Array.from({length:4},()=>1+randomIndex(3,random)),
    sequence:Array.from({length:4},()=>randomIndex(4,random)),target:.24+.52*random()};
}
export function playPuzzle(p,key){
  if(!p || p.solved)return false;
  if(p.type==='echo') {
    if(key!==p.sequence[p.progress]){p.attempts++;p.progress=0;return false;}
    p.progress++;
  }else if(p.type==='mosaic'){
    if(!Number.isInteger(key)||key<0||key>3)return false;
    p.tiles[key]=(p.tiles[key]+1)%4;
    p.progress=p.tiles.filter(t=>!t).length;
  }else{
    if(!Number.isFinite(key)||Math.abs(key-p.target)>.134){p.attempts++;return false;}
    p.progress++;
    p.target=p.target<.5?.78:.22;
  }
  p.solved=p.progress>=(p.type==='pulse'?3:4);
  return true;
}
export function enterPrivate(s,p){
  if(!p?.solved || p!==s.doorPuzzle || s.time!==p.started || s.jail||s.inCar)return false;
  const {id,unit,x,z}=p.entry;
  if(!Number.isFinite(x)||!Number.isFinite(z)||Math.hypot(s.x-x,s.z-z)>4.9 || s.interior&&s.interior!==id)return false;
  if(!placeInside(s,id,unit))return false;
  s.doorPuzzle=null;
  s.gesture={pose:'pry',at:s.time};
  raiseAlarm(s,2,48);
  reportIncident(s,'Hausverwaltung','Einbruch',2);
  s.events.push({type:'notification',text:'Fremde Wohnung · Der Hausalarm hat ausgelöst.'});
  return true;
}
export function renderDoor(t,ctx){
  const {state:s,node,body,button,caption,heading,close}=t;
  const p=s.doorPuzzle;
  if(!p){close();return;}
  heading.textContent='Privattür';
  const labels={echo:'Merke dir die vier Zeichen und tippe sie in derselben Reihenfolge an.',mosaic:'Drehe die vier Pfeile, bis alle nach oben zeigen.',pulse:'Stoppe den Zeiger dreimal im goldenen Bereich.'};
  const board=node('div',null,'door-board '+p.type);
  board.dataset.test=p.type;
  const title=node('strong',p.entry.name);
  const status=node('p',null,'door-status');
  status.setAttribute('role','status');
  const pads=node('div',null,'door-pads');
  board.append(title,caption(labels[p.type]),status,pads);
  body.append(board,button('Abbrechen',close,'close'));
  let frame=0,timer,blocked=false,resting=false,phase=0;
  function draw(){
    status.textContent=p.solved?'Offen':p.progress+' / '+(p.type==='pulse'?3:4);
    if(p.type==='mosaic')for(const [i,b] of Array.from(pads.children).entries()){
      b.textContent=['↑','→','↓','←'][p.tiles[i]];
      b.classList.toggle('lit',!p.tiles[i]);
      b.setAttribute('aria-label','Pfeil '+(i+1)+' · '+b.textContent);
    }
    if(p.solved){
      blocked=true;
      board.classList.add('open');
      ctx.effect('door');
      timer=setTimeout(()=>{if(enterPrivate(s,p)){ctx.arrive();ctx.done();}close();},360);
    }
  }
  function showSequence(){
    if(blocked||p.solved)return;
    blocked=true;
    status.textContent=p.sequence.map(i=>['●','▲','◆','■'][i]).join('   ');
    clearTimeout(timer);
    timer=setTimeout(()=>{blocked=false;draw();},2600);
  }
  function press(i){
    if(blocked||resting)return;
    const ok=playPuzzle(p,i);
    ctx.effect(ok?'dry':'static');
    draw();
    if(!ok){
      status.textContent='Knapp daneben · Versuch es nochmals';
      resting=true;
      timer=setTimeout(()=>{resting=false;if(p.type==='echo')showSequence();else draw();},675);
    }
  }
  if(p.type==='pulse'){
    const rail=node('div',null,'door-rail'), slot=node('i'), hand=node('b');
    rail.append(slot,hand);
    pads.append(rail,button('Stopp',()=>press(phase),'aim','gold'));
    function tick(now){
      phase=.5+.5*Math.sin(now*.0029);
      slot.style.left=100*(p.target-.134)+'%';
      hand.style.left=100*phase+'%';
      if(!p.solved)frame=requestAnimationFrame(tick);
    }
    frame=requestAnimationFrame(tick);
  }else{
    for(const [i,label] of ['●','▲','◆','■'].entries())pads.append(button(label,()=>press(i)));
    if(p.type==='echo')board.append(button('Folge zeigen',showSequence));
  }
  draw();
  if(p.type==='echo')showSequence();
  return ()=>{clearTimeout(timer);cancelAnimationFrame(frame);if(s.doorPuzzle===p)s.doorPuzzle=null;};
}
