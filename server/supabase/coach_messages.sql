-- Messagerie coach/élève et photos de suivi. Tables fermées (RLS sans règle) : tout passe par les fonctions.
-- L'élève active la messagerie en confirmant qu'il est majeur. Seul l'élève envoie des photos ; il peut les supprimer.
-- Accès retiré : le coach ne voit plus rien. Compte supprimé : les messages partent avec (cascade).
create table if not exists public.tf_coach_chat (
  lien uuid primary key references public.tf_coach_liens(id) on delete cascade,
  created_at timestamptz not null default now()
);
create table if not exists public.tf_coach_msg (
  id bigserial primary key,
  lien uuid not null references public.tf_coach_liens(id) on delete cascade,
  par uuid not null references auth.users(id) on delete cascade,
  texte text check (texte is null or char_length(texte) <= 1000),
  photo text check (photo is null or char_length(photo) <= 400000),
  created_at timestamptz not null default now(),
  check (texte is not null or photo is not null)
);
create index if not exists tf_coach_msg_lien on public.tf_coach_msg(lien, id);
alter table public.tf_coach_chat enable row level security;
alter table public.tf_coach_msg enable row level security;
revoke all on public.tf_coach_chat, public.tf_coach_msg from anon, authenticated;

-- Rôle de la personne connectée sur ce lien actif ('coach', 'eleve' ou rien)
create or replace function public.tf_coach_role(p_lien uuid) returns text language sql stable security definer set search_path = public as $$
  select case when coach = auth.uid() then 'coach' when eleve = auth.uid() then 'eleve' end
  from tf_coach_liens where id = p_lien and not revoque and eleve is not null;
$$;

create or replace function public.tf_coach_chat_ok(p_lien uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if tf_coach_role(p_lien) is distinct from 'eleve' then raise exception 'accès refusé'; end if;
  insert into tf_coach_chat(lien) values (p_lien) on conflict do nothing;
end $$;

create or replace function public.tf_coach_msg_liste(p_lien uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare r text := tf_coach_role(p_lien);
begin
  if r is null then raise exception 'accès retiré'; end if;
  return jsonb_build_object('actif', exists (select 1 from tf_coach_chat where lien = p_lien),
    'msgs', coalesce((select jsonb_agg(jsonb_build_object('id', m.id, 'moi', m.par = auth.uid(), 'texte', m.texte, 'photo', m.photo is not null, 'at', m.created_at) order by m.id)
      from (select * from tf_coach_msg where lien = p_lien order by id desc limit 100) m), '[]'::jsonb));
end $$;

create or replace function public.tf_coach_msg_photo(p_id bigint) returns text
language sql stable security definer set search_path = public as $$
  select photo from tf_coach_msg where id = p_id and tf_coach_role(lien) is not null;
$$;

create or replace function public.tf_coach_msg_envoyer(p_lien uuid, p_texte text default null, p_photo text default null) returns bigint
language plpgsql security definer set search_path = public as $$
declare r text := tf_coach_role(p_lien); i bigint; t text := nullif(left(trim(p_texte), 1000), '');
begin
  if r is null then raise exception 'accès retiré'; end if;
  if not exists (select 1 from tf_coach_chat where lien = p_lien) then raise exception 'messagerie pas encore activée'; end if;
  if p_photo is not null then
    if r <> 'eleve' then raise exception 'seul l''élève envoie des photos'; end if;
    if p_photo !~ '^data:image/jpeg;base64,[A-Za-z0-9+/=]+$' or length(p_photo) > 400000 then raise exception 'photo invalide'; end if;
    if (select count(*) from tf_coach_msg where par = auth.uid() and photo is not null and created_at > now() - interval '1 day') >= 10 then raise exception 'trop de photos aujourd''hui'; end if;
    if (select count(*) from tf_coach_msg where par = auth.uid() and photo is not null) >= 200 then raise exception 'trop de photos gardées, supprimes-en'; end if;
  end if;
  if t is null and p_photo is null then raise exception 'message vide'; end if;
  if (select count(*) from tf_coach_msg where par = auth.uid() and created_at > now() - interval '1 day') >= 300 then raise exception 'trop de messages aujourd''hui'; end if;
  insert into tf_coach_msg(lien, par, texte, photo) values (p_lien, auth.uid(), t, p_photo) returning id into i;
  return i;
end $$;

create or replace function public.tf_coach_msg_suppr(p_id bigint) returns void
language sql security definer set search_path = public as $$
  delete from tf_coach_msg where id = p_id and par = auth.uid();
$$;

revoke all on function public.tf_coach_role(uuid) from public, anon, authenticated;
revoke all on function public.tf_coach_chat_ok(uuid), public.tf_coach_msg_liste(uuid), public.tf_coach_msg_photo(bigint), public.tf_coach_msg_envoyer(uuid, text, text), public.tf_coach_msg_suppr(bigint) from public, anon;
grant execute on function public.tf_coach_chat_ok(uuid), public.tf_coach_msg_liste(uuid), public.tf_coach_msg_photo(bigint), public.tf_coach_msg_envoyer(uuid, text, text), public.tf_coach_msg_suppr(bigint) to authenticated;
