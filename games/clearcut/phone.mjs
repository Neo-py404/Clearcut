import { visitLesson } from './first-steps.mjs';
import { parkingSpaces, vehicleTitle } from './parking.mjs';
import {carDealer,renderDealer,canQuote} from './car-dealer.mjs';
import { buildingFor, places, buildingDirectory, entranceAt, entranceFor, busStops, busTrip, nearestStop, civicSites } from './map.mjs';
import { technician } from './voice-cast.mjs';
import {mountDesktop} from './desk-ui.mjs';
import {mountLibrary} from './library.mjs';
import { mountPlan } from './underworks-ui.mjs';
import {assignment} from './desk.mjs';
import { mountPocketArcade } from './pocket-arcade.mjs';
import { pocketLogo } from './pocket-art.mjs';
import {missionGuide,missionTile,fillPictures} from './shift-guide.mjs';
import {missionFocus,renderFocus} from './mission-focus.mjs';
import {workIcon} from './shift-art.mjs';
import {revealBrief,voiceNote,activityTicket} from './shift-ui.mjs';
import {renderTrip} from './trip-ui.mjs';
import { taxiQuote, rideTaxi, taxiRestriction } from './simulation.mjs';
import { busDuty, chooseRailExit, expressStops, localLine, travelPlan } from './transit.mjs';
import {strandGate,surfGates,SEA_LIMIT} from './strand.mjs';
import {divePins} from './dive.mjs';
import {metroStops} from './metro.mjs';
import {metroPanel} from './metro-ui.mjs';
import { drawDistrictMap, islandSites, quarterPins, navigationRoute } from './district-map.mjs';
import {islandPort,haven,lot} from './outer-islands.mjs';
import { WORLD_LIMIT } from './island.mjs';
import { renderDistrictLife, favourRoute, bookGoal, byShelf } from './district-life.mjs';
import { nearestDispute } from './street-peace.mjs';
import { trustBenefit, trustScore, standing, shopPrice, savingLabel } from './social-credit.mjs';
import { getMissions, getObjective, packSave, unpackSave, saveFileLimit, localStop, busRestriction, rideBus } from './simulation.mjs';
import { activitiesOnHold, activityList, activitySummary, activityTitle, doActivity, postProgress } from './activities.mjs';
import { streetGames, streetChallenge, finishChallenge } from './street.mjs';
import { venueFor, mountVenue } from './venues.mjs';
import { OUTFIT_OPTIONS } from './cast-art.mjs';
import { clamp, distance, homes, buyHome, furniture, furnish, takeBackFurniture, roomFor,
  useOutfit, wardrobePrices, timeLabel, finishes, decorate } from './habitat.mjs';
import { mountBoutique } from './boutique.mjs';
import { mountPress } from './bench-press.mjs';
import { gymSummary, restaurantStatus, restaurantStep, useRestaurant, lockerGoal } from './housing.mjs';
import { renderHighStreet } from './high-street.mjs';
import {sampled,taste} from './park-entry.mjs';
import { cut } from './moments.mjs';
import { recipes, cook } from './living.mjs';
import { types, paints, garageAction, recoverVehicle, returnTrafficCar, usesFuel, atGarage, homeGarage } from './fleet.mjs';
import { getHomeCar, refuel, court, fuelPrice, openPump, closestPump } from './city-live.mjs';
import { drivingWaypoint } from './road-view.mjs';
import { jumpApproaches } from './handling.mjs';
import {garageTransfer} from './transit.mjs';
import {refuge} from './warehouse.mjs';
import { closeFeeds } from './caller-feed.mjs';
import { mountCalls,mountHoops } from './city-ui.mjs';
import { mountSignal } from './bank-broadcast.mjs';
import { icon } from './ui-art.mjs';
import { operations, availableOperation, operationFor, operationPoint, unitCount, stuntCount } from './operation-sites.mjs';
import { checkpoint, missedInver } from './inver.mjs';
import { scenePins } from './title-places.mjs';
import { placeStill } from './title-show.mjs';
import { ALBUM_LIMIT, awards, photoProgress, photoSpots, photoStop, redeem } from './city-pass.mjs';
import { reportText } from './frame-report.mjs';
import { createExtras } from './afterhours.mjs';
import { renderCareers } from './careers.mjs';
import { professionGoal, renderProfession, roles, contractMail } from './profession.mjs';
import { renderDoor } from './door-game.mjs';
import { gearArt, itemRow } from './gear-art.mjs';
import { workshops,repairs,packageGoal,pumps } from './city-atlas.mjs';
import { showNeighbourhood,mountWorkshop } from './westkai-ui.mjs';
import { walkPanel, walkOrder, walkFair } from './walks-ui.mjs';
import { voyagePanel } from './voyage-ui.mjs';
import { seasons,landings,fairSite,views } from './walks.mjs';
import { renderJourneys } from './journeys.mjs';
import { travelPins, isAcross } from './licht-routes.mjs';
import { westMapLabels } from './licht-map.mjs';
import { compass, voyageProgress } from './voyage.mjs';
import { parkSites } from './parks.mjs';
import { gardens, kitchens, gardenPhase, crops } from './gardens.mjs';
import { downhillPanel, descentPins } from './downhill.mjs';
import { renderCoast, coastList } from './island-jobs.mjs';
import { renderRadio } from './radio.mjs';
import { towerFloors, beginLift, roofLanding, streetExit } from './premises.mjs';
import { myRoom } from './premises.mjs';
import { eat } from './living.mjs';
import { legInjury } from './injuries.mjs';
import { briefingLocked, filmCue, filmPoint, inOpening, coveredRide, initialTake } from './campaign.mjs';
import { availableFilms } from './story-player.mjs';
import { worldName } from './world-slots.mjs';
import { mixDefaults } from './sound-stage.mjs';

const el = id => document.getElementById(id);
// Browsers can suppress the next click immediately after a long touch drag
// in the 3D view. Activate a stationary tap without intercepting menu scrolls.
function enableMenuTaps(menu) {
  let tap;
  menu.addEventListener('touchstart', event => {
    const button = event.target.closest('button');
    const t = event.touches[0];
    tap = event.touches.length === 1 && button ? { button, x: t.clientX, y: t.clientY } : null;
  }, { passive: true });
  menu.addEventListener('touchmove', event => {
    const t = event.touches[0];
    if (tap && (!t || Math.hypot(t.clientX - tap.x, t.clientY - tap.y) > 8)) tap = null;
  }, { passive: true });
  menu.addEventListener('touchcancel', () => { tap = null; });
  menu.addEventListener('touchend', event => {
    const button = tap?.button;
    tap = null;
    if (!button || !button.isConnected || event.touches.length || !event.cancelable) return;
    const t = event.changedTouches[0];
    if (!button.contains(document.elementFromPoint(t.clientX, t.clientY))) return;
    event.preventDefault();
    button.click();
  }, { passive: false });
}
const placeById = id => places.find(p => p.id === id);
// Resolve existing entrances, platforms and dispatches. Saved routes keep
// their original IDs and can still be completed by ordinary arrival logic.
export const mapScenes=state=>scenePins(state,{
  missedInver:missedInver(state),
  operation:id=>operationPoint(operationFor(id)),
  entrance:kind=>({...entranceFor(buildingFor(civicSites[kind])),kind}),
  marker:id=>id.startsWith('b:')?entranceFor(buildingFor(id)):id===checkpoint.id?checkpoint:travelPins.find(p=>p.id===id)||
    islandSites.find(p=>p.id===id)||descentPins.find(p=>p.id===id)
});
const node = (tag, text, className) => {
  const element = document.createElement(tag);
  if (text != null) element.textContent = text;
  if (className) element.className = className;
  return element;
};
function button(label, fn, symbol, style = '') {
  const b = node('button', label, ('game-button ' + style).trim());
  b.type = 'button';
  if (symbol) b.prepend(icon(symbol));
  b.addEventListener('click', fn);
  return b;
}
function line(title, detail, control) {
  const row = node('div', null, 'list-row'), copy = node('div');
  copy.append(node('strong', title));
  if (detail) copy.append(node('p', detail));
  row.append(copy);
  if (control) row.append(control);
  return row;
}
function caption(text) { return node('p', text, 'helper'); }
function section(text) { return node('h2', text); }
function position(state) {
  const entry = state.interior && streetExit(state.interior);
  return entry ? { ...entry, heading: Math.PI, parked: state.parked, apartments: state.apartments } : state;
}
function destination(raw, label = raw.name) {
  return { id: raw.id || 'pin', x: raw.x, z: raw.z, name: label, label };
}
function formatDistance(origin, target) { return Math.round(distance(origin, target)) + ' m'; }
// Calculate the actual path only for the active destination or selection.
// A catalogue with hundreds of nearby places still sorts by proximity.
function routeDistance(here,target) {
  const route=here.downhill?null:navigationRoute(here,target);
  return Math.round(route?.distance??distance(here,target))+' m';
}

// Use the planner's real doorstep, never a teleport to a mission marker.
// Keep the final destination separate so the walking leg still leads there.
export function taxiSuggestions(state) {
  if(state.jail||state.arrest||state.detained||state.defeat)return [];
  const origin={...position(state),time:state.time,railOffset:state.railOffset};
  const routes=[];
  for(const [kind,point] of [['mission',getObjective(state)],['waypoint',state.journal.waypoint]]){
    if(!point||point.air)continue;
    // A balcony objective is observed from the lookout, not its front door.
    const goal=point.balcony?point.lookout:point;
    if(!goal||!Number.isFinite(goal.x)||!Number.isFinite(goal.z))continue;
    const building=buildingFor(goal.id==='quarter:kanal'?'b:-3:1:1':goal.id);
    if(!building&&(state.interior||isAcross(goal)||isAcross(origin)))continue;
    const door=building?entranceFor(building):travelPlan(origin,goal).door;
    const walk=distance(door,goal);
    if(!taxiQuote(origin,door.id)||!building&&walk+4>=distance(origin,goal))continue;
    if(routes.some(r=>r.door.id===door.id&&distance(r.goal,goal)<4))continue;
    routes.push({kind,door,walk:Math.round(walk),goal:destination(goal,goal.name||goal.label||door.name)});
  }
  return routes;
}

export function archive(state, speaker, text, person) {
  const log = state.journal.history;
  if (!text || log.at(-1)?.text === text && log.at(-1)?.speaker === speaker && log.at(-1)?.person === person) return;
  log.push({ speaker: speaker || 'Westkai', text, when: 'Tag ' + state.day + ' · ' + timeLabel(state), ...(person && { person }) });
  if (log.length > 80) log.shift();
}
export function vehicleForJob(state, goal) {
  if (!goal?.vehicle || state.inCar && state.rideType === goal.vehicle) return null;
  const here = position(state);
  const nearby = [state.parked, ...state.fleet].filter(v => v.rideType === goal.vehicle)
    .sort((a, b) => distance(here, a) - distance(here, b))[0];
  return nearby ? { ...nearby, id: nearby.vehicleId || 'my-ride', name: types[nearby.rideType].name } : null;
}

// Recurring contacts suggest their least-played job. The same catalogue
// defines prerequisites, pay, route variants and what a reload will restore.
const suggestions = {
  pizzeria: ['produce', 'bakery', 'dinner'], delivery: ['mail'], gym: ['track', 'jump', 'ride'],
  courier: ['mail', 'posttour', 'cycle', 'lock'], 'quay-office': ['tide', 'truck'], lookout: ['dinner', 'flower'],
  'time-trial': ['skate', 'arcade'], 'tea-kiosk': ['cafe', 'glasses'], 'photo-board': ['portrait', 'birds', 'moto', 'voices'],
  cinema: ['film', 'van', 'tour'], 'flea-market': ['market-hunt', 'treasure', 'lost-dog', 'relay'],
  park: ['green', 'walk', 'flower', 'cat', 'sweep'], station: ['taxi', 'guide', 'umbrella'],
  construction: ['truck'], garage: ['garage', 'perimeter'], market: ['produce', 'sweep'],
  beach: ['fish', 'medevac'], airport: ['panorama', 'medevac'], 'dog-owner': ['walk', 'lost-dog'],
  toni: ['notice', 'market-hunt'], rosa: ['glasses', 'umbrella'], coach: ['track', 'ball'], reading: ['glasses'],
  'play-child': ['kite'], 'sand-child': ['kite', 'paper'], 'court-child': ['ball'], 'green-child': ['paper', 'ball']
};
export function jobForPerson(state, actor) {
  if (state.profession?.active || state.activities.active || state.trialIndex !== null || actor.animal) return null;
  const choices = suggestions[actor.id] ?? suggestions[actor.roomKind] ?? suggestions[actor.id?.replace(/-parent$/, '-child')];
  if (!choices) return null;
  const options = activityList(state);
  const count = id => state.activities.counts[id] ?? 0;
  return choices.map(id => options.find(row => row.id === id && !row.disabled)).filter(Boolean)
    .sort((a, b) => count(a.id) - count(b.id))[0] ?? null;
}
export function teachContact(state, actor, name) {
  const contacts = state.journal.contacts;
  const role = actor.role || actor.venue || 'Bekanntschaft';
  const known = contacts.findIndex(c => c.id ? c.id === actor.id : c.name === name && c.role === role);
  if (known >= 0) contacts.splice(known, 1);
  const spot = state.interior ? position(state) : actor;
  contacts.push({ id: actor.id, name, role, place: destination(spot, name) });
  if (contacts.length > 64) contacts.shift();
}
export function foodFor(state) {
  const room = roomFor(state);
  if (room?.food && distance(state, room.food) < 2.9) return room.kind;
  if (!room && !state.interior && !state.busRide && !state.onTrain && !state.inCar && !state.onRoof && !state.climb &&
      Math.hypot(state.x - 27.7, state.z - 9.8) < 3.35) return 'cart';
  return null;
}
const menus={
  cart:[['Orangenlimonade',3,14,true],['Grapefruit-Slush',5,22,true]],
  cafe:[['Eistee',4,16,true],['Zimtschnecke',6,27]],
  pizzeria:[['Pizzastück',8,25],['Pizza Westkai',14,65]],
  other:[['Sandwich',5,18],['Nudelschale',9,35],['Tagesmenü',16,72]]
};
export const kitchenOpen=(kind,hour)=>!!kind && (kind==='pizzeria'||hour>=6 && hour<23);
export function foodMenu(s){
  const kind=foodFor(s);
  if(!kitchenOpen(kind,s.hour))return [];
  return [...(menus[kind]||menus.other),['Mineralwasser',2,4,true]].map(([title,base,life,drink=false],index)=>{
    const price=shopPrice(s,base);
    const full=s.health>=100 && (drink?s.life.drink:s.life.food)>=99&&!legInjury(s);
    return {title,price,base,life,drink,index,favourite:s.districtLife?.favourites?.[kind]===index,
      points:drink?65:42+life,full,available:!full && s.money>=price};
  });
}
export function orderFood(s,title){
  const dish=foodMenu(s).find(item=>item.title===title && item.available);
  if(!dish)return false;
  s.money-=dish.price;
  s.health=Math.min(100,s.health+dish.life);
  eat(s,dish.drink,dish.points);
  if(s.districtLife)(s.districtLife.favourites??={})[foodFor(s)]=dish.index;
  s.emotion={name:'happy',since:s.time};
  return true;
}

export function sampleFood(s,title){
  const dish=foodMenu(s).find(item=>item.title===title);
  return dish?taste(s,title,dish.drink?'drink':'food'):'';
}

const apps = [
  ['map','Karte'], ['missions','Missionen'], ['messages','Nachrichten'], ['arcade','Handyspiele'], ['inventory','Inventar'],
  ['calls','Anrufe'], ['contacts','Kontakte'], ['friends','Freunde'], ['coop','Zusammenspielen'], ['radio','Wellenfunk'], ['sidegames','Minispiele'],
  ['locations','Orte'], ['neighbourhood','Quartiere'], ['voyage','Lichtbrück'], ['discover','Inselbahn'], ['taxi','Taxi'],
  ['walks','Streifzüge'], ['journeys','Fahrschule'], ['police','Polizei'], ['coast','Küstenwache'], ['careers','Karriere'],
  ['home','Wohnung'], ['wardrobe','Kleidung'], ['garage','Garage'], ['guide','Spielhilfe'], ['settings','Einstellungen'],
  ['save','Speichern']
];
// Keep the main eight within thumb reach. The title of an app stays the
// same on every page and the back arrow returns to the group it came from.
export const phonePages=[
  ['Start',['map','missions','messages','taxi','inventory','police','calls','radio']],
  ['Stadt',['locations','neighbourhood','discover','voyage','journeys','coast','walks','careers']],
  ['Freizeit',['coop','arcade','sidegames','friends','contacts','photos','passport']],
  ['Ich',['home','garage','wardrobe','guide','settings','save']]
];
const titles = { 'car-dealer':'Autohändler', phone: 'Handy', metro:'Fahrziel wählen', railway:'Hochbahn L', profession:'Beruf', trip:'Anfahrt', hoops:'Basketball', food: 'Speisekarte', 'high-street':'Laden', venue: 'Freizeit', passport: 'Stadtpass', photos: 'Fotoalbum', bus: 'Stadtbus',
  signal:'Kassenpult',gardens:'Gartenbuch', standing:'Dein Ruf',market: 'Markt', stash:'Versteck',sideplay:'Inselspiele',lift:'Aufzug', kitchen:'Meine Küche',books:'Buchladen Fina',
  ...Object.fromEntries(apps.map(([id, title]) => [id, title])) };

const handsetPanels=new Set(['phone','arcade','coop','contacts','messages','police','discover','save','calls','profession','radio','missions','careers','trip','standing']);
export function isPhonePanel(kind){return handsetPanels.has(kind);}
export function createPhone(ctx) {
  const { state, world, prefs, save, done, say, refresh, applySettings, pause, restore, manualSave, backupInfo } = ctx;
  const menu = el('menu'), body = el('menu-body'), back = el('menu-back'), heading = el('menu-heading');
  const status = el('menu-message');
  const returnLink=menu.querySelector('.dialog-return');
  let phoneMotion;
  function endLift(){
    phoneMotion?.cancel();
    phoneMotion=null;
    if(returnLink.hasAttribute('popover')){
      if(returnLink.matches(':popover-open'))returnLink.hidePopover();
      returnLink.removeAttribute('popover');
    }
  }
  function raiseHandset(){
    if(!menu.animate||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    // Transforms make fixed descendants move with the phone. Keep the study
    // link in the top layer for the lift, or only move the contents.
    const overlay=getComputedStyle(returnLink).position==='fixed'&&typeof returnLink.showPopover==='function';
    if(overlay){
      returnLink.setAttribute('popover','manual');
      returnLink.showPopover();
    }
    phoneMotion=(overlay?menu:body).animate([{transform:'translateY(108%)',opacity:.28},{transform:'translateY(0)',opacity:1}],
      {duration:335,easing:'cubic-bezier(.16,.82,.22,1)'});
    phoneMotion.onfinish=event=>{if(event.target===phoneMotion)endLift();};
  }
  enableMenuTaps(menu);
  menu.addEventListener('click',event=>{
    const target=event.target.closest?.('button,summary');
    if(!target||target.disabled)return;
    if(target.matches('button.job-stop'))ctx.effect?.('work-stop',target.dataset.order);
    else if(target.matches('.shift-tab,.job-tile,.mission-lead,.mission-tile,.shift-info summary,.duty-heading,[data-app=profession]'))
      ctx.effect?.('work-page');
  },true);
  let current = '', origin, dispose, lastMap, messageId, arcadeTrack, missionBack;
  const panel = (name, payload) => open(name, null, payload);
  const message = text => {
    clearTimeout(messageId);
    status.textContent = text;
    status.hidden = false;
    messageId = setTimeout(() => { status.hidden = true; }, 3500);
  };
  function close() {
    if (!menu.open) return;
    menu.close();
    // The native close event arrives on a later task. Resume now so it cannot
    // clear a new key press or a flight control already held after dismissing.
    finishClose();
  }
  function changed(text) {
    if (!save()) message('Speicher nicht verfügbar. Die Änderung gilt für diese Runde.');
    else if (text) message(text);
    refresh();
  }
  function target(point, label) {
    state.fuelStop=null;
    const current = getObjective(state);
    const onMission = point && current && point.id === current.id && distance(point, current) < 0.1;
    state.journal.waypoint = point && !onMission ? destination(point, label || point.name) : null;
    changed();
    close();
  }
  function routeButton(p, label = 'Route') {
    return button(label, () => target(p), 'pin');
  }
  const tools = {state,body,node,button,line,section,caption,message,changed,done,close,routeButton,panel,heading,objective:()=>getObjective(state)};
  const extras = createExtras({...tools,changeGear:ctx.changeGear,chooseAction:ctx.chooseAction});
  const careers = () => {
    const kit={...tools,prefs,picture:workIcon,fillPictures,speak:ctx.speak,stopVoice:ctx.stopVoice,
      reveal:(card,toggle)=>revealBrief(body,card,toggle)};
    renderCareers({...kit,listen:(text,who,label)=>voiceNote(kit,text,who,label)});
    dispose=()=>ctx.stopVoice?.();
  };
  const journeys = tab => renderJourneys(tools,tab);
  const coast = tab => renderCoast(tools,tab);
  const radio = tab => {
    const receiver={...tools,prefs,radio:ctx.radio,records:ctx.records,applySettings};
    renderRadio(receiver,tab);
    dispose=()=>receiver.leaveRoom?.();
  };
  const friends = () => renderDistrictLife(state,tools);
  function reputation(){
    const score=trustScore(state),rank=trustBenefit(state);
    const overview=node('section',null,'standing-overview');
    const title=node('strong',standing(state));
    title.append(node('b',score+' SC'));
    const meter=node('meter');
    meter.min=0;
    meter.max=100;
    meter.value=score;
    meter.setAttribute('aria-label','Social Credits');
    overview.append(title,meter);
    const perk=node('div');
    perk.append(gearArt(rank.icon),node('span',rank.label));
    overview.append(perk);
    if(score<100)overview.append(node('small','Noch '+(rank.next-score)+' bis '+rank.next+' SC · '+rank.benefit));
    body.append(overview);
    const add=(picture,label,detail,action)=>{
      const row=line(label,detail,action);
      row.classList.add('standing-task');
      row.prepend(picture);
      body.append(row);
    };
    const canHelp=state.film?.scene==='free'&&!state.jail&&!state.detained&&!state.customCast&&!state.stars&&!state.arrest;
    if(canHelp){
      const origin=position(state);
      const active=favourRoute(state);
      if(active)add(gearArt('heart'),'Offener Gefallen',active.name,routeButton(active));
      const pair=nearestDispute(state,origin);
      if(pair){
        const nearby=!state.interior&&pair.distance<3.6;
        add(workIcon('talk'),'Streit schlichten · +6',pair.name+' · '+pair.reason,
          nearby?node('small',state.inCar?'Aussteigen':'Vor Ort','standing-here'):routeButton(pair));
      }
      const stage=state.districtLife.project.stage;
      const goal=byShelf(state)?button('Regal',()=>panel('friends','project'),'book'):routeButton(bookGoal);
      add(gearArt('book'),stage===3?'Büchertausch':'Tauschregal · '+stage+'/3',
        stage===3?'Nordbahnhof · Lesen und zurückgeben':'Nordbahnhof · +2 je Schritt',goal);
    }else{
      body.append(caption(state.stars?'Erst die Fahndung abschütteln.':'Im freien Spiel findest du hier Aufgaben im Viertel.'));
    }
    add(gearArt('heart'),'Freunde','Besuche und Gefallen',button('Öffnen',()=>panel('friends'),'phone'));
  }
  function lift() {
    const b=buildingFor(state.interior||state.onRoof),floors=towerFloors(b);
    const level=state.onRoof?-1:Number(state.unit.split(':')[1])||0;
    const grid=node('div',null,'lift-grid');
    body.append(section(b.name),caption(state.onRoof?'Dachterrasse':level ? 'Etage '+level+' · '+(b.kind==='office'?'Büros':'Wohnungen')+' '+level+'01–'+level+'03' : 'Erdgeschoss · Empfang'));
    if(!state.onRoof&&roofLanding(b)){
      body.append(button('Dach · Fallschirm · '+Math.round(b.h)+' m',()=>{
        if(beginLift(state,'roof')){close();done();}
      },'up','primary'));
    }
    body.append(grid);
    for(let n=0;n<=floors;n++) {
      const pick=button(n?String(n):'EG',()=>{
        if(!beginLift(state,n)) { message('Geh zum Aufzug, um die Etage zu wechseln.');return; }
        close();
        done();
      });
      pick.disabled=n===level;
      pick.setAttribute('aria-label', n?'Etage '+n:'Erdgeschoss');
      grid.append(pick);
    }
    body.append(caption('Die Türen sind links im Treppenhaus nummeriert. Auf jeder Etage führt dich die Treppe rechts zur nächsten.'));
  }
  let homePage=0;
  function phone() {
    const s = activitySummary(state);
    // The phone uses one static frame. Browsing the apps must never start
    // the title clock again or store a second copy of the active route.
    const pin=drivingWaypoint(state);
    const place=pin&&mapScenes(state).find(p=>p.id===pin.id&&distance(p,pin)<.1);
    const wallpaper=node('canvas',null,'phone-wallpaper');
    wallpaper.setAttribute('aria-hidden','true');
    const fallback=state.rating!=='brutal'?'moon':inOpening(state)?'vault':
      state.film.scene==='inver'?'drive':state.film.scene==='landing'?'flight':
      isAcross(position(state))?'spire':'market';
    wallpaper.dataset.scene=place?.scene||fallback;
    placeStill(wallpaper,wallpaper.dataset.scene);
    menu.prepend(wallpaper);
    const openPlaces=button('',()=>panel('map',{showPlaces:true,id:place?.id}),'pin','phone-place');
    const label=node('span',place?.name||'Schauplätze');
    if(place)label.append(node('span',' · '+formatDistance(position(state),place),'phone-gap'));
    openPlaces.append(label);
    openPlaces.setAttribute('aria-label',place?'Route nach '+label.textContent:'Schauplätze');
    heading.after(openPlaces);
    dispose=()=>{
      openPlaces.remove();
      wallpaper.remove();
      wallpaper.width=wallpaper.height=0;
    };
    if (ctx.saveFailed) body.append(line('Speichern pausiert', 'Exportiere deinen Stand vor dem Verlassen.',
      button('Zur Sicherung', () => panel('save'), 'save', 'gold')));
    const bar = node('div', null, 'phone-intro');
    const account = node('div',null,'phone-account');
    account.append(node('span','KAI 03','phone-wordmark'),node('strong', s.rank + ' · ' + s.xp + ' XP'));
    const rewards = awards(state).filter(a => a.ready && !a.claimed).length;
    const jobs=['profession','free','pay','end'].includes(state.film.scene)&&!state.jail;
    if(jobs){
      const shift=button('Beruf',()=>panel('profession'));
      shift.dataset.app='profession';
      shift.prepend(pocketLogo('profession'));
      account.append(node('span','Tag '+state.day,'phone-day'));
      bar.append(account,shift);
    }else bar.append(account, node('span', 'Tag ' + state.day, 'phone-day'));
    body.append(bar);
    const strip=node('nav', null, 'app-switch');
    strip.setAttribute('aria-label','App-Gruppen');
    const grid=node('div',null,'app-grid');
    grid.setAttribute('role','group');
    const showGroup=index=>{
      homePage=index;
      const [title,ids]=phonePages[index];
      strip.querySelectorAll('button').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)));
      grid.setAttribute('aria-label',title);
      grid.replaceChildren();
      for(const id of ids){
        const tile=button('',()=>panel(id),null,'app-button');
        tile.dataset.app=id;
        const name=id==='photos'?'Fotoalbum':id==='passport'?'Stadtpass':titles[id];
        tile.append(pocketLogo(id),node('span',id==='coop'?'Team':name));
        if(id==='coop'){
          const locked=!ctx.coop?.available();
          tile.classList.toggle('is-locked',locked);
          tile.title=locked?'Zusammenspielen · Noch gesperrt':name;
          tile.setAttribute('aria-label','Team · '+tile.title);
        }
        if(id==='missions'&&state.activities.offer&&!activitiesOnHold(state)||id==='passport'&&rewards)tile.classList.add('pending');
        if(id==='passport'&&rewards)tile.title=rewards+' Prämien verfügbar';
        grid.append(tile);
      }
    };
    phonePages.forEach(([title],i)=>{
      const b=button(title,()=>showGroup(i));
      b.dataset.appGroup=String(i);
      if(title==='Freizeit'&&rewards)b.classList.add('prize');
      strip.append(b);
    });
    let swiping;
    grid.addEventListener('touchstart',e=>{
      swiping=e.touches.length===1?e.touches[0]:null;
    },{passive:true});
    grid.addEventListener('touchend',e=>{
      if(!swiping||!e.changedTouches.length)return;
      const delta=e.changedTouches[0].clientX-swiping.clientX;
      const rise=e.changedTouches[0].clientY-swiping.clientY;
      swiping=null;
      if(Math.abs(delta)>55&&Math.abs(delta)>Math.abs(rise)*1.6){
        if(e.cancelable)e.preventDefault();
        showGroup((homePage+phonePages.length-Math.sign(delta))%phonePages.length);
      }
    },{passive:false});
    body.append(strip,grid);
    showGroup(homePage);
    const goal = getObjective(state);
    if (goal) body.append(line(goal.label, (goal.name || 'Ziel') + ' · ' + routeDistance(position(state), goal), button('Zeigen', () => panel('map', goal))));
  }

  function passport() {
    const goals = awards(state);
    body.append(line('Deine Prämien', goals.filter(a=>a.claimed).length + '/' + goals.length + ' abgeholt · Guthaben $' + state.money,
      button('Fototour', () => panel('photos'), 'camera')));
    const post = postProgress(state);
    body.append(line('Quartierpost · Runde ' + post.round, post.delivered + ' von ' + post.total + ' Adressen beliefert',
      button('Posttour', () => panel('missions', state.activities.active?.id === 'posttour' ? 'Aktiv' : 'Aufträge'), 'flag')));
    for (const a of goals.sort((a, b) => Number(b.ready && !b.claimed) - Number(a.ready && !a.claimed))) {
      let control = node('small', a.claimed ? '✓ Erhalten' : a.progress + '/' + a.goal);
      if (a.ready && !a.claimed) control = button('+$' + a.reward + ' abholen', () => {
        if (redeem(state, a.id)) { panel('passport'); changed(a.name + ' · +$' + a.reward); }
      }, null, 'gold');
      body.append(line(a.name, a.task + (a.claimed ? '' : ' · $' + a.reward), control));
    }
  }

  function photos() {
    const stop = photoStop(state), count = state.pass.stamps.length;
    const snap = button('Foto machen', () => { close(); ctx.takePhoto(); }, 'camera', 'gold');
    snap.disabled = state.aiming || state.time - state.lastShot < 1;
    body.append(line('Fototour · ' + count + '/' + photoSpots.length,
      snap.disabled ? 'Verlasse zuerst die Zielansicht.' : stop ? 'Motiv in der Nähe · ' + stop.title :
        'Fotografiere eine Szene mit Z oder der Fototaste. Nur die Spielwelt wird aufgenommen.', snap));
    const gallery = node('div', null, 'album-grid');
    const visible = ctx.album.filter(p => state.rating === 'brutal' || p.mode === 'friendly');
    for (const p of [...visible].reverse()) {
      const frame = node('figure');
      const img = node('img');
      img.alt = p.title;
      img.src = p.image;
      if (gallery.childElementCount > 1) img.loading = 'lazy';
      const label = node('figcaption');
      label.append(node('strong', p.title), node('small', p.when));
      frame.append(img, label);
      gallery.append(frame);
    }
    if (gallery.children.length) body.append(gallery);
    body.append(caption('Die letzten ' + ALBUM_LIMIT + ' Bilder bleiben in diesem Browser. Ein manueller Spielstand ändert das Album nicht.'));
    body.append(line('Zwei Fototouren', 'Fotografiere die Orte im Freien. Die Stempel bleiben, auch wenn ältere Bilder aus dem Album fallen.', button('Stadtpass', () => panel('passport'), 'ticket')));
    const nearby = isAcross(state) ? 1 : 0;
    for (const tour of [nearby, 1 - nearby]) {
      const count = photoProgress(state, tour);
      body.append(line(tour ? 'Lichtbrück & Himmelsgrat' : 'Westkai', count + '/12 Motive · $' + (tour ? 120 : 75)));
      for (const p of photoSpots) if (p.tour === tour) body.append(line(p.title, p.name,
        state.pass.stamps.includes(p.id) ? node('small', '✓') : routeButton(p)));
    }
  }

  function cityMap(center) {
    const here = {...position(state),time:state.time,railOffset:state.railOffset};
    const mapLimit=state.swimming||state.inCar&&['boat','jetski'].includes(state.rideType)?SEA_LIMIT:WORLD_LIMIT;
    const categories = {Quartiere:'quarter',Metro:'metro',Inselbahn:'train',Untergrund:'passage',Minispiele:'game',Stadtleben:'civic',Natur:'nature',Küstenwache:'coast','Läden & Freizeit':'workshops',Werkhof:'roadwork'};
    const scenes=mapScenes(state),stills=new Map();
    const showPlaces=center?.showPlaces;
    if(showPlaces)center=scenes.find(p=>p.id===center.id);
    const roadwork=repairs.filter(p=>state.atlas.daily[p.id]!==state.day);
    const leisure=[...landings.map(p=>({...p,alias:'Fähre Schiff Anleger Boot Seefahrt'})),
      {...fairSite(state),id:'moving-market',name:'Wandermarkt · '+fairSite(state).name},
      ...views.map(v=>({...v.site,alias:'Aussicht Ansichtskarte',name:v.title+' · '+v.site.name}))];
    Object.assign(categories,{Lichtbrück:'licht',Parkliga:'parks',Gärten:'gardens',Tankstellen:'pump',Streifzüge:'walks'});
    const dispatch=state.rating==='brutal'&&state.film.scene==='free'?operations.map(operationPoint):[];
    if(dispatch.length)categories.Sperrfeuer='operations';
    const pilotPins=state.voyage.foundCase?[{...compass,alias:'Komet Höhenrettung Rettungsgurt Magnetseil Superheld Flugschule'}]:[];
    const plots=gardens.map(p=>({...p,name:crops[gardenPhase(state,p).crop].name+' · '+p.name}));
    const market=[...plots,...kitchens];
    const otherShore=[westMapLabels[0],...pilotPins,...travelPins,...parkSites,...market,...descentPins,...buildingDirectory('licht')];
    const nearbyPins=()=>layer==='metro'?metroStops:layer==='scenes'?scenes:layer==='operations'?dispatch:layer==='gardens'?market:layer==='parks'?parkSites:layer==='licht'?otherShore:layer==='workshops'?[carDealer,...workshops]:layer==='roadwork'?roadwork:layer==='pump'?pumps:layer==='walks'?leisure:null;
    const coastPins=coastList(state).map(p=>({...p,id:'coast-'+p.id})).concat(strandGate,surfGates,divePins(state));
    let layer='';
    const wrapper = node('div', null, 'atlas'), tools = node('div', null, 'map-tools');
    const surface = node('div', null, 'map-surface');
    const canvas = node('canvas', null, 'district-map');
    canvas.width = 820;
    canvas.height = 690;
    canvas.setAttribute('role', 'img');
    const mapName='Stadtkarte mit Standort, Fahrzeug und aktiven Zielen';
    canvas.setAttribute('aria-label',mapName);
    let crew=ctx.coop?.positions?.();
    // The parked car has an action label rather than a building name.
    const objective=getObjective(state);
    const goal=objective&&!objective.name?{...objective,name:objective.id==='inver-car'?'Dein Wagen':objective.label||'Ziel'}:objective;
    if(center&&goal&&!center.name&&center.id===goal.id)center=goal;
    const scaleLabel = node('strong');
    let focus = center ? { x: center.x, z: center.z } : lastMap?.center;
    let zoom = center ? 3 : lastMap?.zoom ?? 1;
    const activePin=drivingWaypoint(state);
    let plotted, chosen = center?.name ? center : activePin, busLayer = false;
    const marks = [...dispatch];
    for (const id of [state.pizzaTarget, state.courierTarget, state.trialIndex === null && state.activities.active?.steps[state.activities.active.index]?.place]) {
      if (id && goal?.id !== id && placeById(id)) marks.push(placeById(id));
    }
    for (const v of state.fleet) if (['boat', 'helicopter', 'plane'].includes(v.rideType)) {
      marks.push({ ...v, kind: 'car', name: types[v.rideType].name, id: v.vehicleId });
    }
    const directory = node('div', null, 'map-list');
    const pick = node('div', null, 'map-selection');
    function draw() {
      scaleLabel.textContent = Number(zoom.toFixed(1)) + '×';
      const markers = nearbyPins() || (layer==='coast' ? coastPins : busLayer ? busStops : zoom >= 2.5 ? [...marks, ...busStops] : marks);
      plotted = drawDistrictMap(canvas, here, chosen || goal, { zoom, center: focus, route: goal, markers,layer,crew });
      const people=!layer&&crew?.length?' · Team · '+crew.map(p=>p.name).join(', '):'';
      canvas.setAttribute('aria-label',mapName+people);
      lastMap = { zoom, center: focus };
    }
    const adjust = delta => {
      zoom = clamp(zoom + delta, 1, 9);
      if (zoom === 1) focus = undefined;
      else focus ??= { x: here.x, z: here.z };
      draw();
    };
    const less = button('', () => adjust(-1), 'minus');
    less.setAttribute('aria-label', 'Herauszoomen');
    const more = button('', () => adjust(1), 'add');
    more.setAttribute('aria-label', 'Hineinzoomen');
    const locate=button('Standort', () => {
      focus = { x: here.x, z: here.z };
      zoom = Math.max(2, zoom);
      draw();
    }, 'aim');
    tools.append(less, scaleLabel, more, locate);
    const home=buildingFor('b:-1:0:0');
    const goHome=button('Zuhause',()=>target({id:home.id,name:'Zuhause · '+home.name,...home.door}),'house');
    tools.append(goHome);
    for(const control of [locate,goHome]){
      control.title=control.textContent;
      control.setAttribute('aria-label',control.title);
      control.classList.add('map-shortcut');
    }
    const rides = [
      { ...state.parked, id: 'my-ride', name: vehicleTitle(state,state.parked,'Mein Fahrzeug · ' + types[state.rideType].name) },
      ...state.fleet.map(v => ({ ...v, id: v.vehicleId, name: vehicleTitle(state,v,types[v.rideType].name) })),
    ];
    const sights = places.filter(p => !p.id.startsWith('trial-')).map(p=>
      p.id==='cinema'?entranceFor(buildingFor('b:-1:6:landmark')):
      p.id==='home'?{...entranceFor(home),name:'Zuhause · '+home.name}:p).concat(jumpApproaches);
    const all = [...dispatch,goal,state.journal.waypoint,...rides,carDealer,homeGarage,technician,court,...metroStops,...sights,...streetGames.filter(g=>g.reward).map(g=>({...g,name:g.title})),...busStops,...state.journal.saved,...islandSites,...coastPins,...quarterPins,...workshops,...roadwork,...pumps,...leisure,westMapLabels[0],...pilotPins,...travelPins,...parkSites,...market,...descentPins].filter(Boolean);
    function select(point) {
      const scene=layer==='scenes'&&scenes.find(s=>s.id===point.id);
      if(scene)point=scene;
      chosen = goal&&point.id===goal.id&&distance(point,goal)<.1 ? goal : destination(point);
      pick.replaceChildren(node('strong', chosen.name + ' · ' + routeDistance(here, chosen)));
      if(scene){
        // Only replay clips that the regular film archive already offers.
        const clip=scene.movie&&availableFilms(state).find(c=>c.id===scene.movie);
        if(clip){
          const head=node('div',null,'scene-heading');
          const play=button('Film',()=>{close();ctx.replayClip(clip.id);},'display');
          play.setAttribute('aria-label',clip.title+' erneut ansehen');
          play.dataset.movie=clip.id;
          head.append(pick.firstChild,play);
          pick.append(head);
        }
        const note=node('p',scene.tip,'scene-tip');
        if(scene.status)note.prepend(node('b',scene.status+' · '));
        pick.append(note);
      }
      const actions = node('div', null, 'map-tools');
      actions.append(button('Route', () => target(chosen), 'pin', 'gold'), button('Merken', () => {
        remember(chosen);
      }, 'save'));
      if(isAcross(here)||isAcross(chosen)){
        const nav=navigationRoute(here,chosen);
        if(nav?.hint)pick.append(caption((nav.rail?nav.rail.from.name+' · ':'')+nav.hint));
        actions.append(button('Reiseplan',()=>{
          state.journal.waypoint=chosen===goal?null:destination(chosen);
          changed();
          panel(nav?.rail?'railway':'voyage');
        },'bus'));
      }else actions.append(button('Reiseplan',()=>panel('trip',{goal:chosen,from:'map'}),'bus'));
      pick.append(actions);
      draw();
      if(layer==='scenes'){
        for(const row of list.querySelectorAll('[data-place]'))row.setAttribute('aria-pressed',String(row.dataset.place===scene?.id));
        list.querySelector('[aria-pressed="true"]')?.scrollIntoView({block:'nearest',inline:'nearest'});
      }
    }
    const points = new Map();
    let start, moved, startDistance = 0, startZoom = zoom;
    const local = event => {
      const box = canvas.getBoundingClientRect();
      return { x: (event.clientX - box.left) * canvas.width / box.width, y: (event.clientY - box.top) * canvas.height / box.height };
    };
    const gap = () => {
      const [a, b] = [...points.values()];
      return Math.hypot(a.x - b.x, a.y - b.y);
    };
    canvas.addEventListener('pointerdown', event => {
      if (event.button !== 0) return;
      const p = local(event);
      canvas.setPointerCapture(event.pointerId);
      points.set(event.pointerId, p);
      if (points.size === 1) { start = p; moved = false; }
      if (points.size === 2) { startDistance = Math.max(1, gap()); startZoom = zoom; moved = true; }
    });
    canvas.addEventListener('pointermove', event => {
      if (!points.has(event.pointerId)) return;
      const previous = points.get(event.pointerId);
      const p = local(event);
      points.set(event.pointerId, p);
      if (points.size === 2) {
        zoom = clamp(startZoom * gap() / startDistance, 1, 9);
        focus ??= plotted.toPoint(canvas.width / 2, canvas.height / 2);
        draw();
      } else if (moved || Math.hypot(p.x - start.x, p.y - start.y) > 7) {
        moved = true;
        if (zoom <= 1) return;
        const c = plotted.toPoint(canvas.width / 2, canvas.height / 2);
        focus = { x: clamp(c.x - (p.x - previous.x) / plotted.scale, -mapLimit, mapLimit),
          z: clamp(c.z + (p.y - previous.y) / plotted.scale, -mapLimit, mapLimit) };
        draw();
      }
    });
    canvas.addEventListener('pointerup', event => {
      points.delete(event.pointerId);
      if (moved || points.size) return;
      const pt = local(event), worldPoint = plotted.toPoint(pt.x, pt.y);
      const pin = plotted.at(pt.x, pt.y);
      if (pin) { select(pin); return; }
      const door = zoom > 1.5 && entranceAt(worldPoint.x, worldPoint.z);
      const nearest = [...(nearbyPins()??(busLayer?busStops:all))].sort((a, b) => distance(worldPoint, a) - distance(worldPoint, b))[0];
      if(!nearest)return;
      if (door && distance(worldPoint, nearest) * plotted.scale > 8) select(door);
      else if (distance(worldPoint, nearest) * plotted.scale < 18) select(nearest);
      else if (Math.abs(worldPoint.x)<mapLimit && Math.abs(worldPoint.z)<mapLimit) {
        select({ id: 'custom', x: worldPoint.x, z: worldPoint.z, name: 'Markierung ' + Math.round(worldPoint.x) + ' / ' + Math.round(worldPoint.z) });
      }
    });
    canvas.addEventListener('pointercancel', e => { moved = true; points.delete(e.pointerId); });
    canvas.addEventListener('wheel', e => { e.preventDefault(); adjust(e.deltaY < 0 ? 0.5 : -0.5); }, { passive: false });
    const legend=node('small',null,'travel-legend');
    surface.append(canvas, tools,legend);
    if (goal) directory.append(line(goal.label, goal.name + ' · ' + routeDistance(here, goal),
      button('Ziel', () => { focus = { x: goal.x, z: goal.z }; zoom = 3; select(goal); })));
    if (state.fuelStop) directory.append(button('Tankstopp beenden',()=>{
      state.fuelStop=null;changed();close();
    },'close'));
    else if (state.journal.waypoint) directory.append(button('Wegpunkt entfernen', () => target(null), 'close'));
    if (onward) directory.append(button('Weiter nach '+onward.name,()=>panel('trip',{goal:onward,from:'map'}),'bus'));
    directory.append(pick);
    const search = node('input', null, 'map-search');
    search.type = 'search';
    const fields = node('div', null, 'map-fields');
    const category = node('select', null, 'map-search');
    category.setAttribute('aria-label', 'Kartenfilter');
    for (const name of ['Alle','Schauplätze','Gebäude','Fahrzeuge','Stadtbus','Fototour','Gemerkt',...Object.keys(categories)]) category.append(node('option', name));
    const showcase=button('Schauplätze',()=>{
      category.value=layer==='scenes'?'Alle':'Schauplätze';
      search.value='';
      filters();
    },'camera','show-scenes');
    tools.append(showcase);
    fields.append(search, category);
    const list = node('div', null, 'location-list');
    const normalize = value => value.toLocaleLowerCase('de').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ß/g,'ss');
    const aliases={
      cinema:'kino cinema film lichtspielhaus', museum:'ausstellung galerie museum kunst', bank:'tresor bank',
      hospital:'spital klinik krankenhaus arzt hospital', clinic:'spital klinik krankenhaus arzt hospital',
      nightMarket:'schwarzmarkt nachtmarkt nela laden waffen munition bahnbrücke brücke gleise messing nebel', fair:'freizeitpark vergnügungspark riesenrad achterbahn looping möwenflug feuerfuchs nachtsturz amusement park rollercoaster erlebnispark abenteuerpark',
      restaurant:'essen trinken wasser proviant', pizzeria:'pizza essen trinken wasser proviant',cafe:'cafe essen trinken wasser',
      station:'bahnhof zug schiene bahn',mall:'einkaufszentrum shopping laden',police:'polizei revier wache',
      justice:'gericht gefangnis haft zelle polizei knast', airport:'flughafen flugzeug startbahn',gym:'fitness training sport',
      [home.id]:'zuhause wohnung heim kuche heimweg daheim casa',
    };
    function filters() {
      legend.textContent=category.value==='Schauplätze'?'Wähle ein Titelbild für Hinweise und eine Route zum Schauplatz.':
        category.value==='Metro'?'M · Station wählen und zu Fuss zum Eingang. Die Fahrt ist kostenlos.':
        category.value==='Sperrfeuer'?'Blitz · Einsatz vor Ort zu Fuss starten, sobald die Fahndung vorbei ist.':
        'Filter · '+category.value+'   /   H Stadtbus · L Hochbahn · Türkis für Fahrten';
      const newLayer=category.value==='Schauplätze'?'scenes':categories[category.value] || '';
      showcase.setAttribute('aria-pressed',String(newLayer==='scenes'));
      search.placeholder=newLayer==='scenes'?'Ort, Aktion':'Ort, Haus, Fahrzeug';
      search.setAttribute('aria-label',search.placeholder);
      wrapper.classList.toggle('has-scenes',newLayer==='scenes');
      if (busLayer !== (category.value === 'Stadtbus') || newLayer!==layer) {
        if(newLayer==='scenes'||layer==='scenes'){
          focus=undefined;zoom=1;
          chosen=activePin;
          pick.replaceChildren();
        }
        busLayer=category.value==='Stadtbus'; layer=newLayer; draw();
      }
      const query=normalize(search.value).trim();
      const terms = query.split(/\s+/).filter(Boolean);
      const filtered=layer==='quarter' ? quarterPins : layer==='coast' ? coastPins : layer && islandSites.filter(p=>layer==='nature' ? ['peak','forest'].includes(p.kind) :
        layer==='civic' ? ['hospital','bank','nightMarket','museum','justice','customs','clinic','fair','airport','home'].includes(p.kind) : layer===p.kind);
      const source = nearbyPins() || filtered || (category.value === 'Gebäude' ? buildingDirectory('all') : category.value === 'Fahrzeuge' ? [carDealer,...rides] :
        category.value === 'Fototour' ? photoSpots.map(p => ({ ...p, name: p.title + ' · ' + p.name })) :
        busLayer ? busStops : category.value === 'Gemerkt' ? state.journal.saved : terms.length ? [...all, ...parkingSpaces(), ...buildingDirectory('all'), ...scenes] : all);
      const seen=new Set();
      const shown = source.filter(p => {
        if (p.id && seen.has(p.id)) return false;
        const name=normalize([p.name,p.district,p.alias,aliases[p.id],aliases[p.kind]].filter(Boolean).join(' ')).replace(/ß/g,'ss');
        if(!terms.every(term => name.includes(term)||name.includes(term.replace(/([aou])e/g,'$1'))))return false;
        if(p.id)seen.add(p.id);
        return true;
      }).sort((a,b)=>matchRank(a)-matchRank(b)||(layer==='scenes'?0:priority(a)-priority(b)||distance(here,a)-distance(here,b)));
      function matchRank(p){
        if(!query)return 0;
        const label=normalize(p.name||'');
        return label===query?0:label.startsWith(query)?1:2;
      }
      function priority(p){
        if(p.id&&activePin?.id===p.id)return 0;
        if(p.id&&goal?.id===p.id)return 1;
        return 2;
      }
      list.replaceChildren();
      list.scrollTop=list.scrollLeft=0;
      let count = 0;
      function batch() {
        const next = Math.min(shown.length, count + 24);
        for (; count < next; count++) {
          const p = shown[count];
          if(layer==='scenes'){
            const row=button('',()=>{
              focus={x:p.x,z:p.z};zoom=3;
              select(p);
            },null,'place-button scene-button');
            row.dataset.place=p.id;
            row.setAttribute('aria-label',p.name+' · '+p.action);
            row.setAttribute('aria-pressed',String(chosen?.id===p.id));
            if(!stills.has(p.scene)){
              const picture=node('canvas');
              picture.setAttribute('aria-hidden','true');
              placeStill(picture,p.scene);
              stills.set(p.scene,picture);
            }
            const copy=node('span');
            copy.append(node('strong',p.name),node('span',p.action));
            row.append(stills.get(p.scene),copy);
            list.append(row);
            continue;
          }
          const b = button(p.name, () => target(p), p.kind==='operation'?'aim':p.kind === 'bus' ? 'bus' : p.id?.startsWith('b:') ? 'house' : p.rideType ? 'car' : 'pin', 'place-button');
          const rank=priority(p);
          if(rank<2)b.setAttribute('aria-current','location');
          b.append(node('small',(rank===0?'Route · ':rank===1?'Ziel · ':'')+formatDistance(here,p)));
          list.append(b);
        }
        if (count < shown.length) {
          const more = button('Weitere zeigen · ' + count + ' von ' + shown.length, () => { more.remove(); batch(); }, 'add');
          list.append(more);
        }
      }
      batch();
      if (!shown.length) list.append(caption(category.value === 'Gemerkt' && !terms.length ? 'Tippe auf die Karte und dann auf „Merken“.' : 'Kein Treffer. Probiere einen anderen Namen oder Filter.'));
    }
    if(showPlaces)category.value='Schauplätze';
    filters();
    search.addEventListener('input', filters);
    category.addEventListener('change', filters);
    directory.append(fields, list);
    wrapper.append(surface, directory);
    body.append(wrapper);
    // CSS constrains the available height in landscape. Keep the map's
    // projection, labels and hit targets isotropic through a rotation.
    function fitChart(w,h){
      if(!(w>0&&h>0))return false;
      const density=clamp(w/440,1.2,1.5);
      const width=Math.round(w*density),height=Math.round(h*density);
      if(canvas.width===width&&canvas.height===height)return false;
      canvas.width=width;
      canvas.height=height;
      points.clear();
      moved=true;
      return true;
    }
    fitChart(canvas.clientWidth,canvas.clientHeight);
    if(globalThis.ResizeObserver){
      const observer=new ResizeObserver(([entry])=>{
        const {width,height}=entry.contentRect;
        if(fitChart(width,height))draw();
      });
      observer.observe(canvas);
      dispose=()=>observer.disconnect();
    }
    if(crew){
      // The local simulation pauses on the map. Only redraw on peer motion.
      const detach=dispose;
      const refresh=setInterval(()=>{
        const next=ctx.coop.positions();
        if(!next)clearInterval(refresh);
        if(!layer&&(!next||next.length!==crew.length||next.some((p,i)=>
            p.id!==crew[i].id||distance(p,crew[i])>.5))){
          crew=next;
          draw();
        }else if(layer)crew=next;
      },500);
      dispose=()=>{clearInterval(refresh);detach?.();};
    }
    if(showPlaces&&center){
      focus={x:center.x,z:center.z};zoom=3;
      select(center);
    }
    else if (chosen) select(chosen);
    else {
      if(!showPlaces)pick.append(caption('Ort antippen oder zum Eingang eines Gebäudes zoomen.'));
      draw();
    }
  }

  function takeJob(job) {
    if(activitiesOnHold(state))return panel('missions');
    if(state.ferry||state.crossing||state.swing){message('Starte nach der Ankunft.');return;}
    if (state.profession?.active && !state.activities.active) { message('Beende zuerst deinen Einsatz unter Beruf.'); return; }
    if (state.careers.active && !state.careers.active.paused) { message('Pausiere zuerst unter „Schichten“.'); return; }
    if (!job.action || !doActivity(state, job.action)) return;
    state.journal.waypoint = null;
    close();
    done();
  }
  function missions(selected) {
    const focus=missionFocus(state);
    if(selected?.notice)body.append(node('p',selected.notice,'brief-notice'));
    if(focus)renderFocus(tools,focus);
    if(state.jail)return;
    const story = filmCue(state), point = filmPoint(state);
    const opening=inOpening(state);
    const priority=story&&!opening&&!focus&&!['pay','end'].includes(state.film.scene);
    const onDuty=professionGoal(state);
    const onJob=['profession','free','pay','end'].includes(state.film.scene);
    const role=roles[state.profession.role]?.[0];
    const options=node('div',null,'brief-actions story-actions');
    if(story&&!focus&&state.film.scene!=='profession'){
      const goal=priority&&!point&&!state.interior&&getObjective(state);
      const destination=goal&&state.film.scene==='home'?{...goal,label:'Wohnung 101 · Marktgasse 17'}:goal;
      body.append(missionGuide(tools,{story,point:point||destination}));
      if(goal)options.append(button('Auf Karte',()=>panel('map',{...goal,fromMission:true}),'map','gold'));
    }
    const locker=lockerGoal(state);
    if(locker)body.append(line('Kleiderwechsel','Geh nach Hause. Öffne den Kleiderschrank und zieh unter „Outfits“ ein gesammeltes Set an.',
      state.interior===locker.id?node('small','Wohnung 101'):routeButton(locker,'Nach Hause')));
    if(onJob)body.append(missionGuide(tools,{role,onDuty}));
    const reels=node('div',null,'mission-reels');
    const clips=availableFilms(state);
    if(clips.length) {
      const reel=node('details',null,'story-reel');
      reel.append(node('summary','Filmarchiv · '+clips.length));
      for(const {id,title} of clips) {
        const play=button('Ansehen',()=>{close();ctx.replayClip(id);});
        play.setAttribute('aria-label',title+' ansehen');
        play.dataset.movie=id;
        reel.append(line(title,null,play));
      }
      reels.append(reel);
    }
    if(activitiesOnHold(state)){body.append(reels);return;}
    const compact=priority&&!selected&&!state.activities.active;
    if(compact)options.append(button('Weitere Aufträge',()=>panel('missions','Geschichte'),'flag'));
    if(options.childElementCount)body.append(options);
    if(compact){body.append(reels);return;}
    if(state.rating==='brutal'&&ctx.openOperation&&state.film.scene==='free'){
      const count=operations.filter(o=>state.operations?.[o.id]?.wins).length;
      const list=node('details',null,'story-reel');
      const stars=operations.reduce((n,o)=>n+stuntCount(state.operations?.[o.id]?.stunts),0);
      list.append(node('summary','Sperrfeuer · '+count+'/'+operations.length),
        caption(stars+'/'+(operations.length*3)+' Stunts'));
      if(availableOperation(state)){
        list.append(line('Einsatz wählen','Leihwaffen und eigener Vorrat. Zurück am selben Ort.',
          button('Öffnen',()=>{close();ctx.openOperation('posten');},'aim','gold')));
      }else list.append(caption('Starte zu Fuss im Freien, wenn du frei unterwegs bist und nicht gesucht wirst.'));
      for(const o of operations){
        const record=state.operations?.[o.id];
        const history=record?' · Rekord '+record.best+' · '+(record.quickest/10).toFixed(1).replace('.',',')+' s · '+stuntCount(record.stunts)+'/3 Stunts':'';
        list.append(line(o.name,o.site+' · '+unitCount(o)+' Gegner'+history,
          routeButton(operationPoint(o))));
      }
      reels.append(list);
    }
    const progress=voyageProgress(state);
    const hubs=node('div',null,'mission-grid');
    hubs.append(missionTile(tools,'bridge','Lichtbrück',progress.done+'/'+progress.total,()=>panel('voyage','jobs')));
    if(state.life.unlocked&&!state.jail){
      const task=contractMail(state)||assignment(state.desk.cleared,state.rating==='brutal'&&!state.film?.peaceful);
      const home=places.find(p=>p.id==='home');
      const pc=missionTile(tools,'signal','Computer','Zum PC',()=>target(home));
      pc.title=task.title+' · Zum PC in Wohnung 101. Auch im Büro spielbar.';
      pc.setAttribute('aria-label','Computer · '+pc.title);
      hubs.append(pc);
    }
    hubs.append(missionTile(tools,'dispatch','Schichten',state.careers.active?(state.careers.active.paused?'Pausiert':'Weiter'):'Tagesjobs',()=>panel('careers')),
      missionTile(tools,'coast','Küstenwache','Rettung',()=>panel('coast')));
    body.append(hubs);
    if(state.walks.active)body.append(line('Streifzug',state.ferry?'Unterwegs auf der Fähre':'Deine Runde bleibt gespeichert. Nach einem Auftrag geht sie weiter.',
      button('Pinnwand',()=>panel('walks'),'flag')));
    body.append(reels);
    const rows = activityList(state), summary = activitySummary(state);
    const kit={...tools,prefs,speak:ctx.speak,stopVoice:ctx.stopVoice};
    dispose=()=>ctx.stopVoice?.();
    const groups = [...new Set(rows.map(r => r.group))];
    const tabs = node('div', null, 'phone-tabs'), list = node('div', null, 'task-list');
    const active = selected ?? (state.activities.active ? 'Aktiv' : state.activities.offer ? 'Stadtleben' : groups[0]);
    const header = node('div', null, 'phone-intro');
    header.append(node('strong', summary.rank + ' · ' + summary.xp + ' XP'), node('span', 'Filmgeschichte ' + summary.chapter + '/' + summary.totalChapters));
    body.append(header, tabs, list);
    function show(group) {
      if(list.querySelector(':is(.voice-note,.step-audio)[aria-pressed=true]'))ctx.stopVoice?.();
      for (const tab of tabs.children) tab.setAttribute('aria-pressed', String(tab.textContent === group));
      list.replaceChildren();
      if(group==='Aktiv'){
        body.prepend(list);
        body.scrollTop=0;
      }else if(list.previousElementSibling!==tabs)tabs.after(list);
      if (group === 'Klassiker' || group === 'Erledigt') {
        const goals = ['pizzeria', ...(state.deliveries ? [state.luLead ? 'lookout' : 'quay-office'] : []),
          state.pizzaTarget || 'pizzeria', state.courierTarget || 'courier', 'gym', 'time-trial',
          state.cameraJob === 1 ? 'lost-camera' : 'tea-kiosk', 'photo-board'];
        getMissions(state).forEach((m, i) => {
          if (!!m.completed !== (group === 'Erledigt')) return;
          list.append(line(m.title, m.description, m.completed ? node('small', '✓') : routeButton(placeById(goals[i]))));
        });
        if (group === 'Erledigt') {
          if(state.rating==='brutal'&&state.locker.changed)
            list.append(line('Kleiderwechsel','Zu Hause ein gesammeltes Outfit angezogen.',node('small','✓')));
          for (const [id, count] of Object.entries(state.activities.counts)) {
            if (count) list.append(line(activityTitle(id), count + '× abgeschlossen', node('small', '✓')));
          }
          if (!list.children.length) list.append(caption('Hier erscheinen deine abgeschlossenen Missionen.'));
        }
        return;
      }
      if (group !== 'Aktiv' && state.activities.active) list.append(caption('Du hast schon einen Auftrag. Unter „Aktiv“ kannst du ihn abbrechen.'));
      if(!state.activities.active&&(state.pizzaTarget||state.courierTarget||state.atlas.parcel))
        list.append(caption('Die Lieferung bleibt bei dir. Nach dem Auftrag zeigt die Route wieder das Lieferziel.'));
      const duty=state.careers.active && !state.careers.active.paused;
      const busy = (state.profession?.active||duty) && !state.activities.active;
      if (busy) list.append(button(duty?'Zur laufenden Schicht':'Zum laufenden Einsatz',()=>panel(duty?'careers':'profession'),'flag'));
      const visible=rows.filter(row=>row.group===group);
      for (const job of visible) {
        const card = node('article', null, 'task-card');
        const accept = button(job.label, () => {
          if(job.id!=='cancel')return takeJob(job);
          const confirm=node('div',null,'job-confirm');
          confirm.append(caption('Auftrag wirklich abbrechen? Bei einem Neustart beginnst du am ersten Stopp.'),
            button('Weitermachen',()=>show(group)),button('Auftrag abbrechen',()=>takeJob(job),'close'));
          card.replaceChildren(confirm);
          confirm.querySelector('button').focus();
        }, null, job.id === 'cancel' ? '' : 'gold');
        accept.disabled = job.disabled || !!busy;
        if(job.preview){
          const first=job.current||job.firstStop;
          activityTicket(kit,card,job,accept,formatDistance(position(state),first),()=>panel('map',first),visible.length===1);
        }else card.append(line(job.title, job.detail, accept));
        if (job.id === 'cancel') {
          const goal = job.current, car = vehicleForJob(state, goal);
          if (car) card.append(line(car.name + ' in der Nähe', formatDistance(position(state), car), routeButton(car, 'Zum Fahrzeug')));
          else if (goal?.vehicle && !(state.inCar && state.rideType === goal.vehicle))
            card.append(button('Fahrzeug aus Garage holen', () => panel('garage'), 'car'));
        }
        list.append(card);
      }
    }
    const badges={Aktiv:'flag',Geschichte:'reel',Aufträge:'dispatch',Freizeit:'kite',Stadtleben:'plant',Klassiker:'record',Erledigt:'stamp',Nachspiel:'cinema'};
    for (const g of [...groups, 'Klassiker', 'Erledigt']){
      const tab=button(g,()=>{
        show(g);
        if(g!=='Aktiv'){
          const offset=tabs.getBoundingClientRect().top-body.getBoundingClientRect().top-5;
          if(offset>0)body.scrollTop+=offset;
        }
      });
      tab.prepend(workIcon(badges[g]||'cinema'));
      tabs.append(tab);
    }
    show(groups.includes(active) || active === 'Erledigt' || active === 'Klassiker' ? active : groups[0]);
  }

  function contacts() {
    body.append(button('Freunde anrufen',()=>panel('calls'),'phone'));
    if (!state.journal.contacts.length) body.append(caption('Sprich mit den Leuten vor Ort. Hier findest du sie später wieder.'));
    for (const c of [...state.journal.contacts].reverse()) {
      const entry = state.journal.history.findLast(m => m.person ? m.person === c.id : m.speaker === c.name);
      const text = [c.role, entry?.text].filter(Boolean).join(' · ');
      body.append(line(c.name, text, c.place ? routeButton(c.place, 'Letzter Ort') : null));
    }
  }

  function challenge(actor) {
    const game = streetChallenge(state, actor);
    if (!game) { close(); return; }
    heading.textContent = game.title;
    const wins = state.journal.matches[actor.id].wins;
    const loading = caption('Spiel wird geladen …');
    body.append(loading);
    let mountCleanup, active = true;
    dispose = () => { active = false; mountCleanup?.(); };
    const module = game.reward ? import('./park-chess.mjs').then(m=>m.mountParkChess) :
      actor.id === 'toni' ? import('./chess.mjs').then(m => m.mountChess) :
      import('./stitch.mjs').then(m => m.mountStitch);
    module.then(mount => {
      if (!active) return;
      loading.remove();
      mountCleanup = mount(body, { game, wins, complete({ moves, text }) {
        if (!active) return;
        const result = finishChallenge(state, actor, wins, moves);
        if (!result) { close(); return; }
        const prize = game.reward ? '' : result.first ? ' · ' + OUTFIT_OPTIONS.accessory[game.bag] + ' ist jetzt unter Kleidung verfügbar.' :
          ' · Bestleistung ' + result.best + (result.best === 1 ? ' Zug' : ' Züge');
        close();
        say({ type: 'subtitle', speaker: game.name, person: actor.id, text: text + prize });
        changed();
      } });
    }).catch(() => {
      if (active) body.replaceChildren(caption('Das Spiel konnte nicht geladen werden. Öffne das Gespräch nochmals.'));
    });
  }
  function messages() {
    const source = state.journal.history.length ? state.journal.history : state.activities.journal;
    if (!source.length) body.append(caption('Noch keine Nachrichten. Neue Gespräche erscheinen hier.'));
    for (const entry of [...source].reverse()) body.append(line(entry.speaker, entry.text, node('small', entry.when || '')));
  }
  function inventory(selected) {
    if (state.unit==='tunnel'||selected==='sewerPlan') {
      heading.textContent='Inventar · Kanalskizze';
      mountPlan(body,state);
      return;
    }
    const take=initialTake(state);
    if(take){
      const inside=state.unit==='vault'||state.unit==='bank'||state.unit==='service';
      const target=!state.interior&&getObjective(state);
      body.append(itemRow(line('Banktasche · $'+take,inside?'Raus aus der Bank':'Kira · Kanalhof, Tor 10',
        target?routeButton(target,'Zu Kira'):node('small',state.film.bundles+'/3')),'take'));
    }
    if(state.life.finds.sewerPlan)body.append(button('Kanalskizze',()=>panel('inventory','sewerPlan'),'map'));
    const unlocked=extras.bag(selected);
    const packageDrop=packageGoal(state);
    if(packageDrop)body.append(itemRow(line(packageDrop.label,packageDrop.name,routeButton(packageDrop)),'parcel'));
    if (!unlocked) return;
    if(state.life.books.length) books();
    const a = activitySummary(state);
    const run = state.activities.active;
    if (run) {
      const step = run.steps[run.index];
      const title = activityTitle(run.id) + ' · ' + (run.index + 1) + '/' + run.steps.length;
      const remaining = run.steps.length - run.index;
      const carrying = run.id === 'posttour' || run.id === 'mail' && run.index > 0 ?
        remaining + (remaining === 1 ? ' Sendung' : ' Sendungen') + ' in der Tasche' :
        run.index > 0 && ({ produce: 'Tomatenkiste', truck: 'Glasscheiben', bakery: 'Brotkorb', van: 'Bühnenkulissen',
          cycle: 'Kuriertasche', green: 'Volle Giesskanne', garage: 'Autoschlüssel',
          flower: 'Blumenstrauss', perimeter: 'Funkgerät', taxi: 'Rita fährt mit', guide: 'Reisegruppe an Bord',
          tide: 'Messempfänger', medevac: 'Notfallausrüstung', moto: 'Filmrolle' })[run.id];
      body.append(line(title, (carrying ? carrying + ' · ' : '') + step.label + ' · ' + step.name,
        button('Auf Karte', () => panel('map', step), 'map')));
    }
    const summary = node('div', null, 'pocket');
    for (const [label, value] of [['Bargeld', '$' + state.money], ['Leben', Math.ceil(state.health) + '/100'],
      ['Fortschritt', a.xp + ' XP'], ['Pizza', state.inventory.pizzas], ['Pakete', state.inventory.parcels],
      ['Kamera', state.inventory.camera ? 'Dabei' : '–'], ['Fotos', state.inventory.photos], ['Training', state.workouts],
      ['Aktivitäten', a.completed], ['Lieferungen', state.deliveries + state.courierRuns]]) {
      const card = node('div');
      card.append(gearArt(({Bargeld:'cash',Leben:'heart',Pizza:'pizza',Pakete:'parcel',Kamera:'camera',Fotos:'photo',Training:'work',Lieferungen:'parcel'})[label]||'medal'),node('span', label), node('strong', value));
      summary.append(card);
    }
    body.append(summary, section('Dockside Gym'),
      line('Sprint ' + Math.min(8,state.workouts) + '/8 · Kraft ' + Math.min(6,state.life.strength) +
        '/6 · Koordination ' + Math.min(6,state.life.rhythm) + '/6',
        'Draussen sprinten, drinnen am Gerät Kraft aufbauen und auf den Matten die Sprunghöhe verbessern.',
        routeButton(placeById('gym'))),
      section('Sammlung · ' + a.found + '/' + a.totalItems));
    body.append(caption(state.activities.collection.join(' · ') || 'Entdecke bei den Freizeitaufträgen Erinnerungsstücke.'));
    body.append(section('Freizeitrekorde'));
    for (const friend of streetGames) {
      const { wins, best } = state.journal.matches[friend.id];
      body.append(line(friend.title, wins ? wins + '× gelöst · Wenigste Züge ' + best : 'Sprich mit ' + friend.name + '.',
        routeButton(friend, 'Zu ' + friend.name)));
    }
    for (const [id, title] of [['arcade', 'Paketwelle'], ['cinema', 'Filmabende'], ['sports', 'Weitsprung'],
      ['gym', 'Sprungtraining'], ['cafe', 'Stammgäste'], ['restaurant', 'Abendservice']]) {
      const v = state.venues[id];
      body.append(line(title, v.wins + '× erfolgreich' + (v.best ? ' · Rekord ' + v.best : ''), routeButton(placeById(id))));
    }
  }
  function remember(p) {
    const list = state.journal.saved;
    if (list.some(point => distance(point, p) < 1.25)) { message('Der Ort ist bereits gespeichert.'); return; }
    if (list.length >= 24) { message('Deine Liste ist voll. Entferne zuerst einen Ort.'); return; }
    list.push(destination(p));
    changed('Ort gespeichert.');
  }
  function transportJob(id,title,detail) {
    if(activitiesOnHold(state))return;
    const run=state.activities.active;
    if(run && run.id!==id)return;
    const action=run ? button('Zum Auftrag',()=>panel('missions','Aktiv')) :
      button('Schicht starten',()=>takeJob({action:'activity:'+id}),'car');
    action.disabled=!run && !!(state.stars || state.trialIndex!==null || state.journeys.active || inOpening(state));
    body.append(line(title,detail,action));
  }
  function takeTaxi(id,name,plan){
    const fare=taxiQuote(state,id);
    const lock=taxiRestriction(state);
    if(lock||!fare||state.money<fare.price)return message(lock||(!fare?'Ziel zu nah.':'Geld fehlt.'));
    if (!rideTaxi(state,id,world.ambient,plan?.door.id===id?plan.goal:null))return message('Der Eingang ist blockiert.');
    let arrival=name;
    if (plan?.door.id===id) {
      const {goal}=plan;
      const walk=distance(state,goal);
      state.journal.waypoint=walk>4&&getObjective(state)?.id!==goal.id?destination(goal):null;
      if(walk>4)arrival=(goal.name||goal.label||'Ziel')+' · Weiter zu Fuss';
      onward=null;
    }
    ctx.arrive();
    changed();
    close();
    say({type:'notification',text:arrival+(fare.voucher?' · Kira hat bezahlt':' · Fahrt $'+fare.price)+' · '+timeLabel(state)});
  }
  function taxi() {
    const lock = taxiRestriction(state);
    const limited=garageTransfer(state);
    const routes=limited?[]:taxiSuggestions(state);
    const destinationIds = new Set([coveredRide(state),...state.apartments,
      civicSites.hospital, civicSites.nightMarket, civicSites.museum, civicSites.bank, 'b:1:-1:landmark']);
    body.append(section('Westkai Taxi · $' + state.money), caption(lock ||
      (limited?'Nur zum Kanalhof. Kira wartet am grünen Tisch.':'Sofort zum Eingang. Nur die Uhr der Stadt springt vor. Dein Fahrzeug bleibt hier.')));
    function stop(id,plan) {
      const fare = taxiQuote(state, id);
      if (!fare) return;
      const name = (id==='b:-3:1:1'?'Kanalhof · ':'')+buildingFor(id).name;
      const indirect=plan&&plan.walk>=4;
      const title=indirect?plan.goal.name:name;
      const ride = button(fare.voucher?'Auf Kira':'Fahren · $' + fare.price,
        () => takeTaxi(id,name,plan),'car',plan?.kind==='mission'||fare.voucher?'gold':'');
      ride.disabled = Boolean(lock) || state.money < fare.price;
      ride.setAttribute('aria-label', 'Taxi nach ' + title + (fare.voucher?' · Auf Kira':' · $' + fare.price));
      const tip=indirect?name+' · '+plan.walk+' m zu Fuss · ':'';
      const fee=fare.voucher?' · Kiras Gutschein':state.money<fare.price?' · Geld fehlt':'';
      const row=line(title,tip+'+'+fare.minutes+' Stadtmin.'+fee,ride);
      if(plan){
        row.dataset.taxi=plan.kind;
        const tag=node('small',plan.kind==='mission'?'Missionsziel':'Dein Wegpunkt');
        tag.prepend(icon(plan.kind==='mission'?'flag':'pin'));
        row.firstChild.prepend(tag);
      }
      body.append(row);
    }
    if(limited){
      if(taxiQuote(state,refuge))stop(refuge);
      else body.append(caption('Das Tor ist gleich hier. Folge der Spur zu Fuss.'));
      return;
    }
    for(const route of routes){
      stop(route.door.id,route);
      destinationIds.delete(route.door.id);
    }
    for(const id of destinationIds)if(id?.startsWith('b:'))stop(id);
    body.append(line('Stadtbus', 'Kostenlos ab Haltestelle', button('Fahrplan', () => panel('bus'))));
    transportJob('taxi','Selbst Taxi fahren','Wechselnde Fahrgäste · ab $61 · +$20 bei Ankunft in 85 s');
  }

  let onward,tripBack;
  function compareTravel({goal,from,picture}) {
    tripBack=()=>panel(from||'phone',from==='map'?goal:null);
    back.setAttribute('aria-label',from==='map'?'Zur Karte':from==='profession'?'Zum Beruf':'Zum Stadtbus');
    const start={...position(state),time:state.time,railOffset:state.railOffset};
    const p=travelPlan(start,goal);
    const modes=[];
    const guide=(point,label,exit)=>button(label,()=>{
      onward=goal;
      if(exit)chooseRailExit(state,exit.id,destination(goal));
      target(point);
    },'pin');
    const direct=()=>button('Zum Ziel',()=>{onward=null;target(goal);},'pin');
    const metres=formatDistance(start,goal);
    modes.push({id:'walk',name:'Zu Fuss',short:'Fuss',icon:'run',time:p.walk,cost:'Gratis',walk:metres,
      steps:[['run','Hier'],[picture||'map','Ziel']],detail:metres+' Luftlinie zu Fuss.',action:direct()});
    const car=state.parked;
    const driving=Math.ceil(state.inCar ? distance(start,goal)/12 : distance(start,car)/4.4+distance(car,goal)/12);
    const parked=!state.inCar&&distance(start,car)>=4;
    modes.push({id:'car',name:'Fahrzeug',short:'Auto',icon:'drive',time:driving,
      walk:parked?formatDistance(start,car):'',via:parked?[car]:[],
      steps:[...(parked?[['run','Zu Fuss']]:[]),['drive','Fahren'],[picture||'map','Ziel']],
      detail:(state.inCar?'':formatDistance(start,car)+' zum Fahrzeug · ')+'Bei 43 km/h ohne Verkehr.',
      action:parked?guide({...car,id:'my-ride',name:'Mein Fahrzeug'},'Zum Fahrzeug'):direct()});
    const fare=taxiQuote({...start,money:state.money,film:state.film},p.door.id);
    const last=distance(goal,p.door);
    const taxiLock=taxiRestriction(state)||(!fare?'Der Eingang ist gleich hier.':state.money<fare.price?'Geld fehlt.':'');
    modes.push({id:'taxi',name:'Taxi',icon:'taxi',time:fare&&(last<4?0:Math.ceil(last/4.4)),
      cost:fare?'$'+fare.price:null,walk:formatDistance(goal,p.door),via:[p.door],
      steps:[['taxi','Taxi'],...(last>=4?[['run',formatDistance(goal,p.door)]]:[]),[picture||'map','Ziel']],
      detail:fare?p.door.name+' · +'+fare.minutes+' Stadtmin. Dein Fahrzeug bleibt hier.':'Weniger als 8 m bis zum Eingang.',
      lock:taxiLock,action:!taxiLock&&button(fare.voucher?'Auf Kira':'Taxi rufen · $'+fare.price,
        ()=>takeTaxi(p.door.id,p.door.name,{goal,door:p.door}),'car')});
    const stops=(a,b)=>[a,...expressStops(a,b)].map(stop=>stop.title).join(' → ');
    const atStop=localStop(state);
    const busAction=(to,transfer,exit)=>atStop?button('Einsteigen · Gratis',()=>takeBus(to,{to,goal,transfer,exit}),'bus'):
      guide(p.from,'Zum Bus',exit);
    const walking=(a,b)=>Math.round(distance(start,a)+distance(b,goal))+' m';
    modes.push({id:'bus',name:'Stadtbus',short:'Bus',icon:'bus',time:p.bus&&p.busTime-p.bus.minutes,cost:'Gratis',
      walk:walking(p.from,p.to),via:p.bus?[p.from,...expressStops(p.from,p.to)]:[],
      steps:[atStop?['bus',p.from.title]:['run',formatDistance(start,p.from)],['bus',atStop?p.to.title:p.from.title],['run',formatDistance(p.to,goal)]],
      detail:p.bus?stops(p.from,p.to)+' · +'+p.bus.minutes+' Stadtmin.':'Beide Orte liegen am selben Halt.',
      lock:p.bus?busRestriction(state):'Am selben Halt. Geh zu Fuss.',action:p.bus&&busAction(p.to)});
    const access=p.transfer ? 'Bus '+stops(p.from,p.transfer)+' · 38 m nach Norden zum Zug · ' :
      formatDistance(start,p.entry)+' zum Zug · ';
    const skipped=p.transfer?busTrip(p.from,p.transfer).minutes:0;
    modes.push({id:'rail',name:'Inselbahn',short:'Bahn',icon:'train',time:p.railTime==null?null:p.railTime-skipped,cost:'Gratis',
      walk:Math.round(distance(start,p.transfer?p.from:p.entry)+(p.transfer?distance(p.transfer,p.entry):0)+distance(p.exit,goal))+' m',
      via:[...(p.transfer?[p.from,...expressStops(p.from,p.transfer)]:[]),p.entry,...p.rail],
      steps:[p.transfer?['bus',p.from.title]:['run',formatDistance(start,p.entry)],['train',p.entry.title],['run',formatDistance(p.exit,goal)]],
      detail:access+[p.entry,...p.rail].map(stop=>stop.title).join(' → ')+' · ca. '+p.wait+' s Wartezeit. Ruf den Zug am Bahnsteig. Er hält 10 Sekunden.',
      lock:!p.rail.length?'Am selben Bahnhof. Geh zu Fuss.':p.transfer?busRestriction(state):state.stars?'Fahndung aktiv.':'',
      action:p.transfer?busAction(p.transfer,p.entry,p.exit):guide(p.entry,'Zum Zug',p.exit)});
    renderTrip(tools,start,goal,modes,onward&&(()=>{onward=null;panel('map',goal);}));
  }

  function takeBus(to,plan) {
    const lock=busRestriction(state);
    if(lock)return message(lock);
    if(!rideBus(state,to.id,world.ambient))return message('Die Haltestelle ist gerade blockiert.');
    const planned=plan?.goal&&plan.to===to;
    if(planned){
      if(plan.exit)chooseRailExit(state,plan.exit.id,destination(plan.goal));
      onward=plan.transfer?plan.goal:null;
      const next=plan.transfer||plan.goal;
      state.journal.waypoint=next.id===getObjective(state)?.id?null:destination(next);
    }
    ctx.arrive();
    changed();
    close();
    const after=planned?(plan.transfer?'38 m zur Inselbahn':formatDistance(state,plan.goal)+' zu Fuss'):'Fahrzeug auf der Karte';
    say({type:'notification',text:'Ankunft · '+to.title+' · '+timeLabel(state)+' · '+after});
  }
  function bus(plan) {
    const from = localStop(state), here = from || nearestStop(position(state));
    const lock = busRestriction(state);
    const ticket = node('div', null, 'bus-ticket');
    ticket.append(icon('bus'), node('strong', from ? 'Ab ' + here.title : 'Nächster Halt · ' + here.title),
      node('span', 'Linie 1 · Auf Abruf'));
    body.append(ticket);
    const duty=busDuty(state.activities.counts.line8 || 0);
    transportJob('line8','Linie 8 · Fahrdienst',duty.map(p=>p.name+(p.due?' (+'+p.due+' s)':'')).join(' → ')+
      ' · Ab $92 · +$20 für Pünktlichkeit · 4 s parallel am Rand halten.');
    if (!from) {
      body.append(line('Zur Haltestelle', 'Geh zu Fuss auf das gelbe H am Boden.', routeButton(here)));
    } else if (lock) body.append(caption(lock));
    else body.append(caption('Linie 1 fährt kostenlos auf Abruf. Wähle deinen Halt. Die Stadtzeit springt bis zur Ankunft.'));
    const loop=localLine(here);
    if(loop.length){
      const ride=from && !lock ? button('Linienbus rufen',()=>{
        close();
        ctx.chooseAction('bus:ride');
      },'bus') : routeButton(here);
      body.append(line('Linie 8 · Nächster Halt '+loop[1].title,'Rundkurs · Gratis mitfahren und vor dem Ausstieg Halt verlangen.',ride));
    }
    const options = node('div', null, 'bus-stops');
    const goal = plan?.goal ?? onward ?? state.journal.waypoint ?? getObjective(state);
    if(goal) body.append(line(goal.name || goal.label,'Zu Fuss, Bus, Bahn, Taxi oder Fahrzeug',button('Reiseplan',()=>panel('trip',{goal,from:'bus'}))));
    const closest = plan?.to ?? (goal && nearestStop(goal));
    const routes = busStops.filter(p => p !== here).map(to => ({ to, ...busTrip(here, to) }));
    routes.sort((a, b) => Number(b.to === closest) - Number(a.to === closest) || a.minutes - b.minutes);
    for (const { to, minutes, stops } of routes) {
      const control = from && !lock ? button('Fahren',()=>takeBus(to,plan),'bus',to===closest?'gold':'') : routeButton(to);
      control.setAttribute('aria-label', control.textContent + ' · ' + to.title);
      const detail = (to === closest ? 'Nahe am Ziel · ' : '') + '+' + minutes + ' Stadtmin.' +
        (stops === 1 ? ' · direkt' : ' · via ' + expressStops(here,to).slice(0,-1).map(p=>p.title).join(' → '));
      options.append(line(to.title, detail, control));
    }
    body.append(options);
    if (loop.length) {
      body.append(section('Haltefolge Linie 8'),caption(loop.map(p=>p.title).join(' → ')));
    }
  }
  function locations() {
    const here = position(state);
    const airport=islandPort(here.x,here.z);
    body.append(line('Inselflug · '+airport.code,'Westkai · Nordlicht · Möwenholm',routeButton(airport.desk,'Check-in')));
    if(airport===haven||state.islands?.stage)body.append(line('Möwenholm',state.islands?.stage===4?'Mein Inselhaus':'Bauplatz am Meer',routeButton(lot)));
    body.append(line('Stadtbus · Linie 1', busStops.length + ' Haltestellen von der Küste bis zum Flugplatz',
      button('Fahrplan', () => panel('bus'), 'bus')));
    body.append(button('Standort merken', () => {
      remember(destination(here, buildingFor(state.interior)?.name || roomFor(state)?.name || 'Ort ' + Math.round(here.x) + ' / ' + Math.round(here.z)));
      locationsList();
    }, 'pin', 'gold'));
    const list = node('div');
    function locationsList() {
      list.replaceChildren();
      for (const [i, p] of state.journal.saved.entries()) {
        const tools = node('div', null, 'map-tools');
        const remove = button('', () => { state.journal.saved.splice(i, 1); locationsList(); changed(); }, 'close');
        remove.setAttribute('aria-label', p.name + ' entfernen');
        tools.append(routeButton(p), remove);
        list.append(line(p.name, formatDistance(here, p), tools));
      }
      if (!list.children.length) list.append(caption('Auf der Karte kannst du weitere Orte markieren und speichern.'));
    }
    body.append(list);
    locationsList();
  }

  function books() {
    const counter=state.interior==='b:0:0:store' && current==='books';
    body.append(line('Westkai liest','Drei vollständige Klassiker · Kostenlos',button('Bücherregal',()=>panel('library'),'book')));
    body.append(section(counter?'Finas Empfehlungen · $'+state.money:'Im Bücherfach'));
    for(const [id,title,base,place,detail] of [
      ['pass','Die Häuser über den Wolken',9,'b:land:grat:1','Die Villa Morgenrot trägt die Nummer eins. Alva hat die Haustür nach Süden gelegt, damit die Sonne im Winter den Schnee schmilzt.'],
      ['fox','Kanalhof bei Nacht',6,'quarter:kanal','Ein orangefarbener Fuchs an einer Lagerwand. Früher hielten ihn alle für Werbung. Dann hat Rika angefangen, Briefe darunter zu verstecken.'],
      ['tide','Wo das Meer anfängt',7,'b:land:licht:1','Der letzte Bus fährt nur bis zum Hafen. Nimm die Strasse am Leuchtturm. Hinter der Kurve liegen die Ferienhäuser der alten Fährleute.']
    ]) {
      if(state.life.books.includes(id)) {
        const b=buildingFor(place);
        body.append(line(title,detail,routeButton(b ? {id:place,...b.door,name:b.name} : quarterPins[0])));
      } else if(counter) {
        const price=shopPrice(state,base);
        const buy=button('Kaufen · $'+price,()=>{
          if(!buy.isConnected || state.money<price || state.life.books.includes(id) || state.interior!=='b:0:0:store') return;
          if(shopPrice(state,base)!==price)return panel('books');
          state.money-=price;
          state.life.books.push(id);
          panel('books');
          changed('Gekauft · '+title);
        },'book');
        buy.disabled=state.money<price;
        body.append(line(title,'Mit Route zum Schauplatz'+savingLabel(base,price),buy));
      }
    }
  }
  function wardrobe() {
    dispose = mountBoutique(tools,{world,target,effect:ctx.effect});
  }

  function kitchen() {
    const life = state.life;
    body.append(section('Vorräte · $' + state.money),
      caption('Satt ' + Math.ceil(life.food) + ' % · Durst gestillt ' + Math.ceil(life.drink) + ' % · ' + state.health + ' Leben'));
    for (const dish of recipes) {
      const effects = dish.packed ? 'Zwei Käsesandwiches für unterwegs' : [
        dish.food && '+' + dish.food + ' Sättigung',
        dish.drink && '+' + dish.drink + ' Flüssigkeit',
        dish.health && '+' + dish.health + ' Leben'
      ].filter(Boolean).join(' · ');
      body.append(line(dish.name, effects, button(dish.price ? 'Für $' + dish.price : 'Trinken', () => {
        if (!cook(state, dish)) {
          message(state.money < dish.price ? 'Zu wenig Geld.' : dish.packed ? 'Prüfe deinen Rucksack.' : 'Du bist schon gut versorgt.');
          return;
        }
        panel('kitchen');
        changed(dish.packed ? 'Eingepackt · ' + life.meal + ' Sandwiches im Rucksack' : 'Guten Appetit!');
      })));
    }
  }

  function home() {
    const room = roomFor(state);
    const own = room && myRoom(state);
    if (own && state.crewFlat?.id === room.id) {
      body.append(caption('Gemeinsame Wohnung · Die Einrichtung wählt die Person, die den Raum eröffnet hat.'));
      return;
    }
    if (own) {
      const flat = homes.find(h => h.id === room.id);
      body.append(line(flat.name, 'Schlaf bis 07:30 am Bett. Am Kleiderschrank ziehst du gekaufte Kleidung an.'));
      body.append(section('Einrichten'), caption('Wähle ein Möbelstück und tippe auf einen freien Platz im Grundriss.'));
      let selected = 'chair';
      const picks = node('div', null, 'phone-tabs');
      for (const [kind, item] of Object.entries(furniture)) {
        const b = button(item.label + ' · $' + item.price, () => {
          selected = kind;
          for (const c of picks.children) c.setAttribute('aria-pressed', String(c === b));
        });
        b.setAttribute('aria-pressed', String(kind === selected));
        picks.append(b);
      }
      const canvas = node('canvas', null, 'floor-map');
      canvas.width = 600;
      canvas.height = 350;
      canvas.setAttribute('aria-label', 'Einrichtungsplan. Zum Platzieren eine freie Stelle neben dem Mittelgang antippen.');
      const graphics = canvas.getContext('2d');
      const scale = Math.min(570 / room.w, 320 / room.d);
      const floor = (x, z, w, d, color) => {
        graphics.fillStyle = color;
        graphics.fillRect(300 + (x - w * 0.5) * scale, 175 - (z + d * 0.5) * scale, w * scale, d * scale);
      };
      floor(0, 0, room.w, room.d, '#544365');
      floor(0, 0, 1.88, room.d, '#6f6284');
      for (const item of room.fixtures) {
        const color = { bed: '#a9b3ed', wardrobe: '#eea5cf' }[item.kind] ||
          (item.id.startsWith('own:') ? '#6ce4c7' : '#f4b668');
        floor(item.x, item.z, item.w, item.d, color);
      }
      floor(state.x, state.z, 0.85, 0.85, '#fff9dd');
      canvas.addEventListener('click', e => {
        const rect = canvas.getBoundingClientRect();
        const x = ((e.clientX - rect.left) / rect.width * 600 - 300) / scale;
        const z = (175 - (e.clientY - rect.top) / rect.height * 350) / scale;
        if (state.money < furniture[selected].price) { message('Zu wenig Geld.'); return; }
        if (!furnish(state, selected, x, z)) { message('Hier ist kein Platz. Lass den Mittelgang und die Möbel frei.'); return; }
        panel('home');
        changed('Aufgestellt · Noch $' + state.money);
      });
      body.append(picks, canvas, caption('Hellblau · Bett | Rosa · Kleiderschrank'));
      body.append(section('Wände, Boden und Vorhänge'));
      const styles = node('div', null, 'phone-tabs');
      finishes.forEach(({ label }, index) => {
        const choice = button(label, () => {
          if (!decorate(state, index)) return;
          changed('Neu eingerichtet · ' + label);
          close();
        });
        choice.setAttribute('aria-pressed', String(room.finish === index));
        styles.append(choice);
      });
      body.append(styles, caption('An der Küchenzeile kannst du kochen und Proviant einpacken.'));
      (state.furnishings[room.id] || []).forEach((item, i) => {
        body.append(line(item.label, '$' + item.price + ' zurück', button('Zurückgeben', () => {
          if (takeBackFurniture(state, i)) { panel('home'); changed(); }
          else message('Steh zuerst auf.');
        })));
      });
    }
    body.append(section('Immobilien · $' + state.money));
    for (const flat of homes) {
      const owned = state.apartments.includes(flat.id);
      const actions = node('div', null, 'map-tools');
      actions.append(routeButton(flat));
      if (!owned) {
        const buy = button('Kaufen · $' + flat.price, () => {
          if (buyHome(state, flat.id)) { panel('home'); changed('Schlüssel erhalten · ' + flat.name); }
        }, null, 'gold');
        buy.disabled = state.money < flat.price;
        actions.append(buy);
      }
      body.append(line(flat.name, flat.description + (owned ? ' · In deinem Besitz · ' + formatDistance(position(state), flat) : ''), actions));
    }
    body.append(line('Training', gymSummary(state), routeButton(placeById('gym'), 'Zum Fitnessstudio')));
  }

  function garage() {
    const v = state.parked;
    const point = { ...v, id: 'my-ride', name: types[v.rideType].name };
    const workshop = placeById('garage');
    const active = !state.interior && atGarage(state) && Math.abs(state.speed) <= 1;
    body.append(line(point.name, 'Schaden ' + Math.round(v.damage) + ' % · ' + formatDistance(position(state), point), routeButton(point)));
    body.append(line(carDealer.name,'Gebrauchtwagen und Motorräder · Keine Start- oder Einsatzfahrzeuge',
      !state.inCar&&canQuote(state)?button('Verhandeln',()=>panel('car-dealer'),'car'):routeButton(carDealer)));
    if(usesFuel(v.rideType)){
      const fuel=v.fuel??100;
      const station=openPump(v,state);
      const fill=button(fuel>=100?'Voll':fuel<8 && state.money<fuelPrice(v,state)?'Gratisreserve':'Tanken · $'+fuelPrice(v,state),()=>{
        if(!refuel(state))return message('Halte am Fahrzeug an und prüfe dein Guthaben.');
        panel('garage');changed('Tank aktualisiert.');
      });
      fill.disabled=fuel>=100;
      body.append(line('Tank · '+Math.ceil(fuel)+' %','Reichweite ca. '+Math.round(fuel*77)+' m',fill));
      const closest=station||closestPump(v,state);
      if(closest) body.append(line(closest.name,station?'Vor Ort · 8 % pro Dollar':formatDistance(v,closest)+' · 8 % pro Dollar vor Ort, 5 % beim Tankservice',station?null:routeButton(closest)));
      else body.append(line('Tankservice','Alle Tankstellen geschlossen. Im Stand tanken.'));
    }
    const here=!state.interior && !state.inCar && distance(homeGarage,state)<5.5;
    const available=![v,...state.garage,...state.fleet].some(c=>c.vehicleId==='home-car')||
      state.fleet.some(c=>c.vehicleId==='home-car'&&distance(c,homeGarage)<5.5);
    body.append(line(homeGarage.name,available?'Kleinwagen bereit · Zu Fuss vor das Tor gehen.':'Stell deinen Wagen vor das Tor, um ihn einzulagern.',here && available?
      button('Kleinwagen holen',()=>{
        if(!getHomeCar(state,world.ambient))return message('Ausfahrt blockiert oder Fahndung aktiv.');
        close();done();
      },'car'):routeButton(homeGarage)));
    body.append(line('Werkstatt West', active ? 'Guthaben $' + state.money : 'Mit dem Fahrzeug vor der Werkstatt anhalten.', routeButton(workshop)));
    const currentPaint = paints.find(([, color]) => color === v.paint);
    const paintColor = currentPaint ? '#' + currentPaint[1].toString(16).padStart(6, '0') : '#9ba2ab';
    const paintPreview = line('Lack · ' + (currentPaint?.[0] || 'Werksfarbe'), 'Die Lackfarbe gilt für dieses Fahrzeug.');
    paintPreview.style.borderLeft = '8px solid ' + paintColor;
    body.append(paintPreview, line('Umbauten und Zubehör', 'Folierung, Felgen, Hupe, Fahrwerk und Pannenhilfe',
      button('Tuning öffnen', () => panel('journeys','workshop'), 'car')));
    function execute(action) {
      if (!garageAction(state, action)) { message('Hier reicht der Platz oder das Guthaben nicht.'); return; }
      panel('garage');
      changed(action.startsWith('paint:') ? 'Lackiert · ' + paints[Number(action.slice(6))][0] : 'Fahrzeug aktualisiert.');
    }
    if (active) {
      const buttons = node('div', null, 'phone-tabs');
      const repair = button('Reparatur · $' + Math.ceil(v.damage / 4), () => execute('repair'));
      repair.disabled = !v.damage || state.money < Math.ceil(v.damage / 4);
      const keep = button('Einlagern und Leihrad nehmen', () => execute('store'));
      keep.disabled = state.garage.length === 6 || !state.fleet.some(car => car.rideType === 'bike');
      buttons.append(repair, keep);
      body.append(buttons, section('Lackieren · $10'));
      const options = node('div', null, 'phone-tabs');
      paints.forEach(([name, color], i) => {
        const b = button(name, () => execute('paint:' + i));
        b.setAttribute('aria-pressed', String(v.paint === color));
        b.style.borderLeft = '9px solid #' + color.toString(16).padStart(6, '0');
        b.disabled = state.money < 10 || v.paint === color;
        options.append(b);
      });
      body.append(options);
    }
    body.append(section('Stellplätze · ' + state.garage.length + '/6'));
    state.garage.forEach((car, i) => body.append(line(types[car.rideType].name, 'Schaden ' + car.damage + ' %',
      active ? button('Tauschen', () => execute('get:' + i)) : null)));
    if (!state.garage.length) body.append(caption('In der Werkstatt kannst du Fahrzeuge einlagern, tauschen, reparieren und lackieren.'));
    if(state.parked.impounded)body.append(line('Abschlepphof', 'Direkt am Wagen auslösen · $'+state.parked.impounded,
      routeButton({...state.parked,id:'my-ride',name:vehicleTitle(state,state.parked,types[state.rideType].name)})));
    else body.append(line('Bergungsdienst', 'Setzt das Fahrzeug an seinen ursprünglichen Platz. Nur im Freien und im Stillstand.',
      button('Bergen', () => {
        if (!recoverVehicle(state, world.ambient)) { message('Halte im Freien an und lande zuerst.'); return; }
        if (!state.inCar) state.journal.waypoint = destination({ ...state.parked, id: 'my-ride' }, types[state.rideType].name);
        changed();
        close();
        say({ type: 'notification', text: 'Fahrzeug geborgen.' });
      })));
    const returned = state.fleet.filter(car => car.vehicleId?.startsWith('car-'));
    if (returned.length) {
      body.append(section('Übernommene Fahrzeuge · ' + returned.length),
        caption('Diese Fahrzeuge stehen noch in der Stadt. Gib sie auf Wunsch an ihre Besitzer zurück. Dein aktuelles Fahrzeug und die Garage bleiben erhalten.'));
      for (const car of returned) {
        const name = types[car.rideType].name + ' · ' + car.vehicleId.slice(4).padStart(2, '0');
        const controls = node('div', null, 'map-tools');
        const locked=car.burnUntil!=null?'Brennt':car.impounded?'Auslösen · $'+car.impounded:car.underTow||car.vehicleId===state.towId?'Wird abgeschleppt':'';
        controls.append(routeButton({ ...car, id: car.vehicleId, name }));
        if(!locked)controls.append(button('Zurückgeben', () => {
          if (!confirm(name + ' an den Besitzer zurückgeben? Die Lackierung geht dabei verloren.')) return;
          if (!returnTrafficCar(state, car.vehicleId)) return;
          panel('garage');
          changed(name + ' zurückgegeben.');
        }));
        body.append(line(name, formatDistance(position(state), car) + ' · ' + (locked||'Schaden '+Math.round(car.damage)+' %'), controls));
      }
    }
  }

  function food() {
    const kind = foodFor(state);
    if (!kind) { close(); return; }
    const open = kitchenOpen(kind,state.hour);
    body.append(caption('Leben ' + Math.ceil(state.health) + '/100 · Essen ' + Math.ceil(state.life.food) + ' · Wasser ' + Math.ceil(state.life.drink) + ' · Guthaben $' + state.money));
    if (!open) { body.append(caption('Küche geschlossen. Von 06 bis 23 Uhr gibt es wieder Essen. Sofia backt die ganze Nacht.')); return; }
    if (kind === 'restaurant') {
      const service = restaurantStep(state);
      const accept = service?.id === 'restaurant:offer' ? button('Auftrag annehmen', () => {
        if (!useRestaurant(state, service.id)) return;
        changed();
        close();
      }) : null;
      body.append(line('Das Tagesmenü', restaurantStatus(state), accept));
    }
    for (const {title,price,base,life,drink,points,available,full,favourite} of foodMenu(state)) {
      const buy = button('Kaufen · $' + price, () => {
        if (!buy.isConnected) return;
        if (shopPrice(state,base)!==price) return panel('food');
        if (!orderFood(state,title)) return;
        if (kind === 'restaurant' && !drink) cut(state, 'restaurant-meal');
        panel('food');
        changed('Guten Appetit!');
      });
      buy.disabled = !available;
      buy.setAttribute('aria-description',title);
      const effect=drink?'Durst −'+points:'Essen +'+points+' · Wasser +'+Math.round(.12*points);
      const why=full?' · Schon versorgt':!available?' · Es fehlen $'+(price-state.money):'';
      body.append(line(title+(favourite?' · Wie zuletzt':''),effect+' · +'+life+' Leben'+savingLabel(base,price)+why,buy));
      if(!sampled(state,title)){
        const tryDish=button(title+' gratis probieren',()=>{
          if(!tryDish.isConnected)return;
          const result=sampleFood(state,title);
          if(!result)return close();
          panel('food');
          changed(result);
        });
        body.append(tryDish);
      }
    }
    if (kind !== 'cart' && state.life.unlocked) body.append(button('Vorräte mitnehmen',()=>panel('market'),'bag'));
  }
  function highStreetShop() {
    renderHighStreet(tools, { room:roomFor(state), point:id=>entranceFor(buildingFor(id)),
      outfit:OUTFIT_OPTIONS, prices:wardrobePrices, clothes:(key,index)=>{
        if (!useOutfit(state,key,index)) return false;
        cut(state,'outfit');
        return true;
      } });
  }
  function settings() {
    function select(label, key, values) {
      const wrap = node('label', label, 'preference');
      const picker = node('select');
      for (const [value, name] of values) {
        const option = node('option', name);
        option.value = value;
        picker.append(option);
      }
      picker.value = prefs[key];
      picker.addEventListener('change', () => {
        prefs[key] = typeof prefs[key] === 'number' ? Number(picker.value) : picker.value;
        applySettings(key);
      });
      wrap.append(picker);
      body.append(wrap);
      return picker;
    }
    function toggle(label, key, enabled = true) {
      const wrap = node('label', label, 'preference');
      const input = node('input');
      input.type = 'checkbox';
      input.checked = prefs[key];
      input.disabled = !enabled;
      input.addEventListener('change', () => { prefs[key] = input.checked; applySettings(key); input.checked = prefs[key]; });
      wrap.append(input);
      body.append(wrap);
      return input;
    }
    if(ctx.deviceSettings){
      const device=button('Grafik & Ton',()=>ctx.deviceSettings(device,()=>{
        if(menu.open&&current==='settings'){
          panel('settings');
          body.querySelector('.open-settings')?.focus({preventScroll:true});
        }
      }),'gear','open-settings');
      device.setAttribute('aria-haspopup','dialog');
      device.setAttribute('aria-controls','quick-settings');
      body.append(device);
    }
    if(state.rating==='brutal'){
      const gore=toggle('Gore · Blut und Körperteile','graphicHits');
      gore.id='phone-gore';
      gore.setAttribute('role','switch');
      const hint=caption('Erlaubt auch Treffer an Toten.');
      hint.id='phone-gore-note';
      gore.setAttribute('aria-describedby',hint.id);
      body.append(hint);
    }
    body.append(section('Steuerung'));
    select('Schwierigkeit','difficulty',[['easy','Leicht'],['normal','Normal'],['hard','Schwer']]);
    const hints = node('label', 'Spieltipps einblenden', 'preference'), help = node('input');
    help.type = 'checkbox';
    help.checked = state.film.help;
    help.addEventListener('change', () => { state.film.help = help.checked; save(); });
    hints.append(help);
    body.append(hints);
    select('Spielanzeigen', 'hudScale', [[1, 'Kompakt'], [1.18, 'Gross'], [1.34, 'XL']]);
    select('Touch-Grösse', 'size', [[0.88, 'Klein'], [1, 'Standard'], [1.16, 'Gross'], [1.3, 'Sehr gross']]);
    select('Abstand zum Rand', 'inset', [[12, 'Schmal'], [22, 'Normal'], [40, 'Breit'], [62, 'Sehr breit']]);
    select('Höhe der Tasten', 'lift', [[14, 'Unten'], [26, 'Standard'], [54, 'Höher'], [86, 'Hoch']]);
    toggle('Joystick rechts', 'lefty');
    select('Kameradistanz', 'zoom', [[0.75, 'Nah'], [1, 'Standard'], [1.32, 'Weit'], [1.6, 'Übersicht']]);
    select('Kurze Spielszenen','cuts',[['all','Alle'],['story','Nur Höhepunkte'],['off','Aus']]);
    toggle('Videomeldungen am Bildrand','liveNews');
    body.append(caption('Rückblicke findest du unter Missionen → Filmarchiv.'));
    select('Drehgeschwindigkeit', 'sensitivity', [[0.65, 'Langsam'], [1, 'Normal'], [1.45, 'Schnell']]);
    body.append(section('Untertitel und Ton'));
    select('Schriftgrösse', 'captions', [[0.87, 'Klein'], [1.02, 'Standard'], [1.25, 'Gross'], [1.5, 'Sehr gross']]);
    select('Hintergrund', 'background', [['soft', 'Transparent'], ['dark', 'Dunkel'], ['solid', 'Schwarz']]);
    const sound=toggle('Geräusche', 'sound');
    const spoken=toggle(ctx.voiceAvailable ? 'Dialoge vorlesen' : 'Vorlesen nicht verfügbar', 'voice', ctx.voiceAvailable);
    if(ctx.voiceAvailable){
      const speed=select('Sprechtempo','speechTempo',[[.86,'Ruhig'],[1,'Normal'],[1.13,'Schnell']]);
      const levels=[...new Set([0,25,50,75,100,prefs.voiceVolume])].sort((a,b)=>a-b);
      const volume=select('Lautstärke der Stimmen','voiceVolume',levels.map(n=>[n,n+' %']));
      const system=toggle('Gerätestimme für weitere Texte','deviceVoice');
      const credits=caption(ctx.voiceRecorded?
        'Deutsche KI-Stimmen von Kyutai und Supertone.':'Lokale deutsche Stimmen deines Geräts.');
      body.append(credits);
      const syncSpeech=()=>{
        volume.parentElement.hidden=system.parentElement.hidden=speed.parentElement.hidden=credits.hidden=!prefs.voice;
        if(!prefs.voice)ctx.stopVoice?.();
      };
      spoken.addEventListener('change',syncSpeech);
      syncSpeech();
    }
    const mix=node('fieldset',null,'sound-mix');
    const legend=node('legend','Lautstärke');
    mix.append(legend);
    const sync=()=>{mix.disabled=!prefs.sound;};
    sound.addEventListener('change',sync);
    sync();
    const gains=[];
    for(const [group,title] of [['music','Musik & Radio'],['effects','Aktionen'],['city','Umgebung'],['menu','Menütöne'],['film','Filmton']]){
      if(!ctx.mixSupported&&group!=='film'&&!(group==='music'&&ctx.records?.native))continue;
      const key=group+'Mix';
      const name=group==='music'&&ctx.records?.native?'Musik':title;
      const row=node('div',null,'mix-channel'),label=node('label',name),value=node('output');
      const slider=node('input');
      slider.type='range';
      slider.id='mix-'+group;
      slider.min='0';slider.max='100';slider.step='1';
      label.htmlFor=slider.id;
      const update=()=>{
        slider.value=String(prefs[key]);
        value.textContent=slider.value+' %';
        slider.setAttribute('aria-valuetext',value.textContent);
      };
      update();
      gains.push(update);
      slider.addEventListener('input',()=>{
        prefs[key]=Number(slider.value);
        applySettings(key);update();
      });
      const check=button('',()=>{ctx.stopVoice?.();ctx.previewMix?.(group);},'listen','mix-listen');
      check.setAttribute('aria-label',title+' anhören');
      check.title=title+' anhören';
      row.append(label,slider,value);
      if(ctx.mixSupported)row.append(check);
      mix.append(row);
    }
    mix.append(button('Standardmix',()=>{
      Object.assign(prefs,mixDefaults);
      applySettings('musicMix');
      for(const update of gains)update();
    },null,'mix-defaults'));
    body.append(mix,caption(ctx.mixSupported?
      'Tippe zum Probehören auf den Lautsprecher. Bei Gesprächen wird die Musik leiser.':
      ctx.records?.native?'Musik und Filmton · Sendungen zum Mitlesen.':
      'Dieser Browser unterstützt nur den Filmton. Die Untertitel bleiben aktiv.'));
    dispose=()=>{ctx.stopPreview?.();ctx.stopVoice?.();};
    body.append(section('Grafik und Leistung'));
    select('Bildstil', 'look', [['pixel', 'Pixelstadt'], ['sunset', 'Küstenstadt']]);
    select('Marktschmuck','marketSeason',seasons);
    select('Qualität', 'rendering', [['eco','Sparsam'],['balanced','Ausgewogen'],['high','Hoch'],['ultra','Ultra']]);
    toggle('Auflösung automatisch anpassen', 'adaptive');
    toggle('Raytracing · Sonnenschatten', 'rayLight');
    body.append(caption('Die CPU berechnet Schatten von Gebäuden und Baumkronen beim Laden. Das kann beim Fahren mehr Zeit kosten. Für das iPad empfehlen wir die automatische Auflösung.'));
    toggle('FPS und Bildzeiten einblenden', 'telemetry');
    if(state.rating==='brutal'){
      toggle('Zeitsprung mit gezogener Waffe', 'autoFocus');
      body.append(caption('Beim Sprung kannst du in Zeitlupe weiter zielen und schiessen.'));
    }
    const replay=node('label','Nordring · Geisterfahrt anzeigen','preference'), ghost=node('input');
    ghost.type='checkbox';
    ghost.checked=state.showGhost;
    ghost.addEventListener('change',()=>{ state.showGhost=ghost.checked; changed(); });
    replay.append(ghost);
    body.append(replay,caption(state.trialGhost ? 'Türkis zeigt deine Bestzeit von '+state.trialBest.toFixed(1)+' s. Du kannst durch das Fahrzeug fahren.' :
      'Fahre bei Remy die ganze Runde im Fahrzeug und stelle eine neue Bestzeit auf. Dann siehst du sie bei der nächsten Zeitfahrt.'));
    toggle('Mini-Karte anzeigen', 'radar');
    const lastTest = ctx.report.result();
    const score = lastTest || (!ctx.report.active && ctx.reports.at(-1));
    const benchmark = ctx.report.active ? button('Beenden', () => {
      ctx.report.finish();
      applySettings();
      panel('settings');
    }) : button('FPS-Test starten', () => { close(); ctx.startReport(); }, 'display');
    body.append(line('Leistung auf diesem Gerät', ctx.report.active ? 'Messung pausiert · Noch ' + ctx.report.remaining + ' s' :
      ctx.saveFailed ? 'Eine Minute spielen. Menüzeiten zählen nicht. Kopiere die Messwerte vor dem Verlassen.' :
        'Eine Minute spielen. Menüzeiten zählen nicht. Bis zu drei vollständige Tests bleiben lokal gespeichert.', benchmark));
    if (score) {
      const values = node('div', null, 'pocket');
      for (const [name, value] of [['Durchschnitt', score.fps.toFixed(1) + ' FPS'], ['95 % der Bilder bis', score.p95.toFixed(1) + ' ms'],
        ['Über 50 ms', score.slow + '/' + score.frames], ['Längstes Bild', score.longest.toFixed(1) + ' ms'],
        ['Messdauer', (score.elapsed / 1000).toFixed(1) + ' s'], ['Lange Bildkante', score.minEdge + '–' + score.maxEdge + ' px']]) {
        const item = node('div');
        item.append(node('span', name), node('strong', value));
        values.append(item);
      }
      body.append(caption(score.partial ? score.title + ' · Vorzeitig beendet' : score.title), values);
      if (!ctx.report.active) {
        const share = node('div', null, 'phone-tabs');
        share.append(button('Messwerte kopieren', async () => {
          const report = reportText(score);
          try { await navigator.clipboard.writeText(report); message('Messwerte kopiert.'); }
          catch {
            const field = node('textarea', null, 'report-copy');
            field.setAttribute('aria-label', 'Messwerte zum Kopieren');
            field.readOnly = true;
            field.value = report;
            share.replaceChildren(field);
            field.focus();
            field.select();
          }
        }, 'display'));
        body.append(share);
      }
    }
    if (ctx.reports.length > 1) {
      const history = node('details', null, 'test-history');
      history.append(node('summary', 'Letzte vollständige Tests · ' + ctx.reports.length));
      for (const test of [...ctx.reports].reverse()) history.append(caption(reportText(test)));
      body.append(history);
    }
    body.append(line('Spielmodus', state.rating === 'brutal' ? 'Brutal · Banküberfall' : 'Kinderfreundlich · Schüsse ohne Blut',
      button('Zum Start', () => { if (save()) location.reload(); else message('Speichern fehlgeschlagen. Spiel bleibt offen.'); })));
  }
  function guide() {
    for (const [title, text] of [
      ['Lichtbrück','N öffnet den Reiseplan. Nimm die Fähre, wähle einen der neun Halte der Hochbahn oder fahr mit der Gondel zum Himmelsgrat.'],
      ...(state.voyage.foundCase?[['Komet','Lege den Gurt unter Lichtbrück › Komet an. Mit U oder dem goldenen Haken ziehst du dich aufs Dach. Halte K oder das Pendel zum Schwingen. E löst das Seil, O oder die Flügel bringen dich zum Boden.']]:[]),
      ['Maus', 'Linksklick auf den Boden zum Gehen, auf eine Person zum Reden. Zum Umsehen ziehen. Rechtsklick zielt, Linksklick löst aus. V zoomt in beiden Ansichten. Das Mausrad ändert den Abstand. Die linke Alt-Taste fixiert die Maus, Esc gibt sie frei.'],
      ['Rucksack', 'Tippe auf den Rucksack oder drücke B. Wähle ein Bild, dann einen Schnellplatz von 1 bis 4. Mit derselben Zahl holst du den Gegenstand im Spiel hervor.'],
      ['Filme', 'K pausiert. Überspringen geht nur bei eingeblendeter Taste. Unter Missionen → Filmarchiv kannst du erreichte Szenen nochmals ansehen. «Stadtklänge» schaltet den Filmton ein.'],
      ['Zebrastreifen', 'Rotlicht bei Sichtkontakt zur Polizei kostet $50. Nach einem Sturz stehst du mit E oder «Aufstehen» wieder auf.'],
      ['Fahrzeug verlassen', 'E oder «Abspringen» rollt dich aus dem fahrenden Auto. Tempo kostet Leben. Leertaste bremst.'],
      ['Abschlepphof', 'Suche auf der Karte „Abgeschleppt“. Am Wagen bezahlst du $25. Blaue Parkplätze sind gratis.'],
      ['Haft', 'Je nach Tat sitzt du 6, 8 oder 11 Minuten in Trakt B. Am Tisch kannst du die Haft verkürzen. Frag Rosi nach der Feile. Die Wache kommt alle fünf Minuten. Versteck die Feile vorher oder warte 2:30 auf Ersatz. Der Gang hinter dem Gitter führt zum Markt.'],
      ['Zuhause', 'Marktgasse 17, Wohnung 101. Am Empfang «Zu mir» wählen. Die erste Dusche am Tag gibt bis zu 6 Leben. Trainiere an Hantel und Matte, koche in der Küche oder verwahre Geld im Schrank.'],
      ['Training', 'Im Dockside Gym zählt jeder Treffer im goldenen Feld. Fünf Wiederholungen ergeben einen Satz. Hanteln schützen bei Unfällen, die Schrittkombi verbessert deine Sprünge.'],
      ['Minispiele', 'Im Handy findest du 25 Spiele. Mit Üben kannst du sie überall ausprobieren. Für Geld und Rekorde folgst du der Route zum jeweiligen Spielort.'],
      ['Taxi', 'Wähle auf der Karte ein Gebäude als Ziel. Öffne draussen zu Fuss die Taxi-App. Die Fahrt kostet Geld. Bei einer Fahndung oder mit einer Lieferung musst du selbst fahren.'],
      ['Spielstände', 'Alle vier Plätze beginnen in Westkai. Das Archiv bewahrt ältere Stadtbesuche. Kinderfreundlich und Brutal werden getrennt gespeichert. Unter Einstellungen kommst du mit «Zum Start» zurück.'],
      ['Unterwegs', 'W oder Stick nach vorne folgt deinem Blick. A und D bewegen dich seitwärts. Zum Umsehen über die freie Fläche wischen, mit der Maus ziehen oder ← / → drücken. C wechselt die Perspektive. Umschalt zum Sprinten, Leertaste zum Springen oder Bremsen.'],
      ['Interagieren', 'E führt die goldene Aktion aus. X wählt die zweite Aktion. Drücke neben einem besetzten Fahrzeug fünfmal hintereinander auf die Aktionstaste.'],
      ['Gespräche', 'Schau zu einer Person und tippe auf ihren Namen oder drücke F. Stehen mehrere Leute beieinander, kannst du im Gespräch unter «Auch in der Nähe» zu einer anderen Person wechseln.'],
      ['Eine eigene Geschichte', 'J öffnet die Missionen. Im Reiter Geschichte hilfst du Mina bei ihrem Film. Für Sofias Pizzaschicht und die Suche nach Lu öffnest du Klassiker. Unter Freizeit findest du kleine Herausforderungen.'],
      ['Weg finden', 'M öffnet die Karte. Mit zwei Fingern zoomen, ziehen oder antippen. Beim Fahren folgt die goldene Linie den Strassen. Punkte zeigen den direkten Weg zum Ziel. Mit „Merken“ speicherst du Orte.'],
      ['Stadtbus', 'T oder Handy → Orte öffnet den Fahrplan. Stell dich auf das gelbe H. Die Fahrt ist kostenlos. Deinen Wagen findest du danach auf der Karte. Während einer Lieferung oder Fahndung fährt der Bus ohne dich.'],
      ['Bei Freunden', 'Spiele mit Toni Deckelschach oder löse ein Stoffmuster bei Rosa am Nordbahnhof. Im Inventar findest du die Wege und deine Rekorde. Für den ersten Sieg gibt es je einen besonderen Rucksack.'],
      ['Fahrzeuge', 'Steuere und beschleunige mit dem Stick. Bremse vor dem Aussteigen. H hupt, L schaltet das Licht. Steigen mit ↑ am Bildschirm oder I, sinken mit ↓ oder K. Für die Sportmaschine auf der Piste 54 km/h erreichen.'],
      ['Driften und Springen','Gas halten, einlenken und kurz bremsen. Dann gegenlenken. Suche «Schanze» auf der Karte und folge den gelben Pfeilen mit Anlauf.'],
      ['Wasser und Dächer', 'Am Muschelstrand kannst du ins Wasser laufen. Mit der Aktionstaste nutzt du das Boot. An vielen Hinterhöfen hängen Leitern. Zum Abstieg an dieselbe Dachkante gehen.'],
      ['Fototour', 'Z oder „Foto machen“ im Fotoalbum hält die Spielwelt fest. Für jede der zwei Routen mit je zwölf Motiven wartet im Stadtpass eine Prämie.'],
      ['Gefahr', 'Q oder das Fadenkreuz aktiviert die Zielansicht. Mit R oder der roten Taste schiesst du. Erwachsene können in beiden Modi getroffen werden. Kinder und Tiere bleiben geschützt. Sterne zeigen die Fahndung.'],
      ['Pausieren und Speichern', 'P öffnet dein Handy und pausiert die Stadt. Unter Speichern kannst du den Spielstand als Datei exportieren. Ist der Browserspeicher verfügbar, speichert das Spiel zusätzlich automatisch.'],
    ]) body.append(line(title, text));
  }
  function savePanel() {
    if(state.chapterReplay){
      body.append(line('Wiederholung','Deine Welt bleibt erhalten. Zurück über Einstellungen → Kapitel → Zurück zur Welt.'));
      return;
    }
    const info = backupInfo();
    const paused = ctx.saveFailed;
    body.append(line(paused ? 'Speichern pausiert' : 'Automatischer Spielstand · ' + ctx.slot,
      paused ? 'Änderungen gelten nur für diese Runde. Exportiere vor dem Verlassen eine Datei. Später kannst du sie hier wieder importieren.' :
        'Dieser Browser speichert deinen aktuellen Stand regelmässig und bei der Rückkehr zum Lernbereich.',
      button(paused ? 'Erneut versuchen' : 'Jetzt sichern', () => {
        if (paused && !confirm('Den aktuellen Stand im Browser speichern? Dabei wird ein vorhandener automatischer Spielstand ersetzt.')) return;
        const ok = save(true);
        panel('save');
        message(ok ? 'Spielstand gesichert.' : 'Speichern nicht möglich. Nutze «Exportieren» für eine Datei.');
      }, 'save')));
    const tools = node('div', null, 'map-tools');
    const naming=node('form',null,'world-name-edit');
    const label=node('label','Welt '+ctx.slot+' benennen');
    const name=node('input');
    name.id='save-world-name';
    label.htmlFor=name.id;
    name.autocomplete='off';name.maxLength=24;
    name.placeholder='Name der Welt';
    name.value=state.worldName||'';
    const change=node('button','Umbenennen','game-button');
    change.type='submit';
    naming.append(label,name,change);
    naming.addEventListener('submit',event=>{
      event.preventDefault();
      const before=state.worldName;
      state.worldName=worldName(name.value);
      if(!paused&&!save()){
        state.worldName=before;
        message('Name konnte nicht gespeichert werden.');
        return;
      }
      name.value=state.worldName;
      message(paused?'Name nur für diese Runde geändert.':state.worldName?'Welt heisst jetzt «'+state.worldName+'».':'Welt zeigt wieder die Platznummer.');
    });
    body.append(naming);
    const write = button(info ? 'Ersetzen' : 'Anlegen', () => {
      if (info && !confirm('Deinen manuellen Spielstand ersetzen?')) return;
      if (manualSave()) { panel('save'); message('Manueller Spielstand gesichert.'); }
      else message('Der Browser konnte nicht speichern.');
    });
    if (!paused) tools.append(write);
    if (info) tools.append(button('Laden', () => {
      if (confirm(paused ? 'Diesen manuellen Spielstand nur für die aktuelle Runde laden? Ungesicherter Fortschritt geht verloren.' :
        'Aktuellen Fortschritt durch diesen manuellen Spielstand ersetzen?')) {
        if (!restore()) message('Der Spielstand konnte nicht geladen werden.');
      }
    }));
    if (!paused || info) body.append(line('Manueller Spielstand', info || 'Zusätzlicher Speicherplatz für den aktuellen Spielstand.', tools));
    const input = node('input');
    input.type = 'file';
    input.accept = '.json,application/json';
    input.hidden = true;
    input.addEventListener('change', async () => {
      const file = input.files?.[0];
      input.value = '';
      if (!file) return;
      if (file.size > saveFileLimit) { message('Diese Datei ist zu gross für einen Spielstand.'); return; }
      let next;
      try { next = unpackSave(await file.text(), state.rating); } catch { /* Report a failed read like an invalid file. */ }
      if (!input.isConnected || !menu.open) return;
      if (!next) { message('Ungültige Datei oder anderer Spielmodus. Dein Spielstand bleibt erhalten.'); return; }
      const details = 'Tag ' + next.day + ' · $' + next.money + ' · ' + next.activities.chapter + '/6 Kapitel';
      const question = ctx.saveFailed ? 'Nur für diese Runde laden? Ungesicherter Fortschritt geht verloren. Der Browserstand bleibt unverändert.' :
        'Den aktuellen automatischen Spielstand durch diese Datei ersetzen?';
      if (!confirm(details + '\n' + question)) return;
      if (!restore(next)) message('Import fehlgeschlagen. Prüfe den Speicherplatz im Browser.');
    });
    const actions = node('div', null, 'map-tools');
    actions.append(button('Exportieren', () => {
      try {
        const data = new Blob([packSave(state)], { type: 'application/json' });
        const link = node('a');
        link.href = URL.createObjectURL(data);
        link.download = 'Clearcut-' + new Date().toISOString().slice(0, 10) + '.json';
        body.append(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(link.href), 60000);
      } catch { message('Dieser Browser unterstützt den Export nicht.'); }
    }, 'save'), button('Importieren', () => input.click()));
    body.append(section('Sicherung als Datei'),
      caption('Die Datei enthält deinen Spielfortschritt mit Fotostempeln. Bilder, Geräteeinstellungen und Lerndaten bleiben hier.'),
      actions, input);
    body.append(caption('Beim Löschen der Websitedaten gehen lokale Spielstände verloren.'));
  }

  function open(kind, trigger, payload) {
    if(state.film.firstSteps&&['phone','inventory','calls','missions','standing'].includes(kind)){
      if(!menu.open)say({type:'notification',text:'Dein Handy liegt beim Sofa.'});
      return;
    }
    if(briefingLocked(state)&&!['standing','phone','map','inventory','settings','guide','save'].includes(kind)){
      if(menu.open)message('Erst Tobis Einführung abschliessen.');
      return;
    }
    if(!(kind==='taxi'&&garageTransfer(state))&&(state.film.scene==='approach'||state.film.directed&&!state.film.arrived&&
        ['evade','hideout'].includes(state.film.scene)&&!state.film.lostBag)&&
        ['taxi','bus','trip','garage','home','metro','voyage','journeys','discover','lift'].includes(kind)){
      if(menu.open)message('Strassen gesperrt · Folge der goldenen Spur.');
      return;
    }
    if(kind==='phone'&&!menu.open)homePage=0;
    if(state.jail&&['taxi','bus','trip','careers','coast','journeys','profession','walks','voyage'].includes(kind)){
      payload={notice:titles[kind]+' · Erst nach der Haft verfügbar'};
      kind='missions';
    }else if(activitiesOnHold(state)&&['careers','coast','journeys','walks'].includes(kind)){
      kind='missions';
      payload={notice:'Schliess zuerst die aktuelle Mission ab.'};
    }
    if(kind==='map'&&state.unit==='tunnel')kind='inventory';
    const sketch=kind==='inventory'&&(state.unit==='tunnel'||payload==='sewerPlan');
    if ((state.jail || inOpening(state) || state.construction?.operating || state.onTrain || state.busRide || state.ferry || state.crossing || state.swing || state.downhill) &&
      ['sideplay','sidegames','bus','trip','garage','home','wardrobe','high-street','venue','challenge','market','careers','journeys','coast'].includes(kind)) {
      if (menu.open) message('Hier gerade nicht verfügbar.');
      return;
    }
    if (trigger) origin = trigger;
    missionBack=current==='missions'&&(sketch||kind==='map'&&payload?.fromMission);
    const openingBag=kind==='inventory'&&(!menu.open||current!==kind);
    const raisePhone=isPhonePanel(kind)&&!isPhonePanel(current)||openingBag;
    endLift();
    const browsing=['phone','missions','profession','careers','trip'].includes(kind);
    if (!menu.open) { pause(browsing?'handset':undefined); menu.showModal(); }
    if(!browsing)ctx.records?.leaveBrowser?.();
    if (dispose) { dispose(); dispose = null; }
    if(openingBag)ctx.effect?.('zip');
    current = kind;
    arcadeTrack = kind === 'arcade' ? payload : null;
    menu.dataset.kind = kind;
    if(state.film.tour)visitLesson(state,kind);
    menu.toggleAttribute('data-handset',!sketch&&(isPhonePanel(kind)||kind==='inventory'));
    menu.toggleAttribute('data-sketch',sketch);
    el('phone-time').textContent = timeLabel(state);
    ctx.handset?.(kind === 'arcade' ? 'phone' : kind);
    heading.textContent = titles[kind];
    back.hidden = kind === 'phone' || kind==='entry' || kind==='signal' || kind==='desktop' || kind==='library'||kind==='metro';
    back.setAttribute('aria-label',missionBack?'Zur Mission':arcadeTrack ? 'Zur Spieleauswahl' : 'Zur Handy-Übersicht');
    status.hidden = true;
    body.replaceChildren();
    body.scrollTop = 0;
    if(kind==='standing')reputation();
    else if(kind==='friends'&&payload==='project')renderDistrictLife(state,tools,'project');
    else if(kind==='coop')dispose=ctx.coop.panel(body,close);
    else if(kind==='entry')dispose=renderDoor(tools,ctx);
    else if(kind==='signal')dispose=mountSignal(tools,ctx);
    else if(kind==='metro')metroPanel(tools);
    else if(kind==='bench')dispose=mountPress(tools,ctx,payload);
    else if(kind==='library')dispose=mountLibrary(tools,ctx);
    else if(kind==='arcade')dispose=mountPocketArcade(tools,payload);
    else if(kind==='desktop'){
      heading.textContent='RASTER 86';
      dispose=mountDesktop(tools,ctx);
    }
    else if(kind==='downhill')downhillPanel(tools);
    else if(kind==='waterbus')voyagePanel(tools,'water');
    else if(kind==='choices'){
      heading.textContent=payload.title||(state.jail?'Was möchtest du tun?':'Aktionen in der Nähe');
      if(payload.prompt)body.append(caption(payload.prompt));
      let picked=false;
      for(const option of payload.options||payload){
        const b=button('Wählen',()=>{
          if(picked)return;
          picked=true;
          close();
          ctx.chooseAction(option.id);
        });
        b.disabled=!!option.disabled;
        if(state.jail)b.setAttribute('aria-label','Wählen · '+option.label);
        const detail=[option.detail,Number.isFinite(option.distance)&&option.distance>=0&&Number.isFinite(option.x)?formatDistance(state,option):''].filter(Boolean).join(' · ');
        body.append(line(option.label,detail,b));
      }
    }
    else if(kind==='voyage'||kind==='railway'||kind==='gardens')voyagePanel(tools,kind==='railway'?'rail':kind==='gardens'?'gardens':payload);
    else if(kind==='neighbourhood')showNeighbourhood(tools);
    else if(kind==='walks')walkPanel(tools,payload);
    else if(kind==='walkorder')walkOrder(tools);
    else if(kind==='walkfair')walkFair(tools);
    else if(kind==='workshop')dispose=mountWorkshop(ctx,tools);
    else if (kind === 'trip') compareTravel(payload);
    else if (kind === 'profession') {
      const canPlan=goal=>!state.interior&&!state.jail&&!inOpening(state)&&!state.onTrain&&!state.busRide&&!state.ferry&&
        !state.crossing&&!state.swing&&!state.downhill&&!state.construction?.operating&&!isAcross(state)&&!isAcross(goal)&&distance(state,goal)>=8;
      const showTrip=(goal,picture)=>panel('trip',{goal,picture,from:'profession'});
      renderProfession({...tools,prefs,canPlan,showTrip,speak:ctx.speak,stopVoice:ctx.stopVoice,tab:payload?.tab});
      dispose=()=>ctx.stopVoice?.();
    }
    else if (kind === 'sideplay') dispose = extras.sideplay(payload);
    else if(kind==='calls') {
      mountCalls(ctx,tools,payload);
      dispose=()=>{closeFeeds(body);ctx.stopVoice?.();};
    }
    else if(kind==='hoops') dispose=mountHoops(ctx,tools);
    else if (kind === 'venue') {
      if (!venueFor(state)) { close(); return; }
      heading.textContent = venueFor(state).id==='cinema'?'Lichtspielhaus':venueFor(state).label;
      dispose = mountVenue(body, state, { close, routeFilm:ctx.routeFilm, complete: event => {
        close();
        say({ ...event, type: 'subtitle' });
        changed();
      } });
    } else {
      const render = { phone, map: cityMap, 'car-dealer':()=>renderDealer(tools), missions, contacts, messages, inventory, locations, photos, passport, bus, taxi, challenge,
        books, wardrobe, home, kitchen, lift, garage, settings, guide, food, 'high-street':highStreetShop, careers, friends, journeys, coast, radio, save: savePanel, ...extras }[kind];
      render?.(payload);
    }
    heading.focus({ preventScroll: true });
    if(raisePhone&&!sketch)raiseHandset();
  }
  back.addEventListener('click', () => current==='trip'?tripBack():panel(missionBack?'missions':current === 'sideplay' ? 'sidegames' : arcadeTrack ? 'arcade' : 'phone'));
  el('close-menu').addEventListener('click', close);
  function finishClose() {
    if (menu.open || !current) return;
    endLift();
    if (dispose) { dispose(); dispose = null; }
    current = '';
    ctx.handset?.('');
    body.replaceChildren();
    if (origin?.isConnected && !origin.hidden) origin.focus({ preventScroll: true });
    else el('canvas').focus({ preventScroll: true });
    origin = null;
    ctx.resume();
  }
  menu.addEventListener('cancel', event => { event.preventDefault(); close(); });
  menu.addEventListener('close', finishClose);
  return { open, close, get current() { return menu.open ? current : ''; } };
}
