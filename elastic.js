// Effet élastique (rubber band) façon iOS quand on tire au-delà du haut ou du bas
// d'une page, d'une fiche ou d'une liste qui défile. Tactile seulement.
// Désactivé si « Réduire les animations » (système ou Réglages de l'app).
(() => {
  const ZONES = '.sheet,.ux-k,.mug-in,.mu-hsc,.mu-lpl,.tfu-wel';
  const SKIP = 'input[type=range],textarea,select,canvas,video,[data-noelastic]';
  const C = 0.55; // constante de résistance d'iOS
  const mq = matchMedia('(prefers-reduced-motion: reduce)');
  const off = () => mq.matches || document.documentElement.classList.contains('no-motion');
  let g = null; // geste en cours

  const doc = () => document.scrollingElement || document.documentElement;
  const cible = t => {
    const z = t.closest?.(ZONES);
    if (z) return { box: z, els: [...z.children] };
    if (!t.closest?.('#app') || document.body.style.overflow === 'hidden') return null;
    return { box: doc(), els: [document.getElementById('app')] };
  };
  const bord = (box, dy) => {
    const max = box.scrollHeight - box.clientHeight;
    if (dy > 0) return box.scrollTop <= 0;
    return box.scrollTop >= max - 1;
  };
  const elast = (d, dim) => (1 - 1 / ((Math.abs(d) * C / dim) + 1)) * dim * Math.sign(d);
  const pose = (els, y, anim) => els.forEach(e => {
    if (!e) return;
    e.style.transition = anim ? 'transform .5s cubic-bezier(.17,.89,.32,1.12)' : 'none';
    e.style.transform = y ? `translate3d(0,${y.toFixed(1)}px,0)` : '';
  });
  const lacher = () => {
    if (!g) return;
    if (g.pull) { const els = g.els; pose(els, 0, true); setTimeout(() => els.forEach(e => { if (e && !e.style.transform) e.style.transition = ''; }), 520); }
    g = null;
  };

  document.addEventListener('touchstart', e => {
    lacher();
    if (off() || e.touches.length !== 1) return;
    const t = e.target;
    if (t.closest?.(SKIP)) return;
    const c = cible(t);
    if (!c) return;
    const p = e.touches[0];
    g = { ...c, x0: p.clientX, y0: p.clientY, sens: null, pull: false, base: 0 };
  }, { passive: true });

  document.addEventListener('touchmove', e => {
    if (!g) return;
    if (e.touches.length !== 1) return lacher();
    const p = e.touches[0], dx = p.clientX - g.x0, dy = p.clientY - g.y0;
    if (!g.sens) {
      if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
      g.sens = Math.abs(dx) > Math.abs(dy) ? 'h' : 'v';
    }
    if (g.sens === 'h') { g = null; return; }
    if (!g.pull) {
      // On ne prend la main que si le navigateur nous laisse annuler le défilement.
      if (!e.cancelable || !bord(g.box, dy)) return;
      g.pull = true; g.base = p.clientY; g.dir = Math.sign(dy);
    }
    const d = p.clientY - g.base;
    const dim = g.box === doc() ? innerHeight : (g.box.clientHeight || innerHeight);
    if (Math.sign(d) === -g.dir) { pose(g.els, 0); g.pull = false; return; }
    if (e.cancelable) e.preventDefault();
    pose(g.els, elast(d, dim) * 0.6);
  }, { passive: false });

  document.addEventListener('touchend', lacher, { passive: true });
  document.addEventListener('touchcancel', lacher, { passive: true });
})();
