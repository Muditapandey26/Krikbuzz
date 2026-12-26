import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useMatch } from '../context/MatchContext.jsx';
import { summarize } from '../lib/score.js';

const MESSAGES = {
  locked: 'That over has started. Pick the next one.',
  already_predicted: 'You already picked this over.',
  not_found: 'No match yet.',
  not_live: 'The match is over.',
};

function openOver(s) {
  if (!s) return { innings: 1, over: 0 };
  if (s.done) return null;
  const over = Math.ceil(s.legal / 6);
  const closed = s.wickets === 10 || over >= 20;
  if (!closed) return { innings: s.innings, over };
  return s.innings === 1 ? { innings: 2, over: 0 } : null;
}

export default function Predictions() {
  const { user, token, logout } = useAuth();
  const { balls } = useMatch();
  const [picked, setPicked] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const s = balls.length ? summarize(balls) : null;
  const open = openOver(s);

  const mine = useQuery({
    queryKey: ['predictions', user?.id, s?.innings, Math.floor((s?.legal ?? 0) / 6), s?.done],
    queryFn: () => api('/api/matches/demo/predictions', { token }),
    enabled: user?.role === 'fan',
    placeholderData: (previous) => previous,
  });

  if (!user) return <p>Log in to make predictions. <Link to="/login" className="text-lime underline">Log in</Link></p>;
  if (user.role !== 'fan') return <p className="text-mute">Predictions are for fan accounts.</p>;

  const list = mine.data?.predictions ?? [];
  const existing = open && list.find((p) => p.innings === open.innings && p.over_number === open.over);

  async function submit() {
    setBusy(true);
    setNote('');
    try {
      await api('/api/matches/demo/predictions', { token, body: { ...open, bucket: picked } });
      setPicked('');
      await mine.refetch();
    } catch (error) {
      if (error.status === 401) return logout();
      setNote(MESSAGES[error.message] ?? error.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-md space-y-4">
      <h1 className="font-score text-4xl font-bold">Call the over</h1>
      {open ? (
        <section className="rounded-lg border border-line bg-panel p-4">
          <p>Innings {open.innings}, over {open.over + 1}. How many runs?</p>
          <div className="my-4 grid grid-cols-3 gap-2">
            {['0-5', '6-10', '11+'].map((bucket) => {
              const on = (existing?.bucket ?? picked) === bucket;
              return (
                <button key={bucket} disabled={Boolean(existing)} aria-pressed={on} onClick={() => setPicked(bucket)}
                  className={`rounded-md border py-4 font-score text-3xl ${on ? 'border-lime bg-lime text-pitch' : 'border-line disabled:opacity-40'}`}>
                  {bucket}
                </button>
              );
            })}
          </div>
          {existing ? <p role="status" className="text-lime">Locked in. Exact scores 10, one band off scores 3.</p> : (
            <button disabled={!picked || busy} onClick={submit} className="w-full rounded-md bg-lime p-3 font-semibold text-pitch disabled:opacity-40">
              {busy ? 'Saving…' : 'Save prediction'}
            </button>
          )}
          {note && <p role="alert" className="mt-2 text-wicket">{note}</p>}
        </section>
      ) : <p className="text-mute">No more overs to predict.</p>}

      {mine.isError && <button onClick={() => mine.refetch()} className="text-wicket underline">Could not load your picks. Try again</button>}
      {mine.isLoading && <p className="text-mute">Loading your picks…</p>}
      <ul className="divide-y divide-line">
        {list.map((p) => (
          <li key={`${p.innings}-${p.over_number}`} className="flex justify-between py-2">
            <span>Innings {p.innings}, over {p.over_number + 1}: {p.bucket}</span>
            <span className={p.points ? 'text-lime' : 'text-mute'}>{p.points === null ? 'Waiting' : `${p.points} points`}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}