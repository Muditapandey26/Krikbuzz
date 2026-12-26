create or replace function public.save_ball(
  p_match_id text, p_admin uuid, p_session uuid, p_expected_seq int, p_state jsonb, p_ball jsonb
) returns void language plpgsql security definer set search_path = '' as $$
begin
  perform public.save_delivery(p_match_id, p_admin, p_session, p_expected_seq, p_state, p_ball);
  insert into public.commentaries (match_id, ball_seq, text)
  values (p_match_id, (p_ball->>'seq')::int, p_ball->>'commentary');
end $$;

revoke execute on function public.save_ball from public, anon, authenticated;
grant execute on function public.save_ball to service_role;