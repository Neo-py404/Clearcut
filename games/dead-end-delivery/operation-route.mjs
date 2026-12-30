// The toll plaza shares its origin with the combat bridge. Looking +Z, left is +X.
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
export const start=-4805,stop=-5,finish=-24;
export const rampLength=16,rampHeight=1.6;
// The front bumper crosses the timing stripe before the car rolls to the gate.
export const timingPoint=finish-2.1;
export const stretches=[
  {z:start,name:'Werftzufahrt',pace:32},
  {z:-4032,name:'Hafenring',pace:34},
  {z:-3520,name:'Containerkai',pace:34},
  {z:-3008,name:'Deichkurve',pace:36},
  {z:-2496,name:'Windpark',pace:37},
  {z:-1984,name:'Güterhafen',pace:38},
  {z:-1536,name:'Felsentunnel',pace:40},
  {z:-1088,name:'Nordbrücke',pace:42},
  {z:-576,name:'Grenzweg',pace:44}
];
export const tunnel=z=>z>=-1408&&z<-1184;

// Smooth grades with a flat landing at the join. A shared profile keeps the
// road, tires, safety rails, approaching traffic and eye line in agreement.
const bends=[
  [-5056,0,0],[-4330,0,0],[-4120,-14,17],[-3872,-14,17],
  [-3680,2,4],[-3480,-8,2],[-3210,10,15],
  [-2930,2,5],[-2680,-14,19],[-2390,3,24],[-2200,12,8],
  [-2020,1,0],[-1800,1,0],[-1620,-10,9],[-1460,1,15],[-1250,12,23],
  [-1030,-4,11],[-786,11,22],[-530,-5,7],[-321,9,1],[-100,0,0]
];
export function profile(z){
  let i=1;
  while(i<bends.length-1&&z>bends[i][0])i++;
  const [a,x,y]=bends[i-1],[b,X,Y]=bends[i],t=clamp((z-a)/(b-a),0,1);
  const q=t*t*(3-2*t),s=6*t*(1-t)/(b-a);
  return {x:x+(X-x)*q,y:y+(Y-y)*q,dx:(X-x)*s,dy:(Y-y)*s};
}

// Trucks enter beyond the fog. Each travels on its own clock and comes to
// a stop at the tail of its queue if the player hangs back. The stopping
// positions leave a clear lane between vehicles even at minimum speed.
export const hazards=[
  [-4440,-6,'freight',13],[-4184,-2,'work'],[-3952,-6,'ramp'],
  [-3680,-6,'freight',13],[-3390,-2,'freight',14],[-3150,-6,'freight',15],
  [-2930,0,'speed'],[-2750,-2,'freight',15],[-2520,-6,'freight',16],
  [-2300,-2,'freight',16],[-2110,-6,'freight',15],[-1960,-2,'work'],[-1872,-2,'ramp'],
  [-1748,-6,'pipes'],[-1652,-2,'load'],[-1544,-6,'work'],[-1392,0,'speed'],[-1276,-6,'work'],
  [-1158,-2,'load'],[-1030,-6,'work'],[-918,-2,'freight',16],[-752,-6,'load'],
  [-644,-2,'work'],[-537,-6,'pipes'],[-444,0,'speed'],[-356,-2,'work'],
  [-274,-6,'load'],[-194,-2,'work'],[-118,-6,'load']
].map(([z,lane,kind,pace])=>({z,lane,kind,pace}));
export function obstacleZ(block,d){
  return d.trucks[block.z]?.z??block.z;
}
export function motorway(entrySpeed,difficulty=0,inspection){
  const trucks={};
  for(const b of hazards)if(b.pace)trucks[b.z]={z:b.z-118,speed:b.pace};
  return {z:start,lane:-6,speed:clamp(entrySpeed||16,10,32),steer:0,braking:false,age:0,
    limit:180,arrived:null,trucks,passed:0,clean:0,section:0,closed:0,hitAt:[],bonus:0,
    drift:0,scrape:0,boostUntil:0,boosts:0,lift:0,rise:0,air:false,onRamp:false,landedAt:-10,
    stopped:false,notice:'',until:0,look:0,tilt:0,head:0,pitch:0,hornAt:-10,seat:null,
    ...(inspection?{speed:0,z:stop,arrived:0,stopped:true,stoppedAt:-2,seat:'search',lane:inspection.lane,
      bonus:inspection.bonus,section:stretches.length-1,closed:hazards.length}:{})};
}
export const interior=d=>d.seat!=null||Math.abs(d.head)>.001||Math.abs(d.look)>.001||Math.abs(d.pitch)>.001||Math.abs(d.tilt)>.001;
export const lookingAway=d=>!d.seat&&(Math.abs(d.look)>.03||Math.abs(d.tilt)>.03);
export const facingRear=d=>Math.abs(d.head)>2.49;
export const canExit=d=>d.seat==='armed'&&d.age-d.takenAt>=.93;
// A short look ahead compensates for steering inertia. This feeds only the
// driver's directions. Neither the lane nor the car heading snaps to a bend.
export function steeringCue(d){
  if(d.arrived!=null)return '';
  const b=hazards[d.closed],gap=b&&obstacleZ(b,d)-d.z;
  let lane=-4.1;
  const hazard=b?.lane&&gap<(b.kind==='ramp'?99:Math.max(70,d.speed*2.35));
  if(hazard){
    lane=b.kind==='ramp'?b.lane:b.lane===-6?-2.32:-5.78;
  }
  const dx=profile(d.z+d.speed*.19).x-profile(d.z).x;
  const error=lane+dx-d.lane+d.steer*(.68+d.drift);
  // Hold a prompt until the driver has made a useful correction. On open
  // road both lanes are fine, so only warn before reaching the shoulder.
  const tolerance=hazard?.97:2.1;
  return error>(d.steer<-.32?.15:tolerance)?'←':error<-(d.steer>.32?.15:tolerance)?'→':'';
}
export function drivingHint(d,touch){
  if(d.seat==='armed')return canExit(d)?'Waffe bereit · Raus aus dem Wagen!':'M50 · Ausrüsten';
  if(d.seat==='search')return facingRear(d)?'Auf Kiras Jacke · M50':
    (touch?'Wische zur Rückbank oder tippe unten':'B oder ziehen · Schau auf die Rückbank');
  if(d.stopped)return 'Polizeikontrolle · Inver';
  if(d.arrived!=null)return 'Rechtzeitig in Inver';
  if(d.z>-100)return d.manual?'Bis zur Haltelinie':touch?'Schranke! Stick zurück':'Schranke! Mit S bremsen';
  const b=hazards[d.closed],gap=b&&obstacleZ(b,d)-d.z;
  if(b?.kind==='speed'&&gap<110){
    return d.speed*3.6<=95?'Tempo halten · 95 km/h':touch?'Stick zurück · Max. 95 km/h':'S bremsen · Max. 95 km/h';
  }
  if(b?.pace&&gap<14&&d.hitAt[d.closed]!==undefined&&Math.abs(b.lane-d.lane)<2.27)return 'LKW · Spur wechseln';
  if(d.age-d.hitAt[d.closed]<.85)return d.notice;
  if(d.scrape)return 'Strassenrand bremst · Gegenlenken';
  if(b?.kind==='ramp'&&gap<99)return 'Schanze · Boost';
  if(b?.lane&&gap<Math.max(70,d.speed*2.35)){
    if(b.pace&&d.trucks[b.z].signal>d.age)return 'LKW bremst';
    if(b.pace&&gap<14)return 'LKW ganz überholen';
    const what=b.pace?'LKW':b.kind==='work'?'Baustelle':b.kind==='pipes'?'Rohre':'Kisten';
    return gap<=0?'Spur halten':what+' · '+Math.ceil(gap)+' m';
  }
  if(d.boostUntil>d.age)return (d.air?'Sprung · ':'')+'Boost '+(d.boostUntil-d.age).toFixed(1).replace('.',',')+' s';
  if(d.age<d.until)return d.notice;
  if(lookingAway(d))return touch?'Nach vorn · Zurück zur Strasse':'B · Zurück zur Strasse';
  if(d.drift>.45)return 'Drift';
  return touch?'Stick vor · Seitlich lenken':'W Gas · A / D lenken · Shift driften';
}
function lookAround(d,input,dt,still){
  if(input.rear){
    d.look=lookingAway(d)?0:d.head>.5?Math.PI:-2.89;
    d.tilt=d.look?-.43:0;
  }
  if(input.lookX||input.lookY){
    d.look=clamp(d.look+(input.lookX||0),-Math.PI,Math.PI);
    d.tilt=clamp(d.tilt+(input.lookY||0),-.68,.3);
    if(d.seat&&Math.abs(d.look)>2.49){
      d.look=d.look>0?Math.PI:-2.89;d.tilt=-.43;
    }
  }
  const blend=still?1:1-Math.exp(-8*dt);
  d.head+=(d.look-d.head)*blend;d.pitch+=(d.tilt-d.pitch)*blend;
}
function dismount(r,input,dt){
  const d=r.drive,press=input.use&&!d.holding;
  d.holding=!!input.use;
  if(!d.seat){
    if(d.age-d.stoppedAt>=.9){
      d.seat='search';d.look=d.head=d.tilt=d.pitch=0;
      r.events.push({type:'inspection'});
    }
    return false;
  }
  if(d.seat==='search'){
    lookAround(d,input,dt,r.stillCuts);
    if(press&&facingRear(d)){
      d.seat='armed';d.takenAt=d.age;
      r.events.push({type:'equip'});
    }
    return false;
  }
  if(r.stillCuts||d.age-d.takenAt>.48)d.look=d.tilt=0;
  lookAround(d,{},dt,r.stillCuts);
  return press&&canExit(d);
}
function encounter(r,dt){
  const d=r.drive;
  for(const b of hazards){
    if(!b.pace)continue;
    const truck=d.trucks[b.z];
    if(truck.z-d.z>190||truck.z<d.z-184)continue;
    const target=b.pace*(truck.signal>d.age?.64:1);
    const rolling=truck.speed+clamp(target-truck.speed,-4*dt,2.4*dt);
    truck.speed=Math.min(rolling,Math.sqrt(Math.max(0,b.z+63-truck.z)*9));
    truck.z=Math.min(b.z+63,truck.z+truck.speed*dt);
  }
  const b=hazards[d.closed];
  if(!b)return;
  const truck=d.trucks[b.z],z=obstacleZ(b,d),gap=z-d.z;
  if(b.kind==='ramp'){
    if(gap>rampLength)return;
    const linedUp=Math.abs(d.lane-b.lane)<=1.62;
    if(gap>rampLength-2&&linedUp)d.onRamp=true;
    if(d.onRamp&&!linedUp){
      // Leaving the side early drops the tyres back onto the road, without
      // snapping down from the deck or granting the full take-off boost.
      d.onRamp=false;d.air=true;d.rise=0;
    }
    if(d.onRamp){
      d.lift=(1-Math.max(0,gap)/rampLength)*rampHeight;
      if(gap<=0){
        d.onRamp=false;d.air=true;d.rise=5.3;d.boosts++;d.boostUntil=d.age+3;
        d.speed=Math.max(35,d.speed+9);
        r.events.push({type:'boost'});
      }
    }
    if(gap<=0)d.closed++;
    return;
  }
  const reach=truck?5.55:b.kind==='work'?2.65:2.85;
  const clearance=truck?2.27:2.49;
  if(b.lane&&Math.abs(gap)<reach&&Math.abs(b.lane-d.lane)<clearance){
    if(d.hitAt[d.closed]===undefined){
      d.hitAt[d.closed]=d.age;
      d.speed*=truck?.59:.68;
      d.boostUntil=0;
      d.notice=truck?'Auffahrunfall · Spur wechseln':'Kollision · Tempo verloren';
      d.until=d.age+1.4;
      r.events.push({type:'slam'});
    }
    if(truck){
      if(gap>reach-1){
        d.z=z-reach;
        d.speed=Math.min(d.speed,truck.speed);
      }else{
        // Do not let the driver cut through the trailer halfway through a pass.
        d.lane=b.lane+(b.lane===-6?1:-1)*clearance;
      }
    }
  }
  if(gap>(b.lane?-reach:0))return;
  const hit=d.hitAt[d.closed]!==undefined;
  d.closed++;
  if(truck)d.passed++;
  if(hit)return;
  const clean=b.lane||d.speed*3.6<=95;
  if(clean){
    d.clean++;
    d.notice=truck?'LKW überholt':b.lane?'Sauber vorbei':'Tempo stimmt';
    if(d.bonus<17){d.notice+=' · Schutz +1';d.bonus++;}
  }else d.notice='Geblitzt · Kein Zusatzschutz';
  d.until=d.age+1.17;
  r.events.push({type:clean?'pass':'siren'});
}

function drive(r,input,dt){
  const d=r.drive;
  const throttle=clamp(input.forward||0,-1,1);
  const brake=throttle<-.25||input.brake;
  const steer=clamp((input.strafe||0)-(input.turn||0),-1,1);
  const distance=stop-d.z;
  if(stretches[d.section+1]?.z<=d.z)d.section++;
  const boosting=d.age<d.boostUntil;
  const pace=stretches[d.section].pace+2*r.inver.difficulty+(boosting?12:0);
  // An angled stick must still give full throttle. Releasing the pedal coasts.
  const target=brake?9:throttle>.19||boosting?pace:20;
  const sliding=d.speed>22&&!d.air&&Math.abs(steer)>.5&&(input.sprint||r.touch&&Math.abs(steer)>.86);
  d.drift+=((sliding?1:0)-d.drift)*(1-Math.exp(-5*dt));
  const grip=d.air?5:13-6*d.drift;
  d.steer+=(steer-d.steer)*(1-Math.exp(-grip*dt));
  d.speed+=clamp(target-d.speed,-dt*(brake?19:3),dt*12);
  if(distance<95&&brake)d.manual=true;
  if((brake||distance<49)&&!d.braking)r.events.push({type:'brake'});
  d.braking=brake||distance<49;
  d.speed=Math.min(d.speed,Math.sqrt(Math.max(0,distance)*32));
  const z=Math.min(stop,d.z+d.speed*dt);
  // Integrate lateral movement in world space. The road travels sideways
  // under an unsteered car. Even at a blocked bumper, steering stays live.
  const speed=(8.3+2.1*d.drift)*(d.air?.52:1);
  const lane=d.lane+profile(d.z).x-profile(z).x-speed*d.steer*dt;
  d.lane=clamp(lane,-6.94,-1.35);
  d.scrape=lane<=-6.94?-1:lane>=-1.35?1:0;
  if(d.scrape&&!d.air&&d.speed>15)d.speed=Math.max(15,d.speed-21*dt);
  d.z=z;
  if(d.air){
    d.rise-=14*dt;
    d.lift=Math.max(0,d.lift+d.rise*dt);
    if(!d.lift){
      d.air=false;d.rise=0;d.landedAt=d.age;
      r.events.push({type:'tyres'});
    }
  }else if(!d.onRamp)d.lift=0;
  encounter(r,dt);
  if(d.arrived==null&&d.z>=timingPoint-1e-6)d.arrived=d.age;
  if(d.z>=stop-.05){
    d.speed=0;d.z=stop;d.stopped=true;d.stoppedAt=d.age;d.holding=!!input.use;
    if(d.manual)d.bonus+=3;
    r.armor=Math.min(65,r.armor+d.bonus);
    r.events.push({type:'siren'});
  }else if(d.arrived==null&&d.age>=d.limit){
    r.phase='lost';d.speed=0;
    r.events.push({type:'siren'});
  }
}
export function stepMotorway(r,input,dt){
  const d=r.drive;
  if(r.phase!=='active')return false;
  if(d.stopped){
    d.age+=dt;
    return dismount(r,input,dt);
  }
  if(input.view){r.first=!r.first;d.look=d.head=d.tilt=d.pitch=0;}
  lookAround(d,input,dt,r.stillCuts);
  if(input.horn&&d.age-d.hornAt>.45){
    d.hornAt=d.age;r.events.push({type:'horn'});
    const truck=d.trucks[hazards[d.closed]?.z];
    if(truck&&truck.speed>0&&truck.z>d.z&&truck.z-d.z<66)truck.signal=d.age+1.9;
  }
  // Keep bumper and side-contact tests continuous on lower frame-rate devices.
  const steps=Math.ceil(dt*60);
  for(let i=0;i<steps&&!d.stopped&&r.phase==='active';i++){
    const tick=d.arrived==null?Math.min(dt/steps,d.limit-d.age):dt/steps;
    d.age+=tick;
    drive(r,input,tick);
  }
  return false;
}
