// Joint-space inserts for the existing skinned pixel figures. The base pose
// still plants feet, handles impacts and owns every collision transform.
import {bodyLanguage} from './moments.mjs';
const clamp=x=>Math.min(1,Math.max(0,x));
const ease=x=>clamp(x)**2*(3-2*clamp(x));
const pulse=(t,start,peak,end)=>ease((t-start)/(peak-start))*ease((end-t)/(end-peak));
const tau=Math.PI*2;
const motes=new Set(['green','grit','switch','dust','sparks','wind','spray','chrome','paper',
  'snow','impact','leaves','ribbons']);

export function perform(b,a){
  if(!a.performance)return;
  const {act,t}=a.performance;
  const {hips,chest,head}=b;
  const power=pulse(t,0,.28,1), draw=pulse(t,.04,.46,.95), finish=pulse(t,.39,.78,1);
  const wave=Math.sin(t*tau*2), impact=pulse(t,.13,.34,.55);
  const accent=Math.sin(t*Math.PI), drive=pulse(t,.08,.62,.98);
  const arm=(side,pitch,elbow,roll=side*.16,yaw=0,w=power)=>{
    const upper=b['arm'+side],lower=b['elbow'+side];
    upper.pitch+=(pitch-upper.pitch)*w;
    upper.roll+=(roll-upper.roll)*w;
    upper.yaw+=(yaw-upper.yaw)*w;
    lower.pitch+=(elbow-lower.pitch)*w;
    lower.roll*=1-w;
  };
  const both=(pitch,elbow,roll=.15,yaw=0,w=power)=>{
    arm(1,pitch,elbow,roll,-yaw,w);
    arm(-1,pitch,elbow,-roll,yaw,w);
  };
  const bend=(v,side=1)=>{
    const thigh=b['thigh'+side], shin=b['shin'+side], foot=b['foot'+side];
    thigh.pitch-=v;
    shin.pitch+=2*v;
    foot.pitch-=v;
    hips.y-=.27*(1-Math.cos(v));
  };
  const bow=v=>{chest.pitch+=v;head.pitch-=v*.48;};
  if(a.pose==='patient'){
    head.yaw+=.24*draw;
    head.pitch+=.14*wave*accent;
    arm(-1,-.47,-.78,-.21,.37);
    return;
  }
  if(a.pose==='down'){
    const strike=a.performance.impact;
    if(strike){
      // Three silhouettes: one shoulder whips back, a knee folds first,
      // or both hands try to catch the fall. No translation through walls.
      const {side,style}=strike;
      const shock=pulse(t,0,.095,.32),brace=pulse(t,.06,.27,.65),land=pulse(t,.6,.755,.935);
      const low=strike.zone?strike.zone==='leg':strike.height<.82;
      head.pitch-=shock*.45;
      head.roll+=side*(.24*shock-.17*land);
      chest.yaw+=side*(.52*shock-.16*land);
      if(strike.zone==='head'){
        // The sudden tilt breaks into a back fall with the arms opening
        // before the shoulders touch. Keep the root on its original spot.
        head.pitch-=.39*shock;
        head.yaw-=side*.53*shock;
        chest.pitch-=.35*brace;
        chest.roll-=side*.24*brace;
        arm(side,-.93,-.71,side*1.45,.32*side,brace);
        arm(-side,-.65,-.12,-side*1.07,-.23*side,brace);
        bend(.43*brace,-side);
      }else if(style===0){
        arm(side,-1.07,-.56,side*1.45,side*.26,shock);
        arm(-side,-.51,-1.69,.36*side,side*.91,brace);
        chest.roll+=side*.48*brace;
        chest.pitch-=.29*shock;
        head.yaw+=.38*brace;
      }else if(style===1){
        bend((low?1.02:.86)*brace,side);
        bend(.57*brace,-side);
        both(-.68,-1.4,-.28,.84,brace);
        bow(.67*brace);
        head.pitch+=.53*brace;
        chest.roll-=side*.24*brace;
      }else{
        arm(-side,-1.29,-.77,-1.74*side,0,brace);
        arm(side,-.46,-.24,1.05*side,side*.68,brace);
        hips.yaw+=side*.5*brace;
        chest.roll-=side*.33*brace;
        bend(.73*brace,-side);
      }
      if(low&&style!==1)bend(.74*shock,side);
      if(low&&style===1){
        hips.roll-=side*.21*brace;
        chest.yaw-=side*.34*brace;
        arm(side,-.17,-.86,.91*side,.19*side,land);
      }
      chest.pitch+=land*.2;
      head.pitch+=land*.17;
      return;
    }
    // The original fall determines contact with the floor. Layer a different
    // protective response over the descent, never move the root underground.
    const f=pulse(t,0,.12,.48);
    if(act==='spill'||act==='twist-out'){
      const side=act==='spill'?1:-1;
      arm(side,-1.31,-.26,1.51*side,.2*side,f);
      arm(-side,-.33,-1.44,-.93*side,.14*side,f);
      chest.yaw+=side*.65*f;
      chest.roll+=side*.44*f;
      head.roll-=side*.41*f;
      bend(.56*f,-side);
    }else if(act==='stagger'){
      const reach=pulse(t,0,.076,.26);
      arm(-1,-1.44,-.08,-.43,.53,reach);
      arm(1,-.35,-1.59,-.61,-.3,f);
      b.thigh1.pitch-=.29*reach;
      b.shin1.pitch+=.41*reach;
      chest.pitch+=.42*reach;
      head.roll+=.34*draw;
    }else if(act==='dizzy'){
      arm(-1,-1.31,-1.76,-.13,.62,f);
      arm(1,-.61,-.23,1.34,0,f);
      chest.yaw+=.42*f;
      head.yaw-=.68*draw;
      head.pitch+=.2*finish;
    }else if(act==='skid'){
      arm(1,-1.72,-.48,.08,-.43,f);
      arm(-1,-1.29,-.48,-.81,.88,f);
      b['thigh-1'].pitch-=.58*f;
      b['shin-1'].pitch+=.41*f;
      hips.yaw-=.52*accent;
      chest.roll-=.27*f;
    }else if(act==='brace-fall'){
      const brace=pulse(t,0,.09,.34);
      both(-1.54,-1.22,.13,.76,brace);
      b.thigh1.pitch-=.32*brace;
      b['thigh-1'].pitch-=.36*brace;
      chest.pitch+=.41*brace;
      head.pitch+=.3*brace;
      head.yaw-=.65*draw;
    }else if(act==='starve'||act==='knees'){
      arm(1,-.64,-1.52,-.29,-.74,f);
      chest.pitch+=.37*f;
      head.pitch+=.21*f;
    }else if(act==='parched'||act==='wound'){
      arm(-1,-1.18,-1.03,.48,.23,f);
      chest.roll-=.32*f;
      head.yaw-=.38*accent;
    }else if(act==='tumble'||act==='fall'){
      both(-1.05,-.28,1.23,0,f);
      chest.yaw+=.53*f;
      head.roll-=.33*accent;
    }else if(act==='stumble'||act==='recoil'){
      chest.roll+=.53*f;
      head.pitch-=.28*f;
    }
    return;
  }
  switch(act){
    case 'purse':case 'stash':case 'count-out':{
      const depositing=act==='stash';
      const count=act==='count-out';
      const reach=depositing?finish:power;
      arm(1,-1.19+.57*reach,-1.24+.77*reach,.19,-.26,draw);
      arm(-1,-.91,-.96+.22*wave,.22,.83,drive);
      head.pitch+=.51*draw;
      chest.yaw-=.43*reach;
      bow((count?.13:.36)*reach);
      if(b.cueItem)b.cueItem.roll=(count?.15*wave:.27)*draw;
      break;
    }
    case 'open-kit':case 'snap-lid':case 'tear-seal':{
      const pull=act==='tear-seal';
      const touch=pulse(t,.03,.31,.6);
      arm(1,-.72,-1.08,.12,-.36,power);
      arm(-1,-1.19,-.92,.38,.57,touch);
      arm(-1,pull?-1.58:-1.27,pull?-.28:-.63,pull?-1.23:.21,.39,finish);
      head.pitch+=.56*draw;chest.yaw+=(pull?.61:.22)*finish;
      bow(.19*power);
      if(b.cueItem)b.cueItem.roll=-.21*touch;
      if(b.lid)b.lid.pitch=-1.47*(1-ease((t-.15)/.32))-.063*pulse(t,.47,.51,.59);
      break;
    }
    case 'stamp':case 'crumple':{
      const press=pulse(t,.19,.38,.67),toss=pulse(t,.49,.73,.94);
      arm(1,-.87,-1.04,.04,-.41,power);
      arm(-1,-1.72+.73*press,-.8,.19,.69,draw);
      head.pitch+=.38*power;bow(.26*press);
      if(act==='crumple'){
        arm(1,-.1,-.32,1.16,.23,toss);
        chest.yaw+=.56*toss;head.yaw-=.37*toss;
      }else head.roll+=.19*finish;
      break;
    }
    case 'quiet':
      arm(1,-1.24,-1.75,-.24,-.56,power);
      head.yaw+=.95*(power-1.6*finish);
      head.pitch+=.26*draw;chest.yaw+=.25*finish;
      break;
    case 'watch':case 'roll-up':case 'bandage':{
      const work=act!=='watch',wrap=act==='bandage';
      arm(-1,-1.06,-1.2,.15,.74,power);
      arm(1,-.94-(work?.17*wave:0),-.9,-.11,-.63,drive);
      head.pitch+=.56*power;head.roll-=.14*finish;
      bow(.26*power);
      if(wrap){chest.roll-=.23*draw;head.pitch+=.16*impact;}
      break;
    }
    case 'think':case 'six':
      arm(1,-1.01,-1.88,-.18,-.53);
      if(act==='six')arm(-1,-1.47,-.39+.17*wave,-.37,.43,drive);
      else arm(-1,-.41,-1.54,.17,.55);
      head.pitch+=.25*draw;head.yaw+=.25*wave*draw;
      break;
    case 'route':case 'move-piece':case 'follow-finger':{
      const follow=act==='follow-finger',trace=act==='route';
      if(!follow)arm(1,trace?-1.07:-1.42,-.59,.19,-.37);
      if(trace)arm(-1,-.98-.36*drive,-.81,.19+.23*wave,.58,drive);
      if(act==='move-piece'){
        arm(1,-1.07+.33*finish,-.33,.32,-.74,draw);
        bend(.43*draw,1);bend(.31*draw,-1);
      }
      bow(.28*power);head.pitch+=.36*draw;
      head.yaw+=(follow?.49:-.24)*wave*accent;
      break;
    }
    case 'taste':{
      const reach=ease((t-.02)/.154)*ease((.62-t)/.245),sip=pulse(t,.345,.656,.985);
      arm(1,-1.11,-.49,.12,-.16,reach);
      arm(-1,-1.5,-.29,-.13,-.267,reach);
      bow(.19*reach);
      arm(1,-1.33,-1.58,.15,-.32,sip);
      head.pitch+=.23*reach-.37*sip;
      arm(-1,-.63,-1.27,-.25,.4,sip);
      break;
    }
    case 'last-sip':case 'crumbs':case 'smell':case 'blow':{
      const pot=act==='smell'||act==='blow',drink=act==='last-sip';
      const lift=pulse(t,.035,.43,.96),empty=act==='last-sip';
      arm(1,-.88-(pot?.19:empty?.94:.51)*lift,-1.1-(pot?.29:.43)*lift,.14,-.37,power);
      arm(-1,-.66,-1.29,pot?.11:-.51,.56,draw);
      head.pitch+=pot?.39*lift:drink?-.45*lift:.11*lift;
      if(!drink&&!pot)head.pitch+=.094*wave*power;
      if(act==='smell'){head.roll+=.29*finish;bow(-.37*finish);}
      if(act==='blow')bow(.14*draw+.071*wave*accent);
      if(empty)chest.pitch-=.24*draw;
      break;
    }
    case 'cook':case 'stir':case 'present':
      arm(1,-.89,-.73,.13,-.37);
      if(act==='present')arm(-1,-1.03,-.23,-.97,.19,draw);
      else arm(-1,-1.42+.14*wave,-.76,.31+.28*Math.cos(2*t*tau),.58,drive);
      head.pitch+=.47*draw;
      chest.yaw+=.18*wave*accent;bow(.17*power);
      break;
    case 'check-body':{
      const drive=pulse(t,.02,.23,.68);
      arm(1,-1.03,-1.64,-.23,-.92,power);
      arm(-1,.32,-.85,-.56,.17,drive);
      chest.yaw-=.93*drive;
      bend(.55*drive,-1);
      bow(.58*drive);head.pitch+=.33*drive;
      break;
    }
    case 'left':case 'slip':{
      const jab=act==='left',strike=pulse(t,jab?.02:.16,jab?.16:.29,.53);
      const wind=pulse(t,.01,.14,.31);
      arm(1,-1.13,-1.72,.06,-.75,draw);
      arm(-1,-.79,-1.68,-.6,.03,power);
      arm(-1,-1.71,-.07,.02,.42,strike);
      chest.yaw+=.64*strike-.26*wind;
      chest.roll-=(jab?.13:.53)*wind;
      head.pitch+=.17*drive;
      if(!jab)bend(.62*wind,1);
      bow(.21*strike);
      break;
    }
    case 'sickle':{
      const fold=pulse(t,.01,.15,.34),swing=pulse(t,.07,.28,.61);
      b['thigh-1'].pitch-=1.27*swing+.44*fold;
      b['thigh-1'].roll+=.53*swing;
      b['shin-1'].pitch+=1.07*fold;
      b['foot-1'].pitch-=.62*fold;
      hips.yaw+=.42*swing;chest.yaw-=.82*swing;
      arm(1,-1.14,-1.36,.32,-.26);arm(-1,.04,-.52,-1.21,0);
      chest.roll+=.22*power;bow(-.25*swing);head.pitch+=.43*swing;
      break;
    }
    case 'buckled':case 'turn-cheek':case 'double-over':{
      const low=act==='buckled',turn=act==='turn-cheek';
      const shock=pulse(t,turn?.12:low?.24:.16,low?.43:.31,.89);
      if(low||!turn)bend((low?.87:.58)*shock,1);
      arm(1,-.56,-1.12,.46,-.67,shock);
      arm(-1,-.82,-.77,turn?-1.12:.45,.45,shock);
      chest.yaw-=.64*shock;chest.roll-=(low?.46:.25)*shock;
      head.yaw-=(turn?.94:.33)*shock;head.roll-=.29*shock;
      bow((turn?-.31:low?.42:.82)*shock);
      break;
    }
    case 'empty':case 'test-file':{
      const rattle=pulse(t,.26,.56,.82)*wave;
      arm(1,-.96-.4*draw,-1.07+.21*rattle,.29,-.29);
      arm(-1,-.61,-.79,-.76,.33,finish);
      head.pitch+=.42*power;head.roll+=.19*draw;
      chest.yaw+=.22*finish;
      if(b.cueItem)b.cueItem.roll=.83*draw+.34*rattle;
      break;
    }
    case 'shake-wrist':case 'steady':{
      const quiet=act==='steady',shake=pulse(t,.11,.29,.77)*Math.sin(9*Math.PI*t);
      arm(1,-.68+.17*shake,quiet?-1.7:-.42-.37*shake,quiet?-.37:.38,-.71);
      arm(-1,-.37,-1.67,quiet?.26:-.57,.53,drive);
      head.pitch+=(quiet?.4:.32)*draw;
      head.yaw+=quiet?-.57*finish:.28*power;
      chest.y+=.056*draw;chest.roll+=.054*shake;
      break;
    }
    case 'lower':case 'yield':
      if(act==='yield'){
        both(-1.67,-1.64,.84,.23);bow(-.13*power);
        chest.yaw+=.74*drive;head.yaw-=.68*drive;
      }else{
        arm(1,-1.51+.85*draw,-.38,.1,-.3);
        arm(-1,-.98,-.72,-.31-.98*drive,.22);
        head.yaw-=.4*drive;
      }
      break;
    case 'set-clock':
      arm(1,-1.12,-.6,.19,-.33);arm(-1,-1.41,-.53,.42,.68,impact);
      head.pitch+=.47*power;chest.yaw-=.47*draw;
      bow(.18*draw);break;
    case 'ringing':{
      const k=pulse(t,0,.12,.91);
      both(-1.14,-2.14,.19,.52,k);
      bend(.56*k,-1);bend(.53*k,1);bow(.47*k);
      head.pitch+=.29*k;head.roll+=(.28+.14*wave)*k;
      break;
    }
    case 'peek':
      arm(-1,-1.78,-1.18,.41,.48,power);
      arm(1,-.46,-1.17,.61,-.18,draw);
      bend(.48*power,1);chest.roll+=.49*draw;head.yaw-=.78*finish;
      bow(.26*power);break;
    case 'take-cover':{
      const cover=pulse(t,0,.16,.94);
      arm(-1,-1.78,-1.42,.42,.35,cover);
      if(a.variant%2)arm(1,-1.62,-1.65,-.28,-.36,draw);
      bow(.55*cover);head.pitch+=.51*cover;
      head.yaw+=.77*finish;
      break;
    }
    case 'brace-ears':{
      const k=pulse(t,0,.13,.93),side=a.performance.side;
      both(-1.39,-1.96,.33,.31,k);
      head.pitch+=.62*k;
      head.yaw-=.45*k*side;
      bow(.45*k);
      if(a.pose==='idle'){bend(.67*k);bend(.63*k,-1);}
      chest.roll-=.21*k*side;
      break;
    }
    case 'shoulder-check':{
      const k=pulse(t,.03,.23,.96),side=a.performance.side;
      head.yaw+=.88*side*k;
      chest.yaw+=.35*side*k;
      arm(side,-.28,-1.39,side*.52,side*.33,k);
      head.pitch+=.21*k;
      break;
    }
    case 'catch-breath':{
      const k=pulse(t,0,.29,1), gasp=Math.sin(4*Math.PI*t);
      arm(-1,-.49,-1.52,.33,1.03,k);
      arm(1,-.41,-.24,.41,.11,k*.62);
      bow((.31+.067*gasp)*k);
      chest.roll-=.15*k;
      head.pitch+=(.43+.15*gasp)*k;
      if(a.pose==='idle'){bend(.33*k);bend(.26*k,-1);}
      break;
    }
    case 'rain-sleeve':{
      const k=pulse(t,0,.27,.91),swipe=pulse(t,.18,.46,.77);
      arm(1,-1.58-.12*swipe,-1.43,-.68+.89*swipe,-.38-.26*swipe,k);
      bow(.19*k);head.yaw+=.34*swipe;
      head.pitch+=.43*k-.21*finish;
      break;
    }
    case 'hit-back':{
      const k=pulse(t,.01,.16,.71);
      arm(1,-.48,-1.31,-.17,-.77,k);
      arm(-1,-.44,-.24,-1.21,0,k);
      chest.yaw-=.5*k;
      chest.roll-=.31*k;
      bow(.53*k);head.pitch-=.16*k;
      break;
    }
    case 'bitten':{
      const jolt=pulse(t,.07,.23,.86);
      arm(-1,-.34,-1.05,-1.38,-.2,jolt);
      arm(1,-.74,-.25,.47,-.16,jolt);
      head.pitch+=.86*jolt;
      chest.pitch-=.25*jolt;
      chest.roll+=.23*jolt;
      if(a.pose==='idle'){
        b['thigh-1'].pitch-=.68*jolt;
        b['shin-1'].pitch+=1.47*jolt;
        b['foot-1'].pitch-=.56*jolt;
      }
      break;
    }
    case 'sweep':case 'parry':{
      const hit=act==='sweep',wind=pulse(t,0,.17,.33),snap=pulse(t,.14,.32,.58);
      const drag=pulse(t,.32,.51,.87);
      if(a.pose==='idle'){
        bend(.62*draw,1);bend(.55*draw,-1);
      }
      bow(.44*draw+.26*snap);head.pitch+=.51*power;
      if(hit){
        arm(1,-.33,-1.4,1.08,.65,wind);
        arm(1,-.67,-.12,.03,-.63,snap);
        arm(1,-.7,-.26,-.44,-.81,drag);
        arm(-1,-.28,-1.4,-.85,.2,draw);
        chest.yaw+=.62*wind-.53*drag;
      }else{
        both(-.31,-1.82,.09,.32,wind);
        both(-.74,-.12,.04,.22,snap);
        both(-.53,-.84,.39,.23,drag);
      }
      head.roll+=.24*finish;
      break;
    }
    case 'trace':case 'tally':{
      const lift=pulse(t,.01,.22,.87);
      arm(1,-.71,-1.063,.19,-.21,lift);
      arm(-1,-.86-.29*draw,-.74,-.43+.19*wave,.6,drive);
      head.pitch+=.374*lift;chest.yaw-=.241*draw;
      if(act==='tally')head.pitch+=.08*wave;
      break;
    }
    case 'turn-disc':
      arm(1,-1.19,-.63-.21*wave,.16,-.44);
      arm(-1,-.71,-.94,-.33,.34);
      head.roll+=.31*draw;bow(.14*power);break;
    case 'conduct':
      arm(1,-.62,-1.28,.18,-.4);
      arm(-1,-1.25-.31*Math.cos(t*tau*3),-.84,-.45+.39*wave);
      head.pitch+=.117*Math.cos(t*tau*3)*accent;chest.roll+=.13*wave;break;
    case 'jingle':
      arm(1,-1.12,-.9-.22*Math.cos(t*tau*4)*drive,.197);
      bow(.117*draw);head.yaw+=.23*finish;break;
    case 'toast':
      arm(1,-1.1-.84*draw,-.75+.53*draw,.39);
      arm(-1,-.86,-.46,-1.08,.53,drive);
      head.pitch-=.22*draw;chest.y+=.044*drive;break;
    case 'sniff-tin':
      arm(1,-.63,-1.396-.45*draw,.03,-.58);
      head.pitch+=.33*draw-.27*finish;head.yaw-=.63*finish;
      chest.pitch+=.19*draw-.31*finish;arm(-1,-1,-.56,-.89,0,finish);break;
    case 'whistle':
      arm(1,-.72,-1.923,-.34,-.66,draw+.33*finish);
      arm(-1,-.38,-.42,-.56,.39,drive);
      head.pitch-=.066*Math.cos(t*tau*3)*power;chest.y+=.031*drive;break;
    case 'polish':
      arm(1,-.72,-.86,.15,-.31);
      arm(-1,-1.007+.13*wave,-.891-.152*wave,.185,.74,drive);
      head.pitch+=.34*draw;bow(.21*drive);break;
    case 'introduce':
      arm(1,-1.03,-.69,.71+.54*draw,.22);chest.yaw+=.68*draw;head.yaw-=.73*finish;break;
    case 'sorry':
      head.pitch+=.65*power;head.yaw+=.28*drive;
      both(-.46,-1.72,-.17,.49);bow(.26*drive);break;
    case 'hand-out':case 'read-tag':case 'coax':case 'welcome':case 'paw':case 'scratch':case 'feed':{
      const dip=pulse(t,.01,.27,.98), pet=pulse(t,.18,.37,.81);
      const pat=act==='scratch'?(.5+.5*wave)*pet:0;
      bend(1.15*dip);bend(.97*dip,-1);
      bow((act==='feed'?.8:.58)*dip);
      head.pitch+=.55*dip;
      arm(-1,-.61,-1.1,-.46,.31,dip);
      arm(1,(act==='paw'?-.27:-.43)+.26*pat,-.26-.23*pat,.16,-.43,dip);
      if(act==='hand-out'){
        arm(1,-.22-.19*pet,-.19-.22*pet,.12,-.17,dip);
        head.roll-=.21*pet;
      }
      if(act==='read-tag'){
        bow(.83*dip);
        arm(-1,-.41,-.28,-.15,.16,dip);
        head.yaw-=.22*pet;
      }
      if(act==='welcome')arm(-1,-.43,-.48,-.5,.31,dip);
      if(act==='coax')head.roll+=.17*pet;break;
    }
    case 'listen': head.yaw+=.27*draw; head.roll-=.16*accent; arm(-1,-.65,-2.05,-.39,.18); break;
    case 'tilt': head.roll+=.23*draw; head.pitch+=.11*finish; break;
    case 'nod': head.pitch+=.35*power*Math.sin(t*tau*1.41); break;
    case 'heart': arm(1,-.51,-1.91,-.22,-.96); bow(.19*draw); head.pitch+=.24*accent; break;
    case 'vow':
      if(a.atEar)arm(-1,-.83,-1.56,.31,.56);
      else arm(1,-1.21,-1.56,.41,-.21);
      head.pitch-=.13*draw; chest.yaw-=.14*power; break;
    case 'straighten':
      both(-.47,-1.94,-.27,.64,draw);
      head.pitch+=.48*draw;chest.yaw+=.7*finish;bow(-.19*finish);break;
    case 'checkout':{
      // Extend the note, collect the parcel and bring it back to the bag.
      const pay=pulse(t,0,.22,.43),lift=pulse(t,.37,.58,.98);
      arm(1,-1.38,-.13,.13,-.19,pay);
      arm(1,-1.19+.66*finish,-.31-.68*finish,.17,-.29,lift);
      arm(-1,-.78,-1.09,.31,.27,finish);
      chest.yaw+=.26*(pay-finish);head.pitch+=.32*lift;break;
    }
    case 'open-pay':
      both(-.65,-.9,.08-.34*draw,.36);
      arm(1,-.96,-.73,.18,-.16,finish);
      head.pitch+=.49*power;head.yaw+=.24*(finish-draw);bow(.21*draw);break;
    case 'dash-bag':case 'check-bag':{
      const grip=ease((1-t)/.13);
      arm(1,-.13-.21*drive,-.43,.36,-.13,grip);
      if(a.unmask!=null){
        // The free hand catches the brow, peels the hood back and drops
        // to the shoulder. The other hand stays on the case throughout.
        const pull=ease((t-.21)/.34),follow=ease((t-.54)/.25);
        const reach=ease(t/.19)*ease((.94-t)/.21);
        arm(-1,-1.59-1.47*pull+.77*follow,-1.81+1.22*pull-1.08*follow,.16+.06*follow,.12,reach);
        head.pitch+=.34*reach;
        head.roll-=.14*pull*reach;
      }
      if(act==='dash-bag'){
        if(a.unmask==null)arm(-1,-1.73,-1.17,.41,.49);
        head.pitch-=.27*power;bow(.12*drive);
      }else{
        head.yaw+=1.18*power;chest.yaw+=.53*draw;
      }
      break;
    }
    case 'check-key':
      arm(1,-.57,-1.38,.19,-.37);head.pitch+=.46*draw;head.yaw+=.56*finish;break;
    case 'read': case 'unfold':
      both(-.68-.21*drive,-.66-.2*draw,.05-.36*draw,.35);
      head.pitch+=.47*power;head.yaw+=.14*accent*(t-.6)*3;break;
    case 'wave': arm(1,-1.89,-1.14,.72+.29*wave); head.roll+=.17*accent;break;
    case 'phone': case 'radio':
      if(!a.atEar)arm(1,-.42,-2.59,.14,-.12);
      head.roll-=.19*drive; head.pitch+=.17*power;break;
    case 'no': head.yaw+=.45*wave*accent; both(-.82,-.83,.65);break;
    case 'explain': arm(1,-.96,-.43,.28+.32*draw); arm(-1,-.45,-1.38,-.28-.24*finish); head.pitch+=.18*wave*power;break;
    case 'hush': arm(1,-1.1,-1.58,-.34,-.51); head.yaw+=.52*pulse(t,.04,.26,.5); break;
    case 'point': arm(1,-1.56,-.12,.33,-.22); head.yaw+=.32*drive;chest.yaw+=.22*power; break;
    case 'tap': case 'switch': arm(1,-.88-impact*.63,-.74+.56*impact,-.14); head.pitch+=.22*power; bow(.28*impact);break;
    case 'scoop': case 'pick':
      bend(.83*drive);bend(.54*drive,-1);bow(.98*draw);
      arm(1,-.22,-.21-1.04*finish,.18);arm(-1,.23,-.43,-.74);head.pitch+=.68*draw;break;
    case 'count': both(-.59,-1.26,-.135,.16);arm(-1,-.69,-.83-.37*wave,.28,.34);head.pitch+=.39*power;break;
    case 'sling':
      arm(1,-.42-1.28*drive,-.75-.59*drive,.42+.29*drive);
      arm(-1,-1.02,-1.12,.21);bow(.33*impact);chest.yaw-=.42*drive;break;
    case 'bundle':{
      const pick=pulse(t,.02,.26,.49);
      bend(.48*pick);bend(.34*pick,-1);bow(.39*pick);
      arm(1,-1.41+.84*finish,-.19-1.32*finish,.12,-.12,draw);
      arm(-1,-.62,-1.57,.36);head.pitch+=.43*draw;break;
    }
    case 'pitch':case 'lob':case 'roll':{
      const reach=pulse(t,0,.13,.53), cover=pulse(t,.34,.61,.97);
      const under=act==='roll';
      arm(1,under?-.87:-1.48,-.09,.37,-.18,reach);
      arm(-1,.82,-.32,-.7,.11,reach);
      arm(-1,-1.61,-1.25,-.2,-.41,cover);
      chest.yaw+=.68*reach-.42*cover;bow(.27*reach+(under?.19:.38)*cover);
      bend(.32*cover);bend(.41*cover,-1);head.roll+=.31*cover;break;
    }
    case 'check':case 'glance':head.yaw+=.86*power;chest.yaw+=.48*draw;arm(-1,-.59,-1.15);break;
    case 'shield':arm(1,-1.73,-1.17,-.41,-.49);head.pitch-=.27*power;bow(.12*drive);break;
    case 'wait': head.yaw+=.36*draw; arm(-1,-.56,-1.63,.21,.72);arm(1,-.42,-1.37,-.28,-.78);break;
    case 'scan':head.yaw+=.75*Math.sin(t*tau)*accent;chest.yaw+=.31*Math.sin(t*tau);break;
    case 'pocket': arm(1,-.8+.93*drive,-.93+.67*drive,.21);head.pitch+=.31*draw;chest.yaw+=.26*drive;break;
    case 'breathe':case 'exhale':chest.y+=.06*draw;head.pitch+=.39*(finish-draw);both(.22,-.27,.43);break;
    case 'receive': case 'offer': case 'reach': case 'serve':
      both(-.96-.45*draw,-.83+.74*draw,-.16,.22);
      bow(.19*drive); head.pitch+=.24*draw;break;
    case 'yank':case 'drag':case 'tug':case 'pull':
      bend(.44*draw);bend(.34*draw,-1);
      both(-1.62+1.09*drive,-.14-1.27*drive,.14,.27);
      chest.yaw+=(act==='drag'?-.7:.33)*drive;
      bow((act==='tug'?.72:.44)*impact-.34*drive);break;
    case 'clasp':{
      const lock=ease((t-.09)/.18)*ease((.81-t)/.18),lower=pulse(t,.46,.72,.98);
      const effort=Math.sin(23*t)*lock;
      arm(1,-1.51+.18*lower,-.51-1.25*lock,.18,-.86,lock);
      arm(-1,-1.17+.16*lower,-1.09,-.31,.51,lock);
      chest.yaw+=(-.34+.09*effort)*lock;
      chest.roll+=.12*effort;
      bow(.33*impact+.52*lower-.14*lock);
      bend(.36*lock+.47*lower,1);bend(.28*lock+.28*lower,-1);
      head.pitch+=.32*lock;break;
    }
    case 'struggle':{
      const strain=ease((t-.16)/.12)*ease((.74-t)/.22);
      const twist=Math.sin(t*26)*strain;
      head.yaw+=twist*.54;
      chest.roll+=.23*twist;
      bow(-.24*strain+.26*twist);
      both(-.77-.36*twist,-1.85,.13,.38,strain);
      bend(.56*strain,1);bend(.23*strain,-1);
      break;
    }
    case 'hook': case 'snatch':
      arm(1,.12-1.68*impact,-1.36+1.18*impact,.82-.99*impact,-.36);
      arm(-1,-.69,-1.62,.07,.47);
      chest.yaw+=(act==='hook'?.62:.41)*(power-2*impact);
      bow(.32*impact); head.pitch+=.24*finish; break;
    case 'push':both(-.71-impact,-1.08+.97*impact,.13); bow(.36*impact);bend(.43*power,-1);break;
    case 'kick':
      b.thigh1.pitch-=1.39*impact+.21*power;b.shin1.pitch+=.59*power-.54*impact;
      bow(-.29*impact);both(-.6,-.76,.94);break;
    case 'back': case 'flinch':case 'recoil': case 'stumble': case 'fall':{
      const shock=pulse(t,.19,.44,.87);
      bow(-.38*shock);chest.roll+=.28*shock;head.yaw+=.43*shock;head.pitch-=.39*shock;
      both(-.76-.57*shock,-1.04,.41+.71*shock);
      if(act==='stumble'||act==='recoil')bend(.53*shock,-1);
      break;
    }
    case 'brace':case 'warn':case 'still':both(-1.13,-.56,.34);bow(.13*draw);head.pitch+=.13*accent;break;
    case 'hide':bend(.97*draw);bend(.97*draw,-1);bow(.53*draw);head.yaw+=.74*finish;break;
    case 'rummage':bow(.62*accent);both(-.78+.24*wave,-.57,.03,.25);arm(-1,-.72-.26*wave,-.81);break;
    case 'cuff':case 'lock':case 'wrists':both(-.47,-1.26,-.52,.42);head.pitch+=.34*power;break;
    case 'wrench':
      both(-.62-.84*impact,-.34-.96*drive,-.3,.37);chest.yaw+=.72*impact-.45*drive;
      bow(-.34*impact+.23*finish);bend(.23*power,-1);break;
    case 'restrain':
      arm(-1,-1.14,-.87+.49*impact,-.25,.35);arm(1,-1.29,-.66-.67*finish,.02,-.47);
      chest.yaw-=.31*impact;bow(.25*drive);break;
    case 'sentence':
      both(-.87,-.91,-.26,.19,Math.min(1,t*5,(1-t)*6));head.pitch+=.37*draw;
      chest.y-=.041*finish;head.yaw+=.45*finish;break;
    case 'uncuff':both(-.73,-.71,-.32+1.35*drive);chest.yaw+=.71*power;head.yaw-=.31*finish;break;
    case 'hands': both(-2.36,-.42,.88);head.pitch+=.34*finish;break;
    case 'inspect':arm(1,-.93,-1.19,-.19);head.pitch+=.26*power;head.yaw+=.26*accent;break;
    case 'lean': bow(.52*draw);both(-.87,-.58,.25);break;
    case 'sip':case 'drink':case 'bite':{
      const taste=act==='bite';
      arm(1,-.62-.36*draw,-1.12-(taste?.66:.88)*drive,-.23,-.28);
      if(act==='sip')arm(-1,-.93,-.66,.25,.28);
      head.pitch+=(taste?.28:-.38)*drive;break;
    }
    case 'burst':arm(1,-1.46,-.41);arm(-1,.77,-.86);bow(.39*power);break;
    case 'stretch':both(-2.44,-.55,.83+.12*wave);chest.roll+=.24*Math.sin(t*tau);break;
    case 'vault':case 'swing':b.thigh1.roll+=.84*draw;b.thigh1.pitch-=.67*power;bow(.21*drive);break;
    case 'visor':arm(1,-1.75,-1.11,.32,-.14);head.pitch+=.34*finish;break;
    case 'brake':{
      // The crossbar moves down while the shoulders stay over the feet.
      // Solve both elbows against the same handle in the roof's frame.
      const {grip,pull}=a.performance;
      const above=1.275-.369*pull-1.245,reach=.34;
      const u=.246,v=.238;
      const bend=Math.acos(Math.max(-1,Math.min(1,(above*above+reach*reach-u*u-v*v)/(2*u*v))));
      const shoulder=Math.atan2(reach,-above)-Math.atan2(v*Math.sin(bend),u+v*Math.cos(bend));
      for(const side of [-1,1])arm(side,-shoulder,-bend,0,0,grip);
      for(const node of [hips,chest]){
        node.yaw*=1-grip;node.pitch*=1-grip;node.roll*=1-grip;
      }
      hips.y+=(.82-hips.y)*grip;chest.y+=(.045-chest.y)*grip;
      head.pitch+=grip*(.18+.22*pull);
      break;
    }
    case 'handle':
      arm(1,-1.39+.71*drive,-.19-.84*drive,.19,-.22,draw);
      arm(-1,-.92-.55*drive,-.61,-.34,.15,drive);
      chest.yaw-=.42*draw;bow(.36*drive);head.pitch+=.18*draw;break;
    case 'brush':case 'repair':arm(1,-1.28+.33*wave,-.19-.34*draw,.23+.14*wave);bow(.27*drive);break;
    case 'horizon':case 'survey':
      arm(1,-1.82,-1.08,.05,-.46);head.pitch-=.08*draw;
      head.yaw+=.57*Math.sin(t*tau)*accent;chest.yaw+=.25*Math.sin(t*tau);break;
    case 'hunger':arm(1,-.39,-1.43,-.36,-.91);bow(.53*power);head.pitch+=.39*draw;bend(.36*drive,-1);break;
    case 'thirst':arm(1,-1.56,-1.18,-.07);head.pitch-=.53*draw;chest.roll+=.12*finish;break;
    case 'rise':arm(1,-.83,-.32,.77);head.yaw+=.43*finish;break;
    case 'wrap':arm(1,-.63,-1.34,-.34,-.78);arm(-1,-1.23,-.38,.23,.34);head.pitch+=.42*power;break;
    case 'flex':both(-.86,-1.94,1.07);head.yaw+=.33*draw;break;
    case 'balance':both(.13,-.39,1.45);chest.roll+=.17*wave*power;bend(.46*draw);break;
    case 'rest':bow(-.17*power);head.pitch-=.32*drive;head.yaw+=.43*finish;break;
    case 'cold':both(-.57,-1.52,-.21,.98);bow(.21*power);chest.roll+=.061*wave;break;
    case 'kneel':bend(.94*power);bend(.86*power,-1);bow(.61*power);arm(1,-.075,-.27);break;
    case 'turn':both(-1.16,-.61,.13,.18);chest.roll+=.29*wave;arm(1,-1.2-.4*wave,-.41);break;
    case 'proud':arm(1,-2.75,-.21,.23);head.pitch-=.53*drive;chest.roll-=.14*power;break;
    case 'cheer':both(-2.38-.28*wave,-.49,.94);head.pitch-=.32*drive;break;
    case 'photo':both(-1.24,-1.08,-.18,.22);head.pitch+=.14*draw;break;
    case 'wipe':arm(1,-1.71,-1.26,-.41+.61*draw,-.2);bow(.17*drive);break;
    case 'water':arm(1,-1.18,-.61,.23+.42*wave);bow(.46*drive);head.pitch+=.35*draw;break;
  }
  if(a.performance.grip){
    const reach=pulse(t,.035,a.performance.grip,a.performance.grip+.26);
    bend(.39*reach);bend(.23*reach,-1);bow(.24*reach);
    arm(1,-1.23,-.13,.05,-.12,reach);
    head.pitch+=.27*reach;
  }
  if(a.performance.transfer){
    // Meet at the centre of the line of action. The old holder lets go
    // on the same frame that the other character closes their hand.
    const giving=a.performance.transfer==='give';
    const time=a.performance.contact;
    const reach=pulse(t,time-(giving?.39:.19),time,time+(giving?.15:.35));
    arm(1,-1.34,-.16,.06,-.49,reach);
    chest.pitch+=.13*reach;
    head.pitch+=.18*reach;
    if(b.cueItem)b.cueItem.yaw=.49;
  }
  if(b.cueItem){
    b.cueItem.pitch=-b.arm1.pitch-b.elbow1.pitch;
    if(['drink','sip','bite','thirst'].includes(act))b.cueItem.pitch-=1.15*drive;
    if(act==='last-sip')b.cueItem.pitch-=1.67*draw;
    if(act==='taste')b.cueItem.pitch-=.94*pulse(t,.45,.68,.955);
    if(act==='last-sip')b.cueItem.roll=.22*wave*finish;
    if(act==='route'||act==='stamp'||act==='crumple')b.cueItem.pitch-=.42*draw;
    if(act==='set-clock')b.cueItem.yaw=-.46*power;
    if(act==='stir')b.cueItem.roll=.11*wave*accent;
    if(b.spoon){
      b.spoon.roll=.49+.35*Math.cos(t*tau*2.1);
      b.spoon.z=.245+.072*wave;
      b.spoon.x=-.095+.057*Math.cos(t*tau*2);
    }
    if(b.steam0){
      for(let i=0;i<3;i++){
        const p=(t*2.36+i*.326)%1,steam=b['steam'+i];
        steam.x=-.074+.047*i+.018*Math.sin(t*tau*4+i);
        steam.y=.116+.284*p;
        steam.z=.26-.082*Math.sin(i+3.1*p)-.094*impact;
        steam.roll=.52*Math.cos(t*tau*2+i);
      }
    }
    if(act==='unfold'||act==='read'||act==='open-pay'&&t<.56)b.cueItem.pitch-=.54;
    if(act==='count'||act==='inspect')b.cueItem.yaw=.35*wave;
    if(act==='sling'){
      b.cueItem.pitch-=.41*drive;
      b.cueItem.roll=-.33*Math.sin(t*tau);
    }
    if(act==='turn-disc'){
      b.cueItem.roll=tau*.62*drive;
      b.cueItem.yaw=.63*wave;
    }
    if(act==='trace'||act==='tally'||act==='conduct'||act==='unfold')b.cueItem.yaw=.64*power;
    if(act==='toast')b.cueItem.roll=.39*draw;
    if(act==='jingle')b.cueItem.roll=.44*Math.sin(t*tau*4)*power;
    if(act==='polish')b.cueItem.yaw=1.27*wave;
  }
}

// A prop is attached to the elbow joint and moves with the hand, including
// during the return to locomotion. No DOM badges in place of physical items.
export function handheld({joint,box,bevel},prop){
  joint('cueItem','elbow1',-.052,-.309,.038);
  const ink=0x192537,gold=0xffbf49,white=0xffefcc,red=0xe64144,blue=0x2c697d,green=0x218676;
  switch(prop){
    case 'cartridges':case 'magazine':{
      const loose=prop==='cartridges';
      if(loose){
        bevel(-.043,.04,.039,.243,.114,.138,0x33465b);
        for(let n=0;n<5;n++){
          box(-.133+n*.045,.128,.053,.031,.076,.033,gold);
          box(-.133+n*.045,.177,.053,.027,.024,.029,0xca683e);
        }
        box(-.043,.041,.112,.189,.033,.009,white);
      }else{
        bevel(0,.069,.012,.083,.274,.109,ink);
        box(0,-.07,.017,.108,.031,.119,0x495569);
        box(0,.211,.012,.063,.02,.078,red);
        for(let n=0;n<4;n++)box(0,-.006+n*.045,.069,.018,.021,.015,0x617083);
      }
      break;
    }
    case 'case':case 'lunchbox':case 'aidbox':{
      const kitchen=prop==='lunchbox',kit=prop==='aidbox';
      const base=kitchen?0xef7855:kit?white:0x244555;
      const w=kitchen?.315:kit?.26:.508;
      bevel(-.046,.076,.037,w,.177,.179,base);
      if(!kitchen)box(-.046,.169,.037,w+.011,.038,.183,kit?red:ink);
      if(kit){
        for(const r of [.121,.042])box(-.048,.083,.137,r,.163-r,.021,red);
      }else{
        for(const k of [-1,1])box(-.046+w*.32*k,.131,.138,.042,.069,.041,kitchen?white:gold);
        box(-.046,.077,.131,w*.27,.05,.028,kitchen?white:0xe55f41);
        if(!kitchen)for(const k of [-1,1])box(-.041+w*.28*k,.066,.035,.036,.219,.191,0x151d31);
      }
      if(kitchen){
        for(const k of [-1,1])box(-.046+k*.072,.168,.031,.117,.02,.121,white);
        joint('lid','cueItem',-.046,.191,-.052);
        box(0,0,.091,w+.011,.035,.192,gold);
        box(0,-.022,.189,.084,.039,.023,white);
        box(0,.019,.092,.113,.01,.064,red);
      }
      break;
    }
    case 'timer':
      bevel(-.017,.064,.067,.246,.184,.105,ink);
      box(-.017,.089,.124,.192,.119,.019,0x451e32);
      for(const [x,y,w,h] of [[0,.135,.074,.017],[-.032,.109,.017,.052],
          [0,.088,.073,.017],[.031,.068,.017,.05],[0,.041,.074,.017]])
        box(x-.017,y,.141,w,h,.012,0xff5b37);
      for(let i=0;i<3;i++)box(-.057+i*.038,-.007,.123,.023,.013,.015,i?red:gold);
      break;
    case 'bundle':
      bevel(-.044,.06,.052,.321,.188,.12,0xd99756);
      box(-.053,.163,.051,.295,.047,.092,green);
      box(-.036,.105,.051,.052,.206,.142,white);
      box(.065,.063,.121,.061,.043,.018,red);
      break;
    case 'docket':case 'drainplan':{
      const route=prop==='drainplan';
      bevel(-.062,.083,.028,.354,.335,.054,route?blue:0x733e32);
      box(-.062,.089,.063,.314,.29,.022,route?0x578da2:white);
      if(!route){
        box(-.062,.244,.084,.139,.047,.032,ink);
        for(let i=0;i<4;i++)box(-.097,.174-i*.039,.083,.179-(i%3)*.024,.018,.01,0x6e7689);
        box(.02,-.004,.089,.075,.065,.019,red);
        box(.021,-.005,.102,.046,.019,.011,white);
      }else{
        for(let i=0;i<4;i++){
          box(-.168+i*.067,.045+i*.037,.083,.076,.019,.01,0x9bf8d8);
          box(-.131+i*.067,.064+i*.037,.083,.016,.054,.011,0x9bf8d8);
        }
        box(.053,.178,.093,.042,.042,.018,gold);
      }
      break;
    }
    case 'pan':case 'saucepan':{
      const pot=prop==='saucepan';
      const h=pot?.185:.082;
      box(0,.061,.036,.08,.052,.272,0x724135);
      for(let i=-2;i<=2;i++)box(-.019,.056,.264+i*.071,.374-.042*i*i,h,.073,0x617185);
      for(let i=-2;i<=2;i++)box(-.019,.062+h/2,.264+i*.058,.329-.039*i*i,.017,.059,
        pot?0xc64b2a:0x3a3440);
      for(let i=0;i<9;i++)box(-.112+(i%3)*.088,.083+h/2,.188+.069*Math.floor(i/3),.047,.028,.055,
        [green,gold,white,red][i%4]);
      if(!pot){
        joint('spoon','cueItem',-.076,.103,.231);
        box(0,.116,0,.026,.251,.025,0xd79d59);
        box(0,.037,0,.047,.071,.029,0xb96837);
      }
      for(let i=0;i<3;i++){
        joint('steam'+i,'cueItem',-.069+i*.05,.186,.26);
        box(0,.027,0,.018,.047,.023,0xffedcb);
        box(.013,.058,0,.014,.027,.016,0xfff8e3);
      }
      break;
    }
    case 'sandwich':
      for(const side of [-1,1])bevel(-.018,.069+side*.039,.061,.214,.056,.141,0xe2a05b);
      box(-.013,.072,.065,.231,.031,.157,gold);
      for(let i=0;i<3;i++)box(-.091+i*.076,.045,.119,.051,.025,.054,0x91be4a);
      break;
    case 'intake':
      bevel(-.137,.088,.039,.487,.29,.048,ink);
      for(const x of [-.226,-.063]){
        box(x,.076,.071,.033,.159,.022,white);
        box(x-.022,.145,.071,.069,.027,.022,white);
        box(x,.006,.071,.093,.023,.022,white);
      }
      box(-.137,.193,.071,.382,.019,.022,gold);
      break;
    case 'record':case 'spool':case 'tin':{
      // Stepped circular profile. The disc turns with the right wrist.
      const base=prop==='tin'?red:prop==='record'?0x131724:0x96a8be;
      const thick=prop==='tin'?.121:prop==='spool'?.068:.024;
      const r=prop==='record'?.238:.202;
      for(let j=-4;j<=4;j++){
        const y=j*r/4.5;
        const w=2*Math.sqrt(r*r-y*y);
        box(0,.13+y,0,w,r*.224,thick,base);
      }
      for(const side of [-1,1]){
        const face=(thick*.5+.007)*side;
        if(prop==='spool'){
          for(let k=0;k<5;k++){
            const a=k*tau/5;
            bevel(.113*Math.cos(a),.13+.113*Math.sin(a),face,.072,.071,.017,ink);
          }
        }
        if(prop==='tin'){
          box(0,.128,face,.304,.107,.017,white);
          for(const x of [-.081,-.033,.014,.096])box(x,.13,face+side*.017,.021,.078,.016,red);
        }else{
          const size=prop==='record'?.135:.077;
          bevel(0,.13,face,size,size,.021,prop==='record'?gold:ink);
          box(0,.13,face+side*.019,.028,.028,.019,white);
        }
      }
      break;
    }
    case 'sleeve': case 'sketch': case 'notesheet':case 'schedule':case 'ledger':{
      const color=prop==='sleeve'?gold:prop==='ledger'?green:white;
      const w=prop==='schedule'?.581:prop==='sleeve'?.467:.374;
      const h=prop==='sleeve'?.451:prop==='schedule'?.32:.395;
      bevel(0,.115,0,w,h,prop==='ledger'?.055:.022,color);
      for(const side of [-1,1]){
        const face=(prop==='ledger'?.037:.02)*side;
        box(0,.115+h*.364,face,w*.81,.034,.01,prop==='ledger'?gold:blue);
        if(prop==='sleeve'){
          for(let k=0;k<13;k++){
            const a=k*tau/13;
            box(.057+.098*Math.cos(a),.058+.098*Math.sin(a),face,.045,.042,.016,0x98552e);
          }
          for(let j=0;j<3;j++)box(-.119,.13-j*.05,face,.085,.017,.017,red);
        }else if(prop==='sketch'){
          box(0,.068,face,.033,.204,.018,ink);
          bevel(0,.187,face,.095,.12,.02,0x957621);
        }else{
          for(let j=0;j<4;j++)box(0,.195-j*.049,face,w*.812,.013,.013,prop==='ledger'?white:blue);
          for(let j=0;j<5;j++) {
            const x=(j-2)*w*.151;
            const y=prop==='notesheet'?.065+(j%3)*.03:.113;
            box(x,y,face+.011*side,.019,prop==='notesheet'?.086:.21,.014,prop==='schedule'?green:red);
            if(prop==='notesheet')box(x-.021,y-.046,face+.011*side,.052,.043,.014,ink);
          }
        }
      }
      break;
    }
    case 'spares':
      for(let k=0;k<12;k++){
        box(.087*Math.cos(k*tau/12),.19+.087*Math.sin(k*tau/12),0,.04,.04,.047,white);
      }
      for(let i=-1;i<=1;i++){
        const x=i*.085,y=.106+i*.026;
        bevel(x,y,0,.079,.099,.041,[red,blue,gold][i+1]);
        box(x,y-.104,0,.032,.142,.03,gold);
        box(x+.02,y-.171,0,.068,.048,.046,gold);
      }break;
    case 'spoon':
      bevel(0,.106,0,.048,.42,.032,gold);
      bevel(0,.328,0,.175,.206,.053,gold);
      bevel(0,.35,.026,.108,.148,.017,white);
      for(let k=0;k<5;k++)box(0,.032+k*.037,.02,.034,.014,.014,0x8d5324);
      break;
    case 'whistle':
      bevel(0,.032,.03,.12,.085,.104,0xbccdde);
      box(-.054,.063,.021,.114,.047,.067,ink);
      box(.063,.041,.058,.025,.052,.076,gold);
      break;
    case 'cider':
      bevel(0,.051,0,.135,.322,.135,green);
      box(0,.245,0,.071,.125,.071,green);
      bevel(0,.079,0,.145,.147,.145,white);
      bevel(0,.079,.073,.079,.078,.029,0xa3c93d);
      box(0,.31,0,.083,.044,.087,gold);
      break;
    case 'job-ad':{
      bevel(0,.071,.039,.43,.321,.025,white);
      for(const side of [-1,1]){
        const z=.039+.017*side;
        box(0,.178,z,.397,.061,.014,blue);
        for(const x of [-.117,.117])box(x,.077,z,.044,.1,.014,red);
        box(0,.087,z,.251,.023,.014,red);
        for(let j=0;j<2;j++)box(0,-.009-j*.035,z,.34-j*.11,.017,.014,blue);
      }
      break;
    }
    case 'invoice':case 'letter':case 'ticket':case 'photos':case 'book':{
      const paper=prop==='book'?blue:prop==='photos'?ink:white;
      const w=prop==='ticket'?.27:.407;
      bevel(0,.071,0,w,prop==='ticket'?.144:.314,prop==='book'?.078:.023,paper);
      box(0,.121,.051,w*.74,.027,.012,prop==='invoice'?red:gold);
      for(let j=0;j<3;j++)box(-w*.07,.068-j*.033,.051,w*(j===2?.38:.64),.012,.011,prop==='book'?white:blue);
      if(prop==='photos')for(let i=0;i<3;i++)box((i-1)*.116,.031,.065,.091,.121,.012,[green,red,blue][i]);
      break;
    }
    case 'radio':
      bevel(0,.068,.019,.141,.234,.084,ink);box(0,.112,.077,.092,.064,.026,0x4de9cb);
      box(.057,.234,.017,.019,.184,.019,ink);break;
    case 'cash':case 'notes':
      for(let j=0;j<(prop==='cash'?4:2);j++)box(.011*j,.044+j*.026,.046,.246,.024,.127,j%2?green:0x7dea91);
      box(.037,.088,.044,.048,.124,.131,white);break;
    case 'wallet':
      bevel(0,.058,.029,.217,.123,.068,0x873c2e);box(.021,.139,.022,.149,.066,.018,0x68d481);
      box(.073,.054,.072,.041,.038,.017,gold);break;
    case 'coin':case 'crest':
      bevel(0,.092,.02,.161,.163,.034,gold);box(0,.09,.047,.074,.079,.024,prop==='coin'?white:blue);break;
    case 'bag':case 'parcel':case 'supply':
      bevel(-.062,.043,.046,.414,.266,.241,prop==='bag'?0x287067:prop==='supply'?green:0xb57a49);
      box(-.07,.05,.044,.077,.282,.251,gold);box(.064,.073,.176,.108,.06,.014,white);
      if(prop==='bag'){
        for(const k of [-1,1]){
          box(-.06+k*.117,.04,.046,.039,.29,.263,ink);
          box(-.06+k*.076,.203,.051,.035,.097,.034,ink);
          box(-.06+k*.117,.064,.185,.041,.054,.018,gold);
        }
        box(-.06,.253,.051,.188,.032,.038,ink);
        box(-.061,.192,.104,.31,.017,.018,gold);
      }
      break;
    case 'pizza':
      box(-.126,.036,.046,.49,.095,.449,white);box(-.126,.088,.046,.454,.019,.411,red);
      box(-.126,.099,.046,.226,.015,.216,gold);box(-.126,.029,.272,.321,.046,.014,red);break;
    case 'slice':
      for(let i=0;i<5;i++)box(0,.034,.13-.051*i,.047*(i+1),.052,.058,i===4?0xc2702d:gold);
      for(const x of [-.052,.042])box(x,.063,.01,.044,.012,.042,red);break;
    case 'steel':case 'key':
      for(const side of (prop==='key'?[1]:[-1,1])){
        for(let i=0;i<8;i++){
          const r=i*tau/8;box(side*.085+Math.cos(r)*.058,.032+Math.sin(r)*.058,.054,.033,.034,.025,
            prop==='key'?gold:0xa7b8c6);
        }
      }
      box(0,.029,.05,.14,.031,.024,prop==='key'?gold:0x8599b3);
      if(prop==='key')box(-.063,.008,.05,.035,.062,.031,gold);break;
    case 'file':
      box(0,.092,.061,.05,.331,.031,0x94a4bd);box(0,-.053,.061,.068,.168,.054,red);
      for(let i=0;i<5;i++)box(0,.101+i*.035,.082,.046,.008,.015,white);
      break;
    case 'bowl':case 'cup':
      bevel(-.018,.068,.046,prop==='bowl'?.268:.159,.141,.156,white);
      box(-.018,.14,.046,prop==='bowl'?.241:.128,.015,.132,0xc75c25);break;
    case 'bottle':
      bevel(0,.073,.055,.114,.296,.113,0x42c0eb);box(0,.046,.055,.121,.066,.12,white);
      box(0,.246,.055,.071,.048,.07,blue);break;
    case 'bandage':
      bevel(0,.068,.04,.253,.159,.144,white);
      for(const w of [.04,.122])box(0,.066,.118,w,.162-w,.017,red);break;
    case 'crystal':
      for(let i=0;i<5;i++)bevel(0,.028+i*.038,.056,.041+(.091-.044*Math.abs(i-2)),.039,.098,i%2?0xbefaff:0x52a1d5);
      break;
    case 'camera':
      bevel(-.054,.06,.057,.282,.177,.134,ink);bevel(-.058,.06,.139,.138,.135,.053,blue);
      box(-.062,.06,.176,.082,.081,.017,0x8cffff);box(.031,.162,.065,.083,.028,.078,gold);break;
    case 'fruit':
      for(let i=0;i<3;i++)bevel(-.094+i*.093,.083,.084,.093,.127,.103,[green,gold,red][i]);
      box(0,.011,.074,.322,.061,.172,0x974335);break;
  }
}

const incoming={snatch:.53,'shake-down':.51,'give-in':.42,caught:.4,pizza:.42,tip:.53,dispatch:.41};
const outgoing={'first-pizza':.51,delivered:.57,negatives:.42,exhibit:.63,'little-gift':.43,postcard:.41,'pour-tea':.36};
export function directFigures(frame,figures,player){
  if(!frame||frame.blocked&&!frame.m.manual)return;
  const {m,t}=frame,{shot}=m;
  const i=m.partner?.id&&shot.partner?figures.findIndex(a=>a.id===m.partner.id):-1;
  const giving=outgoing[shot.id]!==undefined;
  const contact=i>=0&&player&&figures[i].pose!=='down'&&frame.d<2.21?
    (giving?outgoing[shot.id]:incoming[shot.id]):null;
  const onFoot=['check-key','dash-bag','check-bag'].includes(shot.act);
  if(player&&shot.act&&(!frame.moving||onFoot)){
    const door=shot.id.startsWith('pull-')||['evicted','dragged-out','thrown-clear','seat-belt'].includes(shot.id);
    if(!door&&!player.seated&&player.pose!=='down'&&(m.partner||shot.lens==='vista'||shot.lens==='summit')){
      const delta=m.heading-player.heading;
      player.heading+=Math.atan2(Math.sin(delta),Math.cos(delta))*frame.amount;
    }
    player.performance={act:shot.act,t:door&&shot.lens!=='saddle'?Math.min(1,t/.69):t};
    if(shot.grip)player.performance.grip=shot.grip;
    if((shot.id==='front-exit'||shot.id==='alley')&&t<.94){
      player.mask=1;
      player.unmask=ease((t-.2)/.61);
    }
    if(shot.id==='spotter'){
      player.pose='phone';
      player.atEar=true;
      player.phoneMix=ease(t/.21)*ease((1-t)/.22);
    }
    if(shot.id==='blind-side'&&i>=0&&Number.isFinite(player.x)&&Number.isFinite(player.z)){
      const approach=ease(t/.23)*ease((1-t)/.29);
      const step=Math.max(0,frame.d-.41)*approach;
      player.x+=Math.sin(m.heading)*step;
      player.z+=Math.cos(m.heading)*step;
    }
    if(shot.id==='sink'&&m.partner&&Number.isFinite(player.x)&&Number.isFinite(player.z)){
      const lean=Math.min(.32,Math.max(0,frame.d-.89))*ease(t/.17)*ease((.63-t)/.24);
      player.x+=Math.sin(m.heading)*lean;
      player.z+=Math.cos(m.heading)*lean;
    }
    if(shot.lens==='paws'&&Number.isFinite(player.x)&&Number.isFinite(player.z)){
      const close=Math.min(.78,Math.max(0,frame.d-1.05))*pulse(t,.01,.32,.98);
      player.x+=Math.sin(m.heading)*close;
      player.z+=Math.cos(m.heading)*close;
    }
    if(contact){
      player.performance.transfer=giving?'give':'take';
      player.performance.contact=contact;
      if(giving?t<contact:t>=contact&&t<.94)player.cueProp=shot.prop;
      // This half-step affects the figure only. The simulation keeps both
      // feet on their original side of any counter or doorway.
      if(!m.partner?.counter&&frame.d<2.1&&Number.isFinite(player.x)&&Number.isFinite(player.z)){
        const step=Math.min(.46,Math.max(0,frame.d-(m.held?1.08:1.34)))*pulse(t,.03,.34,.85);
        player.x+=Math.sin(m.heading)*step;
        player.z+=Math.cos(m.heading)*step;
      }
    }else if(shot.act==='checkout'){
      if(t>.03&&t<.34)player.cueProp='notes';
      if(t>.44&&t<.91)player.cueProp=shot.prop;
    }else if(shot.act==='open-pay'){
      if(t>.04&&t<.93)player.cueProp=t<.56?'letter':'cash';
    }else if(shot.prop&&!shot.speakerProp&&!motes.has(shot.prop)&&!player.atEar){
      const wait=shot.grip??(shot.prop==='wallet'||shot.prop==='cash'?.31:shot.prop==='file'&&shot.id==='found-file'?.28:.04);
      if(t>=wait&&t<(shot.act==='crumple'?.74:.94))player.cueProp=shot.prop;
      if(player.cueProp==='bag')player.loot=false;
    }
  }
  if(i<0)return;
  const a={...figures[i],performance:{act:shot.partner,t}};
  if(shot.id==='blind-side'){
    // Keep the victim standing through the hold. Hand back to the regular
    // fall rig at release, even though medical ownership changed on contact.
    a.heading=m.heading;
    if(t<.66)a.pose='idle';
    else if(a.pose==='down')a.injuredAt=m.at+shot.seconds*.66;
  }
  if(shot.speakerProp&&t>.06&&t<.94)a.cueProp=shot.prop;
  if((contact||a.local||shot.speakerProp||shot.chapter==='Zellenpost')&&!m.held&&a.pose!=='down'&&a.pose!=='sit'){
    const delta=m.heading+Math.PI-(a.heading||0);
    a.heading=(a.heading||0)+Math.atan2(Math.sin(delta),Math.cos(delta))*frame.amount;
    a.pose='idle';
  }
  if(shot.lens==='paws'&&a.pose!=='down'){
    a.heading=m.heading+Math.PI;
    if(a.kind==='dog'&&shot.partner==='shake')a.pose='sit';
    else a.pose='idle';
    if((shot.partner==='flinch'||shot.partner==='ears')&&t>.48){
      const turn=ease((t-.48)/.23),delta=figures[i].heading-a.heading;
      a.heading+=Math.atan2(Math.sin(delta),Math.cos(delta))*turn;
      if(turn>.73)a.pose=figures[i].pose;
    }
  }
  if(contact&&a.pose!=='down'){
    a.performance.transfer=giving?'take':'give';
    a.performance.contact=contact;
    if(giving?t>=contact&&t<.94:t<contact)a.cueProp=shot.prop;
  }
  if(m.held&&a.pose!=='down'){
    a.heading=m.heading+Math.PI;
    if(t<.67)a.pose='idle';
  }
  if(shot.id==='street-call'&&a.pose!=='down'){
    // A local witness turned to face Milo above. Keep the phone rig
    // attached while they bring the receiver up and speak into it.
    a.pose='phone';
    a.atEar=true;
    a.phoneMix=ease(t/.24);
  }
  figures[i]=a;
}

// A short reaction can play over a stride, even if the player runs out
// of the close-up. Never change the underlying actor, view or navigation.
export function liveReactions(s,figures,player){
  if(s.stillCuts)return;
  const violent=s.rating==='brutal';
  if(violent&&s.liveImpacts?.length){
    for(let n=s.liveImpacts.length-1;n>=0;n--){
      const hit=s.liveImpacts[n],t=s.time-hit.at;
      if(t<0||t>11)break;
      if(hit.interior!==s.interior||hit.unit!==s.unit)continue;
      const i=figures.findIndex(a=>a.id===hit.id&&a.pose==='down'&&a.kind!=='child'&&
        !a.animal&&!a.protected&&!a.responder&&!a.family&&!a.teacher&&a.kind!=='medic');
      if(i<0)continue;
      const actor=figures[i];
      // Later impacts can change the injury, never rewind a prone figure to
      // its standing pose or turn it away from its crawl path.
      if(actor.injuredAt<hit.at-.01 || actor.injuryCrawl)continue;
      const settled=actor.raidOfficer?ease((t-.14)/.6):0;
      const turn=Math.atan2(Math.sin(actor.heading-hit.heading),Math.cos(actor.heading-hit.heading));
      figures[i]={...actor,heading:hit.heading+(settled?turn*settled:0),injuredAt:hit.at,
        injury:s.graphicHits===false?undefined:actor.injury||(hit.fragment||(hit.height<.82?'leg':hit.height>1.41?'shoulder':'chest'))+(hit.side<0?'-':'+'),
        performance:t<1?{act:'impact',t,impact:hit}:undefined};
    }
  }
  if(violent&&s.shot?.hitId==='hero'&&s.shot.interior===s.interior&&s.shot.unit===s.unit&&
      player&&!player.performance&&['idle','walk','run'].includes(player.pose)){
    const t=(s.time-s.shot.at)/.61;
    if(t>=0&&t<1)player.performance={act:'hit-back',t};
  }
  if(s.disturbance?.kind==='shot'&&s.time-s.disturbance.at<1.35){
    for(let i=0;i<figures.length;i++){
      const a=figures[i];
      if(!a.duckAt||a.performance||a.pose==='down'||a.pose==='aim'||a.pose==='shoot')continue;
      const t=(s.time-a.duckAt-(a.variant%5)*.037)/1.06;
      if(t>=0&&t<1)figures[i]={...a,performance:{act:'take-cover',t}};
    }
  }
  if(!s.interior&&!s.talkTarget&&(!s.stars&&s.weather==='rain'||s.time-s.collision?.at<1.4)){
    const c=s.collision;
    for(let i=0;i<figures.length;i++){
      const a=figures[i];
      if(a===player||a.id==='hero'||a.animal||!a.adult||a.performance||a.pose!=='walk'&&a.pose!=='idle')continue;
      const delay=(a.variant%6)*.043;
      if(c&&s.time-c.at<1.4&&(c.wreck||c.kind==='blast'||Math.abs(c.speed)>8)&&
        Math.hypot(a.x-c.x,a.z-c.z)<9){
        const t=(s.time-c.at-delay)/1.12;
        const side=(c.x-a.x)*Math.cos(a.heading)-(c.z-a.z)*Math.sin(a.heading)<0?-1:1;
        if(t>=0&&t<1)figures[i]={...a,performance:{act:c.wreck||c.kind==='blast'?'brace-ears':'shoulder-check',t,side}};
      }else if(!s.stars&&s.weather==='rain'&&a.variant%3===1){
        const t=((s.time+a.variant*3.79)%19.43)/1.51;
        if(t<1)figures[i]={...a,performance:{act:'rain-sleeve',t}};
      }
    }
  }
  if(player&&!player.performance&&['idle','walk','run'].includes(player.pose)){
    const detail=bodyLanguage(s);
    if(detail)player.performance=detail;
  }
  const bite=s.guardBite;
  if(!bite||s.inCar||s.interior||s.defeat||s.arrest||s.time>=bite.until)return;
  const t=(s.time-(bite.reply??bite.at))/(bite.defended?1.08:.68);
  if(t<0||t>=1)return;
  const hit=bite.cue==='shake-off';
  if(player&&!player.performance&&['idle','walk','run'].includes(player.pose)){
    player.performance={act:bite.defended?(hit?'sweep':'parry'):'bitten',t};
  }
  const i=figures.findIndex(a=>a.id===bite.dog.id);
  if(i>=0&&!figures[i].performance){
    figures[i]={...figures[i],performance:{act:bite.defended?(hit?'flinch':'ears'):'snap',t}};
  }
}

// One instanced-looking, vertex-coloured mesh per active effect. Allocated
// lazily and bounded by the small number of palettes, independent of playtime.
const colors={impact:[0xfff396,0xffab49],grit:[0x92543d,0xe5b075],sparks:[0xff9635,0xffff98],
  dust:[0xb9a58a,0xe0d6be],green:[0x61fac7,0x9cf76b],switch:[0xffc868,0x677b97],
  wind:[0xd8f6ff,0xe9fdff],spray:[0x5ff5ef,0xaad3ff],leaves:[0x96b84a,0x2d955f],
  snow:[0xd3ecff,0xfaffff],chrome:[0x97e7ff,0xfff8ba],paper:[0xfaf1d7,0xaeb1aa],
  ribbons:[0xf85455,0xffbe4b,0x4bf5c3,0x6abbff]};
export function createAccents(pc,app,root,material,Geometry){
  const meshes=new Map();
  let previous;
  return (frame,ground)=>{
    if(previous)previous.enabled=false;
    const prop=frame?.m.shot.prop;
    if(!motes.has(prop)||frame.blocked)return;
    const sky=['snow','wind','ribbons','leaves'].includes(prop);
    const glint=prop==='chrome'||prop==='green'||prop==='switch';
    const u=frame.t;
    if(!sky&&(u<.18||u>.83))return;
    const t=sky?u:(u-.18)/.65;
    if(!meshes.has(prop)){
      const g=new Geometry(),palette=colors[prop];
      for(let i=0;i<(sky?28:14);i++){
        const a=i*2.4,r=(.22+(i*7%11)*.052)*(sky?3.3:1);
        const size=prop==='snow'?.046:prop==='wind'?.23:glint?.026:.061;
        g.box(Math.cos(a)*r,(i*5%13)/13-.5,Math.sin(a)*r,size,prop==='wind'?.012:size*.74,
          prop==='wind'?.02:prop==='paper'?.163:.043,palette[i%palette.length]);
      }
      meshes.set(prop,g.render(pc,app,root,'Cue · '+prop,material));
    }
    const mesh=meshes.get(prop),{m}=frame,arc=Math.sin(Math.PI*t);
    const front=sky?0:prop==='impact'?.61:glint?.4:.86;
    const lift=sky?2.59-2.3*t:prop==='impact'?1.42-.2*t:glint?1.2:.16+arc*.48;
    const scale=Math.max(.01,sky?Math.min(1,arc*4):.81*arc);
    mesh.enabled=true;
    mesh.setLocalPosition(m.x+Math.sin(m.heading)*front,ground+lift,m.z+Math.cos(m.heading)*front);
    mesh.setLocalEulerAngles(0,sky?54*t:77*t,0);
    mesh.setLocalScale(scale,(sky?2.26:.67)*scale,scale);
    previous=mesh;
  };
}
