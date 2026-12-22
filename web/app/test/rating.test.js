import { test } from 'node:test';
import assert from 'node:assert/strict';
import { RATING_DAYS, SwipeBack, shouldAsk } from '../rating.js';

const regular = { days: RATING_DAYS, asked: false };
const good = { back: true, loaded: true, failed: false };

test('asks a regular who is back on Today, when the weather loaded', () => {
  assert.equal(shouldAsk(regular, good), true);
  assert.equal(shouldAsk({ days: 40, asked: false }, good), true);
});

test('does not ask otherwise', () => {
  assert.equal(shouldAsk(null, good), false, 'in a browser');
  assert.equal(shouldAsk({ ...regular, days: RATING_DAYS - 1 }, good), false, 'too new');
  assert.equal(shouldAsk({ ...regular, asked: true }, good), false, 'already asked in this version');
  assert.equal(shouldAsk(regular, { ...good, back: false }), false, 'not back on Today');
  assert.equal(shouldAsk(regular, { ...good, loaded: false }), false, 'no weather');
  assert.equal(shouldAsk(regular, { ...good, failed: true }), false, 'an error in this launch');
});

test('swiping to Tomorrow and back counts once, after a rest on Today', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  let backs = 0;
  const swipe = new SwipeBack(() => backs++);
  const go = (...positions) => positions.forEach((p) => swipe.moved(p));

  go(0.3, 0);                 // started a swipe and let go
  t.mock.timers.tick(5000);
  assert.equal(backs, 0);

  go(0.5, 1);                 // on Tomorrow
  t.mock.timers.tick(5000);
  assert.equal(backs, 0);

  go(0.5, 0);
  t.mock.timers.tick(900);
  assert.equal(backs, 0);
  go(0.2);                    // off again before the rest is over
  t.mock.timers.tick(5000);
  assert.equal(backs, 0);

  go(0);
  t.mock.timers.tick(1000);
  assert.equal(backs, 1);
  go(0.3, 0);
  t.mock.timers.tick(5000);
  assert.equal(backs, 1);
});
