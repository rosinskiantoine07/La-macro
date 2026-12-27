-- Repas en photo : qui y a droit, et combien de photos par jour. Lu par la fonction « repas-photo » seulement (clé service_role).
-- Copie de ce qui est installé sur Supabase (relevé le 26/12/2026).
create table if not exists public.tf_ia_acces (
  user_id uuid primary key references auth.users(id) on delete cascade,
  quota_jour integer not null default 30,
  note text,
  created_at timestamptz not null default now()
);
create table if not exists public.tf_ia_usage (
  user_id uuid not null references auth.users(id) on delete cascade,
  jour date not null default ((now() at time zone 'Europe/Paris')::date),
  n integer not null default 0,
  primary key (user_id, jour)
);
alter table public.tf_ia_acces enable row level security;
alter table public.tf_ia_usage enable row level security;
revoke all on public.tf_ia_acces, public.tf_ia_usage from anon, authenticated;

create or replace function public.tf_ia_droit(p_uid uuid, p_compter boolean) returns json
language plpgsql security definer set search_path = public as $$
declare q int; j date := (now() at time zone 'Europe/Paris')::date; c int;
begin
  select quota_jour into q from tf_ia_acces where user_id = p_uid;
  if q is null then return json_build_object('ok', false, 'raison', 'reserve'); end if;
  select coalesce(n, 0) into c from tf_ia_usage where user_id = p_uid and jour = j;
  c := coalesce(c, 0);
  if not p_compter then return json_build_object('ok', true, 'reste', greatest(q - c, 0)); end if;
  if c >= q then return json_build_object('ok', false, 'raison', 'quota', 'reste', 0); end if;
  insert into tf_ia_usage(user_id, jour, n) values (p_uid, j, 1)
    on conflict (user_id, jour) do update set n = tf_ia_usage.n + 1 returning n into c;
  return json_build_object('ok', true, 'reste', greatest(q - c, 0));
end $$;
revoke all on function public.tf_ia_droit(uuid, boolean) from public, anon, authenticated;
grant execute on function public.tf_ia_droit(uuid, boolean) to service_role;
