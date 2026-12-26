import { Navigate, Route, Routes } from 'react-router-dom';
import Shell from './components/Shell.jsx';
import { MatchProvider } from './context/MatchContext.jsx';
import AuthPage from './pages/AuthPage.jsx';
import MatchCentre from './pages/MatchCentre.jsx';
import Predictions from './pages/Predictions.jsx';
import Leaderboard from './pages/Leaderboard.jsx';
import Admin from './pages/Admin.jsx';
import Chat from './pages/Chat.jsx';
import AskMatch from './pages/AskMatch.jsx';

export default function App() {
  return (
    <MatchProvider>
      <Shell>
        <Routes>
          <Route path="/" element={<MatchCentre />} />
          <Route path="/predict" element={<Predictions />} />
          <Route path="/leaderboard" element={<Leaderboard />} />
          <Route path="/login" element={<AuthPage mode="login" />} />
          <Route path="/signup" element={<AuthPage mode="signup" />} />
          <Route path="/admin" element={<Admin />} />
          <Route path="*" element={<Navigate to="/" replace />} />
          <Route path="/chat" element={<Chat />} />
          <Route path="/ask" element={<AskMatch />} />
        </Routes>
      </Shell>
    </MatchProvider>
  );
}