/* Toque & Forme — mouvements de l'interface.
   Principe : l'action est toujours faite tout de suite, le mouvement ne fait que la raconter. Rien ne bloque un toucher.
   L'app redessine tout l'écran à chaque changement : MV.avant() note où étaient les choses, MV.apres() les fait
   partir de là. Si un deuxième dessin arrive pendant une animation, elle reprend où elle en était (VIF).
   Coupé si « Réduire les animations » est actif (iPhone ou Réglages de l'app). Styles : mouvement.css. */
(() => {
'use strict';
const mq = matchMedia('(prefers-reduced-motion: reduce)');
const calme = () => mq.matches || document.documentElement.classList.contains('no-motion');
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const RESSORT = CSS.supports?.('transition-timing-function', 'linear(0,1)')
 ? 'linear(0,.009,.035 2.1%,.141,.281 6.7%,.723 12.9%,.938 16.7%,1.017,1.077,1.121,1.149 24.3%,1.159,1.163,1.161,1.154 29.9%,1.129 32.8%,1.051 39.6%,1.017 43.1%,.991,.977 51%,.974 53.8%,.975 57.1%,.997 69.8%,1.003 76.9%,1.004 83.8%,1)' : 'cubic-bezier(.34,1.56,.64,1)';
const DOUX = 'cubic-bezier(.2,.8,.2,1)';
const visible = r => r && r.width > 0 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth;
const boite = e => e?.getBoundingClientRect?.();
const PEND = '#mxm.on,#uxm.on,#mum.on,#drm.on,#rpm:not(.tf-pg),#uxk.on,#mug.on'; // une fenêtre cache la page
const deux = f => requestAnimationFrame(() => requestAnimationFrame(f));

/* ---------- Animations qui survivent à un redessin ---------- */
let VIF = [];
/* get : retrouve l'élément ; kf, o : comme element.animate ; une clé déjà en cours n'est pas relancée */
function vif(cle, get, kf, o) {
 if (calme()) return; const el = get(); if (!el?.animate) return;
 VIF = VIF.filter(v => v.cle !== cle); const a = el.animate(kf, o); VIF.push({ cle, get, kf, o, t0: performance.now(), el, fin: (o.delay || 0) + o.duration }); return a;
}
const enCours = cle => VIF.some(v => v.cle === cle && performance.now() - v.t0 < v.fin);
function reprendre() {
 const t = performance.now(); VIF = VIF.filter(v => t - v.t0 < v.fin);
 VIF.forEach(v => { const el = v.get(); if (!el || el === v.el) return; v.el = el; if (v.monte) v.monte(el); const a = (v.cible ? v.cible(el) : el).animate(v.kf, v.o); a.currentTime = t - v.t0; });
}

/* ---------- Couche volante ---------- */
const couche = () => { let c = $('#mvl'); if (!c) { c = document.createElement('div'); c.id = 'mvl'; c.setAttribute('aria-hidden', 'true'); document.body.appendChild(c); } return c; };
/* Copie d'un dessin de plat ou d'aliment, prête à voler */
function copie(el) {
 if (!el) return null; const v = el.closest?.('.tf-viz') || (el.matches?.('.tf-viz') ? el : null), d = document.createElement('div'); d.className = 'mv-vol';
 const art = el.matches?.('svg,img') ? el : el.querySelector?.('svg.tf-da,svg.ia,img') || el.querySelector?.('svg'); if (!art) return null;
 if (v) { d.classList.add('viz', 'tf-viz'); d.dataset.viz = v.dataset.viz || ''; d.style.background = 'linear-gradient(140deg,var(--a),var(--b))'; }
 d.appendChild(art.cloneNode(true)); return d;
}
/* Vol en arc d'un rectangle à l'autre. x avance régulièrement, y monte puis retombe : deux boîtes emboîtées. */
function vol(obj, de, vers, o = {}) {
 if (!obj || !de || !vers) return Promise.resolve(); const c = couche(), box = document.createElement('div'), T = o.duree || 620, delay = o.delai || 0;
 const w = de.width, h = de.height, dx = vers.left + vers.width / 2 - de.left - w / 2, dy = vers.top + vers.height / 2 - de.top - h / 2, s = o.echelle || Math.max(.12, Math.min(vers.width / w, vers.height / h));
 const haut = Math.min(-36, -Math.abs(dx) * .18) + Math.min(0, dy); obj.style.cssText += `;width:${w}px;height:${h}px`;
 box.style.cssText = `transform:translate(${de.left}px,${de.top}px);width:${w}px;height:${h}px;z-index:${o.z || 2}`; if (delay) box.animate([{ visibility: 'hidden' }, { visibility: 'hidden' }], { duration: delay }); box.appendChild(obj); c.appendChild(box);
 const opt = { duration: T, delay, fill: 'both' };
 box.animate([{ transform: `translate(${de.left}px,${de.top}px)` }, { transform: `translate(${de.left + dx}px,${de.top}px)` }], { ...opt, easing: 'cubic-bezier(.35,.1,.6,1)' });
 const a = obj.animate([{ transform: 'none', easing: 'cubic-bezier(.2,.7,.4,1)' }, { transform: `translateY(${haut}px) scale(${1 + (s - 1) * .25}) rotate(${dx > 0 ? 10 : -10}deg)`, offset: .42, easing: 'cubic-bezier(.5,0,.9,.6)' }, { transform: `translateY(${dy}px) scale(${s}) rotate(${o.tourne || 0}deg)`, opacity: o.fond ? 0 : 1 }], opt);
 return a.finished.catch(() => {}).then(() => { box.remove(); });
}
/* Petites billes qui partent d'un point : une réussite, un cœur… */
function eclats(x, y, o = {}) {
 if (calme()) return; const c = couche(), n = o.n || 12, col = o.col || ['#FFC93C', '#2F5BEA', '#FF8A5C', '#8AA6FF'], R = o.r || 58;
 for (let i = 0; i < n; i++) { const e = document.createElement('i'), a = i / n * 6.283 + Math.random() * .5, r = R * (.6 + Math.random() * .6), t = 5 + Math.random() * 6; e.className = 'mv-pt'; e.style.cssText = `width:${t}px;height:${t}px;background:${col[i % col.length]}`; c.appendChild(e);
  e.animate([{ transform: `translate(${x}px,${y}px) scale(0)` }, { transform: `translate(${x + Math.cos(a) * r}px,${y + Math.sin(a) * r}px) scale(1)`, offset: .55, easing: 'ease-in' }, { transform: `translate(${x + Math.cos(a) * r * 1.15}px,${y + Math.sin(a) * r * 1.15 + 26}px) scale(0)` }], { duration: 640 + Math.random() * 220, easing: 'cubic-bezier(.1,.8,.3,1)', fill: 'both' }).onfinish = () => e.remove(); }
}
const eclatsDe = (el, o) => { const r = boite(el); if (visible(r)) eclats(r.left + r.width / 2, r.top + r.height / 2, o); };
function onde(r, coul) { if (!visible(r)) return; const e = document.createElement('i'); e.className = 'mv-anneau'; e.style.cssText = `left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;${coul ? `border-color:${coul}` : ''}`; couche().appendChild(e); e.animate([{ transform: 'scale(.9)', opacity: .8 }, { transform: 'scale(1.35)', opacity: 0 }], { duration: 650, easing: DOUX, fill: 'both' }).onfinish = () => e.remove(); }
const bond = (cle, get, o = {}) => vif(cle, get, [{ transform: 'scale(1)' }, { transform: `scale(${o.s || 1.25})`, offset: .3 }, { transform: 'scale(.94)', offset: .6 }, { transform: 'scale(1)' }], { duration: o.d || 420, delay: o.delay || 0, easing: 'ease-out' });

/* ---------- Le chariot des courses : il arrive, attrape les articles, repart ---------- */
const CHAR = (() => {
 let el = null, tm = 0, plein = 0;
 const roue = x => `<g class="mv-roue" style="transform-box:fill-box;transform-origin:center"><circle cx="${x}" cy="82" r="8.500" fill="#2B2A26"/><circle cx="${x}" cy="82" r="3.500" fill="#fff"/><path d="M${x} 75v4M${x} 85v4" stroke="#fff" stroke-width="2"/></g>`;
 const SVG = `<svg viewBox="0 0 116 100"><path d="M6 16h13l5 12" fill="none" stroke="#fff" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"/><path d="M20 24h84c4 0 6 3 5 7l-8 33c-1 4-4 6-8 6H39c-4 0-7-2-8-6Z" fill="#fff" stroke="#fff" stroke-width="8" stroke-linejoin="round"/><path d="M6 16h13l5 12" fill="none" stroke="#2B2A26" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><path d="M22 27h81c3 0 4 2 4 4l-8 31c-1 3-3 5-6 5H40c-3 0-5-2-6-5Z" fill="#2FA36B"/><path d="M27 41h77M31 54h69M48 28l5 38M67 28v38M86 28l-4 38" stroke="#fff" stroke-width="3" opacity=".55"/><path d="M22 27h83" stroke="#14804A" stroke-width="6" stroke-linecap="round"/>${roue(44)}${roue(88)}</svg>`;
 const pos = () => { const n = boite($('nav')), y = (n?.top || innerHeight - 90) - 118; return { x: innerWidth / 2 - 58, y }; };
 const rouler = (t, d = 1) => el?.querySelectorAll('.mv-roue').forEach(r => r.animate([{ transform: 'none' }, { transform: `rotate(${d * 540}deg)` }], { duration: t, easing: DOUX }));
 function venir() {
  clearTimeout(tm); if (el?.isConnected) return; const p = pos(); el = document.createElement('div'); el.className = 'mv-chariot'; el.style.zIndex = 3; el.innerHTML = SVG + '<span class="mv-nb"></span>'; couche().appendChild(el);
  el.animate([{ transform: `translate(${-150}px,${p.y}px) rotate(-6deg)` }, { transform: `translate(${p.x + 12}px,${p.y}px) rotate(3deg)`, offset: .72 }, { transform: `translate(${p.x}px,${p.y}px)` }], { duration: 480, easing: DOUX, fill: 'both' }); rouler(480);
 }
 function partir(fini) {
  clearTimeout(tm); tm = setTimeout(() => { const e = el; if (!e) return; el = null; const p = pos();
   e.animate([{ transform: `translate(${p.x}px,${p.y}px)` }, { transform: `translate(${p.x - 16}px,${p.y}px) rotate(-5deg)`, offset: .25 }, { transform: `translate(${innerWidth + 40}px,${p.y}px) rotate(3deg)` }], { duration: fini ? 900 : 620, easing: 'cubic-bezier(.5,0,.8,.6)', fill: 'both' }).onfinish = () => e.remove(); e.querySelectorAll('.mv-roue').forEach(r => r.animate([{ transform: 'none' }, { transform: 'rotate(900deg)' }], { duration: 700, easing: 'ease-in' })); }, fini ? 780 : 1500);
 }
 return { cible: () => { const p = pos(); return { left: p.x + 46, top: p.y + 26, width: 26, height: 26 }; },
  prendre(obj, de, txt, fini) {
   venir(); const nb = el.querySelector('.mv-nb'), moi = el; nb.textContent = nb.textContent || txt;
   vol(obj, de, this.cible(), { duree: 640, echelle: .55, delai: 90, z: 2 }).then(() => { plein++; if (!moi.isConnected) return; nb.textContent = txt;
    const m = obj.cloneNode(true), k = moi.querySelectorAll('.mv-dans').length; m.className = 'mv-dans'; m.style.cssText = `left:${[34, 58, 46, 70, 28][k % 5]}px;transform:rotate(${[-14, 12, 4, 20, -22][k % 5]}deg)`; if (k < 5) { moi.prepend(m); m.animate([{ translate: '0 -14px' }, { translate: '0 5px' }, { translate: '0 0' }], { duration: 300, easing: 'ease-out' }); }
    moi.querySelector('svg').animate([{ transform: 'none' }, { transform: 'translateY(5px) scale(1.07,.9)' }, { transform: 'translateY(-4px) scale(.97,1.04)' }, { transform: 'none' }], { duration: 340, easing: 'ease-out' }); nb.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.3)' }, { transform: 'scale(1)' }], { duration: 320 });
    if (fini) { const r = boite(moi); eclats(r.left + 58, r.top + 20, { n: 20, r: 90 }); } });
   partir(fini);
  } };
})();

/* ---------- Avant / après chaque dessin de la page ---------- */
let P = null, source = null, tabT = 0, tabV = '', pousse = null, dernier = 0;
const BARRES = '#app .tf-prog>i,#app .tf-nvb>i';
const cleBarre = (b, i) => (b.parentElement.className || '') + i;
function photo() {
 const s = { bar: new Map(), chk: new Map(), slot: new Map(), seg: new Map(), eau: $$('#app .mx-cup.on').length, eauN: $$('#app .mx-cup').length, jour: $('#app .mx-hero')?.dataset.day, cart: $('#app .tf-cart i, nav .tf-nb')?.textContent, courbes: new Set($$('#app path.wl,#app polyline').map(e => e.getAttribute('d') || e.getAttribute('points'))) };
 $$(BARRES).forEach((b, i) => s.bar.set(cleBarre(b, i), b.style.width));
 $$('#app [data-rp=chk]').forEach(c => { const li = c.closest('li'); s.chk.set(c.dataset.k, { ok: c.defaultChecked, r: boite(li), art: li.querySelector('.tf-ia svg'), ar: boite(li.querySelector('.tf-ia')) }); });
 $$('#app .tf-gsl[data-k]').forEach(b => s.slot.set(b.dataset.k, { n: b.querySelector('b')?.textContent || '', r: boite(b.querySelector('.tf-gpic')), art: b.querySelector('.tf-gpic svg') }));
 $$('#app .seg').forEach((g, i) => { const on = g.querySelector(':scope>button.on'); if (on) s.seg.set((g.getAttribute('aria-label') || '') + i, { x: on.offsetLeft, w: on.offsetWidth, v: on.dataset.v }); });
 const j = $('#app .tf-cald button.on'); s.cal = j ? { x: j.offsetLeft, d: j.dataset.d } : null; return s;
}
function avant() { if (calme()) { P = null; return; } if (!(P?.garde && $(PEND))) P = { ...photo(), tab: tabV }; }
/* tabs : ordre des onglets, pour savoir de quel côté arrive la page */
function apres(tab, tabs = []) {
 const p = P, app = $('#app'); if (!app) return; const t = performance.now();
 const change = tabV && tabV !== tab, i0 = tabs.indexOf(tabV), i1 = tabs.indexOf(tab);
 if (change || !tabV) { tabT = t; const d = document.documentElement; app.style.setProperty('--mx', !tabV ? '0px' : i1 < 0 ? '46px' : i0 < 0 ? '-46px' : i1 > i0 ? '46px' : '-46px'); if (change && !calme()) { d.classList.add('mv-tab'); clearTimeout(apres.t); apres.t = setTimeout(() => d.classList.remove('mv-tab'), 1100); } }
 app.style.setProperty('--ec', `${-Math.round(t - tabT)}ms`); tabV = tab;
 if (calme() || !p) return;
 reprendre(); revele(t - tabT < 1500);
 if ($(PEND) && !$('#uxk.on')) { p.garde = true; } // caché derrière une fenêtre : on racontera à la fermeture
 dessinerCourbes(p);
 if (change) return;
 if (pousse && t - pousse.t < 700) { glissePage(pousse.d); pousse = null; return; }
 if (p.garde) return;
 raconte(p);
}
/* Une fenêtre vient de se fermer sans que la page soit redessinée */
function rattrape() { if (P?.garde && !$(PEND) && !calme()) { const p = P; P = null; raconte(p); } }
function raconte(p) {
 $$(BARRES).forEach((b, i) => { const k = cleBarre(b, i), w = p.bar.get(k); if (w != null && w !== b.style.width && !enCours('bar' + k)) vif('bar' + k, () => $$(BARRES)[i], [{ width: w }, { width: b.style.width }], { duration: 800, easing: DOUX }); });
 pastilles(p); jour(p); eau(p); courses(p); semaine(p);
 const c = $('#app .tf-cart i, nav .tf-nb'), n = parseInt(c?.textContent), a = parseInt(p.cart); if (c && n !== a && !isNaN(n)) { bond('cart', () => $('#app .tf-cart i, nav .tf-nb'), { s: 1.5, d: 520, delay: 250 }); vif('cart2', () => $('#app .tf-cart svg, nav [data-t=courses] svg'), [{ transform: 'none' }, { transform: 'rotate(-15deg)' }, { transform: 'rotate(11deg)' }, { transform: 'none' }], { duration: 520, delay: 250, easing: 'ease-in-out' }); }
}
/* Sélecteurs : la pastille claire glisse d'un choix à l'autre */
function pastilles(p) {
 $$('#app .seg').forEach((g, i) => { const k = (g.getAttribute('aria-label') || '') + i, a = p.seg.get(k), on = g.querySelector(':scope>button.on'); if (a && on && a.v !== on.dataset.v) glissePil(k, i); });
 const j = $('#app .tf-cald button.on'); if (p.cal && j && p.cal.d !== j.dataset.d && Math.abs(p.cal.x - j.offsetLeft) > 2) { const dx = p.cal.x - j.offsetLeft; vif('cal', () => $('#app .tf-cald button.on'), [{ transform: `translateX(${dx * .55}px) scale(.8)`, opacity: .3 }, { transform: 'none', opacity: 1 }], { duration: 420, easing: RESSORT }); }
}
function glissePil(k, i, de = P?.seg.get(k)) {
 const g = $$('#app .seg')[i], on = g?.querySelector(':scope>button.on'); if (!on || !de || Math.abs(de.x - on.offsetLeft) < 2) return; if (g.querySelector('.mv-pil')) return;
 const pil = document.createElement('i'); pil.className = 'mv-pil'; pil.setAttribute('aria-hidden', 'true'); pil.style.cssText = `left:${on.offsetLeft}px;top:${on.offsetTop}px;width:${on.offsetWidth}px;height:${on.offsetHeight}px`; g.classList.add('mv-g'); g.prepend(pil);
 pil.animate([{ transform: `translateX(${de.x - on.offsetLeft}px)` }, { transform: 'none' }], { duration: 430, easing: RESSORT }).onfinish = () => { pil.remove(); g.classList.remove('mv-g'); };
}
/* Aujourd'hui : on change de jour, la journée glisse du bon côté */
function jour(p) {
 const h = $('#app .mx-hero'); if (!h || !p.jour || p.jour === h.dataset.day) return; const d = h.dataset.day > p.jour ? 1 : -1;
 ['.mx-hero', '.mx-jn', '.tf-plat'].forEach((s, i) => vif('jour' + i, () => $('#app ' + s), [{ transform: `translateX(${d * 60}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 420, delay: i * 50, easing: DOUX, fill: 'backwards' }));
}
function eau(p) {
 const L = $$('#app .mx-cup.on'); if (!L.length || !p.eauN || L.length <= p.eau) return; const c = L[L.length - 1]; if (L.length - p.eau > 2) return; c.classList.add('mv-plein'); const r = boite(c); if (visible(r)) setTimeout(() => eclats(r.left + r.width / 2, r.top + 4, { n: 7, r: 26, col: ['#5AC8FA', '#3A8DB5', '#BFE6F2'] }), 260);
}
/* ---------- Courses ---------- */
const liDe = k => $(`#app [data-rp=chk][data-k="${CSS.escape(k)}"]`)?.closest('li');
function courses(p) {
 const C = $$('#app [data-rp=chk]'); if (!C.length || !p.chk.size) return;
 const now = new Map(C.map(c => [c.dataset.k, c])), plus = [...now.keys()].filter(k => !p.chk.has(k)), moins = [...p.chk.keys()].filter(k => !now.has(k));
 const coches = [...now].filter(([k, c]) => c.defaultChecked && p.chk.get(k) && !p.chk.get(k).ok).map(x => x[0]), dec = [...now].filter(([k, c]) => !c.defaultChecked && p.chk.get(k)?.ok).map(x => x[0]);
 if (!plus.length && !moins.length && !coches.length && !dec.length) return; if (plus.length + moins.length > 12) return; // autre semaine : la cascade suffit
 const txt = ($('#app .tf-cprog span')?.textContent.match(/(\d+) sur (\d+)/) || []), fini = txt[1] && txt[1] === txt[2];
 coches.slice(0, 6).forEach(k => { const a = p.chk.get(k); if (a.art && visible(a.ar)) CHAR.prendre(copie(a.art), a.ar, `${txt[1] || ''}/${txt[2] || ''}`, fini); });
 moins.slice(0, 4).forEach(k => { const a = p.chk.get(k); if (visible(a.r)) pouf(a.art, a.ar || a.r); });
 [...plus, ...dec].slice(0, 12).forEach((k, i) => { vif('ne' + k, () => liDe(k), [{ transform: 'translateY(-34px) scale(.3) rotate(-14deg)', opacity: 0 }, { opacity: 1, offset: .3 }, { transform: 'none', opacity: 1 }], { duration: 620, delay: i * 60, easing: RESSORT, fill: 'backwards' }); });
 /* les autres tuiles glissent vers leur nouvelle place */
 let n = 0; now.forEach((c, k) => { const a = p.chk.get(k); if (!a || coches.includes(k) || dec.includes(k) || enCours('fl' + k) || c.defaultChecked) return; const r = boite(c.closest('li')); if (!visible(r) && !visible(a.r)) return; const dx = a.r.left - r.left, dy = a.r.top - r.top;
  if ((Math.abs(dx) > 1 || Math.abs(dy) > 1) && Math.abs(dy) < 500 && n++ < 40) vif('fl' + k, () => liDe(k), [{ transform: `translate(${dx}px,${dy}px)` }, { transform: 'none' }], { duration: 520, easing: DOUX }); });
}
function pouf(art, r) { const o = copie(art); if (!o || !visible(r)) return; o.style.cssText += `;width:${r.width}px;height:${r.height}px`; couche().appendChild(o); o.animate([{ transform: `translate(${r.left}px,${r.top}px)`, opacity: 1 }, { transform: `translate(${r.left}px,${r.top - 14}px) scale(1.15) rotate(8deg)`, opacity: 1, offset: .35 }, { transform: `translate(${r.left}px,${r.top + 20}px) scale(0) rotate(-40deg)`, opacity: 0 }], { duration: 420, easing: 'ease-in', fill: 'both' }).onfinish = () => { o.remove(); eclats(r.left + r.width / 2, r.top + r.height / 2, { n: 6, r: 24, col: ['#C9CFCC', '#E8E1D3', '#AEB8B4'] }); }; }
/* ---------- Repas : la semaine ---------- */
const picDe = k => $(`#app .tf-gsl[data-k="${CSS.escape(k)}"] .tf-gpic`);
function semaine(p) {
 const B = $$('#app .tf-gsl[data-k]'); if (!B.length || !p.slot.size) return;
 const neufs = [], vides = []; B.forEach(b => { const a = p.slot.get(b.dataset.k), n = b.querySelector('b')?.textContent || ''; if (!a || a.n === n) return; (n ? neufs : vides).push(b.dataset.k); });
 vides.slice(0, 14).forEach((k, i) => { const a = p.slot.get(k); if (a.art) setTimeout(() => pouf(a.art, a.r), i * 45); });
 if (!neufs.length) return;
 const src = source && performance.now() - source.t < 2500 ? source : null; source = null;
 if (neufs.length > 2) { // « Compléter au hasard » : les plats défilent comme une machine à sous
  const pool = B.map(b => b.querySelector('.tf-gpic svg.tf-da')).filter(Boolean);
  neufs.forEach((k, i) => { const T = 900 + i * 110, N = 7;
   const monte = pic => { const h = pic.clientHeight, vrai = pic.querySelector('svg.tf-da,img'); if (!vrai) return; const r = document.createElement('i'); r.className = 'mv-reel'; for (let j = 0; j <= N; j++) { const s = (j === N ? vrai : pool[(i * 3 + j) % pool.length] || vrai).cloneNode(true); s.style.height = h + 'px'; r.appendChild(s); } vrai.style.visibility = 'hidden'; pic.appendChild(r); setTimeout(() => { r.remove(); vrai.style.visibility = ''; }, Math.max(0, T - (performance.now() - e.t0))); return r; };
   const pic = picDe(k); if (!pic) return; const e = { cle: 'reel' + k, get: () => picDe(k), cible: el => el.querySelector('.mv-reel') || el, monte, kf: [{ transform: 'none' }, { transform: `translateY(-${N * pic.clientHeight}px)` }], o: { duration: T, easing: 'cubic-bezier(.15,.7,.25,1.04)', fill: 'forwards' }, t0: performance.now(), el: pic, fin: T };
   const r = monte(pic); if (r) { r.animate(e.kf, e.o); VIF.push(e); bond('pose' + k, () => picDe(k), { delay: T - 60, s: 1.18 }); } });
  return;
 }
 neufs.forEach((k, i) => { const pic = picDe(k), r = boite(pic); if (!pic) return;
  const pose = () => { bond('pose' + k, () => picDe(k), { s: 1.35, d: 520 }); const q = boite(picDe(k)); if (visible(q)) { onde(q); eclats(q.left + q.width / 2, q.top + q.height / 2, { n: 9, r: 34 }); } };
  if (src?.art && visible(r)) { vif('cache' + k, () => picDe(k), [{ opacity: 0 }, { opacity: 0 }], { duration: 560 + i * 90 }); vol(copie(src.art), src.r, r, { duree: 580, delai: i * 90 }).then(pose); }
  else if (visible(r)) pose(); });
}
/* ---------- Pages qu'on pousse (sous-pages, Planning / Recettes) ---------- */
const enfants = () => [...($('#app')?.children || [])].filter(e => !e.matches('header'));
function glissePage(d) {
 enfants().slice(0, 9).forEach((e, i) => vif('pg' + i, () => enfants()[i], [{ transform: `translate3d(${d * 44}px,0,0)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 440, delay: i * 26, easing: DOUX, fill: 'backwards' }));
 $('#app').style.overflowX = 'clip'; clearTimeout(glissePage.t); glissePage.t = setTimeout(() => { const a = $('#app'); if (a) a.style.overflowX = ''; }, 800);
}
/* En descendant, les cartes se posent (seulement juste après l'arrivée sur la page) */
let vue = null;
function revele(frais) {
 if (!frais || !window.IntersectionObserver) return; vue?.disconnect(); const H = innerHeight;
 vue = new IntersectionObserver((L, o) => { let i = 0; L.forEach(x => { if (!x.isIntersecting) return; o.unobserve(x.target); x.target.animate?.([{ transform: 'translateY(34px) scale(.965)', opacity: .2 }, { transform: 'none', opacity: 1 }], { duration: 520, delay: i++ * 45, easing: DOUX, fill: 'backwards' }); }); }, { rootMargin: '0px 0px -10px' });
 $$('#app>*:not(header),#app .tf-gday,#app .tf-gc,#app .tf-rayon').forEach(e => { if (boite(e).top > H) vue.observe(e); });
}
/* Courbes : elles se tracent quand elles apparaissent */
function dessinerCourbes(p) {
 $$('#app path.wl,#app polyline').forEach((e, i) => { const d = e.getAttribute('d') || e.getAttribute('points'); if (p.courbes.has(d) || !e.getTotalLength) return; let L = 0; try { L = e.getTotalLength(); } catch (x) {} if (!L) return;
  vif('co' + d.slice(0, 60), () => $$('#app path.wl,#app polyline')[i], [{ strokeDasharray: `${L} ${L}`, strokeDashoffset: L }, { strokeDasharray: `${L} ${L}`, strokeDashoffset: 0 }], { duration: 1200, delay: 180, easing: DOUX, fill: 'backwards' });
  [...(e.parentElement?.querySelectorAll('circle') || [])].forEach((c, j, A) => { c.style.transformBox = 'fill-box'; c.style.transformOrigin = 'center'; c.animate([{ transform: 'scale(0)' }, { transform: 'scale(1)' }], { duration: 420, delay: 250 + j / A.length * 1000, easing: RESSORT, fill: 'backwards' }); }); });
}
/* ---------- Calories : la pastille « +650 kcal » saute dans l'anneau, une étincelle suit le trait ---------- */
function jauge(de, a) {
 if (calme() || de === a) return; const R = boite($('#app .mx-hero .mx-ring')); if (!visible(R)) return; const x = R.left + R.width / 2, y = R.top + R.height / 2, d = a - de, e = document.createElement('div');
 e.className = 'mv-kcal' + (d < 0 ? ' moins' : ''); e.textContent = `${d > 0 ? '+' : '−'}${Math.abs(Math.round(d)).toLocaleString('fr-FR')} kcal`; couche().appendChild(e); const w = e.offsetWidth, h = e.offsetHeight, X = x - w / 2, Y = y - h / 2;
 e.animate(d > 0 ? [{ transform: `translate(${X}px,${Y + 150}px) scale(.5)`, opacity: 0 }, { transform: `translate(${X}px,${Y + 104}px) scale(1.08)`, opacity: 1, offset: .28 }, { transform: `translate(${X}px,${Y + 108}px)`, opacity: 1, offset: .55, easing: 'cubic-bezier(.5,0,.9,.5)' }, { transform: `translate(${X}px,${Y}px) scale(.2)`, opacity: 0 }] : [{ transform: `translate(${X}px,${Y}px) scale(.4)`, opacity: 0 }, { transform: `translate(${X}px,${Y + 100}px)`, opacity: 1, offset: .4 }, { transform: `translate(${X}px,${Y + 170}px)`, opacity: 0 }], { duration: 1000, delay: $('#mxm.on,.mv-out') ? 220 : 0, easing: DOUX, fill: 'both' }).onfinish = () => { e.remove(); if (d > 0) { bond('ring', () => $('#app .mx-hero .mx-ring'), { s: 1.07, d: 460 }); onde(R); } };
}

/* ---------- Fenêtres : elles repartent par où elles sont venues ---------- */
const FEN = { mxm: 1, uxm: 1, mum: 1, drm: 1, mug: 2, uxk: 2 };
const disp = {};
function fermeture(el, id) {
 const f = el.firstElementChild; el.classList.add('mv-out'); el.style.display = disp[id] || 'flex'; el.style.pointerEvents = 'none'; el.style.animation = 'none'; if (f) f.style.animation = 'none';
 const fin = () => { el.style.animation = ''; if (f) f.style.animation = ''; el.classList.remove('mv-out'); el.style.display = ''; el.style.pointerEvents = ''; }; el._mvfin = fin;
 const o = { duration: 240, easing: 'cubic-bezier(.4,0,.9,.5)', fill: 'forwards' }, L = [];
 if (FEN[id] === 1) { if (!f) return fin(); L.push(f.animate([{ transform: 'none' }, { transform: 'translateY(105%)' }], o), el.animate([{}, { backgroundColor: 'rgba(23,33,28,0)' }], o)); }
 else L.push(el.animate([{ transform: 'none', opacity: 1, borderRadius: '0' }, { transform: 'translateY(9%) scale(.9)', opacity: 0, borderRadius: '40px' }], o));
 el._mva = L; L[0].onfinish = () => { L.forEach(a => a.cancel()); el._mva = null; if (el._mvfin === fin && !el.classList.contains('on')) fin(); };
}
/* #rpm, #tkm… sont retirés de la page : une copie inerte termine le mouvement */
function fantome(el) {
 if (el.classList.contains('tf-pg') || el.dataset.mvfin || !el.querySelector('.sheet')) return; if ($('#rpm,#tkm,#ptm')) return;
 const s = el.querySelector('.sheet'), y = el._mvy || 0; el.querySelectorAll('[id]').forEach(e => e.removeAttribute('id')); el.id = 'mvf'; el.setAttribute('aria-hidden', 'true'); el.inert = true; el.removeAttribute('role');
 [el, ...el.querySelectorAll('*')].forEach(e => { for (const k of Object.keys(e.dataset)) if (k !== 'viz') delete e.dataset[k]; if (e.hasAttribute('role')) e.removeAttribute('role'); });
 el.style.pointerEvents = 'none'; el.style.animation = 'none'; s.style.animation = 'none'; if (getComputedStyle(el).position !== 'fixed') el.style.cssText += ';position:fixed;inset:0;z-index:30;display:flex;align-items:flex-end;justify-content:center'; document.body.appendChild(el); s.scrollTop = y;
 const o = { duration: 240, easing: 'cubic-bezier(.4,0,.9,.5)', fill: 'forwards' }; el.animate([{}, { backgroundColor: 'rgba(23,33,28,0)' }], o); s.animate([{ transform: 'none' }, { transform: 'translateY(105%)' }], o).onfinish = () => el.remove(); setTimeout(() => el.remove(), 400);
}
document.addEventListener('scroll', e => { const s = e.target; if (s.classList?.contains('sheet') && s.parentElement) { s.parentElement._mvy = s.scrollTop; const h = s.querySelector('.mv-assiette'); if (h && !calme()) h.style.transform = `translateY(${Math.min(60, s.scrollTop * .35)}px) rotate(${s.scrollTop * .12}deg)`; } }, { capture: true, passive: true });
const obs = new MutationObserver(ms => {
 if (calme()) return; let guide = false;
 ms.forEach(m => {
  if (m.type === 'attributes') { const el = m.target, id = el.id; if (!FEN[id]) return; const on = el.classList.contains('on'), av = /(^| )on( |$)/.test(m.oldValue || '');
   if (on && !av) { if (el._mvfin) { el._mva?.forEach(a => a.cancel()); el._mvfin(); el._mvfin = null; } disp[id] = getComputedStyle(el).display; }
   if (!on && av) { if (id === 'uxm') document.body.classList.remove('mv-plus'); fermeture(el, id); rattrape(); } return; }
  m.removedNodes.forEach(n => { if (n.nodeType === 1 && /^(rpm|tkm|ptm|rpdet)$/.test(n.id)) { fantome(n); rattrape(); } });
  m.addedNodes.forEach(n => { if (n.nodeType === 1 && n.id === 'mug') guetGuide(n); });
 });
});

/* ---------- Muscu : séance guidée ---------- */
let G = {};
function guetGuide(n) { if (!n || n._mv) return; n._mv = 1; new MutationObserver(() => guide(n)).observe(n, { childList: true }); }
function guide(n) {
 if (calme()) return; const fin = n.querySelector('.mug-end');
 if (fin) { if (!G.fin) { const c = fin.querySelector('.mug-c'); setTimeout(() => { const r = boite(fin.querySelector('.tf-ring')); if (r && G.fin) { eclats(r.left + r.width / 2, r.top + r.height / 2, { n: 26, r: 130 }); onde(r, '#8AA6FF'); } }, 1250); if (c) c._mv = 1; } G = { fin: 1 };
  if (window.MASC && !fin.querySelector('.mv-finrec')) fin.querySelector('h2')?.insertAdjacentHTML('beforebegin', `<div class="mv-finrec tf-danse" aria-hidden="true">${MASC.vif('victoire', 132, 'rire')}</div>`); return; }
 const h = n.querySelector('.mug-c h2')?.textContent, bar = n.querySelector('.mug-bar i'), w = bar?.style.width, ok = n.querySelectorAll('.mug-dots i.ok').length;
 if (!h) return; const neuf = G.h !== h; n.classList.toggle('mv-neuf', neuf);
 if (G.w && G.w !== w) bar.animate([{ width: G.w }, { width: w }], { duration: 700, easing: DOUX });
 if (!neuf && ok > G.ok) { const d = n.querySelectorAll('.mug-dots i.ok'); d[ok - 1]?.classList.add('mv-ok'); }
 G = { h, w, ok };
}
/* + et − : le nombre roule dans le sens du changement */
function roule(id, d) { const e = document.getElementById(id); e?.animate([{ transform: `translateY(${d > 0 ? 16 : -16}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 220, easing: RESSORT }); }
/* Repos plein écran : un liquide monte pendant toute la pause ; fin = plein */
function repos(el, s, fin) {
 if (calme() || !el?.classList.contains('full')) return; const reste = Math.max(200, fin - Date.now()); let l = el.querySelector('.mv-liq');
 const vague = 'M0 16C60 0 120 0 180 16S300 32 360 16 480 0 540 16 660 32 720 16V33H0Z';
 if (!l) { l = document.createElement('div'); l.className = 'mv-liq'; l.setAttribute('aria-hidden', 'true'); l.innerHTML = `<i><svg viewBox="0 0 720 32" preserveAspectRatio="none"><path d="${vague}" fill="currentColor"/></svg><u></u></i>`.repeat(2); el.prepend(l);
  const o = repos.o || { x: innerWidth / 2, y: innerHeight * .85 }; el.animate([{ clipPath: `circle(0px at ${o.x}px ${o.y}px)` }, { clipPath: `circle(${Math.hypot(innerWidth, innerHeight)}px at ${o.x}px ${o.y}px)` }], { duration: 520, easing: 'cubic-bezier(.3,.6,.3,1)' }); coche(o); }
 const p = Math.min(1, Math.max(0, 1 - reste / (s * 1000)));
 [...l.children].forEach((i, k) => { i.getAnimations().forEach(a => a.cancel()); i.animate([{ transform: `translateY(${(1 - p) * 87 + 2}%)` }, { transform: `translateY(${k ? 5 : 2}%)` }], { duration: reste, easing: 'linear', fill: 'both' }); });
}
/* La série faite : la coche jaillit du bouton */
function coche(o) {
 const e = document.createElement('div'); e.className = 'mv-coche'; e.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.200" stroke-linecap="round" stroke-linejoin="round"><path pathLength="1" stroke-dasharray="1" d="M5 12.500l4.500 4.500L19 7.500"/></svg>'; couche().appendChild(e);
 const X = innerWidth / 2 - 56, Y = innerHeight * .4 - 56;
 e.animate([{ transform: `translate(${o.x - 56}px,${o.y - 56}px) scale(.2)` }, { transform: `translate(${X}px,${Y}px) scale(1.12)`, offset: .3, easing: 'ease-out' }, { transform: `translate(${X}px,${Y}px) scale(1)`, offset: .42 }, { transform: `translate(${X}px,${Y}px) scale(1)`, opacity: 1, offset: .78, easing: 'ease-in' }, { transform: `translate(${X}px,${Y - 50}px) scale(.5)`, opacity: 0 }], { duration: 950, easing: DOUX, fill: 'both' }).onfinish = () => e.remove();
 e.querySelector('path').animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: 240, delay: 150, fill: 'both', easing: 'ease-out' }); setTimeout(() => eclats(X + 56, Y + 56, { n: 14, r: 96, col: ['#5FD39B', '#FFC93C', '#fff'] }), 300);
}
/* Record battu : une médaille se balance */
function medaille() {
 if (calme() || $('.mv-medaille')) return; const e = document.createElement('div'); e.className = 'mv-medaille';
 e.innerHTML = '<svg viewBox="0 0 150 170"><path d="M44 0h26l14 62H66Z" fill="#E5543B"/><path d="M106 0H80L66 62h18Z" fill="#C8402A"/><circle cx="75" cy="108" r="50" fill="#D99A1B"/><circle cx="75" cy="105" r="50" fill="#FFC93C"/><circle cx="75" cy="105" r="38" fill="none" stroke="#E9A91F" stroke-width="5"/><path d="M75 78l8.500 17 19 2.800-13.700 13.400 3.200 18.800L75 121l-17 9 3.200-18.800L47.500 97.800l19-2.800Z" fill="#fff"/><path d="M40 84c6-10 14-16 24-18" stroke="#fff" stroke-width="6" stroke-linecap="round" fill="none" opacity=".7"/></svg><b>Nouveau record</b>'; couche().appendChild(e);
 e.animate([{ transform: 'translateY(-110vh)', easing: 'cubic-bezier(.3,.6,.5,1)' }, { transform: 'translateY(24px)', offset: .22 }, { transform: 'none', offset: .3 }, { transform: 'none', offset: .84, opacity: 1 }, { transform: 'translateY(-30px) scale(.8)', opacity: 0 }], { duration: 2600, fill: 'both' }).onfinish = () => e.remove();
 e.firstChild.animate([0, 16, -12, 8, -5, 3, 0].map(d => ({ transform: `rotate(${d}deg)`, transformOrigin: '50% 0' })), { duration: 1700, delay: 420, easing: 'ease-in-out' }); setTimeout(() => { const r = boite(e.firstChild); eclats(r.left + 75, r.top + 105, { n: 22, r: 120 }); }, 640);
}
/* Fin de cuisine : la cloche se lève sur le plat */
function prete(id, txt) {
 if (calme() || !window.SCENE) return; const e = document.createElement('div'); e.className = 'mv-prete'; e.innerHTML = SCENE.html('', id, 'servir') + `<b>${txt || 'C’est prêt !'}</b>`; couche().appendChild(e);
 e.animate([{ opacity: 0 }, { opacity: 1, offset: .1 }, { opacity: 1, offset: .86 }, { opacity: 0 }], { duration: 2400, fill: 'both' }).onfinish = () => e.remove(); e.querySelector('b').animate([{ transform: 'scale(.4)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 600, delay: 700, easing: RESSORT, fill: 'backwards' });
 setTimeout(() => { const r = boite(e.firstChild); if (r.width) eclats(r.left + r.width / 2, r.top + r.height * .55, { n: 22, r: 150 }); }, 850); document.addEventListener('pointerdown', () => e.remove(), { once: true, capture: true });
}
/* ---------- Fiche recette ---------- */
const FROID = /salade|dessert/;
function hero(d, art) { const chaud = !FROID.test(window.DA?.kind?.(d) || 'bol'); return `<div class="mv-hero tf-viz${$('.sheet .mv-hero') ? ' vu' : ''}" data-viz="${art.viz}" aria-hidden="true"><span class="mv-assiette">${art.html}</span>${chaud && !art.photo ? `<svg class="mv-fum" viewBox="0 0 120 96" focusable="false">${[0, 1, 2].map(i => `<path style="animation-delay:-${i * .85}s" d="M${34 + i * 26} 78c-9-11 9-18 0-29s9-18 0-29" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round"/>`).join('')}</svg>` : ''}</div>`; }
/* La vignette touchée grandit jusqu'à devenir la grande image de la fiche */
function ouvreFiche(src, sheet) {
 const h = sheet?.querySelector('.mv-hero'), a = src?.querySelector?.('.tf-gv,.tf-gpic,.tf-plv,.tf-th,.tf-viz') || null; if (calme() || !h || !a) return false; const de = boite(a); if (!visible(de)) return false;
 sheet.style.animation = 'none'; const vers = boite(h), art = h.querySelector('.tf-da,img'); if (art) art.style.animation = 'none';
 sheet.animate([{ transform: 'translateY(100%)' }, { transform: 'none' }], { duration: 460, easing: DOUX }); sheet.parentElement.style.animation = 'none'; sheet.parentElement.animate([{ backgroundColor: 'rgba(23,33,28,0)' }, {}], { duration: 380 });
 const o = copie(a); if (!o) return true; o.style.cssText += `;width:${vers.width}px;height:${vers.height}px;border-radius:26px;transform-origin:0 0`; couche().appendChild(o); h.style.visibility = 'hidden';
 const s = Math.max(de.width / vers.width, .1), sy = de.height / vers.height; const fin = () => { o.remove(); h.style.visibility = ''; };
 o.animate([{ transform: `translate(${de.left}px,${de.top}px) scale(${s},${sy})` }, { transform: `translate(${vers.left}px,${vers.top}px) scale(1)` }], { duration: 480, easing: DOUX, fill: 'both' }).onfinish = fin; setTimeout(fin, 700); return true;
}
/* Ingrédients : ils se posent quand on arrive dessus */
let ing = null;
const guetIng = () => { if (calme() || !window.IntersectionObserver) return; const L = $$('.sheet .tf-ing li:not(.mv-vu)'); if (!L.length) return; ing ||= new IntersectionObserver(E => { let i = 0; E.forEach(x => { if (x.isIntersecting) { x.target.style.setProperty('--i', i++); x.target.classList.add('mv-vu'); ing.unobserve(x.target); } }); }); L.forEach(l => ing.observe(l)); };

/* ---------- Écoute des touchers : on note seulement d'où part le mouvement ---------- */
const ordre = b => [...b.parentElement.children].indexOf(b);
document.addEventListener('click', e => {
 if (calme()) return; const b = e.target.closest?.('button,summary,[role=button]'); if (!b) return; const D = b.dataset, now = performance.now(); dernier = now;
 if (b.matches('summary')) { const d = b.parentElement; if (!d.open) { d.classList.add('mv-ouvre'); setTimeout(() => d.classList.remove('mv-ouvre'), 450); } return; }
 if (b.matches('.tf-plus')) document.body.classList.add('mv-plus');
 /* plat choisi : il volera vers sa case */
 if (D.rg === 'mnu' || D.rg === 'set' || D.rg === 'qplan') { let z = b.closest('.tf-gc,li,.sheet') || b, a = b.querySelector('.tf-da,.tf-viz') || z.querySelector('.tf-gv,.mv-hero,.tf-viz'), r = boite(a), dv = window.RP?.byId?.(D.id), tmp = dv && window.DA ? document.createElement('span') : null; if (tmp) { tmp.innerHTML = DA.svg(dv); if (r?.width < 60) { r = { left: r.left - 14, top: r.top - 10, width: 72, height: 60 }; } } if (a && r.width) source = { art: tmp || a, r: r.width > 200 ? { left: r.left + r.width / 2 - 70, top: r.top + r.height / 2 - 54, width: 140, height: 108 } : r, t: now }; else if (source) source.t = now; }
 if (D.rg === 'mnd' || D.rg === 'mnm') { if (source) source.t = now; }
 if (D.rg === 'mnok' && source) { const s = source; source.t = now; const r = boite(b); s.r = { left: r.left + r.width / 2 - 45, top: r.top - 70, width: 90, height: 70 }; deux(() => { if ($('#app .tf-gsl')) return; const c = $('#app [data-rg=rtab][data-v=plan]') || $('nav [data-t=repas]'), q = boite(c); if (visible(q)) vol(copie(s.art), s.r, { left: q.left + q.width / 2 - 16, top: q.top + q.height / 2 - 14, width: 32, height: 28 }, { duree: 700 }).then(() => { const c2 = $('#app [data-rg=rtab][data-v=plan]') || c; c2.animate?.([{ transform: 'none' }, { transform: 'scale(1.12)' }, { transform: 'none' }], { duration: 380, easing: 'ease-out' }); eclatsDe(c2, { n: 10, r: 40 }); }); }); }
 /* ingrédients d'un plat : ils filent dans le sac des courses */
 if (D.rg === 'qcrs') { const rb = boite(b), c = $('#app .tf-cart, nav [data-t=courses] b'), q = boite(c); const L = $$('.sheet .tf-ing .tf-ia svg').slice(0, 5).map(s => s.cloneNode(true)); if (visible(q)) deux(() => !/déjà/.test($('#toast')?.textContent || '') && L.forEach((s, i) => { const r = rb; vol(copie(s), { left: r.left + r.width / 2 - 20, top: r.top, width: 40, height: 40 }, q, { duree: 640, delai: i * 85, echelle: .4 }).then(() => c.animate?.([{ transform: 'none' }, { transform: 'scale(1.16)' }, { transform: 'none' }], { duration: 220 })); })); }
 /* cœur : il éclate quand on aime, pas quand on retire */
 if ((D.rg === 'fav' || D.rg === 'nostog' || D.rg === 'livre' || D.rg === 'nr') && b.getAttribute('aria-pressed') !== 'true' && !b.classList.contains('on')) { const r = boite(b), x = r.left + r.width / 2, y = r.top + Math.min(24, r.height / 2); deux(() => { eclats(x, y, { n: 14, r: 46, col: ['#FF5A6E', '#FF8FA0', '#FFC93C'] }); const n = $(`[data-rg="${D.rg}"][data-id="${CSS.escape(D.id || '')}"]`); n?.querySelector('svg')?.animate([{ transform: 'scale(.3)' }, { transform: 'scale(1)' }], { duration: 520, easing: RESSORT }); }); }
 if (D.mu === 'gok') { const r = boite(b); repos.o = { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }
 if (D.mu === 'gkg') setTimeout(() => roule('mugkg', +D.d)); if (D.mu === 'grep') setTimeout(() => roule('mugrp', +D.d));
 if (D.ux === 'knext' || D.ux === 'kprev') $('#uxk')?.style.setProperty('--mx', D.ux === 'knext' ? '34px' : '-34px');
 if (D.ux === 'toqui') { const n = Math.floor(Math.random() * 4); setTimeout(() => { const q = $('.tf-toq.hop'); if (q) { q.dataset.saut = n; if (n === 1) eclatsDe(q.querySelector('.tf-toqm'), { n: 10, r: 60 }); } }); }
 /* sous-pages : on pousse vers la gauche, on revient vers la droite */
 if (b.matches('.mu-back button,.tf-back')) pousse = { d: -1, t: now };
 else if (D.mu === 'mv' || D.mu === 'nael' || D.mu === 'spick') pousse = { d: 1, t: now };
 else if (D.rg === 'rtab' || D.rp === 'cv') { const on = b.parentElement.querySelector('.on'); if (on !== b) { pousse = { d: on && ordre(b) < ordre(on) ? -1 : 1, t: now }; } }
}, true);
/* Sans bouton d'étape : toucher la moitié gauche de l'écran en cuisine recule */
document.addEventListener('click', e => { if (e.target.closest?.('#uxk.on') && !e.target.closest('button')) $('#uxk').style.setProperty('--mx', e.clientX > innerWidth / 2 ? '34px' : '-34px'); }, true);
/* Toqui suit le doigt des yeux */
document.addEventListener('pointerdown', e => { if (calme()) return; const y = $('#app .tf-toq .tq-yeux'); if (!y) return; const r = boite(y); if (!visible(r)) return; const dx = e.clientX - r.left - r.width / 2, dy = e.clientY - r.top - r.height / 2, n = Math.hypot(dx, dy) || 1; y.style.translate = `${dx / n * 5}px ${dy / n * 4}px`; clearTimeout(y._t); y._t = setTimeout(() => { y.style.translate = ''; }, 900); }, { passive: true });

function demarre() {
 obs.observe(document.body, { childList: true }); ['mxm', 'uxm', 'mum', 'drm', 'mug', 'uxk'].forEach(i => { const e = document.getElementById(i); if (e) suivre(e); }); guetGuide($('#mug'));
 new MutationObserver(ms => { ms.forEach(m => m.addedNodes.forEach(n => { if (n.nodeType === 1 && FEN[n.id]) suivre(n); })); guetIng(); }).observe(document.body, { childList: true, subtree: true });
}
const suivre = e => { if (e._mvs) return; e._mvs = 1; obs.observe(e, { attributes: true, attributeFilter: ['class'], attributeOldValue: true }); if (e.classList.contains('on')) disp[e.id] = getComputedStyle(e).display; };
document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', demarre) : demarre();
window.MV = { avant, apres, vif, vol, eclats, jauge, repos, medaille, prete, hero, ouvreFiche, calme, reprendre };
})();
