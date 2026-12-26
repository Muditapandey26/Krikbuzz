import test from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { app } from '../src/app.js';

test('protected route needs a token', async () => {
  const res = await request(app).get('/api/auth/me');
  assert.equal(res.status, 401);
});

test('signup rejects bad input', async () => {
  const res = await request(app).post('/api/auth/signup').send({ email: 'x' });
  assert.equal(res.status, 400);
});