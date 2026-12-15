// Micro-animations (conseils d'animation validés par Antoine le 13/12/2026) :
// 1. une pulsation pour confirmer une action réussie (valider une série, ajouter, cuisiné…)
// 3. changer d'icône avec un flou (case cochée, étoile favori, « Cuisiné »…)
// 7. fréquent = moins d'animation : la même action répétée vite ne s'anime plus
// Rien ne bloque : l'action est déjà faite quand l'animation commence.
// Coupé si « Réduire les animations » (système ou Réglages de l'app).
(() => {
  const CONFIRM = new Set(['mu:gok', 'mu:lok', 'mu:ladd', 'mu:addacc', 'mu:addsug', 'mx:add', 'mx:usefav', 'mx:savemealok', 'mx:emok', 'mx:menuadd',
    'rp:ok', 'rp:add', 'rp:jadd', 'rp:addrow', 'rp:addst', 'rp:cookone', 'rp:cookplan', 'rp:cuit', 'ux:tok', 'ux:butok', 'ux:tadd', 'dr:ok']);
  const ACT = '[data-mu],[data-mx],[data-rp],[data-ux],[data-dr],[data-rg],[data-g]';
  const REPET = 1200; // ms : en dessous, une action répétée reste sans animation
  const mq = matchMedia('(prefers-reduced-motion: reduce)');
  const off = () => mq.matches || document.documentElement.classList.contains('no-motion');
  const last = {};

  const actOf = el => { for (const k of ['mu', 'mx', 'rp', 'ux', 'dr', 'rg', 'g']) if (el.dataset[k] != null) return k + ':' + el.dataset[k]; return ''; };
  // retrouve le même bouton après que l'écran a été redessiné
  const selOf = el => el.tagName.toLowerCase() + Object.keys(el.dataset).map(k => `[data-${k.replace(/[A-Z]/g, c => '-' + c.toLowerCase())}="${CSS.escape(el.dataset[k])}"]`).join('');
  const rejoue = (el, c) => { el.classList.remove(c); void el.offsetWidth; el.classList.add(c); el.addEventListener('animationend', () => el.classList.remove(c), { once: true }); };

  function fx(el, kind) {
    if (kind === 'pulse') rejoue(el, 'tf-pulse');
    else { const t = el.matches('input') ? el : el.querySelector('svg'); if (t) rejoue(t, 'tf-swap'); }
  }

  function quand(el) {
    if (off() || !el || el.disabled) return;
    const a = actOf(el), isToggle = el.matches('input[type=checkbox],[aria-pressed]') || a === 'mx:fav';
    const kind = CONFIRM.has(a) && !(isToggle && a === 'rp:cuit' && el.getAttribute('aria-pressed') === 'true') ? 'pulse' : isToggle ? 'swap' : '';
    if (!kind) return;
    const now = Date.now(), k = a || selOf(el);
    if (now - (last[k] || 0) < REPET) { last[k] = now; return; } // point 7 : geste fréquent, on reste sobre
    last[k] = now;
    const sel = selOf(el);
    // attendre que l'écran soit redessiné, puis animer le bouton (ou sa nouvelle version)
    requestAnimationFrame(() => requestAnimationFrame(() => {
      const t = el.isConnected ? el : document.querySelector(sel);
      if (t && t.offsetParent !== null) fx(t, kind);
    }));
  }

  document.addEventListener('click', e => { const el = e.target.closest?.(ACT); if (el && !el.matches('input')) quand(el); }, true);
  document.addEventListener('change', e => { if (e.target.matches?.('input[type=checkbox]')) quand(e.target); }, true);
  // 2. agrandir au lieu de remplacer : la fiche grandit depuis la carte touchée (et y retourne en se fermant)
  const inset = (src, el) => { const a = src.getBoundingClientRect(), b = el.getBoundingClientRect(), c = v => Math.max(0, v).toFixed(1) + 'px';
    return `inset(${c(a.top - b.top)} ${c(b.right - a.right)} ${c(b.bottom - a.bottom)} ${c(a.left - b.left)} round 16px)`; };
  const ok = (src, el) => !off() && src?.isConnected && el?.animate && src.getBoundingClientRect().height > 0;
  const grow = (src, el) => { if (!ok(src, el)) return false; const e = 'cubic-bezier(.2,.8,.2,1)'; el.style.animation = 'none'; if (el.parentElement) el.parentElement.style.animation = 'none';
    el.animate([{ clipPath: inset(src, el) }, { clipPath: 'inset(0 round 24px)' }], { duration: 380, easing: e });
    el.parentElement?.animate([{ backgroundColor: 'rgba(23,33,28,0)' }, {}], { duration: 380, easing: e }); return true; };
  const shrink = (src, el, done) => { if (!ok(src, el)) return false; const e = 'cubic-bezier(.4,0,.6,1)';
    el.parentElement?.animate([{}, { backgroundColor: 'rgba(23,33,28,0)' }], { duration: 260, easing: e, fill: 'forwards' });
    el.animate([{ clipPath: 'inset(0 round 24px)', opacity: 1 }, { clipPath: inset(src, el), opacity: .4 }], { duration: 260, easing: e, fill: 'forwards' }).onfinish = done; return true; };
  window.ANIM = { grow, shrink, pulse: el => !off() && el && fx(el, 'pulse'), swap: el => !off() && el && fx(el, 'swap'), _last: last };
})();
