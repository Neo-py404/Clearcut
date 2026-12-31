// The phone is a read-only view of the current objective. Opening it must
// never accept a shift, set a second waypoint or complete an interaction.
import {custodyProgress,serviceGoal} from './custody.mjs';
import {atBarrier,atInver,inverObjective,inverTotal,isRoadCar} from './inver.mjs';
import {filmPoint} from './campaign.mjs';
import {workIcon} from './shift-art.mjs';
import {board,random} from './title-pixels.mjs';
import {branches,branchGoal,branchReward,currentBranch} from './bank-branches.mjs';
import {buildingFor} from './map.mjs';

const escapeRoute=[['talk','Rosi'],['file','Feile'],['cell','Gitter'],['ladder','Leiter']];
const releaseRoute=[['talk','Rosi'],['plate','Kenan'],['call','Antrag'],['door','Tor']];
const inverRoute=[['drive','Wagen'],['guard','Westtor'],['bridge','A7'],['rotor','Abflug']];

function custodyFocus(s) {
  const c=s.jail,p=custodyProgress(s),job=serviceGoal(c);
  const watch={status:p.guardClock,urgent:p.guardActive||p.guardWarning};
  if(s.unit==='tunnel')return {
    ...watch,kind:'tunnel',chapter:'Flucht · Kanalnetz',title:'Finde eine gelbe Leiter',
    detail:'Rot zeigt dich auf der Skizze. Gold markiert die Leitern.',
    route:[['cell','Trakt B'],['ladder','Leiter'],['home','Strasse']],stage:1,sketch:true
  };
  const base={...watch,kind:'cell',chapter:'Trakt B · Restzeit '+p.clock};
  if(c.exposed&&(p.guardWarning||p.guardActive))
    return {...base,title:'Häng das Poster auf!',detail:'Verdeck das Loch, bevor die Wache es sieht.',icon:'guard'};
  if(c.key)return {...base,title:p.hint,detail:'Der Schlüssel passt am Haupttor.',icon:'key'};
  if(job&&!c.digging&&!p.wallWork) {
    const help=c.help==='kenan'?[['letter','Rezept'],['spoons','Rühren'],['plate','Tisch']]:
      [['letter','Buch'],['inspect','Schach'],['letter','Rückgabe']];
    if(c.help)return {...base,title:p.hint,detail:job.detail,route:help,stage:c.step};
    if(c.stockStep)return {...base,title:p.hint,detail:job.detail,icon:'plate'};
    return {...base,title:p.hint,detail:job.detail,route:releaseRoute,stage:c.reviewed?3:2};
  }
  if(c.spoon||c.spoonHint&&!c.file&&!c.marked) return {
    ...base,title:c.spoon?p.hint:'Hol einen Löffel an der Ausgabe',
    detail:c.spoon?'Vor der Kontrolle das Poster wieder aufhängen.':'Hinter dem Poster beim linken Bett ist ein Riss.',
    route:[['spoons','Ausgabe'],['inspect','Poster'],['ladder','Kanal']],stage:c.spoon?1:0
  };
  if(c.marked||c.file||c.scores||c.refillAt>c.elapsed) {
    const waiting=c.refillAt>c.elapsed;
    return {...base,title:p.hint,detail:c.scores===6?'Durchs Gitter in den Wartungsgang.':
      waiting?'Sortiere in der Zwischenzeit Beschwerden am Tisch.':
      c.file?'Im goldenen Feld tippen · '+c.scores+'/6':'Durchsuche die Handtücher im gelben Schrank.',
      route:escapeRoute,stage:c.file?2:1};
  }
  if(c.penalty)return {...base,title:'Restzeit verkürzen',
    detail:c.work<6?'Am Tisch Beschwerden sortieren · −15 s pro Stück.':'An der Essensausgabe liegt ein Löffel.',icon:c.work<6?'letter':'spoons'};
  return {...base,title:p.hint,detail:'Hilf Rosi und Kenan. Dann kannst du die Entlassung beantragen.',
    route:c.kenan?[releaseRoute[1],releaseRoute[0],...releaseRoute.slice(2)]:releaseRoute,
    stage:c.rosi||c.kenan?1:0};
}

function inverFocus(s) {
  const goal=inverObjective(s),{cleared,foot,bridge}=s.film.inver;
  const base={kind:'inver',chapter:'Kapitel 04 · Raus aus Westkai',route:inverRoute};
  if(s.interior) {
    const exit=filmPoint(s);
    return {...base,title:exit?.label||'Geh nach draussen',detail:'Zur Heimgarage. Von dort geht es nach Inver.',stage:0};
  }
  base.goal=goal;
  base.status=Math.round(Math.hypot(s.x-goal.x,s.z-goal.z))+' m';
  if(foot&&!s.inCar) {
    const ready=cleared===inverTotal;
    return {...base,stage:ready?3:2,title:goal.label,detail:!atInver(s)?'Geh zum markierten Punkt an der A7.':
      ready?'Der Helikopter holt dich ab. Greif die Kufe.':
      bridge===false?'Setz die Fahrt nach Inver fort.':'Westsperre · '+cleared+'/'+inverTotal};
  }
  if(!isRoadCar(s))return {...base,title:goal.label,stage:0,
    detail:s.stars&&goal.id!=='inver-car'?'Verlier zuerst die Streife.':'Deine Adresse ist aufgeflogen. Nimm einen Wagen nach Inver.'};
  if(atBarrier(s))return {...base,stage:1,title:'Auf die A7',detail:'Durchs Westtor fahren. Bleib im Wagen.'};
  return {...base,stage:1,title:'Nach Inver · A7 West',
    detail:'Fahr unter dem grünen Schild «Inver» hindurch.'};
}

export function missionFocus(s) {
  if(s.jail)return custodyFocus(s);
  if(s.film.scene==='inver'&&s.rating==='brutal')return inverFocus(s);
  if(s.branches?.phase){
    const next=branchGoal(s,buildingFor);
    if(next){
      const b=currentBranch(s),r=s.branches;
      return {kind:'filiale',chapter:b.job+' · '+(r.done+1)+'/3',stage:r.phase-1,branch:b,
        title:next.label,detail:r.phase===1?b.district+' · '+b.game:
        r.phase===2?'Um die Theke herum zum leuchtenden Fach.':b.drop+' · Übergabe an Kira',
        route:[['letter','Schalter'],['bag','Tasche'],['cash','Abgabe']],
        status:'$'+branchReward(s),goal:next.inside||s.interior?null:next};
    }
  }
  return null;
}

// Small original postcards, drawn only when the phone opens. The imagery
// matches the next landmark rather than advertising a different mission.
function postcard(kind,branch) {
  const {image,rect:r,line:l,poly:p,disk:d,glow:g,text,ramp}=board(192,46);
  const night='#0e162e',steel='#455475',mint='#78f5d0',gold='#ffce66',white='#fff4d3',red='#ff5147';
  image.className='brief-art';
  image.setAttribute('aria-hidden','true');
  if(kind==='filiale'){
    const tint=n=>'#'+n.toString(16).padStart(6,'0');
    const brass=tint(branch.trim),lit=tint(branch.signal);
    ramp(0,46,tint(branch.wall),night);
    for(let x=0;x<192;x+=7){
      r(steel,x,0,4,46);
      r(night,x+1,0,1,46);
    }
    r(night,7,5,85,35);r(brass,8,6,83,33);r('#202940',9,7,81,31);
    for(let x=13;x<90;x+=7)r(lit,x,10,3,1);
    text(branch.sign,50-3*branch.sign.length,14,white);
    for(let i=0;i<3;i++)r(i<=branches.indexOf(branch)?brass:steel,26+i*16,29,12,3);
    r(night,112,0,57,46);r(steel,114,0,53,46);
    d(night,140,23,23);d(brass,140,23,21);d(steel,140,23,18);d(night,140,23,15);
    d(lit,140,23,10);d(steel,140,23,8);
    r(white,128,22,25,2);r(white,139,12,2,23);d(brass,140,23,5);d(night,140,23,3);
    for(const y of [7,33])r(brass,163,y,8,6);
    g(146,12,11,lit,.23);
  }else if(kind==='inver'){
    const rand=random(7);
    ramp(0,29,'#474781','#fa976b');
    g(119,20,24,gold,.5);d(white,119,20,9);
    for(let x=0;x<192;){
      const w=rand(9)+4,h=rand(13)+(x<66||x>135?9:0);
      r(steel,x,29-h,w,h);
      for(let j=2;j<h;j+=4)if(rand(3))r(gold,x+1,28-j,2,1);
      x+=w+1;
    }
    r(night,0,28,192,18);
    for(const x of [22,81,131,176]){
      r(night,x,5,4,27);l(night,x,5,x-31,28);l(night,x+4,5,x+35,28);
      g(x+1,4,6,red,.43);r(red,x+1,4,2);
    }
    p(steel,87,28,110,28,177,46,16,46);
    l(white,90,28,36,45);l(white,107,28,159,45);
    for(let y=31;y<46;y+=5)r(gold,97,y,2,3);
    r(night,38,19,3,19);r(night,33,6,43,16);r(white,33,5,42,15);r('#116675',34,6,40,13);
    text('INVER',37,9,white);l(mint,67,13,71,9,71,13);l(mint,67,9,71,9);
    r(night,61,18,4,18);r(night,129,18,4,18);r(night,61,16,72,3);
    for(const x of [66,126]){
      r(white,x,21,2,13);
      for(let y=21;y<33;y+=4)r(red,x,y,2,2);
    }
    for(const x of [83,108]){g(x,20,5,mint,.5);r(mint,x,19,3,2);}
    r(gold,89,9,17,10);r('#183847',90,10,15,8);text('A7',92,10,white);
  }else if(kind==='cell'){
    ramp(0,46,'#263651','#0c142c');
    r('#080f22',104,2,63,28);r('#4f758b',106,4,59,24);
    p('#325678',106,28,165,28,137,46,50,46);
    d(white,134,14,8);g(134,15,20,'#e7eafe',.4);
    r(night,106,17,59,2);
    for(let x=108;x<165;x+=10){
      r(night,x,4,3,24);r(steel,x,4,1,24);
      p('#162645',x,28,x+3,28,x-25,46,x-33,46);
    }
    r(night,12,0,59,46);r(steel,14,2,55,44);r(night,17,4,48,42);
    for(let x=21;x<66;x+=8){r(steel,x,4,3,42);r('#7189a1',x,4,1,42);}
    r(night,13,25,53,3);r(gold,51,22,13,10);r(night,58,25,2,5);
    r('#193445',61,8,20,19);r(mint,62,9,18,17);text('B',66,11,night,2);
    for(const x of [5,83,174,186])r(night,x,0,5,46);
  }else {
    ramp(0,46,'#273852','#091327');
    r('#285870',0,34,192,12);
    for(let x=0;x<192;x+=13)r('#4b8b91',x,35+x%10,8,1);
    for(let x=8;x<190;x+=35){r(steel,x,8,6,26);r(night,x+4,8,2,26);}
    r(steel,0,5,192,4);r(night,0,9,192,3);
    p('#7ef6d733',85,0,107,0,129,37,63,37);g(96,2,23,mint,.6);
    for(const x of [87,103])r(gold,x,0,2,36);
    for(let y=3;y<36;y+=6)r(gold,88,y,16,2);
    r(white,84,0,24,2);
  }
  return image;
}

export function renderFocus({node,body,button,close,panel},focus) {
  const card=node('article',null,'mission-brief');
  card.dataset.focus=focus.kind;
  const head=node('div',null,'brief-meta');
  head.append(node('span',focus.chapter));
  if(focus.status)head.append(node('b',focus.status,focus.urgent?'urgent':''));
  card.append(postcard(focus.kind,focus.branch),head);
  const title=node('strong',focus.title,'brief-title');
  if(focus.icon)title.prepend(workIcon(focus.icon));
  card.append(title,node('p',focus.detail));
  if(focus.route){
    const route=node('ol',null,'brief-route');
    for(const [i,[picture,label]] of focus.route.entries()){
      const step=node('li',null,i<focus.stage?'done':'');
      if(i===focus.stage)step.setAttribute('aria-current','step');
      step.append(workIcon(picture),node('span',label));
      route.append(step);
    }
    card.append(route);
  }
  const actions=node('div',null,'brief-actions');
  if(focus.sketch)actions.append(button('Kanalskizze',()=>panel('inventory','sewerPlan'),'map'));
  if(focus.goal)actions.append(button('Auf Karte',()=>panel('map',{...focus.goal,fromMission:true}),'map'));
  actions.append(button('Weiterspielen',close,null,'gold'));
  card.append(actions);
  body.append(card);
}
