import { icon } from './ui-art.mjs';
import { trustScore } from './social-credit.mjs';
import { storyRing, takeCall } from './campaign.mjs';
import { framing } from './moments.mjs';

const lessons=[
  ['.phone-button','phone','Handy','Aufträge kommen als Anruf. Tippe unten auf das Bild, um abzuheben.','P'],
  ['.quick-actions [data-panel="map"]','map','Karte','Tippe ein Ziel an. Die goldene Spur zeigt dir den Weg.','M'],
  ['#ammo','bag','Inventar','Wähle eine Waffe und lege sie auf einen Schnellplatz.','B'],
  ['#social-credits','trust','Social Credits','Hilf Leuten. Ab 60 teilen sie Wasser, ab 80 auch Essen.','']
];
const cap=(lo,n,hi)=>Math.max(lo,Math.min(n,hi));
const el=(tag,css,text)=>{
  const node=document.createElement(tag);
  if(css)node.className=css;
  if(text)node.textContent=text;
  return node;
};

// Each lesson points at the live control. A real app visit counts even if
// opened with a shortcut, and the player can keep walking or dismiss the tour.
export function homeLessons(s,bind,sound) {
  const hud=document.getElementById('hud');
  const tip=el('aside','home-tour'), head=el('strong'), label=el('p'), steps=el('div','tour-steps');
  const next=el('button','tour-next'), close=el('button','tour-close'), demo=el('button','tour-try','Öffnen');
  const group=el('div','tour-buttons');
  const dots=lessons.map(()=>el('i'));
  steps.append(...dots);
  group.append(steps,demo,next);
  tip.hidden=true;
  tip.id='home-tour';
  tip.setAttribute('aria-live','polite');
  close.setAttribute('aria-label','Einführung beenden');
  close.append(icon('close'));
  demo.type=close.type=next.type='button';
  tip.append(head,close,label,group);
  hud.append(tip);
  let anchor,index=0;
  function clear(){
    anchor?.classList.remove('tour-point');
    anchor=null;
    tip.hidden=true;
    index=0;
  }
  function advance(last=false){
    if(!s.film.tour)return;
    s.film.tour=last||s.film.tour>=lessons.length?0:s.film.tour+1;
    s.saveDue=true;
    clear();
  }
  bind(close,()=>advance(true));
  bind(next,()=>{sound.play('select');advance();});
  bind(demo,()=>anchor?.click());
  function place(){
    if(!anchor||tip.hidden)return;
    const r=anchor.getBoundingClientRect(), b=hud.getBoundingClientRect();
    const mid=r.left+r.width/2-b.left;
    const dx=cap(10,mid-tip.offsetWidth/2,b.width-tip.offsetWidth-10);
    const above=r.top-b.top>b.height/2;
    const row=hud.querySelector('.quick-actions').getBoundingClientRect();
    const low=anchor.id==='social-credits'?Math.max(row.bottom,r.bottom):r.bottom;
    const y=above?r.top-b.top-tip.offsetHeight-19:low-b.top+19;
    tip.style.left=dx+'px';
    tip.style.top=cap(8,y,b.height-tip.offsetHeight-8)+'px';
    tip.style.setProperty('--tour-pointer',cap(16,mid-dx,tip.offsetWidth-16)+'px');
    tip.classList.toggle('above',above);
  }
  window.addEventListener('resize',place);
  return function update(){
    const step=s.film.tour;
    if(!step||s.storyClip||s.inCar||s.arrest||s.emergency||s.jail||s.film.talking||s.aiming||framing(s)){
      if(anchor)clear();
      return;
    }
    if(step===index)return;
    const lesson=lessons[step-1];
    if(!lesson){advance(true);return;}
    const [selector,symbol,title,body,key]=lesson;
    const target=hud.querySelector(selector);
    if(!target||target.hidden)return;
    clear();
    index=step;
    anchor=target;
    anchor.classList.add('tour-point');
    head.replaceChildren(icon(symbol),title);
    if(key&&matchMedia('(any-pointer:fine)').matches)head.append(el('kbd','',key));
    label.textContent=body;
    if(symbol==='trust')label.prepend('Dein Ruf · '+trustScore(s)+'/100. ');
    dots.forEach((dot,i)=>dot.classList.toggle('done',i<step));
    steps.setAttribute('aria-label',step+' von '+lessons.length);
    next.replaceChildren(step===lessons.length?'Los':'Weiter',icon(step===lessons.length?'check':'next'));
    tip.hidden=false;
    place();
  };
}

export function visitLesson(s,kind){
  const selector=lessons[s.film.tour-1]?.[0];
  if(selector&&document.querySelector(selector)?.dataset.panel===kind){
    s.film.tour=s.film.tour===lessons.length?0:s.film.tour+1;
    s.saveDue=true;
  }
}

export function plotPhone(s,button,bind,phone,done){
  bind(button,()=>{
    if(storyRing(s)){
      if(takeCall(s))done();
    }else phone.open('calls',button,s.city.queued);
  });
  return ()=>{
    const film=storyRing(s);
    if(!film)return null;
    const busy=s.talkTarget||s.handsetOpen||s.arrest||s.defeat||s.police?.interview||s.jail||
      s.film.talking||s.film.keypad||s.emergency||s.storyClip||framing(s)||s.aiming;
    return busy?false:film;
  };
}
