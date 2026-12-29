const size = 5;
const row = i => Math.floor(i / size);
const col = i => i % size;
const square = i => 'ABCDE'[col(i)] + (size - row(i));
const cells = Array.from({ length: size * size }, (_, i) => i);
const adjacent = (a, b) => Math.max(Math.abs(row(a) - row(b)), Math.abs(col(a) - col(b))) === 1;
const aligned = (a, b) => row(a) === row(b) || col(a) === col(b);
const between = (a, b, p) => aligned(a, p) && aligned(p, b) && Math.min(a, b) < p && p < Math.max(a, b);

// After a reply the black king's original square is empty. A captured rook
// cannot defend its own square, but the white king can still protect it.
export function chessMove({ whiteKing, blackKing, rook }, to) {
  if (!Number.isInteger(to) || to < 0 || to >= cells.length || to === rook) {
    return { legal: false, text: 'Der Turm ist bereit. Wähle sein Zielfeld.' };
  }
  if (to === blackKing || to === whiteKing) {
    return { legal: false, text: 'Beide Könige bleiben auf dem Brett. Gib Schach, ohne den König zu schlagen.' };
  }
  if (!aligned(rook, to)) return { legal: false, text: 'Der Turm zieht nur waagrecht oder senkrecht.' };
  if (between(rook, to, whiteKing) || between(rook, to, blackKing)) {
    return { legal: false, text: 'Ein König steht im Weg. Der Turm darf nicht über ihn springen.' };
  }
  const attacks = p => p !== to && aligned(to, p) && !between(to, p, whiteKing);
  const check = attacks(blackKing);
  const escapes = cells.filter(p => adjacent(blackKing, p) && p !== whiteKing && !adjacent(whiteKing, p) && !attacks(p));
  const mate = check && !escapes.length;
  let text;
  if (mate) text = 'Schachmatt! Der Turm gibt Schach und dein König sperrt den Ausweg.';
  else if (!check) text = escapes.length ? 'Von ' + square(to) + ' aus gibt dein Turm kein Schach.' : 'Patt! Schwarz kann nicht ziehen, steht aber auch nicht im Schach.';
  else if (escapes.includes(to)) text = 'Schach, aber mein König kann deinen Turm auf ' + square(to) + ' schlagen.';
  else text = 'Schach, aber mein König kann nach ' + square(escapes[0]) + ' ausweichen.';
  return { legal: true, check, mate, escapes, text };
}

// Each card starts with Black on the top edge. Turn the table between
// visits and mirror the second round so that the mating line changes sides.
const cards = [
  // Black king, white king, rook
  [0, 11, 24], [2, 12, 15], [1, 11, 13], [0, 10, 17],
  [1, 11, 24], [0, 11, 8], [2, 12, 9], [0, 10, 23],
  [0, 11, 12], [1, 11, 19], [0, 10, 14], [0, 11, 18]
];

export function chessPuzzle(wins = 0) {
  const round = Number.isSafeInteger(wins) && wins >= 0 ? wins : 0;
  const cycle = Math.floor(round / cards.length);
  const turns = (round + cycle) % 4;
  const [blackKing, whiteKing, rook] = cards[round % cards.length].map(index => {
    let x = col(index), y = row(index);
    if (cycle % 8 >= 4) x = size - 1 - x;
    for (let i = 0; i < turns; i++) [x, y] = [size - 1 - y, x];
    return y * size + x;
  });
  const board = { size, whiteKing, blackKing, rook };
  const solutionIndex = cells.find(i => chessMove(board, i).mate);
  return { ...board, solutionIndex };
}

function element(tag, style, text) {
  const node = document.createElement(tag);
  node.className = 'toni-' + style;
  if (text) node.textContent = text;
  return node;
}

function cap(piece) {
  const node = element('span', 'cap');
  node.dataset.piece = piece;
  node.setAttribute('aria-hidden', 'true');
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  const shape = document.createElementNS(svg.namespaceURI, 'path');
  svg.setAttribute('viewBox', '0 0 16 16');
  shape.setAttribute('fill', 'currentColor');
  shape.setAttribute('d', piece === 'rook'
    ? 'M2 2h3v3h2V2h2v3h2V2h3v5h-2v1h-1v4h2v2H3v-2h2V8H4V7H2Z'
    : 'M7 0h2v2h2v2H9v2h3V5h2v1h1v3h-1v2h-1v1H3v-1H2V9H1V6h1V5h2v1h3V4H5V2h2ZM3 13h10v2H3Z');
  svg.append(shape);
  node.append(svg);
  return node;
}

export function mountChess(container, { wins = 0, complete }) {
  const board = chessPuzzle(wins);
  const { rook, whiteKing, blackKing, solutionIndex } = board;
  const root = element('section', 'chess');
  const grid = element('div', 'board');
  const panel = element('div', 'notes');
  const status = element('p', 'message', '«Mein dunkler König hat keinen guten Tag. Siehst du das Matt?»');
  const hint = element('button', 'hint', 'Tipp 1 von 3');
  const tally = element('span', 'tally', 'Versuche 0');
  let moves = 0, help = 0, closed = false, cursor = rook;
  grid.setAttribute('role', 'group');
  grid.setAttribute('aria-label', 'Schachbrett. Mit Pfeiltasten bewegen, mit Enter oder Leertaste ziehen.');
  status.setAttribute('role', 'status');
  hint.type = 'button';

  function select(i) {
    buttons[cursor].tabIndex = -1;
    cursor = i;
    buttons[i].tabIndex = 0;
  }

  function play(i) {
    if (closed) return;
    select(i);
    const move = chessMove(board, i);
    if (move.legal) tally.textContent = 'Versuche ' + (++moves);
    status.textContent = move.text;
    if (!move.mate) {
      if (move.legal) status.textContent += ' Versuch es nochmals.';
      return;
    }
    closed = true;
    hint.disabled = true;
    buttons[i].append(buttons[rook].firstChild);
    complete({ moves, text: '«Matt auf ' + square(i) + '! Gut gespielt. Nächstes Mal drehe ich das Brett.»' });
  }

  const buttons = cells.map(i => {
    const button = element('button', 'cell');
    button.type = 'button';
    button.tabIndex = i === rook ? 0 : -1;
    button.dataset.square = i;
    if (col(i) === 0) button.dataset.rank = size - row(i);
    if (row(i) === size - 1) button.dataset.file = square(i)[0];
    const name = i === rook ? 'weisser Turm' : i === whiteKing ? 'weisser König' : i === blackKing ? 'schwarzer König' : 'frei';
    button.setAttribute('aria-label', square(i) + ', ' + name);
    if (i === rook || i === whiteKing || i === blackKing) {
      button.append(cap(i === rook ? 'rook' : i === whiteKing ? 'white' : 'black'));
    }
    button.addEventListener('click', () => play(i));
    button.addEventListener('keydown', event => {
      const delta = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -size, ArrowDown: size }[event.key];
      if (!delta || closed) return;
      event.preventDefault();
      const next = i + delta;
      if (!buttons[next] || Math.abs(col(next) - col(i)) > 1) return;
      select(next);
      buttons[next].focus();
    });
    return button;
  });

  hint.addEventListener('click', () => {
    if (closed || help >= 3) return;
    help++;
    if (help === 1) {
      for (const i of cells) if (chessMove(board, i).legal) buttons[i].dataset.mark = 'legal';
      status.textContent = 'Die Punkte zeigen, wohin dein Turm auf ' + square(rook) + ' ziehen darf.';
    } else if (help === 2) {
      const side = row(solutionIndex) === row(blackKing) ? 'Reihe ' + (size - row(blackKing)) : 'Linie ' + square(blackKing)[0];
      status.textContent = 'Dein König sperrt den Weg zur Mitte. Gib auf ' + side + ' aus der Ferne Schach.';
    } else {
      buttons[solutionIndex].dataset.mark = 'mate';
      status.textContent = 'Zieh den Turm von ' + square(rook) + ' nach ' + square(solutionIndex) + '. Dort kann mein König ihn nicht erreichen.';
      hint.disabled = true;
    }
    hint.textContent = help < 3 ? 'Tipp ' + (help + 1) + ' von 3' : 'Alle Tipps gezeigt';
  });
  grid.append(...buttons);
  panel.append(element('strong', 'title', 'Matt in einem Zug'), element('p', 'rule',
    'Du spielst Weiss. Tippe direkt auf das Zielfeld für den Turm. Beide Könige bleiben stehen.'), status, hint, tally);
  root.append(grid, panel);
  container.append(root);
  return () => { closed = true; root.remove(); };
}
