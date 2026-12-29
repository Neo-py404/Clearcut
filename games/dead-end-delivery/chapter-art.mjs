// Small story props with an independent lifetime, parented to the current
// interior. Reuse the same meshes throughout a scene, including on reload.
import { crystal } from './room-art.mjs';
import { HOME_ID } from './map.mjs';
import {computerSite,computerModel} from './desk.mjs';
import { deskPhone, missedCallPulse } from './premises.mjs';
import { refuge, lineZ, doorZ } from './warehouse.mjs';
import { packingTime } from './campaign.mjs';
const ink=0x172338, gold=0xffb451, mint=0x6be6be, paper=0xffedcb, clay=0xb35448;
const tau=Math.PI*2;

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
      const edge=side*.83;
      g.box(edge,.04,0,.055,2.21,.047,0x6dbfff);
      g.box(side*.42,2.213,0,.841,.04,.044,0x96deff);
      g.quad([side*.25,.018,.26],[side*.8,.018,.26],
        [side*2.52,.018,1.84],[side*.75,.018,1.84],0x517daa,0x454d71);
      for(let j=-1;j<=1;j++) {
        const x=side*4.22+j*.965;
        g.quad([x-.45,1.55,0],[x+.45,1.55,0],
          [x+.45,2.2,0],[x-.45,2.2,0],0x3579cb,0x508eac);
      }
    },0,0,doorZ-.515,'Light through the frame'));
    return s=>{
      mark.enabled=s.film.scene==='stand'||s.film.scene==='raid'&&!s.life.ammo;
      const active=s.film.scene==='raid', phase=s.time%1.73;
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
      rosiMarker.enabled=!c.marked&&!c.file&&!c.key&&!c.help&&!c.rosi;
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
  if(room.kind==='tunnel') {
    const cover=prop(g=>{
      g.box(0,0,0,1.97,.21,1.8,ink);
      for(let i=-3;i<=3;i++)g.box(i*.26,-.045,0,.11,.05,1.77,0x517985);
    },0,5.05,10.82,'Manhole cover');
    return s=>cover.setLocalPosition(Math.max(0,(s.jail?.climbY||0)-.64)*1.6,5.05,10.82);
  }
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
    // The only safe is built into the wall directly behind Juri. Anchor every
    // moving part and the keypad to the same fixture used by filmPoint.
    const gate=room.fixtures.find(f=>f.tag==='vault-gate');
    const front=gate.z-gate.d/2-.045, centre=1.64;
    const ring=(g,inner,outer,z,paint,detail=paint)=>{
      const p=(i,r)=>[Math.cos(tau*i/32)*r,Math.sin(tau*i/32)*r,z];
      for(let i=0;i<32;i++)g.quad(p(i,inner),p(i,outer),p(i+1,outer),p(i+1,inner),i%2?paint:detail);
    };
    prop(g=>{
      ring(g,0,1.57,0,0x070e1c);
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
        g.box((i-5)*1.03,j*.61+.34,5.83,.23,.076,.08,paper);
      }
      for (const f of room.fixtures) if(f.tag==='money') g.floor(f.x,.023,f.z,f.w+.12,f.d+.12,0x32435d);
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
      // The rig has its own hand-sized bundle in a live close-up.
      const held=lifting&&!s.moment?.manual&&s.moment?.shot?.id===['first-notes','second-notes','last-bundle'][i];
      mesh.enabled=i>=s.film.bundles&&!held;
      if(lifting) {
        const {x,z}=piles[i];
        const ease=t*t*(3-2*t),scale=1-.86*(t**6);
        const side=.26*Math.cos(s.heading),back=.26*Math.sin(s.heading);
        mesh.setLocalScale(scale,scale,scale);
        mesh.setLocalEulerAngles(12*Math.sin(t*Math.PI),ease*54,ease*9);
        mesh.setLocalPosition(x+(s.x+side-x)*ease,.925+.58*Math.sin(t*Math.PI),z+(s.z-back-z)*ease);
      }else if(i===s.film.bundles) {
        mesh.setLocalPosition(piles[i].x,.925,piles[i].z);
        mesh.setLocalEulerAngles(0,0,0);
        mesh.setLocalScale(1,1,1);
      }
    });
  }
  if(room.kind==='clinic') {
    prop(flowers,-2.72,.889,2.47,'Flowers');
    return null;
  }
  const kitchen=room.fixtures.find(f=>f.kind==='kitchen');
  if(kitchen){
    const desk=room.id===HOME_ID && room.unit==='suite:1:1' && room.fixtures.find(f=>f.kind==='table');
    let note,phone,pack;
    if(desk){
      prop(g=>kitchenSet(g,room,desk),0,0,0,'Marktgasse skyline and table');
      note=prop(envelope,desk.x-.168,desk.h+.002,desk.z+.041,'Final notice');
      note.setLocalEulerAngles(0,9,0);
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
        pack.enabled=stage==='ward'||stage==='letter'||stage==='promise';
        note.enabled=pack.enabled||stage==='pay'||stage==='end';
        if(laptop)laptop.enabled=!note.enabled;
        phone.enabled=note.enabled&&!s.handsetOpen&&!(stage==='ward'&&s.film.talking)&&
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
