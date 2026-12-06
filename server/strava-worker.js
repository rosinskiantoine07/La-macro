/* La MACRO — serveur Strava (Cloudflare Worker)
   Rôle : garder la clé secrète Strava hors de l'appli, faire la connexion (OAuth) et lire les séances.
   Aucune base de données : le jeton Strava de chaque personne est chiffré ici (AES-GCM avec SECRET)
   et rangé dans son profil La MACRO. Seul ce serveur sait le déchiffrer.

   Variables à définir dans Cloudflare (Settings → Variables and Secrets) :
     STRAVA_CLIENT_ID      identifiant de l'appli API Strava
     STRAVA_CLIENT_SECRET  clé secrète de l'appli API Strava   (type « Secret »)
     SECRET                une longue phrase au hasard           (type « Secret »)
     APP_URL               adresse de La MACRO, ex. https://rosinskiantoine07.github.io/La-macro/

   Routes :
     GET  /                         état du serveur
     GET  /connect?r=<retour>       envoie vers Strava pour autoriser la lecture des séances
     GET  /callback                 retour de Strava → renvoie vers La MACRO avec le jeton chiffré
     POST /sync {t, after}          séances depuis « after » (secondes), calories comprises
     POST /disconnect {t}           révoque l'accès Strava
*/
const STRAVA = 'https://www.strava.com';
const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET,POST,OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type' };
const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'Content-Type': 'application/json; charset=utf-8', ...CORS } });
const b64u = buf => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64u = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4)), c => c.charCodeAt(0));

async function key(env) {
 const raw = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('la-macro:' + env.SECRET));
 return crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt', 'decrypt']);
}
async function seal(env, obj) {
 const iv = crypto.getRandomValues(new Uint8Array(12));
 const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await key(env), new TextEncoder().encode(JSON.stringify(obj)));
 const out = new Uint8Array(12 + ct.byteLength); out.set(iv); out.set(new Uint8Array(ct), 12); return b64u(out);
}
async function open(env, t) {
 const b = unb64u(String(t || ''));
 const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.slice(0, 12) }, await key(env), b.slice(12));
 return JSON.parse(new TextDecoder().decode(pt));
}
// Le retour ne peut aller que vers La MACRO (évite les redirections piégées)
const allowed = (env, r) => { try { const a = new URL(env.APP_URL), u = new URL(r); return u.origin === a.origin && u.pathname.startsWith(a.pathname.replace(/\/?$/, '/')); } catch (e) { return false; } };
const back = (r, params) => { const u = new URL(r), h = u.hash.replace(/^#/, ''); u.hash = h + (h.includes('?') ? '&' : '?') + new URLSearchParams(params).toString(); return Response.redirect(u.toString(), 302); };

async function token(env, body) {
 const r = await fetch(`${STRAVA}/oauth/token`, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ client_id: env.STRAVA_CLIENT_ID, client_secret: env.STRAVA_CLIENT_SECRET, ...body }) });
 const j = await r.json().catch(() => ({}));
 if (!r.ok) throw Object.assign(new Error(j.message || 'strava ' + r.status), { status: r.status, detail: j });
 return j;
}
async function api(path, at) {
 const r = await fetch(`${STRAVA}/api/v3${path}`, { headers: { Authorization: 'Bearer ' + at } });
 if (r.status === 429) throw Object.assign(new Error('Strava limite les requêtes, réessaie dans 15 min'), { status: 429 });
 if (!r.ok) throw Object.assign(new Error('strava ' + r.status), { status: r.status });
 return r.json();
}
const slim = a => ({
 id: a.id, name: a.name, type: a.sport_type || a.type, start: a.start_date_local, dur: a.moving_time, el: a.elapsed_time,
 dist: Math.round(a.distance || 0), up: Math.round(a.total_elevation_gain || 0), hr: a.average_heartrate ? Math.round(a.average_heartrate) : null,
 // calories : fournies par Strava ; sinon, pour le vélo avec capteur de puissance, kJ ≈ kcal dépensées
 kcal: Math.round(a.calories || (a.kilojoules ? a.kilojoules : 0)), dev: a.device_name || ''
});

export default {
 async fetch(req, env) {
  const url = new URL(req.url), path = url.pathname.replace(/\/+$/, '') || '/';
  if (req.method === 'OPTIONS') return new Response(null, { headers: CORS });
  const missing = ['STRAVA_CLIENT_ID', 'STRAVA_CLIENT_SECRET', 'SECRET', 'APP_URL'].filter(k => !env[k]);
  try {
   if (path === '/') return json({ ok: !missing.length, service: 'La MACRO · Strava', missing });
   if (missing.length) return json({ error: 'Variables manquantes : ' + missing.join(', ') }, 500);

   if (path === '/connect') {
    const r = url.searchParams.get('r') || env.APP_URL; if (!allowed(env, r)) return json({ error: 'adresse de retour refusée' }, 400);
    const state = await seal(env, { r, n: Date.now() });
    const q = new URLSearchParams({ client_id: env.STRAVA_CLIENT_ID, response_type: 'code', redirect_uri: `${url.origin}/callback`, approval_prompt: 'auto', scope: 'read,activity:read_all', state });
    return Response.redirect(`${STRAVA}/oauth/authorize?${q}`, 302);
   }

   if (path === '/callback') {
    let st; try { st = await open(env, url.searchParams.get('state')); } catch (e) { return json({ error: 'lien expiré, recommence depuis La MACRO' }, 400); }
    if (!allowed(env, st.r) || Date.now() - st.n > 30 * 60e3) return json({ error: 'lien expiré, recommence depuis La MACRO' }, 400);
    const err = url.searchParams.get('error'); if (err) return back(st.r, { err: err === 'access_denied' ? 'refus' : err });
    if (!/activity:read/.test(url.searchParams.get('scope') || '')) return back(st.r, { err: 'scope' });
    let tk; try { tk = await token(env, { code: url.searchParams.get('code'), grant_type: 'authorization_code' }); }
    catch (e) { return back(st.r, { err: e.status === 403 ? 'limite' : 'echange' }); }
    const t = await seal(env, { rt: tk.refresh_token, aid: tk.athlete?.id });
    return back(st.r, { t, n: [tk.athlete?.firstname, tk.athlete?.lastname].filter(Boolean).join(' ') });
   }

   if (path === '/sync' && req.method === 'POST') {
    const body = await req.json().catch(() => ({}));
    let s; try { s = await open(env, body.t); } catch (e) { return json({ error: 'jeton invalide', relink: true }, 401); }
    let tk; try { tk = await token(env, { refresh_token: s.rt, grant_type: 'refresh_token' }); }
    catch (e) { return json({ error: 'accès Strava retiré : reconnecte Strava', relink: true }, 401); }
    const after = Math.max(0, +body.after || Math.floor(Date.now() / 1000) - 30 * 86400);
    const list = await api(`/athlete/activities?after=${after}&per_page=60`, tk.access_token);
    // le détail (calories) coûte une requête par séance : on se limite aux 20 plus récentes
    const recent = list.slice(-20), acts = [];
    for (const a of list) acts.push(recent.includes(a) ? slim({ ...a, ...(await api(`/activities/${a.id}`, tk.access_token).catch(() => ({})) ) }) : slim(a));
    const t = tk.refresh_token !== s.rt ? await seal(env, { ...s, rt: tk.refresh_token }) : null;
    return json({ acts, t });
   }

   if (path === '/disconnect' && req.method === 'POST') {
    const body = await req.json().catch(() => ({}));
    try { const s = await open(env, body.t); const tk = await token(env, { refresh_token: s.rt, grant_type: 'refresh_token' }); await fetch(`${STRAVA}/oauth/deauthorize`, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ access_token: tk.access_token }) }); } catch (e) {}
    return json({ ok: true });
   }
   return json({ error: 'route inconnue' }, 404);
  } catch (e) {
   return json({ error: e.message || 'erreur' }, e.status === 429 ? 429 : 502);
  }
 }
};
