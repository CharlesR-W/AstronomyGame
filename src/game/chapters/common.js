// What a keeper is handed who did not play the chapters before theirs.
// (Reading a chapter file ahead of playing it spoils that chapter.)

import { lightsAt } from '../../world/observe.js';
import { takeRecord, inFrame, makeCanon, wander, pace, DEG } from '../data.js';
import * as M from '../../machine/model.js';
import { trueUp, misfit } from '../../machine/fit.js';

// the canon and the marks a careful first keeper would have left
export function inheritFirst() {
  const ids = lightsAt(0).map((l) => l.id);
  const rec = takeRecord({ ids, from: 0, to: 40, perTurn: 12, sigma: 0.25 * DEG, salt: 1 });
  let best = null;
  for (const id of ids) {
    const n = inFrame(rec, { kind: 'pin', id }).filter((t) => wander(t) < 0.6 * DEG).length;
    if (!best || n > best.n) best = { id, n };
  }
  const fixed = inFrame(rec, { kind: 'pin', id: best.id }).filter((t) => wander(t) < 0.6 * DEG).map((t) => t.id);
  const canon = makeCanon(rec, fixed, best.id);
  const tags = {}, hues = {};
  let h = 0;
  for (const t of inFrame(rec, canon)) {
    if (fixed.includes(t.id)) tags[t.id] = 'fixed';
    else if (wander(t) > 1 * DEG) { tags[t.id] = 'wander'; hues[t.id] = h++; }
  }
  return { canon, tags, hues, round: null };
}

const TAU = 2 * Math.PI;
const byId = (tracks) => Object.fromEntries(tracks.map((t) => [t.id, t]));
// the bearing a steadily turning arm must have at tref to lie on the light's last sighting
export const aim = (tr, P, tref) => { let k = tr.t.length - 1; while (k > 0 && Number.isNaN(tr.y[k])) k--; return tr.y[k] - (TAU * (tr.t[k] - tref)) / P; };

// The machine of the school that holds the eye at rest: the quick light on a
// wheel about the eye, each slow light on a slow wheel with a small quick wheel
// riding its tip.  Every light is set at the same distance, as on a vault.
export function dancers(tracks, tref, { quick = 'rook', slow = ['tansy', 'brine'] } = {}) {
  const T = byId(tracks), ids = [quick, ...slow];
  const tr = tracks.filter((t) => ids.includes(t.id));
  const m = M.emptyMachine(tref);
  const arms = {};
  for (const id of ids) {
    const P = pace(T[id]);
    const w = M.addWheel(m, 'origin', P, 10, aim(T[id], P, tref));
    M.hang(m, w.spoke.id, id);
    m.locks[`${w.spoke.id}.r`] = true;
    arms[id] = w;
  }
  const first = trueUp(m, tr);
  // then the small wheels, each the size the slow wheel's left-over calls for
  for (const id of slow) {
    arms[id].spoke.carries = null;
    const P = arms[quick].wheel.period;
    const small = M.addWheel(m, arms[id].spoke.id, P, Math.SQRT2 * first.per[id] * 10, aim(T[quick], P, tref));
    M.hang(m, small.spoke.id, id);
  }
  trueUp(m, tr);
  return m;
}

// One more small wheel under a light, turning with period P; its phase is
// tried all the way round before the machine is trued.
export function addSmallWheel(m, id, P, tracks, far = 10) {
  const one = tracks.filter((t) => t.id === id);
  const s = m.spokes.find((x) => x.carries === id);
  const left = misfit(m, one).per[id];
  s.carries = null;
  const w = M.addWheel(m, s.id, P, Math.SQRT2 * left * far, 0);
  M.hang(m, w.spoke.id, id);
  let best = [Infinity, 0];
  for (let k = 0; k < 16; k++) { w.wheel.phase = (TAU * k) / 16; const f = misfit(m, one).per[id]; if (f < best[0]) best = [f, w.wheel.phase]; }
  w.wheel.phase = best[1];
  return w;
}

// The machine a second keeper would have left: the eye on an arm of the quick
// light's wheel, each slow light on a wheel about the ground at the distance
// its rocking calls for.
export function riders(tracks, tref, { quick = 'rook', slow = ['tansy', 'brine'] } = {}) {
  const T = byId(tracks);
  const m = M.emptyMachine(tref);
  const P = pace(T[quick]);
  const w = M.addWheel(m, 'origin', P, 1, aim(T[quick], P, tref));
  M.hang(m, w.spoke.id, quick);
  trueUp(m, [T[quick]]);
  M.placeEye(m, M.addSpoke(m, w.wheel.id, 1, Math.PI).id);
  for (const id of slow) {
    const Ps = pace(T[id]);
    const sw = M.addWheel(m, 'origin', Ps, 10, aim(T[id], Ps, tref));
    M.hang(m, sw.spoke.id, id);
    let best = [Infinity, 10];
    for (let k = 0; k <= 48; k++) { sw.spoke.r = 2 * Math.pow(150, k / 48); const f = misfit(m, [T[id]]).per[id]; if (f < best[0]) best = [f, sw.spoke.r]; }
    sw.spoke.r = best[1];
    trueUp(m, tracks.filter((t) => t.id === quick || slow.includes(t.id)));
  }
  return m;
}
