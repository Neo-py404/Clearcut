import { stumbleMix } from './on-foot.mjs';
import { outfitSet } from './cast-art.mjs';
import { handDrift, legInjury } from './injuries.mjs';
import { terrainHeight } from './island.mjs';
import { clamp } from './habitat.mjs';
import { hasCabin } from './fleet.mjs';
import { bodyLanguage } from './moments.mjs';
import { handheld } from './moment-art.mjs';
import { carriedSupply, supplyGesture } from './inventory.mjs';

const shirts=[0xd33b43,0x216c84,0xf7b846,0x8b5ca2,0x429d91,0x293c63];
export const shirtColor=outfit=>outfitSet(outfit?.set)?.color||shirts[outfit?.top]||shirts[0];
const dark=0x242943, palm=0xd98c61, skin=0xf4ad72, nail=0xffcf93, metal=0x718098;
const sides=[-1,1];
function sleeve(g,s,cloth,grip) {
  // Keep the cuff position, extend the elbow behind the lens crop even
  // at the apex of an overarm throw and on a tall tablet viewport.
  g.box(.032*s,-.138,.238,.148,.163,.489,cloth,.6);
  g.box(.017*s,-.119,.066,.148,.143,.048,dark,.66);
  g.box(.016*s,-.103,.051,.137,.133,.013,0xf3dabb);
  g.box(0,-.092,.012,.125,.111,.178,palm,.78);
  g.box(0,-.019,-.016,.117,.05,.118,skin);
  for(let n=0;n<4;n++) {
    const height=.015+(.029*(n-3));
    g.box(.007*s,height,-.068,.124,.025,.058,skin,.85);
    g.box(-.051*s,height,-.059,.034,.027,.063,palm,.86);
  }
  g.box(-.054*s,-.006,-.01,.052,.05,.128,skin);
  g.box(-.058*s,.039,-.048,.032,.006,.034,nail);
  if (s===-1 && !grip) {
    g.box(.012*s,.035,.099,.045,.029,.081,0x152235);
    g.box(.012*s,.061,.099,.038,.006,.062,0x55cfd1);
    g.box(.012*s,.068,.09,.027,.002,.007,0xf8d589);
  }
}
function held(g,item) {
  if(item==='pistol') {
    // In-engine prop for the stylised courier rig.
    g.box(0,-.04,-.082,.066,.135,.091,0x2e3445);
    g.box(0,.045,-.139,.084,.055,.236,0x21273d,.81);
    g.box(0,.077,-.149,.074,.056,.252,0x46516a,.71);
    g.box(0,.128,-.149,.053,.011,.24,metal);
    g.box(0,.099,-.021,.068,.029,.016,0x252339);
    g.box(0,.137,-.252,.013,.017,.031,0xf97d4f);
    for(const s of sides) {
      g.box(.028*s,.128,-.052,.019,.026,.035,dark);
      g.box(.028*s,.136,-.033,.009,.011,.007,0xffd174);
      for(let n=0;n<5;n++)g.box(.038*s,.081,-.091+.012*n,.005,.042,.006,0x1d2539);
    }
  } else if (item==='compact'||item==='sniper'||item==='mg') {
    const sniper=item==='sniper',heavy=item==='mg', finish=sniper?0x587175:heavy?0x495264:0x9e553d, length=sniper?.83:heavy?.72:.48;
    g.box(0,-.064,-.071,.072,.14,.102,0x171a31);
    g.box(0,.022,-.24,.111,.113,.6,finish,.72);
    g.box(0,.109,-.225,.089,.06,.54,dark);
    g.box(0,.067,-.24-length*.5,.056,.059,length,metal);
    g.box(0,.055,-.24-length,.082,.08,.109,0x242336);
    g.box(0,-.118,-.24,.08,.17,.117,dark);
    for(let i=0;i<7;i++)g.box(0,.035,-.29-i*.035,.122,.091,.014,0x252539);
    if(sniper) {
      // Octagonal eye cup, two mounting rings, a blue glass reflection and
      // separate reticle cap. Leave a clear window above it when unscoped.
      for(const z of [-.36,-.17]) {
        g.box(0,.136,z,.068,.046,.034,metal);
        g.box(0,.153,z,.099,.081,.031,0x566477);
      }
      g.box(0,.164,-.27,.078,.057,.343,0x20273a);
      g.box(0,.154,-.27,.053,.079,.343,0x3b495e);
      for(const z of [-.449,-.074]) {
        g.box(0,.154,z,.106,.077,.067,0x23263d);
        g.box(0,.14,z,.076,.105,.067,0x354154);
        g.box(0,.239,z,.059,.008,.06,0x627388);
      }
      g.box(0,.158,-.038,.088,.067,.011,0x1a4455);
      g.box(0,.151,-.038,.065,.081,.011,0x225466);
      g.box(-.014,.207,-.032,.027,.009,.005,0x8ae9e4);
      g.box(-.026,.194,-.032,.009,.013,.005,0x50baca);
      g.box(0,.218,-.261,.049,.042,.059,0x152537);
      g.box(0,.248,-.261,.054,.008,.06,metal);
      for(let i=0;i<4;i++)g.box(-.057,.074,-.093-i*.026,.005,.037,.009,0xf8c26e);
    } else if(heavy) {
      g.box(0,.043,-.48,.156,.089,.32,0x263249);
      g.box(0,.159,-.21,.122,.025,.32,0x596379);
      g.box(.007,.177,-.19,.071,.009,.197,0x293343);
      g.box(-.119,-.096,-.295,.159,.18,.21,0x41584e,.64);
      for(let i=0;i<6;i++){
        g.box(-.063-.023*i,.094-.0032*i*i,-.27,.019,.024,.085,0xf2b955);
        g.box(-.063-.023*i,.107-.0032*i*i,-.25,.021,.013,.022,0x443c44);
        g.box(.083,.066,-.36-.044*i,.006,.043,.026,0x101825);
      }
      g.box(0,.103,-.802,.018,.062,.023,0x252639);
      g.box(0,.163,-.802,.01,.016,.015,0x7affe2);
      g.box(0,.048,-.931,.09,.106,.18,0x384250);
    } else g.box(0,.166,-.45,.017,.033,.015,0xffb476);
  } else if (item) {
    const color = item==='pulse'?0x42c8dd:item==='flare'?0xe2b34f:0x718953;
    g.box(0,.008,-.096,.113,.139,.126,dark);
    g.box(0,.021,-.096,.127,.091,.137,color);
    for(let j=0;j<3;j++)g.box(0,.03+j*.032,-.096,.131,.008,.143,dark);
    g.box(0,.147,-.096,.068,.03,.076,metal);
    g.box(-.027,.168,-.096,.117,.017,.046,0xc3c2b9);
  }
}

function heldSupply(g, item) {
  if (item === 'water') {
    g.box(.018,.045,-.108,.093,.156,.084,0x247fb9,.81);
    g.box(.018,.135,-.108,.066,.032,.062,0x6cc5e4,.8);
    g.box(.018,.156,-.108,.048,.025,.048,0x387fdb);
    g.box(.018,.055,-.108,.099,.066,.09,0xf4ecce,.92);
    g.box(.033,.062,-.06,.032,.029,.009,0x2e93cb);
    g.box(-.012,.103,-.064,.013,.028,.01,0xa8edf0);
  } else if (item === 'meal') {
    g.box(.012,.048,-.114,.144,.036,.134,0xa17547,.8);
    g.box(.012,.074,-.114,.149,.018,.135,0x63ab54,.75);
    g.box(.012,.088,-.114,.139,.016,.125,0xbb5241,.88);
    g.box(.012,.115,-.114,.146,.043,.133,0xe9ae59,.76);
    for (const x of [-.022,.01,.046]) g.box(x,.138,-.095+.3*x,.013,.004,.012,0xffedb5);
  } else if (item === 'kit') {
    g.box(.011,.065,-.119,.145,.125,.083,0xbb414e,.84);
    g.box(.011,.067,-.075,.142,.099,.011,0xe15c63);
    g.box(.009,.066,-.067,.025,.065,.01,0xfff1d2);
    g.box(.009,.066,-.067,.075,.02,.01,0xfff1d2);
    g.box(.011,.137,-.121,.063,.023,.024,0x552943);
  }
}

// A confirmed contact owns the movement peak, regardless of frame rate.
// This is only a first-person overlay and never attempts a new action.
export function contactGesture(s) {
  const d=s.disturbance;
  if(!d||d.kind!=='fight'||!Number.isFinite(d.at)||!Number.isFinite(d.contactAt)||s.rating!=='brutal'||s.stillCuts||
    s.aiming||s.scoped||s.handsetOpen||s.inCar||s.jumpAge||s.arrest||s.defeat||s.knockedAt!=null)return null;
  const kick=d.contact==='kick',push=d.contact==='shove';
  const wind=d.contactAt-d.at,release=kick?.41:push?.34:.28,age=s.time-d.at;
  if(age<0||wind<=0||age>=wind+release)return null;
  const w=age<wind?age/wind:1-(age-wind)/release;
  return {kick,push,side:d.contact==='counter'||s.moment?.shot?.id==='southpaw'?-1:1,
    force:w*w*(3-2*w)};
}

function shoe(g,color){
  g.box(.02,-.041,.259,.162,.161,.48,0x29233b,.71);
  g.box(.003,-.027,.052,.168,.162,.153,0x404a68,.77);
  g.box(0,.048,-.059,.168,.229,.126,color,.66);
  g.box(0,.084,-.129,.183,.271,.037,0x272539,.76);
  g.box(0,.18,-.054,.178,.108,.157,color,.84);
  g.box(0,.197,-.033,.172,.065,.136,0xfff7de);
  for(let i=0;i<3;i++)g.box(0,.061+i*.034,.008,.121,.014,.029,0xf2f3e7);
}

// Draw the same bag under the right fist and a folded knit hood in the
// left. Both meshes are created on demand and follow the camera, never the
// simulation transform. The ordinary running pose is restored at each end.
function bankProps(pc,app,camera,material,Geometry) {
  const cloth=new Geometry(),caseMesh=new Geometry();
  const block=(x,y,z,w,h,d,c)=>caseMesh.box(x+.06,y-.282-h*.5,z-.077,w,h,d,c);
  handheld({joint(){},box:block,bevel:block},'bag');
  const knit=0x162137,edge=0x293958;
  cloth.box(0,-.04,0,.139,.052,.089,edge);
  cloth.box(0,-.084,0,.194,.052,.103,knit);
  for(const side of sides)cloth.box(.092*side,-.128,0,.042,.065,.095,knit);
  cloth.box(0,-.164,0,.227,.046,.106,knit);
  cloth.box(-.01,-.218,0,.203,.07,.1,knit);
  cloth.box(-.015,-.233,0,.222,.026,.124,edge);
  cloth.box(-.017,-.25,.004,.23,.019,.121,0x10192c);
  cloth.box(-.065,-.151,.053,.019,.065,.008,edge);
  const bag=caseMesh.render(pc,app,camera,'Getaway bag',material);
  bag.setLocalScale(.86,.86,.86);
  return {hood:cloth.render(pc,app,camera,'Folded hood',material),bag};
}

function ease(x) {
  const u=clamp(x,0,1);
  return u*u*(3-2*u);
}
function unmask({hood,bag},left,right,t,span) {
  const reach=ease(t/.33), release=ease((t-.4)/.46);
  const lower=ease((t-.83)/.17);
  const hx=-(.26-.084*reach+.102*release)*span;
  const hy=-.36+.96*reach-.72*release-.25*lower;
  const hz=-.48+.073*reach-.242*release;
  left.setLocalPosition(hx,hy,hz);
  left.setLocalEulerAngles(-7+63*reach-54*release,-22+12*reach,-19-20*reach+23*release);
  hood.enabled=t>.35&&t<.97;
  hood.setLocalPosition(hx+.03,hy-.03,hz-.082);
  hood.setLocalEulerAngles(3+12*release,-17,18-27*release);
  const lift=ease(t/.36)*ease((1-t)/.26);
  const x=(.253+.036*lift)*span,y=-.355+.27*lift,z=-.48-.183*lift;
  right.setLocalPosition(x,y,z);
  right.setLocalEulerAngles(-7+16*lift,22-9*lift,19-28*lift);
  bag.enabled=true;
  bag.setLocalPosition(x,y,z);
  bag.setLocalEulerAngles(-9+5*lift,-20-8*lift,3-11*lift);
}

// The camera carries the arm roots. A shared gait phase moves elbows, wrists
// and the equipped prop together even while looking up, sprinting or landing.
export function createHands(pc,app,camera,material,Geometry,bright=material) {
  let pose='', left,right,brass,flame,boot,shoeIndex, lastItem='', switchedAt=0;
  let props;
  return (s,first,driverRig,exitTime=null)=>{
    if(props)props.hood.enabled=props.bag.enabled=false;
    if(brass)brass.enabled=flame.enabled=false;
    if(boot)boot.enabled=false;
    const on = first && !s.onTrain && !s.busRide && !s.handsetOpen && !(s.scoped && s.aiming);
    if (left) { left.enabled=right.enabled=on; }
    if (!on) return;
    const grip=s.inCar && !s.leaning && s.rideType!=='skate';
    const bars=grip && ['motorcycle','bike'].includes(s.rideType);
    const gun=s.aiming || s.life.item==='pistol' && ['counter','till'].includes(s.film.scene) ? s.life.item : '';
    const canCarry=exitTime==null&&!gun&&!s.inCar&&!s.swimming&&!s.seat&&!s.climb&&!s.ferry&&!s.arrest&&!s.defeat&&!s.jail;
    const use=canCarry?supplyGesture(s):null;
    const supply=canCarry&&(use?.id||carriedSupply(s));
    const item=gun||supply||'';
    if (item !== lastItem) {
      lastItem = item;
      switchedAt = s.time;
    }
    const next=[s.outfit.top,s.outfit.set,grip,item].join('/');
    if(next!==pose) {
      pose=next;
      function hand(side) {
        const g=new Geometry();
        sleeve(g,side,shirtColor(s.outfit),grip);
        if(side===1 && gun)held(g,gun);
        else if(side===1 && supply)heldSupply(g,supply);
        return g.render(pc,app,grip && driverRig ? driverRig : camera,'Sleeve '+side,material);
      }
      left?.destroy(); right?.destroy();
      left=hand(-1); right=hand(1);
    }
    const motion=s.footwork;
    const a=motion?.weight??Math.min(1,Math.abs(s.speed)/5.5), age=s.time-s.lastShot;
    const actual=s.shot?.player && s.shot.at===s.lastShot && s.shot.weapon===gun && s.shot.interior===s.interior;
    const recoil=gun==='mg'?.107:.24;
    const kick=age>=0 && age<recoil ? Math.sin(Math.PI*(age/recoil)**.64)*(s.stillCuts?.25:gun==='mg'?.54:1) : 0;
    const t=motion?motion.phase*Math.PI*2-Math.PI*.5+.36:s.time*(6+a*5);
    const run=(motion?.run||0)*a, jump=clamp(s.jumpY,0,1);
    const stumble=stumbleMix(s);
    const aspect=app.graphicsDevice.width/app.graphicsDevice.height;
    const span=Math.min(1,aspect/.94);
    if(exitTime!=null&&!grip&&!gun&&!s.stillCuts){
      props??=bankProps(pc,app,camera,material,Geometry);
      unmask(props,left,right,exitTime,span);
      return;
    }
    const entry = s.stillCuts ? 0 : (1 - clamp((s.time - switchedAt) / .27, 0, 1)) ** 2;
    if(actual&&age>=0&&age<.39&&!s.stillCuts){
      if(!brass){
        const casing=new Geometry(),light=new Geometry();
        casing.box(0,0,0,.019,.019,.041,0xbd7b34);
        casing.box(0,0,-.021,.022,.022,.006,0xffda74);
        casing.box(-.003,.008,0,.007,.004,.039,0xffcc64);
        light.box(0,0,0,.068,.054,.14,0xffef9c);
        light.box(0,.019,-.039,.032,.115,.095,0xffbe44);
        light.box(0,.013,-.03,.164,.032,.048,0xf8772f);
        light.box(0,.012,-.04,.043,.053,.192,0xfffee0);
        brass=casing.render(pc,app,camera,'Ejected case',material);
        flame=light.render(pc,app,camera,'Muzzle glint',bright);
      }
      const rifle=gun==='sniper',reach=rifle?1.66:gun==='mg'?1.47:gun==='compact'?1.23:.82;
      const t=age-(rifle?.15:.034);
      brass.enabled=t>=0;
      if(brass.enabled){
        brass.setLocalPosition(span*.12+t*1.93,(rifle?-.234:-.129)+t*(1.68-6.9*t),-.59+t*.38);
        brass.setLocalEulerAngles(t*1220,48+t*490,18-t*957);
      }
      flame.enabled=age<(gun==='mg'?.038:.073);
      if(flame.enabled){
        const size=(1-age/.073)**.47*(rifle?1.8:1);
        flame.setLocalScale(size,size,size);
        flame.setLocalPosition((gun==='mg'?.202:rifle?.186:.124)*span-(reach-.5)*.139,(rifle?-.381:gun==='pistol'?-.17:gun==='mg'?-.294:-.203)+
          (reach-.5)*Math.sin((7+10*kick)*Math.PI/180)+kick*.036,-reach+.04*kick);
        flame.setLocalEulerAngles(7+10*kick,8,age*540);
      }
    }
    const flinch=!s.stillCuts&&s.shot?.hitId==='hero'&&s.shot.interior===s.interior&&s.rating==='brutal'?
      Math.sin(Math.PI*clamp((s.time-s.shot.at)/.39,0,1)**.59):0;
    const bite=s.guardBite,deflect=!s.stillCuts&&bite&&!grip&&!gun&&bite.until>s.time?
      Math.sin(Math.PI*clamp((s.time-(bite.reply??bite.at))/(bite.defended?.64:.42),0,1)):0;
    const toss=!grip&&!gun&&!s.stillCuts&&s.throwFX;
    const cast=toss?Math.sin(Math.PI*clamp((s.time-toss.at)/.48,0,1)**.59)**1.34:0;
    const contact=contactGesture(s);
    if(contact?.kick&&contact.force>.028){
      if(!boot||shoeIndex!==s.outfit.shoes){
        const g=new Geometry();
        shoeIndex=s.outfit.shoes;
        shoe(g,[0xfff4dc,0xeb4849,0x4084b8,0xd78a32,0x29233b][shoeIndex]??0xfff4dc);
        boot?.destroy();
        boot=g.render(pc,app,camera,'Front shoe',material);
      }
      const k=contact.force;
      boot.enabled=true;
      boot.setLocalPosition((.18-.089*k)*span,-.717+.414*k,-.28-.51*k);
      boot.setLocalEulerAngles(53-31*k,13,16-22*k);
    }
    const detail=!grip&&!gun&&!contact&&bodyLanguage(s);
    const weight=detail?Math.sin(Math.PI*detail.t**(detail.act==='brace-ears'?.52:.86))**1.35:0;
    for(const sign of sides) {
      const arm=sign>0?right:left, swing=Math.sin(t)*a*sign;
      if(s.climb && !s.climb.aligning){
        const c=s.climb;
        const reach=sign*Math.sin(c.beat)*(s.stillCuts?.24:1);
        const lift=c.grip;
        arm.setLocalPosition(sign*span*(.253+.026*lift),-.355+(.238+.125*reach)*lift,
          -.48-(.043+.035*reach)*lift);
        arm.setLocalEulerAngles(-7+(22+16*reach)*lift,sign*(22-11*lift),sign*(19+16*lift));
      }else if(s.swimming&&!grip){
        // The recovering hand reaches out before the opposite hand sweeps
        // past the camera. The small alternating scull is the idle pose.
        const strength=s.stillCuts?.12:.2+.8*a;
        const phase=s.time*4.64+(sign<0?Math.PI:0);
        const reach=Math.cos(phase)*strength,sweep=Math.sin(phase)*strength;
        arm.setLocalPosition(sign*span*(.298+.121*sweep-.058*reach),
          -.247+.061*reach-.113*sweep,-.507-.184*reach);
        arm.setLocalEulerAngles(-9+18*reach+5*sweep,sign*(14+18*sweep),sign*(42-27*reach));
      }else if(grip) {
        const wheel=hasCabin(s.rideType);
        const turn=wheel?(s.steering||0)*sign:0;
        const angle=turn*14*Math.PI/180;
        const x=wheel ? .198*Math.cos(angle)+.166*Math.sin(angle) : bars?.32:.233;
        const y=wheel ? -.488+.166*Math.cos(angle)-.198*Math.sin(angle) : bars?-.41:-.368;
        const jitter=Math.min(1,a)*.004*Math.sin(s.time*23);
        arm.setLocalPosition(sign*x,y+jitter,wheel?-.576:-.682);
        arm.setLocalEulerAngles(7,sign*17,sign*(11-9*turn));
      }else if(gun){
        const rifle=gun==='sniper';
        const offset=(sign>0?.124:.034)+(gun==='mg'?.078:rifle?.062:0);
        arm.setLocalPosition(offset*span+.03*flinch,(rifle?-.431:gun==='mg'?-.345:-.254)-.032*(sign<0)+kick*.036+.007*swing-.034*flinch-.18*entry,
          (rifle?sign<0?-.882:-.58:-.505)+.04*kick);
        arm.setLocalEulerAngles(7+kick*10,(sign>0?8:-9)-4*flinch,(sign>0?0:-17)+flinch*13+handDrift(s)*290);
      }else if(contact){
        const {kick,push,side,force}=contact;
        const reach=force*(kick?.26:push?.84:sign===side?1:.18);
        const across=kick?-.15:push?.117:.19;
        arm.setLocalPosition((.253-across*reach)*sign*span,-.335+.257*reach+.07*force,
          -.48-.275*reach);
        arm.setLocalEulerAngles(-7+26*reach,sign*(22-6*reach),sign*(19-29*reach));
      }else if(cast>0){
        const strength=sign>0?cast:cast*.34;
        const raise=toss.item==='flare'?.134:.278;
        arm.setLocalPosition((.253-.11*strength)*sign*span,-.335+raise*strength,-.48-.164*strength);
        arm.setLocalEulerAngles(-7+34*strength,sign*(22-15*strength),sign*(19+8*strength));
      }else if(supply && (sign===1 || supply==='kit' && use)){
        const lift = s.stillCuts ? (use ? .23 : 0) : use?.lift ?? 0;
        const nibble = supply==='meal' && use && !s.stillCuts ? .021*lift*Math.sin(use.t*27) : 0;
        const water = supply==='water', kit=supply==='kit';
        const useHeight = water ? .185 : kit ? .106 : .178;
        const across = water ? .067 : kit ? .09 : .105;
        arm.setLocalPosition(sign*(.249-across*lift)*span,-.299+useHeight*lift+.027*swing-.19*entry-nibble,
          -.5+(water?.065:kit?-.071:.081)*lift);
        arm.setLocalEulerAngles(-8+(water?57:kit?20:25)*lift,sign*(21-9*lift),sign*(10+(kit?38:17)*lift));
      }else if(weight>0&&detail.act==='brace-ears'){
        arm.setLocalPosition((.253+.034*weight)*sign*span,-.335+.284*weight,-.48+.052*weight);
        arm.setLocalEulerAngles(-7+38*weight,sign*(22+3*weight),sign*(19-14*weight));
      }else if(weight>0&&detail.act==='rain-sleeve'&&sign===1){
        const sweep=weight*Math.sin(detail.t*5.1);
        arm.setLocalPosition((.253-.046*weight-.073*sweep)*span,-.335+.322*weight,-.48+.018*weight);
        arm.setLocalEulerAngles(-7+35*weight,22+19*weight,19-20*weight);
      }else if(weight>0&&(detail.act==='catch-breath'&&sign===-1||detail.act==='shoulder-check'&&sign===detail.side)){
        arm.setLocalPosition((.253-.105*weight)*sign*span,-.335+.116*weight+.038*swing,-.48+.029*weight);
        arm.setLocalEulerAngles(-7+19*weight,sign*(22+20*weight),sign*(19-8*weight));
      }else if(stumble){
        const catchHand=s.footwork.side===sign;
        arm.setLocalPosition((.255+.085*stumble)*sign*span,-.34+stumble*(catchHand?.22:.14),
          -.46-stumble*(catchHand?.29:.2));
        arm.setLocalEulerAngles(7+23*stumble,sign*(14+24*stumble),sign*(21+67*stumble));
      }else{
        const w=deflect*(bite?.cue==='shake-off'&&sign<0?.22:1);
        const limp=legInjury(s)&&!s.stillCuts&&sign>0?
          Math.max(0,swing)*1.9:0;
        // The wrist leads the bent elbow on the return swing. The forearm
        // extends towards the camera (+Z), so tilt its near end downwards.
        // Passing the lens with a negative pitch used to fill it with cloth.
        const stride=s.stillCuts?0:run, sweep=s.stillCuts?0:swing;
        const lift=stride*(.5+.5*sweep), recoil=stride*Math.cos(t)*sign;
        const breath=s.stillCuts?0:(1-a)*.004*Math.sin(s.time*2.25);
        arm.setLocalPosition((.265+.023*stride-.065*lift-.012*sweep-.15*w-.081*limp)*sign*span,
          -.352+.016*a+.024*sweep+.065*lift+.017*recoil+.034*jump+.139*w+.08*flinch-.132*limp+breath,
          -.481-.054*sweep-.029*lift-(bite?.defended?.157:-.066)*w+.072*limp);
        arm.setLocalEulerAngles(17+lift*12+recoil*4+9*jump-12*w-16*limp,
          sign*(20+21*w+6*lift),sign*(9+7*lift+5*recoil+46*w));
      }
    }
  };
}
export function createThrowEffects(pc,app,outdoors,material,Geometry) {
  const props=new Map(),mist=new Geometry(),pulse=new Geometry();
  let active;
  for(let i=0;i<42;i++) {
    const a=i*2.4,r=.29+(i%5)*.336,y=i%7*.29;
    const w=.41+(i%4)*.17;
    mist.box(Math.sin(a)*r,y,Math.cos(a)*r,w,.46+i%4*.13,.71,
      i%3===0?0xd5d6cf:i%3===1?0x97aabe:0xb6c6cc,.74);
  }
  for(let i=0;i<42;i++) {
    const a=i*Math.PI/21;
    pulse.box(Math.sin(a)*3,.05,Math.cos(a)*3,.19,.11,.19,0x73f9ff);
  }
  const cloud=mist.render(pc,app,outdoors,'Smoke curtain',material);
  const ring=pulse.render(pc,app,outdoors,'Pulse',material);
  return (s,first)=>{
    const f=s.throwFX;
    if(active&&!f){active.enabled=false;active=null;}
    if(f) {
      if(!props.has(f.item)){
        const mesh=new Geometry();
        held(mesh,f.item);
        props.set(f.item,mesh.render(pc,app,outdoors,'Thrown '+f.item,material));
      }
      if(active&&active!==props.get(f.item))active.enabled=false;
      active=props.get(f.item);
      const dx=f.x-f.startX,dz=f.z-f.startZ,length=Math.hypot(dx,dz);
      const heading=length?Math.atan2(dx,dz):s.heading;
      const t=clamp((s.time-f.at)/.48,0,1);
      const reach=Math.min(length,.713)*(1-t),side=.214*(1-t)**2;
      const x=f.startX+dx*t+Math.sin(heading)*reach-Math.cos(heading)*side;
      const z=f.startZ+dz*t+Math.cos(heading)*reach+Math.sin(heading)*side;
      const arc=f.item==='flare'?1.96:5.36;
      const y=terrainHeight(f.startX,f.startZ)*(1-t)+terrainHeight(f.x,f.z)*t+
        .095+(f.item==='flare'?1.04:1.25)*(1-t)+arc*t*(1-t);
      active.enabled=!first||Math.hypot(s.x-x,s.z-z)>.53;
      active.setLocalPosition(x,y,z);
      active.setLocalEulerAngles(t*256,heading*180/Math.PI,t*413);
    }
    cloud.enabled=s.smokeUntil>s.time;
    if(cloud.enabled){
      const t=s.smokeUntil-s.time, k=Math.min(1.33,(12-t)*4,t);
      cloud.setLocalPosition(s.smokeX,terrainHeight(s.smokeX,s.smokeZ)+.1,s.smokeZ);
      cloud.setLocalScale(k,.92*k,k); cloud.setLocalEulerAngles(0,t*7,0);
    }
    ring.enabled=!!s.pulse && s.pulse.until>s.time;
    if(ring.enabled) {
      const k=4*((s.time-s.pulse.at)%1);
      ring.setLocalPosition(s.pulse.x,terrainHeight(s.pulse.x,s.pulse.z)+.19,s.pulse.z);
      ring.setLocalScale(k,1,k);
    }
  };
}
