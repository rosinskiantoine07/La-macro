/* Contrôles rapides du code avant publication (sans navigateur). Lancer : node tests/publication.js
   Avant l'envoi à Apple : node tests/publication.js --app-store   (refuse aussi les mentions légales à compléter) */
const fs = require('fs'), path = require('path'), ROOT = path.resolve(__dirname, '..');
let ok = 0, ko = 0; const check = (nom, vrai, info = '') => { if (vrai) { ok++; console.log('  ok  ' + nom); } else { ko++; console.log('  ÉCHEC  ' + nom + (info ? ' : ' + info : '')); } };
const lire = f => fs.readFileSync(path.join(ROOT, f), 'utf8'), js = fs.readdirSync(ROOT).filter(f => f.endsWith('.js') && !/^aliments/.test(f));
const lignes = (re, sauf = () => false) => js.flatMap(f => lire(f).split('\n').map((l, i) => [f, i + 1, l]).filter(([, , l]) => re.test(l) && !sauf(l)).map(([f, n]) => `${f}:${n}`));

console.log('Données venues des autres');
let l = lignes(/data:image\\\/jpeg;base64,(?!\[)/);
check('une photo est vérifiée en entier, pas seulement son début', !l.length, l.join(', '));
l = lignes(/src="\$\{[^}]*\bphoto\}/, x => /\bjpg\(/.test(x));
check('chaque photo de recette passe par jpg() avant d’être affichée', !l.length, l.join(', '));

console.log('Enregistrement');
// app.js (setMany) et tf_patch n'acceptent que « mx… . … » : toute autre clé est refusée en silence
const cles = js.flatMap(f => [...lire(f).matchAll(/setMany(?:\?\.)?\(\{\s*(?:\[`|\[?['"])?([A-Za-z_]\w*)(\.)?/g)].map(m => [f, m[1], m[2]])).filter(([, k]) => k !== 'await');
l = cles.filter(([, k, p]) => !/^mx[a-z]*$/.test(k) || !p).map(([f, k]) => `${f} : ${k}`);
check(`les ${cles.length} enregistrements écrivent dans un chemin accepté par le garde-fou`, cles.length > 40 && !l.length, l.join(', '));

console.log('Accords et confidentialité');
const conf = lire('confidentialite.html'), SERV = { 'openfoodfacts.org': 'Open Food Facts', 'supabase.co': 'Supabase' }, LIENS = /youtube\.com|tiktok\.com|instagram\.com|wa\.me|leclerc|carrefour\.fr|auchan\.fr|intermarche\.com|github\.io|gaia\.com|acsm\.org|ciqual\.anses\.fr/;
const hotes = [...new Set(js.flatMap(f => [...lire(f).matchAll(/https:\/\/([a-z0-9-]+(?:\.[a-z0-9-]+)+)/g)].map(m => m[1])))];
l = hotes.filter(h => !LIENS.test(h) && !Object.entries(SERV).some(([k, n]) => h.endsWith(k) && conf.includes(n)));
check('chaque service extérieur est connu et nommé dans Confidentialité', !l.length, l.join(', ') + ' (l’ajouter à la page et à SERV, ou à LIENS si c’est un simple lien)');
const mac = lire('macros.js');
check('la photo de repas ne part que d’un endroit, derrière l’accord', (mac.match(/iaCall\(\{ image/g) || []).length === 1 && /async function iaRun\(S, indice\) \{\n if \(!iaAccord\(\)\)/.test(mac));
check('Anthropic est nommé dans l’app et dans Confidentialité', /envoyée à <b>Anthropic/.test(mac) && /Anthropic/.test(conf));

console.log('Textes et prix');
const PR = [...lire('abo.js').match(/const PREVU = \{(.*)\}/)[1].matchAll(/(\w+): \[([\d.]+), ([\d.]+)\]/g)], guide = lire('ios-app/README.md'), eur = x => x.replace('.', ',') + ' €';
l = PR.filter(([, k, m, a]) => !guide.includes(`\`tf_${k}_mois\` ${eur(m)}`) || !guide.includes(`\`tf_${k}_an\` ${eur(a)}`)).map(x => x[1]);
check('le guide iPhone a les mêmes formules et prix que l’app', PR.length === 5 && !l.length && !/tf_duo/.test(guide), l.join(', '));
check('aucun mot de passe ni clé secrète dans le code', !js.some(f => /service_role|sk-ant-|sb_secret_/.test(lire(f))));
const v = lire('sw.js').match(/la-macro-v(\d+)/)?.[1], charges = [...lire('index.html').matchAll(/<script[^>]+src="([^"?/]+\.js)\?v=(\d+)"/g)];
check('les fichiers de la page existent et portent la version de sw.js', charges.length > 10 && charges.every(m => m[2] === v && fs.existsSync(path.join(ROOT, m[1]))), `sw v${v} / ${charges.filter(m => m[2] !== v).map(m => m[1] + ' v' + m[2]).join(', ')}`);

console.log('Pages légales');
const trous = fs.readdirSync(ROOT).filter(f => f.endsWith('.html')).flatMap(f => [...lire(f).matchAll(/\[À COMPLÉTER[^\]]*\]/g)].map(m => `${f} ${m[0]}`));
if (process.argv.includes('--app-store')) check('plus rien à compléter', !trous.length, '\n    ' + trous.join('\n    '));
else console.log(trous.length ? `  À FAIRE avant l’App Store : ${trous.length} champs à compléter (node tests/publication.js --app-store pour la liste)` : '  ok  plus rien à compléter');
console.log(`\n${ok} vérifications passées, ${ko} échec${ko > 1 ? 's' : ''}`); process.exit(ko ? 1 : 0);
