import { useEffect, useRef, useState } from 'react';
import { api } from '../api/client.js';
import { startClock } from '../simulator/clock.js';

export default function Admin() {
  const [token, setToken] = useState('');
  const [note, setNote] = useState('Log in as admin');
  const sim = useRef({ stop: null, sessionId: undefined, seq: 0, lastOk: 0 });

  const halt = (message) => {
    sim.current.stop?.();
    sim.current.stop = null;
    if (message) setNote(message);
  };
  useEffect(() => () => sim.current.stop?.(), []);

  const send = (body) => api('/api/matches/demo/simulate', { body, token });

  async function tick() {
    const s = sim.current;
    try {
      const res = await send({ action: 'tick', sessionId: s.sessionId, expectedSeq: s.seq });
      s.seq = res.seq;
      s.lastOk = Date.now();
      setNote(`Ball ${res.seq} saved`);
      if (res.status === 'completed') halt('Match completed');
    } catch (error) {
      if (error.message === 'too_soon') return;
      if (error.message === 'stale_seq') {
        const { matches } = await api('/api/matches').catch(() => ({ matches: [] }));
        s.seq = matches.find((m) => m.id === 'demo')?.last_seq ?? s.seq;
        return;
      }
      if (error.status >= 400 && error.status < 500) return halt(`Stopped: ${error.message}`);
      if (Date.now() - s.lastOk > 30000) halt('Connection lost. Press Resume.');
      else setNote('Retrying...');
    }
  }

  async function control(action) {
    halt();
    const s = sim.current;
    try {
      const res = await send({ action, sessionId: s.sessionId });
      Object.assign(s, { sessionId: res.sessionId, seq: res.seq, lastOk: Date.now() });
      setNote(`Match ${res.status}`);
      if ((action === 'start' || action === 'resume')) s.stop = startClock(tick);
    } catch (error) {
      setNote(error.message);
    }
  }

  async function login(event) {
    event.preventDefault();
    const { email, password } = Object.fromEntries(new FormData(event.target));
    try {
      const res = await api('/api/auth/login', { body: { email, password } });
      if (res.user.role !== 'admin') return setNote('Not an admin');
      setToken(res.token);
      setNote('Ready');
    } catch (error) {
      setNote(error.message);
    }
  }

  const button = 'rounded bg-lime-400 px-4 py-3 font-semibold text-zinc-950';

  return (
    <main className="min-h-screen space-y-4 bg-zinc-950 p-6 text-zinc-100">
      <h1 className="text-2xl font-bold text-lime-400">Simulator control</h1>
      <p role="status">{note}</p>
      {!token ? (
        <form onSubmit={login} className="flex max-w-xs flex-col gap-3">
          <input name="email" type="email" required aria-label="Email" placeholder="Email" className="rounded bg-zinc-800 p-3" />
          <input name="password" type="password" required aria-label="Password" placeholder="Password" className="rounded bg-zinc-800 p-3" />
          <button className={button}>Log in</button>
        </form>
      ) : (
        <div className="flex flex-wrap gap-3">
          {['start', 'pause', 'resume', 'takeover'].map((action) => (
            <button key={action} className={button} onClick={() => control(action)}>{action}</button>
          ))}
        </div>
      )}
    </main>
  );
}