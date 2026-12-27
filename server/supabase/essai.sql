-- Essai de 14 jours : la date de début est tenue ici, une seule par compte. Changer de foyer, de téléphone ou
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
