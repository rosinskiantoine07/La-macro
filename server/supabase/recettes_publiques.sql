-- Recettes publiques de Toque & Forme (partage entre utilisateurs, avec compteur d'ajouts, signalement et modération).
-- Tables fermées (RLS sans règle) : tout passe par les fonctions ci-dessous, réservées aux personnes connectées.
create table if not exists public.tf_pub (
  id uuid primary key default gen_random_uuid(),
  auteur uuid not null references auth.users(id) on delete cascade,
  nom text not null check (char_length(nom) between 2 and 60),
  data jsonb not null,
  photo text check (photo is null or char_length(photo) <= 60000),
  constraint tf_pub_photo_jpeg check (photo is null or photo ~ '^data:image/jpeg;base64,[A-Za-z0-9+/]+={0,2}$'),  -- une vraie photo entière, jamais de code collé derrière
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
-- Publier avec le pseudo de l'auteur (celle que l'app appelle)
create or replace function public.tf_pub_publier2(p_nom text, p_data jsonb, p_photo text default null, p_id uuid default null, p_auteur text default null) returns uuid
language plpgsql security definer set search_path = public as $$
declare v uuid;
begin
  if auth.uid() is null then raise exception 'connexion requise'; end if;
  if p_data is null or jsonb_typeof(p_data) <> 'object' or length(p_data::text) > 8000 then raise exception 'recette invalide'; end if;
  if p_id is not null then
    update tf_pub set nom = left(trim(p_nom), 60), data = p_data, photo = p_photo, auteur_nom = left(trim(p_auteur), 30) where id = p_id and auteur = auth.uid() and not masque returning id into v;
    if v is not null then return v; end if;
  end if;
  if (select count(*) from tf_pub where auteur = auth.uid() and not masque) >= 20 then raise exception 'trop de recettes publiques'; end if;
  insert into tf_pub (auteur, nom, data, photo, auteur_nom) values (auth.uid(), left(trim(p_nom), 60), p_data, p_photo, left(trim(p_auteur), 30)) returning id into v;
  return v;
end $$;
revoke all on function public.tf_pub_publier2(text, jsonb, text, uuid, text) from public, anon;
grant execute on function public.tf_pub_publier2(text, jsonb, text, uuid, text) to authenticated;
-- tf_pub_liste2 (ancienne liste) existe encore sur Supabase ; l'app utilise tf_pub_liste3 ci-dessous.
-- Profils publics (pseudo, bio, réseaux) et classement par semaine calendaire (lundi à dimanche, heure de Paris)
create table if not exists public.tf_prof (
  user_id uuid primary key references auth.users(id) on delete cascade,
  pseudo text not null check (char_length(pseudo) between 3 and 20),
  bio text check (bio is null or char_length(bio) <= 160),
  reseaux jsonb not null default '{}'::jsonb,
  masque boolean not null default false,
  updated_at timestamptz not null default now()
);
create unique index if not exists tf_prof_pseudo on public.tf_prof (lower(pseudo));
create table if not exists public.tf_prof_signal (
  prof uuid not null references public.tf_prof(user_id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  motif text,
  created_at timestamptz not null default now(),
  primary key (prof, user_id)
);
alter table public.tf_prof enable row level security;
alter table public.tf_prof_signal enable row level security;
revoke all on public.tf_prof, public.tf_prof_signal from anon, authenticated;

-- Enregistrer mon profil public : les réseaux sont des identifiants (pas des liens), les liens sont construits par l'app
create or replace function public.tf_prof_save(p_pseudo text, p_bio text default null, p_reseaux jsonb default '{}'::jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare k text; v text; r jsonb := '{}'::jsonb;
begin
  if auth.uid() is null then raise exception 'connexion requise'; end if;
  p_pseudo := trim(p_pseudo);
  if p_pseudo is null or char_length(p_pseudo) not between 3 and 20 then raise exception 'pseudo invalide'; end if;
  if exists (select 1 from tf_prof where lower(pseudo) = lower(p_pseudo) and user_id <> auth.uid()) then raise exception 'pseudo pris'; end if;
  foreach k in array array['instagram', 'tiktok', 'youtube'] loop
    v := regexp_replace(coalesce(p_reseaux ->> k, ''), '^@', '');
    if v <> '' then
      if v !~ '^[A-Za-z0-9_.\-]{1,40}$' then raise exception 'identifiant % invalide', k; end if;
      r := r || jsonb_build_object(k, v);
    end if;
  end loop;
  insert into tf_prof (user_id, pseudo, bio, reseaux) values (auth.uid(), p_pseudo, left(trim(p_bio), 160), r)
  on conflict (user_id) do update set pseudo = excluded.pseudo, bio = excluded.bio, reseaux = excluded.reseaux, updated_at = now();
  update tf_pub set auteur_nom = p_pseudo where auteur = auth.uid();
end $$;

-- Voir un profil public et ses recettes
create or replace function public.tf_prof_get(p_user uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select case when auth.uid() is null or p.user_id is null or p.masque then null else jsonb_build_object(
    'pseudo', p.pseudo, 'bio', p.bio, 'reseaux', p.reseaux, 'mine', p.user_id = auth.uid(),
    'total', coalesce((select sum(n_ajouts) from tf_pub x where x.auteur = p.user_id and not x.masque), 0),
    'recettes', coalesce((select jsonb_agg(jsonb_build_object('id', x.id, 'nom', x.nom, 'data', x.data, 'photo', x.photo, 'n_ajouts', x.n_ajouts,
        'added', exists (select 1 from tf_pub_ajouts a where a.pub = x.id and a.user_id = auth.uid())) order by x.n_ajouts desc, x.created_at desc)
        from tf_pub x where x.auteur = p.user_id and not x.masque), '[]'::jsonb)) end
  from (select 1) s left join tf_prof p on p.user_id = p_user;
$$;

-- Mon profil (pour le modifier)
create or replace function public.tf_prof_mine() returns jsonb
language sql stable security definer set search_path = public as $$
  select to_jsonb(p) - 'user_id' - 'masque' from tf_prof p where p.user_id = auth.uid();
$$;

-- Signaler un profil : à 3 signalements de personnes différentes, il est masqué en attendant une vérification
create or replace function public.tf_prof_signaler(p_user uuid, p_motif text default null) returns void
language plpgsql security definer set search_path = public as $$
declare n integer;
begin
  if auth.uid() is null then raise exception 'connexion requise'; end if;
  insert into tf_prof_signal (prof, user_id, motif) values (p_user, auth.uid(), left(p_motif, 200)) on conflict do nothing;
  select count(*)::int into n from tf_prof_signal where prof = p_user;
  update tf_prof set masque = masque or n >= 3 where user_id = p_user;
end $$;

-- Classement : sem = cette semaine (lundi à aujourd'hui), prec = la semaine dernière, mois = ce mois-ci, tout = depuis toujours
create or replace function public.tf_pub_liste3(p_q text default '', p_tri text default 'top', p_periode text default 'sem', p_lim integer default 30) returns table (id uuid, nom text, data jsonb, photo text, n_ajouts integer, n_per integer, auteur uuid, auteur_nom text, cree timestamptz, mine boolean, added boolean)
language sql stable security definer set search_path = public as $$
  with t as (select (date_trunc('week', now() at time zone 'Europe/Paris') at time zone 'Europe/Paris') as lun, (date_trunc('month', now() at time zone 'Europe/Paris') at time zone 'Europe/Paris') as m1),
  base as (
    select p.*, case p_periode
        when 'sem' then (select count(*)::int from tf_pub_ajouts a, t where a.pub = p.id and a.added_at >= t.lun)
        when 'prec' then (select count(*)::int from tf_pub_ajouts a, t where a.pub = p.id and a.added_at >= t.lun - interval '7 days' and a.added_at < t.lun)
        when 'mois' then (select count(*)::int from tf_pub_ajouts a, t where a.pub = p.id and a.added_at >= t.m1)
        else p.n_ajouts end as np
    from tf_pub p
    where auth.uid() is not null and not p.masque
      and (coalesce(p_q, '') = '' or p.nom ilike '%' || replace(replace(p_q, '%', ''), '_', '') || '%')
  )
  select b.id, b.nom, b.data, b.photo, b.n_ajouts, b.np, b.auteur, coalesce((select pr.pseudo from tf_prof pr where pr.user_id = b.auteur and not pr.masque), b.auteur_nom), b.created_at, b.auteur = auth.uid(),
         exists (select 1 from tf_pub_ajouts a where a.pub = b.id and a.user_id = auth.uid())
  from base b
  order by case when p_tri = 'new' then extract(epoch from b.created_at) else b.np end desc, b.n_ajouts desc, b.created_at desc
  limit least(greatest(p_lim, 1), 40);
$$;

revoke all on function public.tf_prof_save(text, text, jsonb), public.tf_prof_get(uuid), public.tf_prof_mine(), public.tf_prof_signaler(uuid, text), public.tf_pub_liste3(text, text, text, integer) from public, anon;
grant execute on function public.tf_prof_save(text, text, jsonb), public.tf_prof_get(uuid), public.tf_prof_mine(), public.tf_prof_signaler(uuid, text), public.tf_pub_liste3(text, text, text, integer) to authenticated;
