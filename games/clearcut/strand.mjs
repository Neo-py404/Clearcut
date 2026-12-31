// The beach, the world mesh and the paper map sample the same 3 m shoreline.
// Leave the ferry, harbour and marked buoy fairways unobstructed.
const low=51,high=384,step=3;
const width=[];
for(let z=low;z<=high;z+=step) {
  const t=Math.min(1,(z-low)/35,(high-z)/32);
  // The rescue boat returns diagonally from the northern survey buoy.
  const w=t*(19+4.1*Math.sin(z*.044)+2.2*Math.cos(z*.095)+.61*Math.cos(z*.27));
  width.push(Math.min(w,(high-z)*(.093+.011*Math.sin(z*.12))));
}
export function beachWidth(z){
  if(z<=low||z>=high)return 0;
  const u=(z-low)/step, i=Math.floor(u);
  return width[i]+(width[i+1]-width[i])*(u-i);
}
export const onSand=(x,z)=>z>low&&z<high&&x<=-270&&x>=-296&&x>=-270-beachWidth(z);
export function beachHeight(x,z){
  const t=Math.min(1,Math.max(0,(-270-x)/Math.max(.01,beachWidth(z))));
  return .06-.96*(t*.26+t*t*.74);
}
export const sandEdge=width.map((w,i)=>({x:-270-w,z:low+step*i}));
export const skiBays=[97,206,258].map(z=>({x:-272.42-beachWidth(z),z,heading:-Math.PI/2}));
// Open-water travel extends beyond the terrain grid. Keep the coast, the
// named beach and the existing vehicle IDs stable for older saves.
export const SEA_LIMIT=1360;
export const surfBays=[
  ['Sonnenriff',962.8,105,1],['Nordkap',10,859.5,0],['Korallenspitze',570,758,0],
  ['Bernsteinbucht',275,-759.1,2],['Seeglasbucht',-462.8,-660,-1]
].map(([name,x,z,q])=>({name,x,z,heading:q*Math.PI/2}));
export const surfGates=surfBays.map((p,i)=>({id:'surf-'+i,kind:'beach',name:p.name+' · Jetski',
  x:p.x-Math.sin(p.heading)*7,z:p.z-Math.cos(p.heading)*7}));
// The two outer islands keep their own landing strips and unbuilt beaches.
// Give boat visitors a return option even if they arrived by air.
export const islandSkis=[{x:806,z:-744.9,heading:0},{x:-810,z:-673.4,heading:0}];
// Coordinates mark the low end. Leave buoy and salvage approaches free.
export const seaRamps=[...skiBays,...surfBays].map(({x,z,heading},i)=>{
  const dx=Math.round(Math.sin(heading)),dz=Math.round(Math.cos(heading)),run=i<3?42:64;
  return {x:x+dx*run,z:z+dz*run,dx,dz,heading};
});
export const rampLength=9,rampRise=2.7,rampWidth=8;

// Called at the same 60 Hz substeps as steering. Keep altitude reserved
// for aircraft, so a jump cannot change the boat's saved berth or controls.
export function rideRamp(s,dt){
  const jump=s.seaJump;
  if(jump){
    if(jump.vy!=null){
      jump.y+=dt*(jump.vy-6.5*dt);
      jump.vy-=13*dt;
      s.tilt=clamp(-jump.vy*1.6,-17,13);
      if(jump.y<=0){
        s.seaJump=null;
        s.seaSplash={x:s.x,z:s.z,at:s.time};
        s.tilt=0;
      }
      return;
    }
    const r=jump.ramp,dx=s.x-r.x,dz=s.z-r.z;
    const run=dx*r.dx+dz*r.dz;
    jump.y=clamp(run/rampLength,0,1)*rampRise;
    if(run<0){s.seaJump=null;return;}
    if(Math.abs(dx*r.dz-dz*r.dx)>rampWidth/2)jump.vy=0;
    else if(run>=rampLength)jump.vy=clamp(s.speed*.39,0,10.5);
    else s.tilt=-16.7;
    return;
  }
  if(s.speed<=0)return;
  for(const r of seaRamps){
    const dx=s.x-r.x,dz=s.z-r.z;
    if(Math.abs(dx)>1&&Math.abs(dz)>1)continue;
    const run=dx*r.dx+dz*r.dz;
    if(run>=0&&run<.8&&Math.abs(dx*r.dz-dz*r.dx)<rampWidth/2&&
      Math.sin(s.heading)*r.dx+Math.cos(s.heading)*r.dz>.6){
      s.seaJump={ramp:r,y:run*rampRise/rampLength};
      break;
    }
  }
}
export function beachName(x,z){
  if(onSand(x,z))return 'Sichelstrand';
  if(x>=-270&&x<=480&&z>=-420&&z<=480)return '';
  for(let i=0;i<surfGates.length;i++){
    const p=surfGates[i],dx=x-p.x,dz=z-p.z;
    if(dx*dx+dz*dz<38*38)return surfBays[i].name;
  }
  return '';
}
export const surfaceSwell=(x,z,t)=>.047*Math.sin(t*2.07+x*.43+z*.16)+.025*Math.sin(t*3.1-z*.32);
export const strandGate={id:'sichelstrand',x:-276,z:206,name:'Sichelstrand · Jetski',kind:'beach'};

export const beachObjects=[];
function stand(kind,x,z,w,d,h,n){
  beachObjects.push({kind,id:'strand:'+kind+':'+n,x,y:beachHeight(x,z),z,w,d,h,n});
}
for(let i=0;i<12;i++){
  const candidate=80+i*21;
  const conflict=skiBays.find(b=>Math.abs(candidate-b.z)<7);
  const z=conflict?conflict.z-7.5:candidate;
  const x=-271-beachWidth(z)*(.29+.072*Math.sin(i*7));
  stand('parasol',x,z,.14,.14,2.52,i);
  if(i%3!==0&&z<303)stand('sunBed',x-1.18,z+1.06,1.94,.72,.54,i);
  // Leave a full walking lane along the landward edge of the beach.
  if(i%4!==1)stand('seaPalm',-273.55-1.49*Math.cos(1.41*i),z-4.4,.61,.61,4.76,i);
}
for(const [i,bay] of skiBays.entries()){
  stand('lookoutBox',-275.2,bay.z+4.5,3.21,3.34,4.94,i);
  stand('redFlag',bay.x+7,bay.z-3,.13,.13,2.76,i);
}
for(const [i,z] of [89,142,198,248,284].entries())
  stand('angler',-269.47-beachWidth(z),z,.53,.57,1.81,i);

const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
const zone=s=>s.x<-270&&s.x> -436&&s.z>38&&s.z<402;
const waterline=z=>-270-beachWidth(z);
export function wildWater(s){
  return zone(s)&&s.x<waterline(s.z)-12;
}

export function patrolFish(i,t){
  const z=105+111*i+Math.sin(t*.177+i*.78)*23;
  return {x:-315-5*Math.cos(t*.177+i),z,heading:Math.atan2(.88*Math.sin(t*.177+i),4.07*Math.cos(t*.177+i*.78))};
}

function vesselPass(s){
  if(!zone(s)||s.speed<6||(s.seaJump?.y||0)>.3)return;
  const dx=Math.sin(s.heading),dz=Math.cos(s.heading);
  const boat=s.rideType==='boat';
  for(let i=0;i<3;i++){
    if(s.fledUntil?.[i]>s.time)continue;
    const p=patrolFish(i,s.time),x=p.x-s.x,z=p.z-s.z;
    if(Math.abs(x*dz-z*dx)>(boat?2:1.45)||Math.abs(x*dx+z*dz)>(boat?3.3:2.58))continue;
    (s.fledUntil??=[])[i]=s.time+34;
    s.seaSplash={...p,at:s.time,impact:s.rating==='brutal'};
    if(s.rating==='brutal')s.bloodPool={...p,at:s.time,depth:0};
    return;
  }
}

const shark={name:'Hai',damage:42,cause:'Haibiss',speed:10.8,warning:2.55};
const school={name:'Barrakudas',damage:26,cause:'Barrakudabiss',speed:13.4,warning:2.1};
const sword={name:'Schwertfisch',damage:34,cause:'Schwertfisch',speed:17,warning:2.34};

// A fin circles before committing to a straight pass through the last
// sighting. The player can swim across that line or board a craft to evade.
function oceanFin(s,depthAt){
  // Start beyond the visible shelf. Verify the entire approach in 3 m
  // steps so an offshore animal can never pass through a headland.
  const phase=s.heading+Math.sin(s.time*.134)*.66;
  for(const yaw of [phase,phase+1.6,phase-1.6,phase+Math.PI]){
    const u=Math.sin(yaw),v=Math.cos(yaw);
    let clear=true;
    for(let m=3;m<=30;m+=3)if(depthAt(s.x+u*m,s.z+v*m)<2.4){clear=false;break;}
    if(clear)return {x:s.x+u*30,z:s.z+v*30,heading:yaw+Math.PI,index:3,age:0,
      species:s.z<0?school:s.x<0?sword:shark,
      depth:Math.max(.33,s.dive.depth*.52),phase:'approach'};
  }
  return null;
}

export function tickShore(s,dt,depthAt){
  const alert=s.fin;
  const sailing=s.inCar&&(s.rideType==='boat'||s.rideType==='jetski');
  if(!sailing&&s.seaJump)s.seaJump=null;
  if(s.rating!=='brutal'&&s.bloodPool)s.bloodPool=null;
  if(sailing&&!s.crossing&&!s.defeat&&!s.emergency)vesselPass(s);
  const coast=zone(s),deep=!coast&&!!depthAt&&s.dive?.bed>3.6;
  if(!s.swimming||s.interior||s.crossing||s.jail||s.defeat||s.emergency||(!coast&&!deep)){
    if(alert) s.fin=null;
    return;
  }
  if(!alert){
    if(s.time<(s.finCooldown||0)||s.coast?.active||s.voyage?.active||s.trialIndex!==null)return;
    if(deep){
      // Casual swimmers have a quiet first crossing. Deep open water and
      // the far wrecks become risky if a swimmer lingers without a craft.
      const d=s.dive;
      d.offshore=(d.offshore||0)+dt;
      if(d.offshore>13&&d.bed>5){
        s.fin=oceanFin(s,depthAt);
        d.offshore=s.fin?0:10;
      }
      return;
    }
    if(!wildWater(s))return;
    // Faster predators in the gaps between the three roaming sharks.
    if(depthAt&&s.dive?.bed>4&&((s.z>136&&s.z<182)||(s.z>250&&s.z<291))){
      const animal=oceanFin(s,depthAt);
      if(animal){
        animal.species=s.z<200?school:sword;
        animal.coastal=true;
        s.fin=animal;
      }
      return;
    }
    const index=clamp(Math.round((s.z-105)/111),0,2);
    if(s.fledUntil?.[index]>s.time)return;
    const from=patrolFish(index,s.time);
    if(Math.hypot(s.x-from.x,s.z-from.z)>43)return;
    s.fin={...from,index,age:0,phase:'approach',species:shark};
    return;
  }
  const a=alert;
  const animal=a.species||shark;
  const ocean=a.index===3;
  a.age+=dt;
  const distance=Math.hypot(a.x-s.x,a.z-s.z);
  if(a.phase==='approach'||a.phase==='warn'&&a.age<1.2){
    const depth=a.depth||0;
    a.depth=depth+clamp((s.dive?.depth||0)-depth,-dt*3.9,dt*3.9);
  }
  if(a.phase==='approach'){
    if(ocean&&!a.coastal?!deep:!wildWater(s)){a.phase='dive';a.age=0;}
    else if(distance<11){
      a.phase='warn';a.age=0;
      s.events.push({type:'notification',text:animal.name+'! Seitlich wegschwimmen.'});
    }else{
      a.heading=Math.atan2(s.x-a.x,s.z-a.z);
      a.x+=Math.sin(a.heading)*6.15*dt;
      a.z+=Math.cos(a.heading)*6.15*dt;
    }
  }else if(a.phase==='warn'){
    if(a.age<1.2){
      a.tx=s.x;a.tz=s.z;
      if(distance<8){
        if(ocean){a.x-=Math.sin(a.heading)*dt*4.8;a.z-=Math.cos(a.heading)*dt*4.8;}
        else{a.x-=dt*4.8;a.z+=dt*.7;}
      }
      a.heading=Math.atan2(a.tx-a.x,a.tz-a.z);
    }
    if(a.age>animal.warning){a.phase='rush';a.age=0;}
  }else if(a.phase==='rush'){
    const x=a.x+Math.sin(a.heading)*dt*animal.speed,z=a.z+Math.cos(a.heading)*dt*animal.speed;
    if(a.age>1.73||(ocean?depthAt(x,z)<1.9:x>waterline(z)-3.6)){
      a.phase='dive';a.age=0;
    }else{
      a.x=x;a.z=z;
      if(Math.hypot(s.x-x,s.z-z,(s.dive?.depth||0)-(a.depth||0))<1.85){
        if(s.rating==='brutal'){
          s.health=Math.max(0,s.health-animal.damage);
          s.bloodPool={x:s.x,z:s.z,depth:s.dive?.depth||0,at:s.time};
          s.events.push({type:'notification',text:animal.cause+' · −'+animal.damage+' Leben'});
        }else s.events.push({type:'notification',text:'Knapp vorbei! Zurück zum Strand.'});
        a.phase='dive';a.age=0;
      }
    }
  }else if(a.age>.86){
    s.finCooldown=s.time+15;
    s.fin=null;
  }
  if(!ocean)a.x=Math.min(a.x,waterline(a.z)-3.6);
  if(depthAt){
    const bed=depthAt(a.x,a.z);
    a.depth=Math.min(a.depth||0,Math.max(0,bed-.57));
    if(bed<.68&&a.phase!=='dive'){a.phase='dive';a.age=0;}
  }
}
