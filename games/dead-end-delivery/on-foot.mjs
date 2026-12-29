export const wrapView = angle => Math.atan2(Math.sin(angle),Math.cos(angle));

export function advanceFootPhase(phase, speed, weight, sprint, dt) {
  // Two footfalls per revolution. Lengthen the stride at speed instead of
  // doubling cadence when going from a jog to a sprint or after gym training.
  const cadence=Math.min(speed/(.76+weight*.71),1.03+.119*Math.min(speed,5)+sprint*.34);
  return (phase + cadence*dt) % 1;
}

// Deliberately sparse and visible. The smooth route through each park or
// trail stays open, while a sprint across a loose cluster can catch a toe.
export const looseStones=[
  [243.4,610.1],[683.1,79.3],[395.1,709.1],[124.5,-477],
  [510.5,356],[274.1,519.7],[549.3,89.6],[-74.5,521.2],
  [-245,73],[-138,175],[10,-243],[53,434],[230,412],[401,-209]
].map(([x,z],n)=>({x,z,side:n%2?1:-1}));

export function advanceStride(s,x,z,dt,sprint) {
  const m=s.footwork??={phase:0,run:0,weight:0,direction:1,plant:0};
  const moved=Math.hypot(s.x-x,s.z-z);
  const walking=!s.inCar && !s.seat && !s.climb && !s.jumpAge && !s.swimming &&
    !s.plunge && s.knockedAt==null && !s.construction?.operating;
  const pace=walking && dt>0 && moved<dt*14 ? moved/dt : 0;
  const active=pace>.12;
  m.weight+=((active?Math.min(1,pace/3.2):0)-m.weight)*(1-Math.exp(-17*dt));
  m.run+=(Math.max(0,Math.min(1,(pace-4.35)/2.75))-m.run)*(1-Math.exp(-12*dt));
  if(!active) return;
  const before=m.phase;
  m.direction=s.speed<0?-1:1;
  m.phase=advanceFootPhase(before,pace,m.weight,m.run,dt);
  if((before<.5)!==(m.phase<.5))m.plant++;
  if(!sprint || pace<5 || s.interior || s.onRoof || s.carrying || s.aiming || s.skateSession ||
     s.leap || s.moment || s.time-m.tripAt<7 || s.time-s.landedAt<.34) return;
  const dx=s.x-x, dz=s.z-z;
  for(const p of looseStones) {
    if(Math.abs(s.x-p.x)>moved+.45 || Math.abs(s.z-p.z)>moved+.45)continue;
    const t=Math.max(0,Math.min(1,((p.x-x)*dx+(p.z-z)*dz)/(moved*moved)));
    if((x+t*dx-p.x)**2+(z+t*dz-p.z)**2>.41**2)continue;
    m.tripAt=s.time;
    m.side=p.side;
    s.events.push({type:'notification',text:'Gestolpert · Im Sprint über Steine springen'});
    break;
  }
}

export function stumbleMix(s) {
  const t=s.time-s.footwork?.tripAt;
  if(!(t>=0 && t<1.05) || s.inCar || s.interior || s.swimming || s.jumpAge || s.aiming || s.seat || s.knockedAt!=null) return 0;
  // Catch on the palms, pause briefly and push off on the trailing knee.
  const u=Math.max(0,Math.min(1,t<.32?t/.32:(1.05-t)/.61));
  return u*u*(3-2*u);
}

export function scaleFootStick(controls) {
  // The shared stick reports zero inside its 12% dead zone. Remap the
  // remaining travel so the first millimetres above it start from rest.
  const magnitude = Math.hypot(controls.moveX,controls.moveY);
  if (magnitude) {
    // A long push commonly lands a few pixels away from the stick's axis.
    // Keep deliberate diagonals intact and ease out of the straight lane.
    const x=controls.moveX/magnitude,y=controls.moveY/magnitude;
    const soften=v=>{
      if(magnitude<.5||Math.abs(v)>=.21)return v;
      const t=Math.max(0,(Math.abs(v)-.067)/.143);
      const blend=Math.min(1,(magnitude-.5)*4);
      return v*(1-blend*(1-t*t*(3-2*t)));
    };
    const u=soften(x),v=soften(y);
    const gain=Math.max(0,magnitude-.12)/(.88*Math.hypot(u,v));
    controls.moveX=u*gain;
    controls.moveY=v*gain;
  }
}

export function footAxes(controls) {
  const moveX = controls.moveX ?? 0, moveY = controls.moveY ?? 0;
  return moveX || moveY ? { x: moveX, y: moveY } : {
    x: Number(!!controls.right) - Number(!!controls.left),
    y: Number(!!controls.forward) - Number(!!controls.backward)
  };
}

// Both the stick and WASD use the same horizontal camera basis. Compensate
// the orbit for the actor turn so holding A/D moves sideways, never in a circle.
export function walkInView(controls, bearing, offset, dt, facing = bearing) {
  const { x, y } = footAxes(controls);
  const turn = Number(!!controls.rotateRight) - Number(!!controls.rotateLeft);
  if (!x && !y && !turn) return null;
  const delta = turn * 3.1 * Math.min(.15,dt);
  const view = wrapView(bearing - delta);
  const heading = wrapView(x || y ? view - Math.atan2(x,y) : facing - delta);
  controls.moveY = Math.min(1,Math.hypot(x,y));
  controls.moveX = 0;
  controls.forward = controls.backward = controls.left = controls.right = false;
  controls.cameraBearing = view;
  return { heading, orbit:wrapView(view - heading - offset) };
}
