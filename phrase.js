/* Toque & Forme : écrire son repas en une phrase (« 150 g de riz, 2 œufs et une banane »).
   Tout se fait sur le téléphone, avec la base d'aliments de l'app : pas d'IA, rien n'est envoyé.
   window.PH.lire(texte, sources) -> { meal, items: [{ cle, food, alts, g }], rates: [] } ; rien n'est ajouté ici. */
(() => {
const nrm = t => String(t || '').toLowerCase().replace(/œ/g, 'oe').replace(/æ/g, 'ae').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .replace(/(\d+)\s*%/g, '$1pc').replace(/(\d),(\d)/g, '$1.$2').replace(/½/g, ' 0.5 ').replace(/¼/g, ' 0.25 ').replace(/\b1\s*\/\s*2\b/g, '0.5').replace(/[^a-z0-9.]+/g, ' ').replace(/\b(?:4|quatre) (fromages|quarts)\b/g, '4$1').replace(/\.(?!\d)/g, ' ').replace(/\s+/g, ' ').trim();
const NB = { un: 1, une: 1, deux: 2, trois: 3, quatre: 4, cinq: 5, six: 6, sept: 7, huit: 8, neuf: 9, dix: 10, douze: 12, demi: 0.5, demie: 0.5 };
/* unités : [motif, grammes par défaut, mot cherché dans la portion de l'aliment] ; les poids et volumes n'ont pas de mot */
const UNITS = [
  ['kg|kilos?', 1000], ['g|gr|grammes?', 1], ['ml', 1], ['cl', 10], ['l|litres?', 1000],
  ['cuill?eres? a soupe|c a soupe|c a s|cas|cs', 15, 'soupe'], ['cuill?eres? a cafe|c a cafe|c a c|cac|cc', 5, 'cafe'], ['cuill?eres?', 15, 'soupe'],
  ['tranches?', 30, 'tranche'], ['verres?', 200, 'verre'], ['bols?', 250, 'bol'], ['pots?', 125, 'pot'], ['poignees?', 30, 'poignee'], ['carres?|carreaux?', 10, 'carreau'],
  ['boules?', 60, 'boule'], ['louches?', 150, 'louche'], ['canettes?', 330, 'canette'], ['bouteilles?', 500, 'bouteille'], ['parts?', 120, 'part'], ['assiettes?', 350, 'assiette'], ['tasses?', 150, 'tasse'],
  ['boites?', 120, 'boite'], ['doses?', 30, 'dose'], ['portions?', 0, 'portion'], ['morceaux?', 10, 'morceau'], ['filets?', 0, 'filet'], ['paves?', 0, 'pave']
].map(([re, g, mot]) => ({ re, g, mot, poids: !mot }));
const UALT = UNITS.map(u => u.re).join('|');
const uniteDe = w => UNITS.find(u => new RegExp(`^(?:${u.re})$`).test(w));
const NUM = `\\d+(?:\\.\\d+)?|(?:${Object.keys(NB).join('|')})(?![a-z])`;
const val = s => NB[s] ?? parseFloat(s);
/* Les mots courants vont vers l'aliment qu'on mange vraiment (cuit) */
const DEF = {
  'legume': 'Poêlée de légumes surgelée', 'nugget': 'Nuggets de poulet',
  'poulet': 'Blanc de poulet cuit', 'blanc de poulet': 'Blanc de poulet cuit', 'filet de poulet': 'Blanc de poulet cuit', 'dinde': 'Escalope de dinde cuite', 'escalope de dinde': 'Escalope de dinde cuite',
  'riz': 'Riz blanc cuit', 'riz blanc': 'Riz blanc cuit', 'riz complet': 'Riz complet cuit', 'riz basmati': 'Riz basmati cuit', 'pate': 'Pâtes cuites', 'semoule': 'Semoule cuite', 'quinoa': 'Quinoa cuit', 'lentille': 'Lentilles cuites',
  'pomme de terre': 'Pommes de terre cuites', 'patate': 'Pommes de terre cuites', 'patate douce': 'Patate douce cuite', 'pois chiche': 'Pois chiches cuits',
  'oeuf': 'Œuf entier', 'steak': 'Steak haché 5 % cuit', 'steak hache': 'Steak haché 5 % cuit', 'saumon': 'Saumon cuit', 'cabillaud': 'Cabillaud cuit', 'thon': 'Thon au naturel égoutté', 'crevette': 'Crevettes cuites', 'jambon': 'Jambon blanc',
  'pain': 'Baguette', 'lait': 'Lait demi-écrémé', 'yaourt': 'Yaourt nature', 'skyr': 'Skyr nature', 'fromage blanc': 'Fromage blanc 0 %', 'fromage': 'Emmental', 'huile': 'Huile d’olive', 'cafe': 'Café noir', 'whey': 'Whey (protéine en poudre)',
  'brocoli': 'Brocoli cuit', 'haricot vert': 'Haricots verts', 'salade': 'Salade verte', 'compote': 'Compote sans sucre ajouté', 'avoine': 'Flocons d’avoine', 'flocon d avoine': 'Flocons d’avoine',
  'grec': 'Kebab complet (sandwich)', 'kebab': 'Kebab complet (sandwich)', 'frite': 'Frites au four', 'puree': 'Purée de pommes de terre',
  'sarrasin': 'Galette de blé noir', 'crepe sarrasin': 'Galette de blé noir', 'galette sarrasin': 'Galette de blé noir', 'galette de sarrasin': 'Galette de blé noir', 'ble noir': 'Galette de blé noir', 'crepe': 'Crêpe',
  'creme fraiche': 'Crème fraîche épaisse 30 %', 'cheddar': 'Cheddar', 'gruyere': 'Gruyère râpé', 'emmental': 'Emmental', 'mozzarella': 'Mozzarella', 'mozza': 'Mozzarella', 'parmesan': 'Parmesan', 'chevre': 'Chèvre (bûche)',
  'tomate': 'Tomate', 'carotte': 'Carottes', 'courgette': 'Courgette', 'concombre': 'Concombre', 'avocat': 'Avocat', 'orange': 'Orange', 'kiwi': 'Kiwi', 'fraise': 'Fraises', 'eau': 'Eau minérale', 'jus d orange': 'Jus d’orange',
  'pain complet': 'Pain complet', 'pain de mie': 'Pain de mie', 'cereale': 'Corn flakes', 'muesli': 'Muesli', 'mayo': 'Mayonnaise', 'ketchup': 'Ketchup', 'lardon': 'Lardons fumés crus', 'saucisse': 'Saucisse de Toulouse cuite',
  'pate complete': 'Pâtes complètes cuites', 'viande hachee': 'Steak haché 5 % cuit', 'boeuf hache': 'Steak haché 5 % cuit', 'escalope': 'Escalope de dinde cuite', 'escalope de poulet': 'Blanc de poulet cuit', 'glace': 'Glace vanille', 'galette de riz': 'Galette de riz',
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
  t = t.replace(/(?<![\p{L}])j['’]ai (?:mang[ée]|pris|bu)(?![\p{L}])/giu, ' ').replace(/(\d+)\s+et\s+demie?(?![\p{L}])/giu, (m, n) => n + '.5')
    .replace(/(?<![\p{L}])(?:un (?:petit )?peu (?:de |d['’])|quelques )/giu, ' ').replace(/(?<![\p{L}])une dizaine (?:de |d['’])/giu, '10 ').replace(/(?<![\p{L}])une douzaine (?:de |d['’])/giu, '12 ');
  t = t.replace(/(?<![\p{L}])(?:une |1 )?omelette (?:de |à |a |aux )?(?=(?:\d+|deux|trois|quatre) (?:œ|oe)ufs?)/giu, ' ')
    .replace(/(?<![\p{L}])(?:(\d+|une?|deux|trois|quatre|des) )?tartines? (?:de |d['’]|au |à la )(?=\p{L})/giu, (m, n) => `, ${!n ? 1 : n.toLowerCase() === 'des' ? 2 : NB[n.toLowerCase()] || n} tranches de pain , `);
  const gros = t.split(/\n|;|\+|&|\/(?!\s*\d)|(?<!\d),|,(?!\d)|\.(?=\s|$)|(?<![\p{L}])(?:et|avec|puis|ensuite|ainsi que|plus)(?![\p{L}])/iu)
    .map(x => nrm(x).replace(/(\d)(?=[a-oq-z]|p(?!c))(?!fromages|quarts)/g, '$1 ').replace(/(^| )(?:un|une) (?=demie?( |$))/g, '$1')).filter(Boolean);
  // chaque quantité (« 2 », « une », « 180 g ») ouvre un aliment, sauf un poids écrit après le nom (« poulet 180 g »)
  const Q = new RegExp(`(^| )(${NUM})(?: ?(${UALT}))?(?= |$)`, 'g'), segs = [];
  for (const s of gros) {
    let cur = { q: null, u: null, mots: '' }, d = 0;
    const fin = () => { if (cur.mots || cur.q != null) segs.push({ ...cur, s: `${cur.q ?? ''} ${cur.mots}`.trim() }); cur = { q: null, u: null, mots: '' }; };
    const mots = x => { cur.mots = `${cur.mots} ${x}`.trim(); };
    for (const m of s.matchAll(Q)) {
      mots(s.slice(d, m.index).trim()); d = m.index + m[0].length;
      const q = val(m[2]), u = m[3] ? uniteDe(m[3]) : null, reste = s.slice(d).trim();
      const nomAvant = /[a-z]{2}/.test(cur.mots) && cur.q == null && !/(^| )x$/.test(cur.mots);
      if (/(^| )x$/.test(cur.mots)) { cur.mots = cur.mots.replace(/(^| )x$/, '').trim(); cur.q = q; fin(); }
      else if (nomAvant && /^\d/.test(m[2]) && !/^(de|d) /.test(reste) && (u?.poids || (!u && (q >= 20 || !reste)))) { cur.q = q; cur.u = u; fin(); }
      else { fin(); cur.q = q; cur.u = u; }
    }
    mots(s.slice(d).trim()); fin();
  }
  return { meal, segs };
}
function quantite(x) {
  let { q, u, mots } = x, m;
  let name = mots.replace(/^(?:(?:de|du|des|d|la|le|les|l|a) )+/, '').replace(/(?: (?:de|du|d|a|la))+$/, '').trim();
  if ((m = name.match(/^(.*?) x ?(\d+)$/))) { name = m[1]; q = +m[2]; }
  // « pavé de saumon » = un pavé ; « verre de lait » = un verre
  if (q == null && (m = name.match(new RegExp(`^(${UALT}) (?:de |d )(.+)$`)))) { q = 1; u = uniteDe(m[1]); name = m[2]; }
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
/* Faute de frappe acceptée : une seule lettre, dans un mot d'au moins 5 lettres (« truc » ne devient pas « Tuc ») */
const fauteLegere = (a, b) => { const A = nrm(a).split(' '), B = nrm(b).split(' '); return A.length === B.length && A.every((w, i) => w === B[i] || (w.length >= 5 && uneLettre(w, B[i]))); };
const uneLettre = (a, b) => { if (Math.abs(a.length - b.length) > 1) return false; let i = 0; while (i < a.length && a[i] === b[i]) i++;
  return a.slice(i + 1) === b.slice(i + 1) || a.slice(i + 1) === b.slice(i) || a.slice(i) === b.slice(i + 1) || (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2)); };
/* Sûr = un mot courant connu, mon aliment, ou un aliment dont le nom COMMENCE par ce qu'on a écrit (ou un autre nom connu).
   « sarrasin » ne doit pas choisir des tartines au sarrasin, ni « crème sarrasin » une crème brûlée. */
function sur(name, src) {
  let L = chercher(name, src);
  if (!L.length) { const c = window.MATCH?.corrige?.(name, () => [...(src.base || []), ...(src.mine || [])].map(f => f.name + ' ' + (f.syn || '')), 'ph' + (src.mine || []).length); if (c && fauteLegere(name, c)) { name = c; L = chercher(c, src); } }
  if (!L.length) return null;
  const T = toks(name), f = L[0], n = toks(f.name), syn = toks(f.syn || '');
  const ok = defDe(name) === f.name || (src.mine || []).includes(f) || T.some(t => n[0] && proche(t, n[0])) || T.every(t => syn.includes(t));
  return ok ? L : null;
}
/* Précisions qui ne changent pas l'aliment quand le nom complet est inconnu (« cheddar râpé ») */
const DETAILS = new Set('rape rapee fondu fondue tranche tranchee emince emincee grille grillee poele poelee maison bio nature cuit cuite frais fraiche petit petite gros grosse bon bonne entier entiere'.split(' ').map(sing));
const epure = name => name.split(' ').filter(w => !DETAILS.has(sing(w))).join(' ').replace(/(?: (?:de|du|d|a|en|la))+$/, '').trim();
/* Mots qui ne désignent rien tout seuls au milieu d'autres */
const FLOUS = new Set('creme sauce jus farine soupe gateau tarte lait salade pate puree galette'.split(' ').map(sing));
/* Plusieurs aliments collés (« cordon bleu purée », « poulet riz brocoli ») : accepté seulement si TOUS les mots sont reconnus */
function decoller(name, src) {
  const W = name.split(' ').filter(Boolean), out = [];
  // un « de » ou « au » qui reste entre deux morceaux (« salade de riz ») : c’est un plat, pas deux aliments
  for (let i = 0; i < W.length;) {
    if (DETAILS.has(sing(W[i]))) { i++; continue; }
    if (VIDES.has(W[i])) return [];
    let j = W.length, L = null;
    for (; j > i; j--) {
      if (VIDES.has(W[j - 1])) continue;
      const part = W.slice(i, j).join(' '), T = toks(part), dt = defDe(part), c = sur(part, src);
      if (c && (T.length < 2 || c[0].name === dt || T.every((t, k) => proche(t, toks(c[0].name)[k] || '')))) { L = c; break; }
    }
    if (!L || (j - i === 1 && FLOUS.has(sing(W[i])) && W.length > 1 && !defDe(W[i]))) return [];
    out.push({ name: W.slice(i, j).join(' '), alts: L }); i = j;
  }
  return out.length > 1 ? out : [];
}
/* Aliment pas reconnu : quelques propositions à toucher, rien n'est choisi à la place de la personne */
function proposer(name, src) {
  const T = toks(name).filter(t => t.length >= 3 && !DETAILS.has(t)); if (!T.length) return [];
  const L = [];
  for (const t of T) { const d = defDe(t), f = d && (src.base || []).find(x => x.name === d); if (f) L.push([f, 9]); }
  ['mine', 'base', 'ciqual'].forEach((k, r) => (src[k] || []).forEach(f => {
    const W = toks(`${f.name} ${f.syn || ''}`), hit = T.filter(t => W.some(w => proche(t, w))).length;
    if (hit) L.push([f, hit * 4 + (T.some(t => proche(t, W[0] || '')) ? 2 : 0) - r / 4 - W.length / 20]);
  }));
  const vus = new Set();
  return L.sort((a, b) => b[1] - a[1]).map(a => a[0]).filter(f => !vus.has(f.name) && vus.add(f.name)).slice(0, 4);
}
/* le mot tel qu'il a été écrit (avec ses accents), pour le redire à la personne */
const tel = (s, texte) => { const M = {}; String(texte || '').toLowerCase().split(/[^\p{L}\d]+/u).forEach(w => M[nrm(w).trim()] = w); return s.split(' ').map(w => M[w] || w).join(' '); };
function lire(texte, src) {
  const { meal, segs } = couper(texte), items = [], rates = [], vu = {};
  const ajouter = (cle, q, u, alts, sugg) => {
    vu[cle] = (vu[cle] || 0) + 1;
    const food = alts[0] || null;
    items.push({ cle: cle + '#' + vu[cle], txt: tel(cle.replace(/^[\d.]+ /, ''), texte), q, u, food, alts, sugg: sugg || [], g: food ? Math.round(grammes(food, q, u)) : 0, dit: q != null });
  };
  for (const x of segs) {
    let { q, u, name } = quantite(x); const s = x.s;
    if (!/[a-z]{2}/.test(name)) continue;
    let alts = sur(name, src), morceaux = [];
    // « pavé de saumon », « filet de cabillaud » : le mot d'unité fait peut-être partie du nom
    if (!alts && u?.mot) alts = sur(u.mot + ' ' + name, src);
    if (!alts && epure(name) && epure(name) !== name) alts = sur(epure(name), src);
    if (!alts) morceaux = decoller(name, src);
    // « gnocchis sauce tomate » : deux aliments courants plutôt qu'un produit au nom beaucoup plus long
    else if (!(src.mine || []).includes(alts[0]) && toks(alts[0].name).length >= toks(name).length + 2) {
      const m = decoller(name, src); if (m.length && m.every(p => (src.base || []).includes(p.alts[0]) && toks(p.alts[0].name).length <= toks(p.name).length + 1)) morceaux = m;
    }
    if (morceaux.length) { morceaux.forEach((m, i) => ajouter(i ? s + ' ' + m.name : s, i ? null : q, i ? null : u, m.alts)); continue; }
    if (!alts) { const m = window.MATCH?.best?.(name, src.base || []); if (m && m.s >= 0.75 && toks(name).every(t => toks(`${m.f.name} ${m.f.syn || ''}`).some(w => proche(t, w)))) alts = [m.f]; }
    if (!alts) { const sugg = proposer(name, src); ajouter(s, q, u, [], sugg); rates.push(name); continue; }
    ajouter(s, q, u, alts);
  }
  return { meal, items, rates };
}
/* Dans la recherche : ce texte ressemble-t-il à un repas entier ? */
const ressemble = t => { const { segs } = couper(t); return segs.length > 1 || (segs.length === 1 && quantite(segs[0]).q != null && !!quantite(segs[0]).name); };
window.PH = { lire, grammes, ressemble, couper, quantite, chercher, proposer };
})();
