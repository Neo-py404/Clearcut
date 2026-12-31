import {renderSpeech} from './speech-text.mjs';
import {marketStalls} from './underpass.mjs';
import {parkOffer} from './park-entry.mjs';
import {workIcon} from './shift-art.mjs';
import {contactPicture} from './city-symbols.mjs';
import {coatAction, takeCoat} from './pursuit.mjs';
import { canTalkTo, beginConversation, canRob, conversationFor, robPerson, roleAction, streetChallenge, takeStreetTurn } from './street.mjs';
import { advanceCanal, crewWary, keepsDistance, remembersRobbery, shopKeeper, witnessReply, officer, occupationQuestion, personalityOf, walkAway } from './neighbours.mjs';
import { answerCircle, circleAt, joinCircle, leaveCircle, markStop, suggestedStop } from './street-circle.mjs';
import { createBubbles } from './speech-bubbles.mjs';
import { beginStreetDuel, disengageStreetDuel } from './street-duels.mjs';
import { disputant, settleDispute } from './street-peace.mjs';
import { inmateTalk, inmateAnswer, assistInmate } from './custody.mjs';
import { friendAdvice, friendStory, gatheringChoices, giveAdvice, homeVisitor, joinGathering, meetNeighbour,
  rememberChoice, serveTea, socialOptions, socialAction } from './district-life.mjs';
import { answerOfficer, canChallengeOfficer, challengeOfficer, recordRobbery, caseDetails } from './patrol.mjs';
import { canConfront, confront, fireWeapon, strikeBack, canSeize, seize } from './equipment.mjs';
import { clamp } from './habitat.mjs';
import { doActivity } from './activities.mjs';
import { jobForPerson, teachContact, foodFor } from './phone.mjs';

const get=id=>document.getElementById(id);
const smallTalk=new Map([
  ['Wie läuft es bei dir?',['Wie geht’s?','talk']],
  ['Wie geht es dir?',['Wie geht’s?','talk']],
  ['Was gibt es hier zu tun?',['Tipps vor Ort','board']],
  ['Welchen Ort magst du?',['Lieblingsort?','map']],
  ['Darf ich wieder rennen?',['Schon fit?','heart']],
  ['Ist die Rechnung noch offen?',['Rechnung?','slip']],
  ['Wie komme ich hier raus?',['Ausgang?','map']],
  ['Wohin bist du unterwegs?',['Wohin?','run']]
]);
const story = {
  doctor:[['Ist heute ein Konzert?','Mara singt im Hof. Die Nachtschicht hat sich einen Walzer gewünscht.'],['Wo kann ich helfen?','Schau bei den Aufträgen nach der Luftrettung. Bei uns zählt jede Minute.']],
  guide:[['Was gibt es zu sehen?','Berühre alle fünf Sockel. Dann ist der nächste Eintritt gratis.'],['Woher sind die Kristalle?','Aus den Bergen im Süden. Die richtige Tonfolge weckt die Höhle.']]
};
function linesFor(s,a) {
  if(a.drainTalk)return {name:a.name,replies:a.drainTalk};
  const room = inmateTalk(s,a);
  if (room) return room;
  if (s.inRecoveryRoom && a.surgeon && a.id==='doctor') return {name:a.name,replies:[
    // Read the live timer on tap. A long conversation can outlast the limp.
    {choice:'Darf ich wieder rennen?',get text(){return s.recoverUntil>s.time
      ?'Schone dein Bein, bis die Uhr oben abläuft.'
      :'Alles gut, Milo. Du kannst wieder rennen.';}},
    {choice:'Ist die Rechnung noch offen?',text:'Nein, die Behandlung ist schon bezahlt.'},
    {choice:'Wie komme ich hier raus?',text:'Zwischen Bett und Tisch geradeaus. Die dunkle Tür führt auf die Strasse.'}
  ]};
  if (a.storyActor && Object.hasOwn(story,a.id)) return {name:a.name,replies:story[a.id].map(([choice,text])=>({choice,text}))};
  return conversationFor(a,s);
}

export function createDialogue({state:s,world,phone,say,done,save,running,fire,stopVoice}) {
  const cloud=get('speech'), talk=get('talk'), actions=get('speech-actions'), more=get('speech-body');
  const reply=get('speech-line'), name=get('speech-name'), job=get('speech-role');
  const local=get('local-use');
  const captions=get('subtitle');
  talk.prepend(workIcon('talk'));
  talk.setAttribute('aria-keyshortcuts','F');
  const touchAreas=[get('interact')?.closest?.('.interaction-group'),get('sidegames')?.closest?.('.extra-actions'),
    get('belt'),get('jump')?.closest?.('.round-actions'),get('sprint'),get('joystick'),
    captions,get('incoming')].filter(Boolean);
  const guide=get('lesson'),navigation=get('objective')?.parentElement;
  const overhead=[guide,get('study-return'),get('radar'),navigation,
    get('camera-mode')?.parentElement,get('health')?.parentElement].filter(Boolean);
  const bubbles=createBubbles(s,world,get('hud'),[...overhead,...touchAreas],jobForPerson);
  let partner=null, status='', key='', ending=0, first=true;
  let framed, framedRight, anchor, challenge, joined;
  const quickRow=get('sidegames')?.closest('.extra-actions');
  let origin=null, chosen=false, suppressed='', dismissedAt=-Infinity;
  const end = document.createElement('button');
  end.type='button';
  end.className='speech-button end-talk';
  end.textContent='Gespräch beenden';
  end.setAttribute('aria-label',end.textContent);
  end.prepend(workIcon('back'));
  command(end,dismiss);
  const footer=document.createElement('div');
  footer.className='speech-footer';
  const pageChoices=document.createElement('button');
  pageChoices.type='button';
  pageChoices.className='speech-button page-choices';
  pageChoices.hidden=true;
  pageChoices.setAttribute('aria-controls',more.id);
  pageChoices.append(workIcon('back'));
  footer.append(end,pageChoices);
  cloud.append(footer);
  // Keep the exit reachable and reveal a paging control only for long menus.
  // A person can have a job offer below their usual conversation choices.
  function choiceOverflow(){
    const last=more.scrollHeight-more.clientHeight;
    pageChoices.hidden=end.hidden||!more.clientHeight||last<2;
    if(pageChoices.hidden)return;
    const up=more.scrollTop>=last-2;
    pageChoices.classList.toggle('to-start',up);
    pageChoices.setAttribute('aria-label',up?'Erste Antworten':'Weitere Antworten');
  }
  command(pageChoices,()=>{
    // Start each page at the next unfinished answer, including wrapped
    // rows. A fixed pixel step can skip the middle of a long option.
    const box=more.getBoundingClientRect();
    const next=[...more.querySelectorAll('button')].map(b=>b.getBoundingClientRect())
      .find(r=>r.bottom>box.bottom+1 && r.top>box.top+1);
    const step=next?Math.min(next.top-box.top,more.clientHeight):more.clientHeight;
    more.scrollTop=pageChoices.classList.contains('to-start')?0:more.scrollTop+step;
    choiceOverflow();
  });
  more.addEventListener('scroll',choiceOverflow,{passive:true});
  new ResizeObserver(choiceOverflow).observe(more);
  new MutationObserver(choiceOverflow).observe(more,{childList:true,subtree:true});
  function dismiss(){
    if(status!=='speaking' && status!=='reply')return false;
    disengageStreetDuel(s,partner);
    suppressed=partner?.id;
    dismissedAt=s.time;
    if(partner)partner.talkUntil=s.time;
    clear();
    return true;
  }
  // While a thumb holds the walking stick, a second finger may never
  // generate a click. Commit on that finger's release, respecting a scroll
  // or cancellation and ignoring only its compatibility click.
  let pressing=null, blockedUntil=0, released=null;
  // WebKit sends a mouse click to whatever replaced the original button
  // after pointerup, even an unrelated control behind the bubble. A real
  // second tap or mouse press always starts with a new pointerdown.
  window.addEventListener('pointerdown',()=>{released=null;},true);
  window.addEventListener('click',e=>{
    // WebKit can snap the compatibility click diagonally onto the next
    // button. Allow a fingertip radius. A second tap clears released above.
    if(!released || !e.detail || performance.now()-released.at>540 ||
      Math.hypot(e.clientX-released.x,e.clientY-released.y)>24)return;
    released=null;
    e.preventDefault();
    e.stopImmediatePropagation();
  },true);
  function command(button,run){
    let finger=null;
    button.addEventListener('pointerdown',e=>{
      if(e.pointerType==='mouse'||e.button!==0||finger||button.disabled)return;
      finger={id:e.pointerId,x:e.clientX,y:e.clientY};
      button.setPointerCapture(e.pointerId);
    });
    function cancel(e){ if(finger?.id===e.pointerId)finger=null; }
    button.addEventListener('pointercancel',cancel);
    button.addEventListener('lostpointercapture',cancel);
    button.addEventListener('pointerup',e=>{
      if(finger?.id!==e.pointerId)return;
      const {x,y}=finger;
      finger=null;
      released={at:performance.now(),x:e.clientX,y:e.clientY};
      const r=button.getBoundingClientRect();
      if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom||
        Math.hypot(x-e.clientX,y-e.clientY)>18 || button.disabled)return;
      blockedUntil=0;
      run();
    });
    button.addEventListener('click',()=>{
      blockedUntil=0;
      run();
    });
  }
  cloud.addEventListener('pointerdown',e=>{
    if(e.button!==0||!partner)return;
    pressing=e.pointerId;
    blockedUntil=performance.now()+1250;
    if(status==='near' && !partner.animal && !partner.storyActor && !unsettled(partner))
      partner.talkUntil=Math.max(partner.talkUntil||0,s.time+.7);
  },{capture:true});
  cloud.addEventListener('keydown',event=>{
    if(!['ArrowUp','ArrowDown','Home','End'].includes(event.key))return;
    const list=[...cloud.querySelectorAll('button:not([disabled])')].filter(b=>b.getClientRects().length);
    if(!list.length)return;
    event.preventDefault();
    event.stopPropagation();
    const i=list.indexOf(document.activeElement),n=list.length;
    const target=event.key==='Home'?0:event.key==='End'?n-1:(i+(event.key==='ArrowDown'?1:-1)+n)%n;
    list[target].focus();
  });
  for (const type of ['pointerup','pointercancel']) window.addEventListener(type,e=>{
    if(pressing!==e.pointerId)return;
    pressing=null;
    // Keep the exact button mounted until its click follows pointerup.
    blockedUntil=type==='pointerup'?performance.now()+100:0;
  },{capture:true});
  function choice(text,run,kind='',picture=contactPicture(text)) {
    const item = document.createElement('button');
    const id=partner.id;
    item.className = 'speech-button ' + kind;
    item.type = 'button';
    item.textContent=text;
    item.prepend(workIcon(picture||'talk'));
    command(item,()=>{
      if (!running() || !partner || !item.isConnected || item.disabled) return;
      // Re-check reach and identity. A change in chore, camera angle or a
      // witness's caption must not consume the player's finished gesture.
      if (!canContinue(partner) || partner.id!==id) return clear();
      run();
    });
    return item;
  }
  const pistol=()=>s.rating==='brutal' && s.life?.item==='pistol' && s.life.unlocked;
  const canContinue = a => a && (!a.homeGuest || homeVisitor(s)?.id===a.id) &&
    canTalkTo(s,a) && (!s.aiming || pistol()) && !s.climb;
  const unsettled = a => a.fleeUntil > s.time || a.resistUntil > s.time;
  const distant = a => keepsDistance(s,a);
  const signature = a => [a.id,a.role,canRob(s,a),a.intruder,!!a.animal,unsettled(a),!!a.meeting,
    witnessReply(a,s)?.choice,remembersRobbery(s,a),distant(a),circleAt(s,a)?.topic.id,a.choreName,s.day,pistol(),s.aiming,
    officer(a)&&canChallengeOfficer(s,a),!!disputant(s,a,world.people),coatAction(s,a),canSeize(s,a)].join('|');
  function clear() {
    if(partner)stopVoice?.();
    if(joined)leaveCircle(s);
    if(s.talkTarget)bubbles.stop();
    joined=null;
    s.streetDuet=null;
    s.talkTarget=null;
    status=key='';
    chosen=false;
    pressing=anchor=null;
    challenge=null;
    blockedUntil=0;
    origin=null;
    partner=null;
    cloud.hidden=true;
    first=true;
  }
  function switchPartner(a, expand=false, group=null) {
    if(partner && (partner!==a||expand))stopVoice?.();
    if(!group && (joined || expand))leaveCircle(s);
    joined=group;
    s.streetDuet=null;
    if (!canContinue(a)) { clear(); return; }
    partner=a;
    const data=linesFor(s,a);
    const rob=canRob(s,a), vendor=shopKeeper(a);
    status=expand?'speaking':'near';
    origin=expand ? {x:s.x,z:s.z} : null;
    chosen=false;
    end.hidden=!expand;
    s.talkTarget=expand?a:null;
    key=signature(a);
    name.textContent=data.name;
    job.textContent=a.role || a.venue || (a.animal?'Tier':'Westkai');
    const circle=circleAt(s,a);
    cloud.toggleAttribute('data-circle',!!circle);
    talk.lastElementChild.textContent=circle?'Mitreden':distant(a)&&!a.storyActor?'Abstand halten':
      pistol() && rob ? 'Wie geht es dir?' : data.name + (a.animal?' · Ansehen':' · Reden');
    talk.hidden=false;
    actions.replaceChildren();
    reply.hidden=true;
    more.replaceChildren();
    cloud.dataset.phase=status;
    delete cloud.dataset.duel;
    challenge=null;
    cloud.hidden=false;
    first=true;
    if (!expand) {
      if(circle) {
        actions.append(choice(data.name+' · Reden',()=>switchPartner(a,true),'','talk'));
        if(rob)actions.append(choice('Berauben',()=>robbery(),'risk'));
        return;
      }
      if(disputant(s,a,world.people)){
        actions.append(choice('Streit schlichten',()=>{
          const result=settleDispute(s,partner,world.people);
          if(!result)return switchPartner(partner);
          answer(result);
          done();
        },'highlight','hand'));
        if(rob)actions.append(choice('Berauben',()=>robbery(),'risk'));
        return;
      }
      if(a.meeting && gatheringChoices(s,a).length){
        actions.append(choice('Treffen',()=>switchPartner(a,true),'highlight'));
        return;
      }
      const table=streetChallenge(s,a);
      if(table?.reward&&!distant(a)){
        actions.append(choice('Schach · $'+table.reward,()=>{clear();phone.open('challenge',talk,a);},'highlight'));
      }
      if (rob) actions.append(choice(vendor?'Laden ausrauben':'Berauben',()=>robbery(),'risk'));
      const coat=coatAction(s,a);
      if(coat){
        actions.append(choice(coat,()=>{
          if(!takeCoat(s,partner))return switchPartner(partner);
          clear();
          done();
        },'highlight','hand'));
        return;
      }
      if(officer(a) && canChallengeOfficer(s,a)) {
        actions.append(choice('Streife bedrohen',()=>{
          if(challengeOfficer(s,partner)){clear();done();}
          else switchPartner(partner);
        },'risk'));
      }
      if(canSeize(s,a)){
        actions.append(choice('Schwitzkasten',()=>{
          if(!seize(s,partner,world.people,world.ambient)){
            showText('Komm von hinten näher. Der Weg muss frei sein.');
            return;
          }
          suppressed=partner.id;
          dismissedAt=s.time;
          clear();
          done();
        },'risk','hand'));
        return;
      }
      const option=roleAction(a,s);
      const stall=s.unit==='night'&&marketStalls.find(item=>item.id===a.id);
      if (a.stall && !unsettled(a) && !distant(a)) {
        actions.append(choice(a.stall==='Apfelsaft'?'Minze & Saft':'Popcorn',()=>{
          if(parkOffer(s)?.[0]!==a.id.replace('luna-','park-')){
            showText(s.parkPass?'Komm direkt an den Stand.':'Die Kasse ist am Eingang.');return;
          }
          s.parkMenu=parkOffer(s)[0];
          clear();done();
        },'',a.stall==='Apfelsaft'?'bottle':'bread'));
      } else if(a.lichtHost?.service==='games' && !unsettled(a) && !distant(a))
        actions.append(choice('Minispiele',()=>phone.open('sidegames',talk,'local')));
      else if (stall && !unsettled(a) && !distant(a) && s.rating==='brutal' && s.life.unlocked && s.film.scene!=='dealer'){
        actions.append(choice(stall.id==='dealer'?'Schwarzmarkt':stall.shelf+' kaufen',()=>phone.open('market',talk,stall.shelf)));
      }
      else if (vendor && !unsettled(a) && !distant(a) &&
          (a.retail || s.life.unlocked && ['shop','shopping','station','cafe','restaurant','pizzeria'].includes(a.roomKind)))
        actions.append(choice('Einkaufen',()=>phone.open(a.retail || (foodFor(s)?'food':'market'),talk)));
      else if (option && !a.storyActor && !distant(a)) actions.append(choice(option.choice,()=>answer(option),'',
        option.street==='ask'?'hand':contactPicture(option.choice)||'talk'));
      else if (a.animal && data.replies.length) actions.append(choice(data.replies[0].choice,()=>answer(data.replies[0]),'','paw'));
      return;
    }
    // A recent victim refuses a social exchange and keeps moving. A
    // face-to-face apology is unlocked separately after two quiet days.
    const wary=distant(a) && !a.storyActor && !officer(a);
    const repair=wary && !unsettled(a) && !remembersRobbery(s,a) &&
      s.districtLife?.friends.some(f=>f.id===a.id && f.hurt && s.day>=f.hurt+2);
    if(wary && !repair) {
      s.talkTarget=null;
      const line=data.replies[0];
      if(!line)return clear();
      a.talkUntil=s.time;
      a.emotion=line.emotion==='angry'?'angry':'afraid';
      a.reactionUntil=s.time+2.8;
      a.emotionAge=0;
      talk.hidden=true;
      status='reply';
      cloud.dataset.phase=status;
      ending=s.time+3.6;
      if(canConfront(s,a))more.append(choice('Konflikt',()=>{
        status='speaking';
        cloud.dataset.phase=status;
        s.talkTarget=a;
        conflict(a);
      },'risk'));
      showText(line.text);
      return;
    }
    beginConversation(s,a);
    if(group)return joinedChoices(group);
    const available=!unsettled(a) && !distant(a) && !(a.crew && crewWary(s));
    if (available && !a.animal && a.kind!=='child' && !a.storyActor) teachContact(s,a,data.name);
    if (available) meetNeighbour(s,a);
    const choices=document.createElement('div');
    choices.className='dialogue-choices';
    if(a.meeting && gatheringChoices(s,a).length){
      more.append(choices);
      meetingOptions(a,choices);
      return;
    }
    if(available && a.homeGuest && s.districtLife.visit && !s.districtLife.visit.served)
      choices.append(choice('Tee servieren',()=>{
        const text=serveTea(s,a);
        if(!text)return clear();
        answer({text,emotion:'love'});
      },'highlight'));
    if(available && !distant(a) && ['games','coach'].includes(a.lichtHost?.service))
      choices.append(choice('Minispiele vor Ort',()=>phone.open('sidegames',talk,'local'),'highlight'));
    if(available && a.lichtHost?.service==='desk')
      choices.append(choice('Meldungen ansehen',()=>phone.open('police',talk)));
    const memory=available && friendStory(s,a);
    if(memory)choices.append(choice(memory.title,()=>tellStory(a,memory),'highlight'));
    const request=available && friendAdvice(s,a);
    if(request)choices.append(choice(request.title,()=>tellStory(a,request,giveAdvice)));
    if (rob && vendor && ['pizzeria','cafe','restaurant'].includes(a.roomKind)) {
      choices.append(choice(a.roomKind==='pizzeria'?'Pizza stehlen':'Essen stehlen',()=>robbery(true),'risk'));
    }
    const occupation=occupationQuestion(a);
    for(const option of data.replies){
      const prompt=smallTalk.get(option.choice);
      const picture=prompt?.[1]||(option.choice===occupation?.choice&&contactPicture(roleAction(a,s)?.choice))||contactPicture(option.choice);
      const item=choice(prompt?.[0]||option.choice,()=>answer(option),'',picture);
      if(prompt){
        item.title=option.choice;
        item.setAttribute('aria-description',option.choice);
      }
      choices.append(item);
    }
    if(canConfront(s,a))choices.append(choice('Konflikt',()=>conflict(a),'risk'));
    more.append(choices);
    const game=available && streetChallenge(s,a);
    if (game) more.append(choice(game.reward?'Schach · $'+game.reward:'Spielen',()=>{clear();phone.open('challenge',talk,a);},'highlight'));
    const offer=jobForPerson(s,a);
    if (offer && available && !distant(a) && !a.intruder && !s.jail && !a.storyActor && a.kind!=='child' && !s.careers?.active) {
      const title = document.createElement('span');
      title.className='offer-title';
      title.textContent=offer.title+' · '+offer.detail;
      const accept=choice('Annehmen',()=>{
        if (!canContinue(a) || !doActivity(s,offer.action)) return;
        s.journal.waypoint=null;
        clear();done();
      },'highlight');
      if(bubbles.called(a,offer.id))more.prepend(title,accept);
      else more.append(title,accept);
    }
    if (a.id==='cinema' && available) more.append(choice('Zur Filmgeschichte',()=>phone.open('missions',talk,'Geschichte')));
    for (const item of available || repair ? socialOptions(s,a) : []) {
      if(repair && !item.id.startsWith('repair#'))continue;
      const b=choice(item.label,()=>{
        if (!canContinue(a))return clear();
        const result=socialAction(s,item.id,a);
        if (!result) return;
        if (result.ok) b.disabled=true;
        if (result.ok && item.id.startsWith('repair#')) switchPartner(a,true);
        showText(result.text);
      });
      b.disabled=!!item.disabled;
      b.title=item.detail;
      more.append(b);
    }
    const others=world.people.filter(other=>other.id!==a.id && canContinue(other)).slice(0,4);
    if (others.length) {
      const list=document.createElement('div');
      list.className='nearby-contacts';
      for (const other of others)list.append(choice(linesFor(s,other).name,()=>switchPartner(other,true)));
      more.append(list);
    }
    save();
    position();
  }
  function joinedChoices(c){
    const choices=document.createElement('div');
    choices.className='dialogue-choices';
    job.textContent='Mit '+(partner===c.a?c.b:c.a).name;
    reply.hidden=false;
    renderSpeech(reply,c.topic.first+'  '+c.topic.second);
    for(const [i,option] of c.topic.options.entries()){
      const button=choice(option.choice,()=>chooseJoined(i),'',i?'hand':'talk');
      const keycap=document.createElement('kbd');
      keycap.setAttribute('aria-hidden','true');
      keycap.textContent=String(i+1);
      button.setAttribute('aria-keyshortcuts',keycap.textContent);
      button.append(keycap);
      choices.append(button);
    }
    more.append(choices);
    position();
  }
  function chooseJoined(index) {
    if(!joined || status!=='speaking')return false;
    if(chosen || index<0 || index>1)return true;
    if(!canContinue(partner) || !running()){clear();return true;}
    const reply=answerCircle(s,partner,index);
    if(!reply){clear();return true;}
    const other=partner===joined.a?joined.b:joined.a;
    meetNeighbour(s,partner);
    meetNeighbour(s,other);
    teachContact(s,partner,name.textContent);
    answer(reply);
    const point=suggestedStop(joined);
    if(point && s.journal?.waypoint?.id!==point.id){
      const pin=choice((s.journal?.waypoint?'Route ändern · ':'Route · ')+point.name,()=>{
        if(markStop(s,partner)){dismiss();done();}
      },'','map');
      more.prepend(pin);
      position();
    }
    return true;
  }
  function meetingOptions(a,choices,line){
    const offers=gatheringChoices(s,a);
    choices.replaceChildren();
    for(const o of offers)choices.append(choice(o.label,()=>{
      const text=joinGathering(s,a,o.id);
      if(!text)return clear();
      meetingOptions(a,choices,text);
    },'highlight'));
    if(!offers.length)choices.append(choice('Weiterreden',()=>switchPartner(a,true)));
    showText(line||offers[0]?.prompt||'Schön, dass du da bist. Wollen wir anfangen?');
  }
  function tellStory(a,memory,respond=rememberChoice) {
    const buttons=document.createElement('div');
    buttons.className='dialogue-choices';
    memory.choices.forEach((label,index)=>buttons.append(choice(label,()=>{
      const line=respond(s,a,index);
      if(!line)return clear();
      answer({text:line,emotion:'love'});
    })));
    buttons.append(choice('Später',()=>switchPartner(a,true)));
    more.replaceChildren(buttons);
    showText(memory.prompt);
  }
  function conflict(a) {
    if(!canConfront(s,a))return clear();
    const buttons=document.createElement('div');
    buttons.className='dialogue-choices';
    for(const [pose,label] of [['shove','Schubsen'],['punch','Schlagen'],['kick','Treten']]) {
      buttons.append(choice(label,()=>{
        if(!confront(s,a,pose,world.people,world.ambient)){
          renderSpeech(reply,'Komm näher. Lass etwas Platz.');
          reply.hidden=false;
          position();
          return;
        }
        suppressed=a.id;
        dismissedAt=s.time;
        clear();
        done();
      },'risk'));
    }
    buttons.append(choice('Zurück',()=>switchPartner(a,true)));
    renderSpeech(reply,'Die Polizei kann eingreifen. Du kannst noch gehen.');
    reply.hidden=false;
    more.replaceChildren(buttons);
    more.scrollTop=0;
    position();
  }
  function streetTurn(a,action){
    const result=takeStreetTurn(s,a,action);
    if(!result)return clear();
    if(!result.options)return answer(result);
    const buttons=document.createElement('div');
    buttons.className='dialogue-choices';
    const focused=more.contains(document.activeElement);
    for(const [id,label] of result.options)
      buttons.append(choice(label,()=>streetTurn(a,id),'highlight'));
    buttons.append(choice('Zurück',()=>switchPartner(a,true)));
    more.replaceChildren(buttons);
    if(focused)buttons.firstElementChild.focus({preventScroll:true});
    // A tap updates the music pattern visually and plays one note. Do not
    // queue a new spoken transcript or write a save on each note.
    if(s.streetDuet && s.streetDuet.step){
      reply.hidden=false;
      renderSpeech(reply,result.text);
      position();
    }else showText(result.text);
  }
  function answer(option) {
    const a=partner;
    if(chosen)return;
    if (!canContinue(a)) return clear();
    beginConversation(s,a,option);
    if (status==='near') {
      switchPartner(a,true);
      if(status!=='speaking')return;
    }
    if(option.street)return streetTurn(a,option.street);
    inmateAnswer(s,a,option);
    if(option.request && !assistInmate(s,a,option.request))return switchPartner(a,true);
    if (option.canalStep !== undefined) {
      if (!advanceCanal(s,a,option.canalStep)) return;
      switchPartner(a,true);
    }
    a.emotion=option.emotion || (personalityOf(a)==='mürrisch'?'angry':'neutral');
    a.emotionAge=0;
    a.reactionUntil=s.time+2.8;
    s.emotion={name:a.animal?'love':['afraid','angry'].includes(a.emotion)?'confused':'neutral',since:s.time};
    chosen=true;
    more.replaceChildren(choice('Weiterfragen',()=>switchPartner(a,true),'highlight'));
    showText(option.text);
  }
  function showText(text) {
    reply.hidden=false;
    renderSpeech(reply,text);
    say({type:'subtitle',speaker:name.textContent,text,person:partner.id,local:true});
    more.scrollTop=0;
    save();
    position();
  }
  function acceptFight(){
    const request=beginStreetDuel(s,partner);
    if(!request){clear();return;}
    s.streetDuelRequest=request;
    clear();
    done();
  }
  function robbery(food=false) {
    if (!partner || !canRob(s,partner)) return;
    const outcome=robPerson(s,partner,food);
    if (!outcome) return;
    leaveCircle(s);
    joined=null;
    if (outcome.reports) {
      recordRobbery(s,outcome,food);
      if(!food&&s.rating==='brutal'&&s.film.scene==='free'&&!(s.dispatchAgain>s.time)){
        s.dispatchPreview={after:s.time+1.6,until:s.time+9};
      }
    }
    s.talkTarget=partner;
    if(pistol() && !food && !outcome.duel) {
      s.aiming=true;
      s.heading=Math.atan2(partner.x-s.x,partner.z-s.z);
    }
    actions.replaceChildren();
    more.replaceChildren();
    talk.hidden=local.hidden=true;
    status='reply';
    origin={x:s.x,z:s.z};
    end.hidden=false;
    cloud.dataset.phase=status;
    key=signature(partner);
    ending=s.time+(outcome.duel?7:outcome.resisting?5:3);
    if(outcome.duel) {
      const actor=partner;
      const fight=choice('Kämpfen',acceptFight,'risk');
      // Opponents actually fight back. There is time to back away or
      // start early, and no action is taken while a finger is held down.
      const meter=document.createElement('i');
      meter.setAttribute('aria-hidden','true');
      meter.className='fight-countdown';
      fight.append(meter);
      challenge={start:s.time,meter};
      cloud.dataset.duel='true';
      job.textContent='Wehrt sich';
      end.hidden=true;
      more.append(fight,choice('Zurückweichen',()=>{
        if (!disengageStreetDuel(s,actor)) return;
        clear();
        done();
      }));
    } else if(outcome.resisting) {
      const a=partner;
      more.append(choice('Zurückweichen',()=>{
        a.counter=null; a.resistUntil=s.time+1;
        s.aiming=false;clear();done();
      }));
      more.append(choice('Schlagen',()=>{
        if (!strikeBack(s,a)) {showText('Zu weit entfernt. Du kannst auch zurückweichen.');return;}
        clear();done();
      },'risk'));
      if(pistol()) more.append(choice('Schiessen',()=>{
        s.heading=Math.atan2(a.x-s.x,a.z-s.z);
        if(fire){fire();return;}
        if(fireWeapon(s,world.people,world.ambient)) clear();
        done();
      },'risk'));
    }
    showText(outcome.text+(outcome.amount?'  +$'+outcome.amount:food?'  +1 Mahlzeit':''));
    done();
  }
  function interview(a) {
    if(status==='interview' && partner===a && signature(a)===key) {position();return;}
    partner=s.talkTarget=a;
    challenge=null;
    delete cloud.dataset.duel;
    key=signature(a);
    status='interview';
    end.hidden=true;
    cloud.dataset.phase='speaking';
    name.textContent=a.name;
    job.textContent='Polizeikontrolle';
    talk.hidden=local.hidden=true;
    actions.replaceChildren();
    more.replaceChildren();
    const report=caseDetails(s);
    for(const [id,label] of [['cooperate',report.preview],['explain','Ich war das nicht.'],['threat','Streife bedrohen · Haft']]) {
      more.append(choice(label,()=>{
        if(answerOfficer(s,id)) { clear(); done(); }
      },id==='threat'?'risk':''));
    }
    cloud.hidden=false;
    showText((report.claim?.who || 'Jemand')+' meldet einen Raub. Lügen oder Flucht können zur Haft führen.');
  }
  // Only run when a nearby speaker needs a new anchor. Slide along the
  // edges of visible controls before letting a passive prompt cover a tap.
  function freeSpot(x,y,w,h,controls){
    const boxes=controls.concat(overhead.map(el=>el.getBoundingClientRect())).filter(b=>b.width&&b.height);
    // In tight spaces a face is a softer constraint than a usable button.
    const hero=world.projectSpot(s,1.4);
    const hx=hero.x*innerWidth,hy=hero.y*innerHeight;
    if(hero.z>=0&&hx>0&&hx<innerWidth&&hy>0&&hy<innerHeight)
      boxes.push({left:hx-26,right:hx+26,top:hy-24,bottom:hy+34,weight:.001});
    const overlap=(u,v)=>boxes.reduce((area,b)=>area+
      (b.weight??1)*
      Math.max(0,Math.min(u+w,b.right+5)-Math.max(u,b.left-5))*
      Math.max(0,Math.min(v+h,b.bottom+5)-Math.max(v,b.top-5)),0);
    let best=overlap(x,y)*1e6,px=x,py=y;
    if(!best)return [x,y];
    const xs=new Set([x]),ys=new Set([y]);
    for(const b of boxes){
      if(b.left>=w+13)xs.add(b.left-5-w);
      if(b.right+w+13<=innerWidth)xs.add(b.right+5);
      if(b.top>=h+13)ys.add(b.top-5-h);
      if(b.bottom+h+13<=innerHeight)ys.add(b.bottom+5);
    }
    for(const u of xs)for(const v of ys){
      const distance=(u-x)**2+(v-y)**2;
      if(distance>=best)continue;
      const score=distance+overlap(u,v)*1e6;
      if(score<best){px=u;py=v;best=score;}
    }
    return [px,py];
  }
  function position() {
    if (!partner || cloud.hidden || performance.now()<blockedUntil) return;
    const p=world.projectSpot(partner,partner.animal?.64:1.53);
    const w=cloud.offsetWidth,h=cloud.offsetHeight;
    const rowH=quickRow?.offsetHeight||0,rowW=quickRow?.offsetWidth||0;
    const navH=navigation?.offsetHeight||0;
    const left=clamp(p.x*innerWidth,0,innerWidth), high=p.y*innerHeight;
    // Avoid chasing head bob, a turning camera and the first steps of a
    // passer-by. Resize, a substantial move or another menu may re-anchor.
    if(!first && anchor && anchor.w===w && anchor.h===h && anchor.phase===status &&
        anchor.width===innerWidth && anchor.height===innerHeight && anchor.guide===guide?.hidden &&
        (status!=='near'||cloud.matches(':hover')&&matchMedia('(hover:hover)').matches||
         anchor.quiet===captions?.hidden&&anchor.navH===navH&&anchor.rowH===rowH&&anchor.rowW===rowW&&Math.abs(left-anchor.left)<Math.min(115,innerWidth*.13) && Math.abs(high-anchor.high)<66))return;
    // Keep the character's face clear without covering the nearby speaker.
    const close=s.talkTarget && Math.hypot(s.x-partner.x,s.z-partner.z)<1.8;
    const gap=s.talkTarget && innerWidth>=740?(close && innerWidth>=900?108:85):35;
    // In portrait the gap between the two heads often cannot fit the
    // buttons. Keep the bubble outside the pair instead of over Milo.
    const protectHero=status==='near'&&innerWidth<innerHeight&&w<innerWidth*.49;
    const forSide=isRight=>{
      const anchor=!protectHero?left:isRight?Math.max(left,innerWidth*.5):Math.min(left,innerWidth*.5);
      return clamp(isRight ? anchor+gap : anchor-w-gap,8,innerWidth-w-8);
    };
    const controls=touchAreas.map(el=>el.getBoundingClientRect());
    const clearBottom=x=>controls.reduce((edge,rect)=>x+w+9>rect.left && x-9<rect.right && rect.height?
      Math.min(edge,rect.top-10):edge,innerHeight-12);
    const penalty=isRight=>{
      const u=forSide(isRight), center=innerWidth*.5;
      const overlap=(a,b)=>Math.max(0,Math.min(u+w,b)-Math.max(u,a));
      return overlap(left-32,left+32)*4 + overlap(center-innerWidth*.082,center+innerWidth*.082)
        + Math.max(0,h+(innerHeight<520?65:115)-clearBottom(u))*3
        + (isRight === (left<innerWidth*.52) ? 0 : 12);
    };
    // A two-shot needs room for both faces. Pick the quieter edge once
    // per move so the buttons do not slide away from an incoming touch.
    const edge=challenge||world.insertActive&&s.moment||partner.animal&&s.talkTarget;
    if(edge&&framed!==edge){
      const hero=world.projectSpot(s,1.56).x*innerWidth;
      const space=Math.min(left,hero)-(innerWidth-Math.max(left,hero));
      framedRight=challenge?innerHeight>=520:partner.animal?hero<innerWidth*.5:space<0;
    }
    framed=edge;
    let right=edge?framedRight:s.talkTarget && left>w+72 ? false : penalty(true)<=penalty(false);
    let x=edge?(right?innerWidth-w-14:14):forSide(right);
    // A passer-by on the pavement can stand right beside the destination
    // chip. Use the spare part of the pointer gap before obscuring the name.
    const objective=get('objective');
    if(status==='near'&&!edge&&!right&&!objective.hidden&&x<innerWidth*.4){
      const rect=objective.getBoundingClientRect();
      const room=Math.min(left-11,innerWidth*.5-21)-w;
      if(rect.bottom>high-h*.46-8&&rect.right+5<=room)x=Math.max(x,rect.right+5);
    }
    const inReach=x+w>innerWidth*.67;
    const bottom=Math.min(clearBottom(x),innerHeight-(innerHeight<520?65:inReach?192:118));
    const top=innerHeight<520?60:115;
    let ceiling=top;
    if(inReach){
      // Anchor once below the alarms. Avoid following the position of
      // an animated dispatch badge (or its seconds counter) with the taps.
      for(const id of ['chase','injury-status','walk-signal','telemetry']){
        const badge=get(id);
        if(!badge||badge.hidden)continue;
        const rect=badge.getBoundingClientRect();
        if(x+w+8>rect.left&&x-8<rect.right)ceiling=Math.max(ceiling,rect.bottom+8);
      }
    }
    if(protectHero&&x<innerWidth*.4){
      const receipt=get('work-receipt');
      if(!receipt.hidden)ceiling=Math.max(top,receipt.getBoundingClientRect().bottom+5);
    }
    let y=clamp(edge?top:high-h*.46,Math.min(ceiling,Math.max(12,bottom-h)),Math.max(12,bottom-h));
    // Tablet passers-by can also sit against the radar and obscure a
    // delivery step or the new team handoff. Place those against a free edge.
    if(status==='near'){
      [x,y]=freeSpot(x,y,w,h,controls);
      right=x+w/2>left;
    }
    const id=Math.round(x)+','+Math.round(y);
    anchor={x,y,left,high,w,h,rowH,rowW,navH,width:innerWidth,height:innerHeight,phase:status,quiet:captions?.hidden,guide:guide?.hidden};
    if (first || cloud.dataset.xy!==id || cloud.classList.contains('left')===right) {
      cloud.dataset.xy=id;
      cloud.style.transform='translate3d('+Math.round(x)+'px,'+Math.round(y)+'px,0)';
      cloud.style.setProperty('--point',clamp(high-y,19,h-19)+'px');
      cloud.classList.toggle('left',!right);
      first=false;
    }
  }
  function update(nearest,next) {
    if(joined && s.pavement!==joined){clear();return;}
    if(s.moment?.shot.id==='blind-side'&&s.time-s.moment.at<s.moment.shot.seconds){
      if(partner)clear();
      return;
    }
    const handover=s.moment?.held && s.time-s.moment.at<s.moment.shot.seconds &&
      ['give-in','snatch','caught','shake-down'].includes(s.moment.shot.id);
    cloud.toggleAttribute('data-handover',!!handover);
    // After a victory the normal street HUD must not offer the same
    // person's job, friendship or another dialogue over the handover.
    if(handover && status!=='reply'){
      if(partner)clear();
      return;
    }
    if (s.film.talking || s.film.keypad || s.defeat || s.knockedAt != null || s.arrest ||
        s.streetDuelRequest || s.detained || s.streetDuelCall?.detain || s.police.surrender?.defeated) {
      if(partner)clear();
      return;
    }
    if(s.police.interview && canContinue(s.police.officer)) { interview(s.police.officer); return; }
    if(status==='interview') clear();
    if(origin && Math.hypot(s.x-origin.x,s.z-origin.z)>.85 && partner) {
      const person=partner, pair=joined;
      dismiss();
      if(!pair && !person.storyActor && !person.animal)walkAway(s,person);
      return;
    }
    if(!partner && nearest?.id===suppressed && s.time-dismissedAt<1.35)return;
    if(status==='speaking' && partner && !canContinue(partner)) {
      if(Math.hypot(partner.x-s.x,partner.z-s.z)>=4) walkAway(s,partner);
      clear();
    }
    if (partner && performance.now()<blockedUntil && canContinue(partner)) return;
    if (s.aiming && !pistol() || s.inCar || s.onTrain || s.busRide || s.ferry ||
        s.parkRound || s.wheelUntil>s.time || s.skateSession || s.film.scene==='raid' || next?.id==='repel') {
      if (partner) clear();
      return;
    }
    if (status==='reply' && s.time<ending && canContinue(partner)) {
      if(challenge) {
        if(s.streetResistance?.actor!==partner)return clear();
        const remaining=1-(s.time-challenge.start)/3.6;
        if(remaining<=0)return acceptFight();
        challenge.meter.style.transform='scaleX('+remaining.toFixed(3)+')';
      }
      position();
      return;
    }
    if (status==='speaking' && canContinue(partner)) {
      if (!partner.animal && !(partner.fleeUntil>s.time)) partner.talkUntil=s.time+.8;
      if (!partner.storyActor && !partner.animal) partner.heading=Math.atan2(s.x-partner.x,s.z-partner.z);
      position();
      return;
    }
    if (!nearest) {clear();return;}
    if (signature(nearest)!==key || status!=='near') switchPartner(nearest);
    else partner=nearest;
    // Only attach a job to the speaker it belongs to. Don't let a bystander
    // claim a nearby vehicle, front door or cash register as their own.
    const relevant=next && !(pistol() && canRob(s,partner)) && (next.id===partner?.id || (next.id==='pizzeria' && partner?.roomKind==='pizzeria') ||
      (next.id==='film:dealer' && partner?.id==='dealer') ||
      (next.id.startsWith('career:') && partner?.careerActor));
    local.hidden=!relevant;
    if (relevant) {
      if (local.textContent!==next.label||local.dataset.action!==next.id) {
        const id=next.id==='pizzeria'?'food':next.id==='film:dealer'?'dispatch':next.id.startsWith('career:')?'radio':'flag';
        local.replaceChildren(workIcon(id),document.createTextNode(next.label));
      }
      local.dataset.action=next.id;
      local.disabled=!!next.disabled;
    }
    position();
  }
  function start(actor=partner) {
    if (!actor || !canContinue(actor) || status==='interview' || challenge) return;
    const greeting=status==='near' && actor===partner && !distant(actor) && pistol() && canRob(s,actor);
    if(status==='speaking' && actor.id===partner.id) switchPartner(actor);
    else switchPartner(actor,true,joinCircle(s,actor));
    if(greeting) {
      const response={
        mutig:'Nimm die Waffe runter. Dann reden wir.',
        'mürrisch':'Wie soll es mir gehen, wenn du so vor mir stehst?',
        herzlich:'Ich hab einen Schreck bekommen. Ist alles in Ordnung?',
        trocken:'Bis vor einer Sekunde war mein Tag ziemlich gut.',
        eilig:'Ich habe es eilig. Bitte lass mich vorbei.'
      }[personalityOf(actor)];
      showText(response||'Ich bin nervös. Steck das bitte weg.');
    }
    position();
  }
  return {start,update,clear,position,chooseJoined,speaker:bubbles.speaker,
    bubbles:blocked=>bubbles.draw(blocked,!cloud.hidden&&anchor),
    get active(){return status==='speaking'||status==='interview'||!!challenge;},
    dismiss};
}
