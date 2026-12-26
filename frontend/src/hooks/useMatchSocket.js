import { useEffect, useState } from 'react';

const WS_URL = import.meta.env.VITE_WS_URL;

export function useMatchSocket(matchId) {
  const [status, setStatus] = useState('reconnecting');
  const [hello, setHello] = useState(null);

  useEffect(() => {
    let socket;
    let timer;
    let attempt = 0;
    let stopped = false;

    function connect() {
      socket = new WebSocket(`${WS_URL}/ws?matchId=${encodeURIComponent(matchId)}&since=0`);

      socket.onopen = () => {
        attempt = 0;
        setStatus('connected');
      };
      socket.onmessage = (event) => {
        const message = JSON.parse(event.data);
        if (message.type === 'ready') setHello(message);
      };
      socket.onclose = () => {
        if (stopped) return;
        setStatus(navigator.onLine ? 'reconnecting' : 'offline');
        timer = setTimeout(connect, Math.min(1000 * 2 ** attempt++, 10000));
      };
    }

    connect();
    return () => {
      stopped = true;
      clearTimeout(timer);
      socket.close();
    };
  }, [matchId]);

  return { status, hello };
}