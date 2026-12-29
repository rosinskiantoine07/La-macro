/* Modifier sa propre recette : réservé à son créateur. Lancer : node tests/modifrecette.js */
const path = require('path'), fs = require('fs'), https = require('https'), os = require('os'), { execSync } = require('child_process');
let pw; try { pw = require('playwright'); } catch (e) { pw = require(execSync('npm root -g').toString().trim() + '/playwright'); }
const ROOT = path.resolve(__dirname, '..');
const chrome = ['/usr/bin/google-chrome', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find(p => fs.existsSync(p));
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'tf-')), key = path.join(tmp, 'k.pem'), cert = path.join(tmp, 'c.pem');
execSync(`openssl req -x509 -newkey rsa:2048 -nodes -keyout "${key}" -out "${cert}" -days 1 -subj /CN=localhost`, { stdio: 'ignore' });
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
const srv = https.createServer({ key: fs.readFileSync(key), cert: fs.readFileSync(cert) }, (q, r) => {
 const f = path.join(ROOT, decodeURIComponent(new URL(q.url, 'https://x').pathname));
 if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
 r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});
let ok = 0, ko = 0; const check = (nom, vrai, info = '') => { if (vrai) { ok++; console.log('  ok  ' + nom); } else { ko++; console.log('  ÉCHEC  ' + nom + (info ? ' : ' + info : '')); } };

const ING = { 'Pommes de terre': 300, 'Crème légère 15 %': 50 };
const R = (nom, o) => ({ nom, ing: ING, ...o });
const DOC = { rev: 1, data: { mxp: { a: { name: 'Antoine', sex: 'h', age: 32, height: 180, weight: 80, ok: { v: 1, at: '2026-12-01' }, targets: { kcal: 2600, p: 160, c: 300, f: 80 } } },
 mxpl: { mien: R('Ma soupe', { par: 'moi', pub: 'p1', min: 20 }), autre: R('Soupe de Léa', { par: 'lea' }), recue: R('Soupe publique', { par: 'moi', de: 'p9' }), lien: R('Soupe par lien', { src: 'Partagé par Léa' }), ancien: R('Vieille soupe') } } };
const setPath = (o, p, v) => { const k = p.split('.'); let x = o; k.slice(0, -1).forEach(s => x = x[s] = x[s] && typeof x[s] === 'object' ? x[s] : {}); x[k.at(-1)] = v; };
const PUB = []; let ROLE = 'member', EN_LIGNE = true;
async function fakeSupa(route) {
 const u = new URL(route.request().url()), f = u.pathname.split('/').pop(), b = route.request().postDataJSON?.() || {};
 const json = v => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(v) });
 if (f === 'tf_my_foyers') return json([{ foyer_id: 'f1', nom: 'Test' }]);
 if (f === 'tf_get') return json(DOC);
 if (f === 'tf_patch') { (b.p_ops || []).forEach(o => { if (!o.d) setPath(DOC.data, o.p, o.v); }); return json(++DOC.rev); }
 if (f === 'tf_membres_liste') return json([{ moi: true, role: ROLE }]);
 if (f === 'tf_pub_liste3') return json(EN_LIGNE ? [{ id: 'p1', mine: true, nom: 'Ma soupe', data: {} }] : []);
 if (f === 'tf_pub_publier2') { PUB.push(b); return json('p1'); }
 return json(null);
}
(async () => {
 await new Promise(r => srv.listen(0, '127.0.0.1', r));
 const b = await pw.chromium.launch({ executablePath: chrome, args: ['--ignore-certificate-errors'] });
 const ouvre = async () => {
  const ctx = await b.newContext({ ignoreHTTPSErrors: true, viewport: { width: 390, height: 844 }, serviceWorkers: 'block', locale: 'fr-FR' });
  await ctx.route(/supabase\.co/, fakeSupa); await ctx.route(/openfoodfacts|jsdelivr/, r => r.abort());
  await ctx.addInitScript(() => { const at = 'e.' + btoa(JSON.stringify({ sub: 'moi' })) + '.s'; localStorage.setItem('tf_sess', JSON.stringify({ at, rt: 'y', exp: Date.now() + 864e5, email: 't@e.fr' })); localStorage.setItem('tf_foyer', 'f1'); localStorage.setItem('mx:me', 'a'); localStorage.setItem('tf_tuto.a', '1'); localStorage.setItem('lm_tab', 'repas'); });
  const p = await ctx.newPage(); p.on('pageerror', e => check('aucune erreur dans la page', false, e.message));
  await p.goto(`https://localhost:${srv.address().port}/index.html`); await p.waitForSelector('nav [data-lm=tab]', { timeout: 15000 }); await p.waitForTimeout(800); return p;
 };
 /* ouvre la fiche d'une recette et dit si « Modifier » est proposé */
 const clic = (p, id) => p.evaluate(id => { const x = document.createElement('button'); x.dataset.rp = 'rec'; x.dataset.id = 'u' + id; document.body.append(x); x.click(); x.parentNode?.removeChild(x); }, id);
 const fiche = async (p, id) => { if (await p.$('#rpm [data-rp=close]')) await p.click('#rpm [data-rp=close]'); await p.waitForTimeout(900); await clic(p, id); await p.waitForTimeout(500); return !!(await p.$('#rpm [data-rp=modif]')); };
 let p = await ouvre();
 check('ma recette : « Modifier » proposé', await fiche(p, 'mien'));
 for (const [id, nom] of [['autre', 'd’un autre compte'], ['recue', 'ajoutée depuis le partage public'], ['lien', 'reçue par lien'], ['ancien', 'ancienne, simple membre du foyer']]) check('recette ' + nom + ' : pas de « Modifier »', !(await fiche(p, id)));
 ROLE = 'owner'; p = await ouvre();
 await fiche(p, 'ancien'); await p.waitForTimeout(400);
 check('recette ancienne : le responsable du foyer peut la modifier', !!(await p.$('#rpm [data-rp=modif]')));
 await fiche(p, 'mien'); await p.click('[data-rp=modif]'); await p.waitForTimeout(600);
 check('formulaire prérempli', (await p.inputValue('#rpnom')) === 'Ma soupe' && (await p.$$('[data-rpi=g]')).length === 2 && /Modifier ma recette/.test(await p.textContent('#rpm')));
 check('recette publique : mise à jour proposée et cochée', await p.isChecked('[data-rp=npub]'));
 if (await p.$('#rpps')) await p.fill('#rpps', 'ChefA');
 await p.fill('#rpnom', 'Ma soupe d’hiver'); await p.fill('[data-rpi=g] >> nth=0', '400'); await p.click('[data-rp=savenew]'); await p.waitForTimeout(1500);
 const x = DOC.data.mxpl.mien;
 check('changements enregistrés, sans doublon, créateur et durée gardés', x.nom === 'Ma soupe d’hiver' && x.ing['Pommes de terre'] === 400 && x.par === 'moi' && x.min === 20 && Object.keys(DOC.data.mxpl).length === 5, JSON.stringify(x));
 check('version publique mise à jour (même recette)', PUB.length === 1 && PUB[0].p_id === 'p1' && PUB[0].p_nom === 'Ma soupe d’hiver', JSON.stringify(PUB.map(z => z.p_id)));
 check('retour sur la fiche', /Ma soupe d’hiver/.test(await p.textContent('#rpmt')));
 if (process.argv[2]) await p.screenshot({ path: process.argv[2] + '/fiche.png' });
 EN_LIGNE = false; await p.click('[data-rp=modif]'); await p.waitForTimeout(600);
 check('recette retirée du public : case décochée', !(await p.isChecked('[data-rp=npub]')));
 /* ajouter sa recette : un seul toucher depuis Recettes */
 p = await ouvre(); await p.evaluate(() => { MM.go('repas'); }); await p.waitForTimeout(500);
 if (!(await p.isVisible('#app [data-rg=nvr]'))) { await p.evaluate(() => document.querySelector('[data-rg=rtab][data-v=rec], [data-v=rec]')?.click()); await p.waitForTimeout(500); }
 check('Recettes : bouton « Ajouter ma recette » visible', await p.isVisible('#app [data-rg=nvr]'));
 if (process.argv[2]) await p.screenshot({ path: process.argv[2] + '/recettes.png' });
 await p.click('#app [data-rg=nvr]'); await p.waitForTimeout(500);
 check('un toucher ouvre le formulaire, avec l’import par lien', !!(await p.$('#rpnom')) && !!(await p.$('#rpm [data-rp=imp]')));
 await p.click('#rpm [data-rp=back]'); await p.waitForTimeout(400);
 await p.click('#app [data-rg=rtf][data-v=desserts]'); await p.waitForTimeout(500);
 check('filtre Desserts : des fiches sucrées', (await p.$$('#app .tf-gc')).length >= 30);
 if (process.argv[2]) await p.screenshot({ path: process.argv[2] + '/desserts.png' });
 await p.click('#app [data-rg=mnu][data-id=xmousse]'); await p.waitForTimeout(500);
 check('dessert « + Menu » : rangé dans la semaine, pas à la place d’un repas', Object.values(DOC.data.mxpx || {}).some(l => l.includes('xmousse')) && !JSON.stringify(DOC.data.mxmp || {}).includes('xmousse'), JSON.stringify([DOC.data.mxpx, DOC.data.mxmp]));
 await p.fill('#rtq', 'Cookies aux pépites'); await p.waitForTimeout(500); await p.click('#app [data-rp=rec][data-id=xcookies]'); await p.waitForTimeout(500);
 const t = await p.textContent('#rpm .tf-ing'); check('fiche dessert : quantités exactes', /18 g/.test(t) && /15 g/.test(t), t);
 await b.close(); srv.close(); console.log(`${ok} ok, ${ko} échec(s)`); process.exit(ko ? 1 : 0);
})();
