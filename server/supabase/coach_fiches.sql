-- Fiches clients du coach (nom, e-mail, téléphone, objectif, notes) : visibles et supprimables par ce coach seulement.
-- Une fiche existe sans programme. La messagerie et les photos ne s'ouvrent que lorsque la personne a entré son code.
create table if not exists public.tf_coach_fiche (
  id uuid primary key default gen_random_uuid(),
  coach uuid not null references auth.users(id) on delete cascade,
  lien uuid references public.tf_coach_liens(id) on delete set null,
  nom text not null check (char_length(nom) between 1 and 60),
  email text not null default '' check (char_length(email) <= 120),
  tel text not null default '' check (char_length(tel) <= 30),
  objectif text not null default '' check (char_length(objectif) <= 200),
  notes text not null default '' check (char_length(notes) <= 2000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists tf_coach_fiche_coach on public.tf_coach_fiche(coach);
create unique index if not exists tf_coach_fiche_lien on public.tf_coach_fiche(lien) where lien is not null;
alter table public.tf_coach_fiche enable row level security;
revoke all on public.tf_coach_fiche from anon, authenticated;

-- Un code peut désormais être créé sans programme (le reste est inchangé)
create or replace function public.tf_coach_code(p_prog uuid, p_opts jsonb, p_coach_nom text) returns text
language plpgsql security definer set search_path = public as $$
declare c text; alpha text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; i int; rb bytea; tries int := 0;
begin
  if auth.uid() is null then raise exception 'non connecté'; end if;
  if p_prog is not null and not exists (select 1 from tf_coach_progs where id = p_prog and coach = auth.uid() and not archive) then raise exception 'programme introuvable'; end if;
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

-- Rejoindre : « found » au lieu de « l is not null », faux dès qu'une colonne est vide (lien sans programme)
create or replace function public.tf_coach_join(p_code text, p_nom text) returns uuid
language plpgsql security definer set search_path = public as $$
declare l record; i uuid;
begin
  if auth.uid() is null then raise exception 'non connecté'; end if;
  select * into l from tf_coach_liens where code = tf_coach_clean(p_code) and not revoque and eleve = auth.uid() limit 1;
  if found then return l.id; end if;
  select * into l from tf_coach_liens where code = tf_coach_clean(p_code) and not revoque and eleve is null limit 1;
  if not found then raise exception 'code inconnu ou déjà utilisé'; end if;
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

create or replace function public.tf_coach_fiche_liste() returns json
language sql stable security definer set search_path = public as $$
  select coalesce(json_agg(json_build_object('id', f.id, 'nom', f.nom, 'email', f.email, 'tel', f.tel, 'objectif', f.objectif, 'notes', f.notes,
    'lien', l.id, 'rejoint', l.eleve is not null, 'code', case when l.id is not null and l.eleve is null then l.code end) order by lower(f.nom)), '[]'::json)
  from tf_coach_fiche f left join tf_coach_liens l on l.id = f.lien and not l.revoque
  where f.coach = auth.uid();
$$;

-- p_id vide = nouvelle fiche ; p_data.lien rattache la fiche à un élève déjà suivi
create or replace function public.tf_coach_fiche_save(p_id uuid, p_data jsonb) returns uuid
language plpgsql security definer set search_path = public as $$
declare i uuid; li uuid := nullif(p_data->>'lien', '')::uuid;
  n text := left(trim(coalesce(p_data->>'nom', '')), 60);
begin
  if auth.uid() is null then raise exception 'non connecté'; end if;
  if n = '' then raise exception 'indique son nom'; end if;
  if li is not null and not exists (select 1 from tf_coach_liens where id = li and coach = auth.uid()) then raise exception 'élève introuvable'; end if;
  if p_id is null then
    if (select count(*) from tf_coach_fiche where coach = auth.uid()) >= 500 then raise exception 'trop de fiches'; end if;
    insert into tf_coach_fiche(coach, lien, nom) values (auth.uid(), li, n) returning id into i;
  else
    select id into i from tf_coach_fiche where id = p_id and coach = auth.uid();
    if i is null then raise exception 'fiche introuvable'; end if;
  end if;
  update tf_coach_fiche set nom = n, email = left(trim(coalesce(p_data->>'email', '')), 120), tel = left(trim(coalesce(p_data->>'tel', '')), 30),
    objectif = left(trim(coalesce(p_data->>'objectif', '')), 200), notes = left(coalesce(p_data->>'notes', ''), 2000), updated_at = now() where id = i;
  return i;
end $$;

-- Inviter la personne de la fiche : un code pour elle seule, sans programme
create or replace function public.tf_coach_fiche_inviter(p_id uuid, p_coach_nom text) returns text
language plpgsql security definer set search_path = public as $$
declare f record; l record; c text;
begin
  if auth.uid() is null then raise exception 'non connecté'; end if;
  select * into f from tf_coach_fiche where id = p_id and coach = auth.uid() for update;
  if f is null then raise exception 'fiche introuvable'; end if;
  select * into l from tf_coach_liens where id = f.lien and not revoque;
  if found then
    if l.eleve is not null then raise exception 'déjà dans l''app'; end if;
    return l.code;
  end if;
  c := tf_coach_code(null, '{"un":true}'::jsonb, p_coach_nom);
  update tf_coach_fiche set lien = (select id from tf_coach_liens where code = c and coach = auth.uid() limit 1) where id = p_id;
  return c;
end $$;

-- Supprimer la fiche : l'accès est retiré et les messages et photos échangés sont effacés
create or replace function public.tf_coach_fiche_suppr(p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
declare li uuid;
begin
  if auth.uid() is null then raise exception 'non connecté'; end if;
  select lien into li from tf_coach_fiche where id = p_id and coach = auth.uid();
  if li is not null then
    delete from tf_coach_msg where lien = li;
    delete from tf_coach_chat where lien = li;
    update tf_coach_liens set revoque = true where id = li and coach = auth.uid();
  end if;
  delete from tf_coach_fiche where id = p_id and coach = auth.uid();
end $$;

revoke all on function public.tf_coach_fiche_liste(), public.tf_coach_fiche_save(uuid, jsonb), public.tf_coach_fiche_inviter(uuid, text), public.tf_coach_fiche_suppr(uuid) from public, anon;
grant execute on function public.tf_coach_fiche_liste(), public.tf_coach_fiche_save(uuid, jsonb), public.tf_coach_fiche_inviter(uuid, text), public.tf_coach_fiche_suppr(uuid) to authenticated;
