/* Repas écrit en une phrase (phrase.js), avec la vraie base d'aliments de l'app. Lancer : node tests/phrase.js [-v] */
global.window = {};
const fs = require('fs'), path = require('path'), R = path.join(__dirname, '..');
for (const f of ['aliments.js', 'phrase.js', 'aliments-ciqual.js', 'aliments-marques.js']) require(path.join(R, f));
const macros = fs.readFileSync(path.join(R, 'macros.js'), 'utf8');
const norm = s => String(s || '').replace(/œ/gi, 'oe').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const dCat = () => '';
const debut = macros.indexOf('const BASE'), BASE = eval(macros.slice(debut, macros.indexOf('\nfunction dCat', debut)).replace('const BASE =', '') .replace(/;\s*$/, ''));
const src = {
  base: BASE.filter(f => !f.hide || /^(Vin rouge|Bière)$/.test(f.name)),
  ciqual: window.CIQUAL.map(([code, name, kcal, p, c, f, serving, servingLabel, syn]) => ({ id: 'cq' + code, name, syn, per100: { kcal, p, c, f }, serving: serving || 0, servingLabel: servingLabel || '' })),
  marques: window.MARQUES.map(([code, name, brand, kcal, p, c, f, serving]) => ({ id: 'mq' + code, name, brand, per100: { kcal, p, c, f }, serving: serving || 0 }))
};
/* phrase → aliments attendus, dans l'ordre. « ? » = non reconnu, on demande. Un nom seul se compare au début ; « 110 Œuf » vérifie aussi les grammes. */
const CAS = require('./phrase-cas.json');
let ko = 0;
for (const [t, attendu] of CAS) {
  const lu = window.PH.lire(t, src).items.map(x => x.food ? `${x.g} ${x.food.name}` : `? ${x.txt}`);
  const ok = lu.length === attendu.length && attendu.every((a, i) => a === '?' ? lu[i].startsWith('?') : /^\d/.test(a) ? lu[i].startsWith(a) : lu[i].replace(/^\d+ /, '').startsWith(a));
  if (!ok) ko++;
  if (!ok || process.argv[2] === '-v') console.log(ok ? 'ok   ' : 'ÉCHEC', t, '→', lu.join(' | '));
}
console.log(ko ? `${ko} en échec sur ${CAS.length}` : `phrase : ${CAS.length} phrases, tout passe`); process.exit(ko ? 1 : 0);
