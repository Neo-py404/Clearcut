// The default belt follows the last weapon. Explicit assignments are per
// world and store names, never inventory counts or permission to use an item.
import { supplies } from './inventory.mjs';

export const quickKeys=['gear','meal','water','kit'];
const weapons=['pistol','compact','mg','sniper','pulse','flare','grenade'];
export const canPin=id=>weapons.includes(id)||Object.hasOwn(supplies,id);
export function loadBelt(data){
  const slots=data?.slots;
  const valid=Array.isArray(slots)&&slots.length===4&&
    slots.every(key=>key==='gear'||canPin(key))&&new Set(slots).size===4;
  return {belt:(valid?slots:quickKeys).slice(),hotbarGear:weapons.includes(data?.last)?data.last:''};
}
export function saveBelt(s){
  if(!s.hotbarGear&&s.belt.every((id,i)=>id===quickKeys[i]))return {};
  return {quickSlots:{slots:s.belt.slice(),last:s.hotbarGear||''}};
}
function allowed(s,id){
  return id!=='mg'||s.rating==='brutal';
}
function available(s,id){
  return weapons.includes(id)&&allowed(s,id)&&s.life[id]>0&&!s.belt.includes(id);
}
export function beltItem(s,index){
  // A world re-opened at the tutorial must still have the pistol shortcut.
  if(index===0&&['bag','counter','raid'].includes(s.film.scene))return 'pistol';
  const key=s.belt[index];
  if(key!=='gear')return allowed(s,key)?key:'none';
  if(available(s,s.life.item))return s.life.item;
  if(available(s,s.hotbarGear))return s.hotbarGear;
  for(const id of weapons)if(available(s,id))return id;
  return 'none';
}
export function pinItem(s,index,id){
  if(!Number.isInteger(index)||index<0||index>=4||!canPin(id)||!allowed(s,id)||
    !s.life.unlocked||!(s.life[id]>0)||s.jail||s.unit==='cell')return false;
  // Moving an item already on the belt swaps the icons instead of silently
  // dropping the displaced shortcut. Explicitly pinning the active adaptive
  // slot freezes it, even when another gun is later bought.
  const from=s.belt.indexOf(id);
  if(from!==-1)s.belt[from]=s.belt[index];
  s.belt[index]=id;
  s.saveDue=true;
  return true;
}
export function resetBelt(s){
  s.belt=quickKeys.slice();
  s.saveDue=true;
}
export function acquiredWeapon(s,id){
  if(!weapons.includes(id)||!s.life[id]||!allowed(s,id))return;
  s.hotbarGear=id;
  // The first slot is only a suggestion until the player customises it.
  // Never change the currently drawn item or overwrite a pinned slot.
  const slot=s.belt.indexOf(id);
  if(slot!==-1)return slot+1;
  const auto=s.belt.indexOf('gear');
  if(auto!==-1&&beltItem(s,auto)===id)return auto+1;
}
