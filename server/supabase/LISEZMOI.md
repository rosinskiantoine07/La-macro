# Serveur Toque & Forme (Supabase, Europe)

Remplace l'ancien espace partagé avec Menu Maison (accès par simple code).
Ici : vrais comptes (code reçu par e-mail, sans mot de passe), un foyer = un document JSON,
lisible et modifiable **uniquement** par ses membres connectés. Les tables sont fermées ;
tout passe par des fonctions qui vérifient l'utilisateur (`auth.uid()`).

## Mise en place (une fois, par Antoine)
1. supabase.com → créer un compte (avec l'adresse de l'app) → **New project** : nom `toque-forme`,
   mot de passe de base de données fort (à garder), **région Europe** (Paris `eu-west-3` ou Francfort), offre gratuite.
2. **SQL Editor** → New query → coller `schema.sql` → **Run**.
3. **Authentication → Email Templates → Magic Link** : mettre dans le message `Ton code Toque & Forme : {{ .Token }}`
   (sinon l'e-mail contient un lien au lieu d'un code).
4. **Authentication → URL Configuration** : Site URL = l'adresse publique de l'app.
5. Avant d'ouvrir à tout le monde : **SMTP personnalisé** (ex. Brevo, gratuit 300 e-mails/jour), car l'expéditeur
   intégré de Supabase n'écrit qu'aux membres de l'équipe du projet et à faible débit.
6. **Project Settings → API** : copier l'URL du projet et la clé publique `anon` (faite pour être dans l'app).
   Les mettre dans `app.js` (`TF_URL`, `TF_KEY`). Ne jamais mettre la clé `service_role` dans l'app.

## Fonctions
| Fonction | Rôle |
|---|---|
| `tf_my_foyers()` | mes foyers |
| `tf_create_foyer(p_data)` | crée un foyer (3 max par personne), on en est responsable |
| `tf_get(p_foyer)` / `tf_patch(p_foyer, p_ops)` | lire / modifier (chemins `mx…` uniquement, 2 Mo max) |
| `tf_invite(p_foyer)` / `tf_join(p_code)` | invitation 7 jours, 6 membres max |
| `tf_leave(p_foyer)` | quitter (le dernier membre efface le foyer) |
| `tf_delete_account()` | supprime le compte et ses foyers vides (Apple 5.1.1(v), RGPD) |

Testé sur PostgreSQL 16 : accès refusé aux non-membres et aux anonymes, tables illisibles directement,
chemins hors `mx…` refusés, invitation, départ, suppression de compte.

## Migration
À la première connexion, l'app propose « Reprendre mes données de l'ancien espace » : elle copie les
données `mx…` de l'ancien code dans le nouveau foyer. L'ancien espace n'est pas effacé.

## Changer la base
Toute modification se fait dans les fichiers de ce dossier **et** dans `migrations/` (ce qui est à appliquer sur la base en ligne),
puis `node tests/serveur.js` rejoue l'installation et les attaques sur une base locale jetable.

## Avant l'envoi à Apple
1. SQL Editor : coller `migrations/2027-01-02-filtre.sql` (filtre des insultes, même contenu que `filtre.sql`).
2. Le jour de l'envoi, ouvrir l'inscription à tous : `update tf_acces set actif = false;` (la case du code disparaît seule).
3. Signalements à lire chaque jour : `select * from tf_pub_signal order by created_at desc;` (de même `tf_avis_signal`, `tf_prof_signal`, `tf_annuaire_signal`).

## Toqui, le coach IA
1. SQL Editor : coller `migrations/2026-12-29-toqui.sql` (le même contenu que `toqui.sql`).
2. Déployer la fonction `functions/toqui` sous le nom `toqui`, « Verify JWT » désactivé (elle vérifie elle-même la connexion). Secret `ANTHROPIC_API_KEY` (le même que « Repas en photo »).
3. Accès : les comptes de la table `tf_ia_acces` (18 ans et plus). Limites : 10 messages par jour, 100 par mois, 3 nouveaux programmes par mois.
