/* Test de bout en bout du mode coach, dans la vraie app avec un faux serveur partagé par deux téléphones :
   Julie (coach) écrit un programme, l'envoie par code à Lucas (élève), Lucas fait sa séance (en direct chez Julie),
   signale une douleur, Julie note la séance, fixe ses objectifs repas, note une séance en salle, puis retire l'accès.
   Lancer : node tests/coach.js   (Playwright + Chrome, comme tests/run.js) */
const path = require('path'), fs = require('fs'), http = require('http'), { execSync } = require('child_process');
let pw; try { pw = require('playwright'); } catch (e) { pw = require(execSync('npm root -g').toString().trim() + '/playwright'); }
const ROOT = path.resolve(__dirname, '..');
const chrome = ['/usr/bin/google-chrome', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find(p => fs.existsSync(p));
let ok = 0, ko = 0;
const check = (nom, vrai, info = '') => { if (vrai) { ok++; console.log('  ok  ' + nom); } else { ko++; console.log('  ÉCHEC  ' + nom + (info ? ' : ' + info : '')); } };
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer((q, r) => {
 const f = path.join(ROOT, decodeURIComponent(new URL(q.url, 'http://x').pathname));
 if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
 r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});

/* ---- Faux serveur : un foyer par personne + les fonctions tf_coach_* (mêmes règles que schema.sql) ---- */
const prof = (name, extra = {}) => ({ data: { mxp: { a: { name, sex: 'h', age: 30, height: 180, weight: 80, ok: { v: 1, at: '2026-12-01' }, part: 'auto', targets: { kcal: 2500, p: 150, c: 280, f: 80 }, ...extra } } }, rev: 1 });
const DOCS = { julie: prof('Julie'), lucas: prof('Lucas') };
const DB = { progs: [], liens: [], events: [] }; let seq = 0;
const now = () => new Date(Date.now()).toISOString();
const id = () => 'id' + (++seq);
const setPath = (o, p, v) => { const k = p.split('.'); let x = o; k.slice(0, -1).forEach(s => x = x[s] = x[s] && typeof x[s] === 'object' ? x[s] : {}); x[k.at(-1)] = v; };
const delPath = (o, p) => { const k = p.split('.'); let x = o; for (const s of k.slice(0, -1)) { x = x?.[s]; if (!x) return; } delete x[k.at(-1)]; };
const clean = c => String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
function coach(f, b, u) {
 const err = m => { const e = new Error(m); e.sql = 1; throw e; };
 if (f === 'rdv_liste') return (DB.rdv || []).filter(r => r.coach === u && !r.annule && (r.statut || 'ok') === 'ok').sort((a, c) => (a.jour + a.heure).localeCompare(c.jour + c.heure));
 if (f === 'rdv_mes') return (DB.rdv || []).filter(r => !r.annule && (r.statut || 'ok') === 'ok' && DB.liens.some(l => l.id === r.lien && l.eleve === u && !l.revoque)).map(r => ({ id: r.id, lien: r.lien, coach: DB.liens.find(l => l.id === r.lien).coach_nom, jour: r.jour, heure: r.heure, duree: +r.duree, lieu: r.lieu }));
 if (f === 'rdv_save') { DB.rdv = DB.rdv || []; let r = DB.rdv.find(x => x.id === b.p_id && x.coach === u); if (b.p_id && !r) err('rendez-vous introuvable'); if (b.p_data.annule) { r.annule = true; return r.id; } if (!r) { r = { id: id(), coach: u }; DB.rdv.push(r); } Object.assign(r, b.p_data, { lien: b.p_data.lien || null, fiche: b.p_data.fiche || null }); return r.id; }
 if (f === 'dispo_get') return DB.dispo?.[u] || { plages: [], duree: 60, lieu: '', actif: true };
 if (f === 'dispo_save') { (DB.dispo = DB.dispo || {})[u] = b.p_data; return null; }
 const libres = c => { const d = DB.dispo?.[c], out = []; if (!d?.actif) return out; const hm = m => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'), mn = h => +h.slice(0, 2) * 60 + +h.slice(3);
  for (let i = 1; i <= 21; i++) { const x = new Date(Date.now() + i * 864e5), jour = `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; d.plages.filter(p => +p.j === x.getDay()).forEach(p => { for (let m = mn(p.de); m + d.duree <= mn(p.a); m += d.duree) if (new Date(`${jour}T${hm(m)}`) - Date.now() >= 864e5 && !(DB.rdv || []).some(r => r.coach === c && !r.annule && r.jour === jour && mn(r.heure) < m + d.duree && m < mn(r.heure) + +r.duree)) out.push({ jour, heure: hm(m) }); }); } return out; };
 const monLien = x => DB.liens.find(l => l.id === x && l.eleve === u && !l.revoque) || err('accès retiré');
 if (f === 'creneaux') { const l = monLien(b.p_lien), d = DB.dispo?.[l.coach]; return { duree: d?.duree || 60, lieu: d?.lieu || '', creneaux: libres(l.coach) }; }
 if (f === 'resa') { const l = monLien(b.p_lien); libres(l.coach).some(c => c.jour === b.p_jour && c.heure === b.p_heure) || err('ce créneau n’est plus libre'); const r = { id: id(), coach: l.coach, lien: l.id, nom: l.eleve_nom, jour: b.p_jour, heure: b.p_heure, duree: DB.dispo[l.coach].duree, lieu: DB.dispo[l.coach].lieu, statut: 'demande' }; (DB.rdv = DB.rdv || []).push(r); return r.id; }
 if (f === 'demandes') return (DB.rdv || []).filter(r => r.coach === u && r.statut === 'demande' && !r.annule);
 if (f === 'resa_repondre') { const r = DB.rdv.find(x => x.id === b.p_id && x.coach === u && x.statut === 'demande' && !x.annule) || err('cette demande n’est plus en attente'); r.statut = b.p_ok ? 'ok' : 'refuse'; r.annule = !b.p_ok; return null; }
 if (f === 'resa_mes') return { ouverts: DB.liens.filter(l => l.eleve === u && !l.revoque && DB.dispo?.[l.coach]?.actif && DB.dispo[l.coach].plages.length).map(l => l.id), demandes: (DB.rdv || []).filter(r => ['demande', 'refuse'].includes(r.statut) && DB.liens.some(l => l.id === r.lien && l.eleve === u && !l.revoque)).map(r => ({ ...r, coach: DB.liens.find(l => l.id === r.lien).coach_nom })) };
 if (f === 'resa_annuler') { const r = DB.rdv.find(x => x.id === b.p_id && !x.annule) || err('rendez-vous introuvable'); monLien(r.lien); r.annule = true; r.statut = 'annule_eleve'; return null; }
 if (f === 'prog_save') { if (!b.p_id) { const p = { id: id(), coach: u, data: b.p_data, archive: false, maj: now() }; DB.progs.push(p); return p.id; } const p = DB.progs.find(x => x.id === b.p_id && x.coach === u) || err('programme introuvable'); p.data = b.p_data; p.maj = now(); return p.id; }
 if (f === 'prog_archive') { const p = DB.progs.find(x => x.id === b.p_id && x.coach === u); if (p) p.archive = true; return null; }
 if (f === 'code') { DB.progs.find(x => x.id === b.p_prog && x.coach === u) || err('programme introuvable'); const c = 'K7QP' + (100 + seq++); DB.liens.push({ id: id(), code: c, coach: u, coach_nom: b.p_coach_nom, prog: b.p_prog, eleve: null, eleve_nom: '', opts: { un: true, protege: true, voir: true, repartage: false, ...b.p_opts }, suivi: { niveau: 'normal' }, nutri: {}, repas_ok: false, revoque: false, cree: now() }); return c; }
 if (f === 'peek') { const l = DB.liens.filter(x => x.code === clean(b.p_code) && !x.revoque).sort((a, c) => (a.eleve ? 1 : 0) - (c.eleve ? 1 : 0))[0] || err('code inconnu'); if (l.eleve && l.eleve !== u && l.opts.un) err('code déjà utilisé'); const d = DB.progs.find(p => p.id === l.prog)?.data || {}; return { coach: l.coach_nom, moi: l.coach === u, opts: l.opts, nom: d.nom, jours: (d.jours || []).length, deja: l.eleve === u }; }
 if (f === 'join') { const m = DB.liens.find(x => x.code === clean(b.p_code) && !x.revoque && x.eleve === u); if (m) return m.id; const l = DB.liens.find(x => x.code === clean(b.p_code) && !x.revoque && !x.eleve) || err('code inconnu ou déjà utilisé'); if (l.coach === u) err('c\'est ton propre code'); l.eleve = u; l.eleve_nom = b.p_nom; l.rejoint = now(); return l.id; }
 if (f === 'mes_coachs') return DB.liens.filter(l => l.eleve === u && !l.revoque).map(l => ({ id: l.id, code: l.code, coach: l.coach_nom, opts: l.opts, nutri: l.nutri, repas_ok: l.repas_ok, moi: l.eleve_nom, prog: DB.progs.find(p => p.id === l.prog)?.data || null, events: DB.events.filter(e => e.lien === l.id && ['retour', 'reponse', 'seance', 'douleur'].includes(e.kind)) }));
 if (f.startsWith('chat') || f.startsWith('msg_')) { DB.chat = DB.chat || {}; DB.msgs = DB.msgs || []; const M = x => { const l = DB.liens.find(y => y.id === x && !y.revoque); return l && (l.coach === u ? 'coach' : l.eleve === u ? 'eleve' : null) || err('accès retiré'); };
  if (f === 'chat_ok') { M(b.p_lien) === 'eleve' || err('accès refusé'); DB.chat[b.p_lien] = 1; return null; }
  if (f === 'msg_liste') { M(b.p_lien); return { actif: !!DB.chat[b.p_lien], msgs: DB.msgs.filter(m => m.lien === b.p_lien).map(m => ({ id: m.id, moi: m.par === u, texte: m.texte, photo: !!m.photo, at: m.at })) }; }
  if (f === 'msg_photo') { const m = DB.msgs.find(x => x.id === b.p_id); M(m.lien); return m.photo; }
  if (f === 'msg_envoyer') { const r = M(b.p_lien); DB.chat[b.p_lien] || err('messagerie pas encore activée'); if (b.p_photo && r !== 'eleve') err('seul l’élève'); const m = { id: seq++, lien: b.p_lien, par: u, texte: b.p_texte || null, photo: b.p_photo || null, at: now() }; DB.msgs.push(m); return m.id; }
  if (f === 'msg_suppr') { DB.msgs = DB.msgs.filter(m => !(m.id === b.p_id && m.par === u)); return null; } }
 if (f === 'offre') return { applique: !!DB.regle, max: DB.max ?? null, eleves: DB.liens.filter(l => l.coach === u && l.eleve && !l.revoque).length };
 if (f === 'tableau') { const L = DB.liens.filter(l => l.coach === u && !l.revoque); return { progs: DB.progs.filter(p => p.coach === u && !p.archive).map(p => ({ id: p.id, data: p.data, maj: p.maj })), liens: L.map(l => ({ id: l.id, code: l.code, prog: l.prog, eleve: !!l.eleve, nom: l.eleve_nom, opts: l.opts, suivi: l.suivi, nutri: l.nutri, repas_ok: l.repas_ok, cree: l.cree, rejoint: l.rejoint })), events: DB.events.filter(e => L.some(l => l.id === e.lien)) }; }
 if (f === 'lien_set') { const l = DB.liens.find(x => x.id === b.p_lien && x.coach === u) || err('élève introuvable'); ['suivi', 'nutri', 'prog', 'revoque'].forEach(k => { if (k in b.p_patch) l[k] = b.p_patch[k]; }); return null; }
 if (f === 'eleve_set') { const l = DB.liens.find(x => x.id === b.p_lien && x.eleve === u); if (l) { if ('repas_ok' in b.p_patch) l.repas_ok = b.p_patch.repas_ok; if (b.p_patch.quitter) l.revoque = true; } return null; }
 if (f === 'event') { const l = DB.liens.find(x => x.id === b.p_lien && !x.revoque) || err('accès retiré'); const r = l.coach === u ? 'coach' : l.eleve === u ? 'eleve' : err('pas autorisé'); if (r === 'coach' && !['retour', 'seance'].includes(b.p_kind)) err('pas autorisé'); if (r === 'eleve' && b.p_kind === 'retour') err('pas autorisé'); if (b.p_kind === 'repas' && !l.repas_ok) err('repas non partagés');
  const e = { id: DB.events.length + 1, lien: l.id, role: r, kind: b.p_kind, data: b.p_data, created_at: now() }; DB.events.push(e); return e.id; }
 if (f === 'events_get') { const l = DB.liens.find(x => x.id === b.p_lien && !x.revoque && (x.coach === u || x.eleve === u)); return l ? DB.events.filter(e => e.lien === l.id && e.id > (b.p_after || 0)).map(({ lien, ...e }) => e) : []; }
 if (f.startsWith('fiche_') && DB.fiches) { const F = DB.fiches, mine = x => x.coach === u;
  if (f === 'fiche_liste') return F.filter(mine).map(x => { const l = DB.liens.find(y => y.id === x.lien && !y.revoque); return { ...x, coach: undefined, lien: l?.id || null, rejoint: !!l?.eleve, code: l && !l.eleve ? l.code : null }; });
  if (f === 'fiche_save') { let x = F.find(y => y.id === b.p_id && mine(y)); if (!x) { x = { id: id(), coach: u, lien: null }; F.push(x); } Object.assign(x, b.p_data, b.p_data.lien ? {} : { lien: x.lien }); return x.id; }
  if (f === 'fiche_inviter') { const x = F.find(y => y.id === b.p_id && mine(y)) || err('fiche introuvable'); const c = 'FCHE' + (100 + seq++), l = { id: id(), code: c, coach: u, coach_nom: b.p_coach_nom, prog: null, eleve: null, eleve_nom: '', opts: { un: true }, suivi: {}, nutri: {} }; DB.liens.push(l); x.lien = l.id; return c; }
  if (f === 'fiche_suppr') { const x = F.find(y => y.id === b.p_id && mine(y)); const l = x && DB.liens.find(y => y.id === x.lien); if (l) l.revoque = true; DB.fiches = F.filter(y => y !== x); return null; } }
 err('fonction inconnue ' + f);
}
async function fakeSupa(route) {
 const req = route.request(), u = new URL(req.url()), f = u.pathname.split('/').pop(), b = req.postDataJSON?.() || {}, who = (req.headers().authorization || '').replace('Bearer ', '');
 const json = (v, s = 200) => route.fulfill({ status: s, contentType: 'application/json', body: JSON.stringify(v) });
 if (u.pathname.includes('/auth/v1/')) return json({ access_token: who, refresh_token: 'y', expires_in: 3600, user: { email: who + '@exemple.fr' }, external: {} });
 const D = DOCS[who] || DOCS.julie;
 if (f === 'tf_my_foyers') return json([{ foyer_id: 'f-' + who, nom: who }]);
 if (f === 'tf_get') return json({ data: D.data, rev: D.rev });
 if (f === 'tf_patch') { (b.p_ops || []).forEach(o => o.d ? delPath(D.data, o.p) : setPath(D.data, o.p, o.v)); D.rev++; return json(D.rev); }
 if (f.startsWith('tf_coach_')) { try { return json(coach(f.slice(9), b, who)); } catch (e) { return json({ message: e.message }, 400); } }
 return json(null);
}

(async () => {
 await new Promise(r => srv.listen(0, '127.0.0.1', r));
 const URL0 = `http://localhost:${srv.address().port}/index.html`;
 const br = await pw.chromium.launch({ ...(chrome ? { executablePath: chrome } : {}) });
 const errs = [];
 async function phone(who) {
  const ctx = await br.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, serviceWorkers: 'block', locale: 'fr-FR' });
  await ctx.route(/supabase\.co/, fakeSupa); await ctx.route(/openfoodfacts|jsdelivr/, r => r.abort());
  await ctx.addInitScript(w => { if (localStorage.getItem('tf_sess')) return; localStorage.setItem('tf_sess', JSON.stringify({ at: w, rt: 'y', exp: Date.now() + 864e5, email: w + '@exemple.fr' })); localStorage.setItem('tf_coach_tuto', '1'); localStorage.setItem('tf_foyer', 'f-' + w); localStorage.setItem('mx:me', 'a'); if (w === 'julie') localStorage.setItem('tf_coach_offre', '1'); localStorage.setItem('tf_tuto.a', '1'); localStorage.setItem('lm_tab', 'jour'); }, who);
  const p = await ctx.newPage(); p.setDefaultTimeout(6000); p.on('pageerror', e => errs.push(who + ': ' + e.message)); p.on('dialog', d => d.accept());
  await p.goto(URL0); await p.waitForSelector('nav [data-lm=tab]', { timeout: 15000 }); await p.waitForTimeout(1200);
  return p;
 }
 const tab = async (p, t) => { await p.click(`nav [data-lm=tab][data-t=${t}]`); await p.waitForTimeout(300); };
 const co = async p => (await p.textContent('#co').catch(() => '')).replace(/\s+/g, ' ');
 const shot = async (p, n) => { if (process.env.SHOTS) await p.screenshot({ path: path.join(process.env.SHOTS, n + '.png') }); };
 const click = async (p, s) => { await p.click(s); await p.waitForTimeout(250); };
 const J = await phone('julie'), L = await phone('lucas');

 await tab(L, 'muscu'); await L.click('[data-mu=mv][data-v=seance]').catch(() => {}); await L.waitForTimeout(200);
 check('sans la formule Coach, pas de « Mode coach »', !await L.$('[data-co=open]') && !!await L.$('[data-co=joinopen]'));
 console.log('1. Julie écrit un programme');
 await tab(J, 'muscu'); await J.click('[data-mu=mv][data-v=seance]').catch(() => {}); await J.waitForTimeout(200);
 check('lien « Mode coach » dans Muscu', !!await J.$('[data-co=open]'));
 check('accès rapide coach en haut de page', !!await J.$('header .tf-coachq') && !await L.$('header .tf-coachq')); await shot(J, 'coachq');
 await click(J, '.mu-more summary'); await click(J, '[data-co=open]'); await J.waitForSelector('[data-co=newprog]');
 check('accueil coach : pas encore d’élève', /Pas encore d’élève/.test(await co(J)));
 await J.evaluate(() => localStorage.removeItem('tf_coach_tuto')); await click(J, '[data-co=back]'); await click(J, 'header .tf-coachq');
 check('premier passage : guide sur un seul écran', /trois gestes/.test(await co(J)) && await J.$$eval('.co-tu-l', l => l.length) === 3); await shot(J, 'tuto');
 await click(J, '[data-co=tufin]'); await J.waitForSelector('[data-co=newprog]');
 check('le guide finit sur l’accueil coach', /Mes élèves/.test(await co(J)));
 await click(J, '[data-co=newprog]');
 await J.fill('[data-cf=pnom]', 'Prise de masse 8 semaines'); await J.fill('[data-cf=jl]', 'Jour A · Push');
 await click(J, '[data-co=addex]'); await J.fill('#coq', 'pec'); await J.waitForTimeout(200);
 const pec = await J.$$eval('[data-co=pickex]', l => l.map(x => x.dataset.v));
 check('recherche par muscle « pec » propose des exercices de l’app', pec.some(x => /couché/i.test(x)), pec.slice(0, 5).join(', '));
 await click(J, '[data-co=pickex][data-v="Développé couché"]');
 await J.fill('[data-cx=s][data-k="0"]', '4'); await J.fill('[data-cx=r][data-k="0"]', '8'); await J.fill('[data-cx=pct][data-k="0"]', '70'); await J.fill('[data-cx=note][data-k="0"]', 'Descente lente, 3 s');
 await click(J, '[data-co=addex]'); await J.fill('#coq', 'Pompes lestées tempo'); await J.waitForTimeout(150);
 check('exercice perso proposé quand il n’existe pas', !!await J.$('[data-co=pickown]'));
 await click(J, '[data-co=pickown]');
 check('exercice perso marqué « créé par toi » avec champ vidéo', /Exercice créé par toi/.test(await co(J)) && !!await J.$('[data-cx=vid]'));
 await J.fill('[data-cx=vid][data-k="1"]', 'https://exemple.fr/demo.mp4'); await shot(J, '01-programme');
 await click(J, '[data-co=addex]'); await click(J, '[data-co=newex]'); await J.fill('[data-cf=ne-n]', 'Tirage maison'); await J.fill('[data-cf=ne-note]', 'Dos plat'); await J.fill('[data-cf=ne-vid]', 'exemple.fr/t.mp4'); await shot(J, '01-creer'); await click(J, '[data-co=savex]');
 check('exercice créé en haut de la liste, avec consigne et vidéo', await J.inputValue('[data-cx=note][data-k="2"]') === 'Dos plat' && await J.inputValue('[data-cx=vid][data-k="2"]') === 'https://exemple.fr/t.mp4');
 await click(J, '[data-co=exdel][data-k="2"]');
 await click(J, '[data-co=addjour]'); await J.fill('[data-cf=jl]', 'Jour B · Jambes'); await click(J, '[data-co=avec][data-v="1"]');
 check('séance « Accompagné » expliquée', /Séance avec Julie/.test(await co(J)));
 await click(J, '[data-co=addex]'); await J.fill('#coq', 'squat'); await J.waitForTimeout(150); await click(J, '[data-co=pickex][data-v="Squat"]');
 await click(J, '[data-co=saveprog]'); await J.waitForTimeout(400);
 check('programme enregistré sur le serveur (2 séances, exercice perso, accompagné)', DB.progs.length === 1 && DB.progs[0].data.jours.length === 2 && DB.progs[0].data.jours[0].ex[1].own && DB.progs[0].data.jours[1].avec, JSON.stringify(DB.progs[0]?.data));
 check('le % du max est gardé en nombre', DB.progs[0].data.jours[0].ex[0].pct === 70);

 console.log('2. Partager par code');
 await click(J, '[data-co=share]');
 check('options : un seul élève et protégé activés par défaut', await J.$eval('[data-k=un]', b => b.getAttribute('aria-checked')) === 'true' && await J.$eval('[data-k=protege]', b => b.getAttribute('aria-checked')) === 'true');
 check('on ne promet pas « capture impossible »', /Aucune app ne peut empêcher une photo/.test(await co(J)));
 await click(J, '[data-co=mkcode]'); await J.waitForTimeout(300);
 const code = DB.liens[0]?.code;
 await shot(J, '02-code');
 check('code créé et affiché', !!code && (await co(J)).includes(code.slice(0, 4) + '-'), code);

 console.log('3. Lucas entre le code');
 await tab(L, 'muscu'); await L.click('[data-mu=mv][data-v=seance]').catch(() => {}); await L.waitForTimeout(200);
 await click(L, '.mu-more summary'); await click(L, '[data-co=joinopen]'); await L.fill('#cocode', 'zzzzz'); await click(L, '[data-co=peek]'); await L.waitForTimeout(200);
 check('mauvais code refusé avec un message clair', /Code inconnu/.test(await L.textContent('body')));
 await L.fill('#cocode', code.slice(0, 4) + '-' + code.slice(4)); await click(L, '[data-co=peek]'); await L.waitForTimeout(300);
 check('aperçu : coach, programme et ce qu’il verra', /Julie/.test(await co(L)) && /Prise de masse/.test(await co(L)) && /restent privés/.test(await co(L)));
 await click(L, '[data-co=dojoin]'); await L.waitForTimeout(500);
 check('Lucas est relié à Julie', DB.liens[0].eleve === 'lucas' && DB.liens[0].eleve_nom === 'Lucas');
 check('programme protégé : filigrane avec prénom et code', !!await L.$('#co.co-prot .co-wm') && (await L.textContent('.co-wm')).includes('Lucas · ' + code.slice(0, 4)));
 await L.evaluate(() => window.dispatchEvent(new Event('blur'))); await L.waitForTimeout(50);
 check('écran flouté quand l’app perd le focus', !!await L.$('#co.co-hid'));
 await L.evaluate(() => window.dispatchEvent(new Event('focus')));
 const copie = await L.evaluate(() => { const e = new Event('copy', { bubbles: true, cancelable: true }); document.querySelector('#co .co-p h2').dispatchEvent(e); return e.defaultPrevented; });
 check('copie bloquée sur le programme', copie);
 await shot(L, '03-programme-eleve');
 check('exercice « Accompagné » visible chez l’élève', /Avec Julie/.test(await co(L)));
 await click(L, '[data-co=back]');
 check('carte « Programme de Julie » dans Muscu', /Programme de Julie/.test(await L.textContent('#app')));
 // un 2e élève ne peut pas réutiliser le code
 let reuse = ''; try { coach('join', { p_code: code, p_nom: 'X' }, 'autre'); } catch (e) { reuse = e.message; }
 check('code « un seul élève » bloqué pour un autre', /déjà utilisé/.test(reuse), reuse);

 console.log('4. Lucas fait sa séance, Julie suit en direct');
 // max estimé de Lucas au couché : 100 kg × 6 => 120 kg, 70 % = 85 kg
 await L.evaluate(() => MM.setMany({ 'mxml.a.old1': { d: '2026-12-10', t: '10:00', ex: 'Développé couché', kg: 100, reps: 6, sets: 3 } })); await L.waitForTimeout(200);
 await click(L, '.co-card [data-co=startj]'); await L.waitForSelector('[data-cr=kg]');
 check('charge proposée = 70 % du max estimé', await L.$eval('[data-cr=kg]', i => i.value) === '85', await L.$eval('[data-cr=kg]', i => i.value));
 await shot(L, '04-seance-eleve');
 check('consigne du coach affichée pendant la séance', /Descente lente/.test(await co(L)));
 check('séance protégée (filigrane)', !!await L.$('#co.co-prot .co-wm'));
 await click(L, '[data-co=valset]'); await L.waitForTimeout(200);
 check('début et série envoyés au coach', DB.events.some(e => e.kind === 'debut') && DB.events.some(e => e.kind === 'serie' && e.data.kg === 85 && e.data.r === 8));
 await click(J, '[data-co=home]').catch(() => {}); await J.evaluate(() => CO.open()); await J.waitForTimeout(500);
 check('Julie voit Lucas « En séance »', /En séance/.test(await co(J)));
 await click(J, '[data-co=eleve]'); await J.waitForTimeout(300);
 await shot(J, '05-fiche-direct');
 check('fiche : séance en direct avec la dernière série', /En séance maintenant/.test(await co(J)) && /Développé couché : 85 kg × 8/.test(await co(J)), (await co(J)).slice(0, 300));
 for (let i = 0; i < 3; i++) await click(L, '[data-co=valset]');
 check('après 4 séries, exercice suivant', /Pompes lestées tempo/.test(await L.textContent('#co .co-cur h3')));
 check('vidéo de démo du coach', !!await L.$('.co-vid[href="https://exemple.fr/demo.mp4"]'));
 await L.fill('[data-cr=kg]', '0'); await L.fill('[data-cr=rr]', '12'); await click(L, '[data-co=valset]');
 await click(L, '[data-co=nextex]');
 check('fin : ressenti et douleur', /Comment c’était/.test(await co(L)) && !!await L.$('[data-co=zone][data-v=Genou]'));
 await click(L, '[data-co=ress][data-v=dur]'); await click(L, '[data-co=zone][data-v=Genou]'); await L.fill('[data-cf=fnote]', 'Gêne au genou gauche');
 await shot(L, '06-fin');
  await click(L, '[data-co=endrun]'); await L.waitForTimeout(500);
 const S = DB.events.find(e => e.kind === 'seance');
 check('séance envoyée avec ressenti, douleur et note', S && S.data.ressenti === 'dur' && S.data.douleur === 'Genou' && S.data.ex.length === 2 && S.data.ex[0].sets.length === 4, JSON.stringify(S?.data));
 check('douleur envoyée à part (alerte)', DB.events.some(e => e.kind === 'douleur' && e.data.zone === 'Genou'));
 const ml = Object.values(DOCS.lucas.data.mxml?.a || {}).filter(e => e.coach === 'Julie');
 check('séance dans l’historique de Lucas', ml.length === 2 && ml[0].day === 'Jour A · Push', JSON.stringify(ml));
 check('la prochaine séance passe au Jour B', /Jour B/.test(await L.textContent('#app .co-card h3')));

 console.log('5. Julie note la séance et règle le suivi');
 await J.evaluate(() => CO.open()); await J.waitForTimeout(500);
 const home = await co(J);
 await shot(J, '07-bilan');
 check('bilan : 1 / 3 et douleur signalée', /1 \/ 3/.test(home) && /Douleur genou/.test(home), home.slice(0, 400));
 check('à faire en priorité : voir la douleur', /Voir la douleur de Lucas/.test(home));
 await click(J, '[data-co=eleve]');
 check('ouvrir un élève : sa fiche (diète, muscu), pas le programme directement', /Sa diète/.test(await co(J)) && /Sa muscu/.test(await co(J)) && !await J.$('[data-cf=lprog]'));
 await shot(J, '07b-dossier'); await click(J, '[data-co=ft][data-v=muscu]'); await click(J, '[data-co=seance]');
 check('détail : séries, ressenti, douleur', /85 × 8/.test(await co(J)) && /Très dur/.test(await co(J)) && /Douleur genou/.test(await co(J)));
 await shot(J, '08-noter');
 await click(J, '[data-co=phr][data-v="Bravo !"]'); await click(J, '[data-co=sendrt]'); await J.waitForTimeout(300);
 const RT = DB.events.find(e => e.kind === 'retour');
 check('retour « Bien » envoyé, relié à la séance', RT && RT.data.note === 'bien' && RT.data.seance === S.id && /Bravo/.test(RT.data.txt), JSON.stringify(RT));
 await click(J, '[data-co=ft][data-v=suivi]'); await click(J, '[data-co=niv][data-v=pousse]'); await J.waitForTimeout(200);
 check('niveau de suivi « Poussé » enregistré pour Lucas', DB.liens[0].suivi.niveau === 'pousse');
 await click(J, '[data-co=tg][data-k="al:serie"]'); await J.waitForTimeout(200);
 await shot(J, '09-alertes');
 check('alerte coupée une par une', DB.liens[0].suivi.serie === false, JSON.stringify(DB.liens[0].suivi));
 await click(J, '[data-co=ft][data-v=repas]'); await J.fill('[data-cf=nk]', '2900'); await J.fill('[data-cf=np]', '160');
 await J.fill('[data-cm=n][data-k="0"]', 'Skyr et avoine'); await J.fill('[data-cm=k][data-k="0"]', '420'); await J.fill('[data-cm=p][data-k="0"]', '32');
 const plat = await J.evaluate(() => RP.plats()[0]); await J.fill('[data-cm=n][data-k="1"]', plat.nom); await J.fill('[data-cf=nmot]', 'Garde la collation');
 check('plat de l’app : calories remplies seules', await J.$eval('[data-cm=k][data-k="1"]', i => +i.value) === plat.k);
 await J.fill('[data-cm=q][data-k="1"]', String(plat.g * 2));
 check('grammes doublés : calories doublées', Math.abs(await J.$eval('[data-cm=k][data-k="1"]', i => +i.value) - 2 * plat.k) <= 1);
 await J.fill('[data-cm=q][data-k="0"]', '300 g de skyr');
 await shot(J, '09b-assiette-coach'); await click(J, '[data-co=savenutri]'); await J.waitForTimeout(200);
 check('objectifs repas fixés', DB.liens[0].nutri.kcal === 2900 && DB.liens[0].nutri.p === 160);

 console.log('6. Lucas voit le retour et les objectifs');
 await L.reload(); await L.waitForSelector('nav [data-lm=tab]'); await L.waitForTimeout(1500); await tab(L, 'jour');
 const jr = (await L.textContent('#app')).replace(/\s+/g, ' ');
 await shot(L, '10-aujourdhui');
 check('Aujourd’hui : « Julie a vu ta séance » avec le mot', /Julie a vu ta séance/.test(jr) && /Bravo/.test(jr));
 check('objectif calories de Julie dans le journal', /objectif de Julie/i.test(jr) && /2 ?900/.test(jr), jr.slice(0, 300));
 await click(L, '.co-jr [data-co=vu]'); await L.waitForTimeout(200);
 check('« Merci ! » répond au coach et range la carte', DB.events.some(e => e.kind === 'reponse') && !await L.$('.co-jr'));

 await click(L, '.co-as'); await L.waitForSelector('[data-co=coche]'); await shot(L, '10b-assiette');
 check('élève : ses repas et le mot du coach', /Skyr et avoine/.test(await co(L)) && /Garde la collation/.test(await co(L)));
 await click(L, '[data-co=coche][data-m=b]'); check('repas coché : noté dans le journal', await L.evaluate(() => MX.has(`coach:${CO.M[0].id}:b`)));
 await click(L, '[data-co=coche][data-m=b]'); check('décoché : retiré du journal', !await L.evaluate(() => MX.has(`coach:${CO.M[0].id}:b`)));
 check('élève : la quantité est affichée', /300 g de skyr/.test(await co(L)));
 check('suivi des repas non partagé : pas d’option', !await L.$('[data-co=tg][data-k^="coches:"]'));
 await click(L, '[data-co=back]'); await L.evaluate(() => CO.M[0].id); await L.evaluate(() => document.querySelector('.co-as').click()); await L.waitForTimeout(300);
 const lienId = DB.liens[0].id; DB.liens[0].repas_ok = true; await L.evaluate(() => { CO.M[0].repas_ok = true; }); await click(L, '[data-co=coche][data-m=b]');
 check('sans accord : rien envoyé au coach', !DB.events.some(e => e.kind === 'repas' && e.data.prevus));
 await click(L, '[data-co=tg][data-k^="coches:"]');
 check('avec accord : repas cochés envoyés', DB.events.some(e => e.kind === 'repas' && e.data.coches === 1 && e.data.prevus === 2));
 await J.evaluate(() => CO.open()); await J.waitForTimeout(400); await click(J, '[data-co=eleve]'); await click(J, '[data-co=ft][data-v=repas]');
 check('coach : « 1 sur 2 » repas suivis', /Repas suivis/.test(await co(J)) && /1 sur 2/.test(await co(J))); await shot(J, '10c-suivis');
 await click(J, '[data-co=back]'); await shot(J, '10d-accueil');
 check('verrou éteint : aucun quota affiché', !/dans ta formule|arrêtée/.test(await co(J)));
 DB.regle = 1; DB.max = 10; await J.evaluate(() => CO.open()); await J.waitForTimeout(400); check('quota « 1 élève sur 10 »', /1 élève sur 10 dans ta formule/.test(await co(J))); DB.regle = 0; await click(J, '[data-co=back]');
 await click(L, '[data-co=courses]'); await L.waitForTimeout(500);
 check('« Ajouter à mes courses » : le plat est dans la semaine', await L.evaluate(() => Object.values(MM.S.mxmp || {}).some(w => (w.d || []).length)));
 console.log('7. Coacher en salle');
 await J.evaluate(() => CO.open()); await J.waitForTimeout(400); await click(J, '[data-co=eleve]'); await click(J, '[data-co=salle]');
 check('choix de la séance, Jour B prévue avec Julie', /prévue avec toi/.test(await co(J)));
 await click(J, '[data-co=salj][data-k="1"]'); await J.fill('[data-cr=kg]', '80'); await J.fill('[data-cr=rr]', '8'); await J.fill('[data-cr=sn]', 'Dos bien droit'); await click(J, '[data-co=valset]');
 await click(J, '[data-co=nextex]'); await J.fill('[data-cf=fnote]', 'Grosse séance'); await click(J, '[data-co=endrun]'); await J.waitForTimeout(500);
 const SC = DB.events.find(e => e.kind === 'seance' && e.role === 'coach');
 check('séance notée par la coach', SC && SC.data.ex[0].sets[0].kg === 80 && /Dos bien droit/.test(SC.data.ex[0].note), JSON.stringify(SC?.data));
 check('pas de serie en direct envoyée par la coach', !DB.events.some(e => e.kind === 'serie' && e.role === 'coach'));
 await L.reload(); await L.waitForSelector('nav [data-lm=tab]'); await L.waitForTimeout(1800);
 const imp = Object.entries(DOCS.lucas.data.mxml?.a || {}).filter(([k]) => k.startsWith('c' + SC.id + 'x'));
 check('la séance arrive dans l’historique de Lucas (une seule fois)', imp.length === 1 && imp[0][1].kg === 80, JSON.stringify(imp));
 await L.reload(); await L.waitForSelector('nav [data-lm=tab]'); await L.waitForTimeout(1500);
 check('pas importée deux fois', Object.keys(DOCS.lucas.data.mxml.a).filter(k => k.startsWith('c' + SC.id + 'x')).length === 1);

 console.log('7 bis. Messages et photos');
 await L.reload(); await L.waitForSelector('nav [data-lm=tab]'); await L.waitForTimeout(1500); await tab(L, 'muscu'); await L.click('[data-mu=mv][data-v=seance]').catch(() => {}); await L.waitForTimeout(200);
 await click(L, '.co-card [data-co=mon]'); await click(L, '[data-co=chat]'); await L.waitForTimeout(300);
 check('l’élève doit confirmer qu’il est majeur', /18 ans ou plus/.test(await co(L))); await shot(L, 'chat0');
 await click(L, '[data-co=chatok]'); await L.waitForTimeout(300); await L.fill('[data-cf=msg]', 'Voici ma photo'); await click(L, '[data-co=msgsend]'); await L.waitForTimeout(400);
 await L.setInputFiles('[data-cf=photo]', path.join(__dirname, '..', 'icons', 'icon-192.png')); await L.waitForTimeout(900);
 check('message et photo envoyés, photo réduite en JPEG', DB.msgs.length === 2 && DB.msgs[1].photo.startsWith('data:image/jpeg;base64,'), JSON.stringify((DB.msgs || []).map(m => (m.texte || m.photo || '').slice(0, 30))));
 check('photo affichée chez l’élève', !!await L.$('#co .co-b img')); await shot(L, 'chat1');
 await J.evaluate(() => CO.open()); await J.waitForTimeout(400); await click(J, '[data-co=eleve]'); await click(J, '[data-co=chat]'); await J.waitForTimeout(500);
 check('la coach voit le message et la photo, sans bouton d’envoi de photo', /Voici ma photo/.test(await co(J)) && !!await J.$('#co .co-b img') && !await J.$('[data-cf=photo]') && !await J.$('[data-co=msgsup]')); await shot(J, 'chat2');
 await J.fill('[data-cf=msg]', 'Belle progression'); await click(J, '[data-co=msgsend]'); await J.waitForTimeout(300);
 check('la coach répond', DB.msgs.at(-1).texte === 'Belle progression');
 await J.evaluate(() => CO.open()); await J.waitForTimeout(700);
 check('accueil coach : messagerie avec le dernier message de chaque élève', /Toi : Belle progression/.test(await J.$eval('.co-boite', e => e.textContent)));
 await shot(J, '19-messagerie'); await click(J, '.co-boite [data-co=chat]'); await J.waitForTimeout(400);
 await click(L, '[data-co=msgsup] >> nth=1'); await L.waitForTimeout(400);
 check('l’élève supprime sa photo', DB.msgs.length === 2 && !DB.msgs.some(m => m.photo));
 await click(L, '[data-co=back]'); await click(L, '[data-co=back]').catch(() => {});

 console.log('8. Programme modifié puis accès retiré');
 DB.progs[0].data.jours[0].l = 'Jour A · Pecs'; await L.reload(); await L.waitForSelector('nav [data-lm=tab]'); await L.waitForTimeout(1500); await tab(L, 'muscu'); await L.click('[data-mu=mv][data-v=seance]').catch(() => {}); await L.waitForTimeout(200);
 await click(L, '.co-card [data-co=mon]');
 check('l’élève a la nouvelle version du programme', /Jour A · Pecs/.test(await co(L)));
 await click(L, '[data-co=back]');
 await J.evaluate(() => CO.open()); await J.waitForTimeout(400); await click(J, '[data-co=eleve]'); await click(J, '[data-co=ft][data-v=suivi]'); await click(J, '[data-co=revoq]'); await J.waitForTimeout(300);
 check('accès retiré côté serveur', DB.liens[0].revoque === true);
 await L.reload(); await L.waitForSelector('nav [data-lm=tab]'); await L.waitForTimeout(1500); await tab(L, 'muscu'); await L.click('[data-mu=mv][data-v=seance]').catch(() => {}); await L.waitForTimeout(200);
 check('le programme a disparu chez Lucas', !await L.$('.co-card') && (await L.evaluate(() => localStorage.getItem('tf_coach_m'))) === '[]');

 console.log('Fiches clients et choix d’un plat');
 DB.fiches = []; await J.evaluate(() => CO.open()); await J.waitForTimeout(500);
 await click(J, '[data-co=addeleve]');
 check('« Ajouter un élève » ouvre directement sa fiche', !!await J.$('[data-cf=fc-nom]'));
 await J.fill('[data-cf=fc-nom]', 'Marie Dupont'); await J.fill('[data-cf=fc-email]', 'marie@exemple.fr'); await J.fill('[data-cf=fc-objectif]', 'Perdre 5 kg'); await click(J, '[data-co=fcsave]'); await J.waitForTimeout(400);
 check('fiche créée sans programme', DB.fiches.length === 1 && DB.fiches[0].nom === 'Marie Dupont' && !DB.fiches[0].lien);
 await click(J, '[data-co=fcinvite]'); await J.waitForTimeout(400);
 await J.evaluate(() => CO.open()); await J.waitForTimeout(500); await click(J, '.co-boite [data-co=invit]'); await J.waitForTimeout(300);
 check('messagerie d’une personne pas encore inscrite : reste dans Messages, avec son code', /Pas encore ouverte/.test(await co(J)) && !!await J.$('[data-co=fcsend]') && !await J.$('[data-cf=fc-nom]'));
 check('invitation : un code, sans programme', /FCHE/.test((await co(J)).replace('-', '')), (await co(J)).slice(0, 200));
 await J.evaluate(() => CO.open()); await J.waitForTimeout(500);
 check('accueil : la cliente apparaît avant d’entrer dans l’app', /Marie Dupont/.test(await co(J)) && /pas encore dans l’app/.test(await co(J)));
 const li = DB.liens.find(x => x.code.startsWith('FCHE')); li.eleve = 'lea'; li.eleve_nom = 'Marie'; DB.fiches[0].lien = li.id;
 await J.evaluate(() => CO.open()); await J.waitForTimeout(500); await click(J, `[data-co=eleve][data-id="${li.id}"]`); await J.waitForTimeout(300);
 check('sa fiche : coordonnées, objectif, pas de salle sans programme', /marie@exemple.fr/.test(await co(J)) && /Perdre 5 kg/.test(await co(J)) && !await J.$('[data-co=salle]'));
 await shot(J, '20-dossier-fiche');
 await click(J, '[data-co=ft][data-v=repas]'); await click(J, '[data-co=plats][data-k="1"]'); await J.fill('[data-cf=pq]', 'poulet'); await J.waitForTimeout(200);
 await shot(J, '21-choisir-plat');
 const platN = await J.textContent('#coplist [data-co=setplat] b'); await click(J, '#coplist [data-co=setplat]'); await J.waitForTimeout(300);
 check('diète : le plat choisi est rempli avec ses calories', (await J.inputValue('[data-cm=n][data-k="1"]')) === platN && +(await J.inputValue('[data-cm=k][data-k="1"]')) > 0, platN);
 await click(J, '[data-co=savenutri]'); await J.waitForTimeout(300);
 check('diète envoyée à l’élève', li.nutri?.repas?.[0]?.n === platN, JSON.stringify(li.nutri));

 console.log('Agenda du coach');
 await J.evaluate(() => CO.open()); await J.waitForTimeout(500);
 check('accueil : agenda vide', /Mon agenda/.test(await co(J)) && /Aucun rendez-vous à venir/.test(await co(J)));
 await click(J, '[data-co=agenda]'); check('calendrier du mois affiché', await J.$$eval('.co-cj', l => l.length) >= 28);
 await click(J, '[data-co=calm][data-v="1"]'); const jrdv = await J.$eval('.co-cj:nth-of-type(9)', b => b.dataset.v); await click(J, `[data-co=calj][data-v="${jrdv}"]`);
 await click(J, '[data-co=rdvnew]');
 check('le jour touché est prérempli', await J.inputValue('[data-cf=rd-jour]') === jrdv);
 await click(J, '[data-co=rdvsave]'); check('refusé sans personne', !(DB.rdv || []).length);
 await J.selectOption('[data-cf=rd-qui]', 'l:' + li.id); await J.fill('[data-cf=rd-heure]', '10:00'); await J.fill('[data-cf=rd-lieu]', 'Salle du centre'); await shot(J, '30-nouveau-rdv'); await click(J, '[data-co=rdvsave]'); await J.waitForTimeout(300);
 check('rendez-vous rattaché à l’élève', DB.rdv?.[0]?.lien === li.id && DB.rdv[0].nom === 'Marie' && DB.rdv[0].jour === jrdv, JSON.stringify(DB.rdv));
 await click(J, '[data-co=rdvnew]'); await J.selectOption('[data-cf=rd-qui]', 'x'); await J.waitForTimeout(200); await J.fill('[data-cf=rd-nom]', 'Paul'); await J.fill('[data-cf=rd-heure]', '14:30'); await click(J, '[data-co=rdvsave]'); await J.waitForTimeout(300);
 check('rendez-vous avec une personne hors liste', DB.rdv.length === 2 && DB.rdv[1].nom === 'Paul' && !DB.rdv[1].lien);
 check('le calendrier marque le jour (2 points) et liste les 2', await J.$$eval(`.co-cj[data-v="${jrdv}"] u`, l => l.length) === 2 && await J.$$eval('.co-rdv', l => l.length) === 2);
 await shot(J, '31-calendrier');
 await J.evaluate(() => CO.open()); await J.waitForTimeout(500); await shot(J, '32-accueil-agenda');
 check('accueil : prochains rendez-vous', /Marie/.test(await J.textContent('.co-ag')) && /Paul/.test(await J.textContent('.co-ag')));
 await click(J, `[data-co=eleve][data-id="${li.id}"]`); await J.waitForTimeout(300);
 check('fiche élève : ses rendez-vous', /Ses rendez-vous/.test(await co(J)) && await J.$$eval('.co-rdv', l => l.length) === 1); await shot(J, '33-fiche-rdv');
 await click(J, '.co-rdv'); await J.fill('[data-cf=rd-heure]', '11:15'); await click(J, '[data-co=rdvsave]'); await J.waitForTimeout(300);
 check('rendez-vous déplacé', DB.rdv[0].heure === '11:15' && DB.rdv.length === 2);
 console.log('Rendez-vous côté élève');
 // Lucas redevient élève de Julie : il ne doit voir que son rendez-vous
 const lu = DB.liens.find(x => x.eleve === 'lucas'); lu.revoque = false;
 const demain = (() => { const d = new Date(Date.now() + 864e5); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; })();
 coach('rdv_save', { p_data: { lien: lu.id, nom: 'Lucas', jour: demain, heure: '18:00', duree: 60, lieu: 'Parc; entrée nord', note: 'SECRET' } }, 'julie');
 await L.reload(); await L.waitForSelector('nav [data-lm=tab]'); await L.waitForTimeout(2000); await tab(L, 'jour');
 const app = await L.textContent('#app');
 check('élève : son rendez-vous sur Aujourd’hui', /Rendez-vous avec Julie/.test(app) && /Demain à 18:00/.test(app), app.slice(0, 300));
 check('élève : ni les rendez-vous des autres ni la note du coach', !/11:15|14:30|Marie|Paul|SECRET/.test(app + await L.evaluate(() => localStorage.getItem('tf_coach_rv'))));
 await shot(L, '34-eleve-aujourdhui');
 // notifications : faux téléphone abonnable
 await L.evaluate(() => { let p = 'default'; window.Notification = window.Notification || {}; Object.defineProperty(Notification, 'permission', { get: () => p, configurable: true }); Notification.requestPermission = async () => (p = 'granted'); window.PushManager = window.PushManager || function () {};
  const sub = { endpoint: 'https://fcm.googleapis.com/fcm/send/test', options: {}, getKey: () => new Uint8Array([1, 2, 3]).buffer, unsubscribe: async () => true };
  Object.defineProperty(navigator, 'serviceWorker', { configurable: true, value: { ready: Promise.resolve({ pushManager: { getSubscription: async () => null, subscribe: async () => sub } }), register: async () => {}, getRegistration: async () => null } });
  MM.tf.push = async (f, b) => { window.__push = { f, b }; }; MM.tf.fnUrl = () => 'data:application/json,{"cle":"BAXd-7vWUPasSOWP45EX9siI3dfIm-X2Fz5wXtbrGSxMVMMbDnuinCQjemyxYEHSMFqy1SX60NvrwbEyjQPsuUY"}'; MM.rerender(); });
 await click(L, '.co-rvj [data-co=notifon]'); await L.waitForTimeout(400);
 const pu = await L.evaluate(() => window.__push);
 check('notifications : le téléphone de l’élève est abonné', pu?.f === 'abonner' && /fcm/.test(pu.b.p_endpoint) && pu.b.p_p256dh === 'AQID' && !await L.$('.co-rvj [data-co=notifon]'), JSON.stringify(pu));
 const [dl] = await Promise.all([L.waitForEvent('download'), L.click('.co-rvj [data-co=ics]')]);
 const ics = fs.readFileSync(await dl.path(), 'utf8');
 check('fichier calendrier avec deux rappels', /DTSTART:\d{8}T180000/.test(ics) && /DTEND:\d{8}T190000/.test(ics) && ics.includes('TRIGGER:-P1D') && ics.includes('TRIGGER:-PT1H') && ics.includes('LOCATION:Parc\\; entrée nord'), ics);

 await click(J, '.co-rdv'); await click(J, '[data-co=rdvsuppr]'); await J.waitForTimeout(300);
 check('rendez-vous annulé', DB.rdv[0].annule === true && !await J.$('.co-rdv'));

 console.log('Réservation de créneaux');
 await J.evaluate(() => CO.open()); await J.waitForTimeout(600);
 await click(J, '.co-ag [data-co=dispo]'); await J.waitForTimeout(300);
 await click(J, '[data-co=dpadd]'); await J.selectOption('[data-dp=j][data-k="1"]', '4'); await J.fill('[data-dp=lieu]', 'Salle du centre'); await shot(J, '40-dispo'); await click(J, '[data-co=dpsave]'); await J.waitForTimeout(400);
 check('disponibilités enregistrées (2 plages, fuseau)', DB.dispo?.julie?.plages.length === 2 && DB.dispo.julie.plages[1].j === 4 && DB.dispo.julie.duree === 60 && !!DB.dispo.julie.tz, JSON.stringify(DB.dispo));
 const reload = async () => { await L.reload(); await L.waitForSelector('nav [data-lm=tab]'); await L.waitForTimeout(2000); await tab(L, 'muscu'); await L.click('[data-mu=mv][data-v=seance]').catch(() => {}); await L.waitForTimeout(300); };
 await reload();
 await click(L, '#app [data-co=resa]'); await L.waitForTimeout(400);
 const nb = await L.$$eval('[data-co=prendre]', l => l.length);
 check('élève : créneaux libres sur 3 semaines, sans aucun nom', nb >= 15 && !/Marie|Paul/.test(await co(L)), String(nb)); await shot(L, '41-creneaux');
 await click(L, '[data-co=prendre]'); await L.waitForTimeout(500);
 const dem = DB.rdv.find(r => r.statut === 'demande');
 check('demande envoyée, affichée en attente', !!dem && /En attente de la réponse de Julie/.test(await co(L)), await co(L)); await shot(L, '42-en-attente');
 await J.evaluate(() => CO.open()); await J.waitForTimeout(600); await shot(J, '43-demande');
 check('coach : la demande avec Accepter et Refuser', /Demandes de rendez-vous/.test(await co(J)) && !!await J.$('[data-co=demok]') && !await J.$(`.co-rdv[data-id="${dem.id}"]`));
 await click(J, '[data-co=demok]'); await J.waitForTimeout(400);
 check('acceptée : dans l’agenda du coach', dem.statut === 'ok' && !await J.$('[data-co=demok]') && !!await J.$(`.co-rdv[data-id="${dem.id}"]`));
 await reload(); await tab(L, 'jour');
 check('acceptée : chez l’élève avec calendrier et annulation', !!await L.$(`[data-co=ics][data-id="${dem.id}"]`) && !!await L.$(`[data-co=resano][data-id="${dem.id}"]`) || !!await L.$('.co-rvj'), await L.textContent('#app'));
 await tab(L, 'muscu'); await L.click('[data-mu=mv][data-v=seance]').catch(() => {}); await L.waitForTimeout(300);
 await click(L, '.co-card [data-co=resa]'); await L.waitForTimeout(400);
 check('le créneau pris n’est plus proposé', !await L.$(`[data-co=prendre][data-j="${dem.jour}"][data-h="${dem.heure}"]`));
 await click(L, '[data-co=prendre]'); await L.waitForTimeout(500);
 const d2 = DB.rdv.find(r => r.statut === 'demande');
 await J.evaluate(() => CO.open()); await J.waitForTimeout(600); await click(J, '[data-co=demnon]'); await J.waitForTimeout(400);
 check('refusée : retirée chez le coach', d2.statut === 'refuse' && d2.annule && !await J.$('[data-co=demok]'));
 await reload(); await click(L, '.co-card [data-co=mon]'); await L.waitForTimeout(300);
 check('refusée : l’élève le voit', /Refusé par Julie/.test(await co(L))); await shot(L, '44-mes-rdv');
 // annulation possible seulement à plus de 24 h
 Object.assign(dem, { jour: (() => { const d = new Date(Date.now() + 3 * 864e5); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; })() });
 await reload(); await click(L, '.co-card [data-co=mon]'); await click(L, `[data-co=resano][data-id="${dem.id}"]`); await L.waitForTimeout(400);
 check('annulation par l’élève', dem.annule && dem.statut === 'annule_eleve' && !await L.$(`[data-co=resano][data-id="${dem.id}"]`));

 check('aucune erreur JavaScript', !errs.length, errs.join(' | '));
 console.log(`\n${ok} réussis, ${ko} échoués`);
 await br.close(); srv.close(); process.exit(ko ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
