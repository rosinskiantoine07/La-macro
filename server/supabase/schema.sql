-- Toque & Forme : base de données (Supabase, région Europe)
-- À coller une seule fois dans Supabase → SQL Editor → New query → Run.
-- Principe : chaque foyer a un document JSON (data). Seuls ses membres, connectés, peuvent le lire ou l'écrire.
-- Les tables sont fermées (RLS sans règle d'accès direct) : tout passe par les fonctions ci-dessous, qui vérifient auth.uid().

create table if not exists public.tf_foyers (
  id uuid primary key default gen_random_uuid(),
  data jsonb not null default '{}'::jsonb,
  rev integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists public.tf_membres (
  foyer_id uuid not null references public.tf_foyers(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'membre' check (role in ('owner', 'membre')),
  joined_at timestamptz not null default now(),
  primary key (foyer_id, user_id)
);
create index if not exists tf_membres_user on public.tf_membres(user_id);
create table if not exists public.tf_invitations (
  code text primary key,
  foyer_id uuid not null references public.tf_foyers(id) on delete cascade,
  created_by uuid references auth.users(id) on delete set null,
  expires_at timestamptz not null default now() + interval '7 days',
  uses integer not null default 0
);

alter table public.tf_foyers enable row level security;
alter table public.tf_membres enable row level security;
alter table public.tf_invitations enable row level security;
-- aucune règle : personne ne lit ni n'écrit les tables directement
revoke all on public.tf_foyers, public.tf_membres, public.tf_invitations from anon, authenticated;

-- Écrit une valeur à un chemin (crée les niveaux manquants)
create or replace function public.tf_set_path(doc jsonb, path text[], val jsonb) returns jsonb
language plpgsql immutable as $$
declare k text := path[1]; sub jsonb;
begin
  if doc is null or jsonb_typeof(doc) <> 'object' then doc := '{}'::jsonb; end if;
  if array_length(path, 1) = 1 then return doc || jsonb_build_object(k, val); end if;
  sub := doc -> k;
  return doc || jsonb_build_object(k, public.tf_set_path(sub, path[2:], val));
end $$;

create or replace function public.tf_is_member(p_foyer uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from tf_membres where foyer_id = p_foyer and user_id = auth.uid());
$$;

-- Mes foyers
create or replace function public.tf_my_foyers() returns table (foyer_id uuid, role text, nom text, membres integer)
language sql stable security definer set search_path = public as $$
  select m.foyer_id, m.role, f.data #>> '{mxfoyer,nom}', (select count(*)::int from tf_membres x where x.foyer_id = m.foyer_id)
  from tf_membres m join tf_foyers f on f.id = m.foyer_id where m.user_id = auth.uid() order by m.joined_at;
$$;

-- Créer un foyer (on en devient responsable). 3 foyers maximum par personne.
create or replace function public.tf_create_foyer(p_data jsonb default '{}'::jsonb) returns uuid
language plpgsql security definer set search_path = public as $$
declare fid uuid;
begin
  if auth.uid() is null then raise exception 'non connecté'; end if;
  if (select count(*) from tf_membres where user_id = auth.uid() and role = 'owner') >= 3 then raise exception 'trop de foyers'; end if;
  if octet_length(coalesce(p_data, '{}')::text) > 2000000 then raise exception 'données trop grosses'; end if;
  insert into tf_foyers(data) values (coalesce(p_data, '{}'::jsonb)) returning id into fid;
  insert into tf_membres(foyer_id, user_id, role) values (fid, auth.uid(), 'owner');
  return fid;
end $$;

-- Lire le foyer
create or replace function public.tf_get(p_foyer uuid) returns json
language plpgsql stable security definer set search_path = public as $$
declare r record;
begin
  if not tf_is_member(p_foyer) then raise exception 'accès refusé'; end if;
  select data, rev into r from tf_foyers where id = p_foyer;
  return json_build_object('data', r.data, 'rev', r.rev);
end $$;

-- Modifier le foyer : liste d'opérations [{p:'mxl.a1', v:...} | {p:'mxl.a1', d:true}], chemins mx* uniquement
create or replace function public.tf_patch(p_foyer uuid, p_ops jsonb) returns integer
language plpgsql security definer set search_path = public as $$
declare o jsonb; d jsonb; pth text[]; nrev integer;
begin
  if not tf_is_member(p_foyer) then raise exception 'accès refusé'; end if;
  if jsonb_typeof(p_ops) <> 'array' or jsonb_array_length(p_ops) > 500 then raise exception 'opérations invalides'; end if;
  select data into d from tf_foyers where id = p_foyer for update;
  for o in select * from jsonb_array_elements(p_ops) loop
    if (o->>'p') !~ '^mx[a-z]*(\.[^.]{1,80}){0,8}$' then raise exception 'chemin refusé'; end if;
    pth := string_to_array(o->>'p', '.');
    if coalesce((o->>'d')::boolean, false) then d := d #- pth; else d := tf_set_path(d, pth, o->'v'); end if;
  end loop;
  if octet_length(d::text) > 2000000 then raise exception 'données trop grosses'; end if;
  update tf_foyers set data = d, rev = rev + 1, updated_at = now() where id = p_foyer returning rev into nrev;
  return nrev;
end $$;

-- Inviter : code de 10 caractères valable 7 jours
create or replace function public.tf_invite(p_foyer uuid) returns text
language plpgsql security definer set search_path = public as $$
declare c text; alpha text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; i int; rb bytea := decode(replace(gen_random_uuid()::text, '-', ''), 'hex');
begin
  if not tf_is_member(p_foyer) then raise exception 'accès refusé'; end if;
  delete from tf_invitations where expires_at < now();
  c := ''; for i in 1..10 loop c := c || substr(alpha, 1 + (get_byte(rb, i) % length(alpha)), 1); end loop;
  insert into tf_invitations(code, foyer_id, created_by) values (c, p_foyer, auth.uid());
  return c;
end $$;

-- Rejoindre avec un code d'invitation (6 membres maximum)
create or replace function public.tf_join(p_code text) returns uuid
language plpgsql security definer set search_path = public as $$
declare inv record;
begin
  if auth.uid() is null then raise exception 'non connecté'; end if;
  select * into inv from tf_invitations where code = upper(regexp_replace(p_code, '[^A-Za-z0-9]', '', 'g')) and expires_at > now();
  if inv is null then raise exception 'invitation inconnue ou expirée'; end if;
  if (select count(*) from tf_membres where foyer_id = inv.foyer_id) >= 6 then raise exception 'foyer complet'; end if;
  insert into tf_membres(foyer_id, user_id) values (inv.foyer_id, auth.uid()) on conflict do nothing;
  update tf_invitations set uses = uses + 1 where code = inv.code;
  return inv.foyer_id;
end $$;

-- Quitter un foyer (le dernier membre qui part l'efface)
create or replace function public.tf_leave(p_foyer uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  delete from tf_membres where foyer_id = p_foyer and user_id = auth.uid();
  delete from tf_foyers f where f.id = p_foyer and not exists (select 1 from tf_membres m where m.foyer_id = f.id);
  -- si le responsable part, le membre le plus ancien le devient
  update tf_membres set role = 'owner' where (foyer_id, user_id) = (
    select foyer_id, user_id from tf_membres where foyer_id = p_foyer order by joined_at limit 1)
    and not exists (select 1 from tf_membres where foyer_id = p_foyer and role = 'owner');
end $$;

-- Supprimer mon compte et mes données (exigé par Apple et le RGPD)
create or replace function public.tf_delete_account() returns void
language plpgsql security definer set search_path = public, auth as $$
declare f uuid;
begin
  if auth.uid() is null then raise exception 'non connecté'; end if;
  for f in select foyer_id from tf_membres where user_id = auth.uid() loop perform tf_leave(f); end loop;
  delete from auth.users where id = auth.uid();
end $$;

revoke all on function public.tf_set_path(jsonb, text[], jsonb), public.tf_is_member(uuid) from public, anon, authenticated;
revoke all on function public.tf_my_foyers(), public.tf_create_foyer(jsonb), public.tf_get(uuid), public.tf_patch(uuid, jsonb), public.tf_invite(uuid), public.tf_join(text), public.tf_leave(uuid), public.tf_delete_account() from public, anon;
grant execute on function public.tf_my_foyers(), public.tf_create_foyer(jsonb), public.tf_get(uuid), public.tf_patch(uuid, jsonb), public.tf_invite(uuid), public.tf_join(text), public.tf_leave(uuid), public.tf_delete_account() to authenticated;

-- ---------- Partages : une séance ou une semaine de plats envoyée à quelqu'un ----------
-- Le contenu n'est lisible que par une personne connectée à un compte Toque & Forme (il faut l'app).
-- Sans compte, tf_share_peek ne donne que le type, le prénom de l'envoyeur, le titre et le nombre d'éléments.
create table if not exists public.tf_partages (
  code text primary key,
  kind text not null check (kind in ('seance', 'semaine')),
  titre text not null default '',
  de text not null default '',
  n integer not null default 0,
  data jsonb not null,
  created_by uuid references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '30 days',
  vues integer not null default 0
);
create index if not exists tf_partages_by on public.tf_partages(created_by, created_at);
alter table public.tf_partages enable row level security;
revoke all on public.tf_partages from anon, authenticated;

create or replace function public.tf_share(p_kind text, p_titre text, p_de text, p_n integer, p_data jsonb) returns text
language plpgsql security definer set search_path = public as $$
declare c text; alpha text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; i int; rb bytea := decode(replace(gen_random_uuid()::text, '-', ''), 'hex');
begin
  if auth.uid() is null then raise exception 'non connecté'; end if;
  if p_kind not in ('seance', 'semaine') then raise exception 'type inconnu'; end if;
  if octet_length(coalesce(p_data, 'null')::text) > 100000 then raise exception 'partage trop gros'; end if;
  if (select count(*) from tf_partages where created_by = auth.uid() and created_at > now() - interval '1 day') >= 40 then raise exception 'trop de partages aujourd''hui'; end if;
  c := ''; for i in 1..8 loop c := c || substr(alpha, 1 + (get_byte(rb, i) % length(alpha)), 1); end loop;
  insert into tf_partages(code, kind, titre, de, n, data, created_by)
  values (c, p_kind, left(coalesce(p_titre, ''), 80), left(coalesce(p_de, ''), 40), greatest(0, least(coalesce(p_n, 0), 999)), p_data, auth.uid());
  return c;
end $$;

-- Aperçu sans compte : pas le contenu
create or replace function public.tf_share_peek(p_code text) returns json
language sql stable security definer set search_path = public as $$
  select json_build_object('kind', kind, 'titre', titre, 'de', de, 'n', n) from tf_partages
  where code = upper(regexp_replace(p_code, '[^A-Za-z0-9]', '', 'g')) and expires_at > now();
$$;

-- Contenu : seulement connecté
create or replace function public.tf_share_get(p_code text) returns json
language plpgsql security definer set search_path = public as $$
declare r record;
begin
  if auth.uid() is null then raise exception 'non connecté'; end if;
  select * into r from tf_partages where code = upper(regexp_replace(p_code, '[^A-Za-z0-9]', '', 'g')) and expires_at > now();
  if r is null then raise exception 'partage inconnu ou expiré'; end if;
  if r.created_by is distinct from auth.uid() then update tf_partages set vues = vues + 1 where code = r.code; end if;
  return json_build_object('code', r.code, 'kind', r.kind, 'titre', r.titre, 'de', r.de, 'n', r.n, 'data', r.data);
end $$;

revoke all on function public.tf_share(text, text, text, integer, jsonb), public.tf_share_get(text), public.tf_share_peek(text) from public, anon;
grant execute on function public.tf_share(text, text, text, integer, jsonb), public.tf_share_get(text) to authenticated;
grant execute on function public.tf_share_peek(text) to anon, authenticated;
