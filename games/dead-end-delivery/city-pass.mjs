import { places } from './map.mjs';
import { distance } from './habitat.mjs';
import { postProgress } from './activities.mjs';
import { stopById, transportStops } from './licht-routes.mjs';
import { voyages } from './voyage.mjs';

// All pictures come from the rendered game, never the device camera. The tiny
// progress record travels with a save. Thumbnails have a separate fixed budget.
const stops = [
  ['pizzeria', 'Rote Markise'], ['garden', 'Am Brunnen'], ['gym', 'Nach dem Training'],
  ['mall', 'Schaufenster'], ['harbor', 'Spätschicht'], ['photo-hillside', 'Über den Dächern'],
  ['beach', 'Barfuss im Sand'], ['flea-market', 'Fundstücke'], ['cinema', 'Vor dem Vorhang'],
  ['station', 'Auf Gleis eins'], ['pond', 'Am Seerosenweiher'], ['airport', 'Fernweh'],
];
const postcardStops = [
  ['strait-east', 'Die andere Seite'], ['rail-nadel', 'Bis in die Wolken'],
  ['rail-bogen', 'Zwischen den Pfeilern'], ['rail-atelier', 'Die Künstlerlinie'],
  ['water-theater', 'Der nasse Vorhang'], ['water-angler', 'Die ruhige Bucht'],
  ['water-forge', 'Geschmolzenes Kupfer'], ['water-flower', 'Ein Meer aus Blüten'],
  ['grat-birken', 'Der weisse Wald'], ['grat-adler', 'Auf Augenhöhe mit Adlern'],
  ['grat-eis', 'Das blaue Auge'], ['himmelsgrat', 'Über der Schneelinie']
];
const routes = [stops, postcardStops];
export const photoSpots = routes.flatMap((list, tour) => list.map(([id, title]) =>
  ({ ...(tour ? stopById(id) : places.find(item => item.id === id)), title, tour })));
export const photoProgress = (s, tour) => routes[tour].filter(([id]) => s.pass.stamps.includes(id)).length;
const jobCount = (s, group) => voyages.filter(j => j.group === group && s.voyage.complete.includes(j.id)).length;
export const ALBUM_LIMIT = 12;
export const ALBUM_KEY = 'studyflow-dead-end-photos-v1';

const milestones = [
  ['route', 'Die erste Schicht', 'Drei Pizzas oder Pakete ausliefern.', 3, 18, s => s.deliveries + s.courierRuns],
  ['post', 'Stempelheft', 'Zehn Touren der Quartierpost abschliessen.', 10, 65, s => s.activities.counts.posttour || 0],
  ['everydoor', 'Jede Klingel kennt dich', 'Eine ganze Runde der Quartierpost abschliessen.', 1, 550,
    s => postProgress(s).round - 1],
  ['reunion', 'Familientreffen', 'Lu am Nordhang wiederfinden.', 2, 25, s => s.luLead],
  ['friends', 'Man kennt sich', 'Mit zwölf verschiedenen Erwachsenen sprechen.', 12, 22, s => s.journal.contacts.length],
  ['neighbours', 'Nachbarschaftshilfe', 'Vier Hilfsaufträge in der Stadt erledigen.', 4, 26, s =>
    ['cat','ball','kite','glasses','lost-dog','paper','umbrella','lock','notice'].reduce((n, id) => n + (s.activities.counts[id] || 0), 0)],
  ['active', 'Feierabend', 'Drei verschiedene Freizeitorte erfolgreich abschliessen.', 3, 30, s =>
    Object.values(s.venues).filter(entry => entry.wins > 0).length],
  ['cinema', 'Das Licht geht aus', 'Minas Filmgeschichte abschliessen.', 6, 55, s => s.activities.chapter],
  ['album', 'Einmal Westkai', 'Alle zwölf Motive in Westkai aufnehmen.', stops.length, 75, s => photoProgress(s, 0)],
  ['collector', 'Dachbodenfund', 'Zwölf verschiedene Erinnerungsstücke finden.', 12, 42, s => s.activities.collection.length],
  ['enthusiast', 'Stammgast', 'Zwanzig verschiedene Aufträge und Kapitel abschliessen.', 20, 80, s =>
    Object.values(s.activities.counts).filter(n => n > 0).length],
  ['anchor', 'Angekommen', 'Drei Wohnungen besitzen und mindestens drei Möbel aufstellen.', 6, 60,
    s => s.apartments.length + Math.min(3, Object.values(s.furnishings).flat().length)],
  ['postcards', 'Post aus Lichtbrück', 'Die zwölf Motive in Lichtbrück und am Grat aufnehmen.', postcardStops.length, 120, s => photoProgress(s, 1)],
  ['transfer', 'Vier Fahrkarten', 'Fähre, Hochbahn, Wasserbus und Gondel benutzen.', 4, 55,
    s => Object.values(s.voyage.trips).filter(n => n > 0).length],
  ['stations', 'Keine Endstation', 'An allen Haltestellen der vier Linien aussteigen.', transportStops.length, 210, s => s.voyage.visited.length],
  ['pilot', 'Aufwind', 'Alle sechs Komet-Aufträge erfüllen.', 6, 120, s => jobCount(s, 'Komet')],
  ['dispatcher', 'Wenn es drauf ankommt', 'Alle acht Notrufe abschliessen.', 8, 180, s => jobCount(s, 'Notruf')],
  ['hoops', 'Durch die Wolken', 'Auf allen vier Flugstrecken eine Zeit aufstellen.', 4, 150,
    s => Object.keys(s.voyage.slalom.best).length],
  ['park', 'Heimvorteil', 'In vier verschiedenen Parks gewinnen.', 4, 45, s => Object.keys(s.voyage.league.best).length],
  ['champion', 'Die ganze Liga', 'In allen 16 Parks gewinnen.', 16, 160, s => Object.keys(s.voyage.league.best).length],
  ['grower', 'Grüner Daumen', 'Zehnmal in den Stadtgärten ernten.', 10, 45, s => s.gardens.picks],
  ['bistro', 'Vom Beet auf den Teller', 'Sechs verschiedene Küchen beliefern.', 6, 90, s => s.gardens.sales.filter(Boolean).length],
  ['biker', 'Kein Weg zu steil', 'Auf allen vier Abfahrten eine Medaille holen.', 4, 150, s => Object.keys(s.hill).length],
  ['islands', 'Zwischen zwei Städten', 'Jeden Auftrag im Reiseplan abschliessen.', voyages.length, 420, s => s.voyage.complete.length],
];

export function loadPass(saved) {
  const keep = (list, ids) => Array.isArray(list) ? ids.filter(id => list.includes(id)) : [];
  return {
    stamps: keep(saved?.stamps, photoSpots.map(p => p.id)),
    prizes: keep(saved?.prizes, milestones.map(([id]) => id))
  };
}

const hiddenPrizes = new Set(['pilot', 'dispatcher', 'hoops', 'islands']);
export function awards(state) {
  const visible = state.voyage?.foundCase ? milestones : milestones.filter(([id]) => !hiddenPrizes.has(id));
  return visible.map(([id, name, task, goal, reward, amount]) => {
    const progress = Math.min(goal, amount(state));
    return { id, name, task, progress, goal, reward, ready: progress === goal, claimed: state.pass.prizes.includes(id) };
  });
}
export function redeem(state, id) {
  const award = awards(state).find(item => item.id === id);
  if (!award?.ready || award.claimed) return false;
  state.pass.prizes.push(id);
  state.money += award.reward;
  return true;
}

export function photoStop(state) {
  if (state.interior || state.altitude > 7 || state.climb || state.crossing || state.onRoof || state.downhill || state.swing) return null;
  return photoSpots.find(spot => distance(state, spot) < 15) ?? null;
}

export function stamp(state, id) {
  const spot = photoStop(state);
  if (!spot || spot.id !== id || state.pass.stamps.includes(id)) return false;
  state.pass.stamps.push(id);
  return true;
}

export function loadAlbum(items) {
  if (!Array.isArray(items)) return [];
  const photos = [];
  for (const p of items.slice(-ALBUM_LIMIT)) {
    if (!p || typeof p.image !== 'string' || p.image.length > 85000 ||
        !/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+=*$/.test(p.image) ||
        typeof p.title !== 'string' || typeof p.when !== 'string') continue;
    photos.push({ image: p.image, title: p.title.slice(0, 80), when: p.when.slice(0, 40),
      mode: p.mode === 'friendly' ? 'friendly' : 'brutal' });
  }
  return photos;
}

export function savePicture(items, storage, picture) {
  const valid = loadAlbum([picture]);
  if (!valid.length) return false;
  // Keep the most recent album in memory when local storage is unavailable.
  if (items.length >= ALBUM_LIMIT) items.shift();
  items.push(valid[0]);
  try {
    storage.setItem(ALBUM_KEY, JSON.stringify(items));
    return true;
  } catch { return false; }
}

// Run immediately after a WebGL render. No preserved backbuffer, screen
// permission, secondary WebGL context or network service is required.
export function snapshot(canvas,focus) {
  const photo = document.createElement('canvas');
  const scale = Math.min(1, 360 / Math.max(canvas.width, canvas.height));
  photo.width = Math.max(1, Math.round(canvas.width * scale));
  photo.height = Math.max(1, Math.round(canvas.height * scale));
  const ctx = photo.getContext('2d', { alpha: false });
  ctx.imageSmoothingEnabled = false;
  if(Number.isFinite(focus?.x)&&Number.isFinite(focus.y)){
    // Crop a wildlife print from the rendered frame. The live camera never
    // jumps and there is no second render pass or new context on iPad.
    const span=Math.min(1,Math.max(.39,focus.span||.49));
    const origin=value=>Math.max(0,Math.min(1-span,value-span*.5));
    ctx.drawImage(canvas,origin(focus.x)*canvas.width,origin(focus.y)*canvas.height,
      canvas.width*span,canvas.height*span,0,0,photo.width,photo.height);
  }else ctx.drawImage(canvas,0,0,photo.width,photo.height);
  return photo.toDataURL('image/jpeg', 0.79);
}
