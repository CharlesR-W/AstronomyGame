import test from 'node:test';
import assert from 'node:assert/strict';
import {
  emptyMachine, addPost, addWheel, addSpoke, hang, placeEye, removeSpoke,
  removeWheel, compile, knobs, economy, clone,
} from '../src/machine/model.js';

function checkView(m, t, bearing, distance) {
  const view = compile(m);
  assert.ok(Math.abs(view.bearing('A', t) - bearing) < 1e-12);
  assert.ok(Math.abs(view.distance('A', t) - distance) < 1e-12);
}

test('a post seen from the origin and from a moving eye', () => {
  const m = emptyMachine();
  hang(m, addPost(m, 3, 0).id, 'A');
  checkView(m, 1, 0, 3);
  placeEye(m, addWheel(m, 'origin', 4, 4, 0).spoke.id);
  checkView(m, 1, Math.atan2(-4, 3), 5);
});

test('moving a light to a nested wheel adds displacements and clears its old spoke', () => {
  const m = emptyMachine(10);
  const parent = addWheel(m, 'origin', 4, 3, 0);
  hang(m, parent.spoke.id, 'A');
  checkView(m, 11, Math.PI / 2, 3);
  const child = addWheel(m, parent.spoke.id, -4, 4, Math.PI / 2);
  hang(m, child.spoke.id, 'A');
  assert.equal(parent.spoke.carries, null);
  checkView(m, 11, Math.atan2(3, 4), 5);
});

test('only the lead spoke of a turning wheel omits its angle knob', () => {
  const m = emptyMachine();
  const post = addPost(m, 1, 0);
  const { wheel, spoke } = addWheel(m, post.id, 4, 1, 0);
  const extra = addSpoke(m, wheel.id, 2, 1);
  assert.deepEqual(economy(m), { wheels: 1, spokes: 3, numbers: 7 });
  assert.deepEqual(new Set(knobs(m).map(k => k.key)), new Set([
    post.id + '.r', post.id + '.angle', wheel.id + '.period', wheel.id + '.phase',
    spoke.id + '.r', extra.id + '.r', extra.id + '.angle',
  ]));
});

test('removing a wheel or its last spoke removes descendants and resets the eye', () => {
  const m = emptyMachine();
  const parent = addWheel(m, 'origin', 4, 3, 0);
  const child = addWheel(m, parent.spoke.id, 2, 1, 0);
  placeEye(m, child.spoke.id);
  const copy = clone(m);
  removeWheel(copy, parent.wheel.id);
  assert.equal(m.spokes.length, 2);
  removeSpoke(m, parent.spoke.id);
  for (const result of [m, copy]) {
    assert.deepEqual(economy(result), { wheels: 0, spokes: 0, numbers: 0 });
    assert.equal(result.eye, 'origin');
  }
});

// model.js:69 sets m.eye without clearing the light already on the spoke.
test('hanging the eye on an occupied spoke displaces the light like placeEye', () => {
  const m = emptyMachine();
  const post = addPost(m, 1, 0);
  hang(m, post.id, 'A');
  hang(m, post.id, 'eye');
  assert.deepEqual(compile(m).lights, []);
});
