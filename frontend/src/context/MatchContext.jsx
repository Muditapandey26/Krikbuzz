import { createContext, useContext } from 'react';
import { useMatchSocket } from '../hooks/useMatchSocket.js';

const MatchContext = createContext(null);
export const useMatch = () => useContext(MatchContext);

export function MatchProvider({ children }) {
  return <MatchContext.Provider value={useMatchSocket('demo')}>{children}</MatchContext.Provider>;
}