import { plannedGames, playtest } from './registry.js';

const translations = {
  de: {
    library: 'Spielebibliothek', tests: 'Playtest', study: 'Zurück zu Clearcut', back: 'Zurück zur Bibliothek',
    planned: 'Geplant', available: 'Spielbarer Test', solo: 'Einzelspieler', multi: 'Mehrspieler', play: 'Playtest starten',
    ready: 'Jetzt spielbar', start: 'Spiel starten',
    missing: 'Spiel nicht gefunden', settings: 'Lerneinstellungen'
  },
  en: {
    library: 'Game library', tests: 'Playtest', study: 'Back to Clearcut', back: 'Back to the library',
    planned: 'Planned', available: 'Playable test', solo: 'Single-player', multi: 'Multiplayer', play: 'Start playtest',
    ready: 'Available now', start: 'Play game',
    missing: 'Game not found', settings: 'Learning settings'
  }
};

const language = new URLSearchParams(location.search).get('lang') === 'en' ? 'en' : 'de';
const copy = translations[language];
const games = new Map([...plannedGames, playtest].map(game => [game.id, game]));
const main = document.querySelector('#main');
document.documentElement.lang = language === 'de' ? 'de-CH' : 'en';
document.querySelector('#return').textContent = copy.study;
document.querySelector('#study-settings').textContent = copy.settings;

function cover(game) {
  return game.cover ? `<img src="${game.cover}" alt="" width="1586" height="992" decoding="async">` : '';
}

function card(game) {
  return `<li><a class="game-card" href="#game/${game.id}"><span class="cover" aria-hidden="true">${cover(game)}</span><span class="game-title">${game.title}</span></a></li>`;
}

function library() {
  return `<h1 tabindex="-1">${copy.library}</h1>
    <ul class="game-grid">${plannedGames.map(card).join('')}</ul>
    <section class="playtests"><h2>${copy.tests}</h2><ul class="game-grid">${card(playtest)}</ul></section>`;
}

function detail(game) {
  const back = `<a class="back-link" href="#library"><span aria-hidden="true">‹</span> ${copy.back}</a>`;
  if (!game) return `${back}<h1 tabindex="-1">${copy.missing}</h1>`;
  return `${back}<article class="game-detail">
    <div class="cover detail-cover" aria-hidden="true">${cover(game)}</div>
    <div class="game-info"><p class="status">${!game.url ? copy.planned : game === playtest ? copy.available : copy.ready}</p>
    <h1 tabindex="-1">${game.title}</h1>
    ${game.description ? `<p class="game-description">${game.description[language]}</p>` : ''}
    <p class="genre">${game.genre[language]} · ${game.multiplayer ? copy.multi : copy.solo}</p>
    ${game.url ? `<a class="play-link" href="${game.url}">${game === playtest ? copy.play : copy.start}</a>` : ''}</div>
  </article>`;
}

function render(moveFocus = false) {
  const id = location.hash.startsWith('#game/') ? location.hash.slice(6) : null;
  const game = games.get(id === 'dead-end-delivery' ? 'clearcut' : id);
  main.innerHTML = id === null ? library() : detail(game);
  document.title = (id === null ? copy.library : game?.title || copy.missing) + ' · Clearcut Arcade';
  if (moveFocus) {
    window.scrollTo(0, 0);
    main.querySelector('h1').focus({ preventScroll: true });
  }
}

window.addEventListener('hashchange', () => render(true));
render();
