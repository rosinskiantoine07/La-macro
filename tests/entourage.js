/* Test par les proches : un nouveau venu va jusqu'à sa liste de courses, la visite est comptée une fois par jour
   (et plus du tout si on coupe), pas de bouton Apple/Google inactif. Lancer : node tests/entourage.js */
const path = require('path'), fs = require('fs'), https = require('https'), os = require('os'), { execSync } = require('child_process');
let pw; try { pw = require('playwright'); } catch (e) { pw = require(execSync('npm root -g').toString().trim() + '/playwright'); }
const ROOT = path.resolve(__dirname, '..');
const chrome = ['/usr/bin/google-chrome', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find(p => fs.existsSync(p));
let ok = 0, ko = 0;
const check = (nom, vrai, info = '') => { if (vrai) { ok++; console.log('  ok  ' + nom); } else { ko++; console.log('  ÉCHEC  ' + nom + (info ? ' : ' + info : '')); } };
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'tf-')), key = path.join(tmp, 'k.pem'), cert = path.join(tmp, 'c.pem');
execSync(`openssl req -x509 -newkey rsa:2048 -nodes -keyout "${key}" -out "${cert}" -days 1 -subj /CN=localhost`, { stdio: 'ignore' });
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
const srv = https.createServer({ key: fs.readFileSync(key), cert: fs.readFileSync(cert) }, (q, r) => {
 const f = path.join(ROOT, decodeURIComponent(new URL(q.url, 'https://x').pathname));
 if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
 r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});
let DOC, cree, vus, externes;
const setPath = (o, p, v) => { const k = p.split('.'); let x = o; k.slice(0, -1).forEach(s => x = x[s] = x[s] && typeof x[s] === 'object' ? x[s] : {}); x[k.at(-1)] = v; };
async function supa(route) {
 const u = new URL(route.request().url()), f = u.pathname.split('/').pop(), b = route.request().postDataJSON?.() || {};
 const json = v => route.fulfill({ contentType: 'application/json', body: JSON.stringify(v) });
 if (u.pathname.includes('/auth/v1/')) return json({ access_token: 'x', refresh_token: 'y', expires_in: 3600, user: { email: 'mamie@exemple.fr' }, external: externes });
 if (f === 'tf_my_foyers') return json(cree ? [{ foyer_id: 'f1' }] : []);
 if (f === 'tf_create_foyer') { cree = true; return json('f1'); }
 if (f === 'tf_get') return json(DOC);
 if (f === 'tf_patch') { (b.p_ops || []).forEach(o => o.d || setPath(DOC.data, o.p, o.v)); return json(++DOC.rev); }
 if (f === 'tf_vu') vus.push(b.p_id);
 return json(null);
}
(async () => {
 await new Promise(r => srv.listen(0, '127.0.0.1', r));
 const URL0 = `https://localhost:${srv.address().port}/index.html`;
 const b = await pw.chromium.launch({ ...(chrome ? { executablePath: chrome } : {}), args: ['--ignore-certificate-errors'] });
 for (const tel of ['iPhone 13', 'Pixel 7']) {
  console.log('Nouveau venu : ' + tel); DOC = { data: {}, rev: 1 }; cree = false; vus = []; externes = {};
  const { defaultBrowserType, ...ecran } = pw.devices[tel];
  const ctx = await b.newContext({ ...ecran, ignoreHTTPSErrors: true, locale: 'fr-FR' });
  await ctx.route(/supabase\.co/, supa); await ctx.route(/openfoodfacts|jsdelivr/, r => r.abort());
  const p = await ctx.newPage(), errs = [];
  await p.clock.setSystemTime(new Date('2027-01-04T09:00:00')); // un lundi : les jours passés d'une semaine restent vides p.on('pageerror', e => errs.push(e.message));
  const clic = async s => { await p.click(s, { timeout: 8000 }); await p.waitForTimeout(500); };
  await p.goto(URL0); await p.waitForSelector('#tfmail'); await p.waitForTimeout(600);
  check('aucun bouton Apple ou Google tant qu’ils ne sont pas activés', !(await p.isVisible('.tf-apple')) && !(await p.isVisible('.tf-google')) && !(await p.isVisible('.tf-ou')));
  check('on peut signaler un problème avant de se connecter', !!(await p.$('.lm-legal a[href^="mailto:toqueforme@gmail.com"]')));
  await p.fill('#tfmail', 'mamie@exemple.fr'); await clic('[data-lm=tfsend]'); await p.fill('#tfotp', '12345678'); await p.click('[data-lm=tfverify]');
  await clic('[data-lm=tfcreate]'); await p.fill('#mxnp', 'Mamie'); await clic('[data-mx=newp]'); await clic('#ok-go');
  await clic('[data-qz=but][data-v=cuis]'); await clic('[data-qz=suiv]'); await clic('[data-qz=suiv]'); await clic('#qz [data-qz=suiv]'); await p.waitForTimeout(1500); await clic('#qz [data-qz=suiv]'); await p.waitForTimeout(800);
  check('semaine vide : le gros bouton la remplit', /Remplir ma semaine/.test(await p.textContent('.tf-pgo')));
  await clic('.tf-pgo'); await p.waitForTimeout(800);
  check('semaine remplie', /14 repas sur 14/.test(await p.textContent('.tf-plan')));
  await clic('[data-rp=go-courses] >> nth=0');
  check('la liste de courses est là', (await p.$$('[data-rp=chk]')).length > 5);
  check('une seule visite comptée le même jour', vus.length === 1 && /^[0-9a-f-]{36}$/.test(vus[0]), JSON.stringify(vus));
  await p.evaluate(() => { localStorage.setItem('tf_mes_j', ''); localStorage.setItem('tf_mes_off', '1'); }); await p.reload(); await p.waitForSelector('nav'); await p.waitForTimeout(800);
  check('mesure coupée : plus rien n’est envoyé', vus.length === 1, JSON.stringify(vus));
  check('aucune erreur JavaScript', !errs.length, errs.join(' | ')); await ctx.close();
  externes = { google: true };
  const neuf = await b.newContext({ ...ecran, ignoreHTTPSErrors: true, locale: 'fr-FR' }); await neuf.route(/supabase\.co/, supa);
  const q = await neuf.newPage(); await q.goto(URL0); await q.waitForSelector('#tfmail'); await q.waitForTimeout(800);
  check('Google activé sur le serveur : son bouton revient, pas celui d’Apple', await q.isVisible('.tf-google') && !(await q.isVisible('.tf-apple')));
  await neuf.close();
 }
 await b.close(); srv.close(); console.log(`\n${ok} vérifications passées, ${ko} échec${ko > 1 ? 's' : ''}`); process.exit(ko ? 1 : 0);
})().catch(e => { console.log('  ÉCHEC  ' + e.message); process.exit(1); });
