
import { randomUUID } from 'node:crypto';
import { WebSocketServer } from 'ws';
import { env } from '../config/env.js';
import { db } from '../config/supabase.js';
import { ballsSince } from '../services/match.js';
import { createFeed } from './replay.js';
import { join } from './rooms.js';

// Identifies which server instance a client reached
const instanceId = randomUUID().slice(0, 8);

function reject(socket, status, reason, url) {
  console.warn(`WebSocket rejected: ${reason} (${url})`);
  socket.end(`HTTP/1.1 ${status}\r\nConnection: close\r\n\r\n`);
}

export function attachWebSocket(server) {
  const wss = new WebSocketServer({
    noServer: true,
    maxPayload: 1024,
  });

  server.on('upgrade', (req, socket, head) => {
    const url = new URL(req.url, 'http://localhost');
    const origin = req.headers.origin;
    const matchId = url.searchParams.get('matchId');
    const since = Number(url.searchParams.get('since') ?? 0);

    if (url.pathname !== '/ws') {
      return reject(socket, '404 Not Found', 'wrong path', req.url);
    }

    if (origin && !env.clientOrigins.includes(origin)) {
      return reject(socket, '403 Forbidden', `origin ${origin}`, req.url);
    }

    if (!matchId || !Number.isInteger(since) || since < 0) {
      return reject(socket, '400 Bad Request', 'bad query', req.url);
    }

    wss.handleUpgrade(req, socket, head, (ws) => {
      wss.emit('connection', ws, { matchId, since });
    });
  });

  wss.on('connection', async (ws, { matchId, since }) => {
    ws.isAlive = true;

    ws.on('pong', () => {
      ws.isAlive = true;
    });

    ws.on('error', (error) => {
      console.error('WebSocket error:', error.message);
    });

    ws.send(JSON.stringify({
      type: 'ready',
      matchId,
      since,
      instanceId,
    }));

    const feed = createFeed({
      since,

      fetchSince: async (after) =>
        (await ballsSince(matchId, after)).balls,

      send: (ball) => {
        if (ws.readyState !== ws.OPEN) return;

        if (ws.bufferedAmount > 1_000_000) {
          return ws.terminate();
        }

        ws.send(JSON.stringify({
          ...ball,
          type: 'ball',
          matchId,
        }));
      },
    });

    const fail = (error) => {
      console.error('Feed error:', error.message);
      ws.close(1011);
    };

    const room = join(matchId, {
      onBall: (ball) => feed.push(ball).catch(fail),

      onResync: () => feed.sync().catch(fail),

      onLatest: (seq) => feed.catchUp(seq).catch(fail),

      onChat: (msg) =>
        ws.readyState === ws.OPEN &&
        ws.send(JSON.stringify({
          ...msg,
          type: 'chat',
        })),

      onEnded: () =>
        ws.readyState === ws.OPEN &&
        ws.send(JSON.stringify({
          type: 'ended',
          matchId,
        })),
    });

    ws.on('close', room.leave);

    try {
      await room.ready;

      // Identify the current game so clients can invalidate old cached data.
      const { data, error } = await db()
        .from('matches')
        .select('created_at')
        .eq('id', matchId)
        .maybeSingle();

      if (error) throw error;

      ws.send(JSON.stringify({
        type: 'game',
        matchId,
        gameId: data?.created_at ?? null,
      }));

      await feed.sync();
    } catch (error) {
      fail(error);
    }
  });

  // Heartbeat: drop connections that stop answering pings.
  setInterval(() => {
    for (const ws of wss.clients) {
      if (!ws.isAlive) {
        ws.terminate();
        continue;
      }

      ws.isAlive = false;
      ws.ping();
    }
  }, 25000).unref();
}
