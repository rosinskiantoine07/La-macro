/* Toque & Forme — Coachs près de chez toi
   L'utilisateur donne sa ville (jamais son adresse ni son GPS), voit les coachs vérifiés autour et leur envoie une demande.
   Le coach s'inscrit lui-même ; sa fiche n'apparaît qu'une fois sa carte professionnelle vérifiée.
   Serveur : server/supabase/annuaire.sql (fonctions tf_annuaire_*). La liste des communes (villes.js) reste dans l'app. */
(() => {
'use strict';
const U = window.CO?._ui; if (!U) return;
const { SCR, shell, head, go, back, redraw, esc, norm, toast, svg, IC } = U;
const $ = s => document.querySelector(s);
const MM = () => window.MM;
const moi = () => window.MM?.S?.mxp?.[window.MX?.me?.()] || {};
const api = (f, b) => { const t = MM()?.tf?.annuaire; return t ? t(f, b || {}) : Promise.reject(new Error('Il faut un compte Toque & Forme')); };
const LS = { get: k => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} } };
/* Réservé aux majeurs : masqué si le profil indique moins de 18 ans */
const mineur = () => { const a = +moi().age; return a > 0 && a < 18; };
const dispo = () => !!MM()?.tf?.annuaire && !mineur();
const PIN = '<path d="M12 21s-7-5.4-7-11a7 7 0 0 1 14 0c0 5.6-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/>';
const SPEC = { poids: 'Perte de poids', muscle: 'Muscle', forme: 'Remise en forme', debutant: 'Débutants', nutrition: 'Nutrition', domicile: 'À domicile' };
const OBJ = { perdre: 'Perdre du poids', muscle: 'Prendre du muscle', prendre: 'Prendre du poids', forme: 'Être en forme' };

/* ---------- Villes ---------- */
let VL = null, charge = null;
const charger = () => charge || (charge = new Promise((ok, ko) => { if (window.VILLES) return ok(); const s = document.createElement('script'); s.src = 'villes.js'; s.onload = ok; s.onerror = () => { charge = null; ko(new Error('liste des villes indisponible')); }; document.head.appendChild(s); }));
const cle = s => norm(s).replace(/\bst\b/g, 'saint').replace(/\bste\b/g, 'sainte').replace(/[-'’ ]+/g, ' ');
function chercher(q) {
 const k = cle(q); if (k.length < 2 || !window.VILLES) return [];
 VL = VL || window.VILLES.split('\n').map(l => { const [nom, cp, lat, lon] = l.split('|'); return { nom, cps: cp.split(','), lat: +lat, lon: +lon, k: cle(nom) }; });
 const chiffres = /^\d+$/.test(k), out = [], debut = [];
 for (const v of VL) { /* les plus peuplées d'abord ; un nom exact passe devant */
  if (chiffres ? v.cps.some(c => c.startsWith(k)) : v.k === k) out.push(v); else if (!chiffres && debut.length < 6 && v.k.startsWith(k)) debut.push(v);
  if (out.length >= 6) break;
 }
 return [...out, ...debut].slice(0, 6).map(v => ({ nom: v.nom, cp: chiffres ? v.cps.find(c => c.startsWith(k)) : v.cps[0], lat: v.lat, lon: v.lon }));
}
/* Champ « ville » réutilisable : on tape, on touche une proposition. poser(v) reçoit la ville choisie (ou null). */
const champs = new Map();
function champVille(id, v, poser, lab = 'Ville ou code postal') {
 champs.set(id, { poser, L: [] }); charger().catch(e => toast(e.message));
 return `<div class="an-ville"><label class="co-f">${lab}<input data-anv="${id}" value="${esc(v ? v.nom : '')}" autocomplete="off" placeholder="Nantes, 44000…" maxlength="60"></label><div class="an-sug" data-ans="${id}"></div></div>`;
}
document.addEventListener('input', async ev => {
 const i = ev.target.closest?.('[data-anv]'); if (!i) return; const c = champs.get(i.dataset.anv); if (!c) return;
 c.poser(null);
 await charger().catch(() => {});
 c.L = chercher(i.value);
 const box = $(`[data-ans="${i.dataset.anv}"]`); if (!box) return;
 box.innerHTML = c.L.map((v, n) => `<button type="button" data-an="choix" data-id="${i.dataset.anv}" data-n="${n}">${svg(PIN, 18)}<b>${esc(v.nom)}</b><span class="mut">${esc(v.cp)}</span></button>`).join('')
  || (i.value.trim().length > 2 && window.VILLES ? '<p class="mut">Aucune ville trouvée.</p>' : '');
});
/* Ma ville : dans le profil (partagée avec le foyer, comme le reste du profil), sinon sur ce téléphone */
const maVille = () => moi().ville || LS.get('tf_ville');
function garderVille(v) {
 LS.set('tf_ville', v); const id = window.MX?.me?.();
 if (id && MM()?.S?.mxp?.[id]) MM().setMany({ [`mxp.${id}.ville`]: v });
}

/* ---------- Liste ---------- */
const FILTRES = [['', 'Tous'], ['poids', 'Minceur'], ['muscle', 'Muscle'], ['distance', 'À distance']];
const puces = (k, L, on) => `<div class="an-chips" role="group">${L.map(([v, t]) => `<button type="button" class="${on(v) ? 'on' : ''}" aria-pressed="${on(v)}" data-an="${k}" data-v="${v}">${t}</button>`).join('')}</div>`;
const rond = (nom, i) => `<span class="co-pav an-av" style="background:${['#8A3D63', '#2F6F5E', '#3A66A3', '#B4593A'][i % 4]}" aria-hidden="true">${esc((nom || 'C')[0].toUpperCase())}</span>`;
const lieu = c => !c.proche && c.distanciel ? 'À distance' : `${c.ville}${c.km > 1 ? `, à ${c.km} km` : ''}${c.distanciel ? ' · aussi à distance' : ''}`;
const panne = e => `<div class="card"><p>${esc(/fetch|Failed|réseau/i.test(e?.message || '') ? 'Pas de réseau : réessaie dans un instant.' : /find the function|schema cache|PGRST202/i.test(e?.message || '') ? 'Les coachs arrivent bientôt : cette partie n’est pas encore ouverte.' : e?.message || 'Erreur')}</p><button class="big" data-co="retry">Réessayer</button></div>`;
let ST = { f: '', L: [] };
SCR.an_liste = async () => {
 const v = maVille(), titre = head('Coachs près de toi');
 if (mineur()) return shell(`${titre}<div class="card"><p>La mise en relation avec un coach est réservée aux personnes majeures.</p></div>`);
 if (!v) return shell(`${titre}<p class="mut">Donne ta ville pour voir les coachs autour de toi. Jamais ton adresse ni ton GPS.</p>${champVille('liste', null, x => { if (x) { garderVille(x); redraw(); } })}`);
 shell(`${titre}<p class="mut" role="status">Recherche…</p>`);
 let L, D;
 try { [L, D] = await Promise.all([api('liste', { p_lat: v.lat, p_lon: v.lon }), api('mes_demandes')]); } catch (e) { return shell(titre + panne(e)); }
 ST.L = L || []; ST.D = D || [];
 const vus = ST.L.filter(c => !ST.f || (ST.f === 'distance' ? c.distanciel : (c.spec || []).includes(ST.f)));
 shell(`${titre}
 <p class="an-ou">${svg(PIN, 16)} Autour de ${esc(v.nom)} <button class="co-link" data-an="ville">Changer</button></p>
 ${ST.D.length ? `<details class="co-det" ${ST.D.some(d => d.reponse) ? 'open' : ''}><summary>Mes demandes (${ST.D.length})</summary>${ST.D.map(d => `<div class="card an-dem"><b>${esc(d.nom)}</b><p class="mut">« ${esc(d.message)} »</p>${d.reponse ? `<p class="co-rt"><b>Réponse :</b> ${esc(d.reponse)}</p>` : '<p class="mut">Pas encore de réponse.</p>'}<button class="co-link" data-an="suppr" data-id="${esc(d.id)}">Effacer ma demande</button></div>`).join('')}</details>` : ''}
 ${puces('filtre', FILTRES, x => ST.f === x)}
 ${vus.map((c, i) => `<div class="card an-c"><div class="row">${rond(c.nom, i)}<span class="grow"><b>${esc(c.nom)}</b><small class="mut">${esc((c.spec || []).map(s => SPEC[s]).filter(Boolean).join(', ') || 'Coach sportif')}</small></span></div>
  <div class="row an-l"><span class="grow">${svg(PIN, 15)} ${esc(lieu(c))}</span><b>${esc(c.tarif)}</b></div>
  <div class="row"><span class="grow"><span class="an-ok">${svg('<path d="M20 6 9 17l-5-5"/>', 13)} Carte pro vérifiée</span></span><button class="p" data-an="fiche" data-id="${esc(c.id)}">Contacter</button></div></div>`).join('')
  || `<div class="card co-vide"><b>Pas encore de coach ici</b><p class="mut">${ST.f ? 'Essaie un autre filtre.' : 'Les premiers coachs arrivent. Tu en connais un ? Parle-lui de Toque & Forme.'}</p></div>`}
 <button class="co-link an-pied" data-an="moi">Tu es coach ? Apparais dans cette liste</button>`);
};
SCR.an_ville = async () => shell(`${head('Ta ville')}<p class="mut">Juste la ville, jamais ton adresse. Un coach ne la voit que si tu lui écris.</p>${champVille('change', maVille(), x => { if (x) { garderVille(x); back(); } })}`);

/* ---------- Contacter un coach ---------- */
SCR.an_fiche = async o => {
 const c = ST.L.find(x => x.id === o.id); if (!c) return back();
 const deja = (ST.D || []).find(d => d.coach === c.id), p = moi(), v = maVille(), obj = OBJ[p.goal === 'cut' || p.goal === 'slow' ? 'perdre' : p.goal === 'bulk' ? 'muscle' : p.goal === 'gain' ? 'prendre' : 'forme'];
 const tel = String(c.tel || '').replace(/[^+\d]/g, ''), insta = /^[\w.]{1,30}$/.test(c.insta || '') ? c.insta : '';
 shell(`${head(c.nom, `Coach à ${c.ville} · carte pro vérifiée`)}
 ${c.bio ? `<p>« ${esc(c.bio)} »</p>` : ''}${c.tarif ? `<p><b>${esc(c.tarif)}</b></p>` : ''}
 ${tel || insta ? `<div class="bar">${tel ? `<a class="an-btn" href="tel:${tel}">Appeler</a>` : ''}${insta ? `<a class="an-btn" href="https://www.instagram.com/${insta}" target="_blank" rel="noopener">Instagram</a>` : ''}</div>` : ''}
 ${deja ? '<div class="card"><p>Ta demande est envoyée. La réponse arrivera dans « Mes demandes ».</p></div>' : `
 <label class="co-f">Ton prénom<input id="anprenom" maxlength="40" value="${esc(p.name || '')}"></label>
 <label class="co-f">Ton message<textarea id="anmsg" rows="4" maxlength="500" placeholder="Bonjour, je voudrais…"></textarea></label>
 <div class="card an-part"><b>${esc(c.nom)} verra seulement</b><p class="mut">Ton prénom, ${v ? 'ta ville, ' : ''}ton message et ce que tu coches.</p>
  <label class="an-cb"><input type="checkbox" id="anobj"> Ton objectif : ${esc(obj.toLowerCase())}</label>
  <label class="co-f">Ton téléphone (facultatif)<input id="antel" type="tel" maxlength="20" autocomplete="tel"></label>
  <label class="an-cb"><input type="checkbox" id="anmaj"> J’ai 18 ans ou plus</label></div>
 <button class="p big" data-an="envoyer" data-id="${esc(c.id)}" data-obj="${esc(obj)}">Envoyer ma demande</button>
 <p class="mut pt-fine">Le coach est un professionnel indépendant. Tu le paies directement, pas via l’app.</p>`}
 <button class="co-link an-pied" data-an="signaler" data-id="${esc(c.id)}">Signaler ce coach</button>`);
};

/* ---------- Côté coach ---------- */
let F = null;
const STATUT = { attente: ['En cours de vérification', 'Ta fiche apparaîtra dès que ta carte professionnelle sera vérifiée.'], verifie: ['Fiche en ligne', 'Tu peux te retirer à tout moment.'], refuse: ['Fiche refusée', 'Vérifie ton nom et ton numéro de carte, puis enregistre à nouveau.'] };
const inp = (k, lab, max, attr = '') => `<label class="co-f">${lab}<input data-anf="${k}" maxlength="${max}" value="${esc(F[k] ?? '')}" ${attr}></label>`;
const cb = (k, lab) => `<label class="an-cb"><input type="checkbox" data-anf="${k}" ${F[k] ? 'checked' : ''}> ${lab}</label>`;
SCR.an_moi = async () => {
 const titre = head('Sois trouvé près de toi');
 if (!F) { shell(`${titre}<p class="mut" role="status">Chargement…</p>`);
  try { const r = await api('moi'); ST.moi = r; const f = r?.fiche;
   F = f ? { ...f, spec: f.spec || [], lieu: { nom: f.ville, lat: f.lat, lon: f.lon } } : { nom: window.MX?.who?.() || '', spec: [], rayon: 15, actif: true, distanciel: false, lieu: null }; } catch (e) { return shell(titre + panne(e)); } }
 const D = ST.moi?.demandes || [], s = ST.moi?.fiche && STATUT[ST.moi.fiche.statut];
 shell(`${titre}
 ${s ? `<div class="card an-statut"><b>${F.actif ? s[0] : 'Fiche masquée'}</b><p class="mut">${s[1]}</p></div>` : '<p class="mut">Les personnes près de chez toi te trouvent dans l’app et t’écrivent.</p>'}
 ${D.length ? `<h3>Demandes reçues (${D.length})</h3>${D.map(d => `<div class="card an-dem"><b>${esc(d.prenom)}</b><small class="mut">${esc([d.ville, d.objectif].filter(Boolean).join(' · '))}</small><p>« ${esc(d.message)} »</p>${d.tel ? `<p><a href="tel:${esc(d.tel.replace(/[^+\d]/g, ''))}">${esc(d.tel)}</a></p>` : ''}
   ${d.reponse ? `<p class="co-rt"><b>Ta réponse :</b> ${esc(d.reponse)}</p>` : `<label class="co-f">Ta réponse<textarea id="anr-${esc(d.id)}" rows="3" maxlength="500"></textarea></label><button class="p" data-an="repondre" data-id="${esc(d.id)}">Répondre</button>`}
   <button class="co-link" data-an="suppr" data-id="${esc(d.id)}">Effacer</button></div>`).join('')}<h3>Ma fiche</h3>` : ''}
 ${inp('nom', 'Nom affiché', 40)}
 ${champVille('coach', F.lieu, x => { F.lieu = x; }, 'Ta ville')}
 ${inp('rayon', 'Je me déplace jusqu’à (km)', 3, 'inputmode="numeric"')}
 ${cb('distanciel', 'Je propose aussi un suivi à distance')}
 <p class="mut an-lab">Spécialités</p>${puces('spec', Object.entries(SPEC), x => F.spec.includes(x))}
 <label class="co-f">Présentation<textarea data-anf="bio" rows="3" maxlength="300">${esc(F.bio || '')}</textarea></label>
 ${inp('tarif', 'Tarif affiché', 30, 'placeholder="dès 40 € la séance"')}
 ${inp('carte', 'Numéro de carte professionnelle (obligatoire, jamais affiché)', 30)}
 <p class="mut an-lab">Les demandes arrivent ici. Ajoute, si tu veux, des moyens de contact affichés sur ta fiche :</p>
 ${inp('tel', 'Téléphone professionnel', 20, 'type="tel"')}
 ${inp('insta', 'Instagram', 31, 'placeholder="@moncompte" autocapitalize="none"')}
 ${cb('actif', 'Apparaître dans la liste')}
 <button class="p big" data-an="enreg">Enregistrer</button>
 ${ST.moi?.fiche ? '<button class="co-link an-pied" data-an="retirer">Supprimer ma fiche et les demandes reçues</button>' : ''}`);
};
document.addEventListener('input', ev => { const i = ev.target.closest?.('[data-anf]'); if (i && F) F[i.dataset.anf] = i.type === 'checkbox' ? i.checked : i.value; });

/* ---------- Actions ---------- */
const ouvrir = scr => { if (scr === 'an_moi') F = null; go(scr); };
document.addEventListener('click', async ev => {
 const b = ev.target.closest?.('[data-an]'); if (!b) return; const a = b.dataset.an, id = b.dataset.id;
 try {
  if (a === 'choix') { const c = champs.get(id), v = c?.L[+b.dataset.n]; if (!v) return; const i = $(`[data-anv="${id}"]`); if (i) i.value = v.nom; const box = $(`[data-ans="${id}"]`); if (box) box.innerHTML = ''; return c.poser(v); }
  if (a === 'open') return window.AN.open();
  if (a === 'ville') return go('an_ville');
  if (a === 'filtre') { ST.f = b.dataset.v; return redraw(); }
  if (a === 'fiche') return go('an_fiche', { id });
  if (a === 'moi') return ouvrir('an_moi');
  if (a === 'spec') { const v = b.dataset.v; F.spec = F.spec.includes(v) ? F.spec.filter(x => x !== v) : [...F.spec, v]; b.classList.toggle('on'); return b.setAttribute('aria-pressed', F.spec.includes(v)); }
  if (a === 'envoyer') {
   if (!$('#anmaj').checked) return toast('La mise en relation est réservée aux 18 ans et plus');
   const message = $('#anmsg').value.trim(), prenom = $('#anprenom').value.trim(); if (!prenom) return toast('Écris ton prénom'); if (!message) return toast('Écris un message');
   if (window.PROPRE && !window.PROPRE(prenom, message)) return toast('Ce message contient une insulte : reformule-le');
   b.disabled = true;
   await api('demander', { p_coach: id, p: { prenom, message, ville: maVille()?.nom || '', objectif: $('#anobj').checked ? b.dataset.obj : '', tel: $('#antel').value.trim(), majeur: true } });
   toast('Demande envoyée'); return back();
  }
  if (a === 'suppr') { if (!confirm('Effacer cette demande ?')) return; await api('supprimer', { p_id: id }); if (ST.moi) ST.moi.demandes = ST.moi.demandes.filter(d => d.id !== id); return redraw(); }
  if (a === 'repondre') { const t = document.getElementById('anr-' + id).value.trim(); if (!t) return toast('Écris ta réponse'); if (window.PROPRE && !window.PROPRE(t)) return toast('Cette réponse contient une insulte : reformule-la'); await api('repondre', { p_id: id, p_texte: t }); ST.moi.demandes.find(d => d.id === id).reponse = t; toast('Réponse envoyée'); return redraw(); }
  if (a === 'signaler') { const m = prompt('Pourquoi signaler ce coach ?'); if (m === null) return; await api('signaler', { p_coach: id, p_motif: m }); toast('Merci, c’est signalé. Tu ne verras plus cette fiche.'); return back(); }
  if (a === 'enreg') {
   if (!F.lieu) return toast('Choisis ta ville dans la liste proposée');
   if (window.PROPRE && !window.PROPRE(F.nom || '', F.bio || '', F.tarif || '')) return toast('Ta fiche contient une insulte : reformule-la');
   b.disabled = true;
   const statut = await api('enregistrer', { p: { nom: F.nom, carte: F.carte || '', ville: F.lieu.nom, lat: F.lieu.lat, lon: F.lieu.lon, rayon: Math.round(+F.rayon) || 15, distanciel: !!F.distanciel, spec: F.spec, bio: F.bio || '', tarif: F.tarif || '', tel: F.tel || '', insta: F.insta || '', actif: !!F.actif } });
   toast(statut === 'verifie' ? 'Fiche enregistrée' : 'Fiche envoyée : elle sera vérifiée'); F = null; return redraw();
  }
  if (a === 'retirer') { if (!confirm('Supprimer ta fiche et les demandes reçues ?')) return; await api('retirer'); F = null; toast('Fiche supprimée'); return back(); }
 } catch (e) { b.disabled = false; toast(e.message || 'Erreur'); }
});

/* Depuis n'importe quel écran (douleur signalée, programme, page Muscu) */
window.AN = { dispo, champVille, maVille, open: () => { ST.f = ''; window.CO._ui.ouvrir('an_liste'); }, coach: () => ouvrir('an_moi'),
 bouton: (t = 'Trouver un coach') => dispo() && moi().voirCoachs !== false ? `<button type="button" class="s an-trouve" data-an="open">${t}</button>` : '' };
})();
