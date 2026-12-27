/* Mouvements de l'interface : l'action marche toujours, rien ne reste à l'écran après, et tout est coupé avec « Réduire les animations ».
   Lancer : node tests/mouvement.js */
const path = require('path'), fs = require('fs'), http = require('http'), { execSync } = require('child_process');
let pw; try { pw = require('playwright'); } catch (e) { pw = require(execSync('npm root -g').toString().trim() + '/playwright'); }
const ROOT = path.resolve(__dirname, '..'), chrome = ['/usr/bin/google-chrome', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find(p => fs.existsSync(p));
let ok = 0, ko = 0; const check = (nom, vrai, info = '') => { if (vrai) { ok++; console.log('  ok  ' + nom); } else { ko++; console.log('  ÉCHEC  ' + nom + (info !== '' ? ' : ' + info : '')); } };
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.avif': 'image/avif', '.webp': 'image/webp' };
const srv = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(new URL(q.url, 'http://x').pathname)); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': T[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
const chemin = (o, p, v) => { const k = p.split('.'); let x = o; k.slice(0, -1).forEach(s => x = x[s] = x[s] && typeof x[s] === 'object' ? x[s] : {}); if (v === undefined) delete x[k.at(-1)]; else x[k.at(-1)] = v; };
(async () => {
 await new Promise(r => srv.listen(0, '127.0.0.1', r)); const b = await pw.chromium.launch(chrome ? { executablePath: chrome } : {});
 const ouvre = async (tab, calme) => {
  const DOC = { rev: 1, data: { mxp: { a: { name: 'Antoine', sex: 'h', age: 32, height: 180, weight: 80, ok: { v: 1, at: '2026-12-01' }, part: 'auto', targets: { kcal: 2600, p: 160, c: 300, f: 80 } } }, mxorg: { m: 'grille' }, mxmp: { '2026-12-14': { d: [], g: { l0: 'bolo', d0: 'croquemad', d1: 'chili' }, c: 'midi', l: 'auto', who: ['a'] } },
   mxr: { a: { id: 'r1', i: 0, dur: 'full', name: 'Corps entier', days: [{ n: 'Corps entier A', ex: [{ ex: 'Squat', s: 2, lo: 6, hi: 8, r: 60, inc: 2.5, u: 'kg' }] }] } } } };
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, locale: 'fr-FR', serviceWorkers: 'block', reducedMotion: calme ? 'reduce' : 'no-preference' });
  await ctx.route(/supabase\.co/, async route => { const u = new URL(route.request().url()), f = u.pathname.split('/').pop(); let d = {}; try { d = route.request().postDataJSON() || {}; } catch (e) {} const j = v => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(v) });
   if (u.pathname.includes('/auth/v1/')) return j({ access_token: 'x', refresh_token: 'y', expires_in: 3600, user: { email: 'test@exemple.fr' }, external: {} }); if (f === 'tf_my_foyers') return j([{ foyer_id: 'f1', nom: 'Test' }]); if (f === 'tf_get') return j({ data: DOC.data, rev: DOC.rev });
   if (f === 'tf_patch') { (d.p_ops || []).forEach(o => chemin(DOC.data, o.p, o.d ? undefined : o.v)); return j(++DOC.rev); } return j(null); });
  await ctx.route(/openfoodfacts|jsdelivr/, r => r.abort());
  await ctx.addInitScript(t => { const L = { tf_sess: JSON.stringify({ at: 'x', rt: 'y', exp: Date.now() + 864e7, email: 'test@exemple.fr' }), tf_foyer: 'f1', 'mx:me': 'a', 'tf_tuto.a': '1', lm_tab: t }; for (const k in L) localStorage.setItem(k, L[k]); sessionStorage.tf_ouv = 1; }, tab);
  const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message)); await p.clock.setSystemTime(new Date('2026-12-15T12:30:00')); await p.goto(`http://localhost:${srv.address().port}/index.html`); await p.waitForSelector('nav [data-lm=tab]'); await p.waitForTimeout(1200);
  return { p, errs, DOC, ctx, W: ms => p.waitForTimeout(ms), clic: s => p.evaluate(s => { const e = [...document.querySelectorAll(s)].find(x => x.getClientRects().length); e?.click(); return !!e; }, s) };
 };
 const reste = p => p.evaluate(() => (document.querySelector('#mvl')?.children.length || 0) + document.querySelectorAll('#mvf,.mv-out,.mv-pil,.mv-reel').length);
 const scenario = async calme => {
  const nom = calme ? 'mouvements réduits' : 'animations', { p, errs, DOC, W, clic, ctx } = await ouvre('repas', calme); let volants = 0; const guette = async () => { volants += await reste(p); };
  const G = () => DOC.data.mxmp['2026-12-14'].g;
  await clic('#app [data-rg=slot][data-k=l3]'); await W(350); const id = await p.evaluate(() => { const b = document.querySelector('.sheet [data-rg=set][data-id=pizzawrap]') || [...document.querySelectorAll('.sheet [data-rg=set]')].find(x => !/au choix/.test(x.textContent)); b.click(); return b.dataset.id; }); await W(120); await guette(); await W(1700);
  check(`${nom} : plat choisi, rangé dans la bonne case`, G().l3 === id, JSON.stringify(G())); check(`${nom} : la fenêtre est bien partie, rien ne traîne`, !(await p.$('#rpm')) && await reste(p) === 0, await reste(p));
  await clic('#app [data-rg=fill]'); await W(150); await guette(); await W(2800); check(`${nom} : semaine complétée, tous les dessins visibles`, await p.evaluate(() => [...document.querySelectorAll('#app .tf-gsl.on .tf-gpic svg')].every(s => getComputedStyle(s).visibility === 'visible')) && await reste(p) === 0);
  await clic('#app [data-rg=slot][data-k=l3]'); await W(200); await clic('#rpm [data-rp=close]'); await W(600);
  await clic('#app [data-rg=rtab][data-v=rec]'); await W(900); await clic('#app .tf-gc [data-rp=rec]'); await W(1000);
  check(`${nom} : fiche avec sa grande image visible`, await p.evaluate(() => { const h = document.querySelector('#rpm .mv-hero'); return !!h && getComputedStyle(h).visibility === 'visible' && !!h.querySelector('.tf-da'); }));
  check(`${nom} : tous les ingrédients restent lisibles`, await p.evaluate(async () => { const s = document.querySelector('#rpm .sheet'); s.scrollTop = s.scrollHeight; await new Promise(r => setTimeout(r, 900)); return [...s.querySelectorAll('.tf-ing li')].every(l => getComputedStyle(l).opacity === '1'); }));
  await clic('#rpm [data-rp=cookone]'); await W(400); await clic('#uxk [data-ux=kgo]'); await W(400); check(`${nom} : cuisine avec sa scène dessinée`, !!(await p.$('#uxk .sc svg')));
  for (let i = 0; i < 20 && !(await p.$('#uxk [data-ux=kdone]')); i++) await clic('#uxk [data-ux=knext]'); await clic('#uxk [data-ux=kdone]'); await W(120); await guette(); await W(2700); check(`${nom} : fin de cuisine, l’écran est rendu`, !(await p.$('#uxk.on')) && await reste(p) === 0, await reste(p));
  await clic('#rpm [data-rp=close]'); await W(400); await p.evaluate(() => document.querySelector('.tf-cart, nav [data-t=courses]')?.click()); await W(1300);
  const n0 = await p.evaluate(() => document.querySelectorAll('#app [data-rp=chk]:not(:checked)').length); for (let i = 0; i < 3; i++) await p.evaluate(() => document.querySelector('#app [data-rp=chk]:not(:checked)').click()); await W(250); await guette();
  await W(3300); check(`${nom} : 3 articles cochés d’affilée`, await p.evaluate(() => document.querySelectorAll('#app [data-rp=chk]:not(:checked)').length) === n0 - 3 && await reste(p) === 0, await reste(p));
  await p.click('nav [data-t=muscu]'); await W(1000); await clic('#app [data-mu=go]'); await W(700);
  await p.evaluate(() => { for (const [i, v] of [['mugkg', '60'], ['mugrp', '8']]) { const e = document.getElementById(i); if (e) { e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); } } document.querySelector('[data-mu=gok]').click(); }); await W(250); await guette();
  check(`${nom} : repos affiché avec ses boutons`, !!(await p.$('#murest.full [data-mu=reststop]')) && !!(await p.$('#murest .mv-liq')) === !calme); await W(1200); await clic('#murest [data-mu=reststop]'); await W(300);
  check(`${nom} : repos sauté, série 2 prête`, !(await p.$('#murest')) && /Série 2/.test(await p.textContent('#mug')));
  check(calme ? 'mouvements réduits : rien n’a volé, aucune animation' : 'animations : elles ont bien eu lieu', calme ? volants === 0 && await p.evaluate(() => !document.getAnimations().filter(a => a.playState === 'running').length) : volants > 4, volants);
  check(`${nom} : aucune erreur JavaScript`, !errs.length, errs.join(' | ')); await ctx.close();
 };
 await Promise.all([scenario(false), scenario(true)]);
 console.log(`\n${ok} réussis, ${ko} échecs`); await b.close(); srv.close(); process.exit(ko ? 1 : 0);
})();
