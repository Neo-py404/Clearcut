// Original procedural fleet. +Z is forward. Geometry is in metres and uses
// the same unlit hand-shaded palette and shared material as the district.
import {jetHull} from './strand-art.mjs';
import {outfitSet} from './cast-art.mjs';
import { agencyKit, trackedBody, trackedLight, trackingHead } from './pursuit-art.mjs';

const ink = 0x242338, rubber = 0x29283b, steel = 0x69758b, chrome = 0xb7c4cc;
const cream = 0xfff3d3, red = 0xf24542, gold = 0xffb529, blue = 0x3972bf;
const glass = 0x36526d, sky = 0x80b8c9, darkGlass = 0x233048, black = 0x151728;
const sides = [-1, 1], { PI, sin, cos } = Math;
const paints = {
  car: 0xcf4442,
  coupe: 0x239fec,
  supercar: 0xf32631,
  taxi: gold,
  van: 0xe6573e,
  bus: 0x199690,
  truck: 0xe78a24,
  bike: 0x32b39e,
  motorcycle: 0xb93b47,
  boat: 0x238fac,
  jetski: 0xf64827,
  skate: 0xf6a236,
  plane: 0xe75739,
  helicopter: 0x2e8f8f,
  police: 0x2b4370,
  fire: 0xc53038,
  ambulance: 0xf8eddb,
};
const emergencyTypes = new Set(['police', 'fire', 'ambulance']);
// Modelled around the first-person eye (+Z is forward). A single painted
// mesh and one moving needle, independent of the optional rear camera.
export const vehicleStage = damage => damage >= 100 ? 4 : damage >= 67 ? 3 : damage >= 38 ? 2 : damage >= 6 ? 1 : 0;
// The only observer is inside the cabin. Draw the visible faces and seat
// cushions into the dashboard buffer, keeping both views on one draw call.
export function buildCabin(g,type,paint) {
  if(!(type in cabin)&&!cars.has(type))return;
  const trim=paint??paints[type]??blue,back=cars.has(type)?-1.64:-2.23;
  const rear=(x,y,z,w,h,col)=>g.quad([x-w/2,y,z],[x+w/2,y,z],[x+w/2,y+h,z],[x-w/2,y+h,z],tint(col,.8),col);
  g.floor(0,.58,(back+.88)/2,2.2,.88-back,0x303047);
  g.floor(0,-.84,(back+.88)/2,2.2,.88-back,black);
  rear(0,-.87,back,2.1,.58,darkGlass);
  rear(0,-.31,back+.01,2,.045,trim);
  rear(0,.397,back,2.1,.235,ink);
  rear(0,.39,back+.01,.221,.026,red);
  for(const side of sides){
    const wall=(x,y,z,w,h,col)=>g.quad([side*x,y,z],[side*x,y,z+w],
      [side*x,y+h,z+w],[side*x,y+h,z],tint(col,.78),col);
    wall(.983,-.885,back,1-back,.64,ink);
    wall(.974,-.255,back,1-back,.056,trim);
    wall(.964,-.207,back,1-back,.024,black);
    wall(.945,-.379,.064,.35,.043,chrome);
    wall(.969,.476,back,1-back,.139,ink);
    wall(.942,-.22,-.54,.15,.734,darkGlass);
    wall(.939,-.239,-.49,.069,.62,black);
    rear(side*.883,-.3,back+.018,.308,.712,ink);
    rear(side*.425,-.589,back+.19,.835,.59,0x353956);
    g.floor(side*.425,-.516,back+.514,.833,.655,0x494d68);
    rear(side*.43,-.062,back+.218,.326,.19,darkGlass);
    rear(side*.43,-.045,back+.223,.284,.15,0x484f69);
    for(let i=0;i<4;i++)rear(side*.425,-.129-.089*i,back+.198,.482,.013,0x515770);
    rear(side*.691,-.521,back+.219,.054,.496,steel);
    rear(side*.166,-.515,back+.551,.054,.065,red);
  }
}

export function buildDashboard(g, type, paint, stage=0, crush=1, spokes=null) {
  const trim = paint ?? paints[type] ?? blue;
  const bars = type === 'bike' || type === 'motorcycle'|| type==='jetski';
  const air = type === 'plane' || type === 'helicopter';
  const marine = type === 'boat';
  const car = !marine && !air && !bars;
  const panel = (x, y, z, w, h, c) => g.quad(
    [x - w / 2, y - h / 2, z], [x + w / 2, y - h / 2, z],
    [x + w / 2, y + h / 2, z], [x - w / 2, y + h / 2, z], c);
  const rim = (x, y, z, inner, outer, color, segments = 28) => {
    const p = (i, radius) => [x + sin(i * PI * 2 / segments) * radius, y + cos(i * PI * 2 / segments) * radius, z];
    for (let i = 0; i < segments; i++)
      g.quad(p(i, inner), p(i + 1, inner), p(i + 1, outer), p(i, outer), color);
  };
  if (bars) {
    g.box(0, -.458, .74, .53, .035, .046, chrome);
    for (const side of sides) {
      g.box(side * .343, -.468, .74, .19, .053, .073, rubber);
      g.box(side * .238, -.468, .74, .023, .063, .08, trim);
      g.box(side * .286, -.427, .825, .17, .014, .014, steel);
    }
    g.box(0, -.61, .77, .1, .19, .25, trim);
  } else {
    const top = air ? -.356 : -.405;
    g.box(0, -.94, .921, 2.34, .94 + top, .15, marine ? cream : darkGlass);
    g.box(0, top, .93, 2.34, .021, .175, marine ? trim : car ? 0x364362 : steel);
    // Coloured bonnet and a slender windscreen sill. Keep the centre of
    // the view open for nearby people, checkpoints and low speed turns.
    const nose=car ? top-.055+Math.min(.075,stage*.02) : top-.095;
    g.quad([-.96, top, .99], [.96, top, .99], [.85, nose, 1.36], [-.85, nose, 1.36], trim);
    panel(0, top - .048, .844, 2.24, .023, trim);
    if(car){
      // Headliner, rubber seal and paired visors above the player's eye.
      panel(0,.647,.914,2.9,.208,ink);
      panel(0,.537,.908,2.9,.019,black);
      panel(0,.554,.902,2.9,.006,steel);
      for(const side of sides){
        panel(side*.493,.553,.841,.591,.095,darkGlass);
        panel(side*.493,.511,.839,.591,.007,steel);
        panel(side*.602,.592,.835,.109,.037,black);
        g.quad([side*.64,top+.012,.95],[side*.644,top+.017,.95],
          [side*.189,top+.028,.94],[side*.184,top+.023,.94],ink);
        panel(.422*side,-.434,.843,.189,.022,black);
        panel(.422*side,-.43,.841,.151,.004,steel);
        // Dash speakers and the divider between door trim and windscreen.
        panel(.73*side,-.49,.841,.228,.103,ink);
        panel(.73*side,-.474,.839,.185,.008,chrome);
        if(stage>=2 && (stage>=3||side===Math.sign(crush))){
          const x=.651*side,y=-.19;
          for(const [dx,dy] of [[.18,.07],[-.11,-.098],[.07,-.197],[-.062,.164]]){
            const bend=x+side*(dx*.47+.024), mid=y+dy*.42;
            g.quad([x-.01,y,.896],[x+.01,y,.896],[bend+.004,mid,.896],[bend-.004,mid,.896],chrome);
            g.quad([bend-.004,mid,.896],[bend+.004,mid,.896],[x+side*dx,y+dy,.896],[x+side*dx-.002,y+dy,.896],sky);
          }
        }
      }
    }
    for (const side of sides) {
      for (let i = 0; i < 4; i++) panel(.436 * side, top - .085 - .021 * i, .84, .21, .013, black);
      if (car) {
        // Taper the body-coloured pillars into the dashboard, with the
        // wing mirrors mounted outside them. Keep the centre clear.
        const pillar=(lo,hi,z,colour)=>g.quad([side*lo,top,.946],[side*hi,top,.946],
          [side*(hi-.205),.581,z],[side*(lo-.205),.581,z],colour);
        pillar(.746,.83,.836,black);
        pillar(.767,.819,.833,darkGlass);
        pillar(.804,.819,.831,trim);
        panel(side*.758,-.232,.912,.068,.172,ink);
        panel(side*.716,-.182,.911,.144,.097,trim);
        panel(side*.716,-.177,.908,.134,.086,black);
        panel(side*.716,-.177,.905,.115,.068,sky);
        panel(side*.716,-.196,.903,.115,.03,glass);
        panel(side*.746,-.212,.899,.043,.021,trim);
      } else if (!marine) {
        g.quad([.868 * side, top, .97], [.967 * side, top, .97],
          [.745 * side, .664, .86], [.689 * side, .664, .86], ink, steel);
        panel(side * .81, -.19, .962, .123, .098, black);
        panel(side * .81, -.19, .956, .105, .074, sky);
        panel(side * .805, -.207, .952, .095, .036, glass);
      }
      if (air) {
        panel(.253 * side, -.435, .839, .123, .118, ink);
        panel(.253 * side, -.436, .836, .104, .084, glass);
        for (let i = 0; i < 4; i++) panel(side * .265, -.409 - i * .017, .833, .057 - i * .009, .007, 0x97edc9);
      }
    }
    if (car) {
      rim(0, -.488, .601, .241, .277, black);
      rim(0, -.488, .599, .241, .247, steel);
      rim(0, -.488, .598, .271, .276, rubber);
      // The outer ring stays batched. Rotate only the spokes and centre
      // stripe around their own pivot in the playable cockpit.
      const part=spokes||g;
      const point=(x,y,z)=>[x,spokes?y+.488:y,spokes?z-.601:z];
      const stripe=(x,y,w,h,c)=>part.quad(point(x-w,y-h,.596),point(x+w,y-h,.596),
        point(x+w,y+h,.596),point(x-w,y+h,.596),c);
      stripe(0,-.23,.01,.0195,gold);
      for(const side of sides){
        part.quad(point(side*.091,-.46,.598),point(side*.212,-.33,.598),
          point(side*.229,-.366,.598),point(side*.105,-.51,.598),darkGlass);
        stripe(side*.221,-.363,.0255,.007,trim);
      }
    } else if (!air) {
      rim(0, -.608, .601, .199, .234, rubber);
      rim(0, -.608, .599, .199, .204, steel);
      panel(0, -.391, .597, .024, .034, gold);
    }
  }
  // Ticks and pointer use the same sweep, from -115 to +115 degrees.
  const y = -.382, z = .72;
  rim(0, y, z, 0, .106, black);
  rim(0, y, z - .001, .096, .103, steel);
  for (let i = -6; i <= 6; i++) {
    const a = i / 6 * 115 * PI / 180;
    panel(-sin(a) * .081, y + cos(a) * .081, z - .003, .009, i % 3 ? .009 : .016, i > 3 ? red : cream);
  }
  panel(0, y - .035, z - .004, .041, .011, 0x66dcca);
  if (!bars) for (const side of sides) {
    rim(.158 * side, -.411, .742, 0, .046, black, 16);
    rim(.158 * side, -.411, .738, .041, .045, chrome, 16);
    panel(.158 * side, -.411, .737, .045, .012, side === 1 ? gold : 0x63daba);
  }
}

const cars = new Set(['car', 'coupe', 'supercar', 'taxi', 'police']);
const openTypes = new Set([...cars, 'bus', 'truck', 'van', 'fire', 'ambulance']);
const hubHeight = {
  car: 1.55,
  coupe: 1.467,
  supercar: 1.397,
  taxi: 1.55,
  police: 1.55,
  van: 2.25,
  truck: 2.25,
  fire: 2.65,
  ambulance: 2.44,
  bus: 2.89,
};
const cabin = {
  coupe: [.88, -1.06, .818, 1.41, .556],
  supercar: [.911, -.94, .818, 1.347, .556],
  car: [.88, -.96, .818, 1.482, .556], // half width, back, front, window top, hinge
  van: [.981, -.59, 1.65, 2.12, 1.06],
  truck: [1.04, .45, 2.44, 2.12, 1.91],
  fire: [1.075, .68, 3.09, 2.52, 2.73],
  ambulance: [1.012, .28, 2.14, 2.31, 1.525],
  bus: [1.085, -3.61, 3.645, 2.76, 3.37],
};

function tint(color, k) {
  const c = (s) => Math.min(255, Math.round((color >> s & 255) * k));
  return c(16) << 16 | c(8) << 8 | c(0);
}

// Section through the hull. The upper edge can be narrower or swept back.
function shapes(g) {
  function box(x, y, z, w, h, d, color) {
    g.box(x, y - h / 2, z, w, h, d, color, .86);
    g.floor(x, y - h / 2, z, w, d, tint(color, .66));
  }
  function panel(a, b, c, d, color) {
    g.quad(a, b, c, d, tint(color, .87), color);
  }
  function hull(x, y, z, w, h, d, c, cut = .13, roof = w, rear = 0, front = 0) {
    function ring(width, back, nose, Y) {
      const u = Math.min(cut, width * .4, (nose - back) * .4);
      const l = x - width / 2, r = x + width / 2;
      return [
        [l + u, Y, back],
        [r - u, Y, back],
        [r, Y, back + u],
        [r, Y, nose - u],
        [r - u, Y, nose],
        [l + u, Y, nose],
        [l, Y, nose - u],
        [l, Y, back + u],
      ];
    }
    const lo = ring(w, z - d / 2, z + d / 2, y), hi = ring(roof, z - d / 2 + rear, z + d / 2 - front, y + h);
    for (let i = 0; i < 8; i++) {
      const j = (i + 1) % 8;
      panel(lo[i], lo[j], hi[j], hi[i], tint(c, [.79, .735, .83, .94, 1, .97, .95, .88][i]));
    }
    for (let i = 1; i < 7; i += 2) {
      g.quad(hi[0], hi[i], hi[i + 1], hi[i + 2], tint(c, 1.135));
      g.quad(lo[0], lo[i], lo[i + 1], lo[i + 2], tint(c, .6));
    }
  }
  // Axial tyre, hub or ring. Optional bore for bicycle wheels.
  function wheel(x, y, z, radius, width, color, bore = 0, count = 12) {
    const p = (
      side,
      r,
      i,
    ) => [x + side * width / 2, y + r * cos(i * 2 * PI / count), z + r * sin(i * 2 * PI / count)];
    for (let i = 0; i < count; i++) {
      const a = p(-1, radius, i), b = p(1, radius, i), c = p(1, radius, i + 1), d = p(-1, radius, i + 1);
      g.quad(a, b, c, d, tint(color, .84 + .225 * cos((i + .5) * 2 * PI / count)));
      for (const s of sides) {
        const e = p(s, bore, i), f = p(s, bore, i + 1);
        g.quad(s === 1 ? b : a, s === 1 ? c : d, f, e, tint(color, s === 1 ? .86 : 1));
      }
      if (bore) g.quad(p(-1, bore, i), p(1, bore, i), p(1, bore, i + 1), p(-1, bore, i + 1), color);
    }
  }
  function strut(x, y, z, Y, Z, r, color) {
    const a = Math.atan2(Z - z, Y - y), v = sin(a) * r, u = cos(a) * r;
    const p = (s, f, t) => [x + s * r, (t ? Y : y) + v * f, (t ? Z : z) - u * f];
    for (const s of sides) {
      panel(p(s, -1, 0), p(s, 1, 0), p(s, 1, 1), p(s, -1, 1), color);
      panel(p(-1, s, 0), p(1, s, 0), p(1, s, 1), p(-1, s, 1), tint(color, s === 1 ? .72 : 1.13));
    }
  }
  return { g, box, panel, hull, wheel, strut };
}

const rims = [steel, 0x394052, 0xee9652, 0xa3e3fd];
const stripes = [null, 0xfff5df, 0xffb039, 0x47f1c5];

// Vinyl is part of the body mesh. It shares the same damage deformation
// and cache lifetime without adding transparent layers or draw calls.
function vinyl(r, style, x, y, z, width, depth) {
  const color = stripes[style];
  if (!color) return;
  const strip = (a, b, back, front, k, c) => {
    const left = x + a * width, right = x + b * width;
    const near = z + back * depth, far = z + front * depth;
    r.panel([left, y, near], [left, y, far], [right, y, far + k * depth], [right, y, near + k * depth], c);
  };
  if (style === 1) {
    strip(-.34, -.055, -.5, .5, 0, color);
    strip(.055, .34, -.5, .5, 0, color);
  } else if (style === 2) {
    for (const start of [-.5, -.045]) {
      const c = start < -.1 ? 0xf96838 : color;
      strip(-.48, 0, start, start + .207, .296, c);
      strip(0, .48, start + .296, start + .503, -.296, c);
    }
  } else {
    strip(-.206, .206, -.5, .5, 0, color);
    strip(.276, .335, -.5, .5, 0, 0xe4fff5);
  }
}

function tyre(r, x, y, z, w, style, center = y, s = Math.sign(x)) {
  const { wheel, box } = r;
  const outer = x + s * w * .5;
  wheel(x, center, z, y, w, rubber);
  wheel(outer, center, z, y * .61, .027, rims[style] ?? steel, 0, 8);
  wheel(outer + s * .016, center, z, y * .39, .039, style ? tint(rims[style], .77) : chrome, 0, 8);
  box(outer + s * .039, center, z, .031, y * .29, y * .29, ink);
}

// Door coordinates are local to the forward hinge. When closed the panel is
// baked into the shell. Only opening a door incurs a second draw call.
function doors(r, type, c, s, relative, viewInside = false) {
  const { box, panel } = r;
  const compact = cars.has(type), bus = type === 'bus';
  const [a, , , top, hinge] = cabin[type] ?? cabin.car;
  const h = compact ? .94 : bus ? 1.04 : 1.239, base = bus ? .384 : compact ? .332 : .541;
  const len = compact ? 1.106 : bus ? 1.086 : 1.172;
  const x = relative ? 0 : s * a, z = relative ? 0 : hinge;
  const xx = x + s * .044;
  box(x, (base + h) / 2, z - len / 2, .085, h - base, len, c);
  if (!viewInside) box(x, (h + top) / 2, z - len / 2, .055, top - h, len, glass);
  box(x, h, z - len / 2, .102, .048, len, ink);
  box(x, (top + h) / 2, z - len + .026, .088, top - h, .055, ink);
  box(x, (top + h) / 2, z - .048, .089, top - h, .086, c);
  box(xx, h - .114, z - len + .174, .056, .055, .23, chrome);
  box(xx, base + .085, z - len / 2, .017, .091, len, tint(c, .72));
  panel(
    [xx, h + .019, z - .115],
    [xx, h + .019, z - .232],
    [xx, top - .017, z - .432],
    [xx, top - .017, z - .31],
    sky,
  );
  if (type === 'police' || type === 'ambulance' || type === 'fire') {
    box(xx, h - .226, z - len / 2, .024, .205, len, type === 'ambulance' ? red : cream);
    box(x + .067 * s, h - .226, z - len / 2, .026, .222, .206, type === 'police' ? gold : c);
  }
  box(x + s * .095, h + .101, z - .115, .203, .071, .07, ink);
  box(x + s * .183, h + .146, z - .094, .175, .142, .107, c);
  box(x + s * .183, h + .146, z - .151, .148, .095, .015, sky);
}

function seatedDriver(r, x, y, z, variant, outfit) {
  const { box, hull, strut, panel } = r;
  const skin = outfit ? 0xeaa16d : [0xc4866d, 0x855442, 0xdd9f78, 0xa76d50][variant];
  const hair = outfit ? 0x20192e : [0x282834, 0x211e30, 0x655043, 0x483740][variant];
  const coat = outfit ? (outfitSet(outfit.set)?.color ?? [red, 0x188d9a, gold, 0x8a539a, 0x48b895, 0x314669][outfit.top] ?? red) :
    [0x4c7182, 0x875256, 0x9b7942, 0x527167][variant];
  hull(x, y - .48, z - .12, .46, .68, .27, darkGlass, .063, .39, 0, .06);
  hull(x, y - .67, z + .13, .46, .14, .55, darkGlass, .073);
  hull(x, y - .5, z + .034, .36, .42, .248, coat, .066, .44);
  hull(x, y - .111, z + .075, .107, .121, .105, skin, .029);
  hull(x, y - .024, z + .096, .253, .267, .238, skin, .048, .231, 0, .009);
  hull(x, y + .151, z + .081, .267, .117, .258, hair, .053, .237, 0, .016);
  box(x,y+.124,z-.014,.236,.16,.064,hair);
  box(x,y+.013,z+.216,.061,.01,.015,0x6a3b39);
  box(x,y-.186,z+.161,.056,.136,.021,cream);
  box(x,y-.138,z+.159,.138,.026,.034,tint(coat,.65));
  if (outfit && !outfit.accessory) {
    hull(x, y + .215, z + .081, .258, .077, .27, red, .048, .229);
    box(x, y + .218, z + .236, .229, .031, .151, red);
  }
  box(x, y + .053, z + .222, .036, .037, .048, skin);
  for (const side of sides) {
    const shoulder = x + .168 * side, hand = x + .132 * side;
    const elbow = x + .22 * side, leg = x + .094 * side;
    box(x + side * .125,y+.068,z+.055,.025,.056,.06,skin);
    box(x + side * .056,y+.121,z+.217,.072,.017,.019,hair);
    box(x + side * .056,y+.089,z+.218,.055,.034,.02,cream);
    box(x + side * .053,y+.085,z+.229,.025,.031,.012,ink);
    box(x + side * .127,y+.146,z+.058,.026,.091,.094,hair);
    strut(shoulder, y - .138, z + .027, y - .365, z + .194, .052, coat);
    strut(elbow, y - .365, z + .183, y - .222, z + .498, .043, tint(coat, 1.12));
    box(hand, y - .219, z + .492, .067, .07, .084, skin);
    box(leg, y - .455, z + .265, .151, .142, .432, ink);
    box(leg, y - .6, z + .446, .131, .327, .143, ink);
    box(leg, y - .764, z + .479, .132, .076, .197, black);
  }
  for (let i = 0; i < 10; i++) {
    const ring = (n, r) => [x + r * cos(n * PI / 5), y - .296 + r * sin(n * PI / 5),
      z + .518 + .074 * sin(n * PI / 5)];
    panel(ring(i, .182), ring(i + 1, .182), ring(i + 1, .153), ring(i, .153), ink);
  }
  box(x, y - .296, z + .518, .217, .042, .031, darkGlass);
}

function windscreen(r, type, opening) {
  const compact = cars.has(type), bus = type === 'bus';
  const [a, back, front, top, hinge] = cabin[type] ?? cabin.car;
  const h = compact ? .94 : bus ? 1.04 : 1.239;
  const lean = compact ? .323 : bus ? .083 : .326;
  const frontZ = y => front - (y - h + .046) / (top - h + .046) * lean + .018;
  const left = -a + .12, right = a - .12;
  r.panel([left,h,frontZ(h)],[right,h,frontZ(h)],[right,top,frontZ(top)],[left,top,frontZ(top)], 0x6393ad);
  if(compact)r.panel([left,h,back-.014],[left,top,back+.142],[right,top,back+.142],[right,h,back-.014],0x456582);
  if (opening !== 1) {
    const x = a + .044, end = hinge - (compact ? 1.106 : bus ? 1.086 : 1.172);
    r.panel([x,h,end],[x,h,hinge],[x,top,hinge],[x,top,end], 0x6696ad);
  }
}

function cockpit(r, v, c, opening) {
  const { rideType: type, driver } = v;
  const { box, hull, panel } = r;
  const compact = cars.has(type), bus = type === 'bus';
  const [a, back, front, top, hinge] = cabin[type] ?? cabin.car;
  const h = compact ? .94 : bus ? 1.04 : 1.239;
  const roof = hubHeight[type], width = compact ? 1.548 : a * 2 + .014;
  const lean = compact ? .323 : bus ? .083 : .326;
  const split = hinge - (compact ? 1.106 : bus ? 1.086 : 1.172);
  // Recessed window core makes an open doorway expose a seat and threshold.
  if (!driver && !opening) hull(
    0,
    h - .046,
    (front + back) / 2,
    a * 2 - .148,
    top - h + .046,
    front - back,
    glass,
    .093,
    a * 2 - .21,
    compact ? .156 : 0,
    lean,
  );
  hull(0, top, (front + back - lean) / 2, width, roof - top, front - back - lean + .12, c, .079);
  const frontZ = (y) => front - (y - h + .046) / (top - h + .046) * lean + .009;
  const L = -a + .194, R = a - .194;
  if (!driver) panel([L, h, frontZ(h)], [R, h, frontZ(h)], [R, top, frontZ(top)], [L, top, frontZ(top)], glass);
  const pane = (x, y, dx = 0) => [x + dx, y, frontZ(y) + .012];
  panel(pane(L + .12, h), pane(L + .347, h), pane(L + .64, top), pane(L + .42, top), sky);
  panel(pane(L + .414, h), pane(L + .46, h), pane(L + .74, top), pane(L + .694, top), sky);
  if (compact || bus) {
    const rear = (x, y) => [x, y, back - .014 + (compact ? .156 : 0) * (y - h + .046) / (top - h + .046)];
    if(!driver||bus)panel(rear(L, h + .04), rear(R, h + .04), rear(R, top - .021), rear(L, top - .021), darkGlass);
    else {
      for(const side of sides){
        const pillar=Math.min(.534,top-h);
        box(side*.747,h+pillar/2,back+.076,.117,pillar,.238,c);
        box(side*.382,h+.061,back+.174,.462,.186,.117,darkGlass);
        box(side*.382,h+.171,back+.174,.26,.081,.095,ink);
      }
      hull(-.39,h-.248,hinge-.833,.47,.441,.226,darkGlass,.072,.387);
      box(-.39,h+.256,hinge-.834,.293,.151,.143,ink);
      box(0,h-.035,back+.452,1.48,.069,.93,darkGlass);
      if(v.jacket){
        hull(-.084,h+.024,back+.229,.648,.114,.261,0xe86f3a,.043,.495);
        box(.042,h+.097,back+.166,.041,.033,.077,gold);
      }
    }
    panel(rear(-.56, h + .04), rear(-.488, h + .04), rear(-.19, top - .021), rear(-.268, top - .021), sky);
    box(0, top - .042, back + (compact ? .135 : -.015), .396, .053, .052, red);
  }
  if (driver) box(0, h - .047, front - .147, a * 1.69, .114, .371, darkGlass);
  if (v.stage >= 2) {
    const origin = (v.crush === -2 ? -.44 : .315);
    const crack = (x, y) => [origin + x, h + y, frontZ(h + y) + .051];
    const span = (top - h) * .95;
    for (const s of sides) {
      panel(crack(-.017, span * .42), crack(.017, span * .436),
        crack(.208 * s, span * .84), crack(.131 * s, span * .64), 0xb9ced4);
      panel(crack(-.016, span * .429), crack(.02, span * .43),
        crack(.158 * s, span * .075), crack(.106 * s, span * .21), 0x8ba9b9);
    }
  }
  for (const s of sides) {
    const edge = s * (a - .055);
    panel([edge, h, front + .01], [edge - s * .106, h, front + .01], [edge - s * .142, top, front - lean], [
      edge - s * .023,
      top,
      front - lean,
    ], c);
    if (s!==opening) doors(r, type, c, s, false, driver && s === 1);
    else {
      box(s * (a - .19), h - .105, hinge - .854, .32, .663, .193, darkGlass);
      box(s * (a - .19), h - .342, hinge - .636, .343, .143, .486, ink);
      box(s * a, h - .583, hinge - .602, .148, .055, 1.14, chrome);
    }
    const len = split - back;
    if (len > .023) {
      const count = bus ? 6 : 1;
      for (let i = 0; i < count; i++) {
        const z = back + (i + .5) * len / count;
        box(s * a, (top + h) / 2, z, .044, top - h, len / count - .023, darkGlass);
        box(s * (a + .016), (top + h) / 2, z, .021, top - h - .106, Math.max(.056, len / count - .109), glass);
        box(s * (a + .027), top - .11, z, .014, .052, Math.max(.035, len / count - .144), 0x628ca7);
        if (bus) box(s * a, (top + h) / 2, z - len / count / 2, .077, top - h, .05, c);
      }
    }
    box(s * a, (top + h) / 2, hinge + .024, .063, top - h, .055, c);
  }
  if (bus) {
    box(0, top - .186, front - .018, 1.792, .324, .089, ink);
    for (let i = 0; i < 5; i++) box(-.499 + .217 * i, top - .192, front + .032, .143, .128, .024, gold);
  }
}

// Finish the player's car within its normal opaque body batch. Thin
// painted quads keep the trim readable without additional draw calls.
function rearTrim(r,v,w,len,h,c) {
  const z=-len*.5;
  const strip=(x,y,width,height,depth,color)=>{
    const l=x-width*.5,u=x+width*.5,b=y-height*.5,t=y+height*.5;
    r.panel([l,b,depth],[l,t,depth],[u,t,depth],[u,b,depth],color);
  };
  const lit=v.lights;
  strip(0,h+.152,w*.9,.038,z-.007,tint(c,.51));
  strip(0,h+.178,w*.89,.019,z-.008,tint(c,1.36));
  strip(0,h+.033,w*.41,.074,z-.022,ink);
  strip(0,h+.034,w*.408,.024,z-.025,lit?0xff543d:0x8e3343);
  strip(0,h+.045,.158,.051,z-.028,chrome);
  strip(0,h-.202,.41,.119,z-.044,cream);
  for(let i=0;i<6;i++)strip(-.136+.055*i,h-.205,.025,.042+(i%3)*.014,z-.047,ink);
  strip(-.181,h-.202,.046,.119,z-.048,blue);
  for(const s of sides){
    const lamp=w*.332*s;
    strip(lamp,h+.053,w*.169,.039,z-.035,lit?0xffbc84:0xf24444);
    for(let i=-1;i<=1;i++)strip(lamp+i*.091,h+.011,.017,.141,z-.038,0x671c39);
    strip(.64*s,.282,.235,.104,z-.043,steel);
    strip(.64*s,.28,.17,.067,z-.046,black);
    // Reflected edge and heated rear glass.
    for(let j=0;j<3;j++)strip(s*.39,1.103+j*.081,.56,.013,-.936+j*.021,0x516781);
    r.g.floor(.726*s,.992,-1.472,.034,.78,tint(c,1.36));
  }
  strip(0,1.016,.48,.053,-.984,lit?0xff7458:0x852736);
  r.box(0,1.018,-1.871,1.608,.057,.089,tint(c,.79));
  strip(0,1.046,1.558,.014,-1.919,tint(c,1.42));
}

function lamps(r, v, w, len, h) {
  const { box } = r;
  const z = len / 2;
  box(0, h - .213, z - .041, w * .928, .148, .106, ink);
  box(0, h - .213, -z + .041, w * .933, .148, .106, ink);
  box(0, h - .006, z + .014, w * .425, .188, .053, black);
  for (let j = -1; j <= 1; j++) box(0, h + j * .059, z + .046, w * .396, .018, .012, steel);
  for (const f of sides) box(0, h - .202, f * (z + .023), .416, .119, .032, cream);
  for (const s of sides) {
    box(w * .336 * s, h, z - .024, w * .196, .177, .083, ink);
    const broken = v.stage >= 4 || (v.stage >= 2 && (v.crush === 1 && s > 0 || v.crush === 2 * s));
    box(w * .331 * s, h, z + .025, w * .161, .126, .021, broken ? black : v.lights ? 0xfffcac : chrome);
    box(w * .411 * s, h, z + .024, w * .024, .124, .026, gold);
    box(w * .332 * s, h, -z + .009, w * .214, .229, .038, ink);
    box(w * .332 * s, h + .045, -z - .018, w * .181, .098, .024, v.lights ? 0xff6353 : 0xb12847);
    box(w * .332 * s, h - .042, -z - .018, w * .171, .045, .025, v.lights ? 0xff9b45 : 0xeb6940);
    if (v.lights && !broken) {
      box(w * .331 * s, h, z + .039, w * .098, .083, .015, 0xffffff);
      box(w * .334 * s, h - .244, z + .03, .166, .059, .024, 0xffec70);
    }
  }
}

// All road-vehicle contact patches are baked into their shared body mesh.
// The directional extension uses the same plum shade as the district.
function contact(g, w, d, h = .006, color = 0x382e44) {
  const l = -w * .514, r = w * .61, back = -d * .539, front = d * .481;
  const cut = Math.min(w, d) * .21;
  const edge = [
    [l + cut, back],
    [r - cut, back],
    [r, back + cut],
    [r, front - cut],
    [r - cut, front],
    [l + cut, front],
    [l, front - cut],
    [l, back + cut],
  ];
  const point = (i) => [edge[i % 8][0], h, edge[i % 8][1]];
  for (let i = 0; i < 8; i += 2) g.quad([0, h, 0], point(i), point(i + 1), point(i + 2), color);
}

function aircraftShadow(g, plane) {
  contact(g, plane ? 1.43 : 2.13, plane ? 7.72 : 5.05);
  if (plane) {
    for (const s of sides) {
      g.quad(
        [.52 * s, .009, -.934],
        [4.905 * s, .009, -.615],
        [4.905 * s, .009, .512],
        [.52 * s, .009, .77],
        0x382e44,
      );
    }
    g.floor(.12, .01, -3.156, 3.47, .758, 0x382e44);
  } else {
    g.floor(.09, .009, -3.23, .424, 2.162, 0x382e44);
  }
}

function dimensions(type) {
  if(type==='supercar')return {len:4.39,w:2.01,h:.94};
  if(type==='coupe')return {len:4.21,w:1.9,h:.94};
  const compact = cars.has(type), bus = type === 'bus', van = type === 'van';
  return { len: compact ? 4.1 : bus ? 7.4 : van ? 4.56 : type === 'fire' ? 6.42 : type === 'truck' ? 5.27 : 4.87,
    w: compact ? 1.9 : bus ? 2.2 : van ? 2.04 : 2.16, h: compact ? .94 : bus ? 1.04 : 1.239 };
}

// Keep reflection proxies with their authored vehicle measurements.
export function reflectionHull(type) {
  if(type==='boat')return {w:2.3,len:5,h:.577,roof:.86,paint:paints.boat,water:true};
  if(type==='jetski')return {w:1.27,len:2.96,h:.40,roof:.56,paint:paints.jetski,water:true};
  return openTypes.has(type) ? { ...dimensions(type), roof: hubHeight[type], paint: paints[type] } : null;
}

function axles(type, w, len) {
  const compact = cars.has(type), bus = type === 'bus', fire = type === 'fire';
  return {
    radius: compact ? .337 : bus || fire ? .486 : .417,
    x: w / 2 - (compact ? .099 : .127),
    width: compact ? .235 : .299,
    positions: compact ? [-1.235, 1.248] : bus ? [-2.26, 2.235] : fire ?
      [-2.1, -1.084, 2.139] : [-len * .31, len * .31]
  };
}

// Fold the struck end inwards, retaining the wheel contact patches and
// matching adjoining panel vertices. Done once per cached damage stage.
function deform(g, stage, crush, w, len) {
  const p = g.positions;
  if (!p || !stage) return;
  const severity = [.0, .135, .4, .7, 1][stage];
  const side = Math.abs(crush) === 2, direction = Math.sign(crush);
  const axis = side ? 0 : 2, edge = (side ? w : len) * .5;
  for (let i = 0; i < p.length; i += 3) {
    const y = p[i + 1];
    if (y < .1) continue;
    const across = p[i + 2 - axis], along = p[i + axis] * direction;
    const ratio = Math.max(0, Math.min(1, (along - edge * .48) / (edge * .52)));
    const depth = severity * ratio * Math.min(1, (y - .1) / .46);
    const dent = (side ? .33 : .65) * (.81 + .19 * sin(across * 4 + .3));
    p[i + axis] -= direction * depth * dent;
    p[i + 1] += depth * (.121 * sin(across * 5.5) + (y > 1.15 ? -.28 : .161)) -
      (stage === 4 && y > 1.04 ? (y - 1.04) * .27 : 0);
  }
}

// The GT carries a sloping glass hatch. The mid-engine R has a vented
// engine cover, a raised carbon wing and a wide rear diffuser. Both share
// the door, window and wheel rig but stay in the same opaque mesh.
function sportsBody({box,hull,panel},v,c,w,len){
  const exotic=v.rideType==='supercar',end=len*.5;
  const lip=exotic?black:tint(c,.58);
  const light=v.lights?0xffffda:0xc4edff;
  const tail=v.lights?0xff5742:0xbb223e;
  hull(0,.176,end-.175,w-.018,.073,.44,lip,.094);
  hull(0,.19,.0,w-.145,.14,len-.34,ink,.158);
  box(0,.48,end-.016,1.67,.384,.089,black);
  box(0,.518,-end+.024,w-.16,.493,.122,ink);
  box(0,.52,-end-.043,.389,.11,.017,cream);
  box(0,.742,-end-.044,1.598,.046,.018,tail);
  for(const side of sides){
    const x=side*(w*.5-.038);
    box(x,.298,0,.14,.106,2.19,lip);
    box(x,.352,0,.148,.034,2.16,c);
    // Swept projector housings and slatted side intakes.
    hull(side*.662,.655,end-.116,.46,.149,.312,ink,.055,.346,.018,.131);
    box(side*.669,.726,end+.046,.333,.054,.025,v.stage>=3?ink:light);
    box(side*.426,.454,end+.032,.098,.285,.051,c);
    box(x,.687,-.716,.11,.292,.309,black);
    for(let i=0;i<3;i++)box(x,.573+i*.098,-.722,.119,.026,.225,tint(c,.56));
    for(const dx of [.5,.745]){
      box(side*dx,.652,-end-.052,.172,.096,.024,tail);
      box(side*dx,.369,-end-.047,.146,.091,.025,steel);
      box(side*dx,.367,-end-.061,.109,.063,.014,black);
    }
    if(exotic){
      hull(side*.772,.942,-1.388,.262,.375,1.218,c,.048,.141,.923,.082);
      box(side*.46,1.097,-1.941,.063,.302,.113,ink);
      box(side*.924,1.247,-1.944,.049,.172,.31,c);
      hull(side*.653,.94,1.363,.398,.083,1.3,c,.124,.267,.012,.412);
      box(side*.294,.997,1.24,.247,.017,.501,black);
    }else{
      hull(side*.611,.941,-1.408,.211,.495,.987,c,.047,.167,.917,.018);
      box(side*.425,1.004,1.395,.048,.023,1.081,cream);
    }
  }
  if(exotic){
    // Raised central intake with painted shoulders, above the mid-engine bay.
    hull(0,1.399,-.347,1.32,.026,1.003,darkGlass,.124,1.243);
    hull(0,1.429,-.485,.498,.074,.786,c,.069,.385,.372,.032);
    box(0,1.461,-.095,.344,.048,.028,black);
    hull(0,.95,-1.469,1.254,.085,.983,black,.057);
    for(let j=0;j<5;j++)box(0,1.055,-1.147-.137*j,1.156,.039,.063,steel);
    hull(0,1.224,-1.936,1.866,.058,.256,black,.046);
    box(0,1.279,-2.067,1.787,.029,.02,c);
  }else{
    hull(0,1.469,-.242,1.177,.02,.843,glass,.096,1.143);
    box(0,1.49,-.353,1.174,.009,.065,sky);
    panel([-.58,1.418,-.919],[.58,1.418,-.919],[.58,.999,-1.874],[-.58,.999,-1.874],darkGlass);
    hull(0,.967,-1.968,1.686,.128,.209,c,.056,1.74);
    box(0,1.076,-2.076,1.546,.025,.019,black);
    box(0,1.018,1.174,.545,.054,.407,ink);
  }
}

// Taper the nose only above the wheel arches. The shared rims, door hinges,
// driver and windscreen keep their exact contact points in every damage stage.
function sportsNose(g,exotic){
  const p=g.positions;
  if(!p)return;
  for(let i=0;i<p.length;i+=3){
    const z=p[i+2],y=p[i+1];
    if(z<.87||y<.68)continue;
    const t=Math.min(1,(z-.87)/1.24),weight=Math.min(1,(y-.68)/.31);
    p[i+1]-=(exotic?.245:.108)*t*t*weight;
    p[i]*=1-(exotic?.12:.056)*t*t*weight;
  }
}

function road(r, v, c, opening) {
  const { rideType: type } = v;
  const { box, hull, strut } = r;
  const compact = cars.has(type),
    bus = type === 'bus',
    van = type === 'van',
    fire = type === 'fire',
    tow = type === 'truck';
  const { len, w, h } = dimensions(type);
  if(!v.freeShadow)contact(r.g, w, len);
  if (v.lights) {
    for (const s of sides) {
      const x = s * w * .331, z = len * .5 + .054;
      // Short, warm pool with a cool tapered falloff towards asphalt.
      r.g.quad(
        [x - .138, .009, z],
        [x + .138, .009, z],
        [x + .493, .009, z + 1.81],
        [x - .493, .009, z + 1.81],
        0xe6ba7b,
        0x605666,
      );
    }
  }
  const { radius, x: track, width, positions } = axles(type, w, len);
  hull(0, .224, 0, w - .221, h - .224, len - .133, tint(c, .77), .132);
  hull(0, .34, 0, w - .152, h - .341, len - .077, c, .122);
  const [a, , front, , hinge] = cabin[type] ?? cabin.car;
  const split = hinge - (compact ? 1.106 : bus ? 1.086 : 1.172);
  for (const [start, end] of [[-len / 2 + .122, split], [hinge, len / 2 - .122]]) {
    if (end <= start) continue;
    const z = (start + end) / 2;
    hull(0, .331, z, w, h - .331, end - start, c, .054);
    for (const s of sides) {
      box(s * w / 2, .438, z, .014, .099, end - start - .041, tint(c, .61));
      box(s * w / 2, h - .084, z, .017, .042, end - start - .041, chrome);
    }
  }
  if (front < len / 2 - .302) {
    hull(0, h - .031, (front + len / 2) / 2 - .081, w - .223, .079, len / 2 - front + .083, c, .074);
  }
  if(!v.passengerView)cockpit(r, v, c, opening);
  const sport=type==='coupe'||type==='supercar';
  if(sport)sportsBody(r,v,c,w,len);
  else {
    lamps(r, v, w, len, h - .239);
    if(compact&&v.finish&&v.stage<3)rearTrim(r,v,w,len,h-.239,c);
  }
  for (const s of sides) {
    for (const z of positions) {
      const x = s * track;
      box(x, radius + .106, z, .194, radius * 1.636, radius * 2.071, ink);
      if (!v.animateWheels) tyre(r, x, radius, z, width, v.wheels);
    }
  }
  if (compact) {
    hull(0, .92, -1.434, 1.805, .068, 1.003, c, .124);
    box(0, .954, -1.416, 1.504, .038, .055, chrome);
    for (const s of sides) box(.59 * s, .986, 1.371, .044, .019, .934, tint(c, .74));
    if (type === 'taxi') {
      box(0, 1.586, -.193, .773, .093, .297, ink);
      box(0, 1.689, -.193, .672, .134, .216, 0xffda54);
      for (const s of sides) {
        for (let i = 0; i < 4; i++) box(-.215 + .144 * i, 1.69, -.193 + .115 * s, .085, .074, .019, ink);
      }
      for (const s of sides) {
        for (let i = 0; i < 7; i++) {
          box(s * .957, .71 + (i % 2) * .087, -1.697 + i * .128, .026, .097, .125, ink);
        }
      }
    }
  } else if (bus) {
    for (const s of sides) {
      box(s * 1.103, .888, -.69, .017, .151, 5.727, cream);
      box(s * 1.103, .713, -.69, .017, .087, 5.727, gold);
      for (let i = 0; i < 4; i++) box(s * 1.105, .46 + .067 * i, -3.226, .017, .042, .466, ink);
      if(v.tactical){
        hull(s*1.105,1.85,-.67,.05,1.41,5.65,c,.022);
        box(s*1.125,2.67,-.67,.052,.085,5.62,chrome);
        for(const z of [-3.19,1.83]){
          box(s*1.16,2.67,z,.08,.19,.52,ink);
          box(s*1.21,2.67,z,.04,.13,.44,0x2468ae);
        }
        for(let i=0;i<5;i++){
          const z=-2.86+i*1.1;
          box(s*1.14,2.16,z,.046,.56,.89,ink);
          box(s*1.164,2.16,z,.02,.44,.76,darkGlass);
          box(s*1.18,2.16,z,.025,.054,.81,steel);
          box(s*1.147,1.36,z,.04,.32,1.10,cream);
          box(s*1.17,1.36,z,.032,.32,.48,0x267dc8);
        }
        box(s*.63,1.23,3.72,.34,.13,.07,0x68cdff);
        box(s*.84,1.11,3.72,.07,.51,.08,ink);
      }
    }
    if(!v.passengerView) {
      hull(0, 2.89, -1.196, 1.611, .161, 2.333, chrome);
      for (let i = 0; i < 5; i++) box(0, 3.052, -1.261 + i * .191, 1.172, .032, .09, steel);
    }
  } else if (tow) {
    // Triangulated boom, striped recovery cradle and a hanging hook.
    box(0, h, -1.051, 2.118, .133, 2.891, steel);
    for (const s of sides) {
      box(s * .948, h + .126, -1.037, .146, .128, 2.836, ink);
      strut(s * .235, h, 0, 2.463, -2.16, .139, c);
      strut(s * .235, h, -1.539, 2.29, -1.904, .061, chrome);
      for (let i = 0; i < 6; i++) box(s * 1.033, h + .126, -.159 - .383 * i, .019, .112, .176, gold);
    }
    box(0, 2.456, -2.16, .718, .173, .271, rubber);
    box(0, 1.994, -2.173, .061, .877, .064, ink);
    box(.062, 1.546, -2.174, .202, .084, .108, gold);
    box(.147, 1.587, -2.174, .065, .147, .108, gold);
  } else {
    const end = van ? -.42 : fire ? .832 : .364;
    const d = len / 2 + end - .032, z = end - d / 2, roof = hubHeight[type];
    hull(0, h - .024, z, w, roof - h + .024, d, c, .087);
    for (const s of sides) {
      if (fire) {
        for (let i = 0; i < 3; i++) {
          const Z = end - (i + .5) * d / 3;
          box(s * w / 2, 1.87, Z, .023, 1.027, d / 3 - .108, steel);
          for (let j = 0; j < 6; j++) {
            box(s * (w / 2 + .022), 1.494 + .144 * j, Z, .027, .083, d / 3 - .152, chrome);
          }
        }
        box(s * .407, roof + .172, -.695, .101, .136, 4.679, steel);
        strut(s * .978, .721, -2.983, 2.61, -2.983, .046, chrome);
      } else {
        box(s * w / 2, 1.851, z, .023, .569, d - .25, van ? cream : red);
        if (van) {
          box(s * (w / 2 + .012), 1.467, z, .024, .098, d - .282, gold);
          for (let i = 0; i < 3; i++) box(s * (w / 2 + .025), 1.853, z - .441 + .298 * i, .043, .271, .158, c);
        } else {
          box(s * (w / 2 + .029), 1.851, z, .054, .511, .154, cream);
          box(s * (w / 2 + .032), 1.851, z, .054, .146, .506, cream);
        }
      }
      box(s * .49, 1.751, -len / 2, .767, .572, .038, darkGlass);
      box(s * .49, 1.747, -len / 2 - .022, .694, .462, .023, glass);
      box(s * .112, 1.309, -len / 2 - .022, .098, .161, .057, ink);
    }
    box(0, roof * .68, -len / 2, .038, roof * .614, .024, tint(c, .58));
    if (fire) { for (let j = 0; j < 12; j++) box(0, roof + .17, 1.366 - .38 * j, .773, .077, .086, chrome); }
  }
  if (emergencyTypes.has(type)||v.tactical) {
    const y = hubHeight[type], z = type === 'police' ? -.113 : type === 'fire' ? 2.019 : 1.343;
    box(0, y + .045, z, 1.334, .086, .273, ink);
    for (const s of sides) box(s * .362, y + .142, z, .626, .134, .262, s > 0 ? 0x254995 : 0xb12f3b);
  }
  if (v.stripe) {
    const roof = hubHeight[type], back = (cabin[type] ?? cabin.car)[1];
    const rear = van || type === 'ambulance' ? -len / 2 + .066 : back;
    const end = front - (bus ? .105 : .335);
    vinyl(r, v.stripe, 0, roof + (sport?.037:.012), (end + rear) / 2, compact ? .857 : 1.231, end - rear);
    if (compact) {
      if(!sport)vinyl(r, v.stripe, 0, 1.001, -1.443, .857, .941);
      vinyl(r, v.stripe, 0, .999, 1.377, .857, 1.16);
    } else if (van || type === 'ambulance') {
      for (const s of sides) box(.218 * s, .984, -len / 2 - .043, .189, .327, .02, stripes[v.stripe]);
    }
  }
  if(sport)sportsNose(r.g,type==='supercar');
  if (v.stage) {
    const sign = Math.sign(v.crush);
    if (Math.abs(v.crush) === 2) {
      for (let i = 0; i < 5; i++) {
        box(sign * (w / 2 + .005), h - .118 - i * .056, .538 - .296 * i, .037, .065, .332, i % 2 ? steel : ink);
      }
    } else {
      for (let i = 0; i < 4; i++) box(.579 - i * .068, h - .115 * i, (len / 2 - .011) * sign, .184, .067, .122, ink);
      box(-.539, h - .224, (len / 2 + .022) * sign, .357, .202, .036, steel);
      if (compact && v.stage >= 2) {
        const peak = h + .154 + .042 * v.stage;
        r.panel([-.796, h + .061, 1.054 * sign], [.805, h + .066, 1.054 * sign],
          [.802, peak, 1.65 * sign], [-.723, peak - .163, 1.65 * sign], tint(c, .71));
        r.panel([-.723, peak - .163, 1.65 * sign], [.802, peak, 1.65 * sign],
          [.814, h + .036, 1.947 * sign], [-.792, h - .042, 1.947 * sign], tint(c, .86));
      }
    }
    deform(r.g, v.stage, v.crush, w, len);
  }
}

// Keep the ordinary bus chassis, axle dimensions, wheels, colours and lights.
// The removable roof and open window frames expose the seated passengers.
export function passengerBus(Geometry,doorSide=-1) {
  const g=new Geometry();
  road(shapes(g),{rideType:'bus',passengerView:true},paints.bus,true);
  g.floor(0,1.052,0,2.02,7.21,0x475569);
  for(const side of sides) {
    g.box(side*1.058,1.04,-.72,.087,.18,5.81,cream);
    const entrance=side===doorSide;
    g.box(side*1.058,2.85,entrance?-.72:0,.118,.14,entrance?5.86:7.31,paints.bus);
    for(const z of [-3.56,-2.4,-1.24,-.08,1.08,2.22,3.56]){
      g.box(side*1.054,1,z,.082,1.9,.091,paints.bus);
    }
    for(const z of [-2.94,-1.78,-.62,.54,1.7]) {
      g.box(side*.715,1.05,z,.39,.33,.42,ink);
      g.box(side*.715,1.38,z,.602,.124,.58,0x347c99);
      g.box(side*.715,1.5,z-.29,.606,.52,.12,0x23526c);
      g.box(side*.715,2.02,z-.29,.61,.061,.136,gold);
    }
    g.floor(side*.373,1.067,0,.031,6.78,gold);
  }
  g.box(0,1.04,-3.61,2.05,.3,.075,paints.bus);
  g.box(0,1.045,3.45,2.08,.53,.342,ink);
  g.box(-doorSide*.39,1.57,3.25,.46,.064,.14,sky);
  g.box(doorSide*.63,1.48,2.3,.09,.95,.09,gold);
  g.box(doorSide*.63,2.1,2.3,.311,.318,.221,ink);
  g.box(doorSide*.63,2.22,2.17,.186,.103,.028,0x56fcbb);
  g.box(0,2.64,3.57,2.16,.36,.13,ink);
  for(let i=-2;i<=2;i++)g.box(i*.24,2.76,3.65,.155,.128,.035,gold);
  return g;
}

function brakeLamps(r, type, stage, crush) {
  if (type === 'motorcycle') {
    r.box(0, .669, -.89, .215, .094, .022, 0xff8165);
    return;
  }
  const { w, h, len } = dimensions(type);
  if(type==='coupe'||type==='supercar'){
    r.box(0,.742,-len/2-.066,1.598,.049,.022,0xff7254);
    for(const sign of sides)for(const x of [.5,.745])
      r.box(x*sign,.652,-len/2-.067,.173,.094,.023,0xff493a);
    deform(r.g,stage,crush,w,len);
    return;
  }
  for (const sign of sides) {
    r.box(w * .332 * sign, h - .195, -len / 2 - .039, w * .185, .116, .027, 0xff4b37);
    r.box(w * .332 * sign, h - .192, -len / 2 - .055, w * .142, .045, .015, 0xffb482);
  }
  deform(r.g, stage, crush, w, len);
}

function drawbar({ box, strut }) {
  box(0, 0, -.586, .132, .131, 1.227, steel);
  box(0, .083, -1.191, 1.658, .128, .198, gold);
  for (const s of sides) {
    strut(.229 * s, .162, -.032, .184, -1.109, .035, chrome);
    box(.735 * s, .076, -1.419, .222, .168, .539, ink);
    for (let i = 0; i < 3; i++) box((.156 + .224 * i) * s, .153, -1.19, .116, .018, .195, black);
  }
}

function plume(r, x, y, z, width, height, depth, color, phase) {
  for (let i = 0; i < 8; i++) {
    const p = (n, h, size) => {
      const a = n * PI / 4;
      const lobe = size * (1 + .17 * Math.sin(n * PI * .75 + phase));
      return [x + width * Math.cos(a) * lobe, y + height * h, z + depth * Math.sin(a) * lobe];
    };
    const base = p(i, -.56, .67), nextBase = p(i + 1, -.56, .67);
    const mid = p(i, .04, 1), nextMid = p(i + 1, .04, 1);
    const cap = p(i, .72, .63), nextCap = p(i + 1, .72, .63);
    r.panel(base, nextBase, nextMid, mid, tint(color, .77 + .14 * cos(i * PI / 4)));
    r.panel(mid, nextMid, nextCap, cap, tint(color, .94 + .14 * cos(i * PI / 4)));
    r.panel(cap, nextCap, [x, y + height, z], [x, y + height, z], tint(color, 1.07));
    r.panel(nextBase, base, [x, y - height * .77, z], [x, y - height * .77, z], tint(color, .74));
  }
}

function exhaust(r, dark) {
  const tone = dark ? 0x48444f : 0xa299a3;
  plume(r, -.06, .11, .023, .175, .19, .163, tone, 1);
  plume(r, .075, .225, -.035, .137, .139, .128, tint(tone, 1.12), 2);
}

function flash(r, spark) {
  if (spark) {
    plume(r, 0, 0, 0, .035, .086, .035, 0xffdb84, 2);
    return;
  }
  plume(r, -.14, .01, .01, .46, .59, .51, 0xea5e27, 5);
  plume(r, .235, .04, -.187, .34, .44, .39, 0xfe7b32, 3);
  plume(r, -.19, .35, .14, .315, .325, .314, 0xff9d46, 2);
  plume(r, .05, .005, .24, .28, .38, .27, 0xffdf88, 1);
}

function twoWheels(r, v, c) {
  const { box, hull, strut, wheel } = r;
  if(!v.freeShadow) {
    if (v.rideType === 'skate') contact(r.g, .409, 1.119);
    else contact(r.g, v.rideType === 'bike' ? .36 : .64, 2.03);
  }
  if (v.rideType === 'skate') {
    hull(0, .081, 0, .306, .038, 1.003, c, .068);
    box(0, .12, 0, .269, .01, .764, ink);
    vinyl(r, v.stripe, 0, .129, 0, .246, .74);
    for (const f of sides) {
      for (const s of sides) strut(.065 * s, .113, .444 * f, .18, .572 * f, .061, c);
      box(0, .057, .306 * f, .336, .036, .051, chrome);
      for (const s of sides) wheel(.149 * s, .052, .306 * f, .052, .064, cream, 0, 8);
    }
    return;
  }
  const motor = v.rideType === 'motorcycle', radius = motor ? .309 : .34;
  for (const f of sides) {
    const z = f * .8;
    wheel(0, radius, z, radius, motor ? .173 : .067, rubber, motor ? .193 : .291, 16);
    wheel(0, radius, z, motor ? .182 : .071, motor ? .135 : .113, rims[v.wheels] ?? steel, 0, 8);
    if (!motor) {
      for (let i = 0; i < 6; i++) {
        const Y = cos(i * PI / 6) * .306, Z = sin(i * PI / 6) * .306;
        strut(0, radius - Y, z - Z, radius + Y, z + Z, .009, rims[v.wheels] ?? chrome);
      }
    }
    for (const s of sides) {
      strut(
        s * (motor ? .11 : .066),
        radius,
        z,
        f > 0 ? 1.032 : .706,
        f > 0 ? .626 : -.113,
        motor ? .044 : .024,
        f > 0 ? chrome : c,
      );
    }
  }
  strut(0, radius, -.8, .264, .096, .036, c);
  strut(0, .264, .096, .946, .628, .041, c);
  strut(0, .264, .096, .746, -.066, .036, steel);
  strut(0, .696, -.099, .828, .597, .037, stripes[v.stripe] ?? c);
  if (!motor) {
    wheel(0, .264, .096, .124, .051, steel, .088);
    for (const s of sides) {
      strut(s * .061, .264, .096, .264 + .136 * s, .096, .019, ink);
      box(s * .131, .264 + .136 * s, .096, .16, .035, .075, steel);
    }
  }
  box(0, 1.041, .606, .688, .039, .052, chrome);
  for (const s of sides) box(.269 * s, 1.041, .606, .169, .071, .074, ink);
  hull(0, .691, -.1, motor ? .438 : .257, .085, motor ? .862 : .302, ink, .066);
  box(0, .958, .693, .171, .143, .112, ink);
  box(0, .958, .756, .136, .115, .035, v.lights ? 0xfffdba : cream);
  if (motor) {
    hull(0, .557, .369, .436, .284, .488, c, .074, .364, .045);
    box(0, .404, .181, .406, .343, .464, steel);
    for (let i = 0; i < 3; i++) box(0, .344 + i * .074, .181, .45, .033, .439, ink);
    hull(0, .566, -.578, .424, .164, .521, c, .061);
    vinyl(r, v.stripe, 0, .735, -.684, .339, .287);
    vinyl(r, v.stripe, 0, .847, .39, .33, .399);
    box(0, .67, -.859, .198, .081, .042, red);
    for (const s of sides) strut(s * .184, .184, .127, .352, -.889, .064, chrome);
  }
}

function boat(r, v, c) {
  const { hull, box, strut, panel } = r;
  hull(0, -.334, 0, 1.608, .613, 4.52, c, .59, 2.28, -.194, -.234);
  hull(0, .279, 0, 2.3, .128, 5, cream, .62);
  hull(0, .407, 0, 2.285, .088, 4.98, ink, .61);
  hull(0, .495, 0, 2.242, .082, 4.912, cream, .62);
  hull(0, .577, -.492, 1.847, .037, 2.991, 0x996348, .253);
  hull(0, .589, 1.176, 1.932, .242, 1.613, cream, .308, 1.722, .093, .143);
  hull(0, .831, .722, 1.742, .439, .731, glass, .084, 1.583, .056, .316);
  vinyl(r, v.stripe, 0, .841, 1.472, 1.17, .698);
  vinyl(r, v.stripe, 0, .587, -2.221, 1.147, .433);
  for (const s of sides) {
    hull(s * .427, .606, -.116, .643, .159, .644, c, .069);
    hull(s * .427, .692, -.387, .636, .466, .156, cream, .041);
    panel([.381 * s, .846, 1.096], [.588 * s, .846, 1.096], [.46 * s, 1.267, .784], [.259 * s, 1.267, .784], sky);
    for (const z of [-1.572, -.259, 1.422]) box(s * .999, .781, z, .046, .42, .046, chrome);
    box(s * .999, .981, -.075, .052, .055, 3.101, chrome);
    box(s * .964, 1.035, 1.313, .131, .107, .169, v.lights ? cream : s === 1 ? red : 0x45d6a5);
  }
  hull(0, .053, -2.408, .558, .808, .458, ink, .098);
  box(0, .646, -2.639, .31, .067, .024, red);
}

function airframe(r, v, c) {
  const { hull, box, panel, strut, wheel } = r;
  const heli = v.rideType === 'helicopter';
  if (heli) {
    hull(0, .474, .436, 1.701, .628, 4.597, c, .492, 2.189, -.192, -.172);
    hull(0, 1.102, .426, 2.189, 1.089, 4.937, glass, .476, 1.895, .554, .741);
    hull(0, 2.191, .339, 1.903, .189, 3.66, c, .258, 1.853, .042, .146);
    hull(0, 2.38, -.835, 1.308, .293, 1.002, ink, .196);
    box(0, 2.626, -.17, .227, .49, .219, steel);
    hull(0, 1.361, -2.572, .516, .494, 3.579, c, .109, .414);
    box(0, 2.216, -4.073, .152, 1.254, .487, c);
    box(0, 1.838, -3.525, 1.432, .101, .369, cream);
    vinyl(r, v.stripe, 0, 2.39, .816, 1.619, 2.118);
    vinyl(r, v.stripe, 0, 1.865, -2.606, .386, 1.408);
    box(0, 2.903, -4.067, .156, .102, .166, red);
    strut(0, 1.092, 2.899, 2.213, 2.147, .055, c);
    if(v.driver){
      // Helmet, visor and shoulders behind the rake of the cockpit glass.
      box(.49,1.48,2.66,.58,.23,.2,0x233754);
      box(.49,1.73,2.56,.39,.35,.22,0xc58862);
      box(.49,1.92,2.43,.46,.15,.27,cream);
      box(.49,1.79,2.68,.43,.115,.1,ink);
      for(const side of sides)box(.49+side*.218,1.743,2.526,.08,.21,.19,steel);
      box(.56,1.82,2.735,.135,.027,.03,0x8fd6e8);
    }
    for (const s of sides) {
      strut(.991 * s, 1.094, 1.732, 2.233, 1.32, .078, c);
      strut(.996 * s, 1.115, -.131, 2.188, -.215, .091, c);
      box(1.067 * s, 1.238, .747, .109, .127, 3.342, cream);
      box(1.021 * s, .078, .353, .137, .156, 3.795, steel);
      strut(1.021 * s, .083, 2.164, .261, 2.452, .073, steel);
      for (const z of [-.85, 1.195]) strut(1.004 * s, .124, z, .851, z - .363, .061, ink);
      panel(
        [s * .189, 1.224, 2.822],
        [s * .408, 1.224, 2.822],
        [s * .672, 2.074, 2.247],
        [s * .498, 2.074, 2.247],
        sky,
      );
      box(.491 * s, .959, 2.738, .229, .177, .224, v.lights ? cream : chrome);
    }
  } else {
    hull(0, .623, .783, 1.007, .879, 6.17, c, .214, 1.391, -.184, -.076);
    hull(0, 1.502, .108, 1.388, .418, 4.516, c, .201, 1.191, .224, .326);
    hull(0, 1.488, 1.451, 1.414, .479, 2.231, glass, .127, 1.241, .096, .32);
    hull(0, 1.967, 1.212, 1.203, .095, 1.952, cream, .123);
    hull(0, .872, -2.295, .563, .614, 3.392, c, .122, .726);
    hull(0, 1.482, -3.308, .157, 1.397, 1.288, c, .038, .117, .005, .756);
    box(0, 2.394, -3.568, .16, .183, .62, cream);
    hull(0, 1.374, -3.101, 3.632, .126, .857, cream, .251);
    hull(0, 1.023, .015, 10, .188, 1.662, cream, .368, 9.71, .069, .147);
    hull(0, .747, 3.38, 1.158, .887, 1.138, steel, .212);
    box(0, 1.237, 3.967, .471, .393, .128, ink);
    for (const s of sides) {
      box(4.512 * s, 1.122, 0, .324, .209, 1.519, c);
      vinyl(r, v.stripe, 3.086 * s, 1.221, .013, 1.703, 1.257);
      box(4.969 * s, 1.121, 0, .111, .104, .498, s === 1 ? red : 0x3cd696);
      box(1.53 * s, 1.121, .85, .371, .111, .108, v.lights ? cream : chrome);
      box(2.747 * s, 1.211, -.627, 3.462, .032, .046, steel);
      strut(.918 * s, .227, .883, 1.122, .483, .077, steel);
      wheel(.918 * s, .254, .883, .254, .173, rubber);
      wheel(1.014 * s, .254, .883, .147, .026, chrome, 0, 8);
      panel(
        [s * .152, 1.549, 2.541],
        [s * .306, 1.549, 2.541],
        [s * .497, 1.938, 2.282],
        [s * .369, 1.938, 2.282],
        sky,
      );
    }
    strut(0, .147, -2.921, .991, -2.743, .061, steel);
    wheel(0, .174, -2.921, .174, .142, ink);
  }
}

function propeller(r, which) {
  const main = which === 'main', tail = which === 'tail';
  const span = main ? 3.457 : tail ? .693 : 1.082;
  const { box } = r;
  box(0, 0, 0, .26, .212, .231, steel);
  for (const s of sides) {
    if (main) {
      box(s * span / 2, 0, 0, span, .069, .186, ink);
      box(s * (span - .155), 0, 0, .233, .074, .189, gold);
      box(0, 0, s * span / 2, .186, .069, span, ink);
      box(0, 0, s * (span - .155), .189, .074, .233, gold);
    } else {
      box(0, s * span / 2, 0, .102, span, .117, ink);
      box(0, s * (span - .072), 0, .111, .118, .126, gold);
    }
  }
}

function strobes(r, type, phase) {
  const { box } = r, y = hubHeight[type], z = type === 'police' ? -.113 : type === 'fire' ? 2.019 : 1.343;
  const c = phase === 1 ? 0x66caff : 0xff5343;
  box(phase * .362, y + .143, z, .638, .155, .284, c);
  box(phase * .362, y + .154, z, .413, .081, .301, 0xfff6e1);
  if(type==='bus')for(const side of sides){
    const end=phase*side===1?1.83:-3.19;
    box(side*1.24,2.67,end,.04,.16,.48,0x41b5ff);
    box(side*1.265,2.67,end,.02,.092,.31,0xe5faff);
  }
}

// A disabled template holds one mesh reference. Every visible part has its
// own transform and MeshInstance. Only inactive templates may be evicted.
export function createFleetArt(pc, app, root, material, Geometry) {
  const vehicles = new Map(), cache = new Map();
  const templates = new pc.Entity('Fleet mesh cache', app);
  templates.enabled = false;
  root.addChild(templates);
  function translucent(opacity) {
    if (!material?.clone) return material;
    const surface = material.clone();
    surface.blendType = pc.BLEND_NORMAL;
    surface.opacity = opacity;
    surface.depthWrite = false;
    surface.cull = pc.CULLFACE_NONE;
    surface.update();
    return surface;
  }
  const tintedGlass = translucent(.28), smoke = translucent(.68), fire = translucent(.82);
  let frame = 0;
  function part(entry, slot, key, generate, parent = entry.body, surface = material) {
    const current = entry.parts.get(slot);
    if (current?.key === key) {
      current.frame = frame;
      return current.entity;
    }
    if (current) retire(entry, slot);
    let stored = cache.get(key);
    if (!stored) {
      const g = new Geometry();
      generate(shapes(g));
      const template = g.render(pc, app, templates, key, surface);
      stored = { template, mesh: template.render.meshInstances[0].mesh, users: 0 };
      cache.set(key, stored);
    }
    stored.users++;
    const entity = new pc.Entity(slot, app);
    entity.addComponent('render', {
      meshInstances: [new pc.MeshInstance(stored.mesh, surface, entity)],
      castShadows: false,
      receiveShadows: false,
    });
    parent.addChild(entity);
    entry.parts.set(slot, { entity, key, frame });
    return entity;
  }
  function retire(entry, name) {
    const old = entry.parts.get(name);
    old.entity.destroy();
    const stored = cache.get(old.key);
    stored.users--;
    stored.lastUsed = frame;
    entry.parts.delete(name);
  }
  function update(list, time) {
    frame++;
    for (const v of list) {
      const type = Object.hasOwn(paints, v.rideType) ? v.rideType : 'car';
      const damage = v.damage ?? (v.damaged ? 26 : 0);
      const stage = vehicleStage(damage);
      const crush = stage ? v.crush || 1 : 0;
      const paint = v.paint ?? paints[type];
      const color = stage < 3 ? paint : tint(paint, stage === 4 ? .44 : .79);
      const door = openTypes.has(type) ? Math.min(1, Math.max(0, v.door ?? 0)) : 0;
      const opening = door > .001 ? (v.doorSide===-1?-1:1) : 0;
      const occupied = stage < 4 && !!v.driver;
      const animateWheels = stage < 4 && !v.armoured && openTypes.has(type) && !!v.animateWheels;
      const freeShadow = !v.armoured && (animateWheels || v.animateWheels &&
        (type==='motorcycle'||type==='bike'||type==='skate'));
      const occupant = (Number(String(v.id).split('-').at(-1)) || 0) % 4;
      let entry = vehicles.get(v.id);
      if (!entry) {
        const mount = new pc.Entity('Fleet ' + v.id, app);
        root.addChild(mount);
        const body = new pc.Entity('Attitude', app);
        mount.addChild(body);
        entry = { mount, body, parts: new Map(), angle: 0, previous: time };
        vehicles.set(v.id, entry);
      }
      entry.frame = frame;
      entry.mount.setLocalPosition(v.x, v.y ?? 0, v.z);
      entry.mount.setLocalEulerAngles(0, (v.heading ?? 0) * 180 / PI, 0);
      const hitAge = time - (v.lastVehicleHit?.at ?? -1e3);
      const jolt = hitAge >= 0 && hitAge < .62 ? Math.exp(-hitAge * 8) * Math.sin(1.2 + hitAge * 19) *
        Math.min(6, v.lastVehicleHit.amount * .25) : 0;
      const face = v.lastVehicleHit?.side || 0;
      entry.body.setLocalEulerAngles((v.tilt ?? 0) + (Math.abs(face) === 1 ? jolt * face : 0), 0,
        (v.bank ?? 0) + (Math.abs(face) === 2 ? jolt * Math.sign(face) : 0));
      const key = [type, color, !!v.lights, occupied, stage, crush, opening, v.stripe || 0, v.wheels || 0, animateWheels,!!v.jacket,!!v.armoured,freeShadow,!!v.finish,!!v.tactical].join('/');
      part(entry, 'Body', key, (r) => {
        const options = { ...v, rideType: type, stage, crush, lights: stage < 4 && v.lights, driver: occupied, animateWheels,freeShadow };
        if (v.armoured) trackedBody(r, color, stage, options.lights);
        else if (openTypes.has(type)) road(r, options, color, opening);
        else if (type === 'plane' || type === 'helicopter') airframe(r, options, color);
        else if (type === 'boat') boat(r, options, color);
        else if(type==='jetski')jetHull(r,options,color);
        else twoWheels(r, options, color);
      });
      if (v.armoured && stage < 4) {
        const lock = v.lock > 0;
        const head = part(entry, 'Tracking head', 'tracked/head/' + lock, (r) => trackingHead(r, lock));
        head.setLocalPosition(0, 1.623, -.145);
        head.setLocalEulerAngles(0, ((v.bearing ?? v.heading) - v.heading) * 180 / PI, 0);
      } else if (v.id === 'rapid-car' && stage < 4) {
        part(entry, 'Agency kit', 'rapid/kit', agencyKit);
      }
      if (freeShadow) {
        const shade=part(entry,'Road contact',type+'/contact',({g})=>{
          if(animateWheels) {
            const {w,len}=dimensions(type);
            contact(g,w,len);
          } else if(type==='skate')contact(g,.409,1.119);
          else contact(g,type==='bike'?.36:.64,2.03);
        },entry.mount);
        const fall=v.altitude||0;
        const spread=Math.max(.69,1-fall*.092);
        shade.setLocalPosition(0,(v.groundY??v.y??0)-(v.y||0),0);
        shade.setLocalScale(spread,1,spread);
      }
      if (animateWheels) {
        const { w, len } = dimensions(type);
        const { x, radius, width, positions } = axles(type, w, len);
        entry.wheelSpin = ((entry.wheelSpin || 0) + (v.speed || 0) *
          Math.min(.14, Math.max(0, time - (entry.roadTime ?? time))) / radius * 180 / PI) % 360;
        for (let i = 0; i < positions.length; i++) {
          if(positions[i]>0) {
            const turn=-(v.steering||0)*(v.drifting?28:23);
            for(const side of sides) {
              const wheel=part(entry,'Steered wheel '+side,[type,'front',side,v.wheels||0].join('/'),
                r=>tyre(r,0,radius,0,width,v.wheels,0,side));
              wheel.setLocalPosition(side*x,radius,positions[i]);
              wheel.setLocalEulerAngles(entry.wheelSpin,turn,0);
            }
            continue;
          }
          const axle = part(entry, 'Axle ' + i, [type,'axle',v.wheels || 0].join('/'), r => {
            for (const side of sides) tyre(r, side * x, radius, 0, width, v.wheels, 0);
          });
          axle.setLocalPosition(0, radius, positions[i]);
          axle.setLocalEulerAngles(entry.wheelSpin, 0, 0);
        }
        if(v.drifting && !v.altitude) {
          for(const side of sides) {
            const puff=part(entry,'Tyre dust '+side,'tyres/dust',r=>exhaust(r,false),entry.mount,smoke);
            const t=(time*2.3+side*.25+1)%1;
            const scale=.09+Math.sin(t*PI)*.26;
            puff.setLocalPosition(side*x-t*(v.steering||0)*.65,.19+.23*t,positions[0]-.28-t*1.91);
            puff.setLocalScale(scale,scale*.57,scale*1.73);
          }
        }
      }
      entry.roadTime = time;
      if (occupied && !v.armoured && openTypes.has(type)) {
        const compact = cars.has(type), bus = type === 'bus';
        const [, , , top, hinge] = cabin[type] ?? cabin.car;
        const sill = compact ? .94 : bus ? 1.04 : 1.239;
        const outfit = v.driverOutfit;
        const appearance = outfit ? 'hero/' + (outfit.set || outfit.top) + '/' + outfit.accessory : occupant;
        const actor = part(entry, 'Seated driver', 'occupant/' + appearance, r => seatedDriver(r, 0, 0, 0, occupant, outfit));
        const lean = Math.max(-1, Math.min(1, v.steering ?? (v.bend?.direction ?? 0) * .66));
        actor.setLocalPosition(.39, Math.min(top - .294, sill + (top - sill) * .4), hinge - .74);
        actor.setLocalEulerAngles(-Math.abs(jolt)*1.67 + (v.braking ? 2.7 : 0), lean * 4.5, -lean * 3.1);
        const { w, len } = dimensions(type);
        part(entry, 'Glazing', [type, 'glass', opening, stage, crush].join('/'), r => {
          windscreen(r, type, opening);
          if (stage) deform(r.g, stage, crush, w, len);
        }, entry.body, tintedGlass);
      }
      if (opening && !v.armoured) {
        const [x, , , , z] = cabin[type] ?? cabin.car;
        const panel = part(entry, 'Door', type + '/door/' + color + '/' + opening, (r) => doors(r, type, color, opening, true));
        panel.setLocalPosition(x*opening, 0, z);
        panel.setLocalEulerAngles(0, -opening * door * 69, 0);
      }
      if (!v.armoured && v.braking && stage < 4 && (openTypes.has(type) || type === 'motorcycle')) {
        part(entry, 'Brakes', type + '/brakes/' + stage + '/' + crush, r => brakeLamps(r, type, stage, crush));
      }
      if (v.towing && type === 'truck') {
        const load = list.find(q => q.towed && !!q.underTow === !!v.municipal);
        if (load) {
          const link = part(entry, 'Tow bar', 'truck/drawbar', drawbar);
          link.setLocalPosition(0, .441, -2.68);
          link.setLocalEulerAngles(0, (load.heading - v.heading) * 180 / PI, 0);
          part(entry, 'Tow cable', 'truck/cable', ({ strut }) => {
            strut(0, 1.561, -2.185, .455, -2.854, .034, ink);
            for (const s of sides) strut(.151 * s, .562, -2.335, .441, -2.818, .053, gold);
          });
        }
      }
      if (damage >= 49 && (openTypes.has(type) || type === 'motorcycle' || type === 'boat')) {
        const y = type === 'motorcycle' ? .597 : cars.has(type) ? .97 : 1.344;
        const z = type === 'boat' ? -2.36 : type === 'motorcycle' ? .391 : dimensions(type).len * .413;
        const dark = stage === 4;
        for (let i = 0; i < (dark ? 3 : 2); i++) {
          const puff = part(entry, 'Engine vapour ' + i, dark ? 'wreck/smoke' : 'engine/steam',
            r => exhaust(r, dark), entry.body, smoke);
          const t = (time * .73 + i / (dark ? 3 : 2)) % 1;
          const scale = .077 + Math.sin(t * PI) * (dark ? 1.47 : .89);
          puff.setLocalPosition(.165 + .189 * sin(4 * t + i) * t, y + t * (dark ? 2.64 : 1.84),
            z - t * (.365 + Math.min(1.36, Math.abs(v.speed || 0) * .11)));
          puff.setLocalScale(scale, scale, scale);
        }
      }
      const wreckAge = time - (v.burnUntil ?? v.wreckAt ?? -1e3);
      if(stage===4&&v.burnUntil>time){
        // Little misfires through the bonnet give warning before the blast.
        const beat=.43+.11*sin(time*17)+.14*sin(time*29);
        const ember=part(entry,'Bonnet embers','wreck/flash',r=>flash(r,false),entry.body,fire);
        ember.setLocalPosition(.12,.84+beat*.28,openTypes.has(type)?dimensions(type).len*.34:.63);
        ember.setLocalScale(beat*.74,beat*(.65+(5+wreckAge)*.29),beat*.62);
      }
      if (stage === 4 && wreckAge >= 0 && wreckAge < .76) {
        const z = openTypes.has(type) ? dimensions(type).len * .28 : .63;
        const boom = part(entry, 'Ignition', 'wreck/flash', r => flash(r, false), entry.body, fire);
        const pulse = Math.sin(Math.PI * Math.max(.07, wreckAge / .76));
        boom.setLocalPosition(.08, .72 + wreckAge * 1.44, z - wreckAge * .31);
        const scale=openTypes.has(type)?2.6:1.61;
        boom.setLocalScale(.24 + scale * pulse, .24 + 1.91 * pulse, .24 + scale * pulse);
        boom.setLocalEulerAngles(9 + wreckAge * 41, wreckAge * 83, -16);
        for (let i = 0; i < 6; i++) {
          const spark = part(entry, 'Ember ' + i, 'wreck/spark', r => flash(r, true));
          const angle = i * 2.4;
          spark.setLocalPosition(Math.cos(angle) * wreckAge * (3 + i * .5),
            .81 + wreckAge * (4.5 + i * .5) - 5.4 * wreckAge ** 2,
            z + Math.sin(angle) * wreckAge * (3.2 + i * .46));
          spark.setLocalScale(1 - wreckAge, 1.6 - wreckAge, 1 - wreckAge);
        }
      }
      if (stage < 4 && v.emergency && (emergencyTypes.has(type)||v.tactical)) {
        const phase = Math.floor(time * 8) % 2 === 0 ? 1 : -1;
        for (const s of sides) {
          const lamp = part(entry, 'Beacon ' + s, (v.armoured ? 'tracked' : type) + '/lamp/' + s,
            (r) => v.armoured ? trackedLight(r, s) : strobes(r, type, s));
          lamp.enabled = s === phase;
        }
      }
      if (type === 'plane' || type === 'helicopter') {
        const altitude = Math.max(0, v.altitude ?? 0);
        if (altitude < 42) {
          const shadow = part(
            entry,
            'Ground contact',
            type + '/shadow',
            (r) => aircraftShadow(r.g, type === 'plane'),
            entry.mount,
          );
          const ground = v.groundY ?? ((v.y ?? 0) - altitude);
          const yaw = v.heading ?? 0;
          const offset = .09 + altitude * .26;
          shadow.setLocalPosition(
            offset * (cos(yaw) + .55 * sin(yaw)),
            ground - (v.y ?? 0),
            offset * (sin(yaw) - .55 * cos(yaw)),
          );
        }
        const angle =
          (entry.angle + Math.max(0, time - entry.previous) * (371 + Math.min(22, Math.abs(v.speed ?? 0)) * 46) *
            (v.crash ? Math.max(0,1-(time-v.crash.at)*.51) : 1)) %
          360;
        entry.previous = time;
        entry.angle = angle;
        if (type === 'plane') {
          const prop = part(entry, 'Propeller', 'propeller', (r) => propeller(r, 'nose'));
          prop.setLocalPosition(0, 1.22, 4.02);
          prop.setLocalEulerAngles(0, 0, angle);
        } else {
          const rotor = part(entry, 'Main rotor', 'mainRotor', (r) => propeller(r, 'main'));
          rotor.setLocalPosition(0, 2.87, -.17);
          rotor.setLocalEulerAngles(0, angle, 0);
          const tail = part(entry, 'Tail rotor', 'tailRotor', (r) => propeller(r, 'tail'));
          tail.setLocalPosition(.198, 2.315, -4.074);
          tail.setLocalEulerAngles(angle * 1.58, 0, 0);
        }
      }
      for (const [name, sub] of entry.parts) if (sub.frame !== frame) retire(entry, name);
    }
    for (const [id, entry] of vehicles) {
      if (entry.frame === frame) continue;
      for (const name of entry.parts.keys()) retire(entry, name);
      entry.mount.destroy();
      vehicles.delete(id);
    }
    for (const [key, stored] of cache) {
      if (stored.users === 0 && (cache.size > 72 || frame - stored.lastUsed > 300)) {
        stored.template.destroy();
        cache.delete(key);
      }
    }
  }
  function destroy() {
    for (const entry of vehicles.values()) entry.mount.destroy();
    vehicles.clear();
    templates.destroy();
    for (const surface of [tintedGlass, smoke, fire]) if (surface !== material) surface.destroy();
    cache.clear();
  }
  return { update, destroy, getMount: (id) => vehicles.get(id)?.body ?? null };
}
