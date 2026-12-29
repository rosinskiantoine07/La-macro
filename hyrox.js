/* Mode course (format Hyrox) : 8 courses et 8 stations chronométrées, temps total, carte à partager, compte à rebours.
   Données : mxhy.<moi> = { date, res: [{ id, d, f, eq, t, s: [secondes par étape] }] }. La course en cours reste sur le téléphone. */
(() => {
const F = { full: { n: 'Course complète', run: '1 km', d: ['1 000 m', '50 m', '50 m', '80 m', '1 000 m', '200 m', '100 m', '100 lancers'] },
 demi: { n: 'Demi-course', run: '500 m', d: ['500 m', '25 m', '25 m', '40 m', '500 m', '100 m', '50 m', '50 lancers'] } };
const EQ = { salle: ['Salle', ['Ergomètre à ski', 'Poussée de traîneau', 'Tirage de traîneau', 'Burpees sautés en avant', 'Rameur', 'Port de charges (marche avec haltères)', 'Fentes marchées avec sac', 'Lancer de balle au mur']],
 H: ['Haltères', ['Kettlebell swing', 'Step-up haltères', 'Rowing haltère', 'Burpees sautés en avant', 'Squat gobelet', 'Port de charges (marche avec haltères)', 'Fentes marchées haltères', 'Thruster haltères']],
 P: ['Sans matériel', ['Mountain climbers', 'Step-up sur chaise', 'Rowing inversé sous une table', 'Burpees sautés en avant', 'Squat', 'Chaise contre le mur', 'Fentes marchées', 'Squat sauté']] };
// hors salle, les stations qui ne se mesurent pas en mètres se font en répétitions ou en secondes
const ALT = { H: { 0: [50, 'reps'], 1: [50, 'reps'], 2: [50, 'reps'], 4: [50, 'reps'], 7: [50, 'reps'] }, P: { 0: [90, 's'], 1: [50, 'reps'], 2: [25, 'reps'], 4: [60, 'reps'], 5: [90, 's'], 7: [50, 'reps'] } };
const COURT = { 'Port de charges (marche avec haltères)': 'Porter les charges' };
const etapes = (f, eq) => EQ[eq][1].flatMap((ex, i) => { const a = ALT[eq]?.[i]; return [{ ex: 'Course à pied', d: F[f].run }, { ex, d: a ? `${f === 'demi' ? Math.round(a[0] / 2) : a[0]} ${a[1]}` : F[f].d[i] }]; });
const KEY = 'tf_hyrace';
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const me = () => window.MX?.me?.();
const data = () => window.MM?.S?.mxhy?.[me()] || {};
const save = o => window.MM.setMany(o);
const resList = () => Object.values(data().res || {}).filter(r => r?.id).sort((a, b) => b.id.localeCompare(a.id));
const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const chrono = s => { s = Math.max(0, Math.round(s)); const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return `${h ? `${h}:${String(m).padStart(2, '0')}` : m}:${String(s % 60).padStart(2, '0')}`; };
const jour = d => new Date(d + 'T12:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' });
const jours = d => Math.round((new Date(d + 'T12:00') - new Date(iso(new Date()) + 'T12:00')) / 864e5);
const nom = x => x === 'Course à pied' ? 'Course' : COURT[x] || x;
const best = r => resList().filter(x => x.id !== r.id && x.id < r.id && x.f === r.f && x.eq === r.eq).reduce((m, x) => m == null || x.t < m ? x.t : m, null);
const totaux = r => ({ course: r.s.reduce((t, v, i) => t + (i % 2 ? 0 : v), 0), stations: r.s.reduce((t, v, i) => t + (i % 2 ? v : 0), 0) });

/* ---- carte dans l'onglet Muscu ---- */
function card() {
 if (!me()) return '';
 const d = data(), n = d.date ? jours(d.date) : null, l = resList();
 return `<div class="card hy-card"><h4 class="mu-h4" style="margin-top:0">Ta course Hyrox</h4>
 ${n != null && n >= 0 ? `<p class="hy-count"><b>${n === 0 ? 'Jour J' : `J-${n}`}</b><span>${n === 0 ? 'C’est aujourd’hui, pars tranquille.' : `Course le ${esc(jour(d.date))}`}</span></p>` : ''}
 <label class="mu-f">Date de ta course<input type="date" data-hy="date" value="${esc(d.date || '')}" min="${iso(new Date())}"></label>
 <button class="p big" data-hy="open">${race() ? 'Reprendre la course en cours' : 'Chronométrer une course'}</button>
 ${l.slice(0, 3).map(r => `<button class="hy-res" data-hy="see" data-v="${esc(r.id)}"><span class="grow"><b>${chrono(r.t)}</b><small>${esc(F[r.f].n)} · ${esc(EQ[r.eq][0])} · ${esc(jour(r.d))}</small></span><span class="mut">Voir</span></button>`).join('')}</div>`;
}

/* ---- écran plein : réglage, course, résultat ---- */
let V = null, tick = 0, lock = null;
const race = () => { try { const r = JSON.parse(localStorage.getItem(KEY) || 'null'); return r && r.who === me() && F[r.f] && EQ[r.eq] ? r : null; } catch (e) { return null; } };
const keep = r => { try { r ? localStorage.setItem(KEY, JSON.stringify(r)) : localStorage.removeItem(KEY); } catch (e) {} };
const box = () => { let e = document.getElementById('hyx'); if (!e) { document.body.insertAdjacentHTML('beforeend', '<div id="hyx" role="dialog" aria-modal="true" aria-label="Course chronométrée"></div>'); e = document.getElementById('hyx'); } return e; };
const X = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';
const wake = on => { try { if (on) navigator.wakeLock?.request('screen').then(l => lock = l).catch(() => {}); else { lock?.release(); lock = null; } } catch (e) {} };
const head = t => `<div class="mug-h"><button class="mug-x" data-hy="close" aria-label="Fermer">${X}</button><span>${t}</span></div>`;
function draw() {
 const e = box(); clearInterval(tick);
 if (!V) { e.classList.remove('on'); e.innerHTML = ''; wake(false); return; }
 e.classList.add('on');
 const r = race();
 if (V.res) {
  const R = V.res, b = best(R), t = totaux(R), st = etapes(R.f, R.eq);
  e.innerHTML = `<div class="mug-in">${head('Résultat')}<div class="mug-c"><small>${esc(F[R.f].n)} · ${esc(EQ[R.eq][0])}</small><h2 class="hy-big">${chrono(R.t)}</h2>
  <p class="mug-s">${b == null ? 'Ton premier temps : c’est ta référence.' : R.t < b ? `Record battu de ${chrono(b - R.t)}.` : `Ton record : ${chrono(b)}.`}</p>
  <p class="hy-tot"><span>Course <b>${chrono(t.course)}</b></span><span>Stations <b>${chrono(t.stations)}</b></span></p>
  <ol class="hy-splits">${st.map((x, i) => `<li><span>${esc(nom(x.ex))} <small>${esc(x.d)}</small></span><b>${chrono(R.s[i])}</b></li>`).join('')}</ol></div>
  <div class="mug-b"><button class="p big" data-hy="share">Partager ma carte</button><button class="big" data-hy="close">Terminer</button><button class="hy-del" data-hy="del">Supprimer ce résultat</button></div></div>`;
  return;
 }
 if (!r) {
  e.innerHTML = `<div class="mug-in">${head('Course chronométrée')}<div class="mug-c"><h2>Prêt à partir ?</h2><p class="mug-s">8 courses et 8 stations. Touche le gros bouton à la fin de chaque étape, le chrono fait le reste.</p>
  <p class="mug-s">Format</p><div class="seg mu-eq">${Object.entries(F).map(([k, x]) => `<button data-hy="f" data-v="${k}" class="${V.f === k ? 'on' : ''}" aria-pressed="${V.f === k}">${x.n}</button>`).join('')}</div>
  <p class="mug-s">Où ?</p><div class="seg mu-eq">${Object.entries(EQ).map(([k, x]) => `<button data-hy="eq" data-v="${k}" class="${V.eq === k ? 'on' : ''}" aria-pressed="${V.eq === k}">${x[0]}</button>`).join('')}</div></div>
  <div class="mug-b"><button class="p big" data-hy="start">Démarrer le chrono</button></div></div>`;
  return;
 }
 const st = etapes(r.f, r.eq), k = r.s.length, x = st[k], nx = st[k + 1];
 const fig = window.FIG?.svg?.(x.ex, 170, true, 1) || '';
 e.innerHTML = `<div class="mug-in">${head(`Étape ${k + 1}/16`)}<div class="mug-bar"><i style="width:${Math.round(k / 16 * 100)}%"></i></div>
 <p class="hy-big" id="hyT" role="timer"></p>${fig ? `<div class="mug-fig">${fig}</div>` : ''}
 <div class="mug-c"><h2>${esc(nom(x.ex))} · ${esc(x.d)}</h2><p class="mug-s">Sur cette étape <b id="hyS"></b></p><p class="mug-s">${nx ? `Ensuite : ${esc(nom(nx.ex))} ${esc(nx.d)}` : 'Dernière étape, donne tout ce qu’il te reste.'}</p></div>
 <div class="mug-b"><button class="p big" data-hy="next">${nx ? 'Étape finie' : 'Arrivée'}</button><div class="row"><button class="big" data-hy="undo" ${k ? '' : 'disabled'}>Annuler l’étape</button><button class="big" data-hy="stop">Abandonner</button></div></div></div>`;
 const maj = () => { const now = Date.now(), T = document.getElementById('hyT'), S = document.getElementById('hyS'); if (!T) return clearInterval(tick); T.textContent = chrono((now - r.t0) / 1000); S.textContent = chrono((now - r.t0) / 1000 - r.s.reduce((a, b) => a + b, 0)); };
 maj(); tick = setInterval(maj, 500); wake(true);
}
function finish(r) {
 const now = new Date(), s = r.s.map(Math.round), t = s.reduce((a, b) => a + b, 0), res = { id: `${iso(now)}-${now.getTime()}`, d: iso(now), f: r.f, eq: r.eq, t, s };
 keep(null); V = { ...V, res };
 const o = { [`mxhy.${me()}.res.${res.id}`]: res };
 // compte aussi comme une activité de la semaine
 o[`mxml.${me()}.hy${now.getTime()}`] = { d: res.d, t: `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`, ex: F[r.f].n, kind: 'v', dur: t };
 save(o); window.FB?.go?.('done');
}

/* ---- carte image à partager ---- */
function image(R) {
 const c = document.createElement('canvas'); c.width = 1080; c.height = 1350; const g = c.getContext('2d'), t = totaux(R), st = etapes(R.f, R.eq);
 const T = (s, x, y, size, col, al = 'left', w = 700) => { g.fillStyle = col; g.textAlign = al; g.font = `${w} ${size}px "Barlow Condensed", Barlow, sans-serif`; g.fillText(s, x, y); };
 g.fillStyle = '#0D1330'; g.fillRect(0, 0, 1080, 1350); g.fillStyle = '#2F5BEA'; g.fillRect(0, 0, 1080, 16);
 T(F[R.f].n.toUpperCase(), 80, 130, 46, '#8AA6FF'); T(`${EQ[R.eq][0]} · ${jour(R.d)}`, 1000, 130, 38, '#AEB7D0', 'right', 600);
 T(chrono(R.t), 540, 370, 240, '#FFFFFF', 'center'); T(`Course ${chrono(t.course)}  ·  Stations ${chrono(t.stations)}`, 540, 445, 44, '#AEB7D0', 'center', 600);
 st.filter((x, i) => i % 2).forEach((x, i) => { const y = 560 + i * 78; g.fillStyle = 'rgba(255,255,255,.08)'; g.fillRect(80, y - 52, 920, 66); T(`${nom(x.ex)}  ${x.d}`, 110, y - 6, 38, '#F2F4FB', 'left', 600); T(chrono(R.s[i * 2 + 1]), 970, y - 6, 44, '#8AA6FF', 'right'); });
 T('Toque & Forme', 80, 1270, 56, '#FFFFFF'); T('Et toi, tu fais combien ?', 1000, 1270, 42, '#8AA6FF', 'right', 600);
 return c;
}
async function share(R) {
 const text = `${F[R.f].n} en ${chrono(R.t)} avec Toque & Forme. Et toi, tu fais combien ?`;
 const blob = await new Promise(ok => image(R).toBlob(ok, 'image/png'));
 const file = new File([blob], 'ma-course.png', { type: 'image/png' });
 try {
  if (navigator.canShare?.({ files: [file] })) return await navigator.share({ files: [file], text });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file.name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  window.MM?.toast?.('Image enregistrée, tu peux la partager');
 } catch (e) { if (e?.name !== 'AbortError') window.MM?.toast?.('Partage impossible sur ce téléphone'); }
}

const redraw = () => window.MM?.rerender?.();
document.addEventListener('click', e => {
 const b = e.target.closest?.('button[data-hy]'); if (!b) return; const a = b.dataset.hy, v = b.dataset.v, r = race();
 if (a === 'open') { V = { f: r?.f || 'demi', eq: r?.eq || 'salle' }; return draw(); }
 if (a === 'see') { const res = resList().find(x => x.id === v); if (res) { V = { f: res.f, eq: res.eq, res }; draw(); } return; }
 if (!V) return;
 if (a === 'close') { V = null; draw(); return redraw(); }
 if (a === 'f' || a === 'eq') { V[a] = v; return draw(); }
 if (a === 'start') { keep({ who: me(), f: V.f, eq: V.eq, t0: Date.now(), s: [] }); return draw(); }
 if (a === 'share') return share(V.res);
 if (a === 'del') { if (!confirm('Supprimer ce résultat ?')) return; save({ [`mxhy.${me()}.res.${V.res.id}`]: undefined }); V = null; draw(); return redraw(); }
 if (!r) return;
 if (a === 'next') { r.s.push((Date.now() - r.t0) / 1000 - r.s.reduce((x, y) => x + y, 0)); navigator.vibrate?.(30); if (r.s.length >= 16) finish(r); else keep(r); return draw(); }
 if (a === 'undo') { r.s.pop(); keep(r); return draw(); }
 if (a === 'stop') { if (!confirm('Abandonner cette course ? Le temps ne sera pas gardé.')) return; keep(null); V = null; draw(); return redraw(); }
});
document.addEventListener('change', e => { const t = e.target; if (t.dataset?.hy !== 'date' || !me()) return; if (t.value && t.value < iso(new Date())) { window.MM?.toast?.('Cette date est passée : choisis la date de ta prochaine course'); return redraw(); } save({ [`mxhy.${me()}.date`]: t.value || undefined }); redraw(); });
window.HY = { card, actif: () => !!(data().date || resList().length || race()) };
})();
