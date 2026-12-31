import {operations,unitCount,modes,stunts,stuntCount,stuntMask,nextSite,operationPay} from './operation-sites.mjs';
import {objective,nearTask,focusCharge,canSpin,opponentName,arsenal,inSignalLane,expressSpeed,reflexTarget} from './operations.mjs';
import {counterNames,counterAction,counterPhase,goldStart,goldEnd,radioLine,terminals} from './operation-reflex.mjs';
import {focusSpan} from './focus.mjs';
import {sceneTitle,reels,reelKinds} from './operation-camera.mjs';
import {icon} from './ui-art.mjs';
import {gearArt} from './gear-art.mjs';
import {drivingHint,steeringCue,start,timingPoint,stretches,hazards,interior,facingRear,canExit,lookingAway} from './operation-route.mjs';
import {stations} from './radio.mjs';

const put=(el,value)=>{if(el.textContent!==String(value))el.textContent=value;};
const visible=(el,on)=>{if(el.hidden===!!on)el.hidden=!on;};
const scale=(el,t)=>{el.style.transform='scaleX('+Math.min(1,Math.max(0,t))+')';};
const meter=(n)=>String(Math.round(n)).padStart(2,'0');
const duration=s=>Math.floor(s/60)+':'+meter(Math.floor(s%60));
const percent=n=>(n*100).toFixed(2)+'%';
const indexOf=s=>operations.indexOf(s)+1;
const clamp=(t,a,b)=>Math.min(b,Math.max(a,t));
const textButton=(action,name,pic='',className='')=>'<button type="button" data-act="'+action+'" class="'+className+'">'+
  (pic?'<i data-pic="'+pic+'"></i>':'')+'<span>'+name+'</span></button>';
const tag=(key,label)=>'<span><kbd>'+key+'</kbd> '+label+'</span>';
const topChoices=operations.map((s,i)=>'<button type="button" data-site="'+s.id+'"><b>'+meter(i+1)+'</b><span>'+
  s.site.replace('Nordbahnhof','Nord<wbr>bahnhof').replace('Lichtbrück','Licht<wbr>brück').replace('Kupfertal','Kupfer<wbr>tal').replace('Zentrale','Zen<wbr>trale')+'</span></button>').join('');
const aimMark='<svg viewBox="0 0 40 40" fill="none" aria-hidden="true"><path d="M4 20h9 M27 20h9 M20 4v9 M20 27v9"/><circle cx="20" cy="20" r="1.45" fill="currentColor" stroke="none"/></svg>';

function structure(){
  return `
    <div id="op-select">
      <div class="op-top">
        ${textButton('audio','Ton','listen','op-audio')}
        ${textButton('leave','Zurück','back','op-exit')}
      </div>
      <div class="op-copy">
        <div class="op-kicker"><i></i> SPERRFEUER <span id="op-number"></span></div>
        <h2 id="op-name"></h2>
        <p class="op-meta" id="op-place"></p>
        <p id="op-brief"></p>
        <div class="op-choice" role="group" aria-label="Schwierigkeit">
          ${Object.entries(modes).map(([id,o])=>'<button data-mode="'+id+'" type="button">'+o.title+'</button>').join('')}
        </div>
        <div class="op-startrow">
          ${textButton('start','Einsatz starten','next','op-go')}
          ${textButton('settings','Steuerung','controls','op-controls')}
        </div>
        <div id="op-reward"></div>
      </div>
      <nav id="op-sites" aria-label="Einsatzorte">${topChoices}</nav>
    </div>
    <div id="op-panel" hidden>
      <section class="op-paper" role="dialog" aria-modal="true" aria-labelledby="op-panel-title">
        <div class="op-kicker"><i></i><span id="op-tag"></span></div>
        <h2 id="op-panel-title"></h2>
        <p id="op-report" hidden></p>
        <div id="op-results" hidden></div>
        <details id="op-stunts"><summary></summary><ul></ul></details>
        <button type="button" data-act="highlight" hidden><i data-pic="camera"></i><span></span></button>
        <div id="op-guide">
          ${textButton('practice','Salvenkonter üben','aim','op-reflex')}
          <div class="op-guide-keys"></div>
          <div class="op-preferences">
            <label>Trefferdetails<select id="op-detail"><option value="full">Blut und Körperteile</option><option value="low">Nur Ausrüstung</option></select></label>
            <label>Kamerafahrten<select id="op-cuts"><option value="all">Alle Szenen</option><option value="story">Nur Handlung</option><option value="off">Aus</option></select></label>
            <label><input id="op-focus" type="checkbox" checked> Zeitlupe beim Sprung</label>
            <label><input id="op-fx" type="checkbox"> Ton und Musik</label>
            <label><input id="op-voices" type="checkbox"> Dialoge vorlesen</label>
          </div>
          <details id="op-reels"><summary>Szenen ansehen</summary><div></div></details>
        </div>
        <div class="op-startrow">
          ${textButton('continue','Weiter','next','op-go')}
          ${textButton('restart','Neu starten','flag')}
          ${textButton('list','Einsätze','map')}
          ${textButton('leave','Zurück','back','op-exit')}
        </div>
      </section>
    </div>
    <div id="op-film" hidden>
      <div class="op-clips">
        <b id="op-shot"></b><p id="op-line"></p>
      </div>
      ${textButton('skip','Überspringen','next')}
    </div>
    <div id="op-live" hidden>
      <div class="op-shock"></div>
      <div class="op-alert"></div>
      <div class="op-head">
        <div id="op-task"><strong></strong><span></span></div>
        <div id="op-route" aria-hidden="true"><i></i></div>
        <strong id="op-deadline" role="timer"></strong>
        <div id="op-track" hidden><b></b></div>
      </div>
      <div class="op-tools">
        <div class="op-metric"><span id="op-team"></span><b id="op-tally"></b><span id="op-fps"></span></div>
        ${textButton('view','Kamera','camera')}
        <button type="button" data-act="pause" aria-label="Pause" title="Pause (Esc)"><span class="op-stop"></span></button>
      </div>
      <div class="op-map"><canvas id="op-radar" width="248" height="248" aria-label="Radar"></canvas>
        <div class="op-time"></div>
      </div>
      <div class="op-bars">
        <div><b id="op-heart"></b><div><i></i></div></div>
        <div><b id="op-armor"></b><div><i></i></div></div>
      </div>
      <div class="op-focus"><strong></strong><div><i></i></div></div>
      <div id="op-reticle">${aimMark}<span></span><b></b></div>
      <div id="op-enemy"><span></span><div><i></i></div></div>
      <div id="op-goal"><i></i><span></span></div>
      <div id="op-threats" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div>
      <div id="op-duel" hidden>
        <button data-act="trigger" type="button">
          <kbd>E</kbd><span><small id="op-move"></small><strong id="op-command"></strong></span>
          <b id="op-left"></b>
          <i id="op-trackbar"><i></i></i>
        </button>
        <span id="op-answer" role="status"></span>
      </div>
      <div class="op-bottom">
        <strong id="op-style"></strong>
        <span id="op-hint" role="status"></span>
        ${textButton('reflex','Konter','aim','op-reflex')}
        ${textButton('use','Aufnehmen','bag','op-go')}
      </div>
      <div id="op-car" role="group" aria-label="Fahrzeug">
        <button type="button" data-act="horn"><kbd>H</kbd><span>Hupe</span></button>
        <button type="button" data-act="radio" title="Sender wechseln"><kbd>R</kbd><span>Radio</span></button>
        <button type="button" data-act="rear"><kbd>B</kbd><span>Rückbank</span></button>
      </div>
      <div id="op-order" role="status">Polizei · Steigen Sie aus. Sie sind festgenommen!</div>
      <div class="op-ammo">
        <button type="button" data-act="change" aria-label="Waffe wechseln"><span id="op-gun"></span><strong></strong></button>
        <button type="button" data-act="reload" aria-label="Nachladen"><b></b><small></small></button>
      </div>
      <div class="op-pc"></div>
      <div class="op-pad">
        <div id="op-stick"><i class="joystick-knob"></i></div>
        ${textButton('sprint','Sprint','run')}
        ${textButton('jump','Sprung','jump')}
        ${textButton('roll','Rolle','controls')}
        ${textButton('toss','Granate','fire')}
        <button data-act="fire" type="button" aria-label="Feuern und zielen">${aimMark}</button>
      </div>
    </div>`;
}

export function createOpsUI(root,profile,prefs){
  root.innerHTML=structure();
  const find=s=>root.querySelector(s);
  const all=s=>[...root.querySelectorAll(s)];
  const ids=Object.fromEntries(all('[id]').map(el=>[el.id.slice(3),el]));
  const buttons=Object.fromEntries(all('button[data-act]').map(el=>[el.dataset.act,el]));
  for(const key of all('[data-pic]'))key.replaceWith(icon(key.dataset.pic));
  const radar=ids.radar.getContext('2d');
  ids.trackbar.style.setProperty('--gold-start',percent(goldStart));
  ids.trackbar.style.setProperty('--gold-end',percent(goldEnd));
  const nodes=Object.fromEntries(['.op-time','.op-focus','.op-bars','.op-shock','.op-alert','.op-pc','.op-tools','.op-guide-keys',
    '.op-ammo','.op-clips','.op-pad','.op-metric'].map(el=>[el.slice(4),find(el)]));
  let currentTool,lastZone,lastState,lastRadar=-10;
  for(const key of ['pistol','mg'])ids.gun.append(gearArt(key));
  function instructions(touch){
    root.classList.toggle('op-touch',touch);
    nodes.pc.innerHTML=tag('WASD','Laufen')+tag('␣','Zeitsprung')+tag('F','Rolle')+tag('G','Granate')+tag('Q','Waffe')+tag('L','Nachladen')+tag('V','Zoom');
    nodes['guide-keys'].innerHTML=touch?
      '<p>'+(prefs.lefty?'Rechts laufen, links zum Zielen ziehen.':'Links laufen, rechts zum Zielen ziehen.')+' Halte das Fadenkreuz gedrückt und ziehe zum Feuern mit dem Daumen.</p>'+
      '<p>Tippe auf die Waffe zum Wechseln und auf die Munition zum Nachladen. Nutze die Rolle zum Ausweichen.</p>':
      tag('WASD','Laufen')+tag('Shift','Sprint')+tag('Maus','Zielen')+tag('Klick / R','Feuern')+tag('Rechtsklick','Zoom')+
      tag('Leertaste','Zeitsprung')+tag('G','Granate')+tag('F','Rolle')+tag('Q','Waffe')+tag('L','Nachladen')+
      tag('E','Aktion')+tag('C','Kamera')+tag('V','Zoom')+tag('Alt links','Maus einfangen')+tag('Esc','Pause');
    nodes['guide-keys'].insertAdjacentHTML('beforeend','<p>Springe bei voller Leiste über Absperrungen oder auf eine Kiste. Du hast im Flug 2,55 Sekunden zum Feuern. Abschüsse laden den Sprung schneller auf.</p>'+
      '<p><b>Luftrolle</b> · '+(touch?'Tippe im Flug auf „Drehung“.':'Drücke im Flug F. Mit E schiesst du auch im Sprung.')+' Lenke nach links oder rechts. Ein Abschuss während der Drehung bringt 200 Extrapunkte.</p>'+
      '<p><b>Konter</b> · '+(touch?'Tippe bei freier Sicht auf „Konter“ und danach auf die grosse Aktion.':'Drücke bei freier Sicht X. Drücke dann E oder klicke einmal.')+
      ' Aus der Nähe trittst du zuerst. Zeigt sich eine zweite Aktion, drücke erneut. Gold bringt 250 Extrapunkte. Verpasst du das Zeitfenster, wirst du getroffen.</p>'+
      '<p>In der Zentrale beginnen die ersten drei Duelle von selbst. Gedrückt halten zählt nicht. Die Pause stoppt auch den Countdown.</p>'+
      '<p><b>Kreuzfeuer</b> · Bei zwei freien Zielen kann ein perfekter Konter ein zweites Zeitfenster öffnen. Schiesse erneut. Der Bonustreffer bringt 400 Punkte. Lässt du ihn aus, behältst du den ersten Treffer.</p>'+
      '<p><b>Salvenkonter</b> · Wenn Roth oder Voss anlegt, wende dich ihm zu. Halte drei Schuss bereit. '+
      (touch?'Tippe auf „Salvenkonter“.':'Drücke X, solange die roten Linien zu sehen sind.')+
      ' Jeder Schuss braucht einen neuen Druck. Mit jedem Treffer bleibt dir weniger Zeit.</p>');
  }
  function reward(site,mode){
    const record=profile?.operations?.[site.id];
    const earned=record?'Rekord '+record.best+' · '+stuntCount(record.stunts)+'/3 Stunts · ':'';
    const unlock=site.id==='posten'&&!profile?.life?.mg?' + M50':'';
    put(ids.reward,profile?earned+'Prämie $'+operationPay(site,mode,record?.wins)+unlock:
      'Freies Training · Dein Spielstand bleibt unverändert');
  }
  function location(r){
    if(lastZone===r.site)return;
    lastZone=r.site;
    const site=r.site;
    root.style.setProperty('--op', '#'+site.color.toString(16).padStart(6,'0'));
    root.dataset.site=site.id;
    put(ids.name,site.name);
    put(ids.number,meter(indexOf(site))+' / '+meter(operations.length));
    put(ids.place,site.place+'   ·   '+unitCount(site)+' Gegner');
    put(ids.brief,site.brief);
    reward(site,r.mode);
    for(const b of all('[data-site]'))b.setAttribute('aria-pressed',String(b.dataset.site===site.id));
    for(const b of all('.op-exit span'))put(b,profile?'Zur Stadt':'Zum Titel');
    find('#op-reels div').replaceChildren(...reels[site.id].map((title,i)=>{
      const button=document.createElement('button');button.type='button';
      button.dataset.replay=reelKinds[i];
      button.textContent=title;
      return button;
    }));
  }
  function options(config){
    if(lastZone)reward(lastZone,config.mode);
    for(const b of all('[data-mode]'))b.setAttribute('aria-pressed',String(b.dataset.mode===config.mode));
    ids.detail.value=config.details?'full':'low';
    ids.focus.checked=config.autoFocus;
    ids.cuts.value=config.cuts;
    ids.fx.checked=config.sound;
    ids.fx.disabled=!config.supported;
    ids.voices.checked=!!config.voice;
    ids.voices.disabled=!config.voiceAvailable;
    ids.voices.parentElement.title=config.voiceAvailable?'':'Auf diesem Gerät ist keine Sprachausgabe verfügbar.';
    buttons.audio.disabled=!config.supported;
    buttons.audio.setAttribute('aria-pressed',String(config.sound));
    put(buttons.audio.lastElementChild,config.sound?'Ton an':config.supported?'Ton aus':'Kein Ton');
    root.classList.toggle('op-still',config.still);
    root.classList.toggle('op-mirror',!!prefs.lefty);
  }

  function challenges(r,mode,result){
    const before=result?.prior??profile?.operations?.[r.site.id]?.stunts??0;
    const attempt=mode==='settings'?0:result?.earned??stuntMask(r);
    const shown=mode==='settings'?before:attempt;
    const label=mode==='settings'?'Stunts':mode==='result'?'Stunts dieser Runde':'Laufende Stunts';
    const extra=result?.bonus?' · +'+result.bonus+' Punkte':mode==='result'?'':' · je 250 Punkte';
    const panel=ids.stunts;
    panel.open=mode==='result'&&innerHeight>=740;
    put(panel.firstElementChild,label+' '+stuntCount(shown)+'/3'+extra);
    panel.lastElementChild.replaceChildren(...stunts[r.site.id].map(([title,goal],i)=>{
      const el=document.createElement('li'),name=document.createElement('b'),info=document.createElement('span');
      const bit=1<<i,done=shown&bit;
      const fresh=!!(profile&&done&&result&&!(before&bit));
      el.classList.toggle('op-medal',!!done);
      name.textContent=(done?'★ ':'☆ ')+title+(fresh?' · Neu':'');
      info.textContent=goal;
      el.append(name,info);return el;
    }));
  }
  function results(fields){
    ids.results.replaceChildren(...fields.map(([name,value])=>{
      const el=document.createElement('div'),n=document.createElement('strong');n.textContent=value;el.append(n,name);return el;
    }));
  }
  function panel(r,mode,result){
    const ready=mode==='settings',paused=mode==='pause',ended=mode==='result',won=r.phase==='won';
    const name=ready?'Steuerung':paused?'Pause':r.practice?(won?'Duell gewonnen':'Duell verloren'):won?'Einsatz geschafft':'Einsatz gescheitert';
    put(ids['panel-title'],name);put(ids.tag,r.site.name+' · '+modes[r.mode].title);
    visible(ids.guide,!ended);visible(ids.results,ended);visible(ids.report,ended);
    visible(buttons.continue,!ended||won);visible(buttons.restart,!ready);
    visible(buttons.list,!ready&&!r.inver);visible(find('#op-panel .op-exit'),!ready);
    if(r.inver){
      put(find('#op-panel .op-exit span'),'Zur A7-Auffahrt');
      put(buttons.restart.lastElementChild,'Ab Kontrollpunkt');
      put(ids.tag,r.drive?'A7 · Westkai nach Inver':r.site.name+' · '+r.stats.kills+' / '+r.count);
      if(r.drive){
        const d=r.drive;
        put(buttons.restart.lastElementChild,d.seat?'Ab der Kontrolle':'A7 neu starten');
        nodes['guide-keys'].innerHTML='<p><b>A7 · '+duration(d.limit)+'</b> Überquere die Ziellinie vor der Schranke. Lenke selbst durch die Kurven. Am Rand verlierst du Tempo. Die türkisen Schanzen geben dir einen Schub.</p>'+
          '<p>Hupe, damit der LKW kurz bremst. Überhole ihn ganz. Bei blauen Schildern gilt Tempo 95. Saubere Manöver bringen Schutz für die Brücke.</p>'+
          (r.touch?'<p>Stick vor für Gas, zurück zum Bremsen. Lenke seitlich, für einen Drift bis zum Rand. Ziehe für den Blick ins Auto. Tippe auf „Radio“ zum Senderwechsel.</p>':
            tag('W / S','Gas / Bremse')+tag('A / D','Lenken')+tag('Shift','Drift')+tag('C','Kamera')+tag('V','Zoom')+tag('Alt links','Maus einfangen')+tag('Ziehen','Umsehen')+tag('B','Rückbank')+tag('H','Hupe')+tag('R','Radio'))+
          '<p><b>Inver</b> Schau auf die Rückbank. '+(r.touch?'Tippe auf „M50 nehmen“ und dann auf „Rausspringen“.':'Drücke E zum Aufnehmen und erneut E zum Rausspringen.')+'</p>';
      }else instructions(r.touch);
    }
    const boss=ready&&r.enemies.find(e=>e.commander);
    visible(buttons.practice,!!boss);
    if(boss)put(buttons.practice.lastElementChild,'Salvenkonter gegen '+boss.commander+' üben');
    put(buttons.continue.lastElementChild,ready?'Zurück zur Auswahl':ended?(r.practice?'Ganzer Einsatz':'Weiter · '+nextSite(r.site).site):'Weiterspielen');
    visible(ids.stunts,!r.practice&&!r.inver);
    if(!r.practice&&!r.inver)challenges(r,mode,result);
    if(ended&&r.drive){
      const d=r.drive;
      put(ids['panel-title'],'Zeit abgelaufen');
      put(ids.report,'Die Polizei hat die Brücke abgeriegelt. Überhole die LKW und erreiche die Sperre innerhalb von '+duration(d.limit)+' Minuten.');
      results([['bis Inver',Math.ceil(timingPoint-d.z)+' m'],['LKW überholt',d.passed],['Kollisionen',d.hitAt.filter(Number.isFinite).length]]);
    }else if(ended){
      put(ids.report,won?(result?.pay?'Prämie +$'+result.pay+(result.unlocked?' · M50 freigeschaltet':''):
        'Training abgeschlossen · keine Änderung am Spielstand'):'Zuletzt getroffen durch '+r.hurtCause+'. Versuche es noch einmal.');
      const fields=[['Gegner',r.stats.kills+' / '+r.count],['Im Sprung',r.stats.air],['Beste Serie','×'+r.stats.chain],
        ['Treffer',Math.round(r.stats.hits*100/Math.max(1,r.stats.shots))+' %'],['Zeit',duration(r.clock)],['Punkte',result?.score??r.score]];
      if(r.serial)fields.push(['Konterschüsse',r.stats.quick],['Tritte',r.stats.kicks],['Perfekt',r.stats.perfect]);
      if(r.stats.duels)fields.push(['Salvenkonter',r.stats.duels]);
      if(r.stats.pairs)fields.push(['Kreuzfeuer',r.stats.pairs]);
      results(fields);
    }
    ids.reels.open=false;
    visible(ids.reels,ready);
    ids.panel.querySelector('.op-paper').scrollTop=0;
  }
  function state(mode,r,result,clip){
    root.dataset.state=mode;
    const panelOpen=['pause','result','settings'].includes(mode);
    visible(ids.select,mode==='select');
    visible(ids.panel,panelOpen);
    visible(ids.film,mode==='film'||mode==='highlight');
    visible(buttons.skip,!r.inver||mode==='highlight');
    visible(ids.live,mode==='play');
    if(panelOpen)panel(r,mode,result);
    visible(buttons.highlight,mode==='result'&&!!clip);
    if(mode==='result'&&clip)put(buttons.highlight.lastElementChild,'Highlight ansehen · '+clip);
    if(mode==='highlight'){
      put(ids.shot,clip);
      put(ids.line,'Wiederholung · '+r.site.name);
    }
    if(mode==='film'){
      put(ids.shot,sceneTitle(r));
      put(ids.line,lineFor(r));
    }
    if(mode==='select'){
      lastZone=null;location(r);
    }
    if(lastState!==mode){
      lastRadar=-10;
      currentTool=null;
      if(panelOpen)(mode==='result'&&r.phase==='lost'?buttons.restart:buttons.continue).focus({preventScroll:true});
    }
    lastState=mode;
  }
  function lineFor(r){
    const id=r.cine?.kind;
    if(r.inver&&id==='lift')return r.site.ending;
    if(r.inver&&id==='pickup')return r.site.twist;
    if(r.inver&&id==='squad')return ['','Die Schilde! Ziele über die Kante.',
      'Sie kommen von beiden Seiten! Dreh dich nach dem ersten Treffer.',
      'Brandt hat dich im Visier. Weich der Salve aus!'][r.team];
    if(id==='extract'&&r.site.id==='zentrale'&&r.connection){
      return r.connection==='red'?'Ihre Beschwerde wurde bereits beim nächsten Anruf abgelehnt.':'Ihre Wunden sind geschlossen. Ihre Rechnung bleibt offen.';
    }
    return id==='arrival'?r.site.opening:id==='alarm'?r.site.danger:id==='twist'?r.site.twist:id==='extract'?r.site.ending:
      id==='squad'?r.site.waves[r.cine.team]+' · Bleib in Bewegung.':'Einsatz beendet. Der Papierkram läuft weiter.';
  }
  const place=(el,x,y)=>{
    el.style.left=percent(x);el.style.top=percent(y);
  };
  function counter(r){
    const c=r.reflex;
    root.classList.toggle('op-counter',!!c);
    visible(ids.duel,!!c);
    if(!c)return;
    const p=counterPhase(c),button=buttons.trigger;
    button.disabled=!p.wait;
    put(button.firstElementChild,r.touch?'Tippen':'E');
    const fan=c.salvo;
    const flip=r.inver&&!r.stillCuts&&c.phase==='move'&&(c.kind==='vault'||fan?.index===1);
    put(ids.move,flip?'Salto · Zeitlupe':fan?r.enemies[c.id].commander+' · '+(fan.index+1)+' / '+fan.count:counterNames[c.kind]);
    put(ids.command,p.wait?(r.inver&&c.kind!=='kick'&&c.kind!=='follow'?'Ausweichen & feuern':counterAction(c.kind)):c.phase==='rewind'?'Déjà-vu':c.phase==='miss'?'Zu spät':c.gold?'Perfekt!':c.kind==='kick'?'Tritt':'Schuss');
    put(ids.left,p.wait?(Math.max(.1,p.left).toFixed(1).replace('.',',')+' s'):c.award?'+'+c.award:'');
    ids.duel.classList.toggle('op-gold',p.wait?p.gold:c.gold);
    ids.duel.classList.toggle('op-late',c.phase==='miss');
    ids.trackbar.style.setProperty('--at',percent(p.fraction));
    put(ids.answer,c.phase==='rewind'?'Moment. Das war doch eben schon mal da.':c.phase==='wait'?(fan?
      (fan.index===0?'Salve kontern':fan.index+1===fan.count?'Letzter Schuss!':'Schneller! Noch einmal drücken'):
      c.kind==='follow'?'Noch einmal drücken':c.kind==='cross'?'Zweites Ziel · noch einmal drücken':
      c.linked?'Kreuzfeuer · Zwei einzelne Schüsse':c.partner!=null&&!c.repeated?'Gold öffnet das Kreuzfeuer':'Im goldenen Bereich gibt es mehr Punkte'):
      c.phase==='miss'?(c.kind==='cross'?'Bonus vorbei':'Treffer eingesteckt'):
      c.connected&&c.partner!=null&&(c.linked||c.gold)&&!c.repeated?'Zweites Ziel in Sicht':'');
  }
  function live(r,frame,art,fps){
    root.classList.toggle('op-driving',!!r.drive);
    root.classList.toggle('op-cockpit',!!r.drive&&(r.first||interior(r.drive)));
    root.classList.toggle('op-stopped',!!r.drive?.stopped);
    root.classList.toggle('op-inspection',!!r.drive?.seat);
    if(r.drive){
      const d=r.drive;
      put(ids.task.firstElementChild,'A7 · '+stretches[d.section].name);
      put(ids.task.lastElementChild,d.arrived==null?Math.ceil(timingPoint-d.z)+' m bis Inver':'Ziel erreicht');
      const remaining=Math.max(0,Math.ceil(d.limit-d.age)),intro=d.age<4.5&&d.arrived==null;
      put(ids.deadline,intro?'Erreiche Inver in 3 Minuten\nSonst sperrt die Polizei die Brücke.':
        d.arrived!=null?'Geschafft · '+duration(d.arrived):'Noch '+duration(remaining));
      ids.deadline.classList.toggle('op-briefing',intro);
      ids.deadline.classList.toggle('op-urgent',d.arrived==null&&remaining<=20);
      const station=stations.find(s=>s.id===profile.radio?.station);
      put(buttons.radio.lastElementChild,station?(ids.fx.checked?'♫ ':'Lautlos · ')+station.name:'Radio');
      buttons.horn.classList.toggle('op-honking',d.age-d.hornAt<.38);
      put(buttons.rear.lastElementChild,lookingAway(d)?'Nach vorn':'Rückbank');
      visible(buttons.rear,!d.stopped||d.seat==='search'&&!facingRear(d));
      scale(ids.route.firstElementChild,Math.min(1,(d.z-start)/(timingPoint-start)));
      put(ids.team,'Schutz +'+d.bonus);
      put(ids.tally,Math.round(d.speed*3.6)+' km/h');
      put(ids.fps,fps||'');
      visible(ids.track,false);
      visible(ids.hint,true);
      const cue=steeringCue(d);
      const hint=drivingHint(d,r.touch);
      put(ids.hint,cue?(cue==='←'?'← Links':'Rechts →')+' · '+(/^(W Gas|Stick vor)/.test(hint)?'Kurve':hint):hint);
      const next=hazards[d.closed];
      ids.hint.classList.toggle('op-braking',!d.stopped&&(d.z>-100||next?.kind==='speed'&&next.z-d.z<101&&d.speed*3.6>95));
      ids.hint.classList.toggle('op-turn',!!cue);
      const camera=r.first?'Zum Verfolgermodus wechseln':'Ins Cockpit wechseln';
      if(buttons.view.getAttribute('aria-label')!==camera)buttons.view.setAttribute('aria-label',camera);
      const pick=d.seat==='search'&&facingRear(d);
      visible(buttons.use,pick||canExit(d));
      put(buttons.use.lastElementChild,(r.touch?'':'E  ')+(pick?'M50 nehmen':'Rausspringen'));
      return;
    }
    const task=objective(r),near=nearTask(r);
    if(r.clock-lastRadar>.073||r.clock<lastRadar){
      drawRadar(radar,r,task);
      lastRadar=r.clock;
    }
    put(nodes.time,duration(r.clock)+'  /  '+r.score+' P');
    put(ids.tally,r.stats.kills+' / '+r.count);
    put(ids.fps,fps||'');
    put(ids.team,r.inver?'Inver':r.practice?'Training':'Gruppe '+(r.team+1)+' / '+r.site.roster.length);
    put(ids.task.firstElementChild,task.label);
    put(ids.task.lastElementChild,task.sub);
    const warning=alertText(r);
    ids.track.classList.toggle('op-rescue',!!r.inver&&r.stats.kills===r.count);
    visible(ids.track,!!warning);
    if(warning)put(ids.track.firstElementChild,warning);
    put(ids.heart,'♥ '+r.health);
    put(ids.armor,'◈ '+r.armor);
    counter(r);
    scale(nodes.bars.firstElementChild.lastElementChild.firstElementChild,r.health/100);
    scale(nodes.bars.lastElementChild.lastElementChild.firstElementChild,r.armor/65);
    const airborne=r.leap;
    root.classList.toggle('op-air',!!airborne);
    const f=airborne?1-airborne.elapsed/focusSpan:focusCharge(r);
    visible(nodes.focus,r.autoFocus);
    scale(nodes.focus.lastElementChild.firstElementChild,f);
    put(nodes.focus.firstElementChild,airborne?(r.touch?'ZEITLUPE  ':'E · SCHUSS  ')+Math.max(0,focusSpan-airborne.elapsed).toFixed(1).replace('.',',')+' s':
      f<1?'LÄDT  '+Math.ceil(5*(1-f))+' s':'ZEITSPRUNG');
    const {aim,reticle}=frame;
    const px=clamp(reticle?.x??.5,.036,.964),py=clamp(reticle?.y??.5,.04,.96);
    place(ids.reticle,px,py);
    const hit=r.contact&&r.clock-r.contact.at<.19;
    ids.reticle.classList.toggle('op-locked',!!aim.enemy||!!aim.wall?.hp||!!aim.wall&&r.targets.some(t=>t.wall===aim.wall));
    ids.reticle.classList.toggle('op-impact',!!hit);
    ids.reticle.classList.toggle('op-frag',!!hit&&r.contact.dead);
    const e=aim.enemy||r.contact&&r.clock-r.contact.at<.5&&r.contact.hit;
    visible(ids.enemy,e?.health>0);
    if(e?.health>0){
      place(ids.enemy,px,Math.max(.17,py-.108));
      put(ids.enemy.firstElementChild,e.armor?'Schild '+e.armor:opponentName(e));
      scale(ids.enemy.lastElementChild.firstElementChild,e.armor?e.armor/32:e.health/e.max);
    }
    if(task){
      const d=Math.hypot(task.x-r.x,task.z-r.z);
      const a=Math.atan2(task.x-r.x,task.z-r.z)-r.heading;
      const point=art.project(task.x,task.kind==='fight'?2.48:(task.top||1.12)+1.12,task.z);
      const side=Math.sin(a)>0?.045:.955;
      const x=clamp(point?.x??side,.045,.955),y=clamp(point?.y??.49,.23,.73);
      const hidden=task.kind==='fight'&&(e||d<8&&point);
      visible(ids.goal,!near&&!hidden);
      place(ids.goal,x,y);
      ids.goal.classList.toggle('op-left',x<=.046);ids.goal.classList.toggle('op-right',x>=.954);
      ids.goal.classList.toggle('op-hostile',task.kind==='fight'||task.kind==='chief');
      put(ids.goal.lastElementChild,Math.ceil(d)+' m');
    }
    let n=0;
    for(const enemy of r.enemies){
      if(!enemy.aim||enemy.health<=0||n>=5)continue;
      const point=art.project(enemy.x,2.32,enemy.z);
      if(!point||point.x<.018||point.x>.982||point.y<.08||point.y>.89)continue;
      const el=ids.threats.children[n++];
      visible(el,true);place(el,point.x,point.y);
      const a=enemy.aim;
      el.style.setProperty('--lock',percent(clamp((r.time-a.start)/(a.end-a.start),0,1)));
    }
    while(n<5)visible(ids.threats.children[n++],false);
    const pulse=clamp(1-(r.clock-r.hitAt)/.56,0,1);
    const breath=r.inver?Math.max(0,1-(r.clock-r.inver.closeAt)/1.7):0;
    nodes.shock.style.opacity=Math.max(breath,pulse*.78+(r.health<28?.17:0));
    root.classList.toggle('op-breath',breath>0);
    nodes.alert.style.opacity=pulse;
    nodes.alert.style.transform='translate(-50%,-50%) rotate('+(r.heading-r.damageAngle)+'rad)';
    const tool=r.life.item;
    if(currentTool!==tool){
      currentTool=tool;
      ids.gun.dataset.gun=tool;
      put(buttons.change.lastElementChild,arsenal[tool].name);
    }
    put(buttons.reload.firstElementChild,r.loadAt?'…':meter(r.life.ammo));
    put(buttons.reload.lastElementChild,r.loadAt?'Lädt':tool==='pistol'?' / ∞':' / '+r.reserve);
    put(buttons.toss.lastElementChild,'Wurf '+r.grenades);
    put(buttons.jump.lastElementChild,airborne?'Flug':f>=1&&r.autoFocus?'Zeitlupe':'Sprung');
    const spin=canSpin(r);
    put(buttons.roll.lastElementChild,spin?'Drehung':'Rolle');
    put(nodes.pc.children[2].lastChild,spin?' Luftrolle':' Rolle');
    buttons.roll.classList.toggle('op-cool',!!r.jumpAge&&!spin||r.rollReady>r.clock);
    buttons.toss.classList.toggle('op-cool',!r.grenades||r.grenadeReady>r.clock);
    put(buttons.view.lastElementChild,r.first?'1. Person':'3. Person');
    if(r.inver&&buttons.view.hasAttribute('aria-label'))buttons.view.removeAttribute('aria-label');
    visible(buttons.use,near);
    if(near)put(buttons.use.lastElementChild,(r.touch?'':'E  ')+near.label);
    const target=!near&&!r.reflex&&reflexTarget(r);
    const option=(!warning||target?.kind==='volley')&&target;
    visible(buttons.reflex,!!option);
    if(option)put(buttons.reflex.lastElementChild,(r.touch?'':'X  ')+(option.kind==='kick'?'Karatetritt':option.kind==='volley'?'Salvenkonter':'Konter'));
    const bark=radioLine(r)?.text||'';
    const hint=r.inver?.arrival!=null?(r.touch?'Zum H laufen · Kufe antippen':'Zum H laufen · E zum Festhalten'):
      aim.wall?.kind==='drum'?'Gasfass · Abstand halten!':
      bark|| (r.clock<=r.hintUntil?r.hint:!r.practice&&r.clock<4.5&&!r.stats.shots&&!r.leap?
      (r.touch?'Ziehen zum Zielen · Feuerknopf halten':'Ziehen zum Zielen · Linksklick halten zum Feuern'):'');
    ids.hint.classList.toggle('op-bark',!!bark);
    put(ids.hint,hint);
    visible(ids.hint,!!hint&&!near);
    visible(ids.style,r.clock-r.styleAt<1.25);
    put(ids.style,r.styleText||'');
  }
  return {ids,buttons,state,live,location,instructions,options,lineFor};
}

export function alertText(r){
  if(r.inver){
    if(r.stats.kills===r.count)return r.inver.arrival===null?'Rettung im Anflug':'Tobi · Dein Pilot';
    if(r.clock-r.inver.closeAt<1.65)return '1 LP · Bleib bei mir!';
  }
  const h=r.hazard,t=r.train;
  if(t&&(t.alert||t.moving)&&Math.abs(r.x)<3.6)return t.alert?'Zug in '+Math.ceil(t.until)+' s · Gleis verlassen':'Zug fährt durch';
  if(h){
    const age=r.time-h.start;
    if(h.kind==='dach'&&h.state!=='rest'){
      if(h.state==='scan')return 'Suchlicht · Gleich ausweichen';
      return Math.hypot(h.x-r.x,h.z-r.z)<h.radius?'JETZT ROLLEN · Raus aus dem Kreis':'Einschlag · Abstand halten';
    }
    if(h.kind==='linie'&&h.z>=r.z-.38&&Math.abs(h.x-r.x)<6.3){
      const secs=Math.max(0,1.4-age)+(h.z-r.z)/9.7;
      return secs<.54?'JETZT SPRINGEN':'Stromwelle · Sprung in '+Math.max(.1,secs-.4).toFixed(1).replace('.',',')+' s';
    }
    if(h.kind==='posten'){
      if(h.state!=='parked')return Math.abs(r.z-h.z)<2.2?'RAUS AUS DER FAHRSPUR':'Transporter · Seitenzufahrt';
      if(h.target)return 'Geschütz · In Deckung!';
    }
    if(h.kind==='express'&&!h.hits.has(-1)){
      if(!inSignalLane(h,r.x))return 'Signal · Spur frei';
      const seconds=(h.z-r.z)/expressSpeed;
      return seconds<.48&&!r.jumpAge?'JETZT ROLLEN':'Tiefes Signal · Spur wechseln';
    }
    if(h.kind==='werft')return 'Last fällt · Kreis verlassen';
  }
  const leader=r.enemies.find(e=>e.aim?.rays&&e.health>0);
  if(leader){
    if(r.leap)return leader.commander+' im Sprung treffen!';
    return leader.commander==='Roth'?'Roth · Über die Salve springen':'Voss · Seitlich wegrollen';
  }
  return t?.alert?'Zug in '+Math.ceil(t.until)+' s · Gleis verlassen':t?.moving?'Zug fährt durch':'';
}
function drawRadar(ctx,r,goal){
  ctx.save();
  ctx.clearRect(0,0,248,248);
  ctx.translate(124,124);
  ctx.fillStyle='#11162ae8';
  ctx.beginPath();ctx.arc(0,0,124,0,Math.PI*2);ctx.fill();ctx.clip();
  ctx.fillStyle='#acd3ff1f';ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(-104,-128);ctx.lineTo(104,-128);ctx.fill();
  ctx.save();
  ctx.scale(-4.39,-4.39);
  ctx.rotate(r.heading);
  ctx.translate(-r.x,-r.z);
  ctx.strokeStyle='#8497b6';ctx.lineWidth=.41;
  ctx.strokeRect(-r.site.width/2,0,r.site.width,r.site.length);
  for(const p of r.walls){
    if(p.destroyed||p.lift>2)continue;
    ctx.fillStyle=p.kind==='drum'?'#ffc363':p.h>2?'#455573':'#666d82';
    ctx.fillRect(p.x-p.w/2,p.z-p.d/2,p.w,p.d);
  }
  if(r.train){
    const t=r.train;
    ctx.fillStyle=t.alert?'#ff7d76':'#3e4159';
    ctx.fillRect(-2.2,0,4.4,r.site.length);
    if(t.moving){
      ctx.fillStyle='#ffc650';
      ctx.fillRect(-2.15,t.z-15,4.3,30);
    }
  }
  const dot=(p,d,c)=>{
    ctx.fillStyle=c;ctx.beginPath();ctx.arc(p.x,p.z,d,0,Math.PI*2);ctx.fill();
  };
  const h=r.hazard;
  if(h&&h.state!=='rest'){
    ctx.fillStyle='#ff9158ab';
    if(h.kind==='posten'){
      if(h.state!=='parked')ctx.fillRect(-22,h.z-1.63,44,3.26);
      dot(h,1.91,'#ff4438');
    }else if(h.kind==='linie'){
      ctx.fillStyle='#76faff';ctx.fillRect(h.x-6,h.z-.47,12,.94);
    }else if(h.kind==='express'){
      ctx.fillStyle='#ff563699';ctx.fillRect(h.x-3,0,6,Math.min(r.site.length,Math.max(0,h.z)));
      ctx.fillStyle='#ffc053';ctx.fillRect(h.x-3,h.z-.51,6,1.02);
    }else{
      dot(h,h.radius,'#ff6a398c');
      ctx.strokeStyle='#ffb855';ctx.stroke();
    }
  }
  for(const e of r.enemies)if(e.health>0)dot(e,e.aim?1.18:.81,e.aim?'#ffe19b':e.active?'#ff6859':'#b25e68');
  for(const p of [...r.supplies,...r.drops])if(!p.used)dot(p,.84,p.kind==='health'?'#53efbe':'#efc577');
  if(r.site.id==='zentrale'&&r.team===3&&!r.connection){
    for(const i of terminals)dot(i,1.52,'#'+i.color.toString(16));
  }
  if(goal){
    ctx.strokeStyle='#ffcd57';ctx.lineWidth=.612;ctx.beginPath();ctx.arc(goal.x,goal.z,1.77,0,Math.PI*2);ctx.stroke();
  }
  ctx.restore();
  ctx.beginPath();ctx.moveTo(0,-14);ctx.lineTo(10,10);ctx.lineTo(0,6);ctx.lineTo(-10,10);ctx.closePath();
  ctx.strokeStyle='#101529';ctx.lineWidth=3;ctx.stroke();ctx.fillStyle='#6efcdd';ctx.fill();
  ctx.restore();
}
