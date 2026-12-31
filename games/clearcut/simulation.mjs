import {hitsGuardrail,bridgeDeck} from './harbor-span.mjs';
import {recordParking,stepParking,restoreParking,saveParking,cancelParking} from './parking.mjs';
import {dealerAction} from './car-dealer.mjs';
import {saveFires,restoreFires} from './wreck-fuse.mjs';
import { advanceStride, stumbleMix } from './on-foot.mjs';
import { stallAction } from './underpass.mjs';
import { parkourStep, parkourBoost, parkourVelocity, parkourLift, landedParkour } from './parkour.mjs';
import { loadBelt, saveBelt } from './quick-slots.mjs';
import { nordGoal,nordAction,nordStep,useNordglas,restoreNordglas,saveNordglas } from './nordglas.mjs';
import { branchAction,branchGoal,branchStep,loadBranches,useBranch } from './bank-branches.mjs';
import { injureHero, saveInjuries, loadInjuries, dressWounds, legInjury } from './injuries.mjs';
import * as map from './map.mjs';
import {computerAction,loadDesk} from './desk.mjs';
import {loadPocketScores} from './pocket-arcade.mjs';
import {loadReading} from './library.mjs';
import {highStreetAction,loadHighStreet} from './high-street.mjs';
import {damageAction,loadDamage,pumpWork,saveDamage,stepDamage,workSite} from './city-damage.mjs';
import {homeLifestyleAction,useHomeLifestyle,loadLifestyle,outfitAction,takeOutfit,lockerGoal} from './housing.mjs';
import { cut, cycle, loadRotations } from './moments.mjs';
import { recordDispatch } from './story-player.mjs';
import { alpineSites } from './alpen.mjs';
import {stepCrosswalk} from './crosswalk.mjs';
import { boxHit, climbStep, distance, groundFits, groundReach, loadHabitat, objectAction, passingDistance, roomFor, rooftopFits, saveHabitat, updateClock, useObject } from './habitat.mjs';
import {tickShore,rideRamp,SEA_LIMIT} from './strand.mjs';
import {isSubmerged,waterDepth,tickDive,salvageAction,recoverCargo} from './dive.mjs';
import { board, isVessel, bodyDistance, depots, homeCar, drive, findParkingSpace, isAir, isRider, parkAction, restoreFleet, saveFleet, starter, types, vacantAt, validId } from './fleet.mjs';
import { createPatrol, raiseAlarm, updatePatrol, caseSnapshot, resumeCase, clearCase } from './patrol.mjs';
import { savePatients, loadPatients } from './dispatch-medical.mjs';
import { carryAction, carryPatient, emergencyCast, movePatient, needRescue, releasePatient,
  restoreEmergency, saveEmergency, startRescue, stepRescue, tossPatient } from './emergency.mjs';
import { saveStreetDuelCall, loadStreetDuelCall, updateStreetDuel } from './street-duels.mjs';
import { createActivities, saveActivities, activityObjective, activityInteraction, doActivity, updateActivities } from './activities.mjs';
import { createVenues } from './venues.mjs';
import { loadPass } from './city-pass.mjs';
import { loadCity, cityStep, cityGoal } from './city-live.mjs';
import { claimDriver, vehicleKey, updateDriver, resolveDoorThreat, towAction, useTow, strikeTraffic, touchesVehicle } from './fleet.mjs';
import { bumpPerson, canTalkTo, loadNeighbours, saveNeighbours } from './street.mjs';
import { keepsDistance } from './neighbours.mjs';
import { loadLife, stepNeeds, stashAction, searchStash, reportIncident, gymAction, exercise } from './living.mjs';
import { validUnit, placeInside, streetExit, entranceUnit, floorAction, portals, myRoom, sites, roofLanding, advanceLift } from './premises.mjs';
import { stepRide } from './park-rides.mjs';
import {loadSamples} from './park-entry.mjs';
import { routeAllows, guardRoute, routeHint } from './opening-route.mjs';
import { briefingLocked, firstShiftExit, needsShift, choosePath, bankApproachBlocked, loadFilm, resumeCampaign, filmAction, filmObjective, filmStep, useFilm, lockedInScene, filmExit, bankSearchLevel, acceptInver, finishInver, loseBag, deferRentGuide } from './campaign.mjs';
import {inverRoute,roadAction,reachInver,takeRoadCar,isRoadCar,atBarrier,applyBarrier,helipad} from './inver.mjs';
import { specialActors, useDiscovery, discoveryAction, bookAction, transitAction, trainStep, useTransit } from './excursions.mjs';
import { loadSideGames } from './side-games.mjs';
import { stepEquipment } from './equipment.mjs';
import { loadCareers, careerAction, careerActors, careerObjective, doCareer, restoreFinales } from './careers.mjs';
import { constructionStep, constructionAction, useConstruction, restoreConstruction, saveConstruction } from './construction.mjs';
import { loadCustody, custodyAction, useCustody, cellActors, custodyStep, riseFromDrain } from './custody.mjs';
import { drainResidents, ladderOffer } from './underworks.mjs';
import { beginArrest, updateArrest, arrestSave } from './arrest.mjs';
import { worldName } from './world-slots.mjs';
import { warehouseCast, holdingDoor } from './warehouse.mjs';
import { cityStepTime } from './focus.mjs';
import { stepRailIncident } from './rail-incident.mjs';
import { passengerOffer, handInOffer, lostCardGoal, usePassenger } from './passenger-life.mjs';
import { operations, operationRecords, availableOperation } from './operation-sites.mjs';
import { boardBus, busPassenger, busRideAction, lineAction, restoreTransit, saveTransit, stepBus, useBusAction, taxiQuote, busRestriction, taxiRestriction } from './transit.mjs';
import { startContract, restoreProfession, professionGoal, professionActors, professionAction, doContract, contractMail, updateContract } from './profession.mjs';
import {crewChief} from './summit.mjs';
import { privateEntry, nextPuzzle } from './door-game.mjs';
import { loadAtlas, atlasAction, visitVenue, streetHosts, advanceStreet, packageGoal, boardLanding } from './city-atlas.mjs';
import { loadWalks, walkGoal, walkAction, useWalk, visitWalks, guides, sail, resumeFerry } from './walks.mjs';
import {metroStop,metroEntrance,metroAction,useMetro,stepMetro,restoreMetro,saveMetro} from './metro.mjs';
import {stationStep,trainJump} from './rail-station.mjs';
import { crossingAction, crossingSave, resumeCrossing, stepCrossing, useCrossing, travelBlock, boardCrossing } from './crossing.mjs';
import {loadIslands,saveIslands,islandAction,islandObjective,useIsland} from './island-flights.mjs';
import { restoreVoyage, stepVoyage, voyageAction, voyageGoal, useVoyage } from './voyage.mjs';
import { stepTether, swingAction, release, launch, hookLine } from './tether.mjs';
import { gardenAction, restoreGardens, useGarden, waterInRain } from './gardens.mjs';
import { descentGoal, hillAction, loadHill, stepDownhill, useHill } from './downhill.mjs';
import { courseAction, flightGoal, returnToPad, startCourse } from './skyway.mjs';
import { stepPark, parkGoal, parkActionOffer, playPark, festivalGoal } from './parks.mjs';
import { advanceBail, bailOut, canBailOut, canalLandings, spillRider } from './fleet.mjs';
import { inLicht, touchesBridgeRail } from './licht.mjs';
import { trainPeriod, trainStops, WORLD_LIMIT, terrainHeight } from './island.mjs';
import { loadDistrictLife, saveDistrictLife, damageHousehold, districtStep, friendshipHint } from './district-life.mjs';
import { restoreJourneys, saveJourneys, journeyObjective, journeyStep } from './journeys.mjs';
import { loadPinewood, savePinewood, pineAction, pineObjective, usePinewood } from './pinewood.mjs';
import { loadCoast, saveCoast, coastStep, coastAction, coastObjective, useCoast } from './island-jobs.mjs';
import { loadRadio, saveRadio } from './radio.mjs';

const { BLOCK, buildingsFor, places } = map;
const HOME = { x: 0, z: -8, heading: 0 };
const SAVE_VERSION = 1;
const WALK_RADIUS = 0.47;
const ATTENTION_SECONDS = 25;
const MAX_STARS = 5;
const PLANAR_TURN = Math.PI * 2;
const DELIVERY_ROUTE = ['delivery', 'market', 'harbor'];
const COURIER_ROUTE = ['harbor', 'market', 'lookout'];
const TRIAL_ROUTE = ['trial-east', 'trial-west', 'trial-finish'];
import { TRIAL_LIMIT, recordTrial, restoreTrial } from './nordring.mjs';
const PHOTO_ROUTE = ['photo-promenade', 'photo-canal', 'photo-hillside'];
const PLACE_BY_ID = new Map(places.map((place) => [place.id, place]));

function clamp(value, low, high) {
  return Math.min(high, Math.max(value, low));
}

function finite(value, fallback = 0) {
  return Number.isFinite(value) ? value : fallback;
}

function count(value) {
  return Math.max(0, Math.floor(finite(value)));
}

function headingAngle(value) {
  return (value % PLANAR_TURN + PLANAR_TURN) % PLANAR_TURN;
}

const trafficGrace=1.7;
function footFits(state, x, z, jumpY = 0, traffic = []) {
  if (state.onRoof) return rooftopFits(map.buildingFor(state.onRoof), x, z);
  if(hitsGuardrail(x,z,WALK_RADIUS,0))return false;
  if(touchesBridgeRail(x,z,WALK_RADIUS,jumpY))return false;
  return groundFits(state, x, z, WALK_RADIUS, jumpY, true) && vacantAt(state, x, z, WALK_RADIUS, traffic);
}
function safeFooting(state, origin, traffic = []) {
  if (footFits(state, origin.x, origin.z, 0, traffic)) return origin;
  for (const radius of [1.2, 2.45, 3.5, 4.5, 6.5, 9, 12, 16, 22]) for (let i = 0; i < 16; i++) {
    const angle = i * PLANAR_TURN / 16;
    const x = origin.x + Math.sin(angle) * radius, z = origin.z + Math.cos(angle) * radius;
    if (footFits(state, x, z, 0, traffic)) return { x, z, heading: origin.heading };
  }
  return null;
}
export function landFromInver(s,traffic=[]){
  const landing=safeFooting(s,helipad,traffic);
  if(!landing||!finishInver(s))return false;
  Object.assign(s,landing,{speed:0,aiming:false,scoped:false,bank:0,tilt:0,walk:0,
    jumpGround:null,vehicleClaim:null,emotion:null,lastTrafficHit:s.time,moment:null,saveDue:true});
  s.inverLandedAt=s.time;
  refreshCast(s);
  return true;
}
export function localStop(state) {
  if (state.ferry || state.crossing || state.swing) return null;
  if (state.onTrain || state.busRide || state.construction?.operating) return null;
  if (state.inCar || state.interior || state.seat || state.climb || state.swimming || state.onRoof ||
      state.jumpAge || state.aiming || state.vehicleClaim) return null;
  const stop = map.nearestStop(state);
  return stop && distance(state, stop) <= 3.35 ? stop : null;
}

export {busRestriction,taxiRestriction,taxiQuote};

export function rideTaxi(state, id, traffic = [], onward = null) {
  const fare = taxiQuote(state, id);
  if (!fare || state.money < fare.price || taxiRestriction(state)) return false;
  const door=map.buildingFor(id).door;
  const { x, z, normalX, normalZ } = door;
  const clear=(a,b)=>!map.isWater(a,b)&&!map.isRoad(a,b)&&footFits(state,a,b,0,traffic);
  // Stay on the public side of the doorway, even when a vehicle blocks it.
  for (const offset of [0, 0.8, -0.8, 1.6, -1.6]) {
    const px = x + normalX - normalZ * offset;
    const pz = z + normalZ + normalX * offset;
    if (!clear(px,pz)) continue;
    const landing={x:px,z:pz,heading:Math.atan2(-normalX,-normalZ)};
    // An unrelated front door can hide the player and offer a break-in.
    // Follow only the first continuous, public stretch towards the marker.
    if (!fare.voucher && onward && onward.id!==id && distance(door,onward)>4) {
      const dx=onward.x-px,dz=onward.z-pz,metres=Math.hypot(dx,dz);
      landing.heading=Math.atan2(dx,dz);
      if (dx*normalX+dz*normalZ>=0) {
        for (let step=.25;step<=Math.min(3.5,metres-3);step+=.25) {
          const a=px+step*dx/metres,b=pz+step*dz/metres;
          if (!clear(a,b)) break;
          landing.x=a;
          landing.z=b;
        }
      }
    }
    Object.assign(state, { ...landing, speed: 0,
      doorAnimation: null, disturbance: null });
    state.money -= fare.price;
    if(fare.voucher)state.film.usedRide=state.film.scene;
    state.clockOffset += fare.minutes / 60;
    updateClock(state);
    if (state.journal.waypoint?.id === id) state.journal.waypoint = null;
    cut(state,'taxi');
    return true;
  }
  return false;
}

export function rideBus(state, stopId, traffic = []) {
  const from = localStop(state), target = map.busStops.find(p => p.id === stopId);
  const trip = map.busTrip(from, target);
  if (!trip || busRestriction(state)) return false;
  // Keep a safe boarding area even if another vehicle was parked on the pad.
  // Never silently place the player on a lane or in the middle of a street.
  let landing;
  for (const radius of [0, 1.2, 2.3, 3.1]) {
    for (let i = 0; i < (radius ? 12 : 1); i++) {
      const x = target.x + Math.cos(i * Math.PI / 6) * radius;
      const z = target.z + Math.sin(i * Math.PI / 6) * radius;
      if (map.isRoad(x, z) || !footFits(state, x, z, 0, traffic)) continue;
      landing = { x, z };
      break;
    }
    if (landing) break;
  }
  if (!landing) return false;
  Object.assign(state, landing, { speed: 0, heading: target.heading, doorAnimation: null, disturbance: null });
  state.clockOffset += trip.minutes / 60;
  updateClock(state);
  if ([from.id, target.id].includes(state.journal.waypoint?.id)) state.journal.waypoint = null;
  return true;
}

function interiorFits(x, z, interior) {
  return Math.abs(x) <= interior.w / 2 - WALK_RADIUS && Math.abs(z) <= interior.d / 2 - WALK_RADIUS &&
    !interior.fixtures.some(item => boxHit(x, z, WALK_RADIUS, item));
}
function position(saved, fallback) {
  return {
    x: finite(saved?.x, fallback.x),
    z: finite(saved?.z, fallback.z),
    heading: headingAngle(finite(saved?.heading, fallback.heading)),
  };
}

function savedTarget(route, target) {
  return route.includes(target) ? target : null;
}

function syncInventory(state) {
  state.inventory.pizzas = Number(Boolean(state.pizzaTarget));
  state.inventory.parcels = Number(Boolean(state.courierTarget));
  state.inventory.camera = Number(state.cameraJob === 2);
  state.inventory.photos = state.photoJob === 1 ? state.photos.length : 0;
}

export function loadJournal(saved = {}) {
  const list = (v, max) => Array.isArray(v) ? v.slice(-max) : [];
  const text = (v, max) => typeof v === 'string' ? v.slice(0, max) : '';
  const point = p => p && Number.isFinite(p.x) && Number.isFinite(p.z) &&
    Math.max(Math.abs(p.x),Math.abs(p.z)) < (p.id==='custom'?SEA_LIMIT:WORLD_LIMIT) ?
    { id: text(p.id, 64), x: p.x, z: p.z, name: text(p.name, 90), label: text(p.label || p.name, 120) } : null;
  return {
    matches: Object.fromEntries(['toni', 'rosa', 'park-mira', 'park-kurt'].map(id => {
      const record = saved?.matches?.[id];
      const wins = Number.isSafeInteger(record?.wins) && record.wins > 0 ? Math.min(1e8, record.wins) : 0;
      const best = wins && Number.isSafeInteger(record?.best) ? clamp(record.best, 0, 99999) : 0;
      return [id, { wins, best }];
    })),
    waypoint: point(saved?.waypoint),
    saved: list(saved?.saved, 24).map(point).filter(Boolean),
    contacts: list(saved?.contacts, 64).filter(v => v?.name && typeof v.name === 'string')
      .map(c => ({ id: text(c.id, 72), name: text(c.name, 48), role: text(c.role, 48), place: point(c.place) })),
    history: list(saved?.history, 80).filter(v => typeof v?.text === 'string')
      .map(m => ({ text: text(m.text, 450), speaker: text(m.speaker, 48), when: text(m.when, 20),
        ...(typeof m.person === 'string' && m.person && { person: text(m.person, 72) }) })),
  };
}

export function createGameState(save) {
  const saved = save?.version === SAVE_VERSION ? save : {};
  const player = map.retiredDoor(saved.interior) ?? position(saved, HOME);
  const habitat = loadHabitat(saved);
  habitat.parkPass=saved.parkPass===true;
  habitat.samples=loadSamples(saved.samples);
  habitat.islands=loadIslands(saved.islands);
  habitat.construction = restoreConstruction(saved.construction);
  const fleet = restoreFleet(saved, habitat);
  const { parked } = fleet;
  const id = map.buildingFor(saved.interior)?.id || portals.find(p => p.id === saved.interior)?.id || metroStop(saved.interior)?.id;
  const legacyHome = !saved.unit && habitat.apartments.includes(id) && entranceUnit(id) === 'lobby';
  const unit = validUnit(id, legacyHome ? 'suite:1:1' : saved.unit);
  const interior = id ? roomFor({ ...habitat, interior:id, unit }) : null;
  const inCar = !interior && saved.inCar === true;
  const roof = !inCar && !interior && typeof saved.onRoof === 'string' && map.buildingFor(saved.onRoof);
  if (roof && rooftopFits(roof, player.x, player.z,saved.roofAccess===true)) habitat.onRoof = roof.id;
  const outside = { ...habitat, ...fleet };
  const safePlayer = interior ? (interiorFits(player.x, player.z, interior) ? player : { ...interior.spawn })
    : inCar ? player : safeFooting(outside,player) ?? safeFooting(outside,HOME) ?? HOME;
  const time = Math.max(0, finite(saved.time));
  const trialEnd = clamp(finite(saved.trialEnd), 0, time + TRIAL_LIMIT);
  const trialIndex = Number.isInteger(saved.trialIndex) && saved.trialIndex >= 0 &&
    saved.trialIndex < TRIAL_ROUTE.length && trialEnd > time ? saved.trialIndex : null;
  const state = {
    desk:loadDesk(saved.desk), lifestyle:loadLifestyle(saved.lifestyle), pocket:loadPocketScores(saved.pocket),
    reading:loadReading(saved.reading),
    highStreet:loadHighStreet(saved.highStreet),
    siteDamage:loadDamage(saved.siteDamage,time),
    ...habitat, ...fleet,
    worldName:worldName(saved.worldName),
    city:loadCity(saved.city,time),
    ...(inCar ? { x: parked.x, z: parked.z, heading: parked.heading } : safePlayer),
    inCar, interior: interior?.id || null, unit,
    jail:loadCustody(saved.jail,id === sites.jail && (unit === 'cell' || unit === 'tunnel')),
    arrest:null, knockedAt:null, riseAt:-Infinity, plunge:null, defeat:null,
    ...loadBelt(saved.quickSlots),
    preferredView: ['first','third'].includes(saved.preferredView)?saved.preferredView:null,
    neighbours: loadNeighbours(saved.neighbours), life: loadLife(saved.life), film: loadFilm(saved.film, time),
    extraPeople: [], extraVehicles: [], customCast: false, arcade:loadSideGames(saved.arcade),
    onTrain: !inCar && !interior && saved.onTrain === true, stopRequested:false,
    boardedAt: trainStops.find(p => p.id === saved.boardedAt)?.id,
    railOffset: Math.max(0, finite(saved.railOffset)) % trainPeriod,
    activities: createActivities(saved.activities),
    careers:loadCareers(saved.careers),
    variants:loadRotations(saved.variants),
    profession:restoreProfession(saved.profession,time,undefined,Array.isArray(saved.fleet)),atlas:loadAtlas(saved.atlas),
    walks:loadWalks(saved.walks),ferry:null,walkOrder:null,walkPhoto:null,walkGuest:null,
    operations:operationRecords(saved.operations),
    voyage:restoreVoyage(saved.voyage,time),crossing:null,swing:null,parkRound:null,
    gardens:restoreGardens(saved.gardens,time),
    hill:loadHill(saved.hill),downhill:null,
    journeys:restoreJourneys(saved.journeys),
    coast:loadCoast(saved.coast),
    pinewood:loadPinewood(saved.pinewood,time),
    radio:loadRadio(saved.radio),
    districtLife:loadDistrictLife(saved.districtLife),
    venues: createVenues(saved.venues), journal: loadJournal(saved.journal), pass: loadPass(saved.pass),
    vehicleClaim: null, fleeingDriver: null,
    police: createPatrol(),
    aiming: false, lastShot: -Infinity, shot: null, down: loadPatients(saved.patients,time),
    rating: 'friendly', lastInfo: -Infinity, vehicleDoorAt: -Infinity,
    jumpY: 0,
    jumpAge: 0,
    jumpHeld: false,
    lastTrafficHit: -Infinity,
    collectedCash: Array.isArray(saved.collectedCash) ? [...new Set(saved.collectedCash.filter(key =>
      typeof key === 'string' && key.length > 0 && key.length <= 40))].slice(0, 64) : [],
    speed: inCar ? clamp(finite(saved.speed), -7, types[parked.rideType].max * (1 + (parked.engine || 0) * .05)) : 0,
    time,
    money: count(saved.money),
    health: clamp(finite(saved.health, 100), 1, 100),
    stars: clamp(count(saved.stars), 0, MAX_STARS),
    pizzaTarget: savedTarget(DELIVERY_ROUTE, saved.pizzaTarget),
    courierTarget: savedTarget(COURIER_ROUTE, saved.courierTarget),
    deliveries: count(saved.deliveries),
    luLead: clamp(count(saved.luLead), 0, 2),
    courierRuns: count(saved.courierRuns),
    cameraJob: clamp(count(saved.cameraJob), 0, 3),
    photoJob: clamp(count(saved.photoJob), 0, 2),
    photos: PHOTO_ROUTE.filter(id => Array.isArray(saved.photos) && saved.photos.includes(id)),
    trialIndex,
    trialEnd: trialIndex === null ? 0 : trialEnd,
    trialBest: clamp(finite(saved.trialBest), 0, TRIAL_LIMIT),
    trialWins: count(saved.trialWins),
    workouts: count(saved.workouts),
    gymReadyAt: clamp(finite(saved.gymReadyAt), 0, time + 40),
    attentionFadesAt: clamp(finite(saved.attentionFadesAt), 0, time + 55),
    lastImpactAt: -Infinity,
    inventory: { pizzas: 0, parcels: 0, camera: 0, photos: 0 },
    events: [],
  };
  if (!state.voyage.foundCase && state.journal.waypoint?.id === 'licht-noa') state.journal.waypoint = null;
  state.swimming = !inCar && !interior && !state.onRoof && map.isWater(state.x, state.z);
  if(state.stars && Number.isFinite(saved.caseSince))state.police.caseSince=clamp(saved.caseSince,0,time);
  resumeCase(state,saved.caseStatus);
  if(state.jail)clearCase(state);
  else if(!state.interior)
    state.streetDuelCall=loadStreetDuelCall(saved.streetDuelCall,time);
  updateClock(state);
  resumeCampaign(state);
  restoreNordglas(state,saved.nordglas);
  // The slot's content mode is applied by the shell after restoring the save.
  if(saved.branches)state.branches=loadBranches(saved.branches);
  restoreFinales(state);
  if (Number.isFinite(saved.recovery) && saved.recovery > 0) {
    const reason=['Unfall','Sturz vom Dach','Verhungert','Verdurstet','Haibiss','Barrakudabiss','Schwertfisch'].includes(saved.recoveryCause)?saved.recoveryCause:'Verletzungen';
    state.defeat = { at: time - (15 - clamp(saved.recovery, .01, 15)), reason };
    state.health=0;
  } else if (saved.knocked === true && !state.inCar && !state.interior) state.knockedAt=time-.9;
  if (state.journeys.active) journeyStep(state,0);
  restoreTrial(state,saved);
  restoreTransit(state,saved);
  resumeFerry(state,saved.ferryPhase);
  resumeCrossing(state,saved.crossing);
  restoreMetro(state,saved.metro);
  if (state.onTrain) trainStep(state, () => false);
  // Ladder exits autosave immediately. Resume only the unspent clearance.
  if(!state.interior&&!state.inCar&&Number.isFinite(saved.drainAge)&&saved.drainAge>=0&&saved.drainAge<trafficGrace)
    state.lastTrafficHit=state.emergedAt=time-saved.drainAge;
  restoreEmergency(state,saved.emergency);
  restoreFires(state,saved);
  restoreParking(state,saved);
  if(saved.inRecoveryRoom===true&&state.unit==='clinic'&&!state.emergency)state.inRecoveryRoom=true;
  loadInjuries(state,saved);
  refreshCast(state);
  syncInventory(state);
  return state;
}

export function serializeGame(state) {
  if(state.arrest)return serializeGame(arrestSave(state));
  const { x, z, heading, parked, inCar, speed, time, money, health, stars, pizzaTarget,
    courierTarget, deliveries, luLead, courierRuns, workouts, gymReadyAt, attentionFadesAt,
    cameraJob, photoJob, photos, trialIndex, trialEnd, trialBest, trialWins, interior, collectedCash } = state;
  // A suspended climb resumes on the nearest safe landing, never inside geometry.
  const pose = state.riderSpill?.bail ? state.riderSpill.end : state.downhill?.course.start ?? state.crossing?.from ?? state.swing?.lastSafe ?? (state.ferry ? state.ferry.origin : state.climb ? (state.climb.up ? state.climb.foot : state.climb.roof)
    : state.jumpGround && !state.interior && !footFits(state, x, z) ? state.jumpGround : { x, z });
  return { version: SAVE_VERSION, x: pose.x, z: pose.z, heading, parked: { ...parked }, inCar, speed, time,
    desk:loadDesk(state.desk), lifestyle:loadLifestyle(state.lifestyle), pocket:loadPocketScores(state.pocket),
    reading:loadReading(state.reading),
    highStreet:loadHighStreet(state.highStreet),
    parkPass:state.parkPass===true,samples:loadSamples(state.samples),
    siteDamage:saveDamage(state),
    ...(state.nordglas?{nordglas:saveNordglas(state)}:{}),
    ...(state.branches?{branches:loadBranches(state.branches)}:{}),
    ...saveParking(state), ...saveFires(state), ...saveHabitat(state), ...saveFleet(state), activities: saveActivities(state), arcade:loadSideGames(state.arcade),
    construction: saveConstruction(state),
    city:loadCity(state.city,time),
    careers:loadCareers(state.careers),
    variants:loadRotations(state.variants),
    profession:restoreProfession(state.profession,time,state.rating),atlas:loadAtlas(state.atlas),
    ...(state.worldName?{worldName:worldName(state.worldName)}:{}),
    walks:loadWalks(state.walks),ferryPhase:state.ferry?.phase??null,
    operations:operationRecords(state.operations),
    voyage:restoreVoyage(state.voyage,time),crossing:crossingSave(state),
    ...(state.unit==='metro'?{metro:saveMetro(state)}:{}),
    gardens:restoreGardens(state.gardens,time),
    hill:loadHill(state.hill),
    ...(state.downhill?{speed:0}:{}),
    ...(state.swing?{onRoof:pose.roof||null}:{}),
    ...(state.onRoof&&!state.swing?{roofAccess:true}:{}),
    ...(state.plunge?{x:state.plunge.x,z:state.plunge.z}:{}),
    journeys:saveJourneys(state),
    coast:saveCoast(state),
    pinewood:savePinewood(state),
    islands:saveIslands(state),
    radio:saveRadio(state),
    districtLife:saveDistrictLife(state),
    patients:savePatients(state),
    ...(state.inRecoveryRoom&&state.unit==='clinic'?{inRecoveryRoom:true}:{}),
    ...(state.emergency?{emergency:saveEmergency(state)}:{}),
    ...(time-state.emergedAt<trafficGrace?{drainAge:time-state.emergedAt}:{}),
    ...saveInjuries(state),
    jail:loadCustody(state.jail,state.interior===sites.jail && (state.unit==='cell' || state.unit==='tunnel')),
    recovery:state.defeat ? Math.max(.01,15-(state.time-state.defeat.at)) : 0, knocked:state.knockedAt!=null,
    ...(state.defeat?{recoveryCause:state.defeat.reason}:{}),
    caseSince:state.stars && Number.isFinite(state.police.caseSince)?state.police.caseSince:null,
    caseStatus:caseSnapshot(state),
    streetDuelCall:saveStreetDuelCall(state),
    venues: createVenues(state.venues), journal: loadJournal(state.journal), pass: loadPass(state.pass),
    ...saveBelt(state),
    ...(state.preferredView?{preferredView:state.preferredView}:{}),
    unit: state.unit || '', film: loadFilm(state.film, time), life: loadLife(state.life), neighbours:saveNeighbours(state),
    onTrain: !!state.onTrain, boardedAt:state.boardedAt || null, railOffset: state.railOffset,...saveTransit(state),
    money, health, stars, pizzaTarget, courierTarget, deliveries, luLead, courierRuns, workouts,
    gymReadyAt, attentionFadesAt, cameraJob, photoJob, photos: [...photos], trialIndex, trialEnd, trialBest, trialWins,
    showGhost:state.showGhost, trialGhost:state.trialGhost?.map(p=>p.slice()) ?? null,
    trialRun:trialIndex===null ? null : state.trialRun?.map(p=>p.slice()) ?? null,
    interior, collectedCash: [...collectedCash] };
}

export const saveFileLimit = 512 * 1024;
const saveFormat = 'dead-end-delivery/save';

export function packSave(state) {
  const route = state.rating === 'brutal' ? 'clinic' : 'pizza';
  return JSON.stringify({ format: saveFormat, route, date: new Date().toISOString(), data: serializeGame(state) });
}

// Browser-produced save files use the same decoder as the local save slot.
// Never replace a running game with defaults when a file has the wrong format.
export function unpackSave(source, expectedRating) {
  if (typeof source !== 'string' || source.length > saveFileLimit) return null;
  try {
    const file = JSON.parse(source);
    const data = file?.data;
    if (file?.format !== saveFormat || data?.version !== SAVE_VERSION ||
        !Number.isFinite(data.x) || !Number.isFinite(data.z) || !Number.isFinite(data.money) ||
        !Number.isFinite(data.time) || !Number.isFinite(data.parked?.x) || !Number.isFinite(data.parked?.z) ||
        !Array.isArray(data.fleet) || !Array.isArray(data.garage) || typeof data.inCar !== 'boolean' ||
        !data.activities || typeof data.activities !== 'object' || !data.journal || typeof data.journal !== 'object') return null;
    const restored = createGameState(data);
    // Old exports lack a rating. Keep the historic night route ID for imports.
    const inferred = restored.film.chosen === 'care' || !['free', 'shift'].includes(restored.film.scene)
      ? 'clinic' : restored.film.scene === 'shift' ? 'pizza' : null;
    const route = file.route ?? inferred;
    if (route && !['clinic','pizza'].includes(route)) return null;
    // Identifying the route validates a save. Effects require an explicit mode.
    if (expectedRating) {
      const selected = expectedRating === 'brutal' ? 'clinic' : 'pizza';
      if ((route && route !== selected) || (inferred && inferred !== selected)) return null;
      restored.rating = expectedRating;
      restored.profession=restoreProfession(restored.profession,restored.time,expectedRating);
      if(expectedRating!=='brutal')restored.stars=Math.min(restored.stars,3);
    }
    return restored;
  } catch { return null; }
}

function announce(state, text, speaker, type = 'subtitle') {
  if (state.events.length >= 12) state.events.shift();
  state.events.push({ type, speaker, text });
}

export function drainEvents(state) {
  return state.events.splice(0);
}

function eligibleForTrial(state) {
  return state.inCar && !isAir(state.rideType) && !isVessel(state.rideType) && !state.altitude;
}

function updateTrial(state) {
  if (state.trialIndex === null) return;
  if (state.time >= state.trialEnd) {
    state.trialRun=null;
    state.trialIndex = null;
    state.trialEnd = 0;
    announce(state, 'Die Zeit ist um. Bei Remy kannst du eine neue Runde starten.', 'Remy', 'notification');
    return;
  }
  if (!eligibleForTrial(state)) { state.trialRun=null; return; }
  recordTrial(state);
  const checkpoint = PLACE_BY_ID.get(TRIAL_ROUTE[state.trialIndex]);
  if (Math.hypot(state.x - checkpoint.x, state.z - checkpoint.z) > 9) return;
  state.trialIndex += 1;
  if (state.trialIndex < TRIAL_ROUTE.length) {
    announce(state, 'Kontrollpunkt ' + state.trialIndex + ' von ' + TRIAL_ROUTE.length, 'Remy', 'notification');
    return;
  }
  const seconds = TRIAL_LIMIT - (state.trialEnd - state.time);
  if (!state.trialBest || seconds<state.trialBest) {
    recordTrial(state,true);
    state.trialBest=seconds;
    state.trialGhost=state.trialRun?.length>=2 ? state.trialRun : null;
  }
  state.trialRun=null;
  state.money += state.trialWins ? 24 : 52;
  state.trialWins += 1;
  cut(state,'checkpoint',null,{vehicle:state.parked});
  state.trialIndex = null;
  state.trialEnd = 0;
  announce(state, 'Ziel erreicht in ' + seconds.toFixed(1) + ' Sekunden.', 'Remy');
}

function registerImpact(state, speed, traffic) {
  if (speed < 9 || state.time - state.lastImpactAt < 0.85) return;
  state.lastImpactAt = state.time;
  state.health = Math.max(state.parked.burnUntil?1:0, state.health - Math.round(speed * 0.9));
  injureHero(state,speed>=15?'arm':'bruise',speed>=15?25:12);
  // A solo crash requiring a medical transfer should not create a delayed
  // pursuit at the hospital door. Existing cases stay open and any injured
  // bystander is still reported independently by updatePatrol.
  const soloRescue=!state.stars && state.collision?.kind==='wall' && needRescue(state);
  if(!soloRescue)raiseAlarm(state,Math.min(3,state.stars+1),ATTENTION_SECONDS);
  announce(state, soloRescue?'Harter Aufprall. Rettung unterwegs.':'Harter Aufprall. Abstand halten, bis die Aufmerksamkeit nachlässt.', 'Funk', 'notification');
  if (state.health > 0) {
    if(!state.altitude && !spillRider(state,speed,traffic))
      cut(state,state.parked.damage>=100?'wreck':'collision',null,{vehicle:state.parked});
    return;
  }
  if (state.rating==='brutal') { state.speed=0; return; }

  const recovered = starter();
  const van = [state.parked, ...state.fleet, ...state.garage].find(v => (v.vehicleId ?? 'starter') === 'starter');
  recovered.paint = van?.paint ?? null;
  const depot = depots.find(v => v.vehicleId === state.parked.vehicleId);
  state.fleet = state.fleet.filter(v => v.vehicleId !== 'starter');
  state.garage = state.garage.filter(v => v.vehicleId !== 'starter');
  if (depot && !state.fleet.some(v => v.vehicleId === depot.vehicleId)) {
    const bay = findParkingSpace(state, state.parked, traffic, depot);
    state.fleet.push({ ...state.parked, ...(bay ?? {}), damage: 0 });
  }
  const withVan = { ...state, parked: recovered, altitude: 0, vehicleId: null };
  Object.assign(recovered, findParkingSpace(withVan, recovered, traffic, { x: 4.85, z: 12.2, heading: 0 }) ?? {});
  Object.assign(state, { parked: recovered, rideType: 'van', vehicleId: null, towId: null, inCar: false, speed: 0,
    health: 100, stars: 0, altitude: 0, bank: 0, tilt: 0, swimming: false, seat: null, aiming: false });
  dressWounds(state);
  const nearVan = { x: recovered.x + 3.35, z: recovered.z, heading: 0.25 };
  Object.assign(state, safeFooting(state, nearVan, traffic) ?? safeFooting(state, HOME, traffic) ?? HOME);
  announce(state, 'Der Lieferwagen steht wieder vor dem Laden. Deine Aufträge sind noch offen.', 'Sofia');
}

// When a resident reaches a doorway first, allow an overlapping player to
// separate in either direction. Never fence in a reloaded player.
export function refreshCast(state) {
  if(state.arrest)return;
  const clinic=emergencyCast(state);
  if(clinic){
    state.extraPeople=clinic;
    state.extraVehicles=[];
    state.customCast=true;
    return;
  }
  const roomCast=warehouseCast(state);
  if(roomCast) {
    state.extraPeople=roomCast;
    state.extraVehicles=[];
    return;
  }
  state.extraPeople = specialActors(state);
  if (state.jail) state.extraPeople = cellActors(state);
  else {
    const crew = careerActors(state);
    if (crew.length) state.extraPeople = state.extraPeople.concat(crew);
    if(state.profession?.active)state.extraPeople.push(...professionActors(state));
    const contact=crewChief(state);
    if(contact)state.extraPeople.push(contact);
    state.extraPeople.push(...streetHosts(state));
    if(state.walks?.active)state.extraPeople.push(...guides(state));
  }
  if(state.unit==='tunnel')state.extraPeople.push(...drainResidents(state));
  if (state.responders?.length) state.extraPeople = state.extraPeople.concat(state.responders);
  state.extraVehicles = state.responseVehicles || [];
  const tow=state.towCrew || state.departingTow;
  if (tow && !state.interior) state.extraVehicles = state.extraVehicles.concat(tow.truck);
}

function clearPeople(state, people, x, z) {
  if (state.onRoof) return true;
  for (const a of people) {
    if (!a.visible || a.pose === 'fly' || a.pose === 'patient' || state.down[a.id]?.transported || a.kind === 'fish' || a.kind === 'duck' ||
        (a.interior ?? null) !== state.interior || Math.abs(x - a.x) > 1 || Math.abs(z - a.z) > 1) continue;
    const radius = passingDistance(a);
    const separation = (x - a.x) ** 2 + (z - a.z) ** 2;
    if (separation < radius ** 2 && separation < (state.x - a.x) ** 2 + (state.z - a.z) ** 2) {
      if (!a.storyActor && a.pose !== 'down') bumpPerson(state,a);
      return false;
    }
  }
  return true;
}

// Both axial moves can fail on a rounded corner even when most
// of the stride runs along its tangent. Remove only the inward component.
// The caller rechecks people, parked cars and solid geometry at the result.
function grazeCorner(state, x, z, room) {
  if(room)return slideAlongBox(state,x,z,room.fixtures);
  const reach=groundReach(x,z,WALK_RADIUS);
  const endX=Math.floor((x+reach)/map.BLOCK), endZ=Math.floor((z+reach)/map.BLOCK);
  for(let cx=Math.floor((x-reach)/map.BLOCK);cx<=endX;cx++) {
    for(let cz=Math.floor((z-reach)/map.BLOCK);cz<=endZ;cz++) {
      const slide=slideAlongBox(state,x,z,map.buildingsFor(cx,cz));
      if(slide)return slide;
    }
  }
  return null;
}

function slideAlongBox(state,x,z,boxes) {
  const vx=x-state.x, vz=z-state.z;
  for(const b of boxes) {
    if(!boxHit(x,z,WALK_RADIUS,b))continue;
    const dx=state.x-b.x, dz=state.z-b.z;
    const ax=Math.abs(dx)-b.w/2, az=Math.abs(dz)-b.d/2;
    if(ax<=0 || az<=0)continue;
    const nx=Math.sign(dx)*ax, nz=Math.sign(dz)*az;
    const squared=nx*nx+nz*nz;
    if(squared<WALK_RADIUS*WALK_RADIUS)continue;
    const inward=(vx*nx+vz*nz)/squared;
    if(inward>=0)continue;
    const tx=vx-inward*nx, tz=vz-inward*nz;
    // Keep a direct impact at rest, including tiny analogue stick offsets.
    if(tx*tx+tz*tz < .25*(vx*vx+vz*vz))continue;
    return {x:state.x+tx, z:state.z+tz};
  }
  return null;
}


function moveOnFoot(state, turn, stride, strafe, sprint, dt, traffic, people) {
  if(state.carrying || legInjury(state)){
    const difficulty=state.carrying?.49:.67;
    sprint=false;
    stride*=difficulty;
    strafe*=difficulty;
  }
  state.heading = headingAngle(state.heading - turn * 3.1 * dt);
  const runningSpeed = state.dizzy ? 3.3 : (7.1 + Math.min(state.workouts, 8) * 0.32) * (1+parkourBoost(state));
  const walkSpeed = stride < 0 ? 2.8 : 4.4;
  const soft=(stride||strafe)&&!state.interior&&!state.swimming&&!state.onRoof&&!state.jumpAge&&map.parkSurface(state.x,state.z)==='grass';
  const pace=(soft?(sprint?.76:.83):1)*(1-.96*stumbleMix(state));
  const swimSprint=state.dive?.bed>3?5.35:3.9;
  const forward = pace * stride * (state.swimming ? sprint ? swimSprint : 2.6 : sprint && stride > 0 ? runningSpeed : walkSpeed);
  const lateral = pace * strafe * (state.swimming ? 2.2 : 3.8);
  state.speed = lateral ? Math.hypot(forward, lateral) * (stride < 0 ? -1 : 1) : forward;
  if (!state.speed) return;

  const sin = Math.sin(state.heading), cos = Math.cos(state.heading);
  const run=parkourVelocity(state,forward);
  const x = state.x + (run?.x ?? (sin * forward - cos * lateral)) * dt;
  const z = state.z + (run?.z ?? (cos * forward + sin * lateral)) * dt;
  if(run)state.speed=Math.hypot(run.x,run.z);
  if (state.onRoof && state.jumpAge && !state.plunge) {
    const b=map.buildingFor(state.onRoof);
    const dx=x-b.x,dz=z-b.z;
    if (Math.abs(dx) >= b.w/2-.59 || Math.abs(dz) >= b.d/2-.59) {
      const edgeX=Math.abs(dx)-b.w/2 > Math.abs(dz)-b.d/2;
      const dest={x:edgeX?b.x+Math.sign(dx)*(b.w/2+1.2):x,z:edgeX?z:b.z+Math.sign(dz)*(b.d/2+1.2),heading:state.heading};
      const landing=safeFooting({...state,onRoof:null},dest,traffic);
      if (landing && Math.hypot(landing.x-x,landing.z-z)<5) {
        state.plunge={at:state.time,x:state.x,z:state.z,landing,height:b.h+state.jumpY,
          pack:!!roofLanding(b),yaw:edgeX?Math.sign(dx)*Math.PI/2:dz<0?Math.PI:0};
        state.jumpY=state.jumpAge=0;
        state.aiming=false;
        state.speed=0;
        return;
      }
    }
  }
  const room = roomFor(state);
  const fits = (nextX, nextZ) => routeAllows(state,nextX,nextZ) && (!state.metro?.ride || state.unit!=='metro' || nextZ>=6.22) &&
    (!room||!bankApproachBlocked(state,nextX,nextZ))&&clearPeople(state, people, nextX, nextZ) &&
    (room ? interiorFits(nextX, nextZ, room) : footFits(state, nextX, nextZ, state.jumpY, traffic));
  if(!routeAllows(state,x,z))routeHint(state);
  if (fits(x, z)) {
    Object.assign(state, { x, z });
  } else if (Math.abs(x - state.x) > 0.0001 && fits(x, state.z)) {
    state.speed = Math.sign(state.speed) * Math.abs(x - state.x) / dt;
    state.x = x;
  } else if (Math.abs(z - state.z) > 0.0001 && fits(state.x, z)) {
    state.speed = Math.sign(state.speed) * Math.abs(z - state.z) / dt;
    state.z = z;
  } else {
    const slide = !state.onRoof && !state.swimming && !state.jumpAge && grazeCorner(state, x, z, room);
    if (slide && fits(slide.x, slide.z)) {
      state.speed = Math.sign(state.speed) * Math.hypot(slide.x-state.x, slide.z-state.z) / dt;
      state.x = slide.x;
      state.z = slide.z;
    } else state.speed = 0;
  }
}

function updateJump(state, dt, traffic) {
  if (!state.jumpAge) return;
  // Saves keep the takeoff point. Live landings use the last clear patch.
  const clear=!state.interior && state.jumpGround && footFits(state, state.x, state.z, 0, traffic);
  if (clear) {
    state.jumpGround.lastClear.x = state.x;
    state.jumpGround.lastClear.z = state.z;
  } else if(state.jumpGround?.run)state.jumpGround.run.vault=true;
  state.jumpAge += dt;
  if (state.jumpAge < 0.8) {
    const t = state.jumpAge / 0.8;
    state.jumpY = 4 * (1.28 + .035 * Math.min(6, state.life.rhythm)) * t * (1 - t) + parkourLift(state);
    return;
  }
  state.jumpY = state.jumpAge = 0;
  state.landedAt = state.time;
  landedParkour(state,clear);
  if (!state.interior && state.jumpGround && !footFits(state, state.x, state.z, 0, traffic)) {
    const landing = safeFooting(state, { ...state.jumpGround.lastClear, heading: state.heading }, traffic);
    if (landing) Object.assign(state, landing, { speed: 0 });
  }
  state.jumpGround = null;
  boardLanding(state);
}

const views = {'grat-birken':'birch','grat-laerchen':'larch','grat-adler':'eagle',
  'grat-schnee':'snow','grat-eis':'ice',himmelsgrat:'summit'};

// A pause with both feet on the ground is the invitation. Crossing at speed
// never steals the camera. Cable passengers already had their arrival shot.
function scenicPause(s) {
  if(s.z<600||s.x> -490||s.x< -950||s.z>950){
    if(s.scenicStop)s.scenicStop=null;
    return;
  }
  const spot=alpineSites.find(p=>views[p.id]&&Math.abs(p.x-s.x)<12&&distance(p,s)<(p.id==='himmelsgrat'?11:8));
  if(!spot){s.scenicStop=null;s.scenicRest=null;return;}
  if(s.scenicStop===spot.id)return;
  if(s.inCar||s.interior||s.aiming||s.jumpAge||s.climb||s.stars||s.plunge||s.onRoof||s.downhill||
    s.talkTarget||s.handsetOpen||s.swing||Math.abs(s.speed)>.14||s.scenicRest==null){
    s.scenicRest=s.time;
    return;
  }
  if(s.time-s.scenicRest<.36)return;
  s.scenicStop=spot.id;
  const heading=Math.atan2(-620-s.x,345-s.z);
  cut(s,views[spot.id],null,{heading});
}

function trafficImpact(state, environment) {
  if (state.interior || state.onRoof || state.climb || state.altitude > 2 || state.time - state.lastTrafficHit < trafficGrace) return;
  const hit = environment.find(car => car.kind === 'car' && car.visible && car.id !== state.vehicleId &&
    Math.abs(car.speed || 0) > 2 && (state.inCar
      ? touchesVehicle(state.rideType, state.x, state.z, state.heading, car)
      : bodyDistance(state.x, state.z, car) < WALK_RADIUS + (types[car.rideType] ?? types.car).radius));
  if (!hit) return;
  state.lastTrafficHit = state.time;
  const injury = state.inCar ? 11 : 24 - Math.min(6, state.life.strength);
  state.health = Math.max(state.rating==='brutal'?0:1, state.health - injury);
  injureHero(state,state.inCar?'arm':'leg',state.inCar?16:23);
  state.emotion = { name: 'surprised', since: state.time };
  state.disturbance = { x: state.x, z: state.z, kind: 'crash', at: state.time };
  if (state.inCar) {
    const closing=Math.hypot((hit.speed||0)*Math.sin(hit.heading||0)-state.speed*Math.sin(state.heading),
      (hit.speed||0)*Math.cos(hit.heading||0)-state.speed*Math.cos(state.heading));
    state.speed *= -0.16;
    strikeTraffic(state, hit);
    if(state.parked.burnUntil)state.health=Math.max(state.health,1);
    if(state.health && !spillRider(state,closing,environment))
      cut(state,state.parked.damage>=100?'wreck':'collision',null,{vehicle:state.parked});
  } else {
    state.knockedAt=state.time;
    state.jumpY=state.jumpAge=state.speed=0;
    state.seat=null;
    state.aiming=state.scoped=false;
    const sign = Math.sign((state.x - hit.x) * Math.cos(hit.heading) - (state.z - hit.z) * Math.sin(hit.heading)) || 1;
    for (const side of [sign, -sign]) {
      const x = hit.x + Math.cos(hit.heading) * side * 1.86, z = hit.z - Math.sin(hit.heading) * side * 1.86;
      if (footFits(state, x, z, 0, environment)) { Object.assign(state, { x, z }); break; }
    }
    if(state.health)cut(state,'road-hit',hit);
  }
  hit.speed = 0;
  announce(state, state.inCar ? 'Zusammenstoss mit einem Auto.' : 'Ein Auto hat dich erwischt.', 'Verkehr', 'notification');
  return hit;
}

function beginDefeat(s,traffic,reason,impact) {
  if(s.defeat)return;
  releasePatient(s,traffic);
  s.emergency=null;
  if(s.inCar) {
    s.inCar=false;
    const side=safeFooting(s,{x:s.x+Math.cos(s.heading)*2.65,z:s.z-Math.sin(s.heading)*2.65,heading:s.heading},traffic);
    if(side)Object.assign(s,side);
  }
  Object.assign(s,{health:0,defeat:{at:s.time,reason},jumpAge:0,jumpY:0,speed:0,seat:null,climb:null,
    aiming:false,scoped:false,talkTarget:null,knockedAt:null,plunge:null,altitude:0,vehicleClaim:null,handsetOpen:false,
    wheelUntil:0,stars:0,police:createPatrol(),detained:false,saveDue:true,skateSession:null,parkRound:null});
  s.film.keypad=s.film.talking=false;
  s.events.length=0;
  if(reason==='Unfall')cycle(s,'impact',['fatal-crash','fatal-skid'],impact);
  else if(reason==='Sturz vom Dach')cycle(s,'ledge',['fatal-fall','fatal-ledge']);
  else if(reason==='Verhungert')cycle(s,'hunger',['hunger-fall','stagger']);
  else if(reason==='Verdurstet')cycle(s,'thirst',['dehydrated','dry-palm']);
  else cycle(s,'defeat',['fatal-hit','fatal-knees']);
}

function recover(s,traffic) {
  loseBag(s);
  const wasOpening=lockedInScene(s);
  if(holdingDoor(s)){
    Object.assign(s.film,{scene:'shelter',since:s.time,raid:null,hideBy:s.time+300,traced:false});
  }
  dressWounds(s);
  Object.assign(s,{defeat:null,interior:null,unit:'',onRoof:null,swimming:false,onTrain:false,health:100,stars:0,
    money:0,police:createPatrol(),jail:null,jumpGround:null,lastTrafficHit:s.time,attentionFadesAt:0,
    pizzaTarget:null,courierTarget:null,cameraJob:0,photoJob:0,photos:[],trialIndex:null,saveDue:true});
  Object.assign(s.life,{meal:0,water:0,kit:0,grenade:0,flare:0,pulse:0,file:0,ammo:0,magazine:null,fogRounds:0,pulseRounds:0,pistol:0,sniper:0,compact:0,mg:0,item:'none',
    food:82,drink:85,deprived:0,glasses:false});
  s.dizzy=false;
  s.atlas.parcel=null;
  s.walks.active=s.walkGuest=s.ferry=s.swing=s.crossing=s.voyage.active=null;
  delete s.metro;
  delete s.fin;
  s.voyage.slalom.selected='';
  s.gardens.stock.fill(0);
  s.downhill=null;
  s.journal.waypoint=null;
  syncInventory(s);
  const home=streetExit(sites.clinic);
  Object.assign(s,safeFooting(s,{...home,heading:Math.atan2(home.normalX,home.normalZ)},traffic)??HOME);
  if(wasOpening&&s.film.scene==='approach'){
    s.life.pistol=1;s.life.ammo=12;s.money=7;s.life.training=true;
    placeInside(s,map.HOME_ID,'suite:1:1');
  } else if(wasOpening) {
    s.film=loadFilm({scene:'bag',since:s.time,reels:s.film.reels},s.time);
    resumeCampaign(s);
  }
  updateClock(s);
  refreshCast(s);
  if(!wasOpening)cut(s,'revived');
  announce(s,'Wieder bei Bewusstsein. Dein Bargeld und der Rucksack sind weg.','Spital Westkai');
}

function deploy(s){
  const f=s.plunge;
  if(!f?.pack||f.open)return;
  f.open=true;
  f.y=terrainHeight(s.x,s.z)+Math.max(0,f.height-8.15*(s.time-f.at)**2);
  f.began=s.time;
  s.heading=f.yaw;
  announce(s,'Links und rechts lenken · vorwärts beschleunigen','','notification');
}

function glide(s,f,dt,traffic,turn,stride){
  const age=s.time-f.at;
  const mix=Math.min(1,(s.time-f.began)*2.8);
  f.y-=dt*(6.4+stride*1.8+(1-mix)*Math.min(18,age*16));
  f.yaw=headingAngle(f.yaw-turn*dt*2.28);
  s.heading=f.yaw;
  if(age<.37){
    s.x=f.x+(f.landing.x-f.x)*age/.37;
    s.z=f.z+(f.landing.z-f.z)*age/.37;
  }else{
    if(age-dt<.37){s.x=f.landing.x;s.z=f.landing.z;}
    const speed=(8+4.2*stride)*mix;
    const nextX=s.x+Math.sin(f.yaw)*speed*dt;
    const nextZ=s.z+Math.cos(f.yaw)*speed*dt;
    // Glide above shorter blocks. Leave enough space to clear the last ledge.
    const clear=(x,z)=>{
      const clearance=Math.max(0,f.y-terrainHeight(x,z)-1.25);
      return groundFits(s,x,z,.47,clearance,true)&&!hitsGuardrail(x,z,.47,clearance)&&!touchesBridgeRail(x,z,.47,clearance);
    };
    if(clear(nextX,s.z))s.x=nextX;
    if(clear(s.x,nextZ))s.z=nextZ;
    if(!clear(s.x,s.z)&&f.y>2){
      const cx=Math.floor(s.x/map.BLOCK),cz=Math.floor(s.z/map.BLOCK);
      for(let u=cx-1;u<=cx+1;u++)for(let v=cz-1;v<=cz+1;v++){
        const b=map.buildingsFor(u,v).find(b=>boxHit(s.x,s.z,.47,b)&&b.h+.28<=f.y+2&&b.h+3.5>=f.y);
        if(!b||s.siteDamage?.closed[b.id])continue;
        if(roofLanding(b)&&rooftopFits(b,s.x,s.z)){
          Object.assign(s,{onRoof:b.id,plunge:null,landedAt:s.time,jumpGround:null,saveDue:true});
          announce(s,'Dachlandung · '+b.name,'','notification');
          return;
        }
        // A pitched roof or mechanical penthouse sheds the wing to its nearest edge.
        const dx=s.x-b.x,dz=s.z-b.z;
        f.y=Math.max(f.y,b.h+2.45);
        if(b.w/2-Math.abs(dx)<b.d/2-Math.abs(dz))s.x+=Math.sign(dx||1)*dt*6;
        else s.z+=Math.sign(dz||1)*dt*6;
      }
    }
  }
  if(f.y>terrainHeight(s.x,s.z)+.13)return;
  const spot=safeFooting({...s,onRoof:null},s,traffic);
  s.onRoof=null;
  s.plunge=null;
  s.landedAt=s.lastTrafficHit=s.time;
  s.x=spot?.x??f.landing.x;
  s.z=spot?.z??f.landing.z;
  s.swimming=map.isWater(s.x,s.z);
  s.jumpGround=null;
  if(mix<.42){s.health=Math.max(1,s.health-26);s.knockedAt=s.time;injureHero(s,'leg',15);}
  announce(s,mix<.42?'Zu spät geöffnet · harte Landung':'Sicher gelandet','','notification');
  s.saveDue=true;
}

function stepInjury(s,dt,traffic,turn,stride,jump) {
  if(!s.defeat && s.health<=0)beginDefeat(s,traffic,'Verletzungen');
  if(!s.defeat && !s.plunge && s.knockedAt==null && s.time-s.riseAt>=.65)return false;
  s.time+=dt;
  if(s.riderSpill?.bail&&!s.defeat&&!s.plunge)advanceBail(s);
  if(s.defeat) {
    if(s.time-s.defeat.at>=15)recover(s,traffic);
  } else if(s.plunge) {
    const f=s.plunge, age=s.time-f.at;
    if(!jump)f.released=true;
    if(jump&&f.released)deploy(s);
    if(f.open){glide(s,f,dt,traffic,turn,stride);return true;}
    const progress=Math.min(1,age/.37);
    s.x=f.x+(f.landing.x-f.x)*progress;
    s.z=f.z+(f.landing.z-f.z)*progress;
    if(f.height-8.15*age*age<=0) {
      Object.assign(s,f.landing,{onRoof:null,plunge:null,landedAt:s.time,lastTrafficHit:s.time});
      s.health=Math.max(0,s.health-Math.ceil(Math.max(0,f.height-3)*12));
      if(f.height>4)injureHero(s,'leg',Math.ceil(f.height*4));
      if(!s.health)beginDefeat(s,traffic,'Sturz vom Dach');
      else s.knockedAt=s.time;
    }
  }
  return true;
}

export function updateGame(state, input = {}, dtSeconds = 0, environment = [], people = []) {
  if(state.streetDuelCall?.detain || state.police.surrender?.defeated)input={};
  const keyTurn = Number(Boolean(input.right)) - Number(Boolean(input.left));
  const keyStride = Number(Boolean(input.forward)) - Number(Boolean(input.backward));
  let turn = clamp(finite(input.moveX) || keyTurn, -1, 1);
  let stride = clamp(finite(input.moveY) || keyStride, -1, 1);
  let strafe = state.inCar ? 0 : clamp(finite(input.strafe), -1, 1);
  // Pedestrians have a velocity vector. In a car the throttle and steering
  // wheel are independent, so steering on a keyboard must not engage a brake.
  const scale = state.inCar ? 1 : Math.max(1, Math.hypot(strafe || turn, stride));
  if (!strafe) turn /= scale;
  strafe /= scale;
  stride /= scale;

  const real = clamp(finite(dtSeconds), 0, 0.15);
  if (!real) return state;
  const duration = cityStepTime(state,input,real);
  if(state.railIncident)stepRailIncident(state,duration);
  if (state.bookAt !== undefined && bookAction(state, roomFor(state))?.id !== 'relic:case') delete state.bookAt;
  if(state.arrest){updateArrest(state,duration);return state;}
  if(state.detained){state.wheelUntil=0;beginArrest(state);return state;}
  if(state.health>0&&state.emergency){
    stepRescue(state,duration,environment,turn,stride);
    updateClock(state);
    refreshCast(state);
    return state;
  }
  if(state.riderHit){
    const hit=state.riderHit;
    state.riderHit=null;
    if(state.inCar && hit.vehicle===state.parked && state.time-state.lastTrafficHit>trafficGrace) {
      state.health=Math.max(state.rating==='brutal'?0:1,state.health-11);
      injureHero(state,'leg',20);
      spillRider(state,hit.speed,environment);
    }
  }
  if(state.liftTrip){
    advanceLift(state,duration);
    if(!state.liftTrip){
      refreshCast(state);
      state.saveDue=true;
      if(state.onRoof)announce(state,'Fallschirm angelegt · Über die Kante springen, dann Schirm öffnen.','','notification');
    }
    return state;
  }
  if(stepInjury(state,duration,environment,turn||strafe,stride,input.jump))return state;
  const depleted=stepNeeds(state, duration);
  if(depleted){beginDefeat(state,environment,depleted);return state;}
  waterInRain(state);
  if(state.railDeck&&!state.defeat){
    state.time+=duration;
    trainJump(state,input,duration);
    stationStep(state,input,duration);
    updateClock(state);
    return state;
  }
  if(state.unit==='metro'&&state.metro&&!state.defeat){
    trainJump(state,input,duration);
    const steps=Math.ceil(duration/.035);
    for(let i=0;i<steps;i++){
      const dt=duration/steps;
      state.time+=dt;
      moveOnFoot(state,turn,stride,strafe,input.sprint,dt,environment,[]);
      stepMetro(state,dt);
    }
    updateClock(state);
    return state;
  }
  if(state.downhill){
    state.time+=duration;
    stepDownhill(state,duration,{turn,stride,strafe,brake:input.brake},environment);
    updateClock(state);
    return state;
  }
  advanceStreet(state);
  if(input.cable && !state.holdingCable)hookLine(state,input.cableHeading??state.heading);
  state.holdingCable=!!input.cable;
  if (state.crossing || state.swing) {
    state.time+=duration;
    if(state.crossing)stepCrossing(state,duration,environment);
    else stepTether(state,duration,{turn,stride,strafe,brake:input.brake,cable:input.cable},environment);
    stepVoyage(state);
    updateClock(state);
    stepStory(state);
    return state;
  }
  if (state.ferry) {
    state.time+=duration;
    sail(state,duration);
    updateClock(state);
    stepStory(state);
    return state;
  }
  visitWalks(state);
  if(state.wheelUntil>state.time && !state.interior && !state.stars && !state.inCar) {
    if(state.wheelFast && !state.parkRide)state.wheelUntil-=duration*2;
    stepRide(state,duration);
    state.time+=duration;
    state.speed=0;
    updateClock(state);
    stepStory(state);
    return state;
  }
  if (state.busRide) {
    state.time+=duration;
    stepBus(state,duration,environment,people);
    updateClock(state);
    stepStory(state);
    updateActivities(state,duration);
    return state;
  }
  if (state.onTrain) {
    state.time += duration;
    trainStep(state, (x,z) => footFits(state,x,z,0,environment) && !map.isWater(x,z),input,duration);
    updateClock(state);
    stepStory(state);
    coastStep(state,duration);
    updateActivities(state,duration);
    return state;
  }
  const operating = state.construction?.operating;
  const previousX=state.x, previousZ=state.z;
  const steps = Math.ceil(duration * 60);
  const dt = duration / steps;
  if (state.seat && (stride || turn || strafe || input.jump)) state.seat = null;
  if (input.jump && !state.carrying && !state.jail?.transition && !state.shaftMove && !operating && !state.jumpHeld && !state.inCar && !state.jumpAge && !state.climb && !state.swimming && !stumbleMix(state)) {
    state.jumpAge = 0.001;
    state.jumpGround = { x: state.x, z: state.z, lastClear: { x: state.x, z: state.z } };
  }
  const kick=input.jump&&!state.jumpHeld;
  state.jumpHeld = Boolean(input.jump);
  for (let step = 0; step < steps; step += 1) {
    state.time += dt;
    if(state.guardBite && (state.guardBite.until<=state.time || state.interior ||
        state.inCar || distance(state,state.guardBite.dog)>2.4))state.guardBite=null;
    if(state.jumpAge)parkourStep(state,input.sprint&&stride>.51,kick&&step===0,dt);
    updateJump(state, dt, environment);
    if (operating || state.jail?.transition || state.shaftMove) continue;
    const roadX=state.x, roadZ=state.z;
    if (state.climb) climbStep(state);
    else if (state.inCar) {
      drive(state, turn, stride, input, dt, environment, registerImpact, text => {
        if (state.time - state.lastInfo > 3) {
          state.lastInfo = state.time;
          announce(state, text, 'Flugfunk', 'notification');
        }
      });
      if(!state.inCar&&state.riderSpill?.bail)recordParking(state);
    }
    else if (!state.seat) moveOnFoot(state, turn, stride, strafe, input.sprint, dt, environment, people);
    if(state.inCar&&isVessel(state.rideType))rideRamp(state,dt);
    if(!state.interior)guardRoute(state,roadX,roadZ);
    if(inverRoute(state))applyBarrier(state,roadX,state.inCar?types[state.rideType].axle+types[state.rideType].radius+.36:.66,roadZ);
    if(state.plunge || state.knockedAt!=null || state.health<=0 || state.time-state.riseAt<.65)break;
  }
  if(!state.jumpAge)state.leap=null;
  state.swimming = !state.inCar && !state.interior && !state.onRoof && map.isWater(state.x, state.z);
  advanceStride(state,previousX,previousZ,duration,input.sprint);
  if (state.swimming || state.climb || state.seat) state.aiming = false;
  tickDive(state,input,duration);
  tickShore(state,duration,waterDepth);
  if(state.fin&&state.health<=0){beginDefeat(state,environment,state.fin.species?.cause||'Haibiss');return state;}
  updateClock(state);
  journeyStep(state,duration);
  coastStep(state,duration);
  districtStep(state,duration);
  stepEquipment(state,environment);
  if(state.wreckSurvivor&&state.health!==1)delete state.wreckSurvivor;
  stepDamage(state,environment);
  updateContract(state);
  constructionStep(state, input, duration, environment, people);
  const impact=trafficImpact(state, environment);
  if(state.carrying)movePatient(state,environment);
  if(state.health<=0){beginDefeat(state,environment,'Unfall',impact);return state;}
  updateStreetDuel(state);
  updatePatrol(state, duration, environment, people);
  if(state.inCar&&state.police.stoppedCar===state.parked&&state.police.stopUntil>state.time){
    state.speed=0;
    exitCar(state,environment,true);
  }
  if (state.towNotices?.length || state.towReceipt || state.departingTow) stepParking(state,duration,environment);
  // Press lower into the leaves at a standstill, staying on both feet
  // for a slow step out. Aim and jump always use their normal sightline.
  const onFoot=!state.inCar&&!state.seat&&!state.jumpAge&&!state.aiming&&!state.climb&&!state.swimming&&
    !state.handsetOpen&&!state.interior&&!state.streetDuel&&!state.carrying&&state.knockedAt==null;
  const hide=onFoot&&state.police.hidden==='Gebüsch'?1-.48*clamp(Math.abs(state.speed)/4,0,1):0;
  const previous=state.coverMix||0;
  const cover=previous+(hide-previous)*(1-Math.exp(-10*duration));
  state.coverMix=onFoot&&cover>.005?cover:0;
  stepCrosswalk(state,previousX,previousZ,duration,environment,people);
  if(state.health<=0){beginDefeat(state,environment,'Verletzungen');return state;}
  if (state.detained) {state.wheelUntil=0; beginArrest(state); return state;}
  // Only dispatch rescue after all impact and exhaustion damage for this
  // tick is known. A fatal crash still owns its own shot and 15 s recovery.
  if(needRescue(state)){
    if(state.inCar){
      state.inCar=false;
      const side=safeFooting(state,{x:state.x+Math.cos(state.heading)*2.65,
        z:state.z-Math.sin(state.heading)*2.65,heading:state.heading},environment);
      if(side)Object.assign(state,side);
      state.altitude=0;
    }
    startRescue(state);
    refreshCast(state);
    return state;
  }
  if (state.jail) custodyStep(state,duration,base=>safeFooting(state,base,environment));
  else if (state.shaftMove) riseFromDrain(state,base=>safeFooting(state,base,environment));
  stepStory(state);
  refreshCast(state);
  if(state.parkRound)stepPark(state,duration);
  cityStep(state);
  updateActivities(state, duration);
  if (state.vehicleClaim && !environment.some(car => car.id === state.vehicleClaim.id && car.visible &&
    Math.hypot(car.x - state.x, car.z - state.z) < 5) &&
    !state.fleet.some(car=>car.vehicleId===state.vehicleClaim.id&&distance(car,state)<=3.45))state.vehicleClaim=null;
  updateDriver(state,duration,environment);
  if(state.doorThreat)resolveDoorThreat(state,environment);
  stepVoyage(state);
  updateTrial(state);
  scenicPause(state);
  return state;
}

// A map pin is enough for a parcel drop, but it cannot speak for an absent
// or frightened person. Both the HUD and a later tap use the current roster.
function unavailableHost(state, actor) {
  return state.down?.[actor.id]?.until > state.time || actor.pose === 'down' || actor.pose === 'patient' ||
    actor.fleeUntil > state.time || actor.resistUntil > state.time || actor.witnessed?.callUntil > state.time ||
    !!actor.impact || keepsDistance(state,actor);
}

function personalOffer(state, place, people, label, { id = place.id, returning = false } = {}) {
  const counter = place.id === 'pizzeria' && state.interior;
  if (!counter && place.id === 'pizzeria' && state.film.rentCancelled) return null;
  const host = people?.find(a => counter
    ? a.interior === state.interior && a.kind === 'worker' && a.roomKind === 'pizzeria'
    : a.id === place.id && a.local);
  // A delivery desk can pass a parcel across the counter. A conversation
  // requires an actual speaker within earshot and no wall between you.
  const talk = !returning && place.id !== 'pizzeria' && place.id !== 'courier';
  const absent = people && (!host || (!counter && distance(host, place) > 4) || (talk && !canTalkTo(state, host)));
  // Saved injuries and trust still apply while the cast is being rebuilt.
  if (absent || unavailableHost(state, host ?? place)) {
    if (!returning) return null;
    const hurt = state.districtLife?.friends.find(f => f.id === place.id && f.hurt);
    return { id, label: 'Später abgeben', disabled: true,
      detail: hurt ? friendshipHint(state, hurt) : 'Warte auf die Rückkehr' };
  }
  return { id, label, detail: place.name };
}

function placeInteraction(state, place, people) {
  const { id, name } = place;
  if (state.pizzaTarget === id) return { id, label: 'Pizza abliefern', detail: name };
  if (state.courierTarget === id) return { id, label: 'Paket abgeben', detail: name };
  if (!state.profession?.active && id === 'pizzeria' && !state.pizzaTarget) {
    const shift=needsShift(state)&&state.profession?.role==='courier';
    const offer=personalOffer(state,place,people,shift?'Nächste Schicht':'Pizzaauftrag annehmen');
    if(shift&&offer)return {...offer,id:'rent-shift',detail:'Sofia · Noch $'+(180-state.money)+' bis zur Miete'};
    return offer;
  }
  if (!state.profession?.active && id === 'courier' && !state.courierTarget) return personalOffer(state, place, people, 'Kurierauftrag annehmen');
  if (id === 'quay-office' && state.deliveries && state.luLead === 0) return personalOffer(state, place, people, 'Mara nach Lu fragen');
  if (id === 'tea-kiosk') {
    if (state.cameraJob === 0) return personalOffer(state, place, people, 'Mit Imani sprechen');
    if (state.cameraJob === 2) return personalOffer(state, place, people, 'Kamera zurückgeben', { returning: true });
  }
  if (id === 'lost-camera' && state.cameraJob === 1) return { id, label: 'Kamera aufheben', detail: name };
  if (id === 'photo-board') {
    if (state.photoJob === 0) return personalOffer(state, place, people, 'Mit Esra sprechen');
    if (state.photoJob === 1 && state.photos.length === PHOTO_ROUTE.length)
      return personalOffer(state, place, people, 'Fotos abgeben', { returning: true });
  }
  if (state.photoJob === 1 && PHOTO_ROUTE.includes(id) && !state.photos.includes(id)) {
    return { id, label: 'Foto machen', detail: name };
  }
  if (id === 'gym') {
    const seconds = Math.ceil(state.gymReadyAt - state.time);
    if (seconds > 0) return { id, label: 'Trainingspause', detail: `Wieder bereit in ${seconds} s`, disabled: true };
    return { id, label: 'Trainieren', detail: 'Regeneriert Gesundheit' };
  }
  if (id === 'lookout') {
    if (state.deliveries && state.luLead === 1) return personalOffer(state, place, people, 'Mit Lu sprechen', { id: 'meet-lu' });
    return { id, label: 'Aussicht geniessen', detail: name };
  }
  return null;
}

export function getInteraction(state, environment = [], vehicleVisible = () => true, people) {
  if(state.liftTrip)return null;
  if(state.plunge?.pack&&!state.plunge.open&&!state.defeat)return {id:'parachute',label:'Schirm öffnen',detail:'Fallschirm · jetzt!'};
  if(state.emergency)return null;
  if(state.streetDuelCall?.detain || state.police.surrender?.defeated)return null;
  if(state.defeat || state.arrest || state.plunge || state.time-state.riseAt<.65)return null;
  if(state.inCar&&state.parked.burnUntil)return {id:'exit-car',label:'Aussteigen!',detail:'Brand · Abstand halten'};
  if(state.knockedAt!=null)return {id:'rise',label:'Aufstehen',detail:'Nach dem Aufprall',disabled:state.time-state.knockedAt<.65};
  if(state.carrying)return carryAction(state);
  if(state.railDeck)return transitAction(state);
  if(isSubmerged(state))return salvageAction(state);
  if(state.skateSession)return {id:'stop-skate',label:'Board abgeben',detail:'Skaterunde'};
  if(state.unit==='metro'&&state.metro)return passengerOffer(state,metroAction(state));
  if(state.downhill)return hillAction(state);
  if (state.jail) return custodyAction(state);
  if (state.unit==='tunnel') return state.shaftMove?null:ladderOffer(state);
  if(holdingDoor(state)) return filmAction(state);
  if(state.film.scene==='approach'||firstShiftExit(state)){
    if(!state.interior)return null;
    const room=roomFor(state);
    if(!room||distance(state,room.exit)>2.1)return null;
    if(state.unit==='lobby')return {id:'exit-building',label:'Auf die Strasse',detail:state.film.peaceful?'Zur Pizzeria':'Stadtbank'};
    return floorAction(state,room);
  }
  if(briefingLocked(state)){
    const door=roomFor(state).exit;
    if(distance(state,door)<2.55)return {id:'finish-call',disabled:true,label:state.film.ring?'Tobi ruft an':'Erst die Einführung',detail:'Öffne das markierte Symbol'};
  }
  if (state.crossing) return crossingAction(state);
  if (state.swing) return swingAction(state);
  if (state.ferry) return walkAction(state);
  if (state.climb) return null;
  if (state.busRide) return passengerOffer(state,busRideAction(state));
  if (state.onTrain) return passengerOffer(state,transitAction(state));
  if (state.construction?.operating) return constructionAction(state);
  const bite=state.guardBite;
  if(bite && !bite.defended && bite.until>state.time && !state.interior && state.health>0 &&
    !state.jumpAge && !state.swimming && !state.seat && !(bite.dog.fleeUntil>state.time) &&
    distance(state,bite.dog)<1.55 && canTalkTo(state,bite.dog)){
    return {id:'repel',label:state.rating==='brutal'?'Zurückschlagen':'Abwehren',detail:bite.dog.name+' · '+Math.ceil(bite.until-state.time)+' s'};
  }
  const slalom=courseAction(state);
  if(slalom)return slalom;
  if(state.parkRound)return parkActionOffer(state);
  const road=roadAction(state);
  if(road)return road;
  const contract=professionAction(state);
  if(contract)return contract;
  const nord=nordAction(state);
  if(nord)return nord;
  if(state.branches?.phase){
    const branch=branchAction(state);
    if(branch)return branch;
  }
  const aid=carryAction(state);
  if(aid)return aid;
  const coast=coastAction(state);
  if (coast) return coast;
  const airport=islandAction(state,travelBlock);
  if(airport)return handInOffer(state,airport);
  const work=careerAction(state);
  if (work && !lockedInScene(state)) return work;
  const voyage=voyageAction(state);
  if(voyage && state.onRoof)return voyage;
  if (state.seat || state.onRoof) return objectAction(state);
  if(state.x>520&&!state.interior&&!lockedInScene(state)){
    const woods=pineAction(state);
    if(woods)return woods;
  }
  if (state.interior) {
    const room = roomFor(state);
    const film = filmAction(state);
    // The bill and the computer share a table. While a job is active,
    // never charge rent when the player is trying to open the computer.
    const bill=film?.id==='film:pay'&&deferRentGuide(state)?film:null;
    if ((film&&!bill) || lockedInScene(state)) return film;
    const school=atlasAction(state);
    if(school)return school;
    if (state.unit === 'night') {
      const sale=stallAction(state);
      if(sale)return sale;
    }
    const floor = floorAction(state,room);
    if (floor) return privateEntry(state,floor)?{...floor,label:'Privattür öffnen',detail:floor.label}:floor;
    if (room && distance(state, room.exit) < 2.4) return { id: 'exit-building', label: 'Rausgehen', detail: room.name };
    const homeTask=homeLifestyleAction(state,room);
    if(homeTask)return homeTask;
    const outfit=outfitAction(state);
    if(outfit)return outfit;
    const shop=highStreetAction(state,room);
    if(shop)return shop;
    if(room?.id.endsWith(':store')) {
      const counter=room.fixtures.find(f=>f.kind==='counter');
      if(counter && distance(state,counter)<3.25) return {
        id:room.id==='b:0:0:store'?'books':'wardrobe',label:'Einkaufen',detail:room.name,x:counter.x,z:counter.z
      };
    }
    if (room?.kind === 'pizzeria' && !state.profession?.active && !state.pizzaTarget && distance(state, room.food) < 2.9) {
      const offer = placeInteraction(state, PLACE_BY_ID.get('pizzeria'), people);
      if (offer) return offer;
    }
    const discovery = discoveryAction(state,room);
    if (discovery) return discovery;
    if(myRoom(state) && !state.aiming && !state.jumpAge) {
      const bath=room.fixtures.find(f=>f.kind==='shower');
      if(bath && distance(state,bath)<2.37)return {
        id:'home:shower',label:'Duschen',detail:state.life.showerDay===state.day?'Frisch machen':'Erste Dusche heute · +6 Leben',x:bath.x,z:bath.z
      };
    }
    const workout = gymAction(state, room);
    if (workout) return workout;
    if (myRoom(state)) {
      const kitchen = room.fixtures.find(f => f.kind === 'kitchen');
      if (kitchen && distance(state, kitchen) < 2.3) return {
        id: 'kitchen', label: 'Kochen', detail: 'Eigene Küche', x: kitchen.x, z: kitchen.z
      };
    }
    const stash = stashAction(state,room);
    const desk=computerAction(state,room);
    if(desk){
      const mail=contractMail(state);
      if(mail)desk.detail='Raster 86 · '+mail.title;
      const seat=objectAction(state);
      const [alternate,...more]=[bill,seat,stash].filter(Boolean);
      return {...desk,alternate,...(more.length?{more}:{})};
    }
    if (stash) {
      const book = bookAction(state, room);
      const other = objectAction(state);
      return { ...stash, alternate:book || other, ...(book && other ? { more:[other] } : {}) };
    }
    return objectAction(state);
  }
  const activity = activityInteraction(state);
  if (activity && !state.altitude) return activity;
  if (state.inCar) {
    if (Math.abs(state.speed)>2.6 && canBailOut(state)) return {id:'exit-car',label:'Abspringen',detail:'Abrollen · Hohes Tempo kostet Leben'};
    if (Math.abs(state.speed) > 2.6 || state.altitude || state.seaJump?.vy!=null) return null;
    const start = PLACE_BY_ID.get('time-trial');
    const dock=isVessel(state.rideType) && inLicht(state.x,state.z);
    const exit = { id: 'exit-car', label: dock?'Anlegen':isRider(state.rideType) ? 'Absteigen' : 'Aussteigen', detail: types[state.rideType].name };
    const offer=dealerAction(state);
    if(offer)return {...offer,alternate:exit};
    const stamp=walkAction(state);
    if(stamp)return {...stamp,alternate:exit};
    if (!state.profession?.active && eligibleForTrial(state) && state.trialIndex === null && distance(state, start) <= start.radius) {
      return { id: start.id, label: 'Zeitfahrt starten', detail: start.name, alternate: exit };
    }
    const tow = towAction(state,environment);
    return tow ? { ...tow, alternate:exit } : exit;
  }
  if (state.jumpAge) return null;
  const choices = [];
  const add = (choice, d) => { if (choice) choices.push({ ...choice, distance: d }); };
  add(outfitAction(state),-3);
  add(dealerAction(state),-3.4);
  if(availableOperation(state)){
    for(const site of operations)if(distance(state,site)<=3.2){
      add({id:'fight-'+site.id,x:site.x,z:site.z,label:site.name,detail:'Sperrfeuer · '+site.site},-3.7);
    }
  }
  add(voyage,-3.5);
  add(parkActionOffer(state),-2.8);
  add(gardenAction(state),-2.7);
  const gate=metroEntrance(state);
  if(gate&&!travelBlock(state))add(gate,distance(state,gate));
  add(crossingAction(state),-3);
  add(hillAction(state),-2.95);
  add(constructionAction(state), -2);
  add(pumpWork(state),-3.1);
  const nearby=atlasAction(state);
  if(nearby)add(nearby,distance(state,nearby)*.5);
  const step=walkAction(state);
  if(step)add(step,step.id==='walk:fair' ? .38 : -2.1);
  const vehicle = parkAction(state,state.police.stopUntil>state.time?
    v=>v!==state.police.stoppedCar&&vehicleVisible(v):vehicleVisible);
  if (state.swimming) return vehicle;
  if (vehicle) add(vehicle, vehicle.distance);
  const passage = transitAction(state);
  if (passage) add(passage,distance(state,passage));
  const line=!busRestriction(state) && lineAction(state,localStop(state));
  if(line)add(line,distance(state,line));
  for (const place of places) {
    const d = distance(state, place);
    if (d <= (place.radius ?? 5)) {
      const action=placeInteraction(state,place,people);
      if(action)add({x:place.x,z:place.z,...action},d);
    }
  }
  for (const car of environment) {
    if (car.kind !== 'car' || car.burnUntil!=null || !car.visible || !validId(car.id) || car.id === state.parked.vehicleId ) continue;
    const d = distance(state, car);
    if (d > 4.25 || !vehicleVisible(car)) continue;
    const claiming = state.vehicleClaim?.id === car.id;
    if(car.rideType==='bus' && !busRestriction(state)) {
      const passenger=busPassenger(state,car);
      if(passenger){add(passenger,claiming?-1:d);continue;}
    }
    add({ id: 'claim-' + car.id, label: car.damage >= 100 ? 'Wrack übernehmen' : car.abandoned ? 'Einsteigen' : 'Fahrer herausziehen',
      detail: car.damage >= 100 ? 'Reparatur nötig' : car.abandoned ? 'Verlassenes Fahrzeug' : 'Schlüssel holen', x: car.x, z: car.z }, claiming ? -1 : d);
  }
  const cx = Math.floor(state.x / BLOCK), cz = Math.floor(state.z / BLOCK);
  for (let x = cx - 1; x <= cx + 1; x++) for (let z = cz - 1; z <= cz + 1; z++) {
    for (const b of map.doorsFor(x, z)) {
      const d = distance(state, b.door);
      if (d <= 2.35) {
        // The front-door cut leaves Milo within reach of the bank. Require
        // a deliberate look back towards it before offering to enter again.
        if (b.id===sites.bank && state.film.scene==='evade' && state.film.exitRoute==='front' &&
            Math.cos(state.heading)*(b.door.z-state.z)+Math.sin(state.heading)*(b.door.x-state.x)<d*.44) continue;
        const works=damageAction(state,b,d);
        if(works){
          add(works,-4);
          if(works.id!=='site:start:'+b.id)continue;
        }
        const door={ id:'enter-'+b.id,label:'Reingehen',detail:b.name,x:b.door.x,z:b.door.z };
        if(b.civic==='nightMarket')Object.assign(door,{label:'Zum Markt',detail:'Unter der Bahnbrücke · Nela am violetten Stand'});
        else if(privateEntry(state,door))door.label='Privattür öffnen';
        add(door,d);
      }
    }
  }
  const prop = objectAction(state);
  if (prop) add(prop, distance(state, prop.prop));
  choices.sort((a, b) => a.distance - b.distance);
  if (!choices.length) return null;
  const primary=choices[0];
  const options=new Map();
  for(const c of choices){
    if(!options.has(c.id))options.set(c.id,c);
    if(c.alternate&&!options.has(c.alternate.id))options.set(c.alternate.id,c.alternate);
  }
  if(options.size<2)return primary;
  const [,second,...more]=options.values();
  return {...primary,alternate:second,...(more.length?{more}:{})};
}

// Rebuild on selection. A passing car or an old menu cannot grant a remote interaction.
export function availableActions(action){
  return action?[action,...(action.alternate?[action.alternate]:[]),...action.more||[]]:[];
}

function exitCar(state, environment, stopped=false) {
  const fx = Math.sin(state.heading), fz = Math.cos(state.heading);
  const { radius, axle } = types[state.rideType];
  const offset = state.rideType==='jetski'?2.62:isRider(state.rideType) ? 1.45 : state.rideType === 'boat' ? 4.75 : state.rideType === 'plane' ? 5.55 : radius + 1.54;
  const sides = [[-fz, fx, offset], [fz, -fx, offset], [-fx, -fz, axle + radius + 0.85], [fx, fz, axle + radius + 0.85]];
  const candidates = canalLandings(state,environment) ?? sides.map(([dx, dz, step]) => ({ x: state.x + dx * step, z: state.z + dz * step }));
  if(stopped)for(const side of [-1,1])for(const along of [-axle,axle]){
    candidates.push({x:state.x+fx*along+fz*offset*side,z:state.z+fz*along-fx*offset*side});
  }
  if (isVessel(state.rideType)) candidates.sort((a, b) => Number(map.isWater(a.x, a.z)) - Number(map.isWater(b.x, b.z)));
  for (const { x, z, mooring } of candidates) {
    if (isVessel(state.rideType)&&bridgeDeck(x,z))continue;
    if (!footFits({ ...state, inCar: false }, x, z, 0, environment)) continue;
    if(stopped&&(map.isWater(x,z)||[state.police.officer,...state.responders].some(a=>a&&Math.hypot(x-a.x,z-a.z)<.84)))continue;
    if(mooring)Object.assign(state.parked,mooring);
    Object.assign(state, { x, z, inCar: false, speed: 0, vehicleDoorAt: state.time, swimming: map.isWater(x, z),
      aiming:false, scoped:false, leaning:false, windowYaw:0, mirror:false });
    return;
  }
  if(!stopped)announce(state, 'Hier ist kein Platz zum Aussteigen.', 'Verkehr', 'notification');
}

function placeName(id) {
  return PLACE_BY_ID.get(id)?.name ?? id;
}

function localExchange(state,shot,place,people) {
  // A staffed stand can be a metre to either side of the map pin. Turn
  // towards the person who is actually here. Keep unstaffed drop-offs solo.
  const partner=people.find(a=>a.id===place&&a.local&&canTalkTo(state,a)&&
    !unavailableHost(state,a)&&Math.hypot(a.x-state.x,a.z-state.z)<=2.2);
  if(partner)return cut(state,shot,partner);
  const site=PLACE_BY_ID.get(place);
  const heading=site&&Math.hypot(site.x-state.x,site.z-state.z)>.2?
    Math.atan2(site.x-state.x,site.z-state.z):state.heading;
  return cut(state,shot,null,{heading});
}

export function interact(state, requestedAction, environment = [], people, vehicleVisible = () => true) {
  const primary = getInteraction(state, environment, vehicleVisible, people);
  people ??= [];
  const action = requestedAction === undefined ? primary
    : availableActions(primary).find(a=>a.id===requestedAction)??null;
  if (!action || action.disabled) return action;
  const { id } = action;
  const lock=privateEntry(state,action);
  if(lock){
    state.aiming=state.scoped=false;
    state.speed=0;
    nextPuzzle(state,lock);
    state.openPanel='entry';
    return action;
  }

  if(id==='car-dealer'){
    if(state.inCar){
      exitCar(state,environment);
      if(state.inCar)return action;
      recordParking(state);
    }
    state.openPanel='car-dealer';
  }
  else if(id==='parachute')deploy(state);
  else if(id==='ward-service'){
    let msg;
    if(state.unit==='ward-xray'){
      msg=state.recoverUntil>state.time?'Bein verletzt · Geh zur Physiotherapie.':state.wristUntil>state.time?'Arm verletzt · Zur Bettenstation.':'Keine frische Fraktur sichtbar.';
    }else if(state.unit==='ward-rehab'){
      state.recoverUntil=0;msg='Bein mobilisiert · Sprint bereit';
    }else if(state.unit==='ward-care'){
      dressWounds(state);state.health=Math.min(100,state.health+25);msg='Verband gewechselt · '+state.health+' / 100';
    }else if(state.money<6)msg='Tagesmenü kostet $6';
    else if(state.life.food>=100&&state.life.drink>=100)msg='Du bist satt.';
    else{
      state.money-=6;
      state.life.food=Math.min(100,state.life.food+48);
      state.life.drink=Math.min(100,state.life.drink+42);
      msg='Suppe und Eistee · −$6';
    }
    announce(state,msg,'Spital');
    state.saveDue=true;
  }
  else if(id.startsWith('wreck:'))recoverCargo(state,id);
  else if(id.startsWith('rider:'))usePassenger(state,id);
  else if(id.startsWith('metro:'))useMetro(state,action,point=>safeFooting(state,point,environment));
  else if(id==='aid:lift'||id==='aid:release')carryPatient(state,action,environment);
  else if(id==='outfit:take')takeOutfit(state,action.person);
  else if(id==='aid:toss'){
    if(tossPatient(state,environment,people))raiseAlarm(state,1);
  }
  else if(id==='repel'){
    const bite=state.guardBite, dog=bite.dog;
    Object.assign(bite,{defended:true,reply:state.time,until:state.time+1.1});
    Object.assign(dog,{repelledAt:state.time,keepAway:state.time+10,warningAt:0,
      talkUntil:0,bumpUntil:0,emotion:'surprised',reactionUntil:state.time+1.6});
    state.aiming=state.scoped=false;
    const harsh=state.rating==='brutal';
    const id=harsh?'shake-off':'block-paws';
    bite.cue=id;
    cut(state,id,dog);
    if(harsh)recordDispatch(state,'sleeve');
    if(state.time-(state.lastDogLine??-100)>35){
      announce(state,harsh?(dog.name==='Kalle'?'Die Hose war noch nicht abbezahlt.':'Der Briefträger hatte recht.'):'Kein Leckerli. Das ist mein Bein.','Milo');
      state.lastDogLine=state.time;
    }
  }
  else if(id==='stop-skate')state.skateSession=null;
  else if (id.startsWith('cross:')) {useCrossing(state,id,environment);stepVoyage(state);}
  else if (id.startsWith('voyage:'))useVoyage(state,id);
  else if (id.startsWith('garden:'))useGarden(state,id);
  else if (id.startsWith('descent:'))useHill(state,id,environment);
  else if (id.startsWith('park:')||id.startsWith('round:'))playPark(state,id);
  else if (id==='slalom:reset')returnToPad(state);
  else if (id.startsWith('slalom:'))startCourse(state,id);
  else if (id==='tether:release')release(state);
  else if (id==='tether:land')launch(state,state.heading,true,environment);
  else if(id==='rise') {
    state.knockedAt=null;
    state.lastTrafficHit=state.riseAt=state.time;
    state.emotion=null;
    cut(state,'getting-up',null,{priority:true});
  } else if(id.startsWith('contract:'))doContract(state,id);
  else if (id.startsWith('atlas:'))visitVenue(state,id.slice(6));
  else if (id.startsWith('walk:'))useWalk(state,id);
  else if (id.startsWith('coast:')) useCoast(state,id);
  else if (id.startsWith('pine:')) usePinewood(state,id);
  else if (id.startsWith('island:')) useIsland(state,id,boardCrossing,cut);
  else if (id.startsWith('career:')) doCareer(state,id);
  else if (id==='drain:up') {
    state.shaftMove={kind:'ladder',at:state.time,x:state.x,z:state.z,code:action.code};
  }
  else if (id.startsWith('cell:')) {
    useCustody(state,id);
    if(id==='cell:library'&&state.jail)state.openPanel='library';
    if (state.escapeRoute) custodyStep(state,0,base=>safeFooting(state,base,environment));
  } else if (id.startsWith('build:')) useConstruction(state,action);
  else if (id === 'supply') state.openPanel = 'market';
  else if (id === 'desk') state.openPanel='desktop';
  else if (id === 'high-street') state.openPanel='high-street';
  else if (id.startsWith('nord:'))useNordglas(state,id);
  else if (id.startsWith('branch:'))useBranch(state,id);
  else if (id.startsWith('site:'))workSite(state,id);
  else if (id==='home:sleep'||id==='home:wardrobe'||id.startsWith('restaurant:')) useHomeLifestyle(state,id);
  else if (id === 'books' || id === 'wardrobe') state.openPanel=id;
  else if (id === 'kitchen') state.openPanel = 'kitchen';
  else if (id==='home:shower') {
    const before=state.health;
    if(state.life.showerDay!==state.day)state.health=Math.min(100,state.health+6);
    state.life.showerDay=state.day;
    state.storyClip='shower';
    state.saveDue=true;
    state.speed=0;
    announce(state,'Frisch geduscht'+(state.health>before?' · +'+Math.round(state.health-before)+' Leben':''),'','notification');
  }
  else if (id==='inver:late'||id==='inver:car'){
    if(id==='inver:late')acceptInver(state);
    if(!takeRoadCar(state,environment))announce(state,'Die Ausfahrt ist belegt. Versuche es gleich noch einmal.','Garage');
    else {
      cut(state,'westbound',null,{story:true,vehicle:state.parked});
      announce(state,'Geradeaus nach Westen, dann auf die A7 Richtung Inver.','Tobi · Funk');
    }
  }
  else if (id.startsWith('fitness:')) exercise(state, action);
  else if (id.startsWith('film:') && !action.street) {
    useFilm(state,id);
    if(id==='film:pay' && state.film.scene==='end'&&!state.film.rentCancelled)clearCase(state);
  } else if (id === 'lift') state.openPanel='lift';
  else if (id.startsWith('visit:')) {
    // Enter reception from the stairs rather than standing on the street exit.
    const downstairs=state.film.scene==='approach'&&action.to==='lobby';
    placeInside(state,state.interior,action.to,downstairs?{x:3.9,z:1.25,heading:-2.61}:action.position);
    // Leave the threshold for the host. Even a fully furnished flat has a
    // clear central aisle, so guests can arrive together without overlapping.
    const seat=state.crewFlat?.seat;
    if(state.interior===map.HOME_ID&&action.to==='suite:1:1'&&Number.isInteger(seat)){
      const side=seat%2?-1:1;
      state.z+=seat<2?1.12:2.35;
      state.x=side*(interiorFits(side*1.42,state.z,roomFor(state))?1.42:.5);
    }
  } else if (id.startsWith('stash:')) {
    if (searchStash(state,action)) {
      damageHousehold(state);
      raiseAlarm(state,1);
      reportIncident(state,'Hausverwaltung','Fremdes Eigentum');
      state.disturbance = {kind:'robbery',x:state.x,z:state.z,at:state.time};
    }
  } else if (id==='bus:ride') {
    boardBus(state,action,environment);
  } else if (id.startsWith('bus:')) {
    useBusAction(state,action,environment);
  } else if (id.startsWith('rail:') || id.startsWith('passage:')) {
    useTransit(state,action,(x,z) => footFits(state,x,z,0,environment) && !map.isWater(x,z));
  } else if (id.startsWith('relic:')) {
    useDiscovery(state,action,roomFor(state));
  } else if (id.startsWith('tow:')) {
    useTow(state,action,environment);
  } else if (id.startsWith('activity:')) {
    doActivity(state, id);
  } else if (id === 'enter-car' || id.startsWith('board:')) {
    if(action.locked){
      if(!vehicleKey(state,action.car.vehicleId,action.car.rideType))return action;
      action.car.unlocked=true;
      raiseAlarm(state,Math.max(1,state.stars));
      reportIncident(state,'Verkehrszentrale','Auto aufgebrochen');
    }
    if(action.car.impounded){
      const fee=action.car.impounded;
      if(state.money<fee){
        announce(state,'Dir fehlen $'+(fee-state.money)+' zum Auslösen.','Abschlepphof','notification');
        return action;
      }
      state.money-=fee;
      delete action.car.impounded;
      announce(state,'Fahrzeug freigegeben · −$'+fee,'Abschlepphof','notification');
      state.saveDue=true;
    }
    cancelParking(state,action.car.vehicleId??'starter');
    board(state, action.car);
  } else if (id === 'exit-car') {
    const road=inverRoute(state)&&isRoadCar(state)&&atBarrier(state);
    if(Math.abs(state.speed)>2.6&&canBailOut(state)){
      if(!bailOut(state,environment))announce(state,'Kein Platz zum Abrollen.','Verkehr','notification');
    }else exitCar(state, environment);
    if (!state.inCar && !road) recordParking(state);
    if(road&&reachInver(state))announce(state,'Die Brücke ist dicht. Halt durch, ich bin unterwegs!','Tobi · Funk');
  } else if (id.startsWith('claim-car-')) {
    const car = environment.find(item => item.id === id.slice(6));
    if (!car) return action;
    if (!claimDriver(state,car,environment)) return action;
    raiseAlarm(state, Math.max(1, state.stars));
    const unattended = car.abandoned || car.damage >= 100;
    reportIncident(state,unattended ? 'Verkehrszentrale' : state.fleeingDriver?.name || 'Fahrer','Fahrzeugübernahme');
    announce(state, 'Fahrzeug übernommen · Die Polizei sucht nach dir.', 'Fahndung', 'notification');
  } else if (id.startsWith('use:') || id === 'stand' || id === 'down') {
    const fits = (x, z) => groundFits(state, x, z, WALK_RADIUS) && vacantAt(state, x, z, WALK_RADIUS, environment);
    if (!useObject(state, action, fits)) announce(state, 'Hier fehlt Platz. Versuch die andere Seite.', '', 'notification');
  } else if (id.startsWith('enter-b:')) {
    placeInside(state,id.slice(6),entranceUnit(id.slice(6)));
    if(state.interior===map.HOME_ID && ['home','landing'].includes(state.film.scene))
      cut(state,'home-lobby',null,{story:true});
    if(state.journal.waypoint?.id===state.interior)state.journal.waypoint=null;
  } else if (id === 'exit-building' || (id.startsWith('film:') && action.street)) {
    const door = streetExit(state.interior,state.unit);
    if (door) {
      // Centre the getaway on the narrow strip between Marktgasse 23 and
      // the street furniture. Run it through the same vehicle checks.
      const clearance=state.interior===sites.bank&&state.unit==='bank'&&state.film.scene==='leave'?1.75:1;
      const x = door.x + door.normalX*clearance, z = door.z + door.normalZ*clearance;
      const available = [[0, 0], [0, 0.9], [-1.2, 0], [1.2, 0], [-2.4, 0], [2.4, 0], [0, -2], [-3.8, 0], [3.8, 0]]
        .find(([dx, dz]) => footFits(state, x + dx, z + dz, 0, environment));
      // A long bus can cover every doorstep candidate and stay parked forever.
      // Look along the pavement before searching a wider, collision-free arc.
      const landing = available ? { x: x + available[0], z: z + available[1] } :
        safeFooting(state, door, environment);
      if (!landing) { announce(state, 'Der Ausgang ist gerade versperrt.', '', 'notification'); return action; }
      if(state.unit==='sewer'||state.unit==='outfall')state.lastTrafficHit=state.emergedAt=state.time;
      const doorAnimation = state.unit==='service'?null:{ id: state.interior, at: state.time, entering: false };
      Object.assign(state, { x: landing.x, z: landing.z, heading: Math.atan2(door.normalX, door.normalZ),
        interior: null, unit:'', speed: 0, jumpY: 0, jumpAge: 0, aiming: false, swimming: map.isWater(landing.x, landing.z), doorAnimation });
      if (filmExit(state)) {
        raiseAlarm(state,bankSearchLevel(state,state.film.exitRoute==='service'),35);
        reportIncident(state,state.film.juriDown?'Bankalarm':'Juri','Überfall auf die Stadtbank',Math.max(2,state.stars));
      }else if(doorAnimation?.id===map.HOME_ID&&(state.film.scene==='approach'||state.film.peaceful&&state.film.scene==='pay')){
        state.heading=Math.PI/2;
        state.manualView=null;
      }else if(doorAnimation?.id===sites.clinic && state.inRecoveryRoom){
        // The ward faces a row of shipping containers. Rejoin the clear
        // eastbound pavement and leave room for a third-person camera.
        state.heading=Math.PI/2;
        state.manualView=null;
      }else if(doorAnimation && doorAnimation.id===map.HOME_ID && ['dealer','inver'].includes(state.film.scene)){
        // A car can be parked directly in front of this lobby. Look down
        // the pavement at the correct end of the block, clear of both walls.
        state.heading=(state.film.scene==='dealer'?-1:1)*Math.PI/2;
      }else if(doorAnimation && doorAnimation.id===sites.night && state.film.scene==='pay'){
        state.heading=Math.PI/2;
      }
    }
  } else if (id === state.pizzaTarget) {
    const firstDelivery = state.deliveries === 0;
    state.pizzaTarget = null;
    state.deliveries += 1;
    state.money += firstDelivery ? 48 : 36;
    localExchange(state,firstDelivery?'first-pizza':'tip',id,people);
    announce(state, firstDelivery
      ? 'Lu ist seit gestern verschwunden. Vor ihrer Tür lag ein Lieferschein vom Westkai. Gib Sofia Bescheid, ja? Die Pizza nehme ich an.'
      : 'Genau richtig. Die Pizza ist noch warm!', firstDelivery ? 'Nachbarin' : 'Kundschaft');
  } else if (id === state.courierTarget) {
    state.courierTarget = null;
    state.courierRuns += 1;
    localExchange(state,'delivered',id,people);
    state.money += 32;
    announce(state, 'Danke, das Paket ist angekommen.', 'Empfang');
  } else if (id === 'rent-shift' && startContract(state)) {
    // Let the first step (including its time bonus) start on the player's
    // next action, even when it is at this very counter.
    localExchange(state,'pizza','pizzeria',people);
  } else if (id === 'pizzeria'||id==='rent-shift') {
    state.pizzaTarget = DELIVERY_ROUTE[state.deliveries % DELIVERY_ROUTE.length];
    localExchange(state,'pizza',id,people);
    if (state.interior && (state.film.rentCancelled || unavailableHost(state, PLACE_BY_ID.get('pizzeria')))) {
      announce(state, 'Pizza abliefern · ' + placeName(state.pizzaTarget), '', 'notification');
    } else if (state.deliveries === 0) {
      announce(state, 'Die erste Pizza ist für Lu. Wir haben den Laden früher zusammen geführt. Sag ihr, dass ich wieder geöffnet habe.', 'Sofia');
    } else {
      announce(state, `Die nächste Pizza geht an ${placeName(state.pizzaTarget)}. Danke fürs Ausfahren.`, 'Sofia');
    }
  } else if (id === 'quay-office') {
    state.luLead = 1;
    localExchange(state,'quay',id,people);
    announce(state, 'Lu hat heute Morgen Material für einen neuen Imbiss abgeholt. Wenn du sie suchst, schau beim Aussichtspunkt am Nordhang vorbei.', 'Mara');
  } else if (id === 'time-trial') {
    state.trialIndex = 0;
    state.trialEnd = state.time + TRIAL_LIMIT;
    state.trialRun=[];
    recordTrial(state);
    announce(state, 'Folge den drei Kontrollpunkten. Du hast ' + TRIAL_LIMIT + ' Sekunden.', 'Remy');
  } else if (id === 'tea-kiosk') {
    if (state.cameraJob === 0) {
      state.cameraJob = 1;
      localExchange(state,'camera-lost',id,people);
      announce(state, 'Meine Kamera liegt wohl noch auf der Bank am Kanal. Bringst du sie mir zurück?', 'Imani');
    } else {
      state.cameraJob = 3;
      localExchange(state,'negatives',id,people);
      state.money += 28;
      announce(state, 'Da bist du ja. Danke! Auf der Kamera sind alle Bilder vom letzten Sommer.', 'Imani');
    }
  } else if (id === 'lost-camera') {
    state.cameraJob = 2;
    cut(state,'camera-found',PLACE_BY_ID.get(id));
    announce(state, 'Kamera gefunden. Bring sie zu Imanis Teestand.', '', 'notification');
  } else if (id === 'photo-board') {
    if (state.photoJob === 0) {
      state.photoJob = 1;
      localExchange(state,'commission',id,people);
      announce(state, 'Für meine Fotowand fehlen Bilder von der Westpromenade, der Kanalbrücke und den Treppen am Nordhang.', 'Esra');
    } else {
      state.photoJob = 2;
      localExchange(state,'exhibit',id,people);
      state.money += 64;
      announce(state, 'Genau diese Ecken wollte ich zeigen. Danke für die Fotos!', 'Esra');
    }
  } else if (PHOTO_ROUTE.includes(id)) {
    state.photos.push(id);
    cut(state,'bridge-photo');
    announce(state, 'Foto aufgenommen · ' + state.photos.length + ' von ' + PHOTO_ROUTE.length, '', 'notification');
  } else if (id === 'meet-lu') {
    state.luLead = 2;
    localExchange(state,'lu','lookout',people);
    announce(state, 'Mein Handy ist ins Hafenbecken gefallen. Ich bin okay! Sag Sofia, ich komme zur Eröffnung. Den Platz für meinen Imbiss habe ich endlich gefunden.', 'Lu');
  } else if (id === 'courier') {
    state.courierTarget = COURIER_ROUTE[state.courierRuns % COURIER_ROUTE.length];
    localExchange(state,'dispatch',id,people);
    announce(state, `Kannst du dieses Paket abgeben? Auf dem Etikett steht ${placeName(state.courierTarget)}.`, 'Nico');
  } else if (id === 'gym') {
    state.workouts += 1;
    cut(state,'workout');
    state.health = Math.min(100, state.health + 35);
    state.gymReadyAt = state.time + 40;
    announce(state, state.workouts <= 8 ? 'Du sprintest schneller. Drinnen trainierst du Kraft und Koordination.' : 'Dein Sprint ist auf Höchststufe. Wie wär’s mit einer Runde am Gerät?', 'Jo');
  } else if (id === 'lookout') {
    cut(state,'lookout',null,{heading:Math.atan2(-state.x,-state.z)});
    announce(state, 'Von hier oben sieht die Stadt fast aus wie früher.', 'Alex');
  }
  syncInventory(state);
  stepStory(state);
  refreshCast(state);
  return action;
}

export function decideRent(state,choice){
  if(!choosePath(state,choice))return false;
  if(choice==='courier'){
    // The first shift runs east. Only turn the untouched car at its original bay.
    const car=state.fleet.find(v=>v.vehicleId===homeCar.vehicleId);
    if(car?.x===homeCar.x&&car.z===homeCar.z&&car.heading===homeCar.heading)car.heading=Math.PI/2;
    startContract(state);
  }
  refreshCast(state);
  state.saveDue=true;
  return true;
}

function stepStory(state) {
  filmStep(state);
  if(state.nordglas)nordStep(state);
  if(state.branches?.phase)branchStep(state,(s,level,duration)=>{
    raiseAlarm(s,level,duration);
    reportIncident(s,'Kassenalarm','Tasche aus der Filiale',level);
  });
  if(state.insideKanalhof){
    delete state.insideKanalhof;
    clearCase(state);
    state.journal.waypoint=null;
  }
  if(!state.refugeDispatch)return;
  delete state.refugeDispatch;
  raiseAlarm(state,3,52);
  reportIncident(state,'Leitstelle','Kennzeichen erkannt',3);
  state.saveDue=true;
}

export function getObjective(state) {
  if (state.jail) return null;
  if(state.downhill)return descentGoal(state);
  if(state.crossing){
    const {to,elapsed,duration}=state.crossing;
    return {...to,label:'Ankunft in '+Math.ceil(duration-elapsed)+' s',riding:true};
  }
  if(['approach','evade','hideout','shelter','stand','raid','home','inver','landing','profession','dealer'].includes(state.film.scene))return filmObjective(state);
  const nord=nordGoal(state);
  if(nord)return nord;
  if(state.branches?.phase){
    const branch=branchGoal(state,map.buildingFor);
    if(branch)return branch;
  }
  if(state.voyage?.active)return voyageGoal(state);
  if(state.parkRound)return parkGoal(state);
  if(state.voyage?.slalom.selected)return flightGoal(state);
  const contract=professionGoal(state);
  if(contract)return contract;
  const gates = journeyObjective(state);
  if (gates) return gates;
  const coast = coastObjective(state);
  if (coast) return coast;
  const airport=islandObjective(state);
  if(airport)return airport;
  const career=careerObjective(state);
  if (career) return career;
  if (state.activities.active && state.trialIndex === null) return activityObjective(state);
  const trial = state.trialIndex === null ? null : TRIAL_ROUTE[state.trialIndex];
  const camera = state.cameraJob === 1 ? 'lost-camera' : state.cameraJob === 2 ? 'tea-kiosk' : null;
  const photo = state.photoJob === 1 ? PHOTO_ROUTE.find(id => !state.photos.includes(id)) ?? 'photo-board' : null;
  const taskId = trial ?? state.pizzaTarget ?? state.courierTarget ?? camera ?? photo;
  if (!taskId && filmObjective(state)) return filmObjective(state);
  if(!taskId && packageGoal(state))return packageGoal(state);
  if (!taskId && state.city?.job) return cityGoal(state);
  if (!taskId && state.walks?.active) return walkGoal(state);
  if (!taskId && state.gardens?.festival?.follow && state.gardens.festival.done!==3) return festivalGoal(state);
  const card=!taskId&&state.passengerPass===1&&lostCardGoal(state);
  if(card)return card;
  if(!taskId){
    const woods=pineObjective(state);
    if(woods)return woods;
    const locker=lockerGoal(state);
    if(locker)return locker;
  }
  if (!taskId && state.x< -440)return null;
  const id = taskId ?? (state.deliveries || state.rating === 'brutal' ? null : 'pizzeria');
  const place = PLACE_BY_ID.get(id);
  if (!place) return null;
  const task = trial ? 'Nordring ' + (state.trialIndex + 1) + '/' + TRIAL_ROUTE.length +
    ' · ' + Math.max(0, Math.ceil(state.trialEnd - state.time)) + ' s'
    : state.pizzaTarget ? 'Pizza abliefern'
      : state.courierTarget ? 'Paket abgeben'
        : camera ? state.cameraJob === 1 ? 'Imanis Kamera finden' : 'Kamera zu Imani bringen'
          : photo ? photo === 'photo-board' ? 'Fotos zu Esra bringen' : 'Foto machen: ' + place.name
            : 'Pizza bei Sofia abholen';
  return { id, label: task, name: place.name, x: place.x, z: place.z };
}

export function getMissions(state) {
  return [
    {
      title: 'Wieder geöffnet',
      description: state.deliveries ? 'Lus Nachbarin hat die Pizza angenommen. Ein Lieferschein vom Westkai ist ihr einziger Hinweis auf Lu.' : (state.pizzaTarget
        ? 'Bring die Pizza zu Lus Haus am Kanal.'
        : state.film.rentCancelled ? 'Hol deine erste Pizza drinnen an der Theke ab.'
          : 'Hol deine erste Pizza bei Sofia vor dem Laden oder drinnen an der Theke ab.'),
      completed: state.deliveries > 0,
    },
    ...(state.deliveries ? [{
      title: 'Der Lieferschein vom Westkai',
      description: [
        'Frag Mara im Hafenbüro am Westkai nach dem Lieferschein.',
        'Mara hat Lu am Morgen gesehen. Schau beim Aussichtspunkt am Nordhang vorbei.',
        'Du hast Lu am Nordhang getroffen. Sie plant einen neuen Imbiss und kommt zur Eröffnung.'
      ][state.luLead],
      completed: state.luLead === 2
    }] : []),
    {
      title: 'Pizzaschicht',
      description: state.deliveries && state.pizzaTarget ? `Liefere die Pizza hier ab: ${placeName(state.pizzaTarget)}.`
        : state.film.rentCancelled ? 'Weitere Touren gibt es an der Theke der Pizzeria.'
          : 'Weitere Touren gibt es bei Sofia in der Pizzeria.',
    },
    {
      title: 'Kurierfahrt',
      description: state.courierTarget ? `Bring das Paket hierhin: ${placeName(state.courierTarget)}.`
        : 'Nico vergibt am Kurierstand bezahlte Fahrten.',
    },
    {
      title: 'Training',
      description: 'Besuche das Fitnessstudio, um Gesundheit zu regenerieren und deinen Sprint zu verbessern.',
    },
    {
      title: 'Nordring-Zeitfahrt',
      description: state.trialIndex !== null
        ? 'Fahre die drei Kontrollpunkte in Reihenfolge ab.'
        : state.trialBest ? 'Bestzeit: ' + state.trialBest.toFixed(1) + ' s. Bei Remy am Nordring kannst du erneut starten.'
          : 'Fahre zu Remy am Nordring. Starte im Lieferwagen und fahre drei Kontrollpunkte ab.',
      completed: state.trialWins > 0,
    },
    {
      title: 'Die vergessene Kamera',
      description: [
        'Sprich mit Imani an ihrem Teestand.',
        'Suche die Kamera an der Bank am Kanal.',
        'Bring die Kamera zu Imani zurück.',
        'Imani hat ihre Kamera wieder.'
      ][state.cameraJob],
      completed: state.cameraJob === 3,
    },
    {
      title: 'Bilder für Esras Fotowand',
      description: state.photoJob === 0 ? 'Esra sucht Fotos für ihre Fotowand.'
        : state.photoJob === 2 ? 'Esra hat ihre drei Fotos.'
          : state.photos.length === PHOTO_ROUTE.length ? 'Bring Esra die Fotos.'
            : 'Fotografiere die Westpromenade, die Kanalbrücke und die Treppen am Nordhang.',
      completed: state.photoJob === 2,
    },
  ];
}
