import { types } from './fleet.mjs';
import { leaning, roadVehicle, traceStreet, vehicleIntegrity } from './vehicle-sight.mjs';

// A real second viewport, only allocated the first time a car is driven.
// Use a short far plane and no separate render target, readback or resize.
export function createMirror(pc,app,child,main){
  let view,prevWidth,prevHeight,lastRect,cssWidth,cssHeight;
  let glass,wasInside;
  return function update(s,height,blocked,inside=false) {
    const open=s.mirror&&roadVehicle(s)&&!blocked&&!s.handsetOpen&&!s.arrest&&!s.defeat;
    if(!open){
      if(view?.enabled)view.enabled=false;
      if(glass&&!glass.hidden)glass.hidden=true;
      return;
    }
    glass??=document.getElementById('rear-view');
    if(!glass)return;
    if(!view){
      view=child('Rear view');
      view.addComponent('camera',{nearClip:.18,farClip:80,fov:30,priority:main.camera.priority+1});
      view.camera.flipFaces=true;
      view.camera.calculateProjection=mat=>{
        const c=view.camera;
        mat.setPerspective(c.fov,c.aspectRatio,c.nearClip,c.farClip);
        mat.data[0]*=-1;
      };
    }
    const device=app.graphicsDevice;
    const canvas=device.canvas;
    if(glass.hidden||wasInside!==inside||prevWidth!==device.width||prevHeight!==device.height||
      cssWidth!==window.innerWidth||cssHeight!==window.innerHeight){
      wasInside=inside;
      glass.classList.toggle('in-cabin',inside);
      glass.hidden=false;
      const r=glass.getBoundingClientRect(),c=canvas.getBoundingClientRect();
      if(!r.width||!c.width||!r.height||!c.height){view.enabled=false;return;}
      prevWidth=device.width;prevHeight=device.height;
      cssWidth=window.innerWidth;cssHeight=window.innerHeight;
      lastRect=new pc.Vec4((r.left-c.left)/c.width,(c.bottom-r.bottom)/c.height,r.width/c.width,r.height/c.height);
      view.camera.rect=lastRect;
      view.camera.scissorRect=lastRect;
    }
    view.enabled=true;
    view.camera.clearColor=main.camera.clearColor;
    const d=types[s.rideType].axle+types[s.rideType].radius+.1;
    const x=Math.sin(s.heading),z=Math.cos(s.heading),h=height+1.52+(s.rideBounce||0);
    view.setPosition(s.x-d*x,h,s.z-d*z);
    view.lookAt(s.x-(d+20)*x,h-1.3,s.z-(d+20)*z);
  };
}

// Skip extra street intersection tests unless the player is aiming. Retain
// the damage bar briefly after impact even while traffic moves out of sight.
export function displayTarget(s,world,blocked){
  const panel=document.getElementById('car-target');
  if(!panel)return;
  const struck=s.vehicleStrike;
  const recent=struck&&s.time>=struck.at&&s.time-struck.at<1.55;
  const visible=!blocked&&!s.interior&&!s.defeat&&!s.arrest&&!s.rideView;
  const trace=visible&&s.aiming&&!s.leap&&['pistol','mg','compact','sniper'].includes(s.life.item)&&(!s.inCar||leaning(s))?
    traceStreet(s,world.people,world.ambient)?.vehicle:null;
  const v=visible&&(trace||(recent&&struck.car));
  if(!v||!types[v.rideType]){
    if(!panel.hidden)panel.hidden=true;
    return;
  }
  const hp=vehicleIntegrity(v),warning=hp<=30;
  const label=types[v.rideType].name+' · '+(hp?hp+' %':'Totalschaden');
  if(panel.firstElementChild.textContent!==label){
    panel.firstElementChild.textContent=label;
    panel.style.setProperty('--health',hp+'%');
    panel.classList.toggle('danger',warning);
  }
  if(panel.hidden)panel.hidden=false;
}
