import {workshops} from './city-atlas.mjs';
import {savingLabel} from './social-credit.mjs';
import {isAcross} from './licht-routes.mjs';
import {board,walkPoint,startWalk,stopWalk,walkGoal,walkBusy,walkPause,trips,views,murals,fairSite,fairItem,buyMarket,
        orderFor,deliverOrder} from './walks.mjs';

const palettes=[
  ['#372942','#ed6956','#ffde88','#377593'],['#402142','#ee7546','#ffecae','#2a827e'],
  ['#26304a','#f68a68','#ffe9b2','#637192'],['#22293e','#7cc8c4','#fff3cb','#2e7087'],
  ['#263754','#a0b490','#ffe6a7','#4e836c'],['#43365f','#f58b6e','#ffd9a2','#746689'],
  ['#292540','#ff735e','#ffc788','#236c79'],['#1b3351','#f8ad70','#ffedac','#239898'],
  ['#39294a','#93688d','#f3ae8d','#493d69'],['#354166','#76cbb7','#fff1b2','#4195a0']
];
// Tiny original prints for the ten viewpoints. No external textures or fetches.
function postcard(node,v){
  const c=node('canvas',null,'walk-print');
  c.width=152;c.height=82;c.setAttribute('role','img');c.setAttribute('aria-label','Ansichtskarte · '+v.site.district);
  const g=c.getContext('2d');
  const [dark,sky,sun,water]=palettes[v.stamp-1];
  const box=(x,y,w,h,colour)=>{g.fillStyle=colour;g.fillRect(Math.floor(x),Math.floor(y),w,h);};
  box(0,0,152,82,sky);
  const x=28+v.stamp*11%92;
  for(let dy=-13;dy<14;dy++){
    const dx=Math.round(Math.sqrt(170-dy*dy));
    box(x-dx,24+dy,2*dx+1,1,sun);
  }
  for(let i=0;i<6;i++)box((i*31+v.stamp*19)%143,6+(i*i*7)%26,6+i,1,sun);
  for(let i=0;i<21;i++){
    const h=v.stamp===5?9+Math.round(9*Math.sin(i*.55)):3+(i*11+v.stamp*7)%17;
    box(i*8,52-h,9,h,water);
  }
  box(0,51,152,31,water);
  for(let i=0;i<28;i++)box((i*23+v.stamp*5)%150,52+(i*13)%28,3+i%6,1,i%3?dark:sun);
  const line=(ax,ay,bx,by,col,width=1)=>{
    const n=Math.max(Math.abs(ax-bx),Math.abs(ay-by));
    for(let j=0;j<=n;j++)box(ax+(bx-ax)*j/n,ay+(by-ay)*j/n,width,width,col);
  };
  const block=(x,y,w)=>{
    box(x,y,w,53-y,dark);
    for(let k=x+3;k<x+w-2;k+=5)for(let j=y+3;j<51;j+=6)if((j+k)%4)box(k,j,2,3,sun);
  };
  if([1,2,3,9].includes(v.stamp)){
    for(let i=0;i<6;i++)block(5+i*24,13+(i*9+v.stamp*13)%23,15+i%2*6);
    const n=v.stamp===1?2:4;block(11+n*24,12,6);box(13+n*24,4,1,12,dark);
    if(v.stamp===2)for(let i=0;i<9;i++)box(52+i*6,35,6,5,i%2?sky:sun);
    if(v.stamp===9){box(50,26,25,17,dark);box(53,29,19,10,sky);box(56,31,6,6,sun);}
  }else if([4,7].includes(v.stamp)){
    for(const base of v.stamp===7?[20,75,111]:[89,115]){
      box(base,21,5,32,dark);line(base,22,base-18,12,dark,2);line(base-18,12,base-5,29,dark);
      box(base-18,12,1,22,dark);box(base-21,32,8,6,sun);
    }
    box(0,50,152,4,dark);box(40,55,30,4,dark);box(48,50,10,5,sun);
  }else if(v.stamp===6){
    box(22,39,34,15,dark);box(107,20,5,34,dark);box(103,16,13,8,dark);box(105,18,9,3,sun);
    line(36,22,71,12,dark,3);line(53,17,47,6,dark,2);line(54,19,55,28,dark,2);line(38,22,32,16,dark,2);
  }else{
    for(let i=0;i<5;i++){
      const px=11+i*31,h=6+(11*i+v.stamp)%18;
      box(px,51-h,3,h,dark);
      for(let d=-6;d<=6;d++)box(px-5+Math.abs(d>>1),50-h+d,13-Math.abs(d),2,dark);
    }
    if(v.stamp===8||v.stamp===10){box(56,65,33,4,dark);box(68,35,2,30,dark);for(let k=0;k<20;k++)box(71,40+k,k,1,sun);}
    if(v.stamp===5){box(56,32,23,21,dark);line(53,33,67,23,dark,3);line(67,23,81,33,dark,3);box(62,40,5,7,sun);}
  }
  box(0,78,152,4,dark);
  return c;
}

function mode(kind){
  if(kind==='bike')return 'Mit dem Velo anhalten';
  if(kind==='ferry')return 'Zu Fuss an Bord · 36 s Fahrt';
  return 'Stopps zu Fuss';
}

function distanceTo(from,to){
  return Math.round(Math.hypot(from.x-to.x,from.z-to.z))+' m';
}

export function walkPanel(t,tab='trips'){
  const {state:s,node,body,button,section,line,caption,changed,message,close,routeButton,panel,heading}=t;
  const walks=s.walks;
  heading.textContent='Stadtstreifzüge';
  const tabs=node('div',null,'street-tabs');
  for(const [id,text] of [['trips','Pinnwand'],['cards','Karten '+walks.cards.length+'/10'],['walls','Kunst '+walks.murals.length+'/3']]){
    const b=button(text,()=>panel('walks',id));
    b.setAttribute('aria-pressed',String(tab===id));
    tabs.append(b);
  }
  body.append(tabs);
  if(tab==='cards'){
    body.append(caption('Sammle zehn Motive in zehn Quartieren. Steig aus und geh zu Fuss bis an den Stand, um die Karte abzustempeln.'));
    const grid=node('div',null,'walk-prints');
    for(const v of views){
      const p=v.site,earned=walks.cards.includes(p.id),card=node('article',null,'walk-print-wrap');
      card.append(node('strong',String(v.stamp).padStart(2,'0')+' / '+p.district));
      if(earned)card.append(postcard(node,v),node('b',v.title),caption(v.note));
      else card.append(caption(p.name),routeButton(p,'Entdecken'));
      grid.append(card);
    }
    body.append(grid);
    return;
  }
  if(tab==='walls'){
    for(const w of murals){
      const found=walks.murals.includes(w.id);
      body.append(line(w.name+' · '+w.artist,found?w.note:'Schau hinter dem Stand «'+workshops[w.rank].name+'» nach.',routeButton(w)));
    }
    return;
  }
  const active=walks.active,across=isAcross(s);
  if(across&&!s.crossing)body.append(line('Alle Streifzüge starten in Westkai',
    'Die Schnellfähre bringt dich gratis in 17 s hinüber. Dein Fahrzeug bleibt hier.',
    button('Zur Schnellfähre',()=>panel('voyage'),'anchor')));
  if(active){
    const p=walkGoal(s),paused=walkPause(s);
    body.append(section(trips[active.kind][0]+' · '+(active.step+1)+'/'+active.stops.length));
    if(paused)body.append(caption('Pausiert · '+paused+' Dein Fortschritt bleibt gespeichert.'));
    else if(p&&s.ferry)body.append(caption(p.label+' · '+p.name));
    else if(p)body.append(line(p.label,p.name+' · '+distanceTo(s,p)+' · '+mode(active.kind),routeButton(p,'Weiter')));
    if(active.tips&&walks.paid[active.kind]!==s.day)body.append(caption('$'+active.tips+' Trinkgeld bei Abschluss dieser Runde.'));
    for(let n=0;n<active.stops.length;n++)body.append(caption((n<active.step?'✓ ':n===active.step?'→ ':'○ ')+walkPoint(active.stops[n]).name));
    if(!s.ferry)body.append(button('Runde abbrechen',()=>{
      if(!stopWalk(s))return;
      changed();panel('walks');
    }));
  }
  const market=fairSite(s),[food,item,price]=fairItem(s);
  const stock=s.life[item]>=9?' · Fach voll':s.money<price?' · Dir fehlen $'+(price-s.money):'';
  body.append(section('Wandermarkt · Tag '+s.day),
    line(market.name,walks.market===s.day?'Heute ausverkauft · Morgen geht es weiter.':food+' · $'+price+stock,routeButton(market)));
  if(active)return;
  const busy=walkBusy(s);
  body.append(section(across?'Heute in Westkai':'Heute im Viertel'),caption(busy||
    (across?'Du kannst deine Runde schon vor der Überfahrt wählen.':'Ida zeigt dir drei Orte in der Nähe.')+
    ' Du hast keinen Zeitdruck. Jede Runde zahlt einmal pro Tag.'));
  const start=(r,order)=>{
    if(!startWalk(s,r.kind,order)){message(walkBusy(s)||'Heute ist diese Aufgabe erledigt.');return;}
    changed();
    close();
  };
  for(const row of board(s)){
    const p=walkPoint(row.stops[row.step]);
    const done=!row.amount&&['favour','shore'].includes(row.kind);
    const control=button(done?'Erledigt':row.order?'Planen':'Los',()=>{
      if(busy){message(busy);return;}
      if(!row.order)return start(row);
      const order=[];
      const choose=()=>{
        const pay=row.amount?'Bei Abschluss $'+row.amount+' plus $5 pro erfülltem Wunsch.':'Heute bereits bezahlt. Eine weitere Runde bringt weder Lohn noch Trinkgeld.';
        body.replaceChildren(button('Zur Pinnwand',()=>panel('walks')),section(row.title),
          caption('Wähle die Reihenfolge der drei Stopps. '+pay));
        body.scrollTop=0;
        for(let n=0;n<order.length;n++){
          const dest=walkPoint(order[n]),from=n?walkPoint(order[n-1]):s;
          body.append(caption((n+1)+' · '+dest.name+' · '+distanceTo(from,dest)));
        }
        let n=order.length+1;
        for(const id of row.stops)if(!order.includes(id)){
          const place=walkPoint(id);
          const o=walkPoint(order.at(-1))||s;
          const add=button('Stopp '+n,()=>{order.push(id);choose();});
          add.setAttribute('aria-description',place.name+' · '+distanceTo(o,place));
          body.append(line(place.name,place.host+' · '+distanceTo(o,place),add));
        }
        if(n===4)body.append(button('Route starten',()=>start(row,order),'flag','gold'));
        if(order.length)body.append(button('Letzten Stopp entfernen',()=>{order.pop();choose();}));
      };
      choose();
    },'flag',row.kind==='nearby'?'gold':'');
    control.disabled=done||!!busy;
    control.setAttribute('aria-description',row.title+' · '+mode(row.kind));
    const reward=row.amount?' · $'+row.amount:done?' · Morgen wieder':' · Ohne Lohn';
    const detail=across&&row.kind==='nearby'?'Mit Ida zu drei Ständen in Westkai':row.detail;
    const details=done?detail:detail+' · '+mode(row.kind)+' · '+distanceTo(s,p)+' zum '+(row.step?'nächsten Stopp':'Start');
    body.append(line(row.title+reward,details,control));
  }
}
export function walkOrder(t){
  const {state:s,heading,body,button,section,caption,close,changed}=t;
  const row=orderFor(s);
  if(!row)return close();
  heading.textContent=row.p.name;
  body.append(section(row.p.host),caption('«'+row.note+'»'));
  let ended=false;
  row.choices.forEach((name,index)=>body.append(button(name,()=>{
    if(ended)return;
    ended=true;
    deliverOrder(s,index,row.p.id);
    changed();close();
  })));
}
export function walkFair(t){
  const {state:s,heading,body,button,line,message,close,changed}=t;
  const [name,item,price,base]=fairItem(s);
  heading.textContent='Wandermarkt';
  body.append(line(name+savingLabel(base,price),item==='meal'?'Für den Hunger · eine Portion':'Für den Durst · eine Flasche',button('Kaufen · $'+price,()=>{
    if(fairItem(s)[2]!==price){close();return message('Der Preis hat sich geändert. Frag nochmals nach.');}
    if(!buyMarket(s))return message(s.money<price?'Dir fehlen $'+(price-s.money)+'.':'Dein Fach ist voll.');
    changed();close();
  },'bag','gold')));
}
