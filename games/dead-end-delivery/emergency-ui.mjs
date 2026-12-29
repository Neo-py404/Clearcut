import { chooseTreatment, fee, theatreTime } from './emergency.mjs';

const clamp=v=>Math.max(0,Math.min(1,v));
const set=(el,text)=>{if(el.textContent!==text)el.textContent=text;};
const el=id=>document.getElementById(id);

export function emergencyUI(s,sound){
  const frame=el('emergency'), reading=el('aid-reading'), label=el('aid-label');
  const clock=el('aid-clock'), badge=el('fatal-mark'), actions=frame.querySelector('.aid-choices');
  const stay=el('aid-stay'), leave=el('aid-leave');
  let previous='',lastBeat=-1;
  function choose(which){
    if(!frame.hidden&&!actions.hidden&&chooseTreatment(s,which))sound.play('key2');
  }
  stay.addEventListener('click',()=>choose('stay'));
  leave.addEventListener('click',()=>choose('leave'));
  function showSkull(world){
    const hit=s.lastFatality,age=s.time-(hit?.at??-10);
    if(age>1.25)s.lastFatality=null;
    if(!hit||s.rating!=='brutal'||s.emergency||age<0||age>1.25||
        hit.interior!==s.interior||hit.unit!==s.unit){badge.setAttribute('hidden','');return;}
    const p=world.projectSpot(hit,.58+.25*age);
    if(!(p.x>0&&p.x<1&&p.y>0&&p.y<1&&p.z>0)){badge.setAttribute('hidden','');return;}
    badge.removeAttribute('hidden');
    badge.style.left='calc('+p.x*100+'% '+(p.x>.75?'-':'+')+' 42px)';
    // Keep the marker beside the reticle, clear of the dispatch banner.
    badge.style.top=(s.aiming&&p.y>.28?Math.max(.434,p.y):p.y)*100+'%';
    badge.style.transform='translate(-50%,-60%) scale('+(1+.38*clamp(1-age*6))+')';
    badge.style.opacity=clamp((1.25-age)*3.2);
  }
  function render(world,touch){
    if(s.lastFatality||!badge.hasAttribute('hidden'))showSkull(world);
    const e=s.emergency;
    if(!e){
      if(previous){frame.hidden=true;previous='';}
      return;
    }
    if(e.phase!==previous){
      previous=e.phase;frame.hidden=false;frame.dataset.phase=previous;lastBeat=-1;
    }
    const age=s.time-e.since, field=previous==='street'||previous==='transfer';
    const theatre=previous==='surgery'||previous==='sleep';
    const time=theatreTime+(e.confirm?3:0);
    const closing=previous==='transfer'||previous==='sleep';
    const shade=closing?clamp(age/.91):field?0:clamp(1-age/.86);
    frame.style.setProperty('--shade',shade.toFixed(3));
    const choosing=previous==='surgery'&&age>=1.1;
    if(choosing===actions.hidden)actions.hidden=!choosing;
    if(!actions.hidden){
      set(stay,(touch?'':'E · ')+'Bleiben · $'+fee(s));
      set(leave,(touch?'':'X · ')+(e.confirm?'Wirklich fliehen? · 24 ♥':'Fliehen'));
      leave.toggleAttribute('data-confirm',!!e.confirm);
    }
    if(field){
      const v=e.call?.vehicle;
      const treating=v?.phase==='treat'||v?.phase==='carry';
      const distance=v&&Math.hypot(v.x-s.x,v.z-s.z);
      set(label,treating?'Erste Hilfe':v?.phase==='approach'?'Sanitäter vor Ort':
        v?.air?'Luftrettung unterwegs':'Rettung unterwegs');
      set(reading,Math.ceil(s.health)+' ♥'+(!treating&&distance>4&&!s.interior?' · '+Math.ceil(distance)+' m':''));
    }else if(theatre){
      set(label,e.confirm?'Ohne Behandlung?':'Spital Westkai · OP 02');
      set(reading,closing?'':Math.max(0,Math.ceil(time-age))+' s');
    }else {
      set(label,e.escaped?'Früher Aufbruch':'Zimmer 307');
      set(reading,(e.escaped?'24':'100')+' ♥ · −$'+fee(s));
    }
    if(clock.hidden===(previous==='surgery'))clock.hidden=previous!=='surgery';
    if(!clock.hidden)clock.style.transform='scaleX('+clamp(1-age/time)+')';
    const beat=Math.floor(age/(field?1.1:1.55));
    if(!closing&&beat!==lastBeat&&shade<.52&&previous!=='release'){
      lastBeat=beat;
      sound.play(field?'heartbeat':'key2');
    }
  }
  return {render,choose};
}
