# Avant chaque publication

À passer dans l'ordre. Une case rouge = on ne publie pas.

1. **Tests** : `node tests/tout.js` (Chrome, Playwright et PostgreSQL). Tout doit passer. Après une correction, ne relancer que les fichiers tombés : `node tests/tout.js securite serveur`.
2. **Relecture qualité** : l'agent `controleur-qualite` relit les changements.
3. **Relecture sécurité** : l'agent `securite-donnees`, à chaque fois : Sonnet, ou Opus si les données, les comptes, le serveur, les droits, les paiements ou les accords changent (règle dans `CLAUDE.md`).
4. **Base en ligne** : si un fichier de `server/supabase/` a changé, écrire la migration dans `server/supabase/migrations/`, la tester aussi sur une base qui contient déjà des données, demander l'accord d'Antoine, l'appliquer, **puis** publier.
5. **Version** : le même numéro dans `sw.js` et dans les `?v=` de `index.html`.
6. **Accord** : Antoine a dit « publie ».

## Questions à se poser à chaque nouveauté

| Si la nouveauté… | alors |
|---|---|
| crée une table | RLS activé, `revoke all`, et tout lien vers un compte ou un élève en `on delete cascade` ou `set null` (sinon la suppression de compte casse) |
| crée une fonction serveur | elle vérifie `auth.uid()`, fixe `search_path`, est fermée à `anon` ; un droit retiré ne peut pas être rendu par celui qui l'a perdu |
| s'ouvre par un lien | elle ne change rien sans un « oui » à l'écran |
| envoie des données à un nouveau service | l'écran nomme le service et demande avant le premier envoi ; `confidentialite.html` le cite |
| affiche un texte ou une photo venus d'un autre | texte par `esc()`, photo par `jpg()` |
| enregistre une donnée | chemin `mx….…` ; une date qui compte (essai, abonnement) est tenue par le serveur |
| félicite, annonce une date ou un prix | le message est vrai dans les cas limites (dépassement, changement de mois) |

## Avant de vendre quoi que ce soit (ou d'afficher une publicité payée)

Les pages légales sont rédigées pour un particulier et une app gratuite. Remettre d'abord l'identité professionnelle (SIRET, adresse, téléphone), la TVA et le médiateur de la consommation dans mentions-legales, conditions, cgv et confidentialite.

## Avant l'envoi à Apple, en plus

- `node tests/publication.js --app-store` : aucune mention légale à compléter.
- Compte de démonstration créé et essayé (`ios-app/README.md`).
- Sur un vrai iPhone : inscription, photo de repas, scan, achat en bac à sable, suppression de compte.
