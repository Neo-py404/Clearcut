// Closed, faceted crowns. Latitude rings use the same vertices on both
// sides of each seam. Irregular profiles come from world position alone.
import {SURFACE,tagSurface} from './surface-detail.mjs';

const spring=[0x234744,0x397253,0x659954,0xa9bd62];
const lime=[0x254e46,0x417c50,0x77a44e,0xbccc66];
const rust=[0x763f40,0xaf593f,0xe28442,0xffbf61];
const cherry=[0x723b53,0xb85c78,0xeb90a0,0xffc9bb];
const spruce=[0x173946,0x226052,0x398068,0x78aa72];
const sea=[0x18464a,0x276659,0x439570,0x87b772];

function tint(rgb,amount) {
  const v=n=>Math.min(255,Math.round((rgb>>n&255)*amount));
  return v(16)<<16|v(8)<<8|v(0);
}

// A pointed end has one real triangle per sector. Pair adjacent sectors
// around their shared tip using the same diagonal as Geometry.quad.
// Leave the final odd sector as one triangle and one zero-area half.
function crownCap(g,tip,ring,lower,turn,tipInk,edgeInk) {
  const n=ring.length, sector=2*Math.PI/n;
  for(let k=0;k<n;k+=2){
    const end=Math.min(n,k+2);
    const a=ring[k],b=ring[(k+1)%n],c=ring[end%n];
    const light=.939+.104*Math.cos(turn+sector*(k+end)*.5-2);
    const edge=tint(edgeInk,light);
    g.quad(tip,lower?c:a,b,lower?a:c,tint(tipInk,light),edge);
    // Geometry groups colours 2+2. Just the apex needs the tip shade.
    if(g.colors)g.colors.copyWithin(-12,-8,-4);
  }
}

export function lathe(g,x,y,z,h,width,turn,sides,levels,palette,bend,noise,pairCaps=false) {
  const sector=2*Math.PI/sides;
  let previous;
  for(const [level,radius,color] of levels){
    const row=[];
    for(let k=0;k<sides;k++) {
      const a=turn+sector*k, wave=Math.sin(k*4.5+turn);
      const r=radius*width*(1+noise*wave);
      row.push([x+Math.cos(a)*r+level*bend,
        y+h*(level+noise*wave*radius*.13),z+Math.sin(a)*r*.94]);
    }
    if(previous && pairCaps && (!radius || !previous.radius)){
      const lower=!previous.radius;
      crownCap(g,lower?previous.row[0]:row[0],lower?row:previous.row,lower,turn,
        palette[lower?previous.color:color],palette[lower?color:previous.color]);
    }else if(previous) for(let k=0;k<sides;k++){
      const j=(k+1)%sides, light=.939+.104*Math.cos(turn+sector*(k+.5)-2);
      g.quad(previous.row[k],previous.row[j],row[j],row[k],
        tint(palette[previous.color],light),tint(palette[color],light));
    }
    previous={row,color,radius};
  }
}
const trunk=[[0,1,0],[1,.5,1]];
const wood=[0x573b3b,0xa56d48];
const bare=[[0,0,0],[.31,1,1],[.76,.78,2],[1,0,3]];
const broad=[[0,0,0],[.18,.79,0],[.48,1,1],[.81,.77,2],[1,0,3]];
const cypress=[[0,0,0],[.26,.92,1],[.62,1,1],[.88,.65,2],[1,0,3]];
const fir=[[0,0,0],[.08,1,0],[.42,.56,1],[.34,.79,1],[.75,.32,2],[1,0,3]];
// Keep an equal or smaller triangle count in dense stands. The tree seed
// selects both the branch silhouette and the needles, even in the far mesh.
const larch=[[0,0,0],[.14,.8,1],[.44,1,1],[.81,.49,2],[1,0,3]];
const parasol=[[0,0,0],[.36,.84,1],[.52,1,1],[.87,.78,2],[1,0,3]];
const silverFir=[[0,0,0],[.12,1,1],[.46,.45,2],[.38,.75,1],[1,0,3]];
const pines=[
  [fir,.25,.238,spruce],
  [larch,.22,.202,[0x374131,0x637641,0xb1aa42,0xffc965]],
  [parasol,.57,.288,[0x1a4543,0x2c6854,0x649351,0xadbf69]],
  [silverFir,.19,.22,[0x183146,0x245960,0x558880,0x96c3bb]]
];
const scrub=[[0,.69,0],[.41,1,1],[.77,.88,2],[1,0,3]];
const thicket=[[0,.62,0],[.48,1,1],[.71,.8,2],[1,0,3]];

function shrub(g,x,y,z,h,turn) {
  const bloom=turn<-.75;
  const colors=bloom?sea:turn>1.85?rust:lime;
  if(!bloom)return lathe(g,x,y-.51,z,h+.51,.91,turn,5,thicket,colors,.14,.15);
  // Attach every flower to a crown facet, using the actual top ring so
  // the blossoms stay seated even on the windward side of a bent bush.
  let i=0;
  const crown={quad(a,b,c,d,bottom,top){
    g.quad(a,b,c,d,bottom,top);
    if(c[0]!==d[0]||c[2]!==d[2])return;
    const u=.75*a[0]+.25*c[0],v=.75*a[1]+.25*c[1],w=.75*a[2]+.25*c[2];
    const side=i++%2?.17:-.17;
    g.quad([u-.19,v,w-side],[u,v+.21,w],[u+.19,v,w+side],[u,v+.04,w+.11],
      turn< -2?0xef737f:0xf29945,0xffefd1);
  }};
  lathe(crown,x,y-.51,z,h+.51,.91,turn,5,scrub,colors,.14,.15);
}
export const STREET_CLEARANCE=2.48;
export function canopy(g,{x,y=0,z,h,kind,w},theme='',detail=false,park=false) {
  const turn=Math.sin(x*8.71+z*13.2)*Math.PI;
  const palette=theme==='orchard'?cherry:theme==='market'||turn>2.45?rust:turn>0?lime:spring;
  if(kind==='shrub'){
    shrub(g,x,y,z,h,turn);
    return;
  }
  const first=g.colors?.length;
  const pine=kind==='fir', slim=kind==='poplar';
  const lean=turn*.064;
  const species=pine&&!park?pines[((Math.floor(x*71)^Math.floor(z*43))>>>3)%pines.length]:null;
  const shape=species?.[0]??(pine?fir:slim?cypress:broad);
  const width=h*(species?.[2]??(pine?.238:slim?.166:.339));
  const natural=h*(species?.[1]??(pine?.25:slim?.3:.39));
  // Street trees are pruned above head height, including the low pine skirt.
  const start=theme==='street'?Math.max(natural,Math.min(STREET_CLEARANCE,h*.77)):natural;
  lathe(g,x,y-.58,z,Math.max(h*.61,start+.12)+.58,Math.min(.37,w*.5),turn,park?4:5,trunk,wood,lean,.035);
  const sides=park?(detail?(pine?5:6):4):detail?7:theme==='stand'?4:5;
  lathe(g,x+lean,y+start,z,h-start,width,turn,sides,park&&!detail?bare:shape,
    species?.[3]??(pine?(turn>0?sea:spruce):palette),lean,.084,true);
  if(detail&&!pine&&!park) for(const side of [-1,1]) {
    const a=turn+side*1.78;
    lathe(g,x+Math.cos(a)*width*.77,y+start+.08*h,z+Math.sin(a)*width*.77,
      h*(side===1?.32:.39),width*.55,turn+side,5,bare,palette,side*.16,.12,true);
  }
  if(first!=null)tagSurface(g,first,SURFACE.tree);
}
