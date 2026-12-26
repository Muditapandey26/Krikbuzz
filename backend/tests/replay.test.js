import test from 'node:test';
import assert from 'node:assert/strict';
import { createFeed } from '../src/websocket/replay.js';

test('gap is filled from the database, in order, without duplicates', async () => {
  const rows = [{ seq: 1 }, { seq: 2 }, { seq: 3 }];
  const sent = [];
  const feed = createFeed({
    since: 0,
    fetchSince: async (after) => rows.filter((b) => b.seq > after),
    send: (b) => sent.push(b.seq),
  });
  await feed.push(rows[2]);
  await feed.push(rows[1]);
  assert.deepEqual(sent, [1, 2, 3]);
});