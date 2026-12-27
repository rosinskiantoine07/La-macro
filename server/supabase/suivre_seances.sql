-- Abonnés, blocage et séances de muscu publiques
create table if not exists public.tf_follow (
  follower uuid not null references auth.users(id) on delete cascade,
  suivi uuid not null references auth.users(id) on delete cascade,
  actif boolean not null default true,
  created_at timestamptz not null default now(),
  primary key (follower, suivi),
  check (follower <> suivi)
);
create index if not exists tf_follow_suivi on public.tf_follow (suivi);
create table if not exists public.tf_block (
  blocker uuid not null references auth.users(id) on delete cascade,
  bloque uuid not null references auth.users(id) on delete cascade,
  actif boolean not null default true,
  created_at timestamptz not null default now(),
  primary key (blocker, bloque),
  check (blocker <> bloque)
);
create table if not exists public.tf_pub_s (
  id uuid primary key default gen_random_uuid(),
  auteur uuid not null references auth.users(id) on delete cascade,
  nom text not null check (char_length(nom) between 2 and 60),
  meta text check (meta is null or char_length(meta) <= 80),
  data jsonb not null,
  n_copies integer not null default 0,
  masque boolean not null default false,
  created_at timestamptz not null default now()
);
create table if not exists public.tf_pub_s_copies (
  pub uuid not null references public.tf_pub_s(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  primary key (pub, user_id)
);
create index if not exists tf_pub_s_auteur on public.tf_pub_s (auteur, masque, created_at desc);
alter table public.tf_follow enable row level security;
alter table public.tf_block enable row level security;
alter table public.tf_pub_s enable row level security;
alter table public.tf_pub_s_copies enable row level security;
revoke all on public.tf_follow, public.tf_block, public.tf_pub_s, public.tf_pub_s_copies from anon, authenticated;

create or replace function public.tf_suivre(p_user uuid, p_on boolean default true) returns integer
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'connexion requise'; end if;
  if p_user = auth.uid() then raise exception 'impossible'; end if;
  if p_on and exists (select 1 from tf_block b where b.actif and ((b.blocker = p_user and b.bloque = auth.uid()) or (b.blocker = auth.uid() and b.bloque = p_user))) then raise exception 'impossible'; end if;
  insert into tf_follow (follower, suivi, actif) values (auth.uid(), p_user, p_on) on conflict (follower, suivi) do update set actif = excluded.actif;
  return (select count(*)::int from tf_follow where suivi = p_user and actif);
end $$;

create or replace function public.tf_bloquer(p_user uuid, p_on boolean default true) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null or p_user = auth.uid() then raise exception 'impossible'; end if;
  insert into tf_block (blocker, bloque, actif) values (auth.uid(), p_user, p_on) on conflict (blocker, bloque) do update set actif = excluded.actif;
  if p_on then update tf_follow set actif = false where (follower = auth.uid() and suivi = p_user) or (follower = p_user and suivi = auth.uid()); end if;
end $$;

create or replace function public.tf_seance_publier(p_nom text, p_data jsonb, p_meta text default null) returns uuid
language plpgsql security definer set search_path = public as $$
declare v uuid;
begin
  if auth.uid() is null then raise exception 'connexion requise'; end if;
  if not exists (select 1 from tf_prof where user_id = auth.uid() and not masque) then raise exception 'profil requis'; end if;
  if p_data is null or jsonb_typeof(p_data) <> 'object' or length(p_data::text) > 8000 then raise exception 'séance invalide'; end if;
  if (select count(*) from tf_pub_s where auteur = auth.uid() and not masque) >= 30 then raise exception 'trop de séances publiques'; end if;
  insert into tf_pub_s (auteur, nom, meta, data) values (auth.uid(), left(trim(p_nom), 60), left(p_meta, 80), p_data) returning id into v;
  return v;
end $$;

create or replace function public.tf_seance_copier(p_id uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare d jsonb; n integer;
begin
  if auth.uid() is null then raise exception 'connexion requise'; end if;
  select jsonb_build_object('nom', nom, 'data', data) into d from tf_pub_s where id = p_id and not masque;
  if d is null then raise exception 'séance introuvable'; end if;
  insert into tf_pub_s_copies (pub, user_id) values (p_id, auth.uid()) on conflict do nothing;
  select count(*)::int into n from tf_pub_s_copies where pub = p_id;
  update tf_pub_s set n_copies = n where id = p_id;
  return d;
end $$;

create or replace function public.tf_seance_retirer(p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  update tf_pub_s set masque = true where id = p_id and auteur = auth.uid();
end $$;

-- Profil public complet : recettes, séances, abonnés, suis-je abonné ; rien si l'un a bloqué l'autre
create or replace function public.tf_prof_get2(p_user uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select case when auth.uid() is null or p.user_id is null or p.masque
              or exists (select 1 from tf_block b where b.actif and ((b.blocker = p.user_id and b.bloque = auth.uid()) or (b.blocker = auth.uid() and b.bloque = p.user_id))) then null else jsonb_build_object(
    'pseudo', p.pseudo, 'bio', p.bio, 'reseaux', p.reseaux, 'mine', p.user_id = auth.uid(),
    'abonnes', (select count(*)::int from tf_follow f where f.suivi = p.user_id and f.actif),
    'bloque', exists (select 1 from tf_block b where b.actif and b.blocker = auth.uid() and b.bloque = p.user_id),
    'suit', exists (select 1 from tf_follow f where f.suivi = p.user_id and f.follower = auth.uid() and f.actif),
    'total', coalesce((select sum(n_ajouts) from tf_pub x where x.auteur = p.user_id and not x.masque), 0),
    'recettes', coalesce((select jsonb_agg(jsonb_build_object('id', x.id, 'nom', x.nom, 'data', x.data, 'photo', x.photo, 'n_ajouts', x.n_ajouts,
        'added', exists (select 1 from tf_pub_ajouts a where a.pub = x.id and a.user_id = auth.uid())) order by x.n_ajouts desc, x.created_at desc)
        from tf_pub x where x.auteur = p.user_id and not x.masque), '[]'::jsonb),
    'seances', coalesce((select jsonb_agg(jsonb_build_object('id', s2.id, 'nom', s2.nom, 'meta', s2.meta, 'n_copies', s2.n_copies) order by s2.n_copies desc, s2.created_at desc)
        from tf_pub_s s2 where s2.auteur = p.user_id and not s2.masque), '[]'::jsonb)) end
  from (select 1) s left join tf_prof p on p.user_id = p_user;
$$;

-- Fil des abonnements : nouveautés des personnes suivies
create or replace function public.tf_fil() returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(x order by x.t desc), '[]'::jsonb) from (
    select * from (
      select 'recette' as kind, p.id, p.nom, null::text as meta, p.photo, p.data, p.created_at as t, p.auteur, (select pseudo from tf_prof where user_id = p.auteur) as pseudo, p.n_ajouts as n
        from tf_pub p join tf_follow f on f.suivi = p.auteur and f.follower = auth.uid() and f.actif where not p.masque
      union all
      select 'seance', s.id, s.nom, s.meta, null, null, s.created_at, s.auteur, (select pseudo from tf_prof where user_id = s.auteur), s.n_copies
        from tf_pub_s s join tf_follow f on f.suivi = s.auteur and f.follower = auth.uid() and f.actif where not s.masque
    ) u order by t desc limit 30
  ) x
  where auth.uid() is not null;
$$;

revoke all on function public.tf_suivre(uuid, boolean), public.tf_bloquer(uuid, boolean), public.tf_seance_publier(text, jsonb, text), public.tf_seance_copier(uuid), public.tf_seance_retirer(uuid), public.tf_prof_get2(uuid), public.tf_fil() from public, anon;
grant execute on function public.tf_suivre(uuid, boolean), public.tf_bloquer(uuid, boolean), public.tf_seance_publier(text, jsonb, text), public.tf_seance_copier(uuid), public.tf_seance_retirer(uuid), public.tf_prof_get2(uuid), public.tf_fil() to authenticated;

-- Découvrir : recettes et séances de tout le monde, au hasard, recherche par nom ou pseudo
create or replace function public.tf_decouvrir(p_q text default null, p_type text default null, p_tri text default 'hasard') returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(x), '[]'::jsonb) from (
    select * from (
      select 'recette' as kind, p.id, p.nom, null::text as meta, p.photo, p.data, p.created_at as t, p.auteur, pr.pseudo, p.n_ajouts as n
        from tf_pub p left join tf_prof pr on pr.user_id = p.auteur and not pr.masque
        where not p.masque and (p_type is null or p_type = 'recette')
      union all
      select 'seance', s.id, s.nom, s.meta, null, s.data, s.created_at, s.auteur, pr.pseudo, s.n_copies
        from tf_pub_s s left join tf_prof pr on pr.user_id = s.auteur and not pr.masque
        where not s.masque and (p_type is null or p_type = 'seance')
    ) u
    where auth.uid() is not null
      and not exists (select 1 from tf_block b where b.actif and ((b.blocker = u.auteur and b.bloque = auth.uid()) or (b.blocker = auth.uid() and b.bloque = u.auteur)))
      and (p_q is null or p_q = '' or u.nom ilike '%' || p_q || '%' or coalesce(u.pseudo, '') ilike '%' || p_q || '%')
    order by case when p_tri = 'populaires' then u.n end desc nulls last, case when p_tri = 'recents' then u.t end desc nulls last, random()
    limit 60
  ) x;
$$;
revoke all on function public.tf_decouvrir(text, text, text) from public, anon;
grant execute on function public.tf_decouvrir(text, text, text) to authenticated;

-- Mascotte du profil public (migrations/2026-12-27-mascottes.sql)
alter table public.tf_prof add column if not exists masc jsonb;

create or replace function public.tf_prof_masc_set(p_pseudo text, p_masc jsonb) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'connexion requise'; end if;
  -- uniquement des mots simples et une couleur : rien qui puisse devenir du code à l'écran
  if p_masc is null or jsonb_typeof(p_masc) <> 'object' or length(p_masc::text) > 120
     or coalesce(p_masc ->> 'm', '') !~ '^[a-z]{1,12}$' or coalesce(p_masc ->> 'fond', '') !~ '^#[0-9A-Fa-f]{6}$'
     or coalesce(p_masc ->> 'acc', 'non') !~ '^[a-z]{1,12}$' then raise exception 'mascotte invalide'; end if;
  update tf_prof set masc = jsonb_strip_nulls(jsonb_build_object('m', p_masc ->> 'm', 'fond', p_masc ->> 'fond', 'acc', p_masc ->> 'acc'))
   where user_id = auth.uid() and lower(pseudo) = lower(trim(p_pseudo));
end $$;

-- Les mascottes des auteurs affichés : ni les profils masqués, ni les personnes bloquées dans un sens ou dans l'autre
create or replace function public.tf_prof_mascs(p_users uuid[]) returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_object_agg(p.user_id, p.masc), '{}'::jsonb) from tf_prof p
  where auth.uid() is not null and p.user_id = any(p_users[1:100]) and p.masc is not null and not p.masque
    and not exists (select 1 from tf_block b where b.actif and ((b.blocker = p.user_id and b.bloque = auth.uid()) or (b.blocker = auth.uid() and b.bloque = p.user_id)));
$$;

revoke all on function public.tf_prof_masc_set(text, jsonb), public.tf_prof_mascs(uuid[]) from public, anon;
grant execute on function public.tf_prof_masc_set(text, jsonb), public.tf_prof_mascs(uuid[]) to authenticated;
