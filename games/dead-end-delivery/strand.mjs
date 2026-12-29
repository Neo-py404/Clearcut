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

// A fin circles before committing to a straight pass through the last
// sighting. The player can swim across that line or board a craft to evade.
export function tickShore(s,dt){
  const alert=s.fin;
  if(!s.swimming||s.interior||s.crossing||s.jail||s.defeat||s.emergency||!zone(s)){
    if(alert) s.fin=null;
    return;
  }
  if(!alert){
    if(!wildWater(s)||s.time<(s.finCooldown||0)||s.coast?.active||s.voyage?.active||s.trialIndex!==null)return;
    const index=clamp(Math.round((s.z-105)/111),0,2);
    const from=patrolFish(index,s.time);
    if(Math.hypot(s.x-from.x,s.z-from.z)>43)return;
    s.fin={...from,index,age:0,phase:'approach'};
    return;
  }
  const a=alert;
  a.age+=dt;
  const distance=Math.hypot(a.x-s.x,a.z-s.z);
  if(a.phase==='approach'){
    if(!wildWater(s)){a.phase='dive';a.age=0;}
    else if(distance<11){
      a.phase='warn';a.age=0;
      s.events.push({type:'notification',text:'Hai! Seitlich wegschwimmen.'});
    }else{
      a.heading=Math.atan2(s.x-a.x,s.z-a.z);
      a.x+=Math.sin(a.heading)*6.15*dt;
      a.z+=Math.cos(a.heading)*6.15*dt;
    }
  }else if(a.phase==='warn'){
    if(a.age<1.2){
      a.tx=s.x;a.tz=s.z;
      if(distance<8){a.x-=dt*4.8;a.z+=dt*.7;}
      a.heading=Math.atan2(a.tx-a.x,a.tz-a.z);
    }
    if(a.age>2.55){a.phase='rush';a.age=0;}
  }else if(a.phase==='rush'){
    const x=a.x+Math.sin(a.heading)*dt*10.8,z=a.z+Math.cos(a.heading)*dt*10.8;
    if(a.age>1.73||x>waterline(z)-3.6){
      a.phase='dive';a.age=0;
    }else{
      a.x=x;a.z=z;
      if(Math.hypot(s.x-x,s.z-z)<1.85){
        if(s.rating==='brutal'){
          s.health=Math.max(0,s.health-18);
          s.events.push({type:'notification',text:'Haibiss · −18 Leben'});
        }else s.events.push({type:'notification',text:'Die Flosse streift dich! Zurück zum Strand.'});
        a.phase='dive';a.age=0;
      }
    }
  }else if(a.age>.86){
    s.finCooldown=s.time+15;
    s.fin=null;
  }
  a.x=Math.min(a.x,waterline(a.z)-3.6);
}
