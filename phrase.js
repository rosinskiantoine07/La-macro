/* Toque & Forme : écrire son repas en une phrase (« 150 g de riz, 2 œufs et une banane »).
   Tout se fait sur le téléphone, avec la base d'aliments de l'app : pas d'IA, rien n'est envoyé.
   window.PH.lire(texte, sources) -> { meal, items: [{ cle, food, alts, g }], rates: [] } ; rien n'est ajouté ici. */
(() => {
const nrm = t => String(t || '').toLowerCase().replace(/œ/g, 'oe').replace(/æ/g, 'ae').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .replace(/(\d+)\s*%/g, '$1pc').replace(/(\d),(\d)/g, '$1.$2').replace(/½/g, ' 0.5 ').replace(/¼/g, ' 0.25 ').replace(/\b1\s*\/\s*2\b/g, '0.5').replace(/[^a-z0-9.]+/g, ' ').replace(/\.(?!\d)/g, ' ').replace(/\s+/g, ' ').trim();
const NB = { un: 1, une: 1, deux: 2, trois: 3, quatre: 4, cinq: 5, six: 6, sept: 7, huit: 8, neuf: 9, dix: 10, douze: 12, demi: 0.5, demie: 0.5 };
/* unités : [motif, grammes par défaut, mot cherché dans la portion de l'aliment] ; les poids et volumes n'ont pas de mot */
const UNITS = [
  ['kg|kilos?', 1000], ['g|gr|grammes?', 1], ['ml', 1], ['cl', 10], ['l|litres?', 1000],
  ['cuill?eres? a soupe|c a soupe|c a s|cas|cs', 15, 'soupe'], ['cuill?eres? a cafe|c a cafe|c a c|cac|cc', 5, 'cafe'], ['cuill?eres?', 15, 'soupe'],
  ['tranches?', 30, 'tranche'], ['verres?', 200, 'verre'], ['bols?', 250, 'bol'], ['pots?', 125, 'pot'], ['poignees?', 30, 'poignee'], ['carres?|carreaux?', 10, 'carreau'],
  ['boules?', 60, 'boule'], ['canettes?', 330, 'canette'], ['bouteilles?', 500, 'bouteille'], ['parts?', 120, 'part'], ['assiettes?', 350, 'assiette'], ['tasses?', 150, 'tasse'],
  ['boites?', 120, 'boite'], ['doses?', 30, 'dose'], ['portions?', 0, 'portion'], ['morceaux?', 10, 'morceau'], ['filets?', 0, 'filet'], ['paves?', 0, 'pave']
].map(([re, g, mot]) => ({ re, g, mot, poids: !mot }));
const UALT = UNITS.map(u => u.re).join('|');
const uniteDe = w => UNITS.find(u => new RegExp(`^(?:${u.re})$`).test(w));
const NUM = `\\d+(?:\\.\\d+)?|(?:${Object.keys(NB).join('|')})(?![a-z])`;
const val = s => NB[s] ?? parseFloat(s);
/* Les mots courants vont vers l'aliment qu'on mange vraiment (cuit) */
const DEF = {
  'poulet': 'Blanc de poulet cuit', 'blanc de poulet': 'Blanc de poulet cuit', 'filet de poulet': 'Blanc de poulet cuit', 'dinde': 'Escalope de dinde cuite', 'escalope de dinde': 'Escalope de dinde cuite',
  'riz': 'Riz blanc cuit', 'riz blanc': 'Riz blanc cuit', 'riz complet': 'Riz complet cuit', 'riz basmati': 'Riz basmati cuit', 'pate': 'Pâtes cuites', 'semoule': 'Semoule cuite', 'quinoa': 'Quinoa cuit', 'lentille': 'Lentilles cuites',
  'pomme de terre': 'Pommes de terre cuites', 'patate': 'Pommes de terre cuites', 'patate douce': 'Patate douce cuite', 'pois chiche': 'Pois chiches cuits',
  'oeuf': 'Œuf entier', 'steak': 'Steak haché 5 % cuit', 'steak hache': 'Steak haché 5 % cuit', 'saumon': 'Saumon cuit', 'cabillaud': 'Cabillaud cuit', 'thon': 'Thon au naturel égoutté', 'crevette': 'Crevettes cuites', 'jambon': 'Jambon blanc',
  'pain': 'Baguette', 'lait': 'Lait demi-écrémé', 'yaourt': 'Yaourt nature', 'skyr': 'Skyr nature', 'fromage blanc': 'Fromage blanc 0 %', 'fromage': 'Emmental', 'huile': 'Huile d’olive', 'cafe': 'Café noir', 'whey': 'Whey (protéine en poudre)',
  'brocoli': 'Brocoli cuit', 'haricot vert': 'Haricots verts', 'salade': 'Salade verte', 'compote': 'Compote sans sucre ajouté', 'avoine': 'Flocons d’avoine', 'flocon d avoine': 'Flocons d’avoine',
  'grec': 'Kebab complet (sandwich)', 'kebab': 'Kebab complet (sandwich)', 'frite': 'Frites au four', 'puree': 'Purée de pommes de terre',
  'vin': 'Vin rouge', 'vin rouge': 'Vin rouge', 'biere': 'Bière', 'coca': 'Soda sucré', 'pizza': 'Pizza margherita', 'chocolat': 'Chocolat noir 70 %', 'amande': 'Amandes', 'noix': 'Noix', 'banane': 'Banane', 'pomme': 'Pomme'
};
const VIDES = new Set('de du des d la le les l au aux a en'.split(' '));
const sing = w => w.length > 3 ? w.replace(/[sx]$/, '') : w;
const toks = t => nrm(t).split(' ').filter(w => w && !VIDES.has(w)).map(sing);
const defDe = name => { const k = toks(name).join(' '); for (const [a, b] of Object.entries(DEF)) if (toks(a).join(' ') === k) return b; };

/* « ce midi j'ai mangé … » : le repas est pris dans la phrase */
const REPAS = [['b', /\b(?:au |ce )?(?:petit[- ]d[ée]j(?:euner)?|matin)\b/i], ['s', /\ben collation\b|\bau go[uû]ter\b/i], ['l', /\b(?:ce|à|a) midi\b|\bau d[ée]jeuner\b/i], ['d', /\bce soir\b|\bau d[îi]ner\b/i]];
function couper(texte) {
  let t = ' ' + String(texte || '') + ' ', meal = '';
  for (const [k, re] of REPAS) if (re.test(t)) { meal = meal || k; t = t.replace(re, ' '); }
  t = t.replace(/(?<![\p{L}])j['’]ai (?:mang[ée]|pris|bu)(?![\p{L}])/giu, ' ').replace(/(\d+)\s+et\s+demie?(?![\p{L}])/giu, (m, n) => n + '.5');
  const gros = t.split(/\n|;|\+|(?<!\d),|,(?!\d)|\.(?=\s|$)|(?<![\p{L}])(?:et|avec|puis|ensuite|ainsi que)(?![\p{L}])/iu).map(nrm).filter(Boolean);
  // « 200g de riz 2 oeufs » ou « poulet 180g riz 150g » : sans virgule, on coupe aux quantités
  const segs = [], Q = new RegExp(`(?<=^| )(?:(?:\\d+(?:\\.\\d+)?) ?(?:${UALT})(?= |$)|\\d+(?:\\.\\d+)?(?= [a-z])|(?:${Object.keys(NB).join('|')})(?= [a-z]))`, 'g');
  for (const s of gros) {
    const q = [...s.matchAll(Q)].filter(m => !/(?:^| )(?:un|une) $/.test(s.slice(0, m.index))); // « un demi avocat » : une seule quantité
    if (q.length < 2) { segs.push(s); continue; }
    const coupes = q[0].index === 0 ? q.slice(1).map(m => m.index) : q.map(m => m.index + m[0].length);
    let d = 0; for (const c of coupes) { segs.push(s.slice(d, c).trim()); d = c; } segs.push(s.slice(d).trim());
  }
  return { meal, segs: segs.filter(s => /[a-z]{2}/.test(s)) };
}
function quantite(s) {
  let m, q = null, u = null, name = s;
  s = s.replace(/^(un|une) (demie?)(?= )/, '$2');
  if ((m = s.match(new RegExp(`^(${NUM}) ?(?:(${UALT})(?= |$))? *(?:de |d )?(.*)$`))) && (m[2] || /^(\d|.*? )/.test(s))) { q = val(m[1]); u = m[2] ? uniteDe(m[2]) : null; name = m[3]; }
  else if ((m = s.match(new RegExp(`^(.*?) (\\d+(?:\\.\\d+)?) ?(${UALT})$`)))) { name = m[1]; q = +m[2]; u = uniteDe(m[3]); }
  else if ((m = s.match(/^(.*?) x ?(\d+)$/))) { name = m[1]; q = +m[2]; }
  name = name.replace(/^(?:(?:du|de|des|d|la|le|les|l) )+/, '').trim();
  // « pavé de saumon » = un pavé ; « verre de lait » = un verre
  if (q == null && (m = name.match(new RegExp(`^(${UALT}) (?:de |d )(.+)$`)))) { q = 1; u = uniteDe(m[1]); name = m[2]; }
  // « un filet de poulet » reste un aliment si la quantité a tout mangé
  if (!name && u) { name = u.mot || ''; u = null; }
  return { q, u, name };
}
function grammes(food, q, u) {
  const sv = +food.serving || 0, lab = nrm(food.servingLabel).replace(/s\b/g, '');
  const n = food.servingLabel?.trim().match(/^(½|\d+\/\d+|\d+)/)?.[1], par = n === '½' ? 0.5 : n?.includes('/') ? n.split('/')[0] / n.split('/')[1] : +n || 1;
  if (q == null) return sv || 100;
  if (u?.poids) return q * u.g;
  if (u) return q * (sv && (lab.includes(u.mot) || (u.mot === 'carreau' && lab.includes('carre'))) ? sv / par : u.g || sv || 150);
  if (q >= 20) return q; // « 150 poulet » : des grammes
  return q * (sv ? sv / par : 100);
}
/* src = { mine: [...], base: [...], ciqual: [...], marques: [...] } */
function chercher(name, src) {
  const T = toks(name); if (!T.length) return [];
  const cru = T.some(t => /^crue?$/.test(t)), out = [];
  ['mine', 'base', 'ciqual', 'marques'].forEach((k, r) => (src[k] || []).forEach(f => {
    const W = toks(f.name + ' ' + (f.brand || '')), syn = f.syn ? toks(f.syn) : [];
    const ok = t => w => w === t || (t.length >= 4 && w.startsWith(t));
    if (!T.every(t => W.some(ok(t)) || syn.some(ok(t)))) return;
    const n = toks(f.name);
    out.push({ f, k: [n.join(' ') === T.join(' ') ? 0 : 1, !n[0]?.startsWith(T[0]) ? 1 : 0, r, !cru && n.some(w => /^crue?$/.test(w)) ? 1 : 0, n.length, f.name.length] });
  }));
  out.sort((a, b) => { for (let i = 0; i < a.k.length; i++) if (a.k[i] !== b.k[i]) return a.k[i] - b.k[i]; return 0; });
  const vus = new Set(), L = [];
  for (const { f } of out) { const c = nrm(f.name + ' ' + (f.brand || '')); if (vus.has(c)) continue; vus.add(c); L.push(f); if (L.length >= 6) break; }
  const d = !cru && defDe(name), fd = d && (src.base || []).find(f => f.name === d);
  if (fd) return [fd, ...L.filter(f => f.name !== fd.name)].slice(0, 6);
  return L;
}
/* Un mot du repas et un mot du nom : les mêmes, au début près ou à une lettre près */
const proche = (a, b) => a === b || (a.length >= 4 && b.length >= 4 && (a.startsWith(b) || b.startsWith(a))) || (a.length >= 5 && b.length >= 5 && Math.abs(a.length - b.length) < 2 && (a.slice(1) === b.slice(1) || a.slice(0, -1) === b.slice(0, -1)));
const couvre = (name, f) => { const W = toks(`${f.name} ${f.syn || ''}`); return toks(name).every(t => W.some(w => proche(t, w))); };
function exact(name, src) {
  let L = chercher(name, src);
  if (!L.length) { const c = window.MATCH?.corrige?.(name, () => [...(src.base || []), ...(src.mine || [])].map(f => f.name), 'ph' + (src.mine || []).length); if (c) L = chercher(c, src); }
  return L;
}
function trouver(name, src) {
  let L = exact(name, src);
  // le plus proche n'est gardé que s'il explique tous les mots : sinon « poulet riz sauce soja » devenait des boulets
  if (!L.length) { const m = window.MATCH?.best?.(name, src.base || []); if (m && m.s >= 0.75 && couvre(name, m.f)) L = [m.f]; }
  return L;
}
/* Plusieurs aliments collés (« cordon bleu purée », « grec frites ») : à chaque fois le plus long début connu */
function decoller(name, src) {
  const W = name.split(' ').filter(Boolean), sur = { mine: src.mine, base: src.base }, out = [];
  for (let i = 0; i < W.length;) {
    if (VIDES.has(W[i]) || W[i] === 'maison') { i++; continue; }
    let j = W.length, L = [];
    for (; j > i; j--) { const part = W.slice(i, j).join(' '); if (VIDES.has(W[j - 1])) continue;
      const T = toks(part), dt = defDe(part);
      // plusieurs mots ne font un seul aliment que si son nom commence par eux (« poulet riz » reste deux aliments)
      L = chercher(part, sur).filter(f => T.length < 2 || f.name === dt || T.every((t, k) => proche(t, toks(f.name)[k] || ''))); if (L.length) break; }
    if (L.length) { out.push({ name: W.slice(i, j).join(' '), alts: L }); i = j; } else out.push({ name: W[i++], alts: [] });
  }
  return out.filter(x => x.alts.length).length > 1 || (out.length > 1 && out[0].alts.length) ? out : [];
}
function lire(texte, src) {
  const { meal, segs } = couper(texte), items = [], rates = [], vu = {};
  const ajouter = (cle, q, u, alts) => {
    vu[cle] = (vu[cle] || 0) + 1;
    items.push({ cle: cle + '#' + vu[cle], q, u, food: alts[0], alts, g: Math.round(grammes(alts[0], q, u)), dit: q != null });
  };
  for (const s of segs) {
    let { q, u, name } = quantite(s); if (!name) continue;
    let alts = exact(name, src);
    // « pavé de saumon », « filet de cabillaud » : le mot d'unité fait peut-être partie du nom
    if (!alts.length && u?.mot) alts = exact(u.mot + ' ' + name, src);
    const morceaux = alts.length ? [] : decoller(name, src);
    if (morceaux.length) { morceaux.forEach((m, i) => m.alts.length ? ajouter(i ? s + ' ' + m.name : s, i ? null : q, i ? null : u, m.alts) : rates.push(m.name)); continue; }
    if (!alts.length) alts = trouver(name, src);
    if (!alts.length) { rates.push(name); continue; }
    ajouter(s, q, u, alts);
  }
  return { meal, items, rates };
}
/* Dans la recherche : ce texte ressemble-t-il à un repas entier ? */
const ressemble = t => { const { segs } = couper(t); return segs.length > 1 || (segs.length === 1 && quantite(segs[0]).q != null && !!quantite(segs[0]).name); };
window.PH = { lire, grammes, ressemble, couper, quantite };
})();
