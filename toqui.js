/* Toqui, le coach IA : une discussion qui écrit un programme ou ajuste celui qu'on suit.
   Fonction serveur « toqui » (Claude, l'IA d'Anthropic). La carte n'apparaît que quand le serveur dit oui pour ce compte.
   La discussion reste sur le téléphone ; rien n'est changé au programme sans que la personne touche le bouton. */
(() => {
'use strict';
const $ = s => document.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const lire = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } };
const ecrire = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
const me = () => window.MX?.me?.() || '';
const profil = () => window.MX?.profil?.() || {};
const accord = () => !!profil().toqui?.ok;
const mineur = () => { const a = +profil().age; return a > 0 && a < 18; };
const tq = n => window.MASC?.rond('toqui', { fond: '#DDE6F5' }, n).replace('<svg ', '<svg aria-hidden="true" focusable="false" ') || '';
const ico = d => `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;

let ETAT = lire('tf_toqui_etat', null), vu = 0, ouvert = false, attend = false, erreur = '';
const H = () => lire('tf_toqui_' + me(), []);
const garder = l => ecrire('tf_toqui_' + me(), l.slice(-30));

const ERR = { 'hors-ligne': 'Pas de connexion : Toqui a besoin d’internet.', jour: 'Tu as utilisé tes 10 messages du jour. On se retrouve demain.', mois: 'Tu as utilisé tes 100 messages du mois.', reserve: 'Toqui est réservé à quelques comptes pour le moment.', connexion: 'Ta connexion a expiré. Reconnecte-toi puis réessaie.', trop_long: 'C’est trop long pour moi. Raccourcis ton message.', occupe: 'Toqui est très demandé. Réessaie dans un instant.' };
async function appel(body, ms) {
 const f = window.MM?.fn; if (!f?.url || navigator.onLine === false) throw new Error('hors-ligne');
 const ac = new AbortController(), t = setTimeout(() => ac.abort(), ms);
 try {
  const r = await fetch(`${f.url}/functions/v1/toqui`, { signal: ac.signal, method: 'POST', headers: { 'Content-Type': 'application/json', apikey: f.key, Authorization: 'Bearer ' + (await f.token?.().catch(() => f.key) || f.key) }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({})); if (!r.ok || j.erreur) throw new Error(j.erreur || 'http ' + r.status); return j;
 } finally { clearTimeout(t); }
}
const actif = () => !!(ETAT?.actif && ETAT?.autorise && ETAT.qui === me() && !mineur());
function etat() {
 if (!me() || Date.now() - vu < (actif() ? 6e5 : 6e4)) return; vu = Date.now();
 appel({ etat: true }, 8000).then(j => { const avant = actif(), su = ETAT?.qui === me(); ETAT = { ...j, qui: me() }; ecrire('tf_toqui_etat', ETAT); /* première réponse : afficher aussi « bientôt disponible » */ if (!su || avant !== actif()) window.MM?.rerender?.(); }).catch(() => {});
}
const carte = () => { etat();
 /* Comptes sans accès : on annonce Toqui, sans bouton. Rien avant la réponse du serveur, ni pour un mineur. */
 if (!actif()) return ETAT && ETAT.qui === me() && !mineur() ? `<div class="tq-bientot">${tq(44)}<span><b>Toqui, le coach IA</b><span>Bientôt disponible.</span></span></div>` : '';
 return `<button class="tq-carte" data-tq="ouvrir">${tq(56)}<span><small>Coach IA</small><b>Toqui, ton coach</b><span>Un programme fait pour toi, qu’il ajuste quand ta semaine change.</span></span></button>`; };

/* ---------- La feuille ---------- */
const ligne = x => `${x.series} × ${x.min === x.max ? x.min : `${x.min}-${x.max}`}${x.secondes ? ' s' : ''}`;
function vProgramme(p, i, fait) {
 return `<div class="tq-prop"><small>Programme proposé</small><b>${esc(p.nom)}</b>${p.pourquoi ? `<p>${esc(p.pourquoi)}</p>` : ''}
  ${p.seances.map((s, k) => `<details${k ? '' : ' open'}><summary>${k + 1}. ${esc(s.nom)}</summary><ul>${s.exercices.map(x => `<li><span>${esc(x.nom)}</span><b>${ligne(x)}</b></li>`).join('')}</ul></details>`).join('')}
  ${fait ? `<p class="mut">${fait === 'oui' ? 'Programme adopté.' : 'Gardé comme avant.'}</p>` : `<button class="tq-oui" data-tq="adopter" data-i="${i}">Adopter ce programme</button><button class="tq-non" data-tq="non" data-i="${i}">Garder comme avant</button>`}</div>`;
}
function vChangements(l, i, fait) {
 return `<div class="tq-prop"><small>Changement proposé</small>${l.map(c => `<p><span class="mut">Séance ${c.seance} · <s>${esc(c.ancien)}</s></span><br><b>${esc(c.nom)} · ${ligne(c)}</b></p>`).join('')}
  ${fait ? `<p class="mut">${fait === 'oui' ? 'C’est changé.' : 'Gardé comme avant.'}</p>` : `<button class="tq-oui" data-tq="appliquer" data-i="${i}">Appliquer</button><button class="tq-non" data-tq="non" data-i="${i}">Garder comme avant</button>`}</div>`;
}
const DEBUTS = ['Fais-moi un programme', 'Ajuste mon programme', 'J’ai moins de temps'];
function dessine() {
 if (!ouvert) return;
 const tete = `<div class="tq-tete"><button data-tq="fermer" aria-label="Fermer">${ico('<path d="m15 6-6 6 6 6"/>')}</button>${tq(44)}<div><h2 id="tq-titre">Toqui</h2><small>Ton coach · une IA</small></div></div>`;
 if (!accord()) {
  $('#toqui').innerHTML = `${tete}<div class="tq-fil"><div class="tq-prop"><b>Avant de commencer</b>
   <p>Toqui est une IA (Claude, d’Anthropic, aux États-Unis). Pour te répondre, on lui envoie tes messages, ton objectif, ton âge, ton sexe et ton programme. Ni ton nom, ni ton e-mail, ni ton poids.</p>
   <p>Si tu lui parles d’une douleur ou d’une blessure, c’est une information sur ta santé : elle lui est envoyée aussi.</p>
   <p>Toqui est réservé aux adultes : en acceptant, tu confirmes avoir 18 ans ou plus.</p>
   <p>La discussion reste sur ton téléphone. Toqui peut se tromper et ne remplace pas un médecin.</p>
   <p><a href="confidentialite.html" target="_blank" rel="noopener">Politique de confidentialité</a></p>
   <button class="tq-oui" data-tq="accord">J’accepte et je commence</button><button class="tq-non" data-tq="fermer">Pas maintenant</button></div></div>`;
  return;
 }
 const l = H(), dernier = l[l.length - 1];
 const choix = attend ? [] : !l.length ? DEBUTS : dernier?.r === 'toqui' ? dernier.choix || [] : [];
 $('#toqui').innerHTML = `${tete}<div class="tq-fil" id="tq-fil" aria-live="polite">
  <p class="tq-b">Salut, moi c’est Toqui. Dis-moi ce que tu veux : muscu, course, Hyrox, à la maison. Je peux aussi ajuster le programme que tu suis.</p>
  ${l.map((m, i) => `<p class="tq-b${m.r === 'moi' ? ' tq-moi' : ''}">${esc(m.t)}</p>${m.changements?.length ? vChangements(m.changements, i, m.fait) : ''}${m.programme ? vProgramme(m.programme, i, m.fait) : ''}`).join('')}
  ${attend ? '<p class="tq-b mut">Toqui réfléchit…</p>' : ''}${erreur ? `<p class="tq-err" role="alert">${esc(erreur)}</p>` : ''}
  ${choix.length ? `<div class="tq-choix">${choix.map(c => `<button data-tq="choix" data-v="${esc(c)}">${esc(c)}</button>`).join('')}</div>` : ''}
  <button class="tq-lien" data-tq="retirer">Retirer mon accord et effacer la discussion</button></div>
  <form class="tq-saisie" id="tq-form"><input id="tq-in" aria-label="Ton message à Toqui" placeholder="Écris à Toqui" maxlength="500" autocomplete="off" enterkeyhint="send"><button aria-label="Envoyer" ${attend ? 'disabled' : ''}>${ico('<path d="M12 19V5M5 12l7-7 7 7"/>')}</button></form>`;
 const f = $('#tq-fil'); f.scrollTop = f.scrollHeight;
}
async function envoyer(texte) {
 texte = String(texte || '').trim().slice(0, 500); if (!texte || attend || !accord()) return;
 const l = H(); l.push({ r: 'moi', t: texte }); garder(l); attend = true; erreur = ''; dessine();
 const p = profil(), qui = me();
 try {
  const j = await appel({
   messages: l.slice(-12).map(m => ({ r: m.r, t: m.t + (m.programme ? ` [programme proposé : ${m.programme.nom}]` : '') })),
   profil: { objectif: p.goal || '', age: p.age || '', sexe: p.sex || '' },
   programme: window.MU.toqui.programme(), biblio: window.MU.toqui.biblio(),
  }, 120000);
  const s = lire('tf_toqui_' + qui, []); s.push({ r: 'toqui', t: j.message, choix: j.choix, changements: j.changements, programme: j.programme }); ecrire('tf_toqui_' + qui, s.slice(-30));
 } catch (e) {
  erreur = ERR[e.message] || 'Toqui n’a pas pu répondre. Réessaie dans un instant.';
  const s = lire('tf_toqui_' + qui, []); if (s[s.length - 1]?.r === 'moi') { s.pop(); ecrire('tf_toqui_' + qui, s); }
  attend = false; dessine(); const i = $('#tq-in'); if (i) i.value = texte; return;
 }
 attend = false; dessine();
}
function ouvrir() { ouvert = true; erreur = ''; $('#toqui').classList.add('on'); document.body.style.overflow = 'hidden'; dessine(); }
function fermer() { ouvert = false; $('#toqui').classList.remove('on'); document.body.style.overflow = ''; window.MM?.rerender?.(); }
const fini = (i, v) => { const l = H(); if (l[i]) { l[i].fait = v; garder(l); } dessine(); };

document.body.insertAdjacentHTML('beforeend', '<div id="toqui" role="dialog" aria-modal="true" aria-label="Toqui, ton coach"></div>');
document.addEventListener('click', e => {
 const b = e.target.closest('[data-tq]'); if (!b) return; const a = b.dataset.tq, i = +b.dataset.i, m = H()[i];
 if (a === 'ouvrir') ouvrir(); else if (a === 'fermer') fermer();
 else if (a === 'accord') { window.MM.setMany({ [`mxp.${me()}.toqui`]: { ok: 1, at: new Date().toISOString() } }); setTimeout(dessine, 0); }
 else if (a === 'retirer') { if (!confirm('Retirer ton accord et effacer la discussion ?')) return; window.MM.setMany({ [`mxp.${me()}.toqui`]: undefined }); ecrire('tf_toqui_' + me(), []); setTimeout(fermer, 0); }
 else if (a === 'choix') envoyer(b.dataset.v);
 else if (a === 'non') fini(i, 'non');
 else if (a === 'adopter' && m?.programme) { if (window.MU.toqui.installer(m.programme)) fini(i, 'oui'); }
 else if (a === 'appliquer' && m?.changements) { if (window.MU.toqui.changer(m.changements)) fini(i, 'oui'); else { erreur = 'Je ne retrouve plus cet exercice dans ton programme.'; dessine(); } }
});
document.addEventListener('submit', e => { if (e.target.id !== 'tq-form') return; e.preventDefault(); envoyer($('#tq-in').value); });
document.addEventListener('keydown', e => { if (ouvert && e.key === 'Escape') fermer(); });
window.TQ = { carte, ouvrir };
})();
