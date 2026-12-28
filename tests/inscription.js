/* Inscription par e-mail et mot de passe, avec un faux serveur qui, comme Supabase, garde le premier mot de passe
   d'un compte jamais confirmé. Personne ne doit pouvoir préparer le compte de quelqu'un d'autre. Lancer : node tests/inscription.js */
const path = require('path'), fs = require('fs'), http = require('http'), { execSync } = require('child_process');
let pw; try { pw = require('playwright'); } catch (e) { pw = require(execSync('npm root -g').toString().trim() + '/playwright'); }
const ROOT = path.resolve(__dirname, '..');
const chrome = ['/usr/bin/google-chrome', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find(p => fs.existsSync(p));
let ko = 0; const check = (nom, vrai) => { if (vrai) console.log('  ok  ' + nom); else { ko++; console.log('  ÉCHEC  ' + nom); } };
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => {
 const f = path.join(ROOT, decodeURIComponent(new URL(q.url, 'http://x').pathname));
 if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
 r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});
const MAIL = 'victime@exemple.fr';

(async () => {
 await new Promise(r => srv.listen(0, '127.0.0.1', r));
 const br = await pw.chromium.launch({ ...(chrome ? { executablePath: chrome } : {}) });
 const errs = [];
 async function monde(compte, putEnPanne) {
  const S = { compte, panne: putEnPanne };
  const ctx = await br.newContext({ serviceWorkers: 'block', locale: 'fr-FR' });
  await ctx.route(/supabase\.co/, route => {
   const u = route.request().url(), b = route.request().postDataJSON?.() || {};
   const json = (v, s = 200) => route.fulfill({ status: s, contentType: 'application/json', body: JSON.stringify(v) });
   const session = () => { const t = new Date().toISOString(); const premiere = !S.compte.confirme; if (premiere) S.compte.confirme = t;
    return { access_token: 'x.y.z', refresh_token: 'r', expires_in: 3600, user: { email: MAIL, email_confirmed_at: S.compte.confirme, last_sign_in_at: t, created_at: '2026-01-01T00:00:00Z' } }; };
   if (u.includes('/rpc/tf_acces_verif')) return json(b.p_code === 'BONCODE' ? 'ok' : 'faux');
   if (u.includes('/auth/v1/signup')) { S.data = b.data; if (!S.compte) S.compte = { mdp: b.password, confirme: null }; return json({ id: '1', identities: S.compte.confirme ? [] : [{}] }); }
   if (u.includes('grant_type=password')) return !S.compte || S.compte.mdp !== b.password ? json({ msg: 'Invalid login credentials' }, 400) : !S.compte.confirme ? json({ msg: 'Email not confirmed' }, 400) : json(session());
   if (u.includes('/auth/v1/otp')) { if (!S.compte && !b.create_user) return json({ msg: 'Signups not allowed for otp' }, 422); if (!S.compte) S.compte = { mdp: null, confirme: null }; return json({}); }
   if (u.includes('/auth/v1/verify')) return json(session());
   if (u.includes('/auth/v1/user')) { if (S.panne) return json({ msg: 'boom' }, 500); if (b.password === S.compte.mdp) return json({ error_code: 'same_password' }, 422); S.compte.mdp = b.password; return json({}); }
   if (u.includes('/auth/v1/settings')) return json({ external: { email: true } });
   return json([]);
  });
  await ctx.route(/openfoodfacts|jsdelivr/, r => r.abort());
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.goto(`http://localhost:${srv.address().port}/index.html`); await p.waitForSelector('#tfpw', { timeout: 15000 });
  const saisir = async (mdp, mode) => { const titre = await p.textContent('.tf-insc'); if (/Créer/.test(titre) !== (mode === 'new')) await p.click('[data-lm=tfmode]'); await p.fill('#tfmail', MAIL); await p.fill('#tfpw', mdp); if (mode === 'new') await p.fill('#tfcode', 'bon-code'); await p.click('[data-lm=tfmdp]'); };
  const code = async () => { await p.waitForSelector('#tfotp'); await p.fill('#tfotp', '12345678'); await p.press('#tfotp', 'Enter').catch(() => {}); await p.waitForTimeout(1500); };
  const connecte = () => p.evaluate(() => Object.entries(localStorage).concat(Object.entries(sessionStorage)).some(([, v]) => v.includes('x.y.z')));
  return { S, p, ctx, saisir, code, connecte };
 }

 let m = await monde({ mdp: 'motdepasse-pirate', confirme: null });
 await m.saisir('motdepasse-victime', 'new'); await m.code();
 check('compte préparé par un autre puis inscription : seul le mot de passe tapé reste', m.S.compte.mdp === 'motdepasse-victime' && await m.connecte()); await m.ctx.close();

 m = await monde({ mdp: 'motdepasse-pirate', confirme: null });
 await m.p.fill('#tfmail', MAIL); await m.p.fill('#tfcode', 'BONCODE'); await m.p.click('[data-lm=tfsend]'); await m.code();
 check('compte préparé par un autre puis entrée par code : son mot de passe ne marche plus', m.S.compte.mdp !== 'motdepasse-pirate' && await m.connecte()); await m.ctx.close();

 m = await monde(null);
 await m.saisir('motdepasse-victime', 'new'); await m.p.waitForSelector('#tfotp'); await m.p.reload(); await m.p.waitForSelector('#tfpw');
 await m.saisir('motdepasse-victime', 'in'); await m.code();
 check('inscription abandonnée puis reprise : le mot de passe d’origine est gardé', m.S.compte.mdp === 'motdepasse-victime' && await m.connecte()); await m.ctx.close();

 m = await monde({ mdp: 'motdepasse-pirate', confirme: null }, true);
 await m.saisir('motdepasse-victime', 'new'); await m.code();
 check('mot de passe impossible à poser : l’app ne s’ouvre pas', !(await m.connecte()) && /pas pu être enregistré/.test(await m.p.textContent('#tfotpe')));
 m.S.panne = false; await m.code();
 check('au code suivant, le mot de passe est posé', m.S.compte.mdp === 'motdepasse-victime' && await m.connecte()); await m.ctx.close();

 m = await monde(null);
 await m.p.fill('#tfmail', MAIL); await m.p.fill('#tfpw', 'motdepasse-victime'); await m.p.click('[data-lm=tfmdp]'); await m.p.waitForTimeout(600);
 check('sans code, pas de compte', !m.S.compte && /code d’invitation/.test(await m.p.textContent('.lm-err')));
 await m.p.fill('#tfcode', 'mauvais'); await m.p.click('[data-lm=tfmdp]'); await m.p.waitForTimeout(600);
 check('mauvais code, pas de compte', !m.S.compte && /pas reconnu/.test(await m.p.textContent('.lm-err')));
 await m.saisir('motdepasse-victime', 'new'); await m.p.waitForSelector('#tfotp');
 check('avec le code, le compte est créé et le code envoyé au serveur', m.S.data?.tf_code === 'BONCODE'); await m.ctx.close();

 m = await monde({ mdp: 'ancien-motdepasse', confirme: '2026-01-01T00:00:00Z' });
 await m.p.fill('#tfmail', MAIL); await m.p.click('[data-lm=tfsend]'); await m.p.waitForTimeout(700);
 check('compte existant sur un nouveau téléphone : le code par e-mail part sans code d’invitation', !!(await m.p.$('#tfotp'))); await m.ctx.close();
 m = await monde(null);
 await m.p.fill('#tfmail', MAIL); await m.p.click('[data-lm=tfsend]'); await m.p.waitForTimeout(700);
 check('pas de compte et pas de code : rien n’est créé', !m.S.compte && /code d’invitation/.test(await m.p.textContent('.lm-err'))); await m.ctx.close();

 check('aucune erreur de page', !errs.length); if (errs.length) console.log(errs);
 await br.close(); srv.close(); process.exit(ko ? 1 : 0);
})();
