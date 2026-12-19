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

/* Jour et rythme des courses : « je fais mes courses le samedi, toutes les 2 semaines » → une seule liste pour 2 semaines de plats.
   Lancer : node tests/rythme.js   (captures facultatives : node tests/rythme.js /dossier) */
const OUT = process.argv[2] || '';
let ok = 0, ko = 0; const check = (nom, vrai, info = '') => { if (vrai) { ok++; console.log('  ok  ' + nom); } else { ko++; console.log('  ÉCHEC  ' + nom + (info ? ' : ' + info : '')); } };
let DOC = { data: { mxp: { a: { name: 'Antoine', sex: 'h', age: 32, height: 180, weight: 80, ok: { v: 1, at: '2026-12-01' }, part: 'auto', targets: { kcal: 2600, p: 160, c: 300, f: 80 } } }, mxtri: { ok: 1 },
 mxmp: { '2026-12-21': { d: ['curry', 'wok'], c: 'midi', who: ['a'] }, '2026-12-28': { d: ['bowl', 'saumon'], c: 'midi', who: ['a'] } } }, rev: 1 };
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
 const run = async (dark) => {
 const ctx = await b.newContext({ ignoreHTTPSErrors: true, viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, serviceWorkers: 'block', locale: 'fr-FR', colorScheme: dark ? 'dark' : 'light' });
 await ctx.route(/supabase\.co/, fakeSupa); await ctx.route(/openfoodfacts|jsdelivr/, r => r.abort());
 await ctx.addInitScript(() => { localStorage.setItem('tf_crsm', '1'); localStorage.setItem('tf_sess', JSON.stringify({ at: 'x', rt: 'y', exp: Date.now() + 864e5, email: 't@e.fr' })); localStorage.setItem('tf_foyer', 'f1'); localStorage.setItem('mx:me', 'a'); localStorage.setItem('tf_tuto.a', '1'); localStorage.setItem('lm_tab', 'courses'); });
 const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
 await p.clock.setSystemTime(new Date('2026-12-19T10:00:00')); // un samedi
 await p.goto(URL0); await p.waitForSelector('nav [data-lm=tab]', { timeout: 15000 }); await p.waitForTimeout(800);
 const shot = async n => { await p.waitForTimeout(300); if (OUT) await p.screenshot({ path: `${OUT}/${n}${dark ? '-sombre' : ''}.png` }); };
 const nListe = async () => +((await p.textContent('[data-rp=cv][data-v=liste]')).match(/\d+/) || [0])[0];
 return { p, ctx, errs, shot, nListe };
 };
 const { p, ctx, errs, shot, nListe } = await run(false);
 check('ligne « Quand fais-tu tes courses ? »', /Quand fais-tu tes courses/.test(await p.textContent('.tf-crsb')));
 const n1 = await nListe(); await shot('1-avant');
 await p.click('.tf-crsb'); await shot('2-feuille');
 check('feuille ouverte, samedi par défaut', !!(await p.$('#rpm [data-rp=crsj][data-v="6"][aria-pressed=true]')));
 await p.click('#rpm [data-rp=crsn][data-v="2"]');
 check('2 semaines : 2 dates proposées', (await p.$$('#rpm [data-rp=crsa]')).length === 2);
 check('résumé 2 semaines', /2 semaines de plats/.test(await p.textContent('#rpm .tf-crsr')));
 await shot('3-deux-semaines');
 await p.click('#rpm [data-rp=crsok]'); await p.waitForTimeout(400);
 check('réglage enregistré pour le foyer', DOC.data.mxcrs?.j === 6 && DOC.data.mxcrs?.n === 2 && DOC.data.mxcrs?.a === '2026-12-19', JSON.stringify(DOC.data.mxcrs));
 const n2 = await nListe();
 check('la liste couvre les 2 semaines (plus d’articles)', n2 > n1, `${n1} -> ${n2}`);
 check('sélecteur : courses du jour et suivantes', /Prochaines · Sam 19 déc/.test(await p.textContent('.tf-tsel')) && /Les suivantes · Sam 2 janv/.test(await p.textContent('.tf-tsel')), await p.textContent('.tf-tsel'));
 check('viande/poisson pour plus tard : à congeler', (await p.$$('.tf-fz')).length > 0);
 check('ligne de réglage mise à jour', /samedi, toutes les 2 semaines/.test(await p.textContent('.tf-crsb')));
 await shot('4-liste-2-semaines');
 await p.evaluate(() => scrollTo(0, 260)); await shot('5-a-congeler');
 // cocher un article : coche rangée sous le 1er lundi de la période
 await p.evaluate(() => scrollTo(0, 0));
 const cb = await p.$('[data-rp=chk]'); await cb.click(); await p.waitForTimeout(300);
 check('coche rangée sous la période (21 déc.)', Object.keys(DOC.data.mxlc?.['2026-12-21'] || {}).length === 1, JSON.stringify(DOC.data.mxlc));
 // Repas, 2e semaine : même liste, et la ligne « Dans tes courses du… »
 await p.evaluate(() => { localStorage.setItem('tf_wksel', '2026-12-28'); }); await p.click('nav [data-lm=tab][data-t=repas]'); await p.waitForTimeout(400);
 check('Repas, 2e semaine : « Dans tes courses du samedi 19 décembre »', /Dans tes courses du samedi 19 décembre/.test(await p.textContent('#app')));
 await shot('6-repas-semaine-2');
 check('restants identiques pour les 2 semaines', await p.evaluate(() => RP.restants('2026-12-21') === RP.restants('2026-12-28')));
 // Rappel « liste » : la veille d'un jour de courses seulement (rappels datés, s'ils existent)
 const rem = await p.evaluate(() => { if (!RG.remList) return null; MM.setMany({ 'mxcrs.a': '2026-12-26' }); const L = RG.remList({ ...RG.get(), rap: { repas: '', seance: '', cuisine: '', courses: '10:00' } }); return L.map(r => new Date(r.at).getDate()); });
 if (rem) check('rappel liste : vendredi 25 seulement (courses le 26, puis le 9 janv.)', rem.length === 1 && rem[0] === 25, JSON.stringify(rem));
 await p.evaluate(() => MM.setMany({ 'mxcrs.a': '2026-12-19' }));
 // Réglages : la ligne apparaît dans Muscu et courses
 await p.evaluate(() => { RP.openCrs(); }); await p.click('#rpm [data-rp=crsdel]'); await p.waitForTimeout(300);
 check('« Ne plus suivre de jour » : retour à une liste par semaine', !DOC.data.mxcrs?.j && DOC.data.mxcrs?.j !== 0 && !(await p.evaluate(() => RP.periode('2026-12-28').t)));
 check('aucune erreur JavaScript', !errs.length, errs.join(' | '));
 await ctx.close();
 if (OUT) { DOC.data.mxcrs = { j: 6, n: 2, a: '2026-12-19' }; const d = await run(true); await d.shot('4-liste-2-semaines'); await d.p.click('.tf-crsb'); await d.shot('3-deux-semaines'); await d.ctx.close(); }
 await b.close(); srv.close(); console.log(`${ok} ok, ${ko} en échec`); process.exit(ko ? 1 : 0);
})();
