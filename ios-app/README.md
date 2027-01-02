# Toque & Forme pour iPhone (Capacitor)

Ce dossier emballe l'app web (à la racine du dépôt) dans une vraie app iOS. Le code de l'app reste unique : on modifie toujours les fichiers à la racine, puis on recopie dans l'app iOS avec `npm run sync`.

Le site GitHub Pages continue de marcher comme avant. Dans l'app iOS, `native.js` branche en plus le scanner d'Apple, Apple Santé, les notifications de fin de repos, le retour haptique et la feuille de partage.

## Ce qui est déjà prêt

- Projet Xcode (`ios/App`), iPhone et iPad (prévoir des captures iPad, ou passer la cible en iPhone seul), iOS 16 minimum, identifiant `fr.lamacro.app` (modifiable).
- Textes d'autorisation en français : appareil photo, photos, Apple Santé (lecture seule).
- Droits Apple Santé (`App/App.entitlements`) et manifeste de confidentialité (`App/PrivacyInfo.xcprivacy`) : pas de pistage, données santé / forme / prénom / e-mail / identifiant de compte / photos / messages / autres contenus / achats, liées à l'utilisateur, usage « fonctionnement de l'app » uniquement.
- Icône 1024 px sans transparence et écran de lancement aux couleurs de l'app.
- Extensions : App, Barcode Scanner, Haptics, Local Notifications, Share, Splash Screen, Status Bar, Health (Capgo), Purchases (RevenueCat).

## Construction automatique par GitHub

`.github/workflows/ios.yml` construit l'app sur un Mac de GitHub (gratuit, dépôt public), l'ouvre sur un iPhone et un iPad simulés et garde les captures d'écran (onglet **Actions** → « App iPhone » → `captures-iphone`). Elle se lance quand `ios-app/` ou `native.js` change sur `essai`. Elle ne signe rien et n'envoie rien à Apple : pour TestFlight, il faudra le compte Apple Developer.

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
7. Remplir la fiche : description, mots-clés, captures (iPhone 6,9 pouces **et iPad 13 pouces**, obligatoires puisque l'app vise l'iPad ; 2064 × 2752 px), URL de confidentialité `https://rosinskiantoine07.github.io/La-macro/confidentialite.html`, URL d'assistance `https://rosinskiantoine07.github.io/La-macro/conditions.html` (contact : toqueforme@gmail.com), catégorie **Santé et forme**, questionnaire d'âge (déclarer les contenus d'utilisateurs, la messagerie et les sujets santé et bien-être).
8. **Confidentialité de l'app** : données de santé, de forme, prénom, adresse e-mail, identifiant utilisateur, photos, messages, autres contenus (recettes et avis publiés), historique d'achats ; liées à l'utilisateur ; pas de pistage ; usage : fonctionnement de l'app.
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

1. **App Store Connect → ton app → Abonnements** : créer le groupe « Toque & Forme+ » et ses abonnements, avec ces identifiants exacts (la référence reste l'en-tête de `abo.js`) :

   | Formule | Au mois | À l'année |
   |---|---|---|
   | Solo | `tf_solo_mois` 9,99 € | `tf_solo_an` 62,99 € |
   | Famille | `tf_famille_mois` 13,99 € | `tf_famille_an` 91,99 € |
   | Coach (10 élèves) | `tf_coach10_mois` 14,99 € | `tf_coach10_an` 134,99 € |
   | Coach 30 | `tf_coach30_mois` 24,99 € | `tf_coach30_an` 224,99 € |
   | Coach illimité | `tf_coachx_mois` 39,99 € | `tf_coachx_an` 359,99 € |

   Il n'y a pas de formule Duo. Prix fidélité (jamais montrés aux nouveaux) : `tf_solo_mois_f6` 8,49 €, `tf_solo_mois_f12` 6,99 €, `tf_famille_mois_f6` 11,99 €, `tf_famille_mois_f12` 9,99 €.
2. **Pas d'essai gratuit Apple** : les 14 jours sont offerts dans l'app, sans carte, avec une date tenue par le serveur (`server/supabase/essai.sql`). L'offre de lancement Apple sert au −20 % de la première période. Cocher **Partage familial** uniquement sur les abonnements Famille.
3. Remplir les accords **Apps payantes** (banque, fiscalité) et s'inscrire au **Small Business Program** (commission 15 %).
4. **RevenueCat** (gratuit jusqu'à 2 500 $/mois) : créer le projet, ajouter l'app iOS (clé App Store Connect « In-App Purchase »), importer tous les produits, créer le droit d'accès `plus` qui les contient tous, le droit `coach` pour les formules Coach, et l'offre `default` avec un package par produit.
5. Copier la **clé publique iOS** (`appl_…`) dans `abo.js` à la ligne `const RC_KEY = '';`, puis `npm run sync`.
6. Tester avec un compte **Sandbox** (Réglages → App Store → Compte sandbox) : achat, essai, « Restaurer mes achats », résiliation.
7. **Codes cadeaux et influenceurs** : App Store Connect → Abonnements → **Codes d'offre**. Par exemple, un code à usage unique « 1 an offert » pour un cadeau, ou un code personnalisé (JULIEFIT) avec une réduction. Les codes se saisissent dans l'app (bouton « Code cadeau »). Le **code créateur** tapé avant l'achat est enregistré dans RevenueCat (attribut `creator_code`) : c'est ce qui permet de calculer ce que tu dois à chaque créateur.
8. Avant l'envoi à Apple, joindre une capture de l'écran d'abonnement à chaque produit (Review Information).

## Compte de démonstration pour les testeurs d'Apple

La connexion normale passe par un code reçu par e-mail : les testeurs d'Apple ne peuvent pas le recevoir. Une seule adresse, `toqueforme+apple@gmail.com`, demande donc un mot de passe à la place du code.

1. Supabase → Authentication → Users → **Add user** : cette adresse, un mot de passe long, et cocher **Auto Confirm User**.
2. Se connecter une fois avec, créer un profil et noter quelques repas, pour que l'app ne soit pas vide.
3. App Store Connect → ta version → **App Review Information** → « Sign-in required » : la même adresse et le même mot de passe. Ne jamais écrire ce mot de passe dans le dépôt.
