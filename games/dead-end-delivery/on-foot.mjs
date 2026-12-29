export const wrapView = angle => Math.atan2(Math.sin(angle),Math.cos(angle));

export function advanceFootPhase(phase, speed, weight, sprint, dt) {
  return (phase + speed*dt/(.69 + weight*(.62 + sprint*1.03))) % 1;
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
