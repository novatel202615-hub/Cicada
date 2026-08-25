const CACHE_NAME = 'mon-cherryl-v1';
const ASSETS = [
  './',
  './index.html',
  './styles.css',
  './ui-enhancements.css',
  './script.js',
  './manifest.json'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

// Cache-first para los archivos de la app; todo lo demás (API, mapas, clima) va directo a la red.
self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  const isAppFile = ASSETS.some((a) => url.pathname.endsWith(a.replace('./', '')));

  if (isAppFile) {
    event.respondWith(
      caches.match(event.request).then((cached) => cached || fetch(event.request))
    );
  }
});
