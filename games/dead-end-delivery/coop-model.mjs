// Shared wire format. Only the projected figure and Kai 101 travel, never a save.
import { HOME_ID, places } from './map.mjs';

export const roomCode = /^[A-HJ-NP-Z2-9]{6}$/;
export const seats = ['Jade', 'Kupfer', 'Flieder', 'Gold'];
export const jobs = [
  { title:'Einweihung', items:['Pizza','Limonade','Teller','Musikbox'], stops:['pizzeria','market','courier','garage'] },
  { title:'Hafenpost', items:['Paket','Brief','Schlüssel','Fotodruck'], stops:['courier','quay-office','garage','photo-board'] },
  { title:'Fototour', items:['Panorama','Stadtbild','Uferfoto','Marktfoto'], stops:['lookout','photo-hillside','photo-canal','market'] }
];
export const fee = 35;
export const home = places.find(p => p.id === 'home');
const roles = ['courier','officer','robber','hitman'];
const poses = ['idle','walk','run','sit','phone','ride','swim','jump','wave'];
const bounded = (n,limit) => Number.isFinite(n) && Math.abs(n)<=limit;
const index = (v,max) => Number.isInteger(v) && v>=0 && v<max;
const id = v => typeof v==='string' && /^[a-zA-Z0-9_:.\-]{0,64}$/.test(v);

export function unlocked(s) {
  // The ending transitions to free roam nine seconds after the rent scene.
  const film=s.film;
  return !s.chapterReplay && s.rating==='brutal' && !film?.peaceful && roles.includes(s.profession?.role) &&
    (['dealer','pay','end'].includes(film?.scene) || film?.scene==='free' && film.chosen==='care');
}

export function readActor(a) {
  if(!a || !roles.includes(a.role) || !id(a.interior) || !id(a.unit) ||
      !bounded(a.x,100000) || !bounded(a.z,100000) || !bounded(a.y,10000) ||
      !bounded(a.heading,7) || !bounded(a.speed,500) || !poses.includes(a.pose)) return null;
  const outfit = {};
  for(const [key,max] of Object.entries({hair:6,top:6,shoes:5,accessory:7})){
    if(!index(a.outfit?.[key],max))return null;
    outfit[key]=a.outfit[key];
  }
  const {x,y,z,heading,speed,pose,role,interior,unit} = a;
  return {x,y,z,heading,speed,pose,role,interior,unit,outfit,vehicle:a.vehicle===true};
}

export function projectActor(s, figure) {
  const rounded = n => Math.round((n || 0)*100)/100;
  return readActor({
    interior:s.interior || '',unit:s.unit || '',role:s.profession.role,
    x:rounded(figure.x),y:rounded(figure.y),z:rounded(figure.z),
    heading:rounded(figure.heading%(2*Math.PI)),speed:rounded(figure.speed),
    outfit:figure.outfit,pose:poses.includes(figure.pose)?figure.pose:'idle',vehicle:!!s.inCar
  });
}

export function readFlat(flat) {
  if(!Array.isArray(flat?.items) || flat.items.length>18 || flat.finish!=null && !index(flat.finish,6))return null;
  const items = [];
  for(const f of flat.items) {
    if(!['chair','table','planter','shelf'].includes(f?.kind) || !bounded(f.x,30) || !bounded(f.z,30)) return null;
    items.push({kind:f.kind,x:f.x,z:f.z});
  }
  return {items,finish:flat.finish ?? null};
}

export function projectFlat(s) {
  return readFlat({items:s.furnishings?.[HOME_ID] || [],finish:s.finishes?.[HOME_ID]});
}

export function objective(job,task) {
  if(!task || task.delivered)return null;
  const item=jobs[job].items[task.slot];
  return task.collected ? {place:home,item,action:'abgeben'} :
    {place:places.find(p=>p.id===jobs[job].stops[task.slot]),item,action:job===2?'aufnehmen':'abholen'};
}

export function inFlat(actor) {
  return actor.interior===HOME_ID && (!actor.unit || actor.unit==='suite:1:1');
}

export function onSite(actor,place) {
  if(place===home)return inFlat(actor);
  return !actor.interior && !actor.vehicle && Math.hypot(actor.x-place.x,actor.z-place.z)<=7;
}

const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const seatLife = 60000;
const commands = ['take','hand','drop'];
const makeCode = () => Array.from({length:6},()=>alphabet[crypto.getRandomValues(new Uint8Array(1))[0] & 31]).join('');

function settle(room) {
  const team=room.players.filter(p=>p.task);
  if(team.length<2 || !team.every(p=>p.task.delivered))return;
  for(const p of team){ p.task=null; p.paid++; }
  room.job=(room.job+1)%jobs.length;
  room.round++;
}

function advance(room,player,action) {
  if(action==='drop') {
    player.task=null;
    settle(room);
    return;
  }
  const team=room.players.filter(p=>p.task);
  if(action==='take') {
    if(!player.task) {
      const slot=seats.findIndex((_,i)=>!team.some(p=>p.task.slot===i));
      player.task={slot,collected:false,delivered:false};
    }
    return;
  }
  const target=objective(room.job,player.task);
  if(!target || !onSite(player.actor,target.place))return 'site';
  if(!player.task.collected) player.task.collected=true;
  else if(team.length<2)return 'needPartner';
  else player.task.delivered=true;
  settle(room);
}

export function createRoomBook({now=Date.now,limit=32,boundHost=false}={}) {
  const rooms=new Map();
  function remove(code,room,leaving){
    // A relay can pass ownership to another seat. A direct room lives in
    // its creator's tab and must never promote a guest in that tab.
    if(boundHost&&leaving(room.players[0]))return rooms.delete(code);
    room.players=room.players.filter(p=>!leaving(p));
    if(!room.players.length)return rooms.delete(code);
    settle(room);
  }
  function collect(time) {
    const expired=p=>time-p.seen>=seatLife;
    for(const [code,room] of rooms){
      if(room.players.some(expired))remove(code,room,expired);
    }
  }
  function submit(route,body,reply){
    const time=now();
    collect(time);
    if(!['create','join','sync','leave'].includes(route) ||
       !body || typeof body!=='object' || Array.isArray(body))return reply(400,'packet');
    const actor=readActor(body.actor);
    if(route!=='leave' && !actor)return reply(400,'figure');
    let code=body.code;
    if(route==='create'){
      if(rooms.size>=limit)return reply(503,'capacity');
      const flat=readFlat(body.flat);
      if(!flat)return reply(400,'flat');
      do {code=makeCode();} while(rooms.has(code));
      rooms.set(code,{players:[],flat,job:0,round:0});
    }
    if(typeof code!=='string' || !roomCode.test(code))return reply(400,'code');
    const room=rooms.get(code);
    if(!room)return reply(404,'missing');
    const opening=route==='join' || route==='create';
    let player=room.players.find(p=>p.key===body.key);
    if(opening){
      if(room.players.length>=seats.length)return reply(409,'full');
      const id=seats.findIndex((_,i)=>!room.players.some(p=>p.id===i));
      player={id,key:Array.from(crypto.getRandomValues(new Uint8Array(24)),v=>v.toString(16).padStart(2,'0')).join(''),seq:0,paid:0,task:null};
      room.players.push(player);
    }
    if(!player)return reply(403,'seat');
    if(route==='leave'){
      remove(code,room,p=>p===player);
      return reply(200,{left:true});
    }
    const host=room.players[0]===player;
    if(!opening){
      if(!Number.isSafeInteger(body.seq) || body.seq<player.seq || body.seq>player.seq+1 ||
         body.action!=null && !commands.includes(body.action))return reply(400,'sequence');
      // Retrying an interrupted response must never repeat a hand-off or payout.
      if(body.seq>player.seq){
        if(host && body.flat!=null){
          const flat=readFlat(body.flat);
          if(!flat)return reply(400,'flat');
          room.flat=flat;
        }
        player.seq=body.seq;
        player.actor=actor;
        // A teammate may have completed the job between presentation and
        // a tap. Compare rounds, since the visible jobs repeat after three.
        player.warning=!body.action?undefined:player.round!==room.round?'jobChanged':
          advance(room,player,body.action);
      }
    }else player.actor=actor;
    player.seen=time;
    player.round=room.round;
    reply(200,{code,host,id:player.id,key:opening?player.key:undefined,seq:player.seq,
      job:room.job,paid:player.paid,warning:player.warning,flat:host?undefined:room.flat,
      members:room.players.map(({id,actor,task,seen})=>({id,actor,task:task&&{...task},away:time-seen>4000}))});
  }

  return {submit,collect};
}
