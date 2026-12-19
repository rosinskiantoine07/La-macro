/* Toque & Forme — « Ta semaine en 30 secondes » : le bilan du dimanche soir (et du lundi).
   4 écrans à faire défiler : la semaine (jours réussis), l'assiette, le sport, le poids et la suite.
   Le bilan du coach (ajustement des calories) passe sur le dernier écran.
   Vu une fois par semaine et par profil : localStorage tf_bilan.<profil> = lundi de la semaine vue. */
(() => {
'use strict';
const MM = () => window.MM, $ = s => document.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = n => Math.round(n).toLocaleString('fr-FR');
const fr = n => String(Math.round(n * 10) / 10).replace('.', ',');
const z = n => String(n).padStart(2, '0');
const ymd = d => `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`;
const add = (s, n) => { const d = new Date(s + 'T12:00'); d.setDate(d.getDate() + n); return ymd(d); };
const today = () => ymd(new Date());
const lundi = s => { const d = new Date(s + 'T12:00'); return add(s, -((d.getDay() + 6) % 7)); };
const me = () => window.MX?.me?.() || '';
const KEY = () => 'tf_bilan.' + me();
const JL = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];
const svg = (d, s = 22) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const X_ = '<path d="M6 6l12 12M18 6 6 18"/>', CAL = '<rect x="4" y="5" width="16" height="15" rx="3"/><path d="M4 10h16M9 3v4M15 3v4"/>';

/* Semaine à montrer : le dimanche dès 17 h, la semaine en cours ; le lundi, celle qui vient de finir */
function semaineDue() {
 const n = new Date(), wd = n.getDay(), td = today();
 if (wd === 0 && n.getHours() >= 17) return lundi(td);
 if (wd === 1) return add(td, -7);
 return null;
}
function data(L) {
 const X = window.MX, days = Array.from({ length: 7 }, (_, i) => add(L, i)).filter(d => d <= today());
 const st = days.map(d => ({ d, s: X.jourStat(d) }));
 const ok = st.filter(x => [x.s.manger, x.s.bouger, x.s.eau].filter(Boolean).length >= 2);
 const noted = st.filter(x => x.s.meals > 0), avgK = noted.length ? noted.reduce((a, x) => a + x.s.t.kcal, 0) / noted.length : 0, avgT = noted.length ? noted.reduce((a, x) => a + x.s.T.kcal, 0) / noted.length : 0;
 const pr = st.filter(x => x.s.protOk).length, mu = window.MU?.semaine?.(L, add(L, 6)) || { n: 0, min: 0, recs: [] };
 const t1 = X.tendance?.(add(L, 6)), t0 = X.tendance?.(add(L, -1));
 const RP = window.RP, pl = RP?.plan?.(L), cuis = pl ? pl.k.length : 0;
 return { L, st, ok: ok.length, noted: noted.length, avgK, avgT, pr, mu, dw: t1 != null && t0 != null ? t1 - t0 : null, t1, cuis, plats: pl ? pl.d.length : 0, goal: X.goal?.() || 'keep' };
}
function pending() {
 if (window.AB && !AB.can()) return null; /* bilan du dimanche = coach complet, Toque & Forme+ */
 const L = semaineDue(); if (!L || !me() || !window.MX?.hasTargets?.() || !window.MX.jourStat) return null;
 try { if (localStorage.getItem(KEY()) === L) return null; } catch (e) {}
 const D = data(L); return D.noted >= 2 || D.mu.n ? L : null;
}
function card() {
 const L = pending(); if (!L) return '';
 const D = data(L);
 return `<div class="card tf-today tf-blc"><span class="oi">${svg(CAL, 24)}</span><div class="grow"><small>Ta semaine en 30 secondes</small><b>${D.ok} jour${D.ok > 1 ? 's' : ''} réussi${D.ok > 1 ? 's' : ''}${D.mu.n ? ` · ${D.mu.n} séance${D.mu.n > 1 ? 's' : ''}` : ''}</b><span>Ton bilan et ce que le coach te propose</span></div><button class="p" data-bl="open" data-w="${L}">Voir</button></div>`;
}

/* ---------- Les 4 écrans ---------- */
let W = null, I = 0;
function screens(D) {
 const tenue = D.ok >= 4, suite = window.MX.semaines?.().suite || 0;
 const dots = Array.from({ length: 7 }, (_, i) => { const x = D.st[i]; const y = x && [x.s.manger, x.s.bouger, x.s.eau].filter(Boolean).length >= 2; return `<span class="${y ? 'y' : ''}">${JL[i]}</span>`; }).join('');
 const s1 = `<small>Ta semaine</small><div class="bl-big">${D.ok} jour${D.ok > 1 ? 's' : ''} réussi${D.ok > 1 ? 's' : ''}</div>
  <p>${tenue ? `Semaine tenue.${suite > 1 ? ` Ça fait ${suite} semaines de suite.` : ' Bravo, c’est comme ça qu’on avance.'}` : D.ok ? `Pas tout à fait tenue cette fois (il en faut 4). Ce n’est pas grave : ce qui compte, c’est de reprendre ${new Date().getDay() === 1 ? 'aujourd’hui' : 'demain'}.` : 'Semaine compliquée : ça arrive à tout le monde. Lundi, on repart avec une seule case par jour.'}</p>
  <div class="tf-jw bl-dots">${dots}</div>`;
 const bars = D.st.map(x => Math.min(1.15, x.s.T.p ? x.s.t.p / x.s.T.p : 0));
 const diff = D.avgK - D.avgT;
 const kTxt = !D.noted ? '' : D.goal === 'cut' || D.goal === 'slow' ? (diff <= 0 ? `En moyenne ${fmt(-diff)} kcal sous ton objectif : c’est exactement ce qu’il faut pour perdre.` : `En moyenne ${fmt(diff)} kcal au-dessus de ton objectif. Un plat de la semaine en portion un peu plus petite suffit à corriger.`)
  : D.goal === 'bulk' || D.goal === 'gain' ? (diff >= -100 ? 'Tu as mangé assez pour prendre : continue comme ça.' : `Il t’a manqué ${fmt(-diff)} kcal par jour en moyenne. Pour prendre, ajoute une collation chaque jour.`)
  : Math.abs(diff) <= D.avgT * 0.1 ? 'Tu es resté proche de ton objectif : parfait pour garder ton poids.' : `En moyenne ${fmt(Math.abs(diff))} kcal ${diff > 0 ? 'au-dessus' : 'en dessous'} de ton objectif.`;
 const s2 = `<small>Ton assiette</small><div class="bl-big">${fmt(D.avgK)} <span>kcal / jour</span></div><p>${D.noted < 7 ? `Sur ${D.noted} jour${D.noted > 1 ? 's' : ''} noté${D.noted > 1 ? 's' : ''}. ` : ''}${kTxt}</p>
  <p><b>Protéines atteintes ${D.pr} jour${D.pr > 1 ? 's' : ''} sur 7.</b></p>
  <div class="bl-bars" aria-hidden="true">${bars.map(v => `<i class="${v >= 0.9 ? 'ok' : ''}" style="height:${Math.max(4, v / 1.15 * 100)}%"></i>`).join('')}</div><div class="bl-bl">${JL.map(j => `<span>${j}</span>`).join('')}</div>`;
 const rec = D.mu.recs.slice(0, 3);
 const s3 = `<small>Ton sport</small><div class="bl-big">${D.mu.n} séance${D.mu.n > 1 ? 's' : ''}${D.mu.min ? ` <span>· ${fmt(D.mu.min)} min</span>` : ''}</div>
  ${D.mu.n ? `<p>${rec.length ? 'Tes records de la semaine :' : 'Pas de nouveau record cette semaine : la régularité prépare les prochains.'}</p>${rec.length ? `<ul class="bl-rec">${rec.map(r => `<li><b>${esc(r.ex)}</b><span>${fr(r.kg)} kg <em>+${fr(r.gain)}</em></span></li>`).join('')}</ul>` : ''}`
   : '<p>Pas de séance notée cette semaine. Même 20 minutes comptent : commence par une séance courte lundi.</p>'}`;
 const coach = window.MX.coachCard?.() || '';
 const s4 = `<small>Et la suite</small>${D.dw != null ? `<div class="bl-big">${D.dw > 0 ? '+' : D.dw < 0 ? '−' : ''}${fr(Math.abs(D.dw))} kg <span>tendance</span></div><p>La tendance gomme l’eau et les repas d’un jour : c’est elle qui compte.</p>` : '<p>Pèse-toi 2 ou 3 matins par semaine : le coach pourra ajuster tes calories à ta vraie dépense.</p>'}
  ${D.plats ? `<p>${D.cuis ? `${D.cuis} plat${D.cuis > 1 ? 's' : ''} cuisiné${D.cuis > 1 ? 's' : ''} sur ${D.plats}.` : `${D.plats} plat${D.plats > 1 ? 's' : ''} prévu${D.plats > 1 ? 's' : ''}.`}</p>` : ''}
  ${coach}
  <button class="p big" data-bl="prep">${new Date().getDay() === 0 ? 'Préparer la semaine prochaine' : 'Préparer ma semaine'}</button>`;
 return [s1, s2, s3, s4];
}
function draw() {
 const el = $('#blk'), D = data(W), S = screens(D);
 el.innerHTML = `<div class="bl-in"><div class="bl-top"><div class="bl-prog">${S.map((_, i) => `<i class="${i <= I ? 'on' : ''}"></i>`).join('')}</div><button class="bl-x" data-bl="close" aria-label="Fermer le bilan">${svg(X_, 22)}</button></div>
 <div class="bl-sc" tabindex="-1">${S.map((h, i) => `<section class="bl-s" aria-label="Écran ${i + 1} sur ${S.length}" ${i === I ? '' : 'aria-hidden="true"'}>${h}</section>`).join('')}</div>
 <div class="bl-nav">${I ? '<button data-bl="prev">Précédent</button>' : '<span></span>'}${I < S.length - 1 ? '<button class="p" data-bl="next">Suivant</button>' : ''}</div></div>`;
 const sc = el.querySelector('.bl-sc'); sc.scrollLeft = sc.clientWidth * I;
 sc.addEventListener('scroll', () => { clearTimeout(sc._t); sc._t = setTimeout(() => { const k = Math.round(sc.scrollLeft / sc.clientWidth); if (k !== I) { I = k; mark(); } }, 90); }, { passive: true });
}
function mark() { const el = $('#blk'); el.querySelectorAll('.bl-prog i').forEach((x, i) => x.classList.toggle('on', i <= I)); el.querySelectorAll('.bl-s').forEach((x, i) => i === I ? x.removeAttribute('aria-hidden') : x.setAttribute('aria-hidden', 'true'));
 const n = el.querySelector('.bl-nav'), N = el.querySelectorAll('.bl-s').length; n.innerHTML = `${I ? '<button data-bl="prev">Précédent</button>' : '<span></span>'}${I < N - 1 ? '<button class="p" data-bl="next">Suivant</button>' : ''}`; }
function go(k) { const sc = $('#blk .bl-sc'), N = $('#blk').querySelectorAll('.bl-s').length; I = Math.max(0, Math.min(N - 1, k)); const smooth = !matchMedia('(prefers-reduced-motion: reduce)').matches; sc.scrollTo({ left: sc.clientWidth * I, behavior: smooth ? 'smooth' : 'auto' }); mark(); }
let back = null;
function open(L) {
 if (window.AB && !AB.gate('coach')) return;
 W = L || semaineDue() || lundi(add(today(), -7)); I = 0; back = document.activeElement;
 try { localStorage.setItem(KEY(), W); } catch (e) {}
 draw(); $('#blk').classList.add('on'); document.documentElement.classList.add('bl-open'); setTimeout(() => $('#blk .bl-sc')?.focus(), 30);
}
function close() { $('#blk').classList.remove('on'); document.documentElement.classList.remove('bl-open'); MM()?.rerender?.(); back?.focus?.(); }

document.body.insertAdjacentHTML('beforeend', '<div id="blk" role="dialog" aria-modal="true" aria-label="Ta semaine en 30 secondes"></div>');
document.addEventListener('click', e => {
 const b = e.target.closest('[data-bl]'); if (!b) return;
 const a = b.dataset.bl;
 if (a === 'open') open(b.dataset.w);
 else if (a === 'close') close();
 else if (a === 'next') go(I + 1);
 else if (a === 'prev') go(I - 1);
 else if (a === 'prep') { const RP = window.RP, nx = new Date().getDay() === 0 ? add(lundi(today()), 7) : lundi(today()); close(); RP?.setWeek?.(nx); MM()?.go?.('repas'); setTimeout(() => $('[data-rp=pick]')?.click(), 120); }
});
/* Après Garder / Appliquer du coach : redessiner le dernier écran */
document.addEventListener('click', e => { if ($('#blk.on') && e.target.closest('[data-mx=ckeep],[data-mx=capply]')) setTimeout(() => { draw(); go(3); }, 60); });
document.addEventListener('keydown', e => { if (!$('#blk.on')) return; if (e.key === 'Escape') close(); else if (e.key === 'ArrowRight') go(I + 1); else if (e.key === 'ArrowLeft') go(I - 1); });

window.BL = { pending, card, open, close };
})();
