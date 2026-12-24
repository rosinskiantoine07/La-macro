/* Toque & Forme — Partager une séance ou une semaine de plats avec quelqu'un.
   Le contenu est gardé sur le serveur (tf_share) et n'est lisible que par une personne connectée à Toque & Forme
   (tf_share_get) : sans l'app, le lien ne montre qu'un aperçu flouté et invite à l'installer (tf_share_peek).
   Celui qui envoie choisit ce qui part ; poids, calories, photos et historique ne partent jamais.
   Gardés pour plus tard : mxrecu.<profil>.<code> = { kind, titre, de, n, data, at } */
(() => {
'use strict';
const $ = s => document.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const MM = () => window.MM;
const me = () => window.MX?.me?.() || '';
const svg = (p, s = 20) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
const IX = '<path d="M6 6l12 12M18 6 6 18"/>', ISH = '<path d="M12 4v11M8 8l4-4 4 4"/><path d="M5 13v6h14v-6"/>';
const clean = c => String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12);
const fmt = c => clean(c).replace(/^(.{4})(.+)$/, '$1-$2');
const lien = c => `${window.APP_URL || location.origin + location.pathname}#partage=${clean(c)}`;
const QUOI = { seance: 'une séance', semaine: 'sa semaine de plats' };

let lastFocus = null, ST = null;
function open(html, label) {
 close(true); lastFocus = document.activeElement;
 document.body.insertAdjacentHTML('beforeend', `<div id="ptm" class="pt-ov"><div class="sheet pt-sh" role="dialog" aria-modal="true" aria-label="${esc(label)}">${html}</div></div>`);
 setTimeout(() => $('#ptm .sheet button, #ptm .sheet input')?.focus(), 40);
}
function draw(html) { const s = $('#ptm .sheet'); if (s) s.innerHTML = html; }
function close(quiet) { const m = $('#ptm'); if (!m) return; m.remove(); ST = null; if (!quiet) lastFocus?.focus?.(); }
const head = t => `<div class="row pt-hd"><h3 class="grow">${esc(t)}</h3><button class="tf-x" data-pt="x" aria-label="Fermer">${svg(IX)}</button></div>`;
const tg = (on, k, lab, dis) => `<button class="pt-row" data-pt="tg" data-k="${esc(k)}" role="switch" aria-checked="${!!on}"${dis ? ' disabled' : ''}><span class="grow">${lab}</span><span class="pt-tg${on ? ' on' : ''}" aria-hidden="true"></span></button>`;

/* ---------- Envoyer ----------
   o = { kind, titre, sous, rows: [{ k, l, on, lock }], opts: [{ k, l, on }], build(rows, opts) => { data, n } } */
function envoyer(o) {
 if (!MM()?.tf?.share) return MM()?.toast?.('Le partage demande un compte Toque & Forme');
 ST = { ...o, on: Object.fromEntries([...(o.rows || []), ...(o.opts || [])].map(r => [r.k, r.on !== false])), code: null, busy: false };
 open('', titreDe(ST)); drawSend();
}
const titreDe = o => o.recette ? 'Partager la recette' : o.kind === 'seance' ? 'Partager la séance' : 'Partager ma semaine';
function drawSend() {
 const o = ST; if (!o) return;
 const n = (o.rows || []).filter(r => o.on[r.k]).length;
 if (o.code) return draw(`${head('Lien prêt')}
  <p>Envoie ce lien. ${o.recette ? 'La recette' : o.kind === 'seance' ? 'La séance' : 'Ta semaine'} s’ouvre dans Toque & Forme.</p>
  <div class="pt-code"><small>Code à taper dans l’app</small><b>${fmt(o.code)}</b></div>
  <div class="bar"><button class="p" data-pt="resend">${svg(ISH, 18)} Envoyer le lien</button><button data-pt="copy">Copier le lien</button></div>
  <p class="mut pt-fine">Valable 30 jours. Sans l’app, la personne voit seulement qu’on lui a partagé quelque chose et peut l’installer.</p>`);
 draw(`${head(titreDe(o))}
  ${o.sous ? `<p class="mut" style="margin:-2px 0 10px">${esc(o.sous)}</p>` : ''}
  <div class="pt-box">${(o.rows || []).map(r => tg(o.on[r.k], r.k, esc(r.l), r.lock)).join('')}</div>
  ${(o.opts || []).length ? `<div class="pt-box">${o.opts.map(r => tg(o.on[r.k], r.k, esc(r.l))).join('')}</div>` : ''}
  <p class="mut pt-fine">Ton poids, tes calories, tes photos et ton historique ne sont jamais partagés. La personne aura besoin de Toque & Forme pour l’ouvrir. Lien valable 30 jours.</p>
  <div class="bar"><button class="p big" data-pt="send"${!n || o.busy ? ' disabled' : ''}>${o.busy ? 'Préparation…' : `${svg(ISH, 18)} Envoyer le lien${o.kind === 'semaine' && !o.recette ? ` (${n} plat${n > 1 ? 's' : ''})` : ''}`}</button></div>`);
}
async function partagerLien() {
 const o = ST; if (!o?.code) return;
 const url = lien(o.code), text = `${o.de ? o.de + ' te partage' : 'Je te partage'} ${o.recette ? `la recette « ${o.recette} »` : o.kind === 'seance' ? `ma séance « ${o.titre} »` : 'ma semaine de plats'} sur Toque & Forme. Ouvre-la avec l’app (code ${fmt(o.code)}) :`;
 if (navigator.share) { try { await navigator.share({ title: o.titre || 'Toque & Forme', text, url }); return; } catch (e) { if (e?.name === 'AbortError') return; } }
 copier(text + ' ' + url);
}
const copier = t => (navigator.clipboard?.writeText(t) || Promise.reject()).then(() => MM()?.toast?.('Lien copié')).catch(() => MM()?.toast?.('Code : ' + fmt(ST?.code)));
async function send() {
 const o = ST; if (!o || o.busy) return;
 const sel = (o.rows || []).filter(r => o.on[r.k]).map(r => r.k), opt = Object.fromEntries((o.opts || []).map(r => [r.k, !!o.on[r.k]]));
 const { data, n } = o.build(sel, opt); o.de = window.MX?.who?.() || '';
 o.busy = true; drawSend();
 try { o.code = await MM().tf.share(o.kind, o.titre || '', o.de, n || 0, data); o.busy = false; drawSend(); partagerLien(); }
 catch (e) { o.busy = false; drawSend(); MM()?.toast?.(/réseau|fetch|Failed/i.test(e.message) ? 'Pas de réseau : réessaie dans un instant' : 'Partage impossible : ' + e.message); }
}

/* ---------- Recevoir ---------- */
const nbPlats = d => (d?.plats || []).length;
async function ouvrir(code, local) {
 code = clean(code); if (!code) return;
 open(`${head('Partage reçu')}<p class="mut" role="status">Ouverture…</p>`, 'Partage reçu');
 let r = local || S().mxrecu?.[me()]?.[code];
 const nope = m => draw(`${head('Partage introuvable')}<p>${m}</p><div class="bar"><button class="p" data-pt="x">OK</button></div>`);
 if (!r) { try { r = await MM().tf.shareGet(code); } catch (e) { return nope(/inconnu|expir/i.test(e.message) ? 'Ce lien n’existe pas ou a plus de 30 jours. Demande-en un nouveau.' : 'Impossible de l’ouvrir : vérifie le réseau et réessaie.'); } }
 if (!r?.kind) return nope('Ce lien n’existe pas ou a plus de 30 jours. Demande-en un nouveau.');
 ST = { recu: { ...r, code }, wk: window.RP?.curWeek?.() };
 drawRecu();
}
const S = () => MM()?.S || {};
function drawRecu() {
 const r = ST?.recu; if (!r) return; const d = r.data || {}, kept = !!S().mxrecu?.[me()]?.[r.code];
 if (r.kind === 'seance') {
  const es = d.es || [];
  return draw(`${head(r.titre || 'Séance')}<p class="mut" style="margin:-2px 0 10px">Séance partagée${r.de ? ` par ${esc(r.de)}` : ''}</p>
  <div class="pt-box">${es.map(e => `<div class="pt-li"><span class="grow">${esc(e.ex)}${e.note ? `<small>${esc(e.note)}</small>` : ''}</span><span class="mut">${esc(window.MU?.objTxt?.(e) || '')}</span></div>`).join('')}</div>
  <p class="mut pt-fine">${es.some(e => e.ks) ? `Les charges sont celles de ${esc(r.de || 'la personne')} : ` : ''}Tu mettras tes propres charges.</p>
  <div class="bar pt-col"><button class="p big" data-pt="faire">Faire cette séance</button>${kept ? '<button data-pt="oublier">Retirer de mes partages reçus</button>' : '<button data-pt="garder">La garder pour plus tard</button>'}</div>`);
 }
 const RP = window.RP, cw = RP?.curWeek?.(), wks = cw ? [0, 1, 2, 3].map(i => { const t = new Date(cw + 'T12:00'); t.setDate(t.getDate() + 7 * i); const z = n => String(n).padStart(2, '0'); return [`${t.getFullYear()}-${z(t.getMonth() + 1)}-${z(t.getDate())}`, i === 0 ? 'Cette semaine' : i === 1 ? 'Semaine prochaine' : `Semaine du ${t.getDate()} ${t.toLocaleDateString('fr-FR', { month: 'short' })}`]; }) : [];
 draw(`${head(`${nbPlats(d)} plat${nbPlats(d) > 1 ? 's' : ''} à préparer`)}<p class="mut" style="margin:-2px 0 10px">${nbPlats(d) === 1 ? 'Recette partagée' : 'Semaine partagée'}${r.de ? ` par ${esc(r.de)}` : ''}</p>
  <div class="pt-chips">${(d.plats || []).map(p => `<span class="chip">${esc(p.nom)}</span>`).join('')}</div>
  <p class="pt-lab">Pour quelle semaine ?</p>
  <div class="seg pt-wk" role="group" aria-label="Pour quelle semaine">${wks.map(([k, l]) => `<button data-pt="wk" data-v="${k}" class="${ST.wk === k ? 'on' : ''}" aria-pressed="${ST.wk === k}">${esc(l)}</button>`).join('')}</div>
  <p class="mut pt-fine">Les portions sont calculées pour ton foyer et les ingrédients s’ajoutent à ta liste de courses.</p>
  <div class="bar pt-col"><button class="p big" data-pt="utiliser">${nbPlats(d) === 1 ? 'Ajouter à ma semaine' : 'Utiliser ces plats'}</button>${kept ? '<button data-pt="oublier">Retirer de mes partages reçus</button>' : '<button data-pt="garder">Les garder pour plus tard</button>'}</div>`);
}
function garder() {
 const r = ST?.recu; if (!r || !me()) return;
 MM()?.setMany?.({ [`mxrecu.${me()}.${r.code}`]: { kind: r.kind, titre: r.titre || '', de: r.de || '', n: r.n || 0, data: r.data, at: new Date().toISOString().slice(0, 10) } });
 MM()?.toast?.('Gardé dans Réglages › Partages reçus'); close();
}
function oublier() { const r = ST?.recu; if (!r) return; MM()?.setMany?.({ [`mxrecu.${me()}.${r.code}`]: undefined }); MM()?.toast?.('Retiré'); close(); MM()?.rerender?.(); }

/* Code reçu en arrivant (lien #partage=…) : ouvert une fois l'app prête */
function enAttente() { let c = ''; try { c = localStorage.getItem('tf_partage') || ''; localStorage.removeItem('tf_partage'); } catch (e) {} return clean(c); }
function check() { const c = enAttente(); if (c && me()) setTimeout(() => ouvrir(c), 300); else if (c) try { localStorage.setItem('tf_partage', c); } catch (e) {} }

/* Réglages › Partages reçus : taper un code, retrouver ce qu'on a gardé */
function reglages() {
 const L = Object.entries(S().mxrecu?.[me()] || {}).filter(([, x]) => x?.kind).sort((a, b) => String(b[1].at).localeCompare(String(a[1].at)));
 return `<h2>${svg(ISH, 18)} Partages reçus</h2><div class="card">
  <label class="tf-lab" for="ptcode" style="margin-top:0;display:block">On t’a envoyé un code ?</label>
  <div class="row"><input id="ptcode" maxlength="12" placeholder="Ex. K7P2-QXMA" autocomplete="off" autocapitalize="characters" enterkeyhint="go" spellcheck="false"><button class="p" data-pt="code">Ouvrir</button></div>
  ${L.length ? `<div class="pt-box" style="margin-top:12px">${L.map(([c, x]) => `<button class="pt-row" data-pt="open" data-v="${esc(c)}"><span class="grow"><b>${esc(x.kind === 'seance' ? x.titre || 'Séance' : `Semaine de ${x.n || nbPlats(x.data)} plats`)}</b><small class="mut">${x.kind === 'seance' ? 'Séance' : 'Plats'}${x.de ? ` de ${esc(x.de)}` : ''}</small></span>${svg('<path d="m9 6 6 6-6 6"/>', 16)}</button>`).join('')}</div>` : '<p class="mut" style="margin:10px 0 0">Les séances et semaines qu’on te partage et que tu gardes arrivent ici.</p>'}</div>`;
}

document.addEventListener('click', e => {
 if (e.target.id === 'ptm') return close();
 const b = e.target.closest('[data-pt]'); if (!b) return; const a = b.dataset.pt;
 if (a === 'x') close();
 else if (a === 'tg' && ST && !b.disabled) { ST.on[b.dataset.k] = !ST.on[b.dataset.k]; drawSend(); $(`[data-pt=tg][data-k="${CSS.escape(b.dataset.k)}"]`)?.focus(); }
 else if (a === 'send') send();
 else if (a === 'resend') partagerLien();
 else if (a === 'copy') copier(lien(ST?.code));
 else if (a === 'wk') { ST.wk = b.dataset.v; drawRecu(); }
 else if (a === 'garder') garder();
 else if (a === 'oublier') oublier();
 else if (a === 'faire') { const r = ST?.recu; close(true); window.MU?.importSeance?.(r.data, r.titre, r.de); }
 else if (a === 'utiliser') { const r = ST?.recu, wk = ST.wk; close(true); window.RP?.importSemaine?.(r.data, wk, r.de); }
 else if (a === 'code') { const v = clean($('#ptcode')?.value); if (v.length < 6) return MM()?.toast?.('Tape le code reçu (8 lettres et chiffres)'); ouvrir(v); }
 else if (a === 'open') ouvrir(b.dataset.v);
});
document.addEventListener('keydown', e => { if (e.key === 'Escape' && $('#ptm')) close(); if (e.target.id === 'ptcode' && e.key === 'Enter') { e.preventDefault(); $('[data-pt=code]')?.click(); } });

window.PT = { envoyer, ouvrir, check, reglages, lien, fmt, clean };
})();
