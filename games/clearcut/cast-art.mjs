// Original low-poly character designs for Clearcut. All measurements
// in metres. Each actor is one indexed mesh with rigid, joint-local segments.
import { perform, handheld } from './moment-art.mjs';
import { advanceFootPhase, wrapView } from './on-foot.mjs';
export const OUTFIT_OPTIONS = {
  hair: ['Kurierkappe', 'Locken', 'Seitenscheitel', 'Dutt', 'Mütze', 'Irokesenschnitt'],
  top: ['Kurierrot', 'Lagune', 'Sonnengelb', 'Pflaume', 'Minze', 'Mitternacht'],
  shoes: ['Klassiker', 'Koralle', 'Meeresblau', 'Honig', 'Schwarz'],
  accessory: ['Kurierrucksack', 'Kopfhörer', 'Brille', 'Schal', 'Ohne', 'Tonis Schachbrett', 'Rosas Patchwork'],
};

const ink = 0x29233b, white = 0xfff4dc, gold = 0xffc340, red = 0xeb4849;
const skin = [0xeaa16d, 0x93553e, 0xffc294, 0xc5794e, 0x764436, 0xf9b57d];
const hair = [0x462b37, 0x292438, 0xc25b30, 0x604044, 0xe5a341, 0xbdb1ae];
const tops = [red, 0x188d9a, gold, 0x8a539a, 0x48b895, 0x314669];
const shoes = [white, red, 0x4084b8, 0xd78a32, ink];
const sides = [-1, 1];
const { sin, cos, max, min, abs, PI } = Math;

function tint(rgb, k) {
  const ch = (s) => min(255, Math.round((rgb >> s & 255) * k));
  return ch(16) << 16 | ch(8) << 8 | ch(0);
}

// The joint list is in parent-first order. Reuse transforms and vertex
// buffers across frames, keeping static colour and index streams untouched.
function rig(Geometry, detailed) {
  const g = new Geometry(), joints = {};
  const nodes = [];
  function joint(name, parent, x = 0, y = 0, z = 0) {
    const node = {
      parent: joints[parent],
      start: g.positions.length,
      x,
      y,
      z,
      pitch: 0,
      yaw: 0,
      roll: 0,
      m: new Float32Array(12),
    };
    joints[name] = node;
    nodes.push(node);
    return node;
  }
  function box(x, y, z, w, h, d, c) {
    g.box(x, y - h / 2, z, w, h, d, c, 0.88);
    g.floor(x, y - h / 2, z, w, d, tint(c, 0.6));
  }
  // Chamfered corners on the more prominent shapes preserve the chunky
  // silhouette without making every form look like a stack of cubes.
  function bevel(x, y, z, w, h, d, c) {
    if (!detailed) return box(x, y, z, w, h, d, c);
    const l = x - w / 2, r = x + w / 2, a = z - d / 2, b = z + d / 2;
    const u = min(w, d) * 0.18;
    const ring = [[l + u, a], [r - u, a], [r, a + u], [r, b - u], [r - u, b], [l + u, b], [l, b - u], [l, a + u]];
    const lower = ring.map(([i, k]) => [i, y - h / 2, k]);
    const upper = ring.map(([i, k]) => [i, y + h / 2, k]);
    for (let i = 0; i < 8; i++) {
      const j = (i + 1) % 8, lit = tint(c, [0.81, 0.73, 0.76, 0.89, 1, 1.04, 0.96, 0.88][i]);
      g.quad(lower[i], lower[j], upper[j], upper[i], tint(lit, 0.84), lit);
    }
    for (let i = 1; i < 7; i += 2) {
      g.quad(lower[0], lower[i], lower[i + 1], lower[i + 2], tint(c, 0.6));
      g.quad(upper[0], upper[i], upper[i + 1], upper[i + 2], tint(c, 1.13));
    }
  }
  function patch(x, y, z, w, h, c, angle = 0) {
    const p = (
      i,
      j,
    ) => [x + w * i * cos(angle) - h * j * sin(angle), y + w * i * sin(angle) + h * j * cos(angle), z];
    g.quad(p(-.5, -.5), p(.5, -.5), p(.5, .5), p(-.5, .5), c);
  }
  function bind() {
    const source = new Float32Array(g.positions);
    g.positions = new Float32Array(source.length);
    nodes.forEach((node, i) => node.end = nodes[i + 1]?.start ?? source.length);
    return () => {
      for (const node of nodes) {
        const { x, y, z, yaw, m, parent, start, end } = node;
        let { pitch,roll }=node;
        const p = parent?.m ?? identity;
        if(node.barrelDrop!=null){
          // Transform the view's forward vector into the upper arm's frame.
          // The barrel runs along the lower arm's negative Y axis. The wrist
          // can therefore keep the sight level through a left or right bank.
          const rise=-sin(node.barrelDrop),ahead=cos(node.barrelDrop);
          const left=rise*sin(node.barrelBank),up=rise*cos(node.barrelBank);
          const x=p[0]*left+p[4]*up+p[8]*ahead,y=p[1]*left+p[5]*up+p[9]*ahead,z=p[2]*left+p[6]*up+p[10]*ahead;
          roll=Math.atan2(x,Math.hypot(y,z));
          pitch=Math.atan2(-z,-y);
        }
        const a = cos(yaw), b = sin(yaw), c = cos(pitch), d = sin(pitch);
        const e = cos(roll), f = sin(roll);
        for (let j = 0; j < 12; j += 4) {
          const u = p[j] * a - p[j + 2] * b, v = p[j] * b + p[j + 2] * a;
          const w = p[j + 1] * c + v * d;
          m[j] = u * e + w * f;
          m[j + 1] = w * e - u * f;
          m[j + 2] = v * c - p[j + 1] * d;
          if(node.fold!=null){
            m[j]*=node.fold;
            m[j+1]*=node.fold;
            m[j+2]*=node.fold;
          }else if(node===joints.lip){
            m[j]*=node.width;
            m[j+1]*=node.height;
          }
          m[j + 3] = p[j] * x + p[j + 1] * y + p[j + 2] * z + p[j + 3];
        }
        for (let i = start; i < end; i += 3) {
          const X = source[i], Y = source[i + 1], Z = source[i + 2];
          g.positions[i] = m[0] * X + m[1] * Y + m[2] * Z + m[3];
          g.positions[i + 1] = m[4] * X + m[5] * Y + m[6] * Z + m[7];
          g.positions[i + 2] = m[8] * X + m[9] * Y + m[10] * Z + m[11];
        }
      }
    };
  }
  return { g, joints, joint, box, bevel, patch, bind, detailed };
}
const identity = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0];

function face(r, tone, emotion, glasses, injury) {
  const { box, patch, detailed } = r;
  const joy = emotion === 'happy' || emotion === 'love';
  const alarm = emotion === 'afraid' || emotion === 'surprised';
  const sad = emotion === 'sad', mad = emotion === 'angry';
  const worried = sad || alarm || emotion === 'confused';
  for (const s of sides) {
    const x = s * .103;
    if (detailed) {
      box(.256 * s, -.032, -.008, .06, .106, .102, tone);
      patch(x * 1.22, -.086, .222, .068, .029, tint(tone, .81));
      if (glasses) {
        patch(x, -.015, .223, .174, .14, ink);
        patch(x, -.015, .224, .144, .114, 0x91b5c2);
        patch(0, -.008, .223, .04, .022, ink);
      }
      patch(
        x,
        .067 + (alarm ? .031 : emotion === 'confused' && s > 0 ? .032 : 0),
        .227,
        .103,
        .023,
        ink,
        s * (injury?-.49:mad ? .43 : worried ? -.34 : 0),
      );
    }
    if(injury==='bruise'&&s<0){
      patch(x,-.044,.226,.153,.099,0x885066,-.21);
      patch(x+.024,-.059,.227,.094,.063,0x624765,.12);
      patch(x-.056,-.106,.227,.05,.043,0x82445c);
      patch(x,-.014,.229,.093,.026,ink,.18);
    }else if(injury&&injury!=='bruise'){
      patch(x,-.014,.228,.094,.022,ink,-s*.32);
      patch(x-s*.026,-.019,.229,.037,.018,ink,s*.49);
    }else if (joy) {
      for (const d of sides) patch(x + d * .019, -.018, .228, .057, .025, ink, -d * .63);
    } else {
      if (alarm || mad) patch(x, -.013, .225, .105, alarm ? .112 : .077, white);
      patch(x, -.017, .228, .053, emotion === 'tired' ? .018 : alarm ? .084 : .073, ink);
      if (detailed && emotion !== 'tired') patch(x - .009, .002, .229, .017, .017, white);
    }
  }
  if (!detailed) return;
  box(0, -.066, .222, .049, .045, .044, tint(tone, .96));
  if(injury){
    patch(0,-.124,.226,.106,.049,ink,-.117);
    patch(.004,-.119,.229,.082,.017,white,-.117);
    return;
  }
  patch(0, -.129, .223, alarm ? .063 : .106, alarm ? .086 : joy ? .06 : .025, ink);
  if (joy) patch(0, -.118, .224, .082, .023, white);
  if (mad) patch(0, -.127, .225, .074, .012, white);
  if (sad) patch(-.119, -.084, .229, .022, .063, 0x77dafa);
  if (worried && !alarm) { for (const s of sides) patch(s * .05, -.14, .224, .03, .023, ink, -s * .58); }
}

function hairstyle(r, style, color, cap, officer, hero) {
  const { box, bevel, detailed } = r;
  bevel(0, .163, -.014, .544, .141, .48, color);
  box(0, .049, -.196, .428, .242, .112, tint(color, .9));
  for (const s of sides) box(s * .234, .059, -.01, .06, .125, .297, color);
  if (style === 0) {
    bevel(0, .223, 0, .562, .163, .496, cap);
    box(0, .158, .24, .419, .041, .201, officer ? ink : tint(cap, .8));
    box(0, .237, .249, .096, .088, .018, officer ? gold : white);
    if (!officer) box(0, .314, 0, .07, .027, .072, white);
    if (hero) {
      // Broken outline of dark curls spilling past the hat and nape.
      for (const s of sides) {
        bevel(.219 * s, .065, -.121, .145, .157, .206, 0x29213a);
        box(.263 * s, .043, .087, .061, .119, .092, 0x22192e);
        bevel(.234 * s, -.032, -.181, .162, .097, .133, 0x392946);
        box(.264 * s, -.015, -.217, .14, .044, .073, 0x392946);
        box(.282 * s, .211, .064, .012, .056, .077, gold);
      }
      for (let i = -2; i <= 2; i++) {
        const y = .024 + .021 * sin(4 * i);
        bevel(.101 * i, y, -.235, .134, .146, .12, i % 2 ? 0x241a31 : 0x322340);
        box(.093 * i, y - .09, -.213, .107, .089, .104, 0x21182e);
      }
      box(-.164, .116, .224, .119, .089, .079, color);
      box(-.213, .064, .22, .073, .085, .093, 0x31233c);
      box(.103, .129, .231, .165, .063, .061, 0x31233c);
      box(0, .193, -.25, .156, .039, .027, 0x9b2439);
      box(.054, .195, -.267, .033, .044, .013, gold);
    }
  } else if (style === 1) {
    for (let i = 0; i < 8; i++) {
      const a = i * PI * .25;
      box(.204 * sin(a), .185 + .032 * (i % 3), .17 * cos(a), .196, .19, .18, i % 2 ? color : tint(color, 1.13));
    }
    box(0, .267, 0, .342, .144, .31, color);
  } else if (style === 2) {
    bevel(-.052, .218, .062, .475, .125, .402, color);
    box(-.113, .125, .203, .204, .123, .078, tint(color, 1.12));
    box(.018, .16, .203, .07, .12, .068, color);
  } else if (style === 3) {
    bevel(0, .243, -.193, .231, .224, .218, color);
    box(0, .217, -.135, .245, .043, .195, cap);
    for (const s of sides) box(.243 * s, -.024, .108, .057, .237, .081, color);
  } else if (style === 4) {
    bevel(0, .241, 0, .536, .192, .471, cap);
    bevel(0, .152, 0, .581, .091, .509, tint(cap, .81));
    box(.116, .15, .257, .067, .065, .016, white);
  } else {
    box(0, .239, 0, .125, .232, .46, cap);
    if (detailed) { for (let i = -1; i <= 1; i++) box(0, .375, i * .148, .104, .07, .111, cap); }
  }
}

// Keep occupation separate from gameplay kind. The latter controls dialogue
// and collision, while a named character keeps their clothes between rooms.
const namedLooks = new Map(Object.entries({
  pizzeria: 'pizza', baker: 'chef', doctor: 'doctor', patient: 'patient', banker: 'bank',
  'kira-garage':'kira', 'tobi-garage':'tobi', 'tob-garage':'tobi', 'canal-driver':'mara',
  concierge: 'bank', dealer: 'night', guide: 'host', construction: 'site',
  'market-brass':'fox', 'market-fog':'relay', 'market-fox':'biker', 'market-mole':'patchwork', 'market-seal':'agent',
  rika: 'fox', jaro: 'fox', zora: 'fox', k7:'relay',
  toni: 'chess', rosa: 'patchwork', 'cell-liv': 'guard', 'cell-rosi': 'inmate', 'cell-kenan': 'inmate', 'cell-dario': 'inmate'
}));
// Match the three close-ups in render_kanalhof.py, including the older
// garage's 'tob-garage' ID. Shared jobs must not inherit the crew's outfits.
const kanalhof = {
  kira:{skin:0xd8945e, top:0x376b84, pants:0x191c35, cap:0x255264, boot:0xed3845},
  tobi:{skin:0x91503c, top:0x2c435f, pants:0x624148, boot:0xed3845},
  mara:{skin:0xb77253, top:0x22a87f, pants:0x255664, cap:0x1b946c, boot:white},
};
const uniforms = new Map();
for (const [look, roles] of Object.entries({
  guard: ['Leibwache'],
  pizza: ['Pizzabäckerin'],
  chef: ['Bäckerin', 'Koch', 'Köchin', 'Konditorin'],
  doctor: ['Ärztin', 'Arzt', 'Pfleger'],
  counter: ['Barista', 'Verkauf', 'Teeverkäuferin', 'Kaffeerösterin', 'Trödler', 'Buchhändlerin'],
  garden: ['Gärtnerin', 'Gärtner', 'Gemüsehändler', 'Floristin', 'Blumenhändler', 'Botanikerin', 'Imkerin'],
  site: ['Bauleiter', 'Bergmann', 'Gleisarbeiter', 'Lagerlogistik', 'Bodencrew', 'Bodenpersonal', 'Kranführerin', 'Schweisserin'],
  mechanic: ['Werkstatt', 'Mechanikerin', 'Automatentechnik', 'Flugtechnik', 'Hauswart', 'Hausmeister', 'Werkmeister', 'Bootsbauer'],
  uniform: ['Flugbegleiter', 'Zugbegleiter', 'Reiseauskunft', 'Flugleitung', 'Hafenmeisterin', 'Materialdienst', 'Pilotin', 'Postbotin', 'Matrose'],
  host: ['Büro', 'Empfang', 'Filmvorführung', 'Filmvorführerin', 'Rezeption', 'Bankschalter', 'Kuratorin', 'Archivar', 'Nachtportierin'],
  sport: ['Trainer', 'Trainerin', 'Sportcoach', 'Rennfahrer', 'Läuferin', 'Rettungsschwimmer'],
  courier: ['Kurier', 'Velokurier'],
  biker: ['Motorradkurier'],
})) for (const role of roles) uniforms.set(role, look);
const jackets = {
  agent: 0x171f37, undershirt: 0xe4e0d8,
  relay: 0x20506a,
  pizza: 0xd8433f, chef: 0xf6ead3, doctor: 0xf7f7ed, patient: 0x8ccdcc,
  bank: 0x2e4266, host: 0x514266, uniform: 0x25456b, counter: 0x41a89c,
  garden: 0xf5cf7d, night: 0x363047, fox: 0x243549, mechanic: 0x376b84, sport: 0x2ab6ac,
  biker: 0x345278, courier: 0xdf5965, chess: 0x354b66, patchwork: 0x934c66, inmate: 0x7798b2, guard: 0x303957
};
function wardrobe(actor) {
  if (actor.noJacket) return 'undershirt';
  if(actor.surgeon)return 'surgeon';
  if(actor.tycoon||actor.look==='host')return 'host';
  if (actor.special && actor.kind === 'police') return 'agent';
  if (actor.kind === 'player' && actor.komet) return 'komet';
  if (actor.helmet) return 'helmet';
  if (actor.kind === 'player') return outfitSet(actor.outfit?.set)?.look || '';
  if (actor.id === 'singer' && actor.role === 'Sängerin') return '';
  if (actor.kind === 'child' || actor.kind === 'police') return '';
  return namedLooks.get(actor.id) || uniforms.get(actor.role) || (actor.unhoused ? 'patchwork' :
    actor.kind === 'worker' && !actor.role ? 'site' : '');
}

// A slot stores a garment combination, never the source character's identity,
// body, facial features, equipment, or permissions. Identical sets stack once.
const streetTop = v => (v * 5 + Math.floor(v / 3)) % 6;
const streetPants = [0x424065, 0x684357, 0x3b697e, 0x59614b];
const styles = {
  pizza:'Pizzeria',chef:'Küche',bank:'Bank',host:'Empfang',uniform:'Hafen',counter:'Café',
  garden:'Garten',night:'Nacht',mechanic:'Werkstatt',sport:'Sport',biker:'Biker',courier:'Kurier',
  chess:'Schach',patchwork:'Patchwork',site:'Baustelle',guard:'Wache'
};
const sets = new Map();
function garmentId(look,v) {
  if (look) return look + ':' + (look === 'site' ? 4 : v % 5);
  return 'street:' + streetTop(v) + (v % 5) + (v % 4);
}
for (const look of ['', ...Object.keys(styles)]) {
  // The street palette repeats after lcm(9 jacket indices, 5 shoes, 4 trousers).
  for (let v=0; v<(look?5:180); v++) {
    const id=garmentId(look,v);
    // A uniform overlays the free basic top. It does not grant a shop jacket.
    const top=look?0:streetTop(v), shoe=look==='site'?4:v%5;
    sets.set(id,{id,look,top,shoes:shoe,accessory:look==='courier'?0:look?4:(v+3)%5,
      pants:look?0x303653:streetPants[v%4],color:look==='site'?0xf48437:jackets[look]??tops[top],
      name:styles[look]||OUTFIT_OPTIONS.top[top]});
  }
}
export const outfitSet = id => sets.get(id);
export function streetOutfit(actor) {
  const look=wardrobe(actor);
  const id=garmentId(look,Math.abs(Math.trunc(actor.variant||0)));
  return sets.get(id);
}

function details(r, look, width, shirt, variant) {
  const { bevel, box, patch, detailed } = r;
  const kitchen = look === 'pizza' || look === 'chef';
  if(look==='tobi'){
    patch(-.108,.319,.173,.119,.114,0x345371);
    patch(-.108,.349,.175,.077,.015,gold);
    for(const s of sides)patch(.062*s,.433,.175,.15,.017,gold,.45*s);
  } else if(look==='mara'){
    bevel(0,.474,0,width+.027,.089,.354,gold);
    for(const s of sides)box(.063*s,.392,.186,.017,.163,.022,white);
  } else if (kitchen || look === 'counter' || look === 'garden' || look === 'mechanic' || look === 'kira') {
    const apron = look === 'pizza' ? white : look === 'chef' ? 0x284b66 : look === 'counter' ? 0x704334 :
      look === 'garden' ? 0x337453 : 0x254264;
    bevel(0, .024, 0, width + .033, .192, .366, apron);
    box(0, .233, .181, .317, .269, .033, apron);
    for (const s of sides) {
      box(.127 * s, .402, .182, .051, .144, .04, apron);
      if (detailed) {
        box(.127 * s, .476, -.006, .05, .035, .38, apron);
        patch(.072 * s, .269, -.173, .046, .432, apron, -.343 * s);
        patch(.126 * s, .346, .206, .03, .03, gold);
      }
    }
    if (kitchen) {
      bevel(0, .467, .018, .343, .074, .365, look === 'pizza' ? 0x25826b : red);
      if (detailed) {
        patch(0, .221, .205, .145, .146, look === 'pizza' ? red : gold, PI / 4);
        patch(0, .22, .207, .084, .084, white, PI / 4);
      }
    } else {
      patch(0, .103, .202, .241, .118, tint(apron, 1.21));
      patch(-.059, .279, .204, .147, .06, white);
      if (detailed) {
        patch(-.068, .279, .206, .083, .021, shirt);
        box(.062, .158, .199, .041, .116, .027, look === 'garden' ? 0xfb7755 : gold);
      }
    }
  } else if (look === 'doctor' || look === 'bank' || look === 'host' || look === 'uniform') {
    const medicine = look === 'doctor', inner = medicine ? 0x178f94 : white;
    const accent = look === 'bank' ? (variant % 2 ? red : 0x58ccd6) : gold;
    bevel(0, -.039, 0, width + .026, medicine ? .241 : .132, .351, shirt);
    patch(0, .275, .174, .124, .391, inner);
    for (const s of sides) patch(.106 * s, .344, .182, .067, .269, tint(shirt, medicine ? .88 : 1.26), -.46 * s);
    if (medicine) {
      for (const s of sides) {
        patch(.108 * s, .385, .189, .022, .19, ink);
        patch(.074 * s, .295, .191, .021, .117, ink, -.871 * s);
      }
      patch(0, .225, .194, .025, .118, ink);
      bevel(0, .177, .204, .082, .082, .028, 0x598da4);
      patch(0, .177, .222, .047, .047, white);
    } else {
      patch(0, .29, .189, .05, .264, accent);
      patch(0, .418, .192, .068, .068, accent, PI / 4);
      if (look === 'uniform') for (const s of sides) box(.181 * s, .483, 0, .092, .024, .169, gold);
    }
    if (detailed) {
      patch(-.122, .205, .191, .109, .088, white);
      patch(-.144, .205, .194, .033, .046, inner === white ? accent : inner);
      patch(-.095, .205, .194, .041, .014, ink);
    }
  } else if (look === 'fox') {
    const orange = 0xff762e;
    bevel(0, .45, -.033, width + .06, .075, .338, orange);
    patch(0, .209, .176, .014, .429, white);
    // Contrasting diamond and triangular ear tips on the back of the jacket.
    patch(0, .267, -.178, .186, .186, orange, PI / 4);
    for (const s of sides) {
      patch(.087 * s, .354, -.179, .068, .106, orange, -.27 * s);
      if (detailed) patch(.048 * s, .262, -.181, .038, .022, ink, .24 * s);
    }
    patch(.107, .316, .177, .078, .078, orange, PI / 4);
  } else if (look === 'night') {
    bevel(0, .46, -.059, .524, .168, .381, 0x573c72);
    bevel(0, .478, .026, .459, .076, .379, 0xdd6292);
    for (const s of sides) {
      patch(s * .076, .348, .177, .046, .211, 0xe789b3, -.401 * s);
      patch(s * .076, .152, .178, .047, .213, 0x9f71c5, .401 * s);
    }
    patch(0, .262, .184, .092, .092, gold, PI / 4);
    if (detailed) patch(0, .262, .189, .046, .046, ink, PI / 4);
  } else if (look === 'chess' || look === 'patchwork') {
    // Toni wears his checker scarf, Rosa carries a hand-stitched satchel.
    const chess = look === 'chess', scarf = chess ? 0xffcc6c : 0x67c6c1;
    bevel(0, -.043, 0, width + .061, .192, .369, shirt);
    bevel(0, .462, 0, width + .054, .123, .414, scarf);
    box(.121, .284, .194, .134, .255, .032, scarf);
    bevel(.041, .162, -.251, .42, .356, .168, 0x764035);
    box(.041, .231, -.332, .38, .153, .043, 0xae674e);
    patch(0, .242, .187, .049, .548, 0x9d6349, -.703);
    if (detailed) {
      const pieces = [0xf1a058, 0x46bbb7, 0xe76676, 0x615098];
      for (let i = 0; i < 6; i++) {
        const x = (i % 2) * .062, y = Math.floor(i / 2) * .063;
        const color = chess ? (i + Math.floor(i / 2)) % 2 ? ink : white : pieces[i % 4];
        patch(.09 + x, .223 + y, .216, .059, .059, color);
        patch(.01 + x, .156 + y, -.357, .06, .06, color);
      }
    }
  } else if (look === 'sport' || look === 'inmate' || look === 'guard' || look === 'patient') {
    const sport = look === 'sport', robe = look === 'patient';
    for (const s of sides) {
      if (sport || robe) patch(.131 * s, .231, .176, .052, .463, white, robe ? .143 * s : 0);
      else box(.181 * s, .485, 0, .079, .037, .164, look === 'guard' ? gold : shirt);
    }
    if (sport) patch(0, .286, .178, .136, .103, 0xffe080);
    else if (!robe) {
      bevel(0, .065, 0, width + .031, .061, .36, look === 'guard' ? ink : 0x4d7191);
      patch(-.105, .302, .179, .115, .066, look === 'guard' ? gold : white);
    }
  }
}

const kometColors = {
  shell: 0x124947, dark: 0x132f37, plate: 0x26645b, metal: 0x9b704b,
  brass: 0xd6a36a, amber: 0xf7b94e, visor: 0x113a41, rim: 0x67c4ad,
};

const suits=[
  kometColors,
  {...kometColors,shell:0x307295,dark:0x202b47,plate:0xb1e9f2,brass:0x9daabd,amber:0xff813e,rim:0xedfbff},
  {...kometColors,shell:0x974c34,dark:0x402d37,plate:0xd2874c,metal:0x387875,amber:0x67eee2,rim:0xffca7c},
  {...kometColors,shell:0x222544,dark:0x14192c,plate:0x493d79,metal:0x8a74bb,brass:0x9e89da,amber:0xe688ff,rim:0x76dbfc},
  {...kometColors,shell:0x187778,dark:0x332c59,plate:0x58efbf,metal:0xb286db,brass:0xffb882,amber:0xf1ff88,rim:0xf7a6fa}
];
function kometHarness(r, load, kometColors) {
  const { box, bevel, patch, detailed } = r;
  const { dark, shell, plate, metal, brass, amber, rim } = kometColors;
  bevel(0, .215, .165, .4, .289, .096, dark);
  bevel(0, .259, .212, .205, .131, .039, plate);
  bevel(0, .055, 0, .507, .09, .392, metal);
  patch(0, .054, .199, .102, .059, brass);
  // The three bars on the chest repeat the landing-pad markings.
  for (const [x, y] of [[-.046, .251], [0, .272], [.046, .293]]) patch(x, y, .238, .034, .056, amber, -.31);
  for (const s of sides) {
    bevel(s * .177, .396, .135, .096, .209, .093, metal);
    bevel(s * .23, .084, -.037, .101, .123, .2, shell);
    box(s * .177, .425, .188, .058, .028, .016, amber);
  }
  bevel(0, .281, -.258, .404, .417, .217, dark);
  bevel(0, .335, -.35, .357, .229, .098, plate);
  patch(0, .379, -.404, .222, .024, rim);
  patch(0, .344, -.404, .166, .013, brass);
  for (const s of sides) {
    bevel(s * .151, .191, -.361, .085, .19, .072, metal);
    patch(s * .153, .165, -.401, .062, .029, amber);
  }
  if (load) {
    bevel(0, .183, -.454, .343, .271, .182, load === 'cat' ? 0xc38b45 : 0x864730);
    box(0, .138, -.549, .234, .053, .017, brass);
    if (load === 'cat') {
      bevel(0, .34, -.464, .217, .174, .15, 0xaa613c);
      for (const s of sides) {
        bevel(s * .078, .429, -.468, .071, .082, .062, 0x593c36);
        if (detailed) {
          patch(s * .064, .424, -.504, .034, .034, 0xe4a283);
          patch(s * .048, .353, -.543, .035, .035, 0xf8ce6b);
          patch(s * .048, .353, -.546, .013, .029, dark);
        }
      }
      bevel(0, .318, -.531, .077, .045, .032, 0xf2ca96);
    } else {
      patch(0, .209, -.551, .081, .114, white);
      patch(0, .211, -.552, .121, .041, white);
    }
  }
}

function kometHelmet(r, kometColors) {
  const { box, bevel, patch, detailed } = r;
  const { shell, dark, plate, brass, metal, amber, visor, rim } = kometColors;
  bevel(0, .006, -.081, .553, .437, .388, dark);
  bevel(0, .168, -.026, .536, .167, .469, shell);
  bevel(0, .243, -.044, .453, .053, .399, plate);
  bevel(0, .054, -.269, .423, .192, .078, shell);
  patch(0, .111, -.312, .264, .023, brass);
  patch(.075, .079, -.313, .107, .015, rim);
  bevel(0, -.131, .046, .479, .173, .393, shell);
  bevel(0, .022, .157, .525, .202, .249, metal);
  bevel(0, .021, .2, .495, .168, .182, visor);
  bevel(0, .117, .192, .489, .039, .2, brass);
  bevel(0, -.068, .176, .473, .03, .192, dark);
  patch(-.109, .02, .294, .154, .059, rim, .245);
  patch(-.128, .048, .296, .125, .022, 0xd0eee1, .245);
  patch(.142, -.026, .294, .069, .022, 0x459487, .245);
  // Single comms hardware cluster, offset from the smooth helmet rim.
  bevel(-.269, -.063, -.04, .071, .171, .161, brass);
  box(-.307, -.041, -.052, .023, .08, .096, dark);
  box(-.322, -.034, -.052, .009, .039, .035, amber);
  box(-.29, .055, -.092, .028, .104, .028, metal);
  if (detailed) {
    box(.215, .119, -.152, .126, .039, .147, brass);
    patch(.112, -.134, .246, .108, .018, rim);
    patch(-.013, -.152, .248, .142, .015, dark);
  }
}

function kometWings(r, kometColors) {
  const { g, joint, box, bevel, detailed } = r;
  const { shell, dark, plate, metal, brass, amber, rim } = kometColors;
  for (const s of sides) {
    joint('kometWing' + s, 'chest', s * .161, .392, -.313);
    bevel(0, -.064, .012, .158, .171, .169, metal);
    // Two-sided fabric vane. The offset trailing point makes the deployed
    // silhouette a pair of swept rescue glider panels rather than a cape.
    const near = [.075 * s, -.09, -.013], outer = [.102 * s, -.755, .016];
    const tip = [-.09 * s, -.792, .027], tail = [-.241 * s, -.306, .028];
    g.quad(near, outer, tip, tail, shell, plate);
    g.quad(tail, tip, outer, near, dark, shell);
    if (detailed) {
      const core = [-.042 * s, -.204, -.015], corner = [-.097 * s, -.474, .009];
      const accent = [-.102 * s, -.603, .014], edge = [-.176 * s, -.323, .014];
      g.quad(core, corner, accent, edge, rim, plate);
      g.quad(edge, accent, corner, core, plate, rim);
    }
    box(.085 * s, -.407, .008, .031, .63, .035, brass);
    bevel(.079 * s, -.674, .013, .053, .098, .054, amber);
  }
}

function human(r, kind, v, outfit, emotion, armed, look, kometLoad, kometColors, injury, raid, masked=false, losses=0, loot=false) {
  const { joint, box, bevel, patch, detailed } = r;
  const hero = kind === 'player', police = kind === 'police', worker = look === 'site';
  const child = kind === 'child', medic = kind === 'medic' && look !== 'doctor', komet = look === 'komet';
  const crew=kanalhof[look];
  const tone = crew?.skin ?? skin[hero ? 0 : v % 6], hairColor = crew?0x271a32:hero ? 0x20192e : hair[(v + Math.floor(v / 5)) % 6];
  const shirt = komet ? kometColors.shell : crew?.top ?? jackets[look] ?? (medic
    ? 0x1f9698
    : police
    ? 0x384d79
    : worker
    ? 0xf48437
    : tops[hero ? outfit.top % 6 : streetTop(v)]);
  const trim = police || worker ? gold : hero || medic ? white : tint(shirt, .68);
  const pants = crew?crew.pants:komet ? kometColors.dark : look === 'patient' ? 0xc7e9e3 : look === 'inmate' ? shirt :
    hero ? outfitSet(outfit.set)?.pants ?? 0x303653 : police || medic || look ? 0x303653 : streetPants[v % 4];
  const boot = crew?crew.boot:komet ? kometColors.plate : hero ? shoes[outfit.shoes % 5] : police || worker ? ink : shoes[v % 5];
  const extra = komet ? 4 : hero ? outfit.accessory : look === 'courier' || child ? 0 : police || look || medic ? 4 : (v + 3) % 5;
  const width = hero || police ? .46 : .409 + .023 * (v % 5);

  joint('hips', null, 0, .82, 0);
  bevel(0, .015, 0, width, .195, .312, pants);
  joint('chest', 'hips', 0, .045, 0);
  bevel(0, .234, 0, width + .018, .477, .335, shirt);
  bevel(0, .037, 0, width + .025, .068, .35, police ? ink : tint(shirt, .7));
  box(0, .497, 0, .204, .127, .194, komet ? kometColors.dark : tone);
  if(look==='relay'){
    // A mechanic's jacket with a visible pair of heart modules and a brass spine.
    bevel(0,.421,0,width+.064,.137,.39,0x14263e);
    bevel(0,.241,-.201,.269,.385,.147,0x1d253b);
    for(const s of sides){
      box(.094*s,.297,.177,.133,.125,.044,ink);
      patch(.094*s,.297,.201,.084,.074,s===1?0x6effed:0xff9457,.7854);
    }
    if(detailed){
      for(let i=0;i<4;i++)box(0,.127+i*.078,-.279,.11,.032,.027,gold);
      patch(0,.139,.175,.321,.024,0x79efde);
      patch(0,.083,.175,.2,.026,0x0e2139);
    }
  }
  if(police&&(raid||look==='agent')){
    bevel(0,.226,0,.498,.304,.383,0x242b43);
    for(const s of sides)box(.153*s,.382,0,.073,.178,.317,0x232c49);
    for(const s of [-1,0,1])box(s*.137,.129,.214,.105,.093,.062,0x384563);
    box(0,.268,.199,.261,.077,.033,0x101429);
    box(0,.274,.219,.205,.027,.009,look==='agent'?gold:0x8adcea);
    box(-.158,.377,-.199,.035,.217,.04,ink);
    box(-.158,.492,-.196,.03,.033,.03,red);
  }
  if (medic) {
    bevel(0, .177, 0, width + .031, .062, .357, 0xe8ee83);
    box(0, .263, -.176, .246, .081, .04, white);
    box(0, .263, -.18, .081, .246, .04, white);
    patch(.123, .347, .174, .108, .036, white);
    patch(.123, .347, .175, .036, .107, white);
  }
  if (komet) kometHarness(r, kometLoad, kometColors);
  else if (look && !worker) details(r, look, width, shirt, v);
  if (detailed && (!look || worker || look === 'courier')) {
    patch(0, .225, .17, .023, .384, trim);
    patch(-.106, .336, .17, .097, .075, police ? gold : white);
    patch(-.106, .331, .174, .054, .022, police ? ink : shirt);
    for (const s of sides) patch(.052 * s, .426, .173, .119, .059, trim, s * .62);
    if (worker) { for (const y of [.17, .265]) bevel(0, y, 0, width + .028, .045, .352, 0xeaffad); }
    if (police) {
      box(0, .041, .184, .102, .064, .034, gold);
      box(.23, .061, .042, .092, .161, .169, ink);
    }
  }
  if(police&&detailed){
    // Narrow seam on one jacket, two service stripes on the other.
    for(let i=0;i<1+(v%2);i++)patch(.123,.251-i*.037,.176,.094,.021,0xf6d58e,.11);
    if(!injury){
      box(.132,.347,.196,.088,.127,.066,ink);
      patch(.132,.357,.23,.063,.022,0x60efd9);
      box(.157,.427,.19,.013,.074,.013,ink);
    }
  }
  function stain(x,y,z,k){
    // Retain the original garment and follow the same skinned joint.
    patch(x,y,z,.134*k,.081*k,0x711327,.1);
    patch(x-.026*k,y-.028*k,z+.002,.067*k,.137*k,0x9e1933,-.16);
    patch(x+.031*k,y+.039*k,z+.003,.06*k,.044*k,0xba1a39,.08);
    if(!detailed)return;
    patch(x-.039*k,y-.104*k,z+.004,.029*k,.069*k,0x84152e);
    patch(x+.041*k,y-.067*k,z+.005,.023*k,.035*k,0xaa1735);
    patch(x-.063*k,y+.071*k,z+.006,.033*k,.029*k,0xbc1b3e);
  }
  if(injury&&injury!=='bruise'&&!injury.startsWith('leg')){
    const shoulder=injury.startsWith('shoulder');
    stain((injury.endsWith('-')?-.086:.09),shoulder?.363:.24,.19,shoulder?.92:1.041);
  }
  if (hero && !komet) bevel(0, .477, -.067, .448, .102, .322, tint(shirt, .78));
  if (hero && loot) {
    // The teal holdall is a single mission prop. It moves from table to
    // hand to shoulder, leaving the player's selected outfit untouched.
    const pine=0x1d5452,teal=0x328077;
    bevel(.035,.181,-.299,.606,.348,.274,pine);
    bevel(.035,.342,-.301,.586,.087,.257,teal);
    box(.036,.404,-.322,.447,.026,.084,gold);
    for(const side of [-1,1]){
      const x=.035+side*.176;
      box(x,.171,-.297,.049,.367,.292,ink);
      box(x,.22,-.454,.059,.041,.026,gold);
      box(.035+side*.298,.15,-.29,.056,.18,.207,teal);
    }
    patch(-.018,.26,.211,.585,.066,0x122738,-.8727);
    patch(.095,.368,.219,.084,.063,gold,-.8727);
    box(.033,.195,-.441,.159,.078,.031,white);
    for(const x of [-.044,0,.039])box(.033+x,.198,-.464,.015,.044,.024,ink);
  } else if (hero && masked) {
    // Match the dark pack on the bedroom floor and in the bank entry shot.
    // This mesh shares the chest bone, so the straps follow the run cycle.
    const navy=0x192339,flap=0x334970;
    bevel(0,.222,-.286,.504,.495,.308,navy);
    bevel(0,.437,-.292,.514,.102,.335,flap);
    bevel(0,.17,-.441,.376,.21,.063,flap);
    patch(0,.291,-.478,.351,.022,gold);
    patch(-.134,.263,-.483,.029,.058,gold);
    box(0,.504,-.301,.203,.044,.069,ink);
    for(const side of [-1,1]){
      box(.16*side,.494,-.056,.061,.059,.418,flap);
      box(.16*side,.311,.171,.061,.352,.044,navy);
      box(.16*side,.223,.201,.054,.046,.028,gold);
      box(.213*side,.096,-.021,.05,.057,.405,ink);
    }
  } else if (hero && (extra === 0 || extra >= 5)) {
    const [ocean, jade, trim] = extra === 5 ? [0x292539, 0x473756, 0xffc569] :
      extra === 6 ? [0x832d5b, 0xe65b76, 0xffdfad] : [0x10485a, 0x198081, 0xffbd43];
    bevel(0, .214, -.301, .545, .53, .321, ocean);
    bevel(0, .451, -.312, .564, .106, .341, jade);
    bevel(0, .407, -.313, .567, .033, .347, trim);
    for (const s of sides) {
      box(.163 * s, .301, .164, .061, .365, .044, ocean);
      box(.163 * s, .514, -.044, .069, .042, .391, jade);
      box(.163 * s, .204, .193, .07, .043, .033, trim);
      box(.271 * s, .187, -.303, .03, .353, .078, jade);
      box(.289 * s, .289, -.303, .015, .069, .095, trim);
      patch(.219 * s, .169, -.464, .021, .436, trim);
    }
    patch(0, -.037, -.465, .453, .019, trim);
    patch(0, .49, -.484, .425, .014, trim);
    if (extra === 5) {
      patch(0, .184, -.469, .358, .358, 0x17192d);
      for (let j = 0; j < 4; j++) for (let i = j % 2; i < 4; i += 2) {
        patch((i - 1.5) * .089, .184 + (j - 1.5) * .089, -.474, .089, .089, white);
      }
      patch(.044, .14, -.48, .065, .065, red, .7854);
    } else if (extra === 6) {
      const swatches = [0xffd188, 0x2bb8b4, 0xf98776, 0x714784, white];
      for (const x of [-1, 0, 1]) for (const y of [-1, 0, 1]) {
        patch(x * .12, .182 + y * .12, -.47, .116, .116, swatches[(x + 2 * y + 4) % 5]);
      }
      patch(0, .182, -.477, .122, .122, 0xf04b67, .7854);
      patch(0, .182, -.48, .07, .07, white, .7854);
    } else {
      // Slightly tilted cheese slice faces the chase camera.
      const point = [.1, .013, -.469];
      r.g.quad(point, point, [-.161, .269, -.469], [.124, .3, -.469], 0xff9a19, 0xffdc3e);
      patch(-.021, .293, -.474, .317, .059, 0xd9682c, .118);
      patch(-.021, .309, -.476, .314, .041, 0xffaa42, .118);
      for (const [x, y] of [[-.064, .228], [.052, .191], [.067, .106]]) {
        patch(x, y, -.477, .067, .049, 0xbc2530);
        patch(x, y, -.479, .048, .068, 0xe23828);
      }
      patch(-.02, .138, -.475, .022, .073, gold);
      patch(.097, .017, -.471, .023, .051, gold);
    }
  } else if (extra === 0) {
    const bag = 0x1b7d95;
    bevel(0, .25, -.265, .447, .428, .227, bag);
    box(0, .38, -.377, .366, .137, .032, tint(bag, 1.21));
    box(0, .281, -.396, .079, .079, .022, gold);
    if (detailed) {
      for (const s of sides) {
        box(s * .145, .305, .173, .045, .335, .029, ink);
        box(s * .145, .479, -.023, .055, .037, .394, ink);
        box(s * .145, .193, .194, .057, .055, .027, gold);
      }
      // Double courier chevron on the back.
      for (const x of [-.076, .017]) {
        for (const s of sides) {
          patch(x, .156 + s * .028, -.385, .107, .046, white, s * .652);
        }
      }
    }
  }
  if (extra === 3) {
    bevel(0, .472, 0, .429, .114, .407, gold);
    box(.085, .346, .201, .123, .226, .056, gold);
  }
  const headStart=r.g.positions.length;
  joint('head', 'chest', 0, .715, .016);
  if (!komet) {
    bevel(0, 0, 0, .507, .447, .44, tone);
    face(r, tone, masked?'angry':emotion, !masked&&(extra === 2||look==='agent'),injury);
  }
  const uniform = look === 'uniform' || look === 'guard';
  const cook = look === 'chef' || look === 'pizza';
  const smart = look === 'bank' || look === 'doctor' || look === 'host' || look === 'patient' || cook;
  const beanie = look === 'chess' || look === 'patchwork' || look === 'night' || look === 'fox';
  const cap = crew?.cap ? crew.cap : worker ? gold : hero && outfit.hair === 0 && outfit.top === 5 ? red :
    look === 'fox' ? 0xff762e : look === 'night' ? 0x573c72 : look === 'garden' ? 0xd99836 : shirt;
  const cut = crew ? (crew.cap ? 0 : 2) : hero ? outfit.hair : police || worker || uniform || look === 'mechanic' || look === 'courier' ? 0 :
    beanie ? 4 : smart || look === 'garden' || look === 'sport' ? 2 + v % 2 : v % 6;
  if(look==='surgeon'){
    const cap=v%2?0x1a899a:0x325c9b;
    bevel(0,.202,-.023,.568,.132,.502,cap);
    box(0,.145,.01,.549,.048,.477,tint(cap,1.22));
    bevel(0,-.113,.235,.441,.204,.074,0x9bd7da);
    for(const s of sides)box(.224*s,-.094,.146,.035,.041,.226,white);
    if(detailed){
      patch(0,-.036,.274,.381,.029,white);
      patch(0,-.098,.274,.321,.024,0x78baca);
      patch(0,-.15,.274,.292,.022,0x78baca);
    }
  }else if(look==='relay'){
    // One human eye, one stabilised lens. Keep the mouth readable at dialogue distance.
    bevel(0,.171,-.02,.552,.146,.484,0x141d35);
    box(-.149,.138,.201,.162,.121,.095,0x141d35);
    bevel(.168,.039,.044,.208,.32,.407,0x466682);
    bevel(.123,.018,.222,.216,.15,.103,0x102237);
    patch(.123,.017,.275,.152,.064,0x60fbe8);
    patch(.092,.02,.276,.026,.073,white);
    bevel(.277,.001,.001,.087,.186,.182,gold);
    box(.269,.205,-.058,.032,.247,.034,ink);
    box(.269,.345,-.058,.042,.055,.049,0x60fbe8);
    if(detailed){
      patch(.135,.122,.25,.137,.018,gold);
      for(let i=0;i<3;i++)patch(.111+i*.037,-.089,.249,.017,.044,ink,-.2);
      box(.316,.005,.001,.021,.092,.109,ink);
      box(.328,.005,.001,.012,.036,.073,0x60fbe8);
    }
  }
  else if (komet) kometHelmet(r, kometColors);
  else if (look === 'biker' || look === 'helmet') {
    const shell = hero ? tint(shirt, .7) : 0xffb639;
    bevel(0, .16, -.024, .617, .244, .576, shell);
    bevel(0, .009, -.166, .606, .403, .314, shell);
    bevel(0, .035, .191, .57, .194, .16, 0x19273f);
    bevel(0, -.137, .171, .574, .13, .249, shell);
    for (const side of sides) {
      bevel(.258 * side, -.047, .012, .105, .302, .365, shell);
      box(.31 * side, .024, .11, .031, .078, .078, ink);
    }
    if (detailed) {
      patch(-.094, .076, .274, .221, .033, 0x89cbd4);
      patch(.077, .076, .274, .058, .033, white);
      patch(0, -.133, .298, .201, .048, ink);
      box(0, .287, -.02, .094, .013, .442, white);
      patch(0, .095, -.328, .247, .048, white);
    }
  } else if(masked) {
    // The neck panel comes up separately in the bank. Outside, the whole
    // knit rolls over the brow while revealing the player's own haircut.
    const knit=0x172337,trim=0x30415c;
    joint('underHood','head');
    hairstyle(r,cut,hairColor,cap,false,hero);
    joint('hood','head');
    bevel(0,.035,-.076,.539,.488,.352,knit);
    bevel(0,.177,.006,.563,.186,.501,knit);
    bevel(0,.275,0,.432,.056,.4,trim);
    for(const s of sides){
      bevel(s*.236,-.014,.117,.094,.22,.246,knit);
      box(s*.271,.021,-.021,.049,.25,.192,knit);
      patch(s*.105,.088,.261,.176,.036,0x0c1120,s*.18);
    }
    box(0,.105,-.249,.37,.026,.023,trim);
    box(-.142,.128,-.26,.075,.055,.019,red);
    joint('mask','hood');
    bevel(0,-.162,.032,.545,.213,.473,knit);
    bevel(0,-.081,.21,.415,.067,.124,0x0e182b);
    bevel(0,-.073,.244,.132,.093,.105,trim);
    bevel(0,-.241,.019,.501,.119,.432,0x10192c);
    for (const s of sides) {
      patch(.131*s,-.146,.271,.154,.02,trim,.24*s);
      patch(.118*s,-.186,.271,.148,.015,trim,.24*s);
    }
    patch(-.184,-.2,.272,.065,.033,red);
  } else hairstyle(r, cut, hairColor, cap, police || uniform, hero);
  if(police&&(raid||look==='agent')){
    for(const s of sides){
      bevel(.281*s,.015,-.03,.075,.174,.136,0x1b1d32);
      box(.132*s,.049,.252,.108,.037,.023,ink);
      box(.084*s,.026,.257,.073,.037,.025,ink);
    }
    box(-.245,-.061,.098,.035,.042,.244,0x22263a);
    box(-.21,-.093,.238,.073,.047,.062,ink);
  }
  if (cook) {
    bevel(0, .203, 0, .586, .143, .532, white);
    bevel(0, .151, .008, .594, .043, .539, look === 'pizza' ? red : 0x5891a3);
    for (const s of [-1, 0, 1]) bevel(.17 * s, s ? .333 : .37, .01, .255, .204, .492, s ? 0xf5ecd9 : white);
  } else if (look === 'night') {
    bevel(0, .117, -.182, .64, .428, .356, cap);
    for (const s of sides) box(s * .283, .023, .009, .067, .419, .359, cap);
    if (detailed) box(-.269, -.119, .168, .052, .08, .038, gold);
  } else if (look === 'garden') {
    bevel(0, .17, 0, .743, .061, .696, 0xf4c86e);
    bevel(0, .246, 0, .534, .132, .482, cap);
    bevel(0, .231, 0, .54, .059, .49, 0x467957);
  } else if (look === 'sport') bevel(0, .126, .004, .552, .079, .486, white);
  else if (look === 'mara') bevel(0,-.117,-.217,.424,.317,.17,hairColor);
  else if (look === 'patchwork') bevel(.035, .374, -.037, .132, .106, .134, 0x67c6c1);
  if (extra === 1 && look !== 'helmet' && !masked) {
    for (const s of sides) {
      box(s * .296, .128, 0, .033, .311, .073, ink);
      box(s * .293, -.016, 0, .078, .179, .152, ink);
      box(s * .339, -.016, 0, .024, .111, .097, gold);
    }
    box(0, .288, 0, .623, .044, .078, ink);
  }
  if(!child&&!hero&&!medic&&(losses&48)){
    // Trim a single corner of this actor's own cap, hair and face as one
    // silhouette. Only runs on an injury change, never inside the pose loop.
    const side=losses&16?-1:1,p=r.g.positions;
    for(let i=headStart;i<p.length;i+=3){
      const edge=side*p[i]+p[i+1]-.146;
      if(edge<=0)continue;
      p[i]-=side*.45*edge;
      p[i+1]-=.62*edge;
    }
    for(let i=0;i<4;i++){
      const x=side*(.217-i*.079),y=-.068+i*.084;
      box(x,y,-.013,.093,.087,.373,i%2?0x7c1129:0xa4122c);
      if(detailed)box(x,y+.023,.142,.066,.079,.079,i%2?0xeb4646:0xbd1b2f);
    }
    patch(side*.179,-.115,.224,.044,.124,0x9d1731,side*.09);
  }
  if(detailed && !masked && !komet && !injury && look!=='helmet' && look!=='biker' && look!=='surgeon'){
    // Keep the upper edge against the resting mouth as the jaw opens.
    joint('lip','head',0,-.129,.227);
    patch(0,0,0,.091,.052,ink);
    patch(0,-.014,.001,.055,.012,look==='relay'?0x57f3e9:0xd56365);
  }
  for (const s of sides) {
    joint('thigh' + s, 'hips', s * .115, 0, 0);
    bevel(0, -.178, 0, .195, .375, .228, pants);
    if(injury===(s<0?'leg-':'leg+')){
      stain(0,-.144,.122,.86);
      if(hero){
        box(0,-.23,0,.201,.102,.234,0xdab494);
        box(0,-.237,-.119,.088,.047,.009,0x8d3041);
      }
    }
    joint('shin' + s, 'thigh' + s, 0, -.36, 0);
    if(!child&&!hero&&!medic&&((losses&(s<0?1:2))||injury===(s<0?'boot-':'boot+'))){
      box(0,-.012,.006,.188,.071,.201,0x86142b);
      box(.044*s,-.047,.048,.074,.053,.072,0xc12337);
      box(-.038*s,-.034,-.042,.084,.043,.08,0xb01b38);
      joint('foot' + s, 'shin' + s, 0, -.345, 0);
    }else{
      box(0, -.168, 0, .174, .355, .199, child ? white : pants);
      if (detailed) box(0, -.282, 0, .187, .065, .215, child ? shirt : tint(pants, 1.24));
      joint('foot' + s, 'shin' + s, 0, -.345, 0);
      bevel(0, -.037, .044, .208, .107, .337, boot);
      box(0, -.093, .045, .207, .044, .33, boot === white ? ink : white);
      if (detailed) {
        box(0, .018, .102, .146, .025, .045, boot === white ? red : white);
        box(s * .103, -.034, .012, .013, .044, .147, boot === white ? red : white);
      }
    }
    joint('arm' + s, 'chest', s * (width / 2 + .068), .38, 0);
    bevel(0, -.091, 0, .166, .303, .209, shirt);
    if(hero&&s>0&&injury==='shoulder+'){
      box(0,-.113,0,.19,.105,.22,0xe3c49a);
      box(.098,-.119,0,.009,.056,.085,0x953541);
    }
    box(0, -.221, 0, .174, .052, .216, hero ? tint(shirt, .68) : trim);
    if (komet) {
      bevel(0, .009, 0, .218, .142, .242, kometColors.plate);
      box(.103 * s, .013, 0, .023, .077, .154, kometColors.brass);
    } else if (hero) {
      box(.082 * s, -.062, 0, .022, .252, .067, white);
      box(.053 * s, .06, 0, .082, .023, .067, white);
    }
    joint('elbow' + s, 'arm' + s, 0, -.246, 0);
    if(!child&&!hero&&!medic&&((losses&(s<0?4:8))||injury===(s<0?'arm-':'arm+'))){
      box(0,-.025,0,.145,.072,.164,0x961937);
      box(.034*s,-.049,.041,.072,.063,.066,0xc42742);
      patch(-.036,-.026,.084,.056,.044,0x791831);
      continue;
    }
    const prosthetic=look==='relay'&&s===1;
    box(0, -.087, 0, .143, .214, .161, prosthetic?0x5c8094:komet ? kometColors.plate : worker ? tint(shirt, .85) : tone);
    if(prosthetic)box(0,-.154,0,.16,.036,.18,0x61f8dd);
    const hand = prosthetic?ink:komet ? kometColors.dark : medic ? 0x54b4d8 : worker ? ink : tone;
    if(s===1)r.handTint=hand;
    bevel(0, -.238, .009, .154, .145, .162, hand);
    if (detailed) box(-s * .063, -.224, .078, .051, .082, .062, hand);
    if (armed && s === 1 && !child) {
      if(armed==='compact'||armed==='sniper'||armed==='mg') {
        box(0,-.34,.141,.11,.58,.118,armed==='compact'?0x984c3e:0x405766);
        box(0,-.62,.148,.058,armed==='sniper'?.69:armed==='mg'?.53:.28,.058,ink);
        if(armed==='mg'){
          box(0,-.455,.143,.155,.29,.169,0x303b51);
          box(-.125,-.43,.046,.176,.19,.243,0x435d56);
          for(let j=0;j<5;j++)box(-.076-j*.028,-.443,.14-.002*j*j,.021,.098,.025,0xffc768);
          box(0,-.891,.15,.092,.157,.091,0x344049);
        }
        if(armed==='sniper')box(0,-.374,.258,.085,.313,.095,ink);
      }
      box(0, -.246, .076, .061, .076, .174, ink);
      box(0, -.327, .147, .079, .263, .08, 0x413d54);
      box(0, -.368, .19, .067, .171, .019, 0x888697);
      if (detailed) {
        box(0, -.459, .147, .05, .007, .05, ink);
        box(0, -.408, .205, .024, .032, .023, 0xf3a47d);
        box(0, -.251, .198, .074, .048, .017, ink);
        for (const i of sides) box(i * .039, -.259, .152, .009, .044, .047, 0x777185);
      }
    }
    if (komet && s === 1) {
      bevel(-.067, -.17, .045, .135, .186, .213, kometColors.metal);
      box(-.096, -.254, .119, .105, .057, .119, kometColors.dark);
      joint('kometTether', 'elbow1', -.096, -.265, .175);
      bevel(0, 0, 0, .064, .072, .031, kometColors.amber);
    }
  }
  if(armed&&kind==='player')joint('muzzle','elbow1',0,
    armed==='sniper'||armed==='mg'?-.976:armed==='compact'?-.772:-.468,.15);
  if (komet) kometWings(r, kometColors);
}

const heldProps = new Set(['phone', 'read', 'sweep', 'cook', 'repair', 'dig', 'lift',
  'collect', 'handover', 'survey', 'pry', 'wind', 'sip', 'violin', 'guitar',
  'fishing', 'chalk', 'juggle', 'hoop', 'camera', 'paint', 'tinker', 'plant', 'box', 'drum', 'serve', 'deliver']);

export const GESTURE_DURATION = Object.freeze({
  collect: .85, handover: 1.1, survey: 2.35, resuscitate: 2.5, cuff: 1.05, pry: 1.45,
  wind: 1.6, nod: .82, sip: 1.8, dance: 3.9, violin: 4.15, guitar: 4.15, skate: 1.4,
  sweep: 2.65, fishing: 3, salute: 1.3, stretch: 2.35, chalk: 2.4, clap: 1.6,
  cheer: 1.55, shake: 1.2, wave: 1.7, juggle: 3, hoop: 3, camera: 1.65, paint: 2.65,
  tinker: 2.4, read: 3.1, plant: 2.45, box: 1.95, drum: 3.9, serve: 1.65,
  cook: 2.4, deliver: 1.65, repair: 2.2, shove: .55, punch: .32, kick: .72, cry: 2.1,
  freeThrow:.7, jabLeft:.43, crossRight:.47,
});
const canisters = { pulse: 0x42c8dd, flare: 0xe2b34f, grenade: 0x718953 };

// Each item belongs to the same skinned mesh as its wearer. Moving a hand
// moves the item too, with no extra draw calls, entities or world-space lag.
function heldItem(r, prop) {
  const { joint, box, bevel, detailed } = r;
  if (Object.hasOwn(canisters, prop)) {
    const color = canisters[prop], long = prop === 'flare', tech = prop === 'pulse';
    joint('gear', 'elbow1', 0, -.293, .092).pitch = 1.46;
    bevel(0, .015, 0, .148, long ? .27 : .193, .151, color);
    bevel(0, long ? .151 : .111, 0, .131, .054, .132, ink);
    box(0, long ? .107 : .068, 0, .154, .033, .157, tech ? 0xbcfaff : white);
    if (tech) {
      bevel(0, -.067, 0, .164, .037, .163, 0x57468e);
      box(0, .143, 0, .073, .032, .073, 0xaffffc);
    }
  } else if (['water','meal','kit'].includes(prop)) {
    joint('provision', 'elbow1', 0, -.292, .088).pitch = 1.26;
    if (prop === 'water') {
      bevel(0,.048,0,.13,.239,.128,0x2383c2);
      bevel(0,.18,0,.082,.033,.083,0x8ed7e7);
      box(0,.206,0,.064,.029,.064,0x336ec0);
      box(0,.062,0,.134,.079,.132,0xf9edcf);
      box(0,.065,.069,.055,.028,.007,0x339ddd);
    } else if (prop === 'meal') {
      bevel(0,.008,0,.178,.041,.152,0xb67c43);
      bevel(0,.037,0,.186,.016,.157,0x469c55);
      bevel(0,.054,0,.167,.018,.149,0xbc4e3b);
      bevel(0,.08,0,.183,.041,.155,0xe9b262);
      for (const x of [-.054,-.009,.037]) box(x,.103,.018,.013,.005,.009,0xfff0c6);
    } else {
      bevel(0,.061,0,.178,.155,.094,0xc74752);
      bevel(0,.148,0,.077,.027,.037,0x602e45);
      box(0,.062,.05,.029,.081,.008,0xfff2d4);
      box(0,.062,.05,.09,.028,.008,0xfff2d4);
    }
  } else if (prop === 'lift') {
    for (const side of sides) {
      joint('weight' + side, 'elbow' + side, 0, -.277, .012);
      box(0, 0, 0, .361, .044, .044, 0xa9bbca);
      for (const end of sides) {
        bevel(end * .138, 0, 0, .083, .175, .175, ink);
        box(end * .183, 0, 0, .014, .068, .068, gold);
      }
    }
  } else if (prop === 'stretcher' || prop === 'sling') {
    // The actor's root is at mattress height. Keep the rescue trolley level
    // while the patient breathes and shifts their arms on the articulated bed.
    joint('stretcher', null);
    bevel(0, -.069, -.074, .886, .131, 2.104, white);
    bevel(0, -.148, -.074, .932, .039, 2.144, 0xed9944);
    bevel(0, .066, -.745, .726, .162, .568, 0xb8dfe1);
    const sling = prop === 'sling';
    for (const s of sides) {
      box(s * .461, -.079, -.074, .056, .074, 2.334, 0x758694);
      if (sling) box(s * .448, .054, -.074, .082, .199, 2.07, 0xeb692f);
      box(s * .449, .159, 0, .043, .043, .823, 0xeab447);
      for (const end of sides) {
        box(s * .449, .048, end * .388, .04, .225, .04, 0x8895a4);
        if (sling) continue;
        box(s * .329, -.406, end * .717, .056, .54, .058, 0xeab447);
        bevel(s * .326, -.738, end * .717, .091, .152, .153, ink);
      }
    }
    // Four straps meet the hoist line above the medic's harness. The basket
    // travels beside the medic at the same heading, 0.63 m to their right.
    if (sling) {
      box(-.63, .91, 0, .116, .17, .095, 0xeab447);
      for (const side of sides) for (const end of sides) {
        const x = side * .448, z = end * .76, dx = -.63 - x;
        const length = Math.hypot(dx, .8, z);
        const strap = joint('sling' + side + ':' + end, 'stretcher', x, .11, z);
        strap.pitch = Math.atan2(Math.hypot(dx, z), .8);
        strap.yaw = Math.atan2(dx, -z);
        box(0, length / 2, 0, .042, length, .042, ink);
      }
    }
  } else if (prop === 'phone') {
    joint('handset', 'elbow1', -.047, -.286, -.035).pitch = 2.59;
    bevel(0, .053, 0, .153, .274, .034, ink);
    box(0, .053, -.019, .139, .25, .008, 0x156577);
    box(0, .167, -.024, .057, .011, .004, ink);
    box(0, -.056, -.024, .045, .006, .004, white);
    box(-.043, .147, .021, .043, .053, .012, 0x534c6f);
    if (detailed) {
      // A two-lens camera, case stripe and a small enamel lightning badge.
      box(0,.053,.019,.14,.25,.006,0x243852);
      box(.058,.055,.023,.007,.236,.004,0x58d8cf);
      box(-.044,.146,.025,.048,.065,.008,0x10182c);
      box(-.012,.16,.024,.011,.011,.006,white);
      box(.012,.083,.024,.014,.022,.004,white);
      box(.001,.068,.024,.031,.009,.004,0x78f3d0);
      box(-.007,.053,.024,.012,.021,.004,0x78f3d0);
      const colours = [white, 0x47f7bf, red, gold, 0x70e0fb, 0xe79be3];
      for (let i = 0; i < 6; i++) box((i % 3 - 1) * .041, .091 - .051 * (i > 2), -.025, .031, .033, .005, colours[i]);
      box(-.044, .161, .032, .022, .017, .006, 0x92d8d2);
      box(-.044, .133, .032, .022, .017, .006, 0x5897bc);
      if(r.handTint){
        // The fingers belong to this wrist, not to a second floating mesh.
        box(.081,-.017,0,.035,.097,.064,r.handTint);
        for(let i=0;i<3;i++)
          box(.062-i*.002,.017-i*.032,.034,.052+i*.004,.029,.022,tint(r.handTint,1.09));
      }
    }
  } else if (prop === 'read') {
    joint('book', 'chest', 0, .321, .396).pitch = .6;
    for (const s of sides) {
      box(s * .119, 0, 0, .242, .263, .04, 0x84394a);
      box(s * .12, 0, -.026, .219, .233, .032, white);
      if (detailed) for (let j = 0; j < 4; j++) box(s * .12, .076 - j * .039, -.044, .18 - .023 * (j === 3), .009, .004, 0xc49778);
    }
    box(0, 0, 0, .025, .268, .056, gold);
  } else if (prop === 'sweep') {
    joint('broom', 'chest', .137, .205, .364);
    box(0, -.236, 0, .039, 1.424, .039, 0xab6645);
    box(0, -.944, 0, .414, .074, .129, 0x268485);
    box(0, -1.022, 0, .419, .094, .113, gold);
    if (detailed) for (let j = -3; j <= 3; j++) box(j * .049, -1.025, .056, .013, .095, .012, 0xb4703c);
  } else if (prop === 'cook') {
    joint('bowl', 'chest', -.045, .178, .394);
    bevel(0, -.027, 0, .281, .148, .277, 0x2388a6);
    bevel(0, .039, 0, .355, .074, .329, white);
    bevel(0, .073, 0, .307, .022, .282, 0xf0b568);
    joint('spoon', 'elbow1', -.019, -.234, 0).pitch = 2;
    box(0, -.069, 0, .031, .328, .031, 0xae6834);
  } else if (prop === 'dig') {
    joint('spoon','elbow1',0,-.235,.008);
    bevel(0,-.054,0,.047,.354,.045,0xf9da8c);
    bevel(0,-.266,0,.135,.162,.055,0xc9edf1);
    box(0,-.28,.029,.094,.104,.013,0x65909e);
  } else if (prop === 'repair') {
    joint('wrench', 'elbow1', 0, -.239, 0);
    box(0, -.076, .026, .059, .306, .047, 0xabaabb);
    box(0, -.214, .026, .124, .048, .049, 0xbfc8d7);
    for (const s of sides) box(.047 * s, -.244, .026, .032, .071, .048, 0xbfc8d7);
  }
  else dailyItem(r, prop);
}

function dailyItem({ joint, box, bevel }, prop) {
  const hand = (name = 'gestureGear', side = 1) => joint(name, 'elbow' + side, 0, -.285, .029);
  switch (prop) {
    case 'collect': case 'handover': case 'deliver': case 'box':
      joint('parcel', prop === 'handover' ? 'elbow1' : 'chest', 0,
        prop === 'handover' ? -.32 : .13, prop === 'handover' ? .04 : .391);
      bevel(0, 0, 0, prop === 'box' ? .54 : .38, .228, .291, 0xb67949);
      box(0, .117, 0, .087, .012, .294, gold);
      box(-.066, .122, .059, .081, .007, .072, white);
      break;
    case 'survey': case 'camera':
      hand();
      bevel(0, .07, .015, .235, .142, .075, prop === 'survey' ? 0x557a8e : ink);
      bevel(0, .063, .077, .115, .112, .085, 0x34465f);
      box(0, .065, .126, .071, .063, .012, 0x86dbda);
      box(.068, .149, .001, .069, .023, .039, gold);
      break;
    case 'pry': case 'wind': case 'tinker': case 'chalk': case 'paint': {
      const long = prop === 'pry';
      hand();
      bevel(0, .11, 0, .043, long ? .59 : .24, .044, prop === 'chalk' ? white : 0x94796b);
      if (prop !== 'chalk') box(0, .247 + (long ? .179 : 0), 0, prop === 'paint' ? .116 : .078, .038, .055, prop === 'paint' ? 0x73caaa : 0xd4d5de);
      break;
    }
    case 'sip':
      hand();
      bevel(0, .046, .019, .12, .175, .116, 0x59b4b2);
      box(0, .14, .018, .109, .025, .109, white);
      break;
    case 'violin': case 'guitar': {
      const violin = prop === 'violin';
      joint('instrument', 'chest', violin ? -.178 : -.026, violin ? .413 : .234, .336).roll = violin ? -1 : .84;
      bevel(0, -.142, 0, violin ? .224 : .338, violin ? .36 : .453, .106, 0xa84c31);
      bevel(0, -.018, -.017, violin ? .20 : .328, .295, .084, 0xeaa252);
      box(0, .245, -.004, .051, violin ? .353 : .561, .057, 0x75452c);
      box(0, -.015, .059, .063, .39, .009, ink);
      for (const s of sides) box(s * .011, .021, .067, .006, .436, .006, white);
      if (violin) {
        hand('bow');
        box(0, .188, 0, .026, .51, .028, 0xc88a56);
        box(.026, .201, 0, .008, .473, .009, white);
      }
      break;
    }
    case 'fishing':
      hand();
      box(0, .363, .012, .031, .918, .036, 0x947355);
      bevel(0, .059, .066, .097, .103, .086, 0x6da7ae);
      box(0, .764, .018, .022, .182, .024, gold);
      box(0, .857, .251, .008, .008, .465, white);
      break;
    case 'juggle':
      for (let ball = 0; ball < 3; ball++) {
        joint('ball' + ball, 'chest');
        bevel(0, 0, 0, .13, .135, .133, [gold, red, 0x65dfc9][ball]);
      }
      break;
    case 'hoop':
      joint('hoop', 'hips');
      for (let n = 0; n < 10; n++) {
        const angle = n * PI / 5;
        joint('hoop' + n, 'hoop', .48 * cos(angle), .115, .48 * sin(angle)).yaw = -angle;
        box(0, 0, 0, .066, .047, .31, n % 2 ? gold : red);
      }
      break;
    case 'plant':
      joint('pot', 'chest', -.12, .11, .391);
      bevel(0, 0, 0, .235, .174, .212, 0xbb643a);
      box(0, .091, 0, .209, .02, .187, 0x633b35);
      box(0, .183, 0, .03, .197, .03, 0xa5d25d);
      bevel(.05, .243, 0, .124, .061, .08, 0x559558);
      bevel(-.041, .186, 0, .105, .05, .085, 0x81ba5d);
      break;
    case 'serve':
      hand();
      bevel(0, .017, .017, .414, .048, .284, gold);
      bevel(.106, .101, .022, .086, .132, .088, white);
      bevel(-.071, .074, .002, .178, .078, .16, 0xc97a34);
      break;
    case 'drum':
      joint('drum', 'chest', 0, .137, .394);
      bevel(0, 0, 0, .39, .234, .296, 0x943648);
      bevel(0, .142, 0, .43, .06, .316, white);
      for (const s of sides) {
        hand('stick' + s, s);
        box(0, .08, .078, .024, .31, .023, 0xb68252);
      }
      break;
  }
}

// This progression uses simulation seconds, independent of animation LOD
// or the phase offset used to desynchronise pedestrian footsteps.
function dailyPose(b, pose, t, elapsed, actor) {
  const { hips, chest, head } = b;
  const phase = Number.isFinite(actor.gestureAt) ? elapsed : t;
  const duration = actor.gestureDuration || GESTURE_DURATION[pose];
  const progress = Number.isFinite(actor.gestureAt) ? min(1, elapsed / duration) : (phase / duration % 1 + 1) % 1;
  const arc = sin(PI * progress), step = sin(phase * 5.2), rush = sin(phase * 12.4);
  const arm = (s, pitch, elbow, roll = s * .18, yaw = 0) => {
    const upper = b['arm' + s], lower = b['elbow' + s];
    upper.pitch = pitch; upper.roll = roll; upper.yaw = yaw;
    lower.pitch = elbow; lower.roll = 0;
  };
  const legs = (left, right, kneeL, kneeR, width = 0) => {
    b['thigh-1'].pitch = left; b.thigh1.pitch = right;
    b['shin-1'].pitch = kneeL; b.shin1.pitch = kneeR;
    b['thigh-1'].roll = -width; b.thigh1.roll = width;
    b['foot-1'].pitch = -(left + kneeL); b.foot1.pitch = -(right + kneeR);
  };
  switch (pose) {
    case 'freeThrow':{
      const raise=min(1,progress*3.5),hold=raise*min(1,(1-progress)*2.25);
      const crouch=1-raise;
      hips.y=.82-.12*crouch+.07*arc;
      legs(-.55*crouch,-.42*crouch,.91*crouch,.86*crouch,.09);
      chest.pitch=.2*crouch-.14*hold;head.pitch=-.28*arc;
      for(const side of sides)arm(side,-.72-1.52*hold,-1.3+1.2*hold,-side*.18);
      break;
    }
    case 'jabLeft':case 'crossRight':{
      const side=pose==='jabLeft'?-1:1,stretch=sin(PI*min(1,progress*1.45));
      chest.yaw=-side*.52*stretch;chest.pitch=.12+.18*stretch;
      hips.y=.79-.045*stretch;hips.yaw=-side*.22*stretch;head.yaw=side*.32*stretch;
      legs(-.28,-.34,.43,.56,.21);
      arm(side,-.73-1.1*stretch,-1.65+1.58*stretch,-side*.03);
      arm(-side,-.64,-1.64,side*.05);
      break;
    }
    case 'collect': case 'plant':
      hips.y = .82 - .28 * arc;
      chest.pitch = .66 * arc; head.pitch = .48 * arc;
      legs(-.76 * arc, -.49 * arc, 1.27 * arc, .95 * arc, .15 * arc);
      arm(-1, -.65 - .48 * arc, -.28);
      arm(1, -.41 - .55 * arc, -.7 + .51 * arc);
      if (b.parcel) b.parcel.pitch = -.28 * arc;
      if (b.pot) b.pot.pitch = -.48 * arc;
      break;
    case 'handover': case 'shake':
      chest.pitch = .16 * arc; chest.yaw = -.23 * arc;
      arm(1, -.5 - 1.13 * arc, -.39 - (pose === 'shake' ? .29 * rush : .61) * arc, -.1);
      arm(-1, -.22 * arc, -.28);
      break;
    case 'deliver': case 'box':
      chest.pitch = .16 + .29 * arc; head.pitch = .27 + .22 * arc;
      hips.y = .82 - (pose === 'box' ? .21 : .084) * arc;
      legs(-.39 * arc, -.25 * arc, .75 * arc, .46 * arc);
      arm(-1, -.83 - .46 * arc, -.77 + .55 * arc, .18);
      arm(1, -.83 - .46 * arc, -.77 + .55 * arc, -.18);
      b.parcel.y = .13 - .16 * arc; b.parcel.z = .39 + .2 * arc;
      break;
    case 'survey': case 'camera':
      head.pitch = -.07 + .12 * cos(phase * 3); head.yaw = (pose === 'survey' ? .55 : .14) * step;
      chest.yaw = .21 * step;
      arm(1, -.73 - .7 * arc, -1.48 + .26 * arc, -.19);
      arm(-1, -.39 - .66 * arc, -.92, .22);
      break;
    case 'resuscitate':
      hips.y = .438; chest.pitch = .87 + .13 * rush; chest.y = .045 - .03 * rush;
      head.pitch = -.37;
      legs(-1.22, -.99, 1.91, 1.85, .18);
      for (const s of sides) arm(s, -.84 + .13 * rush, -.15 - .19 * rush, -s * .12);
      break;
    case 'cuff':
      chest.yaw = .38 * step; chest.pitch = .31 + .34 * arc; head.pitch = .4;
      legs(-.29, -.64 * arc, .54, .89 * arc);
      arm(-1, -.68 - .51 * arc, -.76 + .4 * arc, .23, -.27);
      arm(1, -.74 - .55 * arc, -.76 + .43 * arc, -.22, .29);
      break;
    case 'pry':
      hips.y = .74 - .11 * arc; chest.yaw = -.46 * arc; chest.pitch = .36;
      legs(-.58, -.37, .91, .77, .27);
      arm(1, -1.59 + .74 * arc, -.76 - .73 * arc, -.16);
      arm(-1, -1.13 + .34 * arc, -.85, .33);
      break;
    case 'wind': case 'tinker': case 'chalk': case 'paint': {
      const reach = pose === 'paint' ? .77 : pose === 'chalk' ? .38 : .22;
      chest.yaw = .12 * step; head.pitch = .24 + .18 * arc;
      arm(1, -1.17 + reach * step, -.66 + .34 * cos(phase * 5.2), -.1 - .31 * arc, .25 * rush);
      arm(-1, pose === 'wind' ? -.88 : -.38, -.96, .13);
      break;
    }
    case 'nod':
      head.pitch = .07 + .43 * arc; head.yaw = -.15 + .19 * step; chest.pitch = .07 * arc;
      arm(1, -.17 * arc, -.44 * arc);
      break;
    case 'sip':
      chest.pitch = -.09 * arc; head.pitch = -.27 * arc;
      arm(1, -.35 - .8 * arc, -.38 - 1.49 * arc, -.12);
      break;
    case 'dance': case 'hoop':
      hips.y = .785 + .04 * cos(phase * 10.4); hips.yaw = .57 * step;
      chest.roll = .31 * step; chest.yaw = -.32 * step;
      head.roll = -.15 * step;
      legs(-.28 - .39 * step, -.28 + .39 * step, .59 + .35 * step, .59 - .35 * step, .22);
      for (const s of sides) arm(s, -.5 - .54 * step * s, -.86 + .46 * step * s, s * (pose === 'hoop' ? 1.47 : .83 + .48 * rush));
      if (b.hoop) { b.hoop.yaw = phase * 7; b.hoop.roll = .14 * step; }
      break;
    case 'violin': case 'guitar': {
      const violin = pose === 'violin';
      chest.yaw = .13 * step; chest.roll = .055 * rush;
      head.pitch = violin ? .28 : .43; head.roll = violin ? .3 : .08;
      arm(-1, violin ? -1.21 : -1.03, violin ? -1.55 : -1.32, .31, -.32);
      arm(1, (violin ? -1.09 : -.74) + .28 * step, -.94 + .31 * rush, -.23 - .17 * step, .24 + .23 * step);
      break;
    }
    case 'fishing':
      hips.y = .79 - .09 * arc; chest.pitch = -.15 + .27 * rush * arc;
      legs(-.6 * arc, .05, .75 * arc, .28);
      arm(1, -1.37 - .71 * arc, -.27 - .42 * arc, -.29);
      arm(-1, -.63, -.72 + .28 * rush, .18);
      b.gestureGear.pitch = .31 - .99 * arc;
      break;
    case 'salute':
      chest.pitch = -.08 * arc; head.pitch = -.17 * arc;
      arm(1, -1.2 * arc, -2.07 * arc, .92 * arc, -.24 * arc);
      break;
    case 'stretch':
      hips.y = .82 - .104 * arc; chest.roll = .39 * arc; head.roll = -.22 * arc;
      legs(-.15 * arc, -.21 * arc, .45 * arc, .48 * arc, .18 * arc);
      for (const s of sides) arm(s, -.83 * arc, -.51 * arc, s * (2.76 * arc));
      break;
    case 'clap': case 'cheer': case 'wave':
      chest.pitch = -.13 * arc; hips.y = .82 + (pose === 'cheer' ? .11 * abs(rush) * arc : 0);
      head.pitch = -.13; head.yaw = .16 * step;
      if (pose === 'wave') {
        arm(1, -.83, -1.43, 1.69 + .41 * rush);
        arm(-1, -.15, -.34);
      } else for (const s of sides) {
        arm(s, pose === 'clap' ? -1.36 : -.94 - .61 * arc, pose === 'clap' ? -.72 : -.4,
          s * (pose === 'clap' ? .14 - .43 * abs(rush) : 1.77 + .48 * rush));
      }
      break;
    case 'juggle':
      chest.pitch = -.08; chest.roll = .16 * step; head.pitch = -.29;
      legs(-.2, -.36, .43, .47, .097);
      for (const s of sides) arm(s, -.96 + .43 * s * step, -1.12 + .68 * s * step, -s * .23);
      for (let ball = 0; ball < 3; ball++) {
        const p = ((phase * .91 + ball / 3) % 1 + 1) % 1;
        const joint = b['ball' + ball];
        joint.x = .5 * cos(2 * PI * p); joint.y = .43 + .68 * sin(PI * p); joint.z = .48;
      }
      break;
    case 'drum':
      chest.pitch = .16 + .06 * rush; head.pitch = .25 + .15 * abs(rush);
      for (const s of sides) arm(s, -.76 + .44 * s * rush, -1.24 - .35 * s * rush, s * .27);
      break;
    case 'serve':
      chest.yaw = -.38 * arc; head.yaw = .28 * arc;
      arm(1, -.63 - .81 * arc, -1.27 + .88 * arc, -.23);
      arm(-1, -.34, -.76);
      b.gestureGear.pitch = 1.55 * arc;
      break;
    case 'shove': case 'kick':
      hips.y = .82 - .13 * arc; chest.pitch = (pose === 'kick' ? -.41 : .61) * arc;
      legs(-.23 * arc, (pose === 'kick' ? -1.63 : -.48) * arc, .56 * arc, .65 * arc);
      for (const s of sides) arm(s, -1.37 * arc, (pose === 'shove' ? -.9 * (1 - arc) : -.73) * arc, s * .27);
      break;
    case 'cry':
      hips.y = .74 + .015 * rush; chest.pitch = .41 + .068 * rush; head.pitch = .37;
      legs(-.37, -.46, .62, .66);
      for (const s of sides) arm(s, -.63, -1.84 - .15 * rush, -s * .28);
      break;
    case 'skate':
      hips.y = .63 + .07 * step; chest.roll = .43 * step;
      legs(-.58, -.72 + .47 * step, 1.09, 1.22, .33);
      break;
    case 'read':
      head.yaw = .22 * step; b.book.roll = .07 * step;
      arm(1, -.69 - .36 * arc, -.82 - .48 * arc, -.23);
      break;
    case 'sweep':
      hips.y = .83 - .02 * abs(step); chest.roll = .12 * step;
      legs(-.24 + .23 * step, -.24 - .23 * step, .49, .49, .1);
      b.broom.y = .26 + .06 * abs(step); b.broom.roll = .52 * step;
      break;
    case 'cook':
      b.spoon.roll = .46 * step; head.roll = .14 * step;
      arm(1, -.61 + .22 * step, -1.56 + .34 * cos(phase * 5.2), -.16, -.42 + .38 * step);
      break;
    case 'repair':
      b.wrench.yaw = .6 * step; chest.roll = .25 * step;
      arm(1, -.86 + .42 * step, -1.05 + .43 * step, .23, -.39);
      break;
  }
}

function fallProgress(age) {
  const x=max(0,min(1,age/.61));
  return x*x*(3-2*x);
}

const kometFlight = new Set(['reel', 'sail', 'land', 'glide']);
function kometPose(b, actor, t, age, spread) {
  for (const side of sides) {
    const wing = b['kometWing' + side];
    // Panels stow across the back. During flight each hinge opens out
    // from the pack and trails with the body's bank.
    wing.roll = side * (1.43 * spread - .16);
    wing.yaw = side * (.37 * spread + .07);
    wing.pitch = .08 + .17 * spread + .045 * sin(t * 7 + side) * spread;
  }

  if (!kometFlight.has(actor.pose)) return;
  const { hips, chest, head } = b;
  const sway = .028 * sin(t * 8), turn = actor.kometTurn ?? 0;
  const arms = (side, pitch, elbow, roll, yaw = 0) => {
    const upper = b['arm' + side], lower = b['elbow' + side];
    upper.pitch = pitch; upper.roll = roll; upper.yaw = yaw;
    lower.pitch = elbow; lower.roll = 0;
  };
  const legs = (side, thigh, shin, spread) => {
    b['thigh' + side].pitch = thigh;
    b['thigh' + side].roll = side * spread;
    b['shin' + side].pitch = shin;
    b['foot' + side].pitch = -.26 * (thigh + shin);
  };

  chest.yaw = 0;
  head.yaw = -.23 * turn;
  switch (actor.pose) {
    case 'reel':
      hips.y = .78; hips.pitch = -.13; hips.yaw = -.14;
      chest.pitch = -.16; chest.roll = -.12 + sway;
      head.pitch = -.54; head.roll = .08;
      arms(1, -2.09, -.28, .28, .068);
      arms(-1, -.54, -1.13, -.48);
      legs(-1, -.51 + sway, .82, .14);
      legs(1, .16 - sway, .69, .1);
      break;
    case 'sail':
      hips.y = .8; hips.pitch = .15; hips.yaw = -.07;
      chest.pitch = .34; chest.roll = sway;
      head.pitch = -.32; head.roll = 0;
      arms(1, -1.54, -.52, .3);
      arms(-1, -.93, -.38, -1.23, .08);
      legs(-1, .06, .79 + sway, .16);
      legs(1, -.23, .61 - sway, .13);
      break;
    case 'glide':
      hips.y = .74; hips.pitch = .52; hips.yaw = turn * .1;
      chest.pitch = .31; chest.roll = .36 * turn + sway; chest.yaw = .12 * turn;
      head.pitch = -.63; head.roll = -.15 * turn;
      for (const side of sides) {
        arms(side, -.28 + .11 * side * turn, -.37, side * (1.36 + .23 * turn));
        legs(side, .18 - side * .095, .48 + sway * side, .13);
      }
      break;
    case 'land': {
      const brace = min(1, .36 + age * .79);
      hips.y = .83 - .15 * brace; hips.pitch = -.091; hips.yaw = .09;
      chest.pitch = .39 * brace; chest.roll = .08 + sway;
      head.pitch = -.16 * brace; head.roll = -.08;
      arms(1, -.51 - .52 * brace, -.65, .73 - .4 * brace);
      arms(-1, -.29 - .41 * brace, -.81, -.73 + .38 * brace);
      legs(-1, -.62 * brace, 1.26 * brace, .16);
      legs(1, -.31 * brace, .82 * brace, .22);
      break;
    }
  }
}

function counterJoints(b,c) {
  const {hips,chest,head}=b;
  const lean=c.lean,arc=c.arc,hand=c.side,flex=c.strike;
  if(c.kick){
    hips.roll=hand*.18*arc;
    hips.yaw=hand*(.35*arc+.29*flex);
    chest.yaw=-hand*(.29*c.weight+.27*arc);
    chest.pitch=-.36*arc;
    chest.roll=hand*.24*arc;
    head.yaw=hand*(-.32*c.weight+.23*flex);
    head.pitch=.28*arc;
    head.roll=-.29*hand*arc;
  }else{
    const tuck=c.flip?sin(PI*c.progress):0;
    hips.roll=.32*lean;
    chest.roll=.58*lean;chest.pitch=-.24*Math.abs(lean)+.18*tuck;
    chest.yaw=.14*lean;head.roll=-.41*lean;head.pitch=-chest.pitch;
    if(c.follow){hips.y-=.17*c.weight;chest.roll=-hand*.09*c.weight;}
    if(c.cross){
      hips.yaw=hand*.53*c.slide;
      chest.yaw=-hips.yaw;
      chest.pitch=.16*c.slide;
      head.pitch=-chest.pitch;
      head.yaw=hand*.28*c.weight*(1-c.slide);
    }
    if(c.duck||c.hurdle){
      chest.pitch=.38*c.duck-.17*c.hurdle;
      head.pitch=-chest.pitch;
    }
  }
  for(const s of sides){
    const leg=b['thigh'+s],calf=b['shin'+s],foot=b['foot'+s];
    const arm=b['arm'+s],elbow=b['elbow'+s];
    const lead=s===hand;
    if(c.kick){
      leg.pitch=lead?-.22*c.weight-1.72*arc+.31*flex:-.56*arc;
      leg.roll=s*(lead?.11*c.weight+.24*arc:.09+.19*arc);
      calf.pitch=lead?.29*c.weight+1.54*arc-1.71*flex:1.76*arc;
      foot.pitch=lead?.4*arc:-.34*arc;
      arm.pitch=-.72-.17*s*hand+.84*arc*s*hand;
      arm.roll=s*(.17+.95*arc);arm.yaw=-.3*s;
      elbow.pitch=-1.49+.95*arc;
    }else if(c.cross){
      // Extend one heel just above the floor. Keep the back knee folded
      // and the shooting hands independent of the hip pivot.
      leg.pitch=(lead?-1.17:-.22)*c.slide;
      leg.roll=s*(.1+(lead?.59:.28)*c.slide)-.12*lean;
      calf.pitch=(lead?.28:2.17)*c.slide;
      foot.pitch=-(leg.pitch+calf.pitch)*(lead?.54:.86);
      arm.roll-=.14*lean;
    }else if(c.hurdle||c.duck){
      const brace=c.duck||0,lift=c.hurdle||0;
      leg.pitch=(lead?-1.58:.21)*brace+(lead?-1.46:-.64)*lift;
      leg.roll=s*(.12+.43*brace+.21*lift)-.13*lean;
      calf.pitch=(lead?1.91:1.37)*brace+(lead?1.08:1.76)*lift;
      foot.pitch=-(leg.pitch+calf.pitch)*.84;
    }else{
      const knee=c.flip?sin(PI*c.progress):0;
      const plant=c.follow?.69*c.weight:.54*Math.abs(lean);
      leg.pitch=(lead?-.51:-1.18)*plant+(lead?-.96:.28)*knee;
      leg.roll=s*(.11+.29*plant)-.19*lean;
      calf.pitch=plant*1.78+(lead?1.53:.97)*knee;
      foot.pitch=-(leg.pitch+calf.pitch)*.8;
      arm.roll-=.09*lean;
    }
  }
}
function stepGait(gait, actor, dt) {
  if (actor.footwork) {
    const m=actor.footwork;
    gait.phase=m.phase; gait.weight=m.weight; gait.direction=m.direction; gait.run=m.run;
    return;
  }
  const moving = actor.pose === 'walk' || actor.pose === 'run';
  const speed = moving ? Math.abs(actor.speed || 0) : 0;
  const target = speed < .12 ? 0 : min(1,speed / 3.2);
  gait.weight += (target - gait.weight) * (1 - Math.exp(-17*dt));
  const sprint = min(1,max(0,(speed - 4.35) / 2.75));
  if (moving) {
    gait.run += (sprint - gait.run) * (1 - Math.exp(-12*dt));
    gait.direction = actor.speed < 0 ? -1 : 1;
  }
  // Advance the cycle by travelled distance. A slow stick push or a
  // wall slide should use shorter steps, and sprinting keeps the same phase.
  if (moving) gait.phase = advanceFootPhase(gait.phase,speed,gait.weight,gait.run,dt);
}

function groundedStep(thigh, shin, foot, hips, side, gait, cover=0, favour=false) {
  const { weight, run, phase, direction } = gait;
  const cycle = (phase + (side < 0 ? .5 : 0)) % 1;
  // Shorter support on the injured leg, followed by a low recovery step.
  // Solve for the new foot position instead of rotating a planted knee.
  const stance = .6 - .148*weight - .187*run + (favour?(side>0?-.093:.071):0);
  const swing = max(0,(cycle - stance) / (1 - stance));
  const recover=swing+.09*run*sin(PI*swing);
  const stride = swing ? -cos(PI*recover) : 1 - 2*cycle/stance;
  const lift = sin(PI*recover)**1.45 * (.15 + .235*run) * weight * (favour&&side>0?.48:1);
  const down = max(.12,hips.y - .115 - lift);
  // Solve in the sagittal plane with this rig's actual bone lengths. The
  // stance ankle stays at ground height while the pelvis and shoulders move.
  const femur = .36, tibia = .345;
  const span = Math.sqrt(max(0,(femur + tibia - .001)**2 - down**2));
  const target=(.29 + .095*run)*weight*stride*direction + side*.164*cover*(1-weight);
  const reach = cover ? max(-span,min(span,target)) :
    min(span,(.29 + .095*run)*weight) * stride * direction * (favour&&side>0?.63:1);
  const distance = Math.hypot(reach,down);
  const hip = Math.acos(min(1,(distance**2 + femur**2 - tibia**2)/(2*distance*femur)));
  const knee = Math.acos(min(1,(femur**2 + tibia**2 - distance**2)/(2*femur*tibia)));
  const bend=cover?min(1,weight+Math.sqrt(cover)*4):weight;
  thigh.pitch = -Math.atan2(reach,down) - hip * bend;
  shin.pitch = (PI - knee) * bend;
  foot.pitch = -thigh.pitch - shin.pitch + lift*(.72+.67*run)*direction
    - .11*weight*max(0,cos(2*PI*cycle))*direction;
}

function humanPose(b, pose, e, t, age, actor, poseAge, gait) {
  if(b.lip){
    const strength=min(1,max(0,actor.speechLevel||0));
    const bright=min(1,max(0,actor.speechBrightness||0));
    b.lip.y=-.127-strength*.015;
    b.lip.width=.76+.23*strength+.31*bright;
    b.lip.height=strength;
  }
  const mobile = (pose === 'aim' || pose === 'shoot' || pose === 'phone') && actor.kind === 'player';
  const pace = mobile ? Math.abs(actor.speed || 0) : 0;
  const run = pose === 'run' || pace > 5, walk = run || pose === 'walk' || pace > .08, bike = pose === 'ride' || pose === 'bike' || pose === 'motor';
  const swim = pose === 'swim', sit = pose === 'sit' || pose === 'helm', climb = pose === 'climb';
  const tread=swim?(actor.tread||0):0;
  const jump = pose === 'jump', down = pose === 'down' || pose==='rise', skate = pose === 'skate';
  const panic = e === 'surprised', confused = e === 'confused', joy = e === 'happy' || e === 'love';
  const wave = pose === 'wave', talk = pose === 'talk', aim = pose === 'aim' || pose === 'shoot';
  const throwReady = aim && Object.hasOwn(canisters, actor.gameGear);
  const resting = pose === 'patient' || pose === 'sleep';
  const low = pose === 'kneel' || pose === 'repair' || pose === 'dig';
  const phone = pose === 'phone', motor = pose === 'motor';
  const startle = panic && !bike && !jump && !resting && !down && !low && !walk ?
    max(0, min(1, age / .14, (.79 - age) / .58)) : 0;
  const locomotion = gait && gait.weight>.013 && (mobile || pose === 'idle' || pose === 'walk' || pose === 'run') ? gait : null;
  const beat = actor.climbBeat ?? (locomotion ? 2*PI * locomotion.phase : t * (run ? 12 : bike ? 10 : climb ? 5 : swim ? 4.64 : 7.5));
  const swing = sin(beat), breath = sin(3 * t);
  const { hips, chest, head } = b;
  // Let the shoulder absorb the first jolt. After the weight leaves the
  // lead foot, the original fall still owns the final floor contact.
  const strike=actor.performance?.impact;
  const ageOnFloor=strike?(poseAge-(strike.style===1?.19:.088))*(strike.style===2?1.12:1):poseAge;
  const fall=down?fallProgress(pose==='rise'?.61-ageOnFloor:actor.trafficFall?ageOnFloor*.62:ageOnFloor):0;
  const fold=sin(PI*fall);
  const drag=actor.injuryCrawl?min(1,max(0,(poseAge-.67)*4)):0;
  const pull=.5+.5*sin(poseAge*4.7);
  const limp=actor.limping&&walk?max(0,swing)*(locomotion?.weight??1):0;
  const tending=actor.treating?.5+.5*sin(t*3.35+actor.variant):0;
  const punch=pose==='punch'?sin(min(1,poseAge/.32)*PI):0;
  // A gym step comes with an explicit repetition. A pedestrian recovering
  // from contact instead uses the 320 ms recoil clock, including its last
  // frame when population.mjs has released the impact record.
  const exercise=Number.isFinite(actor.repetition);
  const recoil=pose==='step'&&!exercise;
  const stagger=recoil?sin(PI*min(1,max(0,poseAge/.32))**.7):0;
  const lead=actor.variant%2?-1:1;
  // The world already moves the avatar along its ballistic arc. Here only
  // bend the joints, gather the trailing leg, then extend for contact.
  const flight = jump ? min(1, max(0, (actor.jumpAge ?? .4) / .8)) : 0;
  const gather = sin(flight * PI);
  const landing = !jump && (pose === 'idle' || walk) && actor.landingAge >= 0 && actor.landingAge < .22
    ? sin(PI * (actor.landingAge / .22) ** .68) : 0;
  hips.y = down ? .193+.627*cos(fall*PI/2)-.12*fold : swim ? .021 : sit ? .53 : bike ? .85 : skate ? .699 : .82;
  // As the stride widens, lower the pelvis by the reach lost to leg swing.
  const strideAngle = run ? .79 : .537;
  if (walk) hips.y -= .705 * (1 - cos(strideAngle * swing)) - (run ? .104 : 0) * swing * swing;
  if (motor) hips.y = .842 + .025 * min(1, Math.abs(actor.speed || 0) / 1.34);
  if (resting) hips.y = pose === 'patient' ? .192 : .28;
  if (low) hips.y = .484;
  if (landing) hips.y -= .705 * (1 - cos(.584 * landing));
  hips.pitch = down ? -PI/2*fall : swim ? 1.4 : 0;
  hips.roll=0;
  hips.yaw = skate ? 1.08 : walk ? .132 * swing : 0;
  chest.pitch = run ? .234 : bike ? .322 : skate ? .26 : e === 'sad' ? .211 : walk ? .075 : .018 * breath;
  chest.yaw = walk ? (aim ? -.133 : -.265) * swing : swim ? .31 * swing : 0;
  chest.roll = walk ? cos(beat) * .046 : startle * .055;
  chest.pitch -= startle * .145;
  chest.y = .045 + .009 * breath;
  const nod = sin(PI * min(1,age/.68));
  head.pitch = swim ? -1.02 : climb ? -.48 : e === 'sad' ? .24 : talk ? .048 * sin(t * 6 + (actor.variant||0)) : -chest.pitch * .68;
  if(tread){
    // A resting swimmer sinks at the hips, with the face above the water.
    // The sculling elbows keep moving as the legs come back underneath.
    hips.pitch-=1.17*tread;
    hips.y-=(.438-.033*breath)*tread;
    chest.yaw*=1-.77*tread;
    head.pitch+=.78*tread;
  }
  if (!walk && !resting && !jump && !bike) head.pitch += joy ? .14 * nod : -.13 * startle;
  head.roll = confused ? .145 * nod : joy ? .047 * breath : 0;
  head.yaw = skate ? -1.08 : confused ? .176 * sin(4 * age) : walk ? .116 * swing : .078 * sin(t * 1.76);
  if(sit&&actor.seatId){
    const turn=actor.seatTurn??actor.screenBearing??0;
    chest.yaw=.36*turn;
    head.yaw=.64*turn;
    chest.pitch=.08*Math.abs(turn);
    head.pitch=-.115-chest.pitch;
  }
  if (locomotion) {
    const { weight, run: sprint } = locomotion, sway = cos(beat);
    const turn=mobile?.18:1;
    hips.y = .82 - weight*(.054 + .021*sprint + (.017 + .021*sprint)*cos(beat*2-1.05)) - .09*landing;
    hips.yaw = (.105+.038*sprint)*sway*weight*turn;
    chest.pitch = (.074 + .205*sprint+.028*sprint*cos(beat*2-.66))*weight*turn + .018*breath*(1-weight);
    chest.yaw = -(.176+.076*sprint)*sway*weight*turn;
    chest.roll = (.034+.021*sprint)*swing*weight*turn;
    head.pitch = -chest.pitch*.73;
    head.yaw = .046*sway*weight;
  }
  if (down) {
    // Turn across the narrow terrace so the railing and jacket remain
    // legible in profile. The root stays at the emergency pickup point.
    if (actor.tycoon || actor.look === 'host') hips.yaw -= 1.38 * fall;
    chest.pitch=.36*fold+.02*breath+drag*(.34+.2*pull)+(actor.requesting?.25:0);
    chest.roll=.21*fold+.075*drag*sin(poseAge*4.7);
    head.pitch=.22*fold+.37*drag+(actor.requesting?.35:0);
    head.yaw=fall*.47-drag*.24;
    if(actor.impactAge!=null&&actor.adult){
      // The torso and lower rig slide to rest on the existing ground
      // plane. Neither section is a second character or a collision body.
      const phase=min(1,max(0,actor.impactAge/.42));
      const side=actor.impactSide<0?-1:1,slide=1-(1-phase)**3;
      chest.y+=slide*.48;
      chest.roll+=side*slide*.39;
      chest.pitch=.34*sin(phase*PI);
      hips.yaw=side*slide*.17;
      head.yaw=-.41*side;
    }
  } else if(actor.treating){
    chest.pitch=.29+.12*tending;
    chest.yaw=.11*breath;
    head.pitch=.07-.09*tending;
    head.yaw=.16*sin(t*1.19+actor.variant);
    hips.y-=.04*tending;
  } else if(limp){
    hips.y-=.062*limp;
    chest.roll=.21*limp;
    head.roll=-.12*limp;
  } else if(recoil){
    chest.pitch-=.31*stagger;
    chest.yaw+=lead*.31*stagger;
    head.roll-=lead*.19*stagger;
    head.pitch-=.27*stagger;
    hips.y-=.068*stagger;
  } else if(punch){
    chest.yaw=-.39*punch;
    chest.pitch=.22*punch;
  } else if (resting) {
    hips.pitch = -PI / 2;
    chest.pitch = (pose === 'patient' ? .403 : .056) + .015 * breath;
    head.pitch = pose === 'patient' ? .33 : .059;
    head.yaw = pose === 'patient' ? .12 * breath : -.67;
    head.roll = 0;
  } else if (motor) {
    chest.pitch = .49 + .058 * min(1, Math.abs(actor.speed || 0) / 20);
    head.pitch = -.79 * chest.pitch;
    head.yaw = actor.grip ? -.48 : 0;
  } else if (phone || pose === 'read') {
    const look=actor.phoneMix??1;
    head.pitch = actor.atEar ? .57-.49*look : phone ? .075+.292*look+.042*(actor.phonePress||0) : .619;
    head.yaw = actor.atEar ? .05 : phone ? .305*look : 0;
    chest.pitch = .043;
  } else if (pose === 'sweep') {
    chest.yaw = .39 * sin(t * 3);
    b.broom.roll = .24 * cos(t * 3);
    head.pitch = .43;
  } else if (low || pose === 'cook') {
    chest.pitch = low ? .303 : .078;
    head.pitch = .471;
  } else if (jump || landing) {
    chest.pitch = .098 + .17 * gather + .274 * landing;
    chest.yaw = -.161 * gather;
    head.pitch = -.65 * chest.pitch;
    if(jump&&actor.chuteAge!=null){
      chest.pitch=-.1;
      chest.yaw=0;
      head.pitch=.12;
    }else if(jump&&actor.dive){
      const arc=actor.dive*gather;
      hips.roll=.51*arc;
      hips.yaw=-.25*arc;
      chest.roll=.25*arc;
      chest.pitch=-.14*gather;
      chest.yaw=.32*arc;
      head.pitch=.23*gather;
      head.roll=-.39*arc;
    }
  }
  for (const s of sides) {
    const upper = b['arm' + s], lower = b['elbow' + s], thigh = b['thigh' + s], shin = b['shin' + s];
    const foot = b['foot' + s], stride = s * swing, knee = max(0, -s * cos(beat));
    // Shrug the listening shoulder so the wrist keeps contact through the lift.
    upper.y=.38+(phone && actor.atEar && s>0 ? .058*(actor.phoneMix??1) : 0);
    thigh.pitch = walk ? stride * strideAngle - knee * .27 : 0;
    shin.pitch = walk ? knee * (run ? 1.38 : .67) : 0;
    thigh.roll = 0;
    upper.pitch = walk ? -stride * (run ? .96 : .62) + .21 : .048 * breath;
    upper.roll = s * (.115 + .043 * breath);
    upper.yaw = 0;
    lower.pitch = run ? -1.11 : -.193;
    lower.roll = 0;
    if (down) {
      thigh.pitch=-.68*fold;
      shin.pitch=1.01*fold;
      thigh.roll=s*.12*fall;
      upper.pitch=-.61*fold;
      upper.roll=s*(.14+.91*fold+.33*fall);
      lower.pitch=-.57*fold;
      if(drag){
        const reach=s<0?pull:1-pull;
        const injured=actor.injury?.endsWith(s<0?'-':'+');
        thigh.pitch-=drag*(injured?.14:.56+.21*pull);
        shin.pitch+=drag*(injured?.2:1.1+.22*pull);
        upper.pitch+=drag*(.15+.28*reach);
        upper.roll+=s*drag*(.2+.35*reach);
        lower.pitch-=drag*(.35+.55*reach);
      }
      if(actor.requesting&&s===1){
        upper.pitch=-.88;
        upper.roll=.29;
        lower.pitch=-2.2;
      }
    } else if(actor.treating){
      upper.pitch=-1.28+.16*s*tending;
      lower.pitch=-.76-.24*s*tending;
      upper.roll=.12*s;
      lower.roll=-.39*s;
    } else if(actor.carrying||actor.tossAge<.42){
      const push=actor.carrying?0:sin(PI*actor.tossAge/.42);
      upper.pitch=-1.26-.48*push;
      lower.pitch=-.87+.83*push;
      upper.roll=.26*s;
    } else if(limp&&s===1&&!aim&&!phone){
      thigh.pitch*=.68;
      shin.pitch+=.24*limp;
      upper.pitch=-.16;
      lower.pitch=-1.65;
    } else if (punch) {
      upper.pitch=s===1?-.73-.94*punch:-.56;
      lower.pitch=s===1?-1.41*(1-punch):-1.48;
    } else if (sit || bike) {
      thigh.pitch = motor ? -1.15 : bike ? -.948 + .52 * stride : -1.541;
      shin.pitch = motor ? 1.54 : bike ? 1.325 - .55 * s * cos(beat) : 1.637;
      upper.pitch = bike ? -1.362 : pose === 'helm' ? -1.08 : -.62;
      lower.pitch = bike ? -.2 : pose === 'helm' ? -.44 : -.66;
      if (bike) {
        // Knees straddle the tank, with the hands fixed near both grips.
        thigh.roll = .399 * s;
        upper.roll = -.034 * s;
        upper.pitch = -(motor ? .888 : 1.072) - chest.pitch;
        lower.pitch = motor ? -.527 : -.337;
        if (motor && s === -1) {
          const stop = max(0, 1 - Math.abs(actor.speed || 0) / 1.34);
          thigh.pitch *= 1 - .88 * stop;
          shin.pitch *= 1 - .861 * stop;
          thigh.roll *= 1 - .47 * stop;
        }
      }
    } else if (resting) {
      upper.pitch = -.25;
      upper.roll = .115 * s;
      lower.pitch = -1.14;
      lower.roll = -1.144 * s;
      if (s < 0 && pose === 'patient') {
        upper.roll = -.335;
        lower.pitch = -.25;
        lower.roll = .429;
      }
    } else if (low) {
      thigh.pitch = s > 0 ? -1.507 : -.134;
      shin.pitch = s > 0 ? 1.565 : 1.79;
      upper.pitch = s > 0 ? -.647 + .265 * sin(t * 5) : -.299;
      lower.pitch = s > 0 ? -.794 : -.655;
    } else if (pose === 'lift') {
      const rep=exercise?actor.repetition:0;
      upper.pitch = -.3 - rep * 1.74;
      lower.pitch = -1.25 + rep * .46;
      upper.roll = -.22 * s;
    } else if(recoil){
      thigh.pitch=(s===lead?.18:-.53)*stagger;
      shin.pitch=(s===lead?.49:.55)*stagger;
      upper.roll=s*(.17+.81*stagger);
      upper.pitch=-.23-(s===lead?.95:.49)*stagger;
      lower.pitch=-.37-.67*stagger;
    } else if (pose === 'step') {
      const step = actor.repetition * (s > 0 ? 1 : -.28);
      thigh.pitch = -1.29 * step;
      shin.pitch = Math.max(0, step);
      upper.pitch = .96 * step;
      lower.pitch = -.88;
    } else if (pose==='surrender') {
      upper.roll=s*2.06;
      lower.roll=s*.89;
      upper.pitch=-.21;
      head.pitch=.23;
    } else if (pose==='cuffed') {
      upper.pitch=.81;
      lower.pitch=.27;
      lower.roll=-s*1.13;
      chest.pitch=.23;
      head.pitch=.36;
    } else if (pose==='file') {
      upper.pitch=-1.16+.39*sin(t*24+s*.22);
      lower.pitch=-.47-.42*sin(t*24);
      upper.roll=-s*.34;
      chest.pitch=.32;
      chest.yaw=.24*cos(t*24);
      thigh.pitch=-.49;
      shin.pitch=.62;
    } else if (phone) {
      if (s > 0) {
        const lift=actor.phoneMix??1;
        if(actor.atEar){
          upper.pitch=-.64+.32*lift;
          upper.roll=-.09+.4*lift;
          upper.yaw=-.1+.09*lift;
          lower.pitch=-1.07-1.65*lift;
        }else{
          upper.pitch=-.865*lift+.046*(actor.phonePress||0);
          upper.roll=-.105;
          upper.yaw=-.12;
          lower.pitch=-.34-1.015*lift;
        }
        if(b.handset){
          b.handset.pitch=actor.atEar?2.38+.56*lift:1.72+.87*lift+.06*(actor.phonePress||0);
          b.handset.yaw=actor.atEar?-1.46*lift:-.08*(actor.phonePress||0);
          b.handset.x=actor.atEar?-.047+.132*lift:-.071;
          b.handset.y=actor.atEar?-.286-.038*lift:-.317;
          b.handset.z=actor.atEar?-.035+.042*lift:-.042;
        }
      }
    } else if (pose === 'read' || pose === 'cook' || pose === 'sweep') {
      const stir = pose === 'cook' && s > 0, sweeping = pose === 'sweep';
      upper.pitch = sweeping ? -.793 - .429 * s : -.644;
      upper.roll = sweeping ? s * -.445 + .25 : -.201 * s;
      upper.yaw = stir ? -.376 + .271 * cos(t * 5) : -.102 * s;
      lower.pitch = stir ? -1.614 + .174 * sin(t * 5) : sweeping ? -.619 : -.868;
    } else if (swim || climb) {
      thigh.pitch = stride * (climb ? .58 : .316) - (climb ? .67 : 0);
      shin.pitch = climb ? .723 - .48 * stride : .21;
      upper.pitch = swim ? beat + s * PI / 2 : -2.22 - .735 * stride;
      upper.roll = s * (swim ? .52 : .28);
      lower.pitch = -.62;
      if(tread){
        const scull=-1.11+.24*stride;
        const turn=scull-upper.pitch;
        upper.pitch+=Math.atan2(sin(turn),cos(turn))*tread;
        upper.roll+=s*(.44+.21*breath)*tread;
        lower.pitch-=(.35+.17*stride)*tread;
        thigh.pitch-=.34*tread;
        shin.pitch+=(.43-.33*stride)*tread;
      }
    } else if(jump&&actor.chuteAge!=null){
      const swing=.12*s*sin(actor.chuteAge*2.3);
      thigh.pitch=-.45+swing;
      thigh.roll=.18*s;
      shin.pitch=.71-swing;
      upper.pitch=-2.42+swing;
      upper.roll=.45*s;
      lower.pitch=-.64;
    } else if (jump&&actor.wallSide) {
      const plant=s===actor.wallSide;
      const stride=s*sin(actor.wallBeat);
      thigh.pitch=-.43+stride*.86;
      thigh.roll=s*(plant?.43:.17);
      shin.pitch=.66+.63*max(0,-s*cos(actor.wallBeat));
      upper.pitch=plant?-.88+.26*stride:-.47-stride*.78;
      upper.roll=s*(plant?.86:.32);
      lower.pitch=plant?-.31:-1.04;
    } else if (jump&&actor.dive) {
      const knee=s===actor.dive;
      thigh.roll=s*.39*gather;
      thigh.pitch=(knee?-1.29:.36)*gather;
      shin.pitch=(knee?1.76:.71)*gather;
      upper.roll=-.49*s;
      upper.pitch=-1.35+.26*gather-(actor.recoil||0)*.24;
      upper.yaw=.088*s;
      lower.pitch=s===1?-.18:-.46;
    } else if (jump) {
      // Keep the final running lead through takeoff. The trailing toe pushes
      // off, both knees gather at the crest, then the feet reach for contact.
      const leadLeg = s === (gait && gait.phase>=.5 ? -1 : 1);
      const momentum = min(1,Math.abs(actor.speed || 0)/5);
      const push = max(0,1-flight*4.6) * momentum;
      const prepare = max(0,(flight-.64)/.36) * (1-.51*momentum);
      thigh.pitch = (leadLeg ? -.94 : .3) * gather + (leadLeg ? -.2 : .58)*push - .23*prepare;
      shin.pitch = (leadLeg ? 1.15 : 1.31)*gather + (leadLeg ? .25 : .41)*push + .48*prepare;
      upper.pitch = (leadLeg ? .46 : -.88)*gather - (leadLeg ? -.22 : .65)*push - .24*prepare;
      upper.roll = s*(.14 + .14*gather);
      lower.pitch = -.22 - (.42 + .28*momentum)*gather;
    } else if (startle > 0 && !aim) {
      upper.pitch = -.31 * startle;
      upper.roll = s * (.115 + .23 * startle);
      lower.pitch = -(s > 0 ? 1.53 : .87) * startle;
    } else if (skate) {
      thigh.roll = s * .348;
      thigh.pitch = -.55;
      shin.pitch = 1;
      upper.roll = s * (1.05 + .23 * breath);
    } else if (throwReady) {
      upper.pitch = s > 0 ? -1.045 : -.609;
      upper.roll = s * .337;
      lower.pitch = s > 0 ? -1.193 : -.582;
    } else if (aim) {
      upper.pitch = -1.38 - (pose === 'shoot' ? .22 : 0);
      upper.roll = -.54 * s;
      upper.yaw = s * .061;
      lower.pitch = -.186;
    } else if (wave && s === 1 || confused && s === -1) {
      upper.roll = s * (confused ? 1.384 : 1.963);
      lower.roll = s * (confused ? 1.869 : 1.089 + .511 * sin(t * 13));
    } else if (talk || pose === 'work' || pose === 'shop') {
      upper.pitch = -.579 + .289 * stride;
      lower.pitch = -1.13 + .406 * s * breath;
    } else if ((e === 'afraid' || joy && age < 1.3) && !locomotion) {
      upper.roll = s * (joy ? .13 + .11 * nod : .553);
      lower.pitch = joy ? -.21 - (s>0 ? .79 : .16)*nod : -2.308;
    } else if (e === 'angry' && !walk) {
      upper.roll = s * .692;
      lower.roll = -s * 1.512;
    }
    if(actor.raidOfficer&&pose==='run'&&s===1){
      upper.pitch=-.81+.085*stride;
      lower.pitch=-.56;
      upper.roll=-.16;
    }
    if((aim||jump&&actor.dive)&&actor.gameGear==='mg'){
      const kick=actor.recoil||0;
      // Set the stock against the right shoulder and carry the box
      // magazine on the other hand, even during the airborne bank.
      upper.roll=s>0?.275:.316;
      upper.pitch=s>0?-1.057-.074*kick:-1.267;
      upper.yaw=s>0?-.091:.76;
      lower.pitch=s>0?-.51-.069*kick:-.284;
    }
    thigh.pitch -= .584 * landing;
    shin.pitch += 1.168 * landing;
    foot.pitch = low && s < 0 ? -3.19 : -(shin.pitch + thigh.pitch) * (walk || jump ? .58 : 1);
    if (locomotion) {
      const { weight, run: sprint, direction } = locomotion;
      groundedStep(thigh,shin,foot,hips,s,locomotion,0,actor.limping);
      // The footsteps continue during assistance, but the hands must stay
      // locked under the carried figure until the throwing follow-through.
      if(mobile||actor.carrying||actor.tossAge<.42||actor.treating||limp&&s===1)continue;
      const pump = s*cos(beat+.36)*weight*direction;
      upper.pitch = .048*breath*(1-weight) + pump*(.47+.39*sprint)+.15*sprint*weight;
      upper.roll = s*(.11+.076*sprint*weight);
      upper.yaw = s*max(0,-pump)*.21;
      lower.pitch = -.193-weight*(.29+.77*sprint)+pump*.205;
    }
  }
  if(pose==='dig'&&b.spoon){
    // Draw back from the shoulder, scrape down the brick and flick the
    // wrist away. The leading knee stays planted throughout the stroke.
    const cycle=(actor.digPhase||0)*2*PI;
    const reach=.5+.5*cos(cycle),scrape=sin(cycle);
    chest.pitch=.185+.115*reach;
    head.pitch=.41+.13*scrape;
    b.arm1.roll=-.04;
    b.arm1.pitch=-chest.pitch-.08-.39*reach;
    b.elbow1.pitch=-1.84+.94*reach+.19*scrape;
    b.spoon.pitch=-.04+.24*scrape;
    b.spoon.roll=.28;
    b['arm-1'].pitch=-.56;
    b['elbow-1'].pitch=-.51;
  }
  if (Object.hasOwn(GESTURE_DURATION, pose) && pose !== 'punch') dailyPose(b, pose, t, poseAge, actor);
  if(actor.counter)counterJoints(b,actor.counter);
  perform(b,actor);
  if (actor.stumble && !actor.performance && !down && !aim && !phone && !jump) {
    const k=actor.stumble, side=actor.footwork.side;
    hips.y+=k*(.4-hips.y);
    chest.pitch+=k*(1.13-chest.pitch);
    chest.roll+=.18*k*side;
    head.pitch-=.38*k;
    for (const sign of sides) {
      const lead=sign===side;
      const bend=(joint,angle)=>{ joint.pitch+=k*(angle-joint.pitch); };
      bend(b['arm'+sign],lead?-1.49:-1.08);
      b['arm'+sign].roll+=sign*k*(lead?.21:.81);
      bend(b['elbow'+sign],lead?-.24:-.54);
      bend(b['thigh'+sign],lead?-1.42:.38);
      bend(b['shin'+sign],lead?1.94:.94);
      bend(b['foot'+sign],lead?-.46:-.39);
    }
  }
  if(actor.cover&&gait&&!actor.performance&&!actor.counter) {
    const w=actor.cover, rest=1-w;
    hips.y=hips.y*rest+w*(.431+.009*breath);
    chest.pitch=chest.pitch*rest+w*(.45+.027*breath);
    chest.yaw+=.115*w;
    head.pitch=head.pitch*rest-.42*w;
    head.yaw+=w*(.32*sin(t*1.65)-.115);
    for(const s of sides) {
      groundedStep(b['thigh'+s],b['shin'+s],b['foot'+s],hips,s,gait,w);
      const arm=b['arm'+s],elbow=b['elbow'+s];
      arm.roll=rest*arm.roll+s*.22*w;
      arm.pitch=rest*arm.pitch-w*(s>0?.8:.11);
      elbow.pitch=rest*elbow.pitch-w*(s>0?.88:1.46);
    }
  }
  // Fold through a low doorway. Keep the feet level while the pelvis drops
  // and the head tips back to look out below the roof. Model scale stays fixed.
  if(actor.cabinDuck>0) {
    const w=actor.cabinDuck,rest=1-w;
    hips.y=hips.y*rest+.43*w;
    chest.pitch=chest.pitch*rest+.96*w;
    chest.roll*=rest;
    chest.yaw*=rest;
    head.pitch=head.pitch*rest-.5*w;
    for(const s of sides){
      const thigh=b['thigh'+s],shin=b['shin'+s],foot=b['foot'+s];
      // Fold the leading knee over the sill first and keep both soles
      // above the chassis while the hips cross the cabin wall.
      const step=w*(1+s*.18*rest);
      thigh.pitch=thigh.pitch*(1-step)-1.925*step;
      shin.pitch=shin.pitch*(1-step)+2.965*step;
      foot.pitch=foot.pitch*(1-step)-1.04*step;
      b['arm'+s].pitch=b['arm'+s].pitch*rest-1.87*w;
      b['elbow'+s].pitch=b['elbow'+s].pitch*rest-.52*w;
    }
  }
  return 0;
}

const wildlife = new Set(['dog', 'cat', 'bird', 'gull', 'duck', 'fish']);
function animal(r, kind, v) {
  const { joint, box, bevel, patch, detailed } = r;
  const cat = kind === 'cat', duck = kind === 'duck', gull = kind === 'gull';
  joint('body', null, 0, .36, 0);
  if (cat || kind === 'dog') {
    const coat = [0xd98138, 0x695242, 0x544960, 0xe2b272, 0x85675a][v % 5];
    const dark = tint(coat, .63);
    bevel(0, 0, 0, .352, .329, .659, coat);
    bevel(0, -.061, .213, .328, .25, .264, white);
    box(0, .124, -.087, .292, .109, .373, dark);
    bevel(0, .122, .249, .344, .083, .285, red);
    if (detailed) box(0, .063, .401, .071, .074, .033, gold);
    joint('head', 'body', 0, .249, .321);
    bevel(0, 0, 0, .404, .321, .322, coat);
    bevel(0, -.075, .165, .242, .142, cat ? .071 : .204, white);
    box(0, -.026, cat ? .201 : .264, .082, .059, .042, cat ? 0xf98173 : ink);
    for (const s of sides) {
      if (cat) {
        box(.127 * s, .167, 0, .115, .132, .112, dark);
        box(.146 * s, .246, 0, .059, .039, .083, dark);
        patch(.13 * s, .181, .057, .06, .064, 0xffb699);
        for (const y of [-.053, -.103]) patch(.156 * s, y, .211, .171, .011, white, -y * s * 2);
      } else {
        bevel(.197 * s, .029, -.021, .111, .271, .21, dark);
      }
      patch(.089 * s, .031, .162, .077, .077, cat ? 0xbde84e : ink);
      patch(.089 * s, .031, .164, .034, .069, ink);
      patch(.089 * s - .007, .05, .166, .019, .019, white);
    }
    if(!cat){
      joint('jaw','head',0,-.124,.096);
      box(0,-.023,.069,.181,.052,.163,white);
      box(0,-.021,.127,.087,.067,.062,0xef7177);
    }
    joint('tail', 'body', 0, .046, -.298);
    box(0, 0, -.155, .081, .088, .313, coat);
    joint('tip', 'tail', 0, 0, -.301);
    box(0, 0, -.089, .077, .081, .199, white);
    for (const s of sides) {
      for (const f of sides) {
        joint('leg' + s + ',' + f, 'body', .104 * s, -.066, .212 * f);
        box(0, -.099, 0, .112, .255, .128, coat);
        box(0, -.249, .024, .121, .09, .176, white);
      }
    }
  } else if (kind === 'fish') {
    const scales = [0x1c9aab, 0xeb7544, 0x4776aa][v % 3];
    bevel(0, 0, 0, .155, .241, .423, scales);
    box(0, 0, .222, .112, .151, .077, gold);
    box(0, .12, -.031, .035, .081, .227, scales);
    for (const s of sides) {
      box(.078 * s, .044, .119, .022, .044, .042, ink);
      box(.093 * s, -.036, -.039, .054, .031, .152, gold);
    }
    joint('tail', 'body', 0, 0, -.201);
    box(0, 0, -.049, .081, .121, .126, scales);
    box(0, 0, -.132, .054, .206, .067, gold);
  } else {
    const feather = gull ? white : duck ? 0x96654a : [0x535472, 0xc16b42, 0x518f96][v % 3];
    const accent = gull ? 0xb6c4cf : duck ? 0x94735c : tint(feather, .76);
    bevel(0, 0, 0, .317, .278, .493, feather);
    box(0, .045, -.271, .17, .064, .183, accent);
    if (duck) bevel(0, .107, .155, .187, .068, .175, white);
    joint('head', 'body', 0, .184, .181);
    bevel(0, 0, 0, .228, .226, .221, duck ? 0x1b7462 : feather);
    box(0, -.049, .165, duck ? .156 : .088, .055, gull ? .206 : .143, 0xff9b28);
    for (const s of sides) {
      box(.109 * s, .025, .057, .018, .046, .045, ink);
      patch(.064 * s, .023, .113, .031, .042, ink);
      joint('wing' + s, 'body', s * .147, .069, 0);
      const w = gull ? .46 : .245;
      box(s * w / 2, 0, 0, w, .071, .261, accent);
      box(s * (w + .057), 0, -.039, .129, .052, .188, duck ? 0x397baa : ink);
      joint('leg' + s, 'body', s * .069, -.094, 0);
      box(0, -.063, 0, .033, .129, .037, gold);
      box(0, -.139, .038, .079, .031, .134, 0xfa8c32);
    }
  }
}

function animalPose(b, kind, pose, t,performance) {
  const { body, head, tail } = b;
  const fly = pose === 'fly', swim = pose === 'swim', sit = pose === 'sit';
  const speed = pose === 'run' ? 16 : pose === 'walk' || swim ? 10 : 0;
  const step = sin(t * speed);
  if (kind === 'fish') {
    body.y = .031 * sin(5 * t);
    body.yaw = .231 * sin(8 * t);
    tail.yaw = .627 * sin(8 * t - 1);
    return;
  }
  head.yaw = .241 * sin(2 * t);
  head.pitch = pose === 'eat' ? .96 : .093 * sin(5 * t);
  if (tail) {
    const cat = kind === 'cat';
    tail.pitch = cat ? 1.23 : .628;
    tail.yaw = (cat ? .325 : .898) * sin(t * (cat ? 4 : 12));
    b.tip.pitch = .637 * sin(4 * t);
    body.pitch = sit ? -.363 : 0;
    body.y = sit ? .263 : .36 + .036 * step * step;
    for (const s of sides) {
      for (const f of sides) {
        b['leg' + s + ',' + f].pitch = sit ? (f === 1 ? .363 : -1.552) : s * f * step * .658;
      }
    }
    // The paw moves from its own shoulder joint. Keep the hind paws
    // planted when the animal sits or reaches for food.
    head.roll=0;
    if(b.jaw)b.jaw.pitch=.18+.14*sin(t*8);
    if(performance){
      const {act,t:u}=performance;
      const lift=Math.sin(PI*u)**2,beat=sin(PI*4*u);
      if(act==='snap'||act==='flinch'||act==='ears'){
        const snap=act==='snap';
        const start=snap?0:.28, peak=snap?.19:.43, end=snap?.67:.7;
        const k=Math.max(0,Math.min(1,(u-start)/(peak-start),(end-u)/(end-peak)));
        const hop=k*k*(3-2*k);
        const jab=act==='flinch';
        body.pitch-=(snap?.38:.52)*hop;
        body.y+=hop*(snap?.093:.175);
        head.pitch+=hop*(snap?.56:-.22);
        head.yaw+=hop*(jab?-.89:.13);
        head.roll+=hop*(jab?.32:-.12);
        if(b.jaw)b.jaw.pitch=snap?.88*Math.max(0,1-Math.abs(u-.125)/.125):.37*hop;
        tail.pitch-=.7*lift;
        tail.yaw*=1-lift;
        for(const side of sides)b['leg'+side+',1'].pitch-=(snap?.79:.26)*hop;
      }else if(act==='shake'){
        b['leg-1,1'].pitch-=(1.71+.16*beat)*lift;
        head.roll=.31*lift;
        head.pitch-=.32*lift;
      }else if(act==='nose'){
        head.pitch-=lift*(.37+.12*beat);
        head.roll=.23*lift;
        head.yaw+=.28*beat*lift;
        body.y+=.04*lift;
      }else if(act==='sniff'){
        head.pitch+=lift*(.79+.22*beat);
        body.pitch+=.29*lift;
      }else{
        head.pitch-=.48*lift;
        head.roll=lift*(.32+.34*beat);
        head.yaw+=.52*beat*lift;
        body.y+=lift*(cat?.072:.042);
      }
      tail.yaw+=(cat?.21:.49)*sin(PI*8*u)*lift;
    }
  } else {
    body.y = fly ? .084 * sin(11 * t) : swim ? .027 * sin(4 * t) : .248 + .022 * step * step;
    for (const s of sides) {
      // Tuck the long axis along the flank when perched.
      const wing = b['wing' + s];
      wing.roll = fly ? s * 1.096 * sin(t * 11) : 0;
      wing.pitch = fly ? 0 : 1.49;
      wing.yaw = s * (fly ? .113 : 1.487);
      wing.z = fly ? 0 : .12;
      wing.y = fly ? .069 : .013;
      b['leg' + s].pitch = fly ? 1.221 : .64 * step * s;
    }
  }
}

const signs = {
  surprised: [gold, '11', '11', '11', '11', '00', '11'],
  confused: [0x72e6ff, '01110', '10001', '00001', '00110', '00100', '00000', '00100'],
  angry: [red, '01010', '01010', '10001', '00000', '10001', '01010', '01010'],
  afraid: [0x77dfff, '00100', '00100', '01110', '01110', '11111', '11111', '01110'],
  love: [0xff5c84, '01010', '11111', '11111', '01110', '00100'],
  happy: [gold, '00100', '00100', '01110', '11111', '01110', '00100', '00100'],
  sad: [0x88bdff, '00000', '01010', '00000', '01110', '10001'],
  tired: [white, '11111', '00010', '00100', '01000', '11111'],
};
function badge(r, emotion) {
  const [color, ...lines] = signs[emotion];
  r.joint('sign', null);
  // Paint a dark outline behind each contiguous pixel run.
  for (const border of [true, false]) {
    lines.forEach((line, i) => {
      for (const match of line.matchAll(/1+/g)) {
        const length = match[0].length, size = .062, pad = border ? .046 : 0;
        r.patch(
          (match.index + (length - line.length) / 2) * size,
          ((lines.length - 1) / 2 - i) * size,
          border ? 0 : .009,
          length * size + pad,
          size + .002 + pad,
          border ? ink : color,
        );
      }
    });
  }
  if (emotion === 'surprised' || emotion === 'confused') {
    for (const s of sides) {
      r.patch(s * .246, .089, 0, .142, .046, white, s * .752);
      r.patch(s * .257, -.035, 0, .108, .036, color, s * .264);
    }
  }
}

function shadow(r, size) {
  r.joint('shadow', null);
  for (let i = 0; i < 10; i += 2) {
    const p = (n) => [.51 * size * cos(n * PI / 5), .013, .367 * size * sin(n * PI / 5)];
    r.g.quad([0, .013, 0], p(i), p(i + 1), p(i + 2), 0x594052);
  }
}

const scales = { player: 1, rider: 1, child: .687, fish: 1, dog: 1, cat: .709, bird: .607, gull: 1, duck: .889 };
const aliases = {
  surprise: 'surprised',
  confusion: 'confused',
  anger: 'angry',
  scared: 'afraid',
  fear: 'afraid',
  joy: 'happy',
};
const labels = Object.keys(OUTFIT_OPTIONS);
function outfitIndex(outfit, key) {
  const i = outfit?.[key];
  return Number.isInteger(i) && i >= 0 && i < OUTFIT_OPTIONS[key].length ? i : 0;
}

function build(Geometry, actor, v, detailed, emotion, armed, prop, look) {
  const { kind } = actor, animalKind = wildlife.has(kind);
  const scale = scales[kind] ?? (.92 + .024 * (v % 6));
  const r = rig(Geometry, detailed);
  if (kind !== 'fish') shadow(r, animalKind ? .793 : 1);
  if (animalKind) animal(r, kind, v);
  else {
    const outfit = Object.fromEntries(labels.map((key) => [key, outfitIndex(actor.outfit, key)]));
    if (kind === 'player') outfit.set = actor.outfit?.set;
    human(r, kind, v, outfit, emotion, armed, look, actor.kometLoad, suits[actor.suit]||kometColors,actor.injury,actor.raidOfficer,actor.mask!=null,actor.losses,actor.loot);
    if (actor.cueProp) handheld(r,actor.cueProp);
    else if (prop) heldItem(r, prop);
  }
  if (Object.hasOwn(signs, emotion)&&!actor.raidOfficer) badge(r, emotion);
  const transform = r.bind();
  let spread = 0, lastTime;
  function animate(a, t, camera, poseAge, gait) {
    const age = Math.max(0, a.emotionAge ?? 0);
    let lift = 0;
    if (animalKind) animalPose(r.joints, kind, a.pose, t,a.performance);
    else {
      // A cutaway item replaces the work tool and its joints for this take.
      // Do not pose a removed wrench, spoon or broom while holding the item.
      const base=a.cueProp&&heldProps.has(a.pose)?'idle':a.pose;
      lift = humanPose(r.joints,base,emotion,t,age,a,poseAge,gait);
      if(a.duelPose)a.duelPose(r.joints);
      if(a.pressPose)a.pressPose(r.joints);
      if(a.ridePose)a.ridePose(r.joints);
      if (r.joints.provision) {
        const b = r.joints, raise = a.supplyLift ?? 0;
        const drink = a.supply==='water', wrap = a.supply==='kit';
        const bite = a.supply==='meal' ? .078 * raise * sin((a.supplyPhase ?? 0) * 24) : 0;
        b.arm1.pitch = -.4 - (wrap ? .29 : .79) * raise;
        b.arm1.roll = -.1 - (wrap ? .19 : .035) * raise;
        b.elbow1.pitch = -.78 - (wrap ? .4 : .92) * raise + bite;
        b.provision.pitch = 1.26 + (drink ? .92 : .18) * raise;
        b.head.pitch += (drink ? -.25 : wrap ? .22 : .08) * raise;
        if (wrap && raise > 0) {
          b['arm-1'].pitch += (-.48 - b['arm-1'].pitch) * raise;
          b['arm-1'].roll += (.29 - b['arm-1'].roll) * raise;
          b['elbow-1'].pitch += (-1.23 - b['elbow-1'].pitch) * raise;
        }
      }
      if(r.joints.mask){
        const b=r.joints,phase=a.mask;
        const u=Math.min(1,Math.max(0,(phase-.25)/.4)),pull=u*u*(3-2*u);
        const lift=a.unmask??0;
        const raise=Math.min(1,lift*2);
        const fold=Math.max(0,lift*2-1);
        b.underHood.fold=lift===0?0:Math.min(1,lift*2.1);
        b.hood.pitch=-.84*raise-1.32*fold;
        b.hood.y=.13*raise-.52*fold;
        b.hood.z=-.22*raise-.045*fold;
        b.hood.x=-.16*raise-.09*fold;
        b.hood.fold=1-.18*raise-.82*fold;
        b.mask.y=-.217*(1-pull)+.20*raise;
        if(phase<1){
          const f=Math.min(1,phase/.25,(1-phase)/.29),reach=f*f*(3-2*f);
          b.head.pitch+=reach*(.26-.25*pull);
          for(const s of sides){
            const arm=b['arm'+s],fore=b['elbow'+s];
            arm.pitch+=( -1.15-pull*.64-arm.pitch)*reach;
            arm.roll+=(-s*.22-arm.roll)*reach;
            fore.pitch+=(-1.91+.17*pull-fore.pitch)*reach;
            fore.roll-=s*.15*reach;
          }
        }
      }
    }
    if (look === 'komet') {
      const extent = a.pose === 'glide' ? 1 : a.pose === 'sail' ? .89 : a.pose === 'land' ? .21 : 0;
      const amount = lastTime === undefined || t < lastTime ? 1 : 1 - Math.exp(-14 * (t - lastTime));
      spread += (extent - spread) * amount;
      lastTime = t;
      kometPose(r.joints, a, t, poseAge, spread);
    }
    const sign = r.joints.sign;
    if (sign) {
      sign.y = (animalKind
        ? 1.11
        : a.pose === 'down'
        ? .846
        : a.pose === 'swim'
        ? 1.072
        : a.pose === 'sit'
        ? 2.093
        : 2.397) +
        lift + .048 * sin(8 * age) + .105 * sin(min(1, age * 3.5) * PI);
      const dx = camera.x - a.x, dz = camera.z - a.z;
      sign.yaw = Math.atan2(dx, dz) - (a.heading ?? 0);
      sign.pitch = -Math.atan2((camera.y ?? 3) - (a.y ?? 0) - sign.y * scale, Math.hypot(dx, dz));
      sign.roll = .12 * sin(9 * age);
    }
    if(r.joints.muzzle){
      r.joints.elbow1.barrelDrop=Number.isFinite(a.aimDrop)?
        a.aimDrop-(a.recoil||0)*(a.gameGear==='mg'?.038:.076):null;
      r.joints.elbow1.barrelBank=(a.bank||0)*PI/180;
    }
    const shadow = r.joints.shadow;
    const airborne = a.pose === 'jump' && a.jumpY > 0;
    if (shadow) shadow.y = airborne && !a.contactShadow ? -a.jumpY / scale : 0;
    transform();
    if(a.pose==='down'&&a.adult===true&&!animalKind){
      // Soft ground contact for extremities and accessories. Moving the
      // root upward to compensate would make the back hover over the road.
      const positions=r.g.positions;
      for(let i=(shadow?.end||0)+1;i<positions.length;i+=3){
        if(positions[i]<-.034)positions[i]=-.034;
      }
    }
    // A floating reaction sprite would cover a close-up. Flatten its own
    // vertex runs, preserving the facial expression and cached actor mesh.
    // A downed character can keep closed eyes long after the impact ends.
    // Reserve the sleep badge for genuine sleep and tired conversations.
    if (sign && (a.performance || a.cabinDuck || a.speechBubble || (a.pose==='down'&&emotion==='tired'))) {
      r.g.positions.fill(0, sign.start, sign.end);
    }
    // Collapse only the shadow fan for airborne poses. Keep the mesh alive
    // across jump, climb, swim and landing, including repeated short hops.
    if (shadow && a.groundShadow) {
      // The encounter draws the contact shadow on the ground independently
      // of the actor. A fan parented to a somersault would circle the feet.
      r.g.positions.fill(0,shadow.start,shadow.end);
    } else if (shadow && a.contactShadow) {
      // Undo the rig's pitch and bank on the shadow only. The fan stays
      // beneath the hips even when the actor is upside down in a roll.
      const pitch=(a.tilt||0)*PI/180,bank=(a.bank||0)*PI/180;
      const cp=cos(pitch),sp=sin(pitch),cb=cos(bank),sb=sin(bank);
      const {lift,offset}=a.contactShadow;
      const size=1/(1+.45*(a.jumpY||0)),p=r.g.positions;
      for(let i=shadow.start;i<shadow.end;i+=3){
        const x=p[i]*size,y=p[i+1]-lift/scale,z=p[i+2]*size+offset/scale;
        const h=cb*y-sb*x;
        p[i]=cb*x+sb*y;
        p[i+1]=cp*h+sp*z;
        p[i+2]=cp*z-sp*h;
      }
    } else if (airborne && shadow) {
      const size = 1 / (1 + .45 * a.jumpY);
      for (let i = 0; i < shadow.end; i += 3) {
        r.g.positions[i] *= size;
        r.g.positions[i + 2] *= size;
      }
    } else if (shadow && (noShadow.has(a.pose) || a.cabinDuck>.68)) r.g.positions.fill(0, 0, shadow.end);
  }
  return { geometry: r.g, animate, scale, tetherJoint: r.joints.kometTether, muzzleJoint:r.joints.muzzle };
}

// Test before posing and uploading vertices. The renderer's own frustum test
// happens later. The padded sphere covers the actor, limbs and carried gear
// so the complete pose is ready before a silhouette enters the shot.
export function castFrustum(lens, aspect) {
  const v = Math.tan(lens.camera.fov * PI / 360), h = v * aspect;
  const margin = 3.25;
  return { forward: lens.forward, right: lens.right, up: lens.up, h, v, margin,
    padX: margin * Math.hypot(1,h), padY: margin * Math.hypot(1,v) };
}
function offscreen(view, eye, a) {
  const x = a.x - eye.x, y = (a.y ?? 0) + .94 - eye.y, z = a.z - eye.z;
  const { forward: f, right: r, up: u } = view;
  const depth = x*f.x + y*f.y + z*f.z;
  return depth < -view.margin ||
    abs(x*r.x + y*r.y + z*r.z) > depth*view.h + view.padX ||
    abs(x*u.x + y*u.y + z*u.z) > depth*view.v + view.padY;
}

// The scope can stay up after a contract ends. Keep a fallen subject and
// the active rescue visible without extending the entire crowd's draw range.
export function priorityFigure(actor, scoped) {
  if (actor.contractKind === 'target') return true;
  if (!scoped) return false;
  return actor.injuredAt != null || !!(actor.responder && (actor.kind === 'medic' || actor.stretcher));
}

// Ground-level origins. Heading zero faces +Z. Time and emotionAge in seconds.
// Supplying the visible actors each frame also retires absent actors' meshes.
const noShadow = new Set(['jump', 'fly', 'swim', 'climb', 'skate', 'ride', 'bike', 'helm', 'motor', 'patient', 'sleep', ...kometFlight]);
export function createCast(pc, app, root, material, Geometry) {
  const active = new Map();
  let frame = 0;
  function update(actors, time, camera, view, scoped = false) {
    frame++;
    for (const a of actors) {
      const previous = active.get(a.id);
      const distance2 = (camera.x - a.x) ** 2 + (camera.z - a.z) ** 2;
      const hero = a.kind === 'player';
      const paced = hero || a.sentry != null || a.tycoon;
      const priority = priorityFigure(a, scoped);
      if (!hero && distance2 > (priority?195:65) ** 2) continue;
      if (view && !hero && !a.performance && offscreen(view, camera, a)) {
        if (previous) {
          // Preserve the rig across a pan. Retirement still follows the
          // simulation's actor set and the usual distance limit.
          previous.frame = frame;
          if (!previous.culled) previous.entity.enabled = false;
          previous.culled = true;
        }
        continue;
      }
      const detailed = hero || priority || distance2 < (previous?.detailed ? 20 : 17) ** 2;
      const emotion = aliases[a.emotion] ?? a.emotion ?? 'neutral';
      const aim = (a.pose==='aim'||a.pose==='shoot'||(a.pose==='jump'&&!!a.dive)||(a.raidOfficer&&a.pose==='run')) && a.kind!=='child';
      const armed = aim && !a.cueProp && (['compact','sniper','mg'].includes(a.gameGear)?a.gameGear:a.gameGear == null || a.gameGear === 'pistol');
      const prop = a.cueProp?'cue:'+a.cueProp:aim && Object.hasOwn(canisters, a.gameGear) ? a.gameGear : a.supply ||
        (a.stretcher && a.pose === 'patient' ? (a.airlift ? 'sling' : 'stretcher') : heldProps.has(a.pose) ? a.pose : '');
      const look = wardrobe(a);
      const kometLoad = look === 'komet' ? a.kometLoad : undefined;
      const v = Math.abs(Math.trunc(a.variant ?? 0));
      let outfit = 0;
      if (hero) { for (const k of labels) outfit = outfit * 10 + outfitIndex(a.outfit, k); }
      let entry = previous;
      const fresh = !previous || previous.kind !== a.kind || previous.variant !== v ||
        previous.detailed !== detailed || previous.look !== look || previous.set !== a.outfit?.set ||
        previous.emotion !== emotion || previous.armed !== armed || previous.outfit !== outfit || previous.prop !== prop ||
        previous.kometLoad !== kometLoad || previous.suit!==a.suit || previous.injury!==a.injury ||
        previous.masked!==(a.mask!=null)||previous.losses!==a.losses||previous.loot!==a.loot;
      if (fresh) {
        previous?.entity.destroy();
        entry = build(Geometry, a, v, detailed, emotion, armed, prop, look);
        Object.assign(entry, { kind: a.kind, variant: v, emotion, armed, outfit, prop, look, kometLoad, suit:a.suit });
        entry.detailed = detailed;
        entry.set = a.outfit?.set;
        entry.injury=a.injury;
        entry.losses=a.losses;
        entry.masked=a.mask!=null;
        entry.loot=a.loot;
        if (paced) entry.gait = previous?.gait ?? { phase: 0, weight: 0, run: 0, direction: 1 };
        active.set(a.id, entry);
      }
      const dt = previous && time >= previous.frameTime ? min(.15,time - previous.frameTime) : 0;
      const heading = a.heading ?? 0;
      const onFoot = hero && !a.seated && !a.cabinDuck && !a.performance &&
        (a.pose === 'idle' || a.pose === 'walk' || a.pose === 'run');
      const delta = onFoot && previous?.onFoot && dt > 0 ? wrapView(heading - previous.heading) : 0;
      entry.heading = heading - delta*Math.exp(-21*dt);
      entry.onFoot = onFoot;
      entry.frameTime = time;
      if (paced) stepGait(entry.gait,a,dt);
      const resting = emotion === 'neutral' && (a.pose === 'idle' || a.pose === 'sit');
      const staticBody=a.fatal&&a.pose==='down'&&!a.performance&&time-a.injuredAt>1.1&&
        (a.impactAge==null||a.impactAge>.51);
      const speaking=detailed&&a.speechLevel>0;
      const interval = staticBody&&entry.staticBody?Infinity:a.performance || a.counter || a.duelPose || speaking || entry.speaking ? 0 : hero
        ? resting ? 1 / 30 : 0
        : detailed
        ? resting ? 1 / 15 : 1 / 30
        : distance2 < 35 ** 2
        ? 1 / 14
        : Math.min(1 / 7, (a.gestureDuration || GESTURE_DURATION[a.pose] || 1) / 4);
      const newGesture = Number.isFinite(a.gestureAt) && entry.gestureAt !== a.gestureAt;
      if (fresh || entry.culled || newGesture || entry.pose !== a.pose || time < entry.time || time - entry.time >= interval - .0001) {
        if(newGesture || !previous || previous.pose!==a.pose || previous.time>time) {
          entry.poseSince = newGesture ? a.gestureAt : a.pose==='down' && Number.isFinite(a.injuredAt) ? a.injuredAt : time;
        } else entry.poseSince=previous.poseSince;
        entry.gestureAt = a.gestureAt;
        entry.animate(a, time + (hero ? 0 : v % 73 * .417), camera,max(0,time-entry.poseSince),entry.gait);
        if (fresh) {
          entry.entity = entry.geometry.render(pc, app, root, 'Cast ' + a.id, material);
          entry.entity.setLocalScale(entry.scale, entry.scale, entry.scale);
          entry.mesh = entry.entity.render.meshInstances[0].mesh;
        } else {
          entry.mesh.setPositions(entry.geometry.positions);
          entry.mesh.update();
        }
        entry.time = time;
        entry.pose = a.pose;
        entry.staticBody=staticBody;
        entry.speaking=speaking;
      }
      entry.entity.setLocalPosition(a.x, a.y ?? 0, a.z);
      entry.entity.setLocalEulerAngles(0, entry.heading * 180 / PI, 0);
      if (a.tilt || a.bank) entry.entity.rotateLocal(a.tilt || 0, 0, a.bank || 0);
      if (entry.culled) {
        entry.entity.enabled = true;
        entry.culled = false;
      }
      if (entry.tetherJoint || entry.muzzleJoint) {
        // Both hand sockets follow the posed wrist. Heading zero faces +Z.
        const { m } = entry.tetherJoint || entry.muzzleJoint;
        const heading = entry.heading, bank = (a.bank||0)*PI/180;
        const x = (m[3]*cos(bank)-m[7]*sin(bank))*entry.scale, z = m[11] * entry.scale;
        const socket = entry.tetherJoint ? (entry.socket ??= {}) : (entry.muzzle ??= {});
        socket.x = a.x + x * cos(heading) + z * sin(heading);
        socket.y = (a.y ?? 0) + (m[3]*sin(bank)+m[7]*cos(bank))*entry.scale;
        socket.z = a.z + z * cos(heading) - x * sin(heading);
      }
      entry.frame = frame;
    }
    for (const [id, entry] of active) {
      if (entry.frame !== frame) {
        entry.entity.destroy();
        active.delete(id);
      }
    }
  }
  function destroy() {
    for (const entry of active.values()) entry.entity.destroy();
    active.clear();
  }
  // The close combat camera uses the same rigs in a separate local frame.
  // Keep the world instances alive and restore exactly the previous cast.
  function standAside(site,opponent) {
    const paused=[];
    for(const [id,{entity}] of active) {
      if(!entity.enabled)continue;
      const p=entity.getPosition();
      if(id!=='hero' && id!==opponent && Math.hypot(p.x-site.x,p.z-site.z)>6.5)continue;
      paused.push(entity);
      entity.enabled=false;
    }
    return ()=>{for(const entity of paused)entity.enabled=true;};
  }
  return { update, destroy, standAside, kometSocket: () => active.get('hero')?.socket ?? null,
    muzzle:()=>active.get('hero')?.muzzle??null };
}
