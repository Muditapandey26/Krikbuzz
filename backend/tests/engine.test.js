import test from 'node:test';
import assert from 'node:assert/strict';
import { createMatch, applyDelivery, nextDelivery } from '../src/simulator/engine.js';

const play = (outcomes) => outcomes.reduce((s, o) => applyDelivery(s, o).state, createMatch());
const dot = { type: 'runs', runs: 0 };
const bowled = { type: 'wicket', kind: 'bowled', who: 'striker' };

test('wide adds a run but not a legal ball', () => {
  const inn = play([{ type: 'wide' }]).scores[0];
  assert.deepEqual([inn.runs, inn.legalBalls, inn.batters[0].balls], [1, 0, 0]);
});

test('strike changes on a single and at over end', () => {
  assert.equal(play([{ type: 'runs', runs: 1 }]).scores[0].striker, 1);
  assert.equal(play(Array(6).fill(dot)).scores[0].striker, 1);
});

test('free hit survives a wide and blocks bowled', () => {
  const inn = play([{ type: 'no_ball', runs: 0 }, { type: 'wide' }, bowled]).scores[0];
  assert.equal(inn.wickets, 0);
});

test('byes are not charged to the bowler', () => {
  const inn = play([{ type: 'bye', runs: 1 }]).scores[0];
  assert.equal(inn.runs, 1);
  assert.equal(Object.values(inn.bowlers)[0].runs, 0);
});

test('1000 full matches stay consistent', () => {
  for (let i = 0; i < 1000; i++) {
    let state = createMatch({ startSeq: 50 });
    const balls = [];
    while (state.status === 'live') {
      const next = nextDelivery(state);
      state = next.state;
      balls.push(next.ball);
    }
    balls.forEach((b, n) => assert.equal(b.seq, 51 + n));
    state.scores.forEach((inn, n) => {
      const mine = balls.filter((b) => b.innings === n + 1);
      assert.equal(inn.runs, mine.reduce((sum, b) => sum + b.runs, 0));
      assert.equal(inn.legalBalls, mine.filter((b) => b.is_legal).length);
      assert.ok(inn.legalBalls <= 120 && inn.wickets <= 10);
    });
    assert.ok(state.result);
  }
});