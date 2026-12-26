
import { useEffect, useState } from 'react';
import { load, save, remove } from '../lib/offlineCache.js';

const EMPTY = { id: null, balls: [], savedAt: null };

export function useMatchSocket(matchId) {
  const [status, setStatus] = useState(
    navigator.onLine ? 'reconnecting' : 'offline'
  );

  const [game, setGame] = useState(
    () => load(`game:${matchId}`) ?? EMPTY
  );

  const [chat, setChat] = useState([]);
  const [ended, setEnded] = useState(0);

  useEffect(() => {
    const key = `game:${matchId}`;
    let current = load(key) ?? EMPTY;
    let socket;
    let timer;
    let attempt = 0;
    let stopped = false;
    let matchEnded = false;

    function update(next) {
      current = next;
      setGame(next);

      if (next.balls.length) save(key, next);
      else remove(key);
    }

    function onMessage({ data }) {
      const msg = JSON.parse(data);
      const last = current.balls.at(-1)?.seq ?? 0;

      if (msg.type === 'chat') {
        setChat((list) => [...list.slice(-99), msg]);
        return;
      }

      if (msg.type === 'game') {
        const id = msg.gameId ?? null;
        const stale = current.id
          ? id !== current.id
          : current.balls.length > 0;

        if (stale) {
          update(EMPTY);
          setChat([]);
          setEnded((n) => n + 1);
        } else {
          update({ ...current, id, savedAt: Date.now() });
        }

        return;
      }

      if (msg.type === 'ended') {
        matchEnded = true;
        setStatus('ended');
        update(EMPTY);
        setChat([]);
        setEnded((n) => n + 1);
        socket.close();
        return;
      }

      if (msg.type !== 'ball' || msg.seq <= last) return;

      if (last && msg.seq > last + 1) {
        socket.close();
        return;
      }

      const at = msg.created_at
        ? Date.parse(msg.created_at)
        : Date.now();

      update({
        ...current,
        balls: [...current.balls, { ...msg, at }],
        savedAt: Date.now(),
      });
    }

    function connect() {
      if (stopped || matchEnded) return;

      const since = current.balls.at(-1)?.seq ?? 0;

      socket = new WebSocket(
        `${import.meta.env.VITE_WS_URL}/ws?matchId=${matchId}&since=${since}`
      );

      socket.onopen = () => {
        attempt = 0;
        setStatus('connected');
      };

      socket.onmessage = onMessage;

      socket.onclose = () => {
        if (stopped || matchEnded) return;

        setStatus(
          navigator.onLine ? 'reconnecting' : 'offline'
        );

        timer = setTimeout(
          connect,
          Math.min(1000 * 2 ** attempt++, 10000)
        );
      };
    }

    const goOffline = () => {
      setStatus('offline');
      socket?.close();
    };

    const goOnline = () => {
      if (matchEnded) return;

      attempt = 0;

      if (!socket || socket.readyState === WebSocket.CLOSED) {
        clearTimeout(timer);
        connect();
      }
    };

    window.addEventListener('offline', goOffline);
    window.addEventListener('online', goOnline);

    connect();

    return () => {
      stopped = true;
      clearTimeout(timer);
      socket?.close();

      window.removeEventListener('offline', goOffline);
      window.removeEventListener('online', goOnline);
    };
  }, [matchId]);

  return {
    status,
    balls: game.balls,
    chat,
    ended,
    savedAt: game.savedAt,
  };
}
