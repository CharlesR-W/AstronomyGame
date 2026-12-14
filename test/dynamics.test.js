import test from 'node:test';
import assert from 'node:assert/strict';
import { deriv, impulses, makeStepper, Trajectory } from '../src/world/dynamics.js';

const kern = r2 => 1 / (2 * Math.PI * r2);

test('an unequal pair turns through a quarter circle about its weighted centroid', () => {
  // Separation 2 and total strength 8π give angular speed 1 about (1.5, 0).
  const gamma = [2 * Math.PI, 6 * Math.PI];
  const x = [0, 0, 2, 0];
  assert.deepEqual(deriv(x, gamma, kern, Array(4)), [0, -1.5, 0, 0.5]);
  const step = makeStepper(gamma, kern);
  for (let i = 0; i < 100; i++) step(x, Math.PI / 200);
  const expected = [1.5, -1.5, 1.5, 0.5];
  assert.ok(x.every((v, i) => Math.abs(v - expected[i]) < 1e-8));
});

test('three bodies conserve first and second moments', () => {
  const x = [0, 0, 2, 0, 0, 1];
  const gamma = [1, 2, 3];
  const start = impulses(x, gamma);
  assert.deepEqual(start, { px: 4, py: 3, l: 11, g: 6 });
  const step = makeStepper(gamma, kern);
  for (let i = 0; i < 5000; i++) step(x, 0.01);
  const end = impulses(x, gamma);
  for (const key of ['px', 'py', 'l']) assert.ok(Math.abs(end[key] - start[key]) < 1e-8, key);
});

test('out-of-order trajectory queries agree with direct stepping across checkpoints', () => {
  const x0 = Float64Array.of(0, 1, 2, 3);
  const gamma = [1, 2];
  const dt = 0.1;
  const path = new Trajectory({ x0, gamma, kern, dt, checkpointEvery: 5 });
  const step = makeStepper(gamma, kern);
  const states = [x0];
  while (states.length <= 21) {
    const next = states.at(-1).slice();
    step(next, dt);
    states.push(next);
  }
  for (const k of [17, 5, 2, 17, 0, 21]) assert.deepEqual(path.at(k), states[k]);
  assert.throws(() => path.at(-1), /forward only/);
});
