import { types, usesFuel } from './fleet.mjs';
import {flightTicket} from './island-flights.mjs';
import {railDelay} from './rail-incident.mjs';
import { closestPump, openPump, fuelPrice, refuel } from './city-live.mjs';
import { leaning, roadVehicle, traceStreet, vehicleIntegrity } from './vehicle-sight.mjs';

// A fuel stop is a temporary detour. The journal's pin is untouched, so
// refuelling, changing vehicles or picking a different map destination takes
// the driver straight back to the route they actually selected.
const onReserve=s=>s.inCar && usesFuel(s.rideType) && s.parked.fuel<=15 && s.trialIndex==null;
export function drivingWaypoint(s) {
  if(s.islands?.from&&flightTicket(s))return null;
  const pin=s.journal.waypoint;
  const stop=s.fuelStop;
  if(stop){
    if(onReserve(s) && stop.previous===pin && stop.vehicle===s.parked &&
        !s.siteDamage?.closed?.[stop.station.id] && !openPump(s.parked,s)) return stop.station;
    s.fuelStop=null;
  }
  if(!pin&&s.crewGuide&&!s.jail&&!s.arrest&&!s.defeat&&s.film?.scene!=='dealer')return s.crewGuide;
  return pin;
}
export function fuelGuide(s,english=false) {
  if(!onReserve(s)) return null;
  const v=s.parked;
  const here=openPump(v,s);
  if (here || v.fuel<=0) {
    if(Math.abs(s.speed)>1) return {label:english?'Brake to fill':'Zum Tanken bremsen',brake:true};
    const price=fuelPrice(v,s);
    const free=s.money<price&&v.fuel<8;
    const label=free ? (english?'Free reserve':'Gratisreserve') :
      (here ? english?'Fill':'Tanken' : english?'Service':'Tankservice')+' · $'+price;
    return {label,fill:true};
  }
  if(s.fuelStop) return {label:english?'End detour':'Route beenden',cancel:true};
  const station=closestPump(v,s);
  if(!station) return {label:english?'Service':'Tankservice',fill:true};
  const distance=Math.round(Math.hypot(v.x-station.x,v.z-station.z));
  return {label:(english?'Station':'Tankstelle')+' · '+distance+' m',station};
}
export function paintFuelGuide(s,button,english) {
  drivingWaypoint(s);
  const action=fuelGuide(s,english);
  if(button.hidden!==!action)button.hidden=!action;
  if(!action)return;
  if(button.lastElementChild.textContent!==action.label)button.lastElementChild.textContent=action.label;
  const pressed=String(!!action.cancel);
  const mode=action.fill?'fill':'route';
  if(button.dataset.mode!==mode)button.dataset.mode=mode;
  if(button.getAttribute('aria-pressed')!==pressed)button.setAttribute('aria-pressed',pressed);
  if(button.disabled!==!!action.brake)button.disabled=!!action.brake;
}
export function useFuelGuide(s) {
  const action=fuelGuide(s);
  if(!action||action.brake)return false;
  if(action.cancel){s.fuelStop=null;return true;}
  if(action.fill)return refuel(s);
  s.fuelStop={previous:s.journal.waypoint,vehicle:s.parked,
    station:{...action.station,label:action.station.name}};
  return true;
}

// A real second viewport, only allocated the first time a car is driven.
// Use a short far plane and no separate render target, readback or resize.
export function createMirror(pc,app,child,main){
  let view,prevWidth,prevHeight,lastRect,cssWidth,cssHeight;
  let glass,wasInside,mouse,mouseHidden;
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
    mouse??=document.getElementById('mouse-view');
    if(glass.hidden||wasInside!==inside||mouseHidden!==mouse?.hidden||prevWidth!==device.width||prevHeight!==device.height||
      cssWidth!==window.innerWidth||cssHeight!==window.innerHeight){
      wasInside=inside;
      mouseHidden=mouse?.hidden;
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
  const recent=struck&&s.time>=struck.at&&s.time-struck.at<(struck.car===s.police?.air?3:1.55);
  const visible=!blocked&&!s.interior&&!s.defeat&&!s.arrest&&!s.rideView&&s.moment?.shot?.id!=='train-brake';
  const trace=visible&&s.aiming&&!s.leap&&['pistol','mg','compact','sniper'].includes(s.life.item)&&(!s.inCar||leaning(s))?
    traceStreet(s,world.people,world.ambient):null;
  const rail=visible&&(trace?.rail||(!trace&&s.railIncident?.elapsed<1.55));
  const v=visible&&(trace?.vehicle||(recent&&struck.car));
  if(!rail&&(!v||!types[v.rideType])){
    if(!panel.hidden)panel.hidden=true;
    return;
  }
  const hp=rail?100-(s.railIncident?.damage||0):vehicleIntegrity(v),warning=hp<=30;
  const label=rail?'Inselbahn · '+(hp?hp+' %':'Reparatur '+Math.ceil(railDelay(s))+' s'):
    v===s.police?.air?'Helikopter · '+hp+' HP · '+(hp?(100-hp)/20+'/5':'Absturz'):
    types[v.rideType].name+' · '+(hp?hp+' %':'Totalschaden');
  if(panel.firstElementChild.textContent!==label){
    panel.firstElementChild.textContent=label;
    panel.style.setProperty('--health',hp+'%');
    panel.classList.toggle('danger',warning);
  }
  if(panel.hidden)panel.hidden=false;
}
