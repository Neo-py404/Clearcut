import {tracks} from './recordings.mjs';
import {originals} from './mixtape.mjs';
import {catalogue,originalFor,recording,nextRecord,programs,scoreProgram} from './soundtrack.mjs';
import {musicFor} from './score.mjs';

const palettes={
  night:['#282453','#884979','#f29b8a','#473363','#1d2244','#ffd87b'],
  dusk: ['#191e38','#545471','#c89a95','#464866','#1d253a','#e5dcbd'],
  flare:['#4a2046','#cc4048','#ffa052','#93354a','#341e37','#ffdf88'],
  dawn: ['#384477','#ce759e','#ffd58f','#915984','#342e54','#ffefb9'],
  coast:['#276780','#57b7ac','#ffe49e','#388394','#1b4858','#fff6b6'],
  neon: ['#1e164e','#5940a3','#f7619b','#443685','#161833','#55f6ef']
};
// Draw into a tiny backing store. Only the selected sleeve is redrawn.
export function paintSleeve(canvas,track){
  const n=catalogue.indexOf(track)+1;
  let seed=n*177+1231;
  const rand=max=>(seed=seed*16807%2147483647)%max;
  const [sky,mid,air,far,ink,lit]=palettes[track.sleeve];
  canvas.width=192;canvas.height=62;
  const ctx=canvas.getContext('2d');
  const rect=(x,y,w,h,color)=>{ctx.fillStyle=color;ctx.fillRect(x,y,w,h);};
  const backdrop=ctx.createLinearGradient(0,0,0,47);
  backdrop.addColorStop(0,sky);backdrop.addColorStop(.63,mid);backdrop.addColorStop(1,air);
  rect(0,0,192,62,backdrop);
  for(let i=0;i<36;i++)rect(rand(192),rand(21),1,1,'#fff4');
  const sun=106+rand(60),height=16+rand(7),radius=10+n%5;
  for(let i=-radius;i<=radius;i++){
    const w=Math.round(Math.sqrt(radius*radius-i*i));
    if(i<=3||i%3)rect(sun-w,height+i,2*w+1,1,lit);
  }
  for(let i=0;i<18;i++)rect(rand(184),14+rand(19),3+rand(24),1,'#ffe6b838');
  let x=0;
  while(x<192){
    const w=3+rand(9),h=4+rand(21);
    rect(x,46-h,w,h,far);
    rect(x+1,43-h,w-2,4,far);
    x+=w+1;
  }
  rect(0,44,192,18,ink);
  for(let i=0;i<130;i++)rect(rand(190),45+rand(16),1+rand(7),1,rand(6)?far:air);
  for(let i=0;i<15;i++)rect(sun+rand(19)-10,45+rand(16),2+rand(6),1,lit);
  x=-2;
  while(x<186){
    const w=6+rand(12),h=8+rand(25);
    if(x+w<sun-15||x>sun+12){
      const y=45-h;
      rect(x,y,w,h,ink);rect(x+1,y-2,w-4,2,ink);rect(x+w-4,y-6,1,6,ink);
      rect(x+w-4,y-6,1,1,'#ff655e');
      for(let j=2;j<h-2;j+=4)for(let k=2;k<w-1;k+=3){
        if(rand(5))rect(x+k,y+j,2,2,rand(6)?far:lit);
      }
      if(w>11)rect(x+w-2,y+2,1,h-4,mid);
    }
    x+=w+rand(3);
  }
  // The elevated night line and its reflection link the sleeves.
  rect(0,41,192,2,ink);
  for(let j=0;j<192;j+=26){rect(j,42,3,6,ink);rect(j-1,43,5,2,ink);}
  const train=80+rand(68);
  for(let j=0;j<3;j++){
    const car=train+16*j;
    rect(car,36,15,5,air);rect(car+1,35,12,1,ink);rect(car,37,15,3,ink);
    for(let w=1;w<=11;w+=4)rect(car+w,37,3,2,lit);
  }
  rect(0,59,192,3,ink);
  for(let i=0;i<192;i+=11)rect(i,53,1,7,ink);
  rect(0,53,192,1,ink);
  const shade=ctx.createLinearGradient(0,0,150,0);
  shade.addColorStop(0,'#0a0c21f9');shade.addColorStop(.36,'#0a0c21c9');shade.addColorStop(1,'#0a0c2100');
  rect(0,0,192,62,shade);
  if(track.moods){
    // Miniature cassette on the river wall. The reels mark side A or B.
    rect(143,23,40,25,ink);rect(145,21,36,29,ink);
    rect(145,23,36,23,lit);rect(145,36,36,10,mid);
    rect(148,25,30,2,far);rect(148,28,30,1,mid);
    rect(150,31,26,8,ink);rect(158,33,10,4,far);
    for(const x of [154,172]){
      rect(x-3,34,6,2,lit);rect(x-1,32,2,6,lit);rect(x-1,34,2,2,ink);
    }
    rect(151,44,24,3,ink);rect(153,42,20,2,ink);
    for(let i=0;i<n-tracks.length;i++)rect(155+i*3,44,2,1,lit);
  }
}

const duration=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
export function mountListeningRoom(root,tools){
  const {state,prefs,node,button,changed,records,applySettings,radio,message}=tools;
  const r=state.radio,music=r.music;
  let selected=recording(music.id),listening=false,filter=false;
  const hero=node('div',null,'sleeve');
  const city=node('canvas');
  city.setAttribute('aria-hidden','true');
  const info=node('div'),status=node('span'),title=node('strong'),artist=node('span');
  info.append(status,title,artist);
  const progress=node('i',null,'groove');
  hero.append(city,info,progress);
  const bar=node('div',null,'record-controls');
  const skip=direction=>{
    const pool=filter&&music.likes.length?music.likes:(selected.moods?originals:tracks).map(t=>t.id);
    const i=pool.indexOf(selected.id);
    play(i<0||pool.length===1?pool[0]:nextRecord({...music,id:selected.id},direction));
  };
  const earlier=button('◀',()=>skip(-1)),later=button('▶',()=>skip(1));
  earlier.setAttribute('aria-label','Vorheriger Titel');
  later.setAttribute('aria-label','Nächster Titel');
  const action=button('',()=>listening?stop():play(selected.id),null,'record-play');
  bar.append(earlier,action,later);
  const modes=node('div',null,'record-modes');
  const auto=button('Zur Szene',()=>choose('auto')),retro=button('8-Bit',()=>choose('retro'));
  const toggle=button('',()=>{filter=!filter;refresh();});
  modes.append(auto,retro,toggle);
  const hint=node('p',null,'record-hint');
  const list=node('div',null,'record-list');
  const credits=node('details',null,'record-credits');
  credits.append(node('summary','Musiknachweise und Lizenzen'),
    node('p','Gekürzte Ausschnitte mit Blenden und angepasster Lautstärke. Musik von Scott Buckley · CC BY 4.0 · www.scottbuckley.com.au. Weitere Titel über BreakingCopyright.'));
  const link=(text,href)=>{
    const a=node('a',text);
    a.href=href;a.target='_blank';a.rel='noopener noreferrer';
    return a;
  };
  for(const t of tracks){
    const by=node('p');
    by.append(link(t.title,t.origin),' · ',link(t.artist,t.site),' · ',
      link('CC BY '+t.version,'https://creativecommons.org/licenses/by/'+t.version+'/'));
    credits.append(by);
  }
  credits.append(link('BreakingCopyright','https://breakingcopyright.com/'));
  credits.append(node('p','Nachtschicht · Sechs Originalstücke aus Westkai.'));
  const header=node('div',null,'record-header');
  header.append(hero,bar,modes);
  const room=node('div',null,'record-room'),shelf=node('div',null,'record-shelf');
  shelf.append(hint,list,credits);
  room.append(header,shelf);
  root.append(room);
  function stop(){
    records?.stop();listening=false;
    refresh();
  }
  function choose(mode){
    radio?.pause();r.station=null;music.mode=mode;
    filter=false;
    stop();
    list.parentElement.scrollTop=0;
    changed(mode==='retro'?'8-Bit-Begleitung gewählt.':'Die Musik folgt wieder der Szene.');
  }
  function play(id){
    selected=recording(id);
    if(!prefs.sound){
      prefs.sound=true;
      applySettings('sound');
    }
    if(prefs.musicMix===0){
      message('Musik ist auf 0. Erhöhe „Musik & Radio“ in den Einstellungen.');
      refresh();
      return;
    }
    radio?.pause();r.station=null;
    music.id=selected.id;music.mode='tape';
    listening=!!records?.play(music.id);
    changed(listening?'': 'Titel gewählt · Wiedergabe auf diesem Gerät nicht verfügbar.');
    refresh();
  }
  function tick(){
    if(!listening)return;
    const live=records?.status();
    if(!live || live.blocked || (!live.playing&&!live.loading)){
      status.textContent=live?.blocked?'Ton blockiert':'Eigene Auswahl';
      action.textContent='Abspielen';
      listening=false;return;
    }
    const pos=live.position||0;
    progress.style.transform='scaleX('+Math.min(1,pos/selected.length)+')';
    status.textContent=live.loading?'Lädt …':duration(pos)+' / '+duration(selected.length);
  }
  function refresh(){
    if(!listening&&music.mode==='auto'&&!r.station){
      const group=scoreProgram(state,musicFor(state));
      selected=recording(programs[group]?.[0])||(selected.moods?tracks[0]:selected);
    }
    if(!listening&&music.mode==='retro'&&!r.station)selected=originalFor(musicFor(state))||originals[0];
    title.textContent=selected.title;
    artist.textContent=selected.artist;
    status.textContent=r.station?(records?.native?'Radio · Text':'Radio läuft'):music.mode==='retro'?'8-Bit':music.mode==='auto'?'Szenenmusik':'Eigene Auswahl';
    if(city.dataset.id!==selected.id){
      city.dataset.id=selected.id;
      paintSleeve(city,selected);
    }
    progress.style.transform='scaleX(0)';
    action.textContent=listening?'Vorschau stoppen':!prefs.sound?'Mit Ton abspielen':'Abspielen';
    auto.setAttribute('aria-pressed',String(!r.station&&music.mode==='auto'));
    retro.setAttribute('aria-pressed',String(!r.station&&music.mode==='retro'));
    toggle.textContent='♥ '+music.likes.length;
    toggle.setAttribute('aria-label',filter?'Alle Titel anzeigen':'Nur Favoriten anzeigen');
    toggle.setAttribute('aria-pressed',String(filter));
    hint.textContent=r.station?'Der Radiosender hat Vorrang. Wähle einen Titel, um umzuschalten.':
      music.mode==='auto'?'Die Musik folgt der Szene. Oder wähle einen Titel.':
      music.mode==='retro'?'Nachtschicht · 6 Stücke aus Westkai':
      music.likes.length>1&&music.likes.includes(music.id)?'Beim Weiterspielen laufen deine Favoriten der Reihe nach.':
      'Läuft im Spiel weiter. Zwei ♥ starten deinen Mix.';
    if(!prefs.sound)hint.textContent='Stumm · „Mit Ton abspielen“ aktiviert auch die Stadtklänge.';
    for (const row of list.children){
      const id=row.dataset.id,liked=music.likes.includes(id);
      row.hidden=filter?!liked:!!selected.moods!==!!recording(id).moods;
      row.querySelector('.record-pick').setAttribute('aria-pressed',String(id===selected.id));
      row.querySelector('.record-heart').setAttribute('aria-pressed',String(liked));
    }
    if(filter&&!music.likes.length)hint.textContent='Tippe erneut auf ♥ 0 und markiere Titel mit dem Herz rechts.';
    tick();
  }
  const order=['night-passage','valley','run-free','the-way','homestead','baikal','nighttime-stroll','chop-chops'];
  const lineup=[...order.map(recording),...tracks.filter(t=>!order.includes(t.id)),...originals];
  for(const t of lineup){
    const row=node('div',null,'record-row');
    row.dataset.id=t.id;
    const pick=button('',()=>play(t.id),null,'record-pick');
    pick.setAttribute('aria-label',t.title+' von '+t.artist+' abspielen');
    const disc=node('i');
    if(t.moods)disc.className='cassette';
    disc.style.setProperty('--wax',palettes[t.sleeve][1]);
    disc.style.setProperty('--core',palettes[t.sleeve][5]);
    const copy=node('span');
    copy.append(node('strong',t.title),node('small',t.artist));
    pick.append(disc,copy,node('small',duration(t.length)));
    const like=button('♥',()=>{
      const i=music.likes.indexOf(t.id);
      if(i===-1)music.likes.push(t.id);else music.likes.splice(i,1);
      changed();
      refresh();
    },null,'record-heart');
    like.setAttribute('aria-label','Favorit · '+t.title);
    row.append(pick,like);list.append(row);
  }
  const timer=setInterval(tick,300);
  refresh();
  return ()=>{clearInterval(timer);records?.stop();};
}
