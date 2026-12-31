// Visual guidance uses real story / job progress. Selecting a preview in the
// phone never changes a destination, a timer or an objective.
import {shiftArt,stepPicture,workIcon} from './shift-art.mjs';
import {workRoute} from './profession.mjs';
import {dutyPath} from './careers.mjs';
import {activityPictures,transport} from './city-symbols.mjs';
import {roomDestination} from './trail.mjs';
import {HOME_ID} from './map.mjs';

const chapters=[
  [['ward','promise'],['letter','pack']],
  [['letter'],['letter']],
  [['bag','counter','till','unlocked','vault','return'],['pack','talk','key','safe','theft','door']],
  [['evade','hideout','shelter'],['quiet','talk','guard']],
  [['home','inver','landing','profession'],['home','drive','fly','dispatch']],
  [['dealer','pay'],['talk','till']]
];
export function storyBeats(s,point){
  const scene=s.film.scene;
  if(scene==='ward'&&s.film.firstSteps)return {ids:['phone','letter','pack'],stage:0};
  if(scene==='approach')return {ids:['pack','door','walk','safe'],stage:s.interior?1:2};
  if(scene==='pay'&&s.film.peaceful&&point?.markerOnly)return {ids:['door','walk','food'],stage:0};
  if(scene==='pay'&&s.film.rentCancelled)return {ids:['home','letter'],stage:1};
  if(scene==='vault'&&point?.label?.endsWith('raus'))return {ids:['theft','door'],stage:1};
  if(scene==='evade'&&point)return {ids:['door','quiet','radio'],stage:Math.min(2,s.film.cover||0)};
  if(scene==='hideout'&&s.film.lostBag)return {ids:['talk','tool','timing','slip','talk'],stage:Math.min(4,s.film.workStep||0)};
  if(scene==='fuse')return {ids:['quiet','safe','theft'],stage:0};
  if(scene==='service'||scene==='leave')return {ids:['door','quiet'],stage:0};
  if(scene==='stand'||scene==='raid')return {ids:['quiet','guard','door'],stage:scene==='stand'?0:1};
  if(scene==='home'&&s.film.canalClosed)return {ids:['home',s.film.entrusted?'letter':'dispatch'],stage:0};
  const chapter=chapters.find(([scenes])=>scenes.includes(scene));
  if(!chapter)return null;
  const [order,icons]=chapter,stage=order.indexOf(scene),ids=icons.slice();
  if(scene==='till'&&point?.label?.includes('fragen'))ids[stage]='talk';
  if(scene==='home'&&point?.markerOnly)ids[stage]='door';
  if(scene==='hideout'&&point?.label?.includes('Kira'))ids[stage]='talk';
  if(scene==='inver'&&s.film.inver?.foot)ids[stage]='bridge';
  return {ids,stage};
}
// The HUD has room for just the present action and its neighbours. Keys are
// scene-specific so the strip never needs to know a code, location or amount.
const tipPaths={
  bag:[['bag','pistol','talk'],1],
  counter:[['pistol','talk','key'],1],
  card:[['pass','safe','cash'],0],
  keypad:[['talk','key','safe'],1],
  repeat:[['talk','key','safe'],0],
  swipe:[['pass','safe','cash'],1],
  unlocked:[['safe','cash','door'],0],
  exit:[['cash','door'],1],
  taxi:[['phone','taxi','map'],1],
  rosi:[['talk','file','cell'],0],
  cabinet:[['talk','file','cell'],1],
  bars:[['talk','file','cell'],2],
  passage:[['cell','ladder','door'],0],
  ladder:[['cell','ladder','door'],1],
  street:[['cell','ladder','door'],2],
  gateway:[['key','door'],1],
  bus:[['bus','door'],1],
  train:[['train','door'],1]
};
export function hintPictures(s,point,hint){
  if(!hint)return null;
  if(hint==='vault'){
    if(point?.label?.endsWith('raus'))hint='exit';
    else return {ids:['cash','cash','cash'],stage:Math.min(2,s.film.bundles||0)};
  }
  if(hint==='till')hint=s.film.keycard?'swipe':s.film.juriDown&&!s.film.code?'card':
    point?.label?.includes('fragen')?'repeat':'keypad';
  const compact=tipPaths[hint];
  if(compact)return {ids:compact[0],stage:compact[1]};
  const path=storyBeats(s,point);
  if(!path||path.ids.length<=3)return path;
  const first=Math.max(0,Math.min(path.stage-1,path.ids.length-3));
  return {ids:path.ids.slice(first,first+3),stage:path.stage-first};
}
export function routePictures(s,duty=false){
  if(duty)return dutyPath(s);
  const work=workRoute(s);
  return work && {ids:work.steps.map(stepPicture),stage:work.stage};
}
export function streetPictures(s,goal){
  if(!goal.cityStep)return routePictures(s,goal.id.startsWith('career:'));
  const route=activityPictures(s.activities.active);
  if(goal.pickup&&route)return {ids:[transport[goal.pickup],...route.ids],stage:0};
  return route;
}
export function fillPictures(parent,route){
  parent.replaceChildren();
  parent.classList.add('order-strip');
  parent.setAttribute('aria-hidden','true');
  for(const [i,id] of route.ids.entries()){
    const holder=document.createElement('i');
    holder.className=i<route.stage?'stamp':i===route.stage?'here':'later';
    holder.append(workIcon(id));
    parent.append(holder);
  }
}
// Use the same destination as the arrows on the floor. A room shown on
// the way out (after finishing a task) must never point back to the PC.
export function contractRoom(s,room,goal){
  if(goal?.teamHome&&room&&s.interior===HOME_ID&&!s.seat&&!s.jail&&!s.arrest&&
      (s.unit==='lobby'||s.unit==='stairs:1')){
    return {...roomDestination(s,room,goal),label:'Wohnung 101',icon:'home',action:'visit:suite:1:1'};
  }
  if(room&&goal?.branch&&!s.seat&&!s.jail&&!s.arrest){
    if(goal.inside)return goal;
    if(s.unit?.startsWith('suite:'))return {...room.exit,label:'Ins Treppenhaus',icon:'stairs',action:'visit:stairs:'+s.unit.split(':')[1]};
    if(s.unit?.startsWith('stairs:'))return {...room.exit,label:'Zum Empfang',icon:'door',action:'visit:lobby'};
    if(room.exit)return {...room.exit,label:'Zum Ausgang',icon:'door',action:'exit-building'};
  }
  if(room&&goal?.nord&&!s.seat&&!s.jail&&!s.arrest){
    if(goal.inside)return {...goal,icon:goal.action==='nord:1'?'bag':'signal'};
    if(room.exit)return {...room.exit,label:'Zum Ausgang',icon:'door',action:'exit-building'};
  }
  if(!room||!s.profession?.active||!goal?.id?.startsWith('contract:')||
    s.jail||s.arrest||s.defeat||s.seat||!['free','pay','end'].includes(s.film.scene))return null;
  const site=roomDestination(s,room,goal);
  if(!site)return null;
  const cue=(icon,label,action)=>({x:site.x,z:site.z,icon,label,action});
  if(goal.supply&&s.unit==='night')return cue('talk',goal.label,'market');
  if(goal.computer&&site!==room.exit){
    if(s.interior===HOME_ID&&['lobby','stairs:1'].includes(s.unit))
      return cue('home','Wohnung 101','visit:suite:1:1');
    return cue('signal','Zum PC','desk');
  }
  if(s.unit?.startsWith('suite:'))return cue('stairs','Treppenhaus','visit:stairs:'+s.unit.split(':')[1]);
  if(s.unit?.startsWith('stairs:'))return cue('door','Empfang','visit:lobby');
  return cue('door','Ausgang','exit-building');
}
export function focusPicture(caption,s,point,next,roomIcon){
  roomIcon??=next?.siteIcon;
  const duty=next?.id?.startsWith('career:step:');
  const city=next?.id?.startsWith('activity:step:');
  const key=roomIcon?'room:'+roomIcon:point?'story:'+s.film.scene+':'+point.label:duty||city||next?.id?.startsWith('contract:')?next.id:'';
  if(caption.firstElementChild?.dataset?.spot===key||!key&&!caption.firstElementChild)return;
  if(caption.firstElementChild?.dataset?.spot)caption.firstElementChild.remove();
  if(!key)return;
  const route=roomIcon?null:point?storyBeats(s,point):city?activityPictures(s.activities.active):routePictures(s,duty);
  const id=roomIcon||(point&&s.film.scene==='bag'?'bag':route?.ids[route.stage]);
  if(!id)return;
  const icon=workIcon(id);
  icon.dataset.spot=key;
  caption.prepend(icon);
}
// The preview is a link to the next offer, never an automatic acceptance.
export function paintWorkReceipt(button,{receipt,text}){
  const {pay,bonus,radio,unlock}=receipt;
  const tick=document.createElement('i'),top=document.createElement('strong');
  const earned=document.createElement('span'),more=document.createElement('b');
  tick.textContent='✓';
  top.textContent=unlock||'Geschafft';
  earned.textContent='$'+pay;
  if(bonus){
    const extra=document.createElement('em');
    extra.textContent='+$'+bonus;
    extra.prepend(workIcon('timing'));
    earned.append(extra);
  }
  const next=radio?'Funk':'Story';
  more.append(workIcon(radio?'radio':'cinema'),document.createTextNode(next));
  button.dataset.next=radio?'dispatch':'story';
  button.setAttribute('aria-label',text+' '+next+' öffnen');
  button.replaceChildren(tick,top,earned,more);
}
export function paintWorkTrail(button,s,goal,text){
  const duty=goal.id.startsWith('career:'),step=goal.cityStep||goal.id;
  if(button.dataset.step!==step){
    const route=streetPictures(s,goal);
    if(!route)return false;
    fillPictures(button.firstElementChild,route);
    button.dataset.panel=goal.cityStep?'missions':duty?'careers':'profession';
    button.dataset.step=step;
  }
  const label=button.lastElementChild;
  if(label.textContent!==text){
    label.textContent=text;
    button.setAttribute('aria-label',(goal.cityStep?'Auftrag':duty?'Schicht':'Beruf')+' öffnen · '+text);
  }
  return true;
}

export function missionTile({node,button},icon,title,detail,open){
  const tile=button('',open,null,'mission-tile');
  const words=node('span');
  words.append(node('strong',title),node('small',detail));
  tile.append(workIcon(icon),words);
  return tile;
}

export function missionGuide(tools,{story,point,role,onDuty}){
  const {state:s,node,button,panel,close}=tools;
  const route=story?storyBeats(s,point):routePictures(s);
  const [progress,action]=onDuty?.label.split(' · ')||[];
  const labelText=action?.replace(/^(Die|Den|Das|Eine|Einen|Ein) /,'');
  const line=story?point?.label||story.line:labelText?labelText.charAt(0).toUpperCase()+labelText.slice(1):role||'Beruf wählen';
  const lead=button('',story?close:()=>panel('profession'),null,'mission-lead');
  const title=story?'Kapitel '+story.chapter+' · '+story.title:progress?'Beruf · '+progress:'Beruf';
  const label=node('span',null,'mission-copy');
  label.append(node('small',title),node('strong',line));
  label.id='mission-'+(story?'story':'work')+'-summary';
  lead.setAttribute('aria-describedby',label.id);
  lead.setAttribute('aria-label',story?'Weiter':'Beruf');
  lead.title=title+' · '+line;
  if(route){
    const pictures=node('span');
    fillPictures(pictures,route);
    label.append(pictures);
  }
  if(!story&&s.profession.role)lead.append(shiftArt(s.profession.role,s.profession.cleared[s.profession.role]));
  else if(!route)lead.append(workIcon(story?'letter':'dispatch'));
  lead.append(label,node('span','›','mission-arrow'));
  return lead;
}
