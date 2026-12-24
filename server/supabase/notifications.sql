-- Notifications push (web) : rendez-vous ajoutés, modifiés, annulés, et rappels la veille à 18 h et 1 h avant.
-- Chaque minute, pg_cron appelle la fonction « push » s'il y a quelque chose à envoyer ; elle prend la liste et envoie.
create extension if not exists pg_cron;
create extension if not exists pg_net;

-- Téléphones abonnés (un par navigateur) ; clés d'envoi du serveur (générées par la fonction au premier appel)
create table if not exists public.tf_push_abo (
  endpoint text primary key check (char_length(endpoint) <= 600),
  user_id uuid not null references auth.users(id) on delete cascade,
  p256dh text not null check (char_length(p256dh) <= 200),
  auth text not null check (char_length(auth) <= 100),
  actif boolean not null default true,
  maj timestamptz not null default now()
);
create index if not exists tf_push_abo_user on public.tf_push_abo(user_id) where actif;
create table if not exists public.tf_push_cle (id int primary key check (id = 1), publique text not null, privee text not null,
  jeton text not null default replace(gen_random_uuid()::text, '-', ''));  -- la tâche planifiée le présente à la fonction
alter table public.tf_push_abo enable row level security;
alter table public.tf_push_cle enable row level security;
revoke all on public.tf_push_abo, public.tf_push_cle from anon, authenticated;

-- Seuls les vrais services de notification sont acceptés (le serveur n'appelle aucune autre adresse)
create or replace function public.tf_push_abonner(p_endpoint text, p_p256dh text, p_auth text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'non connecté'; end if;
  if p_endpoint !~ '^https://(fcm\.googleapis\.com|web\.push\.apple\.com|[a-z0-9.-]+\.push\.apple\.com|updates\.push\.services\.mozilla\.com|[a-z0-9.-]+\.notify\.windows\.com)/' then raise exception 'service de notification inconnu'; end if;
  insert into tf_push_abo(endpoint, user_id, p256dh, auth) values (p_endpoint, auth.uid(), p_p256dh, p_auth)
  on conflict (endpoint) do update set user_id = excluded.user_id, p256dh = excluded.p256dh, auth = excluded.auth, actif = true, maj = now();
  update tf_push_abo set actif = false where user_id = auth.uid() and actif and endpoint not in
    (select endpoint from tf_push_abo where user_id = auth.uid() order by maj desc limit 8);
end $$;
create or replace function public.tf_push_retirer(p_endpoint text) returns void
language sql security definer set search_path = public as $$
  update tf_push_abo set actif = false where endpoint = p_endpoint and user_id = auth.uid();
$$;
revoke all on function public.tf_push_abonner(text, text, text), public.tf_push_retirer(text) from public, anon;
grant execute on function public.tf_push_abonner(text, text, text), public.tf_push_retirer(text) to authenticated;

-- Ce qui reste à signaler pour chaque rendez-vous
alter table public.tf_coach_rdv add column if not exists tz text not null default 'Europe/Paris';
alter table public.tf_coach_rdv add column if not exists signal text check (signal in ('nouveau', 'modifie', 'annule'));
alter table public.tf_coach_rdv add column if not exists change_at timestamptz not null default now();
alter table public.tf_coach_rdv add column if not exists rappel_veille timestamptz;
alter table public.tf_coach_rdv add column if not exists rappel_heure timestamptz;

create or replace function public.tf_coach_rdv_suivi() returns trigger
language plpgsql set search_path = public as $$
begin
  if tg_op = 'INSERT' then new.signal := 'nouveau'; new.change_at := now(); return new; end if;
  if new.annule and not old.annule then new.signal := 'annule';
  elsif (new.jour, new.heure, new.lieu, new.lien) is distinct from (old.jour, old.heure, old.lieu, old.lien) then
    new.signal := case when old.signal = 'nouveau' or new.lien is distinct from old.lien then 'nouveau' else 'modifie' end;
    new.change_at := now();
    if (new.jour, new.heure) is distinct from (old.jour, old.heure) then new.rappel_veille := null; new.rappel_heure := null; end if;
  end if;
  return new;
end $$;
-- « insert or update » : la sauvegarde insère puis complète la ligne dans la même transaction
create or replace trigger tf_coach_rdv_suivi before insert or update of jour, heure, lieu, lien, annule on public.tf_coach_rdv
  for each row execute function public.tf_coach_rdv_suivi();

-- Y a-t-il quelque chose à envoyer ? puis : le marquer comme fait et renvoyer les messages, un par téléphone
create or replace function public.tf_push_du() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from tf_coach_rdv r, lateral (select (r.jour + r.heure) at time zone r.tz as quand) q
    where q.quand > now() and (r.signal is not null
      or (not r.annule and r.rappel_heure is null and now() >= q.quand - interval '1 hour')
      or (not r.annule and r.rappel_veille is null and now() >= ((r.jour - 1) + time '18:00') at time zone r.tz and now() < q.quand - interval '2 hours')));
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
    if r.signal = 'nouveau' then msg_e := 'Nouveau rendez-vous avec ' || coach_nom || ' : ' || jt || ' à ' || hm;
    elsif r.signal = 'modifie' then msg_e := 'Rendez-vous déplacé ou modifié par ' || coach_nom || ' : ' || jt || ' à ' || hm;
    elsif r.signal = 'annule' then msg_e := 'Rendez-vous annulé : ' || jt || ' à ' || hm;
    elsif not r.annule and r.rappel_heure is null and now() >= quand - interval '1 hour' then
      msg_e := 'Bientôt (' || hm || ') : rendez-vous avec ' || coach_nom; msg_c := 'Bientôt (' || hm || ') : rendez-vous avec ' || r.nom;
      update tf_coach_rdv set rappel_heure = now() where id = r.id;
    elsif not r.annule and r.rappel_veille is null and now() >= veille and now() < quand - interval '2 hours' then
      -- ajouté ou déplacé après 18 h la veille : la première notification suffit
      if r.change_at < veille then msg_e := 'Demain à ' || hm || ' : rendez-vous avec ' || coach_nom; msg_c := 'Demain à ' || hm || ' : rendez-vous avec ' || r.nom; end if;
      update tf_coach_rdv set rappel_veille = now() where id = r.id;
    end if;
    if r.signal is not null then update tf_coach_rdv set signal = null where id = r.id; end if;
    res := res || coalesce((select jsonb_agg(jsonb_build_object('endpoint', a.endpoint, 'p256dh', a.p256dh, 'auth', a.auth, 'texte', m.texte, 'tag', r.id))
      from (values (eleve, msg_e), (r.coach, msg_c)) m(uid, texte) join tf_push_abo a on a.user_id = m.uid and a.actif where m.texte is not null), '[]'::jsonb);
  end loop;
  return res::json;
end $$;
revoke all on function public.tf_push_du(), public.tf_push_prendre() from public, anon, authenticated;
grant execute on function public.tf_push_prendre() to service_role;

select cron.schedule('tf-push', '* * * * *', $cron$
  select net.http_post(url := 'https://byiiqvrbcjozbvryfnbs.supabase.co/functions/v1/push', body := '{}'::jsonb,
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-tf-jeton', coalesce((select jeton from public.tf_push_cle where id = 1), ''))) where public.tf_push_du()
$cron$);
