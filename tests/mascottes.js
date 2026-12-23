/* Mascottes : photo de profil de chaque personne (mascotte, couleur, accessoire), mxp.<id>.masc.
   Lancer : node tests/mascottes.js   (Playwright + Chrome, comme tests/profils.js) */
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
const LUNDI = '2026-12-14';
/* SHOTS=dossier : captures d'écran pour validation */
const shot = async (p, n, sel) => { if (!process.env.SHOTS) return; await p.waitForTimeout(300); if (sel) await (await p.$(sel))?.scrollIntoViewIfNeeded(); await p.screenshot({ path: path.join(process.env.SHOTS, n + '.png') }); };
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

 console.log('Mascottes');
 { const { p, ctx, errs } = await open('2026-12-16T12:00', d => { d.mxp.b = { name: 'Léa', ok: { v: 1, at: '2026-12-01' } }; });
  check('mascotte dans le bouton du profil', !!(await p.$('.lm-who .tf-masc')));
  check('premier profil : Toqui par défaut (jaune)', (await p.innerHTML('.lm-who')).includes('#FFE66B'));
  await shot(p, 'masc-1-entete');
  await p.click('.lm-who'); await p.waitForSelector('.tf-pfhero');
  check('page Profil : 3 chiffres et niveau', (await p.$$eval('.tf-nv3 b', l => l.map(x => x.textContent))).every(x => /^\d+$/.test(x)) && (await p.$$('.tf-nv3 b')).length === 3 && /Niveau \d/.test(await p.textContent('.tf-nv')));
  check('page Profil : grande mascotte + bouton', !!(await p.$('.tf-pfhero .tf-masc')) && !!(await p.$('[data-ux=masc]')));
  await shot(p, 'masc-2-menu');
  await p.click('[data-ux=masc]'); await p.waitForSelector('#uxs .ux-mgrid');
  check('éditeur : 8 mascottes', (await p.$$('#uxs .ux-mi')).length === 8);
  await shot(p, 'masc-3-editeur');
  await p.click('#uxs [data-ux=mset][data-v=kettle]');
  check('choix visible', (await p.getAttribute('#uxs [data-ux=mset][data-v=kettle]', 'aria-pressed')) === 'true');
  await p.click('#uxs [data-ux=mtab][data-v=f]'); check('onglet couleur : 6 fonds', (await p.$$('#uxs .ux-mi')).length === 6);
  await p.click('#uxs .ux-mi >> nth=2');
  await p.click('#uxs [data-ux=mtab][data-v=a]'); check('onglet accessoire : 5 choix', (await p.$$('#uxs .ux-mi')).length === 5);
  await p.click('#uxs [data-ux=mset][data-v=lunettes]');
  await shot(p, 'masc-4-lunettes');
  await p.click('#uxs [data-ux=mhas]'); check('au hasard : un accessoire reste choisi', (await p.$$('#uxs .ux-mi.on')).length === 1);
  await p.click('#uxs [data-ux=mtab][data-v=m]'); await p.click('#uxs [data-ux=mset][data-v=kettle]');
  await p.click('#uxs [data-ux=mtab][data-v=a]'); await p.click('#uxs [data-ux=mset][data-v=lunettes]');
  await p.click('#uxs [data-ux=mok]'); await p.waitForTimeout(800);
  const m = DOC.data.mxp.a.masc;
  check('enregistrée dans le foyer', m?.m === 'kettle' && m?.acc === 'lunettes' && /^#/.test(m?.fond || ''), JSON.stringify(m));
  check('en-tête mis à jour', (await p.innerHTML('.lm-who')).includes('#5E6866'));
  await p.click('.lm-who').catch(() => {}); await p.click('[data-lm=who2]'); await p.click('[data-ux=mwho]'); await p.waitForTimeout(500);
  check('choix du profil : une mascotte par personne', (await p.$$('.tf-mo .tf-masc')).length === 2);
  await shot(p, 'masc-5-profils');
  check('aucune erreur JavaScript', !errs.length, errs.join(' | ')); await ctx.close(); }
 { const { p, ctx, errs } = await open('2026-12-16T23:00');
  check('tard le soir, la mascotte dort (yeux fermés)', !(await p.innerHTML('.lm-who')).includes('rx="11.5"'));
  await shot(p, 'masc-6-soir');
  check('aucune erreur JavaScript', !errs.length, errs.join(' | ')); await ctx.close(); }
 await b.close(); srv.close(); console.log(`\n${ok} réussis, ${ko} en échec`); process.exit(ko ? 1 : 0);
})();
