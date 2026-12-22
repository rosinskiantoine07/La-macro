/* Série de jours et récompenses (serie.js) dans la vraie app avec un faux serveur. Lancer : node tests/serie.js */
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
async function fakeSupa(route) {
 if (OFF) return route.abort('internetdisconnected');
 const u = new URL(route.request().url()), f = u.pathname.split('/').pop(), b = route.request().postDataJSON?.() || {};
 const json = (v, s = 200) => route.fulfill({ status: s, contentType: 'application/json', body: JSON.stringify(v) });
 if (u.pathname.includes('/auth/v1/')) return json({ access_token: 'x', refresh_token: 'y', expires_in: 3600, user: { email: 'test@exemple.fr' }, external: {} });
 if (f === 'tf_my_foyers') return json([{ foyer_id: 'f1', nom: 'Test' }]);
 if (f === 'tf_get') return json({ data: DOC.data, rev: DOC.rev });
 if (f === 'tf_patch') { (b.p_ops || []).forEach(o => o.d ? delPath(DOC.data, o.p) : setPath(DOC.data, o.p, o.v)); DOC.rev++; patches++; return json(DOC.rev); }
 if (f === 'recette') return json({ erreur: 'site' }, 400);
 return json(null);
}

const E = (id, meal, kcal, p) => [id, meal, 'Plat ' + id, 100, kcal, p, 20, 10, {}];
const good = d => ({ e: [E(d + 'a', 'b', 500, 35), E(d + 'b', 'l', 900, 60), E(d + 'c', 'd', 1100, 60)], w: 2.5, u: 1 });
const add = (s, n) => { const d = new Date(s + 'T12:00'); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
const BASE = JSON.parse(JSON.stringify(DOC));
(async () => {
 await new Promise(r => srv.listen(0, '127.0.0.1', r));
 const URL0 = `https://localhost:${srv.address().port}/index.html`;
 const b = await pw.chromium.launch({ ...(chrome ? { executablePath: chrome } : {}), args: ['--ignore-certificate-errors'] });
 const open = async (T0, seed) => {
  DOC = JSON.parse(JSON.stringify(BASE)); DOC.data.mxp.a.but = ['cuis', 'muscu'];
  const mxj = {}; for (let i = -15; i <= -1; i++) { const d = add('2026-12-15', i); if (![-6, -12, -13].includes(i)) mxj[d] = good(d); }
  DOC.data.mxj = { a: mxj }; seed?.(DOC.data);
  const ctx = await b.newContext({ ignoreHTTPSErrors: true, viewport: { width: 390, height: 844 }, hasTouch: true, locale: 'fr-FR' });
  await ctx.route(/supabase\.co/, fakeSupa); await ctx.route(/openfoodfacts|jsdelivr/, r => r.abort());
  await ctx.addInitScript(() => { if (localStorage.getItem('tf_sess')) return; localStorage.setItem('tf_sess', JSON.stringify({ at: 'x', rt: 'y', exp: Date.now() + 864e5, email: 'test@exemple.fr' })); localStorage.setItem('tf_foyer', 'f1'); localStorage.setItem('mx:me', 'a'); localStorage.setItem('tf_tuto.a', '1'); localStorage.setItem('lm_tab', 'jour'); });
  const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.clock.setSystemTime(new Date(T0)); await p.goto(URL0); await p.waitForSelector('nav [data-lm=tab]', { timeout: 15000 }); await p.waitForTimeout(1200);
  const txt = async () => ((await p.textContent('.tf-jr').catch(() => '')) || '').replace(/\s+/g, ' ');
  return { p, ctx, errs, txt };
 };

 const serie = (n, skip = []) => d => { const m = {}; for (let i = -n; i <= -1; i++) if (!skip.includes(i)) { const k = add('2026-12-15', i); m[k] = good(k); } d.mxj.a = m; };
 console.log('Série de 8 jours : paliers 3 et 7');
 { const { p, ctx, errs } = await open('2026-12-15T08:10:00', serie(8)); await p.waitForTimeout(900);
  const card = ((await p.getAttribute('.tf-sr', 'aria-label').catch(() => '')) || '').replace(/\s+/g, ' ');
  check('carte « 8 jours d’affilée » en haut d’Aujourd’hui', /8 jours d’affilée/.test(card), card);
  check('prochain palier : 14 jours (joker)', /Encore 6 jours : Un joker/.test(card), card);
  const t1 = ((await p.textContent('#srcel').catch(() => '')) || '').replace(/\s+/g, ' ');
  check('fête du palier 3 jours', /3 jours d’affilée/.test(t1) && /Régulier/.test(t1), t1);
  await p.click('[data-sr=celok]'); await p.waitForTimeout(500);
  const t2 = ((await p.textContent('#srcel').catch(() => '')) || '').replace(/\s+/g, ' ');
  check('puis palier 7 jours : accessoires dorés', /7 jours d’affilée/.test(t2) && /dorés/.test(t2), t2);
  await p.click('[data-sr=celok]'); await p.waitForTimeout(600);
  check('plus de fête ensuite', !(await p.$('#srcel')));
  await p.click('.tf-sr'); await p.waitForTimeout(300);
  const sh = ((await p.textContent('#srm').catch(() => '')) || '').replace(/\s+/g, ' ');
  check('récompenses : 3 et 7 débloquées, 14 pas encore', (await p.$$('#srm li.ok')).length === 2 && /14 jours/.test(sh), sh.slice(0, 160));
  await p.click('#srm [data-sr=close]'); await p.waitForTimeout(200);
  const acc = await p.evaluate(() => window.MASC.ACCS.map(a => a[0]).join(',') + (window.MASC.FONDS.or ? ',fond-or' : ''));
  check('accessoires dorés existent', /toquedor/.test(acc) && /lunettesor/.test(acc) && /fond-or/.test(acc), acc);
  check('aucune erreur JavaScript', !errs.length, errs.join(' | ')); await ctx.close(); }

 console.log('Un jour raté sans joker : retour à zéro');
 { const { p, ctx, errs } = await open('2026-12-15T08:10:00', serie(6, [-3])); await p.waitForTimeout(700);
  const card = ((await p.getAttribute('.tf-sr', 'aria-label').catch(() => '')) || '').replace(/\s+/g, ' ');
  check('série de 2 jours après le jour raté', /2 jours d’affilée/.test(card), card);
  check('aucune erreur JavaScript', !errs.length, errs.join(' | ')); await ctx.close(); }

 console.log('Joker après 14 jours : un jour raté ne casse pas la série');
 { const { p, ctx, errs } = await open('2026-12-15T08:10:00', serie(16, [-1])); await p.waitForTimeout(700);
  const card = ((await p.getAttribute('.tf-sr', 'aria-label').catch(() => '')) || '').replace(/\s+/g, ' ');
  check('15 jours gardés grâce au joker', /15 jours d’affilée/.test(card), card);
  check('aucune erreur JavaScript', !errs.length, errs.join(' | ')); await ctx.close(); }

 console.log('Pas de série encore');
 { const { p, ctx, errs } = await open('2026-12-15T08:10:00', d => { d.mxj.a = {}; }); await p.waitForTimeout(500);
  const card = ((await p.getAttribute('.tf-sr', 'aria-label').catch(() => '')) || '').replace(/\s+/g, ' ');
  check('invitation à lancer la série', /Ma série/.test(card) && /Valide 2 cases/.test(card), card);
  check('aucune erreur JavaScript', !errs.length, errs.join(' | ')); await ctx.close(); }

 await b.close(); srv.close();
 console.log(`\n${ok} réussis, ${ko} en échec`); process.exit(ko ? 1 : 0);
})();
