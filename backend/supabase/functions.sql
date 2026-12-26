CREATE OR REPLACE FUNCTION public.control_match(
  p_match_id text,
  p_action text,
  p_admin uuid,
  p_session uuid DEFAULT null,
  p_team_a text DEFAULT null,
  p_team_b text DEFAULT null,
  p_state jsonb DEFAULT null
)
RETURNS public.matches
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  m public.matches;
  v_start int;
BEGIN
  IF p_action = 'start' THEN
    SELECT coalesce(max(last_seq), 0)
    INTO v_start
    FROM public.scorecards
    WHERE match_id = p_match_id;

    INSERT INTO public.matches (
      id, team_a, team_b, status, last_seq, state,
      owner_id, session_id, last_contact_at
    )
    VALUES (
      p_match_id, p_team_a, p_team_b, 'live', v_start,
      jsonb_set(p_state, '{seq}', to_jsonb(v_start)),
      p_admin, gen_random_uuid(), now()
    )
    ON CONFLICT (id) DO NOTHING
    RETURNING * INTO m;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'match_exists';
    END IF;

    RETURN m;
  END IF;

  SELECT * INTO m
  FROM public.matches
  WHERE id = p_match_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'not_found';
  END IF;

  IF m.status NOT IN ('live', 'paused') THEN
    RAISE EXCEPTION 'not_live';
  END IF;

  IF p_action = 'pause' THEN
    IF m.owner_id IS DISTINCT FROM p_admin
       OR m.session_id IS DISTINCT FROM p_session THEN
      RAISE EXCEPTION 'not_owner';
    END IF;
    m.status := 'paused';

  ELSIF p_action = 'resume' THEN
    IF m.owner_id IS DISTINCT FROM p_admin THEN
      RAISE EXCEPTION 'not_owner';
    END IF;
    m.status := 'live';
    m.session_id := gen_random_uuid();

  ELSIF p_action = 'takeover' THEN
    IF m.status = 'live'
       AND m.last_contact_at > now() - interval '30 seconds' THEN
      RAISE EXCEPTION 'owner_active';
    END IF;
    m.status := 'paused';
    m.owner_id := p_admin;
    m.session_id := gen_random_uuid();

  ELSE
    RAISE EXCEPTION 'bad_action';
  END IF;

  UPDATE public.matches
  SET
    status = m.status,
    owner_id = m.owner_id,
    session_id = m.session_id,
    last_contact_at = now()
  WHERE id = p_match_id
  RETURNING * INTO m;

  RETURN m;
END;
$$;


CREATE OR REPLACE FUNCTION public.save_delivery(
  p_match_id text,
  p_admin uuid,
  p_session uuid,
  p_expected_seq int,
  p_state jsonb,
  p_ball jsonb
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  m public.matches;
BEGIN
  SELECT * INTO m
  FROM public.matches
  WHERE id = p_match_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'not_found';
  END IF;

  IF m.status <> 'live' THEN
    RAISE EXCEPTION 'not_live';
  END IF;

  IF m.owner_id IS DISTINCT FROM p_admin
     OR m.session_id IS DISTINCT FROM p_session THEN
    RAISE EXCEPTION 'not_owner';
  END IF;

  IF m.last_seq <> p_expected_seq THEN
    RAISE EXCEPTION 'stale_seq';
  END IF;

  IF m.last_ball_at > now() - interval '2 seconds' THEN
    RAISE EXCEPTION 'too_soon';
  END IF;

  INSERT INTO public.balls (
    match_id, seq, innings, over_number, ball_number,
    batter, non_striker, bowler, runs, batter_runs,
    extras, extras_type, is_wicket, is_legal,
    wicket_type, dismissed_player
  )
  SELECT
    p_match_id, r.seq, r.innings, r.over_number, r.ball_number,
    r.batter, r.non_striker, r.bowler, r.runs, r.batter_runs,
    r.extras, r.extras_type, r.is_wicket, r.is_legal,
    r.wicket_type, r.dismissed_player
  FROM jsonb_populate_record(NULL::public.balls, p_ball) r;

  UPDATE public.matches
  SET
    state = p_state,
    last_seq = p_expected_seq + 1,
    current_innings = (p_state->>'innings')::int,
    status = CASE
      WHEN p_state->>'status' = 'completed' THEN 'completed'
      ELSE 'live'
    END,
    last_ball_at = now(),
    last_contact_at = now()
  WHERE id = p_match_id;

  PERFORM realtime.send(
    p_ball || jsonb_build_object(
      'type', 'ball',
      'matchId', p_match_id
    ),
    'ball',
    'match:' || p_match_id,
    true
  );
END;
$$;


REVOKE EXECUTE ON FUNCTION
  public.control_match(text, text, uuid, uuid, text, text, jsonb),
  public.save_delivery(text, uuid, uuid, integer, jsonb, jsonb)
FROM public, anon, authenticated;


GRANT EXECUTE ON FUNCTION
  public.control_match(text, text, uuid, uuid, text, text, jsonb),
  public.save_delivery(text, uuid, uuid, integer, jsonb, jsonb)
TO service_role;