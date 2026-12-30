import { wearingHeadset,setHeadset } from './radio.mjs';
import { bindBeltDrag } from './belt-drag.mjs';
import { acquiredWeapon, quickKeys, beltItem, canPin, pinItem, resetBelt } from './quick-slots.mjs';
import { buildingFor } from './map.mjs';
import { wantedStars, masked } from './pursuit.mjs';
import { streetExit, portals, sites, myRoom } from './premises.mjs';
import { trainStops } from './island.mjs';
import { chooseRailExit, railDepartures, villageStops, villageStamp } from './transit.mjs';
import { transitAction } from './excursions.mjs';
import { goods, buySupply, consume, transfer, stocked, supplyPrice, supplyBase } from './living.mjs';
import { savingLabel, shopDiscount } from './social-credit.mjs';
import { nearestStall } from './underpass.mjs';
import {startContract} from './profession.mjs';
import { magazines, selectMagazine, roundsLeft } from './rounds.mjs';
import {chooseDemo} from './city-damage.mjs';
import { inOpening } from './campaign.mjs';
import { sideGames, mountSideGame, nearbyGames, weeklyCup, weeklyPrize, awardSideGame } from './side-games.mjs';

const full = x => Math.ceil(x) + '/100';
const clock = hour => String(Math.floor(hour)).padStart(2,'0') + ':' + String(Math.floor(hour * 60 % 60)).padStart(2,'0');
import { gearNames as equipment, firearm, readyToAim } from './equipment.mjs';
import { itemRow, gearArt } from './gear-art.mjs';
import { supplyNames } from './inventory.mjs';
import { caseDetails, offerSurrender, pursuitLabel } from './patrol.mjs';
import { homeGarage, types } from './fleet.mjs';

export function createExtras({ state:s, body, node, button, line, section, caption, message, changed, done, close,
    routeButton, panel, heading, changeGear, chooseAction }) {
  function bag(requested) {
    const a=s.life, locked=!a.unlocked || s.jail || s.unit==='cell';
    const heist=['bag','counter'].includes(s.film.scene);
    const box=node('section',null,'pack');
    const heading=node('div',null,'pack-line');
    heading.append(node('b',heist?'Schritt 1 · Ausrüsten':'Rucksack'),node('span','$'+s.money));
    const grid=node('div',null,'pack-grid');
    grid.setAttribute('role','group');
    grid.setAttribute('aria-label','Gegenstände');
    const inspect=node('div',null,'pack-inspect');
    inspect.setAttribute('aria-live','polite');
    const items=[];
    const add=(id,title,amount,detail,action,hold)=>items.push({id,title,amount,detail,action,hold});
    add('phone','Smartphone',1,'Kontakte, Karte und Nachrichten',button('Handy öffnen',()=>panel('phone'),'phone'));
    const worn=wearingHeadset(s);
    const wear=!locked&&!inOpening(s)&&!s.inCar?button(worn?'Abnehmen':'Aufsetzen',()=>{
      if(!setHeadset(s,!worn))return;
      panel('inventory','radio');
      changed(worn?'Kopfhörer abgenommen · Radio aus':'Kopfhörer aufgesetzt · Wellenfunk');
    },null,'gold'):null;
    add('radio','Kopfhörer',1,worn?'Aufgesetzt · Musik und Stadtfunk':'Musik und Stadtfunk',
      button('Wellenfunk',()=>panel('radio'),'radio'),wear);
    if(!s.jail && s.unit!=='cell' && !inOpening(s)){
      const car = [s.parked, ...s.garage, ...s.fleet].find(vehicle => vehicle.vehicleId === 'home-car' || vehicle.id === 'home-car');
      add('car-key','Autoschlüssel',1,car?'Kleinwagen · Standort oder Stellplatz im Garagenmenü.':
        homeGarage.name+' · Hol den Kleinwagen am Garagentor ab.',button('Garage öffnen',()=>panel('garage'),'car'));
    }
    if(!locked) {
      for(const [id,title] of Object.entries(equipment)) {
        if(id==='mg'&&s.rating!=='brutal')continue;
        if(id==='none' ? a.item==='none'||heist : !a[id] && !(id==='pistol' && heist))continue;
        const gun=firearm(id);
        const select=button(id===a.item?'Ausgerüstet':id==='none'?'Wegstecken':'Ausrüsten',()=>{
          if(!changeGear(id))return;
          close();
          done();
        },id==='none'?'bag':'aim','gold');
        select.disabled=id===a.item || (heist && id!=='pistol');
        const detail=gun?roundsLeft(s)+' Schuss'+(id==='sniper'?' · Visier (G)':id==='mg'?' · Schiessen gedrückt halten':' · Zielen und feuern'):
          id==='none'?'Ausrüstung verstauen':goods.find(g=>g.id===id)?.description;
        add(id,title,gun||id==='none'?1:a[id],detail,select);
      }
      for (const g of goods.slice(0,3)) {
        if(!a[g.id])continue;
        const use=button(({water:'Trinken',meal:'Essen',kit:'Versorgen'})[g.id],()=>{
          if(!consume(s,g.id)){message('Du bist schon gut versorgt.');return;}
          panel('inventory',g.id);
          changed('Benutzt · '+g.name);
        },null,'gold');
        const hold = !inOpening(s) && readyToAim(s) ? button('In die Hand nehmen',()=>{
          if(!changeGear('none'))return;
          s.handItem = g.id;
          close();
          done();
        }) : null;
        add(g.id,g.name,a[g.id],g.description,use,hold);
      }
      const canSwitch=s.rating==='brutal' && magazines.some(g=>a[g.id]);
      if(!canSwitch && a.ammo)add('ammo','Patronen',a.ammo,'Vorrat für deine Schusswaffen');
      if(canSwitch){
        for(const g of [goods.find(g=>g.id==='ammo'),...magazines]){
          if(g.id!=='ammo'&&!a[g.id])continue;
          const current=(a.magazine||'ammo')===g.id;
          const use=button(current?'Ausgewählt':'Einsetzen',()=>{
            if(!selectMagazine(s,g.id))return;
            panel('inventory',g.id);
            changed(g.name+' · '+(g.id==='ammo'?'Standard':'Draussen aktiv'));
          },'aim','gold');
          use.disabled=current;
          add(g.id,g.name,a[g.id],g.description+(g.id==='ammo'?'':' · Im Freien'),use);
        }
      }
      if(a.tnt&&s.rating==='brutal')add('tnt','TNT',a.tnt,'Nach der Hauptmission an einem Büroturm einsetzen. Wohnsitz und öffentliche Einrichtungen bleiben geschützt.',
        button(s.demoSelected?'Wegpacken':'TNT auswählen',()=>{
          if(!chooseDemo(s))return message('Nur nach dem Überfall und ausserhalb eines Fahrzeugs verfügbar.');
          close();done();
        },null,'gold'));
      if(a.file)add('file','Alte Feile',a.file,'Im Zellentrakt benutzbar.');
      if(s.inventory.pizzas)add('pizza','Pizza',s.inventory.pizzas,'Für die nächste Lieferung',button('Auftrag',()=>panel('missions')));
      if(s.inventory.parcels)add('parcel','Paket',s.inventory.parcels,'Für die nächste Lieferung',button('Auftrag',()=>panel('missions')));
      if(s.inventory.camera)add('camera','Imanis Kamera',1,'Zurück zu Imani',button('Auftrag',()=>panel('missions')));
      if(s.inventory.photos)add('photo','Fotos',s.inventory.photos,'Deine Aufnahmen',button('Ansehen',()=>panel('photos')));
      if(a.books.length)add('book','Bücher',a.books.length,'Deine Sammlung',button('Lesen',()=>panel('books')));
    }
    const rail=node('div',null,'pack-belt');
    const note=node('div',null,'pack-belt-note');
    const custom=!locked&&!heist&&!inOpening(s)&&s.film.scene!=='raid';
    let selected;
    const bindings=[];
    function paintPins() {
      if(!custom)return;
      const valid=canPin(selected.id);
      const fixed=s.belt.indexOf(selected.id);
      note.textContent=!valid?'Gegenstand auf einen Platz ziehen':fixed!==-1?
        selected.title+' · Platz '+(fixed+1):selected.title+' → ziehen oder tippen';
      for(const entry of items){
        const where=s.belt.indexOf(entry.id);
        if(where>=0)entry.slot.dataset.pin=String(where+1);
        else delete entry.slot.dataset.pin;
      }
      bindings.forEach((b,i)=>{
        const id=beltItem(s,i), title=equipment[id]||supplyNames[id];
        b.replaceChildren(node('b',String(i+1)),gearArt(id));
        b.setAttribute('aria-label','Platz '+(i+1)+' · '+title+(valid?' · '+selected.title+' zuweisen':''));
        b.title=s.belt[i]==='gear'?'Letzte Waffe':title;
        b.setAttribute('aria-pressed',String(i===fixed));
        b.disabled=!valid;
      });
    }
    function assign(index) {
      if(!custom||!pinItem(s,index,selected.id))return;
      paintPins();
      changed();
    }
    if(custom){
      note.setAttribute('role','status');
      rail.setAttribute('role','group');
      rail.setAttribute('aria-label','Schnellplätze');
      const head=node('div');
      head.append(node('strong','Schnellplätze'),note);
      rail.append(head);
      quickKeys.forEach((key,i)=>{
        const control=button('',()=>assign(i));
        control.className='pin-button';
        control.setAttribute('aria-keyshortcuts',String(i+1));
        control.dataset.slot=String(i+1);
        bindings.push(control);
        rail.append(control);
      });
      const reset=button('',()=>{resetBelt(s);paintPins();changed();});
      reset.textContent='↺';
      reset.className='pin-reset';
      reset.title='Standardbelegung';
      reset.setAttribute('aria-label','Schnellplätze zurücksetzen');
      rail.append(reset);
      box.addEventListener('keydown',event=>{
        if(event.repeat||event.altKey||event.ctrlKey||event.metaKey||!/^[1-4]$/.test(event.key))return;
        event.preventDefault();
        event.stopPropagation();
        assign(Number(event.key)-1);
      });
    }
    function choose(item) {
      selected=item;
      for(const other of items) {
        other.slot.setAttribute('aria-pressed',String(item===other));
        other.slot.tabIndex=item===other?0:-1;
      }
      // A touch immediately after using the arrow keys must also move the
      // keyboard focus. Tab then reaches the action for the selected item.
      if(grid.contains(document.activeElement))item.slot.focus({preventScroll:true});
      const desc=node('div');
      desc.append(node('strong',item.title+(item.amount>1?' × '+item.amount:'')),node('p',item.detail));
      inspect.replaceChildren(gearArt(item.id),desc);
      if(item.hold){
        const actions=node('div',null,'pack-actions');
        actions.append(item.action,item.hold);
        inspect.append(actions);
      } else if(item.action)inspect.append(item.action);
      paintPins();
    }
    for(const item of items) {
      const slot=button('',()=>choose(item));
      item.slot=slot;
      slot.className='pack-slot';
      slot.dataset.gear=item.id;
      slot.title=item.title;
      slot.setAttribute('aria-label',item.title+' · '+item.amount);
      slot.append(gearArt(item.id));
      if(item.amount>1)slot.append(node('span',item.amount));
      if(item.id===a.item && a.item!=='none')slot.classList.add('equipped');
      grid.append(slot);
    }
    const size=Math.max(12,Math.ceil(items.length/6)*6);
    for(let i=items.length;i<size;i++) {
      const empty=node('div',null,'pack-slot empty');
      empty.setAttribute('aria-hidden','true');
      grid.append(empty);
    }
    grid.addEventListener('keydown',e=>{
      const step=({ArrowLeft:-1,ArrowRight:1,ArrowUp:-6,ArrowDown:6})[e.key];
      if(!step)return;
      e.preventDefault();
      const index=items.findIndex(i=>i.slot===e.target);
      const next=items[index+step];
      if(next){next.slot.focus();choose(next);}
    });
    const preferred=heist?'pistol':requested || (a.item!=='none'?a.item:s.hotbarGear||'phone');
    choose(items.find(item=>item.id===preferred) || items[0]);
    box.append(heading,grid,inspect);
    if(custom)box.append(rail);
    body.append(box);
    if(custom)bindBeltDrag({box,items,buttons:bindings,canPin,choose,assign,art:gearArt});
    if(locked) {
      body.append(s.jail || s.unit==='cell'?line('Persönliche Sachen verwahrt','Deine Ausrüstung bekommst du bei der Entlassung wieder.'):
        line('Rucksack noch gesperrt',s.rating==='friendly'?'Hol bei Sofia eine Pizza ab oder erkunde die Stadt für 90 Sekunden.':
          s.film.scene==='promise'?'Nimm den Rucksack neben der Wohnungstür.':'Erst zum Küchentisch, dann zum Rucksack neben der Tür.'));
      return false;
    }
    if(heist) {
      body.append(caption(a.item==='pistol'?'Sprich mit Juri am Schalter.':'Rüste die Pistole aus. Sprich dann mit Juri am Schalter.'));
      return false;
    }
    body.append(caption('Essen '+full(a.food)+' · Wasser '+full(a.drink)+' · Leben '+full(s.health)));
    return true;
  }
  function market(category) {
    const night = s.unit === 'night';
    const stall=nearestStall(s);
    heading.textContent = night ? (stall?.name??'Nela')+' · Schwarzmarkt' : 'Zum Mitnehmen';
    let stock=goods.filter(g=>stocked(s,g.id));
    if(!stock.length){
      body.append(line('Der Stand ist geschlossen.','Vorräte gibt es am Kiosk oder im Café.'));
      return;
    }
    if(night){
      const shelves={
        Waffen:['sniper','compact','mg'], Munition:['ammo','fogRounds','pulseRounds'],
        Extras:['flare','grenade','pulse','tnt']
      };
      if(!Object.hasOwn(shelves,category))category=stall?.shelf??'Waffen';
      const nav=node('nav',null,'dealer-shelves');
      nav.setAttribute('aria-label','Sortiment');
      for(const [name,ids] of Object.entries(shelves)){
        const key=button(name,()=>panel('market',name));
        key.setAttribute('aria-pressed',String(category===name));
        key.prepend(gearArt(ids[0]));
        nav.append(key);
      }
      nav.append(node('b','$'+s.money));
      body.append(nav);
      stock=shelves[category].map(id=>stock.find(g=>g.id===id)).filter(Boolean);
    }else body.append(line('Guthaben · $'+s.money,'Vorräte sind im Rucksack verfügbar.'));
    if(shopDiscount(s))body.append(caption('Dein Ruf · '+shopDiscount(s)+' % Rabatt, auf ganze Dollar gerundet'));
    for (const g of stock) {
      const price=supplyPrice(s,g);
      const purchase = button('Kaufen · $' + price, () => {
        if(!purchase.isConnected||supplyPrice(s,g)!==price){panel('market',category);return;}
        if (!buySupply(s,g.id)) { message('Kauf nicht möglich.'); return; }
        if(firearm(g.id)){
          const slot=acquiredWeapon(s,g.id);
          s.events.push({type:'notification',text:g.name+' · '+(slot?'Schnellplatz '+slot:'Im Rucksack')});
        }
        if(night&&g.id==='sniper'&&s.profession?.role==='hitman'&&!s.profession.cleared.hitman&&startContract(s)){
          close();done();return;
        }
        if(s.moment?.shot?.id==='buy-'+g.id && s.moment.at===s.time){
          s.events.push({type:'notification',text:g.name+' · −$'+price+' · Im Rucksack'});
          close();done();return;
        }
        panel('market',category);
        changed(g.name + ' · Jetzt ' + s.life[g.id] + ' im Inventar');
      });
      purchase.disabled = s.money < price || s.life[g.id] + g.amount > 999 || !s.life.unlocked || firearm(g.id)&&!!s.life[g.id];
      const base=supplyBase(s,g);
      const detail=(base<g.fee?'Erster Auftrag · Nela zahlt $75 dazu':g.description)+savingLabel(base,price);
      const row=itemRow(line((g.amount>1?g.amount + ' × ':'')+g.name+(s.life[g.id]?' · '+s.life[g.id]+' dabei':''),detail,purchase),g.id);
      row.dataset.product=g.id;
      body.append(row);
    }
    if(night&&s.film.scene==='pay')body.append(caption(s.film.rentCancelled?'Miete ausgesetzt · $0':s.money>=180?'Miete $180 · $'+(s.money-180)+' übrig':'Miete · Dir fehlen $'+(180-s.money)));
    else if(night&&category==='Munition')body.append(caption('Spezialmunition · Im Rucksack wechseln. Wirkt im Freien.'));
    body.append(button('Zum Inventar',()=>panel('inventory'),'bag','gold'));
  }
  function stash() {
    if (!myRoom(s)) return close();
    body.append(line('Im Versteck · $' + s.life.deposits, 'Bargeld · $' + s.money + ' · Guthaben hier bleibt bei einer Festnahme sicher.'));
    for (const [name,n] of [['$25 deponieren',25],['Alles deponieren',s.money],['$25 abheben',-25],['Alles abheben',-s.life.deposits]]) {
      const cash = button(name, () => { if (transfer(s,n)) { panel('stash'); changed('Neuer Kontostand · $' + s.life.deposits); } });
      cash.disabled = !n || n > s.money || -n > s.life.deposits;
      body.append(cash);
    }
  }
  function police() {
    const rank=s.stars?pursuitLabel(s):'Keine Fahndung';
    const current=caseDetails(s);
    const vehicle=s.police.vehicleNote;
    body.append(node('div','▣   polizei.westkai / auskunft', 'web-address'),
      line(rank + ' · ' + wantedStars(s),
        'Ansehen ' + full(s.life.reputation)));
    if(s.stars && !s.police.released) {
      body.append(caption(s.stars>=5?'Sichtlinie zum Panzer unterbrechen, bevor der Scan endet.':
        s.stars===4?'Agentin Mira sucht dich. Versteck dich oder wechsle die Jacke.':
        'Ausser Sicht bleiben. Die Uhr zählt bis zum nächsten Sternabzug.'));
      if(masked(s))body.append(caption('Verkleidet · Abstand zur Streife halten.'));
      else if(!s.police.disguise&&s.rating==='brutal'&&s.film.scene==='free'&&!s.police.surrender)
        body.append(caption('Von hinten an eine Person herangehen, um die Jacke zu wechseln.'));
      if(vehicle?.until>s.time)body.append(line('Fahrzeug gemeldet',types[vehicle.ride].name+' · '+Math.ceil(vehicle.until-s.time)+' s'));
      if(current.eligible){
        const confirm=button('Mich stellen',()=>{
          if(!confirm.dataset.ready){
            confirm.dataset.ready='yes';
            confirm.textContent='Jetzt bestätigen';
          }else if(offerSurrender(s)){close();done();}
        },'shield');
        body.append(line(current.preview,'Du meldest deinen Standort und wartest bis zu 30 Sekunden. Weglaufen verschärft die Fahndung.',confirm));
      }else if(s.police.surrender)body.append(caption('Die Streife kommt. Warte am gemeldeten Ort.'));
    }
    body.append(section('Eingegangene Meldungen'),caption('Frühere Anzeigen bleiben nach Ende einer Fahndung im Archiv.'));
    if (!s.life.history.length) body.append(caption('Keine Anzeigen. Unsere Büropflanze bedankt sich für die Ruhe.'));
    for (const item of s.life.history.slice().reverse()) {
      const active=s.stars && !s.police.released && item.at>=(s.police.caseSince??s.time-120)-.05;
      body.append(line(item.who + ' · ' + item.reason,(active?'Aktuell':'Archiv')+' · Tag ' + item.day + ' · ' + clock(item.hour) + ' · Stufe ' + item.level));
    }
  }
  function discover() {
    const departures=railDepartures(s);
    const platform=transitAction(s);
    const boarding=['rail:wait','rail:on'].includes(platform?.id) && !platform.disabled && !inOpening(s);
    const away=p=>Math.hypot(s.x-p.x,s.z-p.z);
    const closest=platform?.pad||trainStops.reduce((a,b)=>away(a)<=away(b)?a:b);
    const selected=trainStops.find(p=>p.id===s.railExit);
    const local=departures.find(row=>row.stop===closest);
    const boardAction=boarding && chooseAction ? button(platform.id==='rail:wait'?'Zug rufen':'Einsteigen',()=>{
      close();
      chooseAction(platform.id);
    },'bus','gold') : !s.onTrain ? routeButton(closest,'Zum Bahnsteig') : undefined;
    const exitDetail=selected?'Automatischer Ausstieg · '+selected.title+(s.railAfter?' · Weiter zu '+s.railAfter.name:''):
      'Wähle unten einen Ausstieg oder verlange unterwegs den nächsten Halt.';
    if(s.onTrain)body.append(line(s.railApproach?'Inselbahn · Einfahrt':'Inselbahn · An Bord',exitDetail,
      selected?button('Ausstieg abwählen',()=>{chooseRailExit(s,null);changed();panel('discover');}):undefined));
    else body.append(line(closest.title,local.present?'Zug am Bahnsteig':
      'Zug in '+Math.ceil(local.arrival)+' s · Rufen spult die Wartezeit vor',boardAction));

    const hints={
      'rail-central':'Anschluss Stadtbus und Linie 8', 'rail-pass':'Wanderweg zum Schiefergrat und zur Kristallhöhle',
      'rail-forest':'Waldheim und Tannenwald', 'rail-copper':'Kupfermine und alter Bergweg',
      'rail-terminal':'Flugplatz und Flugübungen', 'rail-harbour':'Schnellfähre nach Lichtbrück',
      'rail-quay':'Am Viadukt über dem Westkai', 'rail-city':'Schule am Kai und Sofias Ecke',
      'rail-north':'Weiter zum Nordboulevard'
    };
    body.append(section('Abfahrten'));
    for(const {stop,present,departure} of departures){
      const active=selected===stop;
      const minute=(Math.floor(s.hour*60+1e-9)+Math.ceil(departure))%1440;
      const shown=[Math.floor(minute/60),minute%60].map(n=>String(n).padStart(2,'0')).join(':');
      const time=s.cab?'Führerstand':(present?'Am Gleis · Ab ':'Ab ')+shown;
      let control;
      if(!s.cab && (s.onTrain || stop!==closest)){
        control=button(active?'Gewählt':'Wählen',()=>{
          chooseRailExit(s,active?null:stop.id);
          changed();
          panel('discover');
        },null,active?'gold':'');
        control.setAttribute('aria-pressed',String(active));
        control.setAttribute('aria-label',(active?'Ausstieg gewählt':'Ausstieg wählen')+' · '+stop.title);
      }
      if(!s.onTrain && stop!==closest){
        const walk=routeButton(stop,'');
        walk.classList.add('rail-route');
        walk.setAttribute('aria-label','Zum Bahnsteig · '+stop.title);
        const actions=node('div',null,'match-tools');
        if(control)actions.append(control);
        actions.append(walk);
        control=actions;
      }
      const row=line(stop.title,time+' · '+hints[stop.id]+(s.life.finds[stop.id]?' · Stempel ✓':''),control);
      row.classList.add('rail-stop');
      body.append(row);
    }
    body.append(line('Anschlüsse','Westkai → Lichtbrück oder in die Stadt',button('Schnellfähre',()=>panel('voyage'),'anchor')),
      line('Nordbahnhof','Bus ab dem gelben H südlich des Bahnsteigs',button('Stadtbus',()=>panel('bus'),'bus')));
    const guide=button(s.railGuide?'Führung an':'Führung aus',()=>{
      s.railGuide=!s.railGuide;
      guide.setAttribute('aria-pressed',String(s.railGuide));
      guide.textContent=s.railGuide?'Führung an':'Führung aus';
      changed();
    });
    guide.setAttribute('aria-pressed',String(!!s.railGuide));
    body.append(line('Panoramafahrt','Bleib im Zug für eine Runde über die Insel. Unterwegs erzählt die Inselführung von sechs Orten.',guide));
    const count=villageStops.filter(p=>s.life.finds[p.id]).length;
    const stamps=section('Inselheft · '+count+' / '+villageStops.length);
    body.append(stamps,caption('Geh zu Fuss zum markierten Eingang. Öffne hier das Inselheft und stemple vor Ort für je $8.'));
    for(const p of [...villageStops].sort((a,b)=>away(a)-away(b))) {
      const row=line(p.name,s.life.finds[p.id]?'Gestempelt ✓':'Ortstempel',routeButton(p));
      if(!s.life.finds[p.id] && !s.interior && away(p)<=4) {
        const stamp=button('Stempeln',()=>{
          if(!villageStamp(s,p.id)) {message('Zu Fuss am Eingang und ohne Fahndung stempeln.');return;}
          row.replaceWith(line(p.name,'Gestempelt ✓',routeButton(p)));
          stamps.textContent='Inselheft · '+(count+1)+' / '+villageStops.length;
          changed(p.name+' · +$8');
        },'ticket','gold');
        row.lastChild.replaceWith(stamp);
        body.append(row);
      } else body.append(row);
    }
    body.append(section('Orte der Insel'));
    for (const [id,site] of Object.entries(sites)) {
      const b = buildingFor(site);
      body.append(line(b.name, {clinic:'Zimmer 307',bank:'Stadtbank',night:'Schwarzmarkt unter der Bahnbrücke · Nela am violetten Stand',museum:'Fünf Ausstellungsstücke',jail:'Besucherempfang'}[id],
        routeButton({...streetExit(site), id:site, name:b.name})));
    }
    body.append(section('Untergrund'));
    for (const p of portals) body.append(line(p.name, s.life.finds[p.id==='outfall'?'sewer':p.id] ? 'Erkundet ✓' : 'Entdecken',routeButton(p)));
  }
  let catalogueReturn;
  function sidegames(mode) {
    const near = nearbyGames(s);
    const localName=s.interior?.startsWith('b:licht:')?buildingFor(s.interior)?.name:null;
    const nameFor=g=>localName && near.includes(g)?localName:g.place;
    const { tried, wins, best, recent } = s.arcade;
    const cup=weeklyCup(s);
    const origin = (s.interior && streetExit(s.interior)) || s;
    const meters = g => near.includes(g) ? 0 : Math.round(Math.hypot(g.x-origin.x,g.z-origin.z));
    const normalize = text => text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim();
    const progress = key => sideGames.filter(g => key[g.id]).length;
    const previous = !mode && catalogueReturn;
    catalogueReturn = null;
    let filter = previous?.filter || (mode==='local' && near.length ? 'local' : 'all');
    const bar = node('div',null,'arcade-bar');
    const stats = node('div', null, 'arcade-stats');
    stats.append(node('strong',progress(tried)+' / '+sideGames.length+' probiert'),node('span',progress(wins)+' gewonnen'));
    const search = node('input');
    search.type = 'search';
    search.placeholder = 'Spiel oder Ort';
    search.setAttribute('aria-label','Spiel oder Ort suchen');
    search.value = previous?.query || '';
    const sort = node('select');
    sort.setAttribute('aria-label','Sortierung');
    for (const [key,label] of [['distance','Nächste zuerst'],['reward','Höchster Preis'],['best','Bester Rekord'],['recent','Zuletzt gespielt']]) {
      sort.append(new Option(label,key));
    }
    sort.value = previous?.order || 'distance';
    function dropdown(key,label) {
      const field=node('select');
      field.setAttribute('aria-label',label);
      field.append(new Option(label,''));
      for(const value of [...new Set(sideGames.map(g=>g[key]))].sort()) field.append(new Option(value,value));
      field.value=previous?.[key] || '';
      field.addEventListener('change',render);
      return field;
    }
    const district=dropdown('district','Alle Viertel'), category=dropdown('category','Alle Spielarten');
    const tournament=button('',()=>{
      filter=filter==='cup'?'all':'cup';
      search.value=district.value=category.value='';
      render();
    },'ticket','arcade-cup');
    tournament.append(node('strong','Wochenpokal '+cup.week+' · '+cup.medals.length+'/3'),
      node('span',cup.medals.length===3?'$'+weeklyPrize+' erhalten':'3 Siege vor Ort · +$'+weeklyPrize));
    const filters = node('div',null,'arcade-filters');
    const total = node('div',null,'arcade-count');
    total.setAttribute('role','status');
    const list = node('div',null,'arcade-list');
    const options = [
      ['all','Alle',()=>true],
      ['new','Neu · '+(sideGames.length-progress(tried)),g=>!tried[g.id]],
      ['local','Vor Ort',g=>near.includes(g)],
      ['open','Ohne Sieg',g=>!wins[g.id]]
    ];
    for (const [key,label] of options) {
      filters.append(button(label,()=>{ filter=key; render(); }));
    }
    function render() {
      const query = normalize(search.value);
      const include = filter==='cup' ? g=>cup.games.includes(g) : options.find(([key])=>key===filter)[2];
      const games = sideGames.filter(g=>include(g) && (!district.value || district.value===g.district) &&
        (!category.value || category.value===g.category) && normalize(g.title+' '+nameFor(g)+' '+g.description).includes(query));
      const rank=g=>recent.includes(g.id)?recent.indexOf(g.id):Infinity;
      games.sort((a,b)=> (sort.value==='reward' ? b.reward-a.reward : sort.value==='best' ? best[b.id]-best[a.id] :
        sort.value==='recent'?rank(a)-rank(b):0)
        || meters(a)-meters(b));
      const suggestion = sort.value==='distance' && games.find(g=>!tried[g.id]);
      options.forEach(([key],i)=>filters.children[i].setAttribute('aria-pressed',String(filter===key)));
      tournament.setAttribute('aria-pressed',String(filter==='cup'));
      total.textContent = games.length+(games.length===1?' Spiel':' Spiele')+' · Geld und Rekorde nur vor Ort';
      list.replaceChildren();
      if (!games.length) {
        const hint = filter==='local' && !near.length ? 'Hier gibt es kein Spiel. Wähle eine Route zum nächsten Spielort.' :
          filter==='new' && progress(tried)===sideGames.length ? 'Alle Spiele ausprobiert!' : 'Keine passenden Spiele.';
        list.append(caption(hint),button('Alle anzeigen',()=>{ filter='all'; search.value=district.value=category.value=''; sort.value='distance'; render(); }));
      }
      for (const g of games) {
        const here = near.includes(g);
        const play = button(here?'Spielen':'Üben',()=>{
          catalogueReturn = { filter, query:search.value, order:sort.value, scroll:body.scrollTop,
            district:district.value,category:category.value,id:g.id };
          panel('sideplay',g.id);
        },null,here?'gold':'');
        play.setAttribute('aria-description',g.title+' · '+(here?'Preis $'+g.reward:'Übung ohne Auszahlung'));
        const actions = node('div',null,'match-tools');
        actions.append(play);
        if (!here) {
          const route=routeButton({x:g.x,z:g.z,name:g.place,id:'match:'+g.id});
          route.setAttribute('aria-description',g.title+' · '+g.place);
          actions.append(route);
        }
        const record = wins[g.id] ? wins[g.id]+'× gewonnen · Rekord '+best[g.id] :
          tried[g.id] ? 'Probiert' : g===suggestion ? 'Tipp · Nächstes neues Spiel' : 'Neu';
        const row = line(g.title, g.category+' · '+g.estimate+' · '+nameFor(g)+' · '+(here?'Vor Ort':meters(g)+' m'), actions);
        const badge=cup.games.includes(g) ? (cup.medals.includes(g.id)?' · Pokal ✓':' · Pokal') : '';
        row.firstChild.append(node('small',(here?'Sieg $':'Vor Ort $')+g.reward+' · '+record+badge));
        if (previous?.id===g.id) row.dataset.return='true';
        if (g===suggestion) row.classList.add('arcade-pick');
        list.append(row);
      }
      body.scrollTop=0;
    }
    search.addEventListener('input',render);
    sort.addEventListener('change',render);
    bar.append(stats,tournament,search,sort,district,category,filters,total);
    body.append(bar,list);
    render();
    if (previous) {
      body.scrollTop=previous.scroll;
      requestAnimationFrame(()=>{
        if (bar.isConnected && document.activeElement===heading)
          (list.querySelector('[data-return] button') || search).focus({preventScroll:true});
      });
    }
  }
  function sideplay(id) {
    const g = sideGames.find(g=>g.id===id);
    if (!g || s.unit==='cell' || inOpening(s)) { close(); return; }
    heading.textContent = g.title;
    const host = node('div',null,'match-host');
    body.append(host);
    const practice = !nearbyGames(s).includes(g);
    return mountSideGame(host,s,id,{practice,close,onStart() {
      if (s.arcade.recent[0]!==id) {
        s.arcade.tried[id] = true;
        s.arcade.recent=[id,...s.arcade.recent.filter(key=>key!==id)];
        changed();
      }
    },complete(result) {
      if (practice || !result.won || result.id!==id) return;
      const bonus=awardSideGame(s,result,practice);
      changed('+' + result.reward + ' $ · ' + s.arcade.wins[id] + '× gewonnen'+(bonus?' · Wochenpokal +$'+bonus:''));
      return bonus;
    }});
  }
  return {bag, market, stash, police, discover, sidegames, sideplay};
}
