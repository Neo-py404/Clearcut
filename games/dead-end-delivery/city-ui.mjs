import {showFeed} from './caller-feed.mjs';
import { nextOrder,takeOrder,nordGoal } from './nordglas.mjs';
import { offerBranch,showBranchCall } from './bank-broadcast.mjs';
import {acceptJob,cityAction,cityGoal,canTakeShift,incomingCall,phoneJobs as jobs,jobsFor,storyMessage,useCity,bonusTime,finishHoops} from './city-live.mjs';
import {callableFriends,favourRoute,friendshipHint,gathering,personalReply,socialOptions,socialAction} from './district-life.mjs';
import {filmObjective} from './campaign.mjs';
import {startContract,startStorm,professionGoal} from './profession.mjs';
import {pendingShift,shiftCall} from './career-calls.mjs';
import {travelStrip} from './shift-ui.mjs';
import {homeLessons,plotPhone} from './first-steps.mjs';
import {sponsoredPickup} from './transit.mjs';

export function createCityUI({state:s,phone,done,sound,bindAction}){
  const call=document.getElementById('incoming'), action=document.getElementById('city-action');
  const strip=document.getElementById('job-strip'), fuel=document.getElementById('fuel-guide');
  let previous;
  const updateCall=plotPhone(s,call,bindAction,phone,done);
  const tour=homeLessons(s,bindAction,sound);
  bindAction(action,()=>{
    const id=cityAction(s)?.[0];
    if(!id || action.dataset.id!==id)return;
    if(id==='hoops'||id==='garage'||id==='refuel') phone.open(id==='hoops'?'hoops':'garage',action);
    else if(useCity(s,id))done();
  });
  return ()=>{
    tour();
    const film=updateCall(), j=film??incomingCall(s);
    const show=film||j && (storyMessage(j.id)||canTakeShift(s)&&(j.work||jobsFor(s).includes(j))) && !s.stars && !s.talkTarget && !s.interior && !s.aiming && !s.customCast && !s.onTrain && !(s.wheelUntil>s.time);
    call.hidden=!show;
    if(show && previous!==j.id) {
      previous=j.id;
      call.querySelector('canvas')?.remove();
      call.prepend(callerPortrait(j.who,'').querySelector('canvas'));
      call.querySelector('strong').textContent=j.who;
      call.querySelector('small').textContent=j.name+' · Annehmen';
      call.setAttribute('aria-label',j.who+' · '+j.name+' · Anruf annehmen');
      sound.play('ring');
    }
    if(!j) previous=null;
    const offer=cityAction(s);
    action.hidden=!offer || offer[0]==='refuel' && !fuel?.hidden && fuel?.dataset.mode==='fill';
    if(offer && (action.dataset.id!==offer[0] || action.textContent!==offer[1])){
      action.dataset.id=offer[0];action.textContent=offer[1];
    }
    const goal=cityGoal(s);
    strip.hidden=!goal||s.interior||!!s.talkTarget||!!s.stars||!!s.swing||!!s.crossing;
    if(!strip.hidden) {
      const left=bonusTime(s);
      const text=jobs.find(entry=>entry.id===s.city.job).name+' · '+goal.progress+(left?' · +$20 in '+left+' s':'');
      if(strip.textContent!==text)strip.textContent=text;
    }
  };
}

// The original canvas is also the thumbnail and low-data fallback.
function callerPortrait(name,text,level) {
  const wrap=document.createElement('div'), image=document.createElement('canvas');
  wrap.className='video-call';
  const full=document.createElement('button'), words=document.createElement('span'), unseen=document.createElement('span');
  full.type='button';
  full.setAttribute('aria-label',text);
  full.title='Antippen, um den ganzen Text zu lesen';
  image.width=80;image.height=52;image.setAttribute('aria-hidden','true');
  full.append(words,unseen);wrap.append(image,full);
  const feed=text?showFeed(wrap,name):null;
  if(feed)requestAnimationFrame(()=>{if(wrap.isConnected)feed.play();else feed.dispose();});
  const g=image.getContext('2d');
  let seed=0;
  for(const c of name)seed=(seed*31+c.charCodeAt(0))>>>0;
  const i=({Kira:0,Nela:1,Vera:2,Mara:2,Tobi:3,Lea:4,Fina:5,Liv:6,Leitstelle:7,Hafenzoll:8})[name]??(seed%9);
  const [skin,cheek,hair,coat,accent,sky]=[
    ['f0ad78','bf6a55','432d54','216c70','69f1c8','ffae76'],
    ['cf8859','93503d','262539','6a3882','ffd65e','bb86cd'],
    ['ffd0a0','cf8567','8e5148','846697','efd8ff','80cbd2'],
    ['c98763','954936','362133','305997','72b3f9','92b1e1'],
    ['ac6048','783f37','241c32','c45736','ffd96e','fad17a'],
    ['ffce98','cc7954','ac4236','2b605b','85eedd','e0716c'],
    ['f9bf8a','cb7761','654363','187789','f1fced','a0deea'],
    ['b67550','7d4136','232135','243765','84bff3','738dbb'],
    ['ffdaa0','d48759','c0713f','24525c','e8bf50','84b7be']
  ][i];
  function rect(x,y,w,h,c){g.fillStyle='#'+c;g.fillRect(x,y,w,h);}
  function draw(t,speaking,energy){
    const ink='201f37', bob=speaking?Math.round(Math.sin(t/290)):0;
    rect(0,0,80,52,sky);
    rect(60,4,9,9,'fff3bc');
    for(let k=0;k<12;k++){
      const y=9+((seed+k*43)%24);
      rect(k*7,y,7,52-y,k%2?'344568':'536682');
      for(let j=y+3;j<42;j+=6)rect(k*7+2,j,3,2,(k+j)%3?'688893':'ffda82');
    }
    rect(0,38,80,14,'263554');
    for(let k=0;k<14;k++)rect(k*6,41+(k%3)*3,4,1,k%2?accent:sky);
    g.save();g.translate(0,bob);
    if(i%3!==0)rect(21,14,38,28,hair);
    rect(21,39,38,13,ink);rect(16,44,48,12,ink);rect(18,45,44,10,coat);
    rect(23,41,34,12,coat);rect(29,40,22,5,accent);rect(34,35,12,8,cheek);
    rect(37,42,6,4,skin);rect(39,46,2,7,accent);
    rect(24,9,32,23,ink);rect(27,31,26,5,ink);rect(32,35,16,4,ink);
    rect(22,22,36,6,cheek);rect(26,11,28,19,skin);rect(28,29,24,5,skin);rect(33,33,14,4,skin);
    rect(26,27,3,5,cheek);rect(50,27,3,5,cheek);rect(39,25,2,3,cheek);
    rect(25,6,30,9,hair);rect(30,3,20,6,hair);rect(23,11,6,10,hair);
    rect(51,9,5,12,hair);rect(28,12,8+i,4,hair);rect(30,6,14,2,cheek);
    if(i===0||i===5||i===6){rect(48,0,10,8,hair);rect(50,6,5,2,accent);}
    if(i===1||i===7||i===8){rect(24,7,32,6,coat);rect(22,12,36,2,accent);rect(38,6,4,5,accent);}
    if(i===3) {rect(30,32,20,3,hair);rect(33,34,14,3,hair);}
    for(const x of [31,44]){
      rect(x,17+(speaking?bob:0),6,1,hair);
      if(t%3120>2980)rect(x,22,5,1,ink);
      else{rect(x,20,5,5,'fff6eb');rect(x+1,20,3,5,ink);rect(x+2,20,1,1,'ffffff');}
    }
    const open=energy!=null?1+Math.round(3*energy):speaking?[1,3,4,2,1,2,4,1][Math.floor(t/84)%8]:1;
    rect(36,29,8,open,ink);
    if(open>2){rect(37,29,6,1,'fff6eb');rect(38,28+open,4,1,'d87166');}
    if(i===7||i===3){rect(23,18,3,9,accent);rect(24,27,2,4,ink);rect(24,30,10,2,ink);}
    g.restore();
    rect(3,3,2,2,'82ffbe');for(let v=0;v<4;v++)rect(68+v*2,7-v,1,1+v,'f1fafa');
  }
  const start=performance.now();
  const still=matchMedia('(prefers-reduced-motion:reduce)').matches;
  let complete=still,last=-100,voiced=!!level&&!still;
  full.addEventListener('click',()=>{complete=true;});
  function tick(now){
    const t=now-start;
    if(t-last>=62){
      const count=complete?text.length:Math.min(text.length,12+Math.floor(t/29));
      complete=count===text.length;
      words.textContent=text.slice(0,count);
      unseen.textContent=text.slice(count);
      const energy=voiced?level():null;
      voiced=energy!=null;
      if(!wrap.classList.contains('feed-on'))draw(t,voiced?energy>.08:!complete,energy);
      if(feed&&complete&&!voiced)feed.pause();
      last=t;
    }
    if(!complete||voiced)requestAnimationFrame(time=>{if(wrap.isConnected)tick(time);});
  }
  tick(start);
  return wrap;
}

export function mountCalls(ctx,t,requested) {
  const {state:s,say}=ctx;
  const level=ctx.prefs.voice?ctx.voiceLevel:null;
  const {body,button,line,caption,changed,close,section,panel,routeButton,message}=t;
  const d=s.city;
  const work=pendingShift(s);
  if(work&&work.id===requested){
    const {steps,pay}=work.mission;
    if(d.queued===work.id)d.queued='';
    d.offered=work.id;
    ctx.save();
    if(ctx.prefs.voice)ctx.speak(work.text,work.who);
    const route=travelStrip(t,steps,0);
    route.classList.add('offer-route');
    const actions=t.node('div',null,'call-decision');
    actions.append(button('Einsatz starten · $'+pay,()=>{
        if(!canTakeShift(s)||pendingShift(s)!==work||!startContract(s)){
          message('Beende zuerst die aktuelle Aufgabe oder Fahndung.');return;
        }
        close();ctx.done();
      },'flag','gold'),button('Auflegen',close));
    body.append(section(work.who+' · '+work.name),callerPortrait(work.who,work.text,level),route,actions);
    return;
  }
  const story=storyMessage(requested);
  if(story) {
    if(d.queued===story.id)d.queued='';
    ctx.save();
    if(ctx.prefs.voice)ctx.speak(story.text,story.who);
    body.append(section(story.who+' · am Telefon'),callerPortrait(story.who,story.text,level));
    if(story.branch)return offerBranch(t,story);
    if(story.id==='storm-order'||story.id==='nord-order'){
      const first=story.id==='storm-order';
      if(nextOrder(s)===story.id)body.append(button(first?'Zum Einsatz':'Ermittlung starten',()=>{
        if(first?!startStorm(s):!takeOrder(s)){
          message('Beende zuerst deinen aktuellen Auftrag.');return;
        }
        ctx.save();
        close();
      },'flag','gold'));
      else {
        const route=first?professionGoal(s):nordGoal(s);
        if(route)body.append(routeButton(route,'Aktuelles Ziel'));
      }
      body.append(button('Auflegen',close));
      return;
    }
    const goal=filmObjective(s);
    if(sponsoredPickup(s)&&
      ['no-bag','canal-empty','canal-paid','last-ride'].includes(story.id))
      body.append(button('Taxi auf Kira',()=>panel('taxi'),'car','gold'));
    if(goal)body.append(routeButton(goal,'Aktuelles Ziel'));
    if(story.id==='home')body.append(button('Fahrschule',()=>panel('journeys'),'car'));
    body.append(button('Auflegen',close));
    return;
  }
  if(typeof requested==='string' && requested.startsWith('friend:')){
    const f=callableFriends(s).find(p=>p.id===requested.slice(7));
    if(f){
      const entry=s.journal.contacts.find(c=>c.id===f.id);
      const reply=personalReply(s,f)?.text||'Schön, dass du anrufst!';
      if(ctx.prefs.voice)ctx.speak(reply,f.name,f.id);
      body.append(section(f.name+' · '+f.role),callerPortrait(f.name,reply,level));
      body.append(caption('Guthaben $'+s.money+' · '+friendshipHint(s,f)));
      if(s.districtLife.errand===f.id)body.append(line('Offener Gefallen',reply,routeButton(favourRoute(s),'Zum Gefallen')));
      for(const opt of socialOptions(s,f)){
        const act=button(opt.label,()=>{
          const result=socialAction(s,opt.id);
          if(!result)return message('Zurzeit nicht möglich.');
          if(opt.id.startsWith('help#')){
            changed(result.text);
            panel('calls',requested);
            return;
          }
          close();say({...result,type:'subtitle',person:f.id});changed();
        });
        act.disabled=opt.disabled;
        body.append(line(opt.detail,'',act));
      }
      if(entry?.place)body.append(routeButton(entry.place,'Letzter Treffpunkt'));
      body.append(button('Auflegen',close));
      return;
    }
  }
  if(!requested&&work&&canTakeShift(s))body.append(line(work.who+' · '+work.name,
    work.mission.steps[0].name,button('Zurückrufen',()=>panel('calls',work.id),'phone','gold')));
  if(!requested&&(s.branches?.phase||!nextOrder(s)))showBranchCall(t);
  const prompt=jobs.find(j=>j.id===requested);
  const order=!prompt&&nextOrder(s);
  if(order){
    const contract=storyMessage(order);
    body.append(line('Kira · '+contract.name,'Hauptstory',button('Zurückrufen',()=>panel('calls',order),'phone','gold')));
  }else if(!prompt&&s.nordglas?.stage<6){
    const target=nordGoal(s);
    if(target)body.append(line('Nordglas',target.label,routeButton(target,'Aktuelles Ziel')));
  }
  if(prompt){
    d.queued='';ctx.save();
    if(ctx.prefs.voice) ctx.speak(prompt.text,prompt.who);
    body.append(section(prompt.who+' · am Telefon'),callerPortrait(prompt.who,prompt.text,level));
  }
  if(d.job){
    const goal=cityGoal(s);
    const j=jobs.find(j=>j.id===d.job);
    body.append(line(j.name,goal?.label||'Nach dem aktuellen Kapitel fortsetzen',button('Auftrag beenden',()=>{
      d.job=''; d.leg=0;panel('calls');changed('Auftrag beendet');
    })));
    if(goal)body.append(routeButton(goal,'Zum Ziel'));
  } else {
    body.append(section('Stadtfunk · '+d.completed+' Schichten'));
    for(const j of prompt?[prompt]:jobsFor(s)){
      const accept=button('Annehmen · $'+j.pay,()=>{
        if(!acceptJob(s,j.id))return message('Beende zuerst deine aktuelle Aufgabe oder Fahndung.');
        close();ctx.done();
      },'flag');
      body.append(line(j.name,(prompt?'Zwei Stationen':j.text)+(j.seconds?' · $20 extra innerhalb von '+j.seconds+' s ab Abholung.':''),accept));
    }
  }
  if(prompt)body.append(button('Auflegen',close));
  if(!prompt && d.last && d.last!==order&&!shiftCall(d.last))body.append(button('Letzter Anruf · '+(storyMessage(d.last)??jobs.find(j=>j.id===d.last)).who,()=>panel('calls',d.last),'phone'));
  const people=callableFriends(s);
  body.append(section('Freunde · '+people.length));
  const event=gathering(s);
  if(event && !event.v.finished)body.append(line(event.v.accepted?'Dein Treffen':'Einladung · '+event.site.name,
    event.detail,button('Ansehen',()=>panel('friends'),'contacts')));
  if(!people.length)body.append(caption('Ab 3 Vertrauen und zwei Gesprächstagen kannst du jemanden anrufen.'));
  body.append(button('Freundschaften ansehen',()=>panel('friends'),'contacts'));
  for(const f of people) {
    const call=button('Anrufen',()=>panel('calls','friend:'+f.id),'phone');
    call.setAttribute('aria-description',f.name+' · '+f.role);
    body.append(line(f.name,f.role,call));
  }
  body.append(button(d.silent?'Anrufe zulassen':'Anrufe stummschalten',()=>{
    d.silent=!d.silent;d.queued='';panel('calls');changed();
  }));
  if(d.log.length)body.append(section('Lokale Nachrichten'),...d.log.map(caption));
}

export function mountHoops(ctx,t){
  const {state:s}=ctx;
  const {body,section,node,button,caption,close}=t;
  if(cityAction(s)?.[0]!=='hoops'){close();return;}
  const court=node('div',null,'half-court'), ball=node('i'), rim=node('b');
  const label=section('Freiwürfe · 0 von 5');
  const marker=node('span',null,'shot-needle'),bar=node('div',null,'shot-bar');
  court.append(rim,ball);bar.append(marker);
  let n=0,score=0,start=performance.now(),flying=0,accuracy=0,frame=0,offset=0;
  const shoot=button('Werfen',()=>{
    if(flying || n>=5)return;
    flying=performance.now();accuracy=offset;
    shoot.disabled=true;
  },'aim','gold');
  body.append(label,court,bar,caption('Triff die grüne Mitte. Jeder Korb bringt $4, fünf Treffer geben $10 extra.'),shoot);
  function tick(now) {
    if(!flying){
      offset=Math.sin((now-start)*(.0036+n*.0005)-1.57);
      marker.style.left=(50+48*offset)+'%';
    }else{
      const t=Math.min(1,(now-flying)/780);
      ball.style.left=(13+(65+accuracy*26)*t)+'%';
      ball.style.bottom=(7+46*t+39*Math.sin(Math.PI*t))+'%';
      if(t===1){
        score+=Number(Math.abs(accuracy)<=.21);
        n++; flying=0;start=now;
        label.textContent=n+' / 5 · '+score+' Treffer';
        if(n===5){
          const prize=finishHoops(s,score);
          ctx.save();
          shoot.replaceWith(button('Fertig · +$'+prize,close,'check'));
          return;
        }
        ball.style.left='13%';ball.style.bottom='7%';shoot.disabled=false;
      }
    }
    frame=requestAnimationFrame(tick);
  }
  frame=requestAnimationFrame(tick);
  return ()=>cancelAnimationFrame(frame);
}
