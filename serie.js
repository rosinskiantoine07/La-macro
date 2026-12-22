/* Toque & Forme : série de jours et récompenses.
   Un jour réussi = 2 cases sur 3 de « Ta journée » (macros.js). La série compte les jours réussis d'affilée.
   Un joker (gagné tous les 14 jours de série) sauve la série quand on rate un jour.
   Paliers : 3 badge + fête, 7 accessoires dorés, 14 joker, 30 couleur Or, 60 et 100 une semaine de Forme+ offerte, 100 carte à partager. */
(() => {
'use strict';
const PAL = [
 [3, 'Badge « Régulier »', 'Toqui fait la fête avec toi.'],
 [7, 'Accessoires dorés', 'Toque dorée et lunettes dorées pour ta mascotte.'],
 [14, 'Un joker', 'Il sauve ta série le jour où tu rates une journée (un nouveau joker tous les 14 jours).'],
 [30, 'Couleur Or', 'Un fond doré exclusif pour ta mascotte.'],
 [60, '1 semaine de Forme+ offerte', 'Toutes les fonctions Forme+ pendant 7 jours.'],
 [100, 'Carte à partager + 1 semaine de Forme+', 'Une belle carte de ta série pour Instagram, et une semaine de Forme+ de plus.']];
const $ = s => document.querySelector(s), esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const p2 = n => String(n).padStart(2, '0'), ymd = d => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
const addD = (s, n) => { const [a, b, c] = s.split('-').map(Number), d = new Date(a, b - 1, c); d.setDate(d.getDate() + n); return ymd(d); };
const me = () => window.MX?.me?.() || '';
const KEY = () => `tf_serie.${me()}`, GK = () => `tf_gift.${me()}`;
const load = () => { try { return JSON.parse(localStorage.getItem(KEY()) || '{}'); } catch (e) { return {}; } };
const save = o => { try { localStorage.setItem(KEY(), JSON.stringify(o)); } catch (e) {} };
const FL = '<path d="M12 2c1.4 3.6 5.6 5.4 5.6 10.4A5.6 5.6 0 0 1 12 18a5.6 5.6 0 0 1-5.6-5.6c0-2.1 1-3.4 1.9-4.5.3 1.6 1.1 2.4 2 2.4C10.8 7.6 10.2 4.6 12 2Z"/>';
const flame = (s = 28) => `<svg class="tf-fl" width="${s}" height="${s}" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${FL}</svg>`;

/* Calcul à partir du journal : on rejoue les jours un par un (cache 20 s) */
let C = null, CT = 0, CK = '';
function calc() {
 const M = window.MX; if (!M?.ready?.() || !M.hasTargets?.() || !M.reussi) return null;
 const k = me() + M.isToday?.(); if (C && CK === k && Date.now() - CT < 20000) return C;
 const td = ymd(new Date()), days = Object.keys(M.data?.days || {}).filter(d => d <= td && (M.data.days[d]?.entries?.length || 0) > 0).sort();
 let s = 0, j = 0, best = 0, used = 0, todayOk = false;
 if (days.length) for (let d = days[0], i = 0; d <= td && i < 800; d = addD(d, 1), i++) {
  const ok = M.reussi(M.jourStat(d));
  if (d === td) todayOk = ok;
  if (ok) { s++; best = Math.max(best, s); if (s % 14 === 0) j++; }
  else if (d < td) { if (j > 0) { j--; used++; } else s = 0; }
 }
 const st = load(), u = st.u || {}, fresh = [];
 for (const [m] of PAL) if (best >= m && !u[m]) { u[m] = td; fresh.push(m); }
 if (fresh.length) {
  st.u = u; st.pend = [...(st.pend || []), ...fresh]; save(st);
  for (const m of fresh) if (m === 60 || m === 100) giftAdd(7);
 }
 C = { s, j, best, used, todayOk, u, next: PAL.find(([m]) => m > s) || null }; CT = Date.now(); CK = k; return C;
}
function giftAdd(n) { try { const td = ymd(new Date()), cur = localStorage.getItem(GK()) || ''; localStorage.setItem(GK(), addD(cur > td ? cur : td, n)); } catch (e) {} }
const gift = () => { try { return (localStorage.getItem(GK()) || '') >= ymd(new Date()) && !!localStorage.getItem(GK()); } catch (e) { return false; } };
const has = m => !!load().u?.[m];

/* sem : { txt } de UX.accueil() ; la série tient sous la bande des 7 jours */
function card(sem) {
 const c = calc(); if (!c) return '';
 if (load().pend?.length) setTimeout(celebrate, 500);
 const n = c.next, pc = n ? Math.round(c.s / n[0] * 100) : 100;
 const sub = c.s === 0 ? 'Valide 2 cases sur 3 de ta journée pour la lancer' : n ? `Encore ${n[0] - c.s} jour${n[0] - c.s > 1 ? 's' : ''} : ${esc(n[1])}` : 'Tu as tout débloqué, bravo !';
 return `<button class="tf-sr${c.s ? ' on' : ''}" data-sr="open" aria-label="Ma série : ${c.s} jour${c.s > 1 ? 's' : ''} d’affilée.${sem ? ` Cette semaine : ${esc(sem.txt)}.` : ''} Voir mes récompenses"><span class="tf-srh"><span class="tf-srf">${flame(34)}</span><span class="grow"><b>${c.s ? `${c.s} jour${c.s > 1 ? 's' : ''} d’affilée` : 'Ma série'}</b><small>${sub}</small>${sem ? '' : `<i class="tf-prog" aria-hidden="true"><i style="width:${pc}%"></i></i>`}</span>${c.j ? `<span class="tf-srj" title="Joker">Joker ×${c.j}</span>` : ''}</span>${sem ? `<span class="tf-bil"><small>${esc(sem.txt)}</small></span>` : ''}</button>`;
}
function sheet() {
 const c = calc(); if (!c) return; $('#srm')?.remove();
 document.body.insertAdjacentHTML('beforeend', `<div id="srm" style="position:fixed;inset:0;z-index:35;display:flex;align-items:flex-end;justify-content:center;background:rgba(23,33,28,.32)"><div class="sheet" role="dialog" aria-modal="true" aria-labelledby="srt">
 <div class="row"><h3 class="grow" id="srt">Ma série</h3><button class="tf-x" data-sr="close" aria-label="Fermer">×</button></div>
 <div class="tf-srbig">${flame(64)}<b>${c.s}</b><span>jour${c.s > 1 ? 's' : ''} d’affilée</span><small class="mut">Record : ${c.best} · Joker : ${c.j}${gift() ? ` · Forme+ offert jusqu’au ${esc(localStorage.getItem(GK()))}` : ''}</small></div>
 <p class="mut" style="margin:6px 0 10px">Un jour réussi = 2 cases sur 3 de « Ta journée ». Rater un jour remet à zéro, sauf si tu as un joker.</p>
 <ul class="tf-srl">${PAL.map(([m, t, d]) => { const ok = !!c.u[m]; return `<li class="${ok ? 'ok' : ''}"><span class="tf-srd">${ok ? '✓' : m}</span><span class="grow"><b>${m} jours · ${esc(t)}</b><small>${esc(d)}</small>${ok && m === 7 || ok && m === 30 ? `<button class="s" data-ux="masc" data-sr="close">Personnaliser ma mascotte</button>` : ''}${ok && m === 100 ? `<button class="s" data-sr="share">Partager ma carte</button>` : ''}</span></li>`; }).join('')}</ul></div></div>`);
}
function celebrate() {
 const st = load(), m = (st.pend || [])[0]; if (!m || $('#srcel')) return;
 st.pend = st.pend.slice(1); save(st);
 const row = PAL.find(p => p[0] === m), A = window.MASC, o = A?.of?.(me());
 document.body.insertAdjacentHTML('beforeend', `<div id="srcel" role="dialog" aria-modal="true" aria-label="Récompense"><div class="tf-cel"><div class="tf-celm">${A && o ? A.icon({ ...o, expr: undefined }, 120) : ''}</div><div class="tf-celf">${flame(46)}</div><h3>${m} jours d’affilée !</h3><p><b>${esc(row[1])}</b><br>${esc(row[2])}</p><button class="p big" data-sr="celok">Super !</button></div></div>`);
 try { navigator.vibrate?.([20, 40, 20]); } catch (e) {} window.FB?.go?.('done');
}
async function share() {
 const c = calc(), W = 1080, H = 1350, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d');
 const bg = g.createLinearGradient(0, 0, W, H); bg.addColorStop(0, '#1F5C47'); bg.addColorStop(1, '#0F3A2C'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
 g.save(); g.translate(W / 2 - 230, 150); g.scale(19, 19); g.fillStyle = '#FFB020'; g.fill(new Path2D('M12 2c1.4 3.6 5.6 5.4 5.6 10.4A5.6 5.6 0 0 1 12 18a5.6 5.6 0 0 1-5.6-5.6c0-2.1 1-3.4 1.9-4.5.3 1.6 1.1 2.4 2 2.4C10.8 7.6 10.2 4.6 12 2Z')); g.restore();
 g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = '800 300px -apple-system,system-ui,sans-serif'; g.fillText(String(c.best), W / 2, 830);
 g.font = '600 64px -apple-system,system-ui,sans-serif'; g.fillText('jours d’affilée', W / 2, 920);
 g.font = '500 44px -apple-system,system-ui,sans-serif'; g.fillStyle = '#BFE3D1'; g.fillText('repas, sport et eau tenus chaque jour', W / 2, 1020);
 g.font = '800 56px -apple-system,system-ui,sans-serif'; g.fillStyle = '#FFC21A'; g.fillText('Toque & Forme', W / 2, 1230);
 const blob = await new Promise(r => cv.toBlob(r, 'image/png')); if (!blob) return;
 const f = new File([blob], 'ma-serie.png', { type: 'image/png' });
 try { if (navigator.canShare?.({ files: [f] })) { await navigator.share({ files: [f], text: `${c.best} jours d’affilée sur Toque & Forme` }); return; } } catch (e) { if (e?.name === 'AbortError') return; }
 const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'ma-serie.png'; document.body.appendChild(a); a.click(); a.remove();
}
document.addEventListener('click', e => {
 const b = e.target.closest?.('[data-sr]'); if (!b) { if (e.target.id === 'srm') $('#srm')?.remove(); return; }
 const a = b.dataset.sr;
 if (a === 'open') sheet(); else if (a === 'close') $('#srm')?.remove(); else if (a === 'celok') { $('#srcel')?.remove(); setTimeout(() => { if (load().pend?.length) celebrate(); else window.MM?.rerender?.(); }, 200); } else if (a === 'share') share();
});
document.addEventListener('keydown', e => { if (e.key === 'Escape') { $('#srm')?.remove(); } });
window.SR = { card, has, gift, calc, PAL };
})();
