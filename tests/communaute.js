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

/* Photo d’un plat, recettes partagées (publier, ajouter, signaler) et dessins de plats. Lancer : node tests/communaute.js   (captures facultatives : node tests/budget.js /dossier) */
const OUT = process.argv[2] || '';
let ok = 0, ko = 0; const check = (nom, vrai, info = '') => { if (vrai) { ok++; console.log('  ok  ' + nom); } else { ko++; console.log('  ÉCHEC  ' + nom + (info ? ' : ' + info : '')); } };
let DOC = { data: { mxp: { a: { name: 'Antoine', but: ['course'], sex: 'h', age: 32, height: 180, weight: 80, ok: { v: 1, at: '2026-12-01' }, part: 'auto', targets: { kcal: 2600, p: 160, c: 300, f: 80 } } },
 mxorg: { m: 'prep' }, mxmp: { '2026-12-14': { d: ['curry', 'wok', 'bowl'], c: 'both', l: 5, who: ['a'] } } }, rev: 1 };
const setPath = (o, p, v) => { const k = p.split('.'); let x = o; k.slice(0, -1).forEach(s => x = x[s] = x[s] && typeof x[s] === 'object' ? x[s] : {}); x[k.at(-1)] = v; };
const delPath = (o, p) => { const k = p.split('.'); let x = o; for (const s of k.slice(0, -1)) { x = x?.[s]; if (!x) return; } delete x[k.at(-1)]; };
const SUIV = { on: false, n: 0 }, PUB = [], ADD = [], REP = [], PROF = [];
const PRIV = { moi: false, autre: false, demande: false, gens: { demandes: [], abonnes: [] } };
async function fakeSupa(route) {
 const u = new URL(route.request().url()), f = u.pathname.split('/').pop(), b = route.request().postDataJSON?.() || {};
 const json = (v, s = 200) => route.fulfill({ status: s, contentType: 'application/json', body: JSON.stringify(v) });
 if (u.pathname.includes('/auth/v1/')) return json({ access_token: 'x', refresh_token: 'y', expires_in: 3600, user: { email: 't@e.fr' }, external: {} });
 if (f === 'tf_my_foyers') return json([{ foyer_id: 'f1', nom: 'Test' }]);
 if (f === 'tf_get') return json({ data: DOC.data, rev: DOC.rev });
 if (f === 'tf_patch') { (b.p_ops || []).forEach(o => o.d ? delPath(DOC.data, o.p) : setPath(DOC.data, o.p, o.v)); DOC.rev++; return json(DOC.rev); }
 if (f === 'tf_pub_publier2' || f === 'tf_pub_publier') { PUB.push(b); return json('11111111-1111-1111-1111-111111111111'); }
 if (f === 'tf_pub_liste3') return json([{ id: 'aaaa', nom: 'Gratin de mamie', data: { ing: { 'pommes de terre': 300, 'crème': 50 }, min: 40 }, photo: null, n_ajouts: 12, n_per: 5, auteur: 'u1', auteur_nom: 'Léa', cree: '2026-12-15T10:00:00Z', mine: false, added: false }]);
 if (PRIV.autre && f === 'tf_prof_get2') return json({ pseudo: 'Léa', bio: 'Cuisine du soir', reseaux: {}, mine: false, prive: true, voit: false, suit: false, demande: PRIV.demande, abonnes: 2, total: 0, recettes: [], seances: [] });
 if (PRIV.autre && f === 'tf_suivre') { PRIV.demande = b.p_on; return json(2); }
 if (f === 'tf_prof_get') return json({ pseudo: 'Léa', bio: 'Cuisine du soir', reseaux: { instagram: 'lea.cuisine' }, mine: false, total: 12, recettes: [{ id: 'aaaa', nom: 'Gratin de mamie', data: { ing: { 'pommes de terre': 300 }, min: 40 }, photo: null, n_ajouts: 12, added: false }] });
 if (f === 'tf_prof_get2') return json({ pseudo: 'Léa', bio: 'Cuisine du soir', reseaux: { instagram: 'lea.cuisine' }, mine: false, abonnes: SUIV.n, suit: SUIV.on, total: 3, recettes: [{ id: 'aaaa', nom: 'Gratin de mamie', data: { ing: { 'pommes de terre': 300 }, min: 40 }, photo: null, n_ajouts: 12, added: false }], seances: [{ id: 'ssss', nom: 'Pecs + épaules', meta: '2 exercices', n_copies: 4 }] });
 if (f === 'tf_suivre') { SUIV.on = b.p_on; SUIV.n = b.p_on ? 1 : 0; return json(SUIV.n); }
 if (f === 'tf_seance_copier') return json({ nom: 'Pecs + épaules', data: { nom: 'Pecs + épaules', es: [{ ex: 'Développé couché', rs: [8, 8, 8] }, { ex: 'Élévations latérales', rs: [12, 12] }] } });
 if (f === 'tf_decouvrir') return json([{ kind: 'seance', id: 'ssss', nom: 'Pecs + épaules', meta: '2 exercices', photo: null, data: { es: [{ ex: 'Développé couché', rs: [8] }] }, auteur: 'u1', pseudo: 'Léa', n: 4 }, { kind: 'recette', id: 'aaaa', nom: 'Gratin de mamie', meta: null, photo: null, data: { ing: { 'pommes de terre': 300 }, et: ['Cuire 20 minutes'], min: 40 }, auteur: 'u1', pseudo: 'Léa', n: 12 }]);
 if (f === 'tf_prof_mascs') return json({ u1: { m: 'constructor', fond: '#DDE6F5' } });
 if (f === 'tf_fil2') return json([{ kind: 'seance', id: 'ssss', nom: 'Pecs + épaules', meta: '2 exercices', photo: null, data: { es: [{ ex: 'Développé couché', rs: [8] }] }, auteur: 'u1', pseudo: 'Léa', n: 4 }]);
 if (f === 'tf_abonnes') return json(PRIV.gens);
 if (f === 'tf_prof_prive') { PRIV.moi = b.p_on; return json(null); }
 if (f === 'tf_abonne_repondre') { const d = PRIV.gens.demandes.find(x => x.u === b.p_user); PRIV.gens = { demandes: PRIV.gens.demandes.filter(x => x !== d), abonnes: b.p_ok ? [...PRIV.gens.abonnes, d] : PRIV.gens.abonnes.filter(x => x.u !== b.p_user) }; return json(null); }
 if (f === 'tf_prof_mine') { const x = PROF.at(-1); return json(x ? { pseudo: x.p_pseudo, bio: x.p_bio, reseaux: x.p_reseaux, prive: PRIV.moi } : null); }
 if (f === 'tf_prof_save') { PROF.push(b); return json(null); }
 if (f === 'tf_pub_liste2') return json([{ id: 'aaaa', nom: 'Gratin de mamie', data: { ing: { 'pommes de terre': 300, 'crème': 50 }, min: 40 }, photo: null, n_ajouts: 12, n_per: 5, auteur_nom: 'Léa', mine: false, added: false }]);
 if (f === 'tf_pub_liste') return json([{ id: 'aaaa', nom: 'Gratin de mamie', data: { ing: { 'pommes de terre': 300, 'crème': 50 }, min: 40 }, photo: null, n_ajouts: 12, mine: false, added: false }]);
 if (f === 'tf_pub_ajouter') { ADD.push(b.p_id); return json({ ing: { 'pommes de terre': 300, 'crème': 50 }, min: 40 }); }
 if (f === 'tf_pub_signaler') { REP.push(b); return json(null); }
 return json(null);
}
(async () => {
 await new Promise(r => srv.listen(0, '127.0.0.1', r));
 const URL0 = `https://localhost:${srv.address().port}/index.html`;
 const b = await pw.chromium.launch({ executablePath: chrome, args: ['--ignore-certificate-errors'] });
 const ctx = await b.newContext({ ignoreHTTPSErrors: true, viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, serviceWorkers: 'block', locale: 'fr-FR' });
 await ctx.route(/supabase\.co/, fakeSupa); await ctx.route(/openfoodfacts|jsdelivr/, r => r.abort());
 await ctx.addInitScript(() => { localStorage.setItem('tf_sess', JSON.stringify({ at: 'x', rt: 'y', exp: Date.now() + 864e5, email: 't@e.fr' })); localStorage.setItem('tf_foyer', 'f1'); localStorage.setItem('mx:me', 'a'); localStorage.setItem('tf_tuto.a', '1'); localStorage.setItem('lm_tab', 'repas'); });
 const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
 await p.clock.setSystemTime(new Date('2026-12-15T12:30:00'));
 await p.goto(URL0); await p.waitForSelector('nav [data-lm=tab]', { timeout: 15000 }); await p.waitForTimeout(800);
 await p.evaluate(() => document.querySelector('[data-rp=pick]')?.click()); await p.waitForTimeout(500);
 if (process.argv[2]) await p.screenshot({ path: process.argv[2] + '/choix-plats.png' });
 check('choix des plats épuré : recherche, 4 boutons, filtres repliés', !!(await p.$('#rpq')) && (await p.$$('.tf-mom button')).length === 4 && !(await p.isVisible('.tf-fpan')) && !!(await p.$('[data-rp=fo]')) && (await p.$$('#rpm .chips button')).length <= 20);
 const n0 = (await p.$$('.tf-lib li')).length; await p.fill('#rpq', 'saumon'); await p.waitForTimeout(300);
 check('recherche par nom filtre la liste', (await p.$$('.tf-lib li')).length < n0 && /Saumon/i.test(await p.textContent('.tf-lib')));
 await p.fill('#rpq', ''); await p.click('[data-rp=close]').catch(() => {}); await p.waitForTimeout(300);
 check('dessins de plats : une illustration par plat, pas une icône', (await p.$$('.tf-gv svg.tf-da')).length >= 1);
 await p.click('[data-rp=pick], [data-rp=choose], .tf-lnks button >> nth=0').catch(() => {});
 await p.evaluate(() => document.querySelector('[data-rp=addplat]')?.click()); await p.waitForTimeout(400);
 if (!(await p.$('[data-rp=new]'))) { await p.evaluate(() => { const b = [...document.querySelectorAll('button')].find(x => /Changer mes plats|Choisir mes plats/.test(x.textContent)); b?.click(); }); await p.waitForTimeout(400); await p.evaluate(() => document.querySelector('[data-rp=addplat]')?.click()); await p.waitForTimeout(400); }
 check('« Recettes des autres » proposé quand on est connecté', !!(await p.$('[data-rp=comm]')));
 await p.click('#rpm [data-rp=comm]'); await p.waitForTimeout(500);
 check('classement : place 1, auteur et compteur de la semaine', /5 personnes l’ont ajoutées cette semaine/.test(await p.textContent('#rpm')) && /par Léa/.test(await p.textContent('#rpm')) && !!(await p.$('.tf-rk.r1')));
 await p.click('[data-rp=cper][data-v=tout]'); await p.waitForTimeout(300); check('un seul sélecteur : semaine, mois, total, récentes', !!(await p.$('[data-rp=cper][data-v=tout].on')) && (await p.$$('#rpm .seg')).length === 1);
 check('carte « Les Toquis » sur l’écran Repas', (await p.$$('.tf-commb')).length === 2);
 await p.click('[data-rp=pfview]'); await p.waitForTimeout(400);
 check('profil public : pseudo, bio, lien Instagram et recettes', /Cuisine du soir/.test(await p.textContent('#rpm')) && (await p.$eval('#rpm a.tf-pfn', a => a.href)) === 'https://www.instagram.com/lea.cuisine/' && /Gratin de mamie/.test(await p.textContent('#rpm')));
 if (process.argv[2]) await p.screenshot({ path: process.argv[2] + '/profil-public.png' });
 await p.click('[data-rp=pfback]'); await p.waitForTimeout(300);
 await p.click('[data-rp=pfedit]'); await p.waitForTimeout(300); await p.fill('#pfps', 'ChefAntoine'); await p.fill('#pfbio', 'Meal prep du dimanche'); await p.fill('#pf-tiktok', '@toque'); await p.click('[data-rp=pfsave]'); await p.waitForTimeout(500);
 check('mon profil public enregistré (réseaux sans @)', PROF.length === 1 && PROF[0].p_pseudo === 'ChefAntoine' && PROF[0].p_reseaux.tiktok === 'toque' && PROF[0].p_bio === 'Meal prep du dimanche', JSON.stringify(PROF));
 check('après enregistrement, mon profil montre mes liens', (await p.$eval('#rpm a.tf-pfn-tiktok', a => a.href)) === 'https://www.tiktok.com/@toque' && !!(await p.$('#rpm [data-rp=pfedit]')));
 await p.click('[data-rp=pfback]'); await p.waitForTimeout(400);
 await p.click('[data-rp=crep]'); await p.click('[data-rp=crepm][data-v=spam]'); await p.waitForTimeout(400);
 check('signalement envoyé et recette masquée', REP.length === 1 && REP[0].p_motif === 'spam' && !/Gratin de mamie/.test(await p.textContent('#rpm')));
 await p.click('[data-rp=back]'); await p.waitForTimeout(300);
 await p.evaluate(() => document.querySelector('[data-rp=addplat]')?.click()); await p.waitForTimeout(300);
 await p.click('[data-rp=new]'); await p.waitForTimeout(300);
 check('créer un plat : photo facultative et case de partage', !!(await p.$('[data-rp=nphoto]')) && !!(await p.$('[data-rp=npub]')));
 await p.fill('#rpnom', 'Mon gratin'); await p.fill('#rpis', 'pomme de terre'); await p.keyboard.press('Enter'); await p.waitForTimeout(300);
 const g = await p.$('[data-rpi=g]'); if (g) await g.fill('300');
 const png = Buffer.from('/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=', 'base64');
 await p.setInputFiles('#rpnph', { name: 'a.jpg', mimeType: 'image/jpeg', buffer: png }).catch(() => {}); await p.waitForTimeout(600);
 await p.click('[data-rp=etadd]'); await p.fill('[data-rpi=et][data-i="0"]', 'Chauffer 3 min'); await p.click('[data-rp=etadd]'); await p.fill('[data-rpi=et][data-i="1"]', 'Ajouter la crème');
 await p.check('[data-rp=npub]').catch(() => {}); await p.waitForTimeout(200); await p.fill('#rpps', 'ChefLéa');
 await p.click('[data-rp=savenew]').catch(() => {}); await p.waitForTimeout(800);
 const mx = Object.values(DOC.data.mxpl || {}); 
 check('plat enregistré (photo gardée si lisible)', mx.length === 1 && mx[0].nom === 'Mon gratin', JSON.stringify(mx).slice(0, 200));
 check('pseudo public envoyé à la place du prénom', PUB[0]?.p_auteur === 'ChefLéa' && Object.values(DOC.data.mxp?.a || {}).includes('ChefLéa') || DOC.data.mxp?.a?.pseudo === 'ChefLéa', JSON.stringify(PUB[0]));
 check('étapes de la recette gardées et partagées', JSON.stringify(mx[0]?.et) === '["Chauffer 3 min","Ajouter la crème"]' && JSON.stringify(PUB[0]?.p_data?.et) === '["Chauffer 3 min","Ajouter la crème"]', JSON.stringify(mx[0]?.et));
 check('plat partagé : envoyé au serveur avec ses ingrédients', PUB.length === 1 && PUB[0].p_nom === 'Mon gratin' && Object.keys(PUB[0].p_data.ing || {}).length >= 1, JSON.stringify(PUB).slice(0, 200));

 // Découvrir, Suivre, séances
 await p.goto(URL0); await p.waitForSelector('nav [data-lm=tab]', { timeout: 15000 }); await p.waitForTimeout(600);
 await p.evaluate(() => document.querySelector('[data-rp=dec]')?.click()); await p.waitForTimeout(600);
 check('Découvrir : mot de Toqui, sans le mot banni', /Bienvenue chez les Toquis/.test(await p.textContent('.tf-mot')) && !/communaut/i.test(await p.textContent('.tf-mot')));
 if (OUT) await p.screenshot({ path: OUT + '/decouvrir.png' });
 await p.click('[data-rp=motx]'); check('mot de Toqui rangé pour de bon', !(await p.$('.tf-mot')) && await p.evaluate(() => Object.keys(localStorage).some(k => /^tf_motdec\../.test(k))));
 check('Découvrir : recettes et séances mélangées', (await p.$$('#rpm .tf-post')).length === 2 && /Pecs \+ épaules/.test(await p.textContent('#rpm')) && /Gratin de mamie/.test(await p.textContent('#rpm')));
 // toucher une recette : ses ingrédients et ses étapes
 await p.click('#rpm .tf-feat .tf-titre, #rpm .tf-mini .tf-titre'); await p.waitForTimeout(300);
 const fi = await p.textContent('#rpf');
 check('toucher une recette ouvre ingrédients et préparation', /Ingrédients pour 1 portion/.test(fi) && /pommes de terre/.test(fi) && /300 g/.test(fi) && /Préparation/.test(fi) && /Cuire 20 minutes/.test(fi), fi);
 if (OUT) await p.screenshot({ path: OUT + '/fiche.png' });
 ADD.length = 0; await p.click('#rpf [data-rp=cadd]'); await p.waitForTimeout(500);
 check('ajouter depuis la fiche', ADD.length === 1 && /Dans ton livre/.test(await p.textContent('#rpf')));
 await p.click('#rpf [data-rp=pfx]'); check('la fiche se ferme, Découvrir reste', !(await p.$('#rpf')) && !!(await p.$('#rpm .tf-post')));
 await p.fill('#rpdq', 'pecs'); await p.waitForTimeout(900);
 check('Découvrir : « pecs » propose la séance du muscle', !!(await p.$('#rpdres [data-rp=dmusc][data-v=pecs]')));
 await p.fill('#rpdq', 'pâte'); await p.waitForTimeout(900);
 check('Découvrir : « pâte » propose des plats', (await p.$$('#rpdres [data-rp=dplat]')).length >= 1 && /Pâtes/.test(await p.textContent('#rpdres')));
 await p.fill('#rpdq', ''); await p.waitForTimeout(900);
 await p.click('#rpm [data-rp=dtab][data-v=seance]'); await p.waitForTimeout(300);
 check('filtre Séances', (await p.$$('#rpm .tf-post')).length === 1);
 await p.click('#rpm [data-rp=dfo]'); await p.click('#rpm [data-rp=dmus][data-v="Jambes"]'); await p.waitForTimeout(200);
 check('filtre muscle masque une séance sans ce muscle', (await p.$$('#rpm .tf-post')).length === 0);
 await p.click('#rpm [data-rp=dmus][data-v="Jambes"]'); await p.click('#rpm .tf-who'); await p.waitForTimeout(500);
 if (OUT) await p.screenshot({ path: OUT + '/profil-suivre.png' });
 check('profil : bouton Suivre et abonnés', /Suivre/.test(await p.textContent('#rpm .tf-suivre')) && /abonné/.test(await p.textContent('#rpm .tf-pfst')));
 await p.click('#rpm [data-rp=pfsuit]'); await p.waitForTimeout(400);
 check('Suivre : abonné et compteur', SUIV.on && /Abonné/.test(await p.textContent('#rpm .tf-suivre')) && /1\s*abonné/.test(await p.textContent('#rpm .tf-pfst')));
 await p.click('#rpm [data-rp=ptab][data-v=s]'); await p.waitForTimeout(300);
 check('onglet Séances du profil', /Pecs \+ épaules/.test(await p.textContent('#rpm')));
 await p.click('#rpm [data-rp=scopy]'); await p.waitForTimeout(800);
 check('Copier une séance : devient une séance libre', await p.evaluate(() => /Développé couché/.test(document.body.innerText)));
 // Recettes : 7 filtres, et le choix d'un plat depuis le planning propose les mêmes
 Object.assign(DOC.data, { mxorg: { m: 'grille' }, mxmp: {}, mxpl: { mien: { nom: 'Mon gratin', ing: { 'pommes de terre': 300 }, min: 30 } } }); DOC.rev++; ADD.length = 0;
 await p.evaluate(() => localStorage.setItem('lm_tab', 'repas')); await p.goto(URL0); await p.waitForSelector('nav [data-lm=tab]', { timeout: 15000 }); await p.waitForTimeout(800); await p.evaluate(() => MM.go('repas')); await p.waitForTimeout(500);
 const F = 'Toutes|Mon livre|Avec mon placard|De l’app|Les Toquis', lab = s => p.$$eval(s, L => L.map(x => x.textContent).join('|')), G = () => DOC.data.mxmp?.['2026-12-14']?.g || {}, total = await p.evaluate(() => RP.PLATS.length);
 await p.click('[data-rg=rtab][data-v=rec]'); await p.waitForTimeout(600);
 await p.click('#app [data-rg=rtfo]'); await p.waitForTimeout(300);
 check('Recettes : 7 filtres, « De l’app » derrière « Filtres »', (await p.$$eval('#app [data-rg=rtf]', e => e.length)) === 7, await lab('#app [data-rg=rtf]'));
 const tout = await p.textContent('#app'); check('Toutes réunit mon livre et les Toquis', /Mon gratin/.test(tout) && /Gratin de mamie/.test(tout));
 await p.click('[data-rg=rtf][data-v=livre]'); await p.waitForTimeout(300); check('Mon livre : seulement mes recettes', (await p.$$('#app .tf-gc')).length === 1);
  await p.click('[data-rg=rtf][data-v=app]'); await p.waitForTimeout(300); await p.click('#app .tf-gc [data-rg=livre]'); await p.waitForTimeout(300);
  check('recherche : le cœur ajoute un plat de l’app au livre', (await p.getAttribute('#app .tf-gc [data-rg=livre]', 'aria-pressed')) === 'true');
  check('un seul cœur par plat', !(await p.$('#app .tf-gc:has([data-rg=livre]) .tf-lv')));
  await p.click('[data-rg=rtf][data-v=livre]'); await p.waitForTimeout(300); check('Mon livre : mes recettes et le plat ajouté', (await p.$$('#app .tf-gc')).length === 2);
  await p.click('#app .tf-gc [data-rg=livre]'); await p.waitForTimeout(300); check('le cœur retire le plat', (await p.$$('#app .tf-gc')).length === 1);
 await p.click('[data-rg=rtf][data-v=app]'); await p.waitForTimeout(300); check('De l’app : ni les miennes ni celles des Toquis', !/Mon gratin|Gratin de mamie/.test(await p.textContent('#app')));
 await p.click('[data-rg=rtab][data-v=plan]'); await p.waitForTimeout(300);
 const slot = async k => { await p.click(`#app [data-rg=slot][data-k=${k}]`); await p.waitForTimeout(700); }, N = () => p.$$eval('#rpm .tf-gres li', L => L.length);
 await slot('d2');
 check('planning : filtres rangés derrière « + »', !(await p.isVisible('#rpm .tf-fpan')));
 await p.click('#rpm [data-rg=gsfo]'); await p.waitForTimeout(300);
 check('planning : mêmes 5 filtres', (await lab('#rpm [data-rg=gsf]')) === F.replace('|Desserts', ''), await lab('#rpm [data-rg=gsf]'));
 check('planning : recherche et filtres défilent avec la liste, seul le titre reste', await p.evaluate(() => { const h = document.querySelector('#rpm .sheet .mx-top'); return !h.querySelector('.tf-srow, .tf-fpan, .tf-g2') && !!h.querySelector('#rpmt'); }));
 check('planning, Toutes : d’abord des suggestions', (await N()) < 25 && !!(await p.$('#rpm [data-rg=gsall]')), await N());
 await p.click('#rpm [data-rg=gsall]'); await p.waitForTimeout(300);
 check('planning, Toutes : tous les plats après « Voir tous les plats »', (await N()) === total + 2, `${await N()} / ${total + 2}`);
 if (OUT) await p.screenshot({ path: OUT + '/creneau.png' });
 await p.click('#rpm [data-rg=gsf][data-v=app]'); await p.waitForTimeout(200); check('planning, De l’app : tous les plats de l’app', (await N()) === total, await N());
 await p.click('#rpm [data-rg=gsf][data-v=livre]'); await p.waitForTimeout(200); check('planning, Mon livre : ma recette', (await N()) === 1 && /Mon gratin/.test(await p.textContent('#rpm .tf-gres')));
 await p.click('#rpm [data-rg=voir]'); await p.waitForTimeout(300);
 check('planning : toucher un plat ouvre sa fiche (ingrédients, bouton « Mettre »), sans rien placer', !!(await p.$('#rpm .tf-ing')) && !!(await p.$('#rpm [data-rg=mettre]')) && !G().d2);
 await p.click('#rpm [data-rg=rgback]'); await p.waitForTimeout(300);
 check('planning : retour à la recherche, même filtre', (await N()) === 1 && !!(await p.$('#rpm [data-rg=set]')));
 await p.click('#rpm [data-rg=set]'); await p.waitForTimeout(500); check('un plat de mon livre va dans le repas touché', G().d2 === 'umien', JSON.stringify(DOC.data.mxmp));
 await slot('d3'); await p.click('#rpm [data-rg=gsfo]'); await p.click('#rpm [data-rg=gsf][data-v=comm]'); await p.waitForTimeout(600); await p.click('#rpm [data-rg=setpub]'); await p.waitForTimeout(800);
 const aj = Object.keys(DOC.data.mxpl).find(k => DOC.data.mxpl[k].de === 'aaaa');
 check('une recette des Toquis entre dans mon livre et dans le repas touché', !!aj && G().d3 === 'u' + aj && ADD.length === 1, JSON.stringify(G()));
 await slot('d4'); await p.click('#rpm [data-rg=gsfo]'); await p.click('#rpm [data-rg=gsf][data-v=comm]'); await p.waitForTimeout(600); await p.click('#rpm [data-rg=setpub]'); await p.waitForTimeout(800);
 check('la remettre un autre jour ne la copie pas deux fois', G().d4 === 'u' + aj && ADD.length === 1 && Object.keys(DOC.data.mxpl).length === 2, JSON.stringify(G()));
 check('aucune erreur JS', !errs.length, errs.join(' | '));
 /* « Profil public » depuis le Profil : on voit son profil, ses liens, et ça se ferme (bogue vu sur Mac) */
 await p.setViewportSize({ width: 1440, height: 900 });
 const ouvrir = async () => { await p.evaluate(() => { document.querySelector('#rpm')?.remove(); MM.go('profil'); }); await p.waitForTimeout(500); await p.click('#app [data-rp=monprofil]'); await p.waitForTimeout(500); };
 await ouvrir();
 check('Profil public : mon profil et mes liens s’affichent', !!(await p.$('#rpm a.tf-pfn-tiktok')) && !(await p.$('#pfps')));
 if (process.argv[2]) await p.screenshot({ path: process.argv[2] + '/mon-profil-mac.png' });
 await p.click('#rpm [data-rp=close]'); await p.waitForTimeout(400);
 check('Profil public : la croix ferme la page', !(await p.$('#rpm')));
 await ouvrir(); await p.keyboard.press('Escape'); await p.waitForTimeout(400);
 check('Profil public : la touche Échap ferme la page', !(await p.$('#rpm')));
 await ouvrir(); await p.click('#rpm [data-rp=pfedit]'); await p.waitForTimeout(400);
 await p.fill('#pf-instagram', 'https://www.instagram.com/toqueforme/?igsh=abc'); await p.click('[data-rp=pfsave]'); await p.waitForTimeout(500);
 check('lien Instagram collé en entier : identifiant gardé et lien affiché', PROF.at(-1).p_reseaux.instagram === 'toqueforme' && (await p.$eval('#rpm a.tf-pfn-instagram', a => a.href)) === 'https://www.instagram.com/toqueforme/', JSON.stringify(PROF.at(-1)));
 await p.click('#rpm [data-rp=close]'); await p.waitForTimeout(400);
 check('après modification, la croix ferme toujours', !(await p.$('#rpm')));
 /* depuis Découvrir : le retour est visible et Échap revient en arrière */
 await p.setViewportSize({ width: 390, height: 844 });
 await p.evaluate(() => { document.querySelector('#rpm:not(.tf-pg)')?.remove(); MM.go('decouvrir'); }); await p.waitForTimeout(900);
 await p.click('#rpm.tf-pg [data-rp=pfview] >> nth=0'); await p.waitForTimeout(500);
 check('profil ouvert depuis Découvrir : flèche retour visible', await p.isVisible('#rpm [data-rp=pfback]'));
 await p.click('#rpm [data-rp=ptab][data-v=s]'); await p.waitForTimeout(300);
 check('séances d’un profil : pas de « par 1 »', !/par \d/.test(await p.textContent('#rpm')));
 await p.keyboard.press('Escape'); await p.waitForTimeout(500);
 check('profil ouvert depuis Découvrir : Échap revient à Découvrir', !!(await p.$('#rpm.tf-pg #rpdq')) && !(await p.$('#rpm [data-rp=pfback]')));
 /* profil privé */
 PRIV.gens = { demandes: [{ u: 'u7', pseudo: 'Marc' }], abonnes: [] };
 await p.evaluate(() => MM.go('profil')); await p.waitForTimeout(500); await p.click('#app [data-rp=monprofil]'); await p.waitForTimeout(500);
 check('mon profil : la demande d’abonnement s’affiche', /Demandes d’abonnement/.test(await p.textContent('#rpm')) && /Marc/.test(await p.textContent('#rpm')));
 await p.click('#rpm [data-rp=pfok]'); await p.waitForTimeout(400);
 check('accepter : la personne passe dans les abonnés', !(await p.$('#rpm [data-rp=pfok]')) && /Mes abonnés \(1\)/.test(await p.textContent('#rpm')));
 await p.click('#rpm [data-rp=pfedit]'); await p.waitForTimeout(400); await p.check('#pfprive'); await p.click('[data-rp=pfsave]'); await p.waitForTimeout(600);
 check('case « Profil privé » enregistrée', PRIV.moi === true && /Profil privé/.test(await p.textContent('#rpm')));
 if (process.argv[2]) await p.screenshot({ path: process.argv[2] + '/prive-moi.png' });
 await p.click('#rpm [data-rp=pfedit]'); await p.waitForTimeout(400);
 check('la case reste cochée', await p.isChecked('#pfprive'));
 if (process.argv[2]) await p.screenshot({ path: process.argv[2] + '/prive-case.png' });
 PRIV.autre = true;
 await p.evaluate(() => { document.querySelector('#rpm')?.remove(); MM.go('decouvrir'); }); await p.waitForTimeout(900);
 await p.click('#rpm.tf-pg [data-rp=pfview] >> nth=0'); await p.waitForTimeout(500);
 check('profil privé d’un autre : rien à voir, bouton « Demander à suivre »', /Ce profil est privé/.test(await p.textContent('#rpm')) && /Demander à suivre/.test(await p.textContent('#rpm .tf-suivre')) && !(await p.$('#rpm [data-rp=ptab]')));
 await p.click('#rpm .tf-suivre'); await p.waitForTimeout(500);
 check('après la demande : « Demande envoyée »', /Demande envoyée/.test(await p.textContent('#rpm .tf-suivre')));
 if (process.argv[2]) await p.screenshot({ path: process.argv[2] + '/prive-autre.png' });
 await b.close(); srv.close();
 console.log(`\n${ok} ok, ${ko} échec(s)`); process.exit(ko ? 1 : 0);
})();
