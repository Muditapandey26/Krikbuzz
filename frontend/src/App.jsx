import { useEffect, useState } from 'react';
import { useMatchSocket } from './hooks/useMatchSocket.js';

export default function App() {
  const [api, setApi] = useState('checking');
  const { status, hello } = useMatchSocket('demo');

  useEffect(() => {
    fetch(`${import.meta.env.VITE_API_URL}/api/health`)
      .then((res) => res.json())
      .then((data) => setApi(data.status))
      .catch(() => setApi('unreachable'));
  }, []);

  return (
    <main className="min-h-screen bg-zinc-950 p-6 text-zinc-100">
      <h1 className="text-2xl font-bold text-lime-400">Krikbuzz Live</h1>
      <p className="mt-1 text-sm text-zinc-400">Simulated match centre</p>
      <dl className="mt-6 space-y-2">
        <div>API: {api}</div>
        <div>Live connection: {status}</div>
        <div>Server instance: {hello?.instanceId ?? '-'}</div>
      </dl>
    </main>
  );
}