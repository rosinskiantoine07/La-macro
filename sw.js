// Toque & Forme : garde l'appli disponible hors connexion (les données du foyer restent en ligne).
const V = 'la-macro-v87';
const SHELL = ['index.html', 'style.css', 'fonts/barlow-latin-400-normal.woff2', 'fonts/barlow-latin-500-normal.woff2', 'fonts/barlow-latin-600-normal.woff2', 'fonts/barlow-latin-700-normal.woff2', 'fonts/barlow-condensed-latin-600-normal.woff2', 'fonts/barlow-condensed-latin-700-normal.woff2', 'app.js', 'aliments.js', 'macros.js', 'drive.js', 'figures.js', 'muscu.js', 'importrec.js', 'repas.js', 'abo.js', 'tuto.js', 'reglages.js', 'ux.js', 'swipe.js', 'elastic.js', 'anim.js', 'manifest.webmanifest', 'icons/icon.svg', 'icons/icon-192.png', 'icons/apple-touch-icon.png', 'vendor/supabase-2.120.0.js', 'vendor/zxing-0.21.3.min.js'];
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return; // Supabase, Open Food Facts : toujours en direct
  // réseau d'abord (mises à jour immédiates), cache si hors ligne
  e.respondWith(fetch(e.request).then(r => { const c = r.clone(); caches.open(V).then(x => x.put(e.request, c)); return r; }).catch(() => caches.match(e.request).then(r => r || caches.match('index.html'))));
});
