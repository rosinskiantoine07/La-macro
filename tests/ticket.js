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

/* (en-tête repris de tests/courses.js) Premier usage des courses : carte « Première fois ? », feuille « Qu'as-tu déjà à la maison ? », placard vide expliqué.
   Lancer : node tests/ticket.js   (captures facultatives : node tests/courses.js /dossier) */
const OUT = process.argv[2] || '';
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
 const ctx = await b.newContext({ ignoreHTTPSErrors: true, viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, serviceWorkers: 'block', locale: 'fr-FR', colorScheme: process.env.SOMBRE ? 'dark' : 'light' });
 await ctx.route(/supabase\.co/, fakeSupa); await ctx.route(/openfoodfacts|jsdelivr/, r => r.abort());
 await ctx.addInitScript(() => { localStorage.setItem('tf_crsm', '1'); localStorage.setItem('tf_sess', JSON.stringify({ at: 'x', rt: 'y', exp: Date.now() + 864e5, email: 't@e.fr' })); localStorage.setItem('tf_foyer', 'f1'); localStorage.setItem('mx:me', 'a'); localStorage.setItem('tf_tuto.a', '1'); localStorage.setItem('lm_tab', 'courses'); });
 const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
 await p.clock.setSystemTime(new Date('2026-12-15T12:30:00'));
 await p.goto(URL0); await p.waitForSelector('nav [data-lm=tab]', { timeout: 15000 }); await p.waitForTimeout(800);
 const shot = async n => { await p.waitForTimeout(350); if (OUT) await p.screenshot({ path: `${OUT}/${n}.png` }); };
 // mêmes règles que l'app pour les lignes du ticket (sans navigateur)
 const items = await p.evaluate(() => RP.liste().items.filter(x => !x.ok).map(x => ({ k: x.k, n: x.n, q: x.q })));
 console.log('  liste : ' + items.map(x => x.n).join(', '));
 check('bouton « Commande drive reçue ? » sous la liste', !!(await p.$('[data-tk=open]')));
 // lignes de ticket : on garde 3 articles de côté (manquants), 1 indisponible, et 2 produits en plus
 const enlever = items.slice(-3).map(x => x.n), indispo = items[2].n;
 const abr = n => n.toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ DE | DU | D'/g, ' ').replace(/ HALAL$/, '');
 const lignes = ['E.LECLERC DRIVE', 'Bon de commande n° 4581230', 'Retrait le 15/12/2026 à 18h30', 'Récapitulatif de votre commande',
  ...items.filter(x => !enlever.includes(x.n)).map((x, i) => x.n === indispo ? `${abr(x.n)} MARQUE REPERE 500G  2,35 €\nIndisponible` : `${i % 3 === 0 ? '2 x ' : ''}${abr(x.n)} ${['MARQUE REPERE', 'BIO', 'LE GAULOIS', 'PANZANI'][i % 4]} ${[500, 1, 250, 720][i % 4]}${i % 4 === 1 ? 'KG' : 'G'}   ${(1 + i * 0.37).toFixed(2).replace('.', ',')} €`),
  'PATE A TARTINER NUTELLA 750G 5,49 €', 'ESSUIE TOUT SOPALIN X6 4,10 €', 'Total TTC 87,40 €', 'Merci de votre visite'];
 const txt = lignes.join('\n');
 await p.click('[data-tk=open]'); await shot('1-ouvrir');
 check('feuille ouverte', !!(await p.$('#tkm .tf-tkfile')));
 await p.evaluate(t => TK.analyser(t), txt); await shot('2-resultat');
 const res = await p.evaluate(() => [...document.querySelectorAll('#tkm .tf-tkr')].map(li => ({ n: li.querySelector('b').textContent, on: li.classList.contains('on'), l: li.querySelector('.tf-tkl').textContent })));
 const R = n => res.find(x => x.n === n);
 enlever.forEach(n => check(`« ${n} » absent du ticket → manquant`, R(n) && !R(n).on, JSON.stringify(R(n))));
 check(`« ${indispo} » indisponible → manquant`, R(indispo) && !R(indispo).on && /Indisponible/.test(R(indispo).l), JSON.stringify(R(indispo)));
 const recus = items.filter(x => !enlever.includes(x.n) && x.n !== indispo);
 const rates = recus.filter(x => !R(x.n)?.on);
 check(`les ${recus.length} articles reçus sont reconnus`, !rates.length, rates.map(x => x.n + ' ← ' + R(x.n)?.l).join(' | '));
 check('Nutella et Sopalin en plus sur le ticket', /NUTELLA/.test(await p.textContent('#tkm')) && /SOPALIN/i.test(await p.textContent('#tkm')));
 check('pas de mention du drive prise pour un produit', !/LECLERC|Total|Bon de commande|Retrait/i.test(await p.evaluate(() => [...document.querySelectorAll('.tf-tkplus li')].map(x => x.textContent).join('|'))));
 // toucher un manquant : coché quand même
 await p.click(`#tkm .tf-tkr:has-text("${enlever[0]}") button`);
 check('un manquant touché devient coché', await p.$eval(`#tkm .tf-tkr:has-text("${enlever[0]}")`, e => e.classList.contains('on')));
 await p.click(`#tkm .tf-tkr:has-text("${enlever[0]}") button`); await shot('3-avant-valider');
 const btn = await p.textContent('#tkm [data-tk=ok]');
 check('bouton compte les reçus', btn.includes(String(recus.length)), btn);
 await p.click('#tkm [data-tk=ok]'); await p.waitForTimeout(400); await shot('4-liste-apres');
 const apres = await p.evaluate(() => RP.liste().items);
 check('reçus cochés dans la liste', recus.every(x => apres.find(y => y.k === x.k)?.ok));
 check('manquants restent à acheter', [...enlever, indispo].every(n => !apres.find(y => y.n === n)?.ok));
 const toast = await p.textContent('body'); check('message avec Annuler', /reste.* à acheter/.test(toast) && /Annuler/.test(toast));
 // ticket illisible
 await p.click('[data-tk=open]'); await p.evaluate(() => TK.analyser('E.LECLERC\nTotal 12,00 €')); check('photo illisible : message clair', /Aucun produit lu/.test(await p.textContent('#tkm')));
 await p.click('#tkm [data-tk=close]'); check('fermer', !(await p.$('#tkm')));
 // photo : scanner, puis les articles retrouvés se cochent un à un ; rien dans la liste avant validation
 { const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAFklEQVR4nGP8z8DAwMDAxMDAwMDAAAANHQEDasKb6QAAAABJRU5ErkJggg==', 'base64');
  const lire = async () => { await p.evaluate(() => { RI.ocr = () => new Promise(r => { window.__fin = r; }); TK.ouvrir(); }); await p.setInputFiles('#tkimg', { name: 't.png', mimeType: 'image/png', buffer: png }); };
  await lire(); check('photo : cadre et balayage pendant la lecture', !!(await p.$('#tkm .tf-scl')));
  const avant = await p.evaluate(() => RP.liste().items.filter(x => x.ok).length); await p.evaluate(n => __fin(n.toUpperCase() + ' 500G 2,30 €'), enlever[0]);
  await p.waitForSelector('#tkm .tf-tkvol li'); check('articles retrouvés montrés, rien de coché dans la liste', avant === await p.evaluate(() => RP.liste().items.filter(x => x.ok).length));
  await p.waitForSelector('#tkm [data-tk=ok]', { timeout: 3000 }); check('puis le détail à valider', true); await p.click('#tkm [data-tk=close]');
  await p.evaluate(() => document.documentElement.classList.add('no-motion')); await lire(); await p.evaluate(n => __fin(n.toUpperCase() + ' 500G 2,30 €'), enlever[0]); await p.waitForTimeout(50);
  check('animations réduites : détail tout de suite', !!(await p.$('#tkm [data-tk=ok]'))); await p.click('#tkm [data-tk=close]'); await p.evaluate(() => document.documentElement.classList.remove('no-motion')); }
 // ligne « Indisponible » seule et partie « Produits indisponibles »
 const L = await p.evaluate(() => TK.lignes('Riz basmati 1kg 2,10 €\nIndisponible\nOignons jaunes 1 kg 1,20 €\nProduits non disponibles :\nCrème fraîche 20 cl\nProduits livrés\nCarottes 1 kg'));
 check('« Indisponible » seul ne vise que la ligne au-dessus', L.find(x => /riz/i.test(x.t))?.abs && !L.find(x => /oignon/i.test(x.t))?.abs, JSON.stringify(L));
 check('partie « Produits non disponibles »', L.find(x => /cr[eè]me/i.test(x.t))?.abs && !L.find(x => /carotte/i.test(x.t))?.abs, JSON.stringify(L));
 // vrai style de ticket (abréviations, marques, poids, prix collés)
 const vrai = await p.evaluate(() => TK.comparer([{ k: 1, n: 'Blanc de poulet' }, { k: 2, n: 'Riz basmati' }, { k: 3, n: 'Oignons' }, { k: 4, n: 'Lait de coco léger' }, { k: 5, n: 'Huile d’olive' }, { k: 6, n: 'Pommes de terre' }, { k: 7, n: 'Lait demi-écrémé' }, { k: 8, n: 'Crème fraîche' }, { k: 9, n: 'Tomates concassées' }, { k: 10, n: 'Bœuf haché 5 %' }, { k: 11, n: 'Courgettes' }, { k: 12, n: 'Œufs' }],
  TK.lignes('FIL POULET LE GAULOIS 720G 9,95\nRIZ BASMATI TAUREAU AILE 1KG 3,49\nOIGNON JAUNE FILET 1KG 1,29\nPDT GRENAILLE 1,5KG 2,79\nLT 1/2 ECR LACTEL 6X1L 6,90\nCR FRAICHE EPAISSE 30% 20CL 1,15\nTOM CONCASSEES CASSEGRAIN 400G 1,09\nVBF HACHE 5%MG CHARAL 2X250G 7,40\nCOURGETTE VRAC 0,812KG 2,03\nOEUFS PLEIN AIR X12 3,80\nHUIL OLIV VIERGE EXTRA PUGET 1L 9,20')).res);
 const nonVu = vrai.filter(x => x.n !== 'Lait de coco léger' && !x.on).map(x => x.n);
 check('abréviations du drive reconnues (FIL POULET, PDT, LT 1/2 ECR, VBF HACHE…)', !nonVu.length, nonVu.join(', '));
 check('lait de coco pas confondu avec le lait demi-écrémé', !vrai.find(x => x.n === 'Lait de coco léger').on, JSON.stringify(vrai.find(x => x.n === 'Lait de coco léger')));
 // bon de commande en tableau (données inventées) : quantités lues, mentions ignorées
 const BON = `Désignation Quantité Prix unitaire TTC Total TTC
FRUITS LÉGUMES (2 produits)
Carotte - 1p 4 0.31 1.24
Origine : FRANCE • Catégorie : EXTRA • Calibre : 20/40MM
Sucrine Eco+ - x2 1 0.85 0.85
Pains wraps La Boulangère - x6 - 370g 1 2.56 2.56
Pâtes Barilla - Spaghettoni n°7 - 500g 1 0.97 0.97
Eau de source Cristaline - 6x1,5L 6 1.16 6.96
Bière blonde Duvel - 8.5%vol - 75cl 3 4.19 12.57
Bacon Saint Azay - 100g 1.51 3.02
LAITIER OEUFS VÉGÉTAL (25 produits)
Total de la commande : 58.67
Mes économies ¹ : - 5.33
2M-68% 1.83
Isey Skyr Pommes cuites - 400
Ail semoule Rustica Flacon - 60g 0.20
grâce aux produits bénéficiant de
bons de réduction immédiats.
Les denrées périssables ne peuvent faire l'objet d'un droit de rétractation
Pour les professionnels : escompte : néant
Pénalités de retard : trois fois le taux d'intérêt légal en vigueur`;
 const P = await p.evaluate(t => DR.produits(t), BON);
 check('tableau : seuls les produits sont lus', P.length === 7, P.map(x => x.t).join(' | '));
 const Q = n => P.find(x => x.t.startsWith(n));
 check('quantités lues (colonne, ou total ÷ prix)', Q('Eau')?.q === 6 && Q('Carotte')?.q === 4 && Q('Bière')?.q === 3 && Q('Bacon')?.q === 2 && Q('Pains')?.q === 1, JSON.stringify(P));
 check('la quantité n’est plus collée au nom', Q('Eau')?.t === 'Eau de source Cristaline - 6x1,5L' && Q('Pains')?.t.includes('x6'), JSON.stringify(P));
 // import « Mon drive » : les quantités arrivent au placard, l'ancien article mal lu est remplacé
 await p.evaluate(() => { const n = 'Eau de source Cristaline - 6x1,5L 6'; MM.setMany({ ...Object.fromEntries(Object.entries(RP.stockAdd(n, 'boissons', 1))), ['mxprod.' + MX.prodKey(n)]: { name: n, from: 'photo', at: '2026-12-01' } }); });
 await p.evaluate(t => DR.review(t), BON);
 check('quantité modifiable avant d’ajouter', (await p.$$('#drm [data-rq]')).length === 7);
 await p.fill('#drm [data-rq="0"]', '5'); await p.click('#drm [data-dr=import]'); await p.waitForTimeout(300);
 const St = await p.evaluate(() => Object.values(MM.S.mxst || {}).filter(Boolean).map(x => [x.n, x.g]));
 const G = n => St.filter(x => x[0].startsWith(n));
 check('placard : Cristaline ×6, une seule ligne', G('Eau de source').length === 1 && G('Eau de source')[0][1] === 6, JSON.stringify(St));
 check('placard : quantité corrigée à la main gardée', G('Carotte')[0]?.[1] === 5, JSON.stringify(G('Carotte')));
 const H = 'Désignation Quantité Prix unitaire Total\n';
 const F = await p.evaluate(t => DR.produits(t), H + 'Total articles 12 1.00 12.00\nSous-total 2 10.00 20.00\nFrais de préparation 1 2.00 2.00\nSacs cabas 2 0.10 0.20\nRemise fidélité 1 1.00 1.00\nYaourt nature x4 1 1.00 1.00\nYaourt nature x4 2 1.00 2.00\nRiz basmati 1kg 2,10');
 check('frais écartés, doublons additionnés, prix unique gardé', F.length === 2 && F[0].q === 3 && /Riz/.test(F[1].t), JSON.stringify(F));
 const C = await p.evaluate(t => DR.produits(t), 'LAIT DEMI ECREME 2 x 0,99 1,98\nYAOURT NATURE BRASSE 2 x 1,00 2,00\nCOCA COLA ZERO 3 x 1,00 3,00\nPAIN DE MIE COMPLET 1,45\nBEURRE DOUX PRESIDENT 2,35\nTOMATES GRAPPES 2,99');
 check('ticket de caisse : aucun produit perdu', C.length === 6, JSON.stringify(C));
 check('captures qui se chevauchent : pas compté deux fois', (await p.evaluate(t => DR.produits(t), H + 'Carotte bio 4 0.31 1.24\f' + H + 'Carotte bio 4 0.31 1.24'))[0].q === 4);
 check('aucune erreur JavaScript', !errs.length, errs.join(' | '));
 console.log(`\n${ok} ok, ${ko} en échec`); await b.close(); srv.close(); process.exit(ko ? 1 : 0);
})();
