/* Toque & Forme — import de recette depuis un lien ou un texte collé (TikTok, Instagram, Marmiton…).
   window.RI.fetch(url) interroge la fonction serveur « recette » ; window.RI.parse(données) transforme
   les lignes d'ingrédients en { aliment, grammes } pour UNE portion, avec les aliments connus de l'app. */
(() => {
const nrm = t => String(t || '').toLowerCase().replace(/œ/g, 'oe').replace(/æ/g, 'ae').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9%.,/ ]+/g, ' ').replace(/\s+/g, ' ').trim();
const sing = w => w.length > 3 ? w.replace(/(x|s)$/, '') : w;
const STOP = new Set(['de', 'du', 'des', 'd', 'la', 'le', 'les', 'l', 'a', 'au', 'aux', 'en', 'et', 'ou', 'un', 'une', 'pour', 'avec', 'sans', 'bien', 'gros', 'grosse', 'petit', 'petite', 'frais', 'fraiche', 'cru', 'crue', 'cuit', 'cuite', 'environ', 'bio', 'g', 'kg', 'ml', 'cl']);
/* Raccourcis courants vers les aliments de la cuisine de l'app */
const SYN = [
 [/blanc.* poulet|filet.* poulet|escalope.* poulet|aiguillette|^poulet\b|\bpoulet$/, 'Blanc de poulet'], [/dinde/, 'Escalope de dinde'],
 [/steak hache|boeuf hache|viande hachee|hache de boeuf/, 'Bœuf haché 5 %'], [/saumon/, 'Pavé de saumon'], [/cabillaud|colin|merlu|poisson blanc/, 'Dos de cabillaud'],
 [/\bthon\b/, 'Thon au naturel'], [/crevette/, 'Crevettes décortiquées'], [/\boeuf|\boeufs\b/, 'Œufs'], [/blanc d.oeuf/, 'Œufs'],
 [/skyr/, 'Skyr'], [/levure chimique|poudre a lever/, 'Levure chimique'], [/maizena|fecule/, 'Maïzena'], [/^sel\b/, 'Sel'],
 [/yaourt|fromage blanc|faisselle/, m => /fromage blanc|faisselle/.test(m) ? 'Fromage blanc 0 %' : 'Yaourt grec 0 %'], [/cottage/, 'Cottage cheese'],
 [/\bcreme\b/, m => /7|allege|legere|15/.test(m) ? (/7/.test(m) ? 'Crème légère 7 %' : 'Crème légère 15 %') : 'Crème légère 15 %'],
 [/mozza/, 'Mozzarella light'], [/feta/, 'Feta'], [/gruyere|emmental|comte|fromage rape|parmesan|cheddar|raclette|mimolette/, 'Fromage râpé'],
 [/\briz\b/, 'Riz basmati'], [/spaghetti|penne|tagliatelle|coquillette|fusilli|macaroni|linguine|\bpates?\b/, 'Pâtes'], [/quinoa/, 'Quinoa'], [/semoule|couscous/, 'Semoule'],
 [/gnocchi/, 'Gnocchis'], [/lentille/, 'Lentilles corail'], [/pois chiche/, 'Pois chiches (conserve)'], [/haricot.* rouge/, 'Haricots rouges (conserve)'], [/haricot.* vert/, 'Haricots verts'],
 [/tomate.* concass|coulis|pulpe de tomate|sauce tomate|passata|tomates? pelee/, 'Tomates concassées'], [/lait de coco/, 'Lait de coco léger'], [/soja/, 'Sauce soja'],
 [/huile/, 'Huile d’olive'], [/tortilla|wrap/, 'Tortillas de blé'], [/pain de mie/, 'Pain de mie complet'], [/\bpain\b|baguette/, 'Pain de campagne'],
 [/patate douce/, 'Patates douces'], [/pomme.* de terre|\bpatate/, 'Pommes de terre'], [/brocoli/, 'Brocoli'], [/courgette/, 'Courgettes'], [/poivron/, 'Poivrons'],
 [/oignon|echalote/, 'Oignons'], [/carotte/, 'Carottes'], [/epinard/, 'Épinards'], [/mais\b/, 'Maïs (conserve)'], [/bacon/, 'Bacon 3 %'], [/allumette.* jambon|des de jambon/, 'Allumettes de jambon'],
 [/jambon/, 'Jambon blanc'], [/filet mignon|porc/, 'Filet mignon de porc'], [/moutarde/, 'Moutarde'], [/flocons? d.avoine|avoine/, 'Flocons d’avoine'], [/banane/, 'Banane'], [/pesto/, 'Pesto'], [/miel/, 'Miel'], [/cornichon/, 'Cornichons']
];
const SKIP = /^(maizena|fecule|tabasco|sriracha|sauce piquante|sel|poivre|eau|epices?|herbes?|persil|ciboulette|coriandre|basilic|thym|origan|paprika|cumin|curry|curcuma|piment|ail|gousses? d.ail|citron|jus de citron|levure|bicarbonate|vanille|cannelle|muscade|gingembre|garam|sucre|edulcorant|glacons?)\b/;
/* Lignes qui ne sont pas des ingrédients : publicité, valeurs nutritionnelles annoncées par la vidéo */
const PUB = /\b(code|promo|e ?book|abonne\w*|profil|lien en bio)\b/;
const MACRO = /^(?:de |d )?(proteines?(?! en poudre)|prot|glucides?|lipides?|calories?|kcal|fibres?|macros?)\b/;
/* « Levure de riz : 5g » -> « Levure de riz » (ingrédient inconnu : on garde son nom tel qu'écrit) */
const nomBrut = raw => { const n = raw.replace(/\(.*?\)/g, ' ').replace(/(?:^|\s)[\d.,/½¼¾]+\s?(?:kg|grammes?|gr|g|ml|cl|l|c\.?\s?[àa]?\.?\s?(?:soupe|caf[ée]|[sc])\b\.?|cas|cac|cs|cc|cuill?[eè]res?\s(?:à|a)\s(?:soupe|caf[ée]))(?![\p{L}])/giu, ' ')
  .replace(/[:=]/g, ' ').replace(/^[^\p{L}]+|[^\p{L}%]+$/gu, '').replace(/^(?:de |d'|d’|du |des )/i, '').replace(/\s+/g, ' ').trim();
 return n.length >= 3 && n.length <= 35 && n.split(' ').length <= 5 && !/http|@/.test(n) ? n.replace(/^./, c => c.toUpperCase()) : ''; };
const RAY = n => /poulet|dinde|boeuf|porc|veau|agneau|steak|viande|saucisse|merguez/.test(n) ? 'Boucherie' : /saumon|thon|cabillaud|crevette|poisson|colin|sardine|maquereau/.test(n) ? 'Poissonnerie'
 : /fromage|yaourt|skyr|lait|creme|beurre|oeuf|jambon|lardon|bacon|mozza|feta|cottage/.test(n) ? 'Frais' : /pomme|banane|fruit|legume|salade|tomate|courgette|carotte|champignon|avocat|citron|poireau|chou|aubergine|concombre/.test(n) ? 'Fruits et légumes' : 'Épicerie';
/* Grammes d'une unité de mesure ; « pièce » dépend de l'aliment */
const UNIT = [[/^(kg|kilos?)$/, 1000], [/^(g|gr|grammes?)$/, 1], [/^ml$/, 1], [/^cl$/, 10], [/^(l|litres?)$/, 1000], [/^(cas|cs|cuilleres?asoupe|cuilleres?soupe|casoupe|csoupe|tbsp)$/, 15],
 [/^(cac|cc|cuilleres?acafe|cuilleres?cafe|cacafe|ccafe|tsp)$/, 5], [/^(gousses?)$/, 5], [/^(tranches?)$/, 30], [/^(boites?|conserves?)$/, 250], [/^(sachets?)$/, 100], [/^(pots?)$/, 125], [/^(verres?|tasses?|cups?|mugs?)$/, 200], [/^(pincees?)$/, 0.5]];
const PIECE = [[/oeuf/, 60], [/tortilla|wrap/, 60], [/oignon/, 100], [/poivron/, 150], [/courgette/, 200], [/carotte/, 80], [/pomme.* de terre|patate/, 150], [/patate douce/, 250], [/poulet|escalope/, 130], [/steak/, 125], [/pave|saumon|cabillaud/, 125], [/tranche|jambon/, 40], [/pain/, 40], [/mozza/, 125], [/banane/, 120], [/avocat/, 150], [/brocoli/, 400], [/chou.?fleur/, 600], [/concombre/, 300], [/tomate/, 120], [/citron/, 100], [/pomme/, 150]];
const num = t => { t = String(t).replace(',', '.'); if (t === '½') return 0.5; if (t === '¼') return 0.25; if (t === '¾') return 0.75; if (/^\d+\/\d+$/.test(t)) { const [a, b] = t.split('/'); return +a / +b; } return parseFloat(t) || 0; };

/* Entités HTML (&#xee; = î, &#x153; = œ…) et en-tête Instagram (« 16K likes, 48 comments - x on … : ») */
const propre = t => String(t || '').replace(/&#x([\da-f]+);?/gi, (_, n) => String.fromCodePoint(parseInt(n, 16))).replace(/&#(\d+);?/g, (_, n) => String.fromCodePoint(+n))
 .replace(/&quot;/g, '"').replace(/&apos;|&#39;/g, "'").replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')
 .replace(/^\s*[\d.,]+\s?[km]?\s+(?:likes?|j.aime)[^:\n]{0,120}:\s*["“]?/i, '').replace(/["”]\.?\s*$/, '');
/* « 1/2 c.c de tabasco » -> « tabasco » : seulement le nom, lisible, sans bruit (likes, codes…) */
const nomNr = t => { const n = propre(t).replace(/^[\s\d.,/½¼¾]+/, '').replace(/^(?:g|gr|kg|ml|cl|l|c\.?\s?[àa]?\.?\s?[sc]\.?|cas|cac|cs|cc|cuill?[eè]res?\s?(?:à|a)?\s?(?:soupe|caf[ée])|bo[iî]tes?|sachets?|pots?|tranches?|pinc[ée]es?|verres?)\s+/i, '').replace(/^(?:de |d'|d’|du |des )/i, '').replace(/[.,;:!]+$/, '').trim();
 return n.length >= 3 && n.length <= 30 && /\p{L}{3}/u.test(n) && !/likes?|comments?|commentaires?|j.aime|http|@|abonne|follow|profil/i.test(n) ? n.toLowerCase() : ''; };
/* Découpe une description (souvent sur une seule ligne, avec des émojis comme puces) en lignes d'ingrédients */
function decoupe(txt) {
 const P = txt.replace(/\p{Extended_Pictographic}(?:\uFE0F|\u200D\p{Extended_Pictographic})*/gu, '\n').replace(/\b(ingr[ée]dients?|pour la sauce|sauce|marinade|garniture|pr[ée]paration|recette)\s*:/gi, '\n')
  .split(/\n|•|·|;|▪|►|◦|,(?=\s+\p{L})|(?<=\D),(?=\s*\D)|(?<=\d\s?(?:g|gr|kg|ml|cl)),|\s[-–]\s|:\s+(?=\d)|(?=\b\d+\s?(?:g|gr|kg|ml|cl)\b)/iu).map(x => x.trim()).filter(Boolean);
 const out = [];
 for (const x of P) { const prev = out[out.length - 1];
  // « poulet 150g » coupé en « poulet » + « 150g » : on recolle
  if (prev && /^[\d.,]+\s?(?:g|gr|kg|ml|cl)\.?$/i.test(x) && !/\d/.test(prev) && prev.length < 40) out[out.length - 1] = prev + ' ' + x; else out.push(x); }
 return out;
}
let CAT = null;
function cat(ING) {
 if (CAT) return CAT;
 const out = Object.keys(ING).map(n => ({ n, k: ING[n][0], p: ING[n][1], u: ING[n][3], t: nrm(n).split(' ').filter(w => !STOP.has(w)).map(sing) }));
 for (const a of window.ALIM || []) if (!ING[a[0]]) out.push({ n: a[0], k: a[1], p: a[2], u: a[6] && a[5] ? a[5] : 0, alim: true, t: nrm(a[0]).split(' ').filter(w => !STOP.has(w)).map(sing) });
 return (CAT = out);
}
function match(name, ING) {
 const n = nrm(name).replace(/\bmayo\b/, 'mayonnaise').replace(/\bpdt\b/, 'pommes de terre'); if (!n) return null;
 for (const [re, v] of SYN) if (re.test(n)) { const nm = typeof v === 'function' ? v(n) : v; if (ING[nm]) return { n: nm }; }
 const w = n.split(' ').filter(x => !STOP.has(x) && !/^\d/.test(x) && !/^(light|allegee?|legere?|zero|nature)$/.test(x)).map(sing); if (!w.length) return null;
 let best = null, bs = 0;
 for (const c of cat(ING)) { const hit = c.t.filter(x => w.includes(x)).length; if (!hit) continue;
  // « graines de nigelle » n'est pas « graines de chia » : chacun a un mot que l'autre n'a pas
  if (hit < c.t.length && w.some(x => !c.t.includes(x))) continue; const s = hit / c.t.length + (c.t[0] === w[0] ? 0.3 : 0) + hit / w.length * 0.5 - (c.alim ? 0.05 : 0); if (s > bs) { bs = s; best = c; } }
 return bs >= 0.75 ? { n: best.n, nut: best.alim ? [best.k, best.p, RAY(nrm(best.n))] : null } : null;
}
/* « 200 g de poulet », « 2 œufs », « Poulet : 200g », « 1 c. à s. d'huile », « ½ oignon » */
const CUIL = t => t.replace(/\b(?:c|cuil+(?:ere|er)?s?)\s?\.?\s?(?:a|de)?\.?\s?(?:s|soupe)\b\.?/g, ' cas ').replace(/\b(?:c|cuil+(?:ere|er)?s?)\s?\.?\s?(?:a|de)?\.?\s?(?:c|cafe|the)\b\.?/g, ' cac ').replace(/\b(\d)(cas|cac|cs|cc)\b/g, '$1 $2').replace(/\s+/g, ' ');
function line(raw, ING, libre) {
 if (/^\s*\d{1,2}\s?[.)]\s+\p{L}{3}/u.test(raw) || /^\s*[\d.,]+\s?(?:min|minutes?|h|heures?|kcal|cal|°c?|degres?)\b/i.test(raw)) return null;
 let t = CUIL(nrm(raw.replace(/^[\s\-–•·*✅👉▪️►◦]+/u, '')).replace(/\(.*?\)/g, ' ')).replace(/[\s.,;:!]+$/, '').trim(); if (!t || t.length > 90) return null;
 let q = 1, u = null, name = t, m, qte = false;
 if ((m = t.match(/^([\d.,/]+|½|¼|¾)\s*((?:[a-z]+\.? ?)(?:a ?(?:soupe|cafe|s\.?|c\.?)\b)?)?\s*(?:de |d |d')?(.*)$/))) { qte = true; q = num(m[1]); const un = (m[2] || '').replace(/[. ]/g, ''); const U = UNIT.find(([re]) => re.test(un)); if (U) { u = U[1]; name = m[3]; } else name = `${m[2] || ''} ${m[3]}`.trim(); }
 else if ((m = t.match(/^(.*?)[\s:]+([\d.,]+)\s*(kg|g|gr|grammes?|ml|cl|l|cas|cac|cs|cc|boites?|conserves?|tranches?|sachets?|pots?|gousses?)\b/))) { qte = true; name = m[1]; q = num(m[2]); u = UNIT.find(([re]) => re.test(m[3]))?.[1] || 1; }
 else if ((m = t.match(/^([a-z][a-z ]{2,30}?)\s+x?\s?(\d+)$/))) { qte = true; name = m[1]; q = num(m[2]); }
 else if (!/[a-z]{3}/.test(t) || !libre || t.length > 40) return null;
 name = name.replace(/^(de |d |d')/, '').trim();
 if (MACRO.test(name) || PUB.test(t)) return { skip: true };
 // assaisonnement sans quantité mesurée : ignoré ; avec une quantité, il fait partie de la recette
 if (u == null && SKIP.test(name)) return { skip: true };
 const f = match(name, ING); if (!f) { if (!qte) return null; const nom = u != null && nomBrut(raw); return nom ? { n: nom, g: q * u, inc: true, nut: [0, 0, 'Épicerie'] } : { nr: raw.trim().replace(/^[\s\-–•·*]+/, '').slice(0, 50) }; }
 let g = u != null ? q * u : null;
 if (g == null) { const pc = PIECE.find(([re]) => re.test(nrm(name))); g = q * (ING[f.n]?.[3] || pc?.[1] || 100); }
 return { n: f.n, g, nut: f.nut };
}
function parse(d, ING) {
 const txt = propre(d.texte).replace(/#[\p{L}\p{N}_]+/gu, ' ').replace(/[ \t]+/g, ' ');
 let por = +d.portions || 0; const pm = nrm(txt + ' ' + (d.titre || '')).match(/pour (\d+) (?:personnes?|portions?|parts?|pers|boites?|repas|jours?)|(\d+) (?:portions?|parts?|personnes?|pers)\b|pour (\d{1,2})\b(?!\s?(?:g|gr|kg|ml|cl|min|minutes?|euros?)\b)/); if (!por && pm) por = +(pm[1] || pm[2] || pm[3]);
 const libre = !!d.ingredients?.length;
 let rows, nr, nut, inc;
 const lire = lignes => { rows = {}; nr = []; nut = {}; inc = [];
  for (const l of lignes) { const r = line(l, ING, libre); if (!r || r.skip) continue; if (r.nr) { nr.push(r.nr); continue; } rows[r.n] = (rows[r.n] || 0) + r.g; if (r.nut) nut[r.n] = r.nut; if (r.inc) inc.push(r.n); } };
 // « pour 4 wraps » annonce le nombre de portions : ce ne sont pas des wraps à acheter
 const sansPortions = t => t.replace(/\(?\s*\bpour\s+\d{1,2}\s+(?!(?:g|gr|kg|ml|cl)\b)\p{L}+\s*\)?\s*:?/giu, '\n');
 if (libre) lire(d.ingredients);
 else {
  // quand la description annonce « Ingrédients », la phrase d'accroche qui précède n'en fait pas partie
  const h = txt.search(/\bingr[ée]dients?\b/i);
  if (h >= 0) lire(decoupe(sansPortions(txt.slice(h).replace(/^ingr[ée]dients?/i, ''))));
  if (h < 0 || !Object.keys(rows).length) lire(decoupe(sansPortions(txt)));
 }
 const et = d.etapes?.length ? d.etapes : txt.split(/\n+|(?=\b\d\s?[.)-]\s)|(?=[EÉ]tape \d)/).map(s => s.replace(/#\S+/g, '').trim()).filter(s => s.length > 12 && !/http/.test(s) && (s.match(/\d+\s?(g|gr|kg|ml|cl)\b/gi) || []).length < 2 && !/^ingr[eé]dients?/i.test(s) && !/^[-–•*]/.test(s) && !/^[\d½¼,.]+\s?(g|gr|kg|ml|cl|c\b|cs|cas|cuil|[a-zé]+s?$)/i.test(s) && !/pour \d+ (pers|portion)/i.test(s)).map(s => s.replace(/^(\d\s?[.)-]|[EÉ]tape \d+\s?:?)\s*/, '')).slice(0, 12);
 const p = Math.max(1, por || 1);
 return { titre: titreDe(d, txt), portions: p, rows: Object.entries(rows).map(([n, g]) => ({ n, g: String(g / p < 10 ? Math.round(g / p * 10) / 10 : Math.round(g / p)).replace('.', ',') })), nr: [...new Set(nr.map(nomNr).filter(Boolean))].slice(0, 5), nut, inc, et: et.map(s => s.replace(/\s+/g, ' ').slice(0, 300)) };
}
/* Nom court du plat : le titre du site, sinon la 1re phrase de la description si elle ressemble à un nom,
   sinon ce que la recette annonce faire (« pour 4 wraps »). Jamais la description recopiée. */
function titreDe(d, txt) {
 const net = t => String(t || '').replace(/#\S+/g, '').replace(/[^\p{L}\p{N} '’,&-]/gu, '').replace(/\s+/g, ' ').trim().replace(/^(?:ma |la )?recette (?:de |du |des |d'|d’)?/i, '').replace(/^./, c => c.toUpperCase());
 if (d.titre) return net(propre(d.titre)).slice(0, 60);
 const un = net(txt.replace(/^[^\p{L}\p{N}]+/u, '').split(/\n|[.!?:(]|\p{Extended_Pictographic}|\bpour \d|\b\d+\s?(?:g|gr|kg)\b|ingr[ée]dient/iu)[0]);
 const phrase = /^(c est|je |j ai|j |on |tu |vous |il |voici|voila|la plus|le truc|la meilleure|le meilleur|alors|aujourd|enregistre|sauvegarde|abonne|comment |si |quand |qui |this |if )|\b(est|sont|peux|peut|faut|vas|veux|adore|fais|faire)\b/.test(nrm(un).replace(/'/g, ' '));
 if (un && !phrase && un.length <= 45 && un.split(' ').length <= 6 && !/^(ingr|recette$)/i.test(un)) return un;
 const m = txt.match(/\bpour\s+\d{1,2}\s+(\p{L}{3,20})/iu);
 return m && !/^(personnes?|pers|portions?|parts?|boites?|repas|jours?|gourmands?|minutes?|min|euros?|fois|semaines?)$/.test(nrm(m[1])) ? m[1].toLowerCase().replace(/^./, c => c.toUpperCase()) : '';
}
async function fetchRec(url) {
 const f = window.MM?.fn; if (!f?.url || !navigator.onLine) throw new Error('hors-ligne');
 const ac = new AbortController(); setTimeout(() => ac.abort(), 25000);
 const r = await fetch(`${f.url}/functions/v1/recette`, { signal: ac.signal, method: 'POST', headers: { 'Content-Type': 'application/json', apikey: f.key, Authorization: 'Bearer ' + (await f.token?.().catch(() => f.key) || f.key) }, body: JSON.stringify({ url }) });
 const j = await r.json().catch(() => ({})); if (!r.ok || j.erreur) throw new Error(j.erreur || 'http ' + r.status); return j;
}
/* Photo (capture d'écran) de la description : lecture du texte sur le téléphone (Tesseract, comme pour le drive) */
// adresses complètes : le lecteur tourne à part (worker) et doit retrouver ses fichiers
const ocrLocal = () => { const d = new URL('vendor/tesseract/', location.href).href; return { workerPath: d + 'worker.min.js', corePath: d, langPath: d, workerBlobURL: false }; };
function loadOCR() {
 if (window.Tesseract) return Promise.resolve();
 return new Promise((ok, ko) => { const s = document.createElement('script'); s.src = 'vendor/tesseract/tesseract.min.js'; s.onload = ok; s.onerror = () => ko(new Error('lecteur indisponible')); document.head.appendChild(s); });
}
async function prep(file) {
 const bmp = await createImageBitmap(file), sc = bmp.width < 1400 ? Math.min(2, 1400 / bmp.width) : 1, c = document.createElement('canvas');
 c.width = Math.round(bmp.width * sc); c.height = Math.round(bmp.height * sc);
 const x = c.getContext('2d'); x.filter = 'grayscale(1) contrast(1.3)'; x.drawImage(bmp, 0, 0, c.width, c.height);
 // TikTok en mode sombre : texte clair sur fond noir, on inverse pour la lecture
 const d = x.getImageData(0, 0, c.width, c.height), px = d.data; let sum = 0; for (let i = 0; i < px.length; i += 400) sum += px[i];
 if (sum / (px.length / 400) < 110) { for (let i = 0; i < px.length; i += 4) { px[i] = 255 - px[i]; px[i + 1] = 255 - px[i + 1]; px[i + 2] = 255 - px[i + 2]; } x.putImageData(d, 0, 0); }
 return c;
}
async function ocr(files, onStep) {
 onStep?.('Préparation du lecteur (la 1re fois peut prendre 20 s)…'); await loadOCR();
 let cur = 0; const w = await Tesseract.createWorker('fra', 1, { ...ocrLocal(), logger: m => { if (m.status === 'recognizing text') onStep?.(`Lecture de la photo${files.length > 1 ? ` ${cur}/${files.length}` : ''}… ${Math.round(m.progress * 100)} %`); } });
 let txt = '';
 try { for (const f of files) { cur++; const r = await w.recognize(await prep(f)); txt += '\n' + r.data.text; } } finally { await w.terminate(); }
 // lignes de l'interface TikTok (likes, « Voir la traduction », heure…) retirées
 return txt.split('\n').map(l => l.trim()).filter(l => l && !/^(voir (la )?traduction|traduire|r[ée]pondre|\d+[,.]?\d*\s?[km]?\s*(j'aime|likes?|commentaires?)|il y a \d|\d{1,2}:\d{2})/i.test(l)).join('\n').trim();
}
window.RI = { parse, fetch: fetchRec, nrm, ocr, decoupe };
})();
