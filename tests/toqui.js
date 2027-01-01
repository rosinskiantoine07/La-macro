/* Toqui, le coach IA : carte, accord, discussion, programme adopté, changement appliqué, et rien sans le oui du serveur.
   Lancer : node tests/toqui.js   (fausse fonction serveur : aucun appel à l'IA) */
const path = require('path'), fs = require('fs'), https = require('https'), os = require('os'), { execSync } = require('child_process');
let pw; try { pw = require('playwright'); } catch (e) { pw = require(execSync('npm root -g').toString().trim() + '/playwright'); }
const ROOT = path.resolve(__dirname, '..');
const chrome = ['/usr/bin/google-chrome', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find(p => fs.existsSync(p));
let ok = 0, ko = 0;
const check = (nom, vrai, info = '') => { if (vrai) { ok++; console.log('  ok  ' + nom); } else { ko++; console.log('  ÉCHEC  ' + nom + (info ? ' : ' + info : '')); } };

// Serveur https local (le service worker n'est installé qu'en https)
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'tf-')), key = path.join(tmp, 'k.pem'), cert = path.join(tmp, 'c.pem');
execSync(`openssl req -x509 -newkey rsa:2048 -nodes -keyout "${key}" -out "${cert}" -days 1 -subj /CN=localhost`, { stdio: 'ignore' });
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
const srv = https.createServer({ key: fs.readFileSync(key), cert: fs.readFileSync(cert) }, (q, r) => {
 const f = path.join(ROOT, decodeURIComponent(new URL(q.url, 'https://x').pathname));
 if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
 r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});

// Faux serveur Supabase : un foyer, lecture (tf_get) et écritures par chemins (tf_patch)
let wk = '', OFF = false;
let DOC = { data: { mxp: { a: { name: 'Antoine', sex: 'h', age: 32, height: 180, weight: 80, ok: { v: 1, at: '2026-12-01' }, part: 'auto', targets: { kcal: 2600, p: 160, c: 300, f: 80 } } } }, rev: 1 }, patches = 0;
const setPath = (o, p, v) => { const k = p.split('.'); let x = o; k.slice(0, -1).forEach(s => x = x[s] = x[s] && typeof x[s] === 'object' ? x[s] : {}); x[k.at(-1)] = v; };
const delPath = (o, p) => { const k = p.split('.'); let x = o; for (const s of k.slice(0, -1)) { x = x?.[s]; if (!x) return; } delete x[k.at(-1)]; };
let AVIS = null;
async function fakeSupa(route) {
 if (OFF) return route.abort('internetdisconnected');
 const u = new URL(route.request().url()), f = u.pathname.split('/').pop(), b = route.request().postDataJSON?.() || {};
 const json = (v, s = 200) => route.fulfill({ status: s, contentType: 'application/json', body: JSON.stringify(v) });
 if (u.pathname.includes('/auth/v1/')) return json({ access_token: 'x', refresh_token: 'y', expires_in: 3600, user: { email: 'test@exemple.fr' }, external: {} });
 if (f === 'tf_my_foyers') return json([{ foyer_id: 'f1', nom: 'Test' }]);
 if (f === 'tf_get') return json({ data: DOC.data, rev: DOC.rev });
 if (f === 'tf_patch') { (b.p_ops || []).forEach(o => o.d ? delPath(DOC.data, o.p) : setPath(DOC.data, o.p, o.v)); DOC.rev++; patches++; return json(DOC.rev); }
 if (f === 'toqui') { if (b.etat) return json(TQ.etat); TQ.demandes.push(b); const v = TQ.reponse(b); if (v === 'coupe') return route.abort('connectionfailed'); if (v === 'html') return route.fulfill({ status: 502, contentType: 'text/html', body: '<h1>Bad gateway</h1>' }); if (v.lent) await new Promise(r => setTimeout(r, v.lent)); return json(v); }
 if (f === 'recette') return json({ erreur: 'site' }, 400);
 if (f === 'tf_avis_publier') { AVIS = { id: 'v1', nom: b.p_nom, etoiles: b.p_etoiles, diff: b.p_diff, texte: b.p_texte, utiles: 0, moi: true }; return json(null); }
 if (f === 'tf_avis_supprimer') { AVIS = null; return json(null); }
 if (f === 'tf_avis_liste') { const L = AVIS ? [AVIS] : []; return json({ n: L.length, moy: AVIS?.etoiles ?? null, diff: AVIS?.diff ?? null, mine: AVIS, avis: L }); }
 return json(null);
}

const BASE = JSON.parse(JSON.stringify(DOC));
const shot = async (p, n) => { if (!process.env.SHOTS) return; await p.waitForTimeout(300); await p.screenshot({ path: path.join(process.env.SHOTS, n + '.png') }); };
const exo = (nom, x = {}) => ({ nom, series: 3, min: 8, max: 12, secondes: false, repos: 90, ...x });
const TQ = { etat: null, demandes: [], reponse: null };
const OUI = { actif: true, autorise: true, jour: 10, mois: 100, programmes: 3 };

(async () => {
 await new Promise(r => srv.listen(0, '127.0.0.1', r));
 const URL0 = `https://localhost:${srv.address().port}/index.html`;
 const b = await pw.chromium.launch({ ...(chrome ? { executablePath: chrome } : {}), args: ['--ignore-certificate-errors'] });
 const open = async (T0, seed, tab = 'jour') => {
  DOC = JSON.parse(JSON.stringify(BASE)); seed?.(DOC.data);
  const ctx = await b.newContext({ ignoreHTTPSErrors: true, viewport: { width: 390, height: 844 }, hasTouch: true, locale: 'fr-FR' });
  await ctx.route(/supabase\.co/, fakeSupa); await ctx.route(/openfoodfacts|jsdelivr/, r => r.abort());
  await ctx.addInitScript(t => { if (localStorage.getItem('tf_sess')) return; localStorage.setItem('tf_sess', JSON.stringify({ at: 'x', rt: 'y', exp: Date.now() + 864e5, email: 'test@exemple.fr' })); localStorage.setItem('tf_foyer', 'f1'); localStorage.setItem('mx:me', 'a'); localStorage.setItem('tf_tuto.a', '1'); localStorage.setItem('lm_tab', t); }, tab);
  const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.clock.setSystemTime(new Date(T0)); await p.goto(URL0); await p.waitForSelector('nav [data-lm=tab]', { timeout: 15000 }); await p.waitForTimeout(1200);
  return { p, ctx, errs };
 };

 console.log('Toqui : sans le oui du serveur');
 { TQ.etat = { actif: true, autorise: false }; const { p, ctx, errs } = await open('2026-12-29T10:00:00');
  await p.evaluate(() => MM.go('muscu')); await p.waitForSelector('.tq-bientot', { timeout: 8000 }).catch(() => {}); /* la carte n'arrive qu'après la réponse du serveur */
  check('compte non autorisé : pas de carte Toqui, seulement « bientôt disponible »', !(await p.$('.tq-carte')) && /Bientôt disponible/.test((await p.$('.tq-bientot') && await p.$eval('.tq-bientot', e => e.textContent)) || '')); if (process.env.SHOTS) await p.screenshot({ path: process.env.SHOTS + '/bientot.png' });
  check('aucune erreur JavaScript', !errs.length, errs.join(' | ')); await ctx.close(); }

 console.log('Toqui : un mineur');
 { TQ.etat = OUI; const { p, ctx } = await open('2026-12-29T10:00:00', d => { d.mxp.a.age = 16; });
  await p.evaluate(() => MM.go('muscu')); await p.waitForTimeout(900);
  check('moins de 18 ans : ni carte Toqui ni annonce', !(await p.$('.tq-carte')) && !(await p.$('.tq-bientot'))); await ctx.close(); }

 console.log('Toqui : discussion, programme, changement');
 { TQ.etat = OUI; TQ.demandes = [];
  TQ.reponse = b => ({ message: 'Voici ton programme.', choix: ['Merci'], changements: [], programme: { nom: 'Prise de force', pourquoi: 'Deux séances courtes.', seances: [
   { nom: 'Haut', exercices: [exo('Développé couché'), exo('Gainage', { min: 30, max: 45, secondes: true }), exo('Exercice inventé <img src=x onerror=alert(1)>')] }, { nom: 'Bas', exercices: [exo('Squat')] }] } });
  const { p, ctx, errs } = await open('2026-12-29T10:00:00'); p.on('dialog', d => d.accept());
  await p.evaluate(() => MM.go('muscu')); await p.waitForSelector('.tq-carte', { timeout: 8000 }); await shot(p, 'toqui-carte');
  await p.click('.tq-carte'); await p.waitForSelector('#toqui.on');
  check('accord demandé avant de pouvoir écrire', !(await p.$('#tq-in')) && /envoie tes messages/.test(await p.textContent('#toqui'))); await shot(p, 'toqui-accord');
  check('rien envoyé avant l’accord', TQ.demandes.length === 0);
  await p.click('[data-tq=accord]'); await p.waitForSelector('#tq-in');
  await p.fill('#tq-in', 'Fais-moi un programme'); await p.press('#tq-in', 'Enter'); await p.waitForSelector('[data-tq=adopter]');
  const env = TQ.demandes[0];
  check('envoyé : le message, l’objectif et la liste des exercices ; ni nom, ni e-mail, ni poids', env.messages.at(-1).t === 'Fais-moi un programme' && env.biblio.includes('Squat') && env.biblio.length > 80 && !/Antoine|exemple\.fr|"weight"|poids_kg/.test(JSON.stringify({ ...env, biblio: [] })), JSON.stringify(env.profil));
  await shot(p, 'toqui-programme');
  await p.click('[data-tq=adopter]'); await p.waitForTimeout(600);
  const r = await p.evaluate(() => MM.S.mxr.a);
  check('programme adopté, exercice inconnu écarté, durée en secondes gardée', r.name === 'Prise de force' && r.days.length === 2 && r.days[0].ex.length === 2 && r.days[0].ex[1].u === 's' && r.days[0].ex[1].lo === 30, JSON.stringify(r.days[0].ex));
  check('il est aussi rangé dans mes programmes', await p.evaluate(() => Object.values(MM.S.mxpg.a).some(x => x.name === 'Prise de force')));

  TQ.reponse = () => ({ message: 'Arrête le développé si ça fait mal et vois un médecin ou un kiné.', choix: [], programme: null, changements: [{ seance: 1, ancien: 'Développé couché', ...exo('Pompes', { min: 10, max: 15 }) }] });
  await p.fill('#tq-in', 'J’ai mal à l’épaule'); await p.press('#tq-in', 'Enter'); await p.waitForSelector('[data-tq=appliquer]');
  check('le programme suivi est envoyé avec la demande', /Développé couché 3×8-12/.test(JSON.stringify(TQ.demandes.at(-1).programme)));
  check('rien ne change avant « Appliquer »', (await p.evaluate(() => MM.S.mxr.a.days[0].ex[0].ex)) === 'Développé couché'); await shot(p, 'toqui-changement');
  await p.click('[data-tq=appliquer]'); await p.waitForTimeout(600);
  check('changement appliqué à la séance', (await p.evaluate(() => MM.S.mxr.a.days[0].ex[0].ex)) === 'Pompes');
  await p.click('.tq-tete [data-tq=fermer]'); await p.waitForTimeout(400);
  check('la page Muscu montre le nouvel exercice', /Pompes/.test(await p.textContent('main, body')));

  TQ.reponse = () => ({ erreur: 'jour' });
  await p.click('.tq-carte'); await p.fill('#tq-in', 'Encore une question'); await p.press('#tq-in', 'Enter'); await p.waitForSelector('.tq-err');
  check('limite du jour : message clair et texte gardé', /10 messages du jour/.test(await p.textContent('.tq-err')) && (await p.inputValue('#tq-in')) === 'Encore une question');
  await p.click('[data-tq=retirer]'); await p.waitForTimeout(600);
  check('accord retiré : discussion effacée', await p.evaluate(() => !MM.S.mxp.a.toqui && JSON.parse(localStorage.getItem('tf_toqui_a')).length === 0));
  check('aucune erreur JavaScript', !errs.length, errs.join(' | ')); await ctx.close(); }

 console.log('Toqui : mis en erreur');
 { TQ.etat = OUI; TQ.demandes = [];
  const { p, ctx, errs } = await open('2026-12-29T10:00:00', d => { d.mxp.a.toqui = { ok: 1 }; }); let alerte = false; p.on('dialog', d => { alerte = true; d.dismiss(); });
  await p.evaluate(() => MM.go('muscu')); await p.waitForSelector('.tq-carte', { timeout: 8000 }); await p.click('.tq-carte'); await p.waitForSelector('#tq-in');
  const dire = async t => { await p.fill('#tq-in', t); await p.press('#tq-in', 'Enter'); await p.waitForTimeout(500); };
  for (const [nom, v] of [['réseau coupé', 'coupe'], ['page d’erreur à la place de la réponse', 'html'], ['panne de l’IA', { erreur: 'ia 529' }]]) {
   TQ.reponse = () => v; await dire('test ' + nom);
   check(nom + ' : message d’excuse, texte gardé, rien dans la discussion', !!(await p.$('.tq-err')) && (await p.inputValue('#tq-in')) === 'test ' + nom && await p.evaluate(() => JSON.parse(localStorage.getItem('tf_toqui_a') || '[]').length === 0));
  }
  await dire('   '); check('message vide : rien n’est envoyé', TQ.demandes.length === 3);
  const x = '<img src=x onerror=alert(1)>';
  TQ.reponse = () => ({ lent: 900, message: x, choix: [x, '"><script>alert(2)</script>'], changements: [{ seance: 9, ancien: x, ...exo('Pompes') }], programme: null });
  await p.fill('#tq-in', x); await p.press('#tq-in', 'Enter'); await p.press('#tq-in', 'Enter'); await p.fill('#tq-in', 'encore'); await p.press('#tq-in', 'Enter'); await p.waitForTimeout(1500);
  check('envois répétés pendant l’attente : une seule demande', TQ.demandes.length === 4, String(TQ.demandes.length));
  check('code dans les réponses affiché comme du texte, jamais exécuté', !alerte && !(await p.$('#toqui img[src=x], #toqui script')));
  await p.click('[data-tq=appliquer]'); await p.waitForTimeout(300);
  check('changement sur une séance qui n’existe pas : refusé avec un message', /ne retrouve plus/.test(await p.textContent('#toqui')));
  TQ.reponse = () => ({ message: 'Rien.', programme: { nom: 'Vide', pourquoi: '', seances: [{ nom: 'S', exercices: [exo('Inventé')] }] } });
  await dire('programme vide'); await p.click('[data-tq=adopter]'); await p.waitForTimeout(300);
  check('programme sans aucun exercice connu : pas adopté', await p.evaluate(() => MM.S.mxr?.a?.name !== 'Vide'));
  check('à la déconnexion, la discussion est effacée de l’appareil', await p.evaluate(() => { localStorage.setItem('tf_toqui_a', '[{"r":"moi","t":"épaule"}]'); const b = document.createElement('button'); b.dataset.lm = 'logout'; document.querySelector('#app').append(b); b.click(); return Object.keys(localStorage).every(k => !k.startsWith('tf_toqui_')); }));
  check('aucune erreur JavaScript', !errs.length, errs.join(' | ')); await ctx.close(); }

 await b.close(); srv.close(); console.log(`\n${ok} réussis, ${ko} en échec`); process.exit(ko ? 1 : 0);
})();
