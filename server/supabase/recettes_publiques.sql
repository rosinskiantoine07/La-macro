
-- Classement par période et prénom de l'auteur (migration recettes_publiques_classement, 2026-12-20)
alter table public.tf_pub_ajouts add column if not exists added_at timestamptz not null default now();
alter table public.tf_pub add column if not exists auteur_nom text check (auteur_nom is null or char_length(auteur_nom) <= 30);
create index if not exists tf_pub_ajouts_date on public.tf_pub_ajouts (pub, added_at);
-- fonctions tf_pub_publier2 (avec p_auteur) et tf_pub_liste2 (avec p_periode sem|mois|tout, n_per, auteur_nom) : voir la migration sur Supabase.
