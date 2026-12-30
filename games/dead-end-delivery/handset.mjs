import { clamp, distance, worldHeight } from './habitat.mjs';
import { custodyProgress, serviceGoal } from './custody.mjs';
import { HOME_ID } from './map.mjs';
import { sponsoredPickup } from './transit.mjs';
import {focusPicture,fillPictures,hintPictures} from './shift-guide.mjs';
import {workIcon} from './shift-art.mjs';
import {bankSearchLevel,deferRentGuide} from './campaign.mjs';

const get = key => document.getElementById(key);
const label = (el, text) => { if (el.textContent !== text) el.textContent = text; };
const scene = get('chapter'), guide = get('lesson'), marker = get('focus-action');
let fine = matchMedia('(pointer:fine) and (hover:hover)').matches;
export function inputHint(type) {
  if (type === 'touch' || type === 'pen') fine = false;
  else if (type === 'mouse' || type === 'keyboard') fine = true;
  document.body.classList.toggle('mouse-play', fine);
}
inputHint(fine ? 'mouse' : 'touch');

const tip=get('lesson-toggle'), title=get('lesson-title'), extra=get('lesson-detail');
let currentTip='';
export function toggleHint(){
  if(tip.hidden||guide.hidden)return;
  extra.hidden=!extra.hidden;
  tip.setAttribute('aria-expanded',String(!extra.hidden));
}
function paintHint(s,point,[action,detail,path]){
  // Don't re-create canvases (or close an open explanation) as distance and
  // custody timers tick. A different checkpoint starts collapsed again.
  const key=path?path+'|'+s.film.scene+'|'+(point?.label||'')+'|'+(s.film.bundles||0):'';
  if(key!==currentTip){
    currentTip=key;
    const route=hintPictures(s,point,path);
    guide.classList.toggle('pictured',!!route);
    title.hidden=!!route;
    tip.hidden=!route;
    extra.hidden=!!route;
    tip.setAttribute('aria-expanded','false');
    if(route)fillPictures(get('lesson-art'),route);
    label(route?title:tip.children[1],'');
  }
  label(tip.hidden?title:tip.children[1],action);
  label(extra,detail);
}

const controls=get('joystick')?.closest?.('.game-bottom');
const travel=get('travel'), tank=get('travel-fuel'), condition=get('travel-condition'), flight=get('travel-altitude');
tank.prepend(workIcon('fuel'));
condition.prepend(workIcon('tool'));
function travelGauge(meter,amount,limit){
  const value=amount+'%';
  if(meter.lastElementChild.textContent===value)return;
  label(meter.lastElementChild,value);
  meter.style.setProperty('--remaining',value);
  meter.classList.toggle('critical',amount<=limit);
}
export function paintTravel(name,speed,altitude,fuel,health){
  label(get('travel-name'),name);
  label(get('travel-speed'),String(speed));
  flight.hidden=altitude==null;
  if(!flight.hidden)label(flight,altitude+' m Höhe');
  tank.hidden=fuel==null;
  if(!tank.hidden)travelGauge(tank,fuel,15);
  travel.classList.toggle('damaged',health<=30);
  travelGauge(condition,health,30);
}

function lesson(s, next, actor, objective, point) {
  if(s.skateSession){
    const run=s.skateSession;
    return [[ 'Ollie', 'Kickflip', '360°' ][run.stage]+' · '+(run.stage+1)+'/3 · '+Math.max(0,Math.ceil(run.until-s.time))+' s',
      !run.stage ? 'Springe mit dem Board.' : run.trickAt!=null?'Landung abwarten':fine?'Leertaste beim Absprung zweimal drücken':'Beim Absprung zweimal auf Springen tippen'];
  }
  if (s.construction?.operating) return ['Kransteuerung', fine ? 'WASD drehen und ausfahren · I / K Höhe · E bedienen · X aussteigen' :
    'Mit dem Stick drehen und ausfahren · Pfeile für die Höhe · Tippen zum Greifen'];
  if(s.unit==='tunnel')return ['Kanalnetz','Skizze im Inventar · Gelbe Leitern führen hinauf','ladder'];
  if (s.jail) {
    const c=s.jail;
    const service=serviceGoal(c);
    if(service && s.unit==='cell')return ['Haft · '+custodyProgress(s).clock,service.detail];
    if (c.spoon&&!c.key)return ['Haft · '+custodyProgress(s).clock,'Zum Poster beim linken Bett · Vor der Kontrolle abdecken'];
    if (c.spoonHint&&!c.key)return ['Haft · '+custodyProgress(s).clock,'Löffel an der Essensausgabe holen'];
    const objective=c.key?'Mit dem Schlüssel zur Zellentür':c.scores===6?'Das lose Gitter führt zum Wartungsgang':
      c.file?'Zum Gitter hinten · im goldenen Bereich tippen · '+c.scores+'/6':c.refillAt>c.elapsed?'Am Tisch kannst du die Haft verkürzen':
      c.marked?'Zum gelben Schrank gegenüber · Handtücher durchsuchen':'Rosi liest am Tisch · ansprechen und nach der Feile fragen';
    const path=c.key?'gateway':c.scores===6?'passage':
      c.file?'bars':c.refillAt>c.elapsed?null:c.marked?'cabinet':'rosi';
    const short={street:'Zum Gully',ladder:'Zur Leiter',gateway:'Zur Zellentür',passage:'Durchs Gitter',
      bars:'Feilen · '+c.scores+'/6',cabinet:'Gelber Schrank',rosi:'Frag Rosi'};
    if(path)return [short[path]+' · '+custodyProgress(s).clock,objective,path];
    return ['Haft · '+custodyProgress(s).clock,objective];
  }
  if (s.busRide) return [s.busRide.atStop?'Linie 8 · Aussteigen?':s.busRide.requested?'Zwischenhalt gewählt':'Linie 8 · Hält automatisch',
    s.busRide.atStop?'Aussteigen oder im Bus bleiben':'Bis zur Station sitzen bleiben · Nur für einen früheren Halt «Zwischenhalt» wählen','bus'];
  if (s.cab) return ['Führerstand · '+Math.round(s.speed*3.6)+' km/h',fine?'W fährt an · S bremst · E für Ausstieg':'Stick nach vorn zum Anfahren, zurück zum Bremsen'];
  if (s.onTrain) return ['Inselbahn', fine ? 'E am Halt zum Aussteigen · M für die Strecke' : 'An der Station auf «Aussteigen» tippen','train'];
  const scene = s.film.scene;
  if(s.film.talking || s.film.keypad) return null;
  const age = s.time - s.film.since;
  const use = fine ? 'E drücken' : 'Goldene Taste antippen';
  if(s.film.tour||s.film.ring)return null;
  const rightStick=controls?.classList.contains('lefty');
  if(s.film.firstSteps)return [fine?'W A S D · Zum Handy':rightStick?'Rechter Stick · Zum Handy':'Linker Stick · Zum Handy',
    fine?'Mit der Maus ziehen und umsehen':rightStick?'Links wischen und umsehen':'Rechts wischen und umsehen'];
  if (scene === 'ward' || scene === 'shift' && age < 9) {
    if (next && scene==='ward')return [(fine?'E · ':'')+next.label,use,'ward'];
    if (next?.id === 'pizzeria') return [next.label,use + ' · ' + (fine ? 'Leertaste zum Springen' : rightStick?'Unten links springen':'Unten rechts springen')];
    return [scene === 'ward' ? 'Zum Brief am Küchentisch' : 'Geh zum goldenen Ring', fine ? 'W folgt der Kamera · Ziehen oder V für Maussicht · E benutzen' :
      rightStick?'Rechts steuern · Links wischen zum Umsehen':'Links steuern · Rechts wischen zum Umsehen'];
  }
  if (scene === 'shift') {
    if (age > 25) return null;
    if (actor) return ['Leute kennenlernen', fine ? 'F reden · E benutzen · M Karte' : 'Auf die Sprechblase tippen · Weggehen beendet das Gespräch'];
    return ['Unterwegs', fine ? 'Leertaste springen · Umschalt sprinten · C Kamera' :
      rightStick?'Rechts sprinten · Links springen · Kamera oben':'Links sprinten · Rechts springen · Kamera oben'];
  }
  if (scene === 'bag') return [fine?'1 · Pistole ausrüsten':'Pistole ausrüsten',
    fine?'Mit 1 direkt wählen oder mit B den Rucksack öffnen.':'Tippe unten auf die Pistole oder öffne den Rucksack.','bag'];
  if (scene === 'counter') return [next?.id==='film:counter'&&fine?'E · Juri ansprechen':'Juri · Schalter 2',
    (fine ? 'E Reden · Q Zielen · R Schiessen' : 'Juri ansprechen oder zielen') + ' · Schüsse verkürzen die Frist','counter'];
  if (scene === 'till' && s.film.juriDown) return s.film.keycard||s.film.code
    ? ['Zur runden Tresortür',s.film.keycard?'Dienstkarte verwenden':'Code eingeben oder Granate wählen','till']
    : ['Karte am Schalter', 'Juri ist ausgefallen. Hol die Dienstkarte oder wähle die Granate.','till'];
  if (scene === 'till') return [point?.label?.includes('fragen')?'Juri erneut fragen':'Tresor hinter Juri', 'Code vergessen? Geh zu Juri links vom Tresor','till'];
  if (scene === 'fuse') return ['Weg vom Tresor!', 'Zurück zum Eingang'];
  if (scene === 'letter') return ['Mahnung lesen',next?use:'Neben dem Handy am Küchentisch','letter'];
  if (scene === 'promise') return ['Rucksack an der Tür',next?use:'Folge der gelben Linie','promise'];
  if (scene === 'unlocked') return ['Alarm ab Eintritt','Im Menü pausiert die Uhr. Schüsse verkürzen die Frist.','unlocked'];
  if (scene==='return'||(scene==='vault' && next?.alternate)){
    const front=bankSearchLevel(s,false),side=bankSearchLevel(s,true);
    return [(next?(fine?'E · ':'')+'Halle '+ '★'.repeat(front)+'  '+(fine?'X · ':'')+'Gang '+'★'.repeat(side):'Zur Stahltür'),
      s.film.bloodless?'Fahndung · Halle 2 Sterne · Gang vor Ablauf 1, danach 3':'Fahndung · Nach Schüssen oder Knall 3 Sterne an beiden Ausgängen','exit'];
  }
  if (scene==='leave')return [point.label,point.detail+' · Wechsel an der anderen Tür möglich','exit'];
  if (scene==='service')return [point.label,point.detail+' · Am Eingang geht es zurück','exit'];
  if (scene === 'vault') return [point?.label || 'Geld einpacken',
    Number.isFinite(s.film.collectingAt)?'Milo packt das Geld ein …':next?use:
    s.film.bundles?'Im Mittelgang bleiben · Zurück zur Tür für den Ausstieg':'Im Mittelgang bis zum ersten Tisch gehen.','vault'];
  if (scene==='home' && s.film.canalClosed && !s.interior && s.stars)
    return ['Lager geräumt · Jetzt nach Hause','Erst die Streife abhängen · Dann zur Marktgasse 17'];
  if (sponsoredPickup(s))
    return ['Taxi auf Kira','Handy → Taxi → Auf Kira · Gratis '+(scene==='hideout'?'zur Werkstatt West':scene==='home'?'zur Marktgasse 17':'zur Kanalstrasse 10'),'taxi'];
  if (scene==='hideout'&&!s.film.lostBag)return [point?.label||'Kira · Garage am Kanalhof',next?use:point?.detail||'Geh zum grünen Tisch.','hideout'];
  if (scene === 'shelter') return ['Versteck · Kanalstrasse 10',s.interior?'Geh nach draussen':s.stars?'Verlier die Streife und such das Lager.':s.money<4?'Folge dem Weg zum Lager':'Folge der Route oder ruf ein Taxi zum Kanalhof'];
  if (scene === 'home' && s.interior) return ['Marktgasse 17',s.interior!==HOME_ID?'Geh nach draussen und folge der Route':s.unit==='lobby'?'Rechts am Empfang „Zu mir“ wählen':'Geh zur Wohnung 101 im ersten Stock'];
  if (scene === 'profession') return [next?.id==='film:profession'?'Beruf wählen':'Zur Wohnung 101',next?.id==='film:profession'?use:'Geh in deine Wohnung an der Marktgasse 17','profession'];
  if (scene === 'evade') {
    if(point)return [point.label,next?use:point.detail,'evade'];
    if(s.film.cover===3)return ['Funk läuft · Bleib hier','Sobald die Streife ausrückt, sinkt die Fahndung schneller.'];
    // Once concealed, the pursuit badge owns the one live countdown.
    if(s.interior)return s.police.hidden?null:['Bleib im Haus','Warte, bis die Sterne verschwinden. Dann zu Kira.'];
    if(s.police.hidden)return ['Ausser Sicht · '+s.police.hidden,'Geh zu Kira an den Kanalhof.'];
    return ['Zum Kanalhof','Folge dem Weg zur Garage. Kira wartet am grünen Tisch.','evade'];
  }
  if (scene === 'dealer' && s.interior===HOME_ID) return ['Zum Schwarzmarkt',s.unit==='lobby'?'Nimm den Ausgang auf die Strasse':s.unit?.startsWith('stairs:')?'Geh zum Empfang':'Geh durch die Tür ins Treppenhaus'];
  if (scene === 'dealer' && !s.interior && age < 15) return ['Nachtmarkt', fine ? 'M für die Karte · P für das Taxi' : 'Folge der Route oder ruf über das Handy ein Taxi'];
  if (scene==='pay'&&!deferRentGuide(s)) {
    if(s.film.rentCancelled)return ['Abrechnung lesen',next?use:s.interior===HOME_ID?'Küchentisch · Wohnung 101':'Marktgasse 17 · Keine Zahlung nötig','pay'];
    if(s.money<180)return ['Noch $'+(180-s.money)+' für die Miete',s.film.peaceful?'Zu Sofia oder Handy → Beruf → Einsatz starten':'Verdiene Geld bei Sofia oder unter Missionen'];
    if(s.interior===HOME_ID){
      if(s.unit==='suite:1:1')return ['Miete überweisen',next?use:'Neben dem Handy liegt die Rechnung','pay'];
      return ['Wohnung 101',s.unit==='lobby'?'Rechts am Empfang „Zu mir“ wählen':'Erster Stock · Tür 101'];
    }
    return ['Miete überweisen',s.interior?'Geh nach draussen und zurück zur Marktgasse 17':'Folge der Route nach Hause · Marktgasse 17'];
  }
  if (scene==='end' && s.film.chosen==='care'&&!deferRentGuide(s))
    return [s.film.rentCancelled?'Miete ausgesetzt · $0':'Wohnung gesichert · $180 bezahlt','Karriere → Maras B-Seite · '+s.careers.history.family.length+'/3 Kapitel'];
  if(s.inCar&&s.leaning&&!s.stars)return ['Am Seitenfenster',fine?'Maus zum Zielen · R schiessen · Q zurück':'Zum Zielen wischen · Rot schiesst'];
  if (scene==='free' && s.aiming && ['pistol','sniper','compact','mg'].includes(s.life.item) && !s.stars && !s.life.history.length)
    return ['Ein Schuss löst Fahndung aus',fine?'R schiessen · 1 wegstecken':'Roter Knopf schiesst · Waffe antippen zum Wegstecken'];
  if (point && scene !== 'pay' && scene !== 'dealer') return [point.label, next ? use : point.detail + ' · ' + Math.ceil(distance(s, point)) + ' m',
    scene==='hideout'||scene==='inver'||scene==='home'?scene:null];
  if (s.vehicleClaim) return ['Fahrertür', fine ? 'E fünfmal drücken · Nicht gedrückt halten' : 'Fünfmal antippen · Nicht gedrückt halten'];
  if (s.inCar && s.parked.damage >= 95) return ['Motorschaden', 'Anhalten und aussteigen · Werkstatt oder Abschlepper'];
  return null;
}

export function anchor(world, spot, offset, box, w = 190, h = 62, roomPin=false) {
  const projection = world.projectSpot(spot, offset);
  const width = innerWidth, height = innerHeight;
  const behind = !Number.isFinite(projection.x) || projection.z < 0;
  let x = projection.x * width, y = projection.y * height;
  if (behind) {
    const eye = world.camera.getPosition();
    x = Math.sin(world.cameraBearing - Math.atan2(spot.x - eye.x, spot.z - eye.z)) > 0 ? width : 0;
    y = height * .7;
  }
  let floor = height < 520 ? 65 : 119;
  const close = clamp(x, 12 + w/2, width - w/2 - 12);
  let ceiling=height-h-105;
  if(roomPin){
    // Keep edge markers between the status strip and each thumb. The middle
    // of the viewport stays available for following the arrows on the floor.
    const landscape=height<520;
    if(close<218){
      floor=landscape?98:width<610?152:174;
      ceiling=Math.min(ceiling,height-h-(landscape?155:235));
    }
    if(close>width-288){
      floor=Math.max(floor,landscape?90:128);
      ceiling=Math.min(ceiling,height-h-(landscape?175:330));
    }
  }
  const top = clamp(y - h - 9, floor, Math.max(floor, ceiling));
  box.style.left = Math.round(close) + 'px';
  const projected=Math.round(top)+'px';
  box.style.top=box===marker&&box.classList.contains('pin')?'max('+projected+',var(--pin-floor))':projected;
  box.dataset.side = behind || x < 0 || x > width ? (x > width / 2 ? 'right' : 'left') : y > height ? 'below' : '';
}
function meter(name, value, description) {
  const el = get(name), amount = Math.ceil(value);
  if (el.dataset.value === String(amount)) return;
  el.dataset.value = amount;
  el.style.setProperty('--full', amount + '%');
  el.classList.toggle('low', amount <= 25);
  el.setAttribute('aria-valuenow', String(amount));
  el.title = description + ' ' + amount + ' / 100';
}
export function updateHints(s, world, next, actor, objective, point, cue, inside) {
  meter('food-meter',s.life.food,'Sättigung');
  meter('water-meter',s.life.drink,'Wasser');
  document.body.classList.toggle('dizzy', !!s.dizzy);
  document.body.classList.toggle('cinema', !!cue?.wide);
  const showScene = cue && cue.age < 5.7 && !!s.interior && s.unit !== 'cell';
  scene.hidden = !showScene;
  if (showScene) {
    label(scene.firstElementChild, 'KAPITEL ' + cue.chapter);
    label(scene.lastElementChild, cue.title);
  }
  const help = s.siteDamage?.pending?['Abriss in '+Math.max(0,Math.ceil(s.siteDamage.pending.until-s.time))+' s','Geh auf Abstand!'] :
    s.demoSelected&&!s.interior&&!s.inCar?['TNT ausgewählt','Eingang eines Büroturms suchen · Im Rucksack wegpacken'] :
    s.film.help || s.skateSession ? lesson(s,next,actor,objective,point) : null;
  guide.hidden = !help || !!cue?.wide && cue.age < 2 || !!s.jail?.digging;
  if (!guide.hidden) paintHint(s,point,help);
  const post=!point&&objective?.post&&!s.interior&&!s.inCar&&distance(s,objective)<26&&
    !next?.id?.startsWith('activity:step:posttour')&&!s.aiming;
  const indoor=!point&&inside;
  const target = point || indoor || (post?objective:null) || (Number.isFinite(next?.x) ? next : next?.prop) ||
    (!s.interior && next && objective && distance(s,objective) <= 6 ? objective : null);
  const ready = !post && next && (indoor?next.id===indoor.action:!point || next.id===point.action || next.id === 'film:' + s.film.scene);
  const small=innerWidth<610 || innerHeight<520;
  // The thumb button already shows both the takeover action and its count.
  // On short screens the projected car marker could cover that very button.
  const duplicate=Number.isFinite(s.film.collectingAt)||point?.fixed||next?.shelter||next?.id==='cell:file'||s.jail?.digging||
    ready&&(indoor||next.radio||actor&&!get('local-use').hidden||next.id.startsWith('contract:')&&next.disabled||
      next.prop?.auditorium||
      point&&(s.unit==='bank'&&['unlocked','leave'].includes(s.film.scene)||s.unit==='vault'||s.unit==='service')||
      point&&(next.id==='film:bag'||small||s.aiming&&s.film.scene==='counter')||small&&next.id.startsWith('claim-'));
  marker.hidden = next?.id==='cell:library' || next?.id==='desk'&&!indoor || duplicate || (world.insertActive && !!s.moment?.tower) || s.film.scene==='raid' && s.aiming || !target || !Number.isFinite(target.z) || s.film.talking || s.film.keypad || (s.aiming && !point) || (actor && !point && !next?.id?.startsWith('claim-')) ||
    !!cue?.wide && cue.age < 1.6 || s.inCar || s.onTrain || s.ferry;
  if (!marker.hidden) {
    marker.disabled = !ready || !!next.disabled;
    const actionId=marker.disabled?'':next.id;
    if(marker.dataset.action!==actionId)marker.dataset.action=actionId;
    const data = ready ? next : point ?? target;
    label(marker.firstElementChild, ready ? (fine ? 'E · ' : '') + (data.detail || 'Aktion') : Math.ceil(distance(s,target)) + ' m');
    label(marker.lastElementChild, post?'Post · '+objective.name:data.label || data.name || 'Ziel');
    focusPicture(marker.lastElementChild,s,point,ready?next:null,indoor?.icon);
    const entrance=ready&&!s.interior&&!point&&next.id.startsWith('enter-');
    const landing=point?.markerOnly&&(point.action==='exit-building'||point.action?.startsWith('visit:'));
    const height=landing?2.37:ready&&next.siteIcon?worldHeight(s)+next.pinHeight:entrance?worldHeight(s)+2.24:
      post || next?.id.startsWith('claim-') || ['counter','till','letter','dealer'].includes(s.film.scene) ||
      s.film.scene==='hideout'&&point&&!s.film.lostBag ? 2.24 : 1.45;
    const smallPin=!!indoor||!ready && !!point && !guide.hidden && (!tip.hidden||s.film.firstSteps&&small) && !!marker.lastElementChild.firstElementChild;
    marker.classList.toggle('pin',smallPin);
    if(smallPin)anchor(world,target,height,marker,82,38,!!indoor);
    else anchor(world,target,height,marker);
    // The yellow path and the step strip still point at the goal. Do not put
    // the extra distance tag on the target's face or the reticle at short height.
    if(!ready&&point&&s.aiming&&innerHeight<=520&&Math.abs(parseFloat(marker.style.left)-innerWidth/2)<94)marker.hidden=true;
    if(ready && next.id.startsWith('cell:help:') && innerWidth>740)
      marker.style.left=Math.round(clamp(parseFloat(marker.style.left)+154,112,innerWidth-112))+'px';
    if(ready && !point && !s.interior && !s.aiming) {
      const x=parseFloat(marker.style.left),y=parseFloat(marker.style.top);
      const head=world.projectSpot(s,worldHeight(s)+1.54+s.jumpY);
      const hx=head.x*innerWidth,hy=head.y*innerHeight;
      if(next.siteIcon){
        // Keep the live button above the machine or cargo. If only its edge
        // is in frame, retain the fixed thumb button rather than a stray pin.
        if(marker.dataset.side)marker.hidden=true;
        else if(!s.construction?.operating&&Math.abs(x-hx)<119&&y+72>hy-28&&y<hy+88){
          const above=Math.floor(hy-104);
          if(above<(innerHeight<520?75:121))marker.hidden=true;
          else marker.style.top=above+'px';
        }
      }else if(entrance){
        // Hold an entry label over its lintel. Leave only the thumb control
        // if the door is behind the player or would cover the reticle.
        const overHero=Math.abs(x-hx)<133;
        const minY=innerHeight<520?79:135;
        const top=Math.min(y,overHero?Math.floor(hy-128):y);
        const timer=!get('vault-clock').hidden&&Math.abs(x-innerWidth*.5)<227;
        if(marker.dataset.side||small||top<minY&&overHero&&hy<minY+122)
          marker.hidden=true;
        else marker.style.top='max('+Math.max(top,minY)+'px,calc(100% + '+(timer?60:10)+'px)'+
          (timer?',calc(var(--top) + 148px)':'')+')';
      }else if((Math.abs(x-hx)<133 && y<hy+105 && y+83>hy-51) ||
        (Math.abs(x-innerWidth/2)<120 && y>innerHeight*.29 && y<innerHeight*.81)) {
        const right=Math.max(hx,innerWidth*.5)+161;
        const left=Math.min(hx,innerWidth*.5)-161;
        if(next.id.startsWith('aid:'))marker.hidden=true;
        else if(right<=innerWidth-106)marker.style.left=Math.round(right)+'px';
        else if(left>=106)marker.style.left=Math.round(left)+'px';
        else marker.hidden=true;
      }
    }
    // The same action is available at the thumb. Do not put another live
    // hit target over movement or the hotbar when the projection clips.
    if(ready&&!marker.hidden&&!marker.disabled){
      const x=parseFloat(marker.style.left), y=parseFloat(marker.style.top);
      const fromActions=controls?.classList.contains('lefty')?x:innerWidth-x;
      if(fromActions<(small?312:390)&&y>innerHeight-(small?260:337)||
        innerWidth-fromActions<(small?202:246)&&y>innerHeight-(small?225:291))marker.hidden=true;
    }
  }
}
