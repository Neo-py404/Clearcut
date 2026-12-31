import {metroStops,metroLine,metroLines,metroFloor,metroTiming,metroArrival} from './metro.mjs';
import {sign} from './city-art.mjs';
import {terrainHeight} from './island.mjs';

const navy=0x17263f,shade=0x243554,black=0x111b2f,steel=0x536682,
  edge=0x92b3c1,tile=0xa4c6c7,white=0xffebc9,gold=0xffb63f,
  ice=0xc9ffff,ocean=0x1a6473,night=0x0a1424;
const label=s=>s.toUpperCase().replaceAll('Ü','UE').replaceAll('Ö','OE').replaceAll('Ä','AE');

function lineBadge(g,x,y,z,id,side,cell){
  const color=metroLines.find(line=>line.id===id).color;
  g.box(x,y-3.4*cell,z,9.1*cell,6.8*cell,.042,color);
  sign(g,x,y-2.5*cell,z+side*.026,id,cell,navy,side);
}

// Top-down aircraft mark, built in the same pixel grid as the route badges.
function flights(g,x,y,z,scale,color){
  [1,1,3,5,9,1,1,3,1].forEach((w,i)=>g.box(x,y+(3.5-i)*scale,z,w*scale,scale,.029,color));
}

function kiosk(g,p){
  const color=metroLine(p).color;
  g.box(0,-.19,0,2.95,.31,2.41,steel);
  g.box(0,.12,0,2.88,.09,2.36,black);
  for(let i=0;i<8;i++){
    const tread=1.19-.062*i;
    const z=-1.08+.284*i;
    g.floor(0,.22,z,tread*2,.107,i<2?gold:i<4?edge:shade);
    if(i%2===0)for(const d of [-1,1])g.floor(tread*d,.225,z,.081,.143,ice);
  }
  // Outside the ticket pad, two bright approach chevrons lead to the stairs.
  for(const z of [-1.61,-2.12])for(let i=0;i<3;i++){
    for(const side of [-1,1])g.floor(side*(.067+.141*i),.138,z-.093*i,.139,.14,i===2?gold:ice);
  }
  for(const side of [-1,1]){
    g.box(side*1.35,.08,0,.22,1,2.39,navy);
    g.box(side*1.35,1.08,0,.22,.05,2.39,color);
    g.box(side*1.34,0,-1.08,.18,2.8,.18,steel);
    g.box(side*1.34,1.14,-1.17,.12,1.21,.03,ice);
    g.box(side*1.34,.2,1.08,.18,2.6,.2,steel);
    g.box(side*1.456,.44,0,.033,.24,2.39,color);
  }
  g.box(0,.2,1.11,2.6,2.5,.11,night);
  g.box(0,2.33,0,2.89,.08,2.36,ice);
  g.box(0,2.39,0,3.02,.59,2.55,navy);
  g.box(0,2.98,0,3.08,.076,2.63,color);
  const secondary=metroLines.find(line=>line.id===p.lines[1]);
  if(secondary)g.box(.767,2.976,0,1.565,.092,2.638,secondary.color);
  if(p.id==='metro:air'){
    g.box(0,3.053,0,1.51,1.08,.22,navy);
    g.box(0,4.13,0,1.53,.05,.25,gold);
    for(const side of [-1,1])flights(g,0,3.553,side*.127,.094,ice);
  }else{
    // The street-facing words disappear side-on. A four-sided beacon
    // carries the same M over traffic from every approach.
    g.box(0,3.03,0,.23,.57,.23,steel);
    g.box(0,3.5,0,1.08,1.04,1.08,navy);
    g.box(0,4.54,0,1.13,.077,1.13,color);
    for(const face of [-1,1])for(const side of [-1,1]){
      g.box(side*.324,3.65,.55*face,.139,.72,.031,ice);
      g.box(.55*face,3.65,side*.324,.031,.72,.139,ice);
      for(const i of [0,1]){
        g.box(side*(.18-i*.137),4.066-i*.138,.55*face,.154,.16,.031,color);
        g.box(.55*face,4.066-i*.138,side*(.18-i*.137),.031,.16,.154,color);
      }
    }
  }
  for(const side of [-1,1]){
    const junction=p.lines.length>1;
    sign(g,junction?0:.257*side,junction?2.51:2.486,1.282*side,'METRO',junction?.068:.078,white,side);
    p.lines.forEach((id,i)=>lineBadge(g,(i?1:-1)*1.09*side,2.685,side*1.28,id,side,.067));
    sign(g,0,1.49,side<0?.999:1.177,label(p.label),.0425,color,side);
    for(let i=0;i<3;i++)g.box((i-1)*.15,1.12+(i===1?0:.105),side<0?.99:1.178,.127,.102,.035,gold);
  }
}

// Build a gate only when its street is in view. Far gates stop drawing,
// and revisiting an entrance reuses the same small mesh.
export function metroGates(pc,app,parent,Geometry,material) {
  const built=new Map();
  let checkX=Infinity,checkZ=Infinity;
  return s=>{
    if(Math.abs(checkX-s.x)+Math.abs(checkZ-s.z)<9)return;
    checkX=s.x;checkZ=s.z;
    for(const p of metroStops){
      const show=(s.x-p.x)**2+(s.z-p.gateZ)**2<113*113;
      let node=built.get(p);
      if(show&&!node){
        const g=new Geometry();
        kiosk(g,p);
        node=g.render(pc,app,parent,p.name,material);
        node.setPosition(p.x,terrainHeight(p.x,p.gateZ),p.gateZ);
        built.set(p,node);
      }
      if(node)node.enabled=show;
    }
  };
}

// Use a single continuous rail down the stair flight. Separate horizontal
// boxes per tread read as floating pieces when looking down the stairs.
function handrail(g,x,color){
  const corner=(d,h,z)=>[x+d*.054,metroFloor(z)+h,z];
  const edge=z=>[corner(-1,1.11,z),corner(1,1.11,z),corner(1,1.25,z),corner(-1,1.25,z)];
  const a=edge(-8.8),b=edge(-1.2);
  for(let i=0;i<4;i++){
    const j=(i+1)%4;
    g.quad(a[i],b[i],b[j],a[j],i===2?ice:color);
  }
  g.quad(...a,color);
  g.quad(...b,color);
}
function stairs(g,color,p){
  g.box(0,0,-10.9,5.09,3.8,4.22,steel);
  g.floor(0,3.807,-10.9,5,4.21,tile);
  for(let i=0;i<19;i++){
    const z=-8.6+.4*i,y=3.8-i*.2;
    g.box(0,0,z,5.02,y,.405,i%2?0x839daa:edge);
    g.floor(0,y+.008,z+.16,4.96,.054,white);
    for(const side of [-1,1]){
      g.floor(side*1.92,y+.011,z, .21,.348,gold);
      if(i%3===0)g.box(side*2.26,y,z,.081,1.09,.08,steel);
    }
  }
  for(const side of [-1,1]){
    handrail(g,side*2.26,color);
    g.box(7.57*side,0,-7.25,10.14,8.1,11.7,navy);
    // Continue the wall stripe down the same slope as the handrail.
    const wx=side*2.431;
    for(const [a,b] of [[-13,-8.8],[-8.8,-1.2]]){
      const topA=metroFloor(a)+1.64,topB=metroFloor(b)+1.64;
      g.quad([wx,topA-.21,a],[wx,topB-.21,b],[wx,topB,b],[wx,topA,a],color);
    }
    for(let i=0;i<12;i++){
      const z=-12.5+i,sideX=side*2.482;
      g.box(sideX,.05,z,.081,6.6,.965,i%4===2?steel:shade);
      g.box(sideX,6.64,z,.11,.14,.97,ice);
    }
    for(let j=0;j<8;j++)for(let i=0;i<8;i++){
      const tone=(i+j*3)%7===0?0x9bbecb:0x6688a3;
      g.box(side*(3.15+1.24*i),.31+.78*j,-1.365,1.208,.752,.095,tone);
    }
    const x=6.76*side;
    g.box(x,2.2,-1.263,7.78,1.28,.13,navy);
    g.box(x,2.2,-1.186,7.78,.107,.04,color);
    if(p.id==='metro:air'){
      sign(g,x+.67,2.62,-1.169,'CHECK IN',.11,white,1);
      flights(g,x-2,2.88,-1.166,.11,gold);
    }else sign(g,x,2.62,-1.169,p.x< -440?'LICHTBRUECK':'WESTKAI',.11,white,1);
    g.box(x,4.6,-1.31,8.88,.34,.16,color);
    g.box(2.37*side,0,-1.27,.32,6.76,.34,steel);
    g.box(2.37*side,.21,-1.064,.19,5.77,.054,ice);
  }
  g.box(0,0,-13,25,8.1,.19,steel);
  g.box(0,3.8,-12.869,3.61,3.38,.22,navy);
  for(const x of [-.77,.77]){
    g.box(x,3.8,-12.723,1.49,2.84,.16,ocean);
    g.box(x,4.7,-12.612,1.27,1.76,.13,ice);
    g.box(x,5.13,-12.53,1.3,.06,.064,steel);
  }
  g.box(0,5.22,-1.19,4.44,1.31,.32,navy);
  sign(g,0,5.51,-1.021,'AUSGANG',.116,white,1);
  sign(g,0,5.51,-1.366,'METRO',.116,color);
  p.lines.forEach((id,i)=>lineBadge(g,i?-1.64:1.64,5.81,-1.366,id,-1,.087));
  g.box(0,5.22,-1.19,4.58,.12,.38,gold);
}

function concourse(g,p,color){
  g.box(0,-.22,0,25,.23,26,steel);
  g.box(0,8.08,0,25,.19,26,navy);
  for(let i=0;i<20;i++)for(let j=0;j<6;j++){
    const x=-11.87+1.25*i,z=-.73+1.08*j;
    g.floor(x,.016,z,1.224,1.058,j===2?0x93aeba:(i+j)%3?0x738dab:0x7996b2);
  }
  g.floor(0,.036,4.42,25,.29,gold);
  for(let i=0;i<58;i++)g.floor(-12.29+i*.43,.04,4.43,.21,.139,0xfbe897);
  g.floor(0,.033,1.43,.24,5.21,gold);
  for(const z of [-.57,1.36,3.29]){
    for(let i=0;i<4;i++)for(const a of [-1,1])
      g.floor(a*(.18+i*.115),.045,z-i*.12,.165,.16,white);
  }
  for(let i=0;i<7;i++){
    const x=-10.8+i*3.6;
    g.box(x,7.88,-4,.19,.2,16,steel);
    g.box(x,7.835,-4,.155,.045,15.4,ice);
  }
  for(const side of [-1,1]){
    g.box(12.5*side,0,0,.21,8.21,26,shade);
    g.box(12.41*side,.52,2,.1,1.68,8.1,ocean);
    g.box(12.37*side,2.22,2,.1,.22,8.1,color);
    const x=7.2*side;
    g.box(x,0,1.15,.95,8,.95,navy);
    g.box(x,1.12,1.15,.99,1.65,.99,steel);
    const service=side>0?metroLine(p):metroLines.find(line=>line.id===p.lines.at(-1));
    g.box(x,3.31,1.15,1.04,.56,1.04,service.color);
    for(const d of [-1,1])sign(g,x,3.42,1.15+d*.531,service.id,.071,navy,d);
    for(const d of [-1,1])g.box(x+d*.45,.3,1.15,.08,6.83,1.02,tile);
    g.box(3.87*side,3.79,4.82,.069,4.32,.08,steel);
  }
  g.box(0,3.69,4.82,8.58,1.33,.31,black);
  g.box(0,4.93,4.82,8.58,.086,.35,color);
  sign(g,0,4.023,4.654,label(p.label),.111,ice);
  p.lines.forEach((id,i)=>lineBadge(g,i?-3.74:3.74,4.31,4.643,id,-1,.089));
  g.box(0,3.54,5.01,25,.14,.22,ice);
  // The empty bed and tunnel stay fixed as the entrance train brakes.
  g.box(0,0,12.79,25,8,.18,night);
  g.box(0,1.22,12.62,25,.06,.11,steel);
  g.box(0,2.2,12.62,25,.06,.11,ocean);
  g.floor(0,.011,8,25,5.72,night);
  for(let j=-13;j<=13;j++)g.floor(j*.92,.012,8,.21,3.55,shade);
  for(const z of [6.66,9.34])g.floor(0,.014,z,25,.128,steel);
}

function carriage(g,color){
  g.floor(0,.016,7.975,24.9,5.1,shade);
  g.floor(0,.019,7.975,24.89,1.91,steel);
  g.box(0,3.45,7.975,25,.27,5.27,navy);
  g.box(0,3.35,7.975,25,.145,5.23,tile);
  for(const n of [-1,1]){
    const z=7.93+n*2.46;
    // The outer wall has a continuous window with a real moving tunnel behind.
    if(n>0){
      g.box(0,.052,z,24.85,.93,.18,ocean);
      g.box(0,2.58,z,24.85,.79,.18,shade);
      g.box(0,2.611,z-.14,4.83,.61,.16,black);
    }
    for(let index=-4;index<=4;index++){
      const x=index*2.54;
      if(n<0&&index===0)continue;
      g.box(x+(x>0?.11:-.11),.04,z,.27,3.29,.22,tile);
      g.box(x+(x>0?.11:-.11),1,z,.298,.34,.231,color);
    }
    for(const side of [-1,1]){
      const x=6.78*side;
      g.box(x,.016,z-n*.49,7.77,.485,.84,ocean);
      for(let i=0;i<8;i++){
        const u=(3.421+.961*i)*side,c=i%3===2?0x318d94:0x31628a;
        g.box(u,.491,z-n*.47,.923,.121,.81,c);
        g.box(u,.56,z-n*.156,.923,.72,.22,c);
        g.box(u,1.18,z-n*.156,.922,.057,.23,color);
      }
      if(n<0){
        g.box(7.08*side,.02,z,10.84,1.23,.19,white);
        g.box(7.08*side,.18,z,10.84,.59,.22,ocean);
        g.box(7.08*side,1.05,z,10.84,.15,.222,color);
        g.box(7.08*side,2.48,z,10.84,.87,.19,white);
        g.box(1.79*side,.021,z,.3,3.42,.27,navy);
        g.box(1.77*side,.28,z-.15,.065,2.93,.054,color);
      }
      g.box(2.75*side,.05,z-n*.77,.069,3.3,.073,gold);
    }
    g.box(0,3.271,z-n*1.17,24.69,.081,.28,ice);
    for(const side of [-1,1]){
      g.box(side*9.24,2.83,z-n*1.27,6.12,.083,.081,gold);
    }
    for(let i=-7;i<=7;i++){
      if(Math.abs(i)<5)continue;
      const x=1.52*i;
      g.box(x,2.5,z-n*1.27,.047,.35,.045,steel);
      g.box(x,2.4,z-n*1.27,.247,.098,.091,white);
    }
  }
  for(const side of [-1,1]){
    const x=side*12.28;
    g.box(x,.04,7.93,.11,3.31,4.86,steel);
    g.box(x-side*.092,.051,7.93,.08,2.8,2.16,navy);
    for(const z of [7.42,8.44]){
      g.box(x-side*.146,.065,z,.047,2.72,.97,ocean);
      g.box(x-side*.178,1.05,z,.049,1.48,.78,black);
      g.box(x-side*.21,.28,z,.051,.35,.9,color);
      g.box(x-side*.224,1.16,z,.044,.048,.73,edge);
    }
    g.box(x-side*.12,2.941,7.93,.08,.169,3.28,ice);
    for(const n of [-1,1]){
      g.box(x-side*.11,1.11,7.93+n*1.64,.094,1.59,.93,navy);
      for(const [i,line] of metroLines.entries()){
        const y=1.39+i*.257;
        g.box(x-side*.17,y,7.93+n*1.64,.04,.07,.84,line.color);
        for(let j=0;j<3;j++)g.box(x-side*.19,y-.025,7.93+n*(1.36+j*.285),.027,.11,.104,ice);
      }
    }
  }
  // Keep overhead lettering out of the trailing camera's sightline.
  g.box(0,3.17,5.48,3.45,.22,.21,navy);
  g.box(0,3.21,5.36,3.17,.11,.035,color);
  for(const side of [-1,1]){
    g.box(side*4.17,2.57,5.334,4.17,.67,.136,navy);
    sign(g,side*4.17,2.713,5.255,'EINSTEIGEN',.076,ice);
    for(let i=0;i<3;i++)for(const v of [-1,1])
      g.box(side*(2.196+i*.091),2.864+v*i*.091,5.248,.098,.098,.022,gold);
  }
  // Flush steel bridge between platform tiles and the train's floor.
  g.floor(0,.021,5.4,3.33,.91,edge);
  for(let i=-14;i<=14;i++)g.floor(.11*i,.023,5.4,.049,.59,steel);
  for(const z of [5.045,5.75])g.floor(0,.025,z,3.31,.084,color);
}

// Rebuild one small mesh only on a station or service change. The hanging
// boards face down the aisle, and the window panel faces the doorway.
function nextStopBoard(Geometry,stop,line){
  const g=new Geometry(),name=label(stop.label);
  const lines=line?[line]:stop.lines.map(id=>metroLines.find(item=>item.id===id));
  const extra=(lines.length-1)*.954;
  const cell=Math.min(.084,(3.48-extra)/(4*name.length-1)),base=2.911-cell*2.5;
  const face=(target,z,side)=>{
    lines.forEach((service,i)=>{
      const badge=(-1.798+i*.954)*side;
      target.quad([badge-.442,2.668,z],[badge+.442,2.668,z],
        [badge+.442,3.154,z],[badge-.442,3.154,z],service.color);
      sign(target,badge,2.721,z+side*.012,service.id,.076,black,side);
    });
    sign(target,(.497+extra/2)*side,base,z,name,cell,ice,side);
  };
  face(g,10.145,-1);
  for(const side of [-1,1]){
    const board=side*6.121;
    g.box(board,2.575,7.93,.131,.666,4.77,black);
    const swap=([x,y,z])=>[board+z,y,7.93-x];
    const target={quad:(a,b,c,d,color)=>g.quad(swap(a),swap(b),swap(c),swap(d),color)};
    face(target,-side*.08,-side);
  }
  return g;
}

export function metroPlatform(pc,app,root,Geometry,material,room){
  const g=new Geometry(),color=metroLine(room.stop).color;
  stairs(g,color,room.stop);
  concourse(g,room.stop,color);
  const node=g.render(pc,app,root,room.name,material);
  const shell=new Geometry();
  carriage(shell,color);
  const train=shell.render(pc,app,node,'Metro',material);
  const doors=[-1,1].map(side=>{
    const leaf=new Geometry();
    leaf.box(0,.06,5.61,1.66,2.86,.113,steel);
    leaf.box(0,.78,5.61,1.66,.33,.16,color);
    leaf.box(0,1.3,5.61,1.34,1.24,.15,shade);
    leaf.box(side*.723,.12,5.61,.09,2.75,.18,gold);
    return leaf.render(pc,app,train,'Schiebetür',material);
  });
  const streak=new Geometry();
  for(let i=-4;i<=4;i++){
    const x=i*5.58;
    streak.box(x,.12,12.33,.36,3.28,.23,shade);
    streak.box(x,2.18,12.17,1.54,.17,.17,ice);
    streak.box(x-.4,1.71,12.19,.74,.26,.17,color);
    streak.box(x-.58,1.03,12.19,.48,.09,.17,gold);
  }
  const tunnel=streak.render(pc,app,node,'Tunnellichter',material);
  // Once the doors have closed, the platform falls away on its side too.
  const passing=new Geometry();
  passing.box(0,0,5.02,25,3.6,.06,night);
  const screen=passing.render(pc,app,node,'Streckenwand',material);
  const glints=streak.render(pc,app,screen,'Gegengleis',material);
  const caneArt=new Geometry();
  for(let i=0;i<14;i++){
    caneArt.box(.356,.08+i*.062,.92-i*.061,.049,.092,.1,i>11?navy:i<3?0xe64637:0xfff4d8);
  }
  const cane=caneArt.render(pc,app,node,'Fietes Stock',material);
  let stopBoard,shownStop,shownLine;
  return {node,update:s=>{
    const timing=metroTiming(s),arrival=metroArrival(s);
    train.setLocalPosition(arrival?.x||0,0,0);
    const next=timing?.next||room.stop,line=timing?.service;
    if(next!==shownStop||line!==shownLine){
      stopBoard?.destroy();
      stopBoard=nextStopBoard(Geometry,next,line).render(pc,app,train,'Haltestelle',material);
      shownStop=next;
      shownLine=line;
    }
    const closed=timing?.doors||arrival?.doors||0;
    for(const [i,door] of doors.entries())door.setLocalPosition((i*2-1)*(2.56-1.73*closed),0,0);
    const t=timing?.ratio||0;
    const track=(t*t*(3-2*t)*(s.metro?.ride?.duration||0)*9)%5.58;
    tunnel.setLocalPosition(-track,0,0);
    screen.enabled=timing?.doors===1;
    if(screen.enabled)glints.setLocalPosition(-track-.3,0,-6.99);
    const guest=s.metro?.guest;
    cane.enabled=!!guest;
    if(guest){
      cane.setLocalPosition(guest.x,metroFloor(guest.z),guest.z);
      cane.setLocalEulerAngles(0,guest.heading*180/Math.PI+(guest.speed?Math.sin(s.time*5.8)*19:6),0);
    }
  }};
}
