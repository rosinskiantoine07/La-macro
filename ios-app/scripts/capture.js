/* Réservé aux captures d'écran du simulateur (.github/workflows/ios.yml) : n'est jamais copié dans www.
   Faux compte et faux serveur, dans la page : rien ne part vers le vrai serveur. ECRAN est ajouté par la construction. */
(() => {
  if (ECRAN === 'bienvenue') return;
  localStorage.setItem('tf_sess', JSON.stringify({ at: 'x', rt: 'y', exp: Date.now() + 864e5, email: 'test@exemple.fr' }));
  localStorage.setItem('lm_tab', ECRAN);
  localStorage.setItem('tf_tuto.a', '1');
  const DOC = { mxp: { a: { name: 'Camille', sex: 'f', age: 32, height: 168, weight: 64, ok: { v: 1, at: '2026-12-01' }, part: 'auto', targets: { kcal: 2100, p: 120, c: 240, f: 70 } } } };
  const vrai = window.fetch.bind(window);
  window.fetch = (req, opts) => {
    const url = String(req && req.url || req);
    if (!/^https?:/.test(url) || url.startsWith(location.origin)) return vrai(req, opts);
    const f = new URL(url).pathname.split('/').pop();
    const v = url.includes('/auth/v1/') ? { access_token: 'x', refresh_token: 'y', expires_in: 3600, user: { email: 'test@exemple.fr' }, external: {} }
      : f === 'tf_my_foyers' ? [{ foyer_id: 'f1', nom: 'Test' }] : f === 'tf_get' ? { data: DOC, rev: 1 } : f === 'tf_patch' ? 2 : null;
    return Promise.resolve(new Response(JSON.stringify(v), { status: 200, headers: { 'Content-Type': 'application/json' } }));
  };
  // Pas de liaison temps réel avec le vrai serveur : une prise muette, « connectée ».
  window.WebSocket = class { static OPEN = 1; readyState = 0; constructor() { setTimeout(() => { this.readyState = 1; this.onopen?.({}); }, 50); } send() {} close() {} addEventListener() {} };
  // Choisit le profil comme le ferait une personne, puis revient à l'écran voulu.
  let n = 0;
  const t = setInterval(() => {
    const moi = document.querySelector('[data-mx=me][data-id=a]');
    if (moi) { moi.click(); setTimeout(() => document.querySelector(`[data-lm=tab][data-t=${ECRAN}]`)?.click(), 800); }
    if (moi || ++n > 40) clearInterval(t);
  }, 250);
})();
