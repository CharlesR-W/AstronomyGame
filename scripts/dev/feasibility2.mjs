// SEALED design tool for chapter II's wager.  Output spoils the game.
import { lightsAt } from '../../src/world/observe.js';
import { takeRecord, takeMeans, inFrame, makeCanon, wander, wrap, DEG } from '../../src/game/data.js';
import { emptyMachine, addWheel, addSpoke, hang, placeEye, economy, clone } from '../../src/machine/model.js';
import { trueUp, misfit } from '../../src/machine/fit.js';

const d = (r) => (r / DEG).toFixed(2);
const ids0 = lightsAt(0).map((l) => l.id);
const movers = ['hearth', 'rook', 'tansy', 'brine', 'moth'];
const fixed = ids0.filter((id) => !movers.includes(id));
const ids = ids0.filter((id) => id !== 'hearth');
const canon = makeCanon(takeRecord({ ids: ids0, from: 0, to: 40, perTurn: 12, sigma: 0.25 * DEG, salt: 1 }), fixed, 'cairn');
const FROM = 200, BINS = 90, SEASON = 60;
const full = takeMeans({ ids, from: FROM, bins: BINS, sigma: 0.25 * DEG, salt: 2 });
const seas = takeMeans({ ids, from: FROM + BINS, bins: SEASON, sigma: 0.25 * DEG, salt: 2 });
const trF = inFrame(full, canon), trS = inFrame(seas, canon);
const T = (tr, id) => tr.find((t) => t.id === id);
console.log('wander', movers.slice(1).map((id) => `${id}:${d(wander(T(trF, id)))}`).join(' '));
const rook = T(trF, 'rook'), moth = T(trF, 'moth');
console.log('rook bearing by turn', Array.from(rook.y).slice(0, 30).map((v) => (v / DEG).toFixed(0)).join(' '));
console.log('moth bearing by turn', Array.from(moth.y).filter((_, k) => k % 3 === 0).map((v) => (v / DEG).toFixed(1)).join(' '));

function mask(tracks, centre, half) {
  return tracks.map((tr) => {
    if (tr.id !== 'moth') return tr;
    const y = Float64Array.from(tr.y, (v, k) => (Math.abs(wrap(rook.y[k] - centre)) < half ? v : NaN));
    return { ...tr, y };
  });
}
const tref = FROM + BINS / 2, kref = BINS / 2;
function us(tr, mothInit) {
  const m = emptyMachine(tref);
  const w = addWheel(m, 'origin', 26, 3, T(tr, 'rook').y[kref] + Math.PI);
  placeEye(m, w.spoke.id);
  const rk = addSpoke(m, w.wheel.id, 4, Math.PI); hang(m, rk.id, 'rook'); m.locks[`${rk.id}.r`] = true;
  const tz = addWheel(m, 'origin', 400, 31, T(tr, 'tansy').y[kref]); hang(m, tz.spoke.id, 'tansy');
  const br = addWheel(m, 'origin', 3000, 105, T(tr, 'brine').y[kref]); hang(m, br.spoke.id, 'brine');
  trueUp(m, tr.filter((t) => t.id !== 'moth'));
  if (mothInit) {
    const seen = T(tr, 'moth'); let a = 0, n = 0; for (const v of seen.y) if (!Number.isNaN(v)) { a += v; n++; }
    const mo = addWheel(m, 'origin', mothInit.P, mothInit.r, a / n); hang(m, mo.spoke.id, 'moth');
    for (const k of Object.keys(m.locks)) delete m.locks[k];
    m.locks[`${rk.id}.r`] = true;
    // freeze everything but Moth's wheel, as a player would
    const f = trueUp(m, tr);
    return { m, f, mo };
  }
  return { m };
}
{
  const { m } = us(trF, null);
  console.log('us (no moth): fit', d(misfit(m, trF).rms), 'eye wheel P', m.wheels[1].period.toFixed(3), 'arm', m.spokes[0].r.toFixed(3));
  // all of moth seen: what is it?
  for (const init of [{ P: 2000, r: 60 }, { P: -2000, r: 60 }, { P: 500, r: 30 }, { P: 5000, r: 150 }]) {
    const { m: m2, f, mo } = us(trF, init);
    console.log('  full moth', JSON.stringify(init), '-> r', mo.spoke.r.toFixed(1), 'P', mo.wheel.period.toFixed(0), 'fit', d(f.per.moth), 'forecast', d(misfit(m2, trS).per.moth));
  }
}
const cut = (tr, n) => tr.map((t) => ({ ...t, t: t.t.slice(0, n), y: t.y.slice(0, n), inten: t.inten.slice(0, n) }));
for (const H of [26, 39]) for (const half of [12, 21]) for (const centreDeg of [-180, -135, -90, -45, 0, 45, 90, 135]) {
  const tr = mask(trF, centreDeg * DEG, half * DEG), S = cut(trS, H);
  const n = Array.from(T(tr, 'moth').y).filter((v) => !Number.isNaN(v)).length;
  const out = [];
  for (const init of [{ P: 2000, r: 60 }, { P: 800, r: 150 }]) {
    const { m, f, mo } = us(tr, init);
    out.push(`r${mo.spoke.r.toFixed(0)} P${mo.wheel.period.toFixed(0)} fit${d(f.per.moth)} fc${d(misfit(m, S).per.moth)}`);
  }
  const r = emptyMachine(tref);
  const seen = T(tr, 'moth'); let a = 0, c = 0; for (const v of seen.y) if (!Number.isNaN(v)) { a += v; c++; }
  const mo = addWheel(r, 'origin', 3000, 60, a / c); hang(r, mo.spoke.id, 'moth'); r.locks[`${mo.spoke.id}.r`] = true;
  const rf = trueUp(r, tr);
  console.log(`H ${H} half ${half} centre ${centreDeg} n=${n} | us: ${out.join(' ; ')} | drift-only fit ${d(rf.per.moth)} fc ${d(misfit(r, S).per.moth)}`);
}
