import {BLOCK,districtFor,isRoad,parkSurface,publicSpaceFor,buildingFor,buildingDirectory,interiorFor,cityAttractions,civicSites} from './map.mjs';
import {inAlps} from './alpen.mjs';
import {inLicht,lichtBlock,lichtSurface} from './licht.mjs';
import {trainAt,trainStops} from './island.mjs';
import {railMotion,trainCars} from './rail-incident.mjs';
import {beachName} from './strand.mjs';
import {inWoods, cabins, mast, bell, butcher} from './pinewood-sites.mjs';
import {isSubmerged} from './dive.mjs';
import {islandPort,haven,harbour,underCabinRoof} from './outer-islands.mjs';
import {tramStops} from './licht-routes.mjs';
import {workshops} from './city-atlas.mjs';
import {alpineSnow} from './street-art.mjs';
import {createScore,musicFor} from './score.mjs';
import {deskPhone,missedCallPulse,roomLayout} from './premises.mjs';

const clamp=x=>Math.max(0,Math.min(1,x));
const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const underground=new Set(['sewer','outfall','tunnel','mine','cave']);
const ticking=new Set(['vault','return','leave','service','evade']);
const shopKinds=new Set(['shop','shopping','cafe','restaurant','pizzeria','cinema','arcade']);
const records=workshops.filter(p=>p.type==='vinyl');
const empty=[];
const nightMarket=buildingFor(civicSites.nightMarket).door;
let facades;
function nearest(s,points,limit){
  let hit=null, dist=limit;
  for(const p of points){
    const d=gap(s,p);
    if(d<dist){hit=p;dist=d;}
  }
  return hit;
}
function shopNear(s,i,j){
  if(!facades){
    facades=new Map();
    for(const p of buildingDirectory('all')){
      if(!shopKinds.has(p.kind))continue;
      const key=Math.floor(p.x/BLOCK)*64+Math.floor(p.z/BLOCK);
      if(!facades.has(key))facades.set(key,[]);
      facades.get(key).push(p);
    }
  }
  let found=null,limit=13;
  for(let x=i-1;x<=i+1;x++)for(let z=j-1;z<=j+1;z++){
    const p=nearest(s,facades.get(x*64+z)||empty,limit);
    if(p){found=p;limit=gap(s,p);}
  }
  return found;
}

export function environmentAt(s){
  const i=Math.floor(s.x/BLOCK),j=Math.floor(s.z/BLOCK);
  const port=islandPort(s.x,s.z);
  const across=lichtBlock(i,j), area=s.interior?zone(s):port===harbour?'airfield':port===haven||beachName(s.x,s.z)?'beach':across?.district||districtFor(i,j);
  const night=s.night || s.hour>=20 || s.hour<6;
  const rail=s.onTrain?trainAt(s.time+(s.railOffset||0)):null;
  const mode=s.crossing?.mode || (s.onTrain?'rail':s.busRide?'bus':s.ferry?'strait':s.metro?.ride?'metro':null);
  const speed=rail?rail.speed*railMotion(s):Math.abs(s.speed||0);
  if(underCabinRoof(s))return {area:'retreat',night,covered:true,
    local:{sample:'surf',level:.025,pitch:.77,point:null}};
  if(mode){
    const asWater=mode==='strait'||mode==='water';
    const sample=mode==='flight'?'propeller':mode==='rail'||mode==='metro'?'deckRail':mode==='bus'?'diesel':asWater?'marine':'tramDrive';
    const phase=mode==='metro'?clamp((s.time-s.metro.ride.start)/s.metro.ride.duration):s.crossing?.phase??.2;
    const motion=mode==='flight'?.22+.78*clamp(Math.min(phase,1-phase)*6):mode==='rail'?clamp(speed/22):mode==='bus'?clamp(speed/14):4*phase*(1-phase);
    return {area,night,mode,covered:true,local:{sample,level:.048+motion*.17,
      pitch:.64+.52*motion,point:null},asWater,rail};
  }
  if(s.interior){
    const market=s.interior===civicSites.nightMarket;
    const buzz=['shop','shopping','cafe','restaurant','pizzeria','garage'].includes(area);
    return {area,night,covered:true,local:market?{sample:'signHum',level:.075,pitch:.86,point:null}:
      buzz?{sample:'shopVent',level:.05,pitch:.9,point:null}:null};
  }
  if(s.x>510&&inWoods(s.x,s.z)){
    const point=nearest(s,cabins,16);
    const covered=!!point&&Math.abs(s.x-point.x)<2.32&&Math.abs(s.z-point.z)<1.92;
    const level=point?clamp(1-gap(s,point)/16):0;
    const sample=point===mast?'signHum':point===butcher?'shopVent':'interior';
    return {area:'pinewood',night,covered,local:point?{point,sample,level:level*.068,pitch:night?.77:.93}:null};
  }
  const platform=nearest(s,across?tramStops:trainStops,14);
  const shop=shopNear(s,i,j);
  const vinyl=nearest(s,records,13);
  const market=night && gap(s,nightMarket)<12?nightMarket:null;
  const nightlife=night && (market||area==='market'||area==='tide'||area==='spires');
  const covered=!!(platform&&gap(s,platform)<4 || shop&&gap(s,shop)<2.2);
  const point=vinyl||platform||market||shop;
  const level=point ? clamp(1-gap(s,point)/14) : 0;
  const local=point ? {point,level:level**1.45*(vinyl?.173:platform?.122:nightlife?.148:.139),
    sample:vinyl?'discIdle':platform&&across?'tramDrive':nightlife&&!platform?'signHum':'shopVent',
    pitch:(vinyl?1:platform?.76:nightlife?.92:1)+(across?.04:0)} : null;
  return {area,night,across:!!across,covered,local,platform,vinyl};
}
// Sparse, location-specific sounds. Each originates at an existing fixture.
// Use irregular pauses rather than looping impacts or adding silent sources.
const rooms={
  pizzeria:['oven',5.8,['pan','crockery','clink']],
  restaurant:['table',6.6,['crockery','pour','clink']],
  cafe:['counter',5.4,['pour','clink','crockery']],
  gym:['equipment',5.5,['clutch','body1','squeak']],
  garage:['tools',7.3,['hammer','clutch','bolt']],
  hangar:['lift',8.4,['bolt','hammer','shutter']],
  office:['desk',7.6,['paper','switch','paper']],
  shop:['counter',7.2,['cash','paper','zip']],
  shopping:['counter',6.6,['paper','cash','switch']],
  cinema:['screen',4.6,['projector','projector','boardCreak']],
  arcade:['arcade',5.7,['marble','cash','switch']],
  terminal:['ticket',7.4,['panel','paper','wardBell']],
  station:['ticket',9.4,['trainBell','barrier','paper']],
  warehouse:['crate',8.3,['pipe','boardCreak','drip']],
  police:['desk',7.7,['radioIn','paper','latch']]
};
const civicAreas=new Map(cityAttractions.map(({id,kind})=>[id,kind]));
Object.assign(rooms,{
  museum:['shelf',9.4,['camera','steps','boardCreak']],
  school:['desk',9.1,['paper','paper','wardBell']],
  customs:['crate',8.3,['shutter','paper','hammer']],
  hospital:['desk',7.4,['wardBell','paper','monitor']]
});
const motors={car:'saloon',police:'saloon',taxi:'saloon',motorcycle:'moto',truck:'diesel',
  van:'diesel',bus:'diesel',ambulance:'diesel',fire:'diesel',plane:'propeller',boat:'marine',jetski:'marine',helicopter:'rotor'};
const menus=new Set(['notice','key0','key1','key2','key3','ring','phone','zip','select','coin','static','tuned','magnet','work-stop','work-page']);
export const uiCue=id=>menus.has(id);
export const mixGroup=id=>menus.has(id)?'menu':'effects';

// Match the same sign convention as the street map and camera-relative stick.
export function panFrom(s,source,bearing=s.heading||0){
  if(!Number.isFinite(source?.x)||!Number.isFinite(source?.z))return 0;
  const x=source.x-s.x,z=source.z-s.z;
  return .92*(z*Math.sin(bearing)-x*Math.cos(bearing))/Math.max(1.3,Math.hypot(x,z));
}
function zone(s){
  if(s.interior){
    const location=s.unit?.split(':')[0]||civicAreas.get(s.interior);
    if(location)return location;
    const building=buildingFor(s.interior);
    return building?.civic||building?.kind||'inside';
  }
  return districtFor(Math.floor(s.x/BLOCK),Math.floor(s.z/BLOCK));
}

export function floorAt(s){
  if(s.swimming)return 'wade';
  if(underCabinRoof(s))return 'board';
  if(s.unit==='metro'&&s.z>5.5)return 'metal';
  if(s.interior){
    const place=zone(s);
    if(underground.has(place))return 'wet';
    if(place==='vault'||place==='service'||place==='cell')return 'metal';
    if(['apartments','house','suite','villa','home','cafe','shop','pizza','pizzeria','restaurant'].includes(place))return 'board';
    return 'tile';
  }
  if(s.onRoof)return 'metal';
  if(alpineSnow(s))return 'snow';
  const {x,z}=s, cx=Math.floor(x/BLOCK),cz=Math.floor(z/BLOCK);
  if(inLicht(x,z)&&lichtSurface(x,z)==='bridge')return 'metal';
  if(isRoad(x,z))return s.weather==='rain'?'wet':'slab';
  if(x>510&&inWoods(x,z)){
    const hut=nearest(s,cabins,2.3);
    if(hut&&Math.abs(s.z-hut.z)<1.84)return 'board';
    return parkSurface(x,z)==='grass'?'grass':'earth';
  }
  const place=zone(s),patch=publicSpaceFor(cx,cz);
  if(place==='beach'||beachName(x,z))return 'sand';
  const cover=parkSurface(x,z);
  if(cover)return cover==='path'?(s.weather==='rain'?'wet':'slab'):'grass';
  if(patch&&Math.abs(x-patch.x)<13&&Math.abs(z-patch.z)<13){
    if(patch.kind==='court')return 'board';
  }
  if(place==='park'||place==='heights')return 'grass';
  if(inAlps(x,z)||place==='coast')return 'earth';
  if(place==='docks'||place==='airfield')return 'metal';
  return s.weather==='rain'?'wet':'slab';
}

export function motorAt(type,speed){
  const source=motors[type];
  if(!source)return null;
  const v=Math.abs(speed);
  if(source==='rotor'||source==='propeller'||source==='marine'){
    const power=clamp(v/(source==='marine'?21:32));
    return {source,gear:0,pitch:.74+.76*power,volume:.14+.16*power};
  }
  const interval=source==='diesel'?5:source==='moto'?7:6.4;
  const gear=speed<0?0:Math.min(4,Math.floor(v/interval));
  const rev=clamp((v-gear*interval)/interval);
  return {source,gear,pitch:.69+Math.min(1,v/5)*.48+rev*.65+gear*.11,
    volume:.077+.102*clamp(v/7)+.055*rev};
}
export function timePressure(s){
  const f=s.film;
  if(!f||s.defeat||s.arrest||s.jail)return null;
  if(f.scene==='fuse')return Math.max(0,5+f.since-s.time);
  if(f.retreatAt>s.time)return f.retreatAt-s.time;
  if(f.dispatchAt>s.time&&ticking.has(f.scene))return f.dispatchAt-s.time;
  if(f.scene==='shelter'&&f.hideBy>s.time&&f.hideBy-s.time<=15)return f.hideBy-s.time;
  return null;
}

const exposedRides = new Set(['motorcycle','bike','skate','boat','jetski']);

// Two counter-panned beds replace the previous ambient counterpoint in rain.
// Gusts breathe at different rates, so the two short source loops do not
// phase-lock. Roof, awning, open air and cabin keep distinct balances.
function rainBeds(stage,s,bearing,covered,mode,now,speaking){
  const cabin = !!(mode || s.inCar && !exposedRides.has(s.rideType));
  const roof = !!s.interior||underCabinRoof(s);
  const flow = cabin ? clamp(Math.abs(s.speed || 0) / 25) : 0;
  const gust = .91 + Math.sin(now*.46)*.115 + Math.sin(now*1.21+.6)*.055;
  const wind = Math.sin((bearing || 0)-.98)*.38;
  const light = roof ? .022 : cabin ? .034 + flow*.025 : covered ? .067 : .143;
  const heavy = roof ? .046 : cabin ? .085 + flow*.044 : covered ? .098 : .064;
  const shell = roof || cabin || covered;
  const duck = speaking ? .74 : 1;
  stage.bed(shell?'opposite':'rain','rain',light*gust*duck,
    (roof?.52:cabin?.76:covered?.86:1.06) + (gust-.91)*.079,wind-.22,'city',.17);
  stage.bed(shell?'rain':'opposite','wash',heavy*(.5+.53*gust)*duck,
    (roof?.63:cabin?.93+.24*flow:covered?.81:.74)+(gust-.91)*.12,.33-wind*.57,'city',.21);
}

export function createSoundscape(stage,records){
  const score=createScore(stage);
  let last=null,previousStep='',foot=0,beat=0,roll=0;
  let nextAir=0,nextLocal=0,nextPass=0,nextDetail=0,nextAnimal=0,nextBrakes=0,nextBreath=0,nextBlade=0,nextBell=0;
  let lastShot,lastCollision,lastWarning,lastBite,lastCount,lastRaid,lastGesture,lastRetreat;
  let nextHarbour=0,nextDispatch=0,harbourTurn=0,roomTurn=0,nextHeart=0;
  let nextHorn=0,nextNeedle=0,nextSpatter=0,lastPlatform=null;
  let lastWoods=null,nextWoods=0;
  let lastRailHit=null;
  let take=0,lastPulse=0;
  const flip=(base=1)=>base*[.958,1.04,.981,1.023,1.065,.93][take++%6];
  const voice=(id,volume,options)=>stage.trigger(id,volume,options);
  const at=(id,volume,pan=0,pitch=1,delay=0,group='effects')=>voice(id,volume,{pan,pitch,delay,group});
  const city=(id,volume,pan=0,pitch=1,delay=0)=>at(id,volume,pan,pitch,delay,'city');
  function reset(browsing=false){
    score.stop();
    if(browsing)records?.browse();
    else records?.pause();
    stage.stop('city');
    stage.stop('effects');
    last=null;
    previousStep='';
    lastPulse=0;
    lastCount=lastRaid=undefined;
    nextHarbour=nextDispatch=nextHeart=roomTurn=0;
    nextHorn=nextNeedle=nextSpatter=0;
    lastWoods=null;nextWoods=0;
    lastPlatform=null;
    nextAir=nextLocal=nextPass=nextDetail=nextAnimal=nextBrakes=nextBreath=nextBlade=nextBell=beat=0;
  }
  function shot(s,bearing){
    const e=s.shot;
    if(!e||e===lastShot||e.interior!==s.interior||s.time-e.at>.19)return;
    lastShot=e;
    const npc=!e.player&&(e.hitId==='hero'||gap(e,s)>.7);
    const key=npc?'pistol':({sniper:'rifle',compact:'burst',mg:'burst'}[s.life?.item]||'pistol');
    const i=roll++%3,pan=npc?panFrom(s,e,bearing):.09;
    const local=!!s.interior;
    const heavy=!npc&&s.life?.item==='mg';
    const strength=npc?.59/(1+gap(e,s)*.072):heavy?.59:.84;
    at(key+i,strength,pan,flip((heavy?.82:1)*(s.leap?.73:1)));
    if(heavy)at('bolt',.102,-.24,flip(1.53),.042);
    at(local?'room':'alley',strength*(local?.44:.31),-.62*pan,flip(),local?.026:.069);
    if(!npc)at('brass'+i,.104,.69,flip(),key==='rifle'?.48:.23);
    const hit=e.hit,surface=e.surface;
    const reach=hit||surface?gap(e,hit||surface):20;
    const p=hit||surface?panFrom(s,hit||surface,bearing):-.34;
    const volume=(npc?.43:.58)/(1+.056*reach),delay=.046+Math.min(.24,reach*.003);
    if(hit){
      at('body'+i,volume,p,flip(),delay);
      if(e.blood&&s.rating==='brutal'&&s.graphicHits!==false)at('splat'+i,volume*.78,p,flip(),delay+.027);
      if(!npc&&e.reaction!=null&&s.rating==='brutal')at('wince'+e.reaction,Math.min(.52,.14+volume*.75),p,flip(.96),delay+.095);
      else if(!npc&&e.blood&&s.rating==='brutal')at('wince'+i,volume*.49,p,flip(),delay+.054);
    }else if(surface?.metal){
      at('bars',volume*.84,p,flip(1.42),delay);
      at('chip'+i,volume*.67,p,flip(1.32),delay+.034);
    }else if(!npc)at('chip'+i,surface?volume:local?.26:.14,p,flip(),delay);
  }
  function play(cue,data){
    if(!stage.ready)return false;
    const i=roll%3;
    switch(cue){
      case 'shot':if(!data?.shot)return false;shot(data,data.heading);break;
      case 'hit':at('body'+i,.35,-.08,flip(.79));at('wince'+i,.19,.08,flip(1.24),.054);break;
      case 'heartbeat':at('heartbeat',.33,0,flip());break;
      case 'train':at('trainBell',.17,.33,flip());break;
      case 'camera':at('camera',.31,.08,flip());break;
      case 'strap':at('cloth'+i,.26,-.09,flip());at('latch',.24,.19,1.38,.13);break;
      case 'bike':at('pedal',.27,.13,flip());break;
      case 'car-door':at('latch',.29,.44,.96);at('door',.36,.46,.94,.28);break;
      case 'strike':at('body'+i,.59,.12,flip());break;
      case 'bench-seat':
        at('cloth'+i,.27,.12,flip(.85));at('body'+i,.16,.03,.75,.12);break;
      case 'bench-grip':
        at('bolt',.21,-.31,flip(.89));at('metal'+i,.23,.31,flip(.87),.082);
        at('breath',.12,.04,flip(.94),.13);break;
      case 'bench-lift':
        at('cloth'+i,.16,.06,flip());at('breath',.26,0,flip(.88),.033);
        at('brass'+i,.12,-.17,.68,.286);break;
      case 'bench-slip':
        at('cloth'+i,.18,-.04,flip());at('wince'+i,.16,0,flip(.9),.051);
        at('metal'+i,.13,.28,.71,.37);break;
      case 'bench-rack':
        at('metal'+i,.4,-.36,.7);at('bolt',.36,.36,flip(1.06),.047);
        at('brass'+i,.16,-.24,.84,.122);break;
      case 'zip':at('zip',.44,0,flip(),0,'menu');break;
      case 'door':at('latch',.39,.24,flip());at('hinge',.16,-.18,flip(),.06);at('door',.37,-.22,flip(),.41);break;
      case 'coin':at('coins',.32,.09,flip(),0,'menu');break;
      case 'cuffs':at('bolt',.47,.14,1.24);at('brass'+i,.14,-.12,flip(),.086);break;
      case 'file':at('file',.41,.07,flip());break;
      case 'scope':case 'dry':at('dry',.41,.21,flip());break;
      case 'jump':at('cloth'+i,.24,.16,flip());at('heel'+i,.14,-.12,1.15);break;
      case 'rush':at('whip0',.38,-.32,.6);at('swell',.21,.24,.86);at('heartbeat',.28,0,.82,.24);break;
      case 'land-dive':at('heel'+i,.39,-.2,.71);at('body'+i,.2,.09,.65,.05);break;
      case 'grenade':case 'pulse':case 'flare':
        at('bolt',.32,.1,1.71);at('cloth'+i,.27,.41,flip(),.054);break;
      case 'explosion':at('boom',.92);at('alley',.45,-.2,.84,.14);break;
      case 'crash':at('crumple',.73,.09,flip());at('glass',.36,-.32,flip(),.047);break;
      default:return false;
    }
    roll++;
    return true;
  }
  function step(s,land){
    const kind=floorAt(s),running=Math.abs(s.speed)>5;
    const index=[0,2,1,3,2,0,3,1][foot++%8];
    const id=kind+index;
    if(id===previousStep)return;
    previousStep=id;
    const pan=foot%2?.16:-.16;
    const strength=land?.5:running?.318:.229;
    const pitch=(running?1.046:1)*[1,.958,.994,1.03][foot%4];
    at(id,strength,pan,pitch);
    if(land)at('heel'+(foot%3),.31,-pan,.93,.043);
    if(s.interior&&!['suite','shop','house'].includes(zone(s)))at(id,strength*.18,-pan,.86,underground.has(s.unit)?.126:.067);
    if(running&&foot%3===0)at('cloth'+(Math.floor(foot/3)%3),.051,-pan,flip(.96));
  }
  function travel(s,change,now){
    const type=s.inCar?s.rideType:null,pace=Math.abs(s.speed||0);
    if(type||last?.type){
      const m=type&&motorAt(type,s.speed||0);
      const amount=clamp(pace/23), bike=type==='bike',skate=type==='skate',boat=type==='boat'||type==='jetski';
      if(m&&last&&type!==last.type)at('starter',.32,-.07,flip());
      const active=m&&!(s.parked?.damage>=100)&&s.parked?.fuel!==0;
      stage.bed('engine',active?m.source:null,m?.volume,m?.pitch,-.07,'effects',.065);
      const surface=!type||type==='plane'||type==='helicopter'?null:
        skate?'wheels':bike?'chain':boat?'surf':'tyres';
      const force=type?clamp(pace/(skate||bike?6:23)):0;
      stage.bed('tyre',surface,s.rideLift>.08?0:.11*force,.73+force*.71,.17,'effects',.085);
      if(surface && !boat && s.rideImpact?.landed && s.rideImpact.at!==last?.landing) {
        at('body1',.19+s.rideImpact.force*.4,-.08,.71);
        at('metal0',.09,.15,.81,.048);
      }
      if(s.weather==='rain'&&m&&surface==='tyres'&&type!=='motorcycle'&&now>=nextBlade&&!alpineSnow(s)){
        at('blade',.108,-.24,.96);
        at('blade',.086,.24,1.09,.62);
        nextBlade=now+2.82-amount*1.13;
      }
      if(last?.type===type&&m){
        if(last.gear!==m.gear&&m.gear>last.gear)at('clutch',.142,.24,flip());
        const accel=(pace-last.pace)/Math.max(.01,now-last.time);
        if(now>=nextBrakes&&surface&&!boat&&!s.rideLift&&last.pace>7&&(accel< -19||s.slideDistance>1)){
          at('skid',.16+amount*.18,.19,flip());nextBrakes=now+.79;
        }
      }
    }
    if(s.climb?.rung>=0 && s.climb.rung!==last?.rung && !change){
      const i=s.climb.rung, pan=i%2?.18:-.18;
      at('metal'+(i%4),.17,pan,i%2?1.04:.94);
      if(i%3===0)at('cloth1',.054,-pan,.88,.047);
    }
    if(last&&!type&&!last.type&&!change&&!s.onTrain&&!s.busRide&&!s.ferry&&!s.crossing&&!s.swing&&
      !s.downhill&&!s.climb&&!s.plunge&&!s.defeat&&!s.arrest&&s.knockedAt==null&&!s.seat&&!s.jumpAge){
      const d=gap(last,s);
      if(s.footwork?.tripAt!=null && s.footwork.tripAt!==last.tripAt && now-s.footwork.tripAt<.22){
        at('heel1',.34,-.14,.82);
        at('cloth2',.38,.23,.79,.19);
        at('heel2',.32,.27,.72,.3);
      }
      if(last.airborne) {step(s,true);beat=0;}
      else if(s.footwork && !s.swimming) {
        if(pace>.16 && d>.001 && (!last.pace || last.plant!==s.footwork.plant))step(s,false);
      }
      else if(d<2.5&&pace>.16&&d>.001){
        beat+=d;
        const stride=s.swimming?1.28:pace>5?1.71:1.42;
        if(beat>=stride||!last.pace){step(s,false);beat%=stride;}
      }else beat=0;
    }
    if(!s.inCar&&now>=nextBreath&&!s.talkTarget&&!s.defeat&&(s.health<26||s.dizzy||pace>6.6)){
      at('breath',s.health<26?.143:.065,0,flip(.91));
      nextBreath=now+(s.health<26?1.18:2.95);
    }
    // A short two-beat warning followed by a rest. The death sequence
    // owns its own pulse and the danger counter must remain intelligible.
    if(s.health>0&&s.health<=24&&!s.defeat&&!s.talkTarget&&!s.arrest&&now>=nextHeart&&
      (timePressure(s)??12)>10){
      const risk=1-s.health/24,level=.125+.088*risk;
      at('heartbeat',level,0,1.02+.22*risk);
      at('heartbeat',level*.71,0,1.05+.16*risk,.8-.25*risk);
      nextHeart=now+4.7-1.86*risk;
    }
  }
  function indoors(s,area,bearing,now){
    if(s.talkTarget||s.film?.talking||s.stars||s.aiming||s.film?.raid||s.defeat||
      s.arrest||s.police?.interview||s.doorPuzzle||s.film?.scene==='shelter'||s.film?.scene==='stand')return 1.7;
    const [fixture,interval,options]=rooms[area];
    const points=interiorFor(s.interior)?.fixtures?.filter(f=>f.kind===fixture);
    if(!points?.length)return interval;
    const source=points[roomTurn%points.length],pan=panFrom(s,source,bearing);
    const v=.196/(1+gap(s,source)*.083),id=options[roomTurn++%options.length];
    city(id,v,pan,flip(.97),.16);
    if(id==='hammer'||id==='projector')city(id,v*.79,pan,flip(.89),id==='hammer'?.49:1.33);
    if(id==='pour')city('clink',v*.58,pan,flip(1.14),.94);
    if(id==='marble'){
      city('glassKeys',v,pan,1.34,.36);city('glassKeys',v*.84,pan,2,.5);
    }
    return interval+.88*Math.sin(now*1.81);
  }

  function woods(s,bearing,now,night,quiet){
    const cue=s.pinewood?.cue;
    if(cue&&cue!==lastWoods&&now-cue.at<.61){
      lastWoods=cue;
      const pan=panFrom(s,cue,bearing);
      if(cue.id==='knock'){
        city('paper',.23,pan,.81);
        for(let i=0;i<3;i++)city('board2',.42,pan,.67+i*.053,.24+.31*i);
      }else if(cue.id==='ring'){
        for(let i=0;i<3;i++)city('wardBell',.24,pan+[0,-.19,.19][i],[.83,.64,1.09][i],.7*i);
      }else if(cue.id==='static')city('breakIn',.3,pan,.68);
      else if(cue.id==='found'){
        city('wardBell',.19,pan,1.09);
        city('radioIn',.25,pan,.86,.25);
      }else if(cue.id.startsWith('key')){
        city('switch',.21,pan,1.02);
        city('wardBell',.194,pan,[.64,.83,1.09][Number(cue.id.at(-1))],.04);
      }else if(cue.id==='release'){
        city('latch',.22,pan,1.23);
        for(let j=0;j<4;j++)city('earth'+j,.18-.027*j,pan-.075*j,1.3,.25+j*.18);
      }else if(cue.id==='pickup')city('zip',.19,pan,.88);
      nextWoods=now+4.25;
    }
    if(quiet||now<nextWoods||s.inCar)return;
    const pan=panFrom(s,bell,bearing);
    if(night){
      if(s.pinewood?.step===1&&gap(s,bell)<60){
        for(let j=0;j<3;j++)city('board2',.11,pan,.72,.32*j);
      }else{
        city('boardCreak',.093,-.54,.66);
        city('flutter',.083,.61,.84,1.39);
      }
    }else city('flutter',.119,.6*Math.sin(now*.61),.93);
    nextWoods=now+7.62+1.28*Math.cos(now*.85);
  }
  function air(s,bearing,windy,now,speaking){
    if(isSubmerged(s)){
      stage.bed('floor','surf',.059,.43,-.16);
      stage.bed('opposite','wash',.028,.39,.29);
      for(const id of ['rain','locale','siren']) stage.bed(id,null);
      nextAir=now+.122;
      return;
    }
    const {area,night,across,mode,asWater,platform,vinyl,local,covered}=environmentAt(s);
    const inside=!!s.interior||area==='retreat', wet=underground.has(area), snow=!inside&&alpineSnow(s);
    const water=asWater || (!inside&&!mode&&(s.swimming||(s.rideType==='boat'||s.rideType==='jetski')&&s.inCar||area==='coast'||area==='beach'||area==='docks'||
      across&&Math.min(Math.abs(s.x+720),Math.abs(s.z+60),Math.abs(s.z-180))<18));
    const open=windy||s.swing||s.onRoof||s.downhill;
    const cabin=inside||mode&&!water;
    const forest=area==='pinewood';
    const bed=cabin?'interior':water?'surf':open||forest||['park','heights','garden'].includes(area)?'wind':'boulevard';
    const wetWeather=s.weather==='rain'&&!snow&&!wet&&mode!=='metro'&&area!=='metro'&&area!=='vault';
    stage.bed('floor',bed,cabin?.045:water?.109:open?.105:s.inCar?.051:night?.073:.103,
      forest&&night?.71:inside&&wet?.78:open||across?1.12:1,-.26);
    if(wetWeather)rainBeds(stage,s,bearing,covered,mode,now,speaking);
    else {
      stage.bed('opposite',area==='retreat'?'wind':forest?'wash':wet?'surf':inside?'boulevard':across?'surf':bed==='boulevard'?'wind':'tyres',
        inside?wet?.058:.02:mode?.019:water?.025:across?.034:open?.027:.041,inside?.64:across?.87:.78,.42);
      stage.bed('rain',null);
    }
    stage.bed('locale',local?.sample,local?.level,local?.pitch,local?panFrom(s,local.point,bearing):0);
    const quiet=speaking||s.stars||s.aiming||s.defeat;
    if(forest)woods(s,bearing,now,night,quiet);
    if(wetWeather&&!quiet&&!inside&&!mode&&now>=nextSpatter){
      const shelter=covered&&!s.inCar;
      const pan=Math.sin(now*1.29-.47);
      city(shelter?'drip':'singleSplash',shelter?.068:s.inCar?.051:.047,pan*.7,.8+Math.abs(pan)*.39);
      nextSpatter=now+(shelter?1.9:3.2)+Math.sin(now*.81)*.69;
    }
    if(!quiet && vinyl && gap(s,vinyl)<7 && now>=nextNeedle){
      city('needle',.103/(1+gap(s,vinyl)*.09),panFrom(s,vinyl,bearing),flip(.91));
      nextNeedle=now+12.7+Math.sin(now)*2.6;
    }
    const arrived=platform && !across && trainAt(now+(s.railOffset||0)).stop===platform;
    const hit=s.railIncident;
    if(hit&&hit!==lastRailHit&&!inside&&hit.elapsed<.35){
      const point=trainAt(now+(s.railOffset||0),trainCars[hit.coach]);
      const pan=panFrom(s,point,bearing),level=.29/(1+gap(s,point)*.019);
      city('barrier',level,pan,1.2);
      if(hit.damage===100&&s.moment?.shot?.id!=='train-brake'){
        city('skid',level*1.3,pan,.68);
        city('trainBell',level*.7,pan,.79);
      }
    }
    lastRailHit=hit;
    if(arrived && !lastPlatform && !quiet)city('trainBell',.12,panFrom(s,platform,bearing),.94);
    lastPlatform=arrived?platform:null;
    const p=s.police;
    let nearest=p?.active&&p.emergency?p:null;
    for(const v of s.responseVehicles||[]){
      if(v.active&&v.emergency&&(!nearest||gap(s,v)<gap(s,nearest)))nearest=v;
    }
    const f=s.film||{},outside=inside&&f.scene==='raid'&&f.raid?.hits<2;
    const pos=outside||inside&&f.scene==='evade'&&p?.active;
    const proximity=pos?.33:inside?0:clamp(s.siren||0);
    const rotor=!pos&&nearest?.air&&nearest.rideType==='helicopter';
    const tone=nearest?.rideType==='ambulance'?1.24:.98;
    stage.bed('siren',proximity>.045?(rotor?'rotor':'wail'):null,pos?.061:.19*proximity**1.55,
      pos?.84:tone,pos?.41:panFrom(s,nearest,bearing));
    if(proximity>.29&&now>=nextDispatch&&!speaking){
      const pan=pos?.39:panFrom(s,nearest,bearing);
      city('radioIn',pos?.061:.105,pan,flip(.97));
      city('breakIn',pos?.046:.081,pan,flip(),.17);
      nextDispatch=now+9.4+proximity*3.2;
    }
    if(water&&now>=nextHarbour&&!s.inCar&&!quiet){
      city(harbourTurn%3===2?'foghorn':'gull',harbourTurn%3===2?.093:.056,
        harbourTurn%2?.73:-.65,flip(.94),.24);
      nextHarbour=now+9.8+Math.cos(now)*1.76;
      harbourTurn++;
    }
    if(now>=nextDetail&&!speaking){
      if(wet)city('drip',.21,Math.sin(now)*.78,flip(.94));
      else if(area==='clinic'){
        const bed=s.unit==='clinic'?{x:2.15,z:2.65}:interiorFor(s.interior)?.fixtures.find(f=>f.kind==='bed');
        if(bed)city('monitor',.12/(1+gap(s,bed)*.075),panFrom(s,bed,bearing),.94);
      }
      else if(area==='vault')city('bars',.077,-.57,.54);
      else if(area==='cell')city('latch',.104,.7,flip(.83));
      else if(!inside&&!s.inCar&&area==='park')city('flutter',.093,.46,flip(1.16));
      nextDetail=now+(inside&&Object.hasOwn(rooms,area)?indoors(s,area,bearing,now):
        area==='clinic'?1.26:wet?2.34+.84*Math.sin(now):6.4);
    }
    nextAir=now+.122;
  }
  function neighbours(s,traffic,people,bearing,now,speaking){
    if(!speaking&&now>=nextLocal){
      const somebody=people.find(a=>a.visible&&!a.animal&&!a.seat&&a.pose==='run'&&gap(a,s)<12);
      if(somebody)city('steps',.2/(1+.13*gap(s,somebody)),panFrom(s,somebody,bearing),flip());
      nextLocal=now+(somebody?.81:.37);
    }
    if(!speaking&&!s.interior&&!s.onTrain&&!s.crossing&&now>=nextPass){
      const near=traffic.find(a=>a.visible&&!a.abandoned&&Math.abs(a.speed)>3&&gap(s,a)<16);
      if(near){
        const pan=panFrom(s,near,bearing),boost=.18/(1+.086*gap(s,near));
        const approaching=(s.x-near.x)*Math.sin(near.heading||0)+(s.z-near.z)*Math.cos(near.heading||0)>0;
        city('tyres',boost,pan,approaching?1.32:1.01);
        city(motors[near.rideType]||'saloon',boost*.74,pan,approaching?1.5:1.07);
        nextPass=now+1.73;
      }else nextPass=now+.31;
    }
    if(!speaking&&!s.interior&&!s.onTrain&&!s.crossing&&!s.busRide&&!s.ferry&&!s.stars&&now>=nextHorn){
      const source=traffic.find(a=>a.visible&&!a.abandoned&&Math.abs(a.speed)>2.5&&gap(s,a)>18&&gap(s,a)<65);
      if(source)city('cityHorn',.119/(1+gap(s,source)*.017),panFrom(s,source,bearing),flip(.91));
      nextHorn=now+(source?17+Math.sin(now)*3.2:3.4);
    }
    if(!speaking&&now>=nextAnimal) {
      const a=people.find(a=>a.animal&&a.visible&&gap(s,a)<5.6&&
        (a.kind==='cat'||a.kind==='dog'||a.pose==='fly'));
      if(a&&!a.guard&&!s.talkTarget&&!s.stars){
        city(a.kind==='cat'?'mew':a.kind==='dog'?'bark':'flutter',.138/(1+.176*gap(s,a)),panFrom(s,a,bearing),flip());
        nextAnimal=now+9.32;
      }else nextAnimal=now+.41;
    }
    for(const a of people){
      if(!a.guard||!a.warningAt||gap(s,a)>5)continue;
      if(a.warningAt!==lastWarning&&now-a.warningAt<.2){
        at('growl',.44,panFrom(s,a,bearing),flip());lastWarning=a.warningAt;
      }
      if(a.biteAgain>now+3.88&&lastBite!==a.biteAgain){
        lastBite=a.biteAgain;
        at('bark',.48,panFrom(s,a,bearing),1.12);
        at('rrip',.31,0,1.12,.082);
      }
    }
    const bite=s.guardBite;
    if(bite?.defended&&bite!==lastRetreat&&now-bite.reply>=.52&&now-bite.reply<.76){
      lastRetreat=bite;
      city('scoot',.29,panFrom(s,bite.dog,bearing),flip());
    }
  }
  function drama(s,bearing,now){
    const f=s.film||{},raid=f.scene==='raid'&&f.raid;
    if(s.shot)shot(s,bearing);
    if(s.liveImpacts&&s.rating==='brutal')for(const e of s.liveImpacts){
      if(s.interior!==e.interior||s.unit!==e.unit||now-e.at>1.48)continue;
      if(e.radio){
        const t=now-e.at,pan=panFrom(s,e,bearing);
        if(t>=.448&&t<.62&&!radioDrop.has(e)){
          radioDrop.add(e);
          at('bolt',.286,pan,.75);
          at('switch',.143,pan,.744,.197);
        }
        if(t>=1.08&&t<1.26&&!radioCall.has(e)){
          radioCall.add(e);
          city('radioIn',.187,pan,.945);
          city('breakIn',.086,pan,1.06,.13);
        }
      }
      const t=now-e.at-[.626,.747,.567][e.style];
      if(t<0||t>.14||landed.has(e))continue;
      landed.add(e);
      const pan=panFrom(s,e,bearing),level=.54/(1+.062*gap(s,e));
      at('cloth'+e.style,.54*level,pan,flip(.78));
      at('fall'+e.style,level,pan,flip(.97),.009);
      at(floorAt(s)+(e.style%4),.44*level,pan,flip(.67),.084);
    }
    if(raid&&raid.at!==lastRaid&&now-raid.at<.22){
      lastRaid=raid.at;
      if(!raid.hits){
        at('latch',.52,.28,.76);at('hinge',.26,.17,.91,.17);
        at('breach',.37,.18,.84,.47);
      }
      if(raid.hits<2)at('steps',.251,raid.hits?-.28:.23,.82,.43);
    }
    const seconds=timePressure(s);
    if(ticking.has(f.scene)&&s.interior&&['bank','service','vault'].includes(s.unit)&&now>=nextBell){
      const level=s.unit==='bank'?.116:.059;
      city('alarmBell',level,-.7,.935);
      city('alarmBell',level*.69,.69,.959,.48);
      nextBell=now+5.12;
    }
    if(seconds==null||seconds>10)lastCount=null;
    else{
      const mark=Math.ceil(seconds*(seconds<=3?2:1));
      const id=(seconds<=3?'short':'long')+mark;
      if(lastCount!==id){
        at('beacon',seconds<=3?.179:.108,.05,seconds<=3?1.26:.89);
        lastCount=id;
      }
    }
    const d=s.disturbance;
    if(d&&d!==lastGesture&&now-d.at<.2&&d.kind==='fight'){
      lastGesture=d;
      if(!s.moment||s.moment.manual||s.moment.at!==d.at){
        const wait=Math.max(0,(d.contactAt??d.at+.091)-now);
        const side=panFrom(s,d,bearing),i=roll++%3;
        at(d.contact==='shove'?'cloth'+i:'whip'+i,.21,side,flip(),Math.max(0,wait-.093));
        at('body'+i,d.contact==='shove'?.34:.46,side,flip(),wait);
        if(d.contact==='kick')at('squeak',.1,.26,.88,wait+.18);
      }
    }
    const c=s.collision;
    if(c&&lastCollision!==c&&now-c.at<.2&&gap(s,c)<31){
      lastCollision=c;
      const bang=c.wreck||c.kind==='blast',pan=panFrom(s,c,bearing);
      const level=(bang?.94:clamp(.23+Math.abs(c.speed||5)*.03))/(1+gap(s,c)*.052);
      at(bang?'boom':'crumple',level,pan,flip());
      if(bang||Math.abs(c.speed)>6)at('glass',level*.43,-pan,flip(),.089);
      if(bang)at('alley',level*.32,-pan,.79,.23);
      if(bang&&gap(s,c)<12&&!s.inCar){
        at('cloth1',level*.28,0,.93,.087);
        at('ringOut',level*.24,-pan,.91,.27);
      }
    }
  }
  const landed=new WeakSet(),radioDrop=new WeakSet(),radioCall=new WeakSet();
  function update(s,traffic,people,bearing,speaking){
    if(!stage.ready)return;
    const now=s.time;
    const submerged=isSubmerged(s);
    const change=!last||s.interior!==last.interior||s.unit!==last.unit||last.submerged!==submerged;
    if(change){
      // Retire positional sources when crossing a door. An action just
      // triggered at the threshold may still ring on the effects bus.
      stage.stop('city');nextAir=nextDetail=beat=0;
    }
    const windy=!s.interior&&inAlps(s.x,s.z);
    const selection=musicFor(s,windy);
    const station=!!s.radio?.station;
    const voiceActive=!!(speaking||s.film?.talking||s.talkTarget||s.police?.interview);
    stage.dialogue(voiceActive,station);
    const pulse=missedCallPulse(s);
    if(pulse&&pulse!==lastPulse&&!speaking){
      const table=roomLayout(s.interior,s.unit).fixtures.find(f=>f.kind==='table');
      if(table){
        const phone=s.film.firstSteps?roomLayout(s.interior,s.unit).fixtures.find(f=>f.kind==='charger')??deskPhone(table):s.film.directed?s:deskPhone(table);
        city('deskBuzz',.18/(1+.13*gap(s,phone)),panFrom(s,phone,bearing),pulse===1?1:.96);
      }
    }
    lastPulse=pulse;
    const streaming=records?.update(s,selection);
    score.update(station||streaming?null:selection);
    if(s.unit==='metro'&&last?.unit==='metro'&&!!s.metro?.ride!==last.transit){
      city('trainBell',.179,.12,s.metro?.ride?1.03:.9);
      city('barrier',.12,-.47,s.metro?.ride?.91:1.14,.16);
    }
    if(s.fin?.phase==='warn'&&last?.fin!=='warn'){
      const pan=panFrom(s,s.fin,bearing);
      city('wade1',.31,pan,.65);
      city('wade2',.19,pan,.74,.23);
    }
    if(s.fin?.phase==='rush'&&last?.fin!=='rush')city('wade3',.38,panFrom(s,s.fin,bearing),.72);
    travel(s,change,now);
    if(now>=nextAir)air(s,bearing,windy,now,voiceActive);
    if(!submerged)neighbours(s,traffic,people,bearing,now,voiceActive);
    drama(s,bearing,now);
    last={x:s.x,z:s.z,time:now,interior:s.interior,unit:s.unit,submerged,transit:!!s.metro?.ride,fin:s.fin?.phase,pace:Math.abs(s.speed||0),
      type:s.inCar?s.rideType:null,gear:s.inCar?motorAt(s.rideType,s.speed||0)?.gear:0,
      rung:s.climb?.rung,plant:s.footwork?.plant,tripAt:s.footwork?.tripAt,airborne:!!s.jumpAge,landing:s.rideImpact?.landed?s.rideImpact.at:null};
  }
  return {play,update,reset};
}
