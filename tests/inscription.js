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
 async function monde(compte, putEnPanne, libre) {
  const S = { compte, panne: putEnPanne };
  const ctx = await br.newContext({ serviceWorkers: 'block', locale: 'fr-FR' });
  await ctx.route(/supabase\.co/, route => {
   const u = route.request().url(), b = route.request().postDataJSON?.() || {};
   const json = (v, s = 200) => route.fulfill({ status: s, contentType: 'application/json', body: JSON.stringify(v) });
   const session = () => { const t = new Date().toISOString(); const premiere = !S.compte.confirme; if (premiere) S.compte.confirme = t;
    return { access_token: 'x.y.z', refresh_token: 'r', expires_in: 3600, user: { email: MAIL, user_metadata: S.compte.meta, email_confirmed_at: S.compte.confirme, last_sign_in_at: t, created_at: '2026-01-01T00:00:00Z' } }; };
   if (u.includes('/rpc/tf_prof_mine')) return json(S.prof || null);
   if (u.includes('/rpc/tf_prof_save')) { if (b.p_pseudo === 'Pris') return json({ message: 'pseudo pris' }, 400); S.prof = { pseudo: b.p_pseudo }; return json(null); }
   if (u.includes('/rpc/tf_acces_verif')) return json(libre ? 'libre' : b.p_code === 'BONCODE' ? 'ok' : 'faux');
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
  await p.fill('#tfnom', 'ChefTest');
  const saisir = async (mdp, mode, nom = 'ChefTest') => { const titre = await p.textContent('.tf-insc'); if (/Créer/.test(titre) !== (mode === 'new')) await p.click('[data-lm=tfmode]'); await p.fill('#tfmail', MAIL); await p.fill('#tfpw', mdp); if (mode === 'new') { await p.fill('#tfnom', nom); await p.fill('#tfcode', 'bon-code'); } await p.click('[data-lm=tfmdp]'); };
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

 m = await monde(null, false, true);
 await m.p.waitForTimeout(600);
 check('inscription ouverte : la case du code disparaît', !(await m.p.isVisible('#tfcode')));
 await m.p.fill('#tfmail', MAIL); await m.p.fill('#tfpw', 'motdepasse-victime'); await m.p.click('[data-lm=tfmdp]'); await m.p.waitForSelector('#tfotp');
 check('inscription ouverte : le compte se crée sans code', !!m.S.compte); await m.ctx.close();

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

 const att = () => m.p.waitForTimeout(900);
 m = await monde(null);
 await m.saisir('motdepasse-victime', 'new', 'ab'); await att();
 check('nom d’utilisateur trop court : pas de compte', !m.S.compte && /nom d’utilisateur/.test(await m.p.textContent('.lm-err')));
 await m.saisir('motdepasse-victime', 'new', 'ChefLéa'); await m.code(); await att();
 check('le nom choisi devient le pseudo du profil public', m.S.prof?.pseudo === 'ChefLéa' && m.S.data?.tf_pseudo === 'ChefLéa'); await m.ctx.close();
 m = await monde(null);
 await m.saisir('motdepasse-victime', 'new', 'Pris'); await m.code(); await m.p.waitForSelector('#tfps2');
 await m.p.fill('#tfps2', 'LibreNom'); await m.p.click('[data-lm=tfpsok]'); await att();
 check('nom déjà pris : un autre est demandé puis enregistré', m.S.prof?.pseudo === 'LibreNom' && !(await m.p.$('#tfps'))); await m.ctx.close();

 const ancien = { mdp: 'ancien-motdepasse', confirme: '2026-01-01T00:00:00Z' };
 m = await monde({ ...ancien });
 await m.p.click('[data-lm=tfmode]'); await m.p.uncheck('#tfkeep'); await m.p.fill('#tfmail', MAIL); await m.p.fill('#tfpw', 'ancien-motdepasse'); await m.p.click('[data-lm=tfmdp]'); await att();
 const ou = () => m.p.evaluate(() => [!!localStorage.getItem('tf_sess'), !!sessionStorage.getItem('tf_sess')]);
 check('case décochée : la session ne reste pas sur l’appareil', String(await ou()) === 'false,true'); await m.ctx.close();
 m = await monde({ ...ancien });
 await m.p.click('[data-lm=tfmode]'); await m.p.fill('#tfmail', MAIL); await m.p.fill('#tfpw', 'ancien-motdepasse'); await m.p.click('[data-lm=tfmdp]'); await att();
 check('case cochée (par défaut) : la session reste', String(await ou()) === 'true,false'); await m.ctx.close();

 m = await monde({ ...ancien });
 await m.p.click('[data-lm=tfmode]'); await m.p.fill('#tfmail', MAIL); await m.p.click('[data-lm=tfoubli]'); await m.code();
 await m.p.waitForSelector('#tfnew');
 check('mot de passe oublié : pas connecté avant le nouveau mot de passe', !(await m.connecte()));
 await m.p.fill('#tfnew', 'court'); await m.p.click('[data-lm=tfnew]'); await att();
 check('nouveau mot de passe trop court refusé', m.S.compte.mdp === 'ancien-motdepasse' && !(await m.connecte()));
 await m.p.fill('#tfnew', 'nouveau-motdepasse'); await m.p.click('[data-lm=tfnew]'); await att();
 check('nouveau mot de passe enregistré et connexion', m.S.compte.mdp === 'nouveau-motdepasse' && await m.connecte()); await m.ctx.close();

 for (const [nom, champ] of [['NomDunAutre', 'NomDunAutre'], ['Grosconnard', '']]) {
  m = await monde({ mdp: 'motdepasse-pirate', confirme: null, meta: { tf_pseudo: nom } });
  await m.p.click('[data-lm=tfmode]'); await m.p.fill('#tfmail', MAIL); await m.p.click('[data-lm=tfoubli]'); await m.code();
  await m.p.fill('#tfnew', 'motdepasse-victime'); await m.p.click('[data-lm=tfnew]'); await m.p.waitForSelector('#tfps2');
  check(`nom préparé par un autre (${nom}) : rien n’est publié sans accord`, !m.S.prof && await m.p.inputValue('#tfps2') === champ); await m.ctx.close();
 }

 m = await monde({ ...ancien });
 await m.p.click('[data-lm=tfmode]'); await m.p.fill('#tfmail', MAIL); await m.p.fill('#tfpw', 'ancien-motdepasse'); await m.p.click('[data-lm=tfmdp]'); await att();
 const ouvre = () => m.p.evaluate(() => { const b = document.createElement('button'); b.dataset.lm = 'tfch'; document.body.append(b); b.click(); b.remove(); });
 await ouvre(); await m.p.fill('#tfcha', 'faux-motdepasse'); await m.p.fill('#tfchn', 'nouveau-motdepasse'); await m.p.click('[data-lm=tfchok]'); await att();
 check('changer de mot de passe : refusé si l’actuel est faux', m.S.compte.mdp === 'ancien-motdepasse' && /actuel incorrect/.test(await m.p.textContent('#tfch .lm-err')));
 await m.p.fill('#tfcha', 'ancien-motdepasse'); await m.p.click('[data-lm=tfchok]'); await att();
 check('avec l’actuel, le mot de passe change', m.S.compte.mdp === 'nouveau-motdepasse' && !(await m.p.$('#tfch')));
 await ouvre(); await m.p.click('[data-lm=tfchcode]'); await att(); await m.p.fill('#tfcha', '12345678'); await m.p.fill('#tfchn', 'encore-un-autre'); await m.p.click('[data-lm=tfchok]'); await att();
 check('sans l’actuel, un code par e-mail permet de changer', m.S.compte.mdp === 'encore-un-autre'); await m.ctx.close();

 check('aucune erreur de page', !errs.length); if (errs.length) console.log(errs);
 await br.close(); srv.close(); process.exit(ko ? 1 : 0);
})();
