import { surfaceHeight, trainAt } from './island.mjs';
import { carriage } from './island-art.mjs';
import { passengerBus } from './fleet-art.mjs';
import { riderAct } from './passenger-life.mjs';

const degrees=180/Math.PI;
const ramp=x=>Math.max(0,Math.min(x,1));
const ease=x=>ramp(x)**2*(3-2*ramp(x));
export function drivingLine(s) {
  return s.inCar && s.rideType==='bus' && s.activities?.active?.id==='line8';
}

// In driver mode, walk riders between the actual curb, sliding front door
// and seat. Only visual figures are added, never street collision targets.
function serviceFigures(s,first,point) {
  const run=s.activities.active, at=run.steps[run.index], t=run.held;
  const figures=[];
  function add(id,variant,pose,x,y,z,heading,hero=false) {
    const [wx,wy,wz]=point(x,y,z);
    figures.push({id:'shift-'+id,x:wx,y:wy,z:wz,heading:s.heading+heading,variant,pose,
      kind:hero?'player':'person',outfit:hero?s.outfit:undefined,emotion:'neutral',emotionAge:0,speed:pose==='walk'?2:0});
  }
  if(!first)add('driver',0,'helm',.39,.014,2.66,0,true);
  const sin=Math.sin(s.heading),cos=Math.cos(s.heading);
  const dx=at.platform.x-s.x,dz=at.platform.z-s.z;
  const side=Math.sign(dx*cos-dz*sin)||1;
  function passenger(id,variant,seat,depth,progress,leaving=false) {
    if (progress<=0) return;
    if (progress>=1) { add(id,variant,'sit',seat,.014,depth,0); return; }
    const path=[[dx*cos-dz*sin,-1.04,dx*sin+dz*cos],[side*1.42,-.86,2.79],
      [side*.85,-.36,2.79],[0,.014,2.28],[0,.014,depth],[seat,.014,depth]];
    const index=Math.floor(progress*5), a=path[index],b=path[index+1];
    const p=a.map((n,i)=>n+(b[i]-n)*(progress*5-index));
    add(id,variant,'walk',...p,Math.atan2(b[0]-a[0],b[2]-a[2])+(leaving?Math.PI:0));
  }
  if(run.index===0) {
    passenger('reader',7,-.71,.54,(t-.25)/2.35);
    passenger('guest',5,.71,1.7,(t-1.35)/2.35);
  } else if(run.index===1) {
    passenger('reader',7,-.71,.54,1);
    passenger('guest',5,.71,1.7,1-(t-.2)/1.75,true);
    passenger('local',2,.71,1.7,(t-2)/1.8);
  } else {
    passenger('local',2,.71,1.7,1-(t-.2)/2.25,true);
    passenger('reader',7,-.71,.54,1-(t-1.35)/2.35,true);
  }
  return figures;
}
function frame(s) {
  const train=s.onTrain && trainAt(s.time+s.railOffset);
  const y=train?train.y:surfaceHeight(s.x,s.z)+.095;
  const pitch=train?train.pitch:0;
  const floor=train ? .571 : 1.061;
  const sin=Math.sin(s.heading), cos=Math.cos(s.heading);
  const point=(x,lift,z)=>[s.x+cos*x+sin*z,y+floor+lift+Math.sin(pitch)*z,s.z-sin*x+cos*z];
  return {train,y,pitch,point};
}

export function transitCamera(s,first,portrait,orbit=0,elevation=0,zoom=1) {
  const {point,train}=frame(s);
  if(first) {
    const x=s.cab?-.34:0,z=s.cab?3.01:-1.98;
    return {eye:point(x,1.42,z),aim:point(x+Math.sin(orbit)*9,1.24-elevation*6,z+Math.cos(orbit)*9),fov:76+10*portrait};
  }
  // At a platform look down the aisle from the side opposite its canopy.
  const stop=train?.stop;
  const sign=stop && ((stop.x-s.x)*Math.cos(s.heading)-(stop.z-s.z)*Math.sin(s.heading)>0?1:-1);
  const angle=orbit+(stop?sign*.23:train ? .53 : -.5);
  const span=(train?6.9:6.1)*zoom;
  const up=Math.max(3.25,(train?5.65:5.18)*zoom+elevation*2.3);
  return {eye:point(-Math.sin(angle)*span,up,-Math.cos(angle)*span),aim:point(0,.81,.64),
    fov:57+portrait*17};
}

function seats(g,train) {
  const x=train ? -.34 : .39,y=train ? .57 : 1.05,z=train?2.95:2.66;
  g.box(x,y,z,.41,.35,.43,0x223340);
  g.box(x,y+.35,z,.57,.09,.54,0x457299);
  g.box(x,y+.43,z-.31,.55,.55,.1,0x33506c);
  if(train){
    for(let i=-2;i<=2;i++)g.box(i*.124,1.632,3.57,.087,.073,.073,i%2?0xffb34b:0x6eeac9);
    for(const side of [-1,1])g.floor(side*.51,.574,0,.05,7.73,0xffba51);
  }
}

// The same cast models serve pedestrians and riders. Keep them out of the
// pedestrian simulation so the vehicle floor never becomes a street obstacle.
export function transitFigures(s,first=false) {
  if (drivingLine(s)) return serviceFigures(s,first,frame(s).point);
  if(!s.busRide && !s.onTrain)return [];
  const {train,point}=frame(s);
  const figures=[];
  const outfit=s.rating==='brutal' && !s.pizzaTarget && !s.outfit?.accessory?{...s.outfit,accessory:1}:s.outfit;
  const add=(id,variant,x,z,heading,pose,hero=false)=>{
    if(hero && first)return;
    const [wx,y,wz]=point(x,.014,z);
    const actor={id:'transit-'+id,x:wx,y,z:wz,heading:s.heading+heading,
      kind:hero?'player':'person',variant,pose,emotion:'neutral',emotionAge:0,
      outfit:hero?outfit:undefined,speed:pose==='walk'?1.85:0};
    const arriving=train?train.remaining<2.5||!!train.stop:s.busRide.atStop||s.busRide.requested;
    figures.push(riderAct(s,actor,train?Math.sign(z*x):-Math.sign(x),variant,id==='guest',arriving));
  };
  add('driver',4,train ? -.34 : .39,train?2.95:2.66,0,'helm',s.cab);
  const age=s.time-(s.transitAt??-5);
  const side=train?1:-1,heroZ=train?-1.91:-1.78;
  function board(id,v,seat,z,t,hero=false) {
    const sway=.025*Math.sin(s.time*3+v)*Math.min(1,s.speed/8);
    const go=ease(t/1.18),turn=ease((t-1.03)/.62);
    const facing=train?-Math.sign(seat)*Math.PI/2:0;
    const a=z<0?Math.PI:0;
    const sideStep=Math.sign(seat)*.45*(1-go);
    add(id,v,sideStep+seat*turn+sway,Math.sign(z)*.43*(1-go)+z*go,a+(facing-a)*turn,turn>=.98?'sit':'walk',hero);
  }
  if(!s.cab){
    const preparing=train && (s.stopRequested || s.railExit===train.next.id) && !train.stop;
    const waitingAtDoor=train?.stop?.id===s.railExit && s.railExit;
    const walk=waitingAtDoor?0:preparing?Math.min(age,train.remaining):age;
    board('hero',0,side*(train?1:.714),heroZ,walk,true);
  }
  // A passenger walks to the opposite end at each new stop.
  const dwell=train?train.stop?10-train.remaining:20:s.busRide.atStop?(s.busRide.dwell||5)-(s.busRide.leaveAt-s.time):20;
  const walk=age<5?age:dwell>=5?5:Math.abs(dwell-1.82);
  board('reader',7,train?-1:.714,train?-1.74:1.7,walk);
  if(train) {
    add('tourist',6,-1,-2.92,Math.PI/2,'sit');
    add('local',2,1,2.93,-Math.PI/2,'sit');
    add('guest',5,-1,1.96,Math.PI/2,'sit');
  } else {
    add('tourist',6,.714,-2.94,0,'sit');
    add('local',2,-.714,.54,0,'sit');
    add('guest',5,.714,-.62,0,'sit');
  }
  return figures;
}

export function createTransitArt(pc,app,root,material,Geometry) {
  const cache=new Map();
  function make(train) {
    const g=train?carriage(Geometry,true,true):passengerBus(Geometry);
    seats(g,train);
    const model=g.render(pc,app,root,train?'Inselbahn · Fahrgastraum':'Linie 8',material);
    const roof=new Geometry();
    const w=train?3:2.19,h=train?3.08:2.98,d=train?8.6:7.22;
    roof.box(0,h,0,w,.11,d,0xebe1c2);
    for(const side of [-1,1])roof.box(side*.57,h-.05,0,.135,.057,d-.38,0xffefb9);
    const ceiling=roof.render(pc,app,model,'Wagendach',material);
    const door=new Geometry();
    const height=train?2.4:1.78;
    door.box(0,0,0,.104,height,train?1.16:.98,train?0xb55041:0x199690);
    door.box(0,.57,0,.118,height-.72,train ? .91 : .74,0x24435e);
    door.box(0,.34,0,.127,.08,train?1.16:.98,0xffba4a);
    const doors=[-1,1].map(side=>({side,node:door.render(pc,app,model,'Schiebetür '+side,material)}));
    return {model,ceiling,doors};
  }
  return (s,figures,first)=>{
    const shift=drivingLine(s) && !first ? s.activities.active : null;
    const mode=s.onTrain?'rail':s.busRide || shift?'bus':null;
    for(const [id,node] of cache)node.model.enabled=id===mode;
    if(!mode)return;
    if(!cache.has(mode))cache.set(mode,make(mode==='rail'));
    const {model,ceiling,doors}=cache.get(mode);
    const {y,pitch,train}=frame(s);
    model.setPosition(s.x,y,s.z);
    model.setEulerAngles(-pitch*degrees,s.heading*degrees,0);
    ceiling.enabled=first;
    const dwell=shift?shift.held:train?train.stop && train.remaining:s.busRide.atStop && s.busRide.leaveAt-s.time;
    const duration=shift?4:train?10:s.busRide?.dwell||5;
    const opening=dwell?ease(Math.min(dwell,duration-dwell)*(shift?5:1.85)):0;
    const pad=shift?shift.steps[shift.index].platform:train?.stop;
    for(const {side,node} of doors){
      const atPlatform=pad?side*((pad.x-s.x)*Math.cos(s.heading)-(pad.z-s.z)*Math.sin(s.heading))>0:!train && side===-1;
      const slide=atPlatform?opening:0;
      node.setLocalPosition(side*(train?1.46:1.07),train ? .56 : 1.06,(train?0:2.79)-1.18*slide);
    }
    figures.push(...transitFigures(s,first));
  };
}
