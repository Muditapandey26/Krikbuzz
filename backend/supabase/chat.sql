create or replace function public.record_chat_attempt(p_match text, p_user uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  -- One check at a time per user, so parallel requests can't slip through
  perform pg_advisory_xact_lock(hashtext(p_user::text));
  if not exists (select 1 from public.matches where id = p_match) then
    raise exception 'not_found';
  end if;
  if (select count(*) from public.chat_attempts
      where user_id = p_user and created_at > now() - interval '10 seconds') >= 5 then
    raise exception 'rate_limited';
  end if;
  insert into public.chat_attempts (match_id, user_id) values (p_match, p_user);
end $$;

create or replace function public.save_chat(p_match text, p_user uuid, p_text text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v jsonb;
begin
  with saved as (
    insert into public.chat_messages (match_id, user_id, text)
    values (p_match, p_user, p_text) returning *
  )
  select jsonb_build_object('messageId', s.id, 'name', p.name, 'text', s.text, 'createdAt', s.created_at)
    into v from saved s join public.profiles p on p.id = s.user_id;
  perform realtime.send(v, 'chat', 'match:' || p_match, true);
  return v;
end $$;

revoke execute on function public.record_chat_attempt, public.save_chat from public, anon, authenticated;
grant execute on function public.record_chat_attempt, public.save_chat to service_role;