
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useMatch } from '../context/MatchContext.jsx';

const MESSAGES = {
  rejected: 'Message not sent. It breaks the chat rules.',
  rate_limited: 'Slow down. You can send 5 messages every 10 seconds.',
  moderation_unavailable:
    'Moderation is unavailable, so nothing was sent. Try again shortly.',
  not_found: 'Chat opens when a match starts.',
};

export default function Chat() {
  const { user, token, logout } = useAuth();
  const { chat, status, ended } = useMatch();

  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const history = useQuery({
    queryKey: ['chat', status === 'connected', ended],
    queryFn: () => api('/api/matches/demo/chat'),
  });

  const byId = new Map(
    [...(history.data?.messages ?? []), ...chat].map((m) => [
      m.messageId,
      m,
    ]),
  );

  const messages = [...byId.values()].sort(
    (a, b) => b.messageId - a.messageId,
  );

  async function send(event) {
    event.preventDefault();
    setBusy(true);
    setError('');

    try {
      await api('/api/matches/demo/chat', {
        token,
        body: { text },
      });

      setText('');
      history.refetch();
    } catch (err) {
      if (err.status === 401) return logout();
      setError(MESSAGES[err.message] ?? err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-md">
      <h1 className="mb-3 font-score text-4xl font-bold">
        Fan chat
      </h1>

      {user?.role === 'fan' ? (
        <form onSubmit={send} className="flex gap-2">
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            required
            maxLength={300}
            aria-label="Message"
            placeholder="Say something about the match"
            className="min-w-0 flex-1 rounded-md border border-line bg-panel p-3"
          />

          <button
            disabled={busy || !text.trim()}
            className="rounded-md bg-lime px-4 font-semibold text-pitch disabled:opacity-40"
          >
            {busy ? 'Sending…' : 'Send'}
          </button>
        </form>
      ) : user ? (
        <p className="text-mute">Chat posting is for fan accounts.</p>
      ) : (
        <Link to="/login" className="text-lime underline">
          Log in to chat
        </Link>
      )}

      <p className="mt-1 text-sm text-mute">
        Messages are checked by Google’s AI. Don’t share personal details.
      </p>

      {error && (
        <p role="alert" className="mt-2 text-wicket">
          {error}
        </p>
      )}

      {history.isLoading && (
        <p className="mt-4 text-mute">Loading messages…</p>
      )}

      {history.isError && (
        <button
          onClick={() => history.refetch()}
          className="mt-4 text-wicket underline"
        >
          Could not load chat. Try again
        </button>
      )}

      {history.isSuccess && !messages.length && (
        <p className="mt-4 text-mute">
          No messages yet. Start the conversation.
        </p>
      )}

      <ul className="mt-3 divide-y divide-line">
        {messages.map((m) => (
          <li key={m.messageId} className="py-2">
            <p className="text-sm text-mute">
              <span className="font-semibold text-lime">
                {m.name}
              </span>{' '}
              {new Date(m.createdAt).toLocaleTimeString([], {
                hour: '2-digit',
                minute: '2-digit',
              })}
            </p>

            <p className="break-words">{m.text}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
