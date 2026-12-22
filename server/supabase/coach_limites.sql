-- Offre coach : limites d'élèves (10 / 30 / sans limite) et arrêt de paiement.
-- Verrou ÉTEINT tant que l'abonnement n'est pas ouvert : rien ne change pour personne.
-- Pour l'allumer : update public.tf_coach_regle set applique = true;
-- Les lignes de tf_coach_abo sont écrites par le serveur seulement (plus tard par RevenueCat).
-- Arrêt de paiement : le coach ne peut plus rien modifier, ses élèves gardent leur programme 30 jours, puis il est mis en pause.
-- Rien n'est jamais effacé.
create table if not exists public.tf_coach_regle (
  id boolean primary key default true check (id),
  applique boolean not null default false,
  grace_jours int not null default 30
);
insert into public.tf_coach_regle(id) values (true) on conflict do nothing;
create table if not exists public.tf_coach_abo (
  coach uuid primary key references auth.users(id) on delete cascade,
  palier text not null check (palier in ('coach10', 'coach30', 'coachx')),
  fin timestamptz not null
);
alter table public.tf_coach_regle enable row level security;
alter table public.tf_coach_abo enable row level security;
revoke all on public.tf_coach_regle, public.tf_coach_abo from anon, authenticated;

create or replace function public.tf_coach_applique() returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((select applique from tf_coach_regle), false);
$$;
-- Nombre d'élèves permis : null si la formule n'est pas active
create or replace function public.tf_coach_max(p_coach uuid) returns int language sql stable security definer set search_path = public as $$
  select case palier when 'coach10' then 10 when 'coach30' then 30 else 1000000 end from tf_coach_abo where coach = p_coach and fin > now();
$$;
-- L'élève voit-il encore le programme ? (formule active, ou arrêtée depuis moins de 30 jours)
create or replace function public.tf_coach_visible(p_coach uuid) returns boolean language sql stable security definer set search_path = public as $$
  select not tf_coach_applique() or exists (select 1 from tf_coach_abo a, tf_coach_regle r
    where a.coach = p_coach and a.fin + make_interval(days => r.grace_jours) > now());
$$;
create or replace function public.tf_coach_nb(p_coach uuid) returns int language sql stable security definer set search_path = public as $$
  select count(distinct eleve)::int from tf_coach_liens where coach = p_coach and eleve is not null and not revoque;
$$;

create or replace function public.tf_coach_garde_liens() returns trigger language plpgsql security definer set search_path = public as $$
declare m int; nouveau boolean; modif boolean; code boolean;
begin
  if not tf_coach_applique() or new.revoque then return new; end if;   -- retirer un accès reste toujours possible
  code := tg_op = 'INSERT' and new.eleve is null;
  if tg_op = 'INSERT' then nouveau := new.eleve is not null; modif := false;
  else
    nouveau := new.eleve is not null and old.eleve is null;
    modif := auth.uid() = new.coach and (new.nutri is distinct from old.nutri or new.suivi is distinct from old.suivi
             or (new.prog is distinct from old.prog and new.prog is not null));
  end if;
  if not (code or nouveau or modif) then return new; end if;
  perform pg_advisory_xact_lock(hashtext(new.coach::text));
  m := tf_coach_max(new.coach);
  if m is null then
    raise exception '%', case when auth.uid() = new.coach then 'Ton offre coach est arrêtée : réactive-la pour continuer' else 'L’offre de ce coach est arrêtée' end;
  end if;
  if (code or nouveau) and tf_coach_nb(new.coach) >= m
     and not exists (select 1 from tf_coach_liens where coach = new.coach and eleve = new.eleve and not revoque) then
    raise exception '%', case when auth.uid() = new.coach then format('Tu as déjà %s élèves : passe à la formule supérieure', m) else 'Ce coach n’a plus de place pour un nouvel élève' end;
  end if;
  return new;
end $$;

create or replace function public.tf_coach_garde_progs() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tf_coach_applique() and tf_coach_max(new.coach) is null and (tg_op = 'INSERT' or new.data is distinct from old.data) then
    raise exception 'Ton offre coach est arrêtée : réactive-la pour continuer';
  end if;
  return new;
end $$;

create or replace function public.tf_coach_garde_events() returns trigger language plpgsql security definer set search_path = public as $$
declare c uuid;
begin
  if new.role = 'coach' and tf_coach_applique() then
    select coach into c from tf_coach_liens where id = new.lien;
    if tf_coach_max(c) is null then raise exception 'Ton offre coach est arrêtée : réactive-la pour continuer'; end if;
  end if;
  return new;
end $$;

create or replace trigger tf_coach_garde before insert or update on public.tf_coach_liens for each row execute function public.tf_coach_garde_liens();
create or replace trigger tf_coach_garde before insert or update on public.tf_coach_progs for each row execute function public.tf_coach_garde_progs();
create or replace trigger tf_coach_garde before insert on public.tf_coach_events for each row execute function public.tf_coach_garde_events();

-- Élève : programme et repas mis en pause 30 jours après l'arrêt du coach
create or replace function public.tf_coach_mes_coachs() returns json
language sql stable security definer set search_path = public as $$
  select coalesce(json_agg(json_build_object('id', l.id, 'code', l.code, 'coach', l.coach_nom, 'opts', l.opts, 'repas_ok', l.repas_ok, 'moi', l.eleve_nom,
    'nutri', case when v.ok then l.nutri else '{}'::jsonb end, 'prog', case when v.ok then p.data end, 'pause', not v.ok,
    'events', (select coalesce(json_agg(e order by e.id), '[]'::json) from (select id, role, kind, data, created_at from tf_coach_events
               where lien = l.id and kind in ('retour', 'reponse', 'seance', 'douleur') and created_at > now() - interval '60 days' order by id desc limit 80) e)
  ) order by l.joined_at), '[]'::json)
  from tf_coach_liens l left join tf_coach_progs p on p.id = l.prog cross join lateral (select tf_coach_visible(l.coach) as ok) v
  where l.eleve = auth.uid() and not l.revoque;
$$;

-- Coach : où j'en suis
create or replace function public.tf_coach_offre() returns json language sql stable security definer set search_path = public as $$
  select json_build_object('applique', tf_coach_applique(), 'eleves', tf_coach_nb(auth.uid()), 'max', tf_coach_max(auth.uid()),
    'fin', (select fin from tf_coach_abo where coach = auth.uid())) where auth.uid() is not null;
$$;

revoke all on function public.tf_coach_applique(), public.tf_coach_max(uuid), public.tf_coach_visible(uuid), public.tf_coach_nb(uuid),
  public.tf_coach_garde_liens(), public.tf_coach_garde_progs(), public.tf_coach_garde_events(), public.tf_coach_offre() from public, anon, authenticated;
grant execute on function public.tf_coach_offre() to authenticated;
