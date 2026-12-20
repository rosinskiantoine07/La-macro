-- Recettes publiques de Toque & Forme (partage entre utilisateurs, avec compteur d'ajouts, signalement et modération).
-- Tables fermées (RLS sans règle) : tout passe par les fonctions ci-dessous, réservées aux personnes connectées.
create table if not exists public.tf_pub (
  id uuid primary key default gen_random_uuid(),
  auteur uuid not null references auth.users(id) on delete cascade,
  nom text not null check (char_length(nom) between 2 and 60),
  data jsonb not null,
  photo text check (photo is null or char_length(photo) <= 60000),
  n_ajouts integer not null default 0,
  n_signal integer not null default 0,
  masque boolean not null default false,
  created_at timestamptz not null default now()
);
create table if not exists public.tf_pub_ajouts (
  pub uuid not null references public.tf_pub(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  primary key (pub, user_id)
);
create table if not exists public.tf_pub_signal (
  pub uuid not null references public.tf_pub(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  motif text,
  created_at timestamptz not null default now(),
  primary key (pub, user_id)
);
create index if not exists tf_pub_tri on public.tf_pub (masque, n_ajouts desc, created_at desc);
alter table public.tf_pub enable row level security;
alter table public.tf_pub_ajouts enable row level security;
alter table public.tf_pub_signal enable row level security;
revoke all on public.tf_pub, public.tf_pub_ajouts, public.tf_pub_signal from anon, authenticated;

-- Publier (ou mettre à jour) sa recette : 20 recettes publiques au maximum par personne
create or replace function public.tf_pub_publier(p_nom text, p_data jsonb, p_photo text default null, p_id uuid default null) returns uuid
language plpgsql security definer set search_path = public as $$
declare v uuid;
begin
  if auth.uid() is null then raise exception 'connexion requise'; end if;
  if p_data is null or jsonb_typeof(p_data) <> 'object' or length(p_data::text) > 8000 then raise exception 'recette invalide'; end if;
  if p_id is not null then
    update tf_pub set nom = left(trim(p_nom), 60), data = p_data, photo = p_photo where id = p_id and auteur = auth.uid() and not masque returning id into v;
    if v is not null then return v; end if;
  end if;
  if (select count(*) from tf_pub where auteur = auth.uid() and not masque) >= 20 then raise exception 'trop de recettes publiques'; end if;
  insert into tf_pub (auteur, nom, data, photo) values (auth.uid(), left(trim(p_nom), 60), p_data, p_photo) returning id into v;
  return v;
end $$;

-- Liste : les recettes visibles, les plus ajoutées d'abord (p_tri = 'top') ou les plus récentes ('new')
create or replace function public.tf_pub_liste(p_q text default '', p_tri text default 'top', p_lim integer default 30) returns table (id uuid, nom text, data jsonb, photo text, n_ajouts integer, mine boolean, added boolean)
language sql stable security definer set search_path = public as $$
  select p.id, p.nom, p.data, p.photo, p.n_ajouts, p.auteur = auth.uid(),
         exists (select 1 from tf_pub_ajouts a where a.pub = p.id and a.user_id = auth.uid())
  from tf_pub p
  where auth.uid() is not null and not p.masque and (coalesce(p_q, '') = '' or p.nom ilike '%' || replace(replace(p_q, '%', ''), '_', '') || '%')
  order by case when p_tri = 'new' then extract(epoch from p.created_at) else p.n_ajouts end desc, p.created_at desc
  limit least(greatest(p_lim, 1), 40);
$$;

-- Ajouter à mes plats : compte une seule fois par personne
create or replace function public.tf_pub_ajouter(p_id uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare d jsonb; n integer;
begin
  if auth.uid() is null then raise exception 'connexion requise'; end if;
  select data into d from tf_pub where id = p_id and not masque;
  if d is null then raise exception 'recette introuvable'; end if;
  insert into tf_pub_ajouts (pub, user_id) values (p_id, auth.uid()) on conflict do nothing;
  select count(*)::int into n from tf_pub_ajouts where pub = p_id;
  update tf_pub set n_ajouts = n where id = p_id;
  return d;
end $$;

-- Signaler : à 3 signalements de personnes différentes, la recette est masquée en attendant une vérification
create or replace function public.tf_pub_signaler(p_id uuid, p_motif text default null) returns void
language plpgsql security definer set search_path = public as $$
declare n integer;
begin
  if auth.uid() is null then raise exception 'connexion requise'; end if;
  insert into tf_pub_signal (pub, user_id, motif) values (p_id, auth.uid(), left(p_motif, 200)) on conflict do nothing;
  select count(*)::int into n from tf_pub_signal where pub = p_id;
  update tf_pub set n_signal = n, masque = masque or n >= 3 where id = p_id;
end $$;

-- Retirer sa propre recette du public (elle reste dans mes plats)
create or replace function public.tf_pub_retirer(p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  update tf_pub set masque = true where id = p_id and auteur = auth.uid();
end $$;

revoke all on function public.tf_pub_publier(text, jsonb, text, uuid), public.tf_pub_liste(text, text, integer), public.tf_pub_ajouter(uuid), public.tf_pub_signaler(uuid, text), public.tf_pub_retirer(uuid) from public, anon;
grant execute on function public.tf_pub_publier(text, jsonb, text, uuid), public.tf_pub_liste(text, text, integer), public.tf_pub_ajouter(uuid), public.tf_pub_signaler(uuid, text), public.tf_pub_retirer(uuid) to authenticated;

-- Classement par période et prénom de l'auteur (migration recettes_publiques_classement, installée le 2026-12-20)
alter table public.tf_pub_ajouts add column if not exists added_at timestamptz not null default now();
alter table public.tf_pub add column if not exists auteur_nom text check (auteur_nom is null or char_length(auteur_nom) <= 30);
create index if not exists tf_pub_ajouts_date on public.tf_pub_ajouts (pub, added_at);
-- Fonctions tf_pub_publier2 (avec p_auteur) et tf_pub_liste2 (avec p_periode sem|mois|tout, n_per, auteur_nom) : voir la migration sur Supabase.
