// SEALED design tool for chapter III's wager.  Output spoils the game.
import { lightsAt } from '../../src/world/observe.js';
import { takeRecord, takeMeans, inFrame, makeCanon, DEG } from '../../src/game/data.js';
import { emptyMachine, addWheel, addSpoke, hang, placeEye, spokeOf, clone, economy } from '../../src/machine/model.js';
import { trueUp, misfit } from '../../src/machine/fit.js';
const d = (r) => (r / DEG).toFixed(3);
const pr = (o) => Object.entries(o).map(([k, v]) => `${k} ${d(v)}`).join('  ');
const ids0 = lightsAt(0).map((l) => l.id);
const movers = ['hearth', 'rook', 'tansy', 'brine', 'moth'];
const canon = makeCanon(takeRecord({ ids: ids0, from: 0, to: 40, perTurn: 12, sigma: 0.25 * DEG, salt: 1 }), ids0.filter((id) => !movers.includes(id)), 'cairn');
const T = (tr, id) => tr.find((t) => t.id === id);
const means = inFrame(takeMeans({ ids: ['rook', 'tansy', 'brine'], from: 200, bins: 135, sigma: 0.25 * DEG, salt: 2 }), canon);
const tref = 345;
const k = means[0].t.length - 1;
const base = emptyMachine(tref);
const w = addWheel(base, 'origin', 26, 1, T(means, 'rook').y[k] + Math.PI + 2 * Math.PI * (tref - means[0].t[k]) / 26);
placeEye(base, w.spoke.id);
const rk = addSpoke(base, w.wheel.id, 1, Math.PI); hang(base, rk.id, 'rook');
const tz = addWheel(base, 'origin', 428, 10.2, T(means, 'tansy').y[k]); hang(base, tz.spoke.id, 'tansy');
const br = addWheel(base, 'origin', 2800, 37, T(means, 'brine').y[k]); hang(base, br.spoke.id, 'brine');
trueUp(base, means);

for (const [N, SG, PER, S, hour] of [[30, 0.03, 12, 12, 0], [30, 0.03, 12, 12, 4], [30, 0.03, 12, 12, 8], [20, 0.03, 12, 10, 0], [30, 0.05, 12, 12, 0], [30, 0.03, 8, 12, 0]]) {
  const FROM = 335, all = ['hearth', 'rook', 'tansy', 'brine'];
  const sparse = { brine: (i) => i % PER === hour };
  const glass = inFrame(takeRecord({ ids: all, from: FROM, to: FROM + N, perTurn: PER, sigma: SG * DEG, salt: 3, sparse }), canon);
  const season = inFrame(takeRecord({ ids: all, from: FROM + N, to: FROM + N + S, perTurn: PER, sigma: SG * DEG, salt: 3 }), canon);
  const hy = T(glass, 'hearth');
  const ph = (P) => hy.y[0] - 2 * Math.PI * (hy.t[0] - tref) / P;
  // rival: the old machine, Hearth on a wheel about the eye, a nod wheel on Rook and on Tansy
  const R = clone(base);
  const hw = addWheel(R, R.eye, 1, 1, ph(1)); hang(R, hw.spoke.id, 'hearth');
  trueUp(R, glass);
  const P = R.wheels.find((x) => x.id === hw.wheel.id).period;
  const R0 = clone(R);
  for (const id of ['rook', 'tansy']) {
    const s = R.spokes.find((x) => x.carries === id); s.carries = null;
    const nw = addWheel(R, s.id, P, 0.2, ph(P) + Math.PI); hang(R, nw.spoke.id, id);
  }
  trueUp(R, glass); trueUp(R, glass);
  // player: eye and Hearth on one small wheel
  const B = clone(base); const old = B.eye; B.eye = 'origin';
  const sw = addWheel(B, old, P, 0.8, ph(P)); hang(B, sw.spoke.id, 'hearth');
  const es = addSpoke(B, sw.wheel.id, 0.2, Math.PI); placeEye(B, es.id);
  trueUp(B, glass); trueUp(B, glass);
  console.log(`\n== ${N} turns, ${PER}/turn, sigma ${SG}, Brine at hour ${hour}, season ${S}`);
  console.log(' no nod  fit', pr(misfit(R0, glass).per), '| season', pr(misfit(R0, season).per));
  console.log(' rival   fit', pr(misfit(R, glass).per), '| season', pr(misfit(R, season).per), '| numbers', economy(R).numbers);
  console.log(' player  fit', pr(misfit(B, glass).per), '| season', pr(misfit(B, season).per), '| numbers', economy(B).numbers, '| lengths', B.spokes.map((s) => `${s.carries || (B.eye === s.id ? 'EYE' : '-')}:${s.r.toFixed(2)}`).join(' '));
}
