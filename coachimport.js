/* Toque & Forme — « Importer » du mode coach : élèves et programmes depuis un fichier, une photo ou un texte collé.
   Les fichiers bureautiques et les contacts sont lus sur le téléphone (coachlecture.js).
   Photos et PDF : fermés tant que IA vaut false (Antoine, 2026-12-28 : aucun coût avant la mise en ligne de l'app).
   Pour les ouvrir : déployer server/supabase/functions/import-coach, citer Anthropic dans confidentialite.html, puis IA = true.
   Rien n'est enregistré avant que le coach ait relu et touché « Enregistrer ». */
(() => {
'use strict';
const L = window.CIL, U = window.CO?._ui; if (!L || !U) return;
const { SCR, shell, head, go, back, esc, norm, api, toast, svg, IC } = U;
const $ = s => document.querySelector(s);
const S = () => U.ST;
let IM = null; // l'import en cours
const vide = () => ({ sources: [], blocs: [], eleves: [], progs: [], nonLu: [], sante: new Set(), remarques: [], erreurs: [], ia: false });
const exAll = () => window.MU?.exAll?.() || [];

/* ---------- Lecture par l'IA ---------- */
const IA = () => !!window.CI?.ia;
const BIENTOT = 'la lecture des photos et des PDF sera possible à la mise en ligne de l’app.';
let ETAT = null;
const IAERR = {
 'hors-ligne': 'Pas de connexion : les photos et les PDF ont besoin d’internet.', connexion: 'Reconnecte-toi à ton compte puis réessaie.',
 quota: 'Tu as atteint le nombre de lectures du jour. Elles reviennent demain.', reserve: 'La lecture des photos et des PDF n’est pas encore ouverte à ton compte.',
 pas_active: 'La lecture des photos et des PDF n’est pas encore activée.', trop_gros: 'Document trop lourd : envoie moins de pages à la fois.', trop_long: 'Document trop long : envoie-le en plusieurs fois.',
 trop_de_pages: 'Envoie 6 photos au plus à la fois.', image: 'Cette image ne s’ouvre pas : fais une capture d’écran ou enregistre-la en JPEG.', pdf: 'Ce PDF est abîmé.',
 illisible: 'Je n’ai pas réussi à lire ce document. Essaie une photo plus nette, bien à plat.', occupe: 'Le service de lecture est très demandé : réessaie dans une minute.',
};
async function appel(body, ms) {
 const f = window.MM?.fn; if (!f?.url || navigator.onLine === false) throw new Error('hors-ligne');
 const ac = new AbortController(), t = setTimeout(() => ac.abort(), ms);
 try {
  const r = await fetch(`${f.url}/functions/v1/import-coach`, { signal: ac.signal, method: 'POST', headers: { 'Content-Type': 'application/json', apikey: f.key, Authorization: 'Bearer ' + (await f.token?.().catch(() => f.key) || f.key) }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({})); if (!r.ok || j.erreur) throw new Error(j.erreur || 'http ' + r.status); return j;
 } finally { clearTimeout(t); }
}
const etat = async () => !IA() ? { autorise: false } : (ETAT = ETAT?.autorise ? ETAT : await appel({ etat: true }, 8000).catch(e => ({ autorise: false, why: e.message })));
const msgIA = e => IAERR[e?.message] || (e?.name === 'AbortError' ? 'La lecture a pris trop de temps : envoie moins de pages à la fois.' : 'La lecture n’a pas abouti : réessaie dans un instant.');
const b64 = blob => new Promise((ok, ko) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1] || ''); r.onerror = () => ko(new Error('image')); r.readAsDataURL(blob); });
async function image(file) {
 let bmp; try { bmp = await createImageBitmap(file); } catch (e) { throw new Error('image'); }
 const sc = Math.min(1, 2200 / Math.max(bmp.width, bmp.height)), c = document.createElement('canvas');
 c.width = Math.max(1, Math.round(bmp.width * sc)); c.height = Math.max(1, Math.round(bmp.height * sc));
 const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(bmp, 0, 0, c.width, c.height);
 return { data: c.toDataURL('image/jpeg', .87).split(',')[1], type: 'image/jpeg' };
}
/* Les envois : photos groupées par 6, un PDF à la fois */
async function envois(files) {
 const E = [], photos = files.filter(f => f.ia === 'image');
 for (let i = 0; i < photos.length; i += 6) { const g = photos.slice(i, i + 6); E.push({ noms: g.map(f => f.file.name), corps: async () => ({ images: await Promise.all(g.map(f => image(f.file))) }) }); }
 files.filter(f => f.ia === 'pdf').forEach(f => E.push({ noms: [f.file.name], corps: async () => { if (f.file.size > 8e6) throw new Error('trop_gros'); return { pdf: await b64(f.file) }; } }));
 files.filter(f => f.ia === 'texte').forEach(f => E.push({ noms: [f.nom], corps: async () => ({ texte: f.texte }) }));
 return E;
}
function ajouterIA(j) {
 IM.ia = true;
 (j.eleves || []).forEach(e => { if (e.nom) IM.eleves.push({ ...e, tel: L.telephone(e.tel) || e.tel }); else IM.nonLu.push([e.email, e.tel, e.objectif].filter(Boolean).join(' · ')); });
 (j.programmes || []).forEach(p => {
  const f = L.finir({ nom: p.nom, jours: p.jours.map(d => ({ nom: d.nom, ex: d.ex.map(x => ({ ...x, rest: x.rest ?? undefined })) })) });
  if (f.jours.length) IM.progs.push(f);
 });
 IM.nonLu.push(...(j.illisible || [])); (j.ignore || []).forEach(x => IM.sante.add(x)); if (j.remarque) IM.remarques.push(j.remarque);
}
async function lireIA(files) {
 const E = await envois(files); let i = 0;
 for (const e of E) {
  i++; shell(head('Lecture en cours') + `<p class="mut co-busy" role="status">Lecture ${E.length > 1 ? `${i} sur ${E.length}` : 'du document'}… Cela peut prendre une minute ou deux.</p>`);
  try { ajouterIA(await appel(await e.corps(), 150000)); IM.sources.push(...e.noms); }
  catch (er) { IM.erreurs.push(`${e.noms.join(', ')} : ${msgIA(er)}`); }
 }
}

/* ---------- Lecture sur le téléphone ---------- */
function ajouterLocal(feuilles, nom, comme) {
 const genre = comme || L.deviner(feuilles);
 if (genre === 'programme') {
  const r = L.programmes(feuilles);
  if (r.programmes.length) { r.programmes.forEach(p => { if (!p.nom) p.nom = nom.replace(/\.[a-z0-9]+$/i, '').replace(/[_-]+/g, ' '); IM.progs.push(p); }); IM.nonLu.push(...r.nonLu); IM.locaux.push({ feuilles, nom, genre }); return; }
 }
 feuilles.forEach(f => IM.blocs.push({ f, cols: L.colonnesEleves(f), nom: feuilles.length > 1 && f.nom ? `${nom} · ${f.nom}` : nom }));
 IM.locaux.push({ feuilles, nom, genre: 'eleves' });
}
/* Recalcule les élèves quand le coach change une colonne (les corrections à la main sont refaites à partir du fichier) */
function calculer() {
 const deja = IM.blocs.map(b => L.eleves(b.f, b.cols));
 IM.elevesLocaux = deja.flatMap(r => r.eleves); IM.nonLuE = deja.flatMap(r => r.nonLu); deja.forEach(r => r.sante.forEach(x => IM.sante.add(x)));
 marquer();
}
const tousEleves = () => [...(IM.elevesLocaux || []), ...IM.eleves];
const cle = { nom: s => norm(s).split(' ').sort().join(' '), email: s => norm(s), tel: s => String(s || '').replace(/\D/g, '').replace(/^33/, '0') };
/* Doublons : déjà chez le coach, ou deux fois dans les fichiers */
function marquer() {
 const vus = { nom: new Set(), email: new Set(), tel: new Set() };
 const noter = e => Object.keys(vus).forEach(k => { const v = e[k] && cle[k](e[k]); if (v) vus[k].add(v); });
 (S().fiches || []).forEach(noter); (U.T?.liens || []).filter(l => l.eleve).forEach(l => noter({ nom: l.nom }));
 tousEleves().forEach(e => {
  const par = ['email', 'tel', 'nom'].find(k => e[k] && vus[k].has(cle[k](e[k])));
  e.double = par ? (par === 'nom' ? 'même nom déjà présent' : par === 'email' ? 'même e-mail déjà présent' : 'même téléphone déjà présent') : '';
  if (e.pris == null || e.auto) { e.pris = !e.double; e.auto = true; }
  noter(e);
 });
}

/* ---------- Écrans ---------- */
const ACCEPT = '.xlsx,.xls,.ods,.csv,.tsv,.txt,.docx,.doc,.vcf,.numbers,.pages,.rtf,.html';
SCR.imp = async () => {
 const ia = IA();
 shell(`${head('Importer', 'Tes élèves et tes programmes, sans retaper')}
 ${IM?.erreurs.length ? `<div class="co-todo" role="alert">${IM.erreurs.map(x => `<span>${esc(x)}</span>`).join('<br>')}</div>` : ''}
 <label class="card co-li ci-file"><span class="grow"><b>Choisir des fichiers</b><small class="mut">${ia ? 'Excel, CSV, Word, PDF, contacts, photos' : 'Excel, CSV, Word, texte, contacts'}</small></span>${svg(IC.go, 18)}<input type="file" multiple accept="${ACCEPT}${ia ? ',.pdf,image/*' : ''}" data-cif="f" class="ci-cache"></label>
 ${ia ? `<label class="card co-li ci-file"><span class="grow"><b>Prendre une photo</b><small class="mut">D’une liste ou d’un programme sur papier</small></span>${svg(IC.photo, 18)}<input type="file" accept="image/*" capture="environment" data-cif="f" class="ci-cache"></label>`
  : `<div class="card co-li ci-bientot"><span class="grow"><b>Photos et PDF</b><small class="mut">Pas encore disponible : ${BIENTOT}</small></span>${svg(IC.photo, 18)}</div>`}
 <label class="co-f">Ou colle ta liste ou ton programme<textarea data-cif="coller" rows="5" maxlength="60000" placeholder="Camille Roux, 06 12 34 56 78, reprise du sport&#10;ou&#10;Jour A&#10;Développé couché 4x8 repos 90 s">${esc(IM?.colle || '')}</textarea></label>
 <button class="p big" data-ci="coller">Lire le texte</button>
 <p class="mut pt-fine">Tes fichiers sont lus sur ton téléphone. ${ia ? 'Les photos et les PDF sont lus par une IA (Claude, d’Anthropic) : on te demande avant chaque envoi. ' : ''}Les informations de santé ne sont pas enregistrées.</p>`);
};
SCR.impok = async () => shell(`${head('Envoyer pour lecture ?')}
 <div class="card co-dos"><b>${IM.attente.map(f => esc(f.file?.name || f.nom)).join(', ')}</b>
 <p>Le document entier est envoyé à <b>Anthropic</b> (États-Unis, IA Claude) pour être recopié. Il contient peut-être des informations sur tes élèves : masque avant la photo tout ce qui touche à leur santé.</p>
 <p class="mut">Toque & Forme ne garde pas le document. <a href="confidentialite.html" target="_blank" rel="noopener">Confidentialité</a></p></div>
 <button class="p big" data-ci="envoyer">J’accepte et j’envoie</button>
 <button class="big" data-ci="sansia">${IM.locaux.length ? 'Continuer sans ces documents' : 'Annuler'}</button>`);

const champ = (b, i, k, lab) => `<label class="co-f">${lab}<select data-cif="col" data-b="${i}" data-k="${k}"><option value="">Aucune</option>${b.cols.titres.map((t, j) => b.cols.sante.includes(j) ? '' : `<option value="${j}"${b.cols.map[k] === j ? ' selected' : ''}>${esc(t)}${b.f.lignes[b.cols.debut]?.[j] ? ' (' + esc(b.f.lignes[b.cols.debut][j].slice(0, 18)) + ')' : ''}</option>`).join('')}</select></label>`;
const colonnes = (b, i) => { if (b.cols.titres.length < 2) return ''; const m = b.cols.map, sansNom = m.complet == null && m.nom == null && m.prenom == null;
 return `<details class="co-det"${sansNom ? ' open' : ''}><summary>Colonnes lues${IM.blocs.length > 1 ? ' · ' + esc(b.nom) : ''} (à vérifier)</summary><div class="co-2">${champ(b, i, 'complet', 'Nom complet')}${champ(b, i, 'prenom', 'Prénom')}${champ(b, i, 'nom', 'Nom de famille')}${champ(b, i, 'email', 'E-mail')}${champ(b, i, 'tel', 'Téléphone')}${champ(b, i, 'objectif', 'Objectif')}${champ(b, i, 'notes', 'Notes')}</div></details>`; };
const ligneEl = (e, i) => `<div class="ci-el${e.pris ? '' : ' off'}"><input type="checkbox" data-cif="pris" data-i="${i}"${e.pris ? ' checked' : ''} aria-label="Importer ${esc(e.nom)}"><div class="grow"><input class="ci-in ci-nom" data-cif="el" data-i="${i}" data-k="nom" value="${esc(e.nom)}" maxlength="60" aria-label="Nom">
 <small class="mut">${[e.email, e.tel, e.objectif, IM.avecNotes && e.notes].filter(Boolean).map(esc).join(' · ') || 'Nom seul'}</small>
 ${e.double ? `<small class="co-warn">${e.double}</small>` : ''}${e.doute ? `<small class="co-warn">À vérifier : ${esc(e.doute)}</small>` : ''}</div></div>`;
const ligneEx = (x, p, j, k) => { const m = L.reconnaitre(x.ex, exAll()), c = `data-cif="ex" data-p="${p}" data-j="${j}" data-k="${k}"`;
 return `<div class="co-ex ci-ex${x.doute ? ' ci-doute' : ''}"><div class="row"><input class="ci-in ci-nom grow" ${c} data-c="ex" value="${esc(x.ex)}" maxlength="60" aria-label="Exercice"><button class="co-ic sm" data-ci="exdel" data-p="${p}" data-j="${j}" data-k="${k}" aria-label="Retirer ${esc(x.ex)}">${svg(IC.del, 16)}</button></div>
 <div class="co-4"><label>Séries<input inputmode="numeric" ${c} data-c="s" value="${esc(x.s)}"></label><label>Reps<input ${c} data-c="r" value="${esc(x.r)}"></label><label>Repos (s)<input inputmode="numeric" ${c} data-c="rest" value="${esc(x.rest)}"></label><label>% du max<input inputmode="numeric" ${c} data-c="pct" value="${esc(x.pct || '')}" placeholder="—"></label></div>
 <input class="ci-in" ${c} data-c="note" value="${esc(x.note || '')}" placeholder="Consigne" maxlength="200" aria-label="Consigne">
 <small class="mut">${m ? (m === x.ex ? 'Exercice de l’app' : `Reconnu : ${esc(m)}`) : 'Gardé comme ton exercice'}</small>${x.doute ? `<small class="co-warn">À vérifier : ${esc(x.doute)}</small>` : ''}</div>`; };
const nbPris = () => tousEleves().filter(e => e.pris && e.nom.trim()).length;
const nbProg = () => IM.progs.filter(p => !p.non && p.jours.some(j => j.ex.length)).length;
const libelle = () => { const a = nbPris(), b = nbProg(); return [a && `${a} élève${a > 1 ? 's' : ''}`, b && `${b} programme${b > 1 ? 's' : ''}`].filter(Boolean).join(' et '); };
const bouton = () => { const t = libelle(); return `<button class="p big" data-ci="save" id="cisave"${t ? '' : ' disabled'}>${t ? 'Enregistrer ' + t : 'Rien à enregistrer'}</button>`; };
const majBouton = () => { const b = $('#cisave'); if (b) b.outerHTML = bouton(); };
SCR.imprev = async () => {
 if (!IM) return back();
 const E = tousEleves(), nonLu = [...IM.nonLu, ...(IM.nonLuE || [])].filter(Boolean), doutes = E.filter(e => e.doute).length + IM.progs.reduce((a, p) => a + p.jours.reduce((b, j) => b + j.ex.filter(x => x.doute).length, 0), 0);
 const texteDispo = IM.locaux.length && !IM.ia;
 shell(`<div class="co-hd"><button class="co-ic" data-ci="quitter" aria-label="Retour">${svg(IC.back)}</button><div class="grow"><h2>Relis avant d’enregistrer</h2><p class="mut">${esc(IM.sources.join(', '))}</p></div></div>
 ${IM.erreurs.length ? `<div class="co-todo" role="alert">${IM.erreurs.map(x => esc(x)).join('<br>')}</div>` : ''}
 ${IM.ia ? '<div class="co-todo"><b>Lu par une IA</b><span>Elle peut se tromper : compare avec ton document, surtout les chiffres et les noms.</span></div>' : ''}
 ${IM.remarques.map(x => `<p class="mut">${esc(x)}</p>`).join('')}
 ${doutes ? `<p class="co-warn"><b>${doutes} point${doutes > 1 ? 's' : ''} à vérifier</b>, marqué${doutes > 1 ? 's' : ''} en orange.</p>` : ''}
 ${IM.sante.size ? `<div class="co-todo"><b>Santé : non enregistré</b><span>${[...IM.sante].map(esc).join(', ')}. Chaque élève saisit ces informations dans l’app, avec son accord.</span></div>` : ''}
 ${IM.blocs.map(colonnes).join('')}
 ${E.length ? `<div class="co-sec"><h3>${E.length} élève${E.length > 1 ? 's' : ''} trouvé${E.length > 1 ? 's' : ''}</h3><div class="card co-bil">${E.map(ligneEl).join('')}</div>
  ${E.some(e => e.notes) ? `<label class="ci-ok"><input type="checkbox" data-cif="notes"${IM.avecNotes ? ' checked' : ''}><span>Importer aussi les notes<small class="mut">À relire avant : pas d’information de santé.</small></span></label>` : ''}
  <label class="ci-ok"><input type="checkbox" data-cif="accord"${IM.accord ? ' checked' : ''}><span>Ces personnes sont mes élèves<small class="mut">et je les ai prévenues que je les note ici.</small></span></label></div>` : ''}
 ${IM.progs.map((p, i) => `<div class="co-sec ci-prog"><label class="ci-ok"><input type="checkbox" data-cif="prog" data-p="${i}"${p.non ? '' : ' checked'}><span><b>Programme ${IM.progs.length > 1 ? i + 1 : ''}</b><small class="mut">${p.jours.length} séance${p.jours.length > 1 ? 's' : ''} · ${p.jours.reduce((a, j) => a + j.ex.length, 0)} exercices</small></span></label>
  <label class="co-f">Nom<input data-cif="pnom" data-p="${i}" value="${esc(p.nom)}" maxlength="80"></label>
  ${p.jours.map((j, k) => `<details class="card ci-jour"${k === 0 || j.ex.some(x => x.doute) ? ' open' : ''}><summary><b>${esc(j.nom)}</b> <small class="mut">${j.ex.length} ex.</small></summary>${j.ex.map((x, n) => ligneEx(x, i, k, n)).join('')}</details>`).join('')}</div>`).join('')}
 ${!E.length && !IM.progs.length ? '<div class="card co-vide"><b>Rien de reconnu</b><p class="mut">Essaie un autre fichier, ou une photo plus nette.</p></div>' : ''}
 ${nonLu.length ? `<details class="co-det" open><summary class="co-warn">${nonLu.length} ligne${nonLu.length > 1 ? 's' : ''} non comprise${nonLu.length > 1 ? 's' : ''} (pas importée${nonLu.length > 1 ? 's' : ''})</summary>${nonLu.slice(0, 100).map(x => `<p class="ci-nl">${esc(x)}</p>`).join('')}</details>` : ''}
 ${bouton()}
 ${texteDispo ? `<button class="co-link" data-ci="autre">${IM.progs.length && !E.length ? 'Ce sont des élèves, pas un programme' : 'C’est un programme, pas une liste d’élèves'}</button>${ETAT?.autorise ? '<button class="co-link" data-ci="relire">Mal lu ? Faire relire par l’IA</button>' : ''}` : ''}`);
};
SCR.impfait = async () => {
 const r = IM.fait;
 shell(`${head('C’est fait', [r.el.length && `${r.el.length} élève${r.el.length > 1 ? 's' : ''}`, r.pr && `${r.pr} programme${r.pr > 1 ? 's' : ''}`].filter(Boolean).join(' · '))}
 ${r.ko.length ? `<div class="co-todo" role="alert"><b>${r.ko.length} non enregistré${r.ko.length > 1 ? 's' : ''}</b><span>${r.ko.slice(0, 20).map(esc).join('<br>')}</span></div><button class="big" data-ci="revoir">Revoir et réessayer</button>` : ''}
 ${r.el.length ? `<p class="mut">Touche un élève pour l’inviter avec son code. Aucun message n’a été envoyé.</p><div class="card co-bil">${r.el.map(e => `<button class="co-li" data-co="client" data-id="${e.id}"><span class="grow"><b>${esc(e.nom)}</b></span>${svg(IC.go, 18)}</button>`).join('')}</div>` : ''}
 <button class="p big" data-co="home">Terminé</button>`);
};

/* ---------- Actions ---------- */
function nouveau() { IM = vide(); IM.locaux = []; }
async function traiter(entrees) {
 const ancien = IM?.colle; nouveau(); IM.colle = ancien;
 const pourIA = [];
 shell(head('Lecture en cours') + '<p class="mut co-busy" role="status">Lecture…</p>');
 if (S().fiches === undefined) await U.loadFiches();
 if (!U.T) await U.loadT(true).catch(() => {});
 for (const file of entrees) {
  try {
   const r = await L.lire(file);
   if (r.ia) pourIA.push({ ia: r.ia, file }); else { ajouterLocal(r.feuilles, file.name); IM.sources.push(file.name); }
  } catch (e) { IM.erreurs.push(`${file.name} : ${e.lecture ? e.message : 'ce fichier ne s’ouvre pas.'}`); }
 }
 await suite(pourIA);
}
async function suite(pourIA) {
 if (pourIA.length) {
  const e = await etat();
  if (!IA()) IM.erreurs.push(`${pourIA.map(f => f.file?.name || f.nom).join(', ')} : ${BIENTOT} En attendant, envoie un fichier Excel, Word, CSV ou colle le texte.`);
  else if (!e.autorise) IM.erreurs.push(`${pourIA.map(f => f.file?.name || f.nom).join(', ')} : ${IAERR[e.why === 'hors-ligne' ? 'hors-ligne' : 'reserve']} Tu peux envoyer un fichier Excel, Word, CSV ou coller le texte.`);
  else { IM.attente = pourIA; return go('impok'); }
 }
 revue();
}
function revue() {
 calculer();
 if (!tousEleves().length && !IM.progs.length && !IM.blocs.length && !IM.nonLu.length && IM.erreurs.length) return U.remplace('imp');
 U.remplace('imprev');
}
async function enregistrer(btn) {
 const E = tousEleves().filter(e => e.pris && e.nom.trim()), P = IM.progs.filter(p => !p.non);
 if (E.length && !IM.accord) return toast('Coche « Ces personnes sont mes élèves » pour les enregistrer');
 if (E.length && !S().fiches) return toast('Les fiches élèves ne sont pas disponibles : réessaie dans un instant');
 btn.disabled = true;
 const fait = { el: [], pr: 0, ko: [] };
 for (const p of P) {
  const jours = p.jours.filter(j => j.ex.length).map(j => ({ l: String(j.nom).slice(0, 40), avec: false, ex: j.ex.filter(x => String(x.ex).trim()).map(x => {
   const m = L.reconnaitre(x.ex, exAll()), nom = m || String(x.ex).trim(), perso = !m || !!window.MU?.monEx?.(m), pct = String(x.pct || '').replace(/\D/g, '');
   return { ex: nom, s: Math.min(20, Math.max(1, Math.round(+x.s) || 3)), r: String(x.r || '10').slice(0, 20), rest: Math.min(900, Math.max(0, Math.round(+x.rest) || 0)), ...(pct ? { pct } : {}), ...(x.note ? { note: String(x.note).slice(0, 200) } : {}), ...(perso ? { own: 1 } : {}) };
  }) })).filter(j => j.ex.length);
  if (!jours.length) continue;
  btn.textContent = 'Enregistrement du programme…';
  try { await api('prog_save', { p_id: null, p_data: { nom: p.nom.trim().slice(0, 80) || 'Programme importé', parSem: Math.min(7, jours.length), jours } }); fait.pr++; p.non = true; }
  catch (e) { fait.ko.push(`Programme ${p.nom} : ${e.message}`); }
 }
 let i = 0;
 for (const e of E) {
  btn.textContent = `Enregistrement ${++i} sur ${E.length}…`;
  try {
   const id = await api('fiche_save', { p_id: null, p_data: { nom: e.nom.trim().slice(0, 60), email: String(e.email || '').slice(0, 120), tel: String(e.tel || '').slice(0, 30), objectif: String(e.objectif || '').slice(0, 200), notes: IM.avecNotes ? String(e.notes || '').slice(0, 2000) : '' } });
   fait.el.push({ id, nom: e.nom }); e.pris = false; e.auto = false;
  } catch (er) { fait.ko.push(`${e.nom} : ${er.message}`); if (/trop de fiches|connect|fetch|réseau|Failed/i.test(er.message)) { if (E.length > i) fait.ko.push(`${E.length - i} autres élèves pas encore enregistrés`); break; } }
 }
 await U.loadFiches(); await U.loadT(true).catch(() => {});
 IM.fait = fait; U.remplace('impfait');
}

document.addEventListener('click', async ev => {
 const b = ev.target.closest('[data-ci]'); if (!b) return; const a = b.dataset.ci;
 try {
  if (a === 'open') { nouveau(); return go('imp'); }
  if (a === 'quitter') { if ((tousEleves().length || IM.progs.length) && !confirm('Quitter sans enregistrer l’import ?')) return; IM.erreurs = []; return U.remplace('imp'); }
  if (a === 'coller') { const t = ($('#co [data-cif=coller]')?.value || '').trim(); if (!t) return toast('Colle d’abord ton texte'); nouveau(); IM.colle = t;
   if (S().fiches === undefined) await U.loadFiches();
   ajouterLocal(L.coller(t).feuilles, 'Texte collé'); IM.sources.push('Texte collé'); if (IM.progs.length) IM.progs.forEach(p => { if (p.nom === 'Texte collé') p.nom = 'Programme importé'; }); return revue(); }
  if (a === 'envoyer') { b.disabled = true; const A = IM.attente; IM.attente = null; if (A.some(f => f.ia === 'texte')) { IM.blocs = []; IM.progs = []; IM.nonLu = []; IM.locaux = []; } await lireIA(A); return revue(); }
  if (a === 'sansia') { IM.attente = null; return IM.locaux.length ? revue() : U.remplace('imp'); }
  if (a === 'relire') { const texte = IM.locaux.map(l => l.feuilles.map(f => f.lignes.map(r => r.filter((c, j) => !L.colonnesEleves(f).sante.includes(j)).join('\t')).join('\n')).join('\n\n')).join('\n\n').slice(0, 60000); IM.attente = [{ ia: 'texte', nom: IM.sources.join(', '), texte }]; return U.remplace('impok'); }
  if (a === 'autre') { const vers = IM.progs.length && !tousEleves().length ? 'eleves' : 'programme', loc = IM.locaux, src = IM.sources; nouveau(); IM.sources = src; loc.forEach(l => ajouterLocal(l.feuilles, l.nom, vers)); if (vers === 'programme' && !IM.progs.length) toast('Aucun exercice reconnu'); return revue(); }
  if (a === 'exdel') { IM.progs[+b.dataset.p].jours[+b.dataset.j].ex.splice(+b.dataset.k, 1); U.redraw(); return; }
  if (a === 'save') return await enregistrer(b);
  if (a === 'revoir') { marquer(); tousEleves().forEach(e => { if (e.auto === false && !e.double) e.pris = true; }); return U.remplace('imprev'); }
 } catch (e) { toast(e.message || 'Erreur'); b.disabled = false; }
});
document.addEventListener('input', ev => {
 const t = ev.target, k = t.dataset?.cif; if (!k || !IM) return;
 if (k === 'el') tousEleves()[+t.dataset.i][t.dataset.k] = t.value;
 else if (k === 'ex') IM.progs[+t.dataset.p].jours[+t.dataset.j].ex[+t.dataset.k][t.dataset.c] = t.value;
 else if (k === 'pnom') IM.progs[+t.dataset.p].nom = t.value;
 else if (k === 'coller') IM.colle = t.value;
});
document.addEventListener('change', async ev => {
 const t = ev.target, k = t.dataset?.cif; if (!k) return;
 if (k === 'f') { const F = [...(t.files || [])]; t.value = ''; if (F.length) await traiter(F); return; }
 if (!IM) return;
 if (k === 'pris') { const e = tousEleves()[+t.dataset.i]; e.pris = t.checked; e.auto = false; t.closest('.ci-el').classList.toggle('off', !t.checked); majBouton(); }
 else if (k === 'prog') { IM.progs[+t.dataset.p].non = !t.checked; majBouton(); }
 else if (k === 'accord') IM.accord = t.checked;
 else if (k === 'notes') { IM.avecNotes = t.checked; U.redraw(); }
 else if (k === 'col') { const c = IM.blocs[+t.dataset.b].cols; if (t.value === '') delete c.map[t.dataset.k]; else c.map[t.dataset.k] = +t.value; calculer(); U.redraw(); }
});
window.CI = { ia: false, open: () => { nouveau(); go('imp'); }, get etat() { return IM; }, _fichiers: traiter };
})();
