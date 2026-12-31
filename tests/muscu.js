/* Refonte muscu : programmes par objectif, blocs de 5 semaines, échauffement, difficulté, blocage, supersets, séries par muscle.
   Lancer : node tests/muscu.js */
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
 if (f === 'toqui') { if (b.etat) return json(TQ.etat); TQ.demandes.push(b); const v = TQ.reponse(b); if (v === 'coupe') return route.abort('connectionfailed'); if (v === 'html') return route.fulfill({ status: 502, contentType: 'text/html', body: '<h1>Bad gateway</h1>' }); if (v.lent) await new Promise(r => setTimeout(r, v.lent)); return json(v); }
 if (f === 'recette') return json({ erreur: 'site' }, 400);
 if (f === 'tf_avis_publier') { AVIS = { id: 'v1', nom: b.p_nom, etoiles: b.p_etoiles, diff: b.p_diff, texte: b.p_texte, utiles: 0, moi: true }; return json(null); }
 if (f === 'tf_avis_supprimer') { AVIS = null; return json(null); }
 if (f === 'tf_avis_liste') { const L = AVIS ? [AVIS] : []; return json({ n: L.length, moy: AVIS?.etoiles ?? null, diff: AVIS?.diff ?? null, mine: AVIS, avis: L }); }
 return json(null);
}

const BASE = JSON.parse(JSON.stringify(DOC));
const shot = async (p, n) => { if (!process.env.SHOTS) return; await p.waitForTimeout(300); await p.screenshot({ path: path.join(process.env.SHOTS, n + '.png') }); };
const exo = (nom, x = {}) => ({ nom, series: 3, min: 8, max: 12, secondes: false, repos: 90, ...x });
const TQ = { etat: null, demandes: [], reponse: null };
const OUI = { actif: true, autorise: true, jour: 10, mois: 100, programmes: 3 };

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

 const va = async (p, t = 'muscu') => { await p.evaluate(t => MM.go(t), t); await p.waitForTimeout(700); };
 const tap = async (p, s) => { await p.locator(s).first().click(); await p.waitForTimeout(350); };
 const txt = (p, s) => p.locator(s).first().textContent();
 const R = p => p.evaluate(() => MM.S.mxr.a);
 const log = (d, ex, kg, rs, x = {}) => ({ d, t: '10:00', ex, kg, rs, reps: Math.max(...rs), sets: rs.length, rt: 'r1', ...x });
 const demarrer = async (p, sid = 'corps3') => { await va(p); await tap(p, '.mu-tiles [data-v=progs]'); await tap(p, '[data-mu=ptous]'); await tap(p, `[data-mu=spick][data-v=${sid}]`); await tap(p, '[data-mu=sstart]'); await p.waitForTimeout(500); };

 console.log('Programmes par objectif');
 { const { p, ctx, errs } = await open('2026-12-30T10:00:00'); p.on('dialog', d => d.accept());
  await va(p); await tap(p, '.mu-tiles [data-v=progs]');
  const courts = await p.$$eval('.mu-pages [data-mu=spick], .mu-pages [data-mu=ppick]', l => l.length);
  check('page courte pour un débutant : 6 programmes, rien de recommandé, et « Voir tous »', courts === 6 && !(await p.$('.mu-conseil')) && !!(await p.$('[data-mu=ptous]')) && !(await p.$('.mu-cats')), String(courts)); await shot(p, 'm-court');
  await tap(p, '[data-mu=ptous]');
  const h = await p.$$eval('.mu-cath', l => l.map(x => x.textContent));
  check('cinq objectifs, un conseil en tête', h.join() === 'Prendre du muscle,Devenir plus fort,Perdre du gras,Cardio renfo,Ciblés' && !!(await p.$('.mu-hero')), h.join()); await shot(p, 'm-programmes');
  await tap(p, '[data-mu=pcat][data-v=cardio]');
  check('filtre Cardio renfo : seuls ces programmes', (await p.$$('.mu-cath')).length === 1 && !!(await p.$('[data-mu=ppick][data-v=hybride]')) && !(await p.$('[data-v=corps3]'))); await shot(p, 'm-cardio');
  await tap(p, '[data-mu=pcat][data-v=tout]'); await tap(p, '.mu-hero [data-mu=spick]');
  check('page d’un programme : onglets des séances, exercices, séries par muscle', (await p.$$('.mu-pdt button')).length >= 2 && (await p.$$('.mu-pex')).length >= 4 && (await p.$$('.mu-vol')).length >= 5); await shot(p, 'm-fiche');
  await tap(p, '.mu-pdt button >> nth=1'); check('l’onglet change de séance', (await txt(p, '.mu-pdh b')).includes('B'), await txt(p, '.mu-pdh b'));
  await tap(p, '[data-mu=sback]'); await tap(p, '[data-mu=ppick][data-v=depart]'); await tap(p, '[data-mu=pstart]');
  check('un programme de force se démarre depuis sa page', (await R(p)).pk === 'depart' && !(await p.$('.mu-bloc')), JSON.stringify((await R(p)).name));
  check('aucune erreur JavaScript', !errs.length, errs.join(' | ')); await ctx.close(); }

 console.log('Séance : échauffement, difficulté, semaine du bloc');
 { const { p, ctx, errs } = await open('2026-12-30T10:00:00', d => { d.mxml = { a: { e1: log('2026-12-28', 'Squat', 60, [8, 8, 8]) } }; }); p.on('dialog', d => d.accept());
  await demarrer(p);
  check('semaine 1 sur 5, avec les reps en réserve', /Semaine 1 sur 5/.test(await txt(p, '.mu-bloc')) && /3 reps en réserve/.test(await txt(p, '.mu-bloc')));
  const e = await txt(p, '.mu-ech');
  check('échauffement chiffré sur le premier gros mouvement, une seule fois', (await p.$$('.mu-ech')).length === 1 && /Barre seule/.test(e) && /30 kg × 5/.test(e) && /45 kg × 3/.test(e), e); await shot(p, 'm-seance');
  await tap(p, '[data-mu=go]'); await p.waitForSelector('#mug.on');
  check('en séance guidée, l’échauffement est replié et ne cache pas la saisie', !!(await p.$('#mug .mu-ech:not([open])'))); await shot(p, 'm-guide-ech');
  await tap(p, '#mug .mu-ech summary'); await tap(p, '#mug [data-mu=ech] >> nth=0'); check('une série d’échauffement se coche', !!(await p.$('#mug [data-mu=ech].on')));
  for (let i = 0; i < 3; i++) { await tap(p, '#mug [data-mu=gok]'); await p.evaluate(() => document.querySelector('[data-mu=reststop]')?.click()); await p.waitForTimeout(200); }
  check('après l’exercice : « c’était comment ? »', !!(await p.$('#mug .mu-ef'))); await shot(p, 'm-guide-effort');
  await tap(p, '#mug [data-mu=ef][data-v="1"]'); await tap(p, '#mug [data-mu=gend]'); await tap(p, '#mug [data-mu=gsave]'); await p.waitForTimeout(600);
  const r = await R(p), l = await p.evaluate(() => Object.values(MM.S.mxml.a).filter(x => x.d === '2026-12-30'));
  check('la réponse est gardée et le bloc commence à la première séance validée', l.some(x => x.ex === 'Squat' && x.ef === 1) && r.bloc === '2026-12-30', JSON.stringify([r.bloc, l]));
  await tap(p, '[data-mu=echoff]').catch(() => {});
  check('aucune erreur JavaScript', !errs.length, errs.join(' | ')); await ctx.close(); }

 const prog = (x = {}) => ({ id: 'r1', sid: 'corps3', goal: 'simple', name: 'Corps entier', g: 'h', n: 3, eq: 'salle', i: 0, dur: 'full', days: [{ n: 'Corps entier A', ex: [
  { ex: 'Squat', s: 3, lo: 6, hi: 8, inc: 2.5, r: 120 }, { ex: 'Développé couché', s: 3, lo: 8, hi: 10, inc: 2.5, r: 90 }, { ex: 'Tirage vertical', s: 3, lo: 8, hi: 12, inc: 2.5, r: 90 },
  { ex: 'Élévations latérales', s: 3, lo: 12, hi: 15, inc: 1, r: 60 }, { ex: 'Leg curl', s: 3, lo: 10, hi: 12, inc: 2.5, r: 60 }, { ex: 'Curl biceps haltères', s: 3, lo: 10, hi: 12, inc: 1, r: 60 }, { ex: 'Extension triceps corde', s: 3, lo: 10, hi: 12, inc: 2.5, r: 60 }] }], ...x });
 const avec = (r, logs = []) => d => { d.mxr = { a: r }; d.mxml = { a: Object.fromEntries(logs.map((l, i) => ['l' + i, l])) }; };

 console.log('Semaine légère');
 { const { p, ctx, errs } = await open('2026-12-30T10:00:00', avec(prog({ bloc: '2026-12-02' }), [log('2026-12-28', 'Squat', 100, [8, 8, 8])])); await va(p);
  const t = await txt(p, '.mu-r');
  check('semaine 5 : moitié moins de séries, 10 % plus léger', /Semaine 5 sur 5/.test(t) && (await p.$$('input[data-ri=r][data-k="0"]')).length === 2 && (await p.inputValue('input[data-ri=kg][data-k="0"]')) === '92,5', await p.inputValue('input[data-ri=kg][data-k="0"]')); await shot(p, 'm-legere');
  await tap(p, '[data-mu=blocdec]'); check('on peut la décaler : retour en semaine 4', /Semaine 4 sur 5/.test(await txt(p, '.mu-bloc')) && (await p.$$('input[data-ri=r][data-k="0"]')).length === 3);
  await ctx.close(); }
 { const { p, ctx } = await open('2026-12-30T10:00:00', avec(prog({ bloc: '2026-12-02' }), [log('2026-12-05', 'Squat', 100, [8, 8, 8])])); await va(p);
  check('après deux semaines d’arrêt, le bloc repart en semaine 1', /Semaine 1 sur 5/.test(await txt(p, '.mu-bloc'))); await ctx.close(); }

 console.log('Difficulté et blocage');
 for (const [ef, attendu, nom] of [[1, '105', 'facile : deux crans de plus'], [3, '100', 'très dur : même charge'], [2, '102,5', 'juste bien : un cran']]) {
  const { p, ctx } = await open('2026-12-30T10:00:00', avec(prog(), [log('2026-12-28', 'Squat', 100, [8, 8, 8], { ef })])); await va(p);
  const v = await p.inputValue('input[data-ri=kg][data-k="0"]'); check(nom, v === attendu, v); await ctx.close(); }
 { const { p, ctx, errs } = await open('2026-12-30T10:00:00', avec(prog(), ['2026-12-20', '2026-12-23', '2026-12-27'].map(d => log(d, 'Squat', 100, [6, 6, 6])))); await va(p);
  check('trois séances sans progrès : une aide est proposée', (await p.$$('.mu-stall')).length === 1); await shot(p, 'm-bloque');
  await tap(p, '[data-mu=stbas]');
  check('baisser de 10 % : la charge passe à 90, la carte disparaît', (await p.inputValue('input[data-ri=kg][data-k="0"]')) === '90' && !(await p.$('.mu-stall')) && !errs.length, errs.join()); await ctx.close(); }

 console.log('Séance courte : deux exercices à la suite');
 { const { p, ctx, errs } = await open('2026-12-30T10:00:00', avec(prog({ dur: 30 }))); await va(p);
  const d = await p.evaluate(() => [...document.querySelectorAll('.mu-rx')].map(x => ({ n: x.querySelector('b').textContent.replace('?', '').trim(), ss: !!x.querySelector('.mu-ssl') })));
  const i = d.findIndex(x => x.ss); check('des exercices sont enchaînés par deux, le squat reste seul', i > 0 && d[i + 1]?.ss && !d[0].ss, JSON.stringify(d));
  await tap(p, '[data-mu=go]'); await p.waitForSelector('#mug.on');
  const h = () => txt(p, '#mug h2'), ok = async () => { await tap(p, '#mug [data-mu=gok]'); await p.evaluate(() => document.querySelector('[data-mu=reststop]')?.click()); await p.waitForTimeout(150); };
  for (let k = 0; k < 40 && !(await p.$('#mug .mu-ssl')); k++) await ok();
  const a = await h(); await shot(p, 'm-superset'); await ok(); const b = await h(); await ok(); const c = await h();
  check('on alterne A, B, puis A', a !== b && a === c, [a, b, c].join(' / '));
  await tap(p, '#mug [data-mu=gskip]'); const d1 = await h(); await ok(); check('passer un des deux : l’autre continue seul', d1 === b && (await h()) === b, [d1, await h()].join(' / '));
  check('aucune erreur JavaScript', !errs.length, errs.join(' | ')); await ctx.close(); }

 console.log('Mes progrès');
 { const { p, ctx, errs } = await open('2026-12-30T10:00:00', avec(prog(), [log('2026-12-29', 'Squat', 100, [8, 8, 8])])); await va(p); await tap(p, '.mu-tiles [data-v=suivi]');
  const t = await txt(p, '.mu-volc');
  check('séries de la semaine par muscle, les oubliés signalés', /Cuisses \(avant\)/.test(t) && (await p.$$('.mu-volc .mu-vol.zero')).length >= 4); await shot(p, 'm-muscles');
  await tap(p, '.mu-volc [data-mu=volaj][data-v=pecs]'); check('« Ajouter » ouvre la séance par muscle', await p.evaluate(() => /Pecs/.test(document.getElementById('mus')?.textContent || '')));
  check('aucune erreur JavaScript', !errs.length, errs.join(' | ')); await ctx.close(); }

 console.log('Nouveaux programmes');
 { const { p, ctx, errs } = await open('2026-12-30T10:00:00'); p.on('dialog', d => d.accept());
  await demarrer(p, 'hbc'); const h = (await R(p)).days.map(d => d.n);
  check('Haut / Bas + 2 cardio : 3 séances de muscu et 2 de cardio en alternance', h.length === 5 && /Marche/.test(h[1]) && /Marche/.test(h[3]), h.join());
  await tap(p, '.mu-tiles [data-v=progs]'); await tap(p, '[data-mu=ptous]'); await tap(p, '[data-mu=ppick][data-v=fv]');
  check('Force + volume : quatre jours, lourd puis volume', (await p.$$eval('.mu-pdt button', l => l.map(x => x.textContent))).join() === 'Haut lourd,Bas lourd,Haut volume,Bas volume'); await shot(p, 'm-fv');
  await tap(p, '[data-mu=pstart]'); check('il se démarre', (await R(p)).pk === 'fv' && !errs.length, errs.join()); await ctx.close(); }

 console.log('Recommandé aux habitués seulement');
 for (const niv of ['debutant', 'inter', 'confirme']) {
  const { p, ctx } = await open('2026-12-30T10:00:00', d => { d.mxp.a.sport = { ...d.mxp.a.sport, niv }; }); await va(p); await tap(p, '.mu-tiles [data-v=progs]');
  const t = await p.$eval('.mu-pages [data-mu=ptous], .mu-pages:has([data-v=masse])', e => e.firstElementChild.textContent);
  check(`${niv} : « Recommandé » ${niv === 'debutant' ? 'absent' : 'en tête sur Muscle 5-6 jours'}`, niv === 'debutant' ? !(await p.$('.mu-conseil')) : /^Recommandé.*Muscle 5-6 jours/.test(t.trim()), t); await ctx.close(); }

 console.log('Programme suivant');
 const jours = Array.from({ length: 12 }, (_, i) => log(`2026-12-${String(i * 2 + 6).padStart(2, '0')}`, 'Squat', 60 + i * 2.5, [8, 8, 8]));
 { const { p, ctx, errs } = await open('2026-12-30T10:00:00', avec(prog({ bloc: '2026-10-14' }), jours)); await va(p);
  check('après 2 blocs : le programme d’après est proposé', /Haut \/ Bas, 4 séances/.test(await txt(p, '.mu-suite'))); await shot(p, 'm-suite');
  await tap(p, '[data-mu=suite]'); check('« Voir le programme » ouvre sa page, rien n’est remplacé', (await txt(p, '.mu-back b')) === 'Haut / Bas' && (await R(p)).sid === 'corps3');
  await tap(p, '[data-mu=sback]'); await tap(p, '.mu-back [data-mu=mv]'); await tap(p, '[data-mu=suitenon]');
  check('« Garder celui-ci » retire la proposition', !(await p.$('.mu-suite')) && !errs.length, errs.join()); await ctx.close(); }
 { const { p, ctx } = await open('2026-12-30T10:00:00', avec(prog({ bloc: '2026-12-02' }), jours)); await va(p);
  check('avant 10 semaines : rien n’est proposé', !(await p.$('.mu-suite'))); await ctx.close(); }

 await b.close(); srv.close();
 console.log(`\n${ok} réussis, ${ko} en échec`); process.exit(ko ? 1 : 0);
})();
