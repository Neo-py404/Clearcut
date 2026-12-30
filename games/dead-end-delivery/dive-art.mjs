// Local seafloor and fish. The town never pays a per-frame empty ocean cost.
import {SEA_LEVEL} from './island.mjs';
import {waterDepth,isSubmerged,wrecks} from './dive.mjs';
import {surfaceSwell} from './strand.mjs';

const size=18,rad=Math.PI/180;
const bottom=(x,z)=>SEA_LEVEL-Math.max(.24,waterDepth(x,z));
const color=(a,b,t)=>{
  let out=0;
  for(const shift of [0,8,16]){
    const v=(a>>shift)&255;
    out|=Math.round(v+(((b>>shift)&255)-v)*t)<<shift;
  }
  return out;
};
function seedFor(x,z){
  let u=(Math.imul(x,7919)^Math.imul(z,45691)^0x63ad0f)>>>0;
  return ()=>((u=(Math.imul(u,1664525)+1013904223)>>>0)/4294967296);
}

function garden(g,x,y,z,seed){
  const h=.46+seed()*1.43;
  const side=seed()>.5?1:-1;
  g.box(x,y-.25,z,1.07,.51,1.1,0x375568,.58);
  g.box(x+.32,y-.1,z-.24,.76,.63,.66,0x527c7b,.65);
  if(h<1.12){
    const tip=[0xff666c,0xffb661,0xc77aca,0xff8163][Math.floor(seed()*4)];
    for(let j=0;j<4;j++){
      const u=x+.23+Math.sin(j*2.4)*.33,v=z-.12+Math.cos(j*2.4)*.41,r=.4+seed()*.78;
      const angle=j*2.16,dx=Math.sin(angle),dz=Math.cos(angle);
      const finger=(a,b)=>[u+dx*a,y+.17+b*r,v+dz*a];
      g.box(u,y+.17,v,.137,r,.144,tip,.63);
      // A fork on a different radial plane per stem. The solid stem and a
      // light-catching edge keep the colony legible edge-on.
      g.quad(finger(0,.41),finger(.34,.6),finger(.31,.74),finger(0,.59),tip,0xffb580);
      g.quad(finger(.22,.65),finger(.34,.6),finger(.34,1.03),finger(.25,.96),tip,0xffdbaf);
    }
  }else for(let j=0;j<7;j++){
    const u=x+(seed()-.5),v=z+(seed()-.5),height=h*(.7+seed());
    const leaf=(k,off)=>[u+off*Math.cos(j)+side*.16*k+.14*Math.sin(j+k*3),y+height*k,
      v+off*Math.sin(j)+.22*k];
    g.quad(leaf(0,-.065),leaf(0,.065),leaf(.56,.113),leaf(.56,-.113),0x145653,0x238574);
    g.quad(leaf(.56,-.113),leaf(.56,.113),leaf(1,0),leaf(1,0),0x238574,j%2?0xb4d477:0x53dd9e);
  }
}
export function paintReef(g,x,z){
  const rng=seedFor(x,z);
  const grid=[];
  for(let i=0;i<=size;i+=3)for(let j=0;j<=size;j+=3)grid.push([x+i,bottom(x+i,z+j),z+j]);
  const vertex=(i,j)=>grid[i*7+j];
  const at=(u,v,r=.037)=>{
    const gx=(u-x)/3,gz=(v-z)/3,i=Math.floor(gx),j=Math.floor(gz);
    const a=vertex(i,j)[1],b=vertex(i+1,j)[1],c=vertex(i+1,j+1)[1],d=vertex(i,j+1)[1];
    const tx=gx-i,tz=gz-j;
    return [u,(tx>tz?(1-tx)*a+(tx-tz)*b+tz*c:(1-tz)*a+(tz-tx)*d+tx*c)+r,v];
  };
  for(let i=0;i<size;i+=3)for(let j=0;j<size;j+=3){
    const u=x+i,v=z+j,t=(u+v)*.36;
    const pt=(a,b)=>vertex((i+a)/3,(j+b)/3);
    const shade=o=>color(0x547e84,0xe6d994,.52+.21*Math.sin(t+o)+.19*Math.cos(u*.56-v*.35+o));
    g.quad(pt(0,0),pt(3,0),pt(3,3),pt(0,3),shade(0),shade(.72));
  }
  // Broken reflected strips on the underside of the moving surface.
  for(let j=0;j<52;j++){
    const u=x+.7+rng()*(size-1.4),v=z+.7+rng()*(size-1.4),y=at(u,v,0)[1];
    if(y>SEA_LEVEL-1.05)continue;
    if(j%2)g.floor(u,SEA_LEVEL-.128,v,.35+rng()*1.24,.08+rng()*.2,j%3?0x318c9e:0x7fc5b8);
    const w=.095+rng()*.33,h=.027+rng()*.082;
    g.quad(at(u-w,v-h),at(u+w,v-h),at(u+w+.064,v+h),at(u-w+.08,v+h),j%3?0x87aaa0:0xe9ecbc);
    if(j<7&&y<SEA_LEVEL-3.7)garden(g,u,y,v,rng);
    else if(j%9===0){
      const r=.13+.36*rng();
      g.box(u,y-.24,v,r*1.5,r+.19,r,0x53727b,.64);
    }else if(j%10===0){
      const p=(a,d)=>at(u+Math.sin(a)*d,v+Math.cos(a)*d,.063);
      for(let i=0;i<5;i++){
        const a=i*Math.PI*.4;
        g.quad(at(u,v,.085),p(a-.64,.13),p(a,.36),p(a+.64,.13),0xf59456,0xf16446);
      }
    }
  }
}

function cargo(g){
  const brown=0xb5683f,gold=0xf4bb48;
  g.box(0,-.2,0,1.21,.88,.8,brown,.68);
  g.box(0,.67,0,1.17,.16,.73,0xe59244);
  for(const x of [-.38,.38])g.box(x,-.02,0,.12,.88,.84,gold);
  for(const sign of [-1,1]){
    g.box(0,.39,sign*.427,.28,.24,.08,gold);
    g.box(0,.46,sign*.471,.068,.103,.061,0x453347);
  }
}

function coins(g){
  for(let i=0;i<23;i++){
    const angle=i*2.4,r=.29+(i%5)*.17,x=Math.sin(angle)*r,z=Math.cos(angle)*r,y=(i%7)*.233;
    g.box(x,y,z,.16,.18,.068,0xffac19);
    g.box(x,y+.032,z,.206,.12,.071,0xffdc35);
    g.box(x,y+.046,z,.067,.099,.081,0xfff9a6);
  }
}

function wreck(g){
  // A shattered fishing cutter. The chest sits alongside its open stern.
  const timber=0x96574b;
  for(let k=0;k<8;k++){
    const x=k*.57-1.85,w=1.41-.05*(k-3)**2;
    g.box(x,-.29,-3,.55,.52,2*w,0x774b3d,.67);
    for(const sign of [-1,1]){
      const z=-3+sign*w;
      g.box(x,-.21,z,.55,.94,.14,timber,.64);
      if(k<3||k===7)g.box(x,.62,z,.55,.42,.15,0xb58150);
      if(k%2)g.box(x,.17,z,.12,.97,.19,0x5c3940);
    }
  }
  g.box(1.45,.19,-3,.24,3.42,.24,0x7a5748);
  g.box(1.45,3.27,-3,2.21,.12,.13,0xbd8b65);
  g.quad([1.42,3.27,-3],[.44,3.27,-3],[.16,2.65,-3.28],[1.42,2.38,-3.06],0xd9b581,0x996b5c);
  for(let k=0;k<4;k++)g.box(-1.42+k*.78,.19,-3,.32,.13,2.58,0xb98552);
}

function shoal(g,c){
  // Fish point along +Z. A stepped diamond body, paired pectoral fins and a
  // forked tail keep small silhouettes clear at the handheld render scale.
  const rng=seedFor(c,17);
  for(let i=0;i<6;i++){
    const x=(rng()-.5)*3.8,y=(rng()-.5)*1.34,z=(rng()-.5)*3.8,r=.72+rng()*.6;
    const pt=(a,b,d)=>[x+r*a,y+r*b,z+r*d];
    for(const side of [-1,1]){
      const cheek=pt(.109*side,0,.021),nose=pt(0,.018,.39),tail=pt(0,0,-.3);
      for(const s of [-1,1]){
        const top=pt(0,.201*s,.013);
        g.quad(tail,cheek,nose,top,s>0?c:0xffedbf,s>0?0xffd962:c);
        g.quad(tail,pt(0,s*.185,-.47),pt(side*.029,0,-.418),tail,c);
      }
      g.box(x+.082*r*side,y+.017*r,z+.17*r,.029*r,.048*r,.043*r,0x131f32);
      g.quad(cheek,pt(side*.071,.034,.106),pt(side*.237,-.029,-.16),cheek,0xf47138);
    }
  }
}

function ray(g){
  for(const s of [-1,1]){
    const front=[0,.06,.86],back=[0,.018,-.74],tip=[1.63*s,.031,-.57],bow=[.43*s,.16,.68];
    g.quad(front,bow,tip,back,0x64bdc3,0x284059);
    g.quad([0,-.047,.84],[.43*s,.079,.68],tip,[0,-.08,-.69],0xf1e5d5,0x4b9caf);
    g.box(.34*s,.121,.6,.091,.07,.17,0x18354a);
    for(let i=1;i<=4;i++)g.floor(s*(.34+i*.148),.154-i*.014,.52-i*.13,.099,.081,0xb7f1e1);
  }
  g.quad([-.075,0,-.41],[.075,0,-.41],[.027,-.21,-2.3],[-.02,-.21,-2.3],0x243b56);
}

function bubbles(g){
  for(let j=0;j<13;j++){
    const x=Math.sin(j*43)*.16,y=j*.25,z=.18*Math.cos(j*7),r=.018+(j%4)*.009;
    g.quad([x-r,y,z],[x,y+r,z],[x+r,y,z],[x,y-r,z],0x56adbb,0xe8faff);
    g.quad([x,y,z-r],[x,y+r,z],[x,y,z+r],[x,y-r,z],0x56adbb,0xe8faff);
  }
}

function floatMarker(g){
  // A red-and-white diving flag above every unclaimed cutter.
  g.box(0,-.13,0,.63,.32,.63,0x164361);
  g.box(0,.09,0,.66,.1,.66,0xffb936);
  g.box(0,.18,0,.31,.31,.31,0xf86731);
  g.box(0,.41,0,.058,.91,.058,0x183953);
  g.box(0,1.31,0,.092,.11,.092,0xffde76);
  for(let j=0;j<2;j++){
    const point=(x,y)=>j?[x,y,0]:[0,y,x];
    g.quad(point(0,.87),point(.61,.79),point(.61,1.19),point(0,1.27),0xe53d37,0xff7048);
    for(const f of [-.01,.01]){
      const stripe=(x,y)=>j?[x,y,f]:[f,y,x];
      g.quad(stripe(.01,1.13),stripe(.61,.79),stripe(.61,.93),stripe(.01,1.27),0xfff2de);
    }
  }
}

function surfaceRing(g){
  for(let i=0;i<32;i++){
    if(i%7===1)continue;
    const t=i*Math.PI/16,r=.62+.065*Math.sin(43*i);
    const a=(dt,w)=>[Math.sin(t+dt)*(r+w),0,Math.cos(t+dt)*(r+w)];
    g.quad(a(0,0),a(.163,0),a(.157,.032),a(.014,.061),i%3?0x87dcdd:0xeaffd9);
    if(i%3===0)g.quad(a(.12,.13),a(.29,.14),a(.28,.16),a(.12,.16),0x48abb8);
  }
}

export function diveDisplay(pc,app,outdoors,Geometry,material){
  let root,box,ship,foam,buoy,ring,gold,visible=false;
  const beds=new Map(),fish=[];
  const draw=(name,fn,...args)=>{
    const mesh=new Geometry();
    fn(mesh,...args);
    return mesh.render(pc,app,root,name,material);
  };
  function create(){
    root=new pc.Entity('Riff',app);
    outdoors.addChild(root);
    root.enabled=false;
    box=draw('Treibgut',cargo);
    ship=draw('Kutter',wreck);
    foam=draw('Atemluft',bubbles);
    for(const tint of [0xff8127,0x30cff7,0xfdc44a,0xf67575,0x8b98ff])
      fish.push(draw('Fischschwarm',shoal,tint));
    fish.push(draw('Adlerrochen',ray));
  }
  let oldX,oldZ,pending=[];
  function stream(x,z,immersed){
    const i=Math.floor(x/size),j=Math.floor(z/size);
    if(oldX!==i||oldZ!==j){
      oldX=i;oldZ=j;
      pending=[];
      for(const [key,p] of beds)if(Math.abs(p.i-i)>2||Math.abs(p.j-j)>2){
        p.model.destroy();beds.delete(key);
      }
      for(let u=i-2;u<=i+2;u++)for(let v=j-2;v<=j+2;v++){
        const key=u*1024+v;
        if(!beds.has(key))pending.push({key,i:u,j:v,d:Math.hypot((u+.5)*size-x,(v+.5)*size-z)});
      }
      pending.sort((a,b)=>b.d-a.d);
    }
    // Warm one tile per frame at the surface. Newly streamed edges are
    // always behind the current fog horizon, even at sprint speed.
    for(let budget=immersed?2:1;pending.length&&(budget-->0||immersed&&pending.at(-1).d<23);){
      const p=pending.pop();
      p.model=draw('Sandbank',paintReef,p.i*size,p.j*size);
      beds.set(p.key,p);
    }
  }
  return s=>{
    const {x,z,time:t,heading:h,dive}=s;
    const immersed=isSubmerged(s);
    const swimming=s.swimming&&!s.inCar&&!immersed&&dive?.bed>.1;
    if(swimming&&!ring){
      const g=new Geometry();
      surfaceRing(g);
      ring=g.render(pc,app,outdoors,'Schwimmwellen',material);
    }
    if(ring){
      ring.enabled=!!swimming;
      if(swimming){
        const pulse=Math.sin(t*4.28)*.07,pace=Math.min(1,Math.abs(s.speed)/3.6);
        ring.setPosition(x,SEA_LEVEL+.077,z);
        ring.setEulerAngles(0,h/rad+Math.cos(t*4.28)*9,0);
        const splash=.45*Math.max(0,1-(t-(dive.surfaced??-2))/.71);
        ring.setLocalScale(1+pulse+splash,1,1+.42*pace-pulse+splash);
      }
    }
    const site=wrecks.find(p=>Math.abs(p.x-x)<69&&Math.abs(p.z-z)<69&&Math.hypot(p.x-x,p.z-z)<69);
    const marker=site&&!s.collectedCash?.includes(site.id);
    if(marker&&!buoy){
      const g=new Geometry();
      floatMarker(g);
      buoy=g.render(pc,app,outdoors,'Taucherflagge',material);
    }
    if(buoy){
      buoy.enabled=!!marker;
      if(marker){
        buoy.setPosition(site.x,SEA_LEVEL+.05+surfaceSwell(site.x,site.z,t),site.z);
        buoy.setEulerAngles(5*Math.sin(t*2.7),18,3*Math.cos(t*3.1));
      }
    }
    if(s.swimming&&dive?.bed>.48){
      if(!root)create();
      stream(x,z,immersed);
    }
    if(!immersed){
      if(visible){root.enabled=false;visible=false;}
      return;
    }
    if(!visible){root.enabled=true;visible=true;}
    ship.enabled=!!site;
    box.enabled=!!marker;
    const loot=dive.loot,age=loot?t-loot.at:Infinity;
    if(age<1.7){
      gold??=draw('Goldmünzen',coins);
      gold.enabled=true;
      const a=age/1.7,k=Math.min(1,a*6,(1-a)*4);
      gold.setPosition(loot.x,bottom(loot.x,loot.z)+.73+2*Math.sin(a*Math.PI*.8),loot.z);
      gold.setLocalScale(k,k,k);
      gold.setEulerAngles(0,age*92,0);
    }else if(gold)gold.enabled=false;
    if(site){
      const y=bottom(site.x,site.z);
      ship.setPosition(site.x,y,site.z);
      ship.setEulerAngles(0,wrecks.indexOf(site)*67,0);
      box.setPosition(site.x,y+.16+.064*Math.sin(t*2),site.z);
    }
    foam.setPosition(x+.38*Math.sin(h)+Math.sin(t*3)*.16,
      SEA_LEVEL-dive.depth+.19+(t*1.36)%1,z+.38*Math.cos(h));
    for(let i=0;i<fish.length;i++){
      const item=fish[i],a=t*(i===5?.212:.31)+i*3.63;
      // Wrapped schools cross the edge only in the fog. They don't follow
      // Milo's heading, and each can be approached from any angle.
      const local=n=>n-Math.round(n/48)*48;
      let ux=local(7.2*Math.sin(a)+i*18-x),uz=local(6.3*Math.cos(a)+i*11-z);
      // The shoal bends around an approaching swimmer.
      const distance=Math.hypot(ux,uz);
      if(distance<4.5){
        const outward=1+(1-distance/4.5)**2*2.1/Math.max(.16,distance);
        ux*=outward;uz*=outward;
      }
      const fx=x+ux,fz=z+uz;
      const depth=waterDepth(fx,fz);
      item.enabled=depth>2.5;
      if(!item.enabled)continue;
      const d=1.1+(depth-2.1)*(.25+.47*(i%3)/2+.11*Math.sin(t*.66+i));
      item.setPosition(fx,SEA_LEVEL-d,fz);
      item.setEulerAngles(Math.cos(t*1.4+i)*5,(Math.PI/2+a)/rad+6*Math.sin(t*6+i),Math.sin(t*1.5+i)*8);
    }
  };
}
