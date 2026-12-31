// Toque & Forme : garde l'appli disponible hors connexion (les données du foyer restent en ligne).
const V = 'la-macro-v421';
const SHELL = ['index.html', 'cours.js', 'etirements.js', 'style.css', 'mouvement.css', 'fonts/barlow-latin-400-normal.woff2', 'fonts/barlow-latin-500-normal.woff2', 'fonts/barlow-latin-600-normal.woff2', 'fonts/barlow-latin-700-normal.woff2', 'fonts/barlow-condensed-latin-600-normal.woff2', 'fonts/barlow-condensed-latin-700-normal.woff2', 'app.js', 'aliments.js', 'phrase.js', 'aliments-ciqual.js', 'aliments-marques.js', 'macros.js', 'drive.js', 'figures.js', 'muscu.js', 'hyrox.js', 'importrec.js', 'repas.js', 'avis.js', 'dishart.js', 'ingart.js', 'ticket.js', 'abo.js', 'serie.js', 'tuto.js', 'reglages.js', 'ux.js', 'profil.js', 'mascottes.js', 'swipe.js', 'elastic.js', 'anim.js', 'scenes.js', 'mouvement.js', 'gestes.js', 'bilan.js', 'partage.js', 'coach.js', 'coachlecture.js', 'coachimport.js', 'manifest.webmanifest', 'native.js', 'icons/icon.svg', 'icons/toqui.svg', 'icons/icon-192.png', 'icons/apple-touch-icon.png', 'vendor/supabase-2.120.0.js', 'vendor/zxing-0.21.3.min.js', 'toqui.js', 'annuaire.js', 'villes.js'];
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
// Notifications push (rendez-vous avec un coach)
self.addEventListener('push', e => { let d = {}; try { d = e.data.json(); } catch (x) {}
  e.waitUntil(self.registration.showNotification('Toque & Forme', { body: d.texte || 'Du nouveau sur tes rendez-vous', icon: 'icons/icon-192.png', ...(d.tag ? { tag: d.tag, renotify: true } : {}) })); });
self.addEventListener('notificationclick', e => { e.notification.close();
  e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(l => l.length ? l[0].focus() : clients.openWindow('./'))); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return; // Supabase, Open Food Facts : toujours en direct
  // réseau d'abord (mises à jour immédiates), cache si hors ligne. Réseau faible (supermarché, salle) :
  // au bout de 3 s on sert la copie gardée, la réponse du réseau mettra le cache à jour pour la prochaine fois.
  // no-cache : on redemande toujours au serveur si le fichier a changé (sinon le navigateur garde jusqu'à 10 min l'ancienne version)
  const net = (e.request.mode === 'navigate' ? fetch(e.request.url, { cache: 'no-cache', credentials: 'same-origin' }) : fetch(e.request, { cache: 'no-cache' })).then(r => { if (r.ok) { const c = r.clone(); caches.open(V).then(x => x.put(e.request, c)); } return r; });
  const cache = () => caches.match(e.request, { ignoreSearch: true }).then(r => r || (e.request.mode === 'navigate' ? caches.match('index.html') : undefined));
  e.respondWith(new Promise(ok => {
   let done = false; const give = r => { if (!done && r) { done = true; ok(r); } };
   const t = setTimeout(() => cache().then(give), 3000);
   net.then(r => { clearTimeout(t); give(r); }).catch(() => { clearTimeout(t); cache().then(r => { if (r) give(r); else if (!done) { done = true; ok(Response.error()); } }); });
  }));
  e.waitUntil(net.catch(() => {}));
});
