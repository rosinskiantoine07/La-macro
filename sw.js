// Toque & Forme : garde l'appli disponible hors connexion (les données du foyer restent en ligne).
const V = 'la-macro-v217';
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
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
