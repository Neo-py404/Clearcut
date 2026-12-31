import { places, buildingFor, civicSites, districtFor, districtNames, BLOCK } from './map.mjs';
import { localDistrict } from './outskirts.mjs';
import { islandPortals } from './island.mjs';
import { continuous, liveRound, liveStatus, paintLive, pressLive, tickLive } from './side-games-live.mjs';

const catalogue = [
  ['crane','Hochstapler','shipyard',27,'Stapel sechs Container. Was übersteht, fällt ins Wasser. Mindestens neun Pixel müssen aufliegen.'],
  ['sail','Bojenregatta','beach',26,'Halte die Richtungstasten, um durch mindestens sechs der acht Bojentore zu segeln. Das Boot hat Schwung.'],
  ['toss','Strandwurf','beach',16,'Stell den Winkel ein und wirf in das grüne Feld. Rückenwind trägt den Ball weiter. Du hast fünf Versuche.'],
  ['net','Zug am Haken','pond',20,'Halte zum Einholen, lass zum Lockern los. Halte die Spannung innerhalb von zwölf Sekunden sechs Sekunden im grünen Feld.'],
  ['sprint','Sprintduell','sports',18,'Wechsle links und rechts ab. Schaffst du 28 Schritte in zwölf Sekunden? Zwei gleiche Schritte werfen dich zurück.'],
  ['rally','Rückspiel','gym',24,'Halte links oder rechts, um den Schläger zu bewegen. Spiel den Ball sechsmal zurück, bevor drei Bälle verloren gehen.'],
  ['lander','Punktlandung','airport',32,'Lande auf dem H. Halte Schub zum Abbremsen. Beim Aufsetzen muss Sinken unter 32 und Seite unter 31 liegen.'],
  ['beat','Bühnenprobe','cinema',26,'Tippe auf das passende Instrument, sobald die Note die Linie kreuzt. Triff zehn Noten mit höchstens sechs Fehlern.'],
  ['rivet','Lose Nieten','construction',18,'Zieh zehn gelbe Nieten fest, bevor die Zeit abläuft. Ein Fehlgriff kostet einen Treffer.'],
  ['pairs','Archivpaare','museum',20,'Decke zwei gleiche Exponate auf. Du hast 16 Versuche für sechs Paare.'],
  ['mosaic','Fresko am Kai','museum',29,'Schiebe benachbarte Teile ins freie Feld. Sortiere von 1 bis 8 in Leserichtung. Die Lücke gehört nach rechts unten.'],
  ['change','Kassensturz','bank',16,'Zahle den geforderten Betrag genau aus. Jede Münze kannst du nur einmal einsetzen. Tippe erneut zum Zurücklegen.'],
  ['route','Sieben Brücken','courier',19,'Überquere jede Brücke einmal. Tippe vom goldenen Startpunkt zum nächsten verbundenen Punkt.'],
  ['neon','Neonreparatur','arcade',23,'Schalte alle neun Lampen ein. Jeder Schalter ändert auch die Lampen direkt darüber, darunter und daneben.'],
  ['warehouse','Enges Lager','harbor',22,'Schiebe die Kiste auf den Anker. Du kannst schieben, aber nicht ziehen. Wände sind dunkel.'],
  ['sorting','Rangierdienst','station',21,'Bring den Stapel auf Gleis 3. Tippe erst das Startgleis und dann das Ziel an. Grosse Teile dürfen nie auf kleinen liegen.'],
  ['ice','Eisgrotte','cave',20,'Rutsche bis zum Kristall. Erst eine Wand oder der Spielfeldrand hält dich an. Du musst genau auf dem Kristall stoppen.'],
  ['garden','Blütenplan','garden',25,'Pflanze Blumen nach den Zahlen am Rand. Jede Zahl steht für eine zusammenhängende Gruppe. Zwischen Gruppen bleibt eine Lücke.'],
  ['menu','Vier Gänge','restaurant',22,'Tippe auf die freien Plätze, bis in jeder Reihe und Spalte alle vier Zahlen genau einmal vorkommen.'],
  ['ink','Farbbad','flea-market',20,'Färbe die Fläche oben links um. Gleiche Nachbarfelder schliessen sich an. Fülle das ganze Tuch in zwölf Zügen.'],
  ['dig','Erzsuche','mine',19,'Finde die Ader in sechs Bohrungen. Die Zahl nennt die Entfernung in Feldern, waagrecht und senkrecht zusammen.'],
  ['shells','Muschelspiel','playground',16,'Nimm abwechselnd mit Nuri eine, zwei oder drei Muscheln. Wer die letzte nimmt, gewinnt.'],
  ['water','Pumpwerk','pond',22,'Miss die Zielmenge in einem der beiden Tanks ab. Beim Umfüllen fliesst das Wasser, bis der erste Tank leer oder der zweite voll ist.'],
  ['roofs','Dachkurier','arcade',24,'Hol alle vier Sterne. Springe wie ein Schachpferd zwei Dächer geradeaus und eins zur Seite. Die hellen Felder zeigen mögliche Sprünge.'],
  ['prism','Lichtregie','cinema',23,'Lenke das Licht vom Pfeil zum Stern. Tippe auf die Spiegel, um sie zu drehen. Der Strahl ist gelb markiert.']
];
const inside = { museum:civicSites.museum, bank:civicSites.bank, cave:'cave', mine:'mine',
  arcade:'b:-2:6:landmark', cinema:'b:-1:6:landmark', station:'b:1:6:landmark',
  restaurant:'b:0:6:landmark', gym:'b:1:-1:landmark', airport:'b:2:-6:landmark' };
const categories = {
  Timing:['crane','beat','net','rivet','lander'],
  Sport:['sprint','sail','rally','toss'],
  Logik:['pairs','menu','water','dig','shells','change','garden','neon'],
  Wege:['route','prism','sorting','ice','roofs','warehouse','mosaic','ink']
};
export const sideGames = catalogue.map(([id,title,venue,reward,description]) => {
  const b = buildingFor(civicSites[venue]);
  const site = [...places,...islandPortals].find(p=>p.id===venue) ?? { ...b.door, name:b.name };
  const district=localDistrict(site.x,site.z) || districtNames[districtFor(Math.floor(site.x/BLOCK),Math.floor(site.z/BLOCK))] || 'Westkai';
  const category=Object.keys(categories).find(key=>categories[key].includes(id));
  const estimate=['net','sprint','rivet'].includes(id)?'ca. 12 s':
    ['Timing','Sport'].includes(category)?'ca. 30 s':'ca. 1–3 Min.';
  return { id,title,description,venue,reward,place:site.name,x:site.x,z:site.z,district,category,estimate };
});
export function nearbyGames(state) {
  if (state.inCar || state.onTrain || state.swimming || state.climb || state.onRoof || state.altitude>2) return [];
  const local=state.interior?.startsWith('b:licht:')?buildingFor(state.interior)?.kind:null;
  const sisterVenue=['arcade','cinema','gym'].includes(local)?local:null;
  return sideGames.filter(g=>!(g.venue==='bank'&&state.film?.scene==='evade') &&
    (state.interior ? inside[g.venue]===state.interior || sisterVenue===g.venue :
    Math.hypot(state.x-g.x,state.z-g.z)<=(['sports','beach','playground'].includes(g.venue) ? 15 : 8)));
}
export function loadSideGames(saved) {
  const load=(name,max)=>Object.fromEntries(sideGames.map(({id})=>{
    const n=saved?.[name]?.[id];
    return [id,Number.isSafeInteger(n) ? Math.min(max,Math.max(0,n)) : 0];
  }));
  const wins=load('wins',999999), best=load('best',100);
  const tried=Object.fromEntries(sideGames.map(({id})=>[id, saved?.tried?.[id]===true || wins[id]>0 || best[id]>0]));
  const recent=Array.isArray(saved?.recent) ? [...new Set(saved.recent.filter(id=>Object.hasOwn(tried,id) && typeof id==='string'))] : [];
  const week=Number.isSafeInteger(saved?.week) && saved.week>0 ? saved.week : 0;
  const medals=Array.isArray(saved?.medals) ? weeklyGames(week).filter(g=>wins[g.id] && saved.medals.includes(g.id)).map(g=>g.id) : [];
  return { wins, best, tried, recent, week, medals };
}

export const weeklyPrize=60;
// Three different disciplines and venues, rotating with the city's calendar.
function weeklyGames(week) {
  if (!week) return [];
  const groups=Object.values(categories), games=[];
  for(let i=0;i<3;i++) {
    const pool=groups[(week-1+i)%groups.length];
    const start=(Math.floor((week-1)/groups.length)+(week-1)%groups.length)%pool.length;
    const game=[...pool.slice(start),...pool.slice(0,start)].map(id=>sideGames.find(g=>g.id===id))
      .find(g=>!games.some(other=>other.venue===g.venue));
    games.push(game);
  }
  return games;
}

export function weeklyCup(state) {
  const week=Math.ceil(state.day/7);
  const medals=state.arcade.week===week ? state.arcade.medals : [];
  return {week,games:weeklyGames(week),medals};
}

export function awardSideGame(state,result,practice) {
  if (practice || !result.won) return 0;
  const game=nearbyGames(state).find(g=>g.id===result.id);
  if (!game) return 0;
  const {id}=game, records=state.arcade;
  records.best[id]=Math.max(records.best[id],result.score);
  records.wins[id]++;
  const {week,games,medals}=weeklyCup(state);
  let bonus=0;
  if (games.includes(game) && !medals.includes(id)) {
    records.week=week;
    records.medals=[...medals,id];
    if(records.medals.length===games.length) bonus=weeklyPrize;
  }
  state.money+=game.reward+bonus;
  return bonus;
}

function randomSource(seed) {
  let n=seed>>>0;
  return ()=>((n=Math.imul(1664525,n)+1013904223>>>0)/4294967296);
}
const range=n=>Array.from({length:n},(_,i)=>i);
function shuffle(array,random) {
  for(let i=array.length-1;i>0;i--) {
    const j=Math.floor(random()*(i+1));
    [array[i],array[j]]=[array[j],array[i]];
  }
  return array;
}
const directions=['←','↑','↓','→'];
const symbols=['◆','●','▲','★','☀','♥'];
const colors=['mint','gold','rose','blue','plum','cream'];
const neighbours=(p,w)=>[p%w ? p-1 : -1,p-w,p+w,p%w===w-1 ? -1 : p+1]
  .map(i=>i<0 || i>=w*w ? -1 : i);
const count=a=>a.filter(Boolean).length;
const bridges=[[0,1],[1,2],[2,5],[5,4],[4,3],[3,0],[1,4]];
function finish(g,won,score) {
  g.done=true;
  g.won=won;
  g.score=Math.max(0,Math.min(100,Math.round(score)));
}
function toggle(lights,i) {
  for (const j of [i,...neighbours(i,3)]) if (j>=0) lights[j]=!lights[j];
}
function runs(line) {
  return line.map(v=>v?'1':'0').join('').split('0').filter(Boolean).map(s=>s.length).join(' ') || '0';
}
function clues(a) {
  const rows=range(4).map(i=>runs(a.slice(i*4,i*4+4)));
  const cols=range(4).map(i=>runs(range(4).map(j=>a[i+j*4])));
  return [...rows,...cols];
}
function slide(p,walls,dir) {
  let q=neighbours(p,5)[dir];
  while(q>=0 && !walls.includes(q)) { p=q; q=neighbours(p,5)[dir]; }
  return p;
}
function iceGoal(walls) {
  const queue=[0];
  for(const p of queue) for(let i=0;i<4;i++) {
    const q=slide(p,walls,i);
    if (!queue.includes(q)) queue.push(q);
  }
  return queue.at(-1);
}
function region(board) {
  const area=new Set([0]);
  for(const i of area) for(const j of neighbours(i,5)) if (board[j]===board[0]) area.add(j);
  return area;
}

const capacities=[3,5];
function knightStep(a,b) {
  return Math.abs(a%5-b%5)*Math.abs(Math.floor(a/5)-Math.floor(b/5))===2;
}
// Each column joins two distinct rows. Both mirrors can always be turned
// to enter horizontally, move to the next row and exit horizontally.
function prismRound(g,pick) {
  const source=pick(5), mirrors=Array(25).fill(0);
  let row=source;
  for(let x=1;x<=3;x++) {
    const next=(row+1+pick(4))%5;
    mirrors[row*5+x]=pick(2)?1:-1;
    mirrors[next*5+x]=pick(2)?1:-1;
    row=next;
  }
  const round={...g,source,goal:row,mirrors};
  if(beam(round).hit) mirrors[source*5+1]*=-1;
  return round;
}
function beam(g) {
  const lit=new Map();
  let x=0,y=g.source,dx=1,dy=0;
  for(let step=0;step<100 && x>=0 && x<5 && y>=0 && y<5;step++) {
    const i=y*5+x, turn=g.mirrors[i];
    lit.set(i,dx?'─':'│');
    if(turn) [dx,dy]=[dy*turn,dx*turn];
    x+=dx;
    y+=dy;
  }
  return {lit,hit:x===5 && y===g.goal};
}

export function createSideRound(id,seed=0) {
  if (!sideGames.some(game=>game.id===id)) return null;
  const random=randomSource(seed), pick=n=>Math.floor(random()*n);
  const live=liveRound(id,random);
  if (live) return { ...live,live:true };
  const g={ id,t:0,moves:0,score:0,done:false,random,note:'' };
  switch(id) {
    case 'rivet':
      return { ...g,position:pick(9),hits:0,until:1.5 };
    case 'pairs':
      return { ...g,deck:shuffle([...range(6),...range(6)],random),matched:new Set(),open:[],wait:0 };
    case 'mosaic': {
      const tiles=[1,2,3,4,5,6,7,8,0];
      let hole=8,prev=-1;
      for(let i=0;i<11;i++) {
        const choices=neighbours(hole,3).filter(q=>q>=0 && q!==prev);
        const q=choices[pick(choices.length)];
        [tiles[hole],tiles[q]]=[tiles[q],0];
        prev=hole;
        hole=q;
      }
      return { ...g,tiles,hole };
    }
    case 'change': {
      const coins=shuffle([1,2,2,5,5,10,10,20,50],random);
      const target=coins.slice(0,4).reduce((n,a)=>n+a,0);
      return { ...g,coins:shuffle(coins,random),selected:new Set(),total:0,target };
    }
    case 'route': return { ...g,node:pick(2) ? 1 : 4,used:new Set() };
    case 'neon': {
      const lights=Array(9).fill(true);
      for(const i of shuffle(range(9),random).slice(0,4+pick(3))) toggle(lights,i);
      return { ...g,lights };
    }
    case 'warehouse':
      return { ...g,position:10,box:11,goal:pick(2)?8:18,walls:[0,1,4,9,15,20,23,24] };
    case 'sorting': return { ...g,stacks:[[3,2,1],[],[]],from:-1 };
    case 'ice': {
      const walls=shuffle(range(23).map(i=>i+1).filter(i=>i!==1 && i!==5),random).slice(0,6);
      return { ...g,position:0,goal:iceGoal(walls),walls };
    }
    case 'garden': {
      const flower=shuffle(range(16),random).slice(0,7+pick(4));
      return { ...g,flowers:Array(16).fill(false),hints:clues(range(16).map(i=>flower.includes(i))) };
    }
    case 'menu': {
      const row=shuffle(range(4),random), col=shuffle(range(4),random);
      const fixed=shuffle(range(16),random).slice(0,8);
      return { ...g,fixed,menu:range(16).map(i=>fixed.includes(i)?1+(row[i>>2]+col[i%4])%4:0) };
    }
    case 'ink': return { ...g,dye:range(25).map(()=>pick(3)) };
    case 'dig': return { ...g,ore:pick(25),holes:new Map() };
    case 'shells': return { ...g,shells:13+4*pick(2),reply:0 };
    case 'water': return { ...g,tanks:[0,0],goal:[1,2,4][pick(3)] };
    case 'roofs': {
      const [roof,...stars]=shuffle(range(25),random).slice(0,5);
      return { ...g,roof,stars };
    }
    case 'prism': return prismRound(g,pick);
  }
}

function nextRivet(g) {
  g.position=(g.position+1+Math.floor(g.random()*8))%9;
  g.until=g.t+1.42-g.hits*.067;
}
export function tickSideRound(g,dt) {
  if (g.done) return;
  if (g.live) return tickLive(g,dt);
  g.t+=dt;
  if (g.id==='rivet') {
    if (g.t>=13) finish(g,false,g.hits*8);
    else if (g.t>=g.until) nextRivet(g);
  } else if (g.id==='pairs' && g.wait && g.t>=g.wait) {
    g.wait=0;
    g.open=[];
    if(g.moves>=16) finish(g,false,g.matched.size*5);
  }
}

export function playSideRound(g,i,pressed=true) {
  if (g.done || !Number.isInteger(i) || i<0) return;
  if (g.live) return pressLive(g,i,pressed);
  if (!pressed) return;
  g.note='';
  switch(g.id) {
    case 'water': {
      if(i>=6) break;
      const a=i%2,b=1-a,next=g.tanks.slice();
      if(i<2) next[a]=capacities[a];
      else if(i<4) {
        const amount=Math.min(next[a],capacities[b]-next[b]);
        next[a]-=amount;
        next[b]+=amount;
      } else next[a]=0;
      if(next[a]===g.tanks[a]) break;
      g.tanks=next;
      if(++g.moves>=12 || next.includes(g.goal)) finish(g,next.includes(g.goal),100-5*(g.moves-1));
      break;
    }
    case 'roofs':
      if(i>=25 || !knightStep(g.roof,i)) break;
      g.roof=i;
      g.stars=g.stars.filter(j=>j!==i);
      if(++g.moves>=16 || !g.stars.length) finish(g,!g.stars.length,100-4*(g.moves-4));
      break;
    case 'prism':
      if(!g.mirrors[i]) break;
      g.mirrors=g.mirrors.slice();
      g.mirrors[i]*=-1;
      if(beam(g).hit) finish(g,true,100-4*g.moves);
      else if(++g.moves>=12) finish(g,false,0);
      break;
    case 'rivet':
      if(i===g.position) {
        g.hits++;
        if(g.hits===10) finish(g,true,100-Math.max(0,g.t-5)*4);
        else nextRivet(g);
      } else g.hits=Math.max(0,g.hits-1);
      break;
    case 'pairs':
      if (i>=12 || g.wait || g.matched.has(i) || g.open.includes(i)) break;
      g.open.push(i);
      if (g.open.length===2) {
        g.moves++;
        if (g.deck[g.open[0]]===g.deck[i]) {
          for (const p of g.open) g.matched.add(p);
          g.open=[];
          if(g.matched.size===12) finish(g,true,100-(g.moves-6)*4);
          else if(g.moves>=16) finish(g,false,g.matched.size*5);
        } else g.wait=g.t+.72;
      }
      break;
    case 'mosaic':
      if (!neighbours(g.hole,3).includes(i)) break;
      g.tiles[g.hole]=g.tiles[i];
      g.tiles[i]=0;
      g.hole=i;
      g.moves++;
      if (g.tiles.every((n,j)=>n===(j+1)%9)) finish(g,true,100-Math.max(0,g.moves-11));
      else if(g.moves>=60) finish(g,false,20);
      break;
    case 'change':
      if(i>=g.coins.length) break;
      if (g.selected.delete(i)) g.total-=g.coins[i];
      else { g.selected.add(i); g.total+=g.coins[i]; }
      g.moves++;
      if(g.total===g.target) finish(g,true,100-Math.max(0,g.moves-4)*3);
      else if(g.total>g.target) g.note='Zu viel. Lege eine Münze zurück.';
      break;
    case 'route': {
      const edge=bridges.findIndex(pair=>pair.includes(g.node) && pair.includes(i));
      if (i===g.node || edge<0 || g.used.has(edge)) { g.note='Wähle eine unbenutzte Brücke.'; break; }
      g.used.add(edge);
      g.node=i;
      if (g.used.size===bridges.length) finish(g,true,100);
      else if (!bridges.some((p,j)=>p.includes(i) && !g.used.has(j))) finish(g,false,g.used.size*10);
      break;
    }
    case 'neon':
      if(i>=9) break;
      toggle(g.lights,i);
      g.moves++;
      if (g.lights.every(Boolean)) finish(g,true,100-4*Math.max(0,g.moves-5));
      else if (g.moves>=20) finish(g,false,count(g.lights)*6);
      break;
    case 'warehouse': {
      const next=neighbours(g.position,5)[i];
      if (next==null || next<0 || g.walls.includes(next)) break;
      if(next===g.box) {
        const after=neighbours(g.box,5)[i];
        if(after<0 || g.walls.includes(after)) break;
        g.box=after;
      }
      g.position=next;
      g.moves++;
      if(g.box===g.goal) finish(g,true,100-2*Math.max(0,g.moves-5));
      else if(g.moves>=35) finish(g,false,10);
      break;
    }
    case 'sorting': {
      if(i>2) break;
      if(g.from<0) { if(g.stacks[i].length) g.from=i; break; }
      if(g.from!==i) {
        const origin=g.stacks[g.from], dest=g.stacks[i];
        if (!dest.length || origin.at(-1)<dest.at(-1)) {
          dest.push(origin.pop());
          g.moves++;
        } else g.note='Lege nur kleinere Teile obenauf.';
      }
      g.from=-1;
      if(g.stacks[2].length===3) finish(g,true,100-4*(g.moves-7));
      else if(g.moves>=22) finish(g,false,20);
      break;
    }
    case 'ice':
      if(i>=4) break;
      g.position=slide(g.position,g.walls,i);
      g.moves++;
      if(g.position===g.goal) finish(g,true,100-3*Math.max(0,g.moves-5));
      else if(g.moves>=25) finish(g,false,20);
      break;
    case 'garden': {
      if(i>=16) break;
      g.flowers[i]=!g.flowers[i];
      g.moves++;
      if(clues(g.flowers).every((n,j)=>g.hints[j]===n)) finish(g,true,100-2*Math.max(0,g.moves-10));
      break;
    }
    case 'menu':
      if(i>=16 || g.fixed.includes(i)) break;
      g.menu[i]=g.menu[i]%4+1;
      g.moves++;
      if (g.menu.every(Boolean)) {
        const correct=range(4).every(j=>new Set(g.menu.slice(j*4,j*4+4)).size===4 &&
          new Set(range(4).map(k=>g.menu[j+4*k])).size===4);
        if(correct) finish(g,true,100-Math.max(0,g.moves-23));
        else g.note='In einer Reihe oder Spalte wiederholt sich eine Zahl.';
      }
      break;
    case 'ink':
      if(i>2 || i===g.dye[0]) break;
      for (const p of region(g.dye)) g.dye[p]=i;
      g.moves++;
      if (g.dye.every(n=>n===i)) finish(g,true,100-6*Math.max(0,g.moves-5));
      else if(g.moves>=12) finish(g,false,region(g.dye).size*2);
      break;
    case 'dig': {
      if(i>=25 || g.holes.has(i)) break;
      const d=Math.abs(i%5-g.ore%5)+Math.abs((i/5|0)-(g.ore/5|0));
      g.holes.set(i,d);
      if(d===0) finish(g,true,100-8*(g.holes.size-1));
      else if(g.holes.size>=6) finish(g,false,10);
      break;
    }
    case 'shells':
      if(i>2 || i+1>g.shells) break;
      g.shells-=i+1;
      if(!g.shells) { finish(g,true,100); break; }
      g.reply=g.shells%4 || 1+Math.floor(g.random()*3);
      g.shells-=g.reply;
      if(!g.shells) finish(g,false,30);
      break;
  }
}


function boardStatus(g) {
  if (g.note) return g.note;
  switch (g.id) {
    case 'rivet': return g.hits+' / 10 · '+Math.ceil(13-g.t)+' s';
    case 'pairs': return (g.matched.size/2)+' Paare · '+(16-g.moves)+' Versuche übrig';
    case 'mosaic': return g.moves+' / 60 Züge';
    case 'change': return 'Kasse $'+g.total+' · Ziel $'+g.target;
    case 'route': return g.used.size+' / 7 Brücken';
    case 'neon': return count(g.lights)+' / 9 Lampen · '+(20-g.moves)+' Züge';
    case 'warehouse': return 'Du bist der Kreis · '+(35-g.moves)+' Schritte';
    case 'sorting': return g.from>=0 ? 'Von Gleis '+(g.from+1)+' nach …' : 'Noch '+(22-g.moves)+' Züge';
    case 'ice': return 'Du bist der Kreis · '+(25-g.moves)+' Züge';
    case 'garden': return count(g.flowers)+' Blumen · '+g.moves+' Züge';
    case 'menu': return count(g.menu)+' / 16 gedeckte Plätze';
    case 'ink': return region(g.dye).size+' / 25 Felder · '+(12-g.moves)+' Züge';
    case 'dig': return (6-g.holes.size)+' Bohrungen übrig';
    case 'shells': return (g.reply ? 'Nuri nahm '+g.reply+' · ' : '')+g.shells+' Muscheln';
    case 'water': return 'Ziel '+g.goal+' l · '+(12-g.moves)+' Züge';
    case 'roofs': return (4-g.stars.length)+' / 4 Sterne · '+(16-g.moves)+' Sprünge';
    case 'prism': return 'Ziel in Reihe '+(g.goal+1)+' · '+(12-g.moves)+' Drehungen';
  }
}

// Descriptors keep the accessible button labels in sync with each visual state.
// A cell with no action is a marker or clue, never a tiny touch target.
function board(g) {
  let columns=3, actions=[], cells=[];
  const cell=(text,tone,i,label)=>({ text,tone,i,label });
  const arrows=()=>directions.map((s,i)=>cell(s,'gold',i,['Links','Oben','Unten','Rechts'][i]));
  switch(g.id) {
    case 'water':
      columns=2;
      cells=capacities.map((cap,i)=>cell(g.tanks[i]+' / '+cap+' l',g.tanks[i]?'blue':'back'));
      for(const [i,action] of ['Füllen','Füllen','Nach rechts →','← Nach links','Leeren','Leeren'].entries())
        cells.push(cell(action,i<2?'mint':i<4?'gold':'rose',i,capacities[i%2]+' Liter · '+action));
      break;
    case 'roofs':
      columns=5;
      cells=range(25).map(i=>{
        const ok=knightStep(g.roof,i),star=g.stars.includes(i);
        return cell(i===g.roof?'♞':star?'★':ok?'○':'·',i===g.roof?'mint':ok?'gold':star?'plum':'dim',i,
          'Dach '+(i+1)+(star?' · Stern':'')+(ok?' · erreichbar':''));
      });
      break;
    case 'prism': {
      columns=5;
      const {lit}=beam(g);
      cells=g.mirrors.map((mirror,i)=>{
        const start=i===g.source*5,end=i===g.goal*5+4;
        const symbol=start?'→':end?'★':mirror>0?'╲':mirror<0?'╱':lit.get(i)||'·';
        return cell(symbol,lit.has(i)?'gold':end?'mint':mirror?'blue':'dim',mirror?i:null,
          mirror?'Spiegel '+(i+1)+(lit.has(i)?' · beleuchtet':''):symbol);
      });
      break;
    }
    case 'rivet':
      cells=range(9).map(i=>i===g.position ? cell('✚','gold',i,'Lose Niete') : cell('−','dim',i,'Feste Niete'));
      break;
    case 'pairs':
      columns=4;
      cells=g.deck.map((v,i)=>g.open.includes(i)||g.matched.has(i) ?
        cell(symbols[v],colors[v]+(g.matched.has(i)?' matched':''),i,'Exponat '+(v+1)) :
        cell('?','back',i,'Karte '+(i+1)));
      break;
    case 'mosaic':
      cells=g.tiles.map((n,i)=>n ? cell(n,'mosaic part-'+n,i,'Teil '+n) : cell('','empty',i,'Freies Feld'));
      break;
    case 'change':
      cells=g.coins.map((n,i)=>cell('$'+n,g.selected.has(i)?'mint':'coin',i,
        n+' Dollar '+(g.selected.has(i)?'zurücklegen':'wählen')));
      break;
    case 'route':
      cells=range(6).map(i=>cell(String.fromCharCode(65+i),g.node===i?'gold':'blue',i));
      break;
    case 'neon':
      cells=g.lights.map((on,i)=>cell(on?'☀':'○',on?'gold':'dim',i,'Lampe '+(i+1)+(on?' an':' aus')));
      break;
    case 'warehouse': case 'ice':
      columns=5;
      cells=range(25).map(i=>g.position===i ? cell('●','mint') :
        g.walls.includes(i) ? cell('','wall') : g.box===i ? cell('▣','gold') :
          g.goal===i ? cell(g.id==='ice'?'◆':'⚓','rose') : cell('·','floor'));
      actions=arrows();
      break;
    case 'sorting':
      cells=g.stacks.map((stack,i)=>cell(String(i+1),g.from===i?'gold':'dim',i,
        'Gleis '+(i+1)+', von unten '+(stack.join(', ')||'leer')));
      break;
    case 'garden':
      columns=5;
      cells=range(25).map(i=>{
        const r=Math.floor(i/5), c=i%5;
        if(!r || !c) return cell(!i?'✿':g.hints[!r?c+3:r-1],'clue');
        const p=(r-1)*4+c-1;
        return cell(g.flowers[p]?'✿':'·',g.flowers[p]?'rose':'soil',p,'Beet '+r+', '+c+(g.flowers[p]?', bepflanzt':''));
      });
      break;
    case 'menu':
      columns=4;
      cells=g.menu.map((n,i)=>g.fixed.includes(i) ? cell(n,'clue') : cell(n||'+',n?'mint':'back',i));
      break;
    case 'ink':
      columns=5;
      cells=g.dye.map((n,i)=>cell(symbols[n],colors[n]+(i===0?' origin':'')));
      actions=range(3).map(i=>cell(symbols[i],colors[i],i,'Farbe '+(i+1)));
      break;
    case 'dig':
      columns=5;
      cells=range(25).map(i=>g.holes.has(i) ? cell(g.holes.get(i)||'◆','mint',i) :
        cell('·','soil',i,'Bohrung '+(i+1)));
      break;
    case 'shells':
      columns=6;
      cells=range(18).map(i=>cell(i<g.shells?'◉':'',i<g.shells?'cream':'empty'));
      actions=range(Math.min(3,g.shells)).map(i=>cell((i+1)+' nehmen','gold',i));
      break;
  }
  return {columns,actions,cells};
}

export function lossReason(g) {
  const reasons={
    crane:'Weniger als 9 Pixel Auflage. Lass den Container mittiger fallen.',
    sail:'Zu wenige Bojentore. Steuere vor der nächsten Kurve gegen.',
    toss:'Fünf Würfe daneben. Beachte den Windpfeil.',
    net:'Die Spannung war zu kurz im grünen Bereich.',
    sprint:'Zeit abgelaufen. Wechsle links und rechts ab.',
    rally:'Drei Bälle verloren. Bewege den Schläger früher.',
    lander:'Landung zu schnell oder neben dem H.',
    beat:'Zu wenige Treffer oder mehr als sechs Fehler.',
    rivet:'Zeit abgelaufen. Tippe nur auf gelbe Nieten.',
    pairs:'16 Versuche verbraucht. Merke dir die Positionen der Paare.',
    route:'Sackgasse. Es führt keine freie Brücke weiter.',
    dig:'Sechs Bohrungen verbraucht. Vergleiche die Entfernungen.',
    shells:'Nuri hat die letzte Muschel genommen.'
  };
  return reasons[g.id] || 'Zuglimit erreicht. '+sideGames.find(game=>game.id===g.id).description;
}

export function mountSideGame(container,state,id,{complete,close,practice=false,onStart}) {
  const game=sideGames.find(item=>item.id===id);
  if (!game) return ()=>{};
  const local=!practice && nearbyGames(state).includes(game);
  const root=document.createElement('section');
  root.className='side-stage';
  root.dataset.game=id;
  container.replaceChildren(root);
  const add=(tag,name,text,parent=root)=>{
    const el=document.createElement(tag);
    el.className='side-'+name;
    if (text!=null) el.textContent=String(text);
    if(tag==='button') el.type='button';
    parent.append(el);
    return el;
  };
  const header=add('div','header');
  add('strong','title',game.title,header);
  add('span','badge',local?'Preis $'+game.reward:'Übung',header);
  const instructions=add('p','brief',game.description);
  const stage=add('div','stage-body');
  const status=add('div','status',game.place);
  const controls=add('div','controls');
  const footer=add('div','footer');
  const restart=add('button','reset','Neu starten',footer);
  const leave=add('button','quit','Verlassen',footer);
  status.setAttribute('role','status');
  let g,grid,canvas,ctx,frame,last,disposed=false,started=false,reported=false;
  const held=new Map();
  function dispose() {
    if(disposed) return;
    disposed=true;
    cancelAnimationFrame(frame);
    window.removeEventListener('blur',release);
    root.remove();
  }
  function release() {
    held.clear();
    g?.keys?.clear();
    for(const b of controls.children) b.classList.remove('held');
  }
  function input(i,down=true) {
    if(disposed || !started || g.done) return;
    playSideRound(g,i,down);
    if(!g.live || id==='sprint') refresh();
    if(g.done) result();
  }
  function buttonAction(el,i) {
    if(continuous.has(id)) {
      el.addEventListener('pointerdown',e=>{
        if(!started || g.done || (e.pointerType==='mouse' && e.button!==0)) return;
        el.setPointerCapture(e.pointerId);
        held.set(e.pointerId,i);
        el.classList.add('held');
        input(i);
      });
      const up=e=>{
        if(!held.delete(e.pointerId)) return;
        if(!Array.from(held.values()).includes(i)) { el.classList.remove('held'); input(i,false); }
      };
      el.addEventListener('pointerup',up);
      el.addEventListener('pointercancel',up);
      el.addEventListener('lostpointercapture',up);
      el.onkeydown=e=>{
        if(e.key===' '||e.key==='Enter') { e.preventDefault(); input(i); }
      };
      el.onkeyup=e=>{
        if(e.key===' '||e.key==='Enter') { e.preventDefault(); input(i,false); }
      };
      el.onblur=()=>{ if(!Array.from(held.values()).includes(i)) input(i,false); };
    } else el.onclick=()=>input(i);
  }
  function reconcile(parent,values) {
    while(parent.children.length>values.length) parent.lastElementChild.remove();
    values.forEach(({text,tone,i,label},j)=>{
      const clickable=i!=null;
      let el=parent.children[j];
      if(!el) {
        el=add(clickable?'button':'span','piece',null,parent);
        if(clickable) buttonAction(el,i);
      }
      el.className='side-piece '+tone;
      el.setAttribute('aria-label',label ?? String(text));
      el.textContent=String(text);
      if(id==='sorting') {
        const pieces=add('span','pile',null,el);
        for(const disc of g.stacks[j]) add('span','disc size-'+disc,null,pieces);
      }
    });
  }
  function refresh() {
    if (g.live) {
      paintLive(ctx,g);
      if (id==='sprint') Array.from(controls.children).forEach((b,i)=>b.classList.toggle('next',i===g.foot));
    } else {
      const {columns,cells,actions}=board(g);
      grid.style.setProperty('--cols',columns);
      reconcile(grid,cells);
      reconcile(controls,actions);
      if (id==='route') for(const [j,bridge] of Array.from(stage.querySelectorAll('.side-bridge')).entries()) {
        bridge.classList.toggle('used',g.used.has(j));
      }
    }
    const message=g.live ? liveStatus(g) : boardStatus(g);
    if(status.textContent!==message) status.textContent=message;
  }
  function result() {
    if(reported || disposed) return;
    reported=true;
    started=false;
    release();
    cancelAnimationFrame(frame);
    controls.replaceChildren();
    for(const el of stage.querySelectorAll('button')) el.disabled=true;
    const reward=g.won && local ? game.reward : 0;
    const title=g.won?'Geschafft!':'Knapp vorbei';
    status.textContent=title+' · '+g.score+' / 100'+(reward ? ' · +$'+reward : '');
    status.classList.toggle('success',g.won);
    instructions.textContent=g.won ? game.place+' · '+(local?'Runde abgeschlossen':'Übung ohne Auszahlung') : lossReason(g);
    restart.textContent='Noch einmal';
    const bonus=complete?.({id,score:g.score,won:g.won,reward});
    if (bonus) instructions.textContent='Wochenpokal gewonnen · +$'+bonus+' Bonus';
  }
  function tick(now) {
    if(disposed || !started) return;
    let dt=Math.min(.1,Math.max(0,(now-last)/1000));
    last=now;
    const wait=g.wait,position=g.position,seconds=Math.floor(g.t);
    while(dt>0 && !g.done) {
      const step=Math.min(dt,1/120);
      tickSideRound(g,step);
      dt-=step;
    }
    if(g.live || wait!==g.wait || position!==g.position || seconds!==Math.floor(g.t)) refresh();
    if(g.done) result();
    else frame=requestAnimationFrame(tick);
  }
  function begin() {
    if(disposed) return;
    onStart?.();
    cancelAnimationFrame(frame);
    release();
    reported=false;
    started=true;
    g=createSideRound(id,Math.floor(Math.random()*4294967296));
    stage.replaceChildren();
    controls.replaceChildren();
    instructions.textContent=game.description;
    status.classList.remove('success');
    restart.textContent='Neu starten';
    if(g.live) {
      canvas=add('canvas','live',null,stage);
      canvas.width=320;
      canvas.height=156;
      canvas.setAttribute('aria-label',game.title);
      ctx=canvas.getContext('2d');
      reconcile(controls,g.buttons.map((text,i)=>({text,i,tone:'gold'})));
    } else {
      if (id==='route') for(const [a,b] of bridges) {
        const path=add('span','bridge',null,stage);
        path.style.left=(a%3*33.333+16.667)+'%';
        path.style.top=(a<3?25:75)+'%';
        path.classList.add(Math.abs(a-b)===1?'east':'south');
        if(a>b) path.classList.add('reverse');
      }
      grid=add('div','grid',null,stage);
    }
    refresh();
    if(g.live || id==='pairs' || id==='rivet') {
      last=performance.now();
      frame=requestAnimationFrame(tick);
    }
  }
  leave.onclick=()=>{ if(!disposed) { dispose(); close?.(); } };
  restart.onclick=begin;
  window.addEventListener('blur',release);
  if (continuous.has(id) || ['crane','beat','sprint','rivet','toss'].includes(id)) {
    restart.textContent='Start';
    const start=add('button','launch','Spielen',stage);
    restart.hidden=true;
    start.onclick=()=>{ restart.hidden=false; begin(); };
  } else begin();
  return dispose;
}
