/* Toque & Forme+ : écran d'abonnement (maquettes « La MACRO+ » et « Bienvenue »)
   - Paiement uniquement par les achats intégrés d'Apple (RevenueCat) dans l'app iPhone (règle 3.1.1).
   - Prix lus dans l'App Store (jamais écrits en dur quand l'achat est possible), durée, renouvellement
     automatique, essai, Conditions et Confidentialité affichés avant l'achat (règle 3.1.2).
   - « Restaurer mes achats », gestion de l'abonnement, codes d'offre Apple (cadeaux, influenceurs).
   - Tant que RC_KEY est vide, rien n'est bloqué : l'app reste entièrement gratuite.
   Produits à créer dans App Store Connect (groupe « Toque & Forme+ ») :
     tf_solo_mois 9,99 €, tf_solo_an 62,99 €, tf_famille_mois 13,99 €, tf_famille_an 91,99 € (mois relevé par Antoine le 19/12/2026) (Partage familial sur Famille),
     année ≈ −30 % (proposé le 14/12/2026 pour garder de la marge : −20 % au lancement, codes influenceurs plus forts).
     Nouvelle règle d'Antoine (14/12/2026) : 14 jours de toute l'app SANS carte, comptés dans l'app (ESSAI_J, date tenue par le serveur, une par compte : server/supabase/essai.sql),
     donc plus d'essai gratuit Apple. L'offre d'introduction Apple sert au −20 % de lancement (« payer d'avance », 1re période),
     affiché ici depuis introPrice. Un code d'offre influenceur remplace ce −20 % (Apple n'en applique qu'une) : le régler plus fort (ex. −30 %).
     Pas de Duo. En gratuit, des encarts « Publicité » (Forme+) et « Sponsorisé » (partenaires) dans Découvrir et Courses, sans régie ni pistage. Textes légaux : conditions.html (CGU), cgv.html (vente), confidentialite.html, mentions-legales.html.
   Formule Coach (Antoine, 19/12/2026), 3 paliers, toute l'app + outils coach ; les élèves ne paient rien
     (partie coach + version gratuite habituelle) : tf_coach10_{mois,an} 14,99 / 134,99 € (jusqu'à 10 élèves),
     tf_coach30_{mois,an} 24,99 / 224,99 € (11 à 30), tf_coachx_{mois,an} 39,99 / 359,99 € (sans limite). Droit d'accès « coach » en plus de « plus ».
   Prix fidélité au mois (idée d'Antoine, 18/12/2026) : tf_solo_mois_f6 8,49 € et tf_solo_mois_f12 6,99 €,
     tf_famille_mois_f6 11,99 € et tf_famille_mois_f12 9,99 €, au même niveau d'abonnement plus bas dans le groupe.
     Apple ne baisse pas le prix tout seul selon l'ancienneté : après 6 mois puis 1 an d'abonnement continu, l'app propose
     « Passer à mon prix fidélité » (un geste + Face ID) ; c'est un passage à une formule moins chère, appliqué au prochain renouvellement.
     Ces produits ne sont jamais montrés aux nouveaux abonnés.
   RevenueCat : droit d'accès « plus », offre « default » avec ces produits.
   Après l'essai, gratuit (Antoine, 14/12 puis 16/12/2026) : 1 profil, journal des calories AVEC scan, « Ta journée » simple,
   2 plats par semaine (jours fixes), liste de courses simple avec dictée (sans commande drive), muscu libre + programme débutant 2 jours
   (créé avec deb:1, sa séance guidée reste ouverte), 1 routine d'étirements,
   historique et courbes sur 30 jours.
   Toque & Forme+ : repas en photo, plats illimités, choix du plat du jour, plan de cuisson et mode cuisine,
   import de recette, commande drive, coach complet (bilan du dimanche, objectifs ajustés chaque semaine, rappels intelligents),
   programmes, versions A à D, séance par muscle, tous les étirements guidés, historique complet, profils du foyer (Famille). AB.gate(clé) vérifie, et ouvre l'écran d'abonnement si besoin. */
(() => {
'use strict';
const RC_KEY = ''; // clé publique iOS RevenueCat (appl_…), à renseigner quand le compte Apple Developer existe
const $ = s => document.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const MM = () => window.MM;
const N = () => window.NATIVE;
const svg = (d, s = 20) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const CK = '<path d="m5 12.5 4.5 4.5L19 7.5"/>', XX = '<path d="M6 6l12 12M18 6 6 18"/>';

const PLANS = [['solo', 'Solo', 'Pour toi seul'], ['famille', 'Famille', 'Jusqu’à 6 personnes, un seul paiement']];
const COACHS = [['coach10', 'Coach', 'Jusqu’à 10 élèves'], ['coach30', 'Coach 30', 'De 11 à 30 élèves'], ['coachx', 'Coach illimité', 'Plus de 30 élèves']];
const COACH_AV = ['Tout Toque & Forme+ pour toi', 'Crée tes programmes : exercices de l’app ou les tiens, consignes, lien vidéo, charges en % du max', 'Envoie-les par code : ton élève les reçoit dans son app, protégés (pas de copie)', 'Suis ses séances en direct, série par série', 'Reçois son ressenti, ses douleurs et ses notes après chaque séance', 'Le bilan de la semaine de chaque élève, avec les priorités et les alertes', 'Donne ton retour sur chaque séance (Bien, À revoir) et réponds-lui', 'Règle ses calories et ses protéines, vois sa moyenne de repas s’il l’accepte', 'Coache-le en salle : tu notes la séance, elle arrive dans son historique', 'Tes élèves ne paient rien']
const isCoach = () => ST.plan.startsWith('coach');
/* Ce qui reste gratuit, et pourquoi on demande l'abonnement */
const LIMITS = { plats: 2 };
const ESSAI_J = 14;
const WHY = { comm: 'En gratuit, tu copies 2 séances par semaine.', plats: 'En gratuit, tu choisis 2 plats par semaine.', coach: 'Le coach complet (bilan du dimanche, objectifs ajustés chaque semaine) fait partie de Toque & Forme+.', muscle: 'La séance par muscle fait partie de Toque & Forme+. La muscu libre reste gratuite.', etir: 'Tous les étirements guidés font partie de Toque & Forme+. La routine « Tout le corps » reste gratuite.', platjour: 'Choisir ton plat préparé le jour même fait partie de Toque & Forme+. En gratuit, les plats suivent des jours fixes.', drive: 'La lecture de ta commande drive fait partie de Toque & Forme+. Ta liste de courses reste gratuite.', cuisson: 'Le plan de cuisson pas à pas fait partie de Toque & Forme+.', import: 'L’import de recettes fait partie de Toque & Forme+.', prog: 'Ce programme fait partie de Toque & Forme+. Le programme débutant 2 jours et la muscu libre restent gratuits.', photo: 'Le repas en photo (calories estimées par l’IA) fait partie de Toque & Forme+.', foyer: 'Plusieurs profils dans le foyer : c’est la formule Famille.' };

let ST = { open: false, plan: 'solo', per: 'an', off: null, busy: false, premium: false, code: '', why: '', ent: null };
/* Prix fidélité : [mois d'abonnement continu, suffixe du produit] */
const FID = [[6, 'f6'], [12, 'f12']];

async function init() {
 const n = N(); if (!n?.store || !RC_KEY) return;
 // identifiant anonyme créé par RevenueCat : aucune donnée personnelle transmise
 if (!(await n.store.configure(RC_KEY, null))) return;
 ST.off = await n.store.offering(); refresh(await n.store.info());
}
function refresh(info) { ST.ent = info?.entitlements?.active?.plus || null; ST.coach = !!info?.entitlements?.active?.coach; ST.premium = !!ST.ent; MM()?.rerender?.(); }
const pkgOf = (plan, per) => (ST.off?.availablePackages || []).find(p => p.product?.identifier === `tf_${plan}_${per === 'an' ? 'an' : 'mois'}`);
const fidPkg = (plan, suf) => (ST.off?.availablePackages || []).find(p => p.product?.identifier === `tf_${plan}_mois_${suf}`);
/* Abonné au mois depuis assez longtemps pour un prix fidélité plus bas que le sien : { pk, mois } ou null */
function fidDue() {
 const e = ST.ent; if (!e?.productIdentifier || !e.originalPurchaseDate) return null;
 const m = /^tf_(solo|famille)_mois(?:_(f\d+))?$/.exec(e.productIdentifier); if (!m) return null;
 const mois = (Date.now() - new Date(e.originalPurchaseDate)) / (30.44 * 864e5), cur = FID.findIndex(f => f[1] === m[2]);
 let best = null; FID.forEach(([n, suf], i) => { if (i > cur && mois >= n) { const pk = fidPkg(m[1], suf); if (pk) best = { pk, mois: n }; } });
 return best;
}
const enabled = () => !!(RC_KEY && N()?.store?.ready && ST.off);
/* Essai de 14 jours dans l'app, sans carte : démarre au premier lancement une fois l'abonnement branché.
   Le serveur garde la date (tf_essai) ; le téléphone n'en a qu'une copie, pour que l'essai se termine aussi sans réseau. */
let essT = 0;
function essaiDebut() {
 let e = null; try { e = JSON.parse(localStorage.getItem('tf_essai') || 'null'); } catch (x) {}
 const garde = v => { try { localStorage.setItem('tf_essai', JSON.stringify(v)); } catch (x) {} return v; };
 if (!e || isNaN(new Date(e.d))) e = garde({ d: new Date().toISOString() });
 const fn = MM()?.fn;
 if (!e.srv && fn?.url && Date.now() - essT > 6e4) {
  essT = Date.now();
  (async () => {
   const r = await fetch(`${fn.url}/rest/v1/rpc/tf_essai`, { method: 'POST', headers: { apikey: fn.key, Authorization: 'Bearer ' + await fn.token(), 'Content-Type': 'application/json' }, body: '{}' });
   const d = r.ok ? await r.json() : null; if (!d || isNaN(new Date(d))) return;
   garde({ d, srv: 1 }); MM()?.rerender?.();
  })().catch(() => {});
 }
 return new Date(e.d);
}
function essaiJours() {
 if (!RC_KEY || !MM()?.S) return ESSAI_J;
 return Math.min(ESSAI_J, Math.max(0, ESSAI_J - Math.floor((Date.now() - essaiDebut()) / 864e5)));
}
const enEssai = () => essaiJours() > 0;
/* Vrai si c'est permis, sans rien ouvrir (cartes, rappels, courbes) */
const can = () => ST.premium || !RC_KEY || enEssai() || !!window.SR?.gift?.();
/* Historique gratuit : 30 jours. Renvoie la date de début (AAAA-MM-JJ), ou '' si tout est visible */
function since() { if (can()) return ''; const d = new Date(Date.now() - 30 * 864e5), z = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`; }
/* Points d'une courbe [[date, valeur]…] limités aux 30 derniers jours en gratuit (au moins 2 points pour tracer) */
function histo(pts) { const c = since(); if (!c) return pts; const f = pts.filter(p => String(p[0]) >= c); return f.length >= 2 ? f : pts.slice(-2); }

/* Carte d'accès depuis Objectifs */
function card() {
 const fd = fidDue();
 if (fd) return `<div class="card tf-plus-c tf-fid"><b>Ton prix fidélité est prêt</b><p class="mut" style="margin:4px 0 10px;font-size:var(--t-s)">Merci d’être là depuis ${fd.mois === 12 ? '1 an' : fd.mois + ' mois'} ! Passe à ${esc(fd.pk.product.priceString)} par mois. Le nouveau prix s’applique à ton prochain renouvellement.</p><button class="p big" data-ab="fid">Passer à ${esc(fd.pk.product.priceString)} par mois</button></div>`;
 if (ST.premium) return `<div class="card tf-plus-c"><b>Toque & Forme+ actif</b><p class="mut" style="margin:4px 0 10px;font-size:var(--t-s)">Merci ! Tu peux gérer ou résilier ton abonnement à tout moment dans les réglages de ton compte Apple.</p><button class="big" data-ab="manage">Gérer mon abonnement</button></div>`;
 const j = RC_KEY ? essaiJours() : 0;
 return `<button class="card tf-plus-c tf-plus-btn" data-ab="open"><b>Toque & Forme+</b><span class="mut">${j ? `Essai gratuit : encore ${j} jour${j > 1 ? 's' : ''} avec toute l’app.` : 'Scan, plats illimités, plan de cuisson, tous les programmes.'}</span></button>`;
}

/* Écran d'abonnement pensé pour la conversion (TikTok « J'optimise la conversion de cette page », 14/12/2026) :
   bascule Mois/Année avec le vrai % d'économie, 2 cartes de formule, prix mensuel équivalent barré face au tarif mensuel,
   « Tu économises X € par an », gros bouton d'essai, ligne de réassurance, tableau Gratuit / Plus.
   Tout est calculé depuis les prix de l'App Store : aucun chiffre écrit en dur, aucune promesse qu'Apple ne tient pas. */
const TABLE = [['Journal et scan des codes-barres', '✓', '✓'], ['« Ta journée »', 'Simple', 'Avec le coach'], ['Repas en photo (IA)', '', '✓'], ['Plats par semaine', '2', 'Illimités'], ['Plat du jour au choix', '', '✓'], ['Plan de cuisson et mode cuisine', '', '✓'], ['Import de recettes (TikTok, Insta…)', '', '✓'], ['Liste de courses et dictée', '✓', '✓'], ['Commande drive lue en photo', '', '✓'], ['Bilan du dimanche, objectifs ajustés', '', '✓'], ['Rappels intelligents', '', '✓'], ['Muscu libre', '✓', '✓'], ['Programmes', 'Corps entier et Perdre du gras', 'Tous'], ['Séance par muscle', '', '✓'], ['Étirements guidés', '1 routine', 'Tous'], ['Historique et courbes', '30 jours', 'Complet'], ['Profils dans le foyer', '1', 'Jusqu’à 6*'], ['Publicité dans Découvrir', 'Oui', 'Aucune']];
const money = (v, cur) => { try { return new Intl.NumberFormat('fr-FR', { style: 'currency', currency: cur || 'EUR', minimumFractionDigits: v % 1 ? 2 : 0 }).format(v); } catch (e) { return v.toFixed(2).replace('.', ',') + ' €'; } };
function calc(plan) {
 const m = pkgOf(plan, 'mois')?.product, a = pkgOf(plan, 'an')?.product; if (!m || !a) return null;
 const cur = a.currencyCode || m.currencyCode, an12 = Math.ceil(a.price / 12 * 100) / 100, eco = Math.floor(m.price * 12 - a.price);
 return { m, a, cur, an12, eco, pct: Math.floor((1 - a.price / (m.price * 12)) * 100) };
}
/* Offre de lancement = offre d'introduction Apple payante (ex. −20 % la 1re année). null s'il n'y en a pas (ou si ce compte l'a déjà eue : RevenueCat ne la renvoie alors plus). */
function lance(pr) {
 const ip = pr?.introPrice; if (!ip || !(ip.price > 0) || !(ip.price < pr.price)) return null;
 const n = ip.periodNumberOfUnits * (ip.cycles || 1), u = ({ DAY: 'jour', WEEK: 'semaine', MONTH: 'mois', YEAR: 'an' })[ip.periodUnit] || '';
 const duree = u === 'an' ? (n === 1 ? 'la 1re année' : `les ${n} premières années`) : u === 'mois' ? (n === 1 ? 'le 1er mois' : `les ${n} premiers mois`) : `${n} ${u}${n > 1 ? 's' : ''}`;
 return { pct: Math.floor((1 - ip.price / pr.price) * 100), prix: ip.priceString, duree };
}
function fidLine(k) {
 const L = FID.map(([n, suf]) => [n, fidPkg(k, suf)?.product]).filter(x => x[1]); if (!L.length) return '';
 return `<span class="tf-abpl-f">Plus tu restes, moins tu paies : ${L.map(([n, p]) => `${esc(p.priceString)} après ${n === 12 ? '1 an' : n + ' mois'}`).join(', ')}</span>`;
}
/* Aperçu des formules quand l'App Store n'est pas là (web, avant le lancement) : prix prévus, rien à acheter */
const PREVU = { solo: [9.99, 62.99], famille: [13.99, 91.99], coach10: [14.99, 134.99], coach30: [24.99, 224.99], coachx: [39.99, 359.99] };
function apercu() {
 const an = ST.per === 'an', L = isCoach() ? COACHS : [['gratuit', 'Gratuit', 'Journal, scan, liste de courses, muscu libre'], ...PLANS], ref = PREVU[isCoach() ? 'coach10' : 'solo'], pct = Math.floor((1 - ref[1] / (ref[0] * 12)) * 100);
 return `<div class="seg tf-per" role="radiogroup" aria-label="Durée"><button data-ab="per" data-v="mois" class="${an ? '' : 'on'}" role="radio" aria-checked="${!an}">Au mois</button><button data-ab="per" data-v="an" class="${an ? 'on' : ''}" role="radio" aria-checked="${an}">À l’année <span class="tf-badge">−${pct} %</span></button></div>
  <div class="tf-abpls" role="radiogroup" aria-label="Formule">${L.map(([k, l, d]) => { const p = PREVU[k], on = ST.plan === k || (k === 'gratuit' && ST.plan === 'gratuit');
   return `<button class="tf-abpl${on ? ' on' : ''}" data-ab="plan" data-v="${k}" role="radio" aria-checked="${on}">${k === 'solo' ? '<span class="tf-abpl-b">Conseillé</span>' : ''}<span class="tf-abpl-r" aria-hidden="true"></span><span class="tf-abpl-n">${l}</span><span class="tf-abpl-d">${d}</span>
   <span class="tf-abpl-p">${p ? `${an ? `<s>${money(p[0])}</s> ` : ''}<b>${money(an ? Math.ceil(p[1] / 12 * 100) / 100 : p[0])}</b><small> /mois</small>` : '<b>0 €</b><small> pour toujours</small>'}</span>${p && an ? `<span class="tf-abpl-e">${money(p[1])} par an · tu économises ${money(Math.floor(p[0] * 12 - p[1]))}</span>` : ''}</button>`; }).join('')}</div>`;
}
function planCard(k, l, d) {
 const c = calc(k); if (!c) return '';
 const on = ST.plan === k, an = ST.per === 'an', pr = an ? c.a : c.m;
 return `<button class="tf-abpl${on ? ' on' : ''}" data-ab="plan" data-v="${k}" role="radio" aria-checked="${on}">
  ${k === 'solo' ? '<span class="tf-abpl-b">Conseillé</span>' : ''}<span class="tf-abpl-r" aria-hidden="true"></span>
  <span class="tf-abpl-n">${l}</span><span class="tf-abpl-d">${d}</span>
  <span class="tf-abpl-p">${an ? `<s aria-label="au lieu de ${esc(money(c.m.price, c.cur))} au mois">${esc(money(c.m.price, c.cur))}</s> ` : ''}<b>${esc(money(an ? c.an12 : c.m.price, c.cur))}</b><small> /mois</small></span>
  ${an ? `<span class="tf-abpl-e">${esc(pr.priceString)} par an · tu économises ${esc(money(c.eco, c.cur))}</span>` : `<span class="tf-abpl-e tf-abpl-e2">Sans engagement, arrête quand tu veux</span>`}
  ${!an ? fidLine(k) : ''}${lance(pr) ? `<span class="tf-abpl-l">Lancement −${lance(pr).pct} % : ${esc(lance(pr).prix)} ${lance(pr).duree}</span>` : ''}</button>`;
}
/* Objectif daté du profil, rappelé sur l'écran d'abonnement. Rien si la date est passée, l'objectif a changé ou la date ne permet pas d'y arriver. */
function but() {
 const p = window.MX?.profil?.(), c = p?.cible; if (!c?.date || c.goal !== p.goal) return '';
 const d = new Date(c.date + 'T12:00'), sem = (d - Date.now()) / 6048e5;
 if (!(sem > 0) || Math.abs(c.kg0 - c.kg) > c.v * sem * 1.05 + 0.5) return '';
 return `<p class="tf-but"><small>Ton objectif</small><b>${String(c.kg).replace('.', ',')} kg d’ici le ${d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }).replace(/^1 /, '1er ')}</b></p>`;
}
function sheet() {
 const s = $('#abm .sheet'); if (!s) return;
 const on = enabled(), pk = on ? pkgOf(ST.plan, ST.per) : null, pr = pk?.product, c = on ? calc(ST.plan) : null;
 const lc = lance(pr), per = ST.per === 'an' ? 'an' : 'mois', j = RC_KEY && !ST.premium ? essaiJours() : 0;
 const tab = `<h4 class="tf-cmp-t">Gratuit ou Plus ?</h4><table class="tf-cmp"><thead><tr><th scope="col"><span class="sr">Fonction</span></th><th scope="col">Gratuit</th><th scope="col">Plus</th></tr></thead><tbody>${TABLE.map(([f, g, p]) => `<tr><th scope="row">${f}</th><td>${g === '✓' ? svg(CK, 18) + '<span class="sr">Oui</span>' : g || '<span aria-hidden="true">–</span><span class="sr">Non</span>'}</td><td>${p === '✓' ? svg(CK, 18) + '<span class="sr">Oui</span>' : p}</td></tr>`).join('')}</tbody></table><p class="tf-note">* Avec la formule Famille et le Partage familial d’Apple.</p>`;
 s.innerHTML = `<div class="row"><h3 class="grow tf-plus-t" id="abt">Toque & Forme+</h3><button class="tf-x" data-ab="close" aria-label="Fermer">${svg(XX)}</button></div>
  <div class="seg tf-qui" role="radiogroup" aria-label="Pour qui"><button data-ab="qui" data-v="moi" class="${isCoach() ? '' : 'on'}" role="radio" aria-checked="${!isCoach()}">Pour moi ou ma famille</button><button data-ab="qui" data-v="coach" class="${isCoach() ? 'on' : ''}" role="radio" aria-checked="${isCoach()}">Je suis coach</button></div>
  <p class="tf-sub">${isCoach() ? 'Suis tes élèves en salle et à la maison : programmes, retours, alimentation. Eux ne paient rien.' : 'Tes repas de la semaine prêts le dimanche, et tes séances qui progressent toutes seules.'}</p>
  ${isCoach() ? '' : but()}
  ${ST.why ? `<p class="ban" style="margin:6px 0 10px">${esc(ST.why)}</p>` : RC_KEY && !ST.premium ? `<p class="ban" style="margin:6px 0 10px">${j ? `Ton essai gratuit : encore ${j} jour${j > 1 ? 's' : ''} avec toute l’app, sans carte bancaire.` : `Tes ${ESSAI_J} jours d’essai sont finis. Le journal, la liste de courses et la muscu libre restent gratuits.`}</p>` : ''}
  ${on && c ? `<div class="seg tf-per" role="radiogroup" aria-label="Durée"><button data-ab="per" data-v="mois" class="${per === 'mois' ? 'on' : ''}" role="radio" aria-checked="${per === 'mois'}">Au mois</button><button data-ab="per" data-v="an" class="${per === 'an' ? 'on' : ''}" role="radio" aria-checked="${per === 'an'}">À l’année <span class="tf-badge">−${c.pct} %</span></button></div>
   <div class="tf-abpls" role="radiogroup" aria-label="Formule">${(isCoach() ? COACHS : PLANS).map(p => planCard(...p)).join('')}</div>
   <button class="p big tf-cta" data-ab="buy" ${ST.busy ? 'disabled' : ''}>${lc ? `S’abonner à −${lc.pct} %` : 'S’abonner'}</button>
   <p class="tf-then">${lc ? `${esc(lc.prix)} ${lc.duree}, puis ${esc(pr.priceString)} par ${per}.` : `${esc(pr.priceString)} par ${per}.`}</p>
   <ul class="tf-rea"><li>${svg('<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>', 16)}Paiement sécurisé par Apple</li><li>${svg(CK, 16)}Sans engagement</li><li>${svg('<circle cx="12" cy="12" r="8"/><path d="m6.5 6.5 11 11"/>', 16)}Zéro pub avec Forme+</li></ul>
   ${isCoach() ? `<h4 class="tf-cmp-t">Dans la formule Coach</h4><ul class="tf-adv">${COACH_AV.map(a => `<li>${svg(CK, 18)}<span>${a}</span></li>`).join('')}</ul>` : tab}
   <p class="tf-legal">Abonnement à renouvellement automatique : ${lc ? `${esc(lc.prix)} ${lc.duree}, puis ` : ''}${esc(pr.priceString)} par ${per}, prélevé sur ton compte Apple. Il se renouvelle sauf résiliation au moins 24 h avant la fin de la période en cours, depuis les réglages de ton compte Apple. Rétractation et remboursement : auprès d’Apple, sous 14 jours. <a href="conditions.html">Conditions d’utilisation (EULA)</a> · <a href="cgv.html">Conditions de vente</a> · <a href="confidentialite.html">Confidentialité</a></p>
   <details class="tf-more"${ST.code ? ' open' : ''}><summary>Un code, ou déjà abonné ?</summary>
    <label class="tf-lab" for="abcode">Code d’un créateur (facultatif)</label><div class="row"><input id="abcode" value="${esc(ST.code)}" autocapitalize="characters" autocomplete="off" placeholder="Ex. JULIEFIT"><button data-ab="redeem">Code cadeau</button></div>
    <div class="row" style="margin-top:12px"><button class="grow" data-ab="restore">Restaurer mes achats</button></div></details>`
  : `${apercu()}${isCoach() && !RC_KEY ? `<button class="p big tf-cta" data-ab="coachtest">${coachOk() ? 'Ouvrir le mode coach' : 'Activer le mode coach'}</button>` : ''}<div class="ban" style="margin-top:12px">${N() ? 'L’abonnement arrive bientôt. En attendant, tout est gratuit.' : 'Prix prévus au lancement de l’app iPhone. En attendant, tout est gratuit.'}</div>${isCoach() ? `<h4 class="tf-cmp-t">Dans la formule Coach</h4><ul class="tf-adv">${COACH_AV.map(a => `<li>${svg(CK, 18)}<span>${a}</span></li>`).join('')}</ul>` : tab}`}`;
}
function open() {
 if (masque() || $('#abm')) return; ST.open = true;
 document.body.insertAdjacentHTML('beforeend', `<div id="abm" style="position:fixed;inset:0;z-index:30;display:flex;align-items:flex-end;justify-content:center;background:rgba(23,33,28,.32)"><div class="sheet" role="dialog" aria-modal="true" aria-labelledby="abt"></div></div>`);
 sheet(); $('#abm [data-ab=close]')?.focus();
}
function close() { $('#abm')?.remove(); ST.open = false; ST.why = ''; }
/* Vrai si c'est permis ; sinon ouvre l'abonnement avec la raison. Tant que RC_KEY est vide, tout est permis. */
function gate(k, n) { if (can()) return true; if (k === 'plats' && (n ?? 0) <= LIMITS.plats) return true; ST.why = WHY[k] || ''; if (ST.plan === 'solo' && k === 'foyer') ST.plan = 'famille'; open(); sheet(); return false; }

document.addEventListener('click', async e => {
 const b = e.target.closest('[data-ab]'); if (!b) { if (e.target.id === 'abm') close(); if (e.target.id === 'stm') tipFermer(); return; }
 const a = b.dataset.ab, n = N(), m = MM();
 if (a === 'open') open();
 else if (a === 'soutien') tipOpen();
 else if (a === 'tipclose') tipFermer();
 else if (a === 'tip') tipBuy(b.dataset.v);
 else if (a === 'close') close();
 else if (a === 'coachtest') { localStorage.setItem('tf_coach_offre', '1'); close(); m?.rerender?.(); window.CO?.open?.(); }
 else if (a === 'plan') { ST.plan = b.dataset.v; sheet(); }
 else if (a === 'qui') { ST.plan = b.dataset.v === 'coach' ? 'coach10' : 'solo'; sheet(); }
 else if (a === 'per') { ST.per = b.dataset.v; sheet(); }
 else if (a === 'manage') n?.store?.manage();
 else if (a === 'fid') { const fd = fidDue(); if (!fd || ST.busy) return; ST.busy = true; try { const i = await n.store.buy(fd.pk); refresh(i); m?.toast?.('C’est fait : ton prix fidélité s’applique au prochain renouvellement'); } catch (er) { if (!er?.userCancelled && !/cancel/i.test(er?.message || '')) m?.toast?.('Changement non abouti : rien n’a changé'); } ST.busy = false; }
 else if (a === 'redeem') n?.store?.redeem();
 else if (a === 'restore') { try { const i = await n.store.restore(); refresh(i); m?.toast?.(ST.premium ? 'Abonnement restauré' : 'Aucun abonnement trouvé pour ce compte Apple'); if (ST.premium) close(); } catch (er) { m?.toast?.('Restauration impossible pour le moment'); } }
 else if (a === 'buy') {
  const pk = pkgOf(ST.plan, ST.per); if (!pk || ST.busy) return;
  ST.code = ($('#abcode')?.value || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 20);
  ST.busy = true; sheet();
  try { if (ST.code) await n.store.creator(ST.code); const i = await n.store.buy(pk); refresh(i); if (ST.premium) { close(); m?.toast?.('Bienvenue dans Toque & Forme+'); } }
  catch (er) { if (!er?.userCancelled && !/cancel/i.test(er?.message || '')) m?.toast?.('Achat non abouti : rien n’a été prélevé'); }
  ST.busy = false; if (ST.open) sheet();
 }
});
document.addEventListener('keydown', e => { if (e.key === 'Escape') { if ($('#abm')) close(); tipFermer(); } });

/* « Soutenir l'app » : merci facultatif, achat unique Apple (consommables tf_merci_1/2/3 à créer dans App Store Connect).
   Ne débloque rien. Sur le web, les montants sont montrés mais rien n'est à payer (Apple : aucun autre moyen de paiement). */
const MERCIS = [['tf_merci_1', 'Un café', '1,99 €'], ['tf_merci_2', 'Un repas', '4,99 €'], ['tf_merci_3', 'Un grand merci', '9,99 €']];
let TIPS = [], tipBusy = false;
const tipFermer = () => $('#stm')?.remove();
function tipSheet() {
 const s = $('#stm .sheet'); if (!s) return;
 const on = !!(N() && RC_KEY);
 s.innerHTML = `<div class="row"><h3 class="grow" id="stt">Soutenir l’app</h3><button class="tf-x" data-ab="tipclose" aria-label="Fermer">${svg(XX)}</button></div>
  <p>Toque & Forme est faite par une petite équipe. Si elle t’aide, tu peux donner un coup de pouce, une seule fois, quand tu veux.</p>
  ${MERCIS.map(([id, l, prix]) => { const pr = TIPS.find(x => x.identifier === id); return `<button class="big tf-tip" data-ab="tip" data-v="${id}" ${on && pr && !tipBusy ? '' : 'disabled'}><span class="grow">${l}</span><b>${esc(pr?.priceString || prix)}</b></button>`; }).join('')}
  <p class="mut" style="font-size:var(--t-s)">${on ? 'Paiement unique par Apple. Cela ne débloque rien : c’est juste un merci.' : 'Le paiement s’ouvrira avec l’app iPhone. Rien à payer pour le moment.'}</p>`;
}
async function tipOpen() {
 if (masque() || $('#stm')) return;
 document.body.insertAdjacentHTML('beforeend', `<div id="stm" style="position:fixed;inset:0;z-index:30;display:flex;align-items:flex-end;justify-content:center;background:rgba(23,33,28,.32)"><div class="sheet" role="dialog" aria-modal="true" aria-labelledby="stt"></div></div>`);
 tipSheet(); $('#stm [data-ab=tipclose]')?.focus();
 if (N() && RC_KEY) { TIPS = await N().store.tips(MERCIS.map(x => x[0])); tipSheet(); }
}
async function tipBuy(id) {
 const pr = TIPS.find(x => x.identifier === id); if (!pr || tipBusy) return;
 tipBusy = true; tipSheet();
 try { await N().store.tip(pr); tipFermer(); MM()?.toast?.('Merci beaucoup, ça nous aide vraiment !'); }
 catch (er) { if (!er?.userCancelled && !/cancel/i.test(er?.message || '')) MM()?.toast?.('Paiement non abouti : rien n’a été prélevé'); }
 tipBusy = false; tipSheet();
}

/* Mode coach : réservé à la formule Coach. Tant que l'abonnement n'est pas branché, on l'active à la main depuis l'écran d'abonnement. */
const coachOk = () => RC_KEY ? !!ST.coach : !!(localStorage.getItem('tf_coach_offre') || localStorage.getItem('tf_coach_on'));
// App iPhone tant que les achats ne sont pas ouverts : ni écran ni bouton d'abonnement (Apple refuse un écran qui ne vend rien)
const masque = () => !!window.NATIVE && !RC_KEY;
if (masque()) document.documentElement.classList.add('tf-noabo');
window.AB = { get soutien() { return !masque(); }, get coach() { return coachOk(); }, pubs: () => !masque() && (!RC_KEY || (!coachOk() && !can())), /* tant que rien ne se vend, tout le monde les voit (coach compris) */ card, open, init, gate, can, since, histo, LIMITS, essaiJours, get premium() { return ST.premium || !RC_KEY; } };
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
