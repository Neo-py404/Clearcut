import { subjects, topics } from './curriculum.js';
import { messages } from './locales.js';
import { makeQuestion, matches } from './practice.js';

const defaults = { language: 'de', theme: 'system', accent: 'violet', motion: 'off', difficulty: 'easy' };
const empty = () => ({ settings: { ...defaults }, bookmarks: [], stats: {}, mistakes: {}, last: null });
const key = 'studyflow-v1';
let database;
let storageWarning = false;
let state = empty();
const app = document.querySelector('#app');
const status = document.querySelector('#announcement');
const skip = document.querySelector('#skip');
const byId = Object.fromEntries(topics.map(topic => [topic.id, topic]));
const nav = { home: '⌂', subjects: '▤', bookmarks: '☆', progress: '◫', settings: '⚙' };
let search = '';
let session;
let pendingUpdate;
let updating = false;

function openDatabase() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('studyflow', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('learning');
    request.onsuccess = () => resolve(request.result);
    request.onerror = request.onblocked = () => reject(request.error);
  });
}

function readDatabase() {
  return new Promise((resolve, reject) => {
    const request = database.transaction('learning').objectStore('learning').get(key);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function fallbackSave(next) {
  try { localStorage.setItem(key, JSON.stringify(next)); }
  catch { storageWarning = true; status.textContent = t('storageError'); }
}

function save() {
  const snapshot = structuredClone(state);
  if (!database) return fallbackSave(snapshot);
  try {
    const transaction = database.transaction('learning', 'readwrite');
    transaction.onerror = transaction.onabort = () => fallbackSave(state);
    transaction.objectStore('learning').put(snapshot, key);
    transaction.oncomplete = () => {
      try { localStorage.removeItem(key); } catch { /* Storage may be restricted. */ }
    };
  } catch { fallbackSave(snapshot); }
}

async function load() {
  let stored;
  try {
    database = await openDatabase();
    stored = await readDatabase();
  } catch { database = undefined; }
  try { stored = JSON.parse(localStorage.getItem(key)) || stored; }
  catch { /* IndexedDB may still be available. */ }
  if (stored && typeof stored === 'object') {
    state = { ...empty(), ...stored, settings: { ...defaults, ...stored.settings } };
  }
}

const lang = () => state.settings.language;
const t = id => messages[lang()][id];
const l = value => value[lang()];
const h = value => String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const newSeed = () => crypto.getRandomValues(new Uint32Array(1))[0];
const isMarked = id => state.bookmarks.includes(id);
const statFor = id => state.stats[id] || { attempts: 0, solved: 0 };
const mistakeCount = id => Object.values(state.mistakes).filter(mistake => mistake.topic === id).length;
const percent = (right, total) => total ? `${Math.round(right / total * 100)}%` : '—';

function route() {
  const [page, id] = location.hash.slice(1).split('/');
  if (page === 'topic') return { page, id };
  if (Object.hasOwn(nav, page)) return { page, id };
  return { page: 'home' };
}

function stats() {
  return Object.values(state.stats).reduce((total, entry) => ({
    attempts: total.attempts + entry.attempts, solved: total.solved + entry.solved, practiced: total.practiced + Number(entry.attempts > 0)
  }), { attempts: 0, solved: 0, practiced: 0 });
}

function summary() {
  const { attempts, solved, practiced } = stats();
  return `<dl class="stats">
    <div><dt>${t('solved')}</dt><dd>${solved}</dd></div>
    <div><dt>${t('practiced')}</dt><dd>${practiced}</dd></div>
    <div><dt>${t('accuracy')}</dt><dd>${percent(solved, attempts)}</dd></div>
  </dl>`;
}

function symbol(subject) {
  return `<span class="subject-symbol color-${subject.id}" aria-hidden="true">${subject.symbol}</span>`;
}

function topicRow(topic) {
  return `<li class="topic-row">
    <a href="#topic/${topic.id}">${symbol(topic.subject)}<span><strong>${h(l(topic.title))}</strong><small>${h(l(topic.subject.title))}</small></span></a>
    <button class="icon-button mark" data-mark="${topic.id}" aria-pressed="${isMarked(topic.id)}" aria-label="${t(isMarked(topic.id) ? 'unbookmark' : 'bookmark')}">${isMarked(topic.id) ? '★' : '☆'}</button>
  </li>`;
}

function topicList(items, emptyLabel) {
  return items.length ? `<ul class="topic-list">${items.map(topicRow).join('')}</ul>` : `<p class="empty">${t(emptyLabel)}</p>`;
}

function subjectCards() {
  return `<div class="subject-grid">${subjects.map(subject => `
    <a class="subject-card" href="#subjects/${subject.id}">
      ${symbol(subject)}
      <span class="subject-name"><strong>${h(l(subject.title))}</strong><small>${subject.topics.length} ${t('topics')}</small></span>
      <span class="arrow" aria-hidden="true">›</span>
    </a>`).join('')}</div>`;
}

function home() {
  const last = byId[state.last?.topic];
  return `<section class="hero">
    <div class="hero-body"><p class="hero-label">${t('dashboard')}</p><h1>${t('hero')}</h1><p>${t('intro')}</p>
    <a class="button primary" href="${last ? `#topic/${last.id}` : '#subjects'}">${t(last ? 'resume' : 'start')} <span aria-hidden="true">↗</span></a></div>
    <div class="hero-art" aria-hidden="true"><div class="paper sheet-back"></div><div class="paper sheet-front"><span class="paper-dots"></span><b>3x + 5 = 20</b><b>x = 5 <span>✓</span></b><i></i><i></i><i></i></div></div>
  </section>
  <div class="dashboard-grid">
    <section><h2>${t('allSubjects')}</h2>${subjectCards()}</section>
    <aside class="progress-card"><span class="progress-symbol" aria-hidden="true">◫</span><h2>${t('yourProgress')}</h2><p>${t('progressCopy')}</p>${summary()}<a href="#progress">${t('viewProgress')} <span aria-hidden="true">›</span></a></aside>
  </div>`;
}

function showSubjects(id) {
  const selected = subjects.find(subject => subject.id === id);
  return selected ? `<a class="back" href="#subjects">‹ ${t('previousTopic')}</a><h1>${h(l(selected.title))}</h1>
    <p class="page-intro">${t('chooseTopic')}</p>${topicList(topics.filter(topic => topic.subject === selected), 'emptySearch')}`
    : `<h1>${t('allSubjects')}</h1><p class="page-intro">${t('chooseTopic')}</p>${subjectCards()}`;
}

function showProgress() {
  const practiced = topics.filter(topic => statFor(topic.id).attempts);
  return `<h1>${t('yourProgress')}</h1><div class="panel progress-summary">${summary()}</div><h2>${t('topicProgress')}</h2>
    ${practiced.length ? `<ul class="topic-list">${practiced.map(topic => {
      const result = statFor(topic.id);
      return `<li class="topic-row"><a href="#topic/${topic.id}">${symbol(topic.subject)}<span><strong>${h(l(topic.title))}</strong>
      <small>${result.attempts} ${t('attempts')} · ${mistakeCount(topic.id)} ${t('mistakes')}</small></span><span class="rate">${percent(result.solved, result.attempts)}</span></a></li>`;
    }).join('')}</ul>` : `<p class="empty">${t('emptyProgress')}</p>`}`;
}

function setting(name, values) {
  return `<label class="setting"><span>${t(name)}</span><select data-setting="${name}">${values.map(([value, label]) =>
    `<option value="${value}" ${state.settings[name] === value ? 'selected' : ''}>${label}</option>`
  ).join('')}</select></label>`;
}

function showSettings() {
  const options = (...values) => values.map(value => [value, t(value)]);
  return `<h1>${t('settings')}</h1><div class="panel settings">
    ${setting('language', [['de', 'Deutsch'], ['en', 'English']])}
    ${setting('theme', options('system', 'light', 'dark'))}
    ${setting('accent', options('violet', 'blue', 'teal'))}
    ${setting('motion', options('off', 'on'))}
    <a class="button secondary" href="./launcher/index.html${lang() === 'en' ? '?lang=en' : ''}">${t('reset')}</a></div>
    <div class="panel install"><h2>${t('install')}</h2><p>${t('installHelp')}</p><p>${t('local')}</p></div>`;
}

function current(topic) {
  if (session?.topic === topic.id) return session;
  const last = state.last?.topic === topic.id ? state.last : { topic: topic.id, level: state.settings.difficulty, index: 0, seed: newSeed() };
  session = { ...last, passed: false, result: null, response: '', hint: false, solution: false };
  return session;
}

function remember() {
  const { topic, level, index, seed, passed } = session;
  state.last = { topic, level, index: passed ? index + 1 : index, seed: passed ? newSeed() : seed };
  save();
}

function exercise(topic) {
  const run = current(topic);
  const question = makeQuestion(topic, run.level, run.index, run.seed, lang());
  const input = question.format === 'text'
    ? `<label class="sr-only" for="answer">${t('answer')}</label><input id="answer" name="answer" value="${h(run.response)}" maxlength="100" autocomplete="off" spellcheck="false" placeholder="${t('answer')}" ${run.passed ? 'disabled' : ''}>`
    : `<fieldset class="answers" ${run.passed ? 'disabled' : ''}><legend class="sr-only">${t('choices')}</legend>${(question.format === 'boolean'
        ? [['true', t('true')], ['false', t('false')]] : question.options.map(value => [value, value]))
        .map(([value, label]) => `<label><input type="radio" name="answer" value="${h(value)}" ${value === run.response ? 'checked' : ''}><span>${h(label)}</span></label>`).join('')}</fieldset>`;
  return `<section class="panel practice" id="practice">
    <div class="practice-title"><h2>${t(topic.id.endsWith('-vocab') ? 'vocabulary' : 'practice')}</h2>
    <label class="difficulty"><span>${t('difficulty')}</span><select id="level" aria-describedby="level-help">${['easy', 'medium', 'hard'].map(level =>
      `<option value="${level}" ${run.level === level ? 'selected' : ''}>${t(level)}</option>`).join('')}</select></label></div>
    <p id="level-help" class="field-help">${t('levelHelp')}</p>
    ${run.review ? `<p class="review-label">${t('retry')}</p>` : ''}
    <form id="exercise"><p class="question" id="question" tabindex="-1">${question.format === 'boolean' ? `${t('statement')}<br>` : ''}${h(question.prompt)}
    ${question.format === 'boolean' ? `<br><strong>${h(question.proposed)}</strong>` : ''}</p>
    ${input}
    ${run.result ? `<p class="feedback ${run.result}" tabindex="-1" id="feedback">${t(run.result)}</p>` : ''}
    <div class="exercise-actions">
      ${run.passed ? `<button type="button" class="button primary" data-action="next">${t('next')} →</button>` : `<button class="button primary">${t('check')}</button>`}
      <button type="button" class="button secondary" data-action="hint" aria-expanded="${run.hint}">${t('hint')}</button>
      <button type="button" class="button secondary" data-action="solution" aria-expanded="${run.solution}">${t('solution')}</button>
    </div></form>
    ${run.hint ? `<p class="explain"><strong>${t('hint')}</strong> ${h(question.hint)}</p>` : ''}
    ${run.solution || run.passed ? `<div class="explain"><strong>${t('correctAnswer')}</strong> <span>${h(question.answer)}</span><p>${h(question.reason)}</p></div>` : ''}
    ${mistakeCount(topic.id) ? `<button class="button review" data-action="review">${t('retry')} (${mistakeCount(topic.id)})</button>` : ''}
    ${run.reviewDone ? `<p class="feedback correct">${t('retryDone')}</p>` : ''}
  </section>`;
}

function showTopic(id) {
  const topic = byId[id];
  if (!topic || !Object.hasOwn(byId, id)) return `<h1>${t('missing')}</h1><a href="#subjects">${t('previousTopic')}</a>`;
  return `<a class="back" href="#subjects/${topic.subject.id}">‹ ${h(l(topic.subject.title))}</a>
    <div class="lesson-heading"><h1>${h(l(topic.title))}</h1>
    <button class="button secondary mark" data-mark="${id}" aria-pressed="${isMarked(id)}">${isMarked(id) ? '★' : '☆'} ${t(isMarked(id) ? 'unbookmark' : 'bookmark')}</button></div>
    <div class="lesson-grid"><article class="panel lesson"><h2>${t('explanation')}</h2><p>${h(l(topic.explanation))}</p>
    <h2>${t('example')}</h2><ol>${topic.steps.map(step => `<li>${h(l(step))}</li>`).join('')}</ol></article>${exercise(topic)}</div>`;
}

function showSearch(page, id) {
  const query = search.trim().toLocaleLowerCase(lang());
  if (query) {
    const found = topics.filter(topic => [l(topic.title), l(topic.subject.title), l(topic.explanation)].some(value => value.toLocaleLowerCase(lang()).includes(query)));
    return `<h1>${t('results')}</h1>${topicList(found, 'emptySearch')}`;
  }
  if (page === 'subjects') return showSubjects(id);
  if (page === 'topic') return showTopic(id);
  if (page === 'bookmarks') return `<h1>${t('bookmarks')}</h1>${topicList(topics.filter(topic => isMarked(topic.id)), 'emptyBookmarks')}`;
  if (page === 'progress') return showProgress();
  if (page === 'settings') return showSettings();
  return home();
}

function renderContent() {
  const { page, id } = route();
  document.querySelector('#main').innerHTML = showSearch(page, id);
  const label = document.querySelector('main h1')?.textContent;
  document.title = label ? `${label} · Studyflow` : 'Studyflow';
}

function render() {
  const { page } = route();
  const selected = page === 'topic' ? 'subjects' : page;
  const root = document.documentElement;
  root.lang = lang() === 'de' ? 'de-CH' : 'en';
  root.dataset.theme = state.settings.theme;
  root.dataset.accent = state.settings.accent;
  root.dataset.motion = state.settings.motion;
  skip.textContent = t('skip');
  app.innerHTML = `<div class="shell"><aside class="sidebar">
      <a href="#home" class="brand"><span class="logo" aria-hidden="true"><i></i><i></i><i></i></span><strong>Studyflow</strong></a>
      <nav aria-label="Studyflow">${Object.entries(nav).map(([id, icon]) => {
        const compact = id === 'settings' ? 'compactSettings' : id === 'bookmarks' ? 'compactBookmarks' : id;
        return `<a href="#${id}" aria-label="${t(id)}" ${selected === id ? 'aria-current="page"' : ''}>
          <span class="nav-icon" aria-hidden="true">${icon}</span><span class="nav-label">${t(id)}</span><span class="compact-label">${t(compact)}</span></a>`;
      }).join('')}</nav>
    </aside><div class="stage">
      <header class="topbar"><span class="breadcrumb"><span aria-hidden="true">▤</span> ${t(selected)}</span>
      <div class="search"><span aria-hidden="true">⌕</span><input type="search" id="search" aria-label="${t('searchLabel')}" placeholder="${t('search')}" value="${h(search)}" maxlength="100"></div></header>
      ${pendingUpdate ? `<div class="banner">${t('update')} <button class="button secondary" data-action="update">${t('reload')}</button></div>` : ''}
      ${navigator.onLine ? '' : `<p class="banner" role="status">${t('offline')}</p>`}
      ${storageWarning ? `<p class="banner">${t('storageError')}</p>` : ''}
      <main id="main" tabindex="-1"></main></div></div>`;
  renderContent();
}

function redrawExercise(focus) {
  const topic = byId[session.topic];
  document.querySelector('#practice').outerHTML = exercise(topic);
  document.querySelector(focus)?.focus();
}

function record(answer) {
  const question = makeQuestion(byId[session.topic], session.level, session.index, session.seed, lang());
  const correct = matches(answer, question.answers);
  const result = state.stats[session.topic] ||= { attempts: 0, solved: 0 };
  result.attempts++;
  const id = `${session.topic}/${session.level}/${session.index}/${session.seed}`;
  if (correct) {
    result.solved++;
    delete state.mistakes[id];
    session.passed = true;
  } else {
    const { topic, level, index, seed } = session;
    state.mistakes[id] = { topic, level, index, seed };
  }
  session.result = correct ? 'correct' : 'incorrect';
  remember();
}

function goNext(review) {
  const mistake = review && Object.values(state.mistakes).find(item => item.topic === session.topic);
  const next = mistake || { topic: session.topic, level: session.level, index: session.index + 1, seed: newSeed() };
  session = { ...next, response: '', review: Boolean(mistake), reviewDone: review && !mistake };
  remember();
  redrawExercise('#question');
}

app.addEventListener('input', event => {
  if (event.target.id === 'search') {
    search = event.target.value;
    renderContent();
  }
  if (event.target.name === 'answer' && session) session.response = event.target.value;
});

app.addEventListener('keydown', event => {
  if (event.target.id !== 'search') return;
  if (event.key === 'Enter') {
    event.preventDefault();
    const main = document.querySelector('#main');
    (main.querySelector('.topic-row a') || main).focus();
  }
  if (event.key === 'Escape' && search) {
    event.preventDefault();
    event.target.value = '';
    search = '';
    renderContent();
  }
});

app.addEventListener('submit', event => {
  if (event.target.id !== 'exercise') return;
  event.preventDefault();
  if (!session || session.passed) return;
  const answer = new FormData(event.target).get('answer')?.trim();
  if (answer) record(answer);
  else session.result = 'enterAnswer';
  redrawExercise('#feedback');
});

app.addEventListener('change', event => {
  const target = event.target;
  if (target.dataset.setting) {
    const name = target.dataset.setting;
    state.settings[name] = target.value;
    save();
    render();
    document.querySelector(`[data-setting="${name}"]`)?.focus();
  }
  if (target.id === 'level') {
    state.settings.difficulty = target.value;
    session = { topic: session.topic, level: target.value, index: 0, seed: newSeed(), response: '' };
    remember();
    redrawExercise('#level');
  }
});

app.addEventListener('click', event => {
  const link = event.target.closest('a[href^="#"]');
  if (link && link.hash === location.hash && search) {
    search = '';
    render();
    document.querySelector('#main').focus();
    return;
  }
  const button = event.target.closest('button');
  if (!button) return;
  if (button.dataset.mark) {
    const id = button.dataset.mark;
    state.bookmarks = isMarked(id) ? state.bookmarks.filter(item => item !== id) : [...state.bookmarks, id];
    save();
    renderContent();
    (document.querySelector(`[data-mark="${id}"]`) || document.querySelector('#main')).focus();
  }
  const action = button.dataset.action;
  if (action === 'update') {
    updating = true;
    pendingUpdate.postMessage('activate-update');
  }
  if (action === 'next') goNext(session.review);
  if (action === 'review') goNext(true);
  if (action === 'hint' || action === 'solution') {
    session[action] = !session[action];
    redrawExercise(`[data-action="${action}"]`);
  }
});

function rememberEntry() {
  const { page, id } = route();
  if (page === 'topic' && Object.hasOwn(byId, id)) {
    if (state.last?.topic !== id) {
      current(byId[id]);
      remember();
    }
  }
}

function routeChanged() {
  search = '';
  if (route().page !== 'topic') session = undefined;
  rememberEntry();
  render();
  window.scrollTo(0, 0);
  document.querySelector('#main').focus({ preventScroll: true });
}

skip.addEventListener('click', event => {
  event.preventDefault();
  document.querySelector('#main')?.focus();
});
window.addEventListener('hashchange', routeChanged);
window.addEventListener('online', render);
window.addEventListener('offline', render);

await load();
const entryUrl = new URL(location.href);
if (entryUrl.searchParams.get('resume') === '1' && !entryUrl.hash) {
  const topic = state.last?.topic;
  entryUrl.searchParams.delete('resume');
  entryUrl.hash = Object.hasOwn(byId, topic) ? 'topic/' + topic : 'home';
  history.replaceState(history.state, '', entryUrl);
}
rememberEntry();
render();

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (updating) location.reload();
  });
  navigator.serviceWorker.register('./service-worker.js').then(registration => {
    function offerUpdate() {
      if (!registration.waiting || !navigator.serviceWorker.controller) return;
      pendingUpdate = registration.waiting;
      render();
    }
    offerUpdate();
    registration.addEventListener('updatefound', () => registration.installing?.addEventListener('statechange', offerUpdate));
  }).catch(() => { /* Online learning remains available. */ });
}
