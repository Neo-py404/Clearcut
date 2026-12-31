import {departMetro,metroStop,metroStops,metroLine,metroLines,metroRoute,metroSeconds,metroTiming,
  metroDestination,metroLink,metroOnboard,busConnection} from './metro.mjs';
import {islandPort,south} from './outer-islands.mjs';
import {serviceBoard} from './passenger-life.mjs';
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
        const flight=islandPort(pin.x,pin.z)!==south;
        const end=flight?south.desk:pin;
        const walk=end.id===p.id?0:Math.round(Math.hypot(p.x-end.x,p.z-end.z));
        const foot=flight||pin.id===south.desk.id?'Check-in · '+walk+' m':
          walk?'Dein Ziel · ca. '+walk+' m zu Fuss':'Dein Ziel';
        name.append(' ',node('span',(codes.childElementCount>1?'Im Zug bleiben · ':'')+foot,'rail-note'));
      }else if(p.id==='metro:air'&&!selected){
        name.append(' ',node('span','Inselflüge','rail-note'));
      }
      list.append(b);
    }
  }
  body.append(ticket,nav,list);
  show(null);
}

export function metroHud(element,s){
  const trip=serviceBoard(s);
  if(trip){
    const link=busConnection(s,trip.busStop);
    const change=link?'\n'+link.walk+' m zur '+link.service.id+' → '+link.to.label:'';
    routeBar(element,trip.hint+change,trip.color,trip.ratio);
    return;
  }
  if(!s.metro||s.unit!=='metro'){
    element.hidden=true;
    return;
  }
  const m=s.metro,t=metroTiming(s),aboard=metroOnboard(s);
  const service=t?.service||metroLine(metroStop(s.interior));
  const target=s.interior==='metro:air'&&m.arrived?' · Check-in':'';
  const end=m.ride?.path.at(-1),label=end?.id==='metro:air'?south.name:end?.label;
  const more=t&&t.next!==end?m.ride.path.length-m.ride.path.indexOf(t.next):0;
  const hint=t?service.id+' → '+(t.next===end?label:t.next.label):
    m.boarding?'Einsteigen …':
    m.arrived?(aboard?'Türen offen  ·  Aussteigen':'↑  Zum Ausgang'+target):
    s.z< -1.2?'↑  Zum Zug · Treppe hinunter':
    aboard?'Fahrziel wählen':Math.abs(s.x)>1.35?'Zur mittleren Tür':'↑  Durch die offene Tür';
  const k=t?t.ratio:m.arrived?(8.44-s.z)/18.88:(s.z+10.69)/17;
  const destination=t?(more?' · '+more+' Halte\nZiel · '+label:'')+' · '+t.seconds+' s':'';
  routeBar(element,hint+destination,swatch(service),k);
}
function routeBar(element,hint,color,k){
  element.hidden=false;
  const [title,line]=element.children;
  if(title.textContent!==hint)title.textContent=hint;
  if(element.style.getPropertyValue('--rail')!==color)element.style.setProperty('--rail',color);
  const transform='scaleX('+Math.min(1,Math.max(.01,k)).toFixed(3)+')';
  if(line.style.transform!==transform)line.style.transform=transform;
}
