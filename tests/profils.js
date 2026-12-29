/* Nouveaux profils : objectif « Prendre du poids » + « J’ai peu d’appétit » (ajouts dans les plats, collation à boire)
   et profil enfant (part selon l’âge, sans chiffres, goûts, filtre « Les enfants aiment »).
   Lancer : node tests/profils.js   (Playwright + Chrome, comme tests/journee.js) */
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
let AVIS = null;
async function fakeSupa(route) {
 if (OFF) return route.abort('internetdisconnected');
 const u = new URL(route.request().url()), f = u.pathname.split('/').pop(), b = route.request().postDataJSON?.() || {};
 const json = (v, s = 200) => route.fulfill({ status: s, contentType: 'application/json', body: JSON.stringify(v) });
 if (u.pathname.includes('/auth/v1/')) return json({ access_token: 'x', refresh_token: 'y', expires_in: 3600, user: { email: 'test@exemple.fr' }, external: {} });
 if (f === 'tf_my_foyers') return json([{ foyer_id: 'f1', nom: 'Test' }]);
 if (f === 'tf_get') return json({ data: DOC.data, rev: DOC.rev });
 if (f === 'tf_patch') { (b.p_ops || []).forEach(o => o.d ? delPath(DOC.data, o.p) : setPath(DOC.data, o.p, o.v)); DOC.rev++; patches++; return json(DOC.rev); }
 if (f === 'recette') return json({ erreur: 'site' }, 400);
 if (f === 'tf_avis_publier') { AVIS = { id: 'v1', nom: b.p_nom, etoiles: b.p_etoiles, diff: b.p_diff, texte: b.p_texte, utiles: 0, moi: true }; return json(null); }
 if (f === 'tf_avis_supprimer') { AVIS = null; return json(null); }
 if (f === 'tf_avis_liste') { const L = AVIS ? [AVIS] : []; return json({ n: L.length, moy: AVIS?.etoiles ?? null, diff: AVIS?.diff ?? null, mine: AVIS, avis: L }); }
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
 const famille = d => { d.mxorg = { m: 'prep' }; d.mxmp = { [LUNDI]: { d: ['bolo', 'chili'], c: 'midi', l: 'auto', who: ['a'] } }; };

 console.log('Objectifs : Prendre du poids, rythme et petit appétit');
 { const { p, ctx, errs } = await open('2026-12-15T10:00:00');
  await p.evaluate(() => MM.go('obj')); await p.waitForTimeout(600);
  await p.click('[data-ob=sport]>summary'); await p.click('[data-mx=wday][data-d="1"]'); await p.waitForTimeout(400); check('jour de sport touché : la ligne reste ouverte', await p.$eval('[data-ob=sport]', d => d.open) && /Lun/.test(await p.textContent('[data-ov=sport]'))); await p.click('[data-ob=sport]>summary'); await p.waitForTimeout(200);
  const opts = await p.$$eval('select[data-g=goal] option', o => o.map(x => x.textContent));
  check('5 objectifs, « Prendre du muscle » et « Prendre du poids » séparés', opts.length === 5 && opts.includes('Prendre du muscle') && opts.includes('Prendre du poids'), opts.join(' / '));
  check('rythme caché tant que l’objectif n’est pas « Prendre du poids »', await p.$eval('#mxgr', e => e.hidden));
  check('Objectifs : tout est replié, chaque ligne montre sa valeur', (await p.$$('.tf-ob[open]')).length === 0 && /Homme · 32 ans/.test(await p.textContent('[data-ov=toi]')) && /Garder mon poids/.test(await p.textContent('[data-ov=but]')), await p.$$eval('[data-ov]', L => L.map(x => x.textContent).join(' | ')));
  await p.click('[data-ob=but]>summary'); await p.waitForTimeout(200);
  await p.selectOption('select[data-g=goal]', 'gain'); await p.waitForTimeout(300);
  check('rythme visible avec « Prendre du poids »', !(await p.$eval('#mxgr', e => e.hidden)));
  const kc = async () => +((await p.textContent('#mxres .mx-big')).replace(/\D/g, ''));
  const doux = await kc(); await p.click('[data-mx=gr][data-v=normal]'); await p.waitForTimeout(200); const normal = await kc();
  check('rythme normal : plus de calories que doucement (+15 % contre +10 %)', normal > doux && normal - doux >= 100, `${doux} → ${normal}`);
  await p.check('[data-mx-app]'); check('la valeur de la ligne suit le choix', /Prendre du poids · \+500 g/.test(await p.textContent('[data-ov=but]')), await p.textContent('[data-ov=but]')); await p.$eval('#mxgr', e => e.scrollIntoView({ block: 'center' })); await shot(p, '1-objectifs'); await p.click('[data-mx=apply]'); await p.waitForTimeout(500);
  const a = DOC.data.mxp.a;
  check('enregistré : but gain, rythme normal, petit appétit', a.goal === 'gain' && a.gr === 'normal' && a.app === 1, JSON.stringify({ g: a.goal, r: a.gr, app: a.app }));
  check('protéines 1,6 g/kg en auto', Math.abs(a.targets.p - 128) <= 1, a.targets.p);
  check('aucune erreur JavaScript', !errs.length, errs.join(' | ')); await ctx.close(); }

 console.log('Ta journée : collation à boire si petit appétit');
 { const { p, ctx, errs } = await open('2026-12-15T16:30:00', d => { Object.assign(d.mxp.a, { goal: 'gain', app: 1 }); d.mxj = { a: { '2026-12-15': { e: [E('t1', 'b', 400, 20), E('t2', 'l', 700, 40)], w: 1, u: 1 } } }; });
  const t = ((await p.textContent('.tf-boire').catch(() => '')) || '').replace(/\s+/g, ' ');
  check('16 h 30, 1 500 kcal manquantes : idée à boire', /Petit appétit/.test(t) && /plus facile à boire/.test(t), t.slice(0, 220)); await shot(p, '3-boisson', '.tf-boire');
  await p.click('.tf-boire [data-ux=jboire]'); await p.waitForTimeout(2500);
  const e = DOC.data.mxj?.a?.['2026-12-15']?.e || [];
  check('aussi sous le bouton principal d’Aujourd’hui', !!(await p.$('#app .tf-boire [data-ux=jboire]')));
  check('« Noter » ajoute la boisson en collation', e.some(x => x[1] === 's' && /Smoothie|Lait chocolaté/.test(x[2])), JSON.stringify(e.map(x => x[2])));
  check('aucune erreur JavaScript', !errs.length, errs.join(' | ')); await ctx.close(); }
 { const { p, ctx } = await open('2026-12-15T16:30:00', d => { Object.assign(d.mxp.a, { goal: 'gain' }); d.mxj = { a: { '2026-12-15': { e: [E('t1', 'b', 400, 20), E('t2', 'l', 700, 40)], w: 1, u: 1 } } }; });
  check('sans petit appétit : pas de boisson proposée', !(await p.$('[data-ux=jboire]'))); await ctx.close(); }

 console.log('Fiche d’un plat : ajouts pour plus d’énergie');
 { const { p, ctx, errs } = await open('2026-12-15T10:00:00', d => { Object.assign(d.mxp.a, { goal: 'gain', app: 1 }); famille(d); }, 'repas');
  const l0 = await p.evaluate(() => RP.liste().items.find(x => /Huile d.olive/.test(x.n))?.g || 0);
  await p.click('#app [data-rp=rec][data-id=bolo]'); await p.waitForTimeout(700);
  check('bloc « Plus d’énergie, même assiette » dans la fiche', !!(await p.$('#rpm .tf-boost')));
  await p.click('#rpm [data-rp=boost][data-k=huile]'); await p.waitForTimeout(300); await p.click('#rpm [data-rp=boost][data-k=fromage]'); await p.waitForTimeout(300); await p.$eval('#rpm .tf-boost', e => e.scrollIntoView({ block: 'center' })); await shot(p, '2-ajouts');
  check('ajouts enregistrés pour la semaine', JSON.stringify(DOC.data.mxbo?.[LUNDI]?.a?.bolo) === '["huile","fromage"]', JSON.stringify(DOC.data.mxbo));
  check('total de la part mis à jour', /avec les ajouts \(\+166\)/.test(await p.textContent('#rpm .tf-boost')), (await p.textContent('#rpm .tf-boost')).replace(/\s+/g, ' '));
  const l1 = await p.evaluate(() => RP.liste().items.find(x => /Huile d.olive/.test(x.n))?.g || 0), n = await p.evaluate(() => RP.parPersonne('bolo').n);
  check('huile ajoutée à la liste, 10 g par repas', Math.round(l1 - l0) === 10 * n, `${l0} → ${l1}, ${n} repas`);
  check('aucune erreur JavaScript', !errs.length, errs.join(' | ')); await ctx.close(); }
 { const { p, ctx } = await open('2026-12-15T10:00:00', d => famille(d), 'repas');
  await p.click('#app [data-rp=rec][data-id=bolo]'); await p.waitForTimeout(700);
  check('sans petit appétit : pas d’ajouts proposés', !(await p.$('#rpm .tf-boost')));
  await p.click('#rpm [data-av=donner]'); await p.click('#rpm [data-av=et][data-v="4"]'); await p.click('#rpm [data-av=diff][data-v="1"]'); await p.fill('#rpm [data-av=txt]', 'Ajoutez du paprika'); await shot(p, 'avis-form', '#rpm [data-av=pub]');
  await p.click('#rpm [data-av=pub]'); await p.waitForTimeout(500);
  check('avis publié et affiché', /Ajoutez du paprika/.test(await p.textContent('#avis')) && /1 avis · plutôt Facile/.test(await p.textContent('#avis'))); await shot(p, 'avis-liste', '#rpm [data-av=donner]');
  await p.click('#rpm [data-av=suppr]'); await p.waitForTimeout(500);
  check('avis supprimable', /Ton avis sera le premier/.test(await p.textContent('#avis'))); await ctx.close(); }

 console.log('Réglages › Mon alimentation : ses goûts');
 { const { p, ctx, errs } = await open('2026-12-15T10:00:00', d => famille(d), 'repas');
  await p.evaluate(() => MM.go('reglages')); await p.click('[data-rg=sec][data-v=moi]'); await p.waitForTimeout(600);
  const me = await p.evaluate(() => MX.me());
  await p.fill(`#rpg-non-${me}`, 'champignons'); await p.press(`#rpg-non-${me}`, 'Enter'); await p.waitForTimeout(600);
  await p.fill(`#rpg-aime-${me}`, 'poulet'); await p.click('#app [data-rp=addgout][data-k=aime]'); await p.waitForTimeout(600);
  check('n’aime pas et adore enregistrés depuis les réglages', String(DOC.data.mxp[me].non) === 'champignons' && String(DOC.data.mxp[me].aime) === 'poulet', JSON.stringify(DOC.data.mxp[me]));
  check('ils s’affichent sur la page', (await p.$$('#app .tf-tag')).length === 2); await shot(p, 'gouts-reglages', '#app .tf-tags');
  await p.click('#app [data-rp=rmgout][data-k=non]'); await p.waitForTimeout(600);
  check('on peut retirer un goût', !(DOC.data.mxp[me].non || []).length);
  check('aucune erreur JavaScript', !errs.length, errs.join(' | ')); await ctx.close(); }

 console.log('Profil enfant');
 { const { p, ctx, errs } = await open('2026-12-15T10:00:00', d => { famille(d); d.mxk = { k1: { name: 'Jade', an: 2022, nogo: ['epice'] } }; }, 'repas');
  const po = await p.evaluate(() => RP.portions('bolo'));
  const ad = po.find(x => x.name === 'Antoine'), jd = po.find(x => x.name === 'Jade');
  check('Jade (4 ans) pas dans la semaine déjà réglée sans elle', !jd, JSON.stringify(po.map(x => x.name)));
  await p.evaluate(() => { document.querySelectorAll('#app details.tf-more, #app details.tf-det:has([data-rp=who])').forEach(d => d.open = true); }); await p.waitForTimeout(200);
  await p.evaluate(() => document.querySelector('#app [data-rp=who][data-id=k1]').click()); await p.waitForTimeout(500); await p.$eval('#app [data-rp=kidnew]', e => e.scrollIntoView({ block: 'center' })); await shot(p, '5-pour-qui');
  const po2 = await p.evaluate(() => RP.portions('bolo')), j2 = po2.find(x => x.name === 'Jade');
  check('Jade ajoutée : la moitié d’une part (3 à 5 ans), sans calories', j2 && j2.kid && /Jade · 4 ans/.test(await p.textContent('#app [data-rp=who][data-id=k1]')), JSON.stringify(j2));
  check('chili refusé pour Jade (pas épicé)', await p.evaluate(() => RP.bloque({ nogo: ['epice'], non: [] }, RP.byId('chili'))) && !(await p.evaluate(() => RP.bloque({ nogo: ['epice'], non: [] }, RP.byId('bolo')))));
  const txt = (await p.textContent('#app')).replace(/\s+/g, ' ');
  check('aucune kcal affichée pour Jade', !/Jade[^·]{0,40}kcal/.test(txt) && !/Jade : [^·]*· [\d ]+ kcal/.test(txt));
  await p.evaluate(() => document.querySelectorAll('#app details.tf-more, #app details.tf-det:has([data-rp=who])').forEach(d => d.open = true)); await p.click('#app [data-rp=kidnew]'); await p.waitForTimeout(400);
  await p.fill('#rpkn', 'Tom'); await p.selectOption('#rpka', '2019'); await shot(p, '4-ajouter-enfant'); await p.click('#rpm [data-rp=kidsave]'); await p.waitForTimeout(500);
  const tom = Object.values(DOC.data.mxk || {}).find(k => k.name === 'Tom');
  check('« Ajouter un enfant » : Tom, né en 2019, enregistré sans chiffres', tom && tom.an === 2019 && !tom.targets, JSON.stringify(DOC.data.mxk));
  const po3 = await p.evaluate(() => RP.portions('bolo')), t3 = po3.find(x => x.name === 'Tom'), a3 = po3.find(x => x.name === 'Antoine');
  check('Tom (7 ans) ajouté à la semaine, 70 % d’une part', t3 && Math.abs(t3.g / (a3.g || 1) - 0.7 / (await p.evaluate(() => RP.parPersonne('bolo').pers.find(x => x.name === 'Antoine').part))) < 0.08, JSON.stringify(po3));
  await p.evaluate(() => document.querySelectorAll('#app details.tf-more, #app details.tf-det:has([data-rp=who])').forEach(d => d.open = true)); await p.click('#app [data-rp=kidedit][data-id=k1]'); await p.waitForTimeout(400);
  await p.selectOption('#rpkp', '1'); await p.click('#rpm [data-rp=kidsave]'); await p.waitForTimeout(400);
  check('modifier Jade : part choisie à la main', DOC.data.mxk.k1.part === 1 && DOC.data.mxk.k1.name === 'Jade');
  const f = await p.evaluate(() => { RP.byId('bolo'); return ['bolo', 'chili', 'gratin'].map(id => RP.byId(id).tags.includes('enfants')); });
  check('étiquette « Les enfants aiment » sur les plats doux', f[0] && !f[1] && f[2]);
  const vp = await p.evaluate(() => { localStorage.setItem('mx:me', 'a'); return document.querySelectorAll('[data-mx=me]').length; });
  check('aucune erreur JavaScript', !errs.length, errs.join(' | ')); await ctx.close(); }

 console.log('Objectif avec une date : mariage, vacances');
 { const { p, ctx, errs } = await open('2026-12-15T10:00:00');
  const v = await p.evaluate(() => { const o = { obj: 'perdre', kg: 80, cible: 72, height: 180, tdee: 2600, sex: 'h', rythme: 0.25 };
   return { large: QZ.viser({ ...o, date: '2027-06-12' }), court: QZ.viser({ ...o, date: '2027-01-10' }), bas: QZ.viser({ ...o, cible: 55, date: '2027-06-12' }), sens: QZ.viser({ ...o, cible: 85 }), proche: QZ.viser({ ...o, date: '2026-12-20' }) }; });
  check('date lointaine : rythme doux calculé, sans alerte', !v.large.court && v.large.v > 0.25 && v.large.v < 0.4, JSON.stringify(v.large));
  check('date trop proche : rythme limité et autre date proposée', v.court.court && v.court.v <= 0.8 && v.court.dateSaine > '2027-01-10' && v.court.kgSain > 72, JSON.stringify(v.court));
  check('poids visé trop bas, mauvais sens ou date dans 5 jours : refusés', /trop bas/.test(v.bas.err) && /plus bas/.test(v.sens.err) && /deux semaines/.test(v.proche.err), JSON.stringify(v));
  await p.evaluate(() => QZ.open()); await p.click('#qz [data-qz=but][data-v=cal]').catch(() => {});
  if (!(await p.$eval('#qz [data-qz=but][data-v=cal]', x => x.classList.contains('on')))) await p.click('#qz [data-qz=but][data-v=cal]');
  await p.click('#qz [data-qz=suiv]'); await p.click('#qz [data-qz=obj][data-v=perdre]');
  for (let i = 0; i < 4 && !(await p.$('#qz [data-qzi=cible]')); i++) { await p.waitForTimeout(400); if (!(await p.$('#qz [data-qzi=cible]'))) await p.click('#qz [data-qz=suiv]'); }
  await p.click('#qz details[data-d=cible] summary');
  await p.fill('#qz [data-qzi=cible]', '74'); await p.fill('#qz [data-qzi=date]', '2026-09-15');
  const sous = await p.textContent('#qz .qz-err'); await p.click('#qz [data-qz=suiv]'); await p.waitForTimeout(500);
  const vu = await p.evaluate(() => { const t = document.querySelector('#qz .qz-err-b'), r = t.getBoundingClientRect(); return { txt: t.textContent, dessus: t.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)), etape: document.querySelector('#qz').dataset.e }; });
  await shot(p, 'qz-date-passee');
  check('date passée : dite sous le champ, refusée, et le message se voit au-dessus de « Continuer »', /date est passée.*29 décembre/.test(sous) && vu.dessus && /deux semaines/.test(vu.txt) && vu.etape === 'toi', JSON.stringify({ sous, vu }));
  await p.fill('#qz [data-qzi=cible]', '74'); await p.fill('#qz [data-qzi=date]', '2027-06-12'); await p.click('#qz [data-qz=evt][data-v=mariage]');
  await shot(p, 'qz-date'); await p.click('#qz [data-qz=suiv]');
  for (let i = 0; i < 12 && !/prêt !/.test(await p.textContent('#qzt')); i++) await p.click('#qz [data-qz=suiv]');
  const plan = await p.textContent('#qz'); await shot(p, 'qz-plan');
  check('plan : « Pour le mariage, le 12 juin 2027 », 80 → 74 kg', /Pour le mariage, le 12 juin 2027/.test(plan) && /80 → 74 kg/.test(plan) && /par semaine/.test(plan), plan.slice(0, 400));
  await p.click('#qz [data-qz=suiv]'); await p.waitForTimeout(1800);
  const moi = DOC.data.mxp.a;
  check('profil : objectif daté enregistré, calories calées sur le rythme', moi.cible?.date === '2027-06-12' && moi.cible.kg === 74 && moi.goal === 'slow' && moi.targets.kcal > 1500, JSON.stringify({ c: moi.cible, g: moi.goal, t: moi.targets }));
  const carte = await p.evaluate(() => QZ.cartes());
  check('profil : la carte Objectif rappelle la date et les semaines restantes', /74 kg pour le mariage/.test(carte) && /encore 26 semaines/.test(carte), carte.slice(0, 300));
  check('avec une date, la part des plats passe sur « Auto »', moi.part === 'auto', JSON.stringify(moi.part));
  const seance = () => p.evaluate(() => { MM.go('muscu'); return new Promise(r => setTimeout(() => r(document.querySelector('.mu-r')?.textContent || ''), 600)); });
  await p.evaluate(() => MU.installer(MU.composer({ obj: 'perdre', eq: 'salle', n: 3 }), 'full'));
  const g3 = await seance();
  check('Perdre du gras à 3 séances : 25 min de marche à la fin, même sans date', /marche (inclinée|rapide)/i.test(g3) && /25 min/.test(g3), g3.slice(0, 900));
  /* Paliers : après un squat lourd 5 × 3, le jour 3 × 10 ne doit pas reprendre cette charge */
  await p.evaluate(() => { MU.installer({ sid: 'force', key: 'paliers', eq: 'salle', n: 4, m: 4 }, 'full');
   MM.setMany({ [`mxml.${MX.me()}.lourd`]: { d: '2026-12-20', t: '10:00', ex: 'Squat', kg: 100, rs: [3, 3, 3, 3, 3], reps: 3, sets: 5 } }); });
  const pal = await p.evaluate(() => ({ moyen: MU._advice({ ex: 'Squat', s: 3, lo: 10, hi: 10, inc: 5 }).kg, lourd: MU._advice({ ex: 'Squat', s: 5, lo: 3, hi: 3, inc: 5, t1: 1 }).kg }));
  check('Paliers : la charge du 5 × 3 n’est pas proposée pour 3 × 10', pal.moyen !== 100 && pal.lourd === 105, JSON.stringify(pal));
  await p.evaluate(() => MM.setMany({ [`mxml.${MX.me()}.lourd`]: null }));
  await p.evaluate(() => MU.installer(MU.composer({ obj: 'forme', eq: 'salle', n: 3 }), 'full'));
  const doux = await seance();
  await p.evaluate(() => { const m = MX.profil(); MM.setMany({ 'mxp.a.goal': 'cut', 'mxp.a.cible': { ...m.cible, goal: 'cut' } }); });
  const serre = await seance(); await shot(p, 'muscu-marche');
  check('date serrée : marche inclinée à la fin de la séance, pas sinon', !/marche/i.test(doux) && /marche (inclinée|rapide)/i.test(serre), JSON.stringify({ doux: doux.slice(0, 200), serre: serre.slice(0, 400) }));
  await p.evaluate(() => MM.setMany({ 'mxp.a.cible.date': '2026-12-01' }));
  check('date passée : la marche disparaît', !/marche/i.test(await seance()));
  await p.evaluate(() => { MM.setMany({ 'mxp.a.goal': 'slow', 'mxp.a.cible': { ...MX.profil().cible, goal: 'slow', date: '2027-06-12' } }); MM.go('jour'); });
  await p.evaluate(() => AB.open());
  const abo = await p.textContent('#abm .sheet'); await shot(p, 'abo-objectif');
  check('abonnement : « 74 kg d’ici le 12 juin 2027 »', /74 kg d’ici le 12 juin 2027/.test(abo), abo.slice(0, 300));
  await p.click('#abm [data-ab=qui][data-v=coach]');
  check('abonnement coach : pas d’objectif de poids', !(await p.$('#abm .tf-but')));
  await p.evaluate(() => { AB.open(); document.querySelector('#abm').remove(); MX.profil().cible.date = '2026-12-01'; AB.open(); });
  await p.click('#abm [data-ab=qui][data-v=moi]').catch(() => {});
  check('abonnement : rien quand la date est passée', !(await p.$('#abm .tf-but')));
  check('aucune erreur JavaScript', !errs.length, errs.join(' | ')); await ctx.close(); }

 await b.close(); srv.close(); console.log(`\n${ok} réussis, ${ko} en échec`); process.exit(ko ? 1 : 0);
})();
