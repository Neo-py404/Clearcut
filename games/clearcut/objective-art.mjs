// A scalar follows the cargo. Arrays describe steps where the object changes.
const props = {
  can: 'reel', steam: ['camera', 'photo'], spool: ['key', 'reel', 'reel'],
  negative: ['photo', 'camera', 'photo'], later: [null, 'key'],
  mail: 'mail', produce: 'crate', garage: ['key'], cycle: 'parcel', portrait: 'camera',
  guide: [null, 'camera'], van: 'parcel', moto: ['reel', null, 'photo'], flower: 'flowers',
  fish: 'float', track: 'trophy', jump: 'trophy', skate: 'trophy', ride: ['trophy'],
  cafe: 'cup', film: ['reel'], birds: 'camera', walk: ['collar', null, 'collar'],
  ball: 'ball', kite: 'kite', glasses: 'glasses', 'lost-dog': ['collar'], notice: 'mail',
  tour: 'reel', voices: ['camera', 'camera', 'reel'], relay: ['reel', null, null, 'reel'],
  tide: 'lifebuoy', medevac: ['first-aid'], panorama: ['camera'],
};

export function objectiveProp(state, objective) {
  if (!objective?.id || state.trialIndex != null || objective === state.journal?.waypoint) return null;
  const run = state.activities?.active;
  if (run) {
    const step = run.steps[run.index];
    if (!step || step.auto || step.place !== objective.id) return null;
    if (run.id === 'premiere') return run.index === 1 ? (run.cut ? 'photo' : 'reel') : null;
    const key = props[run.id];
    return (Array.isArray(key) ? key[run.index] : key) ?? null;
  }
  const id = objective.id;
  if (state.pizzaTarget) return id === state.pizzaTarget ? 'pizza' : null;
  if (state.courierTarget) return id === state.courierTarget ? 'parcel' : null;
  if (state.cameraJob === 1 || state.cameraJob === 2) {
    return id === (state.cameraJob === 1 ? 'lost-camera' : 'tea-kiosk') ? 'camera' : null;
  }
  if (state.photoJob === 1) return id === 'photo-board' ? 'photo' : id.startsWith('photo-') ? 'camera' : null;
  return !state.deliveries && id === 'pizzeria' ? 'pizza' : null;
}

const ink = 0x242343, cream = 0xffefcf, red = 0xe63d45, gold = 0xffb631;
const blue = 0x2161a6, mint = 0x46e6d4, green = 0x198856, wood = 0xb36133;

export function buildObjectiveProp(g, key) {
  // Geometry.box leaves the bottom open for buildings. Pickups float above eye level.
  function box(x, y, z, w, h, d, color) {
    g.box(x, y, z, w, h, d, color, 0.76);
    g.floor(x, y, z, w, d, ink);
  }
  function disc(y, height, radius, color, x = 0, z = 0) {
    box(x, y, z, radius * 2, height, radius, color);
    for (const side of [-1, 1]) box(x, y, z + side * radius * .75, radius * 1.4, height, radius * .5, color);
  }
  switch (key) {
    case 'first-aid':
      box(0, 0, 0, 1, .68, .54, green);
      for (const sign of [-1, 1]) {
        box(0, .1, sign * .28, .16, .48, .03, cream);
        box(0, .26, sign * .28, .51, .16, .04, cream);
        box(sign * .2, .68, 0, .1, .17, .15, ink);
      }
      box(0, .85, 0, .5, .08, .15, ink);
      break;
    case 'pizza':
      box(0, 0, 0, 1, .21, 1, red);
      box(0, .21, 0, 1.06, .09, 1.06, cream);
      for (const x of [-.4, .4]) box(x, .3, 0, .11, .02, 1, x < 0 ? green : red);
      disc(.3, .03, .31, gold);
      for (const [x, z] of [[-.14, -.1], [.13, -.08], [0, .15]]) box(x, .33, z, .14, .02, .14, red);
      break;
    case 'parcel':
      box(0, 0, 0, 1, .78, .86, 0xd4924d);
      box(0, .01, 0, .2, .79, .88, red);
      box(0, .01, 0, 1.02, .8, .15, red);
      box(.27, .78, -.24, .27, .02, .18, cream);
      break;
    case 'mail':
      for (let i = 0; i < 3; i++) {
        box(0, i * .14, 0, 1, .05, .7, i === 1 ? red : blue);
        box(0, i * .14 + .05, 0, .98, .09, .68, cream);
      }
      for (const side of [-1, 1]) for (let i = 0; i < 3; i++) {
        box(side * (.4 - i * .15), .42, -.26 + i * .13, .16, .02, .13, wood);
      }
      box(0, .42, .09, .2, .05, .2, red);
      break;
    case 'reel':
      disc(0, .09, .56, blue);
      disc(.09, .26, .49, ink);
      disc(.35, .09, .56, 0xb3cbe2);
      for (let i = 0; i < 6; i++) {
        const a = i * Math.PI / 3;
        box(.35 * Math.cos(a), .44, .35 * Math.sin(a), .17, .012, .17, ink);
      }
      box(0, .44, 0, .22, .08, .22, gold);
      break;
    case 'camera':
      box(0, 0, -.12, 1.1, .67, .54, ink);
      box(0, .44, -.12, 1.12, .24, .56, cream);
      box(0, .68, -.13, .45, .18, .34, ink);
      box(-.39, .68, -.12, .16, .1, .2, red);
      box(0, .1, .26, .56, .54, .24, blue);
      box(0, .15, .4, .43, .43, .1, ink);
      box(-.08, .35, .47, .16, .16, .05, mint);
      box(0, .09, -.4, .68, .33, .04, mint);
      break;
    case 'photo':
      box(0, 0, 0, .92, 1.02, .14, cream);
      for (const sign of [-1, 1]) {
        box(0, .24, sign * .08, .78, .71, .03, mint);
        box(0, .23, sign * .1, .78, .24, .02, blue);
        box(.17, .62, sign * .1, .23, .23, .02, gold);
        box(-.17, .47, sign * .1, .11, .29, .02, ink);
        box(-.17, .76, sign * .1, .2, .09, .02, red);
      }
      break;
    case 'crate':
      box(0, 0, 0, 1.14, .42, .8, wood);
      box(0, .31, 0, 1.18, .13, .84, 0xe8a357);
      for (const x of [-.36, 0, .36]) for (const z of [-.19, .19]) {
        box(x, .44, z, .33, .25, .33, red);
        box(x, .69, z, .17, .07, .13, green);
      }
      break;
    case 'flowers':
      box(0, 0, 0, .36, .49, .33, green);
      box(0, .24, 0, .48, .14, .38, cream);
      for (const x of [-.32, 0, .32]) {
        const y = x ? .67 : .92;
        box(x / 2, .39, 0, .2, y - .39, .15, green);
        box(x, y - .19, 0, .24, .38, .36, x ? red : 0xff78ae);
        box(x, y - .1, 0, .42, .2, .3, x ? red : 0xff78ae);
        box(x, y - .08, 0, .15, .16, .42, gold);
      }
      break;
    case 'float':
      box(0, 0, 0, .12, 1.1, .12, ink);
      disc(.16, .16, .29, blue);
      disc(.32, .26, .4, cream);
      disc(.58, .21, .39, red);
      box(0, .95, 0, .2, .18, .2, gold);
      break;
    case 'trophy':
      box(0, 0, 0, .67, .21, .52, ink);
      box(0, .21, 0, .19, .33, .19, gold);
      box(0, .46, 0, .45, .17, .41, gold);
      box(0, .63, 0, .68, .36, .56, gold);
      box(0, .99, 0, .54, .01, .42, wood);
      for (const sign of [-1, 1]) {
        box(sign * .51, .55, 0, .09, .39, .14, gold);
        for (const y of [.55, .85]) box(sign * .35, y, 0, .25, .09, .14, gold);
      }
      break;
    case 'cup':
      box(-.1, 0, 0, .69, .72, .65, cream);
      box(-.1, .72, 0, .57, .01, .53, 0x693425);
      box(.48, .15, 0, .13, .44, .16, cream);
      for (const y of [.14, .5]) box(.34, y, 0, .23, .1, .16, cream);
      box(-.1, .73, 0, .18, .02, .27, cream);
      box(-.1, .73, -.04, .32, .02, .14, cream);
      break;
    case 'lifebuoy':
      for (const sign of [-1, 1]) {
        box(0, 0, sign * .43, .56, .29, .28, red);
        box(sign * .43, 0, 0, .28, .29, .56, red);
        for (const other of [-1, 1]) box(sign * .39, .015, other * .39, .28, .31, .28, cream);
      }
      break;
    case 'collar':
      for (const sign of [-1, 1]) {
        box(0, .19, sign * .35, .98, .26, .14, red);
        box(sign * .42, .19, 0, .14, .26, .56, red);
        box(sign * .28, .24, .43, .12, .12, .04, cream);
      }
      box(0, 0, .47, .3, .33, .1, gold);
      break;
    case 'glasses':
      box(0, .2, .3, .28, .09, .09, ink);
      for (const sign of [-1, 1]) {
        box(sign * .31, 0, .3, .51, .42, .1, ink);
        box(sign * .31, .07, .3, .36, .28, .13, mint);
        box(sign * .51, .29, -.12, .1, .09, .78, ink);
      }
      break;
    case 'key':
      box(0, 0, 0, .17, .68, .15, gold);
      for (const y of [.04, .26]) box(.18, y, 0, .25, .12, .15, gold);
      for (const y of [.57, .98]) box(0, y, 0, .82, .17, .21, gold);
      for (const sign of [-1, 1]) box(sign * .33, .74, 0, .16, .24, .21, gold);
      break;
    case 'ball':
      for (const [i, width] of [.54, .86, 1, .86, .54].entries()) {
        box(0, i * .2, 0, width, .2, width, [red, cream, blue, cream, gold][i]);
      }
      box(0, 1, 0, .19, .04, .19, red);
      break;
    case 'kite':
      for (const sign of [-1, 1]) {
        g.quad([0, .26, .33], [sign * .5, .77, 0], [0, 1.15, -.32], [0, .76, .13],
          sign < 0 ? red : blue, sign < 0 ? gold : mint);
      }
      box(0, 0, .33, .05, .31, .06, cream);
      box(0, .07, .33, .32, .1, .09, red);
      break;
  }
}
