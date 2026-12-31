import { films, showing, keepPlace, cuePlace, rewindPrint } from './screenings.mjs';
import { places, buildingFor } from './map.mjs';
import { activitySummary } from './activities.mjs';

const programme = {
  arcade: ['Paketwelle', 'Remy', 'Fang 6 von 10 Paketen. Tippe auf eine Spur oder nutze die Pfeiltasten. Rote Minen kosten einen Punkt.'],
  cinema: ['Mond über Kai 9', 'Taro', 'Ein Kurzfilm von Taro · 20 Sekunden'],
  gym: ['Sprungtraining', 'Jo', 'Spring ab, wenn der Schuh im hellen Feld steht. Schaffst du 3 von 5 Sprüngen?'],
  sports: ['Weitsprung', 'Jo', 'Spring am hellen Brett ab. Je näher an der Mitte, desto weiter. Ziel sind insgesamt 20 Meter in 5 Versuchen.'],
  cafe: ['Stammgäste', 'Imani', 'Merke dir die Bestellung der Runde. Serviere die Getränke in derselben Reihenfolge.'],
  restaurant: ['Abendservice', 'Imani', 'Merke dir die Bestellung am Fenstertisch. Serviere die Teller in derselben Reihenfolge.'],
};
const destinations = places.filter(p => Object.hasOwn(programme, p.id));

export function venueFor(state) {
  if (state.inCar || state.swimming || state.onRoof || state.climb || state.altitude > 2) return null;
  const id = state.interior ? buildingFor(state.interior)?.kind :
    destinations.find(p => Math.hypot(p.x - state.x, p.z - state.z) <= (p.id === 'sports' ? 15 : 9))?.id;
  return Object.hasOwn(programme,id) ? {id,label:id==='cinema'?'Film ansehen':programme[id][0]} : null;
}

export function createVenues(saved) {
  const count = n => Number.isSafeInteger(n) && n > 0 ? Math.min(999999, n) : 0;
  return Object.fromEntries(Object.keys(programme).map(id => [id, {
    wins: count(saved?.[id]?.wins), best: count(saved?.[id]?.best),
  }]));
}

const ink = '#090e22', navy = '#111933', cream = '#ffedc3', mango = '#ffc453', red = '#fc5d52';
const aqua = '#5ae6c6', deep = '#18577c', sea = '#218ba0', violet = '#65549c', pink = '#f38d87';
const palette = { '#': ink, n: navy, w: cream, y: mango, r: red, a: aqua, b: deep, p: pink };
const boat = [
  '       ##      ', '      #yr#     ', '    #######    ', '    #wa#aw#    ',
  '  ###wwwww#### ', ' #rrrrrrrrrr#  ', '  #pppppppp#   ', '   ########    ',
];
const parcel = [' ######## ', '#yyywwyyy#', '#yyywwyyy#', '##########', '#rrrwwrrr#', '#rrrwwrrr#', ' ######## '];
const mine = ['    ##    ',' # #### # ','  #rrrr#  ','##rwrrwr##',' #rrwwrr# ','##rwrrwr##','  #rrrr#  ',' # #### # ','    ##    '];

function painter(canvas) {
  const ctx = canvas.getContext('2d');
  function box(x, y, w, h, colour) {
    ctx.fillStyle = colour;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }
  function stamp(sprite, x, y, s = 1) {
    sprite.forEach((row, j) => {
      for (let i = 0; i < row.length; i++) {
        if (row[i] !== ' ') box(x + s*i, y + s*j, s, s, palette[row[i]]);
      }
    });
  }
  function disc(x, y, r, colour) {
    for (let i = -r; i <= r; i++) {
      const width = Math.round(Math.sqrt(r*r - i*i));
      box(x - width, y + i, 2*width + 1, 1, colour);
    }
  }
  function skyline(t, base, night) {
    [night ? navy : violet, night ? '#2d356d' : pink, night ? violet : mango].forEach((c,i) =>
      box(0, base * i/3, 208, base/3+1, c));
    for (let i = 0; i < 34; i++) {
      box(i*47%208, i*7%23, 1, 1, Math.sin(t*2+i) > .4 ? cream : pink);
    }
    for (let i = 0; i < 19; i++) {
      const h = 6 + (i*37%17), x = i*11;
      box(x, base-h, 12, h, navy);
      box(x+3, base-h-3, 4, 3, navy);
      for (let k = 0; k < h-3; k+=5) box(x+3+k%6, base-h+2+k, 2, 2, (k+i)%3 ? violet : mango);
    }
  }
  function water(t, y) {
    box(0,y,208,88-y,deep);
    for (let i=0; i<85; i++) {
      box((i*47 + t*13)%220-9, y+1+i*31%(87-y), 3+i%9, 1, i%6 ? sea : aqua);
    }
  }
  function film(t, encore) {
    const shot = Math.min(3, Math.floor(t/5)), u = t/5 - shot;
    const light = encore ? aqua : cream;
    skyline(t, 51, true);
    water(t,51);
    const x = [154-30*u, 124-24*u, 100+32*u, 132+35*u][shot];
    const y = [13+29*u*u, 42+19*Math.sin(u*Math.PI/2), 61-45*u*u, 16][shot];
    const bx = [15+78*u, 93+7*u, 100+32*u, 132+101*u][shot];
    for (let i=0; i<12; i++) {
      box(x-10+Math.sin(t*4+i)*5, 54+i*3, 22-i, 1, i%3 ? violet : light);
    }
    disc(x, y, 10, mango);
    disc(x-1, y-1, 9, light);
    disc(x+3, y-4, 2, mango);
    disc(x-4, y+2, 1, mango);
    if (shot >= 2) {
      for (let j=0; j<9; j++) {
        const life = (u*2+j/9)%1;
        box(x+(j-4)*life*9, y+life*19, 2, 2, light);
      }
    }
    stamp(boat, bx-15, 63+2*Math.sin(t*4), 2);
    box(0,66,44,6,ink);
    for (const p of [4,30]) box(p,62,5,26,ink);
    box(11,27,3,39,ink);
    box(8,24,10,6,ink);
    box(10,25,6,4,light);
    if (shot === 3) {
      for (let j=0; j<7; j++) {
        const h = Math.floor((u*35+j*13)%35);
        box(37+j*19,55-h,4,5,red);
        box(38+j*19,56-h,2,3,mango);
      }
    }
  }
  function race(t, lane, target, hazard, progress) {
    skyline(t, 21, true);
    water(t,21);
    for (let i=0; i<4; i++) {
      const x = 8+i*64;
      for (let k=0; k<6; k++) box(x,21+(k*13+t*23)%64,1,4,aqua);
    }
    const x = 40+lane*64;
    box(x-30,85,61,3,mango);
    stamp(parcel,30+target*64,22+48*progress,2);
    stamp(mine,30+hazard*64,20+48*progress,2);
    stamp(boat,x-15,66+Math.sin(t*7),2);
  }
  function jump(t, x, zone, width, flight, distance) {
    skyline(t,44,false);
    box(0,44,208,44,'#32715f');
    box(0,59,208,22,'#b0444a');
    box(0,60,208,1,cream);
    box(0,79,208,1,cream);
    box(zone-width,61,width*2+1,18,aqua);
    box(zone-1,61,3,18,cream);
    box(zone+24,61,95,18,mango);
    for(let i=0;i<8;i++) box(zone+24+i*10,75,1,4,ink);
    const px = x + flight*(24+distance*9), py = 68-98*flight*(1-flight);
    const step = flight ? 5 : Math.sin(t*20)*4;
    box(px-6,70,16,2,ink);
    box(px-4,py-16,9,11,ink);
    box(px-3,py-15,7,8,red);
    box(px-4,py-24,10,9,cream);
    box(px+3,py-21,2,2,ink);
    box(px-5,py-25,12,4,ink);
    box(px-6,py-24,8,2,mango);
    for(const sign of [-1,1]) {
      box(px-2+sign*step,py-6,4,6,navy);
      box(px-2+sign*step,py-1,6,3,cream);
      box(px-1-sign*step*1.5,py-13,3,6,mango);
    }
  }
  function table(t, items, drinks) {
    skyline(t,57,true);
    for (let x=0; x<208; x+=52) box(x,0,4,59,ink);
    box(0,54,208,34,'#854456');
    for (let y=54;y<88;y+=11) box(0,y,208,2,'#512849');
    items.forEach((item,i) => {
      const x = 104+(i-(items.length-1)/2)*38;
      box(x-14,69,29,3,ink);
      box(x-13,65,27,4,cream);
      if (item == null) return;
      const c = [red, aqua, mango][item];
      if (drinks) {
        box(x+7,50,8,11,c);
        box(x+8,52,5,6,ink);
        box(x-9,47,19,18,c);
        box(x-7,48,15,3,ink);
        box(x-6,53,2,9,cream);
        for (let j=0; j<6; j++) box(x+Math.sin(t*4+j)*2,44-j*2,3,2,cream);
      } else {
        disc(x,58,9,c);
        box(x-6,54,11,2,cream);
        box(x-4,60,6,2,cream);
      }
    });
  }
  return { film, race, jump, table };
}

const captions = [
  ['Über Kai 9 riss der Faden des Mondes.', 'Taro fing ihn mit dem letzten Boot auf.',
    'Ein kleiner Schubs, und er schwebte wieder.', 'Seitdem hängt an jedem Boot eine Ersatzlaterne.'],
  ['Nach der Premiere leuchtete der Mond meergrün.', 'Mina holte ihn für eine Nacht ins Strandkino.',
    'Beim Abspann wollte er zurück in den Himmel.', 'Die Laternen der ganzen Stadt begleiteten ihn.'],
];
const pick = n => Math.floor(Math.random()*n);

export function mountVenue(container, state, { complete, close, routeFilm }) {
  const venue = venueFor(state);
  if (!venue) return () => {};
  const { id } = venue;
  const [label]=programme[id];
  const [, speaker, instructions] = programme[id];
  const record = state.venues[id];
  const film = id === 'cinema', race = id === 'arcade', jump = id === 'gym' || id === 'sports';
  const drinks = id === 'cafe';
  const names = drinks ? ['Himbeere','Minze','Mango'] : ['Tomate','Salat','Mais'];
  const encore = film && state.activities.chapter === activitySummary(state).totalChapters;
  const root = document.createElement('section');
  root.className = 'venue-stage';
  container.replaceChildren(root);
  function add(tag, cls, text, parent = root) {
    const node = document.createElement(tag);
    node.className = 'venue-' + cls;
    if (text) node.textContent = text;
    parent.append(node);
    return node;
  }
  const header = add('div','head');
  const title=add('strong','title',film?'Heute im Lichtspielhaus':label,header);
  const score = add('span','score',film ? record.wins + '× gesehen' : 'Rekord ' + record.best, header);
  function updateScore(text) {
    if (score.textContent !== text) score.textContent = text;
  }
  const canvas = add('canvas','scene');
  canvas.width = 208;
  canvas.height = 88;
  canvas.setAttribute('aria-hidden','true');
  const draw = painter(canvas);
  const status = add('p','status',instructions);
  status.setAttribute('role','status');
  const controls = add('div','controls');
  const quit = add('button','quit','Verlassen');
  quit.type = 'button';
  let frame, previous, running = false, disposed = false, buttons = [];
  let projection;
  function releaseFilm(){
    if(!projection)return;
    keepPlace(state.city,showing(state.city),projection);
    projection.onerror=projection.onended=projection.onseeked=projection.ontimeupdate=projection.onloadedmetadata=null;
    projection.pause();
    projection.removeAttribute('src');
  }
  let t, round, elapsed, points, lane, target, hazard, zone, width, flight, takeoff, metres, order, served;
  function dispose() {
    if (disposed) return;
    disposed = true;
    releaseFilm();
    cancelAnimationFrame(frame);
    root.removeEventListener('keydown', key);
    root.remove();
  }
  quit.onclick = () => {
    if (!disposed) {
      dispose();
      close();
    }
  };

  function actions(labels, onPress) {
    controls.replaceChildren();
    buttons = labels.map((name,i) => {
      const b = add('button','action',name,controls);
      b.type = 'button';
      b.onclick = () => { if (!disposed && b.parentNode === controls) onPress(i); };
      return b;
    });
    buttons[0].focus({ preventScroll: true });
  }
  function key(e) {
    if (e.altKey || e.metaKey || e.ctrlKey || e.target === quit) return;
    const idx = Number(e.key) - 1;
    const move = race && running && ['ArrowLeft','ArrowRight'].includes(e.key);
    if (move || buttons[idx] || (jump && running && e.code === 'Space')) {
      e.preventDefault();
      e.stopPropagation();
      if (!e.repeat) {
        if (move) steer(Math.max(0,Math.min(2,lane+(e.key === 'ArrowLeft' ? -1 : 1))));
        else (buttons[idx] || buttons[0]).click();
      }
    }
  }
  root.addEventListener('keydown',key);

  function finish(won, result) {
    running = false;
    cancelAnimationFrame(frame);
    if (!won) {
      status.textContent = result;
      actions(['Noch einmal'], start);
      return;
    }
    const cash = film ? 0 : race ? 4 + points : jump ? 7 : order.length;
    const bonus = film ? Math.min(4,Math.max(0,100-state.health)) : 0;
    state.money += cash;
    state.health += bonus;
    record.wins = Math.min(999999,record.wins + 1);
    record.best = Math.max(record.best,points);
    const prize = cash ? ' · +$'+cash : bonus ? ' · +'+bonus+' Leben' : '';
    dispose();
    complete({ text: result + prize, speaker });
  }
  function nextRound() {
    elapsed = 0;
    if (race) {
      target = pick(3);
      hazard = (target+1+pick(2))%3;
    } else if (jump) {
      zone = 79 + pick(23);
      width = (id === 'gym' ? 24 : 20) - round;
      flight = -1;
      metres = 0;
    }
  }
  function steer(index) {
    lane = index;
    buttons.forEach((b,i) => b.setAttribute('aria-pressed',String(i === lane)));
  }
  function runX() { return 10+elapsed*(58+round*7); }
  function launch() {
    if (flight >= 0) return;
    takeoff = runX();
    const error = Math.abs(takeoff-zone);
    metres = error > width ? 0 : 3 + Math.round(4*(1-error/width));
    flight = 0;
    status.textContent = metres ? metres+' m · Landung!' : takeoff < zone ? 'Zu früh abgesprungen.' : 'Brett verpasst.';
  }
  function serve(i) {
    if (i !== order[served]) {
      draw.table(t,order,drinks);
      finish(false,'Als Nächstes war '+names[order[served]]+' bestellt.');
      return;
    }
    served++;
    draw.table(t,order.map((v,k) => k < served ? v : null),drinks);
    status.textContent = 'Serviert · '+order.slice(0,served).map(v=>names[v]).join(' / ');
    if (served === order.length) {
      points = served;
      finish(true, drinks ? 'Genau richtig! Mina lädt dich zum nächsten Kaffeeklatsch ein.' : 'Alle Teller am richtigen Platz. Das Trinkgeld gehört dir.');
    }
  }
  function start() {
    t = round = points = served = 0;
    previous = undefined;
    running = true;
    lane = 1;
    nextRound();
    if (film) {
      title.textContent=encore?'Strandkino · Zugabe':label;
      actions(['Pause'], () => {
        running = !running;
        buttons[0].textContent = running ? 'Pause' : 'Weiter';
        previous = undefined;
        if (running) frame = requestAnimationFrame(tick);
        else cancelAnimationFrame(frame);
      });
    } else if (race) {
      actions(['Links','Mitte','Rechts'], steer);
      steer(lane);
      status.textContent = 'Gelbe Pakete einsammeln, roten Minen ausweichen.';
    } else if (jump) {
      actions(['Springen'],launch);
      status.textContent = instructions;
    } else {
      order = Array.from({length: Math.min(5,3+record.wins)}, () => pick(3));
      status.textContent = 'Von links nach rechts · '+order.map(i=>names[i]).join(' / ');
      actions(['Bestellung gemerkt'], () => {
        running = false;
        cancelAnimationFrame(frame);
        status.textContent = 'Welche Reihenfolge war es?';
        draw.table(t,order.map(()=>null),drinks);
        actions(names,serve);
      });
    }
    tick(performance.now());
  }
  function tick(now) {
    if (!running || disposed) return;
    const dt = Math.min(.1,Math.max(0,(now-(previous ?? now))/1000));
    previous = now;
    elapsed += dt;
    t += dt;
    if (film) {
      draw.film(Math.min(t,20),encore);
      const caption = captions[Number(encore)][Math.min(3,Math.floor(t/5))];
      if (status.textContent !== caption) status.textContent = caption;
      updateScore(Math.min(20,Math.floor(t))+' / 20 s');
      if (t >= 20) return finish(true,encore ? 'Mina hat die Zugabe für dich gedreht.' : 'Danke fürs Zuschauen. Bis zur nächsten Vorstellung!');
    } else if (race) {
      const progress = elapsed/(1.7-.085*round);
      draw.race(t,lane,target,hazard,progress);
      if (progress >= 1) {
        points = Math.max(0,points+(lane === target ? 1 : lane === hazard ? -1 : 0));
        status.textContent = lane === target ? 'Paket an Bord!' : lane === hazard ? 'Mine erwischt!' : 'Knapp vorbei.';
        if (++round >= 10) return finish(points >= 6, points+' von 10 Punkten · '+(points >= 6 ? 'Der Kai ist versorgt!' : 'Ziel sind 6 Punkte.'));
        nextRound();
      }
      updateScore((round+1)+'/10 · '+points+' Pkt.');
    } else if (jump) {
      if (flight < 0 && runX() > zone+width) launch();
      draw.jump(t,flight < 0 ? runX() : takeoff,zone,width,Math.min(1,Math.max(0,flight)),metres);
      if (flight >= 0 && (flight += dt*1.5) >= 1.3) {
        points += id === 'gym' ? Number(metres > 0) : metres;
        if (++round >= 5) return finish(points >= (id === 'gym' ? 3 : 20), points+(id === 'gym' ? ' von 5 Sprüngen geschafft.' : ' m in fünf Versuchen.'));
        nextRound();
      }
      updateScore((round+1)+'/5 · '+points+(id === 'gym' ? ' Treffer' : ' m'));
    } else draw.table(t,order,drinks);
    frame = requestAnimationFrame(tick);
  }

  if (film) draw.film(0,encore);
  else if (race) draw.race(0,1,0,2,.25);
  else if (jump) draw.jump(0,53,100,20,0,0);
  else draw.table(0,[0,1,2],drinks);
  if(!film)actions(['Start'],start);
  else {
    function programmeList(){
      if(disposed)return;
      if(projection){
        releaseFilm();
        projection.replaceWith(canvas);
        projection=null;
        root.classList.remove('projecting');
      }
      title.textContent='Heute im Lichtspielhaus';
      score.textContent=record.wins+'× gesehen';
      status.textContent=encore?'Als Zugabe · Minas Strandkino':'Im Vorprogramm · '+label;
      actions([...films.map(f=>f.button),'Vorfilm · 0:20'],i=>films[i]?screenFilm(films[i]):start());
      buttons[films.indexOf(showing(state.city))].setAttribute('aria-current','true');
    }
    function screenFilm(f){
      if(disposed)return;
      if(state.city){
        state.city.cinemaFilm=f.id;
        state.city.screened=true;
      }
      const video=projection=document.createElement('video');
      root.classList.add('projecting');
      video.controls=video.playsInline=true;
      video.className='cinema-film';
      video.setAttribute('aria-label',f.title);
      video.src='./assets/'+f.file;
      routeFilm?.(video);
      canvas.replaceWith(video);
      title.textContent=f.title;
      status.textContent=f.credit+(f.license?' · Bild und Ton komprimiert':'');
      score.textContent=f.display;
      actions(['Programm','Von Anfang'],index=>{
        if(index===0)return programmeList();
        if(video!==projection||disposed)return;
        rewindPrint(state.city,f,video);
        video.play()?.catch(()=>{if(!disposed)score.textContent='▶ zum Abspielen';});
      });
      if(f.license){
        const credit=add('a','credit','Lizenz',controls);
        credit.href='https://creativecommons.org/licenses/'+f.license+'/';
        const source=add('a','credit','Original',controls);
        source.href=f.source;
        for(const link of [credit,source]){
          link.target='_blank';
          link.rel='noopener';
        }
      }
      video.onloadedmetadata=()=>{
        if(video!==projection||disposed)return;
        cuePlace(state.city,f,video);
        video.onseeked=video.ontimeupdate=()=>keepPlace(state.city,f,video);
      };
      video.onended=()=>{
        if(disposed)return;
        if(state.city)state.city[f.bookmark]=0;
        points=0;
        finish(true,'Der Abspann läuft. Bis zur nächsten Vorstellung!');
      };
      video.onerror=()=>{
        if(disposed)return;
        status.textContent='Dieses Video lässt sich gerade nicht laden. Im Programm läuft auch ein Vorfilm.';
        actions(['Programm','Vorfilm'],i=>{programmeList();if(i===1)start();});
      };
      video.play().catch(()=>{if(!disposed&&video===projection)score.textContent='▶ zum Abspielen';});
    }
    if(state.interior&&!state.seat?.number)screenFilm(showing(state.city));
    else programmeList();
  }
  return dispose;
}
