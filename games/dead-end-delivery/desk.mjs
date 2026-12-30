import { HOME_ID, SCHOOL_ID } from './map.mjs';

// Raster is a local toy console. Every connection is an edge between two
// tiles on this board. The desktop never reads a file, account or network.
const messages=[
  ['Nela','Das tote Gleis','Die Anzeigetafel am Nordbahnhof zeigt seit Dienstag «Dienstag». Hol das Signal zurück.','Die letzte Bahn bringt dich am Kran vorbei. Umsteigen am Nordbahnhof.', 'station'],
  ['Tobi','Tonspur B','Im Kino läuft der Ton im Vorführraum und der Film im Saal. Bring beides auf eine Leitung.','Mina hat dir einen Platz im Lichtspielhaus reserviert.', 'cinema'],
  ['Kira','Die rote Boje','Das Leuchtfeuer am Westkai ist dunkel. Der Hafenlotse fährt schon nach Gehör.','Im Hafen kannst du zur anderen Küste übersetzen.', 'harbor'],
  ['Sofia','Feierabend','Die Marktlichter gehen immer um zwölf aus. Mittags. Die Blumen finden es super.','Auf dem Markt warten kurze Schichten. Such den gelben Stand.', 'market'],
  ['Mara','Die falsche Kurve','Das Echo von der Aussichtsplattform kommt vor dem Original an. Bring die Leitung wieder in Ordnung.','Vom Aussichtspunkt aus siehst du die Westausfahrt.', 'lookout'],
  ['Imani','Nachtschicht','In der Spielhalle schlägt ein einziger Automat sämtliche Rekorde. Er ist seit Mai ausgesteckt.','Im Automatenraum gibt es noch einen freien Platz in der Bestenliste.', 'arcade'],
  ['Tobi','Nachbrenner','Der Hangar meldet Schneefall. Auf dem Flugfeld hat es 26 Grad.','Am Flughafen wartet ein Übungsflug auf dich.', 'airport'],
  ['Nela','Schlusslicht','Am Pier blinken alle Lampen in derselben Farbe. Mach mir den Abend ein bisschen bunter.','Die Leitungen stehen. Die Stadt vergibt jetzt freie Schichten.', 'beach']
];
export const chapterCount=messages.length;
export function assignment(index,night=true){
  const [author,title,subject,answer,place]=messages[index%messages.length];
  if(!index && night)return {author:'Kira',title:'Funkstille auf der A7',
    subject:'Auf der Westausfahrt ist alles still. Zu still. Bring die Leitung zur Kamera wieder in Gang.',
    answer:'Am Ende der A7 wartet eine Sperre. Am ersten Schild bremsen. Tobi hört auf Kanal sieben mit.',place:'garage'};
  const run=Math.floor(index/messages.length);
  return {author,title:run?title+' · Schicht '+(run+1):title,subject,answer,place};
}

// Explain the action at the same place players make the decision. The
// physical PC and handheld shortcut reference the same active assignment.
export function signalPurpose(s,assignmentForJob=null){
  if(assignmentForJob)return {label:'Beruf',reason:'Signal reparieren und den Auftrag fortsetzen'};
  if(s.film?.scene==='pay'&&!s.film.rentCancelled&&s.money<180)
    return {label:'Miete',reason:'Noch $'+(180-s.money)+' bis zur Miete. Jede Reparatur bringt Geld.'};
  if(!s.desk?.cleared&&s.rating==='brutal'&&!s.film?.peaceful&&['home','inver'].includes(s.film?.scene))
    return {label:'Tipp zur A7',reason:'Schalte die Kamera frei. Kira verrät, was dich erwartet.'};
  return {label:'Nebenjob',reason:'Netz reparieren und einen Tipp aus der Stadt bekommen'};
}

export function computerSite(room) {
  if(!room||room.id===SCHOOL_ID)return null;
  if(room.id===HOME_ID && room.unit==='suite:1:1')return room.fixtures.find(f=>f.kind==='table');
  if(room.kind==='office' && (!room.unit || room.unit.startsWith('suite:')))
    return room.fixtures.find(f=>f.kind==='desk' && f.w>=1.1 && f.d>=.72 && !f.tag);
  return null;
}
export function computerAction(s,room){
  if(s.jail||s.aiming||s.jumpAge||s.seat||s.defeat||s.arrest||s.inCar||!s.life.unlocked)return null;
  const f=computerSite(room);
  if(!f||Math.hypot(s.x-(f.x+.25),s.z-f.z)>2.23)return null;
  return {id:'desk',label:'Computer benutzen',detail:'Raster 86 · '+assignment(s.desk?.cleared||0,s.rating==='brutal'&&!s.film?.peaceful).title,x:f.x+.25,z:f.z};
}

export function computerModel(g){
  const ink=0x16263e, shell=0xdec3a0, teal=0x17c5b6;
  g.box(0,0,0,.69,.053,.435,ink);
  g.box(0,.053,-.13,.7,.447,.089,shell);
  g.box(0,.091,-.081,.648,.366,.023,ink);
  g.box(0,.11,-.068,.597,.32,.016,0x0e4562);
  g.box(.155,.203,-.057,.134,.137,.01,0xff9364);
  for(let i=0;i<8;i++)g.box(-.259+i*.074,.11,-.049,.075,.037+(i*5%9)*.014,.01,ink);
  for(let i=0;i<3;i++)g.box(-.196,.352-i*.043,-.052,.127-.018*i,.019,.009,teal);
  g.box(0,.053,.076,.622,.014,.181,0x47626d);
  for(let i=0;i<3;i++)g.box(0,.065,.011+i*.054,.592,.012,.031,ink);
  g.box(.301,.071,.174,.035,.012,.022,teal);
}

const safe=(v,max)=>Number.isSafeInteger(v)&&v>=0?Math.min(v,max):0;
export function loadDesk(raw){
  const cleared=safe(raw?.cleared,999999);
  const rotations=typeof raw?.rotations==='string'&&/^[0-3]{1,25}$/.test(raw.rotations)?raw.rotations:'';
  // The archive stores bounded references, never rendered HTML or arbitrary
  // message text from an imported world. Resolve the author and text on read.
  const history=[];
  if(Array.isArray(raw?.history))for(const record of raw.history.slice(-chapterCount)){
    if(!Number.isSafeInteger(record?.index)||record.index>=cleared||record.index<Math.max(0,cleared-chapterCount)||
        !Number.isInteger(record.rank)||record.rank<0||record.rank>=100||
        !['courier','officer','robber','hitman'].includes(record.role))continue;
    history.push({index:record.index,rank:record.rank,role:record.role,branch:record.branch===true});
  }
  return {cleared,rotations,history,turns:safe(raw?.turns,999),hints:safe(raw?.hints,999),
    perfect:Math.min(cleared,safe(raw?.perfect,cleared))};
}
export function rotateTile(mask,turns=1){
  return ((mask<<turns)|(mask>>(4-turns)))&15;
}
const roomSize=index=>index<2?3:index<5?4:5;
const delta=[-1,1];
const bit=[1,2,4,8];
const turn=(a,b,n)=>a===b+n?0:a+1===b?1:a+n===b?2:3;
export function makeBoard(index){
  let seed=index+677;
  const pick=n=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return (seed>>>8)%n;};
  const n=roomSize(index),size=n*n;
  // A continuous track travels east, changing row within each column.
  const path=[];
  let row=index===0?1:pick(n);
  for(let col=0;col<n;col++){
    path.push(row*n+col);
    const to=index===0?[1,0,1][col]:(row+1+pick(n-1))%n;
    while(row!==to){
      row+=Math.sign(to-row);
      path.push(row*n+col);
    }
  }
  const start=path[0],end=path.at(-1);
  const signal=path[Math.floor(path.length/2)];
  const solved=Array(size).fill(0);
  for(const [i,k] of path.entries()){
    const from=i?turn(k,path[i-1],n):3;
    const to=i+1<path.length?turn(k,path[i+1],n):1;
    solved[k]=bit[from]|bit[to];
  }
  const cells=solved.map((mask,i)=>mask?rotateTile(mask,index===0?({1:3,4:3,5:3}[i]||0):pick(4)):
    index<2?0:[0,0,3,5,6,9,10,12][pick(8)]);
  if(path.every(k=>solved[k]===cells[k]))cells[start]=rotateTile(cells[start]);
  const base=12+4*(n-3)+2*(index%5);
  return {index,n,solved,path,cells,start,end,signal,base};
}
function steps(a,b) {
  for(let i=0;i<4;i++)if(rotateTile(a,i)===b)return i;
  return 0;
}
export function analyzeBoard(board,rotations=''){
  const {cells,n,path,solved,start,end,signal}=board;
  const tiles=cells.map((mask,i)=>rotateTile(mask,Number(rotations[i])||0));
  const hot=new Set();
  // Every tile has two ports. The live line cannot branch or teleport
  // across the east/west edges of the board.
  let k=start,entry=3;
  while(k>=0 && k<tiles.length && !hot.has(k) && (tiles[k]&bit[entry])){
    hot.add(k);
    const direction=bit.indexOf(tiles[k]^bit[entry]);
    const col=k%n;
    if(direction<0 || direction===1&&col===n-1 || direction===3&&col===0)break;
    k+=direction%2 ? (direction===1?1:-1) : n*delta[direction===0?0:1];
    entry=(direction+2)%4;
  }
  const complete=hot.has(end)&&hot.has(signal)&&!!(tiles[end]&2);
  const par=path.reduce((sum,i)=>sum+steps(cells[i],solved[i]),0);
  const hint=path.find(i=>tiles[i]!==solved[i]);
  return {tiles,hot,complete,par,hint};
}
export function deskMove(state,board,cell){
  const d=state.desk;
  if(!d||board.index!==d.cleared||!Number.isInteger(cell)||!board.cells[cell]||d.cleared>=999999)return null;
  const r=d.rotations.padEnd(board.cells.length,'0').split('');
  r[cell]=String((Number(r[cell])+1)%4);
  d.rotations=r.join('');
  d.turns=Math.min(999,d.turns+1);
  const next=analyzeBoard(board,d.rotations);
  state.saveDue=true;
  if(!next.complete)return next;
  const perfect=!d.hints&&d.turns<=next.par;
  const pay=board.base+(perfect?8:0);
  const report={...next,turns:d.turns,perfect,pay};
  state.money+=pay;
  d.cleared++;
  if(d.history?.length)d.history=d.history.filter(row=>row.index>=d.cleared-chapterCount);
  if(perfect)d.perfect++;
  Object.assign(d,{turns:0,hints:0,rotations:''});
  return report;
}
