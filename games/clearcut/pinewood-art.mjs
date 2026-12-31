import { terrainHeight } from './island.mjs';
import { sign } from './city-art.mjs';
import { forestHerd, wildlifeRange, chimes } from './pinewood.mjs';
import { cabins, ranger, butcher, bell, mast } from './pinewood-sites.mjs';

const gold=0xffbd54,cream=0xffe6b6,teal=0x5ee4cc,ink=0x262638,rust=0xae5247;
const inkWood=0x432e38,oak=0x915039,bark=0x5a3934,moss=0x667c42;
const angle=180/Math.PI;
const darker=c=>((c&0xfefefe)>>1)+((c&0xfcfcfc)>>2);

// Tall firs have an irregular lower skirt, with blue shadows under each tier.
// The tree and its understorey disappear together when the trunk is felled.
export function pineTree(g,p,rich){
  const {x,y,z,h,pine:k}=p;
  const spread=h*(.161+(k%3)*.025);
  const turns=4,base=k===7?.43:k===8?.46:.29;
  const turn=(x*7.62+z*11.3)%6.28,dx=Math.sin(turn)*.4,dz=Math.cos(turn)*.32;
  const c=k===7?0xdfc2a2:0x724b3b;
  const crown=k===7?0x899e55:k===8?0xb37a42:k===3?0x4f906f:k===4?0x456d6b:0x3b785b;
  function ring(y1,y2,r1,r2,a,b,offset=0){
    const r=(i,r,u)=>{
      const t=turn+offset+Math.PI*i*.5,w=i===1?.87:i===2?1.09:1;
      return [x+Math.cos(t)*r*w+dx*u,y+h*u,z+Math.sin(t)*r*w+dz*u];
    };
    for(let i=0;i<turns;i++)g.quad(r(i,r1,y1),r((i+1)%4,r1,y1),r((i+1)%4,r2,y2),r(i,r2,y2),
      i<2?darker(a):a,i%2?darker(b):b);
  }
  ring(-.09,base+.17,.34,.16,k===7?0x685654:0x302735,c);
  ring(base-.04,base,.13,spread,0x172636,0x193439);
  if(!rich&&k<7){
    ring(base,.67,spread,spread*.24,0x16393d,crown);
    ring(.51,1,spread*.78,0,0x23514a,crown,.37);
  }else if(k<7){
    ring(base,.62,spread,spread*.3,0x16393d,crown);
    ring(.51,.79,spread*.82,spread*.18,0x1b403f,crown,.53);
    ring(.67,1,spread*.58,0,0x23514a,crown,.29);
  }else{
    ring(base,.72,spread,spread*(k===7?.8:1.13),0x384739,crown);
    ring(.72,1,spread*(k===7?.8:1.13),0,crown,k===7?0xabb868:0xe3ae5d);
  }
  // Fern fans and broken spurs use a single folded quad per frond.
  if(rich){
    const sx=x+Math.cos(turn)*.68,sz=z+Math.sin(turn)*.68,sy=terrainHeight(sx,sz);
    for(let j=0;j<(rich?5:3);j++){
      const a=turn+j*2.3,l=.39+.09*(j%3),u=Math.cos(a)*l,v=Math.sin(a)*l;
      g.quad([sx,sy-.15,sz],[sx+u*.5-v*.25,sy+.24,sz+v*.5+u*.25],
        [sx+u,sy+l,sz+v],[sx+u*.5+v*.19,sy+.26,sz+v*.5-u*.19],0x183a36,j%2?0x8aa34d:0x59a05c);
    }
    for(const side of [-1,1]){
      const m=h*(.18+.049*side);
      g.quad([x-.14,y+m,z],[x+.14,y+m-.12,z],[x+side*.91,y+m+.31,z+.31],[x+side*.95,y+m+.4,z+.36],inkWood,c);
    }
  }
}

// Follow the old terrain rather than flattening it under the stairs. Boards
// break at short intervals, including on the steep radio ridge.
function landing(g,s){
  const {x,z,facing:f}=s;
  const floor=(u,v,raise=.036)=>{
    const a=x+u,b=z+f*v;
    return [a,terrainHeight(a,b)+raise,b];
  };
  for(let i=0;i<9;i++){
    const v=-1.4+i*.37;
    const shade=[0x713f30,0x784939,0x86533a][i%3];
    for(let j=-2;j<2;j++){
      const u=j*1.02,tint=i>6?0x995936:shade;
      g.quad(floor(u,v),floor(u+1.02,v),floor(u+1.02,v+.35),floor(u,v+.35),darker(shade),tint);
    }
  }
  for(const side of [-1,1]){
    for(let j=0;j<8;j++){
      const u=(2.33+.14*(j%3))*side,v=1.73-.093*j;
      const h=.36+Math.sin(j*8.13)*.21;
      g.quad(floor(u,v,-.095),floor(u+.1*side,v+.19,.18),floor(u+.27*side,v+.16,h),floor(u,v+.13,.09),
        0x193733,j%2?0x7c994e:0x5f954e);
    }
  }
}

export function booth(g,s,rich){
  landing(g,s);
  const {x,y,z,facing:f}=s;
  const pt=(u,v,w)=>[x+u,y+v,z+w*f];
  const box=(u,v,w,width,height,depth,color,shade=.83)=>g.box(x+u,y+v,z+w*f,width,height,depth,color,shade);
  const panel=(u,v,w,width,height,c,top=c)=>g.quad(pt(u-width/2,v,w),pt(u+width/2,v,w),
    pt(u+width/2,v+height,w),pt(u-width/2,v+height,w),c,top);
  const window=(side)=>{
    const pane=(v,w,height,depth,color,delta)=>g.quad(pt(side*(2.21+delta),v,w-depth/2),pt(side*(2.21+delta),v,w+depth/2),
      pt(side*(2.21+delta),v+height,w+depth/2),pt(side*(2.21+delta),v+height,w-depth/2),color);
    pane(.83,0,1.46,1.74,inkWood,.021);
    pane(1.01,0,1.12,1.41,s.accent,.034);
    pane(1.01,0,1.12,.092,bark,.052);
    pane(1.57,0,.103,1.45,bark,.052);
    box(2.31*side,.88,0,.35,.116,1.93,oak);
  };

  // Rock footings run below grade, so the old slope and all path heights stay intact.
  box(0,-1.84,-1.56,4.48,4.62,.23,oak,.24);
  for(const side of [-1,1]){
    box(2.1*side,-1.84,.05,.22,4.62,3.3,0x885141,.28);
    box(2.1*side,-1.53,.04,.27,1.71,3.37,0x58505a);
    panel(side*1.945,.02,-1.41,.19,2.73,inkWood);
    for(const j of [-1,1])box(2.085*side,-1.25,1.574*j,.34,4.12,.34,bark);
    window(side);
    if(rich)for(let i=1;i<=7;i++){
      const v=.15+i*.32;
      g.quad(pt(side*2.223,v,-1.54),pt(side*2.223,v,1.58),pt(side*2.223,v+.038,1.58),pt(side*2.223,v+.038,-1.54),bark);
      panel(0,v,-1.433,4.02,.043,inkWood);
    }
  }
  box(0,-1.33,-1.56,4.47,1.47,.29,0x544652);
  // The rear retains its own windows, so the hut reads from both approaches.
  for(const u of [-1.13,1.13]){
    panel(u,1.04,-1.69,1.21,1.21,bark);panel(u,1.17,-1.705,.97,.95,s.accent);
    panel(u,1.18,-1.719,.08,.95,inkWood);panel(u,1.62,-1.72,.99,.075,inkWood);
  }
  const roof=s.roof;
  for(const side of [-1,1]){
    const edge=side*2.64;
    g.quad(pt(edge,2.68,-2.14),pt(edge,2.68,2.14),pt(0,4.43,2.14),pt(0,4.43,-2.14),
      side<0?darker(roof):roof,side<0?roof:s.accent);
    g.quad(pt(edge,2.54,-2.14),pt(edge,2.54,2.14),pt(0,4.29,2.14),pt(0,4.29,-2.14),inkWood,darker(roof));
    box(edge,2.53,0,.13,.19,4.39,inkWood);
    for(const end of [-1,1]){
      const w=2.15*end;
      g.quad(pt(edge,2.52,w),pt(edge,2.71,w),pt(0,4.45,w),pt(0,4.27,w),bark,s.accent);
      const d=1.62*end;
      g.quad(pt(2.11*side,2.71,d),pt(0,2.71,d),pt(0,4.31,d),pt(0,4.31,d),bark,oak);
    }
    if(rich)for(let i=-3;i<=3;i++){
      const w=i*.55;
      g.quad(pt(edge,2.7,w),pt(edge,2.7,w+.041),pt(0,4.45,w+.041),pt(0,4.45,w),darker(roof),roof);
    }
  }
  box(0,4.34,0,.19,.14,4.48,inkWood);
  box(0,2.53,1.83,4.88,.23,.33,bark);
  box(0,2.47,2.03,3.29,.56,.18,ink);
  const title=s===butcher?'FINK':s===ranger?'FORST':s===mast?'FUNK':'GLOCKE';
  sign(g,x,y+2.548,z+f*2.139,title,.076,cream,f);
  if(s!==mast){
    box(1.22,2.72,-.85,.54,1.71,.48,0x4a4654);
    box(1.22,4.43,-.85,.68,.17,.65,0x998273);
    box(1.22,4.602,-.85,.49,.015,.46,ink);
  }
  // Warm lamps and a distinct badge remain legible from the road.
  for(const side of [-1,1]){
    box(side*2.05,2.11,1.89,.26,.35,.29,0xffb254);
    box(side*2.05,2.45,1.89,.34,.09,.39,inkWood);
    box(side*2.05,2.04,1.89,.32,.082,.35,inkWood);
  }
  if(s===butcher)market(box,panel);
  if(s===mast)relay(g,pt,box,panel);
  if(s===bell)chamber(g,pt,box,panel);
  if(s===ranger)station(g,pt,box,panel);
}

function station(g,pt,box,panel){
  // Map pins, contour bands, an open guestbook and a pair of binoculars.
  box(0,-.49,-.88,3.96,1.29,1.1,bark);
  box(0,.8,-.88,4,.11,1.22,0xc8814e);
  panel(0,1.09,-1.404,2.48,1.38,inkWood);
  panel(0,1.16,-1.386,2.33,1.25,0xc7cd8a,cream);
  for(const u of [-.74,.1,.79]){
    const k=u<0?.61:u<.6?.4:.76;
    g.quad(pt(u-.38,1.21,-1.37),pt(u+.38,1.21,-1.37),pt(u,1.21+k,-1.37),pt(u,1.21+k,-1.37),0x325b59,moss);
    panel(u,1.22+k,-1.357,.11,.11,rust);
  }
  panel(-.1,2.19,-1.366,.78,.07,bark);
  for(const side of [-1,1]){
    box(side*.195,.91,-.67,.38,.06,.46,cream);
    box(-1.05+side*.1,.905,-.8,.154,.17,.47,ink);
    box(-1.05+side*.1,.927,-.575,.14,.14,.06,teal);
  }
  box(1.32,.91,-.8,.36,.5,.36,0xb96545);
  box(1.32,1.41,-.8,.31,.12,.31,ink);
  for(const side of [-1,1]){
    const u=1.67*side;
    panel(u,1.04,-1.399,.4,1.43,inkWood);
    panel(u,1.25,-1.37,.1,.95,teal);
    for(let t=0;t<3;t++)panel(u,1.8+t*.19,-1.36,.46-t*.11,.15,0x91bc73);
  }
}

function market(box,panel){
  // Red canvas awning, butcher's block, scale, links and paper-wrapped cuts.
  for(let i=-5;i<=5;i++){
    panel(i*.32,2.24,2.02,.32,.25,i%2?cream:rust);
    panel(i*.32,2.17,2.02,.22,.085,i%2?cream:rust);
  }
  box(0,-.4,1.06,3.97,1.27,.58,0x793844);
  box(0,.87,1.06,4.02,.12,.69,cream);
  panel(0,.11,1.361,3.86,.67,rust,0xcc6250);
  for(const side of [-1,1]){
    panel(side*1.38,.41,1.38,.72,.09,cream);
    box(side*1.4,-.08,-1.18,1.16,1.44,.47,0x574240);
    box(side*1.4,1.35,-1.18,1.19,.08,.52,oak);
    for(let j=0;j<3;j++){
      const u=side*(.89+j*.4);
      box(u,2.11,-1.19,.06,.42,.06,ink);
      box(u,1.61,-1.19,.2,.52,.21,j%2?0x7c3845:rust);
      panel(u,1.86,-1.073,.21,.076,cream);
    }
  }
  box(0,.31,1.385,.77,.32,.05,0xffdfac);
  box(.1,.36,1.429,.36,.21,.046,0xc5554e);
  box(-.19,.395,1.429,.14,.14,.046,0xf5ab88);
  for(let k=0;k<3;k++){
    box(.74+k*.41,.99,1.04,.34,.15,.42,k===0?cream:0xdf7663);
    box(.74+k*.41,1.14,1.04,.053,.022,.44,cream);
  }
  box(-1.15,.99,1.045,.55,.25,.44,0x36736e);
  box(-1.15,1.23,1.045,.72,.068,.48,0x8cb3b1);
  panel(-1.15,1.027,1.275,.34,.12,ink);panel(-1.15,1.068,1.293,.22,.033,teal);
  // Fink's hat and apron mirror the proportions of the town's voxel cast.
  box(0,.5,.19,.62,.83,.41,0xeddbb9);
  box(0,.72,.392,.43,.52,.05,0x417571);
  box(0,1.31,.23,.5,.45,.47,0xbd6e48);
  box(0,1.39,.274,.48,.33,.42,0xf5b284);
  box(0,1.737,.212,.51,.2,.51,cream);
  box(0,1.91,.212,.62,.13,.55,0xffefd3);
  box(0,1.741,.212,.53,.073,.53,rust);
  panel(0,1.406,.498,.32,.06,inkWood);
  box(0,1.446,.49,.107,.087,.08,0xd77a52);
  for(const side of [-1,1]){
    box(side*.352,.99,.28,.19,.29,.29,rust);
    box(side*.352,.925,.582,.169,.17,.52,0xf3aa73);
    box(side*.352,.925,.855,.19,.184,.16,cream);
    panel(side*.122,1.542,.492,.112,.108,cream);
    panel(side*.102,1.544,.504,.055,.087,ink);
    panel(side*.119,1.673,.504,.147,.04,bark);
    panel(side*.14,1.04,.432,.071,.29,0x417571);
  }
}
function chamber(g,pt,box,panel){
  const brass=0xf8ac39;
  box(0,-.5,-.96,3.96,1.15,1.15,oak);
  box(0,.63,-.96,4,.075,1.23,inkWood);
  box(0,2.72,.23,.152,1.22,.164,bark);
  box(0,2.43,.23,.78,.18,.29,oak);
  box(0,2.14,.23,.14,.31,.16,gold);
  const edge=(k,r,y)=>pt(Math.cos(k*Math.PI*.25)*r,y,.23+Math.sin(k*Math.PI*.25)*r);
  for(let k=0;k<8;k++){
    g.quad(edge(k,.41,1.59),edge(k+1,.41,1.59),edge(k+1,.21,2.18),edge(k,.21,2.18),
      k%3?0xa95623:0x874025,k%4===1?cream:brass);
    g.quad(edge(k,.51,1.5),edge(k+1,.51,1.5),edge(k+1,.41,1.59),edge(k,.41,1.59),brass,0xcd7421);
  }
  box(0,1.37,.23,.15,.18,.15,inkWood);
  box(0,.74,.23,.045,.65,.047,cream);
  box(0,.69,.23,.14,.104,.14,rust);
  for(const side of [-1,1]){
    panel(1.47*side,.77,-1.394,.61,1.58,inkWood,ink);
    for(let j=0;j<3;j++)panel(1.47*side,.99+.37*j,-1.37,.09*(j+1),.23,0xe47845);
    box(1.42*side,.7,-.68,.12,.31,.12,cream);
    box(1.42*side,1.01,-.68,.067,.089,.07,gold);
  }
}
export const lamps=[0xffa751,teal,0xd6a2ff];
function relay(g,pt,box,panel){
  // Counter positions map to the three playable keys under the aerial.
  box(0,-1.35,.68,3.93,2.1,.73,0x354051);
  box(0,.75,.68,3.96,.18,.77,0x1d283f);
  for(let i=0;i<3;i++){
    const x=(i-1)*1.31;
    box(x,.93,.67,1.06,.64,.58,0x495b6a);
    panel(x,1.02,.977,.887,.45,ink);
    for(let k=0;k<=i;k++)panel(x+(k-i/2)*.19,1.105,.992,.114,.251,lamps[i]);
    box(x,.87,1.09,.43,.114,.25,lamps[i]);
    panel(x,.25,1.057,1,.315,0x63818a);
    panel(x,.39,1.077,.79,.064,ink);
  }
  for(const k of [-1,1]){
    box(k*.41,3.6,-.6,.108,4.61,.12,ink);
    for(let i=0;i<5;i++){
      const v=4.18+i*.77;
      g.quad(pt(k*.414,v,-.6),pt(k*.414,v+.09,-.6),pt(-k*.414,v+.86,-.6),pt(-k*.414,v+.77,-.6),i%2?cream:rust);
    }
  }
  box(0,8.08,-.6,1.07,.19,.27,cream);
  box(0,8.22,-.6,.15,2.55,.17,ink);
  for(let i=0;i<4;i++)box(0,8.49+i*.593,-.6,2.39-i*.56,.115,.14,i%2?cream:rust);
  box(0,10.73,-.6,.34,.21,.32,0xff4e3b);
  box(0,1.22,-.74,1.58,.94,.422,0x272638);
  panel(0,1.31,-.51,1.33,.7,0x135352,0x286168);
  for(let n=0;n<9;n++)panel(-.5+n*.13,1.59+Math.sin(n*2)*.1,-.484,.131,.054,teal);
}


// One low-poly body, a neck pivot, and diagonal pairs of legs. Shared pivots
// allow a real four-foot walk without uploading a new mesh each frame.
export function animalMeshes(Geometry,den){
  const body=new Geometry(),head=new Geometry(),legs=[new Geometry(),new Geometry()];
  const boar=den.kind==='boar',white=den.rescue;
  const fur=white?0xf6ead0:boar?0x85543c:den.kind==='doe'?0xd98744:0xbc6933;
  const shade=white?0xb5bec1:boar?0x573543:0x813f2a;
  const belly=white?0xfff9e1:boar?0xc07d50:0xf2bc7e;
  const hip=boar?.465:.805;
  const box=(u,v,w,a,b,c,t)=>body.box(u,v,w,a,b,c,t,.73);
  const face=(u,v,w,a,b,c,t)=>head.box(u,v,w,a,b,c,t,.83);
  const neck=boar?[0,.61,.36]:[0,1.01,.329];
  if(boar){
    box(0,.345,0,.61,.446,1.16,fur);
    box(0,.525,.161,.55,.379,.76,shade);
    box(0,.813,.171,.174,.126,.69,0x372839);
    box(0,.37,-.39,.56,.374,.477,fur);
    box(0,.664,-.642,.066,.132,.146,shade);
    face(0,-.227,.279,.442,.463,.5,fur);
    face(0,-.237,.512,.303,.241,.344,shade);
    face(0,-.229,.678,.245,.176,.088,0xc97b69);
    for(const k of [-1,1]){
      face(.215*k,.127,.247,.136,.231,.093,shade);
      face(.221*k,.026,.402,.045,.082,.087,ink);
      face(.221*k,.069,.42,.05,.03,.041,gold);
      face(.067*k,-.173,.72,.041,.073,.052,inkWood);
      face(.167*k,-.246,.614,.055,.174,.066,cream);
    }
  }else{
    box(0,.691,0,.462,.474,1.056,fur);
    box(0,.663,-.388,.48,.48,.436,fur);
    box(0,.745,-.59,.247,.321,.079,cream);
    box(0,.633,.087,.398,.111,.66,belly);
    box(0,.94,-.45,.22,.107,.328,belly);
    box(0,.702,.383,.42,.432,.364,shade);
    for(const side of [-1,1])for(let j=0;j<(den.kind==='doe'?5:2);j++){
      box(side*.232,.964+j%2*.087,-.146+j*.092,.025,.053,.06,belly);
    }
    // A tapered, inclined neck keeps the head connected during the grazing arc.
    const ring=(h,x,z,d)=>[[-x,h,z-d],[x,h,z-d],[x,h,z+d],[-x,h,z+d]];
    const a=ring(-.093,.16,.016,.16),b=ring(.478,.105,.298,.11);
    for(let i=0;i<4;i++)head.quad(a[i],a[(i+1)%4],b[(i+1)%4],b[i],i===2?belly:shade,i===2?cream:fur);
    face(0,.319,.319,.32,.318,.317,fur);
    face(0,.282,.505,.218,.198,.257,belly);
    face(0,.361,.613,.208,.117,.112,ink);
    for(const side of [-1,1]){
      face(side*.164,.469,.381,.038,.082,.073,ink);
      face(side*.168,.515,.391,.042,.026,.033,cream);
      face(side*.191,.56,.204,.146,.176,.076,fur);
      face(side*.236,.687,.206,.107,.12,.065,fur);
      face(side*.205,.613,.245,.094,.077,.024,belly);
      if(den.kind==='stag'){
        const horn=white?0xffe4a4:0xf3ca8c;
        face(side*.124,.614,.289,.074,.229,.063,horn);
        face(side*.256,.802,.292,.312,.069,.067,horn);
        face(side*.386,.838,.259,.066,.211,.067,horn);
        face(side*.269,.821,.274,.056,.143,.065,horn);
        face(side*.475,.969,.246,.198,.059,.066,horn);
        face(side*.548,1.001,.245,.061,.12,.061,horn);
      }
    }
    if(white){
      face(0,.161,.143,.352,.093,.309,0x24898e);
      face(0,.13,.321,.119,.144,.092,gold);
    }
  }
  for(const side of [-1,1])for(const end of [-1,1]){
    const leg=legs[side===end?1:0],x=side*(boar?.201:.157),z=end*(boar?.39:.367);
    const radius=boar?.168:.133;
    leg.box(x,-hip*.47,z,radius,hip*.68,radius*1.26,fur,.68);
    leg.box(x,-hip+.06,z-end*.052,radius*.64,hip*.55,radius*.77,shade);
    leg.box(x,-hip-.021,z-end*.052+.018,radius*.83,.101,radius*1.21,ink);
  }
  const shadow=new Geometry();
  for(let j=0;j<8;j++){
    const point=(i,r)=>[Math.cos(i*Math.PI*.25)*.44*r,0,Math.sin(i*Math.PI*.25)*.73*r];
    shadow.quad(point(j,.04),point(j+1,.04),point(j+1,1),point(j,1),0x222332,0x384333);
  }
  return {body,head,legs,neck,hip,shadow,scale:den.height/(boar?1:1.68)};
}

function animalRig(pc,app,group,mat,light,Geometry,den){
  const {body,head,legs,neck,hip,scale,shadow}=animalMeshes(Geometry,den);
  const name=den.name,fur=den.rescue?light:mat;
  const hull=new pc.Entity(name,app);
  group.addChild(hull);
  const spine=body.render(pc,app,hull,name+' · Rücken',fur);
  const base=shadow.render(pc,app,hull,name+' · Schatten',mat);
  base.setLocalPosition(0,.039,0);
  const look=head.render(pc,app,spine,name+' · Kopf',fur);
  look.setLocalPosition(...neck);
  const steps=legs.map(leg=>{
    const node=leg.render(pc,app,spine,name+' · Hufe',fur);
    node.setLocalPosition(0,hip,0);
    return node;
  });
  hull.setLocalScale(scale,scale,scale);
  return {hull,animate(a,time,released){
    const running=released>0;
    const power=running?1:Math.min(1,a.speed*1.22);
    const phase=running?time*13:a.stride;
    const gait=power*Math.sin(phase),roll=Math.min(1,a.age/.53);
    const fall=roll*roll*(3-2*roll);
    const turn=running?1.78:a.heading;
    const rise=power*(.023-.027*Math.cos(phase*2))+(running?.087:0);
    const drop=den.kind==='boar'?.282:.234;
    const x=a.x+(running?released*1.88:0),z=a.z;
    const u=Math.sin(turn)*.48,v=Math.cos(turn)*.48;
    const pitch=-Math.atan((terrainHeight(x+u,z+v)-terrainHeight(x-u,z-v))/.96)*angle;
    const lean=Math.atan((terrainHeight(x+v,z-u)-terrainHeight(x-v,z+u))/.96)*angle;
    hull.setPosition(x,running?terrainHeight(x,z):a.y,z);
    hull.setEulerAngles(0,turn*angle,0);
    base.setLocalEulerAngles(pitch,0,lean);
    base.setLocalScale(1+fall*.6,1,1);
    spine.setLocalPosition(0,rise+.004+fall*drop,0);
    spine.setLocalEulerAngles(pitch*.88-Math.sin(phase*2)*power*1.7,0,lean*.8-fall*94);
    const graze=Math.max(0,Math.sin(time*1.48+den.x))*(1-power);
    look.setLocalEulerAngles(6+graze*(den.kind==='boar'?26:54)-power*4,
      Math.cos(time*1.36+den.z)*(den.rescue?19:11),fall*-7);
    steps[0].setLocalEulerAngles(22*gait,0,0);
    steps[1].setLocalEulerAngles(-22*gait,0,0);
  }};
}

function nightLights(g,s){
  const {x,y,z,facing:f}=s;
  for(const side of [-1,1]){
    g.box(x+side*2.054,y+2.128,z+f*1.897,.271,.28,.304,0xffec9f);
    // Back-lit cabin windows. Draw only their four panes, not the frame.
    for(const j of [-1,1])for(const i of [-1,1]){
      const u=x+side*2.252,a=y+1.314+.317*(i+1),w=z+j*.376;
      g.quad([u,a-.215,w-.299],[u,a-.215,w+.299],[u,a+.214,w+.299],[u,a+.214,w-.299],0xff9538,s.accent);
    }
  }
  if(s===mast)g.box(x,y+10.739,z-.6,.35,.211,.33,0xff622f);
  if(s===bell)for(const side of [-1,1])g.box(x+1.42*side,y+1.014,z-.68,.075,.15,.083,0xffdb68);
  if(s===ranger)g.box(x+1.32,y+1.01,z+.8,.371,.323,.37,0xffcf76);
}

function fireflies(g,site){
  // Distant fireflies share a single small, low-frequency drift.
  for(let i=0;i<25;i++){
    const a=i*2.39,r=5.9+Math.sin(i*7)*3.23;
    const x=site.x+r*Math.sin(a),z=site.z+r*Math.cos(a);
    const y=terrainHeight(x,z)+1.62+Math.cos(i*1.1);
    const u=.022+.014*Math.sin(i*.83);
    g.quad([x-u,y,z+u],[x,y+u,z],[x+u,y,z-u],[x,y-u,z],0x92dba5,0xffeb87);
  }
}

export function createForest(pc,app,parent,mat,light,Geometry){
  const animals=new Map(),fixtures=new Map(),buildings=new Map();
  let near=false,cursor;
  return function updateForest(s,radius){
    const range=wildlifeRange(s);
    const herd=forestHerd(s,range);
    const draw=Math.min(116,Math.max(67,radius+16));
    const here=!s.interior&&s.x>530-draw&&s.x<652+draw&&s.z>280-draw&&s.z<442+draw;
    if(!herd&&!near&&!here)return;
    near=!!herd||here;
    const time=s.time,cue=s.pinewood?.cue;
    for(const creature of animals.values())if(!herd)creature.hull.enabled=false;
    if(herd)for(const a of herd){
      const release=a.den.rescue&&cue?.id==='release'?Math.max(.001,time-cue.at):0;
      const enabled=(a.visible||release>0&&release<1.71)&&
        (a.x-s.x)**2+(a.z-s.z)**2<range*range;
      let rig=animals.get(a.id);
      if(!rig&&enabled){
        rig=animalRig(pc,app,parent,mat,light,Geometry,a.den);
        animals.set(a.id,rig);
      }
      if(!rig)continue;
      rig.hull.enabled=enabled;
      if(enabled)rig.animate(a,time,release);
    }
    for(const site of cabins){
      const distance=Math.max(Math.abs(site.x-s.x),Math.abs(site.z-s.z));
      // Each small shop has an independent bound. Keep the counters and
      // fittings out of the large terrain mesh and cull them behind the fog.
      const loaded=near&&distance<(s.scoped?190:draw);
      let hut=buildings.get(site);
      if(!hut&&loaded){
        const shell=new Geometry();booth(shell,site,true);
        hut=shell.render(pc,app,parent,site.name,mat);
        buildings.set(site,hut);
      }
      if(hut)hut.enabled=loaded;
      const close=near&&s.night&&distance<59;
      let lamps=fixtures.get(site);
      if(!lamps&&close){
        const fill=new Geometry(),dots=new Geometry();
        nightLights(fill,site);fireflies(dots,site);
        lamps={light:fill.render(pc,app,parent,'Waldlaternen',light),
          dots:dots.render(pc,app,parent,'Leuchtkäfer',light)};
        fixtures.set(site,lamps);
      }
      if(!lamps)continue;
      lamps.light.enabled=close;
      lamps.dots.enabled=close&&Math.hypot(s.x-site.x,s.z-site.z)<19;
      if(lamps.dots.enabled)lamps.dots.setPosition(.36*Math.sin(time),.27*Math.cos(time*.82),.18*Math.sin(time*.81));
    }
    const playing=near&&s.pinewood?.step===2;
    const echo=playing&&cue?.id==='ring'&&time-cue.at<2.1;
    const radio=playing&&!echo&&Math.abs(s.x-mast.x)<26&&Math.abs(s.z-mast.z)<26;
    if(echo||radio){
      if(!cursor){
        const g=new Geometry();
        g.box(0,0,0,.34,.098,.077,0xffde65);
        g.box(0,-.093,0,.19,.093,.077,gold);
        g.box(0,-.161,0,.073,.069,.077,gold);
        cursor=g.render(pc,app,parent,'Funkton',light);
      }
      const note=chimes[echo?Math.floor((time-cue.at)/.7):s.pinewood.dial]-1;
      cursor.setPosition(echo?bell.x+note: mast.x+note*1.31,
        (echo?bell.y+2.23:mast.y+2.34)+Math.sin(time*7.4)*.064,echo?bell.z+.68:mast.z+1.26);
    }
    if(cursor)cursor.enabled=echo||radio;
  };
}
