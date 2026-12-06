# Relier Strava à La MACRO

Strava impose de garder la clé secrète de son API sur un serveur. Ce dossier contient ce petit serveur (`strava-worker.js`) à héberger gratuitement sur Cloudflare Workers. Il n'a pas de base de données : le jeton Strava de chaque personne est chiffré et rangé dans son profil La MACRO.

À faire **une seule fois pour tout le foyer**, de préférence sur un ordinateur (15 minutes).

## 1. Créer le serveur sur Cloudflare
**Le plus simple : depuis GitHub.** Dans Cloudflare, va dans Workers & Pages, puis Create, puis **Continue with GitHub**. Choisis le dépôt `La-macro` et indique `server` comme dossier racine (*Root directory* ou *Path*). La configuration `wrangler.toml` est déjà prête, et `APP_URL` est déjà rempli.

**Ou à la main :**
1. Crée un compte gratuit sur https://dash.cloudflare.com.
2. Va dans **Workers & Pages**, puis **Create**, puis **Create Worker**. Nomme-le `la-macro-strava` et touche **Deploy**.
3. Touche **Edit code**. Efface tout, colle le contenu de `strava-worker.js`, puis touche **Deploy**.
4. Note l'adresse du Worker, du type `https://la-macro-strava.<ton-sous-domaine>.workers.dev`.

## 2. Créer l'appli API sur Strava
1. Va sur https://www.strava.com/settings/api.
2. Remplis le formulaire :
   - Application Name : `La MACRO`
   - Website : `https://rosinskiantoine07.github.io/La-macro/`
   - Authorization Callback Domain : l'adresse du Worker **sans** `https://`, par exemple `la-macro-strava.toi.workers.dev`
3. Note le **Client ID** et le **Client Secret**.

## 3. Donner les clés au serveur
Dans Cloudflare, ouvre ton Worker, puis **Settings**, puis **Variables and Secrets**, et ajoute :

| Nom | Valeur | Type |
|---|---|---|
| `STRAVA_CLIENT_ID` | le Client ID de Strava | Text |
| `STRAVA_CLIENT_SECRET` | le Client Secret de Strava | Secret |
| `SECRET` | une longue suite de caractères au hasard (La MACRO en génère une) | Secret |
| `APP_URL` | `https://rosinskiantoine07.github.io/La-macro/` (déjà mis par `wrangler.toml` si déployé depuis GitHub) | Text |

Pour vérifier : l'adresse du Worker ouverte dans un navigateur doit afficher `"ok": true`.

## 4. Dans La MACRO
1. Va dans **Objectifs**, puis **Strava**, colle l'adresse du Worker et touche **OK**. C'est enregistré pour tout le foyer.
2. Touche **Connecter Strava** et autorise l'accès.

Les séances des 4 dernières semaines arrivent dans le Journal, avec leurs calories. Elles se mettent à jour à chaque ouverture de l'appli, au plus toutes les 10 minutes, et passent le jour en « jour sport ».

## Plusieurs personnes
Une appli API Strava neuve n'accepte qu'un seul compte (« Single Player Mode »). Pour connecter une 2ᵉ personne, demande une augmentation de la limite depuis les réglages API de Strava.

## Sécurité
- La clé secrète Strava ne quitte jamais Cloudflare.
- Le jeton enregistré dans le foyer est chiffré : sans la variable `SECRET`, il est illisible.
- **Déconnecter Strava** dans La MACRO révoque l'accès chez Strava.

_Dernière vérification du déploiement : 6 décembre 2026._
