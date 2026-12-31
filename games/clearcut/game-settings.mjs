import {icon} from './ui-art.mjs';
import {renderQuality} from './lighting.mjs';
import {displayDefaults,presetDistance} from './preferences.mjs';
import {mixDefaults} from './sound-stage.mjs';
import {frameProfile,frameAdvice} from './frame-report.mjs';

const byId=id=>document.getElementById(id);
function el(name,cls='',text=''){
  const item=document.createElement(name);
  if(cls)item.className=cls;
  if(text)item.textContent=text;
  return item;
}
function button(cls,text,action,glyph){
  const node=el('button',cls,text);
  node.type='button';
  if(glyph)node.prepend(icon(glyph));
  node.addEventListener('click',action);
  return node;
}

// Original low-resolution Westkai skyline. Redrawn only for a new preset.
// This is artwork, kept separate from the live drawing-buffer measurement.
function skyline(canvas,prefs){
  const c=canvas.getContext('2d');
  if(!c)return;
  const warm=prefs.look==='sunset';
  const sky=c.createLinearGradient(0,0,0,44);
  sky.addColorStop(0,warm?'#432850':'#242852');
  sky.addColorStop(.62,warm?'#e67066':'#874670');
  sky.addColorStop(1,warm?'#ffbf6e':'#ff7964');
  const r=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
  r(0,0,228,50,sky);
  for(let n=0;n<20;n++)r((n*137)%226,(n*3+13)%19,1,1,n%2?'#ffffff70':'#ffebaf');
  for(let y=-9;y<10;y++){
    const len=Math.round(Math.sqrt(91-y*y));
    if(y===5||y===8)continue;
    r(134-len,28+y,len*2,1,y<1?'#ffe4a1':'#ffb871');
  }
  const high=prefs.rendering==='high'||prefs.rendering==='ultra';
  const far=(prefs.viewDistance||presetDistance(renderQuality(prefs.rendering).detail))>105;
  if(far)for(let n=0;n<34;n++){
    const h=5+(n*137)%15;
    r(n*7,42-h,8,h,'#532f58');
    r(n*7,42-h,1,h,'#ce6a71');
  }
  function tower(x,y,w){
    const side=prefs.rayLight?'#141832':'#202444';
    r(x,y,w,44-y,side);r(x,y,1,44-y,'#da6f72');
    if(high){
      r(x+2,y-2,w-4,2,side);r(x+3,y-5,1,4,side);r(x+3,y-5,1,1,'#f7796d');
    }
    for(let a=2;a<w-1;a+=3)for(let b=y+2;b<43;b+=3)if((a+3*b+x)%7<4)
      r(x+a,b,2,1,(b+a)%4?'#ffba73':'#81ddc6');
  }
  tower(43,18,12);tower(55,28,11);tower(63,11,9);tower(73,23,8);
  tower(166,23,11);tower(176,16,9);tower(187,7,11);tower(201,21,16);tower(218,15,9);
  for(const x of [92,154]){
    r(x,17,3,27,'#111637');r(x,16,3,2,'#fa705c');r(x,18,1,18,'#fcaa74');
  }
  for(let x=69;x<=176;x++){
    const t=(x-93)/62, y=Math.round(19+Math.abs(t*(1-t))*42);
    r(x,y,1,1,'#251b38');
    if(high&&x%5===0&&y<35)r(x,y,1,35-y,'#312044');
  }
  r(72,35,99,3,'#161932');r(72,35,99,1,'#d37675');
  for(let x=83;x<166;x+=7)r(x,35,1,1,'#ffdf8f');
  r(0,42,228,8,'#1e2645');
  for(let n=0;n<31;n++)r((n*37)%224,42+n%7,3+n%7,1,n%3?'#3c4565':'#904d68');
  for(let y=42;y<50;y+=2)r(129+y%3,y,7-y%4,1,'#ec805f');
  if(prefs.rayDepth&&prefs.rayLight)r(81,39,82,3,'#1415308c');
  if(prefs.surfaceRays)for(const x of [45,64,92,154,179,189,210]){
    for(let i=0;i<4;i++)r(x+(x+i*7)%3,42+i*2,2+(i+x)%5,1,i%2?'#d98565':'#72b9c4');
  }
}

const tabs=[['image','display','Grafik','Graphics'],['audio','listen','Ton','Sound'],['play','controls','Steuerung','Controls'],['history','book','Kapitel','Chapters']];

export function createSettings({chapterMenu,prepareChapter,prefs,defaults,apply,pause,resume,sound,voice,entered,readout,report,reports,startQuickTest}){
  const dialog=byId('quick-settings'),header=byId('quick-heading'),art=byId('quick-skyline');
  const close=byId('quick-close'),strip=byId('quick-tabs'),sheet=byId('quick-sheet');
  const reset=byId('quick-reset'),status=byId('quick-status'),done=byId('quick-done');
  const titleButton=byId('title-settings'),hudButton=byId('hud-settings');
  let current='image',origin,afterClose,storage=null;
  const t=(de,en)=>prefs.uiLanguage==='en'?en:de;
  const controls=new Map();
  let detail,summary,soundHint;
  const hearing=['musicMix','effectsMix','cityMix','menuMix','filmMix'];
  function statusText(){
    status.dataset.saved=String(storage);
    status.textContent=storage===null?'':storage?t('Gespeichert','Saved'):t('Nur für diese Sitzung','This session only');
  }
  function refresh(){
    titleButton.querySelector('span').textContent=t('Einstellungen','Settings');
    for(const gear of [titleButton,hudButton]){
      gear.title=t('Einstellungen (F2)','Settings (F2)');
      gear.setAttribute('aria-label',t('Grafik und Ton','Graphics and sound'));
    }
    const gl=readout().backend!=='WebGPU';
    const ray=!prefs.rayLight?'none':!prefs.rayDepth?'sun':prefs.surfaceRays&&gl?'mirror':'deep';
    for(const [key,update] of controls)update(key==='rays'?ray:prefs[key]);
    const fallback=!sound.supported;
    if(soundHint){
      soundHint.textContent=fallback?
        (sound.records.native?t('Geräteton für Musik und Filme.','Native music and movie audio.'):t('Auf diesem Gerät ist nur Filmton verfügbar.','Only movie audio is available here.')):
        !prefs.sound&&!prefs.voice?t('Stadtton oder Stimmen einschalten.','Turn on city sound or voices.'):
        prefs.masterMix===0?t('Gesamter Ton stumm.','All sound muted.'):t('Lautsprecher antippen zum Probehören.','Tap a speaker to preview.');
    }
    if(detail)detail.textContent=ray==='none'?t('Für flüssiges Spielen auf dem Tablet.','For smooth tablet play.'):
      ray==='sun'?t('CPU · Schatten von Häusern und Bäumen.','CPU · Shadows from buildings and trees.'):
      ray==='mirror'?t('Sonne & Tiefe plus Spiegelungen auf Strassen und Wasser. Für starke Geräte mit WebGL 2.',
        'Sun & depth plus reflections on streets and water. For fast WebGL 2 devices.'):
      !gl?t('Sonne & Tiefe aktiv. Spiegelungen brauchen WebGL 2.','Sun & depth active. Reflections need WebGL 2.'):
      t('CPU · Zusätzliche Schatten an Fassaden und am Boden.','CPU · Extra shading near walls and on the ground.');
    if(summary){
      const {width,height,backend}=readout();
      summary.textContent=backend+'  ·  '+width+' × '+height;
    }
    statusText();
  }
  function save(key,value){
    if(key==='rays'){
      prefs.rayLight=value!=='none';
      prefs.surfaceRays=value==='mirror';
      prefs.rayDepth=value==='deep'||prefs.surfaceRays;
      key='rayLight';
    }else prefs[key]=value;
    storage=apply(key)!==false;
    if(key==='rendering'||key==='look'||key==='rayLight'||key==='viewDistance')skyline(art,prefs);
    if(key==='uiLanguage'){
      render();
      sheet.querySelector('[data-pref=uiLanguage] [aria-pressed=true]')?.focus({preventScroll:true});
    }else refresh();
  }
  function group(title,compact=false){
    const f=el('section',compact?'quick-group quick-twin':'quick-group');
    if(title)f.append(el('h3','',title));
    sheet.append(f);
    return f;
  }
  function options(host,key,label,choices,style=''){
    const row=el('div','quick-segments '+style);
    row.dataset.pref=key;
    row.setAttribute('role','group');
    row.setAttribute('aria-label',label);
    const buttons=choices.map(([v,name],i)=>{
      const control=button('quick-choice',name,()=>save(key,v));
      control.dataset.value=String(v);
      if(style==='quality-choices'){
        const bars=el('i','quality-bars');
        bars.setAttribute('aria-hidden','true');
        for(let k=0;k<4;k++){
          const bar=el('i');bar.classList.toggle('lit',k<=i);bars.append(bar);
        }
        control.prepend(bars);
      }
      row.append(control);
      return [v,control];
    });
    controls.set(key,value=>{
      for(const [v,b] of buttons)b.setAttribute('aria-pressed',String(v===value));
    });
    host.append(row);
  }
  function toggle(host,key,label,disabled=false){
    const control=button('quick-toggle',label,()=>save(key,!prefs[key]));
    control.dataset.pref=key;
    control.setAttribute('role','switch');
    control.disabled=disabled;
    control.append(el('i','quick-switch'));
    controls.set(key,value=>control.setAttribute('aria-checked',String(!!value&&!disabled)));
    host.append(control);
  }
  function range(host,key,label,low,high,step,format,preview){
    const row=el('div','quick-range');row.dataset.pref=key;
    const heading=el('label','',label),input=el('input'),output=el('output');
    input.type='range';input.id='quick-'+key;input.min=String(low);input.max=String(high);input.step=String(step);
    heading.htmlFor=input.id;output.htmlFor=input.id;
    const picture=value=>{
      const active=key==='viewDistance'&&value===0?presetDistance(renderQuality(prefs.rendering).detail):value;
      input.value=String(active);
      input.style.setProperty('--fill',((active-low)/(high-low)*100)+'%');
      output.textContent=format?format(value):value+' %';
      input.setAttribute('aria-valuetext',output.textContent);
    };
    const graphics=key==='renderScale'||key==='viewDistance';
    input.addEventListener('input',()=>graphics?picture(Number(input.value)):save(key,Number(input.value)));
    if(graphics)input.addEventListener('change',()=>save(key,Number(input.value)));
    row.append(heading,output,input);
    let extra;
    if(preview&&sound.supported){
      extra=button('quick-preview','',()=>{
        sound.configure(prefs);
        if(sound.enable(true))sound.checkMix(preview);
      },'listen');
      extra.setAttribute('aria-label',label+t(' anhören',' preview'));
      row.append(extra);
    }else if(key==='viewDistance'){
      extra=button('quick-auto','Auto',()=>save(key,0));row.append(extra);
    }
    controls.set(key,v=>{
      picture(v);
      input.disabled=key==='voiceVolume'?(!prefs.voice||!voice.available):hearing.includes(key)&&!prefs.sound;
      row.classList.toggle('off',input.disabled);
      if(extra&&key==='viewDistance')extra.setAttribute('aria-pressed',String(!v));
      else if(extra)extra.disabled=input.disabled||v===0||prefs.masterMix===0;
    });
    host.append(row);
  }
  function selector(host,key,label,choices){
    const row=el('label','quick-select',label),select=el('select');
    row.dataset.pref=key;
    for(const [value,name] of choices){
      const option=el('option','',name);option.value=String(value);select.append(option);
    }
    select.addEventListener('change',()=>save(key,typeof prefs[key]==='number'?Number(select.value):select.value));
    controls.set(key,v=>{select.value=String(v);});
    row.append(select);host.append(row);
  }
  function testPanel(){
    if(!entered()||!report)return;
    const groupNode=group('');
    groupNode.classList.add('quick-benchmark');
    const row=el('div','quick-test');
    const head=el('div','quick-reading'),title=el('b'),text=el('small');
    head.append(title,text);
    const run=button('quick-run','',()=>{
      if(report.active){
        report.stop();
        apply();
        refresh();
      }else{
        dismiss();
        startQuickTest();
      }
    });
    const chart=el('span','quick-trace');
    chart.setAttribute('aria-hidden','true');
    row.append(head,chart,run);
    const tip=el('div','quick-advice');
    tip.setAttribute('aria-live','polite');
    groupNode.append(row,tip);
    let undo=null;
    function recommend(score){
      tip.replaceChildren();
      if(report.active||!score)return;
      if(undo&&frameProfile(prefs)===undo.profile){
        tip.append(el('small','',t('Zum Vergleichen erneut messen.','Test again to compare.')),
          button('quick-revert',t('Rückgängig','Undo'),()=>{
            Object.assign(prefs,undo.values);
            undo=null;
            update();
          },'reset'));
        return;
      }
      const change=frameAdvice(prefs,score);
      if(!change)return;
      const label=change.renderScale?t('Auflösung ','Resolution ')+change.renderScale+' %':
        change.viewDistance?t('Sichtweite ','View distance ')+change.viewDistance+' m':
        change.adaptive?t('Auto-Auflösung an','Auto resolution on'):
        change.rendering?t('Sparsam','Low'):change.rayLight===false?t('Raytracing aus','Ray tracing off'):
        t('Reflexe aus','Reflections off');
      tip.append(el('small','',change.renderScale>prefs.renderScale?
        t('Mehr Schärfe ausprobieren','Try a sharper image'):t('Für flüssigeres Spielen','For smoother play')),
        button('quick-apply',label,()=>{
          const values={};
          for(const key of Object.keys(change))values[key]=prefs[key];
          Object.assign(prefs,change);
          undo={values,profile:frameProfile(prefs)};
          update();
        },'check'));
    }
    function update(){
      storage=apply('rendering')!==false;
      skyline(art,prefs);
      refresh();
      (tip.querySelector('button')||run).focus({preventScroll:true});
    }
    controls.set('benchmark',()=>{
      const score=reports.at(-1);
      const active=report.active;
      run.replaceChildren(icon(active?'close':'display'),active?t('Test stoppen','Stop test'):t('15 s testen','Test 15 s'));
      title.textContent=active?t('Test pausiert','Paused'):score?'Ø '+score.fps.toFixed(1)+' FPS':t('FPS-Test','FPS test');
      const same=score?.profile===frameProfile(prefs);
      text.textContent=active?t('Noch ','Remaining ')+report.remaining+' s':
        score?(same?'P95 · '+score.p95.toFixed(1)+' ms':t('Frühere Einstellung','Previous settings')):
          t('Beim Spielen messen','Measure as you play');
      chart.replaceChildren();
      if(score?.trace?.length&&!active){
        // Preserve drops even when grouping four seconds of the long test.
        const step=Math.ceil(score.trace.length/15);
        for(let i=0;i<score.trace.length;i+=step){
          const v=Math.min(...score.trace.slice(i,i+step));
          const bar=el('i',v<29?'dip':'');
          bar.style.height=Math.max(6,Math.min(100,v*100/60))+'%';
          chart.append(bar);
        }
      }
      recommend(score);
    });
  }
  function imagePanel(){
    const section=group(t('Bildqualität','Image quality'));
    summary=el('span','quick-resolution');section.firstChild.append(summary);
    options(section,'rendering',t('Bildqualität','Image quality'),[
      ['eco',t('Sparsam','Low')],['balanced',t('Mittel','Medium')],['high',t('Hoch','High')],['ultra','Ultra']
    ],'quality-choices');
    const drawing=group('',true);
    range(drawing,'renderScale',t('Auflösung','Resolution'),50,150,5);
    range(drawing,'viewDistance',t('Sichtweite','View distance'),60,240,1,
      value=>(value||presetDistance(renderQuality(prefs.rendering).detail))+' m');
    const rays=group('Raytracing');
    const levels=[['none',t('Aus','Off')],['sun',t('Sonne','Sun')],['deep',t('Sonne & Tiefe','Sun & depth')]];
    if(readout().backend!=='WebGPU')levels.push(['mirror',t('Reflexe','Reflections')]);
    options(rays,'rays','Raytracing',levels);
    detail=el('p','quick-note');rays.append(detail);
    const misc=group('',true);
    toggle(misc,'adaptive',t('Auto-Auflösung','Auto resolution'));
    toggle(misc,'telemetry',t('FPS anzeigen','Show FPS'));
    testPanel();
    options(group(t('Bildstil','Art style')),'look',t('Bildstil','Art style'),[
      ['pixel',t('Pixelstadt','Pixel city')],['sunset',t('Küstenstadt','Coastal city')]
    ]);
  }
  function audioPanel(){
    const channels=group('',true);
    toggle(channels,'sound',t('Stadtton & Musik','City & music'));
    toggle(channels,'voice',t('Stimmen','Voices'),!voice.available);
    const main=group();
    range(main,'masterMix',t('Gesamtlautstärke','Master volume'),0,100,1);
    soundHint=el('p','quick-note');
    main.append(soundHint);
    const faders=group('',true);
    if(voice.available)range(faders,'voiceVolume',t('Stimmen','Voices'),0,100,1);
    if(sound.supported||sound.records.native)range(faders,'musicMix',t('Musik','Music'),0,100,1,null,'music');
    if(sound.supported){
      range(faders,'effectsMix',t('Effekte','Effects'),0,100,1,null,'effects');
      range(faders,'cityMix',t('Umgebung','Ambience'),0,100,1,null,'city');
      range(faders,'menuMix',t('Menütöne','Menus'),0,100,1,null,'menu');
    }
    range(faders,'filmMix',t('Filmton','Movies'),0,100,1,null,'film');
  }
  function controlPanel(){
    if(document.querySelector('[name=rating]:checked')?.value==='brutal'){
      const combat=group('Action');
      toggle(combat,'graphicHits',t('Gore · Blut und Körperteile','Gore · Blood and limbs'));
      const note=el('p','quick-note',t('Erlaubt auch Treffer an Toten.','Also allows hits on dead characters.'));
      note.id='quick-gore-note';
      combat.lastElementChild.setAttribute('aria-describedby',note.id);
      combat.append(note);
      toggle(combat,'autoFocus',t('Zeitlupe beim Sprung','Slow-motion jump'));
    }
    const languages=[['de','Deutsch'],['en','English']];
    options(group(t('Sprache der Einstellungen','Settings language')),'uiLanguage',t('Menüsprache','Menu language'),languages);
    const films=t('Filmuntertitel','Film subtitles');
    options(group(films),'captionLanguage',films,languages);
    const controls=group('',true);
    toggle(controls,'lefty',t('Joystick rechts','Stick on right'));
    toggle(controls,'radar',t('Minikarte','Mini-map'));
    toggle(group(),'liveNews',t('Videomeldungen am Bildrand','News clips during play'));
    const camera=group(t('Kamera & Touch','Camera & touch'),true);
    toggle(camera,'touchAssist',t('Feines Zielen mit dem Finger','Precision touch aiming'));
    toggle(camera,'driveAssist',t('Sanfte Touch-Lenkung','Smooth touch steering'));
    selector(camera,'sensitivity',t('Drehen','Turn speed'),[[.65,t('Langsam','Slow')],[1,'Normal'],[1.45,t('Schnell','Fast')]]);
    selector(camera,'hudScale',t('Spielanzeigen','HUD size'),[[1,t('Kompakt','Compact')],[1.18,t('Gross','Large')],[1.34,'XL']]);
    selector(camera,'size',t('Tasten','Buttons'),[[.88,t('Klein','Small')],[1,'Standard'],[1.16,t('Gross','Large')],[1.3,'XL']]);
    const subtitles=group(t('Untertitel','Subtitles'),true);
    selector(subtitles,'captions',t('Grösse','Size'),[[.87,t('Klein','Small')],[1.02,'Standard'],[1.25,t('Gross','Large')],[1.5,'XL']]);
    selector(subtitles,'background',t('Kontrast','Contrast'),[['soft',t('Dezent','Soft')],['dark',t('Dunkel','Dark')],['solid',t('Schwarz','Black')]]);
    sheet.append(el('p','quick-note',t('Die Stimmen bleiben auf Deutsch. Weitere Optionen unter Handy → Einstellungen.','Voices stay in German. More options in Handy → Einstellungen.')));
  }
  function chapterPanel(){
    const {rows,reason,replay}=chapterMenu();
    const begin=id=>{
      const play=prepareChapter(id);
      if(!play){render();return;}
      afterClose=null;
      dialog.close();
      finish(true);
      play();
    };
    if(reason){
      const blocked={
        empty:t('Starte eine Welt, um das erste Kapitel freizuschalten.','Start a world to unlock chapter one.'),
        damaged:t('Spielstand nicht lesbar. Wähle eine andere Welt oder lade eine Sicherung.','This save could not be read. Choose a different world or load a backup.'),
        storage:t('Sichere zuerst deinen Spielstand auf dem Handy.','Save your world on your phone first.'),
        crew:t('Verlasse zuerst den Mehrspielermodus.','Leave multiplayer first.'),
        wait:t('Sobald das Spiel bereit ist, kannst du ein Kapitel starten.','Chapters are available once the game is ready.')
      };
      sheet.append(el('p','chapter-notice',blocked[reason]));
      return;
    }
    if(replay)sheet.append(button('chapter-return',t('Zurück zur Welt','Return to world'),()=>begin('resume'),'back'));
    const info=el('p','chapter-note',t('Nochmal spielen · Deine Welt bleibt erhalten.','Replay a chapter · Your world stays safe.'));
    info.prepend(icon('reset'));
    const deck=el('div','chapter-deck');
    const cells=['flat','route','bank','escape','gate','call','highway','job','shift'];
    for(const {id,num,glyph,de,en,open} of rows){
      const tile=button('chapter-card','',()=>begin(id));
      tile.dataset.chapter=id;
      tile.disabled=!open;
      const name=t(de,en);
      const selected=replay===id;
      if(selected)tile.setAttribute('aria-current','true');
      tile.setAttribute('aria-label',name+' · '+(open?t('Wiederholen','Replay'):t('Noch gesperrt','Locked')));
      const photo=el('span','chapter-photo');
      const n=id==='courier'?8:cells.indexOf(id);
      photo.style.backgroundPosition=(n%3*50)+'% '+(Math.floor(n/3)*50)+'%';
      photo.append(el('b','chapter-index',num));
      const caption=el('span','chapter-name',name);
      caption.prepend(icon(glyph));
      caption.append(icon(open?(selected?'reset':'next'):'padlock'));
      tile.append(photo,caption);
      deck.append(tile);
    }
    sheet.append(info,deck);
  }
  function render(){
    sound.previewEnd();
    controls.clear();
    summary=detail=soundHint=null;
    dialog.lang=t('de-CH','en');
    header.textContent=t('Einstellungen','Settings');
    byId('quick-return').querySelector('.full-label').textContent=t('Zurück zu ','Back to ');
    byId('quick-return').setAttribute('aria-label',t('Zum Lernbereich','Back to learning'));
    close.setAttribute('aria-label',t('Schliessen','Close'));
    reset.replaceChildren(icon('reset'),t('Zurücksetzen','Reset tab'));
    done.replaceChildren(t('Fertig','Done'),icon('check'));
    strip.replaceChildren();sheet.replaceChildren();
    strip.setAttribute('aria-label',t('Bereich','Section'));
    for(const [key,glyph,de,en] of tabs){
      const tab=button('quick-tab',t(de,en),()=>{
        if(current===key)return;
        current=key;
        render();
        strip.querySelector('[aria-pressed=true]').focus({preventScroll:true});
      },glyph);
      tab.dataset.tab=key;
      tab.setAttribute('aria-pressed',String(key===current));
      strip.append(tab);
    }
    sheet.dataset.section=current;
    sheet.scrollTop=0;
    reset.hidden=status.hidden=current==='history';
    if(current==='history')chapterPanel();
    else if(current==='audio')audioPanel();
    else if(current==='play')controlPanel();
    else imagePanel();
    skyline(art,prefs);
    refresh();
  }
  reset.addEventListener('click',()=>{
    if(current==='history')return;
    if(current==='image')Object.assign(prefs,{
      rendering:defaults.rendering,rayLight:false,rayDepth:false,surfaceRays:false,adaptive:defaults.adaptive,
      renderScale:displayDefaults.renderScale,viewDistance:0,telemetry:defaults.telemetry,look:defaults.look
    });
    else if(current==='audio'){
      // A volume reset must never opt a muted player into sound.
      sound.previewEnd();
      Object.assign(prefs,mixDefaults,{voiceVolume:defaults.voiceVolume,masterMix:displayDefaults.masterMix});
    }else for(const k of ['lefty','radar','sensitivity','touchAssist','driveAssist','hudScale','size','captions','background','captionLanguage','liveNews'])prefs[k]=defaults[k];
    if(current==='play'&&controls.has('autoFocus'))prefs.autoFocus=defaults.autoFocus;
    storage=apply(current==='audio'?'masterMix':'reset')!==false;
    skyline(art,prefs);refresh();
  });
  function open(trigger,after){
    if(dialog.open)return;
    if(!entered()){
      prefs.sound=byId('start-sound').checked;
      prefs.voice=byId('start-voice').checked&&voice.available;
    }
    origin=trigger;
    afterClose=after;
    current=entered()&&chapterMenu().replay?'history':'image';
    if(entered())pause();
    render();
    dialog.showModal();
    sheet.scrollTop=0;
    strip.querySelector('[aria-pressed=true]').focus({preventScroll:true});
  }
  titleButton.addEventListener('click',()=>open(titleButton));
  hudButton.addEventListener('click',()=>open(hudButton));
  // A camera drag or a second finger on the stick can suppress the browser's
  // compatibility click. A released finger still belongs to its original target.
  hudButton.addEventListener('touchend',event=>{
    event.preventDefault();
    const r=hudButton.getBoundingClientRect();
    for(const touch of event.changedTouches){
      if(touch.clientX>=r.left&&touch.clientX<=r.right&&touch.clientY>=r.top&&touch.clientY<=r.bottom){
        open(hudButton);
        break;
      }
    }
  },{passive:false});
  function finish(changing=false){
    if(dialog.open||!origin)return;
    sound.previewEnd();
    byId('start-sound').checked=prefs.sound;
    byId('start-voice').checked=prefs.voice&&voice.available;
    controls.clear();
    sheet.replaceChildren();
    strip.replaceChildren();
    summary=detail=soundHint=null;
    if(changing!==true&&entered())resume();
    origin.focus({preventScroll:true});
    origin=null;
    afterClose?.();
    afterClose=null;
  }
  function dismiss(){
    dialog.close();
    finish();
  }
  dialog.addEventListener('close',finish);
  dialog.addEventListener('cancel',event=>{event.preventDefault();dismiss();});
  dialog.addEventListener('keydown',event=>{
    event.stopPropagation();
    if(event.key==='F2'&&!event.repeat){event.preventDefault();dismiss();}
  });
  close.addEventListener('click',dismiss);
  done.addEventListener('click',dismiss);
  window.addEventListener('resize',()=>{if(dialog.open)requestAnimationFrame(refresh);});
  refresh();
  return {open,refresh};
}
