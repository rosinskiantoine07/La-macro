/* Toque & Fonte — Repas (meal prep de la semaine) et Courses
   L'utilisateur choisit 1 à 3 plats pour la semaine, l'app les répartit sur 5 jours,
   calcule les quantités pour chaque profil du foyer et remplit la liste de courses.
   Données du foyer (synchronisées) :
     mxmp.<lundi> = { d: [ids des plats], c: 'midi' | 'both', l: soirs légers 'auto' | 'oui' | 'non', who: [ids des profils] }
     mxst.<clé> = { n, g, z }            placard (grammes, frigo / congel / placard)
     mxp.<profil>.nogo = ['poisson' | 'viande' | 'pates']   goûts
     mxl.<id>     = { n, q }            articles ajoutés à la main
     mxlc.<lundi>.<clé> = 1             articles cochés de la semaine */
(() => {
'use strict';
const $ = s => document.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const MM = () => window.MM;
const S = () => MM()?.S || {};
const z = n => String(n).padStart(2, '0');
const ymd = d => `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`;
const slug = s => String(s).toLowerCase().replace(/œ/g, 'oe').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40);

/* Ingrédients : kcal et protéines pour 100 g cru (table Ciqual arrondie), rayon, poids d'une unité si vendu à la pièce */
const ING = {
 'Blanc de poulet': [110, 23, 'Boucherie'], 'Escalope de dinde': [105, 24, 'Boucherie'], 'Bœuf haché 5 %': [125, 21, 'Boucherie'],
 'Pavé de saumon': [200, 20, 'Poissonnerie'], 'Dos de cabillaud': [80, 18, 'Poissonnerie'], 'Thon au naturel': [116, 26, 'Épicerie'],
 'Œufs': [140, 12.5, 'Frais', 60], 'Yaourt grec 0 %': [60, 10, 'Frais'], 'Crème légère 15 %': [160, 3, 'Frais'], 'Fromage râpé': [380, 27, 'Frais'], 'Feta': [265, 14, 'Frais'],
 'Riz basmati': [350, 8, 'Épicerie'], 'Pâtes': [355, 12.5, 'Épicerie'], 'Quinoa': [360, 14, 'Épicerie'], 'Lentilles corail': [340, 24, 'Épicerie'],
 'Pois chiches (conserve)': [120, 7, 'Épicerie'], 'Haricots rouges (conserve)': [115, 8.5, 'Épicerie'], 'Tomates concassées': [25, 1.2, 'Épicerie'],
 'Lait de coco léger': [70, 0.7, 'Épicerie'], 'Sauce soja': [50, 8, 'Épicerie'], 'Huile d’olive': [900, 0, 'Épicerie'], 'Tortillas de blé': [300, 8.5, 'Épicerie', 60],
 'Pommes de terre': [77, 2, 'Fruits et légumes'], 'Patates douces': [86, 1.6, 'Fruits et légumes'], 'Brocoli': [34, 2.8, 'Fruits et légumes'],
 'Courgettes': [17, 1.2, 'Fruits et légumes'], 'Poivrons': [26, 1, 'Fruits et légumes'], 'Oignons': [40, 1.1, 'Fruits et légumes'],
 'Carottes': [41, 0.9, 'Fruits et légumes'], 'Haricots verts': [31, 1.8, 'Fruits et légumes'], 'Épinards': [23, 2.9, 'Fruits et légumes']
};
const RAYONS = ['Fruits et légumes', 'Boucherie', 'Poissonnerie', 'Frais', 'Épicerie', 'Ajouts'];

/* Plats prêts : grammes crus pour UNE portion standard */
const PLATS = [
 ['curry', 'Poulet curry coco et riz', ['viande'], 35, { 'Blanc de poulet': 150, 'Riz basmati': 70, 'Lait de coco léger': 80, 'Oignons': 40, 'Poivrons': 60, 'Huile d’olive': 5 }],
 ['bolo', 'Pâtes bolognaise légère', ['viande', 'pates'], 30, { 'Bœuf haché 5 %': 130, 'Pâtes': 80, 'Tomates concassées': 150, 'Oignons': 40, 'Carottes': 50, 'Fromage râpé': 10 }],
 ['chili', 'Chili con carne', ['viande'], 40, { 'Bœuf haché 5 %': 120, 'Haricots rouges (conserve)': 100, 'Riz basmati': 60, 'Tomates concassées': 150, 'Poivrons': 60, 'Oignons': 40 }],
 ['saumon', 'Saumon, riz et brocoli', ['poisson'], 25, { 'Pavé de saumon': 130, 'Riz basmati': 70, 'Brocoli': 150, 'Sauce soja': 10 }],
 ['dinde', 'Dinde, patate douce et haricots verts', ['viande'], 35, { 'Escalope de dinde': 150, 'Patates douces': 250, 'Haricots verts': 150, 'Huile d’olive': 5 }],
 ['dahl', 'Dahl de lentilles corail', ['vege'], 30, { 'Lentilles corail': 80, 'Lait de coco léger': 80, 'Tomates concassées': 150, 'Épinards': 80, 'Oignons': 40, 'Riz basmati': 50 }],
 ['wok', 'Wok de poulet aux légumes', ['viande', 'pates'], 25, { 'Blanc de poulet': 140, 'Pâtes': 70, 'Poivrons': 80, 'Courgettes': 80, 'Carottes': 50, 'Sauce soja': 15, 'Huile d’olive': 5 }],
 ['gratin', 'Gratin de pâtes au thon', ['poisson', 'pates'], 35, { 'Thon au naturel': 120, 'Pâtes': 80, 'Crème légère 15 %': 40, 'Tomates concassées': 100, 'Fromage râpé': 20 }],
 ['cabillaud', 'Cabillaud, écrasé de pommes de terre', ['poisson'], 30, { 'Dos de cabillaud': 180, 'Pommes de terre': 200, 'Haricots verts': 150, 'Huile d’olive': 5 }],
 ['bowl', 'Bowl pois chiches, quinoa et feta', ['vege'], 20, { 'Pois chiches (conserve)': 150, 'Quinoa': 60, 'Feta': 40, 'Courgettes': 100, 'Poivrons': 80, 'Huile d’olive': 5 }],
 ['omelette', 'Omelette aux légumes et pommes de terre', ['vege'], 20, { 'Œufs': 180, 'Courgettes': 100, 'Épinards': 80, 'Fromage râpé': 15, 'Pommes de terre': 150 }],
 ['wraps', 'Wraps poulet et yaourt grec', ['viande'], 15, { 'Tortillas de blé': 120, 'Blanc de poulet': 130, 'Yaourt grec 0 %': 50, 'Poivrons': 60, 'Fromage râpé': 15 }],
 ['hachis', 'Hachis parmentier', ['viande'], 45, { 'Bœuf haché 5 %': 120, 'Pommes de terre': 250, 'Carottes': 60, 'Oignons': 30, 'Fromage râpé': 15 }],
 ['soupe', 'Soupe de poulet aux légumes', ['viande'], 35, { 'Blanc de poulet': 120, 'Carottes': 100, 'Courgettes': 100, 'Pommes de terre': 100, 'Oignons': 40, 'Pâtes': 20 }]
].map(([id, nom, tags, min, ing]) => {
 let kcal = 0, p = 0; for (const n in ing) { kcal += ING[n][0] * ing[n] / 100; p += ING[n][1] * ing[n] / 100; }
 kcal = Math.round(kcal); p = Math.round(p);
 return { id, nom, tags: kcal < 500 ? [...tags, 'leger'] : tags, min, ing, kcal, p };
});
const byId = id => PLATS.find(x => x.id === id);
const FILTRES = [['tout', 'Tous'], ['leger', 'Légers'], ['vege', 'Végétariens'], ['viande', 'Viande'], ['poisson', 'Poisson'], ['sanspates', 'Sans pâtes']];

/* Semaine préparée : du lundi au vendredi. Le week-end, on prépare la semaine suivante. */
function weekKey() { const d = new Date(), w = d.getDay(); d.setDate(d.getDate() + (w === 0 ? 1 : w === 6 ? 2 : 1 - w)); return ymd(d); }
const JOURS = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi'];
const profils = () => Object.entries(S().mxp || {}).map(([id, p]) => ({ id, name: p?.name || 'Profil', part: +p?.part || 1, nogo: Array.isArray(p?.nogo) ? p.nogo : [] })).filter(p => p.name);
/* Goûts : ce que chacun ne mange pas */
const GOUTS = [['poisson', 'Pas de poisson'], ['viande', 'Pas de viande'], ['pates', 'Pas de pâtes']];
const refus = (d, who) => profils().filter(p => who.includes(p.id) && p.nogo.some(t => d.tags.includes(t))).map(p => p.name);
function plan() {
 const wk = weekKey(), r = S().mxmp?.[wk] || {}, ps = profils();
 const who = (r.who || ps.map(p => p.id)).filter(id => ps.some(p => p.id === id));
 return { wk, d: (r.d || []).filter(byId), c: r.c === 'both' ? 'both' : 'midi', l: ['oui', 'non'].includes(r.l) ? r.l : 'auto', k: (r.k || []).filter(byId), who: who.length ? who : ps.map(p => p.id) };
}
const save = (wk, v) => MM()?.setMany?.({ [`mxmp.${wk}`]: v });

/* Répartition : chaque plat occupe des repas consécutifs (on cuisine le dimanche, on mange chaque plat 2 ou 3 fois) */
function slots(pl) {
 const n = pl.c === 'both' ? 10 : 5, k = pl.d.length; if (!k) return [];
 const out = []; pl.d.forEach((id, i) => { const c = Math.floor(n / k) + (i < n % k ? 1 : 0); for (let j = 0; j < c; j++) out.push(id); });
 return out;
}
/* Soirs légers : portion du soir réduite. Auto = le soir ne dépasse pas ~450 kcal la portion. */
const soirF = (pl, d) => pl.c !== 'both' || pl.l === 'non' ? 1 : pl.l === 'oui' ? 0.75 : Math.min(1, 450 / d.kcal);
const factor = pl => profils().filter(p => pl.who.includes(p.id)).reduce((a, p) => a + p.part, 0) || 1;

/* Liste de courses calculée */
/* Besoin brut par ingrédient (grammes), plats déjà cuisinés exclus */
function besoin(pl, seul) {
 const f = factor(pl), tot = {}, cuit = pl.k || [];
 slots(pl).forEach((id, i) => { if (seul ? id !== seul : cuit.includes(id)) return; const d = byId(id), k = pl.c === 'both' && i % 2 ? soirF(pl, d) : 1; for (const n in d.ing) tot[n] = (tot[n] || 0) + d.ing[n] * f * k; });
 return tot;
}
/* À acheter = besoin − ce qui est déjà au placard */
function needs(pl) {
 const st = stock();
 return Object.entries(besoin(pl)).map(([n, g]) => [n, g - (st[slug(n)]?.g || 0)]).filter(([, g]) => g > 0.5)
  .map(([n, g]) => ({ k: slug(n), n, g, q: qty(n, g), r: ING[n][2] }));
}
/* Placard : mxst.<clé> = { n, g, z: 'frigo' | 'congel' | 'placard' } */
const stock = () => S().mxst || {};
const ZONES = [['frigo', 'Frigo'], ['congel', 'Congélo'], ['placard', 'Placard']];
const zoneDef = r => ['Boucherie', 'Poissonnerie', 'Frais'].includes(r) ? 'frigo' : 'placard';
function qty(n, g) {
 const u = ING[n][3]; if (u) return `${Math.ceil(g / u)}`;
 if (n === 'Huile d’olive' || n === 'Sauce soja') return `${Math.ceil(g / 10)} c. à s.`;
 return g >= 1000 ? `${(Math.ceil(g / 100) / 10).toLocaleString('fr-FR')} kg` : `${Math.ceil(g / 10) * 10} g`;
}
function liste() {
 const pl = plan(), chk = S().mxlc?.[pl.wk] || {};
 const auto = needs(pl).map(x => ({ ...x, ok: !!chk[x.k] }));
 const man = Object.entries(S().mxl || {}).filter(([, x]) => x?.n).map(([id, x]) => ({ k: 'm-' + id, id, n: x.n, q: x.q || '', r: 'Ajouts', ok: !!chk['m-' + id] }));
 return { pl, chk, items: [...auto, ...man] };
}
const texte = items => RAYONS.map(r => { const L = items.filter(x => x.r === r && !x.ok); return L.length ? `${r}\n${L.map(x => `- ${x.n}${x.q ? ` : ${x.q}` : ''}`).join('\n')}` : ''; }).filter(Boolean).join('\n\n');

/* ---------- Icônes (traits, pas d'emoji) ---------- */
const svg = (d, s = 20) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const IC = {
 plus: '<path d="M12 5v14M5 12h14"/>', x: '<path d="M6 6l12 12M18 6 6 18"/>', check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
 clock: '<circle cx="12" cy="12" r="8"/><path d="M12 8v4l2.5 2"/>', share: '<path d="M12 4v11M8 8l4-4 4 4"/><path d="M5 13v6h14v-6"/>',
 cart: '<path d="M4 6h2l2 10h10l2-7H7.2"/><circle cx="9.5" cy="19" r="1.3"/><circle cx="16.5" cy="19" r="1.3"/>', leaf: '<path d="M5 19c0-8 5-13 14-14-1 9-6 14-14 14z"/><path d="M5 19 13 11"/>'
};
const DRIVES = [['Leclerc', 'https://www.e.leclerc/'], ['Carrefour', 'https://www.carrefour.fr/'], ['Auchan', 'https://www.auchan.fr/'], ['Intermarché', 'https://www.intermarche.com/']];

/* ---------- Écran Repas ---------- */
function view() {
 const pl = plan(), ps = profils(), sl = slots(pl), f = factor(pl);
 const d0 = new Date(pl.wk + 'T12:00'), fin = new Date(d0); fin.setDate(fin.getDate() + 4);
 const per = `${d0.getDate()} au ${fin.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}`;
 let h = `<h2>Semaine du ${per}</h2>`;
 if (!pl.d.length) {
  h += `<div class="card tf-empty"><h3>Prépare ta semaine en 3 gestes</h3><ol><li>Choisis 1 à 3 plats.</li><li>Cuisine-les le dimanche.</li><li>Ta liste de courses se remplit toute seule.</li></ol>
  <button class="p big" data-rp="pick">${svg(IC.plus)} Choisir mes plats</button></div>`;
 } else {
  h += `<div class="card"><div class="tf-ph">${pl.d.map(id => { const d = byId(id), n = sl.filter(x => x === id).length; const ck = pl.k.includes(id); return `<div class="tf-pl"><div class="grow"><b>${esc(d.nom)}</b><small class="mut">${n} repas · ${d.kcal} kcal · ${d.p} g de protéines la portion</small></div><button class="s ${ck ? 'on' : ''}" data-rp="cuit" data-id="${id}" aria-pressed="${ck}">${ck ? `${svg(IC.check, 16)} Cuisiné` : 'J’ai cuisiné'}</button></div>`; }).join('')}</div>
  <div class="row" style="margin-top:12px"><button class="grow" data-rp="pick">Changer les plats</button><button class="p grow" data-rp="go-courses">${svg(IC.cart)} Ma liste</button></div></div>`;
  h += `<h2>Répartition</h2><div class="card tf-week">${JOURS.map((j, i) => {
   const mi = pl.c === 'both' ? sl[i * 2] : sl[i], so = pl.c === 'both' ? sl[i * 2 + 1] : null;
   return `<div class="tf-day"><b>${j}</b><span class="tf-slot"><small>Midi</small>${mi ? esc(byId(mi).nom) : '<em class="mut">Libre</em>'}</span><span class="tf-slot"><small>Soir${so && soirF(pl, byId(so)) < 1 ? ` · léger, ${Math.round(byId(so).kcal * soirF(pl, byId(so)))} kcal` : ''}</small>${so ? esc(byId(so).nom) : '<em class="mut">Libre</em>'}</span></div>`;
  }).join('')}</div>`;
 }
 h += `<h2>Réglages de la semaine</h2><div class="card">
  <p class="tf-lab">Repas préparés à l’avance</p>
  <div class="seg" role="group" aria-label="Repas préparés"><button data-rp="c" data-v="midi" class="${pl.c === 'midi' ? 'on' : ''}" aria-pressed="${pl.c === 'midi'}">Midis (5)</button><button data-rp="c" data-v="both" class="${pl.c === 'both' ? 'on' : ''}" aria-pressed="${pl.c === 'both'}">Midis et soirs (10)</button></div>
  ${pl.c === 'both' ? `<p class="tf-lab">Soirs légers</p><div class="seg" role="group" aria-label="Soirs légers">${[['auto', 'Auto (kcal)'], ['oui', 'Toujours'], ['non', 'Non']].map(([v, l]) => `<button data-rp="l" data-v="${v}" class="${pl.l === v ? 'on' : ''}" aria-pressed="${pl.l === v}">${l}</button>`).join('')}</div>` : ''}
  ${ps.length ? `<p class="tf-lab">Pour qui ?</p><div class="chips" style="flex-wrap:wrap">${ps.map(p => `<button data-rp="who" data-id="${esc(p.id)}" class="${pl.who.includes(p.id) ? 'on' : ''}" aria-pressed="${pl.who.includes(p.id)}">${esc(p.name)}${p.part !== 1 ? ` · portion ×${String(p.part).replace('.', ',')}` : ''}</button>`).join('')}</div>
  <p class="mut" style="font-size:var(--t-s);margin:6px 0 0">Quantités calculées pour ${String(Math.round(f * 10) / 10).replace('.', ',')} portion${f > 1 ? 's' : ''} par repas. La portion de chacun se règle dans ses objectifs.</p>` : ''}
 </div>`;
 if (ps.length) h += `<h2>Goûts de chacun</h2><div class="card">${ps.map(p => `<p class="tf-lab">${esc(p.name)}</p><div class="chips" style="flex-wrap:wrap;margin:0">${GOUTS.map(([t, l]) => `<button data-rp="nogo" data-id="${esc(p.id)}" data-v="${t}" class="${p.nogo.includes(t) ? 'on' : ''}" aria-pressed="${p.nogo.includes(t)}">${l}</button>`).join('')}</div>`).join('')}
  <p class="mut" style="font-size:var(--t-s);margin:10px 0 0">Les plats qui ne plaisent pas à quelqu’un passent en bas de la liste, avec son prénom.</p></div>`;
 return h;
}

/* ---------- Écran Courses ---------- */
function courses() {
 const { pl, items } = liste(), rest = items.filter(x => !x.ok).length;
 let h = `<h2>Ma liste${items.length ? ` · ${rest} à acheter` : ''}</h2>`;
 if (!items.length && pl.d.length) h += `<div class="card"><p style="margin:0">Tout est déjà au placard pour cette semaine.</p><p class="mut" style="margin:6px 0 0;font-size:var(--t-s)">Ajoute ici ce qui manque en dehors des plats.</p></div>`;
 else if (!items.length) h += `<div class="card"><p style="margin:0">Ta liste est vide.</p><p class="mut" style="margin:6px 0 12px;font-size:var(--t-s)">Choisis tes plats de la semaine : les ingrédients arrivent ici avec les bonnes quantités.</p><button class="p big" data-rp="go-repas">Choisir mes plats</button></div>`;
 else h += '<div class="tf-cols">' + RAYONS.map(r => { const L = items.filter(x => x.r === r); if (!L.length) return '';
  return `<div class="card tf-rayon"><h3>${r}</h3><ul class="tf-list">${L.map(x => `<li class="${x.ok ? 'ok' : ''}"><label><input type="checkbox" data-rp="chk" data-k="${esc(x.k)}" ${x.ok ? 'checked' : ''}><span>${esc(x.n)}</span></label>${x.q ? `<small class="mut">${esc(x.q)}</small>` : ''}${x.id ? `<button class="tf-x" data-rp="del" data-id="${esc(x.id)}" aria-label="Retirer ${esc(x.n)}">${svg(IC.x, 16)}</button>` : ''}</li>`).join('')}</ul></div>`; }).join('') + '</div>';
 if (items.some(x => x.ok)) h += `<button class="p big" data-rp="fini" style="margin-bottom:12px">${svg(IC.check)} Courses terminées : ranger au placard</button>`;
 h += `<div class="card"><label class="tf-lab" for="rpadd">Ajouter un article</label><div class="row"><input id="rpadd" placeholder="Ex. café, papier toilette" autocomplete="off" enterkeyhint="done"><button class="p" data-rp="add" aria-label="Ajouter">${svg(IC.plus)}</button></div></div>`;
 if (rest) h += `<h2>Faire mes courses</h2><div class="card"><p class="mut" style="margin:0 0 10px;font-size:var(--t-s)">La liste est copiée, puis le site de ton drive s’ouvre : colle-la dans sa recherche ou garde-la sous les yeux.</p>
  <div class="tf-drives">${DRIVES.map(([n], i) => `<button data-rp="drive" data-i="${i}">${n}</button>`).join('')}</div>
  <button class="big" data-rp="share" style="margin-top:10px">${svg(IC.share)} Partager la liste</button></div>`;
 return h + placard();
}
function placard() {
 const st = Object.entries(stock()).filter(([, x]) => x?.n && x.g > 0);
 let h = `<h2>Mon placard${st.length ? ` · ${st.length}` : ''}</h2>`;
 if (!st.length) return h + `<div class="card"><p class="mut" style="margin:0;font-size:var(--t-s)">Coche tes courses puis « Courses terminées » : les produits arrivent ici. Quand tu cuisines un plat, ses ingrédients sont retirés tout seuls, et ce qui reste n’est plus remis sur la liste.</p></div>`;
 return h + '<div class="tf-cols">' + ZONES.map(([z, l]) => { const L = st.filter(([, x]) => (x.z || 'placard') === z); if (!L.length) return '';
  return `<div class="card tf-rayon"><h3>${l}</h3><ul class="tf-list">${L.map(([k, x]) => `<li><span class="grow">${esc(x.n)}</span><small class="mut">${esc(ING[x.n] ? qty(x.n, x.g) : `${Math.round(x.g)} g`)}</small><button class="s" data-rp="zone" data-k="${esc(k)}" aria-label="Changer ${esc(x.n)} de place (${l})">${l}</button><button class="tf-x" data-rp="unst" data-k="${esc(k)}" aria-label="Retirer ${esc(x.n)} du placard">${svg(IC.x, 16)}</button></li>`).join('')}</ul></div>`; }).join('') + '</div>';
}

/* ---------- Feuille de choix des plats ---------- */
let F = 'tout', SEL = null;
function sheet() {
 const who = plan().who, L = PLATS.filter(d => F === 'tout' || (F === 'sanspates' ? !d.tags.includes('pates') : d.tags.includes(F))).map(d => ({ ...d, no: refus(d, who) })).sort((a, b) => (a.no.length > 0) - (b.no.length > 0));
 const s = $('#rpm .sheet'); if (!s) return;
 s.innerHTML = `<div class="mx-top"><div class="row"><h3 class="grow" id="rpmt" style="margin:0">Mes plats de la semaine</h3><button class="tf-x" data-rp="close" aria-label="Fermer">${svg(IC.x)}</button></div>
  <p class="mut" style="margin:4px 0 0;font-size:var(--t-s)">${SEL.length}/3 choisis. Les quantités sont pour une portion standard.</p>
  <div class="chips">${FILTRES.map(([k, l]) => `<button data-rp="f" data-v="${k}" class="${F === k ? 'on' : ''}" aria-pressed="${F === k}">${l}</button>`).join('')}</div></div>
  <ul class="tf-lib">${L.map(d => { const on = SEL.includes(d.id); return `<li><button data-rp="tog" data-id="${d.id}" class="${on ? 'on' : ''}" aria-pressed="${on}">
   <span class="tf-ck">${on ? svg(IC.check, 18) : ''}</span><span class="grow"><b>${esc(d.nom)}</b><small class="mut">${d.kcal} kcal · ${d.p} g protéines · ${svg(IC.clock, 14)} ${d.min} min${d.tags.includes('leger') ? ' · léger' : ''}</small>${d.no.length ? `<small class="tf-no">Ne plaît pas à ${esc(d.no.join(', '))}</small>` : ''}</span></button></li>`; }).join('')}</ul>
  <button class="p big" data-rp="ok" ${SEL.length ? '' : 'disabled'} style="position:sticky;bottom:0;margin-top:10px">Valider ${SEL.length ? `${SEL.length} plat${SEL.length > 1 ? 's' : ''}` : ''}</button>`;
}
let lastFocus = null;
function openPick() {
 SEL = [...plan().d]; lastFocus = document.activeElement;
 document.body.insertAdjacentHTML('beforeend', `<div id="rpm" style="position:fixed;inset:0;z-index:30;display:flex;align-items:flex-end;justify-content:center;background:rgba(23,33,28,.32)"><div class="sheet" role="dialog" aria-modal="true" aria-labelledby="rpmt"></div></div>`);
 sheet(); $('#rpm [data-rp=close]')?.focus();
}
function closePick() { $('#rpm')?.remove(); SEL = null; lastFocus?.focus?.(); }

async function copy(t) { try { await navigator.clipboard.writeText(t); return true; } catch (e) { return false; } }
function setPlan(ch) { const pl = plan(); save(pl.wk, { d: pl.d, c: pl.c, l: pl.l, k: pl.k, who: pl.who, ...ch }); }

document.addEventListener('click', async e => {
 const b = e.target.closest('[data-rp]'); if (!b) { if (e.target.id === 'rpm') closePick(); return; }
 const a = b.dataset.rp, m = MM();
 if (a === 'pick') openPick();
 else if (a === 'close') closePick();
 else if (a === 'f') { F = b.dataset.v; sheet(); }
 else if (a === 'tog') { const id = b.dataset.id; if (SEL.includes(id)) SEL = SEL.filter(x => x !== id); else if (SEL.length < 3) SEL.push(id); else m?.toast?.('3 plats maximum : retire-en un d’abord'); sheet(); $(`#rpm [data-id="${id}"]`)?.focus(); }
 else if (a === 'ok') { setPlan({ d: SEL }); closePick(); m?.toast?.('Semaine prête : ta liste de courses est à jour'); }
 else if (a === 'c') setPlan({ c: b.dataset.v });
 else if (a === 'l') setPlan({ l: b.dataset.v });
 else if (a === 'cuit') cuisiner(b.dataset.id);
 else if (a === 'fini') ranger();
 else if (a === 'unst') m?.setMany?.({ [`mxst.${b.dataset.k}`]: undefined });
 else if (a === 'zone') { const x = stock()[b.dataset.k]; if (!x) return; const i = ZONES.findIndex(([z]) => z === (x.z || 'placard')); m?.setMany?.({ [`mxst.${b.dataset.k}.z`]: ZONES[(i + 1) % 3][0] }); }
 else if (a === 'nogo') { const p = profils().find(x => x.id === b.dataset.id); if (!p) return; const t = b.dataset.v, n = p.nogo.includes(t) ? p.nogo.filter(x => x !== t) : [...p.nogo, t]; m?.setMany?.({ [`mxp.${p.id}.nogo`]: n }); }
 else if (a === 'who') { const pl = plan(), id = b.dataset.id, w = pl.who.includes(id) ? pl.who.filter(x => x !== id) : [...pl.who, id]; if (!w.length) return m?.toast?.('Garde au moins une personne'); setPlan({ who: w }); }
 else if (a === 'go-courses') m?.go?.('courses');
 else if (a === 'go-repas') { m?.go?.('repas'); openPick(); }
 else if (a === 'add') addItem();
 else if (a === 'del') m?.setMany?.({ [`mxl.${b.dataset.id}`]: undefined });
 else if (a === 'share') { const t = 'Liste de courses\n\n' + texte(liste().items); if (navigator.share) { try { await navigator.share({ text: t }); } catch (e) {} } else if (await copy(t)) m?.toast?.('Liste copiée'); }
 else if (a === 'drive') { const [n, u] = DRIVES[+b.dataset.i]; const ok = await copy(texte(liste().items)); m?.toast?.(ok ? `Liste copiée, ouverture de ${n}` : `Ouverture de ${n}`); window.open(u, '_blank', 'noopener'); }
});
document.addEventListener('change', e => {
 const b = e.target.closest('[data-rp=chk]'); if (!b) return;
 MM()?.setMany?.({ [`mxlc.${plan().wk}.${b.dataset.k}`]: b.checked ? 1 : undefined });
});
document.addEventListener('keydown', e => {
 if (e.key === 'Escape' && $('#rpm')) closePick();
 if (e.key === 'Enter' && e.target.id === 'rpadd') addItem();
});
/* Courses terminées : ce qui est coché part au placard, les coches sont remises à zéro */
function ranger() {
 const { pl, items } = liste(), st = stock(), o = {};
 items.filter(x => x.ok).forEach(x => {
  if (x.id) { o[`mxl.${x.id}`] = undefined; return; }
  const cur = st[x.k]; o[`mxst.${x.k}`] = { n: x.n, g: Math.round((cur?.g || 0) + x.g), z: cur?.z || zoneDef(x.r) };
 });
 o[`mxlc.${pl.wk}`] = undefined; MM()?.setMany?.(o); MM()?.toast?.('Rangé au placard');
}
/* J'ai cuisiné : les ingrédients du plat sortent du placard (ou on annule) */
function cuisiner(id) {
 const pl = plan(), st = stock(), on = pl.k.includes(id), need = besoin({ ...pl, k: [] }, id), o = {};
 for (const n in need) { const k = slug(n), cur = st[k]; const g = (cur?.g || 0) + (on ? need[n] : -need[n]);
  if (on) o[`mxst.${k}`] = { n, g: Math.round(g), z: cur?.z || zoneDef(ING[n][2]) }; else if (cur) o[`mxst.${k}`] = g > 0.5 ? { ...cur, g: Math.round(g) } : undefined; }
 o[`mxmp.${pl.wk}`] = { d: pl.d, c: pl.c, l: pl.l, who: pl.who, k: on ? pl.k.filter(x => x !== id) : [...pl.k, id] };
 MM()?.setMany?.(o); MM()?.toast?.(on ? 'Annulé : ingrédients remis au placard' : 'Bon appétit ! Ingrédients retirés du placard');
}
function addItem() {
 const i = $('#rpadd'), v = (i?.value || '').trim(); if (!v) return i?.focus();
 const m = v.match(/^(.*?)(?:\s+(\d+(?:[.,]\d+)?\s*(?:kg|g|l|cl|ml|x)?))?$/i);
 MM()?.setMany?.({ [`mxl.a${Date.now().toString(36)}`]: { n: m[1].slice(0, 60), q: (m[2] || '').slice(0, 20) } });
 setTimeout(() => $('#rpadd')?.focus(), 50);
}

window.RP = { view, courses, PLATS, ING, needs, besoin, slots, weekKey };
})();
