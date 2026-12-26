/* Avis sur les recettes : étoiles, difficulté, astuce courte. Utile, signaler, ne plus voir, supprimer le sien. */
(() => {
const DIFF = ['', 'Facile', 'Moyen', 'Difficile'];
const C = {}; // plat -> { d, err, form, menu }
let P = null;
const rpc = (f, b) => window.RP.pubRpc('tf_avis_' + f, b || {});
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const toast = t => window.MM?.toast?.(t);
const stars = n => `<span class="av-st" role="img" aria-label="${n} sur 5">${[1, 2, 3, 4, 5].map(i => `<i class="${i <= Math.round(n) ? 'on' : ''}">★</i>`).join('')}</span>`;
const ava = (m, nom) => window.MASC && m && window.MASC.M[m.m] ? window.MASC.rond(m.m, { fond: m.fond, acc: m.acc }, 36) : `<span class="av-ph" aria-hidden="true">${esc((nom || '?')[0].toUpperCase())}</span>`;
function draw() {
 const el = document.getElementById('avis'); if (!el || el.dataset.plat !== P) return; const c = C[P] || {}, d = c.d;
 const head = '<h4 class="tf-lab">Avis</h4>';
 if (!d) { el.innerHTML = head + `<p class="mut">${c.err ? 'Avis indisponibles, vérifie ta connexion.' : 'Chargement…'}</p>${c.err ? '<button class="big" data-av="retry">Réessayer</button>' : ''}`; return; }
 if (c.form) {
  const f = c.form;
  el.innerHTML = head + `<div class="card av-form"><b>Ton avis</b>
  <div class="av-pick" role="group" aria-label="Ta note">${[1, 2, 3, 4, 5].map(i => `<button data-av="et" data-v="${i}" class="${i <= f.et ? 'on' : ''}" aria-pressed="${i === f.et}" aria-label="${i} sur 5">★</button>`).join('')}</div>
  <div class="seg av-diff" role="group" aria-label="Difficulté">${[1, 2, 3].map(i => `<button data-av="diff" data-v="${i}" class="${f.diff === i ? 'on' : ''}" aria-pressed="${f.diff === i}">${DIFF[i]}</button>`).join('')}</div>
  <textarea data-av="txt" rows="2" maxlength="200" placeholder="Une astuce ? (facultatif)" aria-label="Une astuce (facultatif)">${esc(f.texte)}</textarea>
  <p class="mut pt-fine">Visible avec ton prénom et ta mascotte. Tu peux le supprimer quand tu veux.</p>
  <button class="p big" data-av="pub">Publier</button><button class="av-lien" data-av="annule">Annuler</button></div>`; return;
 }
 el.innerHTML = head + (d.n ? `<div class="av-sum"><b>${String(d.moy).replace('.', ',')}</b><span>${stars(d.moy)}<small>${d.n} avis · plutôt ${DIFF[d.diff] || 'Moyen'}</small></span></div>` : '<p class="mut">Tu l’as cuisiné ? Ton avis sera le premier.</p>')
  + d.avis.map(a => `<div class="card av-it"><div class="av-h">${ava(a.masc, a.nom)}<div class="grow"><b>${esc(a.moi ? 'Toi' : a.nom)}</b>${stars(a.etoiles)}</div><small class="mut">${DIFF[a.diff]}</small></div>
   ${a.texte ? `<p>${esc(a.texte)}</p>` : ''}
   <div class="av-a">${a.moi ? '<button data-av="donner">Modifier</button><button class="q" data-av="suppr">Supprimer</button>' : `<button data-av="utile" data-id="${a.id}" class="${a.utile ? 'on' : ''}">Utile${a.utiles ? ` · ${a.utiles}` : ''}</button><button class="q" data-av="menu" data-id="${a.id}" aria-expanded="${c.menu === a.id}">Signaler</button>`}</div>
   ${c.menu === a.id ? `<div class="av-m"><button data-av="signal" data-id="${a.id}">Signaler cet avis</button><button data-av="bloq" data-id="${a.id}">Ne plus voir les avis de ${esc(a.nom)}</button><button data-av="annule">Annuler</button></div>` : ''}</div>`).join('')
  + (d.mine ? '' : '<button class="big av-don" data-av="donner">Donner mon avis</button>');
}
async function load(plat) {
 const c = C[plat] = C[plat] || {}; c.err = false;
 try { c.d = await rpc('liste', { p_plat: plat }); } catch (e) { c.err = !c.d; }
 draw();
}
function mount(plat) { P = plat; draw(); load(plat); }
async function act(f, args, ok) { const plat = P; try { await rpc(f, args); if (ok) toast(ok); if (C[plat]) { C[plat].form = null; C[plat].menu = null; } await load(plat); } catch (e) { toast('Impossible pour le moment, vérifie ta connexion'); } }
document.addEventListener('input', e => { if (e.target.dataset?.av === 'txt' && C[P]?.form) C[P].form.texte = e.target.value; });
document.addEventListener('click', e => {
 const b = e.target.closest?.('button[data-av]'); if (!b) return; const a = b.dataset.av, c = C[P]; if (!c) return;
 if (a === 'retry') return load(P);
 if (a === 'donner') { const m = c.d.mine; c.form = { et: m?.etoiles || 0, diff: m?.diff || 0, texte: m?.texte || '' }; return draw(); }
 if (a === 'annule') { c.form = null; c.menu = null; return draw(); }
 if (a === 'et' || a === 'diff') { c.form[a] = +b.dataset.v; return draw(); }
 if (a === 'menu') { c.menu = c.menu === b.dataset.id ? null : b.dataset.id; return draw(); }
 if (a === 'pub') {
  const f = c.form; if (!f.et || !f.diff) return toast('Choisis une note et une difficulté');
  const pid = window.MX?.me?.();
  if (window.PROPRE && !window.PROPRE(f.texte || '')) return window.MM?.toast?.('Ton avis contient une insulte : reformule-le');
  return act('publier', { p_plat: P, p_etoiles: f.et, p_diff: f.diff, p_texte: f.texte, p_nom: window.MX?.who?.() || '', p_masc: window.MASC && pid ? window.MASC.of(pid) : null }, 'Ton avis est publié');
 }
 if (a === 'suppr') return act('supprimer', { p_plat: P }, 'Avis supprimé');
 if (a === 'utile') return act('voter', { p_id: b.dataset.id });
 if (a === 'signal') return act('signaler', { p_id: b.dataset.id }, 'Merci, c’est signalé');
 if (a === 'bloq') return act('bloquer', { p_id: b.dataset.id }, 'Tu ne verras plus ses avis');
});
window.AVIS = { mount };
})();
