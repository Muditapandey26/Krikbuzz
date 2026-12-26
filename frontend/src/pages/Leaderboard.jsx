import { useQuery } from '@tanstack/react-query';
import { api } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useMatch } from '../context/MatchContext.jsx';
import { summarize } from '../lib/score.js';

export default function Leaderboard() {
  const { token } = useAuth();
  const { balls } = useMatch();
  const s = balls.length ? summarize(balls) : null;
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['leaderboard', token, s?.innings, Math.floor((s?.legal ?? 0) / 6), s?.done],
    queryFn: () => api('/api/matches/demo/leaderboard', { token }),
    placeholderData: (previous) => previous,
  });

  if (isLoading) return <p className="text-mute">Loading the leaderboard…</p>;
  if (isError) return <button onClick={() => refetch()} className="text-wicket underline">Could not load. Try again</button>;

  return (
    <div className="mx-auto max-w-md">
      <h1 className="mb-3 font-score text-4xl font-bold">Leaderboard</h1>
      {!data.leaderboard.length && <p className="text-mute">No predictions yet. Be the first.</p>}
      <ol className="divide-y divide-line">
        {data.leaderboard.map((row) => (
          <li key={row.rank} className={`flex items-center gap-3 px-2 py-3 ${row.isYou ? 'rounded-md bg-panel text-lime' : ''}`}>
            <span className="w-8 font-score text-2xl">{row.rank}</span>
            <span className="flex-1 truncate">{row.name}{row.isYou && ' (you)'}</span>
            <span className="text-sm text-mute">{row.correct} exact</span>
            <span className="font-score text-2xl">{row.points}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}