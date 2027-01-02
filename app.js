/* Toque & Forme — coquille de l'appli
   Se connecte au foyer Menu Maison (même code) : lit menus, plats et produits du drive,
   et n'écrit QUE sous les chemins « mx… » (profils, activité, produits analysés). */
(() => {
'use strict';
const SUPA_URL = 'https://ypbtyxhdpxlmgmypiipv.supabase.co';
const SUPA_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InlwYnR5eGhkcHhsbWdteXBpaXB2Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU4MjM4NTIsImV4cCI6MjExMTM5OTg1Mn0.H5PGaNV4-HLhU_5fMH_FqRwyRFoLeKlzVm_sQmNimtc';
const $ = s => document.querySelector(s);
/* Filtre des insultes avant envoi ou publication (messages coach, avis, recettes partagées) : mots entiers seulement,
   pour ne pas bloquer « pique-nique » ou un pain « bâtard ». */
const GROS = /(^|[^a-z0-9-])(connards?|connasses?|salopes?|salauds?|pouffiasses?|putes?|encul[a-z]*|(?<!pique )niquer?|ntm|fdp|couilles?|bite|negres?|bougnoules?|youpins?|pedes?|tapettes?|fuck[a-z]*|bitch[a-z]*|niggers?|faggots?)(?![a-z0-9-])/;
window.PROPRE = (...textes) => !GROS.test(textes.join(' \n ').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase());
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const LS = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }, del(k) { try { localStorage.removeItem(k); } catch (e) {} } };
const normCode = c => String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
const fmtCode = c => normCode(c).replace(/(.{4})(?=.)/g, '$1-');
const sha = async t => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)))].map(x => x.toString(16).padStart(2, '0')).join('');

/* ---------- Messages ---------- */
// act = { label, fn } : bouton « Annuler » (ou autre) dans le message, qui reste alors plus longtemps
function toast(m, act) {
 const t = $('#toast'); t.textContent = '';
 const sp = document.createElement('span'); sp.textContent = m; t.appendChild(sp);
 if (act?.fn) { const b = document.createElement('button'); b.className = 'tf-tb'; b.textContent = act.label || 'Annuler'; b.addEventListener('click', () => { t.style.display = 'none'; act.fn(); }); t.appendChild(b); }
 t.style.display = 'flex'; clearTimeout(t._h); t._h = setTimeout(() => { if (!calme()) t.animate([{}, { opacity: 0, transform: 'translateY(-24px) scale(.94)' }], { duration: 200, easing: 'ease-in' }); t._h = setTimeout(() => t.style.display = 'none', calme() ? 0 : 180); }, act?.fn ? 8000 : 5500);
 if (/record/i.test(m)) window.MV?.medaille?.();
}

/* ---------- Données du foyer (Supabase de Menu Maison) ---------- */
const rpc = (f, b) => fetch(`${SUPA_URL}/rest/v1/rpc/${f}`, { method: 'POST', headers: { apikey: SUPA_KEY, Authorization: 'Bearer ' + SUPA_KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(b) })
 .then(async r => { if (!r.ok) throw new Error((await r.text()).slice(0, 160)); return r.json(); });
/* ---------- Serveur Toque & Forme : comptes (code reçu par e-mail) et foyers protégés ----------
   Tant que TF_URL est vide, l'app reste sur l'ancien espace par code. Voir server/supabase/LISEZMOI.md */
const TF_URL = 'https://byiiqvrbcjozbvryfnbs.supabase.co';
const TF_KEY = 'sb_publishable_wjCMNX9Mn3y_ZsGSWf9G8w_2gIgnbXn';
const TF = !!(TF_URL && TF_KEY);
let SESS = (() => { try { return JSON.parse(LS.get('tf_sess') || sessionStorage.getItem('tf_sess')) || null; } catch (e) { return null; } })(), FOYER = LS.get('tf_foyer') || null, EMAIL = '';
const authCall = (path, body) => fetch(`${TF_URL}/auth/v1/${path}`, { method: 'POST', headers: { apikey: TF_KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
 .then(async r => { const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.msg || j.error_description || j.message || 'erreur ' + r.status); return j; });
const saveSess = j => { LS.set('tf_deja', '1'); const mail = String(j.user?.email || '').toLowerCase(), avant = LS.get('tf_mail');
 if (mail && avant && avant !== mail) videCompte();
 if (mail) LS.set('tf_mail', mail);
 SESS = { at: j.access_token, rt: j.refresh_token, exp: Date.now() + ((j.expires_in || 3600) - 60) * 1000, email: j.user?.email || SESS?.email || '' }; const keep = LS.get('tf_keep') !== '0'; if (keep) LS.set('tf_sess', JSON.stringify(SESS)); else { LS.del('tf_sess'); try { sessionStorage.setItem('tf_sess', JSON.stringify(SESS)); } catch (e) {} } };
let refreshing = null;
async function tfToken() {
 if (!SESS) throw new Error('non connecté');
 if (Date.now() > SESS.exp) { refreshing = refreshing || authCall('token?grant_type=refresh_token', { refresh_token: SESS.rt }).then(saveSess).finally(() => { refreshing = null; }); await refreshing; }
 return SESS.at;
}
/* Identifiant du compte connecté (lu dans son jeton), pour savoir qui a créé une recette */
function tfUid() { try { return JSON.parse(atob(SESS.at.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).sub || ''; } catch (e) { return ''; } }
async function trpc(f, b = {}) {
 const go = async () => fetch(`${TF_URL}/rest/v1/rpc/${f}`, { method: 'POST', headers: { apikey: TF_KEY, Authorization: 'Bearer ' + await tfToken(), 'Content-Type': 'application/json' }, body: JSON.stringify(b) });
 let r = await go(); if (r.status === 401 && SESS) { SESS.exp = 0; r = await go(); }
 if (!r.ok) { const j = await r.json().catch(() => ({})); throw new Error(j.message || 'erreur ' + r.status); }
 const t = await r.text(); return t ? JSON.parse(t) : null;
}
/* Mesure d'usage (server/supabase/mesure.sql) : une fois par jour, un numéro tiré au hasard sur ce téléphone.
   Ni compte ni contenu ; se coupe dans Réglages. Un échec est ignoré, on réessaiera. */
let mesureEnCours = false;
async function mesure() {
 if (!TF || !SESS || !FOYER || mesureEnCours || LS.get('tf_mes_off')) return;
 const j = new Date().toLocaleDateString('sv'); if (LS.get('tf_mes_j') === j) return;
 // le numéro change tous les 13 mois
 let id = LS.get('tf_mes'); if (!id || Date.now() - (+LS.get('tf_mes_ne') || 0) > 395 * 864e5) { id = crypto.randomUUID?.(); if (!id) return; LS.set('tf_mes', id); LS.set('tf_mes_ne', Date.now()); }
 mesureEnCours = true; try { await trpc('tf_vu', { p_id: id }); LS.set('tf_mes_j', j); } catch (e) {} mesureEnCours = false;
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) mesure(); });
const tfApi = fid => ({ get: () => trpc('tf_get', { p_foyer: fid }), patch: ops => trpc('tf_patch', { p_foyer: fid, p_ops: ops }), url: TF_URL, key: TF_KEY, chan: 'tf:' + fid });

function setPath(o, p, v) { const k = p.split('.'); let x = o; k.slice(0, -1).forEach(s => x = x[s] = x[s] && typeof x[s] === 'object' ? x[s] : {}); x[k.at(-1)] = v; }
function delPath(o, p) { const k = p.split('.'); let x = o; for (const s of k.slice(0, -1)) { x = x?.[s]; if (!x) return; } delete x[k.at(-1)]; }

/* Bibliothèque Supabase copiée dans l'app (version figée) : aucun code chargé depuis un autre site */
const loadSB = () => window.supabase ? Promise.resolve(window.supabase) : new Promise((ok, ko) => { const s = document.createElement('script'); s.src = 'vendor/supabase-2.120.0.js'; s.onload = () => ok(window.supabase); s.onerror = ko; document.head.appendChild(s); });
let S = null, CODE = null, store = null;
// api : { get, patch(ops), url, key, chan } — ancien espace par code (Menu Maison) ou serveur Toque & Forme (comptes)
const codeApi = code => ({ get: () => rpc('nc_get', { p_code: code }), patch: ops => rpc('nc_patch', { p_code: code, p_ops: ops }), url: SUPA_URL, key: SUPA_KEY, chan: 'ch:' + normCode(code) });
/* Hors ligne (supermarché, salle de sport) : la dernière copie du foyer est gardée sur le téléphone (IndexedDB)
   et les modifications faites sans réseau attendent dans une file (localStorage) puis partent au retour du réseau. */
const IDB = (() => { let db = null; const open = () => db || (db = new Promise((ok, ko) => { const r = indexedDB.open('tf-cache', 1); r.onupgradeneeded = () => r.result.createObjectStore('d'); r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error); }));
 const tx = (m, f) => open().then(d => new Promise((ok, ko) => { const t = d.transaction('d', m), q = f(t.objectStore('d')); t.oncomplete = () => ok(q?.result); t.onerror = () => ko(t.error); }));
 return { get: k => tx('readonly', s => s.get(k)).catch(() => null), set: (k, v) => tx('readwrite', s => s.put(v, k)).catch(() => {}), del: k => tx('readwrite', s => s.delete(k)).catch(() => {}) }; })();
const withTimeout = (p, ms) => Promise.race([p, new Promise((_, ko) => setTimeout(() => ko(new Error('réseau trop lent')), ms))]);
const isNet = e => !navigator.onLine || /fetch|network|réseau|load failed|timeout|abort/i.test(e?.message || '');
let OFFLINE = false;
function setOffline(v, queued) {
 if (OFFLINE === v) return; OFFLINE = v; document.documentElement.classList.toggle('tf-off', v);
 if (v) toast('Hors ligne : tout reste utilisable, tes changements partiront au retour du réseau');
 else if (queued) toast('Réseau revenu : modifications enregistrées');
}
async function supaStore(code, cb, api = codeApi(code)) {
 const CK = 'doc:' + api.chan, QK = 'tf_q:' + api.chan;
 let d = null, rev = 0, busy = 0, ch = null, flushing = null, sent = 0;
 let Q = (() => { try { return JSON.parse(LS.get(QK)) || []; } catch (e) { return []; } })();
 const saveQ = () => Q.length ? LS.set(QK, JSON.stringify(Q)) : LS.del(QK);
 const apply = (o, ops) => ops.forEach(x => x.d ? delPath(o, x.p) : setPath(o, x.p, x.v));
 const keep = () => IDB.set(CK, { d, rev });
 const cached = await IDB.get(CK);
 try {
  const r = await (cached ? withTimeout(api.get(), 6000) : api.get());
  if (r) { d = r.data || {}; rev = r.rev; Q.forEach(ops => apply(d, ops)); keep(); } else if (cached) IDB.del(CK);
 } catch (e) {
  if (!cached || !isNet(e)) throw e;
  d = cached.d; rev = cached.rev; setOffline(true);
 }
 const flush = () => flushing || (flushing = (async () => {
  while (Q.length) { // on essaie toujours : navigator.onLine reste parfois faux sur iPhone alors que le réseau est revenu
   const prev = rev;
   try { const nr = await withTimeout(api.patch(Q[0]), 15000); rev = nr !== prev + 1 ? -1 : nr; Q.shift(); saveQ(); sent++; ch?.send({ type: 'broadcast', event: 'chg', payload: {} }); }
   catch (e) { if (isNet(e)) { setOffline(true); return false; } toast('Modification refusée par le serveur : ' + e.message); Q.shift(); saveQ(); }
  }
  setOffline(false, sent); sent = 0; keep(); return true;
 })().finally(() => { flushing = null; }));
 const pull = async () => {
  if (busy || flushing) return;
  if (Q.length && !(await flush())) return;
  const r = await api.get().catch(e => { if (isNet(e)) setOffline(true); else { setOffline(false); if (/accès refusé/.test(e.message)) location.reload(); } return null; });
  if (!r) return; setOffline(false);
  if (r.rev !== rev && !Q.length && !busy) { d = r.data; rev = r.rev; keep(); cb(structuredClone(d)); }
 };
 const live = async () => { try { const { createClient } = await loadSB(); const sb = createClient(api.url, api.key); ch = sb.channel('f' + (await sha(api.chan)).slice(0, 24)); ch.on('broadcast', { event: 'chg' }, () => setTimeout(pull, 300)).subscribe(st => { LIVE = st === 'SUBSCRIBED'; if (LIVE) pull(); }); } catch (e) {} };
 // filet de sécurité : si le direct ne répond pas, on relit souvent (seulement appli ouverte)
 let LIVE = false, last = 0; const tick = () => { if (!document.hidden && Date.now() - last >= (LIVE && !OFFLINE ? 30000 : 8000)) { last = Date.now(); pull(); } };
 return {
  exists: () => !!d,
  start: () => {
   cb(structuredClone(d)); live(); setInterval(tick, 2000);
   const back = () => { if (!document.hidden && Date.now() - last > 1500) { last = Date.now(); pull(); } };
   document.addEventListener('visibilitychange', back); addEventListener('focus', back); addEventListener('pageshow', back);
   addEventListener('online', () => pull()); addEventListener('offline', () => setOffline(true));
   if (Q.length || OFFLINE) pull();
  },
  setMany: o => {
   // garde-fou : l'appli ne touche jamais aux menus, à la liste ni aux plats
   const bad = Object.keys(o).filter(p => !/^mx[a-z]*\./.test(p)); if (bad.length) { console.warn('Écriture refusée', bad); return Promise.resolve(); }
   const ops = Object.entries(o).map(([p, v]) => v === undefined ? { p, d: true } : { p, v });
   apply(d, ops); cb(structuredClone(d));
   Q.push(ops); saveQ(); keep(); busy++;
   return flush().finally(() => { busy--; if (rev === -1 && !Q.length) pull(); });
  }
 };
}

/* ---------- Outils repris de Menu Maison (lecture seule) ---------- */
const low = s => String(s || '').trim().toLowerCase();
const norm = t => low(t).replace(/['’]/g, '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/œ/g, 'oe').replace(/[^a-z0-9 ]/g, ' ');
const lev1 = (a, b) => { if (Math.abs(a.length - b.length) > 1) return false; let i = 0, j = 0, e = 0; while (i < a.length && j < b.length) { if (a[i] === b[j]) { i++; j++; continue; } if (++e > 1) return false; if (a.length > b.length) i++; else if (b.length > a.length) j++; else { i++; j++; } } return e + (a.length - i) + (b.length - j) <= 1; };
const near = (x, y) => x === y || (x.length > 4 && y.startsWith(x)) || (y.length > 4 && x.startsWith(y)) || (Math.min(x.length, y.length) >= 4 && lev1(x, y));
const wds = t => norm(t).split(' ').filter(w => w.length >= 3 && !/^\d/.test(w)).map(w => w.replace(/s$/, ''));
const meal = k => (S?.menu || {})[k] || {};
const plats = () => Object.entries(S?.plats || {}).map(([id, p]) => ({ id, ...p }));
const platByName = n => plats().find(p => low(p.nom) === low(n));
function fuzzyPlat(n, needIng) {
 const t = wds(n); if (!t.length) return null; let best = null, bs = 0;
 plats().forEach(p => { if (needIng && !p.ing?.length) return; const w = wds(p.nom); if (!w.length) return;
  const inT = w.every(x => t.some(y => near(x, y))), inP = t.every(x => w.some(y => near(x, y))), ov = t.filter(x => w.some(y => near(x, y))).length, sc = ov / new Set([...t, ...w]).size;
  if ((inT || (inP && sc > 0.5)) && sc > bs) { bs = sc; best = p; } });
 return best;
}
const platFor = n => { const p = platByName(n); return p?.ing?.length ? p : (fuzzyPlat(n, true) || p); };
const offS = (m, s) => m.out === true || m.out === s;
const WRX = /(\d+(?:[.,]\d+)?)\s*(kg|grammes?|gr|g|cl|ml|l)(?![a-z])/i;
const toG = (v, u) => { v = +String(v).replace(',', '.'); u = u.toLowerCase(); return u === 'kg' || u === 'l' ? v * 1000 : u === 'cl' ? v * 10 : v; };
function prodW(n) { const m = n.match(/(\d+)\s*x\s*(\d+(?:[.,]\d+)?)\s*(kg|g|ml|cl|l)(?![a-z])/i); if (m) return m[1] * toG(m[2], m[3]); const w = n.match(WRX); return w ? toG(w[1], w[2]) : 0; }
function prodC(n) { let m = n.match(/(\d+)\s*x\s*\d+(?:[.,]\d+)?\s*(?:g|ml|cl)(?![a-z])/i); if (m) return +m[1]; m = n.match(/(\d+)\s*tranches/i); if (m) return +m[1]; m = n.match(/(?:^|\s)x\s*(\d+)(?![\d.,]*\s*(?:g|ml|cl|l)\b)/i); return m ? +m[1] : 0; }
const NONFOOD = /hygi|entretien|beaute|bebe/;
/* Tous les produits que le foyer achète : panier drive de référence, achats réguliers, habitudes, ingrédients des plats, liste en cours */
function foyerProducts() {
 const m = new Map(), add = (n, r, src) => { n = String(n || '').trim(); if (!n || n.length < 3) return; if (r && NONFOOD.test(norm(r))) return; const k = norm(n).replace(/\s+/g, ' ').trim(); if (!m.has(k)) m.set(k, { n, r: r || '', src }); };
 (S?.lcl || []).forEach(x => add(x.n, x.r, 'drive'));
 (S?.rec || []).forEach(x => add(x.n, x.r, 'régulier'));
 (S?.hab || []).forEach(x => add(x.n, x.r, 'habitude'));
 plats().forEach(p => (p.ing || []).forEach(g => add(g.n, g.r, 'plat')));
 Object.values(S?.liste || {}).forEach(x => add(x.n || x.t, x.r, 'liste'));
 return [...m.values()];
}

/* ---------- Passerelle pour macros.js et drive.js ---------- */
let tab = LS.get('lm_tab') || 'jour';
let premierAffichage = true;
window.MM = {
 standalone: true, stravaDefault: '', get S() { return S; }, meal, platFor, plats, offS, prodW, prodC, toast, norm, foyerProducts,
 setMany: o => store?.setMany(o), uid: () => tfUid(), fn: TF_URL ? { url: TF_URL, key: TF_KEY, token: () => tfToken() } : null, supa: { url: SUPA_URL, key: SUPA_KEY, get code() { return TF ? null : CODE; } },
 tf: TF ? { get email() { return SESS?.email || ''; }, boss: async () => (await trpc('tf_membres_liste', { p_foyer: FOYER })).some(x => x.moi && x.role === 'owner'), invite: () => tfInvite(), share: (k, t, de, n, d) => trpc('tf_share', { p_kind: k, p_titre: t, p_de: de, p_n: n, p_data: d }), shareGet: c => trpc('tf_share_get', { p_code: c }), coach: (f, b) => trpc('tf_coach_' + f, b || {}), annuaire: (f, b) => trpc('tf_annuaire_' + f, b || {}), push: (f, b) => trpc('tf_push_' + f, b || {}), fnUrl: n => `${TF_URL}/functions/v1/${n}`, logout: () => tfLogout(), deleteAccount: () => tfDelete() } : null,
 rerender: force => render(force), go: t => { tab = t; LS.set('lm_tab', t); render(); scrollTo(0, 0); },
 sync: t => { if (!['courses', 'repas', 'muscu'].includes(tab) && ['jour', 'prog', 'obj'].includes(t) && t !== tab) { tab = t; LS.set('lm_tab', t); } render(); }
};

/* ---------- Activité envoyée par le Raccourci « Toque & Forme Santé » (#sante?c=…&p=…&act=…) ---------- */
const SANTE = (() => { const h = location.hash; if (!h.startsWith('#sante')) return null; const q = new URLSearchParams(h.slice(h.indexOf('?') + 1)); return { c: q.get('c'), p: q.get('p'), v: { act: q.get('act') || '0', rest: q.get('rest') || '0', steps: q.get('steps') || '0', ex: q.get('ex') || '0', w: parseWorkouts(q.get('w')) } }; })();
/* Séances envoyées par le raccourci : « Type~Début~Durée~Valeur Unité » séparées par « ; »
   Les formats varient selon la langue de l'iPhone : on reconnaît heures, durées et calories souplement. */
function parseWorkouts(raw) {
 if (!raw || /^\[/.test(raw)) return [];
 const num = t => parseFloat(String(t).replace(/[\s\u00a0\u202f]/g, '').replace(',', '.')) || 0;
 const secs = t => { t = String(t || '').trim(); let m;
  if ((m = t.match(/^(\d+):(\d{2}):(\d{2})/))) return +m[1] * 3600 + +m[2] * 60 + +m[3];
  if ((m = t.match(/^(\d+):(\d{2})$/))) return +m[1] * 60 + +m[2];
  let s = 0, hit = false; t.replace(/([\d.,]+)\s*(h|heures?|hr|hours?)\b/gi, (_, n) => { s += num(n) * 3600; hit = true; }).replace(/([\d.,]+)\s*(min|minutes?|mn)\b/gi, (_, n) => { s += num(n) * 60; hit = true; }).replace(/([\d.,]+)\s*(s|sec|secondes?|seconds?)\b/gi, (_, n) => { s += num(n); hit = true; });
  if (hit) return Math.round(s); const n = num(t); return n >= 600 ? Math.round(n) : Math.round(n * 60); };
 return String(raw).split(';').map(x => x.split('~').map(y => y.trim())).filter(a => a[0]).slice(0, 12).map(([type, start, d, val]) => {
  const tm = String(start || '').match(/(\d{1,2})\s*[:h]\s*(\d{2})/), k = String(val || '').match(/([\d\s\u00a0\u202f.,]+)\s*(kcal|cal|kilocal)/i);
  return { name: type.slice(0, 40), type: type.slice(0, 40), start: tm ? `${tm[1].padStart(2, '0')}:${tm[2]}` : '', dur: secs(d), kcal: k ? Math.round(num(k[1])) : 0 };
 });
}
let santeDone = false;
/* Retour de la connexion Strava (#strava?c=…&p=…&t=…&n=… ou &err=…) */
const STRAVA_RET = (() => { const h = location.hash; if (!h.startsWith('#strava')) return null; const q = new URLSearchParams(h.slice(h.indexOf('?') + 1)); return { c: q.get('c'), p: q.get('p'), t: q.get('t'), n: q.get('n') || '', err: q.get('err') }; })();
let stDone = false;
function stravaScreen() {
 const r = STRAVA_RET, ok = r.t && /^p[a-z0-9]+$/i.test(r.p || '');
 if (ok && !stDone) { stDone = true; store.setMany({ [`mxst.${r.p}`]: { t: r.t, n: r.n, at: new Date().toISOString(), bad: false } }); }
 const why = { refus: 'Tu as refusé l’accès sur Strava.', scope: 'Coche « Voir les données de tes activités » sur la page Strava.', limite: 'L’appli Strava du foyer n’accepte qu’un compte : augmente sa limite dans les réglages API de Strava.', echange: 'Strava n’a pas validé la connexion : vérifie la clé secrète et l’identifiant dans Cloudflare.' }[r.err] || 'Connexion interrompue, réessaie.';
 document.querySelector('nav')?.remove();
 $('#app').innerHTML = `<div class="card lm-pin"><div class="lm-logo" style="color:${ok ? 'var(--pri)' : '#B4372C'}">${svg(ok ? '<path d="m5 12.5 4.5 4.5L19 7.5"/>' : '<path d="M6 6l12 12M18 6 6 18"/>', 48)}</div>
 <h2 class="lm-t">${ok ? 'Strava connecté' : 'Strava non connecté'}</h2>
 <p class="mut">${ok ? `Compte ${esc(r.n || 'Strava')} relié au profil ${esc(S?.mxp?.[r.p]?.name || '')}. Tes séances arrivent dans le Journal.` : esc(why)}</p>
 <button class="p big" data-lm="stdone">Continuer</button>
 <p class="mut" style="font-size:var(--t-s);margin-bottom:0">Si tu utilises Toque & Forme depuis l’écran d’accueil, tu peux fermer cette page et y revenir.</p></div>`;
}
const ymdNow = () => { const d = new Date(), z = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`; };
function santeScreen() {
 const p = SANTE.p; if (!/^p[a-z0-9]+$/i.test(p || '')) { $('#app').innerHTML = '<div class="card lm-pin">Lien du raccourci incomplet : recopie l’adresse depuis Toque & Forme → Objectifs.</div>'; return; }
 if (!santeDone) { santeDone = true; const z = n => String(n).padStart(2, '0'), t = new Date();
  store.setMany({ [`mxa.${p}.${ymdNow()}`]: { ...SANTE.v, at: `${z(t.getHours())}:${z(t.getMinutes())}` } }); }
 const n = v => Math.round(parseFloat(String(v).replace(/[\s\u00a0\u202f]/g, '').replace(',', '.')) || 0).toLocaleString('fr-FR'), nw = SANTE.v.w.length;
 document.querySelector('nav')?.remove();
 $('#app').innerHTML = `<div class="card lm-pin"><div class="lm-logo">${svg('<path d="m5 12.5 4.5 4.5L19 7.5"/>', 48)}</div><h2 class="lm-t">Activité envoyée</h2>
 <p class="mut">${n(SANTE.v.act)} kcal actives · ${n(SANTE.v.steps)} pas · ${n(SANTE.v.ex)} min d’exercice${nw ? ` · ${nw} séance${nw > 1 ? 's' : ''}` : ''}, pour ${esc(S?.mxp?.[p]?.name || 'ton profil')}.</p>
 <p class="mut" style="margin-bottom:0">Tu peux revenir dans Toque & Forme (écran d’accueil) : le Journal est à jour.</p></div>`;
}

/* ---------- Écrans ---------- */
const IC = {
 jour: '<path d="M4 11.4 10.4 5.2a2.3 2.3 0 0 1 3.2 0L20 11.4v6.1a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3z"/><path d="M9.3 15.6c1.6 1.4 3.8 1.4 5.4 0"/>',
 prog: '<path d="M4 19h16"/><path d="M7 16v-5M12 16V7M17 16v-8"/>',
 reg: '<path d="M5 7h8M17 7h2M5 17h2M11 17h8"/><circle cx="15" cy="7" r="2.2"/><circle cx="9" cy="17" r="2.2"/><path d="M5 12h3M12 12h7"/><circle cx="10" cy="12" r="2.2"/>', scan: '<path d="M4 7V5a1 1 0 0 1 1-1h2M17 4h2a1 1 0 0 1 1 1v2M20 17v2a1 1 0 0 1-1 1h-2M7 20H5a1 1 0 0 1-1-1v-2"/><path d="M8 8v8M11 8v8M14 8v8M16.5 8v8"/>',
 drive: '<path d="M4 6h2l2 10h10l2-7H7.2"/><circle cx="9.5" cy="19" r="1.3"/><circle cx="16.5" cy="19" r="1.3"/>',
 muscu: '<rect x="5.4" y="6.5" width="3.6" height="11" rx="1.8"/><rect x="15" y="6.5" width="3.6" height="11" rx="1.8"/><path d="M9 12h6M2.8 10.3v3.4M21.2 10.3v3.4"/>',
 repas: '<path d="M4 13h16a8 8 0 0 1-16 0z"/><path d="M9 9c0-1.5 1-2 1-3.5M13 9c0-1.5 1-2 1-3.5"/>',
 decouvrir: '<circle cx="12" cy="12" r="8.5"/><path d="m15.5 8.5-2 5-5 2 2-5z"/>',
 profil: '<circle cx="12" cy="8.5" r="3.6"/><path d="M5 20c.8-4 3.6-6 7-6s6.2 2 7 6"/>',
 courses: '<path d="M2.5 4h2.6l2.4 11.2h10.3L20.5 7.5H6"/><circle cx="9.5" cy="19.6" r="1.5"/><circle cx="16.8" cy="19.6" r="1.5"/>',
 plus: '<path d="M12 5v14M5 12h14"/>',
 obj: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r=".8" fill="currentColor"/>'
};
const svg = (d, s = 24) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
/* Niveau : 1 point par séance et par plat cuisiné, 2 par semaine tenue. Chaque niveau demande 5 points de plus que le précédent. Uniquement de vrais chiffres, visibles de toi seul. */
const GRADES = ['Apprenti', 'Commis', 'Demi-chef', 'Chef de partie', 'Second', 'Chef', 'Grand chef', 'Chef étoilé'];
function niveau(pid) {
 const s = window.MU?.total?.() || 0, c = window.RP?.cuisines?.(pid) || 0, t = window.MX?.totaux?.() || { jours: 0, semaines: 0 }, pts = s + c + 2 * t.semaines;
 let n = 1, bas = 0; while (pts >= bas + 5 * n) { bas += 5 * n; n++; }
 const de = 5 * n; return { s, c, t, pts, n, fait: pts - bas, de, reste: de - (pts - bas), nom: GRADES[Math.min(n, GRADES.length) - 1] };
}
function niveauHTML(pid) {
 const v = niveau(pid), pl = (n, a, b) => `<span><b>${n}</b>${n > 1 ? b : a}</span>`, mu = window.UX?.has?.('muscu') ?? true;
 return `<div class="tf-nv3">${mu || v.s ? pl(v.s, 'séance', 'séances') : pl(v.t.jours, 'jour réussi', 'jours réussis')}${pl(v.c, 'plat cuisiné', 'plats cuisinés')}${pl(v.t.semaines, 'semaine tenue', 'semaines tenues')}</div>
 <details class="tf-nv"><summary><span class="tf-nvl"><b>Niveau ${v.n} · ${v.nom}</b><small>${v.fait} / ${v.de}</small></span><span class="tf-nvb" role="img" aria-label="${v.fait} points sur ${v.de}"><i style="width:${v.fait / v.de * 100}%"></i></span><small>Encore ${v.reste} point${v.reste > 1 ? 's' : ''} pour le niveau ${v.n + 1}</small></summary><p>Une séance ou un plat cuisiné : 1 point. Une semaine tenue (4 jours réussis) : 2 points. Toi seul vois ton niveau.</p></details>`;
}
/* Onglet Profil : ta mascotte, ton nom, et l'accès à tout ce qui te concerne */
function profilPage() {
 const pid = window.MX?.me?.(), nom = window.MX?.who?.() || '', m = window.MASC && pid ? MASC.img(pid, 96, MASC.humeur()) : '';
 const t = (tb, l, ic) => `<button class="tf-pt" data-lm="tab" data-t="${tb}">${svg(IC[ic] || IC.obj, 26)}<b>${l}</b></button>`;
 return `<div class="card tf-pfhero">${m}<h2>${String(nom).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';')}</h2>${pid ? niveauHTML(pid) : ''}<div class="tf-pfrow"><button class="tf-pfb" data-ux="masc">Ma mascotte</button><button class="tf-pfb" data-rp="monprofil">Profil public</button></div></div>
 ${window.QZ?.cartes?.() || ''}<div class="tf-ptiles">${t('prog', 'Progrès', 'prog')}${t('obj', 'Objectifs', 'obj')}${['repas', 'muscu', 'decouvrir'].filter(k => !onglet(k)).map(k => t(k, ONGLETS[k], k)).join('')}${t('reglages', 'Réglages', 'reg')}${window.AB?.soutien ? `<button class="tf-pt" data-ab="soutien">${svg('<path d="M12 20s-7-4.4-7-9.6A3.9 3.9 0 0 1 12 8a3.9 3.9 0 0 1 7 2.4C19 15.600 12 20 12 20z"/>', 26)}<b>Soutenir l’app</b></button>` : ''}<button class="tf-pt" data-lm="who2">${svg(IC.profil, 26)}<b>Changer de profil</b></button></div>`;
}
const TITLES = { jour: 'Aujourd’hui', decouvrir: 'Découvrir', profil: 'Profil', repas: 'Repas', courses: 'Courses', prog: 'Progrès', muscu: 'Muscu', drive: 'Produits', obj: 'Objectifs', reglages: 'Réglages' };
const NAV0 = [['jour', 'Aujourd’hui'], ['repas', 'Repas'], ['decouvrir', 'Découvrir'], ['muscu', 'Muscu']];
/* Onglets : Aujourd’hui reste toujours, les 3 autres se choisissent (au démarrage ou dans les réglages, mxp.<id>.nav).
   Sans choix, ils suivent ce qu’on vient chercher : sans sport, Courses prend la place de Muscu ;
   quelqu’un qui vient pour la muscu (sans cuisiner) a l’onglet Muscu juste après Aujourd’hui. */
const ONGLETS = { repas: 'Repas', courses: 'Courses', decouvrir: 'Découvrir', muscu: 'Muscu', prog: 'Progrès' };
const navAuto = b => !b || !b.length ? ['repas', 'decouvrir', 'muscu'] : !b.includes('muscu') ? ['repas', 'courses', 'decouvrir'] : !b.includes('cuis') ? ['muscu', 'repas', 'decouvrir'] : ['repas', 'decouvrir', 'muscu'];
const navChoix = (nav, b) => { const c = Array.isArray(nav) ? Object.keys(ONGLETS).filter(k => nav.includes(k)).slice(0, 3) : []; return c.length ? c : navAuto(b); };
const navPerso = () => window.MX?.ready?.() ? window.MX.profil?.()?.nav : null;
const navTabs = () => [['jour', 'Aujourd’hui'], ...navChoix(navPerso(), window.UX?.buts?.()).map(k => [k, ONGLETS[k]])];
const onglet = t => navTabs().some(x => x[0] === t);
/* Ce qui reste à acheter : sur l’onglet Courses, ou sur le panier en haut s’il n’est pas dans la barre */
const aAcheter = () => (window.RP.liste().items || []).filter(x => !x.ok).length;
/* Le choix : la barre telle qu’elle sera, puis les 5 onglets à cocher. attr = attribut du bouton (questionnaire ou réglages) */
function ongletsHTML(nav, b, attr) {
 const c = navChoix(nav, b), ic = k => svg(IC[k], 20);
 return `<div class="tf-ongbar" aria-hidden="true">${['jour', ...c].map(k => `<span>${ic(k)}<small>${k === 'jour' ? 'Aujourd’hui' : ONGLETS[k]}</small></span>`).join('')}</div>
 <div class="tf-ongch" role="group" aria-label="Choisir 3 onglets au plus">${Object.entries(ONGLETS).map(([k, l]) => `<button ${attr} data-v="${k}" class="${c.includes(k) ? 'on' : ''}" aria-pressed="${c.includes(k)}">${ic(k)}${l}</button>`).join('')}</div>`;
}
/* Coche ou décoche un onglet ; rend la nouvelle liste, ou null (avec un mot) si ce n’est pas possible */
function ongletBascule(nav, b, k) {
 const c = navChoix(nav, b);
 if (c.includes(k)) { if (c.length === 1) { toast('Garde au moins un onglet'); return null; } return c.filter(x => x !== k); }
 if (c.length >= 3) { toast('3 onglets au choix : décoche-en un d’abord'); return null; }
 return Object.keys(ONGLETS).filter(x => x === k || c.includes(x));
}
window.ONG = { html: ongletsHTML, bascule: ongletBascule, choix: navChoix };
let pending = false, stravaShown = !!STRAVA_RET;
const WIDE = matchMedia('(min-width: 740px)');
addEventListener('scroll', () => { const c = document.body.classList; if (scrollY > 64) c.add('tf-scr'); else if (scrollY < 8) c.remove('tf-scr'); }, { passive: true });
WIDE.addEventListener?.('change', () => render());
/* Grand écran : l'anneau et les raccourcis à gauche, le journal des repas (la partie longue) à droite, pour ne laisser aucune colonne vide */
function deuxCol(v) {
 const t = document.createElement('div'); t.innerHTML = v; const top = [], L = [], R = [];
 [...t.children].forEach(c => (c.matches('.tf-cal,.tf-toq,.mx-type,.ban') ? top : c.matches('.mx-jn') ? R : L).push(c.outerHTML));
 return R.length && L.length ? `${top.join('')}<div class="tf-j2"><div>${L.join('')}</div><div>${R.join('')}</div></div>` : v;
}
/* Pastille de l'onglet actif : elle glisse depuis l'onglet précédent */
function pastille() {
 const barre = document.querySelector('nav .tf-tabs'), on = barre?.querySelector('button.on'); if (!on) return;
 const p = document.createElement('i'); p.className = 'tf-pil'; p.setAttribute('aria-hidden', 'true');
 p.style.cssText = `left:${on.offsetLeft}px;width:${on.offsetWidth}px`; barre.prepend(p);
 const de = pastille.x; pastille.x = on.offsetLeft;
 if (de == null || de === pastille.x || matchMedia('(prefers-reduced-motion:reduce)').matches || document.documentElement.classList.contains('no-motion')) return;
 p.animate([{ transform: `translateX(${de - pastille.x}px)` }, { transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.34,1.4,.64,1)' });
}
/* Ambiance : les couleurs du fond suivent l'heure (matin, journée, soir, nuit) */
function ambiance() {
 const h = new Date().getHours(), a = h >= 6 && h < 11 ? 'matin' : h >= 11 && h < 18 ? 'jour' : h >= 18 && h < 22 ? 'soir' : 'nuit', c = document.documentElement;
 if (c.dataset.am !== a) c.dataset.am = a;
}
setInterval(ambiance, 6e4); document.addEventListener('visibilitychange', ambiance);
function render(force) {
 ambiance();
 if (!S) return;
 if (SANTE) return santeScreen();
 if (STRAVA_RET && stravaShown) return stravaScreen();
 if (newCode) return codeScreen();
 // ne pas effacer une saisie en cours si le foyer se synchronise
 const a = document.activeElement; if (force !== true && a && $('#app').contains(a) && (/^(TEXTAREA|SELECT)$/.test(a.tagName) || (a.tagName === 'INPUT' && !/^(checkbox|radio|button|submit|range|file)$/.test(a.type)))) { pending = true; return; }
 pending = false;
 if (tab === 'scan') tab = 'jour';
 if (tab === 'drive') tab = 'courses';
 /* Aucun profil choisi (appareil neuf) : on revient à « Qui utilise ce téléphone ? », sinon la page s'affiche sans onglets */
 if (window.MX && !window.MX.ready()) tab = 'jour';
 /* Venu seulement pour les repas : l'app s'ouvre sur Repas, pas sur le compteur de calories */
 if (premierAffichage && window.MX?.ready?.() && window.MX.me?.()) { premierAffichage = false; const p = S?.mxp?.[window.MX.me()]; if (tab === 'jour' && p && !p.targets && Array.isArray(p.but) && p.but.includes('cuis') && !p.but.includes('cal') && onglet('repas')) tab = 'repas'; }
 let v;
 try { v = tab === 'reglages' ? (window.RG ? RG.view() : '') : tab === 'repas' ? (window.RP ? RP.view() : '') : tab === 'decouvrir' ? (window.RP ? RP.decPage() : '') : tab === 'profil' ? profilPage() : tab === 'courses' ? (window.RP ? RP.courses() : (window.DR ? DR.view() : '')) : tab === 'muscu' ? (window.MU ? MU.view() : '') : (window.MX ? MX.view(tab) : '');
  /* Page sortie de la barre : un bouton pour revenir */
  if (ONGLETS[tab] && tab !== 'prog' && window.MX?.ready?.() && !onglet(tab)) v = (tab === 'courses' && onglet('repas') ? '<button class="tf-back" data-lm="tab" data-t="repas">‹ Repas</button>' : '<button class="tf-back" data-lm="tab" data-t="profil">‹ Profil</button>') + v;
  if (tab === 'obj' && window.TU && window.MX?.ready?.()) v += TU.card();
  if (tab === 'jour' && window.MX?.ready?.()) {
   /* Refonte : en haut seulement ce qui est daté (coach, bilan) ; Ta journée et réglages passent sous le journal */
   const ac = window.UX?.accueil?.();
   const haut = (window.UX?.ecran?.() || '') + (window.CO?.jourCard?.() || '') + (ac ? (window.BL?.card?.() || '') + ac.now : (window.UX ? UX.jour() : ''));
   const t = document.createElement('div'); t.innerHTML = v;
   const wk = t.querySelector('.tf-cal');
   if (wk) { wk.querySelector('.tf-calh b')?.insertAdjacentHTML('afterend', window.SR?.card?.(ac?.sem) || ''); (t.querySelector('.mx-hero') || wk).insertAdjacentHTML('afterend', (window.UX?.toqui?.() || '') + haut); v = t.innerHTML; }
   const bas = (window.UX ? (ac ? '' : (UX.journee?.() || '')) + UX.run() + (UX.butCard?.() || '') : (window.MU?.card?.() || ''));
   if (bas) v = v.includes('<div class="card mx-water">') ? v.replace('<div class="card mx-water">', bas + '<div class="card mx-water">') : v + bas;
  } }
 catch (e) { console.error(e); v = `<div class="card">Oups, un souci d’affichage : ${esc(e.message)}</div>`; }
 // iPad : Aujourd'hui sur 2 colonnes (calories, journal et eau à gauche ; le reste à droite)
 if (tab === 'jour' && WIDE.matches && window.MX?.ready?.()) v = deuxCol(v);
/* Accord explicite pour les données de santé (RGPD art. 9), une fois par profil, avant toute saisie */
 const me0 = window.MX?.ready?.() ? window.MX?.me?.() : '', needOk = me0 && !S?.mxp?.[me0]?.ok;
 if (needOk) { tab = tab === 'reglages' ? 'jour' : tab; v = consentHTML(); }
 const who = window.MX?.who?.();
 /* Changement d'onglet : les cartes arrivent en cascade, l'anneau et les barres se remplissent */
 if (render.last !== tab) { const c = $('#app'); c.classList.remove('tf-in'); void c.offsetWidth; c.classList.add('tf-in'); clearTimeout(render.ti); render.ti = setTimeout(() => c.classList.remove('tf-in'), 1500); render.last = tab; }
 window.MV?.avant();
 $('#app').innerHTML = `<header><h1>${TITLES[tab]}</h1><span class="tf-offp" aria-hidden="${!OFFLINE}">Hors ligne</span><div class="lm-hr">${window.AB?.coach && window.CO ? '<button class="tf-coachq" data-co="open" aria-label="Ouvrir le mode coach">Coach</button>' : ''}${tab !== 'courses' && !onglet('courses') && window.RP?.liste && window.MX?.ready?.() ? (n => `<button class="tf-cart" data-lm="tab" data-t="courses" aria-label="Courses : ${n} à acheter">${svg(IC.courses, 20)}${n ? `<i>${n}</i>` : ''}</button>`)(aAcheter()) : ''}${who ? `<button class="mode lm-who" data-lm="who" aria-haspopup="dialog" aria-label="${esc(who)} : progrès, objectifs, réglages, changer de profil">${window.MASC ? MASC.img(MX.me(), 32, MASC.humeur()) : ''}${esc(who)}${svg('<path d="m7 10 5 5 5-5"/>', 16)}</button>` : ''}</div></header>${v}`;
 try { tfFinish(); tfFold(); } catch (e) {}
 document.querySelector('nav')?.remove();
if (needOk) { $('#app header h1').textContent = 'Bienvenue'; $('#app header .lm-hr')?.remove(); $('#ok-go')?.focus?.(); return; }
 const nc = window.MX?.ready?.() && window.RP?.liste && onglet('courses') ? aAcheter() : 0;
 if (window.MX?.ready?.()) document.body.insertAdjacentHTML('beforeend', `<nav aria-label="Onglets"><div class="tf-tabs">${navTabs().map(([t, l]) => `<button data-lm="tab" data-t="${t}" class="${tab === t || (t === 'repas' && tab === 'courses' && !onglet('courses')) ? 'on' : ''}"${tab === t ? ' aria-current="page"' : ''}${t === 'courses' && nc ? ` aria-label="Courses : ${nc} à acheter"` : ''}><b>${svg(IC[t])}${t === 'courses' && nc ? `<i class="tf-nb">${nc}</i>` : ''}</b>${l}</button>`).join('')}</div><button class="tf-plus" data-lm="plus" aria-label="Ajouter : repas, courses, séance, eau, poids" aria-haspopup="dialog">${svg(IC.plus, 28)}</button></nav>`);
 pastille();
 window.MV?.apres(tab, navTabs().map(x => x[0]));
 if (tab === 'decouvrir') window.RP?.decMount?.(); else if (tab === 'profil') {} else if (tab === 'courses') window.DR?.after?.(); else if (tab === 'muscu') window.MU?.after?.(); else window.MX?.after?.();
 window.QZ?.maybe?.();
 window.TU?.maybe?.(tab);
 if (window.MX?.ready?.()) window.PT?.check?.();
}

function consentHTML() {
 return `<div class="card tf-ok"><h3 style="margin:0 0 6px;font-size:var(--t-l)">Tes données de santé</h3>
 <p>Pour calculer tes besoins et suivre tes progrès, Toque &amp; Forme garde ton <b>poids</b>, tes <b>mensurations</b>, ce que tu <b>manges</b> et tes <b>séances</b>. Ce sont des données de santé : on a besoin de ton accord explicite.</p>
 <p>Visibles par ton foyer, hébergées à Paris. Jamais revendues, jamais de publicité ciblée, même pour Apple Santé ou Strava si tu les relies. Tu peux tout exporter ou tout effacer quand tu veux.</p>
 <details class="tf-okd"><summary>Voir le détail</summary><ul class="tf-okl"><li>Cet accord vaut aussi pour tes données Apple Santé ou Strava si tu les relies plus tard.</li><li>Elles servent uniquement à faire marcher l’app pour toi et ton foyer.</li><li>Tes photos d’évolution, et tes règles si tu les notes, restent sur ton téléphone.</li><li>Elles sont hébergées en France (Paris) et visibles seulement des membres de ton foyer. Un coach ne les voit que si tu entres son code, et seulement ce que la page Confidentialité indique.</li><li>Tu peux retirer ton accord à tout moment en supprimant ton profil (Réglages → Mes données) : tout est alors effacé. Tu peux aussi tout exporter.</li></ul></details>
 <p class="mut" style="font-size:var(--t-s)">Détails dans la page <a href="confidentialite.html">Confidentialité</a>. L’app donne des estimations et ne remplace pas un médecin. Réservée aux 16 ans et plus.</p>
 <button class="p big" id="ok-go" data-lm="okyes">J’accepte l’utilisation de mes données de santé</button>
 <button class="big" data-lm="okno" style="margin-top:8px">Je refuse</button>
 <div id="ok-no" hidden><p class="mut" style="font-size:var(--t-s)">Sans ton accord, l’app ne peut pas garder ton journal ni ton suivi. Tu peux supprimer ce profil, ou revenir quand tu veux.</p><button class="big tf-dang" data-mx="delp">Supprimer ce profil</button></div></div>`;
}
function pinScreen(msg) {
 document.querySelector('nav')?.remove();
 const pre = (location.hash.match(/(?:rejoindre|code)=([A-Za-z0-9-]+)/) || [])[1] || '';
 const open = !!(msg || pre);
 const F = [
  ['<path d="M4 7V5a1 1 0 0 1 1-1h2M17 4h2a1 1 0 0 1 1 1v2M20 17v2a1 1 0 0 1-1 1h-2M7 20H5a1 1 0 0 1-1-1v-2"/><path d="M8 8v8M11 8v8M14 8v8M16.5 8v8"/>', 'Scanne tes produits', 'Code-barres ou nom : calories et macros exactes, grâce à Open Food Facts.'],
  ['<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r=".8" fill="currentColor"/>', 'Des objectifs faits pour toi', 'Calculés selon ton profil, plus hauts les jours de sport.'],
  ['<path d="M6.5 7v10M17.5 7v10M3.5 9.5v5M20.5 9.5v5M6.5 12h11"/>', 'Muscu guidée', 'Séances prêtes, exercice par exercice, charges qui montent quand tu progresses.']
 ];
 $('#app').innerHTML = `<div class="lm-wel">
  <div class="lm-logo"><img src="icons/icon.svg" alt="" width="104" height="104"></div>
  <h1 class="lm-t">Toque & Forme</h1>
  <p class="lm-sub">Repas, courses et muscu, sans prise de tête.</p>
  <ul class="lm-feat">${F.map(([i, t, d]) => `<li><span class="oi">${svg(i, 22)}</span><span><b>${t}</b>${d}</span></li>`).join('')}</ul>
  <button class="p big" data-lm="create">Commencer</button>
  <details class="lm-has" ${open ? 'open' : ''}><summary>J’ai déjà un code</summary>
   <label class="mut" for="lmcode">Code de ton espace ou de ton foyer Menu Maison</label>
   <input id="lmcode" autocomplete="off" autocapitalize="characters" placeholder="XXXX-XXXX-XXXX" value="${esc(fmtCode(pre))}">
   ${msg ? `<p class="lm-err" role="alert">${esc(msg)}</p>` : ''}
   <button class="big" data-lm="join">Se connecter</button>
  </details>
  <p class="lm-legal">Tes données restent à toi : pas de publicité ciblée, pas de revente. <a href="confidentialite.html">Confidentialité</a> · <a href="conditions.html">Conditions</a> · <a href="mentions-legales.html">Mentions légales</a></p>
 </div>`;
}

// Ouverture : l'animation est en CSS par-dessus l'app qui démarre dessous ; on la retire dès qu'elle est finie
$('#ouv')?.addEventListener('animationend', e => { if (e.target.id === 'ouv') { e.target.remove(); document.documentElement.classList.remove('ouv'); } });

/* Nouveau foyer (sans Menu Maison) : même format, Menu Maison le complétera s'il est ouvert un jour avec ce code */
const genCode = () => { const A = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', r = crypto.getRandomValues(new Uint8Array(12)); return [...r].map(x => A[x % A.length]).join(''); };
async function createFoyer() {
 $('#app').innerHTML = '<div class="card mut lm-pin" role="status">Préparation de ton espace…</div>';
 const z = n => String(n).padStart(2, '0'), d = new Date(); d.setDate(d.getDate() + ((6 - d.getDay() + 7) % 7));
 const data = { plats: {}, menu: {}, liste: {}, rec: [], stock: {}, hab: [], debut: `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`, pret: null, v: 1, origin: 'la-macro' };
 try {
  let code = genCode(), tries = 0;
  while (tries++ < 3) { const ex = await rpc('nc_get', { p_code: code }).catch(() => null); if (!ex) break; code = genCode(); }
  await rpc('nc_create', { p_code: code, p_data: data });
  newCode = code; await connect(code);
 } catch (e) { pinScreen('Impossible de créer ton espace : vérifie la connexion internet. (' + e.message + ')'); }
}
let newCode = null;
function codeScreen() {
 const c = newCode, link = `${window.APP_URL || location.origin + location.pathname}#rejoindre=${c}`;
 document.querySelector('nav')?.remove();
 $('#app').innerHTML = `<div class="card lm-pin"><h2 class="lm-t">Ton espace est prêt</h2>
 <p class="mut">Garde ce code : il sert à retrouver tes données sur un autre téléphone et à inviter ta famille si tu veux.</p>
 <div class="lm-code">${esc(fmtCode(c))}</div>
 <div class="row" style="margin:14px 0 6px"><button class="big" data-lm="copycode" style="flex:1">Copier le code</button><button class="big" data-lm="copylink" style="flex:1">Lien d’invitation</button></div>
 <p class="mut" style="font-size:var(--t-s)">Une personne invitée ouvre le lien et crée son propre profil : chacun garde son journal.</p>
 <button class="p big" data-lm="go">Continuer</button></div>`;
 window._lmLink = link;
}

/* ---------- Écrans de connexion (serveur Toque & Forme) ---------- */
const FEAT = () => [
 [IC.repas, 'Repas de la semaine et courses', 'Choisis tes plats : portions et liste de courses se calculent toutes seules.'],
 ['<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r=".8" fill="currentColor"/>', 'Des objectifs faits pour toi', 'Calories et protéines selon ton profil, plus hauts les jours de sport.'],
 ['<path d="M6.5 7v10M17.5 7v10M3.5 9.5v5M20.5 9.5v5M6.5 12h11"/>', 'Muscu guidée', 'Programmes prêts, exercice par exercice, charges qui montent quand tu progresses.']];
const welcome = inner => { document.querySelector('nav')?.remove(); $('#app').innerHTML = `<div class="lm-wel">
  <div class="lm-logo"><img src="icons/icon.svg" alt="" width="104" height="104"></div>
  <h1 class="lm-t">Toque & Forme</h1><p class="lm-sub">Repas, courses et muscu, sans prise de tête.</p>${inner}
  <p class="lm-legal">Tes données restent à toi : pas de publicité ciblée, pas de revente. <a href="confidentialite.html">Confidentialité</a> · <a href="conditions.html">Conditions</a> · <a href="mentions-legales.html">Mentions légales</a><br>Un problème ? <a href="mailto:toqueforme@gmail.com?subject=Toque%20%26%20Forme%20%3A%20probl%C3%A8me">Écris-nous</a></p></div>`; };
/* Lien de partage ouvert sans être connecté : on montre qui partage et quoi, jamais le contenu (il faut l'app) */
const PT_FAUX = ['Développé couché', 'Rowing haltère', 'Élévations latérales', 'Gainage'], PL_FAUX = ['Poulet riz brocolis', 'Chili con carne', 'Curry de pois chiches'];
const isIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
async function partageScreen(code, step) {
 const c = String(code).toUpperCase().replace(/[^A-Z0-9]/g, ''), cf = c.replace(/^(.{4})(.+)$/, '$1-$2');
 welcome('<p class="mut" role="status">Chargement…</p>');
 let p = null; try { const r = await fetch(`${TF_URL}/rest/v1/rpc/tf_share_peek`, { method: 'POST', headers: { apikey: TF_KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ p_code: c }) }); if (r.ok) p = await r.json(); } catch (e) {}
 const sem = p?.kind === 'semaine', qui = p?.de ? esc(p.de) : 'Quelqu’un';
 const faux = (sem ? PL_FAUX : PT_FAUX).map(x => `<div class="pt-li"><span class="grow">${x}</span><span class="mut">${sem ? '2 repas' : '4 × 10'}</span></div>`).join('');
 const titre = !p ? 'Ce partage n’existe plus' : sem ? `${qui} t’a partagé sa semaine de plats` : `${qui} t’a partagé une séance${p.titre ? ` : « ${esc(p.titre)} »` : ''}`;
 const inst = isIOS() ? '<ol class="pt-ol"><li>Dans Safari, touche le bouton <b>Partager</b> (carré avec une flèche).</li><li>Choisis <b>Sur l’écran d’accueil</b>, puis <b>Ajouter</b>.</li><li>Ouvre Toque & Forme depuis l’icône et crée ton compte.</li></ol>'
  : '<ol class="pt-ol"><li>Dans le menu du navigateur (⋮), touche <b>Installer l’application</b> ou <b>Ajouter à l’écran d’accueil</b>.</li><li>Ouvre Toque & Forme depuis l’icône et crée ton compte.</li></ol>';
 document.querySelector('.lm-wel').innerHTML = `<div class="lm-logo"><img src="icons/icon.svg" alt="" width="80" height="80"></div>
  <h1 class="lm-t pt-tt">${titre}</h1>
  ${p ? `<div class="card pt-blur" aria-hidden="true">${faux}</div><p class="mut">Pour ${sem ? `voir ${p.n ? `ses ${p.n} plats` : 'ses plats'}` : 'voir la séance'}, il te faut Toque & Forme. C’est gratuit.</p>` : '<p class="mut">Le lien a plus de 30 jours ou n’est pas complet. Demande un nouveau lien.</p>'}
  ${step === 'inst' ? `<div class="card" style="text-align:left"><h3 style="margin-top:0">Installer Toque & Forme</h3>${inst}<p class="mut" style="margin-bottom:0">Ensuite, dans l’app : <b>Réglages › Partages reçus</b>, tape le code <b>${cf}</b>.</p></div>
   <button class="p big" data-lm="ptlogin" style="margin-top:12px">Continuer ici, dans le navigateur</button>`
  : `<button class="p big" data-lm="ptinst">Installer Toque & Forme</button>
   <button class="big" data-lm="ptlogin" style="margin-top:8px">J’ai déjà un compte : me connecter</button>`}
  ${p ? `<p class="mut pt-fine">Déjà l’app sur ton écran d’accueil ? Ouvre-la, puis Réglages › Partages reçus, et tape le code <b>${cf}</b>.</p>` : ''}
  <p class="lm-legal"><a href="confidentialite.html">Confidentialité</a> · <a href="conditions.html">Conditions</a></p>`;
}
/* Inscription par e-mail et mot de passe ; le code par e-mail reste là (comptes sans mot de passe, mot de passe oublié) */
let MODE = null;
/* Mot de passe tapé avant le code par e-mail : gardé en mémoire seulement, posé sur le compte à la confirmation */
let ATTENTE = null;
const neuf = () => (MODE || (LS.get('tf_deja') ? 'in' : 'new')) === 'new';
const mailOk = m => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(m), tropVite = e => /rate|limit|seconds/i.test(e.message);
/* Phase de test : un nouveau compte demande un code (de test, ou l'invitation d'un foyer). Le serveur vérifie de toute façon. */
let SAISI = '';
const REFUSE = 'Inscription refusée : vérifie ton code d’invitation, les places sont peut-être toutes prises.';
const codeNet = c => String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
async function accesCode(c) {
 let e = 'libre';
 try { const r = await fetch(`${TF_URL}/rest/v1/rpc/tf_acces_verif`, { method: 'POST', headers: { apikey: TF_KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ p_code: c }) }); if (r.ok) e = await r.json(); } catch (x) {}
 if (e === 'foyer') LS.set('tf_join', c);
 if (e === 'plein') return 'Toutes les places de ce code sont prises. Écris à toqueforme@gmail.com.';
 if (e === 'faux') return c ? 'Ce code d’invitation n’est pas reconnu.' : 'Écris ton code d’invitation : l’app est en test, sur invitation.';
 return '';
}
/* Quand l'inscription est ouverte à tous (tous les codes désactivés côté serveur), la case du code disparaît.
   En cas de doute (pas de réseau, réponse inattendue), elle reste affichée. */
async function champCode() {
 let libre = false;
 try { const r = await fetch(`${TF_URL}/rest/v1/rpc/tf_acces_verif`, { method: 'POST', headers: { apikey: TF_KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ p_code: '' }) }); libre = r.ok && await r.json() === 'libre'; } catch (x) {}
 if (libre) document.querySelectorAll('#tfcode, label[for="tfcode"]').forEach(x => x.style.display = 'none');
}
/* Nom d'utilisateur : demandé à l'inscription, il devient le pseudo du profil public (tf_prof), enregistré à la première connexion */
let NOM = '';
const nomOk = v => /^[\p{L}\p{N}_.\- ]{3,20}$/u.test(v) && /[\p{L}\p{N}]/u.test(v);
const nomPropre = v => window.PROPRE(v) && !/conn?ard|connass|salope|encul|pouffiass|couille|bitte|fuck|nigg|hitler|nazi/.test(v.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase());
function nomRefus() {
 NOM = ($('#tfnom')?.value || '').trim();
 if (!nomOk(NOM)) return 'Choisis un nom d’utilisateur de 3 à 20 caractères (lettres, chiffres, espace, point, tiret ou _).';
 return nomPropre(NOM) ? '' : 'Choisis un autre nom d’utilisateur.';
}
const nomGarde = (m, p, voir) => LS.set('tf_pseudo', JSON.stringify({ m: m.toLowerCase(), p, voir }));
const nomAttente = () => { try { return JSON.parse(LS.get('tf_pseudo')); } catch (e) { return null; } };
/* Compte confirmé sur un autre téléphone : le nom est aussi gardé sur le compte. Une inscription jamais confirmée a pu être faite
   par quelqu'un d'autre avec cette adresse : ce nom-là est seulement proposé, jamais publié sans un « Enregistrer » */
const nomDuCompte = j => { const p = j.user?.user_metadata?.tf_pseudo, m = j.user?.email; if (typeof p === 'string' && m && nomOk(p) && nomAttente()?.m !== m.toLowerCase()) nomGarde(m, p, 1); };
async function posePseudo() {
 const a = nomAttente(); if (!a || !SESS || a.m !== String(SESS.email).toLowerCase()) return;
 const fini = p => { LS.del('tf_pseudo'); if (p) LS.set('tf_pseudo_ok', p); };
 const m = await trpc('tf_prof_mine'); if (m) return fini(m.pseudo);
 if (a.voir || !nomPropre(a.p)) return nomFiche(nomPropre(a.p) ? a.p : '');
 try { await trpc('tf_prof_save', { p_pseudo: a.p, p_bio: null, p_reseaux: {} }); fini(a.p); }
 catch (e) { if (/pris|invalide/.test(e.message)) nomFiche('', a.p); else throw e; }
}
function nomFiche(propose, pris) {
 document.getElementById('tfps')?.remove();
 document.body.insertAdjacentHTML('beforeend', `<div id="tfps" style="position:fixed;inset:0;z-index:40;display:flex;align-items:flex-end;justify-content:center;background:rgba(21,32,70,.32)"><div class="sheet" role="dialog" aria-modal="true" aria-labelledby="tfpst">
  <h3 id="tfpst">${pris ? 'Ce nom est déjà pris' : 'Ton nom d’utilisateur'}</h3><p class="mut">${pris ? `« ${esc(pris)} » appartient à quelqu’un d’autre. Choisis-en un autre pour ton profil public.` : 'Les autres le verront sur ton profil public. Vérifie-le avant d’enregistrer.'}</p>
  <label class="tf-lab" for="tfps2">Nom d’utilisateur</label><input id="tfps2" maxlength="20" autocomplete="off" enterkeyhint="done" value="${esc(propose)}">
  <p class="lm-err" role="alert"></p>
  <button class="p big" data-lm="tfpsok">Enregistrer</button><button class="big" data-lm="tfpsno" style="margin-top:8px">Plus tard</button></div></div>`);
}
async function tfNomAutre() {
 const p = ($('#tfps2')?.value || '').trim(), err = t => { $('#tfps .lm-err').textContent = t; };
 if (!nomOk(p)) return err('3 à 20 caractères : lettres, chiffres, espace, point, tiret ou _.');
 if (!nomPropre(p)) return err('Choisis un autre nom d’utilisateur.');
 try { await trpc('tf_prof_save', { p_pseudo: p, p_bio: null, p_reseaux: {} }); }
 catch (e) { return err(/pris/.test(e.message) ? 'Ce nom est déjà pris aussi.' : 'Impossible pour le moment, vérifie ta connexion.'); }
 LS.del('tf_pseudo'); LS.set('tf_pseudo_ok', p); document.getElementById('tfps')?.remove(); toast('Nom d’utilisateur enregistré');
}
const keepBox = () => `<label class="tf-chk tf-keep"><input type="checkbox" id="tfkeep" ${LS.get('tf_keep') !== '0' ? 'checked' : ''}> Rester connecté sur cet appareil</label>`;
const gardeStockage = () => { if (LS.get('tf_keep') !== '0') navigator.storage?.persist?.().catch(() => {}); };
/* Mot de passe oublié : un code par e-mail, puis on choisit le nouveau mot de passe avant d'entrer */
let RESET = '', RESETJ = null;
async function tfOubli() {
 const m = ($('#tfmail')?.value || '').trim(); EMAIL = m;
 if (!mailOk(m)) return loginScreen('Écris ton adresse e-mail, puis touche « Mot de passe oublié ».');
 if (m.toLowerCase() === DEMO) return demoScreen();
 $('[data-lm=tfoubli]')?.setAttribute('disabled', '');
 try { await authCall('otp', { email: m, create_user: false }); RESET = m; ATTENTE = null; SENT_AT = Date.now(); otpScreen(); }
 catch (e) { loginScreen(tropVite(e) ? 'Trop de demandes : attends une minute et réessaie.' : /not allowed|not found/i.test(e.message) ? 'Aucun compte avec cet e-mail.' : 'Envoi impossible : vérifie ta connexion.'); }
}
function mdpScreen() {
 welcome(`<h2 class="tf-insc">Nouveau mot de passe</h2>
  <input type="email" autocomplete="username" value="${esc(EMAIL)}" readonly aria-label="Ton e-mail">
  <label class="mut" for="tfnew">Nouveau mot de passe (8 caractères au moins)</label>
  <input id="tfnew" type="password" autocomplete="new-password" enterkeyhint="done" maxlength="72">
  <p class="lm-err" role="alert"></p>
  <button class="p big" data-lm="tfnew">Enregistrer et me connecter</button>
  <button class="big" data-lm="tfback" style="margin-top:8px">Annuler</button>`);
 $('#tfnew')?.focus();
}
async function tfNouveau() {
 const password = $('#tfnew')?.value || '', err = t => { const x = $('.lm-err'); if (x) x.textContent = t; }, b = $('[data-lm=tfnew]');
 if (!RESETJ || b?.disabled) return; if (password.length < 8) return err('Choisis un mot de passe d’au moins 8 caractères.');
 if (b) b.disabled = true;
 const refus = await mdpEnvoie(RESETJ, password); if (refus) { if (b) b.disabled = false; return err(refus); }
 const j = RESETJ; RESET = ''; RESETJ = null; LS.set('tf_mdp', ''); saveSess(j); toast('Mot de passe enregistré'); afterLogin();
}
/* Changer de mot de passe depuis le Profil : avec l'actuel, ou avec un code par e-mail (comptes créés par code, mot de passe oublié) */
let CH = null;
function chFiche(code) {
 if (!SESS?.email) return; if (SESS.email.toLowerCase() === DEMO) return toast('Ce compte de démonstration garde son mot de passe');
 CH = { code: !!code, j: null }; document.getElementById('tfch')?.remove();
 document.body.insertAdjacentHTML('beforeend', `<div id="tfch" style="position:fixed;inset:0;z-index:30;display:flex;align-items:flex-end;justify-content:center;background:rgba(21,32,70,.32)"><div class="sheet" role="dialog" aria-modal="true" aria-labelledby="tfcht">
  <h3 id="tfcht">Changer mon mot de passe</h3>
  <input type="email" autocomplete="username" value="${esc(SESS.email)}" readonly hidden>
  ${code ? `<p class="mut">Code envoyé à <b>${esc(SESS.email)}</b>. Regarde aussi dans les indésirables.</p><label class="tf-lab" for="tfcha">Code reçu par e-mail</label><input id="tfcha" inputmode="numeric" autocomplete="one-time-code" maxlength="14">`
   : '<label class="tf-lab" for="tfcha">Mot de passe actuel</label><input id="tfcha" type="password" autocomplete="current-password" maxlength="72">'}
  <label class="tf-lab" for="tfchn">Nouveau mot de passe (8 caractères au moins)</label><input id="tfchn" type="password" autocomplete="new-password" enterkeyhint="done" maxlength="72">
  <p class="lm-err" role="alert"></p>
  <button class="p big" data-lm="tfchok">Enregistrer</button>
  ${code ? '' : '<button class="tf-implnk" data-lm="tfchcode" style="display:block;margin:6px auto;min-height:44px">Je ne le connais pas : recevoir un code</button>'}
  <button class="big" data-lm="tfchno" style="margin-top:8px">Annuler</button></div></div>`);
 $('#tfcha')?.focus();
}
const chErr = t => { const x = $('#tfch .lm-err'); if (x) x.textContent = t; };
async function chCode() {
 try { await authCall('otp', { email: SESS.email, create_user: false }); chFiche(true); }
 catch (e) { chErr(tropVite(e) ? 'Trop de demandes : attends une minute et réessaie.' : 'Envoi impossible : vérifie ta connexion.'); }
}
async function chOk() {
 const a = ($('#tfcha')?.value || ''), password = $('#tfchn')?.value || '', b = $('[data-lm=tfchok]'), ch = CH;
 if (!ch || !SESS || b?.disabled) return;
 if (!ch.j && !a) return chErr(ch.code ? 'Tape le code reçu par e-mail.' : 'Écris ton mot de passe actuel.');
 if (password.length < 8) return chErr('Choisis un nouveau mot de passe d’au moins 8 caractères.');
 b.disabled = true; const non = t => { b.disabled = false; chErr(t); };
 try { ch.j = ch.j || await (ch.code ? authCall('verify', { type: 'email', email: SESS.email, token: a.replace(/\D/g, '') }) : authCall('token?grant_type=password', { email: SESS.email, password: a })); }
 catch (e) { return non(e instanceof TypeError ? 'Pas de connexion : vérifie le réseau et réessaie.' : tropVite(e) ? 'Trop de demandes : attends une minute et réessaie.' : ch.code ? 'Code incorrect ou expiré.' : 'Mot de passe actuel incorrect.'); }
 const refus = await mdpEnvoie(ch.j, password); if (refus) return non(refus);
 if (CH !== ch) return; saveSess(ch.j); CH = null; document.getElementById('tfch')?.remove(); toast('Mot de passe changé');
}
/* Pose le mot de passe sur le compte ; rend le message à afficher si le serveur refuse */
async function mdpEnvoie(j, password) {
 let r, d = {};
 try { r = await fetch(`${TF_URL}/auth/v1/user`, { method: 'PUT', headers: { apikey: TF_KEY, Authorization: `Bearer ${j.access_token}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ password }) }); if (!r.ok) d = await r.json().catch(() => ({})); }
 catch (e) { return 'Pas de connexion : vérifie le réseau et réessaie.'; }
 if (r.ok || d.error_code === 'same_password' || /different from the old/i.test(d.msg || d.message || '')) return '';
 return /weak|password should/i.test(`${d.error_code} ${d.msg || d.message || ''}`) ? 'Ce mot de passe est trop simple : choisis-en un plus long.' : 'Impossible pour le moment. Annule et réessaie.';
}
async function tfMdp() {
 const m = ($('#tfmail')?.value || '').trim(), password = $('#tfpw')?.value || '', inscrit = neuf();
 if (inscrit) { NOM = ($('#tfnom')?.value ?? NOM).trim(); SAISI = codeNet($('#tfcode')?.value); }
 const non = t => { EMAIL = m; loginScreen(t); const i = $('#tfpw'); if (i) i.value = password; };
 if (!mailOk(m)) return non('Écris une adresse e-mail valide.');
 if (inscrit ? password.length < 8 : !password) return non(inscrit ? 'Choisis un mot de passe d’au moins 8 caractères.' : 'Écris ton mot de passe.');
 EMAIL = m; const b = $('[data-lm=tfmdp]'); if (b?.disabled) return; if (b) b.disabled = true;
 if (inscrit) { const refus = nomRefus() || await accesCode(SAISI); if (refus) return non(refus); }
 RESET = ''; gardeStockage();
 try {
  const j = await authCall(inscrit ? 'signup' : 'token?grant_type=password', inscrit ? { email: m, password, data: { tf_code: SAISI, tf_pseudo: NOM } } : { email: m, password });
  if (j.access_token) { if (inscrit) nomGarde(m, NOM); nomDuCompte(j); saveSess(j); return afterLogin(); }
  if (j.identities && !j.identities.length) { MODE = 'in'; return loginScreen('Un compte existe déjà avec cet e-mail : écris son mot de passe, ou reçois un code.'); }
  if (inscrit) nomGarde(m, NOM); ATTENTE = { m, password }; SENT_AT = Date.now(); otpScreen();
 } catch (e) {
  if (/not confirmed/i.test(e.message)) { ATTENTE = { m, password }; try { await authCall('otp', { email: m, create_user: false }); SENT_AT = Date.now(); return otpScreen(); } catch (e2) {} }
  non(tropVite(e) ? 'Trop de demandes : attends une minute et réessaie.' : /database|saving new user/i.test(e.message) ? REFUSE : /invalid login/i.test(e.message) ? 'E-mail ou mot de passe incorrect. Pas encore de mot de passe ? Reçois un code.' : /password/i.test(e.message) ? 'Ce mot de passe est trop simple : choisis-en un plus long.' : 'Impossible pour le moment : vérifie ta connexion.');
 }
}
function loginScreen(msg) {
 welcome(`<ul class="lm-feat">${FEAT().map(([i, t, d]) => `<li><span class="oi">${svg(i, 22)}</span><span><b>${t}</b>${d}</span></li>`).join('')}</ul>
  <div class="tf-oauth" hidden>
   <button class="big tf-apple" data-lm="oauth" data-p="apple"><svg viewBox="0 0 17 20" width="17" height="20" aria-hidden="true"><path fill="currentColor" d="M14.1 10.6c0-2.6 2.1-3.8 2.2-3.9-1.2-1.8-3.1-2-3.7-2-1.6-.2-3.1.9-3.9.9-.8 0-2-.9-3.4-.9C3.6 4.8 2 5.8 1.1 7.4c-1.8 3.2-.5 7.9 1.3 10.5.9 1.3 1.9 2.7 3.2 2.6 1.3-.1 1.8-.8 3.3-.8 1.6 0 2 .8 3.4.8 1.4 0 2.3-1.3 3.1-2.6 1-1.5 1.4-2.9 1.4-3-.1 0-2.7-1-2.7-4.3zM11.6 3c.7-.9 1.2-2 1-3.1-1 0-2.2.7-2.9 1.5-.6.7-1.2 1.9-1 3 1.1.1 2.2-.6 2.9-1.4z"/></svg>Continuer avec Apple</button>
   <button class="big tf-google" data-lm="oauth" data-p="google"><svg viewBox="0 0 48 48" width="18" height="18" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.6 5.4 2.6 13.3l7.9 6.1C12.4 13.7 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M46.1 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.4c-.5 2.9-2.2 5.4-4.6 7l7.4 5.8c4.3-4 6.9-9.9 6.9-17.3z"/><path fill="#FBBC05" d="M10.5 28.6c-.5-1.4-.8-3-.8-4.6s.3-3.2.8-4.6l-7.9-6.1C.9 16.6 0 20.2 0 24s.9 7.4 2.6 10.7l7.9-6.1z"/><path fill="#3150AB" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.4-5.8c-2.1 1.4-4.8 2.3-8.5 2.3-6.3 0-11.6-4.2-13.5-10l-7.9 6.1C6.6 42.6 14.6 48 24 48z"/></svg>Continuer avec Google</button>
  </div>
  <p class="tf-ou" aria-hidden="true" hidden><span>ou avec ton e-mail</span></p>
  <h2 class="tf-insc">${neuf() ? 'Créer mon compte' : 'Me connecter'}</h2>
  ${neuf() ? `<label class="mut" for="tfnom">Nom d’utilisateur (visible sur ton profil public)</label>
  <input id="tfnom" autocomplete="nickname" autocapitalize="off" enterkeyhint="next" maxlength="20" placeholder="Ex. ChefLéa" value="${esc(NOM)}">` : ''}
  <label class="mut" for="tfmail">Ton e-mail</label>
  <input id="tfmail" type="email" autocomplete="email" inputmode="email" enterkeyhint="next" placeholder="prenom@exemple.fr" value="${esc(EMAIL)}">
  <label class="mut" for="tfpw">Mot de passe${neuf() ? ' (8 caractères au moins)' : ''}</label>
  <input id="tfpw" type="password" autocomplete="${neuf() ? 'new-password' : 'current-password'}" enterkeyhint="go" maxlength="72">
  ${neuf() ? `<label class="mut" for="tfcode">Code d’invitation</label>
  <input id="tfcode" autocomplete="off" autocapitalize="characters" enterkeyhint="go" maxlength="20" value="${esc(SAISI || LS.get('tf_join') || '')}">` : ''}
  ${keepBox()}
  ${msg ? `<p class="lm-err" role="alert">${esc(msg)}</p>` : ''}
  <button class="p big" data-lm="tfmdp">${neuf() ? 'Créer mon compte' : 'Me connecter'}</button>
  ${neuf() ? '' : '<button class="tf-implnk tf-code" data-lm="tfoubli">Mot de passe oublié ?</button>'}
  <button class="big" data-lm="tfmode" style="margin-top:8px">${neuf() ? 'J’ai déjà un compte' : 'Créer un compte'}</button>
  <button class="tf-implnk tf-code" data-lm="tfsend">Recevoir plutôt un code par e-mail</button>`);
 oauthBoutons();
 if (neuf()) champCode();
}
/* Apple et Google ne s'affichent que s'ils sont activés sur le serveur : pas de bouton qui répond « bientôt » */
let EXT = null;
async function oauthBoutons() {
 if (!EXT) EXT = window.NATIVE?.oauth ? { apple: 1, google: 1 } : await fetch(`${TF_URL}/auth/v1/settings`, { headers: { apikey: TF_KEY } }).then(r => r.json()).then(j => j.external || null).catch(() => null);
 const box = $('.tf-oauth'); if (!box || !EXT) return; let n = 0;
 box.querySelectorAll('[data-p]').forEach(b => { b.hidden = !EXT[b.dataset.p]; if (!b.hidden) n++; });
 box.hidden = $('.tf-ou').hidden = !n;
}
function otpScreen(msg) {
 welcome(`${RESET === EMAIL ? '<h2 class="tf-insc">Mot de passe oublié</h2><p>Tape le code, tu choisiras ensuite un nouveau mot de passe.</p>' : ''}<p>Code envoyé à <b>${esc(EMAIL)}</b>. Il peut mettre une minute à arriver : regarde aussi dans les indésirables et l’onglet Promotions.</p>
  <label class="mut" for="tfotp">Code reçu par e-mail</label>
  <div class="tf-otp" id="tfotpb"><div class="tf-otpc" aria-hidden="true"></div><input id="tfotp" inputmode="numeric" autocomplete="one-time-code" enterkeyhint="done" maxlength="14"></div>
  <p class="lm-err" id="tfotpe" role="alert">${msg ? esc(msg) : ''}</p>
  ${keepBox()}
  <button class="p big" data-lm="tfverify">${RESET === EMAIL ? 'Continuer' : 'Me connecter'}</button>
  <button class="big" data-lm="tfresend" style="margin-top:8px" disabled>Renvoyer un code</button>
  <button class="big" data-lm="tfback" style="margin-top:8px">Changer d’e-mail</button>`);
 cases(); setTimeout(() => $('#tfotp')?.focus(), 50); resendTick();
}
/* Cases du code : un seul champ (invisible) par-dessus, pour garder le remplissage automatique et le collage ; une case de plus si le code est plus long.
   OTP_LEN = « Email OTP Length » réglé dans Supabase. */
const OTP_LEN = 8;
function cases() {
 const c = $('#tfotpb .tf-otpc'), i = $('#tfotp'); if (!c || !i) return; const v = i.value.replace(/\D/g, ''), n = Math.max(OTP_LEN, v.length);
 c.innerHTML = Array.from({ length: n }, (_, k) => `<span class="${v[k] ? 'plein' : k === v.length ? 'ici' : ''}">${v[k] || ''}</span>`).join('');
}
let OTPV = false;
function otpFaux(msg, vider) {
 const b = $('#tfotpb'); if (!b) return otpScreen(msg);
 $('#tfotpe').textContent = msg; b.classList.remove('faux'); void b.offsetWidth; b.classList.add('faux'); window.FB?.go?.('set');
 if (vider) setTimeout(() => { const i = $('#tfotp'); if (i && b.isConnected && b.classList.contains('faux')) { i.value = ''; b.classList.remove('faux'); cases(); i.focus(); } }, 900);
}
/* « Renvoyer un code » : le serveur n'accepte qu'un envoi par minute */
let SENT_AT = 0, RTIMER = null;
function resendTick() {
 clearTimeout(RTIMER); const b = $('[data-lm=tfresend]'); if (!b) return;
 const left = Math.ceil((SENT_AT + 60000 - Date.now()) / 1000);
 if (left > 0) { b.disabled = true; b.textContent = `Renvoyer un code (dans ${left} s)`; RTIMER = setTimeout(resendTick, 1000); }
 else { b.disabled = false; b.textContent = 'Renvoyer un code'; }
}
async function tfResend() {
 if (Date.now() - SENT_AT < 60000) return; const b = $('[data-lm=tfresend]'); if (b) { b.disabled = true; b.textContent = 'Envoi…'; }
 try { await authCall('otp', { email: EMAIL, create_user: false }); SENT_AT = Date.now(); otpScreen(); toast('Nouveau code envoyé. Utilise le dernier reçu.'); }
 catch (e) { otpScreen(/rate|limit|seconds/i.test(e.message) ? 'Trop de demandes : attends une minute et réessaie.' : 'Envoi impossible : vérifie ta connexion. (' + e.message + ')'); }
}
/* Compte de démonstration des testeurs d'Apple : ils ne reçoivent pas l'e-mail du code, ce seul compte entre donc avec un mot de passe.
   Le mot de passe n'est pas ici : il se règle dans Supabase et se donne à Apple dans App Store Connect (ios-app/README.md). */
const DEMO = 'toqueforme+apple@gmail.com';
function demoScreen(msg) {
 welcome(`<p>Compte de démonstration <b>${esc(DEMO)}</b></p>
  <label class="mut" for="tfpass">Mot de passe</label><input id="tfpass" type="password" autocomplete="current-password" enterkeyhint="go">
  <p class="lm-err" role="alert">${msg ? esc(msg) : ''}</p>
  <button class="p big" data-lm="tfdemo">Me connecter</button>
  <button class="big" data-lm="tfback" style="margin-top:8px">Changer d’e-mail</button>`);
}
async function tfDemo() {
 const password = $('#tfpass')?.value || ''; if (!password) return demoScreen('Écris le mot de passe.');
 try { saveSess(await authCall('token?grant_type=password', { email: DEMO, password })); } catch (e) { return demoScreen('Mot de passe incorrect, ou pas de réseau.'); }
 afterLogin();
}
async function tfSend() {
 const m = ($('#tfmail')?.value || '').trim(); if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(m)) return loginScreen('Écris une adresse e-mail valide.');
 EMAIL = m; if (m.toLowerCase() === DEMO) return demoScreen(); RESET = ''; NOM = ($('#tfnom')?.value || NOM).trim(); let inscrit = neuf(); if (inscrit) SAISI = codeNet($('#tfcode')?.value); const password = $('#tfpw')?.value || ''; $('[data-lm=tfsend]')?.setAttribute('disabled', '');
 const refuse = t => { loginScreen(t); const i = $('#tfpw'); if (i) i.value = password; };
 // sans code saisi, un compte qui existe entre comme avant ; sinon on demande le code
 if (inscrit && !SAISI) { try { await authCall('otp', { email: m, create_user: false }); SENT_AT = Date.now(); return otpScreen(); } catch (e) { if (!/not allowed|not found/i.test(e.message)) return refuse(tropVite(e) ? 'Trop de demandes : attends une minute et réessaie.' : 'Envoi impossible : vérifie ta connexion.'); } }
 if (inscrit) { const refus = nomRefus() || await accesCode(SAISI); if (refus) return refuse(refus); }
 try { await authCall('otp', inscrit ? { email: m, create_user: true, data: { tf_code: SAISI, tf_pseudo: NOM } } : { email: m, create_user: false }); if (inscrit) nomGarde(m, NOM); SENT_AT = Date.now(); otpScreen(); }
 catch (e) { refuse(/rate|limit|seconds/i.test(e.message) ? 'Trop de demandes : attends une minute et réessaie.' : /database|saving new user/i.test(e.message) ? REFUSE : /not allowed|not found/i.test(e.message) ? 'Aucun compte avec cet e-mail : touche « Créer un compte ».' : 'Envoi impossible : vérifie ta connexion. (' + e.message + ')'); }
}
/* Première confirmation d'une adresse : une inscription jamais confirmée a pu être faite par quelqu'un d'autre avec elle, et le
   serveur garde alors son mot de passe. On pose donc celui que la personne vient de taper, sinon un mot de passe au hasard,
   AVANT d'ouvrir la session ; si le serveur refuse, l'app ne s'ouvre pas et on recommencera au prochain code. */
async function poseMdp(j) {
 const u = j.user || {}, c = Date.parse(u.email_confirmed_at), vu = Date.parse(u.last_sign_in_at), mail = String(u.email || EMAIL).toLowerCase();
 if (!(c && (!vu || Math.abs(vu - c) < 10000)) && LS.get('tf_mdp') !== mail) return;
 const password = ATTENTE && ATTENTE.m.toLowerCase() === mail ? ATTENTE.password : Array.from(crypto.getRandomValues(new Uint8Array(24)), x => x.toString(36)).join('').slice(0, 48) + 'aA1!';
 LS.set('tf_mdp', mail);
 for (let n = 0; n < 2; n++) {
  try {
   const r = await fetch(`${TF_URL}/auth/v1/user`, { method: 'PUT', headers: { apikey: TF_KEY, Authorization: `Bearer ${j.access_token}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ password }) });
   const d = r.ok ? null : await r.json().catch(() => ({}));
   if (r.ok || d.error_code === 'same_password' || /different from the old/i.test(d.msg || d.message || '')) { LS.set('tf_mdp', ''); ATTENTE = null; return; }
  } catch (e) {}
 }
 throw new Error('mdp');
}
async function tfVerify() {
 const t = ($('#tfotp')?.value || '').replace(/\D/g, ''); if (t.length < OTP_LEN) return otpFaux('Tape le code complet reçu par e-mail.');
 if (OTPV) return; OTPV = true; const bt = $('[data-lm=tfverify]'), b = $('#tfotpb'); if (bt) { bt.disabled = true; bt.textContent = 'Vérification…'; }
 LS.set('tf_keep', $('#tfkeep')?.checked !== false ? '1' : '0'); gardeStockage();
 const oubli = RESET === EMAIL, libelle = oubli ? 'Continuer' : 'Me connecter';
 try { const j = await authCall('verify', { type: 'email', email: EMAIL, token: t }); await poseMdp(j); nomDuCompte(j); if (oubli) RESETJ = j; else saveSess(j); }
 catch (e) { OTPV = false; if (bt) { bt.disabled = false; bt.textContent = libelle; } if (e.message === 'mdp') return otpFaux('Ton mot de passe n’a pas pu être enregistré. Touche « Renvoyer un code » et réessaie.', true); const net = e instanceof TypeError || navigator.onLine === false; return otpFaux(net ? 'Pas de connexion : vérifie le réseau et réessaie.' : 'Code incorrect ou expiré. Utilise le dernier e-mail reçu, ou touche « Renvoyer un code ».', !net); }
 OTPV = false; $('#tfotpe') && ($('#tfotpe').textContent = ''); b?.classList.remove('faux'); b?.classList.add('juste'); if (b && window.SCAN) b.insertAdjacentHTML('beforeend', SCAN.COCHE); window.FB?.go?.('done');
 if (b?.isConnected) await new Promise(r => setTimeout(r, calme() ? 250 : 750));
 oubli ? mdpScreen() : afterLogin();
}
/* Connexion Apple / Google (Supabase Auth) : on part chez Apple ou Google, puis on revient ici avec la session dans l'adresse (#access_token=…). */
const PROV = { apple: 'Apple', google: 'Google' };
async function tfOAuth(p) {
 if (!PROV[p]) return;
 const off = m => loginScreen(m || `La connexion avec ${PROV[p]} arrive bientôt. En attendant, utilise ton e-mail juste en dessous.`);
 if (window.NATIVE?.oauth) { try { saveSess(await window.NATIVE.oauth(p, authCall)); return afterLogin(); } catch (e) { return off(/annul|cancel/i.test(e.message) ? 'Connexion annulée.' : null); } }
 try { const st = await fetch(`${TF_URL}/auth/v1/settings`, { headers: { apikey: TF_KEY } }).then(r => r.json()); if (!st?.external?.[p]) return off(); } catch (e) { return off('Connexion impossible : vérifie le réseau.'); }
 LS.set('tf_oauth', '1');
 location.href = `${TF_URL}/auth/v1/authorize?provider=${p}&redirect_to=${encodeURIComponent(location.origin + location.pathname)}`;
}
// Retour d'Apple / Google : lit la session (ou l'erreur) dans l'adresse puis l'efface. Renvoie true si c'était un retour de connexion.
function oauthReturn() {
 const h = new URLSearchParams(location.hash.slice(1)), q = new URLSearchParams(location.search);
 const at = h.get('access_token'), err = h.get('error_description') || q.get('error_description');
 if (!at && !err) return false;
 history.replaceState(null, '', location.pathname);
 // on n'accepte une session venue de l'adresse que si la connexion a été lancée depuis cet appareil (sinon un lien piégé pourrait connecter à un autre compte)
 const asked = LS.get('tf_oauth'); LS.del('tf_oauth');
 if (at && !asked) return false;
 if (err) { loginScreen(/cancel|denied|annul/i.test(err) ? 'Connexion annulée.' : 'Connexion refusée : ' + err.replace(/\+/g, ' ')); return true; }
 let email = ''; try { email = JSON.parse(atob(at.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).email || ''; } catch (e) {}
 saveSess({ access_token: at, refresh_token: h.get('refresh_token'), expires_in: +h.get('expires_in') || 3600, user: { email } });
 afterLogin(); return true;
}
const oldCode = () => LS.get('lm_code');
async function afterLogin(msg) {
 posePseudo().catch(() => {});
 // foyer déjà connu : on l'ouvre tout de suite (copie du téléphone si pas de réseau), la vérification complète ne sert qu'en cas de souci
 if (FOYER && !LS.get('tf_join') && !msg) { try { return await connectTF(FOYER); } catch (e) { if (/non connecté|JWT|401|refresh/i.test(e.message)) { tfLogout(true); return loginScreen('Reconnecte-toi.'); } } }
 $('#app').innerHTML = '<div class="card mut" style="margin-top:20vh;text-align:center" role="status">Connexion…</div>';
 try {
  const inv = LS.get('tf_join'); if (inv && inv !== JOINOK) return joinScreen(); let refus = '';
  // refus du serveur : on le dit et on oublie le code ; simple coupure : le code reste, « Réessayer » suffit
  if (inv) { try { FOYER = await trpc('tf_join', { p_code: inv }); LS.del('tf_join'); LS.set('tf_foyer', FOYER); toast('Tu as rejoint le foyer'); } catch (e) { if (!/inconnue|expir|complet/i.test(e.message)) throw e; LS.del('tf_join'); msg = refus = /complet/i.test(e.message) ? 'Ce foyer est complet.' : 'Invitation inconnue ou expirée : demande un nouveau lien.'; } }
  const L = await trpc('tf_my_foyers');
  if (!L?.length) { await forget(); FOYER = null; LS.del('tf_foyer'); return foyerScreen(msg); }
  if (!L.some(f => f.foyer_id === FOYER)) { await forget(); FOYER = L[0].foyer_id; LS.set('tf_foyer', FOYER); }
  await connectTF(FOYER); if (refus) toast(refus);
 } catch (e) { if (/non connecté|JWT|401|refresh/i.test(e.message)) { tfLogout(true); return loginScreen('Reconnecte-toi.'); } $('#app').innerHTML = `<div class="card lm-pin"><p>Connexion impossible : vérifie le réseau.</p><button class="p big" data-lm="tfretry">Réessayer</button></div>`; }
}
/* Un lien d'invitation ne fait jamais entrer dans un foyer sans un « oui » : ceux qui y sont voient ce qu'on note */
let JOINOK = '';
function joinScreen() {
 welcome(`<h2 style="margin:0 0 6px;font:700 var(--t-l)/1.2 var(--fd);color:var(--txt)">Rejoindre ce foyer ?</h2>
  <p>Tu as une invitation. Accepte seulement s’il vient de quelqu’un que tu connais. <b>Les personnes de ce foyer verront ce que tu notes</b> (repas, poids, séances).${FOYER ? ' Si ce n’est pas déjà ton foyer, il remplacera le tien à l’écran.' : ''}</p>
  <button class="p big" data-lm="tfjoinok">Rejoindre ce foyer</button>
  <button class="big" data-lm="tfjoinno" style="margin-top:8px">Non, ne pas rejoindre</button>`);
}
function foyerScreen(msg) {
 const old = oldCode();
 welcome(`<p>Connecté avec <b>${esc(SESS?.email || '')}</b>.</p>
  <button class="p big" data-lm="tfcreate">Créer mon foyer</button>
  ${old ? `<label class="tf-chk"><input type="checkbox" id="tfimport" checked> Reprendre mes données de l’ancien espace (code ${esc(fmtCode(old))})</label>` : ''}
  <details class="lm-has" ${msg ? 'open' : ''}><summary>On m’a invité</summary>
   <label class="mut" for="tfinv">Code d’invitation</label><input id="tfinv" autocomplete="off" autocapitalize="characters" placeholder="XXXXX-XXXXX">
   ${msg ? `<p class="lm-err" role="alert">${esc(msg)}</p>` : ''}
   <button class="big" data-lm="tfjoin">Rejoindre le foyer</button></details>
  <button class="s" data-lm="logout" style="margin-top:14px">Se déconnecter</button>`);
}
async function tfCreate() {
 $('#app').innerHTML = '<div class="card mut lm-pin" role="status">Préparation de ton foyer…</div>';
 let data = {};
 if (oldCode() && $('#tfimport')?.checked !== false) { try { const r = await rpc('nc_get', { p_code: oldCode() }); Object.entries(r?.data || {}).forEach(([k, v]) => { if (/^mx[a-z]*$/.test(k)) data[k] = v; }); } catch (e) {} }
 try { FOYER = await trpc('tf_create_foyer', { p_data: data }); LS.set('tf_foyer', FOYER); if (Object.keys(data).length) { LS.set('lm_code_old', oldCode()); LS.del('lm_code'); toast('Données reprises de l’ancien espace'); } await connectTF(FOYER); }
 catch (e) { foyerScreen('Création impossible : ' + e.message); }
}
async function connectTF(fid) {
 $('#app').innerHTML = '<div class="card mut" style="margin-top:20vh;text-align:center" role="status">Ouverture du foyer…</div>';
 store = await supaStore(fid, d => { S = d || {}; render(); }, tfApi(fid));
 if (!store.exists()) { store = null; LS.del('tf_foyer'); FOYER = null; return afterLogin(); }
 CODE = null; if (location.hash) history.replaceState(null, '', location.pathname); store.start(); mesure();
}
async function tfInvite() {
 const c = await trpc('tf_invite', { p_foyer: FOYER }), link = `${window.APP_URL || location.origin + location.pathname}#rejoindre=${c}`;
 return { code: c.replace(/(.{5})(?=.)/, '$1-'), link };
}
// déconnexion : on efface aussi la copie du foyer gardée pour le hors ligne
const forget = () => { if (!FOYER) return Promise.resolve(); LS.del('tf_q:tf:' + FOYER); return IDB.del('doc:tf:' + FOYER); };
/* Tout ce qui appartient au compte sur cet appareil : à la déconnexion, et quand un autre compte se connecte sans déconnexion */
function videCompte() {
 const f = forget();
 ['tf_foyer', 'tf_coach_rv', 'tf_coach_ag', 'tf_coach_rs', 'tf_coach_dm', 'tf_push', 'tf_essai', 'tf_pseudo_ok', 'tf_mail', 'tf_ville'].forEach(k => LS.del(k));
 Object.keys(localStorage).filter(k => k.startsWith('tf_toqui_')).forEach(k => localStorage.removeItem(k)); // la discussion avec Toqui (douleurs comprises) ne reste pas sur l'appareil
 window.NATIVE?.rdv?.([]); document.getElementById('tfps')?.remove(); document.getElementById('tfch')?.remove(); CH = null;
 const desabo = navigator.serviceWorker?.getRegistration?.().then(r => r?.pushManager?.getSubscription()).then(s => s?.unsubscribe()).catch(() => {});
 FOYER = null; return [f, desabo];
}
function tfLogout(silent) { const [f, desabo] = videCompte(); LS.del('tf_sess'); LS.del('tf_pseudo'); RESET = ''; RESETJ = null; try { sessionStorage.removeItem('tf_sess'); } catch (e) {} SESS = null; if (!silent) Promise.allSettled([f, Promise.race([desabo, new Promise(ok => setTimeout(ok, 1500))])]).then(() => location.reload()); }
/* Quitter sans supprimer son compte. Seul dans le foyer, on ne part pas : cela effacerait tout (c'est « Supprimer mon compte »). */
let quitArm = 0;
async function tfLeave() {
 const f = (await trpc('tf_my_foyers'))?.find(x => x.foyer_id === FOYER);
 if (f && f.membres < 2) return toast('Tu es le seul compte de ce foyer : tu peux te déconnecter, ou supprimer ton compte pour tout effacer');
 if (Date.now() - quitArm > 6000) { quitArm = Date.now(); return toast('Appuie encore pour quitter. Ton profil reste dans le foyer : supprime-le d’abord pour l’effacer'); }
 await trpc('tf_leave', { p_foyer: FOYER }); await forget(); LS.del('tf_foyer'); location.reload();
}
/* Comptes du foyer : le responsable peut en retirer un (server/supabase/membres.sql) et effacer un profil resté là */
let kickArm = '';
async function tfMembres() {
 const L = await trpc('tf_membres_liste', { p_foyer: FOYER }), boss = L.some(x => x.moi && x.role === 'owner');
 const e = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
 const P = boss ? Object.entries(S.mxp || {}).filter(([id]) => id !== window.MX?.me?.()) : [];
 const li = (nom, btn) => `<div class="mx-kv"><span style="min-width:0;overflow-wrap:anywhere">${nom}</span>${btn}</div>`;
 document.getElementById('tfm')?.remove();
 document.body.insertAdjacentHTML('beforeend', `<div id="tfm" style="position:fixed;inset:0;z-index:30;display:flex;align-items:flex-end;justify-content:center;background:rgba(21,32,70,.32)"><div class="sheet" role="dialog" aria-modal="true" aria-labelledby="tfmt">
  <div class="mx-top"><div class="row"><button class="tf-x" data-lm="tfmclose" aria-label="Fermer">×</button><h3 class="grow" id="tfmt" style="margin:0">Comptes du foyer</h3></div></div>
  ${L.map(x => li(`${e(x.email)}${x.moi ? ' (toi)' : ''}${x.role === 'owner' ? ' · responsable' : ''}`, boss && !x.moi ? `<button class="s" data-lm="tfkick" data-u="${e(x.user_id)}">Retirer</button>` : '')).join('')}
  ${boss ? '<p class="mut" style="font-size:var(--t-s)">Retirer un compte lui ferme le foyer et annule les invitations en cours. Son profil reste : efface-le ci-dessous si tu veux.</p>' : '<p class="mut" style="font-size:var(--t-s)">Seul le responsable du foyer peut retirer un compte.</p>'}
  ${P.length ? `<p class="tf-lab">Autres profils</p>${P.map(([id, p]) => li(e(p?.name || 'Profil'), `<button class="s" data-lm="tfprofil" data-u="${e(id)}">Effacer</button>`)).join('')}` : ''}</div></div>`);
}
async function tfKick(u) {
 if (kickArm !== u) { kickArm = u; setTimeout(() => { kickArm = ''; }, 4000); return toast('Appuie encore pour retirer ce compte du foyer'); }
 kickArm = ''; await trpc('tf_retirer', { p_foyer: FOYER, p_user: u }); toast('Compte retiré du foyer'); await tfMembres();
}
async function tfProfil(id) {
 if (kickArm !== id) { kickArm = id; setTimeout(() => { kickArm = ''; }, 4000); return toast('Appuie encore pour effacer ce profil et toutes ses données. Impossible à annuler'); }
 kickArm = ''; window.MX?.effacerProfil?.(id); toast('Profil effacé'); await tfMembres();
}
async function tfDelete() { await trpc('tf_delete_account'); await videCompte()[0]; Object.keys(localStorage).filter(k => k.startsWith('tf_regles_')).forEach(k => localStorage.removeItem(k)); ['tf_sess', 'tf_foyer', 'lm_code', 'lm_tab', 'tf_essai', 'tf_pseudo', 'tf_pseudo_ok', 'tf_mail', 'tf_ville'].forEach(k => LS.del(k)); try { sessionStorage.removeItem('tf_sess'); } catch (e) {} location.reload(); }

async function connect(c) {
 c = normCode(c); if (c.length < 6) return pinScreen('Code trop court');
 $('#app').innerHTML = '<div class="card mut" style="margin-top:20vh;text-align:center">Connexion au foyer…</div>';
 try {
  store = await supaStore(c, d => { S = d || {}; render(); });
  if (!store.exists()) { store = null; return pinScreen('Ce code ne correspond à aucun espace. Vérifie-le, ou appuie sur Commencer.'); }
  CODE = c; if (!SANTE && !STRAVA_RET) { LS.set('lm_code', c); if (location.hash) history.replaceState(null, '', location.pathname); }
  store.start();
 } catch (e) { pinScreen('Connexion impossible : vérifie le réseau. (' + e.message + ')'); }
}

document.addEventListener('click', e => {
 const b = e.target.closest('[data-lm]'); if (!b) return;
 const a = b.dataset.lm;
 if (a === 'tab') { const t = b.dataset.t; if (t === 'scan') { window.MX?.scan?.(); return; } if (t === tab && b.closest('nav') && scrollY > 40) { scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion:reduce)').matches || document.documentElement.classList.contains('no-motion') ? 'auto' : 'smooth' }); return; } MM.go(t); }
 else if (a === 'join') connect($('#lmcode').value);
 else if (a === 'create') createFoyer();
 else if (a === 'go') { newCode = null; render(); }
 else if (a === 'stdone') { stravaShown = false; history.replaceState(null, '', location.pathname); tab = 'jour'; render(); }
 else if (a === 'copycode') { (navigator.clipboard?.writeText(fmtCode(newCode || CODE)) || Promise.reject()).then(() => toast('Code copié : garde-le dans tes notes')).catch(() => toast(fmtCode(newCode || CODE))); }
 else if (a === 'copylink') { (navigator.clipboard?.writeText(window._lmLink) || Promise.reject()).then(() => toast('Lien copié : envoie-le par message')).catch(() => toast(window._lmLink)); }
 else if (a === 'who') MM.go('profil');
 else if (a === 'who2') { if (window.UX) UX.menu(); else window.MX?.switchProfile?.(); }
 else if (a === 'plus') { if (window.UX) UX.quick(); else MM.go('reglages'); }
 else if (a === 'okyes') { const id = window.MX?.me?.(); if (id) MM.setMany({ [`mxp.${id}.ok`]: { v: 2, at: new Date().toISOString().slice(0, 10) } }); }
 else if (a === 'okno') { const n = $('#ok-no'); if (n) n.hidden = false; }
 else if (a === 'logout') { if (TF) tfLogout(); else { LS.del('lm_code'); location.reload(); } }
 else if (a === 'tfsend') tfSend();
 else if (a === 'tfmdp') tfMdp();
 else if (a === 'tfoubli') tfOubli();
 else if (a === 'tfch') chFiche();
 else if (a === 'tfchok') chOk();
 else if (a === 'tfchcode') chCode();
 else if (a === 'tfchno') { CH = null; document.getElementById('tfch')?.remove(); }
 else if (a === 'tfnew') tfNouveau();
 else if (a === 'tfpsok') tfNomAutre();
 else if (a === 'tfpsno') { LS.del('tf_pseudo'); document.getElementById('tfps')?.remove(); }
 else if (a === 'tfmode') { EMAIL = ($('#tfmail')?.value || '').trim(); if ($('#tfnom')) NOM = $('#tfnom').value.trim(); if ($('#tfcode')) SAISI = codeNet($('#tfcode').value); MODE = neuf() ? 'in' : 'new'; loginScreen(); }
 else if (a === 'tfverify') tfVerify();
 else if (a === 'tfdemo') tfDemo();
 else if (a === 'oauth') tfOAuth(b.dataset.p);
 else if (a === 'tfresend') tfResend();
 else if (a === 'tfback') { RESET = ''; RESETJ = null; loginScreen(); }
 else if (a === 'tfretry') afterLogin();
 else if (a === 'tfcreate') tfCreate();
 else if (a === 'ptinst') partageScreen(LS.get('tf_partage') || '', 'inst');
 else if (a === 'ptlogin') loginScreen(LS.get('tf_partage') ? 'Connecte-toi : ce qu’on t’a partagé s’ouvrira juste après.' : '');
 else if (a === 'tfjoin') { const v = ($('#tfinv')?.value || '').trim(); if (v) { LS.set('tf_join', v); JOINOK = v; afterLogin(); } else foyerScreen('Écris le code d’invitation que tu as reçu.'); }
 else if (a === 'tfjoinok') { JOINOK = LS.get('tf_join') || ''; afterLogin(); }
 else if (a === 'tfjoinno') { LS.del('tf_join'); afterLogin(); }
 else if (a === 'ong') { const id = window.MX?.me?.(), n = id && ongletBascule(MX.profil().nav, window.UX?.buts?.(), b.dataset.v); if (n) MM.setMany({ [`mxp.${id}.nav`]: n }); }
 else if (a === 'ongauto') { const id = window.MX?.me?.(); if (id) MM.setMany({ [`mxp.${id}.nav`]: [] }); }
 else if (a === 'tfleave') tfLeave().catch(e => toast('Impossible de quitter le foyer : ' + e.message));
 else if (a === 'tfmembres') tfMembres().catch(e => toast(/tf_membres_liste|404/.test(e.message) ? 'Bientôt disponible' : 'Impossible pour le moment : ' + e.message));
 else if (a === 'tfmclose') document.getElementById('tfm')?.remove();
 else if (a === 'tfkick') tfKick(b.dataset.u).catch(e => toast('Impossible : ' + e.message));
 else if (a === 'tfprofil') tfProfil(b.dataset.u).catch(e => toast('Impossible : ' + e.message));
 else if (a === 'tfinvite') tfInvite().then(async ({ code, link }) => { const t = `Rejoins mon foyer sur Toque & Forme : ${link} (code ${code}). C’est la même app pour nous tous ; ajoute-la à ton écran d’accueil.`; if (navigator.share) { try { await navigator.share({ text: t }); } catch (e) {} } else { (navigator.clipboard?.writeText(t) || Promise.reject()).then(() => toast(`Lien copié · code ${code}`)).catch(() => toast(`Code d’invitation : ${code}`)); } }).catch(e => toast('Invitation impossible : ' + e.message));
});
document.addEventListener('focusout', () => setTimeout(() => { if (pending) render(); }, 50));
document.addEventListener('keydown', e => { if (e.key !== 'Enter') return; if (e.target.id === 'lmcode') connect(e.target.value); if (e.target.id === 'tfnom') $('#tfmail')?.focus(); if (e.target.id === 'tfnew') tfNouveau(); if (e.target.id === 'tfchn') chOk(); if (e.target.id === 'tfps2') tfNomAutre(); if (e.target.id === 'tfmail') $('#tfpw')?.focus(); if (e.target.id === 'tfpw') $('#tfcode') && !$('#tfcode').value ? $('#tfcode').focus() : tfMdp(); if (e.target.id === 'tfcode') tfMdp(); if (e.target.id === 'tfotp') tfVerify(); if (e.target.id === 'tfpass') tfDemo(); if (e.target.id === 'tfinv') $('[data-lm=tfjoin]')?.click(); });
document.addEventListener('change', e => { if (e.target.id === 'tfkeep') LS.set('tf_keep', e.target.checked ? '1' : '0'); });
document.addEventListener('paste', e => { if (e.target.id !== 'tfotp') return; const s = (e.clipboardData || window.clipboardData)?.getData('text') || ''; const m = s.match(/\d[\d\s-]{4,14}\d/); if (!m) return; e.preventDefault(); e.target.value = m[0].replace(/\D/g, ''); cases(); if (e.target.value.length >= OTP_LEN) tfVerify(); });
document.addEventListener('input', e => { if (e.target.id !== 'tfotp') return; const v = e.target.value, d = v.replace(/\D/g, ''); if (v !== d) e.target.value = d; $('#tfotpb')?.classList.remove('faux'); cases(); });

if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
window.addEventListener('DOMContentLoaded', () => {
 if (SANTE?.c) return connect(SANTE.c);
 if (STRAVA_RET?.c) return connect(STRAVA_RET.c);
 if (TF && oauthReturn()) return;
 const fromHash = (location.hash.match(/(?:rejoindre|code)=([A-Za-z0-9-]+)/) || [])[1];
 const share = TF && (location.hash.match(/^#partage=([A-Za-z0-9-]+)/) || [])[1];
 if (share) { LS.set('tf_partage', share); history.replaceState(null, '', location.pathname); return SESS ? afterLogin() : partageScreen(share); }
 if (TF) { if (fromHash) { LS.set('tf_join', fromHash); history.replaceState(null, '', location.pathname); } return SESS ? afterLogin() : loginScreen(); }
 const c = fromHash || LS.get('lm_code');
 c ? connect(c) : pinScreen();
});
})();

// Boutons à choix (7 jours / 30 jours, repas, jours de sport, durées…) : VoiceOver annonce lequel est sélectionné.
(() => {
 const SEL = '.seg button,.chips button,.mx-type button,.mx-wd button,.mu-dur button,.mx-seg button';
 let t = 0;
 /* Plan des titres sans saut de niveau pour les lecteurs d'écran (h1 puis h3 → lu comme niveau 2) */
 const levels = () => { let last = 0; document.querySelectorAll('#app h1,#app h2,#app h3,#app h4,.sheet h2,.sheet h3,.sheet h4').forEach(h => { const n = +h.tagName[1]; if (n > last + 1) { h.setAttribute('aria-level', last + 1); last = last + 1; } else { h.removeAttribute('aria-level'); last = n; } }); };
 const mark = () => { t = 0; levels(); document.querySelectorAll(SEL).forEach(b => { if (b.getAttribute('role') === 'tab') return; const v = String(b.classList.contains('on')); if (b.getAttribute('aria-pressed') !== v) b.setAttribute('aria-pressed', v); }); };
 new MutationObserver(() => { if (!t) t = requestAnimationFrame(mark); }).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['class'] });
})();
// Accessibilité des fenêtres (feuilles du bas) : quand l'une s'ouvre, VoiceOver et le clavier y entrent ;
// quand elle se ferme, on revient sur le bouton qui l'a ouverte. Échap ferme la fenêtre.
(() => {
 const opened = new Map();
 const sel = 'button:not([disabled]),[href],input:not([disabled]),select,textarea,[tabindex]:not([tabindex="-1"])';
 const watch = new MutationObserver(ms => ms.forEach(m => {
  const d = m.target; if (d.getAttribute?.('role') !== 'dialog') return;
  const on = d.classList.contains('on');
  if (on && !opened.has(d)) {
   opened.set(d, document.activeElement);
   setTimeout(() => { if (d.contains(document.activeElement)) return; const f = d.querySelector('h3,h2') || d.querySelector(sel); if (!f) return; if (!f.matches(sel)) f.setAttribute('tabindex', '-1'); f.focus({ preventScroll: true }); }, 60);
  } else if (!on && opened.has(d)) {
   const back = opened.get(d); opened.delete(d);
   if (back && document.contains(back) && !document.querySelector('[role="dialog"].on')) back.focus({ preventScroll: true });
  }
 }));
 watch.observe(document.body, { subtree: true, attributes: true, attributeFilter: ['class'] });
 document.addEventListener('keydown', e => {
  if (e.key !== 'Escape') return;
  const d = [...document.querySelectorAll('[role="dialog"].on')].pop(); if (!d) return;
  d.querySelector('[aria-label="Fermer"]')?.click();
 });
})();

/* Appui long sur la barre du bas : on glisse d'un onglet à l'autre (comme le curseur du clavier) */
(() => {
 let tm = 0, on = false, last = '';
 const at = (x, y) => document.elementFromPoint(x, y)?.closest?.('nav [data-lm=tab]');
 document.addEventListener('pointerdown', e => { const b = e.target.closest?.('nav [data-lm=tab]'); if (!b) return; clearTimeout(tm); tm = setTimeout(() => { on = true; last = b.dataset.t; try { navigator.vibrate?.(10); } catch (er) {} document.body.classList.add('tf-slide'); }, 380); });
 document.addEventListener('pointermove', e => { if (!on) return; e.preventDefault(); const b = at(e.clientX, e.clientY); if (b && b.dataset.t !== last && b.dataset.t !== 'scan') { last = b.dataset.t; MM.go(last); try { navigator.vibrate?.(8); } catch (er) {} } }, { passive: false });
 const end = () => { clearTimeout(tm); if (on) { document.body.classList.remove('tf-slide'); setTimeout(() => { on = false; }, 50); } };
 ['pointerup', 'pointercancel'].forEach(n => document.addEventListener(n, end));
 document.addEventListener('click', e => { if (on && e.target.closest?.('nav')) { e.stopPropagation(); e.preventDefault(); } }, true);
 document.addEventListener('contextmenu', e => { if (e.target.closest?.('nav')) e.preventDefault(); });
})();

/* Finition : les chiffres comptent, objectif atteint = petits confettis (une fois par jour) */
/* Eau et course à pied : repliées en une ligne sur Aujourd'hui */
let foldOuvert = false; /* reste ouvert après avoir noté un verre d'eau ou une course */
function tfFold() {
 if (!document.querySelector('.mx-hero') || document.querySelector('.tf-fold')) return;
 const w = document.querySelector('.mx-water'), r = document.querySelector('.ux-run'); if (!w && !r) return;
 const d = document.createElement('details'); d.className = 'card tf-fold'; d.open = foldOuvert; d.addEventListener('toggle', () => { if (d.isConnected) foldOuvert = d.open; });
 const t = (w?.querySelector('.mx-mh span')?.textContent || '').replace(/\s+/g, ' ').trim();
 d.innerHTML = `<summary><b>Eau${r ? ' et course' : ''}</b><span>${t || (r ? 'Tu cours aujourd’hui ?' : '')}</span></summary>`;
 (w || r).before(d); if (w) d.appendChild(w); if (r) d.appendChild(r);
}
/* Petites fêtes : ta mascotte passe te féliciter quelques secondes, une fois par jour et par réussite */
const calme = () => matchMedia('(prefers-reduced-motion:reduce)').matches || document.documentElement.classList.contains('no-motion');
function confettis() {
 const c = document.createElement('div'); c.className = 'tf-conf'; c.setAttribute('aria-hidden', 'true');
 const col = ['#FFC93C', '#1D2D5E', '#ff8a5c', '#8BA1E2', '#fff'];
 for (let i = 0; i < 40; i++) { const e = document.createElement('i'); e.style.cssText = `left:${Math.random() * 100}%;background:${col[i % 5]};animation-delay:${Math.random() * .5}s;animation-duration:${1.4 + Math.random()}s`; c.appendChild(e); }
 document.body.appendChild(c); setTimeout(() => c.remove(), 3000);
}
function fete(cle, titre, txt, cls) {
 const me = window.MX?.me?.(), A = window.MASC; if (!me || !A) return;
 const j = new Date(), k = `tf_fete.${me}.${cle}`, d = `${j.getFullYear()}-${j.getMonth() + 1}-${j.getDate()}`;
 try { if (localStorage.getItem(k) === d) return; localStorage.setItem(k, d); } catch (e) { return; }
 document.querySelector('.tf-fete')?.remove(); const c = A.of(me), b = document.createElement('button'), o = { expr: 'rire' }; if (c.acc && c.acc !== 'non') o.acc = c.acc;
 b.className = 'tf-fete' + (cls ? ' ' + cls : ''); b.innerHTML = `<span aria-hidden="true">${A.pose(c.m, 'victoire', o, 116)}</span><span class="grow" role="status"><b>${titre}</b><small>${txt}</small></span>`;
 b.onclick = () => b.remove(); document.body.appendChild(b); setTimeout(() => b.remove(), 4200);
 if (!calme()) confettis();
}
/* On ne fête que ce qui vient de se passer sous tes yeux, jamais un état déjà atteint à l'ouverture */
let vu = {};
function fetes() {
 const me = window.MX?.me?.(); if (!me || !window.MX?.jourStat) return; if (vu.me !== me) vu = { me };
 try {
  const s = !!window.MU?.logsOn?.(new Date().toLocaleDateString('sv-SE'));
  if (vu.s === false && s) setTimeout(fete, 500, 'seance', 'Séance faite, bravo !', 'Pense à boire et à bien manger derrière.'); vu.s = s;
  const L = window.RP?.liste?.().items || [], r = L.filter(x => !x.ok).length;
  if (vu.r === 1 && !r && L.length >= 5 && vu.n === L.length) setTimeout(fete, 300, 'courses', 'Courses terminées !', 'Tout est dans le chariot.'); vu.r = r; vu.n = L.length;
 } catch (e) {}
}
/* Semaine tenue : la mascotte danse, seulement quand le 4e jour réussi arrive sous tes yeux, une fois par semaine */
let vuSem = {};
window.tfSemaine = (me, lun, n) => {
 const avant = vuSem.k === me + lun ? vuSem.n : null; vuSem = { k: me + lun, n };
 if (avant === null || avant >= 4 || n < 4) return;
 try { if (localStorage.getItem('tf_semt.' + me) === lun) return; localStorage.setItem('tf_semt.' + me, lun); } catch (e) { return; }
 setTimeout(fete, 900, 'semaine', 'Semaine tenue !', '4 jours réussis cette semaine. Beau travail.', 'tf-danse');
};
/* Aujourd'hui : quand on ajoute un aliment, l'anneau, les barres et le compteur partent de l'ancienne valeur,
   et la nouvelle ligne du journal se glisse à sa place. À l'arrivée sur l'onglet, le compteur part de zéro. */
let vuJ = null;
function compte(el, de, a) {
 /* redessiné pendant le décompte : il continue au lieu de repartir */
 const fin = el.textContent, k = compte.k, suite = k && k.a === a && performance.now() - k.t0 < 900, t0 = suite ? k.t0 : performance.now(); if (suite) de = k.de; compte.k = { de, a, t0 };
 (function f(t) { const p = Math.max(0, Math.min(1, (t - t0) / 900)); el.textContent = p < 1 ? Math.round(de + (a - de) * (1 - Math.pow(1 - p, 3))).toLocaleString('fr-FR') : fin; if (p < 1 && el.isConnected) requestAnimationFrame(f); })(t0);
}
function tfJauges() {
 const h = document.querySelector('#app .mx-hero'); if (!h) return;
 if (document.querySelector('#mxm.on, #uxm.on')) return; // caché derrière une fenêtre : on jouera à la fermeture
 const rond = h.querySelector('.mx-ring .v'), barres = [...h.querySelectorAll('.mx-bar i')], n = h.querySelector('.mx-rt b');
 if (!rond || !n) return;
 const now = { k: h.dataset.day + (window.MX?.me?.() || ''), o: +rond.getAttribute('stroke-dashoffset'), w: barres.map(b => b.style.width), n: parseInt(n.textContent.replace(/\D/g, ''), 10) || 0, trop: /en trop/.test(h.querySelector('.mx-rt span')?.textContent || ''),
  ids: [...document.querySelectorAll('#app .mx-e[data-id]')].map(x => x.dataset.id) };
 const av = vuJ; vuJ = now;
 if (calme()) return;
 if (document.querySelector('#app.tf-in')) { if (now.n > 0) compte(n, 0, now.n); return; }
 if (!av || av.k !== now.k) return;
 if (av.n === now.n && compte.k?.a === now.n && performance.now() - compte.k.t0 < 900) compte(n, av.n, now.n);
 const o = { duration: 900, easing: 'cubic-bezier(.2,.8,.2,1)' };
 const V = window.MV?.vif || ((c, g, kf, op) => g()?.animate(kf, op));
 if (av.o !== now.o) V('rond', () => document.querySelector('#app .mx-ring .v'), [{ strokeDashoffset: av.o }, { strokeDashoffset: now.o }], o);
 barres.forEach((b, i) => { if (av.w[i] !== now.w[i]) V('mac' + i, () => document.querySelectorAll('#app .mx-hero .mx-bar i')[i], [{ width: av.w[i] }, { width: now.w[i] }], o); });
 if (av.n !== now.n) { compte(n, av.n, now.n); window.MV?.jauge?.(av.trop ? av.n : -av.n, now.trop ? now.n : -now.n); }
 document.querySelectorAll('#app .mx-e[data-id]').forEach(el => { if (!av.ids.includes(el.dataset.id)) V('li' + el.dataset.id, () => document.querySelector(`#app .mx-e[data-id="${CSS.escape(el.dataset.id)}"]`), [{ opacity: 0, transform: 'translateY(-10px) scale(.97)', background: 'rgba(48,87,203,.28)' }, { opacity: 1, transform: 'none', background: 'rgba(48,87,203,.28)', offset: .35 }, {}], { duration: 1300, easing: 'ease-out' }); });
}
window.tfJauges = tfJauges;
function tfFinish() {
 fetes();
 tfJauges();
 const h = document.querySelector('.mx-hero[data-goal="1"]'); if (!h) return;
 const k = 'tf_goal_' + h.dataset.day; if (localStorage.getItem(k)) return; try { localStorage.setItem(k, '1'); } catch (e) {}
 fete('goal', 'Objectif du jour atteint', 'Tes repas sont pile comme il faut.');
}

