/* Mode course : chrono des 16 étapes, résultat gardé, compte à rebours. node tests/hyrox.js */
const path = require('path'), fs = require('fs');
let pw; try { pw = require('playwright'); } catch (e) { pw = require(require('child_process').execSync('npm root -g').toString().trim() + '/playwright'); }
const ROOT = path.resolve(__dirname, '..');
const chrome = ['/usr/bin/google-chrome', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find(p => fs.existsSync(p));
let ok = 0, ko = 0;
const check = (nom, vrai, info = '') => { if (vrai) { ok++; console.log('  ok  ' + nom); } else { ko++; console.log('  ÉCHEC  ' + nom + (info ? ' : ' + info : '')); } };
(async () => {
 const b = await pw.chromium.launch(chrome ? { executablePath: chrome } : {}), p = await b.newPage(), errs = [];
 p.on('pageerror', e => errs.push(e.message));
 await p.goto('file://' + path.join(ROOT, 'conditions.html'));
 await p.evaluate(() => { localStorage.clear(); document.body.innerHTML = '<main id="app"></main>';
  window.MM = { S: {}, setMany: o => { for (const k in o) { const ks = k.split('.'); let c = MM.S; ks.slice(0, -1).forEach(x => c = c[x] = c[x] || {}); if (o[k] === undefined) delete c[ks.at(-1)]; else c[ks.at(-1)] = o[k]; } }, rerender() { document.getElementById('app').innerHTML = HY.card(); }, toast() {} };
  window.MX = { me: () => 'a' }; window.confirm = () => true; });
 await p.addScriptTag({ path: path.join(ROOT, 'hyrox.js') });
 await p.evaluate(() => MM.rerender());
 const d = new Date(Date.now() + 10 * 864e5).toISOString().slice(0, 10);
 await p.fill('[data-hy=date]', d); await p.dispatchEvent('[data-hy=date]', 'change');
 check('compte à rebours affiché', /J-(9|10)/.test(await p.textContent('.hy-card')));
 await p.click('[data-hy=open]'); await p.click('[data-hy=start]');
 for (let i = 0; i < 16; i++) { await p.evaluate(() => { const r = JSON.parse(localStorage.getItem('tf_hyrace')); r.t0 -= 60000; localStorage.setItem('tf_hyrace', JSON.stringify(r)); }); await p.click('[data-hy=next]'); }
 const res = await p.evaluate(() => Object.values(MM.S.mxhy.a.res)[0]);
 check('16 étapes et temps total gardés', res.s.length === 16 && res.t === res.s.reduce((a, b) => a + b, 0) && res.t >= 960 && res.t < 980, JSON.stringify(res));
 check('la course compte dans les activités', await p.evaluate(() => Object.keys(MM.S.mxml.a).length === 1));
 check('course en cours effacée, pas d’erreur', await p.evaluate(() => !localStorage.getItem('tf_hyrace')) && !errs.length, errs.join(' | '));
 await b.close(); console.log(`${ok} ok, ${ko} en échec`); process.exit(ko ? 1 : 0);
})();
