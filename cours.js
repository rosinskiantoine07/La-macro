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

/* Mouvements : b = durée d'un cycle de respiration (s), a = vrai si on commence en soufflant */
const resp = (b, a) => t => ((t % b) / b < .5) === !!a ? 'Souffle' : 'Inspire';
const mv = (n, how, r) => ({ n, how, r });
const MV = {
 souffle: mv('Grande respiration', 'Inspire en montant les bras, souffle en les redescendant. Grandis-toi, épaules relâchées.', resp(8)),
 chatvache: mv('Le chat et la vache', 'Mains sous les épaules. Souffle en arrondissant le dos, inspire en le creusant doucement.', resp(8, 1)),
 birddog: mv('Bird-dog', 'Tends un bras et la jambe opposée, sans bouger le bassin. Reviens et change de côté.', resp(3.5, 1)),
 deadbug: mv('Bras et jambe opposés', 'Sur le dos, bas du dos au sol. Allonge un bras et la jambe opposée, lentement.', resp(3, 1)),
 cent: mv('Le cent', 'Tête et épaules levées, regard vers les cuisses. Petits battements des bras. Si la nuque tire, pose la tête.', resp(8)),
 jambeseule: mv('Extension d’une jambe', 'Ramène un genou vers toi et allonge l’autre jambe. Change sans relâcher le ventre.', resp(4, 1)),
 cercles: mv('Cercles de jambe', 'Une jambe vers le plafond, dessine de petits cercles. Le bassin ne bouge pas.', resp(5, 1)),
 nage: mv('La nage', 'Sur le ventre, lève un bras et la jambe opposée, puis change. Regard vers le sol, nuque longue.', resp(6)),
 cotejambe: mv('Levé de jambe sur le côté', 'En appui sur le coude, monte la jambe du dessus sans rouler vers l’arrière.', resp(4, 1)),
 ciseaux: mv('Les ciseaux', 'Tête levée, les deux jambes en l’air. Descends l’une, puis l’autre, sans décoller le bas du dos.', resp(4, 1)),
 pointes: mv('Pointes au sol', 'Genoux à angle droit. Descends un pied effleurer le tapis, remonte, change.', resp(2.5, 1)),
 etoile: mv('L’étoile', 'Allonge bras et jambes en soufflant, ramène les genoux en inspirant. Plus les jambes sont hautes, plus c’est facile.', resp(6, 1)),
 bridge: mv('Le pont', 'Pieds à plat près des fesses. Monte le bassin en serrant les fessiers, redescends vertèbre par vertèbre.', resp(5, 1)),
 bridge1: mv('Pont sur une jambe', 'Une jambe tendue, monte le bassin avec l’autre sans le laisser pencher. Trop dur ? Fais le pont normal.', resp(5, 1)),
 clam: mv('Le coquillage', 'Sur le côté, genoux pliés, pieds collés. Ouvre le genou du dessus sans rouler vers l’arrière.', resp(4, 1)),
 crunch: mv('Relevé de buste', 'Mains derrière la tête, coudes ouverts. Décolle les épaules en soufflant, menton loin de la poitrine.', resp(4, 1)),
 legraise: mv('Levé de jambes', 'Bas du dos collé au sol. Monte les jambes, redescends seulement aussi bas que ton dos le permet.', resp(6, 1)),
 sideplank: mv('Planche de côté', 'Coude sous l’épaule, corps aligné. Pousse le sol, hanches hautes. Pose les genoux si besoin.', resp(6)),
 superman: mv('Superman', 'Sur le ventre, décolle bras et jambes de quelques centimètres, puis relâche. Regard vers le sol.', resp(5, 1)),
 donkey: mv('Coup de pied vers le ciel', 'À quatre pattes, pousse le talon vers le plafond. Ventre serré, sans creuser le dos.', resp(3.5, 1)),
 hydrant: mv('Levé de genou de côté', 'À quatre pattes, ouvre le genou sur le côté sans basculer le bassin.', resp(3.5, 1)),
 planktouch: mv('Planche, toucher d’épaule', 'En planche, touche l’épaule opposée sans balancer les hanches. Genoux au sol si besoin.', resp(4, 1)),
 climb: mv('Grimpeur lent', 'En planche, ramène un genou vers la poitrine, puis l’autre. Sans sauter, à ton rythme.', resp(4, 1)),
 squatbw: mv('Squat', 'Fesses vers l’arrière comme pour t’asseoir, talons au sol, poitrine fière. Remonte en soufflant.', resp(4)),
 lungeback: mv('Fente arrière', 'Recule un pied et descends le genou près du sol. Buste droit, pousse sur le talon avant.', resp(4)),
 laterallunge: mv('Fente sur le côté', 'Grand pas de côté, fesses en arrière, l’autre jambe tendue. Reviens au centre.', resp(4.5)),
 stepjack: mv('Jumping jack sans saut', 'Un pied sur le côté en levant les bras, reviens, puis l’autre. Aucun saut.', resp(4.8)),
 boxe: mv('Boxe dans le vide', 'Jambes fléchies, mains devant le menton. Un coup droit, puis l’autre, ventre serré.', resp(3.2, 1)),
 genoucoude: mv('Genou vers le coude', 'Debout, mains près de la tête. Monte le genou et viens à sa rencontre avec le buste.', resp(2.6, 1)),
 talons: mv('Talons aux fesses', 'Ramène un talon vers la fesse puis l’autre, en balançant les bras. Toujours un pied au sol.', resp(4)),
 patineur: mv('Le patineur', 'Un pied passe derrière l’autre en fléchissant, les bras suivent. Glisse, ne saute pas.', resp(5.2)),
 etenfant: mv('Posture de l’enfant', 'Fesses vers les talons, bras loin devant. Laisse le dos se relâcher et respire.', resp(8)),
 etcobra: mv('Le cobra', 'Mains sous les épaules, lève doucement la poitrine, bassin au sol, épaules basses.', resp(8)),
 etfess: mv('Étirement des fessiers', 'Ramène un genou contre la poitrine avec les mains. Détends les épaules.', resp(8, 1)),
 etfente: mv('Fente basse', 'Un genou au sol, avance doucement le bassin jusqu’à sentir l’avant de la hanche.', resp(8, 1)),
 etischio: mv('Arrière de la cuisse', 'Talon devant, jambe tendue, penche le buste dos droit.', resp(8, 1)),
 etquad: mv('Avant de la cuisse', 'Attrape la cheville, talon vers la fesse, genoux serrés. Tiens-toi au mur si besoin.', resp(8, 1)),
 etcote: mv('Étirement sur le côté', 'Un bras au-dessus de la tête, penche-toi de l’autre côté. Les hanches restent droites.', resp(8, 1)),
 etcroise: mv('Épaules', 'Un bras tendu devant la poitrine, ramène-le doucement avec l’autre.', resp(8, 1)),
 ettri: mv('Arrière des bras', 'Coude vers le plafond, main dans le dos. L’autre main pousse doucement le coude.', resp(8, 1))
};
/* [mouvement, secondes, précision] ; COTES = le même mouvement, un côté puis l'autre (image en miroir) */
const e = (m, s, x) => ({ m, s, x: x || '' });
const COTES = (m, s, x = '') => [e(m, s, 'Premier côté' + x), { ...e(m, s, 'Deuxième côté' + x), g: 1 }];
const DEUX = l => l.map(o => ({ ...o, x: o.x ? o.x + ', deuxième tour' : 'Deuxième tour' }));
const ECH = () => [e('souffle', 40, 'On commence'), e('chatvache', 50, 'Échauffement')];
const CALME = () => [e('etenfant', 45, 'Retour au calme'), e('souffle', 40, 'Bravo, respire')];
const deux = (l, fin = CALME()) => [...ECH(), ...l, ...DEUX(l), ...fin];
const COURS = [
 { id: 'debutant', g: 'Pilates', n: 'Pilates débutant', sous: 'Corps entier, tout en douceur', rep: 15, img: 'chatvache',
  l: [...ECH(), e('bridge', 45), e('birddog', 45), e('deadbug', 45), e('cent', 30), e('jambeseule', 40), ...COTES('clam', 35), e('nage', 30), e('etcobra', 30), ...CALME()] },
 { id: 'ventre', g: 'Pilates', n: 'Ventre et dos', sous: 'Gainage sans impact', rep: 15, img: 'ciseaux',
  l: [...ECH(), e('pointes', 40), e('cent', 40), e('jambeseule', 40), e('ciseaux', 40), e('crunch', 40), e('etoile', 40), e('nage', 40), e('superman', 40), e('birddog', 45), e('deadbug', 45), e('cercles', 40), e('legraise', 35), e('etcobra', 30), ...CALME()] },
 { id: 'complet', g: 'Pilates', n: 'Pilates corps entier', sous: 'Ventre, dos, hanches et fessiers', rep: 15, img: 'cotejambe',
  l: [...ECH(), e('bridge', 45), e('cent', 40), e('cercles', 40), e('etoile', 40), e('ciseaux', 40), e('crunch', 40), ...COTES('cotejambe', 35), ...COTES('clam', 35), ...COTES('sideplank', 25), e('nage', 40), e('superman', 40), e('birddog', 45), e('planktouch', 30), e('deadbug', 45), e('jambeseule', 40), e('legraise', 35), e('bridge', 45, 'Dernier effort'), e('etcobra', 30), ...COTES('etfess', 30), ...CALME()] },
 { id: 'fessiers', g: 'Fessiers et cuisses', n: 'Fessiers et cuisses', sous: 'Galbe sans matériel', rep: 15, img: 'donkey',
  l: [...ECH(), e('bridge', 45), e('squatbw', 45), ...COTES('lungeback', 40), ...COTES('donkey', 35), ...COTES('hydrant', 35), e('laterallunge', 45), ...COTES('bridge1', 30), ...COTES('clam', 35), e('squatbw', 45, 'Dernier effort'), ...COTES('etfente', 30), ...COTES('etfess', 30), ...CALME()] },
 { id: 'cardio', g: 'Cardio sans saut', n: 'Cardio sans saut', sous: 'Pour transpirer sans déranger les voisins', rep: 20, img: 'genoucoude', tonique: 1,
  l: [e('souffle', 30, 'On commence'), e('talons', 40, 'Échauffement'), e('stepjack', 40), e('boxe', 40), e('genoucoude', 40), e('patineur', 40), e('squatbw', 40), e('climb', 30), ...DEUX([e('stepjack', 40), e('boxe', 40), e('genoucoude', 40), e('patineur', 40), e('squatbw', 40), e('climb', 30)]), e('talons', 40, 'On redescend'), ...COTES('etischio', 30), ...COTES('etquad', 30), e('souffle', 40, 'Bravo, respire')] },
 { id: 'express', g: 'Cardio sans saut', n: 'Cardio express', sous: 'Court et tonique', rep: 15, img: 'boxe', tonique: 1,
  l: [e('talons', 40, 'Échauffement'), ...[e('stepjack', 40), e('boxe', 40), e('genoucoude', 40), e('patineur', 40)], ...DEUX([e('stepjack', 40), e('boxe', 40), e('genoucoude', 40)]), e('souffle', 40, 'Bravo, respire')] },
 { id: 'etirements', g: 'Étirements', n: 'Étirements du soir', sous: 'Pour relâcher avant de dormir', rep: 8, img: 'etcote',
  l: [e('souffle', 45, 'On se pose'), e('chatvache', 60), e('etenfant', 50), e('etcobra', 40), ...COTES('etfess', 35), ...COTES('etfente', 35), ...COTES('etischio', 30), ...COTES('etquad', 30), ...COTES('etcote', 30), ...COTES('etcroise', 25), ...COTES('ettri', 25), e('etenfant', 45, 'Retour au calme'), e('souffle', 45, 'Bonne soirée')] }
];
const PRET = ['bridge','chatvache','cent','deadbug','birddog','clam','jambeseule','etcobra','nage','etenfant','souffle','stepjack','boxe','genoucoude','talons','squatbw','patineur',]; // animations déjà calculées
COURS.splice(0, COURS.length, ...COURS.filter(c => c.l.every(x => PRET.includes(x.m))));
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
  <p class="cr-mut">Sans matériel et sans saut. Il te faut un tapis et un peu de place.</p>
  ${[...new Set(COURS.map(c => c.g))].map(g => `<h3>${g}</h3>${COURS.filter(c => c.g === g).map(c => `<button class="cr-card" data-cr="voir" data-v="${c.id}"><img src="cours/${c.img}.jpg" alt="" loading="lazy" width="720" height="660"><span><b>${c.n}</b><small>${minutes(c)} min · ${c.sous}${f[c.id] ? ` · fait ${f[c.id]} fois` : ''}</small></span></button>`).join('')}`).join('')}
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
 <div class="cr-sc"><video id="cr-v" muted playsinline loop preload="auto"></video><span class="cr-mot" id="cr-mot" hidden></span><span class="cr-br" id="cr-br" hidden></span></div>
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
 v.classList.toggle('miroir', !!x.g);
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
 /* décompte sonore des 3 dernières secondes et petit mot à l'écran */
 const reste = Math.ceil(S.left); if (!S.paused && reste <= 3 && reste !== S.bip) { S.bip = reste; window.FB?.go('set'); }
 const mot = S.ph !== 'go' ? '' : S.left <= 8 ? 'Dernières secondes, tiens bon' : S.dur >= 40 && Math.abs(S.left - S.dur / 2) < 3 ? 'Tu es à la moitié' : '';
 const em = $('#cr-mot'); if (em.textContent !== mot) em.textContent = mot; em.hidden = !mot;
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
let MUS = '', MUSP = null, MNOM = 'musique';
const choisirMusique = c => { const n = c.tonique ? 'tonique' : 'musique'; if (n !== MNOM) { MNOM = n; MUS = ''; MUSP = null; if (AU) { AU.pause(); AU.removeAttribute('src'); } } };
const chargeMusique = () => MUSP || (MUSP = fetch(`cours/${MNOM}.m4a`).then(r => { if (!r.ok) throw 0; return r.blob(); }).then(b => MUS = URL.createObjectURL(new Blob([b], { type: 'audio/mp4' }))).catch(() => { MUSP = null; }));
function musique(on) {
 if (!AU) { AU = new Audio(); AU.loop = true; AU.volume = .7; }
 if (!on) return AU.pause();
 const joue = () => { if (AU.getAttribute('src') !== MUS) AU.src = MUS; AU.play().catch(() => {}); };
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
  case 'voir': S = { v: 'detail', c: COURS.find(c => c.id === b.dataset.v) }; S.c.l.slice(0, 2).forEach(x => video(x.m)); choisirMusique(S.c); chargeMusique(); draw(); el().scrollTop = 0; break;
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
