-- Avis sur les recettes de l'app : étoiles, difficulté, astuce courte ; utile, signaler, bloquer, supprimer.
-- Tables fermées (RLS sans règle) : tout passe par les fonctions ci-dessous, réservées aux personnes connectées.
create table if not exists public.tf_avis (
  id uuid primary key default gen_random_uuid(),
  plat text not null check (char_length(plat) between 1 and 80),
  user_id uuid not null references auth.users(id) on delete cascade,
  nom text not null,
  masc jsonb,
  etoiles smallint not null check (etoiles between 1 and 5),
  diff smallint not null check (diff between 1 and 3),
  texte text check (texte is null or char_length(texte) <= 200),
  masque boolean not null default false,
  created_at timestamptz not null default now(),
  unique (plat, user_id)
);
create table if not exists public.tf_avis_utile (
  avis uuid not null references public.tf_avis(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  primary key (avis, user_id)
);
create table if not exists public.tf_avis_signal (
  avis uuid not null references public.tf_avis(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (avis, user_id)
);
create table if not exists public.tf_avis_bloque (
  user_id uuid not null references auth.users(id) on delete cascade,
  auteur uuid not null references auth.users(id) on delete cascade,
  primary key (user_id, auteur)
);
alter table public.tf_avis enable row level security;
alter table public.tf_avis_utile enable row level security;
alter table public.tf_avis_signal enable row level security;
alter table public.tf_avis_bloque enable row level security;
revoke all on public.tf_avis, public.tf_avis_utile, public.tf_avis_signal, public.tf_avis_bloque from anon, authenticated;

create or replace function public.tf_avis_liste(p_plat text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare u uuid := auth.uid(); r jsonb;
begin
  if u is null then raise exception 'connexion requise'; end if;
  with v as (
    select a.*, (select count(*) from tf_avis_utile x where x.avis = a.id) as utiles
    from tf_avis a
    where a.plat = p_plat and (a.user_id = u or (not a.masque
      and not exists (select 1 from tf_avis_signal s where s.avis = a.id and s.user_id = u)
      and not exists (select 1 from tf_avis_bloque b where b.user_id = u and b.auteur = a.user_id)))
  )
  select jsonb_build_object(
    'n', (select count(*) from v),
    'moy', (select round(avg(etoiles)::numeric, 1) from v),
    'diff', (select round(avg(diff)) from v),
    'mine', (select jsonb_build_object('etoiles', etoiles, 'diff', diff, 'texte', texte) from v where user_id = u),
    'avis', coalesce((select jsonb_agg(jsonb_build_object('id', t.id, 'nom', t.nom, 'masc', t.masc, 'etoiles', t.etoiles, 'diff', t.diff, 'texte', t.texte,
        'utiles', t.utiles, 'moi', t.user_id = u, 'utile', exists (select 1 from tf_avis_utile x where x.avis = t.id and x.user_id = u)) order by t.utiles desc, t.created_at desc)
      from (select * from v order by utiles desc, created_at desc limit 30) t), '[]'::jsonb)
  ) into r;
  return r;
end $$;

create or replace function public.tf_avis_publier(p_plat text, p_etoiles int, p_diff int, p_texte text default null, p_nom text default null, p_masc jsonb default null) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'connexion requise'; end if;
  if p_masc is not null and length(p_masc::text) > 200 then p_masc := null; end if;
  if (select count(*) from tf_avis where user_id = auth.uid() and created_at > now() - interval '1 day') >= 20 then raise exception 'trop d''avis aujourd''hui'; end if;
  insert into tf_avis (plat, user_id, nom, masc, etoiles, diff, texte)
  values (p_plat, auth.uid(), coalesce(nullif(left(trim(p_nom), 20), ''), 'Un cuisinier'), p_masc, p_etoiles, p_diff, nullif(left(trim(p_texte), 200), ''))
  on conflict (plat, user_id) do update set nom = excluded.nom, masc = excluded.masc, etoiles = excluded.etoiles, diff = excluded.diff, texte = excluded.texte;
end $$;

create or replace function public.tf_avis_supprimer(p_plat text) returns void
language sql security definer set search_path = public as $$
  delete from tf_avis where plat = p_plat and user_id = auth.uid();
$$;

create or replace function public.tf_avis_voter(p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'connexion requise'; end if;
  insert into tf_avis_utile (avis, user_id) select id, auth.uid() from tf_avis where id = p_id and user_id <> auth.uid() on conflict do nothing;
end $$;

-- Signaler : caché tout de suite pour la personne, pour tout le monde à partir de 3 signalements
create or replace function public.tf_avis_signaler(p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'connexion requise'; end if;
  insert into tf_avis_signal (avis, user_id) select id, auth.uid() from tf_avis where id = p_id on conflict do nothing;
  update tf_avis set masque = true where id = p_id and (select count(*) from tf_avis_signal where avis = p_id) >= 3;
end $$;

create or replace function public.tf_avis_bloquer(p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'connexion requise'; end if;
  insert into tf_avis_bloque (user_id, auteur) select auth.uid(), user_id from tf_avis where id = p_id and user_id <> auth.uid() on conflict do nothing;
end $$;

revoke all on function public.tf_avis_liste(text), public.tf_avis_publier(text, int, int, text, text, jsonb), public.tf_avis_supprimer(text), public.tf_avis_voter(uuid), public.tf_avis_signaler(uuid), public.tf_avis_bloquer(uuid) from public, anon;
grant execute on function public.tf_avis_liste(text), public.tf_avis_publier(text, int, int, text, text, jsonb), public.tf_avis_supprimer(text), public.tf_avis_voter(uuid), public.tf_avis_signaler(uuid), public.tf_avis_bloquer(uuid) to authenticated;
