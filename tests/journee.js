/* « Ta journée » (ux.js journee + macros.js jourStat/semaines) dans la vraie app avec un faux serveur :
   3 cases qui se cochent seules, boutons d’ction, semaines tenues.
   Lancer : node tests/journee.js   (Playwright + Chrome, comme tests/semaine.js) */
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
  const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.clock.setSystemTime(new Date(T0)); await p.goto(URL0); await p.waitForSelector('nav [data-lm=tab]', { timeout: 15000 }); await p.waitForTimeout(1200);
  const txt = async () => ((await p.textContent('.tf-jr').catch(() => '')) || '').replace(/\s+/g, ' ');
  return { p, ctx, errs, txt };
 };
 const prog = d => { d.mxr = { a: { id: 'r1', i: 0, dur: 'full', days: [{ n: 'Poussée', ex: [{ ex: 'Développé couché', s: 4, lo: 6, hi: 8, r: 120, u: 'kg' }] }] } }; };

 console.log('Matin, rien de noté');
 { const { p, ctx, errs, txt } = await open('2026-12-15T08:10:00', prog); const t = await txt();
  check('la carte est en haut d’Aujourd’hui', !!t && (await p.$('.tf-jr')) !== null);
  check('0 case sur 3 au réveil', /0\/3/.test(t), t.slice(0, 80));
  check('2 semaines passées tenues (lundi-dimanche, 4 jours réussis)', /2 semaines tenues/.test(t), t);
  check('lundi réussi compté dans la semaine en cours', /Encore 3 jours réussis/.test(t), t);
  check('la séance du programme est proposée', /Séance : Poussée/.test(t) && !!(await p.$('.tf-jr [data-ux=jseance]')));
  check('« À faire maintenant » remplacé (pas de doublon)', !(await p.$('.ux-next')) && !(await p.$('#app .tf-today')));
  await p.click('.tf-jr [data-ux=jwater]'); await p.waitForTimeout(300); await p.click('.tf-jr [data-ux=jwater]'); await p.click('.tf-jr [data-ux=jwater]'); await p.click('.tf-jr [data-ux=jwater]'); await p.waitForTimeout(400);
  check('+ 0,5 L × 4 : la case eau se coche', /1\/3/.test(await txt()) && /Eau : objectif atteint/.test(await txt()), await txt());
  await p.click('.tf-jr [data-ux=jadd]'); await p.waitForTimeout(400);
  check('« Noter » ouvre l’ajout d’un aliment', !!(await p.$('#mxm.on')));
  check('aucune erreur JavaScript', !errs.length, errs.join(' | ')); await ctx.close(); }

 console.log('Soir, séance faite, protéines pas atteintes');
 { const { p, ctx, errs, txt } = await open('2026-12-15T19:30:00', d => { prog(d); d.mxj.a['2026-12-15'] = { e: [E('t1', 'b', 450, 30), E('t2', 'l', 800, 55)], w: 1, u: 1 }; d.mxml = { a: { s1: { d: '2026-12-15', t: '12:10', ex: 'Développé couché', day: 'Poussée', rs: [8], ks: [80], kg: 80, reps: 8, sets: 1, dur: 3120 } } }; });
  const t = await txt();
  check('séance notée : case Bouger cochée, sans bouton', /Séance faite/.test(t) && !(await p.$('.tf-jr [data-ux=jseance]')), t);
  check('protéines : 85 / 160 g affichés', /85 \/ 160 g de protéines/.test(t));
  check('1 case sur 3', /1\/3/.test(t));
  check('aucune erreur JavaScript', !errs.length, errs.join(' | ')); await ctx.close(); }

 console.log('Journée complète');
 { const { p, ctx, errs, txt } = await open('2026-12-15T21:00:00', d => { d.mxj.a['2026-12-15'] = { e: [E('t1', 'b', 450, 30), E('t2', 'l', 800, 55), E('t3', 'd', 1250, 70)], w: 2.5, u: 1 }; d.mxml = { a: { s1: { d: '2026-12-15', t: '12:10', ex: 'Squat', day: 'Jambes', rs: [8], ks: [80], kg: 80, reps: 8, sets: 1 } } }; });
  const t = await txt();
  check('3/3 et « Journée réussie »', /3\/3/.test(t) && /Journée réussie/.test(t), t.slice(0, 120));
  check('2 jours réussis cette semaine (lundi + mardi)', (await p.$$('.tf-jw span.y')).length === 2);
  check('aucune erreur JavaScript', !errs.length, errs.join(' | ')); await ctx.close(); }

 console.log('Semaine ratée la semaine dernière : la série repart de zéro sans punition');
 { const { ctx, errs, txt } = await open('2026-12-15T09:00:00', d => { for (let i = -7; i <= -1; i++) delete d.mxj.a[add('2026-12-15', i)]; d.mxj.a['2026-12-14'] = good('2026-12-14'); });
  const t = await txt();
  check('pas de semaine tenue : la pastille montre la semaine en cours', /1 \/ 4 jours cette semaine/.test(t), t);
  check('aucune erreur JavaScript', !errs.length, errs.join(' | ')); await ctx.close(); }

 console.log('Selon le but : perdre, prendre');
 { const { ctx, errs, txt } = await open('2026-12-15T20:00:00', d => { d.mxp.a.goal = 'cut'; d.mxj.a['2026-12-15'] = { e: [E('t1', 'b', 900, 50), E('t2', 'l', 1200, 60), E('t3', 'd', 800, 50)], w: 2, u: 1 }; });
  const t = await txt();
  check('perdre, 300 kcal au-dessus : case non cochée, ton rassurant', /Rester sous ton objectif/.test(t) && /au-dessus aujourd’hui/.test(t) && /Pas grave/.test(t), t.slice(0, 200));
  check('aucune erreur JavaScript', !errs.length, errs.join(' | ')); await ctx.close(); }
 { const { ctx, errs, txt } = await open('2026-12-15T19:00:00', d => { d.mxp.a.goal = 'bulk'; d.mxj.a['2026-12-15'] = { e: [E('t1', 'b', 500, 40), E('t2', 'l', 900, 70)], w: 2, u: 1 }; });
  const t = await txt();
  check('prendre, 1 200 kcal manquantes le soir : « Manger assez » et idée de collation', /Manger assez/.test(t) && /Il te manque 1\u202f?.?200 kcal|Il te manque 1.200 kcal/.test(t), t.slice(0, 220));
  check('aucune erreur JavaScript', !errs.length, errs.join(' | ')); await ctx.close(); }

 console.log('Bilan du lundi : Ta semaine en 30 secondes');
 { const { p, ctx, errs } = await open('2026-12-21T08:30:00', d => { ['2026-12-15', '2026-12-16', '2026-12-18'].forEach(x => d.mxj.a[x] = good(x));
   d.mxml = { a: { s0: { d: '2026-12-08', t: '12:00', ex: 'Développé couché', kg: 80, reps: 8, sid: 'z0' }, s1: { d: '2026-12-15', t: '12:10', ex: 'Développé couché', kg: 82.5, reps: 6, sid: 'z1', dur: 3000 }, s3: { d: '2026-12-18', t: '18:00', ex: 'Squat', kg: 100, reps: 6, sid: 'z2', dur: 2700 } } }; });
  check('la carte du bilan est en haut le lundi', !!(await p.$('.tf-blc')));
  await p.click('[data-bl=open]'); await p.waitForTimeout(500);
  const s = async i => (await p.textContent(`#blk .bl-s:nth-child(${i})`)).replace(/\s+/g, ' ');
  check('écran 1 : jours réussis et semaine tenue', /4 jours réussis/.test(await s(1)) && /Semaine tenue/.test(await s(1)), await s(1));
  check('écran 2 : moyenne des calories et jours de protéines', /kcal \/ jour/.test(await s(2)) && /Protéines atteintes \d jours? sur 7/.test(await s(2)));
  check('écran 3 : 2 séances et record au développé couché (+2,5)', /2 séances/.test(await s(3)) && /Développé couché.*82,5 kg.*\+2,5/.test(await s(3)), await s(3));
  for (let i = 0; i < 3; i++) { await p.click('[data-bl=next]'); await p.waitForTimeout(500); }
  check('dernier écran : bouton « Préparer ma semaine »', !!(await p.$('#blk [data-bl=prep]')));
  await p.click('[data-bl=close]'); await p.waitForTimeout(300);
  check('vu : la carte disparaît', !(await p.$('.tf-blc')));
  check('aucune erreur JavaScript', !errs.length, errs.join(' | ')); await ctx.close(); }
 { const { p, ctx } = await open('2026-12-16T18:00:00');
  check('un mercredi : pas de bilan', !(await p.$('.tf-blc'))); await ctx.close(); }

 console.log('Rappels intelligents (app iPhone)');
 { const { p, ctx, errs } = await open('2026-12-15T19:00:00', d => { d.mxj.a['2026-12-15'] = { e: [E('t1', 'b', 450, 30), E('t2', 'l', 800, 55)], w: 1, u: 1 }; d.mxml = { a: { s1: { d: '2026-12-15', t: '12:10', ex: 'Squat', kg: 80, reps: 8, sid: 'q' } } }; });
  const r = await p.evaluate(() => { const pr = { ...RG.get(), rap: { repas: '20:30', seance: '18:30', courses: '10:00', cuisine: '10:00' } }; return RG.remList(pr, new Date()).map(x => ({ ...x, d: new Date(x.at).toDateString(), h: new Date(x.at).getHours() })); });
  const t = r.filter(x => x.d === new Date('2026-12-15T12:00').toDateString());
  check('ce soir : un seul rappel, celui des repas, avec les protéines qui manquent', t.length === 1 && /Il te manque \d+ g de protéines/.test(t[0].body), JSON.stringify(t));
  check('séance déjà faite : pas de rappel de séance aujourd’hui', !t.some(x => /séance|bouger/i.test(x.body)));
  check('les 6 jours suivants : rappels du soir et de séance (+ ce soir)', r.filter(x => x.h === 20).length === 7 && r.filter(x => x.h === 18).length === 6, r.length + '');
  check('dimanche soir : le rappel annonce le bilan de la semaine', r.some(x => /Ta semaine en 30 secondes/.test(x.body)));
  check('une notification par jour et par type au plus (ids uniques)', new Set(r.map(x => x.id)).size === r.length);
  check('aucune erreur JavaScript', !errs.length, errs.join(' | ')); await ctx.close(); }
 { const { p, ctx } = await open('2026-12-15T19:00:00', d => { d.mxj.a['2026-12-15'] = { e: [E('t1', 'b', 450, 30), E('t2', 'l', 800, 60), E('t3', 'd', 1300, 80)], w: 2, u: 1 }; });
  const r = await p.evaluate(() => RG.remList({ ...RG.get(), rap: { repas: '20:30' } }, new Date()));
  check('journée déjà bien remplie : pas de rappel ce soir', !r.some(x => new Date(x.at).getDate() === 15), JSON.stringify(r[0])); await ctx.close(); }

 await b.close(); srv.close();
 console.log(`\n${ok} réussis, ${ko} en échec`); process.exit(ko ? 1 : 0);
})();
