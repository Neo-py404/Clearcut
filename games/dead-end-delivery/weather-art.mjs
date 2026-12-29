// Westkai skies share one opaque background mesh with the harbour. A marine
// layer rests on the hills, then larger back-lit clouds and wind-torn wisps.
const TAU = Math.PI * 2;

const sherbet = {
  gradient: [0xf4b99e, 0xffc393, 0xffaa86, 0xd988a1, 0x8494c7, 0x396aa6],
  ridge: [0xdca5a4, 0xb06582, 0x995f77, 0x965676],
  far: [0xf39480, 0xffd5a6], shade: [0xc7768e, 0xed918b, 0xffbc96, 0xffe9c0],
  high: [0xb687aa, 0xffccb1], breadth: .75
};
const blue = {
  gradient: [0x9cbacc, 0xf6cdab, 0xf2b8a5, 0xaa9fc5, 0x638cbc, 0x305895],
  ridge: [0xdca5a4, 0x846695, 0x565888, 0x66688d],
  far: [0xcc97a4, 0xffe0b6], shade: [0x9984ae, 0xc294b2, 0xffc8ae, 0xffefcf],
  high: [0x9583af, 0xfbcfbd], breadth: .75
};
const overcast = {
  gradient: [0xafb6c8, 0xffd3ac, 0xf0b699, 0xb299b3, 0x8594ba, 0x456794],
  ridge: [0xc99796, 0x8a698a, 0x745983, 0x875c7e],
  far: [0xba8498, 0xffd4a6], shade: [0x8c789e, 0xa684a2, 0xe1afaa, 0xffdac0],
  high: [0x887ea9, 0xd8b4c1], breadth: 1.03
};
const squall = {
  gradient: [0x9393ae, 0xd2b3a9, 0xc2b1ba, 0x9dadc2, 0x646f93, 0x3f5078],
  ridge: [0xb299a4, 0x766685, 0x544e74, 0x605476],
  far: [0x867894, 0xc5abb5], shade: [0x535678, 0x6a6a8b, 0x9494ab, 0xb2adbc],
  high: [0x444e70, 0x82869f], breadth: 1.14
};

export function skyPalette(pixel, weather) {
  return weather === 'rain' ? squall : weather === 'cloud' ? overcast : pixel ? blue : sherbet;
}

// Nine arrangements rather than an identical cloud repeated in every view.
// Azimuth fraction within the sector, altitude, angular span, relief.
const banks = [
  [.42, 24, .68, 25], [.47, 36, .40, 14], [.37, 21, .59, 19],
  [.44, 29, .64, 37], [.41, 43, .45, 16], [.35, 20, .55, 23],
  [.43, 32, .68, 30], [.42, 19, .49, 20], [.42, 40, .59, 29]
];
const shapes = [
  [0, .19, .28, .25, .54, .62, .55, .92, 1, .94, .58, .68, .44, .24, .18, 0],
  [0, .16, .38, .40, .62, .78, .77, .55, .37, .47, .53, .47, .23, .19, .08, 0],
  [0, .17, .31, .32, .24, .38, .54, .52, .68, .63, .95, 1, .89, .59, .24, 0]
];
const interval = [0, .038, .105, .174, .211, .28, .37, .42, .51, .599, .646, .704, .79, .825, .93, 1];
const baseLine = [1, .45, -.78, -1, -.62, -.39, .5, .5, .3, .4, -.25, -.67, -.71, -.4, 0, .7];

export function drawClouds(g, point, palette) {
  const {far, shade, high, breadth} = palette;
  const rain = palette === squall;
  const step = TAU / banks.length;
  for (let i = 0; i < banks.length; i++) {
    const [offset, base, width, h] = banks[i];
    const center = (i + offset) * step;
    const shape = shapes[i % 3];
    const scale = width * breadth;
    const y = rain ? 21 + (base - 16) * .38 : base;
    const height = rain ? h * .64 + 7 : h * breadth;
    const rim = .024 * height + .21;
    // A cool underbelly turns into the sun-facing crown. The rim is
    // deliberately broken up on the shaded side of each lobe.
    const spine = j => {
      const a = center + scale * (interval[j] - .5);
      const bottom = y + baseLine[j];
      const top = bottom + shape[j] * height;
      const foot = bottom + (top - bottom) * (.14 + (j % 4) * .048);
      const p = v => point(a, v, 216 + i % 3);
      return [p(bottom), p(foot), p(top), p(top + rim)];
    };
    let l = spine(0);
    for (let j = 1; j < shape.length; j++) {
      const r = spine(j);
      g.quad(l[0], r[0], r[1], l[1], shade[0], shade[1]);
      g.quad(l[1], r[1], r[2], l[2], shade[1], shade[2]);
      if (shape[j] >= shape[j-1] && j > 1 && (i + j) % 2)
        g.quad(l[2], r[2], r[3], l[3], shade[2], shade[3]);
      l = r;
    }
    // Cirrus above the deck. In a storm a wider, darker shelf takes its
    // place. The strips are offset between sectors to avoid a visible grid.
    const drift = (a, base, span, depth, radius, ink, profile) => {
      const start = point(a, base, radius);
      let low = start, top = start;
      for (let k = 1; k < profile.length; k++) {
        const edge = a + span * k / (profile.length - 1);
        const floor = base + depth * baseLine[k] * .074;
        const b = point(edge, floor, radius);
        const t = point(edge, floor + profile[k] * depth, radius);
        g.quad(low, b, t, top, ink[0], ink[1]);
        low = b; top = t;
      }
    };
    drift(center - .22, 11 + i % 4 * 1.95, .36, 5 + i % 4, 226, far, [0,.63,.44,1,.29,0]);
    const altitude = rain ? 46 + i % 3 * 5 : 53 + (i * 19 % 37);
    const path = center + (i % 2 ? -.17 : .01);
    drift(path, altitude, (rain ? 1.1 : .67) * scale, rain ? 27 : 12, 207 + i % 3, high,
      i % 2 ? [0,.46,.94,.98,.42,.51,.26,0] : [0,.23,.75,.38,.73,.94,.41,0]);
    drift(center - .23, 86 + i * 39 % 49, .21 + .08 * (i % 3), 6.5 + i % 4, 221,
      high, [0,.49,.77,.22,0]);
    if (i % 2) drift(center + .04, y - 3.6, .12, 2.3, 204, far, [0,.61,0]);
  }
}

// Cache only visited weather. Switching a preset or returning from a room
// reuses the mesh. Each deck inherits the existing sky position and scale.
export function weatherDeck(pc, app, parent, material, pixel, makeSky) {
  const deck = new pc.Entity(pixel ? 'Pixel horizon' : 'Sunset horizon', app);
  parent.addChild(deck);
  const layers = {};
  let current;
  deck.setWeather = weather => {
    const key = weather === 'rain' || weather === 'cloud' ? weather : 'sun';
    if (current && layers[key] === current) return;
    if (current) current.enabled = false;
    current = layers[key] ??= makeSky(pixel, key).render(pc, app, deck, key, material);
    current.enabled = true;
  };
  return deck;
}

// A stack repeats at the exact stride of the rain animation. Previously the
// entire shower changed phase at the same instant, like a stuttering video.
export const RAIN_STRIDE = 6;
const windX = .12, windZ = .21;
export function moveShower(rain, x, y, z, time) {
  const drop = time * 15 % RAIN_STRIDE;
  rain.setLocalPosition(x - windX * drop, y - drop, z - windZ * drop);
}
export function drawShower(g) {
  let seed = 61788;
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  for (let i = 0; i < 100; i++) {
    const u = random() * 20 - 10, v = random() * 20 - 10;
    const start = random() * RAIN_STRIDE;
    const h = .24 + random() * .4, dx = windX * h, dz = windZ * h;
    const w = .012 + random() * .017;
    // Alternate visible faces so looking sideways never hides the rain.
    const wx = i % 2 ? w : .004, wz = i % 2 ? -.004 : w;
    const light = i % 4 === 0 ? 0xb7ccdc : 0x91abc2;
    for (let layer = 0; layer < 3; layer++) {
      const y = start + layer * RAIN_STRIDE;
      const x = u + windX * (y - RAIN_STRIDE), z = v + windZ * (y - RAIN_STRIDE);
      g.quad([x, y, z], [x+wx, y, z+wz], [x+dx+wx, y+h, z+dz+wz],
        [x+dx, y+h, z+dz], 0x647e99, light);
    }
  }
}
