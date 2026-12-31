import {harbor} from './title-scenes.mjs';
import {vault} from './title-vault.mjs';
import {drive} from './title-drive.mjs';
import {flight} from './title-flight.mjs';
import {market} from './title-market.mjs';
import {rail} from './title-rail.mjs';
import {spire,summit} from './title-heights.mjs';
import {titlePlaces} from './title-places.mjs';
import {W,H,mod} from './title-pixels.mjs';

const shots={
  vault,drive,market,rail,spire,summit,flight,
  passenger:canvas=>rail(canvas,false),skyline:canvas=>spire(canvas,false),
  sunset:canvas=>harbor(canvas,0),moon:canvas=>harbor(canvas,1)
};
const hold=8,cut=.42;

// A map still has no timeline, event listeners or retained scenery.
export function placeStill(canvas,id){
  const paint=shots[id];
  if(!paint||!canvas.getContext('2d'))return;
  paint(canvas)({vault:.3,rail:2.41,drive:.75,market:3.5,summit:4}[id]??1);
}

export function createTitleShow(menu){
  const deck=menu.querySelector('.title-frames');
  const reel=menu.querySelector('.title-reel');
  const controls=reel.querySelector('.title-controls');
  const index=controls.querySelector('.title-index');
  const toggle=controls.querySelector('.title-toggle');
  const name=reel.querySelector('.title-place span:last-child');
  const action=reel.querySelector('.title-caption strong');
  const canvas=deck.querySelector('canvas');
  const ctx=canvas.getContext('2d');
  if(!ctx)return {choose(){},stop(){}};
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const modal=document.getElementById('world-dialog');
  let paused=reduced.matches,disposed=false,places=[],current=0,draw,previous;
  let raf=0,clock=0,then=0,cycle=0;

  function reflect(){
    controls.classList.toggle('paused',paused);
    toggle.setAttribute('aria-label',paused?'Titelanimation abspielen':'Titelanimation anhalten');
    toggle.title=toggle.getAttribute('aria-label');
    const item=places[current];
    name.textContent=item.place;
    action.textContent=item.action;
    deck.dataset.scene=item.scene;
    for(const [i,button] of [...index.children].entries()){
      button.setAttribute('aria-pressed',String(i===current));
    }
    controls.style.setProperty('--progress',paused?1:clock/hold);
  }
  function switchTo(i,automatic=false){
    if(disposed||!places.length)return;
    previous=null;
    if(automatic&&!reduced.matches){
      previous=document.createElement('canvas');
      previous.width=W;
      previous.height=H;
      previous.getContext('2d').drawImage(canvas,0,0);
    }
    current=mod(i,places.length);
    clock=0;
    const {scene}=places[current];
    // Weather changes on a return to the quay, never in place of a location.
    draw=cycle%2&&(scene==='sunset'||scene==='moon')?harbor(canvas,2):shots[scene](canvas);
    draw(0);
    reflect();
  }
  function step(now){
    raf=requestAnimationFrame(step);
    if(then&&now-then<1000/24-1)return;
    clock+=then?Math.min(.15,(now-then)/1000):0;
    then=now;
    if(clock>=hold){
      if(current===places.length-1)cycle++;
      switchTo(current+1,true);
    }else draw(clock);
    if(previous&&clock<cut){
      // A hard-edged diagonal wipe keeps the two palettes from smearing.
      const edge=(W+80)*(clock/cut);
      for(let y=0;y<H;y+=6){
        const x=Math.max(0,Math.floor(edge-y/3.6));
        if(x<W)ctx.drawImage(previous,x,y,W-x,6,x,y,W-x,6);
      }
    }else previous=null;
    controls.style.setProperty('--progress',clock/hold);
  }
  function run(){
    cancelAnimationFrame(raf);
    then=0;
    if(!disposed&&!paused&&!document.hidden&&!modal.open&&!menu.hidden)raf=requestAnimationFrame(step);
  }
  function pause(value){
    if(disposed)return;
    paused=value;
    if(paused&&previous){previous=null;draw(clock);}
    reflect();
    run();
  }
  // A horizontal stroke on the illustration changes one stop. Preserve
  // native taps on settings, selectors and the world confirmation dialog.
  const events=new AbortController(),options={signal:events.signal};
  let stroke=null;
  menu.addEventListener('pointerdown',event=>{
    stroke=null;
    if(!event.isPrimary||event.button!==0||event.target.closest('.options,.title-controls,a,button,select,label'))return;
    const box=deck.getBoundingClientRect();
    const {clientX:x,clientY:y,pointerId:id}=event;
    if(x<box.left||x>box.right||y<box.top||y>box.bottom)return;
    stroke={x,y,id,from:current};
    if(menu.hasPointerCapture(id)||event.pointerType==='mouse')menu.setPointerCapture(id);
  },options);
  menu.addEventListener('pointercancel',()=>{stroke=null;},options);
  menu.addEventListener('pointerup',event=>{
    if(!stroke||stroke.id!==event.pointerId)return;
    const {x,y,from}=stroke;
    stroke=null;
    const dx=event.clientX-x,dy=event.clientY-y;
    if(Math.abs(dx)>=44&&Math.abs(dx)>Math.abs(dy)*1.6)switchTo(from+(dx<0?1:-1));
  },options);
  const preference=()=>pause(reduced.matches);
  const visibility=new MutationObserver(run);
  visibility.observe(modal,{attributes:true,attributeFilter:['open']});
  visibility.observe(menu,{attributes:true,attributeFilter:['hidden']});
  document.addEventListener('visibilitychange',run,options);
  reduced.addEventListener('change',preference,options);
  toggle.addEventListener('click',()=>pause(!paused),options);
  controls.querySelector('.title-prev').addEventListener('click',()=>switchTo(current-1),options);
  controls.querySelector('.title-next').addEventListener('click',()=>switchTo(current+1),options);
  controls.addEventListener('keydown',event=>{
    if(event.key!=='ArrowRight'&&event.key!=='ArrowLeft')return;
    event.preventDefault();
    switchTo(current+(event.key==='ArrowRight'?1:-1));
    if(index.contains(event.target))index.children[current]?.focus();
  },options);
  return {
    choose(night,film){
      const list=titlePlaces(night,film);
      if(disposed||places===list)return;
      stroke=null;
      places=list;
      cycle=0;
      index.replaceChildren(...places.map(({place,action},i)=>{
        const button=document.createElement('button');
        button.type='button';
        button.dataset.titleScene=i;
        button.title=place;
        button.setAttribute('aria-label',place+' · '+action);
        button.addEventListener('click',()=>switchTo(i));
        return button;
      }));
      switchTo(0);
      reel.hidden=false;
      run();
    },
    stop(){
      disposed=true;
      cancelAnimationFrame(raf);
      visibility.disconnect();
      events.abort();
      stroke=null;
      previous=draw=null;
      canvas.width=canvas.height=0;
      deck.replaceChildren();
      reel.hidden=true;
      index.replaceChildren();
    }
  };
}
