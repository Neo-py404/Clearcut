// Rises are confined to the outside lane of three wide streets. The centre
// lanes, crossings and the parking bay used for the A7 lesson stay flat.
export const jumpLanes = [
  {x:150,z:364.88,direction:1,peak:1.52},
  {x:-150,z:355.12,direction:-1,peak:1.16},
  {x:330,z:-184.88,direction:-1,peak:1.79}
];
export const jumpApproaches=jumpLanes.map(({x,z,direction},i)=>({
  id:'jump-lane-'+i,name:'Schanze · '+['Seegärten','Westkurve','Ostring'][i],
  x:x-direction*28,z,alias:'Stunt Sprung Rampe Drift Anlauf Auto Motorrad'
}));
const run = 7.8, back = 5.7, edge = 1.56, track = 1.09;
const clamp = (v,lo,hi) => Math.min(hi,Math.max(lo,v));
const approach = (from,to,step) => from + clamp(to-from,-step,step);

// This exact bevel also carries pedestrians, traffic, props and shadows.
export function laneHeight(x,z) {
  if (Math.abs(z-360)>6.5 && Math.abs(z+185)>1.7) return 0;
  for(const lane of jumpLanes) {
    const t=(x-lane.x)*lane.direction, width=Math.abs(z-lane.z);
    if(t<=-run || t>=back || width>=edge) continue;
    return lane.peak * Math.min(1+t/run,1-t/back,(edge-width)/(edge-track));
  }
  return 0;
}

export function drawJumpLanes(g,cx,cz,detail) {
  for (const lane of jumpLanes) {
    if (cx!==Math.floor(lane.x/60) || cz!==Math.floor(lane.z/60)) continue;
    const point=(t,w,offset=0) => [lane.x+t*lane.direction,
      .066+lane.peak*Math.max(0,t<0?1+t/run:1-t/back)+offset,lane.z+lane.direction*w];
    const strip=(from,to,left,right,color,y=.014) =>
      g.quad(point(from,left,y),point(to,left,y),point(to,right,y),point(from,right,y),color);
    for (const end of [-run,back]) {
      g.quad(point(end,-edge),point(end,edge),point(0,track),point(0,-track),0x343546,0x646477);
      if (detail) for(let i=1;i<8;i++)strip(i*end/8,i*end/8+.047,-track,track,0x242739);
      for(const side of [-1,1]) {
        const foot=point(0,side*edge,-lane.peak);
        g.quad(foot,point(end,side*edge),point(0,side*track),foot,0x272637,0x575160);
        strip(end,0,side*.91,side*1.054,0xffbd39,.024);
        if(detail) for(let i=0;i<4;i++)strip((i+.32)*end/4,(i+.78)*end/4,side*.91,side*1.054,0x231e32,.034);
      }
    }
    for(const t of [-12.4,-10,-6.3,-4.2,-2.1]) for(const side of [-1,1]) {
      g.quad(point(t,.81*side,.029),point(t+.57,.81*side,.029),
        point(t+1.24,0,.029),point(t+.67,0,.029),0xffd170);
    }
    strip(-.19,0,-track,track,0xf1e6cf,.025);
  }
}

// Positive throttle against the handbrake breaks rear grip gently. An
// ordinary brake input keeps the strong straight-line stop. A released
// slide countersteers back into the travelling direction instead of snapping.
const agile = new Set(['car','coupe','supercar','taxi','police','van']);
export function handbrakeSlide(s,turn,throttle,brake) {
  return brake && throttle>.15 && Math.abs(turn)>.22 && s.speed>6 && !s.rideLift && agile.has(s.rideType);
}
export function groundControl(s,spec,turn,slide,traction,dt) {
  const speed=Math.abs(s.speed), grip=s.parked.grip||0;
  const loss=slide ? clamp((speed-6)/9,0,1)*(1-.08*grip) : 0;
  const wet=s.weather==='rain' ? 1-.22*grip : 0;
  const gain=loss>0 ? 4.4+wet*1.6 : 2.5*traction/(1+.29*wet);
  s.drift=approach(s.drift||0,loss,dt*gain);
  const counter=(s.slip||0)*turn<0;
  const slew=counter?9.1:turn ? 6.75-Math.min(2.68,speed*.089) : 9.2;
  s.steering=approach(s.steering||0,turn,dt*slew);
  const lock=1-Math.min(.55,speed*.0185);
  const direction=clamp(s.speed/2.2,-1,1);
  const yaw=s.steering*direction*spec.steering*lock*(1+.67*s.drift)*(s.towId?.75:1);
  if (s.rideLift>0) return 0;
  const lateral=yaw*clamp((speed-4)*.003,0,.08)*(s.braking?1.6:1)*(1-.13*grip)/traction**2;
  const slip=clamp(lateral + s.drift*yaw*(.365+.12*wet),-.81-.14*wet,.81+.14*wet);
  // Grip can diminish as the chassis rotates, but the slide cannot lead
  // the turn. Otherwise a fresh handbrake tap initially steers backwards.
  const growing=!counter && Math.abs(slip)>Math.abs(s.slip||0);
  const adjust=growing ? Math.abs(yaw)*(.86+.12*wet*s.drift) : (counter ? 3.20 : 1.58)*traction;
  s.slip=approach(s.slip||0,slip,dt*adjust);
  s.slideDistance=s.drift>.15 && Math.abs(s.slip)>.21 ? (s.slideDistance||0)+speed*dt : 0;
  return yaw;
}

export function stuntLabel(s,english=false) {
  if(s.slideDistance>3) return 'Drift · '+Math.floor(s.slideDistance)+' m';
  if(s.rideImpact?.landed && s.rideImpact.metres>=5)
    return (english?'Jump':'Sprung')+' · '+Math.round(s.rideImpact.metres)+' m';
  return null;
}

// Keep the vertical trajectory separate from aircraft altitude, so a jump
// never grants flight controls or lets the driver bypass a solid building.
export function suspension(state, specs, road, before, speed, steeringRoll, dt, terrainHeight) {
  const x=state.x, z=state.z, sx=Math.sin(state.heading), sz=Math.cos(state.heading);
  const middle=terrainHeight(x,z), previous=state.rideGround ?? middle;
  state.rideGround=middle;
  const gravity=16.7;
  const velocity=state.rideVelocity||0;
  const rise=(middle-previous)/Math.max(.001,dt);
  const lighter=specs.max>20 || state.rideType==='bike';
  const leave=lighter && !state.towId && speed>=10 && velocity>=1.55 && velocity-rise>gravity*dt;
  if (state.rideLift>0 || leave) {
    const lift=previous+(state.rideLift||0)+velocity*dt-gravity*dt*dt*.5-middle;
    if (lift>.002) {
      state.jumpMetres=(state.rideLift>0 ? state.jumpMetres||0 : 0) + speed*dt;
      state.rideVelocity=velocity-gravity*dt;
      state.rideBounce=state.rideLift=lift;
      state.tilt=approach(state.tilt||0,clamp(-Math.atan2(state.rideVelocity,speed)*57.296,-19,21),dt*67);
      state.bank=approach(state.bank||0,0,dt*32);
      return;
    }
    if (state.rideLift>0) {
      const force=clamp((rise-velocity)/15,.13,.76);
      state.rideImpact={at:state.time,force,side:0,landed:true,metres:state.jumpMetres};
      state.rideBounce=-.15*force;
    }
  }
  state.rideLift=0;
  state.rideVelocity=clamp(rise,-speed*.275,speed*.275);
  const halfWidth=specs.radius*.69, axle=specs.axle;
  const rough=clamp((speed-1.5)/6.5,0,1)*(road?.018:.125);
  function contact(side,end) {
    const px=x+sz*halfWidth*side+sx*axle*end;
    const pz=z-sx*halfWidth*side+sz*axle*end;
    return terrainHeight(px,pz)+rough*(Math.sin(px*3.6+pz*2.48)+.42*Math.sin(pz*5.3-px*1.8));
  }
  const rightFront=contact(1,1), leftFront=contact(-1,1);
  const rightBack=contact(1,-1), leftBack=contact(-1,-1);
  const pitch=clamp(Math.atan2(rightBack+leftBack-rightFront-leftFront,axle*4)*180/Math.PI,-18,18);
  const roll=clamp(Math.atan2(rightFront+rightBack-leftFront-leftBack,halfWidth*4)*180/Math.PI,-12,12);
  const impulse=state.rideImpact;
  const age=impulse ? Math.max(0,state.time-impulse.at) : 1;
  const kick=age<.9 ? impulse.force*Math.exp(-age*5.9)*Math.sin(1.12+age*23)*(impulse.landed?-.36:1) : 0;
  if (age>=.9) state.rideImpact=null;
  const height=clamp((rightFront+leftFront+rightBack+leftBack)*.25-middle,-.075,.26);
  const compliance=1-Math.exp(-dt*14);
  state.rideBounce=(state.rideBounce||0)*(1-compliance)+(height+kick*.44)*compliance;
  const loadShift=clamp((before-speed)*.14/Math.max(.005,dt),-1.85,3);
  state.tilt=approach(state.tilt||0,pitch+loadShift-kick*12,dt*85);
  state.bank=approach(state.bank||0,steeringRoll+roll+kick*(impulse?.side||0)*14,dt*82);
}
