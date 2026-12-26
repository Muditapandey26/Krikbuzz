import { createContext, useContext, useState } from 'react';
import { api } from '../api/client.js';

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

function stored() {
  try { return JSON.parse(sessionStorage.getItem('krikbuzz')); } catch { return null; }
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(stored);

  async function authenticate(mode, body) {
    const next = await api(`/api/auth/${mode}`, { body });
    sessionStorage.setItem('krikbuzz', JSON.stringify(next));
    setSession(next);
  }
  function logout() {
    sessionStorage.removeItem('krikbuzz');
    setSession(null);
  }

  return (
    <AuthContext.Provider value={{ user: session?.user, token: session?.token, authenticate, logout }}>
      {children}
    </AuthContext.Provider>
  );
}