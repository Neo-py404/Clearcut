import { HOME_ID,buildingFor } from './map.mjs';
import { icon } from './ui-art.mjs';
import { loadHabitat, roomFor, boxHit } from './habitat.mjs';
import { fee, home, inFlat, jobs, objective, onSite, projectActor, projectFlat, readActor,
  readFlat, roomCode, seats, unlocked } from './coop-model.mjs';
import { peerAvailable,peerTransport } from './coop-peer.mjs';

const crews=new WeakMap();
const roles={courier:'Kurier',officer:'Polizei',hitman:'Hitman',robber:'Räuber'};
const errors={
  jobChanged:'Dieser Auftrag ist schon fertig. Wähle den nächsten Auftrag.',
  code:'Gib den sechsstelligen Code ein.', full:'Dieser Raum ist voll.', capacity:'Alle Räume sind belegt.',
  missing:'Raum nicht gefunden. Prüfe Code und Verbindungsart.', seat:'Dein Platz ist abgelaufen. Tritt erneut bei.',
  origin:'Der Server lässt diese Spielseite nicht zu.', rate:'Zu viele Anfragen. Warte kurz.',
  url:'Gib die HTTPS-Adresse deines Servers ohne Pfad ein.', site:'Geh zum markierten Ort und steig aus.',
  needPartner:'Für die Abgabe muss eine zweite Person mitmachen.', closed:'Raum geschlossen.',
  offline:'Keine Verbindung. Prüfe das Netz oder wechsle die Verbindungsart.',
  unsupported:'Dieser Browser unterstützt keine direkte WebRTC-Verbindung. Wählt „Lokal“ im selben Netzwerk oder einen gemeinsamen Server.',
  local:'Kein Raumdienst auf dieser Seite. Wähle Online oder einen eigenen Server.',
  packet:'Ungültige Antwort. Prüfe die Version des Spiels.'
};
const fail=reason=>Object.assign(new Error(reason),{reason});
const textFor=err=>Object.hasOwn(errors,err?.reason)?errors[err.reason]:errors.offline;
const round=n=>Math.round(n);

const seatColors=['#7df1d2','#ff9750','#ceadff','#ffcc55'];
export function teamPositions(room){
  const points=[];
  for(const m of room.members){
    if(m.away||m.id===room.id)continue;
    // Interior coordinates are local to a room. Map the street entrance
    // instead, skipping places without a known street address.
    const point=m.actor.interior?buildingFor(m.actor.interior)?.door:m.actor;
    if(point)points.push({id:'crew-'+m.id,name:seats[m.id],color:seatColors[m.id],x:point.x,z:point.z});
  }
  return points;
}

// This route lives for one team step. It never overwrites a journal pin.
export function teamRoute(goal){
  if(!goal)return null;
  if(goal.place===home){
    const {x,z}=buildingFor(HOME_ID).door;
    return {x,z,id:HOME_ID,teamHome:true,label:'Team · Abgeben',name:'Wohnung 101 · Marktgasse 17'};
  }
  const {x,z,id,name}=goal.place;
  return {x,z,id,name,label:'Team · '+goal.item+' '+goal.action};
}

export function crewFigures(s,dt,playerFigure) {
  const crew=crews.get(s) || crews.get(s.life);
  if(!crew)return [];
  crew.figure=playerFigure;
  const figures=[];
  for(const [id,remote] of crew.actors){
    const {actor:a}=remote;
    if((s.interior||'')!==a.interior || (s.unit||'')!==a.unit || Math.hypot(s.x-a.x,s.z-a.z)>100){
      remote.label.hidden=true;
      continue;
    }
    const old=remote.draw;
    const snap=!old || old.interior!==a.interior || old.unit!==a.unit || Math.hypot(old.x-a.x,old.z-a.z)>6;
    const mix=snap?1:1-Math.exp(-17*Math.max(0,dt||0));
    const f={...a,id:'crew-'+id,kind:'player',variant:id+1,seated:a.pose==='sit',gameGear:'none'};
    if(!snap){
      for(const key of ['x','y','z'])f[key]=old[key]+(a[key]-old[key])*mix;
      const turn=a.heading-old.heading;
      f.heading=old.heading+Math.atan2(Math.sin(turn),Math.cos(turn))*mix;
    }
    remote.draw=f;
    const {x,y}=crew.world.projectSpot(f,f.pose==='sit'?1.65:2.08);
    const visible=x>.05 && x<.95 && y>.1 && y<.92 && crew.world.projectActor(f).y>y;
    remote.label.hidden=!visible;
    if(visible)remote.label.style.transform='translate3d('+round(x*innerWidth)+'px,'+round(y*innerHeight)+'px,0) translate(-50%,-100%)';
    figures.push(f);
  }
  return figures;
}

function relay(origin) {
  return {close(){},async send(route,body) {
    const controller=new AbortController();
    const timer=setTimeout(()=>controller.abort(),4800);
    try{
      const r=await fetch(origin+'/api/westkai/'+route,{
        method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),
        credentials:'omit',referrerPolicy:'no-referrer',signal:controller.signal,redirect:'error',
        keepalive:route==='leave',cache:'no-store'
      });
      if(!r.headers.get('content-type')?.startsWith('application/json'))throw fail('local');
      const data=await r.json();
      if(!r.ok)throw fail(data.error);
      return data;
    } finally {clearTimeout(timer);}
  }};
}

function parseFrame(data) {
  if(!Number.isInteger(data?.id) || !seats[data.id] || !Number.isSafeInteger(data.seq) ||
      !Number.isSafeInteger(data.paid) || data.paid<0 || !Number.isInteger(data.job) || !jobs[data.job] ||
      !Array.isArray(data.members) || data.members.length>seats.length || typeof data.host!=='boolean' ||
      typeof data.code!=='string'||!roomCode.test(data.code) ||
      (data.host?data.flat!=null:!readFlat(data.flat)))throw fail('packet');
  const seen=new Set();
  for(const m of data.members) {
    if(!Number.isInteger(m?.id) || !seats[m.id] || seen.has(m.id) || !readActor(m.actor) ||
       m.task!=null && (!Number.isInteger(m.task.slot) || !seats[m.task.slot] ||
         typeof m.task.collected!=='boolean' || typeof m.task.delivered!=='boolean' ||
         m.task.delivered&&!m.task.collected))throw fail('packet');
    m.actor=readActor(m.actor);
    // Online hosts receive objects directly from the in-tab room. Keep
    // the previous frame independent while the room advances its tasks.
    if(m.task)m.task={slot:m.task.slot,collected:m.task.collected,delivered:m.task.delivered};
    seen.add(m.id);
  }
  if(!seen.has(data.id))throw fail('packet');
  return data;
}

// A remote room never grants an arbitrary balance. Only an assignment the
// local player took, collected and handed in can earn the fixed fee.
export function checkedFrame(frame,previous,packet,creating=false) {
  const next=parseFrame(frame);
  const task=next.members.find(m=>m.id===next.id).task;
  if(!previous){
    if(next.host!==creating||next.seq!==0||next.paid!==0||task)throw fail('packet');
    return next;
  }
  if(next.id!==previous.id||next.code!==previous.code||next.seq!==previous.seq+1||
     previous.host&&!next.host||next.paid<previous.paid||next.paid>previous.paid+1)throw fail('packet');
  const prior=previous.members.find(m=>m.id===previous.id).task;
  const target=objective(previous.job,prior);
  const handed=target&&packet?.action==='hand'&&onSite(packet.actor,target.place);
  const collected=prior?.collected||handed;
  const delivered=prior?.delivered||prior?.collected&&handed;
  if(next.paid>previous.paid&&(!delivered||task))throw fail('packet');
  if(task){
    if((!prior&&packet?.action!=='take')||(prior&&(prior.slot!==task.slot||next.job!==previous.job))||
       task.collected&&!collected||task.delivered&&!delivered)throw fail('packet');
  }
  return next;
}

function useFlat(state,flat,revision,seat) {
  const wasGuest=!!state.crewFlat;
  if(flat){
    const view=loadHabitat({finishes:{[HOME_ID]:flat.finish},furnishings:{[HOME_ID]:flat.items}});
    Object.defineProperty(state,'crewFlat',{configurable:true,value:{id:HOME_ID,seat,
      items:view.furnishings[HOME_ID],finish:view.finishes[HOME_ID],revision:'/visit-'+revision}});
  }else if(wasGuest)delete state.crewFlat;
  else return;
  state.roomCache=null;
  if(!inFlat(state))return;
  // A changed layout can occupy the old seat. The flat has a guaranteed clear aisle.
  if(state.seat?.id?.startsWith('own:'))state.seat=null;
  if(!state.seat && roomFor(state).fixtures.some(f=>boxHit(state.x,state.z,.37,f)))state.x=0;
}

export function createCoop({state,save,say,world}) {
  let link=null,room=null,timer,panelUpdate,identity,flatKey,revision=0,action,failures=0;
  const hosted=document.documentElement.dataset.hosting==='static'||location.hostname.endsWith('.github.io');
  let mode=hosted?'online':'local';
  let code='',server='',busy=false,status='',paid=0,goal=null,posting=false;
  const target=document.getElementById('crew-target');
  function paint(blocked){
    const near=goal&&!blocked&&!failures&&!state.inCar&&onSite(state,goal.place);
    if(!near){
      if(!target.hidden){target.hidden=true;delete target.dataset.action;}
      return;
    }
    const label=goal.item+' '+goal.action;
    if(target.dataset.action!==label){
      target.dataset.action=label;
      target.lastElementChild.textContent=label;
      target.setAttribute('aria-label','Team · '+label);
    }
    target.hidden=false;
    target.disabled=!!action||posting;
  }
  function command(cmd){
    if(!link||!room||action||posting||failures)return;
    action=cmd;
    status='';
    refresh();
  }
  function deliver(){
    if(goal&&!target.hidden&&!target.disabled&&!state.inCar&&onSite(state,goal.place))command('hand');
  }
  const crew={actors:new Map(),world};
  function clearActors(){
    for(const remote of crew.actors.values())remote.label.remove();
    crew.actors.clear();
  }
  const notify=text=>say({type:'notification',text});
  const figure=()=>projectActor(state,crew.figure?.(state) || {...state,y:0,pose:'idle'});
  function refresh(){panelUpdate?.();}
  function leave(message='') {
    clearTimeout(timer);
    const active=link;
    if(active && identity && !busy && !failures)
      active.send('leave',identity).catch(()=>{}).finally(()=>active.close());
    else active?.close();
    crews.delete(state);
    crews.delete(state.life);
    clearActors();
    useFlat(state,null);
    link=room=identity=flatKey=action=null;
    goal=null;
    delete state.crewGuide;
    posting=false;
    paint(true);
    paid=failures=0;
    busy=false;
    status=message;
    refresh();
  }
  window.addEventListener('pagehide',()=>leave());

  function apply(frame,packet,creating) {
    if(!unlocked(state))return leave();
    const next=checkedFrame(frame,room,packet,creating);
    if(next.code!==identity.code)throw fail('packet');
    const signature=JSON.stringify(next.flat);
    if(signature!==flatKey){
      useFlat(state,next.host?null:readFlat(next.flat),++revision,next.id);
      flatKey=signature;
    }
    for(const m of next.members){
      if(m.id===next.id || m.away)continue;
      if(!crew.actors.has(m.id)){
        if(room)notify(seats[m.id]+' ist da.');
        const label=document.createElement('span');
        label.textContent=seats[m.id];
        label.className='crew-name';
        label.dataset.seat=m.id;
        label.hidden=true;
        document.getElementById('hud').append(label);
        crew.actors.set(m.id,{label});
      }
      crew.actors.get(m.id).actor=m.actor;
    }
    for(const [id,remote] of crew.actors)if(!next.members.some(m=>m.id===id&&!m.away)){
      remote.label.remove();
      crew.actors.delete(id);
    }
    if(next.paid>paid){
      paid=next.paid;
      state.money+=fee;
      save();
      notify('Gemeinsam geschafft · +$'+fee);
      status='Auftrag geschafft · +$'+fee;
    }
    if(failures)status='Wieder verbunden.';
    failures=0;
    if(next.warning)status=textFor({reason:next.warning});
    if(action && room && next.job!==room.job){action=null;status=errors.jobChanged;}
    room=next;
    posting=false;
    const nextGoal=objective(room.job,room.members.find(m=>m.id===room.id).task);
    if(nextGoal?.place!==goal?.place){
      if(nextGoal)Object.defineProperty(state,'crewGuide',{value:teamRoute(nextGoal),configurable:true});
      else delete state.crewGuide;
    }
    goal=nextGoal;
    refresh();
  }

  async function sync(retry) {
    const active=link;
    if(!room || !active)return;
    if(!unlocked(state))return leave();
    const packet=retry || {...identity,seq:room.seq+1,actor:figure(),
      flat:room.host?projectFlat(state):undefined,action};
    posting=!!packet.action;
    action=null;
    try{
      const frame=await active.send('sync',packet);
      if(active!==link)return;
      apply(frame,packet);
      if(link)timer=setTimeout(()=>sync(),document.hidden?1000:90);
    }catch(err){
      if(active!==link)return;
      if(['seat','missing','packet','sequence','closed'].includes(err.reason) || ++failures>=6){
        const text=textFor(err);
        leave(text);
        notify(text);
        return;
      }
      if(failures===1){clearActors();status='Verbindung unterbrochen · Neuer Versuch …';refresh();}
      timer=setTimeout(()=>sync(packet),Math.min(4000,500*failures));
    }
  }

  async function start(route) {
    if(!unlocked(state) || link)return;
    let url;
    if(route==='join' && !roomCode.test(code)){status=errors.code;refresh();return;}
    if(mode==='custom'){
      try{url=new URL(server);}catch{}
      if(url?.protocol!=='https:' || url.href!==url.origin+'/'){status=errors.url;refresh();return;}
    }
    const active=link=mode==='online'?peerTransport():relay(url?.origin || location.origin);
    busy=true;
    status='Verbinde …';
    refresh();
    try{
      const data=await active.send(route,{code,actor:figure(),flat:route==='create'?projectFlat(state):undefined});
      if(active!==link)return;
      if(typeof data?.key!=='string' || !/^[0-9a-f]{48}$/.test(data.key) ||
         route==='join' && data.code!==code)throw fail('packet');
      identity={code:data.code,key:data.key};
      code=data.code;
      busy=false;
      status='';
      crews.set(state,crew);
      crews.set(state.life,crew);
      apply(data,null,route==='create');
      if(link)timer=setTimeout(()=>sync(),25);
    }catch(err){if(link===active)leave(textFor(err));}
  }

  function panel(body,close) {
    const view=document.createElement('section');
    view.className='crew-panel';
    body.append(view);
    let last;
    function add(tag,content,cls,parent=view) {
      const n=document.createElement(tag);
      if(content)n.textContent=content;
      if(cls)n.className=cls;
      parent.append(n);
      return n;
    }
    function button(label,fn,parent=view,style='') {
      const b=add('button',label,'game-button '+style,parent);
      b.type='button';
      b.onclick=fn;
      return b;
    }
    function field(label,value,oninput,type='text') {
      const wrapper=add('label',label);
      const input=add('input','','',wrapper);
      Object.assign(input,{type,value,autocomplete:'off',spellcheck:false});
      input.oninput=()=>oninput(input);
      return input;
    }
    function mark(p) {
      if(p===goal?.place)state.journal.waypoint=null;
      else state.journal.waypoint={x:p.x,z:p.z,name:p.name,label:p.name,id:p.id};
      close();
      notify('Wegpunkt · '+p.name);
    }
    function render() {
      const key=JSON.stringify([mode,busy,status,action,room?.host,room?.job,
        room?.members.map(m=>[m.id,m.actor.role,m.actor.interior,m.actor.unit,m.away,m.task])]);
      if(key===last)return;
      last=key;
      view.replaceChildren();
      if(!unlocked(state)){
        add('strong','Noch gesperrt');
        add('p','Alle müssen in „Brutal“ den Banküberfall abschliessen und einen Beruf wählen. Die friedliche Pizzaroute bleibt ein Einzelspiel.');
        return;
      }
      if(status)add('p',status,'crew-status').role='status';
      if(busy){button('Abbrechen',()=>leave());return;}
      if(!room){
        const tabs=add('div','','crew-tabs');
        for(const [id,label] of [['local','Lokal'],['online','Online'],['custom','Server']]){
          if(hosted&&id==='local')continue;
          const tab=button(label,()=>{mode=id;status='';refresh();},tabs);
          tab.setAttribute('aria-pressed',String(mode===id));
        }
        if(mode==='online'&&!peerAvailable()){
          const help=hosted?'WebRTC fehlt in diesem Browser. Öffne das Spiel in einem Browser mit WebRTC oder verbinde dich über „Server“.':errors.unsupported;
          add('p',help,'crew-status').role='status';
          return;
        }
        const intro=add('strong','Wohnung 101 · 2 bis 4 Spieler','crew-intro');
        intro.prepend(icon('contacts'));
        add('p',mode==='local'?'Öffnet denselben StudyFlow-Server in eurem lokalen Netz.':
          mode==='online'?'Beim Verbinden sehen PeerJS Cloud, Google STUN und Mitspieler deine IP-Adresse. Teile den Code privat. Der Gastgeber bleibt im Spiel.':
          'Nutzt denselben vertrauenswürdigen HTTPS-Server. Er erhält eure Spielfiguren und die Einrichtung von Wohnung 101.');
        if(mode==='custom')field('Eigener Server',server,i=>server=i.value.trim(),'url').placeholder='https://…';
        button('Raum eröffnen',()=>start('create'),view,'crew-primary').prepend(icon('add'));
        const input=field('Raumcode',code,i=>{code=i.value.toUpperCase().replace(/[^A-Z2-9]/g,'');i.value=code;});
        input.maxLength=6;
        input.placeholder='ABC234';
        input.autocapitalize='characters';
        input.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();start('join');}};
        button('Beitreten',()=>start('join')).prepend(icon('next'));
        add('p','Ihr teilt Position, Kleidung und die Wohnung des Gastgebers. Geld, Karriere und Spielstand bleiben bei dir.','crew-legal');
        return;
      }
      const header=add('div','','crew-code');
      add('span',mode==='online'?'Online':mode==='local'?'Lokal':'Server','',header);
      add('strong',room.code,'',header);
      button('Kopieren',async()=>{
        try{await navigator.clipboard.writeText(code);status='Code kopiert.';}
        catch{status='Code zum Teilen · '+code;}
        refresh();
      },header);
      const me=room.members.find(m=>m.id===room.id);
      const joined=room.members.filter(m=>m.task).length;
      for(const m of room.members){
        const row=add('div','','crew-member');
        const item=m.task && jobs[room.job].items[m.task.slot];
        const person=add('strong',seats[m.id]+(me===m?' · du':''),'crew-person',row);
        person.dataset.seat=m.id;
        add('span',m.away?'Verbindung …':m.task?.delivered?'Abgegeben':m.task?(m.task.collected?'✓ ':'')+item:roles[m.actor.role]+' · solo','',row);
        if(m!==me && !m.away){
          const location=inFlat(m.actor)?'Wohnung':m.actor.interior?'Im Gebäude':'Orten';
          button(location,()=>mark(inFlat(m.actor)?home:{...room.members.find(a=>a.id===m.id).actor,
            name:seats[m.id],id:'crew-'+m.id}),row).disabled=!!m.actor.interior&&!inFlat(m.actor);
        }
      }
      const ticket=add('strong',jobs[room.job].title+' · $'+fee+' pro Person','crew-intro');
      ticket.prepend(icon(['food','bag','camera'][room.job]||'flag'));
      if(!me.task){
        add('p','Holt je einen Teil und bringt ihn in Wohnung 101. Eigene Missionen könnt ihr parallel spielen.');
        const steps=add('div','','crew-steps');
        for(const [kind,label] of [['contacts','Team'],['pin','Abholen'],['house','101']]){
          const step=add('span',label,'',steps);
          step.prepend(icon(kind));
          if(kind!=='house')steps.append(icon('next'));
        }
        button(joined?'Auftrag beitreten':'Gemeinsam starten',()=>command('take'),view,'crew-primary');
      }else if(goal){
        const here=onSite(figure(),goal.place);
        add('p',goal.item+' '+goal.action+' · '+(goal.place===home?'Wohnung 101':goal.place.name)+
          (here?'':' · Tippe am Ziel auf die Teamtaste.'));
        if(here)button(goal.item+' '+goal.action,()=>command('hand'),view,'crew-primary');
        else button('Ziel markieren',()=>mark(goal.place),view,'crew-primary').prepend(icon('pin'));
      }else add('p','Dein Teil ist da. Warte auf die anderen.');
      if(me.task)button('Zurück zu Solo',()=>command('drop'));
      add('p','Marktgasse 17 · Wohnung 101. '+(room.host?'Du richtest sie für alle ein.':'Deine eigene Einrichtung bleibt gespeichert.'));
      const footer=add('div','','crew-tabs');
      button('Wohnung markieren',()=>mark(home),footer);
      button('Raum verlassen',()=>leave(),footer);
    }
    panelUpdate=render;
    render();
    return ()=>{panelUpdate=null;};
  }
  return {panel,leave,paint,deliver,busy:()=>!!(room||link),available:()=>unlocked(state),positions:()=>room?teamPositions(room):null};
}
