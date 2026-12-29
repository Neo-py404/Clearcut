import { terrainHeight } from './island.mjs';
import { coastVisuals } from './island-jobs.mjs';

// Transient dispatch props are separate from the streamed terrain. Each uses
// one vertex-colour batch and no additional textures, lights or shadow pass.
const ink=0x223552, red=0xf25442, gold=0xffc03c, white=0xfff3cf;
const mint=0x44edc3, teal=0x267b86, brown=0x92553a, skin=0xc78a63;
const circle=Math.PI*2;
function ring(g,r,width,y,c,vertical=false,n=16) {
  const point=(i,radius)=>{
    const a=circle*i/n, u=Math.sin(a)*radius,v=Math.cos(a)*radius;
    return vertical ? [0,y+u,v] : [u,y,v];
  };
  for(let i=0;i<n;i++) {
    g.quad(point(i,r),point(i+1,r),point(i+1,r-width),point(i,r-width),i%4<2?c:white);
  }
}
function lantern(g,c) {
  g.box(0,-.12,0,.9,.47,.9,ink);
  g.box(0,.32,0,.76,.94,.76,c,.65);
  g.box(0,.78,0,.79,.24,.79,white);
  g.box(0,1.25,0,.56,1.06,.56,ink);
  g.box(0,2.26,0,.92,.13,.92,gold);
  g.box(0,2.4,0,.68,.72,.68,c);
  g.box(0,3.12,0,.93,.15,.93,ink);
  g.box(0,3.26,0,.24,.2,.24,white);
}
function fieldKit(g,c,radio) {
  g.box(0,.08,0,1.08,.68,.75,ink);
  g.box(0,.17,0,1.14,.49,.78,c);
  g.box(0,.75,0,1.11,.13,.79,c);
  for(const s of [-1,1]) {
    g.box(s*.33,.12,0,.11,.78,.81,gold);
    if(radio) {
      g.box(s*.38,.89,0,.056,.56+.49*s,.056,ink);
      g.box(s*.38,1.45+.49*s,0,.1,.09,.1,red);
    } else g.box(0,.49,s*.41,.2,.28,.09,ink);
  }
  if(radio) {
    g.box(0,.89,0,.44,.1,.28,ink);
    g.box(0,.995,0,.31,.04,.18,mint);
  }
}

export function coastMesh(Geometry,kind) {
  const g=new Geometry();
  switch(kind) {
    case 'swimmer':
      ring(g,1.37,.28,.15,red);
      g.box(0,-.13,0,.62,.65,.44,gold);
      g.box(0,.5,0,.45,.44,.44,skin);
      g.box(0,.86,0,.49,.2,.47,ink);
      g.box(.42,.21,0,.19,.88,.21,skin);
      g.box(.42,1.05,0,.24,.29,.27,red);
      g.box(.28,1.09,0,.12,.12,.14,red);
      g.box(-.51,.15,0,.53,.18,.21,skin);
      for(const s of [-1,1]) g.box(.099*s,.71,-.223,.06,.06,.028,ink);
      break;
    case 'net':
      g.box(0,.035,0,2.25,.15,1.66,teal);
      for(const side of [-1,1]) {
        g.box(side*1.02,.08,0,.25,.39,1.83,gold);
        g.box(0,.09,side*.68,1.97,.33,.19,red);
      }
      for(let i=-2;i<=2;i++) g.box(.31*i,.17,0,.055,.09,1.26,white);
      for(let i=-1;i<=1;i++) g.box(0,.18,.33*i,1.94,.09,.063,white);
      break;
    case 'buoy': case 'cyan': case 'amber':
      lantern(g,kind==='buoy'?red:kind==='cyan'?mint:gold);
      ring(g,1.6,.16,.09,kind==='buoy'?red:kind==='cyan'?mint:gold);
      break;
    case 'green': case 'red': lantern(g,kind==='green'?mint:red); break;
    case 'flare':
      ring(g,4,.6,.19,gold);
      g.box(0,.03,0,.58,.81,.58,red);
      for(let i=0;i<7;i++) {
        const w=.48+i*.32;
        g.box(Math.sin(i*1.29)*w*.43,.8+i*(.73+.067*i),i*.19,w,.89+i*.19,w,
          i<2?gold:i<5?red:0xff9c70,.81);
      }
      break;
    case 'pad': ring(g,9,.6,.22,mint); break;
    case 'survey':
      ring(g,17,1.13,0,mint,true,28);
      for(const s of [-1,1]) {
        g.box(0,-.25,s*16,1.32,.56,7.2,gold);
        g.box(0,s*16-3.6,0,1.32,7.2,.56,gold);
      }
      break;
    case 'can': case 'flask': {
      const flask=kind==='flask',h=flask ? .79 : .58;
      g.box(0,.09,0,.38,h,.38,flask?red:gold);
      g.box(0,.19,0,.4,.15,.4,white);
      g.box(0,h+.09,0,.43,.07,.43,flask?ink:white);
      if(flask) {
        g.box(.29,.28,0,.082,.47,.1,ink);
        for (const y of [.28,.67]) g.box(.22,y,0,.18,.079,.1,ink);
      } else g.box(0,h+.16,.08,.13,.025,.11,ink);
      ring(g,.72,.075,.15,gold,false,8);
      break;
    }
    case 'bottle':
      g.box(0,.1,0,.36,.71,.36,teal);
      g.box(0,.39,0,.37,.25,.37,white);
      g.box(0,.81,0,.21,.22,.21,teal);
      g.box(0,1.03,0,.25,.09,.25,red);
      ring(g,.72,.075,.15,gold,false,8);
      break;
    case 'basket':
      g.box(0,.07,0,1.42,.86,.96,teal);
      g.box(0,.91,0,1.57,.12,1.1,gold);
      g.box(0,1.03,0,1.31,.02,.89,ink);
      for(const s of [-1,1]) g.box(0,.44,s*.48,1.44,.25,.03,white);
      break;
    case 'gull':
      g.box(0,.04,0,.47,.38,.86,white);
      g.box(0,.3,-.31,.34,.39,.36,white);
      g.box(0,.42,-.58,.13,.09,.24,gold);
      for(const s of [-1,1]) {
        g.box(.17*s,.56,-.39,.028,.065,.077,ink);
        g.box(.24*s,.16,.05,.13,.25,.63,0x97a8bc);
        g.box(.23*s,.19,.36,.15,.16,.28,ink);
      }
      break;
    case 'mail':
      g.box(0,.06,0,.18,1.3,.18,brown);
      g.box(0,1.3,0,.9,.6,.96,red);
      g.box(0,1.63,-.49,.64,.11,.05,ink);
      g.box(0,1.9,0,1.03,.12,1.12,gold);
      break;
    case 'chest': fieldKit(g,brown,false); break;
    case 'radio': fieldKit(g,teal,true); break;
  }
  return g;
}

export function createCoastArt(pc,app,outdoors,material,Geometry) {
  const pool=[];
  return function updateCoastArt(state) {
    const props=coastVisuals(state), t=state.time||0;
    for(let i=0;i<Math.max(props.length,pool.length);i++) {
      const p=props[i];
      if(!p) {
        if(pool[i].current) pool[i].current.enabled=false;
        continue;
      }
      const slot=pool[i]??={meshes:new Map(),current:null};
      let entity=slot.meshes.get(p.kind);
      if(!entity) {
        entity=coastMesh(Geometry,p.kind).render(pc,app,outdoors,'Küstenwache · '+p.kind,material);
        slot.meshes.set(p.kind,entity);
      }
      if(slot.current!==entity && slot.current) slot.current.enabled=false;
      slot.current=entity;
      entity.enabled=true;
      const bob=p.wave?Math.sin(t*2.35+i)*.056:0;
      const y=terrainHeight(p.x,p.z)+p.yOffset+bob;
      entity.setPosition(p.x,y,p.z);
      const angle=p.kind==='swimmer'?Math.atan2(p.x-state.x,p.z-state.z)*180/Math.PI:
        p.kind==='gull'?Math.sin(t*.91)*55:p.kind==='flare'?t*28:0;
      entity.setEulerAngles(p.wave?Math.cos(t*2.4)*3:0,angle,p.wave?Math.sin(t*2.13)*4:0);
    }
  };
}
