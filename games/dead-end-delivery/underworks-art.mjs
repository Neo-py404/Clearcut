import { sign } from './city-art.mjs';
import { digBeat, drainStart, drainTile, floorTiles, junctions, shaftForCode, shaftNear, tile, searchShot } from './underworks.mjs';
import { poster } from './custody.mjs';

const ink=0x12202e, gold=0xffbd50, paper=0xfff1c2, jade=0x65ebd7, rust=0x984c37;
const sides=[[-1,0],[0,1],[1,0],[0,-1]];
const zones=[
  [0x4e6f7c,0x233e50,0x5bd3e3], [0x4a6e68,0x213c42,0x6ef7c7],
  [0x836050,0x432d39,0xffab57], [0x605c79,0x302f48,0xb19ced]
];

// Side-on geometry in metres. Positive z points from a junction towards its
// wall. Flush paint is a single quad, only rails and pipes need depth.
function facade(g,p,ux,uz) {
  const point=(x,y,z)=>[p.x+x*uz+z*ux,y,p.z+z*uz-x*ux];
  const quad=(a,b,c,d,...colors)=>g.quad(point(...a),point(...b),point(...c),point(...d),...colors);
  return {
    quad,
    box(x,y,z,w,h,d,...colors){g.box(...point(x,y,z),ux?d:w,h,ux?w:d,...colors);},
    floor(x,y,z,w,d,color){g.floor(...point(x,y,z),ux?d:w,ux?w:d,color);},
    paint(x,y,z,w,h,a,b=a){
      const l=x-w/2,r=x+w/2;
      quad([l,y,z],[r,y,z],[r,y+h,z],[l,y+h,z],a,b);
    }
  };
}
function steps(w,m){
  w.paint(0,0,3.46,2.61,5.54,0x152539,0x3a5762);
  w.paint(0,.17,3.44,1.95,5.37,ink);
  for(const side of [-1,1]){
    w.box(side*.587,0,2.93,.127,5.45,.145,0xf89a38,.74);
    w.paint(side*1.14,.24,3.438,.14,4.93,gold);
    w.floor(side*1.14,.046,2.35,.13,1.78,gold);
    for(let j=0;j<4;j++)w.floor(side*(.15+.27*j),.047,1.48,.16,.18,gold);
  }
  for(let i=0;i<16;i++){
    const y=.19+.326*i;
    w.box(0,y,2.86,1.17,.077,.112,gold,.83);
    w.paint(0,y,2.79,1,.025,0xffe59a);
  }
  w.box(0,4.97,3.12,2.4,.32,.42,ink);
  w.paint(0,5.02,2.892,1.81,.19,paper);
  w.floor(0,5.48,2.43,2.55,2.13,ink);
  w.floor(0,5.445,2.43,2.2,1.96,0x94eada);
  const name=m.sign,size=name.length>4?.092:.126;
  w.paint(-2.15,1.28,3.406,2.18,.98,ink);
  sign(w,-2.15,1.77-size*2.5,3.385,name,size,paper);
  if(m.sign!==m.code)sign(w,-2.15,.69,3.38,m.code,.083,gold);
  w.paint(2.05,1.35,3.406,1.08,1.5,ink);
  for(const s of [-1,1])w.paint(2.05+s*.28,1.51,3.388,.085,1.15,gold);
  for(let i=0;i<4;i++)w.paint(2.05,1.63+.303*i,3.384,.538,.07,gold);
}
function intake(w){
  w.paint(0,0,3.453,3.12,3.17,ink);
  w.paint(0,.11,3.442,2.7,2.91,0x75534d,0xc18360);
  w.paint(0,.14,3.432,2.25,2.67,0x0c141f);
  for(let i=0;i<6;i++){
    const l=.81-i*.08;
    w.box(i%2?-1.02:1.1,.032+i*.32,3.177,l,.25,.48,i%2?0xbd7554:0x843f36);
    w.box(i*.465-1.21,.011,2.24+Math.sin(i*4)*.42,.36,.12+.08*(i%2),.26,0x96513e);
  }
  w.paint(0,3.25,3.42,2.49,.7,ink);
  sign(w,0,3.36,3.39,'TRAKT B',.079,paper);
  for(const d of [-1,1])w.paint(d*1.66,1.25,3.407,.165,1.46,0xf26755);
}
function arch(w,light){
  // Steel ribs and a warm light over the middle of each straight.
  for(const d of [-1,1]){
    w.paint(d*3.32,0,.19,.32,4.77,ink,0x455667);
    w.paint(d*3.14,.42,.189,.047,3.24,light);
    w.quad([d*3.16,3.6,.19],[d*2,4.76,.19],[d*3.16,4.76,.19],[d*3.31,3.6,.19],0x314553,0x223039);
    w.box(d*3.32,.5,0,.28,.39,6.98,rust,.55);
    for(const end of [-1,1])w.box(d*3.32,.46,3.41*end,.33,.47,.165,ink);
    w.box(d*3.28,.46,0,.36,.47,.24,ink);
    w.floor(d*2.67,.041,0,.65,.101,light);
    w.floor(d*2.51,.041,.15,.26,.056,light);
  }
  w.box(0,4.76,0,6.99,.42,.41,0x142536);
  w.box(0,4.62,0,1.8,.19,.52,light);
  w.floor(0,4.607,0,1.83,.54,paper);
}
function wallFace(w,n,zone){
  const [high,low,light]=zone;
  w.paint(0,0,3.499,7,5.547,low,high);
  w.paint(0,0,3.49,7,.57,ink,low);
  w.paint(0,.97,3.49,7,.24,low);
  w.paint(0,1.24,3.48,7,.063,light);
  w.paint(0,3.78,3.48,7,1.77,high,ink);
  w.paint(0,4,3.46,7,.12,ink);
  for(let i=0;i<4;i++){
    const x=((n.id+23)*(71+i*71))%61/10-3;
    w.paint(x,2.53-i*.3,3.478,.28+.1*i,.13,low);
  }
  // Shallow water channels. The two thin broken reflections make the wet
  // edge distinguishable from the dry tiles, also without post-processing.
  w.floor(0,.022,2.95,6.96,1.09,0x163344);
  w.floor(0,.025,2.36,6.99,.11,0x7e9490);
  for(let i=0;i<3;i++)w.floor(i*1.51-2.24,.036,2.67+.18*((i+n.id)%3),.54+.11*i,.054,0x347384);
}
export function drawDrains(g) {
  const labels=new Map(junctions.map(j=>[drainTile(j.x,j.z).id,j]));
  for(const n of floorTiles){
    const zone=zones[(n.x>16?1:0)+(n.z<-38?2:0)];
    const post=labels.get(n.id);
    g.floor(n.x,.012,n.z,6.988,6.988,n.id%2?0x43545c:0x4a5d63);
    for(let i=-1;i<=1;i++){
      g.floor(n.x+i*2.33,.015,n.z,2.29,6.905,i?0x495d62:0x53676b);
      g.floor(n.x+.56*i,.018,n.z+1.33*i,.61,.087,0x3c5458);
    }
    if(!post)arch(facade(g,n,n.i%2?1:0,n.i%2?0:1),zone[2]);
    let labelled=false;
    for(const [ux,uz] of sides){
      const adjacent=drainTile(n.x+tile*ux,n.z+tile*uz);
      if(adjacent)continue;
      const w=facade(g,n,ux,uz);
      wallFace(w,n,zone);
      if(!post)continue;
      if(post.shaft?.ux===ux&&post.shaft.uz===uz)steps(w,post.shaft);
      else if(post===drainStart&&uz===-1)intake(w);
      else if(!labelled){
        labelled=true;
        // Repeated junction references correspond to the folded paper plan.
        const label=post.code;
        w.paint(0,1.42,3.421,2.4,1.15,ink);
        w.paint(0,1.43,3.416,2.38,.09,zone[2]);
        sign(w,0,1.681,3.405,label,.139,paper);
        w.paint(0,3.23,3.41,1.94,.24,ink);
        w.paint(0,3.28,3.4,1.72,.127,paper);
        w.floor(0,.042,3.07,1.36,.079,zone[2]);
      }
    }
  }
}

export function drainProps(prop){
  // One movable lid suffices, since only the ladder being used is open.
  const cover=prop(g=>{
    g.box(0,0,0,2.33,.16,2.06,ink);
    for(let i=-3;i<=3;i++)g.box(.25*i,-.05,0,.119,.078,1.91,0x536b73);
  },0,5.33,0,'Sliding cover');
  const beacon=prop(g=>{
    for(const d of [-1,1])g.box(d*.65,0,0,1.14,.14,.19,d===1?0x5dc3ff:0xff5a43);
  },0,3.98,drainStart.z-3.29,'Search lights');
  return s=>{
    const move=s.jail?.transition||s.shaftMove;
    const m=move?.kind==='ladder'?shaftForCode(move.code):shaftNear(s);
    beacon.enabled=Boolean(s.jail?.pursuit||move?.kind==='pursuit');
    if(beacon.enabled)beacon.setLocalPosition(.77*Math.sin(s.time*12),3.98,drainStart.z-3.29);
    cover.enabled=!!m;
    if(!m)return;
    const u=Math.min(2.5,Math.max(0,((s.jail?.climbY||move?.climbY||0)-.4)*1.86));
    cover.setLocalPosition(m.x-m.ux*.48+m.uz*u,5.33,m.z-m.uz*.48-m.ux*u);
    cover.setLocalEulerAngles(0,m.heading*180/Math.PI,0);
  };
}

export function cellPoster(prop) {
  // A travel print over cracked brick and an actual spoon on the counter.
  const posterMesh=prop(g=>{
    g.box(0,0,0,.045,1.91,1.6,0xf6ddaf);
    g.box(.03,.32,0,.025,1.49,1.42,0x39637e);
    for(let i=0;i<6;i++)g.box(.061,.325+i*.18,0,.009,.179,1.43,[0x224961,0x278579,0x7fc5ae,0xf9ba65,0xe68a67,0xd76762][i]);
    for(let i=-3;i<=3;i++){
      const d=.049*Math.max(0,Math.abs(i)-1);
      g.box(.082,1.098+i*.051,.25,.025,.05,.38-2*d,0xffe2a4);
      g.box(.105,.57,i*.193,.021,.099+Math.abs(Math.sin(i*6.8))*.38,.194,0x243b56);
    }
    for(const d of [-1,1])g.box(.032,1.87,.67*d,.018,.19,.088,0xdaa960);
    g.box(.043,.17,.2,.02,.039,.92,rust);
    g.box(.043,.093,.36,.02,.038,.6,rust);
  },-8.24,.13,poster.z,'Westkai travel print');
  // The top two pins stay in the same place. When lifted, the print
  // folds back on itself just above the tallest playable opening.
  const folded=prop(g=>{
    g.box(0,0,0,.045,.336,1.6,0xf6ddaf);
    g.box(.032,.033,0,.024,.253,1.42,0x39637e);
    g.box(.059,.08,0,.03,.056,1.42,0xd76762);
    g.box(.063,.05,.25,.034,.071,.3,0xffe2a4);
    g.box(.066,0,0,.12,.107,1.61,0xc39b73);
    g.box(.108,.064,0,.046,.052,1.58,0xffe8b8);
    for(const d of [-1,1])g.box(.032,.296,.67*d,.018,.19,.088,0xdaa960);
  },-8.24,1.704,poster.z,'Pinned poster roll');
  const hole=prop(g=>{
    // Keep the shaft face behind the broken bricks. Adjacent sections have
    // no overlapping faces, even at the smallest stage of the opening.
    const edges=[.37,.52,.635,.67,.61,.51,.34];
    for(let i=0;i<edges.length;i++){
      const half=edges[i],y=i*.2;
      g.box(.055,y,0,.049,.2,half*2,0x0b1725);
      for(const side of [-1,1]){
        const d=.087+.025*((i+side+2)%3);
        g.box(.083,y,side*(half-.025),.115,.192,d,side*(i%2?1:-1)>0?0x9e755d:0x725b56);
      }
    }
    for(const side of [-1,0,1])g.box(.087,1.31,side*.23,.11,.105,.216,0xa47d63);
    for(let i=0;i<5;i++)g.box(.094,.13+i*.113,Math.sin(i*7)*.13,.02,.022,.16,i%2?0x278479:0x1a4452);
    for(const side of [-1,1]){
      for(let i=0;i<4;i++){
        g.box(.043,.96+.095*i,side*(.55-.067*i),.035,.095,.075,ink);
        g.box(.047,.47-.067*i,side*(.7+.053*i),.039,.067,.059,ink);
      }
    }
  },-8.35,.16,poster.z,'Loose brickwork');
  const spoon=prop(g=>{
    g.box(0,0,0,.052,.047,.43,paper);
    g.box(0,0,-.23,.165,.052,.16,0xc8e4e8);
    g.box(0,.045,-.23,.116,.022,.106,0x70959d);
  },4.48,.875,-6.28,'Borrowed spoon');
  const crumbs=prop(g=>{
    for(let i=0;i<6;i++){
      const d=.028+.013*(i%3);
      g.box(Math.sin(i*4.67)*.084,Math.cos(i*4.15)*.073,Math.sin(i*2.12)*.166,d,.82*d,d,i%2?0xc4845e:paper);
    }
  },-8.13,0,poster.z,'Plaster chips');
  return s=>{
    const c=s.jail,exposed=c.exposed||c.transition?.kind==='burrow';
    const progress=c.dug/60,size=.28+.72*progress;
    hole.enabled=!!exposed;
    if(exposed){
      hole.setLocalScale(1,size,size);
      hole.setLocalPosition(-8.35,.16+.31*(1-progress),poster.z+.19*(1-progress));
    }
    posterMesh.enabled=!exposed;
    folded.enabled=!!exposed;
    spoon.enabled=!c.spoon;
    const fall=digBeat(c)%1*2;
    crumbs.enabled=!!c.digging&&!s.stillCuts&&fall>0&&fall<1;
    if(crumbs.enabled){
      const spread=.25+.88*fall;
      crumbs.setLocalScale(spread,spread,spread);
      crumbs.setLocalPosition(-8.21+.16*fall,.63+.09*fall-.68*fall*fall,poster.z+.24+.11*fall);
    }
  };
}

export function drainView(s,portrait){
  const move=s.jail?.transition||s.shaftMove;
  // This is a work view, not a timed cut. With motion disabled, keep the
  // stationary angle so first-person players can still see the tool.
  if(s.jail?.digging){
    const age=Math.max(0,s.time-(s.jail.digAt??s.time));
    const t=s.stillCuts||s.cutMode==='off'?1:Math.min(1,age*.98);
    const u=t*t*(3-2*t);
    return {eye:[-6.27-.56*u,1.38,4.58],aim:[-7.83,.92,poster.z+.06],fov:51+portrait*13};
  }
  if(s.cutMode==='off')return null;
  if(!move)return null;
  if(move.kind==='burrow'){
    const u=s.stillCuts?0:Math.min(1,(s.jail.elapsed-move.at)/1.15);
    return {eye:[-6.72+.85*u,1.2-.56*u,4.02-.86*u],aim:[-8.06,.74,poster.z],fov:55+portrait*13};
  }
  if(move.kind==='pursuit'){
    const t=Math.min(1,(s.jail.elapsed-move.at)/searchShot),pan=s.stillCuts?.5:t;
    return {eye:[2.37-.56*pan,1.16+pan*.42,drainStart.z+1.52+pan*1.52],
      aim:[.05,1.18+.29*pan,drainStart.z-2.24+1.69*t],fov:49+portrait*12};
  }
  if(move.kind==='ladder') {
    const m=shaftForCode(move.code),h=s.jail?.climbY||move.climbY||0;
    return {eye:[m.source.x+1.97*m.uz-1.31*m.ux,1.42+(s.stillCuts?0:h*.36),
      m.source.z-1.97*m.ux-1.31*m.uz],aim:[m.x-m.ux*.57,1.36+(s.stillCuts?.8:h*.85),m.z-m.uz*.57],
      fov:54+portrait*11};
  }
  return null;
}
