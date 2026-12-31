import {alarmed,occupied,sightClear} from './street-circle.mjs';
import {hasMet,keepsDistance,officer,personalityOf} from './neighbours.mjs';

// These are invitations to existing jobs. Check the current offer instead
// of advertising a quest that is already running or locked.
const calls={
  glasses:'Hat jemand die Lesebrille an der Bank gesehen?',
  umbrella:'Am Bahnhof fehlt ein Schirm. Wer holt einen?',
  notice:'Unser Orchester sucht Leute. Wer verteilt die Aushänge?',
  'market-hunt':'Unter den Platten ist etwas runtergefallen. Hilfst du?',
  'lost-dog':'Miso ist weggelaufen! Hilfst du beim Suchen?',
  walk:'Wer hat Zeit für eine Runde mit Miso?',
  track:'Wie schnell schaffst du vier Tore?',
  ball:'Oh, der Ball ist weg! Hilfst du beim Suchen?',
  mail:'Kann mir jemand mit der Post helfen?',
  produce:'Wer bringt die Tomaten heil rüber?',
  kite:'Hilfst du beim Drachensteigen?',
  paper:'Unserem Papierboot fehlt ein Segel. Hilfst du?'
};
const distance2=(s,a)=>(s.x-a.x)**2+(s.z-a.z)**2;

export function canCall(s,a){
  return a?.kind==='person' && a.id && a.adult && !a.animal && !a.storyActor &&
    !a.protected && !a.intruder && !a.crew && !a.responder && !a.vehicle && !a.duty &&
    !a.dispute && !a.commute && !a.meeting && !a.contractKind && !a.careerActor &&
    !a.guard && !officer(a) && !alarmed(s,a) && !keepsDistance(s,a) &&
    !(a.talkUntil>s.time || a.chatAgain>s.time || a.chaseAgain>s.time) &&
    a!==s.pavement?.a && a!==s.pavement?.b;
}

const streetTalk=[
  'Heute riecht sogar der Hafen nach Ferien.','Der Himmel sieht aus wie Pfirsichglace.',
  'Mein Bus fährt immer dann, wenn ich renne.','Hast du das Klavier am Kai gehört?',
  'Wette, die Möwe klaut mir mein Brot?','Da vorne gibt’s noch warmes Brot.',
  'Nur kurz an die frische Luft. Seit zwei Stunden.','Die letzte Fähre wartet nie auf mich.',
  'Das ist die dritte Umleitung heute.','Wieso hupt der? Wir stehen alle hier.',
  'Der Kaffee da drüben weckt sogar mich.','War das eben mein Doppelgänger?',
  'Die Sonne kommt raus. Ich auch.','Heute wär ein guter Tag für den See.',
  'Ich hab den falschen Zug erwischt. Schöne Stadt!','Meine Katze hat wieder meinen Platz besetzt.',
  'Eine Runde durch den Park geht noch.','Hast du kurz Zeit für einen Schwatz?',
  'Meine Mutter hat jetzt auch ein E-Bike. Hilfe.','Ich such seit gestern meinen Veloschlüssel.',
  'Grüezi! Wir kennen uns doch vom Markt.','Ist das schon wieder die Mittagsglocke?',
  'Links am Kiosk vorbei. Oder war’s rechts?','Heute bleib ich bis zum Sonnenuntergang.'
];
const dryTalk=[
  'Die Miete bringt mich um. Dafür ist die Lage ruhig.',
  'Mein Arzt sagt, ich soll Stress meiden. Also öffne ich keine Rechnungen mehr.',
  'Mein Testament ist fertig. Wer will die Schulden?',
  'Auf dem Friedhof ist noch Platz. Sogar mit Seeblick.',
  'Der Bestatter hier grüsst mich neuerdings mit «Bis bald».',
  'Mein Notgroschen hat selbst einen Notfall.',
  'Mein Konto ist im Minus. Der Puls noch im Plus.',
  'Der Lift ist kaputt. Der Sarg passt eh nicht rein.',
  'Der Arzt gab mir sechs Monate. Die Rechnung kam sofort.',
  'Meine Lebensversicherung hat mir ein Motorrad geschenkt.'
];
import { tables } from './park-tables.mjs';
export function passingLine(s,a,turn,offer){
  if(offer && calls[offer.id])return {text:calls[offer.id],job:offer.id};
  const table=tables.find(t=>t.id===a.id);
  if(table)return {text:table.invitation};
  if(turn>=2&&s.rating==='brutal'&&turn%4===2)
    return {text:dryTalk[Math.floor(turn/4)%dryTalk.length]};
  if(turn>=2&&turn%5!==0){
    const variation=Math.floor(turn/streetTalk.length);
    return {text:streetTalk[(turn+variation)%streetTalk.length]};
  }
  const hello=['Hallo!','Na, wie geht’s dir?','Hoi! Alles gut?','Hey, schönen Tag noch!'];
  if(hasMet(s,a))hello.unshift('Schön, dich wiederzusehen!','Hey, wie läuft’s bei dir?');
  else if(s.weather==='rain')hello.unshift('Hoffentlich hört das bald auf.','Hast du einen Schirm dabei?');
  else if(s.hour<6||s.hour>=21)hello.unshift('Auch noch wach?','Gute Nacht. Komm gut heim!');
  else if(s.hour<10)hello.unshift('Morgen! Schon einen Kaffee gehabt?','Guten Morgen!');
  else if(s.hour>=17)hello.unshift('Schönen Feierabend!','Na, auch auf dem Heimweg?');
  if(personalityOf(a)==='eilig')hello.push('Puh, ich bin spät dran!');
  if(personalityOf(a)==='trocken')hello.push('Hier kennt bald jeder jeden.');
  return {text:hello[turn%hello.length]};
}

// The complete spoken line remains in the panel or subtitles. Keep a
// natural, readable excerpt over the speaker when it runs to a paragraph.
export function spokenLine(text){
  const plain=text.replace(/\s+/g,' ').trim();
  if(plain.length<=88)return plain;
  const sentence=plain.match(/^.{12,84}?[.!?](?= )/u);
  return sentence?.[0]||plain.slice(0,84).replace(/\s+\S*$/u,'')+'…';
}

// Keep the tail inside the label. Try clearing an obstacle horizontally
// before lifting above it. A hidden label is safer than covering a control.
export function labelSpot(x,y,w,h,width,height,boxes){
  const min=Math.max(7,x-w+11),max=Math.min(width-w-7,x-11);
  if(min>max||!Number.isFinite(x+y))return;
  const desired=Math.round(x-w/2),top=y-h;
  const xs=[Math.max(min,Math.min(max,desired))],ys=[top];
  for(const box of boxes){
    if(box.top>y+10||box.bottom<top-80)continue;
    for(const u of [Math.floor(box.left-w-6),Math.ceil(box.right+6)])
      if(u>=min&&u<=max)xs.push(u);
    const v=Math.floor(box.top-12-h);
    if(v>=top-72&&v<top)ys.push(v);
  }
  let best=Infinity,point;
  for(const v of ys)for(const u of xs){
    const cost=Math.abs(u-desired)+2*(top-v);
    if(cost>=best||v<7||v+h>height-16)continue;
    if(boxes.some(b=>v+h+11>b.top&&v<b.bottom+5&&u+w+5>b.left&&u<b.right+5))continue;
    best=cost;
    point={u,v};
  }
  return point;
}

export function createBubbles(s,world,hud,controls=[],jobForPerson=()=>null){
  const bubble=document.createElement('div');
  bubble.id='street-bubble';
  bubble.hidden=true;
  bubble.setAttribute('aria-live','off');
  hud.append(bubble);
  const again=new WeakMap();
  let speech,call,invite,previous,lastText,shape,tip,next=0,px=0,py=0;
  let tryAt=0,turn=0,boxes=[],measureAt=0;
  function hide(){
    if(!bubble.hidden)bubble.hidden=true;
    if(previous?.speechBubble)previous.speechBubble=false;
  }
  function speaker(event){
    if(!event.person||!event.text||event.radio||event.caller)return;
    const actor=world.people.find(a=>a.id===event.person)||s.extraPeople?.find(a=>a.id===event.person);
    if(actor)speech={actor,text:spokenLine(event.text),at:s.time,until:s.time+Math.max(2.4,Math.min(7,event.text.length/13))};
  }
  function head(actor){
    const lift=actor.pose==='sit'?1.61:actor.kind==='child'?1.6:2.09;
    const p=world.projectSpot(actor,lift);
    const x=Math.round(p.x*innerWidth),y=Math.round(p.y*innerHeight)-10;
    if(x>=18&&x<=innerWidth-18&&y>=35&&y<=innerHeight-54&&world.projectActor(actor).y*innerHeight>y+10)
      return {x,y};
  }
  function passer(){
    // Unpaid rent and an equipped but lowered weapon do not silence a street.
    const quietStreet=['free','pay','dealer','home','landing','profession','end'].includes(s.film.scene)&&
      !s.stars&&!s.interior&&!s.customCast&&!s.aiming&&!s.scoped&&!s.onRoof&&!s.climb&&!s.jail&&
      !s.inCar&&!s.seat&&!s.ferry&&!s.streetResistance&&!s.streetDuelCall&&!s.arrest&&!s.emergency&&
      !s.defeat&&s.knockedAt==null&&!(s.conflictUntil>s.time)&&!s.moment?.held;
    if(s.talkTarget||s.pavement?.joined||!quietStreet||s.detained||s.storyClip||Math.abs(s.speed)>11){
      call=null;
      return;
    }
    if(call){
      if(s.time<call.until&&canCall(s,call.actor)&&world.people.includes(call.actor)&&
         head(call.actor)&&distance2(s,call.actor)<156&&(!call.job||!s.activities.active&&!s.careers?.active&&!s.profession?.active))
        return call;
      call=null;
    }
    if(s.time<tryAt)return;
    tryAt=s.time+.34;
    const options=[];
    for(const a of world.people){
      const d=distance2(s,a);
      if(d>121||again.get(a)>s.time||!canCall(s,a)||!head(a))continue;
      options.push({actor:a,d});
    }
    let best;
    for(const item of options.sort((a,b)=>a.d-b.d).slice(0,4)){
      const a=item.actor;
      if(!sightClear(s,s,a))continue;
      const offer=turn%3===0&&!occupied(s)&&!s.careers?.active&&jobForPerson(s,a);
      const line=passingLine(s,a,turn,offer);
      best??={actor:a,...line};
      if(line.job){best={actor:a,...line};break;}
    }
    if(!best)return;
    turn++;
    call={...best,until:s.time+Math.max(3.2,best.text.length/12)};
    tryAt=s.time+.5;
    again.set(call.actor,s.time+11);
    return call;
  }
  function draw(blocked,menu){
    if(speech&&(s.time>speech.until||s.time<speech.at||!speech.actor.visible||
       !world.people.includes(speech.actor)&&!s.extraPeople?.includes(speech.actor)))speech=null;
    if(blocked||hud.hidden||s.inCar||s.onTrain||s.busRide||s.swimming||s.defeat||
       s.arrest||s.emergency||s.film.talking||s.film.keypad||s.handsetOpen)return hide();
    const chat=s.pavement;
    const circle=!speech&&chat&&!chat.joined&&chat.speaker&&!s.interior&&!s.customCast&&
      world.people.includes(chat.speaker)&&head(chat.speaker);
    const near=circle&&Math.min(distance2(s,chat.a),distance2(s,chat.b))<16;
    if(speech||near)call=null;
    if(near&&s.time-chat.at<.25)return hide();
    // Don't let a distant pair behind a HUD button interrupt a neighbour
    // who is already close enough to talk to.
    const local=!speech&&!near&&passer();
    const pair=(!local||distance2(s,local.actor)>=16&&circle?.y>=125)?circle:null;
    const line=speech||(pair?{actor:chat.speaker,text:chat.line}:local);
    if(!line?.text)return hide();
    const {actor,text,job}=line;
    if(!actor.visible||actor.pose==='down'||actor.animal||actor.interior&&actor.interior!==s.interior||
       distance2(s,actor)>19*19)return hide();
    const changed=actor!==previous||lastText!==text||shape?.width!==innerWidth||shape?.height!==innerHeight;
    if(!changed&&s.time<next&&!bubble.hidden)return;
    next=s.time+.04;
    const anchor=pair||head(actor);
    if(!anchor)return hide();
    const {x,y}=anchor;
    if(changed){
      if(previous&&previous!==actor)previous.speechBubble=false;
      previous=actor;
      lastText=text;
      bubble.textContent=text;
      bubble.setAttribute('aria-hidden',String(!!speech));
      bubble.dataset.person=actor.id;
      bubble.dataset.kind=speech?'speech':pair?'circle':job?'request':'greeting';
      if(job)bubble.dataset.job=job;
      else delete bubble.dataset.job;
      bubble.hidden=false;
      shape={w:bubble.offsetWidth,h:bubble.offsetHeight,width:innerWidth,height:innerHeight};
    }
    if(changed||s.time>=measureAt){
      measureAt=s.time+.15;
      boxes=controls.map(el=>el.getBoundingClientRect()).filter(b=>b.width&&b.height);
    }
    const avoid=boxes.slice();
    if(menu)avoid.push({left:menu.x,top:menu.y,right:menu.x+menu.w,bottom:menu.y+menu.h});
    function protect(a,lift,pad){
      const p=world.projectSpot(a,lift);
      const x=p.x*innerWidth,y=p.y*innerHeight;
      if(x>0&&x<innerWidth&&y>0&&y<innerHeight)
        avoid.push({left:x-pad,top:y-pad,right:x+pad,bottom:y+pad});
    }
    protect(s,1.65,Math.min(41,innerWidth*.046));
    if(chat&&(actor===chat.a||actor===chat.b))protect(actor===chat.a?chat.b:chat.a,1.81,19);
    const point=labelSpot(x,y,shape.w,shape.h,innerWidth,innerHeight,avoid);
    if(!point)return hide();
    const {u,v}=point;
    if(bubble.hidden||changed||Math.abs(u-px)+Math.abs(v-py)>1){
      px=u;py=v;
      bubble.style.transform='translate3d('+u+'px,'+v+'px,0)';
    }
    if(tip!==x-u){
      tip=x-u;
      bubble.style.setProperty('--tip',tip+'px');
    }
    if(job)invite={actor,job,until:s.time+7};
    if(!actor.speechBubble)actor.speechBubble=true;
    if(bubble.hidden)bubble.hidden=false;
  }
  const called=(actor,job)=>invite?.actor===actor&&invite.job===job&&invite.until>s.time;
  return {draw,speaker,called,stop(){speech=null;call=null;hide();}};
}
