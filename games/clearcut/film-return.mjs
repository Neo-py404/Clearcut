// A return shot lives entirely in camera space. Never put a film mark in a save,
// change the pawn's bearing, or snap it to the origin of a studio set.
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const mix = (a,b,t) => a + (b-a)*t;
const angle = a => Math.atan2(Math.sin(a),Math.cos(a));
const soft = x => x*x*x*(x*(x*6-15)+10);
const profile = {
  // lateral shoulder offset, eye height, pullback, target height, lead, FOV, duration
  // The barbell stands to Milo's right, hard against the rear wall.
  // Open above the left shoulder with a clear view of the lit phone.
  ward:     [ .84,2.32,1.29, .87, 1.61,55,1.03],
  notice:   [ .55,1.75,1.08, .95, 1.38,42, .91],
  decision: [-.65,1.72,1.35,1.36, 2.16,44,1.06],
  bank:     [-.64,1.63,1.26,1.48, 4.4,41, .85],
  arrival:  [-.84,2.01,1.51,1.32, 5.3,52,1.12],
  knock:    [ .53,1.58,1.22,1.44, 4.2,51, .68],
  dispatch: [-.47,1.71,1.32,1.33, 2.3,53, .82],
  blast:    [ .61,1.54,1.52,1.22, 3.8,49, .86],
  echo:     [ .58,1.61,1.44,1.32, 3.2,49, .84],
  inver:    [-.88,1.84,2.10,1.55, 3.4,47,1.14],
  warning:  [ .79,1.71,1.44,1.34, 3.2,48, .91],
  hatch:    [ .64,1.97,1.53,1.51, 2.8,44, .99],
  shower:   [-.73,1.83,1.53,1.42, 1.6,49, .94],
  tracker:  [ .71,1.89,1.47,1.35, 4.6,45, .91],
  airstrip: [ .93,1.74,2.01,1.40, 5.6,49,1.08],
  contract: [-.61,1.69,1.62,1.32, 2.7,42, .93],
  default:  [ .66,1.73,1.52,1.31, 2.8,49, .86]
};
const urgent = new Set(['spark','charge','barred','vanish','pulse','drain']);

// Build from the actual outgoing gameplay camera, including manual orbit,
// pitch, seat height and zoom. A first-person player stays behind their eyes.
export function returnShot(id, normal, first, vehicle, player, aspect=2.25) {
  if(urgent.has(id)||first||vehicle){
    const rise=vehicle?.09:.035;
    return {...normal,y:normal.y+rise, fov:normal.fov*(vehicle?.89:first?.79:.91), duration:urgent.has(id)?.39:.66};
  }
  if(id==='nordglas'){
    // Match the width of the rubble in the last Blender shot, even
    // from the far edge of the walkable marker. Never move the player.
    const dx=-690-(player?.x??-651)-1.1,dz=-90-(player?.z??-189)+3.56;
    const range=Math.hypot(dx,dz),studio=Math.hypot(35.5,83.56);
    // The 9:4 print is contained, not cropped. The live camera must fill
    // the bars with extra sky and pavement, retaining the film's image scale.
    const frame=clamp(2.25/aspect,1,3.6);
    return {x:1.1,y:2.22,z:-3.56,yaw:Math.atan2(dx,dz),
      pitch:Math.atan2(.48,range),fov:360/Math.PI*Math.atan(Math.tan(35*Math.PI/360)*frame*studio/range),duration:1.48};
  }
  const [side,y,pull,h,lead,fov,duration]=profile[id]||profile.default;
  const a=normal.yaw, dx=Math.sin(a), dz=Math.cos(a);
  return {x:dz*side-dx*pull, y, z:-dx*side-dz*pull,
    yaw:a-Math.atan2(side,pull+lead),pitch:Math.atan2(h-y,Math.hypot(side,pull+lead)),fov,duration};
}

export function easeShot(start,end,u,first=false) {
  if(u<=0)return start;
  if(u>=1)return end;
  const t=soft(u);
  // Orbit the shoulders instead of taking a shortcut through Milo's head.
  const a=Math.atan2(start.x,start.z), b=Math.atan2(end.x,end.z);
  const yaw=a+angle(b-a)*t;
  const span=mix(Math.hypot(start.x,start.z),Math.hypot(end.x,end.z),t);
  return {x:first?mix(start.x,end.x,t):Math.sin(yaw)*span,
    y:mix(start.y,end.y,t),z:first?mix(start.z,end.z,t):Math.cos(yaw)*span,
    yaw:start.yaw+angle(end.yaw-start.yaw)*t, pitch:mix(start.pitch,end.pitch,t),
    fov:mix(start.fov,end.fov,t)};
}

function pose(camera,x,y,z) {
  const eye=camera.getPosition(),d=camera.forward;
  return {x:eye.x-x,y:eye.y-y,z:eye.z-z,yaw:Math.atan2(d.x,d.z),
    pitch:Math.atan2(d.y,Math.hypot(d.x,d.z)),fov:camera.camera.fov};
}
const same = (a,s) => a.interior===s.interior&&a.unit===s.unit&&a.car===s.inCar;
const space = s => ({interior:s.interior,unit:s.unit,car:s.inCar});

// A first-person conversation turns only the head. Body bearing, stride,
// player-controlled pitch and the anchor inside a small room stay unchanged.
export function eyeLine(view,target,x,y,z){
  const dx=target.x-x-view.x, dz=target.z-z-view.z;
  const gap=Math.hypot(dx,dz);
  if(gap<.18)return view;
  const face=target.animal?.52:target.pose==='sit'?1.06:target.child?1.05:1.49;
  return {...view,yaw:Math.atan2(dx,dz),
    pitch:clamp(Math.atan2((target.y??y)+face-y-view.y,gap),-1.12,.84),
    fov:clamp(view.fov+(1.55-gap)*11,53,86)};
}

function look(camera,shot) {
  const eye=camera.getPosition();
  camera.lookAt(eye.x+Math.sin(shot.yaw),eye.y+Math.tan(shot.pitch),eye.z+Math.cos(shot.yaw));
  camera.camera.fov=shot.fov;
}

export function filmReturn(camera){
  let film,live,tail;
  function reset(){film=live=tail=null;}
  function prepare(id,s,aspect){
    reset();
    if(!s.stillCuts&&s.cutMode!=='off') film={id,aspect,...space(s)};
  }
  function track(s,dt,x,y,z,first,insert,placeEye) {
    if(s.stillCuts||s.cutMode==='off'||s.emergency||s.defeat||s.handsetOpen||s.scoped||
        s.leap||s.arrest||s.plunge||s.rideView||s.doorPuzzle||s.knockedAt!=null){
      if(film||live||tail)reset();
      return;
    }
    if(insert){
      // Only keep the tail of a small, local shot. A panoramic view or
      // teleport should never pull a returning camera through several walls.
      const view=pose(camera,x,y,z);
      if(!live||!same(live,s))live=space(s);
      if(first&&s.talkTarget&&!s.aiming){
        if(live.partner!==s.talkTarget){
          live.partner=s.talkTarget;
          live.age=0;
          live.initial=live.view??view;
        }
        live.age+=clamp(dt||0,0,.08);
        const goal=eyeLine(view,s.talkTarget,x,y,z);
        live.view=easeShot(live.initial,goal,clamp(live.age/.24,0,1),true);
        look(camera,live.view);
      }else{
        live.partner=null;
        live.view=view;
      }
      film=tail=null;
      return;
    }
    if(!(live||film||tail))return;
    const normal=pose(camera,x,y,z);
    if(film){
      if(same(film,s))tail={...film,first,age:0,start:returnShot(film.id,normal,first,s.inCar,s,film.aspect)};
      film=null;
    }else if(live){
      const start=live.view, arm=Math.hypot(start.x,start.z);
      if(first&&live.partner&&arm<.4&&same(live,s)&&!s.aiming&&!s.jumpAge){
        tail={...space(s),first,age:0,start:{...start,duration:.26}};
      }else if(same(live,s)&&!s.inCar&&!s.aiming&&!s.jumpAge&&arm<6.6&&arm>.63&&
          Math.abs(angle(start.yaw-normal.yaw))<2.48) {
        // An interior first-person return has no visible body mesh. Preserve
        // its own axis instead of dollying through an invisible character.
        if(first)tail={...live,first,age:0,start:{...normal,fov:normal.fov*.85,duration:.38}};
        else tail={...live,first,age:0,start:{...start,duration:.43}};
      }
      live=null;
    }
    if(!tail)return;
    if(!same(tail,s)||first!==tail.first||s.jumpAge||s.leaning||s.talkTarget||s.film?.talking){
      tail=null;return;
    }
    const pace=s.aiming?1.65:Math.abs(s.speed)>1?1.43:1;
    tail.age+=clamp(dt||0,0,.08)*pace;
    const start=tail.start;
    if(tail.age>=start.duration){tail=null;return;}
    const shot=easeShot(start,normal,tail.age/start.duration,first);
    placeEye(x+shot.x,y+shot.y,z+shot.z,!first&&!s.inCar);
    look(camera,shot);
  }
  return {prepare,track,reset};
}
