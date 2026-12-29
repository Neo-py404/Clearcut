import {departMetro,metroStop,metroStops,metroLine,metroLines,metroRoute,metroSeconds,metroTiming,
  metroDestination,metroLink,metroOnboard} from './metro.mjs';
const swatch=line=>'#'+line.color.toString(16).padStart(6,'0');

function badges(node,path,line,here){
  const box=node('span',null,'rail-codes');
  const via=here.lines.includes(line?.id)?line.id:undefined;
  const services=path.length===0?[line||metroLine(here)]:path.slice(1)
    .map((_,i)=>metroLink(path,i+1,via))
    .filter((service,i,all)=>service!==all[i-1]);
  for(const service of services){
    const code=node('span',service.id,'rail-code');
    code.style.setProperty('--rail',swatch(service));
    if(box.childElementCount)box.append('›');
    box.append(code);
  }
  if(services.length>1)box.title='Durchgehend · Im Zug bleiben';
  return box;
}

export function metroPanel({state,body,node,button,changed,close}) {
  const here=metroStop(state.interior);
  if(!here||!state.metro||state.metro.ride){close();return;}
  const ticket=node('div',null,'rail-ticket');
  ticket.append(node('strong',here.label),node('span','Heute gratis'));
  const nav=node('div',null,'rail-tabs');
  const list=node('div',null,'rail-stops');
  const stops=[null,...metroLines];
  const lines=stops.map(line=>{
    const b=button(line?.id||'Alle',()=>show(line));
    b.setAttribute('aria-label',line?line.id+' · '+line.name:'Alle Stationen');
    b.style.setProperty('--rail',line?swatch(line):'#fff1d2');
    nav.append(b);
    return b;
  });
  const pin=state.journal?.waypoint,target=metroDestination(pin);
  function show(line){
    list.replaceChildren();
    lines.forEach((b,i)=>b.setAttribute('aria-pressed',String(line===stops[i])));
    const pins=[...(line?.stations||metroStops)].sort((a,b)=>
      Number(b===target)-Number(a===target)||(line?0:a.label.localeCompare(b.label,'de')));
    for(const p of pins){
      const path=metroRoute(here.id,p.id,line?.id);
      const selected=here===p;
      const b=button('',()=>{
        if(departMetro(state,p.id,Math.random,line?.id)){
          changed();
          close();
        }
      });
      b.dataset.destination=p.id;
      b.disabled=selected;
      const name=node('strong',p.label),codes=badges(node,path,line,here);
      if(codes.childElementCount>2)b.classList.add('rail-long');
      b.append(codes,name,node('small',selected?'Hier':Math.ceil(metroSeconds(path))+' s'));
      if(p===target){
        b.classList.add('rail-target');
        const walk=pin.id===p.id?0:Math.round(Math.hypot(p.x-pin.x,p.z-pin.z));
        name.append(' ',node('span',walk?'Dein Ziel · ca. '+walk+' m zu Fuss':'Dein Ziel','rail-note'));
      }
      list.append(b);
    }
  }
  body.append(ticket,nav,list);
  show(null);
}

export function metroHud(element,s){
  if(!s.metro||s.unit!=='metro'){
    element.hidden=true;
    return;
  }
  const m=s.metro,t=metroTiming(s),aboard=metroOnboard(s);
  const service=t?.service||metroLine(metroStop(s.interior));
  const hint=t?service.id+' → '+m.ride.path.at(-1).label+' · '+t.seconds+' s':
    s.z<-8.82&&!m.arrived?'↓  Treppe hinunter':
    m.arrived?(aboard?'Türen offen  ·  Aussteigen':'↑  Zum Ausgang'):
    aboard?'Fahrziel wählen':'↑  Durch die mittlere Tür';
  const color=swatch(service);
  element.hidden=false;
  const [title,line]=element.children;
  if(title.textContent!==hint)title.textContent=hint;
  if(element.style.getPropertyValue('--rail')!==color)element.style.setProperty('--rail',color);
  const k=t?t.ratio:m.arrived?(8.44-s.z)/18.88:(s.z+10.69)/17;
  line.style.transform='scaleX('+Math.min(1,Math.max(.01,k)).toFixed(3)+')';
}
