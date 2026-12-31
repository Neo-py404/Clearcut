// A diver stays in the same world, on the same heading. On reload a swimmer
// resumes at the surface, never on the bottom with an empty oxygen reserve.
import {islandWater,groundLevel,SEA_LEVEL} from './island.mjs';
import {inLicht} from './licht.mjs';
import {inAlps,alpineBed} from './alpen.mjs';
import {beachWidth,SEA_LIMIT} from './strand.mjs';

const cap=(x,a,b)=>Math.max(a,Math.min(x,b));
export const isSubmerged=s=>!!(s.swimming&&!s.inCar&&!s.interior&&!s.defeat&&!s.emergency&&s.dive?.depth>=.86);
export function waterDepth(x,z){
  if(!islandWater(x,z)||inLicht(x,z))return 0;
  // The municipal pools and the lock gates have no seafloor.
  if(x>=-270&&x<=480&&z>=-420&&z<=480)return 0;
  const ocean=10.5+.85*Math.sin(x*.083+z*.061)+.53*Math.cos(z*.155-x*.043);
  if(inAlps(x,z))return cap(SEA_LEVEL-alpineBed(x,z),0,ocean);
  if(x< -270&&z>=-420&&z<=480)return cap((-270-beachWidth(z)-x)*.36,0,ocean);
  return cap(SEA_LEVEL-groundLevel(x,z),0,ocean);
}

export const wrecks=[
  ['Flaschenpost',-309,206,340],['Käpt’n Finks Uhr',-360,95,530],
  ['Silbermünzen',997,105,440],['Messingkompass',10,901,460],
  ['Perlenkette',275,-797,580],['Schwarze Schatulle',-507,-660,630],
  ['Goldener Anker',541,846,675]
].map(([name,x,z,reward],n)=>({id:'wreck:'+n,x,z,name,reward}));
const unclaimed=(s,p)=>!s.collectedCash?.includes(p.id);
export function divePins(s){
  return wrecks.filter(p=>unclaimed(s,p)).map(p=>({id:p.id,kind:'wreck',name:'Wrack · '+p.name,
    alias:'Tauchgang Tauchen Taucherflagge Bergung Schatz',x:p.x,z:p.z}));
}
export function salvageAction(s){
  if(!isSubmerged(s))return null;
  const p=wrecks.find(p=>Math.hypot(s.x-p.x,s.z-p.z)<3.1&&unclaimed(s,p));
  if(!p||waterDepth(p.x,p.z)-s.dive.depth>3.05)return null;
  return {id:p.id,label:'Kiste bergen',detail:p.name+' · $'+p.reward,x:p.x,z:p.z};
}
export function recoverCargo(s,id){
  if(salvageAction(s)?.id!==id)return;
  const p=wrecks.find(item=>item.id===id);
  s.collectedCash.push(p.id);
  s.money+=p.reward;
  s.dive.loot={at:s.time,x:p.x,z:p.z};
  const total=wrecks.filter(item=>!unclaimed(s,item)).length;
  s.events.push({type:'notification',text:p.name+' · +$'+p.reward+' · '+total+'/'+wrecks.length});
}

// A short press goes to the next endpoint. A long press changes depth for
// exactly as long as the thumb stays down. No tap is required to stop it.
export function tapDive(s,id){
  const d=s.dive;
  if(!d||!s.swimming||s.inCar||d.returning||d.limit<1.1)return;
  d.travel=id==='down'?1:-1;
  d.ignorePitch=Math.sign(s.lookPitch||0);
}

export function tickDive(s,input,dt){
  if(!s.swimming||s.inCar||s.interior||s.crossing||s.defeat||s.emergency||s.jail){
    if(s.dive)s.dive=null;
    return;
  }
  const d=s.dive??={depth:0,air:100};
  d.bed=waterDepth(s.x,s.z);
  d.limit=Math.max(0,d.bed-.82);
  const wasBelow=isSubmerged(s);
  // A brief keyboard nudge never traps the camera in the water plane.
  // A thumb tap sets travel. Holding either control switches to manual.
  if(input.up||input.down||input.brake||d.returning||d.limit<1.1)d.travel=0;
  // Positive pitch looks down. Hysteresis lets a thumb stop at mid-depth.
  // A manual command wins until the gaze returns to neutral or reverses.
  const pitch=s.lookPitch||0;
  if(Math.abs(pitch)<.21||Math.sign(pitch)!==d.ignorePitch)d.ignorePitch=0;
  if(input.up||input.down||input.brake||d.returning)d.ignorePitch=Math.sign(pitch);
  d.gaze=d.ignorePitch?0:pitch>.39?1:pitch<-.33?-1:Math.abs(pitch)<.21?0:d.gaze||0;
  if(d.gaze&&d.gaze===-d.travel)d.travel=0;
  if(!input.down&&d.gaze!==1)d.waitRelease=false;
  const rise=input.up||input.brake||d.returning||d.travel===-1||d.gaze===-1;
  const sink=((input.down||d.gaze===1)&&!d.waitRelease||d.travel===1)&&!rise&&d.limit>=1.1;
  const target=rise||!sink&&d.depth<.86?0:sink?d.limit:d.depth;
  d.depth=cap(d.depth+cap(target-d.depth,-dt*3.95,dt*2.87),0,d.limit);
  if(d.depth===target)d.travel=0;
  if(d.depth<.001)d.depth=0;
  const below=isSubmerged(s);
  const moving=cap(Math.abs(s.speed||0)/2.6,0,1);
  const upright=(1-moving)*(below?.27:1);
  d.tread=(d.tread??upright)+(upright-(d.tread??upright))*(1-Math.exp(-6.8*dt));
  if(below){
    d.air=Math.max(0,d.air-dt*(2.5+(input.sprint&&Math.abs(s.speed)>1?.65:0)));
    if(!d.low&&d.air<=25){
      d.low=true;
      s.events.push({type:'notification',text:'Wenig Luft · jetzt auftauchen!'});
    }
    if(d.air<=12){
      d.returning=true;
      d.waitRelease=true;
    }
  }else{
    d.air=Math.min(100,d.air+dt*15);
    if(d.air>=50)d.returning=d.low=false;
    if(wasBelow)d.surfaced=s.time;
  }
  d.near=wrecks.find(p=>Math.hypot(s.x-p.x,s.z-p.z)<34&&unclaimed(s,p));
  d.edge=Math.max(Math.abs(s.x),Math.abs(s.z))>SEA_LIMIT-16;
}

// Reuse the existing aircraft hold buttons. No synthetic joystick, duplicate
// touch events, or focus trap between surfacing and reboarding a Jetski.
let panel,key;
export function diveHud(hud,s,touch,bearing=s.heading){
  const d=s.swimming&&!s.defeat&&!s.emergency&&!s.inCar?s.dive:null;
  const visible=!!d&&d.bed>0;
  if(!visible&&!panel?.isConnected)return false;
  if(!panel?.isConnected){
    panel=document.createElement('div');
    panel.id='dive-meter';
    panel.innerHTML='<div><strong>O₂</strong><meter aria-label="Sauerstoff" min="0" max="100"></meter><b></b><span></span></div><small></small>';
    hud.append(panel);
    key='';
  }
  if(!visible){
    if(!panel.hidden){
      panel.hidden=true;
      hud.classList.remove('dive-live','below-water');
      hud.querySelector('#up').setAttribute('aria-label','Steigen');
      hud.querySelector('#down').setAttribute('aria-label','Sinken');
      key='';
    }
    return false;
  }
  if(!key){
    panel.hidden=false;
    hud.classList.add('dive-live');
    hud.querySelector('#up').setAttribute('aria-label','Auftauchen');
    hud.querySelector('#down').setAttribute('aria-label','Tauchen');
  }
  const below=isSubmerged(s),air=Math.round(d.air),depth=d.depth.toFixed(1).replace('.',',');
  const near=d.near&&unclaimed(s,d.near)?d.near:null;
  const dist=near?Math.round(Math.hypot(near.x-s.x,near.z-s.z)):0;
  const dir=near?Math.round((Math.atan2(near.x-s.x,near.z-s.z)-bearing)*4/Math.PI):0;
  const course='↑↖←↙↓↘→↗'[(dir+16)%8];
  const how=touch?'Blick ↓':'Blick ↓ / K';
  const tip=d.returning?(below?'Auftauchen …':'Luft holen …'):
    d.edge?'Offene See · umkehren':d.low?'Wenig Luft · auftauchen!':
    d.limit<1.1?'Flachwasser · weiter hinaus':
    near&&dist>3?course+' Wrack · '+dist+' m'+(below?'':' · '+how):
    near&&d.bed-d.depth>3?'Kiste unter dir · '+how:
    below?'Auftauchen · hochschauen'+(touch?'':' / I'):'Tauchen · runterschauen'+(touch?'':' / K');
  const stamp=[below,air,depth,tip,touch].join('/');
  if(stamp!==key){
    key=stamp;
    hud.classList.toggle('below-water',below);
    panel.classList.toggle('air-low',!!d.low);
    const row=panel.firstElementChild;
    if(row.children[1].value!==air){
      row.children[1].value=air;
      row.children[2].textContent=air+' %';
    }
    if(row.children[3].textContent!==depth+' m')row.children[3].textContent=depth+' m';
    if(panel.lastElementChild.textContent!==tip)panel.lastElementChild.textContent=tip;
  }
  return true;
}
