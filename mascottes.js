/* Mascottes Toque & Forme : petits personnages style emoji, originaux.
   m = id de mascotte ; o = { fond, acc, expr } ; tout est en SVG, rien à télécharger. */
const INK = '#2B211C';
let uid = 0;
const gid = () => 'tfm' + (++uid);
const grad = (id, a, b, cx = '38%', cy = '30%') => `<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="75%"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></radialGradient>`;

/* Chaque mascotte : corps(), visage (fx, fy, s, encre), haut de tête (tx, ty, tw), côtés pour les bras (lx, rx, my), bas (by) */
const M = {
  toqui: { nom: 'Toqui', role: 'la mascotte de l’app', fx: 100, fy: 112, s: 1.05, tx: 100, ty: 62, tw: 1.05, lx: 42, rx: 158, my: 128, by: 168, acc: 'toque',
    corps: g => `<defs>${grad(g, '#FFE66B', '#FFAE00')}</defs><path fill="url(#${g})" d="M40 130C40 82 66 58 100 58C134 58 160 82 160 130C160 160 134 172 100 172C66 172 40 160 40 130Z"/><path fill="#1F5C47" d="M58 150Q100 168 142 150L146 160Q100 180 54 160Z"/><path fill="#1F5C47" d="M92 160L84 184L100 176L116 184L108 160Z"/><path fill="#2E7A5F" d="M60 152Q100 168 140 152L141 155Q100 171 59 155Z"/>` },
  avo: { nom: 'Avo', role: 'l’avocat', fx: 100, fy: 90, s: .78, tx: 100, ty: 38, tw: .62, lx: 50, rx: 150, my: 120, by: 174,
    corps: g => `<defs>${grad(g, '#E3F2A0', '#B5D46A')}${grad(g + 'p', '#B07A4E', '#6E4428')}</defs><path fill="#3F6E2A" d="M100 28C130 28 142 62 150 96C160 142 136 178 100 178C64 178 40 142 50 96C58 62 70 28 100 28Z"/><path fill="url(#${g})" d="M100 38C124 38 134 68 141 98C149 136 130 168 100 168C70 168 51 136 59 98C66 68 76 38 100 38Z"/><circle cx="100" cy="136" r="22" fill="url(#${g}p)"/>` },
  coco: { nom: 'Coco', role: 'l’œuf', fx: 100, fy: 120, s: .95, tx: 100, ty: 44, tw: .8, lx: 46, rx: 154, my: 128, by: 172,
    corps: g => `<defs>${grad(g, '#FFFFFF', '#EBDDC4')}</defs><path fill="url(#${g})" d="M100 36C136 36 156 96 156 124C156 156 132 174 100 174C68 174 44 156 44 124C44 96 64 36 100 36Z"/>` },
  broco: { nom: 'Broco', role: 'le brocoli', fx: 100, fy: 96, s: .82, tx: 100, ty: 44, tw: .9, lx: 76, rx: 124, my: 148, by: 176,
    corps: g => `<defs>${grad(g, '#B4E38A', '#5DAE4E')}</defs><path fill="#A9D36E" d="M80 120L74 176H126L120 120Z"/><path stroke="#8CBD52" stroke-width="3" d="M92 132L90 168M108 132L110 168"/>${[[66, 96, 30], [134, 96, 30], [100, 74, 36], [82, 116, 26], [118, 116, 26], [100, 108, 30]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#${g})"/>`).join('')}` },
  kettle: { nom: 'Kettle', role: 'la kettlebell', fx: 100, fy: 128, s: .95, tx: 100, ty: 50, tw: .7, lx: 44, rx: 156, my: 128, by: 180, light: 1,
    corps: g => `<defs>${grad(g, '#5E6866', '#252927')}</defs><path d="M72 92C62 26 138 26 128 92" stroke="#3A403E" stroke-width="16" fill="none" stroke-linecap="round"/><circle cx="100" cy="126" r="56" fill="url(#${g})"/><path fill="#1C1F1E" d="M60 166H140Q130 182 100 182Q70 182 60 166Z"/>` },
  fraise: { nom: 'Fraisy', role: 'la fraise', fx: 100, fy: 110, s: .85, tx: 100, ty: 58, tw: .8, lx: 46, rx: 154, my: 104, by: 174,
    corps: g => `<defs>${grad(g, '#FF7A6B', '#D42E36')}</defs><path fill="url(#${g})" d="M100 176C60 160 40 120 44 92C48 66 76 62 100 70C124 62 152 66 156 92C160 120 140 160 100 176Z"/>${[[70, 92], [130, 92], [62, 120], [138, 120], [82, 148], [118, 148], [100, 160], [76, 132], [124, 132]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="2.6" ry="4" fill="#FFE07A"/>`).join('')}<path fill="#3E9B48" d="M100 74L84 56L98 62L100 46L102 62L116 56Z M100 74L74 70L90 64Z M100 74L126 70L110 64Z"/>` },
  oni: { nom: 'Oni', role: 'le riz', fx: 100, fy: 112, s: .82, tx: 100, ty: 50, tw: .55, lx: 50, rx: 150, my: 132, by: 172,
    corps: g => `<defs>${grad(g, '#FFFFFF', '#E6E8E2')}</defs><path fill="url(#${g})" d="M100 40C114 40 160 118 160 144C160 166 144 172 100 172C56 172 40 166 40 144C40 118 86 40 100 40Z"/><path fill="#22302A" d="M72 140H128V172H72Z"/><path fill="#33453C" d="M76 144H124V150H76Z" opacity=".6"/>` },
  carot: { nom: 'Carot', role: 'la carotte', fx: 100, fy: 92, s: .8, tx: 100, ty: 58, tw: .8, lx: 64, rx: 136, my: 102, by: 176,
    corps: g => `<defs>${grad(g, '#FFB25A', '#E8701E')}</defs><path fill="#4FA34A" d="M100 66C88 40 76 36 70 42C80 48 90 58 96 68Z M100 66C100 36 104 28 112 30C108 42 104 54 102 68Z M102 68C116 46 130 42 134 50C122 52 112 60 104 70Z"/><path fill="url(#${g})" d="M60 76C60 62 140 62 140 76C140 114 112 168 100 178C88 168 60 114 60 76Z"/><path stroke="#D2631A" stroke-width="3" stroke-linecap="round" d="M74 104H84M118 124H128M84 146H92"/>` },
};

function visage(m, expr = 'sourire') {
  const { fx, fy, s } = m, ink = INK;
  const st = (w = 4.6) => `stroke="${ink}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" fill="none"`;
  const eye = (x, look = 0) => expr === 'dodo' ? `<path ${st()} d="M${x - 10} 0Q${x} 8 ${x + 10} 0"/>` :
    `<ellipse cx="${x}" cy="-2" rx="11.5" ry="13.5" fill="#FFFFFF" stroke="${ink}" stroke-width="3.4"/><ellipse cx="${x + look}" cy="1" rx="7" ry="8.5" fill="${ink}"/><circle cx="${x + look + 2.6}" cy="-2.6" r="3" fill="#FFFFFF"/><circle cx="${x + look - 2.6}" cy="4.4" r="1.4" fill="#FFFFFF"/>`;
  const happyEye = x => `<path ${st(5)} d="M${x - 10} 2Q${x} -10 ${x + 10} 2"/>`;
  let eyes;
  if (expr === 'clin') eyes = eye(-17, 1) + `<path ${st(5)} d="M7 0Q17 -8 27 0"/>`;
  else if (expr === 'rire' || expr === 'fier') eyes = happyEye(-17) + happyEye(17);
  else if (expr === 'triste') eyes = eye(-17, 0) + eye(17, 0) + `<path fill="#8FD3FF" stroke="${ink}" stroke-width="2" d="M24 10Q27 18 24 22Q20 18 24 10Z"/>`;
  else eyes = eye(-17, 1.5) + eye(17, -1.5);
  const brow = {
    motive: `<path ${st(5.5)} d="M-30 -22L-8 -15M30 -22L8 -15"/>`,
    triste: `<path ${st(5)} d="M-28 -16L-8 -22M28 -16L8 -22"/>`,
    wow: `<path ${st(5)} d="M-28 -24Q-17 -31 -6 -24M28 -24Q17 -31 6 -24"/>`,
  }[expr] || `<path ${st(5)} d="M-27 -22Q-17 -26 -8 -22M27 -22Q17 -26 8 -22"/>`;
  const tongue = `<path fill="#FF7B84" d="M-8 27Q0 21 8 27Q5 33 0 33Q-5 33 -8 27Z"/>`;
  const mouth = {
    sourire: `<path fill="${ink}" d="M-13 14Q0 16 13 14Q11 30 0 30Q-11 30 -13 14Z"/>${tongue}`,
    rire: `<path fill="${ink}" d="M-17 12Q0 15 17 12Q15 36 0 36Q-15 36 -17 12Z"/><path fill="#FF7B84" d="M-10 30Q0 23 10 30Q6 36 0 36Q-6 36 -10 30Z"/>`,
    fier: `<path ${st(5)} d="M-13 15Q0 28 13 15"/>`,
    clin: `<path ${st(5)} d="M-13 15Q0 27 14 12"/>`,
    wow: `<ellipse cx="0" cy="22" rx="8" ry="10" fill="${ink}"/>`,
    dodo: `<path ${st()} d="M-7 20Q0 24 7 20"/>`,
    miam: `<path ${st(5)} d="M-13 15Q0 27 13 15"/><path fill="#FF7B84" stroke="${ink}" stroke-width="2.4" d="M3 21Q13 20 11 31Q4 33 2 24Z"/>`,
    motive: `<path fill="${ink}" d="M-12 16H12Q10 27 0 27Q-10 27 -12 16Z"/><path fill="#FFFFFF" d="M-9 16H9V20H-9Z"/>`,
    triste: `<path ${st(5)} d="M-10 24Q0 15 10 24"/>`,
  }[expr] || '';
  const cheeks = `<ellipse cx="-33" cy="14" rx="9" ry="5.5" fill="#FF7B84" opacity=".55"/><ellipse cx="33" cy="14" rx="9" ry="5.5" fill="#FF7B84" opacity=".55"/>`;
  return `<g transform="translate(${fx} ${fy}) scale(${s})">${cheeks}<g class="tq-yeux">${eyes}</g>${brow}${mouth}</g>`;
}

/* Contour façon autocollant : silhouette encre épaisse (et blanche autour pour les réels) */
const contour = (svg, w, c) => svg.replace(/<defs>.*?<\/defs>/g, '').replace(/fill="(?!none")[^"]*"/g, `fill="${c}"`).replace(/stroke="[^"]*"/g, `stroke="${c}"`).replace(/stroke-width="[^"]*"/g, `stroke-width="${w}"`).replace(/<(path|circle|ellipse|rect)(?![^>]*stroke=)/g, `<$1 stroke="${c}" stroke-width="${w}" stroke-linejoin="round"`).replace(/ opacity="[^"]*"/g, '');

function accessoire(m, acc) {
  const { tx, ty, tw, fx, fy, s } = m;
  if (acc === 'toque') return `<g transform="translate(${tx} ${ty}) scale(${tw})"><g fill="#FFFFFF" stroke="#DADCD5" stroke-width="2.4"><circle cx="-26" cy="-26" r="19"/><circle cx="26" cy="-26" r="19"/><circle cx="0" cy="-38" r="23"/><path d="M-36 -20H36V4Q0 -2 -36 4Z"/></g><path stroke="#E3E5DF" stroke-width="2.4" d="M-18 -14V-2M0 -15V-3M18 -14V-2"/></g>`;
  if (acc === 'toquedor') return `<g transform="translate(${tx} ${ty}) scale(${tw})"><g fill="#FFD866" stroke="#D9A21B" stroke-width="2.4"><circle cx="-26" cy="-26" r="19"/><circle cx="26" cy="-26" r="19"/><circle cx="0" cy="-38" r="23"/><path d="M-36 -20H36V4Q0 -2 -36 4Z"/></g><path stroke="#E7B93C" stroke-width="2.4" d="M-18 -14V-2M0 -15V-3M18 -14V-2"/></g>`;
  if (acc === 'lunettesor') return `<g transform="translate(${fx} ${fy}) scale(${s})"><path fill="#C99512" d="M-34 -10H-4Q-4 12 -19 12Q-34 12 -34 -10ZM4 -10H34Q34 12 19 12Q4 12 4 -10Z"/><path stroke="#C99512" stroke-width="4" d="M-4 -6H4"/><path stroke="#FFF3B8" stroke-width="3" stroke-linecap="round" opacity=".8" d="M-28 -5L-22 -5M10 -5L16 -5"/></g>`;
  if (acc === 'casquette') return `<g transform="translate(${tx} ${ty + 8}) scale(${tw})"><path fill="#2D5DA8" d="M-40 0C-40 -40 40 -40 40 0Z"/><path fill="#244C8A" d="M-4 0H70Q66 12 40 10H-40Z"/><circle cx="0" cy="-32" r="4" fill="#244C8A"/></g>`;
  if (acc === 'bandeau') return `<g transform="translate(${fx} ${fy - 30 * s}) scale(${s})"><rect x="-52" y="-7" width="104" height="14" rx="7" fill="#E0674E"/><path fill="#E0674E" d="M48 -2L70 -12L66 12Z"/></g>`;
  if (acc === 'lunettes') return `<g transform="translate(${fx} ${fy}) scale(${s})"><path fill="#1E1A18" d="M-34 -10H-4Q-4 12 -19 12Q-34 12 -34 -10ZM4 -10H34Q34 12 19 12Q4 12 4 -10Z"/><path stroke="#1E1A18" stroke-width="4" d="M-4 -6H4"/><path stroke="#FFFFFF" stroke-width="3" stroke-linecap="round" opacity=".6" d="M-28 -5L-22 -5M10 -5L16 -5"/></g>`;
  return '';
}

/* Pastille ronde (photo de profil) */
function rond(id, o = {}, size = 200) {
  const m = M[id], g = gid(), acc = o.acc === undefined ? (m.acc || 'non') : o.acc;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="${size}" height="${size}"><circle cx="100" cy="100" r="100" fill="${/^#[0-9a-f]{3,8}$/i.test(o.fond) ? o.fond : '#E1ECE5'}"/><g transform="translate(100 106) scale(.94) translate(-100 -106)">${contour(m.corps(g), 10, INK)}${m.corps(g)}${visage(m, o.expr)}${accessoire(m, acc)}</g></svg>`;
}

/* Mascotte avec bras et jambes, pour réels et autocollants */
function pose(id, p = 'salut', o = {}, w = 240) {
  const m = M[id], g = gid(), L = m.lx, R = m.rx, Y = m.my, B = m.by;
  const st = `stroke="${INK}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" fill="none"`;
  const hand = (x, y) => `<circle cx="${x}" cy="${y}" r="7.5" fill="#FFFFFF" stroke="${INK}" stroke-width="3.5"/>`;
  const P = {
    salut: { a: [[L, Y, L - 18, Y + 22, L - 14, Y + 40], [R, Y, R + 22, Y - 10, R + 26, Y - 40]], x: `<path stroke="${INK}" stroke-width="3.5" stroke-linecap="round" fill="none" d="M${R + 38} ${Y - 56}Q${R + 46} ${Y - 46} ${R + 42} ${Y - 36}"/>` },
    muscu: { a: [[L, Y, L - 18, Y + 22, L - 14, Y + 40], [R, Y, R + 28, Y + 4, R + 26, Y - 30]], x: `<g fill="#2A2D2B"><rect x="${R + 22}" y="${Y - 54}" width="8" height="44" rx="3"/><rect x="${R + 12}" y="${Y - 60}" width="28" height="11" rx="4"/><rect x="${R + 12}" y="${Y - 16}" width="28" height="11" rx="4"/></g>`, acc: 'bandeau', expr: 'motive' },
    cuisine: { a: [[L, Y, L - 18, Y + 22, L - 14, Y + 40], [R, Y, R + 20, Y + 16, R + 22, Y + 30]], x: `<path stroke="#6B4A2E" stroke-width="6" stroke-linecap="round" d="M${R + 22} ${Y + 30}L${R + 34} ${Y - 24}"/><rect x="${R + 22}" y="${Y - 54}" width="24" height="30" rx="6" fill="#3A3F3C" transform="rotate(12 ${R + 34} ${Y - 39})"/>`, acc: 'toque' },
    victoire: { a: [[L, Y, L - 22, Y - 14, L - 26, Y - 46], [R, Y, R + 22, Y - 14, R + 26, Y - 46]], x: ['#E0674E', '#D9A23A', '#2D5DA8', '#2F8A68', '#E58BB0', '#6B4FA0'].map((c, i) => `<g class="tq-cf" style="animation-delay:-${i * 3 / 10}s"><rect x="${[18, 46, 150, 178, 30, 168][i]}" y="${[30, 12, 16, 40, 58, 66][i]}" width="9" height="5" rx="2" fill="${c}" transform="rotate(${i * 37} ${[18, 46, 150, 178, 30, 168][i]} ${[30, 12, 16, 40, 58, 66][i]})"/></g>`).join(''), expr: 'rire' },
    repas: { a: [[L, Y, L - 18, Y + 22, L - 14, Y + 40], [R, Y, R + 20, Y + 10, R + 22, Y + 24]], x: `<path stroke="#9AA19D" stroke-width="5" stroke-linecap="round" d="M${R + 22} ${Y + 24}L${R + 24} ${Y - 26}M${R + 16} ${Y - 26}V${Y - 10}M${R + 24} ${Y - 26}V${Y - 10}M${R + 32} ${Y - 26}V${Y - 10}"/>`, expr: 'miam' },
    cherche: { a: [[L, Y, L - 18, Y + 22, L - 14, Y + 40], [R, Y, R + 20, Y + 4, R + 20, Y - 12]], x: `<path stroke="#6B4A2E" stroke-width="7" stroke-linecap="round" d="M${R + 20} ${Y - 12}L${R + 22} ${Y - 28}"/><circle cx="${R + 22}" cy="${Y - 46}" r="18" fill="#DCEFFB" stroke="#3A3F3C" stroke-width="6"/><path stroke="#FFFFFF" stroke-width="3.5" stroke-linecap="round" fill="none" d="M${R + 12} ${Y - 49}Q${R + 14} ${Y - 56} ${R + 21} ${Y - 57}"/>` },
    dodo: { a: [[L, Y, L - 12, Y + 22, L - 4, Y + 38], [R, Y, R + 12, Y + 22, R + 4, Y + 38]], x: `<g class="tq-z"><text x="150" y="40" font-family="system-ui,sans-serif" font-weight="800" font-size="24" fill="${INK}">z</text></g><g class="tq-z" style="animation-delay:-1.5s"><text x="168" y="22" font-family="system-ui,sans-serif" font-weight="800" font-size="17" fill="${INK}">z</text></g>`, expr: 'dodo' },
  }[p];
  /* Bras et objet tenu : groupés autour de l'épaule pour pouvoir bouger (style.css, .tq-bg / .tq-bd) */
  const bouge = (droit, html) => `<g class="tq-b${droit ? 'd' : 'g'}" style="transform-origin:${droit ? R : L}px ${Y}px">${html}</g>`;
  const arms = P.a.map(([x1, y1, x2, y2, x3, y3], i) => bouge(i, `<path ${st} d="M${x1} ${y1}Q${x2} ${y2} ${x3} ${y3}"/>${hand(x3, y3)}`)).join('');
  const objet = p === 'victoire' || p === 'dodo' ? P.x : bouge(1, P.x);
  const legs = `<path ${st} d="M${100 - 18} ${B - 4}V${B + 26}M${100 + 18} ${B - 4}V${B + 26}"/><ellipse cx="${100 - 22}" cy="${B + 30}" rx="13" ry="7" fill="${INK}"/><ellipse cx="${100 + 22}" cy="${B + 30}" rx="13" ry="7" fill="${INK}"/>`;
  const acc = o.acc || P.acc || m.acc || 'non', expr = o.expr || P.expr;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-14 0 228 220" width="${w}" height="${Math.round(w * 220 / 228)}"><ellipse cx="100" cy="${B + 34}" rx="54" ry="6" fill="#000" opacity=".08"/>${contour(legs + objet + m.corps(g) + accessoire(m, acc) + arms, 22, '#FFFFFF')}${legs}${objet}${contour(m.corps(g), 10, INK)}${m.corps(g)}${visage(m, expr)}${accessoire(m, acc)}${arms}</svg>`;
}

/* ---------- Dans l'app : la mascotte de chaque profil (mxp.<id>.masc = { m, fond, acc }) ---------- */
const IDS = Object.keys(M);
const FONDS = { menthe: '#DCEBE3', peche: '#FBE3DC', ciel: '#DDE6F5', soleil: '#F7EBCF', lilas: '#E6E0F0', sable: '#EFE9DF', or: '#F6E3A1' };
const ACCS = [['non', 'Rien'], ['toque', 'Toque'], ['bandeau', 'Bandeau'], ['casquette', 'Casquette'], ['lunettes', 'Lunettes'], ['toquedor', 'Toque dorée'], ['lunettesor', 'Lunettes dorées']];
/* Sans choix : une mascotte différente par profil, dans l'ordre (le premier profil a Toqui) */
function of(pid) {
  const all = window.MM?.S?.mxp || {}, ids = Object.keys(all);
  const i = Math.max(0, ids.indexOf(pid)), F = Object.values(FONDS), c = all[pid]?.masc || {};
  const m = M[c.m] ? c.m : IDS[i % IDS.length];
  return { m, fond: c.fond || F[i % F.length], acc: c.acc };
}
/* Son humeur suit la journée : elle dort tard le soir */
const humeur = () => { const h = new Date().getHours(); return h >= 22 || h < 6 ? 'dodo' : undefined; };
const tag = s => s.replace('<svg ', '<svg aria-hidden="true" focusable="false" class="tf-masc" ');
const img = (pid, size = 40, expr) => { const c = of(pid); return tag(rond(c.m, { fond: c.fond, acc: c.acc, expr }, size)); };
const icon = (o, size = 40) => tag(rond(o.m, { fond: o.fond, acc: o.acc, expr: o.expr }, size));
/* La mascotte du profil en action (repos, cuisine, écrans vides) */
const vif = (p, w = 96, expr) => { const id = window.MX?.me?.(); if (!id) return ''; const c = of(id), o = {}; if (expr) o.expr = expr; if (c.acc && c.acc !== 'non') o.acc = c.acc; return pose(c.m, p, o, w).replace('<svg ', '<svg aria-hidden="true" focusable="false" '); };
const cherche = () => { const s = vif('cherche', 108); return s ? `<div class="tf-cherche">${s}</div>` : ''; };
if (typeof window !== 'undefined') window.MASC = { M, IDS, FONDS, ACCS, rond, pose, of, img, icon, humeur, vif, cherche };
if (typeof module !== 'undefined') module.exports = { M, rond, pose };
