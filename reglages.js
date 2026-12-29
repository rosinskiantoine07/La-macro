/* Toque & Forme — Réglages et personnalisation (bouton « + » de la barre d'onglets)
   Apparence, animations, vibrations, rappels, noms (profil et foyer), aide. Réglages gardés sur ce téléphone (tf_prefs). */
(() => {
'use strict';
const $ = s => document.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const MM = () => window.MM;
const APPAREIL = () => /iPad/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1) ? 'l’iPad' : 'l’iPhone';
const DEF = { theme: 'auto', motion: 'auto', vib: true, son: true, rap: { repas: '', seance: '', courses: '', cuisine: '' }, prep: 'dim', pas: 8000 };
const get = () => { try { const p = JSON.parse(localStorage.getItem('tf_prefs')) || {}; return { ...DEF, ...p, rap: { ...DEF.rap, ...(p.rap || {}) } }; } catch (e) { return { ...DEF, rap: { ...DEF.rap } }; } };
const put = p => { try { localStorage.setItem('tf_prefs', JSON.stringify(p)); } catch (e) {} apply(p); };
const svg = (d, s = 20) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const IC = {
 star: '<path d="m12 3.5 2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z"/>',
 share: '<path d="M12 4v11M8 8l4-4 4 4"/><path d="M5 13v6h14v-6"/>',
 sun: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4"/>',
 bell: '<path d="M6 16V11a6 6 0 1 1 12 0v5l1.5 2h-15z"/><path d="M10 20a2 2 0 0 0 4 0"/>',
 user: '<circle cx="12" cy="8" r="3.5"/><path d="M5 20c.8-3.6 3.6-5.5 7-5.5s6.2 1.9 7 5.5"/>',
 help: '<circle cx="12" cy="12" r="8.5"/><path d="M9.6 9.5a2.5 2.5 0 1 1 3.4 2.3c-.6.3-1 .8-1 1.5v.4"/><circle cx="12" cy="16.8" r=".6" fill="currentColor"/>',
 cart: '<path d="M2.5 4h2.6l2.4 11.2h10.3L20.5 7.5H6"/><circle cx="9.5" cy="19.6" r="1.5"/><circle cx="16.8" cy="19.6" r="1.5"/>',
 eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',
 heart: '<path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.3a4.3 4.3 0 0 1 7.5 2.5C19.5 15.4 12 20 12 20z"/>',
 data: '<ellipse cx="12" cy="6" rx="7" ry="2.5"/><path d="M5 6v12c0 1.4 3.1 2.5 7 2.5s7-1.1 7-2.5V6M5 12c0 1.4 3.1 2.5 7 2.5s7-1.1 7-2.5"/>',
 wave: '<path d="M3 12c2-4 4-4 6 0s4 4 6 0 4-4 6 0"/>',
 son: '<path d="M4 10v4h3l4 3.5v-11L7 10z"/><path d="M15 9.5a3.5 3.5 0 0 1 0 5M17.5 7a7 7 0 0 1 0 10"/>',
 vibr: '<rect x="8" y="4" width="8" height="16" rx="2"/><path d="M4.5 9v6M19.5 9v6"/>',
 mvt: '<path d="m12 4 1.8 5.2L19 11l-5.2 1.8L12 18l-1.8-5.2L5 11l5.2-1.8z"/>',
 grand: '<rect x="4" y="7" width="16" height="10" rx="5"/><path d="M9 12h6"/>',
 disq: '<path d="M6.5 7v10M17.5 7v10M3.5 9.5v5M20.5 9.5v5M6.5 12h11"/>',
 repas: '<path d="M7 4v7a2 2 0 0 0 2 2v7M5 4v5M9 4v5M16 4c-2 1.5-2.5 5-2 8h2v8"/>',
 feu: '<path d="M12 3c1.4 3.6 5.6 5.4 5.6 10A5.6 5.6 0 0 1 6.4 13c0-2 1-3.3 1.9-4.4.3 1.6 1.1 2.4 2 2.4C10.8 8.4 10.2 5.6 12 3Z"/>',
 mail: '<rect x="3.5" y="6" width="17" height="12" rx="3"/><path d="m4.5 8 7.5 5.5L19.5 8"/>',
 doc: '<path d="M7 3.5h7l4 4V20.5H7z"/><path d="M10 12h5M10 15.5h5"/>',
 suppr: '<path d="M5 7h14M9.5 7V4.5h5V7M7 7l1 12.5h8L17 7"/>',
 play: '<circle cx="12" cy="12" r="8.5"/><path d="m10.3 8.8 5 3.2-5 3.2z"/>',
 chev: '<path d="m9 6 6 6-6 6"/>', back: '<path d="m15 6-6 6 6 6"/>'
};

/* Polices au choix (fichiers dans fonts/, licence OFL) : la classe fo-<id> sur <html> change --fu et --fd */
const policeDe = p => !p.font || p.font === 'systeme' ? 'ronde' : p.font; /* « systeme » : ancien réglage par défaut */
const POLICES = [['ronde', 'Ronde', 'Celle de l’iPhone, en plus douce, par défaut'], ['sf', 'Système iPhone', 'Droite et neutre (SF Pro)'], ['barlow', 'Barlow', 'Sportive, l’ancienne'], ['inter', 'Inter', 'Nette et neutre'], ['nunito', 'Nunito', 'Ronde et légère'], ['dmsans', 'DM Sans', 'Moderne et légère'], ['outfit', 'Outfit', 'Géométrique, appli de sport'], ['jakarta', 'Plus Jakarta Sans', 'Élégante et chaleureuse']];
/* Applique le thème et les animations (appelé au démarrage, avant le premier affichage) */
function apply(p = get()) {
 const h = document.documentElement;
 h.classList.toggle('th-dark', p.theme === 'sombre'); h.classList.toggle('th-light', p.theme === 'clair');
 h.classList.toggle('no-motion', p.motion === 'off'); h.classList.toggle('gros', !!p.gros);
 POLICES.forEach(([k]) => h.classList.toggle('fo-' + k, policeDe(p) === k));
 const dark = p.theme === 'sombre' || (p.theme === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
 document.querySelectorAll('meta[name=theme-color]').forEach(m => { m.content = dark ? '#0E1411' : '#F1F2ED'; m.removeAttribute('media'); });
 window.NATIVE?.theme?.(dark);
}
apply();
// vibrations coupées : navigator.vibrate ne fait plus rien
const vib0 = navigator.vibrate?.bind(navigator);
navigator.vibrate = (...a) => get().vib && vib0 ? vib0(...a) : false;
/* Petits retours quand une action est réussie : vibration + son court (window.FB.go).
   scan = article lu, set = série faite, rest = fin du repos, done = séance enregistrée (plus marquant).
   Sons fabriqués sur place (Web Audio), discrets, en mode « ambiant » : ils suivent le bouton silencieux
   de l'iPhone et ne coupent pas la musique. Vibrations : moteur de l'iPhone dans l'app (native.js),
   navigator.vibrate sur Android ; Safari sur iPhone ne permet pas de vibrer depuis un site. */
let AC = null;
const ctx = () => {
 if (AC) return AC; const A = window.AudioContext || window.webkitAudioContext; if (!A) return null;
 try { if (navigator.audioSession) navigator.audioSession.type = 'ambient'; } catch (e) {}
 try { AC = new A(); } catch (e) { AC = null; } return AC;
};
// iPhone : le son ne peut démarrer qu'après un appui, on réveille le moteur au premier appui
const wake = () => { if (!get().son) return; const c = ctx(); if (c && c.state !== 'running') c.resume().catch(() => {}); };
['pointerdown', 'keydown'].forEach(t => document.addEventListener(t, wake, { capture: true, passive: true }));
// note : fréquence, début (s), durée (s), volume, forme
const note = (c, f, t0, d, v, type = 'sine') => {
 const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + t0;
 o.type = type; o.frequency.setValueAtTime(f, t);
 g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
 o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + d + 0.02);
};
const SONS = {
 scan: c => { note(c, 1760, 0, 0.09, 0.07); note(c, 2637, 0.005, 0.06, 0.02); },
 set: c => { note(c, 784, 0, 0.12, 0.07, 'triangle'); note(c, 1175, 0.07, 0.16, 0.07, 'triangle'); },
 rest: c => { note(c, 988, 0, 0.14, 0.08, 'triangle'); note(c, 988, 0.2, 0.2, 0.08, 'triangle'); },
 done: c => { [523, 659, 784].forEach((f, i) => note(c, f, i * 0.09, 0.22, 0.08, 'triangle')); note(c, 1047, 0.27, 0.6, 0.09, 'triangle'); note(c, 1568, 0.27, 0.5, 0.025); }
};
const VIB = { scan: 60, set: 30, rest: [200, 100, 200], done: [250, 120, 250] };
window.FB = {
 go(k) {
  if (k === 'done') window.NATIVE?.avis?.(); // dans l'app iPhone : demande d'avis d'Apple, rarement
  try { navigator.vibrate?.(VIB[k] || 30); } catch (e) {}
  if (!get().son || !SONS[k] || document.hidden) return;
  const c = ctx(); if (!c) return;
  const play = () => { try { SONS[k](c); } catch (e) {} };
  if (c.state === 'running') play(); else c.resume().then(play).catch(() => {});
 },
 canVib: () => !!window.NATIVE || ('vibrate' in navigator && !/iPhone|iPad|iPod/.test(navigator.userAgent) && !(navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1))
};

// animations réduites : les figures d'exercices restent sur leur position de départ
new MutationObserver(() => { if (document.documentElement.classList.contains('no-motion')) document.querySelectorAll('svg').forEach(s => s.pauseAnimations?.()); }).observe(document.documentElement, { childList: true, subtree: true });

const seg = (k, v, opts, label) => `<div class="seg" role="group" aria-label="${label}">${opts.map(([x, l]) => `<button data-rg="${k}" data-v="${x}" class="${v === x ? 'on' : ''}" aria-pressed="${v === x}">${l}</button>`).join('')}</div>`;
/* Ligne de réglage : une icône, le nom, un vrai interrupteur */
const sw = (k, on, ic, l, d, v) => `<button class="tf-sw" role="switch" aria-checked="${!!on}" data-rg="${k}" data-v="${v || (on ? '0' : '1')}"><span class="oi">${svg(ic)}</span><span class="grow"><b>${l}</b>${d ? `<small>${d}</small>` : ''}</span><i class="tf-swi" aria-hidden="true"></i></button>`;
const li = (attr, ic, l, d, cls = '') => `<button class="opt ux-opt ${cls}" ${attr}><span class="oi">${svg(ic)}</span><span class="grow"><b>${l}</b>${d ? `<small>${d}</small>` : ''}</span>${svg(IC.chev, 18)}</button>`;
/* E-mail tout prêt : la version et le téléphone aident à retrouver le problème, la personne voit tout avant d'envoyer */
const mesureCoupee = () => { try { return !!localStorage.getItem('tf_mes_off'); } catch (e) { return false; } };
const signaler = () => { const v = document.querySelector('script[src^="app.js"]')?.src.split('v=')[1] || '';
 return 'mailto:toqueforme@gmail.com?subject=' + encodeURIComponent('Toque & Forme : problème') + '&body=' + encodeURIComponent(`Ce que je faisais :\n\nCe qui s’est passé :\n\n\nVersion ${v} · ${navigator.userAgent}`); };
const lien = (href, ic, l, d) => `<a class="opt ux-opt" href="${href}"><span class="oi">${svg(ic)}</span><span class="grow"><b>${l}</b>${d ? `<small>${d}</small>` : ''}</span>${svg(IC.chev, 18)}</a>`;
/* Thème : trois petites vignettes de l'app */
const THEMES = [['clair', 'Clair'], ['sombre', 'Sombre'], ['auto', 'Système']];
const vign = v => `<div class="tf-ths" role="group" aria-label="Thème">${THEMES.map(([k, l]) => `<button class="tf-vth${v === k ? ' on' : ''}" data-rg="theme" data-v="${k}" aria-pressed="${v === k}"><span class="tf-thv t-${k}" aria-hidden="true">${(k === 'auto' ? ['clair', 'sombre'] : [k]).map(c => `<span class="tf-thp ${c}"><i></i><i></i><i></i><i></i></span>`).join('')}</span><span class="tf-thl">${l}</span></button>`).join('')}</div>`;
const RAP = [['repas', 'Le soir, si ma journée n’est pas complète', '20:30'], ['seance', 'Séance de sport du jour', '18:00'], ['courses', 'Préparer la liste (la veille des courses)', '10:00'], ['cuisine', 'Jour de cuisine', '10:00']];

function view() {
 const p = get(), S = MM()?.S || {}, me = window.MX?.me?.(), prof = S.mxp?.[me] || {}, fy = S.mxfoyer || {}, boss = !fy.owner || fy.owner === me, nat = !!window.NATIVE;
 let h = `${window.UX && window.MX?.ready?.() ? `<h2>${svg(IC.heart, 18)} Ce qui t’intéresse</h2><div class="card"><p class="mut" style="font-size:var(--t-s);margin:0 0 8px">L’app met en avant ce que tu coches.</p>${UX.butsHTML()}<p class="tf-lab">Ta barre en bas</p>${window.ONG ? ONG.html(prof.nav, UX.buts(), 'data-lm="ong"') : ''}<p class="mut" style="font-size:var(--t-s);margin:8px 0 0">Aujourd’hui reste toujours, puis 3 onglets au choix. Les autres pages restent dans ton profil.</p>${prof.nav?.length ? '<button class="tf-implnk" data-lm="ongauto">Revenir au choix automatique</button>' : ''}</div>` : ''}<h2>${svg(IC.sun, 18)} Apparence</h2><div class="card">
  <p class="tf-lab" style="margin-top:0">Thème</p>${vign(p.theme)}<p class="mut" style="font-size:var(--t-s);margin:8px 0 0">Système suit le réglage de ${APPAREIL()}.</p>
  <div class="tf-sws">${sw('motion', p.motion !== 'off', IC.mvt, 'Animations', 'Cartes qui glissent, figures d’exercices animées', p.motion !== 'off' ? 'off' : 'auto')}
  ${sw('vib', p.vib, IC.vibr, 'Vibrations', window.FB?.canVib?.() ? '' : 'Sur iPhone, elles marcheront dans l’app de l’App Store')}
  ${sw('son', p.son, IC.son, 'Sons de validation', `Article scanné, série faite, fin du repos. Rien si ${APPAREIL()} est en silencieux`)}</div>
  <p class="tf-lab">Police d’écriture</p><div class="tf-fonts" role="group" aria-label="Police d’écriture">${POLICES.map(([k, l, d]) => { const on = policeDe(p) === k; return `<button data-rg="font" data-v="${k}" class="tf-font fp-${k}${on ? ' on' : ''}" aria-pressed="${on}"><span class="tf-fa" aria-hidden="true">Aa</span><span class="grow"><b>${l}</b><small>${d} · 1 850 kcal</small></span></button>`; }).join('')}</div>
  <p class="mut" style="margin:6px 0 0;font-size:var(--t-s)">La taille du texte suit le réglage de ${APPAREIL()} (Réglages, Luminosité et affichage, Taille du texte).</p></div>`;
 h += `<h2>${svg(IC.bell, 18)} Rappels</h2><div class="card">${RAP.map(([k, l, d]) => `<div class="tf-rap"><span class="oi">${svg({ repas: IC.repas, seance: IC.disq, courses: IC.cart, cuisine: IC.feu }[k])}</span><label class="grow" for="rg-${k}">${l}</label><input type="time" id="rg-${k}" data-rgt="${k}" value="${esc(p.rap[k] || '')}" aria-label="Heure : ${l}"><button class="s ${p.rap[k] ? 'on' : ''}" data-rg="rap" data-k="${k}" data-d="${d}" role="switch" aria-checked="${!!p.rap[k]}" aria-label="${l}">${p.rap[k] ? 'Activé' : 'Activer'}</button></div>`).join('')}
  <p class="mut" style="margin:8px 0 0;font-size:var(--t-s)">${nat ? 'Rappels malins : ils ne partent que si c’est utile. Pas de rappel de séance si elle est déjà faite ; le soir, un conseil précis selon ce qui manque à ta journée. La fin du repos entre deux séries est toujours signalée.' : 'Les rappels fonctionneront dans l’app iPhone. Sur le site, seule la fin du repos est signalée, quand l’app est ouverte.'}</p></div>`;
const rest = +localStorage.getItem('mxrest') || 180, drives = window.RP?.drives?.() || window.RP?.DRIVES || [];
 h += `<h2>${svg(IC.wave, 18)} Muscu</h2><div class="card">
  <p class="tf-lab" style="margin-top:0">Repos entre les séries, par défaut</p>${seg('rest', String(rest), [['60', '1:00'], ['90', '1:30'], ['120', '2:00'], ['150', '2:30'], ['180', '3:00'], ['240', '4:00']], 'Repos par défaut')}
  <label class="row" style="gap:8px;align-items:center;margin-top:8px;font-size:var(--t-s)"><span class="mut">Autre durée</span><input id="rg-rest" inputmode="numeric" enterkeyhint="done" placeholder="ex. 2:45" value="${[60, 90, 120, 150, 180, 240].includes(rest) ? '' : `${Math.floor(rest / 60)}:${String(rest % 60).padStart(2, '0')}`}" style="width:96px" aria-label="Autre durée de repos, en minutes et secondes"></label>
  <p class="tf-lab">Objectif de pas par jour</p>${seg('pas', String(p.pas || 8000), [['6000', '6 000'], ['8000', '8 000'], ['10000', '10 000'], ['12000', '12 000']], 'Objectif de pas')}
  <div class="tf-sws">${sw('petits', p.petits, IC.disq, 'Petits disques', 'Charges qui montent de 1,25 kg au lieu de 2,5 kg, si ta salle a des disques de 0,625 kg')}</div></div>`;
 h += `<h2>${svg(IC.cart, 18)} Courses</h2><div class="card">
  <p class="tf-lab" style="margin-top:0">Jour où je cuisine</p>${seg('prep', p.prep === 'sam' ? 'sam' : 'dim', [['sam', 'Samedi'], ['dim', 'Dimanche']], 'Jour de préparation des repas')}
  <p class="mut" style="margin:6px 0 0;font-size:var(--t-s)">Le rappel « cuisine » suit ce jour. Les plats sont répartis du lundi au vendredi. Les soirs légers et les personnes de la semaine se règlent dans Repas.</p>
  <p class="tf-lab">Jour et rythme des courses</p>${(c => `<button class="tf-crsb" data-rp="crs"><span class="grow">${c?.set ? `<b>Courses ${esc(window.RP.rythme(c))}</b><small>Modifier</small>` : '<b>Pas de jour choisi</b><small>Une liste par semaine. Choisir mon jour et mon rythme</small>'}</span>›</button>`)(window.RP?.crs?.())}</div>`;
 const RPx = window.RP, moi = RPx?.profils?.().find(x => x.id === me);
 if (moi && RPx.GOUTS) h += `<h2>${svg(IC.heart, 18)} Mon alimentation</h2><div class="card">
  <p class="tf-lab" style="margin-top:0">Régime de ${esc(moi.name)}</p><div class="chips" style="flex-wrap:wrap;margin:0" role="group" aria-label="Mon régime">${RPx.GOUTS.map(([t, l]) => `<button data-rp="nogo" data-id="${esc(moi.id)}" data-v="${t}" class="${moi.nogo.includes(t) ? 'on' : ''}" aria-pressed="${moi.nogo.includes(t)}">${l}</button>`).join('')}</div>
  <p class="mut" style="margin:6px 0 0;font-size:var(--t-s)">Halal : aucun plat avec du porc n’est proposé (il reste une trentaine de plats variés), et la viande est notée « halal » dans la liste de courses. Les goûts des autres membres se règlent dans ton profil, « Goûts de chacun ».</p>
  ${RPx.goutsMots(moi)}${RPx.ingListe()}
  <p class="mut" style="margin:6px 0 0;font-size:var(--t-s)">Les plats avec un aliment que tu n’aimes pas passent en bas de la liste, ceux que tu adores en haut.</p></div>`;
 h += `<h2>${svg(IC.eye, 18)} Accessibilité</h2><div class="card">
  <div class="tf-sws">${sw('gros', p.gros, IC.grand, 'Grands boutons', 'Plus faciles à toucher')}</div>
  <p class="mut" style="margin:6px 0 0;font-size:var(--t-s)">Le texte suit la taille choisie dans les réglages de ${APPAREIL()}, et VoiceOver lit chaque bouton.</p></div>`;
 if (window.NATIVE) h += `<h2>${svg(IC.heart, 18)} Apple Santé</h2><div class="card"><p style="margin:0">Tes pas, tes courses et tes séances arrivent d’Apple Santé : réglages dans Objectifs.</p></div>`;
 h += `<h2>${svg(IC.user, 18)} Foyer</h2><div class="card">
  
  ${boss ? `<label class="tf-lab" for="rg-foyer" style="margin-top:0;display:block">Nom du foyer</label><div class="row"><input id="rg-foyer" maxlength="40" value="${esc(fy.nom || '')}" placeholder="Ex. Famille Martin" autocomplete="off" enterkeyhint="done"><button class="p" data-rg="foyer">OK</button></div>`
   : `<p class="tf-lab" style="margin-top:0">Nom du foyer</p><p style="margin:0">${esc(fy.nom || 'Sans nom')}</p><p class="mut" style="margin:4px 0 0;font-size:var(--t-s)">Seul le responsable du foyer peut le renommer.</p>`}
  <p class="mut" style="margin:8px 0 0;font-size:var(--t-s)">Ton prénom, ton objectif, tes portions et l’ajout d’un enfant ou d’un adulte : dans Objectifs, « Foyer ».</p>
  <button class="s" style="margin-top:10px" data-lm="tab" data-t="obj">Ouvrir Objectifs</button></div>`;
 h += `<h2>${svg(IC.data, 18)} Mes données</h2><div class="card ux-list tf-rgl">
  ${li('data-mx="export"', IC.share, 'Exporter mon historique')}
  ${li('data-lm="tab" data-t="obj"', IC.user, 'Gérer le foyer et les profils')}
  ${window.AB ? li('data-ab="open"', IC.star, 'Mon abonnement') : ''}
  ${li('data-mx="delp"', IC.suppr, 'Supprimer mon profil et mes données', '', 'tf-dang')}
  ${MM()?.tf ? li('data-rg="delacc"', IC.suppr, 'Supprimer mon compte', '', 'tf-dang') : ''}</div>`;
 if (MM()?.tf) h += `<div class="card"><div class="tf-sws">${sw('mesure', !mesureCoupee(), IC.data, 'Compter mes visites', 'Sans lien avec ton compte : pour savoir si l’app sert d’une semaine à l’autre')}</div></div>`;
 h += `<h2>${svg(IC.help, 18)} Aide</h2><div class="card ux-list tf-rgl">
  ${li('data-rg="tuto"', IC.play, 'Revoir la visite de l’app')}
  ${lien(signaler(), IC.mail, 'Signaler un problème', 'Par e-mail à toqueforme@gmail.com')}
  ${[['confidentialite', 'Confidentialité'], ['conditions', 'Conditions d’utilisation'], ['cgv', 'Conditions de vente'], ['mentions-legales', 'Mentions légales']].map(([f, l]) => lien(f + '.html', IC.doc, l)).join('')}</div>`;
 if (MM()?.tf && window.PT) h += window.PT.reglages();
 return pages(h);
}

/* Réglages en 5 pages : la liste d'abord, puis une page par thème */
let SEC = null;
const PAGES = [
 ['moi', IC.user, 'Moi et mon foyer', 'Ce qui t’intéresse, onglets, régime, foyer', /Ce qui t’intéresse|Mon alimentation|Foyer<\/h2>|Apple Santé/],
 ['vue', IC.sun, 'Apparence et confort', 'Thème, animations, sons, grands boutons', /Apparence<\/h2>|Accessibilité<\/h2>/],
 ['rap', IC.bell, 'Rappels', 'Repas, séance, liste, jour de cuisine', /Rappels<\/h2>/],
 ['mc', IC.cart, 'Muscu et courses', 'Repos, pas, charges, jour de cuisine', /Muscu<\/h2>|Courses<\/h2>/],
 ['ptg', IC.share, 'Partages reçus', 'Une séance ou des plats qu’on t’a envoyés', /Partages reçus<\/h2>/],
 ['cpt', IC.data, 'Compte et aide', 'Mes données, nous écrire', /Mes données<\/h2>|Aide<\/h2>/]
];
function pages(h) {
 const parts = h.split(/(?=<h2>)/), pg = PAGES.find(x => x[0] === SEC);
 if (!pg) return `<div class="card ux-list tf-rgl">${window.AB ? `<button class="opt ux-opt tf-rgabo" data-ab="open"><span class="oi">${svg(IC.star || IC.heart)}</span><span class="grow"><b>Mon abonnement</b><small>${AB.premium && window.NATIVE ? 'Toque & Forme+ : gérer, changer de formule' : 'Gratuit, Solo, Famille ou Coach'}</small></span>${svg(IC.chev, 18)}</button>` : ''}${window.AB?.soutien ? li('data-ab="soutien"', IC.heart, 'Soutenir l’app', 'Un merci facultatif') : ''}${PAGES.map(([k, ic, t, d]) => `<button class="opt ux-opt" data-rg="sec" data-v="${k}"><span class="oi">${svg(ic)}</span><span class="grow"><b>${t}</b><small>${d}</small></span>${svg(IC.chev, 18)}</button>`).join('')}</div>`;
 return `<button class="s tf-back" data-rg="sec" data-v="">${svg(IC.back, 18)} Réglages</button><h2 class="tf-rgt">${pg[2]}</h2>${parts.filter(x => pg[4].test(x)).join('')}`;
}

/* Rappels intelligents : au lieu d'une alarme fixe, des notifications datées pour les 7 prochains jours,
   recalculées à chaque fois qu'on quitte l'app. Aujourd'hui : rien si c'est déjà fait, sinon un conseil précis. */
const SOIR = ['Deux minutes pour noter ta journée ?', 'Note ton dîner et ta journée est complète.', 'Un coup d’œil à ta journée avant de dormir ?', 'Ta journée t’attend : 3 cases à cocher.'];
function remList(p = get(), now = new Date()) {
 const X = window.MX, U = window.UX, L = [], z2 = n => String(n).padStart(2, '0'), ymd = d => `${d.getFullYear()}-${z2(d.getMonth() + 1)}-${z2(d.getDate())}`;
 const td = ymd(now), st = X?.jourStat?.(td), tr = X?.data ? (MM()?.S?.mxp?.[X.me()]?.train?.days || []) : [];
 const RP = window.RP, pl = RP?.plan?.(RP.curWeek?.()), cuitTout = pl && pl.d.length && pl.d.every(id => pl.k.includes(id)), restants = RP?.restants?.(RP.curWeek?.()) || 0;
 RAP.forEach(([k], ki) => { const t = p.rap[k]; if (!t) return; const [hh, mm] = t.split(':').map(Number);
  for (let j = 0; j < 7; j++) {
   const d = new Date(now); d.setDate(d.getDate() + j); d.setHours(hh, mm, 0, 0); if (d <= now) continue;
   const wd = d.getDay(), today = j === 0; let body = '';
   if (window.AB && !AB.can()) { if (k === 'cuisine' && wd !== (p.prep === 'sam' ? 6 : 0) || k === 'courses' && wd !== (p.prep === 'sam' ? 5 : 6)) continue; body = { repas: SOIR[(d.getDate() + ki) % SOIR.length], seance: 'C’est l’heure de ta séance.', cuisine: 'C’est le jour de cuisiner.', courses: 'C’est le jour des courses.' }[k] || ''; } /* rappels simples en gratuit, intelligents avec Toque & Forme+ */
   else if (k === 'repas') {
    if (today && st) {
     if (st.manger) continue;
     const left = X.left?.() || {}, sg = X.sug?.();
     body = st.meals < 2 ? 'Tu n’as pas encore noté tes repas aujourd’hui. Deux minutes suffisent.'
      : st.goal === 'prendre' && left.kcal > 300 ? `Il te manque ${Math.round(left.kcal)} kcal aujourd’hui : une collation et c’est bon.`
      : !st.protOk && left.p > 10 ? `Il te manque ${Math.round(left.p)} g de protéines aujourd’hui.${sg ? ` Idée : ${sg.q} de ${sg.name}.` : ''}`
      : 'Note ton dîner et ta journée est complète.';
    } else body = wd === 0 && d.getHours() >= 17 ? 'Ta semaine en 30 secondes est prête : jours réussis, records, et ce que le coach te propose.' : SOIR[(d.getDate() + ki) % SOIR.length];
   } else if (k === 'seance') {
    if (U?.has && !U.has('muscu')) continue;
    if (tr.length && tr.length < 7 && !tr.includes(wd)) continue;
    if (today && (st?.seance || st?.sport)) continue;
    const s = window.MU?.today?.(); body = s && !s.libre ? `Ta séance du jour : ${s.n.split(' · ')[0]}, environ ${s.min} min.` : 'C’est l’heure de bouger : même 20 minutes comptent.';
   } else if (k === 'cuisine') {
    if (wd !== (p.prep === 'sam' ? 6 : 0)) continue;
    if (j < 6 && cuitTout) continue;
    body = 'C’est le jour de cuisiner : ton plan de cuisson pas à pas t’attend.';
   } else if (k === 'courses') {
    /* la veille des courses : jour choisi par le foyer (toutes les 2 à 4 semaines, seulement la veille d'un jour de courses), sinon la veille de la cuisine */
    const c = RP?.crs?.(), dm = new Date(d); dm.setDate(dm.getDate() + 1); const dmy = ymd(dm);
    if (c?.set ? wd !== (c.j + 6) % 7 || (c.n > 1 && RP.tripOf(dmy) !== dmy) : wd !== (p.prep === 'sam' ? 5 : 6)) continue;
    let n = restants; if (c?.set) { const mon = new Date(dm); do mon.setDate(mon.getDate() + 1); while (mon.getDay() !== 1); n = RP.restants(ymd(mon)) || 0; }
    if (j < 6 && pl?.d.length && !n) continue;
    body = pl?.d.length && n ? `Courses demain : ${n} article${n > 1 ? 's' : ''} sur ta liste.` : 'Prépare tes prochains plats : la liste se fait toute seule.';
   }
   L.push({ id: 7200 + ki * 10 + j, at: d.getTime(), body });
  } });
 return L;
}
function reminders(p = get()) {
 const N = window.NATIVE; if (!N) return;
 if (N.plan) N.plan(remList(p)); else if (N.reminders) N.reminders([]);
}
/* Recalculés quand on quitte l'app (le rappel du soir sait alors ce qui manque) et au démarrage */
document.addEventListener('visibilitychange', () => { if (document.hidden) reminders(); });
setTimeout(() => reminders(), 4000);

document.addEventListener('click', e => {
 const b = e.target.closest('[data-rg]'); if (!b) return;
 const a = b.dataset.rg, p = get(), m = MM();
 if (a === 'sec') { SEC = b.dataset.v || null; m?.rerender?.(); scrollTo(0, 0); return; }
 if (a === 'font') { p.font = b.dataset.v; put(p); m?.rerender?.(); m?.toast?.(`Police : ${POLICES.find(x => x[0] === p.font)?.[1] || ''}`); }
 else if (a === 'theme' || a === 'motion') { p[a] = b.dataset.v; put(p); m?.rerender?.(); }
 else if (a === 'vib') { p.vib = b.dataset.v === '1'; put(p); m?.rerender?.(); if (p.vib) navigator.vibrate?.(30); }
 else if (a === 'son') { p.son = b.dataset.v === '1'; put(p); m?.rerender?.(); if (p.son) window.FB?.go('set'); }
 else if (a === 'rap') { const k = b.dataset.k, inp = document.getElementById('rg-' + k); p.rap[k] = p.rap[k] ? '' : (inp?.value || b.dataset.d); put(p); reminders(p); m?.rerender?.(); m?.toast?.(p.rap[k] ? `Rappel activé à ${p.rap[k].replace(':', ' h ')}` : 'Rappel désactivé'); }
 else if (a === 'nom') { const v = ($('#rg-nom')?.value || '').trim().slice(0, 30), me = window.MX?.me?.(); if (!v) return m?.toast?.('Écris ton prénom'); if (!me) return; m?.setMany?.({ [`mxp.${me}.name`]: v }); m?.toast?.('Prénom enregistré'); }
 else if (a === 'foyer') { const v = ($('#rg-foyer')?.value || '').trim().slice(0, 40), me = window.MX?.me?.(), fy = m?.S?.mxfoyer || {}; if (fy.owner && fy.owner !== me) return; m?.setMany?.({ 'mxfoyer.nom': v || undefined, ...(fy.owner ? {} : { 'mxfoyer.owner': me }) }); m?.toast?.('Nom du foyer enregistré'); }
 else if (a === 'drvadd') { const n = ($('#rg-dn')?.value || '').trim().slice(0, 30); let u = ($('#rg-du')?.value || '').trim().replace(/\s/g, ''); if (u && !/^https?:\/\//i.test(u)) u = 'https://' + u; if (!n) { m?.toast?.('Écris le nom du site'); return $('#rg-dn')?.focus(); } if (!/^https?:\/\/[^/]+\.[a-z]{2,}/i.test(u)) { m?.toast?.('Lien incomplet, par ex. lidl.fr'); return $('#rg-du')?.focus(); } const id = 'd' + Date.now().toString(36); m?.setMany?.({ [`mxdrv.${id}`]: { n, u: u.slice(0, 300), t: Date.now() } }); m?.toast?.(`${n} ajouté à tes drives`); }
 else if (a === 'drvdel') { const i = +b.dataset.i, id = b.dataset.id, was = m?.S?.mxdrv?.[id], pd = p.drive; m?.setMany?.({ [`mxdrv.${id}`]: undefined }); if (p.drive === i) p.drive = null; else if (p.drive > i) p.drive--; put(p); m?.toast?.('Site retiré', was ? { label: 'Annuler', fn: () => { m?.setMany?.({ [`mxdrv.${id}`]: was }); p.drive = pd; put(p); m?.rerender?.(); } } : undefined); }
 else if (a === 'prep') { p.prep = b.dataset.v; put(p); reminders(p); m?.rerender?.(); m?.toast?.(`Cuisine le ${p.prep === 'sam' ? 'samedi' : 'dimanche'}`); }
 else if (a === 'pas') { p.pas = +b.dataset.v; put(p); m?.rerender?.(); }
 else if (a === 'rest') { try { localStorage.setItem('mxrest', b.dataset.v); } catch (e) {} m?.rerender?.(); m?.toast?.('Repos par défaut enregistré'); }
 else if (a === 'petits' || a === 'gros') { p[a] = b.dataset.v === '1'; put(p); m?.rerender?.(); }
 else if (a === 'drive') { const i = +b.dataset.v; p.drive = p.drive === i ? null : i; put(p); m?.rerender?.(); }
 else if (a === 'delacc') { if (b.dataset.arm !== '1') { const t = b.querySelector('b') || b; b.dataset.arm = '1'; t.textContent = 'Appuie encore : tout sera effacé'; setTimeout(() => { b.dataset.arm = ''; t.textContent = 'Supprimer mon compte'; }, 4000); return; } m?.tf?.deleteAccount?.().catch(err => m?.toast?.('Suppression impossible : ' + err.message)); }
 else if (a === 'mesure') { try { b.dataset.v === '1' ? localStorage.removeItem('tf_mes_off') : (localStorage.setItem('tf_mes_off', '1'), localStorage.removeItem('tf_mes')); } catch (x) {} m?.rerender?.(); }
 else if (a === 'tuto') { m?.go?.('jour'); setTimeout(() => window.TU?.start?.(), 200); }
});
const restLibre = v => { const t = String(v || '').trim(), m = t.match(/^(\d{1,2})\s*[:h'.,m]\s*(\d{1,2})?/), n = m ? +m[1] * 60 + (+m[2] || 0) : +t > 0 ? (+t <= 10 ? +t * 60 : +t) : 0; return n >= 10 && n <= 900 ? Math.round(n) : 0; };
document.addEventListener('change', e => { if (e.target.id === 'rg-rest') { const n = restLibre(e.target.value); if (!n) return window.MM?.toast?.('Durée entre 0:10 et 15:00, par ex. 2:45'); try { localStorage.setItem('mxrest', String(n)); } catch (x) {} window.MM?.rerender?.(); window.MM?.toast?.(`Repos par défaut : ${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}`); return; } });
document.addEventListener('change', e => { const k = e.target.dataset?.rgt; if (!k) return; const p = get(); if (p.rap[k]) { p.rap[k] = e.target.value; put(p); reminders(p); } });
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'rg-rest') e.target.blur(); if (e.key === 'Enter' && (e.target.id === 'rg-du' || e.target.id === 'rg-dn')) document.querySelector('[data-rg=drvadd]')?.click(); if (e.key === 'Enter' && e.target.id === 'rg-nom') document.querySelector('[data-rg=nom]')?.click(); if (e.key === 'Enter' && e.target.id === 'rg-foyer') document.querySelector('[data-rg=foyer]')?.click(); });
matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', () => apply());
// revenir sur la liste des réglages quand on change d'onglet
document.addEventListener('click', e => { if (e.target.closest('[data-lm=tab],[data-ux=mreg]')) SEC = null; }, true);

window.RG = { view, apply, get, remList, reminders };
})();
