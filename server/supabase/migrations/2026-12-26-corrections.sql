-- Corrections du 26/12/2026, à appliquer sur la base en ligne. N'efface aucune donnée, sauf une photo de recette qui ne serait pas une vraie image (la recette reste). Peut être relancé sans risque.
begin;

-- 1. Un coach que l'élève a quitté ne peut plus rouvrir son accès
create or replace function public.tf_coach_lien_set(p_lien uuid, p_patch jsonb) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'non connecté'; end if;
  if not exists (select 1 from tf_coach_liens where id = p_lien and coach = auth.uid()) then raise exception 'élève introuvable'; end if;
  if p_patch ? 'prog' and not exists (select 1 from tf_coach_progs where id = (p_patch->>'prog')::uuid and coach = auth.uid()) then raise exception 'programme introuvable'; end if;
  update tf_coach_liens set
    suivi = case when p_patch ? 'suivi' then p_patch->'suivi' else suivi end,
    nutri = case when p_patch ? 'nutri' then p_patch->'nutri' else nutri end,
    prog = case when p_patch ? 'prog' then (p_patch->>'prog')::uuid else prog end,
    revoque = revoque or coalesce((p_patch->>'revoque')::boolean, false)  -- un accès retiré ne se rouvre jamais : l'élève doit saisir un nouveau code
  where id = p_lien and coach = auth.uid();
end $$;

-- 2. Un élève qui a un rendez-vous peut supprimer son compte (le rendez-vous reste dans l'agenda du coach, sans lien)
alter table public.tf_coach_rdv drop constraint if exists tf_coach_rdv_lien_fkey;
alter table public.tf_coach_rdv add constraint tf_coach_rdv_lien_fkey foreign key (lien) references public.tf_coach_liens(id) on delete set null;
-- Élève parti (compte supprimé) : sa demande encore sans réponse est annulée, sinon elle bloquerait un créneau sans que le coach la voie
create or replace function public.tf_coach_lien_parti() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  update tf_coach_rdv set annule = true where lien = old.id and statut = 'demande';
  return old;
end $$;
revoke all on function public.tf_coach_lien_parti() from public, anon, authenticated;
drop trigger if exists tf_coach_lien_parti on public.tf_coach_liens;
create trigger tf_coach_lien_parti before delete on public.tf_coach_liens for each row execute function public.tf_coach_lien_parti();

-- 3. Photo d'une recette partagée : une vraie image entière, rien d'autre
alter table public.tf_pub drop constraint if exists tf_pub_photo_jpeg;
update public.tf_pub set photo = null where photo is not null and photo !~ '^data:image/jpeg;base64,[A-Za-z0-9+/]+={0,2}$';
alter table public.tf_pub add constraint tf_pub_photo_jpeg check (photo is null or photo ~ '^data:image/jpeg;base64,[A-Za-z0-9+/]+={0,2}$');

-- 4. Essai de 14 jours : la date de début est tenue ici, une seule par compte. Changer de foyer, de téléphone ou
-- effacer les données de l'app ne la remet pas à zéro. Appelée par abo.js, seulement quand l'abonnement est branché.
create table if not exists public.tf_essais (
  user_id uuid primary key references auth.users(id) on delete cascade,
  debut timestamptz not null default now()
);
alter table public.tf_essais enable row level security;
revoke all on public.tf_essais from public, anon, authenticated;
create or replace function public.tf_essai() returns timestamptz
language plpgsql security definer set search_path = public as $$
declare d timestamptz;
begin
  if auth.uid() is null then raise exception 'non connecté'; end if;
  insert into tf_essais(user_id) values (auth.uid()) on conflict do nothing;
  select debut into d from tf_essais where user_id = auth.uid();
  return d;
end $$;
revoke all on function public.tf_essai() from public, anon;
grant execute on function public.tf_essai() to authenticated;

commit;
