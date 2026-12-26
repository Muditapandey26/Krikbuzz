create or replace function public.end_match(p_match text, p_admin uuid, p_session uuid)
returns bigint language plpgsql security definer set search_path = '' as $$
declare m public.matches; v_id bigint;
begin
  select * into m from public.matches where id = p_match for update;
  if not found then  -- repeated End: return the saved scorecard
    select max(id) into v_id from public.scorecards where match_id = p_match;
    if v_id is null then raise exception 'not_found'; end if;
    return v_id;
  end if;
  if m.status <> 'completed'
     and (m.owner_id is distinct from p_admin or m.session_id is distinct from p_session) then
    raise exception 'not_owner';
  end if;

  insert into public.scorecards (match_id, team_a, team_b, result, summary, leaderboard, last_seq)
  values (m.id, m.team_a, m.team_b, coalesce(m.state->>'result', 'Match ended early'), m.state,
    coalesce((select jsonb_agg(to_jsonb(l)) from public.leaderboard(p_match) l), '[]'), m.last_seq)
  returning id into v_id;

  delete from public.matches where id = p_match;  -- cascades to all temporary tables
  perform realtime.send(jsonb_build_object('scorecardId', v_id), 'ended', 'match:' || p_match, true);
  return v_id;
end $$;

revoke execute on function public.end_match from public, anon, authenticated;
grant execute on function public.end_match to service_role;