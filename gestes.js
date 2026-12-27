/* Toque & Forme : petits gestes d'iPhone.
   1. Retour par le bord : glisser depuis le bord gauche revient en arrière. Passe par le bouton « Retour » déjà affiché
      (il reste là pour VoiceOver et le clavier) ; ne ferme jamais une fiche, pour ne pas perdre une saisie.
   2. Toucher le haut d'une fiche remonte sa liste (l'onglet déjà ouvert fait pareil pour la page : app.js). */
(() => {
const BORD = 26, SEUIL = 90;
const FICHES = '#tkm,#srm,#abm,#rplp,#rpm,#rpf,#uxm.on,#uxk.on,#mxm.on,#mum.on,#drm.on,#ptm,.co-ov,dialog[open]';
const RETOUR = '[data-rp="back"],[data-rp="pfback"],[data-rp="pfx"],[data-mx="dhback"],[data-mu="gback"],[data-co="back"]';
const PARENT = { courses: 'repas', prog: 'profil', obj: 'profil', reglages: 'profil' };
const calme = () => matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.classList.contains('no-motion');
const visible = e => !!e && e.getClientRects().length > 0;
let g = null;

/* Ce que fait « retour » ici, et ce qui suit le doigt (null : rien où revenir) */
function cible() {
  const f = [...document.querySelectorAll(FICHES)].filter(visible).pop();
  if (f) { const b = [...f.querySelectorAll(RETOUR)].find(visible); return b ? { els: [f.querySelector('.sheet') || b.closest('[role="dialog"]') || f.firstElementChild || f], go: () => b.click() } : null; }
  const app = document.getElementById('app'); if (!app) return null;
  const els = [...app.children].filter(e => !e.matches('header,nav'));
  const b = [...app.querySelectorAll('.mu-back button,.tf-back,[data-rp="cv"][data-v="liste"]')].find(visible); if (b) return { els, go: () => b.click() };
  let t = ''; try { t = localStorage.getItem('lm_tab') || ''; } catch (e) {}
   if (document.querySelector(`nav [data-t="${t}"]`)) return null; // un onglet du bas n'a pas de parent
  return PARENT[t] && window.MM?.go ? { els, go: () => window.MM.go(PARENT[t]) } : null;
}
const pose = (els, x, anim) => els.forEach(e => { e.style.transition = anim && !calme() ? 'transform .24s cubic-bezier(.2,.8,.2,1)' : 'none'; e.style.transform = x ? `translate3d(${x}px,0,0)` : ''; });
const range = els => els.forEach(e => { e.style.transform = ''; e.style.transition = ''; });

document.addEventListener('touchstart', e => {
  g = null; const p = e.touches[0]; if (e.touches.length !== 1 || p.clientX > BORD) return;
  if (e.target.closest?.('input,textarea,select,canvas,.mx-crop')) return;
  const c = cible(); if (c) g = { ...c, x0: p.clientX, y0: p.clientY, t0: Date.now(), dx: 0, on: false };
}, { passive: true });
document.addEventListener('touchmove', e => {
  if (!g) return; if (e.touches.length !== 1) { if (g.on) range(g.els); g = null; return; }
  const p = e.touches[0], dx = p.clientX - g.x0, dy = p.clientY - g.y0;
  if (!g.on) { if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return; if (dx < Math.abs(dy) * 1.2) { g = null; return; } g.on = true; }
  if (e.cancelable) e.preventDefault();
  g.dx = Math.max(0, dx); if (!calme()) pose(g.els, g.dx, false);
}, { passive: false });
function fin(annule) {
  const c = g; g = null; if (!c?.on) return;
  const vite = c.dx > 40 && c.dx / Math.max(1, Date.now() - c.t0) > .5;
  if (annule || (c.dx < SEUIL && !vite)) { pose(c.els, 0, true); setTimeout(() => range(c.els), 260); return; }
  if (calme()) { range(c.els); c.go(); return; }
  pose(c.els, innerWidth, true); setTimeout(() => { range(c.els); c.go(); }, 200);
}
document.addEventListener('touchend', () => fin(false), { passive: true });
document.addEventListener('touchcancel', () => fin(true), { passive: true });

document.addEventListener('click', e => {
  const h = e.target.closest?.('.sheet .mx-top'); if (!h || e.target.closest('button,a,input,select,textarea,label,summary,[role="button"]')) return;
  const s = h.closest('.sheet'); if (s.scrollTop > 40) s.scrollTo({ top: 0, behavior: calme() ? 'auto' : 'smooth' });
});

/* ---------- Scanner : photo cadrée et balayée pendant la lecture, puis chaque élément rejoint sa ligne ----------
   Purement visuel : tout est déjà affiché et utilisable, un toucher arrête l'animation. */
const COCHE = '<span class="tf-scok" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path pathLength="1" d="M5 12.5l4.5 4.5L19 7.5"/></svg></span>';
const cadre = (src, fini) => `<div class="tf-sc${fini ? ' fini' : ''}"><div class="tf-scp"><img src="${src}" alt="Ta photo">${fini ? COCHE : '<span class="tf-scl" aria-hidden="true"><i></i></span>'}<i class="tf-scc" aria-hidden="true"><b></b><b></b><b></b><b></b></i></div></div>`;
function envol(boite, photo, lignes, fin) {
 const L = [...lignes], de = photo?.getBoundingClientRect(); if (calme() || !boite?.animate || !de?.width || !L.length) return fin?.();
 const pas = Math.min(150, 1000 / L.length), H = innerHeight, A = [];
 L.forEach((l, i) => { const r = l.getBoundingClientRect(); if (r.top > H) return;
  A.push(l.animate([{ transform: `translate(${de.left + de.width / 2 - r.left - r.width / 2}px,${de.top + de.height / 2 - r.top - r.height / 2}px) scale(.18)`, opacity: 0 }, { opacity: 1, offset: .35 }, { transform: 'none', opacity: 1 }], { duration: 480, delay: 120 + i * pas, easing: 'cubic-bezier(.2,.85,.25,1)', fill: 'backwards' })); });
 const stop = () => A.forEach(a => a.finish()); boite.addEventListener('pointerdown', stop, { once: true, capture: true });
 Promise.allSettled(A.map(a => a.finished)).then(() => { boite.removeEventListener('pointerdown', stop, true); fin?.(); });
}
window.SCAN = { cadre, envol, calme, COCHE };
})();
