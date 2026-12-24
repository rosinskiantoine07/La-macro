/* Toque & Forme — passerelle vers les fonctions natives de l'iPhone, active seulement dans l'app iOS (Capacitor).
   Dans le navigateur (GitHub Pages), window.NATIVE vaut null et l'app garde son fonctionnement web.
   Les extensions natives sont appelées par leur nom (registerPlugin), sans outil de compilation. */
(() => {
'use strict';
const C = window.Capacitor;
if (!C?.isNativePlatform?.()) { window.NATIVE = null; return; }
// Sans outil de compilation, le pont d'iPhone ne fournit que C.Plugins.<nom> (registerPlugin vient de @capacitor/core)
const P = n => C.Plugins?.[n] || C.registerPlugin?.(n) || {};
const Haptics = P('Haptics'), Notif = P('LocalNotifications'), Share = P('Share'), Scanner = P('CapacitorBarcodeScanner'), Health = P('Health'), App = P('App'), StatusBar = P('StatusBar'), Purchases = P('Purchases'), Review = P('InAppReview');
document.documentElement.classList.add('native');
// Dans l'app, location.origin vaut capacitor://localhost : les liens envoyés à d'autres (invitation, partage) pointent vers le site
window.APP_URL = 'https://rosinskiantoine07.github.io/La-macro/';

// Vibrations → retour haptique d'iPhone (navigator.vibrate n'existe pas sur iOS)
navigator.vibrate = pattern => { const ms = Array.isArray(pattern) ? pattern[0] : pattern; (ms >= 150 ? Haptics.notification({ type: 'SUCCESS' }) : Haptics.impact({ style: ms >= 50 ? 'MEDIUM' : 'LIGHT' })).catch(() => {}); return true; };
// Feuille de partage native
navigator.share = d => Share.share({ title: d.title, text: d.text, url: d.url, dialogTitle: d.title });

// Barre d'état : suit le mode clair / sombre
const dark = matchMedia('(prefers-color-scheme: dark)');
let forced = null; // réglage Thème de l'app : null = comme l'iPhone
const bar = () => StatusBar.setStyle({ style: (forced ?? dark.matches) ? 'DARK' : 'LIGHT' }).catch(() => {});
bar(); dark.addEventListener?.('change', bar);

const ymd = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const sum = async (dataType, start, end) => { const r = await Health.queryAggregated({ dataType, startDate: start.toISOString(), endDate: end.toISOString(), bucket: 'day', aggregation: 'sum' }); return Math.round((r.samples || []).reduce((a, s) => a + (+s.value || 0), 0)); };

/* Demande d'avis : après 14 jours et 7 jours d'utilisation, à la fin d'une action réussie, au plus une fois tous les 4 mois.
   C'est la fenêtre d'Apple (refusable ; Apple décide de l'afficher, 3 fois par an au plus). Aucun tri selon la satisfaction. */
const avisLire = () => { try { return JSON.parse(localStorage.getItem('tf_noter')) || {}; } catch (e) { return {}; } };
const avisEcrire = v => { try { localStorage.setItem('tf_noter', JSON.stringify(v)); } catch (e) {} };
const jourUtilise = () => { const v = avisLire(), t = ymd(new Date()); if (v.dernier === t) return; avisEcrire({ ...v, debut: v.debut || Date.now(), dernier: t, jours: (v.jours || 0) + 1 }); };
jourUtilise();
let avisEnAttente = false;

window.NATIVE = {
 platform: 'ios',
 avis(delai = 2500) {
  const v = avisLire(), J = 864e5;
  if (avisEnAttente || !(v.jours >= 7) || Date.now() - v.debut < 14 * J || (v.demande && Date.now() - v.demande < 120 * J)) return;
  avisEnAttente = true;
  setTimeout(async () => { avisEnAttente = false; if (document.hidden) return; try { await Review.requestReview(); avisEcrire({ ...avisLire(), demande: Date.now() }); } catch (e) {} }, delai);
 },
 // Scanner de codes-barres d'Apple (plein écran). Renvoie le code, ou '' si annulé.
 async scan() { try { const r = await Scanner.scanBarcode({ hint: 17, scanInstructions: 'Vise le code-barres du produit', scanButton: false, scanText: ' ', cameraDirection: 1, scanOrientation: 3 }); return String(r?.ScanResult || '').replace(/\D/g, ''); } catch (e) { return ''; } },
 // Notification à la fin du repos, même si l'app est en arrière-plan
 async restAt(endMs, text) {
  try { const p = await Notif.checkPermissions(); if (p.display !== 'granted') { const q = await Notif.requestPermissions(); if (q.display !== 'granted') return; }
   await Notif.cancel({ notifications: [{ id: 7001 }] }).catch(() => {});
   await Notif.schedule({ notifications: [{ id: 7001, title: 'Toque & Forme', body: text || 'Repos terminé : à toi !', schedule: { at: new Date(endMs), allowWhileIdle: true } }] });
  } catch (e) {}
 },
 theme(isDark) { forced = isDark; bar(); },
 // Rappels choisis dans Réglages : chaque jour (ou chaque samedi) à heure fixe. ids 7100-7199
 async reminders(list) {
  try { await Notif.cancel({ notifications: [0, 1, 2, 3, 4, 5, 10, 11, 12, 13, 14, 15].map(i => ({ id: 7100 + i })) }).catch(() => {});
   if (!list.length) return;
   const p = await Notif.checkPermissions(); if (p.display !== 'granted') { const q = await Notif.requestPermissions(); if (q.display !== 'granted') return; }
   await Notif.schedule({ notifications: list.map(r => ({ id: r.id, title: 'Toque & Forme', body: r.body, schedule: r.at ? { at: new Date(r.at), allowWhileIdle: true } : { on: { hour: r.hour, minute: r.minute, ...(r.weekday ? { weekday: r.weekday } : {}) }, allowWhileIdle: true } })) });
  } catch (e) {}
 },
 // Rappels intelligents : notifications datées des 7 prochains jours (ids 7200-7299), recalculées quand on quitte l'app
 async plan(list) {
  try { await Notif.cancel({ notifications: [...[0, 1, 2, 3, 4, 5].map(i => 7100 + i), ...Array.from({ length: 100 }, (_, i) => 7200 + i)].map(id => ({ id })) }).catch(() => {});
   if (!list.length) return;
   const p = await Notif.checkPermissions(); if (p.display !== 'granted') { const q = await Notif.requestPermissions(); if (q.display !== 'granted') return; }
   await Notif.schedule({ notifications: list.map(r => ({ id: r.id, title: 'Toque & Forme', body: r.body, schedule: { at: new Date(r.at), allowWhileIdle: true } })) });
  } catch (e) {}
 },
 // Rendez-vous avec un coach : la veille et une heure avant (ids 7400-7439)
 async rdv(list) {
  try { await Notif.cancel({ notifications: Array.from({ length: 40 }, (_, i) => ({ id: 7400 + i })) }).catch(() => {});
   if (!list.length) return;
   const p = await Notif.checkPermissions(); if (p.display !== 'granted') { const q = await Notif.requestPermissions(); if (q.display !== 'granted') return; }
   await Notif.schedule({ notifications: list.map(r => ({ id: r.id, title: 'Toque & Forme', body: r.body, schedule: { at: new Date(r.at), allowWhileIdle: true } })) });
  } catch (e) {}
 },
 restCancel() { Notif.cancel({ notifications: [{ id: 7001 }] }).catch(() => {}); },
 /* Abonnement Toque & Forme+ : achats intégrés Apple via RevenueCat (règle 3.1.1 : aucun autre moyen de paiement dans l'app) */
 store: {
  ready: false,
  async configure(apiKey, userId) { if (!apiKey) return false; try { await Purchases.configure({ apiKey, appUserID: userId || null }); this.ready = true; return true; } catch (e) { return false; } },
  async offering() { try { const r = await Purchases.getOfferings(); return r?.current || null; } catch (e) { return null; } },
  async buy(pkg) { const r = await Purchases.purchasePackage({ aPackage: pkg }); return r?.customerInfo || null; },
  // Soutien facultatif : achats uniques « consommables » (ne donnent aucune fonction)
  async tips(ids) { try { const r = await Purchases.getProducts({ productIdentifiers: ids, type: 'NON_SUBSCRIPTION' }); return r?.products || []; } catch (e) { return []; } },
  async tip(product) { await Purchases.purchaseStoreProduct({ product }); },
  async restore() { const r = await Purchases.restorePurchases(); return r?.customerInfo || null; },
  async info() { try { const r = await Purchases.getCustomerInfo(); return r?.customerInfo || null; } catch (e) { return null; } },
  // Code créateur : simple attribution (l'influenceur est payé à part) ; la réduction passe par une offre Apple
  async creator(code) { try { await Purchases.setAttributes({ creator_code: code }); } catch (e) {} },
  // Codes d'offre Apple (cadeau, influenceur) : feuille de saisie officielle d'Apple
  async redeem() { try { await Purchases.presentCodeRedemptionSheet(); } catch (e) {} },
  async manage() { try { const i = await this.info(); if (i?.managementURL) window.open(i.managementURL, '_blank'); } catch (e) {} }
 },
 health: {
  async available() { try { return !!(await Health.isAvailable()).available; } catch (e) { return false; } },
  // Lit l'activité du jour dans Apple Santé et l'écrit au même endroit que l'ancien Raccourci (mxa.<profil>.<jour>)
  async sync(profile) {
   if (!/^p[a-z0-9]+$/i.test(profile || '')) return null;
   await Health.requestAuthorization({ read: ['calories', 'basalCalories', 'steps', 'exerciseTime', 'workouts', 'weight'] });
   const now = new Date(), start = new Date(now); start.setHours(0, 0, 0, 0);
   const [act, rest, steps, ex] = await Promise.all(['calories', 'basalCalories', 'steps', 'exerciseTime'].map(t => sum(t, start, now).catch(() => 0)));
   let w = [];
   try { const r = await Health.queryWorkouts({ startDate: start.toISOString(), endDate: now.toISOString() });
    w = (r.workouts || []).slice(0, 12).map(x => ({ name: String(x.workoutType || 'Séance').slice(0, 40), type: String(x.workoutType || '').slice(0, 40), start: x.startDate ? new Date(x.startDate).toTimeString().slice(0, 5) : '', dur: Math.round(+x.duration || 0), kcal: Math.round(+x.totalEnergyBurned || 0) })); } catch (e) {}
   const v = { act: String(act), rest: String(rest), steps: String(steps), ex: String(ex), w, at: now.toTimeString().slice(0, 5), src: 'healthkit' };
   await window.MM?.setMany?.({ [`mxa.${profile}.${ymd(now)}`]: v });
   try { localStorage.setItem('mx:hk:' + profile, '1'); } catch (e) {}
   return v;
  }
 }
};

// Au retour dans l'app : resynchronise Apple Santé pour le profil qui l'a activé
App.addListener('appStateChange', s => {
 if (!s.isActive) return; jourUtilise(); const me = (() => { try { return localStorage.getItem('mx:me'); } catch (e) { return null; } })();
 if (me && localStorage.getItem('mx:hk:' + me)) window.NATIVE.health.sync(me).then(() => window.MM?.rerender?.()).catch(() => {});
});
})();

/* Nom des utilisateurs de l'app et de leurs recettes partagées (Antoine, 21/12/2026). Pour le changer, c'est ici seulement. */
window.GENS = { les: 'Les Toquis', des: 'des Toquis', chez: 'chez les Toquis' };
