/* Toque & Forme — onglet Produits
   Les produits que le foyer achète vraiment : lus dans Menu Maison (panier drive, achats réguliers,
   ingrédients des plats) et ajoutés depuis une photo de la commande drive (lecture du texte sur le téléphone).
   Valeurs exactes cherchées dans Open Food Facts, vérifiées par vous, partagées dans le foyer (S.mxprod). */
(() => {
'use strict';
const $ = s => document.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const MM = () => window.MM, MX = () => window.MX;
const toast = m => MM()?.toast(m);
const r0 = n => Math.round(+n || 0);
const num = v => { const n = parseFloat(String(v ?? '').replace(/[\s  ]/g, '').replace(',', '.')); return isFinite(n) && n >= 0 ? n : 0; };
const norm = t => MM().norm(t);
const key = n => MX().prodKey(n);
const ic = (d, s = 18) => `<svg class="mx-i" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const I = {
 photo: '<rect x="3.5" y="5.5" width="17" height="13" rx="2"/><circle cx="12" cy="12" r="3.2"/><path d="M8.5 5.5 10 3.5h4l1.5 2"/>',
 paste: '<rect x="6" y="4" width="12" height="16" rx="2"/><path d="M9 4V3h6v1M9 10h6M9 14h4"/>',
 search: '<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4-4"/>', check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>', x: '<path d="M6 6l12 12M18 6 6 18"/>', chev: '<path d="m9 6 6 6-6 6"/>'
};

/* ---------- Liste des produits et leur état ---------- */
function products() {
 const m = MM(), S = m.S || {}, mx = S.mxprod || {}, out = new Map();
 m.foyerProducts().forEach(x => out.set(key(x.n), { k: key(x.n), name: x.n, r: x.r, src: x.src }));
 Object.entries(mx).forEach(([k, v]) => { const o = out.get(k) || { k, name: v.name, r: '', src: v.from || 'photo' }; out.set(k, { ...o, name: o.name || v.name }); });
 return [...out.values()].map(p => {
  const fp = mx[p.k], nu = MX().nutOf(p.name);
  const st = fp?.per100 && fp.ok === false ? 'check' : fp?.per100 ? 'exact' : nu ? 'avg' : 'none';
  return { ...p, fp, nu, st };
 }).sort((a, b) => a.name.localeCompare(b.name));
}
const SECT = [['check', 'À vérifier', 'Trouvés dans Open Food Facts : confirme que c’est bien ton produit.'], ['none', 'Sans valeurs', 'Pas encore de calories : touche un produit pour les trouver.'], ['avg', 'Valeurs moyennes', 'Estimées d’après le type de produit. Précise-les pour plus de justesse.'], ['exact', 'Valeurs exactes', 'Celles de l’emballage, partagées avec tout le foyer.']];

/* ---------- Vue ---------- */
let busy = null, Q = null, SHT = null;
const OPEN = new Set();
document.addEventListener('toggle', e => { const d = e.target; if (d?.dataset?.dst) d.open ? OPEN.add(d.dataset.dst) : OPEN.delete(d.dataset.dst); }, true);
function view() {
 if (!MX()?.ready()) return MX().view('jour');
 const ps = products(), n = st => ps.filter(p => p.st === st).length, todo = ps.filter(p => (p.st === 'none' || p.st === 'avg') && !p.fp?.no).length;
 let h = `<div class="card"><div class="mx-mh"><h3>Ce que vous mangez vraiment</h3></div>
 <p class="mut" style="margin-top:0">Une photo de ta commande, et l’app trouve les valeurs exactes.</p>
 <div class="mx-qa" style="margin:0"><label class="p mx-ib dr-file">${ic(I.photo)}Photo de la commande<input type="file" id="drimg" accept="image/*" multiple></label><button class="mx-ib" data-dr="paste">${ic(I.paste)}Coller le texte</button></div>
 <div id="drst" class="mx-st" role="status">${busy ? esc(busy) : ''}</div>
 <div class="mx-stats" style="margin-top:4px"><div><b>${ps.length}</b>produits du foyer</div><div><b>${n('exact')}</b>valeurs exactes</div></div>
 ${todo ? `<button class="big mx-ib" style="margin-top:12px" data-dr="${Q ? 'stop' : 'auto'}">${Q ? 'Arrêter la recherche' : `${ic(I.search)}Chercher les valeurs exactes (${todo})`}</button>` : ''}
 ${Q ? `<div class="mx-bar" style="margin-top:8px"><i class="mx-f" style="width:${Q.total ? Q.done / Q.total * 100 : 0}%"></i></div><p class="mx-fine">${Q.done}/${Q.total} · environ ${Math.max(1, Math.ceil((Q.total - Q.done) * 7 / 60))} min restantes. Open Food Facts limite les recherches : laisse l’appli ouverte.</p>` : ''}</div>`;
 SECT.forEach(([st, t, d]) => {
  const l = ps.filter(p => p.st === st); if (!l.length) return;
  h += `<details class="card tf-det"${OPEN.has(st) ? ' open' : ''} data-dst="${st}"><summary><h3>${t}</h3><span class="tf-cnt">${l.length}</span></summary><p class="mx-fine" style="margin-top:0">${d}</p>${l.map(p => row(p)).join('')}</details>`;
 });
 return h;
}
function row(p) {
 const v = p.st === 'check' || p.st === 'exact' ? p.fp.per100 : p.nu?.per100;
 if (p.st === 'check') return `<div class="dr-row"><button class="mx-fr" data-dr="open" data-k="${esc(p.k)}"><span><b>${esc(p.name)}</b><small>→ ${esc([p.fp.off?.name, p.fp.off?.brand].filter(Boolean).join(' · '))} · ${r0(v.kcal)} kcal/100 g</small></span></button>
  <button class="dr-ic ok" data-dr="ok" data-k="${esc(p.k)}" aria-label="C’est le bon produit">${ic(I.check)}</button><button class="dr-ic" data-dr="no" data-k="${esc(p.k)}" aria-label="Ce n’est pas le bon">${ic(I.x)}</button></div>`;
 return `<button class="mx-fr" data-dr="open" data-k="${esc(p.k)}"><span><b>${esc(p.name)}</b><small>${v ? `P ${r0(v.p)} · G ${r0(v.c)} · L ${r0(v.f)}${p.st === 'avg' && p.nu?.like ? ` · comme « ${esc(p.nu.like)} »` : ''}` : 'touche pour trouver ses valeurs'}${p.fp?.brand ? ' · ' + esc(p.fp.brand) : ''}</small></span><span>${v ? `${r0(v.kcal)} <small>kcal/100 g</small>` : ic(I.chev, 16)}</span></button>`;
}
function after() {}
const rerender = () => MM().rerender();
const setStatus = t => { busy = t; const e = $('#drst'); if (e) e.textContent = t || ''; };
const saveProd = (k, v) => MM().setMany({ ['mxprod.' + k]: v });

/* ---------- Photo de la commande : lecture du texte sur le téléphone (Tesseract) ---------- */
// adresses complètes : le lecteur tourne à part (worker) et doit retrouver ses fichiers
const ocrLocal = () => { const d = new URL('vendor/tesseract/', location.href).href; return { workerPath: d + 'worker.min.js', corePath: d, langPath: d, workerBlobURL: false }; };
function loadOCR() {
 if (window.Tesseract) return Promise.resolve();
 return new Promise((ok, ko) => { const s = document.createElement('script'); s.src = 'vendor/tesseract/tesseract.min.js'; s.onload = ok; s.onerror = () => ko(new Error('lecteur indisponible')); document.head.appendChild(s); });
}
async function prep(file) {
 // agrandit les captures étroites et passe en niveaux de gris : meilleure lecture
 const bmp = await createImageBitmap(file), sc = bmp.width < 1400 ? Math.min(2, 1400 / bmp.width) : 1, c = document.createElement('canvas');
 c.width = Math.round(bmp.width * sc); c.height = Math.round(bmp.height * sc);
 const x = c.getContext('2d'); x.filter = 'grayscale(1) contrast(1.25)'; x.drawImage(bmp, 0, 0, c.width, c.height);
 return c;
}
async function readPhotos(files) {
 try {
  setStatus('Préparation du lecteur (la 1re fois peut prendre 20 s)…'); await loadOCR();
  const w = await Tesseract.createWorker('fra', 1, { ...ocrLocal(), logger: m => { if (m.status === 'recognizing text') setStatus(`Lecture de la photo ${cur}/${files.length}… ${Math.round(m.progress * 100)} %`); } });
  let txt = ''; cur = 0;
  for (const f of files) { cur++; const c = await prep(f); const r = await w.recognize(c); txt += '\f\n' + r.data.text; }
  await w.terminate(); setStatus('');
  review(txt);
 } catch (e) { setStatus(''); toast('Lecture impossible : essaie « Coller le texte »'); console.error(e); }
}
let cur = 0;

/* Repère les noms de produits dans le texte d'une commande drive */
const SKIP = /total|tva|livraison|retrait|commande|panier|pay[ée]|carte|remise|economis|quantit|prix|ajout|supprim|fid[ée]lit|ticket|caisse|magasin|drive|leclerc|merci|date|heure|client|code|article|sous.?total|promo|bon d|frais|offert|mode de|€\s*\/|\/\s*kg|\/\s*l\b|^\s*x?\d+\s*$|rayon|cr[ée]neau|modifier|disponib|r[ée]capitulatif|substitu/i;
// adresses, avoirs, en-têtes et mentions du bon de commande (pas des produits)
const NOPROD = /\b(rue|avenue|av\.|bd|boulevard|chemin|all[ée]e|impasse|route|quai|lieu.?dit|parc d|zone|zac|za|zi|cedex|bp|cs)\b|\b\d{5}\b|distribution|hypermarch|supermarch|\b(sas|sarl|sa|eurl|siret|siren|rcs|naf|ape)\b|t[ée]l[ée]phone|\bt[ée]l\b|adresse|ci-dessous|ci-dessus|\bsur \d|\bpage\b|\bavoirs?\b|rembours|annul|\b(m|mme|mr|mlle)\.? [a-z]|monsieur|madame|factur|n[°o] ?\d|www|https?:|@|e-?mail|bonjour|conditions|cgv|horaire|ouvert|r[ée]f[ée]rence|\bref\b|\bean\b|signature|consigne|emballage|sac(s)? (de caisse|cabas)|points?\b|solde|montant|r[èe]glement|esp[èe]ces|rendu|net [àa] payer|[àa] payer|preparat|pr[ée]par[ée]|vendeur|op[ée]rateur|terminal|transaction|autoris|contrat|garantie|service client/i;
// mentions du bas du bon et détails sous un produit
const MENTION = /\b(origine|cat[ée]gorie|calibre|vari[ée]t[ée])\s*:|\(\s*\d+\s*produits?\s*\)|[ée]conomi|denr[ée]es|p[ée]nalit|escompte|recouvrement|r[ée]duction/i;
/* Titres de rayons du drive (« Épicerie sucrée », « Boissons », « Crèmerie (4) »…) : jamais des produits.
   Une ligne n'est ignorée que si TOUS ses mots sont des mots de rayon, pour garder « Sucre en poudre » ou « Jus d'orange ». */
const CATW = new Set(('epicerie sucree sucre sale salee boisson boissons liquide liquides cremerie produit produits laitier laitiers frais fraiche fraiches fruit fruits legume legumes '
 + 'boucherie volaille volailles charcuterie traiteur surgele surgeles poissonnerie poisson poissons viande viandes mer marée maree pain pains patisserie patisseries viennoiserie viennoiseries boulangerie '
 + 'hygiene beaute entretien droguerie bebe bebes animalerie animaux maison cuisine petit dejeuner petit-dejeuner apero aperitif aperitifs bio cave vin vins alcool alcools biere bieres '
 + 'parapharmacie sante soin soins monde saveurs conserve conserves feculent feculents condiment condiments sauce sauces cafe the thes chocolat chocolats biscuit biscuits gateau gateaux '
 + 'confiserie confiseries dessert desserts cereale cereales oeuf oeufs fromage fromages yaourt yaourts lait laits eau eaux soda sodas jus papeterie textile bazar univers rayon rayons categorie categories').split(' '));
const STOPW = /^(et|de|des|du|la|le|les|l|d|a|au|aux|en|pour|mes|vos|nos|&|article|articles|produit\(s\)|ref|refs)$/;
const isRayon = l => { const w = norm(l).replace(/\(\s*\d+\s*\)|\b\d+\b/g, ' ').split(/[^a-z0-9-]+/).filter(x => x && !STOPW.test(x)); return w.length > 0 && w.length <= 5 && w.every(x => CATW.has(x) || CATW.has(x.replace(/s$/, ''))); };
/* Bon de commande en tableau (« Désignation | Quantité | Prix unitaire | Total ») : seules les lignes avec leurs colonnes sont des produits,
   le reste (origines, titres de rayons, économies, mentions légales) est ignoré. La quantité vient de la colonne, ou du total divisé par le prix. */
const PX = '\\d{1,4}[.,]\\d{2}(?!\\d|\\s?(?:kg|g|cl|ml|l|%)(?![a-zà-ÿ]))';
const nettoie = l => l.replace(/[|_•·*]+/g, ' ').replace(/\s+/g, ' ').trim();
function ligneTableau(l) {
 const P = [...l.matchAll(new RegExp(PX, 'gi'))]; if (!P.length) return null;
 let nom, q = 0;
 const col = l.match(new RegExp(`^(.*?)\\s(\\d{1,2})\\s+(?:x\\s*)?${PX}\\s*(?:€|eur)?(?=\\s|$)`, 'i'));
 if (col) { nom = col[1]; q = +col[2]; }
 if (P.length >= 2) { const [u, t] = P.slice(-2).map(m => parseFloat(m[0].replace(',', '.'))), r = u > 0 ? t / u : 0;
  if (r >= 1 && r < 100 && Math.abs(r - Math.round(r)) < 0.01) { q = Math.round(r); if (!col) nom = l.slice(0, P.at(-2).index); } }
 if (nom == null || !q) return null;
 nom = nom.replace(/\s*(€|eur)\s*$/i, '').replace(/(\s+(promo|s{1,2}|\[\S{0,3}|[@©®○●◉°]+))+\s*$/i, '').replace(/^\d{1,2}\s*x\s+/i, '').replace(/[\s\-–:]+$/, '').trim();
 // « avant » : le nom que l'ancienne lecture gardait (quantité collée au bout), pour retirer ce doublon du placard à la réimportation
 const avant = l.replace(/\d+[.,]\d{2}\s*(€|eur)?/gi, ' ').replace(/€/g, ' ').replace(/\b(qt[ée]|qte|x)\s*:?\s*\d+\b/gi, ' ').replace(/^\d+\s*x?\s+/i, ' ').replace(/\s+/g, ' ').trim().slice(0, 80);
 return (nom.match(/[a-zà-ÿœ]/gi) || []).length >= 4 ? { t: nom, q, avant } : null;
}
function tableau(txt) {
 if (/prix\s+unitaire|d[ée]signation\s+quantit/i.test(txt)) return true;
 const L = String(txt || '').split(/\n/).map(nettoie), R = L.filter(ligneTableau).length;
 return R >= 3 && R * 2 >= L.filter(l => new RegExp(PX, 'i').test(l)).length;
}
// lignes de total et de frais : elles ont parfois quantité et prix, mais ce ne sont pas des produits
const FRAIS = /^(sous.?total|total|montant|remise|frais|livraison|consignes?|avoirs?|solde|net [àa] payer|[àa] payer|tva|(mes )?[ée]conomies|utilisation|carte bancaire|esp[èe]ces|rendu)\b|\bsacs? (cabas|de caisse)\b|fid[ée]lit|ticket e\b/i;
// à partir d'ici (jusqu'à la fin de la photo), une ligne à un seul prix n'est plus un produit : détail des économies et des gains
const FIN = /total de la commande|mes [ée]conomies|d[ée]tail de (mes|vos)/i;
/* Produits lus dans le texte d'une commande : [{ t: nom, q: quantité }]. Les photos sont séparées par « \f » :
   le même nom deux fois sur une photo s'additionne, sur deux photos c'est la même ligne revue (captures qui se chevauchent). */
function produits(txt, table = tableau(txt)) {
 const tout = new Map(); let fini = false;
 String(txt || '').split('\f').forEach(photo => {
  const out = [];
  photo.split(/\n/).map(nettoie).filter(Boolean).forEach(l => {
   if (FIN.test(l)) { fini = true; return; }
   if (/d[ée]signation|prix\s+unitaire/i.test(l)) { fini = false; return; }
   const row = ligneTableau(l);
   if (row) { if (row.t.length <= 90 && !FRAIS.test(row.t)) out.push(row); return; }
   // sur un tableau, une ligne sans prix est un détail ou un titre ; avec un seul prix, une colonne a été mal lue
   if (table && (fini || !new RegExp(PX, 'i').test(l))) return;
   const m = l.match(/^(\d{1,2})\s*x\s+|\bqt[ée]\s*:?\s*(\d{1,2})\b/i), q = +(m?.[1] || m?.[2] || 1) || 1;
   const t = l.replace(/\d+[.,]\d{2}\s*(€|eur)?/gi, ' ').replace(/€/g, ' ').replace(/\b(qt[ée]|qte|x)\s*:?\s*\d+\b/gi, ' ').replace(/^\d+\s*x?\s+/i, ' ').replace(/\s+/g, ' ').trim();
   const letters = (t.match(/[a-zà-ÿœ]/gi) || []).length, words = t.split(' ').filter(w => /[a-zà-ÿ]{2,}/i.test(w)).length;
   if (letters < 6 || words < 2 || SKIP.test(t) || NOPROD.test(l) || MENTION.test(l) || FRAIS.test(t) || isRayon(t) || t.length > 90) return;
   out.push({ t, q });
  });
  // fusionne une ligne coupée (nom sur 2 lignes) quand la suivante commence en minuscule
  const merged = []; out.forEach(x => { if (!table && merged.length && /^[a-zà-ÿ]/.test(x.t) && merged.at(-1).t.length < 45) merged.at(-1).t += ' ' + x.t; else merged.push({ ...x }); });
  const vus = new Map(); merged.forEach(x => { const y = vus.get(x.t); if (y) y.q += x.q; else vus.set(x.t, x); });
  vus.forEach((x, t) => { const y = tout.get(t); if (!y) tout.set(t, x); else y.q = Math.max(y.q, x.q); });
 });
 return [...tout.values()];
}
const parseOrder = (txt, table) => produits(txt, table).map(x => x.t);
function bestKnown(t, ps) {
 const W = s => norm(s).split(' ').filter(w => w.length >= 3 && !/^\d/.test(w)).map(w => w.replace(/s$/, ''));
 const a = W(t); if (!a.length) return null; let best = null, bs = 0;
 ps.forEach(p => { const b = W(p.name); if (!b.length) return; const near = (x, y) => x === y || (x.length > 4 && y.startsWith(x)) || (y.length > 4 && x.startsWith(y));
  const ov = a.filter(x => b.some(y => near(x, y))).length, sc = ov / new Set([...a, ...b]).size; if (sc > bs) { bs = sc; best = p; } });
 return bs >= 0.75 ? best : null; // « Chips nature » ne doit pas prendre le nom de « Chips barbecue »
}
function review(txt) {
 const ps = products(), items = produits(txt).map(({ t, q, avant }) => { const fam = window.RP?.famille?.(t) || null, nf = fam === 'Hygiène et entretien', k = nf ? null : bestKnown(t, ps.filter(p => !avant || p.k !== key(avant))); return { t: k ? k.name : t, q, avant, known: !!k, nf, bois: fam === 'Boissons', raw: t, on: true }; });
 if (!items.length) return toast('Aucun produit repéré : essaie une capture plus nette, ou « Coller le texte »');
 openSheet({ mode: 'review', items });
}

/* ---------- Recherche des valeurs exactes (Open Food Facts, limitée à ~10 recherches/min) ---------- */
const clean = n => String(n).replace(/\d+\s*x\s*\d+([.,]\d+)?\s*(g|kg|ml|cl|l)\b/gi, ' ').replace(/\d+([.,]\d+)?\s*(g|kg|ml|cl|l|gr)\b/gi, ' ').replace(/\bx\s*\d+\b/gi, ' ').replace(/\s+/g, ' ').trim();
function score(prod, f) {
 const W = s => norm(s).split(' ').filter(w => w.length >= 3).map(w => w.replace(/s$/, ''));
 const a = W(clean(prod)), b = W(f.name + ' ' + (f.brand || '')); if (!a.length || !b.length) return 0;
 const ov = a.filter(x => b.some(y => x === y || (x.length > 4 && y.startsWith(x)) || (y.length > 4 && x.startsWith(y)))).length;
 return ov / a.length * 0.8 + ov / new Set([...a, ...b]).size * 0.2;
}
async function findExact(p) {
 // nom du drive avec abréviations développées (« YT NAT » → « yaourt nature »), puis sans les mots en trop si rien ne ressort
 const M = window.MATCH, full = M ? M.expand(clean(p.name)) : clean(p.name), core = M ? M.clean(p.name).slice(0, 3).join(' ') : '';
 for (const q of [...new Set([full, core].filter(x => x && x.length >= 3))]) {
  const r = await MX().offSearch(q); if (!r.length) continue;
  const best = r.map(f => ({ f, s: Math.max(score(p.name, f), score(q, f)) })).sort((a, b) => b.s - a.s)[0];
  if (best && best.s >= 0.55) return best.f;
 }
 return null;
}
const toProd = (p, f, ok, src) => ({ name: p.name, brand: f.brand || '', per100: { ...f.per100 }, serving: f.serving || 0, servingLabel: f.servingLabel || '', barcode: f.barcode || '', off: { name: f.name, brand: f.brand || '', code: f.barcode || '' }, ok, src, at: new Date().toISOString().slice(0, 10) });
async function auto() {
 const list = products().filter(p => (p.st === 'none' || p.st === 'avg') && !p.fp?.no); if (!list.length) return toast('Rien à chercher : touche un produit pour le préciser');
 Q = { total: list.length, done: 0, found: 0, stop: false }; rerender();
 for (const p of list) {
  if (Q.stop) break;
  const t0 = Date.now();
  try { const f = await findExact(p); if (f) { Q.found++; await saveProd(p.k, toProd(p, f, false, 'auto')); } } catch (e) { if (/429|limite|Recherche indisponible/.test(e.message)) { await new Promise(r => setTimeout(r, 30000)); } }
  Q.done++; if (MM().S && $('#drst')) rerender();
  const wait = 6500 - (Date.now() - t0); if (wait > 0 && Q.done < Q.total) await new Promise(r => setTimeout(r, wait));
 }
 const f = Q.found; Q = null; rerender(); toast(f ? `${f} produit${f > 1 ? 's' : ''} trouvé${f > 1 ? 's' : ''} : vérifie-les dans « À vérifier »` : 'Aucun produit trouvé automatiquement');
}

/* ---------- Feuilles ---------- */
document.head.insertAdjacentHTML('beforeend', `<style>
#drm{position:fixed;inset:0;background:rgba(0,0,0,.3);display:none;align-items:flex-end;justify-content:center;z-index:11}#drm.on{display:flex}
#drm .sheet{min-height:40vh}
.dr-file{position:relative;overflow:hidden}.dr-file input{position:absolute;inset:0;opacity:0;font-size:0}
.dr-row{display:flex;align-items:center;gap:6px;border-bottom:.5px solid var(--bd)}.dr-row .mx-fr{flex:1;min-width:0;border:0}.dr-row .mx-fr b,.dr-row .mx-fr small{white-space:normal;overflow-wrap:anywhere}
.dr-ic{width:38px;height:38px;padding:0;border-radius:50%;display:grid;place-items:center;flex:none;color:var(--mut)}.dr-ic.ok{color:#34C759}
.dr-it{display:flex;align-items:center;gap:10px;padding:8px 0;border-bottom:.5px solid var(--bd)}.dr-it input[type=text]{flex:1;min-width:0;font-size:var(--t-m);padding:8px 10px}
.dr-it input.dr-q[type=text]{flex:none;width:3.4em;text-align:center;padding:8px 4px}
.dr-it input[type=checkbox]{width:22px;height:22px;flex:none}.dr-tag{font-size:var(--t-xs);color:var(--mut);white-space:nowrap}
.dr-cand{display:flex;justify-content:space-between;gap:10px;width:100%;text-align:left;background:none;border-radius:0;border-bottom:.5px solid var(--bd);padding:10px 2px;color:var(--txt)}
.dr-cand span:first-child{display:flex;flex-direction:column;min-width:0}.dr-cand small{color:var(--mut);font-size:var(--t-s)}
nav .lm-scan b{color:var(--pri)}
</style>`);
document.body.insertAdjacentHTML('beforeend', '<div id="drm" role="dialog" aria-modal="true"><div class="sheet" id="drs"></div></div>');
const head = t => `<div class="mx-sh"><h3>${t}</h3><button class="mx-x" data-dr="close" aria-label="Fermer"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>`;
function openSheet(s) { SHT = s; draw(); $('#drm').classList.add('on'); document.body.style.overflow = 'hidden'; }
function closeSheet() { SHT = null; $('#drm').classList.remove('on'); document.body.style.overflow = ''; }
function draw() {
 const s = $('#drs'); if (!SHT) return;
 if (SHT.mode === 'paste') s.innerHTML = head('Coller la commande') + `<p class="mut" style="margin-top:-4px">Astuce iPhone : ouvre la capture d’écran, appuie longuement sur le texte, « Tout sélectionner », « Copier », puis colle ici. Ou copie la liste depuis l’appli du drive.</p>
  <textarea id="drtxt" rows="9" placeholder="Filet de poulet Le Gaulois 720g&#10;Skyr nature 4x150g&#10;…" style="width:100%"></textarea><div class="bar"><button class="p" data-dr="parse">Repérer les produits</button></div>`;
 else if (SHT.mode === 'review') {
  const n = SHT.items.filter(x => x.on).length;
  s.innerHTML = head('Produits repérés') + `<p class="mut" style="margin-top:-4px">Vérifie les noms et les quantités, décoche ce que tu ne veux pas ranger.</p>
  <div>${SHT.items.map((x, i) => `<div class="dr-it"><input type="checkbox" data-ri="${i}" ${x.on ? 'checked' : ''} aria-label="Garder"><input type="text" data-rt="${i}" value="${esc(x.t)}" aria-label="Nom du produit"><span class="dr-tag" aria-hidden="true">×</span><input class="dr-q" type="text" inputmode="numeric" data-rq="${i}" value="${esc(x.q)}" aria-label="Quantité de ${esc(x.t)}"></div>`).join('')}</div>
  <div class="bar"><button class="p" data-dr="import">Ajouter ${n} produit${n > 1 ? 's' : ''}</button></div>`;
 }
 else if (SHT.mode === 'prod') {
  const p = products().find(x => x.k === SHT.k) || { k: SHT.k, name: SHT.name || '' }, v = p.fp?.per100 || p.nu?.per100;
  s.innerHTML = head(esc(p.name)) + `<p class="mut" style="margin-top:-4px">${p.st === 'exact' ? 'Valeurs exactes' + (p.fp.src === 'moi' ? ' (saisies)' : ' (Open Food Facts)') : p.st === 'check' ? 'À vérifier' : p.st === 'avg' ? 'Valeurs moyennes du type de produit' : 'Pas encore de valeurs'}${v ? ` · ${r0(v.kcal)} kcal · P ${r0(v.p)} · G ${r0(v.c)} · L ${r0(v.f)} pour 100 g` : ''}</p>
  <div class="row"><input id="drq" type="search" value="${esc(clean(p.name))}" autocomplete="off"><button class="p mx-ib" data-dr="search">${ic(I.search, 16)}Chercher</button></div>
  <div id="drres">${SHT.res ? cands(SHT.res) : ''}</div>
  <div class="row" style="margin-top:10px"><input id="drean" inputmode="numeric" placeholder="Ou le code-barres (chiffres)" autocomplete="off"><button data-dr="ean">Chercher</button></div>
  <details style="margin-top:12px"><summary class="mut">Saisir les valeurs de l’étiquette</summary>
  <form id="drf" class="mx-form" style="margin-top:8px"><label>Énergie (kcal)<input name="kcal" inputmode="decimal" value="${v ? r0(v.kcal) : ''}"></label><label>Protéines (g)<input name="p" inputmode="decimal" value="${v ? v.p : ''}"></label><label>Glucides (g)<input name="c" inputmode="decimal" value="${v ? v.c : ''}"></label><label>Lipides (g)<input name="f" inputmode="decimal" value="${v ? v.f : ''}"></label><button class="p w" type="submit">Enregistrer pour le foyer</button></form></details>
  ${p.fp ? '<button class="big tf-dang" data-dr="reset" style="margin-top:12px">Revenir aux valeurs moyennes</button>' : ''}`;
 }
}
const cands = r => r.length ? r.slice(0, 12).map((f, i) => `<button class="dr-cand" data-dr="pick" data-i="${i}"><span><b>${esc(f.name)}</b><small>${esc(f.brand || '')}</small></span><span>${r0(f.per100.kcal)} <small>kcal/100 g</small></span></button>`).join('') : '<p class="mut">Rien trouvé : essaie moins de mots, ou le code-barres.</p>';

document.addEventListener('click', async e => {
 if (e.target.id === 'drm') return closeSheet();
 if ((e.target.id === 'drimg' || e.target.closest?.('[data-dr=paste]')) && window.AB && !AB.gate('drive')) { e.preventDefault(); return; }
 const b = e.target.closest('[data-dr]'); if (!b) return;
 const a = b.dataset.dr, k = b.dataset.k;
 if (a === 'close') closeSheet();
 else if (a === 'paste') openSheet({ mode: 'paste' });
 else if (a === 'parse') { const t = $('#drtxt').value; closeSheet(); review(t); }
 else if (a === 'import') {
  const items = SHT.items.filter(x => x.on && x.t.trim()); if (!items.length) return closeSheet();
  const ps = products(), u = {};
  let np = 0, nr = 0;
  const range = {}; let retires = 0;
  items.forEach(x => { const t = x.t.trim().slice(0, 80), q = Math.min(99, Math.max(1, parseInt(x.q, 10) || 1)); x.q = q;
   // tout ce qui est commandé part au placard, dans la bonne zone (frigo, congélo, placard, boissons, hygiène) ; les aliments gardent aussi leurs valeurs nutritionnelles
   if (window.RP?.stockAdd) {
    // deux lignes qui tombent sur le même article s'additionnent
    for (const [p, v] of Object.entries(RP.stockAdd(t, x.nf ? 'hygiene' : x.bois ? 'boissons' : RP.stockGuess(t), q))) { if (range[p]) range[p].g += q; else range[p] = u[p] = v; }
    // ancienne lecture du même bon : la quantité était restée collée au nom (« … 1,5L 6 »), on retire ce doublon et son produit connu
    if (x.avant && key(x.avant) !== key(t)) {
     const p = Object.keys(RP.stockAdd(x.avant, 'placard'))[0], old = MM().S?.mxst?.[p.slice(5)];
     if (!range[p] && old?.u && old.n === x.avant) { u[p] = undefined; retires++; }
     const kv = key(x.avant), pv = MM().S?.mxprod?.[kv]; if (pv && pv.from === 'photo' && !pv.per100) u['mxprod.' + kv] = undefined;
    }
    nr++; }
   if (x.nf) return;
   const kk = key(x.t); if (!ps.some(p => p.k === kk) && !MM().S?.mxprod?.[kk]) { u['mxprod.' + kk] = { name: t, from: 'photo', at: new Date().toISOString().slice(0, 10) }; np++; } });
  if (window.RP?.histoAdd) Object.assign(u, RP.histoAdd(items.map(x => ({ n: x.t.trim(), q: x.q > 1 ? String(x.q) : '' })), 'drive')); // mémorisé pour « Mes habituels »
  if (Object.keys(u).length) MM().setMany(u); // appliqué tout de suite ici, envoyé au serveur ensuite (pas d’attente)
  closeSheet(); rerender(); toast(`${np} nouveau${np > 1 ? 'x' : ''} produit${np > 1 ? 's' : ''} ajouté${np > 1 ? 's' : ''}${nr ? `, ${nr} rangé${nr > 1 ? 's' : ''} au placard (frigo, congélo, placard…)` : ''}${retires ? `, ${retires} ancien${retires > 1 ? 's' : ''} doublon${retires > 1 ? 's' : ''} mal lu${retires > 1 ? 's' : ''} remplacé${retires > 1 ? 's' : ''}` : ''}.${np ? ' Lance « Chercher les valeurs exactes ».' : ''}`);
 }
 else if (a === 'auto') auto();
 else if (a === 'stop') { if (Q) Q.stop = true; }
 else if (a === 'ok') { const fp = MM().S.mxprod[k]; saveProd(k, { ...fp, ok: true }); toast('Validé pour tout le foyer'); }
 else if (a === 'no') { const fp = MM().S.mxprod[k]; saveProd(k, { name: fp.name, ...(fp.from ? { from: fp.from } : {}), at: fp.at || '', no: true }); toast('Écarté : touche le produit pour chercher le bon'); }
 else if (a === 'open') openSheet({ mode: 'prod', k });
 else if (a === 'search') {
  const q = $('#drq').value.trim(); if (!q) return window.MM?.toast?.('Écris le produit à chercher'); $('#drres').innerHTML = '<p class="mut">Recherche…</p>';
  try { SHT.res = await MX().offSearch(q); } catch (err) { SHT.res = null; $('#drres').innerHTML = '<p class="mut">Open Food Facts ne répond pas, réessaie dans une minute.</p>'; return; }
  const p = products().find(x => x.k === SHT.k); if (p) SHT.res.sort((x, y) => score(p.name, y) - score(p.name, x)); $('#drres').innerHTML = cands(SHT.res);
 }
 else if (a === 'pick') { const f = SHT.res[+b.dataset.i], p = products().find(x => x.k === SHT.k); await saveProd(SHT.k, toProd(p, f, true, 'off')); closeSheet(); toast('Valeurs exactes enregistrées pour le foyer'); }
 else if (a === 'ean') {
  const c = ($('#drean').value || '').replace(/\D/g, ''); if (c.length < 8) return toast('Code-barres incomplet');
  try { const f = await MX().offProduct(c); if (!f || f.missing) return toast('Produit inconnu d’Open Food Facts : saisis les valeurs'); const p = products().find(x => x.k === SHT.k); await saveProd(SHT.k, toProd(p, f, true, 'off')); closeSheet(); toast('Valeurs exactes enregistrées pour le foyer'); }
  catch (err) { toast('Open Food Facts ne répond pas'); }
 }
 else if (a === 'reset') { const fp = MM().S.mxprod[SHT.k]; await saveProd(SHT.k, fp?.from ? { name: fp.name, from: fp.from, at: fp.at } : undefined); closeSheet(); }
});
document.addEventListener('change', e => {
 if (e.target.id === 'drimg' && e.target.files.length) { const fs = [...e.target.files]; e.target.value = ''; readPhotos(fs); }
 if (e.target.dataset?.ri != null && SHT?.mode === 'review') { SHT.items[+e.target.dataset.ri].on = e.target.checked; const n = SHT.items.filter(x => x.on).length; const bt = document.querySelector('[data-dr="import"]'); if (bt) bt.textContent = `Ajouter ${n} produit${n > 1 ? 's' : ''}`; }
});
document.addEventListener('input', e => { if (e.target.dataset?.rt != null && SHT?.mode === 'review') SHT.items[+e.target.dataset.rt].t = e.target.value; if (e.target.dataset?.rq != null && SHT?.mode === 'review') SHT.items[+e.target.dataset.rq].q = e.target.value; });
document.addEventListener('submit', async e => {
 if (e.target.id !== 'drf') return; e.preventDefault();
 const fd = Object.fromEntries(new FormData(e.target)), p = products().find(x => x.k === SHT.k), P = num(fd.p), C = num(fd.c), F = num(fd.f); let kcal = num(fd.kcal); if (!kcal) kcal = Math.round(P * 4 + C * 4 + F * 9);
 if (!kcal) return toast('Indique au moins les calories');
 await saveProd(SHT.k, { name: p.name, per100: { kcal, p: P, c: C, f: F }, ok: true, src: 'moi', at: new Date().toISOString().slice(0, 10) }); closeSheet(); toast('Valeurs enregistrées pour le foyer');
});
document.addEventListener('keydown', e => { if (e.key === 'Escape' && SHT) closeSheet(); if (e.key === 'Enter' && e.target.id === 'drq') document.querySelector('[data-dr="search"]')?.click(); });

window.DR = { view, after, parseOrder, produits, tableau, review };
})();
