// The only door into the hidden world.  Everything the game shows a player
// about the sky comes through here, as what an instrument would record:
// a bearing and an intensity per light, at clock readings, with noise.

import { Trajectory } from './dynamics.js';
import { gaussHash, strHash } from './rng.js';
import { BODIES, EYE, FAR, LIGHTS, CLOCK_TURN, STEPS_PER_UNIT, SEED, kern } from './sealed/instance.js';
import { CHECKPOINTS, CHECKPOINT_EVERY } from './sealed/checkpoints.js';

const TAU = 2 * Math.PI;

export function wrap(a) {
  a = (a + Math.PI) % TAU;
  if (a < 0) a += TAU;
  return a - Math.PI;
}

let traj = null;
function trajectory() {
  if (!traj) {
    const x0 = new Float64Array(BODIES.length * 2);
    BODIES.forEach((b, i) => { x0[2 * i] = b.x; x0[2 * i + 1] = b.y; });
    traj = new Trajectory({ x0, gamma: BODIES.map((b) => b.gamma), kern, dt: 1 / STEPS_PER_UNIT, checkpointEvery: CHECKPOINT_EVERY });
    // states worked out ahead of time, so a late chapter need not replay the whole history
    if (CHECKPOINTS.length && CHECKPOINTS[0].every((v, i) => v === x0[i])) traj.checkpoints = CHECKPOINTS.map((c) => Float64Array.from(c));
  }
  return traj;
}

// Clock readings are in turns of the civil clock.  The world advances in
// fixed steps; a reading is taken at the nearest step.
export const STEPS_PER_TURN = STEPS_PER_UNIT * CLOCK_TURN;
export function stepOf(turns) { return Math.round(turns * STEPS_PER_TURN); }
export function turnsOf(step) { return step / STEPS_PER_TURN; }

// The lights an instrument of a given tier tells apart.
export function lightsAt(tier) {
  return LIGHTS.filter((l) => (l.from ?? 0) <= tier && (l.mergedThrough === undefined || !l.parts || tier <= l.mergedThrough))
    .map((l) => ({ id: l.id, name: l.name }));
}

const byId = new Map(LIGHTS.map((l) => [l.id, l]));
const idHash = new Map(LIGHTS.map((l) => [l.id, strHash(l.id)]));

// true direction and intensity of one light from the eye, for state x
function sight(light, x, out) {
  const ex = x[2 * EYE], ey = x[2 * EYE + 1];
  if (light.far !== undefined) {
    const f = FAR[light.far];
    const dx = f.x - ex, dy = f.y - ey;
    out.bearing = Math.atan2(dy, dx);
    out.intensity = f.lum / Math.hypot(dx, dy);
    return out;
  }
  let sx = 0, sy = 0, tot = 0;
  for (const b of light.bodies) {
    const dx = x[2 * b] - ex, dy = x[2 * b + 1] - ey;
    const r = Math.hypot(dx, dy);
    const inten = BODIES[b].lum / r; // light spreads round a circle in a flat world
    sx += (inten * dx) / r; sy += (inten * dy) / r; tot += inten;
  }
  out.bearing = Math.atan2(sy, sx);
  out.intensity = tot;
  return out;
}

// Record the given lights at the given steps (ascending).  sigma is the
// instrument's bearing error in radians; relInt its fractional intensity error.
// Returns { steps, t (clock turns), series: { id: { bearing, intensity } } }.
// Bearings are in a frame that does not turn; no instrument reads that frame
// directly, so callers subtract a reference (see frames.js) before showing it.
export function record({ ids, steps, sigma = 0, relInt = 0, salt = 0 }) {
  const tr = trajectory();
  const n = steps.length;
  const series = {};
  for (const id of ids) series[id] = { bearing: new Float64Array(n), intensity: new Float64Array(n) };
  const s = { bearing: 0, intensity: 0 };
  for (let k = 0; k < n; k++) {
    const x = tr.at(steps[k]);
    for (const id of ids) {
      sight(byId.get(id), x, s);
      const h = idHash.get(id);
      series[id].bearing[k] = wrap(s.bearing + sigma * gaussHash(SEED ^ salt, h, steps[k], 1));
      series[id].intensity[k] = s.intensity * Math.max(0.05, 1 + relInt * gaussHash(SEED ^ salt, h, steps[k], 2));
    }
  }
  return { steps: Int32Array.from(steps), t: Float64Array.from(steps, turnsOf), series };
}

// Mean places: each bin is `per` readings spread evenly over `binSteps`,
// averaged.  This is how a long archive is kept: one place per round.
export function recordMeans({ ids, startStep, bins, binSteps, per = 12, sigma = 0, relInt = 0, salt = 0 }) {
  const tr = trajectory();
  const series = {};
  for (const id of ids) series[id] = { bearing: new Float64Array(bins), intensity: new Float64Array(bins) };
  const t = new Float64Array(bins);
  const s = { bearing: 0, intensity: 0 };
  const acc = new Map(ids.map((id) => [id, { sx: 0, sy: 0, si: 0 }]));
  for (let b = 0; b < bins; b++) {
    for (const a of acc.values()) { a.sx = 0; a.sy = 0; a.si = 0; }
    const base = startStep + b * binSteps;
    for (let j = 0; j < per; j++) {
      const step = base + Math.round(((j + 0.5) * binSteps) / per);
      const x = tr.at(step);
      for (const id of ids) {
        sight(byId.get(id), x, s);
        const h = idHash.get(id);
        const ang = s.bearing + sigma * gaussHash(SEED ^ salt, h, step, 1);
        const a = acc.get(id);
        a.sx += Math.cos(ang); a.sy += Math.sin(ang);
        a.si += s.intensity * Math.max(0.05, 1 + relInt * gaussHash(SEED ^ salt, h, step, 2));
      }
    }
    t[b] = turnsOf(base + binSteps / 2);
    for (const id of ids) {
      const a = acc.get(id);
      series[id].bearing[b] = Math.atan2(a.sy, a.sx);
      series[id].intensity[b] = a.si / per;
    }
  }
  return { t, series };
}

// For tests and sealed design tools only: never called by the game.
export function _truth() { return { trajectory: trajectory(), BODIES, EYE, FAR, LIGHTS }; }
