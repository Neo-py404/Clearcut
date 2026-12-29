import { workshops,repairs,finds,nearVenue,challengeFor,playMove,completeVenue,subjects,parcelPay,carryParcel,
         packageGoal,venueById,startSkate } from './city-atlas.mjs';
import { buildingFor,SCHOOL_ID } from './map.mjs';

const descriptions={
  order:'Tippe die Arbeitsschritte in der richtigen Reihenfolge an.',
  sort:'Sortiere die Zahlen von klein nach gross.',
  echo:'Präge dir die Folge ein und spiele sie nach.',
  beat:'Triff viermal den hellen Bereich in der Mitte.',
  switch:'Ein Schalter wechselt auch den rechts daneben. Der letzte ist mit dem ersten verbunden. Schalte alle ein.',
  pair:'Was passt zusammen? Finde die vier passenden Paare.',
  mix:'Nimm genau die bestellten Mengen. Eine Berührung entspricht einer Portion.',
  balance:'Bringe die Anzeige mit den Gewichten auf null.',
  quiz:'Lies den Tipp von Frau Aebi. Wähle eine Antwort.'
};
const money=p=>p.kind==='repair'?36:15+p.rank%7*3;
function routeClear(s,dest){
  if(s.journal.waypoint?.id===dest?.id)s.journal.waypoint=null;
}
export function showNeighbourhood(t){
  const {state:s,node,body,section,caption,line,button,changed,panel,routeButton}=t;
  const atlas=s.atlas;
  const home=buildingFor(s.interior||s.onRoof)?.door||s;
  const dist=p=>Math.hypot(home.x-p.x,home.z-p.z);
  const school={id:SCHOOL_ID,name:'Schule am Kai',...buildingFor(SCHOOL_ID).door};
  const goal=packageGoal(s);
  body.append(section('Unterwegs in Westkai'),caption(atlas.completed+' Schichten und Lektionen · '+atlas.routes.length+'/120 Paketrouten · '+atlas.found.length+'/50 Fundstücke'));
  body.append(button('Pinnwand und Ansichtskarten',()=>panel('walks'),'flag'));
  if(goal){
    body.append(line(goal.label,goal.name,routeButton(goal,'Zum Paket-Ziel')),button('Paket zurückgeben',()=>{
      routeClear(s,goal);atlas.parcel=null;changed();panel('neighbourhood');
    }));
  }
  body.append(line(school.name,'Mathe, Deutsch, Naturkunde und Geografie · '+atlas.lessons+' Lektionen',routeButton(school)));
  const switcher=node('div',null,'street-tabs'),results=node('div',null,'street-results');
  body.append(switcher,results);
  const options=['Orte','Pakete','Strassen','Funde'];
  function show(label){
    for(const b of switcher.children)b.setAttribute('aria-pressed',String(b.textContent===label));
    results.replaceChildren();
    if(label==='Funde'){
      const missing=finds.filter(p=>!atlas.found.includes(p.id)).sort((a,b)=>dist(a)-dist(b));
      if(missing.length){
        const p=missing[0];
        const place=[...workshops].sort((a,b)=>Math.hypot(a.x-p.x,a.z-p.z)-Math.hypot(b.x-p.x,b.z-p.z))[0];
        const d=Math.ceil(Math.hypot(place.x-p.x,place.z-p.z)/10)*10;
        const dir=(p.z>place.z?'nord':'süd')+(p.x>place.x?'östlich':'westlich');
        results.append(section('Spur · '+p.district),caption('Etwa '+d+' m '+dir+' von «'+place.name+'» glitzert etwas. Halte nach einem kleinen Päckli Ausschau.'),routeButton(place,'Zur Spur'));
      } else results.append(section('Alle 50 Fundstücke entdeckt!'));
      for(const id of atlas.found.slice().reverse()){
        const p=venueById(id);
        results.append(line(p.name,p.note,routeButton(p,'Ansehen')));
      }
      return;
    }
    let pins=label==='Strassen'?repairs.filter(p=>atlas.daily[p.id]!==s.day):
      label==='Pakete'?workshops.filter(p=>!atlas.routes.includes(p.id)):[...workshops];
    pins.sort((a,b)=>dist(a)-dist(b));
    if(!pins.length)results.append(caption(label==='Pakete'?'Alle Paketrouten erledigt.':'Die Fahrbahnen sind für heute repariert.'));
    let n=0;
    function more(){
      const batch=pins.slice(n,n+10);
      for(const p of batch){
        const active=atlas.daily[p.id]===s.day;
        const text=label==='Pakete'?p.parcel+' → '+workshops[p.rank^1].name+' · $'+parcelPay(p):
          p.verb+' · '+(active?'Heute erledigt':'$'+money(p));
        results.append(line(p.name,text,routeButton(p,Math.ceil(dist(p))+' m')));
      }
      n+=batch.length;
      if(n<pins.length){
        const next=button('Weitere Orte · '+n+' von '+pins.length,()=>{next.remove();more();},'add');
        results.append(next);
      }
    }
    more();
  }
  for(const label of options)switcher.append(button(label,()=>show(label)));
  show('Orte');
}
export function mountWorkshop(ctx,t){
  const {state:s,node,body,heading,section,caption,button,done,close,message}=t;
  const p=nearVenue(s);
  if(!p||p.id!==s.atlasId){close();return;}
  let frame,scheduled,ended=false,task,started=0,echo=false;
  const cancel=()=>{cancelAnimationFrame(frame);clearTimeout(scheduled);};
  const stop=()=>{ended=true;cancel();};
  function leave(){
    stop();
    close();
    done();
  }
  function finish(){
    if(ended||!task.done)return;
    if(!completeVenue(s,p,task.subject))return leave();
    ctx.effect('coin');
    leave();
  }
  function renderIntro(){
    heading.textContent=p.kind==='school'?'Schule am Kai':p.name;
    body.replaceChildren();
    if(p.kind==='school'){
      body.append(section('Frau Aebi · Unterricht'),caption('In jeder Lektion löst du vier Aufgaben. Für den ersten Abschluss pro Fach und Tag gibt es $32.'));
      for(const subject of Object.keys(subjects)){
        const completed=s.atlas.daily[subject]===s.day;
        body.append(button(subject+(completed?' · Üben':''),()=>start(subject),'book',completed?'':'gold'));
      }
    }else{
      const first=s.atlas.daily[p.id]!==s.day;
      body.append(section(p.host?p.host+' · '+p.category:'Werkhof · Strassenunterhalt'),caption(descriptions[p.mode]),
        button(p.verb+(first?' · $'+money(p):' · Üben'),()=>start(),'flag','gold'));
      if(p.type==='board'){
        const prize=s.atlas.daily['tricks-'+p.side]===s.day?'Üben':'$55';
        body.append(button('Skaterunde in 3D · '+prize,()=>{
          if(!startSkate(s,p))return message('Warte, bis die Fahndung vorbei ist.');
          leave();
        },'flag'));
      }
      if(p.kind==='workshop'&&!s.atlas.parcel&&!s.atlas.routes.includes(p.id)){
        const dest=workshops[p.rank^1];
        body.append(section('Kurierfahrt · '+p.parcel),caption('Bring das Paket zu «'+dest.name+'» im Quartier '+dest.district+'.'),
          button('Paket mitnehmen · $'+parcelPay(p),()=>{
            if(ended)return;
            if(!carryParcel(s,p))return message('Warte, bis die Fahndung vorbei ist.');
            ctx.effect('zip');
            leave();
          },'bag'));
      }
    }
    body.append(button('Zurück auf die Strasse',close));
    if(p.kind==='school')body.lastElementChild.textContent='Unterricht verlassen';
  }
  function start(subject){
    task=challengeFor(p,s.day,subject);
    heading.textContent=subject||p.verb;
    started=performance.now();
    ctx.effect('select');
    if(task.mode==='echo')playSequence();
    else render();
  }
  function playSequence(){
    if(ended||echo)return;
    echo=true;cancel();
    render();
    const h=body.querySelector('.workbench-readout');
    let i=0;
    const parts=[];
    function note(){
      if(ended)return;
      if(i>=task.answers.length){
        scheduled=setTimeout(()=>{echo=false;render();},680);
        return;
      }
      const key=task.answers[i++];
      parts.push(task.steps[key]);h.textContent=parts.join(' · ');
      ctx.effect('key'+key);
      scheduled=setTimeout(note,510);
    }
    note();
  }
  function phase(){
    return (performance.now()-started)%task.period/task.period;
  }
  function move(k){
    if(ended||echo||task.done)return;
    const good=playMove(task,k,task.mode==='beat'?phase():undefined);
    if(!good){
      ctx.effect('hunger');
      message(task.mode==='beat'?'Knapp daneben. Versuch den Takt noch einmal.':task.mode==='echo'?'Noch einmal ab dem ersten Ton.':'Versuch eine andere Auswahl.');
    }else ctx.effect(task.mode==='echo'?'key'+k:'select');
    if(task.done){finish();return;}
    render();
  }
  function render(){
    cancel();
    body.replaceChildren();
    const {mode,steps,progress,goal}=task;
    const card=node('div',null,'workbench');
    const summary=node('div',null,'workbench-summary');
    summary.append(node('span',p.name),node('strong',progress+' / '+goal));
    const readout=node('div',null,'workbench-readout');
    readout.setAttribute('aria-live','polite');
    card.append(summary,caption(descriptions[mode]),readout);
    body.append(card);
    const keys=node('div',null,'workbench-keys');
    card.append(keys);
    let labels=steps;
    if(mode==='quiz'){
      const [explanation,q]=task.questions[progress];
      card.insertBefore(caption(explanation),readout);
      readout.textContent=q;
      if(ctx.prefs.voice)ctx.speak(explanation+' '+q);
    }else if(mode==='beat'){
      const path=node('div',null,'beat-window'),needle=node('i');
      path.append(needle);card.insertBefore(path,keys);
      readout.textContent=steps[progress];
      keys.append(button('Jetzt',()=>move(0),'aim','gold'));
      const loop=()=>{
        needle.style.left=(phase()*100)+'%';
        frame=requestAnimationFrame(loop);
      };
      loop();
    }else if(mode==='balance'){
      readout.textContent='Abweichung  '+(task.load>0?'+':'')+task.load;
      labels=task.values.map(v=>v>0?'+'+v:String(v));
    }else if(mode==='switch'){
      readout.textContent='Alle vier Felder einschalten';
      labels=steps.map((v,i)=>v+' · '+(task.bits&(1<<i)?'An':'Aus'));
    }else if(mode==='pair')readout.textContent=task.keys[task.answers[progress]]+'  →  ?';
    else if(mode==='mix')readout.textContent=steps.map((v,i)=>task.remaining[i]&&task.remaining[i]+' × '+v).filter(Boolean).join(' · ');
    else if(mode==='echo')readout.textContent=echo?'Zuhören …':'Dein Einsatz · '+(progress+1)+' von '+goal;
    else readout.textContent=progress?steps.slice(0,progress).join(' → '):'Womit fängst du an?';
    if(mode!=='beat')for(const k of task.choices){
      const b=button(labels[k],()=>move(k));
      b.disabled=echo||['order','sort','pair'].includes(mode)&&task.answers.slice(0,progress).includes(k)||mode==='mix'&&!task.remaining[k];
      if(mode==='switch')b.setAttribute('aria-pressed',String(!!(task.bits&(1<<k))));
      keys.append(b);
    }
    if(mode==='echo'&&!echo)card.append(button('Folge wiederholen',playSequence,'radio'));
    body.append(button('Abbrechen',close));
  }
  renderIntro();
  return stop;
}
