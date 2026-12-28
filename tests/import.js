/* Lecture des fichiers d'un coach (coachlecture.js) sur les faux fichiers de tests/import/fichiers,
   puis le parcours « Importer » dans la vraie app avec un faux serveur.
   Lancer : node tests/import.js   (fichiers refaits avec python3 tests/import/faire_fichiers.py) */
const path = require('path'), fs = require('fs'), http = require('http'), { execSync } = require('child_process');
let pw; try { pw = require('playwright'); } catch (e) { pw = require(execSync('npm root -g').toString().trim() + '/playwright'); }
const ROOT = path.resolve(__dirname, '..'), DIR = path.join(__dirname, 'import/fichiers');
const chrome = ['/usr/bin/google-chrome', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find(p => fs.existsSync(p));
let ok = 0, ko = 0;
const check = (nom, vrai, info = '') => { if (vrai) { ok++; } else { ko++; console.log('  ÉCHEC  ' + nom + (info ? ' : ' + info : '')); } };
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer((q, r) => {
 const f = path.join(ROOT, decodeURIComponent(new URL(q.url, 'http://x').pathname));
 if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
 r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});
const ATT = JSON.parse(fs.readFileSync(path.join(__dirname, 'import/attendu.json'), 'utf8'));
const egal = (a, b) => String(a ?? '').normalize('NFC').replace(/[’']/g, "'") === String(b ?? '').normalize('NFC').replace(/[’']/g, "'");

(async () => {
 await new Promise(r => srv.listen(0, '127.0.0.1', r));
 const base = `http://localhost:${srv.address().port}`;
 const br = await pw.chromium.launch({ ...(chrome ? { executablePath: chrome } : {}) });
 const p = await (await br.newContext()).newPage();
 await p.route('**/vide', r => r.fulfill({ contentType: 'text/html', body: '<!doctype html><meta charset=utf-8><script src=coachlecture.js></script>' }));
 await p.goto(base + '/vide'); await p.waitForFunction(() => window.CIL);
 for (const [nom, att] of Object.entries(ATT)) {
  const octets = fs.readFileSync(path.join(DIR, nom)).toString('base64');
  const r = await p.evaluate(async ({ nom, octets }) => {
   const f = new File([Uint8Array.from(atob(octets), c => c.charCodeAt(0))], nom);
   try {
    const x = await CIL.lire(f); if (x.ia) return { ia: x.ia };
    const genre = CIL.deviner(x.feuilles);
    if (genre === 'programme') return { genre, ...CIL.programmes(x.feuilles) };
    const R = x.feuilles.map(f => CIL.eleves(f));
    return { genre, eleves: R.flatMap(r => r.eleves), nonLu: R.flatMap(r => r.nonLu), sante: R.flatMap(r => r.sante) };
   } catch (e) { return { erreur: e.message }; }
  }, { nom, octets });
  if (att.erreur) { check(nom + ' : message clair', r.erreur?.includes(att.erreur), JSON.stringify(r).slice(0, 200)); continue; }
  if (r.erreur) { check(nom, false, r.erreur); continue; }
  check(nom + ' : reconnu comme ' + att.genre, r.genre === att.genre, r.genre);
  if (att.genre === 'eleves') {
   const E = r.eleves || [];
   check(nom + ' : ' + att.eleves.length + ' élèves', E.length === att.eleves.length, E.length + ' ' + JSON.stringify(E.map(e => e.nom)) + ' non lu ' + JSON.stringify(r.nonLu));
   att.eleves.forEach((a, i) => ['nom', 'email', 'tel', 'objectif'].forEach(k => check(`${nom} : ${k} de ${a.nom}`, egal(E[i]?.[k], a[k]), JSON.stringify(E[i]?.[k]) + ' au lieu de ' + JSON.stringify(a[k]))));
   check(nom + ' : aucune donnée de santé', !/genou|lombaire|asthme|"68"|"82"/i.test(JSON.stringify(E)), JSON.stringify(E));
  } else {
   const J = r.programmes?.flatMap(x => x.jours) || [];
   check(nom + ' : ' + att.jours.length + ' séances', J.length === att.jours.length, JSON.stringify(J.map(j => [j.nom, j.ex.length])) + ' non lu ' + JSON.stringify(r.nonLu));
   att.jours.forEach((j, i) => {
    check(`${nom} : nom de la séance ${j.nom}`, egal(J[i]?.nom.toLowerCase(), j.nom.toLowerCase()), J[i]?.nom);
    check(`${nom} : ${j.nom}, ${j.ex.length} exercices`, J[i]?.ex.length === j.ex.length, JSON.stringify(J[i]?.ex.map(x => x.ex)));
    j.ex.forEach((x, k) => ['ex', 's', 'r', 'rest'].forEach(c => check(`${nom} : ${x.ex}, ${c}`, egal(J[i]?.ex[k]?.[c], x[c]), JSON.stringify(J[i]?.ex[k]?.[c]) + ' au lieu de ' + JSON.stringify(x[c]))));
   });
  }
 }

 /* ---- Le parcours dans la vraie app : faux serveur minimal (fiches et programmes du coach) ---- */
 const DB = { fiches: [{ id: 'f0', nom: 'Mehdi Benali', email: '', tel: '' }], progs: [] }, appels = [], errs = []; let seq = 0;
 const data = { mxp: { a: { name: 'Julie', sex: 'f', age: 30, height: 170, weight: 62, ok: { v: 1, at: '2026-12-01' }, part: 'auto', targets: { kcal: 2000, p: 110, c: 220, f: 70 } } } };
 const ctx = await br.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, serviceWorkers: 'block', locale: 'fr-FR' });
 await ctx.route(/supabase\.co/, route => {
  const u = new URL(route.request().url()), f = u.pathname.split('/').pop(), b = route.request().postDataJSON?.() || {};
  appels.push(u.pathname);
  const json = v => route.fulfill({ contentType: 'application/json', body: JSON.stringify(v) });
  if (u.pathname.includes('/auth/v1/')) return json({ access_token: 'julie', refresh_token: 'y', expires_in: 3600, user: { email: 'julie@exemple.fr' }, external: {} });
  if (f === 'tf_my_foyers') return json([{ foyer_id: 'f-julie', nom: 'julie' }]);
  if (f === 'tf_get') return json({ data, rev: 1 });
  if (f === 'tf_patch') return json(2);
  if (f === 'tf_coach_tableau') return json({ progs: DB.progs, liens: [], events: [] });
  if (f === 'tf_coach_fiche_liste') return json(DB.fiches);
  if (f === 'tf_coach_fiche_save') { const id = 'f' + (++seq); DB.fiches.push({ id, ...b.p_data }); return json(id); }
  if (f === 'tf_coach_prog_save') { const id = 'p' + (++seq); DB.progs.push({ id, data: b.p_data }); return json(id); }
  if (f.startsWith('tf_coach_')) return json(f.endsWith('offre') ? { applique: false, max: null, eleves: 0 } : []);
  return json(null);
 });
 await ctx.route(/openfoodfacts|jsdelivr/, r => r.abort());
 await ctx.addInitScript(() => { if (localStorage.getItem('tf_sess')) return; localStorage.setItem('tf_sess', JSON.stringify({ at: 'julie', rt: 'y', exp: Date.now() + 864e5, email: 'julie@exemple.fr' })); for (const [k, v] of [['tf_coach_tuto', '1'], ['tf_foyer', 'f-julie'], ['mx:me', 'a'], ['tf_coach_offre', '1'], ['tf_tuto.a', '1'], ['lm_tab', 'jour']]) localStorage.setItem(k, v); });
 const a = await ctx.newPage(); a.setDefaultTimeout(8000); a.on('pageerror', e => errs.push(e.message)); a.on('dialog', d => d.accept());
 await a.goto(base + '/index.html'); await a.waitForSelector('nav [data-lm=tab]', { timeout: 15000 }); await a.waitForTimeout(1200);
 const texte = async () => (await a.textContent('#co')).replace(/\s+/g, ' ');
 const shot = async n => { if (process.env.SHOTS) await a.screenshot({ path: path.join(process.env.SHOTS, n + '.png') }); };
 const fichier = async n => { await a.setInputFiles('#co input[data-cif=f]', path.join(DIR, n)); await a.waitForTimeout(700); };
 const retourImport = async () => { await a.evaluate(() => window.CI.open()); await a.waitForSelector('#co input[data-cif=f]', { state: 'attached' }); };

 await a.evaluate(() => window.CO.open()); await a.waitForSelector('#co [data-co=newprog]');
 check('app : « Importer » sur l’accueil coach', !!await a.$('#co [data-ci=open]')); await shot('imp-accueil');
 await a.click('#co [data-ci=open]'); await a.waitForSelector('#co input[data-cif=f]', { state: 'attached' });
 check('app : photos et PDF annoncés pour la mise en ligne', /Photos et PDF.*mise en ligne de l’app/.test(await texte()));
 check('app : pas de bouton photo ni de PDF proposés', !await a.$('#co input[capture]') && !(await a.getAttribute('#co input[data-cif=f]', 'accept')).match(/pdf|image/)); await shot('imp-choix');
 await fichier('eleves-excel.xlsx');
 check('app : relecture avec les 5 élèves', /5 élèves trouvés/.test(await texte()), (await texte()).slice(0, 300));
 check('app : doublon repéré et décoché', /même nom déjà présent/.test(await texte()) && /Enregistrer 4 élèves/.test(await texte()));
 check('app : santé signalée et non affichée', /Santé : non enregistré/.test(await texte()) && !/lombaires|asthme/.test(await texte())); await shot('imp-relecture');
 await a.click('#co #cisave'); await a.waitForTimeout(300);
 check('app : rien sans « Ces personnes sont mes élèves »', DB.fiches.length === 1);
 await a.check('#co [data-cif=accord]'); await a.click('#co #cisave'); await a.waitForTimeout(800);
 check('app : 4 fiches créées, sans note ni santé', DB.fiches.length === 5 && DB.fiches.slice(1).every(x => x.notes === '' && !/genou|asthme|lombaire/.test(JSON.stringify(x))), JSON.stringify(DB.fiches));
 check('app : écran « C’est fait »', /C’est fait/.test(await texte()) && /Aucun message n’a été envoyé/.test(await texte())); await shot('imp-fait');
 await retourImport(); await fichier('programme-excel.xlsx');
 check('app : programme relu avec 3 séances', /3 séances · 10 exercices/.test(await texte()), (await texte()).slice(0, 300)); await shot('imp-programme');
 await a.click('#co #cisave'); await a.waitForTimeout(800);
 const P = DB.progs[0]?.data;
 check('app : programme enregistré (3 séances, repos justes)', P?.jours.length === 3 && P.jours[0].ex[2].rest === 120 && P.jours[2].ex[0].pct === '80', JSON.stringify(P)?.slice(0, 400));
 await retourImport(); await a.setInputFiles('#co input[data-cif=f]', { name: 'liste.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4 essai') }); await a.waitForTimeout(600);
 check('app : un PDF renvoie vers la mise en ligne', /mise en ligne de l’app/.test(await texte()));
 await fichier('erreur-ancien.xls');
 check('app : ancien .xls, message clair', /Ancien format/.test(await texte()));
 await a.fill('#co [data-cif=coller]', 'bonjour'); await a.click('#co [data-ci=coller]'); await a.waitForTimeout(500); await shot('imp-rien');
 check('app : aucun appel à l’IA', !appels.some(x => x.includes('import-coach')));
 check('app : aucune erreur de page', !errs.length, errs.join(' | '));
 // santé dans une ligne libre ou dans une colonne « Objectif » : écartée
 await p.goto(base + '/vide'); await p.waitForFunction(() => window.CIL);
 const S = await p.evaluate(() => [CIL.eleves({ lignes: [['Léa Martin, mal au dos, genou opéré'], ['Tom Petit, diabétique, asthme']] }).eleves.map(e => e.objectif).join(''),
  CIL.eleves({ lignes: [['Nom', 'Objectif'], ['Léa Martin', 'reprise après blessure au genou, force'], ['Tom Petit', 'muscler le dos']] }).eleves.map(e => e.objectif),
  CIL.ligneExo('Rowing barre 5 séries de 5 à 80kg'), CIL.ligneExo('Squat : 4 x 10 (pause 2 s en bas)')]);
 check('santé écartée des lignes libres', S[0] === '', S[0]);
 check('santé écartée des colonnes Objectif', S[1].join('|') === 'force|muscler le dos', S[1].join('|'));
 check('« 5 à 80kg » : 5 répétitions, 80 kg', S[2].r === '5' && /80 kg/.test(S[2].note), JSON.stringify(S[2]));
 check('« pause 2 s en bas » n’est pas un repos', !S[3].rest, JSON.stringify(S[3]));
 console.log(`${ok} réussis, ${ko} échoués`);
 await br.close(); srv.close(); process.exit(ko ? 1 : 0);
})();
