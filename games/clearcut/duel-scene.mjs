// The duel camera shares the city and its character rigs. Only a prison
// match (or an isolated preview) needs a separate stage.
import {Geometry} from './world.mjs';
import {VoxelBatch} from './operation-cast.mjs';
import {createCast} from './cast-art.mjs';
import {playerFigure} from './scene-life.mjs';
import {duelSite,stagePoint} from './duel-site.mjs';
import {duelFocus} from './duel-core.mjs';
import {detailedImpact} from './impact.mjs';

const {sin,cos,PI}=Math;
const ink=0x19192e,black=0x0f1429,mint=0x73ffdc,amber=0xffb445,cream=0xffefd3,red=0xff5244;
const unit=x=>Math.max(0,Math.min(1,x));
const mix=(x,y,t)=>x+(y-x)*t;
const smooth=x=>unit(x)**2*(3-2*unit(x));
const rnd=i=>Math.abs(sin(i*541.83)*137.93)%1;
function stage(kind){
  const g=new Geometry(),inside=kind==='prison',police=kind==='police';
  const low=inside?0x8584a2:police?0xfe7499:0xffaf72;
  const high=inside?0x1a2640:police?0x352753:0x804479;
  const band=(y,h,a,b,z=-60)=>g.quad([-160,y,z],[160,y,z],[160,h,z],[-160,h,z],a,b);
  band(-20,3,low,low);band(3,16,low,high);band(16,110,high,0x142248);
  // Pixel sun, haze and distant towers beyond the tram line.
  for(let j=-12;j<13;j++){
    const y=7.8+j*.225,w=Math.sqrt(13**2-j*j)*.227;
    if(j<-2&&!(j%3))continue;
    g.quad([-5-w,y,-58],[-5+w,y,-58],[-5+w,y+.23,-58],[-5-w,y+.23,-58],police?0xffbd97:0xffefa1);
  }
  for(let i=0;i<28;i++){
    g.box(rnd(i+7)*95-50,8+12*rnd(i),-49,2+rnd(i+15)*10,.1+.24*rnd(i),.1,low);
  }
  for(let i=-20;i<=20;i++){
    const h=1.2+2.4*rnd(i+1.2),x=i*2.18,z=-26+rnd(i+8)*6;
    g.box(x,-1,z,2,1+h,1,police?0x524470:0xa36377,.55);
    if(i%3){
      g.box(x+.3,h,z,1,.36,.67,0x654462);g.box(x+.4,h,z,.065,1.1,.09,0x543958);
      g.box(x+.4,h+1.1,z,.1,.11,.1,red);
    }
    for(let j=0;j<4;j++)for(let k=0;k<h-.65;k++){
      if(rnd(i*57+j*11+k)>.5)g.box(x+j*.42-.68,k+.3,z+.52,.24,.28,.04,police?0xd685ae:0xffb477);
    }
  }
  g.floor(0,-.14,-10,80,15,0x594774);
  for(let i=0;i<165;i++)g.floor(rnd(i)*31-15,-.13,-4-rnd(i+1)*9,.14+1.9*rnd(i+19),.075,
    [0xc27386,0x866080,0xffbc85,0x776fa3][i%4]);
  // Wet concrete, worn painted lane lines and inset metal drain covers.
  g.floor(0,-.012,7,90,22,0x302845);
  for(let i=-12;i<=12;i++)for(let j=-3;j<=11;j++){
    g.floor(i*1.55,0,j*1.16,1.54,1.15,[0x534966,0x504660,0x524963,0x544965][Math.floor(rnd(i*17+j)*4)]);
  }
  for(let i=0;i<145;i++)g.floor(rnd(i)*20-10,.002,rnd(i+5)*7-3.5,.05+rnd(i+1)*.5,.012+.05*rnd(i+4),
    i%3?0x675371:0x423b57);
  for(const sign of [-1,1]){
    g.floor(0,.004,sign*2.12,30,.055,0xe0aa7d);
    for(let j=-11;j<12;j++)g.floor(j*1.02,.005,sign*2.29,.68,.1,0xca836a);
    for(let j=0;j<9;j++)g.floor(sign*4.13,.005,j*.48-1.9,.24,.23,0xb69d88);
    for(let i=-9;i<9;i++)g.floor(i*.085+sign*3,.005,-1.94,.047,.24,ink);
  }
  g.box(0,-.19,-3.68,52,.39,.39,ink);
  for(let j=-24;j<=24;j++){
    g.box(j,.2,-3.66,.075,inside?5:.71,.085,ink);
    g.box(j,.91,-3.66,.087,.04,.091,inside?0x657281:amber);
  }
  g.box(0,.79,-3.67,50,.074,.073,0x292942);
  g.box(0,.86,-3.67,50,.019,.073,0xc07d71);
  if(inside){
    for(let j=-12;j<=12;j++){
      const x=j*2.5;
      g.box(x,0,-6.2,2.48,5,.5,0x414762,.62);
      g.box(x,.68,-5.88,2.14,2.12,.14,0x16263a);
      g.box(x,.79,-5.78,2,1.8,.11,0x598197,.39);
      g.box(x,3,-5.8,1.48,.11,.26,0xb5ffea);
      for(let i=-4;i<=4;i++)g.box(x+i*.22,.65,-5.62,.055,2.17,.09,0x192333);
      g.box(x,1.63,-5.59,2.14,.065,.09,0x192333);
      g.box(x,3.92,-5.65,2.5,.19,.38,0xc26850);
      for(let i=1;i<5;i++)g.box(x+i*.49-1.2,.23,-5.74,.31,.15,.12,amber);
    }
  }else{
    for(let j=-4;j<=4;j++){
      const x=j*5.8+2.95;
      g.box(x,0,-3.17,.115,3.47,.14,0x24203a);
      g.box(x,.02,-3.17,.24,.46,.21,ink);
      g.box(x,3.35,-3.17,.21,.18,.96,0x302d4a);
      g.box(x,3.29,-3.12,.18,.07,.82,cream);
      g.box(x,1.15,-3.17,.14,.12,.16,red);
      for(let n=0;n<9;n++){
        const y=2.98-.32*sin(n*PI/9),xx=x+n*.644;
        const next=2.98-.32*sin((n+1)*PI/9),mid=(y+next)/2;
        g.quad([xx,y,-3.34],[xx+.645,next,-3.34],[xx+.645,next+.023,-3.34],[xx,y+.023,-3.34],ink);
        g.box(xx+.322,mid-.09,-3.34,.044,.1,.044,ink);
        g.box(xx+.322,mid-.155,-3.34,.081,.079,.081,n%2?amber:cream);
      }
    }
    for(const sign of [-1,1])for(let i=0;i<3;i++){
      const x=(4.8+i*.91)*sign;
      g.box(x,0,-2.61,.83,.76,.72,0x9d5143,.61);
      for(const dx of [-.34,.34])g.box(x+dx,.01,-2.21,.085,.75,.05,0xd57b55);
      for(const y of [.09,.62])g.box(x,y,-2.21,.79,.09,.06,0xc87454);
      g.box(x,.32,-2.22,.29,.12,.06,cream);
    }
    if(police){
      g.box(0,.18,-2.94,3.65,.68,1,0x56709f,.46);
      g.box(0,.48,-2.42,3.65,.13,.06,0x7cf4f5);
      g.box(.1,.86,-2.98,2.16,.55,.95,0x273651);
      g.box(.1,1.41,-2.98,2.21,.1,1,0x7985a6);
      g.box(.1,.8,-2.48,.09,.65,.06,0x414866);
      for(const x of [-1.19,1.19]){
        g.box(x,.02,-2.39,.53,.53,.25,black);
        g.box(x,.13,-2.23,.29,.29,.09,0x838399);
        g.box(x*.32,1.51,-2.97,.55,.15,.25,x<0?0x56d2ff:red);
      }
    }
  }
  return g;
}

// Animate the actual resident and the player's wardrobe, including their
// accessories and proportions. Positive Z is forward in the city's rigs.
export function strikePose(b,a,s,still) {
  const {hips,chest,head}=b;
  const hero=a===s.hero, direction=hero?1:-1;
  const fall=a.hp?0:smooth(s.fall/.58), fold=sin(PI*fall);
  const victory=a.hp&&s.outcome?smooth((s.fall-.16)/.48):0;
  const attacking=a.move&&a.move!=='dodge';
  const p=attacking?unit(a.age/a.wind):0;
  const hold=1-smooth((a.age-a.wind-.062+s.fall)/.24);
  const wind=sin(PI*unit(p/.95))**.82;
  const reach=smooth((p-.61)/.39)*hold;
  const kick=a.move==='kick'||a.move==='sweep',hook=a.move==='hook';
  const armSide=(a.move==='cross'||a.move==='sweep'?1:-1)*direction;
  const step=a.walking*sin(a.stride);
  const brace=a.guard?1:0, hit=unit(a.stagger*4.6);
  // Pull the head and shoulders behind the back foot. A forward crouch
  // would put the cap through an incoming fist at arm's length.
  const slip=a.move==='dodge'?sin(PI*unit(a.age/a.duration))**.67:0;
  const sway=still?0:sin(s.time*5+direction)*(1-fall);
  const twist=kick?armSide*.46*reach:armSide*(.49*wind-.55*reach);
  const upright=1-fall;
  hips.y=mix(.767+.012*sway-.047*wind-.04*brace-.08*hit-.152*slip+.05*victory,.196,fall)-.075*fold;
  hips.pitch=-1.47*fall;
  hips.yaw=(twist*.43+.07*step-.11*direction)*upright;
  hips.roll=direction*.057*slip;
  hips.z=(.21*reach-.089*wind-.105*hit-.2*slip)*upright-.23*fall;
  chest.y=.045;
  chest.pitch=(.14+.027*sway+.09*brace-.58*slip-.41*hit+wind*.1+
    (kick?-.37:hook?.04:.23)*reach-.19*victory)*upright+.28*fold;
  chest.roll=(.105*wind*armSide-.14*twist-.11*hit+.16*slip)*upright;
  chest.yaw=(twist*.73+.27*direction+.1*step)*upright;
  head.pitch=-chest.pitch*.76+.046*brace-.15*hit+.06*slip+.19*fold;
  // Open the face slightly towards the side camera. Recoil briefly
  // turns the cheek towards it before the fighter refocuses.
  head.yaw=-chest.yaw-hips.yaw-(.34+.29*hit)*direction*upright;
  head.roll=-chest.roll*.6+.1*hit;
  const grip=s.grip,release=timeSinceBreak(s);
  const holdWeight=grip?smooth(grip.age/.32):release;
  const pullBack=grip?smooth((grip.age-.28)/.21):release;
  if(holdWeight){
    hips.y-=holdWeight*(hero?.117:.046);
    hips.yaw=mix(hips.yaw,hero?.052:-.075,holdWeight);
    chest.pitch=mix(chest.pitch,hero?.129-.21*pullBack:.182+.136*pullBack,holdWeight);
    chest.yaw=mix(chest.yaw,hero?-.092:.092,holdWeight);
    head.pitch=mix(head.pitch,hero?.096:-.18,holdWeight);
    head.yaw+=holdWeight*.28*direction;
    if(!grip&&hero)chest.yaw+=.52*sin(PI*release);
  }
  for(const side of [-1,1]) {
    const arm=b['arm'+side],elbow=b['elbow'+side];
    const thigh=b['thigh'+side],shin=b['shin'+side],foot=b['foot'+side];
    const front=side===-direction,active=side===armSide;
    const extend=!kick&&active?reach:0, pull=!kick&&active?wind:0;
    const raise=front?victory:0;
    // Half-turned guarding stance. Load behind the shoulder, then extend
    // the elbow just before contact. The other fist stays near the chin.
    const guard=-.54-(front?.19:0)-.28*brace-.05*sway;
    arm.pitch=mix(guard+.54*pull+.15*slip+.39*hit+(kick?.55*reach:0),
      (hook?-1.39:-1.58)-chest.pitch,extend)*upright-.49*fold-2.23*raise;
    arm.roll=side*((.14+.31*pull+.15*hit+.22*kick*reach)*upright+.35*fall+.34*fold);
    arm.yaw=-side*(.12+.19*extend+.12*brace);
    elbow.pitch=mix(-1.61-.13*brace-.22*pull+.42*hit,hook?-.89:-.08,extend)*upright
      -.33*fold+1.24*raise;
    elbow.roll=-side*.18*(1-extend)*upright;
    const coil=kick&&active?wind:0,thrust=kick&&active?reach:0;
    const flex=(.38*wind+.36*hit+.72*slip+.19*brace);
    const gait=step*side;
    thigh.pitch=mix((front?-.58:-.035)-.48*flex+.43*gait+.04*victory-1.06*coil,
      a.move==='sweep'?-2.21:-1.96,thrust)*upright-.68*fold;
    thigh.roll=side*((.17+.12*slip+.19*thrust)*upright+.13*fall);
    shin.pitch=mix((front?.52:.56)+flex+.26*Math.max(0,-gait)+.91*coil,
      .2,thrust)*upright+1.02*fold;
    foot.pitch=-(thigh.pitch+shin.pitch)*(.91-.84*thrust);
    if(holdWeight){
      // Both fighters' near hands meet on the same side of the stage.
      // Plant the feet before transferring weight into the counter.
      const bend=hero?.29:.17;
      thigh.pitch-=bend*holdWeight;
      shin.pitch+=2*bend*holdWeight;
      foot.pitch-=bend*holdWeight;
      if(front||hero){
        const tension=hero?1:-1;
        const pitch=front?-1.59-chest.pitch+.17*tension*pullBack:-1.395-chest.pitch;
        arm.pitch=mix(arm.pitch,pitch,holdWeight);
        arm.roll=mix(arm.roll,front?side*.08:-.84,holdWeight);
        arm.yaw=mix(arm.yaw,front?side*.042:-.61,holdWeight);
        elbow.pitch=mix(elbow.pitch,front?-.098:-.56,holdWeight);
        elbow.roll=mix(elbow.roll,front?0:-.53,holdWeight);
      }
    }
  }
}

function timeSinceBreak(s){
  return s.breakAt==null?0:1-smooth((s.time-s.breakAt)/.36);
}

function participant(base,still,graphic=false) {
  const actor={...base,emotion:'neutral',pose:'duel',gameGear:'none',speed:0,
    counter:null,performance:null,cueProp:null,supply:null,tilt:0,bank:0};
  const canBruise=(base.kind==='player'||base.adult===true)&&base.kind!=='child'&&!base.protected;
  let fighter,match;
  actor.duelPose=joints=>strikePose(joints,fighter,match,still);
  return (a,b,s,y)=>{
    fighter=a;match=s;
    // Keep the hit mark on this local rig. A block costs no HP and
    // should never add a bruise or create a patient in the street.
    const wound=graphic&&a===s.rival&&a.hp<a.max;
    actor.injury=wound?(s.finisher?'arm+':s.breakAt!=null?'shoulder+':'chest+'):
      base.injury||(canBruise&&a.hp<a.max?'bruise':undefined);
    actor.losses=wound&&s.finisher?8:0;
    actor.x=a.x;actor.y=y;actor.z=a.z;
    actor.heading=a.move&&a.move!=='dodge'?Math.atan2(a.dx,a.dz):Math.atan2(b.x-a.x,b.z-a.z);
    return actor;
  };
}

export function createDuelScene({pc,app,canvas,profile,world},challenge,still){
  const {kind,opponent}=challenge;
  const graphic=!still&&kind==='police'&&!!profile&&detailedImpact(profile,opponent);
  const site=world && kind!=='prison' && duelSite(profile,opponent,world.ambient);
  const hero=participant(profile?playerFigure(profile):{id:'hero',kind:'player',variant:0},still);
  const rival=participant(opponent || world?.people.find(a=>a.id==='cell-dario') ||
    {id:'cell-dario',kind:'person',variant:4},still,graphic);
  const root=new pc.Entity('Westkai · Duell',app);
  app.root.addChild(root);
  const mat=new pc.StandardMaterial();
  mat.vertexColorGamma=true;mat.diffuse=new pc.Color(0,0,0);mat.emissive=new pc.Color(1,1,1);
  mat.emissiveVertexColor=true;mat.useLighting=false;mat.useSkybox=false;mat.useTonemap=false;
  mat.useFog=false;mat.cull=pc.CULLFACE_NONE;mat.update();
  let cast,release;
  function dispose(){
    cast?.destroy();
    root.destroy();
    mat.destroy();
    release?.();
  }
  try{
    const camera=new pc.Entity('Kamera',app);
    root.addChild(camera);
    camera.addComponent('camera',{clearColor:site?world.camera.camera.clearColor:new pc.Color(.19,.19,.31),
      nearClip:.1,farClip:site?370:111,fov:36});
    if(site) {
      release=world.stageDuel(site,opponent.id);
      root.setPosition(site.x,0,site.z);
      root.setLocalEulerAngles(0,site.yaw*180/PI,0);
    }else stage(kind).render(pc,app,root,'Schauplatz',mat);
    cast=createCast(pc,app,root,mat,Geometry);
    const batch=new VoxelBatch(pc,app,root,mat,'Duell',80);
    let flash;
    function draw(s){
      const {hero:a,rival:b,time}=s;
      const ay=site?stagePoint(site,a.x,a.z).y:0,by=site?stagePoint(site,b.x,b.z).y:0;
      const middle=(ay+by)/2;
      cast.update([hero(a,b,s,ay),rival(b,a,s,by)],time,{x:0,y:2,z:5});
      for(const f of [a,b]){
        if(!f.hp)continue;
        const y=(f===a?ay:by)+.028;
        const color=f===a?mint:red;
        for(let i=0;i<6;i++){
          const k=.4+i*.39;
          batch.beam(f.x+.55*cos(k),y,f.z+.405*sin(k),f.x+.55*cos(k+.39),y,f.z+.405*sin(k+.39),.03,color);
        }
      }
      for(const e of s.events){
        if(!['hit','block','parry'].includes(e.type))continue;
        const target=e.type==='parry'?a:e.hero?b:a;
        flash={time,x:target.x+(target===a?.265:-.265),z:target.z+.31,
          y:(target===a?ay:by)+(['kick','sweep','grip'].includes(e.move)?1.09:1.45),
          blood:graphic&&target===b&&e.type==='hit',color:e.type==='hit'?amber:mint,strong:e.damage>=16};
      }
      if(flash&&time<flash.time)flash=null;
      const phase=flash?(time-flash.time)/.26:1;
      if(!still&&flash&&phase<1&&phase>=0){
        for(let i=0;i<12;i++){
          const r=i*PI/6+.21,k=(.18+.47*phase)*(1+.26*sin(i*31)),l=k+(.13+.16*(i%2))*(1-phase);
          const {x,y,z,color}=flash;
          batch.beam(x+cos(r)*k,y+sin(r)*k,z,x+cos(r)*l,y+sin(r)*l,z,.036*(1-phase),i%2?color:cream);
        }
      }
      if(flash?.blood&&phase>=0&&phase<3.42){
        const t=phase*.26;
        for(let i=0;i<15;i++){
          const sign=i%2?1:-1;
          const x=flash.x+sign*t*(.51+.19*(i%5)),z=flash.z+t*sin(i*2.4);
          const h=flash.y+t*(.25+.63*(i%4)-6.8*t);
          if(h<by+.02)continue;
          const w=.03+(i%3)*.017;
          batch.box(x,h,z,w,w*1.38,w,i%3?0x9e1735:0xe4324b);
        }
      }
      if(graphic&&s.finisher){
        const t=Math.min(s.fall,.81);
        const x=b.x-.382-.48*t,z=b.z+.312+.51*t;
        const y=by+.092+Math.max(0,1.06+t*(2.38-5.9*t));
        const u=smooth(t/.72);
        batch.beam(x,y,z,x-.28+.22*u,y+.124*(1-u),z+.35*u,.141,0x384d79);
        batch.box(x,y,z,.15,.13,.157,0x871634);
        for(let i=0;i<7;i++){
          const r=smooth((s.fall-.24)/.6)*(.139+.073*(i%3));
          if(r>0)batch.box(b.x+r*sin(i*3.7),by+.016,b.z+.19+r*cos(i*3.7),r,.015,r*.83,i%2?0xa31834:0x74112b);
        }
      }
      if(!site&&kind==='police'&&!still)batch.box(.1+.32*Math.sign(sin(time*9)),1.58,-2.832,.48,.078,.04,cream);
      if(!still && a.move==='dodge'){
        const f=unit(a.age/a.duration), arc=sin(f*PI);
        for(let i=0;i<6;i++){
          const x=a.x-.21+.023*i,y=ay+1.15+i*.088,z=a.z-.21;
          batch.beam(x,y,z,x+(.32+.047*i)*arc,y+.31*arc,z,.019*arc,i%2?cream:mint);
        }
      }
      batch.send();
      const aspect=canvas.width/Math.max(1,canvas.height);
      const end=smooth(s.fall/.57);
      const height=Math.max(3.86+Math.abs(by-ay),(b.x-a.x+2.35+end*.61)/aspect+Math.abs(b.z-a.z)*.33);
      const focusWeight=still?0:duelFocus(s);
      const holdPush=still?0:s.grip?smooth(s.grip.age/.51):timeSinceBreak(s);
      const zoom=still||aspect<1.2?0:end*.28+focusWeight*.32+holdPush*.73;
      const shake=!still&&flash?.strong&&phase<.54&&phase>=0?.054*(1-phase)*cos(phase*28):0;
      const cx=(a.x+b.x)/2+end*(a.hp?.377:-.377),cz=(a.z+b.z)/2;
      const focus=Math.max(-.17,Math.min(.17,(b.z-a.z)*.14-.105*focusWeight));
      if(site){
        const distance=site.eye-zoom;
        const target=stagePoint(site,cx,cz);
        const sight=middle+Math.min(site.ceiling,1.76)+shake;
        const x=cx*.72+shake-focus*distance,z=cz*.7+distance;
        camera.camera.fov=Math.atan(height/(2*(z-cz+zoom)))*360/PI;
        camera.setLocalPosition(x,sight,z);
        camera.lookAt(target.x,middle+.974,target.z);
      }else{
        camera.setPosition(cx+shake-focus*height*1.52,1.65+shake,cz+height*1.52-zoom);
        camera.lookAt(cx,.974,cz);
      }
    }
    return {draw,destroy:dispose,place:site?.name,
      streetPosition:fighter=>site?stagePoint(site,fighter.x,fighter.z):null};
  }catch(error){dispose();throw error;}
}
