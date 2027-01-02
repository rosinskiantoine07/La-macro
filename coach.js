/* Toque & Forme — Mode coach
   Un coach écrit ses programmes (exercices de l'app ou les siens, séances « Seul » ou « Accompagné »),
   les envoie à un élève avec un code, suit ses séances presque en direct, les note et lui répond,
   fixe ses objectifs repas, et peut noter lui-même une séance faite ensemble en salle.
   Tout passe par le serveur (fonctions tf_coach_* dans server/supabase/schema.sql) :
   le coach peut changer le programme (l'élève a la nouvelle version) ou retirer l'accès (il disparaît chez l'élève).
   Protection d'un programme : filigrane au prénom de l'élève et au code, pas de copie ni de partage,
   écran flouté quand l'app passe en arrière-plan. Une capture d'écran ne peut pas être bloquée sur le web ni sur iPhone :
   on ne le promet jamais (« programme protégé »).
   Gardé sur le téléphone de l'élève pour la salle sans réseau : localStorage tf_coach_m (effacé si l'accès est retiré). */
(() => {
'use strict';
const $ = s => document.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
const num = v => { const n = parseFloat(String(v ?? '').replace(/\s/g, '').replace(',', '.')); return isFinite(n) && n >= 0 ? n : 0; };
const kg = n => String(Math.round((+n || 0) * 100) / 100).replace('.', ',');
const p2 = n => String(n).padStart(2, '0');
const ymd = d => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
const today = () => ymd(new Date());
const hm = () => { const d = new Date(); return `${p2(d.getHours())}:${p2(d.getMinutes())}`; };
const uid = () => Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-4);
const MM = () => window.MM;
const toast = m => MM()?.toast?.(m);
const me = () => window.MX?.me?.() || '';
const who = () => window.MX?.who?.() || '';
const api = (f, b) => { const t = MM()?.tf?.coach; if (!t) return Promise.reject(new Error('Le mode coach demande un compte Toque & Forme')); return t(f, b || {}); };
const LS = { get: k => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }, del: k => localStorage.removeItem(k) };
const svg = (p, s = 20) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
const IC = { x: '<path d="M6 6l12 12M18 6 6 18"/>', back: '<path d="M15 5l-7 7 7 7"/>', plus: '<path d="M12 5v14M5 12h14"/>', lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>', ok: '<path d="M5 12l5 5L20 7"/>', play: '<path d="M7 4l13 8-13 8z"/>', share: '<path d="M12 15V4M8 8l4-4 4 4"/><path d="M5 13v6h14v-6"/>', up: '<path d="M12 19V5M6 11l6-6 6 6"/>', del: '<path d="M6 6l12 12M18 6 6 18"/>', msg: '<path d="M4 5h16v11H9l-5 4z"/>', photo: '<path d="M4 8h4l2-3h4l2 3h4v11H4z"/><circle cx="12" cy="13" r="3.4"/>', go: '<path d="M9 5l7 7-7 7"/>', cal: '<rect x="4" y="5" width="16" height="16" rx="3"/><path d="M4 10h16M8 3v4M16 3v4"/>' };
const dfr = iso => new Date(iso).toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' });
const ago = iso => { const m = Math.round((Date.now() - new Date(iso)) / 60000); return m < 1 ? 'à l’instant' : m < 60 ? `il y a ${m} min` : m < 1440 ? `il y a ${Math.round(m / 60)} h` : `il y a ${Math.round(m / 1440)} j`; };
const fmtCode = c => String(c || '').replace(/^(.{4})(.+)$/, '$1-$2');
const RESS = { facile: 'Facile', bien: 'Juste bien', dur: 'Très dur' };
const ZONES = ['Épaule', 'Genou', 'Dos', 'Coude', 'Poignet', 'Hanche', 'Autre'];
const PHRASES = { bien: ['Bravo !', '+2,5 kg la prochaine fois', 'Garde la charge', 'Belle régularité'], revoir: ['Baisse un peu la charge', 'Prends plus de repos', 'Soigne la technique', 'On en parle à la prochaine séance'] };
const NIV = { leger: ['Léger', 'Bilan du lundi seulement'], normal: ['Normal', 'Chaque séance terminée ou manquée'], pousse: ['Poussé', 'Chaque série en direct et le début de séance'] };
const NIVDEF = { leger: { debut: false, serie: false, fin: false, manquee: false, repas: false }, normal: { debut: false, serie: false, fin: true, manquee: true, repas: false }, pousse: { debut: true, serie: true, fin: true, manquee: true, repas: true } };
const ALERTES = [['debut', 'Il commence une séance'], ['serie', 'Chaque série en direct'], ['fin', 'Séance terminée'], ['manquee', 'Séance manquée'], ['repas', 'Repas hors objectif']];
const suiviOf = l => { const s = l?.suivi || {}, n = NIV[s.niveau] ? s.niveau : 'normal'; return { niveau: n, ...NIVDEF[n], ...Object.fromEntries(ALERTES.map(([k]) => [k, k in s ? !!s[k] : NIVDEF[n][k]])) }; };

/* ---------- Exercices (liste de l'app + ceux du coach) ---------- */
const exAll = () => window.MU?.exAll?.() || ['Développé couché', 'Squat', 'Soulevé de terre', 'Développé militaire', 'Rowing barre', 'Tractions', 'Dips'];
const exSearch = q => { const n = norm(q); if (!n) return exAll().slice(0, 30); const mus = window.MU?.musOf?.(q); const L = exAll(); return L.filter(x => norm(x).includes(n) || (mus && mus[2].test(norm(x)))).slice(0, 40); };
const e1rm = (k, r) => !k || !r ? 0 : r <= 1 ? k : Math.round(k * (1 + r / 30) * 2) / 2;
const rnd = x => Math.round(x / 2.5) * 2.5;
/* Charge proposée à l'élève : % de son max estimé si le coach l'a demandé, sinon sa dernière perf sur l'exercice */
function kgPour(x) {
 const b = window.MU?.best?.(x.ex) || 0, l = window.MU?.lastOf?.(x.ex);
 if (x.pct && b) return rnd(b * x.pct / 100);
 return l?.kg || '';
}

/* ---------- Données ---------- */
let T = null, TT = 0;                 // tableau du coach (programmes, élèves, événements)
let M = LS.get('tf_coach_m') || [];   // élève : mes coachs (gardé pour la salle sans réseau)
const isCoach = () => !!LS.get('tf_coach_on');
async function loadT(force) {
 if (!force && T && Date.now() - TT < 20000) return T;
 T = await api('tableau', { p_since: null }); TT = Date.now(); LS.set('tf_coach_on', 1); return T;
}
async function loadM() {
 try { const r = await api('mes_coachs'); const avant = new Set(M.map(l => l.id)); M = r || []; LS.set('tf_coach_m', M); await loadRv(); importSalle(); if ([...avant].some(i => !M.some(l => l.id === i))) toast('Un coach a retiré ton accès : son programme a été enlevé'); MM()?.rerender?.(); } catch (e) {}
 return M;
}
const progOf = id => T?.progs?.find(p => p.id === id);
const evOf = lien => (T?.events || []).filter(e => e.lien === lien);
const lienOf = id => T?.liens?.find(l => l.id === id);
const coachNom = () => LS.get('tf_coach_nom') || who() || 'Ton coach';

/* Séances notées par le coach en salle : elles arrivent dans l'historique de l'élève (une seule fois) */
function importSalle() {
 const p = me(); if (!p || !MM()?.setMany) return; const ml = MM().S?.mxml?.[p] || {}, ops = {};
 M.forEach(l => (l.events || []).filter(e => e.kind === 'seance' && e.role === 'coach').forEach(e => {
  if (Object.keys(ml).some(k => k.startsWith('c' + e.id + 'x'))) return;
  const d = e.data || {}; (d.ex || []).forEach((x, i) => { const S2 = (x.sets || []).filter(s => s.r); if (!S2.length) return; const b = S2.reduce((m, s) => e1rm(s.kg, s.r) > e1rm(m.kg, m.r) ? s : m, S2[0]);
   ops[`mxml.${p}.c${e.id}x${i}`] = { d: d.d || e.created_at.slice(0, 10), t: d.t || '12:00', ex: x.ex, kg: b.kg || 0, reps: b.r, rs: S2.map(s => s.r), ks: S2.map(s => s.kg || 0), sets: S2.length, day: d.jour || 'Séance avec ton coach', nom: d.jour || '', sid: 'c' + e.id, o: i, coach: l.coach, ...(x.note ? { note: String(x.note).slice(0, 300) } : {}) }; });
 }));
 if (Object.keys(ops).length) { MM().setMany(ops); toast('Séance notée par ton coach ajoutée à ton historique'); }
}

/* ---------- Fenêtre plein écran ---------- */
let NAV = [], ST = {}, POLL = null;
function shell(html, prot) {
 let o = $('#co'); if (!o) { document.body.insertAdjacentHTML('beforeend', '<div id="co" class="co-ov" role="dialog" aria-modal="true" aria-label="Coach"><div class="co-p"></div></div>'); o = $('#co'); }
 o.classList.toggle('co-prot', !!prot); o.querySelector('.co-p').innerHTML = html + (prot ? filigrane(prot) : '');
 document.body.style.overflow = 'hidden';
 if (prot) window.NATIVE?.secure?.(true);
}
const filigrane = t => `<div class="co-wm" aria-hidden="true">${Array.from({ length: 9 }, () => `<span>${esc(t)} · ${esc(t)} · ${esc(t)}</span>`).join('')}</div>`;
function go(scr, o = {}) { NAV.push({ scr, o }); draw(); }
function back() { NAV.pop(); if (!NAV.length) return fermer(); draw(); }
function fermer() { NAV = []; clearInterval(POLL); POLL = null; $('#co')?.remove(); document.body.style.overflow = ''; window.NATIVE?.secure?.(false); MM()?.rerender?.(); }
const head = (t, sub, act, grand) => `<div class="co-hd${grand ? ' co-grand' : ''}"><button class="co-ic" data-co="back" aria-label="${NAV.length > 1 ? 'Retour' : 'Fermer'}">${svg(NAV.length > 1 ? IC.back : IC.x)}</button><div class="grow"><h2>${esc(t)}</h2>${sub ? `<p class="mut">${esc(sub)}</p>` : ''}</div>${act || ''}</div>`;
const tg = (on, k, lab, sub) => `<button class="pt-row" data-co="tg" data-k="${esc(k)}" role="switch" aria-checked="${!!on}"><span class="grow">${esc(lab)}${sub ? `<small class="mut">${esc(sub)}</small>` : ''}</span><span class="pt-tg${on ? ' on' : ''}" aria-hidden="true"></span></button>`;
const busy = t => `<p class="mut co-busy" role="status">${esc(t || 'Chargement…')}</p>`;
const oops = e => `<div class="card"><p>${esc(/réseau|fetch|Failed/i.test(e?.message || '') ? 'Pas de réseau : réessaie dans un instant.' : e?.message || 'Erreur')}</p><button class="big" data-co="retry">Réessayer</button></div>`;

async function draw() {
 const cur = NAV.at(-1); if (!cur) return; const { scr, o } = cur;
 clearInterval(POLL); POLL = null;
 try { await (SCR[scr] || SCR.home)(o); } catch (e) { shell(head('Coach') + oops(e)); }
 if (cur !== draw.vu) { draw.vu = cur; const ov = $('#co'); if (ov) ov.scrollTop = 0; }
 setTimeout(() => $('#co .co-p input:not([type=hidden]), #co .co-p button')?.focus?.({ preventScroll: true }), 30);
}

/* ================= Coach ================= */
const SCR = {};
const TEINTES = ['#B4593A', '#4A6FA5', '#8A6BB0', '#2F8264', '#8F6716'];
const rond = (nom, i) => `<span class="co-pav" style="background:${TEINTES[i % TEINTES.length]}" aria-hidden="true">${esc((nom || 'É')[0].toUpperCase())}</span>`;
const duree = id => { const d = [...evOf(id)].reverse().find(e => e.kind === 'debut'); return d ? Math.max(1, Math.round((Date.now() - new Date(d.created_at)) / 60000)) : 0; };
function heroLive(L) {
 const l = L.find(x => live(x.id)); if (!l) return '';
 const e = live(l.id), d = e.data || {}, serie = e.kind === 'serie';
 return `<div class="co-hero"><small><i aria-hidden="true"></i>En direct</small><b>${esc(l.nom || 'Élève')} est en séance</b><span>${esc(d.jour || '')}${serie ? ` · série ${esc(d.n)}` : ''}</span>
  <div class="co-hset">${serie ? `<div><small>${esc(d.ex)}</small><b>${d.kg ? kg(d.kg) + ' kg × ' : ''}${esc(d.r)}</b></div>` : ''}${duree(l.id) ? `<div><small>Durée</small><b>${duree(l.id)} min</b></div>` : ''}</div><button data-co="eleve" data-id="${l.id}">Suivre la séance</button></div>`;
}
/* Petit guide au premier passage en mode coach : tout sur un écran */
const TUTO = [
 ['plus', 'Crée un programme', 'Des séances, des exercices, ta consigne et ta vidéo.'],
 ['share', 'Donne son code à ton élève', 'Il le tape dans « J’ai un code coach » et apparaît chez toi.'],
 ['msg', 'Suis-le et écris-lui', 'Ses séances, vos messages et les photos qu’il choisit d’envoyer (majeurs uniquement).']
];
const tutoVu = () => { try { return !!localStorage.getItem('tf_coach_tuto'); } catch { return true; } };
const tutoDraw = () => shell(`${head('Bienvenue, coach', 'Tout tient en trois gestes', '', true)}
 <div class="card co-tu">${TUTO.map(([ic, t, x]) => `<div class="co-tu-l"><span class="co-tu-n" aria-hidden="true">${svg(IC[ic], 22)}</span><span class="grow"><b>${t}</b><small class="mut">${x}</small></span></div>`).join('')}</div>
 <button class="p big" data-co="tufin">C’est parti</button>`);
/* Messagerie : une conversation par élève, avec son dernier message (« À répondre » quand il vient de l'élève) */
function apercu(c) {
 if (!c) return ['Ouvrir la conversation', false];
 if (!c.actif) return ['Pas encore activée par ton élève', false];
 const m = c.msgs.at(-1); if (!m) return ['Aucun message', false];
 const t = m.texte || (m.photo ? 'Photo' : '');
 return [m.moi ? `Toi : ${t}` : `À répondre : ${t}`, !m.moi];
}
const boite = (L, F) => `<div class="co-sec co-boite"><h3>Messagerie</h3>${L.length || F.length ? `<div class="card co-bil">${L.map((l, i) => { const [t, neuf] = apercu(ST.ap?.[l.id]); return `<button class="co-li" data-co="chat" data-id="${l.id}">${rond(l.nom, i)}<span class="grow"><b>${esc(l.nom || 'Élève')}</b><small class="co-ap ${neuf ? 'co-warn' : 'mut'}" data-ap="${l.id}">${esc(t)}</small></span>${svg(IC.msg, 18)}</button>`; }).join('')}${F.map((f, i) => `<button class="co-li" data-co="invit" data-id="${f.id}">${rond(f.nom, i + L.length)}<span class="grow"><b>${esc(f.nom)}</b><small class="co-ap mut">${f.code ? 'S’ouvre quand le code est entré dans l’app' : 'À inviter pour pouvoir écrire'}</small></span>${svg(IC.go, 18)}</button>`).join('')}</div>` : '<p class="mut">La conversation avec chaque élève apparaîtra ici.</p>'}</div>`;
async function apercus(L) {
 await Promise.all(L.map(async l => { const c = await api('msg_liste', { p_lien: l.id }).catch(() => null); if (!c?.msgs) return;
  (ST.ap = ST.ap || {})[l.id] = c; const el = $(`#co [data-ap="${l.id}"]`); if (!el) return; const [t, neuf] = apercu(c); el.textContent = t; el.className = `co-ap ${neuf ? 'co-warn' : 'mut'}`; }));
}
SCR.home = async () => {
 if (!tutoVu()) return tutoDraw();
 if (!T) shell(head('Mode coach') + busy());
 let panne = null;
 const [t, of] = await Promise.all([loadT(true).catch(e => { panne = e; return (T = T || { progs: [], liens: [], events: [] }); }), api('offre').catch(() => null), loadFiches(), loadRdv()]);
 const L = t.liens.filter(l => l.eleve), F = (ST.fiches || []).filter(f => !f.rejoint), C = t.liens.filter(l => !l.eleve && !F.some(f => f.lien === l.id));
 // limites de la formule : affichées seulement quand le serveur les applique
 const quota = !of?.applique ? '' : !of.max ? '<div class="co-todo"><b>Ton offre coach est arrêtée</b><span>Tu ne peux plus modifier. Tes élèves gardent leur programme 30 jours après la fin.</span></div>'
  : of.max < 1000 ? `<p class="mut">${of.eleves} élève${of.eleves > 1 ? 's' : ''} sur ${of.max} dans ta formule</p>` : '';
 const bil = L.map(bilan), nb = bil.reduce((a, b) => a + b.n, 0);
 const pls = (n, m) => `${n} ${m}${n > 1 ? 's' : ''}`, todo = bil.filter(b => b.todo), nbp = p => (p.data?.jours || []).length, nbe = p => L.filter(l => l.prog === p.id).length;
 const ajout = `<button class="p big co-add" data-co="addeleve">${svg(IC.plus, 20)}<span>Ajouter un élève</span></button>${window.CI ? '<button class="big" data-ci="open">Importer mes élèves et programmes</button>' : ''}`;
 shell(`${head('Mode coach', L.length ? `${pls(L.length, 'élève')} · ${pls(nb, 'séance')} sur 7 jours` : coachNom() ? `Bonjour ${coachNom()}` : 'Tes élèves, tes programmes', '', true)}
 ${panne ? oops(panne) : ''}
 ${quota}
 ${heroLive(L)}
 ${demandesBloc()}
 ${todo.length ? `<div class="card co-prio"><b>À faire en priorité</b>${todo.map(b => `<button class="co-li" data-co="eleve" data-id="${b.l.id}"><span class="grow">${esc(b.todo)}</span>${svg(IC.go, 18)}</button>`).join('')}</div>` : ''}
 ${boite(L, F)}
 ${agendaBloc()}
 ${window.AN?.dispo() ? `<button class="big" data-an="moi">Être trouvé par des personnes près de chez moi</button>` : ''}
 <div class="co-sec"><h3>Mes élèves</h3>${L.length ? `<div class="card co-bil">${bil.map((b, i) => `<button class="co-li" data-co="eleve" data-id="${b.l.id}">${rond(b.l.nom, i)}<span class="grow"><b>${esc(b.l.nom || 'Élève')}${live(b.l.id) ? ' <em class="co-live">En séance</em>' : ''}</b><small class="${b.alerte ? 'co-warn' : 'mut'}">${esc(b.txt)}</small><span class="co-bar" aria-hidden="true"><i style="width:${Math.min(100, Math.round(100 * b.n / b.prev))}%"></i></span></span><span class="co-n">${b.n} / ${b.prev}</span></button>`).join('')}</div>${ajout}`
   : `<div class="card co-vide"><b>Pas encore d’élève</b><p class="mut">${ST.fiches ? 'Ajoute-le avec son nom. Tu pourras l’inviter et lui donner un programme ensuite.' : 'Donne-lui le code d’un programme : il apparaît ici avec ses séances.'}</p>${ajout}</div>`}
  ${F.length ? `<div class="card co-bil">${F.map((f, i) => `<button class="co-li" data-co="client" data-id="${f.id}">${rond(f.nom, i + L.length)}<span class="grow"><b>${esc(f.nom)}</b><small class="mut">${f.code ? 'Invité, pas encore dans l’app' : 'Pas encore dans l’app'}</small></span>${svg(IC.go, 18)}</button>`).join('')}</div>` : ''}
 ${C.length ? `<details class="co-det"><summary>Codes pas encore utilisés (${C.length})</summary>${C.map(l => `<div class="pt-li"><span class="grow"><b>${fmtCode(l.code)}</b><small>${esc(progOf(l.prog)?.data?.nom || '')}${l.opts?.un === false ? ' · plusieurs élèves' : ''}</small></span><button data-co="revoq" data-id="${l.id}">Retirer</button></div>`).join('')}</details>` : ''}</div>
 <div class="co-sec"><div class="row co-sh"><h3 class="grow">Mes programmes</h3>${window.CI ? '<button class="co-new" data-ci="open">Importer</button>' : ''}<button class="co-new" data-co="newprog" aria-label="Nouveau programme">${svg(IC.plus, 18)}<span>Nouveau</span></button></div>${t.progs.length ? `<div class="card co-bil">${t.progs.map(p => `<button class="co-li" data-co="prog" data-id="${p.id}"><span class="grow"><b>${esc(p.data?.nom || 'Programme')}</b><small class="mut">${pls(nbp(p), 'séance')} · ${pls(nbe(p), 'élève')}</small></span>${svg(IC.go, 18)}</button>`).join('')}</div>` : '<p class="mut">Aucun programme pour l’instant.</p>'}</div>
 <details class="co-det co-regl"><summary>Réglages coach</summary><label class="co-f">Ton nom de coach (vu par tes élèves)<input data-cf="nom" value="${esc(coachNom())}" maxlength="40" autocomplete="name"></label>
 <p class="mut pt-fine">Les alertes arrivent dans l’app quand elle est ouverte. Les notifications sur l’écran verrouillé viendront avec la version App Store.</p><button class="co-link" data-co="turevoir">Revoir le guide</button></details>`);
 apercus(L);
};
/* Envoyer un programme à un nouvel élève : on choisit lequel, puis on lui donne son code */
SCR.choisir = async () => shell(`${head('Ajouter un élève', 'Quel programme veux-tu lui donner ?')}${(T?.progs || []).map(p => `<button class="card co-el" data-co="share" data-id="${p.id}"><b>${esc(p.data?.nom || 'Programme')}</b><small class="mut">${(p.data?.jours || []).length} séance${(p.data?.jours || []).length > 1 ? 's' : ''}</small></button>`).join('')}`);

/* ---------- Agenda : les rendez-vous du coach, chacun rattaché à une personne (visible par lui seul) ---------- */
async function loadRdv() {
 const [R0, D] = await Promise.all([api('rdv_liste').catch(() => null), api('demandes').catch(() => null)]);
 ST.dem = Array.isArray(D) ? D : null; ST.rdv = Array.isArray(R0) ? R0 : null;
 if (ST.rdv) {
  // un rendez-vous à venir qui disparaît sans que ce soit toi : l'élève l'a annulé
  const parti = (LS.get('tf_coach_ag') || []).filter(r => r.lien && !fini(r) && !ST.rdv.some(x => x.id === r.id));
  if (parti.length) toast(`Rendez-vous annulé : ${parti[0].nom}, ${jourCourt(parti[0].jour).toLowerCase()} à ${parti[0].heure}`);
  LS.set('tf_coach_ag', ST.rdv); planifier();
 }
 return ST.rdv;
}
/* Demandes de créneaux faites par les élèves : à accepter ou refuser */
const demandesBloc = () => ST.dem?.length ? `<div class="co-sec co-dem"><h3>Demandes de rendez-vous</h3>${ST.dem.map(r => `<div class="card co-dm"><b>${esc(nomRdv(r))}</b><span>${esc(jourCourt(r.jour))} à ${esc(r.heure)} · ${durTxt(r.duree)}</span><div class="bar"><button class="p" data-co="demok" data-id="${r.id}">Accepter</button><button data-co="demnon" data-id="${r.id}">Refuser</button></div></div>`).join('')}</div>` : '';
/* Élève : ses rendez-vous à lui (le serveur ne lui envoie ni ceux des autres ni la note du coach) */
let RV = LS.get('tf_coach_rv') || [], RS = LS.get('tf_coach_rs') || { ouverts: [], demandes: [] };
const mesRdv = lien => RV.filter(r => !fini(r) && M.some(l => l.id === r.lien) && (!lien || r.lien === lien));
async function loadRv() {
 const [L, Q] = await Promise.all([api('rdv_mes').catch(() => null), api('resa_mes').catch(() => null)]); if (!Array.isArray(L)) return;
 const attente = new Set(RS.demandes.filter(d => d.statut === 'demande').map(d => d.id)), refus = [];
 if (Q?.demandes) { refus.push(...Q.demandes.filter(d => d.statut === 'refuse' && attente.has(d.id))); RS = Q; LS.set('tf_coach_rs', Q); }
 const accepte = L.filter(r => attente.has(r.id));
 const avant = new Map(RV.map(r => [r.id, r])), neuf = L.filter(r => !fini(r) && !avant.has(r.id) && !attente.has(r.id)), bouge = L.filter(r => { const a = avant.get(r.id); return a && !fini(r) && (a.jour !== r.jour || a.heure !== r.heure || a.lieu !== r.lieu); }),
  annule = RV.filter(r => !fini(r) && M.some(l => l.id === r.lien) && !L.some(x => x.id === r.id));
 RV = L; LS.set('tf_coach_rv', L); planifier();
 const quand = r => `${jourCourt(r.jour).toLowerCase()} à ${r.heure}`;
 const m = [...accepte.slice(0, 1).map(r => `${r.coach} a accepté : ${quand(r)}`), ...refus.slice(0, 1).map(r => `${r.coach} ne peut pas ${quand(r)} : choisis un autre créneau`), ...neuf.slice(0, 1).map(r => `Nouveau rendez-vous avec ${r.coach} : ${quand(r)}`), ...bouge.slice(0, 1).map(r => `Rendez-vous modifié par ${r.coach} : ${quand(r)}`), ...annule.slice(0, 1).map(r => `Rendez-vous annulé : ${quand(r)}`)];
 if (m.length) { toast(m.join(' · ')); MM()?.rerender?.(); }
}
/* App iPhone : notifications la veille à 18 h et une heure avant, pour l'élève comme pour le coach */
function planifier() {
 if (!window.NATIVE?.rdv) return;
 const L = [...mesRdv().map(r => ({ r, avec: r.coach })), ...(isCoach() ? (LS.get('tf_coach_ag') || []).filter(r => !fini(r)).map(r => ({ r, avec: r.nom })) : [])];
 const N = L.flatMap(({ r, avec }) => { const d = new Date(`${r.jour}T${r.heure}`), veille = new Date(d); veille.setDate(veille.getDate() - 1); veille.setHours(18, 0, 0, 0);
  return [{ at: +veille, body: `Demain à ${r.heure} : rendez-vous avec ${avec}` }, { at: +d - 36e5, body: `Dans 1 heure : rendez-vous avec ${avec}${r.lieu ? ` (${r.lieu})` : ''}` }]; })
  .filter(n => n.at > Date.now()).sort((a, b) => a.at - b.at).slice(0, 40).map((n, i) => ({ ...n, id: 7400 + i }));
 window.NATIVE.rdv(N);
}
/* Fichier calendrier : l'agenda du téléphone sonne alors même app fermée (la veille et une heure avant) */
function versCalendrier(r, avec) {
 const t = d => `${d.getFullYear()}${p2(d.getMonth() + 1)}${p2(d.getDate())}T${p2(d.getHours())}${p2(d.getMinutes())}00`, x = s => String(s || '').replace(/[\\;,]/g, '\\$&').replace(/\r?\n/g, ' ');
 const d = new Date(`${r.jour}T${r.heure}`), titre = x(`Rendez-vous avec ${avec}`);
 const alarme = q => ['BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${titre}`, `TRIGGER:${q}`, 'END:VALARM'];
 const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Toque & Forme//Agenda//FR', 'BEGIN:VEVENT', `UID:${r.id}@toque-forme`, `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d+/g, '')}`,
  `DTSTART:${t(d)}`, `DTEND:${t(new Date(+d + r.duree * 6e4))}`, `SUMMARY:${titre}`, ...(r.lieu ? [`LOCATION:${x(r.lieu)}`] : []), ...alarme('-P1D'), ...alarme('-PT1H'), 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
 const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar;charset=utf-8' })); a.download = 'rendez-vous.ics'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
/* ---------- Notifications push : le téléphone prévient même app fermée (l'app iPhone App Store a ses propres rappels) ---------- */
let CLE = null;
const pushPossible = () => !window.NATIVE && !!MM()?.tf?.push && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
const iphone = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const pushActif = () => pushPossible() && Notification.permission === 'granted' && !!LS.get('tf_push');
async function cle() { if (!CLE) CLE = (await (await fetch(MM().tf.fnUrl('push'))).json()).cle || null; if (!CLE) throw new Error('Les notifications ne sont pas disponibles pour le moment'); return CLE; }
const octets = b => Uint8Array.from(atob(b.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const b64 = a => btoa(String.fromCharCode(...new Uint8Array(a))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
async function abonner() {
 const k = octets(await cle()), reg = await navigator.serviceWorker.ready;
 let s = await reg.pushManager.getSubscription();
 if (s?.options?.applicationServerKey && b64(s.options.applicationServerKey) !== b64(k)) { await s.unsubscribe(); s = null; }
 s = s || await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: k });
 await MM().tf.push('abonner', { p_endpoint: s.endpoint, p_p256dh: b64(s.getKey('p256dh')), p_auth: b64(s.getKey('auth')) });
 LS.set('tf_push', s.endpoint);
}
async function desabonner() {
 const s = await (await navigator.serviceWorker.ready).pushManager.getSubscription();
 LS.del('tf_push'); if (s) { await MM().tf.push('retirer', { p_endpoint: s.endpoint }).catch(() => {}); await s.unsubscribe(); }
}
function blocNotif() {
 if (window.NATIVE || !MM()?.tf?.push) return '';
 if (!pushPossible()) return iphone() ? '<p class="mut pt-fine co-notif">Pour recevoir des notifications sur iPhone : ajoute l’app à l’écran d’accueil (Partager, puis « Sur l’écran d’accueil ») et ouvre-la depuis son icône.</p>' : '';
 if (pushActif()) return '<p class="mut pt-fine co-notif">Notifications activées sur ce téléphone. <button class="co-link" data-co="notifoff">Désactiver</button></p>';
 if (Notification.permission === 'denied') return '<p class="mut pt-fine co-notif">Les notifications sont bloquées : autorise-les pour Toque & Forme dans les réglages du téléphone.</p>';
 cle().catch(() => {});
 return '<button class="big co-notif" data-co="notifon">Activer les notifications</button>';
}
const btnCal = (r, cls = 'big') => `<button class="${cls}" data-co="ics" data-id="${r.id}">Ajouter à mon calendrier</button>`;
const annulable = r => new Date(`${r.jour}T${r.heure}`) - Date.now() >= 864e5;
const rdvEleve = r => `<div class="co-rv"><b>${esc(jourCourt(r.jour))} à ${esc(r.heure)}</b><small class="mut">${[durTxt(r.duree), r.lieu].filter(Boolean).map(esc).join(' · ')}</small>${btnCal(r, 'co-link')}${annulable(r) ? `<button class="co-link co-red" data-co="resano" data-id="${r.id}">Annuler ce rendez-vous</button>` : `<small class="mut">Moins de 24 h avant : pour annuler, préviens ${esc(r.coach)}.</small>`}</div>`;
/* Élève : demandes en attente ou refusées, et le bouton pour choisir un créneau libre */
const demEleve = lien => RS.demandes.filter(d => d.lien === lien && !fini(d)).map(d => d.statut === 'demande'
 ? `<div class="co-rv co-att"><b>${esc(jourCourt(d.jour))} à ${esc(d.heure)}</b><small class="mut">En attente de la réponse de ${esc(d.coach)}</small><button class="co-link co-red" data-co="resano" data-id="${d.id}">Retirer ma demande</button></div>`
 : `<div class="co-rv co-ref"><b>${esc(jourCourt(d.jour))} à ${esc(d.heure)}</b><small class="co-warn">Refusé par ${esc(d.coach)} : choisis un autre créneau</small></div>`).join('');
const btnResa = (lien, cls = 'big') => RS.ouverts.includes(lien) ? `<button class="${cls}" data-co="resa" data-id="${lien}">Réserver un créneau</button>` : '';
SCR.resa = async o => {
 const l = M.find(z => z.id === o.id); if (!l) return back();
 if (!ST.cr || ST.cr.lien !== l.id) { shell(head('Réserver un créneau') + busy()); ST.cr = { lien: l.id, ...await api('creneaux', { p_lien: l.id }) }; }
 const C = ST.cr, jours = [...new Set(C.creneaux.map(c => c.jour))];
 shell(`${head('Réserver un créneau', `Avec ${l.coach} · ${durTxt(C.duree)}${C.lieu ? ` · ${C.lieu}` : ''}`)}
 ${jours.length ? jours.map(j => `<div class="co-sec co-libre"><h3>${esc(jourLong(j))}</h3><div class="co-slots">${C.creneaux.filter(c => c.jour === j).map(c => `<button data-co="prendre" data-id="${l.id}" data-j="${c.jour}" data-h="${c.heure}" aria-label="${esc(jourLong(j))} à ${c.heure}">${c.heure}</button>`).join('')}</div></div>`).join('') : `<div class="card"><p class="mut">Aucun créneau libre dans les 3 prochaines semaines. Écris à ${esc(l.coach)}.</p></div>`}
 <p class="mut pt-fine">${esc(l.coach)} accepte ou refuse ta demande. Tu peux annuler jusqu’à 24 h avant.</p>`);
};
/* Coach : ses disponibilités, semaine type */
const JOURS = [[1, 'Lundi'], [2, 'Mardi'], [3, 'Mercredi'], [4, 'Jeudi'], [5, 'Vendredi'], [6, 'Samedi'], [0, 'Dimanche']];
SCR.dispo = async o => {
 if (!ST.dp || ST.dp.o !== o) { shell(head('Mes disponibilités') + busy()); const d = await api('dispo_get'); ST.dp = { o, ...d, plages: d.plages.length ? d.plages : [{ j: 2, de: '17:00', a: '20:00' }] }; }
 const d = ST.dp;
 shell(`${head('Mes disponibilités', 'Les élèves ne voient aucun nom')}
 <div class="pt-box">${tg(d.actif, 'dispo', 'Mes élèves peuvent réserver')}</div>
 ${d.plages.map((p, k) => `<div class="card co-pl"><div class="row"><label class="co-f grow">Jour<select data-dp="j" data-k="${k}">${JOURS.map(([v, n]) => `<option value="${v}"${+p.j === v ? ' selected' : ''}>${n}</option>`).join('')}</select></label><button class="co-ic sm" data-co="dpdel" data-k="${k}" aria-label="Retirer cette plage">${svg(IC.del, 18)}</button></div><div class="co-2"><label class="co-f">De<input type="time" data-dp="de" data-k="${k}" value="${esc(p.de)}" step="900"></label><label class="co-f">À<input type="time" data-dp="a" data-k="${k}" value="${esc(p.a)}" step="900"></label></div></div>`).join('')}
 <button class="big co-add" data-co="dpadd">${svg(IC.plus, 20)}<span>Ajouter une plage</span></button>
 <label class="co-f">Durée d’une séance<select data-dp="duree">${[...new Set([...DUREES, +d.duree])].sort((a, b) => a - b).map(m => `<option value="${m}"${m === +d.duree ? ' selected' : ''}>${durTxt(m)}</option>`).join('')}</select></label>
 <label class="co-f">Lieu<input data-dp="lieu" value="${esc(d.lieu)}" maxlength="80" placeholder="Salle, parc, visio…"></label>
 <p class="mut pt-fine">Les créneaux sont proposés sur 3 semaines, au moins 24 h à l’avance. Un rendez-vous de ton agenda bloque l’heure : pour un congé, ajoutes-en un.</p>
 <button class="p big" data-co="dpsave">Enregistrer</button>`);
};
const jourDe = s => new Date(s + 'T12:00');
const jourLong = s => { const d = jourDe(s).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }); return d[0].toUpperCase() + d.slice(1); };
const jourCourt = s => s === today() ? 'Aujourd’hui' : s === ymd(new Date(Date.now() + 864e5)) ? 'Demain' : dfr(s + 'T12:00');
const minutes = h => +h.slice(0, 2) * 60 + +h.slice(3, 5);
const fini = r => r.jour < today() || (r.jour === today() && minutes(r.heure) + r.duree <= minutes(hm()));
const nomRdv = r => (r.lien && lienOf(r.lien)?.nom) || r.nom;
const DUREES = [30, 45, 60, 90, 120];
const durTxt = m => m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ' ' + p2(m % 60) : ''}`;
const rdvLigne = (r, avecJour, sansNom) => `<button class="co-li co-rdv" data-co="rdv" data-id="${r.id}"><span class="co-h">${esc(r.heure)}</span><span class="grow"><b>${esc(sansNom ? jourCourt(r.jour) : nomRdv(r))}</b><small class="mut">${[avecJour && !sansNom ? jourCourt(r.jour) : '', durTxt(r.duree), r.lieu].filter(Boolean).map(esc).join(' · ')}</small></span>${svg(IC.go, 18)}</button>`;
const rdvNouveau = (attr, cls = 'p big co-add') => `<button class="${cls}" data-co="rdvnew" ${attr || ''}>${svg(IC.plus, 20)}<span>Nouveau rendez-vous</span></button>`;
function agendaBloc() {
 if (!ST.rdv) return '';
 const L = ST.rdv.filter(r => !fini(r)).slice(0, 3);
 return `<div class="co-sec co-ag"><div class="row co-sh"><h3 class="grow">Mon agenda</h3><button class="co-new" data-co="agenda">${svg(IC.cal, 18)}<span>Calendrier</span></button></div>${L.length ? `<div class="card co-bil">${L.map(r => rdvLigne(r, true)).join('')}</div>` : '<p class="mut">Aucun rendez-vous à venir.</p>'}${rdvNouveau('', 'big co-add')}${ST.dem ? '<button class="big" data-co="dispo">Mes disponibilités</button>' : ''}${blocNotif()}</div>`;
}
const rdvDe = l => { if (!ST.rdv) return ''; const L = ST.rdv.filter(r => r.lien === l.id && !fini(r)).slice(0, 4);
 return `<div class="card co-dos"><b>Ses rendez-vous</b>${L.length ? `<div class="co-bil">${L.map(r => rdvLigne(r, false, true)).join('')}</div>` : '<p class="mut">Aucun rendez-vous prévu.</p>'}${rdvNouveau(`data-qui="l:${l.id}"`, 'big co-add')}</div>`; };
SCR.agenda = async () => {
 if (ST.rdv === undefined) await loadRdv();
 if (!ST.rdv) return shell(head('Mon agenda') + oops(new Error('L’agenda n’est pas disponible pour le moment.')));
 const sel = ST.cj = ST.cj || today(), mois = ST.cm = ST.cm || sel.slice(0, 7), [y, m] = mois.split('-').map(Number);
 const vide = (new Date(y, m - 1, 1).getDay() + 6) % 7, nbj = new Date(y, m, 0).getDate(), titre = new Date(y, m - 1, 1).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
 const cases = Array.from({ length: nbj }, (_, i) => { const d = `${mois}-${p2(i + 1)}`, n = ST.rdv.filter(r => r.jour === d).length;
  return `<button class="co-cj${d === sel ? ' on' : ''}${d === today() ? ' auj' : ''}" data-co="calj" data-v="${d}" aria-pressed="${d === sel}" aria-label="${esc(jourLong(d))}${n ? `, ${n} rendez-vous` : ''}">${i + 1}<i aria-hidden="true">${'<u></u>'.repeat(Math.min(n, 3))}</i></button>`; });
 const J = ST.rdv.filter(r => r.jour === sel);
 shell(`${head('Mon agenda', 'Chaque élève ne voit que ses rendez-vous')}
 ${demandesBloc()}
 <div class="card co-cal"><div class="row"><button class="co-ic sm" data-co="calm" data-v="-1" aria-label="Mois précédent">${svg(IC.back, 18)}</button><b class="grow" aria-live="polite">${esc(titre[0].toUpperCase() + titre.slice(1))}</b><button class="co-ic sm" data-co="calm" data-v="1" aria-label="Mois suivant">${svg(IC.go, 18)}</button></div>
 <div class="co-cg">${['L', 'M', 'M', 'J', 'V', 'S', 'D'].map(x => `<span aria-hidden="true">${x}</span>`).join('')}${'<span></span>'.repeat(vide)}${cases.join('')}</div></div>
 <div class="co-sec"><h3>${esc(jourLong(sel))}</h3>${J.length ? `<div class="card co-bil">${J.map(r => rdvLigne(r)).join('')}</div>` : '<p class="mut">Rien de prévu ce jour-là.</p>'}${rdvNouveau()}${ST.dem ? '<button class="big" data-co="dispo">Mes disponibilités</button>' : ''}${blocNotif()}</div>`);
};
/* Personnes à qui rattacher un rendez-vous : les élèves dans l'app, les fiches sans l'app, ou un nom tapé */
const quiListe = () => [...(T?.liens || []).filter(l => l.eleve).map(l => ['l:' + l.id, l.nom || 'Élève']), ...(ST.fiches || []).filter(f => !f.rejoint).map(f => ['f:' + f.id, f.nom])];
SCR.rdv = async o => {
 if (!T) await loadT(true); if (ST.fiches === undefined) await loadFiches(); if (ST.rdv === undefined) await loadRdv();
 const r = o.id ? (ST.rdv || []).find(x => x.id === o.id) : null; if (o.id && !r) return back();
 const Q = quiListe();
 if (!ST.rd || ST.rd.o !== o) { const q = r ? (r.fiche && Q.some(x => x[0] === 'f:' + r.fiche) ? 'f:' + r.fiche : r.lien ? 'l:' + r.lien : r.fiche ? 'f:' + r.fiche : 'x') : o.qui || (Q.length ? '' : 'x'), connu = q === 'x' || !q || Q.some(x => x[0] === q);
  ST.rd = { o, qui: connu ? q : 'x', nom: r?.nom || '', jour: r?.jour || o.jour || today(), heure: r?.heure || '', duree: r?.duree || 60, lieu: r?.lieu || '', note: r?.note || '' }; }
 const d = ST.rd;
 shell(`${head(r ? 'Rendez-vous' : 'Nouveau rendez-vous', r ? jourLong(r.jour) : '')}
 ${Q.length ? `<label class="co-f">Avec qui<select data-cf="rd-qui">${d.qui ? '' : '<option value="" selected disabled>Choisis l’élève</option>'}${Q.map(([v, n]) => `<option value="${v}"${v === d.qui ? ' selected' : ''}>${esc(n)}</option>`).join('')}<option value="x"${d.qui === 'x' ? ' selected' : ''}>Une autre personne…</option></select></label>` : ''}
 ${d.qui === 'x' ? `<label class="co-f">Nom<input data-cf="rd-nom" value="${esc(d.nom)}" maxlength="60" autocomplete="off"></label>` : ''}
 <div class="co-2"><label class="co-f">Jour<input type="date" data-cf="rd-jour" value="${esc(d.jour)}"></label><label class="co-f">Heure<input type="time" data-cf="rd-heure" value="${esc(d.heure)}" step="300"></label></div>
 <label class="co-f">Durée<select data-cf="rd-duree">${[...new Set([...DUREES, +d.duree])].sort((a, b) => a - b).map(m => `<option value="${m}"${m === +d.duree ? ' selected' : ''}>${durTxt(m)}</option>`).join('')}</select></label>
 <label class="co-f">Lieu<input data-cf="rd-lieu" value="${esc(d.lieu)}" maxlength="80" placeholder="Salle, parc, visio…"></label>
 <label class="co-f">Note pour toi<textarea data-cf="rd-note" rows="2" maxlength="500">${esc(d.note)}</textarea></label>
 <button class="p big" data-co="rdvsave">Enregistrer</button>
 ${r ? btnCal(r) : ''}
 ${d.qui.startsWith('l:') ? '<p class="mut pt-fine">Ton élève voit ce rendez-vous (jour, heure, durée, lieu), pas ta note.</p>' : d.qui === 'x' ? '<p class="mut pt-fine">Cette personne n’est pas dans l’app : toi seul vois ce rendez-vous.</p>' : ''}
 ${r ? '<button class="co-link co-red" data-co="rdvsuppr">Annuler ce rendez-vous</button>' : ''}`);
};

/* Bilan d'un élève sur 7 jours : séances faites / prévues, progrès, stagnation, douleur, décrochage */
function bilan(l) {
 const E = evOf(l.id), wk = Date.now() - 7 * 864e5, S7 = E.filter(e => e.kind === 'seance' && new Date(e.created_at) > wk), prev = Math.max(1, +(progOf(l.prog)?.data?.parSem) || (progOf(l.prog)?.data?.jours || []).length || 3);
 const all = E.filter(e => e.kind === 'seance'), last = all.at(-1), jours = last ? Math.floor((Date.now() - new Date(last.created_at)) / 864e5) : null;
 const dl = E.filter(e => e.kind === 'douleur' && new Date(e.created_at) > wk).at(-1);
 // progrès et stagnation par exercice (meilleure série de chaque séance)
 const per = {}; all.forEach(e => (e.data?.ex || []).forEach(x => { const b = Math.max(0, ...(x.sets || []).map(s => num(s.kg))); if (b) (per[x.ex] = per[x.ex] || []).push({ b, t: e.created_at }); }));
 let up = '', stall = '';
 Object.entries(per).forEach(([ex, a]) => { const r = a.filter(z => new Date(z.t) > wk), o = a.filter(z => new Date(z.t) <= wk); if (r.length && o.length) { const d = Math.max(...r.map(z => z.b)) - Math.max(...o.map(z => z.b)); if (d > 0 && !up) up = `${ex} +${kg(d)} kg`; }
  const l3 = a.slice(-3); if (!stall && l3.length === 3 && l3.every(z => z.b === l3[0].b)) stall = `${ex} bloqué à ${kg(l3[0].b)} kg depuis 3 séances`; });
 const parts = [], nom = l.nom || 'l’élève'; let todo = '', alerte = false;
 if (dl) { parts.push(`Douleur ${String(dl.data?.zone || '').toLowerCase()} ${dfr(dl.created_at)}`); todo = `Voir la douleur de ${nom}`; alerte = true; }
 if (up) parts.push('↑ ' + up);
 if (stall) { parts.push(stall); todo = todo || `Varier l’exercice de ${nom}`; }
 if (!S7.length) { parts.push(jours == null ? 'Aucune séance encore' : `Aucune séance depuis ${jours} jour${jours > 1 ? 's' : ''}`); todo = todo || `Relancer ${nom}`; alerte = true; }
 return { l, n: S7.length, prev, txt: parts.join(' · ') || 'Tout va bien', todo, alerte };
}
const live = id => { const E = evOf(id), d = [...E].reverse().find(e => ['debut', 'serie', 'seance'].includes(e.kind)); return d && d.kind !== 'seance' && Date.now() - new Date(d.created_at) < 20 * 60000 ? d : null; };
const derniere = id => { const s = evOf(id).filter(e => e.kind === 'seance').at(-1); return s ? `séance ${ago(s.created_at)}` : 'pas encore de séance'; };

/* ----- Programme : écrire, partager, copier ----- */
const newProg = () => ({ nom: '', parSem: 3, jours: [{ l: 'Jour A', avec: false, ex: [] }] });
SCR.prog = async o => {
 if (!ST.p || ST.pid !== (o.id || null)) { ST.p = o.id ? structuredClone(progOf(o.id)?.data || newProg()) : (o.copie ? structuredClone(o.copie) : newProg()); ST.pid = o.id || null; ST.j = 0; ST.dirty = !o.id; }
 const p = ST.p, j = p.jours[ST.j] || p.jours[0], nE = o.id ? T.liens.filter(l => l.eleve && l.prog === o.id).length : 0;
 shell(`${head(o.id ? 'Programme' : 'Nouveau programme', nE ? `${nE} élève${nE > 1 ? 's' : ''} le suivent : ils auront tes modifications` : '')}
 <label class="co-f">Nom<input data-cf="pnom" value="${esc(p.nom)}" placeholder="Prise de masse 8 semaines" maxlength="80"></label>
 <label class="co-f co-f-sm">Séances par semaine<input data-cf="parSem" inputmode="numeric" value="${esc(p.parSem || '')}" placeholder="3"></label>
 <div class="chips co-days" role="tablist" aria-label="Séances du programme">${p.jours.map((d, k) => `<button role="tab" aria-selected="${k === ST.j}" class="${k === ST.j ? 'on' : ''}" data-co="jour" data-k="${k}">${esc(d.l || 'Séance ' + (k + 1))}${d.avec ? ' · avec toi' : ''}</button>`).join('')}<button data-co="addjour" aria-label="Ajouter une séance">${svg(IC.plus, 16)}</button></div>
 <div class="card co-jour">
  <label class="co-f">Nom de la séance<input data-cf="jl" value="${esc(j.l)}" maxlength="40"></label>
  <p class="co-lab">Cette séance se fait</p>
  <div class="seg" role="radiogroup" aria-label="Seul ou accompagné"><button role="radio" aria-checked="${!j.avec}" class="${!j.avec ? 'on' : ''}" data-co="avec" data-v="0">Seul</button><button role="radio" aria-checked="${!!j.avec}" class="${j.avec ? 'on' : ''}" data-co="avec" data-v="1">Accompagné</button></div>
  ${j.avec ? `<p class="co-hint">L’élève verra « Séance avec ${esc(coachNom())} » ce jour-là. Tu la noteras depuis ton téléphone.</p>` : ''}
  ${j.ex.map((x, k) => `<div class="co-ex${x.own ? ' co-own' : ''}">
   <div class="row"><b class="grow">${esc(x.ex)}</b>${k ? `<button class="co-ic sm" data-co="exup" data-k="${k}" aria-label="Monter ${esc(x.ex)}">${svg(IC.up, 16)}</button>` : ''}<button class="co-ic sm" data-co="exdel" data-k="${k}" aria-label="Retirer ${esc(x.ex)}">${svg(IC.del, 16)}</button></div>
   ${x.own ? '<small class="co-mine">Exercice créé par toi</small>' : ''}
   <div class="co-4"><label>Séries<input inputmode="numeric" data-cx="s" data-k="${k}" value="${esc(x.s)}"></label><label>Reps<input data-cx="r" data-k="${k}" value="${esc(x.r)}" placeholder="8 ou 8-12"></label><label>Repos (s)<input inputmode="numeric" data-cx="rest" data-k="${k}" value="${esc(x.rest)}"></label><label>% du max<input inputmode="numeric" data-cx="pct" data-k="${k}" value="${esc(x.pct || '')}" placeholder="—"></label></div>
   <label class="co-f">Consigne<input data-cx="note" data-k="${k}" value="${esc(x.note || '')}" placeholder="Descente lente, 3 s" maxlength="200"></label>
   ${x.own ? `<label class="co-f">Lien de ta vidéo de démo<input data-cx="vid" data-k="${k}" value="${esc(x.vid || '')}" placeholder="https://…" inputmode="url" maxlength="300"></label>` : ''}
  </div>`).join('')}
  <button class="big" data-co="addex">${svg(IC.plus, 16)} Ajouter un exercice (liste de l’app ou le tien)</button>
  ${p.jours.length > 1 ? '<button class="co-link co-red" data-co="deljour">Retirer cette séance</button>' : ''}
 </div>
 <button class="p big" data-co="saveprog">${o.id ? 'Enregistrer' : 'Créer le programme'}</button>
 ${o.id ? `<button class="big" data-co="share" data-id="${o.id}">${svg(IC.share, 18)} ${nE ? 'Envoyer à un autre élève' : 'Partager à un élève'}</button><button class="big" data-co="copyprog">Copier pour l’adapter</button><button class="co-link co-red" data-co="archprog">Ranger ce programme</button>` : ''}`);
};
SCR.pick = async () => {
 const q = ST.q || '', L = exSearch(q), exists = L.some(x => norm(x) === norm(q));
 shell(`${head('Ajouter un exercice')}<button class="big co-cr" data-co="newex">${svg(IC.plus, 18)} Créer un exercice</button><label class="co-f">Cherche un exercice ou un muscle<input id="coq" data-cf="q" value="${esc(q)}" placeholder="pecs, squat, rowing…" autocomplete="off" enterkeyhint="search"></label>
 <div id="copl">${pickList(q, L, exists)}</div>`);
};
SCR.newex = async () => {
 const e = ST.ne;
 shell(`${head('Créer un exercice')}<label class="co-f">Nom de l’exercice<input data-cf="ne-n" value="${esc(e.n)}" maxlength="60" placeholder="Ex. Tirage élastique un bras" autocomplete="off"></label>
 <label class="co-f">Consigne (facultatif)<input data-cf="ne-note" value="${esc(e.note)}" maxlength="200" placeholder="Descente lente, dos plat"></label>
 <label class="co-f">Lien vidéo (facultatif)<input data-cf="ne-vid" value="${esc(e.vid)}" maxlength="300" inputmode="url" placeholder="https://…" autocomplete="off"></label>
 <button class="p big" data-co="savex">Créer et ajouter</button>`);
};
const pickList = (q, L, exists) => `${q.trim() && !exists ? `<button class="card co-el co-own" data-co="pickown"><b>Ajouter « ${esc(q.trim())} »</b><small class="mut">Ton exercice à toi, avec consigne et vidéo</small></button>` : ''}${L.map(x => `<button class="pt-li co-pk" data-co="pickex" data-v="${esc(x)}">${esc(x)}</button>`).join('') || '<p class="mut">Rien trouvé : écris le nom de ton exercice.</p>'}`;

SCR.share = async o => {
 ST.sh = ST.sh?.id === o.id ? ST.sh : { id: o.id, un: true, protege: true, voir: true, repartage: false, code: null };
 const s = ST.sh, p = progOf(o.id)?.data || {};
 if (s.code) return shell(`${head('Code prêt')}<div class="pt-code"><small>Code à donner à ton élève</small><b>${fmtCode(s.code)}</b><small>${s.un ? 'Pour un seul élève' : 'Pour plusieurs élèves'} · valable tant que tu ne le retires pas</small></div>
  <p>Ton élève l’entre dans Toque & Forme : Muscu › « J’ai un code coach ».</p>
  <div class="bar"><button class="p" data-co="sendcode">${svg(IC.share, 18)} Envoyer le code</button><button data-co="home">Terminé</button></div>`);
 shell(`${head('Partager à un élève', p.nom)}
 <div class="pt-box">${tg(s.un, 'un', 'Un seul élève', 'Le code se bloque après la 1re personne')}${tg(s.protege, 'protege', 'Programme protégé', 'Filigrane au nom de l’élève, flou hors de l’app')}${tg(s.voir, 'voir', 'Voir ses séances en direct', 'Charges et ressenti, jamais son poids ni ses repas')}${tg(s.repartage, 'repartage', 'Il peut le repartager')}</div>
 <p class="mut pt-fine">Aucune app ne peut empêcher une photo de l’écran : le filigrane montre de qui elle vient. Tu peux retirer l’accès à tout moment.</p>
 <button class="p big" data-co="mkcode"${s.busy ? ' disabled' : ''}>${s.busy ? 'Préparation…' : 'Créer le code'}</button>`);
};

/* ----- Programme alimentaire ----- */
const REPAS = [['b', 'Petit-déjeuner'], ['l', 'Déjeuner'], ['s', 'Collation'], ['d', 'Dîner']];
function draftNutri(l) {
 if (ST.nd?.id !== l.id) { const n = l.nutri || {}; ST.nd = { id: l.id, kcal: n.kcal || '', p: n.p || '', mot: n.mot || '', repas: REPAS.map(([m]) => { const r = (n.repas || []).find(x => x.m === m); return r ? { ...r } : { m, n: '', q: '', k: '', p: '' }; }) }; }
 return ST.nd;
}
const somme = (L, k) => L.reduce((a, r) => a + (r.n ? num(r[k]) : 0), 0);
const totTxt = n => somme(n.repas, 'k') ? `Total de la journée : ${somme(n.repas, 'k')} kcal · ${somme(n.repas, 'p')} g de protéines` : '';
const qte = r => !r.q ? '' : r.id && num(r.q) ? `${num(r.q)} g` : String(r.q);
const partCoches = l => !!l.repas_ok && !!(LS.get('tf_coach_coches') || {})[l.id];
function envoyerCoches(l) {
 const R = l.nutri?.repas || []; if (!partCoches(l) || !R.length) return;
 api('event', { p_lien: l.id, p_kind: 'repas', p_data: { jour: today(), coches: R.filter(r => window.MX?.has?.(srcRepas(l, r.m))).length, prevus: R.length } }).catch(() => {});
}
const srcRepas = (l, m) => `coach:${l.id}:${m}`;
SCR.assiette = async o => {
 const l = M.find(z => z.id === o.id); if (!l) return back();
 const n = l.nutri || {}, R = n.repas || [], cible = +n.kcal || somme(R, 'k'), T = window.MX?.targetsToday?.(), left = window.MX?.left?.(), mange = T && left ? Math.max(0, Math.round(T.kcal - left.kcal)) : 0;
 shell(`${head('Mon assiette', `Préparée par ${l.coach}`, 'Gratuit')}
 ${cible ? `<div class="co-hero"><small>Aujourd’hui</small><b>${mange} sur ${cible} kcal</b><span>${n.p ? `Objectif : ${esc(n.p)} g de protéines` : ''}</span><span class="co-bar" aria-hidden="true"><i style="width:${Math.min(100, Math.round(100 * mange / cible))}%"></i></span></div>` : ''}
 ${R.length ? `<div class="card">${R.map(r => { const on = window.MX?.has?.(srcRepas(l, r.m)); return `<button class="co-li" data-co="coche" data-id="${l.id}" data-m="${esc(r.m)}" role="checkbox" aria-checked="${!!on}"><span class="co-chk${on ? ' on' : ''}" aria-hidden="true">${on ? svg(IC.ok, 14) : ''}</span><span class="grow"><small class="mut">${esc(REPAS.find(x => x[0] === r.m)?.[1] || '')}</small><b>${esc(r.n)}</b>${r.q ? `<small class="mut">${esc(qte(r))}</small>` : ''}</span><span class="co-n">${r.k ? esc(r.k) + ' kcal' : ''}</span></button>`; }).join('')}</div><p class="mut pt-fine">Coche un repas : il est noté dans ton journal.</p>` : ''}
 ${R.length && l.repas_ok ? `<div class="pt-box">${tg(partCoches(l), 'coches:' + l.id, `${l.coach} voit les repas que je coche`, 'Le nombre de repas cochés par jour, rien d’autre')}</div>` : ''}
 ${R.some(r => r.id) ? `<button class="p big" data-co="courses" data-id="${l.id}">${svg(IC.plus, 18)} Ajouter à mes courses</button>` : ''}
 ${n.mot ? `<div class="co-todo"><b>Le mot de ${esc(l.coach)}</b><span>${esc(n.mot)}</span></div>` : ''}`);
};

/* ----- Dossier de l'élève : objectif, diète, muscu, coordonnées, en une page ----- */
// Fiches clients : null tant que le serveur ne les a pas (rien n'est alors montré)
async function loadFiches() { ST.fiches = await api('fiche_liste').catch(() => null); if (!Array.isArray(ST.fiches)) ST.fiches = null; return ST.fiches; }
const contact = f => `${f.objectif ? `<p><b>Objectif :</b> ${esc(f.objectif)}</p>` : ''}${f.email ? `<p><a href="mailto:${esc(encodeURIComponent(f.email).replace('%40', '@'))}">${esc(f.email)}</a></p>` : ''}${f.tel ? `<p><a href="tel:${esc(f.tel.replace(/[^0-9+]/g, ''))}">${esc(f.tel)}</a></p>` : ''}${f.notes ? `<p class="mut">${esc(f.notes)}</p>` : ''}`;
function dossier(l, p, S) {
 const n = l.nutri || {}, R = n.repas || [], f = ST.fiches?.find(x => x.lien === l.id), sem = S.filter(e => new Date(e.created_at) > Date.now() - 7 * 864e5).length, der = S[0];
 return `${ST.fiches ? `<div class="card co-dos"><b>Objectif et coordonnées</b>${f ? contact(f) || '<p class="mut">Fiche vide pour l’instant.</p>' : '<p class="mut">Ajoute son objectif, son e-mail, son téléphone et tes notes.</p>'}<button class="big" data-co="client" data-id="${f?.id || ''}" data-lien="${l.id}">${f ? 'Modifier sa fiche' : 'Compléter sa fiche'}</button></div>` : ''}
 <div class="card co-dos"><b>Sa diète</b>${n.kcal || n.p ? `<p>${n.kcal ? `${esc(n.kcal)} kcal` : ''}${n.kcal && n.p ? ' · ' : ''}${n.p ? `${esc(n.p)} g de protéines` : ''} par jour</p>` : ''}${R.length ? R.map(r => `<div class="pt-li"><span class="grow"><small>${esc(REPAS.find(x => x[0] === r.m)?.[1] || '')}</small>${esc(r.n)}</span><span>${r.k ? esc(r.k) + ' kcal' : ''}</span></div>`).join('') : '<p class="mut">Pas encore de plats choisis.</p>'}<button class="big" data-co="ft" data-v="repas">${R.length || n.kcal ? 'Modifier sa diète' : 'Préparer sa diète'}</button></div>
 <div class="card co-dos"><b>Sa muscu</b><p>${p ? esc(p.nom || 'Programme') : '<span class="mut">Pas encore de programme.</span>'}</p><p class="mut">${sem} séance${sem > 1 ? 's' : ''} sur 7 jours${der ? ` · dernière ${dfr(der.created_at)}` : ''}</p><button class="big" data-co="ft" data-v="muscu">${p ? 'Voir ses séances, changer de programme' : 'Lui donner un programme'}</button>${p ? `<button class="big" data-co="salle" data-id="${l.id}">Coacher en salle</button>` : ''}</div>
 ${rdvDe(l)}
 <button class="big" data-co="chat" data-id="${l.id}">Messages et photos</button>`;
}
/* Messagerie d'une personne pas encore dans l'app : on reste dans les messages, avec de quoi l'inviter */
SCR.invit = async o => {
 if (ST.fiches === undefined) await loadFiches();
 const f = ST.fiches?.find(x => x.id === o.id); if (!f) return back();
 if (f.rejoint) { NAV[NAV.length - 1] = { scr: 'chat', o: { id: f.lien } }; return draw(); }
 shell(`${head('Messages', f.nom)}<div class="card co-vide"><b>Pas encore ouverte</b><p class="mut">Vous pourrez vous écrire dès que ${esc(f.nom)} aura entré son code dans l’app (Muscu, « J’ai un code coach »).</p>
 ${f.code ? `<p><b>Son code : ${fmtCode(f.code)}</b></p><button class="p big" data-co="fcsend" data-v="${esc(f.code)}">Lui envoyer le code</button>` : '<button class="p big" data-co="fcinvite">L’inviter dans l’app</button>'}</div>`);
};
/* Fiche client : se remplit sans donner de programme */
SCR.client = async o => {
 if (ST.fiches === undefined) await loadFiches();
 if (!ST.fiches) return shell(head('Fiche client') + '<div class="card"><p>Les fiches clients ne sont pas encore disponibles.</p></div>');
 const f = ST.fiches.find(x => o.id ? x.id === o.id : o.lien && x.lien === o.lien);
 if (!ST.fc || ST.fc.o !== o) ST.fc = { o, nom: f?.nom || lienOf(o.lien)?.nom || '', email: f?.email || '', tel: f?.tel || '', objectif: f?.objectif || '', notes: f?.notes || '' };
 const d = ST.fc, champ = (k, lab, max, attr) => `<label class="co-f">${lab}<input data-cf="fc-${k}" value="${esc(d[k])}" maxlength="${max}" ${attr || ''}></label>`;
 shell(`${head(f ? f.nom : 'Ajouter un élève', f ? 'Visible par toi seulement' : 'Son nom suffit pour commencer')}
 ${f?.code ? `<div class="card co-dos"><b>Son code : ${fmtCode(f.code)}</b><p class="mut">À entrer dans l’app : Muscu, puis « J’ai un code coach ».</p><button class="big" data-co="fcsend" data-v="${esc(f.code)}">Lui envoyer le code</button></div>` : ''}
 ${champ('nom', 'Nom', 60, 'autocomplete="off"')}${champ('objectif', 'Objectif', 200, 'placeholder="Perdre 5 kg avant l’été"')}${champ('email', 'E-mail', 120, 'type="email" autocomplete="off"')}${champ('tel', 'Téléphone', 30, 'type="tel" autocomplete="off"')}
 <label class="co-f">Notes<textarea data-cf="fc-notes" rows="3" maxlength="2000">${esc(d.notes)}</textarea></label>
 <p class="mut pt-fine">Ne note que ce que la personne t’a autorisé à garder.</p>
 <button class="p big" data-co="fcsave">${f ? 'Enregistrer' : 'Ajouter'}</button>
 ${!f && !o.lien && T?.progs?.length ? '<button class="co-link" data-co="choisir">Envoyer plutôt un programme avec un code</button>' : ''}
 ${f && !f.rejoint && !f.code ? '<button class="big" data-co="fcinvite">L’inviter dans l’app</button><p class="mut pt-fine">Les messages, les photos et son programme s’ouvrent quand la personne a entré son code.</p>' : ''}
 ${f?.rejoint ? `<button class="big" data-co="eleve" data-id="${f.lien}">Ouvrir son suivi</button>` : ''}
 ${f ? '<button class="co-link co-red" data-co="fcsuppr">Supprimer la fiche</button>' : ''}`);
};
/* Choisir un plat de l'app pour un repas de la diète */
const platsDe = k => { const m = ST.nd?.repas[k]?.m, petits = m === 'b' || m === 's' ? (window.RP?.PETITS || []).filter(x => x.t === (m === 'b' ? 'pdj' : 'col')).map(x => ({ nom: x.nom, k: x.kcal, p: x.p })) : []; return [...petits, ...(window.RP?.plats?.() || [])]; };
const platsListe = (k, q) => platsDe(k).filter(x => norm(x.nom).includes(norm(q))).slice(0, 60).map(x => `<button class="co-li" data-co="setplat" data-k="${k}" data-v="${esc(x.nom)}"><span class="grow"><b>${esc(x.nom)}</b><small class="mut">${esc(x.p)} g de protéines</small></span><span class="co-n">${esc(x.k)} kcal</span></button>`).join('') || '<p class="mut">Aucun plat trouvé. Reviens en arrière et écris le tien.</p>';
SCR.plats = async o => { const l = lienOf(o.id); if (!l || !ST.nd) return back(); shell(`${head('Choisir un plat', REPAS[o.k][1])}<label class="co-f">Chercher<input data-cf="pq" data-k="${o.k}" placeholder="poulet, skyr, porridge…" autocomplete="off" enterkeyhint="search"></label><div class="card co-bil" id="coplist">${platsListe(o.k, '')}</div>`); };
function poserPlat(r, nom) {
 const x = platsDe(ST.nd.repas.indexOf(r)).find(y => y.nom === nom); if (!x) return;
 r.n = x.nom; delete r.id; delete r.c; delete r.base; r.q = ''; r.k = x.k; r.p = x.p;
 if (x.id) Object.assign(r, { id: x.id, q: String(x.g || ''), c: x.c, base: { g: x.g, k: x.k, p: x.p, c: x.c } });
}
/* ----- Fiche élève ----- */
SCR.eleve = async o => {
 const l = lienOf(o.id); if (!l) return back();
 const tab = ST.ft || 'fiche', E = evOf(l.id), lv = live(l.id), su = suiviOf(l), p = progOf(l.prog)?.data;
 const S = E.filter(e => e.kind === 'seance').reverse();
 const lvTxt = lv ? (() => { const D = E.filter(e => e.id >= (([...E].reverse().find(z => z.kind === 'debut') || lv).id)), last = D.filter(e => e.kind === 'serie').at(-1); return `<div class="card co-livec" aria-live="polite"><div class="row"><span class="co-dot" aria-hidden="true"></span><b class="grow">En séance maintenant</b><small>${ago(D[0]?.created_at || lv.created_at)}</small></div><span>${esc(lv.data?.jour || '')}</span>${last ? `<span>${esc(last.data.ex)} : ${kg(last.data.kg)} kg × ${last.data.r} (série ${last.data.n || ''})</span>` : ''}</div>`; })() : '';
 let body = '';
 const salle = p ? `<button class="p big" data-co="salle" data-id="${l.id}">Coacher en salle (je note pour ${esc(l.nom || 'lui')})</button>` : '';
 if (tab === 'fiche') { if (ST.fiches === undefined) await loadFiches(); if (ST.rdv === undefined) await loadRdv(); body = dossier(l, p, S); }
 else if (tab === 'muscu') body = `${salle}
  ${S.map(e => { const r = E.find(z => z.kind === 'retour' && z.data?.seance === e.id); return `<button class="card co-el" data-co="seance" data-e="${e.id}" data-id="${l.id}"><span class="row"><b class="grow">${esc(e.data?.jour || 'Séance')}</b>${r ? `<small class="co-ok">${r.data.note === 'revoir' ? 'À revoir' : 'Bien'}</small>` : '<small class="co-new">À noter</small>'}</span><small class="mut">${dfr(e.created_at)}${e.role === 'coach' ? ' · notée par toi' : ''}${e.data?.ressenti ? ' · ' + RESS[e.data.ressenti] : ''}${e.data?.douleur ? ' · douleur ' + esc(e.data.douleur.toLowerCase()) : ''}</small></button>`; }).join('') || '<p class="mut">Pas encore de séance.</p>'}
  <label class="co-f">Programme suivi<select data-cf="lprog">${p ? '' : '<option value="" selected disabled>Choisis son programme</option>'}${T.progs.map(x => `<option value="${x.id}"${x.id === l.prog ? ' selected' : ''}>${esc(x.data?.nom || 'Programme')}</option>`).join('')}</select></label>`;
 else if (tab === 'repas') { const n = draftNutri(l), R = E.filter(e => e.kind === 'repas' && e.data?.kcal != null).at(-1), J7 = [...new Map(E.filter(e => e.kind === 'repas' && e.data?.prevus).map(e => [e.data.jour, e])).values()].slice(-7).reverse(), P2 = window.RP?.plats?.() || [];
  body = `${l.repas_ok && J7.length ? `<div class="card"><b>Repas suivis</b>${J7.map(e => `<div class="pt-li"><span class="grow">${e.data.jour === today() ? 'Aujourd’hui' : dfr(e.data.jour + 'T12:00')}</span><b>${+e.data.coches} sur ${+e.data.prevus}</b></div>`).join('')}</div>` : ''}<div class="card"><b>Objectifs par jour</b><div class="co-2"><label class="co-f">Calories<input inputmode="numeric" data-cf="nk" value="${esc(n.kcal || '')}" placeholder="2900"></label><label class="co-f">Protéines (g)<input inputmode="numeric" data-cf="np" value="${esc(n.p || '')}" placeholder="160"></label></div></div>
  <div class="card"><b>Sa journée type</b><p class="mut pt-fine">Choisis un plat de l’app (ses ingrédients pourront aller dans ses courses) ou écris le tien.</p>
  <datalist id="coplats">${P2.map(d => `<option value="${esc(d.nom)}">`).join('')}</datalist>
  ${REPAS.map(([m, lab], k) => { const r = n.repas[k]; return `<div class="co-meal"><label class="co-f">${lab}<input data-cm="n" data-k="${k}" list="coplats" value="${esc(r.n)}" maxlength="80" autocomplete="off"></label><button class="co-link" data-co="plats" data-id="${l.id}" data-k="${k}">Choisir un plat de l’app</button><div class="co-3"><label class="co-f">${r.id ? 'Grammes cuits' : 'Quantité'}<input data-cm="q" data-k="${k}" value="${esc(r.q || '')}" maxlength="80" autocomplete="off" placeholder="${r.id ? '' : '300 g'}"></label><label class="co-f">kcal<input data-cm="k" data-k="${k}" inputmode="numeric" value="${esc(r.k || '')}"></label><label class="co-f">Protéines (g)<input data-cm="p" data-k="${k}" inputmode="numeric" value="${esc(r.p || '')}"></label></div></div>`; }).join('')}
  <p class="co-tot" id="cotot">${totTxt(n)}</p>
  <label class="co-f">Ton mot pour ${esc(l.nom || 'ton élève')}<textarea data-cf="nmot" rows="2" maxlength="300" placeholder="Garde la collation les jours de séance.">${esc(n.mot)}</textarea></label>
  <button class="p big" data-co="savenutri" data-id="${l.id}">Envoyer à ${esc(l.nom || 'l’élève')}</button></div>
  <button class="big" data-co="semaine">Lui envoyer une semaine de plats</button>
  <div class="card"><div class="row"><span class="grow">${esc(l.nom || 'Ton élève')} partage son suivi repas</span><b>${l.repas_ok ? 'Oui' : 'Non'}</b></div><p class="mut pt-fine">${l.repas_ok ? (R ? `Sur 7 jours : ${R.data.kcal} kcal et ${R.data.p} g de protéines en moyenne (${ago(R.created_at)}).` : 'La première moyenne arrive à sa prochaine ouverture de l’app.') : 'C’est l’élève qui choisit de partager ou non, dans « Mon coach ».'}</p></div>`; }
 
 else if (tab === 'notes') { const N = E.filter(e => ['retour', 'reponse', 'douleur'].includes(e.kind)).reverse();
  body = `<label class="co-f">Un mot pour ${esc(l.nom || 'ton élève')}<textarea data-cf="mot" rows="3" maxlength="600"></textarea></label><button class="p big" data-co="mot" data-id="${l.id}">Envoyer</button>${N.map(fil).join('') || '<p class="mut">Pas encore d’échange.</p>'}`; }
 else body = `<div class="card"><b>Suivi de ${esc(l.nom || 'l’élève')}</b><div class="seg co-niv" role="radiogroup" aria-label="Niveau de suivi">${Object.entries(NIV).map(([k, [lab]]) => `<button role="radio" aria-checked="${su.niveau === k}" class="${su.niveau === k ? 'on' : ''}" data-co="niv" data-v="${k}" data-id="${l.id}">${lab}</button>`).join('')}</div><p class="mut pt-fine">${esc(NIV[su.niveau][1])}</p>
  <div class="pt-box">${ALERTES.map(([k, lab]) => tg(su[k], 'al:' + k, lab)).join('')}</div><p class="mut pt-fine">Une douleur signalée te prévient toujours.</p></div>
  <button class="co-link co-red" data-co="revoq" data-id="${l.id}" data-el="1">Retirer l’accès à ${esc(l.nom || 'cet élève')}</button>`;
 shell(`${head(l.nom || 'Élève', p ? p.nom : '', `<button class="co-new" data-co="chat" data-id="${l.id}" aria-label="Messages et photos">${svg(IC.msg, 18)}<span>Messages</span></button>`)}${lvTxt}
 <div class="seg co-tabs" role="tablist">${[['fiche', 'Fiche'], ['repas', 'Diète'], ['muscu', 'Muscu'], ['notes', 'Notes'], ['suivi', 'Alertes']].map(([k, lab]) => `<button role="tab" aria-selected="${tab === k}" class="${tab === k ? 'on' : ''}" data-co="ft" data-v="${k}">${lab}</button>`).join('')}</div>${body}`);
 // presque en direct : on regarde toutes les 10 s tant que la fiche est ouverte
 POLL = setInterval(async () => { if (NAV.at(-1)?.scr !== 'eleve' || document.querySelector('#co :focus:is(input,textarea,select)')) return; const n = await api('events_get', { p_lien: l.id, p_after: Math.max(0, ...E.map(e => e.id)) }).catch(() => null); if (n?.length) { n.forEach(e => T.events.push({ ...e, lien: l.id })); draw(); } }, 10000);
};
/* ---------- Messages et photos de suivi (majeurs ; seul l'élève envoie des photos) ---------- */
const PH = {}; // id -> image déjà chargée
let CH = null; // conversation affichée
const ageMoi = () => +window.MM?.S?.mxp?.[window.MX?.me?.()]?.age || 0;
function chatDraw(o) {
 const coach = !!lienOf(o.id), l = coach ? lienOf(o.id) : M.find(z => z.id === o.id), autre = coach ? (l.nom || 'ton élève') : l.coach;
 let body;
 if (!CH.actif) body = coach ? `<div class="card co-vide"><b>Pas encore activée</b><p class="mut">${esc(autre)} doit d’abord l’activer depuis son programme.</p></div>`
  : ageMoi() && ageMoi() < 18 ? '<div class="card"><p>La messagerie et les photos sont réservées aux personnes majeures.</p></div>'
  : `<div class="card"><b>Écrire à ${esc(autre)}</b><p class="mut">Seuls toi et ${esc(autre)} voyez les messages et les photos. Tu envoies ce que tu veux, et tu peux le supprimer quand tu veux.</p><button class="p big" data-co="chatok" data-id="${l.id}">J’ai 18 ans ou plus, activer</button></div>`;
 else {
  let jour = '';
  body = `<div class="co-chat">${CH.msgs.map(m => { const d = dfr(m.at), sep = d !== jour ? `<p class="co-jour">${d === dfr(Date.now()) ? 'Aujourd’hui' : d}</p>` : ''; jour = d;
   return `${sep}<div class="co-b${m.moi ? ' moi' : ''}${m.photo ? ' ph' : ''}">${m.photo ? (PH[m.id] ? `<img src="${PH[m.id]}" alt="Photo de suivi">` : '<span class="mut">Photo…</span>') : ''}${m.texte ? `<p>${esc(m.texte)}</p>` : ''}<small>${new Date(m.at).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}${m.moi ? `<button data-co="msgsup" data-v="${m.id}">Supprimer</button>` : `<a class="co-sig" href="mailto:toqueforme@gmail.com?subject=${encodeURIComponent('Signalement d’un message')}&body=${encodeURIComponent(`Message n° ${m.id} (conversation ${l.id}) du ${new Date(m.at).toLocaleString('fr-FR')}.\nCe qui pose problème : `)}">Signaler</a>`}</small></div>`; }).join('') || `<div class="co-chat0">${svg(IC.msg, 34)}<b>Dis bonjour à ${esc(autre)}</b><p class="mut">Vos messages apparaîtront ici.</p></div>`}</div>
  <div class="co-envoi">${coach ? '' : `<label class="co-ic co-ph" aria-label="Envoyer une photo de suivi">${svg(IC.photo, 22)}<input type="file" accept="image/*" data-cf="photo" hidden></label>`}<textarea data-cf="msg" rows="1" maxlength="1000" placeholder="Ton message" aria-label="Ton message">${esc(ST.msg || '')}</textarea><button class="p co-ic" data-co="msgsend" data-id="${l.id}" aria-label="Envoyer">${svg(IC.up, 22)}</button></div>`;
 }
 shell(`${head('Messages', autre)}${body}`);
 if (CH.actif) setTimeout(() => { const ov = $('#co'); if (ov && NAV.at(-1)?.o === o) ov.scrollTop = ov.scrollHeight; }, 60); // dernier message en bas
}
async function chatLoad(o) {
 CH = await api('msg_liste', { p_lien: o.id }); chatDraw(o);
 const manque = CH.msgs.filter(m => m.photo && !PH[m.id]);
 if (!manque.length) return;
 await Promise.all(manque.map(async m => { const d = await api('msg_photo', { p_id: m.id }).catch(() => null); if (/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(d || '')) PH[m.id] = d; }));
 if (NAV.at(-1)?.o === o) chatDraw(o);
}
SCR.chat = async o => {
 if (CH?.lien !== o.id) shell(head('Messages') + busy());
 await chatLoad(o); CH.lien = o.id;
 // presque en direct, sans déranger la saisie
 POLL = setInterval(async () => { if (NAV.at(-1)?.o !== o || document.querySelector('#co :focus:is(input,textarea)')) return; const n = await api('msg_liste', { p_lien: o.id }).catch(() => null); if (n && NAV.at(-1)?.o === o && JSON.stringify(n.msgs) !== JSON.stringify(CH.msgs)) { await chatLoad(o).catch(() => {}); CH.lien = o.id; } }, 10000);
};
/* Photo réduite avant envoi (1080 px au plus, JPEG) */
async function photoEnvoi(file, o) {
 const u = URL.createObjectURL(file);
 try {
  const im = await new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ko; i.src = u; });
  let max = 1080, q = .8, d;
  do { const r = Math.min(1, max / Math.max(im.width, im.height)), cv = document.createElement('canvas'); cv.width = Math.round(im.width * r); cv.height = Math.round(im.height * r); cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height); d = cv.toDataURL('image/jpeg', q); max = Math.round(max * .8); q = Math.max(.5, q - .08); } while (d.length > 380000);
  toast('Envoi de la photo…'); await api('msg_envoyer', { p_lien: o.id, p_photo: d }); await draw(); toast('Photo envoyée');
 } catch (e) { toast(/trop|accès|activée/.test(e?.message || '') ? e.message : 'Envoi impossible, vérifie la photo et la connexion'); }
 finally { URL.revokeObjectURL(u); }
}
const fil = e => `<div class="co-msg co-${e.role}"><small>${e.role === 'coach' ? 'Toi' : 'Élève'} · ${dfr(e.created_at)}</small>${e.kind === 'douleur' ? `<p><b>Douleur : ${esc(e.data?.zone || '')}</b>${e.data?.txt ? ' · ' + esc(e.data.txt) : ''}</p>` : `${e.data?.note ? `<b>${e.data.note === 'revoir' ? 'À revoir' : 'Bien'}</b>` : ''}<p>${esc(e.data?.txt || '')}</p>`}</div>`;
const setsTxt = x => (x.sets || []).filter(s => s.r).map(s => `${s.kg ? kg(s.kg) : 'PDC'} × ${s.r}`).join(' · ');
SCR.seance = async o => {
 const l = lienOf(o.id), E = evOf(o.id), e = E.find(z => z.id === +o.e); if (!e) return back();
 const d = e.data || {}, R = E.filter(z => ['retour', 'reponse'].includes(z.kind) && z.data?.seance === e.id);
 ST.rt = ST.rt?.e === e.id ? ST.rt : { e: e.id, note: 'bien', txt: '' };
 shell(`${head(d.jour || 'Séance', `${l?.nom || ''} · ${dfr(e.created_at)}${d.dur ? ' · ' + d.dur + ' min' : ''}`)}
 ${d.douleur ? `<div class="card co-pain"><b>Douleur ${esc(d.douleur.toLowerCase())} signalée</b>${d.note ? `<p>« ${esc(d.note)} »</p>` : ''}</div>` : ''}
 <div class="card">${(d.ex || []).map(x => `<div class="pt-li"><span class="grow">${esc(x.ex)}${x.note ? `<small>${esc(x.note)}</small>` : ''}</span><b>${esc(setsTxt(x))}</b></div>`).join('')}
  ${d.ressenti ? `<div class="pt-li"><span class="grow">Ressenti</span><b>${RESS[d.ressenti]}</b></div>` : ''}${!d.douleur && d.note ? `<p>« ${esc(d.note)} »</p>` : ''}</div>
 ${R.map(fil).join('')}
 <div class="seg" role="radiogroup" aria-label="Ta note"><button role="radio" aria-checked="${ST.rt.note === 'bien'}" class="${ST.rt.note === 'bien' ? 'on' : ''}" data-co="rnote" data-v="bien">${svg(IC.ok, 16)} Bien</button><button role="radio" aria-checked="${ST.rt.note === 'revoir'}" class="${ST.rt.note === 'revoir' ? 'on' : ''}" data-co="rnote" data-v="revoir">À revoir</button></div>
 <div class="chips">${PHRASES[ST.rt.note].map(t => `<button data-co="phr" data-v="${esc(t)}">${esc(t)}</button>`).join('')}</div>
 <label class="co-f">Ton commentaire<textarea data-cf="rtxt" rows="3" maxlength="600">${esc(ST.rt.txt)}</textarea></label>
 <button class="p big" data-co="sendrt" data-id="${o.id}">Envoyer à ${esc(l?.nom || 'l’élève')}</button>`);
};

/* ================= Séance (élève, ou coach en salle) ================= */
/* R = { lien, role, jour, ex:[{ex,s,r,rest,pct,note,vid,sets:[{kg,r}],kg,rr}], i, t0, prot, nom } */
let R = LS.get('tf_coach_run');
const saveR = () => LS.set('tf_coach_run', R);
function startRun(l, k, role) {
 const p = l.prog || {}, j = p.jours?.[k]; if (!j) return toast('Séance introuvable');
 R = { lien: l.id, role, jour: j.l, k, t0: Date.now(), i: 0, prot: role === 'eleve' && l.opts?.protege !== false ? `${l.moi || who()} · ${fmtCode(l.code)}` : '', coach: l.coach,
  ex: j.ex.map(x => ({ ...x, sets: [], kg: role === 'eleve' ? kgPour(x) : '', rr: String(x.r || '').match(/\d+/)?.[0] || '' })) };
 saveR(); NAV = [{ scr: 'run', o: {} }]; draw();
 if (role === 'eleve') api('event', { p_lien: l.id, p_kind: 'debut', p_data: { jour: j.l } }).catch(() => {});
}
SCR.run = async () => {
 if (!R) return fermer(); const x = R.ex[R.i]; if (!x) return go('fin');
 const tot = R.ex.length;
 shell(`<div class="co-run">${head(R.jour, R.role === 'coach' ? `Coacher en salle · ${R.nomEl || ''}` : (R.prot ? `Programme de ${R.coach} · protégé` : `Programme de ${R.coach}`))}
 <p class="mut">Exercice ${R.i + 1} sur ${tot}</p>
 <div class="card co-cur"><h3>${esc(x.ex)}</h3><p class="mut">Série ${Math.min(x.sets.length + 1, +x.s || 99)} sur ${x.s || '?'} · objectif ${esc(x.r || '?')} reps${x.rest ? ` · repos ${Math.floor(x.rest / 60)}:${p2(x.rest % 60)}` : ''}</p>
  ${x.note ? `<p class="co-note">${R.role === 'coach' ? 'Consigne' : esc(R.coach)} : « ${esc(x.note)} »</p>` : ''}${x.vid && /^https:\/\//.test(x.vid) ? `<a class="co-vid" href="${esc(x.vid)}" target="_blank" rel="noopener">${svg(IC.play, 16)} Vidéo de démo</a>` : ''}
  <div class="co-2"><label class="co-f">Kilos<input data-cr="kg" inputmode="decimal" value="${esc(x.kg)}" placeholder="0 = poids du corps"></label><label class="co-f">Reps<input data-cr="rr" inputmode="numeric" value="${esc(x.rr)}"></label></div>
  ${R.role === 'coach' ? `<label class="co-f">Note sur la série<input data-cr="sn" value="" maxlength="120" placeholder="Dos rond sur la dernière rep"></label>` : ''}
  <button class="p big" data-co="valset">Valider la série${x.rest ? ` · repos ${Math.floor(x.rest / 60)}:${p2(x.rest % 60)}` : ''}</button>
  ${x.sets.length ? `<p class="mut">Faites : ${esc(setsTxt(x))}</p><button class="co-link" data-co="undoset">Annuler la dernière série</button>` : ''}</div>
 <div class="bar">${R.i ? '<button data-co="prevex">Exercice précédent</button>' : ''}<button data-co="nextex">${R.i + 1 < tot ? 'Exercice suivant' : 'Terminer la séance'}</button></div>
 ${R.ex.slice(R.i + 1, R.i + 2).map(n => `<p class="mut">Ensuite : ${esc(n.ex)} · ${esc(n.s)} × ${esc(n.r)}</p>`).join('')}
 ${R.role === 'eleve' ? '<p class="mut pt-fine co-nocopy">Pas de partage ni de copie sur ce programme.</p>' : ''}
 <button class="co-link co-red" data-co="quitrun">Arrêter sans enregistrer</button></div>`, R.prot);
};
SCR.fin = async () => {
 if (!R) return fermer(); ST.f = ST.f || { ress: 'bien', zone: '', note: '' };
 const f = ST.f, coach = R.role === 'coach';
 shell(`${head(coach ? 'Fin de la séance' : 'Comment c’était ?')}
 ${coach ? '' : `<div class="seg" role="radiogroup" aria-label="Ressenti">${Object.entries(RESS).map(([k, lab]) => `<button role="radio" aria-checked="${f.ress === k}" class="${f.ress === k ? 'on' : ''}" data-co="ress" data-v="${k}">${lab}</button>`).join('')}</div>
 <div class="card"><b>J’ai eu une douleur</b><p class="mut pt-fine">${esc(R.coach)} sera prévenu tout de suite</p><div class="chips co-wrap">${ZONES.map(z => `<button class="${f.zone === z ? 'on' : ''}" aria-pressed="${f.zone === z}" data-co="zone" data-v="${z}">${z}</button>`).join('')}</div></div>`}
 <label class="co-f">${coach ? `Le mot pour ${esc(R.nomEl || 'ton élève')}` : `Un mot pour ${esc(R.coach)} (facultatif)`}<textarea data-cf="fnote" rows="3" maxlength="600">${esc(f.note)}</textarea></label>
 <button class="p big" data-co="endrun">${coach ? `Enregistrer pour ${esc(R.nomEl || 'l’élève')}` : `Envoyer à ${esc(R.coach)}`}</button>`, R.prot);
};
async function endRun() {
 const f = ST.f || {}, d = today(), t = hm(), dur = Math.max(1, Math.round((Date.now() - R.t0) / 60000));
 const ex = R.ex.filter(x => x.sets.length).map(x => ({ ex: x.ex, sets: x.sets, ...(x.notes?.length ? { note: x.notes.join(' · ') } : {}) }));
 if (!ex.length) return toast('Note au moins une série');
 const data = { jour: R.jour, ex, dur, d, t, ...(R.role === 'eleve' ? { ressenti: f.ress, ...(f.zone ? { douleur: f.zone } : {}) } : {}), ...(f.note?.trim() ? { note: f.note.trim() } : {}) };
 if (R.role === 'eleve') {   // dans l'historique de l'élève, comme une séance libre
  const p = me(), sid = uid(), ops = {};
  ex.forEach((x, i) => { const b = x.sets.reduce((m, s) => e1rm(s.kg, s.r) > e1rm(m.kg, m.r) ? s : m, x.sets[0]); ops[`mxml.${p}.${uid()}`] = { d, t, ex: x.ex, kg: b.kg || 0, reps: b.r, rs: x.sets.map(s => s.r), ks: x.sets.map(s => s.kg || 0), sets: x.sets.length, day: R.jour, nom: R.jour, sid, o: i, dur, coach: R.coach }; });
  if (p) MM()?.setMany?.(ops);
  const l = M.find(z => z.id === R.lien); if (l) { const k = (LS.get('tf_coach_i') || {}); k[R.lien] = ((R.k || 0) + 1) % Math.max(1, l.prog?.jours?.length || 1); LS.set('tf_coach_i', k); }
 }
 const lien = R.lien, role = R.role; R = null; LS.del('tf_coach_run'); ST.f = null; window.FB?.go?.('done');
 try { await api('event', { p_lien: lien, p_kind: 'seance', p_data: data }); if (data.douleur) await api('event', { p_lien: lien, p_kind: 'douleur', p_data: { zone: data.douleur, txt: data.note || '' } }); toast(role === 'coach' ? 'Séance enregistrée : ton élève la retrouve dans son historique' : 'Séance envoyée à ton coach'); }
 catch (e) { LS.set('tf_coach_q', [...(LS.get('tf_coach_q') || []), { lien, data }]); toast('Séance gardée : elle partira au retour du réseau'); }
 if (role === 'coach') { TT = 0; NAV = [{ scr: 'home', o: {} }, { scr: 'eleve', o: { id: lien } }]; await loadT(true); draw(); } else fermer();
}
// séances gardées sans réseau
async function flush() { const q = LS.get('tf_coach_q') || []; if (!q.length) return; const rest = []; for (const x of q) { try { await api('event', { p_lien: x.lien, p_kind: 'seance', p_data: x.data }); if (x.data.douleur) await api('event', { p_lien: x.lien, p_kind: 'douleur', p_data: { zone: x.data.douleur, txt: x.data.note || '' } }); } catch (e) { rest.push(x); } } LS.set('tf_coach_q', rest); }

/* ================= Élève ================= */
SCR.join = async o => {
 ST.jn = ST.jn || { code: o.code || '', pk: null };
 const j = ST.jn;
 if (j.pk) return shell(`${head('Programme de coach')}<div class="card co-pre"><div class="row"><span class="co-av" aria-hidden="true">${esc((j.pk.coach || '?')[0].toUpperCase())}</span><span class="grow"><b>${esc(j.pk.coach || 'Ton coach')}</b><small class="mut">${j.pk.jours ? 'te propose un programme' : 't’invite à le suivre'}</small></span></div>
  ${j.pk.jours ? `<h3>${esc(j.pk.nom || 'Programme')}</h3><p class="mut">${j.pk.jours} séance${j.pk.jours > 1 ? 's' : ''}</p>` : ''}
  <p class="mut">${j.pk.opts?.voir !== false ? `${esc(j.pk.coach || 'Ton coach')} verra tes séances faites (charges, ressenti, douleurs signalées). ` : ''}Ton poids et tes photos d’évolution restent privés. Tes repas aussi, sauf si tu choisis de les partager. <a href="confidentialite.html">Détails</a></p>${j.pk.opts?.protege !== false ? '<p class="mut">Programme protégé : il ne peut pas être copié ni repartagé.</p>' : ''}</div>
  <button class="p big" data-co="dojoin">Accepter et commencer</button><button class="big" data-co="back">Pas maintenant</button>`);
 shell(`${head('J’ai un code coach')}<label class="co-f">Code<input id="cocode" data-cf="code" value="${esc(j.code)}" autocapitalize="characters" autocomplete="off" placeholder="K7QP-2M" maxlength="9" enterkeyhint="go"></label>
 <button class="p big" data-co="peek">Continuer</button><p class="mut pt-fine">Ton coach te donne ce code. Il faut être connecté à ton compte Toque & Forme.</p>`);
};
SCR.mon = async o => {
 const l = M.find(z => z.id === o.id); if (!l) return back();
 const p = l.prog || {}, prot = l.opts?.protege !== false ? `${l.moi || who()} · ${fmtCode(l.code)}` : '', nx = ((LS.get('tf_coach_i') || {})[l.id] || 0) % Math.max(1, (p.jours || []).length);
 const N = (l.events || []).filter(e => ['retour', 'reponse'].includes(e.kind)).reverse().slice(0, 12);
 shell(`${head(p.nom || 'Mon programme', `Programme de ${l.coach}${prot ? ' · protégé' : ''}`)}
 <div class="card co-mesrdv"><b>Mes rendez-vous avec ${esc(l.coach)}</b>${mesRdv(l.id).map(rdvEleve).join('') + demEleve(l.id) || '<p class="mut">Aucun rendez-vous prévu.</p>'}${btnResa(l.id, 'p big')}${blocNotif()}</div>
 ${l.prog ? '' : `<div class="card"><p class="mut">${esc(l.coach)} ne t’a pas encore donné de programme.</p></div>`}
 ${(p.jours || []).map((j, k) => `<div class="card co-jv${k === nx ? ' co-next' : ''}"><div class="row"><b class="grow">${esc(j.l)}</b>${j.avec ? `<small class="co-avec">Avec ${esc(l.coach)}</small>` : ''}${k === nx ? '<small class="co-ok">Prochaine</small>' : ''}</div>
  ${(j.ex || []).map(x => `<div class="pt-li"><span class="grow">${esc(x.ex)}${x.note ? `<small>${esc(x.note)}</small>` : ''}</span><span>${esc(x.s)} × ${esc(x.r)}</span></div>`).join('')}
  <button class="${k === nx ? 'p ' : ''}big" data-co="startj" data-id="${l.id}" data-k="${k}">${j.avec ? 'Je la note moi-même' : 'Commencer'}</button></div>`).join('')}
 ${l.nutri?.kcal || l.nutri?.repas?.length ? `<div class="card"><b>Mon assiette, par ${esc(l.coach)}</b><p>${l.nutri.kcal ? `${esc(l.nutri.kcal)} kcal${l.nutri.p ? ` · ${esc(l.nutri.p)} g de protéines` : ''} par jour` : 'Ta journée type'}</p><button class="big" data-co="assiette" data-id="${l.id}">Voir mon assiette</button></div>` : ''}
 <div class="card"><b>Échanges avec ${esc(l.coach)}</b>${N.map(e => `<div class="co-msg co-${e.role}"><small>${e.role === 'coach' ? esc(l.coach) : 'Toi'} · ${dfr(e.created_at)}</small>${e.data?.note ? `<b>${e.data.note === 'revoir' ? 'À revoir' : 'Bien'}</b>` : ''}<p>${esc(e.data?.txt || '')}</p></div>`).join('') || '<p class="mut">Rien pour l’instant.</p>'}
  <label class="co-f">Répondre<input data-cf="rep" maxlength="300" placeholder="Merci !"></label><button class="big" data-co="rep" data-id="${l.id}">Envoyer</button></div>
 <button class="big" data-co="chat" data-id="${l.id}">Messages et photos</button>
 <div class="pt-box">${tg(l.repas_ok, 'repas_ok:' + l.id, `${l.coach} voit ma moyenne repas`, 'Calories et protéines sur 7 jours, rien d’autre')}</div>
 <button class="co-link co-red" data-co="quitter" data-id="${l.id}">Ne plus suivre ce coach</button>`, prot);
};

/* ---------- Cartes dans l'app ---------- */
// Muscu › Séance : le programme du coach en premier
function carte() {
 if (!M.length) return '';
 return M.map(l => { const p = l.prog || {}, J = p.jours || [], nx = ((LS.get('tf_coach_i') || {})[l.id] || 0) % Math.max(1, J.length), j = J[nx], r = (l.events || []).filter(e => e.kind === 'retour').at(-1);
  const rv = mesRdv(l.id)[0], att = RS.demandes.find(d => d.lien === l.id && d.statut === 'demande' && !fini(d)), rvTxt = (rv ? `<p class="co-rt"><b>Rendez-vous ${esc(jourCourt(rv.jour).toLowerCase())} à ${esc(rv.heure)}</b></p>` : '') + (att ? `<p class="co-rt">Demande envoyée : ${esc(jourCourt(att.jour).toLowerCase())} à ${esc(att.heure)}, en attente</p>` : '') + btnResa(l.id);
  if (l.pause) return `<div class="card co-card"><small class="co-badge">${svg(IC.lock, 14)} Programme de ${esc(l.coach)}</small><h3>En pause</h3><p class="mut">L’offre de ton coach est arrêtée. Ton historique reste là, et le programme revient dès qu’il la réactive.</p>${rvTxt}<div class="bar"><button data-co="mon" data-id="${l.id}">Voir les échanges</button></div></div>`;
  if (!l.prog) return `<div class="card co-card"><h3>Suivi par ${esc(l.coach)}</h3><p class="mut">Pas encore de programme. Messages et photos sont déjà possibles.</p>${rvTxt}<button data-co="mon" data-id="${l.id}">Ouvrir</button></div>`;
  return `<div class="card co-card"><small class="co-badge">${svg(IC.lock, 14)} Programme de ${esc(l.coach)}${l.opts?.protege !== false ? ' · protégé' : ''}</small><h3>${esc(j?.l || p.nom || 'Programme')}</h3>
  ${j ? `<p class="mut">${esc(p.nom || '')} · ${(j.ex || []).length} exercice${(j.ex || []).length > 1 ? 's' : ''}${j.avec ? ` · séance avec ${esc(l.coach)}` : ''}</p>` : ''}
  ${rvTxt}${r ? `<p class="co-rt"><b>${esc(l.coach)} : ${r.data?.note === 'revoir' ? 'À revoir' : 'Bien'}</b> « ${esc(r.data?.txt || '')} »</p>` : ''}
  <div class="bar">${j ? `<button class="p" data-co="startj" data-id="${l.id}" data-k="${nx}">${j.avec ? `Séance avec ${esc(l.coach)}` : 'Commencer'}</button>` : ''}<button data-co="mon" data-id="${l.id}">Voir le programme</button></div></div>`; }).join('');
}
// Aujourd'hui : le dernier retour du coach pas encore vu
function seanceCard() {
 const auj = new Date().toDateString();
 return M.map(l => { const J = l.prog?.jours || [], nx = ((LS.get('tf_coach_i') || {})[l.id] || 0) % Math.max(1, J.length), j = J[nx];
  if (l.pause || !j || (l.events || []).some(e => e.kind === 'seance' && new Date(e.created_at).toDateString() === auj)) return '';
  return `<div class="card tf-today"><div class="grow"><small>Ta séance avec le programme de ${esc(l.coach)}</small><b>${esc(j.l)}</b><span>${(j.ex || []).length} exercice${(j.ex || []).length > 1 ? 's' : ''}</span></div><button class="p" data-co="startj" data-id="${l.id}" data-k="${nx}">${j.avec ? 'Noter' : 'Commencer'}</button></div>`; }).join('');
}
function jourCard() {
 const vu = LS.get('tf_coach_vu') || {};
 const rv = mesRdv()[0];
 return (rv ? `<div class="card co-jr co-rvj"><small>Rendez-vous avec ${esc(rv.coach)}</small>${rdvEleve(rv)}${pushActif() ? '' : blocNotif()}</div>` : '') + seanceCard() + M.filter(l => l.nutri?.repas?.length).map(l => `<button class="card co-el co-as" data-co="assiette" data-id="${l.id}"><b>Mon assiette</b><small class="mut">Préparée par ${esc(l.coach)}</small></button>`).join('') + M.map(l => { const r = (l.events || []).filter(e => e.kind === 'retour').at(-1); if (!r || vu[l.id] >= r.id) return ''; const s = (l.events || []).find(e => e.id === r.data?.seance);
  return `<div class="card co-jr"><div class="row"><span class="co-av" aria-hidden="true">${esc((l.coach || '?')[0].toUpperCase())}</span><span class="grow"><b>${esc(l.coach)} a vu ta séance</b><small class="mut">${esc(s?.data?.jour || '')}</small></span><b class="co-ok">${r.data?.note === 'revoir' ? 'À revoir' : 'Bien'}</b></div><p>« ${esc(r.data?.txt || '')} »</p><div class="bar"><button data-co="vu" data-id="${l.id}" data-e="${r.id}">Merci !</button><button data-co="mon" data-id="${l.id}">Répondre</button></div></div>`; }).join('');
}
const liens = () => `${window.AB && !AB.coach ? '' : '<button data-co="open">Mode coach</button>'}<button data-co="joinopen">J’ai un code coach</button>${window.AN?.dispo() ? '<button data-an="open">Trouver un coach</button>' : ''}`;
// objectifs repas fixés par le coach (le plus récent l'emporte)
const obj = () => { const l = [...M].reverse().find(z => z.nutri?.kcal); return l ? { kcal: +l.nutri.kcal, p: +l.nutri.p || 0, coach: l.coach } : null; };

/* Moyenne repas sur 7 jours, une fois par jour, seulement si l'élève l'a accepté */
async function repasMoy() {
 const k = 'tf_coach_rp', d = today(); if (LS.get(k) === d) return;
 const L = M.filter(l => l.repas_ok); if (!L.length) return; const m = window.MX?.moyenne?.(7); if (!m || !m.jours) return;
 LS.set(k, d); for (const l of L) await api('event', { p_lien: l.id, p_kind: 'repas', p_data: { kcal: m.kcal, p: m.p, jours: m.jours } }).catch(() => {});
}

/* Alertes du coach quand l'app est ouverte (selon le niveau choisi pour chaque élève) */
let lastSeen = LS.get('tf_coach_ls') || 0;
async function veille() {
 if (!isCoach() || document.hidden || $('#co')) return;
 try { await loadT(true); } catch (e) { return; }
 const D = await api('demandes').catch(() => null);
 if (D) { const vues = LS.get('tf_coach_dm') || [], n = D.filter(d => !vues.includes(d.id)); LS.set('tf_coach_dm', D.map(d => d.id));
  if (n.length) { toast(`${n[0].nom} demande un rendez-vous : ${jourCourt(n[0].jour).toLowerCase()} à ${n[0].heure}`); window.FB?.go?.('set'); } }
 const nouveaux = T.events.filter(e => e.id > lastSeen && e.role === 'eleve'); if (!nouveaux.length) return;
 lastSeen = Math.max(...T.events.map(e => e.id)); LS.set('tf_coach_ls', lastSeen);
 const msgs = nouveaux.map(e => { const l = lienOf(e.lien), s = suiviOf(l), n = l?.nom || 'Un élève';
  if (e.kind === 'douleur') return `${n} signale une douleur : ${e.data?.zone || ''}`;
  if (e.kind === 'debut' && s.debut) return `${n} commence sa séance`;
  if (e.kind === 'serie' && s.serie) return `${n} : ${e.data?.ex} ${kg(e.data?.kg)} kg × ${e.data?.r}`;
  if (e.kind === 'seance' && s.fin) return `${n} a terminé ${e.data?.jour || 'sa séance'}`;
  if (e.kind === 'reponse') return `${n} t’a répondu`;
  if (e.kind === 'repas' && e.data?.kcal != null && s.repas && l?.nutri?.kcal && Math.abs(e.data.kcal - l.nutri.kcal) > l.nutri.kcal * .15) return `${n} : ${e.data.kcal} kcal en moyenne (objectif ${l.nutri.kcal})`;
  return ''; }).filter(Boolean);
 if (msgs.length) { toast(msgs.slice(-2).join(' · ')); window.FB?.go?.('set'); }
}

/* ---------- Actions ---------- */
document.addEventListener('click', async ev => {
 const b = ev.target.closest('[data-co]'); if (!b) return; const a = b.dataset.co, cur = NAV.at(-1);
 try {
 if (a === 'open') { NAV = []; ST = {}; return go('home'); }
 if (a === 'joinopen') { NAV = []; ST = {}; return go('join'); }
 if (a === 'back') { if (cur?.scr === 'run' && R) return toast('Termine ou arrête la séance d’abord'); if (cur?.scr === 'prog' && ST.dirty && !confirm('Quitter sans enregistrer le programme ?')) return; if (cur?.scr === 'prog') ST.p = null; if (cur?.scr === 'join') ST.jn = null; return back(); }
 if (a === 'retry') return draw();
 if (a === 'home') { NAV = [{ scr: 'home', o: {} }]; ST.sh = null; return draw(); }
 if (a === 'tufin') { try { localStorage.setItem('tf_coach_tuto', '1'); } catch { } return draw(); }
 if (a === 'chat') { ST.msg = ''; CH = null; return go('chat', { id: b.dataset.id }); }
 if (a === 'chatok') { await api('chat_ok', { p_lien: b.dataset.id }); return draw(); }
 if (a === 'msgsend') { const t = (ST.msg || '').trim(); if (!t) return toast('Écris ton message'); if (window.PROPRE && !window.PROPRE(t)) return toast('Ce message contient une insulte : reformule-le'); b.disabled = true; try { await api('msg_envoyer', { p_lien: b.dataset.id, p_texte: t }); ST.msg = ''; } finally { b.disabled = false; } return draw(); }
 if (a === 'msgsup') { if (!confirm('Supprimer ?')) return; await api('msg_suppr', { p_id: +b.dataset.v }); delete PH[b.dataset.v]; return draw(); }
 if (a === 'turevoir') { try { localStorage.removeItem('tf_coach_tuto'); } catch { } return draw(); }
 if (a === 'addeleve') { if (ST.fiches) { ST.fc = null; return go('client', { id: '', lien: '' }); }   // sa fiche d'abord : pas besoin de programme
  const P = T?.progs || []; if (!P.length) { ST.p = null; toast('Crée d’abord son programme, puis envoie-lui le code'); return go('prog', {}); } return P.length === 1 ? go('share', { id: P[0].id }) : go('choisir'); }
 if (a === 'choisir') return go('choisir');
 if (a === 'newprog') { ST.p = null; return go('prog', {}); }
 if (a === 'prog') { ST.p = null; return go('prog', { id: b.dataset.id }); }
 if (a === 'jour') { ST.j = +b.dataset.k; return draw(); }
 if (a === 'addjour') { const n = ST.p.jours.length; ST.p.jours.push({ l: 'Jour ' + String.fromCharCode(65 + n % 26), avec: false, ex: [] }); ST.j = n; ST.dirty = true; return draw(); }
 if (a === 'deljour') { if (!confirm('Retirer cette séance du programme ?')) return; ST.p.jours.splice(ST.j, 1); ST.j = 0; ST.dirty = true; return draw(); }
 if (a === 'avec') { ST.p.jours[ST.j].avec = b.dataset.v === '1'; ST.dirty = true; return draw(); }
 if (a === 'addex') { ST.q = ''; return go('pick'); }
 if (a === 'newex') { ST.ne = { n: (ST.q || '').trim(), note: '', vid: '' }; return go('newex'); }
 if (a === 'savex') { const x = window.MU?.creerEx?.(ST.ne); if (!x) return toast('Donne un nom à l’exercice'); ST.p.jours[ST.j].ex.push({ ex: x.n, s: 3, r: '10', rest: 90, own: 1, ...(x.note ? { note: x.note } : {}), ...(x.vid ? { vid: x.vid } : {}) }); ST.dirty = true; NAV.pop(); return back(); }
 if (a === 'pickex' || a === 'pickown') { const n = a === 'pickown' ? ST.q.trim() : b.dataset.v, m = window.MU?.monEx?.(n), own = a === 'pickown' || !!m; ST.p.jours[ST.j].ex.push({ ex: n, s: 3, r: '10', rest: 90, ...(own ? { own: 1 } : {}), ...(m?.note ? { note: m.note } : {}), ...(m?.vid ? { vid: m.vid } : {}) }); ST.dirty = true; return back(); }
 if (a === 'exdel') { ST.p.jours[ST.j].ex.splice(+b.dataset.k, 1); ST.dirty = true; return draw(); }
 if (a === 'exup') { const E = ST.p.jours[ST.j].ex, k = +b.dataset.k; [E[k - 1], E[k]] = [E[k], E[k - 1]]; ST.dirty = true; return draw(); }
 if (a === 'saveprog') {
  const p = ST.p; if (!p.nom.trim()) return toast('Donne un nom au programme'); if (!p.jours.some(j => j.ex.length)) return toast('Ajoute au moins un exercice');
  p.jours.forEach(j => j.ex.forEach(x => { x.s = Math.max(1, Math.round(num(x.s)) || 3); x.rest = Math.round(num(x.rest)) || 0; x.pct = Math.min(100, Math.round(num(x.pct))) || 0; if (!x.pct) delete x.pct; if (x.vid && !/^https:\/\//.test(x.vid)) delete x.vid; }));
  if (window.PROPRE && !window.PROPRE(JSON.stringify(p))) return toast('Ce programme contient une insulte : reformule-le');
  b.disabled = true; const id = await api('prog_save', { p_id: ST.pid, p_data: p }); ST.dirty = false; toast(ST.pid ? 'Programme enregistré : tes élèves ont la nouvelle version' : 'Programme créé');
  await loadT(true); ST.p = null; NAV[NAV.length - 1] = { scr: 'prog', o: { id } }; return draw(); }
 if (a === 'copyprog') { const c = structuredClone(ST.p); c.nom = `${c.nom} (copie)`; ST.p = null; NAV[NAV.length - 1] = { scr: 'prog', o: { copie: c } }; draw(); return toast('Copie prête : adapte-la puis crée-la'); }
 if (a === 'archprog') { if (!confirm('Ranger ce programme ? Tes élèves qui le suivent le gardent.')) return; await api('prog_archive', { p_id: cur.o.id }); ST.p = null; await loadT(true); return back(); }
 if (a === 'share') { ST.sh = null; return go('share', { id: b.dataset.id || cur.o.id }); }
 if (a === 'tg' && cur?.scr === 'share') { const k = b.dataset.k; ST.sh[k] = !ST.sh[k]; return draw(); }
 if (a === 'mkcode') { const s = ST.sh; s.busy = true; draw(); try { s.code = await api('code', { p_prog: s.id, p_opts: { un: s.un, protege: s.protege, voir: s.voir, repartage: s.repartage }, p_coach_nom: coachNom() }); } finally { s.busy = false; } TT = 0; return draw(); }
 if (a === 'sendcode') { const c = fmtCode(ST.sh.code), t = `${coachNom()} t’envoie un programme sur Toque & Forme. Dans l’app : Muscu › « J’ai un code coach », puis entre le code ${c}.`, url = `${window.APP_URL || location.origin + location.pathname}#coach=${ST.sh.code}`;
  if (navigator.share) { try { await navigator.share({ text: t, url }); return; } catch (e) { if (e?.name === 'AbortError') return; } }
  return (navigator.clipboard?.writeText(t + ' ' + url) || Promise.reject()).then(() => toast('Message copié')).catch(() => toast('Code : ' + c)); }
 if (a === 'revoq') { const l = lienOf(b.dataset.id); if (!confirm(b.dataset.el ? `Retirer l’accès à ${l?.nom || 'cet élève'} ? Le programme disparaîtra de son téléphone.` : 'Retirer ce code ? Il ne marchera plus.')) return; await api('lien_set', { p_lien: b.dataset.id, p_patch: { revoque: true } }); toast(b.dataset.el ? 'Accès retiré' : 'Code retiré'); await loadT(true); if (b.dataset.el) { NAV = [{ scr: 'home', o: {} }]; } return draw(); }
 if (a === 'notifon') { if (await Notification.requestPermission() !== 'granted') { toast('Notifications refusées'); } else { b.disabled = true; await abonner(); toast('Notifications activées'); } if (cur) return draw(); return MM()?.rerender?.(); }
 if (a === 'notifoff') { await desabonner(); toast('Notifications désactivées sur ce téléphone'); if (cur) return draw(); return MM()?.rerender?.(); }
 if (a === 'ics') { const m = RV.find(r => r.id === b.dataset.id), c = !m && (ST.rdv || []).find(r => r.id === b.dataset.id); if (m) versCalendrier(m, m.coach); else if (c) versCalendrier(c, nomRdv(c)); return; }
 if (a === 'agenda') { ST.cj = ST.cm = null; return go('agenda'); }
 if (a === 'calj') { ST.cj = b.dataset.v; await draw(); return $(`#co [data-co=calj][data-v="${ST.cj}"]`)?.focus?.({ preventScroll: true }); }
 if (a === 'calm') { const [y, m] = ST.cm.split('-').map(Number), n = ymd(new Date(y, m - 1 + +b.dataset.v, 1)); ST.cm = n.slice(0, 7); ST.cj = today().startsWith(ST.cm) ? today() : n; return draw(); }
 if (a === 'dispo') { ST.dp = null; return go('dispo'); }
 if (a === 'dpadd') { if (ST.dp.plages.length >= 21) return; ST.dp.plages.push({ j: 2, de: '17:00', a: '20:00' }); return draw(); }
 if (a === 'dpdel') { ST.dp.plages.splice(+b.dataset.k, 1); return draw(); }
 if (a === 'tg' && b.dataset.k === 'dispo') { ST.dp.actif = !ST.dp.actif; return draw(); }
 if (a === 'dpsave') { const d = ST.dp; if (d.plages.some(p => !p.de || !p.a || p.de >= p.a)) return toast('Vérifie les heures : la fin doit être après le début'); if (d.plages.some(p => minutes(p.a) - minutes(p.de) < +d.duree)) return toast('Une plage est plus courte que la séance');
  b.disabled = true; await api('dispo_save', { p_data: { plages: d.plages, duree: +d.duree, lieu: d.lieu, actif: d.actif, tz: Intl.DateTimeFormat().resolvedOptions().timeZone } }); ST.dp = null; toast(d.actif && d.plages.length ? 'Tes élèves peuvent réserver' : 'Réservation fermée'); return back(); }
 if (a === 'demok' || a === 'demnon') { const oui = a === 'demok'; if (!oui && !confirm('Refuser cette demande ?')) return; b.disabled = true;
  try { await api('resa_repondre', { p_id: b.dataset.id, p_ok: oui }); toast(oui ? 'Rendez-vous ajouté à ton agenda' : 'Demande refusée'); } finally { await loadRdv(); draw(); } return; }
 if (a === 'resa') { ST.cr = null; if (!$('#co')) NAV = []; return go('resa', { id: b.dataset.id }); }
 if (a === 'prendre') { const l = M.find(z => z.id === b.dataset.id), j = b.dataset.j, h = b.dataset.h; if (!confirm(`Demander ${jourLong(j).toLowerCase()} à ${h} à ${l.coach} ?`)) return; b.disabled = true;
  try { await api('resa', { p_lien: l.id, p_jour: j, p_heure: h }); } catch (e) { ST.cr = null; await draw(); throw e; }
  ST.cr = null; toast(`Demande envoyée à ${l.coach}`); await loadRv(); return NAV.length > 1 ? back() : (NAV = [{ scr: 'mon', o: { id: l.id } }], draw()); }
 if (a === 'resano') { if (!confirm('Annuler ce rendez-vous ?')) return; await api('resa_annuler', { p_id: b.dataset.id }); RV = RV.filter(r => r.id !== b.dataset.id); LS.set('tf_coach_rv', RV); RS.demandes = RS.demandes.filter(r => r.id !== b.dataset.id); LS.set('tf_coach_rs', RS); toast('Annulé'); await loadRv(); planifier(); return $('#co') ? draw() : MM()?.rerender?.(); }
 if (a === 'rdvnew') { ST.rd = null; return go('rdv', { qui: b.dataset.qui || '', jour: cur?.scr === 'agenda' ? ST.cj : '' }); }
 if (a === 'rdv') { ST.rd = null; return go('rdv', { id: b.dataset.id }); }
 if (a === 'rdvsave') { const d = ST.rd, o = cur.o, [t, id] = d.qui.split(':'), nom = d.qui === 'x' ? d.nom.trim() : (quiListe().find(x => x[0] === d.qui)?.[1] || '').trim();
  if (!nom) return toast(d.qui === 'x' ? 'Indique son nom' : 'Choisis l’élève'); if (!d.jour) return toast('Choisis le jour'); if (!d.heure) return toast('Choisis l’heure');
  const debut = minutes(d.heure), pris = [...(ST.rdv || []), ...(ST.dem || [])].find(r => r.id !== o.id && r.jour === d.jour && minutes(r.heure) < debut + +d.duree && debut < minutes(r.heure) + r.duree);
  if (pris && !confirm(`Tu as déjà ${nomRdv(pris)} à ${pris.heure}. Garder les deux ?`)) return;
  b.disabled = true; await api('rdv_save', { p_id: o.id || null, p_data: { lien: t === 'l' ? id : t === 'f' ? ST.fiches?.find(f => f.id === id)?.lien || '' : '', fiche: t === 'f' ? id : '', nom, jour: d.jour, heure: d.heure, duree: +d.duree, lieu: d.lieu, note: d.note } });
  await loadRdv(); ST.cj = d.jour; ST.cm = d.jour.slice(0, 7); ST.rd = null; toast('Rendez-vous enregistré'); return back(); }
 if (a === 'rdvsuppr') { if (!confirm('Annuler ce rendez-vous ?')) return; await api('rdv_save', { p_id: cur.o.id, p_data: { annule: true } }); LS.set('tf_coach_ag', (ST.rdv || []).filter(r => r.id !== cur.o.id)); await loadRdv(); ST.rd = null; toast('Rendez-vous annulé'); return back(); }
 if (a === 'eleve') { ST.ft = 'fiche'; return go('eleve', { id: b.dataset.id }); }
 if (a === 'ft') { ST.ft = b.dataset.v; return draw(); }
 if (a === 'plats') return go('plats', { id: b.dataset.id, k: +b.dataset.k });
 if (a === 'setplat') { poserPlat(ST.nd.repas[+b.dataset.k], b.dataset.v); return back(); }
 if (a === 'invit') return go('invit', { id: b.dataset.id });
 if (a === 'client') { ST.fc = null; return go('client', { id: b.dataset.id || '', lien: b.dataset.lien || '' }); }
 if (a === 'fcsave') { const d = ST.fc, o = cur.o; if (!d.nom.trim()) return toast('Indique son nom'); b.disabled = true;
  const id = await api('fiche_save', { p_id: o.id || ST.fiches.find(x => o.lien && x.lien === o.lien)?.id || null, p_data: { nom: d.nom, email: d.email, tel: d.tel, objectif: d.objectif, notes: d.notes, ...(o.lien ? { lien: o.lien } : {}) } });
  const neuf = !ST.fiches.some(x => x.id === id); await loadFiches(); o.id = id; toast(neuf ? 'Élève ajouté' : 'Fiche enregistrée'); return draw(); }
 if (a === 'fcinvite') { b.disabled = true; await api('fiche_inviter', { p_id: cur.o.id, p_coach_nom: coachNom() }); await loadFiches(); TT = 0; return draw(); }
 if (a === 'fcsend') { const code = b.dataset.v, t = `${coachNom()} t’invite à le suivre sur Toque & Forme. Dans l’app : Muscu › « J’ai un code coach », puis entre le code ${fmtCode(code)}.`, url = `${window.APP_URL || location.origin + location.pathname}#coach=${code}`;
  if (navigator.share) { try { await navigator.share({ text: t, url }); return; } catch (e) { if (e?.name === 'AbortError') return; } }
  return (navigator.clipboard?.writeText(t + ' ' + url) || Promise.reject()).then(() => toast('Message copié')).catch(() => toast('Code : ' + fmtCode(code))); }
 if (a === 'fcsuppr') { if (!confirm('Supprimer cette fiche ? Ses coordonnées, vos messages et ses photos sont effacés, et son accès est retiré.')) return; await api('fiche_suppr', { p_id: cur.o.id }); ST.fc = null; await loadFiches(); await loadT(true); NAV = [{ scr: 'home', o: {} }]; toast('Fiche supprimée'); return draw(); }
 if (a === 'niv') { const l = lienOf(b.dataset.id); l.suivi = { niveau: b.dataset.v }; draw(); return api('lien_set', { p_lien: l.id, p_patch: { suivi: l.suivi } }); }
 if (a === 'tg' && cur?.scr === 'eleve' && b.dataset.k.startsWith('al:')) { const l = lienOf(cur.o.id), k = b.dataset.k.slice(3), s = suiviOf(l); l.suivi = { ...(l.suivi || {}), niveau: s.niveau, [k]: !s[k] }; draw(); return api('lien_set', { p_lien: l.id, p_patch: { suivi: l.suivi } }); }
 if (a === 'savenutri') { const l = lienOf(b.dataset.id), d = draftNutri(l), repas = d.repas.filter(r => r.n.trim()).map(r => ({ ...r, n: r.n.trim().slice(0, 80), q: String(r.q || '').trim().slice(0, 80), k: Math.round(num(r.k)) || 0, p: Math.round(num(r.p)) || 0 }));
  const n = { kcal: Math.round(num(d.kcal)) || 0, p: Math.round(num(d.p)) || 0, ...(repas.length ? { repas } : {}), ...(d.mot.trim() ? { mot: d.mot.trim().slice(0, 300) } : {}) };
  await api('lien_set', { p_lien: l.id, p_patch: { nutri: n } }); l.nutri = n; ST.nd = null; toast(n.kcal || repas.length ? 'Envoyé' : 'Programme alimentaire retiré'); return draw(); }
 if (a === 'assiette') { if (!$('#co')) NAV = []; return go('assiette', { id: b.dataset.id }); }
 if (a === 'coche') { const l = M.find(z => z.id === b.dataset.id), r = l?.nutri?.repas?.find(x => x.m === b.dataset.m); if (!r) return; const src = srcRepas(l, r.m);
  if (window.MX?.has?.(src)) window.MX.unquick(src); else window.MX?.quick?.({ meal: r.m, name: r.q ? `${r.n} (${qte(r)})` : r.n, kcal: +r.k || 0, p: +r.p || 0, c: +r.c || 0, f: +r.f || 0, src }); envoyerCoches(l); return draw(); }
 if (a === 'courses') { const l = M.find(z => z.id === b.dataset.id), plats = (l?.nutri?.repas || []).filter(r => r.id).map(r => ({ id: r.id })); if (!plats.length) return; fermer(); return window.RP?.importSemaine?.({ plats }, null, l.coach); }
 if (a === 'semaine') { if (window.RP?.shareWeek) { fermer(); return RP.shareWeek(); } return toast('Choisis d’abord tes plats dans Repas'); }
 if (a === 'mot') { const t = $('[data-cf=mot]')?.value.trim(); if (!t) return toast('Écris ton message avant d’envoyer'); await api('event', { p_lien: b.dataset.id, p_kind: 'retour', p_data: { txt: t } }); toast('Envoyé'); await loadT(true); return draw(); }
 if (a === 'seance') { return go('seance', { id: b.dataset.id, e: b.dataset.e }); }
 if (a === 'rnote') { ST.rt.note = b.dataset.v; return draw(); }
 if (a === 'phr') { const ta = $('[data-cf=rtxt]'); ST.rt.txt = ((ta?.value || '').trim() + ' ' + b.dataset.v).trim(); return draw(); }
 if (a === 'sendrt') { ST.rt.txt = $('[data-cf=rtxt]')?.value.trim() || ''; await api('event', { p_lien: b.dataset.id, p_kind: 'retour', p_data: { seance: ST.rt.e, note: ST.rt.note, txt: ST.rt.txt } }); toast('Retour envoyé'); ST.rt = null; await loadT(true); return back(); }
 if (a === 'salle') { const l = lienOf(b.dataset.id), p = progOf(l.prog)?.data; if (!p) return toast('Donne-lui d’abord un programme'); ST.sal = { l, p }; return go('salle', { id: l.id }); }
 if (a === 'salj') { const { l, p } = ST.sal, k = +b.dataset.k; startRun({ id: l.id, prog: p, opts: {}, coach: coachNom() }, k, 'coach'); R.nomEl = l.nom; saveR(); return draw(); }
 // séance
 if (a === 'valset') { const x = R.ex[R.i], k = num($('[data-cr=kg]')?.value), r = Math.round(num($('[data-cr=rr]')?.value)); if (!r) return toast('Indique les reps faites'); x.sets.push({ kg: k, r }); x.kg = k; x.rr = String(r); const sn = $('[data-cr=sn]')?.value.trim(); if (sn) (x.notes = x.notes || []).push(sn); saveR(); window.FB?.go?.('set');
  if (R.role === 'eleve') api('event', { p_lien: R.lien, p_kind: 'serie', p_data: { jour: R.jour, ex: x.ex, kg: k, r, n: x.sets.length } }).catch(() => {});
  if (x.rest) window.MU?.rest?.(x.rest);
  if (x.sets.length >= (+x.s || 99) && R.i + 1 < R.ex.length) { R.i++; saveR(); } return draw(); }
 if (a === 'undoset') { R.ex[R.i].sets.pop(); saveR(); return draw(); }
 if (a === 'prevex') { R.i = Math.max(0, R.i - 1); saveR(); return draw(); }
 if (a === 'nextex') { if (R.i + 1 < R.ex.length) { R.i++; saveR(); return draw(); } ST.f = null; return go('fin'); }
 if (a === 'quitrun') { if (!confirm('Arrêter la séance sans l’enregistrer ?')) return; R = null; LS.del('tf_coach_run'); return NAV.length > 1 && NAV[0].scr === 'home' ? (NAV = [{ scr: 'home', o: {} }], draw()) : fermer(); }
 if (a === 'ress') { ST.f.ress = b.dataset.v; return draw(); }
 if (a === 'zone') { ST.f.zone = ST.f.zone === b.dataset.v ? '' : b.dataset.v; return draw(); }
 if (a === 'endrun') { ST.f.note = $('[data-cf=fnote]')?.value || ''; b.disabled = true; return endRun(); }
 // élève
 if (a === 'peek') { const c = ($('#cocode')?.value || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); if (c.length < 5) return toast('Entre le code donné par ton coach'); ST.jn.code = c; b.disabled = true;
  try { const pk = await api('peek', { p_code: c }); if (pk.moi) return toast('C’est ton propre code : envoie-le à ton élève'); ST.jn.pk = pk; } catch (e) { b.disabled = false; return toast(/inconnu/.test(e.message) ? 'Code inconnu : vérifie-le avec ton coach' : /utilis/.test(e.message) ? 'Ce code a déjà été utilisé par un autre élève' : e.message); } return draw(); }
 if (a === 'dojoin') { b.disabled = true; const id = await api('join', { p_code: ST.jn.code, p_nom: who() }); ST.jn = null; await loadM(); toast('Programme ajouté'); NAV = []; return go('mon', { id }); }
 if (a === 'mon') { const vu = LS.get('tf_coach_vu') || {}, l = M.find(z => z.id === b.dataset.id), r = (l?.events || []).filter(e => e.kind === 'retour').at(-1); if (r) { vu[l.id] = r.id; LS.set('tf_coach_vu', vu); } if (!$('#co')) NAV = []; return go('mon', { id: b.dataset.id }); }
 if (a === 'startj') { const l = M.find(z => z.id === b.dataset.id); if (!l) return; if (R && !confirm('Une séance est déjà commencée. La remplacer ?')) return; return startRun(l, +b.dataset.k, 'eleve'); }
 if (a === 'rep') { const t = $('[data-cf=rep]')?.value.trim(); if (!t) return toast('Écris ta réponse avant d’envoyer'); const l = M.find(z => z.id === b.dataset.id), r = (l.events || []).filter(e => e.kind === 'retour').at(-1); await api('event', { p_lien: l.id, p_kind: 'reponse', p_data: { txt: t, seance: r?.data?.seance } }); toast('Envoyé'); await loadM(); return draw(); }
 if (a === 'vu') { const vu = LS.get('tf_coach_vu') || {}; vu[b.dataset.id] = +b.dataset.e; LS.set('tf_coach_vu', vu); api('event', { p_lien: b.dataset.id, p_kind: 'reponse', p_data: { txt: 'Merci !' } }).catch(() => {}); return MM()?.rerender?.(); }
 if (a === 'tg' && b.dataset.k.startsWith('coches:')) { const id = b.dataset.k.slice(7), C = LS.get('tf_coach_coches') || {}; C[id] = !C[id]; LS.set('tf_coach_coches', C); const l = M.find(z => z.id === id); if (l) envoyerCoches(l); return draw(); }
 if (a === 'tg' && b.dataset.k.startsWith('repas_ok:')) { const id = b.dataset.k.split(':')[1], l = M.find(z => z.id === id); l.repas_ok = !l.repas_ok; LS.set('tf_coach_m', M); draw(); await api('eleve_set', { p_lien: id, p_patch: { repas_ok: l.repas_ok } }); LS.del('tf_coach_rp'); return repasMoy(); }
 if (a === 'quitter') { if (!confirm('Ne plus suivre ce coach ? Son programme sera retiré de ton téléphone.')) return; await api('eleve_set', { p_lien: b.dataset.id, p_patch: { quitter: true } }); await loadM(); return fermer(); }
 } catch (e) { b.disabled = false; toast(/réseau|fetch|Failed/i.test(e.message) ? 'Pas de réseau : réessaie dans un instant' : e.message); }
});
SCR.salle = async o => {
 const { l, p } = ST.sal || {}; if (!l) return back();
 shell(`${head('Coacher en salle', `${l.nom || 'Élève'} · ${p.nom}`)}<p>Choisis la séance. Tu notes les charges et les reps, ${esc(l.nom || 'ton élève')} la retrouve dans son historique à la fin.</p>
 ${p.jours.map((j, k) => `<button class="card co-el" data-co="salj" data-k="${k}"><b>${esc(j.l)}</b><small class="mut">${j.ex.length} exercice${j.ex.length > 1 ? 's' : ''}${j.avec ? ' · prévue avec toi' : ''}</small></button>`).join('')}`);
};
document.addEventListener('input', e => {
 const t = e.target, cur = NAV.at(-1); if (!t.closest?.('#co')) return;
 if (t.dataset.dp && ST.dp) { const k = t.dataset.dp; if (t.dataset.k != null) ST.dp.plages[+t.dataset.k][k] = k === 'j' ? +t.value : t.value; else ST.dp[k] = t.value; return; }
 if (t.dataset.cf?.startsWith('ne-')) { ST.ne[t.dataset.cf.slice(3)] = t.value; return; }
 if (t.dataset.cf === 'msg') { ST.msg = t.value; return; }
 if (t.dataset.cf?.startsWith('fc-') && ST.fc) { ST.fc[t.dataset.cf.slice(3)] = t.value; return; }
 if (t.dataset.cf?.startsWith('rd-') && ST.rd) { ST.rd[t.dataset.cf.slice(3)] = t.value; return; }
 if (t.dataset.cf === 'pq') { const z = $('#coplist'); if (z) z.innerHTML = platsListe(+t.dataset.k, t.value); return; }
 if (t.dataset.cf === 'pnom') { ST.p.nom = t.value; ST.dirty = true; }
 else if (t.dataset.cf === 'parSem') { ST.p.parSem = Math.round(num(t.value)) || ''; ST.dirty = true; }
 else if (t.dataset.cf === 'jl') { ST.p.jours[ST.j].l = t.value; ST.dirty = true; }
 else if (t.dataset.cx) { ST.p.jours[ST.j].ex[+t.dataset.k][t.dataset.cx] = t.value; ST.dirty = true; }
 else if (t.dataset.cf === 'q') { ST.q = t.value; const L = exSearch(t.value); $('#copl').innerHTML = pickList(t.value, L, L.some(x => norm(x) === norm(t.value))); }
 else if (t.dataset.cf === 'nom') LS.set('tf_coach_nom', t.value.trim().slice(0, 40));
 else if (t.dataset.cf === 'nk' && ST.nd) ST.nd.kcal = t.value;
 else if (t.dataset.cf === 'np' && ST.nd) ST.nd.p = t.value;
 else if (t.dataset.cf === 'nmot' && ST.nd) ST.nd.mot = t.value;
 else if (t.dataset.cm && ST.nd) { const r = ST.nd.repas[+t.dataset.k]; r[t.dataset.cm] = t.value;
  const mets = () => ['q', 'k', 'p'].forEach(k => { const i = $(`#co [data-cm=${k}][data-k="${t.dataset.k}"]`); if (i && i !== t) i.value = r[k] ?? ''; });
  const lab = () => { const i = $(`#co [data-cm=q][data-k="${t.dataset.k}"]`); if (i) { i.parentNode.firstChild.textContent = r.id ? 'Grammes cuits' : 'Quantité'; i.placeholder = r.id ? '' : '300 g'; } };
  if (t.dataset.cm === 'n') { const d = window.RP?.plats?.().find(x => norm(x.nom) === norm(t.value));
   if (d) { Object.assign(r, { id: d.id, q: String(d.g || ''), k: d.k, p: d.p, c: d.c, base: { g: d.g, k: d.k, p: d.p, c: d.c } }); mets(); lab(); }
   else if (r.id) { delete r.id; delete r.c; delete r.base; r.q = ''; mets(); lab(); } }
  // grammes d'un plat de l'app : calories et protéines suivent la quantité
  else if (t.dataset.cm === 'q' && r.id) { const base = r.base || window.RP?.plats?.().find(x => x.id === r.id), g = num(t.value);
   if (base?.g && g) { const x = g / base.g; Object.assign(r, { k: Math.round(base.k * x), p: Math.round(base.p * x), c: Math.round((base.c || 0) * x), base: { g: base.g, k: base.k, p: base.p, c: base.c } }); mets(); } }
  const tot = $('#cotot'); if (tot) tot.textContent = totTxt(ST.nd); }
 else if (t.dataset.cr && R) { R.ex[R.i][t.dataset.cr] = t.value; saveR(); }
 else if (t.dataset.cf === 'code' && ST.jn) ST.jn.code = t.value;
 else if (t.dataset.cf === 'rtxt' && ST.rt) ST.rt.txt = t.value;
 else if (t.dataset.cf === 'fnote' && ST.f) ST.f.note = t.value;
});
document.addEventListener('change', async e => {
 const t = e.target; if (t.dataset?.cf === 'photo') { const f = t.files?.[0], o = NAV.at(-1)?.o; t.value = ''; if (f && o) photoEnvoi(f, o); return; }
 if (t.dataset?.cf === 'rd-qui' && ST.rd) { ST.rd.qui = t.value; return draw(); }
 if (t.dataset?.cf !== 'lprog') return; const cur = NAV.at(-1), l = lienOf(cur.o.id);
 try { await api('lien_set', { p_lien: l.id, p_patch: { prog: t.value } }); l.prog = t.value; toast(`${l.nom || 'L’élève'} a maintenant ce programme`); } catch (er) { toast(er.message); }
});
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'cocode') $('[data-co=peek]')?.click(); if (e.key === 'Escape' && $('#co') && !R) $('#co [data-co=back]')?.click(); });

/* ---------- Protection : flou hors de l'app, pas de copie ---------- */
const flou = on => $('#co.co-prot')?.classList.toggle('co-hid', on);
document.addEventListener('visibilitychange', () => { flou(document.hidden); if (!document.hidden) { flush(); if (M.length || LS.get('tf_coach_m')) loadM(); } });
window.addEventListener('blur', () => flou(true)); window.addEventListener('focus', () => flou(false));
['copy', 'cut', 'contextmenu', 'dragstart'].forEach(k => document.addEventListener(k, e => { if (e.target.closest?.('#co.co-prot')) e.preventDefault(); }));
// version App Store : l'app native signale une capture d'écran (iPhone) ; le coach est prévenu
window.addEventListener('tf-capture', () => { if (!$('#co.co-prot') || !R) return; api('event', { p_lien: R.lien, p_kind: 'capture', p_data: { jour: R.jour } }).catch(() => {}); toast('Capture d’écran repérée : ton coach en sera informé'); });

// L'import (coachimport.js) dessine ses écrans avec les mêmes briques
const remplace = (scr, o = {}) => { while (NAV.length > 1 && /^imp/.test(NAV.at(-1).scr)) NAV.pop(); if (NAV.at(-1)?.scr === scr) NAV[NAV.length - 1] = { scr, o }; else NAV.push({ scr, o }); draw(); };
/* ---------- Démarrage ---------- */
function boot() {
 const m = location.hash.match(/^#coach=([A-Za-z0-9-]+)/); if (m) { LS.set('tf_coach_code', m[1]); history.replaceState(null, '', location.pathname); }
 const t = setInterval(() => { if (!MM()?.tf || !window.MX?.ready?.()) return; clearInterval(t);
  loadM().then(() => { flush(); repasMoy(); if (isCoach()) loadRdv(); if (pushActif()) abonner().catch(() => {}); const c = LS.get('tf_coach_code'); if (c) { LS.del('tf_coach_code'); NAV = []; ST = { jn: { code: c, pk: null } }; go('join'); } else if (R) { NAV = [{ scr: 'run', o: {} }]; draw(); } });
  setInterval(veille, 60000); veille(); }, 800);
}
boot();
window.CO = { _ui: { ouvrir: s => { NAV = []; ST = {}; go(s); }, SCR, shell, head, go, back, remplace, redraw: draw, esc, norm, api, toast, svg, IC, loadFiches, loadT, get ST() { return ST; }, get T() { return T; } }, carte, jourCard, liens, obj, open: () => { NAV = []; ST = {}; go('home'); }, join: c => { NAV = []; ST = { jn: { code: c || '', pk: null } }; go('join'); }, get M() { return M; }, _bilan: bilan, _set: (t, m) => { if (t) { T = t; TT = Date.now(); } if (m) { M = m; } } };
})();
