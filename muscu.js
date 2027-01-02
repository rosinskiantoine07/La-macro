/* Toque & Forme — onglet Muscu
   Cycles de force (vagues 4 semaines, blocs 6 semaines, spécial squat ou couché), séance du jour calculée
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
// petits disques (réglage) : progression de 1,25 kg au lieu de 2,5 kg sur les barres et machines
const INC = x => { let sm = false; try { sm = JSON.parse(localStorage.getItem('tf_prefs') || '{}').petits; } catch (e) {} return sm && x.inc >= 2.5 ? x.inc / 2 : x.inc; };
const rnd = (x, r) => Math.round(x / (r || 2.5)) * (r || 2.5);
const loadOf = (p, i) => rnd(p.ref * (p.steps[i]?.pct || 0) / 100, p.rnd);
/* Fin de cycle : la référence monte pour que la 1re séance prenne « + kg par cycle » (107,5 -> 110), les autres suivent */
const nextRef = p => Math.round((p.ref + (p.inc || 0) * 100 / (p.steps[0]?.pct || 100)) * 100) / 100;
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
const best = ex => logs().filter(e => e.u !== 's').filter(e => norm(e.ex) === norm(ex)).reduce((m, e) => Math.max(m, e1rm(e.kg, e.reps)), 0);
const set = o => MM()?.setMany?.(o);

const EXS = ['Développé couché', 'Squat', 'Soulevé de terre', 'Développé militaire', 'Développé incliné', 'Rowing barre', 'Tractions', 'Dips', 'Hip thrust', 'Presse à cuisses', 'Fentes', 'Curl biceps', 'Extension triceps', 'Élévations latérales', 'Écarté poulie'];
/* Cycles de force (un cycle par mouvement : chacun progresse à son rythme). Les pourcentages sont ceux d'une « charge de référence » (pct % du max). */
const W4 = [{ l: 'Sem. 1 · 5+', pct: 85, reps: 5 }, { l: 'Sem. 2 · 3+', pct: 90, reps: 3 }, { l: 'Sem. 3 · 1+', pct: 95, reps: 1 }, { l: 'Sem. 4 · léger', pct: 60, reps: 5 }];
const B6 = [{ l: 'Sem. 1 · volume', pct: 70, reps: 8 }, { l: 'Sem. 2 · volume', pct: 75, reps: 6 }, { l: 'Sem. 3 · force', pct: 80, reps: 5 }, { l: 'Sem. 4 · force', pct: 85, reps: 3 }, { l: 'Sem. 5 · pic', pct: 90, reps: 2 }, { l: 'Sem. 6 · record', pct: 100, reps: 1 }];
const SP = (d) => [0, d, d * 2].flatMap((u, w) => [[6, 70], [5, 75], [4, 80], [3, 85]].map(([r, pc], k) => ({ l: `Sem. ${w + 1} · ${['6×6', '7×5', '8×4', '10×3'][k]}`, pct: pc + u, reps: r })));
const TPL = {
 v4sq: { name: 'Vagues 4 semaines · squat', ex: 'Squat', pct: 90, steps: W4, inc: 5, rnd: 2.5, perWeek: 1, up: 'cycle', info: '4 semaines : 5, 3 puis 1 rep lourde (« + » = autant que possible), puis une semaine légère. +5 kg par cycle.' },
 v4bp: { name: 'Vagues 4 semaines · développé couché', ex: 'Développé couché', pct: 90, steps: W4, inc: 2.5, rnd: 2.5, perWeek: 1, up: 'cycle', info: 'Même principe, plus lent sur le couché : +2,5 kg par cycle (ou +1,25 kg avec petits disques).' },
 v4dl: { name: 'Vagues 4 semaines · soulevé de terre', ex: 'Soulevé de terre', pct: 90, steps: W4, inc: 5, rnd: 2.5, perWeek: 1, up: 'cycle', info: 'Une seule séance lourde par semaine : il fatigue beaucoup. +5 kg par cycle.' },
 v4ohp: { name: 'Vagues 4 semaines · développé militaire', ex: 'Développé militaire', pct: 90, steps: W4, inc: 1.25, rnd: 1.25, perWeek: 1, up: 'cycle', info: 'Le mouvement le plus lent à progresser : +1,25 kg par cycle.' },
 b6sq: { name: 'Blocs 6 semaines · squat', ex: 'Squat', pct: 100, steps: B6, inc: 5, rnd: 2.5, perWeek: 1, info: '2 semaines de volume, 2 de force, 1 de pic, puis un record. Si tu le réussis, ton max monte de 5 kg.' },
 b6bp: { name: 'Blocs 6 semaines · développé couché', ex: 'Développé couché', pct: 100, steps: B6, inc: 2.5, rnd: 2.5, perWeek: 1, info: 'Même chemin vers un record au couché, +2,5 kg au max si réussi.' },
 b6dl: { name: 'Blocs 6 semaines · soulevé de terre', ex: 'Soulevé de terre', pct: 100, steps: B6, inc: 5, rnd: 2.5, perWeek: 1, info: 'Même chemin vers un record au soulevé de terre.' },
 nadc: { name: 'Nael DC Force +', ex: 'Développé couché', pct: 90, steps: W4.slice(0, 3), inc: 2.5, rnd: 2.5, perWeek: 2, up: 'cycle', info: '5+, 3+ puis 1+ au développé couché, sans séance légère. À la fin de chaque cycle, tout monte de 2,5 kg (107,5 → 110 sur le 5+).' },
 spsq: { name: 'Spécial squat 3 semaines (avancé)', ex: 'Squat', pct: 100, steps: SP(5), inc: 5, rnd: 2.5, perWeek: 4, info: '4 séances par semaine sur le squat seul, charges qui montent chaque semaine. Très dur : seulement si tu as déjà 1 an de squat régulier, et pas plus de 3 semaines.' },
 spbp: { name: 'Spécial couché 3 semaines (avancé)', ex: 'Développé couché', pct: 100, steps: SP(2.5), inc: 2.5, rnd: 1.25, perWeek: 4, info: '4 séances par semaine sur le couché seul. Échauffe bien les épaules, arrête si ça tire.' }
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
 const url = `${window.APP_URL || location.origin + location.pathname}#muscu-import=${b64({ share: 1, from: window.MX?.who?.() || '', prog: tpl })}`;
 const text = `Mon cycle de force « ${p.name} » (${p.ex}) : référence = ${p.pct} % du max, séances ${stepTxt(p)}${p.inc ? `, +${kg(p.inc)} kg par cycle réussi` : ''}. Ajoute-le dans Toque & Forme avec ton max :`;
 if (navigator.share) return navigator.share({ title: p.name, text, url }).catch(() => {});
 location.href = `sms:&body=${encodeURIComponent(text + ' ' + url)}`;
}
function vImport() {
 if (!IMP) return '';
 if (IMP.share && IMP.routine) { const pr = IMP.routine; return `<div class="card mu-imp"><div class="mx-mh"><h3>Programme partagé${IMP.from ? ` par ${esc(IMP.from)}` : ''}</h3></div>
 <p style="margin:6px 0"><b>${esc(pr.name)}</b></p><p class="mut" style="margin:0">${pr.days.map((x, k) => `${k + 1}. ${esc(x.n)}`).join('<br>')}</p>
 <div class="bar"><button data-mu="impno">Ignorer</button><button class="p" data-mu="impok">Suivre ce programme</button></div></div>`; }
 if (IMP.share && IMP.prog) { const pg = IMP.prog; return `<div class="card mu-imp"><div class="mx-mh"><h3>Cycle partagé${IMP.from ? ` par ${esc(IMP.from)}` : ''}</h3></div>
 <p style="margin:6px 0"><b>${esc(pg.name)}</b> · ${esc(pg.ex)}</p><p class="mut" style="margin:0">Référence = ${pg.pct} % de ton max · séances ${esc(stepTxt(pg))}${pg.inc ? ` · +${kg(pg.inc)} kg par cycle réussi` : ''}${(pg.acc || []).length ? ` · avec ${pg.acc.map(a => esc(a.ex)).join(', ')}` : ''}.</p>
 <div class="bar"><button data-mu="impno">Ignorer</button><button class="p" data-mu="impok">Ajouter avec mon max</button></div></div>`; } const who = window.MX?.who?.() || '', okWho = !IMP.for || norm(IMP.for) === norm(who), pg = IMP.prog;
 return `<div class="card mu-imp"><div class="mx-mh"><h3>${(IMP.logs || []).length ? 'Ajouter tes perfs' : 'Mettre à jour ton cycle'}</h3></div>
 <p style="margin:6px 0">${(IMP.logs || []).length ? (IMP.logs.length + ' perfs' + (pg ? ' et le' : '')) : 'Le'}${pg ? ` et le cycle « ${esc(pg.name)} » (référence ${kg(pg.ref)} kg, cycle ${pg.cyc})` : ''} pour <b>${esc(IMP.for || who)}</b>.</p>
 <div class="mu-il">${(IMP.logs || []).map(e => `<span>${e.reps} × ${kg(e.kg)} kg${e.l ? ` · ${esc(e.l)}` : ''}</span>`).join('')}</div>
 ${pg && !(IMP.logs || []).length ? `<p class="mut" style="margin:0">Ordre : ${pg.steps.map(s => `${esc(s.l)} (${s.reps} reps)`).join(' → ')}. Prochaine séance : ${esc(pg.steps[pg.i || 0].l)} à ${kg(loadOf(pg, pg.i || 0))} kg.</p>` : ''}
 ${okWho ? `<div class="bar"><button data-mu="impno">Ignorer</button><button class="p" data-mu="impok">${(IMP.logs || []).length ? 'Ajouter' : 'Mettre à jour'}</button></div>` : `<div class="ban w" style="margin:10px 0 0">Ce lien est pour ${esc(IMP.for)} et le profil ouvert est ${esc(who)}. <button class="s" data-lm="who" style="margin-top:8px">Changer de profil</button></div>`}</div>`;
}
/* programme reçu par un lien : les champs affichés tels quels redeviennent des nombres ou du texte sans balises */
function propre(p) { const r = structuredClone(p), sain = v => String(v).replace(/[<>"'&`]/g, '').slice(0, 40);
 (r.days || []).forEach(d => (d.ex || []).forEach(x => { for (const f of ['s', 'r', 'lo', 'hi', 'inc']) if (f in x) x[f] = Number(x[f]) || 0; if (x.d) x.d = sain(x.d); }));
 for (const f of ['n', 'dur']) if (typeof r[f] === 'string') r[f] = sain(r[f]);
 return r; }
function doImport() {
 if (IMP.share && IMP.routine) { const pr = IMP.routine; impDone(); if (RTN() && !confirm('Remplacer ton programme actuel ? Tes perfs restent dans l’historique.')) return MM()?.rerender?.(); set({ [`mxr.${me()}`]: { ...propre(pr), id: uid(), i: 0, created: new Date().toISOString() } }); toast('Programme ajouté'); return; }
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

/* ---------- Programmes prêts (débutants) : PPL, haut/bas, full body, bas du corps ciblé ----------
   mxr.<profil> = { id, name, g, n, days:[{n, ex:[{ex, s, lo, hi, inc, u?, r}]}], i, undo }
   Double progression : quand toutes les séries atteignent le haut de la fourchette, on monte la charge. */
const X = (ex, s, lo, hi, inc, r = 90, u) => ({ ex, s, lo, hi, inc, r, ...(u ? { u } : {}) });
const EXL = {
 bench: X('Développé couché', 4, 6, 10, 2.5, 150), inclDb: X('Développé incliné haltères', 3, 8, 12, 2, 120), ohpDb: X('Développé militaire haltères', 3, 8, 12, 2, 120),
 ohp: X('Développé militaire barre', 4, 6, 10, 2.5, 150), benchDb: X('Développé couché haltères', 3, 8, 12, 2, 120), fly: X('Écarté poulie', 3, 12, 15, 2.5, 60),
 lat: X('Élévations latérales', 3, 12, 15, 1, 60), tri: X('Extension triceps corde', 3, 10, 15, 2.5, 60),
 pull: X('Tirage vertical', 4, 8, 12, 2.5, 120), pullC: X('Tirage vertical prise serrée', 3, 10, 12, 2.5, 90), rowC: X('Rowing assis poulie', 3, 8, 12, 2.5, 90),
 rowDb: X('Rowing haltère', 3, 8, 12, 2, 90), row: X('Rowing barre', 4, 6, 10, 2.5, 150), face: X('Face pull', 3, 12, 15, 2.5, 60), rear: X('Oiseau haltères', 3, 12, 15, 1, 60),
 curl: X('Curl biceps haltères', 3, 10, 12, 1, 60), ham: X('Curl marteau', 3, 10, 12, 1, 60),
 squat: X('Squat', 4, 6, 10, 2.5, 180), rdl: X('Soulevé de terre roumain', 3, 8, 10, 2.5, 150), press: X('Presse à cuisses', 3, 10, 12, 5, 120),
 lcurl: X('Leg curl', 3, 10, 15, 2.5, 60), lext: X('Leg extension', 3, 12, 15, 2.5, 60), calf: X('Mollets debout', 3, 12, 15, 5, 60), lunge: X('Fentes haltères', 3, 10, 12, 2, 90),
 hip: X('Hip thrust', 4, 8, 12, 5, 120), plank: X('Gainage', 3, 30, 60, 0, 60, 's'),
 gob: X('Squat gobelet', 4, 8, 12, 2, 120), rdlDb: X('Soulevé de terre roumain haltères', 3, 8, 12, 2, 120), bulg: X('Fentes bulgares', 3, 8, 12, 1, 90),
 abd: X('Abduction machine', 3, 12, 20, 2.5, 60), walk: X('Fentes marchées haltères', 3, 10, 12, 1, 90), bridge: X('Pont fessier', 3, 12, 15, 5, 60),
 kick: X('Kickback fessier poulie', 3, 12, 15, 1, 60), step: X('Step-up haltères', 3, 10, 12, 1, 90), pressU: X('Presse à cuisses unilatérale', 3, 10, 12, 2.5, 90),
 crunch: X('Crunch', 3, 12, 20, 0, 45)
};
const dy = (n, ...k) => ({ n, ex: k.map(x => typeof x === 'string' ? { ...EXL[x] } : x) });
const set2 = (x, s, lo, hi) => ({ ...EXL[x], s, lo, hi });
const DAYS = {
 push: dy('Poussée · pecs, épaules, triceps', 'bench', 'inclDb', 'ohpDb', 'lat', 'tri'),
 pull: dy('Tirage · dos, biceps', 'pull', 'rowC', 'rowDb', 'face', 'curl'),
 legs: dy('Jambes · cuisses, fessiers', 'squat', 'rdl', 'press', 'lcurl', 'calf'),
 pushB: dy('Poussée B · épaules, pecs', 'ohp', 'benchDb', 'fly', 'lat', 'tri'),
 pullB: dy('Tirage B · dos, biceps', 'row', 'pullC', 'rear', 'ham', 'face'),
 legsB: dy('Jambes B · cuisses, gainage', set2('press', 4, 8, 12), 'lunge', 'lext', 'lcurl', 'plank'),
 upA: dy('Haut du corps A', 'bench', 'row', 'ohpDb', set2('pull', 3, 8, 12), set2('curl', 2, 10, 12), set2('tri', 2, 10, 15)),
 upB: dy('Haut du corps B', 'inclDb', set2('pull', 3, 8, 12), set2('rowC', 3, 10, 12), 'lat', set2('ham', 2, 10, 12), set2('tri', 2, 10, 15)),
 lowA: dy('Bas du corps A', 'squat', 'rdl', 'lcurl', 'calf', 'plank'),
 lowB: dy('Bas du corps B', set2('press', 4, 8, 12), set2('hip', 3, 8, 12), 'lunge', 'lext', 'calf'),
 fullA: dy('Corps entier A', set2('squat', 3, 6, 10), set2('bench', 3, 6, 10), set2('pull', 3, 8, 12), set2('lat', 2, 12, 15), 'plank'),
 fullB: dy('Corps entier B', 'rdl', 'ohpDb', 'rowDb', set2('press', 2, 10, 12), set2('curl', 2, 10, 12)),
 fGlute: dy('Bas du corps · fessiers, ischios', 'hip', 'rdlDb', 'bulg', 'lcurl', 'abd'),
 fQuad: dy('Bas du corps · cuisses, fessiers', 'gob', set2('press', 3, 10, 15), 'walk', 'lext', 'calf'),
 fFess: dy('Fessiers + abdos', 'bridge', 'kick', 'step', set2('abd', 3, 15, 20), set2('plank', 3, 30, 45)),
 fUni: dy('Bas du corps · unilatéral', set2('bulg', 4, 8, 12), 'pressU', set2('hip', 3, 10, 12), 'lcurl', 'abd'),
 fUp: dy('Haut du corps A · dos, épaules', set2('pull', 3, 10, 12), set2('benchDb', 3, 8, 12), set2('rowC', 3, 10, 12), 'lat', set2('tri', 2, 12, 15), 'crunch'),
 fUp2: dy('Haut du corps B · bras, dos, gainage', set2('rowDb', 3, 10, 12), set2('ohpDb', 3, 10, 12), set2('pullC', 3, 10, 12), 'face', set2('curl', 2, 10, 12), set2('plank', 3, 30, 45))
};
const PROGS = {
 h: { 2: ['Corps entier', 'fullA', 'fullB'], 3: ['Poussée, tirage, jambes', 'push', 'pull', 'legs'], 4: ['Haut / Bas', 'upA', 'lowA', 'upB', 'lowB'], 5: ['Poussée, tirage, jambes + haut / bas', 'push', 'pull', 'legs', 'upB', 'lowB'], 6: ['Poussée, tirage, jambes × 2', 'push', 'pull', 'legs', 'pushB', 'pullB', 'legsB'] },
 f: { 2: ['Fessiers + haut du corps', 'fGlute', 'fUp'], 3: ['Fessiers, cuisses + haut du corps', 'fGlute', 'fUp', 'fQuad'], 4: ['Fessiers + haut du corps, 2 fois', 'fGlute', 'fUp', 'fQuad', 'fUp2'], 5: ['Fessiers + haut du corps, 2 fois', 'fGlute', 'fUp', 'fQuad', 'fUp2', 'fFess'] }
};
/* Variantes à la maison : haltères + élastique, ou sans matériel (poids du corps, progression en reps ou en temps) */
const Y = (ex, s, lo, hi, inc = 0, r = 60, u) => X(ex, s, lo, hi, inc, r, u);
const HOME = {
 H: {
  push: dy('Poussée · pecs, épaules, triceps', Y('Pompes', 3, 8, 15, 0, 90), Y('Développé couché haltères au sol', 3, 8, 12, 2, 90), Y('Développé militaire haltères', 3, 8, 12, 2, 90), Y('Élévations latérales', 3, 12, 15, 1), Y('Extension triceps haltère', 3, 10, 15, 1)),
  pull: dy('Tirage · dos, biceps', Y('Rowing haltère', 4, 8, 12, 2, 90), Y('Tirage élastique', 3, 12, 15), Y('Oiseau haltères', 3, 12, 15, 1), Y('Curl biceps haltères', 3, 10, 12, 1), Y('Curl marteau', 2, 10, 12, 1)),
  legs: dy('Jambes · cuisses, fessiers', Y('Squat gobelet', 4, 8, 12, 2, 90), Y('Soulevé de terre roumain haltères', 3, 8, 12, 2, 90), Y('Fentes bulgares', 3, 8, 12, 1, 90), Y('Hip thrust haltère', 3, 10, 15, 2), Y('Mollets une jambe', 3, 12, 20)),
  up: dy('Haut du corps', Y('Pompes', 3, 8, 15, 0, 90), Y('Rowing haltère', 3, 8, 12, 2, 90), Y('Développé militaire haltères', 3, 8, 12, 2, 90), Y('Tirage élastique', 3, 12, 15), Y('Curl biceps haltères', 2, 10, 12, 1), Y('Extension triceps haltère', 2, 10, 15, 1)),
  low: dy('Bas du corps', Y('Squat gobelet', 4, 8, 12, 2, 90), Y('Soulevé de terre roumain haltères', 3, 8, 12, 2, 90), Y('Fentes arrière haltères', 3, 10, 12, 1), Y('Mollets une jambe', 3, 12, 20), Y('Gainage', 3, 30, 60, 0, 45, 's')),
  fGlute: dy('Bas du corps · fessiers, ischios', Y('Hip thrust haltère', 4, 10, 15, 2, 90), Y('Soulevé de terre roumain haltères', 3, 10, 12, 2, 90), Y('Fentes bulgares', 3, 8, 12, 1), Y('Abduction élastique', 3, 15, 25, 0, 45), Y('Kickback élastique', 3, 15, 20, 0, 45)),
  fUp: dy('Haut du corps', Y('Pompes sur les genoux', 3, 8, 15), Y('Rowing haltère', 3, 10, 12, 1), Y('Développé militaire haltères', 3, 10, 12, 1), Y('Élévations latérales', 3, 12, 15, 0.5, 45), Y('Gainage', 3, 30, 45, 0, 45, 's')),
  fUp2: dy('Haut du corps B · bras, dos, gainage', Y('Rowing haltère', 3, 10, 12, 1), Y('Développé couché haltères au sol', 3, 10, 12, 1), Y('Tirage élastique', 3, 12, 15), Y('Curl biceps haltères', 2, 10, 12, 1), Y('Extension triceps haltère', 2, 10, 15, 1), Y('Gainage latéral', 3, 20, 40, 0, 45, 's')),
  fQuad: dy('Bas du corps · cuisses, fessiers', Y('Squat gobelet', 4, 10, 15, 2, 90), Y('Fentes arrière haltères', 3, 10, 12, 1), Y('Step-up sur chaise', 3, 10, 12, 1), Y('Squat sumo haltère', 3, 12, 15, 2), Y('Chaise contre le mur', 3, 30, 60, 0, 45, 's')),
  fFess: dy('Fessiers + abdos', Y('Pont fessier élastique', 4, 15, 20, 0, 45), Y('Clamshell élastique', 3, 15, 20, 0, 30), Y('Donkey kick élastique', 3, 15, 20, 0, 30), Y('Crunch', 3, 15, 20, 0, 30), Y('Gainage', 3, 30, 45, 0, 30, 's')),
  fUni: dy('Bas du corps · unilatéral', Y('Fentes bulgares', 4, 8, 12, 1, 90), Y('Soulevé de terre roumain une jambe', 3, 8, 12, 1), Y('Pont fessier une jambe', 3, 10, 15), Y('Fentes latérales', 3, 10, 12, 1), Y('Abduction élastique', 3, 15, 25, 0, 45))
 },
 P: {
  push: dy('Poussée · pecs, épaules, triceps', Y('Pompes', 4, 8, 20, 0, 90), Y('Pompes pieds surélevés', 3, 6, 15, 0, 90), Y('Pompes piquées (pike)', 3, 6, 12), Y('Dips sur chaise', 3, 8, 15), Y('Gainage', 3, 30, 60, 0, 45, 's')),
  pull: dy('Tirage · dos, biceps', Y('Rowing inversé sous une table', 4, 6, 15, 0, 90), Y('Superman', 3, 12, 20, 0, 45), Y('Y-T-W au sol', 3, 8, 12, 0, 45), Y('Curl serviette (isométrique)', 3, 20, 40, 0, 45, 's'), Y('Gainage latéral', 3, 20, 45, 0, 45, 's')),
  legs: dy('Jambes · cuisses, fessiers', Y('Squat', 4, 15, 25, 0, 60), Y('Fentes bulgares (chaise)', 3, 10, 15), Y('Pont fessier une jambe', 3, 10, 15), Y('Mollets une jambe', 3, 15, 25, 0, 45), Y('Chaise contre le mur', 3, 30, 60, 0, 45, 's')),
  up: dy('Haut du corps', Y('Pompes', 4, 8, 20, 0, 90), Y('Rowing inversé sous une table', 4, 6, 15, 0, 90), Y('Pompes piquées (pike)', 3, 6, 12), Y('Dips sur chaise', 3, 8, 15), Y('Superman', 3, 12, 20, 0, 45)),
  low: dy('Bas du corps', Y('Squat', 4, 15, 25), Y('Fentes arrière', 3, 10, 15), Y('Pont fessier une jambe', 3, 10, 15), Y('Mollets une jambe', 3, 15, 25, 0, 45), Y('Gainage', 3, 30, 60, 0, 45, 's')),
  fGlute: dy('Bas du corps · fessiers, ischios', Y('Pont fessier', 4, 15, 25, 0, 45), Y('Pont fessier une jambe', 3, 10, 15, 0, 45), Y('Donkey kick', 3, 15, 20, 0, 30), Y('Fire hydrant', 3, 15, 20, 0, 30), Y('Fentes arrière', 3, 10, 15)),
  fUp: dy('Haut du corps', Y('Pompes sur les genoux', 3, 8, 15), Y('Dips sur chaise', 3, 8, 12), Y('Superman', 3, 12, 15, 0, 45), Y('Mountain climbers', 3, 20, 40, 0, 30, 's'), Y('Gainage', 3, 30, 45, 0, 30, 's')),
  fUp2: dy('Haut du corps B · bras, dos, gainage', Y('Rowing inversé sous une table', 3, 6, 12, 0, 90), Y('Pompes sur les genoux', 3, 8, 15), Y('Y-T-W au sol', 3, 8, 12, 0, 45), Y('Curl serviette (isométrique)', 3, 20, 40, 0, 45, 's'), Y('Gainage latéral', 3, 20, 40, 0, 45, 's')),
  fQuad: dy('Bas du corps · cuisses, fessiers', Y('Squat', 4, 15, 25), Y('Squat sumo pulsé', 3, 15, 20, 0, 45), Y('Fentes marchées', 3, 10, 15), Y('Chaise contre le mur', 3, 30, 60, 0, 45, 's'), Y('Squat sauté', 3, 8, 15, 0, 60)),
  fFess: dy('Fessiers + abdos', Y('Clamshell', 3, 15, 25, 0, 30), Y('Donkey kick', 3, 15, 20, 0, 30), Y('Pont fessier', 3, 20, 30, 0, 30), Y('Crunch', 3, 15, 20, 0, 30), Y('Gainage', 3, 30, 45, 0, 30, 's')),
  fUni: dy('Bas du corps · unilatéral', Y('Fentes bulgares (chaise)', 4, 10, 15), Y('Step-up sur chaise', 3, 12, 15), Y('Pont fessier une jambe', 3, 12, 15, 0, 45), Y('Fentes latérales', 3, 10, 15), Y('Fire hydrant', 3, 15, 20, 0, 30))
 }
};
const PROGS_HOME = {
 h: { 2: ['Haut / Bas', 'up', 'low'], 3: ['Poussée, tirage, jambes', 'push', 'pull', 'legs'], 4: ['Haut / Bas', 'up', 'low', 'up', 'low'], 5: ['Poussée, tirage, jambes + haut / bas', 'push', 'pull', 'legs', 'up', 'low'], 6: ['Poussée, tirage, jambes × 2', 'push', 'pull', 'legs', 'push', 'pull', 'legs'] },
};
const EQ = { salle: 'en salle', H: 'maison · haltères + élastique', P: 'maison · sans matériel' };
const build = (g, n, eq = 'salle') => { const home = eq !== 'salle', [nm, ...k] = (home && g === 'h' ? PROGS_HOME : PROGS)[g][n], src = home ? HOME[eq] : DAYS;
 return { name: `${nm} · ${n} séances/sem.${home ? ' · ' + (eq === 'P' ? 'sans matériel' : 'maison') : ''}`, g, n, eq, days: k.map(x => structuredClone(src[x])) }; };
let PK = { g: 'h', n: 3, eq: 'salle', open: false, sid: null, more: false, intense: false };
const RTN = () => S().mxr?.[me()] || null;
const tgtOf = x => x.d ? `${x.s > 1 ? `${x.s} × ` : ''}${x.d}` : x.u === 's' && x.lo >= 300 && x.lo === x.hi && x.s === 1 ? `${x.lo / 60} min` : `${x.s} × ${x.lo}-${x.hi}${x.u === 's' ? ' s' : ''}`;
function lastRt(ex, k, f) { return logs().find(e => !e.lg && norm(e.ex) === norm(ex) && e.rs?.length && (k ? e.k === k : !e.k) && (!f || f(e))) || null; }
/* « Paliers » : le même mouvement est lourd (5 × 3) un jour et moyen (3 × 10) un autre. Chaque créneau ne relit que ses propres séances,
   sinon la charge du 5 × 3 serait proposée pour les 10 reps. Séance libre ou d’un autre programme : on juge aux reps faites. */
function creneau(x, e) {
 const r = RTN(), v = r?.days?.flatMap(d => d.ex.filter(y => norm(y.ex) === norm(x.ex)).map(y => [d, y])); if (!v?.some(([, y]) => y.t1)) return true;
 const p = e.rt === r.id && v.find(([d]) => d.n === e.day); return !!x.t1 === (p ? !!p[1].t1 : Math.max(...e.rs) <= 6);
}
const lastSl = x => lastRt(x.ex, x.k, e => creneau(x, e));
/* Programmes de force : un même mouvement a plusieurs types de séance (volume, léger, record...). La première séance du programme
   où il apparaît sert de départ : les autres types en découlent (léger = 80 %, record = 110 %...). Changer la charge de départ
   (tapée dans la séance, ou validée) recalcule donc toutes les autres. r.base.<mouvement> = { kg, at } = dernière charge de départ tapée. */
const KR = { vol: 1, leg: 0.8, rec: 1.1, lourd: 1, moyen: 0.85, leger: 0.7 };
const KN = { vol: 'volume', leg: 'léger', rec: 'record', lourd: 'lourd', moyen: 'moyen', leger: 'léger' };
const nkey = ex => norm(ex).replace(/[.\s]+/g, '_');
function refOf(ex, r = RTN()) {
 if (!r?.days) return null; let d0 = -1, x0 = null;
 r.days.some((d, i) => { const x = d.ex.find(y => norm(y.ex) === norm(ex) && y.k); if (x) { d0 = i; x0 = x; } return !!x; });
 return x0 && KR[x0.k] ? { k: x0.k, day: d0, n: plain(r.days[d0].n).split(' · ')[0] } : null;
}
function startKg(ex, r = RTN()) {
 const R = refOf(ex, r); if (!R) return null; const l = lastRt(ex, R.k), b = r.base?.[nkey(ex)];
 const lt = l ? `${l.d}T${l.t || '00:00'}` : '';
 if (b && b.kg && b.at > lt) return { ...R, kg: b.kg };
 return num(l?.kg) ? { ...R, kg: num(l.kg) } : null;
}
function derived(x) {
 if (!x.k || !KR[x.k] || !x.inc) return null; const S0 = startKg(x.ex); if (!S0 || S0.k === x.k) return null;
 return { kg: rnd(S0.kg * KR[x.k] / KR[S0.k], INC(x) || 2.5), from: S0 };
}
function advice(x, own) {
 const a = conseil(x, own); if (x.d || !leger(RTN())) return a;
 return { kg: num(a.kg) ? Math.round(num(a.kg) * 0.9 * 2) / 2 : a.kg, txt: 'Semaine légère : reste loin de tes limites.' };
}
const horo = e => `${e.d}T${e.t || '00:00'}`;
/* Trois séances de suite sans progrès sur un exercice chargé */
function bloque(x) {
 if (!x.inc || x.d || x.u === 's' || x.k || x.t1) return false; const calme = RTN()?.calme?.[nkey(x.ex)] || '', par = new Map();
 logs().forEach(e => { if (!e.lg && !e.lw && !e.k && e.kg && e.rs?.length && norm(e.ex) === norm(x.ex) && horo(e) > calme && !par.has(e.d)) par.set(e.d, e.kg * (1 + Math.max(...e.rs) / 30)); });
 const [c, b, a] = [...par.values()]; return !!a && b <= a && c <= a;
}
function conseil(x, own) {
 if (x.d) { const l = lastRt(x.ex); return l ? { kg: l.kg || '', txt: `Dernière fois : ${l.rs.join(', ')} s${l.kg ? ` avec ${kg(l.kg)} kg` : ''}.` } : { kg: '', txt: 'Lance ton chrono et note ton temps en secondes.' }; }
 const dv = !own && derived(x); if (dv) { const l0 = lastRt(x.ex, x.k);
  return { kg: dv.kg, txt: `${l0 ? `Dernière fois : ${l0.rs.join(', ')}${l0.kg ? ` à ${kg(l0.kg)} kg` : ''}. ` : ''}Calculé depuis ${dv.from.n} (${kg(dv.from.kg)} kg) : ${Math.round(KR[x.k] / KR[dv.from.k] * 100)} %.` }; }
 if (!own && x.k && x.inc) { const r = RTN(), R = refOf(x.ex, r), b = r?.base?.[nkey(x.ex)], l1 = lastRt(x.ex, x.k);
  if (R && R.k === x.k && b && b.kg && b.at > (l1 ? `${l1.d}T${l1.t || '00:00'}` : '')) return { kg: b.kg, txt: `Charge de départ : ${kg(b.kg)} kg. Les autres séances suivent.` }; }
 const bs = !own && RTN()?.bas?.[nkey(x.ex)];
 if (bs && !logs().some(e => norm(e.ex) === norm(x.ex) && horo(e) > bs.at)) return { kg: bs.kg, txt: `On repart à ${kg(bs.kg)} kg (10 % de moins), puis tu remontes.` };
 const l = lastSl(x); if (!l) { const d = x.inc && S().mxp?.[me()]?.dep?.[nkey(x.ex)]; /* charge de départ donnée au questionnaire */
  return d ? { kg: d, txt: `Charge de départ : ${kg(d)} kg. Ajuste si c’est trop lourd ou trop léger.` } : { kg: '', txt: '', first: 1 }; }
 const top = l.rs.length >= x.s && l.rs.every(r => r >= x.hi), low = l.rs.some(r => r < x.lo);
 const base = `Dernière fois : ${l.rs.join(', ')}${x.u === 's' ? ' s' : ''}${l.kg ? ` à ${kg(l.kg)} kg` : ''}.`;
 if (top && x.inc && l.kg && l.ef === 1 && 2 * INC(x) <= l.kg * 0.05) return { kg: Math.round((l.kg + 2 * INC(x)) * 100) / 100, txt: `${base} Tout au max et facile : monte à ${kg(l.kg + 2 * INC(x))} kg.`, up: 1 };
 if (l.ef === 3 && l.kg && !low) return { kg: l.kg, txt: `${base} C’était très dur : garde la charge.` };
 if (top && x.inc && l.kg) return { kg: Math.round((l.kg + INC(x)) * 100) / 100, txt: `${base} Tout au max : monte à ${kg(l.kg + INC(x))} kg.`, up: 1 };
 if (top && !x.inc) return { kg: l.kg || '', txt: `${base} Tout au max : ajoute des reps ou ralentis la descente.` };
 if (low && x.t1 && l.kg) return { kg: l.kg, txt: `${base} Bloqué : garde la charge et fais plus de séries plus courtes (6 × 2, puis 10 × 1). Quand ça repasse, reviens à 5 × 3 avec +${kg(INC(x))} kg.` };
 if (low && l.kg && l.kg - INC(x) > 0 && l.rs.every(r => r < x.lo)) return { kg: l.kg, txt: `${base} Trop dur : garde la charge, ou baisse à ${kg(l.kg - INC(x))} kg.` };
 return { kg: l.kg || '', txt: `${base} Garde la charge et gagne des reps.` };
}

/* ---------- Semaine plus légère : proposée quand les performances baissent, jamais à date fixe ---------- */
const plusJours = n => { const d = new Date(`${today()}T12:00`); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const leger = r => !!(r?.leger && today() <= r.leger) || blocLeger(r);
/* Blocs de 5 semaines : 4 semaines qui montent (reps en réserve 3, 2, 1, puis dernière série à fond), la 5e est légère.
   Programmes muscle, poids et tonus seulement ; la semaine 1 part de la première séance validée (r.bloc), et une pause de 2 semaines fait repartir à 1. */
const BLOC_SID = ['corps3', 'hautbas', 'muscle5', 'masse', 'gras', 'fess', 'hbc'];
/* Programme suivant : après 2 blocs (10 semaines), la marche d'après. Les charges suivent toutes seules, elles sont rangées par exercice. */
function suivant(r) {
 if (!r?.bloc || r.perso || r.fixe) return null;
 const n = +r.n, s = r.sid === 'corps3' ? (n < 3 ? ['corps3', 3] : ['hautbas', 4]) : r.sid === 'hautbas' ? (n < 4 ? ['hautbas', 4] : ['masse', 5]) : r.sid === 'masse' && n < 6 ? ['masse', 6] : null;
 if (!s) return null;
 const depuis = r.suite > r.bloc ? r.suite : r.bloc;
 if (new Date(`${today()}T12:00`) - new Date(`${depuis}T12:00`) < 70 * 864e5 || new Set(logs().filter(e => e.rt === r.id).map(e => e.d)).size < 12) return null;
 return { sid: s[0], n: s[1] };
}
function carteSuite(r) {
 const s = suivant(r); if (!s) return '';
 return `<div class="ban mu-suite"><b>2 blocs terminés : prêt pour la suite ?</b> Programme suivant : ${esc(SIMPLE[s.sid].n)}, ${s.n} séances par semaine. Tes charges suivent. <span class="mu-legerb"><button class="s" data-mu="suite" data-v="${s.sid}" data-n="${s.n}">Voir le programme</button><button class="s" data-mu="suitenon">Garder celui-ci</button></span></div>`;
}
const blocOK = r => !!r && !r.perso && !r.fixe && !r.pk && (r.sid ? BLOC_SID.includes(r.sid) : ['muscle', 'perte', 'tonif', 'course'].includes(r.goal));
function semBloc(r) {
 if (!blocOK(r) || !r.bloc) return 1;
 const last = logs().find(e => e.rt === r.id); if (last && last.d < plusJours(-14)) return 1;
 return Math.floor(Math.max(0, Math.round((new Date(`${today()}T12:00`) - new Date(`${r.bloc}T12:00`)) / 864e5)) / 7) % 5 + 1;
}
function blocLeger(r) { return !!r?.bloc && semBloc(r) === 5; }
const RESERVE = ['', 'Garde 3 reps en réserve à chaque série.', 'Garde 2 reps en réserve à chaque série.', 'Garde 1 rep en réserve à chaque série.', 'Dernière série à fond, en restant propre. Sans barres de sécurité ni pareur, garde 1 rep en réserve au squat et aux développés à la barre.', 'Semaine légère : moitié moins de séries et 10 % plus léger.'];
function carteBloc(r) {
 if (!blocOK(r) || !DAY(r).ex.some(x => Object.keys(volOf(x.ex)).length)) return ''; const n = semBloc(r);
 return `<div class="mu-bloc${n === 5 ? ' leg' : ''}"><b>Semaine ${n} sur 5</b><span>${RESERVE[n]}</span>${n >= 4 && !rdraft(r).ex.some(q => q.rs.some(v => num(v))) ? '<button class="s" data-mu="blocdec">Décaler la semaine légère</button>' : ''}</div>`;
}
/* Exercices du programme en baisse deux fois de suite (plus de 3 % à chaque fois). Charge : maximum estimé ; sans charge : total des reps. */
function enBaisse(r) {
 if (!r?.days) return [];
 const noms = [...new Set(r.days.flatMap(d => d.ex.filter(x => !x.d && x.u !== 's').map(x => r.doux?.[x.ex] || x.ex)))], L = logs(), limite = plusJours(-35);
 return noms.filter(n => { const par = new Map(); L.forEach(e => { if (e.lg || e.lw || e.k || e.d <= (r.legerVu || '') || e.d < limite || norm(e.ex) !== norm(n) || !e.rs?.length || par.has(e.d)) return;
   par.set(e.d, e.kg ? { kg: 1, v: e.kg * (1 + Math.max(...e.rs) / 30) } : { kg: 0, v: e.rs.reduce((a, b) => a + b, 0) }); });
  const [c, b, a] = [...par.values()]; return !!a && a.kg === b.kg && b.kg === c.kg && b.v < a.v * 0.97 && c.v < b.v * 0.97; });
}
function carteLeger(r) {
 if (blocLeger(r)) return '';
 if (leger(r)) return `<div class="ban mu-leger">Semaine plus légère jusqu’au ${new Date(`${r.leger}T12:00`).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}. <button class="s" data-mu="legerstop">Revenir à la normale</button></div>`;
 const b = enBaisse(r); if (b.length < 2) return '';
 return `<div class="ban mu-leger"><b>Tes performances baissent</b> sur ${b.slice(0, 2).map(n => esc(nm(n))).join(' et ')}. Une semaine plus légère aide souvent à récupérer. <span class="mu-legerb"><button class="s" data-mu="legeroui">Alléger 7 jours</button><button class="s" data-mu="legernon">Non merci</button></span></div>`;
}

/* ---------- Durée de séance : complète, 45, 30 min, ou 20 min intense (circuit) ---------- */
const DURS = [['full', 'Complète'], [45, '45 min'], [30, '30 min'], ['20i', '20 min']];
const setSec = x => (x.u === 's' ? x.hi : 35);
const estSec = ex => ex.reduce((t, x) => t + x.s * (setSec(x) + x.r), 0);
/* Versions de séance : même muscles, autres exercices (B, C). Charge de départ remise à zéro pour l'exercice changé. */
const VALT = {
 'Développé couché': [['Développé couché haltères', 2], ['Développé incliné barre', 2.5], ['Pompes', 0]], 'Développé couché haltères': [['Développé incliné haltères', 2], ['Pompes', 0]], 'Développé incliné haltères': [['Développé couché haltères', 2], ['Pompes pieds surélevés', 0]],
 'Développé militaire barre': [['Développé militaire haltères', 2], ['Pompes piquées (pike)', 0]], 'Développé militaire haltères': [['Développé Arnold', 2], ['Développé militaire barre', 2.5], ['Pompes piquées (pike)', 0]],
 'Écarté poulie': [['Pec deck (butterfly)', 2.5], ['Écarté haltères', 1], ['Développé incliné haltères', 2], ['Pompes', 0]], 'Élévations latérales': [['Élévations latérales poulie', 1], ['Face pull', 2.5], ['Oiseau haltères', 1]], 'Extension triceps corde': [['Barre au front', 2.5], ['Extension triceps barre poulie', 2.5], ['Extension triceps haltère', 1], ['Dips sur chaise', 0]],
 'Tirage vertical': [['Tirage vertical prise serrée', 2.5], ['Tirage élastique', 0]], 'Tirage vertical prise serrée': [['Pull-over poulie', 2.5], ['Tirage vertical', 2.5], ['Rowing inversé sous une table', 0]],
 'Rowing assis poulie': [['Rowing haltère', 2], ['Rowing barre', 2.5]], 'Rowing haltère': [['Rowing assis poulie', 2.5], ['Rowing inversé sous une table', 0]], 'Rowing barre': [['Rowing haltère', 2], ['Rowing assis poulie', 2.5]],
 'Face pull': [['Oiseau haltères', 1], ['Y-T-W au sol', 0]], 'Oiseau haltères': [['Face pull', 2.5], ['Y-T-W au sol', 0]], 'Curl biceps haltères': [['Curl marteau', 1], ['Curl pupitre', 2.5], ['Curl poulie', 2.5], ['Curl serviette (isométrique)', 0]], 'Curl marteau': [['Curl biceps haltères', 1], ['Tirage élastique', 0]],
 'Squat': [['Squat gobelet', 2], ['Presse à cuisses', 5], ['Squat pause', 0], ['Squat sauté', 0]], 'Squat gobelet': [['Squat sumo haltère', 2], ['Presse à cuisses', 5]], 'Presse à cuisses': [['Hack squat', 5], ['Squat gobelet', 2], ['Fentes haltères', 2]],
 'Soulevé de terre roumain': [['Soulevé de terre roumain haltères', 2], ['Leg curl', 2.5]], 'Soulevé de terre roumain haltères': [['Soulevé de terre roumain une jambe', 1], ['Pont fessier une jambe', 0]],
 'Leg curl': [['Leg curl assis', 2.5], ['Soulevé de terre roumain haltères', 2], ['Pont fessier une jambe', 0]], 'Leg extension': [['Step-up haltères', 1], ['Chaise contre le mur', 0]], 'Mollets debout': [['Mollets une jambe', 0]],
 'Fentes haltères': [['Fentes arrière haltères', 1], ['Step-up haltères', 1]], 'Fentes bulgares': [['Fentes arrière haltères', 1], ['Step-up haltères', 1]], 'Fentes marchées haltères': [['Fentes latérales', 1], ['Fentes bulgares', 1]],
 'Hip thrust': [['Pont fessier', 5], ['Hip thrust haltère', 2]], 'Pont fessier': [['Hip thrust', 5], ['Pont fessier une jambe', 0]], 'Abduction machine': [['Abduction élastique', 0], ['Fire hydrant', 0]],
 'Kickback fessier poulie': [['Donkey kick élastique', 0], ['Kickback élastique', 0]], 'Step-up haltères': [['Fentes arrière haltères', 1], ['Fentes bulgares', 1]], 'Presse à cuisses unilatérale': [['Fentes bulgares', 1], ['Step-up haltères', 1]],
 'Gainage': [['Gainage latéral', 0], ['Gainage épaules touchées', 0], ['Mountain climbers', 0]], 'Crunch': [['Relevé de jambes', 0], ['Superman', 0]],
 'Pompes': [['Pompes larges', 0], ['Pompes pieds surélevés', 0], ['Pompes diamant', 0], ['Développé couché haltères au sol', 2]], 'Pompes sur les genoux': [['Pompes', 0], ['Développé couché haltères au sol', 1]], 'Dips sur chaise': [['Extension triceps haltère', 1], ['Pompes sur les genoux', 0]],
 'Rowing inversé sous une table': [['Rowing haltère', 2], ['Superman', 0]], 'Superman': [['Y-T-W au sol', 0], ['Gainage', 0]], 'Fentes arrière': [['Fentes avant', 0], ['Fentes marchées', 0], ['Step-up sur chaise', 0]], 'Fentes arrière haltères': [['Fentes marchées haltères', 1], ['Step-up haltères', 1]],
 'Donkey kick': [['Fire hydrant', 0], ['Pont fessier une jambe', 0]], 'Fire hydrant': [['Clamshell', 0], ['Donkey kick', 0]], 'Clamshell': [['Fire hydrant', 0], ['Pont fessier', 0]], 'Clamshell élastique': [['Abduction élastique', 0], ['Fire hydrant', 0]],
 'Abduction élastique': [['Clamshell élastique', 0], ['Fentes latérales', 0]], 'Kickback élastique': [['Donkey kick élastique', 0], ['Pont fessier une jambe', 0]], 'Pont fessier élastique': [['Pont fessier une jambe', 0], ['Hip thrust haltère', 2]],
 'Squat sumo haltère': [['Squat gobelet', 2], ['Fentes latérales', 1]], 'Squat sumo pulsé': [['Squat sauté', 0], ['Chaise contre le mur', 0]], 'Chaise contre le mur': [['Squat sumo pulsé', 0], ['Fentes arrière', 0]],
 'Step-up sur chaise': [['Fentes bulgares (chaise)', 0], ['Fentes arrière', 0]], 'Fentes bulgares (chaise)': [['Step-up sur chaise', 0], ['Fentes marchées', 0]], 'Pompes piquées (pike)': [['Pompes pieds surélevés', 0], ['Développé militaire haltères', 2]],
 'Développé incliné barre': [['Développé incliné haltères', 2], ['Développé couché haltères', 2]], 'Développé Arnold': [['Développé militaire haltères', 2], ['Élévations latérales', 1]],
 'Rowing deux haltères buste penché': [['Rowing haltère', 2], ['Rowing assis poulie', 2.5]], 'Curl barre': [['Curl biceps haltères', 1], ['Curl marteau', 1]],
 'Pompes diamant': [['Dips sur chaise', 0], ['Pompes sur les genoux', 0]], 'Pompes larges': [['Pompes', 0], ['Pompes pieds surélevés', 0]], 'Fentes avant': [['Fentes arrière', 0], ['Step-up sur chaise', 0]],
 'Gainage épaules touchées': [['Gainage', 0], ['Mountain climbers', 0]], 'Relevé de jambes': [['Crunch', 0], ['Superman', 0]], 'Squat pause': [['Squat', 0], ['Fentes arrière', 0]]
};
const VERS = ['A', 'B', 'C', 'D'];
const varOf = r => r.perso || r.fixe ? 0 : +(r.v?.[r.i] || 0) % VERS.length; // programme écrit ou retouché à la main : ses exercices ne tournent pas
/* Matériel demandé par un exercice : 'salle' (barre, poulie, machine), 'H' (haltères, élastique, banc), 'P' (rien) */
const NEED = n => /ergom[èe]tre|tra[îi]neau|balle au mur|avec sac|barre|poulie|machine|^dips$|tractions|pec deck|hack|pupitre|écarté haltères|curl incliné|presse|leg curl|leg extension|tirage vertical|corde(?! à sauter)|face pull|squat avant|soulev[ée] de terre sumo|good morning|lombaire|suspendu|pallof|sur caisse|^hip thrust$|v[ée]lo|rameur|^d[ée]velopp[ée] couch[ée]$|soulev[ée] de terre( roumain)?$|^mollets debout$|^d[ée]velopp[ée] (couch[ée]|inclin[ée]) halt[èe]res$/i.test(n) ? 'salle' : /halt[èe]re|[ée]lastique|kettlebell|curl concentr|mollets assis|roue abdo|^fentes bulgares$/i.test(n) ? 'H' : 'P';
const fitsEq = (n, eq) => eq === 'P' ? NEED(n) === 'P' : eq === 'H' ? NEED(n) !== 'salle' : true;
const SECX = /^(gainage|hollow|battements|planche|ciseaux|corde à sauter|jumping|montées de genoux|talons-fesses|patineur|boxe|chaise contre|équilibre|marche talon|mountain|curl serviette|v[ée]lo|port de charges)/i;
/* Remplaçants possibles d'un exercice dans un programme : même muscle, même matériel, même mesure (reps ou secondes).
   Un exercice avec charge garde un remplaçant avec charge ; un exercice au poids du corps reste au poids du corps. */
function altsFor(x, eq) {
 const seen = new Set([norm(x.ex)]), out = [];
 [...(VALT[x.ex] || []), ...altsOf(x.ex)].forEach(([n, inc]) => { const k = norm(n); if (seen.has(k)) return; seen.add(k);
  if (!fitsEq(n, eq || 'salle') || ((eq || 'salle') === 'salle' && / au sol$|sous une table|sur chaise|\(chaise\)/.test(n)) || SECX.test(n) !== (x.u === 's') || (x.inc ? !inc && (eq || 'salle') === 'salle' : NEED(n) !== 'P')) return; out.push([n, inc]); });
 return out;
}
/* Version v (B, C, D) : le 1er exercice (le gros mouvement, celui qui progresse) ne change pas ; les autres tournent parmi leurs remplaçants. */
const swapEx = (x, a) => { const [ex, inc] = a, bw = !inc; return { ...x, ex, inc, ...(bw && x.u !== 's' ? { lo: Math.max(x.lo, 10), hi: Math.max(x.hi, 15) } : {}) }; };
function versionEx(ex, v, eq) {
 if (!v) return ex;
 const used = new Set(ex.map(x => norm(x.ex)));
 return ex.map((x, i) => { if (x.fm) return { ...x, ...x.fm[v % x.fm.length] }; if (i === 0 || x.k || x.t1) return x; const al = altsFor(x, eq).filter(a => !used.has(norm(a[0]))), j = (v + i) % (al.length + 1); if (!j) return x;
  const a = al[j - 1]; used.add(norm(a[0])); return swapEx(x, a); });
}
/* Programme fait de la même séance plusieurs fois dans la semaine : la 2e fois prend une autre version, pour ne pas refaire pareil */
function spreadDups(pr) {
 const seen = {}; pr.days = pr.days.map(d => { const k = d.n + '|' + d.ex.map(x => x.ex).join(','), c = seen[k] = (seen[k] ?? -1) + 1;
  return c ? { ...d, n: `${d.n} · version ${VERS[c % VERS.length]}`, ex: versionEx(d.ex, c % VERS.length, pr.eq) } : d; });
 return pr;
}
/* Mots simples pour les programmes déjà enregistrés avec les anciens noms anglais */
const PLAIN = [[/^Push( B)? · /, 'Poussée$1 · '], [/^Pull( B)? · /, 'Tirage$1 · '], [/^Legs( B)? · jambes/, 'Jambes$1 · cuisses'], [/^Full body/, 'Corps entier'], [/^PPL × 2/, 'Poussée, tirage, jambes × 2'], [/^PPL \+ Haut \/ Bas/, 'Poussée, tirage, jambes + haut / bas'], [/^PPL\b/, 'Poussée, tirage, jambes']];
const plain = n => PLAIN.reduce((t, [a, b]) => t.replace(a, b), String(n || ''));
/* Objectif daté serré (perdre du poids à rythme normal) : un peu de marche à la fin des séances de muscu, sans séance en plus.
   Rien sur les jours qui ont déjà marche ou cardio, les programmes course / cardio, les circuits et les séances de moins de 30 min. */
/* « Perdre du gras » sans jour de marche (2 ou 3 séances) : la marche est à la fin de chaque séance de muscu, avec ou sans date */
const grasSansMarche = r => r.sid === 'gras' && !r.days?.some(j => j.ex.some(x => x.u === 's' && x.lo >= 300));
const avecMarche = (pr, dur) => pr.days.map(d => { const m = grasSansMarche(pr) && marcheFin({ ...pr, dur }, d.ex); return m ? { ...d, ex: [...d.ex, m] } : d; });
function marcheFin(r, ex) {
 const p = window.MX?.profil?.() || {}, c = p.cible, d = r.dur || 'full', gras = grasSansMarche(r);
 if (r.perso || r.fixe || (!gras && (p.goal !== 'cut' || c?.goal !== 'cut' || !(c.date >= new Date().toISOString().slice(0, 10))))) return null;
 if (['cardio', 'course'].includes(r.goal) || (d !== 'full' && !(+d >= 30)) || ex.some(x => x.u === 's' && x.lo >= 300)) return null;
 const min = gras ? (d === 'full' ? 25 : +d >= 45 ? 15 : 10) : d === 'full' ? 15 : 10;
 return { ...CF((r.eq || 'salle') === 'salle' ? 'Tapis en marche inclinée' : 'Marche rapide ou course', 1, min * 60, 60, `${min} min, tu peux parler`), fin: min };
}
/* Gros mouvements : ils restent seuls (pas de superset) et reçoivent les séries d'échauffement */
const GROS = /^(squat|developpe (couche|militaire|incline|epaules|assis)|souleve de terre|presse a cuisses|tirage vertical|rowing barre|hip thrust)/;
function enPaires(e, T) {
 const seul = x => x.ss || x.k || x.t1 || x.d || x.fin || GROS.test(norm(x.ex)) || (x.u === 's' && x.lo >= 300);
 for (let i = 0; i < e.length - 1 && estSec(e) > T; i++) { const a = e[i]; if (seul(a)) continue; const ma = Object.keys(volOf(a.ex));
  const j = e.findIndex((b, k) => k > i && !seul(b) && !Object.keys(volOf(b.ex)).some(m => ma.includes(m))); if (j < 0) continue;
  const [b] = e.splice(j, 1); e.splice(i + 1, 0, b); a.ss = 'a'; b.ss = 'b'; a.rr0 = a.r; a.r = 15; i++; }
}
function DAY(r) {
 const v = varOf(r), base0 = { ...r.days[r.i], n: plain(r.days[r.i].n) }, base = v ? { ...base0, ex: versionEx(base0.ex, v, r.eq) } : base0;
 const d = r.dur || 'full', lg = leger(r), bl = blocLeger(r), ex = appliquerDoux(r, base.ex).map((x, oi) => ({ ...x, ...(bl ? { s: Math.ceil(x.s / 2) } : lg && x.s > 2 ? { s: x.s - 1 } : {}), oi }));
 const m = marcheFin(r, ex), avec = e => m ? [...e, m] : e;
 if (d === 'full') return { n: base.n, ex: avec(ex), est: estSec(avec(ex)) };
 if (d === '20i') { // circuit : 3 tours, 40 s d'effort, 20 s pour changer, 1 min entre les tours
  const st = ex.slice(0, 6).map(x => ({ ...x, s: 3, r: 20, ...(x.u === 's' ? { lo: Math.min(x.lo, 30), hi: Math.min(x.hi, 40) } : {}) }));
  return { n: base.n, ex: st, circuit: true, rr: 60, est: 3 * st.length * 60 + 120 };
 }
 const T = d * 60 - (m ? m.fin * 60 : 0); let e = ex.map(x => ({ ...x }));
 if (estSec(e) > T) e.forEach(x => { x.r = Math.max(45, Math.round(x.r * 0.75 / 15) * 15); });
 if (estSec(e) > T) enPaires(e, T); /* d'abord gagner du temps en enchaînant deux exercices, avant de retirer des séries */
 for (let g = 0; estSec(e) > T && g < 30; g++) { const big = [...e].reverse().find(x => x.s > 2); if (big) big.s--; else if (e.length > 3) e.pop(); else break; }
 e.forEach((x, i) => { if (x.ss === 'a' && e[i + 1]?.ss !== 'b') { delete x.ss; x.r = x.rr0; } });
 return { n: base.n, ex: avec(e), est: estSec(avec(e)) };
}
const dkey = r => `${leger(r) ? 'l:' : ''}${r.id}:${r.i}:${r.dur || 'full'}:${varOf(r)}:${marcheFin(r, r.days[r.i].ex) ? 'm' : ''}`;
const RD = {};
function rdraft(r) {
 const k = dkey(r), ex = DAY(r).ex, neuf = x => ({ nom: x.ex, kg: advice(x).kg, rs: Array(x.s).fill('') });
 const d = RD[k] || (RD[k] = { ex: ex.map(neuf) });
 ex.forEach((x, i) => { const q = d.ex[i]; if (!q || q.nom !== x.ex) { d.ex[i] = neuf(x); if (d.low && x.inc && d.ex[i].kg) d.ex[i].kg = Math.round(d.ex[i].kg * 0.9 * 2) / 2; } else { while (q.rs.length < x.s) q.rs.push(''); while (q.rs.length > x.s && !num(q.rs[q.rs.length - 1])) q.rs.pop(); } });
 d.ex.length = ex.length;
 return d;
}

// « Squat » sans matériel = au poids du corps : autre animation que la version à la barre
const fig = (n, z, a, dk) => window.FIG?.svg?.(n === 'Squat' && RTN()?.eq === 'P' ? 'Squat au poids du corps' : n, z, a, dk) || '';

/* Noms affichés : en français clair (le nom d'origine reste la clé des perfs) */
const LBL = {
 'Donkey kick': 'Ruade arrière à quatre pattes', 'Donkey kick élastique': 'Ruade arrière à quatre pattes (élastique)',
 'Fire hydrant': 'Genou sur le côté à quatre pattes', 'Clamshell': 'Ouverture de genou allongée sur le côté', 'Clamshell élastique': 'Ouverture de genou sur le côté (élastique)',
 'Kickback élastique': 'Jambe tendue en arrière (élastique)', 'Kickback fessier poulie': 'Jambe tendue en arrière à la poulie',
 'Mountain climbers': 'Genoux à la poitrine en planche', 'Pompes piquées (pike)': 'Pompes en V, fesses en l’air', 'Y-T-W au sol': 'Bras en Y, T puis W, allongé sur le ventre',
 'Superman': 'Superman : bras et jambes décollés sur le ventre', 'Face pull': 'Tirage corde vers le visage', 'Step-up sur chaise': 'Montée sur chaise', 'Step-up haltères': 'Montée sur banc avec haltères',
 'Hip thrust': 'Hip thrust : pont des fessiers sur banc', 'Hip thrust haltère': 'Pont des fessiers sur canapé avec haltère', 'Squat sumo pulsé': 'Squat jambes écartées, petits rebonds',
 'Leg curl': 'Leg curl (arrière des cuisses)', 'Leg extension': 'Leg extension (avant des cuisses)', 'Gainage': 'Gainage (planche)', 'Curl serviette (isométrique)': 'Biceps avec une serviette (tenir)'
};
const nm = x => LBL[x] || x;
const enOf = x => LBL[x] ? x.replace(/ (élastique|haltère|haltères|poulie|sur chaise)$/, '').replace(/ \(.*\)$/, '') : '';
/* ---------- Débutants : consignes de chaque exercice, remplacements, mode guidé ---------- */
// [position, mouvement, à éviter]
const HOW = {
 'Ergomètre à ski': ['Face à la machine, pieds largeur de hanches, une poignée dans chaque main au-dessus de la tête.', 'Tire les poignées vers le bas jusqu’aux hanches en pliant un peu les genoux et le buste, puis remonte en te grandissant. Pas de machine ? Remplace par un swing ou un tirage élastique.', 'Ne tire pas qu’avec les bras : c’est le ventre et le poids du corps qui font le travail.'],
 'Poussée de traîneau': ['Mains sur les montants, bras presque tendus, corps penché en avant.', 'Pousse avec les jambes, à petits pas puissants, sur la pointe des pieds. Pas de traîneau ? Remplace par la presse à cuisses ou des fentes marchées.', 'Ne laisse pas le bas du dos se creuser et ne plie pas les bras.'],
 'Tirage de traîneau': ['Face au traîneau, genoux fléchis, la corde dans les mains.', 'Tire main après main en reculant le coude, ou recule à petits pas. Pas de traîneau ? Remplace par du rowing.', 'Ne tire pas avec le dos rond : reste assis en arrière.'],
 'Burpees sautés en avant': ['Debout, avec quelques mètres libres devant toi.', 'Pose les mains, recule en planche, poitrine au sol, ramène les pieds puis saute loin devant à pieds joints. Version douce : recule un pied après l’autre et fais un petit saut.', 'N’atterris pas jambes tendues : plie les genoux.'],
 'Fentes marchées avec sac': ['Debout, le sac de sable sur le haut du dos, tenu à deux mains.', 'Avance en fente, jambe après jambe, genou arrière au ras du sol. Pas de sac ? Prends deux haltères.', 'Ne te penche pas en avant et ne laisse pas le genou avant partir vers l’intérieur.'],
 'Lancer de balle au mur': ['Face au mur, à un grand pas, balle lestée contre la poitrine.', 'Descends en squat, remonte et lance la balle sur la cible, rattrape-la et enchaîne. Pas de balle ? Remplace par le squat puis développé haltères.', 'Ne rattrape pas la balle bras tendus loin devant.'],
 'Thruster haltères': ['Debout, un haltère dans chaque main à hauteur des épaules.', 'Descends en squat, puis remonte et pousse les haltères au-dessus de la tête dans le même élan.', 'Ne cambre pas le dos en haut.'],
 'Développé couché': ['Allongé, yeux sous la barre, omoplates serrées, pieds au sol.', 'Descends la barre au milieu de la poitrine, puis pousse vers le haut.', 'Ne décolle pas les fesses du banc et ne fais pas rebondir la barre.'],
 'Développé couché haltères': ['Allongé sur le banc, un haltère dans chaque main au niveau de la poitrine.', 'Pousse les haltères vers le haut, ils se rapprochent sans se toucher.', 'Ne laisse pas les coudes partir à 90° du corps : garde-les un peu rentrés.'],
 'Développé couché haltères au sol': ['Allongé au sol, genoux pliés, haltères au-dessus de la poitrine.', 'Descends jusqu’à ce que les coudes touchent doucement le sol, puis pousse.', 'Ne laisse pas tomber les coudes au sol.'],
 'Développé incliné haltères': ['Banc incliné à 30°, haltères à hauteur des épaules.', 'Pousse vers le haut et légèrement vers l’intérieur.', 'Ne cambre pas le bas du dos.'],
 'Développé militaire haltères': ['Assis ou debout, dos droit, haltères à hauteur des oreilles.', 'Pousse au-dessus de la tête, bras presque tendus.', 'Ne cambre pas : serre les abdos et les fessiers.'],
 'Développé militaire barre': ['Debout, barre sur le haut de la poitrine, mains un peu plus larges que les épaules.', 'Pousse la barre au-dessus de la tête en passant la tête légèrement en arrière.', 'Ne cambre pas le dos : abdos et fessiers serrés.'],
 'Écarté poulie': ['Debout entre deux poulies, un pas en avant, coudes légèrement fléchis.', 'Ramène les mains devant toi comme pour faire un câlin.', 'Ne plie pas les coudes pendant le mouvement.'],
 'Élévations latérales': ['Debout, un haltère léger dans chaque main le long du corps.', 'Monte les bras sur les côtés jusqu’à hauteur des épaules.', 'Ne balance pas le corps et ne monte pas plus haut que les épaules.'],
 'Extension triceps corde': ['Face à la poulie haute, coudes collés au corps.', 'Pousse la corde vers le bas en écartant les mains en fin de mouvement.', 'Ne bouge pas les coudes.'],
 'Extension triceps haltère': ['Assis, un haltère tenu à deux mains derrière la tête.', 'Tends les bras vers le plafond, puis redescends derrière la tête.', 'Garde les coudes pointés vers l’avant, pas écartés.'],
 'Dips sur chaise': ['Mains sur le bord d’une chaise stable, fesses dans le vide, jambes devant.', 'Plie les coudes vers l’arrière pour descendre, puis remonte.', 'Ne descends pas trop bas si l’épaule tire.'],
 'Pompes': ['Mains sous les épaules, corps gainé de la tête aux pieds.', 'Descends la poitrine près du sol, puis pousse.', 'Ne laisse pas tomber les hanches.'],
 'Pompes sur les genoux': ['Genoux au sol, mains sous les épaules, dos droit des genoux à la tête.', 'Descends la poitrine vers le sol, puis pousse.', 'Ne relève pas les fesses.'],
 'Pompes pieds surélevés': ['Pieds sur une chaise ou un canapé, mains au sol.', 'Descends la poitrine vers le sol, puis pousse.', 'Garde le corps gainé, sans creuser le dos.'],
 'Pompes piquées (pike)': ['En V inversé : mains au sol, fesses en l’air.', 'Plie les coudes pour amener la tête vers le sol, puis pousse.', 'Garde les fesses hautes pendant tout le mouvement.'],
 'Tirage vertical': ['Assis, cuisses bloquées, mains un peu plus larges que les épaules.', 'Tire la barre vers le haut de la poitrine en serrant les omoplates.', 'Ne te penche pas en arrière pour tirer.'],
 'Tirage vertical prise serrée': ['Assis, poignée serrée, cuisses bloquées.', 'Tire vers le haut de la poitrine, coudes près du corps.', 'Ne tire pas avec les bras seulement : pense à baisser les coudes.'],
 'Tirage élastique': ['Élastique accroché en hauteur (porte), un genou au sol.', 'Tire les mains vers la poitrine en serrant les omoplates.', 'Ne hausse pas les épaules.'],
 'Rowing assis poulie': ['Assis, pieds calés, dos droit, bras tendus.', 'Tire la poignée vers le nombril en serrant les omoplates.', 'Ne te balance pas d’avant en arrière.'],
 'Rowing haltère': ['Une main et un genou sur un banc, dos plat.', 'Tire l’haltère vers la hanche, coude près du corps.', 'Ne tourne pas le buste pour monter.'],
 'Rowing barre': ['Penché en avant à 45°, dos plat, genoux légèrement fléchis.', 'Tire la barre vers le bas du ventre.', 'Ne t’arrondis pas : si le dos s’arrondit, allège.'],
 'Rowing inversé sous une table': ['Allongé sous une table solide, mains sur le bord.', 'Tire la poitrine vers la table, corps gainé.', 'Vérifie que la table ne bascule pas.'],
 'Face pull': ['Poulie à hauteur du visage, corde en main.', 'Tire la corde vers le front en écartant les mains.', 'Ne prends pas trop lourd : c’est un exercice de contrôle.'],
 'Oiseau haltères': ['Penché en avant, dos plat, haltères légers sous la poitrine.', 'Écarte les bras sur les côtés jusqu’à hauteur des épaules.', 'Ne remonte pas le buste pendant le mouvement.'],
 'Y-T-W au sol': ['Allongé sur le ventre, front au sol.', 'Décolle les bras en forme de Y, puis T, puis W, en serrant les omoplates.', 'Ne force pas avec le bas du dos.'],
 'Superman': ['Allongé sur le ventre, bras tendus devant.', 'Décolle bras et jambes en même temps, tiens 1 seconde.', 'Regarde le sol pour ne pas tordre la nuque.'],
 'Curl biceps haltères': ['Debout, haltères le long du corps, paumes vers l’avant.', 'Plie les coudes pour monter les haltères vers les épaules.', 'Ne balance pas le corps et garde les coudes fixes.'],
 'Curl marteau': ['Debout, haltères le long du corps, paumes face à face.', 'Monte les haltères en gardant les pouces vers le haut.', 'Ne bouge pas les coudes.'],
 'Curl serviette (isométrique)': ['Debout sur une serviette, un bout dans chaque main.', 'Tire vers le haut en pliant les coudes à 90° et tiens.', 'Respire pendant l’effort.'],
 'Squat': ['Pieds largeur d’épaules, pointes légèrement ouvertes.', 'Descends comme pour t’asseoir, cuisses au moins parallèles au sol, puis remonte.', 'Ne laisse pas les genoux rentrer vers l’intérieur ni les talons décoller.'],
 'Squat gobelet': ['Un haltère tenu contre la poitrine, pieds largeur d’épaules.', 'Descends en gardant le buste droit, coudes entre les genoux.', 'Ne laisse pas les genoux rentrer.'],
 'Squat sumo haltère': ['Pieds très écartés, pointes ouvertes, haltère tenu à deux mains entre les jambes.', 'Descends droit en poussant les genoux vers l’extérieur.', 'Ne penche pas le buste en avant.'],
 'Squat sumo pulsé': ['Pieds très écartés, pointes ouvertes.', 'Descends en bas du squat et fais de petits rebonds sans remonter complètement.', 'Garde le dos droit.'],
 'Squat sauté': ['Pieds largeur d’épaules.', 'Descends en squat puis saute ; réceptionne-toi en douceur en pliant les genoux.', 'Ne retombe pas jambes tendues.'],
 'Presse à cuisses': ['Dos bien collé au dossier, pieds largeur d’épaules sur la plateforme.', 'Descends jusqu’à 90° aux genoux, puis pousse.', 'Ne verrouille pas les genoux en haut et ne décolle pas le bas du dos.'],
 'Presse à cuisses unilatérale': ['Un seul pied au milieu de la plateforme.', 'Descends lentement puis pousse avec cette jambe.', 'Ne laisse pas le genou partir vers l’intérieur.'],
 'Soulevé de terre roumain': ['Debout, barre contre les cuisses, genoux légèrement fléchis.', 'Pousse les fesses en arrière, la barre glisse le long des jambes jusqu’aux genoux, puis remonte.', 'Garde le dos plat : jamais arrondi.'],
 'Soulevé de terre roumain haltères': ['Debout, haltères devant les cuisses, genoux légèrement fléchis.', 'Pousse les fesses en arrière en gardant les haltères près des jambes, puis remonte.', 'Garde le dos plat.'],
 'Soulevé de terre roumain une jambe': ['Debout sur une jambe, haltère dans la main opposée.', 'Bascule le buste en avant, l’autre jambe part en arrière, puis remonte.', 'Va doucement : l’équilibre compte plus que la charge.'],
 'Leg curl': ['Allongé ou assis sur la machine, le boudin au-dessus des talons.', 'Plie les genoux pour ramener les talons vers les fesses.', 'Ne décolle pas les hanches.'],
 'Leg extension': ['Assis, dos collé, le boudin sur le bas des tibias.', 'Tends les jambes, tiens 1 seconde, redescends lentement.', 'Ne donne pas d’élan.'],
 'Mollets debout': ['Debout, avant des pieds sur une marche.', 'Monte sur la pointe des pieds le plus haut possible, puis descends sous la marche.', 'Ne rebondis pas en bas.'],
 'Mollets une jambe': ['Sur une marche, sur un pied, une main au mur.', 'Monte sur la pointe, puis descends lentement.', 'Fais toute l’amplitude.'],
 'Fentes haltères': ['Debout, un haltère dans chaque main.', 'Fais un grand pas en avant, descends le genou arrière près du sol, puis reviens.', 'Le genou avant ne doit pas rentrer vers l’intérieur.'],
 'Fentes arrière': ['Debout, mains sur les hanches.', 'Fais un pas en arrière et descends le genou arrière près du sol, puis reviens.', 'Garde le buste droit.'],
 'Fentes arrière haltères': ['Debout, un haltère dans chaque main.', 'Recule une jambe et descends, puis reviens.', 'Garde le buste droit.'],
 'Fentes marchées': ['Debout, mains sur les hanches.', 'Avance en fente, jambe après jambe.', 'Fais de grands pas et reste droit.'],
 'Fentes marchées haltères': ['Debout, un haltère dans chaque main.', 'Avance en fente, jambe après jambe.', 'Fais de grands pas et reste droit.'],
 'Fentes latérales': ['Debout, pieds serrés.', 'Fais un grand pas sur le côté et descends sur cette jambe, l’autre reste tendue.', 'Garde le talon de la jambe pliée au sol.'],
 'Fentes bulgares': ['Pied arrière posé sur un banc, pied avant un grand pas devant.', 'Descends le genou arrière vers le sol, puis remonte.', 'Penche légèrement le buste en avant pour cibler les fessiers.'],
 'Fentes bulgares (chaise)': ['Pied arrière posé sur une chaise, pied avant un grand pas devant.', 'Descends le genou arrière vers le sol, puis remonte.', 'Vérifie que la chaise ne glisse pas.'],
 'Step-up haltères': ['Face à un banc ou une marche haute, haltères en main.', 'Monte en poussant sur le talon de la jambe posée, puis redescends.', 'Ne pousse pas avec la jambe du bas.'],
 'Step-up sur chaise': ['Face à une chaise stable.', 'Monte en poussant sur le talon de la jambe posée, puis redescends.', 'Vérifie que la chaise ne bouge pas.'],
 'Hip thrust': ['Haut du dos contre un banc, barre sur les hanches (avec une mousse), pieds au sol.', 'Pousse les hanches vers le haut et serre les fessiers 1 seconde.', 'Ne cambre pas en haut : rentre le menton et le bassin.'],
 'Hip thrust haltère': ['Haut du dos contre le canapé, haltère sur les hanches.', 'Pousse les hanches vers le haut, serre les fessiers 1 seconde.', 'Ne cambre pas en haut.'],
 'Pont fessier': ['Allongé sur le dos, genoux pliés, pieds au sol.', 'Monte les hanches en serrant les fessiers, tiens 1 seconde.', 'Pousse dans les talons, pas dans les pointes.'],
 'Lever de chaise': ['Assis au bord d’une chaise stable calée contre un mur, pieds à la largeur des hanches, bras croisés ou tendus devant.', 'Penche un peu le buste, lève-toi en poussant dans les talons, puis rassieds-toi doucement.', 'Ne te laisse pas tomber sur la chaise. Aide-toi des mains si besoin.'],
 'Pompes contre un mur': ['Face à un mur, à un bras de distance, mains à plat à hauteur des épaules.', 'Plie les coudes pour approcher la poitrine du mur, corps droit, puis repousse.', 'Ne creuse pas le dos et vérifie que le sol ne glisse pas.'],
 'Rowing avec bouteilles': ['Une bouteille d’eau dans chaque main, genoux un peu pliés, buste penché, dos droit.', 'Tire les coudes vers l’arrière en serrant les omoplates, puis redescends lentement.', 'N’arrondis pas le dos. Si c’est fatigant, appuie le front contre un dossier stable.'],
 'Équilibre sur une jambe': ['Debout près d’un mur ou d’une table solide, à portée de main.', 'Lève un pied et tiens sans bouger, puis change de jambe.', 'Ne le fais jamais sans appui à côté de toi.'],
 'Marche talon-pointe': ['Le long d’un mur ou d’un plan de travail, une main prête à s’y poser.', 'Avance en posant le talon juste devant la pointe de l’autre pied, comme sur un fil.', 'Ne le fais pas loin d’un appui. Regarde devant toi plutôt que tes pieds.'],
 'Montée sur la pointe des pieds': ['Debout, mains sur un dossier de chaise ou contre un mur.', 'Monte sur la pointe des pieds, tiens 1 seconde, redescends lentement.', 'Ne te jette pas en avant sur l’appui.'],
 'Pont fessier élastique': ['Allongé, genoux pliés, élastique au-dessus des genoux.', 'Monte les hanches en écartant les genoux contre l’élastique.', 'Ne laisse pas les genoux se rapprocher.'],
 'Pont fessier une jambe': ['Allongé, un pied au sol, l’autre jambe tendue en l’air.', 'Monte les hanches avec la jambe au sol.', 'Garde le bassin bien horizontal.'],
 'Kickback fessier poulie': ['Face à la poulie basse, sangle à la cheville.', 'Pousse la jambe vers l’arrière en serrant le fessier.', 'Ne cambre pas le bas du dos.'],
 'Kickback élastique': ['À quatre pattes, élastique autour des pieds.', 'Tends une jambe vers l’arrière et un peu vers le haut, comme pour repousser quelque chose avec le talon, puis reviens.', 'Ne creuse pas le dos : la jambe monte jusqu’à hauteur des fesses, pas plus.'],
 'Donkey kick': ['À quatre pattes : mains sous les épaules, genoux sous les hanches, dos plat comme une table.', 'Garde un genou plié à angle droit et pousse la plante du pied vers le plafond, comme pour laisser une empreinte de pied au plafond. Serre la fesse en haut 1 seconde, redescends sans poser le genou. Toutes les reps d’un côté, puis l’autre.', 'Ne creuse pas le dos et ne tourne pas le bassin : la jambe monte seulement jusqu’à hauteur du dos.'],
 'Donkey kick élastique': ['À quatre pattes, élastique au-dessus des genoux (ou sous le pied qui travaille).', 'Genou plié à angle droit, pousse la plante du pied vers le plafond contre l’élastique, serre la fesse 1 seconde, redescends doucement.', 'Ne creuse pas le dos : le bassin reste à plat.'],
 'Fire hydrant': ['À quatre pattes : mains sous les épaules, genoux sous les hanches.', 'Garde le genou plié et monte-le sur le côté, comme un chien près d’une borne, jusqu’à hauteur de la hanche. Redescends sans poser le genou. Toutes les reps d’un côté, puis l’autre.', 'Les épaules et les bras ne bougent pas : seule la jambe s’ouvre. Si le buste penche, monte moins haut.'],
 'Clamshell': ['Allongé sur le côté, tête sur le bras, genoux pliés devant toi, talons collés.', 'Garde les pieds collés et ouvre le genou du dessus comme une coquille qui s’ouvre, puis referme lentement.', 'Le bassin ne bascule pas en arrière : pose la main libre sur la hanche pour le sentir.'],
 'Clamshell élastique': ['Allongé sur le côté, élastique au-dessus des genoux, talons collés.', 'Ouvre le genou du dessus contre l’élastique, tiens 1 seconde, referme lentement.', 'Garde le bassin immobile.'],
 'Abduction machine': ['Assis, dos collé, coussins à l’extérieur des genoux.', 'Écarte les jambes, tiens 1 seconde, reviens lentement.', 'Ne donne pas d’élan.'],
 'Abduction élastique': ['Debout ou assis, élastique au-dessus des genoux.', 'Écarte les genoux contre l’élastique et reviens lentement.', 'Contrôle le retour.'],
 'Chaise contre le mur': ['Dos contre le mur, cuisses parallèles au sol.', 'Tiens la position.', 'Les genoux restent au-dessus des chevilles.'],
 'Gainage': ['Sur les avant-bras et la pointe des pieds, corps droit.', 'Tiens en serrant les abdos et les fessiers.', 'Ne laisse pas les hanches tomber ni monter.'],
 'Gainage latéral': ['Sur un avant-bras, sur le côté, corps droit.', 'Tiens les hanches hautes.', 'Ne laisse pas la hanche tomber.'],
 'Mountain climbers': ['En haut d’une pompe : bras tendus, mains sous les épaules, corps droit.', 'Ramène un genou vers la poitrine, repose le pied et change de jambe, comme si tu courais sur place, à ton rythme.', 'Les fesses ne montent pas : le corps reste à plat comme une planche.'],
 'Soulevé de terre': ['Pieds sous la barre, largeur de hanches. Mains juste à l’extérieur des jambes, dos plat, barre contre les tibias.', 'Pousse le sol avec les jambes en gardant la barre collée au corps, puis tends les hanches en haut. Redescends en reculant les fesses.', 'Ne jamais arrondir le bas du dos ni tirer avec les bras.'],
 'Kettlebell swing': ['Pieds un peu plus larges que les hanches, kettlebell tenue à deux mains, bras tendus.', 'Recule les fesses pour faire passer le poids entre les jambes, puis claque les hanches vers l’avant : le poids monte à hauteur des épaules grâce aux fesses, pas aux bras.', 'Ne pas plier les genoux comme un squat, ne pas lever avec les bras.'],
 'Burpees': ['Debout, pieds largeur d’épaules.', 'Pose les mains au sol, saute en planche, reviens pieds aux mains puis saute bras en l’air. Version douce : recule les pieds un par un, sans saut.', 'Ne laisse pas le bas du dos se creuser en planche.'],
 'Elliptique': ['Monte sur les pédales, tiens les poignées mobiles (ou les poignées fixes si tu veux te concentrer sur les jambes). Règle la résistance entre 6 et 10 sur 20 : tu dois sentir du travail sans pousser fort.', 'Pousse les pédales en grand cercle fluide, buste droit, regard devant. En intervalles : « vite » = tu ne pourrais dire qu’un mot ; « lent » = tu retrouves ton souffle. En cardio facile : tu peux parler par phrases entières.', 'Ne t’appuie pas sur les poignées de toutes tes forces et ne te penche pas en avant. Lâche les poignées une minute à la fin pour travailler l’équilibre.'],
 'Escalier (stairmaster)': ['Machine « escalier » qui défile : pose les pieds en entier sur les marches, tiens la barre seulement du bout des doigts. Niveau 4 à 6 au début, tu pourras monter ensuite.', 'Monte à pas réguliers, buste droit, fesses et cuisses qui travaillent. En intervalles : « vite » = niveau qui te fait souffler fort ; « lent » = niveau 2 ou 3 pour récupérer.', 'Ne t’écroule pas sur la barre avec tout ton poids et ne monte pas sur la pointe des pieds. Si tes mollets brûlent trop, baisse d’un niveau.'],
 'Vélo': ['Règle la selle à hauteur de hanche : jambe presque tendue en bas de la pédale. Résistance 8 à 12 en effort, 3 à 5 en récupération.', 'Pédale en cercles réguliers, dos droit, mains légères sur le guidon. « Vite » = tu pédales fort, souffle haut ; « lent » = résistance basse, tu respires.', 'Ne laisse pas les genoux partir vers l’intérieur. Évite de rester assis sur la selle les fesses crispées : respire.'],
 'Rameur': ['Pieds sanglés, jambes pliées, bras tendus vers l’avant. Résistance (damper) sur 4 à 5 sur 10, c’est assez.', 'Pousse avec les jambes, puis penche légèrement le buste, puis tire les bras vers le ventre. Retour dans l’ordre inverse : bras, buste, jambes. « Vite » = 28 coups par minute, « lent » = 18.', 'Ne tire pas d’abord avec les bras et ne t’arrondis pas : le dos reste droit.'],
 'Tapis en marche inclinée': ['Mets le tapis sur 8 à 12 % de pente et 4,5 à 5,5 km/h. Moins de 12 % pour ne pas forcer sur le dos. Tu marches, tu ne cours pas.', 'Marche à grands pas, buste droit, regard devant, bras qui balancent. Facile = tu peux parler. En intervalles « pente forte » : monte à 12 à 15 %, vitesse 4 à 5 km/h ; « lent » : 2 % et 4 km/h.', 'Ne t’accroche pas aux barres (ça fausse l’effort) et ne te penche pas en avant.'],
 'Course à pied': ['Dehors, terrain plat ou parc. Chaussures de course. Échauffe-toi en marchant vite 5 minutes.', '« Vite » = tu cours à une allure où tu ne peux plus parler ; « lent » = tu marches ou trottines pour récupérer. Si tu débutes, marche vite à la place de courir.', 'Ne pars pas trop vite sur la première série : la dernière doit rester faisable.'],
 'Marche rapide ou course': ['Dehors, chaussures confortables. Allure où tu peux encore parler par phrases entières.', 'Marche à pas vifs, bras qui balancent. Tu peux trottiner par moments si tu en as envie.', 'Si tu as mal aux genoux ou aux tibias, reviens à la marche.'],
 'Vélo ou rameur': ['Vélo : selle à hauteur de hanche. Rameur : pieds sanglés, dos droit.', 'Rythme où tu peux encore parler par phrases courtes, sauf indication. Rameur : jambes, puis buste, puis bras ; retour dans l’ordre inverse.', 'Rameur : ne tire pas d’abord avec les bras, et ne t’arrondis pas.'],
 'Port de charges (marche avec haltères)': ['Un haltère lourd dans chaque main, bras le long du corps, épaules basses.', 'Marche à petits pas rapides, buste droit, ventre serré.', 'Ne laisse pas les épaules monter vers les oreilles ni le buste pencher.'],
 'Développé incliné barre': ['Banc incliné à 30°, barre au-dessus du haut de la poitrine, mains un peu plus larges que les épaules.', 'Descends la barre sous les clavicules, puis pousse vers le haut.', 'Ne décolle pas les fesses du banc et ne fais pas rebondir la barre.'],
 'Développé Arnold': ['Assis, dos droit, haltères devant le visage, paumes vers toi.', 'Pousse au-dessus de la tête en tournant les poignets : les paumes finissent vers l’avant. Redescends en tournant dans l’autre sens.', 'Ne cambre pas : serre les abdos.'],
 'Rowing deux haltères buste penché': ['Penché en avant à 45°, dos plat, un haltère dans chaque main, genoux légèrement fléchis.', 'Tire les deux haltères vers les hanches en serrant les omoplates.', 'Ne t’arrondis pas et ne te redresse pas pour tirer.'],
 'Curl barre': ['Debout, barre tenue paumes vers l’avant, mains largeur d’épaules.', 'Plie les coudes pour monter la barre vers la poitrine, puis redescends lentement.', 'Ne balance pas le buste et garde les coudes collés.'],
 'Pompes diamant': ['Mains rapprochées sous la poitrine, pouces et index qui se touchent, corps gainé.', 'Descends la poitrine vers les mains, coudes le long du corps, puis pousse.', 'Trop dur ? Fais-les sur les genoux.'],
 'Pompes larges': ['Mains bien plus larges que les épaules, corps gainé.', 'Descends la poitrine près du sol, puis pousse.', 'Ne laisse pas tomber les hanches.'],
 'Fentes avant': ['Debout, mains sur les hanches.', 'Fais un grand pas en avant, descends le genou arrière près du sol, puis reviens en poussant sur le pied avant.', 'Le genou avant ne rentre pas vers l’intérieur.'],
 'Gainage épaules touchées': ['En haut d’une pompe, bras tendus, pieds un peu écartés.', 'Touche l’épaule opposée avec une main, repose-la, puis l’autre main.', 'Les hanches ne doivent pas se balancer : écarte plus les pieds si besoin.'],
 'Relevé de jambes': ['Allongé sur le dos, mains sous les fesses, jambes tendues.', 'Monte les jambes jusqu’à la verticale, puis redescends lentement sans toucher le sol.', 'Le bas du dos reste collé au sol : plie les genoux si ça tire.'],
 'Squat pause': ['Pieds largeur d’épaules, bras devant toi.', 'Descends en squat, tiens 2 secondes en bas, puis remonte.', 'Ne laisse pas les genoux rentrer ni les talons décoller.'],
 'Développé assis machine': ['Assis, dos collé au dossier, poignées à hauteur du milieu de la poitrine.', 'Pousse les poignées devant toi jusqu’à presque tendre les bras, puis reviens lentement.', 'Ne décolle pas le dos du dossier et ne verrouille pas les coudes.'],
 'Dips': ['Mains sur les barres parallèles, bras tendus, jambes pliées derrière.', 'Plie les coudes pour descendre jusqu’à ce que les épaules soient au niveau des coudes, puis remonte. Penché en avant = plus de pecs, droit = plus de triceps.', 'Ne descends pas trop bas si l’épaule tire. Trop dur : machine à dips assistée.'],
 'Pec deck (butterfly)': ['Assis, dos collé, avant-bras ou mains sur les poignées à hauteur des épaules.', 'Ramène les bras devant toi en serrant les pecs, tiens 1 seconde, reviens lentement.', 'N’ouvre pas les bras trop loin en arrière.'],
 'Écarté haltères': ['Allongé sur un banc, haltères au-dessus de la poitrine, coudes légèrement pliés.', 'Ouvre les bras sur les côtés jusqu’à sentir l’étirement des pecs, puis referme comme pour faire un câlin.', 'Garde les coudes un peu pliés et prends léger.'],
 'Barre au front': ['Allongé sur un banc, barre (droite ou EZ) au-dessus du front, bras tendus.', 'Plie seulement les coudes pour descendre la barre vers le front, puis tends les bras.', 'Les coudes restent fixes et pointés vers le plafond.'],
 'Développé couché prise serrée': ['Allongé, mains à largeur d’épaules sur la barre.', 'Descends la barre vers le bas de la poitrine, coudes près du corps, puis pousse.', 'Ne serre pas les mains plus que la largeur des épaules : ça fait mal aux poignets.'],
 'Extension triceps barre poulie': ['Face à la poulie haute, barre courte en main, coudes collés au corps.', 'Pousse la barre vers le bas jusqu’à tendre les bras, puis remonte doucement.', 'Ne bouge pas les coudes et ne te penche pas sur la barre.'],
 'Développé épaules machine': ['Assis, dos collé, poignées à hauteur des épaules.', 'Pousse vers le haut jusqu’à presque tendre les bras, puis redescends lentement.', 'Ne cambre pas le bas du dos.'],
 'Élévations latérales poulie': ['Debout de profil à la poulie basse, poignée dans la main la plus éloignée.', 'Monte le bras sur le côté jusqu’à hauteur de l’épaule, puis redescends lentement.', 'Ne balance pas le corps. Un bras puis l’autre.'],
 'Élévations frontales': ['Debout, haltères devant les cuisses.', 'Monte les bras tendus devant toi jusqu’à hauteur des épaules, puis redescends.', 'Ne te penche pas en arrière pour monter.'],
 'Tractions': ['Suspendu à la barre, mains un peu plus larges que les épaules, paumes vers l’avant.', 'Tire la poitrine vers la barre en baissant les coudes, puis redescends jusqu’à bras tendus.', 'Pas encore 5 tractions ? Fais les tractions assistées (machine ou élastique).'],
 'Tractions assistées': ['Genoux sur le support de la machine, mains un peu plus larges que les épaules.', 'Tire la poitrine vers la barre en baissant les coudes, puis redescends bras tendus.', 'Plus il y a de poids d’aide, plus c’est facile : baisse l’aide pour progresser.'],
 'Pull-over poulie': ['Face à la poulie haute, barre ou corde en main, bras presque tendus, buste penché.', 'Ramène la barre vers les cuisses en gardant les bras tendus, puis remonte.', 'Ne plie pas les coudes : ce sont les dorsaux qui travaillent.'],
 'Curl pupitre': ['Assis au pupitre, le dos des bras posé sur le coussin.', 'Monte la barre ou l’haltère vers les épaules, puis redescends jusqu’à presque tendre.', 'Ne décolle pas les bras du coussin.'],
 'Curl poulie': ['Face à la poulie basse, barre en main, coudes collés au corps.', 'Plie les coudes pour monter la barre vers la poitrine, puis redescends lentement.', 'Ne recule pas le buste pour tirer.'],
 'Curl incliné haltères': ['Assis sur un banc incliné, bras pendants le long du corps.', 'Monte les haltères en gardant les coudes en arrière, puis redescends lentement.', 'Prends léger : l’étirement rend l’exercice plus dur.'],
 'Hack squat': ['Dos et épaules collés à la machine, pieds largeur d’épaules sur la plateforme.', 'Descends jusqu’à ce que les cuisses soient parallèles, puis pousse.', 'Ne décolle pas les talons et ne verrouille pas les genoux.'],
 'Leg curl assis': ['Assis, cuisses bloquées, boudin au-dessus des talons.', 'Plie les genoux pour ramener les talons sous le siège, puis reviens lentement.', 'Ne donne pas d’élan.'],
 'Crunch poulie': ['À genoux face à la poulie haute, corde tenue près de la tête.', 'Enroule le buste vers le sol en contractant les abdos, puis remonte.', 'Ce sont les abdos qui tirent, pas les bras ni les hanches.'],
 'Crunch': ['Allongé sur le dos, genoux pliés, mains derrière la tête.', 'Enroule le haut du dos pour décoller les épaules, puis redescends.', 'Ne tire pas sur la nuque.'],
 'Squat avant': ['Barre sur l’avant des épaules, coudes hauts devant toi, pieds largeur d’épaules.', 'Descends entre tes hanches en gardant le buste droit, puis pousse fort dans le sol.', 'Ne laisse pas les coudes tomber : la barre roulerait vers l’avant.'],
 'Kickback triceps haltères': ['Buste penché, dos plat, bras collés le long du corps, coudes pliés.', 'Tends les bras vers l’arrière, marque une pause, puis plie lentement.', 'Seul l’avant-bras bouge : ne balance pas les coudes.'],
 'Tractions supination': ['Suspendu à la barre, paumes vers toi, mains largeur d’épaules.', 'Tire les coudes vers le bas jusqu’à passer le menton au-dessus de la barre, puis redescends lentement.', 'Ne te balance pas et ne laisse pas les épaules remonter aux oreilles.'],
 'Soulevé de terre sumo': ['Pieds très écartés, pointes vers l’extérieur, mains entre les jambes, dos plat.', 'Pousse le sol avec les jambes en gardant la barre contre toi, puis finis debout, hanches tendues.', 'Ne laisse pas les genoux rentrer ni le dos s’arrondir.'],
 'Good morning': ['Barre posée sur le haut du dos, genoux légèrement pliés.', 'Recule les fesses en penchant le buste, dos plat, puis reviens en serrant les fessiers.', 'Prends léger et arrête la descente dès que le dos veut s’arrondir.'],
 'Curl inversé barre': ['Debout, barre tenue paumes vers le bas, coudes collés au corps.', 'Monte la barre vers les épaules, puis redescends lentement.', 'Ne casse pas les poignets : garde-les droits.'],
 'Curl concentré': ['Assis, jambes écartées, coude calé contre l’intérieur de la cuisse.', 'Monte l’haltère vers l’épaule, puis redescends lentement. Change de bras.', 'Ne décolle pas le coude et ne donne pas d’élan avec le dos.'],
 'Mollets assis': ['Assis, pointes de pieds sur une cale, un haltère posé sur chaque genou.', 'Monte sur la pointe des pieds, marque une pause, puis descends les talons sous la cale.', 'Va jusqu’en bas à chaque répétition, sans rebondir.'],
 'Adducteurs machine': ['Assis, dos contre le dossier, coussins à l’intérieur des genoux.', 'Rapproche les cuisses en serrant, puis laisse revenir lentement.', 'Ne laisse pas les poids claquer et n’ouvre pas plus loin que ton confort.'],
 'Extension lombaire au banc': ['Hanches sur le coussin, chevilles bloquées, bras croisés sur la poitrine.', 'Descends le buste dos droit, puis remonte jusqu’à l’alignement avec les jambes.', 'Ne te cambre pas en haut : arrête-toi quand le corps est droit.'],
 'Relevé de genoux suspendu': ['Suspendu à la barre, bras tendus, épaules actives.', 'Monte les genoux vers la poitrine en enroulant le bassin, puis redescends lentement.', 'Ne te balance pas : attends d’être stable avant de repartir.'],
 'Pallof press': ['De profil à la poulie, poignée contre la poitrine, pieds écartés.', 'Tends les bras devant toi, tiens 2 secondes, puis ramène les mains. Fais les deux côtés.', 'Ne laisse pas le câble te faire tourner : c’est tout l’exercice.'],
 'Bûcheron à la poulie': ['De profil à la poulie haute, poignée tenue à deux mains, bras presque tendus.', 'Tire en diagonale vers la hanche opposée en tournant le buste, puis reviens lentement. Fais les deux côtés.', 'Tourne avec le buste et les hanches, pas seulement avec les bras.'],
 'Écarté poulie basse': ['Entre deux poulies basses, un pas en avant, paumes vers l’avant.', 'Monte les mains devant toi jusqu’à hauteur de poitrine, puis redescends lentement.', 'Garde les coudes à peine pliés, sans hausser les épaules.'],
 'Rotation externe élastique': ['Debout, coudes collés au corps et pliés à 90°, élastique tendu entre les mains.', 'Écarte les mains sans décoller les coudes, puis reviens lentement.', 'Prends un élastique léger : le mouvement doit rester doux pour l’épaule.'],
 'Pull-apart élastique': ['Debout, bras tendus devant toi, élastique tenu à deux mains.', 'Écarte les bras jusqu’à toucher la poitrine avec l’élastique, en serrant les omoplates, puis reviens.', 'Ne hausse pas les épaules et ne cambre pas le dos.'],
 'Rowing élastique assis': ['Assis au sol, jambes devant toi, élastique passé derrière les pieds.', 'Tire les mains vers le ventre en serrant les omoplates, puis reviens lentement.', 'Vérifie que l’élastique est bien calé et garde le dos droit.'],
 'Crunch vélo': ['Sur le dos, mains derrière la tête, jambes décollées du sol.', 'Rapproche un coude du genou opposé pendant que l’autre jambe se tend, puis change de côté.', 'Va lentement et ne tire pas sur la nuque.'],
 'Crunch inversé': ['Sur le dos, genoux pliés au-dessus des hanches, bras le long du corps.', 'Enroule le bassin pour décoller les fesses du sol, puis redescends lentement.', 'Ne lance pas les jambes : ce sont les abdos qui montent le bassin.'],
 'Crunch jambes levées': ['Sur le dos, jambes tendues vers le plafond, bras levés.', 'Monte les mains vers les pieds en décollant les épaules, puis redescends.', 'Garde la nuque longue et le bas du dos au sol.'],
 'Battements de jambes': ['Sur le dos, bras le long du corps, jambes tendues juste au-dessus du sol.', 'Monte et descends les jambes l’une après l’autre, par petits battements.', 'Si le bas du dos se creuse, lève les jambes plus haut.'],
 'Hollow (gainage sur le dos)': ['Sur le dos, bras tendus derrière la tête, jambes tendues.', 'Décolle les épaules et les jambes, puis tiens la position en respirant.', 'Le bas du dos reste collé au sol : plie les genoux si c’est trop dur.'],
 'Gainage pieds écartés (plank jack)': ['En haut d’une pompe, mains sous les épaules, pieds joints.', 'Écarte les pieds d’un petit saut, puis ramène-les. Version douce : un pied après l’autre.', 'Ne laisse pas les hanches monter et descendre.'],
 'Roue abdominale': ['À genoux, mains sur la roue sous les épaules, ventre serré.', 'Roule vers l’avant aussi loin que tu tiens le dos droit, puis reviens avec les abdos.', 'Ne laisse pas le bas du dos se creuser : va moins loin au début.'],
 'Hip thrust une jambe': ['Haut du dos sur le banc, un pied au sol, l’autre genou levé.', 'Pousse dans le talon pour monter les hanches, serre le fessier, puis redescends. Change de jambe.', 'Garde les hanches au même niveau des deux côtés.'],
 'Fentes croisées': ['Debout, pieds largeur de hanches, mains devant la poitrine.', 'Recule une jambe en la croisant derrière l’autre, plie les genoux, puis reviens. Change de côté.', 'Le genou avant reste dans l’axe du pied.'],
 'Jumping jacks': ['Debout, pieds joints, bras le long du corps.', 'Saute en écartant les pieds et en levant les bras, puis reviens d’un saut.', 'Atterris souple, genoux un peu pliés.'],
 'Montées de genoux': ['Debout, buste droit, bras pliés.', 'Monte les genoux à hauteur de hanches l’un après l’autre, sur un rythme vif.', 'Reste grand : ne te penche pas en arrière.'],
 'Corde à sauter': ['Coudes près du corps, une poignée dans chaque main, corde derrière toi.', 'Fais tourner la corde avec les poignets et saute juste assez pour la laisser passer.', 'Petits sauts sur l’avant du pied. Pas de corde ? Fais le même geste sans.'],
 'Dead bug': ['Sur le dos, bras vers le plafond, genoux pliés au-dessus des hanches.', 'Descends un bras et la jambe opposée près du sol, reviens, puis change de côté.', 'Le bas du dos reste collé au sol tout le long.'],
 'Bird dog': ['À quatre pattes, mains sous les épaules, genoux sous les hanches.', 'Tends un bras devant et la jambe opposée derrière, tiens 2 secondes, puis change.', 'Garde le bassin à plat, comme si un verre était posé dessus.'],
 'Chat-vache': ['À quatre pattes, mains sous les épaules, dos plat.', 'Arrondis le dos en soufflant, puis creuse-le doucement en inspirant.', 'Va lentement et reste dans une amplitude confortable.'],
 'Nage au sol': ['À plat ventre, bras tendus devant toi, regard vers le sol.', 'Lève un bras et la jambe opposée, puis change de côté, comme si tu nageais.', 'Garde la nuque longue et ne cherche pas à monter très haut.'],
 'Genou-coude debout': ['Debout, mains derrière la tête, coudes ouverts.', 'Monte un genou en enroulant le buste vers lui, reviens droit, puis change de côté.', 'Ne tire pas sur la nuque.'],
 'Talons-fesses': ['Debout, buste droit, bras pliés.', 'Ramène un talon vers les fesses, puis l’autre, en gardant le rythme.', 'Garde les genoux vers le bas, sans les avancer.'],
 'Jumping jacks sans saut': ['Debout, pieds joints, bras le long du corps.', 'Fais un pas sur le côté en levant les bras, reviens, puis change de côté.', 'Garde les genoux souples et avance à ton rythme.'],
 'Patineur': ['Debout, genoux souples, buste légèrement penché.', 'Passe une jambe derrière l’autre en pliant le genou avant, puis change de côté en balançant les bras.', 'Le genou qui porte reste dans l’axe du pied.'],
 'Boxe dans le vide': ['Debout, pieds écartés, poings devant le visage.', 'Tends un poing devant toi, reviens en garde, puis envoie l’autre.', 'Ne claque pas les coudes : garde-les à peine pliés en bout de geste.'],
 'Abduction allongé sur le côté': ['Allongé sur le côté, tête sur le bras, jambes tendues l’une sur l’autre.', 'Monte la jambe du dessus, marque une pause, puis redescends lentement. Change de côté.', 'Garde les hanches l’une au-dessus de l’autre, sans basculer en arrière.'],
 'Curl élastique': ['Debout, élastique sous les pieds, une poignée dans chaque main, paumes vers l’avant.', 'Monte les mains vers les épaules sans bouger les coudes, puis redescends lentement.', 'Contrôle bien le retour : l’élastique ne doit pas te ramener d’un coup.'],
 'Développé militaire élastique': ['Debout, élastique sous les pieds, mains à hauteur d’épaules, paumes vers l’avant.', 'Pousse les mains au-dessus de la tête, puis redescends lentement aux épaules.', 'Serre le ventre et les fessiers pour ne pas cambrer.'],
 'Élévations latérales élastique': ['Debout, élastique sous les pieds, bras le long du corps.', 'Monte les bras sur les côtés jusqu’à hauteur d’épaules, puis redescends lentement.', 'Ne hausse pas les épaules et garde les coudes à peine pliés.'],
 'Soulevé de terre roumain élastique': ['Debout sur l’élastique, une extrémité dans chaque main, genoux à peine pliés.', 'Recule les fesses en gardant le dos plat, puis reviens debout en serrant les fessiers.', 'Garde les mains près des jambes et arrête la descente si le dos s’arrondit.'],
 'Push press barre': ['Barre sur l’avant des épaules, pieds largeur de hanches.', 'Plie un peu les genoux, pousse fort dans les jambes et finis le geste avec les bras.', 'Garde le buste droit pendant la flexion et serre le ventre en haut.'],
 'Pont fessier grenouille': ['Sur le dos, plantes de pieds collées, genoux ouverts sur les côtés.', 'Monte les hanches en serrant les fessiers, marque une pause, puis redescends.', 'Monte avec les fessiers, sans creuser le bas du dos.'],
 'Sit-up': ['Sur le dos, genoux pliés, pieds à plat, bras vers l’avant.', 'Enroule le dos pour monter jusqu’à être assis, puis redescends vertèbre par vertèbre.', 'Ne te lance pas avec les bras et garde les pieds au sol.'],
 'V-up (portefeuille)': ['Allongé sur le dos, bras tendus derrière la tête, jambes tendues.', 'Monte en même temps les jambes et le buste pour rapprocher les mains des pieds, puis redescends lentement.', 'Trop dur ? Plie les genoux. Arrête si tu sens le bas du dos tirer.'],
 'Gainage latéral jambe levée': ['Sur un avant-bras, coude sous l’épaule, corps aligné de la tête aux pieds.', 'Monte la jambe du dessus, tiens un instant, puis redescends sans laisser tomber les hanches. Change de côté.', 'Garde les hanches hautes et l’épaule loin de l’oreille.'],
 'Fentes sautées': ['En fente, un pied devant, buste droit, ventre serré.', 'Saute et change de jambe en l’air, puis atterris souple en fente.', 'Genoux ou chevilles fragiles : fais plutôt des fentes arrière.'],
 'Squat une jambe (pistol)': ['Debout sur une jambe, l’autre tendue devant toi, bras vers l’avant.', 'Descends lentement en gardant le talon au sol, puis remonte. Change de jambe.', 'Tiens-toi à un appui ou descends sur une chaise pour débuter.'],
 'Saut sur caisse': ['Debout face à une caisse stable, pieds largeur de hanches.', 'Plie les jambes, saute des deux pieds sur la caisse, puis redresse-toi. Redescends en marchant.', 'Commence par une caisse basse et atterris en douceur, pied entier dessus.'],
 'Planche inversée': ['Assis, jambes tendues, mains au sol derrière toi.', 'Pousse dans les mains et les talons pour monter les hanches, corps aligné, puis tiens.', 'Garde les épaules loin des oreilles et serre les fessiers.'],
 'Ciseaux de jambes': ['Sur le dos, tête et épaules décollées, jambes tendues au-dessus du sol.', 'Écarte les jambes puis croise-les, une fois l’une dessus, une fois l’autre.', 'Si le bas du dos se creuse, lève les jambes plus haut.'],
 'Gainage ours (à quatre pattes)': ['À quatre pattes, mains sous les épaules, genoux sous les hanches, orteils au sol.', 'Décolle les genoux de quelques centimètres et tiens en respirant.', 'Garde le dos plat et les hanches à hauteur des épaules.']
};
// Remplacements : mêmes muscles, autre matériel (le même type de mesure : reps ou secondes)
const ALT = [
 [['Développé couché', 2.5], ['Développé couché haltères', 2], ['Développé incliné haltères', 2], ['Développé couché haltères au sol', 2], ['Pompes', 0], ['Pompes sur les genoux', 0], ['Pompes pieds surélevés', 0], ['Développé incliné barre', 2.5], ['Pompes larges', 0], ['Développé assis machine', 2.5], ['Dips', 0]],
 [['Développé militaire haltères', 2], ['Développé militaire barre', 2.5], ['Développé Arnold', 2], ['Pompes piquées (pike)', 0], ['Développé épaules machine', 2.5]],
 [['Extension triceps corde', 2.5], ['Barre au front', 2.5], ['Extension triceps barre poulie', 2.5], ['Extension triceps haltère', 1], ['Dips sur chaise', 0], ['Pompes diamant', 0]],
 [['Tirage vertical', 2.5], ['Tirage vertical prise serrée', 2.5], ['Tirage élastique', 0], ['Rowing inversé sous une table', 0]],
 [['Rowing assis poulie', 2.5], ['Rowing haltère', 2], ['Rowing barre', 2.5], ['Rowing inversé sous une table', 0], ['Tirage élastique', 0], ['Rowing deux haltères buste penché', 2]],
 [['Face pull', 2.5], ['Oiseau haltères', 1], ['Y-T-W au sol', 0]],
 [['Curl biceps haltères', 1], ['Curl marteau', 1], ['Curl barre', 2.5], ['Curl pupitre', 2.5], ['Curl poulie', 2.5], ['Curl incliné haltères', 1]],
 [['Squat', 2.5], ['Squat gobelet', 2], ['Presse à cuisses', 5], ['Squat sumo haltère', 2], ['Squat pause', 0]],
 [['Soulevé de terre roumain', 2.5], ['Soulevé de terre roumain haltères', 2], ['Soulevé de terre roumain une jambe', 1], ['Leg curl', 2.5]],
 [['Hip thrust', 5], ['Hip thrust haltère', 2], ['Pont fessier', 0], ['Pont fessier élastique', 0], ['Pont fessier une jambe', 0]],
 [['Fentes haltères', 2], ['Fentes bulgares', 1], ['Fentes bulgares (chaise)', 0], ['Fentes arrière', 0], ['Fentes arrière haltères', 1], ['Fentes marchées haltères', 1], ['Fentes marchées', 0], ['Step-up haltères', 1], ['Step-up sur chaise', 0], ['Presse à cuisses unilatérale', 2.5], ['Fentes latérales', 0], ['Fentes avant', 0]],
 [['Leg extension', 2.5], ['Squat sumo pulsé', 0]],
 [['Mollets debout', 5], ['Mollets une jambe', 0]],
 [['Abduction machine', 2.5], ['Abduction élastique', 0], ['Clamshell élastique', 0], ['Clamshell', 0], ['Fire hydrant', 0]],
 [['Kickback fessier poulie', 1], ['Kickback élastique', 0], ['Donkey kick', 0], ['Donkey kick élastique', 0]],
 [['Gainage', 0], ['Gainage latéral', 0], ['Mountain climbers', 0], ['Gainage épaules touchées', 0], ['Chaise contre le mur', 0]],
 [['Crunch', 0], ['Superman', 0], ['Relevé de jambes', 0]],
 [['Élévations latérales', 1], ['Élévations latérales poulie', 1], ['Élévations frontales', 1]], [['Écarté poulie', 2.5], ['Pec deck (butterfly)', 2.5], ['Écarté haltères', 1], ['Pompes', 0]],
 [['Ergomètre à ski', 0], ['Kettlebell swing', 2], ['Tirage élastique', 0]],
 [['Poussée de traîneau', 10], ['Presse à cuisses', 5], ['Fentes marchées', 0]],
 [['Tirage de traîneau', 10], ['Rowing assis poulie', 2.5], ['Rowing haltère', 2]],
 [['Rameur', 0], ['Vélo', 0]],
 [['Lancer de balle au mur', 1], ['Thruster haltères', 1], ['Squat sauté', 0]],
 [['Fentes marchées avec sac', 5], ['Fentes marchées haltères', 1], ['Fentes marchées', 0]],
 [['Thruster haltères', 1], ['Squat sauté', 0]],
 [['Burpees sautés en avant', 0], ['Burpees', 0]]
];
const altsOf = name => (ALT.find(g => g.some(([n]) => n === name)) || []).filter(([n]) => n !== name);

// Objectif : ajuste reps et repos du programme
const GOALS = { muscle: 'Prendre du muscle', force: 'Devenir plus fort', perte: 'Perdre du poids', tonif: 'Me tonifier', cardio: 'Cardio + renfo', course: 'Courir mieux' };
/* Renfo coureur : 2 ou 3 séances courtes, jambes sur une jambe, fessiers, mollets, gainage (moins de blessures, foulée plus efficace).
   Les courses elles-mêmes arrivent d'Apple Santé ou de Strava et relèvent l'objectif kcal des jours de sortie. */
const RUN = {
 salle: [dy('Renfo coureur A', X('Fentes bulgares', 3, 8, 10, 2, 90), X('Soulevé de terre roumain', 3, 8, 10, 2.5, 90), X('Hip thrust', 3, 10, 12, 5, 90), X('Mollets une jambe', 3, 12, 15, 0, 45), X('Gainage', 3, 30, 60, 0, 45, 's')),
  dy('Renfo coureur B', X('Squat', 3, 5, 8, 2.5, 120), X('Step-up haltères', 3, 8, 10, 2, 90), X('Pont fessier une jambe', 3, 10, 15, 0, 45), X('Gainage latéral', 3, 20, 45, 0, 45, 's'), X('Mollets une jambe', 3, 12, 15, 0, 45))],
 H: [dy('Renfo coureur A', Y('Fentes bulgares', 3, 8, 12, 1, 90), Y('Soulevé de terre roumain haltères', 3, 8, 12, 2, 90), Y('Hip thrust haltère', 3, 10, 15, 2), Y('Mollets une jambe', 3, 12, 20), Y('Gainage', 3, 30, 60, 0, 45, 's')),
  dy('Renfo coureur B', Y('Squat gobelet', 3, 8, 12, 2, 90), Y('Step-up haltères', 3, 8, 12, 1, 90), Y('Pont fessier une jambe', 3, 10, 15, 0, 45), Y('Gainage latéral', 3, 20, 45, 0, 45, 's'), Y('Mollets une jambe', 3, 12, 20))],
 P: [dy('Renfo coureur A', Y('Fentes bulgares (chaise)', 3, 10, 15), Y('Pont fessier une jambe', 3, 10, 15, 0, 45), Y('Squat', 3, 15, 25), Y('Mollets une jambe', 3, 15, 25, 0, 45), Y('Gainage', 3, 30, 60, 0, 45, 's')),
  dy('Renfo coureur B', Y('Step-up sur chaise', 3, 12, 15), Y('Fentes latérales', 3, 10, 15), Y('Chaise contre le mur', 3, 30, 60, 0, 45, 's'), Y('Gainage latéral', 3, 20, 45, 0, 45, 's'), Y('Mollets une jambe', 3, 15, 25, 0, 45))]
};
const runProg = (eq, n) => { const k = RUN[eq] || RUN.salle; n = n >= 3 ? 3 : 2;
 return { name: `Renfo coureur · ${n} séances/sem.${eq !== 'salle' ? ' · ' + (eq === 'P' ? 'sans matériel' : 'maison') : ''}`, g: 'run', n, eq, goal: 'course', days: Array.from({ length: n }, (_, i) => structuredClone(k[i % 2])) }; };
/* Programmes de force (séances complètes) et cardio + renfo. k = type de séance pour le même mouvement (volume, léger, record...) */
const K = (o, k, n) => ({ ...o, k, ...(n ? { kn: n } : {}) });
const FORCE = {
 depart: { n: 'Départ force', lvl: 'Débutant', per: 3, txt: 'Séances A et B en alternance, 3 fois par semaine avec un jour de repos entre chaque. Réussis les 5 reps de chaque série : la charge monte dès la séance suivante.', days: [
  dy('Séance A', X('Squat', 3, 5, 5, 2.5, 180), X('Développé couché', 3, 5, 5, 2.5, 180), X('Rowing barre', 3, 5, 5, 2.5, 150), X('Gainage', 2, 30, 60, 0, 60, 's')),
  dy('Séance B', X('Squat', 3, 5, 5, 2.5, 180), X('Développé militaire barre', 3, 5, 5, 2.5, 150), X('Soulevé de terre', 1, 5, 5, 5, 180), X('Tirage vertical', 3, 8, 12, 2.5, 90))] },
 paliers: { n: 'Paliers', lvl: 'Débutant confirmé', per: 4, txt: 'Chaque séance : un mouvement lourd (5 × 3), un moyen (3 × 10), un accessoire (3 × 15). Quand tu bloques, l’appli te fait changer de palier au lieu de baisser.', days: [
  dy('Jour 1 · squat lourd', { ...X('Squat', 5, 3, 3, 5, 180), t1: 1 }, X('Développé couché', 3, 10, 10, 2.5, 120), X('Tirage vertical', 3, 15, 20, 2.5, 60)),
  dy('Jour 2 · couché lourd', { ...X('Développé couché', 5, 3, 3, 2.5, 180), t1: 1 }, X('Squat', 3, 10, 10, 5, 120), X('Rowing haltère', 3, 15, 20, 2, 60)),
  dy('Jour 3 · militaire lourd', { ...X('Développé militaire barre', 5, 3, 3, 2.5, 180), t1: 1 }, X('Soulevé de terre', 3, 10, 10, 5, 150), X('Tirage vertical', 3, 15, 20, 2.5, 60)),
  dy('Jour 4 · soulevé de terre lourd', { ...X('Soulevé de terre', 5, 3, 3, 5, 180), t1: 1 }, X('Développé militaire barre', 3, 10, 10, 2.5, 120), X('Rowing haltère', 3, 15, 20, 2, 60))] },
 texas: { n: 'Semaine lourde, légère, record', lvl: 'Intermédiaire', per: 3, txt: 'Lundi gros volume, mercredi récupération, vendredi record sur 5 reps, et repos entre ces jours. Chaque type de séance a sa propre charge.', days: [
  dy('Lundi · volume', K(X('Squat', 5, 5, 5, 2.5, 180), 'vol', 'volume'), K(X('Développé couché', 5, 5, 5, 2.5, 180), 'vol', 'volume'), K(X('Soulevé de terre', 1, 5, 5, 5, 180), 'vol', 'volume')),
  dy('Mercredi · léger', K(X('Squat', 2, 5, 5, 2.5, 120), 'leg', 'léger'), K(X('Développé militaire barre', 3, 5, 5, 1.25, 150), 'vol'), X('Tirage vertical', 3, 8, 12, 2.5, 90), X('Gainage', 3, 30, 60, 0, 60, 's')),
  dy('Vendredi · record', K(X('Squat', 1, 5, 5, 2.5, 240), 'rec', 'record'), K(X('Développé couché', 1, 5, 5, 2.5, 240), 'rec', 'record'), X('Rowing barre', 3, 5, 5, 2.5, 150))] },
 ondule: { n: 'Ondulé', lvl: 'Intermédiaire à avancé', per: 4, txt: 'Chaque mouvement est fait lourd (3 à 5 reps), moyen (6 à 8) et léger (10 à 12) dans la semaine. Garde toujours 1 à 2 reps en réserve.', days: [
  dy('Jour 1 · squat lourd, couché moyen', K(X('Squat', 4, 3, 5, 2.5, 180), 'lourd', 'lourd'), K(X('Développé couché', 4, 6, 8, 2.5, 150), 'moyen', 'moyen'), X('Rowing assis poulie', 3, 8, 10, 2.5, 120)),
  dy('Jour 2 · soulevé de terre lourd, militaire moyen', K(X('Soulevé de terre', 3, 3, 5, 5, 210), 'lourd', 'lourd'), K(X('Développé militaire barre', 4, 6, 8, 1.25, 120), 'moyen', 'moyen'), X('Tirage vertical', 3, 8, 12, 2.5, 90)),
  dy('Jour 3 · couché lourd, squat moyen', K(X('Développé couché', 4, 3, 5, 2.5, 180), 'lourd', 'lourd'), K(X('Squat', 4, 6, 8, 2.5, 150), 'moyen', 'moyen'), X('Rowing haltère', 3, 10, 12, 2, 90)),
  dy('Jour 4 · léger', K(X('Squat', 3, 10, 12, 2.5, 120), 'leger', 'léger'), K(X('Développé couché', 3, 10, 12, 2.5, 90), 'leger', 'léger'), K(X('Soulevé de terre roumain', 3, 8, 10, 2.5, 120), 'leger'), X('Gainage', 3, 30, 60, 0, 60, 's'))] }
};
FORCE.fv = { n: 'Force + volume', lvl: 'Intermédiaire', per: 4, txt: 'Deux jours lourds pour la force, deux jours avec plus de reps pour le muscle. Haut et bas du corps en alternance. Garde 1 à 2 reps en réserve.', days: [
 dy('Haut lourd', X('Développé couché', 4, 4, 6, 2.5, 180), X('Rowing barre', 4, 5, 8, 2.5, 150), X('Développé militaire barre', 3, 5, 8, 1.25, 120), X('Tirage vertical', 3, 6, 8, 2.5, 120), X('Barre au front', 2, 8, 10, 1.25, 90)),
 dy('Bas lourd', X('Squat', 4, 4, 6, 2.5, 180), X('Soulevé de terre', 3, 4, 6, 5, 210), X('Presse à cuisses', 3, 6, 8, 5, 150), X('Mollets debout', 3, 8, 12, 5, 60), X('Gainage', 3, 30, 60, 0, 45, 's')),
 dy('Haut volume', X('Développé incliné haltères', 4, 8, 12, 2, 90), X('Rowing assis poulie', 4, 10, 12, 2.5, 90), X('Élévations latérales', 3, 12, 15, 1, 60), X('Tirage vertical prise serrée', 3, 10, 12, 2.5, 90), X('Curl biceps haltères', 3, 10, 12, 1, 60), X('Extension triceps corde', 3, 10, 15, 2.5, 60)),
 dy('Bas volume', X('Fentes bulgares', 3, 8, 12, 1, 90), X('Soulevé de terre roumain', 3, 8, 10, 2.5, 120), X('Hip thrust', 3, 8, 12, 5, 90), X('Leg curl', 3, 10, 15, 2.5, 60), X('Leg extension', 3, 12, 15, 2.5, 60), X('Crunch', 3, 12, 20, 0, 45))
] };
const C = (ex, s, sec, r = 20) => X(ex, s, Math.round(sec * 0.75), sec, 0, r, 's');
const CARDIO = {
 brule: { n: 'Brûle-graisses 30 min', per: 3, txt: 'Circuit : 40 secondes d’effort, 20 secondes pour changer, puis 10 minutes de cardio au choix.', days: [
  dy('Circuit A', C('Squat sauté', 4, 40), C('Pompes', 4, 40), C('Mountain climbers', 4, 40), C('Fentes arrière', 4, 40), C('Gainage', 4, 40), C('Vélo ou rameur', 1, 600, 60)),
  dy('Circuit B', C('Burpees', 4, 40), C('Rowing haltère', 4, 40), C('Squat gobelet', 4, 40), C('Kettlebell swing', 4, 40), C('Gainage latéral', 4, 30), C('Vélo ou rameur', 1, 600, 60))] },
 hybride: { n: 'Course + renfo', per: 4, txt: '2 séances de renfo ici, et 2 sorties (une fractionnée, une longue) qui arrivent d’Apple Santé ou de Strava.', days: [
  dy('Renfo A', X('Squat gobelet', 3, 8, 12, 2, 90), X('Fentes bulgares', 3, 8, 10, 1, 90), X('Soulevé de terre roumain haltères', 3, 8, 12, 2, 90), X('Mollets une jambe', 3, 12, 15, 0, 45), X('Gainage', 3, 30, 60, 0, 45, 's')),
  dy('Renfo B', X('Step-up haltères', 3, 8, 12, 1, 90), X('Pont fessier une jambe', 3, 10, 15, 0, 45), X('Pompes', 3, 8, 15, 0, 60), X('Rowing haltère', 3, 10, 12, 2, 60), X('Gainage latéral', 3, 20, 45, 0, 45, 's'))] },
 maison: { n: 'Maison sans matériel', eq: 'P', per: 3, txt: 'Poids du corps uniquement. Les exercices changent à chaque tour (versions A, B, C, D) ; quand tu réussis le haut de la fourchette, ralentis la descente.', days: [
  dy('Corps entier A', X('Squat', 3, 15, 25, 0, 60), X('Pompes sur les genoux', 3, 8, 15, 0, 60), X('Fentes arrière', 3, 10, 15, 0, 60), X('Superman', 3, 12, 15, 0, 45), C('Mountain climbers', 3, 30, 30)),
  dy('Corps entier B', X('Pont fessier', 3, 15, 25, 0, 45), X('Rowing inversé sous une table', 3, 6, 12, 0, 60), C('Chaise contre le mur', 3, 45, 45), X('Dips sur chaise', 3, 8, 12, 0, 60), C('Gainage', 3, 40, 40))] },
 kb: { n: 'Kettlebell ou haltères', eq: 'H', per: 3, txt: 'En circuit avec un seul poids : swings, squats, rowing, développé. Monte de poids quand tu fais toutes les reps facilement.', days: [
  dy('Circuit kettlebell A', X('Kettlebell swing', 4, 12, 20, 2, 45), X('Squat gobelet', 3, 10, 15, 2, 60), X('Rowing haltère', 3, 10, 12, 2, 45), X('Développé militaire haltères', 3, 8, 12, 2, 60), C('Gainage', 3, 40, 30)),
  dy('Circuit kettlebell B', X('Kettlebell swing', 4, 12, 20, 2, 45), X('Fentes arrière haltères', 3, 10, 12, 1, 60), X('Soulevé de terre roumain haltères', 3, 10, 12, 2, 60), X('Pompes', 3, 8, 15, 0, 45), C('Gainage latéral', 3, 30, 30))] },
 fitness: { n: 'Condition physique hybride', per: 3, txt: 'Comme les compétitions de fitness hybride : cardio et stations de force qui s’enchaînent. Note ton temps total pour te comparer.', days: [
  dy('Stations A', C('Vélo ou rameur', 4, 240, 60), X('Fentes marchées', 4, 20, 20, 0, 60), C('Burpees', 4, 45, 60), X('Kettlebell swing', 4, 15, 20, 2, 60)),
  dy('Stations B', C('Vélo ou rameur', 4, 240, 60), X('Squat gobelet', 4, 15, 20, 2, 60), C('Port de charges (marche avec haltères)', 4, 60, 60), C('Mountain climbers', 4, 40, 40))] },
 doux: { n: 'Rameur ou vélo + gainage', per: 2, txt: 'Pour débuter ou reprendre en douceur : 20 minutes de cardio tranquille, puis du gainage. Doux pour les articulations.', days: [
  dy('Cardio doux + gainage', C('Vélo ou rameur', 1, 1200, 60), C('Gainage', 3, 30, 45), C('Gainage latéral', 3, 20, 45), X('Pont fessier', 3, 12, 15, 0, 45)),
  dy('Cardio doux + dos', C('Vélo ou rameur', 1, 1200, 60), X('Superman', 3, 12, 15, 0, 45), X('Y-T-W au sol', 3, 8, 12, 0, 45), C('Gainage', 3, 30, 45))] }
};

/* Programmes simples : la liste courte de la page Programmes.
   plus: true = réservé à Forme+ (tant que les verrous d'abonnement sont éteints, tout reste gratuit). C'est le seul endroit à changer. */
const CF = (ex, s, sec, r, kn) => ({ ex, s, lo: sec, hi: sec, r, u: 's', ...(kn ? { kn } : {}) });
const EASY = min => { const f = ex => CF(ex, 1, min * 60, 60, `${min} min, tu peux parler`); return { ...f('Tapis en marche inclinée'), fm: [f('Tapis en marche inclinée'), f('Elliptique'), f('Tapis en marche inclinée'), f('Vélo')] }; };
const OUT = min => CF('Marche rapide ou course', 1, min * 60, 60, `${min} min, tu peux parler`);
const INTV = fm => ({ ...fm[0], fm });
const MX_INT = INTV([CF('Elliptique', 10, 30, 30, '30 s vite · 30 s lent'), CF('Escalier (stairmaster)', 8, 45, 45, '45 s vite · 45 s lent'), CF('Vélo', 8, 60, 60, '1 min vite · 1 min lent'), CF('Tapis en marche inclinée', 6, 90, 60, '90 s pente forte · 1 min lent')]);
const MX_WARM = CF('Vélo', 1, 300, 60, '5 min facile');
const clone = d => structuredClone(d);
/* ---------- Séances écrites une par une. Règles : un jour a un seul rôle (haut, bas, corps entier…), les gros mouvements d'abord,
   et deux jours qui se suivent ne retravaillent pas le même muscle. « Nom:séries:min-max », séries = niveau intermédiaire. ---------- */
const SUP = [X('Barre au front', 3, 8, 12, 2.5, 90), X('Développé Arnold', 3, 8, 12, 2, 90), X('Rowing deux haltères buste penché', 3, 8, 12, 2, 90), X('Pompes diamant', 3, 6, 15, 0, 90), X('Pompes larges', 3, 8, 15, 0, 90), X('Gainage épaules touchées', 3, 20, 40, 0, 45, 's')];
const BIB = () => { const m = {}; [...Object.values(EXL), ...SUP, ...['H', 'P'].flatMap(e => Object.values(HOME[e]).flatMap(d => d.ex))].forEach(x => { m[x.ex] = m[x.ex] || x; }); return m; };
const T = (n, l) => ({ n, l: l.split('|') });
const SEA = {
 salle: {
  fa: T('Corps entier A', 'Squat:3:6-10|Développé couché:3:6-10|Tirage vertical:3:8-12|Leg curl:3:10-15|Élévations latérales:3:12-15|Curl biceps haltères:2:10-12|Extension triceps corde:2:10-15'),
  fb: T('Corps entier B', 'Soulevé de terre roumain:3:8-10|Développé militaire haltères:3:8-12|Rowing assis poulie:3:8-12|Presse à cuisses:3:10-12|Développé incliné haltères:3:8-12|Gainage:3:30-60'),
  fc: T('Corps entier C', 'Fentes haltères:3:10-12|Développé couché haltères:3:8-12|Rowing haltère:3:8-12|Leg curl:3:10-15|Hip thrust:3:8-12|Élévations latérales:2:12-15|Curl marteau:2:10-12|Extension triceps corde:2:10-15'),
  ua: T('Haut du corps A', 'Développé couché:4:6-10|Rowing barre:4:6-10|Développé militaire haltères:3:8-12|Tirage vertical:3:8-12|Élévations latérales:3:12-15|Curl biceps haltères:2:10-12|Extension triceps corde:2:10-15'),
  la: T('Bas du corps A', 'Squat:4:6-10|Soulevé de terre roumain:3:8-10|Fentes haltères:3:10-12|Leg curl:3:10-15|Mollets debout:3:12-15|Gainage:3:30-60'),
  ub: T('Haut du corps B', 'Développé incliné haltères:4:8-12|Tirage vertical prise serrée:3:10-12|Rowing assis poulie:3:8-12|Développé couché haltères:3:8-12|Élévations latérales:3:12-15|Curl marteau:3:10-12|Extension triceps corde:3:10-15'),
  lb: T('Bas du corps B', 'Presse à cuisses:4:8-12|Hip thrust:3:8-12|Leg curl:3:10-15|Leg extension:3:12-15|Fentes bulgares:3:8-12|Mollets debout:3:12-15|Crunch:3:12-20'),
  push: T('Poussée · pecs, épaules, triceps', 'Développé militaire barre:4:6-10|Développé incliné haltères:3:8-12|Écarté poulie:3:12-15|Élévations latérales:3:12-15|Extension triceps corde:3:10-15'),
  pull: T('Tirage · dos, biceps', 'Tirage vertical:4:8-12|Rowing assis poulie:3:8-12|Rowing haltère:3:8-12|Curl biceps haltères:3:10-12|Curl marteau:2:10-12'),
  legs: T('Jambes · cuisses, fessiers', 'Presse à cuisses:4:8-12|Hip thrust:3:8-12|Fentes bulgares:3:8-12|Leg curl:3:10-15|Leg extension:3:12-15|Mollets debout:3:12-15'),
  g1: T('Bas du corps · fessiers, ischios', 'Hip thrust:4:8-12|Soulevé de terre roumain haltères:3:8-12|Fentes bulgares:3:8-12|Leg curl:3:10-15|Abduction machine:3:12-20'),
  g2: T('Bas du corps · cuisses, fessiers', 'Squat:4:6-10|Presse à cuisses:3:10-15|Fentes marchées haltères:3:10-12|Leg extension:3:12-15|Mollets debout:3:12-15'),
  g3: T('Fessiers + abdos', 'Pont fessier:3:12-15|Kickback fessier poulie:3:12-15|Step-up haltères:3:10-12|Abduction machine:3:15-20|Gainage:3:30-45'),
  h1: T('Haut du corps A · dos, épaules', 'Tirage vertical:3:10-12|Développé couché haltères:3:8-12|Rowing assis poulie:3:10-12|Élévations latérales:3:12-15|Extension triceps corde:2:12-15|Crunch:3:12-20'),
  h2: T('Haut du corps B · pecs, dos, bras', 'Développé incliné haltères:3:8-12|Rowing haltère:3:10-12|Développé militaire haltères:3:10-12|Tirage vertical prise serrée:3:10-12|Curl biceps haltères:2:10-12|Gainage:3:30-45'),
  d1: T('Corps entier · fessiers d’abord', 'Hip thrust:4:8-12|Squat:3:8-10|Leg curl:3:10-15|Tirage vertical:3:8-12|Développé couché haltères:3:8-12|Élévations latérales:3:12-15'),
  d2: T('Corps entier · fessiers, unilatéral', 'Soulevé de terre roumain haltères:3:8-12|Fentes bulgares:3:8-12|Abduction machine:3:12-20|Rowing assis poulie:3:8-12|Développé militaire haltères:3:8-12|Développé incliné haltères:3:8-12'),
  push2: T('Poussée B · pecs, épaules, triceps', 'Développé couché:4:6-10|Développé militaire haltères:3:8-12|Développé incliné haltères:3:8-12|Élévations latérales:3:12-15|Barre au front:3:8-12'),
  pull2: T('Tirage B · dos, biceps', 'Rowing barre:4:6-10|Tirage vertical prise serrée:3:10-12|Rowing haltère:3:8-12|Oiseau haltères:3:12-15|Curl marteau:3:10-12'),
  legs2: T('Jambes B · cuisses, gainage', 'Squat:4:6-10|Soulevé de terre roumain:3:8-10|Fentes haltères:3:10-12|Leg curl:3:10-15|Mollets debout:3:12-15|Gainage:3:30-60')
 },
 H: {
  fa: T('Corps entier A', 'Squat gobelet:4:8-12|Développé couché haltères au sol:3:8-12|Rowing haltère:3:8-12|Soulevé de terre roumain haltères:3:8-12|Élévations latérales:3:12-15|Curl biceps haltères:2:10-12|Extension triceps haltère:2:10-15'),
  fb: T('Corps entier B', 'Fentes bulgares:3:8-12|Développé militaire haltères:3:8-12|Rowing deux haltères buste penché:3:8-12|Hip thrust haltère:3:10-15|Pompes:3:8-15|Gainage:3:30-60'),
  fc: T('Corps entier C', 'Fentes arrière haltères:3:10-12|Développé couché haltères au sol:3:8-12|Tirage élastique:3:12-15|Soulevé de terre roumain haltères:3:10-12|Élévations latérales:2:12-15|Curl marteau:2:10-12|Extension triceps haltère:2:10-15|Crunch:3:12-20'),
  ua: T('Haut du corps A', 'Développé couché haltères au sol:4:8-12|Rowing haltère:4:8-12|Développé militaire haltères:3:8-12|Tirage élastique:3:12-15|Curl biceps haltères:2:10-12|Extension triceps haltère:2:10-15'),
  la: T('Bas du corps A', 'Squat gobelet:4:8-12|Soulevé de terre roumain haltères:3:8-12|Fentes arrière haltères:3:10-12|Mollets une jambe:3:12-20|Gainage:3:30-60'),
  ub: T('Haut du corps B', 'Pompes:4:8-15|Rowing deux haltères buste penché:4:8-12|Développé Arnold:3:8-12|Élévations latérales:3:12-15|Curl marteau:3:10-12|Extension triceps haltère:3:10-15'),
  lb: T('Bas du corps B', 'Fentes bulgares:4:8-12|Hip thrust haltère:3:10-15|Soulevé de terre roumain une jambe:3:8-12|Squat sumo haltère:3:12-15|Crunch:3:12-20'),
  d1: T('Corps entier · fessiers d’abord', 'Hip thrust haltère:4:10-15|Squat gobelet:3:8-12|Soulevé de terre roumain haltères:3:8-12|Rowing haltère:3:8-12|Développé couché haltères au sol:3:8-12'),
  d2: T('Corps entier · fessiers, unilatéral', 'Fentes bulgares:3:8-12|Abduction élastique:3:15-25|Soulevé de terre roumain une jambe:3:8-12|Tirage élastique:3:12-15|Développé militaire haltères:3:8-12'),
  push: T('Poussée · pecs, épaules, triceps', 'Développé couché haltères au sol:4:8-12|Développé militaire haltères:3:8-12|Pompes:3:8-15|Élévations latérales:3:12-15|Extension triceps haltère:3:10-15'),
  pull: T('Tirage · dos, biceps', 'Rowing haltère:4:8-12|Tirage élastique:3:12-15|Oiseau haltères:3:12-15|Curl biceps haltères:3:10-12|Curl marteau:2:10-12'),
  legs: T('Jambes · cuisses, fessiers', 'Squat gobelet:4:8-12|Soulevé de terre roumain haltères:3:8-12|Fentes bulgares:3:8-12|Hip thrust haltère:3:10-15|Mollets une jambe:3:12-20'),
  push2: T('Poussée B · pecs, épaules, triceps', 'Développé Arnold:4:8-12|Pompes:3:8-15|Développé couché haltères au sol:3:8-12|Élévations latérales:3:12-15|Extension triceps haltère:3:10-15'),
  pull2: T('Tirage B · dos, biceps', 'Rowing deux haltères buste penché:4:8-12|Tirage élastique:3:12-15|Rowing haltère:3:8-12|Curl marteau:3:10-12|Curl biceps haltères:2:10-12'),
  legs2: T('Jambes B · cuisses, gainage', 'Fentes arrière haltères:4:10-12|Soulevé de terre roumain une jambe:3:8-12|Squat sumo haltère:3:12-15|Step-up sur chaise:3:10-12|Gainage:3:30-60'),
  g1: T('Bas du corps · fessiers, ischios', 'Hip thrust haltère:4:10-15|Soulevé de terre roumain haltères:3:10-12|Fentes bulgares:3:8-12|Abduction élastique:3:15-25|Kickback élastique:3:15-20'),
  g2: T('Bas du corps · cuisses, fessiers', 'Squat gobelet:4:10-15|Fentes arrière haltères:3:10-12|Step-up sur chaise:3:10-12|Squat sumo haltère:3:12-15|Chaise contre le mur:3:30-60'),
  g3: T('Fessiers + abdos', 'Pont fessier élastique:3:15-20|Clamshell élastique:3:15-20|Donkey kick élastique:3:15-20|Crunch:3:15-20|Gainage:3:30-45'),
  h1: T('Haut du corps A · dos, épaules', 'Rowing haltère:3:10-12|Développé couché haltères au sol:3:8-12|Tirage élastique:3:12-15|Élévations latérales:3:12-15|Extension triceps haltère:2:10-15|Crunch:3:15-20'),
  h2: T('Haut du corps B · pecs, dos, bras', 'Pompes:3:8-15|Rowing deux haltères buste penché:3:8-12|Développé militaire haltères:3:10-12|Curl biceps haltères:2:10-12|Gainage:3:30-45')
 },
 P: {
  fa: T('Corps entier A', 'Squat:4:15-25|Pompes:4:8-20|Rowing inversé sous une table:4:6-15|Soulevé de terre roumain une jambe:3:8-12|Pompes piquées (pike):2:6-12|Gainage:3:30-60'),
  fb: T('Corps entier B', 'Fentes bulgares (chaise):3:10-15|Pompes pieds surélevés:3:6-15|Rowing inversé sous une table:3:6-15|Pont fessier une jambe:3:10-15|Dips sur chaise:3:8-15|Gainage latéral:3:20-45'),
  fc: T('Corps entier C', 'Fentes arrière:3:10-15|Pompes:3:8-20|Rowing inversé sous une table:3:6-15|Soulevé de terre roumain une jambe:3:8-12|Pompes piquées (pike):3:6-12|Superman:3:12-20|Mountain climbers:3:20-40'),
  ua: T('Haut du corps A', 'Pompes:4:8-20|Rowing inversé sous une table:4:6-15|Pompes piquées (pike):3:6-12|Dips sur chaise:3:8-15|Superman:3:12-20'),
  la: T('Bas du corps A', 'Squat:4:15-25|Soulevé de terre roumain une jambe:3:8-12|Fentes arrière:3:10-15|Mollets une jambe:3:15-25|Gainage:3:30-60'),
  ub: T('Haut du corps B', 'Pompes pieds surélevés:4:6-15|Rowing inversé sous une table:4:6-15|Pompes diamant:3:6-15|Y-T-W au sol:3:8-12|Curl serviette (isométrique):3:20-40'),
  lb: T('Bas du corps B', 'Fentes bulgares (chaise):4:10-15|Soulevé de terre roumain une jambe:3:8-12|Pont fessier une jambe:3:10-15|Chaise contre le mur:3:30-60|Crunch:3:15-20'),
  d1: T('Corps entier · fessiers d’abord', 'Pont fessier une jambe:4:10-15|Squat:3:15-25|Donkey kick:3:15-20|Pompes:3:8-20|Rowing inversé sous une table:3:6-15'),
  d2: T('Corps entier · fessiers, unilatéral', 'Fentes bulgares (chaise):3:10-15|Soulevé de terre roumain une jambe:3:8-12|Fire hydrant:3:15-20|Pompes piquées (pike):3:6-12|Rowing inversé sous une table:3:6-15'),
  push: T('Poussée · pecs, épaules, triceps', 'Pompes:4:8-20|Pompes pieds surélevés:3:6-15|Pompes piquées (pike):3:6-12|Dips sur chaise:3:8-15|Gainage:3:30-60'),
  pull: T('Tirage · dos, biceps', 'Rowing inversé sous une table:4:6-15|Superman:3:12-20|Y-T-W au sol:3:8-12|Curl serviette (isométrique):3:20-40|Gainage latéral:3:20-45'),
  legs: T('Jambes · cuisses, fessiers', 'Squat:4:15-25|Fentes bulgares (chaise):3:10-15|Pont fessier une jambe:3:10-15|Mollets une jambe:3:15-25|Chaise contre le mur:3:30-60'),
  push2: T('Poussée B · pecs, épaules, triceps', 'Pompes pieds surélevés:4:6-15|Pompes diamant:3:6-15|Pompes larges:3:8-15|Pompes piquées (pike):3:6-12|Gainage épaules touchées:3:20-40'),
  pull2: T('Tirage B · dos, biceps', 'Rowing inversé sous une table:4:6-15|Y-T-W au sol:3:8-12|Superman:3:12-20|Curl serviette (isométrique):3:20-40|Crunch:3:15-20'),
  legs2: T('Jambes B · cuisses, gainage', 'Fentes arrière:4:10-15|Soulevé de terre roumain une jambe:3:8-12|Fentes marchées:3:10-15|Mollets une jambe:3:15-25|Gainage:3:30-60'),
  g1: T('Bas du corps · fessiers, ischios', 'Pont fessier une jambe:4:10-15|Soulevé de terre roumain une jambe:3:8-12|Donkey kick:3:15-20|Fire hydrant:3:15-20|Fentes arrière:3:10-15'),
  g2: T('Bas du corps · cuisses, fessiers', 'Squat:4:15-25|Squat sumo pulsé:3:15-20|Fentes marchées:3:10-15|Chaise contre le mur:3:30-60|Squat sauté:3:8-15'),
  g3: T('Fessiers + abdos', 'Pont fessier:3:20-30|Clamshell:3:15-25|Donkey kick:3:15-20|Crunch:3:15-20|Gainage:3:30-45'),
  h1: T('Haut du corps A · dos, épaules', 'Rowing inversé sous une table:4:6-15|Pompes:3:8-20|Superman:3:12-20|Pompes piquées (pike):3:6-12|Crunch:3:15-20'),
  h2: T('Haut du corps B · pecs, dos, bras', 'Pompes pieds surélevés:3:6-15|Rowing inversé sous une table:3:6-15|Dips sur chaise:3:8-15|Curl serviette (isométrique):3:20-40|Gainage:3:30-45')
 }
};
/* Débutant : mouvements plus simples à apprendre et une série de moins sur les petits exercices. Confirmé : une série de plus sur les deux premiers. */
const SIMPLIFIE = { 'Rowing barre': 'Rowing assis poulie', 'Développé militaire barre': 'Développé militaire haltères', 'Soulevé de terre roumain': 'Soulevé de terre roumain haltères' };
function seance(eq, k, niv = 'inter') {
 const bib = BIB(), t = SEA[eq][k];
 return { n: t.n, ex: t.l.map((spec, i) => { let [n, s, r] = spec.split(':'); if (niv === 'debutant') n = SIMPLIFIE[n] || n; const [lo, hi] = r.split('-').map(Number), x = bib[n] || exoPerso(n);
  s = +s; if (niv === 'debutant' && i > 3) s = Math.max(2, s - 1); if (niv === 'confirme' && i < 2) s = Math.min(5, s + 1);
  return { ...x, s, lo, hi }; }) };
}
const seances = (eq, l, niv) => l.split(' ').map(k => seance(eq, k, niv));
const ENTIER = (eq, n, niv) => seances(eq, n <= 2 ? 'fa fb' : 'fa fb fc', niv);
const HAUTBAS = (eq, n, niv) => n >= 4 ? seances(eq, 'ua la ub lb', niv) : n === 3 ? [...seances(eq, 'ua la', niv), seance(eq, 'fc', niv)] : seances(eq, 'ua la', niv);
const FESSES = (eq, n, niv) => seances(eq, n <= 2 ? 'd1 d2' : ['g1 h1 g2', 'g1 h1 g2 h2', 'g1 h1 g2 h2 g3'][Math.min(n, 5) - 3], niv);
/* 5 jours : haut, bas, puis poussée, tirage, jambes. 6 jours : poussée, tirage, jambes deux fois, avec d'autres exercices la 2e fois */
const MASSE = (eq, n, niv) => seances(eq, n >= 6 ? 'push pull legs push2 pull2 legs2' : 'ua la push pull legs', niv);
/* Un muscle (ou deux) par séance : tout le corps est travaillé dans la semaine, avec 10 séries ou plus pour chaque gros muscle */
const PM = n => { const pecs = ['bench', 'inclDb', 'fly'], dos = ['pull', 'rowC', 'rowDb'], legs = ['squat', 'rdl', 'press', 'lcurl', 'calf'];
 const sk = X('Barre au front', 3, 8, 12, 2.5, 90);
 if (n <= 3) return [dy('Pecs + triceps', ...pecs, 'tri', sk), dy('Dos + biceps', ...dos, 'face', 'curl', 'ham'), dy('Jambes + épaules', 'squat', 'rdl', 'press', 'lcurl', 'ohpDb', 'lat', 'calf')];
 if (n === 4) return [dy('Pecs + triceps', ...pecs, 'tri', sk), dy('Dos + biceps', ...dos, 'curl', 'ham'), dy('Jambes', ...legs), dy('Épaules + abdos', 'ohpDb', 'lat', 'rear', 'face', 'crunch', 'plank')];
 /* 5 jours : dos et épaules ensemble, bras au milieu, et un rappel pecs + épaules le 5e jour */
 return [dy('Pecs', ...pecs, 'tri'), dy('Dos + épaules', ...dos, 'ohpDb', 'lat', 'rear'), dy('Bras + abdos', 'curl', 'tri', 'ham', 'crunch', 'plank'), dy('Jambes', ...legs), dy('Rappel pecs + épaules', 'inclDb', 'fly', 'ohpDb', 'lat', 'face')]; };
/* ns : nombres de séances possibles ; m : séances de muscu parmi elles (le reste en marches) */
/* Prépa course hybride (format Hyrox : 8 × 1 km de course, une station après chaque kilomètre). Programme maison, 6 semaines.
   Distances : u 's' + d (le temps noté en secondes) ; lo = durée repère. eq salle = vraies stations, H / P = mouvements équivalents. */
const RUNS = { 400: 160, 500: 200, 600: 240, 1000: 390 };
const course = m => ({ ...CF('Course à pied', 1, RUNS[m], 60), d: m >= 1000 ? `${m / 1000} km` : `${m} m` });
const ST = (ex, d, sec, inc = 0) => ({ ...CF(ex, 1, sec, 60), d, ...(inc ? { inc } : {}) });
const SR = (ex, reps, inc = 0) => ({ ex, s: 1, lo: reps, hi: reps, r: 60, ...(inc ? { inc } : {}) });
/* k : 0 = découverte, 1 = montée, 2 = demi-course, 3 = semaine légère */
const STATIONS = {
 salle: k => { const m = [250, 500, 500, 250][k], t = m / 250 * 60; return [ST('Ergomètre à ski', `${m} m`, t), ST('Poussée de traîneau', k ? '30 m' : '20 m', 60, 10), ST('Tirage de traîneau', k ? '30 m' : '20 m', 70, 10), ST('Burpees sautés en avant', ['10 m', '30 m', '40 m', '20 m'][k], 90),
  ST('Rameur', `${m} m`, t), ST('Port de charges (marche avec haltères)', ['50 m', '100 m', '100 m', '50 m'][k], 60, 2), ST('Fentes marchées avec sac', ['20 m', '40 m', '50 m', '20 m'][k], 90, 5), SR('Lancer de balle au mur', [20, 40, 50, 25][k], 1)]; },
 H: k => { const r = [12, 20, 25, 15][k]; return [SR('Kettlebell swing', r, 2), SR('Step-up haltères', r, 1), SR('Rowing haltère', r, 2), ST('Burpees sautés en avant', ['10 m', '30 m', '40 m', '20 m'][k], 90),
  SR('Squat gobelet', r, 2), ST('Port de charges (marche avec haltères)', ['50 m', '100 m', '100 m', '50 m'][k], 60, 2), ST('Fentes marchées haltères', ['20 m', '40 m', '50 m', '20 m'][k], 90, 1), SR('Thruster haltères', r, 1)]; },
 P: k => { const r = [12, 20, 25, 15][k], sec = [30, 45, 60, 30][k]; return [CF('Mountain climbers', 1, sec, 60), SR('Step-up sur chaise', r), SR('Rowing inversé sous une table', [6, 10, 12, 8][k]), ST('Burpees sautés en avant', ['10 m', '30 m', '40 m', '20 m'][k], 90),
  SR('Squat', r + 5), CF('Chaise contre le mur', 1, sec, 60), ST('Fentes marchées', ['20 m', '40 m', '50 m', '20 m'][k], 90), SR('Squat sauté', r)]; }
};
const FORCEH = {
 salle: k => [X('Squat gobelet', 3, 8, 12, 2, 90), X('Soulevé de terre roumain haltères', 3, 8, 12, 2, 90), X('Fentes arrière haltères', 3, 8, 12, 1, 90), X('Tirage vertical', 3, 8, 12, 2.5, 90), X('Développé militaire haltères', 3, 8, 12, 2, 90), C('Gainage', 3, [30, 40, 45, 30][k], 45)],
 H: k => [X('Squat gobelet', 3, 8, 12, 2, 90), X('Soulevé de terre roumain haltères', 3, 8, 12, 2, 90), X('Fentes arrière haltères', 3, 8, 12, 1, 90), X('Rowing haltère', 3, 8, 12, 2, 90), X('Développé militaire haltères', 3, 8, 12, 2, 90), C('Gainage', 3, [30, 40, 45, 30][k], 45)],
 P: k => [X('Squat', 3, 15, 25, 0, 60), X('Fentes arrière', 3, 10, 15, 0, 60), X('Pont fessier une jambe', 3, 10, 15, 0, 45), X('Rowing inversé sous une table', 3, 6, 12, 0, 60), X('Pompes', 3, 6, 15, 0, 60), C('Gainage', 3, [30, 40, 45, 30][k], 45)]
};
const HWEEKS = ['Découverte', 'Découverte', 'On monte', 'On monte', 'Demi-course', 'Semaine légère'];
const HPLUS = (eq, n) => HWEEKS.flatMap((lab, w) => {
 const k = [0, 0, 1, 1, 2, 3][w], st = STATIONS[eq](k), run = [400, 400, 600, 600, 500, 400][w];
 const liste = w === 4 ? st : w % 2 ? st.slice(4) : st.slice(0, 4), inter = liste.flatMap(x => [course(run), clone(x)]);
 const titre = w === 4 ? 'Course + les 8 stations' : `Course + stations ${w % 2 ? '5 à 8' : '1 à 4'}`, facile = m => OUT(m), min = [25, 25, 30, 35, 35, 20][w];
 const d = (nom, ex) => ({ ...dy(`S${w + 1} · ${nom}`, ...ex.map(clone)), sem: `Semaine ${w + 1} · ${lab}` });
 return [d(titre, inter), d(n === 2 ? 'Force + course facile' : 'Force', n === 2 ? [...FORCEH[eq](k), facile(15)] : FORCEH[eq](k)), ...(n === 3 ? [d('Course facile', [facile(min)])] : [])];
});
const HYTXT = 'Le jour J : 8 fois 1 km de course, avec une station après chaque kilomètre (ski 1 000 m, pousser puis tirer le traîneau 50 m, burpees sautés 80 m, rameur 1 000 m, porter 200 m, fentes 100 m, 100 lancers de balle). Charges en individuel, femmes / hommes : traîneau poussé 102 / 152 kg, tiré 78 / 103 kg, porté 2 × 16 / 2 × 24 kg, sac 10 / 20 kg, balle 4 / 6 kg.';
const SIMPLE = {
 corps3: { n: 'Corps entier', per: 3, ns: [2, 3], tag: 'Débutant', plus: false, sub: 'Tout le corps, pour apprendre les gestes', txt: 'Des séances qui travaillent tout le corps, avec un jour de repos entre chaque : c’est ce que les coachs conseillent quand on débute.', days: (eq, m, niv) => ENTIER(eq, m, niv || 'debutant') },
 hautbas: { n: 'Haut / Bas', per: 4, ns: [2, 3, 4], tag: 'Le plus efficace', plus: true, sub: 'Haut du corps, puis bas du corps', txt: 'Haut du corps et bas du corps en alternance. Les séances restent courtes et chaque muscle a le temps de récupérer.', days: (eq, m, niv) => HAUTBAS(eq, m, niv) },
 muscle5: { n: 'Par muscle', per: 5, ns: [3, 4, 5], tag: 'Salle', plus: true, eqs: ['salle'], sub: 'Pecs, dos, jambes, épaules, bras', txt: 'Un ou deux muscles par séance, et tout le corps dans la semaine.', limit: 'La plupart des muscles ne sont travaillés qu’une fois par semaine : ça fonctionne aussi, à condition de faire assez de séries dans la séance. Haut / Bas reste conseillé : séances plus courtes, plus faciles à bien faire.', days: (eq, m) => PM(m) },
 masse: { n: 'Muscle 5-6 jours', per: 5, ns: [5, 6], tag: 'Confirmé', plus: true, sub: 'Poussée, tirage, jambes, puis haut et bas', txt: 'Pour les habitués : beaucoup de volume, réparti pour que chaque muscle passe deux fois.', days: (eq, m, niv) => MASSE(eq, m, niv) },
 gras: { n: 'Perdre du gras', per: 6, ns: [2, 3, 4, 5, 6], tag: 'Marche', plus: false, intense: true, sub: 'Muscu et marches inclinées', txt: 'De la muscu pour garder ta masse musculaire et des marches inclinées faciles (tu peux parler) pour dépenser des calories. Pas d’intervalles, sauf si tu choisis « Plus intense ».', days: (eq, m, niv) => ENTIER(eq, m, niv || 'debutant') },
 hyrox: { n: 'Prépa Hyrox', per: 3, ns: [2, 3], tag: '6 semaines', plus: true, fixe: 1, nodur: 1, sub: 'Course et stations, pour ta première course', txt: 'Six semaines pour préparer une première course : on alterne course et stations, on renforce les jambes et le dos, et la semaine 5 tu fais toute la course en demi-distances. Tu peux marcher quand tu en as besoin.', limit: 'Programme indépendant, sans lien avec la marque HYROX. ' + HYTXT, days: (eq, m) => HPLUS(eq, m) },
 fess: { n: 'Fessiers + haut du corps', per: 3, ns: [2, 3, 4, 5], tag: '', plus: true, sub: 'Priorité fessiers et jambes', txt: 'Fessiers et cuisses en alternance avec le haut du corps.', days: (eq, m, niv) => FESSES(eq, m, niv) }
};
/* Reprise en douceur : grand public, seniors, retour après une longue pause. Chaise, mur et deux bouteilles, avec de l'équilibre à chaque séance. */
const DOUX = () => { const com = [X('Lever de chaise', 3, 8, 12, 0, 90)], fin = [X('Équilibre sur une jambe', 3, 15, 30, 0, 45, 's'), X('Marche talon-pointe', 2, 30, 45, 0, 45, 's')];
 return [dy('Reprise A · jambes, poussée, équilibre', ...com, X('Pompes contre un mur', 3, 8, 15, 0, 75), X('Rowing avec bouteilles', 3, 10, 15, 0, 75), X('Montée sur la pointe des pieds', 3, 10, 15, 0, 60), ...fin),
  dy('Reprise B · jambes, dos, équilibre', ...com, X('Rowing avec bouteilles', 3, 10, 15, 0, 75), X('Pont fessier', 3, 8, 15, 0, 60), X('Pompes contre un mur', 2, 8, 15, 0, 75), ...fin)]; };
SIMPLE.doux = { n: 'Reprise en douceur', per: 2, ns: [2, 3], tag: 'Seniors', plus: false, eqs: ['P'], fixe: 1, nodur: 1, sub: 'Chaise, mur et équilibre, pour (re)commencer', txt: 'Des mouvements simples avec une chaise, un mur et deux bouteilles d’eau, et de l’équilibre à chaque séance. Marche un peu les autres jours.', limit: 'Fais l’équilibre près d’un mur ou d’une chaise solide. Si tu as un problème de santé, des vertiges ou des chutes récentes, demande d’abord à ton médecin.', days: (eq, m) => { const d = DOUX(); return Array.from({ length: m }, (_, i) => clone(d[i % 2])); } };
SIMPLE.hbc = { n: 'Haut / Bas + 2 cardio', per: 5, ns: [5], mu: 3, tag: '', plus: true, sub: 'Haut, bas, corps entier et 2 cardio', txt: 'Un jour pour le haut, un pour le bas, un pour tout le corps, et deux séances de cardio facile (tu peux parler) entre elles.', days: (eq, m, niv) => seances(eq, 'ua la fa', niv) };
const SORDER = ['corps3', 'doux', 'hautbas', 'muscle5', 'masse', 'gras', 'fess', 'hyrox'];
/* Marches ajoutées après les séances de muscu ; « plus intense » remplace la première par des intervalles */
const withWalks = (days, w, eq, intense) => { const walk = k => { const m = [40, 45, 50, 40][k % 4]; return dy(`Marche inclinée · ${m} min${k > 2 ? ' (bis)' : ''}`, eq === 'salle' ? EASY(m) : OUT(m)); },
  iv = () => dy('Intervalles', ...(eq === 'salle' ? [MX_WARM, { ...MX_INT }] : [CF('Marche rapide ou course', 1, 300, 60, '5 min facile'), CF('Course à pied', 10, 30, 30, '30 s vite · 30 s lent')]));
 const W = Array.from({ length: w }, (_, k) => intense && !k ? iv() : walk(k)), out = [];
 days.forEach(d => { out.push(d); if (W.length) out.push(W.shift()); }); return out.concat(W); };
const eqOf = (P, eq) => { const l = P.eqs || ['salle', 'H', 'P']; return l.includes(eq) ? eq : l[0]; };
const simpleProg = (id, eq, { n, m, intense, niv } = {}) => { const P = SIMPLE[id], e = eqOf(P, eq), total = P.ns.includes(n) ? n : P.per, mu = id === 'gras' ? (total === 4 ? 2 : Math.min(total, 3)) : P.mu ?? m ?? total; // perdre du gras à 4 jours : muscu et marche en alternance
 const days = withWalks(P.days(e, mu, niv).map(clone), Math.max(0, total - mu), e, intense);
 return spreadDups({ ...(P.fixe ? { fixe: 1 } : {}), name: `${P.n} · ${total} séances/sem.${e !== 'salle' ? ' · ' + (e === 'P' ? 'sans matériel' : 'maison') : ''}`, g: id === 'fess' ? 'f' : 'h', n: total, eq: e, goal: 'simple', sid: id, days }); };
/* Réponses du questionnaire → programme. Jamais plus de séances (marches comprises) que de jours choisis. */
function composer({ obj, eq = 'salle', n = 3, niv = 'debutant', pri = 'tout', split, zones } = {}) {
 n = Math.min(5, Math.max(2, +n || 3)); const deb = niv !== 'inter' && niv !== 'confirme';
 const c = (sid, m, extra) => ({ sid, eq: eqOf(SIMPLE[sid], eq), n, m, niv, ...(zones?.length ? { zones } : {}), ...extra });
 if (pri === 'fessiers') return c('fess', obj === 'perdre' ? Math.min(n, 3) : n);
 /* 5 jours en salle avec de l'expérience : « Par muscle » (un à deux muscles par séance), quel que soit l'objectif */
 if (!deb && pri === 'tout' && eq === 'salle' && n === 5 && split !== 'equilibre') return c('muscle5', 5);
 if (obj === 'perdre') return c('gras', Math.min(n, 3));
 if (pri === 'force' && eq === 'salle' && n >= 3) { const key = deb ? 'depart' : n >= 4 ? 'ondule' : 'texas'; return { sid: 'force', key, eq, n, m: FORCE[key].per, niv }; }
 if (deb || obj === 'forme' || n <= 3) return c('corps3', Math.min(n, 3)); // jusqu’à 3 séances, le corps entier fait passer chaque muscle 2 à 3 fois
 if (split === 'muscle' && n >= 3 && eq === 'salle') return c('muscle5', n);
 return n >= 5 ? c('masse', 5) : c('hautbas', n);
}
/* Zones choisies au démarrage : une série de plus sur deux exercices ciblés au maximum par séance (jamais plus de 5 séries) */
const ZONEM = { pec: ['pec'], dos: ['dos'], epa: ['epa'], bras: ['bic', 'tri'], fes: ['fes'], jambes: ['qua', 'isc'] };
const enZone = (ex, z) => z === 'abdos' ? /gainage|crunch|abdo|planche|releve de jambes/.test(norm(ex)) : (ZONEM[z] || []).some(k => volOf(ex)[k] === 1);
const viserZones = (pr, zones) => { if (zones?.length) pr.days = pr.days.map(d => { let k = 0; return { ...d, ex: d.ex.map(x => k < 2 && x.s > 1 && x.s < 5 && zones.some(z => enZone(x.ex, z)) ? (k++, { ...x, s: x.s + 1 }) : x) }; }); return pr; };
const composed = c => { if (c.sid !== 'force') return viserZones(simpleProg(c.sid, c.eq, c), c.zones);
 const pr = special('force', c.key); pr.days = withWalks(pr.days, Math.max(0, c.n - c.m), 'salle'); pr.n = c.n; pr.name = `${FORCE[c.key].n} · ${c.n} séances/sem.`; return pr; };
const special = (goal, key) => { const L = goal === 'force' ? FORCE : CARDIO, k = L[key] ? key : Object.keys(L)[0], P = L[k];
 return { name: `${P.n} · ${P.per} séances/sem.`, g: goal, n: P.per, eq: P.eq || 'salle', goal, pk: k, days: structuredClone(P.days) }; };
const makeProg = (g, n, eq, goal) => spreadDups(goal === 'course' ? runProg(eq, n) : goal === 'force' || goal === 'cardio' ? special(goal, PK.sp?.[goal]) : withGoal(build(g, n, eq), goal || 'muscle'));
function withGoal(pr, goal) {
 if (goal === 'perte') pr.days.forEach(dd => dd.ex.forEach(x => { if (x.u !== 's') { x.lo += 2; x.hi += 3; } x.r = Math.max(30, Math.round(x.r * 0.6 / 15) * 15); }));
 if (goal === 'tonif') pr.days.forEach(dd => dd.ex.forEach(x => { if (x.u !== 's') { x.lo = Math.max(x.lo, 10); x.hi = Math.max(x.hi, 15); } x.r = Math.min(x.r, 75); }));
 pr.goal = goal; pr.name += goal !== 'muscle' ? ` · ${GOALS[goal].toLowerCase()}` : ''; return pr;
}
// Reps visées pour une série : un peu mieux que la dernière fois, sinon le bas de la fourchette
function repTarget(x, j) {
 const l = lastRt(x.ex, undefined, e => creneau(x, e)), a = advice(x); if (!l || a.up) return x.lo;
 const p = l.rs[j] ?? l.rs[l.rs.length - 1]; return Math.min(x.hi, Math.max(x.lo, p + 1));
}

/* Échauffement : quelques séries montantes avant le premier gros mouvement. Cochées pour soi, jamais enregistrées. */
const echOff = () => window.MX?.profil?.()?.echauf === 0;
function echauf(day, k, q, ouvert) {
 if (echOff() || day.circuit || day.ex[0]?.k) return '';
 let i = day.ex.findIndex(y => y.inc && GROS.test(norm(y.ex))); const x = day.ex[k], muscu = day.ex.some(y => Object.keys(volOf(y.ex)).length);
 if (i < 0) i = muscu ? day.ex.findIndex(y => !y.inc && y.u !== 's') : -1;
 if (i !== k) return '';
 const w = num(q.kg), barre = /barre|^squat$|^developpe couche$|^souleve de terre/.test(norm(x.ex)), pas = x.inc && x.inc <= 2 ? 1 : 2.5, p = f => `${kg(rnd(w * f, pas))} kg`;
 const L = !x.inc ? ['1 série facile, loin de tes limites'] : !w ? ['10 reps très légères', '5 reps à la moitié de ta charge']
  : [...(barre ? ['Barre seule (20 kg) × 10'] : []), ...[[0.5, 5], [0.75, 3]].filter(([f]) => !barre || w * f > 20).map(([f, n]) => `${p(f)} × ${n}`)];
 return `<details class="mu-ech"${ouvert ? ' open' : ''}><summary>Échauffement <small>${L.length} série${L.length > 1 ? 's' : ''}, pas notées</small></summary>${L.map((t, j) => `<button data-mu="ech" data-k="${k}" data-v="${j}" class="${q.ech?.includes(j) ? 'on' : ''}" aria-pressed="${!!q.ech?.includes(j)}"><i aria-hidden="true"></i>${t}</button>`).join('')}<button class="mu-echoff" data-mu="echoff">Ne plus proposer l’échauffement</button></details>`;
}
/* Effort ressenti par exercice (facultatif) : il règle la charge de la prochaine fois */
const efRow = (k, q, titre) => `<div class="mu-ef" role="group" aria-label="Difficulté"><span>${titre}</span>${[[1, 'Facile'], [2, 'Juste bien'], [3, 'Très dur']].map(([v, l]) => `<button data-mu="ef" data-k="${k}" data-v="${v}" class="${q.ef === v ? 'on' : ''}" aria-pressed="${q.ef === v}">${l}</button>`).join('')}</div>`;
const carteBloque = (x, k) => bloque(x) ? `<div class="mu-stall" role="note">Ça n’avance plus depuis 3 séances.<span><button class="s" data-mu="stbas" data-k="${k}">Baisser de 10 % et remonter</button><button class="s" data-mu="how" data-k="${k}">Changer d’exercice</button><button class="s" data-mu="stplus" data-k="${k}">Plus tard</button></span></div>` : '';
const enDuo = (day, k) => { const x = day.ex[k]; return !!x.ss && day.ex[x.ss === 'a' ? k + 1 : k - 1]?.ss === (x.ss === 'a' ? 'b' : 'a'); };
const avecQui = (day, k) => { const x = day.ex[k]; return enDuo(day, k) ? `<p class="mu-ssl">Superset avec <b>${esc(nm(day.ex[x.ss === 'a' ? k + 1 : k - 1].ex))}</b> : une série de chaque, puis le repos.</p>` : ''; };

/* Mode guidé : un exercice à la fois, plein écran */
let GD = null;
document.body.insertAdjacentHTML('beforeend', '<div id="mug" role="dialog" aria-modal="true" aria-label="Séance guidée"></div>');
function guideOpen() { const r = RTN(); if (!r) return; const dr = rdraft(r), day = DAY(r); let k, j;
 if (day.circuit) { j = 0; k = 0; outer: for (let jj = 0; jj < 3; jj++) for (let kk = 0; kk < dr.ex.length; kk++) if (!dr.ex[kk].rs[jj]) { j = jj; k = kk; break outer; } }
 else { k = dr.ex.findIndex(q => q.rs.some(v => !v)); if (k < 0) k = 0; j = Math.max(0, dr.ex[k].rs.findIndex(v => !v)); }
 if (!day.circuit && day.ex[k]?.ss === 'a' && day.ex[k + 1]?.ss === 'b') { const m = Math.max(day.ex[k].s, day.ex[k + 1].s);
  paire: for (let jj = 0; jj < m; jj++) for (const kk of [k, k + 1]) if (jj < day.ex[kk].s && !dr.ex[kk].rs[jj]) { k = kk; j = jj; break paire; } }
 GD = { k, j, t0: GD?.t0 || Date.now() }; clearInterval(GT); GT = setInterval(() => { const e = $('#mugt'); if (e && GD) { const s = Math.floor((Date.now() - GD.t0) / 1000); e.textContent = `${Math.floor(s / 60)}:${p2(s % 60)}`; } }, 1000); guideSet(); $('#mug').classList.add('on'); document.body.style.overflow = 'hidden'; guideDraw(); }
let GT = null;
/* Séance commencée et pas terminée : libre (gardée sur l'appareil) ou guidée (des séries cochées) */
function enCours() { if (LIB()) return 'libre'; const r = RTN(); return r && RD[dkey(r)]?.ex.some(q => q.rs.some(Boolean)) ? 'guide' : ''; }
function guideClose() { if ($('#murest.full')) stopRest(); clearInterval(GT); GD = null; $('#mug').classList.remove('on'); document.body.style.overflow = ''; MM()?.rerender?.(); }
function guideSet() { const r = RTN(), x = DAY(r).ex[GD.k], q = rdraft(r).ex[GD.k]; GD.kg = num(q.kg) || (typeof q.kg === 'number' ? q.kg : 0); GD.reps = num(q.rs[GD.j]) || repTarget(x, GD.j); }
/* largeur du champ = longueur du nombre (122,5 tient sans défiler) */
const gw = v => `${Math.max(1.6, String(v).replace(/,/g, '').length * 0.95 + (/,/.test(String(v)) ? 0.45 : 0) + 0.2)}ch`;
/* Blessure ou douleur signalée (facultatif, mxp.<id>.bobo) : un rappel sur les exercices qui sollicitent la zone */
const BOBO = [['epaule', 'Épaule', 'ton épaule', /militaire|developpe|elevation|dips|pompes|arnold|menton|piquee|tirage vertical|traction/], ['dos', 'Dos', 'ton dos', /souleve|roumain|rowing barre|good morning|squat|superman/],
 ['genou', 'Genou', 'ton genou', /squat|fente|leg ext|presse a cuisses|step-up|saut|burpee|chaise/], ['poignet', 'Poignet', 'ton poignet', /pompes|developpe couche|curl barre|planche$|mountain|burpee/]];
const bobos = () => window.MX?.profil?.()?.bobo;
const setBobo = v => { MM()?.setMany?.({ [`mxp.${me()}.bobo`]: v }); };
const boboChips = () => BOBO.map(([k, l]) => { const on = (bobos() || []).includes(k); return `<button data-mu="bobo" data-v="${k}" class="${on ? 'on' : ''}" aria-pressed="${on}">${l}</button>`; }).join('');
/* Exercices plus doux par zone, du plus proche au plus prudent. Le remplacement est gardé dans le programme (r.doux)
   et ne s'applique que tant que la zone reste signalée : on retrouve l'exercice d'origine dès qu'on la retire. */
const DOUCEUR = {
 genou: [[/squat|presse|fentes|step-up|leg ext|chaise|burpee|saut/, ['Hip thrust', 'Hip thrust haltère', 'Pont fessier', 'Leg curl', 'Donkey kick']]],
 dos: [[/souleve|roumain|good morning/, ['Leg curl', 'Hip thrust haltère', 'Pont fessier']], [/squat/, ['Presse à cuisses', 'Fentes arrière haltères', 'Pont fessier', 'Fentes arrière']], [/rowing barre/, ['Rowing assis poulie', 'Rowing haltère']], [/superman/, ['Pont fessier', 'Gainage']]],
 epaule: [[/militaire|arnold|pike|piquee|menton/, ['Face pull', 'Oiseau haltères', 'Gainage']], [/elevation/, ['Face pull', 'Oiseau haltères']], [/tirage vertical|traction/, ['Rowing assis poulie', 'Rowing haltère']], [/developpe|^dips$/, ['Développé couché haltères au sol', 'Pompes contre un mur']], [/dips/, ['Extension triceps corde', 'Pompes contre un mur']], [/pompes/, ['Pompes contre un mur']]],
 poignet: [[/pompes/, ['Pec deck (butterfly)', 'Pompes contre un mur']], [/developpe couche/, ['Pec deck (butterfly)', 'Pompes contre un mur']], [/curl barre/, ['Curl marteau']], [/planche$|mountain|burpee/, ['Pont fessier', 'Crunch']]]
};
const signales = ex => BOBO.filter(([k, , , re]) => (bobos() || []).includes(k) && re.test(norm(ex)));
function douxDe(x, eq, pris) {
 for (const [k] of signales(x.ex)) { const regle = DOUCEUR[k].find(([re]) => re.test(norm(x.ex))); if (!regle) continue;
  const bons = regle[1].filter(n => norm(n) !== norm(x.ex) && !pris.has(norm(n)) && fitsEq(n, eq || 'salle') && !((eq || 'salle') === 'salle' && / au sol$/.test(n) && k !== 'epaule'));
  /* de préférence un exercice qui ne sollicite aucune autre zone signalée */
  const n = bons.find(c => !signales(c).length) || bons.find(c => c === 'Pompes contre un mur' || c === 'Développé couché haltères au sol');
  if (n) return n;
 }
 return '';
}
function adouci(x, nom) {
 const m = (!x.inc && Object.values(HOME.P).flatMap(d => d.ex).find(e => e.ex === nom)) || BIB()[nom] || exoPerso(nom), sec = m.u === 's', meme = sec === (x.u === 's');
 return { ...x, ex: m.ex, inc: m.inc, u: m.u, d: undefined, fm: undefined, k: undefined, t1: undefined, avant: x.ex, ...(meme ? (m.inc ? {} : sec ? {} : { lo: Math.max(x.lo, 8), hi: Math.max(x.hi, 15) }) : { lo: sec ? 30 : 10, hi: sec ? 45 : 15 }) };
}
const appliquerDoux = (r, ex) => ex.map(x => { const n = r.doux?.[x.ex]; return n && signales(x.ex).length ? adouci(x, n) : x; });
function boboWarn(x) {
 const r = RTN(), zones = b => b.map(z => z[2]).join(' et ');
 if (x.avant) return `<p class="mug-warn" role="note">Version plus douce pour ${zones(signales(x.avant))}. Si la douleur persiste, vois un médecin ou un kiné. ${window.AN?.bouton() || ''} <button class="s" data-mu="douxnon" data-v="${esc(x.avant)}">Revenir à ${esc(nm(x.avant))}</button></p>`;
 const z = signales(x.ex); if (!z.length) return '';
 const n = r && !x.fin ? douxDe(x, r.eq, new Set(DAY(r).ex.map(y => norm(y.ex)))) : '';
 return `<p class="mug-warn" role="note">Attention à ${zones(z)} : vas-y léger et arrête si ça fait mal. Tu peux passer cet exercice. ${window.AN?.bouton() || ''}${n ? ` <button class="s" data-mu="douxoui" data-v="${esc(x.ex)}" data-n="${esc(n)}">Remplacer par plus doux : ${esc(nm(n))}</button>` : ''}</p>`;
}
const muscles = ex => MUS.filter(([l, , re]) => l !== 'les bras' && l !== 'le cardio' && re.test(norm(ex))).map(([l]) => l.replace(/^les? /, ''));
/* La même série la dernière fois, à côté de la saisie */
function prevSet(x, j) {
 const l = lastSl(x); if (!l) return '';
 const r = l.rs[j] ?? l.rs[l.rs.length - 1], w = num(l.ks?.[j] ?? l.kg);
 return r ? `<p class="mug-prev">Dernière fois <b>${esc(r)}${x.u === 's' ? ' s' : ' reps'}${x.inc && w ? ` × ${kg(w)} kg` : ''}</b></p>` : '';
}
function guideDraw() {
 const r = RTN(); if (!r || !GD) return guideClose(); const day = DAY(r), el = $('#mug');
 if (GD.end) { const done = rdraft(r).ex.filter(q => q.rs.some(v => num(v))).length;
  // révéler avec un masque : le bilan sort du bouton touché, puis l'anneau se remplit (une seule fois)
  const rev = !GD.vu; GD.vu = 1; const pc = day.ex.length ? done / day.ex.length : 0, C = 345.6;
  el.innerHTML = `<div class="mug-in mug-end${rev ? ' tf-reveal' : ''}"><button class="mug-x" data-mu="gclose" aria-label="Fermer">${ico(I.x, 22)}</button><div class="mug-c"><small>${esc(day.n)}</small><h2>Séance terminée</h2><svg class="tf-ring" viewBox="0 0 130 130" aria-hidden="true"><circle cx="65" cy="65" r="55"/><circle class="v" cx="65" cy="65" r="55" style="stroke-dasharray:${C};--o:${(C * (1 - pc)).toFixed(1)}"/><text x="65" y="74" text-anchor="middle">${done}/${day.ex.length}</text></svg><p>${done} exercice${done > 1 ? 's' : ''} sur ${day.ex.length} noté${done > 1 ? 's' : ''}. Bravo.</p>${(() => { const l = window.MX?.left?.(); return l && l.p >= 20 ? `<p class="mug-tip">Pour récupérer : il te reste <b>${l.p} g de protéines</b> à manger aujourd’hui. Un fromage blanc, des œufs ou un plat de ta semaine.</p>` : ''; })()}</div>
  ${GD.prev != null && day.ex[GD.prev]?.inc && !day.circuit ? efRow(GD.prev, rdraft(r).ex[GD.prev], `${esc(nm(day.ex[GD.prev].ex))} : c’était comment ?`) : ''}<div class="mug-b"><button class="p big" data-mu="gsave">Enregistrer la séance</button><button class="big" data-mu="gback">Revenir à un exercice</button></div></div>`; return; }
 const x = day.ex[GD.k], q = rdraft(r).ex[GD.k], tSec = x.u === 's', a = advice(x), stepK = INC(x) || 1;
 el.innerHTML = `<div class="mug-in">
 <div class="mug-h"><button class="mug-x" data-mu="gclose" aria-label="Fermer">${ico(I.x, 22)}</button><span>${day.circuit ? `Tour ${GD.j + 1}/3 · ` : ''}Exercice ${GD.k + 1}/${day.ex.length}<b id="mugt" class="mug-t"></b></span><button class="s" data-mu="how" data-k="${GD.k}">Comment faire ?</button></div>
 <div class="mug-bar"><i style="width:${Math.round((day.circuit ? (GD.j * day.ex.length + GD.k) / (3 * day.ex.length) : (GD.k + GD.j / x.s) / day.ex.length) * 100)}%"></i></div>
 ${fig(x.ex, 140, true) ? `<div class="mug-fig">${fig(x.ex, 140, true, 1)}</div>` : ''}
 <div class="mug-c"><div class="mug-l"><h2>${esc(nm(x.ex))}</h2>${muscles(x.ex).length ? `<p class="mug-mus">${muscles(x.ex).map(m => `<span>${esc(m)}</span>`).join('')}</p>` : ''}</div>${boboWarn(x)}<div class="mug-l"><p class="mug-s">${day.circuit ? (x.u === 's' ? 'Tiens' : 'Enchaîne') : `Série ${GD.j + 1} sur ${x.s}`} · objectif ${x.d ? `${x.d}, note ton temps` : `${x.lo}-${x.hi}${tSec ? ' s' : ' reps'}`}</p>
  <div class="mug-dots">${q.rs.map((v, j) => `<i class="${num(v) ? 'ok' : j === GD.j ? 'cur' : ''}">${num(v) ? esc(v) : ''}</i>`).join('')}</div></div>
  ${GD.prev != null && day.ex[GD.prev]?.inc && !day.circuit ? efRow(GD.prev, rdraft(r).ex[GD.prev], `${esc(nm(day.ex[GD.prev].ex))} : c’était comment ?`) : ''}
  ${avecQui(day, GD.k)}${GD.j === 0 ? echauf(day, GD.k, q, false) + carteBloque(x, GD.k) : ''}
  ${prevSet(x, GD.j)}
  ${x.inc ? `<div class="mug-f"><span>Charge</span><div class="mug-st"><button data-mu="gkg" data-d="-${stepK}" aria-label="Moins lourd">−</button><label class="mug-v"><input id="mugkg" data-gi="kg" style="width:${gw(kg(GD.kg))}" type="text" inputmode="decimal" enterkeyhint="done" autocomplete="off" value="${kg(GD.kg)}" aria-label="Charge en kilos, tape la valeur ou utilise moins et plus"><small aria-hidden="true">kg</small></label><button data-mu="gkg" data-d="${stepK}" aria-label="Plus lourd">+</button></div></div>` : ''}
  <div class="mug-f"><span>${tSec ? 'Secondes' : 'Reps'}</span><div class="mug-st"><button data-mu="grep" data-d="${tSec ? -5 : -1}" aria-label="Moins">−</button><label class="mug-v"><input id="mugrp" data-gi="reps" style="width:${gw(GD.reps)}" type="text" inputmode="numeric" pattern="[0-9]*" enterkeyhint="done" autocomplete="off" value="${GD.reps}" aria-label="${tSec ? 'Secondes' : 'Répétitions'}, tape la valeur ou utilise moins et plus"></label><button data-mu="grep" data-d="${tSec ? 5 : 1}" aria-label="Plus">+</button></div></div>
  ${a.txt ? `<p class="mug-tip">${esc(a.txt)}</p>` : x.inc ? '<p class="mug-tip">Première fois : commence léger et note le poids que tu prends. Les 2 dernières reps doivent être dures mais propres.</p>' : ''}
  ${bobos() === undefined && !GD.k && !GD.j ? `<div class="mug-bobo"><span>Une blessure ? <small>facultatif</small></span><div>${boboChips()}<button data-mu="bobo" data-v="">Aucune</button></div></div>` : ''}
 </div>
 <div class="mug-b"><button class="p big" data-mu="gok">${ico(I.check || '<path d="m5 12.5 4.5 4.5L19 7.5"/>', 20)} Série faite</button>
  <div class="row"><button class="big" data-mu="gskip">Passer l’exercice</button><button class="big" data-mu="gend">Terminer</button></div></div></div>`;
}
function guideNext(rest) {
 const r = RTN(), day = DAY(r), x = day.ex[GD.k];
 if (day.circuit) {
  let wait = x.r; GD.k++; if (GD.k >= day.ex.length) { GD.k = 0; GD.j++; wait = day.rr; }
  if (GD.j >= 3) { GD.end = true; stopRest(); return guideDraw(); }
  guideSet(); guideDraw(); if (rest) startRest(wait, false, GD.k === 0 ? 'Fin du tour' : 'Change'); return;
 }
 const fini = GD.k; if (rest && GD.j === x.s - 1) GD.prev = fini;
 if (enDuo(day, GD.k)) { const a = x.ss === 'a' ? GD.k : GD.k - 1, b = a + 1, suite = [];
  for (let j = 0; j < Math.max(day.ex[a].s, day.ex[b].s); j++) for (const k of [a, b]) if (j < day.ex[k].s && !GD.saut?.[k]) suite.push([k, j]);
  const n = suite.find(([k, j]) => j > GD.j || (j === GD.j && k > GD.k)); if (n) [GD.k, GD.j] = n; else { GD.k = b + 1; GD.j = 0; } }
 else if (GD.j + 1 < x.s) GD.j++; else { GD.k++; GD.j = 0; }
 if (GD.k >= day.ex.length) { GD.end = true; stopRest(); return guideDraw(); }
 guideSet(); guideDraw(); if (rest) startRest(x.k ? x.r : Math.min(x.r, 120), false, x.ss === 'a' && GD.k === fini + 1 ? 'Enchaîne' : undefined); // 2 min au plus, sauf programmes de force
}

/* Sous la charge de départ : les charges des autres séances, recalculées en direct */
function linked(r, x, k) {
 const R = x.k && x.inc && refOf(x.ex, r); if (!R || R.k !== x.k || R.day !== r.i) return '';
 const o = []; r.days.forEach((d, i) => d.ex.forEach(y => { if (norm(y.ex) === norm(x.ex) && y.k && y.k !== x.k && KR[y.k] && !o.some(z => z.k === y.k)) o.push({ k: y.k, n: plain(d.n).split(' · ')[0], inc: INC(y) || 2.5 }); }));
 if (!o.length) return '';
 const q = rdraft(r).ex[k], base = num(q.kg) || num(startKg(x.ex, r)?.kg);
 return `<p class="mut mu-link" data-lk="${k}" data-o='${esc(JSON.stringify(o.map(z => [z.n, KR[z.k] / KR[x.k], z.inc, KN[z.k]])))}'>${linkTxt(base, o.map(z => [z.n, KR[z.k] / KR[x.k], z.inc, KN[z.k]]))}</p>`;
}
const linkTxt = (base, o) => base ? `Les autres séances suivent : ${o.map(([n, f, inc, l]) => `${esc(n)} (${l}) ${kg(rnd(base * f, inc))} kg`).join(' · ')}` : 'Mets ta charge ici : les autres séances la suivront.';
/* Séance suivante : celle qu'on a décalée d'abord, sinon la suivante dans l'ordre */
const nextDay = r => r.back != null && r.back !== r.i && r.days[r.back] ? r.back : (r.i + 1) % r.days.length;
let SAISIE = false; /* saisie directe des séries, sans le guide */
let REGO = false; /* réglages de la séance dépliés */
document.addEventListener('toggle', e => { if (e.target.matches?.('.mu-reg')) REGO = e.target.open; }, true);
function vRoutine(r) {
 const day = DAY(r), dr = rdraft(r), undoOk = r.undo && r.undo.d === today(), nx = r.days[nextDay(r)];
 return `<div class="card mu-s mu-r${SAISIE ? '' : ' mu-lite'}"><div class="mu-top">
  <div class="row" style="justify-content:space-between;align-items:flex-start"><div><small>${esc(plain(r.name))}</small><h3>${esc(day.n)}</h3></div><span class="mu-cnt">${r.i + 1}/${r.days.length}</span></div>
  <p>${day.ex.length} exercices · ${day.circuit ? '3 tours · ' : ''}environ ${Math.round(day.est / 60)} min</p>
  </div>
 ${carteSuite(r)}${carteBloc(r)}
 ${carteLeger(r)}
 ${day.circuit ? '<p class="ban" style="margin:0 0 10px">Circuit intense : enchaîne les exercices avec 20 s pour changer, 1 min de pause entre les 3 tours. Prends un peu plus léger que d’habitude.</p>' : r.dur && r.dur !== 'full' && day.ex.filter(x => !x.fin).length < r.days[r.i].ex.filter(x => !x.fin).length ? `<p class="mut" style="font-size:var(--t-s);margin:0 0 6px">Version ${r.dur} min : séries et repos raccourcis, ${r.days[r.i].ex.length - day.ex.filter(x => !x.fin).length} exercice${r.days[r.i].ex.length - day.ex.filter(x => !x.fin).length > 1 ? 's' : ''} retiré${r.days[r.i].ex.length - day.ex.length > 1 ? 's' : ''}.</p>` : ''}
 <button class="p big mu-go" data-mu="go">${rdraft(r).ex.some(q => q.rs.some(v => num(v))) ? 'Reprendre la séance' : 'Commencer la séance'}</button>
 ${SAISIE && day.ex.some(x => x.inc && advice(x).first) ? '<p class="mut mu-tip">Nouvel exercice : commence léger et note le poids que tu prends. Les 2 dernières reps doivent être dures mais propres.</p>' : ''}
 ${day.ex.map((x, k) => { const a = advice(x), q = dr.ex[k]; return `<div class="mu-rx">
  <div class="row" style="align-items:flex-start">${fig(x.ex, 44, true) ? `<button class="mu-th" data-mu="how" data-k="${k}" aria-label="Voir ${esc(x.ex)}">${fig(x.ex, 44, true)}</button>` : ''}<div class="grow"><b>${esc(nm(x.ex))} <button class="mu-q" data-mu="how" data-k="${k}" aria-label="Comment faire ${esc(x.ex)}">?</button></b><small>${tgtOf(x)}${a.txt ? ` · ${esc(a.txt)}` : ''}</small></div><button class="s mu-rb" data-mu="rest" data-s="${x.r}" aria-label="Repos ${x.r} secondes">${ico(I.clock, 14)} ${x.r >= 120 ? Math.round(x.r / 60) + ' min' : x.r + ' s'}</button></div>
  ${boboWarn(x)}${avecQui(day, k)}${echauf(day, k, q, false)}${carteBloque(x, k)}
  <div class="mu-sets">${x.inc ? `<label class="${a.up ? 'up' : ''}"><input inputmode="decimal" data-ri="kg" data-k="${k}" value="${esc(show(q.kg))}" placeholder="–" aria-label="Charge en kg"><span>kg</span></label>` : ''}${q.rs.map((v, j) => `<input inputmode="numeric" data-ri="r" data-k="${k}" data-j="${j}" value="${esc(v)}" placeholder="${x.lo}-${x.hi}" aria-label="Série ${j + 1}">`).join('')}<span class="mut">${x.u === 's' ? 's' : 'reps'}</span><button class="s mu-ok2" data-mu="rfill" data-k="${k}" aria-label="Comme prévu">${ico('<path d="m5 12.5 4.5 4.5L19 7.5"/>', 16)}</button></div>${linked(r, x, k)}${x.inc && !day.circuit && q.rs.some(v => num(v)) ? efRow(k, q, 'C’était comment ?') : ''}</div>`; }).join('')}
 ${SAISIE || rdraft(r).ex.some(q => q.rs.some(v => num(v))) ? `<p class="mut mu-next">Remplis seulement les séries faites ; un exercice vide n’est pas noté.</p><button class="p big" data-mu="rdone">Valider la séance</button>` : ''}
 <button class="mu-sais" data-mu="saisie" aria-pressed="${SAISIE}">${SAISIE ? 'Revenir à la liste simple' : 'Noter mes séries moi-même'}</button>
 <details class="mu-reg"${REGO ? ' open' : ''}><summary><span class="grow">Modifier la séance</span><em>${(DURS.find(([v]) => String(v) === String(r.dur || 'full')) || DURS[0])[1]} · version ${VERS[varOf(r)]}</em></summary>
  <p class="mu-lab">Durée</p><div class="mu-dur">${DURS.map(([v, l]) => `<button data-mu="dur" data-v="${v}" class="${String(r.dur || 'full') === String(v) ? 'on' : ''}" aria-pressed="${String(r.dur || 'full') === String(v)}">${l}</button>`).join('')}</div>
  ${echOff() ? '<button class="s" data-mu="echon">Proposer à nouveau l’échauffement</button>' : ''}
  <p class="mu-lab">Une blessure ? <small>facultatif</small></p><div class="mu-dur mu-bobo" role="group" aria-label="Blessure ou douleur">${boboChips()}</div>
  ${r.perso || r.fixe ? '' : `<p class="mu-lab">Exercices</p><div class="mu-vers" role="group" aria-label="Version de la séance">${VERS.map((l, i) => `<button data-mu="vers" data-v="${i}" class="${varOf(r) === i ? 'on' : ''}" aria-label="Version ${l}" aria-pressed="${varOf(r) === i}">${l}</button>`).join('')}<small>Mêmes muscles, autres exercices. Ça change tout seul à chaque séance.</small></div>`}
 ${day.ex.some(x => x.inc && typeof advice(x).kg === 'number' && advice(x).kg) ? `<button class="s mu-low ${dr.low ? 'on' : ''}" data-mu="low" aria-pressed="${!!dr.low}">${dr.low ? 'Pas en forme : charges baissées de 10 %, appuie pour annuler' : 'Pas en forme aujourd’hui ? Charges −10 %'}</button>` : ''}
 ${r.days.length > 1 ? `<details class="mu-chg"><summary>Faire une autre séance aujourd’hui</summary><p class="mut" style="font-size:var(--t-s);margin:6px 0">Celle prévue est juste décalée : elle revient à la prochaine séance.</p>${r.days.map((d, k) => k === r.i ? '' : `<button class="s" data-mu="rgo" data-v="${k}">${k + 1}. ${esc(plain(d.n))}</button>`).join('')}</details>` : ''}
 <div class="mu-opts"><button data-mu="pgcur">Modifier mon programme</button><button data-mu="rskip">Passer cette séance</button>${r.days.length > 1 ? '<button data-mu="rdelday">Retirer cette séance du programme</button>' : ''}<button data-mu="rshare">Partager mon programme</button>${undoOk ? '<button data-mu="rundo">Annuler la dernière validation</button>' : ''}<button data-mu="rstop">Arrêter le programme</button></div></details>
 <p class="mut mu-next">Prochaine séance : ${esc(nx.n)}</p>
</div>`;
}
/* ---------- Volume par muscle : séries par semaine, 1 pour le muscle visé, 0,5 pour un muscle qui aide (méthode « fractionnelle », Pelland et al.) ---------- */
const VOLM = { pec: 'Pecs', dos: 'Dos', epa: 'Épaules', bic: 'Biceps', tri: 'Triceps', qua: 'Cuisses (avant)', isc: 'Cuisses (arrière)', fes: 'Fessiers' };
const VOLR = [[/leg curl/, { isc: 1 }], [/leg extension/, { qua: 1 }], [/prise serree/, /developpe|pompes/, { tri: 1, pec: 0.5 }], [/militaire|arnold|developpe epaules|pike|piquee|rowing menton/, { epa: 1, tri: 0.5 }],
 [/elevation|oiseau|face pull|y-t-w/, { epa: 1 }], [/dips sur chaise/, { tri: 1 }], [/developpe|pompes|^dips/, { pec: 1, tri: 0.5, epa: 0.5 }], [/ecarte|pec deck/, { pec: 1 }],
 [/pull-?over|superman/, { dos: 1 }], [/tirage|rowing|traction/, { dos: 1, bic: 0.5 }], [/triceps|barre au front/, { tri: 1 }], [/curl/, { bic: 1 }],
 [/roumain/, { isc: 1, fes: 0.5 }], [/souleve de terre/, { fes: 1, isc: 0.5, dos: 0.5 }], [/hip thrust|pont fessier|kickback|abduction|donkey|hydrant|clamshell/, { fes: 1 }],
 [/fentes|step-up/, { qua: 1, fes: 1 }], [/squat|presse|chaise contre|lever de chaise/, { qua: 1, fes: 0.5 }]];
const volOf = ex => { const n = norm(ex); return (VOLR.find(r => r.length === 3 ? r[0].test(n) && r[1].test(n) : r[0].test(n)) || []).at(-1) || {}; };
const volume = days => { const v = {}; days.forEach(d => d.ex.forEach(x => { for (const [m, w] of Object.entries(volOf(x.ex))) v[m] = (v[m] || 0) + w * x.s; })); return v; };
const freqOf = (days, m) => days.filter(d => d.ex.some(x => volOf(x.ex)[m])).length;
/* Équilibrage : on ajoute des séries aux exercices déjà prévus tant qu'un muscle est sous le repère de son niveau, sans dépasser la durée de séance */
const VMIN = { debutant: 8, inter: 10, confirme: 12 }, HAUT = ['pec', 'dos', 'epa', 'bic', 'tri'];

/* ---------- Programme sur mesure : une question par écran, puis le programme et pourquoi il est construit ainsi ---------- */
const QZ = [
 ['obj', 'Ton objectif ?', [['muscle', 'Prendre du muscle'], ['force', 'Devenir plus fort'], ['perdre', 'Perdre du gras'], ['forme', 'Être en forme']]],
 ['niv', 'Ton niveau ?', [['debutant', 'Débutant', 'Moins de 6 mois réguliers'], ['inter', 'Intermédiaire', 'De 6 mois à 2 ans'], ['confirme', 'Confirmé', 'Plus de 2 ans']]],
 ['n', 'Combien de séances par semaine ?', [['2', '2 séances'], ['3', '3 séances'], ['4', '4 séances'], ['5', '5 séances']]],
 ['eq', 'Où t’entraînes-tu ?', [['salle', 'En salle'], ['H', 'Chez moi avec des haltères'], ['P', 'Chez moi sans matériel']]],
 ['dur', 'Combien de temps par séance ?', [['full', 'Environ 1 heure'], ['45', '45 minutes'], ['30', '30 minutes']]],
 ['pri', 'Une priorité ?', [['tout', 'Tout le corps'], ['fessiers', 'Fessiers et jambes']]]
];
const qzChoix = a => composer({ obj: a.obj === 'force' ? 'muscle' : a.obj, eq: a.eq, n: +a.n, niv: a.niv, pri: a.obj === 'force' && a.eq === 'salle' && +a.n >= 3 ? 'force' : a.pri, dur: a.dur });
function qzDraw() {
 const el = $('#mus'), Q = QZ[SH.q];
 if (Q) {
  el.innerHTML = `<div class="mx-mh"><button class="s" data-mu="${SH.q ? 'qzback' : 'close'}">${SH.q ? 'Retour' : 'Fermer'}</button><span class="mut">${SH.q + 1} sur ${QZ.length}</span></div>
  <h3 class="mu-qzt">${Q[1]}</h3><div class="mu-pages">${Q[2].map(([v, l, d]) => `<button data-mu="qzans" data-v="${v}" class="${SH.a[Q[0]] === v ? 'on' : ''}" aria-pressed="${SH.a[Q[0]] === v}"><span class="grow"><b>${l}</b>${d ? `<small>${d}</small>` : ''}</span>${ico('<path d="m9 6 6 6-6 6"/>', 16)}</button>`).join('')}</div>`;
  return;
 }
 const c = qzChoix(SH.a), pr = composed(c), dur = /^\d+$/.test(SH.a.dur) ? +SH.a.dur : 'full', jours = grasSansMarche(pr) ? pr.days.map((_, i) => DAY({ ...pr, i, dur })) : pr.days.map((d, i) => dur === 'full' ? d : DAY({ ...pr, i, dur, fixe: 1 })), v = volume(jours), force = c.sid === 'force', muscu = pr.days.filter(d => d.ex.some(x => Object.keys(volOf(x.ex)).length));
 const deux = Object.keys(VOLM).filter(m => freqOf(jours, m) >= 2).length, bas = force ? [] : Object.keys(VOLM).filter(m => (v[m] || 0) < VMIN[SH.a.niv] * (pr.g === 'f' && HAUT.includes(m) ? 0.7 : 1)).map(m => VOLM[m].toLowerCase());
 el.innerHTML = `<div class="mx-mh"><button class="s" data-mu="qzback">Retour</button><button class="s" data-mu="close">Fermer</button></div>
 <h3 class="mu-qzt">${esc(pr.name)}</h3>
 ${fiche(NIVQ[SH.a.niv] || 'Débutant', minutesDe(jours, dur), MATS[pr.eq || SH.a.eq], nbSeances(pr.days.length))}
 <div class="mu-pds">${jours.map((dd, k) => `<details class="mu-pd"><summary><span class="mu-pdn">${k + 1}</span><span class="grow"><b>${esc(plain(dd.n))}</b><small>${dd.ex.length} exercice${dd.ex.length > 1 ? 's' : ''}</small></span></summary><ul>${dd.ex.map(x => `<li><span class="mu-li">${fig(x.ex, 28, true)}${esc(nm(x.ex))}</span><span>${tgtOf(x)}</span></li>`).join('')}</ul></details>`).join('')}</div>
 <h4 class="mu-h4">Pourquoi ce programme</h4>
 <ul class="mu-why"><li>${muscu.length} séance${muscu.length > 1 ? 's' : ''} de musculation${pr.days.length > muscu.length ? ` et ${pr.days.length - muscu.length} de marche ou cardio` : ''}, ${deux} groupes de muscles sur ${Object.keys(VOLM).length} travaillés au moins 2 fois par semaine.</li>
 <li>${force ? 'Des charges lourdes sur les grands mouvements : c’est ce qui fait le plus progresser en force.' : 'Des séries comptées muscle par muscle. Le repère pour prendre du muscle est d’environ 10 séries par semaine.'}</li>
 ${bas.length ? `<li>Avec ces réponses, ${bas.join(', ')} : sous le repère. ${SH.a.eq === 'P' ? 'Un élastique ou des haltères' : 'Une séance ou du temps en plus'} aideraient.</li>` : ''}
 <li>Les séances s’enchaînent pour qu’un muscle ait le temps de récupérer. Entre deux séances du corps entier, garde un jour de repos.</li>
 <li>Arrête chaque série avec 1 à 3 répétitions en réserve : aller jusqu’à l’échec n’est pas nécessaire.</li>
 <li>Quand toutes les répétitions passent, l’appli monte la charge à la séance suivante.</li></ul>
 <details class="mu-reg"><summary><span class="grow">Séries par muscle et par semaine</span></summary><ul class="mu-vol">${Object.entries(VOLM).map(([m, l]) => `<li><span>${l}</span><b>${kg(v[m] || 0)}</b></li>`).join('')}</ul></details>
 <p class="mut" style="font-size:var(--t-s)">Basé sur la position 2026 de l’American College of Sports Medicine et sur des analyses regroupant des dizaines d’études. <a href="https://acsm.org/resistance-training-guidelines-update-2026/" target="_blank" rel="noopener">Voir la source</a></p>
 <div class="bar"><button data-mu="qzedit">Modifier les exercices</button><button class="p" data-mu="qzgo">Suivre ce programme</button></div>`;
}
const qzPlus = c => c.sid === 'force' || !!SIMPLE[c.sid]?.plus;

/* ---------- Mes programmes : on écrit ses séances, on les garde, on les suit. Gratuit (séances créées par la personne) ---------- */
const mesProgs = () => Object.values(S().mxpg?.[me()] || {}).filter(p => p?.id && p.days?.length).sort((a, b) => String(a.created || '').localeCompare(String(b.created || '')));
const PGD = () => `tf_pgd.${me()}`;
const newDay = k => ({ n: `Séance ${String.fromCharCode(65 + k % 26)}`, ex: [] });
const pgSave = () => { if (SH?.mode === 'prog' && SH.neuf) try { localStorage.setItem(PGD(), JSON.stringify(SH.p)); } catch (e) {} };
function pgOpen(id) {
 const r = RTN();
 if (id === 'cur') { if (!r) return; return open({ mode: 'prog', p: structuredClone({ ...r, days: r.days.map(d => ({ ...d, n: plain(d.n) })) }), k: r.i || 0, cur: 1 }); }
 if (id) { const p = r?.id === id ? r : mesProgs().find(x => x.id === id); if (p) open({ mode: 'prog', p: structuredClone(p), k: 0, cur: r?.id === id ? 1 : 0 }); return; }
 let d = null; try { d = JSON.parse(localStorage.getItem(PGD()) || 'null'); } catch (e) {}
 open({ mode: 'prog', neuf: 1, p: d?.days?.length ? d : { id: uid(), name: '', perso: 1, days: [newDay(0)] }, k: 0 });
}
/* Exercice ajouté : repris de la bibliothèque s'il y est (repos, pas de charge), sinon réglages courants */
function exoPerso(n) {
 const e = Object.values(EXL).find(x => norm(x.ex) === norm(n)); if (e) return { ...e };
 const sec = /ergom|tra[îi]neau|[ée]quilibre|gainage|planche|chaise contre|v[ée]lo|rameur|corde à sauter|marche|course|elliptique|hollow|battements|^ciseaux|jumping|montées de genoux|talons-fesses|patineur|^boxe/i.test(n);
 return X(n, 3, sec ? 30 : 8, sec ? 45 : 12, sec || /^(pompes|crunch|mountain|superman|burpee|roue|dead bug|bird dog|chat-vache|nage|genou-coude|tractions|relevé|abduction allongé|fentes croisées|fentes sautées|squat une jambe|saut sur|sit-up|v-up|pont fessier grenouille)/i.test(n) ? 0 : 2.5, sec ? 60 : 90, sec ? 's' : undefined);
}
/* Une séance du carnet devient une séance de programme : mêmes exercices, mêmes nombres de séries et de reps */
const exoDeLog = e => { const x = exoPerso(e.ex), rs = e.rs || Array(Math.max(1, e.sets || 1)).fill(e.reps || 10), lo = Math.min(...rs), hi = Math.max(...rs); return { ...x, s: Math.min(10, rs.length), lo, hi: hi > lo ? hi : x.u === 's' ? lo : lo + 2 }; };
const mins = x => x.u === 's' && x.lo >= 300;
const repTxt = x => mins(x) ? String(Math.round(x.lo / 60)) : x.lo === x.hi ? String(x.lo) : `${x.lo}-${x.hi}`;
const REPOS = [45, 60, 90, 120, 150, 180, 240];
function pgDraw() {
 const p = SH.p, k = SH.k = Math.min(SH.k, p.days.length - 1), d = p.days[k], saved = !SH.neuf && mesProgs().some(x => x.id === p.id), past = allSessions().slice(0, 5);
 $('#mus').innerHTML = `<div class="mx-mh"><h3>${SH.neuf ? 'Créer mon programme' : 'Modifier le programme'}</h3><button class="s" data-mu="close">Fermer</button></div>
 <label class="mu-f">Nom du programme<input data-pg="name" type="text" maxlength="50" value="${esc(p.name || '')}" placeholder="Ex. Mon haut / bas" autocomplete="off"></label>
 <div class="mu-pgd" role="tablist" aria-label="Séances du programme">${p.days.map((x, i) => `<button role="tab" aria-selected="${i === k}" class="${i === k ? 'on' : ''}" data-mu="pgday" data-k="${i}">${esc(x.n || `Séance ${i + 1}`)}</button>`).join('')}<button data-mu="pgaddday" aria-label="Ajouter une séance">${ico(I.plus, 16)}</button></div>
 <label class="mu-f">Nom de cette séance<input data-pg="day" type="text" maxlength="40" value="${esc(d.n)}" autocomplete="off"></label>
 ${d.ex.map((x, j) => `<div class="mu-pgx"><div class="row">${fig(x.ex, 40, false) ? `<span class="mu-th" style="flex:none">${fig(x.ex, 40, false)}</span>` : ''}<b class="grow">${esc(nm(x.ex))}</b>${j ? `<button class="s mu-del" data-mu="pgup" data-j="${j}" aria-label="Monter ${esc(nm(x.ex))}">${ico('<path d="m6 15 6-6 6 6"/>', 14)}</button>` : ''}<button class="s mu-del" data-mu="pgrm" data-j="${j}" aria-label="Retirer ${esc(nm(x.ex))}">${ico(I.x, 14)}</button></div>
  <div class="mu-3"><label class="mu-f">Séries<input inputmode="numeric" data-pg="s" data-j="${j}" value="${x.s}"></label><label class="mu-f">${mins(x) ? 'Minutes' : x.u === 's' ? 'Secondes' : 'Reps'}<input inputmode="${mins(x) ? 'numeric' : 'text'}" data-pg="reps" data-j="${j}" value="${repTxt(x)}" placeholder="8-12"></label><label class="mu-f">Repos<select data-pg="r" data-j="${j}">${[...new Set([...REPOS, x.r])].sort((a, b) => a - b).map(v => `<option value="${v}" ${v === x.r ? 'selected' : ''}>${restLab(v)}</option>`).join('')}</select></label></div></div>`).join('')}
 <button class="big" data-mu="pgadd">${ico(I.plus)} Ajouter un exercice</button>
 ${past.length ? `<details class="mu-reg"><summary><span class="grow">Reprendre une séance de mon carnet</span></summary>${past.map(x => `<button class="mu-lsr" data-mu="pgfrom" data-v="${esc(x.k)}"><span class="grow"><b>${esc(sessName(x))}</b><small>${esc(fdc(x.d))} · ${x.es.length} exercice${x.es.length > 1 ? 's' : ''}</small></span>${ico(I.plus, 16)}</button>`).join('')}</details>` : ''}
 ${p.days.length > 1 ? '<button class="mu-lpast" data-mu="pgrmday">Retirer cette séance</button>' : ''}
 <div class="bar">${SH.cur ? '<button class="p" data-mu="pgsave">Enregistrer</button>' : '<button data-mu="pgsave">Garder pour plus tard</button><button class="p" data-mu="pgsave" data-v="go">Enregistrer et suivre</button>'}</div>
 ${saved ? '<button class="mx-del mx-dell" data-mu="pgdel">Supprimer ce programme</button>' : ''}`;
}
function pgStore(go) {
 const p = structuredClone(SH.p), neuf = SH.neuf, cur = SH.cur, r = RTN();
 p.days = p.days.filter(d => d.ex.length).map((d, i) => ({ ...d, n: (d.n || '').trim() || `Séance ${i + 1}` }));
 if (!p.days.length) return toast('Ajoute au moins un exercice');
 p.name = (p.name || '').trim() || 'Mon programme'; p.n = p.days.length;
 if (go && r && r.id !== p.id && !confirm('Remplacer ton programme actuel ? Tes perfs restent dans l’historique.')) return;
 const o = {};
 if (p.perso) { Object.assign(p, { g: 'perso', goal: 'perso', eq: p.eq || 'salle', created: p.created || new Date().toISOString() }); const { i, undo, back, v, base, dur, ...garde } = p; o[`mxpg.${me()}.${p.id}`] = garde; }
 else p.fixe = 1;
 if (cur || go) o[`mxr.${me()}`] = { ...p, i: cur ? Math.min(r?.i || 0, p.days.length - 1) : 0, dur: cur ? r?.dur || 'full' : 'full', undo: null, back: null, v: {}, base: cur ? r?.base || {} : {} };
 if (neuf) try { localStorage.removeItem(PGD()); } catch (e) {}
 Object.keys(RD).forEach(x => delete RD[x]); if (go) { MV = 'seance'; PK.sid = null; PK.more = false; } set(o); close(); MM()?.rerender?.(); if (go) window.scrollTo?.(0, 0);
 toast(go ? 'Programme prêt : touche « Commencer la séance »' : 'Programme enregistré');
}
/* En tête de la page Programmes */
function vMine() {
 const CH = ico('<path d="m9 6 6 6-6 6"/>', 16), L = mesProgs(), r = RTN();
 return `<div class="mu-pages"><button data-mu="qzopen"><span class="grow"><b>Mon programme sur mesure</b><small>6 questions, construit pour toi</small></span>${CH}</button><button data-mu="pgnew"><span class="grow"><b>Créer mon programme</b><small>Tes séances, tes exercices, gratuit</small></span>${CH}</button></div>
 ${L.length ? `<h4 class="mu-h4">Mes programmes</h4><div class="mu-pages">${L.map(p => `<button data-mu="pgedit" data-v="${esc(p.id)}"><span class="grow"><b>${esc(p.name)}</b><small>${p.days.length} séance${p.days.length > 1 ? 's' : ''}${r?.id === p.id ? ' · en cours' : ''}</small></span>${CH}</button>`).join('')}</div>` : ''}
 <h4 class="mu-h4">Programmes prêts</h4>`;
}

/* Fiche claire d'un programme : niveau, durée, matériel, séances par semaine */
const NIVS = { doux: 'Débutant', hyrox: 'Débutant', corps3: 'Débutant', hautbas: 'Intermédiaire', muscle5: 'Intermédiaire', masse: 'Confirmé', gras: 'Tous niveaux', fess: 'Tous niveaux', hbc: 'Intermédiaire' };
const NIVQ = { debutant: 'Débutant', inter: 'Intermédiaire', confirme: 'Confirmé' };
const MATS = { salle: 'Salle de sport', H: 'Haltères, élastique', P: 'Aucun' };
function minutesDe(days, dur) {
 if (dur && dur !== 'full') return `${parseInt(dur, 10)} min`;
 const muscu = days.filter(d => d.ex.some(x => Object.keys(volOf(x.ex)).length)), L = muscu.length ? muscu : days; if (!L.length) return '';
 const t = L.reduce((a, d) => a + d.ex.reduce((s, x) => s + x.s * ((x.u === 's' ? x.hi : 40) + (x.s > 1 ? x.r || 60 : 30)), 300), 0) / L.length / 60;
 return `≈ ${Math.max(10, Math.round(t / 5) * 5)} min`;
}
const FIC = { niv: '<path d="M5 20v-5M12 20v-10M19 20V5"/>', dur: '<circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/>', mat: '<path d="M6 7v10M18 7v10M3 9v6M21 9v6M6 12h12"/>', freq: '<rect x="4" y="5" width="16" height="15" rx="3"/><path d="M4 10h16M9 3v4M15 3v4"/>' };
const fiche = (niv, dur, mat, freq) => `<ul class="mu-fiche" aria-label="En bref">${[['niv', 'Niveau', niv], ['dur', 'Par séance', dur], ['mat', 'Matériel', mat], ['freq', 'Par semaine', freq]].map(([k, l, v]) => `<li>${ico(FIC[k], 20)}<small>${l}</small><b>${esc(v)}</b></li>`).join('')}</ul>`;
const nbSeances = n => `${n} séance${n > 1 ? 's' : ''}`;

/* Page Programmes : une liste courte de programmes simples ; les autres sont rangés dans « Plus de programmes » */
const SEQ = { salle: 'Salle', H: 'Haltères', P: 'Sans matériel' };
function vSimple(has) {
 const CH = ico('<path d="m9 6 6 6-6 6"/>', 16), back = (v, l, t) => `<div class="mu-back"><button data-mu="${v}">${ico('<path d="m15 6-6 6 6 6"/>', 18)} ${l}</button><b>${t}</b></div>`;
 if (PK.sid && SIMPLE[PK.sid]) {
  const P = SIMPLE[PK.sid], eqs = P.eqs || ['salle', 'H', 'P'], eq = eqs.includes(PK.eq) ? PK.eq : eqs[0], total = P.ns.includes(PK.sn) ? PK.sn : P.per, pr = simpleProg(PK.sid, eq, { n: total, intense: PK.intense }), vus = avecMarche(pr, PK.dur);
  return back('sback', 'Programmes', P.n) + `<div class="card"><h4 class="mu-h4" style="margin-top:0">${esc(pr.name)}</h4><p class="mut" style="margin:4px 0 10px">${esc(P.txt)}</p>
  ${fiche(NIVS[PK.sid] || 'Tous niveaux', minutesDe(vus, P.nodur ? 'full' : PK.dur), PK.sid === 'doux' ? 'Chaise, bouteilles' : MATS[eq], nbSeances(total))}
  ${eqs.length > 1 ? `<p class="mu-lab">Où ?</p><div class="seg mu-eq">${eqs.map(k => `<button data-mu="pkeq" data-v="${k}" class="${eq === k ? 'on' : ''}">${SEQ[k]}</button>`).join('')}</div>` : ''}
  <p class="mu-lab">Séances par semaine</p><div class="seg mu-eq">${P.ns.map(k => `<button data-mu="sn" data-v="${k}" class="${total === k ? 'on' : ''}">${k}</button>`).join('')}</div>
  ${P.intense && total > 3 ? `<p class="mu-lab">Cardio</p><div class="seg mu-eq"><button data-mu="sint" data-v="0" class="${PK.intense ? '' : 'on'}">Facile</button><button data-mu="sint" data-v="1" class="${PK.intense ? 'on' : ''}">Plus intense</button></div>` : ''}
  ${P.nodur ? '' : `<p class="mu-lab">Temps par séance</p><div class="seg mu-eq">${DURS.map(([v, l]) => `<button data-mu="pkdur" data-v="${v}" class="${String(PK.dur || 'full') === String(v) ? 'on' : ''}">${l}</button>`).join('')}</div>`}
  ${detailSeances(vus, pr.sid === 'doux' || pr.sid === 'hyrox' ? null : pr)}
  ${P.limit ? `<p class="mut" style="font-size:var(--t-s);margin:10px 0 0"><b>À savoir :</b> ${esc(P.limit)}</p>` : ''}
  <p class="mut" style="font-size:var(--t-s);margin:8px 0 0">Les séances s’enchaînent dans l’ordre, au rythme que tu choisis.${blocOK(pr) ? ' Par blocs de 5 semaines : la 5e est légère.' : ''}</p>
  <div class="bar"><button class="p" data-mu="sstart">Commencer ce programme</button></div></div>${PK.sid === 'hyrox' ? window.HY?.card() || '' : ''}`;
 }
 if (PK.tpl) {
  const [g, k] = PK.tpl, P = (g === 'force' ? FORCE : CARDIO)[k], pr = special(g, k);
  return back('sback', 'Programmes', P.n) + `<div class="card"><h4 class="mu-h4" style="margin-top:0">${esc(pr.name)}</h4><p class="mut" style="margin:4px 0 10px">${esc(P.txt)}</p>
  ${fiche(P.lvl || (k === 'doux' ? 'Débutant' : 'Tous niveaux'), minutesDe(pr.days, 'full'), MATS[pr.eq] || MATS.salle, nbSeances(pr.n))}
  ${detailSeances(pr.days, g === 'force' ? pr : null)}
  <div class="bar"><button class="p" data-mu="pstart">Commencer ce programme</button></div></div>`;
 }
 if (PK.more) { PK.open = true; return back('sback', 'Programmes', 'Plus de programmes') + vPicker(has) + `<div class="mu-pages"><button data-mu="mv" data-v="cycles"><span class="grow"><b>Cycles de force</b><small>Pour progresser sur 1 mouvement</small></span>${CH}</button></div>`; }
 return vListe(CH);
}
/* Détail : une séance à la fois (onglets), puis les séries de la semaine par muscle */
function detailSeances(days, pr) {
 const i = Math.min(PK.jour || 0, days.length - 1), d = days[i], court = (x, k) => { const n = plain(x.n).split(' · ')[0]; return days.filter(y => plain(y.n).split(' · ')[0] === n).length > 1 ? `${k + 1}. ${n}` : n; };
 const gros = d.ex.findIndex(x => x.inc && GROS.test(norm(x.ex))), f = pr ? (Number(pr.n) || days.length) / days.length : 1, v = pr ? Object.fromEntries(Object.entries(volume(days)).map(([m, n]) => [m, Math.round(n * f * 2) / 2])) : {}, max = Math.max(20, ...Object.values(v));
 return `${d.sem ? `<p class="mu-lab">${esc(d.sem)}</p>` : ''}<div class="chips mu-pdt" role="group" aria-label="Séances">${days.map((x, k) => `<button data-mu="pday" data-v="${k}" class="${k === i ? 'on' : ''}" aria-pressed="${k === i}">${esc(court(x, k))}</button>`).join('')}</div>
 <div class="mu-pdh"><b>${esc(plain(d.n))}</b><small>${d.ex.length} exercice${d.ex.length > 1 ? 's' : ''}</small></div>
 ${d.ex.map((x, k) => { const m = muscles(x.ex); return `<div class="mu-pex"><i>${k + 1}</i><span class="grow"><b>${esc(nm(x.ex))}</b>${m.length ? `<small>${esc(m.join(', '))}${k === gros && pr && blocOK(pr) ? ' · 2 à 3 reps en réserve' : ''}</small>` : ''}</span><em>${esc(tgtOf(x))}</em></div>`; }).join('')}
 ${Object.values(v).some(n => n) ? `<p class="mu-lab">Ta semaine, en séries par muscle</p>${Object.entries(VOLM).filter(([k]) => v[k]).sort(([a], [b]) => v[b] - v[a]).map(([k, l]) => `<div class="mu-vol"><span>${l}</span><i><u style="width:${Math.round(v[k] / max * 100)}%"></u></i><b>${kg(v[k])}</b></div>`).join('')}<p class="mut" style="font-size:var(--t-s);margin:6px 0 0">Un muscle aidé compte pour une demi-série.</p>` : ''}`;
}
/* Liste : un conseil en tête, des filtres, puis les programmes rangés par objectif */
const CATS = [['muscle', 'Muscle', 'Prendre du muscle', ['corps3', 'hautbas', 'muscle5', 'masse']],
 ['force', 'Force', 'Devenir plus fort', ['force:depart', 'force:paliers', 'force:texas', 'force:ondule', 'force:fv', 'cycles']],
 ['gras', 'Perdre du gras', 'Perdre du gras', ['gras', 'hbc', 'cardio:brule']],
 ['cardio', 'Cardio renfo', 'Cardio renfo', ['cardio:hybride', 'cardio:fitness', 'cardio:maison', 'cardio:kb', 'hyrox', 'cardio:doux']],
 ['cible', 'Ciblés', 'Ciblés', ['fess', 'doux']]];
function conseille() {
 const p = window.MX?.profil?.() || {}, jours = p.sport?.jours?.length || 3, faits = new Set(logs().map(e => e.d)).size;
 const c = composer({ obj: p.goal === 'cut' ? 'perdre' : 'muscle', eq: PK.eq || 'salle', n: jours, niv: faits >= 40 ? 'inter' : 'debutant' });
 return SIMPLE[c.sid] ? c : null;
}
function vListe(CH) {
 const f = PK.f || 'tout', c = conseille();
 const ligne = id => {
  if (id === 'cycles') return `<button data-mu="mv" data-v="cycles"><span class="grow"><b>Cycles de force</b><small>Pour progresser sur 1 mouvement</small></span>${CH}</button>`;
  const [g, k] = id.split(':');
  if (k) { const P = (g === 'force' ? FORCE : CARDIO)[k]; return P ? `<button data-mu="ppick" data-g="${g}" data-v="${k}"><span class="grow"><b>${esc(P.n)}</b><small>${nbSeances(P.per)} par semaine${P.lvl ? ` · ${esc(P.lvl.toLowerCase())}` : ''}</small></span>${CH}</button>` : ''; }
  const P = SIMPLE[id]; return `<button data-mu="spick" data-v="${id}"><span class="grow"><b>${esc(P.n)}</b><small>${esc(P.sub)}</small></span>${!P.plus ? '<span class="mu-tags"><i>Gratuit</i></span>' : ''}${CH}</button>`;
 };
 /* Page courte : 6 programmes, le reste derrière « Voir tous ». Muscle 5-6 jours n'est recommandé (et en tête) qu'aux habitués :
    niveau donné au démarrage, sinon 40 jours d'entraînement notés. */
 if (!PK.tous) {
  const niv = window.MX?.profil?.()?.sport?.niv, habitue = niv ? niv !== 'debutant' : new Set(logs().map(e => e.d)).size >= 40;
  const court = ['corps3', 'hautbas', 'gras', 'cardio:maison', 'force:depart'];
  court.splice(habitue ? 0 : 2, 0, 'masse');
  return `${vMine()}<div class="mu-pages">${court.map(id => habitue && id === 'masse' ? ligne(id).replace('<span class="grow">', '<span class="grow"><em class="mu-conseil">Recommandé</em>') : ligne(id)).join('')}</div>
 <button class="big" data-mu="ptous" style="margin-top:14px">Voir tous les programmes</button>`;
 }
 return `${vMine()}<div class="chips mu-cats" role="group" aria-label="Objectif">${[['tout', 'Tous'], ...CATS.map(x => [x[0], x[1]])].map(([k, l]) => `<button data-mu="pcat" data-v="${k}" class="${f === k ? 'on' : ''}" aria-pressed="${f === k}">${l}</button>`).join('')}</div>
 ${f === 'tout' && c ? `<div class="mu-hero"><small>Conseillé pour toi · ${nbSeances(c.n)} par semaine</small><h3>${esc(SIMPLE[c.sid].n)}</h3><p>${esc(SIMPLE[c.sid].sub)}</p><button class="p big" data-mu="spick" data-v="${c.sid}" data-n="${c.n}" data-hero="1">Voir le programme</button></div>` : ''}
 ${CATS.filter(x => f === 'tout' || f === x[0]).map(([, , titre, ids]) => `<h4 class="mu-cath">${titre}</h4><div class="mu-pages">${ids.map(ligne).join('')}</div>`).join('')}
 <div class="mu-pages" style="margin-top:14px"><button data-mu="smore"><span class="grow"><b>Plus de programmes</b><small>Choisir objectif, matériel et jours</small></span>${CH}</button></div>`;
}
/* Séries faites cette semaine (lundi à dimanche), par muscle : entre 10 et 20, c'est le bon repère */
const VOLAJ = { pec: 'pecs', dos: 'dos', epa: 'epaules', bic: 'biceps', tri: 'triceps', qua: 'jambes', isc: 'jambes', fes: 'fessiers' };
function vMuscles(L) {
 const j = new Date(`${today()}T12:00`); j.setDate(j.getDate() - (j.getDay() + 6) % 7);
 const lundi = `${j.getFullYear()}-${p2(j.getMonth() + 1)}-${p2(j.getDate())}`, v = {};
 L.filter(e => e.d >= lundi && e.kind !== 'v').forEach(e => { for (const [m, w] of Object.entries(volOf(e.ex))) v[m] = (v[m] || 0) + w * (e.rs?.length || e.sets || 1); });
 if (!Object.keys(v).length) return '';
 return `<div class="card mu-volc"><div class="mx-mh"><h3>Tes muscles cette semaine</h3></div><p class="mut" style="font-size:var(--t-s);margin:0 0 8px">En séries. Repère : 10 à 20 par muscle.</p>
 ${Object.entries(VOLM).map(([k, l]) => { const n = v[k] || 0; return `<div class="mu-vol${n ? '' : ' zero'}"><span>${l}</span><i class="zone"><u style="width:${Math.min(100, Math.round(n / 20 * 100))}%"></u></i><b>${kg(n)}</b>${n < 10 ? `<button class="s" data-mu="volaj" data-v="${VOLAJ[k]}" aria-label="Ajouter des exercices : ${l}">Ajouter</button>` : '<em></em>'}</div>`; }).join('')}</div>`;
}
function vPicker(has) {
 const g = PK.g, run = PK.goal === 'course', spc = PK.goal === 'force' || PK.goal === 'cardio', ns = run ? [2, 3] : Object.keys(PROGS[g]).map(Number), n = ns.includes(PK.n) ? PK.n : run ? 2 : ns[1], pr = makeProg(g, n, PK.eq, PK.goal);
 if (has && !PK.open) return `<div class="card"><div class="mx-mh"><h3>Programmes prêts</h3></div><p class="mut" style="margin:4px 0 10px">Force, cardio + renfo, poussée-tirage-jambes, haut et bas du corps, corps entier, fessiers + haut du corps : à suivre ou à partager.</p><button class="big" data-mu="pkopen">Voir les programmes</button></div>`;
 return `<div class="card"><div class="mx-mh"><h3>${has ? 'Programmes prêts' : 'Commencer en 1 minute'}</h3></div>
 <p class="mut" style="margin:4px 0 6px">5 questions, et ton programme est prêt.</p>
 <p class="mu-lab">1. Ton objectif</p><div class="seg mu-eq mu-goals">${Object.entries(GOALS).map(([k, l]) => `<button data-mu="pkgoal" data-v="${k}" class="${(PK.goal || 'muscle') === k ? 'on' : ''}">${l}</button>`).join('')}</div>
 ${spc ? `<p class="mu-lab">2. Ton programme</p><div class="mu-tpl">${Object.entries(PK.goal === 'force' ? FORCE : CARDIO).map(([k, P]) => `<button data-mu="pksp" data-v="${k}" class="${pr.pk === k ? 'on' : ''}" aria-pressed="${pr.pk === k}"><b>${esc(P.n)}</b><span class="mu-tags">${P.lvl ? `<i>${esc(P.lvl)}</i>` : ''}<i>${P.per} séances/sem.</i></span><span>${esc(P.txt)}</span><em class="mu-ck" aria-hidden="true"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></em></button>`).join('')}</div>` : ''}
 ${run || spc ? '' : `<p class="mu-lab">2. Ton programme</p>`}<div class="seg" ${run || spc ? 'style="display:none"' : ''}><button data-mu="pkg" data-v="h" class="${g === 'h' ? 'on' : ''}">Corps complet</button><button data-mu="pkg" data-v="f" class="${g === 'f' ? 'on' : ''}">Priorité fessiers et jambes</button></div>
 <p class="mu-lab" ${spc ? 'style="display:none"' : ''}>3. Où ?</p><div class="seg mu-eq" ${spc ? 'style="display:none"' : ''}>${Object.entries({ salle: 'Salle', H: 'Haltères', P: 'Sans matériel' }).map(([k, l]) => `<button data-mu="pkeq" data-v="${k}" class="${PK.eq === k ? 'on' : ''}">${l}</button>`).join('')}</div>
 <p class="mu-lab" ${spc ? 'style="display:none"' : ''}>4. Séances par semaine</p><div class="seg" ${spc ? 'style="display:none"' : ''}>${ns.map(k => `<button data-mu="pkn" data-v="${k}" class="${k === n ? 'on' : ''}">${k}</button>`).join('')}</div>
 <p class="mu-lab">5. Temps par séance</p><div class="seg mu-eq">${DURS.map(([v, l]) => `<button data-mu="pkdur" data-v="${v}" class="${String(PK.dur || 'full') === String(v) ? 'on' : ''}">${l}</button>`).join('')}</div>
 <h4 class="mu-h4" style="margin-top:14px">${esc(pr.name)}</h4>
 ${fiche(PK.goal === 'force' ? FORCE[pr.pk]?.lvl : spc ? (pr.pk === 'doux' ? 'Débutant' : 'Tous niveaux') : run ? 'Tous niveaux' : n <= 3 ? 'Débutant' : n === 4 ? 'Intermédiaire' : 'Confirmé', minutesDe(pr.days, PK.dur), MATS[pr.eq || PK.eq] || MATS.salle, nbSeances(pr.n || n))}
 <div class="mu-pds">${pr.days.map((dd, k) => `<details class="mu-pd"><summary><span class="mu-pdn">${k + 1}</span><span class="grow"><b>${esc(dd.n)}</b><small>${dd.ex.length} exercices</small></span><svg class="mu-chev" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></summary><ul>${dd.ex.map(x => `<li><span class="mu-li">${fig(x.ex, 28, true)}${esc(nm(x.ex))}</span><span>${tgtOf(x)}${x.kn ? ` · ${esc(x.kn)}` : ''}</span></li>`).join('')}</ul></details>`).join('')}</div>
 <p class="mut" style="font-size:var(--t-s);margin:8px 0 0">${spc ? (PK.goal === 'force' ? 'Pour un cycle sur un seul mouvement (vagues, blocs vers un record, spécial squat ou couché), regarde « Cycles de force » plus bas.' : 'Les séances en secondes se font au chrono : l’appli lance le temps de repos entre chaque.') : run ? 'À faire en plus de tes sorties, les jours sans course difficile. Tes courses arrivent d’Apple Santé ou de Strava : les jours de sortie, ton objectif de calories monte.' : g === 'f' ? `${n >= 4 ? `${n - 2} séances fessiers et jambes, 2 pour le haut du corps (dos, épaules, bras).` : `${n - 1} séance${n > 2 ? 's' : ''} fessiers et jambes, 1 pour le haut du corps.`}` : n === 3 ? 'Poussée, tirage, jambes : chaque muscle une fois par semaine.' : 'Chaque muscle deux fois par semaine.'} ${PK.eq === 'P' ? 'Sans matériel, on progresse en ajoutant des reps, des secondes ou en ralentissant le mouvement.' : PK.eq === 'H' ? 'Une paire d’haltères réglables et un élastique suffisent.' : ''} Espace les séances d’au moins un jour quand c’est possible.</p>
 <div class="bar"><button data-mu="pkshare">${ico(I.share, 15)} Partager</button><button class="p" data-mu="pkstart">Commencer la séance 1</button></div></div>`;
}
function rValidate() {
 const r = RTN(); if (!r) return; const day = DAY(r), dr = rdraft(r), D = today(), t = hm(), ops = {}, ids = [];
 day.ex.forEach((x, k) => { const q = dr.ex[k], rs = q.rs.map(v => Math.round(num(v))).filter(Boolean); if (!rs.length) return;
  const eid = uid(); ids.push(eid); ops[`mxml.${me()}.${eid}`] = { d: D, t, ex: x.ex, kg: num(q.kg), reps: Math.max(...rs), rs, sets: rs.length, rt: r.id, day: day.n, ...(x.u ? { u: x.u } : {}), ...(x.k ? { k: x.k } : {}), ...(leger(r) ? { lg: 1 } : {}), ...(dr.low ? { lw: 1 } : {}), ...(q.ef && x.inc ? { ef: q.ef } : {}) }; });
 if (!ids.length) return toast('Note au moins une série');
 const dern = logs().find(e => e.rt === r.id), bloc = blocOK(r) ? (!r.bloc || (dern && dern.d < plusJours(-14)) ? D : r.bloc) : undefined;
 ops[`mxr.${me()}`] = { ...r, ...(bloc ? { bloc } : {}), i: nextDay(r), back: null, base: {}, v: { ...(r.v || {}), [r.i]: (varOf(r) + 1) % VERS.length }, undo: { i: r.i, ids, d: D, v: r.v || {}, back: r.back ?? null } };
 set(ops); delete RD[dkey(r)]; window.FB?.go('done'); toast(`Séance validée · ${ids.length} exercice${ids.length > 1 ? 's' : ''}`);
}
function rShare(pr) {
 const url = `${window.APP_URL || location.origin + location.pathname}#muscu-import=${b64({ share: 1, from: window.MX?.who?.() || '', routine: { name: pr.name, g: pr.g, n: pr.n, days: pr.days, ...(pr.perso ? { perso: 1 } : {}), ...(pr.fixe ? { fixe: 1 } : {}) } })}`;
 const text = `Programme muscu « ${pr.name} » : ${pr.days.map(x => x.n).join(' / ')}. Ouvre le lien pour le suivre dans Toque & Forme :`;
 if (navigator.share) return navigator.share({ title: pr.name, text, url }).catch(() => {});
 location.href = `sms:&body=${encodeURIComponent(text + ' ' + url)}`;
}


/* ---------- Vidéos : liens directs (recherches YouTube ciblées : toujours à jour, ouvrent l'appli YouTube) ---------- */
const yt = q => 'https://www.youtube.com/results?search_query=' + encodeURIComponent(q);
const VIDS = [
 { c: 'Pilates débutant', l: [['Pilates débutant, corps entier', 'Move With Nicole', 'en', 25, yt('Move With Nicole full body pilates for beginners')], ['Les bases du Pilates', 'Lottie Murphy', 'en', 20, yt('Lottie Murphy pilates beginners fundamentals')], ['Pilates au tapis, débutant', 'Jessica Valant', 'en', 20, yt('Jessica Valant beginner pilates mat workout')], ['Pilates débutant en français', 'YouTube', 'fr', 20, yt('pilates débutant séance complète français')]] },
 { c: 'Fessiers & jambes', l: [['Pilates bas du corps', 'Move With Nicole', 'en', 15, yt('Move With Nicole lower body pilates')], ['Pilates fessiers', 'Rachel Lawrence', 'en', 20, yt('The Girl with the Pilates Mat glutes pilates')], ['Fessiers sans matériel', 'Sissy Mua', 'fr', 20, yt('Sissy Mua fessiers sans matériel')], ['Pilates fessiers en français', 'YouTube', 'fr', 20, yt('pilates fessiers séance français')], ['Défi fessiers 10 min (payant, essai)', 'Gaia', 'fr', 10, 'https://www.gaia.com/fr/video/pilates-defi-pour-le-fessier']] },
 { c: 'Corps entier', l: [['Pilates 30 min corps entier', 'Move With Nicole', 'en', 30, yt('Move With Nicole 30 min full body pilates workout')], ['Pilates tonique', 'Lottie Murphy', 'en', 30, yt('Lottie Murphy full body pilates')], ['Bikini avec Sissy', 'Sissy Mua', 'fr', 25, yt('Sissy Mua bikini avec Sissy séance')], ['Séquence Pilates tonique (payant, essai)', 'Gaia', 'fr', 30, 'https://www.gaia.com/fr/video/sequence-pilates-tonique']] },
 { c: 'Abdos & gainage', l: [['Pilates abdos', 'Lottie Murphy', 'en', 15, yt('Lottie Murphy pilates abs and core')], ['Abdos Pilates', 'Move With Nicole', 'en', 15, yt('Move With Nicole pilates abs workout')], ['Abdos sans matériel', 'Sissy Mua', 'fr', 15, yt('Sissy Mua abdos')]] },
 { c: 'Étirements & détente', l: [['Pilates du matin, mobilité', 'Move With Nicole', 'en', 15, yt('Move With Nicole morning pilates')], ['Étirements après la séance', 'Lottie Murphy', 'en', 20, yt('Lottie Murphy pilates stretch')], ['Étirements complets en français', 'YouTube', 'fr', 15, yt('étirements complets séance guidée français')]] }
];
let vidCat = 0;
function vVideos() {
 const cat = VIDS[vidCat];
 return `${carteCours()}<div class="card" id="muvids"><div class="mx-mh"><h3>Vidéos</h3></div>
 <p class="mut" style="margin:4px 0 0">Pilates, fessiers, abdos : touche une vidéo pour l’ouvrir dans YouTube, puis « Fait » pour la noter.</p>
 <div class="chips">${VIDS.map((x, k) => `<button data-mu="vcat" data-v="${k}" class="${k === vidCat ? 'on' : ''}">${esc(x.c)}</button>`).join('')}</div>
 ${cat.l.map(([t, ch, lg, mn, url], k) => `<div class="mu-v"><a class="grow" href="${esc(url)}" target="_blank" rel="noopener"><b>${esc(t)}</b><small>${esc(ch)} · ${lg === 'fr' ? 'français' : 'anglais'} · ~${mn} min</small></a><button class="s" data-mu="vdone" data-k="${k}">Fait</button></div>`).join('')}
 <p class="mut" style="font-size:var(--t-xs);margin:8px 0 0">Les liens ouvrent une recherche YouTube sur la chaîne : choisis la vidéo qui te tente.</p></div>`;
}

/* ---------- Muscu libre : je choisis mes exercices, je note chaque série, le repos part tout seul ----------
   Séance en cours gardée sur l'appareil (localStorage tf_libre.<profil>) : rien n'est perdu si l'appli se ferme.
   À la fin, chaque exercice devient une perf mxml (rs = reps de chaque série, ks = poids de chaque série). */
const LK = () => `tf_libre.${me()}`;
const LIB = () => { try { return JSON.parse(localStorage.getItem(LK()) || 'null'); } catch (e) { return null; } };
const libSave = L => { try { L ? localStorage.setItem(LK(), JSON.stringify(L)) : localStorage.removeItem(LK()); } catch (e) {} };
const LSTEP = () => { let sm = false; try { sm = JSON.parse(localStorage.getItem('tf_prefs') || '{}').petits; } catch (e) {} return sm ? 1.25 : 2.5; };
/* Recherche par muscle : taper « épaule », « pecs », « dos »… propose les exercices de ce muscle.
   [nom affiché, mots qu'on peut taper (sans accents), exercices (regex sur le nom sans accents)] */
const MUS = [
 ['les épaules', ['epaule', 'deltoide', 'delt'], /militaire|elevation|face pull|oiseau|piquee|y-t-w|arnold|rowing menton|shrug|haussement|rotation externe|pull-apart|push press/],
 ['les pectoraux', ['pec', 'pectora', 'poitrine', 'torse'], /couche|incline(?!e)|decline|ecarte(?!s)|pompes(?! piquee)|dips|butterfly/],
 ['le dos', ['dos', 'dorsa', 'lats', 'trapeze'], /tirage|rowing|traction|face pull|superman|y-t-w|soulevé de terre$|souleve de terre$|pull-over|shrug|haussement|pull-apart|lombaire|bird dog|chat-vache|nage au sol/],
 ['les biceps', ['bicep'], /^curl|curl (bic|mart|serv|pup|inc|bar|con)|supination/],
 ['les triceps', ['tricep'], /tricep|dips|barre au front|pompes diamant/],
 ['les bras', ['bras'], /^curl|curl (bic|mart|serv|pup|inc|bar)|tricep|dips|barre au front|pompes diamant/],
 ['les jambes', ['jambe', 'cuisse', 'quadri', 'quad'], /squat|presse|fente|leg |step-up|chaise contre|roumain|mollet|souleve de terre|adducteur|patineur|montees de genoux|saut sur caisse/],
 ['les ischios', ['ischio'], /leg curl|roumain|souleve de terre|good morning|talons-fesses/],
 ['les fessiers', ['fess', 'fesse', 'glute', 'gluteaux'], /hip thrust|pont fessier|kickback (fessier|elastique)|donkey|fire hydrant|clamshell|abduction|fente|squat sumo|step-up|bulgare|roumain|terre sumo|good morning|lombaire|bird dog|patineur|squat une jambe|planche inversee/],
 ['les mollets', ['mollet'], /mollet/],
 ['les abdos', ['abdo', 'abdomina', 'ventre', 'gainage', 'sangle', 'core', 'oblique'], /crunch|gainage|mountain|releve de jambes|planche|russian twist|roue abdo|releve de genoux|pallof|bucheron|battements|hollow|dead bug|genou-coude|sit-up|v-up|ciseaux/],
 ['le cardio', ['cardio'], /burpee|velo|rameur|mountain|saut|swing|corde a|jacks|montees de genoux|talons-fesses|patineur|boxe/]];
/* Étirements : muscles travaillés → zones (etirements.js, chargé seulement quand on s'en sert) */
const ZMUS = { 'les épaules': ['epa'], 'les pectoraux': ['pec'], 'le dos': ['dos'], 'les biceps': ['bic'], 'les triceps': ['tri'], 'les jambes': ['qua', 'fes'], 'les ischios': ['isc'], 'les fessiers': ['fes'], 'les mollets': ['mol'], 'les abdos': ['abd'], 'le cardio': ['cardio'] };
const zonesOf = exs => { const c = {}; exs.forEach(x => { const n = norm(nm(x)); MUS.forEach(([l, , re]) => (ZMUS[l] || []).forEach(z => { if (re.test(n)) c[z] = (c[z] || 0) + 1; })); }); const k = Object.keys(c).sort((a, b) => c[b] - c[a]); return k.length > 1 ? k.filter(z => z !== 'cardio') : k; };
/* Cours à la maison (cours.js, chargé seulement quand on s'en sert) */
const cours = () => { if (window.CR) return window.CR.choose(); const s = document.createElement('script'); s.src = 'cours.js'; s.onload = () => window.CR?.choose(); document.head.appendChild(s); };
const carteCours = () => `<button class="mu-cours" data-mu="cours"><img src="cours/chatvache.jpg" alt="" width="104" height="86"><span><b>Cours à la maison</b><small>Pilates, cardio sans saut, étirements</small></span></button>`;
const etir = fn => { if (window.ET) return fn(window.ET); const s = document.createElement('script'); s.src = 'etirements.js'; s.onload = () => window.ET && fn(window.ET); document.head.appendChild(s); };
const musOf = q => { let n = norm(q); if (n.length > 3) n = n.replace(/s$/, ''); return n.length < 3 ? null : MUS.find(([, k]) => k.some(w => w.startsWith(n) || n.startsWith(w))) || null; };
/* Exercices de salle courants en plus de ceux expliqués (sans fiche « comment faire ») */
const EXPLUS = ['Élévations frontales', 'Rowing menton', 'Shrug (haussement d’épaules)', 'Développé épaules machine', 'Élévations latérales poulie', 'Pec deck (butterfly)', 'Développé décliné', 'Pull-over', 'Barre au front', 'Curl pupitre', 'Russian twist', 'Leg curl assis', 'Hack squat'];
/* Exercices créés par la personne : nom, consigne, lien vidéo */
const mesEx = () => Object.values(S().mxex?.[me()] || {}).filter(x => x?.n);
const monEx = n => mesEx().find(x => norm(x.n) === norm(n));
const vidOk = v => /^https:\/\/\S+$/.test(v || '');
function creerEx(o) {
 const n = String(o.n || '').trim().slice(0, 60), note = String(o.note || '').trim().slice(0, 200); let vid = String(o.vid || '').trim().slice(0, 300);
 if (vid && !/^https?:\/\//i.test(vid)) vid = 'https://' + vid; vid = vid.replace(/^http:/i, 'https:');
 if (!n) return null; const x = { n, ...(note ? { note } : {}), ...(vidOk(vid) ? { vid } : {}) };
 const id = Object.entries(S().mxex?.[me()] || {}).find(([, v]) => v && norm(v.n) === norm(n))?.[0] || uid();
 set({ [`mxex.${me()}.${id}`]: x }); return x;
}
function libNewDraw() {
 const e = SH.e;
 $('#mus').innerHTML = `<div class="mx-mh"><h3>Créer un exercice</h3><button class="s" data-mu="lpick">Retour</button></div>
 <label class="mu-f">Nom de l’exercice<input data-ne="n" type="text" maxlength="60" value="${esc(e.n)}" placeholder="Ex. Tirage élastique un bras" autocomplete="off"></label>
 <label class="mu-f">Consigne <small class="mut">(facultatif)</small><textarea data-ne="note" rows="2" maxlength="200" placeholder="Ex. Descente lente, dos plat">${esc(e.note)}</textarea></label>
 <label class="mu-f">Lien vidéo <small class="mut">(facultatif)</small><input data-ne="vid" type="url" inputmode="url" maxlength="300" value="${esc(e.vid)}" placeholder="https://…" autocomplete="off"></label>
 <div class="bar"><button class="p" data-mu="lnew">Créer et ajouter</button></div>`;
}
const exAll = () => { const m = new Map(); [...mesEx().map(x => x.n), ...exList(logs().filter(e => e.kind !== 'v')), ...EXS, ...Object.keys(HOW), ...EXPLUS].forEach(x => { const k = norm(nm(x)); if (x && !m.has(k)) m.set(k, x); }); return [...m.values()]; };
const lastTxt = ex => { const l = logs().find(e => e.kind !== 'v' && norm(e.ex) === norm(ex)); if (!l) return '';
 return `Dernière fois (${new Date(l.d + 'T12:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })}) : ${setsTxt(l)}`; };
/* Haltères : poids noté par bras (16 kg par bras), affiché « 16 kg/bras » */
const KU = e => e?.pb ? ' kg/bras' : ' kg';
const PBX = /halt[eè]re|[ée]l[ée]vations? lat[ée]rales?|oiseau|kettlebell/i;
function setsTxt(e) {
 const u = e.u === 's' ? ' s' : '', rs = e.rs || Array(Math.max(1, e.sets || 1)).fill(e.reps), ks = e.ks || rs.map(() => e.kg || 0);
 if (e.dg) return rs.map((r, j) => `${r}${u || ' reps'}${ks[j] ? ' × ' + kg(ks[j]) + KU(e) : ''}${e.dg[j] ? ` (dégressive ${e.dg[j].map(d => `${d.r}${d.kg ? ' × ' + kg(d.kg) + KU(e) : ' reps'}`).join(' puis ')})` : ''}`).join(', ');
 if (ks.every(k => k === ks[0])) return `${rs.length > 1 && rs.every(r => r === rs[0]) ? rs.length + ' × ' + rs[0] + (u || ' reps') : rs.join(', ') + (u || ' reps')}${ks[0] ? ' à ' + kg(ks[0]) + KU(e) : ''}`;
 return rs.map((r, j) => `${r}${u}${ks[j] ? ' × ' + kg(ks[j]) + KU(e) : ''}`).join(', ');
}
/* Séances libres enregistrées : chaque exercice est une perf mxml, regroupées par séance (sid, ou jour + heure pour les anciennes) */
const skey = e => e.sid || e.d + ' ' + e.t;
function libSessions() {
 const m = new Map(); logs().filter(e => e.day === 'Séance libre').forEach(e => { const k = skey(e); if (!m.has(k)) m.set(k, { k, d: e.d, t: e.t, dur: e.dur, nom: e.nom, eff: e.eff, es: [] }); m.get(k).es.push(e); });
 return [...m.values()].map(x => ({ ...x, es: x.es.sort((a, b) => (a.o ?? 0) - (b.o ?? 0)) }));
}
const lastSess = () => libSessions()[0]?.es || null;
/* Carnet : toutes les séances de muscu, libres ou de programme */
function allSessions() {
 const m = new Map(); logs().filter(e => e.kind !== 'v' && !e.imp).forEach(e => { const k = skey(e); if (!m.has(k)) m.set(k, { k, d: e.d, t: e.t, dur: e.dur, nom: e.nom, eff: e.eff, day: e.day, es: [] }); m.get(k).es.push(e); });
 return [...m.values()].map(x => ({ ...x, es: x.es.sort((a, b) => (a.o ?? 0) - (b.o ?? 0)) }));
}
const sessName = x => x.nom || (x.day && x.day !== 'Séance libre' ? plain(x.day).split(' · ')[0] : `${x.es.map(e => nm(e.ex)).slice(0, 3).join(', ')}${x.es.length > 3 ? '…' : ''}`);
const volKg = e => e.u === 's' ? 0 : ((e.rs || Array(Math.max(1, e.sets || 1)).fill(e.reps || 0)).reduce((t, r, j) => t + r * (+(e.ks?.[j] ?? e.kg) || 0), 0) + Object.values(e.dg || {}).flat().reduce((t, d) => t + d.r * (d.kg || 0), 0)) * (e.pb ? 2 : 1);
function vMois(ss) {
 const mois = today().slice(0, 7), L = ss.filter(x => x.d.startsWith(mois)); if (!L.length) return '';
 const n = L.reduce((t, x) => t + x.es.reduce((a, e) => a + nSets(e), 0), 0), v = Math.round(L.reduce((t, x) => t + x.es.reduce((a, e) => a + volKg(e), 0), 0));
 return `<div class="card mu-mois"><small class="mut">Ce mois-ci</small><div class="mu-lst"><div><b>${L.length}</b><small>séance${L.length > 1 ? 's' : ''}</small></div><div><b>${n}</b><small>série${n > 1 ? 's' : ''}</small></div><div><b>${v.toLocaleString('fr-FR')}</b><small>kg soulevés</small></div></div></div>`;
}
const fdl = s => new Date(s + 'T12:00').toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
const fdc = s => new Date(s + 'T12:00').toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' });
const perfTxt = e => e.kind === 'v' ? (e.km ? `${kg(e.km)} km · ${Math.round((e.dur || 0) / 60)} min · ${e.kcal || 0} kcal` : `${Math.round((e.dur || 0) / 60)} min`) : e.ks ? setsTxt(e) : e.rs ? `${e.rs.join(', ')} ${e.u === 's' ? 's' : 'reps'}${e.kg ? ' à ' + kg(e.kg) + ' kg' : ''}` : `${e.sets > 1 ? e.sets + ' × ' : ''}${e.reps} ${e.u === 's' ? 's' : 'reps'}${e.kg ? ' à ' + kg(e.kg) + ' kg' : ''}`;
const nSets = e => e.rs?.length || e.sets || 1;
let LALL = false;
/* Mes séances / Mes exercices : repliés par défaut, on touche le titre pour les dévoiler (gardé sur l'appareil) */
const LHO = () => { try { return JSON.parse(localStorage.getItem('tf_lhopen') || '{}'); } catch (e) { return {}; } };
const lhHead = (k, t, n) => `<button class="mx-mh mu-lhh" data-mu="lhtog" data-v="${k}" aria-expanded="${!!LHO()[k]}"><h3>${t}</h3><span class="mut">${n}</span><svg class="mu-chev" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button>`;
function vLibHist() {
 const ss = allSessions(), ex = exList(logs().filter(e => e.kind !== 'v')), O = LHO();
 if (!ss.length && !ex.length) return '';
 const sh = LALL ? ss : ss.slice(0, 5);
 return `${vMois(ss)}${ss.length ? `<div class="card mu-lh${O.s ? ' on' : ''}">${lhHead('s', 'Mes séances', ss.length)}${O.s ? `
 ${sh.map(x => `<button class="mu-lsr" data-mu="lsess" data-v="${esc(x.k)}"><span class="mu-lsd"><b>${new Date(x.d + 'T12:00').getDate()}</b><small>${esc(new Date(x.d + 'T12:00').toLocaleDateString('fr-FR', { month: 'short' }))}</small></span><span class="grow"><b>${esc(sessName(x))}</b><small>${x.es.length} exercice${x.es.length > 1 ? 's' : ''} · ${x.es.reduce((s, e) => s + nSets(e), 0)} séries${x.dur ? ` · ${x.dur} min` : ''}${x.eff ? ` · ${effTxt(x.eff)}` : ''}</small></span>${ico('<path d="m9 6 6 6-6 6"/>', 16)}</button>`).join('')}
 ${ss.length > 5 ? `<button class="s mu-lmore" data-mu="lall">${LALL ? 'Voir moins' : `Voir les ${ss.length} séances`}</button>` : ''}` : ''}</div>` : ''}
 ${ex.length ? `<div class="card mu-lh${O.e ? ' on' : ''}">${lhHead('e', 'Mes exercices', ex.length)}${O.e ? `
 ${ex.map(x => { const es = logs().filter(e => e.kind !== 'v' && norm(e.ex) === norm(x)), b = best(x); return `<button class="mu-lsr" data-mu="lexh" data-v="${esc(x)}"><span class="grow"><b>${esc(nm(x))}</b><small>${es.length} fois · dernière ${esc(fdc(es[0].d))}</small></span>${b ? `<span class="mu-lbest"><b>${kg(b)}</b><small>max estimé</small></span>` : ''}${ico('<path d="m9 6 6 6-6 6"/>', 16)}</button>`; }).join('')}` : ''}</div>` : ''}`;
}
function libSessDraw() {
 const x = allSessions().find(z => z.k === SH.k); if (!x) return close();
 $('#mus').innerHTML = `<div class="mx-mh"><h3>${esc(x.nom || (x.day && x.day !== 'Séance libre' ? sessName(x) : fdl(x.d).replace(/^./, c => c.toUpperCase())))}</h3><button class="s" data-mu="close">Fermer</button></div>
 <p class="mut" style="margin:-4px 0 10px">${x.nom || (x.day && x.day !== 'Séance libre') ? esc(fdl(x.d).replace(/^./, c => c.toUpperCase())) : 'Séance libre'}${x.t ? ` à ${esc(x.t.replace(':', ' h '))}` : ''}${x.dur ? ` · ${x.dur} min` : ''}${x.eff ? ` · ${effTxt(x.eff)} (${EFF[x.eff].toLowerCase()})` : ''}</p>
 <div class="mu-lsx">${x.es.map(e => `<button class="mu-lsr" data-mu="lexh" data-v="${esc(e.ex)}"><span class="grow"><b>${esc(nm(e.ex))}</b>${e.ss ? '<small class="mu-sstag">Superset</small>' : ''}<small>${esc(perfTxt(e))}</small>${e.note ? `<small class="mu-hn">${esc(e.note)}</small>` : ''}</span>${ico('<path d="m9 6 6 6-6 6"/>', 16)}</button>`).join('')}</div>
 <div class="bar"><button data-mu="lshare">${ico(I.share, 15)} Partager</button><button data-mu="lpub">Publier sur mon profil</button><button class="p" data-mu="lredo">Refaire cette séance</button></div>
 <button class="mu-lpast" data-mu="lkeep">En faire un programme</button>
 <button class="mx-del mx-dell" data-mu="lsdel">Supprimer cette séance</button>`;
}
function libExDraw() {
 const ex = SH.ex, es = logs().filter(e => e.kind !== 'v' && norm(e.ex) === norm(ex)), sec = es.some(e => e.u === 's');
 const b = best(ex), hv = es.reduce((m, e) => Math.max(m, ...(e.ks || [e.kg || 0])), 0), lg = es.reduce((m, e) => Math.max(m, ...(e.rs || [e.reps || 0])), 0);
 const nt = es.find(e => e.note)?.note;
 $('#mus').innerHTML = `<div class="mx-mh"><h3>${esc(nm(ex))}</h3><button class="s" data-mu="${SH.back ? 'lback' : 'close'}">${SH.back ? 'Retour' : 'Fermer'}</button></div>
 <div class="mu-lst">${sec ? `<div><b>${lg}</b><small>secondes, record</small></div>` : `${b ? `<div><b>${kg(b)}</b><small>${es[0]?.pb ? 'kg par bras, max estimé' : 'kg, max estimé'}</small></div>` : ''}${hv ? `<div><b>${kg(hv)}</b><small>${es[0]?.pb ? 'kg par bras, plus lourd' : 'kg, plus lourd'}</small></div>` : `<div><b>${lg}</b><small>reps, record</small></div>`}`}<div><b>${es.length}</b><small>fois</small></div></div>
 ${nt ? `<p class="mu-lnt"><span>Dernière note</span>${esc(nt)}</p>` : ''}
 <h4 class="mu-h4">Toutes tes perfs</h4>
 <div class="mu-lsx">${es.map(e => `<div class="mu-h"><div class="grow"><b>${esc(fdc(e.d))}</b><small>${esc(perfTxt(e))}${e.day && e.day !== 'Séance libre' ? ` · ${esc(e.day.split(' · ')[0])}` : ''}</small>${e.note ? `<small class="mu-hn">${esc(e.note)}</small>` : ''}</div>${!sec && e1rm(e.kg, e.reps) && e1rm(e.kg, e.reps) === b ? '<span class="mu-ok">Record</span>' : ''}</div>`).join('') || '<p class="mut">Pas encore de perf.</p>'}</div>`;
}
/* ---------- Partager une séance libre (partage.js) : exercices et séries ; charges et notes seulement si on veut ---------- */
const objTxt = e => { const rs = e.rs || [], u = e.u === 's' ? ' s' : ''; if (!rs.length) return ''; const ks = e.ks || [];
 const r = rs.every(v => v === rs[0]) ? `${rs.length} × ${rs[0]}${u}` : rs.join(', ') + (u || ' reps'); const k = ks.length && ks.every(v => v === ks[0]) ? ks[0] : 0;
 return r + (k ? ` · ${kg(k)}${KU(e)}` : ks.some(Boolean) ? ` · ${ks.map(kg).join('/')} kg` : ''); };
function shareSess(x) {
 const titre = x.nom || (x.es.length > 2 ? `${nm(x.es[0].ex)} et ${x.es.length - 1} autres` : x.es.map(e => nm(e.ex)).join(' + '));
 window.PT.envoyer({ kind: 'seance', titre, sous: `${x.nom ? `« ${x.nom} » · ` : ''}${fdl(x.d).replace(/^./, c => c.toUpperCase())} · ${x.es.length} exercice${x.es.length > 1 ? 's' : ''}`,
  rows: [{ k: 'ex', l: `Les ${x.es.length} exercice${x.es.length > 1 ? 's' : ''} et séries`, on: true, lock: true }],
  opts: [{ k: 'kg', l: 'Mes charges (kg)', on: false }, ...(x.es.some(e => e.note) ? [{ k: 'note', l: 'Mes notes', on: false }] : [])],
  build: (_, o) => ({ n: x.es.length, data: { nom: titre, es: x.es.map(e => { const rs = e.rs || Array(Math.max(1, e.sets || 1)).fill(e.reps || 0); return { ex: nm(e.ex), rs, ...(e.ss ? { ss: e.ss } : {}), ...(e.u ? { u: e.u } : {}), ...(e.pb ? { pb: 1 } : {}), ...(o.kg ? { ks: e.ks || rs.map(() => e.kg || 0) } : {}), ...(o.note && e.note ? { note: e.note } : {}) }; }) } }) });
}
/* Publier une séance libre sur son profil public : exercices et séries seulement (ni charges ni notes) */
async function pubSess(x) {
  if (!window.RP?.pubRpc) return toast('Publication indisponible pour le moment');
 const titre = x.nom || (x.es.length > 2 ? `${nm(x.es[0].ex)} et ${x.es.length - 1} autres` : x.es.map(e => nm(e.ex)).join(' + ')), es = x.es.map(e => { const rs = e.rs || Array(Math.max(1, e.sets || 1)).fill(e.reps || 0); return { ex: nm(e.ex), rs, ...(e.ss ? { ss: e.ss } : {}), ...(e.u ? { u: e.u } : {}), ...(e.pb ? { pb: 1 } : {}) }; });
 if (window.PROPRE && !window.PROPRE(titre, ...es.map(e => e.ex))) return toast('Le nom de la séance contient une insulte : change-le');
 try { await RP.pubRpc('tf_seance_publier', { p_nom: titre, p_data: { nom: titre, es }, p_meta: `${es.length} exercice${es.length > 1 ? 's' : ''}` }); toast('Séance publiée sur ton profil'); }
 catch (e) { toast(/profil/.test(e.message) ? 'Crée d’abord ton profil public : touche ton prénom en haut, puis Profil public' : /trop/.test(e.message) ? '30 séances publiques au maximum' : 'Publication impossible, vérifie ta connexion'); }
}
/* Séance reçue : elle devient la séance libre en cours, avec tes propres charges (dernière perf) */
function importSeance(d, titre, de) {
 const es = (d?.es || []).filter(e => e?.ex).slice(0, 30); if (!es.length || !me()) return;
 if (LIB()?.ex.length && !confirm('Une séance est déjà en cours. Ajouter ces exercices à la suite ?')) return;
 const G = {};
 es.forEach(e => { const k = libAdd(String(e.ex).slice(0, 80)), L = LIB(), x = L.ex[k], had = logs().some(l => l.kind !== 'v' && norm(l.ex) === norm(x.ex));
  if (!had) { if (e.rs?.[0]) x.r = +e.rs[0] || x.r; if (e.u === 's') x.u = 's'; if (e.pb) x.pb = 1; }
  x.obj = objTxt({ ...e, ks: undefined }); if (de) x.de = String(de).slice(0, 40); if (e.ss) x.ss = G[e.ss] ||= uid(); libSave(L); });
 ssFix();
 const L = LIB(); if (L && !L.nom && titre) { L.nom = String(titre).slice(0, 60); libSave(L); }
 MV = 'libre'; window.MM?.go?.('muscu'); toast(`Séance${de ? ' de ' + de : ''} prête : ${es.length} exercice${es.length > 1 ? 's' : ''}, mets tes charges`);
}
function libAdd(ex) {
 const L = LIB() || { t0: Date.now(), ex: [] }, l = logs().find(e => e.kind !== 'v' && norm(e.ex) === norm(ex));
 const u = l?.u || (/(^|[\s(])(gainage|planche|chaise|cardio|v[ée]lo|rameur|corde)/i.test(ex) ? 's' : undefined);
 const ln = logs().find(e => e.kind !== 'v' && e.note && norm(e.ex) === norm(ex));
 const pb = l ? !!l.pb : PBX.test(ex);
 const prev = l && (l.rs || []).map((r, j) => ({ r, kg: l.ks?.[j] ?? l.kg ?? 0, ...(l.dg?.[j] ? { d: l.dg[j] } : {}) }));
 L.ex.push({ ex, u, ...(pb ? { pb: 1 } : {}), ...(prev?.length ? { prev } : {}), kg: l ? (l.ks?.[0] ?? l.kg ?? 0) : 0, r: l ? (l.rs?.[0] ?? l.reps ?? 10) : u === 's' ? 30 : 10, sets: [], note: ln ? ln.note : '' });
 libSave(L); return L.ex.length - 1;
}
/* ---------- Supersets : 2 ou 3 exercices voisins avec le même « ss », une série de chaque puis le repos ---------- */
const ssGroup = (L, k) => { const g = L.ex[k]?.ss; return g ? L.ex.map((x, i) => x.ss === g ? i : -1).filter(i => i >= 0) : [k]; };
const ssClean = L => { L.ex.forEach(x => { if (x.ss && L.ex.filter(y => y.ss === x.ss).length < 2) delete x.ss; }); return L; };
function ssFix() { const L = LIB(); if (L) libSave(ssClean(L)); }
/* Ajoute l'exercice j au bloc de l'exercice k, juste après le dernier du bloc ; renvoie sa nouvelle place */
function ssLink(k, j) {
 const L = LIB(), a = L?.ex[k], b = L?.ex[j]; if (!a || !b || a === b || b.ss || ssGroup(L, k).length >= 3) return j;
 a.ss = b.ss = a.ss || uid(); L.ex.splice(j, 1);
 const at = Math.max(...L.ex.map((x, i) => x !== b && x.ss === a.ss ? i : -1)) + 1;
 L.ex.splice(at, 0, b); libSave(L); return at;
}
/* Refaire des exercices déjà enregistrés, supersets compris */
function libRedo(es) {
 const G = {};
 es.forEach(e => { const k = libAdd(e.ex); if (e.ss) { const L = LIB(); L.ex[k].ss = G[e.ss] ||= uid(); libSave(L); } });
 ssFix();
}
function ssDraw() {
 const L = LIB(), x = L?.ex[SH.k]; if (!x) return close();
 const libres = L.ex.map((y, j) => [y, j]).filter(([y, j]) => j !== SH.k && !y.ss);
 $('#mus').innerHTML = `<div class="mx-mh"><h3>Superset</h3><button class="s" data-mu="close">Fermer</button></div>
 <p class="mut" style="margin:-2px 0 12px">Avec quel exercice enchaîner <b>${esc(nm(x.ex))}</b> ? Une série de chaque à la suite, puis le repos.</p>
 <div class="mu-lpl">${libres.map(([y, j]) => `<button data-mu="sspick" data-j="${j}">${fig(y.ex, 44, false) ? `<span class="mu-th">${fig(y.ex, 44, false)}</span>` : ''}<span class="grow">${esc(nm(y.ex))}</span>${ico(I.plus, 16)}</button>`).join('')}</div>
 <button class="big mu-lcr" data-mu="ssnew">${ico(I.plus, 18)} Choisir un autre exercice</button>`;
}
/* ---------- Séance par muscle : on choisit 1 ou 2 muscles (ex. pecs + épaules), l'appli propose les exercices ----------
   [nom, gros exercices, exercices de finition] ; chaque exercice : [nom, où : s = salle, h = haltères, p = sans matériel].
   Les exercices proposés tournent d'une fois à l'autre (compteur par muscle) pour varier. */
const MPOOL = {
 pecs: ['Pecs', [['Développé couché', 's'], ['Développé incliné haltères', 's'], ['Développé incliné barre', 's'], ['Développé couché haltères', 's'], ['Développé assis machine', 's'], ['Dips', 's'], ['Développé couché haltères au sol', 'h'], ['Pompes', 'hp'], ['Pompes pieds surélevés', 'p']],
  [['Écarté poulie', 's'], ['Pec deck (butterfly)', 's'], ['Écarté haltères', 's'], ['Pompes larges', 'hp'], ['Pompes diamant', 'hp'], ['Pompes sur les genoux', 'p']]],
 dos: ['Dos', [['Tirage vertical', 's'], ['Rowing barre', 's'], ['Tractions assistées', 's'], ['Tractions', 's'], ['Rowing haltère', 'sh'], ['Rowing deux haltères buste penché', 'sh'], ['Rowing inversé sous une table', 'p'], ['Tirage élastique', 'h']],
  [['Rowing assis poulie', 's'], ['Tirage vertical prise serrée', 's'], ['Pull-over poulie', 's'], ['Tirage élastique', 'h'], ['Superman', 'hp']]],
 epaules: ['Épaules', [['Développé militaire haltères', 'sh'], ['Développé militaire barre', 's'], ['Développé Arnold', 'sh'], ['Développé épaules machine', 's'], ['Pompes piquées (pike)', 'p']],
  [['Élévations latérales', 'sh'], ['Élévations latérales poulie', 's'], ['Face pull', 's'], ['Oiseau haltères', 'sh'], ['Élévations frontales', 'sh'], ['Y-T-W au sol', 'p']]],
 biceps: ['Biceps', [['Curl barre', 's'], ['Curl biceps haltères', 'sh'], ['Curl pupitre', 's'], ['Curl serviette (isométrique)', 'p']],
  [['Curl marteau', 'sh'], ['Curl poulie', 's'], ['Curl incliné haltères', 's']]],
 triceps: ['Triceps', [['Barre au front', 's'], ['Développé couché prise serrée', 's'], ['Dips', 's'], ['Extension triceps haltère', 'h'], ['Dips sur chaise', 'hp'], ['Pompes diamant', 'p']],
  [['Extension triceps corde', 's'], ['Extension triceps barre poulie', 's'], ['Extension triceps haltère', 's'], ['Pompes diamant', 'h'], ['Pompes sur les genoux', 'p']]],
 jambes: ['Jambes', [['Squat', 's'], ['Presse à cuisses', 's'], ['Hack squat', 's'], ['Squat gobelet', 'sh'], ['Fentes bulgares', 'sh'], ['Soulevé de terre roumain', 's'], ['Squat', 'p'], ['Fentes bulgares (chaise)', 'p'], ['Soulevé de terre roumain haltères', 'h']],
  [['Leg extension', 's'], ['Leg curl', 's'], ['Leg curl assis', 's'], ['Fentes haltères', 'sh'], ['Step-up haltères', 'sh'], ['Mollets debout', 's'], ['Mollets une jambe', 'hp'], ['Fentes arrière', 'p'], ['Chaise contre le mur', 'hp'], ['Squat sauté', 'p'], ['Fentes avant', 'p'], ['Fentes arrière haltères', 'h']]],
 fessiers: ['Fessiers', [['Hip thrust', 's'], ['Soulevé de terre roumain', 's'], ['Fentes bulgares', 'sh'], ['Hip thrust haltère', 'h'], ['Soulevé de terre roumain haltères', 'h'], ['Pont fessier', 'p'], ['Fentes bulgares (chaise)', 'p']],
  [['Kickback fessier poulie', 's'], ['Abduction machine', 's'], ['Step-up haltères', 'sh'], ['Presse à cuisses unilatérale', 's'], ['Pont fessier une jambe', 'hp'], ['Abduction élastique', 'h'], ['Kickback élastique', 'h'], ['Donkey kick', 'p'], ['Fire hydrant', 'p'], ['Clamshell', 'p'], ['Fentes latérales', 'hp']]],
 abdos: ['Abdos', [], [['Gainage', 'shp'], ['Crunch poulie', 's'], ['Crunch', 'shp'], ['Relevé de jambes', 'shp'], ['Gainage latéral', 'shp'], ['Mountain climbers', 'hp'], ['Gainage épaules touchées', 'hp']]]
};
const MEQ = { salle: ['s', 'Salle'], H: ['h', 'Haltères'], P: ['p', 'Sans matériel'] };
const MROT = () => { try { return JSON.parse(localStorage.getItem(`tf_mrot.${me()}`) || '{}'); } catch (e) { return {}; } };
/* Exercices proposés pour les muscles choisis. SH.sw = exercices changés à la main (position -> nom) */
/* Pas deux exercices presque identiques dans une même séance (ex. écarté poulie + pec deck) : une famille = un seul exercice (ou 2 pour le dos) */
const FAMS = [[/écarté|pec deck|butterfly/i, 'fly', 1], [/développé incliné/i, 'incl', 1], [/pompes/i, 'push', 3], [/^dips/i, 'dips', 1], [/élévations latérales/i, 'lat', 1], [/oiseau|face pull|y-t-w/i, 'rear', 1],
 [/tirage vertical|tractions|pull-over/i, 'pull', 2], [/rowing|tirage élastique/i, 'row', 2], [/curl (biceps|marteau|barre|pupitre|poulie|incliné)/i, 'curl', 2], [/extension triceps|barre au front/i, 'tri', 2],
 [/^squat|presse à cuisses|hack|chaise contre/i, 'quad', 1], [/fentes|step-up|bulgares/i, 'lunge', 1], [/soulevé de terre roumain/i, 'hinge', 1], [/leg curl/i, 'ham', 1], [/mollets/i, 'calf', 1],
 [/hip thrust|pont fessier/i, 'bridge', 1], [/kickback|donkey/i, 'kick', 1], [/abduction|clamshell|hydrant/i, 'abd', 1], [/gainage/i, 'plank', 2], [/crunch|relevé de jambes/i, 'abs', 2]];
const famOf = x => FAMS.find(f => f[0].test(x));
function mPlan(ms, eq, rot, tot) {
 const t = MEQ[eq][0], out = [], used = new Set(), one = ms.length === 1;
 ms.forEach((m, mi) => { const q = tot ? Math.floor(tot / ms.length) + (mi < tot % ms.length ? 1 : 0) : (one ? 5 : 3), [, A, B] = MPOOL[m], a = A.filter(x => x[1].includes(t)).map(x => x[0]), b = B.filter(x => x[1].includes(t)).map(x => x[0]), r = rot[m] || 0;
  const take = (L, n, o, rx = 0) => { let k = 0; for (let j = 0; j < L.length && k < n; j++) { const x = L[(o + j) % L.length], f = famOf(x); if (!used.has(x) && !(f && out.filter(y => famOf(y.ex) === f).length >= f[2] + rx)) { used.add(x); out.push({ ex: x, m }); k++; } } return k; };
  const nA = a.length ? (q >= 4 ? 2 : 1) : 0, gotA = take(a, nA, r), nB = q - gotA;
  const gotB = take(b, nB, r * 2); if (gotB < nB) take(a, nB - gotB, r + nA);
  const mine = () => out.filter(y => y.m === m).length, want = Math.min(q, one ? 3 : 2); if (mine() < want) take([...a, ...b], want - mine(), r, 1); });
 return out;
}
function mExs() { const P = mPlan(SH.ms, SH.eq, SH.rot, SH.n); return P.map((x, k) => SH.sw[k] ? { ...x, ex: SH.sw[k] } : x); }
function mSwapNext(k) {
 const cur = mExs(), x = cur[k], [, A, B] = MPOOL[x.m], t = MEQ[SH.eq][0], L = [...A, ...B].filter(y => y[1].includes(t)).map(y => y[0]).filter((y, i, a) => a.indexOf(y) === i);
 const taken = new Set(cur.map(y => y.ex)); for (let j = 1; j <= L.length; j++) { const y = L[(L.indexOf(x.ex) + j) % L.length]; if (!taken.has(y)) { SH.sw[k] = y; return; } }
 toast('Pas d’autre exercice pour ce muscle avec ce matériel');
}
function mDraw() {
 const ms = SH.ms, ex = ms.length ? mExs() : [];
 $('#mus').innerHTML = `<div class="mx-mh"><h3>Séance par muscle</h3><button class="s" data-mu="close">Fermer</button></div>
 <p class="mut" style="margin:-2px 0 10px">Choisis 1 ou 2 muscles : l’appli te propose les exercices. Ils changent d’une fois à l’autre.</p>
 <div class="mu-mch" role="group" aria-label="Muscles à travailler">${Object.entries(MPOOL).map(([k, [n]]) => `<button data-mu="mmus" data-v="${k}" class="${ms.includes(k) ? 'on' : ''}" aria-pressed="${ms.includes(k)}">${n}</button>`).join('')}</div>
 <div class="seg mu-eq" role="group" aria-label="Matériel" style="margin-top:10px">${Object.entries(MEQ).map(([k, [, l]]) => `<button data-mu="mmeq" data-v="${k}" class="${SH.eq === k ? 'on' : ''}" aria-pressed="${SH.eq === k}">${l}</button>`).join('')}</div>
 <div class="mu-mn" role="group" aria-label="Nombre d’exercices"><span class="mut">Exercices</span>${[[0, 'Auto'], [4, '4'], [5, '5'], [6, '6'], [7, '7']].map(([k, l]) => `<button data-mu="mmn" data-v="${k}" class="${(SH.n || 0) === k ? 'on' : ''}" aria-pressed="${(SH.n || 0) === k}">${l}</button>`).join('')}</div>
 ${ex.length && SH.n > ex.length ? `<p class="mut">Pas plus de ${ex.length} exercices différents pour ce choix de muscles et de matériel.</p>` : ''}
 ${ex.length ? `<h4 class="mu-h4" style="margin-top:14px">${esc(ms.map(m => MPOOL[m][0]).join(' + '))} · ${ex.length} exercices</h4>
 <div class="mu-mlist">${ex.map((x, k) => `<div class="mu-mrow">${fig(x.ex, 34, false) ? `<span class="mu-th">${fig(x.ex, 34, false)}</span>` : ''}<span class="grow"><b>${esc(nm(x.ex))}</b><small>${esc(MPOOL[x.m][0])} · 3 séries</small></span><button class="s" data-mu="mmsw" data-k="${k}" aria-label="Changer ${esc(nm(x.ex))}">Changer</button></div>`).join('')}</div>
 <button class="s mu-lmore" data-mu="mmrot">Proposer d’autres exercices</button>
 <div class="bar"><button class="p" data-mu="mmgo">Commencer la séance</button></div>` : '<p class="mut" style="margin-top:14px">Exemples : pecs + épaules, dos + biceps, jambes + abdos.</p>'}`;
}
function vLibre() {
 const L = LIB();
 if (!L) { const ls = lastSess();
  return `<div class="card mu-lib0"><h3 style="margin-top:0">Muscu libre</h3><p class="mut" style="margin:4px 0 14px">Fais ta séance à ta façon : choisis tes exercices, note chaque série (poids et reps). Le chrono de repos se lance tout seul après chaque série.</p>
  <button class="p big" data-mu="lpick">${ico(I.plus)} Commencer : choisir un exercice</button>
  <button class="big" data-mu="mmopen" style="margin-top:8px">Séance par muscle<small class="mu-lsub">Pecs + épaules, dos + biceps… l’appli propose les exercices</small></button>
  ${ls ? `<button class="big" data-mu="lagain" style="margin-top:8px">Refaire ma dernière séance${ls[0].nom ? ` « ${esc(ls[0].nom)} »` : ' libre'}<small class="mu-lsub">${esc(ls.map(e => nm(e.ex)).slice(0, 4).join(', '))}${ls.length > 4 ? '…' : ''}</small></button>` : ''}
  <button class="mu-lpast" data-mu="lpast">Noter une séance déjà faite</button></div>${vLibHist()}`;
 }
 const n = L.ex.reduce((s, x) => s + x.sets.length, 0), sec = x => x.u === 's';
 return `<div class="card mu-lhd"><div class="grow"><small>${L.d && L.d !== today() ? 'Séance déjà faite' : 'Séance libre en cours'}</small><b>${L.d && L.d !== today() ? esc(fdc(L.d)) : '<span id="mult">0:00</span>'} · ${n} série${n > 1 ? 's' : ''}</b></div><button class="s" data-mu="lcancel">Abandonner</button>${L.d ? `
 <label class="mu-ldate">Faite le<input type="date" data-ld="1" value="${esc(L.d)}" max="${today()}"></label>` : ''}</div>
 ${L.ex.map((x, k) => { const g = ssGroup(L, k), last = x.sets[x.sets.length - 1]; return `${g.length > 1 && g[0] === k ? `<div class="mu-ss"><div class="mu-ssh"><span class="grow"><b>${g.length > 2 ? 'Triset' : 'Superset'}</b><small>Une série de chaque à la suite, repos après le dernier</small></span><button class="s" data-mu="ssoff" data-k="${k}">Séparer</button></div>` : ''}<div class="card mu-lx" id="mulx${k}">
  <div class="row" style="align-items:flex-start">${fig(x.ex, 40, true) ? `<button class="mu-th" data-mu="lhow" data-k="${k}" aria-label="Voir ${esc(nm(x.ex))}">${fig(x.ex, 40, true)}</button>` : ''}<div class="grow"><b class="mu-ln">${esc(nm(x.ex))}${HOW[x.ex] || fig(x.ex, 40, true) ? ` <button class="mu-q" data-mu="lhow" data-k="${k}" aria-label="Comment faire ${esc(nm(x.ex))}">?</button>` : ''}</b><small class="mut">${lastTxt(x.ex) ? `${esc(lastTxt(x.ex))} <button class="mu-lhl" data-mu="lexh" data-v="${esc(x.ex)}">Historique</button>` : (sec(x) ? 'Première fois : tiens tant que la position reste propre.' : 'Première fois : commence léger et note le poids que tu prends. Les 2 dernières reps doivent être dures mais propres.')}</small>${x.obj ? `<small class="mu-lobj">Proposé${x.de ? ` par ${esc(x.de)}` : ''} : ${esc(x.obj)}</small>` : ''}</div><button class="s mu-del" data-mu="lrmex" data-k="${k}" aria-label="Retirer ${esc(nm(x.ex))}">${ico(I.x, 14)}</button></div>
  ${monEx(x.ex)?.vid && vidOk(monEx(x.ex).vid) ? `<a class="mu-lvid" href="${esc(monEx(x.ex).vid)}" target="_blank" rel="noopener">Vidéo de démo</a>` : ''}
  <label class="mu-lnote"><span>Note</span><textarea data-li="note" data-k="${k}" rows="1" maxlength="300" enterkeyhint="done" placeholder="Réglage machine, ressenti…" aria-label="Note pour ${esc(nm(x.ex))}">${esc(x.note || '')}</textarea></label>
  ${x.sets.length ? `<div class="mu-ls">${x.sets.map((s, j) => `<div class="mu-h"><span class="mu-ln2">Série ${j + 1}</span><b class="grow">${s.r}${sec(x) ? ' s' : ' reps'}${s.kg ? ` × ${kg(s.kg)}${KU(x)}` : ''}</b><button class="s mu-del" data-mu="ldel" data-k="${k}" data-j="${j}" aria-label="Supprimer la série ${j + 1}">${ico(I.x, 14)}</button></div>${(s.d || []).map((d, i) => `<div class="mu-h mu-drop"><span class="mu-ln2">Dégressive</span><b class="grow">${d.r} reps${d.kg ? ` × ${kg(d.kg)}${KU(x)}` : ''}</b><button class="s mu-del" data-mu="ldrop" data-k="${k}" data-j="${j}" data-i="${i}" aria-label="Supprimer la dégressive de la série ${j + 1}">${ico(I.x, 14)}</button></div>`).join('')}`).join('')}</div>` : ''}
  <div class="seg mu-lpb" role="group" aria-label="Comment noter le poids">${[[0, 'Charge totale'], [1, 'Par bras (haltères)']].map(([v, t]) => `<button data-mu="lpb" data-k="${k}" data-v="${v}" class="${!!x.pb === !!v ? 'on' : ''}" aria-pressed="${!!x.pb === !!v}">${t}</button>`).join('')}</div>
  <div class="mu-le">
      <div class="mu-lf"><span>${x.pb ? 'Par bras' : 'Poids'} <small>${x.pb ? '(un haltère)' : '(0 = poids du corps)'}</small></span><div class="mx-step sm"><button data-mu="lst" data-k="${k}" data-f="kg" data-d="-1" aria-label="Moins lourd">−</button><input type="text" inputmode="decimal" enterkeyhint="done" autocomplete="off" data-li="kg" data-k="${k}" value="${kg(x.kg)}" aria-label="${x.pb ? 'Poids par bras' : 'Poids'} en kilos pour ${esc(nm(x.ex))}"><button data-mu="lst" data-k="${k}" data-f="kg" data-d="1" aria-label="Plus lourd">+</button><em>kg</em></div></div>
   <div class="mu-lf"><span><button class="mu-lu" data-mu="lunit" data-k="${k}" aria-label="${sec(x) ? 'En secondes, passer en répétitions' : 'En répétitions, passer en secondes'}">${sec(x) ? 'Secondes' : 'Reps'} <small>changer</small></button></span><div class="mx-step sm"><button data-mu="lst" data-k="${k}" data-f="r" data-d="-1" aria-label="Moins">−</button><input type="text" inputmode="numeric" pattern="[0-9]*" enterkeyhint="done" autocomplete="off" data-li="r" data-k="${k}" value="${x.r}" aria-label="${sec(x) ? 'Secondes' : 'Répétitions'} pour ${esc(nm(x.ex))}"><button data-mu="lst" data-k="${k}" data-f="r" data-d="1" aria-label="Plus">+</button><em>${sec(x) ? 's' : 'reps'}</em></div></div>
  </div>
  ${x.dm ? `<p class="mu-dmt" role="status">Dégressive de la série ${x.sets.length} : charge baissée, sans repos.</p>` : x.prev?.[x.sets.length] ? `<p class="mut mu-prev">La dernière fois, série ${x.sets.length + 1} : ${x.prev[x.sets.length].r}${sec(x) ? ' s' : ' reps'}${x.prev[x.sets.length].kg ? ` à ${kg(x.prev[x.sets.length].kg)}${KU(x)}` : ''}${x.prev[x.sets.length].d ? `, puis dégressive ${x.prev[x.sets.length].d.map(d => `${d.r}${d.kg ? ` × ${kg(d.kg)}${KU(x)}` : ' reps'}`).join(' puis ')}` : ''}</p>` : ''}
  <button class="p big" data-mu="lok" data-k="${k}">${ico('<path d="m5 12.5 4.5 4.5L19 7.5"/>', 20)} ${x.dm ? 'Dégressive faite' : `Série ${x.sets.length + 1} faite`}</button>
  <div class="mu-lxa">${x.dm ? `<button data-mu="ldmoff" data-k="${k}">Annuler la dégressive</button>` : `${last && !sec(x) ? `<button data-mu="ldm" data-k="${k}">Dégressive</button>` : ''}${g.length < 3 ? `<button data-mu="ssopen" data-k="${k}">${g.length > 1 ? 'Ajouter au superset' : 'Superset'}</button>` : ''}`}</div></div>${g.length > 1 && g[g.length - 1] === k ? '</div>' : ''}`; }).join('')}
 <button class="big mu-ladd" data-mu="lpick">${ico(I.plus)} Ajouter un exercice</button>
 <button class="mu-lpast" data-mu="mmopen">Ajouter des exercices par muscle</button>
 <button class="p big mu-lend" data-mu="lend">Terminer et enregistrer</button>`;
}
function libPickDraw() {
 const q = norm(SH.q || ''), all = exAll(), L = q ? all.filter(x => norm(nm(x)).includes(q) || norm(x).includes(q)) : all, recent = new Set(exList(logs().filter(e => e.kind !== 'v')).slice(0, 8).map(norm));
 const exact = q && all.some(x => norm(nm(x)) === q || norm(x) === q);
 const mu = q ? musOf(q) : null, G = mu ? all.filter(x => mu[2].test(norm(x)) && !L.includes(x)) : [];
 const it = x => `<button data-mu="ladd" data-v="${esc(x)}">${fig(x, 44, false) ? `<span class="mu-th">${fig(x, 44, false)}</span>` : ''}<span class="grow">${esc(nm(x))}</span>${ico(I.plus, 16)}</button>`;
 const nw = q && !exact ? `<button class="mu-lnew" data-mu="ladd" data-v="${esc(SH.q.trim())}">${ico(I.plus, 16)}<span class="grow">Ajouter « ${esc(SH.q.trim())} »</span></button>` : '';
 const list = $('#mulpl'); const h = `${mu ? '' : nw}
 ${!q && recent.size ? `<h4 class="mu-h4">Tes exercices</h4>${all.filter(x => recent.has(norm(x))).map(it).join('')}<h4 class="mu-h4">Tous les exercices</h4>${all.filter(x => !recent.has(norm(x))).map(it).join('')}` : (mu ? `<h4 class="mu-h4">Pour ${mu[0]}</h4>${L.filter(x => mu[2].test(norm(x))).concat(G).map(it).join('')}${L.some(x => !mu[2].test(norm(x))) ? `<h4 class="mu-h4">Autres</h4>${L.filter(x => !mu[2].test(norm(x))).map(it).join('')}` : ''}` : L.map(it).join('')) || (q ? '' : '<p class="mut">Tape le nom de ton exercice ou un muscle (épaules, dos, fessiers…).</p>')}${mu ? nw : ''}`;
 if (list) { list.innerHTML = h; return; }
 $('#mus').innerHTML = `<div class="mx-mh"><h3>${SH.ss != null ? 'Enchaîner avec' : 'Choisir un exercice'}</h3><button class="s" data-mu="${SH.pp ? 'ppback' : 'close'}">${SH.pp ? 'Retour' : 'Fermer'}</button></div>
 <button class="big mu-lcr" data-mu="lcreate">${ico(I.plus, 18)} Créer un exercice</button>
 <label class="mu-f">Cherche un exercice ou un muscle<input data-lq="1" type="search" value="${esc(SH.q || '')}" placeholder="Ex. développé couché, épaules, fessiers…" autocomplete="off" enterkeyhint="done"></label>
 <div id="mulpl" class="mu-lpl">${h}</div>`;
}
function pgAjout(n) { const pp = SH.pp; pp.p.days[pp.k].ex.push(exoPerso(n)); open(pp); pgSave(); }
/* Terminer : on propose de nommer la séance (facultatif), puis on revient à l'accueil Muscu */
/* Effort ressenti de la séance, de 1 à 10 (facultatif) */
const EFF = ['', 'Très facile', 'Très facile', 'Facile', 'Facile', 'Moyen', 'Moyen', 'Difficile', 'Difficile', 'Très difficile', 'Au maximum'];
const effTxt = v => v ? `effort ${v}/10` : '';
function libNameDraw() {
 const L = LIB(); if (!L) return close(); const n = L.ex.filter(x => x.sets.length).length, ns = L.ex.reduce((s, x) => s + x.sets.length, 0), mn = Math.max(1, Math.round((Date.now() - L.t0) / 60000));
 const prev = [...new Set(libSessions().map(x => x.nom).filter(Boolean))].slice(0, 5);
 $('#mus').innerHTML = `<div class="mx-mh"><h3>Terminer la séance</h3><button class="s" data-mu="close">Fermer</button></div>
 <p class="mut" style="margin:-2px 0 14px">${n} exercice${n > 1 ? 's' : ''} · ${ns} série${ns > 1 ? 's' : ''}${!L.d || L.d === today() ? ` · ${mn} min` : ''}</p>
 <label class="mu-f">Nom de la séance <small class="mut">(facultatif)</small><input data-lnm="1" type="text" maxlength="40" value="${esc(SH.nom || '')}" placeholder="Ex. Haut du corps, Jambes, Push…" autocomplete="off" enterkeyhint="done"></label>
 ${prev.length ? `<div class="mu-lnms">${prev.map(x => `<button class="s" data-mu="lnmc" data-v="${esc(x)}">${esc(x)}</button>`).join('')}</div>` : ''}
 <div class="mu-eff"><div class="mu-effh"><span>Effort ressenti <small class="mut">(facultatif)</small></span><b id="mueffl">${SH.eff ? `${SH.eff}/10 · ${EFF[SH.eff]}` : ''}</b></div>
 <div class="mu-effs" role="group" aria-label="Effort ressenti de 1 à 10">${Array.from({ length: 10 }, (_, i) => i + 1).map(v => `<button data-mu="leff" data-v="${v}" class="${SH.eff === v ? 'on' : ''}" aria-pressed="${SH.eff === v}" aria-label="${v} sur 10, ${EFF[v].toLowerCase()}" style="--h:${130 - v * 12}">${v}</button>`).join('')}</div>
 <div class="mu-effe"><span>Très facile</span><span>Au maximum</span></div></div>
 <div class="bar"><button class="p" data-mu="lsave">Enregistrer la séance</button></div>
 <button class="mu-lpast" data-mu="close">Continuer la séance</button>`;
}
/* Proposer les étirements à la fin d'une séance, sauf si la personne a dit « ne plus proposer » */
function etirOffer(exs, nom) { try { if (JSON.parse(localStorage.getItem(`tf_etir.${me()}`) || '{}').off) return; } catch (e) {} setTimeout(() => etir(E => E.after(exs, nom)), 350); }
function libEnd(nom, eff) {
 const L = LIB(); if (!L) return; const D = L.d && L.d <= today() ? L.d : today(), t = hm(), ops = {}, sid = uid(), dur = D === today() ? Math.max(1, Math.round((Date.now() - L.t0) / 60000)) : 0; let rec = '', n = 0;
 const faits = L.ex.filter(x => x.sets.length), duo = x => x.ss && faits.filter(y => y.ss === x.ss).length > 1;
 L.ex.forEach(x => { if (!x.sets.length) return; const dg = Object.fromEntries(x.sets.map((s, j) => [j, s.d]).filter(([, d]) => d?.length)); const rs = x.sets.map(s => s.r), ks = x.sets.map(s => s.kg || 0);
  const bi = x.sets.reduce((b, s, j) => (x.u !== 's' && e1rm(s.kg, s.r) > e1rm(x.sets[b].kg, x.sets[b].r)) || (x.u === 's' && s.r > x.sets[b].r) ? j : b, 0), bs = x.sets[bi];
  if (x.u !== 's' && bs.kg) { const ob = best(x.ex); if (ob && e1rm(bs.kg, bs.r) > ob) rec = `Nouveau record sur ${nm(x.ex)} : max estimé ${kg(e1rm(bs.kg, bs.r))} kg`; }
  ops[`mxml.${me()}.${uid()}`] = { d: D, t, ex: x.ex, kg: bs.kg || 0, reps: bs.r, rs, ks, sets: rs.length, day: 'Séance libre', sid, o: n, ...(Object.keys(dg).length ? { dg } : {}), ...(duo(x) ? { ss: x.ss } : {}), ...(nom ? { nom } : {}), ...(eff ? { eff } : {}), ...(x.pb ? { pb: 1 } : {}), ...(dur ? { dur } : {}), ...(x.u ? { u: x.u } : {}), ...(x.note?.trim() ? { note: x.note.trim().slice(0, 300) } : {}) }; n++; });
 if (!n) return toast('Note au moins une série');
 set(ops); libSave(null); stopRest(); close(); etirOffer(L.ex.filter(x => x.sets.length).map(x => x.ex), nom); window.FB?.go('done'); MV = RTN() || progs().length ? 'seance' : 'libre'; window.scrollTo?.({ top: 0, behavior: 'smooth' }); toast(rec || `${nom ? '« ' + nom + ' » enregistrée' : 'Séance enregistrée'}${D !== today() ? ' au ' + fdc(D) : ''} · ${n} exercice${n > 1 ? 's' : ''}`);
}
/* La note grandit avec le texte (pas de barre de défilement dans une petite case) */
const noteFit = t => { t.style.height = 'auto'; t.style.height = t.scrollHeight + 'px'; };
setInterval(() => { const e = $('#mult'); if (!e) return; const L = LIB(); if (!L) return; const s = Math.floor((Date.now() - L.t0) / 1000); e.textContent = s >= 3600 ? `${Math.floor(s / 3600)} h ${p2(Math.floor(s / 60) % 60)}` : `${Math.floor(s / 60)}:${p2(s % 60)}`; }, 1000);

/* kcal d'une course : environ 1 kcal par kg et par km, un peu plus en allant vite, un peu moins en marchant */
const runKcal = (km, mi) => { if (!km || !mi) return 0; const w = window.MX?.poids?.() || 70, al = mi / km; return Math.round(w * km * (al < 5 ? 1.1 : al < 7 ? 1.0 : 0.9)); };
/* ---------- Ta semaine : les séances des 7 prochains jours, à déplacer d'un jour à l'autre ---------- */
const SEMDEF = { 2: [0, 3], 3: [0, 2, 4], 4: [0, 1, 3, 4], 5: [0, 1, 2, 3, 4], 6: [0, 1, 2, 3, 4, 5] };
let SEMOUVERT = false, SEMSEL = null;
const semProf = () => S().mxp?.[me()]?.sport || {};
const semDans = n => { const d = new Date(); d.setDate(d.getDate() + n); return d; };
function semaine(r) {
 const sp = semProf(), jours = sp.jours?.length ? sp.jours : SEMDEF[Math.min(6, Math.max(2, r.days.length))] || SEMDEF[3];
 const debut = sp.debut > today() ? sp.debut : '', fait = !!logs().find(e => e.d === today() && !e.imp);
 let p = 0;
 const L = Array.from({ length: 7 }, (_, n) => { const d = semDans(n), iso = ymd(d), wd = (d.getDay() + 6) % 7;
  const libre = !(debut && iso < debut) && !(n === 0 && fait), s = libre && jours.includes(wd);
  return { d, iso, wd, n, libre, fait: n === 0 && fait, di: s ? (r.i + p++) % r.days.length : null }; });
 return { jours, debut, L };
}
function vSemaine(r) {
 if (!r?.days?.length) return '';
 const { debut, L } = semaine(r), court = d => d.toLocaleDateString('fr-FR', { weekday: 'short' }).replace('.', '');
 const departs = [0, 1, ((8 - new Date().getDay()) % 7) || 7].filter((n, i, a) => a.indexOf(n) === i);
 return `<details class="card sem"${SEMOUVERT ? ' open' : ''}><summary><span class="grow"><b>Ta semaine</b><small>${debut ? `Début ${esc(fdl(debut))}` : 'Touche pour voir et déplacer'}</small></span><span class="sem-pts" aria-hidden="true">${L.map(x => `<i class="${x.di != null ? 'on' : ''}">${court(x.d)[0].toUpperCase()}</i>`).join('')}</span></summary>
  <p class="mut sem-aide">Touche une séance puis un autre jour, ou fais-la glisser.</p>
  <ol>${L.map(x => `<li data-wd="${x.wd}" class="${x.libre ? '' : 'non'}"><span class="sem-j">${court(x.d)}<b>${x.d.getDate()}</b></span>${x.di != null
   ? `<button class="sem-bloc${SEMSEL === x.wd ? ' sel' : ''}" data-sem="bloc" data-wd="${x.wd}" aria-pressed="${SEMSEL === x.wd}"><b>${esc(plain(r.days[x.di].n))}</b><small>${r.days[x.di].ex.length} exercices</small></button>`
   : `<button class="sem-vide" data-sem="vide" data-wd="${x.wd}"${x.libre ? '' : ' disabled'}>${x.fait ? 'Séance faite' : x.libre ? (SEMSEL != null ? 'Mettre ici' : 'Repos') : 'Pas encore commencé'}</button>`}</li>`).join('')}</ol>
  <p class="mu-lab">Commencer le</p><div class="mu-dur">${departs.map(n => { const v = ymd(semDans(n)), on = (debut || today()) === v; return `<button data-sem="debut" data-v="${v}" class="${on ? 'on' : ''}" aria-pressed="${on}">${n === 0 ? 'Aujourd’hui' : n === 1 ? 'Demain' : 'Lundi'}</button>`; }).join('')}</div></details>`;
}
/* Déplace la séance du jour « de » vers le jour « vers » : chaque bloc garde son nom (les séances du programme sont réordonnées) */
function semDeplacer(de, vers) {
 const r = RTN(); if (!r || de === vers) return;
 const { jours, L } = semaine(r), a = L.find(x => x.wd === de), b = L.find(x => x.wd === vers);
 if (a?.di == null || !b?.libre) return;
 const avant = L.filter(x => x.di != null), ordre = new Map(avant.map(x => [x.wd, x.di]));
 let nj = jours;
 if (b.di != null) { ordre.set(de, b.di); ordre.set(vers, a.di); }
 else { nj = [...jours.filter(w => w !== de), vers].sort(); ordre.delete(de); ordre.set(vers, a.di); }
 const suite = L.filter(x => ordre.has(x.wd)).map(x => ordre.get(x.wd)), N = r.days.length, days = r.days.slice();
 if (suite.length <= N) suite.forEach((di, p) => { days[(r.i + p) % N] = r.days[di]; });
 else if (b.di != null) { days[a.di] = r.days[b.di]; days[b.di] = r.days[a.di]; }
 Object.keys(RD).forEach(k => delete RD[k]);
 set({ [`mxp.${me()}.sport.jours`]: nj, [`mxr.${me()}`]: { ...r, days, back: null, undo: null } });
}
let SEMG = null;
document.addEventListener('pointerdown', e => { const b = e.target.closest?.('.sem-bloc'); if (b) SEMG = { b, wd: +b.dataset.wd, x: e.clientX, y: e.clientY, on: false }; });
document.addEventListener('pointermove', e => { if (!SEMG) return; const dy = e.clientY - SEMG.y;
 if (!SEMG.on && Math.hypot(e.clientX - SEMG.x, dy) < 8) return;
 SEMG.on = true; SEMG.b.classList.add('glisse'); SEMG.b.style.transform = `translate(${e.clientX - SEMG.x}px,${dy}px)`; });
const semFin = e => { const g = SEMG; SEMG = null; if (!g?.on) return;
 g.b.style.pointerEvents = 'none'; const li = document.elementFromPoint(e.clientX, e.clientY)?.closest?.('.sem li');
 g.b.style.cssText = ''; g.b.classList.remove('glisse'); g.b.dataset.glisse = '1'; setTimeout(() => delete g.b.dataset.glisse, 50);
 if (li && e.type === 'pointerup') { SEMSEL = null; semDeplacer(g.wd, +li.dataset.wd); MM()?.rerender?.(); } };
document.addEventListener('pointerup', semFin); document.addEventListener('pointercancel', semFin);
document.addEventListener('toggle', e => { if (e.target.matches?.('.sem')) SEMOUVERT = e.target.open; }, true);
document.addEventListener('click', e => {
 const b = e.target.closest?.('[data-sem]'); if (!b || b.dataset.glisse) return;
 const k = b.dataset.sem, wd = +b.dataset.wd;
 if (k === 'debut') set({ [`mxp.${me()}.sport.debut`]: b.dataset.v });
 else if (SEMSEL == null) { if (k === 'bloc') SEMSEL = wd; else return; }
 else { const de = SEMSEL; SEMSEL = null; semDeplacer(de, wd); }
 MM()?.rerender?.();
});

function view() {
 if (!me() || !window.MX?.ready?.()) return window.MX ? MX.view('jour') : '';
 const ps = progs(), L = logs();
 const r = RTN();
 const rd = restDef(), fab = `<button id="mufab" class="big" data-mu="rest" data-s="${rd}" aria-label="Lancer le chrono de repos, ${Math.floor(rd / 60)} min ${p2(rd % 60)}">${ico(I.clock, 20)} Chrono de repos <span>${Math.floor(rd / 60)}:${p2(rd % 60)}</span></button>`;
 const co = window.CO?.carte?.() || '', has = !!(r || ps.length || co), tab = MV || (LIB() ? 'libre' : 'seance');
 const TL = { libre: 'Mon carnet', progs: 'Programmes', suivi: 'Mes progrès', cycles: 'Cycles de force' }, g = tab === 'cycles' ? 'progs' : 'seance';
 const bar = tab === 'progs' && (PK.sid || PK.tpl || PK.more) ? '' : TL[tab] ? `<div class="mu-back"><button data-mu="mv" data-v="${g}">${ico('<path d="m15 6-6 6 6 6"/>', 18)} ${g === 'progs' ? 'Programmes' : 'Muscu'}</button><b>${TL[tab]}</b></div>` : '';
 /* Quatre tuiles pour aller à l'essentiel ; le reste, plus rare, est rangé dans « Plus » */
 const tl = (at, ic, l) => `<button class="tf-pt" ${at}>${ico(ic, 26)}<b>${l}</b></button>`;
 const pages = `<div class="tf-ptiles mu-tiles">${tl('data-mu="mv" data-v="libre"', '<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/>', 'Mon carnet')}${tl('data-mu="mv" data-v="suivi"', '<path d="M4 19h16M7 15l4-5 3 3 5-7"/>', 'Mes progrès')}${tl('data-mu="mv" data-v="progs"', '<rect x="4" y="5" width="16" height="15" rx="4"/><path d="M8 3v4M16 3v4M4 10h16"/>', 'Programmes')}${tl('data-mu="mmopen"', '<path d="M4 10v4M7 8v8M17 8v8M20 10v4M7 12h10"/>', 'Par muscle')}</div>
 <div class="mu-pages"><button data-mu="nael"><span class="grow"><b>Nael DC Force +</b><small>Force au développé couché</small></span>${ico('<path d="m9 6 6 6-6 6"/>', 16)}</button></div>
 <details class="mu-more mu-plus"><summary><span class="grow">Plus</span><small>Activité, étirements, coach</small></summary><button data-mu="vid">Noter un cours ou une autre activité</button><button data-mu="log">Noter une perf de muscu</button><button data-mu="etir">Étirements</button><button data-co="joinopen">J’ai un code coach</button>${window.AN?.dispo() ? '<button data-an="open">Trouver un coach près de chez moi</button>' : ''}${window.AB && !AB.coach ? '' : '<button data-co="open">Mode coach (je suis coach)</button>'}</details>`;
 const logs2 = `<div class="row mu-qa"><button class="big" data-mu="log">${ico(I.plus)} Noter une perf</button></div><button class="big mu-vid" data-mu="vid">${ico(I.plus)} Noter un cours ou une autre activité (Pilates, yoga, zumba…)</button>`;
 let h;
 if (tab === 'seance') h = co + vImport() + (r ? vSemaine(r) + vRoutine(r) + (window.TQ?.carte() || '') : window.TQ?.carte() || '') + (r?.sid === 'hyrox' || window.HY?.actif() ? window.HY.card() : '') + (ps.length ? ps.map(vSession).join('') : '') + (!has ? `<div class="tf-focus"><small>Ta prochaine étape</small><h3>Choisir ton programme</h3><p>On te guide exercice par exercice.</p><button class="big" data-mu="mv" data-v="progs">Choisir</button></div><button class="mu-sais" data-mu="mv" data-v="libre">Je préfère une séance libre</button>` : '') + carteCours() + pages;
 else if (tab === 'libre') h = vLibre();
 else if (tab === 'progs') h = vSimple(has);
 else if (tab === 'cycles') { CYO = true; h = vStart(); }
 else h = logs2 + vMuscles(L) + vRecords(L) + vChart(L) + vHist(L);
 return bar + h;
}
/* Exercices complémentaires proposés selon le mouvement du cycle */
const ACCS = {
 'Squat': [['Presse à cuisses', '3×10'], ['Fentes bulgares', '3×8'], ['Leg extension', '3×12'], ['Leg curl', '3×12'], ['Soulevé de terre roumain', '3×8'], ['Mollets debout', '3×15'], ['Gainage', '3×45 s']],
 'Développé couché': [['Développé incliné haltères', '3×10'], ['Écarté poulie', '3×12'], ['Dips sur chaise', '3×10'], ['Pompes', '3×max'], ['Extension triceps corde', '3×12'], ['Rowing haltère', '3×10'], ['Face pull', '3×15']],
 'Soulevé de terre': [['Soulevé de terre roumain', '3×8'], ['Rowing barre', '3×8'], ['Tirage vertical', '3×10'], ['Hip thrust', '3×10'], ['Leg curl', '3×12'], ['Kettlebell swing', '3×15'], ['Gainage', '3×45 s']],
 'Développé militaire barre': [['Développé militaire haltères', '3×10'], ['Élévations latérales', '3×15'], ['Face pull', '3×15'], ['Oiseau haltères', '3×15'], ['Extension triceps corde', '3×12'], ['Pompes piquées (pike)', '3×8']],
 _: [['Tirage vertical', '3×10'], ['Rowing haltère', '3×10'], ['Fentes haltères', '3×10'], ['Gainage', '3×45 s'], ['Curl biceps haltères', '3×12'], ['Extension triceps corde', '3×12']]
};
ACCS['Développé militaire'] = ACCS['Développé militaire barre'];
const TPLG = [['v4', 'Vagues de 4 semaines', ['4 semaines', 'Intermédiaire', '1 séance/sem.'], 'Une séance lourde par semaine sur le mouvement choisi : 5 reps, puis 3, puis 1, puis une semaine légère. +5 kg à chaque cycle.'],
 ['b6', 'Blocs vers un record', ['6 semaines', 'Intermédiaire', '1 séance/sem.'], 'Volume, puis force, puis pic : tu finis par une tentative de record. Réussi, ton max monte.'],
 ['na', 'Nael DC Force +', ['3 séances', 'Intermédiaire', '2 séances/sem.'], 'Développé couché : 5+, 3+ puis 1+ lourds, sans semaine légère. +2,5 kg à chaque cycle, tout seul.'],
 ['sp', 'Spécialisation', ['3 semaines', 'Avancé', '4 séances/sem.'], 'Un seul mouvement travaillé 4 fois par semaine. Très dur : seulement avec au moins 1 an de pratique régulière.']];
let CY = { g: 'v4', ex: '' }, CYO = false, MV = '';
document.addEventListener('toggle', e => { if (e.target?.classList?.contains('mu-cyc')) CYO = e.target.open; }, true);
const ck = '<em class="mu-ck" aria-hidden="true"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></em>';
const vStart = () => {
 const L = Object.entries(TPL).filter(([k]) => k.startsWith(CY.g)), cur = L.find(([, t]) => t.ex === CY.ex) || L[0], [key, t] = cur;
 return `<details class="card tf-det mu-cyc" ${CYO ? 'open' : ''}><summary><h3>Cycles de force</h3><span class="mut" style="font-size:var(--t-s)">progresser sur un mouvement</span></summary>
 <p class="mut" style="margin:8px 0 0">Tu entres ton max une fois, l’appli calcule chaque séance (charge, reps, disques).</p>
 <p class="mu-lab">1. Choisis le type de cycle</p>
 <div class="mu-tpl">${TPLG.map(([g, n, tags, txt]) => `<button data-mu="cyg" data-v="${g}" class="${CY.g === g ? 'on' : ''}" aria-pressed="${CY.g === g}"><b>${n}</b><span class="mu-tags">${tags.map(x => `<i>${x}</i>`).join('')}</span><span>${txt}</span>${ck}</button>`).join('')}</div>
 <p class="mu-lab">2. Choisis le mouvement</p>
 <div class="seg mu-eq mu-cyx">${L.map(([k, x]) => `<button data-mu="cyex" data-v="${esc(x.ex)}" class="${k === key ? 'on' : ''}" aria-pressed="${k === key}">${esc(nm(x.ex))}</button>`).join('')}</div>
 <div class="mu-cysum"><b>${esc(t.name)}</b><span>${esc(t.info)}</span></div>
 ${(() => { const g = TPLG.find(x => x[0] === CY.g); return g ? fiche(g[2][1], CY.g === 'na' ? '≈ 60 min' : '≈ 45 min', 'Barre, salle', g[2][2].replace('séances/sem.', 'séances').replace('séance/sem.', 'séance')) : ''; })()}
 <button class="p big" data-mu="new" data-t="${key}">Commencer ce cycle</button></details>`;
};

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
 <button class="s mu-fit" data-mu="fitcyc" data-id="${p.id}" ${num(d.kg) && Math.abs(num(d.kg) - load) >= 0.01 ? '' : 'hidden'}>Recalculer tout le cycle à partir de ${kg(num(d.kg))} kg</button>
 <button class="p big" data-mu="done" data-id="${p.id}">Valider la séance</button>
 <p class="mut mu-next">Ensuite : ${esc(p.steps[nx].l)} · ${p.steps[nx].reps} × ${kg(nx === 0 && p.i === p.steps.length - 1 ? loadOf({ ...p, ref: p.up === 'cycle' || res.concat(true).every(Boolean) ? nextRef(p) : p.ref }, 0) : loadOf(p, nx))} kg${nx === 0 ? (p.up === 'cycle' ? ' (nouveau cycle)' : ' (nouveau cycle si tout est réussi)') : ''}</p>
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
  return `<div class="mu-rr"><div class="grow"><b>${esc(nm(x))}</b><small>Plus lourd : ${h.reps} × ${kg(h.kg)} kg · meilleure série : ${b.reps} × ${kg(b.kg)} kg</small>${pg && pg.max && est > pg.max ? `<button class="s" data-mu="newmax" data-id="${pg.id}" data-v="${est}" style="margin-top:6px">Passer mon max à ${kg(est)} kg</button>` : ''}</div><span><b>${kg(est)}</b><small>max estimé</small></span></div>`; }).join('')}</div>
 <p class="mut" style="font-size:var(--t-s);margin:8px 0 0">Max estimé avec la formule d’Epley (charge × (1 + reps/30)).</p></div>`;
}
function vChart(L) {
 const ex = exList(L).filter(x => new Set(L.filter(e => norm(e.ex) === norm(x) && e.kg > 0).map(e => e.d)).size >= 2); if (!ex.length) return '';
 if (!ex.some(x => norm(x) === norm(chartEx))) chartEx = ex[0];
 const by = {}; L.filter(e => norm(e.ex) === norm(chartEx) && e.kg > 0).forEach(e => { by[e.d] = Math.max(by[e.d] || 0, e1rm(e.kg, e.reps)); });
 const pts = (p => window.AB ? AB.histo(p) : p)(Object.entries(by).sort(([a], [b]) => a.localeCompare(b))).slice(-30), W = 320, H = 130, pad = 14;
 const vs = pts.map(x => x[1]), lo = Math.min(...vs), hi = Math.max(...vs), sp = hi - lo || 1;
 const xy = pts.map(([, v], k) => [pad + (pts.length > 1 ? k * (W - 2 * pad) / (pts.length - 1) : (W - 2 * pad) / 2), H - pad - (v - lo) / sp * (H - 2 * pad)]);
 const dd = s => `${s.slice(8)}/${s.slice(5, 7)}`, gain = vs[vs.length - 1] - vs[0];
 return `<div class="card"><div class="mx-mh"><h3>Progression</h3><span>${gain >= 0 ? '+' : ''}${kg(gain)} kg</span></div>
 ${ex.length > 1 ? `<div class="chips">${ex.map(x => `<button data-mu="chart" data-v="${esc(x)}" class="${norm(x) === norm(chartEx) ? 'on' : ''}">${esc(x)}</button>`).join('')}</div>` : `<p class="mut" style="margin:4px 0 0">${esc(chartEx)}</p>`}
 <svg class="mu-ch" viewBox="0 0 ${W} ${H}" role="img" aria-label="Max estimé ${esc(chartEx)}, de ${kg(vs[0])} à ${kg(vs[vs.length - 1])} kg">
  <line x1="${pad}" x2="${W - pad}" y1="${H - pad}" y2="${H - pad}" class="ax"/><polyline points="${xy.map(p => p.join(',')).join(' ')}"/>${xy.map(([x, y], k) => `<circle cx="${x}" cy="${y}" r="${k === xy.length - 1 ? 4.5 : 3}"/>`).join('')}
  <text x="${pad}" y="11">${kg(hi)} kg</text><text x="${pad}" y="${H - 1}" class="d">${dd(pts[0][0])}</text><text x="${W - pad}" y="${H - 1}" class="d" text-anchor="end">${dd(pts[pts.length - 1][0])}</text></svg>
 <p class="mut" style="font-size:var(--t-s);margin:4px 0 0">Max estimé de la meilleure série de chaque jour.</p></div>`;
}
let HOPEN = false;
document.addEventListener('toggle', e => { if (e.target?.classList?.contains('mu-hist')) HOPEN = e.target.open; }, true);
function vHist(L) {
 if (!L.length) return '';
 const days = {}; L.slice(0, 40).forEach(e => (days[e.d] = days[e.d] || []).push(e));
 const fd = s => new Date(s + 'T12:00').toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
 const nd = Object.keys(days).length;
 return `<details class="card tf-det mu-hist" ${HOPEN ? 'open' : ''}><summary><h3>Historique</h3><span class="mut" style="margin-left:auto;margin-right:8px;font-size:var(--t-s)">${nd} jour${nd > 1 ? 's' : ''} · dernier ${esc(new Date(Object.keys(days)[0] + 'T12:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }))}</span></summary><div class="mu-hsc">${Object.entries(days).map(([d, es]) => `<div class="mu-hd">${esc(fd(d))}</div>${es.map(e => `<div class="mu-h"><div class="grow"><b>${esc(nm(e.ex))}</b><small>${e.kind === 'v' ? `${Math.round(e.dur / 60)} min` : e.ks ? setsTxt(e) : e.rs ? `${e.rs.join(', ')} ${e.u === 's' ? 's' : 'reps'}` : `${e.sets > 1 ? e.sets + ' × ' : ''}${e.reps} reps`}${e.kg && !e.ks ? ' à ' + kg(e.kg) + ' kg' : ''}${e.day ? ` · ${esc(e.day.split(' · ')[0])}` : ''}${e.l ? ` · ${esc(e.l)} (objectif ${e.tgt})` : ''}</small>${e.note ? `<small class="mu-hn">${esc(e.note)}</small>` : ''}</div>${e.l ? `<span class="mu-ok ${e.ok ? '' : 'ko'}">${e.ok ? 'Réussi' : 'Raté'}</span>` : ''}<button class="s mu-del" data-mu="del" data-id="${e.id}" aria-label="Supprimer">${ico(I.x, 14)}</button></div>`).join('')}`).join('')}</div></details>`;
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
  if (p.up === 'cycle' || res.every(Boolean)) { ref = nextRef(p); fails = 0; msg = `Cycle terminé ! Nouvelle référence : ${kg(ref)} kg`; }
  else { fails++; msg = 'Cycle incomplet : on le refait avec la même charge'; }
  res = [];
 }
 if (e1rm(K, R) > oldBest && oldBest) msg += ' · nouveau record';
 ops[`mxm.${me()}.${id}`] = { ...p, i, cyc, ref, res, fails, undo: { ...before, ids, d: D } };
 set(ops); delete DR[id]; window.FB?.go(cyc > (p.cyc || 1) ? 'done' : 'set'); toast(msg); startRest(restDef(), true);
}
function undo(id) {
 const p = prog(id); if (!p?.undo) return; const u = p.undo, ops = {};
 (u.ids || []).forEach(e => { ops[`mxml.${me()}.${e}`] = undefined; });
 const { undo: _, ...rest } = p; ops[`mxm.${me()}.${id}`] = { ...rest, i: u.i, cyc: u.cyc, ref: u.ref, res: u.res, fails: u.fails };
 set(ops); delete DR[id]; toast('Validation annulée');
}

/* ---------- Minuteur de repos (hors de l'écran pour survivre aux rafraîchissements) ---------- */
let RT = null;
// Durée de repos choisie par l'utilisateur (gardée sur cet appareil)
const REST_OPTS = [30, 60, 90, 120, 150, 180, 300];
const restDef = () => { const v = +localStorage.getItem('mxrest'); return v >= 10 && v <= 1800 ? v : 180; };
const restSave = s => { try { localStorage.setItem('mxrest', String(s)); } catch (e) {} };
const restLab = s => s < 60 ? `${s} s` : s % 60 ? `${Math.floor(s / 60)} min ${s % 60}` : `${s / 60} min`;
function startRest(s, soft, lab) {
 if (soft && RT) return; clearInterval(RT?.iv); const end = Date.now() + s * 1000;
 let el = $('#murest'); if (!el) { document.body.insertAdjacentHTML('beforeend', '<div id="murest" role="timer" aria-live="off"></div>'); el = $('#murest'); }
 el.classList.toggle('full', !!GD && !soft);
 if (GD && !soft) { const d = DAY(RTN()), x = d.ex[GD.k];
  el.innerHTML = `<span></span><p>Ensuite<b>${esc(nm(x.ex))}</b><small>${d.circuit ? `Tour ${GD.j + 1} sur 3` : `Série ${GD.j + 1} sur ${x.s}`} · ${x.d || `${x.lo}-${x.hi}${x.u === 's' ? ' s' : ' reps'}`}</small></p>${fig(x.ex, 150, true) ? `<div class="mug-fig">${fig(x.ex, 150, true, 1)}</div>` : ''}<div><button data-mu="rest20" aria-label="Ajouter 20 secondes">+20 s</button><button class="p" data-mu="reststop">Sauter le repos</button></div>`;
 } else el.innerHTML = '<span></span><button data-mu="restm30" aria-label="Enlever 30 secondes">−30 s</button><button data-mu="rest30" aria-label="Ajouter 30 secondes">+30 s</button><button data-mu="reststop">Arrêter</button>';
 el.insertAdjacentHTML('beforeend', '<i class="tf-rq" aria-hidden="true"></i>');
 RT = { end, s, lab: lab || 'Repos', iv: setInterval(tick, 500) }; tick(); window.MV?.repos?.(el, s, end); window.NATIVE?.restAt(end, `${lab || 'Repos'} terminé : à toi !`);
}
function tick() {
 if (!RT) return; const left = Math.max(0, Math.round((RT.end - Date.now()) / 1000)), el = $('#murest'); if (!el) return;
 el.querySelector('span').textContent = `${RT.lab} ${Math.floor(left / 60)}:${p2(left % 60)}`;
 reposToqui(el, left); el.classList.toggle('mv-3', left <= 3);
 if (!left) { stopRest(); window.FB ? FB.go('rest') : navigator.vibrate?.([200, 100, 200]); toast('Repos terminé : à toi !'); }
}
/* Toqui pendant le repos : il reprend son souffle, puis t'encourage sur les 3 dernières secondes */
function reposToqui(el, left) {
 const q = el.querySelector('.tf-rq'), m = left <= 3 ? 'fin' : 'souffle'; if (!q || q.dataset.m === m) return;
 q.dataset.m = m; const s = window.MASC?.vif(m === 'fin' ? 'muscu' : 'salut', 120, m === 'fin' ? 'motive' : 'fier') || '';
 q.innerHTML = s ? s + `<b>${m === 'fin' ? 'Allez, à toi !' : 'Souffle un peu…'}</b>` : '';
}
function stopRest() { if (RT && RT.end > Date.now() + 1000) window.NATIVE?.restCancel(); clearInterval(RT?.iv); RT = null; $('#murest')?.remove(); }

/* ---------- Feuille : cycle ou perf libre ---------- */
document.body.insertAdjacentHTML('beforeend', '<div id="mum" role="dialog" aria-modal="true"><div class="sheet" id="mus"></div></div>');
let SH = null;
const open = s => { SH = s; draw(); $('#mum').classList.add('on'); document.body.style.overflow = 'hidden'; };
const close = () => { SH = null; $('#mum').classList.remove('on'); document.body.style.overflow = ''; };
const dl = `<datalist id="muex">${EXS.map(x => `<option value="${esc(x)}">`).join('')}</datalist>`;
function draw() {
 const el = $('#mus'); if (!SH) return;
 if (SH.mode === 'how') {
  const x = SH.x, h = HOW[x.ex], al = SH.lib ? [] : altsOf(x.ex);
  el.innerHTML = `<div class="mx-mh"><h3>${esc(nm(x.ex))}</h3><button class="s" data-mu="close">Fermer</button></div>
  ${fig(x.ex, 150, true) ? `<div class="mu-figbig">${fig(x.ex, 150, true)}</div>` : ''}
  ${h ? `<ol class="mu-how"><li><b>Position</b>${esc(h[0])}</li><li><b>Mouvement</b>${esc(h[1])}</li><li><b>À éviter</b>${esc(h[2])}</li></ol>` : ''}
  ${/^(tapis|marche|course|velo|elliptique|escalier|rameur|gainage|chaise contre)/.test(norm(x.ex)) || SECX.test(x.ex) ? '' : `<p class="mut" style="font-size:var(--t-s)">Descends en 2 secondes, remonte en 1. Respire : souffle pendant l’effort.</p>`}
  ${al.length ? `<h4 class="mu-h4" style="margin-top:14px">Pas le matériel ? Remplacer par</h4><div class="mu-alt">${al.map(([n, inc], k) => `<button data-mu="swap" data-v="${k}">${esc(nm(n))}<small>${inc ? 'avec charge' : 'poids du corps / élastique'}</small></button>`).join('')}</div><p class="mut" style="font-size:var(--t-xs);margin-top:6px">Le remplacement est gardé pour les prochaines séances.</p>` : ''}`;
  return;
 }
 if (SH.mode === 'prog') return pgDraw();
 if (SH.mode === 'quiz') return qzDraw();
 if (SH.mode === 'ssp') return ssDraw();
 if (SH.mode === 'lpick') return libPickDraw();
 if (SH.mode === 'lcreate') return libNewDraw();
 if (SH.mode === 'lname') return libNameDraw();
 if (SH.mode === 'mmus') return mDraw();
 if (SH.mode === 'lsess') return libSessDraw();
 if (SH.mode === 'lexh') return libExDraw();
 if (SH.mode === 'run') {
  const e = SH.e, km = num(e.km), mi = num(e.min), al = km && mi ? mi / km : 0, kc = runKcal(km, mi);
  el.innerHTML = `<div class="mx-mh"><h3>Noter une course</h3><button class="s" data-mu="close">Fermer</button></div>
  <label class="mu-f">Distance (km)<input inputmode="decimal" data-rf="km" value="${esc(e.km)}" placeholder="5" autocomplete="off"></label>
  <label class="mu-f">Temps (minutes)<input inputmode="numeric" data-rf="min" value="${esc(e.min)}" placeholder="30" autocomplete="off"></label>
  <div class="card mu-runr"><small class="mut">Allure</small><b id="murun-a">${al ? `${Math.floor(al)}:${p2(Math.round((al % 1) * 60) % 60)} /km` : '-'}</b><small class="mut">Calories brûlées${e.w ? ` (poids ${kg(e.w)} kg)` : ''}</small><b id="murun-k">${kc ? kc + ' kcal' : '-'}</b></div>
  <p class="mut" style="font-size:var(--t-s)">Estimation. Compte comme jour de sport pour tes objectifs du jour.${e.w ? '' : ' Ajoute ton poids dans Progrès pour un calcul plus juste (70 kg utilisés).'}</p>
  <button class="p big" data-mu="saverun">Enregistrer</button>`;
  return;
 }
 if (SH.mode === 'vid') {
  const e = SH.e;
  el.innerHTML = `<div class="mx-mh"><h3>Séance vidéo ou cours</h3><button class="s" data-mu="close">Fermer</button></div>
  <label class="mu-f">Nom<input data-vf="ex" value="${esc(e.ex)}" placeholder="Fitaya fessiers, Pilates, Zumba…" autocomplete="off"></label>
  <label class="mu-f">Durée (min)<input inputmode="numeric" data-vf="min" value="${esc(e.min)}" placeholder="30"></label>
  <p class="mut" style="font-size:var(--t-s)">Elle compte comme jour de sport pour tes objectifs du jour.</p>
  <button class="p big" data-mu="savevid">Enregistrer</button>`;
  return;
 }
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
 <p class="mut" style="font-size:var(--t-s);margin:2px 0 12px">La référence sert à calculer chaque séance. Tu ne connais pas ton max ? Note une perf (ex. 6 × 100 kg) : l’appli l’estime.</p>
 <h4 class="mu-h4">Séances du cycle</h4>
 <p class="mut" style="font-size:var(--t-s);margin:0 0 6px">Dans l’ordre où tu les fais. Change une charge : toutes les autres suivent. La croix retire une séance (la séance légère par exemple).</p><div class="mu-st mu-sth"><span>Nom</span><span>% réf.</span><span>Reps</span><span>Charge</span><span></span></div>
 ${p.steps.map((s, k) => `<div class="mu-st"><input data-sk="${k}" data-sf2="l" value="${esc(s.l)}" aria-label="Nom de la séance ${k + 1}"><input inputmode="decimal" data-sk="${k}" data-sf2="pct" value="${esc(s.pct)}" aria-label="Pourcentage de la référence"><input inputmode="numeric" data-sk="${k}" data-sf2="reps" value="${esc(s.reps)}" aria-label="Reps visées"><input inputmode="decimal" data-skg="${k}" value="${p.ref && s.pct ? kg(loadOf(p, k)) : ''}" placeholder="kg" aria-label="Charge en kilos de ${esc(s.l)}"><button class="s" data-mu="delstep" data-k="${k}" aria-label="Retirer ${esc(s.l)}" ${p.steps.length < 2 ? 'disabled' : ''}>${ico(I.x, 14)}</button></div>`).join('')}
 <button class="s" data-mu="addstep">${ico(I.plus, 14)} Ajouter une séance</button>
 <p class="mut mu-nxc" style="font-size:var(--t-s);margin:10px 0 0">${nxcTxt(p)}</p>
 <div class="mu-3" style="margin-top:14px"><label class="mu-f">+ kg par cycle<input inputmode="decimal" data-pf="inc" value="${esc(kg(p.inc))}"></label><label class="mu-f">Arrondi (kg)<input inputmode="decimal" data-pf="rnd" value="${esc(kg(p.rnd))}"></label><label class="mu-f">Séances / sem.<input inputmode="numeric" data-pf="perWeek" value="${esc(p.perWeek)}"></label></div>
 <label class="mu-f">Monter la charge<select data-pf="up"><option value="ok" ${p.up !== 'cycle' ? 'selected' : ''}>Seulement si toutes les séances sont réussies</option><option value="cycle" ${p.up === 'cycle' ? 'selected' : ''}>À chaque cycle terminé</option></select></label>
 <h4 class="mu-h4">Exercices complémentaires</h4>
${(() => { const have = new Set((p.acc || []).map(a => a.ex)), L = (ACCS[p.ex] || ACCS._).filter(([e]) => !have.has(e)); return L.length ? `<p class="mut" style="font-size:var(--t-s);margin:0 0 6px">Suggestions pour ${esc(nm(p.ex || 'ce cycle'))} : touche pour ajouter.</p><div class="chips mu-accs" style="flex-wrap:wrap;margin-bottom:10px">${L.map(([e, t]) => `<button class="s" data-mu="addsug" data-e="${esc(e)}" data-t="${esc(t)}">${ico(I.plus, 13)} ${esc(nm(e))} <small>${esc(t)}</small></button>`).join('')}</div>` : ''; })()}
 ${(p.acc || []).map((a, k) => `<div class="mu-st mu-st2"><input list="muex" data-ak="${k}" data-af="ex" value="${esc(a.ex)}" placeholder="Dips"><input data-ak="${k}" data-af="tgt" value="${esc(a.tgt)}" placeholder="3×10"><button class="s" data-mu="delacc" data-k="${k}" aria-label="Retirer">${ico(I.x, 14)}</button></div>`).join('') || ''}
 <button class="s" data-mu="addacc">${ico(I.plus, 14)} Ajouter un autre exercice</button>
 ${SH.isNew ? '' : `<label class="mu-f" style="margin-top:14px">Prochaine séance<select data-pf="i">${p.steps.map((s, k) => `<option value="${k}" ${k === p.i ? 'selected' : ''}>${esc(s.l)} · ${s.pct} % × ${s.reps}</option>`).join('')}</select></label>`}
 <button class="p big" data-mu="saveprog" style="margin-top:16px">${SH.isNew ? 'Créer le cycle' : 'Enregistrer'}</button>
 ${SH.isNew ? '' : '<button class="big" data-mu="copyprog" style="margin-top:8px">Faire une copie de ce cycle</button><button class="big mu-rm" data-mu="rmprog">Supprimer ce cycle</button>'}`;
}
/* Aperçu du cycle suivant : pas besoin d'ajouter les semaines à la main, l'appli recommence le cycle avec les charges montées */
const nxcTxt = p => p.ref && p.steps.length ? `Cycle suivant, tout seul (inutile d’ajouter les semaines) : ${p.steps.map((s, k) => kg(loadOf({ ...p, ref: nextRef(p) }, k))).join(' · ')} kg${p.up === 'cycle' ? '' : ', si tout est réussi'}.` : '';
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
 p.steps = p.steps.filter(s => s.pct > 0 && s.reps > 0).map((s, k) => ({ l: s.l || 'Sem. ' + (k + 1), pct: s.pct, reps: Math.round(s.reps) }));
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
  case 'nael': CY = { g: 'na', ex: '' }; CYO = true; MV = 'cycles'; PK.sid = null; PK.more = false; rr(); scrollTo(0, 0); break;
  case 'cyg': CY = { g: b.dataset.v, ex: CY.ex }; rr(); break;
  case 'cyex': CY.ex = b.dataset.v; rr(); break;
  case 'new': { if (window.AB && !AB.gate('prog')) break; const t = TPL[b.dataset.t]; open({ isNew: true, p: { up: t.up || 'ok', id: uid(), created: new Date().toISOString(), name: t.name, ex: t.ex, max: 0, pct: t.pct, ref: 0, steps: t.steps.map(s => ({ ...s })), inc: t.inc, rnd: t.rnd, perWeek: t.perWeek, acc: [], i: 0, cyc: 1, res: [], fails: 0 } }); break; }
  case 'edit': { const p = prog(id); if (p) open({ p: structuredClone({ acc: [], ...p }) }); break; }
  case 'close': close(); break;
  case 'addstep': readProg(); SH.p.steps.push({ l: 'Sem. ' + (SH.p.steps.length + 1), pct: 80, reps: 5 }); draw(); break;
  case 'upstep': { readProg(); const k = +b.dataset.k, st = SH.p.steps; [st[k - 1], st[k]] = [st[k], st[k - 1]]; draw(); break; }
  case 'delstep': { readProg(); const P = SH.p, k = +b.dataset.k; if (P.steps.length < 2) break; const was = P.steps[k]; P.steps.splice(k, 1);
   /* Séance déjà faite dans ce cycle : on retire aussi son résultat pour garder la suite alignée */
   if (!SH.isNew && k < (P.i || 0)) { P.i--; (P.res || []).splice(k, 1); } if ((P.i || 0) >= P.steps.length) P.i = 0;
   draw(); toast(`${was.l || 'Séance'} retirée du cycle`); break; }
  case 'fitcyc': { const p = prog(id), d = p && draftOf(p), K = num(d?.kg), pc = p?.steps[p.i]?.pct; if (!K || !pc) break;
   const ref = Math.round(K * 10000 / pc) / 100, was = p.ref; set({ [`mxm.${me()}.${p.id}`]: { ...p, ref } }); delete DR[p.id]; rr();
   MM()?.toast?.(`Tout le cycle part de ${kg(K)} kg`, { label: 'Annuler', fn: () => { const q = prog(p.id); if (q) { set({ [`mxm.${me()}.${p.id}`]: { ...q, ref: was } }); delete DR[p.id]; rr(); } } }); break; }
  case 'addsug': readProg(); SH.p.acc.push({ ex: b.dataset.e, tgt: b.dataset.t }); draw(); break;
  case 'addacc': readProg(); SH.p.acc.push({ ex: '', tgt: '3×10' }); draw(); $('#mus').querySelector(`[data-ak="${SH.p.acc.length - 1}"]`)?.focus(); break;
  case 'delacc': readProg(); SH.p.acc.splice(+b.dataset.k, 1); draw(); break;
  case 'saveprog': MV = 'seance'; saveProg(); break;
  case 'copyprog': { readProg(); const c = structuredClone(SH.p); open({ isNew: true, p: { ...c, id: uid(), created: new Date().toISOString(), name: `${c.name} (copie)`, i: 0, cyc: 1, res: [], fails: 0, undo: null } }); setTimeout(() => { const n = $('#mus [data-pf=name]'); n?.focus(); n?.select(); }, 60); break; }
  case 'rmprog': if (confirm('Supprimer ce cycle ? Tes perfs restent dans l’historique.')) { set({ [`mxm.${me()}.${SH.p.id}`]: undefined }); close(); toast('Cycle supprimé'); } break;
  case 'log': open({ mode: 'log', e: { ex: lastOf('')?.ex || '', sets: 1, reps: '', kg: '' } }); break;
  case 'ppback': open(SH.pp); break;
  case 'pgnew': pgOpen(); break;
  case 'pgedit': pgOpen(b.dataset.v); break;
  case 'pgcur': { const r = RTN(); if (!r) break; if (window.AB && !r.perso && !r.deb && !(SIMPLE[r.sid] && !SIMPLE[r.sid].plus) && !AB.gate('prog')) break; pgOpen('cur'); break; }
  case 'pgday': SH.k = +b.dataset.k; draw(); break;
  case 'pgaddday': if (SH.p.days.length >= 7) { toast('7 séances au maximum'); break; } SH.p.days.push(newDay(SH.p.days.length)); SH.k = SH.p.days.length - 1; pgSave(); draw(); break;
  case 'pgrmday': if (SH.p.days[SH.k].ex.length && !confirm('Retirer cette séance du programme ?')) break; SH.p.days.splice(SH.k, 1); SH.k = Math.max(0, SH.k - 1); pgSave(); draw(); break;
  case 'pgadd': open({ mode: 'lpick', q: '', pp: SH }); break;
  case 'pgrm': SH.p.days[SH.k].ex.splice(+b.dataset.j, 1); pgSave(); draw(); break;
  case 'pgup': { const L = SH.p.days[SH.k].ex, j = +b.dataset.j; [L[j - 1], L[j]] = [L[j], L[j - 1]]; pgSave(); draw(); break; }
  case 'pgfrom': { const x = allSessions().find(z => z.k === b.dataset.v); if (!x) break; const d = SH.p.days[SH.k]; if (!d.ex.length && x.nom) d.n = x.nom; d.ex.push(...x.es.map(exoDeLog)); pgSave(); draw(); break; }
  case 'pgsave': pgStore(b.dataset.v === 'go'); break;
  case 'pgdel': { if (!confirm('Supprimer ce programme ? Tes perfs restent dans l’historique.')) break; const id = SH.p.id; set({ [`mxpg.${me()}.${id}`]: undefined, ...(RTN()?.id === id ? { [`mxr.${me()}`]: undefined } : {}) }); close(); rr(); toast('Programme supprimé'); break; }
  case 'lkeep': { const x = allSessions().find(z => z.k === SH.k); if (!x) break; const nom = x.nom || (x.day && x.day !== 'Séance libre' ? sessName(x) : ''); open({ mode: 'prog', neuf: 1, k: 0, p: { id: uid(), name: nom, perso: 1, days: [{ n: nom || 'Séance A', ex: x.es.map(exoDeLog) }] } }); pgSave(); break; }
  case 'qzopen': { const pf = S().mxp?.[me()]?.sport || {}; open({ mode: 'quiz', q: 0, a: { niv: pf.niv, n: pf.n ? String(pf.n) : undefined, eq: pf.eq, dur: pf.dur ? String(pf.dur) : undefined } }); break; }
  case 'qzans': SH.a[QZ[SH.q][0]] = b.dataset.v; SH.q++; draw(); $('#mus').scrollTop = 0; break;
  case 'qzback': SH.q--; draw(); break;
  case 'qzgo': case 'qzedit': { const c = qzChoix(SH.a); if (qzPlus(c) && window.AB && !AB.gate('prog')) break; const pr = composed(c), dur = /^\d+$/.test(SH.a.dur) ? +SH.a.dur : 'full';
   if (a === 'qzedit') { open({ mode: 'prog', neuf: 1, k: 0, p: { id: uid(), name: pr.name, perso: 1, eq: pr.eq, days: avecMarche(pr, dur).map(d => ({ ...d, n: plain(d.n) })) } }); pgSave(); break; }
   if (RTN() && !confirm('Remplacer ton programme actuel ? Tes perfs restent dans l’historique.')) break;
   close(); MV = 'seance'; PK.sid = null; PK.more = false; set({ [`mxr.${me()}`]: { ...pr, id: uid(), i: 0, dur, created: new Date().toISOString() } }); rr(); scrollTo(0, 0); toast('Programme prêt : touche « Commencer la séance »'); break; }
  case 'lpick': open({ mode: 'lpick', q: '', pp: SH?.pp, ss: SH?.ss }); setTimeout(() => $('[data-lq]')?.focus(), 60); break;
  case 'lcreate': open({ mode: 'lcreate', pp: SH.pp, ss: SH.ss, e: { n: (SH.q || '').trim(), note: '', vid: '' } }); setTimeout(() => $('[data-ne=n]')?.focus(), 60); break;
  case 'lnew': { const x = creerEx(SH.e); if (!x) { MM()?.toast?.('Donne un nom à l’exercice'); break; } if (SH.pp) { pgAjout(x.n); break; } let k = libAdd(x.n); if (x.note) { const L = LIB(); L.ex[k].note = x.note; libSave(L); } if (SH.ss != null) k = ssLink(SH.ss, k); close(); MV = 'libre'; rr(); setTimeout(() => $('#mulx' + k)?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 60); break; }
  case 'ladd': { if (SH.pp) { pgAjout(b.dataset.v); break; } let k = libAdd(b.dataset.v); if (SH.ss != null) k = ssLink(SH.ss, k); close(); MV = 'libre'; rr(); setTimeout(() => $('#mulx' + k)?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 60); break; }
  case 'lagain': { const ls = lastSess(); if (ls) libRedo(ls); rr(); break; }
  case 'lpast': { const L = { t0: Date.now(), ex: [], d: ymd(new Date(Date.now() - 864e5)) }; libSave(L); MV = 'libre'; rr(); toast('Choisis le jour, puis ajoute tes exercices'); break; }
  case 'lall': LALL = !LALL; rr(); break;
  case 'lhtog': { const O = LHO(), k = b.dataset.v; O[k] = !O[k]; try { localStorage.setItem('tf_lhopen', JSON.stringify(O)); } catch (e) {} rr(); break; }
  case 'lsess': open({ mode: 'lsess', k: b.dataset.v }); break;
  case 'lexh': open(SH?.mode === 'lsess' ? { mode: 'lexh', ex: b.dataset.v, back: SH.k } : { mode: 'lexh', ex: b.dataset.v }); break;
  case 'lback': open({ mode: 'lsess', k: SH.back }); break;
  case 'lpub': { const x = allSessions().find(z => z.k === SH.k); if (x) pubSess(x); break; }
  case 'lshare': { const x = allSessions().find(z => z.k === SH.k); if (!x || !window.PT) break; close(); shareSess(x); break; }
  case 'lredo': { const x = allSessions().find(z => z.k === SH.k); if (!x) break; if (LIB()?.ex.length && !confirm('Une séance est déjà en cours. Ajouter ces exercices à la suite ?')) break; libRedo(x.es); close(); MV = 'libre'; rr(); window.scrollTo?.({ top: 0 }); toast(`${x.es.length} exercice${x.es.length > 1 ? 's' : ''} repris avec tes derniers poids`); break; }
  case 'lsdel': { const x = allSessions().find(z => z.k === SH.k); if (!x || !confirm('Supprimer cette séance de ton historique ?')) break; const was = {}, ops = {}; x.es.forEach(e => { const { id, ...r } = e; was[`mxml.${me()}.${id}`] = r; ops[`mxml.${me()}.${id}`] = undefined; }); set(ops); close(); rr();
   MM()?.toast?.('Séance supprimée', { label: 'Annuler', fn: () => { set(was); rr(); } }); break; }
  case 'lhow': { const x = LIB()?.ex[+b.dataset.k]; if (x) open({ mode: 'how', lib: 1, x: { ex: x.ex } }); break; }
  case 'lst': { const L = LIB(), k = +b.dataset.k, x = L?.ex[k]; if (!x) break; const f = b.dataset.f, d = +b.dataset.d;
   x[f] = f === 'kg' ? Math.max(0, Math.round((num(x.kg) + d * LSTEP()) * 100) / 100) : Math.max(0, Math.round(num(x.r)) + d * (x.u === 's' ? 5 : 1)); libSave(L);
   const i = document.querySelector(`[data-li="${f}"][data-k="${k}"]`); if (i) i.value = f === 'kg' ? kg(x.kg) : x.r; break; }
  case 'lpb': { const L = LIB(), x = L?.ex[+b.dataset.k]; if (!x) break; if (b.dataset.v === '1') x.pb = 1; else delete x.pb; libSave(L); rr(); break; }
  case 'lunit': { const L = LIB(), x = L?.ex[+b.dataset.k]; if (!x) break; delete x.dm; x.u = x.u === 's' ? undefined : 's'; x.r = x.u === 's' ? 30 : 10; libSave(L); rr(); break; }
  case 'lok': { const L = LIB(), k = +b.dataset.k, x = L?.ex[k]; if (!x) break; if (!num(x.r)) return toast(x.u === 's' ? 'Indique les secondes tenues' : 'Indique les reps faites');
   const v = { kg: num(x.kg), r: Math.round(num(x.r)) };
   if (x.dm) { const last = x.sets[x.sets.length - 1]; (last.d = last.d || []).push(v); x.kg = x.dm.kg; x.r = x.dm.r; delete x.dm; }
   else { x.sets.push(v);
    const j = x.sets.length, a = x.prev?.[j - 1], n2 = x.prev?.[j]; if (n2 && a && a.kg === v.kg && a.r === v.r) { x.kg = n2.kg; x.r = n2.r; } } /* on refait la dernière séance : la série suivante est déjà remplie */
   libSave(L); window.FB ? FB.go('set') : navigator.vibrate?.(30);
   /* superset : pas de repos tant qu'un exercice du bloc a une série de retard */
   const g = ssGroup(L, k), retard = g.filter(i => L.ex[i].sets.length < x.sets.length);
   let va = null;
   if (retard.length) { va = retard.find(i => i > k) ?? retard[0]; stopRest(); toast(`Enchaîne : ${nm(L.ex[va].ex)}`); }
   else { startRest(restDef()); if (g.length > 1) va = g[0]; }
   rr(); if (va != null) setTimeout(() => $('#mulx' + va)?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 60); break; }
  case 'ldm': { const L = LIB(), x = L?.ex[+b.dataset.k], last = x?.sets[x.sets.length - 1]; if (!last) break; const ref = last.d?.[last.d.length - 1] || last;
   x.dm = { kg: x.kg, r: x.r }; x.kg = ref.kg ? Math.round(ref.kg * 0.8 / LSTEP()) * LSTEP() : 0; x.r = ref.r; libSave(L); stopRest(); rr(); break; }
  case 'ldmoff': { const L = LIB(), x = L?.ex[+b.dataset.k]; if (!x?.dm) break; x.kg = x.dm.kg; x.r = x.dm.r; delete x.dm; libSave(L); rr(); break; }
  case 'ldrop': { const L = LIB(), s0 = L?.ex[+b.dataset.k]?.sets[+b.dataset.j]; if (!s0?.d) break; const i = +b.dataset.i, was = s0.d.splice(i, 1)[0]; libSave(L); rr();
   MM()?.toast?.('Dégressive supprimée', { label: 'Annuler', fn: () => { const L2 = LIB(), s2 = L2?.ex[+b.dataset.k]?.sets[+b.dataset.j]; if (s2) { (s2.d = s2.d || []).splice(i, 0, was); libSave(L2); rr(); } } }); break; }
  case 'ssopen': open({ mode: 'ssp', k: +b.dataset.k }); break;
  case 'sspick': { const k = ssLink(SH.k, +b.dataset.j); close(); rr(); setTimeout(() => $('#mulx' + k)?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 60); break; }
  case 'ssnew': open({ mode: 'lpick', q: '', ss: SH.k }); break;
  case 'ssoff': { const L = LIB(), k = +b.dataset.k; if (!L?.ex[k]) break; ssGroup(L, k).forEach(i => delete L.ex[i].ss); libSave(L); rr(); break; }
  case 'ldel': { const L = LIB(), x = L?.ex[+b.dataset.k]; if (!x) break; const j = +b.dataset.j, was = x.sets[j]; x.sets.splice(j, 1); if (!x.sets.length && x.dm) { x.kg = x.dm.kg; x.r = x.dm.r; delete x.dm; } libSave(L); rr();
   MM()?.toast?.('Série supprimée', { label: 'Annuler', fn: () => { const L2 = LIB(), x2 = L2?.ex[+b.dataset.k]; if (x2) { x2.sets.splice(j, 0, was); libSave(L2); rr(); } } }); break; }
  case 'lrmex': { const L = LIB(); if (!L) break; const k = +b.dataset.k, was = { ...L.ex[k] }, bloc = was.ss ? L.ex.filter(y => y.ss === was.ss).map(y => y.ex) : []; L.ex.splice(k, 1); libSave(ssClean(L)); rr();
   MM()?.toast?.(`${nm(was.ex)} retiré`, { label: 'Annuler', fn: () => { const L2 = LIB() || { t0: L.t0, ex: [] }; L2.ex.splice(k, 0, was); L2.ex.forEach(y => { if (bloc.includes(y.ex) && !y.ss) y.ss = was.ss; }); libSave(ssClean(L2)); rr(); } }); break; }
  case 'lcancel': { const L = LIB(); if (L?.ex.some(x => x.sets.length) && !confirm('Abandonner la séance ? Les séries notées ne seront pas enregistrées.')) break; libSave(null); stopRest(); rr(); break; }
  case 'mmopen': ouvrirMuscles([]); break;
  case 'mmus': { const v = b.dataset.v, ms = SH.ms; if (ms.includes(v)) ms.splice(ms.indexOf(v), 1); else { if (ms.length >= 2) ms.shift(); ms.push(v); } SH.sw = {}; mDraw(); break; }
  case 'mmeq': SH.eq = b.dataset.v; SH.sw = {}; try { localStorage.setItem('tf_meq', SH.eq); } catch (e) {} mDraw(); break;
  case 'mmn': SH.n = +b.dataset.v || 0; SH.sw = {}; try { localStorage.setItem('tf_mn', String(SH.n)); } catch (e) {} mDraw(); break;
  case 'mmrot': SH.ms.forEach(m => { SH.rot[m] = (SH.rot[m] || 0) + 1; }); SH.sw = {}; mDraw(); break;
  case 'mmsw': mSwapNext(+b.dataset.k); mDraw(); break;
  case 'mmgo': { if (!SH?.ms.length) break; if (LIB()?.ex.length && !confirm('Une séance est déjà en cours. Ajouter ces exercices à la suite ?')) break;
   const ex = mExs(), nom = SH.ms.map(m => MPOOL[m][0]).join(' + '), R = MROT(); SH.ms.forEach(m => { R[m] = (SH.rot[m] || 0) + 1; }); try { localStorage.setItem(`tf_mrot.${me()}`, JSON.stringify(R)); } catch (e) {}
   ex.forEach(x => libAdd(x.ex)); const L = LIB(); if (L && !L.nom) { L.nom = nom; libSave(L); } close(); MV = 'libre'; rr(); scrollTo(0, 0); toast(`Séance ${nom} prête : note tes séries`); break; }
  case 'lend': { const L = LIB(); if (!L?.ex.some(x => x.sets.length)) { toast('Note au moins une série'); break; } open({ mode: 'lname', nom: L.nom || '' }); setTimeout(() => $('[data-lnm]')?.focus(), 60); break; }
  case 'lnmc': SH.nom = b.dataset.v; libNameDraw(); break;
  case 'leff': { const v = +b.dataset.v; SH.eff = SH.eff === v ? 0 : v; libNameDraw(); break; }
  case 'lsave': { const nom = (SH?.nom || '').trim().slice(0, 40); libEnd(nom, SH?.eff || 0); MM()?.rerender?.(); break; }
  case 'golibre': MV = 'libre'; MM()?.go?.('muscu'); break;
  /* Raccourci du bouton + : reprend la séance commencée, sinon démarre une séance libre sur le choix du premier exercice */
  case 'libnow': { const c = enCours(); if (c === 'guide') { MV = 'seance'; MM()?.go?.('muscu'); setTimeout(guideOpen, 120); break; }
   MV = 'libre'; MM()?.go?.('muscu'); rr(); scrollTo(0, 0); if (!c) { open({ mode: 'lpick', q: '' }); setTimeout(() => $('[data-lq]')?.focus(), 60); } break; }
  case 'vcat': vidCat = +b.dataset.v; rr(); break;
  case 'vdone': { const [t, ch, , mn] = VIDS[vidCat].l[+b.dataset.k]; open({ mode: 'vid', e: { ex: `${t} (${ch})`, min: mn } }); break; }
  case 'run': { const w = window.MX?.poids?.() || 0; open({ mode: 'run', e: { km: '', min: '', w } }); break; }
  case 'saverun': { const x = SH.e, km = num(x.km), m = Math.round(num(x.min)); if (!km) return toast('Indique la distance'); if (!m) return toast('Indique le temps');
   set({ [`mxml.${me()}.${uid()}`]: { d: today(), t: hm(), ex: 'Course à pied', kind: 'v', dur: m * 60, km, kcal: runKcal(km, m) } }); close(); window.FB?.go('done'); toast('Course enregistrée'); break; }
  case 'vid': { const l = logs().find(x => x.kind === 'v'); open({ mode: 'vid', e: { ex: l?.ex || '', min: l ? Math.round(l.dur / 60) : '' } }); break; }
  case 'savevid': { const x = SH.e; if (!x.ex) return toast('Indique le nom de la séance'); const m = Math.round(num(x.min)); if (!m) return toast('Indique la durée');
   set({ [`mxml.${me()}.${uid()}`]: { d: today(), t: hm(), ex: x.ex, kind: 'v', dur: m * 60 } }); close(); window.FB?.go('done'); toast('Séance enregistrée'); break; }
  case 'savelog': {
   const x = SH.e; if (!x.ex) return toast('Indique l’exercice'); const R = Math.round(num(x.reps)); if (!R) return toast('Indique le nombre de reps');
   const K = num(x.kg), ob = best(x.ex), eid = uid();
   set({ [`mxml.${me()}.${eid}`]: { d: today(), t: hm(), ex: x.ex, kg: K, reps: R, sets: Math.max(1, Math.round(num(x.sets))) } });
   close(); window.FB?.go('set'); toast(ob && e1rm(K, R) > ob ? `Nouveau record : max estimé ${kg(e1rm(K, R))} kg` : 'Perf enregistrée'); break;
  }
  case 'rep': { const p = prog(id); if (!p) break; const d = draftOf(p); d.reps = Math.max(0, Math.round(num(d.reps)) + +b.dataset.d); rr(); break; }
  case 'done': validate(id); break;
  case 'impok': doImport(); break;
  case 'pkopen': PK.open = true; rr(); break;
  case 'sn': PK.sn = +b.dataset.v; rr(); break;
  case 'spick': PK.sn = b.dataset.hero ? +b.dataset.n : null; PK.jour = 0; PK.sid = b.dataset.v; rr(); scrollTo(0, 0); break;
  case 'ppick': PK.tpl = [b.dataset.g, b.dataset.v]; PK.jour = 0; rr(); scrollTo(0, 0); break;
  case 'suite': { const r = RTN(); if (!r) break; PK.sid = b.dataset.v; PK.sn = +b.dataset.n; PK.eq = r.eq || 'salle'; PK.dur = r.dur || 'full'; PK.jour = 0; MV = 'progs'; rr(); scrollTo(0, 0); break; }
  case 'suitenon': { const r = RTN(); if (r) set({ [`mxr.${me()}`]: { ...r, suite: today() } }); toast('D’accord, on continue avec celui-ci'); break; }
  case 'pday': PK.jour = +b.dataset.v; rr(); break;
  case 'ptous': PK.tous = true; rr(); break;
  case 'pcat': PK.f = b.dataset.v; rr(); break;
  case 'volaj': ouvrirMuscles([b.dataset.v]); break;
  case 'pstart': { const [g, k] = PK.tpl || []; if (!g) break; if (window.AB && !AB.gate('prog')) break; if (RTN() && !confirm('Remplacer ton programme actuel ? Tes perfs restent dans l’historique.')) break; const pr = special(g, k); PK.tpl = null; MV = 'seance'; set({ [`mxr.${me()}`]: { ...pr, id: uid(), i: 0, dur: 'full', created: new Date().toISOString() } }); toast('Programme prêt : touche « Commencer la séance »'); scrollTo(0, 0); break; }
  case 'sback': if (PK.sid) PK.sid = null; else if (PK.tpl) PK.tpl = null; else PK.more = false; rr(); scrollTo(0, 0); break;
  case 'smore': PK.more = true; rr(); scrollTo(0, 0); break;
  case 'sint': PK.intense = b.dataset.v === '1'; rr(); break;
  case 'sstart': { const P = SIMPLE[PK.sid]; if (!P) break; if (P.plus && window.AB && !AB.gate('prog')) break; if (RTN() && !confirm('Remplacer ton programme actuel ? Tes perfs restent dans l’historique.')) break; const pr = simpleProg(PK.sid, PK.eq, { n: PK.sn, intense: PK.intense }), dur = P.nodur ? 'full' : /^\d+$/.test(PK.dur || '') ? +PK.dur : PK.dur || 'full'; PK.sid = null; MV = 'seance'; /* avant set, qui redessine */ set({ [`mxr.${me()}`]: { ...pr, id: uid(), i: 0, dur, created: new Date().toISOString() } }); toast('Programme prêt : touche « Commencer la séance »'); scrollTo(0, 0); break; }
  case 'mv': MV = b.dataset.v; PK.sid = null; PK.tpl = null; PK.more = false; PK.tous = false; PK.f = ''; rr(); scrollTo(0, 0); break;
  case 'pkg': PK.g = b.dataset.v; if (!PROGS[PK.g][PK.n]) PK.n = 3; rr(); break;
  case 'pkn': PK.n = +b.dataset.v; rr(); break;
  case 'pkeq': PK.eq = b.dataset.v; rr(); break;
  case 'pkshare': rShare(makeProg(PK.g, PK.n, PK.eq, PK.goal)); break;
  case 'pkstart': { const deb = PK.n === 2 && !['force', 'cardio', 'course'].includes(PK.goal); /* programme débutant 2 jours : gratuit */ if (window.AB && !deb && !AB.gate('prog')) break; MV = 'seance'; if (RTN() && !confirm('Remplacer ton programme actuel ? Tes perfs restent dans l’historique.')) break; const pr = makeProg(PK.g, PK.n, PK.eq, PK.goal); set({ [`mxr.${me()}`]: { ...pr, ...(deb ? { deb: 1 } : {}), id: uid(), i: 0, dur: /^\d+$/.test(PK.dur || '') ? +PK.dur : PK.dur || 'full', created: new Date().toISOString() } }); PK.open = false; toast('Programme prêt : touche « Commencer la séance »'); scrollTo(0, 0); break; }
  case 'pkgoal': PK.goal = b.dataset.v; rr(); break;
  case 'pksp': PK.sp = { ...(PK.sp || {}), [PK.goal]: b.dataset.v }; rr(); break;
  case 'pkdur': PK.dur = b.dataset.v; rr(); break;
  case 'vers': { if (window.AB && !AB.gate('prog')) break; const r = RTN(); if (r) set({ [`mxr.${me()}`]: { ...r, v: { ...(r.v || {}), [r.i]: +b.dataset.v } } }); break; }
  case 'dur': { const r = RTN(); if (r) { const v = b.dataset.v; set({ [`mxr.${me()}`]: { ...r, dur: /^\d+$/.test(v) ? +v : v } }); } break; }
  case 'saisie': SAISIE = !SAISIE; rr(); break;
  case 'rdone': rValidate(); break;
  case 'ef': { const r = RTN(), q = r && rdraft(r).ex[+b.dataset.k]; if (!q) break; const v = +b.dataset.v; q.ef = q.ef === v ? 0 : v; if (GD) guideDraw(); else rr(); break; }
  case 'ech': { const r = RTN(), q = r && rdraft(r).ex[+b.dataset.k]; if (!q) break; const v = +b.dataset.v, on = !(q.ech || []).includes(v); q.ech = on ? [...(q.ech || []), v] : q.ech.filter(y => y !== v); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); break; }
  case 'echoff': case 'echon': MM()?.setMany?.({ [`mxp.${me()}.echauf`]: a === 'echon' ? 1 : 0 }); if (GD) guideDraw(); else MM()?.rerender?.(); toast(a === 'echon' ? 'Échauffement proposé' : 'Échauffement masqué. Tu peux le remettre dans « Modifier la séance ».'); break;
  case 'blocdec': { const r = RTN(); if (!r?.bloc) break; const d = new Date(`${r.bloc}T12:00`); d.setDate(d.getDate() + 7); set({ [`mxr.${me()}`]: { ...r, bloc: `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}` } }); toast('Semaine légère décalée d’une semaine'); break; }
  case 'stbas': case 'stplus': { const r = RTN(), k = +b.dataset.k, x = r && DAY(r).ex[k], q = r && rdraft(r).ex[k]; if (!x) break; const at = `${today()}T${hm()}`, cle = nkey(x.ex), w = num(q.kg) || num(lastSl(x)?.kg), bas = Math.round(w * 0.9 * 2) / 2;
   const nr = { ...r, calme: { ...(r.calme || {}), [cle]: at } }; if (a === 'stbas' && bas) { nr.bas = { ...(r.bas || {}), [cle]: { kg: bas, at } }; q.kg = bas; }
   set({ [`mxr.${me()}`]: nr }); if (GD) { guideSet(); guideDraw(); } toast(a === 'stbas' && bas ? `Charge baissée à ${kg(bas)} kg` : 'D’accord, on en reparle plus tard'); break; }
  case 'go': if (window.AB && !RTN()?.deb && !RTN()?.perso && !(SIMPLE[RTN()?.sid] && !SIMPLE[RTN().sid].plus) && !AB.gate('prog')) break; guideOpen(); break;
  case 'gotoday': MV = 'seance'; MM()?.go?.('muscu'); setTimeout(guideOpen, 120); break;
  /* Jour sans : charges conseillées −10 % pour cette séance seulement (arrondi au 0,5 kg), la progression reprend ensuite */
  case 'low': { const r = RTN(); if (!r) break; const dr = rdraft(r); dr.low = !dr.low;
   DAY(r).ex.forEach((x, k) => { const base = advice(x).kg; if (!x.inc || typeof base !== 'number' || !base) return; dr.ex[k].kg = dr.low ? Math.round(base * 0.9 * 2) / 2 : base; });
   rr(); toast(dr.low ? 'Charges baissées de 10 % pour aujourd’hui' : 'Charges normales'); break; }
  case 'gclose': guideClose(); break;
  case 'etir': etir(E => E.choose()); break;
  case 'cours': cours(); break;
  /* − et + changent la valeur sur place (pas de redessin : le champ garde sa place et le lecteur d'écran annonce la nouvelle valeur) */
  case 'gkg': { GD.kg = Math.max(0, Math.round((GD.kg + num(b.dataset.d.replace('-', '')) * (b.dataset.d[0] === '-' ? -1 : 1)) * 100) / 100); const i = $('#mugkg'); if (i) { i.value = kg(GD.kg); i.style.width = gw(i.value); } else guideDraw(); break; }
  case 'grep': { GD.reps = Math.max(0, GD.reps + +b.dataset.d); const i = $('#mugrp'); if (i) { i.value = GD.reps; i.style.width = gw(i.value); } else guideDraw(); break; }
  case 'gok': { const r = RTN(), q = rdraft(r).ex[GD.k]; if (!GD.reps) return toast('Indique les reps faites'); q.rs[GD.j] = String(GD.reps); if (DAY(r).ex[GD.k].inc) q.kg = GD.kg; window.FB ? FB.go('set') : navigator.vibrate?.(30); guideNext(true); break; }
  case 'gskip': { const d = DAY(RTN()); if (d.circuit) guideNext(false); else { if (d.ex[GD.k].ss) (GD.saut = GD.saut || {})[GD.k] = 1; else GD.j = 1e3; guideNext(false); } break; }
  case 'gend': GD.end = true; stopRest(); guideDraw(); break;
  case 'gback': GD.end = false; GD.vu = 0; GD.k = 0; GD.j = 0; guideSet(); guideDraw(); break;
  case 'gsave': { const r = RTN(); if (!rdraft(r).ex.some(q => q.rs.some(v => num(v)))) return toast('Aucune série notée'); const exs = DAY(r).ex.filter((x, k) => rdraft(r).ex[k].rs.some(v => num(v))).map(x => x.ex), dn = DAY(r).n, av = exs.map(best); rValidate(); guideClose(); if (exs.some((x, i) => av[i] && best(x) > av[i])) setTimeout(() => window.MV?.medaille?.(), 900); etirOffer(exs, dn); break; }
  case 'rfill': { const r = RTN(), k = +b.dataset.k, x = DAY(r).ex[k], q = rdraft(r).ex[k]; q.rs = q.rs.map((v, j) => v || String(repTarget(x, j))); rr(); break; }
  case 'how': { const r = RTN(), k = +b.dataset.k, x = r && DAY(r).ex[k]; if (x) open({ mode: 'how', k: x.oi, x, lib: x.fin ? 1 : 0 }); break; }
  case 'swap': { const r = RTN(), k = SH.k, [nx, inc] = altsOf(SH.x.ex)[+b.dataset.v]; const days = structuredClone(r.days); days[r.i].ex[k] = { ...days[r.i].ex[k], ex: nx, inc }; const y = days[r.i].ex[k]; if (y.d && !['Vélo', 'Burpees', 'Fentes marchées', 'Fentes marchées haltères'].includes(nx)) { delete y.d; delete y.u; y.s = Math.max(y.s, 3); y.lo = 12; y.hi = 15; }
   delete RD[dkey(r)]; set({ [`mxr.${me()}`]: { ...r, days } }); close(); toast(`Remplacé par ${nm(nx)}`); if (GD) { guideSet(); guideDraw(); } break; }
  case 'rgo': { const r = RTN(), k = +b.dataset.v; if (r && r.days[k]) set({ [`mxr.${me()}`]: { ...r, i: k, back: r.back ?? r.i, undo: null } }); scrollTo(0, 0); break; }
  case 'rskip': { const r = RTN(); if (r) set({ [`mxr.${me()}`]: { ...r, i: nextDay(r), back: null, undo: null } }); break; }
  case 'rundo': { const r = RTN(); if (!r?.undo) break; const o = {}; (r.undo.ids || []).forEach(x => { o[`mxml.${me()}.${x}`] = undefined; }); o[`mxr.${me()}`] = { ...r, i: r.undo.i, back: r.undo.back ?? null, ...(r.undo.v ? { v: r.undo.v } : {}), undo: null }; set(o); toast('Validation annulée'); break; }
  case 'rdelday': { const r = RTN(); if (!r || r.days.length < 2) break; r.back = null; const k = r.i, was = r, days = r.days.filter((_, i) => i !== k), v = {};
   Object.entries(r.v || {}).forEach(([i, x]) => { i = +i; if (i !== k) v[i > k ? i - 1 : i] = x; });
   set({ [`mxr.${me()}`]: { ...r, days, v, i: k % days.length, undo: null } }); Object.keys(RD).forEach(x => delete RD[x]);
   MM()?.toast?.(`${plain(r.days[k].n)} retirée du programme`, { label: 'Annuler', fn: () => { set({ [`mxr.${me()}`]: was }); Object.keys(RD).forEach(x => delete RD[x]); rr(); } }); break; }
  case 'rstop': if (confirm('Arrêter ce programme ? Tes perfs restent dans l’historique.')) set({ [`mxr.${me()}`]: undefined }); break;
  case 'rshare': { const r = RTN(); if (r) rShare(r); break; }
  case 'impno': impDone(); rr(); break;
  case 'share': share(id); break;
  case 'undo': undo(id); break;
  case 'deload': { const p = prog(id); if (p) { set({ [`mxm.${me()}.${id}`]: { ...p, ref: rnd(p.ref * 0.9, 0.5), fails: 0, i: 0, res: [] } }); delete DR[id]; toast('Référence baissée de 10 %'); } break; }
  case 'newmax': { const p = prog(id), v = num(b.dataset.v); if (p) { set({ [`mxm.${me()}.${id}`]: { ...p, max: v, ref: Math.round(v * (p.pct || 100)) / 100 } }); delete DR[id]; toast(`Max ${kg(v)} kg · référence ${kg(Math.round(v * (p.pct || 100)) / 100)} kg`); } break; }
  case 'del': { const was = S()?.mxml?.[me()]?.[id]; set({ [`mxml.${me()}.${id}`]: undefined }); if (was) MM()?.toast?.('Perf supprimée', { label: 'Annuler', fn: () => set({ [`mxml.${me()}.${id}`]: was }) }); break; }
  case 'chart': chartEx = b.dataset.v; rr(); break;
  case 'rest': startRest(+b.dataset.s || 180); break;
  case 'rest20': if (RT) { RT.end += 20000; RT.s += 20; tick(); window.MV?.repos?.($('#murest'), RT.s, RT.end); window.NATIVE?.restAt(RT.end, `${RT.lab} terminé : à toi !`); } break;
  case 'douxoui': case 'douxnon': { const r = RTN(); if (!r) break; const d = { ...(r.doux || {}) }; if (a === 'douxoui') d[b.dataset.v] = b.dataset.n; else delete d[b.dataset.v];
   set({ [`mxr.${me()}`]: { ...r, doux: d } }); toast(a === 'douxoui' ? `Remplacé par ${nm(b.dataset.n)}` : 'Exercice d’origine remis'); if (GD) { guideSet(); guideDraw(); } break; }
  case 'legeroui': case 'legernon': case 'legerstop': { const r = RTN(); if (!r) break;
   set({ [`mxr.${me()}`]: { ...r, leger: a === 'legeroui' ? plusJours(6) : null, legerVu: today() } });
   toast(a === 'legeroui' ? 'Semaine plus légère activée' : a === 'legerstop' ? 'Retour aux séances normales' : 'D’accord, on continue comme ça'); break; }
  case 'bobo': { const v = b.dataset.v, l = bobos() || []; setBobo(!v ? [] : l.includes(v) ? l.filter(y => y !== v) : [...l, v]); if (GD) guideDraw(); else MM()?.rerender?.(); break; }
  case 'rest30': if (RT) { RT.end += 30000; tick(); } break;
  case 'restm30': if (RT) { RT.end = Math.max(Date.now() + 1000, RT.end - 30000); tick(); } break;
  case 'restgo': { const s = +b.dataset.s || 180; restSave(s); startRest(s); rr(); break; }
  case 'reststop': stopRest(); break;
 }
});
document.addEventListener('input', e => {
 const t = e.target;
 /* Séance guidée : poids et reps tapés au clavier (virgule ou point acceptés, 22,5) */
 if (t.dataset.gi && GD) { if (t.dataset.gi === 'kg') { t.value = t.value.replace(/[^0-9.,]/g, '').replace('.', ','); GD.kg = Math.min(999, Math.round(num(t.value) * 100) / 100); } else { t.value = t.value.replace(/\D/g, '').slice(0, 4); GD.reps = parseInt(t.value, 10) || 0; } t.style.width = gw(t.value); return; }
 if (t.dataset.ri) { const r = RTN(); if (!r) return; const q = rdraft(r).ex[+t.dataset.k]; if (!q) return; if (t.dataset.ri === 'kg') { q.kg = t.value; const L = document.querySelector(`.mu-link[data-lk="${t.dataset.k}"]`); if (L) L.innerHTML = linkTxt(num(t.value), JSON.parse(L.dataset.o)); } else q.rs[+t.dataset.j] = t.value; return; }
 if (t.dataset.mi) {
  const p = prog(t.dataset.id); if (!p) return; const d = draftOf(p), f = t.dataset.mi;
  if (f === 'kg' || f === 'reps') d[f] = t.value;
  if (f === 'kg') { const B = document.querySelector(`.mu-fit[data-id="${p.id}"]`), K = num(t.value); if (B) { B.hidden = !K || Math.abs(K - loadOf(p, p.i)) < 0.01; B.textContent = `Recalculer tout le cycle à partir de ${kg(K)} kg`; } }
  else { const x = d.acc[+t.dataset.k] = d.acc[+t.dataset.k] || {}; x[{ as: 'sets', ar: 'reps', ak: 'kg' }[f]] = t.value; }
  return;
 }
 if (t.dataset.pg && SH?.mode === 'prog') { const f = t.dataset.pg, d = SH.p.days[SH.k], x = d.ex[+t.dataset.j];
  if (f === 'name') SH.p.name = t.value; else if (f === 'day') { d.n = t.value; const tab = $(`.mu-pgd [data-k="${SH.k}"]`); if (tab) tab.textContent = t.value || `Séance ${SH.k + 1}`; }
  else if (x && f === 's') { const v = parseInt(t.value, 10); if (v) x.s = Math.min(10, v); } else if (x && f === 'r') x.r = +t.value;
  else if (x && f === 'reps') { const m = t.value.match(/(\d+)\D*(\d+)?/); if (m) { if (mins(x)) x.lo = x.hi = Math.max(5, +m[1]) * 60; else { x.lo = Math.min(999, +m[1]); x.hi = Math.max(x.lo, Math.min(999, +(m[2] || m[1]))); } } }
  pgSave(); return; }
 if (t.dataset.lnm && SH?.mode === 'lname') { SH.nom = t.value; return; }
 if (t.dataset.ne && SH?.mode === 'lcreate') { SH.e[t.dataset.ne] = t.value; return; }
 if (t.dataset.lq && SH?.mode === 'lpick') { SH.q = t.value; libPickDraw(); return; }
 if (t.dataset.ld) { const L = LIB(); if (!L || !/^\d{4}-\d{2}-\d{2}$/.test(t.value)) return; L.d = t.value > today() ? today() : t.value; libSave(L); MM()?.rerender?.(); return; }
 if (t.dataset.li) { const L = LIB(), x = L?.ex[+t.dataset.k]; if (!x) return; if (t.dataset.li === 'note') { x.note = t.value.slice(0, 300); libSave(L); noteFit(t); return; } if (t.dataset.li === 'kg') { t.value = t.value.replace(/[^0-9.,]/g, '').replace('.', ','); x.kg = Math.min(999, Math.round(num(t.value) * 100) / 100); } else { t.value = t.value.replace(/\D/g, '').slice(0, 4); x.r = parseInt(t.value, 10) || 0; } libSave(L); return; }
 if (t.dataset.rf && SH?.mode === 'run') { SH.e[t.dataset.rf] = t.value; const km = num(SH.e.km), mi = num(SH.e.min), al = km && mi ? mi / km : 0, kc = runKcal(km, mi); const a = $('#murun-a'), k = $('#murun-k'); if (a) a.textContent = al ? `${Math.floor(al)}:${p2(Math.round((al % 1) * 60) % 60)} /km` : '-'; if (k) k.textContent = kc ? kc + ' kcal' : '-'; return; }
 if (t.dataset.vf && SH?.mode === 'vid') { SH.e[t.dataset.vf] = t.value; return; }
 if (t.dataset.sf && SH?.mode === 'log') { SH.e[t.dataset.sf] = t.value; const est = e1rm(num(SH.e.kg), num(SH.e.reps)), el = $('#muest'); if (el && est) el.innerHTML = `Max estimé : <b>${kg(est)} kg</b>`; return; }
 if ((t.dataset.pf === 'max' || t.dataset.pf === 'pct') && SH?.p) {
  const el = $('#mus'), mx = num(el.querySelector('[data-pf="max"]').value), pc = num(el.querySelector('[data-pf="pct"]').value);
  if (mx && pc) el.querySelector('[data-pf="ref"]').value = kg(Math.round(mx * pc) / 100);
 }
 /* Charges du cycle : une charge changée recalcule la référence, et donc toutes les autres séances */
 if (SH?.p && !SH.mode && (t.dataset.skg || t.dataset.pf || t.dataset.sf2 === 'pct')) {
  const el = $('#mus'), R = el.querySelector('[data-pf="ref"]'), rd = num(el.querySelector('[data-pf="rnd"]')?.value) || SH.p.rnd || 2.5;
  if (t.dataset.skg) { const pc = num(el.querySelector(`[data-sk="${t.dataset.skg}"][data-sf2="pct"]`)?.value), K = num(t.value); if (!K || !pc) return; R.value = kg(Math.round(K * 10000 / pc) / 100); }
  const ref = num(R.value);
  el.querySelectorAll('[data-skg]').forEach(i => { if (i === t) return; const pc = num(el.querySelector(`[data-sk="${i.dataset.skg}"][data-sf2="pct"]`)?.value); i.value = ref && pc ? kg(rnd(ref * pc / 100, rd)) : ''; });
  const N = el.querySelector('.mu-nxc'); if (N) { const P = { ...SH.p, ref, rnd: rd, inc: num(el.querySelector('[data-pf="inc"]')?.value), up: el.querySelector('[data-pf="up"]')?.value, steps: [...el.querySelectorAll('[data-skg]')].map(i => ({ pct: num(el.querySelector(`[data-sk="${i.dataset.skg}"][data-sf2="pct"]`)?.value) })) }; N.textContent = nxcTxt(P); }
 }
});

/* Recherche de Découvrir : « pecs », « dos »… donne la séance par muscle correspondante */
const MCLE = { 'les épaules': ['epaules'], 'les pectoraux': ['pecs'], 'le dos': ['dos'], 'les biceps': ['biceps'], 'les triceps': ['triceps'], 'les bras': ['biceps', 'triceps'], 'les jambes': ['jambes'], 'les ischios': ['jambes'], 'les mollets': ['jambes'], 'les fessiers': ['fessiers'], 'les abdos': ['abdos'] };
const eqChoisi = () => { let eq = 'salle'; try { eq = localStorage.getItem('tf_meq') || RTN()?.eq || 'salle'; } catch (e) {} return MEQ[eq] ? eq : 'salle'; };
const nbChoisi = () => { try { const v = localStorage.getItem('tf_mn'); return v === null ? 5 : +v || 0; } catch (e) { return 5; } };
const ouvrirMuscles = ms => { if (window.AB && !AB.gate('muscle')) return; open({ mode: 'mmus', ms, eq: eqChoisi(), rot: MROT(), sw: {}, n: nbChoisi() }); };
/* La recherche n'accepte que des mots de muscle entiers : « pêche », « pois » ou « sans gluten » ne doivent pas proposer de séance */
const MOTS = { 'les épaules': 'epaule deltoide', 'les pectoraux': 'pec pecs pectoraux pectoral pectorale poitrine torse', 'le dos': 'dos dorsal dorsaux trapeze lats lombaire', 'les biceps': 'bicep biceps', 'les triceps': 'tricep triceps', 'les bras': 'bras', 'les jambes': 'jambe cuisse quadri quadriceps quad', 'les ischios': 'ischio ischios', 'les fessiers': 'fessier fessiere fesse glute gluteaux', 'les mollets': 'mollet', 'les abdos': 'abdo abdos abdominal abdominale abdominaux ventre gainage sangle oblique core' };
const MOTS_VIDES = ['et', 'de', 'des', 'du', 'le', 'la', 'les', 'seance', 'muscu', 'musculation', 'exercice', 'pour', 'mes', 'grand', 'gros', 'petit', 'moyen', 'jambier'];
const musclesTapes = q => { const mots = norm(q).split(/[\s,+&’'-]+/).filter(w => w && !MOTS_VIDES.includes(w) && !MOTS_VIDES.includes(w.replace(/s$/, ''))); const out = [];
 for (const w of mots) { const l = Object.keys(MOTS).find(k => MOTS[k].split(' ').some(x => x === w || x === w.replace(/s$/, '') || (w.length >= 5 && x.startsWith(w)))); if (!l) return []; out.push(l); }
 return out; };
const exMuscles = q => musclesTapes(q).map(l => MUS.find(z => z[0] === l)[2]);
const chercheMuscle = q => { const ms = [...new Set(musclesTapes(q).flatMap(l => MCLE[l]))].slice(0, 2); if (!ms.length || !me()) return null;
 return { ms, nom: ms.map(k => MPOOL[k][0]).join(' + '), ex: mPlan(ms, eqChoisi(), MROT(), nbChoisi()).map(x => nm(x.ex)) }; };
/* ---------- Toqui, le coach IA (toqui.js) : ce qu'il peut lire et, après accord sur l'écran, changer ---------- */
const tqNom = () => { const m = new Map(); [...Object.keys(HOW), ...EXPLUS].forEach(x => { if (!m.has(norm(x))) m.set(norm(x), x); }); return m; };
/* Le programme tel qu'il est montré (version du jour appliquée, durée complète) */
const tqJours = r => r.days.map((d, i) => { const x = DAY({ ...r, i, dur: 'full', doux: null, leger: '' }); return { ...d, n: plain(d.n), ex: x.ex.filter(e => !e.fin).map(({ oi, ...e }) => e) }; });
const tqExo = c => { const x = exoPerso(c.nom); Object.assign(x, { s: c.series, lo: c.min, hi: c.max }); if (c.repos) x.r = c.repos;
 if (c.secondes) { x.u = 's'; x.inc = 0; } else delete x.u; delete x.fm; delete x.d; delete x.k; delete x.t1; return x; };
const toqui = {
 biblio: () => [...tqNom().values()],
 programme: () => { const r = RTN(); return r ? { nom: r.name, seances: tqJours(r).map((d, i) => ({ seance: i + 1, nom: d.n, exercices: d.ex.map(x => `${x.ex} ${x.s}×${x.lo}-${x.hi}${x.u === 's' ? ' s' : ''}`) })) } : null; },
 installer: p => {
  if (!me()) return false; const noms = tqNom(), r = RTN();
  const days = p.seances.map(s => ({ n: s.nom, ex: s.exercices.filter(c => noms.has(norm(c.nom))).map(c => tqExo({ ...c, nom: noms.get(norm(c.nom)) })) })).filter(d => d.ex.length);
  if (!days.length || (r && !confirm('Remplacer ton programme actuel ? Tes perfs restent dans l’historique.'))) return false;
  const pr = { id: uid(), name: p.nom, perso: 1, g: 'perso', goal: 'perso', eq: 'salle', n: days.length, days, created: new Date().toISOString() };
  set({ [`mxpg.${me()}.${pr.id}`]: pr, [`mxr.${me()}`]: { ...pr, i: 0, dur: 'full', v: {}, base: {} } });
  Object.keys(RD).forEach(x => delete RD[x]); MM()?.rerender?.(); return true;
 },
 changer: liste => {
  const r = RTN(); if (!r?.days) return false; const noms = tqNom(), days = tqJours(r); let fait = 0;
  liste.forEach(c => { const d = days[c.seance - 1], j = d ? d.ex.findIndex(x => norm(x.ex) === norm(c.ancien)) : -1; if (j < 0 || !noms.has(norm(c.nom))) return; d.ex[j] = tqExo({ ...c, nom: noms.get(norm(c.nom)) }); fait++; });
  if (!fait) return false;
  const pr = { ...r, days, fixe: 1, v: {}, undo: null };
  const o = { [`mxr.${me()}`]: pr }; if (r.perso && mesProgs().some(x => x.id === r.id)) { const { i, undo, back, v, base, dur, ...garde } = pr; o[`mxpg.${me()}.${r.id}`] = garde; }
  set(o); delete RD[dkey(pr)]; Object.keys(RD).forEach(x => delete RD[x]); MM()?.rerender?.(); return true;
 },
};
window.MU = {
 toqui,
 chercheMuscle, ouvrirMuscles, exMuscles,
 noterCours: (nom, min) => { if (!me() || !min) return; set({ [`mxml.${me()}.${uid()}`]: { d: today(), t: hm(), ex: nom, kind: 'v', dur: min * 60 } }); },
 /* Pour le questionnaire : les séances du programme (celui déjà suivi s'il y en a un), avec muscles et exercices */
/* programme déjà suivi ; propre = écrit par la personne ou son coach (gardé par défaut) ; meme = c’est déjà celui qu’on propose */
 suivi: c => { const r = RTN(); return r ? { nom: r.name, propre: !!(r.perso || r.coach || r.g === 'perso'), meme: !!c && composed(c).name === r.name } : null; },
 apercu: (c, dur, garder = true) => { const garde = garder ? RTN() : null, pr = garde ? { ...garde, dur: dur || garde.dur } : c && { ...composed(c), id: 'apercu', dur: dur || 'full' }; if (!pr) return null;
  return { garde: !!garde, nom: pr.name, jours: pr.days.map((_, i) => { const d = DAY({ ...pr, i }); return { nom: d.n, min: Math.max(1, Math.round(d.est / 60)), muscles: [...new Set(d.ex.flatMap(x => muscles(x.ex)))].map(m => m[0].toUpperCase() + m.slice(1)),
   ex: d.ex.map(x => ({ nom: nm(x.ex), cle: nkey(x.ex), poids: !!x.inc && x.u !== 's', series: x.fin ? `${x.fin} min` : x.d ? x.d : `${x.s} × ${x.lo === x.hi ? x.lo : `${x.lo}-${x.hi}`}${x.u === 's' ? ' s' : ''}` })) }; }) }; },
 enCours: () => { try { return me() ? enCours() : ''; } catch (e) { return ''; } },
 composer, proposer: c => { if (!c) return null; const P = SIMPLE[c.sid], pr = composed(c); return { ...c, plus: P ? P.plus : true, nom: pr.name, sub: P ? P.sub : FORCE[c.key].lvl, jours: pr.days.map(d => plain(d.n)) }; },
 installer: (c, dur) => { if (!c || !me()) return; set({ [`mxr.${me()}`]: { ...composed(c), id: uid(), i: 0, dur: dur || 'full', created: new Date().toISOString() } }); },
 duree: dur => { const r = RTN(); if (r && dur) set({ [`mxr.${me()}`]: { ...r, dur } }); },
 actuel: () => RTN()?.name || '', nomsProg: () => [RTN()?.name, ...progs().map(p => p.name)].filter(Boolean).join(' · '), musLabel: q => musOf(q)?.[0] || '', exAll: () => exAll(), mesEx: () => mesEx(), monEx: n => monEx(n), creerEx: o => creerEx(o), musOf, rest: s => startRest(s), best, lastOf, _advice: x => advice(x), view, objTxt, importSeance, shareSess: k => { const x = allSessions().find(z => z.k === k); if (x && window.PT) shareSess(x); }, zones: zonesOf, after: () => document.querySelectorAll('.mu-lnote textarea').forEach(noteFit), logsOn: d => logs().some(e => e.d === d && !e.imp),
 /* Bilan de la semaine : séances du lundi a au dimanche b, minutes, records (charge max battue) */
 semaine: (a, b) => { const L = logs().filter(e => !e.imp), w = L.filter(e => e.d >= a && e.d <= b), S = new Set(w.map(e => e.kind === 'v' ? e.d + e.t : e.sid || e.d)), recs = [];
  const mx = e => Math.max(+e.kg || 0, ...(e.ks || []).map(Number).filter(Boolean));
  const best = {}; w.forEach(e => { const k = nkey(e.ex), m = mx(e); if (m && (!best[k] || m > best[k].kg)) best[k] = { ex: e.ex, kg: m }; });
  Object.entries(best).forEach(([k, x]) => { const av = Math.max(0, ...L.filter(e => e.d < a && nkey(e.ex) === k).map(mx)); if (av && x.kg > av) recs.push({ ex: x.ex, kg: x.kg, gain: Math.round((x.kg - av) * 10) / 10 }); });
  const min = [...new Set(w.filter(e => e.dur).map(e => (e.sid || e.d + e.t) + '|' + e.dur))].reduce((s, k) => s + +k.split('|')[1], 0) / 60;
  return { n: S.size, min: Math.round(min), recs: recs.sort((x, y) => y.gain - x.gain) }; },
 /* Pour « Ta journée » : séance libre en cours, ou séance du jour du programme (null si rien) */
 today: () => { try { if (!me()) return null; const LL = LIB(); if (LL) return { libre: true, n: 'Séance libre en cours', ex: LL.ex.length }; const r = RTN(); if (!r) return null; const d = DAY(r); return { n: d.n, ex: d.ex.length, min: Math.round(d.est / 60) }; } catch (e) { return null; } },
 /* Total pour le profil : séances notées depuis le début (hors historique importé) */
 total: () => new Set(logs().filter(e => !e.imp).map(e => e.kind === 'v' ? e.d + e.t : e.sid || e.d)).size,
 lastToday: () => { const e = logs().find(x => x.d === today() && !x.imp); return e ? { n: e.nom || e.day || 'Séance', dur: e.dur } : null; },
 /* Raccourci de l'accueil : séance du jour du programme suivi */
 card: () => { try { if (!me()) return ''; const LL = LIB(); if (LL) return `<div class="card tf-today"><div class="grow"><small>Séance libre en cours</small><b>${LL.ex.length} exercice${LL.ex.length > 1 ? 's' : ''}</b><span>${LL.ex.reduce((s, x) => s + x.sets.length, 0)} séries notées</span></div><button class="p" data-mu="golibre">Reprendre</button></div>`; const f = logs().find(e => e.d === today() && !e.imp); if (f) return `<div class="card tf-today"><div class="grow"><small>Aujourd’hui</small><b>Séance faite</b><span>${esc(f.nom || f.day || f.ex)}</span></div><button class="p" data-ux="jmuscu">Voir</button></div>`; const r = RTN(); if (!r) return ''; const d = DAY(r); return `<div class="card tf-today"><div class="grow"><small>Ta séance du jour</small><b>${esc(d.n)}</b><span>${d.ex.length} exercices · ${Math.round(d.est / 60)} min</span></div><button class="p" data-mu="gotoday">Commencer</button></div>`; } catch (e) { return ''; } }
};
/* Champ de la séance guidée : tout sélectionner au toucher pour retaper direct, « OK » ferme le clavier, valeur remise au propre en sortant */
document.addEventListener('focusin', e => { if (e.target.dataset?.gi || e.target.dataset?.li) setTimeout(() => { if (document.activeElement === e.target) e.target.select?.(); }, 0); }); // select() reprend le focus : seulement si le champ l'a encore
document.addEventListener('keydown', e => { if ((e.target.dataset?.gi || e.target.dataset?.li || e.target.dataset?.lq) && e.key === 'Enter') { e.preventDefault(); e.target.blur(); } if (e.target.dataset?.lnm && e.key === 'Enter') { e.preventDefault(); $('[data-mu=lsave]')?.click(); } });
/* Charge de départ d'un programme de force tapée : gardée pour recalculer les autres séances */
document.addEventListener('change', e => { const t = e.target; if (t.dataset?.ri !== 'kg') return; const r = RTN(), x = r && DAY(r).ex[+t.dataset.k], K = num(t.value);
 if (!x?.k || !K) return; const R = refOf(x.ex, r); if (!R || R.k !== x.k || R.day !== r.i) return;
 set({ [`mxr.${me()}`]: { ...r, base: { ...(r.base || {}), [nkey(x.ex)]: { kg: K, at: `${today()}T${hm()}` } } } }); });
document.addEventListener('focusout', e => { const t = e.target; if (!t.dataset?.gi || !GD) return; t.value = t.dataset.gi === 'kg' ? kg(GD.kg) : GD.reps; t.style.width = gw(t.value); });
})();
