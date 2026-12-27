-- Réservation de créneaux : le coach indique ses disponibilités, l'élève demande un créneau libre (sans voir
-- les rendez-vous des autres), le coach accepte ou refuse. Ajouts seulement, à passer après coach_rdv.sql et notifications.sql.
alter table public.tf_coach_rdv add column if not exists statut text not null default 'ok' check (statut in ('ok', 'demande', 'refuse', 'annule_eleve'));
alter table public.tf_coach_rdv add column if not exists signal_resa text check (signal_resa in ('demande', 'accepte', 'refuse', 'annule_eleve'));

-- plages : [{ "j": 0 à 6 (0 = dimanche), "de": "17:00", "a": "20:00" }]
create table if not exists public.tf_coach_dispo (
  coach uuid primary key references auth.users(id) on delete cascade,
  plages jsonb not null default '[]'::jsonb check (jsonb_typeof(plages) = 'array' and jsonb_array_length(plages) <= 21),
  duree int not null default 60 check (duree between 15 and 240),
  lieu text not null default '' check (char_length(lieu) <= 80),
  actif boolean not null default true,
  tz text not null default 'Europe/Paris',
  maj timestamptz not null default now()
);
alter table public.tf_coach_dispo enable row level security;
revoke all on public.tf_coach_dispo from anon, authenticated;

create or replace function public.tf_coach_dispo_get() returns json
language sql stable security definer set search_path = public as $$
  select coalesce((select json_build_object('plages', plages, 'duree', duree, 'lieu', lieu, 'actif', actif) from tf_coach_dispo where coach = auth.uid()),
    json_build_object('plages', '[]'::json, 'duree', 60, 'lieu', '', 'actif', true));
$$;
create or replace function public.tf_coach_dispo_save(p_data jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare x jsonb; res jsonb := '[]'::jsonb; z text := coalesce(p_data->>'tz', 'Europe/Paris');
begin
  if auth.uid() is null then raise exception 'non connecté'; end if;
  if not exists (select 1 from pg_timezone_names where name = z) then z := 'Europe/Paris'; end if;
  for x in select * from jsonb_array_elements(coalesce(p_data->'plages', '[]'::jsonb)) loop
    if (x->>'j')::int not between 0 and 6 or (x->>'de')::time >= (x->>'a')::time then raise exception 'plage horaire incorrecte'; end if;
    res := res || jsonb_build_array(jsonb_build_object('j', (x->>'j')::int, 'de', to_char((x->>'de')::time, 'HH24:MI'), 'a', to_char((x->>'a')::time, 'HH24:MI')));
  end loop;
  insert into tf_coach_dispo(coach, plages, duree, lieu, actif, tz, maj)
  values (auth.uid(), res, greatest(15, least(240, coalesce((p_data->>'duree')::int, 60))), left(trim(coalesce(p_data->>'lieu', '')), 80), coalesce((p_data->>'actif')::boolean, true), z, now())
  on conflict (coach) do update set plages = excluded.plages, duree = excluded.duree, lieu = excluded.lieu, actif = excluded.actif, tz = excluded.tz, maj = now();
end $$;

-- Créneaux libres des 3 prochaines semaines (au moins 24 h à l'avance). Aucun nom : seulement jour et heure.
create or replace function public.tf_coach_libres(p_coach uuid) returns table(jour date, heure time)
language sql stable security definer set search_path = public as $$
  select distinct j.d, (p->>'de')::time + make_interval(mins => n * s.duree)
  from tf_coach_dispo s
  cross join lateral (select (now() at time zone s.tz)::date + i as d from generate_series(1, 21) i) j
  cross join lateral jsonb_array_elements(s.plages) p
  cross join lateral generate_series(0, floor(extract(epoch from (p->>'a')::time - (p->>'de')::time) / 60 / s.duree)::int - 1) n
  where s.coach = p_coach and s.actif and tf_coach_visible(s.coach) and (p->>'j')::int = extract(dow from j.d)::int
    and (j.d + ((p->>'de')::time + make_interval(mins => n * s.duree))) at time zone s.tz >= now() + interval '24 hours'
    and not exists (select 1 from tf_coach_rdv r where r.coach = s.coach and not r.annule and r.jour = j.d
      and extract(epoch from r.heure) < extract(epoch from (p->>'de')::time) + (n + 1) * s.duree * 60
      and extract(epoch from (p->>'de')::time) + n * s.duree * 60 < extract(epoch from r.heure) + r.duree * 60)
  order by 1, 2;
$$;
create or replace function public.tf_coach_creneaux(p_lien uuid) returns json
language plpgsql stable security definer set search_path = public as $$
declare c uuid;
begin
  select coach into c from tf_coach_liens where id = p_lien and eleve = auth.uid() and not revoque;
  if c is null then raise exception 'accès retiré'; end if;
  return (select json_build_object('duree', coalesce(max(s.duree), 60), 'lieu', coalesce(max(s.lieu), ''),
    'creneaux', coalesce((select json_agg(json_build_object('jour', l.jour, 'heure', to_char(l.heure, 'HH24:MI'))) from tf_coach_libres(c) l), '[]'::json))
    from tf_coach_dispo s where s.coach = c);
end $$;

create or replace function public.tf_coach_resa(p_lien uuid, p_jour date, p_heure time) returns uuid
language plpgsql security definer set search_path = public as $$
declare l record; s record; i uuid;
begin
  select id, coach, eleve_nom into l from tf_coach_liens where id = p_lien and eleve = auth.uid() and not revoque;
  if l.id is null then raise exception 'accès retiré'; end if;
  -- un seul à la fois par coach : deux élèves ne peuvent pas prendre le même créneau
  select * into s from tf_coach_dispo where coach = l.coach for update;
  if s.coach is null or not exists (select 1 from tf_coach_libres(l.coach) x where x.jour = p_jour and x.heure = p_heure) then raise exception 'ce créneau n''est plus libre'; end if;
  if (select count(*) from tf_coach_rdv where lien = p_lien and statut = 'demande' and not annule and jour >= current_date) >= 3 then raise exception 'tu as déjà 3 demandes en attente'; end if;
  if (select count(*) from tf_coach_rdv where lien = p_lien and created_at > now() - interval '1 day') >= 10 then raise exception 'trop de demandes aujourd''hui'; end if;
  insert into tf_coach_rdv(coach, lien, nom, jour, heure, duree, lieu, tz, statut)
  values (l.coach, p_lien, coalesce(nullif(l.eleve_nom, ''), 'Élève'), p_jour, p_heure, s.duree, s.lieu, s.tz, 'demande') returning id into i;
  return i;
end $$;

-- Coach : les demandes à traiter, puis accepter ou refuser
create or replace function public.tf_coach_demandes() returns json
language sql stable security definer set search_path = public as $$
  select coalesce(json_agg(json_build_object('id', r.id, 'lien', r.lien, 'nom', r.nom, 'jour', r.jour,
    'heure', to_char(r.heure, 'HH24:MI'), 'duree', r.duree, 'lieu', r.lieu) order by r.jour, r.heure), '[]'::json)
  from tf_coach_rdv r join tf_coach_liens l on l.id = r.lien and not l.revoque
  where r.coach = auth.uid() and r.statut = 'demande' and not r.annule and (r.jour + r.heure) at time zone r.tz > now();
$$;
create or replace function public.tf_coach_resa_repondre(p_id uuid, p_ok boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  update tf_coach_rdv set statut = case when p_ok then 'ok' else 'refuse' end, annule = not p_ok, updated_at = now()
  where id = p_id and coach = auth.uid() and statut = 'demande' and not annule;
  if not found then raise exception 'cette demande n''est plus en attente'; end if;
end $$;

-- Élève : chez quels coachs réserver, et où en sont ses demandes
create or replace function public.tf_coach_resa_mes() returns json
language sql stable security definer set search_path = public as $$
  select json_build_object(
    'ouverts', (select coalesce(json_agg(l.id), '[]'::json) from tf_coach_liens l join tf_coach_dispo s on s.coach = l.coach
      where l.eleve = auth.uid() and not l.revoque and s.actif and jsonb_array_length(s.plages) > 0 and tf_coach_visible(l.coach)),
    'demandes', (select coalesce(json_agg(json_build_object('id', r.id, 'lien', r.lien, 'coach', l.coach_nom, 'jour', r.jour,
        'heure', to_char(r.heure, 'HH24:MI'), 'duree', r.duree, 'statut', r.statut) order by r.jour, r.heure), '[]'::json)
      from tf_coach_rdv r join tf_coach_liens l on l.id = r.lien and l.coach = r.coach
      where l.eleve = auth.uid() and not l.revoque and r.statut in ('demande', 'refuse') and (r.jour + r.heure) at time zone r.tz > now()));
$$;
-- Annulation par l'élève : demande en attente à tout moment, rendez-vous confirmé jusqu'à 24 h avant
create or replace function public.tf_coach_resa_annuler(p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
declare r record;
begin
  select x.id, x.statut, (x.jour + x.heure) at time zone x.tz as quand into r from tf_coach_rdv x join tf_coach_liens l on l.id = x.lien and l.coach = x.coach
  where x.id = p_id and l.eleve = auth.uid() and not l.revoque and not x.annule for update of x;
  if r.id is null then raise exception 'rendez-vous introuvable'; end if;
  if r.statut = 'ok' and r.quand < now() + interval '24 hours' then raise exception 'moins de 24 h avant : préviens ton coach directement'; end if;
  update tf_coach_rdv set annule = true, statut = 'annule_eleve', updated_at = now() where id = r.id;
end $$;

revoke all on function public.tf_coach_libres(uuid), public.tf_coach_dispo_get(), public.tf_coach_dispo_save(jsonb), public.tf_coach_creneaux(uuid),
  public.tf_coach_resa(uuid, date, time), public.tf_coach_demandes(), public.tf_coach_resa_repondre(uuid, boolean), public.tf_coach_resa_mes(), public.tf_coach_resa_annuler(uuid) from public, anon, authenticated;
grant execute on function public.tf_coach_dispo_get(), public.tf_coach_dispo_save(jsonb), public.tf_coach_creneaux(uuid),
  public.tf_coach_resa(uuid, date, time), public.tf_coach_demandes(), public.tf_coach_resa_repondre(uuid, boolean), public.tf_coach_resa_mes(), public.tf_coach_resa_annuler(uuid) to authenticated;


-- Les demandes en attente ne sont pas encore des rendez-vous
create or replace function public.tf_coach_rdv_liste() returns json
language sql stable security definer set search_path = public as $$
  select coalesce(json_agg(json_build_object('id', r.id, 'lien', r.lien, 'fiche', r.fiche, 'nom', r.nom, 'jour', r.jour,
    'heure', to_char(r.heure, 'HH24:MI'), 'duree', r.duree, 'lieu', r.lieu, 'note', r.note) order by r.jour, r.heure), '[]'::json)
  from tf_coach_rdv r where r.coach = auth.uid() and not r.annule and r.statut = 'ok' and r.jour > current_date - 400;
$$;
create or replace function public.tf_coach_rdv_mes() returns json
language sql stable security definer set search_path = public as $$
  select coalesce(json_agg(json_build_object('id', r.id, 'lien', r.lien, 'coach', l.coach_nom, 'jour', r.jour,
    'heure', to_char(r.heure, 'HH24:MI'), 'duree', r.duree, 'lieu', r.lieu) order by r.jour, r.heure), '[]'::json)
  from tf_coach_rdv r join tf_coach_liens l on l.id = r.lien and l.coach = r.coach
  where l.eleve = auth.uid() and not l.revoque and not r.annule and r.statut = 'ok' and r.jour >= current_date - 1;
$$;

-- Notifications : demande, réponse du coach, annulation par l'élève
create or replace function public.tf_coach_rdv_suivi() returns trigger
language plpgsql set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    if new.statut = 'demande' then new.signal_resa := 'demande'; else new.signal := 'nouveau'; end if;
    new.change_at := now(); return new;
  end if;
  if new.statut is distinct from old.statut then
    new.signal := null; new.change_at := now();
    new.signal_resa := case new.statut when 'ok' then 'accepte' else new.statut end;
    return new;
  end if;
  if new.statut <> 'ok' then return new; end if;
  if new.annule and not old.annule then new.signal := 'annule';
  elsif (new.jour, new.heure, new.lieu, new.lien) is distinct from (old.jour, old.heure, old.lieu, old.lien) then
    new.signal := case when old.signal = 'nouveau' or new.lien is distinct from old.lien then 'nouveau' else 'modifie' end;
    new.change_at := now();
    if (new.jour, new.heure) is distinct from (old.jour, old.heure) then new.rappel_veille := null; new.rappel_heure := null; end if;
  end if;
  return new;
end $$;
create or replace trigger tf_coach_rdv_suivi before insert or update of jour, heure, lieu, lien, annule, statut on public.tf_coach_rdv
  for each row execute function public.tf_coach_rdv_suivi();

create or replace function public.tf_push_du() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from tf_coach_rdv r, lateral (select (r.jour + r.heure) at time zone r.tz as quand) q
    where q.quand > now() and (r.signal is not null or r.signal_resa is not null
      or (not r.annule and r.statut = 'ok' and r.rappel_heure is null and now() >= q.quand - interval '1 hour')
      or (not r.annule and r.statut = 'ok' and r.rappel_veille is null and now() >= ((r.jour - 1) + time '18:00') at time zone r.tz and now() < q.quand - interval '2 hours')));
$$;
create or replace function public.tf_push_prendre() returns json
language plpgsql security definer set search_path = public as $$
declare r record; res jsonb := '[]'::jsonb; quand timestamptz; veille timestamptz; jt text; hm text; coach_nom text; eleve uuid;
  jours text[] := array['dimanche','lundi','mardi','mercredi','jeudi','vendredi','samedi'];
  mois text[] := array['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'];
  msg_c text; msg_e text;
begin
  for r in select * from tf_coach_rdv x where (x.jour + x.heure) at time zone x.tz > now() for update skip locked loop
    quand := (r.jour + r.heure) at time zone r.tz; veille := ((r.jour - 1) + time '18:00') at time zone r.tz;
    jt := jours[extract(dow from r.jour)::int + 1] || ' ' || extract(day from r.jour)::int || ' ' || mois[extract(month from r.jour)::int];
    hm := to_char(r.heure, 'HH24:MI'); msg_c := null; msg_e := null; eleve := null; coach_nom := null;
    select l.eleve, l.coach_nom into eleve, coach_nom from tf_coach_liens l where l.id = r.lien and l.coach = r.coach and not l.revoque;
    coach_nom := coalesce(nullif(coach_nom, ''), 'ton coach');
    if r.signal_resa = 'demande' then msg_c := r.nom || ' demande un rendez-vous : ' || jt || ' à ' || hm;
    elsif r.signal_resa = 'accepte' then msg_e := 'Rendez-vous accepté par ' || coach_nom || ' : ' || jt || ' à ' || hm;
    elsif r.signal_resa = 'refuse' then msg_e := 'Demande refusée par ' || coach_nom || ' : ' || jt || ' à ' || hm;
    elsif r.signal_resa = 'annule_eleve' then msg_c := r.nom || ' a annulé : ' || jt || ' à ' || hm;
    elsif r.signal = 'nouveau' then msg_e := 'Nouveau rendez-vous avec ' || coach_nom || ' : ' || jt || ' à ' || hm;
    elsif r.signal = 'modifie' then msg_e := 'Rendez-vous déplacé ou modifié par ' || coach_nom || ' : ' || jt || ' à ' || hm;
    elsif r.signal = 'annule' then msg_e := 'Rendez-vous annulé : ' || jt || ' à ' || hm;
    elsif not r.annule and r.statut = 'ok' and r.rappel_heure is null and now() >= quand - interval '1 hour' then
      msg_e := 'Bientôt (' || hm || ') : rendez-vous avec ' || coach_nom; msg_c := 'Bientôt (' || hm || ') : rendez-vous avec ' || r.nom;
      update tf_coach_rdv set rappel_heure = now() where id = r.id;
    elsif not r.annule and r.statut = 'ok' and r.rappel_veille is null and now() >= veille and now() < quand - interval '2 hours' then
      -- ajouté ou déplacé après 18 h la veille : la première notification suffit
      if r.change_at < veille then msg_e := 'Demain à ' || hm || ' : rendez-vous avec ' || coach_nom; msg_c := 'Demain à ' || hm || ' : rendez-vous avec ' || r.nom; end if;
      update tf_coach_rdv set rappel_veille = now() where id = r.id;
    end if;
    if r.signal is not null or r.signal_resa is not null then update tf_coach_rdv set signal = null, signal_resa = null where id = r.id; end if;
    res := res || coalesce((select jsonb_agg(jsonb_build_object('endpoint', a.endpoint, 'p256dh', a.p256dh, 'auth', a.auth, 'texte', m.texte, 'tag', r.id))
      from (values (eleve, msg_e), (r.coach, msg_c)) m(uid, texte) join tf_push_abo a on a.user_id = m.uid and a.actif where m.texte is not null), '[]'::jsonb);
  end loop;
  return res::json;
end $$;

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
