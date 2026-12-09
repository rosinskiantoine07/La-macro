# Toque & Fonte pour iPhone (Capacitor)

Ce dossier emballe l'app web (à la racine du dépôt) dans une vraie app iOS. Le code de l'app reste unique : on modifie toujours les fichiers à la racine, puis on recopie dans l'app iOS avec `npm run sync`.

Le site GitHub Pages continue de marcher comme avant. Dans l'app iOS, `native.js` branche en plus le scanner d'Apple, Apple Santé, les notifications de fin de repos, le retour haptique et la feuille de partage.

## Ce qui est déjà prêt

- Projet Xcode (`ios/App`), iPhone uniquement, portrait, iOS 16 minimum, identifiant `fr.lamacro.app` (modifiable).
- Textes d'autorisation en français : appareil photo, photos, Apple Santé (lecture et écriture).
- Droits Apple Santé (`App/App.entitlements`) et manifeste de confidentialité (`App/PrivacyInfo.xcprivacy`) : pas de pistage, données santé / forme / prénom / achats liées à l'utilisateur, usage « fonctionnement de l'app » uniquement.
- Icône 1024 px sans transparence et écran de lancement aux couleurs de l'app.
- Extensions : App, Barcode Scanner, Haptics, Local Notifications, Share, Splash Screen, Status Bar, Health (Capgo), Purchases (RevenueCat).

## À faire sur le Mac (dans l'ordre)

1. Installer **Xcode 26** (App Store du Mac) et **Node.js 24** (nodejs.org).
2. S'inscrire à l'**Apple Developer Program** (99 € / an) avec son identifiant Apple.
3. Dans un Terminal :
   ```
   cd La-macro/ios-app
   npm install
   npm run sync
   npm run open
   ```
4. Dans Xcode, cible **App** → **Signing & Capabilities** : choisir ton équipe (Team). Vérifier que **HealthKit** apparaît (sinon « + Capability » → HealthKit).
5. Brancher l'iPhone, le choisir en haut, bouton ▶ : l'app s'installe. Tester : scan, Apple Santé (Objectifs → Relier Apple Santé), chrono de repos app fermée, mode sombre, texte agrandi.
6. Sur [App Store Connect](https://appstoreconnect.apple.com) : **Mes apps → +** → nouvelle app, identifiant `fr.lamacro.app`, nom « Toque & Fonte » (s'il est pris : « Toque & Fonte – Calories & Muscu »).
7. Remplir la fiche : description, mots-clés, captures (iPhone 6,9 pouces), URL de confidentialité `https://rosinskiantoine07.github.io/La-macro/confidentialite.html`, URL d'assistance, catégorie **Santé et forme**, questionnaire d'âge.
8. **Confidentialité de l'app** : données de santé, de forme, prénom, historique d'achats ; liées à l'utilisateur ; pas de pistage ; usage : fonctionnement de l'app.
9. **Abonnements** : voir la section ci-dessous.
10. **Notes pour la revue** : donner un code d'espace de démonstration (créé avec Commencer, avec un profil rempli) et expliquer que l'app fonctionne sans compte Menu Maison.
11. Xcode : **Product → Archive** → **Distribute App** → App Store Connect. Tester d'abord avec **TestFlight**, puis **Soumettre pour vérification**.

## Après chaque modification du code

```
cd ios-app
npm run sync
```
puis ▶ dans Xcode. Pour publier : augmenter la version (cible App → General → Version / Build), archiver, envoyer.
