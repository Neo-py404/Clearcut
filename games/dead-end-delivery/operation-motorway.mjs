// A7 uses the bridge's world coordinates. The last lane runs all the way
// to z = 0. Bend the static mesh once, sample that same curve for vehicles.
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
const path=z=>z>=-64?0:17*(Math.cos((z+64)*.016)-1);
const slope=z=>z>=-64?0:-.272*Math.sin((z+64)*.016);
const ink=0x191e35,steel=0x50586c,white=0xffefda,red=0xff493d,gold=0xffb02d,green=0x116664;
const closures=[[-351,-6],[-232,-2],[-125,-6]];
const stop=-5;
export function motorway(){
  return {z:-465,lane:-6,speed:16,steer:0,braking:false,age:0,closed:0,hitAt:[],bonus:0,stopped:false,notice:'',until:0};
}
export function drivingHint(d,touch){
  if(d.stopped)return 'Kiras Jacke liegt auf der Rückbank';
  if(d.z>-95)return d.braking?'Bremsen · Bis zur Haltelinie':touch?'Schranke! Zieh den Stick zurück':'Schranke! Mit S bremsen';
  if(d.age<d.until)return d.notice;
  const block=closures[d.closed];
  if(block&&block[0]-d.z<85)return block[1]===-6?'Baustelle · Links vorbeifahren':'Baustelle · Rechts vorbeifahren';
  return touch?'Stick vor · Seitlich lenken':'W Gas · A / D lenken · S bremsen';
}
export function stepMotorway(r,input,dt){
  const d=r.drive;
  d.age+=dt;
  const dismount=!!input.use&&!d.used;
  d.used=!!input.use;
  if(d.stopped)return dismount;
  const throttle=clamp(input.forward||0,-1,1);
  const brake=throttle<-.25||input.brake;
  const steer=clamp((input.strafe||0)-(input.turn||0),-1,1);
  d.steer+=(steer-d.steer)*(1-Math.exp(-12*dt));
  d.lane=clamp(d.lane-6.6*d.steer*dt,-7,-1);
  const target=brake?10:19+Math.max(0,throttle)*21;
  d.speed+=clamp(target-d.speed,-dt*(brake?17:6),dt*10);
  const distance=stop-d.z;
  if(distance<89&&brake)d.manual=true;
  if((brake||distance<49)&&!d.braking)r.events.push({type:'brake'});
  d.braking=brake||distance<49;
  // Progressive assistance prevents a head-on collision on every difficulty.
  d.speed=Math.min(d.speed,Math.sqrt(Math.max(0,distance)*32));
  d.z=Math.min(stop,d.z+d.speed*dt);
  const block=closures[d.closed];
  if(block&&d.z>=block[0]-2.4){
    const clean=Math.abs(block[1]-d.lane)>=2.32;
    d.closed++;d.until=d.age+1.24;
    if(clean){d.bonus+=4;d.notice='Sauber vorbei · Schutz +4';}
    else {d.hitAt[d.closed-1]=d.age;d.speed*=.6;d.notice='Pylonen erwischt';}
    r.events.push({type:clean?'pass':'slam'});
  }
  if(d.z>=stop-.05){
    d.speed=0;d.z=stop;d.stopped=true;d.stoppedAt=d.age;
    if(d.manual)d.bonus+=8;
    r.armor=Math.min(65,r.armor+d.bonus);
    r.events.push({type:'siren'});
  }
  return false;
}

export function roadView(d,still){
  const x=path(d.z)+d.lane,t=slope(d.z),v=still?0:d.speed/40;
  const pull=d.stopped?0:Math.min(1,(stop-d.z)/20);
  const bump=roadImpact(d,still);
  return {eye:[x-9*t,3.6+.35*pull+.09*bump,d.z-9.55+.53*bump],look:[x*(.29+.71*pull)+14*t,3.8-2.57*pull,d.z+10],
    fov:51+6*v+1.6*bump,roll:d.steer*v*1.6+1.8*bump};
}

function roadImpact(d,still){
  const age=d.age-(d.stoppedAt??d.hitAt.at(-1)??-100);
  return still||age>.64||age<0?0:Math.sin(26*age)*Math.exp(-6*age)*(d.stopped?.38:1);
}

function car(Mesh,paint,truck=false,player=false){
  const g=new Mesh();
  g.floor(0,.036,-.1,2.52,5,ink);
  g.box(0,.31,0,2.04,.66,4.41,paint,.55);
  if(player){
    // The same petrol body, rear bench and orange jacket as the dismount film.
    g.box(0,.965,.12,1.83,.064,2.36,ink);
    g.box(0,1.606,.12,1.84,.104,2.38,paint);
    g.box(0,1.023,1.256,1.647,.582,.042,0x324661);
    g.box(0,1.53,-1.077,.43,.058,.054,red);
    g.box(0,1.01,-.785,1.606,.171,.244,0x23283c);
    for(const s of [-1,1]){
      for(const z of [-1.016,.058,1.238])g.box(s*.856,.97,z,.11,.644,.108,paint);
      g.box(s*.855,1.014,.103,.044,.55,2.067,0x283954);
      g.box(s*.458,1.012,.038,.546,.298,.272,0x282539);
      g.box(s*.458,1.303,.038,.322,.152,.134,ink);
      g.box(s*.531,1.126,-.757,.389,.148,.19,0x222037);
      g.box(s*1.026,.646,.125,.035,.078,3.612,ink);
      g.box(s*1.025,.356,.004,.052,.112,3.72,steel);
      g.box(s*.74,.564,-2.221,.48,.297,.098,ink);
      g.box(s*.74,.612,-2.276,.376,.061,.042,gold);
      g.box(s*.718,.746,-2.276,.332,.093,.042,red);
      g.box(s*.798,.983,-.933,.071,.572,.191,paint);
    }
    g.box(0,.932,-1.664,1.936,.114,.995,paint);
    g.box(0,.972,1.693,1.914,.096,.886,paint);
  }else{
    g.box(0,.96,.12,1.84,.74,2.38,paint);
    g.box(0,1.02,.12,1.886,.54,2.05,0x25364e);
    g.box(0,1.03,.12,1.61,.53,2.44,0x25364e);
    g.box(-.51,1.05,-1.12,.22,.49,.03,0x90aec3);
  }
  g.box(0,.386,-2.219,1.979,.172,.169,player?ink:steel);
  g.box(0,.59,-2.224,.57,.186,.09,white);
  if(truck)g.box(0,.8,-.76,2.29,2.71,4.21,white,.47);
  for(const s of [-1,1]){
    if(!player)g.box(s*.77,.73,-2.21,.41,.13,.08,red);
    g.box(s*.706,.66,2.21,.49,.2,.092,white);
    g.box(s*1.05,1.02,1.07,.31,.16,.27,paint);
    for(const z of [-1.34,1.34]){
      g.box(s*.96,.048,z,.34,.58,.72,ink);
      g.box(s*1.13,.16,z,.04,.34,.45,steel);
    }
  }
  return g;
}

function roadworks(Mesh,show,lane,z){
  const g=new Mesh();
  for(let j=0;j<3;j++){
    const x=(j-1)*1.08;
    g.box(x,0,0,.85,1.24,.83,red);
    g.box(x,.61,0,.87,.33,.86,white);
  }
  g.box(0,1.28,0,3.01,1.68,.34,ink);
  g.label(lane===-6?'<<':'>>',0,2.13,-.18,.244,gold);
  const entity=show(g,'A7 · Baustelle');
  entity.setPosition(path(z)+lane,0,z);
  entity.setEulerAngles(0,Math.atan(slope(z))*57.296,0);
  return entity;
}

function carriageway(g,p){
  for(let z=-488;z<0;z+=4){
    const m=z+2;
    g.floor(0,0,m,20,4,p.road);
    if(z<-28){
      g.box(0,0,m,.56,.86,4,steel);
      g.box(0,.86,m,.61,.08,4,white);
    }
    for(const s of [-1,1]){
      if(z<-28)g.floor(s*.7,.014,m,.12,4,gold);
      g.floor(s*4,.012,m,.135,2.05,white);
      g.floor(s*8,.012,m,.17,4,white);
      g.box(s*9.85,-1,m,.42,1.76,4,steel);
      g.box(s*9.85,.76,m,.44,.16,4,white);
      g.box(s*9.85,.911,m,.14,.36,.14,steel);
      g.box(s*9.85,1.26,m,.17,.17,.16,s>0?gold:red);
      if(z%24===0){
        g.box(s*9.86,.84,m,.21,6.68,.21,steel);
        g.beam(s*9.86,7.39,m,s*7.21,8.4,m,.19,steel);
        g.box(s*7,8.18,m,1.25,.19,.38,white);
      }
    }
  }
  for(const z of [-426,-306,-184,-79]){
    for(const s of [-1,1])g.box(s*9.12,0,z,.38,8,.43,green);
    g.box(0,7.65,z,18.4,.43,.48,steel);
    g.box(-4.6,5.38,z,8.65,3.12,.4,white);
    g.box(-4.6,5.48,z-.16,8.45,2.92,.28,z===-79?0x862b33:green);
    g.label(z===-79?'STOP':'A7 INVER',-4.6,7.45,z-.324,.227,white);
    for(const x of [-2.35,-6.85]){
      const c=z===-79?red:0x8affde;
      for(const side of [-1,1])g.beam(x+.34*side,6.28,z-.34,x,5.92,z-.34,.14,c);
      g.box(x,6,z-.34,.132,.53,.07,c);
    }
  }
  // The western arch frames the final run. Coloured markers continue
  // into the matching towers on the far side of the stop line.
  for(const z of [-278,-246]){
    for(const s of [-1,1]){
      g.box(11*s,-11,z,2.4,31,2.32,green);
      g.box(11*s,20,z,.55,.59,.55,red);
      for(let n=1;n<6;n++)for(const sign of [-1,1])
        g.beam(11*s,19-n*.56,z,11*s,.72,z+sign*n*3,.13,0xedbd9a);
    }
    g.box(0,14,z,22,1.2,1.2,green);
    g.box(0,14.07,z-.633,22,.12,.19,0x5affda);
  }
  for(const [z,lane] of closures){
    for(let j=0;j<6;j++){
      const x=lane+(lane===-6?-1:1)*(1.6-j*.62),a=z-15+j*2;
      g.box(x,0,a,.47,.16,.47,ink);
      g.box(x,.16,a,.32,.45,.32,0xff7536);
      g.box(x,.56,a,.33,.18,.33,white);
      g.box(x,.74,a,.26,.22,.26,red);
    }
    for(let i=0;i<3;i++)g.floor(lane,.023,z-20-i*2,3.43,.45,gold);
  }
  for(let i=0;i<g.positions.length;i+=3)g.positions[i]+=path(g.positions[i+2]);
  g.floor(-16,-11,-265,322,460,0x234d68);
  for(let i=0;i<200;i++){
    const x=27+Math.sin(i*2.1)*17;
    const z=-50-(i*19)%418;
    if(i%7===0)g.box(x+15,-11,z,8,12+(i%20),12,p.tower);
    g.floor(i%2?x:-x-39,-10.9,z,3+i%7,.42,i%3?p.glint:0xe29789);
  }
  g.floor(-4,.031,-1.6,8,.44,white);
  for(let i=0;i<5;i++)g.floor(-4,.027,-14-i*2,8,.27,gold);
  for(const x of [-9,1.74,9]){
    g.box(x,0,-.39,.71,2.31,.82,ink);
    g.box(x,1.92,-.39,.75,.23,.86,white);
    g.box(x,2.34,-.39,.51,.36,.54,red);
  }
}

export function motorwayArt(Mesh,show,r,p){
  const road=new Mesh();
  carriageway(road,p);
  show(road,'A7 · Küstenautobahn');
  const coupe=show(car(Mesh,r.inver.paint,false,true),'A7 · Westkai');
  coupe.setLocalScale(.92,.9,.91);
  coupe.setPosition(-6,0,stop);
  const traffic=r.drive?[gold,white,0x3d90be,red].map((paint,i)=>show(car(Mesh,paint,i===1),'A7 · Gegenverkehr')):[];
  const works=r.drive?closures.map(([z,x])=>roadworks(Mesh,show,x,z)):[];
  let active=!!r.drive;
  return (d,loose,now)=>{
    if(active&&!d){active=false;for(const v of [...traffic,...works])v.destroy();}
    if(d){
      const x=path(d.z)+d.lane;
      const jolt=roadImpact(d,r.stillCuts), yaw=Math.atan(slope(d.z)-.125*d.steer);
      coupe.setPosition(x,.035*Math.abs(jolt),d.z);
      coupe.setEulerAngles((d.braking&&d.speed>3?.85:0)+3.6*jolt,yaw*57.296,-1.94*d.steer+1.86*jolt);
      // Occupants belong to the driving sequence only. They leave the car
      // before the playable bridge section, even on checkpoint reloads.
      const detail=(side,h,z,w,a,b,color)=>loose.box(x+side*Math.cos(yaw)+z*Math.sin(yaw),h,d.z+z*Math.cos(yaw)-side*Math.sin(yaw),w,a,b,color);
      detail(.42,1.18,.26,.386,.204,.359,ink);
      detail(.42,1.34,.26,.396,.128,.383,red);
      detail(.42,1.408,.26,.322,.055,.29,red);
      detail(.42,1.331,.042,.155,.028,.017,gold);
      detail(-.09,1.088,-.744,.631,.13,.29,0xe86f3a);
      detail(-.16,1.146,-.733,.44,.078,.21,0xff9151);
      for(const [i,sign] of works.entries()){
        const [z,offset]=closures[i];
        sign.enabled=d.z<z+13&&z-d.z<155;
        if(!sign.enabled||d.hitAt[i]==null)continue;
        const t=clamp((d.age-d.hitAt[i])/.21,0,1);
        sign.setPosition(path(z)+offset+(offset===-6?-1:1)*2*t,.45*t,z+3.1*t);
        sign.setEulerAngles(86*t,0,0);
      }
      for(const [i,v] of traffic.entries()){
        const z=-42-((d.age*27+i*124)%490);
        v.enabled=Math.abs(z-d.z)<147;
        if(v.enabled){
          v.setPosition(path(z)+(i%2?2:6),0,z);
          v.setEulerAngles(0,180+Math.atan(slope(z))*57.296,0);
        }
      }
      if(d.braking){
        for(const side of [-1,1])detail(side*.68,.717,-2.091,.339,.096,.079,0xff9981);
        detail(0,1.405,-1.006,.404,.053,.063,0xff9981);
      }
    }
    for(const x of [-9,1.74,9]){
      const flash=r.stillCuts||Math.sin((d?.age??now)*7+x)>0;
      loose.box(x,2.6,-.76,.41,.27,.13,flash?gold:red);
    }
  };
}
