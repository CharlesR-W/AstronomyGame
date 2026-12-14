// SEALED design tool: can the intended machines be built, and how well do they do?  Output spoils the game.
import { lightsAt } from '../../src/world/observe.js';
import { takeRecord, takeMeans, inFrame, makeCanon, wander, DEG } from '../../src/game/data.js';
import { emptyMachine, addWheel, addSpoke, addPost, hang, placeEye, economy, clone } from '../../src/machine/model.js';
import { trueUp, misfit } from '../../src/machine/fit.js';

const d = (r) => (r / DEG).toFixed(3);
const ids0 = lightsAt(0).map((l) => l.id);
const fixed = ids0.filter((id) => !['hearth', 'rook', 'tansy', 'brine', 'moth'].includes(id));

// ---- chapter I ----
{
  const arc = takeRecord({ ids: ids0, from: 0, to: 40, perTurn: 12, sigma: 0.25 * DEG, salt: 1 });
  const frame = { kind: 'pin', id: 'ember' };
  const tr = inFrame(arc, frame);
  console.log('I. wander (deg rms) in pinned frame:', tr.map((t) => `${t.id}:${d(wander(t))}`).join(' '));
  const m = emptyMachine(20);
  const { spoke } = addWheel(m, 'origin', 1.0, 1, tr.find((t) => t.id === 'hearth').y[240]);
  hang(m, spoke.id, 'hearth');
  m.locks[`${spoke.id}.r`] = true;
  const rival = clone(m);
  console.log('I. canon rms', d(misfit(m, tr).rms));
  // a player would first bring the period near by hand
  for (const guess of [1.0, 1.004, 1.008, 1.012, 1.016, 1.02]) {
    const g = clone(m); g.wheels[1].period = guess;
    const f = trueUp(g, tr);
    console.log('   start', guess, '-> period', g.wheels[1].period.toFixed(5), 'rms', d(f.rms));
    if (guess === 1.012) Object.assign(m, g);
  }
  const season = inFrame(takeRecord({ ids: ids0, from: 40, to: 70, perTurn: 12, sigma: 0.25 * DEG, salt: 1 }), frame);
  console.log('I. forecast rms: player', d(misfit(m, season).rms), 'canon', d(misfit(rival, season).rms));
}

// ---- chapter II ----
const canonIds = fixed;
let canon;
{
  const arc0 = takeRecord({ ids: ids0, from: 0, to: 40, perTurn: 12, sigma: 0.25 * DEG, salt: 1 });
  canon = makeCanon(arc0, canonIds, 'ember');
  const arc = takeMeans({ ids: ids0, from: 200, bins: 90, sigma: 0.25 * DEG, salt: 2 });
  const tr = inFrame(arc, canon);
  console.log('II. wander:', tr.map((t) => `${t.id}:${d(wander(t))}`).join(' '));
  const T = (id) => tr.find((t) => t.id === id);
  // "it is us": eye on a wheel about an empty point, Rook opposite; Tansy on a slow wheel; Brine on a post
  const m = emptyMachine(245);
  const w = addWheel(m, 'origin', 26, 3, T('rook').y[45] + Math.PI);
  placeEye(m, w.spoke.id);
  const rk = addSpoke(m, w.wheel.id, 4, Math.PI); hang(m, rk.id, 'rook');
  const tz = addWheel(m, 'origin', 400, 31, T('tansy').y[45]); hang(m, tz.spoke.id, 'tansy');
  const br = addWheel(m, 'origin', 3000, 105, T('brine').y[45]); hang(m, br.spoke.id, 'brine');
  m.locks[`${rk.id}.r`] = true; // partner distance is not fixed by the sway
  console.log('II. us: before', d(misfit(m, tr).rms));
  let f = trueUp(m, tr);
  console.log('II. us: after', d(f.rms), JSON.stringify(Object.fromEntries(Object.entries(f.per).map(([k, v]) => [k, d(v)]))), economy(m));
  console.log('    wheel period', m.wheels[1].period.toFixed(3), 'eye arm', m.spokes[0].r.toFixed(3), 'tansy r', tz.spoke.r.toFixed(2), 'P', tz.wheel.period.toFixed(1), 'brine r', br.spoke.r.toFixed(1), 'P', br.wheel.period.toFixed(0));
  const season = inFrame(takeMeans({ ids: ids0, from: 290, bins: 60, sigma: 0.25 * DEG, salt: 2 }), canon);
  console.log('II. us forecast', JSON.stringify(Object.fromEntries(Object.entries(misfit(m, season).per).map(([k, v]) => [k, d(v)]))));
  // dancers: eye still; Rook on a wheel about us; Tansy and Brine each on a slow wheel plus a small wheel
  const r = emptyMachine(245);
  const rr = addWheel(r, 'origin', 26, 6.8, T('rook').y[45]); hang(r, rr.spoke.id, 'rook');
  const t1 = addWheel(r, 'origin', 400, 31, T('tansy').y[45]);
  const t2 = addWheel(r, t1.spoke.id, 26, 3, T('rook').y[45]); hang(r, t2.spoke.id, 'tansy');
  const b1 = addWheel(r, 'origin', 3000, 105, T('brine').y[45]);
  const b2 = addWheel(r, b1.spoke.id, 26, 3, T('rook').y[45]); hang(r, b2.spoke.id, 'brine');
  r.locks[`${rr.spoke.id}.r`] = true; r.locks[`${t1.spoke.id}.r`] = true; r.locks[`${b1.spoke.id}.r`] = true;
  f = trueUp(r, tr);
  console.log('II. dancers: after', d(f.rms), economy(r), 'periods', r.wheels.slice(1).map((x) => x.period.toFixed(2)).join(' '));
  console.log('II. dancers forecast', JSON.stringify(Object.fromEntries(Object.entries(misfit(r, season).per).map(([k, v]) => [k, d(v)]))));
}
