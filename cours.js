/* Toque & Forme : cours à la maison (Pilates).
   La coach 3D (faite maison, dans son salon) montre chaque mouvement en boucle ; l'appli gère le minuteur,
   la respiration, les repos et la musique. Une vidéo par mouvement (dossier cours/), aucune voix pour l'instant.
   window.CR = { choose() } */
(() => {
'use strict';
const $ = s => document.querySelector(s);
const me = () => window.MX?.me?.() || '';
const ico = (p, s = 22) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
const X = '<path d="M6 6l12 12M18 6L6 18"/>', PREV = '<path d="M15 5l-7 7 7 7"/>', NEXT = '<path d="m9 5 7 7-7 7"/>';
const SON = '<path d="M9 18V6l10-2v12M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0zm10-2a3 3 0 1 1-6 0 3 3 0 0 1 6 0z"/>';

/* Mouvements : p = durée d'une boucle vidéo (s), r = respiration selon le temps écoulé */
const moitie = p => t => (t % p) / p < .5 ? 'Souffle' : 'Inspire';
const MV = {
 debout: { n: 'Respiration debout', how: 'Pieds sous les hanches, épaules relâchées. Grandis-toi et respire lentement.', r: t => t % 8 < 4 ? 'Inspire' : 'Souffle' },
 chatvache: { n: 'Le chat et la vache', how: 'Mains sous les épaules. Souffle en arrondissant le dos, inspire en le creusant doucement.', p: 8, r: moitie(8) },
 birddog: { n: 'Bird-dog', how: 'Tends un bras et la jambe opposée, sans bouger le bassin. Reviens et change de côté.', p: 7, r: t => (t % 3.5) / 3.5 < .5 ? 'Souffle' : 'Inspire' },
 deadbug: { n: 'Bras et jambe opposés', how: 'Sur le dos, bas du dos au sol. Allonge un bras et la jambe opposée, lentement.', p: 6, r: t => (t % 3) / 3 < .5 ? 'Souffle' : 'Inspire' },
 cent: { n: 'Le cent', how: 'Tête et épaules levées, regard vers les cuisses. Petits battements des bras. Si la nuque tire, pose la tête.', p: .8, r: t => t % 8 < 4 ? 'Inspire' : 'Souffle' },
 jambeseule: { n: 'Extension d’une jambe', how: 'Ramène un genou vers toi et allonge l’autre jambe. Change sans relâcher le ventre.', p: 4, r: moitie(4) },
 cercles: { n: 'Cercles de jambe', how: 'Une jambe vers le plafond, dessine de petits cercles. Le bassin ne bouge pas.', p: 5, r: moitie(5) },
 nage: { n: 'La nage', how: 'Sur le ventre, lève un bras et la jambe opposée, puis change. Regard vers le sol, nuque longue.', p: 3, r: t => t % 6 < 3 ? 'Inspire' : 'Souffle' },
 cotejambe: { n: 'Levé de jambe sur le côté', how: 'Allongé sur le côté, en appui sur le coude. Monte la jambe du dessus sans rouler vers l’arrière.', p: 4, r: moitie(4) }
};
/* [mouvement, secondes, précision] */
const e = (m, s, x) => ({ m, s, x: x || '' });
const COTES = s => [e('cotejambe', s, 'Premier côté'), e('cotejambe', s, 'Deuxième côté')];
const COURS = [
 { id: 'debutant', n: 'Pilates débutant', sous: 'Corps entier, tout en douceur', rep: 15, img: 'chatvache',
  l: [e('debout', 40), e('chatvache', 60, 'Échauffement'), e('birddog', 45), e('deadbug', 45), e('cent', 30), e('jambeseule', 45), e('birddog', 45, 'Deuxième tour'), e('deadbug', 45, 'Deuxième tour'), e('nage', 30), e('chatvache', 60, 'Retour au calme')] },
 { id: 'ventre', n: 'Ventre et dos', sous: 'Gainage sans impact', rep: 15, img: 'cent',
  l: [e('debout', 40), e('chatvache', 60, 'Échauffement'), e('deadbug', 50), e('cent', 40), e('jambeseule', 45), e('cercles', 45), e('nage', 40), e('birddog', 50), e('chatvache', 30, 'Pour souffler'), e('deadbug', 50, 'Deuxième tour'), e('cent', 40, 'Deuxième tour'), e('jambeseule', 45, 'Deuxième tour'), e('nage', 40, 'Deuxième tour'), e('birddog', 50, 'Deuxième tour'), e('chatvache', 60, 'Retour au calme')] },
 { id: 'complet', n: 'Corps entier', sous: 'Ventre, dos, hanches et fessiers', rep: 15, img: 'cotejambe',
  l: [e('debout', 45), e('chatvache', 60, 'Échauffement'), e('birddog', 50), ...COTES(40), e('deadbug', 50), e('cent', 40), e('cercles', 45), e('nage', 40), e('jambeseule', 45), e('chatvache', 40, 'Pour souffler'), e('birddog', 50, 'Deuxième tour'), ...COTES(40).map(x => ({ ...x, x: x.x + ', deuxième tour' })), e('deadbug', 50, 'Deuxième tour'), e('cent', 40, 'Deuxième tour'), e('nage', 40, 'Deuxième tour'), e('jambeseule', 45, 'Deuxième tour'), e('chatvache', 60, 'Retour au calme'), e('debout', 40, 'Bravo, respire')] }
];
const total = c => c.l.reduce((s, x, i) => s + x.s + (i ? c.rep : 0), 0);
const minutes = c => Math.round(total(c) / 60);
const mmss = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

/* ---------- Vidéos : chargées en entier (lecture hors connexion, pas de coupure) ---------- */
const BLOB = {};
const video = m => BLOB[m] || (BLOB[m] = fetch(`cours/${m}.mp4`).then(r => { if (!r.ok) throw 0; return r.blob(); }).then(b => URL.createObjectURL(new Blob([b], { type: 'video/mp4' }))).catch(() => { delete BLOB[m]; return ''; }));

/* ---------- Écran plein ---------- */
document.body.insertAdjacentHTML('beforeend', '<div id="crs" role="dialog" aria-modal="true" aria-label="Cours à la maison"></div>');
const el = () => $('#crs');
let S = null, TK = null, AU = null, WL = null;
const son = () => { try { return localStorage.getItem('tf_cours_son') !== '0'; } catch (e) { return true; } };
const faits = () => { try { return JSON.parse(localStorage.getItem(`tf_cours.${me()}`) || '{}'); } catch (e) { return {}; } };

function open(s) { S = s; el().classList.add('on'); document.body.style.overflow = 'hidden'; draw(); }
function stopRun() { clearInterval(TK); TK = null; AU?.pause(); WL?.release?.().catch(() => {}); WL = null; }
function close() { stopRun(); S = null; el().classList.remove('on'); el().innerHTML = ''; document.body.style.overflow = ''; window.MM?.rerender?.(); }
const choose = () => open({ v: 'choix' });

function draw() {
 if (!S) return; const h = el();
 if (S.v === 'choix') {
  const f = faits();
  h.innerHTML = `<div class="cr-in"><div class="cr-top"><h2>Cours à la maison</h2><button class="cr-x" data-cr="close" aria-label="Fermer">${ico(X)}</button></div>
  <p class="cr-mut">Pilates sans matériel. Il te faut un tapis et un peu de place.</p>
  ${COURS.map(c => `<button class="cr-card" data-cr="voir" data-v="${c.id}"><img src="cours/${c.img}.jpg" alt="" width="640" height="586"><span><b>${c.n}</b><small>${minutes(c)} min · ${c.sous}${f[c.id] ? ` · fait ${f[c.id]} fois` : ''}</small></span></button>`).join('')}
  <p class="cr-mut cr-pt">Ces cours ne remplacent pas un avis médical. Arrête en cas de douleur. Enceinte, juste après un accouchement ou avec un souci de dos : demande d’abord à un professionnel de santé.</p></div>`;
  return;
 }
 const c = S.c;
 if (S.v === 'detail') {
  h.innerHTML = `<div class="cr-in"><div class="cr-top"><button class="cr-x" data-cr="retour" aria-label="Retour">${ico(PREV)}</button></div>
  <h2>${c.n}</h2><p class="cr-mut">${minutes(c)} min · ${c.l.length} exercices · ${c.rep} s entre chaque</p>
  <ol class="cr-list">${c.l.map(x => `<li><img src="cours/${x.m}.jpg" alt="" loading="lazy" width="72" height="66"><span><b>${MV[x.m].n}</b><small>${x.x ? x.x + ' · ' : ''}${x.s} s</small></span></li>`).join('')}</ol>
  <div class="cr-bas"><button class="p big" data-cr="start">Commencer</button></div></div>`;
  return;
 }
 if (S.v === 'fin') {
  h.innerHTML = `<div class="cr-in cr-fin"><div><h2>Cours terminé</h2><p>${c.n} · ${Math.max(1, Math.round(S.actif / 60))} min</p><p class="cr-mut">Il est noté dans ton activité du jour. Bois un grand verre d’eau.</p></div><button class="p big" data-cr="close">Terminer</button></div>`;
  return;
 }
 /* en cours */
 h.innerHTML = `<div class="cr-in cr-run"><div class="cr-top"><button class="cr-x" data-cr="stop" aria-label="Arrêter le cours">${ico(X)}</button><div class="cr-prog">${c.l.map(x => `<i style="flex:${x.s}"><s></s></i>`).join('')}</div><button class="cr-x${son() ? ' on' : ''}" data-cr="son" aria-label="Musique" aria-pressed="${son()}">${ico(SON)}</button></div>
 <small class="cr-z" id="cr-z"></small><h2 id="cr-n"></h2>
 <div class="cr-sc"><video id="cr-v" muted playsinline loop preload="auto"></video><span class="cr-br" id="cr-br" hidden></span></div>
 <p class="cr-how" id="cr-how"></p>
 <div class="cr-tm"><button class="cr-x" data-cr="prev" aria-label="Exercice précédent">${ico(PREV)}</button><button class="cr-time" data-cr="pause" aria-label="Pause ou reprendre"><b id="cr-t"></b><small id="cr-p"></small></button><button class="cr-x" data-cr="pass" aria-label="Passer">${ico(NEXT)}</button></div></div>`;
 phase(S.ph);
}

/* ---------- Déroulé ---------- */
const PREP = 8;
function phase(ph) {
 S.ph = ph; const x = S.c.l[S.i], m = MV[x.m], repos = ph === 'repos';
 S.dur = repos ? (S.i ? S.c.rep : PREP) : x.s; S.left = S.dur; S.last = Date.now();
 $('#cr-z').textContent = repos ? (S.i ? 'Repos · ensuite' : 'Prépare-toi') : x.x || `Exercice ${S.i + 1} sur ${S.c.l.length}`;
 $('#cr-n').textContent = m.n; $('#cr-how').textContent = m.how;
 el().querySelector('.cr-run').classList.toggle('repos', repos);
 el().querySelectorAll('.cr-prog i').forEach((i, k) => { i.firstChild.style.width = k < S.i ? '100%' : '0'; });
 const v = $('#cr-v'), want = x.m; v.poster = `cours/${want}.jpg`;
 v.classList.toggle('miroir', x.x.startsWith('Deuxième côté'));
 if (v.dataset.m !== want) { v.dataset.m = want; v.removeAttribute('src'); v.load(); video(want).then(u => { if (u && S && v.dataset.m === want) { v.src = u; if (!S.paused) v.play().catch(() => {}); } }); }
 else { v.currentTime = 0; if (!S.paused) v.play().catch(() => {}); }
 const nx = S.c.l[S.i + 1]; if (nx) video(nx.m);
 tick();
}
function tick() {
 if (!S || S.v !== 'run') return;
 const now = Date.now(), dt = S.paused ? 0 : (now - S.last) / 1000; S.last = now;
 S.left -= dt; if (S.ph === 'go') S.actif += dt;
 if (S.left <= 0) { if (S.ph === 'repos') { window.FB?.go('set'); return phase('go'); } window.FB?.go('rest'); return suite(); }
 const t = $('#cr-t'), br = $('#cr-br'), v = $('#cr-v'), x = S.c.l[S.i];
 t.textContent = mmss(Math.ceil(S.left)); $('#cr-p').textContent = S.paused ? 'Reprendre' : 'Pause';
 const bar = el().querySelectorAll('.cr-prog s')[S.i]; if (bar && S.ph === 'go') bar.style.width = `${100 * (1 - S.left / S.dur)}%`;
 br.hidden = S.ph !== 'go'; if (!br.hidden) { const txt = MV[x.m].r(S.dur - S.left); if (br.textContent !== txt) br.textContent = txt; }
 v.dataset.etat = S.ph;
}
function suite() { S.i++; if (S.i >= S.c.l.length) return fin(); phase('repos'); }
function fin() {
 stopRun(); S.v = 'fin'; window.FB?.go('done'); noter(); draw();
}
function noter() {
 if (S.note || S.actif < 60) return; S.note = 1;
 try { const f = faits(); f[S.c.id] = (f[S.c.id] || 0) + 1; localStorage.setItem(`tf_cours.${me()}`, JSON.stringify(f)); } catch (e) {}
 window.MU?.noterCours?.(S.c.n, Math.max(1, Math.round(S.actif / 60)));
}
/* La musique est chargée d'avance, en entier : la lecture démarre au toucher de « Commencer » (exigé par l'iPhone) */
let MUS = '', MUSP = null;
const chargeMusique = () => MUSP || (MUSP = fetch('cours/musique.m4a').then(r => { if (!r.ok) throw 0; return r.blob(); }).then(b => MUS = URL.createObjectURL(new Blob([b], { type: 'audio/mp4' }))).catch(() => { MUSP = null; }));
function musique(on) {
 if (!AU) { AU = new Audio(); AU.loop = true; AU.volume = .7; }
 if (!on) return AU.pause();
 const joue = () => { if (!AU.src) AU.src = MUS; AU.play().catch(() => {}); };
 if (MUS) joue(); else chargeMusique().then(() => { if (MUS && S?.v === 'run' && !S.paused && son()) joue(); });
}
const eveil = () => navigator.wakeLock?.request('screen').then(l => { if (S?.v === 'run') WL = l; else l.release(); }).catch(() => {});
function start() {
 Object.assign(S, { v: 'run', i: 0, ph: 'repos', paused: false, actif: 0, note: 0 });
 if (son()) musique(true);
 eveil(); clearInterval(TK); TK = setInterval(tick, 200); draw();
}
function pause(p) {
 if (!S || S.v !== 'run' || S.paused === p) return; tick(); S.paused = p; S.last = Date.now();
 const v = $('#cr-v'); if (p) { v.pause(); AU?.pause(); } else { v.play().catch(() => {}); if (son()) musique(true); eveil(); }
 el().querySelector('.cr-run').classList.toggle('stop', p); tick();
}

document.addEventListener('click', ev => {
 const b = ev.target.closest('[data-cr]'); if (!b || !S) return;
 switch (b.dataset.cr) {
  case 'close': close(); break;
  case 'voir': S = { v: 'detail', c: COURS.find(c => c.id === b.dataset.v) }; S.c.l.slice(0, 2).forEach(x => video(x.m)); chargeMusique(); draw(); el().scrollTop = 0; break;
  case 'retour': S = { v: 'choix' }; draw(); break;
  case 'start': start(); break;
  case 'stop': if (S.actif >= 60) fin(); else close(); break;
  case 'pause': pause(!S.paused); break;
  case 'pass': if (S.ph === 'repos') phase('go'); else suite(); break;
  case 'prev': if (S.ph === 'go' && S.dur - S.left > 3) phase('repos'); else { S.i = Math.max(0, S.i - 1); phase('repos'); } break;
  case 'son': { const on = !son(); try { localStorage.setItem('tf_cours_son', on ? '1' : '0'); } catch (e) {} musique(on && !S.paused); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); break; }
 }
});
document.addEventListener('keydown', ev => { if (ev.key === 'Escape' && S && S.v !== 'run') close(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(true); });

window.CR = { choose, COURS, MV, total, _S: () => S };
})();
