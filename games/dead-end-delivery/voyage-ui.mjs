import { visibleVoyages, voyageProgress, acceptVoyage, cancelVoyage, voyageBlock, currentVoyage, voyageGoal, usesHarness } from './voyage.mjs';
import { travelBlock, boardCrossing, nearPlatform, crossingRideTime } from './crossing.mjs';
import { flightCourses, selectCourse, flightRestriction, selectedCourse, flightGoal } from './skyway.mjs';
import { parkSites, suitNames, rankByWins, nextRank, festivalSite, festivalPay, festivalGoal, joinFestival } from './parks.mjs';
import { gardenPanel } from './gardens.mjs';
import { transportStops, tramStops, tramDistance, cableStops, ferryStops, waterStops, nearWater, isAcross, separation, railChoice } from './licht-routes.mjs';

function travel(ctx,mode,id,shuttle=false){
  const {state:s,done,close,message}=ctx;
  if(!boardCrossing(s,mode,id,shuttle))return message(travelBlock(s)||'Geh näher an den Einstieg.');
  close();
  done();
}
const nearest=(s,points)=>points.reduce((a,b)=>separation(s,a)<separation(s,b)?a:b);
function tramBoard(ctx){
  const {state:s,body,button,node,caption,routeButton}=ctx;
  const here=nearPlatform(s),goal=s.journal.waypoint||flightGoal(s)||voyageGoal(s)||ctx.objective?.();
  const suggested=goal&&railChoice(s,goal);
  body.append(caption(here?'Du bist am Halt '+here.name+'. Die Hochbahn fährt auf Abruf in beide Richtungen.':
    'Geh zum nächsten Aufzug mit dem L. Du kannst an allen neun Stationen einsteigen.'));
  const list=node('div',null,'station-list');
  if(suggested){
    body.append(node('strong',suggested.from.name+'  →  '+suggested.to.name));
    if(here===suggested.from)body.append(button('Fahren · '+suggested.to.name,()=>travel(ctx,'tram',suggested.to.id),'bus','gold'));
    else body.append(caption('Folge der goldenen Linie zum Einstieg. Deine Route bleibt nach dem Aussteigen aktiv.'));
  }
  for(const p of tramStops){
    const hereNow=here===p,recommended=suggested?suggested.to===p:goal&&isAcross(goal)&&(goal.id===p.id||nearest(goal,tramStops)===p);
    const row=node('div',null,'station-row'+(hereNow?' station-current':'')+(recommended?' station-goal':''));
    const label=node('div');
    const direction=here && Math.sign(tramDistance(here,p));
    const next=direction && tramStops[(here.number-1+direction+tramStops.length)%tramStops.length];
    const when=!here?Math.round(separation(s,p))+' m':hereNow?'':
      Math.ceil(crossingRideTime('tram',here,p))+' s · '+(next===p?'nächster Halt':'über '+next.name);
    const visit=s.voyage.visited.includes(p.id)?' · ✓':'';
    label.append(node('strong',p.name),node('small',(hereNow?'Standort':when+(recommended?' · Ausstieg':p===suggested?.from?' · Einstieg':''))+visit));
    row.append(node('b',String(p.number)),label);
    if(!hereNow)row.append(here?button('Fahren',()=>travel(ctx,'tram',p.id),null,recommended?'gold':''):routeButton(p));
    list.append(row);
  }
  body.append(list);
}
export function voyagePanel(ctx,tab='start'){
  const {state:s,heading,node,button,body,section,line,caption,message,routeButton,panel,changed,close,done}=ctx;
  const v=s.voyage,m=currentVoyage(s),goal=voyageGoal(s),across=isAcross(s),near=nearPlatform(s);
  const dock=!s.interior&&nearWater(s);
  if(tab==='water'){
    heading.textContent='Wasserbus';
    const points=waterStops.filter(p=>p!==dock);
    const target=s.journal.waypoint||goal;
    const chosen=target&&nearest(target,points);
    const rank=p=>p===chosen?-1:dock?crossingRideTime('water',dock,p):separation(s,p);
    body.append(caption(dock?'Am Anleger '+dock.name.split(' · ')[1]+' · Alle Fahrten sind kostenlos.':'Geh zum türkis markierten W am Ufer. Die acht Anleger verbinden beide Querkanäle und den Hauptkanal.'));
    for(const p of points.sort((a,b)=>rank(a)-rank(b))){
      const stop=p.name.split(' · ')[1];
      const label=dock?Math.ceil(crossingRideTime('water',dock,p))+' s Fahrt':Math.round(separation(s,p))+' m zum Anleger';
      const action=dock?button('Nach '+stop,()=>travel(ctx,'water',p.id),'anchor',chosen===p?'gold':''):routeButton(p);
      body.append(line(stop,(chosen===p?'Nahe am Ziel · ':'')+label+(v.visited.includes(p.id)?' · ✓':''),action));
    }
    return;
  }
  if(tab==='rail'){
    heading.textContent='Hochbahn L';
    tramBoard(ctx);
    return;
  }
  const go=t=>panel('voyage',t);
  if(tab==='hero'&&!v.foundCase)tab='start';
  const progress=voyageProgress(s);
  const banner=node('div',null,'voyage-banner');
  banner.append(node('small',across?'LICHTBRÜCK  /  WESTINSEL':'NÄCHSTER HALT  /  WESTINSEL'),
    node('strong','Lichtbrück'),node('span',progress.done+' von '+progress.total+' Einsätzen · '+v.visited.length+'/'+transportStops.length+' Halte besucht'));
  body.append(banner);
  const tabs=node('div',null,'voyage-tabs');
  for(const [key,text] of [['start','Reisen'],['jobs','Einsätze'],['hero','Komet'],['parks','Parkliga'],['gardens','Gärten']]){
    if(key==='hero'&&!v.foundCase)continue;
    const b=button(text,()=>go(key));
    b.setAttribute('aria-pressed',String(tab===key));
    tabs.append(b);
  }
  body.append(tabs);
  if(tab==='gardens')return gardenPanel(ctx);
  const book=v.league, cleared=Object.keys(book.best).length,rank=rankByWins(cleared);
  if(tab==='parks'){
    const fair=s.gardens.festival,host=festivalSite(s),next=festivalGoal(s);
    const finished=fair?.done===3&&fair.day>=s.day;
    const join=button('Mitfeiern',()=>{
      if(joinFestival(s)){changed('Lichterfest · '+host.park);close();}
    },'flag','gold');
    body.append(line('Lichterfest · '+host.park,finished?'Geschafft · +$'+festivalPay+' · Morgen gibt es ein neues Fest.':
      next?next.progress+' · '+next.label+' · $'+festivalPay:
      'Ernte am Beet mit den Lampions und gewinne bei „'+host.name+'“. Reihenfolge frei · $'+festivalPay,
      finished?null:next?button('Fest zeigen',()=>panel('map',next),'map'):join));
    if(next)body.append(line(fair.done===1?'Ernte ✓':fair.done===2?'Parkspiel ✓':'Beides noch offen',
      'Du kannst auch morgen hier weitermachen.',button(fair.follow?'Route aus':'Route ein',()=>{
        fair.follow=!fair.follow;
        if(fair.follow)s.journal.waypoint=null;
        changed();go('parks');
      })));
    body.append(section('Parkliga · '+cleared+' von '+parkSites.length));
    body.append(caption('Laufe zum Schild im Park und starte die Runde. Beim Weggehen endet sie. Nur deine Bestzeiten zählen. Für eine Wiederholung gibt es 60 % des Preisgelds.'));
    if(rank<4)body.append(line(v.foundCase?'Nächste Farbe · '+suitNames[rank+1]:'Nächste Prämie',(nextRank[rank]-cleared)+' weitere Siege in verschiedenen Parks · $'+((rank+1)*50)+' Bonus'));
    else body.append(line('Alle Abzeichen gesammelt',v.foundCase?'Deine vier Farben sind unter Komet verfügbar.':'Versuche, deine Bestzeiten zu unterbieten.'));
    const local=[...parkSites].sort((a,b)=>Number(!!book.best[a.id])-Number(!!book.best[b.id])||separation(s,a)-separation(s,b));
    for(const p of local){
      const best=book.best[p.id],row=node('details',null,'voyage-job'),head=node('summary');
      head.append(node('span',(best?'✓  ':'')+p.name),node('b',best?best.toFixed(2)+' s':'$'+p.fee));
      row.append(head,node('p',p.hint),caption(p.park+' · '+Math.round(separation(p,s))+' m · '+p.limit+' s Zeit'),routeButton(p,'Zum Spiel'));
      body.append(row);
    }
    return;
  }
  const course=selectedCourse(s);
  if(course){
    const card=node('div',null,'voyage-active');
    card.append(node('small','FLUGKURS  /  '+course.name),node('strong',course.start.name),
      node('span',s.swing?.course?'Steuere mit dem Stick durch die Ringe.':flightGoal(s).label+' · '+Math.round(separation(s,course.start))+' m'));
    const actions=node('div',null,'voyage-group');
    if(!s.swing){
      actions.append(button('Ziel zeigen',()=>panel('map',flightGoal(s)),'map'));
      actions.append(button('Kurs beenden',()=>{v.slalom.selected='';changed();go('hero');}));
    }
    actions.append(button('Weiter',close,'next'));
    card.append(actions);
    body.append(card);
  }
  if(m){
    const card=node('div',null,'voyage-active');
    card.append(node('small','AKTIV  /  '+m.name),node('strong',goal.progress+' · '+goal.label),
      node('span',goal.name+' · '+Math.round(separation(s,goal))+' m'));
    const actions=node('div',null,'voyage-group');
    actions.append(button('Ziel zeigen',()=>panel('map',goal),'map'));
    if(tab==='jobs'){
      const cancel=button('Abbrechen',()=>{
        const yes=button('Einsatz beenden',()=>{cancelVoyage(s);changed();go('jobs');});
        cancel.replaceWith(yes);
      });
      actions.append(cancel);
    }else actions.append(button('Weiter',close,'next'));
    card.append(actions);
    body.append(card);
  }
  if(tab==='hero'){
    body.append(section('Höhenrettung Komet'));
    body.append(line(v.wear?'Gurt angelegt':'Gurt im Rucksack',v.flights+' Flüge · '+v.bestHeight+' m Rekordhöhe · '+v.rescues+' gerettet',
      button(v.wear?'Ablegen':'Anlegen',()=>{
        if(s.swing)return message('Lande zuerst.');
        if(course)return message('Beende zuerst den Flugkurs.');
        if(usesHarness(m))return message('Du brauchst den Gurt für deinen Einsatz.');
        v.wear=!v.wear;
        changed();go('hero');
      })));
    const suits=node('div',null,'voyage-group pilot-suits');
    const swatches=['#4db4a2','#aeeafa','#e7914f','#bca1f7','#8bffc0'];
    for(let i=0;i<=rank;i++){
      const swatch=button(suitNames[i],()=>{
        book.suit=i;changed('Anzug · '+suitNames[i]);go('hero');
      });
      swatch.style.setProperty('--swatch',swatches[i]);
      swatch.setAttribute('aria-pressed',String(book.suit===i));
      suits.append(swatch);
    }
    body.append(suits);
    if(rank<4)body.append(caption('Gewinne in '+nextRank[rank]+' verschiedenen Parks für die Farbe '+suitNames[rank+1]+'.'));
    body.append(section('Flugschule · '+Object.keys(v.slalom.medals).length+' / '+flightCourses.length));
    body.append(line('Durch die Ringe','Links und rechts lenken, vorwärts beschleunigen, zurück bremsen. Die Höhe regelt der Gurt. Für Gold brauchst du alle Ringe und die Zielzeit.'));
    for(const c of flightCourses){
      const repeat=v.slalom.starts.includes(c.id),medal=v.slalom.medals[c.id],best=v.slalom.best[c.id];
      const action=button(repeat?'Zum Start':course===c?'Auf Karte':'Auswählen',()=>{
        if(course===c&&!repeat)return panel('map',flightGoal(s));
        if(!selectCourse(s,c.id,repeat))return message(flightRestriction(s)||'Lande zuerst.');
        close();done();
      },'next');
      const stat=(medal?['','Bronze','Silber','Gold'][medal]+' · '+best+' s · ':'')+c.level+' · '+c.start.name;
      body.append(line(c.name,stat+' · '+c.qualify+'/'+c.gates.length+' Ringe für $'+c.fee+' · Gold bis '+(c.distance/19.5).toFixed(2)+' s',action));
    }
    body.append(section('Steuerung'));
    for(const [title,desc] of [
      ['Haken · U','Schau zu einem Gebäude und tippe auf den goldenen Haken. Bis 128 m erreichst du das markierte Dach direkt. Bei weiter entfernten Rettungen sucht der Gurt ein Dach auf dem Weg.'],
      ['Schwingen · K halten','Halte die Taste mit dem Pendel. Das Seil strafft sich. Beim Loslassen nimmst du den Schwung mit. Ziele zur nächsten Fassade und halte erneut.'],
      ['Lösen · E','Löse das Seil während des Flugs. Lenke beim Segeln mit dem Stick oder A und D. Mit U kannst du dich wieder einhaken.'],
      ['Landung · O','Der Flügel bringt dich zurück zur Strasse. Ein nahes Ziel am Boden hat Vorrang. In der Luft bremst die Leertaste.'],
      ['Grünes Feld · E','Bei einer Funkprobe wartest du auf den grünen Bereich und drückst dann die Aktion.'],
      ['Magnetfeld · E und X','Bei Notrufen folgst du dem Rauch aufs Dach. Drücke die Zeichen von links nach rechts. Plus ist E, Minus ist X. Ein Fehler kostet eine Ladung.']
    ])body.append(line(title,desc));
    return;
  }
  if(tab==='jobs'){
    const voyages=visibleVoyages(s);
    for(const group of new Set(voyages.map(j=>j.group))){
      const missions=voyages.filter(j=>j.group===group);
      body.append(section(group+' · '+missions.filter(j=>v.complete.includes(j.id)).length+'/'+missions.length));
      for(const job of missions){
        const complete=v.complete.includes(job.id),fee=complete?Math.round(job.fee*.6):job.fee;
        const row=node('details',null,'voyage-job');
        const head=node('summary');
        head.append(node('span',(complete?'✓  ':'')+job.name),node('b',m===job?'Aktiv':'$'+fee));
        const lock=voyageBlock(s,job),stats=job.steps.length+' Schritte'+(job.limit?' · '+job.limit+' s ab dem ersten Ziel':'')+
          (v.records[job.id]?' · Rekord '+v.records[job.id].toFixed(1)+' s':'');
        row.append(head,node('p',job.intro),caption((isAcross(job.steps[0])?'Lichtbrück':'Westkai')+' · '+stats));
        if(lock)row.append(caption(m===job?'Folge der Markierung auf der Karte.':lock));
        else row.append(button(complete?'Wiederholen':'Einsatz starten',()=>{
          if(!acceptVoyage(s,job.id))return message(voyageBlock(s,job));
          close();done();
        },'flag','gold'));
        body.append(row);
      }
    }
    return;
  }
  const local=ferryStops[Number(across)],dest=across?'Westkai':'Lichtbrück';
  const pass=node('div',null,'voyage-ticket');
  pass.append(node('small','SCHNELLFÄHRE  /  GRATIS'),node('strong',(across?'Lichtbrück':'Westkai')+'   →   '+dest),
    node('p',Math.ceil(crossingRideTime('strait'))+' s über die Bucht. Abfahrt auf Abruf. Der Zubringer holt dich zu Fuss ab.'));
  const ferry=node('div',null,'voyage-group');
  const reason=travelBlock(s);
  const board=button('Nach '+dest,()=>travel(ctx,'strait',undefined,true),'anchor','gold');
  board.disabled=!!reason;
  ferry.append(board,routeButton(local,'Zum Anleger'));
  pass.append(ferry);
  if(reason)pass.append(caption(reason));
  body.append(pass);
  body.append(line('Hochbahn L',near?'Am Halt '+near.name:'Neun Halte vom Osttor bis zum Bergviertel',
    button(near?'Einsteigen':'Linienplan',()=>panel('railway'),'bus')));
  const cable=nearest(s,cableStops),atCable=separation(s,cable)<4.3;
  body.append(line('Wasserbus',dock?dock.name:'Acht Anleger und drei Kanäle · '+v.trips.water+' Fahrten',
    button(dock?'Einsteigen':'Anleger',()=>panel('waterbus'),'anchor')));
  body.append(line('Gipfelbahn',Math.ceil(crossingRideTime('cable'))+' s · Himmelsgrat auf 372 m Höhe',
    atCable?button(cable===cableStops[0]?'Bergfahrt':'Talfahrt',()=>travel(ctx,'cable')):routeButton(cableStops[0],'Zum Tal')));
  body.append(line('Höhenweg','Zu Fuss über sieben Stationen bis zum Gipfel',routeButton(cableStops[1],'Zum Gipfel')));
  body.append(line('Mountainbike','Vier Abfahrten auf dem Himmelsgrat · Zeiten und Startpunkte',
    button('Strecken',()=>panel('downhill'),'flag')));
  body.append(line('Lichterfest',festivalSite(s).park+' · Ernte und Parkspiel',button('Zum Fest',()=>go('parks'),'flag')));
  body.append(section('Dein Linienpass · '+v.visited.length+'/'+transportStops.length));
  body.append(line('Keine Endstation','Jeder Ausstieg zählt einmal. Sammle alle Halte und hol dir $210 im Stadtpass.',
    button('Stadtpass',()=>panel('passport'),'ticket')));
  for(const [name,stops,mode] of [['Schnellfähre',ferryStops,'strait'],['Hochbahn L',tramStops,'tram'],
      ['Wasserbus',waterStops,'water'],['Gipfelbahn',cableStops,'cable']]){
    const visited=p=>v.visited.includes(p.id);
    const count=stops.filter(visited).length;
    const row=node('details',null,'voyage-job'),head=node('summary');
    head.append(node('span',(count===stops.length?'✓ ':'')+name),node('b',count+'/'+stops.length));
    row.append(head);
    const here=stops.find(p=>separation(s,p)<(mode==='water'?3.6:mode==='tram'?3.8:4.3));
    for(const p of [...stops].sort((a,b)=>Number(visited(a))-Number(visited(b)))){
      const canBoard=here&&here!==p&&!reason;
      const action=canBoard?button('Einsteigen',()=>travel(ctx,mode,p.id),'bus'):here===p?null:routeButton(p);
      const detail=here===p?'Hier bist du':visited(p)?'✓ Besucht':'Ausstieg fehlt';
      row.append(line(p.name.replace('Wasserbus · ',''),detail,action));
    }
    body.append(row);
  }
}
