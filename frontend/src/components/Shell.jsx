
import { Link, NavLink } from 'react-router-dom';
import {
  LogOut,
  Radio,
  Settings,
  Target,
  Trophy,
  MessageCircle,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

export default function Shell({ children }) {
  const { user, logout } = useAuth();

  const links = [
    ['/', 'Match', Radio],
    ['/predict', 'Predict', Target],
    ['/leaderboard', 'Leaders', Trophy],
    ['/chat', 'Chat', MessageCircle],
    ['/ask', 'Ask', Sparkles],
  ];

  if (user?.role === 'admin') {
    links.push(['/admin', 'Admin', Settings]);
  }

  return (
    <div className="min-h-screen pb-20 md:pb-0">
      <header className="border-b border-line">
        <div className="mx-auto flex max-w-5xl items-center gap-4 px-4 py-2">
          <Link
            to="/"
            className="mr-auto font-score text-2xl font-bold text-lime"
          >
            Krikbuzz
          </Link>

          <nav
            aria-label="Main"
            className="fixed inset-x-0 bottom-0 z-10 flex justify-around border-t border-line bg-panel md:static md:gap-6 md:border-0 md:bg-transparent"
          >
            {links.map(([to, label, Icon]) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) =>
                  `flex flex-col items-center px-4 py-2 text-sm md:flex-row md:gap-2 ${
                    isActive ? 'text-lime' : 'text-mute'
                  }`
                }
              >
                <Icon size={20} />
                {label}
              </NavLink>
            ))}
          </nav>

          {user ? (
            <button
              onClick={logout}
              aria-label="Log out"
              className="flex items-center gap-2 py-3 text-mute"
            >
              <span className="max-w-24 truncate">{user.name}</span>
              <LogOut size={18} />
            </button>
          ) : (
            <Link to="/login" className="py-3">
              Log in
            </Link>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-4">
        {children}
      </main>
    </div>
  );
}
