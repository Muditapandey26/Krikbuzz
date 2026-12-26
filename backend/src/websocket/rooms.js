
import { db } from '../config/supabase.js';

const rooms = new Map();

function openRoom(matchId) {
  const listeners = new Set();
  const channel = db().channel(`match:${matchId}`, {
    config: { private: true },
  });

  const room = { listeners, channel };

  room.ready = new Promise((resolve, reject) => {
    channel
      .on('broadcast', { event: 'ball' }, ({ payload }) =>
        listeners.forEach((l) => l.onBall(payload)),
      )
      .on('broadcast', { event: 'chat' }, ({ payload }) =>
        listeners.forEach((l) => l.onChat(payload)),
      )
      .on('broadcast', { event: 'ended' }, () =>
        listeners.forEach((l) => l.onEnded()),
      )
      .subscribe((status, error) => {
        console.log(`Realtime ${matchId}: ${status}`, error?.message ?? '');

        if (status === 'SUBSCRIBED') {
          resolve();
          listeners.forEach((l) => l.onResync());
        } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
          reject(new Error(status));
        }
      });
  });

  room.ready.catch(() => {});

  // Check whether the match still exists.
  room.timer = setInterval(async () => {
    try {
      const { data, error } = await db()
        .from('matches')
        .select('last_seq')
        .eq('id', matchId)
        .maybeSingle();

      if (error) throw error;

      if (data) {
        listeners.forEach((l) => l.onLatest(data.last_seq));
      } else {
        listeners.forEach((l) => l.onEnded());
      }
    } catch (error) {
      console.error('Room status check failed:', error.message);
    }
  }, 10000);

  rooms.set(matchId, room);
  return room;
}

export function join(matchId, listener) {
  const room = rooms.get(matchId) ?? openRoom(matchId);

  room.listeners.add(listener);

  return {
    ready: room.ready,

    leave() {
      room.listeners.delete(listener);

      if (room.listeners.size || rooms.get(matchId) !== room) return;

      clearInterval(room.timer);
      db().removeChannel(room.channel);
      rooms.delete(matchId);
    },
  };
}
