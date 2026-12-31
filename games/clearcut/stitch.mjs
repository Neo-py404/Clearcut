// Each pattern visits all nine scraps once. The spool sits left of the first
// square and the needle to the right of the last. Directions run clockwise.
const patterns = [
  '012543678', '630125478', '014367852', '630147852',
  '036785412', '678543012', '036741258', '674301258'
];
const compass = ['oben', 'rechts', 'unten', 'links'];
const steps = [-3, 1, 3, -1];
const taps = tile => (tile.period - tile.turn) % tile.period;

export function stitchPuzzle(wins = 0) {
  const round = Number.isSafeInteger(wins) && wins >= 0 ? wins : 0;
  const route = Array.from(patterns[round % patterns.length], Number);
  const tiles = [];
  let seed = (round ^ 0x7a2be5) >>> 0;
  for (const [i, at] of route.entries()) {
    const from = i === 0 ? 3 : steps.indexOf(route[i - 1] - at);
    const to = i === 8 ? 1 : steps.indexOf(route[i + 1] - at);
    const period = Math.abs(from - to) === 2 ? 2 : 4;
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    // Rotate at least the first and last scraps. The first quilt only
    // needs single turns, then corners can start in any orientation.
    const turn = (i === 0 || i === 8 || (seed >>> 16) % 4 !== 0)
      ? period - 1 - (round ? (seed >>> 8) % (period - 1) : 0) : 0;
    tiles[at] = { from, to, period, turn };
  }
  return { tiles, route, solutionTurns: tiles.map(taps) };
}

function ports(tile) {
  return [(tile.from + tile.turn) % 4, (tile.to + tile.turn) % 4];
}

// Trace the visible seam, not the tap count. A short cut to the needle
// leaves loose ends in the quilt and cannot complete a pattern.
function trace({ tiles, route }) {
  const sewn = new Set();
  let at = route[0], incoming = 3;
  while (!sewn.has(at)) {
    const [a, b] = ports(tiles[at]);
    if (a !== incoming && b !== incoming) break;
    sewn.add(at);
    const out = a === incoming ? b : a;
    if (out === 1 && at === route[8] && sewn.size === 9) return { sewn, done: true };
    const next = at + steps[out];
    if (!tiles[next] || Math.abs(next % 3 - at % 3) === 2) break;
    at = next;
    incoming = (out + 2) % 4;
  }
  return { sewn, done: false };
}

function element(parent, tag, className, text = '') {
  const node = parent.ownerDocument.createElement(tag);
  node.className = className;
  node.textContent = text;
  if (tag === 'button') node.type = 'button';
  parent.append(node);
  return node;
}

function vector(parent, tag, attrs) {
  const node = parent.ownerDocument.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
  parent.append(node);
  return node;
}

function anchor(board, index, start) {
  const icon = element(board, 'span', 'stitch-anchor');
  icon.style.gridArea = (Math.floor(index / 3) + 1) + ' / ' + (start ? 1 : 5);
  icon.setAttribute('role', 'img');
  icon.setAttribute('aria-label', (start ? 'Spule links' : 'Nadel rechts') + ', Reihe ' + (1 + Math.floor(index / 3)));
  const svg = vector(icon, 'svg', { viewBox: '0 0 50 80', 'aria-hidden': true });
  if (start) {
    vector(svg, 'path', { d: 'M24 40H50', stroke: '#ffdb79', 'stroke-width': 5 });
    vector(svg, 'rect', { x: 9, y: 20, width: 26, height: 40, fill: '#da8843' });
    for (let i = 0; i < 6; i++) vector(svg, 'path', {
      d: 'M10 ' + (26 + i * 6) + 'l24 -4', stroke: '#ffe48b', 'stroke-width': 4
    });
    for (const y of [13, 58]) vector(svg, 'rect', { x: 4, y, width: 36, height: 9, rx: 3, fill: '#ffb9a6' });
  } else {
    vector(svg, 'path', { d: 'M19 39C8 22 33 14 31 35L25 77Z M21 33Q24 20 27 33L24 40Z',
      fill: '#def4f4', 'fill-rule': 'evenodd' });
    vector(svg, 'path', { d: 'M0 40Q9 40 20 33T43 40', stroke: '#ffdb79', 'stroke-width': 4, fill: 'none' });
  }
}

export function mountStitch(container, { wins, complete }) {
  const puzzle = stitchPuzzle(wins);
  const { route, tiles } = puzzle;
  const root = element(container, 'section', 'rosa-stitch');
  root.setAttribute('aria-label', 'Rosas Nähatelier');
  element(root, 'p', 'stitch-guide', 'Dreh die Stoffstücke, bis der goldene Faden durch alle neun Felder von der Spule zur Nadel läuft.');
  const board = element(root, 'div', 'stitch-board');
  anchor(board, route[0], true);
  anchor(board, route[8], false);
  const actions = element(root, 'div', 'stitch-actions');
  const count = element(actions, 'strong', 'stitch-count');
  const hint = element(actions, 'button', 'stitch-hint', 'Tipp');
  const message = element(root, 'p', 'stitch-message');
  message.setAttribute('role', 'status');
  let moves = 0, suggested = null, finished = false;
  const cleanups = [];
  function listen(node, event, fn) {
    node.addEventListener(event, fn);
    cleanups.push(() => node.removeEventListener(event, fn));
  }
  const cells = tiles.map((tile, index) => {
    const cell = element(board, 'button', 'stitch-scrap');
    cell.dataset.tile = String(index);
    cell.style.gridArea = (Math.floor(index / 3) + 1) + ' / ' + (2 + index % 3);
    const svg = vector(cell, 'svg', { viewBox: '0 0 100 100', 'aria-hidden': true });
    const path = tile.period === 2 ? 'M50 0V100' : 'M50 0V18Q50 50 82 50H100';
    for (const layer of ['shadow', 'cord', 'silk']) vector(svg, 'path', { d: path, class: 'stitch-' + layer });
    listen(cell, 'click', () => {
      if (finished) return;
      tile.turn = (tile.turn + 1) % tile.period;
      svg.style.transform = 'rotate(' + (cells[index].degrees += 90) + 'deg)';
      moves++;
      suggested = null;
      refresh();
    });
    listen(cell, 'keydown', event => {
      const dir = ['ArrowUp', 'ArrowRight', 'ArrowDown', 'ArrowLeft'].indexOf(event.key);
      if (dir < 0 || finished) return;
      event.preventDefault();
      const next = index + steps[dir];
      if (cells[next] && Math.abs(next % 3 - index % 3) < 2) cells[next].cell.focus();
    });
    const [a, b] = ports(tile);
    const degrees = ((a + 1) % 4 === b || tile.period === 2 ? a : b) * 90;
    svg.style.transform = 'rotate(' + degrees + 'deg)';
    return { cell, degrees };
  });

  function refresh() {
    const { sewn, done } = trace(puzzle);
    count.textContent = moves + (moves === 1 ? ' Drehung' : ' Drehungen') + ' · ' + sewn.size + '/9';
    message.textContent = done ? 'Die Naht hält!' : 'Tippen oder mit Pfeiltasten und Enter spielen.';
    cells.forEach(({ cell }, i) => {
      const [a, b] = ports(tiles[i]);
      cell.classList.toggle('is-sewn', sewn.has(i));
      cell.classList.remove('is-suggested');
      cell.setAttribute('aria-label', 'Feld ' + (i + 1) + ', ' + compass[a] + ' und ' + compass[b]
        + (sewn.has(i) ? ', verbunden' : '') + ', rechts drehen');
    });
    if (done) {
      finished = true;
      complete({ moves, text: 'Lueg, wie schön der Faden läuft! Aus neun Resten hast du ein ganzes Stück gemacht.' });
    }
  }

  listen(hint, 'click', () => {
    if (finished) return;
    const index = route.find(i => taps(tiles[i]));
    const number = index + 1;
    const turns = ['', 'einmal', 'zweimal', 'dreimal'][taps(tiles[index])];
    message.textContent = suggested === index ? 'Dreh Feld ' + number + ' noch ' + turns + ' nach rechts.'
      : 'Schau dir Feld ' + number + ' an. Noch ein Tipp verrät die Drehung.';
    suggested = index;
    cells[index].cell.classList.add('is-suggested');
  });
  refresh();
  return () => {
    finished = true;
    for (const remove of cleanups) remove();
    root.remove();
  };
}
