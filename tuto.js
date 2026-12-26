/* Toque & Forme : tutoriel de première connexion (maquettes Tuto 0 à 5 validées le 10/12/2026).
   Bienvenue après la création du profil, puis 5 étapes qui éclairent chaque onglet.
   Vu une fois par profil (localStorage tf_tuto.<profil>), à revoir depuis Objectifs. */
(() => {
 const $ = s => document.querySelector(s);
 const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
 const ico = d => `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
 const I = {
  jour: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r=".8" fill="currentColor"/>',
  repas: '<path d="M4 13h16a8 8 0 0 1-16 0z"/><path d="M9 9c0-1.5 1-2 1-3.5M13 9c0-1.5 1-2 1-3.5"/>',
  courses: '<path d="M6 8h12l-1 12H7z"/><path d="M9 8V6.5a3 3 0 0 1 6 0V8"/>',
  muscu: '<path d="M6.5 7v10M17.5 7v10M3.5 9.5v5M20.5 9.5v5M6.5 12h11"/>'
 };
 const ALL = [
  { t: 'jour', sel: 'nav [data-t=jour]', h: 'Aujourd’hui', p: 'Ta <b>semaine</b> en haut : une flamme par jour réussi. En dessous, ton objectif du jour et ce que tu as mangé.' },
  { t: 'repas', sel: 'nav [data-t=repas]', h: 'Repas', p: 'Ton <b>planning</b> de la semaine et les recettes. Sur une recette, tu peux <b>échanger un ingrédient</b>.' },
  { t: 'repas', sel: '.tf-cart, nav [data-t=courses]', h: 'Courses', p: 'Ta liste se remplit <b>toute seule</b>, par rayon. Après les courses, <b>photographie ton ticket</b> ou ta commande drive : elle se coche (Forme+).' },
  { t: 'jour', sel: 'nav [data-t=decouvrir]', h: 'Découvrir', p: 'Les recettes et les séances des <b>autres Toquis</b>.' },
  { t: 'muscu', sel: 'nav [data-t=muscu]', h: 'Muscu', p: 'Ton <b>programme</b> et tes séances. Note tes charges, l’app les augmente quand tu progresses.', si: 'muscu' },
  { t: 'jour', sel: '.lm-who', h: 'Ton profil', p: 'Ton objectif, ton programme et les <b>goûts</b> de chacun. Tout se change ici.' },
  { t: 'jour', sel: 'nav .tf-plus', h: 'Le bouton +', p: 'Pour noter ce que tu manges : <b>scanne</b> un code-barres ou cherche un aliment. Il ajoute aussi un repas, un article, une séance, ou lit <b>ton ticket et ton drive</b>.', btn: 'Terminer' }
 ];
 let STEPS = ALL;
 /* une étape qui montre un onglet sorti de la barre est sautée */
 const preparer = () => { STEPS = ALL.filter(s => (!s.si || !window.UX?.has || window.UX.has(s.si)) && (!s.sel.includes('data-t=') || $(s.sel))); };
 const KEY = () => 'tf_tuto.' + (window.MX?.me?.() || '');
 const seen = () => { try { return !!localStorage.getItem(KEY()); } catch (e) { return true; } };
 const mark = () => { try { localStorage.setItem(KEY(), '1'); } catch (e) {} };
 let step = -1, back = null;
 // une feuille (scanner, choix des plats…) est ouverte : on attend qu'elle se ferme
 const sheetOpen = () => [...document.querySelectorAll('[role=dialog], dialog')].some(e => e.closest('#tfu') ? false : e.getClientRects().length > 0);

 function close(go) {
  $('#tfu')?.remove(); step = -1; mark();
  document.removeEventListener('keydown', onKey, true);
  if (go) window.MM?.go?.(go);
  (back && document.contains(back) ? back : $('nav [aria-current]'))?.focus?.();
 }
 function onKey(e) {
  if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); }
  else if (e.key === 'Tab') { // garder le focus dans la bulle
   const f = [...($('#tfu')?.querySelectorAll('button') || [])]; if (!f.length) return;
   const i = f.indexOf(document.activeElement);
   if (e.shiftKey && i <= 0) { e.preventDefault(); f.at(-1).focus(); } else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
  }
 }
 function shell(html) {
  $('#tfu')?.remove();
  const t = $('#toast'); if (t) t.style.display = 'none'; // un message en cours ne doit pas cacher les boutons
  document.body.insertAdjacentHTML('beforeend', `<div id="tfu">${html}</div>`);
  document.addEventListener('keydown', onKey, true);
  setTimeout(() => $('#tfu .p')?.focus(), 30);
 }

 function welcome() {
  back = document.activeElement; step = 0; preparer();
  const nm = window.MX?.who?.() || '';
  const L = [['jour', 'Ton objectif et ta journée'], ['repas', 'Tes plats pour toute la semaine'], ['courses', 'La liste se remplit toute seule'], ['muscu', 'Un programme muscu qui progresse']].filter(([k]) => k !== 'muscu' || !window.UX?.has || window.UX.has('muscu'));
  shell(`<div class="tfu-dim"></div><div class="tfu-wel" role="dialog" aria-modal="true" aria-labelledby="tfuh">
   <img src="icons/icon.svg" width="88" height="88" alt="">
   <h2 id="tfuh">Bienvenue${nm ? ', ' + esc(nm) : ''}</h2>
   <p>Toque &amp; Forme prépare tes repas de la semaine, ta liste de courses et tes séances.</p>
   <ul>${L.map(([k, t]) => `<li><span>${ico(I[k])}</span>${t}</li>`).join('')}</ul>
   <button class="p big" data-tu="skip">C’est parti</button>
   <button class="tfu-l" data-tu="next">Visite guidée (30 secondes)</button>
   <small>Tu pourras revoir ce tutoriel dans Objectifs.</small>
  </div>`);
 }

 function show(n) {
  step = n; const s = STEPS[n - 1];
  if (window.MM && s.t) window.MM.go(s.t);
  requestAnimationFrame(() => {
   const el = $(s.sel); if (!el) return close();
   shell(`<div class="tfu-spot" aria-hidden="true"></div>
   <div class="tfu-bub" role="dialog" aria-modal="true" aria-labelledby="tfuh" aria-describedby="tfup">
    <div class="tfu-top"><span class="tfu-dots" aria-hidden="true">${STEPS.map((_, i) => `<i class="${i === n - 1 ? 'on' : ''}"></i>`).join('')}</span><span class="tfu-n">Étape ${n} sur ${STEPS.length}</span></div>
    <h2 id="tfuh">${s.h}</h2>
    <p id="tfup">${s.p}</p>
    <div class="tfu-b"><button data-tu="skip">Passer</button><button class="p" data-tu="${n === STEPS.length ? 'end' : 'next'}">${s.btn || 'Suivant'}</button></div>
   </div>`);
   place();
  });
 }
 function place() {
  const s = STEPS[step - 1], el = s && $(s.sel), sp = $('#tfu .tfu-spot'), bub = $('#tfu .tfu-bub');
  if (!el || !sp || !bub) return;
  const r = el.getBoundingClientRect(), d = Math.max(r.width, r.height) + 14;
  Object.assign(sp.style, { width: d + 'px', height: d + 'px', left: (r.left + r.width / 2 - d / 2) + 'px', top: (r.top + r.height / 2 - d / 2) + 'px' });
  // cible en haut de l'écran (scanner) : la bulle passe dessous
  if (r.top < innerHeight / 2) { bub.style.bottom = 'auto'; bub.style.top = (r.top + r.height / 2 + d / 2 + 16) + 'px'; }
  else { bub.style.top = 'auto'; bub.style.bottom = (innerHeight - r.top + d / 2 - r.height / 2 + 16) + 'px'; }
 }
 addEventListener('resize', () => { if (step > 0) place(); });

 document.addEventListener('click', e => {
  const b = e.target.closest('[data-tu]'); if (!b) return;
  const a = b.dataset.tu;
  if (a === 'skip') close();
  else if (a === 'next') show(step + 1);
  else if (a === 'end') close('repas');
  else if (a === 'replay') welcome();
 });

 window.TU = {
  // appelé à la fin de chaque affichage : lance le tuto une seule fois, quand le profil a ses objectifs
  maybe(tab) {
   if (step >= 0 || seen() || !window.MX?.ready?.() || !window.MX?.hasTargets?.() || tab === 'obj' || tab === 'prog') return;
   setTimeout(() => { if (step < 0 && !seen() && !sheetOpen()) welcome(); }, 400);
  },
  card: () => `<div class="card tfu-card"><b>Découvrir l’app</b><p class="mut">Revois en 30 secondes à quoi sert chaque onglet.</p><button data-tu="replay">Revoir le tutoriel</button></div>`,
  start: welcome, active: () => step >= 0
 };
})();
