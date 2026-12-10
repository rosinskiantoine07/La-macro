# Toque & Fonte

Suivi des calories et des macros pour le foyer, branché sur **Menu Maison** (même code foyer).

- **Foyer + profils** : on se connecte avec le code du foyer Menu Maison, puis chacun choisit son profil (objectifs, portions de féculents en poids cuit).
- **Journal** : repas du jour, plats du menu du foyer avec la portion de chacun, scan de code-barres (Open Food Facts), ajout rapide, favoris, repas enregistrés, eau.
- **Produits** : tous les produits que le foyer achète (panier drive, achats réguliers, ingrédients des plats). On ajoute une commande drive en photo (lecture du texte sur le téléphone) ou en collant le texte, puis l'appli cherche les valeurs exactes dans Open Food Facts. Les valeurs validées sont partagées dans le foyer.
- **Progrès** : calories par jour, moyennes, tendance du poids, mensurations.
- **Objectifs** : calcul Mifflin-St Jeor, jours sport / repos, coach du lundi (dépense réelle), Apple Santé et Apple Watch via un Raccourci iPhone.
- **Strava** : séances et calories synchronisées via un petit serveur Cloudflare (voir `server/STRAVA.md`).
- **Foyer** : on rejoint un foyer Menu Maison avec son code, ou on en crée un (lien d'invitation).

## Données
- Lecture seule des menus, plats et listes de Menu Maison.
- Écriture uniquement sous les chemins `mx…` : `mxp` profils, `mxj`/`mxw`/`mxu` journal synchronisé (4 semaines), `mxa` Apple Santé, `mxst`/`mxsa` Strava, `mxprod` produits, `mxbc` codes-barres connus du foyer, `mxcfg` réglages — garde-fou dans `app.js`.
- Journal, pesées et mensurations : sur le téléphone de chacun (export / import dans Objectifs).

## Fichiers
`index.html` · `style.css` · `fonts/` (Barlow, licence OFL) · `app.js` (connexion au foyer, navigation) · `macros.js` (journal, objectifs, progrès) · `drive.js` (produits, photo de commande) · `sw.js` (hors connexion) · `server/` (serveur Strava) · `manifest.webmanifest` · `icons/`

## Mise en ligne
GitHub → Settings → Pages → Branch `main`, dossier `/ (root)`. L'appli est alors à `https://<compte>.github.io/la-macro/`. Sur iPhone : Safari → Partager → « Sur l'écran d'accueil ».
