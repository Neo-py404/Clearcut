// Geometry for Himmelsgrat, batched directly into the streamed island meshes.
// No textures, per-tree entities, lights or frame callbacks are needed.
import { alpineBed, alpineCanal, alpineHeight, alpineProps, alpineSites, alpineStep, alpineTrail, trailClear } from './alpen.mjs';
import { sign } from './city-art.mjs';

const chunk=120, step=alpineStep, sea=-.9, tau=2*Math.PI;
const charcoal=0x273749, cream=0xffebc1, brass=0xffbd54, snow=0xe6f5fa;
const lerp=(a,b,t)=>a+(b-a)*t;
function mix(a,b,t) {
  if(t<=0)return a;
  if(t>=1)return b;
  const channel=k=>Math.round(lerp((a>>k)&255,(b>>k)&255,t));
  return channel(16)<<16 | channel(8)<<8 | channel(0);
}
function hash(x,z) {
  let n=Math.imul(x|0,0x9e3779b9)^Math.imul(z|0,0x85ebca77);
  n=Math.imul(n^(n>>>16),0x7feb352d);
  return ((n^(n>>>15))>>>0)/4294967296;
}

// Lowland grass, russet heath, blue slate and wind-scoured snow caps.
// Snow sits lower in shady hollows. Sheer cliff faces retain exposed strata.
function tint(x,z,y) {
  const dx=(alpineBed(x+step,z)-alpineBed(x-step,z))*.1;
  const dz=(alpineBed(x,z+step)-alpineBed(x,z-step))*.1;
  const pitch=Math.sqrt(dx*dx+dz*dz);
  const sun=(dz-dx)/Math.sqrt(2+2*pitch*pitch);
  const mottling=Math.sin(x*.065+z*.03)*Math.cos(z*.056)+hash(x,z)*.33;
  const snowline=211+sun*29+pitch*17+mottling*20;
  const stripe=Math.sin(.13*y+x*.036-z*.049);
  const grass=mix(0x205e52,0xacc654,.47+mottling*.55);
  const heath=mix(grass,0x9a6e47,(y-107)/106);
  const slate=mix(0x333b5b,0x9f887e,.44+stripe*.38+mottling*.21);
  const stone=mix(heath,slate,Math.max((pitch-.91)/1.16,(y-130)/86));
  const ice=mix(0xb0cddd,snow,.65+.36*mottling);
  const ridge=mix(stone,ice,(y-snowline)/36);
  const beach=mix(0xd8b986,ridge,(y+.82)/2.3);
  return mix(beach,sun<0?0x222d4c:0xfff2c2,Math.abs(sun)*(sun<0?.69:.35));
}

function quad(g,a,b,c,d) {
  g.quad(a.p,b.p,c.p,d.p,a.color,c.color);
  // Geometry normally accepts two longitudinal tints. Set the other two
  // corners explicitly so adjoining chunks share both shade and position.
  const v=g.colors;
  if(!v)return;
  v[v.length-12]=b.color>>16;v[v.length-11]=(b.color>>8)&255;v[v.length-10]=b.color&255;
  v[v.length-4]=d.color>>16;v[v.length-3]=(d.color>>8)&255;v[v.length-2]=d.color&255;
}

function corner(x,z) {
  const h=alpineBed(x,z);
  const water=mix(mix(0x255579,0x168699,(h+10)/8.4),0x9bdac1,(h+1.6)/.93);
  return {p:[x,h,z],color:tint(x,z,h),water:{p:[x,sea,z],color:water}};
}
function quay(g,z,side) {
  // End of the canal. The same curve used by swimming defines the water
  // line. Short sections avoid the stair-step edge of a five-metre grid.
  for(let i=z;i<z+step;i++) {
    const a=alpineCanal(i), b=alpineCanal(i+1);
    const u=-720+side*a,v=-720+side*b,edge=-720+side*10;
    g.quad([-720,sea,i],[u,sea,i],[v,sea,i+1],[-720,sea,i+1],0x247f91,0x318d94);
    g.quad([u,sea,i],[v,sea,i+1],[v,0,i+1],[u,0,i],0x244558,0x94836e);
    g.quad([u,0,i],[edge,0,i],[edge,0,i+1],[v,0,i+1],0xcead7c);
  }
}

function tufts(g,px,pz,y,r) {
  const flower=y>184?snow:y>120?0x995eff:y>52?0xffcc53:0xff6c65;
  for(let n=-1;n<=1;n++) {
    const u=px+n*.43,v=pz+.31*n*n,h=alpineHeight(u,v),tip=h+.43+.12*(n+1);
    const s=n===0?-.13:.26*n;
    g.quad([u-.17,h-.27,v+.15],[u+.17,h-.27,v-.15],[u+s,tip,v+.07],[u+s,tip,v+.07],0x17463f,0xb0bf47);
    g.quad([u-.19,h-.18,v-.23],[u+.12,h-.18,v+.22],[u-s*.55,tip-.21,v+.24],[u-s*.55,tip-.21,v+.24],0x284c40,0x718a39);
    if(r<.4)g.quad([u+s-.18,tip,v],[u+s,tip+.13,v+.16],[u+s+.18,tip,v],[u+s,tip-.13,v-.16],flower,cream);
  }
}
function meadow(g,x,z,a,b,c,d) {
  const r=hash(x,z);
  const rise=Math.max(a,b,c,d)-Math.min(a,b,c,d);
  if(r<.078 && rise<5) {
    const px=x+1.1+hash(x+75,z)*2.8,pz=z+1.1+hash(x,z-86)*2.8,y=alpineHeight(px,pz);
    if(y>.4 && y<239 && trailClear(px,pz,3.5))tufts(g,px,pz,y,r*12);
  }
  if(r<.61 || rise<5 && a<214)return;
  // Striations in exposed rock and wind-blown snow. Stay strictly inside
  // one triangle so these thin marks follow even the steepest cliff face.
  const vertex=(u,v)=>[x+step*u,a*(1-u)+(u-v)*b+c*v+.021,z+step*v];
  const side=.46+hash(x+43,z)*.45;
  const color=mix(tint(x,z,a),r>.82?cream:charcoal,a>232?.12:.24);
  const offset=hash(x,z+81)*.17;
  g.quad(vertex(.17,.12),vertex(side,.19),vertex(.88,.33+offset),vertex(.47,.32),color);
}

function landscape(g,left,top,right,bottom) {
  const row=z=>Array.from({length:1+(right-left)/step},(_,i)=>corner(left+i*step,z));
  let a=row(top);
  for(let z=top;z<bottom;z+=step) {
    const b=row(z+step);
    for(let i=0;i<a.length-1;i++) {
      const x=left+i*step;
      if(z<450 && x>=-730 && x< -710) {
        if(x===-730 || x===-720)quay(g,z,x===-730?-1:1);
        continue;
      }
      const p=a[i],q=a[i+1],r=b[i+1],s=b[i];
      const max=Math.max(p.p[1],q.p[1],r.p[1],s.p[1]);
      if(max>sea) {
        quad(g,p,q,r,s);
        if(max>1.7)meadow(g,x,z,p.p[1],q.p[1],r.p[1],s.p[1]);
      }
      if(Math.min(p.p[1],q.p[1],r.p[1],s.p[1])<=sea)quad(g,p.water,q.water,r.water,s.water);
    }
    a=b;
  }
}

// Clip painted ribbons to the underlying triangles. This keeps even the
// inside edge of a hairpin attached to the same surface as the player.
function clip(poly,ax,az,c) {
  const next=[];
  let p=poly.at(-1);
  if(!p)return next;
  let dp=ax*p.x+az*p.z-c;
  for(const q of poly) {
    const dq=ax*q.x+az*q.z-c;
    if(dp*dq<0) {
      const t=dp/(dp-dq);
      next.push({x:lerp(p.x,q.x,t),z:lerp(p.z,q.z,t)});
    }
    if(dq>=0)next.push(q);
    dp=dq;
    p=q;
  }
  return next;
}
function drape(g,poly,color,offset,left,top) {
  const xs=poly.map(p=>p.x),zs=poly.map(p=>p.z);
  const x0=Math.max(left,Math.floor(Math.min(...xs)/step)*step);
  const x1=Math.min(left+chunk,Math.max(...xs));
  const z0=Math.max(top,Math.floor(Math.min(...zs)/step)*step);
  const z1=Math.min(top+chunk,Math.max(...zs));
  for(let x=x0;x<x1;x+=step) {
    const band=clip(clip(poly,1,0,x),-1,0,-x-step);
    if(band.length<3)continue;
    for(let z=z0;z<z1;z+=step) {
      const cell=clip(clip(band,0,1,z),0,-1,-z-step);
      if(cell.length<3)continue;
      for(const sign of [-1,1]) {
        const face=clip(cell,sign,-sign,sign*(x-z));
        if(face.length<3)continue;
        const p=face.map(v=>[v.x,alpineHeight(v.x,v.z)+offset,v.z]);
        for(let i=1;i<p.length-1;i+=2)g.quad(p[0],p[i],p[i+1],p[i+2]||p[i+1],color);
      }
    }
  }
}
const edges=alpineTrail.map((p,i,points)=>{
  const a=points[i-1]||p,b=points[i+1]||p;
  const distance=Math.hypot(b.x-a.x,b.z-a.z);
  const turn=p.z<=464?0:(b.x-a.x)/distance,run=p.z<=464?1:(b.z-a.z)/distance;
  const w=Math.max(1.88+hash(i,13)*.39,6-(p.z-464)*.164);
  return (side,ahead=0)=>({x:p.x+side*w*run+ahead*turn,z:p.z-side*w*turn+ahead*run});
});
function gravelDetail(g,i,b,color,x,z) {
  const high=alpineHeight(alpineTrail[i].x,alpineTrail[i].z)>238;
  const fits=(p,r)=>p.x>x+r && p.x<x+chunk-r && p.z>z+r && p.z<z+chunk-r;
  for(const side of [-1,1]) {
    for(let n=0;n<4;n++) {
      const t=hash(i*side,n),r=hash(i*side,n+4),edge=n===0;
      const p=b(side*(edge?.99:.12+.73*t),r*4.1-2.05);
      if(!fits(p,.86))continue;
      const w=edge?.27+.21*t:.088+.16*r;
      const mark=(u,v)=>{
        const xx=p.x+u*w,zz=p.z+v*w;
        return [xx,alpineHeight(xx,zz)+.055+n*.003,zz];
      };
      const tint=mix(color,t>.53?cream:charcoal,edge?.19:.29);
      g.quad(mark(-1,-.46),mark(t,-.87),mark(.93,.15),mark(-.49,.35+r*.41),tint);
    }
    const r=hash(i,side*117),p=b(side*(1.61+r*.45),-.72);
    if(!fits(p,1))continue;
    if(!high && r<.56)tufts(g,p.x,p.z,alpineHeight(p.x,p.z),r);
    else if(high && r<.55) {
      const y=alpineHeight(p.x,p.z),tip=[p.x+.14,y+.17,p.z-.09];
      const a=[p.x-.56,y-.07,p.z-.26],c=[p.x+.48,y-.08,p.z-.24],d=[p.x,y-.08,p.z+.53];
      g.quad(a,c,tip,tip,0x7899ac,0xd3e6e6);
      g.quad(c,d,tip,tip,0x8fabbf,0xd5e9ef);
      g.quad(d,a,tip,tip,0x9fbbcb,snow);
    }
  }
}
function paintTrail(g,x,z) {
  // Join Lichtbrück without a step at either curb or a kink in the paint.
  if(-660>=x && -660<x+chunk && 420>=z && 420<z+chunk) {
    g.quad([-666,0,420],[-654,0,420],[-654,.009,420],[-666,.009,420],0x44515b);
    g.floor(-660,.009,442,12,44,0x44515b);
    for(const side of [-1,1]) {
      g.floor(-660+side*5.08,.032,442,.14,44,0xf1dfbc);
      for(let j=0;j<7;j++)g.floor(-660+side*.125,.025,423+6*j,.115,3.45,0xf4bd6c);
    }
  }
  for(let i=1;i<alpineTrail.length;i++) {
    const p=alpineTrail[i];
    if(p.x<x-14 || p.x>x+chunk+14 || p.z<z-14 || p.z>z+chunk+14)continue;
    if(p.z<=464)continue;
    const a=edges[i-1],b=edges[i];
    const gravel=mix(0xc59964,0x846a59,(alpineHeight(p.x,p.z)-182)/100);
    drape(g,[a(-1),a(1),b(1),b(-1)],mix(gravel,0x694845,hash(i,1)*.075),.041,x,z);
    gravelDetail(g,i,b,gravel,x,z);
    if(i%8===0 && i<edges.length-2) {
      // A split chevron stays convex through terrain clipping. Its single
      // point always aims uphill, including on descending approaches.
      for(const side of [-1,1]){
        drape(g,[b(0,.83),b(.59*side,-.17),b(.59*side,-.77),b(0,.17)],cream,.073,x,z);
        drape(g,[b(0,.64),b(.47*side,-.14),b(.47*side,-.44),b(0,.36)],0xba4544,.092,x,z);
      }
    }
  }
}

// Ring vertices are shared by adjacent bands of the same crown. Alternating
// heights and a directional tint distinguish facets even without dynamic lights.
function band(g,p,segments,bottom,top,base,tip,wind=0) {
  const ring=([height,radius],i)=>{
    const a=p.turn+tau*i/segments;
    const asymmetry=Math.sin(a*2+p.turn);
    const width=radius*((i%2?.91:1.03)+asymmetry*.068);
    const rise=radius>.74?radius*(asymmetry*.094+(i%2?.077:-.042)):0;
    return [p.x+wind*height+Math.cos(a)*width,p.y+height+rise,p.z+Math.sin(a)*width];
  };
  let a=ring(bottom,0),b=ring(top,0);
  for(let i=1;i<=segments;i++) {
    const c=ring(bottom,i%segments),d=ring(top,i%segments);
    const shade=.13+.13*Math.cos(p.turn+tau*i/segments);
    g.quad(a,c,d,b,mix(base,charcoal,shade),mix(tip,charcoal,shade));
    a=c;b=d;
  }
}
function tree(g,p) {
  const {x,y,z,w,h,species}=p;
  const silver=species==='birch',larch=species==='larch',pine=species==='stonepine';
  const wind=Math.sin(p.turn)*.057;
  const bark=silver?0xe8dcc4:larch?0x995939:0x6e4639;
  band(g,p,4,[-1.12,w*.86],[h*.62,w*.44],bark,mix(bark,charcoal,.3),wind);
  if(p.kind==='fir') {
    const dark=larch?0x854329:pine?0x254858:0x173b40;
    const light=larch?0xffbf37:pine?0x67a299:0x519565;
    for(let i=0;i<3;i++) {
      const r=h*(.264-i*.062),base=h*(.244+.18*i),tip=h*(.67+.165*i);
      band(g,p,6,[base,r],[tip,0],mix(dark,light,i*.14),light,wind);
      if(pine && i>0)band(g,p,6,[lerp(base,tip,.52),r*.536],[tip+.055,0],0xa5c9cc,snow,wind);
    }
    return;
  }
  if(silver)for(const j of [1,2])band(g,p,4,[h*.149*j,w*.86],[h*.149*j+.11,w*.83],charcoal,0x66524a,wind);
  const leaf=silver?0xc1cb58:0xd46430;
  const broad=h*(silver?.164:.226);
  const tiers=[[.31*h,.07],[h*.54,broad],[h*.806,broad*.79],[h,0]];
  for(let j=0;j<3;j++)band(g,p,6,tiers[j],tiers[j+1],mix(0x365039,leaf,j*.32),mix(leaf,cream,j*.1),wind);
  const bough={...p,x:x+Math.sin(p.turn)*broad*.73,z:z+Math.cos(p.turn)*broad*.73};
  band(g,bough,5,[h*.35,0],[h*.52,broad*.58],0x375436,mix(leaf,charcoal,.33),wind);
  band(g,bough,5,[h*.52,broad*.58],[h*.71,0],mix(leaf,charcoal,.3),leaf,wind);
  if(!silver)for(let i=0;i<4;i++) {
    const a=p.turn+i*tau*.25,cy=y+h*.55+i*.195;
    const u=x+Math.cos(a)*broad+wind*(cy-y),v=z+Math.sin(a)*broad;
    g.quad([u-.22,cy,v],[u,cy+.21,v+.12],[u+.22,cy,v],[u,cy-.23,v-.12],0x9b3025,0xff553a);
  }
}
function boulder(g,p) {
  const {h,w,species}=p,ice=species==='ice',tilt=Math.cos(p.turn)*.218;
  const dark=ice?0x466b85:0x4f5060,light=ice?0x9bccdd:0x928680;
  band(g,p,5,[-h*.83,w*.57],[h*.56,w*.49],dark,light,tilt);
  band(g,p,5,[h*.56,w*.49],[h*.90,w*.278],light,ice?snow:0xa79c8a,tilt);
  band(g,p,5,[h*.90,w*.278],[h,0],ice?snow:0xa79c8a,ice?snow:0xb1a18c,tilt);
}
function shrub(g,p) {
  const high=p.species==='juniper';
  band(g,p,6,[-.69,.681],[p.h*.63,.84],0x193c40,high?0x326168:0x45703e);
  band(g,p,6,[p.h*.63,.84],[p.h,0],high?0x326168:0x45703e,high?0x7eb9ad:0x99ae54);
  for(let i=0;i<5;i++) {
    const a=p.turn+tau*i/5;
    const x=p.x+Math.cos(a)*.57,z=p.z+Math.sin(a)*.57,y=p.y+p.h*.804;
    g.quad([x-.168,y,z],[x,y+.21,z+.12],[x+.168,y,z],[x,y-.16,z-.12],high?0x364474:0xd1295a,high?0x97c6fc:0xffacbc);
  }
}
const pennants=[0x33b796,0x7cca7f,0xeca446,0xd76042,0x6ba5c2,0xa09ecd,0xf36d48];
const flagCache=new Map();

// Resolve a post only once, from the same collision records as the trail.
// This also avoids constructing the mountain's prop buckets in Westkai.
export function alpineFlagNear(x,z) {
  let nearest,best=58**2;
  for(const site of alpineSites){
    const d=(x-site.x)**2+(z-site.z)**2;
    if(d<best){nearest=site;best=d;}
  }
  if(!nearest)return;
  if(flagCache.has(nearest.id))return flagCache.get(nearest.id);
  const id='flag:'+nearest.id;
  for(let i=Math.floor((nearest.x-18)/60);i<=Math.floor((nearest.x+18)/60);i++){
    for(let j=Math.floor((nearest.z-18)/60);j<=Math.floor((nearest.z+18)/60);j++){
      const p=alpineProps(i,j).find(prop=>prop.id===id);
      if(p){flagCache.set(nearest.id,p);return p;}
    }
  }
}

// Eight spans in the shared weather mesh. The fixed cuff is still visible
// from afar. The loose end responds to the same gust as the powder.
export function windRibbon(quad,p,x,z,time,gust) {
  const summit=p.species==='sunring';
  const u=p.x-x+(summit?1.08:.91),v=p.z-z+(summit?.87:.3);
  const y=p.y+(summit?4.38:3.255);
  const color=pennants[p.number-1],length=(summit?3.66:2.24)*(.82+.18*gust);
  const wave=time*(5.3+1.3*gust)+p.number;
  let a=u,b=y,c=v,h=.305;
  for(let j=1;j<=8;j++){
    const t=j/8,phase=wave-t*6.3;
    const r=u+length*t,s=y+t*(.23*Math.sin(phase)-.56+.58*gust);
    const w=v+t*(.6*Math.sin(time*.71)+.31*Math.cos(phase));
    const d=.305*(1-.78*t);
    quad(j===2||j===6?cream:color,a,b-h,c,r,s-d,w,r,s+d,w,a,b+h,c);
    a=r;b=s;c=w;h=d;
  }
}

function waypost(g,p) {
  const {x,y,z}=p;
  const color=pennants[p.number-1];
  g.box(x,y-1.48,z,.29,5.14,.29,0x684334);
  g.box(x,y-.29,z,.52,.69,.52,charcoal);
  for(let j=0;j<3;j++)g.box(x,y+.94+j*.16,z,.328,.16,.328,j===1?0xc13e3b:cream);
  g.box(x,y+2.16,z,1.15,.38,.36,brass);
  for(const face of [-1,1]) {
    const v=z+face*.19;
    g.quad([x-.186,y+2.246,v],[x+.186,y+2.246,v],[x,y+2.466,v],[x,y+2.466,v],charcoal);
  }
  g.quad([x,y+2.83,z],[x+.91,y+2.95,z+.3],[x+.91,y+3.56,z+.3],[x,y+3.58,z],color,mix(color,cream,.17));
  // The coloured cap and reflector bands remain legible from every bend.
  g.box(x,y+3.6,z,.39,.12,.39,brass);
  g.box(x,y+1.53,z,.35,.29,.35,color);
  for(const s of [-1,1]){
    const u=x+s*.153;
    g.quad([u,y+1.92,z],[u,y+2.051,z+.126],[u,y+2.17,z],[u,y+2.051,z-.126],cream);
  }
}

// The last trail blaze opens onto a walkable compass inset in the summit
// snow. Positive Z is map north. Keep the lift landing free of colliders.
function compass(g) {
  const {x,z}=alpineTrail.at(-1),y=alpineHeight(x,z);
  const at=(i,r,h)=>[x+Math.sin(i*tau/24)*r,y+h,z+Math.cos(i*tau/24)*r];
  const hub=at(0,0,.108);
  for(let i=0;i<24;i++) {
    g.quad(hub,at(i,3.8,.108),at(i+1,3.8,.108),hub,0x395261,charcoal);
    g.quad(at(i,3.8,.108),at(i+1,3.8,.108),at(i+1,4.03,.081),at(i,4.03,.081),i%3?brass:cream);
    if(i%3)continue;
    const r=i%6?2.23:3.52,tip=at(i,r,.121),base=at(0,0,.132);
    const shine=i===0?0x7ff8dc:i%6?0xb5cfcf:cream;
    const shadow=i===0?0x22bfb4:i%6?0x7199a2:0xd69040;
    g.quad(base,at(i-1.5,1.18,.121),tip,tip,shadow);
    g.quad(base,at(i+1.5,1.18,.121),tip,tip,shine);
    g.quad(at(i,.44,.144),at(i+3,.44,.144),at(0,0,.15),at(0,0,.15),brass,cream);
  }
}

// The sun ring stands beside the accessible summit. Its opening frames the
// town and the sea around a suspended ice crystal.
function sunring(g,p) {
  compass(g);
  const {x,y,z}=p;
  g.box(x,y-.68,z,3.6,1.49,2.4,charcoal);
  g.box(x,y+.81,z,3.28,.14,2.1,brass);
  g.box(x,y+.95,z,2.8,1.9,1.92,0x3b5867);
  g.box(x,y+2.85,z,3.04,.31,2.04,snow);
  g.box(x+1.08,y+3.15,z+.87,.11,1.69,.11,charcoal);
  g.box(x+1.08,y+4.77,z+.87,.16,.16,.16,brass);
  // Cast bronze altitude plate faces the accessible summit pad.
  g.box(x-1.415,y+1.33,z,.055,1.04,1.87,brass);
  g.box(x-1.454,y+1.394,z,.032,.912,1.76,charcoal);
  const plate=['111 111 111 10001','001 001 001 11011','111 010 111 10101','001 010 100 10001','111 010 111 10001'];
  for(let j=0;j<plate.length;j++)for(let i=0;i<plate[j].length;i++) {
    if(plate[j][i]!=='1')continue;
    const u=x-1.477,v=z-.8075+i*.095,w=y+2.073-j*.095;
    g.quad([u,w,v],[u,w,v+.095],[u,w+.095,v+.095],[u,w+.095,v],i>=12?brass:cream);
  }
  const position=(u,v,n)=>[x+.695*u-.719*n,y+8+v,z-.719*u-.695*n];
  const at=(i,r,n)=>position(Math.sin(i*tau/24)*r,Math.cos(i*tau/24)*r,n);
  for(let i=0;i<24;i++) {
    const r=i%6===0?4.82:4.65;
    for(const s of [-.39,.39])g.quad(at(i,3.88,s),at(i+1,3.88,s),at(i+1,r,s),at(i,r,s),0xb37936,i%3===0?cream:brass);
    g.quad(at(i,r,-.39),at(i+1,r,-.39),at(i+1,r,.39),at(i,r,.39),0x865530,brass);
    g.quad(at(i,3.88,-.39),at(i+1,3.88,-.39),at(i+1,3.88,.39),at(i,3.88,.39),0x174657,0x88c9c1);
    if(i%3===0) {
      const tip=at(i,2.94,0);
      g.quad(at(i-.47,3.98,0),at(i+.47,3.98,0),tip,tip,cream,brass);
    }
  }
  g.box(x,y+10,z,.065,2.0,.065,brass);
  for(let j=0;j<6;j++) {
    const q=k=>[x+Math.cos(k*tau/6)*1.02,y+8,z+Math.sin(k*tau/6)*1.02];
    for(const sign of [-1,1]) {
      const tip=[x,y+8+2.06*sign,z];
      g.quad(q(j),q(j+1),tip,tip,j%2?0x4179ad:0x2aa398,sign>0?snow:0x14405f);
    }
  }
}

function teaKiosk(g,p){
  const {x,y,z}=p,wood=0x93492e;
  const box=(a,b,c,w,h,d,color)=>g.box(x+a,y+b,z+c,w,h,d,color);
  box(0,-.33,0,4.45,1.41,2.75,wood);
  box(0,1.08,-1.18,4.53,.15,.68,0xe0a465);
  box(0,1.08,1.15,4.45,1.79,.3,0x5a3029);
  for(const k of [-1,1]){
    box(2.1*k,1,0,.24,1.9,2.74,0x81352c);
    box(k*1.79,1,-1.15,.16,1.83,.17,wood);
    box(k*1.21,1.86,0,.15,.34,.15,brass);
    for(let i=0;i<3;i++)box(k*(.65+i*.33),1.23,-1.2,.2,.21,.22,i===1?brass:cream);
    const roof=[[-2.58,2.76,k*1.74],[2.58,2.76,k*1.74],[2.58,3.68,0],[-2.58,3.68,0]];
    g.quad(...roof.map(([u,h,v])=>[x+u,y+h,z+v]),0xd2e2ef,snow);
    box(0,2.55,1.65*k,5.15,.21,.16,0xb23830);
  }
  box(1.63,3,.38,.4,1.04,.4,charcoal);
  box(1.63,4.02,.38,.62,.12,.62,snow);
  box(0,2.25,-1.66,2.63,.73,.14,charcoal);
  sign(g,x,y+2.36,z-1.739,'TEE',.103,cream);
  for(const i of [-1,0,1])box(0,1.35+.4*i,.85,3.7,.083,.42,0xdb9857);
  for(let i=-4;i<=4;i++)box(i*.374,1.84,.77,.19,.38,.19,i%2?0x578661:brass);
}

export function drawAlps(g,x,z,construction) {
  const left=Math.max(x,-1050),right=Math.min(x+chunk,-440);
  const top=Math.max(z,420),bottom=Math.min(z+chunk,1060);
  if(left>=right || top>=bottom)return;
  landscape(g,left,top,right,bottom);
  paintTrail(g,x,z);
  for(let cx=x/60;cx<(x+chunk)/60;cx++)for(let cz=z/60;cz<(z+chunk)/60;cz++) {
    for(const p of alpineProps(cx,cz)) {
      if(p.kind==='flag') {
        if(p.species==='sunring')sunring(g,p);
        else waypost(g,p);
      } else if(p.kind==='kiosk')teaKiosk(g,p);
      else if(p.kind==='shrub')shrub(g,p);
      else if(p.kind==='rock')boulder(g,p);
      else if(!construction?.trees?.[p.id]?.fallen)tree(g,p);
    }
  }
}

// Coarse silhouette under the streamed surface. Every 15 m triangle contains
// nine fine triangles with the same diagonal. Lower each coarse corner by the
// largest height error of the cells sharing it. No coarse shelf can cut across
// the walkable surface when both levels are visible, even inside a saddle.
export function distantAlps(g) {
  const cellsX=40,cellsZ=42,gap=step*3;
  const rows=Array.from({length:cellsZ+1},(_,j)=>Array.from({length:cellsX+1},(_,i)=>{
    const p=corner(-1050+i*gap,420+j*gap);
    p.error=0;
    return p;
  }));
  for(let j=0;j<cellsZ;j++)for(let i=0;i<cellsX;i++) {
    const a=rows[j][i],b=rows[j][i+1],c=rows[j+1][i+1],d=rows[j+1][i];
    let error=0;
    for(let k=0;k<=3;k++)for(let m=0;m<=3;m++) {
      const u=k/3,v=m/3;
      const coarse=a.p[1]*(1-Math.max(u,v))+c.p[1]*Math.min(u,v)+(u>v?b.p[1]:d.p[1])*Math.abs(u-v);
      const fine=alpineBed(a.p[0]+k*step,a.p[2]+m*step);
      error=Math.max(error,coarse-fine);
    }
    for(const v of [a,b,c,d])v.error=Math.max(v.error,error);
  }
  for(const row of rows)for(const v of row) {
    // Keep the coarse quay below the separate canal water plane as well.
    v.p[1]-=v.error+1.12;
    v.color=mix(v.color,0x8b99b1,.18);
  }
  for(let j=0;j<cellsZ;j++)for(let i=0;i<cellsX;i++) {
    const a=rows[j][i],b=rows[j][i+1],c=rows[j+1][i+1],d=rows[j+1][i];
    if(Math.max(a.p[1],b.p[1],c.p[1],d.p[1])>sea)quad(g,a,b,c,d);
  }
}
