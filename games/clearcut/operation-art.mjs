// Westkai incident sets. Static dressing is merged by site, animated props
// are independent so a broken car never leaves an invisible collision mesh.
import {Geometry} from './world.mjs';
import {createOperationCast,VoxelBatch} from './operation-cast.mjs';
import {operationCamera,inverFlight} from './operation-camera.mjs';
import {airSource,expressSpeed} from './operations.mjs';
import {terminals} from './operation-reflex.mjs';
import {motorwayArt,motorwayRain,motorwayLight} from './operation-motorway.mjs';

const ink=0x181b32,steel=0x454b62,silver=0x9aa3b4,cream=0xffeed2,aqua=0x71ffec,gold=0xffb43a,red=0xff524d;
const {sin,cos,PI}=Math;
const pick=n=>{const x=sin(53.93*n+21.9)*43758.4535;return x-Math.floor(x);};
const palettes={
  inver:{fog:0xdb8a83,near:0x343953,tower:0x73516d,band:0xfb7666,sky:0x212655,base:0x23293b,road:0x383954,glint:0x78566a,neon:aqua},
  zentrale:{fog:0x24765e,near:0x122626,tower:0x123a35,band:0x635b52,sky:0x162529,base:0x0d2424,road:0x1d3a37,glint:0x45816b,neon:0x82f7bd},
  express:{fog:0x36649b,near:0x182345,tower:0x174779,band:0x4072a2,sky:0x08112b,base:0x202e46,road:0x324365,glint:0x4a7da3,neon:0x74e2ff},
  werft:{fog:0xf3a577,near:0x6c4560,tower:0xb46058,band:0xff7051,sky:0x392d65,base:0x594956,road:0x745b5e,glint:0xc98466,neon:0xffcd61},
  linie:{fog:0x10435b,near:0x132737,tower:0x3c4f67,band:0x116585,sky:0x172033,base:0x242943,road:0x415565,glint:0x628785,neon:aqua},
  dach:{fog:0xa475ad,near:0x36345e,tower:0x443e75,band:0xda6298,sky:0x1a1c53,base:0x302c4d,road:0x474464,glint:0x9c668c,neon:0xff87dc},
  posten:{fog:0x886587,near:0x3b3656,tower:0x5b4c75,band:0xff8b69,sky:0x1f224d,base:0x292941,road:0x403f58,glint:0x85556c,neon:0xff915f}
};
const letters={
  A:'25755',B:'65656',C:'34443',D:'65556',E:'74647',F:'74644',G:'34553',H:'55755',I:'72227',J:'11152',K:'55655',L:'44447',M:'57755',N:'57775',
  O:'25552',P:'65644',Q:'25573',R:'65655',S:'34216',T:'72222',U:'55557',V:'55552',W:'55775',X:'55255',Y:'55222',Z:'71247',
  0:'75557',1:'26227',2:'71247',3:'71717',4:'55711',5:'74717',6:'74757',7:'71122',8:'75757',9:'75717','-':'00700','+':'02720','>':'42124','<':'12421'
};
class SetMesh extends Geometry{
  // Paint a readable 3 x 5 pixel face for any of the four wall directions.
  label(text,x,y,z,size,color,side=0){
    for(let i=0;i<text.length;i++){
      const c=letters[text[i]];
      if(!c)continue;
      for(let row=0;row<5;row++)for(let col=0;col<3;col++){
        if(!(Number(c[row])&(4>>col)))continue;
        const a=((text.length*4-2)*.5-i*4-col)*size,h=y+(2-row)*size,l=size*.507;
        const pt=(u,v)=>side?[x,h+v,z+(a+u)*side]:[x+a+u,h+v,z];
        this.quad(pt(-l,-l),pt(l,-l),pt(l,l),pt(-l,l),color);
      }
    }
  }
  beam(x,y,z,X,Y,Z,w,color){
    const a=Math.hypot(X-x,Z-z)||1;
    const q=w*.5*(Z-z)/a,s=w*.5*(x-X)/a,v=w*.5;
    if(a===1&&X===x&&z===Z){this.box(x,Math.min(Y,y),z,w,Math.abs(Y-y),w,color);return;}
    this.quad([x-q,y+v,z-s],[x+q,y+v,z+s],[X+q,Y+v,Z+s],[X-q,Y+v,Z-s],color);
    this.quad([x-q,y-v,z-s],[x+q,y-v,z+s],[X+q,Y-v,Z+s],[X-q,Y-v,Z-s],color);
    for(const sign of [-1,1])this.quad([x+q*sign,y-v,z+s*sign],[x+q*sign,y+v,z+s*sign],
      [X+q*sign,Y+v,Z+s*sign],[X+q*sign,Y-v,Z+s*sign],color);
  }
  plate(x,y,z,w,h,d,color){
    this.box(x,y,z,w,h,d,color,.78);
    this.floor(x,y,z,w,d,ink);
  }
}
function sky(p){
  const g=new SetMesh();
  const point=(a,y,r)=>[sin(a)*r,y,cos(a)*r];
  const bands=[[-260,p.sky],[-32,p.near],[0,p.fog],[18,p.band],[55,p.tower],[155,p.sky],[420,p.sky]];
  const panel=(a,b,y,h,r,c,c2=c)=>g.quad(point(a,y,r),point(b,y,r),point(b,h,r),point(a,h,r),c,c2);
  for(let i=0;i<76;i++){
    const a=i*PI/38,b=(i+1)*PI/38;
    for(let j=1;j<bands.length;j++)panel(a,b,bands[j-1][0],bands[j][0],189,bands[j-1][1],bands[j][1]);
    panel(a,b,-61,8+pick(i+1)*22,151,p.fog,p.tower);
  }
  if(!p.overcast&&!p.day)for(let i=0;i<143;i++){
    const a=pick(i+43)*2*PI,h=pick(i+84)*126+15;
    panel(a,a+.0026,h,h+.37,139,0xffbda3,cream);
  }
  if(!p.overcast)for(let i=0;i<12;i++){
    const y=19.4+i*1.59;
    const w=Math.sqrt(1-((i-5.5)/6)**2)*(p.night?.049:.076);
    const h=p.night?y*.66+20:p.day?y+18:y;
    panel(.259-w,.259+w,h,h+(p.night?1.06:1.61),130,p.night?0xbde2ee:i<4?0xffbd7e:0xffdec2);
  }
  for(let i=0;i<(p.overcast?67:34);i++){
    const a=pick(i+321)*6.28,w=pick(i+224)*.22,h=13+pick(i+80)*41;
    const c=p.cloud||p.tower;
    panel(a,a+w,h,h+1.66,126,c);
    panel(a+.031,a+w*.86,h+1.66,h+2.87,126,c);
    if(p.overcast)panel(a-.016,a+w*1.55,h+2.87,h+4.23,126,c);
  }
  return g;
}
function skyline(g,r,p){
  const mid=r.site.length*.5;
  for(let i=0;i<70;i++){
    const a=i*PI/35;
    const radius=36+pick(i*1.51)*39+(r.site.id==='werft'&&cos(a)>.41?19:0);
    const x=sin(a)*radius,z=mid+cos(a)*radius;
    if(r.inver&&z<0&&Math.abs(x)<15)continue;
    const high=r.site.id==='dach';
    const y=-27,h=(high?56:30)+pick(i+73)*(high?50:13);
    const w=4+pick(i+6)*5,d=w*.83;
    if(r.site.id==='werft'){
      g.box(x,-2.41,z,w+4,2.08,d+5,steel);
      g.box(x,-.37,z,w+4.2,.31,d+5.3,0xa57e74);
    }
    g.box(x,y,z,w,h,d,i%3?p.near:p.tower,.46);
    if(i%3===0){
      g.box(x,y+h,z,w*.45,1.87,d*.54,ink);
      g.box(x,y+h+1.84,z,.115,4.18,.115,silver);
      g.box(x,y+h+6.02,z,.266,.28,.266,red);
    }
    const dir=x<0?1:-1,away=z<mid?1:-1;
    const left=x+dir*(w/2+.015),front=z+away*(d/2+.015);
    for(let j=0;j<Math.min(29,Math.floor(h/2.4));j++){
      const bottom=y+h-2.5-j*2.55;
      if(!high&&bottom<0)break;
      for(let k=-1;k<2;k++){
        if(pick(i*126+j*5+k)<.42)continue;
        const col=pick(j+k*21+i*.45)>.66?0xffbe92:0x73a3be;
        const x1=x+w*.261*k,z1=z+d*.261*k,l=w*.088;
        g.quad([x1-l,bottom,front],[x1+l,bottom,front],[x1+l,bottom+.8,front],[x1-l,bottom+.8,front],p.tower,col);
        g.quad([left,bottom,z1-l],[left,bottom,z1+l],[left,bottom+.8,z1+l],[left,bottom+.8,z1-l],p.tower,col);
      }
    }
    if(i%5===0)g.box(left,y+h-10,front,.16,9.83,.16,i%2?0xff6fa7:0x45e1f2);
  }
}

function pavement(g,r,p){
  const w=r.site.width,d=r.site.length,id=r.site.id;
  // Concrete expansion joints, oil patches and broken reflections below
  // the collision line. Heights are separated to avoid coplanar shimmer.
  g.box(0,-2,d*.5,w+.4,1.994,d+.4,p.base);
  const nx=Math.ceil(w/5.5),nz=Math.ceil(d/6);
  for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){
    const tile=(i+j*nx)%7===0?p.road+0x030304:p.road;
    g.floor(-w/2+(i+.5)*w/nx,0,(j+.5)*d/nz,w/nx-.052,d/nz-.052,tile);
  }
  if(id==='linie'||id==='zentrale')return;
  for(let i=0;i<290;i++){
    const x=(pick(i*2)-.5)*w,z=pick(i*4+.2)*d;
    const l=.078+pick(i*9.3)*.78;
    g.floor(x,.002,z,l,.046+i%3*.028,i%4===0?p.glint:p.base);
    if(i%6===0)g.floor(x+.29,.003,z+.064,l*.77,.139,p.base);
  }
  for(const s of [-1,1]){
    g.floor(s*(w/2-.57),.006,d/2,.126,d-.12,id==='dach'?silver:gold);
    for(let z=1;z<d;z+=1.43){
      g.floor(s*(w/2-.25),.007,z,.29,.73,ink);
      g.floor(s*(w/2-.25),.007,z+.69,.29,.62,id==='dach'?p.neon:gold);
    }
    if(id==='posten')for(let z=1;z<d;z+=4.1){
      g.floor(7.73*s,.006,z,.143,2.09,cream);
      g.floor(15.53*s,.006,z,.143,2.09,cream);
    }
    if(id==='werft')g.floor(8*s,.006,d*.5,.16,d,gold);
  }
  if(id==='posten')for(let z=6;z<d;z+=14){
    for(const x of [-12,0,12]){
      g.floor(x,.008,z,.23,1.8,0xc3b6a6);
      for(let k=0;k<5;k++)g.floor(x,.008,z+1-k*.135,.29+k*.226,.139,0xc3b6a6);
    }
  }
}
function rail(g,width,length,y,span=3.5){
  for(const s of [-1,1]){
    const x=s*width/2;
    for(let z=0;z<length;z+=span){
      g.box(x,y,z,.116,1.25,.12,steel);
      g.box(x,y+1.2,z,.153,.09,.156,gold);
    }
    for(let i=0;i<2;i++)g.box(x,y+.6+i*.57,length/2,.095,.074,length,steel);
  }
}
function exitSign(g,x,y,z,text,p,sz=.149){
  const w=text.length*sz*4+.72;
  g.plate(x,y-.653,z,w,1.37,.243,ink);
  g.box(x,y-.62,z-.133,w-.13,.049,.037,p.neon);
  g.box(x,y+.621,z-.133,w-.13,.049,.037,p.neon);
  g.label(text,x,y,z-.144,sz,cream);
}
function fence(g,r){
  const {width:w,length:d}=r.site;
  for(const s of [-1,1]){
    const x=s*(w/2+.23);
    const access=s<0;
    const spans=access?[[0,43.2],[48.3,d]]:[[0,d]];
    for(const [start,end] of spans){
      g.box(x,0,(start+end)*.5,.42,.85,end-start,steel);
      g.box(x,2.36,(start+end)*.5,.14,.118,end-start,ink);
    }
    if(access){
      g.box(-30,-.26,45.65,16,.25,5.1,0x423e59);
      g.box(x,4.61,45.65,1.22,.27,5.87,ink);
      for(const z of [43.21,48.21]){
        g.box(x,0,z,1.17,4.61,.61,steel);
        for(let i=0;i<5;i++)g.box(x,.12+i*.87,z,1.22,.44,.658,gold);
        g.box(x,4.88,z,.37,.428,.35,red);
      }
    }
    for(let z=0;z<=d;z+=3.5){
      if(access&&z>40&&z<48.3)continue;
      g.box(x,.85,z,.169,1.95,.169,ink);
      for(let k=0;k<4;k++){
        g.box(x,.85,z+.81*k,.048,1.52,.063,steel);
        g.box(x,1.11+k*.324,z+1.75,.036,.048,3.5,steel);
      }
    }
    for(let z=3;z<d;z+=12.7){
      g.box(x,0,z,.23,6.4,.23,steel);
      g.plate(x-1.05*s,6.15,z,2.2,.21,.31,ink);
      g.box(x-1.62*s,6.079,z,1.06,.092,.31,0xffdca4);
      for(let i=0;i<12;i++)g.floor(x-s*(1.68+pick(i+z)*.43),.009,z-2.08+pick(i*.91)*4.21,.63+.8*pick(i),.129,0x886566);
    }
  }
}
function checkpoint(g,r,p){
  fence(g,r);
  const d=r.site.length;
  for(const z of [0,d+.24]){
    g.box(0,0,z,44.1,2.61,.36,steel);
    for(let x=-21;x<=21;x+=1.17){
      g.box(x,.07,z,.097,2.56,.398,ink);
      g.box(x,1.8,z,.71,.29,.394,0x91705c);
    }
  }
  for(const z of [20,37,57]){
    const central=z===57;
    const height=central?7.04:5.72;
    for(const side of [-1,1]){
      const x=side*22.35;
      g.box(x,0,z,.74,height,.77,steel);
      g.box(x,1.52,z,.86,1.83,.85,gold);
      for(let i=0;i<6;i++)g.beam(side*(3.6*i),height,z,side*(3.6*i+3.6),height+1.09,z,.138,steel);
    }
    g.plate(0,height,z,45.38,.248,.44,ink);
    g.plate(0,height+1.08,z,45.38,.22,.468,ink);
    for(let k=-2;k<=2;k++){
      g.plate(k*7.67,height-.213,z,2.64,.224,.633,ink);
      g.box(k*7.67,height-.269,z,2.28,.063,.65,0xffe2b5);
      if(k!==0){
        const x=7.67*k;
        g.plate(x,height+.088,z-.31,2.27,1.09,.287,ink);
        const crossed=central||k===1;
        for(const s of [-1,1]){
          if(crossed)g.beam(x-.328,height+.6+s*.32,z-.478,x+.328,height+.6-s*.32,z-.478,.111,red);
          else g.beam(x+s*.316,height+.718,z-.478,x,height+.36,z-.478,.114,aqua);
        }
      }
    }
    exitSign(g,0,height+.51,z-.398,central?'DIREKTION':z===20?'ZOLL 50':'POSTEN',p,.192);
    if(central){
      g.plate(0,height+1.48,z,13.06,2.24,3.4,0x34334c);
      g.box(0,height+1.85,z,12.99,1.42,3.68,0xffb178);
      for(let x=-6.31;x<=6.4;x+=1.813)g.box(x,height+1.78,z,.181,1.58,3.79,ink);
      g.plate(0,height+3.7,z,14, .517,4.48,steel);
      g.box(3,height+4.2,z,.11,4.01,.11,silver);
      g.box(3,height+8.16,z,.195,.23,.21,red);
    }
  }
  for(const x of [-18,18]){
    g.box(x,0,63.3,6.39,15,2.52,steel);
    for(let j=0;j<6;j++)g.box(x,1.04+j*2.3,61.99,5.66,1.47,.16,j%3===0?0xfdaa62:ink);
    g.box(x,14.7,63,6.71,.69,3.42,ink);
  }
  g.box(0,.02,61,1.89,.82,1.18,ink);
  g.box(0,.84,61,1.944,.084,1.21,silver);
  g.box(1.12,4.195,54.29,8.67,.294,5.92,ink);
  for(const z of [52,54,56])g.box(1.12,4.07,z,6.71,.127,.171,cream);
  g.box(1.12,4.09,51.78,8.65,.586,1.21,steel);
  g.box(1.12,4.31,51.149,6.97,.136,.066,red);
  exitSign(g,0,3.12,63.4,'ARCHIV',p,.15);
}

function subway(g,r,p){
  const d=r.site.length;
  g.plate(0,6.33,d/2,30,.43,d+2,ink);
  for(let z=0;z<=d;z+=3.1){
    g.plate(0,6.05,z,30,.31,.365,steel);
    for(const x of [-9,-3,3,9]){
      g.plate(x,5.91,z,3.2,.156,.54,0x507d89);
      g.floor(x,5.9,z,2.72,.41,z%2<1?aqua:cream);
    }
  }
  for(const s of [-1,1]){
    const x=s*14.68;
    const fuse=s*11.83;
    g.plate(fuse,.615,d-.195,2.061,2.75,.35,ink);
    g.plate(fuse,.917,d-.435,1.71,2.16,.21,0xb75e31);
    g.plate(fuse,1.28,d-.598,1.381,1.51,.137,0x363c54);
    g.plate(fuse,3.64,d-.156,3.49,1.12,.21,0x20223c);
    g.label('NETZ',fuse,4.2,d-.287,.145,cream);
    for(let j=-1;j<=1;j++){
      g.plate(fuse+.42*j,1.65,d-.686,.272,.8,.176,steel);
      g.box(fuse+.42*j,1.883,d-.788,.17,.336,.129,aqua);
      g.box(fuse+.42*j,0,d-.277,.094,.667,.13,ink);
    }
    g.box(x,0,d/2,.439,6.4,d+1,0x56717e,.44);
    g.box(x,2.81,d/2,.491,1.38,d+1,0x213452);
    g.box(x,2.69,d/2,.49,.155,d+1,aqua);
    g.box(x,.11,d/2,.49,.64,d+1,ink);
    for(let z=1;z<d;z+=.89)g.box(x,.75,z,.48,1.93,.024,0x3c5669);
    for(let z=5.4;z<d-1;z+=10){
      g.label('NORD',s*14.403,3.51,z,.18,cream,-s);
      g.plate(s*14.28,.99,z-1.2,.31,1.52,2.6,ink);
      g.box(s*14.08,1.11,z-1.2,.11,1.29,2.39,z<20?0xf07055:0x4586ab);
      g.label(z<20?'JETZT':'13',14*s,1.79,z-1.2,.091,cream,-s);
    }
    g.floor(s*1.088,.032,d*.5,.121,d,silver);
    g.floor(s*2.61,.019,d*.5,.36,d,gold);
    for(let z=0;z<d;z+=.284)g.floor(s*2.631,.021,z,.224,.072,0xb78241);
    g.floor(s*3.11,.02,d*.5,.091,d,cream);
    for(let z=0;z<d;z+=1.03){
      g.floor(s*1.481,.017,z,.45,.221,steel);
      g.floor(s*9.01,.005,z,2.5*pick(z)+.64,.093,0x51707b);
    }
  }
  g.floor(0,.008,d*.5,4.48,d,0x1a2036);
  for(let z=.14;z<d;z+=.71)g.floor(0,.011,z,3.8,.315,0x3e3e52);
  for(const z of [-.29,d+.29]){
    for(const s of [-1,1]){
      g.box(s*8.39,0,z,12.04,6.47,.57,0x364562);
      g.box(s*8.39,.079,z,11.989,.391,.68,ink);
    }
    g.box(0,4.73,z,5.07,1.83,.57,ink);
    g.box(0,-.14,z===-.29?-14:63,5.5,.14,28,ink);
  }
  for(let z=7.6;z<d;z+=14.89){
    exitSign(g,0,5.38,z,'LINIE 13',p);
    for(const x of [-8,8])exitSign(g,x,4.81,z,(x<0?'A  ':'B  ')+(z<26?'NORD':'LIFT'),p,.113);
  }
  g.box(8,0,48.8,4.41,3.65,.313,0x425071);
  g.box(8,.99,48.59,3.54,.08,.07,silver);
  g.box(8,2.76,48.59,3.54,.151,.073,cream);
  for(const s of [-1,1]){
    g.box(8+1.86*s,0,47.85,.66,3.76,1.94,ink);
    g.box(8+1.86*s,0,46.85,.58,3.28,.121,steel);
    g.box(8+1.61*s,0,46.78,.091,3.3,.17,aqua);
  }
  g.box(8,3.29,47.89,4.38,1.13,2.11,ink);
  g.box(8,3.48,46.76,3.52,.107,.083,aqua);
  g.label('13',8,3.97,46.765,.115,cream);
  // Floor readout, inset call plate and speaker on the right rail.
  g.box(9.88,1.036,46.755,.385,.852,.081,silver);
  g.box(9.88,1.071,46.704,.326,.781,.036,ink);
  g.label('13',9.88,1.671,46.672,.026,cream);
  for(let i=-1;i<=1;i++)g.box(9.88+.081*i,1.123,46.678,.034,.056,.022,steel);
  for(const dx of [-.14,.14])for(const y of [1.098,1.802])g.box(9.88+dx,y,46.68,.022,.022,.015,silver);
  g.floor(8,.013,47.87,3.12,1.87,0x667693);
}
function express(){
  const g=new SetMesh();
  for(const offset of [-7.8,7.8]){
    g.box(0,.258,offset,4.15,3.49,15.31,0xe9b958,.57);
    g.box(0,.64,offset,4.216,.41,15.33,0xe75539);
    g.box(0,3.68,offset,4.09,.293,15.32,0x7388a2);
    g.box(0,.025,offset,3.29,.473,14.76,ink);
    for(const x of [-2.099,2.099]){
      for(let k=-3;k<=3;k++){
        const z=offset+k*2.12;
        if(Math.abs(k)===2){
          g.box(x,1.07,z,.115,2.36,1.85,0x973b48);
          g.box(x,1.81,z,.16,1.221,1.46,0x122744);
          g.box(x,1.125,z,.186,2.27,.086,0x7a3043);
        }else{
          g.box(x,1.72,z,.075,1.59,1.886,ink);
          g.box(x,1.84,z,.114,1.35,1.659,0x73aebb,.51);
          g.box(x,3.03,z,.131,.125,1.61,0xfff3ba);
          g.box(x,1.89,z-.29,.123,.49,.631,0x343959);
          g.box(x,2.38,z-.29,.126,.371,.386,0x343959);
        }
      }
    }
  }
  for(const s of [-1,1]){
    g.box(0,1.69,15.48*s,3.84,1.57,.067,ink);
    g.box(0,1.88,15.53*s,3.448,1.13,.053,0x538896,.58);
    g.box(s*1.48,1.159,15.531,.73,.33,.113,0xfff2c7);
    g.box(s*1.48,1.159,-15.531,.73,.33,.113,red);
  }
  return g;
}
// Freight consist 07. The fighting space is fixed relative to the roof.
// Static carriage geometry and the two rails move as a single rigid unit.
function nightFreight(g,p){
  const blue=0x1e5989,paint=0xff5e30,light=0xffc469;
  for(const side of [-1,1]){
    const x=2.98*side;
    for(let i=0;i<4;i++){
      const z=6.125+i*12.25;
      const c=(i+(side>0?1:0))%2===0?blue:0x263756;
      g.box(x,-4.53,z,5.91,4.33,12.04,c);
      g.box(x,-.205,z,5.94,.19,12.031,0x556881);
      g.box(x,-.021,z,5.88,.021,12.16,i%2?0x3d506a:0x425875);
      g.box(x,-4.37,z,6.02,.36,11.99,paint);
      g.box(x,-1.21,z,6.01,.13,12.009,p.neon);
      g.box(x,-5.23,z,3.41,.72,10.95,ink);
      for(const a of [-1,1]){
        g.box(x,-5.46,z+a*4.3,4.9,.99,2.48,ink);
        g.box(x,-5.27,z+a*4.3,5.02,.34,1.51,steel);
      }
      for(let h=-2;h<=2;h++){
        const zz=z+2.1*h;
        g.box(side*5.99,-2.93,zz,.087,1.09,1.69,ink);
        g.box(side*6.05,-2.82,zz,.068,.871,1.53,pick(zz)>.37?light:0x598eae);
        g.box(side*6.1,-2.83,zz,.052,.92,.082,c);
        g.floor(x,.009,zz,5.73,.059,0x263958);
        g.floor(side*5.46,.019,zz,.19,1.61,gold);
        g.floor(side*.63,.019,zz,.118,1.01,p.neon);
      }
      g.label('07',side*6.034,-1.59,z+4.31,.075,cream,side);
      g.box(x,-.055,z+6.104,5.99,.058,.34,ink);
      for(let h=0;h<6;h++)g.floor(side*(.49+h),.025,z+6.104,.52,.21,steel);
      for(const a of [-1,1]){
        const hz=z+5.29*a;
        g.floor(side*3.21,.017,hz,1.87,.839,0x273d55);
        for(let k=-3;k<=3;k++)g.floor(side*3.21+.21*k,.021,hz,.079,.705,steel);
      }
    }
    // The two trains share a covered centre catwalk.
    g.box(side*.167,-.39,24.5,.347,.396,49.01,0x233249);
    g.box(side*.251,.008,24.5,.054,.016,49,gold);
    for(const front of [-1,1]){
      const z=front===1?49.1:-.1;
      g.box(x,-4.92,z,5.47,4.3,.86,0x203653);
      g.box(x,-4.2,z+.48*front,5.11,2.24,.382,paint);
      g.box(x,-2.112,z+.55*front,4.46,1.27,.156,ink);
      g.box(x,-1.986,z+.66*front,3.98,.863,.16,0x6faacb);
      g.box(x,-2.13,z+.79*front,.185,1.36,.176,ink);
      g.box(x,-3.67,z+.77*front,4.78,.175,.28,cream);
      for(const s of [-1,1]){
        g.box(x+s*1.79,-3.32,z+.79*front,.79,.62,.26,ink);
        g.box(x+s*1.79,-3.21,z+.96*front,.578,.343,.156,front>0?cream:red);
      }
    }
  }
  rail(g,11.96,49,.021,3.04);
  // The driver can reach the brake from either side of the centre strip.
  for(const z of [0,49]){
    g.box(0,1.17,z,11.86,.066,.097,steel);
    for(const dx of [-4,-2,2,4])g.box(dx,0,z,.114,1.22,.114,steel);
  }
  g.box(0,0,47.52,1.186,1.25,.439,ink);
  g.box(0,1.25,47.52,1.186,.891,.439,0x355278);
  g.box(0,1.41,47.287,1.09,.593,.046,ink);
  g.label('STOP',0,1.716,47.242,.064,cream);
  for(const x of [-.531,.531])g.box(x,.03,47.285,.086,1.26,.092,paint);
}
// Wrap repeatable sections beyond the fog boundary. All four tiles reuse a
// single mesh. No field of per-frame rail objects and no disposal on loops.
function viaduct(show,root,p,camera){
  const g=new SetMesh(),size=84;
  g.floor(0,-31,size/2,196,size,0x173553);
  g.box(0,-7.87,size/2,15.18,1.48,size,ink);
  for(const s of [-1,1]){
    for(const i of [1.39,4.57])g.box(s*i,-6.38,size/2,.213,.41,size,0x75849a);
    g.box(s*7.43,-7.48,size/2,.42,2.24,size,0x832f43);
    for(let i=0;i<42;i++)g.box(s*3.21,-6.57,i*2,6.37,.21,.49,steel);
    for(let i=0;i<6;i++){
      const z=i*14;
      g.box(s*8.13,-12.96,z,.781,20.89,.816,0xb93d39);
      g.box(s*8.13,1.72,z,.855,.23,.889,0xff7847);
      g.box(s*8.13,2.18,z,.867,.18,.871,cream);
      g.beam(s*8.13,7.77,z,s*8.13,-5.2,z+14,.42,0x772844);
      g.beam(s*8.13,7.78,z,s*5.26,5.41,z,.34,0xe7624e);
      g.box(s*5.36,5.17,z,.46,.45,.37,gold);
      g.box(s*5.36,4.97,z,.48,.21,.38,cream);
      g.box(s*3.96,7.42,z,8.32,.592,.626,0xc55247);
      g.box(s*8.13,7.48,z+7,.41,.411,14,0xdb574a);
      if(i%3===0){
        g.box(s*7.01,-31,z,3.23,24,3.77,steel);
        g.box(s*6.31,-12.2,z,3.73,4.73,4.21,0x354361);
      }
    }
    for(let i=0;i<23;i++){
      const seed=i*3.719+s*5,x=(26+pick(seed)*43)*s,z=2+i*3.55;
      const h=14+pick(seed+8.5)*31;
      g.box(x,-30.98,z,6.31,h,5.92,i%3?p.near:0x29264a);
      if(i%3===0){
        g.box(x,h-30.98,z,2.4,1.11,3.6,ink);
        g.box(x,h-29.87,z,.154,3.01,.142,ink);
        g.box(x,h-26.85,z,.37,.34,.33,red);
      }
      for(let row=1;row<=6;row++){
        const y=h-30.98-row*2.26;
        g.box(x-s*3.2,y,z,.131,.66,4.27,pick(seed+row)>.77?0xf1a253:0x477caf);
        g.box(x,y,z-2.976,4.51,.67,.084,row%2?p.glint:p.tower);
      }
    }
  }
  const tile=show(g,'Viadukt'),tiles=[tile];
  for(let i=0;i<3;i++){
    const copy=tile.clone();root.addChild(copy);tiles.push(copy);
  }
  return (r,frame,b,t)=>{
    const travel=frame.preview?frame.time*expressSpeed:r.track;
    const offset=(r.stillCuts?.18:1)*travel%size;
    const eye=camera.getPosition(),forward=camera.forward;
    for(let i=0;i<tiles.length;i++){
      const z=(i-1)*size-offset,d=z+size*.5-eye.z;
      // Bound the projection of the entire 196 × 52 × 84 box. Even at
      // oblique angles a truss will never pop in at the edge of the view.
      const reach=98*Math.abs(forward.x)+26*Math.abs(forward.y)+size*.5*Math.abs(forward.z);
      const front=d*forward.z-eye.x*forward.x-(eye.y+5)*forward.y;
      const on=Math.abs(d)<size*.5+99&&front+reach+3>0;
      const tile=tiles[i];
      if(tile.enabled!==on)tile.enabled=on;
      if(on)tile.setPosition(0,0,z);
    }
    const pull=frame.outro?.pull??0;
    const open=r.cine?.kind==='twist'?Math.min(1,r.cine.elapsed/.6):r.twist?1:0;
    for(const s of [-1,1])b.box(s*(.214+.251*open),1.11,47.147,.424,.538,.088,steel);
    b.box(0,1.405,47.14,.738,.066,.105,open===1?aqua:red);
    if(open>.4){
      const y=1.275-.369*pull;
      b.beam(0,.973,47.02,0,y,46.82,.099,ink);
      b.box(0,y,46.81,.755,.124,.14,red);
      b.box(0,y+.041,46.78,.336,.046,.125,gold);
    }
    if(pull>0)for(let k=0;k<34;k++){
      const u=(t*2.31+pick(6*k))%1,s=k%2?1:-1;
      b.beam(s*5,-5.32,48.56-u*6.24,s*(5+u*1.22),-5.31+u*1.66,47.29-u*6.8,.072,k%3?gold:cream);
    }
  };
}
function boat(){
  const g=new SetMesh();
  g.box(0,0,0,5.05,1.21,3.47,0x21455e);
  g.box(0,.98,0,5.8,.42,3.61,cream);
  g.box(0,1.37,0,4.7,.29,3.23,red);
  g.box(-.81,1.65,.31,2.61,1.38,2.19,0x345b74);
  g.box(-.81,3.02,.31,3.1,.21,2.53,cream);
  for(const s of [-1,1]){
    for(let j=-1;j<=1;j++){
      g.box(-.81+.76*j,2.12,.31+1.111*s,.673,.694,.081,0x78bdd6);
      g.box(-.81+.76*j,2.14,.31+1.16*s,.611,.327,.042,0x50779d);
    }
    g.box(-.81+1.32*s,2.12,.31,.071,.68,1.79,0x7cc8df);
    for(let i=0;i<3;i++){
      g.box(-2.22+2.2*i,1.071,1.805*s,.365,.439,.165,ink);
      g.box(-2.22+2.2*i,1.16,1.891*s,.213,.24,.069,0x46687c);
    }
    for(let i=0;i<8;i++){
      const angle=i*PI/4;
      g.box(-1.71+.282*cos(angle),2+.28*sin(angle),.32+1.24*s,.18,.198,.139,i%2?cream:0xff6537);
    }
  }
  g.box(-2.36,1.66,-.623,.32,.823,.39,ink);
  g.box(-2.36,2.491,-.623,.31,.179,.38,gold);
  g.box(2.28,1.66,.024,.073,.4,2.98,silver);
  g.box(2.28,2.058,.024,.129,.081,3.082,cream);
  g.box(-1.21,3.21,0,.062,1.28,.062,ink);
  g.box(-1.21,4.446,0,.145,.136,.145,red);
  g.label('09',1,1.185,-1.823,.072,ink);
  return g;
}

function dock(g,r,p){
  g.floor(0,-1.53,30,212,212,0x394565);
  for(let k=0;k<423;k++){
    const x=(pick(k+.74)-.5)*105,z=pick(k*3.22)*92-6;
    g.floor(x,-1.508,z,1.61+pick(k+5.42)*3.75,.21,k%5===0?0xb47971:0x525982);
  }
  rail(g,r.site.width,r.site.length,0);
  for(const x of [-16,16]){
    for(const z of [6,18,32,41]){
      g.box(x,0,z,.394,4.33,.395,0x754246);
      g.box(x,4.331,z,.882,.142,.525,ink);
      g.box(x,4.023,z,.729,.31,.51,0xffcb72);
      g.box(x,1.39,z,.44,.48,.441,gold);
    }
  }
  for(let j=0;j<4;j++){
    const x=j===0?0:27*(j%2?1:-1),z=j?j*17:36;
    const h=j?17:13,span=j?8:18;
    for(const s of [-1,1]){
      const a=x+span*s;
      g.box(a,-1.6,z,1.339,h+1.6,1.44,0xc45533,.62);
      g.box(a,.35,z,1.43,.64,1.59,ink);
      for(let k=0;k<h-3;k+=3){
        g.box(a,k+1.35,z,1.44,.23,1.49,gold);
        g.beam(a-.269,k+1.59,z-.83,a+.269,k+3.1,z-.83,.143,gold);
      }
      g.beam(a,5,z,a-s*6,h,z,.61,0xc15a37);
      g.box(a,h+2.24,z,.203,1.52,.202,steel);
      g.box(a,h+3.76,z,.361,.357,.36,red);
    }
    g.plate(x,h,z,span*2+3,.68,2.46,0xc45432);
    g.plate(x,h+2.19,z,span*2+3,.36,2.39,gold);
    for(let i=-span;i<span;i+=2)g.beam(x+i,h+.62,z-1,x+i+2,h+2.14,z-1,.251,gold);
    g.plate(x-4,h-2.3,z,3.65,2.33,2.29,steel);
    g.box(x-4,h-1.91,z-1.17,3.17,1.36,.106,0x8dbcc3,.5);
  }
  g.plate(0,11.57,36,6.2,1.41,1.92,0x27374b);
  for(const x of [-17,17]){
    g.plate(x,-1.5,15.9,.84,12.56,.91,0x9c4542);
    g.beam(x,6.1,15.9,x*.74,10.3,15.9,.43,gold);
  }
  g.plate(0,10.57,15.9,35,.55,1.12,0xd66937);
  g.plate(.6,10.23,15.9,5.63,.35,1.21,ink);
  exitSign(g,0,12.22,34.969,'PIER 09',p,.164);
  g.box(0,0,30,.67,.79,.7,0xa25739);
  g.box(0,.795,30,.79,.25,.78,gold);
  g.box(0,1.07,30,.134,.357,.134,ink);
  g.box(0,1.389,30,.407,.188,.198,red);
  for(const x of [-3.89,3.89])g.box(x,-1.65,44.9,.55,2.67,.664,0x735045);
}
function helipad(g,r,p){
  rail(g,r.site.width,r.site.length,0);
  g.box(0,-52,r.site.length*.5,r.site.width,50,r.site.length,p.near);
  for(let i=0;i<60;i++){
    const a=i*PI/30;
    g.floor(cos(a)*5.95,.011,39+sin(a)*5.95,.61,.623,i%4===1?p.neon:cream);
  }
  g.floor(0,.006,39,4.51,.72,cream);
  for(const s of [-1,1]){
    g.floor(s*2.12,.007,39,.68,6.7,cream);
    for(let z=2;z<r.site.length;z+=6){
      g.box(17.386*s,.075,z,.27,.549,.275,ink);
      g.box(17.386*s,.624,z,.27,.137,.258,p.neon);
    }
    g.box(17.629*s,.126,27,.28,8.4,.279,steel);
    g.box(17.634*s,8.49,27,.512,.357,.514,red);
    g.beam(17.63*s,8.4,27,17.63*s,.3,19,.074,silver);
    g.beam(17.63*s,8.4,27,17.63*s,.3,35,.074,silver);
  }
  for(const z of [.143,46.921]){
    g.box(0,0,z,35,.56,.21,steel);
    g.box(0,.43,z,34.94,.057,.245,p.neon);
  }
  // The luminous backboard is outside the walkable roof.
  for(const x of [-6.2,6.2])g.box(x,-1.5,47.66,.381,6.1,.377,ink);
  g.plate(0,2.17,47.8,15.53,3.47,.63,0x291f47);
  g.label('LICHTBRUCK',0,3.91,47.446,.331,0xff9fe7);
  for(const y of [2.37,5.37])g.box(0,y,47.438,15.09,.064,.064,0x7bf2ff);
}
function coastalBridge(g,r,p){
  const pine=0x18505c,jade=0x33828b;
  g.floor(0,-11,27,150,139,0x245166);
  for(let n=0;n<154;n++){
    const x=pick(n+1)*119-59;
    if(Math.abs(x)<16)continue;
    g.floor(x,-10.95,pick(n*5)*110-28,1.7+pick(n*.67)*4.5,.21,n%5?0x447088:0xe89278);
  }
  for(const side of [-1,1]){
    const x=side*(r.site.width*.5+.34);
    g.box(x,-2,27,1.1,2.91,54,pine);
    g.box(x,.91,27,1,.18,54,cream);
    g.box(x,1.5,27,.21,.16,54,jade);
    for(let i=0;i<18;i++){
      const z=1.5+3*i;
      g.box(x,.92,z,.24,.68,.24,steel);
      g.box(x-side*.56,.44,z,.076,.15,.46,i%2?gold:aqua);
      g.floor(side*6.9,.016,z,.113,1.67,cream);
      if(z<46)g.floor(side*.18,.016,z,.105,2.99,gold);
    }
    for(const z of [12,39]){
      g.box(x,-11,z,2.54,29,2.55,pine);
      g.box(x,13.78,z,2.78,1.03,2.67,jade);
      g.box(x,18,z,1.14,1.64,1.15,ink);
      g.box(x,19.64,z,.59,.45,.6,red);
      for(const offset of [-1,1])g.box(x-1.3*side,.02,z+offset*.83,.19,13.52,.22,0x49c4af);
      for(const d of [-1,1]){
        const from=x*1.06;
        for(let i=1;i<=5;i++){
          const Z=z+d*i*2.47;
          g.beam(from,17.25-i*.63,z,from,.88,Z,.106,0xf6ba96);
          g.box(from,1,Z,.37,.46,.51,jade);
        }
      }
    }
    for(const z of [3,24,46]){
      g.box(x,0,z,.28,7.79,.27,steel);
      g.beam(x,7.6,z,x-2.5*side,8.5,z,.24,jade);
      g.box(x-2.68*side,8.17,z,1.63,.3,.37,cream);
    }
    g.floor(side*1.3,.02,50,.5,4.38,cream);
    g.floor(side*3.71,.016,50,.16,7.48,gold);
    g.floor(0,.015,50+side*3.67,7.45,.16,gold);
    g.box(side*12.95,4.1,6.39,5.7,.33,4.91,0x266573);
  }
  g.floor(0,.02,50,2.11,.56,cream);
  for(const z of [12,39]){
    g.box(0,13.76,z,34.87,1.11,1.21,pine);
    g.box(0,13.8,z-.62,33.8,.14,.12,0x60dacc);
    for(const side of [-1,1])g.beam(16.5*side,10.1,z,12.6*side,14,z,.65,jade);
    g.box(0,10.1,z,13.4,3.86,.51,jade);
    g.box(0,10.23,z-.26,13.13,3.57,.09,0x152336);
    g.label(z===12?'INVER':'H  01',0,12,z-.33,.55,z===12?cream:aqua);
  }
  for(let i=0;i<22;i++)g.box(i*1.53-16.05,.14,.08,1.54,.93,.27,i%2?red:cream);
}

function helicopter(rescue=false){
  const g=new SetMesh();
  g.plate(0,-.62,.25,2.68,1.71,4.31,rescue?0x1f797d:0x272d46);
  if(rescue){
    g.plate(0,.238,5.3,.89,.84,1.02,gold);
    g.plate(0,.208,7.342,.51,2.1,1.27,0x26808a);
    g.box(0,-.4,-2.71,1.22,.18,.14,gold);
    // Reinforced handhold below the port skid, facing the landing mark.
    for(const z of [-.94,.3])g.box(-1.224,-1.73,z,.094,.53,.105,steel);
    g.box(-1.224,-1.79,-.32,.129,.118,1.37,gold);
    g.box(0,-.636,.21,1.88,.06,.319,aqua);
    g.box(0,-.633,.21,.33,.063,1.86,aqua);
    // Stable teal identification from nose, side and underside. Police
    // vehicles use red/blue strobes, Tobi keeps the same rescue signal.
    for(const side of [-1,1]){
      g.box(side*1.37,.04,1.806,.082,.77,.84,ink);
      g.box(side*1.421,.335,1.806,.031,.174,.671,aqua);
      g.box(side*1.421,.087,1.806,.035,.667,.179,aqua);
    }
    g.box(0,-.35,-2.739,1.269,.443,.039,ink);
    g.label('TOBI',0,-.123,-2.766,.073,aqua);
  }
  g.plate(0,-.381,-1.89,2.17,1.37,1.59,0x2d3e5a);
  g.plate(0,.144,-1.956,2.222,.9,1.533,0x71b3c7);
  g.box(0,.116,-2.717,.163,.963,.18,ink);
  if(rescue){
    // Tobi behind the left windscreen. A headset and a gloved hand
    // distinguish him from the police pilots even with audio muted.
    g.box(-.547,.163,-2.741,.861,.821,.03,0x223956);
    g.box(-.547,.215,-2.759,.518,.363,.042,0x106461);
    g.box(-.552,.547,-2.781,.394,.391,.076,0xbd754d);
    g.box(-.552,.871,-2.79,.477,.121,.095,ink);
    g.box(-.552,.731,-2.831,.417,.096,.033,ink);
    g.box(-.552,.78,-2.857,.379,.012,.013,aqua);
    for(const side of [-1,1])g.box(-.552+side*.226,.658,-2.79,.064,.183,.091,gold);
    g.beam(-.398,.296,-2.847,-.25,.521,-2.847,.125,ink);
    g.box(-.25,.507,-2.827,.162,.15,.087,ink);
  }
  g.plate(0,1.072,.624,1.86,.457,2.773,ink);
  g.box(0,1.529,.322,.242,.781,.242,silver);
  g.plate(0,.26,4.81,.831,.812,5.31,0x2d354d);
  g.plate(0,.213,7.342,.44,2.12,1.24,0x2b3149);
  g.plate(0,.65,6.69,2.917,.189,.912,0x32435a);
  g.box(0,2.31,7.334,.312,.225,.287,red);
  for(const s of [-1,1]){
    g.plate(1.347*s,.163,-.04,.098,.767,2.08,0x6293b3);
    g.box(1.37*s,.084,0,.13,.939,.152,ink);
    g.box(s*1.34,-.262,.14,.073,.216,3.04,rescue?gold:red);
    g.box(s*(rescue?.893:.64),-.232,-2.69,rescue?.29:.468,.283,.093,rescue?aqua:0xffe699);
    g.plate(1.224*s,-1.346,-.11,.152,.16,4.454,ink);
    for(const z of [-1,1])g.box(s*1.181,-1.26,z,.124,.716,.137,steel);
  }
  return g;
}
function rotor(){
  const g=new SetMesh();
  g.plate(0,0,0,13.34,.121,.352,ink);
  g.plate(0,.027,0,.359,.123,13.34,ink);
  for(const s of [-1,1]){
    g.plate(s*6.5,0,0,.42,.124,.365,gold);
    g.plate(0,.027,s*6.5,.368,.126,.421,gold);
  }
  return g;
}

function cruiser(g,x,z){
  g.box(x,.304,z,5.34,.601,2.43,0xe6dede,.62);
  g.box(x,.562,z,5.26,.218,2.46,0x34599b);
  g.box(x,.852,z,4.997,.145,2.414,0x3b5076);
  g.box(x-.142,.997,z,2.88,.612,2.079,0x5790a4,.41);
  g.box(x-.159,1.573,z,2.893,.14,2.122,0x29334c);
  g.box(x,1.711,z,.427,.133,1.717,ink);
  for(const s of [-1,1]){
    for(const k of [-1,1]){
      g.box(x+s*1.745,.019,z+k*1.068,.828,.816,.438,0x201f34);
      g.box(x+s*1.745,.144,z+k*1.09,.524,.483,.441,steel);
      g.box(x+s*1.745,.244,z+k*1.121,.261,.26,.418,0x8c98af);
      g.box(x+s*2.605,.59,z+k*.866,.173,.288,.594,s<0?0xff4937:cream);
      g.box(x+s*1.183,.97,z+k*1.003,.126,.613,.142,0x243048);
    }
    g.box(x-.165,.934,z+s*1.047,.181,.682,.084,ink);
    g.box(x-.13,.799,z+s*1.241,2.186,.054,.052,gold);
    g.box(x,1.841,z+s*.491,.396,.154,.649,s<0?0xed2841:0x269aff);
    g.box(x+s*2.58,.289,z,.229,.178,2.412,0x283049);
  }
  g.label('POLIZEI',x,.682,z-1.246,.041,cream);
}
function armoredVan(g){
  const paint=0x343954,mid=0x485477,glass=0x162438;
  g.plate(0,.281,0,5.62,.41,2.16,ink);
  g.plate(-.13,.662,0,5.37,1.37,2.19,paint);
  g.plate(-.563,1.98,0,4.53,.49,2.15,mid);
  g.plate(2.14,1.43,0,1.17,.32,2.14,mid);
  g.plate(-.53,2.466,0,4.72,.146,2.23,ink);
  // Glazed cab, armoured split shutters and recessed headlamps.
  g.box(1.787,1.756,0,.19,.593,1.93,glass);
  for(const s of [-1,1]){
    g.box(1.9,2.159,s*.503,.063,.074,.773,0x689ebb);
    g.box(1.937,1.756,s*.479,.121,.598,.079,paint);
    g.box(2.72,1.08,s*.763,.13,.301,.375,ink);
    g.box(2.81,1.17,s*.763,.081,.151,.31,cream);
    g.box(2.89,.74,s*.903,.122,.39,.122,steel);
    g.box(2.91,.77,s*.728,.14,.105,.177,gold);
    g.box(-2.85,.985,s*.86,.11,.42,.218,red);
    g.box(1.311,1.773,s*1.118,.883,.542,.073,glass);
    g.box(1.273,2.14,s*1.164,.767,.048,.048,0x6796ae);
    g.box(1.742,1.874,s*1.252,.139,.274,.184,ink);
    g.box(-1.145,1.16,s*1.142,3.19,.906,.106,steel);
    g.box(-1.145,1.373,s*1.216,2.46,.444,.063,ink);
    for(let i=0;i<4;i++)g.box(-2.417+i*.714,2.096,s*1.11,.46,.14,.074,glass);
    g.box(-.123,1.88,s*1.148,.068,.521,.092,mid);
    g.box(-.36,1.06,s*1.19,4.28,.095,.123,0xdf9854);
    for(const x of [-1.914,1.96]){
      g.box(x,.156,s*1.054,.975,.857,.392,ink);
      g.box(x,.057,s*1.042,.742,1.036,.377,ink);
      g.box(x,.273,s*1.262,.58,.562,.084,steel);
      g.box(x,.372,s*1.314,.384,.357,.036,ink);
      g.box(x,.472,s*1.346,.179,.169,.042,silver);
    }
  }
  g.label('ZOLL 50',-1.145,1.598,-1.253,.071,cream);
  g.box(2.766,.815,0,.21,.553,1.18,glass);
  for(let i=-2;i<=2;i++)g.box(2.891,.826,.206*i,.056,.47,.077,steel);
  g.box(2.91,.668,0,.106,.136,1.84,steel);
  g.box(1.17,2.566,0,.426,.221,1.63,ink);
  g.box(-1.16,2.567,0,1.34,.24,1.22,ink);
  g.box(-1.16,2.798,0,.98,.393,.84,mid);
  g.box(-2.41,2.56,-.74,.04,1.06,.041,ink);
}
// A former long-distance exchange. Polished dark stone, copper crossties,
// an amber phone and rows of glass relays give this room its own silhouette.
const jade=0x17423d,brass=0xcc9453,mint=0x82f7bd,malachite=0x0d282d;
function exchange(g,r,p){
  const l=r.site.length,w=r.site.width;
  // The projecting door handle is 0.62 m in front of the backing slab.
  // Leave the whole camera envelope free when the lens hugs a wall.
  for(const z of [-.68,l+.56]){
    g.box(0,-.25,z,w+1.32,7.87,.46,malachite);
    g.floor(0,-.004,z<0?-.286:l+.29,w+1.18,.6,p.base);
    const side=z>0?1:-1;
    for(let i=-9;i<=9;i++){
      g.box(1.15*i,.16,z-.269*side,1.09,6.95,.097,i%2?0x214642:0x163a36);
      for(let k=0;k<7;k++){
        g.box(1.15*i,.28+.94*k,z-.322*side,.91,.031,.029,0x497464);
      }
    }
    g.box(0,3.91,z-.39*side,13.64,2.25,.17,0x091c20);
    for(const y of [3.91,6.07])g.box(0,y,z-.485*side,13.68,.079,.037,brass);
    if(side>0){
      g.label('KNOTEN 09',0,5.17,z-.51,.261,mint);
      g.label('VERMITTLUNG',0,4.32,z-.51,.062,brass);
    }else{
      for(const s of [-1,1]){
        g.box(1.03*s,0,z+.43,1.96,3.45,.245,0x12282c);
        g.box(1.03*s,1.37,z+.56,1.52,1.62,.083,jade);
        g.box(.24*s,.79,z+.59,.063,.78,.061,brass);
      }
    }
  }
  g.box(0,7.37,l*.5,w+1.2,.41,l+1.5,0x091a21);
  for(let i=0;i<11;i++){
    const z=1.96+i*3.93;
    g.box(0,7.13,z,w,.24,.31,jade);
    g.box(0,7.04,z,w,.08,.076,brass);
    for(const side of [-1,1]){
      const x=side*3.2;
      g.box(x,6.97,z,5.6,.17,3.3,0x2d6055);
      g.box(x,6.88,z,5.3,.11,3.12,0x438170);
      g.box(x,6.81,z,4.87,.09,2.84,0x95e5b7);
      for(let i=-1;i<=1;i++)g.box(x+i*1.3,6.77,z,.09,.08,2.86,0x387664);
    }
    for(let k=-2;k<=2;k++){
      const xx=-.19+k*1.32,zz=z+.21+.17*pick(i*5+k);
      g.floor(xx,.003,zz,1.06,2.37,k===1?0x366454:0x285149);
      for(let j=0;j<4;j++)g.floor(xx+.18,.005,zz+pick(i*13+j)*2-.98,.95,.045,p.road);
    }
  }
  for(const side of [-1,1]){
    const x=side*(w/2+.54);
    g.box(x,-.24,l*.5,.48,7.73,l+1.42,jade);
    g.floor(side*(w/2+.19),-.006,l*.5,.42,l+1.2,p.base);
    for(let j=0;j<16;j++){
      const z=1.35+j*2.69;
      g.box(x-side*.27,.11,z,.111,6.67,2.58,0x122929);
      g.box(x-side*.34,3.41,z,.083,2.66,2.39,0x336457);
      for(let n=0;n<7;n++)g.box(x-side*.395,3.49,z-.91+n*.31,.06,2.5,.144,n===5?0x6dbb83:0x1e4941);
      g.box(x-side*.42,1.77,z,.081,.094,2.68,brass);
    }
    for(const y of [0,3.28,6.92]){
      g.box(x-side*.29,y,l*.5,.38,.13,l,0x161f28);
      g.box(x-side*.42,y+.13,l*.5,.17,.034,l,brass);
    }
    for(const d of [-.1,.1])g.floor(side*6+d,.007,l*.5,.062,l,brass);
    for(let z=2;z<l;z+=2.64){
      g.floor(side*5.62,.006,z,.26,.28,mint);
      g.floor(side*6.5,.006,z,.22,.93,0x38695d);
    }
    for(let z=3;z<l;z+=8){
      g.box(side*8.33,5.82,z,6.36,.67,.157,0x102a2a);
      g.box(side*8.33,5.82,z-.079,6.36,.044,.04,brass);
      g.label(z%3?'WESTKAI':'09 - 09',side*8.35,6.17,z-.094,.093,mint);
    }
  }
}
function exchangeProp(g,w){
  const {x,z,w:a,d:b,h,kind}=w;
  if(kind==='pillar'){
    g.box(x,0,z,a,h,b,0x183b39);
    for(const side of [-1,1]){
      g.box(x,.37,z+side*.641,.87,5.87,.057,0x244e43);
      g.box(x,.56,z+side*.679,.46,4.8,.041,malachite);
      g.box(x,1.99,z+side*.711,.12,2.94,.043,mint);
    }
    for(const y of [0,.19,5.61,6.43,6.78]){
      g.box(x,y,z,a+.19,.17,b+.19,0x10262b);
      g.box(x,y+.17,z,a+.15,.059,b+.15,brass);
    }
    g.box(x,6.87,z,1.76,.53,1.76,0x1b3835);
  }
  if(kind==='rack'){
    g.box(x,0,z,a,h,b,0x0b1f25);
    const side=-Math.sign(x),X=x+side*.81;
    for(let n=-1;n<=1;n++){
      g.box(X,.06,z+1.24*n,.056,2.78,1.16,0x27544a);
      for(let j=0;j<8;j++){
        const y=.22+j*.31;
        g.box(X+side*.04,y,z+1.24*n,.07,.247,1.05,0x111f29);
        g.box(X+side*.105,y+.12,z+1.24*n+.27,.067,.056,.24,(j+n)%4?mint:red);
      }
    }
  }
  if(kind==='console'){
    g.box(x,0,z,a,.99,b,malachite);
    const line=x>0?terminals[0]:terminals[1];
    g.box(x,.16,z-.64,2.23,.56,.086,ink);
    g.label(x>0?'ROT':'BLAU',x,.44,z-.69,.079,line.color);
    for(const k of [-1,1])g.box(x+k*1.31,.13,z-.65,.17,.71,.1,line.color);
    for(let n=-1;n<=1;n++){
      g.box(x+n*.93,.92,z+.26,.84,.67,.59,0x6b9583);
      g.box(x+n*.93,1.04,z-.08,.73,.49,.17,0x0b2b27);
      if(n||x<0)for(let k=0;k<3;k++)g.box(x+n*.93-.09,1.14+.12*k,z-.18,.45-k*.12,.043,.036,n===0?line.color:k===2?mint:0x429c66);
      else{
        // Tiny cat on the rollback console, including the two green eyes.
        const rows=['1000001','1100011','1111111','1211121','1111111','0111110'];
        for(const [i,row] of rows.entries())for(let j=0;j<7;j++){
          if(row[j]!=='0')g.box(x+(j-3)*.064,1.399-.054*i,z-.18,.064,.054,.031,row[j]==='2'?mint:line.color);
        }
      }
      g.box(x+n*.93,.994,z-.387,.58,.07,.22,0xa9ae90);
    }
    g.box(x,.793,z-b*.5,.9*a,.043,.079,brass);
  }
  if(kind==='payphone'){
    g.box(x,0,z,a,h,b,0x8c252c);
    g.box(x,.176,z-.42,1.39,h-.29,.17,0xd0442e);
    g.box(x,.72,z-.54,1.12,1.46,.18,0x192834);
    g.box(x,2.31,z-.53,1.24,.39,.086,cream);
    g.label('TEL',x,2.51,z-.588,.058,0x9a2530);
    g.box(x+.19,1.76,z-.64,.52,.213,.055,mint);
    for(let j=0;j<4;j++)for(let i=0;i<3;i++)g.box(x+.014+.161*i,.92+j*.185,z-.66,.124,.14,.058,j===0?gold:silver);
    g.box(x,.107,z,1.63,.136,.99,ink);
  }
}
function exchangeLights(b,r,frame,now){
  const blink=!r.stillCuts&&sin(now*7.4)>0;
  if(r.team===3||r.cine?.kind==='twist')for(const line of terminals){
    const tint=r.connection&&r.connection!==line.id?0x27334a:line.color;
    const {x,z}=line;
    b.box(x,.762,z+.544,2.87,.059,.134,tint);
    b.box(x,.038,z-.32,2.81,.012,1.39,tint);
    b.box(x,.048,z-.32,2.73,.008,1.31,malachite);
    if(r.connection)continue;
    const y=2.28+(r.stillCuts?0:.083*sin(now*4));
    for(const s of [-1,1])b.beam(x,y,z+.73,x+s*.347,y+.33,z+.73,.098,tint);
    if(line.id==='blue'){
      b.box(x,y+.72,z+.73,.166,.544,.191,tint);
      b.box(x,y+.72,z+.73,.53,.152,.165,tint);
    }else{
      for(const n of [-.15,.15])for(const s of [-1,1])
        b.beam(x+.14+n,y+.72,z+.73,x-.076+n,y+.72+s*.219,z+.73,.102,tint);
    }
  }
  if(frame.outro?.phone!==false){
    const dz=r.stillCuts?0:sin(now*47)*.012;
    b.box(-.289,1.33,40.57+dz,.143,.693,.178,0x151726);
    for(const s of [-1,1])b.box(-.289,1.33+s*.29,40.53+dz,.228,.201,.261,0x3e4052);
    for(let i=0;i<9;i++)b.box(-.28-.088*sin(i*.44),1.05-i*.06,40.57,.033,.085,.034,ink);
  }
  b.box(0,2.89,41.19,.61,.12,.31,blink?red:cream);
  // Two tall flip boards echo the pulse of the old mechanical exchange.
  for(const side of [-1,1])for(let i=0;i<13;i++){
    const x=side*(3.12+i*.427),v=(i*4.13+(r.stillCuts?0:now)*(1.67+pick(i)))%5.1;
    for(let j=0;j<4;j++){
      const y=6.68-(v+5.1-j*.254)%5.1;
      b.box(x,y,42.878,.079+pick(i*7+j)*.161,.161,.041,j===0?cream:j===1?mint:0x439864);
    }
  }
}
function obstacle(g,w){
  const {x,z,w:a,d:b,h,kind,look}=w;
  if(['pillar','console','rack','payphone'].includes(kind))return exchangeProp(g,w);
  if(kind==='van'){armoredVan(g);return;}
  if(kind==='railwall'){
    g.box(x,0,z,a,h,b,steel);
    for(let i=0;i<9;i++){
      g.box(x,.24+i*.39,z-b/2-.039,a,.22,.122,i%2?gold:ink);
      g.box(x,1.96,z-b*.47+i*.679,a+.06,.24,.236,red);
    }
    return;
  }
  if(kind==='gate'){
    g.box(x,0,z,a,h,b,0x454b61);
    for(let j=0;j<17;j++)g.box(x,j*.243,z-.21,a,.033,.053,0x242535);
    g.box(x,1.1,z-.244,2.64,1.51,.093,ink);
    g.label('50',x,1.86,z-.305,.221,gold);
    for(const s of [-1,1])for(let i=0;i<4;i++){
      const xx=x+s*(1.81+i*.489);
      g.beam(xx-.16,.13,z-.24,xx+.151,.58,z-.24,.205,gold);
    }
    return;
  }
  if(kind==='load'){
    g.plate(x,0,z,a,h,b,0xc58022);
    for(const s of [-1,1]){
      for(let i=-1.97;i<2.1;i+=.43)g.box(x+i,.24,z+s*1.184,.112,1.74,.168,0xffb529);
      for(const y of [0,2.04])g.plate(x,y,z+s*1.163,a+.06,.147,.177,ink);
      g.box(x+s*2.16,0,z,.196,h+.03,b+.14,0x3a2c3b);
    }
    g.plate(x,.47,z-1.322,2.03,1.25,.14,ink);
    g.label('08',x,1.12,z-1.408,.168,cream);
    return;
  }
  if(kind==='car'){cruiser(g,x,z);return;}
  if(kind==='desk'||kind==='cabin')return;
  if(kind==='container'||kind==='lift'){
    const c=[0x369099,0xa33f40,0xdb6424,0x544c91][look];
    g.box(x,0,z,a,h,b,c,.54);
    g.floor(x,.014,z,a,b,0x30293e);
    for(const sign of [-1,1]){
      for(let i=-a*.5+.073;i<a*.5;i+=.432)
        g.box(x+i,.15,z+sign*b*.5,.085,h-.31,.089,c+0x080801,.53);
      for(let i=-b*.5+.075;i<b*.5;i+=.42)
        g.box(x+sign*a*.5,.15,z+i,.089,h-.31,.094,c+0x060603,.57);
      for(const y of [.035,h-.159]){
        g.box(x,y,z+sign*b*.5,a+.112,.152,.153,0x473949);
        g.box(x+sign*a*.5,y,z,.15,.151,b+.037,0x473949);
      }
    }
    g.plate(x,1.54,z-b/2-.091,Math.min(2.7,a*.88),.994,.098,ink);
    g.label(kind==='lift'?'09':'W'+(look+1),x,2.03,z-b/2-.15,.134,cream);
    return;
  }
  if(kind==='panel'||kind==='mast'){
    g.box(x,.03,z,a,h,b,0x353447,.54);
    for(const s of [-1,1]){
      g.box(x,h-1.059,z+s*b*.5,a*.89,.962,.069,gold);
      g.box(x,h-.945,z+s*b*.51,.84,.742,.098,0x7b342a);
      g.box(x,h-.774,z+s*b*.52,.526,.395,.121,0xffdb4b);
      g.box(x+s*a*.5,h-1.059,z,.055,.962,b*.87,gold);
      g.box(x+s*a*.51,h-.9,z,.061,.681,b*.61,red);
      g.box(x+s*a*.52,h-.799,z,.087,.43,.405,cream);
      for(let y=.241;y<h-1.16;y+=.143)g.box(x,y,z+s*b*.5,.813,.057,.051,ink);
      if(kind==='mast'){
        g.box(x+s*.38,h,z,.096,1.51,.095,steel);
        g.box(x+s*.38,h+1.45,z,.201,.16,.184,red);
      }
    }
    if(kind==='mast')g.box(x,h,z,.21,2.327,.2,ink);
    return;
  }
  if(kind==='crate'){
    g.box(x,0,z,a,h,b,0xa26954,.63);
    for(const sign of [-1,1]){
      for(const y of [.08,h-.222]){
        g.box(x,y,z+sign*b*.5,a,.147,.074,0xe3a26b);
        g.box(x+sign*a*.5,y,z,.067,.147,b,0xdf985f);
      }
      for(const s of [-1,1])g.box(x+s*(a*.5-.089),.011,z+sign*b*.5,.124,h,.121,0x734838);
      g.beam(x-.619,.28,z+sign*b*.5,x+.619,h-.23,z+sign*b*.5,.11,0xe2a26f);
    }
    return;
  }
  if(kind==='drum'){
    const base=Math.max(0,h-1.24);
    if(base){
      g.box(x,0,z,.914,base,.894,steel);
      g.box(x,.046,z,.93,base-.141,.925,ink);
      for(const side of [-1,1])g.box(x+side*.247,.046,z,.081,base-.141,.939,gold);
    }
    g.box(x,base,z,.76,1.229,.91,0xc13032);
    g.box(x,base+.042,z,.911,1.151,.756,0xd62f32);
    for(const y of [.098,.917])g.box(x,base+y,z,.951,.107,.95,ink);
    g.box(x,base+.348,z,.923,.436,.922,gold);
    g.box(x-.16,base+1.226,z-.152,.174,.047,.18,ink);
    for(const side of [-1,1]){
      const tip=z+.471*side;
      g.box(x,base+.396,tip,.345,.339,.018,ink);
      g.box(x,base+.432,tip+.014*side,.199,.135,.014,red);
      g.box(x-.038,base+.514,tip+.014*side,.123,.162,.014,red);
      g.box(x+.025,base+.478,tip+.022*side,.068,.123,.016,cream);
      g.box(x,base+.431,tip+.022*side,.128,.067,.016,gold);
    }
    return;
  }
  if(kind==='block'){
    g.box(x,0,z,a,h*.41,b,0x747887,.65);
    g.box(x,h*.4,z,a*.96,h*.6,b*.85,0xa8a7a2);
    g.box(x,h*.6,z,a*.963,h*.263,b*.881,ink);
    if(a>b)for(let k=-1.53;k<=1.53;k+=.403)g.box(x+k,h*.599,z,.206,h*.262,b*.891,gold);
    else for(let k=-1.53;k<=1.53;k+=.403)g.box(x,h*.599,z+k,a*.972,h*.262,.213,gold);
    return;
  }
  if(kind==='bench'){
    g.box(x,.39,z,a,.166,b,0xb87d5a);
    g.box(x,.55,z+.395,a,.51,.205,0xed9859);
    for(const s of [-1,1])g.box(x+1.15*s,0,z,.21,.414,.932,steel);
    return;
  }
  if(kind==='booth'){
    g.box(x,0,z,a,h,b,0x333e5b);
    g.box(x,1.9,z,a+.047,1.562,b+.061,0x6298a5,.36);
    for(const s of [-1,1])for(const k of [-1,0,1]){
      g.box(x+k*a*.48,1.88,z+s*b*.5,.157,1.601,.104,ink);
      g.box(x+s*a*.5,1.88,z+k*b*.48,.105,1.601,.146,ink);
    }
    g.box(x,3.663,z,a+.26,.439,b+.26,0x20243f);
    g.box(x,1.522,z,a+.047,.124,b+.047,gold);
    g.label('ZOLL',x,1.023,z-b*.5-.028,.141,cream);
    return;
  }
  if(kind==='vent'){
    g.box(x,0,z,a,h,b,steel,.53);
    g.box(x,h-.243,z,a+.13,.242,b+.13,silver);
    for(let y=.39;y<h-.34;y+=.183){
      for(const s of [-1,1]){
        g.box(x,y,z+b*s*.5,a-.35,.097,.08,ink);
        g.box(x+a*s*.5,y,z,.079,.084,b-.37,ink);
      }
    }
    g.box(x,.161,z,a+.047,.057,b+.054,0x77bde6);
    return;
  }
  if(kind==='vendor'){
    g.box(x,0,z,a,h,b,look===1?0xbc4e51:0x336398);
    g.box(x,1.074,z,a+.074,1.213,b-.26,0x162643);
    for(let i=-2;i<=2;i++)for(let j=0;j<3;j++)
      g.box(x,1.17+.377*j,z+i*.304,a+.108,.252,.126,(i+j)%3?cream:red);
    g.box(x,.284,z,a+.041,.301,1.292,ink);
    return;
  }
  g.box(x,0,z,a,h,b,silver,.47);
  g.box(x,0,z,a+.073,.82,b+.073,0x2d3a56);
  g.box(x,3,z,a+.042,1.163,b+.042,0x26436b);
  g.box(x,2.84,z,a+.05,.161,b+.05,aqua);
  g.label('13',x,3.57,z-b*.5-.039,.114,cream);
}

function warningCircle(b,x,z,radius,colour,t){
  for(let k=0;k<24;k++){
    const a=k*PI/12+t,c=a+.18;
    b.beam(x+sin(a)*radius,.059,z+cos(a)*radius,x+sin(c)*radius,.059,z+cos(c)*radius,.082,colour);
  }
  for(const dir of [-1,1]){
    b.box(x+dir*radius*.48,.055,z,radius*.74,.064,.107,colour);
    b.box(x,.055,z+dir*radius*.48,.107,.065,radius*.74,colour);
  }
}
function incidentArt(b,r,time){
  const h=r.hazard;
  const t=r.stillCuts?0:time;
  if(r.site.id==='werft'){
    const load=r.walls.find(w=>w.kind==='load');
    for(const side of [-1,1]){
      const x=load.x+1.87*side;
      const bottom=load.destroyed?9.63:load.lift+load.h;
      b.beam(x+.072*sin(t*2.67),bottom,load.z,x,10.45,load.z,.061,ink);
      b.box(x,bottom+.16,load.z,.381,.301,.36,gold);
      b.box(x,bottom+.38,load.z,.179,.138,.176,h?red:cream);
    }
  }
  if(!h||h.state==='rest')return;
  const {x,z}=h;
  if(h.kind==='express'){
    const side=Math.sign(x),along=r.cine?.kind==='alarm'?z+3.4*(1-r.cine.elapsed/r.cine.duration):z;
    const pulse=Math.sin(t*8)>.2;
    b.box(side*7.17,-.18,along,.37,11.98,.52,ink);
    b.box(side*7.17,1.46,along,.633,1.51,.64,0x923448);
    b.box(side*7.17,2.82,along,.628,.628,.781,pulse?cream:red);
    b.box(side*3.61,1.435,along,7.25,.365,.338,red);
    for(let i=0;i<7;i++){
      b.box(side*(i+.326),1.435,along,.446,.387,.361,cream);
      b.box(side*(i+.828),1.748,along,.16,.218,.179,pulse?gold:red);
    }
    b.box(side*3.43,2.38,along,2.03,1.03,.207,ink);
    for(const k of [-1,1])b.beam(side*3.43,2.084,along-.144,side*3.43+k*.591,2.623,along-.144,.179,gold);
    for(let i=1;i<r.site.length&&i<z;i+=1.61){
      b.box(x,.051,i,5.76,.026,.111,pulse?0xed4939:0xab3642);
      b.box(-x,.044,i,.69,.024,.117,aqua);
    }
  }else if(h.kind==='werft'){
    warningCircle(b,x,z,h.radius,h.body.lift<6?red:gold,0);
    for(let i=-2;i<=2;i++)b.box(x+i*.89,.051,z,.389,.033,2.43,0xbd632b);
  }else if(h.kind==='linie'){
    const side=Math.sign(x);
    const fuse=side*11.83;
    for(let i=0;i<3;i++){
      let px=fuse+(i-1)*.42,py=1.93;
      for(let j=1;j<=6;j++){
        const qx=fuse+(i-1)*.38+sin(t*17+i*8.7+j*1.78)*.39-j*side*.16,qy=1.93-j*.297;
        b.beam(px,py,48.037,qx,qy,48.037,.074,j%2?aqua:0xe5faff);
        px=qx;py=qy;
      }
    }
    for(let i=0;i<19;i++){
      const f=(i*.57+t*1.29)%1;
      const m=fuse+sin(i*4.23)*1.73*f;
      b.box(m,1.75+(i%4)*.35*f-f*f*2.2,48-f*1.33,.049,.127,.058,i%3?gold:cream);
    }
    b.box(x,.083,z,12.1,.093,.107,aqua);
    let y=.27;
    for(let i=0;i<24;i++){
      const xx=x-6+i*.5;
      const v=.37+.183*sin(i*8.48+t*17)+.051*sin(i*2+t*23);
      b.beam(xx,y,z,xx+.5,v,z,.074,0x81edff);
      b.beam(xx,.18+y*.95,z+.08,xx+.5,.18+v*.95,z+.08,.038,0x318aff);
      b.box(xx,.062,z,.35,.021,.55,0x427cce);
      y=v;
    }
    for(let i=0;i<17;i++){
      const f=(i*.349+t*.812)%1;
      b.box(x+side*(pick(i+2)-.5)*11,.23+f*1.05,z+.114+f*.37,.048,.119,.048,cream);
    }
  }else if(h.kind==='dach'){
    const current=airSource(time),scan=h.state==='scan';
    const colour=scan?gold:red;
    warningCircle(b,x,z,h.radius,colour,t*.7);
    if(scan){
      for(let i=0;i<4;i++){
        const a=i*PI*.5+t*.7;
        b.beam(current.x,current.y,current.z-1.56,x+sin(a)*1.46,.07,z+cos(a)*1.46,.031,0xffde91);
      }
    }else if(h.state==='locked'){
      b.beam(current.x,current.y,current.z-1.37,x,.15,z,.039,red);
      warningCircle(b,x,z,h.radius*Math.max(0,1-(r.time-h.start-1.36)/1.32),cream,0);
    }else{
      const o=h.source,q=h.impact,f=Math.min(1,(r.time-h.start-2.68)/.57);
      for(let k=0;k<11;k++){
        const a=Math.max(0,f-k*.032),size=.126+.026*k;
        b.box(o.x+(q.x-o.x)*a,o.y+(q.y-o.y)*a,o.z+(q.z-o.z)*a,size,size,size,
          k<2?cream:k<4?gold:k<6?red:0x907c83);
      }
    }
  }else{
    const w=h.body;
    for(const s of [-1,1]){
      const col=sin(t*7)*s>0?0x3785fb:0xc9223c;
      b.box(w.x+1.176,2.84,w.z+s*.574,.347,.223,.456,col);
      b.box(w.x+1.173,2.934,w.z+s*.581,.177,.077,.31,cream);
    }
    if(h.state!=='parked'){
      for(let i=-10;i<=10;i++){
        for(const s of [-1,1])b.box(i*2,.054,w.z+1.56*s,1.33,.045,.114,gold);
        if(i%2===0){
          const v=(t*3)%2;
          b.beam(i*2+v,.074,w.z,i*2+v-.63,.074,w.z+.72,.131,cream);
          b.beam(i*2+v,.074,w.z,i*2+v-.63,.074,w.z-.72,.131,cream);
        }
      }
    }
    const target=h.target||r;
    const theta=h.state==='parked'?Math.atan2(target.x-w.x+1.16,target.z-w.z):PI/2;
    const muzzleX=w.x-1.16+sin(theta)*1.66,muzzleZ=w.z+cos(theta)*1.66;
    b.beam(w.x-1.16,2.99,w.z,muzzleX,2.87,muzzleZ,.17,ink);
    b.box(muzzleX,2.87,muzzleZ,.27,.215,.269,h.target?red:steel);
    if(h.target){
      b.beam(muzzleX,2.87,muzzleZ,target.x,target.y,target.z,.039,red);
      if(h.left<5)b.box(muzzleX,2.87,muzzleZ,.366,.463,.396,gold);
    }
  }
}
function looseObjects(b,r,time){
  const t=time;
  incidentArt(b,r,time);
  for(const o of [...r.supplies,...r.drops]){
    if(o.used)continue;
    const {x,z,kind}=o,health=kind==='health',col=health?0x21c48c:kind==='armor'?0x518fea:0xfba934;
    b.box(x,.227,z,.78,.453,.58,0x233143);
    b.box(x,.418,z,.84,.117,.63,col);
    b.box(x,.264,z,.136,.184,.62,silver);
    const h=.889+sin(t*2.61+x)*.063;
    if(health){
      b.box(x,h,z,.468,.139,.45,aqua);
      b.box(x,h,z,.143,.452,.144,aqua);
    }else{
      for(let i=-1;i<=1;i++)b.box(x+i*.13,h,z,.086,.304,.174,col);
    }
  }
  for(const e of r.targets){
    if(e.done||e.kind!=='case')continue;
    b.box(e.x,.316,e.z,.97,.612,.411,ink);
    b.box(e.x,.283,e.z,1.01,.094,.435,gold);
    b.box(e.x,.687,e.z,.38,.131,.086,silver);
    b.box(e.x,.627,e.z,.209,.099,.09,ink);
  }
  if(r.site.id==='posten'){
    for(const w of r.walls){
      if(w.kind!=='car'||w.destroyed)continue;
      const sign=sin(t*8+w.z)>0?1:-1;
      const tone=sign===1?0x2aa4ff:0xff2942;
      b.box(w.x,1.935,w.z+sign*.478,.417,.226,.711,tone);
      b.box(w.x,1.981,w.z+sign*.459,.436,.093,.669,cream);
      for(let k=0;k<6;k++)
        b.box(w.x+.32*cos(k+w.z),.017,w.z+sign*(1.47+.223*k),1.82-.206*k,.009,.121,
          sign>0?0x3e6da7:0x98445f);
    }
    const shift=r.cine?.kind==='twist'?r.cine.elapsed/2.68:r.twist?1:0;
    for(const x of [-5.3,5.3]){
      const h=5+shift*1.24;
      b.box(x,h,57,.14,.53,1.1,steel);
      b.box(x,h-.29,57,.18,.086,1.11,shift?red:aqua);
    }
  }else if(r.site.id==='werft'){
    const lift=r.walls.find(w=>w.kind==='lift');
    for(const x of [-3.1,3.1]){
      const bottom=lift.lift+3.28;
      b.beam(x,bottom,36,x*.81,12.07,36,.077,ink);
    }
  }else if(r.train?.alert||r.train?.moving){
    const light=sin(t*8)>0||r.stillCuts?red:gold;
    for(const x of [-2.311,2.311])for(let i=0;i<24;i++)b.box(x,.039,1+i*2,.118,.04,1.1,light);
  }
}
function materialFor(pc,fog){
  const mat=new pc.StandardMaterial();
  mat.vertexColorGamma=true;
  mat.diffuse=new pc.Color(0,0,0);
  mat.emissive=new pc.Color(1,1,1);
  mat.emissiveVertexColor=true;
  mat.useLighting=false;mat.useSkybox=false;mat.useTonemap=false;
  mat.useFog=fog;mat.cull=pc.CULLFACE_NONE;mat.update();
  return mat;
}
const rgb=(pc,x)=>new pc.Color((x>>16)/255,(x>>8&255)/255,(x&255)/255);
export function createStageArt(pc,app,r,city){
  const id=r.site.id,p=id==='inver'?motorwayLight(city,palettes[id]):palettes[id];
  const root=new pc.Entity('Sperrfeuer · '+r.site.name,app);
  app.root.addChild(root);
  const keep=app.scene.fog;
  const prior={color:keep.color,start:keep.start,end:keep.end,type:keep.type};
  Object.assign(keep,{type:pc.FOG_LINEAR,color:rgb(pc,p.fog),start:id==='linie'?11:14,end:id==='linie'?65:86});
  const camera=new pc.Entity('Einsatzkamera',app);
  root.addChild(camera);
  camera.addComponent('camera',{clearColor:rgb(pc,p.sky),nearClip:.071,farClip:273,fov:52});
  const director=operationCamera(pc,camera);
  const lit=materialFor(pc,true),bright=materialFor(pc,false);
  const show=(g,name,mat=lit,parent=root)=>g.render(pc,app,parent,name,mat);
  const g=new SetMesh(),moving=[];
  const horizon=id!=='linie'&&id!=='zentrale'?show(sky(p),'Himmel',bright):null;
  if(horizon&&id!=='express')skyline(g,r,p);
  if(id!=='express')pavement(g,r,p);
  const track=id==='express'?viaduct(show,root,p,camera):null;
  if(track)nightFreight(g,p);
  let chopper,blades,train,cutter,motorway;
  if(id==='inver'){
    coastalBridge(g,r,p);
    motorway=motorwayArt(SetMesh,show,r,p);
    chopper=show(helicopter(true),'Küstenflug · Tobi');
    blades=show(rotor(),'Rotor');
  }
  if(id==='posten')checkpoint(g,r,p);
  if(id==='zentrale')exchange(g,r,p);
  if(id==='werft'){dock(g,r,p);cutter=show(boat(),'Möwe 09');}
  if(id==='linie'){subway(g,r,p);train=show(express(),'Durchfahrt');}
  if(id==='dach'){
    helipad(g,r,p);
    chopper=show(helicopter(),'Flugstaffel');
    blades=show(rotor(),'Rotor');
  }
  for(const w of r.walls){
    if(typeof w.hp==='number'||w.lift!=null||w.kind==='panel'||w.kind==='mast'){
      const prop=new SetMesh();
      obstacle(prop,w);moving.push({index:r.walls.indexOf(w),entity:show(prop,w.id)});
    }else obstacle(g,w);
    if(!['car','drum','lift','panel','mast','van','load','gate'].includes(w.kind)){
      g.floor(w.x-.227,.012,w.z-.149,w.w+.682,w.d+.486,p.base);
    }
  }
  show(g,'Schauplatz');
  const cast=createOperationCast(pc,app,root,camera,lit,bright);
  const loose=new VoxelBatch(pc,app,root,lit,'Requisiten',p.rain?448:320);
  function update(r,frame){
    const now=frame.preview?frame.time:r.time+(r.cine?.elapsed||0);
    director.update(r,frame);
    if(horizon)horizon.setPosition(camera.getPosition());
    if(motorway){
      motorway(r.drive,loose,now);
      keep.end=r.drive?86+Math.min(88,Math.max(0,-r.drive.z-5)):86;
    }
    for(const {index,entity} of moving){
      const w=r.walls[index];
      entity.enabled=!w.destroyed;
      if(w.kind==='gate'&&w.lift>=w.h){entity.enabled=false;continue;}
      if(w.kind==='gate')entity.setLocalScale(1,Math.max(.01,1-w.lift/w.h),1);
      if(w.lift!=null)entity.setPosition(0,w.lift,0);
      if(w.kind==='van')entity.setPosition(w.x,0,w.z);
    }
    if(id==='posten'&&!frame.outro){
      loose.box(0,.996,61,.89,.115,.651,gold);
      loose.box(0,1.064,61,.63,.019,.47,cream);
    }
    if(train){
      const opening=r.cine?.kind==='twist'?Math.max(0,r.cine.elapsed-.86):r.twist?r.time-r.twistAt:0;
      const door=frame.outro?.door??Math.min(1,opening/1.32);
      for(const side of [-1,1]){
        const x=8+side*(.774+1.54*door);
        loose.box(x,1.642,47.049,1.548,3.28,.099,0x637899);
        loose.box(x-side*.726,1.642,46.976,.084,3.28,.066,steel);
        loose.box(x,1.91,46.981,1.18,.661,.08,ink);
        loose.box(x,1.91,46.927,1.063,.551,.064,0x293452);
      }
      const lamp=door?aqua:red,press=Math.min(1,door*12)*.034;
      loose.box(9.88,1.36,46.659+press,.243,.241,.079,steel);
      loose.box(9.88,1.36,46.61+press,.196,.197,.036,0x19243c);
      for(const d of [-1,1])loose.beam(9.88,1.411,46.575+press,9.88+d*.064,1.34,46.575+press,.028,lamp);
      loose.box(9.88,1.335,46.575+press,.029,.091,.028,lamp);
      loose.box(9.88,1.797,46.66,.178,.015,.019,lamp);
      train.enabled=frame.preview||r.train.moving;
      train.setPosition(0,0,frame.preview?23+sin(now*.54)*2:r.train.z);
    }
    if(cutter){
      const boat=frame.outro?.cutter;
      cutter.setPosition(boat?.x??-.67,boat?.y??-1.37+.058*sin(now*2.1),boat?.z??47.24);
      cutter.setEulerAngles(boat?0:1.32*sin(now),0,boat?0:1.46*cos(now));
      if(boat?.sail>0)for(let i=0;i<28;i++){
        const a=(now*1.52+i*.293)%1;
        loose.box(boat.x-2.43-a*4.1*boat.sail,-1.23+.36*sin(a*PI),
          boat.z+(i%2?1:-1)*(1.11+a*.91)-a*2,.39,.086,.187,i%3?0xc1ebe1:0x91b7c9);
      }
    }
    if(r.inver){
      chopper.enabled=blades.enabled=r.inver.approachAt!==null;
      if(chopper.enabled){
        const {x,y,z,yaw}=inverFlight(r);
        const elapsed=r.cine?.kind==='lift'?r.cine.elapsed:0;
        const rotorTime=r.cine?.kind==='pickup'?r.cine.elapsed:r.inver.arrival!==null?2.82+elapsed:0;
        const angle=(r.clock-r.inver.approachAt+rotorTime)*677;
        if(y<6.8&&!r.stillCuts){
          const time=r.clock+elapsed;
          for(let i=0;i<27;i++){
            const a=i*2.4+time*1.7;
            const f=(i*.31+time*1.8)%1,d=1.45+4*f;
            loose.box(x+d*Math.sin(a),.07+.43*Math.sin(f*PI),z+d*Math.cos(a),.16,.028,.09,i%3?0xcc9a79:cream);
          }
        }
        chopper.setPosition(x,y,z);
        chopper.setEulerAngles(0,yaw,0);
        blades.setPosition(x,y+2.29,z+.32);
        blades.setEulerAngles(0,angle,0);
        for(const side of [-1,1]){
          loose.box(x+1.393*side,y+.63,z+.49,.17,.19,.19,aqua);
          if(y<5.4)loose.box(x+side*1.22,.042,z,.19,.018,4.7,ink);
        }
        if(y<6){
          const glow=r.stillCuts?.5:(1+sin(now*4))*.5;
          for(const side of [-1,1]){
            loose.box(x-1.22+side*1.74,.052,z-.24,.106,.023,3.6+glow,aqua);
            loose.box(x-1.22,.052,z-.24+side*(2+glow*.42),2.9,.023,.097,aqua);
          }
          loose.box(x-1.22,y-1.759,z-.32,.152,.102,.859,aqua);
        }
      }
      for(const w of r.walls)if(w.kind==='car'&&!w.destroyed){
        const sign=sin(now*7+w.z)>0?1:-1;
        loose.box(w.x,1.935,w.z+sign*.478,.417,.226,.711,sign===1?0x2aa4ff:0xff2942);
      }
    }else if(chopper){
      const f=r.cine?.kind==='extract'?r.cine.elapsed:0;
      const {x,y:altitude}=airSource(now);
      const drift=Math.max(0,f-.78)**2;
      const y=altitude+drift*.83;
      chopper.setPosition(x+drift,y,41);
      chopper.setEulerAngles(4*sin(now*.7),-19-drift*10,4*sin(now*2)-Math.min(6,drift*3));
      blades.setPosition(x+drift,y+2.29,41.32);
      blades.setEulerAngles(4*sin(now*.7),now*691,4*sin(now*2));
      const boss=r.enemies.find(o=>o.rope);
      if(boss&&(r.twist||r.cine?.kind==='twist'))
        loose.beam(-.26,boss.y+1.05,41.19,x+1.27,y-.46,41.19,.065,ink);
    }
    if(track)track(r,frame,loose,now);
    if(id==='zentrale')exchangeLights(loose,r,frame,now);
    looseObjects(loose,r,now);
    if(p.rain)motorwayRain(loose,camera,r,now);
    loose.send();
    if(!r.drive||r.drive.z>-90)cast.update(r,r.drive?{...frame,first:false}:frame);
  }
  return {update,project:director.project,camera,cast,loose,root,destroy(){
    cast.destroy();root.destroy();lit.destroy();bright.destroy();Object.assign(app.scene.fog,prior);
  }};
}
