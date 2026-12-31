import {analyzeBoard, assignment, chapterCount, makeBoard, signalPurpose} from './desk.mjs';
import {completedMail,contractMail,playDeskTile} from './profession.mjs';
import {places} from './map.mjs';
import {timeLabel} from './habitat.mjs';

function element(tag,style,text){
  const el=document.createElement(tag);
  if(style)el.className=style;
  if(text!=null)el.textContent=text;
  return el;
}
function action(title,click,style='pc-key'){
  const b=element('button',style,title);
  b.type='button';
  b.addEventListener('click',click);
  return b;
}
const dots={
  mail:['0011111111111100','0122222222222210','0142222222222410','0144222222224410','0124412222144210','0122441221442210','0122244114422210','0122144444412210','0121422442241210','0114222222224110','0142222222222410','0111111111111110'],
  grid:['0000111111111000','0000144444441000','0111144111441110','0122141111141210','0111144333441110','0000144333441000','0111144333441110','0122141111141210','0111144111441110','0000144444441000','0000111111111000','0000010101010000'],
  files:['0111111000000000','0155555111111100','0155555555555100','0111111111111110','0122222222222210','0133333333333310','0133333333333310','0133333333333310','0133333333333310','0133333333333310','0111111111111110','0000000000000000']
};
function glyph(type){
  const c=element('canvas','pc-glyph');
  c.setAttribute('aria-hidden','true');
  c.width=16;c.height=12;
  const g=c.getContext('2d');
  dots[type].forEach((s,y)=>[...s].forEach((n,x)=>{
    if(!+n)return;
    g.fillStyle=['','#11203a','#fff6d7','#ffc55b','#4afdd2','#c97549'][n];
    g.fillRect(x,y,1,1);
  }));
  return c;
}

// A small static framebuffer, so leaving the computer open never costs
// another 3D frame. Everything fits on the same virtual desktop on touch.
function wallpaper(){
  const c=element('canvas','pc-sky');
  c.width=368;c.height=206;
  c.setAttribute('aria-hidden','true');
  const g=c.getContext('2d');
  function rect(x,y,w,h,color){
    g.fillStyle=color;g.fillRect(Math.floor(x),Math.floor(y),Math.floor(w),Math.floor(h));
  }
  const sky=g.createLinearGradient(0,0,0,163);
  ['#153255','#34538b','#b26892','#ff966d','#ffcf76'].forEach((v,i)=>sky.addColorStop(i/4,v));
  rect(0,0,368,206,sky);
  for(let j=0;j<56;j++)rect((j*129)%368,(j*j*37)%75,1,1,j%4?'#adc4e688':'#ffedd0');
  for(let i=-37;i<=37;i++){
    if(i>7&&i%6===0||i>22&&i%6===1)continue;
    const w=Math.round(Math.sqrt(37*37-i*i));
    rect(88-w,76+i,w*2,1,i>3?'#ffb763':'#ffdf8a');
  }
  for(let n=0;n<3;n++){
    let x=-3;
    const col=['#845985','#404474','#21345b'][n];
    for(let j=0;x<370;j++){
      const w=6+((j*5+n*13)%13);
      const h=11+(j*17+7*n)%38+Math.round((1-Math.min(1,Math.abs(x-88)/82))*-15)+n*7;
      const y=124+n*13-h;
      rect(x,y,w,h+8,col);
      if(j%3===1){rect(x+3,y-4,w-5,5,col);rect(x+5,y-12,1,9,col);}
      for(let cx=x+2;cx<x+w-2;cx+=4)for(let cy=y+3;cy<y+h;cy+=5)
        if((cx*cy+n*5)%7<2)rect(cx,cy,2,2,cy%4?'#ffb183':'#69beba');
      x+=w+1;
    }
    rect(0,124+n*13,368,35,col);
  }
  rect(0,148,368,58,'#153557');
  for(let i=0;i<276;i++)rect((i*317)%368,149+(i*73)%57,2+i%10,1,i%8?'#29577a':'#d27866');
  for(let i=0;i<46;i++)rect(66+(i*11)%39,148+i,3+(i*13)%20,1,i%3?'#ef895e':'#89466c');
  const dark='#101e37';
  for(const x of [18,140,275]){
    rect(x,98,4,72,dark);
    rect(x-3,106,10,4,dark);
    rect(x+1,94,2,4,'#ff725d');
    for(let j=-67;j<=67;j++)rect(x+j,101+Math.sqrt(Math.abs(j))*4.1,2,1,dark);
    for(let j=-56;j<57;j+=7)rect(x+j,102+Math.sqrt(Math.abs(j))*4,1,39-Math.sqrt(Math.abs(j))*4,dark);
  }
  rect(0,141,368,5,dark);
  for(let j=0;j<5;j++){rect(36+j*16,134,15,7,'#ac4953');rect(37+j*16,135,13,3,'#ffe5a8');}
  for(let i=0;i<24;i++)rect(i*16,194+i*19%8-4,17,30,dark);
  return c;
}

const glyphs=['↑','→','↓','←'];
const apps=[['mail','Post'],['grid','Hacken'],['files','Archiv']];
function trace(tile,mask,powered,highlight){
  tile.classList.toggle('lit',powered);
  tile.classList.toggle('nudge',highlight);
  for(let d=0;d<4;d++)tile.children[d].hidden=!(mask&(1<<d));
}
export function mountDesktop(tools,ctx){
  const {state:s,body,changed,close,routeButton}=tools;
  const desk=s.desk,root=element('div','pc-shell');
  const content=element('div','pc-work');
  const boardWindow=element('section','pc-window');
  const task=element('div','pc-task');
  const status=element('strong','pc-net');
  const main=element('div','pc-main');
  const title=element('strong');
  const top=element('div','pc-bar');
  const tabs=element('nav','pc-nav');
  const buttons=new Map();
  tabs.setAttribute('aria-label','Programme');
  const select=key=>{
    ctx.stopVoice?.();
    boardWindow.hidden=!key;
    for(const [id,b] of buttons)b.setAttribute('aria-pressed',String(id===key));
    main.replaceChildren();
    main.scrollTop=0;
    boardWindow.classList.toggle('wide',key==='grid');
    status.textContent=desk.cleared+' gelöst · $'+s.money;
    if(key==='mail')mail();
    if(key==='grid')game();
    if(key==='files')files();
  };
  for(const [id,label] of apps){
    const b=action('',()=>{ctx.effect('key2');select(id);},'pc-icon');
    b.dataset.program=id;
    b.append(glyph(id),element('span','',label));
    buttons.set(id,b);tabs.append(b);
  }
  top.append(title,action('−',()=>select(null),'pc-min'));
  top.lastChild.setAttribute('aria-label','Programm minimieren');
  boardWindow.append(top,main);
  content.append(tabs,boardWindow);
  task.append(action('Abmelden',close),status,element('time','',timeLabel(s)));
  root.append(wallpaper(),content,task);
  body.append(root);
  const small=(str)=>element('div','pc-small',str);
  const text=str=>element('p','',str);
  const button=(str,fn)=>action(str,fn,'pc-key primary');
  function mail(){
    const contract=contractMail(s);
    const job=contract||assignment(desk.cleared,s.rating==='brutal'&&!s.film?.peaceful);
    const purpose=signalPurpose(s,contract);
    ctx.speak?.(job.subject,job.author);
    const board=makeBoard(desk.cleared);
    title.textContent='Posteingang · 1 neu';
    const why=element('div','pc-purpose');
    why.append(element('b','',purpose.label),element('span','',purpose.reason));
    const {par}=analyzeBoard(board);
    const pay=element('div','pc-reward');
    pay.append(element('strong','','+$'+board.base),element('span','',desk.hints?'Tipp genutzt':desk.turns>par?'Bonus verpasst':'+$8 ohne Tipp in max. '+par+' Zügen'));
    main.append(small('VON  '+job.author.toUpperCase()+'   /   '+String(desk.cleared+1).padStart(2,'0')),
      element('h3','',job.title),why,text(job.subject),pay,
      button(desk.turns?'Weiterhacken':'Hacken starten',()=>{ctx.effect('zip'); select('grid');}));
  }
  function files(){
    title.textContent='Archiv';
    main.append(small('BORDJOURNAL · '+desk.perfect+' PERFEKT'));
    if(!desk.cleared)main.append(text('Netz offline. Löse den ersten Auftrag im Posteingang, um die Meldung zu lesen.'),button('Zur Post',()=>select('mail')));
    for(let i=desk.cleared-1;i>=Math.max(0,desk.cleared-chapterCount);i--){
      const job=completedMail(s,i)||assignment(i,s.rating==='brutal'&&!s.film?.peaceful);
      const place=places.find(p=>p.id===job.place);
      const entry=element('article');
      entry.append(element('b','',job.title),text(job.answer));
      if(place && !['inver','pay','profession','dealer'].includes(s.film.scene))entry.append(routeButton(place,'Route · '+place.name));
      main.append(entry);
    }
  }
  function game(){
    const b=makeBoard(desk.cleared),n=b.n;
    const order=contractMail(s)||assignment(b.index,s.rating==='brutal'&&!s.film?.peaceful);
    const puzzle=element('div','pc-puzzle'),grid=element('div','pc-grid');
    const info=element('div','pc-info'),live=small('');
    live.setAttribute('role','status');
    title.textContent='Leitungen · '+(desk.cleared+1);
    grid.style.setProperty('--cols',n);
    const nodes=[];
    let hint=-1,finished=false;
    const refresh=(v=analyzeBoard(b,desk.rotations))=>{
      for(const [i,tile] of nodes.entries()){
        trace(tile,v.tiles[i],v.hot.has(i),i===hint);
        const mark=i===b.start?'Start':i===b.signal?'Relais':i===b.end?'Ziel':'Leitung';
        const arrows=glyphs.filter((_,d)=>v.tiles[i]&(1<<d)).join(' ');
        tile.setAttribute('aria-label',mark+' '+(i+1)+' '+arrows+(v.hot.has(i)?' aktiv':''));
        tile.disabled=finished||!v.tiles[i];
      }
      live.textContent=finished?'Signal aktiv':hint>=0?'Markiertes Feld drehen':desk.turns+' Züge · Ziel '+v.par;
    };
    function play(i){
      if(finished)return;
      const v=playDeskTile(s,b,i);
      if(!v)return;
      hint=-1;
      finished=v.complete;
      refresh(v);
      if(finished){
        ctx.effect('tuned');
        ctx.speak?.(order.answer,order.author);
        status.textContent=desk.cleared+' gelöst · $'+s.money;
        info.replaceChildren(small('SIGNAL STEHT'),element('h3','', '+$'+v.pay+(v.perfect?' · Perfekt':'')),text(order.answer),
          button('Nächste Post',()=>select('mail')));
        info.lastChild.focus({preventScroll:true});
      }else ctx.effect('key'+(i%4));
      changed();
    }
    for(let i=0;i<n*n;i++){
      const key=action('',()=>play(i),'pc-tile');
      key.dataset.tile=i;
      for(let j=0;j<4;j++)key.append(element('i'));
      key.append(element('span'));
      if(i===b.start||i===b.end)key.classList.add(i===b.start?'input':'output');
      if(i===b.signal)key.classList.add('relay');
      key.addEventListener('keydown',e=>{
        const dir=['ArrowUp','ArrowRight','ArrowDown','ArrowLeft'].indexOf(e.key);
        if(dir<0)return;
        e.preventDefault();
        for(let j=i+[ -n,1,n,-1 ][dir];j>=0&&j<n*n;j+=[ -n,1,n,-1 ][dir]){
          if(dir%2&&Math.floor(j/n)!==Math.floor(i/n))break;
          if(!nodes[j].disabled){nodes[j].focus();break;}
        }
      });
      grid.append(key);nodes.push(key);
    }
    const controls=element('div','pc-row');
    controls.append(action('Tipp',()=>{
      hint=analyzeBoard(b,desk.rotations).hint;desk.hints++;
      refresh();changed();nodes[hint]?.focus({preventScroll:true});
    }),action('Neu',()=>{
      desk.rotations='';desk.turns=0;hint=-1;
      refresh();changed();
    }));
    const route=element('div','pc-route');
    route.setAttribute('aria-label','Von links über die Raute nach rechts');
    for(const node of ['Start','→','◆','→','Ziel'])route.append(element('span','',node));
    info.append(small(signalPurpose(s,contractMail(s)).label.toUpperCase()+'  /  $'+b.base),element('h3','','Signal leiten'),
      route,text('Tippe die Leitungen an, um sie zu drehen.'),live,controls);
    puzzle.append(grid,info);main.append(puzzle);refresh();
    nodes[b.start].focus({preventScroll:true});
  }
  select('mail');
  return ()=>{ctx.stopVoice?.();root.remove();};
}
