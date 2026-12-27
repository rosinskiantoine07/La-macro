-- La mascotte du profil public, pour que chacun apparaisse avec la même photo partout (Découvrir, profil).
-- Ajout seulement : une colonne et deux fonctions, aucune donnée existante n'est modifiée. Rejouable.
alter table public.tf_prof add column if not exists masc jsonb;

create or replace function public.tf_prof_masc_set(p_pseudo text, p_masc jsonb) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'connexion requise'; end if;
  -- uniquement des mots simples et une couleur : rien qui puisse devenir du code à l'écran
  if p_masc is null or jsonb_typeof(p_masc) <> 'object' or length(p_masc::text) > 120
     or coalesce(p_masc ->> 'm', '') !~ '^[a-z]{1,12}$' or coalesce(p_masc ->> 'fond', '') !~ '^#[0-9A-Fa-f]{6}$'
     or coalesce(p_masc ->> 'acc', 'non') !~ '^[a-z]{1,12}$' then raise exception 'mascotte invalide'; end if;
  update tf_prof set masc = jsonb_strip_nulls(jsonb_build_object('m', p_masc ->> 'm', 'fond', p_masc ->> 'fond', 'acc', p_masc ->> 'acc'))
   where user_id = auth.uid() and lower(pseudo) = lower(trim(p_pseudo));
end $$;

-- Les mascottes des auteurs affichés : ni les profils masqués, ni les personnes bloquées dans un sens ou dans l'autre
create or replace function public.tf_prof_mascs(p_users uuid[]) returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_object_agg(p.user_id, p.masc), '{}'::jsonb) from tf_prof p
  where auth.uid() is not null and p.user_id = any(p_users[1:100]) and p.masc is not null and not p.masque
    and not exists (select 1 from tf_block b where b.actif and ((b.blocker = p.user_id and b.bloque = auth.uid()) or (b.blocker = auth.uid() and b.bloque = p.user_id)));
$$;

revoke all on function public.tf_prof_masc_set(text, jsonb), public.tf_prof_mascs(uuid[]) from public, anon;
grant execute on function public.tf_prof_masc_set(text, jsonb), public.tf_prof_mascs(uuid[]) to authenticated;
