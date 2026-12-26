
import { db } from '../config/supabase.js';
import { createMatch, nextDelivery } from '../simulator/engine.js';
import { TEAMS } from '../simulator/teams.js';
import { HttpError } from '../utils/errors.js';
import { commentate } from './commentary.js';

const ERRORS = {
  not_found: 404,
  match_exists: 409,
  not_owner: 409,
  not_live: 409,
  stale_seq: 409,
  too_soon: 429,
  owner_active: 409,
};

const PUBLIC =
  'id, team_a, team_b, status, current_innings, last_seq, state, last_ball_at';

function unwrap({ data, error }) {
  if (!error) return data;

  if (ERRORS[error.message]) {
    throw new HttpError(ERRORS[error.message], error.message);
  }

  throw error;
}

export async function simulate(
  matchId,
  adminId,
  { action, sessionId, expectedSeq },
) {
  // End match and save its permanent scorecard
  if (action === 'end') {
    const scorecardId = unwrap(
      await db().rpc('end_match', {
        p_match: matchId,
        p_admin: adminId,
        p_session: sessionId ?? null,
      }),
    );

    return { status: 'ended', scorecardId };
  }

  if (action !== 'tick') {
    const start =
      action === 'start'
        ? {
            p_team_a: TEAMS[0].name,
            p_team_b: TEAMS[1].name,
            p_state: createMatch(),
          }
        : {};

    const m = unwrap(
      await db().rpc('control_match', {
        p_match_id: matchId,
        p_action: action,
        p_admin: adminId,
        p_session: sessionId ?? null,
        ...start,
      }),
    );

    return {
      sessionId: m.session_id,
      status: m.status,
      seq: m.last_seq,
    };
  }

  const m = unwrap(
    await db()
      .from('matches')
      .select('status, last_seq, state')
      .eq('id', matchId)
      .maybeSingle(),
  );

  if (!m) throw new HttpError(404, 'not_found');
  if (m.status !== 'live') throw new HttpError(409, 'not_live');

  if (m.last_seq !== expectedSeq) {
    throw new HttpError(409, 'stale_seq');
  }

  const { ball, state } = nextDelivery(m.state);

  ball.commentary = commentate(ball);

  unwrap(
    await db().rpc('save_ball', {
      p_match_id: matchId,
      p_admin: adminId,
      p_session: sessionId ?? null,
      p_expected_seq: expectedSeq,
      p_state: state,
      p_ball: ball,
    }),
  );

  return {
    seq: ball.seq,
    ball,
    status: state.status,
  };
}

export async function listMatches() {
  const matches = unwrap(
    await db().from('matches').select(PUBLIC),
  );

  const cards = unwrap(
    await db()
      .from('scorecards')
      .select('*')
      .order('id', { ascending: false })
      .limit(20),
  );

  for (const c of cards) {
    if (matches.some((m) => m.id === c.match_id)) continue;

    matches.push({
      id: c.match_id,
      team_a: c.team_a,
      team_b: c.team_b,
      status: 'completed',
      result: c.result,
      state: c.summary,
      last_seq: c.last_seq,
    });
  }

  return { matches };
}

export async function ballsSince(matchId, since) {
  const balls = [];
  let after = since;

  while (true) {
    const page = unwrap(
      await db()
        .from('balls')
        .select('*')
        .eq('match_id', matchId)
        .gt('seq', after)
        .order('seq')
        .limit(1000),
    );

    if (page.length) {
      const notes = unwrap(
        await db()
          .from('commentaries')
          .select('ball_seq, text')
          .eq('match_id', matchId)
          .gte('ball_seq', page[0].seq)
          .lte('ball_seq', page.at(-1).seq),
      );

      const text = new Map(notes.map((n) => [n.ball_seq, n.text]));

      balls.push(
        ...page.map((b) => ({
          ...b,
          commentary: text.get(b.seq),
        })),
      );
    }

    if (page.length < 1000) return { balls };

    after = page.at(-1).seq;
  }
}
