/* Test de bout en bout de Toque & Forme, dans la vraie app (index.html) avec un faux serveur :
   une semaine complète (choisir les plats → courses → plan de cuisson → journal), une séance de muscu,
   puis tout hors ligne (rechargement sans réseau, modifications gardées et envoyées au retour du réseau).
   Lancer : node tests/semaine.js   (Playwright + Chrome, comme tests/run.js ; openssl pour le certificat local) */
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

(async () => {
 await new Promise(r => srv.listen(0, '127.0.0.1', r));
 const URL0 = `https://localhost:${srv.address().port}/index.html`;
 const b = await pw.chromium.launch({ ...(chrome ? { executablePath: chrome } : {}), args: ['--ignore-certificate-errors'] });
 const ctx = await b.newContext({ ignoreHTTPSErrors: true, viewport: { width: 390, height: 844 }, hasTouch: true, serviceWorkers: 'allow', locale: 'fr-FR' });
 await ctx.route(/supabase\.co/, fakeSupa);
 await ctx.route(/openfoodfacts|jsdelivr/, r => r.abort());
 await ctx.routeWebSocket?.(/supabase\.co/, () => {});
 await ctx.addInitScript(() => { localStorage.setItem('tf_crsm', '1');
  if (localStorage.getItem('tf_sess')) return;
  localStorage.setItem('tf_sess', JSON.stringify({ at: 'x', rt: 'y', exp: Date.now() + 864e5, email: 'test@exemple.fr' }));
  localStorage.setItem('tf_foyer', 'f1'); localStorage.setItem('mx:me', 'a'); localStorage.setItem('tf_tuto.a', '1'); localStorage.setItem('lm_tab', 'jour');
 });
 const p = await ctx.newPage(), errs = [];
 await p.clock.setSystemTime(new Date('2026-12-15T12:30:00')); // un mardi midi : semaine en cours, repas prévu au journal
 p.on('pageerror', e => errs.push(e.message));
 const tab = async t => { if (await p.$(`nav [data-lm=tab][data-t=${t}]`)) await p.click(`nav [data-lm=tab][data-t=${t}]`); else await p.evaluate(t => MM.go(t), t); await p.waitForTimeout(250); };
 const txt = async () => (await p.textContent('#app')).replace(/\s+/g, ' ');
 const sheetOpen = () => p.$('.sheet.on, [role=dialog].on');

 console.log('Ouverture');
 await p.goto(URL0); await p.waitForSelector('nav [data-lm=tab]', { timeout: 15000 });
 check('l’app s’ouvre sur Aujourd’hui avec le profil', /Aujourd/.test(await p.textContent('header h1')), await p.textContent('header h1'));
 await p.waitForFunction(() => navigator.serviceWorker?.controller || navigator.serviceWorker?.ready.then(() => true), null, { timeout: 15000 }).catch(() => {});

 console.log('1. Choisir les plats de la semaine');
 await tab('repas');
 await p.click('[data-rp=pick]');
 await p.waitForSelector('#rpm [data-rp=tog]');
 const ids = await p.$$eval('#rpm [data-rp=tog]', l => l.slice(0, 3).map(x => x.dataset.id));
 for (const id of ids) await p.click(`#rpm [data-rp=tog][data-id="${id}"]`);
 await p.click('#rpm [data-rp=ok]'); await p.waitForTimeout(400);
 wk = Object.keys(DOC.data.mxmp || {})[0] || '';
 check('3 plats choisis et enregistrés sur le serveur', JSON.stringify(DOC.data.mxmp?.[wk]?.d) === JSON.stringify(ids), JSON.stringify(DOC.data.mxmp));
 check('Repas propose la liste de courses', /à acheter/.test(await txt()));

 console.log('2. Courses');
 await tab('courses');
 const items = await p.$$('#app [data-rp=chk]');
 check('la liste de courses contient les ingrédients des plats', items.length >= 5, items.length);
 const ks = await p.$$eval('#app [data-rp=chk]', l => l.slice(0, 3).map(x => x.dataset.k));
 for (const k of ks) { await p.click(`#app [data-rp=chk][data-k="${k}"]`); await p.waitForTimeout(150); }
 await p.waitForTimeout(300);
 check('articles cochés enregistrés', Object.keys(DOC.data.mxlc?.[wk] || {}).length >= 3, JSON.stringify(DOC.data.mxlc));
 check('plus de liens vers les sites de drive, seulement « Partager la liste »', !(await p.$('[data-rp=drive]')) && !/Faire mes courses en drive/.test(await txt()) && !!(await p.$('#app [data-rp=share]')));
 // un autre téléphone du foyer ajoute un article (le direct est coupé dans ce test : relecture de secours)
 DOC.data.mxl = { ...(DOC.data.mxl || {}), zz1: { n: 'Papier cuisson', q: '' } }; DOC.rev++;
 const tA = Date.now(); await p.waitForFunction(() => /Papier cuisson/.test(document.querySelector('#app')?.textContent || ''), null, { timeout: 15000 }).catch(() => {});
 const dA = Date.now() - tA; check('article ajouté par un autre membre du foyer : visible en moins de 12 s même sans le direct', /Papier cuisson/.test(await txt()) && dA < 12000, dA + ' ms');
 delete DOC.data.mxl.zz1; DOC.rev++;

 console.log('3. Cuisiner avec le plan de cuisson');
 await tab('repas');
 const et = await p.$('.tf-next[data-rp=etape][data-v="2"]'); if (await et?.isVisible()) await et.click(); await p.waitForTimeout(300);
 const plan = await p.$('[data-rp=cookplan]');
 check('bouton « Plan de cuisson » présent', !!plan);
 if (plan) {
  await plan.click(); await p.waitForSelector('#uxk', { state: 'visible', timeout: 5000 }).catch(() => {});
  const nb = await p.$$eval('#uxk [data-ux]', l => l.map(x => x.dataset.ux));
  check('le plan de cuisson s’ouvre', nb.length > 0, JSON.stringify(nb));
  await p.click('#uxk [data-ux=kgo]');
  for (let i = 0; i < 40 && !(await p.$('#uxk [data-ux=kdone]')); i++) { const n = await p.$('#uxk [data-ux=knext]'); if (!n) break; await n.click(); await p.waitForTimeout(80); }
  const fini = await p.$('#uxk [data-ux=kdone]');
  check('dernière étape : « J’ai cuisiné, c’est fini »', !!fini, JSON.stringify(await p.$$eval('#uxk [data-ux]', l => l.map(x => x.dataset.ux))));
  if (fini) { await fini.click(); await p.waitForTimeout(400); }
  check('les 3 plats sont marqués cuisinés', (DOC.data.mxmp?.[wk]?.k || []).length === 3, JSON.stringify(DOC.data.mxmp?.[wk]?.k));
 }

 console.log('4. Journal');
 await tab('jour');
 const noms = await p.evaluate(ids => ids.map(id => RP.byId(id)?.nom), ids);
 const c0 = await p.$$eval('.mx-jm-l [data-mx=mpj]', l => l.map(x => x.textContent.replace(/\s+/g, ' ')));
 check('plats au choix : rien de noté d’office, « Quel plat préparé aujourd’hui ? » avec les 3 plats et ce qui reste', c0.length === 3 && !(await p.$('.mx-jm-l .mx-e')) && c0.every(t => /reste [12] ·/.test(t)), JSON.stringify(c0));
 await p.click('.mx-jm-l [data-mx=mpj] >> nth=1'); await p.waitForTimeout(250);
 const e1 = await p.$eval('.mx-jm-l .mx-e', x => x.textContent.replace(/\s+/g, ' '));
 check('un geste : le 2e plat est noté au déjeuner, 1 portion', e1.includes(noms[1]) && /1 portion/.test(e1), e1);
 await p.click('.mx-jm-l [data-mx=mpopen]'); await p.waitForTimeout(250);
 const c1 = await p.$$eval('.mx-jm-l [data-mx=mpj]', l => l.map(x => x.textContent.replace(/\s+/g, ' ')));
 check('« Changer de plat préparé » propose les 2 autres plats', c1.length === 2 && !c1.some(t => t.includes(noms[1])), JSON.stringify(c1));
 await p.click('.mx-jm-l [data-mx=mpj] >> nth=0'); await p.waitForTimeout(250);
 const e2 = await p.$$eval('.mx-jm-l .mx-e', l => l.map(x => x.textContent));
 check('changer remplace le plat (une seule entrée)', e2.length === 1 && e2[0].includes(noms[0]), JSON.stringify(e2));
 await p.click('.mx-jm-l [data-mx=mpopen]'); await p.waitForTimeout(250);
 const c2 = await p.$$eval('.mx-jm-l [data-mx=mpj]', l => l.map(x => x.textContent.replace(/\s+/g, ' ')));
 const n2 = await p.evaluate(ids => { const L = RP.platsJour('a', 'l', '2026-12-15').L; return L.map(x => x.n); }, ids);
 check('les portions restantes comptent ce qui est mangé', c2.some(t => t.includes(noms[1]) && t.includes('reste ' + n2[1])), JSON.stringify(c2) + ' ' + n2);
 await p.reload(); await p.waitForSelector('.mx-jm-l', { timeout: 15000 });
 const jm = await p.$$eval('.mx-jn .mx-jm', l => l.map(x => x.querySelector('.mx-jtt b').textContent + (x.classList.contains('now') ? '*' : '')));
 check('journal : un bloc séparé par repas, celui de l’heure mis en avant', jm.join('|') === 'Petit-déjeuner|Déjeuner*|Dîner|Collations|Extra', jm.join('|'));
 await p.click('.mx-jm-d [data-mx=add]'); await p.waitForTimeout(200);
 const a1 = await p.$eval('#mxs .mx-mch button.on', x => x.textContent);
 await p.click('#mxs .mx-mch [data-m=s]'); await p.waitForTimeout(150);
 const a2 = await p.$eval('#mxs .mx-mch button.on', x => x.textContent);
 check('ajouter : on choisit le repas (part du repas touché)', a1 === 'Dîner' && a2 === 'Collations', a1 + ' → ' + a2);
 await p.click('#mxs [data-mx=close]'); await p.waitForTimeout(200);
 await p.click('[data-mx=jfold][data-m=l]'); await p.waitForTimeout(250);
 const f1 = await p.$eval('.mx-jm-l', x => x.classList.contains('fold') && !x.querySelector('.mx-e'));
 await p.reload(); await p.waitForSelector('.mx-jm-l', { timeout: 15000 });
 const f2 = await p.$eval('.mx-jm-l', x => x.classList.contains('fold'));
 await p.click('[data-mx=jfold][data-m=l]'); await p.waitForTimeout(250);
 const f3 = await p.$eval('.mx-jm-l', x => !x.classList.contains('fold') && !!x.querySelector('.mx-e'));
 check('journal : toucher « Déjeuner » le replie, gardé après réouverture, se redéplie', f1 && f2 && f3, [f1, f2, f3].join());
 const k0 = await p.$eval('.mx-jm-l .mx-e', x => +x.lastElementChild.textContent.replace(/\D/g, ''));
 await p.click('.mx-jm-l .mx-e'); await p.waitForSelector('#mxpc');
 const pc0 = await p.inputValue('#mxpc'); await p.fill('#mxpc', '1,5'); await p.click('#mxs [data-mx=save]'); await p.waitForTimeout(300);
 const k1 = await p.$eval('.mx-jm-l .mx-e', x => +x.lastElementChild.textContent.replace(/\D/g, '')), sub = await p.$eval('.mx-jm-l .mx-e small', x => x.textContent);
 check('plat préparé ajouté tout seul : quantité modifiable (1,5 portion)', pc0 === '1' && Math.abs(k1 - k0 * 1.5) <= 2 && /1,5 portions/.test(sub), `${pc0} ${k0}→${k1} ${sub}`);

 console.log('4 quater. Desserts et Five Guys');
 { await tab('jour'); await p.click('[data-mx=add]:visible >> nth=0'); await p.waitForSelector('#mxs [data-mx=qmeal][data-m=x]'); await p.click('#mxs [data-mx=qmeal][data-m=x]');
  await p.click('#mxl [data-mx=cat][data-v=dss]'); await p.waitForSelector('#mxs .mx-cats'); const d = await p.textContent('#mxl'); check('desserts : glaces, pâtisseries, sucreries', /Glaces/.test(d) && /Éclair/.test(d) && /Bonbons/.test(d), d.slice(0, 200));
  await p.fill('#mxq', 'five guys cheeseburger'); await p.waitForTimeout(300); await p.click('#mxl [data-mx=pick] >> nth=0'); await p.waitForSelector('#mxpc'); const v = (await p.textContent('#mxpv')).replace(/\s+/g, ' '); check('Five Guys cheeseburger : 768 kcal', /^768 kcal/.test(v), v);
  await p.click('#mxs [data-mx=close]'); }
 console.log('4 ter. Idées au petit-déjeuner et à la collation');
 { await tab('jour'); await p.click('[data-mx=add]:visible >> nth=0'); await p.waitForSelector('#mxs [data-mx=qmeal][data-m=s]'); await p.click('#mxs [data-mx=qmeal][data-m=s]'); await p.waitForSelector('#mxl .mx-idees');
  const n = (await p.$$('#mxl [data-mx=useidee]')).length, nom = await p.textContent('#mxl [data-mx=useidee] b');
  check('collation : des idées proposées en tête', n === 4, n);
  if (process.env.SHOTS) await p.screenshot({ path: process.env.SHOTS + '/idees.png' });
  await p.click('#mxl [data-mx=igout][data-v=sale]'); await p.waitForTimeout(150);
  const s = await p.textContent('#mxl [data-mx=useidee] b'); check('collation : le choix Salé change les idées', s !== nom, `${nom} / ${s}`);
  await p.click('#mxl [data-mx=useidee]'); await p.waitForTimeout(400);
  check('collation : un geste la note dans le journal', (await p.textContent('#app')).includes(s), s); }
 console.log('4 bis. Extra : apéro, soirée, fast food');
 { await tab('jour');
  check('Extra vide : raccourcis bière, vin, whisky-coca, fast food', /Une bière/.test(await p.textContent('.mx-jm-x')) && /Fast food/.test(await p.textContent('.mx-jm-x')));
  await p.click('[data-mx=add]:visible >> nth=0'); await p.waitForSelector('#mxs [data-mx=qmeal][data-m=x]'); await p.click('#mxs [data-mx=qmeal][data-m=x]'); await p.waitForSelector('#mxs .mx-x3');
  check('Extra : quatre grands choix et les plus courants, sans longue liste', (await p.$$('#mxl .mx-x3 button')).length === 4 && (await p.$$('#mxl .mx-fr')).length <= 10, [(await p.$$('#mxl .mx-x3 button')).length, (await p.$$('#mxl .mx-fr')).length].join('/'));
  if (process.env.SHOTS) await p.screenshot({ path: process.env.SHOTS + '/extra.png' });
  await p.click('#mxl [data-mx=cat][data-v=alc]'); await p.waitForSelector('#mxs .mx-cats');
  const cats = await p.$$eval('#mxl .mx-h4', l => l.map(x => x.textContent).join('|'));
  check('ajouter un extra : boissons rangées (bières, vins, cocktails, alcools forts)', cats === 'Bières et cidres|Vins et champagne|Cocktails|Alcools forts|Sodas et jus', cats);
  await p.click('#mxl [data-mx=pick]:has-text("Bière blonde (5 %)")'); await p.waitForSelector('#mxs .mx-sv');
  await p.click('#mxs [data-mx=dsv]:has-text("Pinte")'); await p.click('#mxs [data-mx=pcs][data-v="2"]'); await p.waitForTimeout(100);
  const pv = (await p.textContent('#mxpv')).replace(/\s+/g, ' '), on = await p.$eval('#mxs .mx-mch button.on, #mxs .mx-mseg button.on', x => x.textContent);
  check('2 pintes de blonde : 420 kcal, 39 g d’alcool, ≈ 4 verres standard, rangé en Extra', /^420 kcal/.test(pv) && /Alcool 39 g/.test(pv) && /4 verres standard/.test(pv) && on === 'Extra', pv + ' / ' + on);
  await p.click('#mxs [data-mx=save]'); await p.waitForTimeout(300);
  const xe = (await p.textContent('.mx-jm-x')).replace(/\s+/g, ' ');
  check('journal Extra : « 2 pintes · 1 l », alcool affiché, kcal comptées', /2 pintes · 1 l/.test(xe) && /Alcool 39 g/.test(xe) && /420/.test(xe), xe);
  await p.click('.mx-jm-x [data-mx=add]'); await p.waitForSelector('#mxq'); await p.fill('#mxq', 'big mac'); await p.waitForTimeout(300);
  await p.click('#mxl [data-mx=pick]'); await p.waitForSelector('#mxpc');
  const bm = (await p.textContent('#mxpv')).replace(/\s+/g, ' '), fine = await p.textContent('#mxs .mx-fine');
  check('recherche « big mac » : 530 kcal, valeurs officielles McDonald’s', /^530 kcal/.test(bm) && /McDonald's France/.test(fine), bm + ' / ' + fine);
  await p.click('#mxs [data-mx=save]'); await p.waitForTimeout(300);
  await p.click('.mx-jm-x [data-mx=add]'); await p.waitForSelector('#mxq'); await p.fill('#mxq', 'nuggets'); await p.waitForTimeout(300);
  await p.click('#mxl [data-mx=pick]:has-text("Chicken McNuggets")'); await p.waitForSelector('#mxpc');
  const ng = await p.inputValue('#mxpc'), nk = (await p.textContent('#mxpv')).replace(/\s+/g, ' ');
  check('nuggets : 6 par défaut (261 kcal)', ng === '6' && /^261 kcal/.test(nk), ng + ' ' + nk);
  await p.click('#mxs [data-mx=close]'); await p.waitForTimeout(200);
  await p.click('[data-mx=add]:visible >> nth=0'); await p.waitForSelector('#mxs [data-mx=qmeal][data-m=x]'); await p.click('#mxs [data-mx=qmeal][data-m=x]'); await p.waitForSelector('#mxs .mx-x3'); await p.click('#mxs [data-mx=cat][data-v=apero]'); await p.waitForTimeout(200);
  const ap = await p.textContent('#mxl'); await p.fill('#mxq', 'brets'); await p.waitForTimeout(300); await p.click('#mxl [data-mx=pick]'); await p.waitForSelector('#mxs [data-mx=save]');
  const apk = (await p.textContent('#mxpv')).replace(/\s+/g, ' ');
  check('Chips et apéro : Bret’s, Lay’s, Pringles… une poignée de Bret’s = 162 kcal', /Lay's/.test(ap) && /Pringles/.test(ap) && /^162 kcal/.test(apk), apk);
  await p.click('#mxs [data-mx=close]'); await p.waitForTimeout(200);
  await p.waitForTimeout(1600);
  const sent = JSON.stringify(DOC.data.mxj || {});
  check('l’alcool part avec le journal partagé (autres appareils)', /"al":3\.9/.test(sent), sent.slice(0, 200));
 }

 console.log('4 quinquies. Cocher plusieurs aliments, poids visé');
 { await tab('jour'); await p.click('.mx-jm-b [data-mx=add]'); await p.waitForSelector('#mxq');
  const n0 = await p.$$eval('.mx-jm-b .mx-e', l => l.length);
  await p.fill('#mxq', 'skyr'); await p.waitForTimeout(300); await p.click('#mxl [data-mx=plus] >> nth=0');
  await p.fill('#mxq', 'banane'); await p.waitForTimeout(300); await p.click('#mxl [data-mx=plus] >> nth=0'); await p.waitForTimeout(150);
  const bar = (await p.textContent('#mxmulti')).replace(/\s+/g, ' ');
  check('deux aliments cochés d’affilée, la liste reste ouverte', /2 ajoutés/.test(bar) && !!(await p.$('#mxm.on #mxq')), bar);
  if (process.env.SHOTS) await p.screenshot({ path: process.env.SHOTS + '/multi.png' });
  await p.click('#mxl [data-mx=plus].on >> nth=0'); await p.waitForTimeout(150);
  check('toucher la coche retire l’aliment', /1 ajouté ·/.test(await p.textContent('#mxmulti')));
  await p.click('#mxl [data-mx=pick] >> nth=0'); await p.waitForSelector('#mxs [data-mx=save]'); await p.click('#mxs [data-mx=save]'); await p.waitForTimeout(200);
  check('après la quantité, retour à la liste', !!(await p.$('#mxm.on #mxq')) && /2 ajoutés/.test(await p.textContent('#mxmulti')));
  await p.click('#mxmulti [data-mx=close]'); await p.waitForTimeout(250);
  check('« Terminé » : tout est dans le journal', (await p.$$eval('.mx-jm-b .mx-e', l => l.length)) === n0 + 2);
  await p.evaluate(() => { document.querySelectorAll('#toast').forEach(x => x.classList.remove('on')); window.MM.go('prog'); }); await p.waitForSelector('#mxcib');
  await p.fill('#mxcib', '74'); await p.click('[data-mx=cible]'); await p.waitForTimeout(250);
  const c = (await p.textContent('.mx-cible')).replace(/\s+/g, ' ');
  check('poids visé noté, sans date tant qu’il manque des pesées', /74,0 kg/.test(c) && /4 pesées/.test(c), c);
  if (process.env.SHOTS) await p.screenshot({ path: process.env.SHOTS + '/prog.png', fullPage: true }); }

 console.log('5. Séance de muscu libre');
 await tab('muscu');
 if (await p.$('.mu-back button')) await p.click('.mu-back button'); if (await p.$('[data-mu=mv][data-v=libre]')) await p.click('[data-mu=mv][data-v=libre]');
 await p.click('[data-mu=lpick]'); await p.waitForSelector('[data-lq]');
 await p.fill('[data-lq]', 'squat'); await p.waitForTimeout(150);
 await p.click('#mulpl [data-mu=ladd]'); await p.waitForTimeout(200);
 await p.fill('[data-li=kg][data-k="0"]', '60'); await p.fill('[data-li=r][data-k="0"]', '8').catch(() => {});
 await p.click('[data-mu=lok][data-k="0"]'); await p.waitForTimeout(150);
 await p.click('[data-mu=lok][data-k="0"]'); await p.waitForTimeout(150);
 await p.click('[data-mu=lend]'); await p.click('[data-mu=lsave]'); await p.waitForTimeout(500); if (await p.$('#etr.on [data-et=close]')) { await p.click('#etr [data-et=close] >> nth=0'); await p.waitForTimeout(300); }
 const ml = Object.values(DOC.data.mxml?.a || {});
 check('séance libre enregistrée sur le serveur (2 séries à 60 kg)', ml.length === 1 && ml[0].sets === 2 && ml[0].kg === 60, JSON.stringify(ml));

 console.log('5b. Courses : plusieurs articles d’un coup + dictée');
 await tab('courses');
 await p.fill('#rpadd', 'café, plastique,chips'); await p.click('[data-rp=add]'); await p.waitForTimeout(400);
 const artn = () => Object.values(DOC.data.mxl || {}).map(x => x.n);
 check('« café, plastique,chips » donne 3 articles', ['Café', 'Plastique', 'Chips'].every(n => artn().includes(n)), JSON.stringify(artn()));
 await p.fill('#rpadd', 'sopalin et café'); await p.press('#rpadd', 'Enter'); await p.waitForTimeout(400);
 check('« et » sépare aussi, et un article déjà sur la liste n’est pas doublé', artn().includes('Sopalin') && artn().filter(n => n === 'Café').length === 1 && /Déjà sur la liste : café/i.test(await p.textContent('#toast')), JSON.stringify(artn()) + ' / ' + await p.textContent('#toast'));
 await p.evaluate(() => { window.SpeechRecognition = window.webkitSpeechRecognition = class { start() { setTimeout(() => { const r = [Object.assign([{ transcript: 'du beurre, 6 œufs et du lait' }], { isFinal: true })]; this.onresult?.({ results: r }); this.onend?.(); }, 200); } stop() { this.onend?.(); } }; });
 await p.click('[data-rp=mic]'); await p.waitForTimeout(80);
 check('micro : « J’écoute… » pendant la dictée', /J’écoute/.test(await p.textContent('#tfdict')) && await p.$eval('[data-rp=mic]', b => b.classList.contains('on')));
 await p.waitForTimeout(600);
 check('dictée « du beurre, 6 œufs et du lait » → 3 articles (6 œufs)', artn().includes('Beurre') && artn().includes('Lait') && Object.values(DOC.data.mxl).some(x => x.n === 'Œufs' && x.q === '6'), JSON.stringify(DOC.data.mxl));
 await p.click('#tfdict button'); await p.waitForTimeout(200);
 check('« Terminer » coupe la dictée', !(await p.$('#tfdict')) && !(await p.$eval('[data-rp=mic]', b => b.classList.contains('on'))));
 // plusieurs écoutes de suite : « dinde … cinq … steaks hachés … poivrons »
 await p.evaluate(() => { const dits = ['dinde', 'cinq', 'steaks hachés', 'poivrons']; window.SpeechRecognition = window.webkitSpeechRecognition = class { start() { const t = dits.shift(); if (!t) return; setTimeout(() => { this.onresult?.({ results: [Object.assign([{ transcript: t }], { isFinal: true })] }); this.onend?.(); }, 100); } stop() { this.onend?.(); } abort() {} }; });
 await p.click('[data-rp=mic]'); await p.waitForTimeout(2200);
 check('dictée continue : chaque article est ajouté, le micro reste ouvert', ['Dinde', 'Poivrons'].every(n => artn().includes(n)) && !!(await p.$('#tfdict')), JSON.stringify(artn()));
 check('« cinq … steaks hachés » → 5 steaks hachés', Object.values(DOC.data.mxl).some(x => x.n === 'Steaks hachés' && x.q === '5'), JSON.stringify(DOC.data.mxl));
 await p.click('#tfdict button'); await p.waitForTimeout(200);
 await p.evaluate(() => { window.SpeechRecognition = window.webkitSpeechRecognition = class { start() { setTimeout(() => { this.onerror?.({ error: 'service-not-allowed' }); this.onend?.(); }, 50); } stop() {} }; });
 await p.click('[data-rp=mic]'); await p.waitForTimeout(300);
 check('dictée bloquée (app écran d’accueil) : on propose le micro du clavier', /micro du clavier/.test(await p.textContent('#rpaddtip')) && await p.evaluate(() => document.activeElement?.id === 'rpadd'));
 await p.evaluate(() => { delete window.webkitSpeechRecognition; delete window.SpeechRecognition; });
 // renommer un article par appui long
 await p.fill('#rpadd', 'brioche'); await p.click('[data-rp=add]'); await p.waitForTimeout(400);
 const ligne = p.locator('.tf-list li', { hasText: 'Brioche' }).locator('label');
 await ligne.scrollIntoViewIfNeeded(); await ligne.click({ delay: 700 }); await p.waitForTimeout(300);
 check('appui long : la fiche s’ouvre sans cocher l’article', !!(await p.$('#rpdn')) && !(await p.$eval('#app', a => [...a.querySelectorAll('li.ok')].some(l => /Brioche/.test(l.textContent)))));
 await p.fill('#rpdn', 'poulet cheddar bacon'); await p.click('[data-rp=detok]'); await p.waitForTimeout(400);
 check('article renommé, en un seul article', artn().includes('Poulet cheddar bacon') && !artn().includes('Brioche'), JSON.stringify(artn()));
 await p.screenshot({ path: process.env.SHOT || path.join(os.tmpdir(), 'courses-dictee.png') });
 if (process.env.BARRE) { await p.evaluate(() => { window.SpeechRecognition = window.webkitSpeechRecognition = class { start() { if (window.DIT) return; window.DIT = 1; setTimeout(() => { this.onresult?.({ results: [Object.assign([{ transcript: 'cinq steaks hachés' }], { isFinal: true })] }); this.onend?.(); }, 100); } stop() {} abort() {} }; }); await p.click('[data-rp=mic]'); await p.waitForTimeout(800); await p.screenshot({ path: process.env.BARRE }); await p.click('#tfdict button'); await p.waitForTimeout(1800); await p.evaluate(() => { delete window.webkitSpeechRecognition; delete window.SpeechRecognition; }); }

 // renommer un produit du placard (appui long, puis en touchant le nom)
 await p.click('[data-rp=cv][data-v=placard]'); await p.waitForTimeout(300);
 await p.fill('#rpst', 'gel douche'); await p.click('[data-rp=addst]'); await p.waitForTimeout(400);
 await p.evaluate(() => document.querySelectorAll('[data-zo]').forEach(d => d.open = true));
 const nomSt = p.locator('[data-rp=stnom]', { hasText: 'Gel douche' });
 await nomSt.scrollIntoViewIfNeeded(); await p.waitForTimeout(300); await nomSt.click({ delay: 700 }); await p.waitForTimeout(300);
 check('placard : appui long sur un produit → renommer', !!(await p.$('#rpsn')));
 await p.fill('#rpsn', 'gel douche bébé'); await p.click('[data-rp=stok]'); await p.waitForTimeout(400);
 const stn = () => Object.values(DOC.data.mxst || {}).map(x => x.n);
 check('placard : produit renommé, sans doublon', stn().includes('Gel douche bébé') && !stn().includes('Gel douche'), JSON.stringify(stn()));
 await p.click('[data-rp=cv][data-v=liste]'); await p.waitForTimeout(200);
 await tab('repas');
 const plat = p.locator('.tf-gc .tf-gb').first();
 if (await plat.count()) { await plat.scrollIntoViewIfNeeded(); await p.waitForTimeout(400); await plat.click({ delay: 700 }); await p.waitForTimeout(300);
  check('appui long sur un plat de la semaine : le menu s’ouvre', !!(await p.$('#rplp'))); await p.evaluate(() => document.getElementById('rplp')?.remove()); } else console.log('  (pas de plat affiché : appui long sur un plat non vérifié)');

 console.log('6. Hors ligne');
 const avant = patches;
 OFF = true; await ctx.setOffline(true);
 await p.reload(); await p.waitForSelector('nav [data-lm=tab]', { timeout: 15000 }).catch(() => {});
 check('sans réseau, l’app se rouvre (copie du téléphone)', !!(await p.$('nav [data-lm=tab]')), (await txt()).slice(0, 120));
 check('pastille « Hors ligne » visible', await p.$eval('.tf-offp', e => getComputedStyle(e).display !== 'none').catch(() => false));
 await tab('courses');
 const n0 = Object.keys(DOC.data.mxl || {}).length;
 await p.fill('#rpadd', 'Bananes'); await p.click('[data-rp=add]'); await p.waitForTimeout(300);
 check('hors ligne : l’article ajouté s’affiche tout de suite', /Bananes/.test(await txt()));
 const q = await p.evaluate(() => Object.keys(localStorage).filter(k => k.startsWith('tf_q:')).map(k => JSON.parse(localStorage.getItem(k)).length));
 check('hors ligne : l’ajout attend dans la file', q[0] >= 1 && patches === avant, JSON.stringify(q));
 await p.reload(); await p.waitForSelector('nav [data-lm=tab]', { timeout: 15000 }).catch(() => {});
 check('hors ligne : rien n’est perdu en rechargeant', /Bananes/.test(await txt()) && await p.evaluate(() => Object.keys(localStorage).some(k => k.startsWith('tf_q:'))));
 for (const t of ['jour', 'repas', 'muscu', 'courses']) { await tab(t); }
 check('hors ligne : tous les onglets s’ouvrent', /Courses/.test(await p.textContent('header h1')));
 await tab('muscu'); if (await p.$('.mu-back button')) await p.click('.mu-back button'); if (await p.$('[data-mu=mv][data-v=libre]')) await p.click('[data-mu=mv][data-v=libre]');
 await p.click('[data-mu=lpick]'); await p.waitForSelector('[data-lq]'); await p.fill('[data-lq]', 'pompes'); await p.waitForTimeout(150);
 await p.click('#mulpl [data-mu=ladd]'); await p.waitForTimeout(200);
 await p.click('[data-mu=lok][data-k="0"]'); await p.waitForTimeout(150); await p.click('[data-mu=lend]'); await p.click('[data-mu=lsave]'); await p.waitForTimeout(300); if (await p.$('#etr.on [data-et=close]')) { await p.click('#etr [data-et=close] >> nth=0'); await p.waitForTimeout(300); }
 check('hors ligne : une séance de muscu s’enregistre quand même', /Séance enregistrée|record/i.test(await p.textContent('#toast')), await p.textContent('#toast'));
 OFF = false; await ctx.setOffline(false); await p.evaluate(() => dispatchEvent(new Event('online')));
 await p.waitForTimeout(1500);
 check('réseau revenu : la modification part sur le serveur', Object.values(DOC.data.mxl || {}).some(x => x.n === 'Bananes') && Object.keys(DOC.data.mxl).length === n0 + 1, JSON.stringify(DOC.data.mxl));
 check('réseau revenu : la séance hors ligne est arrivée', Object.values(DOC.data.mxml?.a || {}).length === 2, Object.values(DOC.data.mxml?.a || {}).length);
 check('réseau revenu : la file est vide', await p.evaluate(() => !Object.keys(localStorage).some(k => k.startsWith('tf_q:'))));
 check('réseau revenu : la pastille disparaît', await p.$eval('.tf-offp', e => getComputedStyle(e).display === 'none').catch(() => true));
 console.log('7. Réseau très lent (une barre au supermarché)');
 let lent = true; await ctx.route(/supabase\.co/, async r => { if (lent) await new Promise(x => setTimeout(x, 20000)); return r.fallback(); });
 const t0 = Date.now(); await p.reload(); await p.waitForSelector('nav [data-lm=tab]', { timeout: 15000 }).catch(() => {});
 const dt = Date.now() - t0; lent = false;
 check('serveur qui ne répond pas : l’app s’ouvre quand même en moins de 10 s', !!(await p.$('nav [data-lm=tab]')) && dt < 10000, dt + ' ms');
 check('aucune erreur JavaScript', errs.length === 0, errs.join(' | '));

 await b.close(); srv.close(); fs.rmSync(tmp, { recursive: true, force: true });
 console.log(`\n${ok} réussis, ${ko} en échec`); process.exit(ko ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
