// sw.js — Offline-Nutzung bereits gespeicherter Inhalte. Cache-first für App-Dateien und externe Bibliotheken.
const CACHE_NAME = 'lernapp-cache-v3';
const APP_FILES = [
  './',
  './index.html',
  './manifest.json',
  './css/style.css',
  './js/app.js',
  './js/db.js',
  './js/folderSync.js',
  './js/realContent.js',
  './js/materials.js',
  './js/cards.js',
  './js/srs.js',
  './js/explain.js',
  './js/profile.js',
  './js/plan.js',
  './js/settingsStore.js',
  './js/exportImport.js',
  './js/demoData.js',
  './js/ocr.js',
  './icons/icon-192.png',
  './icons/icon-512.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_FILES)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;
      return fetch(event.request)
        .then((response) => {
          // Externe Bibliotheken (CDN) und eigene Dateien werden beim ersten Online-Laden zwischengespeichert,
          // damit sie danach offline verfügbar sind.
          if (response && response.status === 200) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
          }
          return response;
        })
        .catch(() => cached);
    })
  );
});
