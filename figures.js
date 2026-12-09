/* Toque & Fonte — pictogrammes animés des exercices (dessinés ici, aucune image externe)
   Chaque mouvement = deux positions d'un bonhomme vu de profil (ou de face) ; l'animation va de l'une à l'autre.
   window.FIG.svg(nom, taille, animé) renvoie un <svg>. */
(() => {
'use strict';
// Points : h tête, n épaules, p hanches, k/f genou/pied, k2/f2 2e jambe, e/w coude/main, e2/w2 2e bras
const st = { h: [50, 14], n: [50, 23], p: [50, 52], k: [51, 71], f: [50, 90], e: [51, 37], w: [52, 51] };
const P = {
 squat: [{ ...st, e: [60, 26], w: [70, 26] }, { h: [57, 36], n: [54, 43], p: [36, 66], k: [60, 70], f: [50, 90], e: [64, 46], w: [73, 46] }],
 jump: [{ h: [57, 36], n: [54, 43], p: [36, 66], k: [60, 70], f: [50, 90], e: [44, 56], w: [38, 62] }, { h: [50, 4], n: [50, 13], p: [50, 42], k: [51, 61], f: [50, 80], e: [58, 4], w: [62, -6] }],
 lunge: [{ h: [48, 14], n: [48, 23], p: [48, 51], k: [57, 70], f: [64, 90], k2: [40, 70], f2: [30, 90], e: [48, 37], w: [48, 50] }, { h: [48, 32], n: [48, 41], p: [48, 68], k: [64, 68], f: [64, 90], k2: [41, 86], f2: [28, 90], e: [48, 55], w: [48, 68] }],
 side: [{ h: [50, 14], n: [50, 23], p: [50, 52], k: [44, 71], f: [42, 90], k2: [56, 71], f2: [58, 90], e: [44, 38], w: [44, 50], e2: [56, 38], w2: [56, 50] }, { h: [60, 30], n: [58, 38], p: [56, 64], k: [36, 74], f: [24, 90], k2: [72, 70], f2: [70, 90], e: [56, 52], w: [56, 64], e2: [64, 50], w2: [66, 62] }],
 hinge: [{ ...st, e: [51, 37], w: [52, 52] }, { h: [80, 38], n: [72, 40], p: [44, 52], k: [50, 71], f: [50, 90], e: [71, 54], w: [70, 68] }],
 hinge1: [{ ...st, k2: [51, 71], f2: [50, 90], e: [51, 37], w: [52, 52] }, { h: [82, 44], n: [74, 46], p: [46, 52], k: [50, 71], f: [50, 90], k2: [30, 50], f2: [12, 46], e: [73, 60], w: [72, 72] }],
 bridge: [{ h: [12, 82], n: [21, 85], p: [44, 87], k: [60, 70], f: [66, 90], e: [30, 89], w: [38, 89] }, { h: [12, 82], n: [21, 85], p: [42, 68], k: [60, 66], f: [66, 90], e: [30, 89], w: [38, 89] }],
 bridge1: [{ h: [12, 82], n: [21, 85], p: [44, 87], k: [60, 70], f: [66, 90], k2: [62, 72], f2: [80, 62], e: [30, 89], w: [38, 89] }, { h: [12, 82], n: [21, 85], p: [42, 68], k: [60, 66], f: [66, 90], k2: [62, 62], f2: [82, 52], e: [30, 89], w: [38, 89] }],
 thrust: [{ h: [12, 64], n: [20, 70], p: [40, 86], k: [58, 66], f: [64, 90], e: [36, 82], w: [42, 84] }, { h: [12, 62], n: [20, 68], p: [42, 64], k: [60, 62], f: [64, 90], e: [36, 64], w: [42, 63] }],
 push: [{ h: [84, 52], n: [74, 58], p: [44, 72], k: [30, 79], f: [14, 86], e: [74, 72], w: [74, 87] }, { h: [86, 72], n: [76, 77], p: [44, 81], k: [30, 84], f: [14, 87], e: [62, 76], w: [74, 87] }],
 pushK: [{ h: [80, 54], n: [70, 60], p: [42, 76], k: [30, 88], f: [16, 80], e: [70, 74], w: [70, 88] }, { h: [82, 74], n: [72, 78], p: [42, 82], k: [30, 88], f: [16, 80], e: [60, 78], w: [70, 88] }],
 pike: [{ h: [72, 76], n: [68, 66], p: [46, 46], k: [34, 66], f: [22, 88], e: [70, 76], w: [72, 88] }, { h: [74, 84], n: [66, 76], p: [46, 50], k: [34, 68], f: [22, 88], e: [60, 82], w: [72, 88] }],
 bench: [{ h: [18, 60], n: [27, 64], p: [56, 66], k: [72, 66], f: [76, 90], e: [28, 50], w: [28, 38] }, { h: [18, 60], n: [27, 64], p: [56, 66], k: [72, 66], f: [76, 90], e: [36, 70], w: [30, 56] }],
 press: [{ ...st, e: [58, 33], w: [56, 22] }, { ...st, e: [54, 9], w: [53, -3] }],
 row: [{ h: [78, 40], n: [70, 43], p: [42, 57], k: [54, 72], f: [50, 90], e: [70, 57], w: [70, 70] }, { h: [78, 40], n: [70, 43], p: [42, 57], k: [54, 72], f: [50, 90], e: [56, 46], w: [62, 58] }],
 rear: [{ h: [78, 40], n: [70, 43], p: [42, 57], k: [54, 72], f: [50, 90], e: [70, 57], w: [70, 70] }, { h: [78, 40], n: [70, 43], p: [42, 57], k: [54, 72], f: [50, 90], e: [64, 40], w: [60, 32] }],
 pull: [{ h: [48, 28], n: [48, 37], p: [48, 64], k: [66, 64], f: [66, 88], e: [52, 18], w: [54, 4] }, { h: [46, 28], n: [47, 37], p: [48, 64], k: [66, 64], f: [66, 88], e: [42, 50], w: [54, 38] }],
 seatrow: [{ h: [40, 30], n: [40, 39], p: [40, 66], k: [58, 60], f: [76, 66], e: [56, 42], w: [72, 44] }, { h: [38, 30], n: [39, 39], p: [40, 66], k: [58, 60], f: [76, 66], e: [26, 46], w: [42, 48] }],
 invrow: [{ h: [80, 80], n: [72, 82], p: [42, 86], k: [26, 84], f: [12, 88], e: [72, 72], w: [72, 60] }, { h: [80, 66], n: [72, 66], p: [42, 76], k: [26, 82], f: [12, 88], e: [62, 60], w: [72, 60] }],
 curl: [{ ...st, e: [51, 37], w: [52, 51] }, { ...st, e: [51, 37], w: [58, 26] }],
 tri: [{ ...st, e: [54, 36], w: [64, 30] }, { ...st, e: [54, 36], w: [55, 52] }],
 triOH: [{ ...st, e: [54, 8], w: [44, 18] }, { ...st, e: [54, 8], w: [55, -6] }],
 dips: [{ h: [44, 28], n: [44, 37], p: [42, 62], k: [64, 64], f: [70, 88], e: [34, 50], w: [30, 62] }, { h: [46, 42], n: [45, 51], p: [43, 74], k: [64, 72], f: [70, 88], e: [26, 46], w: [30, 62] }],
 lat: [{ h: [50, 14], n: [50, 23], p: [50, 52], k: [46, 71], f: [44, 90], k2: [54, 71], f2: [56, 90], e: [43, 37], w: [41, 50], e2: [57, 37], w2: [59, 50] }, { h: [50, 14], n: [50, 23], p: [50, 52], k: [46, 71], f: [44, 90], k2: [54, 71], f2: [56, 90], e: [36, 24], w: [22, 23], e2: [64, 24], w2: [78, 23] }],
 fly: [{ h: [50, 14], n: [50, 23], p: [50, 52], k: [46, 71], f: [44, 90], k2: [54, 71], f2: [56, 90], e: [34, 30], w: [20, 32], e2: [66, 30], w2: [80, 32] }, { h: [50, 14], n: [50, 23], p: [50, 52], k: [46, 71], f: [44, 90], k2: [54, 71], f2: [56, 90], e: [42, 36], w: [48, 40], e2: [58, 36], w2: [52, 40] }],
 ytw: [{ h: [84, 84], n: [76, 86], p: [46, 87], k: [28, 87], f: [12, 87], e: [86, 82], w: [96, 80] }, { h: [84, 80], n: [76, 82], p: [46, 87], k: [28, 87], f: [12, 87], e: [76, 70], w: [88, 66] }],
 superman: [{ h: [84, 84], n: [76, 86], p: [46, 87], k: [28, 87], f: [12, 87], e: [86, 86], w: [96, 86] }, { h: [86, 76], n: [77, 80], p: [46, 86], k: [28, 82], f: [12, 76], e: [87, 76], w: [97, 72] }],
 plank: [{ h: [82, 66], n: [74, 70], p: [46, 76], k: [30, 81], f: [14, 86], e: [72, 87], w: [84, 87] }, { h: [82, 66], n: [74, 70], p: [46, 74], k: [30, 80], f: [14, 86], e: [72, 87], w: [84, 87] }],
 climb: [{ h: [84, 52], n: [74, 58], p: [44, 70], k: [30, 78], f: [14, 86], k2: [30, 78], f2: [14, 86], e: [74, 72], w: [74, 87] }, { h: [84, 52], n: [74, 58], p: [44, 68], k: [30, 78], f: [14, 86], k2: [62, 70], f2: [50, 82], e: [74, 72], w: [74, 87] }],
 crunch: [{ h: [14, 84], n: [23, 86], p: [48, 87], k: [62, 70], f: [72, 89], e: [18, 78], w: [12, 80] }, { h: [24, 70], n: [30, 77], p: [48, 87], k: [62, 70], f: [72, 89], e: [26, 64], w: [20, 68] }],
 quad: [{ h: [80, 58], n: [72, 64], p: [40, 64], k: [40, 88], f: [24, 88], k2: [40, 88], f2: [24, 88], e: [72, 76], w: [72, 88] }, { h: [80, 58], n: [72, 64], p: [40, 64], k: [40, 88], f: [24, 88], k2: [24, 58], f2: [24, 40], e: [72, 76], w: [72, 88] }],
 kick: [{ h: [80, 58], n: [72, 64], p: [40, 64], k: [40, 88], f: [24, 88], k2: [40, 88], f2: [24, 88], e: [72, 76], w: [72, 88] }, { h: [80, 58], n: [72, 64], p: [40, 64], k: [40, 88], f: [24, 88], k2: [22, 58], f2: [4, 56], e: [72, 76], w: [72, 88] }],
 hydrant: [{ h: [50, 36], n: [50, 47], p: [50, 57], m: [38, 50], m2: [62, 50], q: [42, 60], q2: [58, 60], e: [38, 70], w: [38, 88], e2: [62, 70], w2: [62, 88], k: [42, 88], f: [42, 91], k2: [58, 88], f2: [58, 91] }, { h: [50, 36], n: [50, 47], p: [50, 57], m: [38, 50], m2: [62, 50], q: [42, 60], q2: [58, 60], e: [38, 70], w: [38, 88], e2: [62, 70], w2: [62, 88], k: [42, 88], f: [42, 91], k2: [80, 58], f2: [84, 74] }],
 hydrantOld: [{ h: [50, 40], n: [50, 48], p: [50, 60], k: [44, 88], f: [44, 88], k2: [56, 88], f2: [56, 88], e: [42, 70], w: [40, 88], e2: [58, 70], w2: [60, 88] }, { h: [50, 40], n: [50, 48], p: [50, 60], k: [44, 88], f: [44, 88], k2: [76, 62], f2: [78, 82], e: [42, 70], w: [40, 88], e2: [58, 70], w2: [60, 88] }],
 clam: [{ h: [12, 76], n: [20, 80], p: [48, 84], k: [64, 72], f: [48, 88], k2: [64, 70], f2: [48, 86], e: [24, 70], w: [16, 68] }, { h: [12, 76], n: [20, 80], p: [48, 84], k: [64, 72], f: [48, 88], k2: [60, 54], f2: [48, 86], e: [24, 70], w: [16, 68] }],
 abd: [{ h: [50, 24], n: [50, 33], p: [50, 60], k: [44, 60], f: [42, 88], k2: [56, 60], f2: [58, 88], e: [42, 46], w: [40, 58], e2: [58, 46], w2: [60, 58] }, { h: [50, 24], n: [50, 33], p: [50, 60], k: [32, 62], f: [24, 88], k2: [68, 62], f2: [76, 88], e: [42, 46], w: [40, 58], e2: [58, 46], w2: [60, 58] }],
 calf: [{ h: [50, 12], n: [50, 21], p: [50, 50], k: [51, 69], f: [50, 82], e: [51, 35], w: [52, 49] }, { h: [50, 6], n: [50, 15], p: [50, 44], k: [51, 63], f: [52, 79], e: [51, 29], w: [52, 43] }],
 legext: [{ h: [44, 26], n: [44, 35], p: [46, 62], k: [64, 62], f: [66, 86], e: [44, 50], w: [50, 62] }, { h: [44, 26], n: [44, 35], p: [46, 62], k: [64, 62], f: [88, 58], e: [44, 50], w: [50, 62] }],
 legcurl: [{ h: [84, 64], n: [76, 68], p: [46, 70], k: [26, 70], f: [8, 70], e: [80, 80], w: [88, 80] }, { h: [84, 64], n: [76, 68], p: [46, 70], k: [26, 70], f: [22, 50], e: [80, 80], w: [88, 80] }],
 legpress: [{ h: [14, 50], n: [20, 57], p: [38, 76], k: [54, 50], f: [72, 52], e: [30, 66], w: [38, 72] }, { h: [14, 50], n: [20, 57], p: [38, 76], k: [64, 62], f: [84, 60], e: [30, 66], w: [38, 72] }],
 step: [{ h: [48, 16], n: [48, 25], p: [48, 54], k: [62, 58], f: [64, 74], k2: [46, 72], f2: [44, 90], e: [48, 40], w: [48, 54] }, { h: [60, 0], n: [60, 9], p: [60, 38], k: [62, 56], f: [64, 74], k2: [54, 54], f2: [50, 70], e: [60, 24], w: [60, 38] }],
 wall: [{ h: [24, 30], n: [24, 39], p: [24, 64], k: [48, 64], f: [48, 90], e: [36, 50], w: [44, 58] }, { h: [24, 30], n: [24, 39], p: [24, 65], k: [48, 65], f: [48, 90], e: [36, 51], w: [44, 59] }],
 isocurl: [{ ...st, e: [51, 37], w: [60, 42] }, { ...st, e: [51, 37], w: [60, 41] }]
};
// Accessoires : b barre, d haltères, n banc, x caisse/chaise, m mur, o poulie/élastique, k barre fixe (table)
const MAP = {
 'Développé couché': ['bench', 'bn'], 'Développé couché haltères': ['bench', 'dn'], 'Développé couché haltères au sol': ['bench', 'd'], 'Développé incliné haltères': ['bench', 'dn'],
 'Développé militaire haltères': ['press', 'd'], 'Développé militaire barre': ['press', 'b'], 'Écarté poulie': ['fly', 'o'], 'Élévations latérales': ['lat', 'd'],
 'Extension triceps corde': ['tri', 'o'], 'Extension triceps haltère': ['triOH', 'd'], 'Dips sur chaise': ['dips', 'x'],
 'Pompes': ['push'], 'Pompes sur les genoux': ['pushK'], 'Pompes pieds surélevés': ['push', 'x'], 'Pompes piquées (pike)': ['pike'],
 'Tirage vertical': ['pull', 'b'], 'Tirage vertical prise serrée': ['pull', 'b'], 'Tirage élastique': ['pull', 'o'], 'Rowing assis poulie': ['seatrow', 'o'],
 'Rowing haltère': ['row', 'd'], 'Rowing barre': ['row', 'b'], 'Rowing inversé sous une table': ['invrow', 'k'], 'Face pull': ['rear', 'o'], 'Oiseau haltères': ['rear', 'd'], 'Y-T-W au sol': ['ytw'], 'Superman': ['superman'],
 'Curl biceps haltères': ['curl', 'd'], 'Curl marteau': ['curl', 'd'], 'Curl serviette (isométrique)': ['isocurl', 'o'],
 'Squat': ['squat'], 'Squat gobelet': ['squat', 'd'], 'Squat sumo haltère': ['squat', 'd'], 'Squat sumo pulsé': ['squat'], 'Squat sauté': ['jump'],
 'Presse à cuisses': ['legpress'], 'Presse à cuisses unilatérale': ['legpress'], 'Soulevé de terre roumain': ['hinge', 'b'], 'Soulevé de terre roumain haltères': ['hinge', 'd'], 'Soulevé de terre roumain une jambe': ['hinge1', 'd'],
 'Leg curl': ['legcurl'], 'Leg extension': ['legext'], 'Mollets debout': ['calf', 'x'], 'Mollets une jambe': ['calf', 'x'],
 'Fentes haltères': ['lunge', 'd'], 'Fentes arrière': ['lunge'], 'Fentes arrière haltères': ['lunge', 'd'], 'Fentes marchées': ['lunge'], 'Fentes marchées haltères': ['lunge', 'd'], 'Fentes latérales': ['side'],
 'Fentes bulgares': ['lunge', 'x'], 'Fentes bulgares (chaise)': ['lunge', 'x'], 'Step-up haltères': ['step', 'x'], 'Step-up sur chaise': ['step', 'x'],
 'Hip thrust': ['thrust', 'bn'], 'Hip thrust haltère': ['thrust', 'dn'], 'Pont fessier': ['bridge'], 'Pont fessier élastique': ['bridge', 'o'], 'Pont fessier une jambe': ['bridge1'],
 'Kickback fessier poulie': ['kick', 'o'], 'Kickback élastique': ['kick', 'o'], 'Donkey kick': ['quad'], 'Donkey kick élastique': ['quad', 'o'], 'Fire hydrant': ['hydrant'],
 'Clamshell': ['clam'], 'Clamshell élastique': ['clam', 'o'], 'Abduction machine': ['abd'], 'Abduction élastique': ['abd', 'o'], 'Chaise contre le mur': ['wall', 'm'],
 'Gainage': ['plank'], 'Gainage latéral': ['plank'], 'Mountain climbers': ['climb'], 'Crunch': ['crunch']
};
const SEG = [['m', 'm2', 3.2], ['q', 'q2', 3.4], ['n', 'p', 3.4], ['p', 'k2', 3], ['k2', 'f2', 3], ['e2', 'w2', 2.6], ['n', 'e2', 2.6], ['p', 'k', 3.2], ['k', 'f', 3.2], ['n', 'e', 2.8], ['e', 'w', 2.8]];
const reduce = (() => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } })();
const AN = (attr, a, b, dur) => a === b ? '' : `<animate attributeName="${attr}" values="${a};${b};${a}" keyTimes="0;.5;1" dur="${dur}s" repeatCount="indefinite" calcMode="spline" keySplines=".45 0 .55 1;.45 0 .55 1"/>`;
function svg(name, size = 96, anim = true) {
 const m = MAP[name]; if (!m) return '';
 const [A, B0] = P[m[0]], B = anim && !reduce ? B0 : A, pr = m[1] || '', d = 2.8;
 const at = (q, s) => (s === 'B' ? B : A)[q];
 let g = '';
 // décor
 if (pr.includes('n')) g += m[0] === 'thrust' ? '<rect x="2" y="66" width="20" height="8" rx="2" class="fp"/>' : '<rect x="10" y="68" width="56" height="6" rx="2" class="fp"/><path d="M18 74v16M58 74v16" class="fl"/>';
 if (pr.includes('x')) g += m[0] === 'dips' ? '<rect x="18" y="62" width="22" height="6" rx="2" class="fp"/><path d="M22 68v22M36 68v22" class="fl"/>' : m[0] === 'calf' ? '<rect x="38" y="82" width="26" height="8" rx="1.5" class="fp"/>' : m[0] === 'push' ? '<rect x="2" y="80" width="18" height="10" rx="2" class="fp"/>' : '<rect x="56" y="74" width="24" height="16" rx="2" class="fp"/>';
 if (pr.includes('m')) g += '<path d="M18 6v84" class="fl" stroke-width="3"/>';
 if (pr.includes('k')) g += '<rect x="58" y="56" width="40" height="4" rx="1.5" class="fp"/><path d="M94 60v30" class="fl"/>';
 const pts = [...Object.values(A), ...Object.values(B0)], xs = pts.map(q => q[0]), ys = pts.map(q => q[1]);
 let x0 = Math.min(...xs) - 9, x1 = Math.max(...xs) + 9, y0 = Math.min(...ys) - 9, y1 = Math.max(Math.max(...ys) + 4, 92);
 if (pr.includes('m')) x0 = Math.min(x0, 12); if (pr.includes('k')) x1 = Math.max(x1, 100); if (pr.includes('n') && m[0] !== 'thrust') x0 = Math.min(x0, 6);
 const W = x1 - x0, H = y1 - y0, S = Math.max(W, H), vx = x0 - (S - W) / 2, vy = y0 - (S - H) / 2;
 g += `<path d="M${Math.round(vx + 3)} 90.5H${Math.round(vx + S - 3)}" class="fl"/>`;
 // corps
 // vue de dos : jambes et bras partent des hanches / épaules (q, m) plutôt que d'un point central
 const root = (a, b) => (a === 'p' && A.q ? (b === 'k2' ? 'q2' : 'q') : a === 'n' && A.m && (b === 'e' || b === 'e2') ? (b === 'e2' ? 'm2' : 'm') : a);
 const segs = SEG.map(([a, b, w]) => [root(a, b), b, w]).filter(([a, b]) => A[a] && A[b] && !(a === 'n' && b === 'p' && A.q && 0));
 const mv = ([a, b]) => String(A[a]) !== String(B0[a]) || String(A[b]) !== String(B0[b]);
 const nMove = segs.filter(mv).length, focus = nMove > 0 && nMove <= 3;
 segs.forEach(([a, b, w]) => { const xa = A[a], xb = A[b], ya = at(a, 'B'), yb = at(b, 'B');
  g += `<line x1="${xa[0]}" y1="${xa[1]}" x2="${xb[0]}" y2="${xb[1]}" stroke-width="${w}" class="${focus && mv([a, b]) ? 'mv' : !A.q && /2$/.test(a + b) && (a.length > 1 || b.length > 1) ? 'bk' : ''}">${AN('x1', xa[0], ya[0], d)}${AN('y1', xa[1], ya[1], d)}${AN('x2', xb[0], yb[0], d)}${AN('y2', xb[1], yb[1], d)}</line>`; });
 const h = A.h, hb = at('h', 'B');
 g += `<circle cx="${h[0]}" cy="${h[1]}" r="6" class="hd">${AN('cx', h[0], hb[0], d)}${AN('cy', h[1], hb[1], d)}</circle>`;
 // charge dans la main
 const w = A.w, wb = at('w', 'B');
 const hold = (cls, r) => `<circle cx="${w[0]}" cy="${w[1]}" r="${r}" class="${cls}">${AN('cx', w[0], wb[0], d)}${AN('cy', w[1], wb[1], d)}</circle>`;
 if (pr.includes('b')) g += hold('wt', 5);
 if (pr.includes('d')) g += hold('wt', 3.6);
 if (pr.includes('o')) g += hold('bd', 2.6);
 return `<svg class="fig" width="${size}" height="${size}" viewBox="${vx.toFixed(1)} ${vy.toFixed(1)} ${S.toFixed(1)} ${S.toFixed(1)}" aria-hidden="true">${g}</svg>`;
}
window.FIG = { svg, has: n => !!MAP[n] };
})();
