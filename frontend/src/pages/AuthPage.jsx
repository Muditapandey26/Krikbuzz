import { useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

const field = 'w-full rounded-md border border-line bg-panel p-3';

export default function AuthPage({ mode }) {
  const { user, authenticate } = useAuth();
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const signup = mode === 'signup';

  if (user) return <Navigate to="/" replace />;

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      await authenticate(mode, Object.fromEntries(new FormData(event.target)));
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="mx-auto mt-8 max-w-sm space-y-4">
      <h1 className="font-score text-4xl font-bold">{signup ? 'Join the stands' : 'Back to the match'}</h1>
      {signup && (
        <label className="block">Name<input name="name" required minLength={2} maxLength={40} className={field} /></label>
      )}
      <label className="block">Email<input name="email" type="email" required className={field} /></label>
      <label className="block">Password
        <span className="relative block">
          <input name="password" type={show ? 'text' : 'password'} required minLength={signup ? 8 : 1} className={field} />
          <button type="button" onClick={() => setShow(!show)} className="absolute inset-y-0 right-0 px-3 text-mute" aria-label={show ? 'Hide password' : 'Show password'}>
            {show ? <EyeOff size={20} /> : <Eye size={20} />}
          </button>
        </span>
        {signup && <span className="text-sm text-mute">At least 8 characters</span>}
      </label>
      {error && <p role="alert" className="text-wicket">{error}</p>}
      <button disabled={busy} className="w-full rounded-md bg-lime p-3 font-semibold text-pitch disabled:opacity-50">
        {busy ? 'Please wait…' : signup ? 'Create account' : 'Log in'}
      </button>
      <Link key={mode} to={signup ? '/login' : '/signup'} className="block text-center text-mute underline">
        {signup ? 'I already have an account' : 'Create an account'}
      </Link>
    </form>
  );
}