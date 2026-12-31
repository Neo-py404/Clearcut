import { sign } from './city-art.mjs';
// Low-poly countryside homes for the shared static vertex-colour batch.
// The facade faces -Z. Doors and address signs are supplied by the caller.
const palettes = {
  villa: [0xede2cf, 0xd6c8b2, 0xf3e7d0, 0xc9d3cb],
  lodge: [0x9c6547, 0x80513e, 0xaa7757, 0x7a5647],
  cottage: [0xdfc49c, 0xd2bd9c, 0xcfc6ab, 0xe0c6a6],
  terrace: [0xd4b99d, 0xc99d82, 0xb8c3b4, 0xd9c9aa]
};
const dark = 0x344044, glass = 0x638b96, highlight = 0xa2bdba;
const cream = 0xf1dfbf, wood = 0x694636, stone = 0x817a70;

function panel(g, x, y, z, w, h, color, top = color) {
  g.quad([x-w/2,y,z], [x+w/2,y,z], [x+w/2,y+h,z], [x-w/2,y+h,z], color, top);
}

function frontWindow(g, x, y, z, w, h, frame, shutters = false) {
  panel(g, x, y, z, w, h, frame);
  panel(g, x, y+.1, z-.018, w-.18, h-.2, glass, highlight);
  panel(g, x, y+.1, z-.038, .075, h-.2, frame);
  panel(g, x, y+h*.48, z-.039, w-.18, .075, frame);
  g.box(x, y-.11, z-.08, w+.28, .11, .18, frame);
  if (shutters) for (const side of [-1, 1]) {
    panel(g, x+side*(w/2+.17), y+.04, z-.025, .22, h-.08, wood);
  }
}

function sideWindow(g, x, y, z, w, h, side, frame) {
  const p = (u, v, o) => [x+side*o, y+v, z+u];
  const tile = (u, v, width, height, offset, color, top = color) => {
    g.quad(p(u-width/2,v,offset), p(u+width/2,v,offset),
      p(u+width/2,v+height,offset), p(u-width/2,v+height,offset), color, top);
  };
  tile(0,0,w,h,0,frame);
  tile(0,.09,w-.18,h-.18,.02,glass,highlight);
  tile(0,.09,.07,h-.18,.04,frame);
}

function pitchedRoof(g, b, eave, ridge, roof, fascia) {
  const {x,z,w,d}=b, left=x-w/2, right=x+w/2, front=z-d/2, back=z+d/2;
  // A narrow ridge keeps each gable face a genuine quad, with no zero-area triangles.
  const half=.07;
  g.quad([left,eave,front],[x-half,ridge,front],[x+half,ridge,front],[right,eave,front],fascia);
  g.quad([left,eave,back],[x-half,ridge,back],[x+half,ridge,back],[right,eave,back],fascia);
  g.quad([left,eave,front],[left,eave,back],[x-half,ridge,back],[x-half,ridge,front],roof);
  g.quad([x+half,ridge,front],[x+half,ridge,back],[right,eave,back],[right,eave,front],roof);
  g.box(x-half, ridge-.08, z, .14, .15, d, fascia);
}

function blooms(g,x,y,z,width) {
  for(let i=-2;i<=2;i++){
    const u=x+i*width*.19,v=y+(i%2?.041:0);
    const petal=i%2?0xffb757:0xf47e86;
    g.quad([u,v-.07,z],[u+.13,v+.06,z+.02],[u,v+.2,z+.04],[u-.13,v+.06,z+.02],petal,cream);
  }
}

function balcony(g, x, y, front, width, color, planter) {
  // The shallow slab projects only as facade trim and leaves the door unobstructed.
  g.box(x, y, front+.18, width, .16, .72, color);
  panel(g, x, y+.17, front-.2, width, .72, dark);
  panel(g, x, y+.24, front-.222, width-.15, .53, glass, highlight);
  if (planter) {
    g.box(x, y+.72, front-.18, width*.38, .25, .26, wood);
    g.box(x, y+.97, front-.18, width*.34, .19, .23, 0x658b58);
    blooms(g,x,y+1.15,front-.268,width*.34);
  }
}

// The ground floor still fills its collision box. The upper level wraps
// around an open terrace with a rounded glass stairwell at one end.
function villa(g,b,wall) {
  const {x,z,w,d,h,baseY:y,seed}=b;
  const side=seed%3?1:-1, floor=y+h*.45, front=z-d/2;
  const tint=seed%3===2?0xa96646:seed%3?0x2d6a69:0x3a5265;
  const rim=0xf2e5c9;
  const lookout=b.id==='b:land:adler:4';
  // Separate the panes from their backing at 6× magnification across the ridge.
  const paneZ=front-(lookout?.16:.07);
  g.box(x,y+.16,z,w-.08,h*.45-.16,d-.08,wall);
  g.box(x,floor,z,w,.27,d,rim);
  for(const s of [-1,1]){
    panel(g,x+s*w*.253,y+.69,front-.05,w*.285,h*.28,dark);
    for(let i=-1;i<=1;i++) panel(g,x+s*w*.253+i*w*.09,y+.81,paneZ,w*.084,h*.28-.24,glass,highlight);
    panel(g,x+s*1.3,y+.17,front-.085,.49,h*.4,wood);
    panel(g,x+s*1.3,y+1.64,front-.092,.21,.55,0xffdc89);
    for(let j=0;j<4;j++) panel(g,x+s*w*(.409+j*.023),y+.19,front-.12,.17,h*.387,tint);
    g.box(x+s*w*.25,y+.05,front-.12,w*.28,.46,.43,stone);
    for(let j=-1;j<=1;j++) g.box(x+s*w*(.25+.09*j),y+.51,front-.17,w*.088,.23+(j+1)*.079,.4,j?0x469258:0x75ae5e);
    for(const u of [-.23,.23]) sideWindow(g,x+s*(w/2+.04),y+.72,z+u*d,2,h*.3,s,rim);
  }
  g.box(x,y+2.6,front+.09,w*.18,.18,.61,tint);
  // Stepped rear wing, pool, timber pergola and a sheltered roof garden.
  const upper=floor+.27, back=z+d*.018, depth=d*.43, wing=x-side*w*.061;
  g.box(wing,upper,z+d*.233,w*.75,h*.347,depth,tint);
  g.box(wing,upper+h*.347,z+d*.233,w*.81,.23,d*.47,rim);
  for(let col=-3;col<=3;col++){
    panel(g,wing+col*w*.097,upper+.17,back-.07,w*.088,h*.26,glass,highlight);
    panel(g,wing+col*w*.097,upper+.17,back+depth+.07,w*.088,h*.26,glass,highlight);
  }
  g.box(x-side*w*.24,upper,z-d*.24,w*.39,.14,d*.32,stone);
  g.floor(x-side*w*.24,upper+.15,z-d*.24,w*.371,d*.29,0x53bdc4);
  for(const s of [-1,1]) g.box(x-side*w*.264+s*w*.16,upper,z-d*.405,.16,h*.324,.16,wood);
  for(let n=-2;n<=2;n++) g.box(x-side*w*.256+n*w*.093,upper+h*.324,z-d*.186,w*.048,.15,d*.468,wood);
  if(lookout) {
    // Extend the pool terrace to the street side, with an unobstructed
    // centre and transparent space between the two metal rails.
    g.box(x,upper-.24,front-1.08,17.8,.24,2.24,rim);
    g.floor(x,upper-.245,front-1.08,17.8,2.24,wood);
    for (const y of [upper+.23,upper+.8]) {
      g.box(x,y,front-2.17,17.8,.055,.07,dark);
      for(const s of [-1,1]) g.box(x+8.86*s,y,front-1.08,.07,.055,2.16,dark);
    }
    for(let i=-5;i<=5;i+=2)g.box(x+i*1.77,upper,front-2.17,.07,.81,.07,wood);
    panel(g,x-6.28,upper,front+.12,6.15,.86,glass,highlight);
  } else {
    panel(g,x-side*w*.187,upper,front+.12,w*.58,.86,glass,highlight);
    panel(g,x-side*w*.187,upper+.86,front+.1,w*.58,.07,dark);
  }
  // Curved bay with alternating mullions, staggered roof caps and two
  // independent wall colours. A small flat skylight closes the roof.
  const cx=x+side*w*.26, cz=z-d*.182, cap=y+h;
  const point=(u,r,v)=>[cx+Math.cos(u)*w*r,v,cz+Math.sin(u)*d*r];
  for(let j=0;j<12;j++){
    const a=j*Math.PI/6,c=(j+1)*Math.PI/6;
    const band=(r,start,end,low,high=low)=>g.quad(point(a,r,start),point(c,r,start),point(c,r,end),point(a,r,end),low,high);
    band(.208,upper,upper+.58,tint);
    band(.208,upper+.58,cap-.28,glass,j%2?highlight:0x9fc7c1);
    g.quad(point(a,.209,upper+.58),point(a+.044,.209,upper+.58),point(a+.044,.209,cap-.28),point(a,.209,cap-.28),dark);
    band(.222,cap-.28,cap,rim);
    g.quad(point(a,.222,cap),point(c,.222,cap),point(c,.079,cap),point(a,.079,cap),rim);
  }
  g.floor(cx,cap-.012,cz,w*.17,d*.17,glass);
}

/** Render a south-facing home. b.baseY is its finished ground-floor elevation. */
export function countrysideHouse(g, b) {
  const {x,z,w,d,h,style,baseY} = b;
  const options=palettes[style] || palettes.cottage;
  const wall=options[(b.seed >>> 0) % options.length];
  const front=z-d/2, back=z+d/2, left=x-w/2, right=x+w/2;
  const modern=style === 'villa', alpine=style === 'lodge', old=style === 'cottage';
  const trim=alpine ? wood : cream;
  const roof=alpine ? 0x4d4641 : old ? 0x8a5141 : 0x68585a;
  const eave=baseY+h*.76;
  const ridge=baseY+h;

  // The support continues beneath the finished floor for sloping plots.
  g.box(x,baseY-3,z,w-.08,3.16,d-.08,stone);
  if(modern) return villa(g,b,wall);
  g.box(x,baseY+.16,z,w-.08,eave-baseY-.16,d-.08,wall);
  pitchedRoof(g,b,eave,ridge,roof,trim);
  g.box(x+w*.28,eave+.13,z+d*.23,.74,Math.max(.55,h*.12),.8,stone);

  // A generous centre gap is reserved for the actual interactive entrance.
  const windowWidth=Math.min(1.65, w*.16);
  const windowHeight=Math.min(1.85, h*.23);
  const columns = [ -.3, .3 ];
  for (const u of columns) {
    frontWindow(g,x+w*u,baseY+.85,front-.055,windowWidth,windowHeight,trim,old);
    frontWindow(g,x+w*u,baseY+h*.48,front-.055,windowWidth,windowHeight,trim,old);
  }
  for (const side of [-1,1]) for (const u of [-.26,.26]) {
    sideWindow(g,side<0 ? left-.055 : right+.055,baseY+h*.49,z+d*u,
      1.45,Math.min(1.8,h*.22),side,trim);
  }

  if (alpine) {
    for (const y of [baseY+.28,baseY+h*.44,eave-.24]) g.box(x,y,front+.06,w-.24,.18,.23,wood);
    for (const side of [-1,1]) balcony(g,x+side*w*.27,baseY+h*.43,front,w*.36,wood,true);
    for (const side of [-1,1]) panel(g,x+side*(w/2-.3),baseY+.2,front-.07,.2,eave-baseY-.4,wood);
  } else if (old) {
    g.box(x,baseY+2.9,front+.08,2.9,.16,.58,roof);
    for (const side of [-1,1]) {
      const bx=x+side*w*.3;
      g.box(bx,baseY+.65,front-.09,1.5,.28,.25,wood);
      g.box(bx,baseY+.93,front-.09,1.35,.18,.23,0x72965c);
      blooms(g,bx,baseY+1.1,front-.17,1.35);
    }
  } else {
    // Three subtly different vertical bays read as a small hillside terrace.
    for (const side of [-1,1]) {
      panel(g,x+side*w*.19,baseY+.18,front-.065,.16,eave-baseY-.25,trim);
      balcony(g,x+side*w*.29,baseY+h*.43,front,w*.31,trim,true);
    }
    g.box(x,baseY+3.0,front+.08,3,.15,.6,trim);
  }
}

// Projecting shop signs are shared with the chase camera. The two fasciae
// have different depths and neither belongs to the building's collision box.
export function districtCanopy(b) {
  const front=b.z-b.d/2;
  if(b.id==='b:0:0:1'||b.id==='b:1:0:0')
    return {x:b.x+4,z:front-.5,w:5.45,d:1.1,bottom:2.58,top:3.93};
  if(b.kind==='warehouse'&&b.id?.startsWith('b:-3:1:'))
    return {x:b.x+2.9,z:front-.49,w:7.3,d:1.04,bottom:2.84,top:4.26};
  return null;
}

export function districtDecor(g, b) {
  const front=b.z-b.d/2;
  const book=b.id==='b:0:0:1';
  if(book || b.id==='b:1:0:0') {
    const x=b.x+4, color=book?0xe99f48:0xd85d78;
    g.box(x-.3,.13,front-.061,5.4,2.86,.16,0x223047);
    panel(g,x,.14,front-.147,1.45,2.43,0x141224);
    for(const side of [-1,1]) {
      const px=x+side*1.69;
      panel(g,px,.48,front-.158,1.47,1.86,0x33607a,0x8ab8bc);
      if(book) {
        for(let i=0;i<7;i++) {
          const h=.47+((i*13+side+5)%5)*.096;
          panel(g,px+(i-3)*.18,.56,front-.172,.16,h,[0xffebbc,0xdf5f46,0x55d9bf,0xe09945][i%4]);
        }
      } else {
        const cloth=side<0?0xf16a70:0x72ead3;
        panel(g,px,.89,front-.17,.65,1,cloth);
        panel(g,px,1.48,front-.176,1.08,.31,cloth);
        panel(g,px,1.77,front-.184,.28,.14,0x223047);
      }
    }
    const trim=districtCanopy(b);
    g.box(trim.x,trim.bottom,trim.z,trim.w,.18,trim.d,color);
    g.box(x,2.77,front-.33,5.28,1.16,.71,0x212239);
    sign(g.lights||g,x,2.93,front-.71,book?'FINA':'STUDIO',.165,color);
  }
  if(!b.id?.startsWith('b:-3:1:')) return;
  const big=b.kind==='warehouse', x=b.x-2.92;
  const palette=[0x29273a,0xff9552,0xe95448,0xfce6ad,0x3fcab1];
  const motif=['110000011','121000121','121111121','012222210','413222314','041313140','004101400'];
  const unit=big?.48:.28, y=big?1.8:.6;
  panel(g,x,y-.15,front-.32,unit*9+.34,unit*7+.3,0x303049);
  for(let j=0;j<7;j++) for(let i=0;i<9;i++) if(motif[j][i]!=='0')
    panel(g,x+(i-4)*unit,y+(6-j)*unit,front-.34,unit,unit,palette[+motif[j][i]]);
  if(big) {
    const trim=districtCanopy(b);
    g.box(trim.x,trim.bottom,trim.z,trim.w,trim.top-trim.bottom,1,0x29273a);
    sign(g.lights||g,b.x+2.9,3.04,front-1.02,'KANALHOF',.203,0xfaaa49);
  }
}

