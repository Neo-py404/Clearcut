// A replay is a fresh branch. Never copy a mission, alarm, reward or key
// from the current world into it, and never trust an externally supplied id.
import {createGameState,decideRent} from './simulation.mjs';
import {HOME_ID, buildingFor, entranceFor} from './map.mjs';
import {sites, placeInside} from './premises.mjs';
import {newCampaign} from './campaign.mjs';
import {refuge} from './warehouse.mjs';
import {checkpoint} from './inver.mjs';

const start=['flat','01','house','Sieben Dollar','Seven Dollars'];
const shift=['shift','01','food','Sofias Schicht','Sofia’s shift'];
const robbery=[
  start,
  ['route','02','run','Weg zur Bank','Walk to the bank'],
  ['bank','02','bag','Der Überfall','The heist'],
  ['escape','03','lights','Blaulicht','The getaway'],
  ['gate','03','shield','Kanalhof','The shutter'],
  ['call','04','phone','Tobis Anruf','Tobi’s call'],
  ['highway','04','car','A7 nach Inver','Motorway to Inver'],
  ['job','05','flag','Beruf wählen','Choose a job']
];
const progress={
  ward:0,letter:0,choice:0,promise:0,approach:1,
  bag:2,counter:2,till:2,unlocked:2,fuse:2,vault:2,return:2,leave:2,service:2,
  evade:3,hideout:4,shelter:4,stand:4,raid:4,home:4,inver:5,landing:6,profession:7
};
function reached(f,id){
  const score=Object.hasOwn(progress,f.scene)?progress[f.scene]:0;
  if(f.peaceful||f.scene==='shift')return false;
  const paid=['dealer','pay','end'].includes(f.scene)||f.scene==='free'&&f.chosen==='care';
  const heist=!!(f.handed||f.bundles||f.lostBag||f.inver?.done||f.code||f.exitRoute);
  switch(id){
    case 'route':case 'bank':return heist||paid||score>=(id==='route'?1:2);
    case 'escape':return heist&&paid||score>=3;
    case 'gate':return (f.handed||f.sawPatrol||score>=4)&&!(f.lostBag&&!f.handed);
    case 'call':return !!(f.inver?.done||score===5||score===6||f.handed&&score>=7);
    case 'highway':return !!(f.inver?.done||score===6||f.scene==='inver'&&
      (f.inver?.bridge!==undefined||f.inver?.foot||f.inver?.cleared));
    case 'job':return score>=7||paid&&heist;
  }
  return id==='flat';
}

export function chaptersFor(s,night=true){
  const f=s?.film;
  if(!f)return [];
  const rows=night?(f.peaceful?[start,['courier','02','food','Ohne Überfall','An honest shift']]:robbery):[shift];
  return rows.map(([id,num,glyph,de,en])=>({id,num,glyph,de,en,
    open:!night||id==='flat'||id==='courier'&&f.peaceful||reached(f,id)}));
}

export function replayStart(source,id,night){
  if(!chaptersFor(source,night).some(x=>x.id===id&&x.open))return null;
  const rating=night?'brutal':'friendly';
  const common={version:1,x:8.45,z:12.9,heading:.19,preferredView:source.preferredView,
    parked:{x:4.85,z:12.2,heading:0},money:7};
  if(id==='flat'||id==='shift'){
    const s=createGameState(common);
    newCampaign(s,rating,true);
    return s;
  }
  const bank=entranceFor(buildingFor(sites.bank));
  const film={directed:true,scene:'approach',since:20};
  const life={unlocked:true,pistol:1,item:'none',ammo:12,training:false};
  const seed={...common,time:20,clockOffset:4.5,film,life,outfit:{top:5,accessory:1},
    clothes:{top:[0,5],accessory:[0,1]}};
  if(id==='route'||id==='call'||id==='job'||id==='courier'){
    Object.assign(seed,{interior:HOME_ID,unit:'suite:1:1',x:0,z:1.65,heading:Math.PI});
    if(id==='route'){life.unlocked=false;life.training=true;}
    if(id==='courier'){
      // Use the same transaction as the real choice. This starts the first
      // contract, faces the exit and applies the matching car orientation.
      film.scene='choice';
      delete seed.outfit;
      delete seed.clothes;
    }
  }
  if(id==='bank')film.scene='bag';
  if(['escape','gate','call','highway','job'].includes(id)){
    seed.money=252;
    Object.assign(film,{bundles:3,code:'7577',exitRoute:'front',scene:'evade'});
    if(id==='escape')Object.assign(seed,{x:bank.x,z:bank.z,heading:-Math.PI/2,
      stars:2,caseSince:20,attentionFadesAt:58});
    if(id==='gate')film.scene='hideout';
    if(id==='call'||id==='highway'||id==='job'){
      Object.assign(film,{handed:true,scene:'inver',inver:{foot:false,cleared:0}});
      if(id==='call')film.ring='warning';
      if(id==='job'){film.scene='profession';film.inver.done=true;}
      if(id==='highway'){
        const lane={x:checkpoint.x+36,z:checkpoint.z,heading:-Math.PI/2};
        Object.assign(seed,lane,{inCar:true,parked:{...lane,rideType:'car',fuel:90}});
      }
    }
  }
  const s=createGameState(seed);
  s.rating=rating;
  if(id==='courier'&&!decideRent(s,'courier'))return null;
  if(id==='route')s.storyClip='decision';
  if(id==='bank')s.storyClip='bank';
  if(id==='gate')placeInside(s,refuge,'',{x:0,z:-2.92,heading:0});
  return s;
}
