// Original geometric line icons. Keep every button's accessible label in the DOM.
const icons = {
  padlock: 'M5 10h14v11H5zM8 10V7a4 4 0 1 1 8 0v3M12 14v3',
  trust: 'M12 21 3 12a5.2 5.2 0 0 1 7.5-7.2L12 6.4l1.5-1.6A5.2 5.2 0 0 1 21 12zM9 12h6m-3-3v6',
  answer: 'M7 3H4a2 2 0 0 0-2 2c0 9.4 7.6 17 17 17a2 2 0 0 0 2-2v-3l-5-2-2 2q-5-2-7-7l2-2z',
  gear: 'M9.5 2h5l.6 2.8 2 .9 2.4-1.3 2.4 4.2-2.1 1.9v3l2.1 1.9-2.4 4.2-2.4-1.3-2 .9-.6 2.8h-5l-.6-2.8-2-.9-2.4 1.3-2.4-4.2 2.1-1.9v-3L2.1 8.6l2.4-4.2 2.4 1.3 2-.9zM15.5 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0z',
  reset: 'M3 5v6h6M3.4 10a9 9 0 1 1 1.8 8',
  check: 'M4 12l5 5L20 6',
  anchor: 'M12 8a3 3 0 1 1 0-6 3 3 0 0 1 0 6zm0 0v13M8 11h8m-13 2q1 8 9 8t9-8m-3 2 3-2 1 4M6 15l-3-2-1 4',
  radio: 'M4 7h16q2 0 2 2v10q0 2-2 2H4q-2 0-2-2V9q0-2 2-2zm0 0 14-5M6 11h12m-4-1v2m-8 4h4m-4 2h4m7-4a2.5 2.5 0 1 0 0 5 2.5 2.5 0 1 0 0-5z',
  back: 'M20 12H4m7-7-7 7 7 7',
  next: 'M4 12h16M13 5l7 7-7 7',
  up: 'M12 20V4m-7 7 7-7 7 7', down: 'M12 4v16m-7-7 7 7 7-7',
  close: 'm6 6 12 12M18 6 6 18',
  shield: 'M12 2 4 5v6c0 6 5 9 8 11 3-2 8-5 8-11V5zM8 12l3 3 5-6',
  drop: 'M12 2C9 7 5 10 5 15a7 7 0 1 0 14 0c0-5-4-8-7-13zm-3 13q0 2 2 3',
  display: 'M3 4h18v13H3zM8 21h8m-4-4v4M6 7h4',
  listen: 'M4 9h4l5-4v14l-5-4H4zM16 9q3 3 0 6M18 6q6 6 0 12',
  camera: 'M3 7h5l2-3h4l2 3h5v13H3zM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0Z',
  map: 'M2 5l7-2 6 2 7-2v16l-7 2-6-2-7 2zm7-2v16m6-14v16',
  pin: 'M12 22c-3-4-8-9-8-13a8 8 0 1 1 16 0c0 4-5 9-8 13ZM15 9a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z',
  flag: 'M5 22V3c5-4 10 4 16 0v11c-6 4-11-4-16 0',
  phone: 'M7 2h10q2 0 2 2v16q0 2-2 2H7q-2 0-2-2V4q0-2 2-2ZM10 5h4m-3 14h2',
  chat: 'M5 4h14q3 0 3 3v8q0 3-3 3h-9l-6 4v-4q-2 0-2-3V7q0-3 3-3ZM7 11h.1m4.9 0h.1m4.9 0h.1',
  contacts: 'M15 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM3 21v-3q0-4 5-4h6q5 0 5 4v3m-2-18q6 4 0 8m2 3q3 1 3 6',
  food: 'M3 5q9-5 18 0L12 22zM5 9q7-4 14 0M10 12h1m3-2v1',
  ticket: 'M2 5h20v5a2 2 0 1 0 0 4v5H2v-5a2 2 0 1 0 0-4zM15 6v2m0 3v2m0 3v2',
  bag: 'M5 7h14v14H5zM9 7V4q0-2 3-2t3 2v3m-8 6h10m-6 0v2h2v-2M5 11H2v7h3m14-7h3v7h-3',
  shirt: 'M8 3 2 6l2 6 3-1v10h10V11l3 1 2-6-6-3q-4 5-8 0Z',
  house: 'M2 11 12 2l10 9m-17-2v12h5v-7h4v7h5V9',
  car: 'M3 11 5 5h14l2 6v8H3zm0 0h18M6 15h2m8 0h2M5 19v2m14-2v2',
  bus: 'M5 19V6Q5 3 9 3h6q4 0 4 3v13H5Zm0-12h14M5 13h14M8 16h1m6 0h1M7 19v2m10-2v2',
  save: 'M4 3h13l4 4v14H3V3zm3 0v6h9V3M7 21v-8h10v8',
  controls: 'M3 6h7m4 0h7M3 18h11m4 0h3M3 12h3m4 0h11M10 4h4v4h-4zM6 10h4v4H6zm8 6h4v4h-4z',
  sun: 'M7 14a5 5 0 1 1 10 0M2 15h20M5 19h14M12 2v3M3 5l3 3m12 0 3-3M1 11h2m18 0h2',
  moon: 'M21 14A9 9 0 0 1 10 3a9 9 0 1 0 11 11Z',
  snow: 'M12 2v20M3 7l18 10M3 17 21 7M9 4l3 3 3-3M9 20l3-3 3 3M3 10l4-1-1-4M21 14l-4 1 1 4M6 19l1-4-4-1M18 5l-1 4 4 1',
  cloud: 'M6 18a4 4 0 0 1-1-8 7 7 0 0 1 13 1 3.5 3.5 0 1 1 0 7Z',
  rain: 'M5 14a4 4 0 0 1 0-8q6-8 13 0a4 4 0 0 1 1 8ZM7 17l-1 3m6-3-1 4m6-4-1 3',
  run: 'M17 4a2 2 0 1 1-4 0 2 2 0 1 1 4 0ZM5 10l4-3 4 1 3 4 4-1m-7-3-3 6 5 2 2 6m-7-8-3 4H2',
  jump: 'M13 5a2 2 0 1 1-4 0 2 2 0 1 1 4 0ZM3 8l5 2 4-1 6-6m-7 6 2 5 5-1 2 4m-7-3-2 5-5 2',
  stop: 'M8 3h8l5 5v8l-5 5H8l-5-5V8Zm2 5v8m4-8v8',
  lights: 'M13 5a7 7 0 0 1 0 14h-2V5zm-6 2-5 2m5 2-5 2m5 2-5 2',
  horn: 'M3 10h5l8-5v14l-8-5H3zM19 8q5 4 0 8',
  aim: 'M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0ZM12 1v6m0 10v6M1 12h6m10 0h6',
  fire: 'M12 2 9 8 4 6l2 5-4 4 6 1 1 6 4-5 6 4-1-6 5-3-6-2 1-6-4 4z',
  add: 'M12 4v16M4 12h16', minus: 'M4 12h16',
  book: 'M3 4q6-2 9 1 3-3 9-1v16q-6-2-9 1-3-3-9-1zM12 5v16'
};

const ns = 'http://www.w3.org/2000/svg';
function svgNode(tag, attributes) {
  const node = document.createElementNS(ns, tag);
  for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, value);
  return node;
}

export function icon(name) {
  const svg = svgNode('svg', { viewBox: '0 0 24 24', class: 'icon', 'aria-hidden': true, fill: 'none', stroke: 'currentColor',
    'stroke-linejoin': 'round', 'stroke-linecap': 'round' });
  svg.append(svgNode('path', { d: icons[name] || icons.pin }));
  return svg;
}

// Draw the two rows as paths, keeping the same chunky lettering on iOS and desktop.
const letters = {
  A: '011110/111111/110011/110011/111111/111111/110011/110011/110011',
  B: '111110/111111/110011/110011/111110/110011/110011/111111/111110',
  C: '011111/111111/110000/110000/110000/110000/110000/111111/011111',
  D: '111110/111111/110011/110011/110011/110011/110011/111111/111110',
  E: '111111/111111/110000/110000/111110/110000/110000/111111/111111',
  F: '111111/111111/110000/110000/111110/111110/110000/110000/110000',
  H: '110011/110011/110011/110011/111111/111111/110011/110011/110011',
  I: '1111/1111/0110/0110/0110/0110/0110/1111/1111',
  K: '110011/110011/110011/110110/111100/111110/110011/110011/110011',
  L: '11000/11000/11000/11000/11000/11000/11000/11111/11111',
  N: '1100011/1110011/1110011/1111011/1101111/1101111/1100111/1100111/1100011',
  O: '011110/111111/110011/110011/110011/110011/110011/111111/011110',
  R: '111110/111111/110011/110011/111111/111110/110110/110011/110011',
  S: '011110/111111/110011/110000/011110/000011/110011/111111/011110',
  T: '111111/111111/001100/001100/001100/001100/001100/001100/001100',
  U: '110011/110011/110011/110011/110011/110011/110011/111111/011110',
  W: '110000011/110000011/110000011/110010011/110111011/110111011/111111111/011101110/011000110'
};

function lettering(text, y, height, spacing, color, shade) {
  let x = 0, path = '';
  for (const ch of text) {
    if (ch === ' ') { x += 3 + spacing; continue; }
    const rows = letters[ch].split('/');
    rows.forEach((row, j) => {
      for (const run of row.matchAll(/1+/g)) {
        const n = run[0].length;
        path += 'M' + (x + run.index) + ' ' + j + 'h' + n + 'v1h-' + n + 'z';
      }
    });
    x += rows[0].length + spacing;
  }
  const line = svgNode('g', { transform: 'translate(7 ' + y + ') scale(' + (358 / (x - spacing)) + ' ' + (height / 9) + ')' });
  for (const [dy, fill, stroke] of [[.85, '#0b0c22', 1.12], [0, '#0b0c22', 1.12], [.74, shade, 0], [0, color, 0]]) {
    line.append(svgNode('path', { d: path, transform: 'translate(0 ' + dy + ')', fill,
      stroke: stroke ? fill : 'none', 'stroke-width': stroke }));
  }
  return line;
}

export function decorate() {
  for (const element of document.querySelectorAll('[data-icon]')) element.prepend(icon(element.dataset.icon));
  const logo = svgNode('svg', { viewBox: '0 0 372 118', class: 'logo', 'aria-hidden': true });
  logo.append(lettering('SIEBEN DOLLAR', 7, 64, 1, '#fff0ce', '#d24b40'),
    lettering('FLUCHT AUS WESTKAI', 84, 25, 2, '#ffbf42', '#c86336'));
  document.getElementById('title').replaceChildren(logo);
  document.getElementById('film-title')?.replaceChildren(logo.cloneNode(true));
}
