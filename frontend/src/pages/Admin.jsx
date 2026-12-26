
import { useEffect, useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { api } from '../api/client.js';
import { startClock } from '../simulator/clock.js';
import { useMatch } from '../context/MatchContext.jsx';
import { summarize, overs } from '../lib/score.js';

export default function Admin() {
  const { user, token } = useAuth();

  const { balls, status } = useMatch();
  const s = balls.length ? summarize(balls) : null;

  const [note, setNote] = useState('Ready');

  const sim = useRef({
    stop: null,
    sessionId: undefined,
    seq: 0,
    lastOk: 0,
  });

  const halt = (message) => {
    sim.current.stop?.();
    sim.current.stop = null;
    if (message) setNote(message);
  };

  useEffect(() => () => sim.current.stop?.(), []);

  const send = (body) =>
    api('/api/matches/demo/simulate', { body, token });

  async function tick() {
    const current = sim.current;

    try {
      const res = await send({
        action: 'tick',
        sessionId: current.sessionId,
        expectedSeq: current.seq,
      });

      current.seq = res.seq;
      current.lastOk = Date.now();

      setNote(`Ball ${res.seq} saved`);

      if (res.status === 'completed') {
        halt('Match completed');
      }
    } catch (error) {
      if (error.message === 'too_soon') return;

      if (error.message === 'stale_seq') {
        const { matches } = await api('/api/matches').catch(() => ({
          matches: [],
        }));

        current.seq =
          matches.find((m) => m.id === 'demo')?.last_seq ?? current.seq;
        return;
      }

      if (error.status >= 400 && error.status < 500) {
        return halt(`Stopped: ${error.message}`);
      }

      if (Date.now() - current.lastOk > 30000) {
        halt('Connection lost. Press Resume.');
      } else {
        setNote('Retrying...');
      }
    }
  }

  async function control(action) {
    if (
      action === 'end' &&
      !window.confirm(
        'End this match? Its live data will be removed after the scorecard is saved.',
      )
    ) {
      return;
    }

    halt();

    const current = sim.current;

    try {
      const res = await send({
        action,
        sessionId: current.sessionId,
      });

      if (action === 'end') {
        current.sessionId = undefined;
        current.seq = 0;
        setNote('Match ended. Scorecard saved.');
        return;
      }

      Object.assign(current, {
        sessionId: res.sessionId,
        seq: res.seq,
        lastOk: Date.now(),
      });

      setNote(`Match ${res.status}`);

      if (action === 'start' || action === 'resume') {
        current.stop = startClock(tick);
      }
    } catch (error) {
      setNote(error.message);
    }
  }

  const button =
    'rounded bg-lime-400 px-4 py-3 font-semibold text-zinc-950';

  return (
    <main className="min-h-screen space-y-4 bg-zinc-950 p-6 text-zinc-100">
      <h1 className="text-2xl font-bold text-lime-400">
        Simulator control
      </h1>

      <p role="status">{note}</p>

      <p>
        Feed {status}.{' '}
        {s
          ? `Innings ${s.innings}: ${s.runs}/${s.wickets} after ${overs(s.legal)} overs`
          : 'No balls yet'}
      </p>

      {user?.role !== 'admin' ? (
        <p>Log in with an admin account to control the match.</p>
      ) : (
        <div className="flex flex-wrap gap-3">
          {['start', 'pause', 'resume', 'end', 'takeover'].map(
            (action) => (
              <button
                key={action}
                className={button}
                onClick={() => control(action)}
              >
                {action}
              </button>
            ),
          )}
        </div>
      )}
    </main>
  );
}
