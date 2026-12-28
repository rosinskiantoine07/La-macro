/* Mesure d'usage, sans lien avec les comptes : qui revient d'une semaine à l'autre. Un numéro tiré au hasard sur le téléphone et la date,
   rien d'autre : ni compte, ni e-mail, ni contenu. Gardé 13 mois. Lire le résultat (éditeur SQL seulement) :
   select * from tf_usage_semaines(); */
create table if not exists public.tf_usage (
  appareil uuid not null,
  jour date not null,
  primary key (appareil, jour)
);
create index if not exists tf_usage_jour on public.tf_usage (jour);
alter table public.tf_usage enable row level security;
revoke all on public.tf_usage from anon, authenticated;

create or replace function public.tf_vu(p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
declare j date := (now() at time zone 'Europe/Paris')::date;
begin
  if auth.uid() is null or p_id is null then raise exception 'non connecté'; end if;
  -- plafond par jour : un compte qui enverrait des numéros en boucle ne remplit pas la base
  if (select count(*) from tf_usage where jour = j) >= 2000 then return; end if;
  insert into tf_usage(appareil, jour) values (p_id, j) on conflict do nothing;
  if found then delete from tf_usage where jour < j - 395; end if;
end $$;
revoke all on function public.tf_vu(uuid) from public, anon;
grant execute on function public.tf_vu(uuid) to authenticated;

-- Par semaine (lundi) : appareils venus, nouveaux, et revenus de la semaine d'avant
create or replace function public.tf_usage_semaines() returns table(semaine date, actifs bigint, nouveaux bigint, revenus bigint)
language sql stable security definer set search_path = public as $$
  with s as (select distinct appareil, date_trunc('week', jour)::date as sem from tf_usage),
       d as (select appareil, min(sem) as debut from s group by appareil)
  select s.sem, count(*), count(*) filter (where d.debut = s.sem), count(p.appareil)
  from s join d using (appareil)
  left join s p on p.appareil = s.appareil and p.sem = s.sem - 7
  group by s.sem order by s.sem desc
$$;
revoke all on function public.tf_usage_semaines() from public, anon, authenticated;
