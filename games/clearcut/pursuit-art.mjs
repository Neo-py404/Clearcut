// Police response models use the fleet mesh cache and the police chassis
// footprint (2.26 by 4.24 m). +Z is forward, hull heights start at the base.
const ink = 0x192133, iron = 0x33425a, steel = 0x72879d, tyre = 0x222537;
const amber = 0xffb530, ivory = 0xffebbe, window = 0x85d4da;
const sides = [-1, 1];

export function trackedBody({box, hull, wheel}, color, stage, lamps) {
  const accent = stage < 4 ? amber : iron, wreck = stage >= 4;
  const lamp = lamps && !wreck ? ivory : steel;
  hull(0, .24, 0, 1.65, .67, 3.87, ink, .26);
  for (const side of sides) {
    // Inset black drive belt with individual steel tread pads and hub caps.
    const x = side * .854;
    hull(x, .024, 0, .462, .737, 3.58, tyre, .068);
    for (const end of sides) {
      box(x, .423, end * 1.799, .444, .535, .258, tyre);
      for (let j = 0; j < 3; j++) box(x, .237 + .2 * j, end * 1.935, .45, .076, .07, iron);
    }
    for (let j = 0; j < 6; j++) {
      const z = -1.509 + j * .604;
      wheel(1.076 * side, .352, z, .283, .069, iron, 0, 8);
      wheel(1.104 * side, .352, z, .18, .04, steel, 0, 8);
      wheel(1.124 * side, .352, z, .086, .039, ink, 0, 6);
    }
    hull(x, .674, 0, .556, .286, 4.09, color, .115);
    box(1.128 * side, .852, -.12, .038, .084, 3.31, accent);
    for (let j = 0; j < 3; j++) box(1.147 * side, .85, 1.09 - j * .226, .025, .211, .094, ink);
    box(x, .834, 2.042, .342, .132, .041, lamp);
    box(x, .804, -2.043, .294, .122, .032, wreck ? ink : 0xd84443);
    box(side * .893, 1.156, -.324, .1, .362, 2.39, iron);
    for (let j = 0; j < 3; j++) box(side * .952, 1.178, .459 - j * .68, .113, .3, .57, color);
    // Red and blue front bars are fitted to the stationary hull.
    box(side * .817, 1.075, 1.378, .346, .134, .274, ink);
    box(side * .817, 1.172, 1.378, .319, .128, .239, wreck ? iron : side > 0 ? 0x2555a6 : 0xc6384b);
  }
  hull(0, .761, 0, 1.782, .37, 4.012, color, .19, 1.706, .06, .477);
  hull(0, 1.121, -.135, 1.754, .386, 3.07, color, .224, 1.467, .141, .348);
  box(0, 1.178, 1.364, 1.252, .196, .099, ink);
  for (const side of sides) box(side * .309, 1.186, 1.419, .551, .098, .041, wreck ? iron : window);
  box(0, .684, 1.961, 1.387, .19, .174, iron);
  for (const side of sides) box(side * .455, .681, 2.066, .211, .221, .066, accent);
  for (let j = 0; j < 4; j++) box(0, 1.525, -1.393 + .094 * j, .963, .064, .054, ink);
  box(-.673, 1.681, -1.181, .044, .53, .044, ink);
  hull(0, 1.501, -.145, 1.301, .126, 1.27, ink, .311);
}

export function trackedLight({box}, side) {
  box(side * .817, 1.178, 1.378, .334, .139, .26, side > 0 ? 0x58cafa : 0xff574e);
  box(side * .817, 1.181, 1.51, .217, .079, .032, ivory);
}

export function trackingHead({box, hull}, active) {
  const signal = active ? 0xff5849 : window;
  hull(0, 0, 0, 1.398, .455, 1.463, 0x435670, .218, 1.201, .108, .141);
  hull(.226, .449, -.113, .615, .092, .644, ink, .134);
  box(.226, .549, -.113, .33, .066, .101, steel);
  for (const side of sides) {
    box(side * .615, .226, .035, .176, .212, .61, iron);
    box(side * .699, .269, .025, .066, .075, .507, active ? amber : steel);
  }
  // The emitter follows the last radio fix. Its lens lights up during a lock.
  box(0, .202, .725, .63, .384, .462, iron);
  box(0, .217, 1.191, .254, .226, .801, ink);
  box(0, .217, 1.262, .263, .232, .073, amber);
  box(0, .217, 1.634, .391, .335, .387, iron);
  box(0, .217, 1.829, .306, .248, .042, ink);
  box(0, .217, 1.857, .204, .143, .038, signal);
  box(-.476, .449, .132, .278, .222, .278, ink);
  box(-.476, .466, .281, .189, .1, .036, signal);
}

export function agencyKit({box}) {
  for (const side of sides) {
    box(side * .567, .742, 2.053, .312, .144, .056, ink);
    box(side * .567, .767, 2.088, .224, .052, .041, amber);
    box(side * .892, .334, .026, .146, .106, 1.668, amber);
  }
  box(0, .585, 2.108, 1.396, .105, .148, ink);
  box(-.618, 1.34, -.864, .033, .898, .038, ink);
}
