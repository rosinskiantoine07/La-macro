/* Toque & Forme — animations des exercices (dessinées ici, aucune image externe)
   Un squelette aux vraies proportions : chaque position est donnée par des angles (tronc, cuisses, tibias, bras),
   les membres gardent leur longueur pendant le mouvement. Vue de profil (tourné vers la droite) ou de face.
   Angles en degrés : 0 = vers le bas, 90 = vers l'avant (droite), 180 = vers le haut, -90 = vers l'arrière.
   window.FIG.svg(nom, taille, animé) renvoie un <svg>. */
(() => {
'use strict';
const L = { tr: 24, hd: 9, th: 19, sh: 19, ft: 6, ua: 14, fa: 13 };
const v = (l, a) => [l * Math.sin(a * Math.PI / 180), l * Math.cos(a * Math.PI / 180)];
const add = (p, q) => [p[0] + q[0], p[1] + q[1]];
const G = 91.5; // sol

/* Squelette : renvoie les articulations d'une position */
function resolve(p) {
 const f = !!p.front, m = x => f ? -x : x, o = { ...p, T: p.T ?? 180 };
 o.th = p.th ?? 0; o.sh = p.sh ?? o.th; o.ua = p.ua ?? 0; o.fa = p.fa ?? o.ua;
 o.th2 = p.th2 ?? m(o.th); o.sh2 = p.sh2 ?? (p.th2 !== undefined ? o.th2 : m(o.sh));
 o.ua2 = p.ua2 ?? m(o.ua); o.fa2 = p.fa2 ?? (p.ua2 !== undefined ? o.ua2 : m(o.fa));
 o.ft = p.ft ?? (f ? 90 : o.sh + 90); o.ft2 = p.ft2 ?? (f ? -90 : o.sh2 + 90); o.hdA = p.hdA ?? o.T;
 o.at = p.at || { A: [50, G - 2.5] }; o._ft = p.ft !== undefined; o._ft2 = p.ft2 !== undefined; o._l2 = p.th2 !== undefined || p.sh2 !== undefined || !!p.iA2 || f; o._a2 = p.ua2 !== undefined || p.fa2 !== undefined || !!p.iW2 || f;
 return o;
}
/* Cinématique inverse à deux segments : renvoie [angle 1, angle 2] pour atteindre la cible.
   pref : 'f' coude/genou vers l'avant (x+), 'b' vers l'arrière, 'u' vers le haut, 'd' vers le bas */
const dirA = (dx, dy) => Math.atan2(dx, dy) * 180 / Math.PI;
function ik(root, tg, a, b, pref) {
 const dx = tg[0] - root[0], dy = tg[1] - root[1], d = Math.min(Math.hypot(dx, dy), a + b - 0.01), base = dirA(dx, dy);
 const al = Math.acos(Math.max(-1, Math.min(1, (a * a + d * d - b * b) / (2 * a * d)))) * 180 / Math.PI;
 const opts = [base + al, base - al].map(a1 => { const mid = add(root, v(a, a1)); return [a1, mid, dirA(tg[0] - mid[0], tg[1] - mid[1])]; });
 const sc = ([, mid]) => pref === 'f' ? mid[0] : pref === 'b' ? -mid[0] : pref === 'u' ? -mid[1] : mid[1];
 const [a1, , a2] = sc(opts[0]) >= sc(opts[1]) ? opts[0] : opts[1];
 return [a1, a2];
}
const IKK = [['iA', 'th', 'sh', 'th', 'sh', 'kd', 'P1'], ['iA2', 'th2', 'sh2', 'th', 'sh', 'kd2', 'P2'], ['iW', 'ua', 'fa', 'ua', 'fa', 'ed', 'S'], ['iW2', 'ua2', 'fa2', 'ua', 'fa', 'ed2', 'S2']];
function joints(p) {
 const f = !!p.front, s = p.L || {}, len = k => L[k] * (s[k] ?? 1), len2 = k => L[k] * (s[k + '2'] ?? s[k] ?? 1);
 p = { ...p }; const T = p.T;
 const J = { H: [0, 0] };
 J.N = add(J.H, v(len('tr'), T));
 let S1 = f ? add(J.N, v(8, T - 90)) : J.N, S2 = f ? add(J.N, v(8, T + 90)) : J.N;
 let H1 = f ? add(J.H, v(5, T - 90)) : J.H, H2 = f ? add(J.H, v(5, T + 90)) : J.H;
 Object.assign(J, { S: S1, S2, P1: H1, P2: H2 });
 // ancrage d'abord (sur la hanche, l'épaule ou la nuque) quand des cibles sont données
 const anc = Object.entries(p.at)[0], ikMode = IKK.some(([k]) => p[k]);
 if (ikMode) { const [j, at] = anc, d = [at[0] - J[j][0], at[1] - J[j][1]]; for (const k in J) J[k] = add(J[k], d);
  S1 = J.S; S2 = J.S2; H1 = J.P1; H2 = J.P2;
  for (const [k, a1, a2, l1, l2, pk, root] of IKK) if (p[k]) { const two = k.endsWith('2'); const [x, y] = ik(J[root], p[k], two ? len2(l1) : len(l1), two ? len2(l2) : len(l2), p[pk] || (k.startsWith('iA') ? 'f' : 'b')); p[a1] = x; p[a2] = y; if (k === 'iA' && !p._ft) p.ft = f ? 90 : y + (p.ftRel ?? 90); if (k === 'iA' && !p._l2) { p.th2 = x; p.sh2 = y; if (!p._ft2) p.ft2 = p.ft; } if (k === 'iW' && !p._a2) { p.ua2 = x; p.fa2 = y; } if (k === 'iA2' && !p._ft2) p.ft2 = f ? -90 : y + (p.ftRel2 ?? 90); } }
 J.h = add(J.N, v(len('hd'), p.hdA));
 J.E = add(S1, v(len('ua'), p.ua)); J.W = add(J.E, v(len('fa'), p.fa));
 J.E2 = add(S2, v(len2('ua'), p.ua2)); J.W2 = add(J.E2, v(len2('fa'), p.fa2));
 J.K = add(H1, v(len('th'), p.th)); J.A = add(J.K, v(len('sh'), p.sh)); J.T = add(J.A, v(len('ft'), p.ft));
 J.K2 = add(H2, v(len2('th'), p.th2)); J.A2 = add(J.K2, v(len2('sh'), p.sh2)); J.T2 = add(J.A2, v(len2('ft'), p.ft2));
 if (!ikMode) { const [j, at] = anc, d = [at[0] - J[j][0], at[1] - J[j][1]]; for (const k in J) J[k] = add(J[k], d); }
 return J;
}
/* Interpolation (aller-retour, mouvement adouci) : angles, ancrage et cibles des mains / pieds */
const ANG = ['T', 'th', 'sh', 'ft', 'ua', 'fa', 'th2', 'sh2', 'ft2', 'ua2', 'fa2', 'hdA'];
const lerp = (x, y, t) => [x[0] + (y[0] - x[0]) * t, x[1] + (y[1] - x[1]) * t];
function mix(a, b, t) {
 a = resolve(a); b = resolve(b); const o = { ...a };
 for (const k of ANG) o[k] = a[k] + (b[k] - a[k]) * t;
 const [ja, pa] = Object.entries(a.at)[0], [jb, pb0] = Object.entries(b.at)[0];
 const pb = jb === ja ? pb0 : joints(b)[ja];
 o.at = { [ja]: lerp(pa, pb, t) };
 const JA = joints(a), JB = joints(b), JN = { iA: 'A', iA2: 'A2', iW: 'W', iW2: 'W2' };
 for (const [k] of IKK) if (a[k] || b[k]) o[k] = lerp(a[k] || JA[JN[k]], b[k] || JB[JN[k]], t);
 for (const k of ['ftRel', 'ftRel2']) if (a[k] !== undefined || b[k] !== undefined) o[k] = (a[k] ?? b[k]) + ((b[k] ?? a[k]) - (a[k] ?? b[k])) * t;
 if (a.L || b.L) { o.L = {}; for (const k of new Set([...Object.keys(a.L || {}), ...Object.keys(b.L || {})])) { const x = a.L?.[k] ?? 1, y = b.L?.[k] ?? 1; o.L[k] = x + (y - x) * t; } }
 return o;
}
/* Dessin d'une image : liste de formes (lignes, cercles) */
function draw(p, J, props) {
 const out = [], f = !!p.front, line = (a, b, w, c = '') => out.push({ t: 'l', a: J[a] || a, b: J[b] || b, w, c });
 const bk = f ? 'bk2' : 'bk';
 // membres du fond
 line('P2', 'K2', 5.6, bk); line('K2', 'A2', 4.8, bk); line('A2', 'T2', 3.4, bk);
 line('S2', 'E2', 4.4, bk); line('E2', 'W2', 3.8, bk);
 (props.back || []).forEach(fn => fn(J, out));
 (props.hl || []).forEach(k => { const h = HLS[k](J); out.push({ t: 'l', a: h[0], b: h[1], w: h[2], c: 'hl' }); });
 // tronc et tête
 if (f) { line('P1', 'P2', 7, 'tr'); line('S', 'S2', 7, 'tr'); line([(J.S[0] + J.S2[0]) / 2, (J.S[1] + J.S2[1]) / 2], [(J.P1[0] + J.P2[0]) / 2, (J.P1[1] + J.P2[1]) / 2], 10, 'tr'); }
 else line('H', 'N', 8, 'tr');
 out.push({ t: 'c', c: J.h, r: 6.2, c2: 'hd' });
 // membres de devant
 line('P1', 'K', 6, ''); line('K', 'A', 5, ''); line('A', 'T', 3.6, '');
 (props.mid || []).forEach(fn => fn(J, out));
 line('S', 'E', 4.6, ''); line('E', 'W', 4, '');
 (props.front || []).forEach(fn => fn(J, out));
 return out;
}
/* ---------- Muscle qui travaille : surligné en rouge sous le personnage ---------- */
const pm = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const HLS = { chest: J => [J.N, pm(J.N, J.H, .42), 12], back: J => [J.N, pm(J.N, J.H, .75), 12], delt: J => [J.S, pm(J.S, J.E, .25), 10], arm: J => [J.S, J.E, 8], quad: J => [J.P1, J.K, 10], glute: J => [pm(J.H, J.P1, .2), pm(J.P1, J.K, .5), 11], calf: J => [J.K, J.A, 8], abs: J => [pm(J.N, J.H, .35), J.H, 10] };
const HLR = [[/^(dips|pompes(?! piquées)|développé couché|développé assis|écarté|pec deck|développé incliné)/i, ['chest']], [/triceps|barre au front|prise serrée|dips|pompes diamant/i, ['arm']], [/curl/i, ['arm']],
 [/militaire|arnold|élévations|oiseau|face pull|pompes piquées|épaules machine|rowing menton|shrug|y-t-w/i, ['delt']], [/tirage|rowing|tractions|pull-over|superman|soulevé de terre$|^kettlebell/i, ['back']],
 [/squat|presse|hack|leg extension|fentes|step-up|chaise contre/i, ['quad']], [/roumain|leg curl|hip thrust|pont fessier|kickback|donkey|hydrant|abduction|clamshell|bulgares/i, ['glute']], [/mollets/i, ['calf']], [/crunch|gainage|relevé|mountain/i, ['abs']]];
const hlOf = name => [...new Set(HLR.filter(r => r[0].test(name)).flatMap(r => r[1]))];
/* ---------- Accessoires ---------- */
const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
const P = {
 db: (j = 'W') => ({ front: [(J, o) => { o.push({ t: 'c', c: J[j], r: 3.6, c2: 'wt' }); }], back: [(J, o) => { if (J[j + '2'] || J.W2) o.push({ t: 'c', c: J[j === 'W' ? 'W2' : j + '2'], r: 3.3, c2: 'wt bk' }); }] }),
 dbv: () => ({ front: [(J, o) => { o.push({ t: 'l', a: add(J.W, [0, -4.5]), b: add(J.W, [0, 4.5]), w: 4.2, c: 'wtl' }); }] }),
 bar: () => ({ front: [(J, o) => { o.push({ t: 'c', c: J.W, r: 7, c2: 'pl' }); o.push({ t: 'c', c: J.W, r: 2, c2: 'plc' }); }] }),
 barF: () => ({ front: [(J, o) => { const a = J.W, b = J.W2, dx = 14; o.push({ t: 'l', a: [b[0] - dx, b[1]], b: [a[0] + dx, a[1]], w: 1.8, c: 'wtl' }); o.push({ t: 'l', a: [a[0] + 9, a[1] - 7], b: [a[0] + 9, a[1] + 7], w: 3.4, c: 'wtl' }); o.push({ t: 'l', a: [b[0] - 9, b[1] - 7], b: [b[0] - 9, b[1] + 7], w: 3.4, c: 'wtl' }); }] }),
 dbMid: () => ({ front: [(J, o) => { const c = mid(J.W, J.W2); o.push({ t: 'l', a: add(c, [0, -2]), b: add(c, [0, 8]), w: 3.2, c: 'wtl' }); o.push({ t: 'l', a: add(c, [-5, 9]), b: add(c, [5, 9]), w: 3.4, c: 'wtl' }); }] }),
 cable: (x, y, band) => ({ back: [(J, o) => { o.push({ t: 'l', a: [x, y], b: J.W, w: 1.2, c: band ? 'bd' : 'cb' }); if (!band) o.push({ t: 'c', c: [x, y], r: 2.6, c2: 'pu' }); }] }),
 cable2: (x, y, x2, y2, band) => ({ back: [(J, o) => { o.push({ t: 'l', a: [x, y], b: J.W, w: 1.2, c: band ? 'bd' : 'cb' }); o.push({ t: 'l', a: [x2, y2], b: J.W2, w: 1.2, c: band ? 'bd' : 'cb' }); if (!band) { o.push({ t: 'c', c: [x, y], r: 2.6, c2: 'pu' }); o.push({ t: 'c', c: [x2, y2], r: 2.6, c2: 'pu' }); } }] }),
 ankleCable: (x, y, band) => ({ back: [(J, o) => { o.push({ t: 'l', a: [x, y], b: J.A, w: 1.2, c: band ? 'bd' : 'cb' }); if (!band) o.push({ t: 'c', c: [x, y], r: 2.6, c2: 'pu' }); }] }),
 kneeBand: () => ({ mid: [(J, o) => { o.push({ t: 'l', a: J.K, b: J.K2, w: 1.6, c: 'bd' }); }] }),
 ankleBand: () => ({ mid: [(J, o) => { o.push({ t: 'l', a: J.A, b: J.A2, w: 1.6, c: 'bd' }); }] }),
 towel: () => ({ mid: [(J, o) => { o.push({ t: 'l', a: J.A, b: J.W, w: 1.6, c: 'bd' }); }] }),
 hipDb: () => ({ front: [(J, o) => { o.push({ t: 'c', c: add(J.H, [0, -4]), r: 4.4, c2: 'wt' }); }] }),
 hipBar: () => ({ front: [(J, o) => { o.push({ t: 'c', c: add(J.H, [0, -6]), r: 7, c2: 'pl' }); o.push({ t: 'c', c: add(J.H, [0, -6]), r: 2, c2: 'plc' }); }] }),
 sled: () => ({ front: [(J, o) => { const a = add(J.T, v(-2, 135)); o.push({ t: 'l', a: add(a, v(9, 45)), b: add(a, v(9, -135)), w: 3.4, c: 'eq' }); }] }),
 static: shapes => ({ back: [(J, o) => shapes.forEach(s => o.push(s))] })
};
const R = (x, y, w, h) => ({ t: 'r', x, y, w, h });
const bench = (x, y, w, legs = true) => P.static([R(x, y, w, 5), ...(legs ? [R(x + 4, y + 5, 2.4, G - y - 5), R(x + w - 6.4, y + 5, 2.4, G - y - 5)] : [])]);
const box = (x, y, w) => P.static([R(x, y, w, G - y)]);
const wallP = x => P.static([R(x - 1.5, 2, 3, G - 2)]);
const merge = (...ps) => ps.reduce((o, p) => { for (const k of ['back', 'mid', 'front']) if (p[k]) o[k] = [...(o[k] || []), ...p[k]]; return o; }, {});

/* ---------- Positions ---------- */
const ST = { T: 180, th: 0, sh: 0, ua: 4, fa: 2, at: { A: [50, G - 2.5] } };
const st = (o = {}) => ({ ...ST, ...o });
const F = (o = {}) => ({ front: true, T: 180, th: 8, sh: 4, ua: 12, fa: 8, at: { A: [60, G - 2.5] }, ...o });
/* Corps tendu des orteils (ou des genoux) jusqu'aux épaules, épaules à hauteur shY : renvoie la hanche et l'angle du tronc */
function line(from, lenLow, shY) { const a = Math.asin(Math.max(-1, Math.min(1, (from[1] - shY) / (lenLow + 24)))) * 180 / Math.PI, T = 90 + a; return { H: add(from, v(lenLow, T)), T, a }; }
function plank(toe, shY, o = {}) { const ank = [toe[0], toe[1] - 6], b = line(ank, 38, shY); return { T: b.T, th: b.a - 90, sh: b.a - 90, ft: 0, at: { H: b.H }, ...o }; }
function plankK(knee, shY, o = {}) { const b = line(knee, 19, shY); return { T: b.T, th: b.a - 90, at: { H: b.H }, ...o }; }
const hand = (p, dx = 2, y = G - 2) => { const r = resolve(p), J = joints(r); return { ...p, iW: [J.N[0] + dx, y], iW2: [J.N[0] + dx, y] }; };
const X = {
 squat: [st({ ua: 90, fa: 90 }), { T: 138, th: 78, sh: -24, ua: 92, fa: 92 }],
 squatBar: [st({ ua: -40, fa: 160 }), { T: 140, th: 78, sh: -24, ua: -10, fa: 170 }],
 goblet: [st({ ua: 18, fa: 168 }), { T: 156, th: 80, sh: -22, ua: 20, fa: 168 }],
 sumo: [F({ th: 22, sh: 18, ua: -6, fa: -6, at: { A: [72, G - 2.5] } }), F({ th: 66, sh: 12, ua: -14, fa: -10, at: { A: [72, G - 2.5] } })],
 pulse: [F({ th: 58, sh: 14, ua: 160, fa: -150, at: { A: [72, G - 2.5] } }), F({ th: 74, sh: 10, ua: 162, fa: -150, at: { A: [72, G - 2.5] } })],
 jump: [{ T: 140, th: 78, sh: -24, ua: -50, fa: -40 }, st({ ft: 30, ft2: 30, ua: 165, fa: 172, at: { A: [50, G - 15] } })],
 lunge: [st({ at: { A: [56, G - 2.5] } }), { T: 180, th: 82, sh: 0, th2: -22, sh2: -78, ft2: 20, ua: 2, fa: 2, at: { A: [60, G - 2.5] } }],
 walk: [{ T: 180, th: 82, sh: 0, th2: -22, sh2: -78, ft2: 20, ua: 20, fa: 20, ua2: -20, fa2: -20, at: { A: [64, G - 2.5] } }, { T: 180, th: -22, sh: -78, ft: 20, th2: 82, sh2: 0, ua: -20, fa: -20, ua2: 20, fa2: 20, at: { A2: [64, G - 2.5] } }],
 bulg: [{ T: 178, at: { H: [52, 50] }, iA: [64, G - 2.5], iA2: [20, 63], kd2: 'd', ft2: -100, ua: 2, fa: 2 }, { T: 172, at: { H: [48, 64] }, iA: [64, G - 2.5], iA2: [20, 63], kd2: 'd', ft2: -100, ua: 2, fa: 2 }],
 sideL: [F({ th: 24, sh: 24, ua: 160, fa: -140, at: { A2: [30, G - 2.5] } }), F({ th: 62, sh: 6, th2: -34, sh2: -34, ua: 158, fa: -140, at: { A2: [30, G - 2.5] } })],
 hinge: [st({ ua: 2, fa: 2 }), { T: 96, th: 12, sh: -6, ua: 2, fa: 2 }],
 dead: [{ T: 124, th: 64, sh: -24, ua: 2, fa: 2 }, st({ ua: 2, fa: 2 })],
 swing: [{ T: 112, th: 34, sh: -12, ua: -28, fa: -30 }, st({ ua: 92, fa: 92 })],
 row: [{ T: 158, at: { H: [36, G - 12] }, iA: [70, G - 9], kd: 'u', ft: 170, ua: 100, fa: 92 }, { T: 200, at: { H: [22, G - 12] }, iA: [70, G - 9], kd: 'u', ft: 170, ua: -30, fa: 75 }],
 hinge1: [st({ ua: 2, fa: 2, th2: 10, sh2: 10 }), { T: 94, th: 10, sh: -4, th2: -92, sh2: -90, ft2: 0, ua: 2, fa: 2 }],
 bridge: [{ T: -90, at: { N: [24, 86] }, iA: [70, G - 2.5], kd: 'u', ua: 92, fa: 92, hdA: -92 }, { T: -58, at: { N: [24, 86] }, iA: [70, G - 2.5], kd: 'u', ua: 92, fa: 92, hdA: -80 }],
 bridge1: [{ T: -90, at: { N: [24, 86] }, iA: [70, G - 2.5], kd: 'u', th2: 150, sh2: 150, ft2: 240, ua: 92, fa: 92, hdA: -92 }, { T: -58, at: { N: [24, 86] }, iA: [70, G - 2.5], kd: 'u', th2: 122, sh2: 122, ft2: 212, ua: 92, fa: 92, hdA: -80 }],
 thrust: [{ T: -135, at: { N: [24, 63] }, iA: [72, G - 2.5], kd: 'u', ua: 150, fa: 40, hdA: -150 }, { T: -92, at: { N: [24, 63] }, iA: [72, G - 2.5], kd: 'u', ua: 120, fa: 60, hdA: -110 }],
 push: [hand(plank([14, G - 1], G - 27)), { ...hand(plank([14, G - 1], G - 12), 4), ed: 'b', ed2: 'b' }],
 pushK: [hand(plankK([34, G - 3], G - 27, { sh: -125, ft: -170 })), { ...hand(plankK([34, G - 3], G - 13, { sh: -125, ft: -170 }), 4) }],
 pushF: [hand(plank([12, 73], G - 27)), hand(plank([12, 73], G - 12), 4)],
 pike: [{ T: 26, at: { H: [42, 50] }, iA: [22, G - 7], ft: 40, kd: 'u', iW: [66, G - 2], iW2: [66, G - 2], ed: 'b' }, { T: 46, at: { H: [44, 56] }, iA: [22, G - 7], ft: 40, kd: 'u', iW: [66, G - 2], iW2: [66, G - 2], ed: 'b', hdA: 30 }],
 benchP: [{ T: -90, th: 90, sh: 4, ua: 180, fa: 180, hdA: -90, at: { H: [56, 62] } }, { T: -90, th: 90, sh: 4, ua: 36, fa: 178, hdA: -90, at: { H: [56, 62] } }],
 incl: [{ T: -128, th: 92, sh: 4, ua: 172, fa: 172, hdA: -128, at: { H: [56, 64] } }, { T: -128, th: 92, sh: 4, ua: 30, fa: 166, hdA: -128, at: { H: [56, 64] } }],
 floorP: [{ T: -90, th: 128, sh: 18, ua: 180, fa: 180, hdA: -90, at: { A: [74, G - 2.5] } }, { T: -90, th: 128, sh: 18, ua: 90, fa: 180, hdA: -90, at: { A: [74, G - 2.5] } }],
 ohp: [st({ ua: 30, fa: 170 }), st({ ua: 176, fa: 178 })],
 barDips: [{ T: 178, th: 4, sh: -84, at: { H: [48, 45] }, iW: [48, 48], iW2: [48, 48], ed: 'b', ed2: 'b' }, { T: 172, th: 4, sh: -84, at: { H: [47, 58] }, iW: [48, 48], iW2: [48, 48], ed: 'b', ed2: 'b' }],
 pullup: [{ T: 180, th: 6, sh: -70, at: { H: [48, 52] }, iW: [48, 3], iW2: [48, 3], ed: 'd', ed2: 'd' }, { T: 178, th: 6, sh: -70, at: { H: [48, 36] }, iW: [48, 3], iW2: [48, 3], ed: 'd', ed2: 'd', hdA: 190 }],
 pullover: [st({ ua: 160, fa: 160 }), st({ ua: 18, fa: 18 })],
 ohpM: [{ T: 180, th: 90, sh: 4, ua: 30, fa: 170, at: { H: [44, 64] } }, { T: 180, th: 90, sh: 4, ua: 176, fa: 178, at: { H: [44, 64] } }],
 pecdeck: [{ T: 180, th: 90, sh: 4, ua: 20, fa: 176, at: { H: [44, 64] } }, { T: 180, th: 90, sh: 4, ua: 92, fa: 178, at: { H: [44, 64] } }],
 flyB: [{ T: -90, th: 90, sh: 4, ua: 180, fa: 180, hdA: -90, at: { H: [56, 62] } }, { T: -90, th: 90, sh: 4, ua: 138, fa: 150, hdA: -90, at: { H: [56, 62] } }],
 skull: [{ T: -90, th: 90, sh: 4, ua: 180, fa: 180, hdA: -90, at: { H: [56, 62] } }, { T: -90, th: 90, sh: 4, ua: 180, fa: 250, hdA: -90, at: { H: [56, 62] } }],
 hack: [st({ ua: 30, fa: 150 }), { T: 150, th: 70, sh: -20, ua: 30, fa: 150 }],
 legcurlS: [{ T: 176, th: 90, sh: 84, ua: 10, fa: 60, at: { H: [40, 64] } }, { T: 176, th: 90, sh: -4, ua: 10, fa: 60, at: { H: [40, 64] } }],
 cableCrunch: [{ T: 172, th: 0, sh: -90, ua: 150, fa: 40, at: { H: [50, 70] } }, { T: 112, th: 0, sh: -90, ua: 120, fa: 30, hdA: 100, at: { H: [50, 70] } }],
 legRaise: [{ T: -90, at: { H: [24, 86] }, th: 100, sh: 100, ua: 92, fa: 92, hdA: -92 }, { T: -90, at: { H: [24, 86] }, th: 168, sh: 168, ua: 92, fa: 92, hdA: -92 }],
 frontR: [st({ ua: 4, fa: 4 }), st({ ua: 92, fa: 92 })],
 lat: [F({ ua: 10, fa: 8 }), F({ ua: 86, fa: 92 })],
 fly: [F({ ua: 100, fa: 100 }), F({ ua: 34, fa: -38 })],
 triRope: [st({ ua: 4, fa: 160 }), st({ ua: 4, fa: 4 })],
 triOH: [st({ ua: 176, fa: 12 }), st({ ua: 176, fa: 178 })],
 dips: [{ T: 176, at: { H: [36, 56] }, iA: [74, G - 2.5], kd: 'u', iW: [29, 63], iW2: [29, 63], ed: 'b' }, { T: 172, at: { H: [37, 70] }, iA: [74, G - 2.5], kd: 'u', iW: [29, 63], iW2: [29, 63], ed: 'b' }],
 pulldown: [{ T: 176, th: 90, sh: 4, ua: 174, fa: 178, at: { H: [44, 64] } }, { T: 170, th: 90, sh: 4, ua: 24, fa: 168, at: { H: [44, 64] } }],
 seatRow: [{ T: 176, at: { H: [34, 82] }, iA: [70, 74], kd: 'u', ft: 170, ua: 90, fa: 90 }, { T: 186, at: { H: [34, 82] }, iA: [70, 74], kd: 'u', ft: 170, ua: -50, fa: 90 }],
 rowDb: [{ T: 100, th: 14, sh: -8, ua: 2, fa: 2, ua2: 30, fa2: 10 }, { T: 100, th: 14, sh: -8, ua: -138, fa: 2, ua2: 30, fa2: 10 }],
 rowBar: [{ T: 112, th: 16, sh: -8, ua: 4, fa: 4 }, { T: 112, th: 16, sh: -8, ua: -128, fa: 6 }],
 invRow: [{ T: 103, th: -77, sh: -77, ft: 180, at: { H: [51, 79.4] }, iW: [74, 51], iW2: [74, 51], ed: 'd' }, { T: 118, th: -62, sh: -62, ft: 180, at: { H: [47.5, 70] }, iW: [74, 51], iW2: [74, 51], ed: 'd', hdA: 110 }],
 face: [st({ ua: 88, fa: 88 }), st({ ua: -112, fa: 176 })],
 rear: [{ T: 102, th: 14, sh: -8, ua: 4, fa: 4 }, { T: 102, th: 14, sh: -8, ua: -86, fa: -80 }],
 ytw: [{ T: 90, th: -90, sh: -90, ft: 180, ua: 102, fa: 102, hdA: 90, at: { T: [12, G - 3] } }, { T: 90, th: -90, sh: -90, ft: 180, ua: 126, fa: 128, hdA: 104, at: { T: [12, G - 3] } }],
 superman: [{ T: 90, th: -90, sh: -90, ft: 180, ua: 92, fa: 92, hdA: 90, at: { H: [46, G - 4] } }, { T: 100, th: -100, sh: -102, ft: 170, ua: 112, fa: 114, hdA: 108, at: { H: [46, G - 4] } }],
 curl: [st({ ua: 2, fa: 2 }), st({ ua: 4, fa: 164 })],
 isoCurl: [st({ ua: 4, fa: 96, th: 50, sh: 0 }), st({ ua: 4, fa: 98, th: 50, sh: 0 })],
 legpress: [{ T: -130, at: { H: [30, 80] }, iA: [58, 50], kd: 'u', ft: 135, ua: 40, fa: 80, hdA: -140 }, { T: -130, at: { H: [30, 80] }, iA: [68, 40], kd: 'u', ft: 135, ua: 40, fa: 80, hdA: -140 }],
 legcurl: [{ T: 90, th: -90, sh: -90, ft: 180, ua: 20, fa: 96, hdA: 96, at: { H: [44, 68] } }, { T: 90, th: -90, sh: -176, ft: -86, ua: 20, fa: 96, hdA: 96, at: { H: [44, 68] } }],
 legext: [{ T: 176, th: 90, sh: 6, ua: 10, fa: 60, at: { H: [40, 64] } }, { T: 176, th: 90, sh: 84, ua: 10, fa: 60, at: { H: [40, 64] } }],
 calf: [st({ at: { T: [56, 80] }, ft: 90 }), st({ at: { T: [56, 80] }, ft: 40 })],
 step: [{ T: 176, at: { H: [48, 52] }, iA: [60, 71.5], iA2: [44, G - 2.5], ua: 6, fa: 6 }, { T: 180, at: { H: [58, 33] }, iA: [60, 71.5], iA2: [68, 52], kd2: 'f', ft2: 120, ua: 6, fa: 6 }],
 wall: [{ T: 180, th: 90, sh: 0, ua: 4, fa: 60, at: { H: [26, 66] } }, { T: 180, th: 90, sh: 0, ua: 4, fa: 62, at: { H: [26, 66.4] } }],
 plank: [plank([14, G - 1], G - 17, { ua: 0, fa: 90 }), plank([14, G - 1], G - 16.4, { ua: 0, fa: 90 })],
 sidePlank: [plank([14, G - 1], G - 17, { ua: 0, fa: 90, ua2: 180, fa2: 180 }), plank([14, G - 1], G - 17, { ua: 0, fa: 90, ua2: 150, fa2: 150 })],
 climb: [hand(plank([14, G - 1], G - 27, { th2: undefined })), { ...hand(plank([14, G - 1], G - 27)), iA: [44, 80], kd: 'd', ft: 40 }],
 crunch: [{ T: -90, at: { H: [52, 85] }, iA: [74, G - 2.5], kd: 'u', ua: 88, fa: 88, hdA: -92 }, { T: -114, at: { H: [52, 85] }, iA: [74, G - 2.5], kd: 'u', ua: 100, fa: 100, hdA: -122 }],
 donkey: [{ T: 92, at: { H: [40, 69.5] }, th: 0, sh: -90, ft: -90, iW: [64, G - 2], iW2: [64, G - 2] }, { T: 94, at: { H: [40, 69.5] }, th: -92, sh: 178, ft: 268, th2: 0, sh2: -90, ft2: -90, iW: [64, G - 2], iW2: [64, G - 2] }],
 kickC: [st({ T: 168, ua: 60, fa: 70 }), st({ T: 160, th: -48, sh: -60, th2: 0, sh2: 0, ua: 60, fa: 70, at: { A2: [50, G - 2.5] } })],
 hydrant: [{ front: true, T: 180, L: { tr: 0.42, sh: 0.25, sh2: 0.25, ua: 1, fa: 1 }, th: 0, sh: 0, ft: 90, th2: 0, sh2: 0, ft2: -90, ua: 0, fa: 0, at: { K2: [44, G - 3] } }, { front: true, T: 180, L: { tr: 0.42, sh: 0.25, sh2: 0.25 }, th: 76, sh: 0, ft: 90, th2: 0, sh2: 0, ft2: -90, ua: 0, fa: 0, at: { K2: [44, G - 3] } }],
 clam: [{ T: -90, th: 60, sh: -60, ft: 0, th2: 60, sh2: -60, ft2: 0, ua: -150, fa: 40, hdA: -100, at: { H: [52, 84] } }, { T: -90, th: 60, sh: -60, ft: 0, th2: 120, sh2: -30, ft2: 0, ua: -150, fa: 40, hdA: -100, at: { H: [52, 84] } }],
 abdM: [F({ L: { th: 0.45, th2: 0.45 }, th: 20, sh: 2, ua: 20, fa: 40, at: { H: [50, 58] } }), F({ L: { th: 0.45, th2: 0.45 }, th: 70, sh: 4, ua: 20, fa: 40, at: { H: [50, 58] } })],
 abdS: [F({ th: 4, sh: 4, ua: 30, fa: 40, at: { A2: [44, G - 2.5] } }), F({ th: 38, sh: 38, ua: 30, fa: 40, at: { A2: [44, G - 2.5] } })],
 /* Étirements : A = position de départ, B = on va doucement dans l'étirement */
 etPec: [st({ ua: -70, fa: -70, ua2: 4, fa2: 4, at: { A: [52, G - 2.5] } }), st({ T: 182, ua: -92, fa: -92, ua2: 4, fa2: 4, at: { A: [52, G - 2.5] } })],
 etBic: [st({ ua: -48, fa: -48, ua2: 4, fa2: 4, at: { A: [52, G - 2.5] } }), st({ T: 182, ua: -62, fa: -62, ua2: 4, fa2: 4, at: { A: [52, G - 2.5] } })],
 etCroise: [F({ ua: -70, fa: -80, ua2: -10, fa2: 40 }), F({ ua: -88, fa: -92, ua2: -16, fa2: 78 })],
 etTri: [F({ ua: 168, fa: 30, ua2: 150, fa2: 110 }), F({ ua: 176, fa: -14, ua2: 156, fa2: 118 })],
 etEnfant: [{ T: 128, th: 58, sh: -90, ft: -90, ua: 160, fa: 160, hdA: 124, at: { H: [43, G - 13] } }, { T: 84, th: 58, sh: -90, ft: -90, ua: 94, fa: 94, hdA: 84, at: { H: [43, G - 13] } }],
 etDos: [st({ ua: -12, fa: -8 }), st({ T: 184, ua: -38, fa: -30, hdA: 192 })],
 etRond: [st({ ua: 90, fa: 90 }), st({ T: 164, th: 18, sh: -6, ua: 92, fa: 92, hdA: 140 })],
 etCote: [F({ ua: 172, fa: 176, ua2: 10, fa2: 10 }), F({ T: 164, ua: 150, fa: 136, ua2: 20, fa2: 20 })],
 etQuad: [st({ th: 2, sh: -150, ft: -60, ua: -14, fa: -14, th2: 0, sh2: 0, at: { A2: [50, G - 2.5] } }), st({ th: -6, sh: -172, ft: -82, ua: -22, fa: -30, th2: 0, sh2: 0, at: { A2: [50, G - 2.5] } })],
 etIschio: [{ T: 176, th: 30, sh: 30, ft: 150, th2: -4, sh2: -20, ua: 20, fa: 20, at: { A2: [40, G - 2.5] } }, { T: 126, th: 30, sh: 30, ft: 150, th2: -4, sh2: -24, ua: 60, fa: 64, at: { A2: [40, G - 2.5] } }],
 etFess: [{ T: -90, th: 160, sh: 100, ft: 190, th2: 90, sh2: 90, ft2: 180, ua: 160, fa: 130, hdA: -92, at: { H: [52, 85] } }, { T: -90, th: -150, sh: 110, ft: 200, th2: 90, sh2: 90, ft2: 180, ua: 150, fa: 110, hdA: -100, at: { H: [52, 85] } }],
 etMollet: [{ T: 170, th: 30, sh: 4, th2: -24, sh2: -24, ft2: 66, ua: 90, fa: 96, at: { A2: [28, G - 2.5] } }, { T: 150, th: 44, sh: 10, th2: -32, sh2: -32, ft2: 58, ua: 70, fa: 80, at: { A2: [24, G - 2.5] } }],
 etCobra: [{ T: 94, th: -90, sh: -90, ft: 180, ua: 160, fa: 90, hdA: 96, at: { H: [46, G - 4] } }, { T: 124, th: -90, sh: -90, ft: 180, ua: 6, fa: 6, hdA: 134, at: { H: [46, G - 4] } }],
 etFente: [{ T: 180, th: 62, sh: 0, th2: -40, sh2: -90, ft2: -90, ua: 30, fa: 70, at: { A: [64, G - 2.5] } }, { T: 186, th: 76, sh: 6, th2: -56, sh2: -90, ft2: -90, ua: 30, fa: 70, at: { A: [68, G - 2.5] } }]
};
/* nom de l'exercice → [position, accessoires] */
const pull = (x, y, b) => P.cable(x, y, b);
const MAP = {
 'Développé couché': ['benchP', [bench(22, 64, 48), P.bar()]], 'Développé couché haltères': ['benchP', [bench(22, 64, 48), P.db()]], 'Développé couché haltères au sol': ['floorP', [P.db()]],
 'Développé incliné haltères': ['incl', [P.static([{ t: 'l', a: [26, 44], b: [52, 66], w: 5, c: 'eq' }, R(46, 64, 22, 5), R(50, 69, 2.4, G - 69), R(62, 69, 2.4, G - 69)]), P.db()]],
 'Développé militaire haltères': ['ohp', [P.db()]], 'Développé militaire barre': ['ohp', [P.bar()]],
 'Écarté poulie': ['fly', [P.cable2(94, 18, 6, 18)]], 'Élévations latérales': ['lat', [P.db()]],
 'Extension triceps corde': ['triRope', [pull(66, 4)]], 'Extension triceps haltère': ['triOH', [P.db()]], 'Dips sur chaise': ['dips', [box(8, 66, 22)]],
 'Pompes': ['push', []], 'Pompes sur les genoux': ['pushK', []], 'Pompes pieds surélevés': ['pushF', [box(2, 72, 20)]], 'Pompes piquées (pike)': ['pike', []],
 'Tirage vertical': ['pulldown', [bench(30, 64, 26), P.static([{ t: 'l', a: [38, 4], b: [58, 4], w: 3, c: 'eq' }]), pull(48, 4)]], 'Tirage vertical prise serrée': ['pulldown', [bench(30, 64, 26), pull(48, 4)]],
 'Tirage élastique': ['pulldown', [bench(30, 64, 26), pull(50, 2, 1)]], 'Rowing assis poulie': ['seatRow', [P.static([R(20, 87, 42, 4.5), R(76, 62, 4, G - 62), R(70, 70, 3, 10)]), pull(78, 72)]],
 'Rowing haltère': ['rowDb', [bench(56, 64, 34), P.db()]], 'Rowing barre': ['rowBar', [P.bar()]], 'Rowing inversé sous une table': ['invRow', [P.static([R(40, 46, 56, 4), R(88, 50, 3, G - 50)])]],
 'Face pull': ['face', [pull(92, 26)]], 'Oiseau haltères': ['rear', [P.db()]], 'Y-T-W au sol': ['ytw', []], 'Superman': ['superman', []],
 'Curl biceps haltères': ['curl', [P.db()]], 'Curl marteau': ['curl', [P.dbv()]], 'Curl serviette (isométrique)': ['isoCurl', [P.towel()]],
 'Squat': ['squat', []], 'Squat barre': ['squatBar', [P.bar()]], 'Squat gobelet': ['goblet', [P.db()]], 'Squat sumo haltère': ['sumo', [P.dbMid()]], 'Squat sumo pulsé': ['pulse', []], 'Squat sauté': ['jump', []],
 'Presse à cuisses': ['legpress', [P.static([{ t: 'l', a: [14, 66], b: [36, 86], w: 5, c: 'eq' }, R(30, 84, 14, G - 84)]), P.sled()]], 'Presse à cuisses unilatérale': ['legpress', [P.static([{ t: 'l', a: [14, 66], b: [36, 86], w: 5, c: 'eq' }, R(30, 84, 14, G - 84)]), P.sled()]],
 'Soulevé de terre roumain': ['hinge', [P.bar()]], 'Soulevé de terre roumain haltères': ['hinge', [P.db()]], 'Soulevé de terre roumain une jambe': ['hinge1', [P.db()]],
 'Leg curl': ['legcurl', [bench(20, 70, 52)]], 'Leg extension': ['legext', [P.static([R(26, 66, 30, 5), R(30, 71, 3, G - 71), { t: 'l', a: [26, 66], b: [24, 40], w: 5, c: 'eq' }])]],
 'Mollets debout': ['calf', [box(44, 82, 28)]], 'Mollets une jambe': ['calf', [box(44, 82, 28)]],
 'Fentes haltères': ['lunge', [P.db()]], 'Fentes arrière': ['lunge', []], 'Fentes arrière haltères': ['lunge', [P.db()]], 'Fentes marchées': ['walk', []], 'Fentes marchées haltères': ['walk', [P.db()]], 'Fentes latérales': ['sideL', []],
 'Fentes bulgares': ['bulg', [bench(6, 66, 28), P.db()]], 'Fentes bulgares (chaise)': ['bulg', [box(8, 66, 26)]], 'Step-up haltères': ['step', [box(48, 74, 30), P.db()]], 'Step-up sur chaise': ['step', [box(48, 74, 30)]],
 'Hip thrust': ['thrust', [bench(0, 62, 26), P.hipBar()]], 'Hip thrust haltère': ['thrust', [bench(0, 62, 26), P.hipDb()]], 'Pont fessier': ['bridge', []], 'Pont fessier élastique': ['bridge', [P.kneeBand()]], 'Pont fessier une jambe': ['bridge1', []],
 'Kickback fessier poulie': ['kickC', [P.ankleCable(30, 86)]], 'Kickback élastique': ['kickC', [P.ankleCable(30, 86, 1)]], 'Donkey kick': ['donkey', []], 'Donkey kick élastique': ['donkey', [P.static([]), { mid: [(J, o) => o.push({ t: 'l', a: J.W, b: J.A, w: 1.4, c: 'bd' })] }]], 'Fire hydrant': ['hydrant', []],
 'Clamshell': ['clam', []], 'Clamshell élastique': ['clam', [P.kneeBand()]], 'Abduction machine': ['abdM', [P.static([R(36, 58, 28, 6), R(48, 64, 4, G - 64)])]], 'Abduction élastique': ['abdS', [P.ankleBand()]], 'Chaise contre le mur': ['wall', [wallP(17)]],
 'Soulevé de terre': ['dead', [P.bar()]], 'Kettlebell swing': ['swing', [P.db()]], 'Burpees': ['jump', []], 'Vélo ou rameur': ['row', [P.static([R(8, G - 9, 72, 3)])]], 'Port de charges (marche avec haltères)': ['walk', [P.db()]],
 'Curl pupitre': ['curl', [P.bar()]], 'Curl poulie': ['curl', [pull(40, 86)]], 'Curl incliné haltères': ['curl', [P.db()]], 'Développé couché prise serrée': ['benchP', [bench(22, 64, 48), P.bar()]],
 'Élévations frontales': ['frontR', [P.db()]],
 'Dips': ['barDips', [P.static([R(41, 48, 14, 3), R(46, 51, 3, G - 51)])]], 'Tractions': ['pullup', [P.static([R(26, 0, 44, 3.5), R(27, 3, 2.6, 14), R(66, 3, 2.6, 14)])]], 'Tractions assistées': ['pullup', [P.static([R(26, 0, 44, 3.5), R(27, 3, 2.6, 14), R(66, 3, 2.6, 14)]), P.static([{ t: 'l', a: [48, 70], b: [48, 66], w: 6, c: 'eq' }])]],
 'Pull-over poulie': ['pullover', [pull(74, 4)]], 'Développé épaules machine': ['ohpM', [P.static([R(36, 64, 22, 5), R(40, 69, 2.4, G - 69), R(52, 69, 2.4, G - 69), R(32, 28, 3.5, 40)])]], 'Développé assis machine': ['pecdeck', [P.static([R(36, 64, 22, 5), R(40, 69, 2.4, G - 69), R(52, 69, 2.4, G - 69), R(32, 28, 3.5, 40)])]], 'Pec deck (butterfly)': ['pecdeck', [P.static([R(36, 64, 22, 5), R(40, 69, 2.4, G - 69), R(52, 69, 2.4, G - 69), R(32, 28, 3.5, 40)])]],
 'Écarté haltères': ['flyB', [bench(22, 64, 48), P.db()]], 'Barre au front': ['skull', [bench(22, 64, 48), P.bar()]], 'Extension triceps barre poulie': ['triRope', [pull(66, 4)]],
 'Hack squat': ['hack', [P.static([{ t: 'l', a: [34, 16], b: [46, 82], w: 5, c: 'eq' }])]], 'Leg curl assis': ['legcurlS', [P.static([R(26, 66, 30, 5), R(30, 71, 3, G - 71), { t: 'l', a: [26, 66], b: [24, 40], w: 5, c: 'eq' }])]],
 'Élévations latérales poulie': ['lat', [P.cable2(36, 88, 84, 88)]], 'Crunch poulie': ['cableCrunch', [pull(56, 4)]], 'Relevé de jambes': ['legRaise', []],
 'Développé incliné barre': ['incl', [P.static([{ t: 'l', a: [26, 44], b: [52, 66], w: 5, c: 'eq' }, R(46, 64, 22, 5), R(50, 69, 2.4, G - 69), R(62, 69, 2.4, G - 69)]), P.bar()]], 'Développé Arnold': ['ohp', [P.db()]],
 'Rowing deux haltères buste penché': ['rowBar', [P.db()]], 'Curl barre': ['curl', [P.bar()]], 'Pompes diamant': ['push', []], 'Pompes larges': ['push', []], 'Fentes avant': ['lunge', []], 'Squat pause': ['squat', []], 'Squat au poids du corps': ['squat', []],
 /* Étirements (etirements.js) */
 'Pecs contre le mur': ['etPec', [wallP(22)]], 'Biceps contre le mur': ['etBic', [wallP(28)]], 'Bras croisé devant toi': ['etCroise', []], 'Coude vers le ciel': ['etTri', []],
 'Bras loin devant, au sol': ['etEnfant', []], 'Mains derrière le dos': ['etDos', []], 'Dos rond, bras devant': ['etRond', []], 'Bras au-dessus, penche sur le côté': ['etCote', []],
 'Talon vers la fesse': ['etQuad', []], 'Jambe tendue, buste penché': ['etIschio', []], 'Genou vers la poitrine': ['etFess', []], 'Mollet contre le mur': ['etMollet', [wallP(86)]],
 'Cobra': ['etCobra', []], 'Fente basse, bassin en avant': ['etFente', []],
 'Gainage épaules touchées': ['plank', []], 'Gainage': ['plank', []], 'Gainage latéral': ['sidePlank', []], 'Mountain climbers': ['climb', []], 'Crunch': ['crunch', []]
};
// Démonstration d'exercice = animation utile : on anime sauf si l'utilisateur coupe les animations dans Réglages.
const reduce = () => { try { return document.documentElement.classList.contains('no-motion') || JSON.parse(localStorage.getItem('tf_prefs') || '{}').motion === 'off'; } catch (e) { return false; } };
const N = 10, ease = t => t < .5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
const r1 = x => Math.round(x * 10) / 10;
function frames(name, anim) {
 const m = MAP[name]; if (!m) return null;
 const [A, B] = X[m[0]], props = merge({}, ...m[1]); props.hl = hlOf(name);
 const ts = anim ? [...Array(N + 1).keys()].map(i => ease(i / N)) : [0];
 const seq = anim ? [...ts, ...ts.slice(1, -1).reverse()] : ts;
 return { A, seq: seq.map(t => { const p = mix(A, B, t); return draw(p, joints(p), props); }) };
}
function svg(name, size = 96, anim = true) {
 const fr = frames(name, anim && !reduce()); if (!fr) return '';
 const { seq } = fr, n = seq.length, dur = 2.6;
 const pts = seq.flatMap(f => f.flatMap(s => s.t === 'l' ? [s.a, s.b] : s.t === 'c' ? [[s.c[0] - s.r, s.c[1] - s.r], [s.c[0] + s.r, s.c[1] + s.r]] : [[s.x, s.y], [s.x + s.w, s.y + s.h]]));
 const xs = pts.map(q => q[0]), ys = pts.map(q => q[1]);
 let x0 = Math.min(...xs) - 5, x1 = Math.max(...xs) + 5, y0 = Math.min(...ys) - 5, y1 = Math.max(...ys, G) + 4;
 const W = x1 - x0, H = y1 - y0, S = Math.max(W, H, 70), vx = x0 - (S - W) / 2, vy = y0 - (S - H) / 2;
 const an = (attr, vals) => { const u = vals.map(r1); return u.every(x => x === u[0]) ? '' : `<animate attributeName="${attr}" values="${u.join(';')}" dur="${dur}s" repeatCount="indefinite"/>`; };
 let g = `<ellipse cx="${r1((Math.min(...xs) + Math.max(...xs)) / 2)}" cy="${G + 1}" rx="${r1(Math.max(...xs) - Math.min(...xs)) / 2 + 4}" ry="2.2" class="sh"/><path d="M${r1(vx + 2)} ${G + 1}H${r1(vx + S - 2)}" class="fl"/>`;
 seq[0].forEach((s, i) => {
  const at = k => seq.map(f => f[i][k]);
  if (s.t === 'r') g += `<rect x="${r1(s.x)}" y="${r1(s.y)}" width="${r1(s.w)}" height="${r1(s.h)}" rx="1.5" class="fp"/>`;
  else if (s.t === 'c') g += `<circle cx="${r1(s.c[0])}" cy="${r1(s.c[1])}" r="${s.r}" class="${s.c2}">${an('cx', at('c').map(c => c[0]))}${an('cy', at('c').map(c => c[1]))}</circle>`;
  else g += `<line x1="${r1(s.a[0])}" y1="${r1(s.a[1])}" x2="${r1(s.b[0])}" y2="${r1(s.b[1])}" stroke-width="${s.w}" class="${s.c}">${an('x1', at('a').map(c => c[0]))}${an('y1', at('a').map(c => c[1]))}${an('x2', at('b').map(c => c[0]))}${an('y2', at('b').map(c => c[1]))}</line>`;
 });
 return `<svg class="fig" width="${size}" height="${size}" viewBox="${r1(vx)} ${r1(vy)} ${r1(S)} ${r1(S)}" aria-hidden="true">${g}</svg>`;
}
/* Animations 3D maison (dossier anims/, rendues avec Blender) : <fichier>-c/-s.avif en boucle (clair/sombre), -c/-s.webp image fixe, -t.webp vignette.
   Un exercice absent de cette liste garde son pictogramme. */
const A3 = {
  'Lever de chaise': 'lever-chaise', 'Pompes contre un mur': 'pompes-mur', 'Équilibre sur une jambe': 'equilibre-jambe', 'Marche talon-pointe': 'marche-talon-pointe', 'Montée sur la pointe des pieds': 'mollets', 'Rowing avec bouteilles': 'rowing-deux-halteres',
 'Ergomètre à ski': 'ski-ergometre', 'Poussée de traîneau': 'traineau-poussee', 'Tirage de traîneau': 'traineau-tirage', 'Burpees sautés en avant': 'burpees-sautes', 'Lancer de balle au mur': 'lancer-balle-mur', 'Thruster haltères': 'thruster-halteres', 'Fentes marchées avec sac': 'fentes-sac',
 'Développé couché': 'developpe-couche', 'Squat': 'squat-barre', 'Squat barre': 'squat-barre', 'Squat pause': 'squat-barre', 'Curl biceps haltères': 'curl-halteres', 'Tirage vertical': 'tirage-vertical', 'Élévations latérales': 'elevations-laterales', 'Gainage': 'gainage', 'Soulevé de terre roumain': 'souleve-roumain-barre', 'Développé militaire haltères': 'militaire-halteres', 'Rowing haltère': 'rowing-haltere', 'Presse à cuisses': 'presse',
 'Développé couché haltères': 'developpe-halteres', 'Développé couché haltères au sol': 'developpe-sol', 'Développé incliné haltères': 'incline-halteres', 'Développé incliné barre': 'incline-barre', 'Écarté haltères': 'ecarte-halteres', 'Barre au front': 'barre-au-front', 'Développé couché prise serrée': 'couche-serre', 'Développé militaire barre': 'militaire-barre', 'Développé Arnold': 'arnold', 'Élévations frontales': 'elevations-frontales', 'Élévations latérales poulie': 'laterales-poulie', 'Curl marteau': 'curl-marteau', 'Curl barre': 'curl-barre', 'Curl poulie': 'curl-poulie', 'Curl incliné haltères': 'curl-incline', 'Curl pupitre': 'curl-pupitre', 'Extension triceps corde': 'triceps-corde', 'Extension triceps barre poulie': 'triceps-barre', 'Extension triceps haltère': 'triceps-haltere', 'Écarté poulie': 'ecarte-poulie',
 'Tirage vertical prise serrée': 'tirage-serre', 'Rowing assis poulie': 'rowing-assis', 'Rowing deux haltères buste penché': 'rowing-deux-halteres', 'Face pull': 'face-pull', 'Oiseau haltères': 'oiseau', 'Pull-over poulie': 'pull-over', 'Tractions': 'tractions', 'Tractions assistées': 'tractions-assistees', 'Tirage élastique': 'tirage-elastique', 'Dips': 'dips', 'Développé épaules machine': 'epaules-machine', 'Développé assis machine': 'pecs-machine', 'Pec deck (butterfly)': 'pec-deck', 'Rowing barre': 'rowing-barre',
 'Pompes': 'pompes', 'Pompes sur les genoux': 'pompes-genoux', 'Pompes pieds surélevés': 'pompes-pieds-hauts', 'Pompes diamant': 'pompes-diamant', 'Pompes larges': 'pompes-larges', 'Pompes piquées (pike)': 'pompes-piquees', 'Dips sur chaise': 'dips-chaise', 'Rowing inversé sous une table': 'rowing-table', 'Superman': 'superman', 'Y-T-W au sol': 'ytw', 'Curl serviette (isométrique)': 'curl-serviette', 'Crunch': 'crunch', 'Gainage latéral': 'gainage-lateral', 'Mountain climbers': 'mountain-climbers', 'Gainage épaules touchées': 'gainage-epaules', 'Relevé de jambes': 'releve-jambes', 'Chaise contre le mur': 'chaise-mur', 'Burpees': 'burpees',
 'Squat au poids du corps': 'squat', 'Squat gobelet': 'squat-gobelet', 'Squat sumo haltère': 'squat-sumo', 'Squat sumo pulsé': 'squat-pulse', 'Squat sauté': 'squat-saute', 'Presse à cuisses unilatérale': 'presse-une-jambe', 'Soulevé de terre roumain haltères': 'souleve-roumain-halteres', 'Soulevé de terre roumain une jambe': 'souleve-une-jambe', 'Soulevé de terre': 'souleve-de-terre', 'Kettlebell swing': 'swing', 'Leg curl': 'leg-curl', 'Leg extension': 'leg-extension', 'Leg curl assis': 'leg-curl-assis', 'Hack squat': 'hack-squat', 'Fentes haltères': 'fentes-halteres', 'Fentes avant': 'fentes-avant', 'Fentes arrière': 'fentes-arriere', 'Fentes arrière haltères': 'fentes-arriere-halteres', 'Fentes marchées haltères': 'fentes-marchees-halteres', 'Fentes marchées': 'fentes-marchees', 'Fentes latérales': 'fente-laterale', 'Fentes bulgares': 'squat-bulgare', 'Fentes bulgares (chaise)': 'squat-bulgare-chaise', 'Step-up haltères': 'montees-banc', 'Step-up sur chaise': 'montees-chaise', 'Mollets debout': 'mollets', 'Mollets une jambe': 'mollets-une-jambe',
 'Hip thrust': 'hip-thrust', 'Hip thrust haltère': 'hip-thrust-haltere', 'Pont fessier': 'pont-fessier', 'Pont fessier élastique': 'pont-elastique', 'Pont fessier une jambe': 'pont-une-jambe', 'Kickback fessier poulie': 'kickback-poulie', 'Kickback élastique': 'kickback-elastique', 'Donkey kick': 'donkey-kick', 'Donkey kick élastique': 'donkey-kick-elastique', 'Fire hydrant': 'fire-hydrant', 'Clamshell': 'clamshell', 'Clamshell élastique': 'clamshell-elastique', 'Abduction machine': 'abduction-machine', 'Abduction élastique': 'abduction-elastique', 'Crunch poulie': 'crunch-poulie', 'Port de charges (marche avec haltères)': 'port-de-charges',
 'Pecs contre le mur': 'et-pecs-mur', 'Biceps contre le mur': 'et-biceps-mur', 'Bras croisé devant toi': 'et-bras-croise', 'Coude vers le ciel': 'et-coude-ciel', 'Bras loin devant, au sol': 'et-enfant', 'Mains derrière le dos': 'et-mains-dos', 'Dos rond, bras devant': 'et-dos-rond', 'Bras au-dessus, penche sur le côté': 'et-cote', 'Talon vers la fesse': 'et-quadriceps', 'Jambe tendue, buste penché': 'et-ischios', 'Genou vers la poitrine': 'et-genou-poitrine', 'Mollet contre le mur': 'et-mollet-mur', 'Cobra': 'et-cobra', 'Fente basse, bassin en avant': 'et-fente-basse',
 'Tapis en marche inclinée': 'marche-inclinee', 'Marche rapide ou course': 'marche-rapide', 'Course à pied': 'course', 'Vélo': 'velo', 'Vélo ou rameur': 'velo', 'Rameur': 'rameur', 'Elliptique': 'elliptique', 'Escalier (stairmaster)': 'escalier',
 'Développé décliné': 'developpe-decline', 'Shrug (haussement d’épaules)': 'shrug', 'Rowing menton': 'rowing-menton', 'Pull-over': 'pull-over-haltere', 'Russian twist': 'russian-twist', 'Développé militaire': 'militaire-barre', 'Développé incliné': 'incline-barre', 'Fentes': 'fentes-avant', 'Curl biceps': 'curl-halteres', 'Extension triceps': 'triceps-corde',
 'Squat avant': 'squat-avant', 'Kickback triceps haltères': 'kickback-triceps', 'Tractions supination': 'tractions-supination', 'Soulevé de terre sumo': 'souleve-sumo', 'Good morning': 'good-morning', 'Curl inversé barre': 'curl-inverse', 'Curl concentré': 'curl-concentre', 'Mollets assis': 'mollets-assis', 'Adducteurs machine': 'adducteurs-machine', 'Extension lombaire au banc': 'extension-lombaire', 'Relevé de genoux suspendu': 'genoux-suspendu', 'Pallof press': 'pallof-press', 'Bûcheron à la poulie': 'bucheron-poulie', 'Écarté poulie basse': 'ecarte-poulie-basse', 'Rotation externe élastique': 'rotation-externe', 'Pull-apart élastique': 'ecartement-elastique', 'Rowing élastique assis': 'rowing-elastique', 'Crunch vélo': 'crunch-velo', 'Crunch inversé': 'crunch-inverse', 'Crunch jambes levées': 'crunch-jambes-levees', 'Battements de jambes': 'battements-jambes', 'Hollow (gainage sur le dos)': 'hollow', 'Gainage pieds écartés (plank jack)': 'gainage-pieds-ecartes', 'Roue abdominale': 'roue-abdos', 'Hip thrust une jambe': 'hip-thrust-une-jambe', 'Fentes croisées': 'fente-croisee', 'Jumping jacks': 'jumping-jacks', 'Montées de genoux': 'montees-genoux', 'Corde à sauter': 'corde-a-sauter', 'Dead bug': 'dead-bug', 'Bird dog': 'bird-dog', 'Chat-vache': 'chat-vache', 'Nage au sol': 'nage-au-sol', 'Genou-coude debout': 'genou-coude', 'Talons-fesses': 'talons-fesses', 'Jumping jacks sans saut': 'jacks-sans-saut', 'Patineur': 'patineur', 'Boxe dans le vide': 'boxe', 'Abduction allongé sur le côté': 'abduction-allonge',
 'Curl élastique': 'curl-elastique', 'Développé militaire élastique': 'militaire-elastique', 'Élévations latérales élastique': 'laterales-elastique', 'Soulevé de terre roumain élastique': 'souleve-roumain-elastique', 'Push press barre': 'push-press', 'Pont fessier grenouille': 'pont-grenouille', 'Sit-up': 'sit-up', 'V-up (portefeuille)': 'v-up', 'Gainage latéral jambe levée': 'gainage-lateral-jambe', 'Fentes sautées': 'fentes-sautees', 'Squat une jambe (pistol)': 'squat-une-jambe', 'Saut sur caisse': 'saut-caisse', 'Planche inversée': 'planche-inversee', 'Ciseaux de jambes': 'ciseaux-jambes', 'Gainage ours (à quatre pattes)': 'gainage-ours'
};
const A3V = 6;
// un nom tapé à la main (sans accent, sans majuscule) retrouve aussi son animation
const nrm = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
const A3N = Object.fromEntries(Object.entries(A3).map(([k, v]) => [nrm(k), v]));
// autres noms courants du même mouvement (exercices ajoutés à la main ou anciens carnets)
const A3S = { 'developpe couche barre': 'developpe-couche', 'bench press': 'developpe-couche', 'developpe couche incline': 'incline-barre', 'developpe incline halteres': 'incline-halteres', 'developpe epaules': 'militaire-halteres', 'developpe militaire assis': 'militaire-halteres',
 'curl': 'curl-halteres', 'curl haltere': 'curl-halteres', 'curl halteres': 'curl-halteres', 'curl biceps barre': 'curl-barre', 'curl biceps poulie': 'curl-poulie', 'marteau': 'curl-marteau', 'triceps poulie': 'triceps-barre', 'triceps corde': 'triceps-corde', 'extension triceps poulie': 'triceps-barre', 'skull crusher': 'barre-au-front',
 'tirage poitrine': 'tirage-vertical', 'lat pulldown': 'tirage-vertical', 'tirage horizontal': 'rowing-assis', 'rowing poulie': 'rowing-assis', 'rowing': 'rowing-barre', 'traction': 'tractions', 'oiseau': 'oiseau', 'shrug': 'shrug', 'shrugs': 'shrug', 'butterfly': 'pec-deck', 'pec deck': 'pec-deck', 'ecarte couche': 'ecarte-halteres',
 'leg press': 'presse', 'presse': 'presse', 'souleve de terre jambes tendues': 'souleve-roumain-barre', 'mollets': 'mollets', 'mollet': 'mollets', 'fentes barre': 'fentes-avant', 'fente': 'fentes-avant', 'squat bulgare': 'squat-bulgare', 'planche': 'gainage', 'abdos': 'crunch', 'crunchs': 'crunch',
 'tapis': 'marche-inclinee', 'marche inclinee': 'marche-inclinee', 'marche': 'marche-rapide', 'course': 'course', 'velo elliptique': 'elliptique', 'escalier': 'escalier', 'stairmaster': 'escalier',
 'front squat': 'squat-avant', 'chin up': 'tractions-supination', 'tractions prise supination': 'tractions-supination', 'kickback': 'kickback-triceps', 'kickback triceps': 'kickback-triceps', 'adducteurs': 'adducteurs-machine', 'extension lombaire': 'extension-lombaire', 'extensions lombaires': 'extension-lombaire', 'hyperextension': 'extension-lombaire', 'releve de genoux': 'genoux-suspendu', 'ab wheel': 'roue-abdos', 'roue abdos': 'roue-abdos', 'high knees': 'montees-genoux', 'corde': 'corde-a-sauter', 'skaters': 'patineur', 'shadow boxing': 'boxe',
 'push press': 'push-press', 'situp': 'sit-up', 'sit up': 'sit-up', 'v up': 'v-up', 'portefeuille': 'v-up', 'jumping lunges': 'fentes-sautees', 'fente sautee': 'fentes-sautees', 'pistol squat': 'squat-une-jambe', 'pistol': 'squat-une-jambe', 'box jump': 'saut-caisse', 'box jumps': 'saut-caisse', 'reverse plank': 'planche-inversee', 'ciseaux': 'ciseaux-jambes', 'bear plank': 'gainage-ours', 'frog pump': 'pont-grenouille', 'curl biceps elastique': 'curl-elastique', 'developpe epaules elastique': 'militaire-elastique' };
const a3 = n => { const k = nrm(n); return A3[n] || A3N[k] || A3S[k]; };
const sombre = () => { const c = document.documentElement.classList; return c.contains('th-dark') || (!c.contains('th-light') && !!window.matchMedia?.('(prefers-color-scheme: dark)').matches); };
function pic(name, size = 96, anim = true, dark = false) {
 const f = a3(name); if (!f) return svg(name, size, anim);
 const u = x => `anims/${f}-${x}?v=${A3V}`, d = `data-fig="${String(name).replace(/[&"<>]/g, '')}" data-z="${size}" width="${size}" height="${size}" alt="" decoding="async"`;
 if (size < 100) return `<img class="fig3t" src="${u('t.webp')}" ${d} loading="lazy">`;
 const t = dark || sombre() ? 's' : 'c';
 return `<picture class="fig3">${anim && !reduce() ? `<source type="image/avif" srcset="${u(t + '.avif')}">` : ''}<img src="${u(t + '.webp')}" ${d}></picture>`;
}
// hors ligne et jamais vue : on remet le pictogramme dessiné
document.addEventListener?.('error', e => { const i = e.target; if (i?.dataset?.fig) (i.closest('.fig3') || i).outerHTML = svg(i.dataset.fig, +i.dataset.z); }, true);
window.FIG = { svg: pic, trait: svg, has: n => !!(a3(n) || MAP[n]), names: () => Object.keys(MAP), _frames: frames, _X: X, _mix: mix, _joints: joints };
})();
