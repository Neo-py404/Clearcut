import { sign } from './city-art.mjs';
import { branchInterior } from './bank-art.mjs';
import { drawDrains } from './underworks-art.mjs';
import { buildingFor } from './map.mjs';
import { towerFloors } from './premises.mjs';

const props = {
  clinic: ['ward',2.15,0,2.65],
  museum: ['packet',0,.905,5.6],
  night: ['night-stall',0,1.08,2.9]
};

// Load only when a player first enters a room. The collision and the rest
// of the room never depend on the model download or a late callback.
export function createExhibits(app) {
  const bank = new Map();
  let visit = 0;
  return function attach(room, parent) {
    const ticket = ++visit;
    if (!room || !Object.hasOwn(props, room.kind)) return;
    const [name,x,y,z] = props[room.kind];
    function connect(asset) {
      if (visit !== ticket || !parent.parent) return;
      const model = asset.resource.instantiateRenderEntity({ castShadows:false, receiveShadows:false });
      parent.addChild(model);
      model.setLocalPosition(x,y,z);
      app.renderNextFrame = true;
    }
    if (bank.has(name)) return connect(bank.get(name));
    const url = new URL('./assets/' + name + '.glb', import.meta.url);
    app.assets.loadFromUrl(url.href, 'container', (error, asset) => {
      if (error || !asset?.resource) { console.warn('Scene detail unavailable', name); return; }
      bank.set(name,asset);
      connect(asset);
    });
  };
}
const ink=0x212d40, jade=0x214c56, brass=0xda9850, gold=0xffcd73, bone=0xeedbc0, light=0xfff4d3;
const dark = ['cave','mine','sewer','outfall'];
const fitted = ['clinic','bank','service','cell','tunnel','jail','night','museum','lobby','stairs',...dark];
export const detailedRoom = room => fitted.includes(room.kind);

export function crystal(g,x,y,z,r,h,color) {
  for (let n=0;n<5;n++) {
    const point=(i,t,a) => [x+Math.cos(i*1.25664)*r*a, y+t*h,z+Math.sin(i*1.25664)*r*a];
    g.quad(point(n,0,1), point(n+1,0,1), point(n+1,.68,.82), point(n,.68,.82), ink, n%2 ? color : 0x50979b);
    g.quad(point(n,.68,.82),point(n+1,.68,.82),point(n+1,1,.08),point(n,1,.08),color,light);
  }
}
function florist(g,x,y,z) {
  g.box(x,y,z,.75,.61,.76,0x855541);
  g.box(x,y+.53,z,.82,.13,.82,bone);
  for(let i=0;i<11;i++) {
    const a = i*2.4, h = 1+.12*(i%6);
    const p=(r,v,b)=>[x+Math.cos(a)*r+Math.sin(a)*b,y+v,z+Math.sin(a)*r-Math.cos(a)*b];
    g.quad(p(.04,.58,0),p(.39,h,-.15),p(.69,h+.31,0),p(.39,h,.15),0x16464c,i%2?0x79bc76:0xb4d667);
  }
}

// Rotate the existing bitmap lettering onto an X wall. Looking towards
// the doors (-X), screen right points towards -Z.
function sideSign(g,x,y,z,text,size,side) {
  const turn = ([u,v]) => [x,v,z+side*u];
  sign({quad(a,b,c,d,color) { g.quad(turn(a),turn(b),turn(c),turn(d),color); }},
    0,y,0,text,size,light,1);
}

function towerStyle(room) {
  const b=buildingFor(room.id), level=Number(room.unit.split(':')[1] || 0);
  const seed=Math.abs(b.x*13+b.z*7+b.palette);
  const colors=b.kind==='office' ? [0x245269,0x3c5162,0x395a57] :
    [0x27665c,0x8f4247,0x63476c,0x955132,0x395981];
  return { level, seed, accent:colors[seed%colors.length], trim:colors[(seed+level)%colors.length] };
}

function landingArt(g,room) {
  const {level,seed,accent,trim}=towerStyle(room);
  const top=level===towerFloors(buildingFor(room.id));
  // A runner leads along the three doors. Keep the middle of the hall clear.
  g.floor(-4.85,.012,0,2.46,11.8,accent);
  for (const s of [-1,1]) {
    g.floor(-4.85+s*1.08,.015,0,.055,11.6,gold);
    g.box(s*7.83,.2,0,.07,.84,14,trim);
    // Framed harbour prints between doors, varying by building and floor.
    const z=s*2.15, sunset=(seed+level+s)%3===0;
    g.box(-7.81,1.29,z,.19,.92,1.47,ink);
    g.box(-7.71,1.35,z,.04,.8,1.35,sunset?0xe88460:0x83bec2);
    g.box(-7.68,1.35,z,.04,.3,1.35,accent);
    g.box(-7.68,1.81,z+s*.37,.04,.21,.21,light);
    for (let i=0;i<6;i++) {
      const h=.09+.055*((seed+level+i*3+s)%6);
      g.box(-7.65,1.58,z+(i-2.5)*.194,.025,h,.18,ink);
    }
  }
  g.box(0,1.72,-6.82,2.36,.52,.16,ink);
  sign(g,0,1.82,-6.72,'EMPFANG',.065,light,1);
  g.box(7.8,.38,0,.2,2,2.64,accent);
  sideSign(g,7.68,1.8,0,'ETAGE',.083,1);
  sideSign(g,7.68,.61,0,String(level),.192,1);
  for(const f of room.fixtures) {
    if (f.kind!=='steps' && f.kind!=='rail') continue;
    const up=f.kind==='steps', x=f.x-f.w/2, z=f.z;
    const target=up ? (top?'ENDE':'HOCH '+(level+1)) : 'RUNTER '+(level===1?'EG':level-1);
    g.box(x,.16,z,.1,1.35,.074,brass);
    g.box(x,1.23,z,.12,.68,3.23,ink);
    sideSign(g,x-.078,1.37,z,target,.08,1);
    if (up && top) g.box(f.x,.86,f.z-f.d/2,f.w,.13,.08,brass);
  }
}

export function fixtureArt(g,f,room) {
  const {kind,x,z,w,d,h,color,tag}=f;
  if(tag==='branch')return true;
  if(tag==='velvet'){
    // Ribbed curtains obscure the back room but leave a three-metre aisle.
    const end=Math.sign(x);
    g.box(x,0,z,w,h,d*.44,color);
    g.box(x,h-.03,z,w+.22,.068,d,brass);
    for(let i=0;i<22;i++){
      const px=x-w/2+(i+.5)*w/22;
      g.box(px,.035,z,.171,h-.055,d,i%2?0x58315d:0x483057);
      g.box(px,.157,z,.17,.04,d+.016,0xc78368);
    }
    g.box(x-end*(w-.1)/2,0,z,.114,h+.033,d+.04,brass);
    for(const face of [-1,1]){
      g.box(x-end*1.44,1.38,z+face*.17,1.24,.63,.052,0x1a1b30);
      g.box(x-end*1.44,1.93,z+face*.21,1.12,.032,.05,0x89ffe3);
      for(let i=0;i<3;i++)for(let j=-2;j<=2;j++){
        g.box(x-end*(1.12+.27*i-Math.abs(j)*.074),1.64+j*.063,z+face*.215,.087,.069,.05,0xffce71);
      }
    }
    return true;
  }
  if(tag==='staff') {
    g.box(x,0,z,w,h,d,ink);
    g.box(x+.064,.06,z,w,2.47,d-.21,color);
    g.box(x+.12,.96,z,w,.085,d-.42,light);
    g.box(x+.21,1.28,z,.06,.59,.76,ink);
    g.box(x+.22,1.33,z,.064,.48,.67,0x8eb8b4);
    g.box(x+.18,2.03,z,.086,.47,d-.19,0x17423d);
    sideSign(g,x+.24,2.13,z,'PERSONAL',.056,-1);
    g.box(x+.19,2.52,z,.075,.089,d-.22,ink);
    return true;
  }
  if(tag==='staff-lockers') {
    const side=-Math.sign(x);
    g.box(x,0,z,w,h,d,ink);
    for(let n=-2;n<=2;n++) {
      const centre=z+n*d/5;
      g.box(x+side*.069,.12,centre,w,h-.17,d/5-.056,color);
      g.box(x+side*.51,.91,centre+.23,.07,.23,.057,brass);
      for(let k=0;k<3;k++)g.box(x+side*.497,1.76+.069*k,centre,.049,.029,.42,ink);
    }
    return true;
  }
  if(tag==='staff-box') {
    g.box(x,0,z,w,h,d,color);
    for(const s of [-1,1])g.box(x,0,z+s*d*.29,w+.03,h+.023,.078,bone);
    g.box(x-Math.sign(x)*w/2,.53*h,z,.038,.19,.31,light);
    return true;
  }
  if(tag==='prison-books') {
    g.box(x,.04,z,w,h,d,ink);
    for(let j=0;j<3;j++) {
      g.box(x,.14+j*.57,z+.24,w,.073,.42,color);
      for(let i=-6;i<=6;i++){
        const height=.29+((i+6+j*2)%4)*.046;
        g.box(x+i*.182,.217+j*.57,z+.318,.165,height,.178,[jade,brass,0xd8896f,light][(i+6+j)%4]);
        g.box(x+i*.182,.27+j*.57,z+.412,.13,.026,.016,ink);
      }
    }
    g.box(x,1.96,z,w,.51,d,ink);
    sign(g,x,2.29,z+.365,'BIBLIOTHEK',.052,gold,1);
    return true;
  }
  if(tag==='prison-soup') {
    g.box(x,1.03,z-.377,w,1.51,.065,ink);
    sign(g,x,2.37,z-.33,'KANTINE',.058,gold,1);
    g.box(x,1.93,z-.31,w,.06,.34,brass);
    for(let i=-3;i<=3;i++) {
      const xx=x+i*.412;
      g.box(xx,1.24,z-.299,.29,.56,.149,i%2?jade:0x496275);
      g.box(xx,1.4,z-.22,.2,.13,.035,i%2?light:gold);
      g.box(xx,1.79,z-.29,.3,.045,.15,brass);
    }
    g.box(x,.04,z,w,h,d,color);
    g.box(x,h,z,w+.06,.07,d+.08,light);
    g.box(x,h+.08,z,.89,.39,.59,ink);
    g.box(x,h+.48,z,.84,.032,.55,0xe5a051);
    for(const side of [-1,1]){
      g.box(x+side*.55,h+.27,z,.22,.082,.18,brass);
      for(let i=0;i<3;i++)g.box(x+side*1.07,h+.07+i*.09,z,.44,.075,.41,light);
    }
    return true;
  }
  if (room.kind==='cell' && tag==='laundry') {
    g.box(x,.04,z,w,h,d,ink);
    for(let i=-1;i<=1;i++) {
      const center=z+i*d/3;
      g.box(x-w/2,.11,center,.1,h-.14,d/3-.04,0xc57c31);
      g.box(x-w/2-.079,.17,center,.073,h-.27,d/3-.17,0xeda846);
      for(let j=0;j<3;j++)g.box(x-w/2-.12,1.2+j*.076,center,.025,.035,.65,ink);
      g.box(x-w/2-.125,.64,center-.36,.09,.29,.08,ink);
      g.box(x-w/2-.175,.847,center-.36,.028,.06,.058,light);
    }
    return true;
  }
  if(room.kind==='tunnel')return true;
  if (kind === 'artifact') return true;
  if (kind === 'lift') {
    g.box(x,0,z,w,h,d,ink);
    for (const s of [-1,1]) {
      g.box(x+s*.498,0,z-.036,.953,2.194,d,0x839caf,.54);
      g.box(x+s*.845,.11,z-d/2-.062,.06,1.99,.062,0xa4bfd0);
    }
    g.box(x+1.162,.89,z-d/2-.045,.182,.45,.08,brass);
    g.box(x+1.161,1.155,z-d/2-.098,.094,.074,.049,0x9cefc0);
    g.box(x+1.161,1.031,z-d/2-.098,.094,.074,.049,ink);
    g.box(x,2.1,z-d/2-.094,2.75,.39,.096,ink);
    sign(g,x,2.145,z-d/2-.16,'LIFT '+(room.kind==='lobby'?'EG':room.unit.split(':')[1]),.06,gold);
    g.floor(x,.038,z-.968,2.38,1.225,0x2f3b4f);
    g.floor(x,.041,z-1.384,2.283,.067,brass);
    return true;
  }
  if (kind === 'bars' || kind === 'grate') {
    // The central panel slides in chapter-art. Its collision stays closed
    // during play until the authored walk through the opening starts.
    const gate=room.kind==='cell' && tag==='gate';
    for (let xx=.04; xx<w; xx+=.28) {
      if(!gate || Math.abs(xx-w/2)>.96)g.box(x-w/2+xx,0,z,.06,h,.072,color,.6);
    }
    for (let yy=.06; yy<h; yy+=h*.3) {
      if(gate) for(const side of [-1,1])g.box(side*(w/4+.46),yy,z,w/2-.92,.066,.093,color);
      else g.box(x,yy,z,w,.066,.093,color);
    }
  } else if (kind === 'steps') {
    if (room.kind==='lobby') {
      g.box(x,.18,z-d/2-.045,2.49,.49,.09,ink);
      sign(g,x,.26,z-d/2-.105,'TREPPE 1',.067,light);
    }
    for (let k=0;k<10;k++) {
      const step = (k+1)*h/10, zz=z-d*.5+d*(k+.5)/10;
      g.box(x,0,zz,w,step,d*.1,color,.55);
      g.box(x,step-.042,zz-d*.047,w,.06,.058,bone);
      for(const s of [-1,1]) {
        g.box(x+s*w*.467,step,zz,.041,.65,.041,ink);
        g.box(x+s*w*.467,step+.61,zz,.092,.089,d*.108,brass);
      }
    }
  } else if (kind === 'rail') {
    g.floor(x,.024,z,w,d,ink);
    for(const s of [-1,1]) {
      for(let i=-2;i<=2;i++) g.box(x+s*w/2,0,z+i*d*.249,.077,h,.085,jade);
      g.box(x+s*w/2,h,z,.11,.085,d,brass);
    }
    for (let i=1;i<9;i++) g.floor(x,.027,z-d/2+d*i*.1,w,.087,0x68605f);
  } else if (kind === 'door') {
    const {level,accent,trim}=towerStyle(room);
    const number=level+'0'+tag.slice(-1);
    g.box(x,0,z,w,h,d,ink);
    g.box(x+.054,.03,z,w,h-.13,d-.15,accent);
    g.box(x+.136,.99,z+.68,.144,.126,.125,brass);
    g.box(x+.18,1.25,z,.06,.69,1.61,brass);
    g.box(x+.21,1.29,z,.036,.61,1.53,ink);
    sideSign(g,x+.24,1.36,z,number,.094,-1);
    g.box(x+.18,.77,z,.05,.12,.57,brass);
    // Wall sconce and a small, individually coloured welcome mat.
    g.box(x+.05,1.48,z-1.14,.26,.49,.26,ink);
    g.box(x+.11,1.55,z-1.14,.26,.35,.31,light);
    g.floor(x+.86,.033,z,1,1.38,trim);
    const stripe=[bone,gold,0x97dfc1][Number(tag.slice(-1))-1];
    for (const s of [-1,1]) g.floor(x+.86+s*.36,.036,z,.054,1.28,stripe);
  } else if (kind === 'rock') {
    for(let i=0;i<3;i++)g.box(x+.22*(i%2),h*i*.31,z,w*(1-.16*i),h*.34,d*(1-.13*i),color,.53);
    crystal(g,x-.11,h,z,.25,.73,room.kind==='mine'?0xff9863:0x55e6dd);
  } else if (kind==='planter') florist(g,x,0,z);
  else if (kind==='plinth') {
    g.box(x,0,z,w,h,d,0x705854,.57);
    g.box(x,.11,z,w+.09,.1,d+.1,brass);
    g.box(x,h-.13,z,w+.12,.13,d+.1,bone);
    g.box(x,.46,z-d/2-.041,.63,.23,.06,brass);
    const index=Number(tag.slice(-1));
    if (index===1) for(let i=0;i<4;i++) crystal(g,x+i*.4-.64,h,z,.27,1.84-i*.32,0x6fe4d9);
    if (index===2) for(let k=0;k<9;k++)g.box(x,h+k*.16,z,1-k*.08,.17,1-k*.08,k%4===0?brass:0x8b4a45);
    if (index===3) for(let j=0;j<8;j++)g.box(x+Math.sin(j*.8)*.3,h+j*.185,z+Math.cos(j*.8)*.3,.51,.19,.5,j%2?jade:brass);
    if (index===4) {
      g.box(x,h,z,1.41,1.06,.87,0xaf7150);
      g.box(x,h+.09,z-.434,1.21,.89,.08,ink);
      for(const side of [-1,1]) g.box(x+.34*side,h+.57,z-.5,.22,.21,.065,0x7bb4bb);
      g.box(x,h+.18,z-.49,.55,.11,.07,bone);
    }
  } else if (tag==='hospital') {
    g.box(x, .267, z,1.715,.24,3.23,0x748e94);
    g.box(x, .5,z,1.686,.179,3.16,0xe1e7dc);
    g.box(x, .667,z+1.123,1.24,.177,.68,light);
  } else if (kind==='desk' && ['teller','nightshop','reception'].includes(tag)) {
    g.box(x,0,z,w,h-.09,d-.1,color,.51);
    g.box(x,h-.093,z,w+.05,.093,d,tag==='teller'?bone:brass);
    if (tag==='teller') {
      g.box(x,h,z,.58,.08,.39,ink);
      g.box(x,h+.08,z,.08,.35,.11,ink);
      g.box(x,h+.255,z,.96,.55,.117,ink);
      g.box(x,h+.315,z-.068,.83,.42,.032,0x36777c);
      for(let i=0;i<3;i++) g.box(x+.1,h+.41+i*.085,z-.088,.33+.092*i,.033,.01,bone);
    }
    for(let i=0;i<14;i++)g.box(x-w*.46+i*w*.07,.12,z-d*.5+.034,.052,h-.3,.068,brass);
    g.box(x,.075,z,w,.066,d+.019,brass);
    if (tag==='nightshop') {
      const teal=0x64efd6,amber=0xf8ba72;
      g.box(0,.26,z-d/2-.029,2.24,.66,.085,ink);
      sign(g,0,.45,z-d/2-.082,'NELA',.085,teal);
      g.box(0,.31,z-d/2-.086,1.88,.029,.021,amber);
      for(const side of [-1,1]){
        // Open cases, colour-coded ammunition and a pegboard silhouette.
        const px=side*2.15;
        g.box(px,h,z,1.91,.057,.74,ink);
        g.box(px,h+.05,z+.33,1.91,.41,.069,0x2e3742);
        for(let i=-3;i<=3;i++){
          g.box(px+i*.231,h+.057,z,.195,.14,.36,[0xaf6846,0x747b9c,0x465365][(i+3)%3]);
          g.box(px+i*.231,h+.186,z,.198,.024,.14,[amber,light,teal][(i+3)%3]);
        }
        const rear=room.d/2-.19;
        g.box(px,1.2,rear,3.43,1.72,.11,0x242136);
        g.box(px,2.78,rear-.08,3.27,.05,.083,teal);
        for(let j=0;j<2;j++){
          const py=1.71+j*.56;
          g.box(px,py,rear-.118,1.37,.17,.13,0x798098);
          g.box(px+side*.94,py+.087,rear-.11,.69,.058,.086,0xb2b7bf);
          g.box(px-side*.92,py-.08,rear-.108,.52,.18,.107,0xba7551);
          g.box(px-side*.36,py-.19,rear-.11,.15,.22,.092,0xa26b55);
          g.box(px,py+.16,rear-.109,.35,.1,.122,j?amber:teal);
        }
      }
    }
    if (tag==='reception') {
      g.box(x,.23,z-d*.5-.024,2.46,.68,.061,towerStyle(room).accent);
      g.box(x,h,z,.12,.45,.13,ink);
      g.box(x,h+.31,z,.81,.43,.114,ink);
      g.box(x-.98,h,z,.37,.06,.35,brass);
      const name=room.branch?({mark:'BONROLLE',bell:'GLOCKEN',grid:'FENSTER'})[room.branch.key]:'EMPFANG';
      sign(g,x,.39,z-d*.5-.07,name,.074,light);
    }
  } else return false;
  return true;
}

export function detailRoom(g, room) {
  const {kind,w,d,fixtures}=room;
  const back=d/2-.133, clinic=kind==='clinic', formal=['bank','museum','lobby'].includes(kind);
  const buried=dark.includes(kind), sewer=kind==='sewer'||kind==='outfall';
  const floor=clinic?0x9abbbd:formal?0xc9b18d:0x5b5a6a;
  if (kind==='service') {
    g.box(0,0,back-.065,2.49,2.83,.12,ink);
    g.box(0,.045,back-.136,2.23,2.65,.09,0x187b6c);
    g.box(0,.96,back-.229,1.88,.136,.106,light);
    // Keep a point of reference at eye height when the upper exit sign
    // is above the first-person crop. The frosted panel shares the room mesh.
    const pane=back-.243;
    g.box(0,1.301,back-.193,1.09,.64,.082,0x104953);
    g.box(0,1.323,pane,1.026,.596,.035,0x223043);
    g.quad([-.47,1.36,pane-.021],[.47,1.36,pane-.021],[.47,1.88,pane-.021],[-.47,1.88,pane-.021],0xf0b67a,0x6dc8cf);
    for(const side of [-1,1]){
      for(let i=0;i<3;i++){
        const x=side*(.184+.114*i),h=[.098,.21,.167][i];
        g.box(x,1.36,pane-.026,.113,h,.008,0x61838a);
        g.box(x-.024,1.392,pane-.032,.042,.025,.006,0xffdda2);
      }
      g.box(side*.254,1.351,pane-.039,.018,.54,.036,0x283b4d);
      g.box(side*.495,1.615,pane-.022,.014,.014,.02,0xa6c3bc);
      g.box(side*.85,.915,back-.224,.118,.22,.15,ink);
      g.box(side*.81,1.245,back-.181,.355,.499,.026,0x19665e);
      for(let j=0;j<3;j++)g.box(side*.81,1.553-.065*j,back-.201,.248,.018,.028,0x258b79);
    }
    // White chevron on the teal centre decal repeats the route marker.
    g.box(0,1.463,pane-.041,.283,.285,.024,0x105352);
    for(let row=0;row<5;row++){
      const half=[.027,.098,.07,.042,.014][row],z=pane-.06;
      const y=row===0?1.511:1.54+row*.029,top=1.569+row*.029;
      g.quad([-half,y,z],[half,y,z],[half,top,z],[-half,top,z],light);
    }
    g.box(0,1.144,back-.191,.437,.154,.04,ink);
    sign(g,0,1.174,back-.215,'WEST',.019,gold);
    g.box(0,2.12,back-.206,2.1,.49,.09,0x173943);
    sign(g,0,2.23,back-.268,'AUSGANG',.06,light);
    g.box(0,2.59,back-.194,2.15,.087,.08,ink);
    for(const side of [-1,1]){
      g.floor(side*1.05,.011,0,.068,d,brass);
      for(let n=-6;n<=6;n++)g.floor(side*1.2,.013,n*1.15,.163,.41,brass);
      for(let n=-2;n<=2;n++)g.box(side*(w/2-.21),2.63,n*3.5,.17,.08,1.42,0x9fefd2);
    }
  } else if (kind==='cell') {
    g.box(-2.79,1.09,-6.82,.51,.76,.18,ink);
    g.box(-2.79,1.22,-6.71,.3,.14,.06,jade);
    for(let j=0;j<3;j++)g.box(-2.79,1.49+j*.08,-6.71,.34,.035,.05,light);
    sign(g,-2.79,2.1,-6.79,'RUF',.069,gold,1);
    g.box(0,0,-d/2+.021,1.72,2.293,.18,0x414e5c);
    for(let k=-2;k<=2;k++) g.box(.119*k,1.423,-d/2+.139,.047,.39,.07,ink);
    g.box(.512,.936,-d/2+.172,.257,.125,.14,brass);
    // Recess over the maintenance hatch. Green light is repeated in the passage.
    g.box(0,0,back-.055,1.97,2.47,.08,0x0d1723);
    g.box(0,2.18,back-.118,.94,.068,.043,0x6be6be);
    for(const side of [-1,1]){
      g.box(side*1.02,0,6.3,.127,2.54,.27,ink);
      g.floor(side*.99,.034,5.63,.075,1.18,gold);
    }
    g.box(0,2.47,6.31,5.94,.151,.24,ink);
    for(let i=-4;i<=4;i++) g.floor(i*.231,.035,5.04,.122,.16,gold);
  }
  if(kind==='tunnel') {
    drawDrains(g);
  } else if (sewer) {
    g.floor(0,.006,0,w*.6,d,0x184655);
    for(let i=0;i<23;i++)g.floor((i*7%8)-3.5,.01,-d/2+.71+i*1.18,.71,.06,0x51a3a1);
    for (const s of [-1,1]) for(let k=0;k<2;k++)g.box(s*(w/2-.37),.45+k*.66,0,.35,.32,d,k?0x8b5037:0x985b40);
  } else if (buried) {
    for (let i=0;i<128;i++) {
      const x = Math.sin(i*714)*w*.43, z=Math.sin(i*43.83)*d*.45;
      g.floor(x,.013+(i%4)*.001,z,.32+.135*(i%6),.32,i%3?0x454162:0x25263c);
    }
    for(let k=0;k<6;k++)crystal(g,Math.sin(k*4)*2.38,0,back-.91,.432,1.2+(k%3)*.67,0x50acaf);
  } else {
    for(let i=0;i<w;i++)for(let j=0;j<d;j++) {
      if(room.branch)g.floor(i-w/2+.5,.004,j-d/2+.5,.984,.984,(i+j)%2?room.branch.floor:0x344456);
      else if (formal || (i+j)%2===0)g.floor(i-w/2+.5,.004,j-d/2+.5,.984,.984,formal&&((i+j)%2)?0xb0a187:floor);
    }
    if (formal || clinic) {
      for (const s of [-1,1]) {
        g.floor(s*1.49,.012,-1.5,.086,d-3,formal?brass:0x308b8f);
        g.floor(s*1.71,.014,-1.5,.043,d-3,formal?jade:light);
      }
      if(kind==='bank') {
        g.floor(0,.009,-2.41,2.87,8.81,0x842f45);
        for(const s of [-1,1])g.floor(s*1.24,.011,-2.41,.069,8.71,0xd2925e);
      }
    }
  }
  if (clinic || formal || kind==='night') {
    for(const s of [-1,1]) {
      const center=s*w*.295, span=w*.23;
      if(room.branch&&s<0)continue;
      g.box(center,.94,back-.049,span+.21,2.122,.092,ink);
      const l=center-span/2,r=center+span/2,z=back-.115;
      g.quad([l,1.04,z],[r,1.04,z],[r,2.95,z],[l,2.95,z],kind==='night'?0xeb784d:0xffd690,0x5a7794);
      for(let i=0;i<11;i++) {
        const cx=l+(i+.5)*span/11, h=.25+(i*5%7)*.101;
        g.box(cx,1.04,z-.026,span/11,h,.03,0x434964);
        if(i%2)g.box(cx,1.04+h*.47,z-.054,.075,.085,.026,0xffcb85);
      }
      for(let j=-1;j<=1;j++)g.box(center+span*j*.47,.955,z-.104,.076,2.075,.115,clinic?0xf1f3d0:ink);
      for(let j=0;j<4;j++)g.box(center,2.61+j*.104,z-.133,span,.046,.137,clinic?bone:brass);
      g.box(center,.914,z-.143,span+.28,.096,.398,clinic?bone:brass);
      if(clinic)for(const j of [-1,1])for(let i=0;i<3;i++)
        g.box(center+j*(span/2+.1-i*.11),.67,z-.304-i*.025,.145,2.47,.15,i%2?0x539995:0x70afa8);
    }
  }
  if(room.branch)branchInterior(g,room,sign);
  const labels={clinic:'ZIMMER 307',bank:'STADTBANK',museum:'INSELMUSEUM',lobby:room.branch?.sign??'WESTKAI',night:'NACHTMARKT',
    jail:'BESUCH',cell:'TRAKT B'};
  if (kind==='stairs') landingArt(g,room);
  if (labels[kind]) {
    const high = clinic||formal||kind==='night';
    const height = kind==='bank' ? 3.95 : high ? 3.44 : (kind==='cell'?2.94:1.6);
    const size = high?.089:.074;
    g.box(0,height-.153,back-.081,labels[kind].length*4*size+.47,.766,.155,ink);
    sign(g,0,height,back-.183,labels[kind],size,clinic?light:gold);
    g.box(0,height-.145,back-.173,labels[kind].length*4*size+.465,.045,.061,brass);
  }
  for (const s of [-1,1]) {
    g.box(s*(w/2-.17),.061,0,.127,.16,d,formal?brass:jade);
    g.box(s*(w/2-.17),1.07,0,.096,.164,d,clinic?0x4c847f:jade);
    g.box(0,.061,s*(d/2-.143),w,.16,.055,formal?brass:jade);
  }
  if (clinic) {
    g.box(0,1.51,back-.174,.786,.262,.122,0x388982);
    g.box(0,1.247,back-.179,.262,.786,.122,0x388982);
  }
  for (const f of fixtures) {
    const {kind,x,z,w,d,h}=f;
    g.floor(x+.114,.026,z-.107,w+.123,d+.182,buried?0x252134:formal?0x67514e:0x4d5e68);
    if (kind==='shelf' && f.tag!=='lockers' && f.tag!=='staff-lockers' && f.tag!=='laundry' && f.tag!=='prison-books') for(let i=0;i<5;i++)for(let j=0;j<3;j++){
      const y=.109+h*(j*.31);
      g.box(x+.36*w,y,z+(i-2)*d*.164,.23,.31,d*.085,[0xe5d4c0,0x669796,0xe98157,0xd88d84][(i+j)%4]);
    }
    if(f.tag==='lockers')for(let i=0;i<10;i++)for(let j=0;j<5;j++){
      const xx=x+(i-4.5)*w*.099;
      g.box(xx,.08+h*j*.192,z-d/2-.051,w*.093,h*.173,.117,jade);
      g.box(xx,.08+h*(j*.192+.08),z-d/2-.119,.088,.06,.029,brass);
    }
  }
}
