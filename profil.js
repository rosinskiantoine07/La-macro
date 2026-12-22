/* Toque & Forme : questionnaire d'arrivée, « Ton plan est prêt », objectif / programme / goûts dans le profil.
   Les réponses vont dans le profil (mxp.<id>) : but, sex, age, height, weight, act, goal, gr, targets, nogo, non, temps, sport. */
(() => {
'use strict';
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const me = () => window.MX?.me?.() || '', P = () => window.MX?.profil?.() || {};
const SKIP = () => 'tf_qz.' + me();
const vu = () => { try { return !!localStorage.getItem(SKIP()); } catch (e) { return true; } };
const marque = () => { try { localStorage.setItem(SKIP(), '1'); } catch (e) {} };
const save = o => window.MM?.setMany?.(Object.fromEntries(Object.entries(o).map(([k, v]) => [`mxp.${me()}.${k}`, v])));

const OBJ = [['perdre', 'Perdre du poids'], ['muscle', 'Prendre du muscle'], ['prendre', 'Prendre du poids'], ['forme', 'Garder la forme']];
const objDe = g => g === 'cut' || g === 'slow' ? 'perdre' : g === 'bulk' ? 'muscle' : g === 'gain' ? 'prendre' : 'forme';
const goalDe = (o, r) => o === 'perdre' ? (r === 'normal' ? 'cut' : 'slow') : o === 'muscle' ? 'bulk' : o === 'prendre' ? 'gain' : 'keep';
const BUTS = [['cuis', 'Préparer les repas de la maison', 'Planning, liste de courses, budget'], ['cal', 'Suivre ce que je mange', 'Calories et protéines'], ['muscu', 'Faire du sport', 'Programme et séances']];
const REG = [['vegetarien', 'Végé'], ['vegan', 'Vegan'], ['halal', 'Halal'], ['diabete', 'Diabète'], ['gluten', 'Sans gluten'], ['lactose', 'Sans lactose']];
const PASAIME = [['Poisson', 'poisson'], ['Pâtes', 'pates'], ['Épicé', 'epice'], ['Champignons'], ['Courgettes'], ['Oignons']];

/* Programme conseillé selon l'objectif, le niveau, la priorité, le lieu et le nombre de séances (règles dans muscu.js) */
function programme(obj, sp = {}) {
 if (!window.MU?.proposer) return null;
 const c = MU.composer({ obj, ...sp }), x = MU.proposer(c);
 if (x?.plus && window.AB && !AB.can()) return MU.proposer(MU.composer({ obj: obj === 'perdre' ? obj : 'forme', eq: sp.eq, n: sp.n }));
 return x;
}
const NIV = [['debutant', 'Je débute'], ['inter', '6 mois et +'], ['confirme', '2 ans et +']];
const PRI = [['tout', 'Tout le corps'], ['fessiers', 'Fessiers'], ['force', 'Force']];
const SPLIT = [['equilibre', 'Haut / Bas'], ['muscle', 'Un muscle par jour']];
const sportDe = q => ({ eq: q.eq, n: q.n, niv: q.niv, pri: q.pri, split: q.split, dur: q.dur });

/* ---------- Questionnaire ---------- */
let Q = null, back = null;
const SEANCE = [['20i', '20 min'], [30, '30 min'], [45, '45 min'], ['full', '1 h et +']];
/* seules les questions utiles aux réponses : repas seuls = pas de poids à donner, sport seul = pas de goûts */
const etapes = () => { const a = v => Q.but.includes(v); return ['but', ...(a('cal') || a('muscu') || !Q.but.length ? ['obj'] : []), ...(a('cuis') || a('cal') || !Q.but.length ? ['plat'] : []), ...(a('muscu') ? ['sport'] : []), 'plan']; };
function open() {
 const p = P(); back = document.activeElement;
 const b = (Array.isArray(p.but) ? p.but : []).filter(v => v !== 'course'); if (b.length && p.targets && !b.includes('cal')) b.push('cal'); /* anciens profils : ils suivaient déjà leurs calories */
 Q = { i: 0, but: b, obj: p.goal ? objDe(p.goal) : 'forme', r: p.goal === 'cut' || p.gr === 'normal' ? 'normal' : 'doux',
  sex: p.sex || '', age: p.age || '', height: p.height || '', weight: p.weight || '', act: p.act || 1.375,
  nogo: [...(p.nogo || [])], non: [...(p.non || [])], temps: p.temps || 0, eq: p.sport?.eq || 'salle', n: p.sport?.n || 3, niv: p.sport?.niv || 'debutant', pri: p.sport?.pri || 'tout', split: p.sport?.split || 'equilibre', dur: p.sport?.dur || 'full' };
 draw();
}
const fermer = () => { $('#qz')?.remove(); Q = null; document.body.style.overflow = ''; back?.focus?.(); };
const opt = (k, v, t, s, on) => `<button class="qz-opt${on ? ' on' : ''}${k === 'but' ? ' multi' : ''}" data-qz="${k}" data-v="${v}" aria-pressed="${on}"><span><b>${esc(t)}</b>${s ? `<small>${esc(s)}</small>` : ''}</span><i aria-hidden="true"></i></button>`;
const chips = (k, L, on, lab) => `<p class="qz-lab">${lab}</p><div class="qz-chips" role="group" aria-label="${lab}">${L.map(([v, t]) => `<button data-qz="${k}" data-v="${v}" class="${on(v) ? 'on' : ''}" aria-pressed="${on(v)}">${esc(t)}</button>`).join('')}</div>`;
/* un seul choix : cases de même largeur, une ligne par question */
const seg = (k, L, on, lab) => `<p class="qz-lab">${lab}</p><div class="qz-seg" style="--n:${L.length}" role="group" aria-label="${lab}">${L.map(([v, t]) => `<button data-qz="${k}" data-v="${v}" class="${on(v) ? 'on' : ''}" aria-pressed="${on(v)}">${esc(t)}</button>`).join('')}</div>`;
const champ = (k, l, v, u) => `<label>${l}<input data-qzi="${k}" inputmode="decimal" value="${esc(v)}" placeholder="${u}" autocomplete="off"></label>`;
const toi = () => { const n = v => +String(v).replace(',', '.'); return Q.sex && n(Q.age) >= 16 && n(Q.age) <= 100 && n(Q.height) >= 120 && n(Q.height) <= 230 && n(Q.weight) >= 30 && n(Q.weight) <= 300 ? { sex: Q.sex, age: n(Q.age), height: n(Q.height), weight: n(Q.weight), act: +Q.act } : null; };
const reglages = () => ({ ...toi(), goal: goalDe(Q.obj, Q.r), ...(Q.obj === 'prendre' ? { gr: Q.r } : {}) });

function draw() {
 if (!Q) return; const E = etapes(), e = E[Math.min(Q.i, E.length - 1)];
 let t = '', h = '', btn = 'Continuer';
 if (e === 'but') { t = 'Tu viens pour quoi ?'; h = '<p class="qz-m">Plusieurs choix possibles.</p>' + BUTS.map(([v, l, s]) => opt('but', v, l, s, Q.but.includes(v))).join('') + (window.CO && !back?.closest?.('#app') ? '<button class="qz-lien" data-qz="coach">J’ai un code coach</button>' : ''); }
 else if (e === 'obj') { t = 'Ton objectif'; h = `<div class="qz-2">${OBJ.map(([v, l]) => opt('obj', v, l, '', Q.obj === v)).join('')}</div>`
  + (Q.obj === 'perdre' || Q.obj === 'prendre' ? seg('r', [['doux', 'Doux'], ['normal', 'Normal']], v => Q.r === v, 'Rythme') : '')
  + seg('sex', [['h', 'Homme'], ['f', 'Femme']], v => Q.sex === v, 'Toi')
  + `<div class="qz-grid">${champ('age', 'Âge', Q.age, 'ans')}${champ('height', 'Taille', Q.height, 'cm')}${champ('weight', 'Poids', Q.weight, 'kg')}</div>`
  + seg('act', [[1.2, 'Très peu'], [1.375, 'Un peu'], [1.55, 'Souvent'], [1.725, 'Beaucoup']], v => +Q.act === +v, 'Tu bouges'); }
 else if (e === 'plat') { t = 'Ton assiette'; h = chips('reg', REG, v => Q.nogo.includes(v), 'Régime')
  + chips('pas', PASAIME.map(([l]) => [l, l]), v => { const [, tag] = PASAIME.find(x => x[0] === v); return tag ? Q.nogo.includes(tag) : Q.non.includes(v); }, 'Tu n’aimes pas')
  + seg('temps', [[15, '15 min'], [30, '30 min'], [0, 'Peu importe']], v => Q.temps === +v, 'Temps pour cuisiner'); }
 else if (e === 'sport') { t = 'Ton sport'; h = seg('eq', [['salle', 'En salle'], ['H', 'Haltères'], ['P', 'Sans matériel']], v => Q.eq === v, 'Ton matériel') + seg('n', [[2, '2'], [3, '3'], [4, '4'], [5, '5 et +']], v => Q.n === +v, 'Séances par semaine')
  + seg('dur', SEANCE, v => String(Q.dur) === String(v), 'Durée d’une séance') + seg('niv', NIV, v => Q.niv === v, 'Ton niveau') + seg('pri', PRI, v => Q.pri === v, 'Ta priorité')
  + (Q.niv !== 'debutant' && Q.pri === 'tout' && (Q.obj === 'muscle' || Q.obj === 'prendre') && Q.n >= 3 && Q.eq === 'salle' ? seg('split', SPLIT, v => Q.split === v, 'Comment tu aimes t’entraîner ?') : ''); btn = 'Voir mon plan'; }
 else { t = 'Ton plan est prêt'; h = plan(); btn = 'C’est parti'; }
 if (E[Q.i + 1] === 'plan') btn = 'Voir mon plan';
 const y = $('#qz .qz-b')?.scrollTop || 0, f = document.activeElement?.dataset?.qz, fv = document.activeElement?.dataset?.v;
 $('#qz')?.remove();
 document.body.insertAdjacentHTML('beforeend', `<div id="qz" role="dialog" aria-modal="true" aria-labelledby="qzt"><div class="qz-in">
  <div class="qz-top">${Q.i ? '<button data-qz="prec">‹ Retour</button>' : '<span></span>'}<button data-qz="passer">${e === 'plan' ? '' : 'Passer'}</button></div>
  <div class="qz-bar" aria-hidden="true"><i style="width:${Math.round((Q.i + 1) / E.length * 100)}%"></i></div>
  <div class="qz-b"><h2 id="qzt">${t}</h2>${h}</div>
  <button class="p big" data-qz="suiv">${btn}</button></div></div>`);
 document.body.style.overflow = 'hidden';
 $('#qz .qz-b').scrollTop = y;
 if (f) $(`#qz [data-qz="${f}"]${fv != null ? `[data-v="${CSS.escape(fv)}"]` : ''}`)?.focus();
}
function plan() {
 const u = toi(), r = u && window.MX?.calc?.(reglages()), pr = Q.but.includes('muscu') ? programme(Q.obj, sportDe(Q)) : null;
 const L = Q.but.includes('cuis') || Q.but.includes('cal') ? window.RP?.idees?.({ nogo: Q.nogo, non: Q.non }, goalDe(Q.obj, Q.r), Q.temps) || [] : [];
 return (Q.but.includes('cal') ? (r ? `<div class="qz-card hero"><small>Chaque jour</small><b class="qz-big">${r.kcal.toLocaleString('fr-FR')} kcal</b><small>${r.p} g de protéines · ${esc(OBJ.find(x => x[0] === Q.obj)[1].toLowerCase())}${Q.obj === 'perdre' && Q.r === 'doux' ? ' en douceur' : ''}</small></div>` : '<div class="qz-card"><b>Calories à calculer</b><small>Il manque ton sexe, ton âge, ta taille ou ton poids. Tu pourras les donner dans ton profil.</small></div>') : '')
  + (pr ? `<div class="qz-card"><small>Programme proposé</small><b>${esc(pr.nom)}</b><small>${esc(pr.sub)}</small><details class="qz-det"><summary>Voir les séances</summary>${pr.jours.map((j, k) => `<small>${k + 1}. ${esc(j)}</small>`).join('')}</details>${Q.dur !== 'full' ? `<small>Séances raccourcies à ${parseInt(Q.dur, 10)} min</small>` : ''}${window.MU?.actuel?.() ? '<small>Tu as déjà un programme : il est gardé. Tu peux changer dans Muscu.</small>' : '<small>Tu peux en choisir un autre dans Muscu.</small>'}</div>` : '')
  + (L.length ? `<p class="qz-lab">Des plats pour toi</p>${L.map(d => `<div class="qz-meal">${window.DA?.svg ? `<span>${DA.svg(d)}</span>` : ''}<span><b>${esc(d.nom)}</b><small>${d.kcal} kcal · ${d.p} g de protéines${d.min ? ` · ${d.min} min` : ''}</small></span></div>`).join('')}` : '');
}
function finir() {
 const u = toi(), muscu = Q.but.includes('muscu');
 const but = [...Q.but, ...((P().but || []).includes('course') ? ['course'] : [])];
 const extra = { but, nogo: Q.nogo, non: Q.non, temps: Q.temps, ...(muscu ? { sport: sportDe(Q) } : {}) };
 if (u && Q.but.includes('cal')) window.MX.applyGoals({ ...reglages(), ...extra });
 else save({ ...extra, goal: goalDe(Q.obj, Q.r), ...(u || {}) });
 if (muscu && !window.MU?.actuel?.()) { const pr = programme(Q.obj, sportDe(Q)); if (pr) MU.installer(pr, Q.dur); }
 else if (muscu) window.MU?.duree?.(Q.dur); /* le programme gardé suit aussi le temps choisi */
 marque(); fermer(); window.MM?.go?.(but.includes('cuis') && !but.includes('cal') ? 'repas' : 'jour');
}
function clic(k, v) {
 const bas = (L, x) => L.includes(x) ? L.filter(y => y !== x) : [...L, x];
 if (k === 'prec') Q.i--;
 else if (k === 'passer') { marque(); return fermer(); }
 else if (k === 'coach') { marque(); fermer(); return window.CO?.join(); }
 else if (k === 'suiv') { const E = etapes(), e = E[Q.i];
  if (e === 'but' && !Q.but.length) return window.MM?.toast?.('Choisis au moins une réponse');
  if (e === 'obj' && Q.but.includes('cal') && !toi()) return window.MM?.toast?.('Indique Homme ou Femme, ton âge (16 ans et plus), ta taille et ton poids');
  if (e === 'plan') return finir(); Q.i++; const s = $('#qz .qz-b'); if (s) s.scrollTop = 0; }
 else if (k === 'but') Q.but = bas(Q.but, v);
 else if (k === 'reg') Q.nogo = bas(Q.nogo, v);
 else if (k === 'pas') { const [l, tag] = PASAIME.find(x => x[0] === v); if (tag) Q.nogo = bas(Q.nogo, tag); else Q.non = bas(Q.non, l); }
 else if (k === 'temps' || k === 'n') Q[k] = +v;
 else if (k === 'dur') Q.dur = /^\d+$/.test(v) ? +v : v;
 else Q[k] = v;
 draw();
}

/* ---------- Changer d'objectif depuis le profil ---------- */
let C = null;
function changer() { back = document.activeElement; const p = P(); C = { obj: objDe(p.goal), r: p.goal === 'cut' || p.gr === 'normal' ? 'normal' : 'doux' }; dessineC(); }
function dessineC() {
 $('#qzc')?.remove(); if (!C) return; const p = P(), goal = goalDe(C.obj, C.r), r = window.MX?.calc?.({ goal, gr: C.r }), sp = p.sport || {}, muscu = window.UX?.has?.('muscu') !== false;
 const pr = muscu ? programme(C.obj, sp) : null;
 document.body.insertAdjacentHTML('beforeend', `<div id="qzc"><div class="sheet" role="dialog" aria-modal="true" aria-labelledby="qzct">
  <div class="row"><h3 class="grow" id="qzct">Changer d’objectif</h3><button class="tf-x" data-qz="cfin" aria-label="Fermer">×</button></div>
  ${OBJ.map(([v, l]) => opt('cobj', v, l, '', C.obj === v)).join('')}
  ${C.obj === 'perdre' || C.obj === 'prendre' ? seg('cr', [['doux', 'Doux'], ['normal', 'Normal']], v => C.r === v, 'Rythme') : ''}
  <div class="qz-card note"><b>Ce qui change</b>${r ? `<small>${p.targets ? `${p.targets.kcal} → ` : ''}${r.kcal} kcal par jour · ${r.p} g de protéines</small>` : ''}${pr ? `<small>Programme proposé : ${esc(pr.nom)}</small>` : ''}${r ? '' : '<small>Tes calories ne sont pas encore calculées. Indique ton sexe, ton âge, ta taille et ton poids pour les adapter.</small>'}<small>Les idées de plats suivent ton objectif</small></div>
  ${r ? '' : '<button class="p big" data-qz="cmesures">Calculer mes calories</button>'}
  <button class="${r ? 'p ' : ''}big" data-qz="cok">${pr ? 'Appliquer avec ce programme' : 'Appliquer'}</button>
  ${pr ? '<button class="big" data-qz="cgarde">Appliquer et garder mon programme</button>' : ''}</div></div>`);
}
function appliquer(avecProg) {
 const goal = goalDe(C.obj, C.r), p = P(), o = { goal, ...(C.obj === 'prendre' ? { gr: C.r } : {}) };
 if (window.MX?.calc?.(o)) window.MX.applyGoals(o); else save(o);
 if (avecProg) { const pr = programme(C.obj, p.sport || {}); if (pr) MU.installer(pr, p.sport?.dur); }
 C = null; $('#qzc')?.remove(); window.MM?.rerender?.(); window.MM?.toast?.('Objectif mis à jour');
}

/* ---------- Cartes du profil ---------- */
function cartes() {
 const p = P(), muscu = window.UX?.has?.('muscu') !== false, t = p.targets;
 const lien = (k, l) => `<button class="qz-lien" data-qz="${k}">${l}</button>`;
 return `<div class="card qz-pf"><small>Objectif</small><b>${esc(OBJ.find(x => x[0] === objDe(p.goal))[1])}</b>${t ? `<small>${t.kcal.toLocaleString('fr-FR')} kcal · ${t.p} g de protéines par jour</small>` : ''}${lien('changer', 'Modifier')}</div>
  ${muscu ? `<div class="card qz-pf"><small>Programme muscu</small><b>${esc(window.MU?.actuel?.() || 'Aucun programme')}</b>${lien('muscu', 'Changer')}</div>` : ''}
  ${window.RP?.goutsHTML?.() || ''}
  <button class="tf-implnk" data-qz="refaire">Refaire le questionnaire</button>`;
}

document.addEventListener('click', e => {
 const b = e.target.closest?.('[data-qz]'); if (!b) return; const k = b.dataset.qz, v = b.dataset.v;
 if (k === 'changer') changer(); else if (k === 'refaire') open(); else if (k === 'muscu') window.MM?.go?.('muscu');
 else if (k === 'cfin') { C = null; $('#qzc')?.remove(); back?.focus?.(); } else if (k === 'cobj') { C.obj = v; dessineC(); } else if (k === 'cr') { C.r = v; dessineC(); }
 else if (k === 'cok') appliquer(true); else if (k === 'cgarde') appliquer(false); else if (k === 'cmesures') { appliquer(false); window.MM?.go?.('obj'); }
 else if (Q) clic(k, v);
});
document.addEventListener('input', e => { const k = e.target.dataset?.qzi; if (k && Q) Q[k] = e.target.value.slice(0, 6); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') { if (C) { C = null; $('#qzc')?.remove(); } else if (Q) { marque(); fermer(); } } });

window.QZ = {
 /* après chaque affichage : un nouveau profil (sans objectifs) passe une fois par le questionnaire */
 maybe() { if (Q || !me() || !window.MX?.ready?.() || window.MX?.hasTargets?.() || vu()) return; open(); },
 open, cartes, programme
};
})();
