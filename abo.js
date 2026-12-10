/* Toque & Fonte+ : écran d'abonnement (maquettes « La MACRO+ » et « Bienvenue »)
   - Paiement uniquement par les achats intégrés d'Apple (RevenueCat) dans l'app iPhone (règle 3.1.1).
   - Prix lus dans l'App Store (jamais écrits en dur quand l'achat est possible), durée, renouvellement
     automatique, essai, Conditions et Confidentialité affichés avant l'achat (règle 3.1.2).
   - « Restaurer mes achats », gestion de l'abonnement, codes d'offre Apple (cadeaux, influenceurs).
   - Tant que RC_KEY est vide, rien n'est bloqué : l'app reste entièrement gratuite.
   Produits à créer dans App Store Connect (groupe « Toque & Fonte+ ») :
     tf_solo_mois, tf_solo_an, tf_duo_mois, tf_duo_an, tf_famille_mois, tf_famille_an (Partage familial sur Famille)
   RevenueCat : droit d'accès « plus », offre « default » avec ces 6 produits. */
(() => {
'use strict';
const RC_KEY = ''; // clé publique iOS RevenueCat (appl_…), à renseigner quand le compte Apple Developer existe
const $ = s => document.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const MM = () => window.MM;
const N = () => window.NATIVE;
const svg = (d, s = 20) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const CK = '<path d="m5 12.5 4.5 4.5L19 7.5"/>', XX = '<path d="M6 6l12 12M18 6 6 18"/>';

const PLANS = [['solo', 'Solo', '1 profil'], ['duo', 'Duo', '2 profils'], ['famille', 'Famille', 'jusqu’à 6 profils, Partage familial']];
const AVANTAGES = ['Plats de la semaine, portions de chacun et liste automatique', 'Journée type du coach et soirs légers', 'Placard : rien ne se perd', 'Programmes muscu guidés qui progressent seuls', 'Profils du foyer, chacun ses goûts et son objectif', 'Sans publicité'];

let ST = { open: false, plan: 'solo', per: 'an', off: null, busy: false, premium: false, code: '' };

async function init() {
 const n = N(); if (!n?.store || !RC_KEY) return;
 // identifiant anonyme créé par RevenueCat : aucune donnée personnelle transmise
 if (!(await n.store.configure(RC_KEY, null))) return;
 ST.off = await n.store.offering(); refresh(await n.store.info());
}
function refresh(info) { ST.premium = !!info?.entitlements?.active?.plus; MM()?.rerender?.(); }
const pkgOf = (plan, per) => (ST.off?.availablePackages || []).find(p => p.product?.identifier === `tf_${plan}_${per === 'an' ? 'an' : 'mois'}`);
const enabled = () => !!(RC_KEY && N()?.store?.ready && ST.off);

/* Carte d'accès depuis Objectifs */
function card() {
 if (ST.premium) return `<div class="card tf-plus-c"><b>Toque & Fonte+ actif</b><p class="mut" style="margin:4px 0 10px;font-size:var(--t-s)">Merci ! Tu peux gérer ou résilier ton abonnement à tout moment dans les réglages de ton compte Apple.</p><button class="big" data-ab="manage">Gérer mon abonnement</button></div>`;
 return `<button class="card tf-plus-c tf-plus-btn" data-ab="open"><b>Toque & Fonte+</b><span class="mut">Toute l’app pour tout le foyer, sans publicité. Essai gratuit.</span></button>`;
}

function sheet() {
 const s = $('#abm .sheet'); if (!s) return;
 const on = enabled(), pk = on ? pkgOf(ST.plan, ST.per) : null, pr = pk?.product;
 const intro = pr?.introPrice && pr.introPrice.price === 0 ? `${pr.introPrice.periodNumberOfUnits} ${({ DAY: 'jours', WEEK: 'semaines', MONTH: 'mois' })[pr.introPrice.periodUnit] || ''} gratuits, puis ` : '';
 const prix = pr ? `${intro}${pr.priceString} par ${ST.per === 'an' ? 'an' : 'mois'}` : '';
 s.innerHTML = `<div class="row"><h3 class="grow tf-plus-t" id="abt">Toque & Fonte+</h3><button class="tf-x" data-ab="close" aria-label="Fermer">${svg(XX)}</button></div>
  <ul class="tf-adv">${AVANTAGES.map(a => `<li>${svg(CK, 18)}<span>${a}</span></li>`).join('')}</ul>
  <div class="seg" role="group" aria-label="Formule">${PLANS.map(([k, l]) => `<button data-ab="plan" data-v="${k}" class="${ST.plan === k ? 'on' : ''}" aria-pressed="${ST.plan === k}">${l}</button>`).join('')}</div>
  <p class="mut" style="font-size:var(--t-s);margin:6px 2px 10px">${PLANS.find(p => p[0] === ST.plan)[2]}. Un seul paiement, chacun garde son profil.</p>
  <div class="seg" role="group" aria-label="Durée"><button data-ab="per" data-v="an" class="${ST.per === 'an' ? 'on' : ''}" aria-pressed="${ST.per === 'an'}">À l’année</button><button data-ab="per" data-v="mois" class="${ST.per === 'mois' ? 'on' : ''}" aria-pressed="${ST.per === 'mois'}">Au mois</button></div>
  ${on && pr ? `<p class="tf-prix">${esc(prix)}</p>
   <button class="p big" data-ab="buy" ${ST.busy ? 'disabled' : ''}>${intro ? 'Commencer l’essai gratuit' : 'S’abonner'}</button>
   <p class="tf-legal">Abonnement à renouvellement automatique : ${esc(pr.priceString)} par ${ST.per === 'an' ? 'an' : 'mois'}${intro ? ' après l’essai' : ''}, prélevé sur ton compte Apple. Il se renouvelle sauf résiliation au moins 24 h avant la fin de la période en cours, depuis les réglages de ton compte Apple. <a href="conditions.html">Conditions</a> · <a href="confidentialite.html">Confidentialité</a></p>`
  : `<div class="ban" style="margin-top:12px">${N() ? 'L’abonnement arrive bientôt. En attendant, tout est gratuit.' : 'L’abonnement se prend dans l’app iPhone Toque & Fonte. Ici, tout reste gratuit.'}</div>`}
  ${on ? `<label class="tf-lab" for="abcode">Code d’un créateur (facultatif)</label><div class="row"><input id="abcode" value="${esc(ST.code)}" autocapitalize="characters" autocomplete="off" placeholder="Ex. JULIEFIT"><button data-ab="redeem">Code cadeau</button></div>
   <div class="row" style="margin-top:12px"><button class="grow" data-ab="restore">Restaurer mes achats</button></div>` : ''}`;
}
function open() {
 if ($('#abm')) return; ST.open = true;
 document.body.insertAdjacentHTML('beforeend', `<div id="abm" style="position:fixed;inset:0;z-index:30;display:flex;align-items:flex-end;justify-content:center;background:rgba(23,33,28,.32)"><div class="sheet" role="dialog" aria-modal="true" aria-labelledby="abt"></div></div>`);
 sheet(); $('#abm [data-ab=close]')?.focus();
}
function close() { $('#abm')?.remove(); ST.open = false; }

document.addEventListener('click', async e => {
 const b = e.target.closest('[data-ab]'); if (!b) { if (e.target.id === 'abm') close(); return; }
 const a = b.dataset.ab, n = N(), m = MM();
 if (a === 'open') open();
 else if (a === 'close') close();
 else if (a === 'plan') { ST.plan = b.dataset.v; sheet(); }
 else if (a === 'per') { ST.per = b.dataset.v; sheet(); }
 else if (a === 'manage') n?.store?.manage();
 else if (a === 'redeem') n?.store?.redeem();
 else if (a === 'restore') { try { const i = await n.store.restore(); refresh(i); m?.toast?.(ST.premium ? 'Abonnement restauré' : 'Aucun abonnement trouvé pour ce compte Apple'); if (ST.premium) close(); } catch (er) { m?.toast?.('Restauration impossible pour le moment'); } }
 else if (a === 'buy') {
  const pk = pkgOf(ST.plan, ST.per); if (!pk || ST.busy) return;
  ST.code = ($('#abcode')?.value || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 20);
  ST.busy = true; sheet();
  try { if (ST.code) await n.store.creator(ST.code); const i = await n.store.buy(pk); refresh(i); if (ST.premium) { close(); m?.toast?.('Bienvenue dans Toque & Fonte+'); } }
  catch (er) { if (!er?.userCancelled && !/cancel/i.test(er?.message || '')) m?.toast?.('Achat non abouti : rien n’a été prélevé'); }
  ST.busy = false; if (ST.open) sheet();
 }
});
document.addEventListener('keydown', e => { if (e.key === 'Escape' && $('#abm')) close(); });

window.AB = { card, open, init, get premium() { return ST.premium || !RC_KEY; } };
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
