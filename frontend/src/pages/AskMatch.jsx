import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';

const SUGGESTIONS = ['Who is the top scorer?', 'What is the current run rate?', 'How many wickets have fallen?', 'What happened in the previous over?'];

export default function AskMatch() {
  const { user, token, logout } = useAuth();
  const [question, setQuestion] = useState('');
  const [log, setLog] = useState([]);
  const [busy, setBusy] = useState(false);

  if (!user) return <Link to="/login" className="text-lime underline">Log in to ask about the match</Link>;

  async function send(q) {
    setBusy(true);
    setQuestion('');
    let answer;
    try {
      ({ answer } = await api('/api/matches/demo/ask', { token, body: { question: q } }));
    } catch (error) {
      if (error.status === 401) return logout();
      answer = error.message;
    }
    setLog((list) => [...list, { q, answer }]);
    setBusy(false);
  }

  return (
    <div className="mx-auto max-w-md space-y-3">
      <h1 className="font-score text-4xl font-bold">Ask Match</h1>
      <p className="text-sm text-mute">AI answers from this match’s data only. It can be wrong, so check the scoreboard.</p>
      <div className="flex flex-wrap gap-2">
        {SUGGESTIONS.map((s) => <button key={s} disabled={busy} onClick={() => send(s)} className="rounded-full border border-line px-3 py-2 text-sm disabled:opacity-40">{s}</button>)}
      </div>
      <div aria-live="polite" className="space-y-3">
        {log.map((item, i) => (
          <div key={i}>
            <p className="text-right text-mute">{item.q}</p>
            <p className="mt-1 rounded-md border-l-2 border-lime bg-panel p-3">{item.answer}</p>
          </div>
        ))}
        {busy && <p className="text-mute">Checking the scorebook…</p>}
      </div>
      <form onSubmit={(e) => { e.preventDefault(); send(question); }} className="flex gap-2">
        <input value={question} onChange={(e) => setQuestion(e.target.value)} required minLength={3} maxLength={200} aria-label="Question" placeholder="Ask about the match" className="min-w-0 flex-1 rounded-md border border-line bg-panel p-3" />
        <button disabled={busy} className="rounded-md bg-lime px-4 font-semibold text-pitch disabled:opacity-40">Ask</button>
      </form>
    </div>
  );
}