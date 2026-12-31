// Temporary injuries use the simulation clock. Pauses and cinematics do not
// shorten a recovery and an old save can still carry its hospital limp.
const clocks={leg:'recoverUntil',arm:'wristUntil',bruise:'bruiseUntil'};
const labels={leg:'Bein',arm:'Arm',bruise:'Prellung'};
export function injureHero(s,kind,seconds){
  if(s.rating!=='brutal'||!(s.health>=10)||s.jail||!Object.hasOwn(clocks,kind)||!Number.isFinite(seconds)||seconds<=0)return;
  const key=clocks[kind],end=s.time+Math.min(48,seconds);
  if(kind==='leg'&&!(s[key]>s.time))
    s.events?.push({type:'notification',text:'Bein verletzt · Essen oder trinken, um wieder zu sprinten.'});
  s[key]=Math.max(end,s[key]||0);
  s.saveDue=true;
}
export function legInjury(s){
  return s.rating==='brutal'&&s.recoverUntil>s.time&&!s.defeat&&s.health>=10&&!s.emergency&&!s.jail;
}
export function refreshLeg(s){
  if(!legInjury(s))return;
  delete s.recoverUntil;
  s.saveDue=true;
  s.events?.push({type:'notification',text:'Bein erholt · Sprint wieder möglich'});
}
export function activeInjury(s){
  if(s.rating!=='brutal'||s.defeat||s.health<10||s.emergency||s.jail)return '';
  if(s.wristUntil>s.time&&(s.aiming||!(s.recoverUntil>s.time)))return 'arm';
  if(s.recoverUntil>s.time)return 'leg';
  return s.bruiseUntil>s.time?'bruise':'';
}
export function injuryCaption(s){
  const kind=activeInjury(s);
  if(!kind)return '';
  return labels[kind]+' '+Math.ceil(s[clocks[kind]]-s.time)+' s';
}
export function injuryHint(s){
  if(activeInjury(s)!=='leg')return injuryCaption(s);
  const item=s.life.water?'Wasser':s.life.meal?'Proviant':s.life.kit?'Verband':'Essen oder trinken';
  return 'Bein verletzt · '+item+' · '+Math.ceil(s.recoverUntil-s.time)+' s';
}
export function dressWounds(s){
  for(const key of Object.values(clocks))delete s[key];
}
export function saveInjuries(s){
  const kept={};
  for(const key of Object.values(clocks))if(Number.isFinite(s[key])&&s[key]>s.time)kept[key]=Math.min(s.time+48,s[key]);
  return kept;
}
export function loadInjuries(s,data){
  // The selected rating is applied after hydration by game.mjs.
  if(s.jail||s.defeat)return;
  Object.assign(s,saveInjuries({time:s.time,recoverUntil:data?.recoverUntil,wristUntil:data?.wristUntil,bruiseUntil:data?.bruiseUntil}));
}
// One angular offset drives the sight picture, held weapon and hit test. A
// centred reticle still tells the truth at long range. Never add random misses.
export function handDrift(s){
  if(!s.aiming||s.stillCuts||!(s.wristUntil>s.time)||s.inCar||s.rating!=='brutal')return 0;
  const fade=Math.min(1,(s.wristUntil-s.time)/3);
  return fade*(s.scoped?.0038:.0085)*(Math.sin(s.time*4.2)+.36*Math.sin(s.time*9.31));
}
