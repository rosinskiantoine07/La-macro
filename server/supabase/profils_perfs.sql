-- Performances mises en avant sur le profil public (ex. « Développé couché · 140 kg », « 10 km · 50 min »)
-- Jusqu'à 6 lignes, texte libre court. Aucune donnée de santé : c'est la personne qui choisit ce qu'elle affiche.
alter table public.tf_prof add column if not exists perfs jsonb not null default '[]'::jsonb;

create or replace function public.tf_prof_perfs_save(p_perfs jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare x jsonb; r jsonb := '[]'::jsonb; t text; v text;
begin
  if auth.uid() is null then raise exception 'connexion requise'; end if;
  if jsonb_typeof(p_perfs) <> 'array' then raise exception 'format invalide'; end if;
  for x in select * from jsonb_array_elements(p_perfs) limit 6 loop
    t := left(trim(coalesce(x ->> 't', '')), 28); v := left(trim(coalesce(x ->> 'v', '')), 18);
    if t <> '' and v <> '' then r := r || jsonb_build_array(jsonb_build_object('t', t, 'v', v)); end if;
  end loop;
  update tf_prof set perfs = r, updated_at = now() where user_id = auth.uid();
  if not found then raise exception 'profil requis'; end if;
end $$;

create or replace function public.tf_prof_perfs_get(p_user uuid default null) returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce((select p.perfs from tf_prof p where p.user_id = coalesce(p_user, auth.uid()) and (p.user_id = auth.uid() or not p.masque)), '[]'::jsonb);
$$;

revoke all on function public.tf_prof_perfs_save(jsonb), public.tf_prof_perfs_get(uuid) from public, anon;
grant execute on function public.tf_prof_perfs_save(jsonb), public.tf_prof_perfs_get(uuid) to authenticated;
