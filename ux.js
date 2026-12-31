/* Toque & Forme — ergonomie : ajout rapide (+), menu du profil, prochaine action d'Aujourd'hui,
   question de départ (cuisine / muscu / course), jour de course, mode cuisine et plan du dimanche. */
(() => {
'use strict';
const MM = () => window.MM, S = () => MM()?.S || {};
const $ = s => document.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const svg = (d, s = 22) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const fmt = n => Math.round(n).toLocaleString('fr-FR');
const z = n => String(n).padStart(2, '0');
const ymd = d => `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`;
const today = () => ymd(new Date());
const me = () => window.MX?.me?.() || '';
const prof = () => S().mxp?.[me()] || {};
const IC = {
 meal: '<path d="M4 13h16a8 8 0 0 1-16 0z"/><path d="M9 9c0-1.5 1-2 1-3.5M13 9c0-1.5 1-2 1-3.5"/>',
 scan: '<path d="M4 7V5a1 1 0 0 1 1-1h2M17 4h2a1 1 0 0 1 1 1v2M20 17v2a1 1 0 0 1-1 1h-2M7 20H5a1 1 0 0 1-1-1v-2"/><path d="M8 8v8M11 8v8M14 8v8M16.5 8v8"/>',
 cart: '<path d="M2.5 4h2.6l2.4 11.2h10.3L20.5 7.5H6"/><circle cx="9.5" cy="19.6" r="1.5"/><circle cx="16.8" cy="19.6" r="1.5"/>',
 scale: '<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M9 10a3 3 0 0 1 6 0"/><path d="m12 10 1.2-1.6"/>',
 muscu: '<path d="M6.5 7v10M17.5 7v10M3.5 9.5v5M20.5 9.5v5M6.5 12h11"/>',
 water: '<path d="M12 3.5s6 6.4 6 10.5a6 6 0 0 1-12 0c0-4.1 6-10.5 6-10.5z"/>',
 prog: '<path d="M4 19h16"/><path d="M7 16v-5M12 16V7M17 16v-8"/>',
 obj: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r=".8" fill="currentColor"/>',
 reg: '<path d="M5 7h8M17 7h2M5 17h2M11 17h8"/><circle cx="15" cy="7" r="2.2"/><circle cx="9" cy="17" r="2.2"/><path d="M5 12h3M12 12h7"/><circle cx="10" cy="12" r="2.2"/>',
 user: '<circle cx="12" cy="8.5" r="3.5"/><path d="M5 20a7 7 0 0 1 14 0"/>',
 x: '<path d="M6 6l12 12M18 6 6 18"/>',
 run: '<circle cx="14.5" cy="4.5" r="1.8"/><path d="m9 20 2.5-5 3 2.5V21M7 11.5 10 9l3.5.5 2 3 3 1"/><path d="m11.5 15-1-4"/>',
 pot: '<path d="M4 10h16v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z"/><path d="M2 10h2M20 10h2M9 6.5c0-1 .8-1.5.8-2.5M14 6.5c0-1 .8-1.5.8-2.5"/>',
 clock: '<circle cx="12" cy="12" r="8"/><path d="M12 8v4l2.5 2"/>',
 chev: '<path d="m9 6 6 6-6 6"/>', back: '<path d="m15 6-6 6 6 6"/>', check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>'
};

/* ---------- Ce que la personne vient chercher (une fois par profil) ---------- */
const BUTS = [['cuis', 'Je cuisine pour la maison', 'Repas de la semaine, portions et courses', IC.pot], ['muscu', 'Je fais de la muscu', 'Séances guidées et charges qui progressent', IC.muscu], ['course', 'Je cours', 'Manger ce qu’il faut les jours de course', IC.run]];
const buts = () => Array.isArray(prof().but) ? prof().but : null;
const has = k => !buts() || buts().includes(k);
let PICK = null;
function butCard() {
 if (!me() || buts() || !window.MX?.hasTargets?.()) return '';
 PICK = PICK || ['cuis'];
 return `<div class="card ux-but"><h3>Personnalise ton app</h3><p class="mut">Coche ce qui te concerne, l’app met en avant ce qui t’est utile.</p>
 <div class="ux-bc">${BUTS.map(([k, , , i]) => `<button class="ux-chip ${PICK.includes(k) ? 'on' : ''}" data-ux="but" data-v="${k}" aria-pressed="${PICK.includes(k)}">${svg(PICK.includes(k) ? IC.check : i, 18)}${({ cuis: 'Je cuisine', muscu: 'Je fais de la muscu', course: 'Je cours' })[k]}</button>`).join('')}</div>
 <p class="tf-manque">Coche au moins une réponse.</p><button class="p" data-ux="butok" ${PICK.length ? '' : 'disabled'}>C’est bon</button></div>`;
}
const butsHTML = () => `<div class="ux-bl">${BUTS.map(([k, t, , i]) => { const on = (buts() || ['cuis', 'muscu']).includes(k); return `<button class="ux-bo sm ${on ? 'on' : ''}" data-ux="butset" data-v="${k}" aria-pressed="${on}"><span class="oi">${svg(i, 20)}</span><span class="grow"><b>${t}</b></span><span class="ux-ck">${on ? svg(IC.check, 18) : ''}</span></button>`; }).join('')}</div>`;

/* ---------- Jour de course : plus de glucides (court +250 kcal, long +500 kcal) ---------- */
const RUN = { court: ['Courte', 'moins de 45 min', 250], long: ['Longue', '1 h et plus', 500] };
const runOf = d => S().mxrun?.[me()]?.[d] || '';
/* Courses notées ce jour-là (Muscu les enregistre : mxml.<profil>.<id> = { kind:'v', km, kcal }) */
const runsOf = d => Object.values(S().mxml?.[me()] || {}).filter(x => x?.d === d && x.ex === 'Course à pied' && x.km);
const runDone = d => runsOf(d).reduce((t, x) => ({ km: t.km + (+x.km || 0), kcal: t.kcal + (+x.kcal || 0), min: t.min + Math.round((+x.dur || 0) / 60) }), { km: 0, kcal: 0, min: 0 });
const runEat = () => S().mxp?.[me()]?.runeat === 1;   // case « ajouter les kcal brûlées à mon objectif »
/* kcal ajoutées à l'objectif : celles de la course notée si la case est cochée, sinon la sortie prévue (courte / longue) */
const runBonus = d => { const k = runDone(d).kcal; return k && runEat() ? k : (RUN[runOf(d)]?.[2] || 0); };
function runCard() {
 if (!me() || !buts() || !window.MX?.isToday?.() || (!has('course') && !runDone(today()).km)) return '';
 const v = runOf(today()), b = runBonus(today()), dn = runDone(today());
 return `<div class="card ux-run"><div class="mx-mh"><h3>${svg(IC.run, 20)} Tu cours aujourd’hui ?</h3></div>
 <div class="seg" role="group" aria-label="Sortie du jour"><button data-ux="run" data-v="" class="${!v ? 'on' : ''}">Non</button>${Object.entries(RUN).map(([k, [l]]) => `<button data-ux="run" data-v="${k}" class="${v === k ? 'on' : ''}">${l}</button>`).join('')}</div>
 <p class="mut ux-fine">${b ? `+${b} kcal ajoutées à ton objectif du jour, en glucides (riz, pâtes, pain, fruits).` : 'Courte : moins de 45 min. Longue : 1 h et plus. Ton objectif du jour monte en conséquence.'}</p>
 ${dn.km ? `<div class="ux-rund"><b>${String(Math.round(dn.km * 10) / 10).replace('.', ',')} km${dn.min ? ` en ${dn.min} min` : ''}</b><span>${dn.kcal} kcal brûlées</span></div>` : ''}
 <button class="big ux-runb" data-mu="run">${svg(IC.run, 18)} ${dn.km ? 'Noter une autre course' : 'Noter ma course (km, temps)'}</button>
 ${dn.km ? `<label class="ux-runc"><input type="checkbox" data-ux="runeat" ${runEat() ? 'checked' : ''}><span>Ajouter les ${dn.kcal} kcal brûlées à mon objectif du jour</span></label>` : ''}
 <details class="ux-det"><summary>Bien manger autour d’une sortie</summary>
 <ul class="ux-tips"><li><b>Avant</b> (1 h 30 à 3 h) : un repas simple riche en glucides, peu gras. Ex. pain + miel + yaourt, ou riz + œufs.</li>
 <li><b>Pendant</b> (au-delà d’1 h 15) : de l’eau, et 30 à 60 g de glucides par heure : banane, pâte de fruits, boisson maison (eau + jus + pincée de sel).</li>
 <li><b>Après</b> (dans les 2 h) : protéines + glucides. Ex. fromage blanc + fruit, ou un plat de ta semaine.</li>
 <li><b>La veille d’une sortie longue</b> : un peu plus de féculents au dîner.</li></ul></details></div>`;
}

/* ---------- Prochaine action : une seule grande carte en haut d'Aujourd'hui ---------- */
function prepDay() { return window.RG?.get?.().prep === 'sam' ? 6 : 0; }
function nextCard() {
 if (!me() || !window.MX?.isToday?.()) return '';
 const RP = window.RP, wd = new Date().getDay();
 if (has('cuis') && RP?.plan) {
  const pl = RP.plan(RP.curWeek?.()), left = pl.d.filter(id => !pl.k.includes(id));
  if (wd === prepDay() && left.length) {
   const min = left.reduce((a, id) => a + (+RP.byId(id)?.min || 30), 0), tot = Math.round(min * 0.7 / 5) * 5;
   return hero(IC.pot, 'C’est le jour de cuisine', `${left.length} plat${left.length > 1 ? 's' : ''} à préparer · environ ${tot >= 60 ? `${Math.floor(tot / 60)} h ${z(tot % 60)}` : tot + ' min'}`, 'Lancer le plan de cuisson', 'cookplan');
  }
  if (!pl.d.length && (wd >= 5 || wd === 0)) return hero(IC.meal, 'Prépare ta semaine', 'Choisis tes plats : portions et liste de courses se font toutes seules.', 'Choisir mes plats', 'gorepas');
  const nl = RP.restants?.(RP.curWeek?.()) || 0;
  if (pl.d.length && nl && (wd === 6 || wd === 5)) return hero(IC.cart, 'Les courses de la semaine', `${nl} article${nl > 1 ? 's' : ''} sur ta liste.`, 'Voir ma liste', 'gocourses');
 }
 if (has('muscu') && window.MU?.card) { const c = window.MU.card(); if (c) return c; }
 return '';
}
const hero = (ic, t, d, btn, act) => `<div class="card tf-today ux-next"><span class="oi">${svg(ic, 24)}</span><div class="grow"><small>À faire maintenant</small><b>${t}</b><span>${d}</span></div><button class="p" data-ux="${act}">${btn}</button></div>`;
/* ---------- Ta journée : une phrase du coach et 3 cases qui se cochent seules ----------
   Remplace « À faire maintenant » : la cuisine, les courses ou le choix des plats deviennent la 3e case quand c'est leur jour. */
const JL = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];
const fr = n => String(Math.round(n * 10) / 10).replace('.', ',');
function soin() {
 const RP = window.RP, wd = new Date().getDay();
 if (has('cuis') && RP?.plan) {
  const pl = RP.plan(RP.curWeek?.()), left = pl.d.filter(id => !pl.k.includes(id));
  if (wd === prepDay() && pl.d.length) return left.length ? { ic: IC.pot, l: `Cuisiner ${left.length > 1 ? `tes ${left.length} plats` : 'ton plat'}`, s: 'Plan de cuisson pas à pas', b: 'Lancer', a: 'cookplan' } : { ic: IC.pot, l: 'Cuisine de la semaine faite', ok: 1 };
  if (!pl.d.length && (wd >= 5 || wd === 0)) return { ic: IC.meal, l: 'Choisir tes plats de la semaine', s: 'Portions et liste se font toutes seules', b: 'Choisir', a: 'gorepas' };
  const nl = RP.restants?.(RP.curWeek?.()) || 0;
  if (pl.d.length && nl && (wd === 6 || wd === 5)) return { ic: IC.cart, l: 'Faire les courses', s: `${nl} article${nl > 1 ? 's' : ''} sur ta liste`, b: 'Ma liste', a: 'gocourses' };
 }
 return null;
}
/* Petit appétit et objectif « prendre » : collations à boire (valeurs Ciqual, arrondies) */
const BOIRE = [
 { nom: 'Smoothie banane, beurre de cacahuète et flocons d’avoine (25 cl de lait)', court: 'smoothie banane et cacahuète', kcal: 425, p: 17, c: 55, f: 14 },
 { nom: 'Lait chocolaté maison (25 cl de lait, cacao, 1 c. à soupe de miel) et une poignée d’amandes', court: 'lait chocolaté et amandes', kcal: 400, p: 16, c: 40, f: 19 }
];
function journee() {
 const X = window.MX; if (!me() || !X?.isToday?.() || !X.hasTargets?.() || !X.jourStat) return '';
 const st = X.jourStat(), so = soin(), h = new Date().getHours(), mu = window.MU;
 const extra = so ? !!so.ok : undefined, w = X.semaines(extra);
 const done = [st.manger, st.bouger, so ? extra : st.eau];
 const n = done.filter(Boolean).length;
 /* Manger */
 const pT = Math.round(st.T.p), pM = Math.round(st.t.p);
 const kT = Math.round(st.T.kcal), kM = Math.round(st.t.kcal), over = kM - kT;
 const l1 = st.manger ? 'Bien mangé' : st.meals < 2 ? 'Noter tes repas' : !st.kOk ? { perdre: 'Rester sous ton objectif', prendre: 'Manger assez', garder: 'Rester proche de ton objectif' }[st.goal] : 'Atteindre tes protéines';
 const r1 = { ic: IC.meal, ok: st.manger, l: l1, s: `${fmt(kM)} / ${fmt(kT)} kcal · ${pM} / ${pT} g de protéines`, b: 'Noter', a: 'jadd' };
 /* Bouger */
 let r2;
 const lt = mu?.lastToday?.(), td = mu?.today?.();
 if (st.seance) r2 = { ic: IC.muscu, ok: 1, l: `Séance faite${lt?.n && lt.n !== 'Séance libre' ? ' · ' + lt.n : ''}`, s: lt?.dur ? `${Math.round(lt.dur / 60)} min` : '' };
 else if (st.sport) r2 = { ic: IC.run, ok: 1, l: 'Sport fait', s: '' };
 else if (td && has('muscu')) r2 = { ic: IC.muscu, ok: st.bouger, l: td.libre ? td.n : `Séance : ${td.n}`, s: td.libre ? `${td.ex} exercice${td.ex > 1 ? 's' : ''}` : `${td.ex} exercices · ${td.min} min`, b: td.libre ? 'Reprendre' : 'Commencer', a: td.libre ? 'jlib' : 'jseance' };
 else if (st.pas) r2 = { ic: IC.run, ok: 1, l: 'Objectif de pas atteint', s: `${fmt(st.steps)} pas` };
 else if (st.repos) r2 = { ic: IC.muscu, ok: 1, l: 'Jour de repos', s: 'La récupération fait partie du progrès' };
 else r2 = { ic: IC.run, ok: 0, l: 'Bouger', s: st.steps != null ? `${fmt(st.steps)} / ${fmt(st.G)} pas, ou une séance` : 'Une séance, une marche ou un cours', b: has('muscu') ? 'Muscu' : 'Noter', a: has('muscu') ? 'jmuscu' : 'jsport' };
 /* Prendre soin : cuisine / courses / plats le bon jour, sinon l'eau */
 const r3 = so ? { ...so, ok: !!so.ok } : { ic: IC.water, ok: st.eau, l: st.eau ? 'Eau : objectif atteint' : 'Boire de l’eau', s: `${fr(st.w)} L sur ${fr(st.wg)} L`, b: '+ 0,5 L', a: 'jwater' };
 /* Phrase du coach */
 const nom = X.prenom?.() || '', left = X.left?.(), sg = h >= 15 && !st.protOk ? X.sug?.() : null;
 let say, drink = null;
 if (n === 3) say = `<b>Journée réussie${nom ? ', ' + esc(nom) : ''}.</b> Tout est coché, profite de ta soirée.`;
 else if (st.goal === 'perdre' && over > 80 && h >= 14) say = `<b>${fmt(over)} kcal au-dessus aujourd’hui.</b> Pas grave : c’est la moyenne de la semaine qui compte. Garde le dîner léger.`;
 else if (st.goal === 'prendre' && X.appetit?.() && h >= 15 && kT - kM > 300) { const b = BOIRE[new Date().getDate() % BOIRE.length]; say = `<b>Il te manque ${fmt(kT - kM)} kcal.</b> Petit appétit : c’est plus facile à boire. ${esc(b.nom)}, ${b.kcal} kcal et ${b.p} g de protéines, prêt en 2 minutes.`; drink = b; }
 else if (st.goal === 'prendre' && h >= 17 && kT - kM > 300) say = `<b>Il te manque ${fmt(kT - kM)} kcal.</b> Pour prendre, il faut manger assez : ajoute une collation${sg ? ` (${esc(sg.q)} de ${esc(sg.name)})` : ', par exemple fromage blanc, flocons d’avoine et banane'}.`;
 else if (sg) say = `<b>Il te reste ${Math.round(left.p)} g de protéines.</b> Idée : ${esc(sg.q)} de ${esc(sg.name)}, +${sg.p} g.`;
 else if (!st.meals && h < 11) say = `<b>Bonjour${nom ? ' ' + esc(nom) : ''}.</b> ${n ? 'Bien commencé.' : 'Coche 2 cases sur 3 et c’est une journée réussie.'}`;
 else if (n >= 2) say = `<b>Journée réussie.</b> La dernière case, c’est du bonus.`;
 else say = `<b>Encore ${2 - n} case${2 - n > 1 ? 's' : ''}</b> pour une journée réussie.`;
 const C = 2 * Math.PI * 26, rows = [r1, r2, r3];
 const pill = w.suite ? `${w.suite} semaine${w.suite > 1 ? 's' : ''} tenue${w.suite > 1 ? 's' : ''}` : `${w.n} / 4 jours cette semaine`;
 const rest = Math.max(0, 4 - w.n), futur = w.cur.filter(x => x.fut).length + (w.cur.find(x => x.d === today())?.ok ? 0 : 1);
 const wtxt = w.n >= 4 ? 'Semaine tenue. Chaque jour en plus, c’est du bonus.' : rest <= futur ? `Encore ${rest} jour${rest > 1 ? 's' : ''} réussi${rest > 1 ? 's' : ''} pour tenir la semaine.` : 'Semaine difficile : on repart lundi, rien n’est perdu.';
 return `<section class="card tf-jr" aria-label="Ta journée">
 <div class="tf-jrh"><svg class="tf-jring" viewBox="0 0 62 62" role="img" aria-label="${n} case${n > 1 ? 's' : ''} sur 3"><circle class="t" cx="31" cy="31" r="26"/><circle class="v" cx="31" cy="31" r="26" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - n / 3)}"/><text x="31" y="36">${n}/3</text></svg>
 <div class="grow"><small>Ta journée<span class="tf-jpill">${pill}</span></small><p>${say}</p></div></div>
 ${drink ? `<button class="tf-jsug" data-ux="jboire" data-i="${BOIRE.indexOf(drink)}">Noter : ${esc(drink.court)}</button>` : ''}
 ${sg && !drink ? `<button class="tf-jsug" data-mx="sugg" data-f="${esc(sg.id)}" data-g="${sg.g}">Noter ${esc(sg.q)} de ${esc(sg.name)}</button>` : ''}
 <ul class="tf-jl">${rows.map(r => `<li class="${r.ok ? 'ok' : ''}"><i class="tf-jck" aria-hidden="true">${r.ok ? svg(IC.check, 14) : ''}</i><span class="grow"><b>${esc(r.l)}</b>${r.s ? `<small>${esc(r.s)}</small>` : ''}</span>${!r.ok && r.b ? `<button class="s" data-ux="${r.a}">${esc(r.b)}</button>` : r.ok ? '<span class="sr">fait</span>' : ''}</li>`).join('')}</ul>
 <div class="tf-jw" role="img" aria-label="Cette semaine : ${w.n} jour${w.n > 1 ? 's' : ''} réussi${w.n > 1 ? 's' : ''} sur 4 nécessaires">${w.cur.map((x, i) => `<span class="${x.ok ? 'y' : ''}${x.d === today() ? ' td' : ''}${x.fut ? ' f' : ''}">${JL[i]}</span>`).join('')}</div>
 <small class="tf-jwt">${wtxt}</small></section>`;
}
/* ---------- Accueil allégé : une carte « Maintenant », le plat du jour, un mini bilan ---------- */
function accueil() {
 const X = window.MX; if (!me() || !X?.isToday?.() || !X.hasTargets?.() || !X.jourStat) return null;
 const st = X.jourStat(), so = soin(), h = new Date().getHours(), mu = window.MU, td = mu?.today?.();
 let now = null; /* les repas se notent dans le journal, juste en dessous : la carte ne parle que de cuisine, de courses et de séance */
 if (so && !so.ok) now = { t: so.l, s: so.s, b: so.b, a: so.a };
 else if (!st.seance && td && has('muscu') && h >= 16 && !st.bouger) now = { t: td.libre ? td.n : `Séance : ${td.n}`, s: td.libre ? `${td.ex} exercice${td.ex > 1 ? 's' : ''}` : `${td.ex} exercices · ${td.min} min`, b: 'Commencer', a: td.libre ? 'jlib' : 'jseance' };
 const carteNow = !now ? '' : `<section class="card tf-now" aria-label="Maintenant"><small>Maintenant</small><h3>${esc(now.t)}</h3>${now.s ? `<p>${esc(now.s)}</p>` : ''}${now.b ? `<button class="p big" data-ux="${now.a}">${esc(now.b)}</button>` : ''}</section>`;
 /* Plat du jour : celui du midi avant 16 h, du soir ensuite */
 let plat = '';
 try {
  const L = window.RP?.prevus?.(me()) || [], x = L.find(y => y.meal === (h < 16 ? 'l' : 'd')) || L[0], d = x && window.RP.byId?.(x.id);
  if (d) plat = `<button class="card tf-plat" data-rp="rec" data-id="${esc(d.id)}" aria-label="Voir la recette : ${esc(d.nom)}"><span class="tf-plv">${window.DA ? window.DA.svg(d) : ''}</span><span class="grow"><small>${x.meal === 'l' ? 'Ce midi' : 'Ce soir'}</small><b>${esc(d.nom)}</b><em>${x.kcal} kcal · ${x.p} g de protéines</em></span><i class="tf-plok">${svg(IC.chev || "<path d=\"m9 6 6 6-6 6\"/>", 16)}</i></button>`;
 } catch (e) {}
 const w = X.semaines(so ? !!so.ok : undefined), pill = w.n >= 4 ? 'Semaine tenue' : `${w.n} jour${w.n > 1 ? 's' : ''} sur 4`;
 const sem = { txt: `${pill}${w.n >= 4 ? '' : ' cette semaine'}` };
 window.tfSemaine?.(me(), w.cur[0].d, w.n);
 const lt = st.seance && has('muscu') ? mu?.lastToday?.() : null;
 const faite = lt ? `<button class="card tf-plat" data-ux="jmuscu" aria-label="Séance faite, voir Muscu"><span class="tf-plv">${svg(IC.muscu, 30)}</span><span class="grow"><small>Aujourd’hui</small><b>Séance faite</b><em>${esc(lt.n)}${lt.dur ? ` · ${Math.round(lt.dur / 60)} min` : ''}</em></span><i class="tf-plok">${svg(IC.check, 16)}</i></button>` : '';
 return { now: carteNow + faite + plat, sem };
}
/* ---------- La mascotte sur Aujourd'hui : elle salue, réagit à la journée et dit une phrase utile ----------
   Un appui donne la phrase suivante. Aucun jugement sur le poids ni sur les calories. */
let TQ = { d: '', i: 0 };
function toquiDit() {
 const X = window.MX, h = new Date().getHours(), mu = window.MU, L = [], add = (p, t, expr) => L.push({ p, t, expr });
 const st = X.hasTargets?.() ? X.jourStat?.() : null, td = has('muscu') ? mu?.today?.() : null, so = soin();
 if (h >= 22 || h < 6) return [{ p: 'dodo', t: 'Il est tard. Une bonne nuit, et on se retrouve demain.' }];
 if (st?.seance) add('victoire', st.protOk ? 'Séance faite et protéines au complet. Belle journée !' : 'Séance faite, bravo ! Pense à bien manger derrière.', 'rire');
 else if (st?.protOk && st.kOk) add('victoire', 'Tes repas sont pile dans ton objectif. Belle journée !', 'rire');
 if (st && !st.protOk && st.meals && h >= 15) {
  const r = Math.round(X.left?.()?.p || 0), sg = X.sug?.();
  if (r >= 5) add('repas', `Il te reste ${r} g de protéines${sg ? `. ${esc(sg.name)}, ${esc(sg.q)}, ça te dit ?` : ' : fais-toi plaisir au dîner.'}`);
 }
 if (so && !so.ok) add('cuisine', { cookplan: 'C’est le jour de cuisine. On s’y met ?', gorepas: 'Et si on choisissait les plats de la semaine ?', gocourses: 'C’est le bon jour pour faire les courses.' }[so.a] || `${esc(so.l)} ?`);
 if (td && !st?.bouger) add('muscu', td.libre ? 'Ta séance est commencée, on la termine ?' : h < 12 ? `Au programme aujourd’hui : ${esc(td.n)}, ${td.min} min.` : `Une petite séance ? ${esc(td.n)}, ${td.min} min.`);
 if (!st) try { /* avec des objectifs, le plat du jour a déjà sa carte juste en dessous */
  const P = window.RP?.prevus?.(me()) || [], x = P.find(y => y.meal === (h < 15 ? 'l' : 'd')), d = x && window.RP.byId?.(x.id);
  if (d) add('repas', `${x.meal === 'l' ? 'Ce midi' : 'Ce soir'}, c’est ${esc(d.nom)}. Miam !`);
 } catch (e) {}
 if (st && !st.eau && h >= 10) add('salut', st.w ? `${fr(st.w)} L d’eau déjà bus. Encore un verre ?` : 'Un grand verre d’eau pour bien continuer ?');
 if (!L.length) add('salut', h < 12 ? 'Une belle journée qui commence. On y va ?' : 'Tout roule. Je suis là si besoin.');
 return L;
}
function toqui() {
 const A = window.MASC, X = window.MX; if (!A?.pose || !me() || !X?.isToday?.()) return '';
 const h = new Date().getHours(), L = toquiDit(); if (TQ.d !== today()) TQ = { d: today(), i: 0 };
 const x = L[TQ.i % L.length], c = A.of(me()), nom = X.prenom?.() || '';
 const o = { expr: x.expr }; if (c.acc && c.acc !== 'non') o.acc = c.acc;
 const svgM = A.pose(c.m, x.p, o, 104).replace('<svg ', '<svg aria-hidden="true" focusable="false" ');
 return `<button class="tf-toq p-${x.p}" data-ux="toqui" data-n="${L.length}" aria-label="${h >= 18 || h < 6 ? 'Bonsoir' : 'Bonjour'}${nom ? ' ' + esc(nom) : ''}. ${x.t.replace(/"/g, '')}${L.length > 1 ? ' Appuie pour un autre conseil.' : ''}"><span class="tf-toqm">${svgM}</span><span class="tf-toqb"><b>${h >= 18 || h < 6 ? 'Bonsoir' : 'Bonjour'}${nom ? ' ' + esc(nom) : ''}</b><span>${x.t.replace(/ ([?!:;])/g, '\u00a0$1')}</span></span></button>`;
}
/* Sur téléphone, dans le navigateur : comment mettre l'app sur l'écran d'accueil (demande d'Antoine pour les testeurs) */
function ecran() {
 const ua = navigator.userAgent, ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
 if (!(ios || /Android/.test(ua)) || window.Capacitor || navigator.standalone || matchMedia('(display-mode: standalone)').matches || localStorage.getItem('tf_ecran')) return '';
 return `<div class="card tf-ecran"><h3>Mets l’app sur ton écran d’accueil</h3><ol>${ios ? '<li>Dans Safari, touche le bouton <b>Partager</b> (carré avec une flèche).</li><li>Choisis <b>Sur l’écran d’accueil</b>, puis <b>Ajouter</b>.</li>' : '<li>Ouvre le menu du navigateur (⋮).</li><li>Touche <b>Installer l’application</b> ou <b>Ajouter à l’écran d’accueil</b>.</li>'}<li>Ouvre Toque & Forme depuis l’icône et connecte-toi.</li></ol>
 <p class="mut">Vous vivez ensemble ? Chacun installe la même app, puis rejoint ton foyer avec le lien partagé ou le code.</p>
 <div class="tf-ecran-b">${window.MM?.tf ? '<button class="s" data-lm="tfinvite">Partager mon foyer</button>' : ''}<button class="p" data-ux="ecranok">C’est fait</button></div></div>`;
}
/* Remarque : un mot libre, envoyé par e-mail (rien n'est stocké sur nos serveurs) */
function remarque() {
 openSheet(`<div class="mx-top"><div class="row"><h3 class="grow" id="uxt">Une remarque ?</h3><button class="tf-x" data-ux="close" aria-label="Fermer">${svg(IC.x)}</button></div></div>
 <p class="mut">Ce qui te plaît, ce qui te gêne, ce qui manque. Ton message part par e-mail à toqueforme@gmail.com, avec la version de l’app et ton type de téléphone.</p>
 <textarea id="uxrem" rows="6" maxlength="1500" aria-label="Ta remarque"></textarea>
 <button class="p big" data-ux="remok">Envoyer</button>`);
}
function remEnvoie() {
 const t = $('#uxrem')?.value.trim(); if (!t) { window.MM?.toast?.('Écris ta remarque avant d’envoyer'); $('#uxrem')?.focus(); return; }
 const v = document.querySelector('script[src^="app.js"]')?.src.split('v=')[1] || '';
 location.href = 'mailto:toqueforme@gmail.com?subject=' + encodeURIComponent('Toque & Forme : remarque') + '&body=' + encodeURIComponent(`${t}\n\nVersion ${v} · ${navigator.userAgent}`);
 window.MM?.toast?.('Rien ne s’ouvre ? Écris-nous à toqueforme@gmail.com');
}
function jour() { return (window.BL?.card?.() || '') + (journee() ? '' : nextCard()); }

/* ---------- Feuilles : ajout rapide (+) et menu du profil ---------- */
document.body.insertAdjacentHTML('beforeend', '<div id="uxm" role="dialog" aria-modal="true" aria-labelledby="uxt"><div class="sheet" id="uxs"></div></div>');
let back = null;
function openSheet(html) { back = document.activeElement; $('#uxs').innerHTML = html; $('#uxm').classList.add('on'); }
function closeSheet() { $('#uxm').classList.remove('on'); }
const row = (ic, t, d, act, extra = '') => `<button class="opt ux-opt" data-ux="${act}" ${extra}><span class="oi">${svg(ic)}</span><span class="grow"><b>${t}</b>${d ? `<small>${d}</small>` : ''}</span>${svg(IC.chev, 18)}</button>`;
function quick() {
 // D'abord tes repas habituels (un toucher), puis une liste simple, tout visible.
 window.MX?.iaEtat?.();
 const H = window.MX?.habituels?.() || { L: [] };
 const hab = H.L.length ? `<p class="ux-lab">Tes habituels · ${esc(H.nom.toLowerCase())}</p><div class="ux-hab">${H.L.map(m => `<button class="ux-chip" data-ux="qfav" data-id="${esc(m.id)}" aria-label="Ajouter ${esc(m.name)} au ${esc(H.nom.toLowerCase())}"><span class="grow"><b>${esc(m.name)}</b><small>${m.kcal} kcal</small></span>${svg(IC.plus || '<path d="M12 5v14M5 12h14"/>', 18)}</button>`).join('')}</div>` : '';
 const sport = has('muscu') || !buts(), ia = window.MX?.iaOk?.() ? MX.iaPick('Photo de mon repas') : '';
 const L = [row(IC.scan, 'Scanner un produit', '', 'qscan'), row(IC.meal, 'Chercher un aliment', '', 'qmeal'), sport ? row(IC.muscu, window.MU?.enCours?.() ? 'Reprendre ma séance' : 'Séance libre', '', 'qsport') : '',
  row(IC.cart, 'Ajouter aux courses', '', 'qcourse'), row('<path d="M4 5h16v11H9l-5 4z"/><path d="M8 9h8M8 12h5"/>', 'Remarque', 'dis-nous ton avis', 'qrem'), window.TK ? row('<path d="M6 3.5h12v17l-2-1.3-2 1.3-2-1.3-2 1.3-2-1.3-2 1.3z"/><path d="M9 8h6M9 11.5h6M9 15h3.5"/>', 'Photo de mon ticket ou drive', 'coche ma liste', 'qticket') : '', row(IC.water, 'Un verre d’eau', '+0,25 L', 'qwater'), row(IC.scale, 'Noter mon poids', '', 'qweight')];
 openSheet(`<div class="mx-top"><div class="row"><h3 class="grow" id="uxt">Ajouter</h3><button class="tf-x" data-ux="close" aria-label="Fermer">${svg(IC.x)}</button></div></div>${hab}
 ${ia ? `<div class="ux-main" style="margin-bottom:8px">${ia}</div>` : ''}<div class="ux-list ux-tuiles">${L.join('')}</div>`);
}
function menu() {
 const n = window.MX?.who?.() || 'Mon profil';
 const pid = me(), mz = window.MASC && pid ? `<div class="ux-mme">${MASC.img(pid, 76)}<button class="s" data-ux="masc">Changer de mascotte</button></div>` : '';
 openSheet(`<div class="mx-top"><div class="row"><h3 class="grow" id="uxt">${esc(n)}</h3><button class="tf-x" data-ux="close" aria-label="Fermer">${svg(IC.x)}</button></div></div>${mz}<div class="ux-list">
 ${row(IC.prog, 'Progrès', 'Poids, calories, mensurations', 'mprog')}
 ${row(IC.obj, 'Objectifs et portions', 'Calories, protéines, jours de sport', 'mobj')}
 ${row(IC.reg, 'Réglages', 'Thème, rappels, accessibilité, données', 'mreg')}
 ${row(IC.user, 'Changer de profil', 'Chaque personne du foyer a le sien', 'mwho')}</div>`);
}

/* ---------- Ma mascotte : mascotte, couleur, accessoire (mxp.<id>.masc) ---------- */
let MS = null;
function mascHTML() {
 const A = window.MASC, o = { m: MS.m, fond: MS.fond, acc: MS.acc }, F = Object.entries(A.FONDS).filter(([k]) => k !== 'or' || window.SR?.has?.(30));
 const NF = { or: 'Or', menthe: 'Menthe', peche: 'Pêche', ciel: 'Ciel', soleil: 'Soleil', lilas: 'Lilas', sable: 'Sable' };
 const accOf = m => MS.acc === undefined ? (A.M[m].acc || 'non') : MS.acc;
 const items = MS.tab === 'm' ? A.IDS.map(m => [m, A.M[m].nom, { ...o, m }, MS.m === m])
  : MS.tab === 'f' ? F.map(([k, c]) => [c, NF[k], { ...o, fond: c }, MS.fond === c])
  : A.ACCS.filter(([k]) => !/or$/.test(k) || window.SR?.has?.(7)).map(([k, l]) => [k, l, { ...o, acc: k }, accOf(MS.m) === k]);
 return `<div class="mx-top"><div class="row"><h3 class="grow" id="uxt">Ma mascotte</h3><button class="tf-x" data-ux="close" aria-label="Fermer">${svg(IC.x)}</button></div></div>
 <div class="ux-mprev">${A.icon(o, 132)}<p class="sr" aria-live="polite">${esc(A.M[MS.m].nom)}</p><button class="s" data-ux="mhas">Au hasard</button></div>
 <div class="seg" role="group" aria-label="Réglage">${[['m', 'Mascotte'], ['f', 'Couleur'], ['a', 'Accessoire']].map(([k, l]) => `<button data-ux="mtab" data-v="${k}" class="${MS.tab === k ? 'on' : ''}" aria-pressed="${MS.tab === k}">${l}</button>`).join('')}</div>
 <div class="ux-mgrid">${items.map(([v, l, oo, on]) => `<button class="ux-mi${on ? ' on' : ''}" data-ux="mset" data-v="${esc(v)}" aria-pressed="${on}">${A.icon(oo, 64)}<span>${esc(l)}</span></button>`).join('')}</div>
 <button class="p big" data-ux="mok">C’est ma mascotte</button>`;
}
function masc() { const c = window.MASC?.of(me()); if (!c) return; MS = { tab: 'm', ...c }; if (document.querySelector('#uxm.on')) $('#uxs').innerHTML = mascHTML(); else openSheet(mascHTML()); }
const mascDraw = () => { $('#uxs').innerHTML = mascHTML(); };

/* ---------- Mode cuisine : une étape à la fois, écran allumé, minuteurs ---------- */
let CK = null, WL = null, TM = null;
const stepsOf = ids => { const out = []; ids.forEach((id, i) => { const d = window.RP?.byId?.(id); if (!d) return; const et = window.RP.etapes(id); const L = [...(et.length ? et : ['Prépare ce plat selon ta recette.'])], po = window.RP.portions?.(id) || [];
 const pp = window.RP.parPersonne?.(id), low = t => t.charAt(0).toLowerCase() + t.slice(1), de = t => (/^[aeiouyhœéèêâîô]/i.test(t) ? 'd’' : 'de ') + low(t);
 if (pp?.cuire.length) L.unshift(`Pèse avant de cuire, pour ${pp.n > 1 ? `les ${pp.n} repas` : `le repas`} : ${pp.cuire.map(c => `${c.cru} ${de(c.nom)} (environ ${c.cuit} après cuisson)`).join(', ')}.`);
 if (pp?.pers.length) L.push(`Remplis les boîtes. Pour un repas : ${pp.pers.map(p => `${p.name}, ${p.items.map(x => `${x.txt} ${de(x.nom)}${x.cuit ? ' (poids cuit)' : ''}`).join(', ')}`).join(' ; ')}.`);
 else if (po.length) L.push(`Remplis les boîtes. Par repas : ${po.map(x => `${x.name} ${x.long} (environ ${x.g} g)`).join(', ')}.`);
 L.forEach((t, j) => out.push({ id, nom: d.nom, i, j, n: L.length, t })); }); return out; };
const minsIn = t => { const m = String(t).match(/(\d+)\s*(?:à\s*\d+\s*)?min/); return m ? +m[1] : 0; };
function reopen(c) {
 CK = c; try { navigator.wakeLock?.request?.('screen').then(w => { WL = w; }).catch(() => {}); } catch (e) {}
 back = document.activeElement; $('#uxk').classList.add('on'); document.body.style.overflow = 'hidden'; drawCook();
}
/* Les ingrédients nommés dans une étape : on compare le mot qui distingue chaque aliment */
const plat = t => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/œ/g, 'oe');
const VAGUES = new Set('blanc escalope pave dos haut hauts cuisse filet leger legere light vert verte rouge jaune demi ecreme entier basmati complet completes frais fraiche nature grec sauce pate boisson ferme cuit cuite eminee emince hache decortiquees mignon type douce douces'.split(' '));
/* Les autres noms qu'une étape donne à un aliment ; les deux fromages ne se confondent pas */
const AUTRES = [[/^fromage blanc/, /fromage blanc/, true], [/^fromage rape/, /fromage(?! blanc| frais)|emmental|parmesan/, true], [/^laitue/, /salade|crudites/], [/^pates/, /nouilles|spaghetti/], [/^(tomates|oignons)$/, /crudites/], [/hache/, /steaks? haches?|\b(le|du) hache\b/]];
function cite(nom, texte) {
 const n = plat(nom), t = plat(String(texte)), A = AUTRES.filter(x => x[0].test(n));
 if (A.some(x => x[1].test(t))) return true; if (A.some(x => x[2])) return false;
 /* seuls des mots faits de lettres entrent dans la recherche : un nom venu d'un autre ne peut pas la casser */
 const tous = n.split(/[^a-z]+/).filter(Boolean); let mots = tous.filter(m => m.length > 2 && !VAGUES.has(m) && !VAGUES.has(m.replace(/[sx]$/, '')) && !['aux', 'des'].includes(m));
 if (mots.includes('coco')) mots = ['coco']; if (!mots.length) mots = tous.slice(0, 1);
 return mots.some(m => new RegExp(`\\b${m.replace(/[sx]$/, '') || m}[sx]?\\b`).test(t));
}
const ligne = x => `<span class="ux-ia">${window.RP.img(x.nom)}</span><span class="ux-in">${esc(x.nom)}</span><b>${esc(x.txt)}</b>`;
const pourEtape = s => /^(Pèse avant|Remplis les boîtes|Répartis)/.test(s.t) ? [] : (window.RP.aSortir?.(s.id)?.l || []).filter(x => cite(x.nom, s.t));
function parler(t) { const v = window.speechSynthesis; if (!v) return; v.cancel(); const u = new SpeechSynthesisUtterance(t.replace(/c\. à s\./g, 'cuillères à soupe').replace(/c\. à c\./g, 'cuillères à café')); u.lang = 'fr-FR'; v.speak(u); }
const taire = () => window.speechSynthesis?.cancel();
function cook(ids, title) {
 const RP = window.RP; if (!RP?.byId) return;
 // plan du dimanche : les plats les plus longs d'abord, pour lancer les cuissons pendant qu'on prépare le reste
 ids = [...ids].sort((a, b) => (+RP.byId(b)?.min || 0) - (+RP.byId(a)?.min || 0));
 CK = { ids, plan: ids.every(id => RP.plan?.().d?.includes(id)), s: stepsOf(ids), k: 0, title: title || (ids.length > 1 ? 'Plan de cuisson' : RP.byId(ids[0])?.nom), prep: true, ok: new Set() };
 if (!CK.s.length) return;
 try { navigator.wakeLock?.request?.('screen').then(w => { WL = w; }).catch(() => {}); } catch (e) {}
 if (!$('#uxk')) document.body.insertAdjacentHTML('beforeend', '<div id="uxk" role="dialog" aria-modal="true" aria-labelledby="uxkt"></div>');
 back = document.activeElement; $('#uxk').classList.add('on'); document.body.style.overflow = 'hidden'; drawCook();
}
function drawPrep() {
 const L = CK.ids.map(id => ({ id, d: window.RP.byId(id), a: window.RP.aSortir?.(id) })).filter(x => x.a);
 const min = CK.ids.reduce((a, id) => a + (+window.RP.byId(id)?.min || 0), 0), haut = $('#uxk .ux-k')?.scrollTop || 0;
 $('#uxk').innerHTML = `<div class="ux-k">
 <div class="ux-kh"><button class="mug-x" data-ux="kclose" aria-label="Fermer le mode cuisine">${svg(IC.x)}</button><span id="uxkt">${esc(CK.title)}</span></div>
 <div class="ux-kc ux-prep"><p class="ux-kt">Sors tout avant de commencer</p><p class="ux-ks">${min ? `${min} min · ` : ''}touche ce qui est prêt</p>
 ${L.map(x => `${L.length > 1 || x.a.n > 1 ? `<small>${L.length > 1 ? esc(x.d.nom) : ''}${x.a.n > 1 ? `${L.length > 1 ? ' · ' : ''}Pour ${x.a.n} repas` : ''}</small>` : ''}${x.a.l.map(i => { const k = `${x.id}|${i.nom}`, on = CK.ok.has(k); return `<button class="ux-ing${on ? ' on' : ''}" data-ux="kck" data-v="${esc(k)}" aria-pressed="${on}">${ligne(i)}<i aria-hidden="true">${on ? svg(IC.check, 14) : ''}</i></button>`; }).join('')}`).join('')}</div>
 <div class="mug-b"><button class="p big" data-ux="kgo">Commencer</button>${CK.plan ? '<button class="big" data-ux="kdone">Passer les étapes : c’est déjà cuisiné</button>' : ''}</div></div>`;
 const b = $('#uxk .ux-k'); if (b) b.scrollTop = haut;
}
function drawCook() {
 if (CK.prep) { drawPrep(); return; }
 const s = CK.s[CK.k], last = CK.k === CK.s.length - 1, m = minsIn(s.t), multi = CK.ids.length > 1, key = `${s.id}|${s.j}`, on = TMS.find(t => t.key === key && !t.done);
 $('#uxk').innerHTML = `<div class="ux-k">
 <div class="ux-kh"><button class="mug-x" data-ux="kclose" aria-label="Fermer le mode cuisine">${svg(IC.x)}</button><span id="uxkt">${esc(CK.title)}</span><span class="ux-kn">${CK.k + 1}/${CK.s.length}</span></div>
 <div class="mug-bar"><i style="width:${Math.round((CK.k + 1) / CK.s.length * 100)}%"></i></div>
 <div class="ux-kc">${window.SCENE?.html(s.t, s.id) || ''}${multi ? `<small>Plat ${s.i + 1} sur ${CK.ids.length} · ${esc(s.nom)}</small>` : ''}<p class="ux-ks">Étape ${s.j + 1} sur ${s.n}</p>${(L => L.length ? `<p class="ux-tot">Total pour la recette</p><ul class="ux-ings">${L.map(x => `<li class="ux-ing">${ligne(x)}</li>`).join('')}</ul>` : '')(pourEtape(s))}<p class="ux-kt" aria-live="polite">${esc(s.t)}</p>
 ${m ? (on ? `<p class="ux-timer ux-ton">${svg(IC.clock, 20)} Minuteur lancé, il reste en bas de l’écran</p>` : `<button class="big ux-timer" data-ux="ktimer" data-m="${m}">${svg(IC.clock, 20)} Lancer un minuteur de ${m} min</button>`) : ''}${window.speechSynthesis ? '<button class="big ux-lire" data-ux="kread">Lire à voix haute</button>' : ''}${!CK.k && CK.s.length > 1 ? '<p class="ux-kh2">Touche à droite pour avancer, à gauche pour revenir.</p>' : ''}</div>
 <div id="uxq" class="ux-q" aria-hidden="true"></div><div id="uxtb" class="ux-tb">${barHTML()}</div>
 <div class="mug-b"><button class="p big" data-ux="${last ? 'kdone' : 'knext'}">${last ? (CK.plan ? `${svg(IC.check, 20)} J’ai cuisiné, c’est fini` : 'Terminé') : 'Étape suivante'}</button>${CK.k ? '<button class="big" data-ux="kprev">Étape précédente</button>' : ''}</div></div>`;
 $('#uxk .ux-kt')?.focus?.();
 cuistot(); mini();
}
function closeCook() {
 taire(); try { WL?.release?.(); } catch (e) {} WL = null; $('#uxk')?.classList.remove('on'); document.body.style.overflow = '';
 LAST = TMS.length ? CK : null; CK = null; PICKT = false; mini(); back?.focus?.();
}

/* ---------- Minuteurs : plusieurs à la fois, toujours visibles en bas (même en changeant d'étape
   ou en fermant le mode cuisine), calculés sur l'heure de fin pour rester justes si l'écran se met en veille ---------- */
let TMS = [], LAST = null, PICKT = false, NT = 0;
const left = t => Math.max(0, Math.round((t.end - Date.now()) / 1000));
const mmss = s => s >= 3600 ? `${Math.floor(s / 3600)} h ${z(Math.floor(s % 3600 / 60))}` : `${Math.floor(s / 60)}:${z(s % 60)}`;
const tTxt = t => t.done ? 'Prêt !' : mmss(left(t));
function barHTML() {
 const rows = TMS.map(t => `<div class="ux-tr${t.done ? ' fini' : ''}" data-tid="${t.id}"><span class="ux-tl">${svg(IC.clock, 18)}<span>${esc(t.lab)}</span></span>
  <b class="ux-tv" role="timer" aria-label="${esc(t.lab)}">${tTxt(t)}</b>
  ${t.done ? `<button class="ux-tbt" data-ux="tok" data-id="${t.id}">Arrêter</button>` : `<button class="ux-tbt" data-ux="tadd" data-id="${t.id}" aria-label="Ajouter 1 minute à ${esc(t.lab)}">+1 min</button><button class="ux-tbt ux-tx" data-ux="tdel" data-id="${t.id}" aria-label="Arrêter le minuteur ${esc(t.lab)}">${svg(IC.x, 16)}</button>`}</div>`).join('');
 const pick = PICKT ? `<div class="ux-tp" role="group" aria-label="Durée du minuteur">${[1, 3, 5, 10, 15, 20, 30, 45, 60].map(n => `<button class="ux-tbt" data-ux="tnew" data-m="${n}">${n} min</button>`).join('')}<button class="ux-tbt ux-tx" data-ux="tpick" aria-label="Fermer">${svg(IC.x, 16)}</button></div>`
  : `<button class="ux-tbt ux-tplus" data-ux="tpick">+ Minuteur</button>`;
 return rows + pick;
}
function addTimer(m, lab, key) {
 TMS.push({ id: ++NT, lab: lab || 'Minuteur', key: key || '', end: Date.now() + m * 60000, done: false });
 if (!TM) TM = setInterval(tick, 1000);
 redraw();
}
function redraw() { const b = $('#uxtb'); if (b) b.innerHTML = barHTML(); if (CK && $('#uxk.on')) { const k = CK.k; /* bouton de l'étape à jour */ const s = CK.s[k]; if (minsIn(s.t)) { const kc = $('#uxk .ux-timer'); const on = TMS.find(t => t.key === `${s.id}|${s.j}` && !t.done); if (kc && (!!on) !== kc.classList.contains('ux-ton')) drawCook(); } } cuistot(); mini(); }
/* Toqui en cuisine : il remue la poêle pendant qu'un minuteur tourne et saute quand ça sonne */
function cuistot() {
 const q = $('#uxq'); if (!q) return;
 const m = TMS.some(t => t.done) ? 'pret' : TMS.length ? 'cuit' : '';
 if ((q.dataset.m || '') === m) return;
 q.dataset.m = m; q.innerHTML = m ? window.MASC?.vif(m === 'pret' ? 'victoire' : 'cuisine', 96, m === 'pret' ? 'rire' : undefined) || '' : '';
}
function tick() {
 let ring = null;
 TMS.forEach(t => { if (!t.done && !left(t)) { t.done = true; ring = t; } const el = document.querySelector(`[data-tid="${t.id}"] .ux-tv`); if (el) el.textContent = tTxt(t); });
 const mi = $('#uxtm .ux-tv'); if (mi) mi.textContent = miniTxt();
 if (ring) {
  try { window.FB ? window.FB.go('rest') : navigator.vibrate?.([300, 150, 300]); } catch (e) {}
  MM()?.toast?.(`${ring.lab} : c’est prêt !`); redraw();
 }
 if (!TMS.some(t => !t.done) && TM) { clearInterval(TM); TM = null; }
}
const miniTxt = () => { const run = TMS.filter(t => !t.done).sort((a, b) => a.end - b.end), d = TMS.filter(t => t.done).length;
 return d ? `${d > 1 ? d + ' minuteurs prêts' : 'Prêt !'}` : run.length ? `${mmss(left(run[0]))}${run.length > 1 ? ` · +${run.length - 1}` : ''}` : ''; };
// pastille hors du mode cuisine : les minuteurs continuent, un appui rouvre le plan à la même étape
function mini() {
 let el = $('#uxtm'); const show = !CK && TMS.length && LAST;
 if (!show) { el?.remove(); return; }
 if (!el) { document.body.insertAdjacentHTML('beforeend', '<button id="uxtm" data-ux="kback"></button>'); el = $('#uxtm'); }
 el.className = TMS.some(t => t.done) ? 'fini' : '';
 el.setAttribute('aria-label', `Minuteurs de cuisine : ${miniTxt()}. Rouvrir le plan de cuisson`);
 el.innerHTML = `${svg(IC.clock, 18)}<b class="ux-tv">${miniTxt()}</b>`;
}

/* ---------- Clics ---------- */
const fire = (attr, v, extra = {}) => { const b = document.createElement('button'); b.dataset[attr] = v; Object.assign(b.dataset, extra); b.hidden = true; document.body.appendChild(b); b.click(); b.remove(); };
document.addEventListener('click', e => {
 if (e.target.id === 'uxm') return closeSheet();
 const b = e.target.closest('[data-ux]'); if (!b) return;
 if (b.dataset.ux === 'qrem') return remarque();
 if (b.dataset.ux === 'remok') return remEnvoie();
 if (b.dataset.ux === 'ecranok') { localStorage.setItem('tf_ecran', '1'); b.closest('.tf-ecran').remove(); return; }
 const a = b.dataset.ux, id = me();
 switch (a) {
  case 'close': closeSheet(); back?.focus?.(); break;
  case 'but': { const v = b.dataset.v; PICK = PICK.includes(v) ? PICK.filter(x => x !== v) : [...PICK, v]; MM()?.rerender?.(); break; }
  case 'butok': if (id && PICK.length) { MM()?.setMany?.({ [`mxp.${id}.but`]: PICK }); MM()?.toast?.('C’est noté : l’app s’adapte à toi'); } break;
  case 'butset': { const cur = buts() || ['cuis', 'muscu'], v = b.dataset.v, nx = cur.includes(v) ? cur.filter(x => x !== v) : [...cur, v]; if (!nx.length) return MM()?.toast?.('Garde au moins un choix'); MM()?.setMany?.({ [`mxp.${id}.but`]: nx }); break; }
  case 'run': { const v = b.dataset.v; MM()?.setMany?.({ [`mxrun.${id}.${today()}`]: v || undefined }); break; }
  case 'runeat': MM()?.setMany?.({ [`mxp.${id}.runeat`]: b.checked ? 1 : 0 }); break;
  case 'jadd': window.MX?.add?.(); break;
  case 'toqui': { TQ.i++; const o = document.querySelector('.tf-toq'); if (o) { o.outerHTML = toqui(); const n = document.querySelector('.tf-toq'); n?.classList.add('hop'); n?.focus({ preventScroll: true }); } break; }
  case 'jseance': fire('mu', 'gotoday'); break;
  case 'jlib': fire('mu', 'golibre'); break;
  case 'jmuscu': MM()?.go?.('muscu'); break;
  case 'jsport': MM()?.go?.('muscu'); setTimeout(() => $('[data-mu=vid]')?.click(), 120); break;
  case 'jwater': window.MX?.water?.(0.5); break;
  case 'jboire': { const x = BOIRE[+b.dataset.i]; if (x) window.MX?.quick?.({ meal: 's', name: x.nom, kcal: x.kcal, p: x.p, c: x.c, f: x.f, src: 'boire' }); break; }
  case 'cookplan': { window.RP.setWeek?.(window.RP.curWeek?.()); const pl = window.RP.plan(); cook(pl.d.filter(x => !pl.k.includes(x))); break; }
  case 'gorepas': window.RP?.setWeek?.(window.RP.curWeek?.()); MM()?.go?.('repas'); setTimeout(() => $('[data-rp=pick]')?.click(), 80); break;
  case 'gocourses': window.RP?.setWeek?.(window.RP.curWeek?.()); MM()?.go?.('courses'); break;
  case 'qfav': closeSheet(); MM()?.go?.('jour'); window.MX?.useFav?.(b.dataset.id); break;
  case 'qmeal': closeSheet(); MM()?.go?.('jour'); setTimeout(() => window.MX?.add?.(), 60); break;
  case 'qscan': closeSheet(); window.MX?.scan?.(); break;
  case 'qcourse': closeSheet(); MM()?.go?.('courses'); setTimeout(() => { if (!$('#rpadd')) $('[data-rp=cv][data-v=liste]')?.click(); setTimeout(() => $('#rpadd')?.focus(), 60); }, 60); break;
  case 'qticket': closeSheet(); if (window.AB && !AB.gate('drive')) break; window.TK?.ouvrir(); break;
  case 'qsport': closeSheet(); fire('mu', 'libnow'); break;
  case 'qwater': closeSheet(); window.MX?.water?.(0.25); break;
  case 'qweight': closeSheet(); MM()?.go?.('prog'); setTimeout(() => { const w = $('#mxw'); if (w) { w.scrollIntoView({ block: 'center' }); w.focus(); } }, 120); break;
  case 'mprog': closeSheet(); MM()?.go?.('prog'); break;
  case 'mobj': closeSheet(); MM()?.go?.('obj'); break;
  case 'mreg': closeSheet(); MM()?.go?.('reglages'); break;
  case 'mwho': closeSheet(); window.MX?.switchProfile?.(); break;
  case 'masc': masc(); $('#uxs [data-ux="mok"]')?.focus?.(); break;
  case 'mtab': if (MS) { MS.tab = b.dataset.v; mascDraw(); $(`#uxs [data-ux="mtab"][data-v="${MS.tab}"]`)?.focus?.(); } break;
  case 'mset': if (MS) { const v = b.dataset.v; if (MS.tab === 'm') MS.m = v; else if (MS.tab === 'f') MS.fond = v; else MS.acc = v; mascDraw(); $(`#uxs [data-ux="mset"][data-v="${CSS.escape(v)}"]`)?.focus?.(); } break;
  case 'mhas': if (MS) { const A = window.MASC, pk = l => l[Math.floor(Math.random() * l.length)]; MS.m = pk(A.IDS); MS.fond = pk(Object.values(A.FONDS)); MS.acc = undefined; mascDraw(); $('#uxs [data-ux="mhas"]')?.focus?.(); } break;
  case 'mok': if (MS && id) { const v = { m: MS.m, fond: MS.fond }; if (MS.acc !== undefined) v.acc = MS.acc; MM()?.setMany?.({ [`mxp.${id}.masc`]: v }); MS = null; closeSheet(); MM()?.toast?.('C’est ta mascotte'); MM()?.rerender?.(); window.FB?.go?.('done'); } break;
  case 'kclose': closeCook(); break;
  case 'kdone': { const ids = CK?.plan ? CK.ids : null; window.MV?.prete?.(CK?.ids[0]); closeCook(); if (ids) { if (!window.RP?.cuisinerTout?.(ids)) MM()?.toast?.('Bravo, la cuisine est faite !'); } else MM()?.toast?.('Bravo, c’est prêt !'); break; }
  case 'knext': taire(); CK.k = Math.min(CK.s.length - 1, CK.k + 1); drawCook(); break;
  case 'kgo': CK.prep = false; drawCook(); break;
  case 'kck': { const v = b.dataset.v; CK.ok.has(v) ? CK.ok.delete(v) : CK.ok.add(v); drawCook(); document.querySelector(`#uxk [data-v="${CSS.escape(v)}"]`)?.focus(); break; }
  case 'kread': if (CK) parler(CK.s[CK.k].t); break;
  case 'kprev': taire(); CK.k = Math.max(0, CK.k - 1); drawCook(); break;
  case 'ktimer': { const st = CK?.s[CK.k]; if (st) addTimer(+b.dataset.m, `Étape ${st.j + 1}${CK.ids.length > 1 ? ' · ' + st.nom : ''}`, `${st.id}|${st.j}`); break; }
  case 'tpick': PICKT = !PICKT; redraw(); if (PICKT) $('#uxtb [data-ux=tnew]')?.focus?.(); break;
  case 'tnew': { PICKT = false; addTimer(+b.dataset.m, `Minuteur ${b.dataset.m} min`); break; }
  case 'tadd': { const t = TMS.find(x => x.id === +b.dataset.id); if (t) { t.end += 60000; redraw(); } break; }
  case 'tdel': case 'tok': TMS = TMS.filter(x => x.id !== +b.dataset.id); if (!TMS.length) LAST = null; redraw(); if (CK) drawCook(); break;
  case 'kback': if (LAST) { const L = LAST; LAST = null; reopen(L); } break;
 }
});
document.addEventListener('keydown', e => { if (e.key === 'Escape' && $('#uxk.on')) closeCook(); });
/* Mode cuisine : un toucher sur la moitié droite passe à l'étape suivante, à gauche à la précédente (comme une story). Les boutons et les minuteurs gardent leur rôle ;
   le toucher ne termine jamais le plat. */
document.addEventListener('click', e => {
 if (!CK || CK.prep || e.target.closest('button, a, input, select, label, .ux-tb, .mug-b, .ux-kh') || !e.target.closest('#uxk.on') || String(window.getSelection?.() || '')) return;
 const k = Math.max(0, Math.min(CK.s.length - 1, CK.k + (e.clientX > innerWidth / 2 ? 1 : -1))); if (k !== CK.k) { taire(); CK.k = k; drawCook(); }
});

document.addEventListener('change', e => { if (e.target.id === 'mxia' && e.target.files?.length && document.querySelector('#uxt')) closeSheet(); }, true);
/* Sous le bouton principal d'Aujourd'hui : boisson proposée (petit appétit, but « prendre », après 15 h, ≥ 300 kcal à manger) */
function boire(rem) {
 const X = window.MX; if (!X?.appetit?.() || !['gain', 'bulk'].includes(X.goal?.()) || new Date().getHours() < 15 || rem < 300) return '';
 const i = new Date().getDate() % BOIRE.length, b = BOIRE[i];
 return `<div class="card tf-boire"><p><b>Petit appétit : c’est plus facile à boire.</b> ${esc(b.nom)}, ${b.kcal} kcal et ${b.p} g de protéines, prêt en 2 minutes.</p><button class="s" data-ux="jboire" data-i="${i}">Noter</button></div>`;
}
window.UX = { ecran, toqui, boire, accueil, jour, journee, butCard, run: runCard, quick, menu, cook, butsHTML, has, buts, runBonus };
})();
