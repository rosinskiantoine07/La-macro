/* Toque & Forme — Lecture des fichiers d'un coach (élèves et programmes), sur le téléphone.
   Excel (.xlsx), OpenDocument (.ods), CSV, texte, Word (.docx) et contacts (.vcf) sont lus ici, sans rien envoyer.
   Tout est ramené à des « feuilles » de lignes, puis reconnu comme liste d'élèves ou programme.
   Règle : ne jamais perdre une ligne en silence (ce qui n'est pas compris est rendu dans « nonLu »)
   et ne jamais lire les colonnes de santé. Les photos et les PDF passent par l'IA (coachimport.js). */
(() => {
'use strict';
const norm = s => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[’']/g, ' ').replace(/\s+/g, ' ').trim();
const propre = s => String(s ?? '').replace(/[\u0000-\u0008\u000B-\u001F\u007F​-‏‪-‮﻿]/g, '').replace(/ /g, ' ').trim();
const MAX_OCTETS = 15e6, MAX_DEZIP = 40e6, MAX_LIGNES = 5000, MAX_COL = 60;
const erreur = m => Object.assign(new Error(m), { lecture: 1 });

/* ---------- Fichiers compressés (xlsx, ods, docx) ---------- */
async function dezip(u8) {
 const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
 let fin = -1; for (let i = u8.length - 22; i >= Math.max(0, u8.length - 66000); i--) if (dv.getUint32(i, true) === 0x06054b50) { fin = i; break; }
 if (fin < 0) throw erreur('Fichier abîmé : il ne s’ouvre pas. Enregistre-le à nouveau depuis le logiciel qui l’a créé.');
 const n = dv.getUint16(fin + 10, true), E = {}; let p = dv.getUint32(fin + 16, true);
 for (let i = 0; i < n && p + 46 <= u8.length && dv.getUint32(p, true) === 0x02014b50; i++) {
  const meth = dv.getUint16(p + 10, true), taille = dv.getUint32(p + 20, true), ln = dv.getUint16(p + 28, true), le = dv.getUint16(p + 30, true), lc = dv.getUint16(p + 32, true), loc = dv.getUint32(p + 42, true);
  E[new TextDecoder().decode(u8.subarray(p + 46, p + 46 + ln))] = { meth, taille, loc }; p += 46 + ln + le + lc;
 }
 let total = 0;
 return {
  noms: Object.keys(E),
  async texte(nom) {
   const e = E[nom]; if (!e) return '';
   const debut = e.loc + 30 + dv.getUint16(e.loc + 26, true) + dv.getUint16(e.loc + 28, true), brut = u8.subarray(debut, debut + e.taille);
   if (e.meth === 0) return new TextDecoder().decode(brut);
   if (typeof DecompressionStream !== 'function') throw erreur('Ton téléphone est trop ancien pour ouvrir ce fichier : exporte-le en CSV.');
   const r = new Blob([brut]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader(), M = [];
   for (;;) { const { done, value } = await r.read(); if (done) break; total += value.length; if (total > MAX_DEZIP) { r.cancel(); throw erreur('Fichier trop gros : coupe-le en plusieurs fichiers.'); } M.push(value); }
   return new Blob(M).text();
  }
 };
}
const xml = t => new DOMParser().parseFromString(t, 'application/xml');
const tags = (n, nom) => [...n.getElementsByTagNameNS('*', nom)];
const enfants = (n, nom) => [...n.children].filter(c => c.localName === nom);
const attr = (n, nom) => [...n.attributes].find(a => a.localName === nom)?.value;

/* ---------- Excel ---------- */
const colNum = ref => [...String(ref).replace(/\d+$/, '')].reduce((a, c) => a * 26 + c.charCodeAt(0) - 64, 0) - 1;
const ligNum = ref => +String(ref).replace(/^[A-Z]+/, '') - 1;
const serie = v => new Date(Math.round((v - 25569) * 864e5));
function formatCellule(v, code) {
 const n = +v; if (!isFinite(n)) return v;
 const c = String(code || '').replace(/"[^"]*"|\[[^\]]*\]|\\./g, '').toLowerCase();
 if (/%/.test(c)) return Math.round(n * 1000) / 10 + ' %';
 if (/[hs]/.test(c) && !/[dy]/.test(c)) { const s = Math.round((n % 1) * 86400); return `${Math.floor(s / 3600)}:${String(Math.floor(s / 60) % 60).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; }
 // « 8-12 » tapé dans Excel devient une date : on la garde repérable
 if (/[dmy]/.test(c)) { const d = serie(n); return `§date§${d.getUTCDate()}/${d.getUTCMonth() + 1}/${d.getUTCFullYear()}`; }
 if (/^0+$/.test(c)) return String(Math.round(n)).padStart(c.length, '0');
 return String(Math.round(n * 1e6) / 1e6);
}
const FMT = { 9: '0%', 10: '0.00%', 14: 'dd/mm/yyyy', 15: 'd-mmm-yy', 16: 'd-mmm', 17: 'mmm-yy', 18: 'h:mm', 19: 'h:mm:ss', 20: 'h:mm', 21: 'h:mm:ss', 22: 'd/m/y h:mm', 45: 'mm:ss', 46: '[h]:mm:ss', 47: 'mmss.0' };
async function xlsx(z) {
 const wb = xml(await z.texte('xl/workbook.xml')), rels = xml(await z.texte('xl/_rels/workbook.xml.rels'));
 const cible = Object.fromEntries(tags(rels, 'Relationship').map(r => [r.getAttribute('Id'), r.getAttribute('Target')]));
 const chaines = tags(xml(await z.texte('xl/sharedStrings.xml') || '<a/>'), 'si').map(si => tags(si, 't').filter(t => t.parentNode.localName !== 'rPh').map(t => t.textContent).join(''));
 const st = xml(await z.texte('xl/styles.xml') || '<a/>');
 const perso = Object.fromEntries(tags(st, 'numFmt').map(f => [f.getAttribute('numFmtId'), f.getAttribute('formatCode')]));
 const xfs = tags(st, 'cellXfs')[0], codes = xfs ? enfants(xfs, 'xf').map(x => { const i = x.getAttribute('numFmtId'); return perso[i] ?? FMT[i] ?? ''; }) : [];
 const feuilles = [];
 for (const s of tags(wb, 'sheet').slice(0, 20)) {
  if (s.getAttribute('state') && s.getAttribute('state') !== 'visible') continue;
  let t = String(cible[attr(s, 'id')] || '').replace(/^\/?(xl\/)?/, 'xl/');
  const d = xml(await z.texte(t) || '<a/>'), R = [];
  let auto = 0;
  for (const row of tags(d, 'row')) {
   const i = +row.getAttribute('r') - 1 || auto; auto = i + 1; if (i >= MAX_LIGNES) break;
   let k = 0;
   for (const c of enfants(row, 'c')) {
    const ref = c.getAttribute('r'), j = ref ? colNum(ref) : k; k = j + 1; if (j >= MAX_COL) continue;
    const type = c.getAttribute('t'), v = enfants(c, 'v')[0]?.textContent;
    const val = type === 's' ? chaines[+v] : type === 'inlineStr' ? tags(c, 't').map(x => x.textContent).join('') : v == null ? '' : type === 'str' ? v : type === 'b' ? (v === '1' ? 'oui' : 'non') : type === 'e' ? '' : formatCellule(v, codes[+c.getAttribute('s') || 0]);
    if (val) (R[i] = R[i] || [])[j] = val;
   }
  }
  // cellules fusionnées en hauteur : la valeur vaut pour toutes les lignes
  for (const m of tags(d, 'mergeCell')) { const [a, b] = String(m.getAttribute('ref')).split(':'); if (!b) continue;
   const c = colNum(a), v = R[ligNum(a)]?.[c]; if (v && colNum(b) === c) for (let i = ligNum(a) + 1; i <= Math.min(ligNum(b), MAX_LIGNES - 1); i++) if (R[i]) R[i][c] = R[i][c] || v; }
  feuilles.push({ nom: s.getAttribute('name') || '', lignes: R });
 }
 return feuilles;
}

/* ---------- OpenDocument ---------- */
async function ods(z) {
 const d = xml(await z.texte('content.xml'));
 return tags(d, 'table').slice(0, 20).map(t => {
  const R = [];
  for (const row of tags(t, 'table-row')) {
   const L = [];
   for (const c of [...row.children]) {
    const rep = Math.min(+attr(c, 'number-columns-repeated') || 1, MAX_COL), v = tags(c, 'p').map(p => p.textContent).join(' ');
    for (let k = 0; k < rep && L.length < MAX_COL; k++) L.push(v);
   }
   const rep = L.some(Boolean) ? Math.min(+attr(row, 'number-rows-repeated') || 1, 50) : 1;
   for (let k = 0; k < rep && R.length < MAX_LIGNES; k++) R.push(L);
  }
  return { nom: attr(t, 'name') || '', lignes: R };
 });
}

/* ---------- Word ---------- */
const texteW = n => { let s = ''; for (const e of n.getElementsByTagName('*')) { if (e.localName === 't') s += e.textContent; else if (e.localName === 'tab' && e.parentNode.localName === 'r') s += '\t'; else if (e.localName === 'br' || e.localName === 'cr') s += '\n'; } return s; };
async function docx(z) {
 const body = tags(xml(await z.texte('word/document.xml')), 'body')[0]; if (!body) throw erreur('Ce document Word est vide ou abîmé.');
 const R = [];
 const bloc = n => {
  if (n.localName === 'p') texteW(n).split('\n').forEach(l => R.push(l.split('\t')));
  else if (n.localName === 'tbl') { enfants(n, 'tr').forEach(tr => R.push(enfants(tr, 'tc').map(tc => enfants(tc, 'p').map(texteW).join(' ')))); R.push([]); }
  else if (n.localName === 'sdt') enfants(n, 'sdtContent').forEach(c => [...c.children].forEach(bloc));
 };
 [...body.children].forEach(bloc);
 return [{ nom: '', lignes: R.slice(0, MAX_LIGNES) }];
}

/* ---------- Texte et CSV ---------- */
function decoder(u8) {
 if (u8[0] === 0xFF && u8[1] === 0xFE) return new TextDecoder('utf-16le').decode(u8);
 if (u8[0] === 0xFE && u8[1] === 0xFF) return new TextDecoder('utf-16be').decode(u8);
 try { return new TextDecoder('utf-8', { fatal: true }).decode(u8); } catch (e) {}
 // ancien CSV : Windows, ou Excel sur Mac (« é » n'est pas au même endroit)
 let win = 0, mac = 0; for (let i = 0; i < Math.min(u8.length, 200000); i++) { const b = u8[i]; if (b === 0xE9 || b === 0xE8 || b === 0xE0) win++; else if (b === 0x8E || b === 0x8F || b === 0x88) mac++; }
 return new TextDecoder(mac > win ? 'macintosh' : 'windows-1252').decode(u8);
}
function csv(t, sep) {
 const R = []; let L = [], c = '', q = false;
 for (let i = 0; i < t.length && R.length < MAX_LIGNES; i++) {
  const x = t[i];
  if (q) { if (x === '"') { if (t[i + 1] === '"') { c += '"'; i++; } else q = false; } else c += x; }
  else if (x === '"' && !c.trim()) { q = true; c = ''; }
  else if (x === sep) { L.push(c); c = ''; }
  else if (x === '\n' || x === '\r') { if (x === '\r' && t[i + 1] === '\n') i++; L.push(c); R.push(L); L = []; c = ''; }
  else c += x;
 }
 if (c || L.length) { L.push(c); R.push(L); }
 return R;
}
function separateur(t, fichierCsv) {
 const L = t.split(/\r\n|\n|\r/).filter(l => l.trim()).slice(0, 30); if (!L.length) return null;
 const compte = (l, s) => l.replace(/"[^"]*"/g, '').split(s).length - 1;
 let best = null, score = 0;
 for (const s of ['\t', ';', ',', '|']) {
  const N = L.map(l => compte(l, s)), avec = N.filter(n => n > 0).length;
  // un texte libre n'est un tableau que si presque toutes les lignes ont le même découpage
  const mode = N.filter(n => n > 0).sort((a, b) => N.filter(x => x === b).length - N.filter(x => x === a).length)[0] || 0;
  const reg = N.filter(n => n === mode).length / L.length;
  const bon = s === '\t' ? avec / L.length > .3 : fichierCsv ? avec / L.length > .5 : reg > .8 && L.length > 1 && (s !== ',' || mode >= 2);
  const sc = bon ? avec / L.length + reg + (s === '\t' ? 1 : s === ';' ? .5 : 0) : 0;
  if (sc > score) { score = sc; best = s; }
 }
 return best;
}
function texte(t, fichierCsv) {
 t = String(t).replace(/^﻿/, '');
 const m = t.match(/^sep=(.)\r?\n/i); if (m) t = t.slice(m[0].length);
 const s = m ? m[1] : separateur(t, fichierCsv);
 return [{ nom: '', lignes: s ? csv(t, s) : t.split(/\r\n|\n|\r/).slice(0, MAX_LIGNES).map(l => [l]) }];
}

/* ---------- Contacts (.vcf) ---------- */
function vcard(t) {
 const L = t.replace(/=\r?\n(?=[^\n]*(=|$))/g, '').replace(/\r?\n[ \t]/g, '').split(/\r?\n/), R = [['Nom', 'E-mail', 'Téléphone', 'Notes']];
 const dec = (v, qp) => { if (qp) { const o = []; v.replace(/=([0-9A-F]{2})|([^=])/gi, (_, h, c) => { o.push(h ? parseInt(h, 16) : c.charCodeAt(0)); }); v = new TextDecoder().decode(new Uint8Array(o)); } return v.replace(/\\n/gi, ' ').replace(/\\([,;\\])/g, '$1'); };
 let f = null;
 for (const l of L) {
  if (/^BEGIN:VCARD/i.test(l)) { f = {}; continue; }
  if (/^END:VCARD/i.test(l)) { if (f && (f.fn || f.n)) R.push([f.fn || f.n, f.email || '', f.tel || '', f.note || '']); f = null; continue; }
  const m = l.match(/^(?:item\d+\.)?([A-Z-]+)([^:]*):(.*)$/i); if (!f || !m) continue;
  const k = m[1].toUpperCase(), v = dec(m[3], /QUOTED-PRINTABLE/i.test(m[2]));
  if (k === 'FN') f.fn = v.trim();
  else if (k === 'N') f.n = v.split(';').slice(0, 2).reverse().join(' ').trim();
  else if (k === 'EMAIL') f.email = f.email || v.trim();
  else if (k === 'TEL') { if (!f.tel || /CELL/i.test(m[2])) f.tel = v.replace(/^tel:/i, '').trim(); }
  else if (k === 'NOTE') f.note = v.trim();
 }
 return [{ nom: 'Contacts', lignes: R, contacts: 1 }];
}

/* ---------- Ouverture ---------- */
const nettoyer = F => F.map(f => ({ ...f, lignes: Array.from(f.lignes, l => Array.from(l || [], c => propre(c))) })).filter(f => f.lignes.some(l => l.some(Boolean)));
const IMG = /\.(jpe?g|png|webp|heic|heif|gif|bmp|tiff?)$/i;
function genre(file) {
 const n = String(file.name || '').toLowerCase();
 if (/^image\//.test(file.type) || IMG.test(n)) return 'image';
 if (file.type === 'application/pdf' || n.endsWith('.pdf')) return 'pdf';
 return (n.match(/\.([a-z0-9]+)$/) || [])[1] || '';
}
async function lire(file) {
 const g = genre(file);
 if (g === 'image' || g === 'pdf') return { ia: g };
 if (['numbers', 'pages', 'key'].includes(g)) throw erreur('Les fichiers Numbers et Pages ne se lisent pas ici : dans Numbers ou Pages, fais « Exporter » en Excel, Word, CSV ou PDF.');
 if (['xls', 'doc'].includes(g)) throw erreur(`Ancien format .${g} : enregistre-le en .${g}x (ou en PDF) puis réessaie.`);
 if (['zip', 'rar', '7z'].includes(g)) throw erreur('Ouvre d’abord l’archive, puis choisis les fichiers à l’intérieur.');
 if (/^(mp3|m4a|wav|mp4|mov|avi|exe|apk|dmg)$/.test(g)) throw erreur('Ce type de fichier ne contient pas de liste lisible.');
 if (file.size > MAX_OCTETS) throw erreur('Fichier trop gros (15 Mo au plus) : coupe-le en plusieurs fichiers.');
 const u8 = new Uint8Array(await file.arrayBuffer());
 if (!u8.length) throw erreur('Ce fichier est vide.');
 let F;
 if (u8[0] === 0x25 && u8[1] === 0x50 && u8[2] === 0x44 && u8[3] === 0x46) return { ia: 'pdf' };
 if (u8[0] === 0x50 && u8[1] === 0x4B) {
  const z = await dezip(u8);
  if (z.noms.includes('xl/workbook.xml')) F = await xlsx(z);
  else if (z.noms.includes('word/document.xml')) F = await docx(z);
  else if (z.noms.includes('content.xml')) F = await ods(z);
  else throw erreur('Ce fichier ne se lit pas ici : exporte-le en Excel, CSV ou PDF.');
 }
 else if (u8[0] === 0xD0 && u8[1] === 0xCF) throw erreur('Fichier protégé par mot de passe ou ancien format Office : enregistre-le sans mot de passe en .xlsx ou .docx.');
 else if ((u8[0] === 0xFF && u8[1] === 0xD8) || (u8[0] === 0x89 && u8[1] === 0x50)) return { ia: 'image' };
 else {
  const t = decoder(u8);
  if ((t.slice(0, 4000).match(/[\u0000-\u0008\u000E-\u001F]/g) || []).length > 8) throw erreur('Ce fichier ne contient pas de texte lisible.');
  if (/BEGIN:VCARD/i.test(t)) F = vcard(t);
  else if (/^\s*\{\\rtf/.test(t)) throw erreur('Format RTF : enregistre en Word (.docx), texte ou PDF.');
  else if (/^\s*<(!doctype|html|table|\?xml)/i.test(t)) {
   const d = new DOMParser().parseFromString(t, 'text/html'), R = [...d.querySelectorAll('tr')].map(tr => [...tr.children].map(c => c.textContent));
   if (!R.length) throw erreur('Ce fichier ne contient pas de tableau lisible : exporte-le en Excel ou CSV.');
   F = [{ nom: '', lignes: R }];
  }
  else F = texte(t, /^(csv|tsv)$/.test(g));
 }
 F = nettoyer(F);
 if (!F.length) throw erreur('Je n’ai rien trouvé à lire dans ce fichier.');
 return { feuilles: F };
}
const coller = t => ({ feuilles: nettoyer(texte(t, false)) });

/* =================== Élèves =================== */
const SANTE = /\bpoids\b|\btaille\b|blessure|douleur|sante|maladie|patholog|traitement|medic|allerg|\bimc\b|grossesse|enceinte|tension|diabet|tour de|mensur|masse (grasse|musculaire)|% ?gras|handicap|operation|antecedent|chirurg|cardia|asthm|hernie|\bopere|\bmal (au|a la|a l|aux|de|d)\b|tendin|entorse|fractur|sciatique|lombalg|arthr|epilep|cholesterol|anorexi|boulimi|depress|cancer|thyro|prothese|scoliose|handicap/;
const CHAMPS = [
 ['prenom', /^(prenom|first ?name|given)/],
 ['nom', /^(nom( de famille)?|last ?name|surname)$/],
 ['complet', /nom|client|eleve|adherent|membre|personne|contact|athlete|full ?name|^name$/],
 ['email', /e-?mail|courriel|^mail|adresse (e-?)?mail/],
 ['tel', /tel|phone|portable|mobile|gsm|whatsapp|^numero$/],
 ['objectif', /objectif|goal|but\b|motivation/],
 ['notes', /note|remarque|commentaire|info|observation|divers/],
];
const EMAIL = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i;
const TEL = /(?:\+\s?\d{1,3}[\s.\-]?(?:\(0\))?[\s.\-]?|\b00\d{2}[\s.\-]?|\b0)\d(?:[\s.\-]?\d{2}){4}\b|\+\d[\d\s.\-]{7,16}\d/;
function telephone(v) {
 let s = String(v || '').trim(); if (!s) return '';
 const c = s.replace(/[\s.\-()]/g, '');
 if (/^\d(\.\d+)?e\+?\d+$/i.test(c.replace(',', '.'))) return ''; // 3,36E+10 : numéro abîmé par le tableur
 if (/^[1-9]\d{8}$/.test(c)) return ('0' + c).replace(/(\d{2})(?=\d)/g, '$1 ');   // le 0 mangé par le tableur
 if (/^33[1-9]\d{8}$/.test(c)) return '+' + c;
 return s.slice(0, 30);
}
const champDe = h => { const n = norm(h); if (!n || n.length > 40 || EMAIL.test(h)) return null; if (SANTE.test(n)) return 'sante'; if (/^(n°|no |num|id\b|identifiant|code|ref|date)/.test(n) && !/tel|portable|mobile/.test(n)) return null; return CHAMPS.find(([, r]) => r.test(n))?.[0] || null; };
function entete(lignes) {
 let best = null;
 lignes.slice(0, 15).forEach((l, i) => {
  const c = l.map(champDe), reconnus = new Set(c.filter(x => x && x !== 'sante'));
  if (!(reconnus.has('complet') || reconnus.has('nom') || reconnus.has('prenom'))) return;
  if (l.some(x => TEL.test(x) || EMAIL.test(x))) return;
  if (!best || reconnus.size > best.n) best = { i, c, n: reconnus.size };
 });
 return best;
}
const ressembleNom = s => /^[\p{L}][\p{L}\p{M} .’'\-]{1,59}$/u.test(s) && s.split(' ').length <= 5;
/* Colonnes proposées pour chaque champ (le coach peut les changer à l'écran) */
function colonnesEleves(f) {
 const h = entete(f.lignes), larg = Math.min(MAX_COL, Math.max(0, ...f.lignes.map(l => l.length)));
 const debut = h ? h.i + 1 : 0, corps = f.lignes.slice(debut).filter(l => l.some(Boolean));
 const titres = Array.from({ length: larg }, (_, j) => (h && f.lignes[h.i][j]) || `Colonne ${j + 1}`);
 const map = {}, sante = [];
 if (h) h.c.forEach((k, j) => { if (k === 'sante') sante.push(j); else if (k && map[k] == null) map[k] = j; });
 // « Nom » seul à côté d'un « Prénom » est le nom de famille ; sans prénom, c'est le nom complet
 if (map.nom != null && map.prenom == null) { map.complet = map.complet ?? map.nom; delete map.nom; }
 if (map.prenom != null && map.nom == null && map.complet != null && map.complet !== map.prenom) { map.nom = map.complet; delete map.complet; }
 const libre = j => !Object.values(map).includes(j) && !sante.includes(j);
 const part = (j, test) => { const v = corps.map(l => l[j] || '').filter(Boolean); return v.length ? v.filter(test).length / v.length : 0; };
 for (let j = 0; j < larg; j++) if (libre(j) && map.email == null && part(j, v => EMAIL.test(v)) > .5) map.email = j;
 for (let j = 0; j < larg; j++) if (libre(j) && map.tel == null && part(j, v => TEL.test(v) || /^[1-9]\d{8}$|^33\d{9}$/.test(v.replace(/[\s.]/g, ''))) > .5) map.tel = j;
 if (map.complet == null && map.prenom == null && map.nom == null) for (let j = 0; j < larg; j++) if (libre(j) && part(j, ressembleNom) > .7) { map.complet = j; break; }
 return { debut, titres, map, sante };
}
function eleves(f, cols) {
 const c = cols || colonnesEleves(f), out = [], nonLu = [];
 const larg = c.titres.length;
 f.lignes.slice(c.debut).forEach(l => {
  if (!l.some(Boolean)) return;
  const v = k => c.map[k] != null ? (l[c.map[k]] || '').replace(/^§date§/, '') : '';
  let e;
  if (larg === 1) e = ligneEleve(l[0]);
  else {
   const nom = [v('prenom'), v('nom')].filter(Boolean).join(' ') || v('complet');
   // une information de santé écrite dans « Objectif » ou « Notes » est écartée aussi
   const sain = s => String(s).split(/\s*[;,]\s*/).filter(x => !SANTE.test(norm(x))).join(', ');
   e = { nom, email: v('email'), tel: telephone(v('tel')), objectif: sain(v('objectif')), notes: sain(v('notes')) };
   if (e.email && !EMAIL.test(e.email)) { e.doute = 'e-mail à vérifier'; } else if (e.email) e.email = e.email.match(EMAIL)[0];
   if (v('tel') && !e.tel) e.doute = 'téléphone illisible (abîmé par le tableur)';
  }
  if (!e.nom || !/\p{L}/u.test(e.nom) || /^(total|nom|prenom)\b/.test(norm(e.nom))) { nonLu.push(l.filter((x, j) => x && !c.sante.includes(j)).join(' · ')); return; }
  if (e.nom.length > 60) e.doute = 'nom très long';
  out.push(e);
 });
 return { eleves: out, nonLu: nonLu.filter(Boolean), sante: c.sante.map(j => c.titres[j]) };
}
/* Une ligne libre : « Camille Roux, camille@x.fr, 06 12 34 56 78, reprise du sport » */
function ligneEleve(s) {
 let r = String(s).replace(/^\s*(?:[-•*▪◦]|\d{1,3}[.)])\s*/, '');
 const email = r.match(EMAIL)?.[0] || ''; if (email) r = r.replace(email, ' ; ');
 const tel = r.match(TEL)?.[0] || ''; if (tel) r = r.replace(tel, ' ; ');
 const P = r.split(/\s*(?:;|,|\||\t| - | – | — |:)\s*/).map(x => x.replace(/^[<(\[\s\-–—]+|[>)\]\s\-–—]+$/g, '')).filter(x => /[\p{L}\d]/u.test(x) && !/^(tel|tél|mail|e-?mail|portable)\.?$/i.test(x));
 const nom = P[0] && ressembleNom(P[0]) ? P[0] : '';
 return { nom, email, tel: telephone(tel), objectif: nom ? P.slice(1).filter(x => !SANTE.test(norm(x))).join(', ').slice(0, 200) : '', notes: '' };
}

/* =================== Programmes =================== */
const COLP = [
 ['ex', /exercice|^exo|mouvement|exercise|^nom de l.?exo/],
 ['serie', /^series?$|^sets?$|nb.*series|nombre de series|^s$/],
 ['reps', /\breps?\b|repetition|^r$/],
 ['sxr', /series? ?(x|\*|×) ?rep|sets? ?x ?reps/],
 ['repos', /repos|recup|rest|pause/],
 ['charge', /charge|poids|kg|%|intensite|rm\b|load|weight/],
 ['jour', /^(jour|seance|day|session|bloc)( n.*)?$/],
 ['prog', /programme|^plan$|cycle/],
 ['note', /consigne|note|remarque|commentaire|tempo|technique|observation|description/],
];
const colDe = h => { const n = norm(h); if (!n || n.length > 30) return null; if (COLP[3][1].test(n)) return 'sxr'; return COLP.find(([, r]) => r.test(n))?.[0] || null; };
function enteteProg(l) {
 const m = {}; l.forEach((x, j) => { const k = colDe(x); if (k && m[k] == null) m[k] = j; });
 return Object.keys(m).length >= 2 && (m.ex != null || m.serie != null || m.reps != null || m.sxr != null) ? m : null;
}
const JOURS = 'lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche';
const TITRE = new RegExp(`^(?:(?:jour|seance|day|session|entrainement|bloc)\\b.{0,40}|(?:${JOURS})\\b.{0,40}|(?:push|pull|legs?|upper|lower|full ?body|haut|bas|pecs?|pectoraux|dos|jambes?|epaules?|bras|fessiers?|abdos?|cardio|hiit)\\b[^0-9]{0,40})$`);
const estTitre = s => TITRE.test(norm(s).replace(/[:\-–—\s]+$/, '')) && !/\d\s*[x×*]\s*\d/.test(s);
const secondes = (v, unite) => { const n = parseFloat(String(v).replace(',', '.')); return Math.round(unite && /^m/i.test(unite) ? n * 60 : n); };
/* « 90 », « 90s », « 1'30 », « 2 min », « 0:01:30 » -> secondes */
function lireRepos(v) {
 const s = String(v || '').trim().toLowerCase().replace(/[’‘′]/g, "'").replace(/[”″]/g, '"'); if (!s) return null;
 let m;
 if ((m = s.match(/^(\d+):(\d\d):(\d\d)$/))) return +m[1] * 3600 + +m[2] * 60 + +m[3];
 if ((m = s.match(/(\d+)\s*(?:'|:|min(?:utes?|s)?\.?|mn|m(?![a-z]))\s*(\d{1,2})\s*(?:"|s(?:ec)?\.?)?/))) return +m[1] * 60 + +m[2];
 if ((m = s.match(/(\d+(?:[.,]\d+)?)\s*(?:'|min(?:utes?|s)?|mn|m(?![a-z]))/))) return secondes(m[1], 'm');
 if ((m = s.match(/(\d+)\s*(?:"|s|sec|secondes?)?/))) { const n = +m[1]; return n > 0 && n <= 5 && !/["s]/.test(s) ? n * 60 : n; }
 return null;
}
const lireReps = v => {
 let s = String(v || '').trim(), m, doute = '';
 if ((m = s.match(/^§date§(\d+)\/(\d+)\/\d+$/))) { s = `${m[1]}-${m[2]}`; doute = 'répétitions changées en date par le tableur'; }
 s = s.replace(/\s*(?:à|a|–|—|-)\s*(?=\d)/i, '-').replace(/\s*(reps?|répétitions?|repetitions?)\b\.?/i, '').trim();
 return { r: s.slice(0, 20), doute };
};
const CHARGE = /^(?:à|a|@)?\s*(\d+(?:[.,]\d+)?)\s*(%|kg|kilos?)?(?:\s*(?:du )?(?:1 ?)?(?:rm|max))?$/i;
function poserCharge(x, v) {
 const s = String(v || '').trim().replace(/^§date§/, ''); if (!s || s === '-' || s === '—') return;
 const m = s.match(CHARGE);
 if (m && m[2] === '%') x.pct = String(Math.round(parseFloat(m[1].replace(',', '.'))));
 else noter(x, m && !m[2] ? `Charge : ${s} kg` : `Charge : ${s}`);
}
const noter = (x, s) => { s = String(s || '').trim(); if (s) x.note = (x.note ? x.note + ' · ' : '') + s; };
/* Une ligne libre : « Développé couché 4 x 8-10 @75% repos 1'30 (descente lente) » */
function ligneExo(s) {
 let r = ' ' + String(s).replace(/^\s*(?:[-•*▪◦✓]|[A-H]\d?[).:]|\d{1,2}[).:])\s+/, '').replace(/[’‘′]/g, "'").replace(/[”″]/g, '"') + ' ';
 const x = {}; let m;
 const couper = re => { const k = r.match(re); if (k) r = r.replace(k[0], ' | '); return k; };
 r = r.replace(/(\d)\s+(?:à|a|@)\s*(?=\d+(?:[.,]\d+)?\s*(?:kg|kilos?)\b)/gi, '$1 @ ');
 if ((m = couper(/(?:repos|r[ée]cup(?:[ée]ration)?|rest|pause|\br\s*=)\s*[:=]?\s*(?!\d+\s*(?:"|secondes?|sec|s)?\s+(?:en|au|à)(?:\s|$))(\d+\s*(?:'|min(?:utes?|s)?|mn)\s*\d{0,2}\s*(?:"|sec|s\b)?|\d+(?:[.,]\d+)?\s*(?:"|secondes?|sec|s\b|min|mn)?)/i))) x.rest = lireRepos(m[1]);
 else if ((m = couper(/(\d+\s*(?:'|min|mn)\s*\d{0,2}\s*"?|\d+\s*(?:"|sec\b|s\b))\s*(?:de )?(?:repos|r[ée]cup|rest)/i))) x.rest = lireRepos(m[1]);
 const N = '\\d+(?:\\s*(?:-|à|/)\\s*\\d+)*';
 if ((m = couper(new RegExp(`(\\d{1,2})\\s*(?:s[ée]ries?|sets?)\\s*(?:de|x|×|\\*|:)?\\s*(${N}(?:\\s*(?:"|sec\\b|s\\b|min\\b|m\\b))?|max|amrap|échec|echec)(?:\\s*(?:reps?|r[ée]p[ée]titions?)\\b)?`, 'i')))) { x.s = +m[1]; x.r = lireReps(m[2]).r; }
 else if ((m = couper(new RegExp(`(?<![\\p{L}\\d])(\\d{1,2})\\s*[x×*]\\s*(${N}(?:\\s*(?:"|sec\\b|secondes?\\b|s\\b|min\\b|m\\b))?|max|amrap|échec|echec)(?:\\s*(?:reps?|r[ée]p[ée]titions?)\\b)?`, 'iu')))) { x.s = +m[1]; x.r = lireReps(m[2]).r; }
 else if ((m = couper(/(\d{1,2})\s*s[ée]ries?\b/i))) { x.s = +m[1]; const k = couper(/(\d+(?:\s*(?:-|à)\s*\d+)?)\s*(?:reps?|r[ée]p[ée]titions?)\b/i); if (k) x.r = lireReps(k[1]).r; }
 else if ((m = couper(/(?<![\p{L}\d])(\d+(?:[.,]\d+)?)\s*(min(?:utes?)?|mn|sec(?:ondes?)?|km)\b/iu))) { x.s = 1; x.r = `${m[1]} ${/^s/i.test(m[2]) ? 's' : /^k/i.test(m[2]) ? 'km' : 'min'}`; }
 if ((m = couper(/(?:@|à|a)\s*(\d{2,3})\s*%(?:\s*(?:du )?(?:1 ?)?(?:rm|max))?|(\d{2,3})\s*%\s*(?:du )?(?:1 ?)?(?:rm|max)?/i))) x.pct = String(+(m[1] || m[2]));
 if ((m = couper(/(?:@|à|charge\s*:?)?\s*(?<![\p{L}\d])(\d+(?:[.,]\d+)?)\s*(?:kg|kilos?)\b/iu))) noter(x, `Charge : ${m[1]} kg`);
 // tableau à plusieurs semaines sur une ligne : seule la première est lue, et on le dit
 if (x.s && /\d\s*[x×*]\s*\d/.test(r)) x.doute = 'plusieurs séries différentes sur la ligne : seule la première est lue';
 const P = r.replace(/[()\[\]]/g, ' | ').split(/\s*(?:\||;|\t| - | – | — |:|,)\s*/).map(p => p.replace(/^[\s\-–—:@.]+|[\s\-–—:@]+$/g, '').trim()).filter(p => p && !/^(de|à|a|@|x|et|reps?|repos)$/i.test(p));
 x.ex = P.shift() || ''; noter(x, P.join(', '));
 return x;
}

/* ---------- Nom d'exercice : on ne remplace que si c'est sûrement le même ---------- */
const SYNO = [[/\bdc\b/, 'developpe couche'], [/\bbench( press)?\b/, 'developpe couche'], [/\b(sdt|deadlift)\b/, 'souleve de terre'], [/\b(dm|ohp|overhead press|military press)\b/, 'developpe militaire'], [/\bpull ?ups?\b/, 'tractions'], [/\bback squat\b/, 'squat'], [/\bleg press\b/, 'presse a cuisses'], [/\bdev(elop)?\.? /, 'developpe '], [/\bhalt\.?(?= |$)/, 'halteres']];
const cle = s => { let n = norm(s).replace(/[().]/g, ' '); SYNO.forEach(([r, v]) => { n = n.replace(r, v); }); return n.split(/[\s\-]+/).filter(m => m && !/^(a|au|aux|de|des|du|d|la|le|les|l|en|avec|sur|la)$/.test(m)).map(m => m.replace(/(?<=..)[sx]$/, '')).sort().join(' '); };
function reconnaitre(nom, liste) {
 const k = cle(nom); if (!k) return null;
 return liste.find(x => cle(x) === k) || null;
}

/* ---------- Assemblage ---------- */
function programmes(feuilles) {
 const P = [], nonLu = [];
 let prog = null, jour = null;
 const nouveauProg = nom => { prog = { nom: nom || '', jours: [] }; P.push(prog); jour = null; };
 const nouveauJour = nom => { jour = { nom: nom || '', ex: [] }; prog.jours.push(jour); };
 const ajouter = x => { if (!jour) nouveauJour(''); jour.ex.push(x); };
 const plusieurs = feuilles.length > 1, joursParFeuille = plusieurs && feuilles.every(f => estTitre(f.nom));
 feuilles.forEach(f => {
  if (!prog || (plusieurs && !joursParFeuille)) nouveauProg(plusieurs && !/^(feuil|sheet|feuille)/i.test(f.nom) ? f.nom : '');
  jour = null; if (joursParFeuille) nouveauJour(f.nom);
  let col = null, dernierJour = '';
  f.lignes.forEach(l => {
   const plein = l.map((x, j) => [x, j]).filter(([x]) => x);
   if (!plein.length) return;
   const h = enteteProg(l); if (h) { col = h; return; }
   const une = new Set(plein.map(([x]) => x)).size === 1 ? plein[0][0] : '';
   if (une) {
    const t = une.replace(/\s*[:\-–—]+\s*$/, '');
    if (/^(programme|plan|cycle)\b/.test(norm(t)) && !/\d\s*[x×*]\s*\d/.test(t)) { const nom = t.replace(/^(programme|plan|cycle)\s*:\s*/i, ''); if (prog.jours.some(j => j.ex.length)) nouveauProg(nom); else prog.nom = nom; return; }
    if (estTitre(t) || (/:\s*$/.test(une) && !/\d/.test(une))) { nouveauJour(t); return; }
    const x = ligneExo(une);
    if (x.ex && x.s) return ajouter(x);
    if (/^[\s(]*(repos|r[ée]cup|rest)\b/i.test(une) && jour?.ex.length) { jour.ex.at(-1).rest = lireRepos(une.replace(/^\D+/, '')); return; }
    if (!prog.nom && !prog.jours.length) { prog.nom = t; return; }
    nonLu.push(une); return;
   }
   if (col) {
    const v = k => col[k] != null ? l[col[k]] || '' : '';
    if (v('prog') && v('prog') !== prog.nom) { if (prog.jours.some(j => j.ex.length)) nouveauProg(v('prog')); else prog.nom = v('prog'); dernierJour = ''; }
    const j = v('jour'); if (j && j !== dernierJour) { dernierJour = j; nouveauJour(/^\d+$/.test(j) ? 'Jour ' + j : j); }
    const nomEx = v('ex') || (col.ex == null ? plein[0][0] : '');
    if (!nomEx) { nonLu.push(plein.map(([x]) => x).join(' · ')); return; }
    const x = col.serie == null && col.reps == null && col.sxr == null ? ligneExo(plein.map(([c]) => c).join(' | ')) : { ex: nomEx };
    if (col.sxr != null && v('sxr')) { const y = ligneExo('x ' + v('sxr')); if (y.s) { x.s = y.s; x.r = y.r; } else noter(x, v('sxr')); }
    if (v('serie')) { const s = v('serie'), y = /[x×*]|s[ée]rie/i.test(s) ? ligneExo('x ' + s) : null; if (y?.s) { x.s = y.s; x.r = y.r; } else if (/^\d{1,2}$/.test(s)) x.s = +s; else { noter(x, 'Séries : ' + s); x.doute = 'séries à vérifier'; } }
    if (v('reps')) { const y = lireReps(v('reps')); x.r = y.r; if (y.doute) x.doute = y.doute; }
    if (v('repos')) x.rest = lireRepos(v('repos'));
    if (v('charge')) poserCharge(x, v('charge'));
    if (v('note')) noter(x, v('note'));
    // colonnes non reconnues : gardées en consigne plutôt que perdues
    const prises = new Set(Object.values(col));
    if (col.serie != null || col.reps != null || col.sxr != null) plein.forEach(([c, k]) => { if (!prises.has(k) && !(col.ex == null && k === plein[0][1]) && !/^\d{1,2}$/.test(c)) noter(x, c.replace(/^§date§/, '')); });
    if (!x.s && !x.r && estTitre(x.ex)) { nouveauJour(x.ex); return; }
    return ajouter(x);
   }
   // tableau sans titres de colonnes : la ligne est recollée et lue comme une phrase
   const C = plein.map(([x]) => x.replace(/^§date§(\d+)\/(\d+)\/\d+$/, '$1-$2'));
   let x;
   if (C.length >= 3 && /^\d{1,2}$/.test(C[1]) && /^[\d\-à\/ ]+(s|sec|min|m)?$|^(max|amrap)$/i.test(C[2])) {
    x = { ex: C[0], s: +C[1], r: lireReps(C[2]).r };
    C.slice(3).forEach(c => { if (x.rest == null && /^\d+\s*(s|sec|"|'|min|mn)?\s*\d{0,2}"?$|^\d+:\d\d(:\d\d)?$/.test(c)) x.rest = lireRepos(c); else noter(x, c); });
   } else x = ligneExo(C.join(' | '));
   if (x.ex && (x.s || C.length > 1)) return ajouter(x);
   nonLu.push(C.join(' · '));
  });
 });
 return { programmes: P.map(finir).filter(p => p.jours.length), nonLu };
}
/* Valeurs bornées comme dans l'éditeur de programme */
function finir(p) {
 const jours = p.jours.map(j => ({ nom: j.nom, ex: j.ex.map(x => {
  const s = Math.round(+x.s) || 0, o = { ex: String(x.ex || '').trim().slice(0, 60), s: s >= 1 && s <= 20 ? s : 3, r: String(x.r || '10').slice(0, 20), rest: x.rest >= 0 && x.rest <= 900 && x.rest != null ? Math.round(x.rest) : 90 };
  if (x.pct && +x.pct > 0 && +x.pct <= 120) o.pct = String(x.pct);
  if (x.note) o.note = String(x.note).slice(0, 200);
  const manque = [!(s >= 1 && s <= 20) && 'séries', !x.r && 'répétitions'].filter(Boolean);
  o.doute = x.doute || (manque.length ? `${manque.join(' et ')} non trouvées : ${manque.length > 1 ? '3 × 10 proposé' : manque[0] === 'séries' ? '3 proposé' : '10 proposé'}` : '');
  return o;
 }).filter(x => x.ex) })).filter(j => j.ex.length);
 jours.forEach((j, i) => { if (!j.nom) j.nom = 'Jour ' + String.fromCharCode(65 + i % 26); });
 return { nom: p.nom, jours };
}

/* Élèves ou programme ? */
function deviner(feuilles) {
 if (feuilles.some(f => f.contacts)) return 'eleves';
 let prog = 0, el = 0;
 feuilles.forEach(f => f.lignes.slice(0, 200).forEach(l => {
  const t = l.join(' ');
  if (enteteProg(l)) prog += 10;
  if (/\d\s*[x×*]\s*\d|\bs[ée]ries?\b|\breps?\b/i.test(t)) prog += 2;
  if (l.length && estTitre(l.find(Boolean) || '')) prog += 1;
  if (EMAIL.test(t) || TEL.test(t)) el += 3;
  if (l.some(x => /^(pr[ée]nom|e-?mail|t[ée]l[ée]phone|client|[ée]l[èe]ve)s?$/i.test(x))) el += 8;
 }));
 return prog > el ? 'programme' : 'eleves';
}

window.CIL = { lire, coller, deviner, colonnesEleves, eleves, programmes, finir, reconnaitre, telephone, ligneExo, lireRepos, norm, SANTE };
})();
