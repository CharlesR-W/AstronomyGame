// SEALED design tool for chapter III (the glass).  Output spoils the game.
import { lightsAt } from '../../src/world/observe.js';
import { takeRecord, takeMeans, inFrame, makeCanon, wrap, DEG } from '../../src/game/data.js';
import { emptyMachine, addWheel, addSpoke, hang, placeEye, spokeOf, clone } from '../../src/machine/model.js';
import { trueUp, misfit, residuals } from '../../src/machine/fit.js';

const d = (r) => (r / DEG).toFixed(3);
const ids0 = lightsAt(0).map((l) => l.id);
const movers = ['hearth', 'rook', 'tansy', 'brine', 'moth'];
const fixed = ids0.filter((id) => !movers.includes(id));
const canon = makeCanon(takeRecord({ ids: ids0, from: 0, to: 40, perTurn: 12, sigma: 0.25 * DEG, salt: 1 }), fixed, 'cairn');
const T = (tr, id) => tr.find((t) => t.id === id);

// chapter II machine from the mean log
const means = inFrame(takeMeans({ ids: ['rook', 'tansy', 'brine'], from: 200, bins: 135, sigma: 0.25 * DEG, salt: 2 }), canon);
const tref = 345;
function two() {
  const k = means[0].t.length - 1;
  const m = emptyMachine(tref);
  const w = addWheel(m, 'origin', 26, 1, T(means, 'rook').y[k] + Math.PI + 2 * Math.PI * (tref - means[0].t[k]) / 26);
  placeEye(m, w.spoke.id);
  const rk = addSpoke(m, w.wheel.id, 1, Math.PI); hang(m, rk.id, 'rook');
  const tz = addWheel(m, 'origin', 428, 10.2, T(means, 'tansy').y[k]); hang(m, tz.spoke.id, 'tansy');
  const br = addWheel(m, 'origin', 2800, 37, T(means, 'brine').y[k]); hang(m, br.spoke.id, 'brine');
  const f = trueUp(m, means);
  return { m, f, w, rk, tz, br };
}
const base = two();
console.log('II machine on 135 mean turns:', Object.entries(base.f.per).map(([k, v]) => `${k} ${d(v)}`).join('  '), ' lengths', base.m.spokes.map((s) => s.r.toFixed(2)).join(','));

for (const [N, SG, PER] of [[30, 0.03, 12], [30, 0.03, 24], [12, 0.03, 24], [30, 0.01, 12]]) {
  const FROM = 335;
  const glass = inFrame(takeRecord({ ids: ['hearth', 'rook', 'tansy', 'brine'], from: FROM, to: FROM + N, perTurn: PER, sigma: SG * DEG, salt: 3 }), canon);
  const season = inFrame(takeRecord({ ids: ['hearth', 'rook', 'tansy', 'brine'], from: FROM + N, to: FROM + N + 15, perTurn: PER, sigma: SG * DEG, salt: 3 }), canon);
  console.log(`\n== glass: ${N} turns, ${PER} per turn, sigma ${SG} deg`);
  // A: the chapter II machine carried over as it stands, Hearth on a wheel about the eye
  const A = clone(base.m);
  const eyeSpoke = A.eye;
  const kH = 0, hy = T(glass, 'hearth');
  const hw = addWheel(A, eyeSpoke, 1, 1, hy.y[kH] - 2 * Math.PI * (hy.t[kH] - tref) / 1); hang(A, hw.spoke.id, 'hearth');
  // the eye must be on the tip the hearth wheel pivots on: it is (eyeSpoke)
  const fa0 = misfit(A, glass);
  console.log('A as inherited:', Object.entries(fa0.per).map(([k, v]) => `${k} ${d(v)}`).join('  '));
  const fa = trueUp(A, glass);
  console.log('A trued      :', Object.entries(fa.per).map(([k, v]) => `${k} ${d(v)}`).join('  '), ' hearth P', hw.wheel.period.toFixed(4), ' forecast', Object.entries(misfit(A, season).per).map(([k, v]) => `${k} ${d(v)}`).join('  '));
  // amplitude and phase of the once-per-round term left in each light
  const P = hw.wheel.period;
  for (const tr of glass) {
    const buf = []; residuals(A, [tr], buf);
    let c = 0, s = 0, n = 0;
    tr.t.forEach((t, i) => { const r = buf[i]; if (r === undefined) return; c += r * Math.cos(2 * Math.PI * t / P); s += r * Math.sin(2 * Math.PI * t / P); n++; });
    console.log(`   left over in ${tr.id}: once-per-round amplitude ${d(2 * Math.hypot(c, s) / n)} phase ${(Math.atan2(s, c) / DEG).toFixed(0)}`);
  }
  // B: the eye and Hearth on one small wheel that rides where the eye was
  const B = clone(base.m);
  const old = B.eye;
  B.eye = 'origin';
  const sw = addWheel(B, old, P, 0.4, hy.y[kH] - 2 * Math.PI * (hy.t[kH] - tref) / P); hang(B, sw.spoke.id, 'hearth');
  const es = addSpoke(B, sw.wheel.id, 0.4, Math.PI); placeEye(B, es.id);
  for (const start of [0.05, 0.4]) {
    const Bc = clone(B); spokeOf(Bc, es.id).r = start; spokeOf(Bc, sw.spoke.id).r = 1 - start;
    const fb = trueUp(Bc, glass); trueUp(Bc, glass);
    const fb2 = misfit(Bc, glass);
    console.log(`B (eye arm from ${start}):`, Object.entries(fb2.per).map(([k, v]) => `${k} ${d(v)}`).join('  '), ' lengths', Bc.spokes.map((s) => `${s.carries || (Bc.eye === s.id ? 'EYE' : '-')}:${s.r.toFixed(3)}`).join(' '), ' forecast', Object.entries(misfit(Bc, season).per).map(([k, v]) => `${k} ${d(v)}`).join('  '));
  }
  // the wager: B built without ever seeing Brine or Tansy through the glass, forecasting their nod
  {
    const Bc = clone(B);
    const near = glass.filter((t) => t.id === 'hearth' || t.id === 'rook');
    for (const s of Bc.spokes) if (s.carries === 'tansy' || s.carries === 'brine') { Bc.locks[`${s.id}.r`] = true; Bc.locks[`${s.id}.angle`] = true; }
    for (const w of Bc.wheels) if (w.period && Math.abs(w.period) > 100) { Bc.locks[`${w.id}.period`] = true; Bc.locks[`${w.id}.phase`] = true; }
    trueUp(Bc, near); trueUp(Bc, near);
    const far = glass.filter((t) => t.id === 'tansy' || t.id === 'brine');
    console.log('wager: B from Hearth and Rook only ->', Object.entries(misfit(Bc, far).per).map(([k, v]) => `${k} ${d(v)}`).join('  '), '| A (no nod) on the same:', Object.entries(misfit(A, far).per).map(([k, v]) => `${k} ${d(v)}`).join('  '), ' lengths', Bc.spokes.map((s) => `${s.carries || (Bc.eye === s.id ? 'EYE' : '-')}:${s.r.toFixed(3)}`).join(' '));
  }
}
