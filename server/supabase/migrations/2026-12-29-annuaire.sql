-- Annuaire « Coachs près de chez toi » : un coach s'inscrit lui-même ; il n'apparaît qu'une fois sa carte professionnelle
-- vérifiée (statut passé à 'verifie' à la main par l'équipe). Un utilisateur majeur lui envoie une demande, le coach répond.
-- Aucune table n'est lisible directement : tout passe par les fonctions tf_annuaire_*, réservées aux comptes connectés.
create table if not exists public.tf_annuaire_coach (
  coach uuid primary key references auth.users(id) on delete cascade,
  nom text not null check (char_length(nom) between 2 and 40),
  spec text[] not null default '{}',
  bio text not null default '' check (char_length(bio) <= 300),
  ville text not null check (char_length(ville) between 1 and 60),
  lat double precision not null check (lat between -90 and 90),
  lon double precision not null check (lon between -180 and 180),
  rayon int not null default 15 check (rayon between 1 and 100),
  distanciel boolean not null default false,
  tarif text not null default '' check (char_length(tarif) <= 30),
  carte text not null check (char_length(carte) between 5 and 30),
  tel text not null default '' check (tel ~ '^(\+?[0-9 .]{9,20})?$'),
  insta text not null default '' check (insta ~ '^[A-Za-z0-9._]{0,30}$'),
  actif boolean not null default true,
  statut text not null default 'attente' check (statut in ('attente', 'verifie', 'refuse')),
  updated_at timestamptz not null default now()
);
create table if not exists public.tf_annuaire_demande (
  id uuid primary key default gen_random_uuid(),
  coach uuid not null references auth.users(id) on delete cascade,
  eleve uuid not null references auth.users(id) on delete cascade,
  prenom text not null check (char_length(prenom) between 1 and 40),
  ville text not null default '' check (char_length(ville) <= 60),
  objectif text not null default '' check (char_length(objectif) <= 60),
  tel text not null default '' check (tel ~ '^(\+?[0-9 .]{9,20})?$'),
  message text not null check (char_length(message) between 1 and 500),
  reponse text not null default '' check (char_length(reponse) <= 500),
  created_at timestamptz not null default now(),
  unique (coach, eleve)
);
create index if not exists tf_annuaire_demande_eleve on public.tf_annuaire_demande(eleve);
create table if not exists public.tf_annuaire_signal (
  coach uuid not null references auth.users(id) on delete cascade,
  par uuid not null references auth.users(id) on delete cascade,
  motif text not null default '' check (char_length(motif) <= 300),
  created_at timestamptz not null default now(),
  primary key (coach, par)
);
alter table public.tf_annuaire_coach enable row level security;
alter table public.tf_annuaire_demande enable row level security;
alter table public.tf_annuaire_signal enable row level security;
revoke all on public.tf_annuaire_coach, public.tf_annuaire_demande, public.tf_annuaire_signal from anon, authenticated;

-- Coach : sa fiche et les demandes reçues
create or replace function public.tf_annuaire_moi() returns json
language sql stable security definer set search_path = public as $$
  select json_build_object(
    'fiche', (select to_json(c) from (select nom, spec, bio, ville, lat, lon, rayon, distanciel, tarif, carte, tel, insta, actif, statut
                                      from tf_annuaire_coach where coach = auth.uid()) c),
    'demandes', coalesce((select json_agg(d order by d.created_at desc) from (select id, prenom, ville, objectif, tel, message, reponse, created_at
                          from tf_annuaire_demande where coach = auth.uid() order by created_at desc limit 100) d), '[]'::json));
$$;

-- Changer son nom ou son numéro de carte repasse la fiche en vérification ; le statut ne se choisit jamais d'ici
create or replace function public.tf_annuaire_enregistrer(p jsonb) returns text
language plpgsql security definer set search_path = public as $$
declare n text := left(trim(coalesce(p->>'nom', '')), 40); k text := left(trim(coalesce(p->>'carte', '')), 30); s text;
begin
  if auth.uid() is null then raise exception 'non connecté'; end if;
  if char_length(n) < 2 then raise exception 'écris ton nom'; end if;
  if char_length(k) < 5 then raise exception 'écris le numéro de ta carte professionnelle'; end if;
  if trim(coalesce(p->>'ville', '')) = '' or p->>'lat' is null or p->>'lon' is null then raise exception 'choisis ta ville'; end if;
  if trim(coalesce(p->>'tel', '')) !~ '^(\+?[0-9 .]{9,20})?$' then raise exception 'numéro de téléphone incorrect'; end if;
  if ltrim(trim(coalesce(p->>'insta', '')), '@') !~ '^[A-Za-z0-9._]{0,30}$' then raise exception 'nom Instagram incorrect'; end if;
  insert into tf_annuaire_coach(coach, nom, ville, lat, lon, carte) values (auth.uid(), n, left(trim(p->>'ville'), 60), (p->>'lat')::float8, (p->>'lon')::float8, k)
    on conflict (coach) do nothing;
  update tf_annuaire_coach set
    statut = case when nom is distinct from n or carte is distinct from k then 'attente' else statut end,
    nom = n, carte = k, ville = left(trim(p->>'ville'), 60), lat = (p->>'lat')::float8, lon = (p->>'lon')::float8,
    spec = array(select x from jsonb_array_elements_text(case when jsonb_typeof(p->'spec') = 'array' then p->'spec' else '[]'::jsonb end) x
                 where x in ('poids', 'muscle', 'forme', 'debutant', 'nutrition', 'domicile') group by x),
    bio = left(trim(coalesce(p->>'bio', '')), 300),
    rayon = greatest(1, least(100, coalesce((p->>'rayon')::int, 15))),
    distanciel = coalesce((p->>'distanciel')::boolean, false),
    tarif = left(trim(coalesce(p->>'tarif', '')), 30),
    tel = trim(coalesce(p->>'tel', '')), insta = ltrim(trim(coalesce(p->>'insta', '')), '@'),
    actif = coalesce((p->>'actif')::boolean, true), updated_at = now()
  where coach = auth.uid() returning statut into s;
  return s;
end $$;

-- Retirer sa fiche : elle disparaît, avec les demandes reçues
create or replace function public.tf_annuaire_retirer() returns void
language sql security definer set search_path = public as $$
  delete from tf_annuaire_demande where coach = auth.uid();
  delete from tf_annuaire_coach where coach = auth.uid();
$$;

-- Coachs autour d'un point (le centre de la ville, jamais enregistré) : ceux dont la zone couvre ce point, et ceux à distance.
-- Seulement les fiches vérifiées, actives, et signalées par moins de 3 personnes. Le numéro de carte n'est jamais donné.
create or replace function public.tf_annuaire_liste(p_lat double precision, p_lon double precision) returns json
language plpgsql stable security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'non connecté'; end if;
  return coalesce((select json_agg(x order by x.proche desc, x.km) from (
    select c.coach as id, c.nom, c.spec, c.bio, c.ville, c.tarif, c.distanciel, c.tel, c.insta, round(d.km)::int as km, d.km <= c.rayon as proche
    from tf_annuaire_coach c
    cross join lateral (select 6371 * 2 * asin(least(1, sqrt(power(sin(radians(c.lat - p_lat) / 2), 2)
        + cos(radians(p_lat)) * cos(radians(c.lat)) * power(sin(radians(c.lon - p_lon) / 2), 2)))) as km) d
    where c.actif and c.statut = 'verifie' and c.coach <> auth.uid() and (d.km <= c.rayon or c.distanciel)
      and (select count(*) from tf_annuaire_signal s where s.coach = c.coach) < 3
      and not exists (select 1 from tf_annuaire_signal s where s.coach = c.coach and s.par = auth.uid())
    order by d.km <= c.rayon desc, d.km limit 40) x), '[]'::json);
end $$;

-- Demande de contact : majeurs seulement, une par coach, 5 par jour
create or replace function public.tf_annuaire_demander(p_coach uuid, p jsonb) returns uuid
language plpgsql security definer set search_path = public as $$
declare i uuid; m text := left(trim(coalesce(p->>'message', '')), 500); n text := left(trim(coalesce(p->>'prenom', '')), 40);
begin
  if auth.uid() is null then raise exception 'non connecté'; end if;
  if coalesce(p->>'majeur', '') <> 'true' then raise exception 'réservé aux personnes majeures'; end if;
  if n = '' then raise exception 'écris ton prénom'; end if;
  if m = '' then raise exception 'écris un message'; end if;
  if trim(coalesce(p->>'tel', '')) !~ '^(\+?[0-9 .]{9,20})?$' then raise exception 'numéro de téléphone incorrect'; end if;
  if not exists (select 1 from tf_annuaire_coach where coach = p_coach and actif and statut = 'verifie' and coach <> auth.uid()) then raise exception 'coach indisponible'; end if;
  if exists (select 1 from tf_annuaire_demande where coach = p_coach and eleve = auth.uid()) then raise exception 'tu as déjà écrit à ce coach'; end if;
  if (select count(*) from tf_annuaire_demande where eleve = auth.uid() and created_at > now() - interval '1 day') >= 5 then raise exception '5 demandes par jour au plus'; end if;
  if (select count(*) from tf_annuaire_demande where coach = p_coach and created_at > now() - interval '1 day') >= 50 then raise exception 'ce coach a reçu trop de demandes aujourd''hui'; end if;
  insert into tf_annuaire_demande(coach, eleve, prenom, ville, objectif, tel, message)
    values (p_coach, auth.uid(), n, left(trim(coalesce(p->>'ville', '')), 60), left(trim(coalesce(p->>'objectif', '')), 60), trim(coalesce(p->>'tel', '')), m)
    returning id into i;
  return i;
end $$;

create or replace function public.tf_annuaire_mes_demandes() returns json
language sql stable security definer set search_path = public as $$
  select coalesce(json_agg(x order by x.created_at desc), '[]'::json) from (
    select d.id, d.coach, coalesce(c.nom, 'Coach') as nom, d.message, d.reponse, d.created_at
    from tf_annuaire_demande d left join tf_annuaire_coach c on c.coach = d.coach where d.eleve = auth.uid()) x;
$$;

create or replace function public.tf_annuaire_repondre(p_id uuid, p_texte text) returns void
language plpgsql security definer set search_path = public as $$
begin
  update tf_annuaire_demande set reponse = left(trim(coalesce(p_texte, '')), 500)
    where id = p_id and coach = auth.uid() and trim(coalesce(p_texte, '')) <> '';
  if not found then raise exception 'demande introuvable'; end if;
end $$;

-- Effacer une demande : celui qui l'a envoyée ou le coach qui l'a reçue
create or replace function public.tf_annuaire_supprimer(p_id uuid) returns void
language sql security definer set search_path = public as $$
  delete from tf_annuaire_demande where id = p_id and (eleve = auth.uid() or coach = auth.uid());
$$;

create or replace function public.tf_annuaire_signaler(p_coach uuid, p_motif text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'non connecté'; end if;
  if (select count(*) from tf_annuaire_signal where par = auth.uid() and created_at > now() - interval '1 day') >= 10 then raise exception 'trop de signalements aujourd''hui'; end if;
  insert into tf_annuaire_signal(coach, par, motif) select coach, auth.uid(), left(coalesce(p_motif, ''), 300) from tf_annuaire_coach where coach = p_coach and coach <> auth.uid()
    on conflict do nothing;
end $$;

revoke all on function public.tf_annuaire_moi(), public.tf_annuaire_enregistrer(jsonb), public.tf_annuaire_retirer(),
  public.tf_annuaire_liste(double precision, double precision), public.tf_annuaire_demander(uuid, jsonb), public.tf_annuaire_mes_demandes(),
  public.tf_annuaire_repondre(uuid, text), public.tf_annuaire_supprimer(uuid), public.tf_annuaire_signaler(uuid, text) from public, anon;
grant execute on function public.tf_annuaire_moi(), public.tf_annuaire_enregistrer(jsonb), public.tf_annuaire_retirer(),
  public.tf_annuaire_liste(double precision, double precision), public.tf_annuaire_demander(uuid, jsonb), public.tf_annuaire_mes_demandes(),
  public.tf_annuaire_repondre(uuid, text), public.tf_annuaire_supprimer(uuid), public.tf_annuaire_signaler(uuid, text) to authenticated;
