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
function frame(s,platform=false) {
  let train=s.onTrain && trainAt(s.time+s.railOffset);
  if(train&&platform&&s.railApproach)train=trainAt(train.next.at);
  const y=train?train.y:surfaceHeight(s.x,s.z)+.095;
  const pitch=train?train.pitch:0;
  const floor=train ? .571 : 1.061;
  const heading=train?train.heading:s.heading;
  const sin=Math.sin(heading),cos=Math.cos(heading);
  const rear=train&&trainAt(s.time+s.railOffset,-9.1);
  const point=(x,lift,z)=>{
    const a=[(train?train.x:s.x)+cos*x+sin*z,y+floor+lift+Math.sin(pitch)*z,(train?train.z:s.z)-sin*x+cos*z];
    if(!rear||z>=-4.16)return a;
    const c=Math.cos(rear.heading),r=Math.sin(rear.heading),local=z+9.1;
    const b=[rear.x+c*x+r*local,rear.y+floor+lift+Math.sin(rear.pitch)*local,rear.z-r*x+c*local];
    if(z<=-4.94)return b;
    const f=(-4.16-z)/.78;
    return a.map((v,i)=>v+(b[i]-v)*f);
  };
  const side=train?.stop?Math.sign((train.stop.x-s.x)*cos-(train.stop.z-s.z)*sin)
    :s.busRide?.boardX>0?1:-1;
  return {train,y,pitch,point,side,heading};
}

// The passenger and first-person eye share the path over the threshold.
function passengerPose(s,train,side) {
  const t=s.time-(s.transitAt??-5);
  if(train){
    if(s.alighting){
      const age=s.time-s.alighting.at,a=s.aisle||{x:1,z:-1.91};
      const turn=ease(age/.22),walk=ramp((age-.18)/.56),out=ramp((age-.74)/.71);
      return {x:a.x*(1-turn)+side*3.02*out,z:a.z*(1-walk),
        heading:out?side*Math.PI/2:a.z>0?Math.PI:0,pose:'walk'};
    }
    if(s.aisle)return {...s.aisle,y:s.jumpY,pose:s.aisle.speed>.02?'walk':'idle'};
    const enter=ramp(t/1.41),walk=ramp((t-1.41)/.58),sit=ease((t-1.97)/.26);
    const turn=ease((t-1.26)/.3);
    return {x:side*3.12*(1-enter)+sit,z:-1.91*walk,
      heading:-side*Math.PI/2*(1+turn)+sit*Math.PI/2,
      pose:t<0?'idle':sit===1?'sit':'walk'};
  }
  const b=s.busRide,curb=ramp(t/1.29),step=ramp((t-1.29)/.55),walk=ramp((t-1.84)/1.03);
  const sit=ease((t-2.87)/.29);
  const x=(b.boardX??-3)*(1-curb)+side*1.78*(curb-step)+.714*sit;
  const z=(b.boardZ??0)*(1-curb)+2.79*curb-.49*step-4.08*walk;
  const heading=Math.atan2(side*1.78-(b.boardX??-3),2.79-(b.boardZ??0));
  const turn=ease((t-1.17)/.24);
  const climb=ramp((t-1.21)/.36);
  return {x,z,y:-1.06*(1-climb),heading:heading*(1-turn)-side*Math.PI/2*turn*(1+ease((t-1.72)/.24))*(1-sit),
    pose:sit===1?'sit':'walk'};
}

export function transitCamera(s,first,portrait,orbit=0,elevation=0,zoom=1) {
  const {point,train,side}=frame(s,true);
  const age=s.time-(s.transitAt??-5);
  const boarding=s.cab?0:1-ease((age-(train ? .61 : 1.23))/1.41);
  const stage=s.alighting?ease((s.time-s.alighting.at)/.88):boarding;
  if(first) {
    const p=s.cab?{x:-.34,z:3.01}:passengerPose(s,train,side);
    const x=p.pose==='sit'?0:p.x,z=p.z;
    const h=1.42+(p.y||0),angle=orbit+(s.alighting?1:-1)*side*Math.PI/2*stage;
    return {eye:point(x,h,z),aim:point(x+Math.sin(angle)*9,h-.18-elevation*6,z+Math.cos(angle)*9),fov:76+10*portrait};
  }
  const angle=orbit+(train ? .24 : -.5);
  const span=(train?6.9:6.1)*zoom,follow=s.aisle?.z||0;
  const up=Math.max(3.25,(train?5.65:5.18)*zoom+elevation*2.3);
  const blend=(a,b)=>a+(b-a)*stage;
  const rising=Math.sin(stage*Math.PI),curb=ease(age/1.34);
  // Arc around the passenger, never interpolate through the vertical
  // look-at singularity when the platform and aisle face opposite ways.
  const eye=point(blend(-Math.sin(angle)*span,side*(train?2.88:9.66-2.72*curb))+side*rising*(train?3.32:1.38),
    blend(up,train?3.01:4.31)+rising*1.67,
    blend(-Math.cos(angle)*span+.88*follow,train?3.5:-3.98+6.02*curb));
  return {eye,aim:point(blend(0,side*(train?1.38:3.25-2.04*curb)),.81,blend(.48+.94*follow,train?-1.95:1.81)),
    fov:57+portrait*17+stage*9};
}

function seats(g,train,side) {
  const x=train ? -.34 : -side*.39,y=train ? .57 : 1.05,z=train?2.95:2.66;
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
  const {train,point,side,heading:yaw}=frame(s);
  const platform=s.railApproach?frame(s,true):null;
  const figures=[];
  const outfit=s.rating==='brutal' && !s.pizzaTarget && !s.outfit?.accessory?{...s.outfit,accessory:1}:s.outfit;
  const add=(id,variant,x,z,heading,pose,hero=false,lift=0)=>{
    if(hero && first)return;
    const space=hero&&platform;
    const [wx,y,wz]=(space?space.point:point)(x,.014+lift,z);
    const actor={id:'transit-'+id,x:wx,y,z:wz,heading:(space?space.heading:yaw)+heading,
      kind:hero?'player':'person',variant,pose,emotion:'neutral',emotionAge:0,
      outfit:hero?outfit:undefined,speed:pose==='walk'?1.85:0};
    const arriving=train?train.remaining<2.5||!!train.stop:s.busRide.atStop||s.busRide.requested;
    if(s.railThreat&&pose==='sit'){actor.emotion='scared';actor.ridePose=({arm1,arm2})=>{if(arm1)arm1.pitch=-2.3;if(arm2)arm2.pitch=-2.3;};}
    if(id==='inspector'){
      actor.name='Kontrolleur';actor.variant=3;
      if(s.railDetain){actor.pose='down';actor.speed=0;}
    }
    figures.push(s.railThreat?actor:riderAct(s,actor,train?Math.sign(z*x):-Math.sign(x),variant,id==='guest',arriving));
  };
  if(!s.cab){
    const p=passengerPose(s,train,platform?.side||side);
    add('hero',0,p.x,p.z,p.heading,p.pose,true,p.y);
  }
  add('driver',4,train ? -.34 : -side*.39,train?2.95:2.66,0,'helm',s.cab);
  if(train) {
    add('rear1',10,1,-10.98,-Math.PI/2,'sit');
    add('rear2',3,-1,-7.14,Math.PI/2,'sit');
    if(!s.cab&&s.time-s.transitAt>2){
      const u=ease((s.time-s.transitAt-2)/3.5);
      add('inspector',3,.3,-8.4+u*7.99,0,u<1?'walk':'idle');
    }
    add('reader',7,-1,-1.74,Math.PI/2,'sit');
    add('tourist',6,-1,-2.92,Math.PI/2,'sit');
    add('local',2,1,2.93,-Math.PI/2,'sit');
    add('guest',5,-1,1.96,Math.PI/2,'sit');
  } else {
    add('reader',7,.714,1.7,0,'sit');
    add('local2',9,-.714,-2.94,0,'sit');
    add('tourist',6,.714,-2.94,0,'sit');
    add('local',2,-.714,.54,0,'sit');
    add('guest',5,.714,-.62,0,'sit');
  }
  return figures;
}

export function createTransitArt(pc,app,root,material,Geometry) {
  const cache=new Map();
  function make(train,side,rear=false) {
    const g=train?carriage(Geometry,!rear,true):passengerBus(Geometry,side);
    if(!rear)seats(g,train,side);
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
    const doors=[-1,1].map(side=>{
      const sill=new Geometry();
      if(train){
        sill.box(0,.497,0,.76,.069,1.12,0x738699);
        for(let j=-4;j<=4;j++)sill.floor(0,.57,j*.114,.71,.039,0x435060);
        sill.floor(side*.298,.572,0,.086,1.1,0xffbe4a);
      }else{
        for(let j=0;j<3;j++){
          const x=-side*j*.265,y=.218+j*.254;
          sill.box(x,y,0,.34,.091,.92,0x35495d);
          sill.floor(x+side*.12,y+.094,0,.081,.91,0xffbe4a);
        }
      }
      return {side,node:door.render(pc,app,model,'Schiebetür '+side,material),
        step:sill.render(pc,app,model,'Trittbrett '+side,material)};
    });
    return {model,ceiling,doors};
  }
  return (s,figures,first)=>{
    const shift=drivingLine(s) && !first ? s.activities.active : null;
    const mode=s.onTrain?'rail':s.busRide||shift?(s.busRide?.boardX>0?'busRight':'bus'):null;
    for(const [id,node] of cache)node.model.enabled=id===mode||id==='rear'&&mode==='rail';
    if(!mode)return;
    if(!cache.has(mode))cache.set(mode,make(mode==='rail',mode==='busRight'?1:-1));
    const {model,ceiling,doors}=cache.get(mode);
    const {y,pitch,train,heading}=frame(s);
    if(train){
      if(!cache.has('rear'))cache.set('rear',make(true,-1,true));
      const rear=cache.get('rear'),t=trainAt(s.time+s.railOffset,-9.1);
      rear.model.setPosition(t.x,t.y,t.z);
      rear.model.setEulerAngles(-t.pitch*degrees,t.heading*degrees,0);
      rear.ceiling.enabled=first||!!s.railApproach;
      for(const d of rear.doors){
        d.node.setLocalPosition(d.side*1.46,.56,0);
        d.step.enabled=false;
      }
    }
    model.setPosition(train?train.x:s.x,y,train?train.z:s.z);
    model.setEulerAngles(-pitch*degrees,heading*degrees,0);
    ceiling.enabled=first||!!(train&&s.railApproach);
    const dwell=shift?shift.held:train?train.stop && train.remaining:s.busRide.atStop && s.busRide.leaveAt-s.time;
    const duration=shift?4:train?10:s.busRide?.dwell||5;
    const opening=dwell?ease(Math.min(dwell,duration-dwell,shift?Infinity:s.time-s.transitAt)*(shift?5:1.85)):0;
    const pad=shift?shift.steps[shift.index].platform:train?.stop;
    for(const {side,node,step} of doors){
      const atPlatform=pad?side*((pad.x-s.x)*Math.cos(s.heading)-(pad.z-s.z)*Math.sin(s.heading))>0:!train&&side===(mode==='busRight'?1:-1);
      const slide=atPlatform?opening:0;
      step.enabled=slide>0;
      if(step.enabled)step.setLocalPosition(side*(.91+.8*slide),0,train?0:2.79);
      node.setLocalPosition(side*(train?1.46:1.07),train ? .56 : 1.06,(train?0:2.79)-1.18*slide);
    }
    figures.push(...transitFigures(s,first));
  };
}
