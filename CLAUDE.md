# Toque & Forme : règles pour toute session Claude

App web à la racine du dépôt, sans compilation, servie par GitHub Pages depuis `main`. Le dépôt est public. Antoine parle français.

## Avant chaque publication
Une publication, c'est toute fusion vers `main` qui change l'app, le serveur ou les pages légales. Les textes pour Claude, les tests et la documentation seuls n'en sont pas une.

Sans attendre qu'on le demande, dans cet ordre :
1. Tests automatiques au vert (`.github/workflows/tests.yml` les lance aussi sur chaque PR).
2. Liste de contrôle de `PUBLICATION.md`, si le fichier existe.
3. Agent `controleur-qualite` (Sonnet).
4. Agent `securite-donnees`, à chaque fois : Sonnet par défaut ; le lancer avec le modèle `opus` si la publication change les données, les comptes, les droits d'accès (dont le SQL et `server/`), les accords ou les paiements. Dans le doute sur ces sujets, Opus.

Un problème bloquant : on corrige puis on repasse seulement ce qui a échoué. On ne publie pas avec un test rouge ou une faille ouverte. La demande de publier reste celle d'Antoine : ces contrôles ne publient rien.

## Les autres agents, quand leur sujet est touché (Sonnet)
| Agent | À lancer quand |
|---|---|
| `testeur-novice` | un écran ou un parcours change nettement |
| `designer` | un écran est à refaire ou à moderniser : il compare, propose et cherche les outils utiles |
| `app-store-legal` | pages légales, `ios-app/`, autorisations, achats, ou soumission à un magasin |
| `marketing` | des textes ou visuels publics sont à préparer (fiche magasin, reels, stories, posts, annonce, créateurs) |
| `veille-concurrence` | une décision de prix, d'offre ou de nouvelle fonction se prépare |
| `coach-sportif` | les programmes muscu ou cardio sont à revoir, ou une vraie question d'entraînement |
| `pub` | Antoine annonce une dépense de pub, envoie des résultats ou demande si la pub marche |

## Crédits
Antoine surveille sa consommation : un seul passage par agent et par publication, seulement sur ce qui change, pas d'agent pour une simple question, aucune tâche programmée, aucun envoi automatique.
