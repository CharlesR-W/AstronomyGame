import test from 'node:test';
import assert from 'node:assert/strict';
import { emptyMachine, addPost, addWheel, hang, placeEye, compile } from '../src/machine/model.js';
import { residuals, misfit, trueUp } from '../src/machine/fit.js';

test('residuals wrap across the cut and omit gaps and unmodelled lights', () => {
  const m = emptyMachine();
  hang(m, addPost(m, 1, Math.PI - 0.1).id, 'A');
  const tracks = [
    { id: 'A', t: [0, 1, 2], y: [-Math.PI + 0.1, NaN, Math.PI - 0.3] },
    { id: 'B', t: [0], y: [1] },
  ];
  const out = [];
  assert.equal(residuals(m, tracks, out), 2);
  assert.ok(Math.abs(out[0] - 0.2) < 1e-12 && Math.abs(out[1] + 0.2) < 1e-12);
  const fit = misfit(m, tracks);
  assert.equal(fit.n, 2);
  assert.ok(Math.abs(fit.rms - 0.2) < 1e-12 && fit.per.A === fit.rms);
});

test('trueUp recovers a noisy orbit with a locked pivot', () => {
  const m = emptyMachine();
  // Fix the length scale since bearings alone cannot determine it.
  const post = addPost(m, 3, 0.1);
  m.locks[post.id + '.r'] = true;
  m.locks[post.id + '.angle'] = true;
  const { wheel, spoke } = addWheel(m, post.id, -8, 1, 0.4);
  hang(m, spoke.id, 'A');
  const view = compile(m);
  const t = Array.from({ length: 96 }, (_, i) => i / 4);
  const y = t.map((time, i) => view.bearing('A', time) + 0.001 * Math.sin(7 * i));
  wheel.period = -8.15;
  wheel.phase = 0.35;
  spoke.r = 1.12;
  const result = trueUp(m, [{ id: 'A', t, y }]);
  assert.ok(result.ok && result.rms < 0.001 && result.rms < result.before / 10);
  assert.ok(Math.abs(wheel.period + 8) < 0.005);
  assert.ok(Math.abs(wheel.phase - 0.4) < 0.005);
  assert.ok(Math.abs(spoke.r - 1) < 0.005);
  assert.deepEqual([post.r, post.angle], [3, 0.1]);
});

test('trueUp counts only observed readings against the free parameters', () => {
  const m = emptyMachine();
  hang(m, addPost(m, 1, 0).id, 'A');
  const result = trueUp(m, [{ id: 'A', t: [0, 1], y: [1, NaN] }]);
  assert.deepEqual([result.ok, result.reason], [false, 'too few readings']);
});

test('trueUp treats the eye\'s arm as the unit of length when the eye rides', () => {
  const build = (rEye, rFar, period, phase) => {
    const m = emptyMachine();
    const quick = addWheel(m, 'origin', 9, rEye, 0.3);
    placeEye(m, quick.spoke.id);
    const slow = addWheel(m, 'origin', period, rFar, phase);
    hang(m, slow.spoke.id, 'A');
    return { m, quick, slow };
  };
  const truth = build(1, 12, 140, 1.1);
  const view = compile(truth.m);
  const t = Array.from({ length: 80 }, (_, i) => i * 0.5);
  const tracks = [{ id: 'A', t, y: t.map((time) => view.bearing('A', time)) }];
  const guess = build(2, 15, 150, 1.0);
  const result = trueUp(guess.m, tracks);
  assert.ok(result.ok && result.rms < 1e-4);
  assert.equal(guess.quick.spoke.r, 2);                       // the unit is not touched
  assert.ok(Math.abs(guess.slow.spoke.r / 2 - 12) < 0.05);     // the ratio is what the sky fixes
});
