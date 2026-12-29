// Close-up voxel fighters and three Westkai arenas. Stage and all moving
// geometry each use one draw call, sharing the city's graphics device.
import {Geometry} from './world.mjs';
import {VoxelBatch} from './operation-cast.mjs';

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

const outfits={
  hero:[0x2e3855,0x252840,0x4cb4b0,0xcb7654,0x903d38,0x2d1e2c],
  street:[0x97434e,0x292237,0xffaf3b,0xf0a26d,0xb05643,0x532634],
  police:[0x406096,0x232541,0x76d7ee,0xc9815e,0x8f473c,0x231d2c],
  prison:[0xdd5937,0x993447,0xffd091,0xa95740,0x693142,0x2a1a28]
};
function fighter(batch,a,b,s,kind,still){
  const hero=a===s.hero,sign=hero?1:-1;
  const [coat,pants,trim,skin,shade,hair]=outfits[kind];
  const scale=kind==='prison'?1.09:kind==='street'?1.04:1;
  const fall=a.hp?0:smooth(s.fall/.54),win=a.hp&&s.outcome?smooth((s.fall-.17)/.53):0;
  const t=s.time,attack=a.move&&a.move!=='dodge';
  const p=attack?unit(a.age/a.wind):0;
  const hold=1-smooth((a.age-a.wind-.045+s.fall)/.22);
  const wind=sin(PI*unit(p/.97))**.75,extend=smooth((p-.6)/.4)*hold;
  const kick=a.move==='kick'||a.move==='sweep',hook=a.move==='hook';
  const guard=a.guard?1:0,dodge=a.move==='dodge'?sin(PI*a.age/a.duration):0;
  const stun=unit(a.stagger*4.8),step=a.walking*sin(a.stride);
  const distance=Math.hypot(b.x-a.x,b.z-a.z)/scale;
  const angle=attack?Math.atan2(a.dz,a.dx*sign):Math.atan2(b.z-a.z,(b.x-a.x)*sign);
  const sweep=a.move==='sweep';
  // The roundhouse loads on the far hip, then crosses the centre line.
  const twist=sweep?wind*1.22-.28*extend:hook?-.37*wind:0;
  const yaw=angle*.94+.075+twist,tx=cos(yaw)*sign,tz=sin(yaw);
  const lean=fall*1.48+(.19*stun+.27*dodge+.11*wind+(kick?.31:-.22)*extend-.09-.05*guard)*(1-fall);
  const lift=(still?0:.019*sin(t*5+sign))+.042*Math.abs(step);
  const hips=mix(.91+lift-.085*guard-.13*stun-.19*dodge-.075*wind,.2,fall);
  const transfer=extend*.135-.16*wind;
  const cx=a.x+tx*(transfer-.29*fall),cz=a.z+tz*(transfer-.29*fall);
  const point=(x,y,z)=>[cx+(x*tx-z*tz*sign)*scale,(hips+y)*scale,cz+(x*tz+z*tx*sign)*scale];
  const box=(x,y,z,w,h,d,c,r=0)=>{
    const u=cos(r),v=sin(r);
    batch.box(...point(x,y,z),w*scale,h*scale,d*scale,c,[tx*u,v,tz*u,-tx*v,u,-tz*v,-tz*sign,0,tx*sign]);
  };
  const beam=(u,v,w,c)=>batch.beam(...point(...u),...point(...v),w*scale,c);
  const torso=(x,y,z)=>[x*cos(lean)-y*sin(lean),x*sin(lean)+y*cos(lean),z];
  const part=(x,y,z,...args)=>box(...torso(x,y,z),...args,lean);
  // Ground contact shadows and each side's corner colour.
  for(let i=-3;i<=3;i++)batch.box(a.x,.013,a.z+i*.093,(1.19+fall*.92)*Math.sqrt(1-i*i/13),.009,.095,0x2d2440);
  if(!fall)batch.box(a.x,.022,a.z+.21,.45,.012,.047,hero?mint:red);
  // Jacket, collar, shoulder panels and side zip.
  part(0,.02,0,.37,.21,.49,pants);
  part(0,.32,0,.42,.55,.54,coat);
  part(0,.52,0,.39,.24,.61,coat);
  part(.217,.32,0,.028,.52,.08,trim);
  part(.01,.1,0,.435,.074,.55,black);
  part(0,.63,0,.42,.113,.5,black);
  part(-.18,.54,0,.23,.22,.55,coat);
  if(hero){
    part(-.269,.36,0,.176,.46,.51,0x255063);
    part(-.278,.42,0,.177,.04,.515,trim);
  }
  // The eyes and cap brim stay readable in profile and three-quarter views.
  part(.025,.825,0,.43,.416,.445,skin);
  part(-.128,.84,0,.19,.455,.46,hair);
  part(.24,.8,0,.086,.077,.163,skin);
  part(.237,.725,0,.037,.031,.145,hair);
  part(.047,.663,0,.38,.078,.445,shade);
  for(const side of [-1,1]){
    part(-.031,.81,.234*side,.096,.12,.047,shade);
    part(.205,.863,.166*side,.09,.056,.133,cream);
    part(.225,.86,.176*side,.058,.06,.07,black);
    part(.2,.908,.159*side,.11,.038,.159,hair);
    if(hero){
      part(-.064,.87,side*.239,.065,.29,.052,ink);
      part(-.063,.814,side*.257,.19,.203,.094,black);
      part(-.063,.814,side*.307,.126,.132,.033,amber);
      part(-.063,.814,side*.329,.088,.093,.021,0x723843);
    }
  }
  if(hero||kind==='police'){
    part(.027,1.007,0,.505,.123,.51,hero?red:0x28395b);
    part(.047,1.088,0,.398,.065,.442,hero?0xd73345:coat);
    part(.257,.954,0,.381,.049,.49,hero?0xc92c41:ink);
    part(.289,1.018,0,.023,.072,.106,hero?cream:amber);
  }else{
    part(-.007,1.044,0,.47,.103,.486,hair);
    part(.01,1.112,0,.371,.091,kind==='prison'?.135:.389,kind==='prison'?ink:hair);
    part(.113,.683,0,.307,.113,.459,hair);
    part(.032,.74,0,.115,.112,.457,hair);
  }
  for(const side of [-1,1]){
    const active=side===(a.move==='cross'||a.move==='sweep'?-1:1);
    const strike=active&&!kick?extend:0,load=active&&!kick?wind:0;
    const raise=side===1?win:0;
    const shoulder=torso(.02,.535,.324*side);
    const reach=Math.min(1.01,Math.max(.41,distance-.585));
    const fist=torso(mix(.362+.086*side,reach,strike)-.464*load-.23*raise-.13*guard-.31*fall,
      .552+.092*side+.21*guard+(hook?.34:.16)*strike+(hook?-.28*load:0)+raise*.72-.25*stun-.51*fall,
      side*(.275-.19*strike+.132*load-.064*guard+.265*fall));
    const elbow=torso(.064+reach*.46*strike-.348*load,.241+.36*strike+.19*load+.577*raise,
      side*(.358+.199*load-.18*strike+.099*fall));
    beam(shoulder,elbow,.188,kind==='prison'?skin:coat);
    beam(shoulder,shoulder.map((x,i)=>mix(x,elbow[i],.46)),.2,coat);
    beam(elbow,fist,.145,kind==='police'?coat:skin);
    beam(elbow,elbow.map((x,i)=>mix(x,fist[i],.36)),.163,hero?coat:trim);
    box(...fist,.205,.184,.177,hero?ink:shade,lean);
    box(fist[0]+.027,fist[1]+.027,fist[2],.171,.148,.193,hero?trim:skin,lean);
    // Feet stay planted during a strike. The leading knee chambers first.
    const thrust=active&&kick?extend:0,coil=active&&kick?wind:0;
    const hip=[0,0,.133*side];
    const fullKick=Math.min(1.42,distance-.375);
    const planted=side*(Math.min(.297,distance*.23)+step*.27)-transfer;
    const foot=[mix(planted,fullKick,thrust)+coil*.158+fall*.86,
      .106-hips+Math.max(0,step*side)*.199+thrust*(sweep?1.38:1.05)+coil*.38+fall*.07,
      side*(.185-.14*thrust)+(sweep?.34*thrust:0)];
    const knee=[mix(.168+side*(.102+step*.151),fullKick*.6,thrust)+.279*coil+fall*.31,
      (-hips+.11)*.48+.65*thrust+.54*coil+fall*(.11+.16*side),side*.162];
    beam(hip,knee,.22,pants);beam(knee,foot,.188,pants);
    box(...knee,.212,.195,.202,pants);
    const tip=thrust*.8+fall*.92;
    box(foot[0]+.043,foot[1],foot[2],.324,.18,.204,ink,tip);
    box(foot[0]+.043+sin(tip)*.08,foot[1]-.072*cos(tip),foot[2],.343,.056,.211,cream,tip);
    box(foot[0]+.065,foot[1]+.032,foot[2],.079,.047,.211,trim,tip);
    if(!still&&active&&extend>.32&&(sweep||hook)){
      const end=hook?fist:foot;
      for(let i=1;i<=5;i++){
        const t=i/6;
        box(end[0]-.38*t*t,end[1]-.51*t,end[2]+.08,.082-t*.038,.041,.048,i<3?cream:amber);
      }
    }
  }
}

export function createDuelScene({pc,app,canvas},kind,still){
  const root=new pc.Entity('Westkai · Duell',app);
  app.root.addChild(root);
  const mat=new pc.StandardMaterial();
  mat.vertexColorGamma=true;mat.diffuse=new pc.Color(0,0,0);mat.emissive=new pc.Color(1,1,1);
  mat.emissiveVertexColor=true;mat.useLighting=false;mat.useSkybox=false;mat.useTonemap=false;
  mat.useFog=false;mat.cull=pc.CULLFACE_NONE;mat.update();
  try{
    const camera=new pc.Entity('Kamera',app);
    root.addChild(camera);
    camera.addComponent('camera',{clearColor:new pc.Color(.19,.19,.31),nearClip:.06,farClip:111,fov:36});
    stage(kind).render(pc,app,root,'Schauplatz',mat);
    const batch=new VoxelBatch(pc,app,root,mat,'Duell',320);
    let flash;
    function draw(s){
      const {hero:a,rival:b,time}=s;
      fighter(batch,a,b,s,'hero',still);fighter(batch,b,a,s,kind,still);
      for(const e of s.events){
        if(!['hit','block','parry'].includes(e.type))continue;
        const target=e.type==='parry'?a:e.hero?b:a;
        flash={time,x:target.x+(target===a?.265:-.265),z:target.z+.31,
          y:e.move==='kick'?1.18:1.56,
          color:e.type==='hit'?amber:mint,strong:e.damage>=16};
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
      if(kind==='police'&&!still)batch.box(.1+.32*Math.sign(sin(time*9)),1.58,-2.832,.48,.078,.04,cream);
      batch.send();
      const aspect=canvas.width/Math.max(1,canvas.height);
      const end=smooth(s.fall/.57);
      const height=Math.max(4.08,(b.x-a.x+2.52+end*.61)/aspect+Math.abs(b.z-a.z)*.33);
      const zoom=still||aspect<1.2?0:end*.28;
      const shake=!still&&flash?.strong&&phase<.54&&phase>=0?.054*(1-phase)*cos(phase*28):0;
      const cx=(a.x+b.x)/2+end*(a.hp?.377:-.377),cz=(a.z+b.z)/2;
      const focus=Math.max(-.24,Math.min(.24,(b.z-a.z)*.14));
      const distance=height*1.52-zoom;
      camera.setPosition(cx+shake-focus*distance,1.65+shake,cz+distance);
      camera.lookAt(cx,1.01,cz);
    }
    return {draw,destroy(){root.destroy();mat.destroy();}};
  }catch(error){root.destroy();mat.destroy();throw error;}
}
