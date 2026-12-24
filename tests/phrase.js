/* Repas écrit en une phrase (phrase.js). Lancer : node tests/phrase.js */
global.window = {};
require('../aliments.js'); require('../phrase.js');
const base = window.ALIM.map(([name, kcal, p, c, f, serving, servingLabel]) => ({ id: name, name, per100: { kcal, p, c, f }, serving, servingLabel, base: true }))
  .concat([['Blanc de poulet cuit', 120, '1 filet'], ['Riz blanc cuit', 150, '1 portion'], ['Œuf entier', 55, '1 œuf'], ['Banane', 120, '1 banane'], ['Avocat', 80, '½ avocat'], ['Jambon blanc', 40, '1 tranche']].map(([name, serving, servingLabel]) => ({ id: name, name, per100: { kcal: 100, p: 1, c: 1, f: 1 }, serving, servingLabel, base: true })));
const lu = t => window.PH.lire(t, { base }).items.map(x => `${x.g} ${x.food.name}`).join(', ');
let ko = 0;
for (const [t, v] of [
  ['180 g de poulet, 150 g de riz', '180 Blanc de poulet cuit, 150 Riz blanc cuit'],
  ['poulet 180g riz 150g', '180 Blanc de poulet cuit, 150 Riz blanc cuit'],
  ['2 oeufs et une banane', '110 Œuf entier, 120 Banane'],
  ['j’ai mangé un demi avocat + 2 tranches de jambon', '80 Avocat, 80 Jambon blanc'],
  ['pavé de saumon', '125 Saumon cuit'],
  ['un grec frites', '350 Kebab complet (sandwich), 150 Frites au four'],
  ['cordon bleu purée', '100 Cordon bleu, 200 Purée de pommes de terre']
]) if (lu(t) !== v) { ko++; console.log('ÉCHEC', t, '→', lu(t)); }
console.log(ko ? `${ko} en échec` : 'phrase : tout passe'); process.exit(ko ? 1 : 0);
