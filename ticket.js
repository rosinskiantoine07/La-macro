/* Toque & Forme — Vérifier la liste avec le ticket du drive
   Une photo (ou capture) du bon de commande du drive : l'app lit le texte sur le téléphone,
   coche dans la liste ce qui a été commandé et montre ce qui manque (oublié, indisponible ou non livré).
   Rien n'est coché tant qu'on n'a pas validé, et « Annuler » remet la liste comme avant. */
(() => {
'use strict';
const $ = s => document.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const MM = () => window.MM, RP = () => window.RP;
const svg = (d, s = 20) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const IC = {
 tk: '<path d="M6 3.5h12v17l-2-1.3-2 1.3-2-1.3-2 1.3-2-1.3-2 1.3z"/><path d="M9 8h6M9 11.5h6M9 15h3.5"/>',
 cam: '<path d="M4 8.5A1.5 1.5 0 0 1 5.5 7h2.2l1.5-2h5.6l1.5 2h2.2A1.5 1.5 0 0 1 20 8.5v9a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 17.5z"/><circle cx="12" cy="13" r="3.5"/>',
 check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>', x: '<path d="M6 6l12 12M18 6 6 18"/>', share: '<path d="M12 4v11M8 8l4-4 4 4"/><path d="M5 13v6h14v-6"/>', chev: '<path d="m9 6 6 6-6 6"/>'
};

/* ---------- Lecture du ticket ---------- */
const N = t => String(t || '').toLowerCase().replace(/œ/g, 'oe').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
// produit marqué absent sur la ligne même, ou titre d'une partie « produits indisponibles / non livrés / manquants »
const ABS = /indisponible|non disponible|plus disponible|rupture|non livr|pas livr|non fourni|manquant|non servi|non pr[ée]par/;
const ABS_HEAD = /^(produits?|articles?)?\s*(indisponibles?|non (disponibles?|livr[ée]s?|fournis?|servis?)|manquants?|en rupture)\b/;
const HEAD_END = /^(produits?|articles?)\s+(livr|command|pr[ée]par|disponib|retir)|^(total|sous.?total|montant|r[ée]capitulatif|votre commande|ma commande)/;
const SUBST = /remplac|substitu/;
function lignes(txt) {
 const out = []; let abs = false;
 String(txt || '').split(/\n/).forEach(raw => {
  const l = raw.replace(/[|_•·*]+/g, ' ').replace(/\s+/g, ' ').trim(); if (!l) return; const n = N(l);
  const nn = n.replace(/[^a-z ]/g, ' ').replace(/\s+/g, ' ').trim();
  if (ABS_HEAD.test(nn)) {
   // « Produits indisponibles : » ouvre une partie ; « Indisponible » seul sous un produit ne concerne que ce produit
   if (/produit|article/.test(nn) || /:\s*$/.test(l) || nn.split(' ').length >= 3) abs = true; else if (out.length) out[out.length - 1].abs = true;
   return;
  }
  if (HEAD_END.test(n)) abs = false;
  const marque = ABS.test(n), sub = SUBST.test(n);
  // le mot « indisponible » est retiré avant de repérer le produit (sinon la ligne serait écartée comme une mention du drive)
  const propre = l.replace(/\(?\s*(produit\s+)?(indisponible|non disponible|plus disponible|en rupture( de stock)?|rupture|non livr[ée]e?s?|pas livr[ée]e?s?|non fourni|manquant|remplac[ée]e?s? par.*|substitu[ée]e?s? par.*)\s*\)?/gi, ' ');
  const ps = window.DR?.parseOrder ? window.DR.parseOrder(propre) : [propre];
  ps.forEach(t => out.push({ t, abs: abs || marque, sub }));
 });
 // un nom coupé sur deux lignes : la 2e ligne en minuscules est recollée par parseOrder seulement dans un même bloc, on le refait ici
 return out.filter((x, i, a) => a.findIndex(y => y.t === x.t) === i);
}

/* ---------- Correspondance liste ↔ ticket ---------- */
const STATE = /^(cuit|cuite|cru|crue|egoutte|seche|sec|frais|fraiche|halal)$/;
// mots qui précisent sans dire le produit : comptent moitié (« blanc » de poulet = « filet » de poulet)
const DOUX = /^(blanc|filet|escalope|morceau|tranche|nature|entier|demi|ecreme|moyen|gros|petit|grand|long|rouge|vert|jaune|noir|doux|fort|fine|fin|extra|surgele|concasse|pele|coupe|emince|rape|hache|moulu|poudre|liquide|epais|semi)$/;
const sing = w => w.length > 3 ? w.replace(/eaux$/, 'eau').replace(/aux$/, 'al').replace(/[sx]$/, '') : w;
const lev1 = (a, b) => { if (Math.abs(a.length - b.length) > 1) return false; let i = 0, j = 0, e = 0;
 while (i < a.length && j < b.length) { if (a[i] === b[j]) { i++; j++; continue; } if (++e > 1) return false; if (a.length > b.length) i++; else if (b.length > a.length) j++; else { i++; j++; } }
 return e + (a.length - i) + (b.length - j) <= 1; };
const near = (q, c) => q === c || (c.length >= 4 && q.length >= 4 && (q.startsWith(c) || c.startsWith(q)) && Math.min(q.length, c.length) >= Math.max(q.length, c.length) * 0.6) || (q.length >= 5 && c.length >= 5 && lev1(q, c));
const mots = t => { const M = window.MATCH; const w = M ? M.clean(t) : N(t).split(/[^a-z0-9]+/).filter(x => x.length > 1 && !/^\d/.test(x)); return [...new Set(w.map(sing).filter(x => x.length > 1))]; };
/* Note de 0 à 1 : part du nom de l'article retrouvée dans la ligne du ticket (au moins un mot « fort » obligatoire) */
function note(item, ligne) {
 const a = item.filter(w => !STATE.test(w)); if (!a.length) return 0;
 let tot = 0, got = 0, fort = false;
 a.forEach(w => { const p = DOUX.test(w) ? 0.5 : 1, hit = ligne.some(c => near(w, c)); tot += p; if (hit) { got += p; if (p === 1) fort = true; } });
 return fort ? got / tot : 0;
}
/* Pour chaque article encore à acheter : la ligne du ticket qui lui ressemble le plus */
function comparer(items, L) {
 const lw = L.map(x => ({ ...x, w: mots(x.t), pris: 0 }));
 const res = items.map(it => {
  const w = mots(it.n.replace(/ halal$/, '')); let best = null, bs = 0;
  lw.forEach((l, i) => { const s = note(w, l.w); if (s > bs + 1e-9 || (Math.abs(s - bs) < 1e-9 && best != null && lw[best].abs && !l.abs)) { bs = s; best = i; } });
  const l = bs >= 0.6 ? lw[best] : null; if (l) l.pris++;
  const etat = !l ? 'manque' : l.abs ? 'indispo' : 'ok';
  return { k: it.k, n: it.n, q: it.q, etat, sur: bs >= 0.99, ligne: l?.t || '', on: etat === 'ok' };
 });
 const plus = lw.filter(l => !l.pris && !l.abs).map(l => l.t);
 return { res, plus };
}

/* ---------- Feuille ---------- */
let TK = null, lastFocus = null;
const aAcheter = () => (RP()?.liste?.().items || []).filter(x => !x.ok);
function ouvrir() {
 if (!aAcheter().length) return MM()?.toast?.('Ta liste est vide : rien à vérifier');
 TK = { step: 'photo', msg: '' }; lastFocus = document.activeElement;
 document.body.insertAdjacentHTML('beforeend', `<div id="tkm" style="position:fixed;inset:0;z-index:30;display:flex;align-items:flex-end;justify-content:center;background:rgba(23,33,28,.32)"><div class="sheet tf-tk" role="dialog" aria-modal="true" aria-labelledby="tkmt"></div></div>`);
 dessiner(); $('#tkm [data-tk=close]')?.focus();
}
function fermer() { clearTimeout(TK?.t); libere(); TK = null; $('#tkm')?.remove(); lastFocus?.focus?.(); }
const haut = t => `<div class="row" style="justify-content:space-between;align-items:center"><h3 id="tkmt" style="margin:0">${t}</h3><button class="s" data-tk="close">Fermer</button></div>`;
function dessiner() {
 const s = $('#tkm .sheet'); if (!s || !TK) return; const y = s.scrollTop;
 if (TK.step === 'coche') {
  const ok = TK.res.filter(x => x.on), P = ok.slice(0, 14), pas = Math.min(130, 1000 / P.length);
  s.innerHTML = haut('Ta commande') + SCAN.cadre(TK.img, 1) + `<p class="tf-tkread" role="status">${ok.length} article${ok.length > 1 ? 's' : ''} retrouvé${ok.length > 1 ? 's' : ''}</p><ul class="tf-tkvol" aria-hidden="true">${P.map((x, i) => `<li style="--d:${Math.round(i * pas)}ms"><span class="tf-tkc">${svg(IC.check, 14)}</span>${esc(x.n)}</li>`).join('')}${ok.length > P.length ? `<li style="--d:${Math.round(P.length * pas)}ms">+ ${ok.length - P.length}</li>` : ''}</ul>`;
 } else if (TK.step === 'photo' || TK.step === 'lecture') {
  const n = aAcheter().length;
  s.innerHTML = haut('Vérifier avec le ticket') + `<p class="mut" style="margin:6px 0 14px;font-size:var(--t-s)">Prends en photo ton ticket de caisse ou le bon de commande de ton drive, ou fais une capture d’écran de la commande. L’app coche ce que tu as reçu parmi tes ${n} article${n > 1 ? 's' : ''} et te dit ce qui manque.</p>
  ${TK.step === 'lecture' && TK.img ? SCAN.cadre(TK.img) : `<ol class="tf-tkhow"><li>Photo bien à plat, tout le texte visible</li><li>Plusieurs photos si le ticket est long</li><li>Tu vérifies avant que rien ne soit coché</li></ol>`}
  ${TK.step === 'lecture' ? `<div class="tf-tkread" role="status">${esc(TK.msg || 'Lecture…')}</div>`
   : `<label class="p big tf-tkfile">${svg(IC.cam)} Prendre ou choisir les photos<input type="file" id="tkimg" accept="image/*" multiple></label>
  ${TK.msg ? `<p class="tf-tkerr" role="alert">${esc(TK.msg)}</p>` : ''}
  <details class="tf-tkpaste"><summary>Ou coller le texte de la commande</summary><textarea id="tktxt" rows="6" placeholder="Filet de poulet Le Gaulois 720g&#10;Riz basmati 1 kg&#10;…"></textarea><button class="big" data-tk="txt">Vérifier ce texte</button></details>`}
  <p class="mut" style="margin:14px 0 0;font-size:var(--t-xs)">La photo est lue sur ton téléphone : elle n’est envoyée nulle part et n’est pas gardée.</p>`;
 } else {
  const R = TK.res, ok = R.filter(x => x.on), man = R.filter(x => x.etat !== 'ok'), trouv = R.filter(x => x.etat === 'ok');
  const ligne = (x, i) => `<li class="tf-tkr ${x.on ? 'on' : ''}"><button data-tk="t" data-i="${i}" aria-pressed="${x.on}"><span class="tf-tkc">${x.on ? svg(IC.check, 16) : ''}</span><span class="grow"><b>${esc(x.n)}</b>${x.q ? ` <small class="mut">${esc(x.q)}</small>` : ''}<small class="tf-tkl">${x.etat === 'ok' ? `${x.sur ? 'Sur le ticket' : 'Proche sur le ticket'} : ${esc(x.ligne)}` : x.etat === 'indispo' ? `Indisponible sur le ticket : ${esc(x.ligne)}` : 'Pas trouvé sur le ticket'}${x.on && x.etat !== 'ok' ? ' · coché quand même' : ''}</small></span></button></li>`;
  s.innerHTML = haut('Ta commande') + `<div class="tf-tksum"><b>${trouv.length} sur ${R.length}</b><span>${man.length ? `de ta liste dans la commande · ${man.length} manquant${man.length > 1 ? 's' : ''}` : 'de ta liste dans la commande : rien ne manque'}</span><div class="mx-bar"><i class="mx-f" style="width:${R.length ? trouv.length / R.length * 100 : 0}%"></i></div></div>
  ${man.length ? `<section class="tf-tksec tf-tkman"><h4>Il manque</h4><p class="mut">Ils restent sur ta liste. Touche un article si tu l’as quand même.</p><ul class="tf-list">${R.map((x, i) => x.etat !== 'ok' ? ligne(x, i) : '').join('')}</ul>
   <button class="tf-implnk" data-tk="share">${svg(IC.share, 16)} Envoyer les manquants</button></section>` : ''}
  ${trouv.length ? `<details class="tf-tksec"${trouv.length <= 8 || !man.length ? ' open' : ''}><summary><h4>Dans ta commande · ${trouv.length}</h4></summary><p class="mut">Touche un article pour ne pas le cocher (s’il a été mal reconnu).</p><ul class="tf-list">${R.map((x, i) => x.etat === 'ok' ? ligne(x, i) : '').join('')}</ul></details>` : ''}
  ${TK.plus.length ? `<details class="tf-tksec"><summary><h4>En plus sur le ticket · ${TK.plus.length}</h4></summary><p class="mut">Pas sur ta liste : rien à faire, c’est pour info.</p><ul class="tf-tkplus">${TK.plus.map(t => `<li>${esc(t)}</li>`).join('')}</ul></details>` : ''}
  ${TK.total ? `<p class="mut tf-tktot" role="status">Total lu sur le ticket : <b>${String(TK.total).replace('.', ',')} €</b> · il sera noté dans ton budget courses.</p>` : ''}
  <div class="tf-trib"><button class="p big" data-tk="ok"${ok.length ? '' : ' disabled'}>${svg(IC.check)} ${ok.length ? `Cocher ${ok.length} article${ok.length > 1 ? 's' : ''} reçu${ok.length > 1 ? 's' : ''}` : 'Rien à cocher'}</button><button class="tf-implnk" data-tk="again">Reprendre une photo</button></div>`;
 }
 s.scrollTop = y;
}
/* Total payé lu sur le ticket : la plus grande somme sur une ligne « total / montant / à payer » (0 si rien de sûr) */
function total(txt) {
 let best = 0;
 String(txt || '').split(/\n/).forEach(l => { if (!/total|montant|a payer|à payer|net a payer/i.test(N(l)) || /sous.?total|economi|remise|fidelit|tva/i.test(N(l))) return;
  (l.replace(/\s(?=\d{2}\b)/g, ' ').match(/\d{1,4}\s?[,.]\s?\d{2}(?!\d)/g) || []).forEach(m => { const v = parseFloat(m.replace(/\s/g, '').replace(',', '.')); if (v > best && v < 2000) best = v; }); });
 return best;
}
function resultat() { libere(); TK.step = 'res'; dessiner(); $('#tkm .sheet').scrollTop = 0; $('#tkm .mx-bar')?.classList.add('tf-tkbar'); }
/* La photo n'est montrée que le temps de la lecture, puis oubliée */
function libere() { if (TK?.img) { URL.revokeObjectURL(TK.img); TK.img = ''; } }
function analyser(txt) {
 const L = lignes(txt), items = aAcheter();
 if (!L.length) { libere(); TK.step = 'photo'; TK.msg = 'Aucun produit lu sur cette photo. Essaie plus près, bien à plat et sans reflet, ou colle le texte.'; return dessiner(); }
 const { res, plus } = comparer(items, L);
 TK.res = res; TK.plus = plus; TK.lu = L.length; TK.total = total(txt); window.FB?.go?.('scan');
 // Après une photo : les articles retrouvés se cochent un à un (moins de 2 s, un toucher passe), puis le détail. Rien n'est coché dans la liste avant validation.
 const n = Math.min(14, res.filter(x => x.on).length), T = TK;
 if (T.img && n && !SCAN.calme()) { T.step = 'coche'; const suite = () => { clearTimeout(T.t); if (TK === T && T.step === 'coche') resultat(); }; T.t = setTimeout(suite, Math.min(130 * n, 1000) + 900); dessiner(); $('#tkm .sheet').scrollTop = 0; $('#tkm .sheet').addEventListener('click', e => { if (!e.target.closest('[data-tk]')) suite(); }); return; }
 resultat();
}
async function lire(files) {
 libere(); try { if (window.SCAN) TK.img = URL.createObjectURL(files[0]); } catch (e) {}
 TK.step = 'lecture'; TK.msg = 'Préparation du lecteur (la 1re fois peut prendre 20 s)…'; dessiner();
 const step = t => { if (!TK) return; TK.msg = t; const e = $('#tkm .tf-tkread'); if (e) e.textContent = t; };
 try { const t = await window.RI.ocr(files, step); if (!TK) return; analyser(t || ''); }
 catch (er) { console.error(er); if (!TK) return; libere(); TK.step = 'photo'; TK.msg = 'Lecture impossible pour le moment. Vérifie ta connexion (la 1re fois seulement) ou colle le texte.'; dessiner(); }
}
function valider() {
 const lc = RP()?.liste?.(); if (!lc) return; const key = lc.pr.key, o = {}, avant = {};
 TK.res.filter(x => x.on).forEach(x => { o[`mxlc.${key}.${x.k}`] = 1; avant[`mxlc.${key}.${x.k}`] = undefined; });
 const n = Object.keys(o).length, m = TK.res.filter(x => !x.on).length;
 MM()?.setMany?.(o); if (TK.total) RP()?.depSave?.(TK.total, true); fermer(); MM()?.rerender?.();
 MM()?.toast?.(`${n} coché${n > 1 ? 's' : ''}${m ? ` · ${m} reste${m > 1 ? 'nt' : ''} à acheter` : ' · tout est là'}`, { label: 'Annuler', fn: () => { MM()?.setMany?.(avant); MM()?.rerender?.(); } });
 window.FB?.go?.('done');
}
async function partager() {
 const L = TK.res.filter(x => !x.on), t = `Manquant${L.length > 1 ? 's' : ''} dans la commande du drive :\n${L.map(x => `- ${x.n}${x.q ? ` : ${x.q}` : ''}`).join('\n')}`;
 try { if (navigator.share) { await navigator.share({ text: t }); return; } } catch (e) { if (e?.name === 'AbortError') return; }
 try { await navigator.clipboard.writeText(t); MM()?.toast?.('Liste des manquants copiée'); } catch (e) { MM()?.toast?.('Copie impossible'); }
}

/* ---------- Photo d'une liste écrite (papier, frigo, capture d'un message) ----------
   Le texte est lu sur le téléphone. Tout est relu et corrigeable avant d'être ajouté. */
let NT = null;
const TITRE = /^(ma |la )?(liste( de| des)? *(courses?|commissions?)?|courses?|commissions?|a (acheter|prendre))$/;
function articles(txt) {
 const out = [], vus = new Set();
 String(txt || '').split(/\n/).forEach(raw => {
  // puces, cases à cocher et numéros en début de ligne
  const l = raw.replace(/[|_~=<>{}\\]+/g, ' ').replace(/^\s*(?:\[\s*[xX✓]?\s*\]|[-–—•·*»>°□☐✓✔]+|\d{1,2}\s*[.)](?=\s))\s*/, '').replace(/\s+/g, ' ').replace(/^[^0-9a-zà-ÿœ]+|[^0-9a-zà-ÿœ)%]+$/gi, '').trim();
  if (!l || TITRE.test(N(l).replace(/[^a-z ]/g, ' ').replace(/\s+/g, ' ').trim())) return;
  // ligne illisible : presque pas de lettres
  if ((l.match(/[a-zà-ÿœ]/gi) || []).length < Math.max(2, l.replace(/ /g, '').length / 2)) return;
  (RP()?.decoupe?.(l) || []).forEach(x => {
   const n = RP()?.corrigeNom?.(x.n) || x.n, k = N(n); if (n.length < 2 || vus.has(k)) return; vus.add(k);
   out.push({ n, q: x.q, lu: N(n) === N(x.n) ? '' : x.n, on: true });
  });
 });
 return out;
}
function noteOuvrir() {
 NT = { step: 'photo', msg: '', txt: '' }; lastFocus = document.activeElement;
 document.body.insertAdjacentHTML('beforeend', `<div id="ntm" style="position:fixed;inset:0;z-index:30;display:flex;align-items:flex-end;justify-content:center;background:rgba(23,33,28,.32)"><div class="sheet tf-tk" role="dialog" aria-modal="true" aria-labelledby="ntmt"></div></div>`);
 noteDessiner(); $('#ntm [data-tk=nclose]')?.focus();
}
function noteLibere() { if (NT?.img) { URL.revokeObjectURL(NT.img); NT.img = ''; } }
function noteFermer() { noteLibere(); NT = null; $('#ntm')?.remove(); lastFocus?.focus?.(); }
const nb = () => NT.L.filter(x => x.on && x.n.trim()).length;
const nLib = n => n ? `Ajouter ${n} article${n > 1 ? 's' : ''}` : 'Rien à ajouter';
function noteDessiner() {
 const s = $('#ntm .sheet'); if (!s || !NT) return;
 const h = t => `<div class="row" style="justify-content:space-between;align-items:center"><h3 id="ntmt" style="margin:0">${t}</h3><button class="s" data-tk="nclose">Fermer</button></div>`;
 if (NT.step === 'res') {
  s.innerHTML = h('Vérifie la liste') + `<p class="mut" style="margin:6px 0 10px;font-size:var(--t-s)">Corrige un mot si besoin et décoche ce que tu ne veux pas.</p>${NT.img ? `<img class="tf-ntimg" src="${NT.img}" alt="Ta photo">` : ''}
  <ul class="tf-ntl">${NT.L.map((x, i) => `<li><input type="checkbox" data-nt="${i}" ${x.on ? 'checked' : ''} aria-label="Ajouter ${esc(x.n)}"><span class="grow"><input type="text" data-ntn="${i}" value="${esc(x.n)}" aria-label="Nom de l’article" autocomplete="off">${x.lu ? `<small class="mut">Lu : ${esc(x.lu)}</small>` : ''}</span>${x.q ? `<small class="mut">${esc(x.q)}</small>` : ''}</li>`).join('')}</ul>
  <div class="tf-trib"><button class="p big" data-tk="nok"${nb() ? '' : ' disabled'}>${nLib(nb())}</button><button class="tf-implnk" data-tk="nagain">Reprendre une photo</button></div>`;
 } else {
  s.innerHTML = h('Liste en photo') + `<p class="mut" style="margin:6px 0 14px;font-size:var(--t-s)">Prends en photo ta liste (papier, tableau du frigo, message) : tu vérifies les articles, puis ils vont dans ta liste de courses.</p>
  ${NT.step === 'lecture' ? `${NT.img && window.SCAN ? SCAN.cadre(NT.img) : ''}<div class="tf-tkread" role="status">${esc(NT.msg || 'Lecture…')}</div>`
  : `<label class="p big tf-tkfile">${svg(IC.cam)} Prendre ou choisir une photo<input type="file" id="ntimg" accept="image/*" multiple></label>
  ${NT.msg ? `<p class="tf-tkerr" role="alert">${esc(NT.msg)}</p>` : ''}
  <p class="mut" style="margin:14px 0 6px;font-size:var(--t-s)"><b>Écrite à la main ?</b> Des lettres bien séparées passent mieux que l’écriture attachée. Sur iPhone, tu peux aussi toucher la case ci-dessous, puis « Scanner le texte » si l’option s’affiche. Une meilleure lecture de l’écriture à la main est prévue à la mise en ligne de l’app.</p>
  <div class="tf-tkpaste"><textarea id="nttxt" rows="4" aria-label="Texte de ta liste" placeholder="Ou écris / colle ta liste ici, un article par ligne">${esc(NT.txt)}</textarea><button class="big" data-tk="ntxt">Vérifier ce texte</button></div>`}
  <p class="mut" style="margin:14px 0 0;font-size:var(--t-xs)">La photo est lue sur ton téléphone : elle n’est envoyée nulle part et n’est pas gardée.</p>`;
 }
}
function noteAnalyser(txt) {
 const L = articles(txt);
 if (!L.length) { noteLibere(); NT.step = 'photo'; NT.msg = 'Je n’ai lu aucun article. Essaie plus près, bien à plat et avec de la lumière, ou écris la liste dans la case.'; return noteDessiner(); }
 NT.L = L; NT.step = 'res'; noteDessiner(); $('#ntm .sheet').scrollTop = 0; window.FB?.go?.('scan');
}
async function noteLire(files) {
 const T = NT; noteLibere(); try { NT.img = URL.createObjectURL(files[0]); } catch (e) {}
 NT.step = 'lecture'; NT.msg = 'Préparation du lecteur (la 1re fois peut prendre 20 s)…'; noteDessiner();
 const step = t => { if (NT !== T) return; T.msg = t; const e = $('#ntm .tf-tkread'); if (e) e.textContent = t; };
 try { const t = await window.RI.ocr(files, step); if (NT === T) noteAnalyser(t || ''); }
 catch (er) { console.error(er); if (NT !== T) return; noteLibere(); NT.step = 'photo'; NT.msg = 'Lecture impossible pour le moment. Vérifie ta connexion (la 1re fois seulement) ou écris la liste dans la case.'; noteDessiner(); }
}
function noteValider() {
 const L = NT.L.filter(x => x.on && x.n.trim()).map(x => ({ n: x.n.trim().slice(0, 60), q: x.q })); if (!L.length) return;
 noteFermer(); RP()?.poser?.(L); MM()?.rerender?.();
 if (L.length === 1) MM()?.toast?.(`Ajouté : ${L[0].n}`);
 window.FB?.go?.('done');
}
document.addEventListener('click', e => {
 if (e.target.id === 'ntm') return noteFermer();
 const b = e.target.closest('[data-tk]'); if (!b) return; const a = b.dataset.tk;
 if (a === 'note') { if (!NT) noteOuvrir(); }
 else if (!NT) return;
 else if (a === 'nclose') noteFermer();
 else if (a === 'nok') noteValider();
 else if (a === 'nagain') { noteLibere(); NT.step = 'photo'; NT.msg = ''; noteDessiner(); }
 else if (a === 'ntxt') { const t = $('#nttxt')?.value || ''; if (t.trim()) { NT.txt = t; noteLibere(); noteAnalyser(t); } }
});
// case cochée ou mot corrigé : on met à jour sans redessiner (le clavier reste ouvert)
document.addEventListener('input', e => {
 const d = e.target.dataset; if (!NT || (d?.nt == null && d?.ntn == null)) return;
 if (d.nt != null) NT.L[+d.nt].on = e.target.checked; else NT.L[+d.ntn].n = e.target.value;
 const b = $('#ntm [data-tk=nok]'); if (b) { b.textContent = nLib(nb()); b.disabled = !nb(); }
});
document.addEventListener('change', e => { if (e.target.id === 'ntimg' && e.target.files?.length && NT) { const fs = [...e.target.files]; e.target.value = ''; noteLire(fs); } });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && NT) noteFermer(); });

/* Bouton sous la liste de courses */
const bouton = () => `<button class="tf-crsb tf-tkb" data-tk="open">${svg(IC.tk, 20)}<span class="grow"><b>Commande drive reçue ?</b><small>Photo du ticket : on coche tout et on te dit ce qui manque</small></span>${svg(IC.chev, 16)}</button>`;

document.addEventListener('click', e => {
 if (e.target.id === 'tkm') return fermer();
 const b = e.target.closest('[data-tk]'); if (!b) return; const a = b.dataset.tk;
 if (a === 'open') { if (window.AB && !AB.gate('drive')) return; ouvrir(); } /* lecture du ticket ou du drive : Forme+, comme annoncé sur l'écran d'abonnement */
 else if (!TK) return;
 else if (a === 'close') fermer();
 else if (a === 't') { const x = TK.res[+b.dataset.i]; x.on = !x.on; dessiner(); $(`#tkm [data-tk=t][data-i="${b.dataset.i}"]`)?.focus(); window.FB?.go?.('set'); }
 else if (a === 'ok') valider();
 else if (a === 'again') { TK.step = 'photo'; TK.msg = ''; dessiner(); }
 else if (a === 'txt') { const t = $('#tktxt')?.value || ''; if (t.trim()) analyser(t); }
 else if (a === 'share') partager();
});
document.addEventListener('change', e => { if (e.target.id === 'tkimg' && e.target.files?.length && TK) { const fs = [...e.target.files]; e.target.value = ''; lire(fs); } });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && TK) fermer(); });

window.TK = { total, bouton, ouvrir, lignes, comparer, analyser, articles };
})();
