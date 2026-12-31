/* Notre planning midi et soir + Nos recettes + classiques maison.
   Lancer : node tests/planning.js   (SHOTS=dossier pour les captures, DARK=1 en sombre) */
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
const DARK = !!process.env.DARK;
/* SHOTS=dossier : captures d'écran pour validation */
const shot = async (p, n, sel) => { if (!process.env.SHOTS) return; await p.waitForTimeout(300); if (sel) await (await p.$(sel))?.scrollIntoViewIfNeeded(); await p.screenshot({ path: path.join(process.env.SHOTS, n + '.png') }); };
(async () => {
 await new Promise(r => srv.listen(0, '127.0.0.1', r));
 const URL0 = `https://localhost:${srv.address().port}/index.html`;
 const b = await pw.chromium.launch({ ...(chrome ? { executablePath: chrome } : {}), args: ['--ignore-certificate-errors'] });
 const open = async (T0, seed, tab = 'jour') => {
  DOC = JSON.parse(JSON.stringify(BASE)); seed?.(DOC.data);
  const ctx = await b.newContext({ ignoreHTTPSErrors: true, viewport: { width: 390, height: 844 }, hasTouch: true, locale: 'fr-FR', colorScheme: DARK ? 'dark' : 'light' });
  await ctx.route(/supabase\.co/, fakeSupa); await ctx.route(/openfoodfacts|jsdelivr/, r => r.abort());
  await ctx.addInitScript(t => { if (localStorage.getItem('tf_sess')) return; localStorage.setItem('tf_sess', JSON.stringify({ at: 'x', rt: 'y', exp: Date.now() + 864e5, email: 'test@exemple.fr' })); localStorage.setItem('tf_foyer', 'f1'); localStorage.setItem('mx:me', 'a'); localStorage.setItem('tf_tuto.a', '1'); localStorage.setItem('lm_tab', t); }, tab);
  const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.clock.setSystemTime(new Date(T0)); await p.goto(URL0); await p.waitForSelector('nav [data-lm=tab]', { timeout: 15000 }); await p.waitForTimeout(1200);
  return { p, ctx, errs };
 };
 const famille = d => { d.mxmp = { [LUNDI]: { d: ['bolo', 'chili'], c: 'midi', l: 'auto', who: ['a'] } }; };

 const grille = d => { d.mxorg = { m: 'grille' }; };
 const G = () => DOC.data.mxmp?.[LUNDI]?.g || {};

 console.log('Recherche sans résultat : créer la recette');
 { const { p, ctx, errs } = await open('2026-12-15T10:00:00', grille, 'repas');
  const nom = () => p.$eval('#rpnom', e => e.value);
  const remplir = async () => { await p.fill('#rpis', 'poulet'); await p.keyboard.press('Enter'); await p.waitForTimeout(300); await p.click('#rpm [data-rp=savenew]'); await p.waitForTimeout(600); };
  await p.click('#app [data-rg=slot][data-k=l0]'); await p.waitForTimeout(400);
  await p.fill('#rggq', 'pâtes feta tomate zzz'); await p.waitForTimeout(400);
  check('créneau : bouton « Créer la recette »', /Créer la recette « pâtes feta tomate zzz »/.test(await p.textContent('#rpm'))); await shot(p, 'creer-creneau');
  await p.click('#rpm [data-rg=creer]'); await p.waitForTimeout(400);
  check('nom déjà rempli', (await nom()) === 'Pâtes feta tomate zzz');
  await p.click('#rpm [data-rp=back]'); await p.waitForTimeout(300);
  check('retour : la recherche est gardée', (await p.$eval('#rggq', e => e.value)) === 'pâtes feta tomate zzz');
  await p.click('#rpm [data-rg=creer]'); await p.waitForTimeout(400); await remplir();
  check('plat créé et placé lundi midi', String(G().l0).startsWith('u') && !(await p.$('#rpm')), JSON.stringify(G()));
  await p.click('#app [data-rg=rtab][data-v=rec]'); await p.waitForTimeout(400); await p.fill('#rtq', 'tarte introuvable zzz'); await p.waitForTimeout(800);
  await shot(p, 'creer-recettes');
  await p.click('#app [data-rg=creer]'); await p.waitForTimeout(400);
  check('Recettes : nom déjà rempli', (await nom()) === 'Tarte introuvable zzz');
  await shot(p, 'creer-formulaire'); await remplir();
  check('Recettes : enregistrée dans le livre', Object.values(DOC.data.mxpl || {}).some(x => x.nom === 'Tarte introuvable zzz') || JSON.stringify(DOC.data).includes('Tarte introuvable zzz'));
  check('aucune erreur', !errs.length, errs.join(' | ')); await ctx.close(); }

 console.log('Planning midi et soir : placer ses plats');
 { const { p, ctx, errs } = await open('2026-12-15T10:00:00', grille, 'repas');
  check('grille de 7 jours × midi et soir', (await p.$$('#app .tf-gsl')).length === 14);
  await shot(p, '1-semaine-vide', '.tf-plan');
  await p.click('#app [data-rg=slot][data-k=l0]'); await p.waitForTimeout(400);
  check('fiche « Lundi midi »', /Lundi midi/.test(await p.textContent('#rpmt')));
  check('« Aussi mardi midi » coché par défaut', await p.$eval('#rpm [data-rg=two]', e => e.checked));
  await p.fill('#rggq', 'ravioles'); await p.waitForTimeout(300);
  check('recherche : ravioles trouvées', !!(await p.$('#rpm [data-rg=set][data-id=ravsteak]'))); await shot(p, '2-choisir-lundi-midi');
  await p.click('#rpm [data-rg=set][data-id=ravsteak]'); await p.waitForTimeout(400);
  if (await p.$('#rpm .tf-vch')) { await p.click('#rpm .tf-vch [data-rg=set][data-id=ravsteak]'); await p.waitForTimeout(500); }
  check('ravioles lundi et mardi midi (cuisiné une fois)', G().l0 === 'ravsteak' && G().l1 === 'ravsteak', JSON.stringify(G()));
  await p.click('#app [data-rg=slot][data-k=d0]'); await p.waitForTimeout(400);
  check('le soir : pas de case « aussi demain »', !(await p.$('#rpm [data-rg=two]')));
  const first = await p.$eval('#rpm .tf-gres [data-rg=set]', e => e.dataset.id);
  check('le soir : plats rapides proposés en premier', await p.evaluate(id => { const d = RP.byId(id); return d.tags.includes('soir') || d.tags.includes('rapide'); }, first), first);
  await p.fill('#rggq', 'croque'); await p.waitForTimeout(300); await p.click('#rpm [data-rg=set][data-id=croquemad]'); await p.waitForTimeout(500);
  check('croque-madame lundi soir', G().d0 === 'croquemad');
  check('« reste d’hier » affiché mardi midi', /reste d’hier/.test(await p.textContent('#app [data-rg=slot][data-k=l1]')));
  check('liste de courses : ravioles pour 2 repas', await p.evaluate(() => Math.round(RP.liste().items.find(x => x.n === 'Ravioles')?.g || 0)) >= 290, await p.evaluate(() => JSON.stringify(RP.liste().items.find(x => x.n === 'Ravioles'))));
  await p.click('#app [data-rg=slot][data-k=l1]'); await p.waitForTimeout(400); await p.click('#rpm [data-rg=two]'); await p.click('#rpm [data-rg=clr]'); await p.waitForTimeout(400);
  check('retirer mardi midi seulement', G().l0 === 'ravsteak' && !G().l1, JSON.stringify(G()));
  check('aucune erreur JavaScript', !errs.length, errs.join(' | ')); await ctx.close(); }

 console.log('Nos recettes');
 const NOS = ['croquemad', 'rizhache', 'pizzanaan', 'pilonsalade', 'patesboursin', 'fritesjambon'];
 { const { p, ctx, errs } = await open('2026-12-15T10:00:00', grille, 'repas');
  await p.click('#app [data-rg=nos]'); await p.waitForTimeout(400);
  for (const id of NOS) { await p.click(`#rpm [data-rg=nr][data-id=${id}]`); await p.waitForTimeout(150); }
  check('6 plats dans nos recettes', Object.values(DOC.data.mxnr || {}).filter(v => v === 1).length === 6, JSON.stringify(DOC.data.mxnr));
  await p.$eval('#rpm .sheet', e => e.scrollTop = 0); await shot(p, '3-nos-recettes');
  await p.click('#rpm [data-rp=close]'); await p.waitForTimeout(300);
  check('bouton « Mon livre (6) »', /Mon livre \(6\)/.test(await p.textContent('#app [data-rg=nos]')));
  await p.click('#app [data-rg=slot][data-k=l2]'); await p.waitForTimeout(400);
  const nos = await p.$$eval('#rpm .tf-gres ul:first-of-type [data-rg=set]', L => L.map(e => e.dataset.id));
  check('en premier dans un repas : nos recettes', nos.length === 6 && nos.includes('rizhache'), nos.join(','));
  await p.click('#rpm [data-rp=close]'); await p.waitForTimeout(300);
  await p.click('#app [data-rg=fill]'); await p.waitForTimeout(600);
  const g = G(), ids = Object.values(g);
  check('« Compléter au hasard » remplit à partir d’aujourd’hui (mardi : 12 repas)', Object.keys(g).length === 12 && !g.l0 && !g.d0, JSON.stringify(g));
  check('… avec nos recettes', ids.every(id => NOS.includes(id)), ids.join(','));
  check('le midi tient 2 jours (mardi = mercredi)', g.l1 === g.l2);
  await p.$eval('.tf-plan', e => e.scrollIntoView()); await shot(p, '4-semaine-remplie');
 await p.click('#app [data-rg=cuisem]'); await p.waitForTimeout(400);
 const nc = (await p.$$('#rpm [data-rg=cuistog]')).length;
 check('« Je cuisine ma semaine » : les plats prévus, tous cochés, avec ce qui sort du placard', nc > 1 && (await p.$$('#rpm [data-rg=cuistog][aria-pressed=true]')).length === nc && /sortent de ton placard/.test(await p.textContent('#rpm')));
 await p.click('#rpm [data-rg=cuistog]'); await p.waitForTimeout(200);
 check('on peut décocher un plat', (await p.$$('#rpm [data-rg=cuistog][aria-pressed=true]')).length === nc - 1);
 await p.click('#rpm [data-rg=cuisgo]'); await p.waitForTimeout(500);
 check('le plan de cuisson se lance avec la sélection', !!(await p.$('#uxk.on [data-ux=kgo]')));
 await p.click('#uxk [data-ux=kclose]'); await p.waitForTimeout(400);
{ /* placard -> liste de courses -> cuisine -> placard */
  const n = await p.evaluate(() => RP.needs(RP.plan()).map(x => x.k).length);
  const [nom, g] = await p.evaluate(() => Object.entries(RP.besoin(RP.plan())).filter(([n]) => RP.needs(RP.plan()).some(x => x.n === n)).sort((a, b) => b[1] - a[1])[0]);
  const liste = () => p.evaluate(n => RP.liste().items.find(x => x.n === n)?.g || 0, nom);
  const cle = await p.evaluate(n => Object.keys(RP.stockAdd(n, 'placard'))[0], nom);
  const range = x => p.evaluate(([c, x]) => MM.setMany({ [c]: x }), [cle, x]);
  await range({ n: nom, g: Math.ceil(g / 2), z: 'placard' });
  check('la moitié au placard : la liste ne demande que le reste', Math.abs(await liste() - (g - Math.ceil(g / 2))) <= 1, `${nom} ${await liste()} / ${g}`);
  await range({ n: nom, g: Math.ceil(g) + 5000, z: 'placard' });
  check('assez au placard : plus sur la liste', await liste() === 0, `${n} ${nom}`);
  await p.click('#app [data-rg=cuisem]'); await p.waitForTimeout(400); await p.click('#rpm [data-rg=cuisgo]'); await p.waitForTimeout(500);
  await p.click('#uxk .mug-b [data-ux=kdone]'); await p.waitForTimeout(600);
  const reste = await p.evaluate(c => MM.S.mxst[c.split('.')[1]]?.g, cle);
  check('raccourci « passer les étapes » : ferme la cuisine et retire du placard', !(await p.$('#uxk.on')) && reste > 4000 && reste < g + 5000 - 1, `${reste}`);
  check('plats cuisinés : la liste ne redemande pas leurs ingrédients', await p.evaluate(() => RP.needs(RP.plan()).length) === 0);
  await p.evaluate(() => [...document.querySelectorAll('button')].find(b => b.textContent.trim() === 'Annuler')?.click()); await p.waitForTimeout(500);
  check('« Annuler » remet le placard comme avant', await p.evaluate(c => MM.S.mxst[c.split('.')[1]]?.g, cle) === Math.ceil(g) + 5000);
  await p.evaluate(c => MM.setMany({ [c]: undefined }), cle); await p.waitForTimeout(300); }
  await p.click('#app [data-rg=slot][data-k=d3]'); await p.waitForTimeout(400); await p.click('#rpm [data-rg=rec]'); await p.waitForTimeout(700);
  check('fiche recette : Favori, Courses, Planifier, Partager', (await p.$$('#rpm .tf-4a button')).length === 4); await shot(p, '4b-fiche');
  check('plat de mon livre : Favori coché', await p.getAttribute('#rpm [data-rg=fav]', 'aria-pressed') === 'true');
  await p.click('#rpm [data-rg=fav]'); await p.waitForTimeout(300);
  check('cœur retiré depuis la fiche', await p.getAttribute('#rpm [data-rg=fav]', 'aria-pressed') === 'false');
  await p.click('#rpm [data-rg=fav]'); await p.waitForTimeout(300); await p.click('#rpm [data-rp=close]'); await p.waitForTimeout(600);
  await p.evaluate(() => MM.go('courses')); await p.waitForTimeout(700); await shot(p, '5-liste-courses');
  check('liste de courses remplie depuis le planning', await p.evaluate(() => RP.liste().items.length) > 8);
  check('aucune erreur JavaScript', !errs.length, errs.join(' | ')); await ctx.close(); }

 console.log('Note libre sur un jour');
 { const { p, ctx, errs } = await open('2026-12-15T10:00:00', grille, 'repas');
  check('un bouton « Note » par jour', (await p.$$('#app .tf-gnadd')).length === 7);
  await p.click('#app [data-rg=note][data-d="2026-12-17"]'); await p.waitForTimeout(500);
  await p.fill('#rgnote', 'Anniversaire <b>Léa</b>'); await shot(p, '6-note-saisie'); await p.click('#rpm [data-rg=noteok]'); await p.waitForTimeout(900);
  check('note enregistrée et affichée telle quelle', DOC.data.mxnt?.['2026-12-17'] === 'Anniversaire <b>Léa</b>' && (await p.textContent('#app .tf-gnote')).includes('<b>Léa</b>') && !(await p.$('#rpm')));
  await shot(p, '7-note-planning', '#app .tf-gnote');
  await p.click('#app .tf-gnote'); await p.waitForTimeout(500); await p.fill('#rgnote', 'Resto chez mamie'); await p.press('#rgnote', 'Enter'); await p.waitForTimeout(900);
  check('note modifiée avec la touche Entrée', DOC.data.mxnt?.['2026-12-17'] === 'Resto chez mamie');
  await p.click('#app .tf-gnote'); await p.waitForTimeout(500); await p.click('#rpm [data-rg=notex]'); await p.waitForTimeout(900);
  check('note effacée', !DOC.data.mxnt?.['2026-12-17'] && !(await p.$('#app .tf-gnote')));
  check('aucune erreur JavaScript', !errs.length, errs.join(' | ')); await ctx.close(); }

 console.log('Journal : le plat du jour arrive tout seul, week-end compris');
 const semaine = d => { grille(d); d.mxmp = { [LUNDI]: { who: ['a'], g: { l0: 'rizhache', l1: 'rizhache', d1: 'croquemad', l5: 'pilonsalade', d5: 'pizzanaan' } } }; };
 { const { p, ctx, errs } = await open('2026-12-15T10:00:00', semaine);
  await p.waitForTimeout(1500); const e = DOC.data.mxj?.a?.['2026-12-15']?.e || [];
  check('mardi : riz viande hachée au déjeuner, croque-madame au dîner', e.some(x => x[1] === 'l' && /Riz, viande hachée/.test(x[2])) && e.some(x => x[1] === 'd' && /Croque-madame/.test(x[2])), JSON.stringify(e.map(x => [x[1], x[2]])));
  check('aucune erreur JavaScript', !errs.length, errs.join(' | ')); await ctx.close(); }
 { const { p, ctx, errs } = await open('2026-12-19T10:00:00', semaine);
  await p.waitForTimeout(1500); const e = DOC.data.mxj?.a?.['2026-12-19']?.e || [];
  check('samedi : pilons au déjeuner, pizza naan au dîner', e.some(x => x[1] === 'l' && /Pilons/.test(x[2])) && e.some(x => x[1] === 'd' && /Pizza naan/.test(x[2])), JSON.stringify(e.map(x => [x[1], x[2]])));
  check('aucune erreur JavaScript', !errs.length, errs.join(' | ')); await ctx.close(); }

 console.log('Meal prep inchangé et changement de mode');
 { const { p, ctx, errs } = await open('2026-12-15T10:00:00', d => { d.mxorg = { m: 'prep' }; d.mxmp = { [LUNDI]: { d: ['bolo', 'chili'], c: 'midi', l: 'auto', who: ['a'] } }; }, 'repas');
  check('sans planning : grille de plats habituelle', !!(await p.$('#app .tf-grid')) && !(await p.$('#app .tf-plan')));
  await p.waitForTimeout(800); /* fin de l'animation d'entrée */
  await p.evaluate(() => document.querySelectorAll('#app details').forEach(d => d.open = true)); await p.click('#app [data-rg=org][data-v=grille]'); await p.waitForTimeout(500);
  check('« Planning midi et soir » dans les réglages', DOC.data.mxorg?.m === 'grille' && !!(await p.$('#app .tf-plan')));
  check('aucune erreur JavaScript', !errs.length, errs.join(' | ')); await ctx.close(); }
 { const { p, ctx } = await open('2026-12-15T10:00:00', null, 'repas');
  check('semaine vide : le planning de la semaine est la page Repas par défaut', !!(await p.$('#app .tf-plan')) && (await p.$$('#app .tf-gsl')).length === 14); await ctx.close(); }

 console.log('Plats ajoutés');
 { const { p, ctx } = await open('2026-12-15T10:00:00', null, 'repas');
  const r = await p.evaluate(() => { const L = RP.PLATS.filter(d => d.tags.includes('maison')); return { n: L.length, neuf: L.filter(d => !['bolo', 'lasagnebol', 'bruschetta', 'pizzawrap', 'wraps', 'fajitas'].includes(d.id)).length, bad: L.filter(d => !(d.kcal > 250) || Object.keys(d.ing).some(n => !RP.ING[n]) || RP.etapes(d.id).length < 3).map(d => d.id) }; });
  check('59 classiques maison dont 53 nouveaux, chacun avec kcal, ingrédients connus et étapes', r.n === 59 && r.neuf === 53 && !r.bad.length, JSON.stringify(r)); await ctx.close(); }

 await b.close(); srv.close(); console.log(`\n${ok} réussis, ${ko} en échec`); process.exit(ko ? 1 : 0);
})();
