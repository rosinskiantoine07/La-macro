# Toque & Forme pour iPhone (Capacitor)

Ce dossier emballe l'app web (à la racine du dépôt) dans une vraie app iOS. Le code de l'app reste unique : on modifie toujours les fichiers à la racine, puis on recopie dans l'app iOS avec `npm run sync`.

Le site GitHub Pages continue de marcher comme avant. Dans l'app iOS, `native.js` branche en plus le scanner d'Apple, Apple Santé, les notifications de fin de repos, le retour haptique et la feuille de partage.

## Ce qui est déjà prêt

- Projet Xcode (`ios/App`), iPhone et iPad (prévoir des captures iPad, ou passer la cible en iPhone seul), iOS 16 minimum, identifiant `fr.lamacro.app` (modifiable).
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
6. Sur [App Store Connect](https://appstoreconnect.apple.com) : **Mes apps → +** → nouvelle app, identifiant `fr.lamacro.app`, nom « Toque & Forme » (s'il est pris : « Toque & Forme – Calories & Muscu »).
7. Remplir la fiche : description, mots-clés, captures (iPhone 6,9 pouces **et iPad 13 pouces**, obligatoires puisque l'app vise l'iPad ; 2064 × 2752 px), URL de confidentialité `https://rosinskiantoine07.github.io/La-macro/confidentialite.html`, URL d'assistance `https://rosinskiantoine07.github.io/La-macro/conditions.html` (contact : toqueforme@gmail.com), catégorie **Santé et forme**, questionnaire d'âge.
8. **Confidentialité de l'app** : données de santé, de forme, prénom, historique d'achats ; liées à l'utilisateur ; pas de pistage ; usage : fonctionnement de l'app.
9. **Abonnements** : voir la section ci-dessous.
10. **Notes pour la revue** : Apple doit pouvoir se connecter. La connexion se fait par code e-mail : prévoir un compte de démonstration que la revue peut ouvrir (à mettre en place avant l'envoi), avec un profil rempli.
11. Xcode : **Product → Archive** → **Distribute App** → App Store Connect. Tester d'abord avec **TestFlight**, puis **Soumettre pour vérification**.

## Après chaque modification du code

```
cd ios-app
npm run sync
```
puis ▶ dans Xcode. Pour publier : augmenter la version (cible App → General → Version / Build), archiver, envoyer.

## Abonnements (Toque & Forme+)

Le code est prêt (`abo.js` pour l'écran, `native.js` → `NATIVE.store` pour RevenueCat). Tant que la clé n'est pas renseignée, l'app reste entièrement gratuite et l'écran indique « bientôt ».

1. **App Store Connect → ton app → Abonnements** : créer le groupe « Toque & Forme+ » et 6 abonnements, avec ces identifiants exacts :
   `tf_solo_mois`, `tf_solo_an`, `tf_duo_mois`, `tf_duo_an`, `tf_famille_mois`, `tf_famille_an`.
   Prix validés : Solo 6,99 €/mois ou 49,99 €/an, Duo 9,99 €/mois ou 69,99 €/an, Famille 12,99 €/mois ou 89,99 €/an. Ordre du groupe : Famille au-dessus de Duo, au-dessus de Solo.
2. Sur chaque abonnement : **offre de lancement** « essai gratuit 14 jours » (nouveaux abonnés). Cocher **Partage familial** uniquement sur les deux abonnements Famille.
3. Remplir les accords **Apps payantes** (banque, fiscalité) et s'inscrire au **Small Business Program** (commission 15 %).
4. **RevenueCat** (gratuit jusqu'à 2 500 $/mois) : créer le projet, ajouter l'app iOS (clé App Store Connect « In-App Purchase »), importer les 6 produits, créer le droit d'accès `plus` qui les contient tous, et l'offre `default` avec 6 packages.
5. Copier la **clé publique iOS** (`appl_…`) dans `abo.js` à la ligne `const RC_KEY = '';`, puis `npm run sync`.
6. Tester avec un compte **Sandbox** (Réglages → App Store → Compte sandbox) : achat, essai, « Restaurer mes achats », résiliation.
7. **Codes cadeaux et influenceurs** : App Store Connect → Abonnements → **Codes d'offre**. Par exemple, un code à usage unique « 1 an offert » pour un cadeau, ou un code personnalisé (JULIEFIT) avec une réduction. Les codes se saisissent dans l'app (bouton « Code cadeau »). Le **code créateur** tapé avant l'achat est enregistré dans RevenueCat (attribut `creator_code`) : c'est ce qui permet de calculer ce que tu dois à chaque créateur.
8. Avant l'envoi à Apple, joindre une capture de l'écran d'abonnement à chaque produit (Review Information).
