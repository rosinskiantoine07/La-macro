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

-- ---------- Mode coach : un coach crée des programmes et les partage à ses élèves avec un code ----------
-- tf_coach_progs : programmes écrits par un coach (contenu : jours, exercices, séries, consignes).
-- tf_coach_liens : un élève relié à un coach (ou un code pas encore utilisé quand eleve est vide).
--   Le coach peut retirer l'accès (revoque) : l'élève ne reçoit plus le programme.
-- tf_coach_events : ce qui se passe entre eux (début de séance, séries en direct, séance finie, douleur,
--   retour du coach, réponse de l'élève, capture d'écran repérée, moyenne repas si l'élève l'accepte).
-- Rien n'est jamais effacé par ces fonctions : on marque (archive, revoque).
create table if not exists public.tf_coach_progs (
  id uuid primary key default gen_random_uuid(),
  coach uuid not null references auth.users(id) on delete cascade,
  data jsonb not null,
  archive boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists tf_coach_progs_coach on public.tf_coach_progs(coach);
create table if not exists public.tf_coach_liens (
  id uuid primary key default gen_random_uuid(),
  code text not null,
  coach uuid not null references auth.users(id) on delete cascade,
  coach_nom text not null default '',
  prog uuid references public.tf_coach_progs(id) on delete set null,
  eleve uuid references auth.users(id) on delete cascade,
  eleve_nom text not null default '',
  opts jsonb not null default '{}'::jsonb,       -- { un: true (un seul élève), protege: true, voir: true, repartage: false }
  suivi jsonb not null default '{}'::jsonb,      -- { niveau: leger|normal|pousse, debut, serie, fin, manquee, repas }
  nutri jsonb not null default '{}'::jsonb,      -- { kcal, p } fixés par le coach
  repas_ok boolean not null default false,       -- l'élève accepte que le coach voie sa moyenne repas
  revoque boolean not null default false,
  created_at timestamptz not null default now(),
  joined_at timestamptz
);
create index if not exists tf_coach_liens_code on public.tf_coach_liens(code);
create index if not exists tf_coach_liens_coach on public.tf_coach_liens(coach);
create index if not exists tf_coach_liens_eleve on public.tf_coach_liens(eleve);
create table if not exists public.tf_coach_events (
  id bigserial primary key,
  lien uuid not null references public.tf_coach_liens(id) on delete cascade,
  par uuid references auth.users(id) on delete set null,
  role text not null check (role in ('coach', 'eleve')),
  kind text not null check (kind in ('debut', 'serie', 'seance', 'douleur', 'retour', 'reponse', 'capture', 'repas')),
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists tf_coach_events_lien on public.tf_coach_events(lien, id);
alter table public.tf_coach_progs enable row level security;
alter table public.tf_coach_liens enable row level security;
alter table public.tf_coach_events enable row level security;
revoke all on public.tf_coach_progs, public.tf_coach_liens, public.tf_coach_events from anon, authenticated;

create or replace function public.tf_coach_clean(p_code text) returns text language sql immutable set search_path = public as $$
  select upper(regexp_replace(coalesce(p_code, ''), '[^A-Za-z0-9]', '', 'g'));
$$;

-- Coach : créer ou modifier un programme (p_id vide = nouveau). Renvoie son id.
create or replace function public.tf_coach_prog_save(p_id uuid, p_data jsonb) returns uuid
language plpgsql security definer set search_path = public as $$
declare i uuid;
begin
  if auth.uid() is null then raise exception 'non connecté'; end if;
  if octet_length(coalesce(p_data, 'null')::text) > 200000 then raise exception 'programme trop gros'; end if;
  if p_id is null then
    if (select count(*) from tf_coach_progs where coach = auth.uid() and not archive) >= 200 then raise exception 'trop de programmes'; end if;
    insert into tf_coach_progs(coach, data) values (auth.uid(), p_data) returning id into i; return i;
  end if;
  update tf_coach_progs set data = p_data, updated_at = now() where id = p_id and coach = auth.uid() returning id into i;
  if i is null then raise exception 'programme introuvable'; end if;
  return i;
end $$;

create or replace function public.tf_coach_prog_archive(p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'non connecté'; end if;
  update tf_coach_progs set archive = true, updated_at = now() where id = p_id and coach = auth.uid();
end $$;

-- Coach : créer un code pour un programme. Renvoie le code (7 caractères).
create or replace function public.tf_coach_code(p_prog uuid, p_opts jsonb, p_coach_nom text) returns text
language plpgsql security definer set search_path = public as $$
declare c text; alpha text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; i int; rb bytea; tries int := 0;
begin
  if auth.uid() is null then raise exception 'non connecté'; end if;
  if not exists (select 1 from tf_coach_progs where id = p_prog and coach = auth.uid() and not archive) then raise exception 'programme introuvable'; end if;
  if (select count(*) from tf_coach_liens where coach = auth.uid() and created_at > now() - interval '1 day') >= 60 then raise exception 'trop de codes aujourd''hui'; end if;
  loop
    rb := decode(replace(gen_random_uuid()::text, '-', ''), 'hex'); c := '';
    for i in 1..7 loop c := c || substr(alpha, 1 + (get_byte(rb, i) % length(alpha)), 1); end loop;
    exit when not exists (select 1 from tf_coach_liens where code = c) or tries > 5; tries := tries + 1;
  end loop;
  insert into tf_coach_liens(code, coach, coach_nom, prog, opts, suivi)
  values (c, auth.uid(), left(coalesce(p_coach_nom, ''), 40), p_prog,
          jsonb_build_object('un', coalesce((p_opts->>'un')::boolean, true), 'protege', coalesce((p_opts->>'protege')::boolean, true),
                             'voir', coalesce((p_opts->>'voir')::boolean, true), 'repartage', coalesce((p_opts->>'repartage')::boolean, false)),
          '{"niveau":"normal"}'::jsonb);
  return c;
end $$;

-- Élève : aperçu d'un code avant d'accepter (coach, programme, ce que le coach verra)
create or replace function public.tf_coach_peek(p_code text) returns json
language plpgsql security definer set search_path = public as $$
declare l record; d jsonb;
begin
  if auth.uid() is null then raise exception 'non connecté'; end if;
  select * into l from tf_coach_liens where code = tf_coach_clean(p_code) and not revoque order by (eleve is null) desc limit 1;
  if l is null then raise exception 'code inconnu'; end if;
  if l.eleve is not null and l.eleve <> auth.uid() and coalesce((l.opts->>'un')::boolean, true) then raise exception 'code déjà utilisé'; end if;
  select data into d from tf_coach_progs where id = l.prog;
  return json_build_object('coach', l.coach_nom, 'moi', l.coach = auth.uid(), 'opts', l.opts, 'nom', d->>'nom',
    'jours', coalesce(jsonb_array_length(d->'jours'), 0), 'deja', l.eleve = auth.uid());
end $$;

-- Élève : rejoindre avec un code. Un code « un seul élève » se bloque sur le premier ; sinon chaque élève a son propre lien.
create or replace function public.tf_coach_join(p_code text, p_nom text) returns uuid
language plpgsql security definer set search_path = public as $$
declare l record; i uuid;
begin
  if auth.uid() is null then raise exception 'non connecté'; end if;
  select * into l from tf_coach_liens where code = tf_coach_clean(p_code) and not revoque and eleve = auth.uid() limit 1;
  if l is not null then return l.id; end if;
  select * into l from tf_coach_liens where code = tf_coach_clean(p_code) and not revoque and eleve is null limit 1;
  if l is null then raise exception 'code inconnu ou déjà utilisé'; end if;
  if l.coach = auth.uid() then raise exception 'c''est ton propre code'; end if;
  if coalesce((l.opts->>'un')::boolean, true) then
    update tf_coach_liens set eleve = auth.uid(), eleve_nom = left(coalesce(p_nom, ''), 40), joined_at = now() where id = l.id and eleve is null returning id into i;
    if i is null then raise exception 'code déjà utilisé'; end if;
    return i;
  end if;
  insert into tf_coach_liens(code, coach, coach_nom, prog, eleve, eleve_nom, opts, suivi, nutri, joined_at)
  values (l.code, l.coach, l.coach_nom, l.prog, auth.uid(), left(coalesce(p_nom, ''), 40), l.opts, l.suivi, l.nutri, now()) returning id into i;
  return i;
end $$;

-- Élève : mes coachs, leurs programmes (toujours la dernière version) et les derniers échanges
create or replace function public.tf_coach_mes_coachs() returns json
language sql stable security definer set search_path = public as $$
  select coalesce(json_agg(json_build_object('id', l.id, 'code', l.code, 'coach', l.coach_nom, 'opts', l.opts, 'nutri', l.nutri, 'repas_ok', l.repas_ok,
    'moi', l.eleve_nom, 'prog', p.data,
    'events', (select coalesce(json_agg(e order by e.id), '[]'::json) from (select id, role, kind, data, created_at from tf_coach_events
               where lien = l.id and kind in ('retour', 'reponse', 'seance', 'douleur') and created_at > now() - interval '60 days' order by id desc limit 80) e)
  ) order by l.joined_at), '[]'::json)
  from tf_coach_liens l left join tf_coach_progs p on p.id = l.prog
  where l.eleve = auth.uid() and not l.revoque;
$$;

-- Coach : mes programmes, mes élèves et ce qui s'est passé depuis p_since (événements)
create or replace function public.tf_coach_tableau(p_since timestamptz) returns json
language sql stable security definer set search_path = public as $$
  select json_build_object(
    'progs', (select coalesce(json_agg(json_build_object('id', id, 'data', data, 'maj', updated_at) order by created_at), '[]'::json) from tf_coach_progs where coach = auth.uid() and not archive),
    'liens', (select coalesce(json_agg(json_build_object('id', l.id, 'code', l.code, 'prog', l.prog, 'eleve', l.eleve is not null, 'nom', l.eleve_nom, 'opts', l.opts,
              'suivi', l.suivi, 'nutri', l.nutri, 'repas_ok', l.repas_ok, 'cree', l.created_at, 'rejoint', l.joined_at) order by l.created_at), '[]'::json)
              from tf_coach_liens l where l.coach = auth.uid() and not l.revoque),
    'events', (select coalesce(json_agg(e order by e.id), '[]'::json) from (select e.id, e.lien, e.role, e.kind, e.data, e.created_at from tf_coach_events e
              join tf_coach_liens l on l.id = e.lien where l.coach = auth.uid() and not l.revoque and e.created_at > greatest(coalesce(p_since, now() - interval '35 days'), now() - interval '35 days')
              order by e.id desc limit 1500) e)
  ) where auth.uid() is not null;
$$;

-- Coach : régler un lien (suivi, objectifs repas, programme, retirer l'accès)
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

-- Élève : accepter ou non que le coach voie sa moyenne repas ; quitter son coach
create or replace function public.tf_coach_eleve_set(p_lien uuid, p_patch jsonb) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'non connecté'; end if;
  update tf_coach_liens set
    repas_ok = case when p_patch ? 'repas_ok' then (p_patch->>'repas_ok')::boolean else repas_ok end,
    revoque = case when coalesce((p_patch->>'quitter')::boolean, false) then true else revoque end
  where id = p_lien and eleve = auth.uid();
end $$;

-- Écrire un événement : l'élève (séances, ressenti, douleur, réponse) ou le coach (retour, séance notée en salle)
create or replace function public.tf_coach_event(p_lien uuid, p_kind text, p_data jsonb) returns bigint
language plpgsql security definer set search_path = public as $$
declare l record; r text; i bigint;
begin
  if auth.uid() is null then raise exception 'non connecté'; end if;
  select * into l from tf_coach_liens where id = p_lien and not revoque;
  if l is null then raise exception 'accès retiré'; end if;
  if l.coach = auth.uid() then r := 'coach'; elsif l.eleve = auth.uid() then r := 'eleve'; else raise exception 'pas autorisé'; end if;
  if r = 'coach' and p_kind not in ('retour', 'seance') then raise exception 'pas autorisé'; end if;
  if r = 'eleve' and p_kind = 'retour' then raise exception 'pas autorisé'; end if;
  if p_kind = 'repas' and not l.repas_ok then raise exception 'repas non partagés'; end if;
  if r = 'eleve' and not coalesce((l.opts->>'voir')::boolean, true) and p_kind in ('debut', 'serie') then return 0; end if;
  if octet_length(coalesce(p_data, 'null')::text) > 50000 then raise exception 'trop gros'; end if;
  if (select count(*) from tf_coach_events where lien = p_lien and created_at > now() - interval '1 day') >= 600 then raise exception 'trop d''envois aujourd''hui'; end if;
  insert into tf_coach_events(lien, par, role, kind, data) values (p_lien, auth.uid(), r, p_kind, coalesce(p_data, '{}'::jsonb)) returning id into i;
  return i;
end $$;

-- Lire les événements d'un lien depuis un numéro (séance en direct, échanges)
create or replace function public.tf_coach_events_get(p_lien uuid, p_after bigint) returns json
language sql stable security definer set search_path = public as $$
  select coalesce(json_agg(e order by e.id), '[]'::json) from (
    select e.id, e.role, e.kind, e.data, e.created_at from tf_coach_events e join tf_coach_liens l on l.id = e.lien
    where e.lien = p_lien and e.id > coalesce(p_after, 0) and not l.revoque and (l.coach = auth.uid() or l.eleve = auth.uid())
    order by e.id desc limit 300) e;
$$;

revoke all on function public.tf_coach_clean(text) from public, anon, authenticated;
revoke all on function public.tf_coach_prog_save(uuid, jsonb), public.tf_coach_prog_archive(uuid), public.tf_coach_code(uuid, jsonb, text), public.tf_coach_peek(text),
  public.tf_coach_join(text, text), public.tf_coach_mes_coachs(), public.tf_coach_tableau(timestamptz), public.tf_coach_lien_set(uuid, jsonb),
  public.tf_coach_eleve_set(uuid, jsonb), public.tf_coach_event(uuid, text, jsonb), public.tf_coach_events_get(uuid, bigint) from public, anon;
grant execute on function public.tf_coach_prog_save(uuid, jsonb), public.tf_coach_prog_archive(uuid), public.tf_coach_code(uuid, jsonb, text), public.tf_coach_peek(text),
  public.tf_coach_join(text, text), public.tf_coach_mes_coachs(), public.tf_coach_tableau(timestamptz), public.tf_coach_lien_set(uuid, jsonb),
  public.tf_coach_eleve_set(uuid, jsonb), public.tf_coach_event(uuid, text, jsonb), public.tf_coach_events_get(uuid, bigint) to authenticated;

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
