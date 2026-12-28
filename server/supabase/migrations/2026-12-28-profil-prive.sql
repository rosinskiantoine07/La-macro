-- Profil privé, comme sur Instagram : recettes et séances visibles seulement par les abonnés acceptés.
-- Une demande en attente = tf_follow avec actif = false et demande = true : tout ce qui filtre sur « actif » l'ignore déjà.
-- Ce fichier se rejoue sans risque ; il redéfinit des fonctions de recettes_publiques.sql et suivre_seances.sql.
alter table public.tf_prof add column if not exists prive boolean not null default false;
alter table public.tf_follow add column if not exists demande boolean not null default false;

-- La seule règle : moi, ou un profil public, ou un abonnement accepté
create or replace function public.tf_voit(p_auteur uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select auth.uid() is not null and (p_auteur = auth.uid()
    or not exists (select 1 from tf_prof p where p.user_id = p_auteur and p.prive)
    or exists (select 1 from tf_follow f where f.suivi = p_auteur and f.follower = auth.uid() and f.actif));
$$;
revoke all on function public.tf_voit(uuid) from public, anon, authenticated;

-- Passer en privé ou en public. En repassant en public, les demandes en attente sont acceptées.
create or replace function public.tf_prof_prive(p_on boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'connexion requise'; end if;
  update tf_prof set prive = coalesce(p_on, false), updated_at = now() where user_id = auth.uid();
  if not found then raise exception 'profil requis'; end if;
  if not coalesce(p_on, false) then update tf_follow set actif = true, demande = false where suivi = auth.uid() and demande; end if;
end $$;

create or replace function public.tf_suivre(p_user uuid, p_on boolean default true) returns integer
language plpgsql security definer set search_path = public as $$
declare attente boolean := false;
begin
  if auth.uid() is null then raise exception 'connexion requise'; end if;
  if p_user = auth.uid() then raise exception 'impossible'; end if;
  if p_on and exists (select 1 from tf_block b where b.actif and ((b.blocker = p_user and b.bloque = auth.uid()) or (b.blocker = auth.uid() and b.bloque = p_user))) then raise exception 'impossible'; end if;
  if p_on and exists (select 1 from tf_prof where user_id = p_user and prive)
     and not exists (select 1 from tf_follow where follower = auth.uid() and suivi = p_user and actif) then
    -- la personne doit savoir qui demande : il faut un pseudo public
    if not exists (select 1 from tf_prof where user_id = auth.uid() and not masque) then raise exception 'profil requis'; end if;
    attente := true;
  end if;
  insert into tf_follow (follower, suivi, actif, demande) values (auth.uid(), p_user, p_on and not attente, attente)
  on conflict (follower, suivi) do update set actif = excluded.actif, demande = excluded.demande;
  return (select count(*)::int from tf_follow where suivi = p_user and actif);
end $$;

-- Mes demandes en attente et mes abonnés
create or replace function public.tf_abonnes() returns jsonb
language sql stable security definer set search_path = public as $$
  with l as (
    select f.follower as u, f.actif, f.created_at, pr.pseudo from tf_follow f
      left join tf_prof pr on pr.user_id = f.follower and not pr.masque
    where f.suivi = auth.uid() and (f.actif or f.demande)
      and not exists (select 1 from tf_block b where b.actif and ((b.blocker = f.follower and b.bloque = auth.uid()) or (b.blocker = auth.uid() and b.bloque = f.follower)))
    order by f.created_at desc limit 200)
  select jsonb_build_object(
    'demandes', coalesce((select jsonb_agg(jsonb_build_object('u', u, 'pseudo', pseudo) order by created_at desc) from l where not actif and pseudo is not null), '[]'::jsonb),
    'abonnes', coalesce((select jsonb_agg(jsonb_build_object('u', u, 'pseudo', pseudo) order by created_at desc) from l where actif), '[]'::jsonb))
  where auth.uid() is not null;
$$;

-- Accepter ou refuser une demande ; « refuser » un abonné le retire
create or replace function public.tf_abonne_repondre(p_user uuid, p_ok boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'connexion requise'; end if;
  if p_ok then update tf_follow set actif = true, demande = false where suivi = auth.uid() and follower = p_user and demande;
  else update tf_follow set actif = false, demande = false where suivi = auth.uid() and follower = p_user; end if;
end $$;

create or replace function public.tf_bloquer(p_user uuid, p_on boolean default true) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null or p_user = auth.uid() then raise exception 'impossible'; end if;
  insert into tf_block (blocker, bloque, actif) values (auth.uid(), p_user, p_on) on conflict (blocker, bloque) do update set actif = excluded.actif;
  if p_on then update tf_follow set actif = false, demande = false where (follower = auth.uid() and suivi = p_user) or (follower = p_user and suivi = auth.uid()); end if;
end $$;

-- Profil : le pseudo, la bio et le nombre d'abonnés restent visibles ; recettes, séances et liens seulement si tf_voit
create or replace function public.tf_prof_get2(p_user uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select case when auth.uid() is null or p.user_id is null or p.masque
              or exists (select 1 from tf_block b where b.actif and ((b.blocker = p.user_id and b.bloque = auth.uid()) or (b.blocker = auth.uid() and b.bloque = p.user_id))) then null else jsonb_build_object(
    'pseudo', p.pseudo, 'bio', p.bio, 'reseaux', case when v.voit then p.reseaux else '{}'::jsonb end, 'mine', p.user_id = auth.uid(),
    'prive', p.prive, 'voit', v.voit,
    'demande', exists (select 1 from tf_follow f where f.suivi = p.user_id and f.follower = auth.uid() and f.demande),
    'abonnes', (select count(*)::int from tf_follow f where f.suivi = p.user_id and f.actif),
    'bloque', exists (select 1 from tf_block b where b.actif and b.blocker = auth.uid() and b.bloque = p.user_id),
    'suit', exists (select 1 from tf_follow f where f.suivi = p.user_id and f.follower = auth.uid() and f.actif),
    'total', case when v.voit then coalesce((select sum(n_ajouts) from tf_pub x where x.auteur = p.user_id and not x.masque), 0) else 0 end,
    'recettes', coalesce((select jsonb_agg(jsonb_build_object('id', x.id, 'nom', x.nom, 'data', x.data, 'photo', x.photo, 'n_ajouts', x.n_ajouts,
        'added', exists (select 1 from tf_pub_ajouts a where a.pub = x.id and a.user_id = auth.uid())) order by x.n_ajouts desc, x.created_at desc)
        from tf_pub x where v.voit and x.auteur = p.user_id and not x.masque), '[]'::jsonb),
    'seances', coalesce((select jsonb_agg(jsonb_build_object('id', s2.id, 'nom', s2.nom, 'meta', s2.meta, 'n_copies', s2.n_copies) order by s2.n_copies desc, s2.created_at desc)
        from tf_pub_s s2 where v.voit and s2.auteur = p.user_id and not s2.masque), '[]'::jsonb)) end
  from (select 1) s left join tf_prof p on p.user_id = p_user cross join lateral (select tf_voit(p.user_id) as voit) v;
$$;

-- Ancienne version (anciennes apps) : même règle
create or replace function public.tf_prof_get(p_user uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select case when auth.uid() is null or p.user_id is null or p.masque then null else jsonb_build_object(
    'pseudo', p.pseudo, 'bio', p.bio, 'reseaux', case when tf_voit(p.user_id) then p.reseaux else '{}'::jsonb end, 'mine', p.user_id = auth.uid(),
    'total', case when tf_voit(p.user_id) then coalesce((select sum(n_ajouts) from tf_pub x where x.auteur = p.user_id and not x.masque), 0) else 0 end,
    'recettes', coalesce((select jsonb_agg(jsonb_build_object('id', x.id, 'nom', x.nom, 'data', x.data, 'photo', x.photo, 'n_ajouts', x.n_ajouts,
        'added', exists (select 1 from tf_pub_ajouts a where a.pub = x.id and a.user_id = auth.uid())) order by x.n_ajouts desc, x.created_at desc)
        from tf_pub x where x.auteur = p.user_id and not x.masque and tf_voit(p.user_id)), '[]'::jsonb)) end
  from (select 1) s left join tf_prof p on p.user_id = p_user;
$$;

create or replace function public.tf_decouvrir(p_q text default null, p_type text default null, p_tri text default 'hasard') returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(x), '[]'::jsonb) from (
    select * from (
      select 'recette' as kind, p.id, p.nom, null::text as meta, p.photo, p.data, p.created_at as t, p.auteur, pr.pseudo, p.n_ajouts as n, coalesce(pr.prive, false) as prive
        from tf_pub p left join tf_prof pr on pr.user_id = p.auteur and not pr.masque
        where not p.masque and (p_type is null or p_type = 'recette')
      union all
      select 'seance', s.id, s.nom, s.meta, null, s.data, s.created_at, s.auteur, pr.pseudo, s.n_copies, coalesce(pr.prive, false)
        from tf_pub_s s left join tf_prof pr on pr.user_id = s.auteur and not pr.masque
        where not s.masque and (p_type is null or p_type = 'seance')
    ) u
    where auth.uid() is not null and tf_voit(u.auteur)
      and not exists (select 1 from tf_block b where b.actif and ((b.blocker = u.auteur and b.bloque = auth.uid()) or (b.blocker = auth.uid() and b.bloque = u.auteur)))
      and (p_q is null or p_q = '' or u.nom ilike '%' || p_q || '%' or coalesce(u.pseudo, '') ilike '%' || p_q || '%')
    order by case when p_tri = 'populaires' then u.n end desc nulls last, case when p_tri = 'recents' then u.t end desc nulls last, random()
    limit 60
  ) x;
$$;

create or replace function public.tf_pub_liste(p_q text default '', p_tri text default 'top', p_lim integer default 30) returns table (id uuid, nom text, data jsonb, photo text, n_ajouts integer, mine boolean, added boolean)
language sql stable security definer set search_path = public as $$
  select p.id, p.nom, p.data, p.photo, p.n_ajouts, p.auteur = auth.uid(),
         exists (select 1 from tf_pub_ajouts a where a.pub = p.id and a.user_id = auth.uid())
  from tf_pub p
  where auth.uid() is not null and not p.masque and tf_voit(p.auteur) and (coalesce(p_q, '') = '' or p.nom ilike '%' || replace(replace(p_q, '%', ''), '_', '') || '%')
  order by case when p_tri = 'new' then extract(epoch from p.created_at) else p.n_ajouts end desc, p.created_at desc
  limit least(greatest(p_lim, 1), 40);
$$;

create or replace function public.tf_pub_liste3(p_q text default '', p_tri text default 'top', p_periode text default 'sem', p_lim integer default 30) returns table (id uuid, nom text, data jsonb, photo text, n_ajouts integer, n_per integer, auteur uuid, auteur_nom text, cree timestamptz, mine boolean, added boolean)
language sql stable security definer set search_path = public as $$
  with t as (select (date_trunc('week', now() at time zone 'Europe/Paris') at time zone 'Europe/Paris') as lun, (date_trunc('month', now() at time zone 'Europe/Paris') at time zone 'Europe/Paris') as m1),
  base as (
    select p.*, case p_periode
        when 'sem' then (select count(*)::int from tf_pub_ajouts a, t where a.pub = p.id and a.added_at >= t.lun)
        when 'prec' then (select count(*)::int from tf_pub_ajouts a, t where a.pub = p.id and a.added_at >= t.lun - interval '7 days' and a.added_at < t.lun)
        when 'mois' then (select count(*)::int from tf_pub_ajouts a, t where a.pub = p.id and a.added_at >= t.m1)
        else p.n_ajouts end as np
    from tf_pub p
    where auth.uid() is not null and not p.masque and tf_voit(p.auteur)
      and (coalesce(p_q, '') = '' or p.nom ilike '%' || replace(replace(p_q, '%', ''), '_', '') || '%')
  )
  select b.id, b.nom, b.data, b.photo, b.n_ajouts, b.np, b.auteur, coalesce((select pr.pseudo from tf_prof pr where pr.user_id = b.auteur and not pr.masque), b.auteur_nom), b.created_at, b.auteur = auth.uid(),
         exists (select 1 from tf_pub_ajouts a where a.pub = b.id and a.user_id = auth.uid())
  from base b
  order by case when p_tri = 'new' then extract(epoch from b.created_at) else b.np end desc, b.n_ajouts desc, b.created_at desc
  limit least(greatest(p_lim, 1), 40);
$$;

create or replace function public.tf_pub_ajouter(p_id uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare d jsonb; n integer;
begin
  if auth.uid() is null then raise exception 'connexion requise'; end if;
  select data into d from tf_pub where id = p_id and not masque and tf_voit(auteur);
  if d is null then raise exception 'recette introuvable'; end if;
  insert into tf_pub_ajouts (pub, user_id) values (p_id, auth.uid()) on conflict do nothing;
  select count(*)::int into n from tf_pub_ajouts where pub = p_id;
  update tf_pub set n_ajouts = n where id = p_id;
  return d;
end $$;

create or replace function public.tf_seance_copier(p_id uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare d jsonb; n integer;
begin
  if auth.uid() is null then raise exception 'connexion requise'; end if;
  select jsonb_build_object('nom', nom, 'data', data) into d from tf_pub_s where id = p_id and not masque and tf_voit(auteur);
  if d is null then raise exception 'séance introuvable'; end if;
  insert into tf_pub_s_copies (pub, user_id) values (p_id, auth.uid()) on conflict do nothing;
  select count(*)::int into n from tf_pub_s_copies where pub = p_id;
  update tf_pub_s set n_copies = n where id = p_id;
  return d;
end $$;

revoke all on function public.tf_prof_prive(boolean), public.tf_abonnes(), public.tf_abonne_repondre(uuid, boolean) from public, anon;
grant execute on function public.tf_prof_prive(boolean), public.tf_abonnes(), public.tf_abonne_repondre(uuid, boolean) to authenticated;

-- tf_pub_liste2 (très ancienne liste, absente de ce dépôt) ne connaît pas les profils privés : l'app ne s'en sert plus qu'en secours, on la ferme
do $$ begin
  if to_regprocedure('public.tf_pub_liste2(text,text,text,integer)') is not null then
    revoke all on function public.tf_pub_liste2(text, text, text, integer) from public, anon, authenticated;
  end if;
end $$;
