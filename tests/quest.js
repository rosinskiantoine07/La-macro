/* Questionnaire d'arrivée, profil, échanges d'ingrédients, onglets sans sport. Lancer : node tests/quest.js */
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
(async () => {
 await new Promise(r => srv.listen(0, '127.0.0.1', r));
 const URL0 = `https://localhost:${srv.address().port}/index.html`;
 const b = await pw.chromium.launch({ ...(chrome ? { executablePath: chrome } : {}), args: ['--ignore-certificate-errors'] });
 const open = async (T0, seed) => {
  DOC = JSON.parse(JSON.stringify(BASE)); DOC.data.mxp.a.but = ['cuis', 'muscu'];
  const mxj = {}; for (let i = -15; i <= -1; i++) { const d = add('2026-12-15', i); if (![-6, -12, -13].includes(i)) mxj[d] = good(d); }
  DOC.data.mxj = { a: mxj }; seed?.(DOC.data);
  const ctx = await b.newContext({ ignoreHTTPSErrors: true, viewport: { width: 390, height: 844 }, hasTouch: true, locale: 'fr-FR' });
  await ctx.route(/supabase\.co/, fakeSupa); await ctx.route(/openfoodfacts|jsdelivr/, r => r.abort());
  await ctx.addInitScript(() => { if (localStorage.getItem('tf_sess')) return; localStorage.setItem('tf_sess', JSON.stringify({ at: 'x', rt: 'y', exp: Date.now() + 864e5, email: 'test@exemple.fr' })); localStorage.setItem('tf_foyer', 'f1'); localStorage.setItem('mx:me', 'a'); localStorage.setItem('tf_tuto.a', '1'); localStorage.setItem('lm_tab', 'jour'); });
  const p = await ctx.newPage(), errs = []; p.on('pageerror', e => { errs.push(e.message); console.log('ERR', e.message); });
  await p.clock.setSystemTime(new Date(T0)); await p.goto(URL0); await p.waitForSelector('nav [data-lm=tab]', { timeout: 15000 }); await p.waitForTimeout(1200);
  const txt = async () => ((await p.textContent('.tf-jr').catch(() => '')) || '').replace(/\s+/g, ' ');
  return { p, ctx, errs, txt };
 };

 const clean = async p => { for (let i = 0; i < 4; i++) { await p.evaluate(() => document.querySelector('#srcel [data-sr=celok], [data-tu=skip]')?.click()); await p.waitForTimeout(400); } };
 const shot = async (p, n) => { if (process.env.SHOTS) await p.screenshot({ path: `${process.env.SHOTS}/${n}.png` }); };
 console.log('Nouveau profil sans objectifs : questionnaire');
 { const { p, ctx, errs } = await open('2026-12-15T08:10:00', d => { d.mxj = {}; delete d.mxp.a.targets; delete d.mxp.a.but; });
  await p.waitForSelector('#qz', { timeout: 8000 }).catch(() => {});
  check('le questionnaire s’ouvre', !!(await p.$('#qz'))); await shot(p, 'q1');
  const suiv = async () => { await p.click('[data-qz=suiv]'); await p.waitForTimeout(250); };
  check('mot d’accueil sur l’importance des questions', /questions comptent/.test(await p.textContent('#qz .qz-mot')));
  check('aucune réponse cochée d’avance', !(await p.$('#qz [data-qz=but][aria-pressed=true]')));
  for (const v of ['cuis', 'cal', 'muscu']) await p.click(`[data-qz=but][data-v=${v}]`);
  const choix = async sel => { await p.click(sel); await p.waitForTimeout(600); };
  const ecran = () => p.getAttribute('#qz', 'data-e');
  await suiv(); await shot(p, 'q-obj'); await choix('[data-qz=obj][data-v=perdre]'); check('un seul choix : on avance tout seul', await ecran() === 'toi', await ecran());
  await p.click('[data-qz=sex][data-v=h]'); await p.fill('[data-qzi=age]', '32'); await p.fill('[data-qzi=height]', '178'); await p.click('[data-rgp="0.5"]'); check('poids : la règle part du poids connu et + ajoute 0,5', await p.inputValue('[data-qzi=weight]') === '80,5', await p.inputValue('[data-qzi=weight]'));
  await p.waitForTimeout(600); await p.$eval('#qz .qz-rg-s', s => { s.dataset.u = '1'; s.scrollLeft = (79 - 30) * 12; }); await p.waitForTimeout(150); check('poids : faire glisser la règle change la valeur', await p.inputValue('[data-qzi=weight]') === '79', await p.inputValue('[data-qzi=weight]'));
  await p.fill('[data-qzi=weight]', '84'); await shot(p, 'q2');
  await p.click('[data-qz=act][data-v="1.375"]'); await suiv();
  check('les jours sont demandés', await ecran() === 'jours', await ecran()); check('aucun jour coché d’avance', !(await p.$('#qz [data-qz=jour][aria-pressed=true]'))); for (const j of [0, 2, 4]) await p.click(`#qz [data-qz=jour][data-v="${j}"]`); await p.click('[data-qz=dur][data-v="30"]'); await shot(p, 'q-jours'); await suiv();
  await p.click('[data-qz=suiv]'); await p.waitForTimeout(250); check('niveau : rien de coché, réponse obligatoire', !(await p.$('#qz [data-qz=niv][aria-pressed=true]')) && await ecran() === 'eq'); await p.click('[data-qz=niv][data-v=debutant]'); await p.click('#qz details[data-d=zones] summary'); await p.click('#qz .qz-chips [data-v=abdos]'); await p.click('#qz .qz-corps [data-v=pec] >> nth=0 >> rect >> nth=0'); await shot(p, 'q-zone');
  check('corps dessiné : la zone touchée est cochée', !!(await p.$('#qz .qz-chips [data-v=pec][aria-pressed=true]'))); await suiv();
  await p.click('[data-qz=pas][data-v=Champignons]'); await shot(p, 'q-gouts');
  check('six questions au plus, puis la ville (facultative)', /6 sur 7/.test(await p.textContent('#qz .qz-n')), await p.textContent('#qz .qz-n'));
  check('Toqui répond à la dernière réponse, sans historique', !(await p.$('#qz .qz-rep')) && /Presque fini/.test(await p.textContent('#qz .qz-mot')));
  await suiv(); check('la ville se passe sans rien remplir', await ecran() === 'ville', await ecran()); await suiv(); await p.waitForTimeout(1800); await shot(p, 'q-plan');
  check('plan : première semaine visible, détail replié', (await p.$$('.qz-res li')).length === 3 && !(await p.isVisible('.qz-seances')));
  await p.click('#qz details[data-d=detail]>summary'); await p.click('#qz details[data-d=charges] summary'); const charge = await p.$('#qz [data-qzd]'); const cle = await charge.getAttribute('data-qzd'); await charge.fill('22,5');
  await p.click('#qz details[data-d=s0] summary'); await shot(p, 'q-charges');
  check('programme daté avec muscles', (await p.$$('.qz-seances li')).length === 3 && (await p.$$('.qz-seances p span')).length > 3 && /16/.test(await p.textContent('.qz-date')), await p.textContent('.qz-seances'));
  const plan = await p.textContent('#qz'); await shot(p, 'q4');
  check('plan : kcal, programme et 3 plats', /kcal/.test(plan) && /Perdre du gras/.test(plan) && (await p.$$('.qz-meal')).length === 3, plan.slice(0, 200));
  check('plan : durée de séance annoncée', /30 min ·|3\d min ·|2\d min ·/.test(plan));
  await suiv(); await p.waitForTimeout(800);
  const pr = DOC.data.mxp.a;
  check('charge de départ enregistrée', pr.dep?.[cle] === 22.5, JSON.stringify(pr.dep));
  check('zones enregistrées', String(pr.sport?.zones) === 'abdos,pec', JSON.stringify(pr.sport));
  check('séances réglées sur 30 min', pr.sport?.dur === 30 && DOC.data.mxr?.a?.dur === 30, JSON.stringify([pr.sport, DOC.data.mxr?.a?.dur]));
  check('objectifs, goûts et programme enregistrés', pr.targets?.kcal > 1500 && pr.goal === 'slow' && pr.non?.includes('Champignons') && /gras/i.test(DOC.data.mxr?.a?.name || ''), JSON.stringify([pr.targets, pr.goal, pr.non, DOC.data.mxr?.a?.name]));
  await clean(p); await p.click('nav [data-t=muscu]'); await p.waitForTimeout(600); await shot(p, 'muscu');
  check('semaine : jours choisis et date enregistrés', String(pr.sport?.jours) === '0,2,4' && pr.sport?.debut === '2026-12-15', JSON.stringify(pr.sport));
  await p.click('.sem summary'); await p.waitForTimeout(300); await shot(p, 'semaine');
  const blocs = () => p.$$eval('.sem li', l => l.map(x => x.dataset.wd + ':' + (x.querySelector('.sem-bloc b')?.textContent || '')));
  const av0 = await blocs();
  await p.click('.sem-bloc[data-wd="2"]'); await p.click('.sem-vide[data-wd="3"]'); await p.waitForTimeout(600);
  const ap1 = await blocs();
  check('toucher : la séance de mercredi passe à jeudi avec son nom', ap1[2] === '3:' + av0[1].split(':')[1] && ap1[1] === '2:' && String(DOC.data.mxp.a.sport.jours) === '0,3,4', JSON.stringify([av0, ap1]));
  const c = async s => { const r = await (await p.$(s)).boundingBox(); return [r.x + r.width / 2, r.y + r.height / 2]; };
  await p.$eval('.sem', e => e.scrollIntoView({ block: 'start' })); await p.waitForTimeout(300);
  const d = await c('.sem-bloc[data-wd="3"]'), f = await c('.sem li[data-wd="4"]');
  await p.mouse.move(...d); await p.mouse.down(); await p.mouse.move(...f, { steps: 8 }); await p.mouse.up(); await p.waitForTimeout(600);
  const ap2 = await blocs();
  check('glisser : deux séances échangées', ap2[2].split(':')[1] === ap1[3].split(':')[1] && ap2[3].split(':')[1] === ap1[2].split(':')[1], JSON.stringify([ap1, ap2]));
  await p.click('[data-sem=debut]:nth-child(2)'); await p.waitForTimeout(600);
  check('début demain', DOC.data.mxp.a.sport.debut === '2026-12-16' && /Début mercredi/.test(await p.textContent('.sem summary')), DOC.data.mxp.a.sport.debut);
  await p.emulateMedia({ colorScheme: 'dark' }); await shot(p, 'sombre'); await p.emulateMedia({ colorScheme: 'light' });
  await p.click('nav [data-t=jour]'); await p.waitForTimeout(500); await shot(p, 'jour'); await p.click('nav [data-t=repas]'); await p.waitForTimeout(500); await shot(p, 'repas');
  await clean(p); await p.click('.lm-who'); await p.waitForTimeout(600);
  const pf = await p.textContent('#app'); await shot(p, 'profil');
  check('profil : objectif, programme et goûts', /Objectif/.test(pf) && /Programme muscu/.test(pf) && /Goûts de chacun/.test(pf), pf.slice(0, 200));
  await p.click('[data-qz=changer]'); await p.click('[data-qz=cobj][data-v=muscle]'); await p.waitForTimeout(900); await shot(p, 'changer'); await p.click('[data-qz=cgarde]'); await p.waitForTimeout(600);
  check('changer d’objectif en gardant le programme', DOC.data.mxp.a.goal === 'bulk' && /gras/i.test(DOC.data.mxr.a.name), DOC.data.mxp.a.goal);
  await p.click('nav [data-t=repas]'); await p.waitForTimeout(500); await p.click('[data-rg=rtab][data-v=rec]'); await p.fill('#rtq', 'carbonara'); await p.waitForTimeout(400);
  await p.click('.tf-gc [data-rp=rec]'); await p.waitForTimeout(400);
  const av = await p.textContent('#rpm'); await p.selectOption('[data-rpc=ech][data-n=Lardons]', 'Bacon 3 %'); await p.waitForTimeout(600);
  const ap = await p.textContent('#rpm'); await shot(p, 'carbonara');
  check('carbonara : lardons remplacés par le bacon, moins de kcal', /644 kcal/.test(av) && /551 kcal · 3[89]/.test(ap), ap.slice(0, 200));
  await p.keyboard.press('Escape'); await p.evaluate(() => document.querySelector('#rpm [data-rp=close]')?.click());
  const R = await p.evaluate(() => window.RP.plats().filter(d => /^(tacosleger|carbolegere|saladeburger|kebabpita|pizzaprot|croustypoulet|nuggetsfour|maccheese|lasagnecourg|fishchips)$/.test(d.id)).map(d => [d.id, d.k, d.p]));
  console.log('   ', JSON.stringify(R));
  check('10 revisites : 350 à 700 kcal, 30 g de protéines ou plus', R.length === 10 && R.every(([, k, pr]) => k >= 350 && k <= 700 && pr >= 30), JSON.stringify(R));
  check('aucune erreur JavaScript', !errs.length, errs.join(' | ')); await ctx.close(); }
 console.log('5 jours avec de l’expérience : « Par muscle », même avec un programme déjà suivi');
 { const { p, ctx, errs } = await open('2026-12-15T08:10:00', d => { d.mxr = { a: { id: 'x', name: 'Corps entier · 3 séances/sem.', g: 'h', n: 3, eq: 'salle', goal: 'simple', sid: 'corps3', i: 0, days: [{ n: 'Corps entier A', ex: [{ ex: 'Squat', s: 3, lo: 6, hi: 10, r: 90, inc: 2.5 }] }] } }; }); await p.waitForTimeout(500); await clean(p);
  const r = await p.evaluate(() => ['perdre', 'muscle', 'forme'].map(obj => MU.proposer(MU.composer({ obj, n: 5, niv: 'inter' })).sid + ':' + MU.proposer(MU.composer({ obj, n: 5, niv: 'debutant' })).sid));
  check('5 jours : Par muscle si expérience, sinon programme débutant', String(r) === 'muscle5:gras,muscle5:corps3,muscle5:corps3', String(r));
  await p.evaluate(() => QZ.open()); const suiv = async () => { await p.click('#qz [data-qz=suiv]'); await p.waitForTimeout(300); };
  if (!(await p.$('#qz [data-qz=but][data-v=muscu][aria-pressed=true]'))) await p.click('#qz [data-qz=but][data-v=muscu]');
  if (await p.$('#qz [data-qz=but][data-v=cuis][aria-pressed=true]')) await p.click('#qz [data-qz=but][data-v=cuis]');
  await suiv(); await p.click('#qz [data-qz=obj][data-v=muscle]'); await p.waitForTimeout(700); await suiv();
  for (const j of [0, 1, 2, 3, 4]) if (!(await p.$(`#qz [data-qz=jour][data-v="${j}"][aria-pressed=true]`))) await p.click(`#qz [data-qz=jour][data-v="${j}"]`); await suiv();
  await p.click('#qz [data-qz=niv][data-v=inter]'); await shot(p, 'q-niveau'); await suiv(); if (await p.getAttribute('#qz', 'data-e') === 'manger') await suiv(); if (await p.getAttribute('#qz', 'data-e') === 'ville') await suiv(); await p.waitForTimeout(1800); await shot(p, 'q-plan5');
  const t = await p.textContent('#qz');
  check('plan : Par muscle proposé à la place du programme suivi', /Par muscle · 5/.test(t) && (await p.$$('.qz-seances li')).length === 5 && !!(await p.$('#qz [data-qz=garde][data-v="0"][aria-pressed=true]')), t.slice(0, 300));
  await suiv(); await p.waitForTimeout(800);
  check('le nouveau programme est installé', /Par muscle/.test(DOC.data.mxr.a.name), DOC.data.mxr.a.name);
  check('aucune erreur JavaScript', !errs.length, errs.join(' | ')); await ctx.close(); }
 console.log('Sans sport : Courses remplace Muscu');
 { const { p, ctx, errs } = await open('2026-12-15T08:10:00', d => { d.mxp.a.but = ['cuis', 'cal']; }); await p.waitForTimeout(500); await clean(p);
  const nav = await p.textContent('nav');
  check('onglets : Courses, pas de Muscu', /Courses/.test(nav) && !/Muscu/.test(nav), nav);
  await p.click('nav [data-t=courses]'); await p.waitForTimeout(500); await shot(p, 'courses');
  check('pas de bouton retour sur l’onglet Courses', !(await p.$('.tf-back')));
  await p.click('nav [data-t=jour]'); await p.evaluate(() => window.TU.start()); await p.waitForTimeout(300);
  let n = 0; while (await p.$('#tfu [data-tu=next]')) { await p.click('#tfu [data-tu=next]'); await p.waitForTimeout(350); if (++n > 9) break; }
  check('tutoriel complet sans l’étape muscu', n === 6 && !!(await p.$('#tfu [data-tu=end]')), String(n));
  check('aucune erreur JavaScript', !errs.length, errs.join(' | ')); await ctx.close(); }
 console.log('Choix des onglets : dès la première question, puis dans les réglages');
 { const { p, ctx, errs } = await open('2026-12-15T08:10:00', d => { d.mxj = {}; delete d.mxp.a.targets; delete d.mxp.a.but; });
  await p.waitForSelector('#qz', { timeout: 8000 }).catch(() => {});
  const barre = () => p.$$eval('#qz .tf-ongbar small', l => l.map(x => x.textContent).join(' · '));
  await p.click('#qz [data-qz=but][data-v=cuis]'); await p.waitForTimeout(250);
  check('sans sport : la barre proposée met Courses à la place de Muscu', await barre() === 'Aujourd’hui · Repas · Courses · Découvrir', await barre());
  await p.click('#qz [data-qz=ong][data-v=prog]'); await p.waitForTimeout(300);
  check('3 onglets au plus', await barre() === 'Aujourd’hui · Repas · Courses · Découvrir', await barre());
  await p.click('#qz [data-qz=ong][data-v=decouvrir]'); await p.click('#qz [data-qz=ong][data-v=prog]'); await p.waitForTimeout(300); await shot(p, 'onglets-1');
  check('on remplace Découvrir par Progrès', await barre() === 'Aujourd’hui · Repas · Courses · Progrès', await barre());
  for (let i = 0; i < 6 && await p.$('#qz'); i++) { await p.click('#qz [data-qz=suiv]'); await p.waitForTimeout(350); }
  await p.waitForTimeout(800); await clean(p);
  const nav = async () => (await p.$$eval('nav [data-lm=tab]', l => l.map(x => x.dataset.t))).join();
  check('la barre choisie est appliquée', String(DOC.data.mxp.a.nav) === 'repas,courses,prog' && await nav() === 'jour,repas,courses,prog', await nav());
  await p.click('.lm-who'); await p.waitForTimeout(600); await shot(p, 'onglets-profil');
  check('les pages sorties de la barre restent dans le profil', !!(await p.$('.tf-ptiles [data-t=decouvrir]')) && !!(await p.$('.tf-ptiles [data-t=muscu]')));
  await p.click('.tf-ptiles [data-t=decouvrir]'); await p.waitForTimeout(500);
  check('avec un bouton pour revenir', !!(await p.$('.tf-back[data-t=profil]')));
  await p.click('nav [data-t=jour]'); await p.click('nav .tf-plus').catch(() => {}); await p.keyboard.press('Escape');
  await p.evaluate(() => MM.go('reglages')); await p.click('[data-rg=sec][data-v=moi]'); await p.waitForTimeout(400); await shot(p, 'onglets-reglages');
  await p.click('[data-lm=ong][data-v=prog]'); await p.click('[data-lm=ong][data-v=muscu]'); await p.waitForTimeout(600);
  check('réglages : la barre change tout de suite', await nav() === 'jour,repas,courses,muscu', await nav());
  await p.click('[data-lm=ongauto]'); await p.waitForTimeout(600);
  check('retour au choix automatique', await nav() === 'jour,repas,courses,decouvrir' && !DOC.data.mxp.a.nav?.length, await nav());
  check('aucune erreur JavaScript', !errs.length, errs.join(' | ')); await ctx.close(); }
 await b.close(); srv.close();
 console.log(`\n${ok} réussis, ${ko} en échec`); process.exit(ko ? 1 : 0);
})();
