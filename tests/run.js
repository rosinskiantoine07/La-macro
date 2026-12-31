/* Tests des calculs de Toque & Forme : étapes de la semaine, liste de courses, portions, charges muscu, abonnement.
   Lancer : node tests/run.js   (il faut Playwright et Chrome : npm i -g playwright && npx playwright install chromium) */
const path = require('path'), fs = require('fs');
let pw; try { pw = require('playwright'); } catch (e) { pw = require(require('child_process').execSync('npm root -g').toString().trim() + '/playwright'); }
const ROOT = path.resolve(__dirname, '..'), url = 'file://' + path.join(ROOT, 'conditions.html');
const chrome = ['/usr/bin/google-chrome', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find(p => fs.existsSync(p));
let ok = 0, ko = 0;
const check = (nom, vrai, info = '') => { if (vrai) { ok++; console.log('  ok  ' + nom); } else { ko++; console.log('  ÉCHEC  ' + nom + (info ? ' : ' + info : '')); } };

(async () => {
 const b = await pw.chromium.launch(chrome ? { executablePath: chrome } : {});
 const fresh = async (abo = '') => {
  const p = await b.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(url);
  await p.evaluate(() => { document.body.innerHTML = '<main id="app"></main>'; window.MM = { S: { mxorg: { m: 'prep' } }, setMany: o => { for (const k in o) { const ks = k.split('.'); let c = MM.S; ks.slice(0, -1).forEach(x => c = c[x] = c[x] || {}); if (o[k] === undefined) delete c[ks.at(-1)]; else c[ks.at(-1)] = o[k]; } }, rerender() {}, toast() {} }; window.MX = { me: () => 'a' }; });
  for (const f of ['native.js', 'repas.js', 'muscu.js']) await p.addScriptTag({ path: path.join(ROOT, f) });
  await p.addScriptTag({ content: fs.readFileSync(path.join(ROOT, 'abo.js'), 'utf8').replace("const RC_KEY = '';", `const RC_KEY = '${abo}';`) });
  return { p, errs };
 };

 console.log('Choix de la semaine');
 { const { p, errs } = await fresh();
  const r = await p.evaluate(() => {
   localStorage.removeItem('tf_wksel');
   const o = {}, c = RP.curWeek(), ids = RP.PLATS.slice(0, 2).map(x => x.id);
   MM.S.mxp = { a: { name: 'Antoine', part: 1 } };
   const d = new Date(c + 'T12:00'); d.setDate(d.getDate() + 7); const nx = d.toISOString().slice(0, 10);
   const h = RP.view(); o.n = ((/<select data-rpc="wksel"[\s\S]*?<\/select>/.exec(h) || [''])[0].match(/<option value=/g) || []).length; o.on = /<option value="([^"]+)" selected/.exec(h)?.[1];
   RP.setWeek(nx); o.sel = RP.weekKey(); o.plan = RP.plan().wk;
   MM.S.mxmp = { [nx]: { d: ids, c: 'midi', k: [] } };
   o.listeNx = RP.restants(); o.listeCur = RP.restants(c); o.prevus = RP.prevus('a').length;
   o.courses = /Pour la semaine du/.test(RP.courses()); o.badge = /tf-wn/.test(RP.courses());
   RP.setWeek('2000-01-03'); o.vieux = RP.weekKey();
   RP.setWeek(c); o.retour = RP.weekKey() === c && !localStorage.getItem('tf_wksel');
   return { ...o, c, nx }; });
  check('4 semaines au choix, la semaine en cours choisie par défaut', r.n === 4 && r.on === r.c, JSON.stringify(r));
  check('choisir la semaine prochaine : Repas passe dessus', r.sel === r.nx && r.plan === r.nx);
  check('la liste de courses suit la semaine choisie', r.listeNx > 0 && r.listeCur === 0, `${r.listeNx} / ${r.listeCur}`);
  check('le journal du jour reste sur la semaine en cours', r.prevus === 0);
  check('Courses dit pour quelle semaine est la liste', r.courses);
  check('pastille avec le nombre de plats choisis', r.badge);
  check('une semaine passée est oubliée', r.vieux === r.c);
  check('revenir à cette semaine efface le choix', r.retour);
  check('pas d’erreur JS (semaines)', !errs.length, errs.join(' | '));
  await p.close(); }

 console.log('Viande au choix');
 { const { p, errs } = await fresh();
  const r = await p.evaluate(() => {
   localStorage.removeItem('tf_wksel'); const o = {};
   MM.S.mxp = { a: { name: 'Antoine', part: 1 }, c: { name: 'Coraline', part: 0.8, nogo: ['halal'] } };
   const cu = RP.byId('curry'), bf = RP.byId('curry~boeuf');
   o.opts = cu.vopts.join(','); o.nomB = bf.nom; o.ingB = Object.keys(bf.ing).includes('Bœuf émincé') && !Object.keys(bf.ing).includes('Blanc de poulet');
   o.kcalDiff = bf.kcal !== cu.kcal; o.tofuVege = RP.byId('curry~tofu').tags.includes('vege') && !RP.byId('curry~tofu').tags.includes('viande');
   o.fajitas = RP.byId('fajitas').nom + ' / ' + RP.byId('fajitas~dinde').nom;
   o.bolo = RP.byId('bolo').vopts.join(',') + ' / ' + RP.byId('bolo~vege').nom;
   o.etapes = RP.etapes('curry~boeuf'); o.etPoulet = o.etapes.some(e => /poulet/i.test(e));
   o.pasCrev = !RP.byId('hachis').vopts.includes('crevettes'); o.faux = RP.byId('curry~truc')?.id === 'curry' && RP.byId('bolo~poulet')?.id === 'bolo';
   o.rizhache = RP.byId('rizhache').vopts.join(','); o.dec = RP.decoupe('des chips couches mayonnaise pommes de terre jambon blanc 6 œufs lait 2').map(x => (x.q ? x.q + ' ' : '') + x.n).join(' | ');
   o.steak = !RP.byId('fritessteak').vf;
   const avant = MM.S.mxl; MM.S.mxl = Object.fromEntries(['Biftecks', 'Bifteck', 'Entrecôte', 'Pavé de cabillaud', 'Poivrons', 'Yaourts nature', 'Bouillon de poulet', 'Thon', 'Truc'].map((n, i) => ['r' + i, { n }]));
   const T = RP.courses(); o.ray = Object.keys(MM.S.mxl).map(id => (T.slice(0, T.indexOf(`data-id="${id}"`)).match(/data-ray="[^"]*"/g) || ['?']).pop().replace(/data-ray=|"/g, '')).join(' '); MM.S.mxl = avant;
   const nb = t => RP.decoupe(t).map(x => (x.q ? x.q + ' ' : '') + x.n).join(' | ');
   o.nb = ['cinq steaks hachés', 'un kilo et demi de pommes de terre', 'vingt et un yaourts', 'une douzaine d’œufs', 'deux cent cinquante grammes de beurre', 'quatre-vingt-dix capsules', 'un quatre-quarts', 'pizza quatre fromages', 'une salade et du lait demi-écrémé'].map(nb).join(' / ');
   o.qual = nb('légume grillé poulet rôti rôti de porc café poivrons grillés pâté saumon fumé steak rôti de boeuf');
   o.gr = ['1000GR steak', 'steak 1000GR', '100g de bifteck', '1kg poulet', '500 gr de viande hachée', 'mille grammes de boeuf', 'steak 2x125g'].map(nb).join(' / ');
   { const av = MM.S.mxl; MM.S.mxl = { c1: { n: 'Steak surgelé' }, c2: { n: 'Poulet' } }; MM.S.mxld = { poulet: { z: 'congel' } };
     const h = RP.courses(); o.cg = ['c1', 'c2'].map(id => (h.slice(0, h.indexOf(`data-id="${id}"`)).match(/data-ray="[^"]*"/g) || ['?']).pop().replace(/data-ray=|"/g, '')).join(' '); MM.S.mxl = av; delete MM.S.mxld; }
   o.fautes = ['steack haché', 'biftek', 'yahourts', 'tomattes', 'poullet', 'courgetes', 'beure', 'sapin', 'boules de pétanque', 'poivre', 'danette', 'saucisson'].map(nb).join(' / ');
   o.rel = ['banette', 'lait chocolaté', 'compte', 'poison', 'sucre glace', 'foie gras', 'glace à la vanille', 'litière chat', '500 grs de riz', 'sept up', 'pain neuf'].map(nb).join(' / ');
   o.mots = nb('dinde faux filet poivrons deux biftecks chou fleur saint nectaire vache qui rit deux faux filets');
   const c = RP.curWeek(); MM.S.mxmp = { [c]: { d: ['curry~porc', 'bolo'], c: 'midi', k: [] } };
   const L = RP.courses(); o.listePorc = /Filet mignon de porc/.test(L); o.listePoulet = /Blanc de poulet/.test(L);
   o.view = /Curry coco et riz|Porc curry/.test(RP.view());
   return o; });
  check('le curry propose poulet, dinde, bœuf, porc, crevettes, tofu', r.opts === 'poulet,dinde,boeuf,porc,crevettes,tofu', r.opts);
  check('version bœuf : nom, ingrédient et calories changent', r.nomB === 'Bœuf curry coco et riz' && r.ingB && r.kcalDiff, r.nomB);
  check('version tofu rangée en végétarien', r.tofuVege);
  check('nouveau plat à modèle de nom', r.fajitas === 'Fajitas au poulet, poivrons et oignons / Fajitas à la dinde, poivrons et oignons', r.fajitas);
  check('bolognaise : seulement bœuf ou végé (pas de poulet ni de porc)', r.bolo === 'boeuf,vege / Pâtes bolognaise légère végé', r.bolo);
  check('riz viande hachée : toutes les viandes hachées', r.rizhache === 'boeuf,poulet,porc,vege', r.rizhache);
  check('nombres dictés en chiffres, noms de produits gardés', r.nb === '5 Steaks hachés / 1,5 kg Pommes de terre / 21 Yaourts / 12 Œufs / 250 g Beurre / 90 Capsules / Quatre-quarts / Pizza quatre fromages / Salade | Lait demi-écrémé', r.nb);
  check('articles écrits ou dictés rangés dans le bon rayon', r.ray === 'Frigo Frigo Frigo Frigo Fruits et légumes Frigo Épicerie Épicerie Ajouts', r.ray);
  check('noms en plusieurs mots gardés entiers (faux filet, chou fleur…)', r.mots === 'Dinde | Faux filet | Poivrons | 2 Biftecks | Chou fleur | Saint nectaire | Vache qui rit | 2 Faux filets', r.mots);
  check('« légumes grillés » reste un seul article', r.qual === 'Légume grillé | Poulet rôti | Rôti de porc | Café | Poivrons grillés | Pâté | Saumon fumé | Steak | Rôti de boeuf', r.qual);
  check('quantités en g et kg : 1000GR, 100g, 1kg, mille grammes', r.gr === '1000 g Steak / 1000 g Steak / 100 g Bifteck / 1 kg Poulet / 500 g Viande hachée / 1000 g Boeuf / 2x125 g Steak', r.gr);
  check('viande surgelée ou mise au congélo : section Congélo', r.cg === 'Congélo Congélo', r.cg);
  check('fautes courantes corrigées, le reste laissé tel quel', r.fautes === 'Steak haché / Bifteck / Yaourts / Tomates / Poulet / Courgettes / Beurre / Sapin / Boules de pétanque / Poivre / Danette / Saucisson', r.fautes);
  check('retours de relecture : mots vrais non corrigés, noms composés, surgelés, grs, crème solaire', r.rel === 'Banette / Lait chocolaté / Compte / Poison / Sucre glace / Foie gras / Glace à la vanille / Litière chat / 500 g Riz / Sept up / Pain neuf', r.rel);
  check('dictée sans virgules : un article par produit', r.dec === 'Chips | Couches | Mayonnaise | Pommes de terre | Jambon blanc | 6 Œufs | 2 Lait', r.dec);
  check('étapes réécrites avec la viande choisie et un conseil', !r.etPoulet && /bœuf/.test(r.etapes[0]), JSON.stringify(r.etapes.slice(0, 2)));
  check('pas de crevettes dans le hachis, steak haché non modifiable, option inconnue ou retirée = plat de base', r.pasCrev && r.steak && r.faux);
  check('la liste de courses suit la viande choisie', r.listePorc && !r.listePoulet);
  const f = await p.evaluate(() => { document.body.insertAdjacentHTML('beforeend', '<div id="rpm"><div class="sheet"></div></div>'); MM.S.mxmp = {};
   document.querySelector('#app').innerHTML = RP.view(); document.querySelector('[data-rp=pick]')?.click();
   const q = s => [...document.querySelectorAll(s)]; const sl = q('#rpm [data-rpc=vf]')[0]; sl.value = 'boeuf'; sl.dispatchEvent(new Event('change', { bubbles: true }));
   const noms = q('#rpm [data-rp=tog] b').map(x => x.textContent), ids = q('#rpm [data-rp=tog]').map(x => x.dataset.id);
   q('#rpm [data-rp=tog][data-id="curry~boeuf"]')[0].click(); q('#rpm [data-rp=ok]')[0].click();
   const pas = ids.filter(id => !Object.keys(RP.byId(id).ing).some(n => /bœuf/i.test(n))); return { pas, n: noms.length, tous: !pas.length, curry: ids.includes('curry~boeuf'), plan: RP.plan().d.join(',') }; });
  check('filtre Bœuf : tous les plats montrés sont au bœuf', f.n > 20 && f.tous, JSON.stringify(f).slice(0, 300));
  check('choisir un plat dans ce filtre le met au bœuf dans la semaine', f.curry && f.plan === 'curry~boeuf', f.plan);
  check('aucune erreur JS', !errs.length, errs.join(' | '));
  await p.close(); }

 console.log('Repas et courses');
 { const { p, errs } = await fresh();
  const r = await p.evaluate(() => {
   const wk = RP.weekKey(), ids = RP.PLATS.slice(0, 3).map(x => x.id), o = {};
   const lit = h => { const d = document.createElement('div'); d.innerHTML = h; return { p: [...d.querySelectorAll('.card button.p.big')].map(x => x.textContent.trim()), cuit: d.querySelectorAll('[data-rp=cuit]').length }; };
   MM.S.mxp = { a: { name: 'Antoine', part: 'auto', targets: { kcal: 2600 } }, b: { name: 'Julie', part: 'auto', targets: { kcal: 1800 } } };
   MM.S.mxmp = { [wk]: { d: ids, c: 'midi', k: [] } };
   o.acheter = lit(RP.view()); o.reste = RP.restants();
   const keys = [...document.createRange().createContextualFragment(RP.courses()).querySelectorAll('[data-k]')].map(x => x.dataset.k);
   MM.S.mxlc = { [wk]: Object.fromEntries(keys.map(k => [k, 1])) }; o.reste2 = RP.restants(); o.cuisiner = lit(RP.view());
   MM.S.mxmp[wk].k = ids; o.manger = lit(RP.view());
   o.slots = RP.slots(RP.plan()).length; MM.S.mxmp[wk].c = 'both'; o.slots2 = RP.slots(RP.plan()).length;
   MM.S.mxmp[wk].c = 'midi';
   o.por = ids.map(id => RP.portions(id, RP.plan()));
   return o; });
  check('étape Acheter : un seul bouton principal, la liste', r.acheter.p.length === 1 && /Ma liste · \d+ à acheter/.test(r.acheter.p[0]), JSON.stringify(r.acheter.p));
  check('étape Acheter : « J’ai cuisiné » reste possible (on peut cuisiner sans tout cocher)', r.acheter.cuit === 3, r.acheter.cuit);
  check('la liste de courses n’est pas vide', r.reste > 0, r.reste);
  check('tout coché : plus rien à acheter', r.reste2 === 0, r.reste2);
  check('étape Cuisiner : le plan de cuisson est le bouton principal', r.cuisiner.p.length === 1 && /Plan de cuisson/.test(r.cuisiner.p[0]), JSON.stringify(r.cuisiner.p));
  check('étape Cuisiner : « J’ai cuisiné » sur chaque plat', r.cuisiner.cuit === 3);
  check('étape Manger : plus de bouton principal', r.manger.p.length === 0);
  check('midis : 5 repas, midis et soirs : 10', r.slots === 5 && r.slots2 === 10, `${r.slots}/${r.slots2}`);
  check('portions : une par personne et par plat', r.por.every(x => x.length === 2), JSON.stringify(r.por.map(x => x.length)));
  check('portions : on ne plante pas l’affichage', errs.length === 0, errs.join(' | '));
  await p.close(); }

 console.log('Recette : poids par personne et quantité crue à cuire');
 { const { p, errs } = await fresh();
  const r = await p.evaluate(() => {
   const wk = RP.weekKey();
   MM.S.mxp = { a: { name: 'Antoine', part: 'auto', targets: { kcal: 2600 } }, c: { name: 'Coraline', part: 'auto', targets: { kcal: 1800 } } };
   MM.S.mxmp = { [wk]: { d: ['bolo'], c: 'midi', k: [] } };
   const pp = RP.parPersonne('bolo'), A = pp.pers[0].items.find(x => x.nom === 'Pâtes'), C = pp.pers[1].items.find(x => x.nom === 'Pâtes');
   const pa = pp.cuire.find(x => x.nom === 'Pâtes');
   document.querySelector('#app').innerHTML = '<div id="rpm"><div class="sheet"></div></div>';
   return { A, C, pa, n: pp.n, cuire: pp.cuire.map(x => x.nom) }; });
  const g = t => parseInt(t);
  check('pâtes : poids cuit par personne, plus grand pour Antoine', r.A?.cuit && r.C?.cuit && g(r.A.txt) > g(r.C.txt), JSON.stringify([r.A, r.C]));
  check('pâtes : quantité crue à cuire pour la semaine (≈ cuit / 2,3)', r.pa && Math.abs(parseFloat(r.pa.cuit.replace(',', '.')) * (/kg/.test(r.pa.cuit) ? 1000 : 1) / (parseFloat(r.pa.cru.replace(',', '.')) * (/kg/.test(r.pa.cru) ? 1000 : 1)) - 2.3) < 0.15, JSON.stringify(r.pa));
  check('viande aussi à peser crue, pas les tomates', r.cuire.includes('Bœuf haché 5 %') && !r.cuire.includes('Tomates concassées'), JSON.stringify(r.cuire));
  check('pas d’erreur', !errs.length, errs.join(' | '));
  await p.close(); }

 console.log('Repas : bouton « J’ai cuisiné »');
 { const { p, errs } = await fresh();
  await p.evaluate(() => { const wk = RP.weekKey(), ids = RP.PLATS.slice(0, 2).map(x => x.id);
   MM.S.mxp = { a: { name: 'Antoine', part: 'auto', targets: { kcal: 2600 } } }; MM.S.mxmp = { [wk]: { d: ids, c: 'midi', k: [] } };
   for (const n in RP.besoin({ ...RP.plan(), k: [] }, ids[0])) MM.setMany(RP.stockAdd(n, 'frigo', 5000));
   MM.rerender = () => { document.getElementById('app').innerHTML = RP.view(); }; MM.rerender(); window.__toasts = []; MM.toast = (m, u) => __toasts.push({ m, u }); });
  const id = await p.evaluate(() => RP.PLATS[0].id);
  await p.click(`[data-rp=cuit][data-id="${id}"]`);
  const r = await p.evaluate(id => ({ k: RP.plan().k, t: __toasts.map(x => x.m), st: Object.values(MM.S.mxst || {}).filter(x => x.g < 5000).length }), id);
  check('« J’ai cuisiné » marque le plat comme cuisiné', r.k.includes(id), JSON.stringify(r.k));
  check('« J’ai cuisiné » retire les ingrédients du placard et l’annonce', r.st > 0 && r.t.some(x => /Bon appétit/.test(x)), JSON.stringify(r));
  await p.evaluate(() => MM.rerender()); await p.click(`[data-rp=cuit][data-id="${id}"]`);
  check('un 2e appui annule « Cuisiné »', !(await p.evaluate(() => RP.plan().k)).includes(id));
  check('« J’ai cuisiné » sans erreur', errs.length === 0, errs.join(' | '));
  await p.close(); }

 console.log('Créer mon plat : recherche en tapant, cru ou cuit');
 { const { p, errs } = await fresh();
  await p.addScriptTag({ path: path.join(ROOT, 'aliments.js') });
  await p.evaluate(() => { MM.S.mxp = { a: { name: 'Antoine', ok: 1 } }; document.body.insertAdjacentHTML('beforeend', '<button id="go" data-rp="pick">x</button>'); });
  await p.click('#go'); await p.click('#rpm [data-rp=addplat]'); await p.click('[data-rp=new]');
  await p.fill('#rpnom', 'Bol poulet riz');
  const sug = async q => { await p.fill('#rpis', q); return p.$$eval('#rpisl .tf-isug .grow', l => l.map(x => x.firstChild.textContent)); };
  const s1 = await sug('poulet'), s2 = await sug('pates'), s3 = await sug('courgete'), s4 = await sug('creme fraiche');
  check('« poulet » propose le blanc de poulet en premier', s1[0] === 'Blanc de poulet', JSON.stringify(s1));
  check('sans accent : « pates » trouve « Pâtes »', s2.includes('Pâtes'), JSON.stringify(s2));
  check('une faute de frappe : « courgete » trouve la courgette', s3.some(x => /courgette/i.test(x)), JSON.stringify(s3));
  check('aliments courants aussi (crème fraîche)', s4.some(x => /crème/i.test(x)), JSON.stringify(s4));
  await sug('poulet'); await p.press('#rpis', 'Enter');
  const g1 = await p.evaluate(() => document.activeElement.dataset.rpi), gProp = await p.$eval('[data-rpi=g][data-i="0"]', x => x.value);
  const v100 = await p.$eval('#rpm .tf-ir .tf-irv', x => x.textContent);
  await p.fill('[data-rpi=g][data-i="0"]', '200'); const q200 = await p.$eval('#rpm .tf-ir .tf-irq', x => x.textContent);
  await p.click('#rpm [data-rp=iprop][data-i="0"]'); const gBack = await p.$eval('[data-rpi=g][data-i="0"]', x => x.value);
  await p.fill('#rpis', 'riz'); const sugTxt = await p.$eval('#rpisl .tf-isug', x => x.textContent); await p.fill('#rpis', '');
  check('suggestion : kcal, prot., glucides, lipides pour 100 g et quantité proposée', /100 g : \d+ kcal · P [\d,]+ · G [\d,]+ · L [\d,]+/.test(sugTxt) && /\d+ g/.test(sugTxt), sugTxt);
  check('quantité proposée remplie à l’ajout (poulet : 150 g)', gProp === '150', gProp);
  check('valeurs pour 100 g affichées sous l’ingrédient', /Pour 100 g : 110 kcal · P 23 · G 0 · L 1,5/.test(v100), v100);
  check('valeurs recalculées pour 200 g + bouton « Proposé : 150 g »', /Pour 200 g : 220 kcal · P 46/.test(q200) && /Proposé : 150 g/.test(q200), q200);
  check('le bouton Proposé remet la quantité proposée', gBack === '150', gBack);
  await sug('riz basm'); await p.click('#rpis-0'); await p.fill('[data-rpi=g][data-i="1"]', '200');
  const cru = await p.$eval('#rpm .tf-calc b', x => x.textContent);
  const nbCC = await p.$$eval('#rpm .tf-cc', l => l.length);
  await p.click('[data-rp=crucuit][data-i="1"][data-v="1"]');
  const cuit = await p.$eval('#rpm .tf-calc b', x => x.textContent), hint = await p.$$eval('#rpm .tf-ir .tf-irn', l => l[1]?.textContent || '');
  const sansDoublon = await sug('poulet');
  await p.click('[data-rp=savenew]');
  const pl = await p.evaluate(() => Object.values(MM.S.mxpl || {})[0]);
  check('Entrée ajoute la 1re suggestion et met le curseur sur les grammes', g1 === 'g', g1);
  check('choix cru/cuit proposé pour poulet et riz', nbCC === 2, nbCC);
  check('riz pesé cuit : moins de kcal que pesé cru', parseInt(cuit) < parseInt(cru), cru + ' → ' + cuit);
  check('le poids cru est affiché sous un ingrédient pesé cuit', /≈ 77 g cru/.test(hint), hint);
  check('un ingrédient déjà dans le plat n’est plus proposé', !sansDoublon.includes('Blanc de poulet'), JSON.stringify(sansDoublon));
  check('plat enregistré en grammes crus', pl && pl.ing['Blanc de poulet'] === 150 && pl.ing['Riz basmati'] === 77, JSON.stringify(pl));
  check('pas d’erreur JS', !errs.length, errs.join(' | '));
  await p.close(); }

 console.log('Créer mon plat : produits de l’app et recherche en ligne');
 { const { p, errs } = await fresh();
  await p.addScriptTag({ path: path.join(ROOT, 'aliments.js') });
  await p.evaluate(() => { MM.S.mxp = { a: { name: 'Antoine', ok: 1 } }; document.body.insertAdjacentHTML('beforeend', '<button id="go" data-rp="pick">x</button>');
   window.ASKED = [];
   window.MX = { catalog: () => [{ name: 'Pain aux céréales', brand: 'Harrys', per100: { kcal: 260, p: 9, c: 45, f: 4 }, serving: 40, servingLabel: '1 tranche' }, ...ALIM.map(a => ({ name: a[0], per100: { kcal: a[1], p: a[2], c: a[3], f: a[4] }, serving: a[5], servingLabel: a[6], base: true }))],
    offSearch: async q => { ASKED.push(q); return /samoura/.test(q) ? [{ name: 'Sauce samouraï', brand: 'Amora', per100: { kcal: 500, p: 1, c: 10, f: 50 }, serving: 15, servingLabel: '1 c. à s.' }] : []; } }; });
  await p.click('#go'); await p.click('#rpm [data-rp=addplat]'); await p.click('[data-rp=new]');
  await p.fill('#rpnom', 'Test');
  await p.fill('#rpis', 'pain aux cer'); const mine = await p.$$eval('#rpisl .tf-isug', l => l.map(x => x.textContent));
  await p.fill('#rpis', 'samourai'); await p.waitForTimeout(900);
  const off = await p.$$eval('#rpisl li', l => l.map(x => x.textContent));
  const k = await p.$$eval('#rpisl .tf-isug', l => l.findIndex(x => /Amora/.test(x.textContent)));
  if (k >= 0) await p.click(`#rpis-${k}`);
  const row = await p.$$eval('#rpm .tf-ir', l => l.map(x => x.textContent).join(' | ')), g = await p.$eval('[data-rpi=g][data-i="0"]', x => x.value).catch(() => '');
  await p.click('[data-rp=savenew]');
  const pl = await p.evaluate(() => Object.values(MM.S.mxpl || {})[0]);
  check('les produits de l’app (ex. un produit scanné) sont proposés', mine.some(x => /Pain aux céréales/.test(x) && /Harrys/.test(x)), JSON.stringify(mine));
  check('recherche en ligne Open Food Facts après une pause', off.some(x => /En ligne/.test(x)) && off.some(x => /Sauce samouraï \(Amora\)/.test(x)), JSON.stringify(off));
  check('produit en ligne ajouté avec ses valeurs pour 100 g et sa quantité', /Pour 100 g : 500 kcal · P 1 · G 10 · L 50/.test(row) && g === '15', row + ' / ' + g);
  check('le plat garde les valeurs du produit en ligne', pl && pl.nut?.['Sauce samouraï (Amora)'] && pl.mac?.['Sauce samouraï (Amora)']?.[1] === 50, JSON.stringify(pl));
  check('pas d’erreur JS', !errs.length, errs.join(' | '));
  await p.close(); }

 console.log('Catalogue de plats');
 { const { p } = await fresh();
  const r = await p.evaluate(() => ({ n: RP.PLATS.length, sansEtapes: RP.PLATS.filter(d => !RP.etapes(d.id).length).map(d => d.id),
   ingInconnu: RP.PLATS.flatMap(d => Object.keys(d.ing).filter(n => !RP.ING[n]).map(n => d.id + ':' + n)),
   horsBornes: RP.PLATS.filter(d => !d.tags.includes('plaisir') && !d.tags.includes('soir') && (d.kcal < 340 || d.kcal > 720)).map(d => `${d.id} ${d.kcal}`),
   peuProt: RP.PLATS.filter(d => !d.tags.includes('plaisir') && d.p < (d.tags.includes('soir') ? 20 : 25)).map(d => `${d.id} ${d.p}`), vege: RP.PLATS.filter(d => d.tags.includes('vege')).length,
   ids: new Set(RP.PLATS.map(d => d.id)).size }));
  check('au moins 60 plats', r.n >= 60, r.n);
  check('pas deux plats avec le même identifiant', r.ids === r.n);
  check('chaque plat a ses étapes', !r.sansEtapes.length, r.sansEtapes.join(', '));
  check('chaque ingrédient a ses valeurs', !r.ingInconnu.length, r.ingInconnu.join(', '));
  check('plats principaux entre 340 et 720 kcal', !r.horsBornes.length, r.horsBornes.join(', '));
  check('protéines : 25 g par plat, 20 g pour un soir léger', !r.peuProt.length, r.peuProt.join(', '));
  check('au moins 10 plats végétariens', r.vege >= 10, r.vege);
  await p.close(); }

 console.log('Petits-déjeuners et collations');
 { const { p, errs } = await fresh();
  const r = await p.evaluate(() => {
   const wk = RP.weekKey(), o = {}, noted = [];
   Object.assign(MX, { isToday: () => true, targetsToday: () => ({ kcal: 2800, p: 170 }), has: s => noted.some(x => x.src === s), quick: x => noted.push(x) });
   MM.S.mxp = { a: { name: 'Antoine', part: 'auto', targets: { kcal: 2800 }, pdj: 'sale' }, b: { name: 'Julie', part: 'auto', targets: { kcal: 1800 }, nogo: ['vegetarien', 'lactose'] } };
   o.inconnu = RP.PETITS.flatMap(x => Object.keys(x.ing).filter(n => !RP.ING[n]).map(n => x.id + ':' + n));
   o.nb = [RP.PETITS.filter(x => x.t === 'pdj').length, RP.PETITS.filter(x => x.t === 'col').length];
   const lis = h => { const d = document.createElement('div'); d.innerHTML = h; return d; };
   MX.goal = () => 'cut';
   const B = RP.ideesRepas('b'); o.pdj = B.L[0]?.nom; o.nbB = B.L.length; o.dos = B.L[0]?.dos; o.sale = B.L.every(x => RP.PETITS.find(y => y.nom === x.nom)?.st === 'sale');
   o.pdj2 = RP.ideesRepas('b', 1).L[0]?.nom; const S = RP.ideesRepas('s'); o.col = S.L[0]; o.but = S.but;
   const moy = L => L.reduce((a, x) => a + x.kcal, 0) / L.length; o.maigrir = moy(S.L); MX.goal = () => 'gain'; o.gain = moy(RP.ideesRepas('s').L); MX.goal = () => 'cut';
   const liste0 = RP.restants();
   MM.S.mxpx = { [wk]: ['xskyrgr', 'xtartjam', 'xhoumous'] }; MM.S.mxmp = { [wk]: { d: [], c: 'midi' } };
   const items = [...lis(RP.courses()).querySelectorAll('.tf-list li')].map(x => x.textContent);
   o.liste = items; o.liste0 = liste0; o.dbg = [RP.petitsSem(wk), RP.restants(), RP.view().includes('ptog')];
   o.card = lis(RP.view()).querySelectorAll('[data-rp=ptog].on').length;
   MX.me = () => 'b'; o.julie = ['b', 's'].flatMap(k => [0, 1, 2].flatMap(n => RP.ideesRepas(k, n).L.map(x => x.nom))).join(' | ');
   return o; });
  check('chaque ingrédient des petits-déj et collations a ses valeurs', !r.inconnu.length, r.inconnu.join(', '));
  check('au moins 10 petits-déjeuners et 12 collations', r.nb[0] >= 10 && r.nb[1] >= 12, r.nb.join('/'));
  check('idées de petit-déj : 4, salées quand on aime le salé', r.nbB === 4 && r.sale, r.pdj);
  check('idées : la portion est écrite', /\d/.test(r.dos || ''), r.dos);
  check('« Autres idées » change la proposition', r.pdj2 && r.pdj2 !== r.pdj, `${r.pdj} / ${r.pdj2}`);
  check('idée de collation : calories, protéines et but annoncé', r.col?.kcal > 0 && r.col.p >= 0 && /protéines/.test(r.but), JSON.stringify(r.col));
  check('collations plus caloriques pour prendre du poids que pour en perdre', r.gain > r.maigrir + 50, `${r.maigrir} / ${r.gain}`);
  check('choisis pour la semaine : ingrédients dans la liste', r.liste0 === 0 && r.liste.some(x => /Skyr/.test(x)) && r.liste.some(x => /Houmous/.test(x)), r.liste.join(' | ') + JSON.stringify(r.dbg));
  check('choisis pour la semaine : cochés dans Repas (onglet petit-déj)', r.card === 2, r.card);
  check('végétarienne sans lactose : rien avec viande, poisson ou laitage', !/jambon|dinde|saumon|thon|skyr|fromage|lait(?! de soja)|emmental|yaourt(?!s? au soja)|cottage/i.test(r.julie || 'x'), r.julie);
  check('petits-déj et collations : pas d’erreur', errs.length === 0, errs.join(' | '));
  await p.close(); }

 console.log('Mes collations (ajout à la main), sucré / salé, carrousels');
 { const { p, errs } = await fresh();
  await p.evaluate(() => { MM.rerender = () => { document.querySelector('#app').innerHTML = RP.view(); document.querySelector('#app details[data-fold=px]')?.setAttribute('open', ''); };
   const sm = MM.setMany; MM.setMany = o => { sm(o); MM.rerender(); };
   Object.assign(MX, { isToday: () => true, targetsToday: () => ({ kcal: 2400, p: 150 }) });
   MM.S.mxp = { a: { name: 'Antoine', part: 'auto', targets: { kcal: 2400 }, col: 'sucre' } }; MM.S.mxmp = { [RP.weekKey()]: { d: [], c: 'midi' } }; MM.rerender(); });
  const q = s => p.evaluate(s => document.querySelector(s)?.click(), s);
  const r = await p.evaluate(() => ({ nb: RP.PETITS.filter(x => x.t === 'col').length, sucre: RP.PETITS.filter(x => x.t === 'col' && x.st === 'sucre').length, sale: RP.PETITS.filter(x => x.t === 'col' && x.st === 'sale').length, inconnu: RP.PETITS.flatMap(x => Object.keys(x.ing).filter(n => !RP.ING[n])) }));
  check('au moins 30 idées de collations, sucrées et salées', r.nb >= 30 && r.sucre >= 12 && r.sale >= 12, JSON.stringify(r));
  check('nouvelles collations : tous les ingrédients ont leurs valeurs', !r.inconnu.length, r.inconnu.join(', '));
  await q('[data-rp=pxt][data-v=col]');
  const c0 = await p.evaluate(() => ({ rows: document.querySelectorAll('.tf-pxr').length, h: [...document.querySelectorAll('.tf-pxh')].map(x => x.textContent) }));
  check('collations : rangées qui défilent (miennes, desserts, sucrées, salées)', c0.rows === 6 && /Mes collations/.test(c0.h[0]) && /réseaux/.test(c0.h[1]) && /légers/.test(c0.h[2]) && /gourmands/.test(c0.h[3]) && /sucrées/.test(c0.h[4]) && /salées/.test(c0.h[5]), JSON.stringify(c0));
  const rs = await p.evaluate(() => [...RP.PLATS.filter(d => d.tags.includes('reseaux')), ...RP.PETITS.filter(d => d.dz === 'reseaux')].map(d => ({ n: d.nom, k: d.kcal, p: d.p, ko: Object.keys(d.ing).filter(n => !RP.ING[n]) })));
  check('vus sur les réseaux : légers et protéinés, ingrédients connus', rs.length >= 25 && rs.every(d => d.k <= 560 && d.p >= 18 && !d.ko.length), rs.filter(d => d.k > 560 || d.p < 18 || d.ko.length).map(d => d.n).join(', '));
  await q('[data-rp=pxs][data-v=sale]');
  const c1 = await p.evaluate(() => ({ rows: document.querySelectorAll('.tf-pxr').length, sucre: [...document.querySelectorAll('.tf-pxc small.mut')].filter(x => /Sucré/.test(x.textContent)).length }));
  check('filtre Salé : plus de collations sucrées', c1.rows === 2 && c1.sucre === 0, JSON.stringify(c1));
  await q('[data-rp=pxs][data-v=tout]'); await q('[data-rp=pxadd]'); await p.waitForTimeout(120); // le champ Nom prend le focus après 60 ms
  await p.fill('#pxf-nom', 'Compote et 2 biscuits'); await p.fill('#pxf-k', '210'); await p.fill('#pxf-p', '3');
  await q('[data-rp=pxsave]');
  const c2 = await p.evaluate(() => { const wk = RP.weekKey(), first = document.querySelector('.tf-pxr .tf-pxc'); return { first: first?.textContent, on: first?.classList.contains('on'), sem: RP.petitsSem(wk).length, form: !!document.querySelector('.tf-pxf'), id: Object.keys(MM.S.mxpxu || {})[0] }; });
  check('ma collation : enregistrée, en premier, choisie pour la semaine', /Compote et 2 biscuits/.test(c2.first || '') && /210/.test(c2.first) && c2.on && c2.sem === 1 && !c2.form, JSON.stringify(c2));
  const j = await p.evaluate(() => RP.ideesRepas('s').L.map(x => x.nom).join(' | '));
  check('ma collation : proposée en premier dans les idées', /^Compote et 2 biscuits/.test(j), j);
  const l = await p.evaluate(() => RP.restants());
  check('ma collation : n’ajoute rien d’inconnu à la liste de courses', l === 0, l);
  await q('[data-rp=pxdel]');
  const c3 = await p.evaluate(() => ({ u: Object.keys(MM.S.mxpxu || {}).length, sem: RP.petitsSem(RP.weekKey()).length }));
  check('ma collation : supprimée (et retirée de la semaine)', c3.u === 0 && c3.sem === 0, JSON.stringify(c3));
  check('mes collations : pas d’erreur', errs.length === 0, errs.join(' | '));
  await p.close(); }

 console.log('Rangement au placard');
 { const { p } = await fresh();
  const cas = { 'Frites allumettes McCain 1kg': 'congel', 'Pommes frites surgelées': 'congel', 'Glace vanille': 'congel', 'Mousse au chocolat': 'frigo', 'Céréales chocolat': 'placard', 'Papillotes chocolat': 'placard', 'Yaourt nature x8': 'frigo', 'Jambon cuit 4 tranches': 'frigo', 'Riz basmati 1kg': 'placard', 'Lait de coco': 'placard', 'Coca-Cola 1,5L': 'boissons', 'Jus d’orange': 'boissons', 'Thé vert': 'boissons', 'Eau minérale': 'boissons', 'Gel douche': 'hygiene', 'Eau de javel': 'hygiene', 'Piles AA': 'hygiene', 'Liquide vaisselle': 'hygiene', 'Croquettes chat': 'hygiene', 'Papier toilette': 'hygiene', 'Pâte à tartiner': 'placard', 'Crème fraîche épaisse': 'frigo', 'Gâteau au café': 'placard' };
  const faux = await p.evaluate(c => Object.entries(c).filter(([n, z]) => RP.stockGuess(n) !== z).map(([n, z]) => `${n} → ${RP.stockGuess(n)} (attendu ${z})`), cas);
  check('chaque produit va dans la bonne zone', !faux.length, faux.join(' ; '));
  await p.evaluate(() => { MM.S.mxst = { a: { n: 'Frites allumettes', g: 1, z: 'hygiene', u: 1 }, b: { n: 'Gel douche', g: 1, z: 'hygiene', u: 1 } }; localStorage.removeItem('tf_zfix1'); RP.courses?.(); });
  const z = await p.evaluate(() => [MM.S.mxst.a.z, MM.S.mxst.b.z]);
  check('les frites déjà mal rangées repartent au congélo', z[0] === 'congel' && z[1] === 'hygiene', z.join(','));
  const t = await p.evaluate(async () => {
   const w = ms => new Promise(r => setTimeout(r, ms)), draw = () => { document.getElementById('app').innerHTML = RP.courses(); };
   MM.S.mxst = { y: { n: 'Yaourt nature', g: 8, z: 'frigo', u: 1 } }; MM.rerender = draw; draw();
   document.querySelector('[data-rp=cv][data-v=placard]')?.click(); await w(20);
   const o = {}; document.querySelector('[data-rp=zone][data-k=y]').click(); await w(20);
   o.reste = MM.S.mxst.y.z; o.menu = document.querySelectorAll('[data-rp=zset][data-k=y]').length;
   document.querySelector('[data-rp=zset][data-k=y][data-v=congel]').click(); await w(20);
   o.apres = MM.S.mxst.y.z; o.ferme = document.querySelectorAll('[data-rp=zset]').length; return o; });
  check('toucher la zone du yaourt ne le déplace pas, ça ouvre le choix', t.reste === 'frigo' && t.menu === 5, JSON.stringify(t));
  check('choisir Congélo le range au congélo et ferme le choix', t.apres === 'congel' && t.ferme === 0, JSON.stringify(t));
  await p.close(); }

 console.log('Photo de commande drive');
 { const p = await b.newPage(); await p.goto(url);
  await p.evaluate(() => { const low = t => String(t || '').toLowerCase(); window.MM = { S: { mxorg: { m: 'prep' } }, norm: t => low(t).replace(/['’]/g, '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/œ/g, 'oe').replace(/[^a-z0-9 ]/g, ' ') }; });
  await p.addScriptTag({ path: path.join(ROOT, 'drive.js') });
  const r = await p.evaluate(() => DR.parseOrder('Épicerie sucrée (4)\nSucre en poudre Daddy 1kg 1,25 €\nBoissons\nJus d\'orange Tropicana 1L 2,99 €\nÉpicerie salée 3 articles\nCrèmerie\nProduits laitiers\nHygiène & Beauté\nPain et viennoiserie\nFromage râpé Emmental 200g 2,19 €'));
  check('les titres de rayons ne deviennent pas des produits', r.length === 3 && !r.some(x => /epicerie|épicerie|boissons|crèmerie|laitiers|beauté|viennoiserie/i.test(x)), JSON.stringify(r));
  check('« Sucre en poudre » et « Jus d’orange » restent des produits', r.some(x => /^Sucre en poudre/.test(x)) && r.some(x => /^Jus d/.test(x)), JSON.stringify(r));
  await p.close(); }

 console.log('Charges muscu');
 { const { p } = await fresh();
  const r = await p.evaluate(() => {
   const x = { ex: 'Squat', s: 3, lo: 8, hi: 12, inc: 2.5 }, log = rs => { MM.S.mxml = { a: { e1: { d: '2026-12-01', t: '10:00', ex: 'Squat', kg: 60, rs } } }; return MU._advice(x); };
   return { first: (MM.S.mxml = {}, MU._advice(x)), top: log([12, 12, 12]), mid: log([10, 9, 8]), low: log([6, 5, 5]) }; });
  check('premier essai : pas de charge imposée', r.first.first === 1);
  check('toutes les séries au max : +2,5 kg', r.top.kg === 62.5, r.top.kg);
  check('séries pas toutes au max : même charge', r.mid.kg === 60, r.mid.kg);
  check('trop dur : on ne monte pas', r.low.kg === 60, r.low.kg);
  await p.close(); }

 console.log('Séances variées : versions qui tournent, séance par muscle');
 { const { p, errs } = await fresh();
  const r = await p.evaluate(() => {
   const o = {}, click = (mu, v, k) => { const b = document.createElement('button'); b.dataset.mu = mu; if (v !== undefined) b.dataset.v = v; if (k !== undefined) b.dataset.k = k; document.body.append(b); b.click(); b.remove(); };
   MX.ready = () => true; localStorage.clear(); window.confirm = () => true; MM.S.mxml = {};
   document.body.insertAdjacentHTML('beforeend', '<div id="mum"><div id="mus"></div></div>');
   click('pkstart'); const r0 = MM.S.mxr.a, ex = () => [...document.querySelectorAll('.mu-r .mu-rx b')].map(b => b.childNodes[0].textContent.trim());
   document.querySelector('#app').innerHTML = MU.view(); o.a = ex();
   const ver = v => { MM.S.mxr.a = { ...MM.S.mxr.a, v: { 0: v } }; document.querySelector('#app').innerHTML = MU.view(); return ex(); };
   o.b = ver(1); o.c = ver(2); o.d = ver(3); MM.S.mxr.a = { ...MM.S.mxr.a, v: {} };
   document.querySelector('#app').innerHTML = MU.view();
   document.querySelectorAll('[data-ri=r][data-k="0"]').forEach(i => { i.value = '8'; i.dispatchEvent(new Event('input', { bubbles: true })); });
   click('rdone'); o.vAfter = MM.S.mxr.a.v; o.iAfter = MM.S.mxr.a.i; click('rundo'); o.vUndo = MM.S.mxr.a.v;
   // programme maison 4 séances : haut / bas deux fois, la 2e fois en version B
   MM.S.mxr = {}; click('pkopen'); click('pkeq', 'P'); click('pkn', '4'); click('pkstart'); const d = MM.S.mxr.a.days; o.home = d.map(x => x.n); o.homeDiff = d[0].ex.map(x => x.ex).join() !== d[2].ex.map(x => x.ex).join(); o.homeBw = d.flatMap(x => x.ex).every(x => !/barre|poulie|machine|halt/i.test(x.ex));
   // séance par muscle
   const SH_set = ms => { [...document.querySelectorAll('.mu-mch button.on')].forEach(b => click('mmus', b.dataset.v)); ms.forEach(m => click('mmus', m)); };
   click('mmopen'); click('mmus', 'pecs'); click('mmus', 'epaules'); o.mm = [...document.querySelectorAll('.mu-mrow b')].map(b => b.textContent);
   click('mmrot'); o.mm2 = [...document.querySelectorAll('.mu-mrow b')].map(b => b.textContent);
   click('mmsw', undefined, 0); o.mm3 = document.querySelector('.mu-mrow b').textContent;
   click('mmeq', 'salle'); o.gym = []; [['pecs', 'triceps'], ['dos', 'biceps'], ['epaules'], ['jambes', 'abdos'], ['fessiers']].forEach(ms => { SH_set(ms); for (let k = 0; k < 4; k++) { o.gym.push([...document.querySelectorAll('.mu-mrow b')].map(b => b.textContent)); click('mmrot'); } });
   click('mmeq', 'P'); SH_set(['pecs', 'epaules']); o.mmP = [...document.querySelectorAll('.mu-mrow b')].map(b => b.textContent);
   click('mmgo'); o.lib = JSON.parse(localStorage.getItem('tf_libre.a')); return o; });
  const diff = (x, y) => x.filter((e, i) => e !== y[i]).length;
  check('version A, B, C, D : 4 séances différentes pour les mêmes muscles', diff(r.a, r.b) >= 2 && diff(r.a, r.c) >= 2 && diff(r.a, r.d) >= 2 && diff(r.b, r.c) >= 2, JSON.stringify([r.a, r.b, r.c, r.d]));
  check('le 1er gros exercice ne change pas (progression suivie)', r.a[0] === r.b[0] && r.a[0] === r.c[0] && r.a[0] === r.d[0]);
  check('en salle, pas de pompes ou exercice au poids du corps à la place d’un exercice avec charge', ![...r.b, ...r.c, ...r.d].some(x => /^Pompes/.test(x)), JSON.stringify([r.b, r.c, r.d]));
  check('valider la séance passe à la version suivante la prochaine fois', r.vAfter?.[0] === 1 && r.iAfter === 1, JSON.stringify(r.vAfter));
  check('annuler la validation remet la version', !r.vUndo || !r.vUndo[0], JSON.stringify(r.vUndo));
  check('programme maison 4 séances : la 2e fois est une autre version', r.homeDiff && /version B/.test(r.home[2]) && r.homeBw, JSON.stringify(r.home));
  check('séance par muscle pecs + épaules : 5 exercices proposés au moins', r.mm.length >= 5, JSON.stringify(r.mm));
  check('« Proposer d’autres exercices » change la liste', diff(r.mm, r.mm2) >= 2, JSON.stringify([r.mm, r.mm2]));
  check('« Changer » remplace un exercice', r.mm3 !== r.mm2[0]);
  check('sans matériel : que des exercices au poids du corps', r.mmP.length >= 5 && r.mmP.every(x => !/barre|poulie|machine|halt/i.test(x)), JSON.stringify(r.mmP));
  check('en salle, que des exercices de salle (pas de pompes, chaise…)', r.gym.every(l => l.length >= 5 && l.every(x => !/pompes|chaise|sous une table|serviette|superman|y-t-w|donkey|clamshell|fire hydrant|fentes arri[eè]re$|mountain/i.test(x))), JSON.stringify(r.gym));
  check('« Commencer la séance » remplit la séance libre, nommée', r.lib?.ex.length === r.mmP.length && r.lib.nom === 'Pecs + Épaules', JSON.stringify(r.lib?.nom));
  check('séances variées : aucune erreur', !errs.length, errs.join(' | '));
  await p.close(); }

 console.log('Séance guidée : poids tapé au clavier');
 { const { p, errs } = await fresh();
  await p.evaluate(() => { const b = document.createElement('button'); b.dataset.mu = 'pkstart'; document.body.append(b); b.click(); const g = document.createElement('button'); g.dataset.mu = 'go'; document.body.append(g); g.click(); });
  const kgIn = await p.$('#mugkg');
  check('le poids est un champ où on peut écrire', !!kgIn);
  if (kgIn) {
   await kgIn.fill(''); await p.waitForTimeout(100); await p.type('#mugkg', '22,5'); // le champ sélectionne tout juste après le focus : attendre avant de taper
   const v1 = await p.$eval('#mugkg', i => i.value);
   await p.click('[data-mu=gkg][data-d^="-"]'); const v2 = await p.$eval('#mugkg', i => i.value);
   await p.click('[data-mu=gkg]:not([data-d^="-"])'); await p.click('[data-mu=gkg]:not([data-d^="-"])'); const v3 = await p.$eval('#mugkg', i => i.value);
   await p.fill('#mugkg', '30.5'); await p.$eval('#mugkg', i => i.blur()); const v4 = await p.$eval('#mugkg', i => i.value);
   await p.fill('#mugrp', ''); await p.waitForTimeout(100); await p.type('#mugrp', '9'); await p.click('[data-mu=grep][data-d="1"]'); const r1 = await p.$eval('#mugrp', i => i.value);
   const vol = await p.evaluate(() => new Promise(res => { const a = document.querySelector('#mugkg'), b = document.querySelector('#mugrp'); let n = 0; a.focus(); b.focus(); const h = () => n++; a.addEventListener('focus', h); setTimeout(() => { a.removeEventListener('focus', h); b.blur(); res(n); }, 100); }));
   check('passer vite d’un champ à l’autre ne ramène pas sur le premier', vol === 0, String(vol));
   await p.click('[data-mu=gok]');
   const saved = await p.evaluate(() => ({ kg: document.querySelector('#mugkg')?.value, dot: document.querySelector('.mug-dots i.ok')?.textContent }));
   check('on tape 22,5 avec la virgule', v1 === '22,5', v1);
   check('le bouton moins enlève un pas', /^\d+(,\d+)?$/.test(v2) && parseFloat(v2.replace(',', '.')) < 22.5, v2);
   check('le bouton plus ajoute un pas', parseFloat(v3.replace(',', '.')) > parseFloat(v2.replace(',', '.')), v3);
   check('le point devient une virgule', v4 === '30,5', v4);
   check('les reps se tapent aussi, plus garde la valeur tapée', r1 === '10', r1);
   check('« Série faite » garde le poids tapé pour la série suivante', saved.kg === '30,5' && saved.dot === '10', JSON.stringify(saved));
  }
  check('pas d’erreur pendant la séance', errs.length === 0, errs.join(' | '));
  await p.close(); }

 console.log('Abonnement');
 { const { p } = await fresh();
  const r = await p.evaluate(() => [AB.premium, AB.gate('plats', 9), AB.gate('cuisson'), AB.gate('prog')]);
  check('tant que l’abonnement est coupé, tout est gratuit', r.every(Boolean), JSON.stringify(r));
  await p.close(); }
 { const { p } = await fresh('test');
  const e = await p.evaluate(() => [AB.gate('scan'), AB.gate('prog'), AB.gate('plats', 9), AB.essaiJours(), !!localStorage.getItem('tf_essai'), !!document.querySelector('#abm')]);
  check('essai : 14 jours de toute l’app, sans carte', e[0] && e[1] && e[2] && e[3] === 14 && e[4] && !e[5], JSON.stringify(e));
  await p.evaluate(() => { localStorage.setItem('tf_essai', JSON.stringify({ d: new Date(Date.now() - 15 * 864e5).toISOString() })); });
  const r = await p.evaluate(() => { const o = [AB.gate('plats', 1), AB.gate('plats', 2), AB.gate('plats', 3)]; o.push(!!document.querySelector('#abm')); return o; });
  check('après l’essai : 2 plats par semaine', r[0] && r[1] && !r[2], JSON.stringify(r));
  check('au 3e plat, l’écran d’abonnement s’ouvre', r[3]);
  const pg = await p.evaluate(() => { document.querySelector('#abm')?.remove(); MM.S.mxorg = { m: 'grille' }; delete MM.S.mxmp; document.querySelector('#app').innerHTML = RP.view(); const bt = document.querySelector('#app [data-rg=fill]'); bt?.click(); return [!!bt, RP.plan().d.length]; });
  check('après l’essai : « compléter au hasard » se limite à 2 plats', pg[0] && pg[1] === 2, JSON.stringify(pg));
  const g = await p.evaluate(() => { document.querySelector('#abm')?.remove(); return [AB.can(), AB.gate('drive'), AB.gate('prog'), AB.gate('muscle'), AB.gate('coach'), AB.gate('platjour')]; });
  check('après l’essai : drive, programmes, séance par muscle, coach et plat du jour réservés à Plus', g.every(x => !x), JSON.stringify(g));
  const h = await p.evaluate(() => { const old = new Date(Date.now() - 60 * 864e5).toISOString().slice(0, 10), rec = new Date(Date.now() - 5 * 864e5).toISOString().slice(0, 10), now = new Date().toISOString().slice(0, 10); return [AB.histo([[old, 1], [rec, 2], [now, 3]]).length, AB.histo([[old, 1], [now, 3]]).length, RP.plan().j]; });
  check('après l’essai : courbes sur 30 jours, plats en jours fixes', h[0] === 2 && h[1] === 2 && h[2] === 'fixe', JSON.stringify(h));
  const [cols, buy] = await p.evaluate(() => [[...document.querySelectorAll('#abm .tf-cmp thead th')].slice(1).map(x => x.textContent.trim()), !!document.querySelector('#abm [data-ab=buy]')]);
  check('sans App Store : tableau Gratuit / Plus, aucun prix inventé', cols.join(',') === 'Gratuit,Plus' && !buy, cols.join(','));
  await p.close(); }

 console.log('Valeurs des produits courants');
 { const p = await b.newPage(); await p.goto(url); await p.addScriptTag({ path: path.join(ROOT, 'aliments.js') });
  const cas = { 'Bruschetta tomate basilic 4x': 'Bruschetta', 'BRUSCHET. TOM.': 'Bruschetta', 'SKYR VANILLE 450G': 'Skyr aromatisé', 'Skyr fraise Marque Repère 4x100g': 'Skyr aromatisé',
   'Ice tea pêche 1,5L': 'Thé glacé', 'Tapenade olives noires': 'Tapenade', 'Riz basmati Taureau Ailé 1kg': 'Riz basmati cru', 'Pois chiches 400g': 'Pois chiches en conserve égouttés',
   'Kiri x12': 'Fromage fondu en portions (type Vache qui rit)', 'Barres protéinées': 'Barre protéinée', 'Galette des rois': 'Galette des rois', 'Vin rosé Côtes de Provence': 'Vin rosé' };
  const faux = await p.evaluate(c => { const L = window.ALIM.map(([name, kcal, pr, cg, f]) => ({ name, per100: { kcal, p: pr, c: cg, f } }));
   return Object.entries(c).filter(([n, w]) => MATCH.best(n, L)?.f.name !== w).map(([n, w]) => `${n} → ${MATCH.best(n, L)?.f.name || 'rien'} (attendu ${w})`); }, cas);
  check('les produits du drive trouvent leur aliment courant', !faux.length, faux.join(' ; '));
  const viande = { 'saucisse aux herbes': 'Saucisse aux herbes', 'SAUCISSE HERBES BOUCHERIE X4 400G': 'Saucisse aux herbes', 'rognons': 'Rognons cuits', 'cuisse de canard': 'Cuisse de canard confite',
   'paupiettes': 'Paupiette de veau ou de dinde', 'faux filet': 'Faux-filet cru', 'diots': 'Diots de Savoie', 'osso bucco': 'Osso-buco cru', 'huitres': 'Huîtres' };
  const fv = await p.evaluate(c => { const L = window.ALIM.map(([name]) => ({ name })); return Object.entries(c).filter(([n, w]) => MATCH.rank(n, L)[0]?.name !== w).map(([n, w]) => `${n} → ${MATCH.rank(n, L)[0]?.name || 'rien'} (attendu ${w})`); }, viande);
  check('boucherie, abats, poissonnerie : la recherche trouve le bon produit en premier', !fv.length, fv.join(' ; '));
  const ex = await p.evaluate(() => MATCH.expand('YT NAT BRASSE 8x125g'));
  check('les abréviations du ticket sont développées pour la recherche en ligne', ex === 'yaourt nature brasse', ex);
  await p.close(); }

 console.log('Poids visé : date estimée');
 { const p = await b.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(url);
  await p.evaluate(() => { document.body.innerHTML = '<main id="app"></main>';
   const iso = n => { const d = new Date(); d.setDate(d.getDate() - n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
   localStorage.clear(); localStorage.setItem('mx:me', 'a'); localStorage.setItem('mx:v1:a', JSON.stringify({}));
   window.MM = { standalone: true, S: { mxp: { a: { name: 'A', part: 1 } } }, setMany(o) { for (const k in o) { const [r, i] = k.split('.'); (MM.S[r] = MM.S[r] || {})[i] = o[k]; } }, toast() {}, sync() {}, rerender() {} };
   window.W = [28, 21, 14, 7, 0].map((n, i) => [iso(n), 80 - i * 0.5]); });
  for (const f of ['aliments.js', 'macros.js']) await p.addScriptTag({ path: path.join(ROOT, f) });
  const voir = async cible => p.evaluate(cible => { if (cible) MM.S.mxp.a.cible = { kg: cible, date: '' }; MM.S.mxw = { a: { w: Object.fromEntries(W), m: {} } }; MX.sync?.(); document.getElementById('app').innerHTML = MX.view('prog'); return document.querySelector('.mx-cible')?.textContent.replace(/\s+/g, ' ') || ''; }, cible);
  const champ = await voir(0), date = await voir(75), loin = await voir(85);
  check('sans poids visé : un champ facultatif', /facultatif/.test(champ), champ);
  check('perte de 0,5 kg par semaine vers 75 kg : une date, annoncée comme estimation', /Vers le \d+ /.test(date) && /Estimation/.test(date) && /0,5 kg par semaine/.test(date), date);
  check('objectif à l’opposé de la tendance : pas de date', /Pas de date pour l’instant/.test(loin), loin);
  check('pas d’erreur JS (poids visé)', !errs.length, errs.join(' | '));
  await p.close(); }

 console.log('Scan : produits introuvables');
 { const p = await b.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.route(/openfoodfacts\.org/, r => { const u = r.request().url();
   if (u.includes('/api/v2/product/3000000000001')) return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ status: 1, product: { product_name: 'Yaourt', nutriments: { 'energy-kcal_100g': 60, proteins_100g: 4, carbohydrates_100g: 5, fat_100g: 2 } } }) });
   if (u.includes('/api/v2/product/')) return r.fulfill({ status: 404, contentType: 'application/json', body: '{}' });
   return r.fulfill({ status: 200, contentType: 'application/json', body: '{"hits":[],"products":[]}' }); });
  await p.goto(url);
  await p.evaluate(() => { document.body.innerHTML = '<main id="app"></main>'; window.MM = { standalone: true, S: { mxorg: { m: 'prep' } }, setMany(o) { Object.assign(MM.S, o); }, toast() {}, sync() {} };
   window.RI = { ocr: async () => 'Valeurs nutritionnelles Pour 100 g Par portion\nÉnergie 1046 kJ / 250 kcal 314 kJ / 75 kcal\nMatières grasses 9,5 g 2,9 g\ndont acides gras saturés 1,2 g\nGlucides 30 g 9 g\ndont sucres 4,1 g\nProtéines 12 g 3,6 g\nSel 0,9 g' }; });
  for (const f of ['aliments.js', 'macros.js']) await p.addScriptTag({ path: path.join(ROOT, f) });
  const e = await p.evaluate(() => [MX.etiq('Energie (kJ/kcal) 1590/378\nLipides 2,1g\nGlucldes 75g\nProtéïnes 11,5 g'), MX.etiq('Énergie (kcal) 100\nMatières grasses <0,5 g\nGlucides 3,9 g\nProtéines 1O g')]);
  check('étiquette lue : kcal, lipides, glucides, protéines (même mal lue)', JSON.stringify(e) === '[{"kcal":378,"f":2.1,"c":75,"p":11.5},{"kcal":100,"f":0.5,"c":3.9,"p":10}]', JSON.stringify(e));
  const s = await p.evaluate(() => MX.offToFood({ product_name: 'Soupe', serving_quantity: 250, nutriments: { 'energy-kcal_serving': 100, proteins_serving: 5, carbohydrates_serving: 10, fat_serving: 2.5 } }, '1').per100);
  check('valeurs données seulement par portion : ramenées à 100 g', JSON.stringify(s) === '{"kcal":40,"p":2,"c":4,"f":1}', JSON.stringify(s));
  check('code UPC-E : on cherche aussi sa forme longue', (await p.evaluate(() => MX.codeVars('01234565'))).includes('012345000065'));
  await p.evaluate(() => { document.getElementById('app').innerHTML = MX.view(); MX.scan(); });
  await p.fill('#mxean', '2123456000017'); await p.click('[data-mx=ean]'); await p.waitForTimeout(500);
  check('étiquette du magasin (code en 2…) : expliqué, recherche par nom', /étiquette du magasin/.test(await p.textContent('#mxs .ban')) && await p.evaluate(() => document.activeElement?.id === 'mxq'));
  await p.click('[data-mx=bindform]'); await p.fill('#mxf [name=name]', 'Biscuits');
  await p.setInputFiles('#mxet', { name: 'e.png', mimeType: 'image/png', buffer: Buffer.from('x') }); await p.waitForTimeout(300);
  const v = await p.evaluate(() => ['name', 'kcal', 'p', 'c', 'f'].map(k => document.querySelector(`#mxf [name=${k}]`).value).join('|'));
  check('photo du tableau nutritionnel : cases remplies (colonne 100 g)', v === 'Biscuits|250|12|30|9,5', v);
  await p.click('#mxf button[type=submit]'); await p.waitForTimeout(200);
  check('produit saisi : reconnu ensuite par tout le foyer', await p.evaluate(() => MM.S['mxbc.2123456000017']?.per100?.kcal === 250));
  await p.evaluate(() => MX.found(['3000000000001', '3000000000018'])); await p.waitForTimeout(500);
  await p.click('[data-mx=mfind]'); await p.fill('#mxq', 'skyr'); await p.waitForTimeout(300); await p.click('#mxl [data-mx=pick]'); await p.waitForTimeout(200);
  const m = await p.evaluate(() => document.querySelector('#mxmb')?.textContent);
  check('plusieurs produits : un inconnu se cherche par nom puis revient dans la liste', m === 'Ajouter les 2 produits', m);
  check('aucune erreur', !errs.length, errs.join(' | '));
  await p.close(); }

 console.log('Base d’aliments étendue : table Ciqual (Anses), marques de France et des pays voisins');
 { const p = await b.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.route(/openfoodfacts\.org/, r => r.abort());
  const tailles = ['aliments-ciqual.js', 'aliments-marques.js'].map(f => fs.statSync(path.join(ROOT, f)).size);
  check('fichiers de la base étendue raisonnables (moins de 1,3 Mo chacun)', tailles.every(t => t > 100000 && t < 1300000), tailles.join(' / '));
  const code1 = /\["(\d{8,14})"/.exec(fs.readFileSync(path.join(ROOT, 'aliments-marques.js'), 'utf8'))[1];
  await p.goto(url);
  await p.evaluate(() => { document.body.innerHTML = '<main id="app"></main>'; window.MM = { standalone: true, S: { mxorg: { m: 'prep' } }, setMany(o) { Object.assign(MM.S, o); }, toast() {}, sync() {} }; });
  for (const f of ['aliments.js', 'macros.js']) await p.addScriptTag({ path: path.join(ROOT, f) });
  await p.evaluate(() => { MM.S.mxp = { a: { name: 'A', targets: { kcal: 2000, p: 120, c: 220, f: 70 } } }; localStorage.setItem('mx:me', 'a'); });
  check('rien de plus chargé au démarrage', await p.evaluate(() => !MX.xt && !window.CIQUAL && !window.MARQUES));
  await p.evaluate(() => { document.getElementById('app').innerHTML = MX.view(); MX.add('l'); });
  const cherche = async q => { await p.fill('#mxq', q); await p.waitForFunction(() => MX.xt, null, { timeout: 8000 }); await p.waitForTimeout(150); await p.evaluate(() => document.getElementById('mxq').dispatchEvent(new Event('input', { bubbles: true }))); await p.waitForTimeout(150); return p.textContent('#mxl'); };
  let t = await cherche('pain au chocolat');
  check('boulangerie : « pain au chocolat » trouvé dans la table Ciqual, avec la pièce', /Table Ciqual/.test(t) && /Pain au chocolat, artisanal/.test(t) && /1 pain au chocolat · 65 g/.test(t), t.slice(0, 300));
  t = await cherche('épaule d’agneau');
  check('boucherie : « épaule d’agneau » (apostrophe) trouvée', /Agneau, épaule/.test(t), t.slice(0, 300));
  t = await cherche('souris d agneau');
  check('boucherie : souris d’agneau trouvée', /Souris d’agneau/.test(t));
  t = await cherche('cramique');
  check('spécialité belge : cramique', /Cramique/.test(t));
  t = await cherche('nutella');
  check('marques : Nutella trouvé hors ligne', /Marques · France et pays voisins/.test(t) && /Nutella/i.test(t), t.slice(0, 300));
  t = await cherche('lidl');
  check('enseignes : chercher « lidl » montre des produits vendus chez Lidl', /chez Lidl/.test(t), t.slice(0, 300));
  t = await cherche('aldi');
  check('enseignes : chercher « aldi » montre des produits vendus chez Aldi', /chez Aldi/.test(t));
  check('sources Ciqual et Open Food Facts citées', /Anses/.test(t) && /Open Food Facts/.test(t));
  await cherche('pain au chocolat'); await p.click('#mxl [data-mx=pick][data-f^=cq]'); await p.waitForTimeout(150); await p.click('#mxs [data-mx=save]'); await p.waitForTimeout(150);
  const e = await p.evaluate(() => { const es = Object.values(MX.data.days)[0].entries; return { n: es[0]?.name, g: es[0]?.grams, r: MX.data.recent[0] }; });
  check('aliment Ciqual ajouté au journal et gardé dans les récents', /Pain au chocolat/.test(e.n) && e.g === 65 && /^cq/.test(e.r), JSON.stringify(e));
  await p.evaluate(() => MX.scan()); await p.fill('#mxean', code1); await p.click('[data-mx=ean]'); await p.waitForTimeout(400);
  const h = await p.evaluate(() => document.querySelector('#mxs h3')?.textContent || '');
  check('scan sans réseau : produit de marque reconnu grâce à la base livrée', h.length > 1 && !/Scanner/.test(h), h);
  check('pas d’erreur JS (base étendue)', !errs.length, errs.join(' | '));
  await p.close(); }

 console.log('Repas en photo (IA)');
 { const p = await b.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message)); const appels = [];
  await p.route(/functions\/v1\/repas-photo/, async r => { const j = JSON.parse(r.request().postData() || '{}'); appels.push(j.etat ? 'etat' : 'photo');
   if (j.etat) return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(globalThis.__IA_ETAT || { actif: true, autorise: true, reste: 30 }) });
   if (j.indice) { appels.push('indice:' + j.indice); return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ nourriture: true, plat: 'Bruschetta', autres: [], remarque: '', reste: 28, aliments: [{ nom: 'Pain grillé', grammes: 80, kcal100: 270, prot100: 9, gluc100: 50, lip100: 3, confiance: 'haute' }] }) }); }
   return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ nourriture: true, plat: 'Poulet riz brocolis', autres: ['Poke bowl', 'Poulet riz brocolis'], remarque: 'Huile de cuisson non visible : ajoute-la si besoin.', reste: 29, aliments: [
    { nom: 'Riz basmati cuit', grammes: 180, kcal100: 130, prot100: 2.7, gluc100: 28, lip100: 0.3, confiance: 'haute' },
    { nom: 'Blanc de poulet grillé', grammes: 150, kcal100: 165, prot100: 31, gluc100: 0, lip100: 3.6, confiance: 'moyenne' },
    { nom: 'Brocolis vapeur', grammes: 100, kcal100: 35, prot100: 2.8, gluc100: 4, lip100: 0.4, confiance: 'basse' }] }) }); });
  await p.goto(url);
  await p.evaluate(() => { document.body.innerHTML = '<main id="app"></main>'; window.MM = { standalone: true, S: { mxorg: { m: 'prep' } }, setMany(o) { Object.assign(MM.S, o); }, toast() {}, sync() {}, meal: () => ({}), fn: { url: 'https://test.supabase.co', key: 'k', token: async () => 'jeton' } }; localStorage.removeItem('tf_ia'); localStorage.setItem('mx:me', 'a'); });
  for (const f of ['aliments.js', 'macros.js']) await p.addScriptTag({ path: path.join(ROOT, f) });
  await p.evaluate(() => { MM.S.mxp = { a: { name: 'A', iaok: { v: 1, at: '2026-12-26' }, targets: { kcal: 2000, p: 120, c: 220, f: 70 } } }; localStorage.setItem('mx:me', 'a'); });
  await p.evaluate(() => { document.getElementById('app').innerHTML = MX.view(); MX.add('l'); }); await p.waitForTimeout(300);
  check('serveur activé : bouton « Photo de mon repas » dans Ajouter', await p.isVisible('#mxs #mxia >> xpath=..') && appels[0] === 'etat', appels.join());
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAFklEQVR4nGP8z8DAwMDAxMDAwMDAAAANHQEDasKb6QAAAABJRU5ErkJggg==', 'base64');
  await p.setInputFiles('#mxia', { name: 'plat.png', mimeType: 'image/png', buffer: png }); await p.waitForSelector('#mxcrop', { timeout: 3000 });
  check('photo choisie : écran de recadrage avant l’analyse, rien n’est envoyé', appels.length === 1 && await p.isVisible('#mxs [data-mx=icrop]'));
  await p.click('#mxs [data-mx=icrop]'); await p.waitForSelector('#mxib', { timeout: 3000 });
  const r1 = await p.evaluate(() => ({ t: document.querySelector('#mxs h3').textContent, n: document.querySelectorAll('#mxs [data-ig]').length, b: document.querySelector('#mxib').textContent, v: !!document.querySelector('#mxs .mx-iav') }));
  check('photo analysée : 3 aliments avec grammes modifiables, total sur le bouton', r1.t === 'Poulet riz brocolis' && r1.n === 3 && /Ajouter au journal · 517 kcal/.test(r1.b) && r1.v, JSON.stringify(r1));
  check('« Ce n’est pas ça ? » : autres plats proposés (sans répéter le plat trouvé)', JSON.stringify(await p.$$eval('#mxs .mx-iafix [data-v]', l => l.map(x => x.dataset.v))) === '["Poke bowl"]');
  await p.fill('#mxiai', 'bruschetta'); await p.click('#mxs .mx-iafix button.s'); await p.waitForFunction(() => document.querySelector('#mxs h3')?.textContent === 'Bruschetta', null, { timeout: 3000 });
  check('plat précisé : nouvelle analyse de la même photo avec ce nom', appels.includes('indice:bruschetta') && await p.evaluate(() => document.querySelectorAll('#mxs [data-ig]').length === 1));
  await p.evaluate(() => MX.add('l')); await p.waitForTimeout(200); await p.setInputFiles('#mxia', { name: 'plat.png', mimeType: 'image/png', buffer: png }); await p.click('#mxs [data-mx=icall]'); await p.waitForFunction(() => document.querySelector('#mxs h3')?.textContent === 'Poulet riz brocolis', null, { timeout: 3000 });
  await p.fill('[data-ig="0"]', '250'); await p.click('[data-io="2"]');
  check('grammes changés et aliment décoché : total recalculé', /· 573 kcal/.test(await p.textContent('#mxib')), await p.textContent('#mxib'));
  await p.click('#mxs [data-mx=qmeal][data-m=d]'); await p.click('#mxib'); await p.waitForTimeout(200);
  const r2 = await p.evaluate(() => { const es = Object.values(MX.data.days)[0].entries; return es.map(e => `${e.meal}|${e.name}|${e.grams}|${e.src}`); });
  check('ajouté au journal (dîner), une ligne par aliment, quantités gardées', JSON.stringify(r2) === '["d|Riz basmati cuit|250|ia","d|Blanc de poulet grillé|150|ia"]', JSON.stringify(r2));
  // Serveur éteint (pas de clé) : pas de bouton
  check('pas d’erreur JS (repas en photo)', !errs.length, errs.join(' | '));
  await p.close(); }
 { const p = await b.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.route(/functions\/v1\/repas-photo/, r => r.fulfill({ status: 200, contentType: 'application/json', body: '{"actif":false,"autorise":false}' }));
  await p.goto(url);
  await p.evaluate(() => { document.body.innerHTML = '<main id="app"></main>'; window.MM = { standalone: true, S: { mxorg: { m: 'prep' } }, setMany(o) { Object.assign(MM.S, o); }, toast() {}, sync() {}, fn: { url: 'https://test.supabase.co', key: 'k', token: async () => 'jeton' } }; localStorage.removeItem('tf_ia'); });
  for (const f of ['aliments.js', 'macros.js']) await p.addScriptTag({ path: path.join(ROOT, f) });
  await p.evaluate(() => { document.getElementById('app').innerHTML = MX.view(); MX.add('l'); }); await p.waitForTimeout(300);
  check('serveur éteint (pas de clé IA) : aucun bouton photo', !(await p.$('#mxia')) && !(await p.evaluate(() => MX.iaOk())));
  await p.close(); }

 console.log('Repas dehors en 2 touches');
 { const p = await b.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.route(/openfoodfacts\.org/, r => r.abort());
  await p.goto(url);
  await p.evaluate(() => { document.body.innerHTML = '<main id="app"></main>'; window.MM = { standalone: true, S: { mxorg: { m: 'prep' } }, setMany(o) { Object.assign(MM.S, o); }, toast() {}, sync() {} }; });
  for (const f of ['aliments.js', 'macros.js']) await p.addScriptTag({ path: path.join(ROOT, f) });
  await p.evaluate(() => { MM.S.mxp = { a: { name: 'A', targets: { kcal: 2000, p: 120, c: 220, f: 70 } } }; localStorage.setItem('mx:me', 'a'); document.getElementById('app').innerHTML = MX.view(); MX.add('l'); });
  await p.click('#mxs [data-mx=dehors]');
  check('12 types de repas, sans marque', await p.$$eval('#mxs [data-mx=dht]', l => l.length) === 12);
  await p.click('#mxs [data-mx=dht][data-v=couscous]');
  const tailles = await p.$$eval('#mxs [data-mx=dhs] b', l => l.map(x => x.textContent.replace(/\s/g, '')));
  check('3 tailles : petit 70 %, normal, gros 135 %', JSON.stringify(tailles) === '["554","792","1069"]', JSON.stringify(tailles));
  await p.click('#mxs [data-mx=dhs][data-v=g]'); await p.check('#mxs [data-dx=dessert]'); await p.waitForTimeout(100);
  const tot = (await p.textContent('#mxs .mx-dtot')).replace(/\s/g, ' ');
  check('gros + dessert : total recalculé, marqué « estimé »', /1 ?375 kcal/.test(tot) && /estimé/.test(tot), tot);
  await p.click('#mxs [data-mx=dhsave]'); await p.waitForTimeout(150);
  const e = await p.evaluate(() => Object.values(MX.data.days)[0].entries[0]);
  check('noté au déjeuner, nom clair', e.meal === 'l' && e.name === 'Couscous, gros + dessert (estimé)' && Math.round(e.per100.kcal) === 1375 && e.src === 'dh:couscous:g:dessert', JSON.stringify(e));
  await p.evaluate(() => MX.add('d')); await p.waitForTimeout(100);
  const r = await p.$$eval('#mxs [data-mx=dhagain]', l => l.map(x => x.textContent));
  check('le repas dehors revient en raccourci', r.length === 1 && /Couscous, gros \+ dessert/.test(r[0]), JSON.stringify(r));
  await p.click('#mxs [data-mx=dhagain]'); await p.waitForTimeout(100);
  check('raccourci : noté au dîner en une touche', await p.evaluate(() => Object.values(MX.data.days)[0].entries.filter(x => x.src === 'dh:couscous:g:dessert').map(x => x.meal).join()) === 'l,d');
  check('pas d’erreur JS (repas dehors)', !errs.length, errs.join(' | '));
  await p.close(); }

 console.log('Import de recette : description TikTok / Instagram');
 { const p = await b.newPage(); await p.goto(url); await p.addScriptTag({ path: path.join(ROOT, 'aliments.js') }); await p.addScriptTag({ path: path.join(ROOT, 'importrec.js') });
  const L = fs.readFileSync(path.join(ROOT, 'repas.js'), 'utf8').split('\n'), st = L.findIndex(l => l.startsWith('const ING = {')), ingTxt = L.slice(st, L.findIndex((l, i) => i > st && l.startsWith('};')) + 1).join('\n').replace('const ING =', 'window.RP = { ING:') + '}';
  await p.addScriptTag({ content: ingTxt.replace(/;\s*}$/, '}') });
  const r = await p.evaluate(() => [
   RI.parse({ texte: '16K likes, 48 comments - chef on Dec 1: "Recette wrap thon protéiné 🌯 Pour 2 wraps : 1 bo&#xee;te de thon, 2 &#x153;ufs, 80g de yaourt grec, 1/2 c.c de tabasco, 2 tortillas, 30g de fromage r&#xe2;p&#xe9;. Retrouve plus de recettes sur mon profil !"' }, RP.ING),
   RI.parse({ texte: 'INGRÉDIENTS (4 pers) 🍗 600g poulet 🍚 250g riz 🥦 1 brocoli 🧅 1 oignon 🥄 3 cs sauce soja #mealprep' }, RP.ING),
   RI.parse({ texte: 'Wrap poulet: 2 tortillas, poulet 150g, salade, sauce yaourt 2cs, cheddar 30g, mayo light 1 cs 🔥 #wrap' }, RP.ING)]);
  const g = (x, n) => +x.rows.find(y => y.n === n)?.g;
  check('Instagram : entités HTML décodées, thon et œufs trouvés', g(r[0], 'Thon au naturel') === 125 && g(r[0], 'Œufs') === 60 && r[0].portions === 2, JSON.stringify(r[0].rows));
  check('Instagram : titre propre, aucun « likes » ni code dans les non reconnus', r[0].titre === 'Wrap thon protéiné' && !r[0].nr.some(x => /like|comment|&#/.test(x)), r[0].titre + ' | ' + r[0].nr.join(';'));
  check('TikTok : émojis comme puces, portions « 4 pers », cuillères à soupe', r[1].portions === 4 && g(r[1], 'Blanc de poulet') === 150 && g(r[1], 'Brocoli') === 100 && g(r[1], 'Sauce soja') === 11, JSON.stringify(r[1]));
  check('« poulet 150g », « 2cs » et « mayo light » reconnus', g(r[2], 'Blanc de poulet') === 150 && g(r[2], 'Yaourt grec 0 %') === 30 && g(r[2], 'Fromage râpé') === 30 && r[2].rows.some(y => /Mayonnaise/.test(y.n)), JSON.stringify(r[2].rows));
  const w = await p.evaluate(() => [
   RI.parse({ texte: 'C’est certainement le truc le plus simple à faire pour des wraps maison 🌯 438kcal\n➡️ Ingrédients (pour 4 wraps) :\n\n🌾 Farine : 105g\n🐮 Skyr : 100g\n🍞 Levure chimique : 5g\n\n💪 Code FITJF sur ESN & Ninja Shark\n\n💪🔥 Ebook des 30 recettes diet indispensables disponible sur mon profil\n\n#pateatoutfaire #recetteproteinee #fitjunkfood' }, RP.ING),
   RI.parse({ texte: 'Ingrédients : 200g de poulet, 20g de graines de nigelle, protéines : 40g, sel, poivre' }, RP.ING)]);
  check('wraps : nom court', w[0].titre === 'Wraps', w[0].titre);
  check('wraps : farine, skyr, levure pour 1 sur 4, rien d’inventé', w[0].portions === 4 && JSON.stringify(w[0].rows) === JSON.stringify([{ n: 'Farine', g: '26' }, { n: 'Skyr', g: '25' }, { n: 'Levure chimique', g: '1,3' }]) && !w[0].nr.length, JSON.stringify([w[0].rows, w[0].nr]));
  check('ingrédient inconnu gardé, macros annoncées ignorées', w[1].rows.map(r => r.n).join() === 'Blanc de poulet,Graines de nigelle' && w[1].inc.join() === 'Graines de nigelle', JSON.stringify(w[1]));
  await p.close(); }

 console.log('Cycle de force : retirer une séance, charges qui suivent');
 { const { p, errs } = await fresh();
  await p.addStyleTag({ path: path.join(ROOT, 'style.css') });
  const r = await p.evaluate(async () => {
   const app = document.getElementById('app'), draw = () => { app.innerHTML = MU.view(); }, w = () => new Promise(r => setTimeout(r, 60));
   MX.ready = () => true; MM.rerender = draw; localStorage.clear(); MM.S.mxml = {};
   const o = {}, q = s => document.querySelector(s), click = s => { if (!q(s)) throw new Error('absent ' + s); q(s).click(); }, typ = (s, v) => { const i = q(s); i.value = v; i.dispatchEvent(new Event('input', { bubbles: true })); };
   draw(); (() => { const b = document.createElement('button'); b.dataset.mu = 'mv'; b.dataset.v = 'cycles'; document.body.append(b); b.click(); b.remove(); })(); draw(); click('[data-mu=new]'); await w();
   typ('[data-pf=max]', '120'); o.kg = [...document.querySelectorAll('[data-skg]')].map(i => i.value);
   typ('[data-skg="0"]', '100'); o.kg2 = [...document.querySelectorAll('[data-skg]')].map(i => i.value); o.ref = q('[data-pf=ref]').value;
   click('[data-mu=delstep][data-k="3"]'); await w(); o.n = document.querySelectorAll('[data-skg]').length;
   click('[data-mu=saveprog]'); const P = Object.values(MM.S.mxm.a)[0]; o.steps = P.steps.map(s => s.l); o.ref2 = P.ref;
   draw(); (() => { const b = document.createElement('button'); b.dataset.mu = 'mv'; b.dataset.v = 'seance'; document.body.append(b); b.click(); b.remove(); })(); draw(); o.fitHidden = q('.mu-fit')?.hidden;
   typ('[data-mi=kg]', '105'); o.fitShown = !q('.mu-fit').hidden; click('.mu-fit'); const P2 = Object.values(MM.S.mxm.a)[0]; o.load = q('.mu-load b').textContent;
   o.next = q('.mu-next').textContent;
   draw(); (() => { const b = document.createElement('button'); b.dataset.mu = 'mv'; b.dataset.v = 'cycles'; document.body.append(b); b.click(); b.remove(); })(); draw(); q('[data-mu=cyg][data-v=na]')?.click(); draw(); o.na = q('.mu-cysum b')?.textContent; q('[data-mu=new]')?.click(); await w(); o.naSteps = [...document.querySelectorAll('[data-sf2=pct]')].map(i => i.value).join(','); q('[data-mu=close]')?.click(); draw(); (() => { const b = document.createElement('button'); b.dataset.mu = 'mv'; b.dataset.v = 'seance'; document.body.append(b); b.click(); b.remove(); })();
   MM.S.mxm.a = { c1: { id: 'c1', name: 'Couché', ex: 'Développé couché', max: 0, pct: 90, ref: 126.5, steps: [{ l: '5+', pct: 85, reps: 5 }, { l: '3+', pct: 90, reps: 3 }, { l: '1+', pct: 95, reps: 1 }], inc: 2.5, rnd: 2.5, perWeek: 2, up: 'cycle', acc: [], i: 0, cyc: 1, res: [], fails: 0 } };
   draw(); o.c1 = [...document.querySelectorAll('.mu-load b')].map(b => b.textContent)[0];
   for (let n = 0; n < 3; n++) { draw(); click('[data-mu=done][data-id=c1]'); } draw();
   o.c2 = [0, 1, 2].map(i => { MM.S.mxm.a.c1.i = i; draw(); return q('.mu-load b').textContent; });
   MM.S.mxm.a.c1.i = 0; draw(); click('[data-mu=edit][data-id=c1]'); await w(); o.prev = q('.mu-nxc')?.textContent;
   click('[data-mu=copyprog]'); await w(); const nI = q('[data-pf=name]'); nI.value = 'Nael DC Force +'; click('[data-mu=saveprog]'); o.copies = Object.values(MM.S.mxm.a).map(x => x.name);
   return o; });
  check('cycle : chaque séance montre sa charge', r.kg.length === 4 && r.kg.every(Boolean), JSON.stringify(r.kg));
  check('cycle : changer la 1re charge recalcule les autres', r.kg2[0] === '100' && r.kg2[2] !== r.kg[2], JSON.stringify(r.kg2) + ' ref ' + r.ref);
  check('cycle : la croix retire la séance légère', r.n === 3 && r.steps.length === 3 && !r.steps.some(l => /léger/.test(l)), JSON.stringify(r.steps));
  check('séance : bouton « recalculer » seulement si la charge change', r.fitHidden === true && r.fitShown, `${r.fitHidden}/${r.fitShown}`);
  check('séance : recalculer cale la séance sur la charge tapée', /105/.test(r.load), r.load + ' · ' + r.next);
  check('cycle suivant : 5+ passe de 107,5 à 110 kg tout seul', r.c1 === '107,5' && r.c2[0] === '110', `${r.c1} -> ${JSON.stringify(r.c2)}`);
  check('cycle suivant : 3+ et 1+ montent aussi', r.c2[1] === '117,5' && r.c2[2] === '122,5', JSON.stringify(r.c2));
  check('fiche du cycle : aperçu du cycle suivant', /Cycle suivant.*112,5/.test(r.prev || ''), r.prev);
  check('Nael DC Force + dans la liste des cycles, 85/90/95 sans semaine légère', r.na === 'Nael DC Force +' && r.naSteps === '85,90,95', `${r.na} ${r.naSteps}`);
  check('copie d’un cycle sous un autre nom, l’original reste', r.copies.length === 2 && r.copies.includes('Nael DC Force +') && r.copies.includes('Couché'), JSON.stringify(r.copies));
  check('cycle : pas d’erreur', errs.length === 0, errs.join(' | '));
  await p.close(); }

 console.log('Programme de force : séance de départ qui pilote les autres, séance retirée');
 { const { p, errs } = await fresh();
  await p.addStyleTag({ path: path.join(ROOT, 'style.css') });
  const r = await p.evaluate(async () => {
   const app = document.getElementById('app'), draw = () => { app.innerHTML = MU.view(); }, w = () => new Promise(r => setTimeout(r, 60));
   MX.ready = () => true; MM.rerender = draw; localStorage.clear(); MM.S.mxml = {}; window.confirm = () => true;
   const o = {}, q = s => document.querySelector(s), click = s => q(s).click();
   draw(); (() => { const b = document.createElement('button'); b.dataset.mu = 'mv'; b.dataset.v = 'progs'; document.body.append(b); b.click(); b.remove(); })(); draw(); q('[data-mu=pkopen]')?.click(); draw(); q('[data-mu=ptous]')?.click(); draw(); q('[data-mu=smore]')?.click(); draw();
   click('[data-mu=pkgoal][data-v=force]'); click('[data-mu=pksp][data-v=texas]'); click('[data-mu=pkstart]'); (() => { const b = document.createElement('button'); b.dataset.mu = 'mv'; b.dataset.v = 'seance'; document.body.append(b); b.click(); b.remove(); })(); draw();
   o.day1 = q('.mu-r h3').textContent; o.hint = q('.mu-link')?.textContent;
   const k = q('[data-ri=kg][data-k="0"]'); k.value = '100'; k.dispatchEvent(new Event('input', { bubbles: true })); o.live = q('.mu-link').textContent;
   k.dispatchEvent(new Event('change', { bubbles: true })); await w(); draw();
   click('[data-mu=rskip]'); await w(); draw(); o.day2 = q('.mu-r h3').textContent; o.wedKg = q('[data-ri=kg][data-k="0"]').value; o.wedTxt = q('.mu-rx small').textContent;
   click('[data-mu=rdelday]'); await w(); draw(); const R = MM.S.mxr.a; o.days = R.days.map(d => d.n); o.day3 = q('.mu-r h3').textContent; o.friKg = q('[data-ri=kg][data-k="0"]').value;
   return o; });
  check('force : la 1re séance dit que les autres suivent', /suivront|suivent/.test(r.hint || ''), r.hint);
  check('force : en tapant 100 kg, léger et record se recalculent', /80 kg/.test(r.live) && /110 kg/.test(r.live), r.live);
  check('force : la séance légère part de 80 kg', /léger/.test(r.day2) && r.wedKg === '80', `${r.day2} ${r.wedKg} ${r.wedTxt}`);
  check('force : « Retirer cette séance » enlève la séance légère', r.days.length === 2 && !r.days.some(n => /léger/.test(n)) && /record/.test(r.day3), JSON.stringify(r.days) + ' ' + r.day3);
  check('force : le record suit aussi (110 kg)', r.friKg === '110', r.friKg);
  check('force : pas d’erreur', errs.length === 0, errs.join(' | '));
  await p.close(); }

 console.log('Programmes simples');
 { const { p, errs } = await fresh();
  await p.addStyleTag({ path: path.join(ROOT, 'style.css') });
  const r = await p.evaluate(async () => {
   const app = document.getElementById('app'), draw = () => { app.innerHTML = MU.view(); };
   MX.ready = () => true; MM.rerender = draw; localStorage.clear(); MM.S.mxml = {}; MM.S.mxr = {}; window.confirm = () => true;
   const o = {}, q = s => document.querySelector(s), click = s => q(s).click(), go = v => { const b = document.createElement('button'); b.dataset.mu = 'mv'; b.dataset.v = v; document.body.append(b); b.click(); b.remove(); };
   draw(); o.rows = [...app.querySelectorAll('.mu-tiles b,.mu-plus>button')].map(b => b.textContent);
   go('progs'); draw(); click('[data-mu=ptous]'); draw(); o.list = [...app.querySelectorAll('[data-mu=spick] b')].map(b => b.textContent); o.more = !!q('[data-mu=smore]');
   click('[data-mu=spick][data-v=muscle5]'); draw(); o.days5 = [...app.querySelectorAll('.mu-pdt button')].map(b => b.textContent); o.limit = /fonctionne aussi/.test(app.textContent);
   click('[data-mu=sback]'); draw(); click('[data-mu=spick][data-v=gras]'); draw(); o.days6 = [...app.querySelectorAll('.mu-pdt button')].map(b => b.textContent);
   click('[data-mu=sstart]'); const R = MM.S.mxr.a; o.ex = R.days.flatMap(d => d.ex.map(x => x.ex)); o.noInt = !o.days6.some(n => /Intervalles/.test(n));
   draw(); o.today = (app.querySelector('.mu-r h3')?.textContent || '').trim();
   o.lite = !!q('.mu-lite') && !q('[data-mu=rdone]') && getComputedStyle(q('.mu-sets')).display === 'none'; click('[data-mu=saisie]'); draw(); o.sais = !q('.mu-lite') && !!q('[data-mu=rdone]') && getComputedStyle(q('.mu-sets')).display !== 'none'; click('[data-mu=saisie]'); draw();
   go('progs'); draw(); click('[data-mu=ptous]'); draw(); click('[data-mu=smore]'); draw(); o.old = !!q('[data-mu=pkgoal]');
   return o; });
  check('Muscu : liste courte par défaut, saisie des séries à la demande', r.lite && r.sais, JSON.stringify([r.lite, r.sais]));
  check('Muscu : page d’accueil en 4 tuiles (Mon carnet, progrès, programmes, par muscle) et « Plus », programme sur la carte', ['Mon carnet', 'Mes progrès', 'Programmes', 'Par muscle', 'J’ai un code coach'].every(x => r.rows.includes(x)), JSON.stringify(r.rows));
  check('Programmes : rangés par objectif, et « Plus de programmes »', r.list.join() === 'Corps entier,Haut / Bas,Par muscle,Muscle 5-6 jours,Perdre du gras,Haut / Bas + 2 cardio,Prépa Hyrox,Fessiers + haut du corps,Reprise en douceur' && r.more, JSON.stringify(r.list));
  check('Par muscle : 5 jours, tout le corps, phrase « fonctionne aussi »', r.days5.join() === 'Pecs,Dos + épaules,Bras + abdos,Jambes,Rappel pecs + épaules' && r.limit, JSON.stringify(r.days5));
  check('Perdre du gras : 3 muscu + 3 marches, sans intervalles, machines nommées', r.days6.length === 6 && r.noInt && r.ex.includes('Tapis en marche inclinée') && r.ex.includes('Squat'), JSON.stringify(r.days6));
  check('Plus de programmes : l’ancien choix est toujours là', r.old);
  check('programmes simples : pas d’erreur', errs.length === 0, errs.join(' | '));
  await p.close(); }

  { const { p, errs } = await fresh();
  const r = await p.evaluate(async () => {
   const app = document.getElementById('app'); MX.ready = () => true; MM.rerender = () => { app.innerHTML = MU.view(); }; localStorage.clear(); MM.S.mxml = {}; MM.S.mxr = {}; window.confirm = () => true;
   const o = {}, mk = (m, v) => { const b = document.createElement('button'); b.dataset.mu = m; if (v != null) b.dataset.v = v; document.body.append(b); b.click(); b.remove(); };
   mk('mv', 'progs'); app.innerHTML = MU.view(); mk('spick', 'corps3'); app.innerHTML = MU.view(); mk('sstart'); app.innerHTML = MU.view();
   o.i0 = MM.S.mxr.a.i; o.has = !!app.querySelector('[data-mu=rgo]'); mk('rgo', 1); o.i1 = MM.S.mxr.a.i; app.innerHTML = MU.view(); o.n = MM.S.mxr.a.days.length;
   mk('rskip'); o.i2 = MM.S.mxr.a.i;
   return o; });
  check('Séance : on peut en faire une autre aujourd’hui, dans un programme choisi', r.i0 === 0 && r.has && r.i1 === 1 && r.n === 3 && r.i2 === 0, JSON.stringify(r));
  await p.close(); }

 { const { p, errs } = await fresh();
  const r = await p.evaluate(() => {
   const bad = [], seen = {};
   for (const obj of ['perdre', 'muscle', 'prendre', 'forme']) for (const eq of ['salle', 'H', 'P']) for (const n of [2, 3, 4, 5]) for (const niv of ['debutant', 'inter', 'confirme']) for (const pri of ['tout', 'fessiers', 'force']) for (const split of ['equilibre', 'muscle']) {
    const x = MU.proposer(MU.composer({ obj, eq, n, niv, pri, split })), k = [obj, eq, n, niv, pri, split].join(' ');
    if (!x || x.jours.length > n || !x.jours.length || (pri === 'tout' && niv === 'debutant' && x.sid !== 'corps3' && x.sid !== 'gras')) bad.push(k + ' → ' + JSON.stringify(x && x.jours));
    seen[x.sid] = 1; }
   const m = MU.proposer(MU.composer({ obj: 'muscle', eq: 'salle', n: 4, niv: 'inter', split: 'muscle' }));
   return { bad: bad.slice(0, 3), nb: bad.length, seen: Object.keys(seen).sort().join(), m: m.jours }; });
  check('questionnaire : jamais plus de séances que de jours choisis, débutant sur tout le corps', r.nb === 0, r.nb + ' ' + JSON.stringify(r.bad));
  check('questionnaire : tous les programmes peuvent sortir', r.seen === 'corps3,fess,force,gras,hautbas,masse,muscle5', r.seen);
  check('« un muscle par jour » à 4 jours : pecs, dos, jambes, épaules', r.m.join() === 'Pecs + triceps,Dos + biceps,Jambes,Épaules + abdos', r.m.join());
  await p.close(); }

 { const { p, errs } = await fresh();
  const r = await p.evaluate(() => {
   const app = document.getElementById('app'), o = {}; MX.ready = () => true; MM.rerender = () => { app.innerHTML = MU.view(); }; localStorage.clear(); MM.S.mxr = {}; MM.S.mxml = {}; app.innerHTML = MU.view();
   o.home = !!app.querySelector('.mu-pages [data-mu=nael]'); app.querySelector('[data-mu=nael]').click(); app.innerHTML = MU.view();
   o.sum = app.querySelector('.mu-cysum b')?.textContent; o.btn = app.querySelector('[data-mu=new]')?.dataset.t; return o; });
  check('Nael DC Force + : accessible depuis la page Muscu, cycle prêt à commencer', r.home && r.sum === 'Nael DC Force +' && r.btn === 'nadc', JSON.stringify(r));
  await p.close(); }

 console.log('Muscu libre');
 { const { p, errs } = await fresh();
  await p.addStyleTag({ path: path.join(ROOT, 'style.css') });
  const r = await p.evaluate(async () => {
   const app = document.getElementById('app'), draw = () => { app.innerHTML = MU.view(); }, w = () => new Promise(r => setTimeout(r, 90));
   MX.ready = () => true; MM.rerender = draw; localStorage.clear();
   MM.S.mxml = { a: { e1: { d: '2026-12-01', t: '10:00', ex: 'Squat', kg: 60, rs: [8, 8], reps: 8, sets: 2 } } };
   const o = {}, q = s => document.querySelector(s), click = s => q(s).click();
   draw(); (() => { const b = document.createElement('button'); b.dataset.mu = 'mv'; b.dataset.v = 'libre'; document.body.append(b); b.click(); b.remove(); })(); o.tab = !!q('[data-mu=lpick]');
   click('[data-mu=lpick]'); await w(); o.sheet = !!q('[data-lq]');
   const i = q('[data-lq]'); i.value = 'Squat'; i.dispatchEvent(new Event('input', { bubbles: true })); click('#mulpl [data-mu=ladd]'); await w();
   o.prefill = [q('[data-li=kg]').value, q('[data-li=r]').value];
   click('[data-mu=lst][data-f=kg][data-d="1"]'); o.plus = q('[data-li=kg]').value;
   click('[data-mu=lok]'); o.rest = !!document.getElementById('murest');
   const nt = q('[data-li=note]'); o.noteEmpty = nt && nt.value === ''; nt.value = 'Siège cran 4'; nt.dispatchEvent(new Event('input', { bubbles: true }));
   const k = q('[data-li=kg]'); k.value = '65,5'; k.dispatchEvent(new Event('input', { bubbles: true })); click('[data-mu=lok]');
   o.sets = document.querySelectorAll('.mu-ls .mu-h').length;
   click('[data-mu=lpick]'); await w(); const j = q('[data-lq]'); j.value = 'Mon exo maison'; j.dispatchEvent(new Event('input', { bubbles: true })); o.newBtn = q('.mu-lnew')?.textContent.trim(); click('.mu-lnew'); await w();
   click('[data-mu=lunit][data-k="1"]'); click('[data-mu=lok][data-k="1"]');
   o.saved = !!localStorage.getItem('tf_libre.a');
   click('[data-mu=lend]'); await w(); o.nameSheet = !!q('[data-lnm]'); const nmI = q('[data-lnm]'); nmI.value = 'Haut du corps'; nmI.dispatchEvent(new Event('input', { bubbles: true })); click('[data-mu=leff][data-v="7"]'); o.effLbl = q('#mueffl')?.textContent; click('[data-mu=lsave]'); o.sheetClosed = !document.getElementById('mum').classList.contains('on'); o.noms = Object.values(MM.S.mxml.a).filter(e => e.day === 'Séance libre').map(e => e.nom); o.effs = Object.values(MM.S.mxml.a).filter(e => e.day === 'Séance libre').map(e => e.eff);
   o.logs = Object.values(MM.S.mxml.a).filter(e => e.day === 'Séance libre').map(e => ({ ex: e.ex, rs: e.rs, ks: e.ks, kg: e.kg, u: e.u, note: e.note }));
   o.cleared = !localStorage.getItem('tf_libre.a');
   (() => { const b = document.createElement('button'); b.dataset.mu = 'mv'; b.dataset.v = 'suivi'; document.body.append(b); b.click(); b.remove(); })(); o.hist = q('.mu-hist')?.textContent || '';
   (() => { const b = document.createElement('button'); b.dataset.mu = 'mv'; b.dataset.v = 'libre'; document.body.append(b); b.click(); b.remove(); })(); o.again = !!q('[data-mu=lagain]'); click('[data-mu=lagain]'); o.againN = document.querySelectorAll('.mu-lx').length;
   const nb = Object.fromEntries([...document.querySelectorAll('.mu-lx')].map(c => [c.querySelector('.mu-ln').textContent.replace('?', '').trim(), c.querySelector('[data-li=note]').value])); o.noteBack = nb.Squat; o.note2 = nb['Mon exo maison'];
   return o; });
  check('onglet Libre : bouton pour commencer', r.tab && r.sheet);
  check('exercice repris avec le poids et les reps de la dernière fois', r.prefill.join('/') === '60/8', r.prefill.join('/'));
  check('+ ajoute 2,5 kg', r.plus === '62,5', r.plus);
  check('série notée : le chrono de repos part', r.rest);
  check('deux séries notées', r.sets === 2, r.sets);
  check('on peut taper un nouvel exercice', /Ajouter « Mon exo maison »/.test(r.newBtn || ''), r.newBtn);
  check('séance gardée si l’appli se ferme', r.saved);
  const sq = r.logs.find(e => e.ex === 'Squat'), mx = r.logs.find(e => e.ex === 'Mon exo maison');
  check('enregistrée : poids de chaque série', sq && sq.ks.join('/') === '62.5/65.5' && sq.rs.join('/') === '8/8' && sq.kg === 65.5, JSON.stringify(r.logs));
  check('enregistrée : exercice en secondes', mx && mx.u === 's' && mx.rs[0] === 30, JSON.stringify(mx));
  check('séance en cours effacée après enregistrement', r.cleared);
  check('historique : détail par série', /8 × 62,5 kg, 8 × 65,5 kg/.test(r.hist), r.hist.slice(0, 200));
  check('terminer : on propose de nommer la séance, puis la feuille se ferme', r.nameSheet && r.sheetClosed);
  check('effort ressenti : 7/10 choisi et gardé avec la séance', /7\/10 · Difficile/.test(r.effLbl || '') && r.effs.every(x => x === 7), JSON.stringify([r.effLbl, r.effs]));
  check('nom gardé avec la séance', r.noms.length === 2 && r.noms.every(x => x === 'Haut du corps'), JSON.stringify(r.noms));
  check('« Refaire ma dernière séance libre »', r.again && r.againN === 2, r.againN);
  check('note : case vide sous un exercice sans note', r.noteEmpty);
  check('note : enregistrée avec l’exercice', sq && sq.note === 'Siège cran 4' && mx && !mx.note, JSON.stringify(r.logs));
  check('note : visible dans l’historique', /Siège cran 4/.test(r.hist));
  check('note : reprise la fois suivante pour le même exercice', r.noteBack === 'Siège cran 4' && r.note2 === '', r.noteBack + ' / ' + r.note2);
  const d = await p.evaluate(async () => {
   const w = () => new Promise(r => setTimeout(r, 90)), q = s => document.querySelector(s), click = s => q(s).click(), o = {};
   const go = (m, v) => { const b = document.createElement('button'); b.dataset.mu = m; if (v) b.dataset.v = v; document.body.append(b); b.click(); b.remove(); };
   const add = async n => { click('[data-mu=lpick]'); await w(); const i = q('[data-lq]'); i.value = n; i.dispatchEvent(new Event('input', { bubbles: true })); click('#mulpl [data-mu=ladd]'); await w(); };
   const names = () => [...document.querySelectorAll('.mu-lx .mu-ln')].map(e => e.textContent.replace('?', '').trim());
   const at = n => names().indexOf(n), kgv = (n, v) => { const i = q(`[data-li=kg][data-k="${at(n)}"]`); i.value = v; i.dispatchEvent(new Event('input', { bubbles: true })); };
   const serie = n => click(`[data-mu=lok][data-k="${at(n)}"]`);
   localStorage.removeItem('tf_libre.a'); MM.S.mxml = { a: {} }; MM.rerender(); go('mv', 'libre');
   await add('Développé couché'); await add('Squat'); await add('Curl marteau');
   o.noDrop = !q('[data-mu=ldm]');
   click(`[data-mu=ssopen][data-k="${at('Développé couché')}"]`); await w();
   click(`[data-mu=sspick][data-j="${at('Curl marteau')}"]`); await w();
   o.order = names().join(','); o.block = q('.mu-ss')?.querySelectorAll('.mu-lx').length;
   go('reststop'); kgv('Développé couché', '60'); serie('Développé couché'); o.restA = !!q('#murest');
   kgv('Curl marteau', '14'); serie('Curl marteau'); o.restB = !!q('#murest');
   click(`[data-mu=ldm][data-k="${at('Développé couché')}"]`); o.restDrop = !!q('#murest'); o.dropKg = q(`[data-li=kg][data-k="${at('Développé couché')}"]`).value;
   serie('Développé couché'); o.after = q(`[data-li=kg][data-k="${at('Développé couché')}"]`).value; o.dropRow = q('.mu-drop')?.textContent.replace(/\s+/g, ' ');
   click('[data-mu=lend]'); await w(); click('[data-mu=lsave]'); await w();
   const es = Object.values(MM.S.mxml.a).sort((a, b) => a.o - b.o); o.es = es.map(e => ({ ex: e.ex, rs: e.rs, ks: e.ks, dg: e.dg, ss: !!e.ss }));
   go('mv', 'libre'); click('[data-mu=lagain]'); o.againBlock = q('.mu-ss')?.querySelectorAll('.mu-lx').length; o.prev = q('.mu-prev')?.textContent;
   click('[data-mu=ssoff]'); o.off = !q('.mu-ss');
   click('[data-mu=ssopen]'); await w(); click('[data-mu=ssnew]'); await w(); const i = q('[data-lq]'); i.value = 'Squat'; i.dispatchEvent(new Event('input', { bubbles: true })); click('#mulpl [data-mu=ladd]'); await w(); o.newBlock = q('.mu-ss')?.querySelectorAll('.mu-lx').length;
   click('.mu-ss [data-mu=lrmex]'); o.lone = !q('.mu-ss');
   return o; });
  check('dégressive : proposée seulement après une série', d.noDrop);
  check('superset : les deux exercices sont réunis et voisins', d.block === 2 && d.order === 'Développé couché,Curl marteau,Squat', d.order);
  check('superset : pas de repos entre les deux, repos après le dernier', !d.restA && d.restB);
  check('dégressive : charge baissée d’environ 20 %, sans repos', d.dropKg === '47,5' && !d.restDrop, d.dropKg);
  check('dégressive notée sous la série, charge de travail retrouvée', d.after === '60' && /47,5/.test(d.dropRow || ''), d.after + ' ' + d.dropRow);
  check('enregistrées : dégressive et superset', d.es.length === 2 && d.es[0].dg?.[0]?.[0]?.kg === 47.5 && d.es[0].rs.length === 1 && d.es.every(e => e.ss), JSON.stringify(d.es));
  check('refaire : le superset et la dégressive reviennent', d.againBlock === 2 && /dégressive/.test(d.prev || ''), d.prev);
  check('superset : séparer, ajouter un autre exercice, retirer', d.off && d.newBlock === 2 && d.lone);
  check('muscu libre : aucune erreur', errs.length === 0, errs.join(' | '));
  await p.close(); }

 console.log('Muscu libre : mes séances et historique');
 { const { p, errs } = await fresh();
  await p.addStyleTag({ path: path.join(ROOT, 'style.css') });
  const r = await p.evaluate(async () => {
   const app = document.getElementById('app'), draw = () => { app.innerHTML = MU.view(); }, w = () => new Promise(r => setTimeout(r, 60));
   MX.ready = () => true; MM.rerender = draw; localStorage.clear(); window.confirm = () => true;
   MM.S.mxml = { a: {
    a1: { d: '2026-12-10', t: '18:00', ex: 'Squat', kg: 60, rs: [8, 8], ks: [60, 60], reps: 8, sets: 2, day: 'Séance libre', note: 'Pieds largeur épaules' },
    a2: { d: '2026-12-10', t: '18:00', ex: 'Tirage vertical', kg: 40, rs: [10], ks: [40], reps: 10, sets: 1, day: 'Séance libre' },
    b1: { d: '2026-12-12', t: '18:30', ex: 'Squat', kg: 70, rs: [5], ks: [70], reps: 5, sets: 1, day: 'Séance libre', sid: 's2', o: 0, dur: 42 } } };
   const o = {}, q = s => document.querySelector(s), qa = s => [...document.querySelectorAll(s)], click = s => q(s).click();
   draw(); (() => { const b = document.createElement('button'); b.dataset.mu = 'mv'; b.dataset.v = 'libre'; document.body.append(b); b.click(); b.remove(); })();
   o.folded = qa('[data-mu=lsess]').length === 0 && !q('.mu-lh [data-mu=lexh]') && qa('[data-mu=lhtog][aria-expanded=false]').length === 2;
   click('[data-mu=lhtog][data-v=s]'); click('[data-mu=lhtog][data-v=e]'); o.opened = qa('[data-mu=lhtog][aria-expanded=true]').length === 2;
   o.sess = qa('[data-mu=lsess]').length; o.exs = qa('.mu-lh [data-mu=lexh]').map(b => b.textContent);
   click('[data-mu=lsess][data-v="2026-12-10 18:00"]'); await w(); o.detail = q('#mus').textContent;
   click('#mus [data-mu=lexh]'); await w(); o.exh = q('#mus').textContent; o.rows = qa('#mus .mu-lsx .mu-h').length;
   click('[data-mu=lback]'); await w(); click('[data-mu=lredo]'); await w();
   o.redo = qa('.mu-lx .mu-ln').map(b => b.textContent.replace('?', '').trim()); o.kg = qa('[data-li=kg]').map(i => i.value); o.note = q('[data-li=note]').value;
   click('[data-mu=lcancel]');
   click('[data-mu=lpast]'); o.dateField = !!q('[data-ld]');
   const d = q('[data-ld]'); d.value = '2026-12-01'; d.dispatchEvent(new Event('input', { bubbles: true }));
   click('[data-mu=lpick]'); await w(); const i = q('[data-lq]'); i.value = 'Fentes'; i.dispatchEvent(new Event('input', { bubbles: true })); click('#mulpl [data-mu=ladd]'); await w();
   click('[data-mu=lok]'); click('[data-mu=lend]'); await w(); click('[data-mu=lsave]');
   o.past = Object.values(MM.S.mxml.a).filter(e => e.ex === 'Fentes').map(e => e.d);
   (() => { const b = document.createElement('button'); b.dataset.mu = 'mv'; b.dataset.v = 'libre'; document.body.append(b); b.click(); b.remove(); })(); o.sess2 = qa('[data-mu=lsess]').length;
   click('[data-mu=lsess][data-v="2026-12-10 18:00"]'); await w(); click('[data-mu=lsdel]'); await w();
   o.afterDel = Object.values(MM.S.mxml.a).filter(e => e.d === '2026-12-10').length;
   return o; });
  check('Mes séances et Mes exercices repliés au départ, dévoilés en touchant le titre', r.folded && r.opened, JSON.stringify([r.folded, r.opened]));
  check('mes séances : une ligne par séance', r.sess === 2, r.sess);
  check('mes exercices : liste des exercices faits', r.exs.length === 2 && /Squat/.test(r.exs.join()), JSON.stringify(r.exs));
  check('détail d’une séance : exercices, séries et note', /Squat/.test(r.detail) && /Tirage vertical/.test(r.detail) && /Pieds largeur épaules/.test(r.detail), r.detail.slice(0, 200));
  check('fiche exercice : toutes les perfs et le record', r.rows === 2 && /max estimé/.test(r.exh) && /Record/.test(r.exh), r.exh.slice(0, 200));
  check('refaire une séance : mêmes exercices, derniers poids, note reprise', r.redo.join('/') === 'Squat/Tirage vertical' && r.kg.join('/') === '70/40' && r.note === 'Pieds largeur épaules', JSON.stringify([r.redo, r.kg, r.note]));
  check('séance déjà faite : choix du jour, enregistrée à cette date', r.dateField && r.past.join() === '2026-12-01', JSON.stringify(r.past));
  check('nouvelle séance ajoutée à la liste', r.sess2 === 3, r.sess2);
  check('supprimer une séance', r.afterDel === 0, r.afterDel);
  check('mes séances : aucune erreur', errs.length === 0, errs.join(' | '));
  await p.close(); }

 console.log('Muscu libre : haltères, poids par bras');
 { const { p, errs } = await fresh();
  const r = await p.evaluate(async () => {
   const app = document.getElementById('app'), draw = () => { app.innerHTML = MU.view(); }, w = () => new Promise(r => setTimeout(r, 60));
   MX.ready = () => true; MM.rerender = draw; localStorage.clear(); MM.S.mxml = { a: {} };
   const o = {}, q = s => document.querySelector(s), click = s => q(s).click();
   const add = async n => { click('[data-mu=lpick]'); await w(); const i = q('[data-lq]'); i.value = n; i.dispatchEvent(new Event('input', { bubbles: true })); click('#mulpl [data-mu=ladd]'); await w(); };
   draw(); (() => { const b = document.createElement('button'); b.dataset.mu = 'mv'; b.dataset.v = 'libre'; document.body.append(b); b.click(); b.remove(); })();
   await add('Élévations latérales'); o.auto = q('#mulx0 [data-mu=lpb].on')?.dataset.v;
   await add('Développé couché'); o.auto2 = q('#mulx1 [data-mu=lpb].on')?.dataset.v;
   click('#mulx1 [data-mu=lpb][data-v="1"]'); click('#mulx1 [data-mu=lpb][data-v="0"]'); o.back = q('#mulx1 [data-mu=lpb].on')?.dataset.v;
   const k = q('#mulx0 [data-li=kg]'); k.value = '8'; k.dispatchEvent(new Event('input', { bubbles: true })); click('#mulx0 [data-mu=lok]');
   o.setTxt = q('#mulx0 .mu-ls').textContent;
   const k2 = q('#mulx1 [data-li=kg]'); k2.value = '60'; k2.dispatchEvent(new Event('input', { bubbles: true })); click('#mulx1 [data-mu=lok]');
   click('[data-mu=lend]'); await w(); click('[data-mu=lsave]');
   const L = Object.values(MM.S.mxml.a); o.pb = L.map(e => e.ex + ':' + (e.pb || 0)).sort().join();
   (() => { const b = document.createElement('button'); b.dataset.mu = 'mv'; b.dataset.v = 'libre'; document.body.append(b); b.click(); b.remove(); })(); await add('Élévations latérales'); o.last = q('#mulx0 .mut').textContent;
   return o; });
  check('élévations latérales : « par bras » choisi tout seul', r.auto === '1', r.auto);
  check('développé couché : charge totale par défaut, on peut changer', r.auto2 === '0' && r.back === '0', r.auto2 + r.back);
  check('série affichée en kg/bras', /8 kg\/bras/.test(r.setTxt), r.setTxt);
  check('enregistré : par bras gardé avec la perf', r.pb === 'Développé couché:0,Élévations latérales:1', r.pb);
  check('la fois suivante : « Dernière fois … kg/bras »', /kg\/bras/.test(r.last), r.last);
  check('haltères : aucune erreur', errs.length === 0, errs.join(' | '));
  await p.close(); }

 console.log('Muscu libre : recherche par muscle');
 { const { p, errs } = await fresh();
  const r = await p.evaluate(async () => {
   MX.ready = () => true; MM.rerender = () => { document.getElementById('app').innerHTML = MU.view(); }; localStorage.clear(); MM.S.mxml = { a: {} };
   const q = s => document.querySelector(s), w = () => new Promise(r => setTimeout(r, 60)), o = {};
   MM.rerender(); (() => { const b = document.createElement('button'); b.dataset.mu = 'mv'; b.dataset.v = 'libre'; document.body.append(b); b.click(); b.remove(); })(); q('[data-mu=lpick]').click(); await w();
   const look = async t => { const i = q('[data-lq]'); i.value = t; i.dispatchEvent(new Event('input', { bubbles: true })); await w(); return [...document.querySelectorAll('#mulpl [data-mu=ladd]:not(.mu-lnew)')].map(b => b.textContent.trim()); };
   o.ep = await look('épaule'); o.h = q('#mulpl .mu-h4')?.textContent; o.pecs = await look('pecs'); o.fess = await look('fessiers'); o.abdo = await look('abdos'); o.dos = await look('dos');
   o.nw = !!q('#mulpl .mu-lnew'); o.sq = await look('squat');
   return o; });
  check('« épaule » propose les exercices d’épaules', /Pour les épaules/.test(r.h) && ['Élévations latérales', 'Développé militaire', 'Oiseau haltères', 'Développé Arnold'].every(x => r.ep.includes(x)) && !r.ep.includes('Squat'), JSON.stringify(r.ep));
  check('« pecs » propose développé couché, pompes, écarté', ['Développé couché', 'Pompes', 'Écarté poulie'].every(x => r.pecs.includes(x)), JSON.stringify(r.pecs));
  check('« fessiers » et « abdos » marchent aussi', r.fess.some(x => /Hip thrust/.test(x)) && r.abdo.length >= 4, JSON.stringify([r.fess, r.abdo]));
  check('« dos » propose tirage et rowing', r.dos.includes('Tirage vertical') && r.dos.includes('Rowing barre'), JSON.stringify(r.dos));
  check('recherche par nom inchangée', r.sq[0] === 'Squat', JSON.stringify(r.sq));
  check('recherche par muscle : aucune erreur', errs.length === 0, errs.join(' | '));
  await p.close(); }

 console.log('Plan de cuisson : minuteurs');
 { const { p, errs } = await fresh();
  await p.addScriptTag({ path: path.join(ROOT, 'ux.js') });
  const r = await p.evaluate(async () => {
   const q = s => document.querySelector(s), click = s => q(s).click(), o = {};
   const ids = RP.PLATS.filter(d => RP.etapes(d.id).some(t => /\d+\s*min/.test(t))).slice(0, 2).map(d => d.id);
   UX.cook(ids); o.prep = document.querySelectorAll('#uxk [data-ux=kck]').length; click('[data-ux=kck]'); o.coche = document.querySelectorAll('#uxk .ux-ing.on').length; click('[data-ux=kgo]');
   for (let i = 0; i < 40 && !q('[data-ux=ktimer]'); i++) click('[data-ux=knext]');
   click('[data-ux=ktimer]'); o.one = document.querySelectorAll('.ux-tr').length; o.lance = !!q('.ux-ton');
   click('[data-ux=knext]'); o.apres = document.querySelectorAll('.ux-tr').length;
   click('[data-ux=tpick]'); click('[data-ux=tnew][data-m="5"]'); o.deux = document.querySelectorAll('.ux-tr').length;
   const v0 = q('.ux-tr .ux-tv').textContent; click('[data-ux=tadd]'); o.plus = [v0, q('.ux-tr .ux-tv').textContent];
   click('[data-ux=kclose]'); o.pastille = !!q('#uxtm'); click('#uxtm'); o.rouvert = !!q('#uxk.on') && document.querySelectorAll('.ux-tr').length === 2;
   click('.ux-tr [data-ux=tdel]'); o.un = document.querySelectorAll('.ux-tr').length;
   const wk = RP.weekKey(); MM.S.mxmp = { [wk]: { d: ids, c: 'midi', k: [] } }; MM.S.mxl = { x: { n: 'Pain', ok: false } };
   const app = q('#app'); app.innerHTML = RP.view(); o.cur1 = q('.ux-steps [aria-current]')?.textContent; click('[data-rp=etape][data-v="2"].tf-next'); app.innerHTML = RP.view(); o.cur2 = q('.ux-steps [aria-current]')?.textContent; o.p2 = q('#app .card button.p.big')?.textContent || '';
   click('.ux-steps [data-v="1"]'); app.innerHTML = RP.view(); o.cur3 = q('.ux-steps [aria-current]')?.textContent; app.innerHTML = '';
   click('[data-ux=kclose]'); const h = document.createElement('div'); h.innerHTML = RP.view(); o.btns = h.querySelectorAll('[data-rp=cuit]').length;
   UX.cook(ids); click('[data-ux=kgo]'); o.pour = 0; for (let i = 0; i < 80 && q('[data-ux=knext]'); i++) { o.pour += document.querySelectorAll('#uxk .ux-ings li').length; click('[data-ux=knext]'); } click('[data-ux=kclose]'); UX.cook(ids); click('[data-ux=kgo]'); for (let i = 0; i < 80 && q('[data-ux=knext]'); i++) click('[data-ux=knext]'); o.fin = q('[data-ux=kdone]').textContent; click('[data-ux=kdone]'); o.k = MM.S.mxmp[wk].k.length;
   return o; });
  check('mode cuisine : « Sors tout » liste les ingrédients, on coche', r.prep > 3 && r.coche === 1, JSON.stringify([r.prep, r.coche]));
  check('mode cuisine : les quantités de l’étape sont affichées', r.pour > 0, r.pour);
  const q = await p.evaluate(() => {
   const etape = (id, re) => { UX.cook([id]); document.querySelector('[data-ux=kgo]').click(); for (let i = 0; i < 30; i++) { const t = document.querySelector('#uxk .ux-kt').textContent; if (re.test(t)) break; const n = document.querySelector('[data-ux=knext]'); if (!n) break; n.click(); } const l = [...document.querySelectorAll('#uxk .ux-ings .ux-in')].map(x => x.textContent); document.querySelector('[data-ux=kclose]').click(); return l; };
   const o = { moz: etape('quesa', /mozzarella/i), from: etape('burgerbowl', /fromage blanc/i), ecarts: [] };
   RP.PLATS.forEach(d => { const a = RP.aSortir(d.id), pp = RP.parPersonne(d.id); pp?.cuire.forEach(c => { const x = a.l.find(y => y.nom === c.nom); if (x && x.txt !== c.cru) o.ecarts.push(d.id + ' ' + c.nom + ' ' + x.txt + '/' + c.cru); }); });
   const anciens = RP.byId; RP.byId = id => id === 'piege' ? { nom: 'Piège', ing: {} } : anciens(id); const et = RP.etapes, so = RP.aSortir;
   RP.etapes = id => id === 'piege' ? ['a'.repeat(40) + '_'] : et(id); RP.aSortir = id => id === 'piege' ? { n: 0, l: ['*', '(blanc', '(a+)+'].map(nom => ({ nom, txt: '1' })) } : so(id);
   const t0 = performance.now(); try { UX.cook(['piege']); document.querySelector('[data-ux=kgo]').click(); o.piege = !!document.querySelector('#uxk .ux-kt'); } catch (e) { o.piege = String(e); } o.ms = performance.now() - t0;
   document.querySelector('[data-ux=kclose]')?.click(); RP.byId = anciens; RP.etapes = et; RP.aSortir = so;
   return o; });
  check('mozzarella repérée dans l’étape', q.moz.some(x => /Mozzarella/.test(x)), JSON.stringify(q.moz));
  check('fromage blanc sans le fromage râpé', q.from.some(x => x.startsWith('Fromage blanc')) && !q.from.some(x => x.startsWith('Fromage râpé')), JSON.stringify(q.from));
  check('« Sors tout » et « Pèse avant de cuire » : mêmes grammes', !q.ecarts.length, q.ecarts.slice(0, 5).join(', '));
  check('nom d’ingrédient piégé : la cuisine continue', q.piege === true && q.ms < 1000, q.piege + ' ' + Math.round(q.ms));
  check('minuteur lancé et affiché en bas', r.one === 1 && r.lance, JSON.stringify(r));
  check('il reste à l’étape suivante', r.apres === 1, r.apres);
  check('deux minuteurs en même temps', r.deux === 2, r.deux);
  check('+1 min ajoute une minute', r.plus[0] !== r.plus[1], r.plus.join(' → '));
  check('fermé : pastille qui rouvre le plan avec les minuteurs', r.pastille && r.rouvert);
  check('on arrête un minuteur', r.un === 1, r.un);
  check('étapes touchables : « Courses faites » passe à Cuisiner, on peut revenir', r.cur1 === 'Acheter' && r.cur2 === 'Cuisiner' && /Plan de cuisson/.test(r.p2) && r.cur3 === 'Acheter', [r.cur1, r.cur2, r.p2, r.cur3].join(' / '));
  check('« J’ai cuisiné » visible même s’il reste des courses', r.btns === 2, r.btns);
  check('fin du plan : « J’ai cuisiné » coche tous les plats', /J’ai cuisiné/.test(r.fin) && r.k === 2, r.fin + ' ' + r.k);
  check('minuteurs : aucune erreur', errs.length === 0, errs.join(' | '));
  await p.close(); }

 console.log('Micro-animations');
 { const { p, errs } = await fresh();
  await p.addScriptTag({ path: path.join(ROOT, 'anim.js') });
  await p.addStyleTag({ content: '.tf-pulse,.tf-swap{animation:x 5s}@keyframes x{to{opacity:1}}' });
  const r = await p.evaluate(async () => {
   const app = document.getElementById('app'), raf = () => new Promise(k => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(k, 20)))), o = {};
   app.innerHTML = '<button data-dr="ok" data-k="x">Valider</button><button data-ux="tok" data-id="a"><svg></svg>Ok</button><label><input type="checkbox" data-rp="chk" data-k="pain"> Pain</label><button data-mx="fav"><svg></svg></button><button data-mu="vers">Autre</button>';
   const q = s => app.querySelector(s);
   q('[data-dr=ok]').click(); await raf(); o.pulse = q('[data-dr=ok]').classList.contains('tf-pulse');
   // l'écran est redessiné après le clic : on anime le nouveau bouton
   q('[data-ux=tok]').addEventListener('click', () => { app.querySelector('[data-ux=tok]').outerHTML = '<button data-ux="tok" data-id="a"><svg></svg>Ok</button>'; });
   q('[data-ux=tok]').click(); await raf(); o.redessine = q('[data-ux=tok]').classList.contains('tf-pulse');
   q('[data-rp=chk]').click(); await raf(); o.coche = q('[data-rp=chk]').classList.contains('tf-swap');
   q('[data-mx=fav]').click(); await raf(); o.etoile = q('[data-mx=fav] svg').classList.contains('tf-swap');
   q('[data-mu=vers]').click(); await raf(); o.rien = !q('[data-mu=vers]').className;
   const b = q('[data-dr=ok]'); b.classList.remove('tf-pulse'); b.click(); await raf(); o.repete = !b.classList.contains('tf-pulse');
   document.documentElement.classList.add('no-motion'); ANIM._last['mx:fav'] = 0; q('[data-mx=fav] svg').classList.remove('tf-swap'); q('[data-mx=fav]').click(); await raf(); o.coupe = !q('[data-mx=fav] svg').classList.contains('tf-swap');
   return o; });
  check('pulsation quand on valide', r.pulse);
  check('pulsation aussi sur le bouton redessiné (écran mis à jour)', r.redessine);
  check('case cochée : icône qui apparaît avec un flou', r.coche);
  check('étoile favori : changement avec un flou', r.etoile);
  check('bouton ordinaire : pas d’animation', r.rien);
  check('action répétée vite : plus d’animation (fréquent = sobre)', r.repete);
  check('« Réduire les animations » coupe tout', r.coupe);
  const r2 = await p.evaluate(async () => {
   const app = document.getElementById('app'), o = {};
   MX.ready = () => true; MM.rerender = () => { app.innerHTML = MU.view(); }; localStorage.clear(); app.innerHTML = MU.view(); app.querySelector('[data-mu=mv][data-v=seance]')?.click(); app.innerHTML = MU.view();
   o.focus = app.querySelectorAll('.tf-focus').length; o.gros = app.querySelectorAll('.tf-focus ~ * .p, .mu-qa').length; o.liens = app.querySelectorAll('.mu-tiles button').length;
   const card = document.createElement('div'); card.style.cssText = 'position:fixed;top:100px;left:20px;width:200px;height:60px'; document.body.appendChild(card);
   const sh = document.createElement('div'); sh.style.cssText = 'position:fixed;top:0;left:0;width:390px;height:800px'; document.body.appendChild(sh);
   document.documentElement.classList.remove('no-motion'); o.grow = ANIM.grow(card, sh) && sh.getAnimations().length > 0;
   let fini = false; o.shrink = ANIM.shrink(card, sh, () => { fini = true; }); await new Promise(k => setTimeout(k, 400)); o.fini = fini;
   return o; });
  check('Muscu sans programme : une seule grosse carte (point focal), le reste en liens', r2.focus === 1 && r2.gros === 0 && r2.liens === 4, JSON.stringify(r2));
  check('la fiche grandit depuis la carte et y retourne en se fermant', r2.grow && r2.shrink && r2.fini, JSON.stringify(r2));
  check('micro-animations : aucune erreur', errs.length === 0, errs.join(' | '));
  await p.close(); }

 console.log('Muscu : 3 écrans et course à pied');
 { const { p, errs } = await fresh(); errs.length = 0;
  const r = await p.evaluate(async () => {
   const app = document.getElementById('app'), o = {};
   MX.ready = () => true; MM.rerender = () => { app.innerHTML = MU.view(); }; localStorage.clear(); app.innerHTML = MU.view();
   o.seg = [...app.querySelectorAll('.mu-tiles b,.mu-plus>button')].map(b => b.textContent.trim()).join(',');
   app.querySelector('[data-v=progs]').click(); await new Promise(k => setTimeout(k, 50)); app.innerHTML = MU.view();
   app.querySelector('[data-mu=ptous]')?.click(); await new Promise(k => setTimeout(k, 30)); app.innerHTML = MU.view(); app.querySelector('[data-mu=smore]').click(); await new Promise(k => setTimeout(k, 30)); app.innerHTML = MU.view(); o.cycles = !!app.querySelector('[data-mu=mv][data-v=cycles]');
   app.querySelector('[data-mu=mv][data-v=cycles]').click(); app.innerHTML = MU.view(); o.back = (app.querySelector('.mu-back button')?.textContent || '').includes('Programmes');
   app.querySelector('.mu-back button').click(); app.querySelector('.mu-back button')?.click(); app.innerHTML = MU.view();
   o.norun = !app.querySelector('[data-mu=run]'); const rb = document.createElement('button'); rb.dataset.mu = 'run'; app.appendChild(rb); o.run = true; rb.click(); await new Promise(k => setTimeout(k, 100));
   const km = document.querySelector('[data-rf=km]'), mi = document.querySelector('[data-rf=min]'); km.value = '5'; km.dispatchEvent(new Event('input', { bubbles: true })); mi.value = '30'; mi.dispatchEvent(new Event('input', { bubbles: true }));
   o.al = document.querySelector('#murun-a')?.textContent; o.kc = document.querySelector('#murun-k')?.textContent;
   document.querySelector('[data-mu=saverun]').click(); await new Promise(k => setTimeout(k, 100));
   o.saved = Object.values(MM.S.mxml?.a || MM.S.mxml?.[Object.keys(MM.S.mxml || {})[0]] || {}).some(e => e.km === 5 && e.kind === 'v');
   return o; });
  check('Muscu : une seule page avec lignes vers Mon carnet, Programmes, Progrès', /Mon carnet/.test(r.seg) && /Mes progrès/.test(r.seg), JSON.stringify(r));
  check('Cycles de force sous Programmes, retour vers Programmes', r.cycles && r.back, JSON.stringify(r));
  check('Course : plus dans Muscu (carte « Tu cours aujourd’hui ? » sur Aujourd’hui), 5 km en 30 min, allure 6:00 et kcal calculées', r.norun && r.run && r.al === '6:00 /km' && /^\d+ kcal$/.test(r.kc), JSON.stringify(r));
  check('Course enregistrée', r.saved, JSON.stringify(r));
  await p.close(); }

 console.log('Courses : listes précédentes');
 { const { p, errs } = await fresh(); errs.length = 0;
  const r = await p.evaluate(async () => {
   const app = document.getElementById('app'), o = {}; MM.rerender = () => { app.innerHTML = RP.courses(); };
   const past = (() => { const d = new Date(); d.setDate(d.getDate() - 14 - ((d.getDay() + 6) % 7)); return d.toISOString().slice(0, 10); })();
   MM.S.mxmp = { [past]: { d: ['poulet'], c: 'l', l: 'fixe', k: [] } }; MM.S.mxlc = { [past]: {} };
   app.innerHTML = RP.courses(); o.lien = !!app.querySelector('[data-rp=cv][data-v=passe]');
   app.querySelector('[data-rp=cv][data-v=passe]').click(); await new Promise(k => setTimeout(k, 50));
   o.h = app.textContent.replace(/\s+/g, ' '); return o; });
  check('Courses : lien vers les listes précédentes', r.lien, JSON.stringify(r).slice(0, 200));
  check('la semaine passée est listée avec ses articles', /Semaine du/.test(r.h) && /Mes listes précédentes|Ma liste/.test(r.h), r.h.slice(0, 200));
  await p.close(); }

 console.log('Étirements après la séance');
 { const { p, errs } = await fresh();
  await p.addScriptTag({ path: path.join(ROOT, 'etirements.js') });
  const r = await p.evaluate(() => {
   const o = {}; localStorage.removeItem('tf_etir.a');
   o.z = MU.zones(['Développé couché', 'Pompes', 'Développé militaire haltères', 'Extension triceps corde']);
   o.leg = MU.zones(['Squat barre', 'Leg curl', 'Mollets debout']);
   o.pick = ET.pick(o.z); o.sec = ET.secs(o.pick, 30);
   o.legPick = ET.pick(o.leg);
   o.none = ET.pick([]).length;
   ET.after(['Développé couché'], 'Pecs'); o.offre = /On s’étire/.test(document.querySelector('#etr').innerHTML);
   document.querySelector('[data-et=off]').click(); o.closed = !document.querySelector('#etr').classList.contains('on');
   ET.after(['Développé couché'], 'Pecs'); o.offAfter = !document.querySelector('#etr').classList.contains('on');
   localStorage.removeItem('tf_etir.a');
   ET.choose(); o.choix = !!document.querySelector('[data-et=zone][data-v=haut].on');
   document.querySelector('[data-et=go]').click(); o.liste = document.querySelectorAll('.et-row').length;
   const before = ET._S().ids.join(); document.querySelector('[data-et=sw][data-k="0"]').click(); o.swapped = ET._S().ids.join() !== before && new Set(ET._S().ids).size === ET._S().ids.length;
   document.querySelector('[data-et=start]').click(); o.run = ET._S().v === 'run' && ET._S().ph === 'prep';
   for (let i = 0; i < 40 && ET._S()?.v === 'run'; i++) document.querySelector('[data-et=pass]').click();
   o.fin = ET._S()?.v === 'fin' && ET._S().done === ET._S().ids.length;
   document.querySelector('[data-et=close]').click(); o.end = !ET._S();
   return o; });
  check('muscles travaillés → zones (pecs, épaules, triceps, sans « cardio » à cause de la corde)', r.z.join() === 'pec,epa,tri', r.z.join());
  check('séance jambes → cuisses, fessiers, ischios, mollets', ['qua', 'isc', 'mol'].every(z => r.leg.includes(z)), r.leg.join());
  check('environ 4 minutes proposées, étirements adaptés', r.pick.includes('pec') && r.pick.includes('croise') && r.pick.includes('tri') && r.sec >= 240 && r.sec <= 330, r.pick.join() + ' ' + r.sec);
  check('jambes : étirements des jambes', r.legPick.includes('quad') && r.legPick.includes('mollet'), r.legPick.join());
  check('au moins 3 étirements même sans muscle reconnu', r.none >= 3);
  check('proposition après la séance, « ne plus proposer » respecté', r.offre && r.closed && r.offAfter);
  check('à tout moment : zones, liste, changer sans doublon', r.choix && r.liste >= 3 && r.swapped);
  check('minuteur : départ, passer jusqu’à la fin, fermer', r.run && r.fin && r.end);
  check('étirements sans erreur', !errs.length, errs.join(' | '));
  await p.close(); }
 { /* Partager une séance et une semaine de plats : ce qui part, ce qui arrive */
  const SRV = {};
  const page = async () => { const { p, errs } = await fresh(); await p.addScriptTag({ path: path.join(ROOT, 'partage.js') });
   await p.evaluate(() => { MM.go = () => {}; MM.tf = { share: async (k, t, de, n, d) => { window.__sent = { k, t, de, n, d: JSON.parse(JSON.stringify(d)) }; return 'ABCD2345'; }, shareGet: async c => window.__srv[c] }; MX.who = () => 'Antoine'; localStorage.clear(); }); return { p, errs }; };
  const tick = p => p.evaluate(() => new Promise(k => setTimeout(k, 30)));
  // envoyeur
  const A = await page();
  const s1 = await A.p.evaluate(async () => {
   const D = new Date().toISOString().slice(0, 10), o = {};
   MM.S.mxml = { a: { e1: { d: D, t: '18:00', ex: 'Développé couché', day: 'Séance libre', sid: 's1', nom: 'Pecs + Épaules', rs: [8, 8, 8, 8], ks: [70, 70, 70, 70], kg: 70, reps: 8, sets: 4, o: 0, note: 'banc 3' }, e2: { d: D, t: '18:00', ex: 'Élévations latérales', day: 'Séance libre', sid: 's1', nom: 'Pecs + Épaules', rs: [12, 12, 10], ks: [10, 10, 10], kg: 10, reps: 12, sets: 3, o: 1, pb: 1 } } };
   MU.shareSess('s1'); o.ouvert = !!document.querySelector('#ptm'); o.charges = document.querySelector('[data-pt=tg][data-k=kg]')?.getAttribute('aria-checked');
   document.querySelector('[data-pt=send]').click(); await new Promise(k => setTimeout(k, 30)); o.sent = window.__sent; o.code = document.querySelector('.pt-code b')?.textContent;
   document.querySelector('[data-pt=x]').click();
   const wk = RP.curWeek(), ids = RP.PLATS.slice(0, 2).map(x => x.id);
   MM.S.mxpl = { m1: { nom: 'Bowl maison', ing: { 'Blanc de poulet': 150, 'Riz basmati': 80 }, et: ['Cuire le riz'] } };
   MM.S.mxmp = { [wk]: { d: [...ids, 'um1'] } };
   RP.shareWeek(); o.rows = document.querySelectorAll('#ptm [data-pt=tg]').length;
   document.querySelector(`[data-pt=tg][data-k="${ids[1]}"]`).click();
   o.btn = document.querySelector('[data-pt=send]').textContent.trim();
   document.querySelector('[data-pt=send]').click(); await new Promise(k => setTimeout(k, 30)); o.sem = window.__sent;
   o.ids = ids; return o; });
  check('partage séance : la fiche s’ouvre, charges désactivées par défaut', s1.ouvert && s1.charges === 'false', JSON.stringify(s1.charges));
  check('séance partagée : exercices et séries, sans charges ni notes ni date', s1.sent.k === 'seance' && s1.sent.n === 2 && s1.sent.d.es.length === 2 && s1.sent.d.es.every(e => !e.ks && !e.note && !e.d && !e.kg) && s1.sent.d.es[0].rs.length === 4 && s1.sent.de === 'Antoine', JSON.stringify(s1.sent));
  check('lien prêt : code affiché', s1.code === 'ABCD-2345', s1.code);
  check('partage semaine : un interrupteur par plat, décocher en retire un', s1.rows === 3 && /2 plats/.test(s1.btn), s1.btn);
  check('semaine partagée : plat maison avec sa recette, plat intégré par son id, aucune portion', s1.sem.k === 'semaine' && s1.sem.d.plats.length === 2 && s1.sem.d.plats[0].id === s1.ids[0] && s1.sem.d.plats[1].own?.ing?.['Blanc de poulet'] === 150 && !JSON.stringify(s1.sem.d).match(/kcal|part|who/), JSON.stringify(s1.sem));
  check('partage : aucune erreur côté envoi', A.errs.length === 0, A.errs.join(' | '));
  await A.p.close();
  // destinataire
  const B = await page();
  const s2 = await B.p.evaluate(async ([sea, sem]) => {
   window.__srv = { SEA00001: { kind: 'seance', titre: sea.t, de: 'Antoine', n: sea.n, data: sea.d }, SEM00001: { kind: 'semaine', titre: sem.t, de: 'Antoine', n: sem.n, data: sem.d } };
   const o = {}, w = ms => new Promise(k => setTimeout(k, ms));
   MM.S.mxml = { a: { z: { d: '2026-01-01', t: '10:00', ex: 'Développé couché', day: 'Séance libre', rs: [5], ks: [90], kg: 90, reps: 5, sets: 1 } } };
   PT.ouvrir('sea0-0001'); await w(30); o.lignes = document.querySelectorAll('#ptm .pt-li').length;
   document.querySelector('[data-pt=faire]').click(); await w(10);
   const L = JSON.parse(localStorage.getItem('tf_libre.a')); o.lib = L;
   PT.ouvrir('SEM00001'); await w(30); o.wks = document.querySelectorAll('[data-pt=wk]').length;
   const nx = document.querySelectorAll('[data-pt=wk]')[1]; o.nxw = nx.dataset.v; nx.click();
   document.querySelector('[data-pt=utiliser]').click(); await w(10);
   o.plan = MM.S.mxmp?.[o.nxw]; o.pl = MM.S.mxpl;
   PT.ouvrir('SEM00001'); await w(30); document.querySelector('[data-pt=garder]').click(); o.recu = MM.S.mxrecu?.a?.SEM00001;
   PT.ouvrir('NOPE1234'); await w(30); o.introuvable = /introuvable/i.test(document.querySelector('#ptm h3')?.textContent || '');
   return o; }, [s1.sent, s1.sem]);
  check('séance reçue : aperçu des exercices', s2.lignes === 2, String(s2.lignes));
  check('« Faire cette séance » : séance libre prête, ses propres charges gardées, objectif affiché', s2.lib?.ex.length === 2 && s2.lib.ex[0].kg === 90 && s2.lib.ex[1].r === 12 && s2.lib.ex[1].pb === 1 && s2.lib.ex[0].obj === '4 × 8' && s2.lib.nom === 'Pecs + Épaules', JSON.stringify(s2.lib));
  check('semaine reçue : choix parmi 4 semaines', s2.wks === 4);
  check('« Utiliser ces plats » : ajoutés à la semaine choisie, plat maison copié', s2.plan?.d?.length === 2 && s2.plan.d[0] === s1.ids[0] && Object.values(s2.pl || {}).some(x => x.nom === 'Bowl maison' && /Antoine/.test(x.src)), JSON.stringify([s2.plan, s2.pl]));
  check('garder pour plus tard : rangé dans mes partages reçus', s2.recu?.kind === 'semaine' && s2.recu.data.plats.length === 2);
  check('code inconnu : message clair', s2.introuvable);
  check('partage : aucune erreur côté réception', B.errs.length === 0, B.errs.join(' | '));
  await B.p.close(); }

 console.log('Badge placard');
 { const { p, errs } = await fresh();
  const r = await p.evaluate(() => {
   MM.S.mxp = { a: { name: 'Antoine', part: 1 } };
   const d = RP.PLATS.find(x => x.id === 'curry'), slug = n => n.toLowerCase().replace(/œ/g, 'oe').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''), txt = () => RP.placardBadge(d).replace(/<[^>]*>/g, '').trim();
   const st = L => MM.S.mxst = Object.fromEntries(L.map(n => [slug(n), { n, g: 5000 }]));
   const ing = Object.keys(d.ing), sans = ing.filter(n => n !== 'Huile d’olive'), o = {};
   MM.S.mxst = {}; o.vide = txt();
   st(sans); o.tout = txt();
   st(sans.slice(1)); o.un = txt();
   st(sans.slice(3)); o.trois = txt();
   st(sans); MM.S.mxst[slug(sans[0])] = { n: sans[0], g: 1, u: 1 }; o.sansQte = txt();
   st(sans); o.idees = window.RP.ideesPlacard().map(x => [x.d.id, x.m.length, x.ai]);
   MM.S.mxst = {}; o.sansStock = window.RP.ideesPlacard().length;
   const courant = { 'Blanc de poulet': 'poulet', 'Riz basmati': 'riz', 'Lait de coco léger': 'lait de coco', 'Oignons': 'oignon' };
   st(ing.map(n => courant[n] || n)); o.courant = txt();
   st(ing.filter(n => n !== 'Lait de coco léger').concat('lait')); o.lait = txt();
   return o; });
  check('idées : le plat complet arrive en tête, rien sans placard', r.idees[0]?.[1] === 0 && r.idees.some(x => x[0] === 'curry') && r.sansStock === 0, JSON.stringify(r.idees.slice(0, 4)));
  check('noms courants reconnus (riz, poulet, oignon), sans confondre lait et lait de coco', r.courant === 'Tout au placard' && r.lait === 'Il manque 1', `${r.courant} / ${r.lait}`);
  check('badge placard : rien quand le placard est vide', r.vide === '', r.vide);
  check('badge « Tout au placard », l’huile ne bloque pas', r.tout === 'Tout au placard', r.tout);
  check('badge « Il manque 1 », rien sous 60 %', r.un === 'Il manque 1' && r.trois === '', `${r.un} / ${r.trois}`);
  check('article noté sans quantité : compté comme présent', r.sansQte === 'Tout au placard', r.sansQte);
  check('badge placard : aucune erreur', !errs.length, errs.join(' | '));
  await p.close(); }

 console.log('Sans gluten');
 { const { p, errs } = await fresh();
  const r = await p.evaluate(() => {
   const P = RP.PLATS, by = id => P.find(x => x.id === id) || RP.PETITS.find(x => x.id === id), sg = d => d.tags.includes('sg');
   MM.S.mxp = { a: { name: 'Léa', part: 1, nogo: ['gluten'] } };
   const pf = RP.profils()[0], B = d => RP.bloque(pf, d);
   return { n: P.filter(sg).length, faux: [...P, ...RP.PETITS, ...RP.PLAISIR].filter(d => sg(d) && Object.keys(d.ing).some(n => /^(pâtes$|spaghetti|semoule|boulgour|tortillas|pain (?!sans)|baguette|chapelure|farine$|gnocchis|ravioles|flocons|granola|sauce soja$)/i.test(n))).map(d => d.id),
    b: [B(by('bolo')), B(by('sgbolo')), B(by('teriyaki')), B(by('xporridge')), B(by('saumon'))], gouts: RP.GOUTS.map(g => g[0]).includes('gluten') };
  });
  check('au moins 60 plats sans gluten', r.n >= 60, r.n);
  check('sans gluten : aucun ingrédient à blé ou avoine', !r.faux.length, r.faux.join(', '));
  check('profil sans gluten : pâtes, sauce soja classique et porridge écartés', r.b.join() === 'true,false,true,true,true', r.b.join());
  check('« Sans gluten » dans les régimes de chacun', r.gouts);
  check('pas d’erreur JavaScript', !errs.length, errs.join(' | '));
  await p.close(); }

 console.log('Régimes : végétarien, vegan, diabète');
 { const { p, errs } = await fresh();
  const r = await p.evaluate(() => {
   const o = {}, P = RP.PLATS, by = id => P.find(x => x.id === id), lis = h => { const d = document.createElement('div'); d.innerHTML = h; return d; };
   o.inconnu = P.flatMap(x => Object.keys(x.ing).filter(n => !RP.ING[n]).map(n => x.id + ':' + n));
   o.sansEtapes = P.filter(x => !RP.etapes(x.id).length).map(x => x.id);
   o.nb = ['vege', 'vegan', 'diab'].map(t => P.filter(x => x.tags.includes(t)).length);
   o.veganAnimal = P.filter(x => x.tags.includes('vegan') && Object.keys(x.ing).some(n => /œuf|lait demi|fromage|feta|yaourt grec|poulet|saumon|miel/i.test(n))).map(x => x.id);
   o.diabTrop = [...P, ...RP.PETITS].filter(x => x.tags.includes('diab') && (x.g == null || x.g > 50)).map(x => x.id);
   o.dahl = by('dahl').tags.includes('vegan'); o.bowlFeta = by('bowl').tags.includes('vegan'); o.miel = by('mielail').tags.includes('diab'); o.frites = by('fritesbacon').tags.includes('diab');
   o.soja = RP.PETITS.find(x => x.id === 'xchiapud').tags.join(',');
   MM.S.mxp = { a: { name: 'Antoine', part: 1 }, b: { name: 'Léa', part: 1, nogo: ['vegan'] }, c: { name: 'Marc', part: 1, nogo: ['diabete'] } };
   const pf = id => RP.profils().find(x => x.id === id);
   o.gouts = RP.GOUTS.map(g => g[0]).join(',');
   const B = (id, d) => RP.bloque(pf(id), by(d) || RP.PETITS.find(x => x.id === d) || RP.PLAISIR.find(x => x.id === d));
   o.lea = [B('b', 'curry'), B('b', 'shakshuka'), B('b', 'chilisin'), B('b', 'xporrveg')]; o.marc = [B('c', 'chili'), B('c', 'saumonlent'), B('c', 'xporridge'), B('c', RP.PLAISIR[0].id)];
   return o; });
  check('chaque ingrédient des plats a ses valeurs', !r.inconnu.length, r.inconnu.join(', '));
  check('chaque plat prêt a ses étapes', !r.sansEtapes.length, r.sansEtapes.join(', '));
  check('au moins 20 végétariens, 10 vegan et 20 « glucides maîtrisés »', r.nb[0] >= 20 && r.nb[1] >= 10 && r.nb[2] >= 20, r.nb.join('/'));
  check('vegan : aucun produit animal', !r.veganAnimal.length, r.veganAnimal.join(', '));
  check('diabète : glucides connus et 50 g max', !r.diabTrop.length, r.diabTrop.join(', '));
  check('vegan et diabète devinés depuis les ingrédients (dahl vegan, feta non, miel et frites non)', r.dahl && !r.bowlFeta && !r.miel && !r.frites);
  check('« lait de soja sans sucre » : vegan et glucides maîtrisés', /vegan/.test(r.soja) && /diab/.test(r.soja), r.soja);
  check('Vegan et Diabète dans les régimes de chacun', /vegan/.test(r.gouts) && /diabete/.test(r.gouts), r.gouts);
  check('profil vegan : plats avec viande, œufs ou fromage écartés, plats végétaux proposés', r.lea.join() === 'true,true,false,false', r.lea.join());
  check('profil diabète : plats riches en glucides écartés, repas plaisir laissé au choix', r.marc.join() === 'true,false,true,false', r.marc.join());
  check('pas d’erreur JavaScript', !errs.length, errs.join(' | '));
  await p.close(); }

 console.log('Repas plaisir et fautes de frappe');
 { const { p, errs } = await fresh();
  await p.addScriptTag({ path: path.join(ROOT, 'aliments.js') });
  const r = await p.evaluate(() => {
   const o = {}, L = RP.PLAISIR, c = RP.curWeek();
   o.n = L.length; o.dans = L.every(d => RP.PLATS.includes(d) && d.tags.includes('plaisir') && RP.etapes(d.id).length >= 3 && Object.keys(d.ing).every(n => RP.ING[n]));
   MM.S.mxorg = { m: 'grille' }; MM.S.mxp = { a: { name: 'Antoine', part: 1 } };
   MM.S[`mxmp`] = { [c]: { g: { d5: 'pl-raclette' }, who: ['a'] } };
   const g = () => RP.needs(RP.plan()).find(x => /raclette/i.test(x.n))?.g || 0;
   o.place = RP.plan().g.d5; o.un = g();
   MM.S.mxp.b = { name: 'Léa', part: 1 }; MM.S.mxp.e = { name: 'Tom', part: 0.5 }; MM.S.mxmp[c].who = ['a', 'b', 'e']; o.trois = g();
   o.idees = ['cut', 'bulk', 'keep'].flatMap(x => RP.idees({}, x, 0)).filter(d => d.tags.includes('plaisir')).length;
   o.porc = RP.bloque({ nogo: ['halal'], non: [] }, L.find(d => d.id === 'pl-saucissepuree'));
   o.typo = ['spagetti', 'mozarela', 'bannane'].map(q => MATCH.corrige(q, () => ['Spaghetti complets', 'Mozzarella light', 'Banane'], 't'));
   return o; });
  check('au moins 40 repas plaisir, rangés avec les autres plats, avec leurs étapes', r.n >= 40 && r.dans, r.n);
  check('repas plaisir placé dans le planning', r.place === 'pl-raclette', r.place);
  check('courses du repas plaisir : suivent les personnes du foyer', r.un === 200 && r.trois === 500, `${r.un} / ${r.trois}`);
  check('repas plaisir jamais proposé tout seul', r.idees === 0, r.idees);
  check('saucisses de porc écartées en halal', r.porc === true);
  check('fautes de frappe corrigées (spagetti, mozarela, bannane)', r.typo.join() === 'spaghetti,mozzarella,banane', r.typo.join());
  check('repas plaisir : pas d’erreur JavaScript', !errs.length, errs.join(' | '));
  await p.close(); }

 console.log('Muscu : programme sur mesure, mes programmes, carnet');
 { const { p, errs } = await fresh();
  await p.addStyleTag({ path: path.join(ROOT, 'style.css') });
  const r = await p.evaluate(async () => {
   const app = document.getElementById('app'), draw = () => { app.innerHTML = MU.view(); }, w = () => new Promise(r => setTimeout(r, 60));
   MX.ready = () => true; MM.rerender = draw; localStorage.clear(); window.confirm = () => true; document.body.insertAdjacentHTML('beforeend', '');
   const set0 = MM.setMany; MM.setMany = o => { set0(o); draw(); };
   const o = {}, q = s => document.querySelector(s), qa = s => [...document.querySelectorAll(s)], click = s => q(s).click();
   const go = v => { const b = document.createElement('button'); b.dataset.mu = 'mv'; b.dataset.v = v; document.body.append(b); b.click(); b.remove(); };
   const type = (s, v) => { const i = q(s); i.value = v; i.dispatchEvent(new Event('input', { bubbles: true })); };
   const add = async n => { click('#mus [data-mu=pgadd]'); await w(); type('[data-lq]', n); click('#mulpl [data-mu=ladd]'); await w(); };
   draw(); go('progs'); o.entrees = !!q('[data-mu=qzopen]') && !!q('[data-mu=pgnew]');
   click('[data-mu=pgnew]'); await w(); type('[data-pg=name]', 'Mon split'); await add('Squat'); await add('Curl biceps haltères');
   type('[data-pg=s][data-j="0"]', '5'); type('[data-pg=reps][data-j="0"]', '5'); click('[data-mu=pgaddday]'); type('[data-pg=day]', 'Dos'); await add('Tirage vertical');
   click('[data-mu=pgsave][data-v=go]'); await w();
   const R = MM.S.mxr.a, G = Object.values(MM.S.mxpg.a);
   o.prog = R.name === 'Mon split' && R.days.length === 2 && R.days[0].ex[0].s === 5 && R.days[0].ex[0].lo === 5 && R.days[0].ex[0].hi === 5 && R.days[1].n === 'Dos' && R.perso === 1;
   o.garde = G.length === 1 && G[0].days.length === 2; o.card = app.textContent.includes('Modifier mon programme') || !!q('[data-mu=pgcur]');
   click('[data-mu=pgcur]'); await w(); await add('Gainage'); click('[data-mu=pgsave]'); await w(); o.edit = MM.S.mxr.a.days[0].ex.length === 3 && Object.values(MM.S.mxpg.a)[0].days[0].ex.length === 3;
   /* questions */
   go('progs'); click('[data-mu=qzopen]'); await w();
   for (const v of ['muscle', 'inter', '3', 'salle', 'full', 'tout']) { click(`#mus [data-mu=qzans][data-v="${v}"]`); await w(); }
   o.res = q('#mus').textContent; o.vol = qa('.mu-vol li b').map(b => +b.textContent.replace(',', '.'));
   click('[data-mu=qzgo]'); await w(); o.suivi = MM.S.mxr.a.name !== 'Mon split' && Object.values(MM.S.mxpg.a).length === 1;
   /* carnet : séance libre, série suivante reprise de la dernière fois */
   MM.S.mxml = { a: { c1: { d: new Date().toISOString().slice(0, 10), t: '09:00', ex: 'Squat', kg: 70, rs: [8, 6], ks: [60, 70], reps: 6, sets: 2, day: 'Séance libre', sid: 's1' } } };
   go('libre'); click('[data-mu=lpick]'); await w(); type('[data-lq]', 'Squat'); click('#mulpl [data-mu=ladd]'); await w();
   click('[data-mu=lok]'); o.suite = [q('[data-li=kg]').value, q('[data-li=r]').value].join('/'); o.prev = q('.mu-prev')?.textContent || '';
   click('[data-mu=lcancel]'); o.mois = q('.mu-mois')?.textContent || '';
   click('[data-mu=lhtog][data-v=s]'); click('[data-mu=lsess]'); await w(); click('[data-mu=lkeep]'); await w(); o.keep = q('[data-pg=s]')?.value; 
   return o; });
  check('Programmes : « sur mesure » et « créer mon programme » en tête', r.entrees);
  check('créer son programme : séances, exercices, séries et reps gardés et suivis', r.prog && r.garde && r.card, JSON.stringify([r.prog, r.garde, r.card]));
  check('modifier le programme en cours', r.edit);
  check('6 questions puis le programme expliqué avec les séries par muscle', /Pourquoi ce programme/.test(r.res) && r.vol.length === 8 && r.vol.every(v => v >= 6), JSON.stringify(r.vol));
  check('suivre le programme sur mesure, sans perdre le sien', r.suivi);
  check('carnet : la série suivante reprend la dernière fois', r.suite === '70/6' && /série 2/.test(r.prev), r.suite + ' ' + r.prev);
  check('carnet : résumé du mois, et une séance devient un programme', /Ce mois-ci/.test(r.mois) && /900/.test(r.mois.replace(/\s/g, '')) && r.keep === '2', JSON.stringify([r.mois, r.keep]));
  check('pas d’erreur JavaScript (programmes et carnet)', !errs.length, errs.join(' | '));
  await p.close(); }

 console.log('Muscu : cycles de force et mes programmes avec l’abonnement');
 { const { p, errs } = await fresh('appl_test');
  const r = await p.evaluate(() => { const app = document.getElementById('app'), draw = () => { app.innerHTML = MU.view(); }; MX.ready = () => true; MM.rerender = draw; localStorage.clear();
   const tap = (mu, d) => { const b = document.createElement('button'); b.dataset.mu = mu; Object.assign(b.dataset, d || {}); document.body.append(b); b.click(); b.remove(); };
   const o = {}; localStorage.setItem('tf_essai', JSON.stringify({ d: '2020-01-01T00:00:00Z' })); draw(); tap('new', { t: 'nadc' }); o.cycle = !!document.querySelector('#abm') && !document.querySelector('[data-pf=name]');
   document.querySelector('#abm')?.remove(); tap('pgnew'); o.libre = !document.querySelector('#abm') && !!document.querySelector('[data-pg=name]'); return o; });
  check('cycle de force réservé à Forme+', r.cycle); check('créer son programme reste gratuit', r.libre); check('pas d’erreur JavaScript (abonnement muscu)', !errs.length, errs.join(' | '));
  await p.close(); }

 { const { p, errs } = await fresh();
  const r = await p.evaluate(() => {
   const app = document.getElementById('app'); MX.ready = () => true; MM.rerender = () => { app.innerHTML = MU.view(); }; localStorage.clear(); MM.S.mxml = {}; MM.S.mxr = {};
   const o = {}, go = () => { const b = document.createElement('button'); b.dataset.mu = 'libnow'; document.body.append(b); b.click(); b.remove(); };
   o.avant = MU.enCours(); go(); o.choix = !!document.querySelector('[data-lq]'); document.querySelector('#mulpl [data-mu=ladd]').click();
   const L = localStorage.getItem('tf_libre.a'); o.apres = MU.enCours(); go(); o.garde = localStorage.getItem('tf_libre.a') === L && !document.querySelector('#mum.on'); return o; });
  check('bouton + : démarre une séance libre sur le choix de l’exercice', r.avant === '' && r.choix, JSON.stringify(r));
  check('bouton + : reprend la séance en cours sans la perdre', r.apres === 'libre' && r.garde, JSON.stringify(r));
  check('pas d’erreur JavaScript (raccourci séance)', !errs.length, errs.join(' | '));
  await p.close(); }

 await b.close();
 console.log(`\n${ok} réussis, ${ko} en échec`); process.exit(ko ? 1 : 0);
})();
