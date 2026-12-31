// Vertex-coloured actors and effects. One fixed index buffer per batch,
// one draw call for the squad, independent of the number of active actors.
import {createCast} from './cast-art.mjs';
import {createHands} from './first-person.mjs';
import {Geometry} from './world.mjs';
import {aimSlope,entrancePose,spinProgress} from './operations.mjs';
import {counterPose} from './operation-reflex.mjs';

const {cos,sin,PI}=Math;
const unit=v=>Math.min(1,Math.max(0,v));
const axis=[1,0,0,0,1,0,0,0,1];
const faces=[0,1,3,2,4,5,7,6,0,4,6,2,1,5,7,3,2,3,7,6,0,1,5,4];
const shade=[.72,1,.89,.76,1.09,.47];
function orientation(yaw,pitch=0,roll=0){
  const u=sin(yaw),v=cos(yaw),a=sin(pitch),b=cos(pitch),s=sin(roll),c=cos(roll);
  return [v*c+u*a*s,b*s,-u*c+v*a*s, u*a*c-v*s,b*c,u*s+v*a*c, u*b,-a,v*b];
}
function joint(p,x,y,z,yaw=0,pitch=0,roll=0){
  const m=p.m;
  const at={x:p.x+m[0]*x+m[3]*y+m[6]*z,y:p.y+m[1]*x+m[4]*y+m[7]*z,z:p.z+m[2]*x+m[5]*y+m[8]*z,m};
  if(yaw||pitch||roll){
    const q=orientation(yaw,pitch,roll),out=[];
    for(let i=0;i<9;i+=3)for(let n=0;n<3;n++)out.push(m[n]*q[i]+m[n+3]*q[i+1]+m[n+6]*q[i+2]);
    at.m=out;
  }
  return at;
}
export class VoxelBatch{
  constructor(pc,app,root,material,name,limit){
    this.limit=limit;
    this.pos=new Float32Array(limit*72);
    this.col=new Uint8ClampedArray(limit*96);
    this.col.fill(255);
    this.points=new Float32Array(24);
    const index=new Uint16Array(limit*36);
    for(let i=0,j=0;i<limit*24;i+=4,j+=6){
      index[j]=i;index[j+1]=i+1;index[j+2]=i+2;
      index[j+3]=i;index[j+4]=i+2;index[j+5]=i+3;
    }
    const mesh=this.mesh=new pc.Mesh(app.graphicsDevice);
    mesh.clear(true,false,limit*24,limit*36);
    mesh.setIndices(index);
    mesh.setPositions(this.pos,3,24);
    mesh.setColors32(this.col,24);
    mesh.update();
    mesh.primitive[0].count=0;
    this.count=0;this.previous=0;this.high=0;this.overflow=0;
    const entity=this.entity=new pc.Entity(name,app);
    entity.enabled=false;
    entity.addComponent('render',{meshInstances:[new pc.MeshInstance(mesh,material,entity)],
      castShadows:false,receiveShadows:false});
    root.addChild(entity);
  }
  send(){
    const {mesh,pos,col,count,entity}=this;
    // Allocate once at the maximum capacity. Restrict CPU stream writes,
    // bounds and indexed draws to the active prefix, even after a crowd
    // disappears. Stale vertices past the last index are never submitted.
    if(count){
      mesh.setPositions(pos,3,count*24);
      mesh.setColors32(col,count*24);
      mesh.update();
    }
    mesh.primitive[0].count=count*36;
    if(entity.enabled!==!!count)entity.enabled=!!count;
    this.previous=count;this.high=Math.max(count,this.high);this.count=0;
  }
  // Batch shapes use the centre of the box. Rotation is around the centre.
  box(x,y,z,w,h,d,color,m=axis){
    if(this.count>=this.limit){this.overflow++;return;}
    const n=this.count++,a=this.points,p=this.pos,c=this.col;
    for(let k=0;k<8;k++){
      const xx=(k&1?.5:-.5)*w,yy=(k&2?.5:-.5)*h,zz=(k&4?.5:-.5)*d;
      a[k*3]=x+m[0]*xx+m[3]*yy+m[6]*zz;
      a[k*3+1]=y+m[1]*xx+m[4]*yy+m[7]*zz;
      a[k*3+2]=z+m[2]*xx+m[5]*yy+m[8]*zz;
    }
    let t=n*72,l=n*96;
    const red=color>>16,green=color>>8&255,blue=color&255;
    for(let j=0;j<24;j++){
      const i=faces[j]*3,b=shade[j>>2];
      p[t++]=a[i];p[t++]=a[i+1];p[t++]=a[i+2];
      c[l]=red*b;c[l+1]=green*b;c[l+2]=blue*b;l+=4;
    }
  }
  part(p,x,y,z,w,h,d,color){
    const m=p.m;
    this.box(p.x+x*m[0]+y*m[3]+z*m[6],p.y+x*m[1]+y*m[4]+z*m[7],p.z+x*m[2]+y*m[5]+z*m[8],w,h,d,color,m);
  }
  beam(x,y,z,xx,yy,zz,w,color){
    const dx=xx-x,dy=yy-y,dz=zz-z;
    const h=Math.hypot(dx,dz);
    this.box((x+xx)*.5,(y+yy)*.5,(z+zz)*.5,w,w,Math.hypot(dy,h),color,
      orientation(Math.atan2(dx,dz),Math.atan2(-dy,h)));
  }
}

const looks={
  patrol:[0x3f6697,0x263552,0x21354e,0x79e7ff,0x5489b8],
  shield:[0x393f5c,0x192139,0x20263b,0xffb433,0x8a94ae],
  agent:[0x302842,0x1c162e,0x302842,0xee4263,0x544367],
  heavy:[0x73424c,0x312439,0x462733,0xff7039,0xab6a59],
  chief:[0xf2dec3,0x341d36,0x5d273d,0xff3b4e,0xe1ae71],
  director:[0x253552,0x18223b,0x32425d,0xb72b4d,0xffbe57]
};
const clothes=e=>e.commander==='Roth'?looks.director:looks[e.role];
const shades=[
  [0xe69667,0xb4604c,0x633542],[0xc67d56,0x965142,0x3f2832],
  [0xf3bb84,0xce735b,0x823f44],[0x96594c,0x733937,0x401e2d],
  [0xd79267,0x9f5242,0x452b3b],[0xf5b492,0xc97461,0x783c48]
];
const black=0x151629;
function face(b,p,e,detail){
  const [shirt,,vest,neon,edge]=clothes(e);
  const [skin,low,lip]=shades[e.id%shades.length];
  const suit=e.role==='agent'||e.role==='chief';
  const riot=e.role==='shield'||e.role==='heavy';
  const silver=e.commander==='Voss',hair=silver?0xdfe4e8:e.id%4===1?0x663b35:0x302536;
  b.part(p,0,.014,0,.447,.423,.413,skin);
  b.part(p,0,.138,-.037,.487,.251,.454,suit?hair:vest);
  if(detail<=0){
    b.part(p,0,.046,.213,.436,.086,.032,suit?black:lip);
    return;
  }
  for(const side of [-1,1]){
    b.part(p,.232*side,-.032,.009,.063,.144,.11,low);
    b.part(p,.214*side,.074,.089,.055,.112,.217,suit?hair:vest);
    b.part(p,.105*side,.007,.209,.114,.066,.019,0xfff3cf);
    b.part(p,.091*side,.004,.223,.054,.063,.017,black);
    // Lower the inside ends of the brows into a permanent scowl.
    b.part(p,.078*side,.049,.228,.099,.031,.024,black);
    b.part(p,.141*side,.071,.224,.069,.04,.024,black);
    b.part(p,.166*side,-.069,.209,.081,.04,.024,low);
  }
  b.part(p,0,-.046,.225,.061,.068,.049,low);
  b.part(p,0,-.113,.213,.132,.022,.019,lip);
  b.part(p,.075,-.131,.214,.063,.022,.021,lip);
  if(suit){
    b.part(p,0,.22,.163,.432,.096,.109,hair);
    b.part(p,.046,.281,.025,.359,.059,.287,hair);
    b.part(p,-.162,.166,.208,.09,.073,.057,hair);
    b.part(p,.227,-.092,.088,.039,.085,.08,0xe4dabe);
    if(e.commander==='Roth'){
      b.part(p,0,.283,.003,.589,.136,.548,shirt);
      b.part(p,0,.214,.012,.517,.069,.489,black);
      b.part(p,0,.163,.23,.52,.049,.282,black);
      b.part(p,0,.232,.289,.137,.127,.044,edge);
      b.part(p,0,.232,.315,.058,.055,.013,neon);
      b.part(p,.121,.015,.252,.157,.129,.039,black);
      b.part(p,.128,.008,.276,.104,.024,.018,0xff463c);
      b.part(p,.193,.099,.218,.044,.097,.031,black);
      b.part(p,0,-.093,.23,.217,.033,.036,hair);
      b.part(p,0,-.177,.103,.375,.087,.215,hair);
      b.part(p,-.106,-.164,.217,.036,.074,.032,0x9f3027);
    }else if(silver){
      b.part(p,-.15,-.019,.227,.031,.14,.021,0xa73643);
      b.part(p,-.127,-.103,.22,.025,.045,.019,0x873240);
      b.part(p,0,-.191,.105,.336,.044,.202,hair);
      b.part(p,.072,-.119,.229,.036,.023,.012,0xffcc66);
    }else{
      for(const s of [-1,1]){
        b.part(p,.112*s,.003,.241,.18,.085,.033,black);
        b.part(p,.118*s,.016,.262,.104,.018,.011,0x737398);
      }
      b.part(p,0,.013,.242,.058,.026,.02,black);
    }
  }else if(riot){
    b.part(p,0,.232,-.019,.522,.119,.502,shirt);
    b.part(p,0,.16,.168,.536,.088,.218,edge);
    b.part(p,0,.104,.241,.506,.048,.051,black);
    b.part(p,0,-.149,.129,.474,.139,.255,black);
    b.part(p,0,-.122,.27,.22,.095,.066,vest);
    for(let i=-1;i<=1;i++)b.part(p,i*.058,-.122,.31,.019,.07,.02,edge);
    for(const s of [-1,1])b.part(p,s*.254,.055,0,.078,.205,.166,shirt);
    b.part(p,0,.188,.284,.131,.044,.025,neon);
  }else{
    b.part(p,0,.246,-.034,.52,.105,.497,shirt);
    b.part(p,0,.134,.208,.48,.051,.239,black);
    b.part(p,0,.189,.22,.088,.09,.024,0xffcc6b);
    b.part(p,-.25,-.02,.072,.081,.175,.143,black);
    b.part(p,-.207,-.096,.168,.041,.024,.189,black);
    if(e.id%3===0)b.part(p,0,-.089,.225,.224,.045,.026,hair);
    if(e.id%3===1)b.part(p,0,-.18,.116,.393,.067,.21,hair);
  }
}
function opponent(b,e,r,time,level,entry){
  const [shirt,pants,vest,accent,trim]=clothes(e),skin=shades[e.id%shades.length][0];
  const suit=e.role==='agent'||e.role==='chief',heavy=e.role==='heavy'||e.role==='chief';
  const passed=e.downAt==null?-1:time-e.downAt;
  const fall=passed<0?0:unit(passed/.69),die=fall*fall*(3-2*fall);
  const twist=sin(PI*die),hit=sin(PI*unit((time-e.hitAt)/.32));
  const evade=unit((time-e.rollAt)/.5);
  const rolling=sin(PI*evade);
  const brace=e.aim?unit((time-e.aim.start)*5):0;
  const step=e.step,pace=e.stride;
  const stride=sin(step)*pace,stepY=Math.abs(cos(step))*.046*pace;
  const recoil=sin(PI*unit((time-e.shotAt)/.18));
  const ready=e.active||entry;
  const stance=ready?.047*brace:0;
  const shadow=passed>6?.02:.8;
  const root={x:e.x,y:e.y+.863+stepY-stance-.19*hit-.36*rolling+.255*twist*e.fallForce-.647*die,
    z:e.z,m:orientation(e.heading+.21*hit*(e.hitSide||1)+die*.21*e.fallSide,-die*1.57-.22*hit,
      -evade*PI*2*e.side+die*.18*e.fallSide)};
  if(passed>=0){
    root.x+=sin(e.fall)*(.92*die*e.fallForce);
    root.z+=cos(e.fall)*(.92*die*e.fallForce);
  }
  b.box(root.x,.019,root.z,shadow+.46*die,.009,.51+die*.73,0x25223a);
  const torso=joint(root,0,0,0,.1*stride,(e.rope?-.28:.1*pace+.09*brace)-.06*recoil,.128*hit*e.hitSide||0);
  const width=heavy?.633:.537;
  b.part(torso,0,.317,0,width,.597,.36,shirt);
  b.part(torso,0,.273,.028,width+.027,.392,.393,vest);
  b.part(torso,0,.044,0,width+.021,.097,.408,black);
  b.part(torso,0,.653,0,.234,.155,.242,skin);
  if(level){
    b.part(torso,0,.052,.212,.134,.061,.034,0xd4be88);
    if(suit){
      b.part(torso,0,.483,.208,.208,.227,.05,0xfff4d9);
      b.part(torso,0,.375,.232,.073,.278,.038,accent);
      b.part(torso,.184,.443,.226,.083,.036,.045,trim);
      for(const side of [-1,1]){
        const lapel=joint(torso,side*.141,.46,.199,0,0,-side*.29);
        b.part(lapel,0,0,0,.091,.322,.054,trim);
      }
      if(e.commander==='Roth'){
        for(const side of [-1,1])b.part(torso,.291*side,.621,.021,.174,.052,.324,trim);
        for(let k=0;k<3;k++){
          b.part(torso,.135+.061*k,.38,.237,.05,.076,.033,k===1?0x4ac2f0:accent);
          b.part(torso,.135+.061*k,.323,.237,.046,.054,.033,trim);
        }
      }
    }else{
      for(let i=-1;i<=1;i++)b.part(torso,i*.157,.24,.24,.12,.162,.094,pants);
      b.part(torso,0,.453,.22,.342,.097,.046,black);
      b.part(torso,0,.453,.248,.278,.036,.019,accent);
      b.part(torso,0,.33,-.217,.415,.453,.157,pants);
      b.part(torso,-.162,.628,-.242,.039,.257,.039,black);
      b.part(torso,-.162,.76,-.242,.041,.045,.046,accent);
    }
  }else b.part(torso,0,.436,.237,.285,.062,.045,accent);
  const head=joint(torso,0,.88,0,.072*sin(time*1.33+e.id)-.065*stride,-.11*brace-.3*hit,.133*twist);
  face(b,head,e,level);
  for(const side of [-1,1]){
    const k=side*stride;
    const lifted=e.rope?.72*(side>0?1:.5):0;
    const thigh=joint(root,side*.149,-.026,.007,0,-k*.63-lifted-.34*rolling,.07*side+side*.21*die);
    b.part(thigh,0,-.167,0,.222,.377,.269,pants);
    const shin=joint(thigh,0,-.34,0,0,.7*Math.max(0,-k)+lifted+.19*brace+.18*rolling);
    if(e.missing==='boot'&&side===e.missingSide){
      b.part(shin,0,-.012,0,.18,.06,.21,0x8f183b);
    }else{
      b.part(shin,0,-.195,0,.206,.401,.24,pants);
      b.part(shin,0,-.389,.046,.241,.155,.356,black);
      if(level){
        b.part(shin,0,-.439,.052,.251,.055,.365,0x333348);
        if(!suit)b.part(shin,0,-.055,.114,.22,.151,.077,trim);
      }
    }
    const missing=e.both&&side===-e.missingSide||e.missing==='arm'&&side===e.missingSide;
    const shoulder=joint(torso,side*(width*.5+.071),.524,.012,.26*side,.21*stride+die*side*.56,side*.14*die);
    if(missing){
      b.part(shoulder,0,-.02,0,.115,.193,.203,0x9a1432);
      continue;
    }
    b.part(shoulder,0,-.096,.048,.194,.334,.273,shirt);
    if(level)b.part(shoulder,.024*side,-.002,.015,.203,.139,.278,suit?shirt:trim);
    const fore=joint(shoulder,0,-.244,.114,-.68*side,(ready?-.21:.37)+die*1.8+.28*hit);
    b.part(fore,0,0,.161,.163,.17,.371,shirt);
    b.part(fore,0,0,.381,.159,.156,.148,suit?skin:black);
  }
  if(e.armor>0){
    const shield=joint(torso,-.048,-.053,.625,0,-.103,.04*stride);
    b.part(shield,0,0,0,.932,1.28,.12,black);
    b.part(shield,0,.016,.062,.825,1.16,.066,0x354363);
    b.part(shield,0,.455,.099,.714,.137,.037,0x91cdd7);
    b.part(shield,0,.233,.125,.512,.118,.063,0x172035);
    b.part(shield,0,.234,.159,.405,.045,.03,accent);
    if(level)for(const s of [-1,1])b.part(shield,.38*s,0,.092,.063,1.14,.061,trim);
  }
  if(passed>=0)return;
  const gun=joint(torso,.198,.421-.035*recoil,.403-.086*recoil,-.073,(ready?.06:.69)-.145*recoil-.136*brace+(e.raise||0)*.6);
  b.part(gun,0,0,.211,.15,heavy?.203:.133,heavy?.69:.48,black);
  b.part(gun,0,.019,.539,.086,.077,.346,0x2d3144);
  if(level){
    b.part(gun,0,-.114,.249,heavy?.225:.099,.191,.129,pants);
    b.part(gun,0,.083,.148,.089,.087,.124,trim);
    b.part(gun,0,.021,.675,.118,.126,.133,0x191828);
  }
  if(e.aim&&e.shotAt<time-.13){
    const f=unit((time-e.aim.start)/(e.aim.end-e.aim.start));
    b.part(gun,0,.028,.756,.064+f*.065,.054+f*.061,.091,f>.69?0xff4733:0xffcf35);
  }
  if(time-e.shotAt<.097&&(r.reflex?.id!==e.id||r.reflex.elapsed<.147)){
    b.part(gun,0,0,.836,.226,.208,.264,0xff9a2d);
    b.part(gun,0,0,.917,.114,.354,.284,0xfff4a1);
  }
}

const scraps={spark:0xffdf71,blue:0x67f8ff,red:0xbd193b,ember:0xff9b30,scrap:0x606072};
const wakeBudget=45;
// The visible pulse travels from the actual guard to the player's former
// shoulder. A successful input lets it carry on past, a missed one stops it.
function shockTrail(b,x,y,z,u,v,d,phase){
  if(b.count+wakeBudget>b.limit)return;
  const m=orientation(Math.atan2(u,v));
  // Stepped copper profile and a narrow moving reflection. These pass
  // the lens in close-up and stay part of the same bounded FX draw.
  b.box(x,y,z,.085,.101,.173,0xe68837,m);
  b.box(x,y,z,.101,.079,.171,0xffb647,m);
  b.box(x-u*.089,y,z-v*.089,.103,.096,.026,0x9a482a,m);
  b.box(x-u*.066,y,z-v*.066,.106,.099,.014,0xffdc76,m);
  b.box(x+u*.102,y,z+v*.102,.082,.081,.045,0xffbe57,m);
  b.box(x+u*.137,y,z+v*.137,.062,.061,.03,0xffd481,m);
  b.box(x+u*.157,y,z+v*.157,.033,.033,.013,0xfff2a1,m);
  b.box(x,y+.036,z,.104,.009,.097+.025*sin(phase*8),0xfff2c1,m);
  for(let j=1;j<=3;j++){
    const radius=.084+j*.071+.031*sin(phase*5-j),back=.067+j*.258;
    if(back>d)break;
    for(let k=0;k<12;k++){
      const a=(k+phase*.63)*PI/6;
      const l=cos(a)*radius;
      b.box(x-u*back+v*l,y+sin(a)*radius,z-v*back-u*l,.028,.022,.061,
        k%4===0?0xeefff6:j===1?0xabfff0:j===2?0x53cbac:0x418a91,m);
    }
  }
}
// One, three or seven rounds share the commander's telegraphed fan.
// Never extend a round through cover. The next group hangs behind the
// current one until a new input sends the nearer rounds past the camera.
function volleyFX(b,r,clip,c){
  const {rays,index,count}=clip.salvo;
  const e=r.enemies[clip.id],d=clip.distance;
  for(const [i,ray] of rays.entries()){
    const group=Math.floor(i*count/rays.length);
    if(group<index)continue;
    const flight=group===index;
    const pass=flight&&(c.acting||c.fail)?unit(c.progress*(c.fail?3:1.75)):0;
    const delay=(group-index)*.26;
    const launch=index===0?unit((clip.elapsed-i*.016)/.45):1;
    const beat=.48*c.fraction;
    const phase=beat+(c.acting?(1-beat)*unit(c.progress*1.24):0);
    const travel=unit(.83-delay+.26*phase-.032*(i%3));
    const t=.59+(d*travel-.59)*launch+pass*pass*(d*(1-travel)+(c.fail?0:4));
    const {u,v,dy,stop}=ray;
    if(t>stop||t>d+3.5||launch<=0||c.fail&&pass>=1)continue;
    const x=e.x+u*t,y=1.33+dy*t,z=e.z+v*t;
    if(flight&&!r.stillCuts)shockTrail(b,x,y,z,u,v,t,clip.elapsed+i*.6);
    else b.beam(x-u*.38,y-dy*.38,z-v*.38,x,y,z,.068,0xffa862);
  }
}
function counterFX(b,r,c){
  const clip=r.reflex;
  if(clip.salvo)return volleyFX(b,r,clip,c);
  const u=sin(c.h),v=cos(c.h);
  if(c.kick){
    if(c.strike>.06&&b.count+18<=b.limit){
      for(let i=0;i<18;i++){
        const a=c.strike*1.42-i*.062;
        if(a<0)break;
        const forward=(clip.distance-.09)*sin(a);
        const side=c.side*(.41+.52*cos(a))*(1-.6*c.strike);
        b.box(r.x+u*forward+v*side,.99+.56*cos(a),r.z+v*forward-u*side,.065,.029,.065,
          i<4?0xfff2aa:i<10?0x7affc2:0x50999b);
      }
    }
    return;
  }
  if(c.cross){
    // A short row of sparks traces the swept heel. The second agent
    // does not fire a free retaliatory round during this bonus window.
    if(r.stillCuts||c.slide<.36)return;
    for(let i=0;i<12&&b.count<b.limit;i++){
      const p=(c.progress*2+i/12)%1;
      const side=c.side*(.49*c.slide-p*(.51+.07*(i%4)));
      const ahead=.27*c.slide+.24*sin(i*.67)-p*.67;
      const size=.057*(1-.7*p);
      b.box(r.x+v*side+u*ahead,.066+p*(1-p)*(.38+.13*(i%3)),r.z-u*side+v*ahead,
        size,size,size,i%3===0?0xff8c41:0xffdd73);
    }
    return;
  }
  if(c.follow)return;
  const d=clip.distance;
  const barrel=Math.max(0,d-.83);
  const flight=unit(clip.age/clip.limit);
  const f=unit(clip.elapsed/.46);
  const dist=(barrel*.74*f+barrel*.26*flight);
  const ahead=(1-f)*Math.max(0,barrel-dist)+f*(.38+(.81-flight)*.93);
  const rem=c.fail?ahead*(1-unit(c.progress*4)):ahead-(c.acting?Math.pow(unit(c.progress*2.36),2)*6.2:0);
  if(rem< -3.1||c.fail&&c.progress>.25)return;
  shockTrail(b,r.x+u*rem,1.43,r.z+v*rem,-u,-v,d-rem,clip.elapsed);
}
function effects(b,r,frame){
  const t=r.time;
  const staged=!!r.cine;
  for(const e of r.enemies){
    if(staged||!e.aim?.rays||!e.health)continue;
    const charged=t>e.aim.end-.31;
    const start=e.burst?e.aim.rays.length-e.burst:0;
    for(let i=start;i<e.aim.rays.length;i++){
      const {u,v,dy,length}=e.aim.rays[i];
      if(length<.64)continue;
      const x=e.x+u*length,z=e.z+v*length,y=1.33+dy*length;
      b.beam(e.x+u*.6,1.33+dy*.6,e.z+v*.6,x,y,z,charged?.025:.013,charged?0xff4837:0xffb539);
    }
  }
  // Incoming rounds and the commander's sight lines always get space
  // before the cosmetic debris. Their timing matters to the dodge.
  for(const shot of staged?[]:r.shots){
    const {x,y,z,u,v,dy}=shot;
    b.beam(x,y,z,x-u*.81,y-dy*.81,z-v*.81,.064,0xf04b2b);
    b.beam(x,y,z,x-u*.394,y-dy*.394,z-v*.394,.091,0xffc741);
    b.box(x,y,z,.137,.127,.14,0xfff3ae);
  }
  if(frame.counter)counterFX(b,r,frame.counter);
  if(!staged&&r.leap){
    // Two nearest visible wakes at most. Leave the rest of the draw
    // budget for the physical rounds and the debris already in flight.
    let n=0;
    for(const s of r.shots){
      if(s.passed||Math.hypot(s.x-r.x,s.z-r.z)>5.3)continue;
      if(b.count+wakeBudget>b.limit-898)break;
      shockTrail(b,s.x,s.y,s.z,s.u,s.v,1,r.clock);
      if(++n===2)break;
    }
  }
  for(const hit of r.marks){
    const f=unit((19-t+hit.at)/2);
    b.box(hit.x,.023,hit.z,hit.w*f,.008,hit.d*f,0x6d142b);
    if(hit.w>.4)b.box(hit.x+.14,.03,hit.z+.04,hit.w*.55*f,.009,hit.d*.75*f,0x961c32);
  }
  for(const item of r.fly){
    // A story insert pauses combat. Do not hang casings and clouds
    // between the lens and the actor, or advance hazards during the cut.
    if(staged&&!item.settled)continue;
    const {kind,x,y,z,owner,scale,angle}=item;
    if(!owner){
      b.box(x,y,z,scale,scale,scale,scraps[kind]);
      continue;
    }
    const p={x,y,z,m:orientation(angle,item.settled?0:angle*1.41,item.settled?PI*.5:angle*.89)};
    const [shirt,pants,vest]=clothes(owner);
    if(kind==='arm'||kind==='boot'){
      const leg=kind==='boot';
      b.part(p,0,0,0,.18,leg?.38:.42,.224,leg?pants:shirt);
      b.part(p,0,.216,0,.142,.039,.163,0xb3112e);
      b.part(p,0,-.236,.034,leg?.23:.178,.155,leg?.31:.158,black);
    }else if(kind==='visor'){
      b.part(p,0,0,0,.344,.186,.331,vest);
      b.part(p,0,-.057,.125,.38,.052,.263,black);
    }else{
      b.part(p,0,0,0,.134,.55,.104,0x22233a);
      b.part(p,0,-.132,.084,.112,.123,.137,black);
    }
  }
  if(staged)return;
  for(const g of r.lob){
    b.box(g.x,g.y,g.z,.229,.239,.236,0x3f5761,orientation(t*6,g.ttl*9));
    b.box(g.x,g.y+.137,g.z,.125,.057,.115,0xff5731);
    b.box(g.x,.023,g.z,.26,.012,.25,black);
  }
  for(const boom of r.bursts){
    const age=unit((t-boom.at)/.77),size=boom.radius*(.29+unit(age*4)*.71);
    for(let k=1;k<=13;k++){
      const a=k*2.35,dist=size*(.28+(k%5)*.084),h=size*(1-age)*(.145+.056*(k%4));
      const blue=boom.electric;
      const tone=age>.59?0x625769:blue?k%2?0xe0ffff:0x45bcff:k%3&&age<.35?0xffeda2:k%2?0xfa8922:0xe94527;
      b.box(boom.x+cos(a)*dist,boom.y+age*size*(.4+.24*(k%4)),boom.z+sin(a)*dist,h,h*1.19,h,tone,orientation(a,age*3.1,a*.49));
    }
    if(age<.48)for(let k=0;k<18;k++){
      const a=k*PI/9,q=size*(.53+age);
      b.box(boom.x+sin(a)*q,.092,boom.z+cos(a)*q,q*.299,.054,.085,0xffce73,orientation(a));
    }
  }
  for(const g of r.traces){
    const a=unit((t-g.at)/.104),f=1-a*a;
    const origin=frame.muzzle||g;
    const x=origin.x+(g.ex-origin.x)*a,y=origin.y+(g.ey-origin.y)*a,z=origin.z+(g.ez-origin.z)*a;
    b.beam(x,y,z,g.ex,g.ey,g.ez,.024*f,r.leap?0x62fdfa:0xffcc63);
    if(a<.43&&!frame.first&&!r.stillCuts){
      b.box(origin.x,origin.y,origin.z,.224,.198,.222,0xffe692);
      b.box(origin.x,origin.y,origin.z,.129,.322,.134,0xfffee4);
    }
  }
  if(r.leap&&!r.stillCuts){
    const u=sin(r.heading),v=cos(r.heading);
    for(let i=0;i<10;i++){
      const k=(i*.357+r.leap.elapsed*.52)%1,h=.04+((i*3.155)%1)*2.1;
      const dx=(i%2?1:-1)*(.6+k*1.77);
      const x=r.x+v*dx-u*k*2.1,z=r.z-u*dx-v*k*2.1;
      b.beam(x,h,z,x-u*.32,h-.07,z-v*.32,.025,0x7debe8);
    }
  }
}
function actor(r,frame){
  const c=frame.counter;
  if(c){
    const height=c.y-.815*(1-cos(c.bank*PI/180));
    return {id:'hero',kind:'player',variant:0,pose:c.kick?'idle':'aim',counter:c,speed:0,
      heading:c.heading,x:c.x,y:c.y,z:c.z,bank:r.stillCuts?0:c.bank,aimDrop:Math.atan2(height+(c.flip?-.33:.11),r.reflex.distance),
      recoil:c.recoil,gameGear:r.life.item,groundShadow:true,
      emotion:'neutral',emotionAge:1,outfit:{...r.outfit,accessory:r.outfit.accessory||1}};
  }
  const moving=r.speed>.16;
  const toss=r.clock-r.grenadeAt<.39;
  const lose=r.phase==='lost';
  const open=r.cine?.kind==='arrival'||frame.preview;
  const end=r.phase==='won';
  const pose=lose?'down':end?'idle':toss?'freeThrow':r.jumpAge?'jump':
    open?'idle':r.time-r.lastShot<.255?'shoot':'aim';
  const roll=unit((r.rollUntil-r.clock)/.423);
  const spin=spinProgress(r);
  const bank=r.stillCuts?0:spin>0&&spin<1?2*PI*spin*r.leap.spin.side:
    roll?2*PI*roll*r.rollDir:0;
  const aim=frame.preview?.16*sin(frame.time*.5):0;
  return {id:'hero',kind:'player',variant:0,pose,speed:moving?r.speed:0,heading:r.heading+aim,
    x:r.x+.79*sin(bank)*cos(r.heading),y:r.jumpY+.815*(1-cos(bank)),z:r.z-.79*sin(bank)*sin(r.heading),bank:bank*180/PI,
    recoil:unit(1-(r.time-r.lastShot)/.133),jumpY:r.jumpY,jumpAge:r.jumpAge,aimDrop:Math.atan(-aimSlope(r)),
    groundShadow:!frame.outro,dive:r.leap?r.leap.side:0,gameGear:r.life.item,landingAge:r.clock-r.landAt,
    emotion:'neutral',emotionAge:1,injuredAt:lose?r.time:undefined,
    outfit:{...r.outfit,accessory:r.outfit.accessory||1},...frame.outro?.hero};
}
export function createOperationCast(pc,app,root,camera,material,bright){
  const cast=createCast(pc,app,root,material,Geometry);
  const hands=createHands(pc,app,camera,material,Geometry,bright);
  const units=new VoxelBatch(pc,app,root,material,'Einsatz · Trupps',2510);
  // 152 three-part fragments + 100 double marks + 10 full bursts +
  // 150 rounds + fuse, tracer, wake and warning geometry. Only the
  // active prefix is drawn in normal play.
  const fx=new VoxelBatch(pc,app,root,bright,'Einsatz · Funken',1536);
  function update(r,frame){
    const eye=camera.getPosition(),forward=camera.forward;
    const elapsed=r.cine?.elapsed||0;
    const time=r.time+(frame.preview?frame.time*.45:elapsed);
    frame.counter=counterPose(r);
    const hero=actor(r,frame);
    const guest=frame.outro?.partner;
    // Lock the hands at the top of the climb once the skid takes his weight.
    const climbTime=r.cine?.kind==='lift'?Math.min(0,elapsed-.52):time;
    cast.update(frame.first||r.drive?[]:guest?[hero,guest]:[hero],climbTime,eye);
    frame.muzzle=cast.muzzle();
    hands(r,frame.first);
    const visible=[];
    for(const actor of r.enemies){
      if(actor.rope&&!r.twist&&r.cine?.kind!=='twist')continue;
      const e=entrancePose(r,actor);
      const dx=e.x-eye.x,dz=e.z-eye.z;
      if(e.downAt!==null&&r.time-e.downAt>6.7)continue;
      if(dx*forward.x+dz*forward.z+(e.y+.83-eye.y)*forward.y<-2)continue;
      const d=dx*dx+dz*dz;
      if((r.cine||r.reflex)&&d<.82&&eye.y<e.y+2.2)continue;
      visible.push({e,d});
    }
    visible.sort((a,b)=>a.d-b.d);
    for(let i=0;i<visible.length;i++){
      const {e,d}=visible[i];
      opponent(units,e,r,e.downAt===null?time:r.time,d<23*23&&i<19?1:0,e.entry);
    }
    units.send();
    if(!r.drive&&!frame.first&&r.jumpY>=0&&!frame.outro)fx.box(r.x,.016,r.z,.72,.012,.52,0x211f35);
    effects(fx,r,frame);
    fx.send();
  }
  return {update,units,fx,destroy:()=>cast.destroy()};
}
