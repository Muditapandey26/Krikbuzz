import { useEffect, useState } from 'react';

export function useMatchSocket(matchId) {
  const [status, setStatus] = useState('reconnecting');
  const [balls, setBalls] = useState([]);

  useEffect(() => {
    let socket, timer;
    let attempt = 0;
    let stopped = false;
    let last = 0;
    setBalls([]);

    function connect() {
      socket = new WebSocket(`${import.meta.env.VITE_WS_URL}/ws?matchId=${matchId}&since=${last}`);
      socket.onopen = () => { attempt = 0; setStatus('connected'); };
      socket.onmessage = ({ data }) => {
        const msg = JSON.parse(data);
        if (msg.type !== 'ball' || msg.seq <= last) return;
        if (last && msg.seq > last + 1) return socket.close(); // gap: replay
        last = msg.seq;
        setBalls((list) => [...list, msg]);
      };
      socket.onclose = () => {
        if (stopped) return;
        setStatus(navigator.onLine ? 'reconnecting' : 'offline');
        timer = setTimeout(connect, Math.min(1000 * 2 ** attempt++, 10000));
      };
    }

    connect();
    return () => { stopped = true; clearTimeout(timer); socket.close(); };
  }, [matchId]);

  return { status, balls };
}