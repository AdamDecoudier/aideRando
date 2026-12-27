// VERSION est remplacée par l'empreinte des fichiers à la construction de l'image Docker.
const VERSION = 'dev';
const CACHE = `aiderando-${VERSION}`;
const FICHIERS = ['/', '/style.css', '/app.js', '/logique.js', '/modele.js', '/stockage.js', '/manifest.webmanifest', '/icone-180.png', '/icone-192.png', '/icone-512.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FICHIERS.map((f) => new Request(f, { cache: 'reload' })))));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((noms) => Promise.all(noms.filter((n) => n.startsWith('aiderando-') && n !== CACHE).map((n) => caches.delete(n))))
    .then(() => self.clients.claim()));
});
self.addEventListener('message', (e) => { if (e.data === 'activer') self.skipWaiting(); });
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  const cible = e.request.mode === 'navigate' ? '/' : e.request;
  e.respondWith(caches.open(CACHE).then((c) => c.match(cible)).then((r) => r || fetch(e.request)));
});
