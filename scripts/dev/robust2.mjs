// SEALED design tool: does True up rescue a rough hand-built chapter II machine?  Output spoils.
import two from '../../src/game/chapters/two.js';
import { inFrame, pace, DEG } from '../../src/game/data.js';
import * as M from '../../src/machine/model.js';
import { trueUp, misfit } from '../../src/machine/fit.js';
const L = two.load({ legacy: {} });
const tracks = inFrame(L.rec, L.frame);
const T = Object.fromEntries(tracks.map((t) => [t.id, t]));
const f = (o) => Object.entries(o).map(([k, v]) => `${k} ${(v / DEG).toFixed(2)}`).join('  ');
for (const Rt of [1.5, 3, 6, 20, 80]) for (const off of [0, 30, 90, 180]) for (const brineR of [3, 30]) {
  const m = M.emptyMachine(L.tref);
  const k0 = T.rook.t.findIndex((t) => t >= L.tref);
  const wr = M.addWheel(m, 'origin', pace(T.rook), 1, T.rook.y[k0]); M.hang(m, wr.spoke.id, 'rook');
  const wt = M.addWheel(m, 'origin', pace(T.tansy), Rt, T.tansy.y[k0]); M.hang(m, wt.spoke.id, 'tansy');
  trueUp(m, tracks);
  const e = M.addSpoke(m, wr.wheel.id, 1, Math.PI + off * DEG); M.hang(m, e.id, 'eye');
  const a = trueUp(m, tracks);
  const wb = M.addWheel(m, 'origin', pace(T.brine), brineR, T.brine.y[k0]); M.hang(m, wb.spoke.id, 'brine');
  const b = trueUp(m, tracks);
  const b2 = trueUp(m, tracks);
  console.log(`Rt ${Rt} off ${off} brineR ${brineR}:  after eye [${f(a.per)}]  after brine [${f(b.per)}]  again [${f(b2.per)}]  r: ${m.spokes.map((s) => s.r.toFixed(1)).join(',')}`);
}
