-- Foyer : voir les comptes et, pour le responsable, en retirer un. À coller une fois dans Supabase (SQL Editor, puis Run).
create or replace function public.tf_membres_liste(p_foyer uuid)
returns table (user_id uuid, email text, role text, moi boolean)
language plpgsql security definer set search_path = public, auth as $$
#variable_conflict use_column
begin
  if not tf_is_member(p_foyer) then raise exception 'accès refusé'; end if;
  return query select m.user_id, u.email::text, m.role, m.user_id = auth.uid()
    from tf_membres m join auth.users u on u.id = m.user_id where m.foyer_id = p_foyer order by m.joined_at;
end $$;

create or replace function public.tf_retirer(p_foyer uuid, p_user uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from tf_membres m where m.foyer_id = p_foyer and m.user_id = auth.uid() and m.role = 'owner')
    then raise exception 'réservé au responsable du foyer'; end if;
  if p_user = auth.uid() then raise exception 'pour partir, utilise Quitter le foyer'; end if;
  delete from tf_membres where foyer_id = p_foyer and user_id = p_user;
  delete from tf_invitations where foyer_id = p_foyer;  -- un ancien lien ne permet pas de revenir
end $$;

revoke all on function public.tf_membres_liste(uuid), public.tf_retirer(uuid, uuid) from public, anon;
grant execute on function public.tf_membres_liste(uuid), public.tf_retirer(uuid, uuid) to authenticated;
