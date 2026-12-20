/* Outils du test de bout en bout de Toque & Forme, dans la vraie app (index.html) avec un faux serveur :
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

/* Budget estimé de la liste de courses : fourchette en €, détail par rayon, articles ajoutés à la main, chariot.
   Lancer : node tests/budget.js   (captures facultatives : node tests/budget.js /dossier) */
const OUT = process.argv[2] || '';
let ok = 0, ko = 0; const check = (nom, vrai, info = '') => { if (vrai) { ok++; console.log('  ok  ' + nom); } else { ko++; console.log('  ÉCHEC  ' + nom + (info ? ' : ' + info : '')); } };
let DOC = { data: { mxp: { a: { name: 'Antoine', sex: 'h', age: 32, height: 180, weight: 80, ok: { v: 1, at: '2026-12-01' }, part: 'auto', targets: { kcal: 2600, p: 160, c: 300, f: 80 } } },
 mxmp: { '2026-12-14': { d: ['curry', 'wok', 'bowl'], c: 'both', l: 5, who: ['a'] } } }, rev: 1 };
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
 for (const dark of [false, true]) {
 const ctx = await b.newContext({ ignoreHTTPSErrors: true, viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, serviceWorkers: 'block', locale: 'fr-FR', colorScheme: dark ? 'dark' : 'light' });
 await ctx.route(/supabase\.co/, fakeSupa); await ctx.route(/openfoodfacts|jsdelivr/, r => r.abort());
 await ctx.addInitScript(() => { localStorage.setItem('tf_crsm', '1'); localStorage.setItem('tf_sess', JSON.stringify({ at: 'x', rt: 'y', exp: Date.now() + 864e5, email: 't@e.fr' })); localStorage.setItem('tf_foyer', 'f1'); localStorage.setItem('mx:me', 'a'); localStorage.setItem('tf_tuto.a', '1'); localStorage.setItem('lm_tab', 'courses'); });
 const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
 await p.clock.setSystemTime(new Date('2026-12-15T12:30:00'));
 await p.goto(URL0); await p.waitForSelector('nav [data-lm=tab]', { timeout: 15000 }); await p.waitForTimeout(800);
 const shot = async n => { await p.$eval('.tf-bud', e => e.scrollIntoView({ block: 'center' })); await p.waitForTimeout(300); if (OUT) await p.screenshot({ path: `${OUT}/${n}${dark ? '-sombre' : ''}.png` }); };
 const fourch = async () => { const t = await p.textContent('.tf-bud summary b'); const m = t.match(/(\d+) – (\d+) €/); return m ? [+m[1], +m[2]] : null; };
 const f0 = await fourch();
 check('carte « Budget estimé » avec une fourchette', !!f0, await p.textContent('.tf-bud summary').catch(() => ''));
 check('fourchette plausible pour 3 plats × 5 repas (15 à 150 €)', f0 && f0[0] >= 15 && f0[1] <= 150 && f0[1] > f0[0], String(f0));
 check('fermée par défaut', !(await p.$eval('.tf-bud', d => d.open)));
 await p.click('.tf-bud summary'); await p.waitForTimeout(200);
 check('détail par rayon', (await p.$$('.tf-budl li')).length >= 3);
 await shot('1-budget-detail'); check('budget estimé visible dans la liste', /Budget estimé\s*\d+ – \d+ €/.test(await p.textContent('.tf-cbud').catch(() => '')));
 await p.$eval('.tf-cbud', e => e.scrollIntoView({ block: 'center' })); if (OUT) await p.screenshot({ path: OUT + '/4-liste-budget.png' });
 await p.fill('#rpadd', 'café'); await p.click('[data-rp=add]'); await p.waitForTimeout(400);
 const f1 = await fourch();
 check('un article ajouté à la main augmente la fourchette', f1 && f1[1] > f0[1], `${f0} -> ${f1}`);
 check('note sur l’article estimé à l’unité', /ajouté à la main est estimé/.test(await p.textContent('.tf-bud')));
 check('détail reste ouvert après un ajout', await p.$eval('.tf-bud', d => d.open));
 await p.click('.tf-rayon [data-rp=chk]'); await p.waitForTimeout(400);
 check('article coché : ligne « Déjà dans le chariot »', /Déjà dans le chariot/.test(await p.textContent('.tf-budl')));
 const f2 = await fourch(); check('le coché sort du budget restant', f2 && f2[1] <= f1[1], `${f1} -> ${f2}`);
 await shot('2-chariot');
 check('carte « Mon budget courses » présente', await p.$('.tf-dep') !== null);
 await p.$eval('.tf-dep', e => { e.open = true; e.scrollIntoView({ block: 'center' }); });
 await p.fill('#rpdep', '84,5'); await p.click('[data-rp=depsave]'); await p.waitForTimeout(500);
 const dp = await p.textContent('.tf-dep');
 check('montant noté : total du mois et ligne de la dépense', /84,50 €/.test(dp) && /en décembre/.test(dp) && /estimé/.test(dp), dp.replace(/\s+/g, ' ').slice(0, 160));
 check('montant gardé dans la liste', Object.values(DOC.data.mxdep || {}).some(x => x.a === 84.5));
 await p.$eval('.tf-dep', e => { e.open = true; e.scrollIntoView({ block: 'center' }); }); if (OUT) await p.screenshot({ path: `${OUT}/3-depenses${dark ? '-sombre' : ''}.png` });
 const T = await p.evaluate(() => [window.TK.total('Poulet 5,40\nSOUS-TOTAL 80,10\nTOTAL A PAYER 84,50 EUR\nTVA 4,10'), window.TK.total('rien ici')]);
 check('total lu sur le ticket (84,50) et rien si absent', T[0] === 84.5 && T[1] === 0, String(T));
 check('aucune erreur JS', !errs.length, errs.join(' | '));
 await ctx.close(); DOC.data.mxl = {}; DOC.data.mxlc = {}; DOC.data.mxdep = {};
 }
 await b.close(); srv.close();
 console.log(`\n${ok} ok, ${ko} échec(s)`); process.exit(ko ? 1 : 0);
})();
