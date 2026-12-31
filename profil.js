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

/* Allergies : les aliments correspondants rejoignent « non » (les plats qui les contiennent sont écartés) */
const ALLERG = [['Œufs', ['œuf', 'mayonnaise', 'omelette']], ['Arachide', ['cacahuète']], ['Fruits à coque', ['amandes', 'noix', 'noisette', 'cajou', 'pistache', 'pesto', 'granola']], ['Crustacés', ['crevettes']], ['Poisson', ['poisson', 'saumon', 'cabillaud', 'thon', 'colin', 'truite']], ['Soja', ['soja', 'tofu', 'tempeh', 'edamame']]];
const AIME = ['Poulet', 'Bœuf', 'Saumon', 'Pâtes', 'Riz', 'Curry', 'Wok', 'Salade'];

/* ---------- Objectif avec une date (mariage, vacances…) ---------- */
const EVT = [['mariage', 'Mariage', 'le mariage'], ['vacances', 'Vacances', 'les vacances'], ['ete', 'Été', 'l’été'], ['autre', 'Autre', 'ta date']];
const num = v => +String(v ?? '').replace(',', '.') || 0;
const JOUR = 864e5;
const iso = t => new Date(t).toISOString().slice(0, 10);
const jourFr = d => new Date(d + 'T12:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', ...(d.slice(0, 4) === iso(Date.now()).slice(0, 4) ? {} : { year: 'numeric' }) });
const kgFr = v => String(Math.round(v * 10) / 10).replace('.', ',');
/* La date visée la plus proche acceptée. Le champ iPhone laisse choisir avant : on le dit sous le champ. */
const dateMin = () => iso(Date.now() + 14 * JOUR);
const errDate = d => d && d < dateMin() ? `${d < iso(Date.now()) ? 'Cette date est passée' : 'C’est trop proche'} : choisis à partir du ${jourFr(dateMin())}.` : '';
/* Ce que demandent le poids visé et la date, avec une limite saine : au plus 1 % du poids (et 1 kg) perdu par semaine,
   0,5 kg pris par semaine, et jamais sous le plancher de calories. Rend { err } si la demande n'est pas acceptable. */
function viser({ obj, kg, cible, date, height, tdee, sex, rythme }) {
 if ((obj !== 'perdre' && obj !== 'prendre') || !(cible > 0)) return date && (obj === 'perdre' || obj === 'prendre') ? { err: 'Indique le poids que tu vises' } : null;
 const s = obj === 'perdre' ? -1 : 1, ecart = (cible - kg) * s;
 if (ecart <= 0) return { err: obj === 'perdre' ? 'Ton poids visé doit être plus bas que ton poids actuel' : 'Ton poids visé doit être plus haut que ton poids actuel' };
 const mini = Math.ceil(18.5 * (height / 100) ** 2);
 if (cible < mini && obj === 'perdre') return { err: `Ce poids est trop bas pour ta taille : vise au moins ${mini} kg, ou parles-en à un médecin` };
 if (cible > 250) return { err: 'Vérifie le poids visé' };
 let max = s < 0 ? Math.min(1, kg * 0.01) : 0.5;
 if (s < 0 && tdee) max = Math.min(max, Math.max(0.1, (tdee - (sex === 'h' ? 1500 : 1200)) / 1100));
 if (!date) return { libre: true, v: Math.min(max, rythme), ecart, dateSaine: iso(Date.now() + ecart / Math.min(max, rythme) * 7 * JOUR) };
 const semaines = (new Date(date + 'T12:00') - Date.now()) / (7 * JOUR);
 if (!(date >= dateMin())) return { err: 'Choisis une date dans au moins deux semaines' };
 if (semaines > 156) return { err: 'Choisis une date à moins de trois ans' };
 const besoin = ecart / semaines, court = besoin > max * 1.02;
 return { v: Math.round(Math.min(besoin, max) * 100) / 100, ecart, semaines: Math.round(semaines), court, dateSaine: iso(Date.now() + ecart / max * 7 * JOUR), kgSain: kg + s * max * semaines };
}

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
const ZONES = [['pec', 'Pecs'], ['dos', 'Dos'], ['epa', 'Épaules'], ['bras', 'Bras'], ['abdos', 'Abdos'], ['fes', 'Fessiers'], ['jambes', 'Jambes']];
/* Corps dessiné, de face et de dos : on touche la zone (les boutons en dessous font pareil, au clavier aussi) */
function corps(sel) {
 const g = (z, d) => `<g data-qz="zone" data-v="${z}" class="z${sel.includes(z) ? ' on' : ''}">${d}</g>`;
 const R = (x, y, w, h, rx) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}"/>`;
 const base = `<circle cx="50" cy="16" r="12" class="s"/>${R(45, 26, 10, 9, 3).replace('/>', ' class="s"/>')}${R(30, 33, 40, 62, 14).replace('/>', ' class="s"/>')}`;
 const bras = g('bras', R(15, 48, 12, 50, 6) + R(73, 48, 12, 50, 6)), epa = g('epa', '<circle cx="27" cy="43" r="10"/><circle cx="73" cy="43" r="10"/>');
 const jambes = g('jambes', R(31, 98, 17, 82, 8) + R(52, 98, 17, 82, 8));
 const face = base + bras + epa + g('pec', R(34, 40, 15, 19, 7) + R(51, 40, 15, 19, 7)) + g('abdos', [62, 73, 84].map(y => R(39, y, 10, 9, 3) + R(51, y, 10, 9, 3)).join('')) + jambes;
 const dos = base + bras + epa + g('dos', '<path d="M34 40h32q2 0 1 3l-9 40q-1 3-4 3h-8q-3 0-4-3l-9-40q-1-3 1-3z"/>') + jambes + g('fes', '<circle cx="41" cy="100" r="11"/><circle cx="59" cy="100" r="11"/>');
 return `<div class="qz-corps" aria-hidden="true">${[['Face', face], ['Dos', dos]].map(([l, d]) => `<figure><svg viewBox="0 0 100 184">${d}</svg><figcaption>${l}</figcaption></figure>`).join('')}</div>`;
}
const sportDe = q => ({ zones: q.zones, eq: q.eq, n: q.n, jours: q.jours, debut: q.debut, niv: q.niv, pri: q.pri, split: q.split, dur: q.dur });

/* ---------- Questionnaire ---------- */
let Q = null, back = null;
const JOURS = [['0', 'Lundi'], ['1', 'Mardi'], ['2', 'Mercredi'], ['3', 'Jeudi'], ['4', 'Vendredi'], ['5', 'Samedi'], ['6', 'Dimanche']];
const local = n => { const d = new Date(); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const departs = () => [...new Set([0, 1, ((8 - new Date().getDay()) % 7) || 7])].map(n => [local(n), n === 0 ? 'Aujourd’hui' : n === 1 ? 'Demain' : 'Lundi']);
/* Dessins des réponses, dans le style des illustrations d'aliments */
const D = d => `<svg viewBox="0 0 48 48" aria-hidden="true" focusable="false">${d}</svg>`;
const r = (x, y, w, h, rx, f) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${f}"/>`;
const haltere = () => D(r(13, 21, 22, 6, 3, '#9AA6A0') + r(7, 12, 7, 24, 3.5, '#2F3B36') + r(34, 12, 7, 24, 3.5, '#2F3B36') + r(2, 17, 6, 14, 3, '#2F5BEA') + r(40, 17, 6, 14, 3, '#2F5BEA'));
const DES = {
 panier: () => window.IA?.svg('panier') || '', pomme: () => window.IA?.svg('pomme') || '', pates: () => window.IA?.svg('pates') || '', salade: () => window.IA?.svg('salade') || '', haltere,
 balance: () => D(r(5, 8, 38, 34, 10, '#3D7FC4') + '<circle cx="24" cy="22" r="9" fill="#fff"/><path d="M24 22l4-5" stroke="#D8392B" stroke-width="3" stroke-linecap="round"/>' + r(12, 34, 24, 3, 1.5, '#fff')),
 salle: () => D(r(7, 6, 5, 36, 2, '#2F3B36') + r(36, 6, 5, 36, 2, '#2F3B36') + r(3, 19, 42, 4, 2, '#9AA6A0') + r(13, 13, 5, 16, 2, '#2F5BEA') + r(30, 13, 5, 16, 2, '#2F5BEA') + r(3, 41, 42, 3, 1.5, '#9AA6A0')),
 tapis: () => D(r(4, 26, 34, 12, 6, '#8E6CC0') + '<circle cx="36" cy="32" r="9" fill="#A98AD6"/><circle cx="36" cy="32" r="4" fill="#6E4FA0"/><circle cx="18" cy="12" r="6" fill="#E8A87C"/><path d="M10 24q8-10 16 0" stroke="#2F5BEA" stroke-width="5" fill="none" stroke-linecap="round"/>'),
};
const BUTDES = { cuis: 'panier', cal: 'pomme', muscu: 'haltere' }, OBJDES = { perdre: 'balance', muscle: 'haltere', prendre: 'pates', forme: 'salade' };
const ALIDES = { Poisson: 'poisson', 'Pâtes': 'pates', 'Épicé': 'epice', Champignons: 'champignon', Courgettes: 'courgette', Oignons: 'oignon', 'Œufs': 'oeuf', Arachide: 'cacahuete', 'Fruits à coque': 'noix', 'Crustacés': 'crevette', Poulet: 'poulet', 'Bœuf': 'viande', Saumon: 'poisson', Riz: 'riz', Salade: 'salade' };
const EQ = [['salle', 'En salle'], ['H', 'Haltères'], ['P', 'Sans matériel']];
const SEANCE = [['20i', '20 min'], [30, '30 min'], [45, '45 min'], ['full', '1 h et +']];
/* 6 questions au plus, en discussion ; seulement celles utiles aux réponses : repas seuls = pas de poids à donner, sport seul = pas de goûts */
const etapes = () => { const a = v => Q.but.includes(v), rien = !Q.but.length, corps = a('cal') || a('muscu') || rien, plats = a('cuis') || a('cal') || rien;
 return ['but', ...(corps ? ['obj', 'toi'] : []), ...(a('muscu') ? ['jours', 'eq'] : []), ...(plats ? ['manger'] : []), ...(window.AN?.dispo() && !(num(Q.age) > 0 && num(Q.age) < 18) ? ['ville'] : []), 'plan']; };
/* Toqui, en grand : sa pose suit les réponses, et il répond à la précédente avant de poser la suite (sans chiffre inventé) */
const mot = e => e === 'but' ? 'Ces questions comptent : elles règlent l’app pour toi.' : e === 'obj' ? 'Parfait, on s’en occupe.' : e === 'toi' ? { perdre: 'Perdre du poids ? On y va sans régime extrême.', muscle: 'Du muscle ? On construit ça séance après séance.', prendre: 'Prendre du poids ? On va t’aider à manger assez.', forme: 'La forme ? La régularité avant tout.' }[Q.obj]
 : e === 'jours' ? 'Noté. Parlons de tes séances.' : e === 'eq' ? `${Q.jours.length} séances${/^\d+$/.test(Q.dur) ? ` de ${Q.dur} min` : ' par semaine'} : ${Q.jours.length > 2 ? 'beau rythme !' : 'c’est noté !'}` : e === 'manger' ? (window.AN?.dispo() ? 'Presque fini !' : 'Dernière question !') : e === 'ville' ? 'Dernière petite question.' : '';
const POSE = e => e === 'toi' ? { muscle: 'muscu', perdre: 'muscu', prendre: 'repas' }[Q.obj] || 'salut' : { jours: 'muscu', eq: 'victoire', manger: 'repas', plan: 'victoire' }[e] || 'salut';
/* La bulle : trois points, puis la question s'écrit mot par mot */
const bulle = (t, neuf, e) => `<div class="qz-toqui${neuf ? ' neuf' : ''}">${window.MASC?.pose('toqui', POSE(e), {}, 112) || ''}<div class="qz-bulle">${mot(e) ? `<p class="qz-mot">${esc(mot(e))}</p>` : ''}<h2 id="qzt" tabindex="-1">${neuf ? '<em class="qz-pts" aria-hidden="true"><i></i><i></i><i></i></em>' : ''}${t.split(' ').map((m, i) => `<span style="--i:${i}">${esc(m)}</span>`).join(' ')}</h2></div></div>`;
/* Le poids se règle sur une petite règle qu'on fait glisser (ou − / +, ou au clavier). Vide tant qu'on n'y a pas touché. */
const RG = { min: 30, max: 300, px: 12 };
const rgDef = k => k === 'cible' && num(Q.weight) ? num(Q.weight) : Q.sex === 'f' ? 65 : Q.sex === 'h' ? 75 : 70;
const regle = (k, l, v) => `<div class="qz-rg" data-rg="${k}"><div class="qz-rg-h"><span>${l}</span><button type="button" data-rgp="-0.5" aria-label="${l} : moins 0,5 kg">−</button><label><input data-qzi="${k}" inputmode="decimal" value="${esc(v === '' ? '' : String(v).replace('.', ','))}" placeholder="–" autocomplete="off" aria-label="${l} en kilos">kg</label><button type="button" data-rgp="0.5" aria-label="${l} : plus 0,5 kg">+</button></div><div class="qz-rg-w" aria-hidden="true"><div class="qz-rg-s"><div class="qz-rg-t" style="width:${(RG.max - RG.min) * RG.px}px">${Array.from({ length: (RG.max - RG.min) / 5 + 1 }, (_, i) => `<b style="left:${i * 5 * RG.px}px">${RG.min + i * 5}</b>`).join('')}</div></div></div></div>`;
const calme = () => document.documentElement.classList.contains('no-motion') || matchMedia('(prefers-reduced-motion:reduce)').matches;
const rgAller = (box, doux) => { const k = box.dataset.rg, s = box.querySelector('.qz-rg-s'), v = Math.min(RG.max, Math.max(RG.min, num(Q[k]) || rgDef(k))); delete s.dataset.u; s.scrollTo({ left: (v - RG.min) * RG.px, behavior: doux && !calme() ? 'smooth' : 'auto' }); };
const rgBat = box => { if (calme()) return; const i = box.querySelector('input'); i.classList.remove('bat'); void i.offsetWidth; i.classList.add('bat'); };
/* à l'arrivée, la règle glisse jusqu'à la valeur */
function rgPoser(box, anime) {
 const s = box.querySelector('.qz-rg-s'), k = box.dataset.rg;
 ['pointerdown', 'touchstart', 'wheel'].forEach(t => s.addEventListener(t, () => { s.dataset.u = '1'; }, { passive: true }));
 s.addEventListener('scroll', () => { if (!s.dataset.u || !Q) return; const v = String(Math.round((RG.min + s.scrollLeft / RG.px) * 2) / 2), i = box.querySelector('input'); if (v === String(Q[k])) return; Q[k] = v; i.value = v.replace('.', ','); rgBat(box); }, { passive: true });
 if (!s.clientWidth) return; /* bloc replié : placée à l'ouverture */
 if (anime && !calme()) { s.scrollLeft = Math.max(0, ((num(Q[k]) || rgDef(k)) - RG.min - 6) * RG.px); setTimeout(() => s.isConnected && !s.dataset.u && rgAller(box, true), 250); }
 else rgAller(box);
}
function open() {
 const p = P(); back = document.activeElement;
 const b = (Array.isArray(p.but) ? p.but : []).filter(v => v !== 'course'); if (b.length && p.targets && !b.includes('cal')) b.push('cal'); /* anciens profils : ils suivaient déjà leurs calories */
 Q = { i: 0, dep: {}, garde: null, but: b, obj: p.goal ? objDe(p.goal) : 'forme', r: p.goal === 'cut' || p.gr === 'normal' ? 'normal' : 'doux',
  sex: p.sex || '', age: p.age || '', height: p.height || '', weight: p.weight || '', act: p.act || 1.375,
  cible: p.cible?.kg || '', date: p.cible?.date >= dateMin() ? p.cible.date : '', evt: p.cible?.evt || '',
  nogo: [...(p.nogo || [])], non: [...(p.non || [])], aime: [...(p.aime || [])], temps: p.temps || 0, zones: [...(p.sport?.zones || [])], eq: p.sport?.eq || 'salle', n: p.sport?.n || 3, jours: [...(p.sport?.jours || [])], debut: local(0), niv: '' /* toujours demandé */, pri: p.sport?.pri || 'tout', split: p.sport?.split === 'muscle' ? 'muscle' : '', dur: p.sport?.dur || 'full' };
 Q.ville = window.AN?.maVille?.() || null; Q.voir = p.voirCoachs ?? true; Q.nav = [...(p.nav || [])]; /* vide : les onglets suivent les réponses */
 draw();
}
const fermer = () => { $('#qz')?.remove(); Q = null; document.body.style.overflow = ''; back?.focus?.(); };
const opt = (k, v, t, s, on, des) => `<button class="qz-opt${on ? ' on' : ''}${k === 'but' ? ' multi' : ''}" data-qz="${k}" data-v="${v}" aria-pressed="${on}">${des && DES[des] ? `<span class="qz-des">${DES[des]()}</span>` : ''}<span class="qz-t"><b>${esc(t)}</b>${s ? `<small>${esc(s)}</small>` : ''}</span><i aria-hidden="true"></i></button>`;
const chips = (k, L, on, lab) => `<p class="qz-lab">${lab}</p><div class="qz-chips" role="group" aria-label="${lab}">${L.map(([v, t]) => `<button data-qz="${k}" data-v="${v}" class="${on(v) ? 'on' : ''}" aria-pressed="${on(v)}">${esc(t)}</button>`).join('')}</div>`;
/* un seul choix : cases de même largeur, une ligne par question */
const seg = (k, L, on, lab) => `<p class="qz-lab">${lab}</p><div class="qz-seg" style="--n:${L.length}" role="group" aria-label="${lab}">${L.map(([v, t]) => `<button data-qz="${k}" data-v="${v}" class="${on(v) ? 'on' : ''}" aria-pressed="${on(v)}">${esc(t)}</button>`).join('')}</div>`;
const champ = (k, l, v, u) => `<label>${l}<input data-qzi="${k}" inputmode="decimal" value="${esc(v)}" placeholder="${u}" autocomplete="off"></label>`;
const toi = () => { const n = v => +String(v).replace(',', '.'); return Q.sex && n(Q.age) >= 16 && n(Q.age) <= 100 && n(Q.height) >= 120 && n(Q.height) <= 230 && n(Q.weight) >= 30 && n(Q.weight) <= 300 ? { sex: Q.sex, age: n(Q.age), height: n(Q.height), weight: n(Q.weight), act: +Q.act } : null; };
const visee = () => { const u = toi(); if (!u || u.age < 18) return null; const tdee = window.MX?.calc?.({ ...u, goal: 'keep' })?.tdee || 0;
 return viser({ obj: Q.obj, kg: u.weight, cible: num(Q.cible), date: Q.date, height: u.height, sex: u.sex, tdee, rythme: Q.r === 'normal' ? 0.5 : 0.25 }); };
/* Avec une date, c'est le rythme à tenir qui décide ; sinon le choix Doux / Normal */
const butQ = () => { const v = visee(), goal = v && !v.err && !v.libre ? (Q.obj === 'prendre' ? 'gain' : v.v >= 0.45 ? 'cut' : 'slow') : goalDe(Q.obj, Q.r);
 return { goal, cible: v && !v.err ? { kg: num(Q.cible), kg0: toi().weight, date: v.libre ? '' : Q.date, evt: Q.evt || 'autre', v: v.v, goal } : null }; };
const reglages = () => ({ ...toi(), ...butQ(), ...(Q.obj === 'prendre' ? { gr: Q.r } : {}) });
const bloc = () => `<p class="qz-lab">Un objectif précis ? <small>(facultatif : avec une date, le rythme est calculé pour toi)</small></p>${regle('cible', 'Poids visé', Q.cible)}<div class="qz-grid qz-date-c"><label>Pour quand ?<input type="date" data-qzi="date" value="${esc(Q.date)}" min="${dateMin()}"></label></div><p class="qz-err" role="alert">${errDate(Q.date)}</p>${seg('evt', EVT.map(([v, t]) => [v, t]), v => Q.evt === v, 'C’est pour')}`;
function carteCible() {
 const v = visee(); if (!v || v.err) return '';
 const u = toi(), pour = EVT.find(x => x[0] === Q.evt)?.[2] || 'ta date', sens = Q.obj === 'perdre' ? '−' : '+';
 const tete = `<small>${v.libre ? 'Ton objectif' : `Pour ${pour}, le ${jourFr(Q.date)}`}</small><b>${kgFr(u.weight)} → ${kgFr(num(Q.cible))} kg</b>`;
 if (v.libre) return `<div class="qz-card">${tete}<small>Environ ${sens}${kgFr(v.v)} kg par semaine : tu y serais vers le ${jourFr(v.dateSaine)}.</small></div>`;
 if (v.court) return `<div class="qz-card note">${tete}<small><strong>La date est trop proche pour y arriver sans risque.</strong> Ton plan reste à un rythme sain : environ ${kgFr(v.kgSain)} kg le ${jourFr(Q.date)}, et ${kgFr(num(Q.cible))} kg vers le ${jourFr(v.dateSaine)}.</small></div>`;
 return `<div class="qz-card">${tete}<small>${v.semaines} semaines, environ ${sens}${String(v.v).replace('.', ',')} kg par semaine. Les calories sont calées sur ce rythme.</small></div>`;
}

function draw() {
 if (!Q) return; const E = etapes(); Q.i = Math.min(Q.i, E.length - 1); const e = E[Q.i];
 const chip = v => ALIDES[v] && window.IA ? window.IA.svg(ALIDES[v]) : '';
 const puces = (k, L, on, lab) => `<p class="qz-lab">${lab}</p><div class="qz-chips" role="group" aria-label="${lab}">${L.map(([v, t]) => `<button data-qz="${k}" data-v="${v}" class="${on(v) ? 'on' : ''}" aria-pressed="${on(v)}">${chip(v)}${esc(t)}</button>`).join('')}</div>`;
 const plus = (d, titre, h, on) => `<details class="qz-plus" data-d="${d}"${on ? ' open' : ''}><summary>${titre}</summary>${h}</details>`;
 let t = '', h = '', btn = 'Continuer';
 if (e === 'but') { t = 'Salut, moi c’est Toqui. Tu viens pour quoi ?'; h = '<p class="qz-m">Plusieurs choix possibles.</p>' + BUTS.map(([v, l, s]) => opt('but', v, l, s, Q.but.includes(v), BUTDES[v])).join('') + (Q.but.length && window.ONG ? `<p class="qz-lab">Ta barre en bas <small>(3 onglets au choix, modifiable plus tard)</small></p>${ONG.html(Q.nav, Q.but, 'data-qz="ong"')}` : '') + (window.CO && !back?.closest?.('#app') ? '<button class="qz-lien" data-qz="coach">J’ai un code coach</button>' : ''); }
 else if (e === 'obj') { t = 'C’est quoi ton objectif ?'; h = OBJ.map(([v, l]) => opt('obj', v, l, '', Q.obj === v, OBJDES[v])).join(''); }
 else if (e === 'toi') { t = 'Parle-moi un peu de toi.'; const veut = Q.obj === 'perdre' || Q.obj === 'prendre', mineur = num(Q.age) && num(Q.age) < 18;
  h = seg('sex', [['h', 'Homme'], ['f', 'Femme']], v => Q.sex === v, 'Toi') + `<div class="qz-grid qz-deux">${champ('age', 'Âge', Q.age, 'ans')}${champ('height', 'Taille', Q.height, 'cm')}</div>${regle('weight', 'Poids', Q.weight)}`
  + seg('act', [[1.2, 'Très peu'], [1.375, 'Un peu'], [1.55, 'Souvent'], [1.725, 'Beaucoup']], v => +Q.act === v, 'Tu bouges dans la journée ?')
  + (veut && !mineur ? seg('r', [['doux', 'Doux'], ['normal', 'Normal']], v => Q.r === v, 'À quel rythme ?') + plus('cible', 'Un poids ou une date à viser ?', bloc(), Q.cible || Q.date) : '')
  + '<p class="qz-m">Ça sert à calculer tes besoins. Seul ton foyer peut le voir.</p>'; }
 else if (e === 'jours') { t = 'Quels jours tu peux t’entraîner ?'; h = '<p class="qz-m">De 2 à 5 jours.</p><div class="qz-sem" role="group" aria-label="Jours d’entraînement">' + JOURS.map(([v, l]) => `<button data-qz="jour" data-v="${v}" class="${Q.jours.includes(+v) ? 'on' : ''}" aria-pressed="${Q.jours.includes(+v)}" aria-label="${l}">${l[0]}<small aria-hidden="true">${l.slice(0, 3).toLowerCase()}</small></button>`).join('') + '</div>' + seg('dur', SEANCE, v => String(Q.dur) === String(v), 'Combien de temps par séance ?'); }
 else if (e === 'eq') { t = 'Ton niveau en muscu ?'; h = [['debutant', 'Je débute', 'Moins de 6 mois réguliers'], ['inter', 'Intermédiaire', 'De 6 mois à 2 ans'], ['confirme', 'Confirmé', 'Plus de 2 ans']].map(([v, l, d]) => opt('niv', v, l, d, Q.niv === v)).join('') + seg('eq', EQ, v => Q.eq === v, 'Tu t’entraînes où ?')
  + plus('zones', 'Une priorité ou une zone à cibler ?', seg('pri', PRI, v => Q.pri === v, 'Ta priorité') + (Q.niv && Q.niv !== 'debutant' && Q.pri === 'tout' && (Q.obj === 'muscle' || Q.obj === 'prendre') && Q.n >= 3 && Q.eq === 'salle' ? seg('split', SPLIT, v => (Q.split || (Q.n === 5 ? 'muscle' : 'equilibre')) === v, 'Comment tu aimes t’entraîner ?') : '') + corps(Q.zones) + chips('zone', ZONES, v => Q.zones.includes(v), 'Zones'), Q.zones.length || Q.pri !== 'tout'); }
 else if (e === 'manger') { t = 'Et dans l’assiette ?'; h = chips('reg', REG, v => Q.nogo.includes(v), 'Régime') + puces('all', ALLERG.map(([l]) => [l, l]), v => ALLERG.find(x => x[0] === v)[1].every(m => Q.non.includes(m)), 'Allergies')
  + puces('pas', PASAIME.map(([l]) => [l, l]), v => { const [, tag] = PASAIME.find(x => x[0] === v); return tag ? Q.nogo.includes(tag) : Q.non.includes(v); }, 'Tu n’aimes pas')
  + seg('temps', [[15, '15 min'], [30, '30 min'], [0, 'Peu importe']], v => Q.temps === v, 'Temps pour cuisiner')
  + plus('aime', 'Ce que tu adores', puces('aim', AIME.map(l => [l, l]), v => Q.aime.includes(v), 'Tu adores'), Q.aime.length) + '<p class="qz-m">On écarte les plats concernés. Vérifie quand même les étiquettes.</p>'; }
 else if (e === 'ville') { t = 'Tu habites dans quelle ville ?'; h = window.AN.champVille('qz', Q.ville, v => { if (Q) Q.ville = v; }) + `<label class="an-cb"><input type="checkbox" data-qzv ${Q.voir ? 'checked' : ''}> Me montrer les coachs près de chez moi</label><p class="qz-m">Facultatif : laisse vide pour passer. Juste ta ville, jamais ton adresse ni ton GPS. Aucun coach ne la voit tant que tu ne le contactes pas.</p>`; }
 else { const n = P().name; t = n ? `${n}, c’est prêt !` : Q.but.includes('muscu') ? 'Ton programme est prêt !' : 'Ton plan est prêt !'; h = plan(); btn = 'C’est parti'; }
 if (E[Q.i + 1] === 'plan') btn = 'Voir mon plan';
 const y = $('#qz .qz-b')?.scrollTop || 0, f = document.activeElement?.dataset?.qz, fv = document.activeElement?.dataset?.v, neuf = Q.vu !== e; Q.vu = e;
 const ouverts = neuf ? [] : [...document.querySelectorAll('#qz details[data-d]')].map(d => [d.dataset.d, d.open]);
 $('#qz')?.remove();
 document.body.insertAdjacentHTML('beforeend', `<div id="qz" role="dialog" aria-modal="true" aria-labelledby="qzt" data-e="${e}"><div class="qz-in">
  <div class="qz-top">${Q.i ? '<button data-qz="prec">‹ Retour</button>' : '<span></span>'}<span class="qz-n">${e === 'plan' || !Q.i ? '' : `${Q.i + 1} sur ${E.length - 1}`}</span><button data-qz="passer">${e === 'plan' ? '' : 'Passer'}</button></div>
  <div class="qz-bar" aria-hidden="true"><i style="width:${Math.round((Q.i + 1) / E.length * 100)}%"></i></div>
  <div class="qz-b${neuf ? ' neuf' : ''}"><div class="qz-cur">${bulle(t, neuf, e)}<div class="qz-h">${h}</div></div></div>
  <p class="qz-err qz-err-b" role="alert"></p><button class="p big" data-qz="suiv">${btn}</button></div></div>`);
 document.body.style.overflow = 'hidden';
 for (const [d, o] of ouverts) { const x = $(`#qz details[data-d="${d}"]`); if (x) x.open = o; }
 const sc = $('#qz .qz-b'); sc.scrollTop = neuf ? 0 : y;
 document.querySelectorAll('#qz .qz-rg').forEach(x => rgPoser(x, neuf));
 if (f && !neuf) $(`#qz [data-qz="${f}"]${fv != null ? `[data-v="${CSS.escape(fv)}"]` : ''}`)?.focus({ preventScroll: true });
 else if (neuf && f) $('#qzt')?.focus({ preventScroll: true });
}
/* Le vrai programme : la première semaine datée, les muscles travaillés, les charges de départ (facultatives) */
const suivi = () => window.MU?.suivi?.(programme(Q.obj, sportDe(Q)));
const garder = x => !!x && (x.meme || (Q.garde ?? x.propre));
function semaineProg(pr) {
 const x = pr && suivi(), a = pr && window.MU?.apercu?.(programme(Q.obj, sportDe(Q)), Q.dur, garder(x)); if (!a) return null;
 const S = []; for (let n = 0; n < 14 && S.length < Q.jours.length; n++) { const d = new Date(Q.debut + 'T12:00'); d.setDate(d.getDate() + n); if (Q.jours.includes((d.getDay() + 6) % 7)) S.push({ d, j: a.jours[S.length % a.jours.length] }); }
 const court = (d, o) => d.toLocaleDateString('fr-FR', o).replace('.', '');
 const charges = [...new Map(S.flatMap(x => x.j.ex).filter(x => x.poids).map(x => [x.cle, x])).values()].slice(0, 5);
 const jour = d => court(d, { weekday: 'short', day: 'numeric', month: 'short' });
 return { resume: `<div class="qz-card qz-prog"><b>${esc(a.nom)}</b><small>${a.garde ? 'Ton programme actuel, gardé' : esc(pr.sub)}</small><ul class="qz-res">${S.map(({ d, j }) => `<li><span>${jour(d)}</span><b>${esc(j.nom)}</b><small>${j.min} min</small></li>`).join('')}</ul></div>`
  + (x && !x.meme ? seg('garde', [['0', 'Ce nouveau programme'], ['1', 'Garder l’actuel']], v => (v === '1') === garder(x), `Tu suis déjà « ${esc(x.nom)} »`) + '<p class="qz-m">Tes performances restent dans l’historique.</p>' : ''),
  detail: seg('debut', departs(), v => Q.debut === v, 'Tu commences quand ?')
  + `<p class="qz-lab">Ta première semaine</p><ol class="qz-seances">${S.map(({ d, j }, k) => `<li style="--i:${k}"><span class="qz-date"><small>${court(d, { weekday: 'short' })}</small><b>${d.getDate()}</b><small>${court(d, { month: 'short' })}</small></span><div><b>${esc(j.nom)}</b><small>${j.min} min · ${j.ex.length} exercice${j.ex.length > 1 ? 's' : ''}</small><p>${j.muscles.map(m => `<span>${esc(m)}</span>`).join('')}</p><details data-d="s${k}"><summary>Voir les exercices</summary>${j.ex.map(x => `<small>${esc(x.nom)} · ${esc(x.series)}</small>`).join('')}</details></div></li>`).join('')}</ol>`
  + (charges.length ? `<details class="qz-plus" data-d="charges"${Object.values(Q.dep).some(Boolean) ? ' open' : ''}><summary>Tes charges de départ (facultatif)</summary><p class="qz-m">Une charge que tu soulèves proprement. Tu ne sais pas ? Laisse vide, tu la noteras à la première séance.</p>${charges.map(x => `<label class="qz-charge"><span>${esc(x.nom)}</span><input data-qzd="${esc(x.cle)}" inputmode="decimal" value="${esc(Q.dep[x.cle] || '')}" placeholder="kg" autocomplete="off"></label>`).join('')}</details>` : '') };
}
function plan() {
 const u = toi(), r = u && window.MX?.calc?.(reglages()), pr = Q.but.includes('muscu') ? programme(Q.obj, sportDe(Q)) : null;
 const L = Q.but.includes('cuis') || Q.but.includes('cal') ? window.RP?.idees?.({ nogo: Q.nogo, non: Q.non, aime: Q.aime }, butQ().goal, Q.temps) || [] : [];
 const sem = semaineProg(pr), v = visee();
 /* poids visé : une ligne ; la carte complète reste quand la date demandée est trop proche */
 const cible = !v || v.err ? '' : v.court ? carteCible() : `<div class="qz-card qz-cib"><b>${kgFr(toi().weight)} → ${kgFr(num(Q.cible))} kg</b><small>${v.libre ? `Vers le ${jourFr(v.dateSaine)}` : `Pour ${EVT.find(x => x[0] === Q.evt)?.[2] || 'ta date'}, le ${jourFr(Q.date)}`} · ${Q.obj === 'perdre' ? '−' : '+'}${String(Math.round(v.v * 10) / 10).replace('.', ',')} kg par semaine</small></div>`;
 const hero = Q.but.includes('cal') ? (r ? `<div class="qz-card hero"><small>Chaque jour</small><b class="qz-big">${r.kcal.toLocaleString('fr-FR')} kcal</b><small>${r.p} g de protéines · ${esc(OBJ.find(x => x[0] === Q.obj)[1].toLowerCase())}${butQ().goal === 'slow' ? ' en douceur' : ''}</small></div>` : '<div class="qz-card"><b>Calories à calculer</b><small>Il manque ton sexe, ton âge, ta taille ou ton poids. Tu pourras les donner dans ton profil.</small></div>') : '';
 const suit = Q.but.includes('cal') && r && butQ().cible?.date ? `<p class="mut qz-suit">Tes parts dans les plats suivent ces calories (réglage « Auto »).${pr && !(pr.sid === 'gras' && Q.n < 4) && butQ().goal === 'cut' ? ' La date est serrée : 15 min de marche inclinée s’ajoutent à la fin des séances de muscu, sans séance en plus.' : ''}</p>` : '';
 const repas = L.length ? `<p class="qz-lab">Des plats pour toi</p>${L.map(d => `<div class="qz-meal">${window.DA?.svg ? `<span>${DA.svg(d)}</span>` : ''}<span><b>${esc(d.nom)}</b><small>${d.kcal} kcal · ${d.p} g de protéines${d.min ? ` · ${d.min} min` : ''}</small></span></div>`).join('')}` : '';
 if (!sem) return hero + cible + suit + repas;
 return hero + cible + sem.resume + `<details class="qz-plus qz-detail" data-d="detail"><summary>Exercices, charges et jour de départ</summary>${sem.detail}${suit}${repas}</details>`;
}
function finir() {
 const u = toi(), muscu = Q.but.includes('muscu');
 const but = [...Q.but, ...((P().but || []).includes('course') ? ['course'] : [])];
 const extra = { but, ...(Q.ville ? { ville: Q.ville, voirCoachs: Q.voir } : {}), nav: Q.nav, nogo: Q.nogo, non: Q.non, aime: Q.aime, temps: Q.temps, ...(muscu ? { sport: sportDe(Q) } : {}) };
 /* avec une date, la part des plats suit les calories (« Auto ») */
 if (u && Q.but.includes('cal')) window.MX.applyGoals({ ...reglages(), ...extra, ...(butQ().cible?.date ? { part: 'auto' } : {}) });
 else save({ ...extra, ...butQ(), ...(u || {}) });
 if (muscu && !garder(suivi())) { const pr = programme(Q.obj, sportDe(Q)); if (pr) MU.installer(pr, Q.dur); }
 else if (muscu) window.MU?.duree?.(Q.dur); /* le programme gardé suit aussi le temps choisi */
 const dep = Object.fromEntries(Object.entries(Q.dep).map(([k, v]) => [k, num(v)]).filter(([, v]) => v > 0 && v <= 400));
 if (muscu && Object.keys(dep).length) save({ dep: { ...P().dep, ...dep } });
 const Q_nav = Q.nav; try { localStorage.setItem('tf_tuto.' + (window.MX?.me?.() || ''), '1'); } catch (e) {}
 marque(); fermer(); window.MM?.go?.(but.includes('cuis') && !but.includes('cal') && window.ONG?.choix(Q_nav, but).includes('repas') ? 'repas' : 'jour');
}
document.addEventListener('change', e => { if (Q && e.target.matches?.('[data-qzv]')) Q.voir = e.target.checked; });
/* Ce qui empêche d'avancer se lit juste au-dessus du bouton, jusqu'à la saisie suivante */
const erreur = m => { const x = $('#qz .qz-err-b'); if (x) x.textContent = m; };
function clic(k, v) {
 const bas = (L, x) => L.includes(x) ? L.filter(y => y !== x) : [...L, x];
 if (k === 'prec') Q.i--;
 else if (k === 'garde') Q.garde = v === '1';
 else if (k === 'passer') { marque(); return fermer(); }
 else if (k === 'coach') { marque(); fermer(); return window.CO?.join(); }
 else if (k === 'suiv') { const E = etapes(), e = E[Q.i];
  if (e === 'but' && !Q.but.length) return erreur('Choisis au moins une réponse');
  if (e === 'toi' && Q.but.includes('cal') && !toi()) return erreur('Indique Homme ou Femme, ton âge (16 ans et plus), ta taille et ton poids');
  if (e === 'jours' && Q.jours.length < 2) return erreur('Choisis au moins 2 jours');
  if (e === 'toi' && (Q.obj === 'perdre' || Q.obj === 'prendre')) { const v = visee(); if (v?.err) return erreur(v.err); }
  if (e === 'eq' && !Q.niv) return erreur('Choisis ton niveau');
  if (e === 'eq' && Q.zones.length) { const bas = Q.zones.includes('fes') && Q.zones.every(z => z === 'fes' || z === 'jambes'); if (bas) Q.pri = 'fessiers'; else if (Q.pri === 'fessiers') Q.pri = 'tout'; }
  if (e === 'plan') return finir(); Q.i++; }
 else if (k === 'zone') Q.zones = bas(Q.zones, v);
 else if (k === 'jour') { if (!Q.jours.includes(+v) && Q.jours.length >= 5) return window.MM?.toast?.('5 jours maximum : garde du repos'); Q.jours = bas(Q.jours, +v).sort(); Q.n = Math.max(2, Q.jours.length); }
 else if (k === 'but') Q.but = bas(Q.but, v);
 else if (k === 'ong') { const n = window.ONG.bascule(Q.nav, Q.but, v); if (!n) return; Q.nav = n; }
 else if (k === 'reg') Q.nogo = bas(Q.nogo, v);
 else if (k === 'pas') { const [l, tag] = PASAIME.find(x => x[0] === v); if (tag) Q.nogo = bas(Q.nogo, tag); else Q.non = bas(Q.non, l); }
 else if (k === 'all') { const mots = ALLERG.find(x => x[0] === v)[1], tous = mots.every(m => Q.non.includes(m)); Q.non = Q.non.filter(x => !mots.includes(x)); if (!tous) Q.non.push(...mots); }
 else if (k === 'aim') Q.aime = bas(Q.aime, v);
 else if (k === 'temps' || k === 'act') Q[k] = +v;
 else if (k === 'dur') Q.dur = /^\d+$/.test(v) ? +v : v;
 else Q[k] = v;
 draw();
 /* un seul choix sur l'écran : on passe à la suite tout seul */
 if (k === 'obj') { const i = Q.i; setTimeout(() => { if (Q && Q.i === i) clic('suiv'); }, 260); }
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
 const c = p.cible?.goal === p.goal ? p.cible : null, reste = c?.date ? Math.ceil((new Date(c.date + 'T12:00') - Date.now()) / (7 * JOUR)) : 0;
 const vise = c ? `<small>${kgFr(c.kg)} kg${c.date ? (reste > 0 ? ` pour ${EVT.find(x => x[0] === c.evt)?.[2] || 'ta date'}, le ${jourFr(c.date)} · encore ${reste} semaine${reste > 1 ? 's' : ''}` : ' · la date est passée : modifie ton objectif') : ''}</small>` : '';
 return `<div class="card qz-pf"><small>Objectif</small><b>${esc(OBJ.find(x => x[0] === objDe(p.goal))[1])}</b>${vise}${t ? `<small>${t.kcal.toLocaleString('fr-FR')} kcal · ${t.p} g de protéines par jour</small>` : ''}${lien('changer', 'Modifier')}</div>
  ${muscu ? `<div class="card qz-pf"><small>Programme muscu</small><b>${esc(window.MU?.nomsProg?.() || 'Aucun programme')}</b>${lien('muscu', 'Changer')}</div>` : ''}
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
document.addEventListener('click', e => { const b = e.target.closest?.('[data-rgp]'); if (!b || !Q) return; const box = b.closest('.qz-rg'), k = box.dataset.rg;
 Q[k] = String(Math.min(RG.max, Math.max(RG.min, Math.round(((num(Q[k]) || rgDef(k)) + +b.dataset.rgp) * 10) / 10))); box.querySelector('input').value = Q[k].replace('.', ','); erreur(''); rgAller(box, true); rgBat(box); });
document.addEventListener('change', e => { const box = Q && e.target.closest?.('.qz-rg'); if (box && num(Q[box.dataset.rg]) >= RG.min) rgAller(box, true); });
document.addEventListener('toggle', e => { if (Q && e.target.open) e.target.querySelectorAll?.('.qz-rg').forEach(x => rgAller(x)); }, true);
document.addEventListener('input', e => { const d = e.target.dataset?.qzd; if (d && Q) Q.dep[d] = e.target.value.slice(0, 6);
 const k = e.target.dataset?.qzi; if (k && Q) { Q[k] = e.target.value.slice(0, 10); erreur(''); }
 if (k === 'date' && Q) $('#qz .qz-err').textContent = errDate(Q.date); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') { if (C) { C = null; $('#qzc')?.remove(); } else if (Q) { marque(); fermer(); } } });

window.QZ = {
 viser,
 /* après chaque affichage : un nouveau profil (sans objectifs) passe une fois par le questionnaire */
 maybe() { if (Q || !me() || !window.MX?.ready?.() || window.MX?.hasTargets?.() || vu()) return; open(); },
 open, cartes, programme
};
})();
