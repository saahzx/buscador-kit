/* Service Worker do Kit do Atendente — permite instalar como App (PWA) e usar offline. */
const CACHE_NAME = 'buscador-kit-cache-v6';

const APP_SHELL = [
  './',
  './index.html',
  './manifest.webmanifest',
  './css/estilo.css',
  './css/pausas.css',
  './css/notas.css',
  './css/kit.css',
  './css/tema-claro.css',
  './js/kit.js',
  './js/fundo-interativo.js',
  './js/pausas.js',
  './js/notas.js',
  './js/tela-ativa.js',
  './js/dev-kit.js',
  './js/pwa.js',
  './img/icon-192.png',
  './img/icon-512.png',
  './audio/alarme.wav'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) {
    return;
  }

  event.respondWith(
    fetch(req)
      .then(response => {
        if (response && response.ok) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(req, copy)).catch(() => {});
        }
        return response;
      })
      .catch(() => caches.match(req).then(cached => cached || caches.match('./index.html')))
  );
});
