/* Liste en photo : bouton à côté de « Ajouter », lecture sur le téléphone, relecture puis ajout à la liste de courses.
   Lancer : node tests/note.js   (captures facultatives : node tests/note.js /dossier) */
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

const OUT = process.argv[2] || '';
let ok = 0, ko = 0; const check = (nom, vrai, info = '') => { if (vrai) { ok++; console.log('  ok  ' + nom); } else { ko++; console.log('  ÉCHEC  ' + nom + (info ? ' : ' + info : '')); } };
let DOC = { data: { mxp: { a: { name: 'Antoine', sex: 'h', age: 32, height: 180, weight: 80, ok: { v: 1, at: '2026-12-01' }, part: 'auto', targets: { kcal: 2600, p: 160, c: 300, f: 80 } } },
 mxmp: { '2026-12-14': { d: ['curry', 'wok', 'bowl'], c: 'both', l: 5, who: ['a'] } } }, rev: 1 };
const setPath = (o, p, v) => { const k = p.split('.'); let x = o; k.slice(0, -1).forEach(s => x = x[s] = x[s] && typeof x[s] === 'object' ? x[s] : {}); x[k.at(-1)] = v; };
const delPath = (o, p) => { const k = p.split('.'); let x = o; for (const s of k.slice(0, -1)) { x = x?.[s]; if (!x) return; } delete x[k.at(-1)]; };
async function fakeSupa(route) {
 const u = new URL(route.request().url()), f = u.pathname.split('/').pop(), b = route.request().postDataJSON?.() || {};
 const json = (v, s = 200) => route.fulfill({ status: s, contentType: 'application/json', body: JSON.stringify(v) });
 if (u.pathname.includes('/auth/v1/')) return json({ access_token: 'x', refresh_token: 'y', expires_in: 3600, user: { email: 't@e.fr' }, external: {} });
 if (f === 'tf_my_foyers') return json([{ foyer_id: 'f1', nom: 'Test' }]);
 if (f === 'tf_get') return json({ data: DOC.data, rev: DOC.rev });
 if (f === 'tf_patch') { (b.p_ops || []).forEach(o => o.d ? delPath(DOC.data, o.p) : setPath(DOC.data, o.p, o.v)); DOC.rev++; return json(DOC.rev); }
 return json(null);
}
(async () => {
 await new Promise(r => srv.listen(0, '127.0.0.1', r));
 const URL0 = `https://localhost:${srv.address().port}/index.html`;
 const b = await pw.chromium.launch({ executablePath: chrome, args: ['--ignore-certificate-errors'] });
 const ctx = await b.newContext({ ignoreHTTPSErrors: true, viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, serviceWorkers: 'block', locale: 'fr-FR', colorScheme: process.env.SOMBRE ? 'dark' : 'light' });
 await ctx.route(/supabase\.co/, fakeSupa); await ctx.route(/openfoodfacts|jsdelivr/, r => r.abort());
 await ctx.addInitScript(() => { localStorage.setItem('tf_crsm', '1'); localStorage.setItem('tf_sess', JSON.stringify({ at: 'x', rt: 'y', exp: Date.now() + 864e5, email: 't@e.fr' })); localStorage.setItem('tf_foyer', 'f1'); localStorage.setItem('mx:me', 'a'); localStorage.setItem('tf_tuto.a', '1'); localStorage.setItem('lm_tab', 'courses'); });
 const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
 await p.clock.setSystemTime(new Date('2026-12-15T12:30:00'));
 await p.goto(URL0); await p.waitForSelector('nav [data-lm=tab]', { timeout: 15000 }); await p.waitForTimeout(800);
 const shot = async n => { await p.waitForTimeout(350); if (OUT) await p.screenshot({ path: `${OUT}/${n}.png` }); };
 const nIt = () => p.evaluate(() => RP.liste().items.length);
 const avant = await nIt();
 check('bouton photo à côté du micro', !!(await p.$('.tf-addli [data-tk=note]')));
 const w = await p.$eval('#rpadd', e => e.getBoundingClientRect().width); check('case « Ajouter » encore assez large', w >= 130, w);
 await p.evaluate(() => { document.querySelector('.tf-crsm').open = false; }); await shot('1-liste'); if (OUT) await p.locator('.tf-addli').screenshot({ path: OUT + '/1-case.png' });
 // texte : puces, titre, quantités, lignes illisibles, doublons, mots mal lus
 const A = await p.evaluate(() => TK.articles('Liste de courses :\n- Lait\n• 6 œufs\n[ ] pommes de terre 2 kg\n1. Beurre\n~~ |\n4 7 12\nlait\nsopalin, café et chips'));
 const noms = A.map(x => x.n);
 check('puces, cases et numéros retirés', ['Lait', 'Œufs', 'Pommes de terre', 'Beurre'].every(n => noms.includes(n)), noms.join(' | '));
 check('titre et lignes illisibles ignorés, pas de doublon', !noms.some(n => /liste|courses|\d/i.test(n)) && noms.filter(n => n === 'Lait').length === 1, noms.join(' | '));
 check('quantités gardées', A.find(x => x.n === 'Œufs')?.q === '6' && /2 ?kg/.test(A.find(x => x.n === 'Pommes de terre')?.q), JSON.stringify(A));
 const lu = t => p.evaluate(t => TK.articles(t).map(x => x.q ? `${x.n}|${x.q}` : x.n).join(' / '), t);
 const mots = ['Poivre', 'Couches', 'Produit vaisselle', 'Sacs poubelle', 'Gel douche', 'Papier cuisson', 'Film étirable', 'Terreau', 'Kiri', 'Paic', 'Nuoc mam'];
 const g = await lu(mots.join('\n')); check('les mots lus ne sont jamais remplacés ni coupés', g === mots.join(' / '), g);
 for (const [t, v] of [['pommes de terre 2,5 kg', 'Pommes de terre|2,5 kg'], ['coca 1,5 l', 'Coca|1,5 l'], ['eau 6x1,5L', 'Eau|6x1,5L'], ['oeufs x6', 'Oeufs|x6'], ['x2 pain', 'Pain|x2'], ['6x yaourts', 'Yaourts|6x'], ['Lait (x2)', 'Lait|x2'],
  ['farine T55 1 kg', 'Farine T55|1 kg'], ['jambon 4 tranches', 'Jambon|4 tranches'], ['café 2 paquets', 'Café|2 paquets'], ['beurre 250 g doux', 'Beurre 250 g doux'], ['sel et poivre', 'Sel / Poivre'], ['Pour ce soir :', ''], ['ne pas oublier le lait', 'Lait']]) {
  const r = await lu(t); check(`« ${t} » → ${v || 'ignoré'}`, r === v, r); }
 const tape = await p.evaluate(() => JSON.stringify(RP.decoupe('pommes de terre 2,5 kg'))); check('au clavier, « 2,5 kg » reste un seul article', tape === '[{"n":"Pommes de terre","q":"2,5 kg"}]', tape);
 check('plusieurs sur une ligne séparés', ['Sopalin', 'Café', 'Chips'].every(n => noms.includes(n)), noms.join(' | '));
 // vraie lecture d'une photo (texte imprimé) par le lecteur de l'app
 const png = await p.evaluate(() => { const c = document.createElement('canvas'); c.width = 900; c.height = 900; const g = c.getContext('2d'); g.fillStyle = '#f4f1ea'; g.fillRect(0, 0, 900, 900); g.fillStyle = '#223'; g.font = '60px Arial';
  ['Courses', '- moutarde', '- 6 bananes', '- farine 1 kg', '- papier toilette', '- jus d’orange'].forEach((t, i) => g.fillText(t, 90, 130 + i * 130)); return c.toDataURL('image/png').split(',')[1]; });
 await p.click('[data-tk=note]'); await shot('2-photo');
 check('feuille « Liste en photo »', !!(await p.$('#ntm #ntimg')));
 await p.setInputFiles('#ntimg', { name: 'n.png', mimeType: 'image/png', buffer: Buffer.from(png, 'base64') });
 await p.waitForSelector('#ntm .tf-ntl li', { timeout: 90000 }); await shot('3-verifier');
 const lus = await p.$$eval('#ntm [data-ntn]', L => L.map(x => x.value));
 check('photo lue : les 5 articles', lus.length === 5 && /Moutarde/.test(lus.join()) && /Papier toilette/.test(lus.join()), lus.join(' | '));
 check('rien ajouté avant validation', await nIt() === avant);
 await p.uncheck('#ntm [data-nt="0"]'); await p.fill('#ntm [data-ntn="1"]', 'Bananes bio');
 check('bouton à jour', (await p.textContent('#ntm [data-tk=nok]')).includes('4'));
 await p.click('#ntm [data-tk=nok]'); await p.waitForTimeout(500);
 const apres = await p.evaluate(() => RP.liste().items.map(x => x.n));
 check('articles dans la liste, corrigés, sans le décoché', apres.length === avant + 4 && apres.includes('Bananes bio') && !apres.includes('Moutarde'), apres.join(' | '));
 check('message avec Annuler', /Annuler/.test(await p.textContent('body'))); await shot('4-liste-apres');
 // texte collé, illisible, fermeture
 await p.click('[data-tk=note]'); await p.fill('#nttxt', '123 456'); await p.click('#ntm [data-tk=ntxt]');
 check('rien de lisible : message clair', /aucun article/i.test(await p.textContent('#ntm')));
 await p.fill('#nttxt', 'cornichons'); await p.click('#ntm [data-tk=ntxt]'); check('texte collé vérifiable', (await p.$$('#ntm .tf-ntl li')).length === 1);
 await p.click('#ntm [data-tk=nok]'); await p.waitForTimeout(300);
 await p.click('[data-tk=note]'); await p.fill('#nttxt', 'cornichons'); await p.click('#ntm [data-tk=ntxt]'); await p.click('#ntm [data-tk=nok]'); await p.waitForTimeout(300);
 check('doublon : « Déjà sur la liste », pas « Ajouté »', /Déjà sur la liste : Cornichons/.test(await p.textContent('body')));
 await p.click('[data-tk=note]');
 await p.keyboard.press('Escape'); check('fermer', !(await p.$('#ntm')));
 check('aucune erreur JavaScript', !errs.length, errs.join(' | '));
 console.log(`\n${ok} ok, ${ko} en échec`); await b.close(); srv.close(); process.exit(ko ? 1 : 0);
})();
