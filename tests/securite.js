/* Confiance et données, dans la vraie app avec un faux serveur : invitations, photos venues d'ailleurs, accord avant envoi à une IA,
   fin de l'essai, compte de démonstration, félicitations, dates, badge « Hors ligne ». Chaque défaut trouvé le 26/12/2026 a ici son test.
   Lancer : node tests/securite.js */
const path = require('path'), fs = require('fs'), https = require('https'), os = require('os'), { execSync } = require('child_process');
let pw; try { pw = require('playwright'); } catch (e) { pw = require(execSync('npm root -g').toString().trim() + '/playwright'); }
const ROOT = path.resolve(__dirname, '..');
const chrome = ['/usr/bin/google-chrome', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find(p => fs.existsSync(p));

// Serveur https local (le service worker n'est installé qu'en https)
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'tf-')), key = path.join(tmp, 'k.pem'), cert = path.join(tmp, 'c.pem');
execSync(`openssl req -x509 -newkey rsa:2048 -nodes -keyout "${key}" -out "${cert}" -days 1 -subj /CN=localhost`, { stdio: 'ignore' });
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
const srv = https.createServer({ key: fs.readFileSync(key), cert: fs.readFileSync(cert) }, (q, r) => {
 const f = path.join(ROOT, decodeURIComponent(new URL(q.url, 'https://x').pathname));
 if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
 r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});

let ok = 0, ko = 0; const check = (nom, vrai, info = '') => { if (vrai) { ok++; console.log('  ok  ' + nom); } else { ko++; console.log('  ÉCHEC  ' + nom + (info ? ' : ' + info : '')); } };
const JPG = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wAALCAABAAEBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAAA//EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AR//Z';
const X = '<i data-xss="1">x</i>', XPH = JPG + '" data-xss="1" style="position:fixed;inset:0';
const profil = o => ({ name: 'Antoine', but: ['cal', 'cuis', 'muscu'], sex: 'h', age: 32, height: 180, weight: 80, ok: { v: 1, at: '2026-12-01' }, part: 'auto', targets: { kcal: 2000, p: 150, c: 200, f: 67 }, ...o });
const NOW = new Date('2026-12-29T12:30:00');

(async () => {
 await new Promise(r => srv.listen(0, '127.0.0.1', r));
 const BASE = `https://localhost:${srv.address().port}/index.html`;
 const b = await pw.chromium.launch({ ...(chrome ? { executablePath: chrome } : {}), args: ['--ignore-certificate-errors'] });
 /* Ouvre l'app. o : foyer (false = pas encore de foyer), hash, data, rpc (réponses du serveur), sess, init */
 const open = async (o = {}) => {
  const S = { calls: [], ia: [], foyers: o.foyer === false ? [] : ['f1'], doc: { mxp: { a: profil(o.profil) }, mxorg: { m: 'grille' }, ...o.data }, rev: 1, coupe: false };
  const ctx = await b.newContext({ ignoreHTTPSErrors: true, viewport: { width: 390, height: 844 }, serviceWorkers: 'block', locale: 'fr-FR', timezoneId: 'Europe/Paris' });
  await ctx.route(/openfoodfacts|jsdelivr/, r => r.abort());
  await ctx.route(/supabase\.co/, async route => {
   const u = new URL(route.request().url()), f = u.pathname.split('/').pop(), q = route.request().postDataJSON?.() || {};
   const json = (v, s = 200) => route.fulfill({ status: s, contentType: 'application/json', body: JSON.stringify(v) });
   if (S.coupe) return route.abort();
   S.calls.push([f, q, u.search]);
   if (o.rpc && f in o.rpc) { const v = typeof o.rpc[f] === 'function' ? o.rpc[f](q, S) : o.rpc[f]; return json(v?.__err ? { message: v.__err } : v, v?.__err ? 400 : 200); }
   if (u.pathname.includes('/auth/v1/')) return json({ access_token: 'x', refresh_token: 'y', expires_in: 3600, user: { email: 't@e.fr' }, external: {} });
   if (f === 'repas-photo') { if (q.etat) return json({ actif: true, autorise: true, reste: 9 }); S.ia.push(q); return json({ nourriture: true, plat: 'Riz', autres: [], aliments: [{ nom: 'Riz cuit', grammes: 150, kcal100: 130, prot100: 3, gluc100: 28, lip100: 0, confiance: 'haute' }], remarque: '', reste: 8 }); }
   if (f === 'tf_my_foyers') return json(S.foyers.map(x => ({ foyer_id: x, nom: x, membres: 1 })));
   if (f === 'tf_join') { S.foyers.push('f2'); return json('f2'); }
   if (f === 'tf_get') return json({ data: S.doc, rev: S.rev });
   if (f === 'tf_patch') { S.ops = (S.ops || []).concat(q.p_ops); for (const x of q.p_ops || []) { const k = x.p.split('.'); let c = S.doc; k.slice(0, -1).forEach(s => c = c[s] = c[s] || {}); if (x.d) delete c[k.at(-1)]; else c[k.at(-1)] = x.v; } return json(++S.rev); }
   return json(null);
  });
  await ctx.addInitScript(([sess, foyer]) => { if (localStorage.getItem('deja')) return; localStorage.setItem('deja', '1');
   if (sess) localStorage.setItem('tf_sess', JSON.stringify({ at: 'x', rt: 'y', exp: Date.now() + 864e5, email: 't@e.fr' })); if (foyer) localStorage.setItem('tf_foyer', 'f1');
   localStorage.setItem('mx:me', 'a'); localStorage.setItem('tf_tuto.a', '1'); }, [o.sess !== false, o.foyer !== false]);
  if (o.abo) await ctx.route(/\/abo\.js/, r => r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(path.join(ROOT, 'abo.js'), 'utf8').replace("const RC_KEY = '';", "const RC_KEY = 'test';") }));
  const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('dialog', d => d.dismiss());
  await p.clock.install({ time: NOW }); await p.goto(BASE + (o.hash || '')); await p.waitForTimeout(1500);
  return { p, ctx, S, errs, n: f => S.calls.filter(c => c[0] === f).length, txt: s => p.textContent(s || '#app') };
 };

 console.log('Lien d’invitation');
 { const { p, ctx, n, txt, S } = await open({ hash: '#rejoindre=ABCDE12345' });
  check('déjà dans un foyer : le lien demande d’abord, il ne fait entrer nulle part', n('tf_join') === 0 && /Rejoindre ce foyer \?/.test(await txt()) && /verront ce que tu notes/.test(await txt()));
  await p.reload(); await p.waitForTimeout(1500); check('recharger la page ne vaut pas un oui', n('tf_join') === 0 && /Rejoindre ce foyer \?/.test(await txt()));
  await p.click('[data-lm=tfjoinno]'); await p.waitForSelector('nav [data-lm=tab]');
  check('« Non » : on reste dans son foyer', n('tf_join') === 0 && await p.evaluate(() => localStorage.getItem('tf_foyer') === 'f1' && !localStorage.getItem('tf_join')));
  await ctx.close(); }
 { const { p, ctx, n } = await open({ hash: '#rejoindre=ABCDE12345', foyer: false });
  check('nouveau compte : le lien demande aussi', n('tf_join') === 0);
  await p.click('[data-lm=tfjoinok]'); await p.waitForTimeout(1200);
  check('« Rejoindre » : on entre dans le foyer', n('tf_join') === 1 && await p.evaluate(() => localStorage.getItem('tf_foyer')) === 'f2');
  await ctx.close(); }
 { const { p, ctx, txt } = await open({ hash: '#rejoindre=ABCDE12345', rpc: { tf_join: { __err: 'invitation inconnue ou expirée' } } });
  await p.click('[data-lm=tfjoinok]'); await p.waitForSelector('nav [data-lm=tab]');
  check('invitation expirée : on reste chez soi et l’app le dit', /Invitation inconnue ou expirée/.test(await txt('body')) && await p.evaluate(() => localStorage.getItem('tf_foyer') === 'f1' && !localStorage.getItem('tf_join')));
  await ctx.close(); }
 { const { p, ctx, S, n } = await open({ hash: '#rejoindre=ABCDE12345' });
  S.coupe = true; await p.click('[data-lm=tfjoinok]'); await p.click('[data-lm=tfretry]', { trial: true });
  S.coupe = false; await p.click('[data-lm=tfretry]'); await p.waitForTimeout(1200);
  check('coupure pendant « Rejoindre » : l’invitation n’est pas perdue, Réessayer suffit', n('tf_join') === 1 && await p.evaluate(() => localStorage.getItem('tf_foyer')) === 'f2');
  await ctx.close(); }
 { const { p, ctx, n } = await open({ foyer: false });
  await p.click('.lm-has summary'); await p.fill('#tfinv', 'ABCDE-12345'); await p.click('[data-lm=tfjoin]'); await p.waitForTimeout(1000);
  check('code tapé à la main : c’est déjà un oui', n('tf_join') === 1); await ctx.close(); }

 console.log('Contenu venu des autres');
 { const rec = (id, photo) => ({ id, kind: 'recette', nom: 'Gratin ' + X, meta: X, data: { ing: { riz: 100, [X]: X }, min: X, nut: { [X]: [X, X] } }, photo, n_ajouts: 3, n_per: 3, n: 3, auteur: 'u1', auteur_nom: X, pseudo: X, cree: '2026-12-15T10:00:00Z', mine: false, added: false });
  const L = [rec('r1', XPH), rec('r2', JPG), rec('r3', 'https://exemple.fr/x.jpg')], prof = { pseudo: X, bio: X, reseaux: { instagram: X }, mine: false, total: 3, abonnes: 1, recettes: L, seances: [{ id: 's1', nom: X, meta: X, n_copies: 1 }] };
  const { p, ctx, errs } = await open({ rpc: { tf_pub_liste3: L, tf_decouvrir: L, tf_fil2: L, tf_prof_get2: prof }, data: { mxpl: { pz: { nom: 'Plat ' + X, ing: { riz: 100 }, ph: XPH, by: 'a' } } } });
  const vu = async (nom, sel) => { const r = await p.evaluate(s => ({ x: document.querySelectorAll('[data-xss]').length, im: [...document.querySelectorAll(s + ' img')].map(i => i.getAttribute('src')).filter(s => /^data:image\/jpeg|^https?:/.test(s)) }), sel); check(`${nom} : rien ne sort de la photo ni des textes, la vraie photo s’affiche`, r.x === 0 && r.im.length >= 1 && r.im.every(s => s === JPG), JSON.stringify({ x: r.x, n: r.im.length })); };
  const tap = async s => { await p.evaluate(s => document.querySelector(s)?.click(), s); await p.waitForTimeout(700); };
  await p.evaluate(() => MM.go('decouvrir')); await p.waitForTimeout(900); await vu('Découvrir', 'body');
  await p.evaluate(() => { const x = document.createElement('button'); x.dataset.rp = 'comm'; document.querySelector('#app').append(x); x.click(); }); await p.waitForTimeout(800); await vu('Classement', '#rpm');
  await tap('#rpm [data-rp=pfview]'); await vu('Profil public', '#rpm');
  await p.evaluate(() => { document.querySelector('#rpm')?.remove(); MM.go('repas'); }); await p.waitForTimeout(500);
  await p.evaluate(() => { const x = document.createElement('button'); x.dataset.rg = 'rtf'; x.dataset.v = 'livre'; document.querySelector('#app').append(x); x.click(); }); await p.waitForTimeout(500);
  await tap('[data-rp=rtab][data-v=rec], [data-rg=rtab][data-v=rec]');
  check('un plat du foyer avec une photo piégée ne sort pas non plus', await p.evaluate(() => !document.querySelector('[data-xss]')));
  check('pas d’erreur JS', !errs.length, errs.join(' | ')); await ctx.close(); }

 console.log('Repas en photo : accord avant envoi');
 { const { p, ctx, S, txt } = await open(); const photo = { name: 'r.png', mimeType: 'image/png', buffer: fs.readFileSync(path.join(ROOT, 'icons/icon-192.png')) };
  const analyser = async () => { await p.evaluate(() => { let i = document.querySelector('#mxia'); if (!i) { i = document.createElement('input'); i.type = 'file'; i.id = 'mxia'; document.body.append(i); } }); await p.setInputFiles('#mxia', photo); await p.waitForSelector('[data-mx=icrop]'); await p.click('[data-mx=icrop]'); await p.waitForTimeout(900); };
  await analyser(); let t = await txt('#mxs');
  check('première photo : l’écran nomme Anthropic et rien n’est parti', /Anthropic/.test(t) && /Claude/.test(t) && S.ia.length === 0);
  await p.click('[data-mx=iano]'); await p.waitForTimeout(300); check('« Non » : rien n’est envoyé', S.ia.length === 0);
  await analyser(); await p.click('[data-mx=iaoui]'); await p.waitForTimeout(1500);
  check('« Oui » : la photo part, l’accord est daté dans le profil', S.ia.length === 1 && !!S.doc.mxp.a.iaok?.at && /Riz/.test(await txt('#mxs')), JSON.stringify([S.ia.length, S.doc.mxp.a.iaok]));
  await p.evaluate(() => document.querySelector('#mxia')?.remove()); await analyser(); check('ensuite, on ne redemande pas', S.ia.length === 2);
  await p.evaluate(() => { const x = document.createElement('button'); x.dataset.mx = 'iaretire'; document.querySelector('#app').append(x); x.click(); }); await p.waitForTimeout(500);
  await p.evaluate(() => document.querySelector('#mxia')?.remove()); await analyser(); check('accord retiré : on redemande', S.ia.length === 2 && /Anthropic/.test(await txt('#mxs'))); await ctx.close(); }

 console.log('Essai de 14 jours (abonnement branché)');
 { const { p, ctx, n } = await open({ abo: true, rpc: { tf_essai: '2026-12-10T10:00:00Z' } });
  await p.evaluate(() => AB.essaiJours()); await p.waitForTimeout(600);
  check('la date du serveur fait foi : l’essai se termine', n('tf_essai') >= 1 && await p.evaluate(() => AB.essaiJours()) === 0 && !(await p.evaluate(() => AB.can())));
  await p.evaluate(() => localStorage.removeItem('tf_essai')); await p.clock.runFor(61e3); await p.evaluate(() => AB.essaiJours()); await p.waitForTimeout(600);
  check('effacer la copie du téléphone ne relance pas l’essai', await p.evaluate(() => AB.essaiJours()) === 0); await ctx.close(); }
 { const { p, ctx } = await open({ abo: true, rpc: { tf_essai: { __err: 'absente' } } });
  const j0 = await p.evaluate(() => AB.essaiJours()); await p.clock.setSystemTime(new Date(+NOW + 15 * 864e5));
  check('même si le serveur ne répond pas, l’essai finit', j0 === 14 && await p.evaluate(() => AB.essaiJours()) === 0); await ctx.close(); }

 console.log('Compte de démonstration pour Apple');
 { const { p, ctx, S, n } = await open({ sess: false, foyer: false });
  await p.fill('#tfmail', 'toqueforme+apple@gmail.com'); await p.click('[data-lm=tfsend]'); await p.waitForTimeout(300);
  check('cette adresse demande un mot de passe, sans e-mail', !!(await p.$('#tfpass')) && n('otp') === 0);
  await p.fill('#tfpass', 'essai'); await p.click('[data-lm=tfdemo]'); await p.waitForTimeout(800);
  check('le mot de passe ouvre la session', S.calls.some(c => c[0] === 'token' && /password/.test(c[2])) && !!(await p.$('[data-lm=tfcreate]'))); await ctx.close(); }
 { const { p, ctx, n } = await open({ sess: false, foyer: false });
  await p.fill('#tfmail', 'quelquun@exemple.fr'); await p.click('[data-lm=tfsend]'); await p.waitForTimeout(300);
  check('les autres adresses reçoivent toujours un code', n('otp') === 1 && !(await p.$('#tfpass'))); await ctx.close(); }

 console.log('Messages justes');
 for (const [nom, kcal, prot, veut] of [['2 254 kcal pour 2 080 et 47 g de protéines sur 158', 2254, 47, 0], ['calories justes mais peu de protéines', 2080, 47, 0], ['trop de calories', 2254, 158, 0], ['calories et protéines justes', 2060, 150, 1]]) {
  const jour = { e: [['x', 'l', 'Repas', 100, kcal, prot, 100, 50, {}]], w: 0, u: +NOW };
  const { p, ctx, txt } = await open({ profil: { targets: { kcal: 2080, p: 158, c: 200, f: 67 } }, data: { mxj: { a: { '2026-12-29': jour } } } }); await p.evaluate(() => MM.go('jour')); await p.waitForTimeout(500);
  const g = await p.getAttribute('.mx-hero', 'data-goal'), lu = (await txt()).replace(/\D/g, '').includes(String(kcal)); check(`${nom} : ${veut ? 'félicitations' : 'pas de félicitations'}`, lu && g === String(veut), JSON.stringify([lu, g])); await ctx.close();
 }
 { const { p, ctx, txt } = await open(); await p.evaluate(() => MM.go('repas')); await p.waitForTimeout(500); const t = (await txt()).replace(/\s+/g, ' ');
  check('le planning du lundi 28 décembre annonce jusqu’au dimanche 3 janvier', /28 déc – 3 janv/.test(t) && !/28 déc – 1/.test(t), t.slice(0, 120)); await ctx.close(); }

 console.log('Badge « Hors ligne »');
 { const { p, ctx, S } = await open(); const off = () => p.evaluate(() => document.documentElement.classList.contains('tf-off'));
  S.coupe = true; await p.evaluate(() => MM.setMany({ 'mxp.a.note': 'x' })); await p.waitForTimeout(500); const pendant = await off();
  S.coupe = false; await p.evaluate(() => Object.defineProperty(navigator, 'onLine', { get: () => false, configurable: true }));
  for (let i = 0; i < 6 && await off(); i++) { await p.clock.runFor(5000); await p.waitForTimeout(200); }
  check('il apparaît sans réseau, puis part seul, même si l’iPhone croit encore être hors ligne', pendant && !(await off()) && S.doc.mxp.a.note === 'x', JSON.stringify([pendant, await off(), S.doc.mxp.a.note])); await ctx.close(); }

 await b.close(); srv.close(); fs.rmSync(tmp, { recursive: true, force: true });
 console.log(`\n${ok} vérifications passées, ${ko} échec${ko > 1 ? 's' : ''}`); process.exit(ko ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
