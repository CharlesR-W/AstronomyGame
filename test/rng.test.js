import test from 'node:test';
import assert from 'node:assert/strict';
import { gaussHash, hash32, mulberry32, strHash } from '../src/world/rng.js';

test('seeded streams repeat and hashed noise is independent of query order', () => {
  const stream = seed => Array.from({ length: 8 }, mulberry32(strHash(seed)));
  assert.deepEqual(stream('alpha'), stream('alpha'));
  assert.notDeepEqual(stream('alpha'), stream('beta'));
  const noise = i => gaussHash(hash32(42), 3, i, 7);
  assert.deepEqual([1, 2, 3].map(noise), [3, 2, 1].map(noise).reverse());
});

test('hashed Gaussian samples have roughly standard normal moments and tails', () => {
  const n = 10000;
  let sum = 0, squares = 0, tails = 0;
  for (let i = 0; i < n; i++) {
    const x = gaussHash(17, i, 2, 9);
    sum += x;
    squares += x * x;
    if (Math.abs(x) > 2) tails++;
  }
  assert.ok(Math.abs(sum / n) < 0.05);
  assert.ok(Math.abs(squares / n - 1) < 0.08);
  assert.ok(Math.abs(tails / n - 0.0455) < 0.012);
});
