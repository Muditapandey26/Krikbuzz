import Admin from './pages/Admin.jsx';
import { useMatchSocket } from './hooks/useMatchSocket.js';

function Feed() {
  const { status, balls } = useMatchSocket('demo');
  return (
    <main className="min-h-screen bg-zinc-950 p-6 text-zinc-100">
      <h1 className="text-2xl font-bold text-lime-400">Krikbuzz Live</h1>
      <p className="text-zinc-400">Simulated match · {status}</p>
      <ul className="mt-4 space-y-1">
        {balls.slice(-20).reverse().map((b) => (
          <li key={b.seq}>
            #{b.seq} · {b.over_number}.{b.ball_number} · {b.batter}: {b.is_wicket ? 'WICKET' : `${b.runs} run(s)`} {b.extras_type ?? ''}
          </li>
        ))}
      </ul>
    </main>
  );
}

export default function App() {
  return window.location.pathname === '/admin' ? <Admin /> : <Feed />;
}