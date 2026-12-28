-- Accès sur invitation pendant la phase de test : un nouveau compte demande un code de test (places limitées) ou une
-- invitation de foyer. Les comptes qui existent ne changent pas. Sans aucun code actif, les inscriptions sont libres.
-- Les codes ne sont pas dans ce dépôt (public) : ils se créent dans Supabase, par exemple
--   insert into tf_acces(code, max) values ('<CODE EN MAJUSCULES>', 40);
-- Ouvrir à tout le monde : update tf_acces set actif = false;
create table if not exists public.tf_acces (code text primary key check (code ~ '^[A-Z0-9]{8,20}$'), max integer not null default 40, actif boolean not null default true);
create table if not exists public.tf_acces_pris (user_id uuid primary key, code text not null, cree timestamptz not null default now());
alter table public.tf_acces enable row level security;
alter table public.tf_acces_pris enable row level security;
revoke all on public.tf_acces, public.tf_acces_pris from anon, authenticated;

-- 'ok' (code de test), 'foyer' (invitation de foyer), 'plein', 'faux' ; 'libre' quand rien n'est limité.
-- Toutes les places sont communes : un compte créé avec une invitation de foyer en prend une aussi.
-- Les comptes supprimés, et ceux jamais confirmés après 24 h, rendent leur place.
create or replace function public.tf_acces_verif(p_code text) returns text
language plpgsql security definer set search_path = public as $$
declare c text := upper(regexp_replace(left(coalesce(p_code, ''), 40), '[^A-Za-z0-9]', '', 'g')); m integer; n integer; r text;
begin
  select max(a.max) into m from tf_acces a where a.actif;
  if m is null then return 'libre'; end if;
  if exists (select 1 from tf_acces where code = c and actif) then r := 'ok';
  elsif exists (select 1 from tf_invitations where code = c and expires_at > now()) then r := 'foyer';
  else return 'faux'; end if;
  select count(*) into n from tf_acces_pris p join auth.users u on u.id = p.user_id
    where u.email_confirmed_at is not null or p.cree > now() - interval '24 hours';
  return case when n < m then r else 'plein' end;
end $$;
revoke all on function public.tf_acces_verif(text) from public;
grant execute on function public.tf_acces_verif(text) to anon, authenticated;

create or replace function public.tf_acces_garde() returns trigger
language plpgsql security definer set search_path = public as $$
declare c text := upper(regexp_replace(left(coalesce(new.raw_user_meta_data->>'tf_code', ''), 40), '[^A-Za-z0-9]', '', 'g')); e text;
begin
  -- le compte de démonstration d'Apple se crée à la main dans Supabase
  if lower(coalesce(new.email, '')) = 'toqueforme+apple@gmail.com' then return new; end if;
  perform pg_advisory_xact_lock(hashtext('tf_acces'));
  e := tf_acces_verif(c);
  if e = 'libre' then return new; end if;
  if e not in ('ok', 'foyer') then raise exception 'code d''invitation requis'; end if;
  insert into tf_acces_pris (user_id, code) values (new.id, c) on conflict (user_id) do update set code = excluded.code;
  return new;
end $$;
revoke all on function public.tf_acces_garde() from public, anon, authenticated;
create or replace trigger tf_acces_garde before insert on auth.users for each row execute function public.tf_acces_garde();
