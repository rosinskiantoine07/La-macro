/* Toque & Forme : glisser vers la gauche pour supprimer (comme sur iPhone).
   Marche sur toutes les listes qui ont déjà un bouton « Retirer » : courses, placard, mes plats,
   historique muscu, exercices en plus d'un cycle, sites drive, et les aliments du journal.
   Le bouton visible reste en place : VoiceOver et le clavier l'utilisent, rien ne change pour eux.
   Glisser un peu : le bouton rouge « Supprimer » apparaît. Glisser loin : c'est supprimé tout de suite.
   La suppression passe par le bouton existant, donc l'« Annuler » du message reste disponible. */
(() => {
const DEL = '[data-rp="del"],[data-rp="delauto"],[data-rp="unst"],[data-rp="delpl"],[data-mu="del"],[data-mu="delacc"],[data-mu="ldel"],[data-rg="drvdel"]';
const ROW = 'li,.mu-h,.mu-st,.mx-e';
const W = 116; // largeur du bouton rouge quand la ligne reste ouverte
const TRASH = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 11v6M14 11v6"/></svg>';
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.classList.contains('no-motion');

let cur = null, open = null, swallow = 0;

// la ligne et ce qui la supprime (null si la ligne ne se supprime pas)
function target(el) {
  if (!el || el.closest('input,textarea,select,.sw-act')) return null;
  const row = el.closest(ROW); if (!row || !row.closest('#app,.sheet,dialog,[role="dialog"]')) return null;
  if (row.matches('.mx-e')) return window.MX?.delEntry && row.dataset.id ? { row, run: () => window.MX.delEntry(row.dataset.id) } : null;
  const b = [...row.querySelectorAll(DEL)].find(x => x.closest(ROW) === row);
  return b ? { row, run: () => b.click() } : null;
}

function act(row) {
  let a = row.querySelector(':scope > .sw-act');
  if (!a) { a = document.createElement('button'); a.type = 'button'; a.className = 'sw-act'; a.tabIndex = -1; a.setAttribute('aria-hidden', 'true'); a.innerHTML = TRASH + '<span>Supprimer</span>'; row.appendChild(a); }
  return a;
}
function place(row, x, anim) {
  row.classList.add('sw-on'); row.style.transition = anim && !calm() ? 'transform .22s cubic-bezier(.2,.8,.2,1)' : 'none';
  row.style.transform = x ? `translateX(${x}px)` : '';
  row.style.clipPath = x ? `inset(-6px ${x}px -6px ${-x}px round 12px)` : ''; // la ligne ne déborde pas de sa carte
  const a = act(row); a.style.transition = row.style.transition.replace('transform', 'width'); a.style.width = Math.max(0, -x - 6) + 'px';
  a.classList.toggle('far', -x > far(row));
}
const far = row => Math.max(170, row.offsetWidth * 0.55);
function close(row, anim = true) {
  if (!row) return; if (open === row) open = null;
  place(row, 0, anim);
  setTimeout(() => { if (open !== row && row.style.transform === '') { row.classList.remove('sw-on'); row.querySelector(':scope > .sw-act')?.remove(); row.style.transition = ''; } }, anim && !calm() ? 240 : 0);
}
function commit(t) {
  open = null; try { navigator.vibrate?.(20); } catch (e) {}
  place(t.row, -t.row.offsetWidth, true);
  setTimeout(() => { t.row.classList.remove('sw-on'); t.row.style.transform = ''; t.row.style.clipPath = ''; t.row.style.transition = ''; t.row.querySelector(':scope > .sw-act')?.remove(); swallow = 0; t.run(); }, calm() ? 0 : 200);
}

function start(el, x, y) {
  const t = target(el);
  if (open && (!t || t.row !== open)) { close(open); if (!t) { swallow = Date.now(); return; } }
  if (!t) return;
  cur = { ...t, x0: x, y0: y, base: open === t.row ? -W : 0, dx: 0, mode: null };
}
function move(x, y, ev) {
  if (!cur) return;
  const mx = x - cur.x0, my = y - cur.y0;
  if (!cur.mode && ev?.cancelable && Math.abs(mx) > Math.abs(my) && (mx < 0 || cur.base)) ev.preventDefault(); // iPhone : bloquer tout de suite, sinon Safari défile et ignore la suite
  if (!cur.mode) { if (Math.abs(mx) < 6 && Math.abs(my) < 6) return; cur.mode = Math.abs(mx) > Math.abs(my) * 1.2 && (mx < 0 || cur.base) ? 'h' : 'v'; if (cur.mode === 'v') { cur = null; return; } }
  ev?.cancelable && ev.preventDefault();
  let dx = Math.min(0, cur.base + mx); const lim = cur.row.offsetWidth; if (dx < -lim) dx = -lim;
  cur.dx = dx; place(cur.row, dx, false);
}
function end() {
  const c = cur; cur = null; if (!c || c.mode !== 'h') return;
  swallow = Date.now();
  if (-c.dx > far(c.row)) commit(c);
  else if (-c.dx > 48) { open = c.row; place(c.row, -W, true); }
  else close(c.row);
}

// doigt (iPhone) : les événements tactiles gardent le défilement et le zoom normaux
document.addEventListener('touchstart', e => { if (e.touches.length !== 1) { cur = null; return; } const p = e.touches[0]; start(e.target, p.clientX, p.clientY); }, { passive: true });
document.addEventListener('touchmove', e => { if (!cur) return; if (e.touches.length !== 1) { if (cur.mode === 'h') close(cur.row); cur = null; return; } const p = e.touches[0]; move(p.clientX, p.clientY, e); }, { passive: false });
document.addEventListener('touchend', end, { passive: true });
document.addEventListener('touchcancel', () => { if (cur?.mode === 'h') close(cur.row); cur = null; }, { passive: true });
// souris (ordinateur, iPad avec trackpad)
document.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' && e.button === 0) start(e.target, e.clientX, e.clientY); });
document.addEventListener('pointermove', e => { if (e.pointerType === 'mouse' && cur) move(e.clientX, e.clientY, e); });
document.addEventListener('pointerup', e => { if (e.pointerType === 'mouse') end(); });

// le bouton rouge supprime ; un appui juste après un glissement n'ouvre rien
document.addEventListener('click', e => {
  const a = e.target.closest?.('.sw-act');
  if (a) { e.preventDefault(); e.stopPropagation(); const t = target(a.parentElement); if (t) commit(t); return; }
  if (Date.now() - swallow < 350) { e.preventDefault(); e.stopPropagation(); swallow = 0; }
}, true);
// clavier, défilement, autre écran : on referme
document.addEventListener('keydown', e => { if (e.key === 'Escape' && open) close(open); });
addEventListener('scroll', () => { if (open && !cur) close(open); }, { passive: true, capture: true });

window.SW = { close: () => open && close(open) };
})();
