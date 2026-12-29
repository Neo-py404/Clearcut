// The toll plaza shares its origin with the combat bridge. As the camera
// looks down +Z, left is +X.
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
export const start=-1989,stop=-5;
export const stretches=[
  {z:start,name:'Hafenring',pace:32},
  {z:-1536,name:'Felsentunnel',pace:35},
  {z:-1088,name:'Nordbrücke',pace:39},
  {z:-576,name:'Grenzweg',pace:42}
];
export const tunnel=z=>z>=-1408&&z<-1184;

// Smooth grades with a flat landing at the join. A shared profile keeps the
// road, tires, safety rails, approaching traffic and eye line in agreement.
const bends=[
  [-2048,-3,0],[-1810,20,0],[-1620,-22,5],[-1460,1,12],[-1250,17,16],
  [-1030,-14,10],[-786,14,16],[-530,-12,4],[-321,19,1],[-100,0,0]
];
export function profile(z){
  let i=1;
  while(i<bends.length-1&&z>bends[i][0])i++;
  const [a,x,y]=bends[i-1],[b,X,Y]=bends[i],t=clamp((z-a)/(b-a),0,1);
  const q=t*t*(3-2*t),s=6*t*(1-t)/(b-a);
  return {x:x+(X-x)*q,y:y+(Y-y)*q,dx:(X-x)*s,dy:(Y-y)*s};
}

// Lane changes start with 4–5 s of room and end with 1.7 s on hard. Blue
// tunnel gates check the driver's actual speed. There is no random obstacle
// just beyond a blind bend and no two simultaneous compulsory lane changes.
export const hazards=[
  [-1816,-6,'work'],[-1668,-2,'freight'],
  [-1524,-6,'load'],[-1392,0,'speed'],[-1276,-2,'work'],[-1164,-6,'freight'],
  [-1044,-2,'load'],[-935,-6,'work'],[-828,-6,'freight'],[-728,-2,'load'],[-631,-6,'work'],
  [-537,-2,'freight'],[-444,0,'speed'],[-356,-6,'load'],[-274,-2,'work'],[-194,-6,'freight'],[-118,-2,'load']
].map(([z,lane,kind])=>({z,lane,kind}));
export function obstacleZ(block,d){
  // A slower freight truck advances with the convoy. Its rear and the lane
  // check both reach the same spot, also when the player slows down.
  return block.kind==='freight'?block.z+3.3+clamp((d.z-block.z+2.4)*.28,-76,35):block.z;
}
export function motorway(entrySpeed){
  return {z:start,lane:-6,speed:clamp(entrySpeed||16,10,32),steer:0,braking:false,age:0,
    section:0,closed:0,hitAt:[],bonus:0,stopped:false,notice:'',until:0};
}
export function drivingHint(d,touch){
  if(d.stopped)return 'Kiras Jacke · Rückbank';
  if(d.z>-100)return d.braking?'Bis zur Haltelinie':touch?'Schranke! Stick zurück':'Schranke! Mit S bremsen';
  const block=hazards[d.closed],distance=block?.z-d.z;
  if(block&&distance<(block.lane?Math.max(66,d.speed*2.25):101)){
    if(!block.lane)return d.speed*3.6<=95?'Tempo halten · 95 km/h':touch?'Stick zurück · Max. 95 km/h':'S bremsen · Max. 95 km/h';
    const left=block.lane===-6;
    return (left?'←  Links':'Rechts  →')+'  ·  '+Math.ceil(distance)+' m';
  }
  if(d.age<d.until)return d.notice;
  return touch?'Stick vor · Seitlich lenken':'W Gas · A / D lenken · S bremsen';
}

export function stepMotorway(r,input,dt){
  const d=r.drive;
  d.age+=dt;
  if(d.stopped)return d.age-d.stoppedAt>=1.08;
  if(input.view)r.first=!r.first;
  const throttle=clamp(input.forward||0,-1,1);
  const brake=throttle<-.25||input.brake;
  const steer=clamp((input.strafe||0)-(input.turn||0),-1,1);
  const distance=stop-d.z;
  if(stretches[d.section+1]?.z<=d.z)d.section++;
  const pace=stretches[d.section].pace+2*r.inver.difficulty;
  const target=brake?9:20+Math.max(0,throttle)*(pace-20);
  d.steer+=(steer-d.steer)*(1-Math.exp(-12*dt));
  d.lane=clamp(d.lane-7.75*d.steer*dt,-7,-1);
  if(Math.abs(steer)<.08){
    // Letting go of a touch stick recovers to the nearer lane only. The
    // driver still chooses a side and must react to the next obstruction.
    d.lane+=((d.lane>-4?-2:-6)-d.lane)*(1-Math.exp(-3*dt));
  }
  d.speed+=clamp(target-d.speed,-dt*(brake?19:6),dt*10);
  if(distance<95&&brake)d.manual=true;
  if((brake||distance<49)&&!d.braking)r.events.push({type:'brake'});
  d.braking=brake||distance<49;
  d.speed=Math.min(d.speed,Math.sqrt(Math.max(0,distance)*32));
  d.z=Math.min(stop,d.z+d.speed*dt);
  const block=hazards[d.closed];
  if(block&&d.z>=block.z-2.4){
    const clean=block.lane?Math.abs(block.lane-d.lane)>=2.4:d.speed*3.6<=95;
    d.closed++;d.until=d.age+1.18;
    if(clean){d.bonus++;d.notice=(block.lane?'Sauber vorbei':'Tempo stimmt')+' · Schutz +1';}
    else if(!block.lane){d.notice='Geblitzt · Kein Bonus';d.speed*=.78;}
    else {d.hitAt[d.closed-1]=d.age;d.speed*=.52;d.notice='Streifschaden';}
    r.events.push({type:clean?'pass':block.lane?'slam':'siren'});
  }
  if(d.z>=stop-.05){
    d.speed=0;d.z=stop;d.stopped=true;d.stoppedAt=d.age;
    if(d.manual)d.bonus+=3;
    r.armor=Math.min(65,r.armor+d.bonus);
    r.events.push({type:'siren'});
  }
  return false;
}
