/* Toque & Forme : étirements guidés.
   - Après une séance (guidée ou libre), on propose 4 minutes d'étirements adaptés aux muscles travaillés. Facultatif.
   - À tout moment : bouton « Étirements » dans Muscu, par zone (haut du corps, dos, après la course…), 3, 5 ou 10 min.
   Un étirement à la fois : dessin de la position, 2 lignes d'explication, minuteur, côté gauche puis droit.
   window.ET = { after(exercices, nom), choose(), pick(zones, secondes) } */
(() => {
'use strict';
const $ = s => document.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const p2 = n => String(n).padStart(2, '0');
const me = () => window.MX?.me?.() || '';
const fig = (n, z, a) => window.FIG?.svg?.(n, z, a, 1) || '';
const ico = (p, s = 20) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
const X = '<path d="M6 6l12 12M18 6L6 18"/>', BACK = '<path d="M15 5l-7 7 7 7"/>', OK = '<path d="M5 12.5l4.5 4.5L19 7.5"/>';

/* Bibliothèque : id → [nom (= dessin dans figures.js), zone affichée, 1 = un côté puis l'autre, explication, zones] */
const LIB = {
 pec: ['Pecs contre le mur', 'Pectoraux', 1, 'Main à plat sur le mur derrière toi, bras tendu à hauteur d’épaule. Tourne lentement le buste vers l’autre côté jusqu’à sentir le pec s’ouvrir.', 'pec'],
 croise: ['Bras croisé devant toi', 'Épaules', 1, 'Passe un bras tendu devant la poitrine. Avec l’autre main, ramène-le doucement contre toi, épaule basse.', 'epa'],
 tri: ['Coude vers le ciel', 'Triceps', 1, 'Lève un bras, plie le coude et laisse la main descendre dans le dos. L’autre main pousse doucement le coude vers l’arrière.', 'tri'],
 bic: ['Biceps contre le mur', 'Biceps', 1, 'Bras tendu vers l’arrière, paume sur le mur un peu plus bas que l’épaule. Tourne doucement le buste vers l’autre côté.', 'bic'],
 enfant: ['Bras loin devant, au sol', 'Dos et épaules', 0, 'À genoux, fesses sur les talons. Allonge les bras loin devant au sol et laisse la poitrine descendre. Respire dans le dos.', 'dos epa'],
 dos: ['Mains derrière le dos', 'Pectoraux et épaules', 0, 'Debout, croise les doigts derrière le dos. Bras tendus, ouvre la poitrine et éloigne doucement les mains du dos.', 'pec epa'],
 rond: ['Dos rond, bras devant', 'Haut du dos', 0, 'Croise les doigts devant toi, bras tendus. Pousse les mains loin devant en arrondissant le dos, menton vers la poitrine.', 'dos'],
 cote: ['Bras au-dessus, penche sur le côté', 'Côtés du dos', 1, 'Debout, lève un bras au-dessus de la tête et penche-toi doucement de l’autre côté. Les hanches restent droites.', 'dos abd'],
 quad: ['Talon vers la fesse', 'Quadriceps', 1, 'Debout sur une jambe (tiens-toi au mur si besoin), attrape la cheville et ramène le talon vers la fesse. Genoux serrés.', 'qua'],
 fente: ['Fente basse, bassin en avant', 'Avant des hanches', 1, 'Un genou au sol, l’autre pied devant. Buste droit, avance doucement le bassin jusqu’à sentir l’avant de la hanche.', 'qua'],
 ischio: ['Jambe tendue, buste penché', 'Ischios', 1, 'Pose un talon devant toi, jambe tendue, pointe de pied vers le haut. Plie l’autre genou et penche le buste en avant, dos droit.', 'isc'],
 fess: ['Genou vers la poitrine', 'Fessiers et bas du dos', 1, 'Allongé sur le dos, ramène un genou contre la poitrine avec les deux mains. L’autre jambe reste allongée, détendue.', 'fes'],
 mollet: ['Mollet contre le mur', 'Mollets', 1, 'Mains au mur, une jambe loin derrière, tendue, talon bien au sol. Avance le bassin vers le mur jusqu’à sentir le mollet.', 'mol'],
 cobra: ['Cobra', 'Abdos', 0, 'Allongé sur le ventre, mains sous les épaules. Pousse doucement pour lever la poitrine, bassin au sol, épaules basses.', 'abd']
};
const IDS = Object.keys(LIB);
const ZN = { pec: 'les pecs', epa: 'les épaules', tri: 'les triceps', bic: 'les biceps', dos: 'le dos', abd: 'les abdos', qua: 'les cuisses', isc: 'les ischios', fes: 'les fessiers', mol: 'les mollets' };
const byZone = z => z === 'cardio' ? ['mollet', 'quad', 'ischio'] : IDS.filter(id => LIB[id][4].split(' ').includes(z));
/* À tout moment : zones prêtes */
const PRESETS = [['tout', 'Tout le corps', ['quad', 'ischio', 'fess', 'enfant', 'pec', 'croise', 'mollet', 'cobra', 'cote', 'tri', 'fente', 'rond']], ['haut', 'Haut du corps', ['pec', 'croise', 'tri', 'enfant', 'dos', 'bic', 'cote', 'rond']], ['bas', 'Bas du corps', ['quad', 'ischio', 'fess', 'mollet', 'fente']], ['dos', 'Dos', ['enfant', 'rond', 'cote', 'fess', 'cobra']], ['course', 'Après la course', ['mollet', 'quad', 'ischio', 'fente', 'fess']], ['dodo', 'Avant de dormir', ['enfant', 'fess', 'rond', 'cote', 'ischio']]];
const MINS = [3, 5, 10];

/* Réglages par profil : { off: 1 = ne plus proposer après la séance, d: secondes par étirement } */
const PK = () => `tf_etir.${me()}`;
const pref = () => { try { return { d: 30, ...JSON.parse(localStorage.getItem(PK()) || '{}') }; } catch (e) { return { d: 30 }; } };
const setPref = o => { try { localStorage.setItem(PK(), JSON.stringify({ ...pref(), ...o })); } catch (e) {} };
const secs = (ids, d) => ids.reduce((s, id) => s + d * (LIB[id][2] ? 2 : 1), 0);
const minTxt = s => `${Math.max(1, Math.round(s / 60))} min`;

/* Choix : une par zone (zones les plus travaillées d'abord), puis la 2e de chaque zone, jusqu'à la durée voulue */
function pick(zones, target = 240, d = pref().d) {
 const lists = zones.map(byZone).filter(l => l.length), out = [];
 for (let r = 0; r < 4 && secs(out, d) < target; r++) for (const l of lists) { const id = l[r]; if (id && !out.includes(id)) { out.push(id); if (secs(out, d) >= target) break; } }
 for (const id of ['rond', 'enfant', 'fess', 'cote']) { if (out.length >= 3) break; if (!out.includes(id)) out.push(id); }
 return out;
}
function pickPreset(keys, mins, d = pref().d) {
 const pool = [...new Set(PRESETS.filter(p => keys.includes(p[0])).flatMap(p => p[2]))], out = [];
 for (const id of pool) { if (secs(out, d) >= mins * 60) break; out.push(id); }
 return out;
}

/* ---------- Écran plein ---------- */
document.body.insertAdjacentHTML('beforeend', '<div id="etr" role="dialog" aria-modal="true" aria-label="Étirements"></div>');
let S = null, TK = null;
const el = () => $('#etr');
function open(s) { S = s; el().classList.add('on'); document.body.style.overflow = 'hidden'; draw(); }
function close() { clearInterval(TK); TK = null; S = null; const e = el(); e.classList.remove('on', 'et-sheet'); e.innerHTML = ''; document.body.style.overflow = ''; window.MM?.rerender?.(); }

function after(exs, nom) {
 if (!me() || pref().off || (window.AB && !AB.can())) return; /* étirements adaptés après la séance = Toque & Forme+ */
 const zones = window.MU?.zones?.(exs || []) || [];
 const ids = pick(zones.length ? zones : ['dos'], 240);
 open({ v: 'offre', ids, zones, nom: nom || '' });
}
function choose() { const p = pref(), libre = !window.AB || AB.can(); open({ v: 'choix', keys: libre ? p.keys || ['haut'] : ['tout'], mins: p.mins || 5 }); }

const zTxt = zs => { const t = zs.map(z => ZN[z]).filter(Boolean).slice(0, 3); return t.length > 1 ? t.slice(0, -1).join(', ') + ' et ' + t.at(-1) : t[0] || ''; };
const chip = t => `<span class="et-chip">${esc(t)}</span>`;

function draw() {
 const e = el(); if (!S) return; e.classList.toggle('et-sheet', S.v === 'choix');
 const d = pref().d;
 if (S.v === 'offre') {
  const m = minTxt(secs(S.ids, d)), z = zTxt(S.zones), assis = S.ids.some(id => ['enfant', 'fess', 'cobra', 'fente'].includes(id));
  e.innerHTML = `<div class="mug-in et-in"><button class="mug-x" data-et="close" aria-label="Fermer">${ico(X, 22)}</button><div class="grow"></div>
  <div class="et-done">${ico(OK, 22)}<span>${S.nom ? `« ${esc(S.nom)} » enregistrée` : 'Séance enregistrée'}</span></div>
  <div class="et-card"><div class="et-ct"><span class="et-ic">${fig('Bras au-dessus, penche sur le côté', 40, false)}</span><div><h2>On s’étire ${m} ?</h2><p>${z ? `Pour ${esc(z)} que tu viens de travailler.` : 'Pour bien récupérer de ta séance.'}</p></div></div>
  <div class="et-chips">${chip(`${S.ids.length} étirements`)}${chip(assis ? 'Un peu de sol' : 'Debout, sans matériel')}${chip('Minuteur guidé')}</div>
  <button class="p big" data-et="liste">Commencer les étirements</button><button class="et-lnk" data-et="close">Pas aujourd’hui</button></div>
  <div class="grow"></div><button class="et-lnk et-off" data-et="off">Ne plus me les proposer après la séance</button></div>`;
  return;
 }
 if (S.v === 'choix') {
  const ids = pickPreset(S.keys, S.mins);
  e.innerHTML = `<div class="sheet et-sh"><div class="mx-mh"><h3>Étirements</h3><button class="s" data-et="close">Fermer</button></div>
  <p class="mut" style="margin:0 0 10px">Un jour sans séance, après un footing ou juste pour te détendre. Choisis ce qui tire.</p>
  <div class="et-zones" role="group" aria-label="Zones à étirer">${PRESETS.map(([k, l]) => `<button data-et="zone" data-v="${k}" class="${S.keys.includes(k) ? 'on' : ''}" aria-pressed="${S.keys.includes(k)}">${esc(l)}</button>`).join('')}</div>
  <div class="et-dur"><span>Durée</span><div class="seg" role="group" aria-label="Durée totale">${MINS.map(m => `<button data-et="mins" data-v="${m}" class="${S.mins === m ? 'on' : ''}" aria-pressed="${S.mins === m}">${m} min</button>`).join('')}</div></div>
  <label class="et-sw"><span>Me les proposer après chaque séance</span><input type="checkbox" data-et="auto" ${pref().off ? '' : 'checked'}></label>
  <div class="bar"><button class="p" data-et="go" ${ids.length ? '' : 'disabled'}>${ids.length ? `Voir mes ${ids.length} étirements` : 'Choisis une zone'}</button></div></div>`;
  return;
 }
 if (S.v === 'liste') {
  const tot = secs(S.ids, d);
  e.innerHTML = `<div class="mug-in et-in"><button class="mug-x" data-et="${S.from === 'choix' ? 'choix' : 'offre'}" aria-label="Retour">${ico(BACK, 22)}</button>
  <small class="et-sm">${S.nom ? `Après « ${esc(S.nom)} »` : S.zones?.length ? 'Après ta séance' : 'Quand tu veux'}</small><h2 class="et-h">Tes étirements</h2>
  <p class="et-p">Doucement, sans forcer, en respirant. Ça tire un peu, jamais de douleur.</p>
  <div class="seg et-seg" role="group" aria-label="Durée par étirement">${[20, 30, 45].map(s => `<button data-et="d" data-v="${s}" class="${d === s ? 'on' : ''}" aria-pressed="${d === s}">${s} s</button>`).join('')}</div>
  <div class="et-list">${S.ids.map((id, k) => { const [n, z, two] = LIB[id]; return `<div class="et-row"><span class="et-th">${fig(n, 40, false)}</span><span class="grow"><b>${esc(n)}</b><small>${esc(z)} · ${d} s${two ? ' par côté' : ''}</small></span><button data-et="sw" data-k="${k}" aria-label="Changer ${esc(n)}">Changer</button></div>`; }).join('')}</div>
  <div class="grow"></div><div class="mug-b"><button class="p big" data-et="start">Commencer · ${minTxt(tot)}</button></div></div>`;
  return;
 }
 if (S.v === 'run') return drawRun();
 if (S.v === 'fin') {
  e.innerHTML = `<div class="mug-in et-in mug-end tf-reveal"><div class="grow"></div><div class="et-fin"><span class="et-big">${ico(OK, 48)}</span><h2 class="et-h">Bien étiré</h2><p>${S.done} étirement${S.done > 1 ? 's' : ''} · ${minTxt((Date.now() - S.t0) / 1000)}</p><p class="et-sm">Bois un grand verre d’eau.</p></div><div class="grow"></div>
  ${S.zones?.length || S.from !== 'choix' ? `<label class="et-sw et-swd"><span>Me les proposer après chaque séance</span><input type="checkbox" data-et="auto" ${pref().off ? '' : 'checked'}></label>` : ''}
  <div class="mug-b"><button class="p big" data-et="close">Terminer</button></div></div>`;
 }
}

/* ---------- Minuteur ---------- */
const PREP = 5, SIDE = 3, C = 345.6;
function step() { const id = S.ids[S.i], two = LIB[id][2]; return { id, two, n: LIB[id][0] }; }
function startPhase(ph) { const d = pref().d; S.ph = ph; S.dur = ph === 'go' ? d : ph === 'prep' ? PREP : SIDE; S.end = Date.now() + S.dur * 1000; S.paused = 0; drawRun(); }
function drawRun() {
 const e = el(), { n, two, id } = step(), [, z, , how] = LIB[id], nx = S.ids[S.i + 1];
 const side = two ? (S.side ? 'côté droit' : 'côté gauche') : '', prep = S.ph !== 'go';
 const next = two && !S.side ? 'Ensuite : côté droit' : nx ? `Ensuite : ${LIB[nx][0]}` : 'C’est le dernier';
 e.innerHTML = `<div class="mug-in et-in et-run"><div class="mug-h"><button class="mug-x" data-et="stop" aria-label="Arrêter les étirements">${ico(X, 22)}</button><span class="et-prog" aria-label="Étirement ${S.i + 1} sur ${S.ids.length}">${S.ids.map((_, k) => `<i class="${k < S.i ? 'ok' : k === S.i ? 'cur' : ''}"></i>`).join('')}</span><span class="et-n">${S.i + 1}/${S.ids.length}</span></div>
 <div class="mug-fig et-fig">${fig(n, 170, true)}</div>
 <small class="et-z">${esc(z)}${side ? ' · ' + side : ''}</small><h2 class="et-h">${esc(n)}</h2><p class="et-p">${esc(how)}</p>
 <div class="et-tm"><button data-et="t" data-v="-10" aria-label="Moins 10 secondes">−10</button>
 <div class="et-ring${prep ? ' prep' : ''}" role="timer" aria-live="off"><svg viewBox="0 0 130 130" aria-hidden="true"><circle cx="65" cy="65" r="55"/><circle id="etv" class="v" cx="65" cy="65" r="55" style="stroke-dasharray:${C}"/></svg><b id="ett"></b><small>${prep ? (S.ph === 'side' ? 'Change de côté' : 'Mets-toi en place') : 'Tiens'}</small></div>
 <button data-et="t" data-v="10" aria-label="Plus 10 secondes">+10</button></div>
 <p class="et-nx">${esc(next)}</p><div class="grow"></div>
 <div class="mug-b"><div class="row"><button class="big" data-et="pause">${S.paused ? 'Reprendre' : 'Pause'}</button><button class="big et-pass" data-et="pass">Passer</button></div></div></div>`;
 tick();
}
function left() { return S.paused ? S.left : Math.max(0, (S.end - Date.now()) / 1000); }
function tick() {
 if (!S || S.v !== 'run') return; const l = left(), s = Math.ceil(l), t = $('#ett'), v = $('#etv');
 if (t) t.textContent = `${Math.floor(s / 60)}:${p2(s % 60)}`;
 if (v) v.style.strokeDashoffset = (C * (1 - l / S.dur)).toFixed(1);
 if (!S.paused && l <= 0) advance();
}
function advance() {
 const { two } = step();
 if (S.ph === 'prep' || S.ph === 'side') { window.FB?.go('set'); return startPhase('go'); }
 window.FB ? FB.go('rest') : navigator.vibrate?.([200, 100, 200]);
 if (two && !S.side) { S.side = 1; return startPhase('side'); }
 S.done++; next();
}
function next() { S.side = 0; S.i++; if (S.i >= S.ids.length) return finish(); startPhase('prep'); }
function finish() { clearInterval(TK); TK = null; S.v = 'fin'; window.FB?.go('done'); try { const k = `tf_etirn.${me()}`; localStorage.setItem(k, String((+localStorage.getItem(k) || 0) + 1)); } catch (e) {} draw(); }
function start() { S.v = 'run'; S.i = 0; S.side = 0; S.done = 0; S.t0 = Date.now(); clearInterval(TK); TK = setInterval(tick, 250); startPhase('prep'); }

/* Changer un étirement : un autre de la même zone d'abord, sinon n'importe lequel qui n'est pas déjà dans la liste */
function swap(k) {
 const cur = S.ids[k], zs = LIB[cur][4].split(' '), free = IDS.filter(id => !S.ids.includes(id));
 const same = free.filter(id => LIB[id][4].split(' ').some(z => zs.includes(z))), pool = same.length ? same : free;
 if (!pool.length) return; S.rot = (S.rot || 0) + 1; S.ids[k] = pool[(S.rot - 1) % pool.length]; draw();
}

document.addEventListener('click', ev => {
 const b = ev.target.closest('[data-et]'); if (!b || !S) return; const a = b.dataset.et;
 if (a === 'auto') return setPref({ off: b.checked ? 0 : 1 });
 switch (a) {
  case 'close': close(); break;
  case 'off': setPref({ off: 1 }); window.MM?.toast?.('C’est noté. Tu les retrouves dans Muscu › Étirements.'); close(); break;
  case 'liste': S.v = 'liste'; draw(); break;
  case 'offre': S.v = 'offre'; draw(); break;
  case 'choix': S.v = 'choix'; draw(); break;
  case 'zone': { const v = b.dataset.v; if (v !== 'tout' && window.AB && !AB.gate('etir')) break; /* gratuit : 1 routine, « Tout le corps » */ S.keys = S.keys.includes(v) ? S.keys.filter(x => x !== v) : [...S.keys.filter(x => v === 'tout' ? false : x !== 'tout'), v]; setPref({ keys: S.keys }); draw(); break; }
  case 'mins': S.mins = +b.dataset.v; setPref({ mins: S.mins }); draw(); break;
  case 'go': S.ids = pickPreset(S.keys, S.mins); if (!S.ids.length) return; S.from = 'choix'; S.v = 'liste'; draw(); break;
  case 'd': setPref({ d: +b.dataset.v }); draw(); break;
  case 'sw': swap(+b.dataset.k); break;
  case 'start': start(); break;
  case 'stop': if (S.done) { finish(); } else close(); break;
  case 'pause': if (S.paused) { S.end = Date.now() + S.left * 1000; S.paused = 0; } else { S.left = left(); S.paused = 1; } drawRun(); break;
  case 'pass': if (S.ph !== 'go') { window.FB?.go('set'); startPhase('go'); } else { const { two } = step(); if (two && !S.side) { S.side = 1; startPhase('side'); } else { S.done++; next(); } } break;
  case 't': { const dv = +b.dataset.v; if (S.paused) S.left = Math.max(1, S.left + dv); else S.end = Math.max(Date.now() + 1000, S.end + dv * 1000); S.dur = Math.max(S.dur + dv, left(), 1); tick(); break; }
 }
});
document.addEventListener('keydown', ev => { if (ev.key === 'Escape' && S) close(); });
/* Fond de la feuille « À tout moment » : touche à côté = fermer */
document.addEventListener('click', ev => { if (S?.v === 'choix' && ev.target === el()) close(); });

window.ET = { after, choose, pick, pickPreset, LIB, secs, _S: () => S };
})();
