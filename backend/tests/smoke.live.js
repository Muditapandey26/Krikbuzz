import test from 'node:test';
import assert from 'node:assert/strict';

const { BASE_URL, ADMIN_EMAIL, ADMIN_PASSWORD, SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } = process.env;
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function call(path, body, token) {
  const res = await fetch(BASE_URL + path, {
    method: body ? 'POST' : 'GET',
    headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
    body: body && JSON.stringify(body),
  });
  return { status: res.status, body: await res.json().catch(() => ({})) };
}

const newFan = async () => (await call('/api/auth/signup', {
  email: `fan${Date.now()}${Math.floor(Math.random() * 1000)}@example.com`, password: 'test-pass-123', name: 'Test Fan',
})).body;

function listen(since, seen) {
  const ws = new WebSocket(`${BASE_URL.replace(/^http/, 'ws')}/ws?matchId=demo&since=${since}`);
  ws.onmessage = ({ data }) => {
    const msg = JSON.parse(data);
    if (msg.type === 'ball') seen.push(msg.seq);
  };
  return ws;
}

test('API contract, security and replay', { timeout: 90000 }, async () => {
  assert.deepEqual((await call('/api/health')).body, { status: 'ok' });
  const existing = (await call('/api/matches')).body.matches.find((m) => m.id === 'demo');
  assert.ok(!existing || existing.status === 'completed', 'End the current match first');

  const fan = await newFan();
  assert.equal(fan.user.role, 'fan');
  const sim = '/api/matches/demo/simulate';
  assert.equal((await call(sim, { action: 'start' })).status, 401);
  assert.equal((await call(sim, { action: 'start' }, fan.token)).status, 403);

  for (const path of ['profiles?select=*', 'balls?select=*']) {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, { headers: { apikey: SUPABASE_PUBLISHABLE_KEY } });
    assert.ok(!res.ok, `${path} is readable with the public key`);
  }

  const admin = (await call('/api/auth/login', { email: ADMIN_EMAIL, password: ADMIN_PASSWORD })).body.token;
  const { sessionId, seq } = (await call(sim, { action: 'start' }, admin)).body;

  try {
    const pick = { innings: 1, over: 0, bucket: '6-10' };
    assert.equal((await call('/api/matches/demo/predictions', pick, fan.token)).status, 201);
    assert.equal((await call('/api/matches/demo/predictions', pick, fan.token)).status, 409);

    const live = [];
    const ws = listen(seq, live);
    await sleep(3000);
    const tick = (expectedSeq) => call(sim, { action: 'tick', sessionId, expectedSeq }, admin);
    assert.equal((await tick(seq)).status, 200);
    assert.equal((await tick(seq)).status, 409);
    await sleep(2500);
    ws.close();
    assert.equal((await tick(seq + 1)).status, 200); // missed while disconnected
    const replayed = [];
    const again = listen(seq + 1, replayed);
    await sleep(3000);
    again.close();
    assert.deepEqual(live, [seq + 1]);
    assert.deepEqual(replayed, [seq + 2]);

    const rude = await newFan();
    const bad = await call('/api/matches/demo/chat', { text: 'You are a worthless idiot, I hate you' }, rude.token);
    assert.equal(bad.status, 422);
    const burst = await Promise.all(Array.from({ length: 6 }, () =>
      call('/api/matches/demo/chat', { text: 'Great shot!' }, fan.token)));
    assert.equal(burst.filter((r) => r.status === 429).length, 1);

    const answer = await call('/api/matches/demo/ask', { question: 'Who won the toss?' }, fan.token);
    assert.match(answer.body.answer, /doesn’t tell|can’t answer/);
  } finally {
    await call(sim, { action: 'end', sessionId }, admin);
  }
  assert.deepEqual((await call(`/api/matches/demo/balls?since=0`)).body.balls, []);
});