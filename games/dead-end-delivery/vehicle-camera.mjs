import {reflectionHull} from './fleet-art.mjs';
import {terrainHeight} from './island.mjs';

const radians = Math.PI / 180;
const bounds = new Map();
function hull(type) {
  if (!bounds.has(type)) {
    const body = reflectionHull(type);
    const halfLength = body ? body.len / 2 + .18 : type === 'skate' ? .65 : 1.23;
    const halfWidth = body ? body.w / 2 + .22 : .58;
    const center = body ? (body.roof + .24) / 2 : 1.03;
    // A sphere encloses both bumpers in every orbit, including a banked
    // motorbike or a broadside bus. Leave a little room for crash recoil.
    bounds.set(type,{center,radius:Math.hypot(halfLength,halfWidth,center) + .15});
  }
  return bounds.get(type);
}

// Constrain the lens, not the vehicle. Swing up along the boom when a wall
// approaches and unwind slowly as it clears. Yaw follows the user's orbit
// throughout, so neither the steering axis nor the perspective ever flips.
export function chaseLens(state, view, trace) {
  const {distance, eye, dx, dz, height, aspect, pixel, dt} = view;
  const {center, radius} = hull(state.rideType);
  const lift = Math.max(0, state.rideLift || 0);
  const base = height + lift;
  const speed = Math.min(1,Math.abs(state.speed || 0)/30);
  const fov = view.fov + (state.stillCuts ? 0 : 3.5 * speed * speed);
  const half = fov * radians / 2;
  const narrow = Math.atan(Math.tan(half) * Math.min(1,aspect));
  const minimum = radius / Math.sin(narrow * .84);
  const range = Math.max(distance, minimum * .84);
  const cover={side:0};
  const {limit, ceiling} = trace(state.x,state.z,-dx,-dz,range,eye,base,state,cover);
  const extend = dt > 0 ? view.arm + dt * (5 + .95 * Math.max(0,range-view.arm)) : range;
  const arm = Math.min(range,limit,extend);
  const rise = Math.max(.48, eye - center);
  const retreat = Math.max(0,1-arm/range);
  const length = Math.max(minimum, Math.hypot(range,rise) * (1 - .32*retreat));
  let high = center + Math.sqrt(Math.max(0,length * length - arm * arm));
  if(state.x>360 || state.x< -246 || state.z>410 || state.z< -390) {
    for(const f of [.4,.7,1]) {
      const land = terrainHeight(state.x-dx*arm*f,state.z-dz*arm*f);
      high = Math.max(high,center+(land-base+.3-center)/f);
    }
  }
  high = Math.min(high, ceiling);
  let side=Math.min(3.8,Math.max(-3.8,cover.side));
  if (Math.abs(side)>.02) {
    const span=Math.hypot(arm,side);
    const test = trace(state.x,state.z,(dz*side-dx*arm)/span,(-dx*side-dz*arm)/span,span,high,base,state,true);
    side*=Math.min(1,test.limit/span);
  }
  const x=state.x-dx*arm+dz*side, z=state.z-dz*arm-dx*side;
  const distanceToCar=Math.hypot(arm,side,high-center);
  const angle = Math.asin(Math.min(.999,radius / distanceToCar));
  // Show more road than sky but never trade the rear axle for look-ahead.
  const margin = Math.max(0,half-angle-.046);
  const lead = Math.min(margin,Math.atan((pixel ? .29 : .24)*Math.tan(half)));
  // Project the requested driving direction onto the image plane. This
  // keeps the road vertical even as a tree pushes the camera to one side.
  const dot=arm/distanceToCar;
  const up=Math.sin(lead)/Math.sqrt(Math.max(.00001,1-dot*dot));
  const axis=(Math.cos(lead)-up*dot)/distanceToCar;
  const y=base+high;
  return {arm,x,y,z,fov,centerY:base+center,radius,
    aimX:x+10*((state.x-x)*axis+dx*up),
    aimY:y+10*(center-high)*axis,
    aimZ:z+10*((state.z-z)*axis+dz*up)};
}
