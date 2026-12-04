// Service worker : permet à l'application de s'ouvrir même sans connexion Internet.
// Il ne touche PAS aux données (articles, photos) : celles-ci restent dans la base du téléphone.
//
// Principe : "réseau d'abord". Quand il y a du réseau, on prend la dernière version de l'application
// (et on en garde une copie). Sans réseau, on utilise la copie. Les mises à jour arrivent donc seules.
// Pour forcer un nettoyage complet un jour, il suffit de changer le numéro de VERSION ci-dessous.

const VERSION = 'v1';
const CACHE = 'stock-james-' + VERSION;
const FICHIERS = [
  './', 'index.html', 'style.css', 'theme.js', 'db.js', 'app.js', 'manifest.webmanifest',
  'images/logo-entete.png', 'images/favicon.png', 'images/apple-touch-icon.png',
  'images/icone-192.png', 'images/icone-512.png',
];

// À l'installation : on garde une copie de tous les fichiers de l'application.
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FICHIERS)).then(() => self.skipWaiting()));
});

// À l'activation : on supprime les copies des anciennes versions.
self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(noms => Promise.all(noms.filter(n => n !== CACHE).map(n => caches.delete(n))))
      .then(() => self.clients.claim())
  );
});

// À chaque demande de fichier : réseau d'abord, copie en secours.
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(
    fetch(e.request)
      .then(reponse => {
        const copie = reponse.clone();
        caches.open(CACHE).then(c => c.put(e.request, copie));
        return reponse;
      })
      .catch(() => caches.match(e.request).then(r => r || caches.match('index.html')))
  );
});
