-- Agenda du coach : ses rendez-vous, rattachés à un élève, à une fiche client ou à un simple nom.
-- Modifiables par ce coach seulement ; chaque élève lit les siens (tf_coach_rdv_mes, sans la note). Un rendez-vous annulé est masqué (colonne annule).
create table if not exists public.tf_coach_rdv (
  id uuid primary key default gen_random_uuid(),
  coach uuid not null references auth.users(id) on delete cascade,
  lien uuid references public.tf_coach_liens(id) on delete set null,  -- sans cela, l'élève ne pourrait pas supprimer son compte
  fiche uuid,
  nom text not null check (char_length(nom) between 1 and 60),
  jour date not null,
  heure time not null,
  duree int not null default 60 check (duree between 5 and 480),
  lieu text not null default '' check (char_length(lieu) <= 80),
  note text not null default '' check (char_length(note) <= 500),
  annule boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists tf_coach_rdv_coach on public.tf_coach_rdv(coach, jour);
alter table public.tf_coach_rdv enable row level security;
revoke all on public.tf_coach_rdv from anon, authenticated;

create or replace function public.tf_coach_rdv_liste() returns json
language sql stable security definer set search_path = public as $$
  select coalesce(json_agg(json_build_object('id', r.id, 'lien', r.lien, 'fiche', r.fiche, 'nom', r.nom, 'jour', r.jour,
    'heure', to_char(r.heure, 'HH24:MI'), 'duree', r.duree, 'lieu', r.lieu, 'note', r.note) order by r.jour, r.heure), '[]'::json)
  from tf_coach_rdv r where r.coach = auth.uid() and not r.annule and r.jour > current_date - 400;
$$;

-- p_id vide = nouveau rendez-vous ; p_data.annule = true l'annule
create or replace function public.tf_coach_rdv_save(p_id uuid, p_data jsonb) returns uuid
language plpgsql security definer set search_path = public as $$
declare i uuid; li uuid := nullif(p_data->>'lien', '')::uuid; n text := left(trim(coalesce(p_data->>'nom', '')), 60);
begin
  if auth.uid() is null then raise exception 'non connecté'; end if;
  if p_id is not null then
    select id into i from tf_coach_rdv where id = p_id and coach = auth.uid();
    if i is null then raise exception 'rendez-vous introuvable'; end if;
    if coalesce((p_data->>'annule')::boolean, false) then
      update tf_coach_rdv set annule = true, updated_at = now() where id = i; return i;
    end if;
  end if;
  if n = '' then raise exception 'choisis la personne'; end if;
  if li is not null and not exists (select 1 from tf_coach_liens where id = li and coach = auth.uid()) then raise exception 'élève introuvable'; end if;
  if i is null then
    if (select count(*) from tf_coach_rdv where coach = auth.uid() and created_at > now() - interval '1 day') >= 200 then raise exception 'trop de rendez-vous ajoutés aujourd''hui'; end if;
    insert into tf_coach_rdv(coach, nom, jour, heure) values (auth.uid(), n, (p_data->>'jour')::date, (p_data->>'heure')::time) returning id into i;
  end if;
  update tf_coach_rdv set lien = li, fiche = nullif(p_data->>'fiche', '')::uuid, nom = n, jour = (p_data->>'jour')::date, heure = (p_data->>'heure')::time,
    duree = greatest(5, least(480, coalesce((p_data->>'duree')::int, 60))), lieu = left(trim(coalesce(p_data->>'lieu', '')), 80),
    note = left(coalesce(p_data->>'note', ''), 500), updated_at = now() where id = i;
  return i;
end $$;

revoke all on function public.tf_coach_rdv_liste(), public.tf_coach_rdv_save(uuid, jsonb) from public, anon;
grant execute on function public.tf_coach_rdv_liste(), public.tf_coach_rdv_save(uuid, jsonb) to authenticated;

-- Élève : seulement les rendez-vous de ses propres liens, sans la note privée du coach
create or replace function public.tf_coach_rdv_mes() returns json
language sql stable security definer set search_path = public as $$
  select coalesce(json_agg(json_build_object('id', r.id, 'lien', r.lien, 'coach', l.coach_nom, 'jour', r.jour,
    'heure', to_char(r.heure, 'HH24:MI'), 'duree', r.duree, 'lieu', r.lieu) order by r.jour, r.heure), '[]'::json)
  from tf_coach_rdv r join tf_coach_liens l on l.id = r.lien and l.coach = r.coach
  where l.eleve = auth.uid() and not l.revoque and not r.annule and r.jour >= current_date - 1;
$$;
revoke all on function public.tf_coach_rdv_mes() from public, anon;
grant execute on function public.tf_coach_rdv_mes() to authenticated;
