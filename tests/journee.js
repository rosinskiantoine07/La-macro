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

 const nowT = async p => ((await p.evaluate(() => document.querySelector('.tf-now')?.textContent)) || '').replace(/\s+/g, ' ');
 console.log('Accueil allégé : Maintenant, plat du jour, mini bilan, repli');
 { const { p, ctx, errs } = await open('2026-12-15T08:10:00', prog); const t = await nowT(p);
  check('seulement des repas à noter : pas de carte « Maintenant »', !t, t);
  check('mini bilan : 1 jour sur 4 (lundi réussi), 7 pastilles', /1 jour sur 4/.test(await p.getAttribute('.tf-sr', 'aria-label')) && (await p.$$('.tf-cald button')).length === 7 && (await p.$$('.tf-calh .tf-sr')).length === 1 && !!(await p.$('.tf-cald .tf-calf svg')));
  const q0 = await p.$eval('.tf-toq', x => x.innerText); check('mascotte : salue par le prénom et dit une phrase', /^(Bonjour|Bonsoir) Antoine\n.{10,}/.test(q0.trim()) && !!(await p.$('.tf-toq svg')), q0);
  if (+(await p.getAttribute('.tf-toq', 'data-n')) > 1) { await p.click('.tf-toq'); const q1 = await p.$eval('.tf-toq', x => x.innerText); check('mascotte : un appui donne une autre phrase', q1 !== q0, q1); }
  check('l’ancienne carte « Ta journée » et le bouton doublon ont disparu', !(await p.$('.tf-jr')) && !(await p.$('.mx-go')));
  check('eau et course repliées en une ligne', !!(await p.$('.tf-fold')) && !(await p.$eval('.tf-fold', d => d.open)));
  await p.keyboard.press('Escape'); await p.evaluate(() => document.querySelector('#srcel')?.remove());
  check('aucune erreur JavaScript', !errs.length, errs.join(' | ')); await ctx.close(); }
 { const { p, ctx, errs } = await open('2026-12-15T17:30:00', prog); const t = await nowT(p);
  check('le soir, séance du programme proposée', /Séance : Poussée/.test(t) && !!(await p.$('.tf-now [data-ux=jseance]')), t);
  check('aucune erreur JavaScript', !errs.length, errs.join(' | ')); await ctx.close(); }
 { const { p, ctx, errs } = await open('2026-12-15T19:30:00', d => { prog(d); d.mxj.a['2026-12-15'] = { e: [E('t1', 'b', 450, 30), E('t2', 'l', 800, 55)], w: 1, u: 1 }; d.mxml = { a: { s1: { d: '2026-12-15', t: '12:10', ex: 'Développé couché', day: 'Poussée', rs: [8], ks: [80], kg: 80, reps: 8, sets: 1, dur: 3120 } } }; });
  const t = await nowT(p);
  check('séance faite : pas de bouton séance', !(await p.$('.tf-now [data-ux=jseance]')), t);
  check('aucune erreur JavaScript', !errs.length, errs.join(' | ')); await ctx.close(); }
 { const { p, ctx, errs } = await open('2026-12-15T21:00:00', d => { d.mxj.a['2026-12-15'] = { e: [E('t1', 'b', 450, 30), E('t2', 'l', 800, 55), E('t3', 'd', 1250, 70)], w: 2.5, u: 1 }; d.mxml = { a: { s1: { d: '2026-12-15', t: '12:10', ex: 'Squat', day: 'Jambes', rs: [8], ks: [80], kg: 80, reps: 8, sets: 1 } } }; });
  check('journée complète : pas de carte « Maintenant »', !(await nowT(p)), await nowT(p));
  check('2 jours réussis cette semaine (lundi + mardi)', (await p.$$('.tf-cald button.y')).length === 2);
  check('aucune erreur JavaScript', !errs.length, errs.join(' | ')); await ctx.close(); }
 { const { p, ctx, errs } = await open('2026-12-15T09:00:00', d => { for (let i = -7; i <= -1; i++) delete d.mxj.a[add('2026-12-15', i)]; d.mxj.a['2026-12-14'] = good('2026-12-14'); });
  check('semaine ratée : le bilan montre la semaine en cours', /1 jour sur 4/.test(await p.getAttribute('.tf-sr', 'aria-label')));
  check('aucune erreur JavaScript', !errs.length, errs.join(' | ')); await ctx.close(); }

 console.log('Bilan du lundi : Ta semaine en 30 secondes');
 { const { p, ctx, errs } = await open('2026-12-21T08:30:00', d => { ['2026-12-15', '2026-12-16', '2026-12-18'].forEach(x => d.mxj.a[x] = good(x));
   d.mxml = { a: { s0: { d: '2026-12-08', t: '12:00', ex: 'Développé couché', kg: 80, reps: 8, sid: 'z0' }, s1: { d: '2026-12-15', t: '12:10', ex: 'Développé couché', kg: 82.5, reps: 6, sid: 'z1', dur: 3000 }, s3: { d: '2026-12-18', t: '18:00', ex: 'Squat', kg: 100, reps: 6, sid: 'z2', dur: 2700 } } }; });
  check('la carte du bilan est en haut le lundi', !!(await p.$('.tf-blc')));
  await p.addStyleTag({ content: '#srcel{display:none!important}' }); await p.click('[data-bl=open]'); await p.waitForTimeout(500);
  const s = async i => (await p.textContent(`#blk .bl-s:nth-child(${i})`)).replace(/\s+/g, ' ');
  check('écran 1 : jours réussis et semaine tenue', /4 jours réussis/.test(await s(1)) && /Semaine tenue/.test(await s(1)), await s(1));
  check('écran 2 : moyenne des calories et jours de protéines', /kcal \/ jour/.test(await s(2)) && /Protéines atteintes \d jours? sur 7/.test(await s(2)));
  check('écran 3 : 2 séances et record au développé couché (+2,5)', /2 séances/.test(await s(3)) && /Développé couché.*82,5 kg.*\+2,5/.test(await s(3)), await s(3));
  for (let i = 0; i < 3; i++) { await p.evaluate(() => document.querySelector('#srcel')?.remove()); await p.click('[data-bl=next]'); await p.waitForTimeout(500); }
  check('dernier écran : bouton « Préparer ma semaine »', !!(await p.$('#blk [data-bl=prep]')));
  await p.evaluate(() => document.querySelector('#srcel')?.remove()); await p.click('[data-bl=close]'); await p.waitForTimeout(300);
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
