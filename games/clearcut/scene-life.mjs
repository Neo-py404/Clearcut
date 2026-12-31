import {bridgeChannel} from './harbor-span.mjs';
import {underCabinRoof} from './outer-islands.mjs';
import { stumbleMix } from './on-foot.mjs';
import { activeInjury, legInjury } from './injuries.mjs';
import { drawShower, moveShower } from './weather-art.mjs';
import { digBeat } from './underworks.mjs';
import {metroRiders} from './metro.mjs';
import { BLOCK, buildingFor, buildingsFor, doorsFor, propsFor } from './map.mjs';
import { terrainHeight, surfaceHeight } from './island.mjs';
import { showPatients } from './dispatch-medical.mjs';
import { createSearchBeam } from './searchlight-art.mjs';
import { masked } from './pursuit.mjs';
import { canalDepth, inLicht } from './licht.mjs';
import { alpineSnow } from './street-art.mjs';
import { helipad } from './inver.mjs';
import { maskProgress,carryingTake } from './campaign.mjs';
import { atWarehouse, refuge, gateTravel } from './warehouse.mjs';
import { shutterPanel } from './chapter-art.mjs';
import { directFigures, liveReactions, createAccents } from './moment-art.mjs';
import { currentVoyage, voyageStage } from './voyage.mjs';
import { castFrustum, createCast, GESTURE_DURATION, priorityFigure } from './cast-art.mjs';
import { sightDrop } from './focus.mjs';
import { carriedSupply, supplyGesture } from './inventory.mjs';
import { createFleetArt } from './fleet-art.mjs';
import { doorRoutePoint } from './moments.mjs';
import { crewFigures } from './coop.mjs';
import { createTransitArt, drivingLine } from './transit-art.mjs';
import { ghostPose } from './nordring.mjs';
import { journeyGate } from './journeys.mjs';
import { bookcase } from './district-life.mjs';
import { createPopulation } from './population.mjs';
import {hasSignal} from './crosswalk.mjs';
import { parkourPose } from './parkour.mjs';
import { wearingHeadset } from './radio.mjs';
import { riderBailPose, reactToShot, createTraffic, driverProfile, driverSeat, types, isEmergency, isRider, isVessel, redLight, inverPriority } from './fleet.mjs';
import { worldHeight, roomFor, distance, nearbyProps, clamp } from './habitat.mjs';

const degrees = 180 / Math.PI;
const ink = 0x24233d;

// Batch the illuminated pavement and the two traffic phases around the player.
// These do not allocate light sources, shadow maps or per-intersection timers.
function streetLighting(pc, app, parent, bright, Geometry) {
  const glow = bright.clone();
  glow.blendType = pc.BLEND_ADDITIVE;
  glow.depthWrite = false;
  glow.useFog = false;
  glow.update();
  let cell = '', pool, signals = [];
  function rebuild(cx, cz) {
    pool?.destroy();
    signals.forEach(s => s?.destroy());
    const lights = new Geometry();
    const phases = [new Geometry(), new Geometry()];
    function spot(x, z, w, d, color) {
      for (let i = 0; i < 12; i++) {
        const end = n => [x + Math.sin(n * Math.PI / 6) * w, 0.133, z + Math.cos(n * Math.PI / 6) * d];
        const origin = [x, 0.133, z];
        lights.quad(origin, origin, end(i), end(i + 1), color, 0);
      }
    }
    function signal(x, z, side, horizontal) {
      const px = x + (horizontal ? 0 : side * 0.43), pz = z + (horizontal ? side * 0.43 : 0);
      for (const [i, g] of phases.entries()) {
        const red = redLight(i * 5.5, horizontal);
        const w = horizontal ? 0.28 : 0.57, d = horizontal ? 0.57 : 0.28;
        g.box(px, 2.61, pz, w, 1.13, d, ink);
        for (const isStop of [true, false]) {
          const color = red === isStop ? isStop ? 0xff524f : 0x4bffc5 : 0x45405d;
          g.box(px, isStop ? 3.24 : 2.75, pz, horizontal ? 0.34 : 0.32, 0.34, horizontal ? 0.32 : 0.34, color);
        }
      }
    }
    for (let i = cx - 1; i <= cx + 1; i++) for (let j = cz - 1; j <= cz + 1; j++) {
      for (const p of propsFor(i, j)) if (p.kind === 'lamp') {
        const side = p.x - i * BLOCK > 30 ? 1 : -1;
        spot(p.x + side * 2, p.z, 4, 4.9, 0x755331);
        if (hasSignal(p)) {
          signal(p.x, p.z, side, true);
          signal(p.x, p.z, side, false);
        }
      }
      for (const b of buildingsFor(i, j)) {
        if (b.kind === 'house' || b.kind === 'warehouse' || b.kind === 'barracks') continue;
        const cafe = ['pizzeria', 'restaurant', 'cafe', 'shop'].includes(b.kind);
        spot(b.door.x, b.door.z, cafe ? b.w * 0.57 : 2.6, cafe ? 4.7 : 2.8, cafe ? 0x8a4627 : 0x3a3144);
        if (b.kind === 'pizzeria') spot(b.x - b.w / 2, b.z, 4.3, b.d * 0.52, 0x713424);
      }
    }
    pool = lights.indices.length ? lights.render(pc, app, parent, 'Pools of light', glow) : null;
    signals = phases.map((g, i) => g.indices.length ? g.render(pc, app, parent, 'Signal phase ' + i, bright) : null);
  }
  return {
    update(state) {
      const x = Math.floor(state.x / BLOCK), z = Math.floor(state.z / BLOCK);
      if (cell !== x + '/' + z) { cell = x + '/' + z; rebuild(x, z); }
      if (pool) pool.enabled = state.night || state.weather === 'rain' || state.hour >= 18.7 || state.hour < 7;
      const phase = !inverPriority(state) && redLight(state.time, true) ? 0 : 1;
      for (let i = 0; i < signals.length; i++) if (signals[i]) signals[i].enabled = i === phase;
    },
    destroy() { glow.destroy(); }
  };
}

const easeInOut = t => t * t * (3 - 2 * t);

// The starter ID can also appear on an old save with a different vehicle.
// Mounted entities may survive a reset, so hide any existing sign as well.
export function deliverySign(mount,type,model) {
  if(!mount)return;
  if(type==='van'&&!mount.pizzaSign)mount.pizzaSign=model('pizza-roof',mount,0,2.25,-.22);
  if(mount.pizzaSign)mount.pizzaSign.enabled=type==='van';
}

// Use the local doorway rather than animation time: a driver can step out
// either side and on a blocked street the destination can be off-centre.
export function duckAtDoor(actor,car) {
  if(!car||!['car','coupe','supercar','taxi','police'].includes(car.rideType))return 0;
  const dx=actor.x-car.x,dz=actor.z-car.z,c=Math.cos(car.heading),u=Math.sin(car.heading);
  if(Math.abs(dx*u+dz*c)>1.44)return 0;
  const across=Math.abs(dx*c-dz*u);
  return easeInOut(clamp((1.56-across)/.55,0,1));
}

// Keep the hinge clear for both people. A cabin silhouette takes over at
// 70% of the insert, and the door finishes its swing after that handoff.
export function transferDoor(state,frame) {
  if(!frame||frame.blocked||frame.m.vehicle!==state.parked||Math.abs(state.speed)>.45)return null;
  const {m,t}=frame;
  const pull=m.shot.id.startsWith('pull-');
  const vacant=m.shot.id==='seat-belt';
  if(!pull&&!vacant&&!['dragged-out','thrown-clear','evicted'].includes(m.shot.id))return null;
  const open=pull?1:vacant?easeInOut(Math.min(1,t/.3)):easeInOut(Math.min(1,.32+t*6));
  return {side:m.side,angle:open*easeInOut(clamp((.91-t)/.32,0,1))};
}

// The simulation already owns the vehicle on the fifth tap. While stationary,
// stage the handover in its local frame, then switch to the cabin occupant.
// Driving or turning the camera immediately ends this exterior performance.
export function doorFigure(state,frame) {
  if(!frame||frame.blocked||!state.inCar||isRider(state.rideType)||!frame.m.start||
    frame.t>=.7||Math.abs(state.speed)>.45||state.parked!==frame.m.vehicle)return null;
  const vacant=frame.m.shot.id==='seat-belt';
  if(!vacant&&!frame.m.shot.id.startsWith('pull-'))return null;
  const {m,t}=frame, car=state.parked, seat=driverSeat(car);
  if (m.doorRoute && t < .46) {
    const point = doorRoutePoint(m.doorRoute, t/.46);
    return { ...playerFigure({...state,inCar:false}), ...point, y: surfaceHeight(point.x,point.z) + .095,
      pose: 'run', speed: 5.4 };
  }
  const enter=vacant?easeInOut(clamp((t-.26)/.44,0,1)):
    easeInOut(clamp((t-(m.doorRoute?.46:.38))/(m.doorRoute?.24:.34),0,1));
  const reach=easeInOut(clamp(t/.16,0,1));
  const side=m.side*(types[car.rideType].radius+.56);
  const across=side+(seat.x-side)*enter;
  const along=seat.z-(vacant?.4:.74)*(1-enter)+.16*Math.sin(Math.PI*enter);
  const c=Math.cos(car.heading),u=Math.sin(car.heading);
  const x=car.x+c*across+u*along,z=car.z-u*across+c*along;
  const a=playerFigure({...state,inCar:false});
  a.x=x+clamp(m.start.x-x,-.35,.35)*(1-reach);
  a.z=z+clamp(m.start.z-z,-.35,.35)*(1-reach);
  a.cabinDuck=duckAtDoor(a,car);
  a.y=surfaceHeight(a.x,a.z)+.095+.18*a.cabinDuck+.13*Math.sin(Math.PI*enter)*(1-a.cabinDuck);
  a.heading=car.heading-m.side*(1.25*(1-enter)+.99*Math.sin(Math.PI*enter));
  a.pose=enter>.69?'sit':'idle';
  return a;
}

// A motorcycle has one saddle. The rider is always anchored at its centre,
// even when someone is tugging on them. Claiming a car only opens its door.
const gripStage = claim => 1 + Math.floor(claim.turn * 4 / (claim.path.length - 1));
export function occupiedRider(v, state) {
  if (!v.visible || !isRider(v.rideType) || v.argument || v.abandoned || v.damage >= 100) return null;
  const count = state.vehicleClaim?.id === v.id ? gripStage(state.vehicleClaim) : 0;
  return { ...driverProfile(v), id: 'riding-' + v.id, kind: 'rider', pose: v.rideType === 'motorcycle' ?
    'motor' : v.rideType === 'skate' ? 'skate' : 'ride', speed: v.speed, x: v.x, z: v.z, heading: v.heading,
    y: v.y ?? terrainHeight(v.x, v.z) + 0.117, bank: v.bank || 0, tilt: v.tilt || 0, grip: count,
    emotion: count > 2 ? 'angry' : count ? 'confused' : 'neutral', emotionAge: count * 0.13 };
}

import { boardSpin } from './city-atlas.mjs';
const kometPhases = new Set(['reel', 'sail', 'land', 'glide']);
export function playerFigure(state) {
  const { speed, seat, time, emotion, inCar, rideType } = state;
  const call=state.film?.scene==='ward'&&state.film.talking;
  const hangup=state.film?.scene==='letter'&&state.moment?.shot?.id==='farewell'&&!state.moment.manual&&
    time-state.moment.at<state.moment.shot.seconds&&!state.handsetOpen;
  const armed = state.aiming || state.life?.item==='pistol' && ['counter','till'].includes(state.film?.scene);
  const komet = Boolean(state.voyage?.foundCase && state.voyage.wear && !state.interior && !state.jail &&
    !inCar && !seat && !state.swimming && !state.ferry && !state.onTrain && !state.busRide && !state.crossing && !state.skateSession);
  const flight = komet && kometPhases.has(state.swing?.phase) ? state.swing : null;
  const rescued = komet && state.voyage.active
    ? currentVoyage(state)?.steps[state.voyage.active.index - 1]?.rescue : null;
  const critical=state.emergency?.phase==='street'||state.emergency?.phase==='transfer';
  const pose = state.arrest?.pose || (state.defeat || critical || state.knockedAt!=null ? 'down'
    : flight ? flight.phase : time-state.riseAt<.65 ? 'rise' : state.plunge ? 'jump'
    : state.jail?.climbY || state.shaftMove?.climbY || time-state.emergedAt<.75 ? 'climb'
    : state.jail?.digging ? 'dig' : state.jail?.transition?.kind==='burrow' ? 'kneel' : state.jail?.strokeUntil>time ? 'file'
    : inCar ? rideType === 'skate' ? 'skate' : rideType === 'boat' ? 'helm'
    : rideType==='jetski'||rideType === 'motorcycle' || Math.abs(speed) < 0.35 ? 'motor' : 'ride'
    : state.handsetOpen || call || hangup ? 'phone'
    : seat ? 'sit' : state.climb?.aligning ? (state.climb.approach.length>.08?'walk':'idle')
    : state.climb ? 'climb' : state.swimming ? 'swim' : state.jumpAge ? 'jump'
      : time-state.punchAt<.32 ? 'punch'
      : armed ? time - state.lastShot < 0.32 ? 'shoot' : 'aim'
        : Math.abs(speed) > 5 ? 'run' : Math.abs(speed) > 0.1 ? 'walk' : 'idle');
  const mounted = inCar && isRider(rideType);
  const injury=activeInjury(state);
  const surfacing=state.swimming&&state.dive?.bed>0&&state.dive.depth<.86;
  const waterline=state.swimming?(surfacing?.164:.085):0;
  const figure = { id: 'hero', kind: 'player', pose, variant: 0, outfit: state.outfit, heading: seat?.heading ?? state.heading,
    tread:state.swimming?state.dive?.tread:0,
    footwork:state.footwork, stumble:stumbleMix(state),
    loot:!inCar&&!seat&&!komet&&!state.arrest&&!state.emergency&&carryingTake(state),
    cover:!komet&&(pose==='idle'||pose==='walk'||pose==='run')?state.coverMix||0:0,
    mask:state.rating==='brutal'&&state.film?.scene==='approach'?1:state.rating==='brutal'&&['bank','vault','service'].includes(state.unit)&&
      ['bag','counter','till','fuse','unlocked','vault','return','leave','service'].includes(state.film?.scene)?maskProgress(state):null,
    komet, kometLoad: rescued === 'Mohn' ? 'cat' : rescued ? 'medic' : undefined,
    suit:komet?state.voyage.league?.suit:undefined,
    kometTurn: flight?.free ? clamp(((flight.vx || 0) * Math.cos(state.heading) - (flight.vz || 0) * Math.sin(state.heading)) / 12, -1, 1) : 0,
    helmet: inCar && rideType === 'motorcycle',
    gameGear: armed ? state.life?.item || 'pistol' : 'none',
    dive:state.leap&&!state.stillCuts?state.leap.side:0,
    aimDrop:armed?Math.atan((.48+(state.aimPitch||0)*9)/13.89+sightDrop(state)):undefined,
    recoil:Math.max(0,1-(time-state.lastShot)/.135)||0,
    injuredAt:state.defeat?.at??state.emergency?.began??state.knockedAt, phoneMix:state.handsetMix,phonePress:state.handsetPress,
    injuryCrawl:critical&&Math.abs(speed)>.02,limping:legInjury(state),carrying:!!state.carrying,
    tossAge:time-(state.tossAt??-10),
    injury:state.graphicHits===false?undefined:critical||injury==='leg'?'leg+':injury==='arm'?'shoulder+':injury||undefined,
    speed, bank: mounted ? state.bank : 0, tilt: mounted ? state.tilt : 0, jumpAge: state.plunge ? .41 : state.jumpAge, jumpY: state.jumpY,
    landingAge: time - (state.landedAt ?? -Infinity), seated: !!seat,
    x: seat?.x ?? state.x, z: seat?.z ?? state.z, y: worldHeight(state) - waterline + (state.jail?.climbY||state.shaftMove?.climbY||0) + state.jumpY + (inCar ? rideType === 'skate' ? 0.247 : 0.117 : 0),
    emotion: emotion && time - emotion.since < 1.9 ? emotion.name : 'neutral', emotionAge: time - (emotion?.since ?? 0) };
  if(state.plunge?.open)figure.chuteAge=time-state.plunge.began;
  if(pose==='climb' && state.climb)figure.climbBeat=state.climb.beat;
  if(pose==='dig')figure.digPhase=digBeat(state.jail);
  if(wearingHeadset(state)){
    if(state.outfit?.accessory!==1)figure.outfit={...state.outfit,accessory:1};
  }else if(state.outfit?.accessory===1&&state.radio?.headset===false)figure.outfit={...state.outfit,accessory:4};
  if(masked(state))figure.outfit={...state.outfit,set:undefined,top:state.police.disguise.top,accessory:2};
  if((call||hangup)&&pose==='phone'){
    figure.heading=state.film.callHeading??state.heading;
    figure.atEar=true;
    figure.phoneMix=hangup?1-easeInOut(clamp((time-state.moment.at-.18)/.93,0,1)):
      state.stillCuts?1:easeInOut(clamp((time-(state.film.callAt??0))/.37,0,1));
  }
  if (time-state.emergedAt<.75)figure.y-=Math.max(0,1.2-(time-state.emergedAt)*1.6);
  if (!inCar && pose === 'idle' && state.rep && time - state.rep.since < .5) {
    figure.pose = state.rep.lift ? 'lift' : 'step';
    figure.repetition = Math.sin((time - state.rep.since) * Math.PI * 2);
  }
  const gesture = state.gesture;
  if(figure.pose==='idle'&&gesture?.pose==='receiver'&&!state.handsetOpen){
    const age=time-gesture.at,end=Math.max(1.4,(state.stationCallUntil??0)-gesture.at);
    if(age<end){
      figure.pose='phone';
      figure.atEar=true;
      figure.phoneMix=easeInOut(clamp(age/.25,0,1))*easeInOut(clamp((end-age)/.32,0,1));
    }
  }
  if(state.downhill){
    Object.assign(figure,{komet:false,pose:'ride',helmet:true,bank:state.downhill.bank,tilt:state.downhill.tilt,
      outfit:{...state.outfit,accessory:4,top:2},
      y:terrainHeight(state.x,state.z)+.117});
  }
  if(state.skateSession && !state.handsetOpen && !state.arrest && !state.defeat && state.knockedAt==null) {
    figure.pose='skate';
    figure.y=terrainHeight(state.x,state.z)+.247+state.jumpY;
    if(state.skateSession.stage===2)figure.heading+=Math.PI*2*boardSpin(state);
  }
  if (figure.pose === 'idle' && gesture && Object.hasOwn(GESTURE_DURATION, gesture.pose)) {
    const duration = Number.isFinite(gesture.duration) && gesture.duration > 0 ? gesture.duration : GESTURE_DURATION[gesture.pose];
    const age = time - gesture.at;
    if (age >= 0 && age < duration) Object.assign(figure, { pose: gesture.pose, gestureAt: gesture.at, gestureDuration: duration });
  }
  const spill=state.riderSpill;
  if (spill && state.knockedAt===spill.at && !state.stillCuts && time-spill.at<.57) {
    const t=clamp((time-spill.at)/.57,0,1), carry=(1-t)**2;
    figure.x+=(spill.x-figure.x)*carry;
    figure.z+=(spill.z-figure.z)*carry;
    figure.y+=Math.sin(Math.PI*t)*.39+carry*(spill.lift+terrainHeight(spill.x,spill.z)-terrainHeight(state.x,state.z));
    figure.heading+=spill.side*.71*Math.sin(Math.PI*t);
  }
  if (mounted) {
    // The player's root is in world space. Match the vehicle mount itself,
    // rather than the eye height used by the third-person chase camera.
    figure.y = rideType==='jetski'?boatDrawHeight(state.x,state.z,time,.035)-.024+(state.seaJump?.y||0):
      terrainHeight(state.x, state.z) + (rideType === 'skate' ? 0.247 : 0.117) + (state.rideBounce || 0);
    figure.emotion = 'neutral';
    const start = state.mountFrom;
    if (start && time - start.at < start.duration) {
      const mix = 1 - easeInOut(clamp((time - start.at) / start.duration, 0, 1));
      figure.x += (start.x - state.x) * mix;
      figure.z += (start.z - state.z) * mix;
      const turn = start.heading - state.heading;
      figure.heading += Math.atan2(Math.sin(turn), Math.cos(turn)) * mix;
      figure.y += (terrainHeight(start.x, start.z) - terrainHeight(state.x, state.z)) * mix;
      figure.y += 0.13 * Math.sin(mix * Math.PI);
      if (mix > 0.5) figure.pose = 'walk';
    }
  }
  if (!inCar && !state.onTrain && !state.busRide && !state.ferry && !state.crossing &&
      ['idle','walk','run'].includes(figure.pose)) {
    const use = supplyGesture(state);
    const supply = use?.id ?? carriedSupply(state);
    if (supply) {
      figure.supply = supply;
      figure.supplyLift = state.stillCuts ? (use ? .23 : 0) : use?.lift ?? 0;
      figure.supplyPhase = use?.t ?? 0;
    }
  }
  riderBailPose(state,figure);
  parkourPose(state,figure);
  return figure;
}

export function kometRescueFigure(state) {
  if (state.interior || !state.voyage?.foundCase) return null;
  const step = voyageStage(state);
  if (!step?.rescue || !step.roof || distance(step, state) > 70) return null;
  const roof = buildingFor(step.roof);
  if (!roof) return null;
  const cat = step.rescue === 'Mohn';
  return {
    id: 'komet-rescue-' + state.voyage.active.id, name: step.rescue, role: cat ? 'Dachrettung' : 'Monteur',
    kind: cat ? 'cat' : 'worker', variant: cat ? 3 : 5, pose: cat ? 'sit' : 'kneel',
    visible: true, emotion: 'neutral', heading: Math.atan2(state.x - step.x, state.z - step.z),
    x: step.x + .94, z: step.z - .6, y: roof.h + .28,
  };
}

function boatDrawHeight(x, z, time, offset) {
  const depth = canalDepth(x, z);
  return depth > 0 || inLicht(x, z) || bridgeChannel(x,z) ? -.9 - 2.6 * depth : surfaceHeight(x, z) + offset + Math.sin(time * 1.73) * .04;
}

const dailyActivities = {
  Musikerin: ['violin', 'guitar'], Musiker: ['guitar', 'drum'], Tontechniker: ['drum', 'tinker'],
  Zeichnerin: ['chalk', 'paint'], Illustratorin: ['paint', 'chalk'], Uhrmacherin: ['wind', 'tinker'],
  Konditorin: ['serve', 'cook'], Köchin: ['cook', 'serve'], Koch: ['cook', 'serve'],
  Pizzabäckerin: ['cook', 'serve'], Barista: ['serve', 'sip'], Kaffeerösterin: ['serve', 'sip'],
  Botanikerin: ['plant', 'survey'], Gärtner: ['plant', 'sweep'], Gleisarbeiter: ['repair', 'survey'],
  Zugbegleiter: ['salute', 'survey'], Velokurier: ['collect', 'deliver'],
  Druckerin: ['box', 'collect'], Buchhändlerin: ['read', 'box'], Buchbinder: ['tinker', 'read'],
  Pendlerin: ['sip', 'read'], Wanderin: ['camera', 'stretch'], Läufer: ['stretch', 'clap'],
  Sportcoach: ['stretch', 'clap'], Stadtführer: ['wave', 'camera'],
};
const leisure = ['sip', 'stretch', 'read', 'camera', 'nod', 'wave', 'cheer', 'juggle', 'hoop', 'dance'];
export function dailyFigure(actor, time) {
  if (!['idle', 'work', 'shop'].includes(actor.pose) || (actor.emotion && actor.emotion !== 'neutral')) return actor;
  const role = dailyActivities[actor.role];
  const v = Math.abs(Math.trunc(actor.variant || 0));
  if (!role && (actor.kind !== 'person' || v % 3 !== 1)) return actor;
  const slot = Math.floor((time + v * 1.73) / 13);
  if (!role && (time + v * 1.73) % 13 > 5.6) return actor;
  const poses = role ?? leisure;
  return { ...actor, pose: poses[(slot + v) % poses.length] };
}

// One mesh per visible gate, shared by all legs of an exercise. The preview
// floats with the actual upcoming target; no extra per-frame vertex uploads.
function lessonMarker(g, shape, preview) {
  const gold = preview ? 0x409d97 : 0xffb431, white = preview ? 0x79ccc1 : 0xfff4cd, ink = 0x1b2038;
  if (shape === 'air' || shape === 'pad') {
    const point = (i, r, thickness) => {
      const a = i * Math.PI / 18, x = Math.cos(a) * r, y = Math.sin(a) * r;
      return shape === 'air' ? [x, y, thickness] : [x, thickness, y];
    };
    for (let i = 0; i < 36; i++) {
      const c = i % 6 === 0 ? white : i % 6 === 1 ? ink : gold;
      g.quad(point(i, 1, 0), point(i + 1, 1, 0), point(i + 1, 1.07, 0), point(i, 1.07, 0), c);
      g.quad(point(i, 1, 0), point(i + 1, 1, 0), point(i + 1, 1, .044), point(i, 1, .044), ink, c);
    }
    return;
  }
  const parking = shape === 'dock' || shape === 'stop', water = shape === 'dock' || shape === 'buoy';
  for (const side of [-1, 1]) {
    if (parking) {
      g.floor(side, 0, 0, .06, 2, gold);
      for (let i = 0; i < 10; i++) g.floor(-.9 + .2 * i, .012, side, .2, .069, i % 2 ? ink : white);
    }
    for (const end of parking ? [-1, 1] : [0]) {
      const height = parking ? .64 : water ? 1.74 : 3.87;
      if (water) g.box(side, -.19, end, .25, .42, .25, preview ? gold : 0xf46233);
      g.box(side, 0, end, .085, height, .084, gold);
      g.box(side, height - .21, end, .1, .16, .098, white);
      g.box(side, height * .46, end, .097, .125, .096, ink);
    }
  }
  if (!parking && !water) {
    g.box(0, 3.82, 0, 2.1, .104, .07, gold);
    for (let i = 0; i < 12; i++) g.box(-.99 + i * .18, 3.924, 0, .18, .183, .07, i % 2 ? ink : white);
    g.floor(0, .017, 0, 2, .073, white);
  }
  if (parking) {
    g.floor(0, .02, 0, .094, .51, white);
    g.floor(0, .021, 0, .51, .094, white);
  }
}

export function createSceneLife(pc, app, root, outdoors, material, brightMaterial, Geometry) {
  const subjects = material.clone();
  let exposure;
  const cast = createCast(pc, app, root, subjects, Geometry);
  const fleet = createFleetArt(pc, app, outdoors, subjects, Geometry);
  const showTransit=createTransitArt(pc,app,outdoors,subjects,Geometry);
  // A single static batch at the station. Rebuild only after a contribution
  // or a loan, keeping the same footprint as the movement checks.
  let shelf=null,shelfVersion=-1;
  function showShelf(state){
    const p=state.districtLife?.project;
    if(!p || state.interior || Math.abs(state.x-bookcase.x)>65 || Math.abs(state.z-bookcase.z)>65){
      if(shelf)shelf.enabled=false;
      return;
    }
    const version=p.stage+(p.coral?4:0)+(p.loan?8*(1+p.loan.index):0);
    if(version!==shelfVersion){
      shelf?.destroy();
      const g=new Geometry(),paint=p.coral?0xe76255:0x188782;
      const {x,z,w,d}=bookcase;
      const colors=[0xe4514d,0x42a89b,0xf8c462,0x765c9b,0xf19767,0x42567e];
      if(!p.stage){
        for(const side of [-1,1]){
          g.box(0,0,side*.32,w,.015,.08,0xffc548);
          g.box(side*.88,0,0,.08,.015,d,0xffc548);
        }
      }else{
        for(const side of [-1,1])g.box(side*.7,0,0,.18,.34,.47,0x784a41);
        g.box(0,.32,0,w,.14,d,0xb77853);
        if(p.stage>=2){
          g.box(0,.46,.24,1.65,1.48,.07,0x382b40);
          for(const side of [-1,1])g.box(side*.81,.46,0,.11,1.48,.56,paint);
          for(const y of [.88,1.36,1.84])g.box(0,y,0,1.6,.07,.55,paint);
          g.box(0,1.91,0,w,.12,d,paint);
          g.box(0,2.03,0,w,.07,d,0xffcb69);
          // An open-book emblem above the shelves.
          for(const side of [-1,1])g.box(side*.105,1.92,-.346,.18,.1,.018,0xfff1bd);
        }
        if(p.stage===3)for(let i=0;i<3;i++)for(let j=0;j<11;j++){
          if(p.loan?.index===i && j>=4 && j<=6)continue;
          const bx=(j-5)*.13,y=.46+i*.48,h=.28+((j*5+i*3)%7)*.016;
          g.box(bx,y,-.025,.12,h,.35,colors[(i*3+j)%colors.length]);
          g.box(bx,y+h-.09,-.21,.115,.03,.02,0xffe4a2);
        }
      }
      shelf=g.render(pc,app,outdoors,'Community book exchange',material);
      shelf.setLocalPosition(x,terrainHeight(x,z)+.115,z);
      shelfVersion=version;
    }
    shelf.enabled=true;
  }
  // A translucent pace car only. No fleet ID, collider, rider or traffic entry.
  let ghost, ghostMaterial;
  function showGhost(state) {
    const pose=state && ghostPose(state);
    if (!pose || distance(state,pose)<1.65 || distance(state,pose)>135) {
      if (ghost) ghost.enabled=false;
      return;
    }
    if (!ghost) {
      ghostMaterial=brightMaterial.clone();
      ghostMaterial.blendType=pc.BLEND_NORMAL;
      ghostMaterial.depthWrite=false;
      ghostMaterial.opacity=.42;
      ghostMaterial.update();
      const g=new Geometry();
      g.box(0,.61,0,1.82,.58,3.86,0x18bedc);
      g.box(0,1.08,-.12,1.54,.45,2.09,0x4ee7ff);
      g.box(0,1.34,-.12,1.59,.07,2.12,0xd8ffff);
      g.box(0,.73,-1.96,1.75,.13,.08,0xbaffff);
      for(const side of [-1,1]) {
        g.box(side*.93,.83,0,.055,.06,3.88,0xe0ffff);
        for(const z of [-1.16,1.16]) g.box(side*.85,.36,z,.26,.61,.69,0x187fa8);
        // Twin light trails distinguish the replay from parked vehicles.
        g.box(side*.7,.41,-2.6,.095,.065,1.5,0x77fcff);
        g.box(side*.7,.41,-3.63,.075,.045,.32,0x77fcff);
      }
      ghost=g.render(pc,app,outdoors,'Nordring personal best',ghostMaterial);
    }
    ghost.enabled=true;
    ghost.setLocalPosition(pose.x,surfaceHeight(pose.x,pose.z)+.13,pose.z);
    ghost.setLocalEulerAngles(0,pose.heading*180/Math.PI,0);
  }
  let traffic = createTraffic();
  let population = createPopulation();
  const lamps = streetLighting(pc, app, outdoors, brightMaterial, Geometry);
  const lessonMarkers = [];
  let markerMaterial;
  function showCourse(state) {
    if (!state?.journeys?.active && !lessonMarkers.length) return;
    for (let i = 0; i < 2; i++) {
      const gate = state && !state.interior && journeyGate(state, i);
      let slot = lessonMarkers[i];
      if (slot && gate?.shape !== slot.shape) {
        slot.marker.destroy();
        slot = lessonMarkers[i] = null;
      }
      if (!gate) continue;
      if (!slot) {
        // The second runway hoop can be beyond the island's fog distance.
        // Preserve its teal colour against both the sunset and night skies.
        if (!markerMaterial) {
          markerMaterial = brightMaterial.clone();
          markerMaterial.useFog = false;
          markerMaterial.update();
        }
        const mesh = new Geometry();
        lessonMarker(mesh, gate.shape, !!i);
        const marker = mesh.render(pc, app, outdoors, i ? 'Next exercise' : 'Driving school', markerMaterial);
        slot = lessonMarkers[i] = { marker, shape: gate.shape };
      }
      const { marker } = slot;
      const r = gate.radius, flying = gate.shape === 'air' || gate.shape === 'pad';
      const base = surfaceHeight(gate.x, gate.z) + .154;
      marker.setLocalScale(r, flying ? r : 1, r);
      marker.setLocalPosition(gate.x, base + gate.altitude, gate.z);
      marker.setLocalEulerAngles(0, gate.heading * 180 / Math.PI, 0);
    }
    if (!state?.journeys?.active) lessonMarkers.length = 0;
  }
  const people = [], vehicles = [], figures = [];
  const evacuation=buildingFor('b:0:0:1').door;
  const footsteps=[];
  function evacuee(state,active) {
    if(!active || state.city?.job!=='rescue' || state.inCar && state.city.leg) {
      footsteps.length=0;
      return;
    }
    const waiting=!state.city.leg;
    if(waiting && distance(evacuation,state)>60)return;
    // Follow recent footprints around corners. Reset the trail after transport.
    if(waiting || footsteps.length && distance(footsteps.at(-1),state)>4) footsteps.length=0;
    if(!waiting && (!footsteps.length || distance(footsteps.at(-1),state)>.16)) {
      footsteps.push({x:state.x,z:state.z,y:worldHeight(state)+state.jumpY,heading:state.heading});
      if(footsteps.length>9)footsteps.shift();
    }
    if(!waiting && (footsteps.length<4 || distance(footsteps[0],state)<.5))return;
    const point=waiting?{x:evacuation.x+1.3,z:evacuation.z-1.25,y:.1,heading:Math.PI}:footsteps[0];
    figures.push({...point,id:'rescue-passenger',kind:'adult',variant:5,
      pose:waiting||Math.abs(state.speed)<.2?'idle':Math.abs(state.speed)>5?'run':'walk',
      speed:waiting?0:state.speed,emotion:waiting?'afraid':'neutral',emotionAge:state.time%2});
  }
  const props = new Map();
  let frame = 0, disposed = false, failed = false, loaded = 0;
  const assets = new Map();
  for (const file of ['pizza-roof', 'harbor-monument', 'boardwalk-cart']) {
    const url = new URL('./assets/' + file + '.glb', import.meta.url);
    app.assets.loadFromUrl(url.href, 'container', (error, asset) => {
      if (disposed) return;
      if (error || !asset?.resource) {
        failed = true;
        console.warn('Unable to load ' + file, error);
      } else assets.set(file, asset);
      loaded++;
      app.renderNextFrame = true;
    });
  }
  function model(name, parent, x, y, z) {
    if (!assets.has(name)) return null;
    const instance = assets.get(name).resource.instantiateRenderEntity({ castShadows: false, receiveShadows: false });
    parent.addChild(instance);
    instance.setLocalPosition(x, y, z);
    return instance;
  }

  function streetObject(p) {
    const g = new Geometry(), { w, d, h, kind } = p;
    if (kind === 'box') {
      g.box(0, 0, 0, w, h, d, 0xbe8150, 0.69);
      g.box(0, 0.007, 0, 0.13, h, d + 0.012, 0xe5ae68);
      g.box(0.21, 0.34, -d / 2, 0.19, 0.11, 0.025, 0xfff3bf);
      g.box(-0.19, h, 0.03, 0.18, 0.012, 0.28, 0xffdfa8);
    } else if (kind === 'bin') {
      g.box(0, -0.41, 0, w - 0.12, 0.83, d - 0.12, 0x3c8580, 0.66);
      g.box(0, 0.33, 0, w, 0.1, d, 0x1e4649);
      g.box(0, 0.43, 0, w - 0.12, 0.06, d - 0.12, 0x6fb3a0);
      for (const side of [-1, 1]) {
        g.box(0.24 * side, -0.49, 0.23, 0.11, 0.18, 0.18, ink);
        g.box(0, 0.08, side * (d / 2 - 0.06), 0.24, 0.12, 0.035, 0xffda78);
      }
    } else {
      const asset = kind === 'cart' ? 'boardwalk-cart' : 'harbor-monument';
      const instance = model(asset, outdoors, p.x, 0.12, p.z);
      if (instance) return instance;
      g.box(0, 0, 0, w * 0.79, 1, d * 0.79, 0xcc5448);
      g.box(0, 1, 0, w * 0.36, h - 1, d * 0.36, 0xffd176);
    }
    return g.render(pc, app, outdoors, 'Street ' + p.kind, material);
  }

  function updateProps(state, quality) {
    const motion = state.propMotion;
    const t = motion ? clamp((state.time - motion.start) / 0.32, 0, 1) : 1;
    for (const p of nearbyProps(state, quality < 0.7 ? 37 : 59)) {
      if (!['bin', 'box', 'cart', 'beacon'].includes(p.kind)) continue;
      let item = props.get(p.id);
      if (item?.loaded !== loaded && (p.kind === 'cart' || p.kind === 'beacon')) {
        item?.node.destroy();
        item = null;
      }
      if (!item) {
        const original = p.tipped ? { ...p, d: p.h, h: p.d } :
          p.crushed ? { ...p, h: p.h / .23 } : p;
        item = { node: streetObject(original), loaded };
        props.set(p.id, item);
      }
      item.frame = frame;
      const source = motion?.prop.id === p.id && t < 1 ? motion.prop : null;
      const ease = 1 - (1 - t) ** 2;
      const x = source ? source.x + (p.x - source.x) * ease : p.x;
      const z = source ? source.z + (p.z - source.z) * ease : p.z;
      const flatten = p.crushed ? source && !source.crushed ? ease : 1 : 0;
      if (p.kind === 'bin') {
        const f = p.tipped ? source ? ease : 1 : source ? 1 - ease : 0;
        item.node.setLocalEulerAngles(90 * f, 0, 0);
        item.node.setLocalScale(1 + .11 * flatten, 1, 1 - .56 * flatten);
        item.node.setLocalPosition(x, terrainHeight(x,z) + 0.58 - 0.1 * f + 0.15 * Math.sin(f * Math.PI) - .21 * flatten, z);
      } else if (p.kind === 'box') {
        item.node.setLocalScale(1 + .2 * flatten, 1 - .77 * flatten, 1 + .14 * flatten);
        item.node.setLocalEulerAngles(0, 17 * flatten, 0);
        item.node.setLocalPosition(x, terrainHeight(x,z) + 0.105, z);
      } else item.node.setLocalPosition(x, 0.105, z);
    }
    for (const [key, item] of props) if (item.frame !== frame) { item.node.destroy(); props.delete(key); }
  }

  const doorShape = new Geometry();
  doorShape.box(0.675, 0.03, 0, 1.35, 2.36, 0.085, 0x553f54);
  doorShape.box(0.675, 0.68, 0, 1.14, 1.57, 0.097, 0x47818c, 0.59);
  doorShape.box(1.11, 0.89, 0, 0.083, 0.39, 0.17, 0xffc25b);
  const door = doorShape.render(pc, app, root, 'Hinged entry', material);
  const depotShape=new Geometry();
  shutterPanel(depotShape);
  const depotDoor=depotShape.render(pc,app,outdoors,'Kanalhof · Aussentor',material);
  depotDoor.setLocalEulerAngles(0,180,0);
  // Use the same moving leaf up close and at a distance. A static leaf
  // baked into the facade would remain visible behind an open door.
  const streetDoors = [door,...Array.from({length:5},()=>door.clone())];
  for(const leaf of streetDoors.slice(1)) outdoors.addChild(leaf);
  const doorAngles=new Map();
  let nearbyDoors=[], doorX=Infinity, doorZ=Infinity;
  let previousDoor = null, doorAngle = 0;
  function updateDoor(state, dt) {
    const room = roomFor(state), event = state.doorAnimation;
    depotDoor.enabled=false;
    const elapsed = event ? state.time - event.at : 100;
    const swing = (id, target) => {
      doorAngle = previousDoor !== id ? target : doorAngle + (target - doorAngle) * (1 - Math.exp(-13 * dt));
      previousDoor = id;
      return easeInOut(doorAngle);
    };
    if (room) {
      doorX=Infinity;
      for(let i=1;i<streetDoors.length;i++) streetDoors[i].enabled=false;
      if (room.noDoor || !room.exit || atWarehouse(state)) { door.enabled = false; return; }
      door.enabled = true;
      door.setLocalPosition(-0.675, 0, -room.d / 2 + 0.11);
      // Inside, let the leaf fold right back to the wall. A right-angle
      // stop hides the player from a camera looking across the landing.
      const open=Math.max(clamp(1 - elapsed * 1.65, 0, 1),clamp(2.72-distance(state,room.exit),0,1));
      door.setLocalEulerAngles(0,-178*swing('in-'+room.id,open),0);
      return;
    }
    const b = elapsed < 0.9 && !event.entering ? buildingFor(event.id) : null;
    if (Math.hypot(doorX-state.x,doorZ-state.z)>1.8 || (b && !nearbyDoors.includes(b))) {
      doorX=state.x; doorZ=state.z;
      const cx = Math.floor(state.x / BLOCK), cz = Math.floor(state.z / BLOCK);
      const candidates=[];
      for(let i=cx-1;i<=cx+1;i++) for(let j=cz-1;j<=cz+1;j++) for (const house of doorsFor(i, j)) {
        if(house.civic==='nightMarket')continue;
        const d=distance(state,house.door);
        if (d<52 && state.z-house.door.z<12) candidates.push({house,d});
      }
      nearbyDoors=candidates.sort((a,b)=>a.d-b.d).slice(0,streetDoors.length).map(c=>c.house);
      for(const id of doorAngles.keys()) if(!nearbyDoors.some(h=>h.id===id)) doorAngles.delete(id);
    }
    previousDoor=null;
    for(let i=0;i<streetDoors.length;i++) {
      const leaf=streetDoors[i], house=nearbyDoors[i];
      leaf.enabled=!!house;
      if(!house) continue;
      const target=b?.id===house.id ? clamp(1-elapsed*1.45,0,1) : clamp(2.35-distance(state,house.door),0,1);
      const old=doorAngles.get(house.id)??target;
      const angle=old+(target-old)*(1-Math.exp(-13*dt));
      doorAngles.set(house.id,angle);
      const slide=house.kind==='warehouse',opening=easeInOut(angle);
      if(house.id===refuge){
        leaf.enabled=false;
        depotDoor.enabled=true;
        depotDoor.setLocalPosition(house.door.x-gateTravel*opening,(house.baseY??0)+.08,house.door.z+.58);
        continue;
      }
      leaf.setLocalPosition(house.door.x-.675-(slide?1.42*opening:0),(house.baseY??0)+.08,house.door.z+.67);
      leaf.setLocalEulerAngles(0,slide?0:86*opening,0);
    }
  }

  const drops = new Geometry();
  drawShower(drops);
  const rain = drops.render(pc, app, outdoors, 'Passing shower', brightMaterial);
  const spark = new Geometry();
  for (let i = -2; i <= 2; i++) spark.box(i * 0.045, 0.038 * (i % 2), i * 0.055, 0.071, 0.094, 0.102, i % 2 ? 0xffefac : 0xff9b41);
  const flash = spark.render(pc, app, root, 'Flash', brightMaterial);
  function impactEffect(red) {
    const g = new Geometry();
    for (let i = 0; i < 9; i++) {
      const x = Math.cos(i * 6.28 / 9), z = Math.sin(i * 6.28 / 9);
      g.box(x * 0.38, Math.sin(i) * 0.27, z * 0.32, 0.11, 0.14, 0.13,
        red ? i % 2 ? 0xb22042 : 0xe53644 : i % 2 ? 0xfff1bc : 0xffca51);
    }
    return g.render(pc, app, root, red ? 'Red hit' : 'Stars', brightMaterial);
  }
  const stars = impactEffect(false), redHit = impactEffect(true);
  // Reuse three low-poly ground marks. Only real adult hit events in the
  // night campaign can paint one, never dialogue or a missed shot.
  const spot=new Geometry();
  for(let i=0;i<19;i++) {
    const r=i<6?.064:.17+.036*(i%5), a=i*2.4;
    const side=i<6?.225:.036+.022*(i%3);
    spot.box(Math.cos(a)*r,.012+.0009*i,Math.sin(a)*r*.77,side,.009,side*.96,
      i%3?0x841027:0xaa1c33);
  }
  // Two expanding clusters separate on the line of impact. Each uses one
  // draw while airborne. Recycle them with the three existing ground marks.
  const flecks=new Geometry();
  for(let i=0;i<15;i++){
    const arc=i*2.4,r=.14+.047*(i%5),k=.029+.016*(i%3);
    flecks.box(Math.cos(arc)*r,Math.sin(arc)*r,.039*(i%7),k,k*.76,k*1.66,
      [0x7a0d24,0xe93346,0xae1226][i%3]);
  }
  const marks=Array.from({length:3},(_,i)=>({mesh:spot.render(pc,app,root,'Ground trace '+i,subjects),
    spray:[0,1].map(j=>flecks.render(pc,app,root,'Trace '+i+' · '+j,subjects))}));
  let lastShotRef,markIndex=0;
  const cables=[];
  function drawWinches(state){
    let used=0;
    if(!state.interior)for(const v of state.extraVehicles||[]){
      const line=v.winch;
      if(!line||line.top<=line.y||distance(state,v)>(state.scoped?195:65))continue;
      if(!cables[used]){
        const g=new Geometry();
        g.box(0,0,0,.037,1,.037,0x292d43);
        g.box(0,0,0,.079,.045,.079,0xe2ad36);
        cables[used]=g.render(pc,app,root,'Rescue winch '+used,subjects);
      }
      const cable=cables[used++];
      cable.enabled=true;
      cable.setLocalPosition(line.x,line.y,line.z);
      cable.setLocalScale(1,line.top-line.y,1);
    }
    for(let i=used;i<cables.length;i++)cables[i].enabled=false;
  }
  const smears=new Geometry(), trails=[];
  // Each streak is one object. Reuse it while its patient crawls and return
  // it to the pool as soon as the stretcher takes over.
  for(let i=0;i<28;i++){
    const across=.08*Math.sin(7.31*i)+.06*Math.cos(i);
    const size=.055+.055*Math.sin(i*2.01)**2;
    smears.box(across,.005+.0003*i,i/29,size,.006,size*.49,i%3?0x6f1027:0xa62a32);
  }
  function drawTrails(state){
    let used=0;
    if(state.rating==='brutal'&&state.graphicHits!==false&&!state.interior){
      for(const key in state.down){
        const e=state.down[key];
        if(e.interior||e.transported||e.carried||distance(state,e)>39)continue;
        const hit=e.impactAt!=null&&e.fatal;
        if(!hit&&e.previousX==null)continue;
        const ox=hit?e.x-Math.sin(e.heading)*.58:e.previousX;
        const oz=hit?e.z-Math.cos(e.heading)*.58:e.previousZ;
        const x=e.x-ox,z=e.z-oz,span=Math.hypot(x,z);
        if(span<.13)continue;
        const trail=trails[used]??=smears.render(pc,app,root,'Trace trail '+used,subjects);
        const y=terrainHeight(ox,oz);
        trail.enabled=true;
        trail.setLocalPosition(ox,y+.098,oz);
        trail.setLocalEulerAngles(-Math.atan2(terrainHeight(e.x,e.z)-y,span)*180/Math.PI,Math.atan2(x,z)*180/Math.PI,0);
        trail.setLocalScale(hit?2.61: .82,1,span);
        if(++used===5)break;
      }
    }
    for(let i=used;i<trails.length;i++)trails[i].enabled=false;
  }
  function combatDebris(m,kind,side){
    if(m.piece)m.piece.enabled=false;
    m.broken=kind;
    if(!kind)return;
    m.library??=Object.create(null);
    m.piece=m.library[kind];
    if(!m.piece){
      const g=new Geometry(),leg=kind==='boot';
      if(kind==='head'){
        for(let i=0;i<11;i++){
          const r=.03+(i%4)*.046,size=.028+(i%3)*.023;
          const x=Math.sin(i*2.4)*r,z=Math.cos(i*2.4)*r;
          g.box(x,-.036+.082*(i%3),z,size,size*.81,size*1.21,
            [0x82152e,0xcd2739,0x331e36,0xe43e43][i%4]);
        }
      }else{
        g.box(0,-.157,0,.168,.327,.175,leg?0x303653:0x384d79);
        g.box(0,.16,0,.127,.047,.133,0x941130);
        g.box(0,-.201,.028,leg?.203:.157,.112,leg?.331:.168,0x161928);
        g.floor(0,-.201,.028,leg?.203:.157,leg?.331:.168,0x111428);
        g.box(0,-.128,0,.182,.037,.186,leg?0x566481:0xe9b651);
      }
      m.piece=m.library[kind]=g.render(pc,app,root,'Impact · '+kind,subjects);
    }
    m.kind=kind;
    m.spin=side;
  }
  // Exactly one loose radio, dropped by the last Kanalhof responder.
  // Its bounce and call are synchronized to simulation time, not FPS.
  let radio, radioFrom, signal;
  function lostRadio(state,source) {
    if(!radio){
      const g=new Geometry();
      // Rotate around the centre of the casing. box() takes the bottom y.
      g.box(0,-.145,0,.188,.29,.094,0x172336);
      g.box(0,-.119,.047,.161,.245,.021,0x416375);
      g.box(0,.025,.062,.134,.076,.013,0x092133);
      g.box(-.036,.037,.071,.012,.05,.008,0x8bffe0);
      for(let i=0;i<3;i++){
        g.box(0,.078-i*.02,.071,.034,.01,.008,0x8bffe0);
        g.box(.031+.011*i,.039,.071,.007,.018+i*.012,.008,0x8bffe0);
      }
      g.box(.012,.038,.071,.008,.05,.008,0x8bffe0);
      for(let i=0;i<5;i++)g.box(0,-.014-i*.019,.059,.116,.011,.009,0x09172a);
      g.box(.043,.11,.054,.032,.016,.018,0xff643a);
      g.box(-.055,.142,0,.028,.165,.028,0x0c1728);
      g.box(.094,.031,0,.019,.081,.056,0xfba133);
      radio=g.render(pc,app,root,'Dropped radio · Kanalhof',subjects);
      const led=new Geometry();
      led.box(.043,.108,.073,.036,.022,.014,0x8bffe0);
      signal=led.render(pc,app,radio,'Incoming call',brightMaterial);
    }
    const t=state.time-source.at;
    const u=state.stillCuts?1:Math.min(1,t/.76);
    const height=t<.451?1.08-.79*t-3.55*t*t:t<.647?(t-.451)*(.647-t)*12.5:
      t<.752?(t-.647)*(.752-t)*10:0;
    const spin=1-(1-u)**2;
    radio.enabled=true;
    signal.enabled=t>=1.08&&t<1.91;
    // Slide out from behind the first-person weapon. Stay on the same
    // side as the shoulder that lost it, clear of both pairs of boots.
    radio.setLocalPosition(source.x+.254+spin*.827,.053+
      (state.stillCuts?0:Math.max(0,height)+.128*(1-spin)),source.z+.073+1.254*spin);
    radio.setLocalEulerAngles(-90*spin,-127+93*spin,-29*(1-u)+13*Math.sin(Math.PI*4*u)*(1-u));
  }
  const shards = new Geometry(), fireball = new Geometry(), soot = new Geometry();
  for (let j = 0; j < 28; j++) {
    const a = j * 2.39996, r = .192 + .132 * (j % 5), y = .207 * (j % 4);
    const size = .041 + .017 * (j % 3);
    shards.box(Math.cos(a) * r, y, Math.sin(a) * r, size, size * .47, size * .71,
      j % 3 === 0 ? 0x78849a : j % 2 ? 0xff9e34 : 0xffe78d);
    const k=.47-.39*r,dx=Math.cos(a)*r,dz=Math.sin(a)*r;
    fireball.box(dx,.12+y*.69,dz,k,k*(.84+(j%7)*.2),k*.87,
      [0xfffaab,0xffd258,0xff9f29,0xf2542f,0xbb342b][j%5],.66);
    const ash=.216+.068*(j%4);
    soot.box(dx*.9,y*1.19,dz*.9,ash,ash*.89,ash,
      [0x37303f,0x534a54,0x655869,0x907780][j%4],.71);
  }
  for(let i=0;i<17;i++){
    const a=i*2.4,r=.66+.088*(i%5),y=.09+(i%7)*.157;
    fireball.box(Math.sin(a)*r,y,Math.cos(a)*r,.061,.135,.062,i%2?0xff9420:0xffde77);
  }
  const sparkBurst = shards.render(pc, app, outdoors, 'Crash debris', brightMaterial);
  const flare = fireball.render(pc, app, outdoors, 'Engine burst', brightMaterial);
  const plume = soot.render(pc, app, outdoors, 'Afterburn', material);
  function updateEffects(state,eye) {
    if(radio)radio.enabled=false;
    if(state.rating==='brutal'&&state.liveImpacts?.length&&state.interior){
      const source=state.liveImpacts.at(-1);
      if(source.radio)radioFrom=source;
      if(radioFrom&&state.interior===radioFrom.interior&&state.unit===radioFrom.unit&&
         state.time>=radioFrom.at&&state.time-radioFrom.at<11&&state.liveImpacts.includes(radioFrom)){
        lostRadio(state,radioFrom);
      }
    }
    rain.enabled = state.weather === 'rain' && !state.interior && !underCabinRoof(state) && !alpineSnow(state) && !(state.swimming&&state.dive?.depth>=.86);
    if (rain.enabled) moveShower(rain, state.x, worldHeight(state), state.z, state.time);
    const shot = state.shot, age = shot && shot.interior === state.interior &&
      (shot.unit??'')===(state.unit??'') ? state.time - shot.at : 10;
    drawWinches(state);
    drawTrails(state);
    if(shot!==lastShotRef && shot?.blood && shot.hit && state.rating==='brutal' && state.graphicHits!==false && age>=0 && age<.25) {
      const mark=marks[markIndex++%marks.length];
      const {x,z}=shot.hit;
      const y = shot.hitBase != null ? shot.hitBase + .018 : state.interior ? .038 : terrainHeight(x,z) + .11;
      const angle=Math.atan2(x-shot.x,z-shot.z);
      const side=atWarehouse(state)&&shot.hitId?.startsWith('kanal-')?Math.sign(x):0;
      const ox=shot.offsetX||0,oz=shot.offsetZ||0;
      const spin=Math.sign(ox*Math.cos(angle)-oz*Math.sin(angle));
      combatDebris(mark,shot.fragment,side||spin||shot.fragmentSide||1);
      Object.assign(mark,{at:shot.at,interior:state.interior,unit:state.unit,x:x+ox,y,z:z+oz,side,
        angle,dx:Math.sin(angle),dz:Math.cos(angle),height:shot.hitHeight??1.15,hero:shot.hitId==='hero'});
      mark.mesh.setLocalPosition(mark.x+side*.431,y,mark.z+(side?.398:0));
      mark.mesh.setLocalEulerAngles(0,markIndex*107,0);
    }
    lastShotRef=shot;
    for(const m of marks){
      const t=state.time-m.at;
      if(m.interior!==state.interior||m.unit!==state.unit||state.rating!=='brutal'||state.graphicHits===false||t<0)m.at=undefined;
      if(m.piece){
        const part=m.piece;
        part.enabled=!!m.broken&&state.graphicHits!==false&&!state.stillCuts&&m.at!=null&&t>=0&&t<10.99;
        if(part.enabled){
          const start=m.height;
          const end=(3.08+Math.sqrt(3.08**2+28*start))/14;
          const age=Math.min(t,end+.38),flight=Math.min(t,end);
          const bounce=clamp((age-end)/.38,0,1);
          const h=start+flight*(3.08-7*flight)+bounce*(1-bounce)*.73;
          const drift=m.spin*(flight*1.6+bounce*.207);
          const across=age*.69;
          const scale=m.kind==='head'?Math.min(1.48,.47+flight*1.46):1;
          part.setLocalScale(scale,scale,scale);
          part.setLocalPosition(m.x+drift*m.dz-m.dx*across,m.y+.104+h,m.z-drift*m.dx-m.dz*across);
          part.setLocalEulerAngles(183*flight*(1-bounce),age*209*m.spin,m.spin*(flight/end*450+Math.sin(Math.PI*bounce)*67));
        }
      }
      m.mesh.enabled=m.at!=null&&t>.32&&t<11;
      if(m.mesh.enabled) {
        const spread=m.side?1.83:1.15;
        const k=Math.min(spread,(t-.32)*1.1,(11-t)*1.1);
        m.mesh.setLocalScale(k,1,k);
      }
      for(let i=0;i<2;i++){
        const p=m.spray[i],u=t-(i?.087:.022);
        const height=m.height+u*((i?.93:1.57)-5.77*u);
        p.enabled=m.at!=null&&u>=0&&u<.61&&height>.04&&!m.hero&&!state.stillCuts;
        if(!p.enabled)continue;
        const drift=(.044+u*(i?.74:1.47))*(i?-1:1);
        const size=Math.min(1,u*18,(.62-u)*7)*(i?.81:1.18);
        p.setLocalScale((.24+u*2.09)*size,Math.min(height*2,.26+u*1.6)*size,(.42+u*1.38)*size);
        p.setLocalPosition(m.x+m.dx*drift,m.y+height,m.z+m.dz*drift);
        p.setLocalEulerAngles(26*u,m.angle*180/Math.PI+(i?180:0),u*67);
      }
    }
    flash.enabled = age>=0 && age < .083 && !state.stillCuts && !(shot.player&&state.aiming&&!state.leap);
    const level = shot && !state.interior ? terrainHeight(shot.x, shot.z) : 0;
    if (flash.enabled) {
      const muzzle=shot.player&&cast.muzzle();
      if(muzzle)flash.setLocalPosition(muzzle.x,muzzle.y,muzzle.z);
      else flash.setLocalPosition(shot.x + Math.sin(shot.heading??state.heading) * 0.95, level + 1.24+(shot.player?state.jumpY:0), shot.z + Math.cos(shot.heading??state.heading) * 0.95);
    }
    const hit = state.collision, t = hit ? state.time - hit.at : 10;
    const active=!state.interior&&t>=0&&t<1.91;
    const bang=active&&(hit.kind==='blast'||hit.wreck);
    sparkBurst.enabled = active && t < .58 && !state.stillCuts;
    flare.enabled = bang && t < .48 && !state.stillCuts;
    plume.enabled = bang && t>.147;
    if (sparkBurst.enabled||plume.enabled) {
      const y = terrainHeight(hit.x, hit.z);
      // Shorten the spray as the lens approaches the impact. A nearby
      // wreck must never put the camera inside a glowing cube.
      const near=clamp((Math.hypot(eye.x-hit.x,eye.z-hit.z)-.61)/4.1,.19,1);
      if(sparkBurst.enabled){
        const r = Math.min(3.4, .35 + Math.abs(hit.speed||0) * .112) * (.18 + t * 2.26)*near;
        sparkBurst.setLocalScale(r, r * .793, r);
        sparkBurst.setLocalPosition(hit.x, y + .659 + t * (1.167 - 7.18 * t), hit.z);
        sparkBurst.setLocalEulerAngles(0, t * 72, 0);
      }
      if (flare.enabled) {
        const heat = Math.sin(Math.PI * (t/.48)**.63)**.71;
        const radial=heat*1.48*near;
        flare.setLocalScale(radial,heat*(1.24+t*1.9)*near,radial);
        flare.setLocalPosition(hit.x, y + .177 + t * 1.93, hit.z);
        flare.setLocalEulerAngles(0,t*81,0);
      }
      if(plume.enabled){
        const u=(t-.147)/1.763;
        const w=Math.min(1,3.9*u,2.67*(1-u))*near;
        const v=state.stillCuts?.14:u;
        const drift=state.weather==='rain'?1.23:.63;
        plume.setLocalPosition(hit.x+v*v*drift,y+.4+2.44*v,hit.z+.32*v);
        plume.setLocalScale((.96+v)*w,(1.11+1.65*v)*w,(1.14+.91*v)*w);
        plume.setLocalEulerAngles(0,v*32,0);
      }
    }
    stars.enabled = redHit.enabled = false;
    if (age>=0 && age < .235 && !state.stillCuts && shot.hit && shot.hitId!=='hero') {
      const part = shot.blood && state.rating === 'brutal' && state.graphicHits!==false ? redHit : stars;
      part.enabled = true;
      const k=Math.sin(age/.235*Math.PI)**.6;
      part.setLocalScale((.22+age*2.4)*k,(.36+age)*k,(.27+age*2.1)*k);
      const hitGround=shot.hitBase??(state.interior?0:terrainHeight(shot.hit.x,shot.hit.z));
      part.setLocalPosition(shot.hit.x+(shot.offsetX||0),hitGround+(shot.hitHeight??1.25)-age*age*2.3,shot.hit.z+(shot.offsetZ||0));
    }else if(shot?.surface&&age>=0&&age<.42&&!state.stillCuts){
      const {x,z}=shot.surface;
      const k=Math.sin(age/.42*Math.PI)**.6;
      stars.enabled=true;
      stars.setLocalScale(k*(age+1),k*.85,k*.55);
      stars.setLocalPosition(x-Math.sin(shot.heading)*.31,terrainHeight(x,z)+1.14+age*(1.4-5*age),z-Math.cos(shot.heading)*.31);
      stars.setLocalEulerAngles(0,shot.heading*180/Math.PI,age*92);
    }
  }

  const accents=createAccents(pc,app,root,brightMaterial,Geometry);
  const searchBeam=createSearchBeam(pc,app,outdoors,brightMaterial,Geometry,{fireball,soot,material,shards});
  function update(state, dt, camera, first, quality,frameView,lens) {
    frame++;
    showShelf(state);
    const outdoorsActive = !state.interior;
    // Preserve the colour contrast of faces, clothes and vehicles after dusk.
    const { r, g, b } = material.emissive;
    const value = r + g + b;
    if (exposure !== value) {
      exposure = value;
      subjects.emissive.set(0.55 + r * 0.45, 0.5 + g * 0.5, 0.54 + b * 0.46);
      subjects.update();
    }
    const localCast = !state.customCast && !state.onTrain && state.unit!=='metro';
    if (localCast) {
      traffic.update(state, dt, population.people);
      population.update(state, dt, traffic.traffic);
    }
    people.length = vehicles.length = figures.length = 0;
    searchBeam(state,vehicles,quality);
    if (localCast) people.push(...population.people);
    if (!state.onTrain && state.extraPeople) for (const a of state.extraPeople) {
      if (a.visible === false || !a.id || (a.interior ?? null) !== (state.interior ?? null)) continue;
      if (a.visible === undefined) a.visible = true;
      if (a.y == null && outdoorsActive) a.y = terrainHeight(a.x, a.z) + 0.1;
      people.push(a);
    }
    const police = state.police;
    const driver = state.fleeingDriver;
    const takeover = outdoorsActive && !first ? doorFigure(state,frameView) : null;
    const transfer=transferDoor(state,frameView);
    let starterType;
    const ejected=frameView&&!frameView.blocked&&['dragged-out','thrown-clear','evicted'].includes(frameView.m.shot.id);
    if (outdoorsActive) {
      const rescue = kometRescueFigure(state);
      if (rescue) people.push(rescue);
      if (localCast && driver && !state.down[driver.id]) {
        const age = state.time - driver.since;
        const cabinDuck=driver.exit?duckAtDoor(driver,state.parked):0;
        const y = terrainHeight(driver.x, driver.z) + .12 + .23*cabinDuck + (driver.stepHeight || 0)*(1-cabinDuck);
        // Pivot towards the pavement before leaning out. Otherwise the
        // driver's head passes through the still-open glass by the hinge.
        const heading=cabinDuck
          ? driver.heading+(driver.exit.dest.heading-driver.heading)*cabinDuck
          : driver.heading;
        people.push({ ...driver, y, heading, cabinDuck, emotion: 'afraid', emotionAge: age });
      }
      if (localCast && police.active && police.officer) people.push(police.officer);
      if (localCast) for (const v of traffic.traffic) {
        if (!v.visible || distance(v, state) > (quality < 0.7 ? 43 : 73)) continue;
        const claimed = state.vehicleClaim?.id === v.id;
        const door = claimed ? 0.1 + gripStage(state.vehicleClaim) * 0.185 : v.argument?.door || 0;
        const ride = { ...v, y: v.rideType === 'boat' ? boatDrawHeight(v.x, v.z, state.time, .035)
          : terrainHeight(v.x, v.z) + (isRider(v.rideType) ? .117 : .076), lights: state.night && !(v.damage >= 100),
          driver: !v.argument && !v.abandoned && !(v.damage >= 100), damaged: v.damage > 26, door };
        vehicles.push(ride);
        const rider = occupiedRider(ride, state);
        if (rider) figures.push(rider);
        if (v.argument && !state.down[v.argument.id]) people.push(v.argument);
      }
      for (const vehicle of [state.parked, ...state.fleet]) {
        if (distance(vehicle, state) > (quality < 0.7 ? 45 : 80)) continue;
        const own = vehicle === state.parked, moving = own && state.inCar;
        if (moving && ((first && !state.leaning) || drivingLine(state))) continue;
        const id = vehicle.vehicleId ?? 'starter';
        if(id==='starter')starterType=vehicle.rideType;
        const groundY = surfaceHeight(vehicle.x, vehicle.z);
        const spill=own && !moving && state.riderSpill?.vehicle===vehicle ? state.riderSpill : null;
        const fall=spill && (vehicle.rideType==='bike'||vehicle.rideType==='motorcycle') ?
          spill.side*easeInOut(clamp((state.time-spill.at)/.38,0,1)) : 0;
        const y = isVessel(vehicle.rideType) ? boatDrawHeight(vehicle.x, vehicle.z, state.time, .035)+(moving?state.seaJump?.y||0:0)
          : groundY + 0.117 + (moving ? state.altitude + (state.rideBounce || 0) : .19*Math.abs(fall));
        vehicles.push({ ...vehicle, id, y, speed: moving ? state.speed : 0, damaged: vehicle.damage > 26,
          altitude: moving ? state.altitude + (state.rideLift || 0) : 0, groundY: groundY + 0.115,
          drifting: moving && state.drift > .15 && Math.abs(state.slip) > .21,
          lights: own && vehicle.damage < 100 && (state.lights || state.night), driver: moving && !takeover,
          towing: own && !!state.towId, towed: id === state.towId || !!vehicle.underTow, braking: moving && state.braking,
          emergency: moving && isEmergency(vehicle.rideType) && state.lights,
          animateWheels: moving, steering: moving ? state.steering : 0, driverOutfit: moving ? state.outfit : null,
          finish:own&&quality>=1,
          jacket:moving && state.film?.scene==='inver' && !state.film.inver?.bridge,
          bank: moving ? state.bank : 78*fall, tilt: moving ? state.tilt : 0,
          doorSide:own&&transfer?transfer.side:1,
          door:own?(transfer?.angle??clamp(1-(state.time-state.vehicleDoorAt)*1.4,0,1)):0 });
      }
      if (!state.customCast && police.active && distance(state, police) < 85) vehicles.push({ ...police, y: terrainHeight(police.x, police.z) + 0.11,
        id: 'patrol', rideType: 'police', emergency: police.emergency, lights: true,
        driver: police.driver, doorSide: police.doorSide || 1 });
      if (state.inverLandedAt!=null) {
        const t=state.time-state.inverLandedAt;
        if(t>=0&&t<6.5){
          const altitude=6.8+4.3*t+t*t, groundY=terrainHeight(helipad.x,helipad.z)+.11;
          vehicles.push({id:'inver-lift',rideType:'helicopter',paint:0x227278,driver:true,lights:true,
            x:helipad.x-2.6-2.9*t*t,z:helipad.z-3.4-2.25*t*t,heading:-2.23,
            y:groundY+altitude,groundY,altitude,speed:5+4*t,tilt:4,bank:0});
        }
      }
      if (state.extraVehicles) for (const v of state.extraVehicles) {
        if (v.visible === false || distance(state, v) > (state.scoped&&v.air?195:100)) continue;
        vehicles.push({ ...v, y: v.y ?? terrainHeight(v.x, v.z) + 0.11, id: v.id ?? v.vehicleId });
      }
      updateProps(state, quality);
      lamps.update(state);
    }
    if(state.downhill){
      vehicles.push({id:'mountain-rental',rideType:'bike',x:state.x,z:state.z,heading:state.heading,
        y:terrainHeight(state.x,state.z)+.117,bank:state.downhill.bank,tilt:state.downhill.tilt,speed:state.speed});
    }
    if(state.skateSession && !state.interior){
      const spin=boardSpin(state);
      vehicles.push({id:'practice-board',rideType:'skate',x:state.x,z:state.z,
        y:terrainHeight(state.x,state.z)+.117+state.jumpY,heading:state.heading+(state.skateSession.stage===2?spin*Math.PI*2:0),
        bank:state.skateSession.stage===1?spin*360:0,tilt:-14*Math.sin(Math.PI*state.jumpAge/.8)});
    }
    if(state.ferry){
      vehicles.push({id:'harbour-ferry',rideType:'boat',x:state.x,z:state.z,heading:state.heading,
        y:boatDrawHeight(state.x,state.z,state.time,.055),lights:true,speed:8});
    }
    fleet.update(vehicles, state.time);
    deliverySign(fleet.getMount('starter'),starterType,model);
    let player=takeover;
    showPatients(state,people);
    for(const actor of people)reactToShot(state,actor);
    if(state.unit==='metro'&&state.metro)figures.push(...metroRiders(state));
    if(takeover)figures.push(takeover);
    const inSurgery=state.emergency?.phase==='surgery'||state.emergency?.phase==='sleep';
    if (!inSurgery && state.crossing?.mode!=='flight' && state.jail?.transition?.kind!=='pursuit' && !state.arrest?.hidden && !state.onTrain && !state.busRide && !state.ferry && (!first || state.handsetOpen) && (!state.inCar || isRider(state.rideType))) {
      player=playerFigure(state);
      if(ejected&&frameView.m.shot.id!=='evicted'){
        const {m,t}=frameView;
        const out=easeInOut(clamp((t-.04)/.49,0,1));
        const rise=Math.sin(Math.PI*out);
        player.x+=(m.start.x-player.x)*(1-out);
        player.z+=(m.start.z-player.z)*(1-out);
        player.cabinDuck=duckAtDoor(player,state.parked);
        player.y+=.14*rise*(1-player.cabinDuck);
        player.pose=out<.31?'sit':out<1?'walk':'idle';
      }else if(state.arrest?.fromCar&&state.arrest.age<1.05)player.cabinDuck=duckAtDoor(player,state.parked);
      figures.push(player);
    }
    if (state.ferry || (!state.onTrain && !first && state.inCar && state.rideType === 'boat')) {
      const pilot = playerFigure(state);
      if(state.ferry)pilot.pose='helm';
      pilot.x += 0.427 * Math.cos(state.heading) - 0.11 * Math.sin(state.heading);
      pilot.z -= 0.427 * Math.sin(state.heading) + 0.11 * Math.cos(state.heading);
      pilot.y = state.ferry ? boatDrawHeight(state.x, state.z, state.time, .055) + .205
        : worldHeight(state) + 0.24 + Math.sin(state.time * 1.73) * 0.04;
      figures.push(pilot);
    }
    for (const actor of people) {
      if (actor.visible && !actor.beast && !(state.handsetOpen && actor.id!=='patrol-officer' && distance(actor,state)<3.2) &&
          (quality >= 0.7 || priorityFigure(actor, state.scoped) || actor.id==='cell-liv' || distance(actor, state) < 35)) {
        const live=localCast && distance(actor, state) < 37 ? dailyFigure(actor, state.time) : actor;
        figures.push(actor.kind==='person'&&state.police?.disguise?.id===actor.id?{...live,noJacket:true}:live);
      }
    }
    evacuee(state,outdoorsActive && localCast && !state.onRoof && !state.swimming);
    showTransit(state,figures,first);
    // A handover or successful escape has already released the actor.
    // Let them finish the gesture without adding another interaction.
    if(frameView&&!frameView.blocked&&(frameView.m.shot.id==='cuffs-out'||frameView.m.shot.speakerProp)){
      const partner=frameView.m.partner;
      if(partner&&!figures.some(a=>a.id===partner.id)){
        figures.push({...partner,y:partner.y??terrainHeight(partner.x,partner.z)+.1});
      }
    }
    if(frameView)directFigures(frameView,figures,player);
    liveReactions(state,figures,player);
    accents(frameView,frameView?worldHeight(state):0);
    const device=app.graphicsDevice;
    // The rear-facing camera has a different frustum. Keep the nearby cast
    // eligible for the engine's per-camera pass while the mirror is open.
    figures.push(...crewFigures(state,dt,playerFigure));
    cast.update(figures,state.time,camera,state.mirror?null:castFrustum(lens,device.width/device.height),state.scoped);
    updateDoor(state, dt);
    updateEffects(state,camera);
    showCourse(state);
    showGhost(state);
  }

  return { update, people, standAside:cast.standAside, kometSocket: cast.kometSocket,
    get traffic() { return traffic.traffic; },
    get visibleVehicles() { return vehicles; },
    reset() {
      for(const m of marks){m.mesh.enabled=false;m.at=undefined;if(m.piece)m.piece.enabled=false;}
      for(const trail of trails)trail.enabled=false;
      for(const cable of cables)cable.enabled=false;
      lastShotRef=null;
      accents(null);
      // Restoring an earlier slot invalidates every actor's route and timers.
      traffic = createTraffic();
      population = createPopulation();
      previousDoor = null;
      doorX=Infinity;
      doorAngles.clear();
      showCourse(null);
      showGhost(null);
      people.length = vehicles.length = figures.length = 0;
    },
    get assetStatus() { return failed ? 'fallback' : loaded === 3 ? 'ready' : 'loading'; },
    destroy() {
      disposed = true;
      showCourse(null);
      markerMaterial?.destroy();
      ghost?.destroy();
      ghostMaterial?.destroy();
      shelf?.destroy();
      lamps.destroy();
      fleet.destroy();
      cast.destroy();
      subjects.destroy();
      for (const asset of assets.values()) asset.unload();
    }
  };
}
