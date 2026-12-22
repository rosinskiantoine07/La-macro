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

/* Course à pied sur Aujourd’hui : carte, course notée, case « ajouter les kcal brûlées ».
   Lancer : node tests/course.js   (captures facultatives : node tests/budget.js /dossier) */
const OUT = process.argv[2] || '';
let ok = 0, ko = 0; const check = (nom, vrai, info = '') => { if (vrai) { ok++; console.log('  ok  ' + nom); } else { ko++; console.log('  ÉCHEC  ' + nom + (info ? ' : ' + info : '')); } };
let DOC = { data: { mxp: { a: { name: 'Antoine', but: ['course', 'muscu'], sex: 'h', age: 32, height: 180, weight: 80, ok: { v: 1, at: '2026-12-01' }, part: 'auto', targets: { kcal: 2600, p: 160, c: 300, f: 80 } } },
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
 const ctx = await b.newContext({ ignoreHTTPSErrors: true, viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, serviceWorkers: 'block', locale: 'fr-FR' });
 await ctx.route(/supabase\.co/, fakeSupa); await ctx.route(/openfoodfacts|jsdelivr/, r => r.abort());
 await ctx.addInitScript(() => { localStorage.setItem('tf_sess', JSON.stringify({ at: 'x', rt: 'y', exp: Date.now() + 864e5, email: 't@e.fr' })); localStorage.setItem('tf_foyer', 'f1'); localStorage.setItem('mx:me', 'a'); localStorage.setItem('tf_tuto.a', '1'); localStorage.setItem('lm_tab', 'jour'); });
 const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
 await p.clock.setSystemTime(new Date('2026-12-15T12:30:00'));
 await p.goto(URL0); await p.waitForSelector('nav [data-lm=tab]', { timeout: 15000 }); await p.waitForTimeout(800);
 const cdp = await ctx.newCDPSession(p), T = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
 const glisse = async (x0, x1, y = 500) => { await T('touchStart', x0, y); for (let i = 1; i <= 8; i++) { await T('touchMove', x0 + (x1 - x0) * i / 8, y); await p.waitForTimeout(30); } await p.waitForTimeout(200); await T('touchEnd'); await p.waitForTimeout(700); };
 const titre = () => p.textContent('header h1'), va = async t => { await p.evaluate(t => MM.go(t), t); await p.waitForTimeout(700); };
 await va('courses'); await glisse(8, 220); check('bord gauche : Courses revient à Repas', /Repas/.test(await titre()), await titre());
 await va('obj'); await glisse(8, 220); check('bord gauche : Objectifs revient au Profil', /Profil/.test(await titre()), await titre());
 await va('obj'); await glisse(8, 50); check('petit glissement : on reste', /Objectifs/.test(await titre()) && await p.evaluate(() => [...document.querySelector('#app').children].every(e => !e.style.transform)));
 await glisse(150, 340); check('glisser au milieu : rien', /Objectifs/.test(await titre()));
 await va('jour'); await glisse(8, 220); check('onglet principal : rien', /Aujourd/.test(await titre()));
 await va('repas'); await p.click('[data-rg=rtab][data-v=rec]'); await p.waitForTimeout(500); await p.evaluate(() => scrollTo(0, 900)); await p.waitForTimeout(200);
 await p.click('nav [data-t=repas]'); await p.waitForTimeout(1200); check('retoucher l’onglet : retour en haut, sans quitter Recettes', (await p.evaluate(() => scrollY)) < 5 && !!(await p.$('#rtq')));
 await p.click('[data-rg=rtab][data-v=plan]'); await p.waitForTimeout(400); await p.click('#app [data-rg=slot][data-k=d5]'); await p.waitForTimeout(500);
 await p.$eval('#rpm .sheet', e => e.scrollTop = 900); await p.waitForTimeout(200); await p.evaluate(() => document.querySelector('#rpm .mx-top').click()); await p.waitForTimeout(1200);
 check('toucher le haut d’une fiche : la liste remonte', (await p.$eval('#rpm .sheet', e => e.scrollTop)) < 5);
 await glisse(8, 220, 600); check('fiche sans bouton Retour : elle ne se ferme pas', !!(await p.$('#rpm')));
 check('aucune erreur JS', !errs.length, errs.join(' | '));
 await b.close(); srv.close();
 console.log(`\n${ok} ok, ${ko} échec(s)`); process.exit(ko ? 1 : 0);
})();
