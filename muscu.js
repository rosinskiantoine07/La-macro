/* La MACRO — onglet Muscu
   Cycles de force (5/3/1 version Nael, 5/3/1 classique ou cycle perso), séance du jour calculée
   automatiquement, perfs libres, records, max estimé et historique.
   Données partagées dans le foyer, par profil :
     mxm.<profil>.<cycle>  = { id, name, ex, max, pct, ref, steps:[{l,pct,reps}], inc, rnd, perWeek, acc:[{ex,tgt}], i, cyc, res:[bool], fails, undo }
     mxml.<profil>.<perf>  = { d, t, ex, kg, reps, sets, prog?, l?, tgt?, ok?, acc? } */
(() => {
'use strict';
const $ = s => document.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
const num = v => { const n = parseFloat(String(v ?? '').replace(/[\s  ]/g, '').replace(',', '.')); return isFinite(n) && n >= 0 ? n : 0; };
const p2 = n => String(n).padStart(2, '0');
const ymd = d => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
const today = () => ymd(new Date());
const hm = () => { const d = new Date(); return `${p2(d.getHours())}:${p2(d.getMinutes())}`; };
const uid = () => Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-4);
const kg = n => String(Math.round((+n || 0) * 100) / 100).replace('.', ',');
const MM = () => window.MM || null;
const toast = m => MM()?.toast?.(m);
const me = () => window.MX?.me?.() || '';
const ico = (d, s = 18) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const I = { plus: '<path d="M12 5v14M5 12h14"/>', x: '<path d="M6 6l12 12M18 6 6 18"/>', edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/>', clock: '<circle cx="12" cy="13" r="7.5"/><path d="M12 9.5V13l2.5 1.5M10 3h4"/>', undo: '<path d="M9 7 4.5 11.5 9 16"/><path d="M5 11.5h9a5 5 0 0 1 0 10h-2"/>', share: '<path d="M12 15V4M8 8l4-4 4 4"/><path d="M6 11H5a1 1 0 0 0-1 1v7a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-7a1 1 0 0 0-1-1h-1"/>', upa: '<path d="M12 19V5M6 11l6-6 6 6"/>', trophy: '<path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8.5 20h7"/>' };

/* ---------- Calculs ---------- */
const BAR = 20, PLATES = [25, 20, 15, 10, 5, 2.5, 1.25];
const rnd = (x, r) => Math.round(x / (r || 2.5)) * (r || 2.5);
const loadOf = (p, i) => rnd(p.ref * (p.steps[i]?.pct || 0) / 100, p.rnd);
// max estimé (Epley) : 100 kg × 6 reps ≈ 120 kg
const e1rm = (k, r) => !k || !r ? 0 : r <= 1 ? k : Math.round(k * (1 + r / 30) * 2) / 2;
function plates(total) {
 if (total <= BAR) return total < BAR ? '' : 'Barre seule';
 let side = (total - BAR) / 2; const out = [];
 PLATES.forEach(pl => { while (side >= pl - 1e-6) { out.push(pl); side -= pl; } });
 return `Par côté : ${out.map(kg).join(' + ')}${side > 0.01 ? ' (≈)' : ''}`;
}
const tgtParse = t => { const m = String(t || '').match(/(\d+)\s*[x×*]\s*(\d+)/i); return m ? { sets: +m[1], reps: +m[2] } : { sets: 3, reps: 10 }; };

/* ---------- Données ---------- */
const S = () => MM()?.S || {};
const progs = () => Object.values(S().mxm?.[me()] || {}).filter(p => p && p.id && p.steps?.length).sort((a, b) => String(a.created || '').localeCompare(String(b.created || '')));
const prog = id => S().mxm?.[me()]?.[id];
const logs = () => Object.entries(S().mxml?.[me()] || {}).filter(([, e]) => e && e.ex).map(([id, e]) => ({ id, ...e })).sort((a, b) => (b.d + b.t).localeCompare(a.d + a.t));
const lastOf = ex => logs().find(e => norm(e.ex) === norm(ex));
const best = ex => logs().filter(e => norm(e.ex) === norm(ex)).reduce((m, e) => Math.max(m, e1rm(e.kg, e.reps)), 0);
const set = o => MM()?.setMany?.(o);

const EXS = ['Développé couché', 'Squat', 'Soulevé de terre', 'Développé militaire', 'Développé incliné', 'Rowing barre', 'Tractions', 'Dips', 'Hip thrust', 'Presse à cuisses', 'Fentes', 'Curl biceps', 'Extension triceps', 'Élévations latérales', 'Écarté poulie'];
const TPL = {
 nael: { name: 'Force 5/3/1 (Nael)', ex: 'Développé couché', pct: 90, steps: [{ l: '5+', pct: 85, reps: 5 }, { l: '1+', pct: 95, reps: 1 }, { l: '3+', pct: 90, reps: 3 }], inc: 2.5, rnd: 2.5, perWeek: 2, up: 'cycle',
  info: 'Référence = 90 % de ton max. Séances 5+ à 85 %, 1+ à 95 %, 3+ à 90 % : au moins 5, 1 puis 3 reps, plus si tu peux. +2,5 kg à chaque cycle.' },
 wendler: { name: '5/3/1 classique', ex: 'Développé couché', pct: 90, steps: [{ l: '5+', pct: 85, reps: 5 }, { l: '3+', pct: 90, reps: 3 }, { l: '1+', pct: 95, reps: 1 }], inc: 2.5, rnd: 2.5, perWeek: 2,
  info: 'La version d’origine : 5, 3 puis 1 rep minimum, le « + » veut dire autant que possible.' },
 perso: { name: 'Mon cycle', ex: '', pct: 100, steps: [{ l: 'S1', pct: 75, reps: 8 }, { l: 'S2', pct: 80, reps: 6 }], inc: 2.5, rnd: 2.5, perWeek: 2,
  info: 'Choisis tes séances : un pourcentage de ta charge de référence et un nombre de reps à réussir.' }
};

/* ---------- Import par lien : #muscu-import=<base64url JSON> (perfs + état d'un cycle) ---------- */
let IMP = null;
(() => { const m = location.hash.match(/^#muscu-import=([A-Za-z0-9_-]+)/); if (!m) return;
 try { const b = atob(m[1].replace(/-/g, '+').replace(/_/g, '/')); IMP = JSON.parse(new TextDecoder().decode(Uint8Array.from(b, c => c.charCodeAt(0)))); localStorage.setItem('lm_tab', 'muscu'); localStorage.setItem('mu:imp', JSON.stringify(IMP)); } catch (e) { IMP = null; }
 history.replaceState(null, '', location.pathname); })();
if (!IMP) { try { IMP = JSON.parse(localStorage.getItem('mu:imp')) || null; } catch (e) {} }
const impDone = () => { IMP = null; try { localStorage.removeItem('mu:imp'); } catch (e) {} };
const b64 = o => { const u = new TextEncoder().encode(JSON.stringify(o)); let b = ''; u.forEach(c => { b += String.fromCharCode(c); }); return btoa(b).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const stepTxt = p => p.steps.map(s => `${s.pct} % × ${s.reps}`).join(', ');
function share(id) {
 const p = prog(id); if (!p) return;
 const tpl = { name: p.name, ex: p.ex, pct: p.pct, steps: p.steps, inc: p.inc, rnd: p.rnd, perWeek: p.perWeek, acc: p.acc || [] };
 const url = `${location.origin}${location.pathname}#muscu-import=${b64({ share: 1, from: window.MX?.who?.() || '', prog: tpl })}`;
 const text = `Mon cycle de force « ${p.name} » (${p.ex}) : référence = ${p.pct} % du max, séances ${stepTxt(p)}${p.inc ? `, +${kg(p.inc)} kg par cycle réussi` : ''}. Ajoute-le dans La MACRO avec ton max :`;
 if (navigator.share) return navigator.share({ title: p.name, text, url }).catch(() => {});
 location.href = `sms:&body=${encodeURIComponent(text + ' ' + url)}`;
}
function vImport() {
 if (!IMP) return '';
 if (IMP.share && IMP.prog) { const pg = IMP.prog; return `<div class="card mu-imp"><div class="mx-mh"><h3>Cycle partagé${IMP.from ? ` par ${esc(IMP.from)}` : ''}</h3></div>
 <p style="margin:6px 0"><b>${esc(pg.name)}</b> · ${esc(pg.ex)}</p><p class="mut" style="margin:0">Référence = ${pg.pct} % de ton max · séances ${esc(stepTxt(pg))}${pg.inc ? ` · +${kg(pg.inc)} kg par cycle réussi` : ''}${(pg.acc || []).length ? ` · avec ${pg.acc.map(a => esc(a.ex)).join(', ')}` : ''}.</p>
 <div class="bar"><button data-mu="impno">Ignorer</button><button class="p" data-mu="impok">Ajouter avec mon max</button></div></div>`; } const who = window.MX?.who?.() || '', okWho = !IMP.for || norm(IMP.for) === norm(who), pg = IMP.prog;
 return `<div class="card mu-imp"><div class="mx-mh"><h3>${(IMP.logs || []).length ? 'Ajouter tes perfs' : 'Mettre à jour ton cycle'}</h3></div>
 <p style="margin:6px 0">${(IMP.logs || []).length ? (IMP.logs.length + ' perfs' + (pg ? ' et le' : '')) : 'Le'}${pg ? ` et le cycle « ${esc(pg.name)} » (référence ${kg(pg.ref)} kg, cycle ${pg.cyc})` : ''} pour <b>${esc(IMP.for || who)}</b>.</p>
 <div class="mu-il">${(IMP.logs || []).map(e => `<span>${e.reps} × ${kg(e.kg)} kg${e.l ? ` · ${esc(e.l)}` : ''}</span>`).join('')}</div>
 ${pg && !(IMP.logs || []).length ? `<p class="mut" style="margin:0">Ordre : ${pg.steps.map(s => `${esc(s.l)} (${s.reps} reps)`).join(' → ')}. Prochaine séance : ${esc(pg.steps[pg.i || 0].l)} à ${kg(loadOf(pg, pg.i || 0))} kg.</p>` : ''}
 ${okWho ? `<div class="bar"><button data-mu="impno">Ignorer</button><button class="p" data-mu="impok">${(IMP.logs || []).length ? 'Ajouter' : 'Mettre à jour'}</button></div>` : `<div class="ban w" style="margin:10px 0 0">Ce lien est pour ${esc(IMP.for)} et le profil ouvert est ${esc(who)}. <button class="s" data-lm="who" style="margin-top:8px">Changer de profil</button></div>`}</div>`;
}
function doImport() {
 if (IMP.share && IMP.prog) { const pg = IMP.prog; impDone(); open({ isNew: true, p: { acc: [], ...structuredClone(pg), id: uid(), created: new Date().toISOString(), max: 0, ref: 0, i: 0, cyc: 1, res: [], fails: 0 } }); return; }
 const ops = {}, ids = []; const pg = IMP.prog;
 let id = pg && (progs().find(p => norm(p.ex) === norm(pg.ex))?.id || uid());
 (IMP.logs || []).forEach(e => { const eid = uid(); ids.push(eid); ops[`mxml.${me()}.${eid}`] = { ...e, prog: e.l ? id : undefined, ex: e.ex || pg?.ex }; });
 if (pg) { const old = prog(id) || {}; ops[`mxm.${me()}.${id}`] = { acc: [], ...old, ...pg, id, created: old.created || new Date().toISOString(), undo: null }; delete DR[id]; }
 Object.values(ops).forEach(v => v && Object.keys(v).forEach(k => v[k] === undefined && delete v[k]));
 set(ops); toast(ids.length ? `${ids.length} perfs ajoutées` : 'Cycle mis à jour'); impDone();
}

/* ---------- Saisie en cours (survit aux synchronisations) ---------- */
const DR = {};
const show = v => typeof v === 'number' ? kg(v) : v;
function draftOf(p) {
 if (DR[p.id] && DR[p.id].i === p.i && DR[p.id].ref === p.ref) return DR[p.id];
 const st = p.steps[p.i] || p.steps[0];
 return (DR[p.id] = { i: p.i, ref: p.ref, kg: loadOf(p, p.i), reps: st.reps, acc: (p.acc || []).map(a => { const l = lastOf(a.ex), t = tgtParse(a.tgt); return { kg: l ? l.kg : '', reps: l ? l.reps : t.reps, sets: l ? (l.sets || t.sets) : t.sets }; }) });
}

/* ---------- Écran ---------- */
let chartEx = '';
function view() {
 if (!me() || !window.MX?.ready?.()) return window.MX ? MX.view('jour') : '';
 const ps = progs(), L = logs();
 return vImport() + (ps.length ? ps.map(vSession).join('') : vStart())
  + `<div class="row mu-qa"><button class="big" data-mu="log">${ico(I.plus)} Noter une perf</button><button class="big" data-mu="rest">${ico(I.clock)} Repos 3 min</button></div>`
  + vRecords(L) + vChart(L) + vHist(L)
  + (ps.length ? `<div class="card"><div class="mx-mh"><h3>Nouveau cycle</h3></div><p class="mut" style="margin-top:4px">Un cycle par exercice (développé couché, squat…).</p>${tplButtons()}</div>` : '');
}
const tplButtons = () => `<div class="mu-tpl">${Object.entries(TPL).map(([k, t]) => `<button data-mu="new" data-t="${k}"><b>${esc(t.name)}</b><span>${esc(t.info)}</span></button>`).join('')}</div>`;
const vStart = () => `<div class="card"><div class="mx-mh"><h3>Ton cycle de force</h3></div>
 <p class="mut" style="margin-top:4px">Entre ton max une fois : l’appli calcule chaque séance (charge, reps, disques) et monte la charge quand tu réussis le cycle.</p>${tplButtons()}</div>`;

function vSession(p) {
 const st = p.steps[p.i] || p.steps[0], d = draftOf(p), load = loadOf(p, p.i), nx = (p.i + 1) % p.steps.length, res = p.res || [];
 const warm = [[40, 5], [50, 5], [60, 3]].map(([pc, r]) => `${r} × ${kg(rnd(p.ref * pc / 100, p.rnd))}`).join(' · ');
 const prev = logs().find(e => e.prog === p.id && !e.acc);
 const undo = p.undo && p.undo.d === today();
 return `<div class="card mu-s">
 <div class="mu-top">
  <div class="row" style="justify-content:space-between;align-items:flex-start"><div><small>${esc(p.name)}</small><h3>${esc(p.ex)}</h3></div>
   <div class="mu-dots" aria-label="Séance ${p.i + 1} sur ${p.steps.length}">${p.steps.map((s, k) => `<i class="${k < p.i ? (res[k] ? 'ok' : 'ko') : k === p.i ? 'cur' : ''}">${esc(s.l)}</i>`).join('')}</div></div>
  <div class="mu-load"><b>${kg(load)}</b><span>kg</span><em>×</em><b>${st.reps}${/\+$/.test(st.l) ? '+' : ''}</b><span>reps</span></div>
  <p>${esc(st.l)} · ${st.pct} % de ${kg(p.ref)} kg · cycle ${p.cyc || 1}, séance ${p.i + 1}/${p.steps.length}</p>
  ${plates(load) ? `<p class="mu-pl">${plates(load)} <span>(barre 20 kg)</span></p>` : ''}
 </div>
 <details class="mu-warm"><summary>Échauffement conseillé</summary><p class="mut">${warm} kg, puis ta série.</p></details>
 <div class="mu-in"><label>Reps faites<div class="mx-step sm"><button data-mu="rep" data-id="${p.id}" data-d="-1" aria-label="Moins">−</button><input inputmode="numeric" data-mi="reps" data-id="${p.id}" value="${esc(d.reps)}"><button data-mu="rep" data-id="${p.id}" data-d="1" aria-label="Plus">+</button></div></label>
  <label>Charge (kg)<input inputmode="decimal" data-mi="kg" data-id="${p.id}" value="${esc(show(d.kg))}"></label></div>
 ${(p.acc || []).length ? `<div class="mu-acc"><h4>Exercices complémentaires</h4>${p.acc.map((a, k) => { const l = lastOf(a.ex), x = d.acc[k] || {}; return `<div class="mu-ar"><div class="grow"><b>${esc(a.ex)}</b><small>${esc(a.tgt || '')}${l ? ` · dernière fois ${l.sets || 1} × ${l.reps} à ${kg(l.kg)} kg` : ''}</small></div>
  <input inputmode="numeric" aria-label="Séries" data-mi="as" data-id="${p.id}" data-k="${k}" value="${esc(x.sets)}"><span>×</span><input inputmode="numeric" aria-label="Reps" data-mi="ar" data-id="${p.id}" data-k="${k}" value="${esc(x.reps)}"><span>à</span><input inputmode="decimal" aria-label="Kilos" data-mi="ak" data-id="${p.id}" data-k="${k}" value="${esc(show(x.kg ?? ''))}"></div>`; }).join('')}</div>` : ''}
 <button class="p big" data-mu="done" data-id="${p.id}">Valider la séance</button>
 <p class="mut mu-next">Ensuite : ${esc(p.steps[nx].l)} · ${p.steps[nx].reps} × ${kg(nx === 0 && p.i === p.steps.length - 1 ? loadOf({ ...p, ref: p.ref + (p.up === 'cycle' || res.concat(true).every(Boolean) ? p.inc : 0) }, 0) : loadOf(p, nx))} kg${nx === 0 ? (p.up === 'cycle' ? ' (nouveau cycle)' : ' (nouveau cycle si tout est réussi)') : ''}${prev ? ` · dernière séance : ${prev.reps} × ${kg(prev.kg)} kg le ${prev.d.slice(8)}/${prev.d.slice(5, 7)}` : ''}</p>
 ${(p.fails || 0) >= 2 ? `<div class="ban w" style="margin:10px 0 0">Deux cycles ratés d’affilée : baisse la référence de 10 % pour repartir. <button class="s" data-mu="deload" data-id="${p.id}" style="margin-top:8px">Baisser à ${kg(rnd(p.ref * 0.9, 0.5))} kg</button></div>` : ''}
 <div class="row" style="margin-top:10px;gap:6px;flex-wrap:wrap"><button class="s" data-mu="edit" data-id="${p.id}">${ico(I.edit, 15)} Modifier le cycle</button><button class="s" data-mu="share" data-id="${p.id}">${ico(I.share, 15)} Partager</button>${undo ? `<button class="s" data-mu="undo" data-id="${p.id}">${ico(I.undo, 15)} Annuler la dernière validation</button>` : ''}</div>
</div>`;
}

function exList(L) { const m = new Map(); L.forEach(e => { const k = norm(e.ex); if (!m.has(k)) m.set(k, e.ex); }); return [...m.values()]; }
function vRecords(L) {
 const ex = exList(L).filter(x => L.some(e => norm(e.ex) === norm(x) && e.kg > 0)); if (!ex.length) return '';
 return `<div class="card"><div class="mx-mh"><h3>Records</h3></div><div class="mu-rec">${ex.slice(0, 8).map(x => {
  const es = L.filter(e => norm(e.ex) === norm(x)), b = es.reduce((a, e) => e1rm(e.kg, e.reps) > e1rm(a.kg, a.reps) ? e : a, es[0]), h = es.reduce((a, e) => e.kg > a.kg ? e : a, es[0]);
  const pg = progs().find(p => norm(p.ex) === norm(x)), est = e1rm(b.kg, b.reps);
  return `<div class="mu-rr"><div class="grow"><b>${esc(x)}</b><small>Plus lourd : ${h.reps} × ${kg(h.kg)} kg · meilleure série : ${b.reps} × ${kg(b.kg)} kg</small>${pg && pg.max && est > pg.max ? `<button class="s" data-mu="newmax" data-id="${pg.id}" data-v="${est}" style="margin-top:6px">Passer mon max à ${kg(est)} kg</button>` : ''}</div><span><b>${kg(est)}</b><small>max estimé</small></span></div>`; }).join('')}</div>
 <p class="mut" style="font-size:13px;margin:8px 0 0">Max estimé avec la formule d’Epley (charge × (1 + reps/30)).</p></div>`;
}
function vChart(L) {
 const ex = exList(L).filter(x => new Set(L.filter(e => norm(e.ex) === norm(x) && e.kg > 0).map(e => e.d)).size >= 2); if (!ex.length) return '';
 if (!ex.some(x => norm(x) === norm(chartEx))) chartEx = ex[0];
 const by = {}; L.filter(e => norm(e.ex) === norm(chartEx) && e.kg > 0).forEach(e => { by[e.d] = Math.max(by[e.d] || 0, e1rm(e.kg, e.reps)); });
 const pts = Object.entries(by).sort(([a], [b]) => a.localeCompare(b)).slice(-30), W = 320, H = 130, pad = 14;
 const vs = pts.map(x => x[1]), lo = Math.min(...vs), hi = Math.max(...vs), sp = hi - lo || 1;
 const xy = pts.map(([, v], k) => [pad + (pts.length > 1 ? k * (W - 2 * pad) / (pts.length - 1) : (W - 2 * pad) / 2), H - pad - (v - lo) / sp * (H - 2 * pad)]);
 const dd = s => `${s.slice(8)}/${s.slice(5, 7)}`, gain = vs[vs.length - 1] - vs[0];
 return `<div class="card"><div class="mx-mh"><h3>Progression</h3><span>${gain >= 0 ? '+' : ''}${kg(gain)} kg</span></div>
 ${ex.length > 1 ? `<div class="chips">${ex.map(x => `<button data-mu="chart" data-v="${esc(x)}" class="${norm(x) === norm(chartEx) ? 'on' : ''}">${esc(x)}</button>`).join('')}</div>` : `<p class="mut" style="margin:4px 0 0">${esc(chartEx)}</p>`}
 <svg class="mu-ch" viewBox="0 0 ${W} ${H}" role="img" aria-label="Max estimé ${esc(chartEx)}, de ${kg(vs[0])} à ${kg(vs[vs.length - 1])} kg">
  <line x1="${pad}" x2="${W - pad}" y1="${H - pad}" y2="${H - pad}" class="ax"/><polyline points="${xy.map(p => p.join(',')).join(' ')}"/>${xy.map(([x, y], k) => `<circle cx="${x}" cy="${y}" r="${k === xy.length - 1 ? 4.5 : 3}"/>`).join('')}
  <text x="${pad}" y="11">${kg(hi)} kg</text><text x="${pad}" y="${H - 1}" class="d">${dd(pts[0][0])}</text><text x="${W - pad}" y="${H - 1}" class="d" text-anchor="end">${dd(pts[pts.length - 1][0])}</text></svg>
 <p class="mut" style="font-size:13px;margin:4px 0 0">Max estimé de la meilleure série de chaque jour.</p></div>`;
}
function vHist(L) {
 if (!L.length) return '';
 const days = {}; L.slice(0, 40).forEach(e => (days[e.d] = days[e.d] || []).push(e));
 const fd = s => new Date(s + 'T12:00').toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
 return `<div class="card"><div class="mx-mh"><h3>Historique</h3></div>${Object.entries(days).map(([d, es]) => `<div class="mu-hd">${esc(fd(d))}</div>${es.map(e => `<div class="mu-h"><div class="grow"><b>${esc(e.ex)}</b><small>${e.sets > 1 ? e.sets + ' × ' : ''}${e.reps} reps${e.kg ? ' à ' + kg(e.kg) + ' kg' : ''}${e.l ? ` · ${esc(e.l)} (objectif ${e.tgt})` : ''}</small></div>${e.l ? `<span class="mu-ok ${e.ok ? '' : 'ko'}">${e.ok ? 'Réussi' : 'Raté'}</span>` : ''}<button class="s mu-del" data-mu="del" data-id="${e.id}" aria-label="Supprimer">${ico(I.x, 14)}</button></div>`).join('')}`).join('')}</div>`;
}

/* ---------- Actions ---------- */
function validate(id) {
 const p = prog(id); if (!p) return;
 const st = p.steps[p.i] || p.steps[0], d = draftOf(p), K = num(d.kg), R = Math.round(num(d.reps));
 if (!R) return toast('Indique le nombre de reps faites');
 const ok = R >= st.reps, t = hm(), D = today(), ops = {}, ids = [], oldBest = best(p.ex);
 const eid = uid(); ids.push(eid); ops[`mxml.${me()}.${eid}`] = { d: D, t, ex: p.ex, kg: K, reps: R, sets: 1, prog: id, l: st.l, tgt: st.reps, ok };
 (p.acc || []).forEach((a, k) => { const x = d.acc[k] || {}, r = Math.round(num(x.reps)); if (!r) return; const aid = uid(); ids.push(aid); ops[`mxml.${me()}.${aid}`] = { d: D, t, ex: a.ex, kg: num(x.kg), reps: r, sets: Math.max(1, Math.round(num(x.sets))), prog: id, acc: 1 }; });
 const before = { i: p.i, cyc: p.cyc || 1, ref: p.ref, res: p.res || [], fails: p.fails || 0 };
 let res = [...(p.res || []), ok], i = p.i + 1, cyc = p.cyc || 1, ref = p.ref, fails = p.fails || 0, msg = ok ? 'Séance validée' : `Séance notée : ${R}/${st.reps} reps`;
 if (i >= p.steps.length) {
  i = 0; cyc++;
  if (p.up === 'cycle' || res.every(Boolean)) { ref = Math.round((ref + p.inc) * 100) / 100; fails = 0; msg = `Cycle terminé ! Nouvelle référence : ${kg(ref)} kg`; }
  else { fails++; msg = 'Cycle incomplet : on le refait avec la même charge'; }
  res = [];
 }
 if (e1rm(K, R) > oldBest && oldBest) msg += ' · nouveau record';
 ops[`mxm.${me()}.${id}`] = { ...p, i, cyc, ref, res, fails, undo: { ...before, ids, d: D } };
 set(ops); delete DR[id]; toast(msg); startRest(180, true);
}
function undo(id) {
 const p = prog(id); if (!p?.undo) return; const u = p.undo, ops = {};
 (u.ids || []).forEach(e => { ops[`mxml.${me()}.${e}`] = undefined; });
 const { undo: _, ...rest } = p; ops[`mxm.${me()}.${id}`] = { ...rest, i: u.i, cyc: u.cyc, ref: u.ref, res: u.res, fails: u.fails };
 set(ops); delete DR[id]; toast('Validation annulée');
}

/* ---------- Minuteur de repos (hors de l'écran pour survivre aux rafraîchissements) ---------- */
let RT = null;
function startRest(s, soft) {
 if (soft && RT) return; clearInterval(RT?.iv); const end = Date.now() + s * 1000;
 let el = $('#murest'); if (!el) { document.body.insertAdjacentHTML('beforeend', '<div id="murest" role="timer" aria-live="off"><span></span><button data-mu="rest30">+30 s</button><button data-mu="reststop">Arrêter</button></div>'); el = $('#murest'); }
 RT = { end, iv: setInterval(tick, 500) }; tick();
}
function tick() {
 if (!RT) return; const left = Math.max(0, Math.round((RT.end - Date.now()) / 1000)), el = $('#murest'); if (!el) return;
 el.querySelector('span').textContent = `Repos ${Math.floor(left / 60)}:${p2(left % 60)}`;
 if (!left) { stopRest(); navigator.vibrate?.([200, 100, 200]); toast('Repos terminé : à toi !'); }
}
function stopRest() { clearInterval(RT?.iv); RT = null; $('#murest')?.remove(); }

/* ---------- Feuille : cycle ou perf libre ---------- */
document.body.insertAdjacentHTML('beforeend', '<div id="mum" role="dialog" aria-modal="true"><div class="sheet" id="mus"></div></div>');
let SH = null;
const open = s => { SH = s; draw(); $('#mum').classList.add('on'); document.body.style.overflow = 'hidden'; };
const close = () => { SH = null; $('#mum').classList.remove('on'); document.body.style.overflow = ''; };
const dl = `<datalist id="muex">${EXS.map(x => `<option value="${esc(x)}">`).join('')}</datalist>`;
function draw() {
 const el = $('#mus'); if (!SH) return;
 if (SH.mode === 'log') {
  const e = SH.e, est = e1rm(num(e.kg), num(e.reps));
  el.innerHTML = `<div class="mx-mh"><h3>Noter une perf</h3><button class="s" data-mu="close">Fermer</button></div>${dl}
  <label class="mu-f">Exercice<input list="muex" data-sf="ex" value="${esc(e.ex)}" placeholder="Développé couché" autocomplete="off"></label>
  <div class="mu-3"><label class="mu-f">Séries<input inputmode="numeric" data-sf="sets" value="${esc(e.sets)}"></label><label class="mu-f">Reps<input inputmode="numeric" data-sf="reps" value="${esc(e.reps)}"></label><label class="mu-f">Kilos<input inputmode="decimal" data-sf="kg" value="${esc(e.kg)}"></label></div>
  <p class="mut" id="muest">${est ? `Max estimé : <b>${kg(est)} kg</b>` : 'Ex. 6 reps à 100 kg = max estimé 120 kg.'}</p>
  <button class="p big" data-mu="savelog">Enregistrer</button>`;
  return;
 }
 const p = SH.p;
 el.innerHTML = `<div class="mx-mh"><h3>${SH.isNew ? 'Nouveau cycle' : 'Modifier le cycle'}</h3><button class="s" data-mu="close">Fermer</button></div>${dl}
 <label class="mu-f">Nom<input data-pf="name" value="${esc(p.name)}"></label>
 <label class="mu-f">Exercice principal<input list="muex" data-pf="ex" value="${esc(p.ex)}" placeholder="Développé couché" autocomplete="off"></label>
 <div class="mu-3"><label class="mu-f">Ton max (1 rep)<input inputmode="decimal" data-pf="max" value="${esc(p.max ? kg(p.max) : '')}" placeholder="120"></label><label class="mu-f">% du max<input inputmode="decimal" data-pf="pct" value="${esc(p.pct)}"></label><label class="mu-f">Référence (kg)<input inputmode="decimal" data-pf="ref" value="${esc(p.ref ? kg(p.ref) : '')}" placeholder="108"></label></div>
 <p class="mut" style="font-size:13px;margin:2px 0 12px">La référence sert à calculer chaque séance. Tu ne connais pas ton max ? Note une perf (ex. 6 × 100 kg) : l’appli l’estime.</p>
 <h4 class="mu-h4">Séances du cycle</h4>
 <p class="mut" style="font-size:13px;margin:0 0 6px">Dans l’ordre où tu les fais. La flèche fait monter une séance ; vide un % pour la retirer.</p><div class="mu-st mu-sth"><span>Nom</span><span>% réf.</span><span>Reps visées</span><span></span></div>
 ${p.steps.map((s, k) => `<div class="mu-st"><input data-sk="${k}" data-sf2="l" value="${esc(s.l)}"><input inputmode="decimal" data-sk="${k}" data-sf2="pct" value="${esc(s.pct)}"><input inputmode="numeric" data-sk="${k}" data-sf2="reps" value="${esc(s.reps)}"><button class="s" data-mu="${k ? 'upstep' : 'delstep'}" data-k="${k}" aria-label="${k ? 'Monter' : 'Retirer'}" ${!k && p.steps.length < 2 ? 'disabled' : ''}>${ico(k ? I.upa : I.x, 14)}</button></div>`).join('')}
 <button class="s" data-mu="addstep">${ico(I.plus, 14)} Ajouter une séance</button>
 <div class="mu-3" style="margin-top:14px"><label class="mu-f">+ kg par cycle<input inputmode="decimal" data-pf="inc" value="${esc(kg(p.inc))}"></label><label class="mu-f">Arrondi (kg)<input inputmode="decimal" data-pf="rnd" value="${esc(kg(p.rnd))}"></label><label class="mu-f">Séances / sem.<input inputmode="numeric" data-pf="perWeek" value="${esc(p.perWeek)}"></label></div>
 <label class="mu-f">Monter la charge<select data-pf="up"><option value="ok" ${p.up !== 'cycle' ? 'selected' : ''}>Seulement si toutes les séances sont réussies</option><option value="cycle" ${p.up === 'cycle' ? 'selected' : ''}>À chaque cycle terminé</option></select></label>
 <h4 class="mu-h4">Exercices complémentaires</h4>
 ${(p.acc || []).map((a, k) => `<div class="mu-st mu-st2"><input list="muex" data-ak="${k}" data-af="ex" value="${esc(a.ex)}" placeholder="Dips"><input data-ak="${k}" data-af="tgt" value="${esc(a.tgt)}" placeholder="3×10"><button class="s" data-mu="delacc" data-k="${k}" aria-label="Retirer">${ico(I.x, 14)}</button></div>`).join('') || '<p class="mut" style="margin:0 0 8px">Aucun pour l’instant (dips, triceps…).</p>'}
 <button class="s" data-mu="addacc">${ico(I.plus, 14)} Ajouter un exercice</button>
 ${SH.isNew ? '' : `<label class="mu-f" style="margin-top:14px">Prochaine séance<select data-pf="i">${p.steps.map((s, k) => `<option value="${k}" ${k === p.i ? 'selected' : ''}>${esc(s.l)} · ${s.pct} % × ${s.reps}</option>`).join('')}</select></label>`}
 <button class="p big" data-mu="saveprog" style="margin-top:16px">${SH.isNew ? 'Créer le cycle' : 'Enregistrer'}</button>
 ${SH.isNew ? '' : '<button class="big mu-rm" data-mu="rmprog">Supprimer ce cycle</button>'}`;
}
function readProg() {
 const p = SH.p, el = $('#mus');
 el.querySelectorAll('[data-pf]').forEach(i => { const f = i.dataset.pf; p[f] = ['name', 'ex', 'up'].includes(f) ? i.value.trim() : num(i.value); });
 el.querySelectorAll('[data-sk]').forEach(i => { const s = p.steps[+i.dataset.sk]; if (s) s[i.dataset.sf2] = i.dataset.sf2 === 'l' ? i.value.trim() : num(i.value); });
 el.querySelectorAll('[data-ak]').forEach(i => { const a = p.acc[+i.dataset.ak]; if (a) a[i.dataset.af] = i.value.trim(); });
 p.i = Math.round(p.i || 0);
}
function saveProg() {
 readProg(); const p = SH.p;
 if (!p.ex) return toast('Indique l’exercice principal');
 if (!p.ref && p.max) p.ref = Math.round(p.max * (p.pct || 100)) / 100;
 if (!p.ref) return toast('Indique ton max ou ta charge de référence');
 p.steps = p.steps.filter(s => s.pct > 0 && s.reps > 0).map((s, k) => ({ l: s.l || 'S' + (k + 1), pct: s.pct, reps: Math.round(s.reps) }));
 if (!p.steps.length) return toast('Ajoute au moins une séance');
 p.acc = (p.acc || []).filter(a => a.ex); p.inc = p.inc || 0; p.rnd = p.rnd || 2.5; p.name = p.name || p.ex;
 if (p.i >= p.steps.length) p.i = 0;
 set({ [`mxm.${me()}.${p.id}`]: p }); delete DR[p.id]; toast(SH.isNew ? 'Cycle créé' : 'Cycle enregistré'); close();
}

/* ---------- Événements ---------- */
document.addEventListener('click', e => {
 if (e.target.id === 'mum') return close();
 const b = e.target.closest('[data-mu]'); if (!b) return;
 const a = b.dataset.mu, id = b.dataset.id, rr = () => MM()?.rerender?.();
 switch (a) {
  case 'new': { const t = TPL[b.dataset.t]; open({ isNew: true, p: { up: t.up || 'ok', id: uid(), created: new Date().toISOString(), name: t.name, ex: t.ex, max: 0, pct: t.pct, ref: 0, steps: t.steps.map(s => ({ ...s })), inc: t.inc, rnd: t.rnd, perWeek: t.perWeek, acc: [], i: 0, cyc: 1, res: [], fails: 0 } }); break; }
  case 'edit': { const p = prog(id); if (p) open({ p: structuredClone({ acc: [], ...p }) }); break; }
  case 'close': close(); break;
  case 'addstep': readProg(); SH.p.steps.push({ l: 'S' + (SH.p.steps.length + 1), pct: 80, reps: 5 }); draw(); break;
  case 'upstep': { readProg(); const k = +b.dataset.k, st = SH.p.steps; [st[k - 1], st[k]] = [st[k], st[k - 1]]; draw(); break; }
  case 'delstep': readProg(); SH.p.steps.splice(+b.dataset.k, 1); draw(); break;
  case 'addacc': readProg(); SH.p.acc.push({ ex: '', tgt: '3×10' }); draw(); $('#mus').querySelector(`[data-ak="${SH.p.acc.length - 1}"]`)?.focus(); break;
  case 'delacc': readProg(); SH.p.acc.splice(+b.dataset.k, 1); draw(); break;
  case 'saveprog': saveProg(); break;
  case 'rmprog': if (confirm('Supprimer ce cycle ? Tes perfs restent dans l’historique.')) { set({ [`mxm.${me()}.${SH.p.id}`]: undefined }); close(); toast('Cycle supprimé'); } break;
  case 'log': open({ mode: 'log', e: { ex: lastOf('')?.ex || '', sets: 1, reps: '', kg: '' } }); break;
  case 'savelog': {
   const x = SH.e; if (!x.ex) return toast('Indique l’exercice'); const R = Math.round(num(x.reps)); if (!R) return toast('Indique le nombre de reps');
   const K = num(x.kg), ob = best(x.ex), eid = uid();
   set({ [`mxml.${me()}.${eid}`]: { d: today(), t: hm(), ex: x.ex, kg: K, reps: R, sets: Math.max(1, Math.round(num(x.sets))) } });
   close(); toast(ob && e1rm(K, R) > ob ? `Nouveau record : max estimé ${kg(e1rm(K, R))} kg` : 'Perf enregistrée'); break;
  }
  case 'rep': { const p = prog(id); if (!p) break; const d = draftOf(p); d.reps = Math.max(0, Math.round(num(d.reps)) + +b.dataset.d); rr(); break; }
  case 'done': validate(id); break;
  case 'impok': doImport(); break;
  case 'impno': impDone(); rr(); break;
  case 'share': share(id); break;
  case 'undo': undo(id); break;
  case 'deload': { const p = prog(id); if (p) { set({ [`mxm.${me()}.${id}`]: { ...p, ref: rnd(p.ref * 0.9, 0.5), fails: 0, i: 0, res: [] } }); delete DR[id]; toast('Référence baissée de 10 %'); } break; }
  case 'newmax': { const p = prog(id), v = num(b.dataset.v); if (p) { set({ [`mxm.${me()}.${id}`]: { ...p, max: v, ref: Math.round(v * (p.pct || 100)) / 100 } }); delete DR[id]; toast(`Max ${kg(v)} kg · référence ${kg(Math.round(v * (p.pct || 100)) / 100)} kg`); } break; }
  case 'del': if (confirm('Supprimer cette perf ?')) set({ [`mxml.${me()}.${id}`]: undefined }); break;
  case 'chart': chartEx = b.dataset.v; rr(); break;
  case 'rest': startRest(180); break;
  case 'rest30': if (RT) { RT.end += 30000; tick(); } break;
  case 'reststop': stopRest(); break;
 }
});
document.addEventListener('input', e => {
 const t = e.target;
 if (t.dataset.mi) {
  const p = prog(t.dataset.id); if (!p) return; const d = draftOf(p), f = t.dataset.mi;
  if (f === 'kg' || f === 'reps') d[f] = t.value;
  else { const x = d.acc[+t.dataset.k] = d.acc[+t.dataset.k] || {}; x[{ as: 'sets', ar: 'reps', ak: 'kg' }[f]] = t.value; }
  return;
 }
 if (t.dataset.sf && SH?.mode === 'log') { SH.e[t.dataset.sf] = t.value; const est = e1rm(num(SH.e.kg), num(SH.e.reps)), el = $('#muest'); if (el && est) el.innerHTML = `Max estimé : <b>${kg(est)} kg</b>`; return; }
 if ((t.dataset.pf === 'max' || t.dataset.pf === 'pct') && SH?.p) {
  const el = $('#mus'), mx = num(el.querySelector('[data-pf="max"]').value), pc = num(el.querySelector('[data-pf="pct"]').value);
  if (mx && pc) el.querySelector('[data-pf="ref"]').value = kg(Math.round(mx * pc) / 100);
 }
});

window.MU = { view, after: () => {}, logsOn: d => logs().some(e => e.d === d && !e.imp) };
})();
