/* « Coachs près de chez toi » de bout en bout, avec un faux serveur : Julie (coach) crée sa fiche, Lucas donne sa ville,
   la voit une fois vérifiée, lui écrit, elle répond. Lancer : node tests/annuaire.js */
const path = require('path'), fs = require('fs'), http = require('http'), { execSync } = require('child_process');
let pw; try { pw = require('playwright'); } catch (e) { pw = require(execSync('npm root -g').toString().trim() + '/playwright'); }
const ROOT = path.resolve(__dirname, '..');
const chrome = ['/usr/bin/google-chrome', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find(p => fs.existsSync(p));
let ok = 0, ko = 0;
const check = (nom, vrai, info = '') => { if (vrai) { ok++; console.log('  ok  ' + nom); } else { ko++; console.log('  ÉCHEC  ' + nom + (info ? ' : ' + info : '')); } };
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer((q, r) => {
 const f = path.join(ROOT, decodeURIComponent(new URL(q.url, 'http://x').pathname));
 if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
 r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});

const prof = (name, extra = {}) => ({ data: { mxp: { a: { name, sex: 'h', age: 30, height: 180, weight: 80, ok: { v: 1, at: '2026-12-01' }, part: 'auto', targets: { kcal: 2500, p: 150, c: 280, f: 80 }, ...extra } } }, rev: 1 });
const DOCS = { julie: prof('Julie'), lucas: prof('Lucas') };
const DB = { progs: [], liens: [], events: [] }; let seq = 0;
const now = () => new Date(Date.now()).toISOString();
const id = () => 'id' + (++seq);
const setPath = (o, p, v) => { const k = p.split('.'); let x = o; k.slice(0, -1).forEach(s => x = x[s] = x[s] && typeof x[s] === 'object' ? x[s] : {}); x[k.at(-1)] = v; };
const delPath = (o, p) => { const k = p.split('.'); let x = o; for (const s of k.slice(0, -1)) { x = x?.[s]; if (!x) return; } delete x[k.at(-1)]; };
const clean = c => String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
const FICHES = {}, DEM = [];
function annuaire(f, b, u) {
 const err = m => { const e = new Error(m); e.sql = 1; throw e; };
 if (f === 'moi') return { fiche: FICHES[u] || null, demandes: DEM.filter(d => d.coach === u) };
 if (f === 'enregistrer') { FICHES[u] = { ...b.p, statut: 'attente' }; return 'attente'; }
 if (f === 'liste') return Object.entries(FICHES).filter(([k, c]) => k !== u && c.statut === 'verifie' && c.actif).map(([k, c]) => ({ ...c, carte: undefined, id: k, km: 4, proche: true }));
 if (f === 'demander') { const d = { id: 'd' + (DEM.length + 1), coach: b.p_coach, eleve: u, ...b.p, reponse: '' }; DEM.push(d); return d.id; }
 if (f === 'mes_demandes') return DEM.filter(d => d.eleve === u).map(d => ({ ...d, nom: FICHES[d.coach].nom }));
 if (f === 'repondre') { DEM.find(d => d.id === b.p_id && d.coach === u).reponse = b.p_texte; return null; }
 err('fonction inconnue ' + f);
}
let installe = true;
async function fakeSupa(route) {
 const req = route.request(), u = new URL(req.url()), f = u.pathname.split('/').pop(), b = req.postDataJSON?.() || {}, who = (req.headers().authorization || '').replace('Bearer ', '');
 const json = (v, s = 200) => route.fulfill({ status: s, contentType: 'application/json', body: JSON.stringify(v) });
 if (u.pathname.includes('/auth/v1/')) return json({ access_token: who, refresh_token: 'y', expires_in: 3600, user: { email: who + '@exemple.fr' }, external: {} });
 const D = DOCS[who] || DOCS.julie;
 if (f === 'tf_my_foyers') return json([{ foyer_id: 'f-' + who, nom: who }]);
 if (f === 'tf_get') return json({ data: D.data, rev: D.rev });
 if (f === 'tf_patch') { (b.p_ops || []).forEach(o => o.d ? delPath(D.data, o.p) : setPath(D.data, o.p, o.v)); D.rev++; return json(D.rev); }
 if (f.startsWith('tf_annuaire_')) { if (!installe) return json({ code: 'PGRST202', message: 'Could not find the function public.' + f + ' in the schema cache' }, 404); try { return json(annuaire(f.slice(12), b, who)); } catch (e) { return json({ message: e.message }, 400); } }
 if (f.startsWith('tf_coach_')) return json(f.endsWith('tableau') ? { progs: [], liens: [], events: [] } : []);
 return json(null);
}

(async () => {
 await new Promise(r => srv.listen(0, '127.0.0.1', r));
 const URL0 = `http://localhost:${srv.address().port}/index.html`;
 const br = await pw.chromium.launch({ ...(chrome ? { executablePath: chrome } : {}) });
 const errs = [];
 async function phone(who) {
  const ctx = await br.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, serviceWorkers: 'block', locale: 'fr-FR' });
  await ctx.route(/supabase\.co/, fakeSupa); await ctx.route(/openfoodfacts|jsdelivr/, r => r.abort());
  await ctx.addInitScript(w => { if (localStorage.getItem('tf_sess')) return; localStorage.setItem('tf_sess', JSON.stringify({ at: w, rt: 'y', exp: Date.now() + 864e5, email: w + '@exemple.fr' })); localStorage.setItem('tf_coach_tuto', '1'); localStorage.setItem('mx:me', 'a'); localStorage.setItem('tf_tuto.a', '1'); }, who);
  const p = await ctx.newPage(); p.setDefaultTimeout(6000); p.on('pageerror', e => errs.push(who + ': ' + e.message)); p.on('dialog', d => d.accept('motif'));
  await p.goto(URL0); await p.waitForSelector('nav [data-lm=tab]', { timeout: 15000 }); await p.waitForTimeout(1200);
  return p;
 }
 const co = async p => (await p.textContent('#co').catch(() => '')).replace(/\s+/g, ' ');
 const shot = async (p, n) => { if (process.env.SHOTS) await p.screenshot({ path: path.join(process.env.SHOTS, n + '.png') }); };
 const click = async (p, s) => { await p.click(s); await p.waitForTimeout(300); };
 const J = await phone('julie'), L = await phone('lucas');

 console.log('1. La coach crée sa fiche');
 await J.evaluate(() => AN.coach()); await J.waitForSelector('[data-anf=nom]');
 await J.fill('[data-anf=nom]', 'Julie M.'); await click(J, '[data-an=enreg]');
 check('sans ville, rien n’est envoyé', !FICHES.julie);
 await J.fill('[data-anv=coach]', 'nante'); await J.waitForSelector('[data-ans=coach] button');
 await click(J, '[data-ans=coach] button'); check('la ville proposée est Nantes', await J.inputValue('[data-anv=coach]') === 'Nantes');
 await click(J, '[data-an=spec][data-v=poids]'); await J.fill('[data-anf=carte]', '044 24 ED 0001'); await J.fill('[data-anf=tarif]', 'dès 40 € la séance'); await J.fill('[data-anf=bio]', 'Reprise en douceur.'); await shot(J, 'coach-fiche');
 await click(J, '[data-an=enreg]');
 check('fiche envoyée avec la ville et ses coordonnées', FICHES.julie?.ville === 'Nantes' && Math.abs(FICHES.julie.lat - 47.23) < 0.1 && FICHES.julie.spec[0] === 'poids');
 check('statut « en cours de vérification »', /En cours de vérification/.test(await co(J))); await shot(J, 'coach-attente');

 console.log('2. Lucas cherche un coach');
 await L.evaluate(() => AN.open()); await L.waitForSelector('[data-anv=liste]');
 await L.fill('[data-anv=liste]', '44400'); await L.waitForSelector('[data-ans=liste] button'); await click(L, '[data-ans=liste] button'); await L.waitForTimeout(500);
 check('code postal reconnu, ville affichée', /Autour de Rezé/.test(await co(L)), await co(L));
 check('une fiche non vérifiée n’apparaît pas', /Pas encore de coach ici/.test(await co(L))); await shot(L, 'liste-vide');
 check('la ville est gardée dans le profil', DOCS.lucas.data.mxp.a.ville?.nom === 'Rezé');
 FICHES.julie.statut = 'verifie';
 await click(L, '[data-co=back]'); await L.evaluate(() => AN.open()); await L.waitForTimeout(600);
 check('vérifiée, Julie apparaît', /Julie M\./.test(await co(L)) && !/044 24/.test(await co(L))); await shot(L, 'liste');
 await click(L, '[data-an=filtre][data-v=muscle]'); check('le filtre « Muscle » l’écarte', !/Julie M\./.test(await co(L)));
 await click(L, '[data-an=filtre][data-v=""]'); await click(L, '[data-an=fiche]'); await shot(L, 'fiche');
 await J.waitForTimeout(100); await L.fill('#anmsg', 'Bonjour, je voudrais reprendre le sport.'); await click(L, '[data-an=envoyer]');
 check('sans « 18 ans ou plus », pas d’envoi', DEM.length === 0);
 await L.check('#anmaj'); await click(L, '[data-an=envoyer]'); await L.waitForTimeout(600);
 check('demande envoyée : prénom et ville, ni objectif ni téléphone', DEM[0]?.prenom === 'Lucas' && DEM[0].ville === 'Rezé' && DEM[0].objectif === '' && DEM[0].tel === '', JSON.stringify(DEM[0]));

 console.log('3. La coach répond');
 await click(J, '[data-co=back]'); await J.evaluate(() => AN.coach()); await J.waitForSelector('.an-dem');
 await J.fill('.an-dem textarea', 'Avec plaisir, mardi 18 h ?'); await shot(J, 'coach-demandes'); await click(J, '[data-an=repondre]');
 check('réponse enregistrée', DEM[0].reponse === 'Avec plaisir, mardi 18 h ?');
 await click(L, '[data-co=back]'); await L.evaluate(() => AN.open()); await L.waitForTimeout(600);
 check('Lucas lit la réponse', /mardi 18 h/.test(await co(L))); await shot(L, 'liste-reponse');

 console.log('4. Entrées dans l’app');
 await click(L, '[data-co=back]');
 await click(L, 'nav [data-lm=tab][data-t=muscu]'); await L.click('[data-mu=mv][data-v=seance]').catch(() => {}); await L.waitForTimeout(300);
 check('« Trouver un coach » dans Muscu', !!await L.$('#app [data-an=open]'));
 const Q = await phone('lucas');
 check('mineur : aucune entrée', await Q.evaluate(() => { MM.S.mxp.a.age = 15; return !AN.dispo() && AN.bouton() === ''; }));
 installe = false; const S = await phone('julie'); await S.evaluate(() => { localStorage.setItem('tf_ville', JSON.stringify({ nom: 'Nantes', lat: 47.2, lon: -1.5 })); AN.open(); }); await S.waitForTimeout(600);
 check('serveur pas encore installé : message clair', /arrivent bientôt/.test(await co(S)), await co(S));
 check('aucune erreur dans la page', !errs.length, errs.join(' | '));
 await br.close(); srv.close();
 console.log(`\n${ok} vérifications passées, ${ko} échec${ko > 1 ? 's' : ''}`); process.exit(ko ? 1 : 0);
})().catch(e => { console.log('ÉCHEC  ' + e.message); process.exit(1); });
