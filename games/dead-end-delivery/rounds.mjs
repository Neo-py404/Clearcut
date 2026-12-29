// These two fictional outdoors-only effects use their own magazines. Special
// scene weapons (the bank and the A7 set piece) retain their original ammo.
export const magazines = [
  { id:'fogRounds', name:'Nebelschuss', mark:'N', fee:22, amount:5, description:'4 s Sichtschutz am Trefferort' },
  { id:'pulseRounds', name:'Impulsschuss', mark:'I', fee:34, amount:5, description:'Stoppt Fahrzeuge für 3 s' }
];
export const validMagazine=(life,id)=>magazines.some(g=>g.id===id)&&life[id]>0;

export function chamber(s){
  if(!s.life?.magazine || s.interior || s.film?.scene!=='free' || s.rating!=='brutal' ||
    s.operation?.active || !validMagazine(s.life,s.life.magazine))return 'ammo';
  return s.life.magazine;
}
export function roundsLeft(s){return s.life?.[chamber(s)]||0;}

export function selectMagazine(s,id){
  if(!s.life?.unlocked || s.jail || s.rating!=='brutal' || (id!=='ammo'&&!validMagazine(s.life,id)))return false;
  s.life.magazine=id==='ammo'?null:id;
  s.saveDue=true;
  return true;
}

export function spendRound(s,id){
  if(!s.life[id])return;
  s.life[id]--;
  if(id==='ammo')return;
  const shot=s.shot;
  const point=shot.hit || shot.surface || {
    x:shot.x+Math.sin(shot.heading)*11, z:shot.z+Math.cos(shot.heading)*11
  };
  if(id==='fogRounds'){
    s.smokeX=point.x;
    s.smokeZ=point.z;
    s.smokeUntil=Math.max(s.smokeUntil||0,s.time+4);
  }else{
    s.pulse={x:point.x,z:point.z,at:s.time,until:Math.max(s.pulse?.until||0,s.time+3)};
  }
  if(!s.life[id]){
    s.life.magazine=null;
    s.events.push({type:'notification',text:'Magazin leer · Standardmunition · '+s.life.ammo});
    s.saveDue=true;
  }
}
