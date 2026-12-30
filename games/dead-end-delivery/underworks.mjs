import { BLOCK, cityRoadWidth, isCityFringe } from './map.mjs';

// A spoon stroke takes 0.8 s. Count whole beats at wall contact so the
// wrist, plaster and foley can share the same paused or restored clock.
export const digBeat=cell=>cell.dug*1.25-.38;

// Coordinates on the folded plan and in the walkable room share one graph.
// Every other tile is a junction. The intervening tiles are either a pipe
// gallery or solid concrete, so movement, sight and the ink lines agree.
export const tile = 7;
const stride = tile*2, dx=7, dz=6, offset=-6;
const columns=dx*2+1, rows=dz*2+1;
const key=(i,j)=>i+dx+(j+dz)*columns;
const cells=Array.from({length:columns*rows},(_,id)=>{
  const i=id%columns-dx,j=Math.floor(id/columns)-dz;
  return {id,i,j,x:i*stride,z:j*stride+offset,
    code:String.fromCharCode(65+dx-i)+(dz-j+1),links:[]};
});
const node=(i,j)=>Math.abs(i)<=dx && Math.abs(j)<=dz ? cells[key(i,j)] : null;
export const drainStart=node(0,-3);
export const drainSpawn=Object.freeze({x:drainStart.x,z:drainStart.z,heading:0});
export const drainWidth=(2*columns+1)*tile, drainDepth=(2*rows+3)*tile;
const directions=[[0,1],[-1,0],[1,0],[0,-1]];
const byCode=new Map();
const covers=new Map();
const streetNames=['Docks','Südtor','Kupferweg','Westkai','Werkhof','Zentrum',
  'Marina','Hochweg','Nordhang','Gärten','Seepark'];

export const drainMouths=[
  {id:'sewer',name:'Kanalzugang · Markt',x:8,z:-25},
  {id:'outfall',name:'Kanalzugang · Hafen',x:-128,z:-76}
];
function connectSurface(source,street,title,sign) {
  const shaft={code:source.code,source,street,title,sign};
  source.shaft=shaft;
  byCode.set(shaft.code,shaft);
}
connectSurface(node(0,1),drainMouths[0],'Markt','MARKT');
connectSurface(node(-2,-1),drainMouths[1],'Hafen','HAFEN');

// Feed these four street grates via the bypass under the old depot.
// The first turns below Trakt B must stay clear of open street ladders.
const bypass=new Map([['0/-3',[-1,-6]],['0/-2',[0,-6]],['0/-1',[1,-6]],['-1/-2',[-2,-6]]]);
for(let cz=-5;cz<=5;cz++) for(let cx=-4;cx<=6;cx++) {
  const width=cityRoadWidth(cx,cz,true);
  if(!width||isCityFringe(cx,cz))continue;
  const address=cx+'/'+cz;
  const source=node(...(bypass.get(address)??[cx<0?cx-2:cx+1,cz]));
  const title=streetNames[cz+5];
  const lid={id:'drain-'+source.code,name:title+' · Schacht '+source.code,x:cx*BLOCK+14,z:cz*BLOCK+width/2-.42};
  covers.set(address,lid);
  connectSurface(source,lid,title,source.code);
}
export const curbInlet=(cx,cz)=>covers.get(cx+'/'+cz);
export function nearbyInlet(s){
  const lid=curbInlet(Math.floor(s.x/BLOCK),Math.round((s.z-4.75)/BLOCK));
  return lid&&Math.hypot(lid.x-s.x,lid.z-s.z)<=2.32 ? lid : null;
}

// A guaranteed split after the intake. The longer route threads the market,
// the left and right galleries meet again beyond the old waterworks.
const edges=[];
function join(a,b){
  if(!a||!b||a.links.includes(b))return;
  a.links.push(b);b.links.push(a);
  edges.push([a,b]);
}
const route=(...pairs)=>pairs.forEach(([i,j],n)=>n&&join(node(...pairs[n-1]),node(i,j)));
route([0,-3],[0,-2],[-1,-2],[-1,-1],[0,-1],[0,0],[0,1]);
route([-1,-1],[-2,-1],[-2,0],[-1,0],[0,0]);
route([0,-2],[1,-2],[1,-1],[2,-1],[2,0],[1,0],[0,0]);
route([1,-2],[1,-3],[2,-3],[2,-4]);
route([-1,-2],[-2,-2],[-2,-3],[-3,-3]);
route([0,1],[-1,1],[-1,2],[0,2],[1,2],[1,1],[0,1]);

// Keep the rest of the maze stable across saves and all four world slots.
// Depth first branching gives long bends, cross-links supply escape loops.
const pinned=new Set(cells.filter(n=>n.links.length));
const visited=new Set(pinned);
function score(a,b) {
  const n=(a.id+37)*173+(b.id+3)*79;
  return (n*n*53+n*31)%65521;
}
function stepFrom(n){
  return directions.map(([i,j])=>node(n.i+i,n.j+j)).filter(Boolean)
    .sort((a,b)=>score(n,a)-score(n,b));
}
function extend(a) {
  for(const b of stepFrom(a)){
    if(visited.has(b)||a.links.length>=3)continue;
    join(a,b);visited.add(b);extend(b);
  }
}
const spine=new Set([drainStart,node(0,-2),node(-1,-2),node(1,-2),node(0,1)]);
for (const branch of pinned)if(!spine.has(branch))extend(branch);
for (const a of cells)if(!pinned.has(a)) {
  const b=stepFrom(a).find(b=>visited.has(b)&&!pinned.has(b)&&b.links.length<3&&!a.links.includes(b));
  if(!b || a.links.length>=3)continue;
  if(!visited.has(a)||a.links.length===1||score(a,b)%7===0){join(a,b);visited.add(a);}
}
// Open the two old service spurs *after* growing the maze. This preserves
// every existing route, including saved patrol edges and ladder directions.
route([-1,0],[-1,1]); // I7 to I6, plank walk under the fish market
route([1,-1],[1,0]);  // G8 to G7, return pipe below the tram
for(const shaft of byCode.values()) {
  const {source:s}=shaft;
  const [ux,uz]=directions.find(([i,j])=>!s.links.includes(node(s.i+i,s.j+j)));
  Object.assign(shaft,{ux,uz,x:s.x+ux*2.93,z:s.z+uz*2.93,
    heading:Math.atan2(ux,uz),label:shaft.title+' · '+shaft.code});
}
export const shafts=[...byCode.values()];
const bySurface=new Map(shafts.map(m=>[m.street.id,m]));
export const shaftForLid=id=>bySurface.get(id);
export const shaftForCode=code=>byCode.get(code);
export function shaftNear(s){
  const m=node(Math.round(s.x/stride),Math.round((s.z-offset)/stride))?.shaft;
  return m && Math.hypot(s.x-m.x,s.z-m.z)<=4.6 ? m : null;
}
export function junctionAt(s){
  const n=node(Math.round(s.x/stride),Math.round((s.z-offset)/stride));
  return n && Math.abs(n.x-s.x)<2.1 && Math.abs(n.z-s.z)<2.1?n:null;
}
export function descendAt(m){
  // Face the most open corridor, with enough clearance to turn back.
  const n=m.source, next=n.links[0];
  return {x:n.x,z:n.z,heading:Math.atan2(next.x-n.x,next.z-n.z)};
}
export function ladderOffer(s) {
  const m=shaftNear(s);
  return m?{id:s.jail?'cell:ladder':'drain:up',label:'Leiter hoch',detail:m.label,
    x:m.x,z:m.z,code:m.code}:null;
}

// The three dry recesses face into a junction, away from ladder landings.
// Keep the residents per game, since speaking turns an actor towards Milo.
export const shelters=[
  {post:node(0,-2),ux:0,uz:1,name:'Lenka',role:'Velomechanikerin',variant:7,color:0xdf7045,
    replies:[
      ['Was flickst du da?','Einen Veloschlauch. Morgen kann ich damit wieder zum Frühdienst fahren.'],
      ['Schläfst du hier?','Seit ich meine Wohnung verloren habe, ja. Unter der Lampe bleibt meine Decke trocken.'],
      ['Wo ist der Hafen?','Von H9 über I9 nach I8. Dann siehst du bei J8 schon die gelbe Leiter zum Hafen.']
    ]},
  {post:node(-1,0),ux:0,uz:-1,name:'Keno',role:'Buchbinder',variant:2,color:0x4999ab,
    replies:[
      ['Was liest du?','Ein Logbuch. Auf der letzten Seite hat der Kapitän das Rezept für seinen Fischeintopf notiert.'],
      ['Gehören dir die Bücher?','Ja. Als ich meine Wohnung aufgeben musste, passten genau sieben in den Rucksack.'],
      ['Wie komme ich zum Markt?','Nimm den Holzsteg nach I6. Die nächste Leiter bei H6 bringt dich direkt zum Markt.']
    ]},
  {post:node(1,-1),ux:-1,uz:0,name:'Zehra',role:'Radioamateurin',variant:4,color:0x9073c5,
    replies:[
      ['Was hörst du da?','Die Schiffe funken ihre Ankunftszeit durch. Das erste heute hiess «Kleine Wolke».'],
      ['Wohnst du hier?','Die Notunterkunft ist voll. Bis ein Zimmer frei wird, schlafe ich hier. Bitte lass das Radio an.'],
      ['Wo geht es ins Zentrum?','Folge den Rohren von G8 nach G7. Dort kommst du direkt im Zentrum raus.']
    ]}
];
export function drainResidents(s){
  if(s.drainResidents?.[0]?.interior!==s.interior){
    s.drainResidents=shelters.map(({post,ux,uz,name,role,variant,replies},i)=>({
      id:'drain-'+post.code+'-resident',name,role,variant,kind:'person',pose:i===1?'read':'idle',
      interior:s.interior,unit:'tunnel',adult:true,visible:true,storyActor:true,
      x:post.x+ux*1.88-uz*1.59,z:post.z+uz*1.88+ux*1.59,y:.035,heading:Math.atan2(-ux,-uz),
      drainTalk:replies.map(([choice,text])=>({choice,text}))
    }));
  }
  return s.drainResidents.filter(a=>Math.abs(a.x-s.x)<31&&Math.abs(a.z-s.z)<31);
}

const tileKey=(i,j)=>i+dx*2+(j+dz*2)*(columns*2-1);
const walkable=new Map();
function addTile(i,j){
  const n={i,j,id:tileKey(i,j),x:i*tile,z:j*tile+offset,links:[]};
  walkable.set(n.id,n);
  return n;
}
for(const c of cells)addTile(2*c.i,2*c.j);
for(const [a,b] of edges) {
  const middle=addTile(a.i+b.i,a.j+b.j);
  for(const n of [a,b]) {
    const end=walkable.get(tileKey(n.i*2,n.j*2));
    end.links.push(middle.id);middle.links.push(end.id);
  }
}
export const junctions=cells, galleries=edges, floorTiles=[...walkable.values()];
export function drainTile(x,z) {
  const i=Math.round(x/tile),j=Math.round((z-offset)/tile);
  return Math.abs(i)<=dx*2&&Math.abs(j)<=dz*2?walkable.get(tileKey(i,j)):null;
}
export function fitDrains(room,item){
  // Coalesce uncut rock into long axis-aligned spans. Interior physics and
  // the camera can use their usual bounded list instead of a per-pixel mask.
  for(let j=-dz*2-1;j<=dz*2+1;j++){
    let run;
    for(let i=-dx*2-1;i<=dx*2+2;i++){
      const empty=i>dx*2+1||drainTile(i*tile,j*tile+offset);
      if(!empty && run==null)run=i;
      if(empty && run!=null){
        item('masonry',(run+i-1)*tile/2,j*tile+offset,(i-run)*tile,tile,5.55,0x2f4654,'tunnel-wall');
        run=null;
      }
    }
  }
  for(const m of shafts)item('rail',m.x,m.z,m.ux?.26:1.35,m.ux?1.35:.26,5.31,0xce984b,'ladder');
  for(const {post,ux,uz} of shelters)
    item('bedding',post.x+ux*2.77+uz*1.4,post.z+uz*2.77-ux*1.4,ux?1.18:3,ux?3:1.18,.53,0x584745,'sleeping-bag');
  room.spawn={...drainSpawn};
  room.exit={...drainSpawn};
}

// A shortest walk on the same floor graph is only used by the wardens.
// Players navigate by the folded sketch and the painted junction labels.
export function galleryRoute(from,to){
  const a=drainTile(from.x,from.z),b=drainTile(to.x,to.z);
  if(!a||!b)return [];
  const wave=[a.id],parent=new Map([[a.id,-1]]);
  for(let i=0;i<wave.length;i++){
    const id=wave[i];
    if(id===b.id){
      const result=[];
      for(let p=b.id;p!==-1;p=parent.get(p))result.push(walkable.get(p));
      return result.reverse();
    }
    for(const next of walkable.get(id).links)if(!parent.has(next)){
      parent.set(next,id);
      wave.push(next);
    }
  }
  return [];
}

export function climbPose(s,move,age){
  const m=shaftForCode(move.code);
  const t=Math.max(0,Math.min(1,age/2.3)),u=Math.min(1,t*4),ease=u*u*(3-2*u);
  s.speed=0;s.heading=m.heading;
  s.x=move.x+(m.x-m.ux*.64-move.x)*ease;
  s.z=move.z+(m.z-m.uz*.64-move.z)*ease;
  return Math.max(0,t-.21)*2.55;
}
export function surfaceLanding(code){
  const p=shaftForCode(code).street;
  return {x:p.x,z:p.z+(p.id.startsWith('drain-')?1.52:0),heading:Math.PI};
}

// A guard advances one gallery at a time. Save only the current edge and
// offset, never the linked graph or a stale route to the player.
export const discoveryAt=38, searchShot=2.8;
export function patrolEdge(saved) {
  const a=walkable.get(saved?.from) || drainTile(drainStart.x,drainStart.z);
  const to=a.links.includes(saved?.to)?saved.to:a.id;
  const allowed=n=>to===a.id&&Number.isFinite(n)?Math.max(-3,Math.min(3,n)):0;
  return {from:a.id,to,step:to!==a.id && Number.isFinite(saved?.step)?Math.max(0,Math.min(tile,saved.step)):0,
    offsetX:allowed(saved?.offsetX),offsetZ:allowed(saved?.offsetZ)};
}
export function patrolPosition(edge) {
  const a=walkable.get(edge.from),b=walkable.get(edge.to),f=edge.step/tile;
  return {x:a.x+(b.x-a.x)*f+edge.offsetX,z:a.z+(b.z-a.z)*f+edge.offsetZ,
    heading:Math.atan2(b.x-a.x+edge.offsetX,b.z-a.z+edge.offsetZ)};
}
export function pursue(edge,s,dt) {
  let step=Math.min(1,dt)*3.45;
  while(step>0) {
    if(edge.from===edge.to) {
      const [a,b]=galleryRoute(walkable.get(edge.from),s);
      if (!b) {
        if(!a)return false;
        // The only short-cut allowed is across one clear junction square.
        const dx=s.x-a.x,dz=s.z-a.z;
        const dist=Math.hypot(dx-edge.offsetX,dz-edge.offsetZ);
        const f=Math.min(1,step/Math.max(.01,dist));
        edge.offsetX+=(dx-edge.offsetX)*f;
        edge.offsetZ+=(dz-edge.offsetZ)*f;
        return dist-step<1.25;
      }
      const away=Math.hypot(edge.offsetX,edge.offsetZ);
      if(away>step){
        edge.offsetX*=1-step/away;
        edge.offsetZ*=1-step/away;
        return false;
      }
      step-=away;
      edge.to=b.id;
      edge.offsetX=edge.offsetZ=0;
    }
    const advance=Math.min(step,tile-edge.step);
    edge.step+=advance;
    step-=advance;
    if (edge.step===tile){edge.from=edge.to;edge.step=0;}
  }
  const guard=patrolPosition(edge);
  return Math.hypot(s.x-guard.x,s.z-guard.z)<1.32;
}
