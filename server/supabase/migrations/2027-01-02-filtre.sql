-- Filtre des contenus vus par d'autres (règle Apple 1.2) : le serveur refuse les insultes, même si l'app est contournée.
-- La liste doit rester la même que GROS dans app.js (tests/serveur.js le vérifie). Les lignes déjà enregistrées ne changent pas.
create or replace function public.tf_propre(p_texte text) returns boolean
language sql immutable set search_path = public as $$
  select regexp_replace(lower(regexp_replace(normalize(coalesce(p_texte, ''), NFD), '[\u0300-\u036f]', '', 'g')), '\s+', ' ', 'g')
    !~ '(^|[^a-z0-9-])(connards?|connasses?|salopes?|salauds?|pouffiasses?|putes?|encul[a-z]*|(?<!pique )niquer?|ntm|fdp|couilles?|bite|negres?|bougnoules?|youpins?|pedes?|tapettes?|fuck[a-z]*|bitch[a-z]*|niggers?|faggots?)(?![a-z0-9-])'
$$;

-- Tous les textes d'une valeur JSON, noms de champs compris (les ingrédients d'une recette sont des clés)
create or replace function public.tf_textes(p jsonb) returns text
language sql immutable set search_path = public as $$
  with recursive n(v, k) as (
    select p, null::text
    union all
    select e.value, e.key from n cross join lateral (
      select key, value from jsonb_each(case when jsonb_typeof(n.v) = 'object' then n.v else '{}'::jsonb end)
      union all
      select null, value from jsonb_array_elements(case when jsonb_typeof(n.v) = 'array' then n.v else '[]'::jsonb end)
    ) e
  )
  select coalesce(string_agg(concat_ws(' ; ', k, case when jsonb_typeof(v) = 'string' then v #>> '{}' end), ' ; '), '') from n
$$;

create or replace function public.tf_filtre() returns trigger
language plpgsql set search_path = public as $$
declare j jsonb := to_jsonb(new); col text;
begin
  foreach col in array tg_argv loop
    if not tf_propre(tf_textes(j -> col)) then raise exception 'contenu_refuse'; end if;
  end loop;
  return new;
end $$;
revoke all on function public.tf_propre(text), public.tf_textes(jsonb), public.tf_filtre() from public, anon, authenticated;
create or replace trigger tf_filtre before insert or update of nom, data, auteur_nom on public.tf_pub
  for each row execute function public.tf_filtre('nom', 'data', 'auteur_nom');
create or replace trigger tf_filtre before insert or update of nom, texte on public.tf_avis
  for each row execute function public.tf_filtre('nom', 'texte');
create or replace trigger tf_filtre before insert or update of pseudo, bio, reseaux on public.tf_prof
  for each row execute function public.tf_filtre('pseudo', 'bio', 'reseaux');
create or replace trigger tf_filtre before insert or update of nom, meta, data on public.tf_pub_s
  for each row execute function public.tf_filtre('nom', 'meta', 'data');
create or replace trigger tf_filtre before insert or update of nom, bio, spec, tarif on public.tf_annuaire_coach
  for each row execute function public.tf_filtre('nom', 'bio', 'spec', 'tarif');
create or replace trigger tf_filtre before insert or update of prenom, objectif, message, reponse on public.tf_annuaire_demande
  for each row execute function public.tf_filtre('prenom', 'objectif', 'message', 'reponse');
create or replace trigger tf_filtre before insert or update of texte on public.tf_coach_msg
  for each row execute function public.tf_filtre('texte');
create or replace trigger tf_filtre before insert or update of coach_nom, eleve_nom on public.tf_coach_liens
  for each row execute function public.tf_filtre('coach_nom', 'eleve_nom');
create or replace trigger tf_filtre before insert or update of data on public.tf_coach_progs
  for each row execute function public.tf_filtre('data');
create or replace trigger tf_filtre before insert or update of titre, de, data on public.tf_partages
  for each row execute function public.tf_filtre('titre', 'de', 'data');
