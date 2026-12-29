// Only the final, labelled button touches the game. Switching modes previews
// a route, including transfers, without changing a waypoint or paying a fare.
import {drawTripPreview} from './district-map.mjs';
import {workIcon} from './shift-art.mjs';

// Durations here are seconds of player movement or waiting. Express rides
// jump the city clock without making the player wait that many seconds.
export function travelDuration(mode) {
  if(mode.time==null)return '–';
  const seconds=Math.ceil(mode.time);
  if(!seconds)return 'Sofort';
  const mins=Math.floor(seconds/60),rest=seconds%60;
  const label=[mins&&mins+' min',rest&&rest+' s'].filter(Boolean).join(' ');
  return (mode.id==='taxi'?'Sofort + ':'≈ ')+label;
}

export function renderTrip({node,body,button,panel},start,goal,modes,clear){
  const app=node('div',null,'trip-app');
  const overview=node('div',null,'trip-overview');
  const label=goal.name||goal.label||'Ziel';
  const title=node('div',null,'trip-title');
  title.append(workIcon('map'),node('strong',label));
  const map=button('',()=>panel('map',goal));
  map.className='trip-chart';
  map.setAttribute('aria-label','Grosse Karte · '+label);
  const canvas=node('canvas');
  canvas.width=408;
  canvas.height=150;
  canvas.setAttribute('aria-hidden','true');
  map.append(canvas);
  const meters=node('div',null,'trip-meters');
  overview.append(title,map,meters);
  const controls=node('div',null,'trip-controls');
  const choices=node('div',null,'trip-modes');
  choices.setAttribute('role','group');
  choices.setAttribute('aria-label','Verkehrsmittel');
  const route=node('div',null,'trip-route');
  const live=node('div',null,'sr-only');
  live.setAttribute('role','status');
  const details=node('details',null,'shift-info');
  const summary=node('summary','Details');
  const description=node('p');
  details.append(summary,description,node('p','Die Dauer zeigt deine Spielzeit inklusive Fussweg. Taxi und Expressbus überspringen die Fahrt.'));
  if(clear)details.append(button('Anschluss ausblenden',clear));
  controls.append(choices,route,details,live);
  app.append(overview,controls);
  body.append(app);

  const show=m=>{
    for(const b of choices.children)b.setAttribute('aria-pressed',String(b.dataset.mode===m.id));
    drawTripPreview(canvas,start,goal,m.via,m.id);
    meters.replaceChildren();
    const stats=[['timing',travelDuration(m)],['run',m.walk],['cash',m.cost]];
    for(const [icon,value] of stats){
      if(!value)continue;
      const item=node('span',value);
      item.prepend(workIcon(icon));
      meters.append(item);
    }
    const path=node('ol',null,'trip-steps');
    for(const [icon,name] of m.steps){
      const item=node('li');
      item.append(workIcon(icon),node('span',name));
      path.append(item);
    }
    route.replaceChildren(path);
    if(m.lock)route.append(node('p',m.lock,'trip-lock'));
    else if(m.action){
      m.action.classList.add('job-primary');
      route.append(m.action);
    }
    description.textContent=m.detail;
    live.textContent=[m.name,...stats.map(s=>s[1]),m.lock||m.action?.textContent].filter(Boolean).join(' · ');
  };
  for(const m of modes){
    const b=button('',()=>show(m));
    b.className='trip-mode';
    b.dataset.mode=m.id;
    b.setAttribute('aria-label',m.name);
    b.append(workIcon(m.icon),node('span',m.short||m.name));
    choices.append(b);
  }
  show(modes[start.inCar?1:0]);
}
