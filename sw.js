// Network first, so updates show up when online; the saved copy is used when offline.
const CACHE = 'bedaya-v3';
const FILES = [
  './',
  'index.html',
  'css/base.css',
  'tasks/tasks.css',
  'tasks/store.js',
  'tasks/tasks.js',
  'tasks/today.css',
  'strings.js',
  'manifest.webmanifest',
  'icon-192.png',
  'icon-512.png',
  'adhan.js',
  'prayer.js',
  'adhkar.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(FILES)));
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response.ok) {
          const copy = response.clone();
          caches.open(CACHE).then((cache) => cache.put(request, copy));
        }
        return response;
      })
      .catch(() => caches.match(request, { ignoreSearch: true }))
  );
});
