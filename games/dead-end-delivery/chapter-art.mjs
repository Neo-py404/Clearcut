// Small story props with an independent lifetime, parented to the current
// interior. Reuse the same meshes throughout a scene, including on reload.
import { crystal } from './room-art.mjs';
import { cellPoster, drainProps } from './underworks-art.mjs';
import { HOME_ID } from './map.mjs';
import {computerSite,computerModel} from './desk.mjs';
import { deskPhone, missedCallPulse } from './premises.mjs';
import { refuge, lineZ, doorZ, gateWidth, gateHeight, gateTravel, shutterProgress } from './warehouse.mjs';
import { packingTime, charger } from './campaign.mjs';
import {safePickups} from './moment-shots.mjs';
const ink=0x172338, gold=0xffb451, mint=0x6be6be, paper=0xffedcb, clay=0xb35448;
const tau=Math.PI*2;

// A shallow, fully modelled sight line into the strongroom. It occupies the
// existing gate fixture and the last half metre before the bank's rear wall.
// The visible stacks match the three tables behind the loading threshold.
export function drawSafeOpening(g){
  const steel=0x31586a,light=0x92ecdd,slate=0x152e42,green=0x369878;
  const edge=(i,wall=false)=>{
    const a=tau*i/32,c=Math.cos(a),s=Math.sin(a);
    const r=wall?Math.min(2.04/Math.max(1e-6,Math.abs(c)),(s>0?1.86:1.64)/Math.max(1e-6,Math.abs(s))):1.238;
    return [r*c,r*s,.005];
  };
  for(let i=0;i<32;i++){
    const a=edge(i),b=edge(i+1);
    g.quad(a,edge(i,true),edge(i+1,true),b,0x1f3946);
    const inside=([x,y])=>[x,y,.34];
    g.quad(a,b,inside(b),inside(a),i%2?steel:0x42687e);
    g.quad([a[0],a[1],.23],[b[0],b[1],.23],[b[0],b[1],.28],[a[0],a[1],.28],
      i%4===0?gold:slate);
  }
  // Solid frame edges close oblique views from the two teller windows.
  for(const side of [-1,1]){
    g.box(side*1.978,-1.64,.7,.12,3.5,1.396,0x274858);
    g.box(side*1.09,-1.31,.82,.33,2.62,1.09,slate);
    g.box(side*.916,-.97,.826,.042,1.95,1.045,light,.8);
    for(let j=0;j<5;j++){
      const y=-.91+j*.39;
      g.box(side*.933,y,.775,.172,.353,.834,j%2?0x50697e:0x607d8e);
      g.box(side*.831,y+.161,.76,.053,.057,.17,gold);
    }
  }
  g.box(0,1.26,.704,4.07,.59,1.393,steel);
  g.box(0,-1.6,.704,4.07,.41,1.393,steel);
  g.box(0,-1.42,1.37,4.07,3.11,.087,slate);
  for(let x=-1;x<=1;x++)for(let j=0;j<5;j++){
    const y=-.87+j*.354,c=x*.55;
    g.box(c,y,1.269,.522,.328,.131,j%2?0x4a667c:0x577486);
    g.box(c,y+.15,1.183,.125,.051,.048,gold);
    g.box(c-.17,y+.207,1.194,.092,.062,.026,paper);
  }
  g.box(0,.968,.754,1.86,.135,.76,ink);
  g.box(0,.93,.73,1.66,.059,.673,light);
  g.box(0,-.536,.765,1.667,.114,.69,ink);
  g.box(0,-.464,.4,1.661,.04,.06,gold);
  for(const x of [-.47,0,.47]){
    g.box(x,-1.2,.76,.122,.71,.39,steel);
    for(let i=0;i<(x<0?4:x>0?5:6);i++){
      const y=-.414+i*.077;
      g.box(x,y,.654,.414,.073,.242,i%2?green:mint);
      g.box(x,y,.648,.085,.076,.262,paper);
    }
  }
}

// Looking back through the open threshold, the red runner and the ribbed
// entrance identify the same public hall. There is no second lock or wheel.
export function drawStrongroomExit(g,w,d){
  const z=-d/2+.148,centre=1.64;
  const steel=0x49657a, trim=0x7f99ac, dark=0x203245;
  const edge=(i,r,depth=0)=>{
    const a=tau*i/32,x=Math.cos(a),y=Math.sin(a);
    if(!r)r=Math.min(2.06/Math.abs(x),(y>0?1.89:1.64)/Math.abs(y));
    return [x*r,centre+y*r,z+depth];
  };
  for(let i=0;i<32;i++){
    const band=(a,b,t,u,col)=>g.quad(edge(i,a,t),edge(i+1,a,t),edge(i+1,b,u),edge(i,b,u),col);
    band(1.54,0,0,0,dark);
    band(1.37,1.54,.018,0,i%2?steel:trim);
    band(1.323,1.37,.024,.018,gold);
    band(1.238,1.323,0,.024,ink);
    band(1.238,1.238,0,-.4,i%2?steel:0x374e62);
    band(1.238,1.238,-.4,-.448,i%4?ink:mint);
    band(1.238,1.238,-.448,-.86,i%2?steel:0x28445a);
  }
  // The camera stays in the room. A shallow return, floor and ceiling
  // behind the ring keep the passage closed from extreme viewing angles.
  const hall=z-5.92;
  g.box(0,0,hall,9.2,4.25,.18,0x41676e);
  g.box(0,-.08,z-3.16,9.2,.08,5.96,0xb59e7d);
  g.box(0,3.96,z-3.16,9.2,.23,5.98,0x4c6869);
  g.floor(0,.008,z-3.16,2.87,5.95,0x842f45);
  g.box(0,.008,hall+.14,2.7,2.94,.12,ink);
  g.box(0,2.62,hall+.24,1.42,.14,.13,mint);
  g.box(0,.008,z+.024,1.73,.183,.315,steel);
  g.box(0,.191,z-.14,1.48,.19,.4,trim);
  for(const side of [-1,1]){
    g.box(side*4.49,0,z-3.15,.23,4.12,5.98,0x34555b);
    g.box(side*3.6,0,z-.59,4.23,4.09,.6,0x335465);
    g.box(side*1.54,0,z-3.38,.49,1.03,2.1,0x215049);
    g.box(side*1.54,1.03,z-3.38,.51,.091,2.11,paper);
    g.floor(side*1.24,.016,z-3.16,.064,5.92,0xc99752);
    g.box(side*.55,.03,hall+.23,1.038,2.462,.11,0x385a6c);
    g.box(side*.55,.87,hall+.312,.919,1.48,.062,0xffda92);
    g.box(side*.55,1.78,hall+.352,.92,.57,.052,0xb6e6df);
    for(let j=0;j<4;j++)g.box(side*(.22+j*.22),.91,hall+.366,.032,1.48,.04,0x738790);
    g.box(side*.55,1.03,hall+.404,.96,.094,.087,gold);
    g.box(side*1.92,.01,z,.148,3.48,.206,steel);
    for(const y of [.4,2.37])g.box(side*1.92,y,z+.062,.122,.68,.096,mint);
    g.box(side*(w/2-1.86),0,z-.013,3.38,.32,.083,dark);
    g.box(side*(w/2-1.86),2.85,z-.013,3.38,.13,.083,steel);
    for(const y of [1.08,1.29,1.5])g.box(side*3.15,y,z,2.24,.074,.068,0x627993);
    g.floor(side*.82,.022,z+.99,.053,1.58,mint);
  }
  // Backlit egress sign. Contrast survives both pixel and economy rendering.
  g.box(0,3.143,z+.04,1.58,.49,.104,ink);
  g.box(0,3.18,z+.102,1.45,.402,.061,0x128577);
  g.box(0,3.211,z+.147,.088,.211,.041,paper);
  for(let i=0;i<4;i++)g.box(0,3.335+i*.046,z+.147,.368-.092*i,.046,.041,paper);
  for(const side of [-1,1])g.box(side*.48,3.271,z+.149,.174,.144,.039,mint);
}

function bankStreetDoors(g){
  // Diffuse street colours behind ribbed safety glass. Warm glass at eye
  // level, an illuminated lintel and brass push bars read even up close.
  g.box(0,0,0,2.71,2.91,.062,ink);
  for(const side of [-1,1]){
    const x=side*.54;
    g.box(x,.04,.042,1.032,2.49,.079,0x315465);
    g.box(x,.74,.091,.906,1.595,.034,0x7fb5be);
    for(let i=0;i<6;i++){
      const dx=x+(i-2.5)*.143;
      g.box(dx,1.5,.119,.135,.783,.035,i%2?0xb4ded6:0x9fc5ca);
      g.box(dx,.79,.123,.135,.697,.042,i%2?0x648293:0x546879);
      g.box(dx,1.464,.138,.135,.127+(i%3)*.126,.045,i%2?0xffbf77:0xffdfac);
    }
    g.box(x,2.12,.153,.92,.06,.038,paper);
    g.box(x,1.08,.171,.894,.121,.137,ink);
    g.box(x,1.16,.235,.77,.066,.084,gold);
    g.box(x,.18,.108,.943,.286,.075,0x607781);
    g.box(side*1.16,.04,.057,.078,2.773,.116,gold);
  }
  g.box(0,2.53,.112,1.16,.24,.122,0x287469);
  g.box(0,2.592,.19,.887,.097,.046,mint);
  g.floor(0,.038,.6,2.277,1.113,0x2b4658);
  for(let i=0;i<7;i++)g.floor(0,.041,.134+i*.146,2.201,.057,0x44616b);
}

export function envelope(g) {
  g.box(0,0,0,.67,.03,.41,paper);
  g.box(.15,.032,.1,.14,.01,.12,clay);
  g.floor(-.13,.031,.03,.29,.02,ink);
  g.floor(-.13,.031,-.04,.29,.02,ink);
  g.floor(-.18,.031,-.11,.19,.02,ink);
  g.box(0,.035,-.16,.65,.011,.048,0xe99047);
}
// One batch for the set dressing from the opening shot. The view is backed
// by the same solid wall as before, so it needs no second camera or scenery.
function kitchenSet(g,room,desk){
  const wall=-room.w/2+.142,center=-1.47;
  const pane=(layer,z,y,w,h,c,top=c)=>{
    const x=wall+layer,l=center+z-w/2,r=l+w;
    g.quad([x,y,l],[x,y,r],[x,y+h,r],[x,y+h,l],c,top);
  };
  pane(0,0,.67,4.45,2.53,ink);
  pane(.007,0,.77,4.24,2.32,0xd87272,0x223762);
  for(let i=0;i<11;i++){
    const z=(i-5)*.38, h=.37+(i*7%9)*.122;
    pane(.015,z,.77,.39,h,0x28304b,0x425782);
    if(i%3===1)pane(.015,z,.77+h,.034,.27,0x303f5e);
    for(let level=0;level<Math.floor(h/.19);level++){
      pane(.022,z+(level%2?.084:-.084),.842+level*.183,.093,.08,
        (level+i)%3===0?0xffd893:(i%3?0x6676a3:0xadd4dc));
    }
  }
  for(let i=0;i<5;i++){
    const z=(i-2)*.83+.027,h=.29+(i*5%3)*.24;
    pane(.028,z,.765,.78,h,0x101f39);
    for(let j=0;j<3;j++)pane(.035,z+(j-1)*.193,.836,.117,.163,j===1?0x35516e:0xffcb82);
  }
  for(const side of [-1,1]){
    g.box(wall+.07,.72,center+side*.74,.072,2.44,.069,0x19283c);
    for(let i=0;i<4;i++)g.box(wall+.13+i%2*.036,.42,center+side*(1.86+i*.13),
      .123,2.88,.14,i%2?0x84374a:0x64293e,.77);
    g.box(wall+.18,1.25,center+side*2.015,.105,.089,.52,0xe19857);
  }
  g.box(wall+.064,2.47,center,.091,.073,4.26,ink);
  g.box(wall+.105,.69,center,.27,.12,4.58,0xd89466);
  for(let i=0;i<3;i++){
    const z=center-1.26+.198*i;
    g.box(wall+.14,.81,z,.168,.234+i*.061,.171,[0x734849,0x40667c,0xb35941][i]);
    pane(.229,z-center,.86,.128,.043,paper);
  }
  const {x,z,h}=desk;
  // A green mug, red key fob and brass task lamp echo the film, leaving
  // the near edge of the table clear for the bill and vibrating phone.
  g.box(x-.435,h,z-.387,.196,.228,.196,0x0f6367);
  g.box(x-.435,h+.213,z-.387,.207,.032,.207,paper);
  g.floor(x-.435,h+.249,z-.387,.168,.168,0x352135);
  g.box(x-.554,h+.045,z-.387,.077,.14,.045,0x197778);
  g.box(x-.495,h+.011,z+.354,.151,.025,.099,0xdc313e);
  g.box(x-.348,h+.016,z+.347,.179,.016,.034,gold);
  g.box(x-.279,h+.017,z+.371,.034,.016,.078,gold);
  g.box(x+.405,h,z-.405,.303,.042,.267,ink);
  g.box(x+.455,h+.042,z-.405,.044,.503,.044,gold,.61);
  g.box(x+.318,h+.533,z-.405,.317,.044,.044,gold);
  g.box(x+.192,h+.478,z-.405,.128,.122,.128,ink);
  g.box(x+.192,h+.387,z-.405,.244,.095,.24,ink);
  g.box(x+.192,h+.363,z-.405,.221,.03,.222,0xffdd8c);
  g.floor(x+.192,h+.359,z-.405,.221,.221,0xffe6ab);
}
function flowers(g) {
  g.box(0,0,0,.3,.11,.3,0x69c1bf);
  g.box(0,.09,0,.34,.24,.34,0x257689,.67);
  g.box(0,.31,0,.24,.086,.24,0x9de6c7);
  for(let i=0;i<7;i++) {
    const x=Math.cos(2.4*i)*.188,z=Math.sin(2.4*i)*.153,h=.61+.035*(i%4);
    g.box(x*.75,.38,z*.75,.027,h-.38,.03,0x4e8b43);
    g.box(x-.04,.458,z,.139,.042,.071,0x8bbe4c);
    g.box(x,h-.112,z,.14,.13,.14,[0xff7b83,0xffb333,0xffe5d0][i%3]);
    g.box(x+.01,h,z,.07,.046,.059,gold);
  }
}
function bag(g) {
  g.floor(0,.005,0,1.06,.63,0x493a4a);
  g.box(0,.007,0,.94,.385,.53,0x28655d,.61);
  g.box(0,.39,0,.86,.081,.49,0x4b8981);
  g.box(0,.452,0,.77,.028,.036,gold);
  for(const s of [-1,1]) {
    g.box(s*.454,.06,0,.12,.24,.46,0x417269);
    g.box(s*.218,.008,0,.065,.466,.556,ink);
    g.box(s*.218,.23,-.28,.075,.063,.019,gold);
    g.box(s*.218,.466,0,.06,.159,.067,ink);
  }
  g.box(0,.61,0,.476,.058,.068,ink);
  g.box(-.056,.19,-.275,.174,.107,.026,paper);
  for(let i=0;i<3;i++)g.box(-.082+.043*i,.206,-.29,.019,.069,.014,ink);
}
function ledger(g) {
  g.box(0,0,0,.681,.153,.43,ink);
  g.box(0,.02,0,.67,.117,.445,paper);
  g.box(0,.143,0,.69,.037,.47,clay);
  g.floor(0,.183,0,.29,.19,gold);
  g.floor(0,.187,0,.242,.14,ink);
  g.box(0,.161,0,.051,.08,.48,0x844b3b);
}
function lantern(g) {
  g.box(0,0,0,.36,.1,.36,ink);
  g.box(0,.1,0,.266,.39,.266,0xff9237);
  g.box(0,.16,0,.27,.25,.27,0xffe794);
  for(const s of [-1,1]) {
    g.box(s*.157,.076,0,.042,.412,.047,ink);
    g.box(s*.119,.536,0,.042,.132,.047,ink);
  }
  g.box(0,.476,0,.389,.096,.389,0xa05f3d);
  g.box(0,.66,0,.25,.048,.046,ink);
}
function disc(g) {
  for(let i=0;i<12;i++) {
    const a=i*tau/12;
    g.box(Math.cos(a)*.21,Math.sin(a)*.21,0,.14,.14,.08,gold);
  }
  g.box(0,-.18,0,.36,.37,.096,0xce7636);
  g.box(0,-.078,-.052,.055,.21,.04,paper);
  g.box(0,-.07,-.051,.189,.051,.039,paper);
}
function wheel(g) {
  for(let i=0;i<16;i++){
    const a=i*tau/16;
    g.box(Math.cos(a)*.388,Math.sin(a)*.388-.048,0,.144,.153,.083,0xeb6252,.46);
  }
  g.box(0,-.41,0,.081,.82,.07,clay);
  g.box(0,-.04,0,.82,.08,.07,clay);
  g.box(0,-.115,0,.218,.23,.2,gold);
}
export function environmentDetails(g,room) {
  const {kind}=room;
  if (kind==='night') {
    for(const s of [-1,1]) {
      for(let k=-1;k<=2;k++){
        const z=k*2.1+.28;
        for(let i=0;i<3;i++){
          g.box(s*7.054,.13+i*.637,z, .45,.451,1.77,[0x238883,0xbb644d,0x766396][(i+k+1)%3],.56);
          g.box(s*6.819,.334+i*.637,z,.045,.077,.499,0xffc473);
        }
      }
      for(let j=0;j<5;j++) {
        const x=s*(j*.972+1.694), z=1.9+(j%2)*.28, y=3.02+.207*Math.sin(j*1.51);
        g.box(x,y,z,.07,4.7-y,.055,ink);
        g.box(x,y-.64,z,.389,.621,.389,j%2?0xe97066:0xffb451,.5);
        for(const t of [-.679,0]) g.box(x,y+t,z,.32,.071,.32,ink);
        g.box(x,y-.38,z,.4,.134,.4,0xffeaa4);
      }
    }
  }
  if (kind==='cell') {
    const table=room.fixtures.find(f=>f.kind==='table');
    for(let i=0;i<4;i++) {
      const x=table.x+.54*(i%2), z=table.z-.386+.52*Math.floor(i/2);
      g.box(x,table.h,z,.434,.034+i*.02,.396,paper);
      for(let j=-2;j<=2;j++)g.floor(x,table.h+.036+i*.02,z+j*.052,.34-j*.027,.019,0x72789a);
    }
    for(const f of room.fixtures.filter(f=>f.kind==='bed')) {
      g.box(f.x,f.h-.051,f.z-.51,f.w*.87,.084,f.d*.53,0x607ca0);
      g.box(f.x,f.h-.063,f.z+.969,f.w*.67,.148,.648,paper);
    }
  }
  if(kind==='sewer'||kind==='outfall') {
    for(const s of [-1,1])g.box(s*.5,0,room.d/2-.27,.092,3.15,.119,0xb1a391);
    for(let k=0;k<10;k++)g.box(0,k*.31+.22,room.d/2-.309,1.02,.073,.082,0xe6a45b);
  }
  for(const f of room.fixtures) {
    if(f.kind!=='artifact')continue;
    const {x,z}=f;
    g.box(x,.023,z,1.06,.22,.88,0x353851,.37);
    if(kind==='cave') {
      for(const s of [-1,1]) crystal(g,x+s*.305,.2,z+.09,.153,s>0?.713:.993,0x6cd5cc);
    } else if(kind==='mine') {
      g.box(x,.24,z,.91,.53,.749,0x8e553a,.5);
      for(const s of [-1,1])g.box(x+s*.32,.25,z,.082,.533,.78,0x412d34);
      g.box(x,.75,z,1.06,.075,.87,0xcb9250);
    } else {
      g.box(x,.21,z,.369,1.16,.439,0x5f7586,.56);
      g.box(x,1.28,z,.496,.113,.475,0x9c855c);
    }
  }
}

// One continuous slab behind the ribs seals the doorway at every camera
// height. The outer face uses the same steel, rollers and locking bar.
export function shutterPanel(g){
  const w=gateWidth+.16,h=gateHeight+.025,steel=0x23384b;
  g.box(0,0,0,w,h,.153,steel,.66);
  for(let i=0;i<13;i++){
    const y=.066+i*.202;
    g.box(0,y,.086,w-.16,.177,.057,i===4?0xcb702d:0x366079,.69);
    g.box(0,y+.154,.118,w-.17,.015,.013,i===4?0xffc55b:0x6892a2);
  }
  for(const side of [-1,1]){
    const x=side*(w/2-.071);
    g.box(x,0,.093,.139,h,.085,steel);
    g.box(x,.045,.139,.038,h-.09,.026,0x8aa0a7);
    for(let i=0;i<5;i++)g.box(x,.186+i*.574,.155,.057,.057,.022,0xbdc7c4);
    g.box(x,gateHeight-.061,.03,.225,.144,.157,ink);
  }
  g.box(0,0,.104,w,.085,.102,ink);
  g.box(1.057,.827,.141,.294,.722,.055,steel);
  for(const y of [.912,1.37])g.box(1.057,y,.201,.098,.077,.139,gold);
  g.box(1.057,.902,.26,.082,.55,.075,gold);
  // Two pale directional chevrons on the orange belt.
  for(const x of [-.36,-.075])for(const dy of [-1,1]){
    g.quad([x,.955,.131],[x+.112,.955,.131],[x+.234,.955+dy*.135,.131],
      [x+.121,.955+dy*.135,.131],paper);
  }
}

export function chapterArt(pc,app,parent,material,Geometry,room) {
  function prop(paint,x,y,z,tag) {
    const g=new Geometry();
    paint(g);
    const mesh=g.render(pc,app,parent,tag,material);
    mesh.setLocalPosition(x,y,z);
    return mesh;
  }
  const pcDesk=computerSite(room);
  const laptop=pcDesk&&prop(computerModel,pcDesk.x+.25,pcDesk.h+.004,pcDesk.z,'Raster 86');
  if(room.id===refuge) {
    const front=-room.d/2;
    const shutter=prop(shutterPanel,0,0,front+.183,'Kanalhof · Schiebetor');
    prop(g=>{
      // Recessed service passage and guide rails. The closed wall behind
      // the threshold also hides the empty world when the gate is open.
      g.box(0,0,front-1.83,gateWidth+.73,3.16,.19,0x142033);
      g.floor(0,.012,front-.91,gateWidth+.41,2.02,0x344153);
      g.floor(0,gateHeight,front-.91,gateWidth+.41,2.02,ink);
      for(const side of [-1,1]){
        g.box(side*(gateWidth/2+.078),0,front-.82,.178,2.9,1.87,0x233747);
        for(let i=0;i<3;i++)g.box(side*(gateWidth/2-.018),0,front-.3-i*.65,.082,2.77,.059,0x475870);
      }
      g.box(-1.68,gateHeight+.044,front+.238,6.94,.154,.168,ink);
      g.box(-1.68,gateHeight+.088,front+.334,6.84,.044,.032,0x93a6a4);
      g.floor(-1.68,.024,front+.235,6.94,.115,0x485463);
      const wood=0x5e3635,brass=0xe6ac54,trim=0x201b28;
      // Marquetry, green baize, counted notes, ledger, coasters and a brass
      // lamp are a single static mesh, even on the lowest quality profile.
      g.box(0,.806,1.81,4.47,.04,1.74,wood);
      g.box(0,.846,1.81,4.17,.016,1.48,brass);
      g.box(0,.862,1.81,4.11,.023,1.41,0x19755d);
      for(let i=-3;i<=3;i++){
        const z=i%2?1.86:1.68;
        g.box(i*.19,.885,z,.15,.055,.23,0x94c884);
        g.box(i*.19,.94,z,.152,.008,.053,0xf9d38b);
      }
      for(const side of [-1,1]){
        g.box(side*1.67,.889,1.91,.27,.022,.27,trim);
        g.box(side*1.67,.96,1.91,.14,.13,.14,0xa86332);
        g.box(side*1.67,1.033,1.91,.15,.024,.15,brass);
        g.box(side*.97,3.06,1.81,.029,1.06,.029,brass);
        g.box(side*.97,2.5,1.81,.23,.12,.22,trim);
        g.box(side*.97,2.4,1.81,.53,.105,.45,0x16625a);
        g.box(side*.97,2.33,1.81,.67,.04,.56,brass);
        g.box(side*.97,2.29,1.81,.52,.051,.39,0xffedb8);
        for(let i=0;i<7;i++){
          const x=side*(1.12+i*.86);
          g.box(x,1.46,5.77,.077,2.95,.083,wood);
          g.box(x,1.09,5.7,.081,.074,.095,brass);
        }
      }
      g.box(1.03,.885,1.48,.51,.038,.41,0xd3b981);
      for(let j=0;j<5;j++)g.box(1,.927,1.34+j*.063,.313,.009,.015,trim);
      // Pinboard on the rear wall with the A7 roads and a red thread.
      g.box(0,1.87,5.68,3.45,1.78,.095,brass);
      g.box(0,1.87,5.602,3.31,1.64,.08,0x233944);
      for(let i=-2;i<=2;i++){
        g.box(.55*i,1.81,5.55,.41,1.29,.026,0x38535a);
        g.box(.55*i,1.74,5.526,.45,.049,.02,0xa3b2a0);
        g.box(.55*i,2.05+i*.105,5.506,.55,.066,.016,0xf67959);
        g.box(.55*i,2.05+i*.105,5.487,.095,.1,.04,0xffcf62);
      }
    },0,0,0,'Kanalhof · Besprechungstisch');
    const mark=prop(g=>{
      for(const side of [-1,1]){
        g.box(side*1.13,.016,0,.08,.016,1.45,gold);
        for(let i=0;i<5;i++)g.box((i-2)*.472,.016,.693*side,.328,.017,.081,gold);
        for(let i=0;i<3;i++)g.box(side*(.073+i*.127),.017,-.296+i*.101,.129,.021,.11,gold);
      }
    },0,0,lineZ,'Loading zone');
    // Each lamp grazes its own side of the service entrance. Colours only,
    // without a screen flash or another light pass on tablet GPUs.
    const beacons=[-1,1].map(side=>prop(g=>{
      const edge=side*(gateWidth/2-.044);
      g.box(edge,.04,0,.055,gateHeight-.082,.047,0x6dbfff);
      g.box(side*gateWidth/4,gateHeight-.048,0,gateWidth/2,.04,.044,0x96deff);
      g.quad([side*.25,.018,.26],[side*.8,.018,.26],
        [side*2.52,.018,1.84],[side*.75,.018,1.84],0x517daa,0x454d71);
      for(let j=-1;j<=1;j++) {
        // The shutter parks over the left window during the breach.
        if(side<0)continue;
        const x=side*4.22+j*.965;
        g.quad([x-.45,1.55,0],[x+.45,1.55,0],
          [x+.45,2.2,0],[x-.45,2.2,0],0x3579cb,0x508eac);
      }
    },0,0,doorZ-.515,'Light through the frame'));
    return s=>{
      const progress=shutterProgress(s);
      shutter.setLocalPosition(-gateTravel*progress,0,front+.183);
      mark.enabled=s.film.scene==='stand'||s.film.scene==='raid'&&!s.life.ammo;
      const active=s.film.scene==='raid'&&progress>.36, phase=s.time%1.73;
      beacons[0].enabled=active&&(s.stillCuts||phase<.61);
      beacons[1].enabled=active&&(s.stillCuts||phase>.7&&phase<1.31);
    };
  }
  if(room.kind==='cell') {
    prop(g=>{
      g.box(0,0,-.09,2.73,2.86,.11,0x4e6876);
      g.box(0,.025,0,2.58,.1,.21,gold);
      g.box(0,2.85,0,2.75,.13,.18,ink);
      for(const side of [-1,1])g.box(side*1.31,0,0,.15,2.85,.18,ink);
      for(let i=-4;i<=4;i++)g.box(i*.27,0,.06,.074,2.78,.095,ink);
      for(const y of [.36,1.12,2.37])g.box(0,y,.1,2.61,.08,.12,ink);
      g.box(.89,1,.18,.32,.3,.13,0x97b9bd);
      g.box(.91,1.1,.26,.06,.1,.034,ink);
    },0,0,-6.76,'Main cell gate');
    const gateLight=prop(g=>g.box(0,0,0,.91,.16,.22,mint),0,2.98,-6.69,'Unlocked gate light');
    const rosiMarker=prop(g=>{g.box(0,0,0,.25,.25,.25,mint);g.box(0,.3,0,.08,.26,.08,paper);},-3.06,2.35,-.47,'Rosi objective marker');
    prop(g=>{
      g.floor(0,0,0,.98,.93,0x104e58);
      for(const side of [-1,1]){
        g.floor(side*.2,.007,0,.35,.55,paper);
        for(let i=-1;i<=1;i++)g.floor(side*.2,.012,i*.133,.23,.028,0x79544c);
      }
    },-6.87,.019,-4.45,'Reading corner book marker');
    const updatePoster=cellPoster(prop);
    const ladderTrail=prop(g=>{
      for(const side of [-1,1])for(let i=0;i<5;i++)
        g.floor(side*(.64-i*.125),.02,-i*.17,.155,.15,mint);
    },0,0,5.86,'Maintenance gate floor arrows');
    const panel=prop(g=>{
      for(let k=-3;k<=3;k++)g.box(k*.28,0,0,.067,2.46,.093,ink,.46);
      for(let k=0;k<4;k++) g.box(0,.06+k*.732,0,1.94,.078,.165,ink);
      g.box(0,.89,-.08,.78,.25,.13,0x536579);
      g.box(0,.81,-.16,.21,.16,.115,gold);
    },0,0,6.2,'Service gate');
    const score=prop(g=>g.box(.33,.95,-.164,.1,.093,.04,mint),0,0,6.2,'File progress');
    const shower=prop(g=>{
      for(let i=0;i<8;i++)g.box(Math.cos(i*2.39)*.22,.25*Math.sin(i*2.39),-.06*i,.035,.073,.04,i%2?gold:paper);
    },0,.93,6.14,'Metal filings');
    const marker=prop(g=>{
      for(let s=0;s<4;s++)g.box(0,.124*s,0,.18+s*.179,.13,.18+s*.179,gold);
      g.box(0,.63,0,.17,.28,.17,paper);
    },7.43,2,-1.15,'Laundry marker');
    const guide=prop(g=>{
      for(let n=0;n<7;n++) for(const side of [-1,1]) for(let j=0;j<3;j++)
        g.floor(n*.91-.11*j,.04,j*.133*side,.138,.15,gold);
    },.75,0,-1.15,'Laundry directions');
    return s=>{
      const c=s.jail;
      if(!c)return;
      updatePoster(s);
      rosiMarker.enabled=!c.spoon&&!c.marked&&!c.file&&!c.key&&!c.help&&!c.rosi;
      gateLight.enabled=!!c.key||c.reviewed&&!c.penalty;
      ladderTrail.enabled=!!c.file||c.scores===6;
      const shift=(c.open||0)*2.03;
      panel.setLocalPosition(shift,0,6.2);
      score.enabled=!!c.scores;
      if(score.enabled){
        score.setLocalScale(c.scores,1,1);
        score.setLocalPosition(shift-.38*c.scores+.34,0,6.18);
      }
      const stroke=(c.strokeUntil||0)-s.time;
      shower.enabled=stroke>0;
      if(stroke>0){
        shower.setLocalPosition(Math.sin(stroke*18)*.19,.41+stroke*1.64,6.03);
        shower.setLocalEulerAngles(0,0,stroke*286);
      }
      marker.enabled=guide.enabled=!!c.marked && !c.file && c.refillAt<=c.elapsed && c.scores<6;
      if(marker.enabled)marker.setLocalPosition(7.43,1.9+Math.sin(s.time*4.2)*.135,-1.15);
    };
  }
  if(room.kind==='tunnel')return drainProps(prop);
  // A shrinking light strip and a solid red bar mirror the risk text and
  // timer. No flashing effect, extra timer or mesh allocation on update.
  function serviceSignal(hall) {
    const strip=color=>prop(g=>g.box(0,0,0,hall?.05:2.14,.105,hall?2.15:.05,color),
      hall?-8.535:0,hall?2.52:2.59,hall?-1.25:8.52,'Dispatch signal');
    const ready=strip(mint),late=strip(0xff5846);
    return s=>{
      const time=s.film.dispatchAt-s.time;
      late.enabled=!!s.film.dispatchAt && (!s.film.bloodless||time<=0);
      ready.enabled=!late.enabled;
      if(ready.enabled) {
        const span=s.film.dispatchAt?Math.max(.07,Math.min(1,time/36)):1;
        ready.setLocalScale(hall?1:span,1,hall?span:1);
      }
    };
  }
  if(room.kind==='service')return serviceSignal(false);
  if(room.kind==='bank') {
    const status=serviceSignal(true);
    prop(bankStreetDoors,0,0,-room.d/2+.028,'Westkai entrance');
    // The only safe is built into the wall directly behind Juri. Anchor every
    // moving part and the keypad to the same fixture used by filmPoint.
    const gate=room.fixtures.find(f=>f.tag==='vault-gate');
    const front=gate.z-gate.d/2-.045, centre=1.64;
    const ring=(g,inner,outer,z,paint,detail=paint)=>{
      const p=(i,r)=>[Math.cos(tau*i/32)*r,Math.sin(tau*i/32)*r,z];
      for(let i=0;i<32;i++)g.quad(p(i,inner),p(i,outer),p(i+1,outer),p(i+1,inner),i%2?paint:detail);
    };
    prop(g=>{
      drawSafeOpening(g);
      for(const side of [-1,1]){
        g.box(side*1.9,-1.64,-.031,.114,3.42,.115,0xb68049);
        for(const y of [-1.63,1.51])g.box(side*1.9,y,-.038,.205,.244,.142,gold);
      }
      ring(g,1.34,1.55,-.02,0x49517b,0x66749c);
      ring(g,1.27,1.34,-.026,gold);
      g.box(-1.72,-.69,-.11,.5,.84,.17,ink);
      for(let i=0;i<9;i++) g.box(-1.85+i%3*.13,-.58+Math.floor(i/3)*.146,-.21,.094,.107,.055,paper);
      g.box(0,-1.59,-.3,1.48,.072,.64,0x65787d);
    },gate.x,centre,front,'Strongroom frame');
    const disk=prop(g=>{
      ring(g,0,1.25,0,0x193e44);
      ring(g,.95,1.06,-.02,0x415977);
      ring(g,.53,.63,-.025,0xd99852);
      for(let i=0;i<16;i++) {
        const a=i*tau/16;
        g.box(1.14*Math.cos(a),1.14*Math.sin(a)-.047,-.043,.095,.095,.082,0xa8b8ba);
      }
      for(let i=0;i<6;i++){
        const p=(r,o)=>[Math.cos(i*tau/6+o)*r,Math.sin(i*tau/6+o)*r,-.067];
        g.quad(p(.1,-.68),p(.82,-.08),p(.82,.08),p(.1,.68),gold);
      }
      ring(g,0,.22,-.081,paper);
      ring(g,0,.13,-.091,gold);
    },gate.x,centre,front-.13,'Strongroom lock');
    const light=prop(g=>g.box(0,0,0,.33,.102,.05,mint),gate.x-1.72,centre-.05,front-.24,'Unlocked');
    const charge=prop(g=>{
      g.box(0,-.18,0,.22,.3,.16,ink);
      g.box(0,.12,0,.14,.06,.11,paper);
      g.box(0,-.066,-.09,.19,.068,.04,0xff423f);
    },gate.x,centre-.02,front-.36,'Warning');
    const burst=prop(g=>{
      for(let i=0;i<17;i++) {
        const a=tau*i/17,r=.45+(i%4)*.22;
        g.box(Math.cos(a)*r,Math.sin(a)*r-.21,-r,.32,.42,.52,[clay,paper,gold][i%3]);
      }
      g.box(0,-.59,-.67,1.22,1.18,.92,0xffe09b);
    },gate.x,centre-.02,front-.34,'Burst');
    return s=>{
      const f=s.film;
      status(s);
      const open=['unlocked','leave'].includes(f.scene);
      const age=f.scene==='leave'?s.time-(s.bankEchoAt??-100):s.time-f.since;
      const t=f.scene==='leave'?1:open?Math.min(1,age/(f.blast ? .26 : .84)):0;
      light.enabled=open;
      const escape=f.scene==='leave'&&f.retreatAt>s.time;
      charge.enabled=(f.scene==='fuse'||escape)&&Math.floor(s.time*6)%2===0;
      if(charge.enabled)charge.setLocalPosition(gate.x-(escape?.41:0),escape?.32:centre-.02,front-.36);
      disk.enabled=t<1;
      if(disk.enabled) {
        disk.setLocalEulerAngles(0,0,-Math.min(1,t*3)*75);
        disk.setLocalPosition(gate.x,centre+(t*t)*3.25,front-.13);
      }
      burst.enabled=open && f.blast && age>=0 && age<.39 && !s.stillCuts;
      if(burst.enabled){
        const r=.105+1.04*Math.sin(Math.PI*(age/.39)**.72);
        burst.setLocalPosition(gate.x,f.scene==='leave'?.83:centre-.02,front-.34);
        burst.setLocalScale(r,r,r);
        burst.setLocalEulerAngles(0,0,age*64);
      }
    };
  }
  if(room.kind==='vault') {
    prop(g=>{
      drawStrongroomExit(g,room.w,room.d);
      for(const side of [-1,1]) {
        for(let i=0;i<10;i++) for(let j=0;j<4;j++) {
          const x=side*4.59,y=j*.63+.08,z=-4.33+i*1.06;
          g.box(x,y,z,.13,.58,.99,(i+j)%2?0x4f6c78:0x637e87);
          g.box(x-side*.08,y+.28,z,.08,.079,.27,gold);
        }
        // The warm colour is reserved for the live route. These painted
        // plinths hug the locker wall and never lead underneath a desk.
        g.floor(side*4.31,.033,.31,.13,10.72,0x375263);
        for(let i=0;i<10;i++)g.floor(side*4.23,.034,-4.33+i*1.06,.24,.065,0x7295a3);
      }
      g.box(0,.01,6.22,11.86,2.8,.36,ink);
      for(let i=0;i<11;i++) for(let j=0;j<4;j++) {
        g.box((i-5)*1.03,j*.61+.03,5.97,.99,.56,.22,0x667d86);
        const x=(i-5)*1.03, y=j*.61;
        g.box(x,y+.275,5.842,.355,.143,.052,0x26394f);
        g.box(x,y+.34,5.802,.27,.076,.08,0xe6aa5e);
        g.box(x-.328,y+.447,5.839,.183,.085,.047,paper);
        g.box(x+.345,y+.297,5.832,.084,.109,.06,0x253447);
      }
      for (const f of room.fixtures) if(f.tag==='money') {
        g.floor(f.x,.023,f.z,f.w+.12,f.d+.12,0x32435d);
        g.floor(f.x,.916,f.z,f.w-.095,f.d-.11,0x2c6d63);
        for(const s of [-1,1])g.box(f.x,.841,f.z+s*f.d*.5,f.w,.035,.031,gold);
      }
      g.box(0,2.48,5.961,11.3,.135,.414,0x243544);
      for(const s of [-1,1]){
        g.box(s*4.659,2.53,.4,.49,.18,10.93,ink);
        g.box(s*4.404,2.57,.4,.032,.059,10.86,0x9becde);
        g.box(s*2.82,3.69,.4,.183,.16,11.96,0x344559);
        for(let i=0;i<3;i++){
          g.box(s*2.82,3.605,(i-1)*3.9,.137,.086,2.98,0xcdece5);
          g.box(s*3.54,3.81,(i-1)*3.9,1.54,.24,.12,0x344559);
        }
      }
    },0,0,0,'Deposit boxes');
    const piles=room.fixtures.filter(f=>f.tag==='money');
    const stacks=piles.map(({x,z},index)=>prop(g=>{
      if(index===2) return bag(g);
      for(let i=0;i<4;i++) {
        g.box(0,i*.102,0,.74,.095,.38,i%2?0x46a878:mint);
        g.box(0,i*.102,-.005,.13,.102,.41,paper);
      }
    },x,.925,z,'Money stack'));
    return s=>stacks.forEach((mesh,i)=>{
      const t=(s.time-(s.film.collectingAt??-Infinity))/packingTime;
      const lifting=i===s.film.bundles && t>=0 && t<1;
      const grip=lifting&&!s.moment?.manual&&s.moment?.shot?.id===safePickups[i]?s.moment.shot.grip:0;
      mesh.enabled=i>=s.film.bundles&&(!grip||t<grip);
      if(lifting&&mesh.enabled) {
        const {x,z}=piles[i];
        // Slide the item to the counter edge until the exact contact frame.
        // Reduced motion and mid-animation reloads have no separate hand prop.
        const u=grip?Math.max(0,(t-.09)/(grip-.09)):t;
        const ease=u*u*(3-2*u),scale=grip?1-.37*ease:1-.86*(t**6);
        const heading=grip?s.moment.heading:s.heading;
        const reach=grip?.72:0;
        const dx=.23*Math.cos(heading)+reach*Math.sin(heading);
        const dz=-.23*Math.sin(heading)+reach*Math.cos(heading);
        mesh.setLocalScale(scale,scale,scale);
        mesh.setLocalEulerAngles(12*Math.sin(u*Math.PI),ease*54,ease*9);
        mesh.setLocalPosition(x+(s.x+dx-x)*ease,.925+(grip?.144*ease:.58*Math.sin(t*Math.PI)),z+(s.z+dz-z)*ease);
      }else if(i===s.film.bundles) {
        mesh.setLocalPosition(piles[i].x,.925,piles[i].z);
        mesh.setLocalEulerAngles(0,0,0);
        mesh.setLocalScale(1,1,1);
      }
    });
  }
  if(room.kind==='clinic') {
    prop(flowers,-2.72,.889,2.47,'Flowers');
    // The pillow is our first-person camera. Keep the sterile field and lamp
    // in one mesh, asleep on ordinary visits, even on the lowest preset.
    const theatre=prop(g=>{
      const teal=0x278d93, cloth=0x69c2be, light=0xd3ece2, steel=0x65848e, dark=0x1e3548;
      g.box(0,.822,0,1.87,.106,2.93,teal);
      g.box(0,.922,-.14,1.06,.116,2.28,cloth);
      g.box(0,.94,1.12,1.27,.25,.65,cloth);
      g.box(0,1.13,.818,1.25,.034,.095,0x8ad7ca);
      for(const side of [-1,1]){
        const x=.188*side;
        g.box(x,.981,-.12,.311,.154,1.82,side===1?0xcf875d:0x87d7c8);
        g.box(x,1.123,-.16,.307,.069,.82,side===1?light:cloth);
        g.box(x,1.08,-.99,.286,.182,.26,light);
        g.box(.907*side,.4,-.16,.102,.57,2.4,teal);
      }
      for(const z of [-.48,-.35,-.03,.1])g.box(.188,1.193,z,.305,.014,.051,0xa0c4bc);
      // Monitor, cable column and cyan pulse trace.
      g.box(0,.01,-2.26,.79,.14,.53,steel);
      g.box(0,.13,-2.26,.111,1.32,.109,steel);
      g.box(0,1.28,-2.21,1.22,.78,.224,dark);
      g.box(0,1.35,-2.089,1.09,.59,.021,0x0a2335);
      const pulse=[0,0,0,0,1,0,-1,5,-3,0,0,1,1,0,0,0,1,0,0,0];
      pulse.forEach((y,i)=>{
        const prev=pulse[Math.max(0,i-1)];
        g.box(i*.049-.47,1.61+Math.min(y,prev)*.043,-2.07,.05,.024+Math.abs(y-prev)*.043,.016,0x55fcbb);
      });
      g.box(-.12,1.415,-2.068,.73,.047,.02,0x56c3ce);
      g.box(.387,1.415,-2.068,.213,.047,.02,0xf9cb68);
      g.box(0,2.59,-.67,.13,1.1,.14,steel);
      g.box(0,2.47,-.67,1.21,.18,.34,steel);
      for(const x of [-.46,0,.46]){
        g.box(x,2.38,-.51,.42,.32,.13,dark);
        g.box(x,2.412,-.43,.337,.235,.12,light);
        g.box(x,2.453,-.36,.237,.155,.05,0xfffccf);
      }
    },2.15,0,2.65,'Westkai · Emergency ward');
    theatre.enabled=false;
    return s=>{theatre.enabled=s.emergency?.phase==='surgery'||s.emergency?.phase==='sleep';};
  }
  const kitchen=room.fixtures.find(f=>f.kind==='kitchen');
  if(kitchen){
    const desk=room.id===HOME_ID && room.unit==='suite:1:1' && room.fixtures.find(f=>f.kind==='table');
    let note,phone,pack,charging;
    if(desk){
      prop(g=>kitchenSet(g,room,desk),0,0,0,'Marktgasse skyline and table');
      note=prop(envelope,desk.x-.168,desk.h+.002,desk.z+.041,'Final notice');
      note.setLocalEulerAngles(0,9,0);
      // The player can spot the blinking handset even without reading a label.
      prop(g=>{
        g.box(0,0,0,.42,.09,.42,ink);
        g.box(0,.09,0,.19,.42,.19,0x774c42);
        g.box(0,.50,0,.57,.10,.57,0xc68453);
        g.box(0,.60,0,.28,.04,.42,ink);
      },charger.x,0,charger.z,'Telephone stand');
      charging=prop(g=>{
        g.box(0,0,0,.27,.046,.42,0x1b2540);
        g.floor(0,.049,0,.23,.35,0x16cda9);
        g.floor(0,.053,0,.11,.19,0xffffff);
        g.box(0,0,.21,.07,.03,.055,0xdbe7dc);
      },charger.x,.65,charger.z,'Milo’s phone');
      const handset=deskPhone(desk);
      phone=prop(g=>{
        g.box(0,0,0,.209,.035,.369,ink);
        g.floor(0,.038,0,.18,.295,0x116986);
        g.floor(0,.042,.064,.115,.031,paper);
        g.floor(.04,.045,-.076,.041,.044,mint);
        g.floor(-.046,.045,-.076,.041,.044,0xf64248);
      },handset.x,desk.h+.002,handset.z,'Landlord call');
      pack=prop(g=>{
        g.box(0,0,0,.514,.524,.328,ink);
        g.box(0,.519,0,.51,.089,.341,0x2b4265);
        g.box(0,.488,0,.519,.025,.345,gold);
        g.box(0,.09,.173,.403,.221,.078,0x314864);
        g.box(0,.256,.217,.31,.021,.021,gold);
        for(const dx of [-.09,.09])g.box(dx,.583,0,.03,.072,.04,ink);
        g.box(0,.65,0,.215,.024,.041,ink);
      },-1.45,.021,-4.03,'Courier backpack');
    }
    const {x,z,h}=kitchen;
    const tap=prop(g=>{
      g.box(0,-.279,0,.027,.279,.028,0x6ee3ed);
      g.box(-.009,-.278,.011,.008,.278,.009,0xd9fbff);
      for(let i=-2;i<=2;i++)g.box(i*.031,-.27+Math.abs(i)*.008,i%2*.023,.018,.019,.021,0xc7fbfa);
    },x-.63,h+.304,z-.024,'Tap water');
    const ring=prop(g=>{
      for(let i=0;i<12;i++){
        const a=i*tau/12;
        g.floor(.119*Math.sin(a),0,.119*Math.cos(a),.059,.059,i%2?0xff9441:0xfb5731);
      }
    },x+.422,h+.04,z,'Stove ring');
    return s=>{
      if(desk){
        const stage=s.film.scene;
        charging.enabled=!!s.film.firstSteps;
        if(charging.enabled)charging.setLocalEulerAngles(26,5,Math.sin(s.time*16)*3);
        pack.enabled=stage==='ward'||stage==='letter'||stage==='choice'||stage==='promise';
        note.enabled=pack.enabled||stage==='pay'||stage==='end';
        if(laptop)laptop.enabled=!note.enabled;
        phone.enabled=note.enabled&&(!s.film.directed||stage==='pay'||stage==='end')&&!s.film.firstSteps&&!s.handsetOpen&&!(stage==='ward'&&s.film.talking)&&
          !(s.moment?.shot.id==='farewell'&&s.time-s.moment.at<s.moment.shot.seconds);
        if(phone.enabled)phone.setLocalEulerAngles(0,-12+(missedCallPulse(s)?3*Math.sin(s.time*51):0),0);
      }
      const m=s.moment,t=m?(s.time-m.at)/m.shot.seconds:-1;
      const near=t>=0&&t<1&&m.interior===s.interior&&m.unit===s.unit&&
        !s.stillCuts&&!s.aiming&&!s.storyClip&&!s.handsetOpen&&Math.hypot(s.x-x,s.z-z)<2.4;
      tap.enabled=near&&m.shot.id==='sink'&&t>=.12&&t<.54;
      ring.enabled=near&&(m.shot.id==='tomato'||m.shot.id==='pan')&&t>=.06&&t<.78;
      if(tap.enabled){
        const w=Math.min(1,(t-.12)*23,(.54-t)*21);
        tap.setLocalScale(w*(1+.1*Math.sin(t*98)),Math.min(1,(t-.12)*20),w);
      }
    };
  }
  const type=room.kind==='outfall'?'sewer':room.kind;
  if(!['sewer','cave','mine'].includes(type))return null;
  const parts=room.fixtures.filter(f=>f.kind==='artifact').map(({x,z},index)=>{
    const draw=type==='cave'?g=>crystal(g,0,0,0,.29,1.4-index*.18,[0x4ef6ed,0x88beff,0xb486ee][index]):
      type==='mine'?[ledger,lantern,disc][index]:wheel;
    const y=type==='cave'?.221:type==='mine'?(index===2?1.154:.832):.81;
    const root=prop(draw,x,y,type==='sewer'?z-.29:z,type+' '+index);
    const light=prop(g=>g.box(0,0,0,.48,.069,.045,mint),x,.119,z-.448,'Found');
    return {root,light,x,y,z};
  });
  return s=>{
    const last=s.lastDiscovery;
    for(let i=0;i<parts.length;i++){
      const {root,light}=parts[i];
      const got=!!s.life.finds[type+i];
      const t=last?.id===type && last.index===i ? Math.max(0,1-(s.time-last.at)*1.32):0;
      light.enabled=got;
      if(type==='mine') root.enabled=!got;
      else if(type==='sewer')root.setLocalEulerAngles(0,0,got?315*(1-t*t):0);
      else root.setLocalScale(1,1+.153*Math.sin(t*19)*t,1);
    }
  };
}
