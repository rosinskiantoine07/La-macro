-- Toqui, le coach IA : combien de messages et de programmes par personne. Lu par la fonction « toqui » seulement (clé service_role).
-- L'accès est la même liste que « Repas en photo » (tf_ia_acces : testeurs, puis abonnés Toque & Forme+).
-- On ne garde que des compteurs : aucune conversation n'est enregistrée sur le serveur.
create table if not exists public.tf_toqui_usage (
  user_id uuid not null references auth.users(id) on delete cascade,
  jour date not null,
  messages integer not null default 0,
  programmes integer not null default 0,
  primary key (user_id, jour)
);
alter table public.tf_toqui_usage enable row level security;
revoke all on public.tf_toqui_usage from anon, authenticated;

-- p_quoi : 'etat' (ne compte rien), 'message', 'programme', ou 'rendre_message' / 'rendre_programme' (l'IA n'a pas répondu).
-- Limites : 10 messages par jour, 100 par mois, 3 nouveaux programmes par mois (heure de Paris).
create or replace function public.tf_toqui_droit(p_uid uuid, p_quoi text) returns json
language plpgsql security definer set search_path = public as $$
declare j date := (now() at time zone 'Europe/Paris')::date; m date; mj int; mm int; pm int; ok boolean := true; raison text;
begin
  m := date_trunc('month', j)::date;
  if not exists (select 1 from tf_ia_acces where user_id = p_uid) then return json_build_object('ok', false, 'raison', 'reserve'); end if;
  -- deux demandes en même temps ne doivent pas passer toutes les deux la dernière place
  perform pg_advisory_xact_lock(hashtext('toqui:' || p_uid::text));
  insert into tf_toqui_usage(user_id, jour) values (p_uid, j) on conflict do nothing;
  if p_quoi = 'rendre_programme' then update tf_toqui_usage set programmes = greatest(programmes - 1, 0) where user_id = p_uid and jour = j; end if;
  if p_quoi = 'rendre_message' then update tf_toqui_usage set messages = greatest(messages - 1, 0) where user_id = p_uid and jour = j; end if;
  select coalesce(sum(messages) filter (where jour = j), 0), coalesce(sum(messages), 0), coalesce(sum(programmes), 0)
    into mj, mm, pm from tf_toqui_usage where user_id = p_uid and jour >= m;
  if p_quoi = 'message' then
    if mj >= 10 then ok := false; raison := 'jour';
    elsif mm >= 100 then ok := false; raison := 'mois';
    else update tf_toqui_usage set messages = messages + 1 where user_id = p_uid and jour = j; mj := mj + 1; mm := mm + 1; end if;
  elsif p_quoi = 'programme' then
    if pm >= 3 then ok := false; raison := 'programmes';
    else update tf_toqui_usage set programmes = programmes + 1 where user_id = p_uid and jour = j; pm := pm + 1; end if;
  end if;
  return json_build_object('ok', ok, 'raison', raison, 'jour', greatest(10 - mj, 0), 'mois', greatest(100 - mm, 0), 'programmes', greatest(3 - pm, 0));
end $$;
revoke all on function public.tf_toqui_droit(uuid, text) from public, anon, authenticated;
grant execute on function public.tf_toqui_droit(uuid, text) to service_role;
