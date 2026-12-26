import test from 'node:test';
import assert from 'node:assert/strict';
import { isAllowed } from '../src/services/moderation.js';

test('rejects when the model says no', async () => {
  assert.equal(await isAllowed('x', async () => ({ text: '{"allowed":false}' })), false);
});

test('fails closed when Gemini is unavailable', async () => {
  await assert.rejects(isAllowed('x', async () => { throw new Error('quota'); }), { status: 503 });
});