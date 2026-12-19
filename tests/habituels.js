/* Test de bout en bout de Toque & Forme, dans la vraie app (index.html) avec un faux serveur :
   une semaine complète (choisir les plats → courses → plan de cuisson → journal), une séance de muscu,
   puis tout hors ligne (rechargement sans réseau, modifications gardées et envoyées au retour du réseau).
   Lancer : node tests/semaine.js   (Playwright + Chrome, comme tests/run.js ; openssl pour le certificat local) */
const path = require('path'), fs = require('fs'), https = require('https'), os = require('os'), { execSync } = require('child_process');
let pw; try { pw = require('playwright'); } catch (e) { pw = require(execSync('npm root -g').toString().trim() + '/playwright'); }
const ROOT = path.resolve(__dirname, '..');
const chrome = ['/usr/bin/google-chrome', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find(p => fs.existsSync(p));

// Serveur https local (le service worker n'est installé qu'en https)
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'tf-')), key = path.join(tmp, 'k.pem'), cert = path.join(tmp, 'c.pem');
execSync(`openssl req -x509 -newkey rsa:2048 -nodes -keyout "${key}" -out "${cert}" -days 1 -subj /CN=localhost`, { stdio: 'ignore' });
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
const srv = https.createServer({ key: fs.readFileSync(key), cert: fs.readFileSync(cert) }, (q, r) => {
 const f = path.join(ROOT, decodeURIComponent(new URL(q.url, 'https://x').pathname));
 if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
 r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});

/* Mes habituels : après quelques courses, les produits pris à chaque fois (hors plats) sont proposés avec leur quantité,
   à remettre ou non sur la nouvelle liste. Lancer : node tests/habituels.js   (captures facultatives : node tests/habituels.js /dossier) */
const OUT = process.argv[2] || '', MODE = 'after';
let ok = 0, ko = 0; const check = (nom, vrai, info = '') => { if (vrai) { ok++; console.log('  ok  ' + nom); } else { ko++; console.log('  ÉCHEC  ' + nom + (info ? ' : ' + info : '')); } };
let DOC = { data: { mxp: { a: { name: 'Antoine', sex: 'h', age: 32, height: 180, weight: 80, ok: { v: 1, at: '2026-12-01' }, part: 'auto', targets: { kcal: 2600, p: 160, c: 300, f: 80 } } },
 mxmp: { '2026-12-14': { d: ['curry', 'wok', 'bowl'], c: 'both', l: 5, who: ['a'] } }, mxtri: { ok: 1 },
 mxst: { cafe: { n: 'Café', g: 1, z: 'placard', u: 1 } },
 mxhc: { '2026-11-22': { s: 'liste', i: { cafe: { n: 'Café', q: '2' }, 'papier-toilette': { n: 'Papier toilette', q: '1' }, 'coca-zero': { n: 'Coca zéro', q: '6' } } },
  '2026-11-29': { s: 'drive', i: { cafe: { n: 'Café', q: '2' }, 'papier-toilette': { n: 'Papier toilette', q: '' }, bananes: { n: 'Bananes', q: '' } } },
  '2026-12-06': { s: 'liste', i: { cafe: { n: 'Café', q: '1' }, 'coca-zero': { n: 'Coca zéro', q: '6' }, 'gel-douche': { n: 'Gel douche', q: '' } } } },
 mxl: { a1: { n: 'Chips', q: '' } } }, rev: 1 };
const setPath = (o, p, v) => { const k = p.split('.'); let x = o; k.slice(0, -1).forEach(s => x = x[s] = x[s] && typeof x[s] === 'object' ? x[s] : {}); x[k.at(-1)] = v; };
const delPath = (o, p) => { const k = p.split('.'); let x = o; for (const s of k.slice(0, -1)) { x = x?.[s]; if (!x) return; } delete x[k.at(-1)]; };
async function fakeSupa(route) {
 const u = new URL(route.request().url()), f = u.pathname.split('/').pop(), b = route.request().postDataJSON?.() || {};
 const json = (v, s = 200) => route.fulfill({ status: s, contentType: 'application/json', body: JSON.stringify(v) });
 if (u.pathname.includes('/auth/v1/')) return json({ access_token: 'x', refresh_token: 'y', expires_in: 3600, user: { email: 't@e.fr' }, external: {} });
 if (f === 'tf_my_foyers') return json([{ foyer_id: 'f1', nom: 'Test' }]);
 if (f === 'tf_get') return json({ data: DOC.data, rev: DOC.rev });
 if (f === 'tf_patch') { (b.p_ops || []).forEach(o => o.d ? delPath(DOC.data, o.p) : setPath(DOC.data, o.p, o.v)); DOC.rev++; return json(DOC.rev); }
 return json(null);
}
(async () => {
 await new Promise(r => srv.listen(0, '127.0.0.1', r));
 const URL0 = `https://localhost:${srv.address().port}/index.html`;
 const b = await pw.chromium.launch({ executablePath: chrome, args: ['--ignore-certificate-errors'] });
 const ctx = await b.newContext({ ignoreHTTPSErrors: true, viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, serviceWorkers: 'block', locale: 'fr-FR', colorScheme: process.env.SOMBRE ? 'dark' : 'light' });
 await ctx.route(/supabase\.co/, fakeSupa); await ctx.route(/openfoodfacts|jsdelivr/, r => r.abort());
 await ctx.addInitScript(() => { localStorage.setItem('tf_crsm', '1'); localStorage.setItem('tf_sess', JSON.stringify({ at: 'x', rt: 'y', exp: Date.now() + 864e5, email: 't@e.fr' })); localStorage.setItem('tf_foyer', 'f1'); localStorage.setItem('mx:me', 'a'); localStorage.setItem('tf_tuto.a', '1'); localStorage.setItem('lm_tab', 'courses'); });
 const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
 await p.clock.setSystemTime(new Date('2026-12-15T12:30:00'));
 await p.goto(URL0); await p.waitForSelector('nav [data-lm=tab]', { timeout: 15000 }); await p.waitForTimeout(800);
 const shot = async n => { await p.waitForTimeout(300); if (OUT) { const el = await p.$('.tf-hab, .tf-habr'); if (el) await el.scrollIntoViewIfNeeded(); await p.evaluate(() => window.scrollBy(0, -120)); await p.screenshot({ path: `${OUT}/${n}.png` }); } };
 const h = await p.evaluate(() => window.RP.habituels());
 check('habituels calculés sur 3 courses', h.trips === 3 && h.L.map(x => x.n).join(',') === 'Café,Coca zéro,Papier toilette', JSON.stringify(h));
 check('quantité habituelle = la plus fréquente', h.L.find(x => x.n === 'Café').q === '2' && h.L.find(x => x.n === 'Coca zéro').q === '6');
 check('carte « Tes habituels » en haut de la liste', !!(await p.$('.tf-hab')));
 check('3 produits proposés, « À chaque fois » pour le café', (await p.$$('.tf-hab [data-rp=habk]')).length === 3 && /À chaque fois/.test(await p.textContent('.tf-hab')));
 check('café encore au placard : décoché, avec « Il en reste »', !(await p.isChecked('[data-rp=habk][data-k=cafe]')) && /Il en reste/.test(await p.textContent('.tf-hab')));
 await shot('1-carte');
 await p.fill('[data-hq=coca-zero]', '12'); await p.click('[data-rp=habk][data-k=cafe]'); await p.waitForTimeout(200);
 check('cocher garde la quantité tapée', (await p.inputValue('[data-hq=coca-zero]')) === '12');
 check('bouton compte les cochés', /Remettre 3/.test(await p.textContent('[data-rp=habok]')));
 await p.click('[data-rp=habk][data-k=papier-toilette]'); await shot('2-choix');
 await p.click('[data-rp=habok]'); await p.waitForTimeout(400);
 const L = Object.values(DOC.data.mxl || {}).map(x => `${x.n}:${x.q}`).sort().join(',');
 check('remis sur la liste avec quantités', L === 'Café:2,Chips:,Coca zéro:12', L);
 check('carte remplacée par une ligne « Mes habituels »', !(await p.$('.tf-hab')) && !!(await p.$('.tf-habr')));
 await shot('3-apres');
 await p.click('.tf-habr'); await p.waitForTimeout(300);
 check('la ligne rouvre la carte (reste papier toilette)', (await p.$$('.tf-hab [data-rp=habk]')).length === 1);
 await p.click('[data-rp=habno]'); await p.waitForTimeout(300);
 check('« Ne plus proposer » retire le produit', DOC.data.mxhno?.['papier-toilette'] === 1 && !(await p.$('.tf-hab')));
 // fin de courses : la liste rejoint l'historique
 for (const k of await p.$$eval('[data-rp=chk]', a => a.map(x => x.dataset.k).filter(k => k.startsWith('m-')))) await p.click(`[data-rp=chk][data-k="${k}"]`);
 await p.waitForTimeout(300); await p.click('[data-rp=fini]'); await p.waitForTimeout(400);
 const t = DOC.data.mxhc?.['2026-12-15'];
 check('« Courses terminées » mémorise les achats hors plats', t?.s === 'liste' && Object.keys(t.i).sort().join(',') === 'cafe,chips,coca-zero' && t.i['coca-zero'].q === '12', JSON.stringify(t));
 check('aucune erreur JavaScript', !errs.length, errs.join(' | '));
 await b.close(); srv.close(); console.log(`${ok} ok, ${ko} en échec`); process.exit(ko ? 1 : 0);
})();
