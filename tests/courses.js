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

/* Premier usage des courses : carte « Première fois ? », feuille « Qu'as-tu déjà à la maison ? », placard vide expliqué.
   Lancer : node tests/courses.js   (captures facultatives : node tests/courses.js /dossier) */
const OUT = process.argv[2] || '', MODE = 'after';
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
 const ctx = await b.newContext({ ignoreHTTPSErrors: true, viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, serviceWorkers: 'block', locale: 'fr-FR' });
 await ctx.route(/supabase\.co/, fakeSupa); await ctx.route(/openfoodfacts|jsdelivr/, r => r.abort());
 await ctx.addInitScript(() => { localStorage.setItem('tf_sess', JSON.stringify({ at: 'x', rt: 'y', exp: Date.now() + 864e5, email: 't@e.fr' })); localStorage.setItem('tf_foyer', 'f1'); localStorage.setItem('mx:me', 'a'); localStorage.setItem('tf_tuto.a', '1'); localStorage.setItem('lm_tab', 'courses'); });
 const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
 await p.clock.setSystemTime(new Date('2026-12-15T12:30:00'));
 await p.goto(URL0); await p.waitForSelector('nav [data-lm=tab]', { timeout: 15000 }); await p.waitForTimeout(800);
 const shot = async n => { await p.waitForTimeout(300); if (OUT) await p.screenshot({ path: `${OUT}/${n}.png` }); };
 const full = async n => { if (OUT) await p.screenshot({ path: `${OUT}/${n}.png`, fullPage: true }); };
 const nListe = async () => +((await p.textContent('[data-rp=cv][data-v=liste]')).match(/\d+/) || [0])[0];
 check('carte « Première fois » sur la liste', !!(await p.$('.tf-tri1 [data-rp=tri]')));
 const n0 = await nListe();
 await shot(MODE + '-1-liste'); await full(MODE + '-1-liste-long');
 await p.click('[data-rp=cv][data-v=placard]'); await shot(MODE + '-2-placard');
 check('placard vide : une seule carte, pas de zones vides', !!(await p.$('.tf-tri1')) && !(await p.$('[data-zo]')));
 if (MODE === 'after') {
  await p.click('[data-rp=tri]'); await shot('after-3-feuille');
  for (const t of ['Huile', 'Riz', 'Sauce soja', 'Pâtes', 'Quinoa', 'Oignons']) { const el = await p.$(`#rpm [data-rp=trik]:has-text("${t}")`); if (el) await el.click(); }
  await shot('after-4-feuille-cochee');
  check('bouton du bas compte les coches', /6 en moins/.test(await p.textContent('#rpm [data-rp=triok]')));
  await p.click('#rpm [data-rp=triall][data-z=frigo]'); check('« J’ai tout » coche une zone', (await p.$$('#rpm [data-rp=trik][aria-pressed=true]')).length > 6);
  await p.click('#rpm [data-rp=triall][data-z=frigo]');
  await p.fill('#rptri', 'carottes, sel et 6 œufs'); await p.press('#rptri', 'Enter'); await shot('after-4b-ecrit');
  check('écrit : un article de la liste est coché', (await p.getAttribute('#rpm [data-rp=trik]:has-text("Carottes")', 'aria-pressed')) === 'true');
  check('écrit : le reste est ajouté en plus', (await p.$$('#rpm [data-rp=trixdel]')).length === 2);
  check('bouton du bas compte tout', /9 en moins/.test(await p.textContent('#rpm [data-rp=triok]')), await p.textContent('#rpm [data-rp=triok]'));
  check('micro présent dans la feuille', !!(await p.$('#rpm [data-rp=mic][data-t=tri]')));
  await p.click('#rpm [data-rp=triok]'); await shot('after-5-placard-rempli');
  check('rangés au placard', Object.keys(DOC.data.mxst || {}).length === 9 && DOC.data.mxst['oeufs']?.g >= 6, JSON.stringify(Object.keys(DOC.data.mxst || {})));
  check('placard : zones remplies affichées seulement', (await p.$$('[data-zo]')).length === 2);
  await p.click('[data-rp=cv][data-v=liste]'); await shot('after-6-liste-juste');
  check('liste raccourcie de 7', (await nListe()) === n0 - 7, `${n0} -> ${await nListe()}`);
  check('carte « Première fois » ne revient plus', !(await p.$('.tf-tri1')) && DOC.data.mxtri?.ok === 1);
  // « Plus tard » : un rappel reste en haut de la liste et rouvre la feuille
  await p.evaluate(() => { const o = { 'mxtri.ok': undefined }; Object.keys(window.MM.S?.mxst || {}).forEach(k => o['mxst.' + k] = undefined); return window.MM.setMany(o); }); await p.evaluate(() => window.MM.rerender?.()); await p.waitForTimeout(300);
  await p.click('.tf-tri1 [data-rp=trilater]'); await p.waitForTimeout(300); await shot('after-7-rappel');
  check('« Plus tard » : rappel en haut de la liste', !(await p.$('.tf-tri1')) && !!(await p.$('.tf-trir')));
  await p.click('.tf-trir'); check('le rappel rouvre la feuille', !!(await p.$('#rpm [data-rp=triok]')));
  // écrit sans quantité, au singulier ou avec une faute : ce n'est plus à acheter
  await p.evaluate(() => window.MM.setMany({ 'mxtri.ok': 1 })); await p.click('#rpm [data-rp=close]').catch(() => {}); await p.waitForTimeout(300);
  const liste = () => p.textContent('#app'), pose = o => p.evaluate(o => window.MM.setMany(o), o);
  const avant = await liste(), a1 = /Riz basmati/.test(avant), a2 = /Tomates concassées|Pâtes|Oignons/.test(avant);
  await pose({ 'mxst.riz': { n: 'riz', g: 1, z: 'placard', u: 1 }, 'mxst.tomate-concase': { n: 'tomate concasé', g: 1, z: 'placard', u: 1 }, 'mxst.oignon': { n: 'oignon', g: 1, z: 'placard', u: 1 } });
  await p.evaluate(() => window.MM.rerender?.()); await p.waitForTimeout(400);
  const apres = await liste();
  check('« riz », « oignon », « tomate concasé » au placard : plus à acheter', a1 && a2 && !/Riz basmati|Tomates concassées|Oignons/.test(apres), `${a1} ${a2}`);
 }
 check('aucune erreur JavaScript', !errs.length, errs.join(' | '));
 await b.close(); srv.close(); console.log(`${ok} ok, ${ko} en échec`); process.exit(ko ? 1 : 0);
})();
