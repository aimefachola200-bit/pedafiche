const BUILD = 'v201dfd91ee5d';
const CACHE = 'pedafiche-' + BUILD;
const BASE = ['./', 'index.html', 'css/app.css', 'js/app.js', 'js/horloge.js', 'js/secondaire.js', 'js/fond-photo.js', 'js/scan-doc.js', 'js/maj-auto.js', 'js/doc-export.js', 'js/figures.js', 'js/oeil-mdp.js', 'manifest.webmanifest', 'data/meta.json', 'data/calendrier.json', 'data/calcul.json', 'data/dictees.json', 'data/pexec.json', 'data/conjugaison.json', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/favicon-32.png', 'icons/apple-touch-icon.png', 'docs/examens_professionnels_methodes.pdf'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(BASE)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('pedafiche-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.match(e.request).then(r => r || fetch(e.request).then(res => { if (res.ok) { const cp = res.clone(); caches.open(CACHE).then(c => c.put(e.request, cp)); } return res; }).catch(() => caches.match('index.html'))));
});

// mise a jour automatique : la page peut demander l'activation immediate de la nouvelle version
self.addEventListener('message', (e) => { if (e.data === 'SKIP_WAITING') self.skipWaiting(); });
