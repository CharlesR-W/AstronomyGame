import test from 'node:test';
import assert from 'node:assert/strict';
import { isDeepStrictEqual } from 'node:util';
import { lightsAt } from '../src/world/observe.js';
import {
  takeRecord, takeMeans, concat, frameAngles, inFrame, makeCanon, wander, wrap, pace,
} from '../src/game/data.js';

const ids = lightsAt(0).slice(0, 2).map(light => light.id);
const options = { ids, from: 0, to: 1, perTurn: 4, sigma: 0.01, salt: 123 };

function hasShape(rec, n) {
  return rec.t.length === n && isDeepStrictEqual(rec.ids, ids)
    && ids.every(id => rec.raw[id].length === n && rec.inten[id].length === n);
}

test('records and binned means repeat for a fixed salt and concatenate by epoch', () => {
  const a = takeRecord(options);
  const bins = { ids, from: 2, bins: 3, per: 4, sigma: 0.01, salt: 123 };
  const b = takeMeans(bins);
  // Compare as booleans so even a failed test keeps observations private.
  assert.ok(isDeepStrictEqual(a, takeRecord(options)));
  assert.ok(isDeepStrictEqual(b, takeMeans(bins)));
  assert.ok(hasShape(a, 5) && hasShape(b, 3) && hasShape(concat(a, b), 8));
});

test('sparse epochs mask both channels while the pinned track stays at zero', () => {
  const [pin, other] = ids;
  const rec = takeRecord({ ...options, sparse: { [other]: k => k % 2 === 0 } });
  for (const channel of [rec.raw, rec.inten]) {
    assert.ok(channel[other].every((v, k) => Number.isNaN(v) === (k % 2 === 1)));
  }
  const [track] = inFrame(rec, { kind: 'pin', id: pin }, [pin]);
  assert.ok(track.y.every(v => v === 0) && wander(track) === 0);
  const canon = makeCanon(rec, ids, pin);
  assert.ok(ids.every(id => Object.hasOwn(canon.places, id)));
  assert.ok(frameAngles(rec, canon).length === rec.t.length);
});

test('wrap maps repeated turns into the principal interval', () => {
  for (const x of [-17, -Math.PI, 0, Math.PI, 42]) {
    const y = wrap(x);
    assert.ok(y >= -Math.PI && y < Math.PI && Math.abs(Math.sin(y) - Math.sin(x)) < 1e-12);
  }
});

test('pace reads the mean time once round from a track, with its sense', () => {
  const t = Array.from({ length: 60 }, (_, i) => i + 0.5);
  const fwd = { t, y: t.map((x) => wrap(0.4 + (2 * Math.PI * x) / 26 + 0.05 * Math.sin(x))) };
  const back = { t, y: t.map((x) => wrap(1 - (2 * Math.PI * x) / 400)) };
  assert.ok(Math.abs(pace(fwd) - 26) < 0.2);
  assert.ok(Math.abs(pace(back) + 400) < 1);
  assert.equal(pace({ t: [0, 1], y: [0, 1] }), null);
});
