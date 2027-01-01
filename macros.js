/* Toque & Forme — journal, objectifs et progrès (repris de l'onglet Macros de Menu Maison)
   Journal alimentaire personnel (stocké sur ce téléphone), scan de code-barres
   via Open Food Facts, calcul des objectifs, progrès, et macros des plats du menu.
   Le reste de l'appli expose window.MM (voir la fin de index.html). */
(() => {
'use strict';

/* ---------- Outils ---------- */
const $ = s => document.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm = s => String(s || '').replace(/œ/gi, 'oe').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const p2 = n => String(n).padStart(2, '0');
const ymd = d => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
const parseYmd = s => { const [a, b, c] = s.split('-').map(Number); return new Date(a, b - 1, c); };
const addDays = (s, n) => { const d = parseYmd(s); d.setDate(d.getDate() + n); return ymd(d); };
const today = () => ymd(new Date());
const r0 = n => Math.round(+n || 0);
const d1 = n => String(Math.round((+n || 0) * 10) / 10).replace('.', ',');
const fmt = n => Math.round(+n || 0).toLocaleString('fr-FR');
const num = v => { const n = parseFloat(String(v ?? '').replace(/[\s\u00a0\u202f]/g, '').replace(',', '.')); return isFinite(n) && n >= 0 ? n : 0; };
const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);
const MM = () => window.MM || null;
const toast = m => (MM()?.toast || console.log)(m);
const ico = (d, s = 18) => `<svg class="mx-i" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const I = {
 check: '<path d="M5 12.5l4.5 4.5L19 7"/>',
 scan: '<path d="M4 7V5a1 1 0 0 1 1-1h2M17 4h2a1 1 0 0 1 1 1v2M20 17v2a1 1 0 0 1-1 1h-2M7 20H5a1 1 0 0 1-1-1v-2"/><path d="M8 8v8M11 8v8M14 8v8M16.5 8v8"/>',
 plus: '<path d="M12 5v14M5 12h14"/>', edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/>', search: '<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4-4"/>',
 photo: '<rect x="3.5" y="5.5" width="17" height="13" rx="2"/><circle cx="12" cy="12" r="3.2"/>', user: '<circle cx="12" cy="8.5" r="3.5"/><path d="M5 20c1.2-3.6 4-5 7-5s5.8 1.4 7 5"/>',
 down: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>', walk: '<circle cx="13" cy="4.5" r="1.8"/><path d="M10 21l2-6 3 3v3M9.5 12.5L11 8l3 1.5 2 3.5M11 8l-3 2-1 3"/>', up: '<path d="M12 15V4M7 9l5-5 5 5M5 20h14"/>', check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>', bolt: '<path d="M13 3 5 14h6l-1 7 8-11h-6z"/>', star: '<path d="m12 3.5 2.6 5.3 5.8.8-4.2 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.2-4.1 5.8-.8z"/>', starF: '<path fill="currentColor" d="m12 3.5 2.6 5.3 5.8.8-4.2 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.2-4.1 5.8-.8z"/>', bookmark: '<path d="M7 4h10v16l-5-3.5L7 20z"/>', watch: '<rect x="7" y="6" width="10" height="12" rx="3"/><path d="M9 6V3h6v3M9 18v3h6v-3M12 10v2.5l1.5 1"/>', copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>', chev: '<path d="m7 10 5 5 5-5"/>',
 dehors: '<path d="M6 3v7a2 2 0 0 0 4 0V3M8 12v9M17 3c-2 0-3 3-3 7h3v11"/>',
 t_pizza: '<circle cx="12" cy="12" r="9"/><path d="M12 3v9l6.4 6.4M12 12l-6.4 6.4"/><circle cx="9" cy="8" r="1"/><circle cx="15" cy="9" r="1"/>',
 t_burger: '<path d="M4 10a8 5 0 0 1 16 0z"/><path d="M3 13h18M4 16h16a2 2 0 0 1-2 3H6a2 2 0 0 1-2-3z"/>', t_kebab: '<path d="M8 3h8l-2 18h-4z"/><path d="M9 8h6M9.5 12h5M10 16h4"/>',
 t_couscous: '<path d="M3 12h18a9 6 0 0 1-18 0z"/><path d="M7 9c1-2 3-2 4 0M13 8c1-2 3-2 4 0"/>', t_sauce: '<path d="M4 11h16v3a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z"/><path d="M20 12h2M8 7c0-2 2-2 2-4M13 7c0-2 2-2 2-4"/>',
 t_pates: '<path d="M3 12h18a9 6 0 0 1-18 0z"/><path d="M6 12c2-3 4 0 6-3s4 0 6-3"/>', t_sushi: '<ellipse cx="12" cy="9" rx="8" ry="3"/><path d="M4 9v6c0 1.7 3.6 3 8 3s8-1.3 8-3V9"/><ellipse cx="12" cy="9" rx="3" ry="1.2"/>',
 t_salade: '<path d="M3 12h18a9 6 0 0 1-18 0z"/><path d="M7 11c0-3 3-4 4-2M12 10c1-3 4-3 5 0"/>', t_viande: '<path d="M5 14c-1-5 4-9 9-8s6 6 3 9-11 4-12-1z"/><circle cx="13" cy="11" r="2"/>',
 t_galette: '<path d="M3 7l9 3 9-3-3 11H6z"/><path d="M12 10v8"/>', t_sandwich: '<path d="M3 10c0-3 18-3 18 0l-1 6H4z"/><path d="M4 13h16"/>', t_fete: '<path d="M5 21h14M7 21V11h10v10M12 11V5"/><path d="M10 5h4"/>',
 chips: '<path d="M5 8c3-4 11-4 14 0l-1.5 11a2 2 0 0 1-2 1.7h-7a2 2 0 0 1-2-1.7z"/><path d="M9 12.5h.01M14.5 11.5h.01M12 15.5h.01"/>', glass: '<path d="M7 3h10l-1 7a4 4 0 0 1-8 0z"/><path d="M12 14v6M8.5 20.5h7"/>', burger: '<path d="M4 10a8 5 0 0 1 16 0z"/><path d="M3.5 13.5h17"/><path d="M5 17h14a1 1 0 0 1-1 2.5H6A1 1 0 0 1 5 17z"/>',
};
const MEALS = [['b', 'Petit-déjeuner'], ['l', 'Déjeuner'], ['d', 'Dîner'], ['s', 'Collations'], ['x', 'Extra']];
const MN = Object.fromEntries(MEALS);
const MK = [['p', 'Protéines'], ['c', 'Glucides'], ['f', 'Lipides']];
const DEF = { kcal: 2000, p: 125, c: 225, f: 67 };

/* ---------- Profils (partagés dans le foyer) ----------
   S.mxp = { id: { name, sex, age, height, weight, act, goal, split, water, cp, cc, cf, targets, starch:{pates,riz,pdt}, part } }
   Le profil choisi sur ce téléphone est retenu localement. */
const STARCH = [['pates', 'Pâtes, lasagnes, crozets', 220], ['riz', 'Riz, semoule, couscous', 180], ['pdt', 'Pommes de terre, frites, gnocchis', 250]];
// poids cuit ÷ poids cru : les valeurs du drive sont pour le produit cru
const COOK = { pates: 2.4, riz: 2.6, pdt: 1 };
const PARTS = [['auto', 'Auto'], [0.75, 'Petite'], [1, 'Normale'], [1.25, 'Grande'], [1.5, 'Très grande']];
const starchCat = n => { n = norm(n); if (/pate a pizza|feuillet|puree/.test(n)) return null; if (/pates?\b|penne|serpentini|coquillette|spaghetti|tagliatelle|macaroni|lasagne|crozet/.test(n)) return 'pates'; if (/\briz\b|semoule|couscous|quinoa|boulgour/.test(n)) return 'riz'; if (/pommes? de terre|grenaille|frites?|rostis?|gnocchi/.test(n)) return 'pdt'; return null; };
const defStarch = () => Object.fromEntries(STARCH.map(([k, , v]) => [k, v]));
const profs = () => MM()?.S?.mxp || {};
const ME_K = 'mx:me';
let me = (() => { try { return localStorage.getItem(ME_K) || ''; } catch (e) { return ''; } })();
const P = () => (me && profs()[me]) || null;
function setProfile(id, obj) { MM()?.setMany?.({ [`mxp.${id}`]: obj }); }

/* ---------- Journal (sur ce téléphone, un par profil) ---------- */
const blank = () => ({ foods: {}, recent: [], weights: {}, days: {}, favs: [], meals: {}, meas: {} });
const keyFor = id => 'mx:v1:' + id;
let FOODS = (() => { try { return JSON.parse(localStorage.getItem('mx:foods')) || {}; } catch (e) { return {}; } })();
function load(id) {
 let d = null;
 try { d = JSON.parse(localStorage.getItem(keyFor(id))); } catch (e) {}
 if (!d) { try { const old = localStorage.getItem('mx:v1'); if (old && !localStorage.getItem('mx:migrated')) { d = JSON.parse(old); localStorage.setItem('mx:migrated', id); Object.assign(FOODS, d.foods || {}); } } catch (e) {} }
 const x = { ...blank(), ...(d || {}) }; x.foods = FOODS; return x;
}
let X = me ? load(me) : { ...blank(), foods: FOODS };
function saveLocal() {
 try { localStorage.setItem('mx:foods', JSON.stringify(FOODS)); if (me) { const { foods, profile, ...r } = X; localStorage.setItem(keyFor(me), JSON.stringify(r)); } }
 catch (e) { toast('Mémoire du téléphone pleine : exporte une sauvegarde (Objectifs)'); }
}
function save() { saveLocal(); clearTimeout(syncT); syncT = setTimeout(syncOut, 1200); }
function useProfile(id) { me = id; try { localStorage.setItem(ME_K, id); } catch (e) {} X = load(id); SENT = {}; SYNC_S = null; }

/* ---------- Journal partagé entre les appareils du même profil ----------
   Les 28 derniers jours (format compact), les pesées, mensurations, favoris et repas enregistrés
   vont dans le foyer sous mxj / mxw / mxu. L'historique complet reste sur chaque téléphone. */
const SYNC_DAYS = 28;
let syncT = 0, SENT = {}, SYNC_S = null;
const packE = e => [e.id, e.meal, e.name, Math.round(e.grams * 10) / 10, ...['kcal', 'p', 'c', 'f'].map(k => Math.round((e.per100?.[k] || 0) * 10) / 10),
 { ...Object.fromEntries(Object.entries({ fid: e.foodId, pcs: e.pcs, ul: e.ul, q: e.quick ? 1 : 0, src: e.src, b: e.brand }).filter(([, v]) => v)), ...(e.per100?.al != null ? { al: e.per100.al } : {}) }];
const unpackE = a => { const x = a[8] || {}; return { id: a[0], meal: a[1], name: a[2], grams: a[3], per100: { kcal: a[4], p: a[5], c: a[6], f: a[7], ...(x.al != null ? { al: x.al } : {}) }, ...(x.fid ? { foodId: x.fid } : {}), ...(x.pcs ? { pcs: x.pcs, ul: x.ul } : {}), ...(x.q ? { quick: true } : {}), ...(x.src ? { src: x.src } : {}), ...(x.b ? { brand: x.b } : {}) }; };
const packD = d => ({ e: (d.entries || []).map(packE), w: d.wl ?? (d.water ? d.water * 0.25 : 0), ...(d.type ? { t: d.type } : {}) });
const packU = () => ({ favs: X.favs || [], meals: X.meals || {}, recent: (X.recent || []).slice(0, 30) });
function syncOut() {
 const m = MM(); if (!m?.setMany || !me || !P()) return;
 const ops = {}, cut = addDays(today(), -SYNC_DAYS), rem = m.S?.mxj?.[me] || {};
 Object.entries(X.days).forEach(([d, v]) => { if (d < cut) return; const pk = packD(v), js = JSON.stringify(pk); if (SENT['d' + d] === js) return; if (!v.entries?.length && !pk.w && !rem[d]) return; SENT['d' + d] = js; v.u = Date.now(); ops[`mxj.${me}.${d}`] = { ...pk, u: v.u }; });
 Object.keys(rem).forEach(d => { if (d < cut) ops[`mxj.${me}.${d}`] = undefined; });
 const w = JSON.stringify({ w: X.weights, m: X.meas || {} }); if (SENT.w !== w) { SENT.w = w; ops[`mxw.${me}`] = { w: X.weights, m: X.meas || {} }; }
 const u = JSON.stringify(packU()); if (SENT.u !== u) { SENT.u = u; X.uu = Date.now(); ops[`mxu.${me}`] = { ...packU(), uu: X.uu }; }
 if (Object.keys(ops).length) { saveLocal(); m.setMany(ops); }
}
function syncIn() {
 const S = MM()?.S; if (!S || !me || SYNC_S === S) return; SYNC_S = S;
 let ch = false;
 Object.entries(S.mxj?.[me] || {}).forEach(([d, r]) => {
  const l = X.days[d];
  if (l && (l.u || 0) >= (r.u || 0)) return;
  const old = Object.fromEntries((l?.entries || []).map(e => [e.id, e]));
  X.days[d] = { entries: (r.e || []).map(a => { const e = unpackE(a); return old[e.id]?.parts ? { ...e, parts: old[e.id].parts } : e; }), wl: r.w || 0, ...(r.t ? { type: r.t } : {}), u: r.u };
  SENT['d' + d] = JSON.stringify(packD(X.days[d])); ch = true;
 });
 const w = S.mxw?.[me]; if (w) { const nw = { ...X.weights, ...(w.w || {}) }, nm = { ...(X.meas || {}), ...(w.m || {}) }; if (JSON.stringify(nw) !== JSON.stringify(X.weights) || JSON.stringify(nm) !== JSON.stringify(X.meas || {})) { X.weights = nw; X.meas = nm; ch = true; } }
 const u = S.mxu?.[me]; if (u && (u.uu || 0) > (X.uu || 0)) { X.favs = u.favs || []; X.meals = u.meals || {}; X.recent = u.recent || []; X.uu = u.uu; SENT.u = JSON.stringify(packU()); ch = true; }
 if (ch) saveLocal();
 // premier passage sur cet appareil : envoie ce qui manque
 clearTimeout(syncT); syncT = setTimeout(syncOut, 1500);
}
try { navigator.storage?.persist?.(); } catch (e) {}
const dayOf = d => X.days[d] || (X.days[d] = { entries: [], water: 0 });
const peek = d => X.days[d] || { entries: [], water: 0 };
const targets = () => P()?.targets || DEF;
const mac = e => { const g = (+e.grams || 0) / 100, q = e.per100 || {}; return { kcal: (q.kcal || 0) * g, p: (q.p || 0) * g, c: (q.c || 0) * g, f: (q.f || 0) * g, al: (q.al || 0) * g }; };
const totals = es => es.reduce((a, e) => { const m = mac(e); a.kcal += m.kcal; a.p += m.p; a.c += m.c; a.f += m.f; a.al += m.al; return a; }, { kcal: 0, p: 0, c: 0, f: 0, al: 0 });

/* ---------- Aliments courants (valeurs moyennes pour 100 g) ---------- */
const BASE = [
 ['Blanc de poulet cuit',165,31,0,3.6,120,'1 filet'],['Escalope de dinde crue',105,23,0,1.5,120,'1 escalope'],['Steak haché 5 % cru',125,21,0,5,100,'1 steak'],
 ['Bœuf (bavette) crue',140,21,0,6,150,'1 pièce'],['Jambon blanc',115,20,0.8,3.5,40,'1 tranche'],['Saumon cru',200,20,0,13,125,'1 pavé'],
 ['Cabillaud cru',75,17,0,0.7,150,'1 filet'],['Thon au naturel égoutté',115,26,0,1,100,'1 boîte'],['Sardines à l’huile égouttées',220,24,0,14,85,'1 boîte'],
 ['Crevettes cuites',95,21,0,1.2,100,''],['Œuf entier',143,12.6,0.7,9.5,55,'1 œuf'],['Blanc d’œuf',52,11,0.7,0.2,33,'1 blanc'],['Tofu ferme',120,13,2,7,100,''],
 ['Riz blanc cuit',130,2.7,28,0.3,150,'1 portion'],['Riz complet cuit',120,2.7,25,0.9,150,'1 portion'],['Riz cru',355,7.5,78,0.8,70,'1 portion'],
 ['Pâtes cuites',150,5.3,30,0.9,180,'1 portion'],['Pâtes crues',355,12.5,71,1.5,80,'1 portion'],['Semoule cuite',115,4,23,0.5,150,'1 portion'],
 ['Quinoa cuit',120,4.4,21,1.9,150,'1 portion'],['Pommes de terre cuites',80,2,17,0.1,150,'1 portion'],['Patate douce cuite',90,2,20,0.1,150,'1 portion'],
 ['Frites',290,3.4,36,14,150,'1 portion'],['Lentilles cuites',116,9,17,0.4,150,'1 portion'],['Pois chiches cuits',164,8.9,22,2.6,150,'1 portion'],
 ['Flocons d’avoine',375,13,58,7,40,'1 bol'],['Muesli',375,10,60,8,50,'1 bol'],['Corn flakes',375,7,84,0.9,30,'1 bol'],
 ['Baguette',270,9,55,1.2,50,'1/5 de baguette'],['Pain complet',245,9,41,3.5,35,'1 tranche'],['Pain de mie',265,8.5,47,4.5,25,'1 tranche'],
 ['Wrap / tortilla',310,8,50,8,60,'1 wrap'],['Croissant',410,8,45,21,60,'1 croissant'],['Galette de riz',390,8,81,3,9,'1 galette'],['Galette de blé noir',190,6,38,1.3,42,'1 galette'],['Crêpe',280,7,42,8,50,'1 crêpe'],
 ['Brocoli cuit',29,2.8,2.4,0.4,150,''],['Haricots verts',25,1.8,3.6,0.2,150,''],['Carottes',36,0.8,7,0.3,100,''],['Tomate',18,0.9,2.8,0.2,120,'1 tomate'],
 ['Courgette',17,1.2,2,0.3,150,''],['Salade verte',15,1.3,1.5,0.2,50,''],['Concombre',13,0.6,2,0.1,100,''],['Avocat',200,1.8,1,20,80,'½ avocat'],
 ['Banane',90,1.1,20,0.3,120,'1 banane'],['Pomme',53,0.3,11.6,0.2,150,'1 pomme'],['Orange',46,0.9,9,0.1,150,'1 orange'],['Kiwi',60,1,11,0.6,75,'1 kiwi'],
 ['Fraises',35,0.7,6,0.3,150,''],['Raisin',70,0.6,16,0.2,125,''],['Lait demi-écrémé',46,3.3,4.8,1.6,250,'1 verre'],['Yaourt nature',60,4,5,3,125,'1 pot'],
 ['Skyr nature',60,11,4,0.2,150,'1 pot'],['Fromage blanc 0 %',46,7.5,4,0.2,100,''],['Emmental',380,28,0,30,30,'1 portion'],['Mozzarella',240,18,1,18,60,''],
 ['Camembert',290,20,0,23,30,'1 portion'],['Beurre',745,0.7,0.6,82,10,'1 noisette'],['Huile d’olive',900,0,0,100,10,'1 c. à soupe'],
 ['Amandes',620,25,9,52,30,'1 poignée'],['Noix',690,15,7,65,30,'1 poignée'],['Beurre de cacahuète',620,25,13,50,15,'1 c. à soupe'],
 ['Chocolat noir 70 %',570,8,33,43,20,'2 carreaux'],['Miel',330,0.4,82,0,10,'1 c. à café'],['Sucre',400,0,100,0,5,'1 morceau'],
 ['Whey (protéine en poudre)',380,78,6,5,30,'1 dose'],['Houmous',280,8,11,21,30,''],['Pizza',250,11,30,9,150,'1 part'],
 ['Jus d’orange',45,0.7,10,0.1,200,'1 verre'],['Soda sucré',42,0,10.6,0,330,'1 canette'],['Bière',43,0.4,3.5,0,250,'1 demi'],['Vin rouge',85,0.1,0.3,0,125,'1 verre'],
].map(([name, kcal, p, c, f, serving, servingLabel], i) => ({ id: 'b' + i, name, per100: { kcal, p, c, f }, serving, servingLabel, base: true }))
 .map(f => /^(Bière|Vin rouge)$/.test(f.name) ? { ...f, hide: true } : f)
 .concat((window.ALIM || []).map(([name, kcal, p, c, f, serving, servingLabel], i) => ({ id: 'a' + i, name, per100: { kcal, p, c, f }, serving, servingLabel, base: true })))
 // Boissons alcoolisées : valeurs pour 100 ml, « grams » = ml. al = grammes d'alcool (7 kcal/g, comptés dans les kcal)
 .concat((window.BOISSONS || []).map(([name, al, c, p, f, sv, syn], i) => ({ id: 'v' + i, name, per100: { kcal: Math.round(7 * al + 4 * c + 4 * p + 9 * f), p, c, f, al }, serving: sv[0][1], servingLabel: '1 ' + sv[0][0], unit: { g: sv[0][1], l: sv[0][0] }, sv, syn, drink: true, cat: dCat(name, al), base: true })))
 // Apéro de marque (chips, biscuits, cacahuètes) : pour 100 g, portion d'une poignée
 .concat((window.APERO || []).map(([name, brand, kcal, p, c, f, syn], i) => ({ id: 'ap' + i, name, brand, per100: { kcal, p, c, f }, serving: 30, servingLabel: '1 poignée', syn, apero: true, base: true })))
 .concat((window.EXTRAS || []).map(([id, name, fam, kcal, p, c, f, serving, servingLabel, syn]) => ({ id, name, per100: { kcal, p, c, f }, serving, servingLabel, syn, base: true, [fam]: true, extra: true })))
 // Fast food : valeurs officielles par produit, ramenées à 100 g pour le calcul
 .concat((window.FASTFOOD || []).map(([name, brand, ul, g, kcal, p, c, f, syn, dp], i) => { const k = 100 / g, r = v => Math.round(v * k * 100) / 100; return { id: 'ff' + i, name, brand, per100: { kcal: r(kcal), p: r(p), c: r(c), f: r(f) }, serving: g, servingLabel: '1 ' + ul, unit: { g, l: ul }, syn, dp: dp || 1, ff: true, base: true }; }));
function dCat(n, al) { if (!al) return 'Sodas et jus'; n = norm(n); return /biere|panache|monaco|cidre/.test(n) ? 'Bières et cidres' : /vin|champagne|cremant|kir|porto|martini|sangria/.test(n) ? 'Vins et champagne' : al >= 13 && !/punch|margarita|caipi|cosmo/.test(n) ? 'Alcools forts' : 'Cocktails'; }
const isDrink = f => !!f && (f.drink || f.per100?.al != null);
const UM = f => isDrink(f) ? 'ml' : 'g';
const vol = ml => ml >= 1000 ? d1(ml / 1000) + ' l' : ml >= 100 && ml % 10 === 0 ? d1(ml / 10) + ' cl' : fmt(ml) + ' ml';
// verre standard en France : 10 g d'alcool pur
const alcTxt = al => `Alcool ${d1(al)} g · ${al < 0.5 ? 'moins d’un verre standard' : '≈ ' + nb(Math.max(0.5, Math.round(al / 10 * 2) / 2)) + ' verre' + (al >= 15 ? 's' : '') + ' standard'}`;

/* ---------- Valeurs des produits du drive (pour 100 g) ----------
   [motif dans le nom, kcal, prot, gluc, lip, poids du paquet si absent du nom, poids d'une pièce]  */
const NUT = [
 [/charcuterie/,300,20,1,24,300],[/fromage a raclette|raclette/,340,24,0.5,27,400],[/fromage fondu/,270,13,6,21,200,20,'tranche'],
 [/tomates? cerises?/,20,0.9,3,0.3,250],[/tomates? (pelees|pulpe|concass)/,24,1.1,3.6,0.2,400],[/concentre de tomate/,85,4.5,13,0.5,210],
 [/bolognaise/,90,4,6,5,400],[/carbonara/,105,3,5,8.5,370],[/pesto/,380,5,9,35,190],[/sauce (tomate|provencale)/,55,1.5,7,2,650],
 [/sauce blanche/,330,1.5,8,32,250],[/sauce crudites/,250,1,10,22,450],[/tomate/,19,0.9,3,0.2,750],
 [/concombre/,13,0.6,2,0.1,350],[/champignon/,22,3,0.5,0.3,200],[/brioche/,330,9,52,8,485,30,'tranche'],[/pain de mie/,265,8.5,47,4.5,500,25,'tranche'],
 [/wrap|tortilla/,300,8,50,7,370,62,'wrap'],[/pains? burger/,300,9,50,7,300,75,'pain'],[/pita/,270,9,52,2,420,70,'pita'],[/hot.?dog/,270,8.5,50,4,330,55,'pain'],
 [/panini/,270,9,50,3.5,400,100,'panini'],[/baguette/,270,9,55,1.2,250],[/galettes? de riz/,450,7,70,15,100,10,'galette'],[/ble noir|sarrasin/,190,6,38,1.3,250,42,'galette'],[/crepe/,280,7,42,8,300,50,'crêpe'],[/coques? tacos/,480,6,63,22,150,12,'coque'],
 [/(^|[^b])oeufs?\b/,143,12.6,0.7,9.5,330,55,'œuf'],[/mimolette/,350,28,0,27,200],[/emmental|gruyere/,380,28,0,30,500],[/mozzarella/,240,18,1,18,125],
 [/feta/,270,16,1,22,150],[/parm/,400,33,0,29,60],[/cheddar/,380,23,1,32,200],[/reblochon/,330,20,0,28,450],[/boursin/,400,7,3,40,150],
 [/creme fraiche legere|creme legere/,160,2.8,4,15,500],[/creme/,300,2.4,3,30,200],[/beurre leger/,380,1,1,41,250],[/beurre/,745,0.7,0.6,82,250],
 [/yaourts? nature/,45,4.5,5.5,0.1,500,125,'pot'],[/yaourt/,50,4,7.5,0.1,500,125,'pot'],[/lait de coco/,170,1.5,2.5,17,400],
 [/allumettes? de bacon|lardon|bacon/,230,17,0.5,18,200],[/allumettes? de jambon/,120,20,1,4,150],[/jambon/,115,20,0.8,3.5,240,40,'tranche'],
 [/cordons? bleus?/,240,13,17,13,400,100,'cordon bleu'],[/escalopes? panees?/,230,14,15,13,400],[/tenders?|nuggets?/,230,15,18,11,500],[/kebab/,200,18,3,13,400],
 [/cuisses? de poulet/,190,18,0,13,1000],[/poulet/,110,23.5,0,1.5,720],[/dinde/,105,23,0,1.5,480,120,'escalope'],[/filet mignon/,125,21,0,4.5,500],
 [/roti de porc/,150,22,0,6.5,800],[/saute de porc/,160,20,0,9,600],[/steak hache|viande hachee|hache/,125,21,0,5,400,100,'steak'],[/boulettes/,230,16,6,16,400],
 [/bourguignon/,135,21,0,5.5,800],[/lanieres de boeuf|fajitas/,130,21,0,5,400],[/paupiettes?/,210,15,3,15,500,125,'paupiette'],[/merguez/,290,15,1,25,330,55,'merguez'],
 [/chipolata/,260,14,1,22,330,55,'chipolata'],[/knack/,270,12,1,24,350,35,'saucisse'],[/chorizo/,450,24,1.5,39,225],[/thon/,115,26,0,1,140],
 [/frites? (four|allumette)/,160,2.5,24,5.5,700],[/frites?/,150,2.5,22,5,650],[/rostis?/,170,2.5,22,8,600],
 [/grenaille|pommes? de terre/,80,2,17,0.1,1000],[/puree/,350,8,75,1,500],[/gnocchi/,150,3.5,32,0.5,500],
 [/poivron/,25,0.9,4.5,0.2,600],[/courgette/,17,1.2,2,0.3,1000],[/ratatouille/,55,1.2,5,3,750],[/petits? pois/,65,5,8,0.5,560],
 [/haricots? verts/,25,1.6,3,0.1,440],[/haricots? rouges/,80,5.5,12,0.4,400],[/flageolet/,80,6,10,0.5,265],[/mais/,100,3,17,1.5,420],
 [/brocoli/,30,2.8,2.5,0.4,1000],[/oignon/,35,1.2,6,0.2,1000],[/carotte/,36,0.8,7,0.3,1000],[/poelee|legumes/,60,2,7,2.5,750],
 [/potiron|veloute|soupe/,40,1,5,1.5,1000],[/riz/,355,7.5,78,0.8,500],[/couscous|semoule/,360,12,72,1.5,500],[/lasagne/,355,12.5,71,1.5,500],
 [/crozet/,355,12,71,1.5,400],[/pate a pizza/,270,7.5,50,4,260],[/feuillet/,400,5.5,38,25,230],
 [/pates?|penne|serpentini|coquillette|spaghetti|tagliatelle|macaroni/,355,12.5,71,1.5,500],
 [/moutarde/,150,7,4,11,360],[/ketchup/,102,1.2,23,0.1,570],[/mayonnaise/,700,1.3,1.5,77,500],[/curry|epice|herbes/,0,0,0,0,50],
 [/gaufre/,400,6,50,19,300],[/chips/,530,6,50,33,120],
];
const prodKey = n => norm(n).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);
/* Valeurs moyennes d'un produit : l'aliment courant qui correspond bien (skyr, bruschetta…), sinon le type de produit (NUT),
   sinon l'aliment courant le plus proche. Le poids du paquet et des pièces vient toujours de NUT quand il le connaît. */
function nutOfAvg(name) {
 const n = norm(name), r = NUT.find(x => x[0].test(n)), m = window.MATCH?.best(name, BASE);
 const pk = r ? { pk: r[5] || 0, u: r[6] || 0, ul: r[7] || '' } : { pk: 0, u: 0, ul: '' };
 if (m && (m.s >= 0.75 || !r)) { const same = r && Math.abs(r[1] - m.f.per100.kcal) <= Math.max(15, r[1] * 0.25); return { per100: { ...m.f.per100 }, ...(same ? pk : { pk: 0, u: 0, ul: '' }), like: m.f.name }; }
 return r ? { per100: { kcal: r[1], p: r[2], c: r[3], f: r[4] }, ...pk } : null;
}
function nutOf(name) { const fp = MM()?.S?.mxprod?.[prodKey(name)]; if (fp?.per100 && fp.ok !== false) return { per100: fp.per100, pk: fp.pk || 0, u: fp.u || 0, exact: true };
 return nutOfAvg(name); }
/* Poids d'une pièce (galette, œuf, tranche…) : paquet ÷ nombre de pièces s'il est dans le nom */
function unitW(name, nu) { if (!nu?.ul) return 0; const c = MM()?.prodC?.(name) || 0, w = MM()?.prodW?.(name) || 0; return c && w ? w / c : nu.u || 0; }
const plural = (n, w) => n > 1 ? w.replace(/^(\S+?)([^sxz.])(?=\s|$)/, '$1$2s') : w;
const nb = n => String(Math.round(n * 2) / 2).replace('.', ',');
function unitOf(f) {
 if (f?.unit?.g) return f.unit;
 if (!f?.serving) return null;
 const m = String(f.servingLabel || '').trim().match(/^(?:1|une?)\s+(.+)$/i); if (!m) return null;
 const l = m[1].trim(); if (/^portion|\d/.test(l) || l.length > 22) return null;
 return { g: f.serving, l };
}
function packW(name, nu) { const m = MM(); const w = m?.prodW?.(name) || 0; if (w) return w; const c = m?.prodC?.(name) || 0; if (nu.u && c) return c * nu.u; return nu.pk || 0; }

/* Portion d'un plat pour un profil : les ingrédients sont en paquets pour 4 personnes.
   Féculents = quantité du profil (poids cuit) ; le reste = ¼ du plat × la part du profil. */
function dishParts(name, prof) {
 const m = MM(); if (!m || !name) return null;
 const pl = m.platFor(name); if (!pl?.ing?.length) return { name, missing: true };
 const st = { ...defStarch(), ...(prof?.starch || {}) }, part = +prof?.part || 1, unknown = [], rows = [];
 pl.ing.forEach(g => {
  const nu = nutOf(g.n); const w = nu ? packW(g.n, nu) : 0;
  if (!nu || !w) { unknown.push(g.n); return; }
  const av = nutOfAvg(g.n), uw = unitW(g.n, av);
  rows.push({ n: g.n, base: (+g.q || 0) * w / 4, per100: nu.per100, cat: starchCat(g.n), ug: uw, ul: av?.ul || '' });
 });
 if (!rows.length) return { name: pl.nom, missing: true, unknown };
 const sum = {}; rows.forEach(r => { if (r.cat) sum[r.cat] = (sum[r.cat] || 0) + r.base; });
 const cooked = (p, c) => { const k = COOK[c] || 1, o = {}; for (const x in p) o[x] = Math.round(p[x] / k * 10) / 10; return o; };
 const parts = rows.filter(r => r.base > 0).map(r => {
  const g = Math.round(r.cat ? st[r.cat] * (sum[r.cat] ? r.base / sum[r.cat] : 1) : r.base * part);
  if (!r.cat && r.ug) { const pcs = Math.max(0.5, Math.round(g / r.ug * 2) / 2); return { n: r.n, cat: null, per100: r.per100, ug: r.ug, ul: r.ul, pcs, g: Math.round(pcs * r.ug) }; }
  return { n: r.n, cat: r.cat, per100: r.cat ? cooked(r.per100, r.cat) : r.per100, g };
 });
 // Le nom du plat annonce un ingrédient absent de sa fiche (ex. omelette sans œufs) : on l'ajoute avec une portion type
 const has = re => parts.some(r => re.test(norm(r.n))) || pl.ing.some(g => re.test(norm(g.n)));
 const dn = norm(pl.nom), added = [];
 const MISS = [
  [/omelette|oeuf/, /(^|[^b])oeufs?\b/, () => ({ n: 'Œufs (absents du plat)', per100: { kcal: 143, p: 12.6, c: 0.7, f: 9.5 }, ug: 55, ul: 'œuf', pcs: 2, g: 110 })],
  [/\briz\b/, /\briz\b/, () => ({ n: 'Riz (absent du plat)', cat: 'riz', per100: cooked({ kcal: 355, p: 7.5, c: 78, f: 0.8 }, 'riz'), g: st.riz })],
  [/pates|spaghetti|penne|tagliatelle|coquillette/, /pates?|spaghetti|penne|tagliatelle|coquillette|serpentini|macaroni/, () => ({ n: 'Pâtes (absentes du plat)', cat: 'pates', per100: cooked({ kcal: 355, p: 12.5, c: 71, f: 1.5 }, 'pates'), g: st.pates })],
  [/frites|pommes? de terre|puree/, /frites?|pommes? de terre|grenaille|puree|rosti/, () => ({ n: 'Pommes de terre (absentes du plat)', cat: 'pdt', per100: { kcal: 80, p: 2, c: 17, f: 0.1 }, g: st.pdt })],
  [/poulet/, /poulet|tenders|nugget/, () => ({ n: 'Poulet (absent du plat)', per100: { kcal: 110, p: 23.5, c: 0, f: 1.5 }, g: Math.round(120 * part) })],
  [/steak|hache/, /steak|hache/, () => ({ n: 'Steak haché (absent du plat)', per100: { kcal: 125, p: 21, c: 0, f: 5 }, ug: 100, ul: 'steak', pcs: 1, g: 100 })],
  [/jambon/, /jambon/, () => ({ n: 'Jambon (absent du plat)', per100: { kcal: 115, p: 20, c: 0.8, f: 3.5 }, ug: 40, ul: 'tranche', pcs: 1, g: 40 })],
  [/fromage|raclette|tartiflette|croque/, /fromage|emmental|gruyere|mozzarella|cheddar|raclette|reblochon|parm|feta|mimolette|boursin/, () => ({ n: 'Fromage (absent du plat)', per100: { kcal: 380, p: 26, c: 0.5, f: 30 }, g: Math.round(30 * part) })],
 ];
 MISS.forEach(([inName, inIng, mk]) => { if (inName.test(dn) && !has(inIng)) { const r = { ...mk(), added: true }; parts.push(r); added.push(r.n.replace(/ \(.*$/, '')); } });
 return { name: pl.nom, parts, unknown, added };
}
function partsNut(parts) {
 const tot = { kcal: 0, p: 0, c: 0, f: 0 }; let grams = 0;
 parts.forEach(r => { grams += r.g; for (const k in tot) tot[k] += r.per100[k] * r.g / 100; });
 const per100 = {}; for (const k in tot) per100[k] = grams ? tot[k] / grams * 100 : 0;
 return { grams, per100, tot };
}
function dishNut(name, prof = P()) { const d = dishParts(name, prof); if (!d || d.missing) return d; return { ...d, ...partsNut(d.parts) }; }

/* ---------- Open Food Facts ---------- */
const OFF = 'https://world.openfoodfacts.org';
const OFF_FIELDS = 'code,nutrition_data_per,product_name,product_name_fr,product_name_en,generic_name_fr,generic_name,abbreviated_product_name,brands,quantity,nutriments,serving_quantity,serving_size';
// Open Food Facts renvoie parfois la marque sous forme d'étiquette technique (« xx:carrefour-classic ») : on la remet en clair
const marque = b => { const t = String(b || '').trim(); return /^[a-z]{2}:/.test(t) ? t.slice(3).replace(/-/g, ' ').replace(/(^| )\p{Ll}/gu, c => c.toUpperCase()).trim() : t; };
function offToFood(p, code) {
 const n = p.nutriments || {};
 // calories : kcal, sinon kJ, sinon recalculées depuis les macros
 // valeurs pour 100 g ; sinon « préparé » (soupes, boissons en poudre) ; sinon par portion ramenées à 100 g
 const sq = num(p.serving_quantity), V = {};
 for (const k of ['energy-kcal', 'energy-kj', 'energy', 'proteins', 'carbohydrates', 'fat']) {
  V[k] = n[k + '_100g'] ?? n[k + '_prepared_100g'] ?? (sq > 0 && n[k + '_serving'] != null ? num(n[k + '_serving']) * 100 / sq : null);
 }
 const mp = ['proteins', 'carbohydrates', 'fat'].every(k => V[k] != null);
 const kj = V['energy-kj'] ?? V.energy;
 const kc = V['energy-kcal'] ?? (kj != null ? kj / 4.184 : mp ? num(V.proteins) * 4 + num(V.carbohydrates) * 4 + num(V.fat) * 9 : null);
 return {
  id: 'off-' + (code || p.code), name: String(p.product_name_fr || p.product_name || p.product_name_en || p.generic_name_fr || p.generic_name || p.abbreviated_product_name || '').trim(), brand: marque(String(p.brands || '').split(',')[0]),
  barcode: String(code || p.code || ''), per100: { kcal: num(kc), p: num(V.proteins), c: num(V.carbohydrates), f: num(V.fat) },
  serving: num(p.serving_quantity), servingLabel: String(p.serving_size || '').slice(0, 40), src: 'off', missing: kc == null
 };
}
const tfetch = (u, ms) => { const c = new AbortController(), t = setTimeout(() => c.abort(), ms); return fetch(u, { signal: c.signal }).finally(() => clearTimeout(t)); };
// UPC-E (8 chiffres commençant par 0 ou 1) : forme longue UPC-A, sous laquelle Open Food Facts range le produit
function upcE(c) {
 if (!/^[01]\d{7}$/.test(c)) return null; const d = c.slice(1, 7), l = d[5]; let m;
 if (l < '3') m = d.slice(0, 2) + l + '0000' + d.slice(2, 5); else if (l === '3') m = d.slice(0, 3) + '00000' + d.slice(3, 5); else if (l === '4') m = d.slice(0, 4) + '00000' + d[4]; else m = d.slice(0, 5) + '0000' + l;
 return c[0] + m + c[7];
}
const codeVars = c => { const v = [c]; if (c.length === 12) v.push('0' + c); if (c.length === 13 && c[0] === '0') v.push(c.slice(1)); if (c.length === 14 && c[0] === '0') v.push(c.slice(1)); const e = upcE(c); if (e) v.push(e, '0' + e); return [...new Set(v)]; };
// étiquette imprimée par le magasin (rayon coupe, boucherie, fruits pesés) : code qui commence par 2, propre au magasin et au poids
const inStore = c => c.length === 13 && c[0] === '2';
/* Open Food Facts est parfois lent (réseau du magasin) : on laisse plus de temps et on réessaie une fois sur un autre serveur. */
async function offGet(path) {
 let last;
 for (const [host, ms] of [[OFF, 9000], ['https://fr.openfoodfacts.org', 15000]]) {
  if (!navigator.onLine) throw new Error('hors ligne');
  try { const r = await tfetch(host + path, ms); if (r.ok || r.status === 404) return r; last = new Error('Open Food Facts ne répond pas (' + r.status + ')'); }
  catch (e) { last = e; }
 }
 throw last;
}
async function offProduct(code) {
 // essaie aussi l'autre écriture du même code (12 ou 13 chiffres) ; garde la fiche la plus complète
 let best = null;
 for (const c of codeVars(code)) {
  let r; try { r = await offGet(`/api/v2/product/${encodeURIComponent(c)}.json?fields=${OFF_FIELDS}`); } catch (e) { if (best) break; throw e; }
  if (r.status === 404) continue;
  const j = await r.json(); if (j.status !== 1 || !j.product) continue;
  const f = { ...offToFood(j.product, code), id: 'off-' + code, barcode: code };
  if (f.name && !f.missing) return f; if (!best) best = f;
 }
 return best;
}
/* Recherche en ligne : le moteur rapide d'Open Food Facts (search-a-licious) d'abord, l'ancien en secours.
   Résultats gardés 7 jours sur le téléphone : la même recherche revient tout de suite. */
const OFFQ = (() => { try { return JSON.parse(localStorage.getItem('mx:offq')) || {}; } catch (e) { return {}; } })();
Object.values(OFFQ).forEach(c => c.r?.forEach(f => { f.brand = marque(f.brand); }));
async function offFast(q) {
 const r = await tfetch(`https://search.openfoodfacts.org/search?q=${encodeURIComponent(q)}&langs=fr&page_size=40&fields=${OFF_FIELDS}`, 6000);
 if (!r.ok) throw new Error('Recherche indisponible (' + r.status + ')');
 const j = await r.json(); return (j.hits || []).map(p => offToFood(p, p.code)).filter(f => f.name && !f.missing);
}
async function offSlow(q) {
 const r = await tfetch(`${OFF}/cgi/search.pl?search_terms=${encodeURIComponent(q)}&search_simple=1&action=process&json=1&page_size=30&fields=${OFF_FIELDS}`, 12000);
 if (!r.ok) throw new Error('Recherche indisponible (' + r.status + ')');
 const j = await r.json(); return (j.products || []).map(p => offToFood(p, p.code)).filter(f => f.name && !f.missing);
}
async function offSearch(q) {
 const k = norm(q).trim(), c = OFFQ[k]; if (c && Date.now() - c.t < 7 * 864e5) return c.r;
 if (!navigator.onLine) { if (c) return c.r; throw new Error('hors ligne'); }
 let r; try { r = await offFast(q); if (!r.length) r = await offSlow(q); } catch (e) { r = await offSlow(q); }
 // les produits dont le nom contient tous les mots cherchés d'abord
 const w = k.split(/\s+/).filter(Boolean), sc = f => { const s = norm(f.name + ' ' + f.brand); return w.filter(x => s.includes(x)).length * 2 + (norm(f.name).startsWith(w[0] || '') ? 1 : 0); };
 r = r.map((f, i) => ({ f, s: sc(f), i })).sort((a, b) => b.s - a.s || a.i - b.i).map(o => o.f).slice(0, 30);
 OFFQ[k] = { t: Date.now(), r }; const ks = Object.keys(OFFQ); if (ks.length > 60) ks.sort((a, b) => OFFQ[a].t - OFFQ[b].t).slice(0, ks.length - 60).forEach(x => delete OFFQ[x]);
 try { localStorage.setItem('mx:offq', JSON.stringify(OFFQ)); } catch (e) {}
 return r;
}

/* ---------- État de l'écran ---------- */
let sub = 'jour', day = today(), range = 7, SH = null, G = null, RO = null, stream = null, scanTimer = 0, zx = null, busy = false;
const allFoods = () => [...Object.values(X.foods), ...BASE];
let FPC = { s: null, v: [] };
function fpFoods() {
 const m = MM(); if (!m?.foyerProducts) return [];
 if (FPC.s === m.S) return FPC.v;
 FPC = { s: m.S, v: fpFoods0(m) }; return FPC.v;
}
function fpFoods0(m) {
 const out = new Map();
 m.foyerProducts().forEach(x => { const nu = nutOf(x.n); if (!nu) return; const k = prodKey(x.n), fp = m.S?.mxprod?.[k];
  const w = packW(x.n, nu), uw = unitW(x.n, nutOfAvg(x.n)), ul = nutOfAvg(x.n)?.ul;
  out.set(k, { id: 'fp:' + k, name: fp?.name || x.n, brand: fp?.brand || '', per100: nu.per100, serving: fp?.serving || (uw ? Math.round(uw) : 0), servingLabel: fp?.servingLabel || (uw ? '1 ' + ul : ''), fp: true, exact: !!nu.exact, pack: w }); });
 Object.entries(m.S?.mxprod || {}).forEach(([k, fp]) => { if (!out.has(k) && fp.per100 && fp.ok !== false) out.set(k, { id: 'fp:' + k, name: fp.name, brand: fp.brand || '', per100: fp.per100, serving: fp.serving || 0, servingLabel: fp.servingLabel || '', fp: true, exact: true }); });
 return [...out.values()].sort((a, b) => a.name.localeCompare(b.name));
}
/* Base étendue, chargée à la demande (première recherche, scan, ou peu après l'ouverture) :
   table Ciqual 2025 de l'Anses (aliments génériques français) + produits de marque de France et des pays voisins (Open Food Facts) */
const XT_SRC = ['aliments-ciqual.js', 'aliments-marques.js'], PAYS = { F: 'France', B: 'Belgique', S: 'Suisse', L: 'Luxembourg', D: 'Allemagne', E: 'Espagne', I: 'Italie' };
let XT = null, xtP = null;
function xtLoad() {
 if (xtP) return xtP;
 xtP = Promise.all(XT_SRC.map(src => new Promise(ok => { const s = document.createElement('script'); s.src = src; s.onload = s.onerror = () => ok(); document.head.appendChild(s); })))
  .then(() => {
   const c = (window.CIQUAL || []).map(([code, name, kcal, p, cg, f, serving, servingLabel, syn]) => ({ id: 'cq' + code, name, per100: { kcal, p, c: cg, f }, serving: serving || 0, servingLabel: servingLabel || '', base: true, ciq: true, _s: norm(name + ' ' + (syn || '')) }));
   const m = (window.MARQUES || []).map(([code, name, brand, kcal, p, cg, f, serving, pays, mag]) => ({ id: 'mq' + code, name, brand, barcode: code, per100: { kcal, p, c: cg, f }, serving: serving || 0, servingLabel: serving ? '1 portion' : '', pays: pays || '', mag: mag ? mag.split('|') : [], base: true, mq: true, _s: norm(name + ' ' + brand + ' ' + code + ' ' + (mag || '').replace(/\|/g, ' ')) }));
   const id = new Map(); c.forEach(f => id.set(f.id, f)); m.forEach(f => id.set(f.id, f));
   const bc = new Map(); m.forEach(f => bc.set(f.barcode, f));
   XT = { c, m, id, bc }; window.CIQUAL = window.MARQUES = null;
   if (SH?.mode === 'add' && $('#mxl')) $('#mxl').innerHTML = list();
  });
 return xtP;
}
const xtGet = id => /^(cq|mq)/.test(id) ? (XT ? XT.id.get(id) || null : (xtLoad(), null)) : null;
const xtCode = vs => XT ? vs.map(v => XT.bc.get(v)).find(Boolean) || null : null;
const getFood = id => X.foods[id] || BASE.find(f => f.id === id) || (String(id).startsWith('fp:') ? fpFoods().find(f => f.id === id) : null) || xtGet(String(id));
function byBarcode(c) {
 const vs = codeVars(String(c || '')); if (!vs[0]) return null;
 const mine = Object.values(X.foods).find(f => f.barcode && vs.includes(f.barcode)); if (mine) return mine;
 const S = MM()?.S || {};
 for (const v of vs) { const b = S.mxbc?.[v]; if (b?.per100) return { id: 'off-' + v, name: b.name, brand: b.brand || '', barcode: v, per100: { ...b.per100 }, serving: b.serving || 0, servingLabel: b.servingLabel || '', src: 'foyer' }; }
 const fp = Object.entries(S.mxprod || {}).find(([, p]) => p.barcode && vs.includes(p.barcode) && p.per100 && p.ok !== false);
 return fp ? { id: 'off-' + fp[1].barcode, name: fp[1].name, brand: fp[1].brand || '', barcode: fp[1].barcode, per100: { ...fp[1].per100 }, serving: fp[1].serving || 0, servingLabel: fp[1].servingLabel || '', src: 'foyer' } : null;
}
// chaque produit trouvé ou saisi est partagé avec le foyer : le prochain scan (de n'importe qui) le reconnaît, même hors connexion
function shareBC(f) {
 const c = String(f?.barcode || ''); if (!c || !f.per100 || !f.name || MM()?.S?.mxbc?.[c]?.per100) return;
 MM()?.setMany?.({ ['mxbc.' + c]: { name: f.name.slice(0, 80), brand: f.brand || '', per100: { ...f.per100 }, serving: f.serving || 0, servingLabel: f.servingLabel || '', at: today() } });
}
/* Repas repliés dans le journal (mémorisé sur le téléphone) */
const jFold = () => { try { return JSON.parse(localStorage.getItem('tf_jfold') || '{}'); } catch (e) { return {}; } };
const mealNow = () => { const h = new Date().getHours() + new Date().getMinutes() / 60; return h < 10.5 ? 'b' : h < 15 ? 'l' : h < 18 ? 's' : 'd'; };
const dLabel = d => d === today() ? 'Aujourd’hui' : d === addDays(today(), -1) ? 'Hier' : d === addDays(today(), 1) ? 'Demain' : parseYmd(d).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });

/* ---------- Styles propres à l'onglet ---------- */
document.head.insertAdjacentHTML('beforeend', `<style id="mx-css">
.mx-seg{margin:2px 0 12px}
.mx-i{flex:none;vertical-align:-3px}.mx-ib{display:inline-flex;align-items:center;justify-content:center;gap:7px}.mx-who{display:inline-flex;align-items:center;gap:6px;font-weight:600}
.opt .oi{color:var(--pri)}

.mx-sum{display:grid;grid-template-columns:132px minmax(0,1fr);gap:14px;align-items:center}
.mx-ring{position:relative;width:132px;height:132px}.mx-ring svg{width:100%;height:100%;transform:rotate(-90deg)}
.mx-ring circle{fill:none;stroke-width:12}.mx-ring .t{stroke:rgba(118,118,128,.14)}.mx-ring .v{stroke:#34C759;stroke-linecap:round;transition:stroke-dashoffset .5s ease}.mx-ring .v.over{stroke:var(--mp)}
.mx-rt{position:absolute;inset:0;display:grid;place-content:center;text-align:center;line-height:1.1}.mx-rt b{font-size:min(calc(28*var(--u)),38px);font-weight:700;letter-spacing:-.03em}.mx-rt span{font-size:var(--t-xs);color:var(--mut)}
.mx-eq{display:grid;gap:4px;font-size:var(--t-s)}.mx-eq div{display:flex;justify-content:space-between;gap:8px}.mx-eq b{font-variant-numeric:tabular-nums;white-space:nowrap}
.mx-m{display:grid;gap:9px;margin-top:14px}.mx-mr{display:grid;gap:3px}.mx-ml{display:flex;justify-content:space-between;font-size:var(--t-s)}.mx-ml b{font-variant-numeric:tabular-nums;white-space:nowrap}
.mx-bar{height:7px;border-radius:7px;background:rgba(118,118,128,.16);overflow:hidden}.mx-bar i{display:block;height:100%;border-radius:7px}
.mx-p{background:var(--mp)}.mx-c{background:var(--mc)}.mx-f{background:var(--mf)}
.mx-dot{display:inline-block;width:9px;height:9px;border-radius:50%;margin-right:6px;vertical-align:1px}
.mx-qa{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:10px}
.mx-add4{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px;margin-top:8px}.mx-add4 button{display:flex;flex-direction:column;align-items:center;gap:3px;padding:9px 2px;border-radius:14px;font-size:var(--t-s);font-weight:600;line-height:1.1;text-align:center}
.mx-dg{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin:6px 0 10px}.mx-dt{display:flex;flex-direction:column;align-items:center;gap:5px;padding:12px 4px 10px;border-radius:16px;background:var(--fill);color:var(--txt);font-size:var(--t-s);font-weight:600;text-align:center;line-height:1.15}.mx-dt svg{color:var(--pri)}
.mx-sz{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}.mx-sz button{display:flex;flex-direction:column;align-items:center;padding:10px 4px;border-radius:14px;background:var(--fill);color:var(--txt)}.mx-sz button b{font-size:var(--t-l);font-weight:700}.mx-sz button small{font-size:var(--t-s)}.mx-sz button.on{background:var(--pri);color:var(--onp)}
.mx-dx{display:flex;align-items:center;gap:10px;padding:9px 0;border-bottom:.5px solid var(--bd)}.mx-dx input{width:22px;height:22px;accent-color:var(--pri)}.mx-dx span{flex:1}.mx-dx b{color:var(--pri);font-weight:600}
.mx-dtot{display:flex;justify-content:space-between;align-items:center;gap:8px;margin-top:12px;padding:12px;border-radius:14px;background:var(--fill)}.mx-est{font-size:var(--t-s);font-weight:700;color:#8a5a00;background:#fbecc9;border-radius:999px;padding:1px 8px;white-space:nowrap}
.mx-mh{display:flex;justify-content:space-between;align-items:baseline;margin-bottom:4px}.mx-mh h3{margin:0;font-size:var(--t-l);font-weight:600}.mx-mh span{color:var(--mut);font-size:var(--t-s);font-variant-numeric:tabular-nums}
.mx-e{display:flex;justify-content:space-between;gap:10px;width:100%;text-align:left;background:none;border-radius:0;border-bottom:.5px solid var(--bd);padding:10px 0;color:var(--txt)}
.mx-e:last-of-type{border-bottom:0}.mx-e>span:first-child{display:flex;flex-direction:column;min-width:0}.mx-e b{font-weight:500;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.mx-e small{color:var(--mut);font-size:var(--t-s)}.mx-e>span:last-child{font-variant-numeric:tabular-nums;white-space:nowrap;color:var(--mut)}
.mx-mf{display:flex;gap:8px;flex-wrap:wrap;margin-top:8px}
.mx-menu .mx-dish{display:flex;gap:10px;align-items:center;padding:10px 0;border-bottom:.5px solid var(--bd)}.mx-menu .mx-dish:last-of-type{border:0}
.mx-dish .grow b{display:block;font-weight:500}.mx-dish small{color:var(--mut);font-size:var(--t-s)}
.mx-cups{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}.mx-cup{width:34px;height:40px;padding:0;border-radius:6px 6px 10px 10px;background:rgba(0,122,255,.08);border:1.5px solid rgba(0,122,255,.25)}.mx-cup.on{background:#5AC8FA;border-color:#5AC8FA}
#mxm{position:fixed;inset:0;background:rgba(0,0,0,.3);display:none;align-items:flex-end;justify-content:center;z-index:11}#mxm.on{display:flex}
#mxm .sheet{min-height:40vh}
.mx-sh{display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:10px}.mx-sh h3{margin:0;font-size:min(calc(20*var(--u)),27px)}
.mx-x{width:34px;height:34px;padding:0;border-radius:50%;background:none;box-shadow:none;display:inline-flex;align-items:center;justify-content:center;color:var(--mut)}
.mx-fr{display:flex;justify-content:space-between;gap:10px;width:100%;text-align:left;background:none;border-radius:0;border-bottom:.5px solid var(--bd);padding:11px 2px;color:var(--txt)}
.mx-fr>span:first-child{display:flex;flex-direction:column;min-width:0}.mx-fr b{font-weight:500}.mx-fr small{color:var(--mut);font-size:var(--t-s)}.mx-fr>span:last-child{white-space:nowrap;font-variant-numeric:tabular-nums}
.mx-h4{font-size:var(--t-s);color:var(--mut);font-weight:400;margin:14px 2px 2px}
.mx-big{font-size:min(calc(40*var(--u)),54px);font-weight:700;letter-spacing:-.03em;line-height:1}
.mx-prev{display:flex;gap:16px;align-items:flex-end;flex-wrap:wrap;padding:12px 0}.mx-prev .mx-alc{flex-basis:100%;display:flex;gap:8px;align-items:center;color:var(--txt);background:var(--fill);border-radius:12px;padding:8px 10px}.mx-alc .mx-i{color:var(--jx);flex:none}.mx-alc span{display:flex;flex-direction:column;font-weight:600}.mx-alc small{font-weight:400;color:var(--mut)}.mx-cats{margin:10px 0 2px}.mx-cats button{display:inline-flex;gap:6px;align-items:center}.mx-sv{margin:6px 0}.mx-sv button{display:flex;flex-direction:column;line-height:1.15;padding-top:6px;padding-bottom:6px}.mx-sv small{font-size:var(--t-xs,12px);opacity:.75}.mx-prev div{font-size:var(--t-s);color:var(--mut)}.mx-prev .mx-big{color:var(--txt)}.mx-prev div b{display:block;color:var(--txt);font-size:var(--t-l);font-variant-numeric:tabular-nums}
.mx-qin{display:flex;align-items:center;gap:8px}.mx-qin input{font-size:min(calc(22*var(--u)),30px);font-weight:600;max-width:140px}
.mx-vid{position:relative;border-radius:14px;overflow:hidden;background:#000;aspect-ratio:4/3;margin-bottom:10px}.mx-vid video{width:100%;height:100%;object-fit:cover;display:block}
.mx-vid::after{content:"";position:absolute;left:12%;right:12%;top:36%;bottom:36%;border:3px solid rgba(255,255,255,.9);border-radius:12px;box-shadow:0 0 0 999px rgba(0,0,0,.25)}
.mx-dr{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:8px 0;border-bottom:.5px solid var(--bd)}.mx-dr>span:first-child{display:flex;flex-direction:column;min-width:0}.mx-dr b{font-weight:500;font-size:var(--t-m);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.mx-dr small{color:var(--mut);font-size:var(--t-xs)}.mx-dr .mx-qin input{width:90px;font-size:var(--t-l);text-align:right}
.mx-type{display:flex;gap:6px;justify-content:center;margin:-2px 0 10px}.mx-type .on{background:var(--pri);color:var(--onp)}
.mx-wd{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:6px}.mx-wd button{padding:10px 0;font-weight:600}.mx-wd button.on{background:var(--pri);color:var(--onp)}
.mx-act{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px}.mx-act div{font-size:var(--t-xs);color:var(--mut);line-height:1.25}.mx-act b{display:block;font-size:min(calc(19*var(--u)),26px);color:var(--txt);font-variant-numeric:tabular-nums}
@media (max-width:380px){.mx-act{grid-template-columns:repeat(2,minmax(0,1fr))}}
.mx-link{display:flex;align-items:center;gap:12px;width:100%;text-align:left;color:var(--txt)}.mx-link>.mx-i:first-child{color:var(--pri)}
.mx-steps{margin:0;padding-left:20px;display:grid;gap:10px;font-size:var(--t-s);line-height:1.45}.mx-steps .s{margin:4px 0;font-size:var(--t-s)}
.mx-pre{white-space:pre-wrap;word-break:break-all;font-size:var(--t-xs);background:rgba(118,118,128,.1);border-radius:10px;padding:8px;margin:6px 0 0;user-select:all;-webkit-user-select:all}
.mx-kv{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:6px 0;border-bottom:.5px solid var(--bd);font-size:var(--t-s)}.mx-kv:last-child{border:0}.mx-kv .s{margin:0}
.mx-sm{display:flex;align-items:center;gap:6px}.mx-sm .mx-fr{flex:1}.mx-sm .mx-x{flex:none}
.mx-phq{display:flex;align-items:center;gap:12px;width:100%;text-align:left;margin:0 0 10px;padding:12px 14px}.mx-phq span{display:grid;gap:2px;min-width:0}.mx-phq small{color:var(--mut);font-weight:400}
#mxphtxt{width:100%;box-sizing:border-box;resize:vertical;font:inherit;font-size:max(17px,var(--t-b));padding:12px;border-radius:14px}
.mx-phr{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:4px 8px;align-items:center;padding:8px 0;border-bottom:1px solid var(--bd)}.mx-phr select{width:100%;min-width:0;margin:0}.mx-phr .mx-x{justify-self:end}
.mx-phg{display:flex;align-items:center;gap:6px}.mx-phg input{width:5.5em;margin:0}.mx-phg em{font-size:var(--t-s);color:var(--mut);font-style:normal}.mx-phr>b{justify-self:end;white-space:nowrap}
.mx-phd p{margin:0}.mx-phc,.mx-phd input{grid-column:1/-1}.mx-phc{display:flex;flex-wrap:wrap;gap:6px}.mx-phc button{text-align:left}.mx-phd input{margin:0;width:100%;box-sizing:border-box}
#mxphok{margin-top:12px;width:100%}
.mx-ed{flex:none;width:44px;height:44px;padding:0;display:grid;place-items:center;border-radius:50%;background:transparent;color:var(--pri)}
.mx-favsave{width:100%;justify-content:flex-start;margin:8px 0 4px;flex-wrap:wrap;color:var(--pri);text-align:left}.mx-favsave .mx-i{color:#FF9500}.mx-favsave small{flex-basis:100%;padding-left:24px;color:var(--mut);font-weight:400;font-size:var(--t-xs)}
.mx-favnone{padding:4px 0 6px}.mx-favnone p{margin:4px 0;font-size:var(--t-s);line-height:1.4}
.mx-jfav{width:36px;height:36px;padding:0;display:grid;place-items:center;border-radius:50%;background:transparent;color:#C77700}
.mx-mpj{margin:2px 0 6px}.mx-jl .mx-mpj{margin:8px 0 2px}.mx-jl>.mx-mpt{margin:8px 0 2px}.mx-mpt{margin:0 0 6px;font-size:var(--t-s);color:var(--mut)}.mx-mpc{max-width:100%;text-align:left}.mx-mpc span{overflow-wrap:anywhere}.mx-mpc.vide{opacity:.7}
.mx-jchips{display:flex;flex-wrap:wrap;gap:6px;margin:2px 0 6px}.mx-chip{display:inline-flex;align-items:center;gap:5px;min-height:36px;border-radius:18px}.mx-chip small{color:var(--mut);font-weight:400}
.mx-emi{gap:6px}.mx-emi>span:first-child{flex:1;min-width:0}.mx-emq{display:flex;align-items:center;gap:4px}.mx-emq input{width:72px;text-align:right;padding:8px}
.mx-star{color:#FF9500;margin-right:4px}.mx-star .mx-i{vertical-align:-1px}
.mx-favb{margin:0 0 4px}.mx-favb.on{color:#FF9500}
.mx-meas{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px 10px}.mx-meas label{display:grid;gap:3px;font-size:var(--t-s);color:var(--mut)}.mx-meas small{font-size:var(--t-xs);min-height:14px}
.mx-coach{box-shadow:inset 3px 0 0 var(--pri)}
.mx-mr>label{display:flex;align-items:center;gap:10px;min-width:0;flex:1}.mx-mr>label>span{display:flex;flex-direction:column;min-width:0}.mx-mr input[type=checkbox]{width:20px;height:20px;flex:none;accent-color:var(--pri)}
.mx-st{min-height:20px;font-size:var(--t-s);color:var(--mut);margin:6px 0}
.mx-file{position:relative;overflow:hidden;display:block;text-align:center}.mx-file input{position:absolute;inset:0;opacity:0;font-size:0}
.mx-iaw{position:relative;border-radius:16px;overflow:hidden;margin:4px 0 8px;max-height:260px}.mx-iaw .mx-iaimg{display:block;width:100%;max-height:260px;object-fit:cover}
.mx-iasc{position:absolute;left:0;right:0;top:0;height:30%;background:linear-gradient(180deg,transparent,color-mix(in srgb,var(--pri) 45%,transparent));animation:mxiasc 1.6s ease-in-out infinite alternate}
@keyframes mxiasc{from{transform:translateY(-10%)}to{transform:translateY(240%)}}@media (prefers-reduced-motion:reduce){.mx-iasc{animation:none;opacity:.4}}html.no-motion .mx-iasc{animation:none;opacity:.4}
.mx-iaveil{position:absolute;inset:0;display:grid;place-items:center;background:rgba(0,0,0,.38)}.mx-iaw:not(:has(img)){min-height:160px;background:var(--fill)}
.mx-iaspin{width:64px;height:64px;border-radius:50%;border:6px solid rgba(255,255,255,.35);border-top-color:#fff;animation:mxiaspin .9s linear infinite;box-shadow:0 2px 12px rgba(0,0,0,.25)}
@keyframes mxiaspin{to{transform:rotate(360deg)}}@media (prefers-reduced-motion:reduce){.mx-iaspin{animation-duration:1.8s}}html.no-motion .mx-iaw .mx-iaspin{animation:mxiaspin 1.8s linear infinite!important}
.mx-iast{text-align:center;font-weight:600}
.mx-crop{position:relative;margin:6px auto 0;touch-action:none;user-select:none;-webkit-user-select:none;border-radius:14px;overflow:hidden;width:fit-content;max-width:100%}.mx-crop img{display:block;max-width:100%;max-height:52vh;pointer-events:none}
.mx-cropf{position:absolute;box-shadow:0 0 0 999px rgba(0,0,0,.5);outline:2px solid #fff;cursor:move;touch-action:none}
.mx-croph{position:absolute;width:34px;height:34px;touch-action:none}.mx-croph::after{content:'';position:absolute;width:18px;height:18px;border:4px solid #fff}
.mx-croph-nw{left:-10px;top:-10px}.mx-croph-nw::after{left:6px;top:6px;border-right:0;border-bottom:0}.mx-croph-ne{right:-10px;top:-10px}.mx-croph-ne::after{right:6px;top:6px;border-left:0;border-bottom:0}
.mx-croph-sw{left:-10px;bottom:-10px}.mx-croph-sw::after{left:6px;bottom:6px;border-right:0;border-top:0}.mx-croph-se{right:-10px;bottom:-10px}.mx-croph-se::after{right:6px;bottom:6px;border-left:0;border-top:0}
.mx-iah{display:flex;gap:12px;align-items:center;margin:2px 0 6px}.mx-iah .mx-iaimg{width:76px;height:76px;object-fit:cover;border-radius:14px;flex:none}.mx-iah p{margin:0;font-size:var(--t-s)}
.mx-iav{color:var(--warn,#B25E00);font-weight:600}
.mx-form{display:grid;grid-template-columns:1fr 1fr;gap:8px}.mx-form label{display:grid;gap:4px;font-size:var(--t-s);color:var(--mut)}.mx-form .w{grid-column:1/-1}
.mx-g{display:grid;grid-template-columns:1fr 1fr;gap:8px}.mx-g[hidden]{display:none}.mx-g label{display:grid;gap:4px;font-size:var(--t-s);color:var(--mut)}
.mx-res .mx-big{color:var(--pri)}
.mx-fig{position:relative;height:200px;margin-top:8px}.mx-fig svg{position:absolute;inset:0;width:100%;height:100%}
.mx-fig .kb{fill:var(--pri);opacity:.85}.mx-fig .kb.o{fill:var(--mp)}.mx-fig .gl{stroke:var(--txt);stroke-dasharray:4 4;stroke-width:1;opacity:.6}
.mx-fig text{font-size:11px;fill:var(--mut);paint-order:stroke;stroke:var(--card);stroke-width:3px}.mx-fig .wl{fill:none;stroke:var(--pri);stroke-width:2.5}.mx-fig .wd{fill:var(--pri)}
.mx-stats{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.mx-stats div{font-size:var(--t-s);color:var(--mut)}.mx-stats b{display:block;font-size:min(calc(20*var(--u)),27px);color:var(--txt);font-variant-numeric:tabular-nums}
.mx-fine{font-size:var(--t-xs);color:var(--mut);margin:8px 2px}
.mx-pb{flex:none;width:48px}.mx-pb button{width:100%;padding:11px 0;pointer-events:none;display:flex;justify-content:center}
.mx-pr{display:flex;gap:8px;overflow-x:auto;scrollbar-width:none;padding-bottom:2px}.mx-pr::-webkit-scrollbar{display:none}
.mx-pr button{flex:none;width:92px;padding:0;background:none;display:flex;flex-direction:column;gap:4px;text-align:center}.mx-pr small{font-size:var(--t-xs);color:var(--mut);white-space:nowrap}
.mx-pr img,.mx-cmp img{width:100%;aspect-ratio:3/4;object-fit:cover;border-radius:12px;background:var(--fill);display:block}
.mx-pv img{width:100%;max-height:62vh;object-fit:contain;border-radius:14px;background:var(--fill);display:block}
.mx-cmp{display:grid;grid-template-columns:1fr 1fr;gap:8px}.mx-cmp select{margin-top:6px;font-size:var(--t-s);padding:8px 30px 8px 10px}
@media (max-width:380px){.mx-sum{grid-template-columns:110px minmax(0,1fr)}.mx-ring{width:110px;height:110px}.mx-rt b{font-size:min(calc(23*var(--u)),31px)}}
@media (prefers-reduced-motion:reduce){.mx-ring .v{transition:none}}
</style>`);
document.body.insertAdjacentHTML('beforeend', '<div id="mxm" role="dialog" aria-modal="true" aria-labelledby="mxh"><div class="sheet" id="mxs"></div></div>');
// Quand le clavier s'ouvre (iPhone), la feuille se cale en haut de la zone visible : les résultats restent au-dessus du clavier
(() => { const vv = window.visualViewport; if (!vv) return; const fit = () => { const r = document.documentElement.style; r.setProperty('--vvh', vv.height + 'px'); r.setProperty('--vvt', vv.offsetTop + 'px'); document.body.classList.toggle('kb', vv.height < window.innerHeight * 0.8); };
 vv.addEventListener('resize', fit); vv.addEventListener('scroll', fit); fit(); })();
document.addEventListener('focusin', e => { if (e.target.id === 'mxq') setTimeout(() => { const s = $('#mxs'); if (s) s.scrollTop = 0; }, 60); });

/* ---------- Vue principale ---------- */
function vPick(first) {
 const ps = Object.entries(profs());
 return `<div class="card"><div class="mx-mh"><h3>${first ? 'Qui utilise ce téléphone ?' : 'Changer de profil'}</h3></div>
 <p class="mut" style="margin-top:0">Chaque personne du foyer a son profil : ses objectifs et ses portions (pâtes, riz…). L’historique complet du journal reste sur le téléphone ; les 4 dernières semaines sont synchronisées dans le foyer.</p>
 ${ps.map(([id, p]) => `<button class="opt" data-mx="me" data-id="${esc(id)}"><span class="oi tf-mo">${window.MASC ? MASC.img(id, 44) : ico(I.user, 22)}</span><span class="grow" style="text-align:left"><b>${esc(p.name || 'Sans nom')}</b>${id === me ? ' <span class="sr">(profil actuel)</span>' : ''}<br><span class="mut">${p.targets ? fmt(p.targets.kcal) + ' kcal' : 'objectifs à définir'} · pâtes ${(p.starch || defStarch()).pates} g cuites</span></span>${id === me ? `<span class="tf-mck">${ico(I.check, 20)}</span>` : ''}</button>`).join('')}
 <div class="row" style="margin-top:12px"><input id="mxnp" placeholder="${ps.length ? 'Prénom d’un adulte' : 'Ton prénom'}" autocomplete="off"><button class="p" data-mx="newp">Créer</button></div>
 ${ps.length && window.RP ? `<p class="tf-lab">Pour un enfant, pas besoin de profil</p>${(window.RP.enfants() || []).length ? `<p class="mut" style="margin:0 0 8px">Déjà dans le foyer : ${window.RP.enfants().map(k => `${esc(k.name)} (${k.age} an${k.age > 1 ? 's' : ''})`).join(', ')}.</p>` : ''}<button class="s big" data-mx="kid">Ajouter un enfant</button>` : ''}</div>`;
}
function view(t) {
 if (!MM()?.S) return '<div class="card mut">Chargement…</div>';
 if (!P()) return vPick(true);
 syncIn(); if (!xtP) setTimeout(xtLoad, 4000);
 if (stLink()?.t && !stLink().bad) setTimeout(() => stravaSync(false), 900);
 if (MM().standalone) { sub = t || sub; return sub === 'jour' ? vJour() : sub === 'prog' ? vProg() : vObj(); }
 return `<div class="row" style="justify-content:space-between;margin:-4px 0 8px"><button class="s mx-who" data-mx="switch">${ico(I.user, 16)}${esc(P().name)}${ico(I.chev, 14)}</button><span class="mut">Pâtes ${P().starch?.pates ?? defStarch().pates} g · riz ${P().starch?.riz ?? defStarch().riz} g cuits</span></div>
 <div class="seg mx-seg">${[['jour', 'Journal'], ['prog', 'Progrès'], ['obj', 'Objectifs']].map(([k, l]) => `<button data-mx="sub" data-v="${k}" class="${sub === k ? 'on' : ''}">${l}</button>`).join('')}</div>`
  + (sub === 'jour' ? vJour() : sub === 'prog' ? vProg() : vObj());
}
function after() { if (sub !== 'obj') G = null; if (RO) { RO.disconnect(); RO = null; } if (sub === 'prog') { RO = new ResizeObserver(drawCharts); document.querySelectorAll('.mx-fig').forEach(f => RO.observe(f)); drawPhotos(); } if (sub === 'obj') updGoals(); }
const rerender = () => { const m = MM(); if (m?.sync) m.sync(sub); else if (m?.rerender) m.rerender(); };

function bars(t, T) {
 return `<div class="mx-m">${MK.map(([k, n]) => `<div class="mx-mr"><div class="mx-ml"><span><i class="mx-dot mx-${k}"></i>${n}</span><b>${r0(t[k])} / ${r0(T[k])} g</b></div><div class="mx-bar"><i class="mx-${k}" style="width:${Math.min(100, T[k] ? t[k] / T[k] * 100 : 0)}%"></i></div></div>`).join('')}</div>`;
}

const L = v => (Math.round(v * 100) / 100).toLocaleString('fr-FR') + ' L';
const waterGoal = () => P()?.waterL ?? (P()?.water ? P().water * 0.25 : 2);
const waterOf = d => d.wl ?? (d.water ? d.water * 0.25 : 0);
/* Meal prep : les plats prévus du jour arrivent tout seuls dans le journal (une fois ; supprimés, ils ne reviennent pas) */
function autoPrep() {
 if (day !== today() || !me || !window.RP?.prevus) return;
 if (window.RP.platsJour?.(me, 'l', day)?.j === 'choix') return; /* plats au choix : c'est la personne qui touche son plat du jour */
 const k = `tf_mp.${me}.${day}`, done = JSON.parse(localStorage.getItem(k) || '{}'), L = RP.prevus(me); let ch = false;
 L.forEach(x => { if (done[x.meal]) return; done[x.meal] = 1; ch = true; const d = dayOf(day); if (d.entries.some(e => String(e.src || '').startsWith('mp:' + x.meal))) return;
  const g = x.g > 0 ? x.g : 0, k = g ? 100 / g : 1;
  d.entries.push({ id: uid(), meal: x.meal, name: x.nom, grams: g || 100, per100: { kcal: x.kcal * k, p: x.p * k, c: x.c * k, f: x.f * k }, ...(g ? { pcs: 1, ul: 'portion' } : { quick: true }), src: `mp:${x.meal}:${x.id}` }); });
 if (ch) { try { localStorage.setItem(k, JSON.stringify(done)); } catch (e) {} save(); }
}
/* Objectif adaptatif : chaque semaine, si les pesées et le journal le permettent, l'objectif suit la dépense réelle (annoncé, annulable) */
function autoCoach() {
 try {
  if (day !== today() || !me || !P()?.targets || (window.AB && !AB.can())) return;
  const c = P().coach || {}, since = c.last ? daysBetween(c.last, today()) : 99;
  if (since < 7) return;
  const cd = coachData(); if (!cd.ok) return;
  const pl = coachPlan(cd), diff = pl.kcal - pl.cur;
  setProfile(me, { ...P(), targets: diff ? pl.t : P().targets, coach: { last: today(), tdee: Math.round(cd.tdee), from: pl.cur, to: pl.kcal, auto: 1, prevT: diff ? P().targets : undefined } });
 } catch (e) {}
}
function coachNote() {
 const c = P()?.coach; if (!c?.auto || !c.last || c.from === c.to || daysBetween(c.last, today()) > 6) return '';
 const d = c.to - c.from;
 return `<div class="card tf-cnote"><span class="grow"><b>${d < 0 ? 'On baisse' : 'On monte'} de ${fmt(Math.abs(d))} kcal cette semaine</b><br><span class="mut">Ton objectif suit ta dépense réelle : ${fmt(c.to)} kcal par jour.</span></span><button class="s" data-mx="cundo">Annuler</button></div>`;
}
/* Les 7 jours de la semaine affichée : un toucher ouvre le jour, vert = journée réussie */
function weekDays() {
 const L0 = lundi(day), td = today();
 return ['L', 'M', 'M', 'J', 'V', 'S', 'D'].map((l, i) => {
  const d = addDays(L0, i); let ok = false;
  try { ok = d <= td && !!window.MX.reussi(window.MX.jourStat(d)); } catch (e) {}
  const nom = parseYmd(d).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
  return `<button data-mx="dgo" data-d="${d}" class="${d === day ? 'on' : ''}${ok ? ' y' : ''}${d === td ? ' td' : ''}" aria-label="${nom}${ok ? ', journée réussie' : ''}"${d === day ? ' aria-current="date"' : ''}>${l}<b>${parseYmd(d).getDate()}</b><span class="tf-calf" aria-hidden="true">${ok ? window.SR?.flame?.(14) || '' : ''}</span></button>`;
 }).join('');
}
/* « Pile comme il faut » : calories à 5 % près ET protéines à 90 % au moins (si un objectif est fixé) */
const jourOk = (t, T) => T.kcal > 0 && Math.abs(t.kcal - T.kcal) <= T.kcal * 0.05 && (!(T.p > 0) || t.p >= T.p * 0.9);
function vJour() {
 autoPrep(); autoCoach();
 const d = peek(day), t = totals(d.entries), T = targetsFor(day), rem = Math.round(T.kcal) - Math.round(t.kcal), C = 2 * Math.PI * 54, pct = Math.min(1, T.kcal ? t.kcal / T.kcal : 0);
 let h = `<div class="card tf-cal"><div class="tf-calh"><b>${esc(day === today() ? parseYmd(day).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }) : dLabel(day))}</b><button data-mx="dprev" aria-label="Jour précédent"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14.5 5.5 8 12l6.5 6.5"/></svg></button><button data-mx="dnext" aria-label="Jour suivant"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9.5 5.5 16 12l-6.5 6.5"/></svg></button></div><div class="tf-cald">${weekDays()}</div></div>`;
 if (T.type) h += `<div class="mx-type"><button class="s ${T.type === 'sport' ? 'on' : ''}" data-mx="dtype" data-v="sport">Jour sport</button><button class="s ${T.type === 'repos' ? 'on' : ''}" data-mx="dtype" data-v="repos">Jour repos</button></div>`;
 const sansCal = Array.isArray(P().but) && !P().but.includes('cal'); /* venu pour les repas ou le sport : on ne réclame pas ses mensurations */
 if (!P().targets && !sansCal) h += `<div class="ban" style="cursor:pointer" data-mx="sub" data-v="obj"><b>Commence par tes objectifs →</b><br>Calories et macros calculées selon ton âge, ta taille, ton poids et ton activité.</div>`;
 h += `<div class="card mx-hero" data-goal="${jourOk(t, T) ? 1 : 0}" data-day="${day}"><div class="mx-sum"><div class="mx-ring"><svg viewBox="0 0 132 132" aria-hidden="true"><circle class="t" cx="66" cy="66" r="54"/><circle class="v ${rem < 0 ? 'over' : ''}" cx="66" cy="66" r="54" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - pct)}" style="--c:${C}"/></svg>
  <div class="mx-rt"><b>${fmt(Math.abs(rem))}</b><span>${rem < 0 ? 'kcal en trop' : 'kcal restantes'}</span></div></div>
  <div class="mx-side">${bars(t, T)}</div></div><p class="mx-eat">${fmt(t.kcal)} mangées sur ${fmt(T.kcal)}${T.coach ? ` · objectif de ${esc(T.coach)}` : ''}</p></div>`;
 if (P().targets && day === today()) h += window.UX?.boire?.(Math.round(T.kcal - t.kcal)) || '';
 { const a = actOf(day), st = Math.round(num(a?.steps)), G = +(window.RG?.get?.().pas) || 8000;
  const demo = false /* plus de faux compteur « exemple » : les pas viennent d'Apple Santé dans l'app iPhone */, sv = demo ? 6240 : st;
  if ((a && a.steps !== undefined) || demo) h += `<div class="mx-pas ${demo ? 'demo' : ''}" role="img" aria-label="${demo ? 'Exemple : ' : ''}${fmt(sv)} pas sur ${fmt(G)}">${ico(I.walk, 18)}<b>${fmt(sv)}</b><span>pas${demo ? ' · exemple' : ''}</span><i class="mx-bar"><i class="mx-f" style="width:${Math.min(100, sv / G * 100)}%"></i></i><small>${fmt(G)}</small></div>`;
  if (0) h += `<div class="mx-pas" role="img" aria-label="${fmt(st)} pas sur ${fmt(G)}">${ico(I.walk, 18)}<b>${fmt(st)}</b><span>pas</span><i class="mx-bar"><i class="mx-f" style="width:${Math.min(100, st / G * 100)}%"></i></i><small>${fmt(G)}</small></div>`; }
 h += coachNote() + vCoach() + rgConseil();
 h += `<div class="mx-qa"></div>`;
 if (!(window.UX?.journee && P()?.targets)) h += vSuggest(t, T);
 h += vActivity(t.kcal);
 h += vMenuDuJour(d);
 { const cur = day === today() ? mealNow() : '', fold = jFold();
 h += `<section class="mx-jn" aria-label="Mon journal"><div class="mx-jt"><h3>Mes repas</h3><span>${t.kcal ? fmt(t.kcal) + ' kcal' : ''}</span></div><button class="mx-phq" data-mx="phrase">${ico(I.edit, 18)}<span><b>Écris ton repas</b><small>« 150 g de riz, 2 œufs et une banane »</small></span></button>${MEALS.map(([k, n]) => {
  const es = d.entries.filter(e => e.meal === k), mt = totals(es), y = peek(addDays(day, -1)).entries.filter(e => e.meal === k);
  return `<div class="card mx-jm mx-jm-${k}${k === cur ? ' now' : ''}${fold[k] ? ' fold' : ''}${es.length ? '' : ' vide'}"><div class="mx-jh"><button class="mx-jtt" data-mx="jfold" data-m="${k}" aria-expanded="${!fold[k]}" aria-label="${n}, ${fold[k] ? 'replié : toucher pour afficher' : 'toucher pour replier'}"><i class="mx-jdot" aria-hidden="true"></i><span class="mx-jtx"><b>${n}</b>${k === cur ? '<em class="mx-jnow">Maintenant</em>' : ''}<small>${es.length ? (fold[k] ? es.length + ' aliment' + (es.length > 1 ? 's' : '') + ' (masqué' + (es.length > 1 ? 's' : '') + ')' : mt.al >= 0.5 ? alcTxt(mt.al) : `<span class="mx-nw">P ${r0(mt.p)} g</span> · <span class="mx-nw">G ${r0(mt.c)} g</span> · <span class="mx-nw">L ${r0(mt.f)} g</span>`) : k === 'x' ? 'Apéro, soirée, fast food' : 'Rien de noté'}</small></span><svg class="mx-jchev" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button>${es.length ? `<span class="mx-jk"><b>${fmt(mt.kcal)}</b> kcal</span>` : ''}${!es.length && y.length ? `<button class="s" data-mx="copy" data-m="${k}">Comme hier</button>` : ''}${es.length && k !== 'x' ? `<button class="s mx-jfav" data-mx="savemeal" data-m="${k}" aria-label="Mettre ${k === 's' ? 'ces collations' : 'ce ' + n.toLowerCase()} en favori">${ico(I.star, 16)}</button>` : ''}<button class="s mx-jadd" data-mx="add" data-m="${k}" aria-label="Ajouter ${k === 's' ? 'aux collations' : k === 'x' ? 'un extra (apéro, soirée, fast food)' : 'au ' + n.toLowerCase()}">${ico(I.plus, 16)}</button></div>${fold[k] || es.length ? '' : mpChips(k, es)}${es.length || fold[k] ? '' : k === 'x' ? xChips() : favChips(k)}
  ${es.length && !fold[k] ? `<div class="mx-jl">${es.map(e => { const m = mac(e); return `<button class="mx-e" data-mx="edit" data-id="${esc(e.id)}"><span><b>${esc(e.name)}</b><small>${e.src?.startsWith?.('mp:') ? (e.pcs ? `${nb(e.pcs)} ${esc(plural(e.pcs, 'portion'))} · ${fmt(e.grams)} g` : 'plat préparé') : e.quick ? 'ajout rapide' : e.pcs ? nb(e.pcs) + ' ' + esc(plural(e.pcs, e.ul)) + (isDrink(e) ? ' · ' + vol(e.grams) : '') : isDrink(e) ? vol(e.grams) : fmt(e.grams) + ' g'} · ${m.al >= 0.5 ? 'alcool ' + d1(m.al) + ' g' + (m.c >= 1 ? ' · G ' + r0(m.c) : '') : `P ${r0(m.p)} · G ${r0(m.c)} · L ${r0(m.f)}`}</small></span><span>${fmt(m.kcal)}</span></button>`; }).join('')}${mpChips(k, es)}</div>` : ''}</div>`;
 }).join('')}</section>`; }
 const WL = waterGoal(), n = waterOf(d), bt = Math.ceil(Math.max(WL, n) / 0.5);
 h += `<div class="card mx-water"><div class="mx-mh"><h3>Eau</h3><span><b>${L(n)}</b> sur ${L(WL)}</span></div><div class="mx-cups">${Array.from({ length: bt }, (_, i) => `<button class="mx-cup ${(i + 1) * 0.5 <= n + 1e-9 ? 'on' : (i + .5) * 0.5 <= n ? 'half' : ''}" data-mx="water" data-i="${i}" aria-label="${L((i + 1) * 0.5)}"><i></i></button>`).join('')}</div><p class="mx-fine" hidden style="margin-bottom:0">Une bouteille = 0,5 L. Touche la dernière pleine pour la retirer.</p></div>`;
 return h;
}

/* Pour finir la journée : aliments que tu manges déjà, les plus riches en protéines */
function sugList(t, T) {
 const needP = T.p - t.p, roomK = T.kcal - t.kcal; if (needP < 15 || roomK < 120) return [];
 const seen = new Set(), pool = [...(X.favs || []), ...X.recent].map(getFood).filter(f => f && !seen.has(f.id) && seen.add(f.id));
 fpFoods().filter(f => f.exact).forEach(f => { if (!seen.has(f.id)) { seen.add(f.id); pool.push(f); } });
 const best = pool.filter(f => f.per100?.kcal > 0 && f.per100.p / f.per100.kcal * 100 >= 8).map(f => {
  const u = unitOf(f); let g = Math.min(needP / f.per100.p * 100, roomK / f.per100.kcal * 100, 400);
  if (u) g = Math.max(1, Math.round(g / u.g)) * u.g; else g = Math.max(30, Math.round(g / 10) * 10);
  return { f, g, p: f.per100.p * g / 100, k: f.per100.kcal * g / 100, u };
 }).filter(x => x.k <= roomK + 40).sort((a, b) => b.p / b.k - a.p / a.k).slice(0, 3);
 return best;
}
const sugQty = x => x.u ? nb(x.g / x.u.g) + ' ' + plural(x.g / x.u.g, x.u.l) : fmt(x.g) + ' g';
function vSuggest(t, T) {
 if (day !== today() || new Date().getHours() < 15 || !t.kcal) return '';
 const needP = T.p - t.p, roomK = T.kcal - t.kcal, best = sugList(t, T);
 if (!best.length) return '';
 return `<div class="card mx-sug"><div class="mx-mh"><h3>Idées pour tes protéines</h3><span>${r0(needP)} g à prendre</span></div>
 ${best.map(x => `<button class="mx-fr" data-mx="sugg" data-f="${esc(x.f.id)}" data-g="${r0(x.g)}"><span><b>${esc(x.f.name)}</b><small>${x.u ? nb(x.g / x.u.g) + ' ' + esc(plural(x.g / x.u.g, x.u.l)) : fmt(x.g) + ' g'} · ${fmt(x.k)} kcal</small></span><span><b class="mx-pp">+${r0(x.p)} g</b></span></button>`).join('')}</div>`;
}

/* Menu du jour venant du foyer */
function vMenuDuJour(d) {
 const m = MM(); if (!m?.S) return '';
 const ml = m.meal(day); const rows = [];
 [['midi', 'l', 'Midi'], ['soir', 'd', 'Soir']].forEach(([s, mk, lab]) => {
  if (!ml[s] || m.offS(ml, s)) return;
  const dn = dishNut(ml[s]); const added = d.entries.some(e => e.src === 'menu' && e.meal === mk && norm(e.name) === norm(dn?.name || ml[s]));
  let info;
  if (!dn || dn.missing) info = '';
  else { const mm = mac({ grams: dn.grams, per100: dn.per100 }); info = `<small>Ta portion ≈ ${fmt(mm.kcal)} kcal · P ${r0(mm.p)} · G ${r0(mm.c)} · L ${r0(mm.f)}${dn.unknown.length || dn.added?.length ? ' · à vérifier' : ''}</small>`; }
  rows.push(`<div class="mx-dish"><div class="grow"><span class="mut">${lab}</span><b>${esc(ml[s])}</b>${info}</div>${added ? '<span class="mut">✓ Ajouté</span>' : `<button class="s" data-mx="menuadd" data-s="${s}">${dn && !dn.missing ? '＋ Portion' : '＋ Ajouter'}</button>`}</div>`);
 });
 if (!rows.length) return '';
 return `<div class="card mx-menu"><div class="mx-mh"><h3>Au menu</h3><span>du foyer</span></div>${rows.join('')}</div>`;
}

/* ---------- Tendance du poids (moyenne lissée, insensible aux variations d'un jour) ---------- */
function trend() {
 const W = Object.entries(X.weights).filter(([, v]) => +v > 0).sort(([a], [b]) => a < b ? -1 : 1); if (!W.length) return [];
 const m = Object.fromEntries(W), end = W.at(-1)[0] > today() ? W.at(-1)[0] : today(), out = [], rp = rgPeriodes();
 let t = +(W.find(([x]) => !rgDans(x, rp)) || W[0])[1], d = W[0][0];
 for (let i = 0; d <= end && i < 2000; i++, d = addDays(d, 1)) { if (m[d] != null && !rgDans(d, rp)) t += 0.15 * (+m[d] - t); out.push([d, t]); }
 return out;
}
const trendAt = (tr, d) => { let v = null; for (const [k, t] of tr) { if (k <= d) v = t; else break; } return v; };
const kg = (v, sign) => (sign && v > 0 ? '+' : '') + (Math.round(v * 10) / 10).toLocaleString('fr-FR', { minimumFractionDigits: 1, maximumFractionDigits: 1 }).replace('-', '−');

/* ---------- Règles (profils femme) ----------
   Gardées UNIQUEMENT sur ce téléphone (localStorage tf_regles_<profil>) : ni le foyer ni le coach ne les reçoivent.
   o = { on: 1 suivi accepté | 0 refusé, at: date de l'accord, p: [[début, fin | '']], vu: conseil déjà fermé }
   Les pesées des jours de règles ne comptent ni dans la tendance, ni dans le coach, ni dans la date du poids visé. */
const RG_DUREE = 5, RG_MAX = 8; /* durée supposée d'anciennes règles saisies après coup ; au-delà de 8 jours sans « finies », on suppose 5 */
const rgKey = () => 'tf_regles_' + me;
const rgl = () => { try { return JSON.parse(localStorage.getItem(rgKey())) || {}; } catch (e) { return {}; } };
const rgSave = o => { try { localStorage.setItem(rgKey(), JSON.stringify(o)); } catch (e) {} };
const rgSuivi = () => { if (P()?.sex !== 'f') return null; const o = rgl(); const date = v => /^\d{4}-\d\d-\d\d$/.test(v); /* un fichier importé ne met que des dates */
 return o.on ? { ...o, p: (Array.isArray(o.p) ? o.p : []).filter(x => date(x?.[0]) && (!x[1] || date(x[1]))).sort((a, b) => a[0] < b[0] ? -1 : 1) } : null; };
const rgEnCours = o => { const x = o?.p.at(-1); return x && !x[1] && x[0] <= today() && daysBetween(x[0], today()) < RG_MAX ? x : null; };
const rgFin = ([a, b]) => b || (daysBetween(a, today()) < RG_MAX && a <= today() ? today() : addDays(a, RG_DUREE - 1));
const rgPeriodes = () => (rgSuivi()?.p || []).map(x => [x[0], rgFin(x)]);
const rgDans = (d, l) => l.some(([a, b]) => d >= a && d <= b);
/* Pesées qui comptent : hors jours de règles */
const pesees = () => { const l = rgPeriodes(); return Object.entries(X.weights).filter(([d, v]) => +v > 0 && !rgDans(d, l)).sort(([a], [b]) => a < b ? -1 : 1); };
const poidsRef = () => (pesees().at(-1) || Object.entries(X.weights).sort(([a], [b]) => a < b ? -1 : 1).at(-1))?.[1];
/* Prochaines règles : seulement après 2 cycles réguliers notés, sinon rien */
function rgProchaines(o) {
 const deb = (o?.p || []).map(x => x[0]), ec = deb.slice(1).map((d, i) => daysBetween(deb[i], d)).filter(n => n >= 21 && n <= 40).slice(-3);
 return ec.length ? addDays(deb.at(-1), Math.round(ec.reduce((a, n) => a + n, 0) / ec.length)) : '';
}
function rgConseil() {
 const o = rgSuivi(); if (!o || day !== today() || rgEnCours(o)) return '';
 const n = rgProchaines(o); if (!n || o.vu === n) return '';
 const j = daysBetween(today(), n); if (j < 1 || j > 5) return '';
 return `<div class="card mx-rgc"><div class="mx-mh" style="align-items:center"><h3>Tes règles approchent peut-être</h3><button class="s" data-mx="rgvu" data-d="${n}">Compris</button></div><p class="mut" style="margin:6px 0 0">Plus faim que d’habitude, c’est fréquent : garde une collation prête (skyr, fruit, chocolat noir) plutôt que de te priver. Si tes règles sont abondantes, pense au fer : lentilles, viande rouge, avec un fruit ou des crudités.</p></div>`;
}
/* « Au même moment le mois dernier » : même jour des règles précédentes, à un jour près */
function rgCompare(o) {
 const x = rgEnCours(o), prec = o.p.at(-2); if (!x || !prec) return '';
 const w = +X.weights[today()]; if (!w) return '';
 const d = addDays(prec[0], daysBetween(x[0], today())), v = +(X.weights[d] || X.weights[addDays(d, -1)] || X.weights[addDays(d, 1)]);
 return v ? `<br>Au même moment la dernière fois : ${kg(v)} kg (${kg(w - v, true)} kg).` : '';
}
function vRegles() {
 if (P()?.sex !== 'f') return '';
 const o = rgl();
 if (o.on === undefined) return `<div class="mx-rg"><b>Suivre tes règles ?</b><p>Elles font souvent monter la balance. En les notant, l’app ne prend pas cette eau pour du gras. C’est une donnée de santé : elle reste sur ce téléphone, sans être envoyée à ton foyer ni à ton coach.</p><div class="row"><button class="p" data-mx="rgoui">Oui, les suivre</button><button data-mx="rgnon">Non merci</button></div></div>`;
 const s = rgSuivi(); if (!s) return `<button class="s mx-rgon" data-mx="rgoui">Suivre mes règles</button><p class="mx-fine">Gardé sur ce téléphone seulement.</p>`;
 const x = rgEnCours(s), dern = s.p.at(-1), jour = d => parseYmd(d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' });
 const retard = dern && daysBetween(dern[0], today()) > 90;
 return `<div class="mx-rg">${x ? `<p class="mx-rgn"><b>C’est surtout de l’eau.</b><br>Pendant les règles, la balance monte souvent un peu (environ 0,5 kg, variable d’une femme à l’autre). Ces pesées ne comptent pas dans ta tendance.${rgCompare(s)}</p>
  <button class="mx-rgb" data-mx="rgfin">Mes règles sont finies</button>` : `<button class="mx-rgb" data-mx="rgdeb">J’ai mes règles</button>`}
 ${retard ? '<p class="mx-rgn">Rien de noté depuis plus de 3 mois. Si tes règles se sont vraiment arrêtées, parles-en à un médecin (après un test de grossesse si c’est possible).</p>' : ''}
 <details class="mx-adv"><summary>Mes dates</summary>
  ${s.p.slice(-6).reverse().map(p => `<div class="mx-kv"><span>Du ${jour(p[0])}${p[1] ? ' au ' + jour(p[1]) : x && p[0] === x[0] ? ', en cours' : ''}</span><button class="s" data-mx="rgsup" data-d="${p[0]}">Supprimer</button></div>`).join('')}
  <div class="row"><input type="date" id="mxrgd" max="${today()}" aria-label="Premier jour des règles"><button data-mx="rgadd">Ajouter</button></div>
  <p class="mx-fine">Gardé sur ce téléphone seulement : pense à exporter avant d’en changer. Pilule, grossesse, ménopause : tu peux arrêter le suivi.</p>
  <button class="s" data-mx="rgstop">Arrêter et effacer</button></details></div>`;
}
/* ---------- Coach du lundi : dépense réelle = mangé − variation de la tendance ---------- */
const COACH_DAYS = 21;
const daysBetween = (a, b) => Math.round((parseYmd(b) - parseYmd(a)) / 864e5);
/* Dépense réelle :
   - jours « complets » = au moins la moitié de l'objectif du jour noté (les jours oubliés ne faussent pas la moyenne)
   - pente de la tendance de poids par régression linéaire (robuste aux pesées irrégulières)
   - 7 700 kcal par kg perdu, 5 900 par kg pris (une prise contient aussi de l'eau et du muscle)
   - mélange avec la formule tant qu'il y a peu de données, puis lissage avec le bilan précédent */
const COACH_MIN_DAYS = 7, COACH_MIN_W = 3;
function coachData() {
 const end = addDays(today(), -1), start = addDays(end, -(COACH_DAYS - 1));
 const logged = Array.from({ length: COACH_DAYS }, (_, i) => addDays(start, i)).map(d => ({ d, k: totals(peek(d).entries).kcal })).filter(x => x.k >= Math.max(600, targetsFor(x.d).kcal * 0.5));
 const pw = pesees().filter(([d]) => d >= start && d <= end), ws = pw.length, first = pw[0]?.[0], rp = rgPeriodes();
 const pts = first ? trend().filter(([d]) => d >= first && d <= end && !rgDans(d, rp)) : [];
 const n = pts.length; let slope = 0;
 if (n >= 2) { const xs = pts.map(p => daysBetween(first, p[0])), mx = xs.reduce((a, v) => a + v, 0) / n, my = pts.reduce((a, p) => a + p[1], 0) / n; let num_ = 0, den = 0; pts.forEach((p, i) => { num_ += (xs[i] - mx) * (p[1] - my); den += (xs[i] - mx) ** 2; }); slope = den ? num_ / den : 0; }
 const avgIn = logged.length ? logged.reduce((a, x) => a + x.k, 0) / logged.length : 0;
 const ok = logged.length >= COACH_MIN_DAYS && ws >= COACH_MIN_W && n >= 7;
 const lw = poidsRef();
 const formula = compute({ ...G0(), ...(P() || {}), weight: +lw || P()?.weight || 75 }).tdee;
 const measured = avgIn - slope * (slope < 0 ? 7700 : 5900);
 const w = Math.min(1, logged.length / 14) * Math.min(1, n / 14);
 let tdee = ok ? formula * (1 - w) + measured * w : null;
 const prev = P()?.coach?.tdee; if (ok && prev) tdee = tdee * 0.7 + prev * 0.3;
 return { ok, n: logged.length, ws, avgIn, rateW: slope * 7, tdee, measured, formula, conf: w >= 0.85 ? 'bonne' : w >= 0.5 ? 'moyenne' : 'en construction' };
}
const G0 = () => ({ sex: 'h', age: 30, height: 175, weight: 75, act: 1.55, goal: 'keep', split: 'auto', cp: 0, cc: 0, cf: 0 });
function coachPlan(cd) {
 const p = { ...G0(), ...P() }, cur = P().targets?.kcal || DEF.kcal, g = GOALS.find(x => x[0] === p.goal) || GOALS[2];
 const want = Math.round(cd.tdee * (1 + gPct(p, g)) / 10) * 10, floor = p.sex === 'f' ? 1200 : 1500;
 let kcal = Math.round(Math.max(floor, Math.min(cur + 200, Math.max(cur - 200, want))) / 10) * 10;
 if (Math.abs(kcal - cur) < 50) kcal = cur;
 /* règles dans les 7 derniers jours : on ne baisse pas à cause de la balance */
 const regles = kcal < cur && rgPeriodes().some(([a, b]) => b >= addDays(today(), -7) && a <= today());
 if (regles) kcal = cur;
 const lw = poidsRef();
 const r = compute({ ...p, weight: +lw || p.weight }, kcal);
 return { kcal, want, cur, regles, t: { kcal, p: r.p, c: r.c, f: r.f } };
}
function vCoach(bilan) {
 if (window.AB && !AB.can()) return ''; /* coach complet = Toque & Forme+ */
 if (!bilan && (day !== today() || window.BL?.pending?.())) return ''; /* le dimanche soir et le lundi, le bilan passe dans « Ta semaine » */
 if (!P()?.targets) return '';
 const c = P().coach || {}, since = c.last ? daysBetween(c.last, today()) : 99, cd = coachData();
 if (!cd.ok) {
  return ''; /* le coach se montre seulement quand son bilan est prêt */
  const dn = Math.max(0, COACH_MIN_DAYS - cd.n), wn = Math.max(0, COACH_MIN_W - cd.ws);
  return `<div class="card"><div class="mx-mh"><h3>Coach</h3><span>bilan chaque lundi</span></div><p class="mut" style="margin:0">Il apprend ta dépense réelle.${dn ? ` Encore ${dn} jour${dn > 1 ? 's' : ''} noté${dn > 1 ? 's' : ''}` : ''}${dn && wn ? ' et' : wn ? ' Encore' : ''}${wn ? ` ${wn} pesée${wn > 1 ? 's' : ''}` : ''}${dn || wn ? ' sur les 3 dernières semaines.' : ' Premier bilan bientôt.'}</p>
  <div class="mx-bar" style="margin-top:8px"><i class="mx-f" style="width:${Math.min(100, (Math.min(cd.n, COACH_MIN_DAYS) / COACH_MIN_DAYS * 0.6 + Math.min(cd.ws, COACH_MIN_W) / COACH_MIN_W * 0.4) * 100)}%"></i></div></div>`;
 }
 const monday = new Date().getDay() === 1;
 if (bilan ? since < 6 : !(since >= 7 && (monday || since >= 8 || !c.last))) return '';
 const pl = coachPlan(cd), diff = pl.kcal - pl.cur;
 const why = pl.regles ? 'Tu as eu tes règles cette semaine : on ne baisse pas tes calories à cause de la balance.' : diff === 0 ? 'Tu avances au bon rythme : on garde les mêmes objectifs.' : diff > 0 ? `Ta dépense réelle est plus haute que prévu : on remonte de ${fmt(diff)} kcal.` : `Ta dépense réelle est plus basse que prévu : on baisse de ${fmt(-diff)} kcal.`;
 return `<div class="card mx-coach"><div class="mx-mh"><h3>Bilan de la semaine</h3><span>coach</span></div>
 <div class="mx-stats"><div><b>${fmt(cd.tdee)}</b>kcal dépensées / jour</div><div><b>${kg(cd.rateW, true)} kg</b>par semaine (tendance)</div><div><b>${fmt(cd.avgIn)}</b>kcal mangées / jour</div><div><b>${fmt(pl.kcal)}</b>nouvel objectif${diff ? ` (${diff > 0 ? '+' : '−'}${fmt(Math.abs(diff))})` : ''}</div></div>
 <p style="margin:10px 0 4px">${why}${Math.abs(pl.want - pl.kcal) > 60 && diff && !pl.regles ? ' Changement limité à 200 kcal par semaine pour rester tenable.' : ''}</p>
 <p class="mx-fine" style="margin:0 0 10px">Fiabilité ${cd.conf} : ${cd.n} jours notés, ${cd.ws} pesées sur 3 semaines.${cd.conf !== 'bonne' ? ' Le calcul s’appuie encore en partie sur la formule.' : ''} Protéines ${pl.t.p} g · glucides ${pl.t.c} g · lipides ${pl.t.f} g.</p>
 <div class="row"><button style="flex:1" data-mx="ckeep">Garder</button><button class="p" style="flex:1" data-mx="capply" data-k="${pl.kcal}">${diff ? 'Appliquer' : 'Valider'}</button></div></div>`;
}

/* ---------- Jours de sport / repos : la moyenne de la semaine ne change pas ---------- */
const WD = [[1, 'L'], [2, 'M'], [3, 'M'], [4, 'J'], [5, 'V'], [6, 'S'], [0, 'D']];
const actOf = d => MM()?.S?.mxa?.[me]?.[d] || null;
function isSport(d) {
 const o = peek(d).type; if (o) return o === 'sport';
 if (window.MU?.logsOn?.(d)) return true;
 if (stravaOf(d).reduce((x, v) => x + (+v.dur || 0), 0) >= 20 * 60) return true;
 if ((P()?.train?.days || []).includes(parseYmd(d).getDay())) return true;
 const a = actOf(d); return !!(a && num(a.ex) >= 30);
}
/* Jour de course (UX) : glucides en plus, +250 kcal sortie courte, +500 kcal sortie longue */
function targetsFor(d) {
 const o = window.CO?.obj?.(), b = targetsBase(d), t = o ? { ...b, kcal: o.kcal, p: o.p || b.p, coach: o.coach } : b, k = window.UX?.runBonus?.(d) || 0;
 return k ? { ...t, kcal: t.kcal + k, c: t.c + Math.round(k / 4), run: k } : t;
}
function targetsBase(d) {
 const b = targets(), tr = P()?.train, n = tr?.days?.length || 0, pct = tr?.pct || 0;
 if (!n || n >= 7 || !pct) return { ...b, type: null };
 const sp = isSport(d), delta = b.kcal * pct / 100, kcal = Math.round(sp ? b.kcal + delta : b.kcal - delta * n / (7 - n));
 return { kcal, p: b.p, f: b.f, c: Math.max(0, Math.round(b.c + (kcal - b.kcal) / 4)), type: sp ? 'sport' : 'repos' };
}

/* ---------- Activité Apple Santé / Apple Watch (envoyée par un Raccourci) ---------- */
function vActivity(eaten) {
 const a = actOf(day), any = !!MM()?.S?.mxa?.[me], sv = stravaOf(day), linked = !!stLink();
 if (!a && !sv.length) {
  if (day !== today()) return '';
  if (any || linked) return `<div class="card"><div class="mx-mh" style="align-items:center"><h3>Activité</h3><span class="row" style="gap:6px">${any ? `<button class="s mx-sync" data-mx="runsc">Santé</button>` : ''}${linked ? `<button class="s mx-sync" data-mx="stsync">Strava</button>` : ''}</span></div><p class="mut" style="margin:6px 0 0">Pas encore d’activité aujourd’hui.</p></div>`;
  // Raccourcis et réglage Strava manuel retirés (Antoine, 10/12/2026) : Santé et Strava seront reliés directement dans l'app iPhone
  if (!window.NATIVE) return localStorage.getItem('tf_hk_bientot') ? '' : `<div class="card mx-hksoon"><p><b>Bientôt : Apple Santé.</b> Tes séances ne se déduisent pas encore de tes calories.</p><button class="s" data-mx="hkbye" aria-label="Fermer le message Apple Santé">OK</button></div>`;
  return `<button class="card mx-link" data-mx="sub" data-v="obj" data-to="mxhealth">${ico(I.watch)}<span class="grow"><b>Relier Apple Santé ou l’Apple Watch</b><br><span class="mut">Séances, calories brûlées et pas affichés ici</span></span>${ico(I.chev, 14)}</button>`;
 }
 const act = a ? num(a.act) : 0, rest = a ? num(a.rest) : 0, spent = act + rest, bal = eaten - spent, sk = sv.reduce((x, v) => x + (v.kcal || 0), 0);
 return `<div class="card"><div class="mx-mh" style="align-items:center"><h3>Activité</h3><span class="row" style="gap:6px">${a ? `<button class="s mx-sync" data-mx="runsc">${a.at ? 'Santé ' + esc(String(a.at).slice(0, 5)) : 'Santé'}</button>` : ''}${linked ? `<button class="s mx-sync" data-mx="stsync">Strava</button>` : ''}</span></div>
 ${a ? `<div class="mx-act"><div><b>${fmt(act)}</b>kcal actives</div><div><b>${fmt(rest)}</b>kcal au repos</div><div><b>${fmt(num(a.steps))}</b>pas</div><div><b>${fmt(num(a.ex))}</b>min d’exercice</div></div>` : ''}
 ${sv.length ? `<div class="mx-runs">${sv.map(v => `<div class="mx-run"><span class="mx-rt2">${ico(sportIco(v.type), 20)}</span><span class="grow"><b>${esc(v.name)}</b><small>${[v.src === 'sante' && v.start ? v.start : '', v.dur ? dur(v.dur) : '', v.dist ? km(v.dist) : '', v.hr ? v.hr + ' bpm' : '', v.up > 30 ? '+' + v.up + ' m' : ''].filter(Boolean).join(' · ')}</small></span><b class="mx-rk">${v.kcal ? fmt(v.kcal) + ' kcal' : '—'}</b></div>`).join('')}</div>` : ''}
 ${spent ? `<div class="mx-eq" style="margin-top:10px"><div><span>Dépensé aujourd’hui</span><b>${fmt(spent)} kcal</b></div>${eaten ? `<div><span>Bilan (mangé − dépensé)</span><b style="color:${bal > 0 ? 'var(--warn)' : 'var(--pri)'}">${bal > 0 ? '+' : '−'}${fmt(Math.abs(bal))} kcal</b></div>` : ''}</div>`
  : sk ? `<div class="mx-eq" style="margin-top:10px"><div><span>Séances du jour</span><b>${fmt(sk)} kcal</b></div></div>` : ''}
 <p class="mx-fine" style="margin-bottom:0">Les calories brûlées ne s’ajoutent pas à ton objectif : le coach tient déjà compte de ton activité réelle chaque lundi.</p></div>`;
}

/* ---------- Strava (via le serveur Toque & Forme · Strava) ---------- */
const stServer = () => (MM()?.S?.mxcfg?.strava || MM()?.stravaDefault || '').replace(/\/+$/, '');
const stLink = () => MM()?.S?.mxst?.[me] || null;
const stravaOnly = d => MM()?.S?.mxsa?.[me]?.[d] || [];
const healthW = d => (MM()?.S?.mxa?.[me]?.[d]?.w || []).map(w => ({ ...w, type: frType(w.type), src: 'sante' }));
/* Séances du jour : Strava direct si relié, sinon celles envoyées par Santé (qui reçoit Strava, Apple Watch…) */
const stravaOf = d => { const s = stravaOnly(d); return (s.length ? s : healthW(d)).slice().sort((a, b) => String(a.start).localeCompare(String(b.start))); };
function frType(t) { const n = norm(t); return /course|run|footing|jog/.test(n) ? 'Run' : /velo|cycl|ride|bike|vtt/.test(n) ? 'Ride' : /natation|nage|swim/.test(n) ? 'Swim' : /marche|rando|walk|hike/.test(n) ? 'Walk' : t; }
const dur = s => { s = +s || 0; const h = Math.floor(s / 3600), m = Math.round(s % 3600 / 60); return h ? `${h} h ${String(m).padStart(2, '0')}` : `${m} min`; };
const km = m => (Math.round(m / 100) / 10).toLocaleString('fr-FR') + ' km';
function sportIco(t) {
 t = String(t || '');
 if (/Run|Walk|Hike/.test(t)) return '<circle cx="14" cy="4.5" r="1.8"/><path d="m8 21 3-6 3 2v4M7 12l3-3.5h4l2 3 3 1M11 8.5 9.5 15"/>';
 if (/Ride|Cycl|Bike/.test(t)) return '<circle cx="6" cy="16" r="3.5"/><circle cx="18" cy="16" r="3.5"/><path d="m6 16 4-7h5l3 7M10 9 8.5 6H7M15 9l-3 7"/>';
 if (/Swim/.test(t)) return '<path d="M3 17c2 0 2-1.5 4.5-1.5S9.5 17 12 17s2.5-1.5 4.5-1.5S18.5 17 21 17M3 21c2 0 2-1.5 4.5-1.5S9.5 21 12 21s2.5-1.5 4.5-1.5S18.5 21 21 21"/><circle cx="16" cy="7" r="1.8"/><path d="m6 13 5-5 3 3"/>';
 return '<path d="M6 7v10M18 7v10M3 10v4M21 10v4M6 12h12"/>';
}
let stBusy = false, stLast = 0;
async function stravaSync(force) {
 const srv = stServer(), L = stLink(), m = MM(); if (!srv || !L?.t || !m?.setMany || stBusy) return;
 if (!force && Date.now() - stLast < 10 * 60e3) return;
 stBusy = true; stLast = Date.now();
 try {
  const known = Object.keys(m.S?.mxsa?.[me] || {}).sort(), cut = addDays(today(), -SYNC_DAYS);
  const from = !force && known.length ? addDays(known.at(-1), -2) : cut;
  const after = Math.floor(parseYmd(from < cut ? cut : from).getTime() / 1000);
  const r = await fetch(srv + '/sync', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ t: L.t, after }) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) { if (j.relink) await m.setMany({ [`mxst.${me}.bad`]: true }); if (force) toast(j.error || 'Strava ne répond pas'); return; }
  const by = {}; (j.acts || []).forEach(a => { const d = String(a.start || '').slice(0, 10); if (d >= cut) (by[d] = by[d] || []).push(a); });
  const ops = {}, cur = m.S?.mxsa?.[me] || {};
  Object.entries(by).forEach(([d, l]) => { if (JSON.stringify(cur[d]) !== JSON.stringify(l)) ops[`mxsa.${me}.${d}`] = l; });
  Object.keys(cur).forEach(d => { if (d < cut) ops[`mxsa.${me}.${d}`] = undefined; });
  ops[`mxst.${me}`] = { ...L, ...(j.t ? { t: j.t } : {}), last: new Date().toISOString(), bad: false };
  await m.setMany(ops);
  if (force) { const n = (j.acts || []).length; toast(n ? `Strava : ${n} séance${n > 1 ? 's' : ''} sur 4 semaines` : 'Strava : aucune séance récente'); }
 } catch (e) { if (force) toast('Strava ne répond pas : vérifie la connexion'); }
 finally { stBusy = false; }
}
function vSport() {
 const srv = stServer(), L = stLink(), app = location.origin + location.pathname;
 if (!L || !srv) return ''; // plus de mode d'emploi Strava / Cloudflare : la liaison directe viendra dans l'app
 const cb = (k, l) => `<button class="s mx-ib" data-mx="cp" data-k="${k}">${ico(I.copy, 15)}${l}</button>`;
 let h = `<h2 id="mxsport">Strava</h2><div class="card">`;
 if (!L?.t) {
  h += `<p class="mut" style="margin-top:0">Tes séances Strava (course, vélo, muscu…) avec leurs calories arrivent toutes seules dans le Journal et passent le jour en « jour sport ».</p>
  <button class="p big mx-ib" data-mx="stlink">Connecter Strava</button>
  <p class="mx-fine" style="margin-bottom:0">Strava ouvre sa page d’autorisation, puis te ramène ici.</p>`;
 } else {
  const last = L.last ? new Date(L.last) : null;
  h += `<div class="mx-kv"><span>Compte</span><b>${esc(L.n || 'Strava')}</b></div>
  <div class="mx-kv"><span>Dernière synchro</span><span>${last ? esc(last.toLocaleString('fr-FR', { weekday: 'short', hour: '2-digit', minute: '2-digit' })) : 'jamais'}</span></div>
  ${L.bad ? '<div class="ban w" style="margin-top:10px">L’accès Strava a été retiré ou a expiré : reconnecte Strava.</div><button class="p big" data-mx="stlink">Reconnecter Strava</button>' : '<button class="p big mx-ib" data-mx="stsync" style="margin-top:12px">Synchroniser maintenant</button>'}
  <button class="s" data-mx="stoff" style="margin-top:10px;color:var(--mut)">Déconnecter Strava</button>
  <p class="mx-fine" style="margin-bottom:0">Synchro automatique à l’ouverture de l’appli (toutes les 10 min au plus). Les 4 dernières semaines sont gardées.</p>`;
 }
 h += `<p class="mx-fine" style="margin-bottom:0">Une nouvelle appli Strava n’accepte qu’un compte au départ : pour connecter une 2e personne, augmente la limite dans les réglages API de Strava.</p></div>`;
 return h;
}

let CP = {};
const SC_NAME = 'Toque & Forme Santé';
function vHealth() {
 const sp = MM()?.supa; if (!sp?.code) return '';
 const simple = `${location.origin}${location.pathname}#sante?c=${sp.code}&p=${me}&act=[Actives]&rest=[Repos]&steps=[Pas]&ex=[Exercice]&w=[Séances]`;
 Object.assign(CP, { url: sp.url + '/rest/v1/rpc/nc_patch', key: sp.key, auth: 'Bearer ' + sp.key,
  body: `{"p_code":"${sp.code}","p_ops":[{"p":"mxa.${me}.[Jour]","v":{"act":"[Actives]","rest":"[Repos]","steps":"[Pas]","ex":"[Exercice]","at":"[Heure]"}}]}`, simple });
 const days = Object.keys(MM().S.mxa?.[me] || {}).sort(), last = days.at(-1), la = last && actOf(last);
 const cb = (k, l) => `<button class="s mx-ib" data-mx="cp" data-k="${k}">${ico(I.copy, 15)}${l}</button>`;
 if (window.NATIVE) return `<h2 id="mxhealth">Apple Santé et Apple Watch</h2><div class="card">
 <p class="mut" style="margin-top:0">${la ? `Dernière mise à jour : ${esc(dLabel(last))}${la.at ? ' à ' + esc(String(la.at).slice(0, 5)) : ''}. ` : ''}Calories actives, pas, minutes d’exercice et séances de l’Apple Watch arrivent tout seuls dans le Journal, à chaque ouverture de l’app.</p>
 <button class="p big mx-ib" data-mx="hksync">${ico(I.watch)}${la?.src === 'healthkit' ? 'Mettre à jour maintenant' : 'Relier Apple Santé'}</button>
 <p class="mx-fine">Les données d’Apple Santé restent entre ton iPhone et ton foyer : jamais de publicité, jamais revendues.</p></div>`;
 return ''; // version web : plus de Raccourci à créer
 return `<h2 id="mxhealth">Apple Santé et Apple Watch</h2><div class="card">
 <p class="mut" style="margin-top:0">${la ? `Dernier envoi : ${esc(dLabel(last))}${la.at ? ' à ' + esc(String(la.at).slice(0, 5)) : ''}. ` : ''}Seul un Raccourci iPhone peut lire Santé. Il se crée une fois, sur le téléphone de ${esc(P().name)}. Pour Strava gratuitement : dans Strava, Réglages → Gérer les applis et appareils → Santé → « Envoyer vers Santé ».</p>
 <ol class="mx-steps">
 <li>App <b>Raccourcis</b> → <b>+</b>. Nomme-le exactement « ${SC_NAME} ».</li>
 <li>Ajoute 4 fois <b>Rechercher des échantillons de santé</b> (date de début : aujourd’hui), chacun suivi de <b>Calculer les statistiques</b> → Somme : <i>Énergie active</i>, <i>Énergie au repos</i>, <i>Nombre de pas</i>, <i>Minutes d’exercice</i>.</li>
 <li><b>Tes séances</b> (Strava, Apple Watch…) : ajoute <b>Rechercher des échantillons de santé</b> → type <i>Entraînements</i>, date de début aujourd’hui. Puis <b>Répéter avec chaque élément</b> et, dedans, une action <b>Texte</b> : <code>[Type]~[Date de début]~[Durée]~[Valeur] [Unité]</code> (touche l’« Élément répété » et choisis chaque détail). Après la boucle : <b>Combiner le texte</b> avec le séparateur personnalisé <code>;</code>, puis <b>Encoder l’URL</b>.</li>
 <li>Ajoute <b>Ouvrir les URL</b>, colle cette adresse, puis touche chaque mot entre crochets et remplace-le par le résultat correspondant ([Séances] = le texte encodé).<div class="mx-kv"><span>Adresse à coller</span>${cb('simple', 'Copier')}</div><pre class="mx-pre">${esc(CP.simple)}</pre></li></ol>
 <button class="p big mx-ib" data-mx="runsc" style="margin-top:12px">${ico(I.watch)}Mettre à jour depuis Santé</button>
 <p class="mx-fine">Le bouton lance le raccourci : il lit Santé, ouvre une page qui enregistre l’activité, puis tu reviens ici.</p>
 <details class="mx-adv"><summary>Mode automatique, sans ouvrir de page (avancé)</summary>
 <ol class="mx-steps">
 <li>App <b>Raccourcis</b> → <b>+</b> → nomme-le « Macros Santé ».</li>
 <li>Ajoute <b>Rechercher des échantillons de santé</b> : type <i>Énergie active</i>, date de début <i>aujourd’hui</i>. Puis <b>Calculer les statistiques</b> (Somme), <b>Arrondir le nombre</b>, et <b>Définir la variable</b> « Actives ».</li>
 <li>Refais pareil avec <i>Énergie au repos</i> → « Repos », <i>Nombre de pas</i> → « Pas », <i>Minutes d’exercice</i> → « Exercice ».</li>
 <li><b>Date actuelle</b> → <b>Formater la date</b> (personnalisé <code>yyyy-MM-dd</code>) → variable « Jour ». Encore <b>Formater la date</b> (<code>HH:mm</code>) → « Heure ».</li>
 <li>Action <b>Texte</b> : colle ce texte, puis remplace chaque mot entre crochets par la variable du même nom.<div class="mx-kv"><span>Texte à coller</span>${cb('body', 'Copier')}</div><pre class="mx-pre">${esc(CP.body)}</pre></li>
 <li><b>Obtenir le contenu de l’URL</b>, méthode <b>POST</b> :
  <div class="mx-kv"><span>Adresse</span>${cb('url', 'Copier')}</div>
  <div class="mx-kv"><span>En-tête <i>apikey</i></span>${cb('key', 'Copier')}</div>
  <div class="mx-kv"><span>En-tête <i>Authorization</i></span>${cb('auth', 'Copier')}</div>
  <div class="mx-kv"><span>En-tête <i>Content-Type</i></span><code>application/json</code></div>
  <div class="mx-kv"><span>Corps de la requête</span><span><b>Fichier</b> → variable <i>Texte</i></span></div></li>
 <li>Lance-le une fois et autorise l’accès à Santé : l’activité apparaît dans le Journal.</li>
 <li>Onglet <b>Automatisation</b> → <b>+</b> → <b>Heure de la journée</b> (ex. 12 h, 18 h, 22 h), <b>Exécuter immédiatement</b>, raccourci « Macros Santé ».</li></ol>
 </details>
 <p class="mx-fine" style="margin-bottom:0">Une séance d’au moins 30 min enregistrée par l’Apple Watch compte comme jour de sport.</p></div>`;
}

/* ---------- Progrès ---------- */
const MEAS = [['taille', 'Tour de taille'], ['hanches', 'Hanches'], ['poitrine', 'Poitrine'], ['bras', 'Bras'], ['cuisse', 'Cuisse']];
let msel = '';
const measHist = k => Object.entries(X.meas || {}).filter(([, v]) => v[k] > 0).sort(([a], [b]) => a < b ? -1 : 1).map(([d, v]) => [d, v[k]]);
function vMeas() {
 const withHist = MEAS.filter(([k]) => measHist(k).length > 1); if (!withHist.some(([k]) => k === msel)) msel = withHist[0]?.[0] || '';
 const short = d => parseYmd(d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
 return `<div class="card"><div class="mx-mh"><h3>Mensurations</h3><span>en cm</span></div>
 <div class="mx-meas">${MEAS.map(([k, l]) => { const h = measHist(k), last = h.at(-1), first = h[0]; return `<label><span>${l}</span><input data-ms="${k}" inputmode="decimal" placeholder="${last ? kg(last[1]) : '—'}" value="${X.meas?.[today()]?.[k] ?? ''}"><small>${h.length > 1 ? `${kg(last[1] - first[1], true)} cm depuis le ${short(first[0])}` : last ? 'dernière : ' + short(last[0]) : ''}</small></label>`; }).join('')}</div>
 <button class="p big" style="margin-top:10px" data-mx="meas">Noter aujourd’hui</button>
 ${withHist.length ? `<div class="chips" style="margin-top:12px">${withHist.map(([k, l]) => `<button data-mx="mk" data-k="${k}" class="${msel === k ? 'on' : ''}">${l}</button>`).join('')}</div><div class="mx-fig" id="mxmc" style="height:160px"><svg></svg></div>` : ''}
 <p class="mx-fine" style="margin-bottom:0">Le matin, au même endroit, ruban à plat sans serrer. Toutes les 2 à 4 semaines suffit.</p></div>`;
}
function vSportWeek() {
 const ds = Array.from({ length: 7 }, (_, i) => addDays(today(), -i)), acts = ds.flatMap(d => stravaOf(d)), hs = ds.map(actOf).filter(Boolean);
 if (!acts.length && !hs.length) return '';
 const t = acts.reduce((x, a) => x + (+a.dur || 0), 0), k = acts.reduce((x, a) => x + (+a.kcal || 0), 0), dkm = acts.reduce((x, a) => x + (+a.dist || 0), 0);
 const steps = hs.length ? hs.reduce((x, a) => x + num(a.steps), 0) / hs.length : 0;
 return `<div class="card"><div class="mx-mh"><h3>Sport sur 7 jours</h3><span>${acts.length} séance${acts.length > 1 ? 's' : ''}</span></div>
 <div class="mx-act"><div><b>${dur(t)}</b>d’effort</div><div><b>${fmt(k)}</b>kcal en séance</div><div><b>${dkm ? km(dkm) : '—'}</b>distance</div><div><b>${steps ? fmt(steps) : '—'}</b>pas / jour</div></div></div>`;
}
/* Séances notées dans Muscu sur la période affichée */
function vSeances() {
 const s = window.MU?.semaine?.(addDays(today(), 1 - range), today()); if (!s?.n) return '';
 return `<div class="card"><div class="mx-mh"><h3>Séances de sport</h3><span>${range} jours</span></div>
 <p style="margin:8px 0 0"><b>${s.n} séance${s.n > 1 ? 's' : ''}</b>${s.min ? ` · ${s.min} min au total` : ''}${s.recs.length ? ` · ${s.recs.length} record${s.recs.length > 1 ? 's' : ''}` : ''}</p></div>`;
}
function rowsFor(n) { return Array.from({ length: n }, (_, i) => { const d = addDays(today(), i - n + 1), e = peek(d).entries; return { d, n: e.length, t: totals(e) }; }); }
/* Poids visé : la date vient de la pente des pesées des 6 dernières semaines, toujours présentée comme une estimation. */
function estimation(cible) {
 const debut = addDays(today(), -42), pts = pesees().filter(([d]) => d >= debut && d <= today()).map(([d, v]) => [daysBetween(debut, d), +v]).sort((a, b) => a[0] - b[0]);
 if (pts.length < 4 || pts.at(-1)[0] - pts[0][0] < 14) return { court: true };
 const mx = pts.reduce((a, p) => a + p[0], 0) / pts.length, my = pts.reduce((a, p) => a + p[1], 0) / pts.length;
 const pente = pts.reduce((a, p) => a + (p[0] - mx) * (p[1] - my), 0) / pts.reduce((a, p) => a + (p[0] - mx) ** 2, 0);
 const reste = cible - (my + pente * (daysBetween(debut, today()) - mx));
 if (Math.abs(reste) < 0.3) return { atteint: true };
 const rythme = Math.min(1, Math.abs(pente * 7)); /* jamais plus d'1 kg par semaine dans la projection */
 if (Math.sign(reste) !== Math.sign(pente) || rythme < 0.05) return { plat: true };
 const jours = Math.round(Math.abs(reste) / rythme * 7);
 return jours > 730 ? { plat: true } : { date: addDays(today(), jours), rythme };
}
let cedit = false;
function vCible() {
 const c = P()?.cible;
 if (!c?.kg || cedit) return `<div class="mx-cible"><label for="mxcib">Poids visé <small>(facultatif)</small></label><div class="row"><input id="mxcib" inputmode="decimal" placeholder="kg" value="${c?.kg ? String(c.kg).replace('.', ',') : ''}"><button data-mx="cible">OK</button></div></div>`;
 const e = estimation(+c.kg), jour = d => parseYmd(d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
 const txt = e.atteint ? '<b>Tu es à ton poids visé.</b>'
  : e.date ? `<b>Vers le ${jour(e.date)}</b><small>Estimation au rythme de tes dernières pesées (${kg(e.rythme)} kg par semaine). Elle bouge avec elles.</small>`
  : e.court ? '<small>La date estimée s’affiche après 4 pesées étalées sur 2 semaines.</small>'
  : '<small>Pas de date pour l’instant : sur les dernières semaines, ton poids ne s’en rapproche pas. Les variations sont normales.</small>';
 return `<div class="mx-cible"><p><span>Poids visé : <b>${kg(+c.kg)} kg</b>${c.date >= today() ? ` <small>pour le ${jour(c.date)}</small>` : ''}</span><button class="s" data-mx="cibmod">Modifier</button></p><div class="mx-est1" role="status">${txt}</div></div>`;
}
function vProg() {
 const rows = rowsFor(range), lg = rows.filter(r => r.n), T = targets();
 const avg = k => lg.length ? lg.reduce((a, r) => a + r.t[k], 0) / lg.length : 0;
 let streak = 0; for (let i = 0, d = peek(today()).entries.length ? today() : addDays(today(), -1); i < 400; i++, d = addDays(d, -1)) { if (peek(d).entries.length) streak++; else break; }
 const W = Object.entries(X.weights).sort(([a], [b]) => a < b ? -1 : 1), tr = trend(), tn = trendAt(tr, today()), tw = trendAt(tr, addDays(today(), -7));
 return `<div class="seg" style="margin-bottom:10px">${[[7, '7 jours'], [30, '30 jours']].map(([n, l]) => `<button data-mx="range" data-n="${n}" class="${range === n ? 'on' : ''}">${l}</button>`).join('')}</div>
 <div class="card"><div class="mx-mh"><h3>Calories par jour</h3><span>objectif ${fmt(T.kcal)}</span></div>
 ${lg.length ? `<div class="mx-fig" id="mxk" role="img" aria-label="${esc(`Calories sur ${range} jours : moyenne ${fmt(avg('kcal'))} kcal par jour pour un objectif de ${fmt(T.kcal)}, ${lg.filter(r => r.t.kcal > T.kcal).length} jour${lg.filter(r => r.t.kcal > T.kcal).length > 1 ? 's' : ''} au-dessus sur ${lg.length} noté${lg.length > 1 ? 's' : ''}.`)}"><svg></svg></div>` : `<p class="mut">Rien de noté sur cette période pour l’instant.</p>`}</div>
 ${vSeances()}
 ${vSportWeek()}
 <div class="card"><div class="mx-mh"><h3>Moyennes</h3><span>${lg.length} jour${lg.length > 1 ? 's' : ''} noté${lg.length > 1 ? 's' : ''}</span></div>
 <div class="mx-stats"><div><b>${fmt(avg('kcal'))}</b>kcal / jour</div><div><b>${streak} j</b>série en cours</div></div>${bars({ p: avg('p'), c: avg('c'), f: avg('f') }, T)}</div>
 <div class="card"><div class="mx-mh"><h3>Poids</h3><span>${W.length ? 'dernière pesée ' + kg(+W.at(-1)[1]) + ' kg' : ''}</span></div>
 ${tn != null ? `<div class="mx-stats" style="margin-bottom:10px"><div><b>${kg(tn)} kg</b>tendance</div><div><b>${tw != null && W.length > 1 ? kg(tn - tw, true) + ' kg' : '—'}</b>sur 7 jours</div></div>` : ''}
 <div class="row"><input id="mxw" inputmode="decimal" placeholder="Poids du jour (kg)" value="${X.weights[today()] ?? ''}"><label class="mx-file mx-pb" title="Ajouter une photo"><button tabindex="-1" aria-label="Ajouter une photo">${ico(I.photo)}</button><input type="file" id="mxwp" accept="image/*"></label><button class="p" data-mx="weight">Noter</button></div>
 ${vRegles()}
 ${W.length > 1 ? `<div class="mx-fig" id="mxwc" role="img" aria-label="${esc(`Poids : ${W.length} pesées, de ${kg(+W[0][1])} kg à ${kg(+W.at(-1)[1])} kg${tn != null ? `, tendance actuelle ${kg(tn)} kg` : ''}.`)}"><svg></svg></div>` : '<p class="mx-fine">Pèse-toi le matin à jeun, idéalement chaque jour : la tendance gomme les variations d’eau et de repas.</p>'}${W.length > 1 ? '<p class="mx-fine" style="margin-bottom:0">Points : pesées. Ligne : tendance, ce qui compte vraiment.</p>' : ''}${vCible()}<div id="mxpp"></div></div>
 ${vMeas()}`;
}
function drawCharts() {
 const k = $('#mxk svg');
 if (k) {
  const W = k.clientWidth, H = k.clientHeight, rows = rowsFor(range), T = targets().kcal, max = Math.max(T * 1.2, ...rows.map(r => r.t.kcal)) || 1;
  const pb = 20, pt = 14, bw = W / rows.length, y = v => H - pb - v / max * (H - pb - pt); let g = '';
  rows.forEach((r, i) => {
   const x = i * bw + bw * .18, w = Math.max(2, bw * .64);
   if (r.n) g += `<rect class="kb ${r.t.kcal > targetsFor(r.d).kcal * 1.05 ? 'o' : ''}" x="${x}" y="${y(r.t.kcal)}" width="${w}" height="${Math.max(1, H - pb - y(r.t.kcal))}" rx="3"/>`;
   const show = rows.length <= 7 || i % (W < 420 ? 10 : 5) === 0 || i === rows.length - 1;
   if (show) { const d = parseYmd(r.d); g += `<text x="${x + w / 2}" y="${H - 5}" text-anchor="middle">${rows.length <= 7 ? 'DLMMJVS'[d.getDay()] : d.getDate() + '/' + (d.getMonth() + 1)}</text>`; }
  });
  g += `<line class="gl" x1="0" x2="${W}" y1="${y(T)}" y2="${y(T)}"/>`;
  k.innerHTML = g;
 }
 const ms = $('#mxmc svg');
 if (ms && msel) {
  const W = ms.clientWidth, H = ms.clientHeight, pts = (window.AB ? AB.histo(measHist(msel)) : measHist(msel)).slice(-30), vs = pts.map(p => +p[1]), lo = Math.min(...vs) - 1, hi = Math.max(...vs) + 1;
  const t0 = parseYmd(pts[0][0]).getTime(), t1 = parseYmd(pts.at(-1)[0]).getTime(), px = 16, x = d => px + (parseYmd(d).getTime() - t0) / Math.max(1, t1 - t0) * (W - px * 2), y = v => 16 + (hi - v) / (hi - lo) * (H - 36);
  let g = `<path class="wl" d="${pts.map((p, i) => (i ? 'L' : 'M') + x(p[0]).toFixed(1) + ' ' + y(+p[1]).toFixed(1)).join(' ')}"/>`;
  pts.forEach((p, i) => { g += `<circle class="wd" cx="${x(p[0])}" cy="${y(+p[1])}" r="3.5"/>`; if (i === 0 || i === pts.length - 1) g += `<text x="${x(p[0])}" y="${y(+p[1]) - 8}" text-anchor="${i ? 'end' : 'start'}">${kg(+p[1])}</text>`; });
  const lab = (p, a) => { const d = parseYmd(p[0]); return `<text x="${x(p[0])}" y="${H - 4}" text-anchor="${a}">${d.getDate()}/${d.getMonth() + 1}</text>`; };
  ms.innerHTML = g + lab(pts[0], 'start') + lab(pts.at(-1), 'end');
 }
 const s = $('#mxwc svg');
 if (s) {
  const W = s.clientWidth, H = s.clientHeight, pts = (p => window.AB ? AB.histo(p) : p)(Object.entries(X.weights).sort(([a], [b]) => a < b ? -1 : 1)).slice(-40);
  const vs = pts.map(p => +p[1]), but = +P()?.cible?.kg || 0, vu = but && Math.abs(but - vs.at(-1)) <= 15 ? [but] : [], lo = Math.min(...vs, ...vu) - 1, hi = Math.max(...vs, ...vu) + 1, t0 = parseYmd(pts[0][0]).getTime(), t1 = parseYmd(pts.at(-1)[0]).getTime() || t0 + 1;
  const px = 12, x = d => px + (parseYmd(d).getTime() - t0) / Math.max(1, t1 - t0) * (W - px * 2), y = v => 14 + (hi - v) / (hi - lo) * (H - 34);
  const tl = trend().filter(([d]) => d >= pts[0][0] && d <= pts.at(-1)[0]);
  let g = vu.length ? `<line class="gl" x1="0" x2="${W}" y1="${y(but)}" y2="${y(but)}"/><text x="${W / 2}" y="${y(but) - 5}" text-anchor="middle">visé ${kg(but)}</text>` : '';
  const rp = rgPeriodes(), d0 = pts[0][0], d1 = pts.at(-1)[0];
  rp.filter(([a, b]) => b >= d0 && a <= d1).forEach(([a, b]) => { const xa = x(a < d0 ? d0 : a) - 5, xb = x(b > d1 ? d1 : b) + 5; g += `<rect class="wrb" x="${xa}" y="4" width="${xb - xa}" height="${H - 24}" rx="8"/><text class="wrt" x="${Math.min(W - 24, Math.max(24, (xa + xb) / 2))}" y="14" text-anchor="middle">règles</text>`; });
  pts.forEach(p => g += `<circle class="wd${rgDans(p[0], rp) ? ' wr' : ''}" cx="${x(p[0])}" cy="${y(+p[1])}" r="3"/>`);
  g += `<path class="wl" d="${tl.map((p, i) => (i ? 'L' : 'M') + x(p[0]).toFixed(1) + ' ' + y(p[1]).toFixed(1)).join(' ')}"/>`;
  const lab = (p, a) => { const d = parseYmd(p[0]); return `<text x="${x(p[0])}" y="${H - 4}" text-anchor="${a}">${d.getDate()}/${d.getMonth() + 1}</text>`; };
  g += lab(pts[0], 'start') + lab(pts.at(-1), 'end');
  s.innerHTML = g;
 }
}

/* ---------- Photos d'évolution ----------
   Une photo par jour et par profil, gardée uniquement sur ce téléphone (IndexedDB) :
   jamais envoyée au foyer, elles restent privées. Réduites à 1080 px pour prendre peu de place. */
let pdb = null, PH = { who: null, d: [] };
const PURL = {};
const dShort = d => parseYmd(d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
const dLong = d => parseYmd(d).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
const idb = () => pdb || (pdb = new Promise((ok, ko) => { const r = indexedDB.open('mx-photos', 1); r.onupgradeneeded = () => r.result.createObjectStore('p'); r.onsuccess = () => ok(r.result); r.onerror = () => { pdb = null; ko(r.error); }; }));
const ptx = async (mode, f) => { const db = await idb(); return new Promise((ok, ko) => { const t = db.transaction('p', mode), q = f(t.objectStore('p')); t.oncomplete = () => ok(q?.result); t.onerror = () => ko(t.error); }); };
async function loadPhotos() { const id = me, ks = await ptx('readonly', s => s.getAllKeys(IDBKeyRange.bound(id + '|', id + '|￿'))); PH = { who: id, d: (ks || []).map(k => String(k).split('|')[1]).sort() }; }
async function photoUrl(d) { const k = me + '|' + d; if (PURL[k]) return PURL[k]; const b = await ptx('readonly', s => s.get(k)); return b ? (PURL[k] = URL.createObjectURL(b)) : ''; }
function dropUrl(d) { const k = me + '|' + d; if (PURL[k]) { URL.revokeObjectURL(PURL[k]); delete PURL[k]; } }
async function fillImgs(root) { for (const im of root?.querySelectorAll('img[data-pd]') || []) { try { im.src = await photoUrl(im.dataset.pd); } catch (e) {} } }
function shrink(file) {
 return new Promise((ok, ko) => {
  const u = URL.createObjectURL(file), im = new Image();
  im.onload = () => { const r = Math.min(1, 1080 / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas'); c.width = Math.round(im.naturalWidth * r); c.height = Math.round(im.naturalHeight * r); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(u); c.toBlob(b => b ? ok(b) : ko(new Error('jpeg')), 'image/jpeg', .82); };
  im.onerror = () => { URL.revokeObjectURL(u); ko(new Error('img')); };
  im.src = u;
 });
}
async function addPhoto(file, d) {
 try { const b = await shrink(file); await ptx('readwrite', s => s.put(b, me + '|' + d)); dropUrl(d); PH.who = null; return true; }
 catch (e) { toast('Photo illisible ou mémoire pleine'); return false; }
}
async function delPhoto(d) { try { await ptx('readwrite', s => s.delete(me + '|' + d)); } catch (e) {} dropUrl(d); PH.who = null; }
async function drawPhotos() {
 const box = $('#mxpp'); if (!box) return;
 try { if (PH.who !== me) await loadPhotos(); } catch (e) { return; }
 const ds = PH.d;
 if (!ds.length) { box.innerHTML = '<p class="mx-fine" style="margin-bottom:0">Ajoute une photo avec ta pesée pour voir ton évolution : même tenue, même endroit, même lumière. Elles restent sur ce téléphone.</p>'; return; }
 box.innerHTML = `<div class="mx-mh" style="margin:14px 0 8px;align-items:center"><h3 style="font-size:15px">Photos</h3>${ds.length > 1 ? '<button class="s" data-mx="pcmp">Avant / après</button>' : '<span>1 photo</span>'}</div>
 <div class="mx-pr">${ds.slice().reverse().map(d => `<button data-mx="pview" data-d="${d}" aria-label="Photo du ${dShort(d)}"><img alt="" data-pd="${d}"><small>${dShort(d)}${X.weights[d] ? ' · ' + kg(+X.weights[d]) + ' kg' : ''}</small></button>`).join('')}</div>`;
 fillImgs(box);
}
function sheetPhoto() {
 const d = SH.d, w = X.weights[d];
 return head(dLong(d).replace(/^./, c => c.toUpperCase())) + `<div class="mx-pv"><img alt="Photo du ${dShort(d)}" data-pd="${d}"></div>
 ${w ? `<p class="mut" style="margin:8px 2px 0">${kg(+w)} kg ce jour-là</p>` : ''}
 <div class="row" style="margin-top:12px"><label class="mx-file" style="flex:1"><button tabindex="-1" style="width:100%;pointer-events:none">Remplacer</button><input type="file" id="mxwpr" accept="image/*"></label><button data-mx="pdel" style="flex:1;color:var(--mp)">Supprimer</button></div>`;
}
function sheetCmp() {
 const ds = PH.d, opt = v => ds.map(d => `<option value="${d}"${d === v ? ' selected' : ''}>${dShort(d)}${parseYmd(d).getFullYear() !== new Date().getFullYear() ? ' ' + parseYmd(d).getFullYear() : ''}${X.weights[d] ? ' · ' + kg(+X.weights[d]) + ' kg' : ''}</option>`).join('');
 const col = (k, l) => `<div><img alt="${l}" data-pd="${SH[k]}"><select data-cmp="${k}" aria-label="${l}">${opt(SH[k])}</select></div>`;
 const wa = +X.weights[SH.a], wb = +X.weights[SH.b], n = Math.round((parseYmd(SH.b) - parseYmd(SH.a)) / 864e5);
 return head('Avant / après') + `<div class="mx-cmp">${col('a', 'Avant')}${col('b', 'Après')}</div>
 <div class="mx-stats" style="margin-top:12px"><div><b>${wa && wb ? kg(wb - wa, true) + ' kg' : '—'}</b>écart de poids</div><div><b>${Math.abs(n)} j</b>entre les deux</div></div>`;
}

/* ---------- Objectifs ---------- */
const ACT = [[1.2, 'Peu actif (bureau, peu de marche)'], [1.375, 'Un peu de sport (1 à 3 fois par semaine)'], [1.55, 'Sport régulier (3 à 5 fois par semaine)'], [1.725, 'Sport presque tous les jours'], [1.9, 'Métier physique et sport']];
const GOALS = [['cut', -0.2, 'Perdre du poids'], ['slow', -0.1, 'Perdre du poids en douceur'], ['keep', 0, 'Garder mon poids'], ['bulk', 0.1, 'Prendre du muscle'], ['gain', 0.1, 'Prendre du poids']];
/* Prendre du poids : rythme doux (+10 %, environ +250 g par semaine) ou normal (+15 %, environ +500 g) */
const gPct = (p, g) => p.goal === 'gain' && p.gr === 'normal' ? 0.15 : g[1];
const SPLITS = [['auto', 'Conseillé (le plus simple)'], ['bal', 'Équilibré'], ['hp', 'Plus de protéines'], ['low', 'Moins de féculents et de sucre'], ['custom', 'Je choisis mes grammes']];
function compute(p, fixed) {
 const bmr = 10 * p.weight + 6.25 * p.height - 5 * p.age + (p.sex === 'h' ? 5 : -161), tdee = bmr * p.act;
 const g = GOALS.find(x => x[0] === p.goal) || GOALS[2], floor = p.sex === 'h' ? 1500 : 1200;
 /* Objectif daté (questionnaire) : le déficit ou le surplus vient du rythme à tenir, 1 kg ≈ 7 700 kcal. Ignoré si l'objectif a changé ou si la date est passée. */
 const c = p.cible, date = c && c.goal === p.goal && c.v > 0 && c.date >= new Date().toISOString().slice(0, 10);
 const vise = date ? tdee + (p.goal === 'gain' ? 1 : -1) * Math.min(1, c.v) * 1100 : tdee * (1 + gPct(p, g));
 let kcal = fixed || Math.round(vise / 10) * 10, floored = false; if (!fixed && kcal < floor) { kcal = floor; floored = true; }
 let P, C, F;
 if (p.split === 'custom' && fixed) { P = p.cp; F = p.cf; C = Math.max(0, (kcal - P * 4 - F * 9) / 4); }
 else if (p.split === 'custom') { P = p.cp; C = p.cc; F = p.cf; kcal = Math.round(P * 4 + C * 4 + F * 9); floored = false; }
 else if (p.split === 'auto') { P = p.weight * ({ cut: 2, slow: 1.8, keep: 1.6, bulk: 1.8, gain: 1.6 }[p.goal] || 1.6); F = kcal * .3 / 9; C = Math.max(0, (kcal - P * 4 - F * 9) / 4); }
 else { const pc = { bal: [25, 45, 30], hp: [35, 35, 30], low: [30, 20, 50] }[p.split]; P = kcal * pc[0] / 400; C = kcal * pc[1] / 400; F = kcal * pc[2] / 900; }
 return { bmr, tdee, kcal, p: Math.round(P), c: Math.round(C), f: Math.round(F), floored };
}
/* Objectifs : lignes à dérouler, chacune montre sa valeur quand elle est fermée. OB garde ce qui est ouvert pendant les redessins. */
const OB = {};
document.addEventListener('toggle', e => { const k = e.target.dataset?.ob; if (k && e.target.isConnected) OB[k] = e.target.open; }, true);
function obVals() {
 const nb = (L, k) => (L.find(x => String(x[0]) === String(k)) || [])[1] || '', court = t => t.replace(/ \(.*\)$/, '');
 return { toi: [G.sex === 'h' ? 'Homme' : 'Femme', G.age && `${G.age} ans`, G.height && `${G.height} cm`, G.weight && `${String(G.weight).replace('.', ',')} kg`].filter(Boolean).join(' · '),
  act: `${court(nb(ACT, G.act))} · ${String(G.waterL).replace('.', ',')} L d’eau`,
  but: (GOALS.find(g => g[0] === G.goal) || GOALS[2])[2] + (G.goal === 'gain' ? (G.gr === 'normal' ? ' · +500 g / semaine' : ' · +250 g / semaine') : '') + (G.app ? ' · peu d’appétit' : ''),
  mac: court(nb(SPLITS, G.split)), part: `Part ${nb(PARTS, G.part).toLowerCase()} · poids cuits` };
}
function vObj() {
 const lw = Object.entries(X.weights).sort(([a], [b]) => a < b ? -1 : 1).at(-1)?.[1];
 // brouillon gardé tant qu'on reste sur la page (une synchro du foyer ne doit pas effacer la saisie)
 if (!G || G._id !== me) {
  G = { sex: 'h', age: 30, height: 175, weight: 75, act: 1.55, goal: 'keep', split: 'auto', cp: 0, cc: 0, cf: 0, ...(P() || {}), waterL: waterGoal(), starch: { ...defStarch(), ...(P()?.starch || {}) }, part: P()?.part || 1, _id: me };
  if (lw) G.weight = +lw;
  if (!G.cp) { const r = compute({ ...G, split: 'auto' }); G.cp = r.p; G.cc = r.c; G.cf = r.f; }
 }
 const opt = (arr, v) => arr.map(([k, l]) => `<option value="${k}" ${String(v) === String(k) ? 'selected' : ''}>${l}</option>`).join('');
 const st = G.starch;
 const v = obVals(), debut = !P()?.targets, li = (k, t, val, html, id) => html ? `<details class="tf-det tf-ob" data-ob="${k}"${id ? ` id="${id}"` : ''}${OB[k] ?? (debut && ['toi', 'act', 'but'].includes(k)) ? ' open' : ''}><summary><span class="grow"><b>${t}</b><small data-ov="${k}">${esc(val)}</small></span></summary><div>${html}</div></details>` : '';
 /* les blocs écrits comme « titre + carte » deviennent une ligne à dérouler */
 const bloc = (k, val, h) => { if (!h) return ''; const m = h.match(/^<h2(?: id="(\w+)")?>([\s\S]*?)<\/h2><div class="card">([\s\S]*)<\/div>\s*$/); return m ? li(k, m[2], val, m[3], m[1]) : h; };
 const tr = P()?.train || { days: [], pct: 10 }, np = Object.keys(profs()).length, nk = (window.RP?.enfants() || []).length;
 return `<div class="card mx-res" id="mxres"></div>
 ${P()?.coach?.tdee ? `<p class="mx-fine">Dépense réelle mesurée par le coach : ${fmt(P().coach.tdee)} kcal / jour (bilan du ${esc(parseYmd(P().coach.last).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' }))}).</p>` : ''}
 <div class="card tf-obs">${li('toi', 'Toi', v.toi, `<label class="mx-g" style="display:grid;grid-template-columns:1fr;margin-bottom:8px;font-size:var(--t-s);color:var(--mut)">Prénom<input data-g="name" value="${esc(G.name || '')}" autocomplete="off"></label>
 <div class="seg" style="margin-bottom:10px">${[['h', 'Homme'], ['f', 'Femme']].map(([k, l]) => `<button data-mx="sex" data-v="${k}" class="${G.sex === k ? 'on' : ''}">${l}</button>`).join('')}</div>
 <div class="mx-g"><label>Âge<input data-g="age" inputmode="numeric" value="${G.age}"></label><label>Taille (cm)<input data-g="height" inputmode="numeric" value="${G.height}"></label>
 <label>Poids (kg)<input data-g="weight" inputmode="decimal" value="${G.weight}"></label></div>`)}
 ${li('act', 'Activité et eau', v.act, `<div class="mx-g"><label class="w" style="grid-column:1/-1">Activité<select data-g="act">${opt(ACT, G.act)}</select></label><label>Eau (litres / jour)<input data-g="waterL" inputmode="decimal" value="${String(G.waterL).replace('.', ',')}"></label></div>`)}
 ${li('but', 'Mon but', v.but, `<div class="mx-g"><label style="grid-column:1/-1">Objectif<select data-g="goal">${opt(GOALS.map(g => [g[0], g[2]]), G.goal)}</select></label>
 <div id="mxgr" style="grid-column:1/-1" ${G.goal === 'gain' ? '' : 'hidden'}><span class="mx-h4" style="margin:2px 0 4px;display:block">Rythme</span><div class="seg" role="group" aria-label="Rythme pour prendre du poids">${[['doux', 'Doucement', '+250 g / semaine'], ['normal', 'Normal', '+500 g / semaine']].map(([k, l, s]) => `<button data-mx="gr" data-v="${k}" class="${(G.gr || 'doux') === k ? 'on' : ''}" aria-pressed="${(G.gr || 'doux') === k}">${l}<small style="display:block;font-weight:500;opacity:.8">${s}</small></button>`).join('')}</div></div>
 <label class="mx-app" style="grid-column:1/-1;display:flex;gap:12px;align-items:center;justify-content:space-between;color:var(--txt)"><span><b style="display:block">J’ai peu d’appétit</b><small class="mut">Plus d’énergie dans de plus petites assiettes, et des collations à boire.</small></span><input type="checkbox" class="mx-sw" data-mx-app ${G.app ? 'checked' : ''}></label></div>`)}
 ${li('mac', 'Protéines, glucides, lipides', v.mac, `<div class="mx-g"><label style="grid-column:1/-1">Répartition<select data-g="split">${opt(SPLITS, G.split)}</select></label></div><div class="mx-g" id="mxcu" style="margin-top:8px" ${G.split === 'custom' ? '' : 'hidden'}><label>Protéines (g)<input data-g="cp" inputmode="numeric" value="${G.cp}"></label><label>Glucides (g)<input data-g="cc" inputmode="numeric" value="${G.cc}"></label><label>Lipides (g)<input data-g="cf" inputmode="numeric" value="${G.cf}"></label></div>`)}</div>
 <button class="p big" data-mx="apply">Enregistrer mes objectifs</button>
 <p class="mx-fine">C’est une estimation à partir de ton âge, ta taille, ton poids et ton activité : ajuste selon ta balance après 2 à 3 semaines. Ce n’est pas un avis médical.</p>
 <div class="card tf-obs">${li('part', 'Mes portions', v.part, `<p class="mut" style="margin-top:0">Utilisées automatiquement pour ta part des plats du menu. Tu peux toujours les changer au moment d’ajouter.</p>
 <div class="mx-g">${STARCH.map(([k, l]) => `<label>${l} (g)<input data-st="${k}" inputmode="numeric" value="${st[k]}"></label>`).join('')}</div>
 <div class="mx-h4">Le reste du plat (viande, légumes, sauce…)</div>
 <div class="seg" style="margin-top:4px">${PARTS.map(([v, l]) => `<button data-mx="part" data-v="${v}" class="${G.part === v ? 'on' : ''}">${l}</button>`).join('')}</div>
 <p class="mx-fine">${G.part === 'auto' ? 'Auto : ta part de chaque plat préparé est calculée pour couvrir environ un tiers de tes kcal du jour.' : 'Normale = une portion standard du plat.'} Enregistré automatiquement.</p>`)}
 ${bloc('sport', tr.days.length ? WD.filter(([d]) => tr.days.includes(d)).map(([d]) => ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'][d]).join(', ') + (tr.pct ? ` · ±${tr.pct} %` : '') : 'Aucun jour choisi', vTrain())}
 ${bloc('strava', stLink()?.n || 'Relié', vSport())}
 ${bloc('sante', 'Pas, calories et séances', vHealth())}
 ${bloc('foyer', `${np} profil${np > 1 ? 's' : ''}${nk ? ` · ${nk} enfant${nk > 1 ? 's' : ''}` : ''}`, vFoyer())}
 ${li('sauv', 'Sauvegarde et suppression', 'Exporter, importer, supprimer le profil', `<p class="mut" style="margin-top:0">Tes 4 dernières semaines, pesées, mensurations et favoris sont synchronisés entre tes appareils (même profil). L’historique complet reste sur ce téléphone : exporte-le de temps en temps.</p>
 <div class="row"><button data-mx="export" style="flex:1">Exporter</button><label class="mx-file" style="flex:1"><button tabindex="-1" style="width:100%;pointer-events:none">Importer</button><input type="file" id="mximp" accept="application/json,.json"></label></div>${iaAccord() ? '<div class="mx-kv" style="margin-top:10px"><span>Repas en photo : tu as accepté l’envoi à Anthropic</span><button class="s" data-mx="iaretire">Retirer</button></div>' : ''}
 <button class="big tf-dang" data-mx="delp" style="margin-top:4px">Supprimer le profil ${esc(P()?.name || '')} et ses données</button>
 <p class="mx-fine">Efface le profil, son journal, ses pesées, ses séances et ses liens Strava / Apple Santé, sur ce téléphone et dans le foyer.</p>`)}</div>
 ${MM()?.tf ? `<button class="big" data-lm="logout" style="width:100%;margin-top:6px">Se déconnecter</button><button class="tf-implnk" data-lm="tfch" style="display:block;margin:6px auto;min-height:44px">Changer mon mot de passe</button><p class="mx-fine" style="text-align:center">Connecté avec ${esc(MM().tf.email)}</p>` : ''}
 <p class="mx-fine">Valeurs nutritionnelles des produits : <a href="https://fr.openfoodfacts.org" target="_blank" rel="noopener">Open Food Facts</a>, base libre (licence ODbL). <a href="confidentialite.html">Confidentialité</a> · <a href="conditions.html">Conditions</a> · <a href="mentions-legales.html">Mentions légales</a> · <a href="mailto:toqueforme@gmail.com?subject=Toque%20%26%20Forme">Nous écrire</a></p>`;
}
/* Nom du foyer : mxfoyer = { nom, owner }. Seul le responsable du foyer (celui qui l'a créé, ou le premier qui le nomme)
   peut le changer ; c'est aussi lui qui portera l'abonnement. */
const foyer = () => MM()?.S?.mxfoyer || {};
function vFoyer() {
 const T = MM()?.tf;
 if (T) { const n = Object.keys(profs()).length, kids = window.RP?.enfants() || [], fy = foyer(), boss = !fy.owner || fy.owner === me, bn = profs()[fy.owner]?.name;
  return `<h2>${fy.nom ? esc(fy.nom) : 'Foyer'}</h2><div class="card">
  ${boss ? `<label class="tf-lab" for="mxfnom" style="display:block;margin-top:0">Nom du foyer</label><div class="row" style="margin-bottom:10px"><input id="mxfnom" maxlength="40" value="${esc(fy.nom || '')}" placeholder="Ex. Famille Martin, Coloc du 12" autocomplete="off" enterkeyhint="done"><button class="p" data-mx="fnom">OK</button></div>`
   : `<div class="mx-kv"><span>Nom du foyer</span><b>${esc(fy.nom || 'Sans nom')}</b></div><p class="mx-fine" style="margin-top:0">Seul${bn ? ` ${esc(bn)},` : ''} le responsable du foyer, peut le renommer.</p>`}
  <p class="mut" style="margin-top:0">${n} profil${n > 1 ? 's' : ''}${kids.length ? ` · ${kids.length} enfant${kids.length > 1 ? 's' : ''}` : ''} · connecté avec ${esc(T.email)}</p>
  <p class="tf-lab">Un enfant</p><p class="mx-fine" style="margin-top:0">Pas de compte ni d’e-mail : tu indiques son prénom et son année de naissance, et cet enfant compte dans les plats et les courses.</p>
  ${kids.map(k => `<div class="mx-kv"><span>${esc(k.name)} · ${k.age} an${k.age > 1 ? 's' : ''}</span><button class="s" data-mx="kid" data-id="${esc(k.id)}" aria-label="Modifier ${esc(k.name)}">Modifier</button></div>`).join('')}
  <button class="p big" data-mx="kid" style="margin-top:12px">${kids.length ? 'Ajouter un autre enfant' : 'Ajouter un enfant'}</button>
  <p class="tf-lab">Un adulte</p><p class="mx-fine" style="margin-top:0">Chaque adulte installe l’app sur son téléphone, se connecte avec son e-mail et ouvre ton invitation (valable 7 jours). Vous partagez repas et courses, chacun garde son journal.</p>
  <button class="s big mx-ib" data-lm="tfinvite">${ico(I.copy, 15)}Inviter un adulte</button>
  <button class="tf-implnk" data-lm="tfmembres">Voir les comptes du foyer</button>
  <button class="s" data-lm="tfleave" style="color:var(--mut)">Quitter le foyer</button></div>`; }
 const c = MM()?.supa?.code; if (!c) return '';
 const f = String(c).replace(/(.{4})(?=.)/g, '$1-'), link = `${window.APP_URL || location.origin + location.pathname}#rejoindre=${c}`; CP.invite = link; CP.code = f;
 const n = Object.keys(profs()).length, menus = Object.keys(MM().S?.menu || {}).length, fy = foyer(), boss = !fy.owner || fy.owner === me, bn = profs()[fy.owner]?.name;
 return `<h2>${fy.nom ? esc(fy.nom) : 'Foyer'}</h2><div class="card">
 ${boss ? `<label class="tf-lab" for="mxfnom" style="display:block;margin-top:0">Nom du foyer</label><div class="row" style="margin-bottom:10px"><input id="mxfnom" maxlength="40" value="${esc(fy.nom || '')}" placeholder="Ex. Famille Martin, Coloc du 12" autocomplete="off" enterkeyhint="done"><button class="p" data-mx="fnom">OK</button></div>`
  : `<div class="mx-kv"><span>Nom du foyer</span><b>${esc(fy.nom || 'Sans nom')}</b></div><p class="mx-fine" style="margin-top:0">Seul${bn ? ` ${esc(bn)},` : ''} le responsable du foyer, peut le renommer.</p>`}
 <div class="mx-kv"><span>Code du foyer</span><b class="lm-code-s">${esc(f)}</b></div>
 <div class="mx-kv"><span>${n} profil${n > 1 ? 's' : ''}${menus ? ' · menus Menu Maison reliés' : ''}</span><button class="s mx-ib" data-mx="cp" data-k="invite">${ico(I.copy, 15)}Lien d’invitation</button></div>
 <p class="mx-fine">Envoie le lien à quelqu’un du foyer : il crée son profil et voit les mêmes menus et produits. Chacun a son journal dans son profil.</p>
 <button class="s" data-lm="logout" style="color:var(--mut)">Changer de foyer</button></div>`;
}
function vTrain() {
 const tr = P()?.train || { days: [], pct: 10 }, b = targets(), n = tr.days.length;
 const ex = n && n < 7 && tr.pct ? (() => { const d = b.kcal * tr.pct / 100; return `Jours sport ${fmt(b.kcal + d)} kcal (glucides ${Math.round(b.c + d / 4)} g) · jours repos ${fmt(b.kcal - d * n / (7 - n))} kcal (glucides ${Math.max(0, Math.round(b.c - d * n / (7 - n) / 4))} g)`; })() : 'Choisis tes jours d’entraînement habituels.';
 return `<h2>Jours de sport</h2><div class="card"><p class="mut" style="margin-top:0">Plus de glucides les jours d’entraînement, un peu moins les jours de repos. Protéines, lipides et moyenne de la semaine ne changent pas.</p>
 <div class="mx-wd">${WD.map(([v, l]) => `<button data-mx="wday" data-d="${v}" class="${tr.days.includes(v) ? 'on' : ''}" aria-pressed="${tr.days.includes(v)}">${l}</button>`).join('')}</div>
 <div class="seg" style="margin-top:10px">${[[0, 'Aucun écart'], [10, '±10 %'], [15, '±15 %'], [20, '±20 %']].map(([v, l]) => `<button data-mx="tpct" data-v="${v}" class="${(tr.pct ?? 10) === v ? 'on' : ''}">${l}</button>`).join('')}</div>
 <p class="mx-fine" style="margin-bottom:0">${ex.replace(/\.$/, "")}. Tu peux changer le type d’un jour dans le Journal.</p></div>`;
}
function readGoals() {
 document.querySelectorAll('[data-g]').forEach(i => { const k = i.dataset.g; G[k] = ['goal', 'split', 'name'].includes(k) ? i.value : num(i.value); });
 document.querySelectorAll('[data-st]').forEach(i => { G.starch[i.dataset.st] = Math.round(num(i.value)); });
}
function updGoals() {
 const box = $('#mxres'); if (!box || !G) return;
 const ok = G.age >= 14 && G.age <= 100 && G.height >= 120 && G.height <= 230 && G.weight >= 30 && G.weight <= 300;
 $('#mxcu')?.toggleAttribute('hidden', G.split !== 'custom'); $('#mxgr')?.toggleAttribute('hidden', G.goal !== 'gain');
 for (const [k, t] of Object.entries(obVals())) { const e = document.querySelector(`[data-ov="${k}"]`); if (e) e.textContent = t; }
 if (!ok) document.querySelector('[data-ob=toi]')?.setAttribute('open', '');
 const btn = document.querySelector('[data-mx="apply"]'); if (btn) btn.disabled = !ok;
 if (!ok) { box.innerHTML = `<p class="mut" style="margin:0">Vérifie l’âge, la taille et le poids.</p>`; return; }
 const r = compute(G), pc = k => r.kcal ? Math.round(r[k] * (k === 'f' ? 9 : 4) / r.kcal * 100) : 0;
 const actuel = window.CO?.obj?.()?.kcal || P()?.targets?.kcal, autre = actuel && Math.round(actuel) !== Math.round(r.kcal);
 box.innerHTML = `<div class="mx-mh"><h3>${autre ? 'Nouveau calcul' : 'Ton objectif'}</h3><span>par jour</span></div>${autre ? `<p class="mx-fine" style="margin:0 0 6px">Ton objectif actuel reste <b>${fmt(actuel)} kcal</b> tant que tu n’appliques pas ce calcul.</p>` : ''}<div class="mx-big">${fmt(r.kcal)} <span style="font-size:var(--t-l);font-weight:500">kcal</span></div>
 <div class="mx-stats" style="margin:12px 0">${MK.map(([k, n]) => `<div><b style="color:var(--m${k})">${r[k]} g</b>${n} · ${pc(k)} %</div>`).join('')}<div><b>${fmt(r.tdee)}</b>kcal brûlées par jour</div></div>
 <p class="mx-fine" style="margin:0">Au repos, ton corps brûle ${fmt(r.bmr)} kcal par jour${r.floored ? ` · ramené au minimum conseillé de ${fmt(r.kcal)} kcal` : ''}.</p>`;
}

/* ---------- Feuilles (ajout, scan, quantité, création) ---------- */
function openSheet(s) { stopScan(); const t = $('#toast'); if (t && !SH) t.style.display = 'none'; SH = s; drawSheet(); $('#mxm').classList.add('on'); document.body.style.overflow = 'hidden'; }
function closeSheet() { stopScan(); SH = null; $('#mxm').classList.remove('on'); document.body.style.overflow = ''; window.tfJauges?.(); }
const head = t => `<div class="mx-sh"><h3 id="mxh">${t}</h3><button class="mx-x" data-mx="close" aria-label="Fermer"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>`;
const mealSeg = (v, act) => `<div class="seg mx-mseg" style="margin:10px 0" role="group" aria-label="Repas">${MEALS.map(([k, n]) => `<button data-mx="${act}" data-m="${k}" class="mx-ms-${k}${v === k ? ' on' : ''}" aria-pressed="${v === k}">${n.replace('Petit-déjeuner', 'Petit-déj')}</button>`).join('')}</div>`;

function drawSheet() {
 const s = $('#mxs'); if (!SH) return;
 if (SH.mode === 'photo' || SH.mode === 'cmp') { s.innerHTML = SH.mode === 'photo' ? sheetPhoto() : sheetCmp(); fillImgs(s); return; }
 if (SH.mode === 'add') iaEtat();
 if (SH.mode === 'phrase') { s.innerHTML = sheetPhrase(); majPhrase(); return; }
 if (SH.mode === 'add') s.innerHTML = `<div class="mx-top">` + head('Ajouter un aliment') + `<div class="mx-mch" role="group" aria-label="Dans quel repas ?">${mealSeg(SH.meal, 'qmeal')}</div><input id="mxq" type="search" enterkeyhint="search" placeholder="Rechercher un aliment ou une marque" value="${esc(SH.q || '')}" autocomplete="off"></div>
  ${SH.bind ? `<div class="ban w" style="margin-top:8px">Ce code-barres (${esc(SH.bind.code)}) ${esc(SH.bind.why)}. ${SH.q ? 'Choisis-le ci-dessous' : 'Tape son nom ci-dessus (ex. « filet de poulet »)'}, ou un produit très proche : il sera reconnu au prochain scan, pour tout le foyer.<button class="s" data-mx="bindform" style="display:block;margin-top:6px">Photographier ou recopier l’étiquette</button></div>` : ''}
  ${SH.meal === 'x' ? '' : iaOk() ? `<div class="row" style="margin-top:8px">${iaPick('Photo de mon repas', 1)}</div>` : ''}
  ${SH.meal === 'x' ? `<div class="mx-add4 mx-x1"><button class="p" data-mx="scan">${ico(I.scan, 20)}Scanner un produit</button></div>` : `<div class="mx-add4"><button class="p" data-mx="scan">${ico(I.scan, 20)}Scanner</button><button data-mx="create">${ico(I.edit, 20)}Créer</button><button data-mx="quick">${ico(I.bolt, 20)}Rapide</button><button data-mx="dehors">${ico(I.dehors, 20)}Repas dehors</button></div>`}
  ${SH.q || SH.cat || SH.meal !== 'l' && SH.meal !== 'd' ? '' : dhRecent()}<div id="mxl">${list()}</div><div id="mxmulti">${multiBar()}</div>`;
 else if (SH.mode === 'scan') {
  s.innerHTML = head('Scanner un code-barres') + `<div class="mx-vid"><video id="mxv" playsinline muted></video></div><div class="mx-st" id="mxst" role="status">Vise le code-barres…</div>
  <div class="row"><input id="mxean" inputmode="numeric" placeholder="Ou tape les chiffres" autocomplete="off"><button class="p" data-mx="ean">Chercher</button></div>
  <label class="mx-file" style="margin-top:8px"><button tabindex="-1" style="width:100%;pointer-events:none">Lire depuis une photo</button><input type="file" id="mxph" accept="image/*" multiple></label>
  <p class="mx-fine">Plusieurs produits ? Prends-les ensemble en photo, codes-barres visibles : je les lis tous et tu les ajoutes en une fois.</p>
  <p class="mx-fine">Produits trouvés dans Open Food Facts, la base libre et collaborative. Chaque produit scanné reste ensuite disponible sans connexion.</p>`;
  startScan();
 }
 else if (SH.mode === 'multi') s.innerHTML = sheetMulti();
 else if (SH.mode === 'ia') s.innerHTML = sheetIA();
 else if (SH.mode === 'qty') s.innerHTML = sheetQty();
 else if (SH.mode === 'dish') s.innerHTML = sheetDish();
 else if (SH.mode === 'savemeal') { const es = peek(day).entries.filter(e => e.meal === SH.meal), t = totals(es);
  const same = Object.values(X.meals || {}).find(m => m.k === SH.meal), dn = same ? same.name : MN[SH.meal] + ' habituel';
  s.innerHTML = head('Mettre en favori') + `<p class="mut" style="margin-top:-4px">${es.length} aliment${es.length > 1 ? 's' : ''} · ${fmt(t.kcal)} kcal. Tu le retrouveras en haut de « Ajouter » et dans ton journal, pour le noter en un geste.</p>
  <label class="mx-g" style="grid-template-columns:1fr;font-size:var(--t-s);color:var(--mut)">Nom du repas<input id="mxmn" value="${esc(dn)}" maxlength="40" autocomplete="off"></label>
  <div>${es.map(e => `<div class="mx-kv"><span>${esc(e.name)}</span><span class="mut">${e.quick ? fmt(mac(e).kcal) + ' kcal' : esc(mealAmt(e))}</span></div>`).join('')}</div>
  <p class="mx-fine">Même nom qu’un favori existant : il est remplacé par ce repas.</p>
  <div class="bar"><button class="p mx-ib" data-mx="savemealok">${ico(I.starF, 16)}Mettre en favori</button></div>`; }
 else if (SH.mode === 'editmeal') s.innerHTML = sheetEditMeal();
 else if (SH.mode === 'dehors') s.innerHTML = sheetDehors();
 else if (SH.mode === 'pick') s.innerHTML = head('Profil') + vPick(false).replace('<div class="card">', '<div>');
 else if (SH.mode === 'form') s.innerHTML = sheetForm();
 else if (SH.mode === 'quick') { const q = SH.q || {}, i = (n, l, w) => `<label${w ? ' class="w"' : ''}>${l}<input name="${n}" ${n === 'name' ? '' : 'inputmode="decimal"'} value="${esc(q[n] ?? '')}" autocomplete="off"></label>`;
  s.innerHTML = head('Ajout rapide') + `<p class="mut" style="margin-top:-4px">Pour un resto, un plat sans étiquette ou des macros déjà connues.</p><form id="mxqf" class="mx-form">${i('name', 'Nom (facultatif)', 1)}${i('kcal', 'Calories (kcal)')}${i('p', 'Protéines (g)')}${i('c', 'Glucides (g)')}${i('f', 'Lipides (g)')}<p class="mx-fine w" id="mxqk"></p></form>${mealSeg(SH.meal, 'qmeal')}<div class="bar"><button class="p" data-mx="qsave">${SH.entryId ? 'Enregistrer' : 'Ajouter au journal'}</button></div>${SH.entryId ? '<button data-mx="del" class="mx-del mx-dell">Supprimer du journal</button>' : ''}`; }
 if (SH.mode === 'add') setTimeout(() => { if (!SH.q) return; const i = $('#mxq'); i?.focus(); i?.setSelectionRange?.(i.value.length, i.value.length); }, 30);
}

/* ---------- Repas favoris : un repas complet (plusieurs aliments + quantités) noté en un geste ---------- */
const sortMeals = (ms, k) => ms.sort((a, b) => (b[1].k === k) - (a[1].k === k) || (b[1].u || 0) - (a[1].u || 0) || a[1].name.localeCompare(b[1].name));
const mealSub = m => { const t = totals(m.items); return `${m.items.length} aliment${m.items.length > 1 ? 's' : ''} · P ${r0(t.p)} · G ${r0(t.c)} · L ${r0(t.f)}`; };
function mealRows(ms, title = 'Mes repas favoris') {
 if (!ms.length) return '';
 return `<div class="mx-h4">${title}</div>` + ms.map(([id, m]) => { const t = totals(m.items); return `<div class="mx-sm"><button class="mx-fr" data-mx="usemeal" data-id="${esc(id)}" aria-label="Ajouter ${esc(m.name)}, ${fmt(t.kcal)} kilocalories"><span><b><span class="mx-star">${ico(I.starF, 13)}</span>${esc(m.name)}</b><small>${mealSub(m)}</small></span><span>${fmt(t.kcal)} <small>kcal</small></span></button><button class="mx-ed" data-mx="editmeal" data-id="${esc(id)}" aria-label="Modifier ${esc(m.name)}">${ico(I.edit, 17)}</button></div>`; }).join('');
}
function favBlock(ms) {
 const cur = peek(day).entries.filter(e => e.meal === SH.meal), nm = MN[SH.meal].toLowerCase();
 const save = cur.length ? `<button class="mx-ib mx-favsave" data-mx="savemeal" data-m="${SH.meal}">${ico(I.star, 16)}Mettre ${SH.meal === 's' ? 'mes collations' : 'mon ' + nm} en favori<small>${cur.length} aliment${cur.length > 1 ? 's déjà notés' : ' déjà noté'}</small></button>` : '';
 if (ms.length) return mealRows(ms) + save;
 return `<div class="mx-h4">Mes repas favoris</div><div class="mx-favnone">${save || `<p class="mut">${SH.meal === 's' ? 'Note une fois tes collations habituelles, puis mets-les en favori avec l’étoile : un seul geste suffira ensuite.' : `Note une fois ton ${nm} habituel (tous ses aliments), puis mets-le en favori avec l’étoile. Ensuite, un seul geste suffit pour le noter.`}</p>`}</div>`;
}
/* Extra : apéro, soirée, fast food. Raccourcis quand rien n'est noté. */
const XQ = [['Bière blonde (5 %)', 'Une bière'], ['Vin rouge (12,5 %)', 'Un verre de vin']];
function xChips() { return `<div class="mx-jchips">${XQ.map(([n, l]) => { const f = BASE.find(x => x.name === n); return f ? `<button class="s mx-chip" data-mx="pick" data-f="${f.id}" data-m="x">${ico(I.plus, 14)}${esc(l)}<small>${fmt(f.per100.kcal * f.serving / 100)} kcal</small></button>` : ''; }).join('')}<button class="s mx-chip" data-mx="add" data-m="x" data-cat="apero">${ico(I.plus, 14)}Chips et apéro</button><button class="s mx-chip" data-mx="add" data-m="x" data-cat="ff">${ico(I.plus, 14)}Fast food</button></div>`; }
const SRC_ALC = 'Boissons : valeurs pour 100 ml (ANSES Ciqual, USDA, étiquettes). L’alcool compte 7 kcal par gramme, inclus dans les calories, mais ce n’est ni une protéine, ni un glucide, ni un lipide. Un verre standard = 10 g d’alcool pur. L’abus d’alcool est dangereux pour la santé, à consommer avec modération.';
const SRC_FF = 'Fast food : valeurs publiées par chaque enseigne en France (Five Guys : sans sauce ni garniture ; sans enseigne : ANSES Ciqual ; Domino’s : moyennes du guide de la marque, kebab : ANSES Ciqual).';
const ffSrc = f => f.brand === 'Sans enseigne' ? 'valeurs moyennes ANSES Ciqual' : f.brand === 'Five Guys' ? 'valeurs officielles Five Guys France, sans sauce ni garniture' : f.brand === 'Kebab' ? 'valeurs ANSES Ciqual' : f.brand === "Domino's" ? 'valeurs moyennes Domino’s' : f.brand === "O'Tacos" ? 'analyse CLCV' : 'valeurs officielles ' + f.brand + (f.brand === 'Subway' ? ' Europe' : ' France');
const qtyTxt = (f, pcs, u) => plural(pcs, u.l) + (f.ff ? '' : ' · ' + (isDrink(f) ? vol(pcs * u.g) : fmt(pcs * u.g) + ' g'));
const pcsChips = f => f.dp > 1 ? (/nugget/.test(f.unit?.l) ? [4, 6, 9, 20] : [f.dp, f.dp * 2, f.dp * 3, f.dp * 5]) : [1, 2, 3, 4];
const CATS = [['alc', 'Boissons'], ['apero', 'Chips et apéro'], ['ff', 'Fast food'], ['dss', 'Desserts']];
const GLACE = '<path d="M7 11a5 5 0 0 1 10 0z"/><path d="M7.5 11 12 21l4.5-10"/>';
const catIco = (k, s) => ico(k === 'alc' ? I.glass : k === 'apero' ? I.chips : k === 'ff' ? I.burger : GLACE, s);
const catBar = () => `<div class="chips mx-cats" role="group" aria-label="Catégories">${CATS.map(([k, n]) => `<button data-mx="cat" data-v="${k}" class="${SH.cat === k ? 'on' : ''}" aria-pressed="${SH.cat === k}">${catIco(k, 15)}${n}</button>`).join('')}</div>`;
function catGroups(c) {
 if (c === 'alc') { const g = {}; BASE.filter(f => f.drink).forEach(f => (g[f.cat] = g[f.cat] || []).push(f)); return ['Bières et cidres', 'Vins et champagne', 'Cocktails', 'Alcools forts', 'Sodas et jus'].filter(k => g[k]).map(k => [k, g[k]]); }
 if (c === 'dss') return [['Glaces', BASE.filter(f => f.dss && /glac|sorbet/i.test(f.name))], ['Pâtisseries et viennoiseries', BASE.filter(f => f.dss && !/glac|sorbet|bonbon|barre|pop-corn/i.test(f.name))], ['Sucreries', BASE.filter(f => f.dss && /bonbon|barre|pop-corn/i.test(f.name))]];
 if (c === 'apero') return [['Marques', BASE.filter(f => f.apero && !f.extra)], ['À tartiner et à grignoter', BASE.filter(f => f.apero && f.extra)], ['Sans marque', BASE.filter(f => !f.hide && !f.apero && !f.extra && /^(chips|tuiles|biscuits (aperitif|sales)|bretzels|cacahuetes|noix de cajou|pistaches|olives|saucisson sec)/.test(norm(f.name)))]];
 const g = {}; BASE.filter(f => f.ff).forEach(f => (g[f.brand] = g[f.brand] || []).push(f)); return Object.entries(g);
}
/* Plats préparés au choix : au déjeuner (et au dîner si midis et soirs), un geste pour noter le plat de la semaine
   qu'on a envie de manger, avec ce qui reste de portions ; « Changer » remplace le plat déjà noté. */
const mpId = (e, L) => { const s = String(e.src || ''); if (!s.startsWith('mp:')) return null; const id = s.split(':')[2]; return id && L.some(x => x.id === id) ? id : L.find(x => x.nom === e.name)?.id || null; };
function mpInfo(k) {
 if (k !== 'l' && k !== 'd') return null; const inf = window.RP?.platsJour?.(me, k, day); if (!inf) return null;
 const eat = {}; inf.jours.forEach(ds => peek(ds).entries.forEach(e => { const id = mpId(e, inf.L); if (id) eat[id] = (eat[id] || 0) + 1; }));
 inf.L.forEach(x => { x.reste = Math.max(0, x.n - (eat[x.id] || 0)); }); return inf;
}
const MPI = {};
function mpChips(k, es) {
 const inf = mpInfo(k); MPI[k] = inf; if (!inf) return '';
 const cur = es.find(e => mpId(e, inf.L)), curId = cur && mpId(cur, inf.L);
 if (cur && !MPOPEN[k]) return `<div class="mx-jchips mx-mpj"><button class="s mx-chip" data-mx="mpopen" data-m="${k}">Changer de plat préparé</button></div>`;
 const L = inf.L.filter(x => x.id !== curId && x.reste > 0); if (!L.length) return cur ? '<p class="mx-mpt">Plus d’autre plat préparé cette semaine.</p>' : '';
 return `<div class="mx-mpj"><p class="mx-mpt">${cur ? 'Changer pour un autre plat préparé' : 'Quel plat préparé aujourd’hui ?'}</p><div class="mx-jchips">${L.map(x => `<button class="s mx-chip mx-mpc" data-mx="mpj" data-id="${esc(x.id)}" data-m="${k}" aria-label="${cur ? 'Remplacer par' : 'Noter'} ${esc(x.nom)}, ${x.reste} portion${x.reste > 1 ? 's' : ''} restante${x.reste > 1 ? 's' : ''}">${cur ? '' : ico(I.plus, 14)}<span>${esc(x.nom)}</span><small>reste ${x.reste} · ${fmt(x.kcal)} kcal</small></button>`).join('')}</div></div>`;
}
const MPOPEN = {};
function mpPick(k, id) {
 const inf = MPI[k] || mpInfo(k), x = inf?.L.find(y => y.id === id); if (!x) return;
 const d = dayOf(day); undo = { d: day, e: JSON.parse(JSON.stringify(d.entries)) };
 const old = d.entries.find(e => e.meal === k && mpId(e, inf.L)), g = x.g > 0 ? x.g : 100, f = 100 / g;
 const e = { id: old?.id || uid(), meal: k, name: x.nom, grams: g, per100: { kcal: x.kcal * f, p: x.p * f, c: x.c * f, f: x.f * f }, pcs: 1, ul: 'portion', src: `mp:${k}:${id}` };
 if (old) d.entries[d.entries.indexOf(old)] = e; else d.entries.push(e);
 MPOPEN[k] = 0; save(); rerender(); undoToast(`${x.nom} · ${MN[k]}`); window.FB?.go?.('set');
}
function favChips(k) {
 const ms = sortMeals(Object.entries(X.meals || {}).filter(([, m]) => m.k === k), k).slice(0, 2);
 return ms.length ? `<div class="mx-jchips">${ms.map(([id, m]) => `<button class="s mx-chip" data-mx="usefav" data-id="${esc(id)}" data-m="${k}" aria-label="Ajouter ${esc(m.name)} au ${MN[k].toLowerCase()}">${ico(I.plus, 14)}${esc(m.name)}<small>${fmt(totals(m.items).kcal)} kcal</small></button>`).join('')}</div>` : '';
}
/* Idées adaptées à l'objectif, en tête de « Ajouter » pour le petit-déjeuner et la collation */
let IDEES = [], ITOUR = 0;
function ideesHTML() {
 const r = window.RP?.ideesRepas?.(SH.meal, ITOUR); if (!r?.L.length) return ''; IDEES = r.L;
 const b = (v, n) => `<button data-mx="igout" data-v="${v}" class="${r.st === v ? 'on' : ''}" aria-pressed="${r.st === v}">${n}</button>`;
 return `<section class="mx-idees" aria-label="Idées"><div class="mx-h4">${SH.meal === 'b' ? 'Idées de petit-déjeuner' : 'Idées de collation'}</div>${r.but ? `<p class="mx-fine">Choisies pour toi : ${r.but}.</p>` : ''}
 <div class="seg" role="group" aria-label="Sucré ou salé">${b('sucre', 'Sucré')}${b('sale', 'Salé')}</div>
 ${r.L.map((x, i) => `<button class="mx-fr" data-mx="useidee" data-i="${i}" aria-label="Noter ${esc(x.nom)}"><span><b>${esc(x.nom)}</b><small>${esc(x.dos || 'ta portion')} · ${fmt(x.p)} g de protéines</small></span><span>${fmt(x.kcal)} <small>kcal</small></span></button>`).join('')}
 <button class="s mx-chip" data-mx="iplus">Autres idées</button></section>`;
}
/* Extra : trois grands choix et les plus courants, au lieu de longues listes d'un coup */
const XTOP = ['Bière blonde (5 %)', 'Vin rouge (12,5 %)', 'Vin blanc sec (12 %)', 'Mojito', 'Cola', 'Pizza'];
function extraHome(fr) {
 const top = XTOP.map(n => BASE.find(f => f.name === n || f.name.startsWith(n))).filter(Boolean);
 const rec = X.recent.map(getFood).filter(f => f && (f.drink || f.ff || f.apero || f.dss)).slice(0, 4), autres = top.filter(f => !rec.includes(f));
 return `<div class="mx-x3">${CATS.map(([k]) => `<button data-mx="cat" data-v="${k}">${catIco(k, 26)}<span>${{ alc: 'Boissons', apero: 'Apéro', ff: 'Fast food', dss: 'Desserts' }[k]}</span></button>`).join('')}</div>`
  + (rec.length ? '<div class="mx-h4">Déjà pris</div>' + rec.map(fr).join('') : '') + '<div class="mx-h4">Les plus courants</div>' + autres.map(fr).join('');
}
function useMeal(id, meal) {
 const m = X.meals?.[id]; if (!m) return; undo = { d: day, e: JSON.parse(JSON.stringify(peek(day).entries)) };
 dayOf(day).entries.push(...m.items.map(x => ({ ...JSON.parse(JSON.stringify(x)), id: uid(), meal })));
 m.u = Date.now(); m.items.forEach(x => remember(x.foodId)); save(); rerender(); undoToast(`${m.name} ajouté · ${MN[meal]}`);
}
const mealAmt = e => e.quick ? '' : e.pcs ? nb(e.pcs) + ' ' + plural(e.pcs, e.ul) : fmt(e.grams) + ' g';
function sheetEditMeal() {
 const m = SH.draft, ok = m.items.length;
 return head('Modifier le favori') + `<label class="mx-g" style="grid-template-columns:1fr;font-size:var(--t-s);color:var(--mut)">Nom<input id="mxmn" value="${esc(m.name)}" maxlength="40" autocomplete="off"></label>
 <div class="seg" style="margin:10px 0" role="group" aria-label="Repas proposé en premier">${MEALS.map(([k, n]) => `<button data-mx="emk" data-m="${k}" class="${m.k === k ? 'on' : ''}" aria-pressed="${m.k === k}">${n.replace('Petit-déjeuner', 'Matin')}</button>`).join('')}</div>
 <div class="mx-h4">Aliments</div>${m.items.map((e, i) => `<div class="mx-kv mx-emi"><span>${esc(e.name)}</span>${e.quick ? `<span class="mut">${fmt(mac(e).kcal)} kcal</span>` : `<label class="mx-emq"><input data-ei="${i}" inputmode="decimal" value="${e.pcs ? nb(e.pcs) : fmt(e.grams)}" aria-label="Quantité de ${esc(e.name)}"><span class="mut">${e.pcs ? esc(plural(e.pcs, e.ul)) : 'g'}</span></label>`}<button class="mx-x" data-mx="emdel" data-i="${i}" aria-label="Retirer ${esc(e.name)}">×</button></div>`).join('') || '<p class="mut">Plus aucun aliment.</p>'}
 <p class="mx-fine">Pour ajouter un aliment : ajoute-le dans ton journal, puis remets le repas en favori sous le même nom.</p>
 <p class="tf-manque">Il faut un nom et au moins un aliment.</p><div class="bar"><button class="p" data-mx="emok" ${ok ? '' : 'disabled'}>Enregistrer</button></div><button data-mx="delmeal" data-id="${esc(SH.id)}" class="mx-del mx-dell">Supprimer ce favori</button>`;
}
function readEditMeal() {
 const m = SH.draft; m.name = ($('#mxmn')?.value || '').trim().slice(0, 40) || m.name;
 document.querySelectorAll('[data-ei]').forEach(i => { const e = m.items[+i.dataset.ei], v = num(i.value); if (!e || !(v > 0)) return;
  if (e.pcs) { const per = e.grams / e.pcs; e.pcs = v; e.grams = Math.round(v * per * 10) / 10; } else e.grams = Math.round(v * 10) / 10; });
}
/* Cocher plusieurs aliments d'affilée : le « + » note la dernière quantité prise (sinon la portion, sinon 100 g),
   la feuille reste ouverte ; toucher la coche retire l'aliment. */
const richeP = (p, kcal) => p >= 5 && p * 4 >= kcal * 0.2; /* au moins 20 % de l'énergie en protéines */
function dernierePrise(id) {
 for (let i = 0; i < 30; i++) { const e = peek(addDays(today(), -i)).entries.findLast(x => x.foodId === id); if (e) return e; }
}
const plusBtn = f => { const on = SH.added?.some(a => a.fid === f.id); return `<button class="mx-plus1${on ? ' on' : ''}" data-mx="plus" data-f="${esc(f.id)}" data-n="${esc(f.name)}" aria-pressed="${!!on}" aria-label="${on ? 'Retirer' : 'Ajouter'} ${esc(f.name)}">${ico(on ? I.check : I.plus, 18)}</button>`; };
function multiBar() {
 const L = SH.added || []; if (!L.length) return '';
 const k = L.reduce((t, a) => t + a.kcal, 0), x = L.at(-1);
 return `<div class="mx-mbar"><p role="status"><b>${L.length} ajouté${L.length > 1 ? 's' : ''} · ${fmt(k)} kcal</b><small>${esc(x.name)}${x.qty ? ' · ' + esc(x.qty) : ''}${x.riche ? ' <em>Riche en protéines</em>' : ''}</small></p><button class="p" data-mx="close">Terminé</button></div>`;
}
function noteAjout(e) {
 const m = mac(e);
 (SH.added = SH.added || []).push({ id: e.id, fid: e.foodId, name: e.name, qty: mealAmt(e), kcal: m.kcal, riche: richeP(m.p, m.kcal) });
}
function majPlus(fid) {
 const on = !!SH.added?.some(a => a.fid === fid);
 document.querySelectorAll('#mxl [data-mx=plus]').forEach(b => { if (b.dataset.f !== fid) return; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); b.setAttribute('aria-label', (on ? 'Retirer ' : 'Ajouter ') + b.dataset.n); b.innerHTML = ico(on ? I.check : I.plus, 18); });
 const bar = $('#mxmulti'); if (bar) bar.innerHTML = multiBar();
}
function basculer(fid) {
 const deja = SH.added?.find(a => a.fid === fid);
 if (deja) {
  const d = dayOf(day); d.entries = d.entries.filter(e => e.id !== deja.id); SH.added = SH.added.filter(a => a !== deja);
 } else {
  const f = getFood(fid) || SH.off?.find(x => x.id === fid); if (!f) return;
  const u = unitOf(f), avant = dernierePrise(f.id);
  let g = f.serving || 100, pcs = 0;
  if (avant) { g = avant.grams; pcs = u && avant.pcs && avant.ul === u.l ? avant.pcs : 0; }
  else if (u) { pcs = f.dp || 1; g = pcs * u.g; }
  const meal = f.drink && f.per100.al > 0 ? 'x' : SH.meal;
  if (!f.base && !f.fp && !X.foods[f.id] && f.src !== 'menu') X.foods[f.id] = strip(f);
  const e = { id: uid(), meal, foodId: f.id, name: f.name, brand: f.brand || '', grams: g, per100: { ...f.per100 }, ...(pcs ? { pcs, ul: u.l } : {}) };
  dayOf(day).entries.push(e); remember(f.id); noteAjout(e); window.FB?.go?.('set');
 }
 save(); rerender(); majPlus(fid);
}
/* Recherche en ligne : lancée toute seule quand on arrête de taper, ou par le bouton */
let oT = 0;
function runOff(silent) {
 const q = (SH?.q || '').trim(); if (!q || busy) return; busy = true; const l0 = $('#mxl'); if (l0) l0.innerHTML = list();
 offSearch(q).then(r => { if (!SH || (SH.q || '').trim() !== q) return; SH.off = r; if (!r.length && !silent) toast('Aucun produit trouvé en ligne'); })
  .catch(() => { if (!silent) toast(navigator.onLine ? 'La recherche en ligne ne répond pas, réessaie plus tard' : 'Hors ligne : la recherche en ligne reviendra avec le réseau. Tes aliments et le drive restent cherchables.'); })
  .finally(() => { busy = false; const l = $('#mxl'); if (l && SH) l.innerHTML = list(); });
}
function list() {
 let q = norm((SH.q || '').trim()), corr = ''; const groups = [], favs = (X.favs || []).map(getFood).filter(Boolean), meals = Object.entries(X.meals || {});
 let mh = q ? mealRows(meals.filter(([, m]) => norm(m.name).includes(q))) : SH.cat ? '' : favBlock(sortMeals(meals, SH.meal));
 if (!q) {
  if (favs.length) groups.push(['Favoris', favs]);
  const rec = X.recent.filter(id => !(X.favs || []).includes(id)).map(getFood).filter(Boolean); if (rec.length) groups.push(['Récents', rec.slice(0, 15)]);
  const mine = Object.values(X.foods).filter(f => !X.recent.includes(f.id) && !(X.favs || []).includes(f.id)).sort((a, b) => a.name.localeCompare(b.name)); if (mine.length) groups.push(['Mes produits', mine]);
  const fps = fpFoods(); if (fps.length) groups.push(['Produits de votre drive', fps]);
  if (SH.cat) groups.length = 0, groups.push(...catGroups(SH.cat));
  else groups.push(['Aliments courants', BASE.filter(f => !f.hide && !f.drink && !f.ff && !f.apero && !f.dss)]);
 } else {
  corr = window.MATCH?.corrige?.(SH.q, () => [...BASE, ...Object.values(X.foods), ...(XT ? [...XT.c, ...XT.m] : [])].map(f => f.name + ' ' + (f.brand || '') + ' ' + (f.syn || '')), `${Object.keys(X.foods).length}.${XT ? 1 : 0}`);
  if (corr) q = norm(corr);
  const w0 = q.split(/[\s'’]+/).filter(Boolean), w1 = w0.filter(x => !/^(de|du|des|d|la|le|les|l|au|aux|a|et|en|avec|a la)$/.test(x)), w = (w1.length ? w1 : w0).map(x => x.length > 3 ? x.replace(/(s|x)$/, '') : x), hit = f => { const s = norm(f.name + ' ' + (f.brand || '') + ' ' + (f.barcode || '') + ' ' + (f.syn || '')); return w.every(x => s.includes(x)); };
  const rk = f => { const n = norm(f.name); return f.brand && norm(f.brand).replace(/[^a-z0-9]/g, '').startsWith(w[0].replace(/[^a-z0-9]/g, '')) ? -1 : n.startsWith(w[0]) ? 0 : n.split(/[^a-z0-9]+/).some(x => x.startsWith(w[0])) ? 1 : 2; };
  const xh = f => w.every(x => f._s.includes(x)), xc = XT ? XT.c.filter(xh).sort((a, b) => rk(a) - rk(b) || a.name.length - b.name.length) : [], mbc = new Set(Object.values(X.foods).map(f => f.barcode).filter(Boolean)), xm = XT ? XT.m.filter(f => xh(f) && !mbc.has(f.barcode)).map((f, i) => [f, i]).sort((a, b) => rk(a[0]) - rk(b[0]) || a[1] - b[1]).map(a => a[0]) : [];
  if (!XT) xtLoad();
  const mine = Object.values(X.foods).filter(hit), base0 = BASE.filter(f => !f.hide && hit(f)).sort((a, b) => rk(a) - rk(b) || a.name.length - b.name.length), base = base0.length || xc.length || xm.length ? base0 : (window.MATCH?.rank(corr || SH.q, BASE) || []), fh = favs.filter(f => (f.base || f.fp) && hit(f)), fpl = fpFoods().filter(hit);
  if (fpl.length) groups.push(['Produits de votre drive', fpl]);
  if (fh.length) groups.push(['Favoris', fh]);
  if (mine.length) groups.push(['Mes produits', mine]); if (base.length) groups.push(['Aliments courants', base]);
  if (xc.length) groups.push(['Table Ciqual (Anses)', xc.slice(0, 40)]); if (xm.length) groups.push(['Marques · France et pays voisins', xm.slice(0, 40)]);
  if (!XT) groups.push(['Plus d’aliments', []]);
 }
 if (SH.off?.length) groups.push(['En ligne · Open Food Facts', SH.off]);
 const star = id => (X.favs || []).includes(id) ? `<span class="mx-star">${ico(I.starF, 13)}</span>` : '';
 const fr = f => f.drink || f.ff ? `<button class="mx-fr" data-mx="pick" data-f="${esc(f.id)}"><span><b>${star(f.id)}${esc(f.name)}</b><small>${esc([f.ff ? f.brand : '', f.servingLabel + (f.drink ? ' · ' + vol(f.serving) : ''), f.per100.al ? 'alcool ' + d1(f.per100.al * f.serving / 100) + ' g' : ''].filter(Boolean).join(' · '))}</small></span><span>${fmt(f.per100.kcal * f.serving / 100)} <small>kcal</small></span></button>`
  : `<button class="mx-fr" data-mx="pick" data-f="${esc(f.id)}"><span><b>${star(f.id)}${esc(f.name)}</b><small>${esc([f.fp && !f.exact ? 'valeurs moyennes' : '', marque(f.brand), f.mq && f.pays && !f.pays.includes('F') ? PAYS[f.pays[0]] : '', f.mq && f.mag.length ? 'chez ' + f.mag.slice(0, 2).join(', ') : '', f.serving ? (f.servingLabel || 'portion') + ' · ' + r0(f.serving) + ' g' : ''].filter(Boolean).join(' · '))}</small></span><span>${r0(f.per100.kcal)} <small>kcal/100 g</small></span></button>`;
 if (!q && !SH.cat && SH.meal === 'x' && !SH.bind) return extraHome(SH.bind ? fr : f => `<div class="mx-sm">${fr(f)}${plusBtn(f)}</div>`);
 const ligne = f => SH.bind ? fr(f) : `<div class="mx-sm">${fr(f)}${plusBtn(f)}</div>`;
 const plie = !q && SH.cat; /* dans une catégorie d'Extra, une famille à la fois */
 const phr = q && !SH.bind && window.PH?.ressemble(SH.q) ? `<button class="mx-phq" data-mx="phrase" data-q="${esc(SH.q)}">${ico(I.edit, 18)}<span><b>C’est un repas entier ?</b><small>Ajouter tous les aliments d’un coup</small></span></button>` : '';
 let h = (q ? '' : SH.cat || SH.meal === 'x' ? catBar() : '') + (q || SH.cat ? '' : ideesHTML()) + (corr ? `<p class="mut" role="status">Résultats pour « ${esc(corr)} »</p>` : '') + mh + groups.map(([n, fs], i) => { const l = fs.length ? fs.map(ligne).join('') : '<p class="mut">Chargement de la base d’aliments…</p>'; return plie ? `<details class="mx-xg" ${i ? '' : 'open'}><summary class="mx-h4">${esc(n)}</summary>${l}</details>` : `<div class="mx-h4">${esc(n)}</div>` + l; }).join('') + (q || SH.cat || SH.meal === 'x' ? '' : catBar());
 if (q) h += `<button class="big" style="margin-top:12px" data-mx="offsearch" ${busy ? 'disabled' : ''}>${busy ? 'Recherche en ligne…' : SH.off ? `Relancer la recherche en ligne` : `Chercher « ${esc(SH.q.trim())} » en ligne (marques)`}</button>`;
 if (q && !groups.length && !mh && !busy) h = `<p class="mut">Rien dans tes produits. Cherche en ligne ou <button class="s" data-mx="create">crée-le</button>.</p>` + h;
 return phr + h + (groups.some(g => g[0] === 'Aliments courants') ? '<p class="mx-fine">Aliments courants : valeurs moyennes indicatives.</p>' : '') + (groups.some(g => /Ciqual|Marques/.test(g[0])) ? `<p class="mx-fine">${SRC_XT}</p>` : '') + (SH.cat === 'alc' ? `<p class="mx-fine">${SRC_ALC}</p>` : SH.cat === 'ff' ? `<p class="mx-fine">${SRC_FF}</p>` : '');
}

function sheetQty() {
 const f = SH.food, u = unitOf(f);
 if (u && SH.byUnit) {
  const pcs = SH.pcs || 1, g = pcs * u.g, fav = f.id && (X.favs || []).includes(f.id), canFav = f.id && f.src !== 'menu';
  return head(esc(f.name)) + (f.brand ? `<p class="mut" style="margin:-6px 0 4px">${esc(marque(f.brand))}</p>` : '')
   + (canFav ? `<button class="s mx-ib mx-favb ${fav ? 'on' : ''}" data-mx="fav">${ico(fav ? I.starF : I.star, 15)}${fav ? 'Dans tes favoris' : 'Ajouter aux favoris'}</button>` : '')
   + `<div class="mx-prev" id="mxpv">${prev(f, g)}</div>
   ${f.sv?.length > 1 ? `<div class="seg mx-sv" role="group" aria-label="Contenant">${f.sv.map(([l, ml], i) => `<button data-mx="dsv" data-i="${i}" class="${u.g === ml && u.l === l ? 'on' : ''}" aria-pressed="${u.g === ml && u.l === l}">${esc(l[0].toUpperCase() + l.slice(1))}<small>${vol(ml)}</small></button>`).join('')}</div>` : ''}
   ${f.ff ? '' : `<div class="seg mx-um"><button data-mx="umode" data-v="1" class="on">${u.l === 'portion' ? 'En portions' : isDrink(f) ? 'Au verre' : 'À la pièce'}</button><button data-mx="umode" data-v="0">${isDrink(f) ? 'En ml' : 'En grammes'}</button></div>`}
   <div class="mx-step"><button type="button" data-mx="pc" data-d="${f.dp > 1 ? -1 : -0.5}" aria-label="Moins">−</button><input id="mxpc" inputmode="decimal" value="${nb(pcs)}" aria-label="Nombre"><button type="button" data-mx="pc" data-d="${f.dp > 1 ? 1 : 0.5}" aria-label="Plus">+</button><em id="mxpl">${esc(qtyTxt(f, pcs, u))}</em></div>
   <div class="chips">${pcsChips(f).map(v => `<button data-mx="pcs" data-v="${v}" class="${v === pcs ? 'on' : ''}">${v} ${esc(plural(v, u.l))}</button>`).join('')}</div>
   ${mealSeg(SH.meal, 'qmeal')}
   <div class="bar"><button class="p" data-mx="save">${SH.entryId ? 'Enregistrer' : 'Ajouter au journal'}</button></div>${SH.entryId ? '<button data-mx="del" class="mx-del mx-dell">Supprimer du journal</button>' : ''}
   ${f.id && X.foods[f.id] ? `<button class="s" data-mx="editfood">Modifier les valeurs du produit</button>` : ''}
   <p class="mx-fine">${f.ff ? (() => { const m = mac({ grams: u.g, per100: f.per100 }); return `Pour 1 ${esc(u.l)} : ${fmt(m.kcal)} kcal · P ${d1(m.p)} · G ${d1(m.c)} · L ${d1(m.f)} · ${esc(ffSrc(f))}`; })()
    : isDrink(f) ? `1 ${esc(u.l)} = ${vol(u.g)} · pour 100 ml : ${r0(f.per100.kcal)} kcal · alcool ${d1(f.per100.al || 0)} g · G ${d1(f.per100.c)} · P ${d1(f.per100.p)} · L ${d1(f.per100.f)}<br>${SRC_ALC}`
    : `1 ${esc(u.l)} = ${fmt(u.g)} g · pour 100 g : ${r0(f.per100.kcal)} kcal · P ${d1(f.per100.p)} · G ${d1(f.per100.c)} · L ${d1(f.per100.f)}`}</p>`;
 }
 const g = SH.grams, chips = [];
 if (f.sv) f.sv.forEach(([l, ml]) => chips.push([`1 ${l} (${vol(ml)})`, ml]));
 else if (f.serving) { const sl = f.servingLabel && !/^\s*[\d.,]+\s*(g|ml)\s*$/i.test(f.servingLabel) ? f.servingLabel : '1 portion'; chips.push([`${sl} (${r0(f.serving)} g)`, f.serving]); chips.push([`2 × (${r0(f.serving * 2)} g)`, f.serving * 2]); }
 if (!f.sv) [50, 100, 150, 200, 250].forEach(v => chips.push([v + ' ' + UM(f), v]));
 const fav = f.id && (X.favs || []).includes(f.id), canFav = f.id && f.src !== 'menu';
 return head(esc(f.name)) + (f.brand ? `<p class="mut" style="margin:-6px 0 4px">${esc(marque(f.brand))}</p>` : '')
  + (canFav ? `<button class="s mx-ib mx-favb ${fav ? 'on' : ''}" data-mx="fav">${ico(fav ? I.starF : I.star, 15)}${fav ? 'Dans tes favoris' : 'Ajouter aux favoris'}</button>` : '')
  + `<div class="mx-prev" id="mxpv">${prev(f, g)}</div>
  ${u ? `<div class="seg mx-um"><button data-mx="umode" data-v="1">${u.l === 'portion' ? 'En portions' : isDrink(f) ? 'Au verre' : 'À la pièce'}</button><button data-mx="umode" data-v="0" class="on">${isDrink(f) ? 'En ml' : 'En grammes'}</button></div>` : ''}
  <div class="mx-qin"><input id="mxg" type="number" inputmode="decimal" min="0" step="1" value="${r0(g)}" aria-label="Quantité en ${isDrink(f) ? 'millilitres' : 'grammes'}"><span>${UM(f)}</span></div>
  <div class="chips">${chips.map(([l, v]) => `<button data-mx="chip" data-g="${v}" class="${Math.abs(v - g) < .5 ? 'on' : ''}">${esc(l)}</button>`).join('')}</div>
  ${mealSeg(SH.meal, 'qmeal')}
  <div class="bar"><button class="p" data-mx="save">${SH.entryId ? 'Enregistrer' : 'Ajouter au journal'}</button></div>${SH.entryId ? '<button data-mx="del" class="mx-del mx-dell">Supprimer du journal</button>' : ''}
  ${f.id && X.foods[f.id] ? `<button class="s" data-mx="editfood">Modifier les valeurs du produit</button>` : ''}
  <p class="mx-fine">Pour 100 ${UM(f)} : ${r0(f.per100.kcal)} kcal${f.per100.al ? ' · alcool ' + d1(f.per100.al) + ' g' : ''} · P ${d1(f.per100.p)} · G ${d1(f.per100.c)} · L ${d1(f.per100.f)}${f.src === 'off' ? ' · source Open Food Facts' : f.src === 'menu' ? ' · calculé depuis les ingrédients du plat' : ''}</p>`;
}
function sheetDish() {
 const n = partsNut(SH.parts);
 return head(esc(SH.name)) + `<div class="mx-prev" id="mxpv">${prev({ per100: n.per100 }, n.grams)}</div>
 <p class="mut" style="margin:0 0 4px">Portion de ${esc(P()?.name || 'ton profil')} : féculents selon ton profil, le reste en part ${PARTS.find(x => x[0] === (P()?.part || 1))?.[1].toLowerCase() || 'normale'}.</p>
 <div>${SH.parts.map((r, i) => r.ug ? `<div class="mx-dr"><span><b>${esc(r.n)}</b><small id="mxpg${i}">${fmt(r.g)} g</small></span><span class="mx-step sm"><button type="button" data-mx="dpc" data-i="${i}" data-d="-0.5" aria-label="Moins">−</button><input inputmode="decimal" data-pc="${i}" value="${nb(r.pcs)}" aria-label="Nombre"><button type="button" data-mx="dpc" data-i="${i}" data-d="0.5" aria-label="Plus">+</button><em>${esc(plural(r.pcs, r.ul))}</em></span></div>`
  : `<label class="mx-dr"><span><b>${esc(r.n)}</b><small>${r.cat ? 'féculent · poids cuit' : '&nbsp;'}</small></span><span class="mx-qin"><input type="number" inputmode="decimal" data-pi="${i}" value="${r.g}" aria-label="Grammes"><span>g</span></span></label>`).join('')}</div>
 ${SH.added?.length ? `<div class="ban w" style="margin-top:10px">Absent de la fiche du plat dans Menu Maison : ${esc(SH.added.join(', ').toLowerCase())}. Ajouté avec une portion type, ajuste si besoin (ou mets 0).</div>` : ''}
 ${SH.unknown?.length ? `<p class="mx-fine">Pas compté (valeurs inconnues) : ${esc(SH.unknown.join(', '))}</p>` : ''}
 ${mealSeg(SH.meal, 'qmeal')}
 <div class="bar"><button class="p" data-mx="dsave">${SH.entryId ? 'Enregistrer' : 'Ajouter au journal'}</button></div>${SH.entryId ? '<button data-mx="del" class="mx-del mx-dell">Supprimer du journal</button>' : ''}`;
}
function saveDish() {
 const n = partsNut(SH.parts); if (!n.grams) return toast('Indique une quantité');
 undo = { d: day, e: JSON.parse(JSON.stringify(peek(day).entries)) };
 const d = dayOf(day), parts = SH.parts.map(r => ({ n: r.n, cat: r.cat, g: r.g, per100: r.per100, ...(r.ug ? { ug: r.ug, ul: r.ul, pcs: r.pcs } : {}) })), meal = SH.meal;
 const v = { meal, name: SH.name, grams: Math.round(n.grams), per100: n.per100, parts, src: 'menu' };
 if (SH.entryId) { const e = d.entries.find(x => x.id === SH.entryId); if (e) Object.assign(e, v); } else d.entries.push({ id: uid(), ...v });
 const edit = !!SH.entryId; save(); closeSheet(); rerender(); toast(edit ? 'Modifié' : `Ajouté · ${MN[meal]}`);
}
function prev(f, g) { const m = mac({ grams: g, per100: f.per100 }); return `<div><span class="mx-big">${fmt(m.kcal)}</span> kcal</div>${MK.map(([k, n]) => `<div><b style="color:var(--m${k})">${d1(m[k])} g</b>${n}</div>`).join('')}${m.al > 0 ? `<div class="mx-alc">${ico(I.glass, 15)}<span>${alcTxt(m.al)}<small>dont ${fmt(m.al * 7)} kcal venant de l’alcool</small></span></div>` : ''}`; }

function sheetForm() {
 const v = SH.form, i = (n, l, ty = 'text', ex = '') => `<label${ex}>${l}<input name="${n}" ${ty === 'num' ? 'inputmode="decimal"' : ''} value="${esc(v[n] ?? '')}" autocomplete="off"></label>`;
 return head(v.id ? 'Modifier le produit' : 'Nouveau produit') + (v.note ? `<div class="ban w">${esc(v.note)}</div>` : '')
  + `<form id="mxf" class="mx-form">${i('name', 'Nom *', 'text', ' class="w"')}${i('brand', 'Marque')}${i('barcode', 'Code-barres', 'num')}
  <div class="w mx-h4" style="margin:6px 0 0">Valeurs pour 100 g (dos de l’emballage)</div>
  <label class="mx-file w"><button tabindex="-1" type="button" style="width:100%;pointer-events:none">Photographier le tableau nutritionnel</button><input type="file" id="mxet" accept="image/*"></label>
  ${i('kcal', 'Énergie (kcal)', 'num')}${i('p', 'Protéines (g)', 'num')}${i('c', 'Glucides (g)', 'num')}${i('f', 'Lipides (g)', 'num')}
  ${i('serving', 'Portion (g)', 'num')}${i('servingLabel', 'Nom de la portion')}
  <p class="mx-fine w" id="mxkc"></p><button class="p big w" type="submit">Enregistrer</button></form>`;
}

/* ---------- Écrire son repas en une phrase (phrase.js) ---------- */
let phTxt = '';
const phSources = () => ({ mine: [...Object.values(X.foods), ...fpFoods()], base: BASE.filter(f => !f.hide || /^(Vin rouge|Bière)$/.test(f.name)), ciqual: XT?.c || [], marques: XT?.m || [] });
function sheetPhrase() {
 return head('Écris ton repas') + mealSeg(SH.meal, 'qmeal') + `<label class="sr" for="mxphtxt">Ce que tu as mangé</label><textarea id="mxphtxt" rows="2" placeholder="180 g de poulet, 150 g de riz et une banane" autocomplete="off">${esc(SH.txt)}</textarea><div id="mxpl" aria-live="polite"></div>`;
}
function phCalc() {
 const r = window.PH.lire(SH.txt, phSources());
 if (r.meal && r.meal !== SH.lu) { SH.lu = SH.meal = r.meal; document.querySelectorAll('#mxs .mx-mseg button').forEach(b => { b.classList.toggle('on', b.dataset.m === r.meal); b.setAttribute('aria-pressed', b.dataset.m === r.meal); }); }
 SH.rows = r.items.map(it => {
  const o = SH.ov[it.cle] || {}, food = o.food !== undefined ? o.food : it.food;
  if (!food) return { ...it, food: null, sugg: it.sugg.length ? it.sugg : it.alts, g: 0, off: !!o.off };
  const avant = !it.dit && food.id ? dernierePrise(food.id) : null;
  return { ...it, food, g: o.g ?? Math.round(avant ? avant.grams : window.PH.grammes(food, it.q, it.u)), off: !!o.off };
 }).filter(x => !x.off);
}
const phKcal = x => x.food.per100.kcal * x.g / 100;
const phOk = () => SH.rows.filter(x => x.food && x.g > 0);
const phBouton = () => { const L = phOk(), t = L.reduce((a, x) => a + phKcal(x), 0), p = L.reduce((a, x) => a + x.food.per100.p * x.g / 100, 0); return L.length ? `Ajouter · ${MN[SH.meal]} · ${fmt(t)} kcal · P ${r0(p)} g` : 'Rien à ajouter'; };
const phNom = f => esc(f.name) + (f.brand ? ' · ' + esc(marque(f.brand)) : '');
const phChips = (i, L) => L.map(f => `<button class="s mx-chip" data-mx="phpick" data-i="${i}" data-f="${esc(f.id)}">${phNom(f)}</button>`).join('');
const phX = (i, nom) => `<button class="mx-x" data-mx="phdel" data-i="${i}" aria-label="Retirer ${esc(nom)}">${ico('<path d="M6 6l12 12M18 6L6 18"/>', 18)}</button>`;
/* aliment pas reconnu : on demande, rien n'est choisi à sa place */
const phDoute = (x, i) => `<div class="mx-phr mx-phd"><p><b>« ${esc(x.txt)} »</b> : c’est lequel ?</p>${phX(i, x.txt)}<div class="mx-phc" data-phc="${i}">${phChips(i, x.sugg)}</div><input type="search" data-phf="${i}" placeholder="Ou cherche un aliment" aria-label="Chercher un aliment pour ${esc(x.txt)}" autocomplete="off"></div>`;
function majPhrase() {
 const el = $('#mxpl'); if (!el || !window.PH) return;
 phCalc();
 if (!SH.txt.trim()) { el.innerHTML = '<p class="mx-fine">Écris ou dicte (micro du clavier) tout ton repas. Tu vérifies, puis tu ajoutes.</p>'; return; }
 const nd = SH.rows.filter(x => !x.food).length;
 el.innerHTML = SH.rows.map((x, i) => !x.food ? phDoute(x, i) : `<div class="mx-phr"><select data-phs="${i}" aria-label="Aliment">${(x.alts.some(f => f.id === x.food.id) ? x.alts : [x.food, ...x.alts]).map(f => `<option value="${esc(f.id)}" ${f.id === x.food.id ? 'selected' : ''}>${phNom(f)}</option>`).join('')}<option value="?">Autre aliment…</option></select>${phX(i, x.food.name)}<span class="mx-phg"><input type="number" inputmode="decimal" data-phg="${i}" value="${x.g}" aria-label="Quantité de ${esc(x.food.name)}"> ${UM(x.food)}${x.dit ? '' : ' <em>portion habituelle</em>'}</span><b data-phk="${i}">${fmt(phKcal(x))} kcal</b></div>`).join('')
  + (nd ? `<p class="mx-fine">${nd > 1 ? nd + ' aliments à préciser : ils ne seront pas ajoutés' : '1 aliment à préciser : il ne sera pas ajouté'} tant que tu n’as pas choisi.</p>` : '')
  + (SH.rows.length ? `<button class="p big" id="mxphok" data-mx="phok" ${phOk().length ? '' : 'disabled'}>${phBouton()}</button>` : '');
}
function phChoisir(i, id) {
 const x = SH.rows[i], f = [...(x.sugg || []), ...(x.alts || []), ...(x.trouves || [])].find(a => String(a.id) === id); if (!f) return;
 const o = (SH.ov[x.cle] ||= {}); o.food = f; delete o.g; majPhrase();
}
function ouvrirPhrase(txt, meal) {
 openSheet({ mode: 'phrase', meal: meal || mealNow(), txt: txt ?? phTxt, ov: {}, rows: [] });
 const t = $('#mxphtxt'); t?.focus(); t?.setSelectionRange?.(t.value.length, t.value.length); // tout de suite : le clavier de l'iPhone s'ouvre
 xtLoad().then(() => { if (SH?.mode === 'phrase') majPhrase(); });
}
function ajouterPhrase() {
 const L = phOk(); if (!L.length) return toast('Rien à ajouter');
 undo = { d: day, e: JSON.parse(JSON.stringify(peek(day).entries)) };
 const d = dayOf(day), meal = SH.meal;
 L.forEach(({ food: f, g }) => {
  if (f.id && !f.base && !f.fp && !X.foods[f.id]) X.foods[f.id] = strip(f);
  const m = f.drink && f.per100.al > 0 ? 'x' : meal;
  d.entries.push({ id: uid(), meal: m, foodId: f.id || null, name: f.name, brand: f.brand || '', grams: g, per100: { ...f.per100 } }); remember(f.id);
 });
 phTxt = ''; const f = jFold(); if (f[meal]) { delete f[meal]; try { localStorage.setItem('tf_jfold', JSON.stringify(f)); } catch (e) {} }
 save(); closeSheet(); rerender(); undoToast(`${L.length} aliment${L.length > 1 ? 's ajoutés' : ' ajouté'} · ${MN[meal]}`); window.FB?.go?.('set');
}
document.addEventListener('input', e => {
 if (SH?.mode !== 'phrase') return;
 const t = e.target;
 if (t.id === 'mxphtxt') { SH.txt = phTxt = t.value; majPhrase(); }
 else if (t.dataset?.phf != null) { // recherche dans la ligne à préciser : seules les propositions changent
  const i = +t.dataset.phf, x = SH.rows[i]; x.trouves = t.value.trim() ? window.PH.chercher(t.value, phSources()) : x.sugg;
  const c = document.querySelector(`#mxpl [data-phc="${i}"]`); if (c) c.innerHTML = phChips(i, x.trouves) || '<span class="mx-fine">Rien trouvé</span>';
 }
 else if (t.dataset?.phg != null) { // on ne redessine pas : le champ garde le curseur
  const x = SH.rows[+t.dataset.phg]; x.g = num(t.value); (SH.ov[x.cle] ||= {}).g = x.g;
  const k = document.querySelector(`#mxpl [data-phk="${t.dataset.phg}"]`); if (k) k.textContent = fmt(phKcal(x)) + ' kcal';
  const b = $('#mxphok'); if (b) b.textContent = phBouton();
 }
});
document.addEventListener('change', e => {
 const t = e.target; if (SH?.mode !== 'phrase' || t.dataset?.phs == null) return;
 const i = +t.dataset.phs, x = SH.rows[i];
 if (t.value === '?') { (SH.ov[x.cle] ||= {}).food = null; majPhrase(); document.querySelector(`#mxpl [data-phf="${i}"]`)?.focus(); }
 else phChoisir(i, t.value);
});

/* ---------- Actions ---------- */
function pick(f, meal, grams) { const u = unitOf(f); openSheet({ mode: 'qty', food: f, grams: grams || f.serving || 100, byUnit: !!u && !grams, pcs: f.dp || 1, meal: meal || (f.drink && f.per100.al > 0 ? 'x' : '') || SH?.meal || mealNow() }); }
function remember(id) { if (!id) return; X.recent = [id, ...X.recent.filter(x => x !== id)].slice(0, 30); }
let undo = null, delArm = null;
function saveEntry() {
 const f = SH.food, u = unitOf(f), byU = !!(u && SH.byUnit), pcs = byU ? num($('#mxpc')?.value ?? SH.pcs) : 0, g = byU ? pcs * u.g : num($('#mxg')?.value ?? SH.grams); if (!g) return toast('Indique une quantité');
 const uq = byU ? { pcs, ul: u.l } : { pcs: undefined, ul: undefined };
 undo = { d: day, e: JSON.parse(JSON.stringify(peek(day).entries)) };
 const d = dayOf(day);
 if (SH.entryId) { const e = d.entries.find(x => x.id === SH.entryId); if (e) { e.grams = g; e.meal = SH.meal; Object.assign(e, uq); if (!byU) { delete e.pcs; delete e.ul; } } }
 else {
  if (f.id && !f.base && !f.fp && !X.foods[f.id] && f.src !== 'menu') X.foods[f.id] = strip(f);
  d.entries.push({ id: uid(), meal: SH.meal, foodId: f.src === 'menu' ? null : f.id || null, name: f.name, brand: f.brand || '', grams: g, per100: { ...f.per100 }, ...(byU ? { pcs, ul: u.l } : {}), ...(f.src === 'menu' ? { src: 'menu' } : {}) });
  if (f.src !== 'menu') remember(f.id);
 }
 const edit = !!SH.entryId, meal = SH.meal, ret = SH.ret; save();
 if (ret?.added && !edit) { const e = d.entries.at(-1); SH = ret; noteAjout(e); openSheet(ret); rerender(); return; }
 closeSheet(); rerender(); toast(edit ? 'Modifié' : `Ajouté · ${MN[meal]}`);
}
const strip = f => { const { missing, ...r } = f; return r; };
function readQuick() { const f = $('#mxqf'); if (f) SH.q = Object.fromEntries(new FormData(f)); }
/* ---------- Repas dehors : type de plat, taille, ajouts. Valeurs moyennes (Ciqual), notées « estimé ». ---------- */
const DH_T = () => window.DEHORS || [], DH_P = () => window.DEHORS_PLUS || [];
const DH_S = [['p', 'Petit', 0.7], ['n', 'Normal', 1], ['g', 'Gros', 1.35]];
function dhVal(t, s, x) {
 const d = DH_T().find(r => r[0] === t); if (!d) return null; const k = DH_S.find(r => r[0] === s)?.[2] || 1, v = { kcal: d[4] * k, p: d[5] * k, c: d[6] * k, f: d[7] * k };
 (x || []).forEach(a => { const e = DH_P().find(r => r[0] === a); if (e) { v.kcal += e[2]; v.p += e[3]; v.c += e[4]; v.f += e[5]; } });
 for (const z in v) v[z] = Math.round(v[z] * 10) / 10; v.kcal = Math.round(v.kcal); return v;
}
function dhName(t, s, x) {
 const d = DH_T().find(r => r[0] === t); if (!d) return 'Repas dehors';
 const plus = (x || []).map(a => DH_P().find(r => r[0] === a)?.[1].toLowerCase()).filter(Boolean);
 return `${d[1]}, ${DH_S.find(r => r[0] === s)?.[1].toLowerCase() || 'normal'}${plus.length ? ' + ' + plus.join(' + ') : ''} (estimé)`;
}
/* Les 3 derniers repas dehors (15 derniers jours), en une touche */
function dhRecent() {
 const out = [], seen = new Set();
 for (let i = 0; i < 15 && out.length < 3; i++) { const d = peek(addDays(today(), -i)); [...d.entries].reverse().forEach(e => { if (out.length < 3 && String(e.src || '').startsWith('dh:') && !seen.has(e.src)) { seen.add(e.src); out.push(e); } }); }
 if (!out.length) return '';
 return `<div class="mx-h4">Repas dehors récents</div><div class="mx-jchips">${out.map(e => { const [, t, s, x] = e.src.split(':'), v = dhVal(t, s, x ? x.split(',') : []); return v ? `<button class="s mx-chip" data-mx="dhagain" data-v="${esc(e.src)}">${ico(I.plus, 14)}${esc(dhName(t, s, x ? x.split(',') : []).replace(' (estimé)', ''))}<small>${fmt(v.kcal)} kcal</small></button>` : ''; }).join('')}</div>`;
}
function sheetDehors() {
 const t = SH.t, d = DH_T().find(r => r[0] === t);
 if (!d) return head('C’était quoi ?') + `<p class="mut" style="margin-top:-4px">Resto, cantine, repas chez des amis : choisis ce qui ressemble le plus.</p><div class="mx-dg">${DH_T().map(r => `<button class="mx-dt" data-mx="dht" data-v="${r[0]}">${ico(I['t_' + r[2]] || I.dehors, 26)}<span>${esc(r[1])}</span></button>`).join('')}</div>
  <p class="mx-fine">Valeurs moyennes d’une assiette, calculées avec la table Ciqual de l’Anses. C’est une estimation : la moyenne de ta semaine compte plus qu’un repas.</p>`;
 const s = SH.s || 'n', x = SH.x || [], v = dhVal(t, s, x);
 return head(esc(d[1])) + `<button class="s mx-ib" data-mx="dhback" style="margin:-4px 0 8px">← Autre plat</button>
  <div class="mx-h4">Quelle quantité ?</div><div class="mx-sz" role="group" aria-label="Quantité">${DH_S.map(([k, l]) => `<button data-mx="dhs" data-v="${k}" class="${k === s ? 'on' : ''}" aria-pressed="${k === s}"><b>${fmt(dhVal(t, k, []).kcal)}</b><small>${l}</small></button>`).join('')}</div>
  <p class="mx-fine" style="margin-top:6px">kcal · normal = ${esc(d[3])}</p>
  <div class="mx-h4">En plus</div>${DH_P().map(([k, l, kc]) => `<label class="mx-dx"><input type="checkbox" data-dx="${k}" ${x.includes(k) ? 'checked' : ''}><span>${esc(l)}</span><b>+${fmt(kc)}</b></label>`).join('')}
  <p class="mx-fine">Vin, bière, cocktail : dans Extra.</p>
  <div class="mx-dtot"><span><b>${fmt(v.kcal)} kcal</b> · P ${d1(v.p)} · G ${d1(v.c)} · L ${d1(v.f)}</span><span class="mx-est">estimé</span></div>
  ${mealSeg(SH.meal, 'qmeal')}
  <div class="bar"><button class="p" data-mx="dhsave">Noter au ${esc(MN[SH.meal].toLowerCase())}</button></div>`;
}
function dhSave(t, s, x, meal) {
 const v = dhVal(t, s, x); if (!v) return; undo = { d: day, e: JSON.parse(JSON.stringify(peek(day).entries)) };
 dayOf(day).entries.push({ id: uid(), meal, name: dhName(t, s, x), grams: 100, per100: v, quick: true, src: `dh:${t}:${s}:${x.join(',')}` });
 save(); closeSheet(); rerender(); undoToast(`${dhName(t, s, x).replace(' (estimé)', '')} · ${MN[meal]}`);
}

function saveQuick() {
 readQuick(); const q = SH.q || {}, p = num(q.p), c = num(q.c), f = num(q.f); let kcal = num(q.kcal); if (!kcal) kcal = Math.round(p * 4 + c * 4 + f * 9);
 if (!kcal) return toast('Indique au moins les calories');
 undo = { d: day, e: JSON.parse(JSON.stringify(peek(day).entries)) };
 const d = dayOf(day), v = { meal: SH.meal, name: String(q.name || '').trim() || 'Ajout rapide', grams: 100, per100: { kcal, p, c, f }, quick: true };
 if (SH.entryId) { const e = d.entries.find(x => x.id === SH.entryId); if (e) Object.assign(e, v); } else d.entries.push({ id: uid(), ...v });
 const edit = !!SH.entryId, meal = SH.meal; save(); closeSheet(); rerender(); toast(edit ? 'Modifié' : `Ajouté · ${MN[meal]}`);
}
function openEntry(id) {
 const e = peek(day).entries.find(x => x.id === id); if (!e) return;
 if (e.quick && String(e.src || '').startsWith('mp:')) { /* ancien plat préparé noté en bloc : on le passe en portion (mêmes kcal) pour pouvoir changer la quantité */
  const g = (window.RP?.prevus?.(me) || []).find(x => x.meal === e.src.slice(3, 4))?.g || 400, k = 100 / g, q = e.per100;
  Object.assign(e, { grams: g, per100: { kcal: q.kcal * k, p: q.p * k, c: q.c * k, f: q.f * k }, pcs: 1, ul: 'portion' }); delete e.quick; save(); }
 if (e.quick) return openSheet({ mode: 'quick', meal: e.meal, entryId: id, q: { name: e.name, kcal: r0(e.per100.kcal), p: e.per100.p, c: e.per100.c, f: e.per100.f } });
 if (e.parts?.length) return openSheet({ mode: 'dish', name: e.name, parts: JSON.parse(JSON.stringify(e.parts)), unknown: [], meal: e.meal, entryId: id });
 const f = (e.foodId && getFood(e.foodId)) || { name: e.name, brand: e.brand, per100: e.per100, src: e.src };
 const food = { ...f, per100: e.per100, ...(e.pcs ? { unit: { g: e.grams / e.pcs, l: e.ul } } : {}) };
 openSheet({ mode: 'qty', food, grams: e.grams, byUnit: !!e.pcs || (!!unitOf(food) && false), pcs: e.pcs || 1, meal: e.meal, entryId: id });
}
async function lookup(code) {
 code = String(code || '').replace(/\D/g, ''); if (code.length < 6) return toast('Code-barres incomplet');
 const known = byBarcode(code) || (await xtLoad().catch(() => {}), xtCode(codeVars(code))); if (known) return pick(known);
 const st = $('#mxst'); if (st) st.textContent = 'Recherche du produit ' + code + '…';
 try {
  const f = await offProduct(code);
  if (f && f.name && !f.missing) { X.foods[f.id] = strip(f); save(); shareBC(f); return pick(f); }
  bindSearch({ code, name: f?.name || '', brand: f?.brand || '', why: f ? 'est connu d’Open Food Facts mais sans ses valeurs nutritionnelles' : inStore(code) ? 'est une étiquette du magasin (produit pesé ou à la coupe), absente des bases de produits' : 'n’est pas encore dans Open Food Facts' });
 } catch (e) {
  bindSearch({ code, name: '', brand: '', why: navigator.onLine ? 'n’a pas pu être vérifié : Open Food Facts ne répond pas en ce moment' : 'n’a pas pu être vérifié : pas de connexion' });
 }
}
/* Produit introuvable : on cherche par son nom (drive du foyer, aliments courants, Open Food Facts) et on relie le code-barres au produit choisi. */
function bindSearch(b) {
 const q = [b.name, b.name && b.brand && !norm(b.name).includes(norm(b.brand)) ? b.brand : ''].filter(Boolean).join(' ');
 openSheet({ mode: 'add', meal: SH?.meal || (day === today() ? mealNow() : 'l'), q, bind: b });
 if (q) setTimeout(() => document.querySelector('[data-mx="offsearch"]')?.click(), 50); else setTimeout(() => $('#mxq')?.focus(), 80);
}
function bindFood(f, b) {
 const food = { id: 'off-' + b.code, name: b.name || f.name, brand: b.brand || f.brand || '', barcode: b.code, per100: { ...f.per100 }, serving: f.serving || 0, servingLabel: f.servingLabel || '', src: 'moi' };
 X.foods[food.id] = food; save(); shareBC(food); toast('Code-barres retenu pour les prochains scans'); return food;
}
function submitForm(form) {
 const fd = Object.fromEntries(new FormData(form)); const name = String(fd.name || '').trim(); if (!name) return toast('Donne un nom au produit');
 const p = num(fd.p), c = num(fd.c), f = num(fd.f); let kcal = num(fd.kcal); if (!kcal) kcal = Math.round(p * 4 + c * 4 + f * 9);
 const bc = String(fd.barcode || '').replace(/\D/g, '');
 const id = SH.form.id || (bc && byBarcode(bc)?.id) || (bc ? 'off-' + bc : 'u-' + uid());
 const food = { id, name, brand: String(fd.brand || '').trim(), barcode: bc, per100: { kcal, p, c, f }, serving: num(fd.serving), servingLabel: String(fd.servingLabel || '').trim(), src: 'moi' };
 X.foods[id] = food;
 // met à jour les lignes déjà notées avec ce produit
 if (SH.form.id) Object.values(X.days).forEach(d => d.entries.forEach(e => { if (e.foodId === id) { e.name = food.name; e.per100 = { ...food.per100 }; } }));
 save(); shareBC(food); rerender();
 const back = SH.ret; if (back) { const it = back.items.find(x => x.code === bc); if (it) Object.assign(it, { st: 'ok', food, on: true, g: food.serving || 100 }); return openSheet(back); }
 pick(food, SH.meal);
}
function addMenu(s) {
 const m = MM(); const ml = m.meal(day); const dn = dishParts(ml[s], P()); const meal = s === 'midi' ? 'l' : 'd';
 if (!dn || dn.missing) { openSheet({ mode: 'add', meal, q: ml[s] }); return; }
 openSheet({ mode: 'dish', name: dn.name, parts: dn.parts, unknown: dn.unknown, added: dn.added, meal });
}

/* Photo du tableau nutritionnel : on lit le texte (Tesseract) et on remplit énergie, protéines, glucides, lipides pour 100 g.
   Sur l'étiquette, la 1re colonne de chiffres est celle « pour 100 g » : on prend le 1er nombre de chaque ligne. */
function etiq(txt) {
 const L = String(txt || '').split(/\n+/).map(l => l.replace(/[Oo](?=[.,]?\d)|(?<=\d[.,]?)[Oo]/g, '0').trim()).filter(Boolean);
 const nb = s => { const m = String(s).match(/(\d+(?:[.,]\d+)?)/); return m ? parseFloat(m[1].replace(',', '.')) : null; };
 const after = (l, re) => { const m = l.match(re); return m ? nb(l.slice(m.index + m[0].length)) : null; };
 const out = {};
 for (const l of L) {
  const n = norm(l);
  if (out.kcal == null && /kcal/.test(n)) {
   const m = n.match(/(\d+(?:[.,]\d+)?)\s*kcal/); if (m) out.kcal = parseFloat(m[1].replace(',', '.'));
   else { const h = n.match(/(\d+(?:[.,]\d+)?)\s*[/|]\s*(\d+(?:[.,]\d+)?)/); if (h) out.kcal = parseFloat(h[2].replace(',', '.')); else out.kcal = after(n, /kcal\W*/); }
  }
  if (out.kj == null && /\bkj\b/.test(n)) { const m = n.match(/(\d+(?:[.,]\d+)?)\s*kj/); if (m) out.kj = parseFloat(m[1].replace(',', '.')); }
  if (/\bdont\b|satur|sucre|fibre|sel\b/.test(n)) continue;
  if (out.f == null && /mati[e]?res?\s*gras|lipides/.test(n)) out.f = after(n, /mati[e]?res?\s*grasses?|lipides/);
  else if (out.c == null && /gl[uil1]+c[il1]des/.test(n)) out.c = after(n, /gl[uil1]+c[il1]des/);
  else if (out.p == null && /prot[eio]/.test(n)) out.p = after(n, /prot\S*/);
 }
 if (out.kcal == null && out.kj != null) out.kcal = Math.round(out.kj / 4.184);
 delete out.kj; for (const k in out) if (out[k] == null || out[k] > 900) delete out[k];
 return out;
}
async function photoEtiq(file) {
 const st = $('#mxkc'), say = t => { if (st) st.textContent = t; };
 if (!window.RI?.ocr) return say('Lecteur de photo indisponible : recopie les valeurs.');
 const form = $('#mxf'); if (form) SH.form = { ...SH.form, ...Object.fromEntries(new FormData(form)) };
 try {
  const v = etiq(await RI.ocr([file], say)), n = Object.keys(v).length;
  if (!n) return say('Je n’ai pas réussi à lire le tableau : rapproche-toi, bien à plat, ou recopie les valeurs.');
  if (!SH || SH.mode !== 'form') return;
  for (const k in v) SH.form[k] = String(v[k]).replace('.', ',');
  drawSheet(); $('#mxkc').textContent = n < 4 ? 'Lu en partie : complète les cases vides et vérifie.' : 'Valeurs lues sur la photo : vérifie-les avant d’enregistrer.';
 } catch (e) { say('Lecture de la photo impossible : recopie les valeurs.'); }
}

/* ---------- Scanner ---------- */
const FORMATS = ['ean_13', 'ean_8', 'upc_a', 'upc_e'];
function loadZX() { if (window.ZXing) return Promise.resolve(); return new Promise((ok, ko) => { const s = document.createElement('script'); s.src = 'vendor/zxing-0.21.3.min.js'; s.onload = ok; s.onerror = () => ko(new Error('lecteur indisponible')); document.head.appendChild(s); }); }
async function startScan() {
 const v = $('#mxv'), st = $('#mxst'); if (!v) return;
 if (!navigator.mediaDevices?.getUserMedia) { st.textContent = 'Caméra indisponible ici : tape les chiffres ou utilise une photo.'; return; }
 const done = code => { if (!SH || SH.mode !== 'scan') return; window.FB ? FB.go('scan') : navigator.vibrate?.(60); stopScan(); lookup(code); };
 if (window.NATIVE) { st.textContent = 'Ouverture du scanner…'; const code = await NATIVE.scan(); if (code) return done(code); st.textContent = 'Scan annulé : tape les chiffres ou réessaie.'; return; }
 // après le 1er code, on continue ~1 s pour attraper les autres produits visibles dans le cadre
 const seen = new Set(); let wait = 0;
 const hit = codes => { if (!SH || SH.mode !== 'scan') return; const n = seen.size; codes.forEach(c => c && seen.add(c)); if (seen.size === n) return;
  if (!wait) { window.FB ? FB.go('scan') : navigator.vibrate?.(60); wait = setTimeout(() => { if (!SH || SH.mode !== 'scan') return; stopScan(); found([...seen]); }, 1000); }
  if (st) st.textContent = seen.size > 1 ? `${seen.size} codes-barres lus…` : 'Code-barres lu…'; };
 try {
  if ('BarcodeDetector' in window && (await BarcodeDetector.getSupportedFormats?.() || []).includes('ean_13')) {
   stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 } }, audio: false });
   if (!SH || SH.mode !== 'scan') return stopScan();
   v.srcObject = stream; await v.play();
   const det = new BarcodeDetector({ formats: FORMATS });
   const loop = async () => { if (!stream) return; try { hit((await det.detect(v)).map(r => r.rawValue)); } catch (e) {} scanTimer = setTimeout(loop, 180); };
   loop();
  } else {
   st.textContent = 'Préparation du lecteur…'; await loadZX(); if (!SH || SH.mode !== 'scan') return;
   const hints = new Map(); hints.set(ZXing.DecodeHintType.POSSIBLE_FORMATS, zxFormats());
   zx = new ZXing.BrowserMultiFormatReader(hints, 250);
   await zx.decodeFromConstraints({ video: { facingMode: { ideal: 'environment' } } }, v, r => { if (r) hit([r.getText()]); });
   st.textContent = 'Vise le code-barres…';
  }
 } catch (e) { if (st) st.textContent = e?.name === 'NotAllowedError' ? 'Accès à la caméra refusé : autorise-le dans les réglages, ou tape les chiffres.' : 'Caméra indisponible : tape les chiffres ou utilise une photo.'; }
}
function stopScan() { clearTimeout(scanTimer); if (stream) { stream.getTracks().forEach(t => t.stop()); stream = null; } if (zx) { try { zx.reset(); } catch (e) {} zx = null; } }
const zxFormats = () => [ZXing.BarcodeFormat.EAN_13, ZXing.BarcodeFormat.EAN_8, ZXing.BarcodeFormat.UPC_A, ZXing.BarcodeFormat.UPC_E];
// un seul code : fiche quantité comme avant ; plusieurs : liste pour tout ajouter d'un coup
function found(codes) {
 codes = [...new Set(codes.map(c => String(c || '').replace(/\D/g, '')).filter(c => c.length >= 6))];
 if (codes.length === 1) return lookup(codes[0]);
 if (codes.length > 1) multi(codes);
}

/* Lecture de tous les codes-barres d'une photo.
   ZXing ne rend qu'un code par passe : on masque chaque code trouvé et on relit, à l'endroit puis tourné d'un quart de tour,
   sur la photo entière puis sur 4 morceaux qui se chevauchent (petits codes lointains). */
function zxAll(lum, w, h) {
 const rd = new ZXing.MultiFormatReader(), out = [];
 rd.setHints(new Map([[ZXing.DecodeHintType.POSSIBLE_FORMATS, zxFormats()], [ZXing.DecodeHintType.TRY_HARDER, true]]));
 for (let k = 0; k < 12; k++) {
  let r; try { r = rd.decodeWithState(new ZXing.BinaryBitmap(new ZXing.HybridBinarizer(new ZXing.RGBLuminanceSource(lum, w, h)))); } catch (e) { break; }
  out.push(r.getText());
  const p = r.getResultPoints() || []; if (!p.length) break;
  const xs = p.map(q => q.getX()), ys = p.map(q => q.getY()), bw = Math.max(...xs) - Math.min(...xs) || 40, pad = bw * .2 + 6;
  const x0 = Math.max(0, Math.floor(Math.min(...xs) - pad)), x1 = Math.min(w, Math.ceil(Math.max(...xs) + pad)), y0 = Math.max(0, Math.floor(Math.min(...ys) - bw * .8)), y1 = Math.min(h, Math.ceil(Math.max(...ys) + bw * .8));
  for (let y = y0; y < y1; y++) lum.fill(255, y * w + x0, y * w + x1);
 }
 return out;
}
function rot90(lum, w, h) { const o = new Uint8ClampedArray(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) o[x * h + (h - 1 - y)] = lum[y * w + x]; return o; }
function crop(bmp, sx, sy, sw, sh, max) {
 const sc = Math.min(1, max / Math.max(sw, sh)), c = document.createElement('canvas'); c.width = Math.round(sw * sc); c.height = Math.round(sh * sc);
 c.getContext('2d', { willReadFrequently: true }).drawImage(bmp, sx, sy, sw, sh, 0, 0, c.width, c.height); return c;
}
function views(bmp) {
 const W = bmp.width, H = bmp.height, out = [crop(bmp, 0, 0, W, H, 1600)];
 if (Math.max(W, H) > 1600) { const tw = Math.round(W * .6), th = Math.round(H * .6); [[0, 0], [W - tw, 0], [0, H - th], [W - tw, H - th]].forEach(([x, y]) => out.push(crop(bmp, x, y, tw, th, 1400))); }
 return out;
}
async function codesIn(file) {
 const bmp = await createImageBitmap(file), vs = views(bmp), set = new Set();
 if ('BarcodeDetector' in window) { try { const det = new BarcodeDetector({ formats: FORMATS }); for (const c of vs) (await det.detect(c)).forEach(r => set.add(r.rawValue)); } catch (e) {} }
 if (set.size < 2) { // pas de lecteur natif (iPhone) ou peu de résultats : ZXing en complément
  await loadZX();
  for (const c of vs) {
   const w = c.width, h = c.height, d = c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, h).data, lum = new Uint8ClampedArray(w * h);
   for (let i = 0, j = 0; i < lum.length; i++, j += 4) lum[i] = (d[j] * 77 + d[j + 1] * 150 + d[j + 2] * 29) >> 8;
   const r = rot90(lum, w, h); zxAll(lum, w, h).forEach(x => set.add(x)); zxAll(r, h, w).forEach(x => set.add(x));
   await new Promise(ok => setTimeout(ok)); // laisse l'écran respirer entre deux morceaux
  }
 }
 bmp.close?.(); return [...set];
}
async function fromPhoto(files) {
 const st = $('#mxst'); stopScan(); if (st) st.textContent = files.length > 1 ? 'Lecture des photos…' : 'Lecture de la photo…';
 try {
  const all = []; for (const f of files) all.push(...await codesIn(f));
  if (!all.length) throw 0;
  found(all);
 } catch (e) { if (st) st.textContent = 'Code-barres illisible sur cette photo : rapproche-toi ou tape les chiffres.'; }
}

/* ---------- Plusieurs produits d'un coup ---------- */
function multi(codes) {
 const S = { mode: 'multi', meal: SH?.meal || (day === today() ? mealNow() : 'l'), items: codes.map(code => ({ code, st: 'load', on: true, g: 100 })) };
 openSheet(S);
 S.items.forEach(async (it, i) => {
  const known = byBarcode(it.code);
  if (known) Object.assign(it, { st: 'ok', food: known, g: known.serving || 100 });
  else try {
   const f = await offProduct(it.code);
   if (f && f.name && !f.missing) { X.foods[f.id] = strip(f); save(); Object.assign(it, { st: 'ok', food: f, g: f.serving || 100 }); }
   else Object.assign(it, { st: 'new', on: false, name: f?.name || '', brand: f?.brand || '', note: f ? 'Ce produit n’a pas ses valeurs nutritionnelles dans Open Food Facts : recopie-les depuis l’emballage.' : inStore(it.code) ? 'Étiquette du magasin (produit pesé ou à la coupe) : recopie les valeurs ou cherche le produit par son nom.' : 'Produit pas encore dans Open Food Facts : recopie les valeurs de l’étiquette, il sera reconnu au prochain scan.' });
  } catch (e) { Object.assign(it, { st: 'new', on: false, note: 'Pas de connexion à Open Food Facts : saisis les valeurs de l’étiquette.' }); }
  if (SH === S) { const r = $('#mxmr' + i); if (r) r.outerHTML = multiRow(it, i); const b = $('#mxmb'); if (b) b.outerHTML = multiBtn(); }
 });
}
function multiRow(it, i) {
 if (it.st === 'load') return `<div class="mx-dr" id="mxmr${i}"><span><b>Recherche…</b><small>${esc(it.code)}</small></span></div>`;
 if (it.st !== 'ok') return `<div class="mx-dr" id="mxmr${i}"><span><b>${esc(it.name || 'Produit inconnu')}</b><small>${esc(it.code)} · valeurs à saisir</small></span><span class="mx-qin"><button class="s" data-mx="mfind" data-i="${i}">Chercher</button><button class="s" data-mx="mform" data-i="${i}">Étiquette</button></span></div>`;
 const f = it.food;
 return `<div class="mx-dr mx-mr" id="mxmr${i}"><label><input type="checkbox" data-mo="${i}" ${it.on ? 'checked' : ''}><span><b>${esc(f.name)}</b><small id="mxmk${i}">${esc(f.brand ? f.brand + ' · ' : '')}${fmt(mac({ grams: it.g, per100: f.per100 }).kcal)} kcal</small></span></label><span class="mx-qin"><input type="number" inputmode="decimal" min="0" data-mg="${i}" value="${r0(it.g)}" aria-label="Grammes"><span>g</span></span></div>`;
}
const multiBtn = () => { const n = SH.items.filter(x => x.st === 'ok' && x.on).length; return `<button class="p" id="mxmb" data-mx="msave" ${n ? '' : 'disabled'}>${n > 1 ? `Ajouter les ${n} produits` : n ? 'Ajouter le produit' : 'Ajouter'}</button>`; };
function sheetMulti() {
 return head(`${SH.items.length} produits trouvés`) + `<p class="mut" style="margin-top:-4px">Vérifie les quantités puis ajoute tout d’un coup. Décoche ce que tu ne veux pas noter.</p>`
  + `<div>${SH.items.map(multiRow).join('')}</div>${mealSeg(SH.meal, 'qmeal')}<div class="bar">${multiBtn()}</div>`;
}
/* ---------- Repas en photo (IA) ----------
   Fonction serveur « repas-photo » (Claude, l'IA d'Anthropic) : éteinte tant que la clé IA n'est pas mise sur le serveur,
   et réservée aux comptes autorisés (testeurs, puis abonnés Toque & Forme+), avec un nombre de photos par jour.
   Le bouton n'apparaît que quand le serveur dit oui. Les valeurs sont une estimation que la personne vérifie avant de noter. */
let IA = (() => { try { return JSON.parse(localStorage.getItem('tf_ia') || 'null'); } catch (e) { return null; } })(), iaT = 0;
const iaOk = () => !!(IA?.actif && IA?.autorise);
const IAERR = { 'hors-ligne': 'Pas de connexion : la photo a besoin d’internet. Tu peux chercher l’aliment ou faire un ajout rapide.', quota: 'Tu as utilisé toutes tes photos du jour. Elles reviennent demain.', reserve: 'Le repas en photo fait partie de Toque & Forme+.', pas_active: 'Le repas en photo n’est pas encore activé.', illisible: 'Je n’arrive pas à lire cette photo. Essaie avec plus de lumière, l’assiette entière dans le cadre.', occupe: 'Le service est très demandé. Réessaie dans une minute.', image: 'Cette image n’a pas pu être lue. Essaie une autre photo.', cle: 'La clé IA est refusée par Anthropic : il faut en recréer une (console Anthropic) et la recoller dans Supabase.' };
async function iaCall(body, ms) {
 const f = MM()?.fn; if (!f?.url || navigator.onLine === false) throw new Error('hors-ligne');
 const ac = new AbortController(), t = setTimeout(() => ac.abort(), ms);
 try {
  const r = await fetch(`${f.url}/functions/v1/repas-photo`, { signal: ac.signal, method: 'POST', headers: { 'Content-Type': 'application/json', apikey: f.key, Authorization: 'Bearer ' + (await f.token?.().catch(() => f.key) || f.key) }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({})); if (!r.ok || j.erreur) throw new Error(j.erreur || 'http ' + r.status); return j;
 } finally { clearTimeout(t); }
}
/* Demande au serveur (gratuit, sans photo) si le repas en photo est activé pour ce compte ; une fois activé, au plus toutes les 10 min */
function iaEtat() {
 if (Date.now() - iaT < (iaOk() ? 6e5 : 15e3)) return; iaT = Date.now(); // pas encore activé : on redemande vite (clé tout juste ajoutée)
 const w0 = IA?.why; iaCall({ etat: true }, 8000).then(j => { const was = iaOk(); IA = { actif: !!j.actif, autorise: !!j.autorise, reste: j.reste, why: !j.actif ? 'cle' : !j.autorise ? 'compte' : '' }; try { localStorage.setItem('tf_ia', JSON.stringify(IA)); } catch (e) {} if ((was !== iaOk() || w0 !== IA.why) && SH?.mode === 'add') drawSheet(); }).catch(e => { if (!MM()?.fn?.url) return; if (e.message === 'hors-ligne') iaT = 0; const was = IA?.why; IA = { ...(IA || {}), actif: false, why: e.message }; if (was !== e.message && SH?.mode === 'add') drawSheet(); });
}
async function iaImage(file) {
 const bmp = await createImageBitmap(file), sc = Math.min(1, 2400 / Math.max(bmp.width, bmp.height)), c = document.createElement('canvas');
 c.width = Math.round(bmp.width * sc); c.height = Math.round(bmp.height * sc); c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
 return c;
}
/* Recadrage : la photo entière (canvas), le cadre en fractions {x, y, w, h} ; image envoyée ≤ 1568 px */
function iaCrop(S) {
 const f = S.full, k = S.crop || { x: 0, y: 0, w: 1, h: 1 }, sx = k.x * f.width, sy = k.y * f.height, sw = k.w * f.width, sh = k.h * f.height;
 const sc = Math.min(1, 1568 / Math.max(sw, sh)), c = document.createElement('canvas');
 c.width = Math.max(1, Math.round(sw * sc)); c.height = Math.max(1, Math.round(sh * sc)); c.getContext('2d').drawImage(f, sx, sy, sw, sh, 0, 0, c.width, c.height);
 return c.toDataURL('image/jpeg', .85);
}
async function iaPhoto(file) {
 if (window.AB && !AB.gate('photo')) return;
 const S = { mode: 'ia', meal: SH?.meal || (day === today() ? mealNow() : 'l'), st: 'load', img: '' }; openSheet(S);
 try { S.full = await iaImage(file); S.fullUrl = S.full.toDataURL('image/jpeg', .8); } catch (e) { Object.assign(S, { st: 'err', msg: IAERR.image }); if (SH === S) drawSheet(); return; }
 Object.assign(S, { st: 'crop', crop: { x: .04, y: .04, w: .92, h: .92 } }); if (SH === S) drawSheet();
}
/* Accord avant le tout premier envoi (Apple 5.1.2(i), RGPD) : la photo part chez Anthropic. Gardé dans le profil, il se retire dans Objectifs → Sauvegarde et suppression. */
const iaAccord = () => !!P()?.iaok;
function iaGo(S) { S.img = iaCrop(S); iaRun(S, S.indice || ''); }
/* Déplacer le cadre (glisser dedans) ou le redimensionner (glisser un coin) */
let CR = null;
document.addEventListener('pointerdown', e => {
 const box = e.target.closest?.('#mxcrop'); if (!box || SH?.mode !== 'ia' || SH.st !== 'crop') return;
 const h = e.target.dataset?.h || (e.target.closest('.mx-cropf') ? 'm' : ''); if (!h) return;
 e.preventDefault(); const r = box.getBoundingClientRect(); CR = { h, r, x0: e.clientX, y0: e.clientY, k: { ...SH.crop }, id: e.pointerId }; try { box.setPointerCapture(e.pointerId); } catch (x) {}
});
document.addEventListener('pointermove', e => {
 if (!CR || e.pointerId !== CR.id || SH?.st !== 'crop') return; e.preventDefault();
 const dx = (e.clientX - CR.x0) / CR.r.width, dy = (e.clientY - CR.y0) / CR.r.height, k = { ...CR.k }, M = .12, cl = (v, a, b) => Math.max(a, Math.min(b, v));
 if (CR.h === 'm') { k.x = cl(k.x + dx, 0, 1 - k.w); k.y = cl(k.y + dy, 0, 1 - k.h); }
 else {
  if (CR.h.includes('w')) { const x = cl(k.x + dx, 0, k.x + k.w - M); k.w += k.x - x; k.x = x; }
  if (CR.h.includes('e')) k.w = cl(k.w + dx, M, 1 - k.x);
  if (CR.h.includes('n')) { const y = cl(k.y + dy, 0, k.y + k.h - M); k.h += k.y - y; k.y = y; }
  if (CR.h.includes('s')) k.h = cl(k.h + dy, M, 1 - k.y);
 }
 SH.crop = k; const f = $('#mxcrop .mx-cropf'); if (f) Object.assign(f.style, { left: k.x * 100 + '%', top: k.y * 100 + '%', width: k.w * 100 + '%', height: k.h * 100 + '%' });
}, { passive: false });
document.addEventListener('pointerup', e => { if (CR && e.pointerId === CR.id) CR = null; });
document.addEventListener('pointercancel', () => { CR = null; });
/* Analyse (ou nouvelle analyse avec ce que la personne précise : « c'est une bruschetta ») */
async function iaRun(S, indice) {
 if (!iaAccord()) { S.indice = indice; S.st = 'accord'; if (SH === S) drawSheet(); return; }
 Object.assign(S, { st: 'load', indice }); if (SH === S) drawSheet();
 try {
  const j = await iaCall({ image: S.img.split(',')[1], type: 'image/jpeg', ...(indice ? { indice } : {}) }, 75000);
  if (IA) IA.reste = j.reste;
  Object.assign(S, j.nourriture ? { st: 'ok', plat: j.plat, autres: (j.autres || []).filter(x => norm(x) !== norm(j.plat)), rem: j.remarque, items: j.aliments.map(a => ({ name: a.nom, g: a.grammes, per100: { kcal: a.kcal100, p: a.prot100, c: a.gluc100, f: a.lip100 }, conf: a.confiance, on: true })) }
   : { st: 'err', msg: 'Je ne vois pas d’aliment sur cette photo. Reprends-la de plus près, l’assiette entière dans le cadre.' });
 } catch (e) { Object.assign(S, { st: 'err', msg: IAERR[e.message] || (e.name === 'AbortError' ? 'L’analyse a pris trop de temps. Réessaie.' : `La photo n’a pas pu être analysée (code : ${e.message}).`) }); }
 if (SH === S) drawSheet();
 if (SH === S && S.st === 'ok' && window.SCAN) { const m = $('#mxs'), ph = m?.querySelector('.mx-iaph'); SCAN.envol(m, ph, m?.querySelectorAll('.mx-mr') || [], () => ph?.isConnected && ph.insertAdjacentHTML('beforeend', SCAN.COCHE)); window.FB?.go?.('scan'); }
}
const iaK = it => { const m = mac({ grams: it.g, per100: it.per100 }); return `${fmt(m.kcal)} kcal · P ${r0(m.p)} · G ${r0(m.c)} · L ${r0(m.f)}${it.conf === 'basse' ? ' · <span class="mx-iav">à vérifier</span>' : ''}`; };
const iaRow = (it, i) => `<div class="mx-dr mx-mr" id="mxir${i}"><label><input type="checkbox" data-io="${i}" ${it.on ? 'checked' : ''}><span><b>${esc(it.name)}</b><small id="mxik${i}">${iaK(it)}</small></span></label><span class="mx-qin"><input type="number" inputmode="decimal" min="0" data-ig="${i}" value="${r0(it.g)}" aria-label="Grammes de ${esc(it.name)}"><span>g</span></span></div>`;
const iaBtn = () => { const its = (SH.items || []).filter(x => x.on && x.g > 0), t = totals(its.map(x => ({ grams: x.g, per100: x.per100 }))); return `<button class="p" id="mxib" data-mx="isave" ${its.length ? '' : 'disabled'}>${its.length ? `Ajouter au journal · ${fmt(t.kcal)} kcal` : 'Ajouter'}</button>`; };
const iaPick = (lab, p) => `<label class="mx-file" style="flex:1"><button class="${p ? 'p ' : ''}mx-ib" tabindex="-1" style="width:100%;pointer-events:none">${ico(I.photo)}${lab}</button><input type="file" id="mxia" accept="image/*" aria-label="${lab}"></label>`;
/* Ce n'est pas ça ? Un plat proposé en un toucher, ou le nom tapé : nouvelle analyse de la même photo */
const iaFix = () => `<div class="mx-iafix"><p class="mx-h4" style="margin:12px 0 6px">Ce n’est pas ça ?</p>${SH.autres?.length ? `<div class="chips" style="margin-bottom:8px">${SH.autres.map(x => `<button class="chip" data-mx="ire" data-v="${esc(x)}">${esc(x)}</button>`).join('')}</div>` : ''}<div class="row"><input id="mxiai" placeholder="Son nom, ex. bruschetta" value="${esc(SH.indice || '')}" autocomplete="off" enterkeyhint="go" aria-label="Nom du plat"><button class="s" data-mx="ire">Recalculer</button></div></div>`;
function sheetIA() {
 const ph = SH.img ? `<img class="mx-iaimg" src="${SH.img}" alt="Ta photo">` : '';
 if (SH.st === 'crop') { const k = SH.crop; return head('Recadre ta photo') + `<p class="mut" style="margin-top:-4px">Garde seulement ce que tu manges : glisse le cadre, tire ses coins.</p><div class="mx-crop" id="mxcrop"><img src="${SH.fullUrl}" alt="Ta photo" draggable="false"><div class="mx-cropf" style="left:${k.x * 100}%;top:${k.y * 100}%;width:${k.w * 100}%;height:${k.h * 100}%">${['nw', 'ne', 'sw', 'se'].map(h => `<i class="mx-croph mx-croph-${h}" data-h="${h}"></i>`).join('')}</div></div><div class="row" style="margin-top:12px"><button class="mx-ib" data-mx="icall" style="flex:1">Toute la photo</button><button class="p mx-ib" data-mx="icrop" style="flex:1.4">Analyser</button></div>`; }
 if (SH.st === 'accord') return head('Envoyer ta photo à une IA ?') + `<p style="margin-top:0">Pour reconnaître les aliments, ta photo est envoyée à <b>Anthropic</b>, une entreprise américaine, et analysée par son IA, <b>Claude</b>.</p><ul class="tf-okl"><li>Seule la photo recadrée part${SH.indice ? ', avec le nom de plat que tu as tapé' : ' (et le nom du plat, si tu le précises)'}. Ni ton nom, ni ton e-mail, ni ton poids.</li><li>Toque &amp; Forme ne garde pas la photo.</li><li>Tu peux changer d’avis dans Objectifs → Sauvegarde et suppression.</li></ul><p class="mx-fine"><a href="confidentialite.html">Confidentialité</a></p><div class="row" style="margin-top:12px"><button class="mx-ib" data-mx="iano" style="flex:1">Non</button><button class="p mx-ib" data-mx="iaoui" style="flex:1.4">Oui, envoyer</button></div>`;
 if (SH.st === 'load') return head('Repas en photo') + `${SH.img && window.SCAN ? SCAN.cadre(SH.img) : `<div class="mx-iaw">${ph}<span class="mx-iaveil" aria-hidden="true"><span class="mx-iaspin"></span></span></div>`}<p class="mx-st mx-iast" role="status">${SH.img ? (SH.indice ? `Je recalcule pour « ${esc(SH.indice)} »…` : 'J’analyse ton assiette… (quelques secondes)') : 'Préparation de la photo…'}</p>`;
 if (SH.st === 'err') return head('Repas en photo') + `${ph ? `<div class="mx-iaw">${ph}</div>` : ''}<p class="ban w" role="alert">${esc(SH.msg)}</p><div class="row" style="margin-top:10px">${SH.full ? '<button class="mx-ib" data-mx="irecad" style="flex:1">Recadrer</button>' : ''}${iaPick('Reprendre', 1)}<button class="mx-ib" data-mx="add" data-m="${SH.meal}" style="flex:1">${ico(I.search)}Chercher</button></div>`;
 return head(esc(SH.plat || 'Repas en photo')) + `<div class="mx-iah"><span class="mx-iaph">${ph}</span><p class="mut">Estimation de l’IA d’après ta photo. Vérifie les grammes : change-les ou décoche un aliment avant d’ajouter.</p></div>${SH.rem ? `<p class="ban w" style="margin:8px 0">${esc(SH.rem)}</p>` : ''}<div>${SH.items.map(iaRow).join('')}</div>${iaFix()}${SH.full ? '<button class="s" data-mx="irecad" style="margin-top:8px">Recadrer la photo</button>' : ''}${mealSeg(SH.meal, 'qmeal')}<div class="bar">${iaBtn()}</div>${IA?.reste != null ? `<p class="mx-fine" style="text-align:center">Encore ${IA.reste} photo${IA.reste > 1 ? 's' : ''} aujourd’hui.</p>` : ''}`;
}
function saveIA() {
 const its = SH.items.filter(x => x.on && x.g > 0); if (!its.length) return toast('Rien à ajouter');
 undo = { d: day, e: JSON.parse(JSON.stringify(peek(day).entries)) };
 const d = dayOf(day), meal = SH.meal;
 its.forEach(x => d.entries.push({ id: uid(), meal, name: x.name, grams: Math.round(x.g), per100: { ...x.per100 }, src: 'ia' }));
 save(); closeSheet(); rerender(); undoToast(`${its.length} aliment${its.length > 1 ? 's ajoutés' : ' ajouté'} · ${MN[meal]}`); window.FB?.go?.('set');
}
function saveMulti() {
 const its = SH.items.filter(x => x.st === 'ok' && x.on && x.g > 0); if (!its.length) return toast('Rien à ajouter');
 undo = { d: day, e: JSON.parse(JSON.stringify(peek(day).entries)) };
 const d = dayOf(day), meal = SH.meal;
 its.forEach(({ food: f, g }) => { if (f.id && !X.foods[f.id]) X.foods[f.id] = strip(f); d.entries.push({ id: uid(), meal, foodId: f.id || null, name: f.name, brand: f.brand || '', grams: g, per100: { ...f.per100 } }); remember(f.id); });
 const left = SH.items.filter(x => x.st !== 'ok').length;
 save(); closeSheet(); rerender(); toast(`${its.length} produit${its.length > 1 ? 's' : ''} ajouté${its.length > 1 ? 's' : ''} · ${MN[meal]}` + (left ? ` (${left} à saisir non ajouté${left > 1 ? 's' : ''})` : ''));
}

/* ---------- Événements ---------- */
document.addEventListener('click', e => {
 if (e.target.id === 'mxm') return closeSheet();
 const b = e.target.closest('[data-mx]'); if (!b) return;
 const a = b.dataset.mx, d = dayOf;
 switch (a) {
  case 'sub': if (b.dataset.to === 'mxhealth') OB.sante = true; sub = b.dataset.v; if (MM()?.go) MM().go(sub); else rerender(); if (MM()?.go) { if (b.dataset.to) setTimeout(() => document.getElementById(b.dataset.to)?.scrollIntoView({ behavior: 'smooth' }), 50); break; } if (b.dataset.to) setTimeout(() => document.getElementById(b.dataset.to)?.scrollIntoView({ behavior: 'smooth' }), 50); else scrollTo(0, 0); break;
  case 'dgo': day = b.dataset.d; rerender(); break;
  case 'dprev': day = addDays(day, -1); rerender(); break;
  case 'dnext': day = addDays(day, 1); rerender(); break;
  case 'add': openSheet({ mode: 'add', meal: b.dataset.m || mealNow(), q: '', cat: b.dataset.cat || '' }); break;
  case 'plus': basculer(b.dataset.f); break;
  case 'phrase': ouvrirPhrase(b.dataset.q, SH?.meal || (day === today() ? mealNow() : 'l')); break;
  case 'phdel': { const x = SH.rows[+b.dataset.i]; (SH.ov[x.cle] ||= {}).off = true; majPhrase(); break; }
  case 'phpick': phChoisir(+b.dataset.i, b.dataset.f); break;
  case 'phok': ajouterPhrase(); break;
  case 'cat': SH.cat = SH.cat === b.dataset.v ? '' : b.dataset.v; { const l = $('#mxl'); if (l) l.innerHTML = list(); } break;
  case 'dsv': { const [l, ml] = SH.food.sv[+b.dataset.i]; SH.pcs = num($('#mxpc')?.value) || SH.pcs || 1; SH.food = { ...SH.food, unit: { g: ml, l } }; SH.byUnit = true; drawSheet(); break; }
  case 'scan': openSheet({ mode: 'scan', meal: SH?.meal || (day === today() ? mealNow() : 'l') }); break;
  case 'create': openSheet({ mode: 'form', meal: SH?.meal || mealNow(), form: { name: SH?.q || '' } }); break;
  case 'close': closeSheet(); break;
  case 'pick': { const id = b.dataset.f; let f = getFood(id) || SH?.off?.find(x => x.id === id); if (f && SH?.bind) f = bindFood(f, SH.bind);
   const back = SH?.bind && SH.ret; if (f && back) { const it = back.items.find(x => x.code === SH.bind.code); if (it) Object.assign(it, { st: 'ok', food: f, on: true, g: f.serving || 100 }); openSheet(back); break; }
   const ret = SH?.added?.length ? SH : null; if (f) { pick(f, b.dataset.m); if (ret) SH.ret = ret; } break; }
  case 'bindform': { const bd = SH.bind; openSheet({ mode: 'form', meal: SH.meal, ...(SH.ret ? { ret: SH.ret } : {}), form: { barcode: bd.code, name: bd.name, brand: bd.brand, note: 'Recopie les valeurs pour 100 g du dos de l’emballage : le produit sera reconnu au prochain scan, pour tout le foyer.' } }); break; }
  case 'offsearch': runOff(false); break;
  case 'chip': SH.grams = +b.dataset.g; drawSheet(); break;
  case 'umode': { const u = unitOf(SH.food); if (!u) break; if (b.dataset.v === '1') { SH.byUnit = true; SH.pcs = Math.max(0.5, Math.round((num($('#mxg')?.value) || u.g) / u.g * 2) / 2); } else { SH.byUnit = false; SH.grams = Math.round((num($('#mxpc')?.value) || SH.pcs || 1) * u.g); } drawSheet(); break; }
  case 'pc': SH.pcs = Math.max(SH.food?.dp > 1 ? 1 : 0.5, (num($('#mxpc')?.value) || SH.pcs || 1) + +b.dataset.d); drawSheet(); break;
  case 'pcs': SH.pcs = +b.dataset.v; drawSheet(); break;
  case 'dpc': { const r = SH.parts[+b.dataset.i]; r.pcs = Math.max(0, (r.pcs || 0) + +b.dataset.d); r.g = Math.round(r.pcs * r.ug); drawSheet(); break; }
  case 'qmeal': SH.lu = SH.lu || ''; SH.grams = num($('#mxg')?.value) || SH.grams; if (SH.mode === 'quick') readQuick(); SH.meal = b.dataset.m; if (SH.mode === 'add') { SH.cat = ''; ITOUR = 0; } drawSheet(); break;
  case 'dehors': openSheet({ mode: 'dehors', meal: SH?.meal && SH.meal !== 'x' ? SH.meal : mealNow() }); break;
  case 'dht': SH.t = b.dataset.v; SH.s = 'n'; SH.x = []; drawSheet(); break;
  case 'dhback': SH.t = null; drawSheet(); break;
  case 'dhs': SH.s = b.dataset.v; drawSheet(); break;
  case 'dhsave': dhSave(SH.t, SH.s || 'n', SH.x || [], SH.meal); break;
  case 'dhagain': { const [, t, s, x] = b.dataset.v.split(':'); dhSave(t, s, x ? x.split(',') : [], SH?.meal || mealNow()); break; }
  case 'quick': openSheet({ mode: 'quick', meal: SH?.meal || mealNow(), q: { name: SH?.q || '' } }); break;
  case 'qsave': saveQuick(); break;
  case 'msave': saveMulti(); break;
  case 'isave': saveIA(); break;
  case 'icrop': if (SH?.mode === 'ia' && SH.full) iaGo(SH); break;
  case 'icall': if (SH?.mode === 'ia' && SH.full) { SH.crop = { x: 0, y: 0, w: 1, h: 1 }; iaGo(SH); } break;
  case 'iaoui': if (SH?.mode === 'ia' && SH.st === 'accord') { const S = SH; MM().setMany({ [`mxp.${me}.iaok`]: { v: 1, at: today() } }); iaRun(S, S.indice || ''); } break;
  case 'iano': closeSheet(); toast('Photo non envoyée. Tu peux chercher l’aliment ou faire un ajout rapide.'); break;
  case 'iaretire': MM().setMany({ [`mxp.${me}.iaok`]: undefined }); toast('Accord retiré : tes photos ne partent plus sans ton oui'); rerender(); break;
  case 'irecad': if (SH?.mode === 'ia' && SH.full) { SH.st = 'crop'; drawSheet(); } break;
  case 'ire': { if (SH?.mode !== 'ia') break; const v = (b.dataset.v || $('#mxiai')?.value || '').trim(); if (!v) { $('#mxiai')?.focus(); break; } iaRun(SH, v); break; }
  case 'mfind': { const it = SH.items[+b.dataset.i], ret = SH, q = [it.name, it.brand].filter(Boolean).join(' ');
   openSheet({ mode: 'add', meal: ret.meal, q, ret, bind: { code: it.code, name: it.name || '', brand: it.brand || '', why: it.name ? 'est connu d’Open Food Facts mais sans ses valeurs nutritionnelles' : inStore(it.code) ? 'est une étiquette du magasin (produit pesé ou à la coupe), absente des bases de produits' : 'n’est pas encore dans Open Food Facts' } });
   if (q) setTimeout(() => document.querySelector('[data-mx="offsearch"]')?.click(), 50); else setTimeout(() => $('#mxq')?.focus(), 80); break; }
  case 'mform': { const it = SH.items[+b.dataset.i]; openSheet({ mode: 'form', meal: SH.meal, ret: SH, form: { barcode: it.code, name: it.name || '', brand: it.brand || '', note: it.note } }); break; }
  case 'fav': { const id = SH.food.id; SH.grams = num($('#mxg')?.value) || SH.grams; X.favs = (X.favs || []).includes(id) ? X.favs.filter(x => x !== id) : [id, ...(X.favs || [])];
   if (!getFood(id) && !SH.food.base && !SH.food.fp) FOODS[id] = strip(SH.food); save(); drawSheet(); break; }
  case 'savemeal': openSheet({ mode: 'savemeal', meal: b.dataset.m, ret: SH?.mode === 'add' ? SH : null }); break;
  case 'savemealok': { const nm = (($('#mxmn')?.value || '').trim() || MN[SH.meal]).slice(0, 40); const items = peek(day).entries.filter(e => e.meal === SH.meal).map(({ id, meal, ...r }) => JSON.parse(JSON.stringify(r)));
   X.meals = X.meals || {}; const old = Object.keys(X.meals).find(i => norm(X.meals[i].name) === norm(nm));
   X.meals[old || 'm' + uid()] = { name: nm, items, k: SH.meal, u: Date.now() }; save(); const r = SH.ret;
   if (r) openSheet(r); else closeSheet(); rerender(); toast(old ? `Favori « ${nm} » mis à jour` : `« ${nm} » ajouté à tes favoris`); break; }
  case 'usemeal': { const meal = SH.meal; closeSheet(); useMeal(b.dataset.id, meal); break; }
  case 'usefav': useMeal(b.dataset.id, b.dataset.m); break;
  case 'mpj': if (window.AB && !AB.gate('platjour')) break; mpPick(b.dataset.m, b.dataset.id); break;
  case 'mpopen': if (window.AB && !AB.gate('platjour')) break; MPOPEN[b.dataset.m] = 1; rerender(); break;
  case 'useidee': { const x = IDEES[+b.dataset.i]; if (!x) break; const meal = SH.meal, d = dayOf(day); undo = { d: day, e: JSON.parse(JSON.stringify(d.entries)) };
   d.entries.push({ id: uid(), meal, name: x.nom, grams: 100, per100: { kcal: x.kcal, p: x.p, c: x.c, f: x.f }, quick: true, src: x.src });
   save(); closeSheet(); rerender(); undoToast(`${x.nom} noté · ${MN[meal]}`); window.FB?.go?.('set'); break; }
  case 'igout': { window.RP?.gout?.(SH.meal, b.dataset.v); ITOUR = 0; const l = $('#mxl'); if (l) l.innerHTML = list(); } break;
  case 'iplus': { ITOUR++; const l = $('#mxl'); if (l) l.innerHTML = list(); } break;
  case 'editmeal': { const m = X.meals?.[b.dataset.id]; if (!m) break; openSheet({ mode: 'editmeal', id: b.dataset.id, draft: JSON.parse(JSON.stringify(m)), ret: SH }); break; }
  case 'emk': readEditMeal(); SH.draft.k = b.dataset.m; drawSheet(); break;
  case 'emdel': readEditMeal(); SH.draft.items.splice(+b.dataset.i, 1); drawSheet(); break;
  case 'emok': { readEditMeal(); const m = SH.draft; if (!m.items.length) break; X.meals[SH.id] = m; save(); const r = SH.ret; r ? openSheet(r) : closeSheet(); rerender(); toast('Favori enregistré'); break; }
  case 'delmeal': { const id = b.dataset.id; if (delArm !== id) { delArm = id; setTimeout(() => { if (delArm === id) delArm = null; }, 3000); toast('Touche encore « Supprimer » pour retirer ce favori'); break; }
   delArm = null; const nm = X.meals?.[id]?.name; delete X.meals[id]; save(); const r = SH?.ret; r ? openSheet(r) : closeSheet(); rerender(); toast(`« ${nm} » retiré de tes favoris`); break; }
  case 'mk': msel = b.dataset.k; rerender(); break;
  case 'meas': { const v = {}; document.querySelectorAll('[data-ms]').forEach(i => { const n = num(i.value); if (n >= 10 && n <= 250) v[i.dataset.ms] = Math.round(n * 10) / 10; });
   if (!Object.keys(v).length) { toast('Indique au moins une mesure en cm'); break; } X.meas = X.meas || {}; X.meas[today()] = v; save(); rerender(); toast('Mensurations notées'); break; }
  case 'dtype': { const dd = dayOf(day), v = b.dataset.v, o = dd.type; delete dd.type; const auto = isSport(day) ? 'sport' : 'repos'; if (v !== auto) dd.type = v; else if (o && o !== v) delete dd.type; save(); rerender(); break; }
  case 'wday': { const tr = { days: [], pct: 10, ...(P().train || {}) }, v = +b.dataset.d; tr.days = tr.days.includes(v) ? tr.days.filter(x => x !== v) : [...tr.days, v]; setProfile(me, { ...P(), train: tr }); break; }
  case 'tpct': setProfile(me, { ...P(), train: { days: [], ...(P().train || {}), pct: +b.dataset.v } }); break;
  case 'capply': { const pl = coachPlan(coachData()); setProfile(me, { ...P(), targets: pl.t, coach: { last: today(), tdee: Math.round(coachData().tdee), from: pl.cur, to: pl.kcal } }); toast(pl.kcal === pl.cur ? 'Objectifs confirmés' : `Nouvel objectif : ${fmt(pl.kcal)} kcal`); break; }
  case 'cundo': { const c = P()?.coach || {}; if (c.prevT) { setProfile(me, { ...P(), targets: c.prevT, coach: { ...c, to: c.from, prevT: undefined, auto: 0 } }); toast('Objectif d’avant remis'); } break; }
  case 'ckeep': { const cd = coachData(); setProfile(me, { ...P(), coach: { ...(P().coach || {}), last: today(), tdee: Math.round(cd.tdee || 0) || P().coach?.tdee } }); toast('Objectifs gardés jusqu’au prochain bilan'); break; }
  case 'stsync': stravaSync(true); break;
  case 'stlink': { const c = MM()?.supa?.code; const r = `${location.origin}${location.pathname}#strava?c=${c}&p=${me}`; location.href = `${stServer()}/connect?r=${encodeURIComponent(r)}`; break; }
  case 'stoff': { const L = stLink(); if (delArm !== 'st') { delArm = 'st'; setTimeout(() => { if (delArm === 'st') delArm = null; }, 3000); toast('Touche encore pour déconnecter Strava'); break; } delArm = null;
   fetch(stServer() + '/disconnect', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ t: L?.t }) }).catch(() => {});
   MM().setMany({ [`mxst.${me}`]: undefined, [`mxsa.${me}`]: undefined }); toast('Strava déconnecté'); break; }
  case 'runsc': location.href = 'shortcuts://run-shortcut?name=' + encodeURIComponent(SC_NAME); break;
  case 'cp': {  const t = CP[b.dataset.k] || ''; (navigator.clipboard?.writeText(t) || Promise.reject()).then(() => toast('Copié')).catch(() => { prompt0(t); }); break; }
  case 'save': saveEntry(); break;
  case 'del': { undo = { d: day, e: JSON.parse(JSON.stringify(peek(day).entries)) }; const dd = d(day); dd.entries = dd.entries.filter(x => x.id !== SH.entryId); save(); closeSheet(); rerender(); undoToast('Supprimé'); break; }
  case 'editfood': { const f = X.foods[SH.food.id]; openSheet({ mode: 'form', meal: SH.meal, form: { ...f, kcal: f.per100.kcal, p: f.per100.p, c: f.per100.c, f: f.per100.f } }); break; }
  case 'edit': openEntry(b.dataset.id); break;
  case 'jfold': { const f = jFold(), k = b.dataset.m; if (f[k]) delete f[k]; else f[k] = 1; try { localStorage.setItem('tf_jfold', JSON.stringify(f)); } catch (e) {} rerender(); setTimeout(() => document.querySelector(`[data-mx=jfold][data-m="${k}"]`)?.focus({ preventScroll: true }), 0); break; }
  case 'copy': { undo = { d: day, e: JSON.parse(JSON.stringify(peek(day).entries)) }; const m = b.dataset.m; const src = peek(addDays(day, -1)).entries.filter(x => x.meal === m); d(day).entries.push(...src.map(x => ({ ...JSON.parse(JSON.stringify(x)), id: uid() }))); save(); rerender(); undoToast(`${src.length} aliment${src.length > 1 ? 's' : ''} copié${src.length > 1 ? 's' : ''}`); break; }
  case 'water': { const i = +b.dataset.i, dd = d(day), cur = waterOf(dd), v = (i + 1) * 0.5; dd.wl = Math.abs(cur - v) < 1e-9 ? i * 0.5 : v; delete dd.water; save(); rerender(); break; }
  case 'menuadd': addMenu(b.dataset.s); break;
  case 'sugg': { const f = getFood(b.dataset.f); if (!f) break; const u = unitOf(f), g = +b.dataset.g; if (u) openSheet({ mode: 'qty', food: f, grams: g, byUnit: true, pcs: g / u.g, meal: mealNow() }); else pick(f, mealNow(), g); break; }
  case 'dsave': saveDish(); break;
  case 'switch': openSheet({ mode: 'pick' }); break;
  case 'me': useProfile(b.dataset.id); closeSheet(); sub = P()?.targets ? 'jour' : 'obj'; rerender(); scrollTo(0, 0); toast(`${P()?.name || ''}`); break;
  case 'fnom': { const v = ($('#mxfnom')?.value || '').trim().slice(0, 40), fy = foyer(); if (fy.owner && fy.owner !== me) return toast('Seul le responsable du foyer peut le renommer');
   MM()?.setMany?.({ 'mxfoyer.nom': v || undefined, 'mxfoyer.owner': fy.owner || me }); toast(v ? `Foyer renommé : ${v}` : 'Nom du foyer effacé'); break; }
  case 'newp': {
   const nm = ($('#mxnp')?.value || '').trim(); if (!nm) return toast('Écris un prénom');
   if (Object.keys(profs()).length >= 1 && window.AB && !AB.gate('foyer')) return; // plusieurs profils = formule Famille
   const id = 'p' + uid(); setProfile(id, { name: nm.slice(0, 30), starch: defStarch(), part: 'auto', waterL: 2 });
   if (!foyer().owner && !Object.keys(profs()).some(k => k !== id)) MM()?.setMany?.({ 'mxfoyer.owner': id }); // le créateur du foyer en est le responsable
   const s = window.RP?.ajouteAuxSemaines(id); if (s && Object.keys(s).length) MM()?.setMany?.(s);
   useProfile(id); closeSheet(); sub = 'obj'; rerender(); scrollTo(0, 0); toast(`Profil ${nm} créé : règle tes portions et tes objectifs`); break; }
  case 'kid': closeSheet(); window.RP?.openKid(b.dataset.id); break;
  case 'part': G.part = b.dataset.v === 'auto' ? 'auto' : +b.dataset.v; savePortions(); toast('Portion enregistrée'); break;
  case 'delp': {
   if (delArm !== me) { delArm = me; setTimeout(() => { delArm = null; }, 4000); return toast('Appuie encore pour tout effacer : profil, journal, pesées, séances et liens Strava / Santé de ce profil, ici et dans le foyer'); }
   // Suppression complète (exigée par Apple, règle 5.1.1) : toutes les données synchronisées du profil + celles de ce téléphone
   delArm = null; effacerProfil(me);
   try { localStorage.removeItem(keyFor(me)); localStorage.removeItem(rgKey()); localStorage.removeItem(ME_K); } catch (e) {}
   me = ''; closeSheet(); rerender(); scrollTo(0, 0); toast('Profil et données supprimés'); break; }
  case 'rgoui': rgSave({ ...rgl(), on: 1, at: today() }); rerender(); break;
  case 'rgnon': rgSave({ on: 0 }); rerender(); break;
  case 'rgdeb': case 'rgadd': {
   const a = b.dataset.mx === 'rgadd' ? $('#mxrgd')?.value : today(), o = rgl(), l = o.p || [];
   if (!a || a > today()) return toast('Choisis le premier jour');
   if (l.some(x => Math.abs(daysBetween(x[0], a)) < 10)) return toast('Des règles sont déjà notées à ces dates');
   rgSave({ ...o, p: [...l, [a, daysBetween(a, today()) < RG_MAX ? '' : addDays(a, RG_DUREE - 1)]] }); rerender(); toast('Noté'); break; }
  case 'rgfin': { const o = rgl(), x = rgEnCours(rgSuivi()); if (x) { o.p = o.p.map(p => p[0] === x[0] ? [p[0], today()] : p); rgSave(o); } rerender(); toast('Noté'); break; }
  case 'rgsup': { const o = rgl(); o.p = (o.p || []).filter(p => p[0] !== b.dataset.d); rgSave(o); rerender(); toast('Supprimé'); break; }
  case 'rgvu': rgSave({ ...rgl(), vu: b.dataset.d }); rerender(); break;
  case 'rgstop': {
   if (delArm !== 'rg') { delArm = 'rg'; setTimeout(() => { delArm = null; }, 3000); return toast('Appuie encore pour effacer tes dates'); }
   delArm = null; rgSave({ on: 0 }); rerender(); toast('Suivi arrêté, dates effacées'); break; }
  case 'hkbye': localStorage.setItem('tf_hk_bientot', '1'); rerender(); break;
  case 'hksync': NATIVE?.health.sync(me).then(v => { if (v) { toast('Apple Santé à jour'); rerender(); } }).catch(() => toast('Apple Santé n’a pas répondu : vérifie l’accès dans Réglages → Santé → Accès aux données')); break;
  case 'ean': lookup($('#mxean')?.value); break;
  case 'range': range = +b.dataset.n; rerender(); break;
  case 'pview': openSheet({ mode: 'photo', d: b.dataset.d }); break;
  case 'pcmp': if (PH.d.length > 1) openSheet({ mode: 'cmp', a: PH.d[0], b: PH.d.at(-1) }); break;
  case 'pdel': {
   if (delArm !== 'p' + SH.d) { delArm = 'p' + SH.d; setTimeout(() => { delArm = null; }, 3000); return toast('Appuie encore pour supprimer cette photo'); }
   delArm = null; delPhoto(SH.d).then(() => { closeSheet(); rerender(); toast('Photo supprimée'); }); break; }
  case 'cibmod': cedit = true; rerender(); setTimeout(() => $('#mxcib')?.focus(), 0); break;
  case 'cible': { const v = num($('#mxcib')?.value), c = P()?.cible; if (v && (v < 30 || v > 300)) return toast('Poids entre 30 et 300 kg'); cedit = false;
   if (!v) setProfile(me, { ...P(), cible: null });
   else if (v !== c?.kg) setProfile(me, { ...P(), cible: { kg: v, kg0: +Object.entries(X.weights).sort().at(-1)?.[1] || P()?.weight || v, date: '', evt: c?.evt || 'autre', v: 0, goal: P()?.goal } });
   rerender(); break; }
  case 'weight': { const v = num($('#mxw')?.value); if (v < 30 || v > 300) return toast('Poids entre 30 et 300 kg'); X.weights[today()] = Math.round(v * 10) / 10; save(); if (P()) setProfile(me, { ...P(), weight: X.weights[today()] }); rerender(); toast('Poids noté'); break; }
  case 'gr': G.gr = b.dataset.v; b.parentElement.querySelectorAll('button').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); }); updGoals(); break;
  case 'sex': G.sex = b.dataset.v; b.parentElement.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); updGoals(); break;
  case 'apply': { readGoals(); Object.keys(OB).forEach(k => delete OB[k]); const r = compute(G); const { _id, ...g } = G; setProfile(me, JSON.parse(JSON.stringify({ ...g, name: (g.name || '').trim() || P().name, targets: { kcal: r.kcal, p: r.p, c: r.c, f: r.f } }))); if (!Object.keys(X.weights).length) X.weights[today()] = G.weight; G = null; save(); sub = 'jour'; rerender(); scrollTo(0, 0); toast('Objectifs enregistrés'); break; }
  case 'export': { const blob = new Blob([JSON.stringify({ app: 'menu-maison-macros', v: 1, at: new Date().toISOString(), data: rgl().p?.length ? { ...X, regles: rgl() } : X }, null, 1)], { type: 'application/json' }); const a2 = document.createElement('a'); a2.href = URL.createObjectURL(blob); a2.download = `macros-${today()}.json`; document.body.appendChild(a2); a2.click(); setTimeout(() => { URL.revokeObjectURL(a2.href); a2.remove(); }, 1000); break; }
  case 'undo': if (undo) { X.days[undo.d] = { ...dayOf(undo.d), entries: undo.e }; undo = null; save(); rerender(); toast('Annulé'); } break;
 }
});
function prompt0(t) { toast('Copie impossible ici : texte sélectionné ci-dessous'); const p = document.querySelector('.mx-pre'); if (p) { const r = document.createRange(); r.selectNodeContents(p); const sel = getSelection(); sel.removeAllRanges(); sel.addRange(r); } }
function undoToast(m) { toast(m); const t = document.getElementById('toast'); if (t && undo) { const u = document.createElement('button'); u.textContent = 'Annuler'; u.dataset.mx = 'undo'; u.style.cssText = 'float:right;margin:-6px -4px -6px 8px;padding:6px 10px;background:rgba(255,255,255,.18);color:#fff'; t.appendChild(u); } }
let qT = 0, stT = 0;
/* Toutes les données synchronisées d'un profil (le sien, ou un profil resté après le départ d'un compte) */
function effacerProfil(id) {
 const S0 = MM()?.S || {}, gone = {};
 Object.keys(S0).filter(k => /^mx[a-z]*$/.test(k) && S0[k] && typeof S0[k] === 'object' && id in S0[k]).forEach(k => { gone[`${k}.${id}`] = undefined; });
 gone[`mxp.${id}`] = undefined; MM()?.setMany?.(gone);
}
function savePortions() { if (!P() || !G) return; setProfile(me, { ...P(), starch: { ...G.starch }, part: G.part }); }
document.addEventListener('input', e => {
 const t = e.target;
 if (t.id === 'mxq') { SH.q = t.value; SH.off = null; clearTimeout(qT); qT = setTimeout(() => { const l = $('#mxl'); if (l) l.innerHTML = list(); }, 120); clearTimeout(oT); if (t.value.trim().length >= 3 && navigator.onLine !== false) oT = setTimeout(() => runOff(true), 650); }
 else if (t.id === 'mxpc') { const u = unitOf(SH.food); SH.pcs = num(t.value); const g = SH.pcs * u.g; $('#mxpv').innerHTML = prev(SH.food, g); $('#mxpl').textContent = qtyTxt(SH.food, SH.pcs, u); document.querySelectorAll('#mxs [data-mx="pcs"]').forEach(c => c.classList.toggle('on', +c.dataset.v === SH.pcs)); }
 else if (t.dataset.pc != null && SH?.mode === 'dish') { const r = SH.parts[+t.dataset.pc]; r.pcs = num(t.value); r.g = Math.round(r.pcs * r.ug); const n = partsNut(SH.parts); $('#mxpv').innerHTML = prev({ per100: n.per100 }, n.grams); const sm = $('#mxpg' + t.dataset.pc); if (sm) sm.textContent = fmt(r.g) + ' g'; }
 else if (t.dataset.ig != null && SH?.mode === 'ia') { const i = +t.dataset.ig, it = SH.items[i]; it.g = num(t.value); const k = $('#mxik' + i); if (k) k.innerHTML = iaK(it); const b = $('#mxib'); if (b) b.outerHTML = iaBtn(); }
 else if (t.dataset.mg != null && SH?.mode === 'multi') { const i = +t.dataset.mg, it = SH.items[i]; it.g = num(t.value); const k = $('#mxmk' + i); if (k) k.textContent = (it.food.brand ? it.food.brand + ' · ' : '') + fmt(mac({ grams: it.g, per100: it.food.per100 }).kcal) + ' kcal'; }
 else if (t.id === 'mxg') { SH.grams = num(t.value); $('#mxpv').innerHTML = prev(SH.food, SH.grams); document.querySelectorAll('#mxs .chips button').forEach(c => c.classList.toggle('on', Math.abs(+c.dataset.g - SH.grams) < .5)); }
 else if (t.dataset.pi != null && SH?.mode === 'dish') { SH.parts[+t.dataset.pi].g = Math.round(num(t.value)); const n = partsNut(SH.parts); $('#mxpv').innerHTML = prev({ per100: n.per100 }, n.grams); }
 else if (t.dataset.st) { readGoals(); clearTimeout(stT); stT = setTimeout(savePortions, 500); }
 else if (t.dataset.g) { readGoals(); updGoals(); }
 else if (t.matches?.('[data-mx-app]') && G) { G.app = t.checked ? 1 : 0; updGoals(); }
 else if (t.form?.id === 'mxqf') { const fd = new FormData(t.form), calc = num(fd.get('p')) * 4 + num(fd.get('c')) * 4 + num(fd.get('f')) * 9; $('#mxqk').textContent = calc && !num(fd.get('kcal')) ? `Calculé depuis les macros : ${fmt(calc)} kcal` : ''; }
 else if (t.form?.id === 'mxf' && ['kcal', 'p', 'c', 'f'].includes(t.name)) {
  const fd = new FormData(t.form), calc = num(fd.get('p')) * 4 + num(fd.get('c')) * 4 + num(fd.get('f')) * 9, k = num(fd.get('kcal'));
  $('#mxkc').textContent = calc && (!k || Math.abs(calc - k) / Math.max(k, 1) > .15) ? `Calculé depuis les macros : ${fmt(calc)} kcal${k ? ' (vérifie l’énergie saisie)' : ' — laissé vide, ce chiffre sera utilisé'}` : '';
 }
});
document.addEventListener('change', e => {
 const t = e.target;
 if (t.id === 'mxph' && t.files.length) { const fs = [...t.files]; t.value = ''; fromPhoto(fs); }
 else if (t.id === 'mxet' && t.files[0]) { const f = t.files[0]; t.value = ''; photoEtiq(f); }
 else if (t.id === 'mxia' && t.files[0]) { const f = t.files[0]; t.value = ''; iaPhoto(f); }
 else if (t.dataset?.io != null && SH?.mode === 'ia') { SH.items[+t.dataset.io].on = t.checked; const b = $('#mxib'); if (b) b.outerHTML = iaBtn(); }
 else if (t.dataset?.dx && SH?.mode === 'dehors') { const k = t.dataset.dx; SH.x = (SH.x || []).filter(v => v !== k); if (t.checked) SH.x.push(k); SH.x.sort((a, b) => DH_P().findIndex(r => r[0] === a) - DH_P().findIndex(r => r[0] === b)); drawSheet(); }
 else if (t.dataset?.mo != null && SH?.mode === 'multi') { SH.items[+t.dataset.mo].on = t.checked; const b = $('#mxmb'); if (b) b.outerHTML = multiBtn(); }
 else if (t.id === 'mxwp' && t.files[0]) {
  document.activeElement?.blur?.();
  // la photo du jour ; si un poids est tapé mais pas encore noté, on le note avec
  const v = num($('#mxw')?.value), w = v >= 30 && v <= 300 && Math.round(v * 10) / 10 !== X.weights[today()];
  if (w) { X.weights[today()] = Math.round(v * 10) / 10; save(); if (P()) setProfile(me, { ...P(), weight: X.weights[today()] }); }
  addPhoto(t.files[0], today()).then(ok => { rerender(); if (ok) toast(w ? 'Poids et photo notés' : 'Photo ajoutée'); });
 }
 else if (t.id === 'mxwpr' && t.files[0] && SH?.d) { const d = SH.d; addPhoto(t.files[0], d).then(ok => { if (ok) { drawSheet(); rerender(); toast('Photo remplacée'); } }); }
 else if (t.dataset?.cmp && SH?.mode === 'cmp') { SH[t.dataset.cmp] = t.value; drawSheet(); }
 else if (t.dataset?.g) { readGoals(); updGoals(); }
 else if (t.id === 'mximp' && t.files[0]) {
  t.files[0].text().then(txt => { const j = JSON.parse(txt); const d = j.data || j; if (!d || typeof d !== 'object' || !d.days) throw 0; const { regles, ...dx } = d; if (regles) rgSave(regles); X = { ...blank(), ...dx }; save(); rerender(); toast('Journal importé'); }).catch(() => toast('Fichier non reconnu'));
 }
});
document.addEventListener('submit', e => { if (e.target.id === 'mxf') { e.preventDefault(); submitForm(e.target); } if (e.target.id === 'mxqf') { e.preventDefault(); saveQuick(); } });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && SH) closeSheet(); if (e.key === 'Enter' && e.target.id === 'mxfnom') document.querySelector('[data-mx="fnom"]')?.click(); if (e.key === 'Enter' && e.target.id === 'mxean') lookup(e.target.value); if (e.key === 'Enter' && e.target.id === 'mxiai') document.querySelector('#mxs .mx-iafix button[data-mx="ire"]:not([data-v])')?.click(); if (e.key === 'Enter' && e.target.id === 'mxq' && SH?.q?.trim()) document.querySelector('[data-mx="offsearch"]')?.click(); });
document.addEventListener('visibilitychange', () => { if (!document.hidden) stravaSync(false); if (document.hidden) stopScan(); else if (SH?.mode === 'scan') startScan(); });

/* ---------- Ta journée : 3 cases qui se cochent seules, et semaines tenues ----------
   Manger  = au moins 2 repas notés et 90 % des protéines.
   Bouger  = séance notée, sport (Santé, Strava, activité ≥ 30 min), objectif de pas atteint, ou jour de repos prévu.
   Prendre soin = objectif d'eau atteint (aujourd'hui, le jour de cuisine ou de courses compte aussi : voir ux.js).
   Jour réussi = 2 cases sur 3. Semaine tenue = 4 jours réussis du lundi au dimanche. */
function jourStat(d) {
 const dd = peek(d), es = dd.entries, T = targetsFor(d), t = totals(es), meals = new Set(es.filter(e => e.meal !== 'x').map(e => e.meal)).size;
 const a = actOf(d), G = +(window.RG?.get?.().pas) || 8000, tr = P()?.train?.days || [];
 const seance = !!window.MU?.logsOn?.(d), sport = seance || stravaOf(d).reduce((x, v) => x + (+v.dur || 0), 0) >= 20 * 60 || num(a?.ex) >= 30, pas = num(a?.steps) >= G;
 const repos = !sport && tr.length > 0 && tr.length < 7 && !tr.includes(parseYmd(d).getDay());
 const eau = waterOf(dd) >= waterGoal() - 1e-9;
 /* Manger selon le but : perdre = rester sous l'objectif ; prendre = manger assez ; garder = à ±10 %.
    Protéines : 90 % pour qui fait de la muscu ou veut prendre du muscle, 75 % sinon. */
 const goal = { cut: 'perdre', slow: 'perdre', bulk: 'prendre', gain: 'prendre' }[P()?.goal] || 'garder', mus = goal === 'prendre' || (window.UX?.has?.('muscu') ?? true);
 const protOk = t.p >= T.p * (mus ? 0.9 : 0.75), kOk = goal === 'perdre' ? t.kcal <= T.kcal * 1.05 : goal === 'prendre' ? t.kcal >= T.kcal * 0.9 : Math.abs(t.kcal - T.kcal) <= T.kcal * 0.1;
 const manger = meals >= 2 && protOk && kOk;
 return { manger, goal, protOk, kOk, mus, bouger: sport || pas || repos, eau, seance, sport, pas, repos, meals, t, T, steps: a?.steps !== undefined ? num(a.steps) : null, G, w: waterOf(dd), wg: waterGoal() };
}
const reussi = (s, alt) => [s.manger, s.bouger, alt === undefined ? s.eau : alt].filter(Boolean).length >= 2;
const lundi = d => { const x = parseYmd(d), k = (x.getDay() + 6) % 7; return addDays(d, -k); };
function semaines(extraToday) {
 const td = today(), L0 = lundi(td), days = Object.keys(X.days).filter(k => peek(k).entries.length).sort();
 const cur = Array.from({ length: 7 }, (_, i) => { const d = addDays(L0, i); return { d, fut: d > td, ok: d <= td && reussi(jourStat(d), d === td ? extraToday : undefined) }; });
 const n = cur.filter(x => x.ok).length;
 let suite = n >= 4 ? 1 : 0;
 if (days.length) for (let w = addDays(L0, -7), i = 0; w >= lundi(days[0]) && i < 104; w = addDays(w, -7), i++) {
  let k = 0; for (let j = 0; j < 7; j++) if (reussi(jourStat(addDays(w, j)))) k++;
  if (k >= 4) suite++; else break;
 }
 return { cur, n, suite };
}
/* Totaux depuis le début du journal : jours réussis et semaines tenues (gardés 1 min) */
let TOT = null;
function totaux() {
 const td = today(), ds = Object.keys(X?.days || {}).filter(k => k <= td && peek(k).entries.length).sort(), k = me + td + ds.length; if (TOT && TOT.k === k && Date.now() - TOT.t < 6e4) return TOT;
 const w = {}; let jours = 0; if (ds.length) for (let d = ds[0], i = 0; d <= td && i < 1500; d = addDays(d, 1), i++) if (reussi(jourStat(d))) { jours++; const l = lundi(d); w[l] = (w[l] || 0) + 1; }
 return TOT = { k, t: Date.now(), jours, semaines: Object.values(w).filter(n => n >= 4).length };
}

const SRC_XT = 'Sources : table Ciqual 2025 de l’Anses (Licence Ouverte Etalab) et Open Food Facts (licence ODbL), produits les plus scannés en France et dans les pays voisins.';
window.MX = {
 effacerProfil,
 xtLoad, get xt() { return XT; },
 view, after, dishNut, nutOf, prodKey, packW, offSearch, offProduct, fpFoods, etiq, offToFood, codeVars, found, get data() { return X; },
 /* tous les aliments connus de l'app : mes produits (scannés, créés), produits du foyer, aliments courants */
 catalog: () => [...Object.values(X?.foods || {}), ...fpFoods(), ...BASE, ...(XT?.c || [])],
 appetit: () => !!P()?.app,
  profil: () => P(),
  /* Objectifs depuis le questionnaire ou le profil : null s'il manque sexe, âge, taille ou poids */
  calc: o => { const g = { act: 1.375, split: 'auto', ...(P() || {}), ...o }; if (!g.sex || !g.age || !g.height || !g.weight) return null; const lw = Object.entries(X?.weights || {}).sort(([a], [b]) => a < b ? -1 : 1).at(-1)?.[1]; if (!o.weight && lw) g.weight = +lw; return compute(g); },
  applyGoals: o => { const r = window.MX.calc(o); if (!r || !P()) return; setProfile(me, JSON.parse(JSON.stringify({ starch: defStarch(), ...P(), split: 'auto', ...o, targets: { kcal: r.kcal, p: r.p, c: r.c, f: r.f } }))); if (o.weight && !X.weights[today()]) { X.weights[today()] = o.weight; save(); } G = null; },
 /* Marge de la semaine : calories sous l'objectif sur les jours déjà bien suivis (lundi à hier) */
 reserve: () => { try { syncIn(); } catch (e) {} if (!P()?.targets) return null; const td = today(), L0 = lundi(td); let marge = 0, jours = 0;
  for (let i = 0; i < 7; i++) { const d = addDays(L0, i); if (d >= td) break; const es = peek(d).entries; if (new Set(es.filter(e => e.meal !== 'x').map(e => e.meal)).size < 2) continue; jours++; marge += targetsFor(d).kcal - totals(es).kcal; }
  const goal = { bulk: 'prendre', gain: 'prendre' }[P()?.goal]; return { marge: Math.round(marge), jours, prendre: !!goal }; },
 poids: () => { const w = Object.entries(X?.weights || {}).filter(([, v]) => +v > 0).sort(([a], [b]) => a < b ? -1 : 1).at(-1)?.[1]; return +w || P()?.weight || P()?.kg || 0; },
 who: () => P()?.name || '', ready: () => !!P(), hasTargets: () => !!P()?.targets, me: () => me, targetsToday: () => targetsFor(today()), isToday: () => day === today(),
 scan: () => openSheet({ mode: 'scan', meal: day === today() ? mealNow() : 'l' }),
 switchProfile: () => openSheet({ mode: 'pick' }),
 left: () => { const t = totals(peek(today()).entries), T = targetsFor(today()); return { kcal: Math.round(T.kcal - t.kcal), p: Math.round(T.p - t.p) }; },
 add: m => { day = today(); openSheet({ mode: 'add', meal: m || mealNow(), q: '' }); },
 delEntry: id => { const dd = dayOf(day); if (!dd.entries.some(x => x.id === id)) return; undo = { d: day, e: JSON.parse(JSON.stringify(dd.entries)) }; dd.entries = dd.entries.filter(x => x.id !== id); save(); rerender(); undoToast('Supprimé du journal'); },
 /* Ajout en un geste depuis une idée (petit-déjeuner, collation) */
 quick: o => { const dd = dayOf(today()); undo = { d: today(), e: JSON.parse(JSON.stringify(dd.entries)) }; dd.entries.push({ id: uid(), meal: o.meal, name: o.name, grams: 100, per100: { kcal: o.kcal, p: o.p, c: o.c, f: o.f }, quick: true, src: o.src }); save(); rerender(); undoToast(`${o.name} noté · ${MN[o.meal]}`); window.FB?.go?.('set'); },
 has: src => peek(today()).entries.some(e => e.src === src),
 unquick: src => { const dd = dayOf(today()); dd.entries = dd.entries.filter(e => e.src !== src); save(); rerender(); },
 /* Repas en photo : vrai quand le serveur l'a activé pour ce compte ; iaPick = bouton photo (champ #mxia) */
 iaOk, iaPick, iaEtat, iaPhoto,
 jourStat: d => jourStat(d || today()), semaines, totaux, reussi: s => reussi(s),
 /* meilleure idée pour finir ses protéines (aliments déjà mangés) */
 sug: () => { const t = totals(peek(today()).entries), T = targetsFor(today()), x = sugList(t, T)[0]; return x ? { id: x.f.id, name: x.f.name, g: r0(x.g), q: sugQty(x), p: r0(x.p), kcal: fmt(x.k) } : null; },
 prenom: () => (P()?.name || '').split(' ')[0],
 /* Bilan de la semaine (bilan.js) : tendance du poids à une date, carte du coach si son bilan est prêt */
 tendance: d => trendAt(trend(), d), coachCard: () => vCoach(true), goal: () => P()?.goal || 'keep',
 /* Moyenne des n derniers jours notés (pour le coach, seulement si l'élève l'accepte) */
 moyenne: n => { const D = Object.keys(X?.days || {}).filter(d => d < today() && (X.days[d].entries || []).length).sort().slice(-n); if (!D.length) return null; const s = D.reduce((a, d) => { const t = totals(X.days[d].entries); a.kcal += t.kcal; a.p += t.p; return a; }, { kcal: 0, p: 0 }); return { kcal: Math.round(s.kcal / D.length), p: Math.round(s.p / D.length), jours: D.length }; },
 /* Loi de Hick : les repas favoris du moment, en tête de la fiche « Ajouter » (bouton +) */
 habituels: () => { const k = mealNow(); return { k, nom: MN[k], L: sortMeals(Object.entries(X.meals || {}), k).slice(0, 3).map(([id, m]) => ({ id, name: m.name, kcal: fmt(totals(m.items).kcal) })) }; },
 useFav: id => { day = today(); useMeal(id, mealNow()); window.FB?.go?.('set'); },
 water: l => { const dd = dayOf(today()); dd.wl = Math.round((waterOf(dd) + l) * 100) / 100; delete dd.water; save(); rerender(); toast(`Eau : ${L(dd.wl)} aujourd’hui`); }
};
})();
