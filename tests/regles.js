/* Suivi des règles (macros.js) : accord, bouton, pesées écartées de la tendance et du coach, effacement.
   Lancer : node tests/regles.js   (Playwright + Chrome, comme tests/journee.js) */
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
let DOC = { data: { mxorg: { m: 'prep' }, mxp: { a: { name: 'Antoine', sex: 'h', age: 32, height: 180, weight: 80, ok: { v: 1, at: '2026-12-01' }, part: 'auto', targets: { kcal: 2600, p: 160, c: 300, f: 80 } } } }, rev: 1 }, patches = 0;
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
  const ctx = await b.newContext({ ignoreHTTPSErrors: true, viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, locale: 'fr-FR' });
  await ctx.route(/supabase\.co/, fakeSupa); await ctx.route(/openfoodfacts|jsdelivr/, r => r.abort());
  await ctx.addInitScript(() => { if (localStorage.getItem('tf_sess')) return; localStorage.setItem('tf_sess', JSON.stringify({ at: 'x', rt: 'y', exp: Date.now() + 864e5, email: 'test@exemple.fr' })); localStorage.setItem('tf_foyer', 'f1'); localStorage.setItem('mx:me', 'a'); localStorage.setItem('tf_tuto.a', '1'); localStorage.setItem('lm_tab', 'jour'); });
  const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.clock.setSystemTime(new Date(T0)); await p.goto(URL0); await p.waitForSelector('nav [data-lm=tab]', { timeout: 15000 }); await p.waitForTimeout(1200);
  const txt = async () => ((await p.textContent('.tf-jr').catch(() => '')) || '').replace(/\s+/g, ' ');
  return { p, ctx, errs, txt };
 };
 const prog = d => { d.mxr = { a: { id: 'r1', i: 0, dur: 'full', days: [{ n: 'Poussée', ex: [{ ex: 'Développé couché', s: 4, lo: 6, hi: 8, r: 120, u: 'kg' }] }] } }; };


 // pesées en baisse régulière, avec une bosse d'eau du 10 au 14 décembre
 const W = {}; for (let i = 30; i >= 0; i--) { const d = add('2026-12-15', -i); W[d] = Math.round((70 - (30 - i) * 0.05) * 10) / 10; if (d >= '2026-12-10' && d <= '2026-12-14') W[d] = Math.round((W[d] + 1.2) * 10) / 10; }
 const femme = d => { d.mxp.a.sex = 'f'; d.mxp.a.name = 'Léa'; d.mxw = { a: { w: W, m: {} } }; };
 const { p, errs, ctx } = await open('2026-12-15T12:00:00', femme);
 const progres = async () => { await p.evaluate(() => { document.getElementById('srcel')?.remove(); const b = document.createElement('button'); b.dataset.mx = 'sub'; b.dataset.v = 'prog'; document.querySelector('.mx-jn, .tf-cal').appendChild(b); b.click(); }); await p.waitForSelector('#mxw'); await p.waitForTimeout(600); };
 const tendance = () => p.evaluate(() => window.MX.tendance('2026-12-15'));
 const clic = async sel => { await p.evaluate(() => document.getElementById('srcel')?.remove()); await p.click(sel); await p.waitForTimeout(400); };
 const carte = () => p.locator('.card', { has: p.locator('#mxw') });
 await progres();
 check('le suivi est proposé à un profil femme', await p.locator('[data-mx=rgoui]').count() === 1);
 const avant = await tendance();
 await clic('[data-mx=rgoui]');
 await p.evaluate(() => { document.querySelector('.mx-rg details').open = true; });
 await p.fill('#mxrgd', '2026-11-12'); await clic('[data-mx=rgadd]');
 await p.evaluate(() => { document.querySelector('.mx-rg details').open = true; });
 await p.fill('#mxrgd', '2026-12-10'); await clic('[data-mx=rgadd]');
 const apres = await tendance();
 check('les pesées des règles sortent de la tendance', apres < avant - 0.1, avant.toFixed(2) + ' -> ' + apres.toFixed(2));
 check('les jours de règles sont marqués sur la courbe', await p.locator('#mxwc .wrb').count() >= 1);
 check('message et bouton « finies » pendant les règles', await p.locator('[data-mx=rgfin]').count() === 1 && /surtout de l’eau/.test(await carte().innerText()));
 check('comparaison avec la dernière fois', /Au même moment la dernière fois/.test(await carte().innerText()));
 check('rien ne part au foyer', !JSON.stringify(DOC.data).includes('regles') && !JSON.stringify(DOC.data).includes('2026-11-12"'+',"'));
 if (process.env.SHOTS) { await carte().screenshot({ path: process.env.SHOTS + '/poids-regles.png' }); }
 await clic('[data-mx=rgfin]');
 check('après « finies », le bouton « J’ai mes règles » revient', await p.locator('[data-mx=rgdeb]').count() === 1);
 await p.evaluate(() => { document.querySelector('.mx-rg details').open = true; });
 await clic('[data-mx=rgstop]'); await clic('[data-mx=rgstop]');
 check('« Arrêter et effacer » supprime les dates', await p.evaluate(() => localStorage.getItem('tf_regles_a')) === '{"on":0}');
 check('la tendance redevient celle de toutes les pesées', Math.abs(await tendance() - avant) < 0.001);
 check('aucune erreur JavaScript', !errs.length, errs.join(' | '));
 await ctx.close();
 const h = await open('2026-12-15T12:00:00', d => { d.mxw = { a: { w: W, m: {} } }; });
 await h.p.evaluate(() => { const b = document.createElement('button'); b.dataset.mx = 'sub'; b.dataset.v = 'prog'; document.querySelector('.mx-jn, .tf-cal').appendChild(b); b.click(); }); await h.p.waitForSelector('#mxw');
 check('rien n’est proposé à un profil homme', await h.p.locator('[data-mx=rgoui]').count() === 0);
 await h.p.evaluate(() => localStorage.setItem('tf_regles_a', JSON.stringify({ on: 1, p: [['2026-10-15', '2026-10-19'], ['2026-11-18', '2026-11-22']] })));
 await h.p.reload(); await h.p.waitForSelector('nav [data-lm=tab]'); await h.p.waitForTimeout(1500);
 check('profil homme : aucun conseil de règles, même avec des dates gardées', await h.p.locator('.mx-rgc').count() === 0);
 await h.ctx.close();
 const t = await open('2026-12-07T12:00:00', d => { femme(d); });
 await t.p.evaluate(() => { localStorage.setItem('tf_regles_a', JSON.stringify({ on: 1, p: [['2026-10-15', '2026-10-19'], ['2026-11-12', '2026-11-16']] })); });
 await t.p.reload(); await t.p.waitForSelector('.mx-rgc', { timeout: 15000 }).catch(() => {});
 check('conseil quelques jours avant, après 2 cycles notés', await t.p.locator('.mx-rgc').count() === 1);
 if (process.env.SHOTS && await t.p.locator('.mx-rgc').count()) await t.p.locator('.mx-rgc').screenshot({ path: process.env.SHOTS + '/conseil-avant.png' });
 await t.ctx.close();
 /* bilan du coach : 3 semaines notées, poids qui stagne (le coach baisserait les calories) */
 const coach = async regles => {
  const c = await open('2026-12-15T12:00:00', d => { femme(d); d.mxp.a.goal = 'cut'; d.mxw.a.w = Object.fromEntries(Object.keys(W).map(k => [k, 70])); const j = {}; for (let i = -21; i <= -1; i++) j[add('2026-12-15', i)] = good(add('2026-12-15', i)); d.mxj = { a: j }; });
  if (regles) { await c.p.evaluate(() => localStorage.setItem('tf_regles_a', JSON.stringify({ on: 1, p: [['2026-12-10', '2026-12-14']] }))); await c.p.evaluate(() => { delete window.__x; }); DOC.data.mxp.a.targets = { kcal: 2600, p: 160, c: 300, f: 80 }; delete DOC.data.mxp.a.coach; await c.p.reload(); await c.p.waitForSelector('nav [data-lm=tab]'); }
  await c.p.waitForTimeout(2500); const r = DOC.data.mxp.a.coach; await c.ctx.close(); return r;
 };
 const sans = await coach(false), avec = await coach(true);
 check('sans règles, le coach baisse les calories quand le poids stagne', sans && sans.to < sans.from, JSON.stringify(sans));
 check('règles dans la semaine : le coach ne baisse pas', avec && avec.to === avec.from, JSON.stringify(avec));
 console.log('\n' + ok + ' réussis, ' + ko + ' en échec'); await b.close(); srv.close(); process.exit(ko ? 1 : 0); })();
