const cacheName = 'studyflow-learning-v11-ac414fa5b499';
const files = [
  './index.html', './styles/site.css', './learning/app.js', './learning/curriculum.js',
  './learning/practice.js', './learning/locales.js', './manifest.json', './assets/icon.png', './assets/icon-192.png',
  './launcher/index.html', './launcher/launcher.css', './launcher/launcher.js', './launcher/registry.js'
];
const publicUrls = new Set(files.map(path => new URL(path, self.registration.scope).href));

self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache => cache.addAll(files)));
});

self.addEventListener('message', event => {
  if (event.data === 'activate-update') event.waitUntil(self.skipWaiting());
});

self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys
    .filter(key => key.startsWith('studyflow-learning-') && key !== cacheName)
    .map(key => caches.delete(key)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', event => {
  const { request } = event;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;
  if (request.mode === 'navigate') {
    const path = new URL(request.url).pathname;
    const scope = new URL(self.registration.scope).pathname;
    const page = path === scope || path === scope + 'index.html' ? './index.html'
      : path === scope + 'launcher/index.html' ? './launcher/index.html' : null;
    if (!page) return;
    event.respondWith(caches.open(cacheName).then(async cache => (await cache.match(page)) || fetch(request)));
    return;
  }
  if (publicUrls.has(request.url)) {
    event.respondWith(caches.open(cacheName).then(async cache => (await cache.match(request)) || fetch(request)));
  }
});
