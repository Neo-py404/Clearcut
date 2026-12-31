export const supplies = Object.freeze({ meal: 'Essen', water: 'Trinken', kit: 'Verband anlegen' });
export const supplyNames = Object.freeze({ meal: 'Proviant', water: 'Wasser', kit: 'Verband' });
const duration = { meal: 1.05, water: 1.18, kit: 1.36 };

export function carriedSupply(s) {
  const id = s.handItem;
  return Object.hasOwn(supplies, id) && s.life[id] > 0 && s.life.item === 'none' && !s.aiming ? id : null;
}

export function supplyGesture(s) {
  const use = s.supplyUse;
  if (!use || s.aiming || s.life.item !== 'none' || s.handItem && s.handItem !== use.id) return null;
  const elapsed = s.time - use.at;
  const t = elapsed / duration[use.id];
  if (t < 0 || t >= 1) return null;
  const lift = Math.min(t * 5.8, 1, (1 - t) * 4.4);
  return { id: use.id, lift: lift * lift * (3 - 2 * lift), t };
}
