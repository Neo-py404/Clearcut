import { sign } from './city-art.mjs';
import { shopTrade, skywalks } from './map.mjs';
import { highStreet } from './high-street.mjs';

// Four local building materials. Window bands and vertical fins cross entire
// facades so the cost scales with storeys plus bays, not their product.
const materials = {
  spire:  { frame:0x273854, trim:0xf8c583, glass:0x407295, sky:0x98cdd5, neon:0xffc462 },
  jade:   { frame:0x184857, trim:0x79c5ad, glass:0x2a666f, sky:0x70bca9, neon:0x9effdb },
  copper: { frame:0x633746, trim:0xe29668, glass:0x4e495e, sky:0xcb8981, neon:0xff8d59 },
  quartz: { frame:0x4b5970, trim:0xe9d9ca, glass:0x436686, sky:0xd09fb0, neon:0xffdfc4 }
};
const windowLights = [[0xb77f60, 0xeac69d], [0x74928e, 0xb6c4aa], [0xc3946e, 0xe5b592]];
const dark = 0x202d42;
const white = 0xfff3d6;

// Match each quarter's street banners, kerbs, entrance plates and paving.
// In particular the two industrial quarters should not share downtown's
// rose paving or the market's warm brick and saffron street lamps.
export const streetPalette = {
  center: [0x363c54, 0xaaa1a0, 0x246379, 0x53e0da],
  market: [0x433e49, 0xc1987f, 0xa63e41, 0xffbe4c],
  coast: [0x394855, 0x99a59d, 0x245578, 0xffcf7b],
  docks: [0x494957, 0x908579, 0x41465c, 0xffab56],
  heights: [0x4a4d50, 0x95a467, 0x2c6051, 0xffef9f],
  residential: [0x524856, 0xc4b195, 0x844564, 0xffa985],
  boulevard: [0x434060, 0xc3a18b, 0x6c3763, 0xff9eab],
  airfield: [0x414555, 0x949a9e, 0x264454, 0x65e3d6]
};

const blades={
  gym:'GYM', shopping:'MALL', cafe:'MOKKA', garage:'GARAGE', police:'POLIZEI',
  station:'BAHN', cinema:'KINO', arcade:'ARCADE', restaurant:'SEESTERN',
  terminal:'AIRPORT', tower:'TOWER', barracks:'FORT', hangar:'HANGAR',
  bank:'BANK', hospital:'SPITAL', museum:'MUSEUM', justice:'JUSTIZ', nightMarket:'MARKT'
};
const outlets=['TEE','DELI','BUCH','OBST','KIOSK','MODE'];

export function streetFront(g,b) {
  const {x,z,w,d,h,name,kind,district}=b;
  const [, ,base,trim]=streetPalette[district]||streetPalette.coast;
  const number=name.match(/\d+$/)?.[0];
  if(number && !b.landmark && !b.civic) {
    // Numbers stay to the right of the swinging door from the street.
    const u=x-1.38, v=z-d*.5-.24;
    plaque(g,u,v,1.65,number,.086,white,-1);
    g.box(u,2.25,v,.83,.066,.25,trim);
  }
  const label=b.id==='b:6:-5:0'?'SPITAL':b.id==='b:-3:-6:1'?'ZOLL':
    kind==='shop'?(highStreet[b.id]?.sign || outlets[shopTrade(b)]):blades[b.civic||kind]||b.beacon;
  if(!label) return;
  // Blade with lettering on both faces, readable from either end of a
  // street. It cantilevers above the walk and never blocks the doorway.
  const side=x-Math.round(x/60)*60>0?-1:1;
  const u=x+side*(w*.5-.74), v=z-d*.5-1.68;
  const y=Math.min(5.65,h-.83), cell=Math.min(.168,3.07/(label.length*4+1));
  const width=cell*(label.length*4+2), high=cell*7;
  g.box(u,y,v,.21,high,width,base);
  g.box(u,y+high,v,.25,.072,width+.19,trim);
  g.box(u,y+high-.04,v+1.34,.13,.16,1.03,dark);
  g.box(u,y-.08,v,.25,.08,width+.19,trim);
  const lit=g.lights||g;
  const storefront=kind==='shop'||kind==='cafe'||kind==='cinema'||kind==='arcade';
  const turned = {quad:(a,b,c,d,color,top)=>{
    const turn=([dx,dy,dz])=>[u+dz,dy,v-dx];
    lit.quad(turn(a),turn(b),turn(c),turn(d),color,top);
  }};
  for(const s of [-1,1]) sign(turned,0,y+cell,s*.13,label,cell,storefront ? 0xffd6a1 : white,s);
  if(storefront) {
    const color = kind==='cinema' ? 0xd58fa5 : kind==='arcade' ? 0x86b9b0 : 0xd4a079;
    lit.box(u,y+high-.054,v,.22,.046,width-.16,color);
  }
}

// A district's lamps repeat a simple woven geometric motif. The accents
// hang above pedestrians, with no unmodelled supports at street level.
export function banner(g,p,district) {
  const colors=streetPalette[district];
  if(!colors) return;
  const [, ,base,trim]=colors, {x,z}=p;
  const side=x-Math.round(x/60)*60>0?1:-1;
  const u=x+.61*side;
  g.box(u,4.03,z,1.33,.078,.07,dark);
  g.box(u,2.32,z,1,1.71,.065,base);
  for(const s of [-1,1]) {
    const v=z+s*.05;
    g.quad([u-.5,2.32,v],[u+.5,2.32,v],[u+.5,2.49,v],[u-.5,2.49,v],trim);
    for(let k=-1;k<=1;k++) {
      const a=u+k*.237, y=3.71-(k===0?0:.36);
      g.quad([a-.08,2.74,v],[a+.08,2.74,v],[a+.08,y,v],[a-.08,y,v],trim,white);
    }
  }
}

export function treeBed(g,p,district) {
  if(!streetPalette[district] || (p.w!==.59 && district!=='airfield')) return;
  const {x,z}=p;
  const stone=district==='center'||district==='airfield';
  g.floor(x,.156,z,1.73,1.73,stone?0x897b75:0x6b6a4b);
  g.floor(x,.17,z,1.52,1.52,stone?0x453c41:0x596c47);
  if(stone) {
    for(let i=-3;i<=3;i++) g.floor(x+i*.21,.181,z,.057,1.49,0x72646b);
  } else {
    for(let i=-2;i<=2;i++) {
      const u=x+i*.286, v=z+.49*Math.cos(x+i);
      g.quad([u-.09,.17,v],[u+.09,.17,v],[u+.145,.55,v+.13],[u+.09,.55,v+.13],0x286147,0xadd35e);
    }
  }
}

export function towerColor(b) {
  return materials[b.tower].frame;
}

export function curtainWall(g,b,face,span,panel,detail) {
  const {tower,h,palette}=b;
  const {frame,trim,glass,sky,neon}=materials[tower];
  const rows = Math.floor((h-8)/3.3);
  const pitch = (h-8)/rows;
  const vertical = tower==='spire' || tower==='copper';
  const bays = Math.round(span/(vertical ? 2.25 : 3.4));
  const bay = (span-.66)/bays;
  const shadow = face===0 || face===3;
  panel(0,5.95,span-.18,h-6,.027,frame,glass);
  for(let i=0;i<rows;i++) {
    const base=6.31+i*pitch;
    const y=base+(vertical?.16:.34);
    const height=pitch-(vertical?.58:.9);
    const band=i%7===6;
    panel(0,y,span-.65,height,.056,shadow?frame:glass,band?glass:sky);
    if((i*7+face+palette)%5<2) {
      const n=(i*11+face*7+palette)%bays;
      const w=bay*(detail?.71:.94);
      const u=(n+.5-bays*.5)*bay;
      const [baseColor, topColor] = windowLights[(i+face+palette)%windowLights.length];
      panel(u,y,w,height*.83,.072,baseColor,topColor,true);
      if(detail && i<10) panel(u,y+height*.5,w,.062,.085,frame);
    }
    if(band) panel(0,base-.32,span,.47,.083,frame,trim);
  }
  const stride=detail||vertical ? 1 : 2;
  for(let j=0;j<=bays;j+=stride) {
    const u=(j-bays*.5)*bay,edge=j===0||j===bays;
    const width=edge?.45:vertical?.24:.16;
    panel(u,6.15,width,h-6.2,.089,frame,vertical?trim:frame);
    if(detail && !vertical && j<bays) panel(u+bay*.5,6.15,.098,h-6.2,.089,frame,glass);
    if(edge && tower==='spire') panel(u,6.18,.061,h-6.4,.117,neon,trim,true);
  }
  for(const s of [-1,1]) {
    const u=s*(span*.5-.43);
    panel(u,.09,.64,6.16,.123,frame,trim);
    panel(u,.17,.17,5.78,.14,glass,sky);
  }
  panel(0,5.7,span,.51,.125,frame,trim);
  panel(0,h-2.14,span,.62,.126,trim,frame);
  panel(0,h-1.51,span,.28,.127,neon,trim,true);
  // Keep a strip of light above the service doors and the rear ladder.
  if(face===1||!b.civic) panel(0,3.28,span-.71,.14,.132,neon,neon,true);
}

// All volumes stay inside the roof plant footprint used by rooftopFits.
// Keep the rear landing and the broad observation terrace clear.
export function crown(g,b,far=false) {
  const {x,z,h,w,d,tower,crownHeight}=b;
  const {frame,trim,glass,neon}=materials[tower];
  const cx=x+1.1, cz=z+1.4, top=h+crownHeight;
  const width=w*.45, depth=d*.37;
  const lit=g.lights||g;
  if (far) {
    g.box(cx,h-.4,cz,width-.43,crownHeight*.52,depth-.43,glass);
    if(tower==='spire') g.box(cx,h+9,cz,.35,crownHeight-9.23,.35,trim);
    return;
  }
  const spire=tower==='spire', levels=spire?4:2;
  const step=(crownHeight-(spire?9:.38))/levels;
  for(let i=0;i<levels;i++) {
    const f=1-i*.17, y=h+.26+i*step;
    g.box(cx,y,cz,width*f-.11,step-.25,depth*f-.11,glass,.47);
    lit.box(cx,y+step-.25,cz,width*f,.24,depth*f,i%2?neon:trim);
  }
  if(spire) {
    g.box(cx,top-9,cz,1.55,2.76,1.55,frame);
    g.box(cx,top-6.24,cz,.33,5.8,.33,trim);
    lit.box(cx,top-.44,cz,.53,.44,.53,0xff4e46);
  }
  g.floor(x,h+.28,z,w-.51,d-.51,frame);
  for(const side of [-1,1]) {
    g.floor(x+side*(w*.5-.63),h+.31,z,.16,d-1,trim);
    g.floor(x,h+.31,z+side*(d*.5-.63),w-1,.16,trim);
  }
  // Arrow points toward the ladder from the clear observation side.
  for(const s of [-1,1]) {
    const y=h+.322, v=z+d*.5-1;
    g.quad([x,y,v],[x+s*.81,y,v-.71],[x+s*.81,y,v-.99],[x,y,v-.28],neon);
  }
}

function plaque(g,x,z,y,word,cell,color,facing) {
  const w=(word.length*4+2)*cell;
  const depth=.24;
  g.box(x,y,z,w,cell*7,depth,dark);
  sign(g.lights||g,x,y+cell,z+facing*(depth*.5+.024),word,cell,color,facing);
}

export function towerCanopy(b){
  if(!b.tower||b.civic)return null;
  return {x:b.x,z:b.z-b.d*.5-.96,w:b.w-.12,d:2.23,bottom:2.877,top:3.15};
}

export function towerLobby(g,b,detail) {
  const {x,z,h,d,w,beacon,tower}=b;
  const {frame,trim,neon}=materials[tower];
  const front=z-d*.5;
  const canopy=towerCanopy(b);
  if(canopy) {
    g.box(x,canopy.top-.27,canopy.z,canopy.w,.27,canopy.d,frame);
    g.floor(x,canopy.bottom,canopy.z,canopy.w,canopy.d,trim);
    (g.lights||g).box(x,2.9,front-2.1,w-.24,.088,.081,neon);
    if(detail) plaque(g,x,front-.37,3.3,beacon,Math.min(.28,(w-1)/(beacon.length*4+2)),white,-1);
  }
  if(detail) {
    const rear=z+d*.5;
    plaque(g,x+w*.24,rear+.31,2.61,'DACH',.137,neon,1);
    for(const s of [-1,1]) g.box(x+s*.67,.1,rear+.32,.12,2.2,.12,trim);
    for(const side of [-1,1]) {
      plaque(g,x,z+side*(d*.5+.33),h-7.9,beacon,Math.min(.52,(w-1)/(beacon.length*4+2)),neon,side);
    }
  }
}

// The actual doors face the runway. Give arriving players a second,
// readable frontage from the market district, pointing to the forecourt.
export function terminalFacade(g,b,detail) {
  const {x,z,w,d,h,kind}=b, back=z+d*.5;
  const west=b.id==='b:1:-6:landmark';
  const label=kind==='hangar'?'HANGAR 01':west?'WESTKAI':kind==='tower'?'TOWER':'TERMINAL';
  const color=kind==='hangar'?0xff9d56:0x68e4cf;
  const lit=g.lights||g;
  if(kind==='tower') {
    plaque(g,x,back+.34,4,label,.42,color,1);
    return;
  }
  const y=west?9.5:4.55;
  const span=w-.35;
  g.box(x,.18,back+.079,span,y-.35,.23,0x345974);
  for(let i=-4;i<=4;i++) {
    const u=x+i*(span/9),left=u-span/18+.16,right=u+span/18-.16;
    g.quad([left,.42,back+.22],[right,.42,back+.22],
      [right,y-.5,back+.22],[left,y-.5,back+.22],i%3?0x22465f:0x2e6e7a,0xa0dbd8);
  }
  g.box(x,y-.5,back+1.16,w+.75,.3,2.72,dark);
  g.floor(x,y-.503,back+1.16,w+.75,2.72,0x5a7183);
  lit.box(x,y-.45,back+2.54,w+.75,.18,.13,color);
  plaque(g,x,back+.42,y+.16,label,west?.65:.38,white,1);
  if(detail) for(const s of [-1,1]) {
    const u=x+s*w*.4;
    g.box(u,.13,back+.21,.45,y-.5,.48,0xdfcfb2);
    if(kind==='hangar') continue;
    const v=back+.49;
    lit.quad([u-.81,y+1.6,v],[u+.81,y+1.6,v],[u,y+3.2,v],[u,y+3.2,v],color);
    lit.box(u,y+.68,v,.56,1.05,.11,color);
  }
}

export function concourses(g,cx,cz,detail) {
  for(const walk of skywalks) {
    if(walk.cx!==cx || walk.cz!==cz) continue;
    const {x,z,w,d,bottom:y,top,label}=walk;
    const air=label==='AIRPORT', trim=air?0x66d9d4:0xe6a656;
    const lit=g.lights||g;
    // Recessed soffit. Geometry.box normally omits this face.
    g.floor(x,y,z,w,d,0x25324c);
    g.box(x,y,z,w,top-y,d,0x6389a4,.47);
    g.box(x,y+.12,z,w+.12,.36,d+.11,dark);
    g.box(x,top-.39,z,w+.16,.42,d+.23,0xffd6a0);
    for(const side of [-1,1]) {
      const v=z+side*(d*.5+.13);
      lit.box(x,y+.51,v,w,.12,.12,trim);
      const n=Math.round(w/2);
      for(let i=1;i<n;i++) {
        const u=x-w/2+i*w/n;
        g.box(u,y+.67,v,.17,top-y-1.06,.16,dark);
      }
      plaque(g,x,v+side*.33,y+1.04,label,air?.36:.48,white,side);
      const span=w*.5-.73;
      for(const s of [-1,1]) {
        const u=x+span*s;
        g.quad([u,y+.45,v],[u,y+.77,v],[u-s*3,top,v],[u-s*3.26,top,v],trim);
      }
    }
    const road=air?60:0;
    g.floor(road,.008,z,air?10.8:13,d,0x303042);
    for(let k=0;k<5;k++) {
      const v=z-d*.4+k*d*.2;
      lit.floor(x,y-.046,v,w-.43,.22,trim);
      if(detail) for(const s of [-1,1]) {
        g.floor(road+s*4.6,.053,v,.16,1.01,0xeed49f);
      }
    }
  }
}
