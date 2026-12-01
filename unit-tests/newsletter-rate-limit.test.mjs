import test from 'node:test';
import assert from 'node:assert/strict';
import { createTestClock } from './helpers/clock.mjs';
import { createRateLimiter } from '../lib/newsletter/rate-limit.mjs';

test('blocks sixth attempt and resets at boundary', () => {
  const clock = createTestClock();
  const take = createRateLimiter({ now: clock.now });
  for (let i = 0; i < 5; i++) assert.equal(take().allowed, true);
  assert.deepEqual(take(), { allowed: false, retryAfter: 60 });
  clock.advance(59_001);
  assert.deepEqual(take(), { allowed: false, retryAfter: 1 });
  clock.advance(999);
  assert.equal(take().allowed, true);
});
