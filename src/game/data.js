// Records and frames.
//
// A record is what an observer wrote down: clock times and, for each light, a
// bearing and an intensity at each time (NaN where the light was not seen).
// No instrument reads absolute direction, so a record is only ever shown in a
// frame: with bearings counted from one pinned light, or from the canon (a
// catalogue of lights taken to be fixed, each with its listed place).

import { record, recordMeans, stepOf, STEPS_PER_TURN } from '../world/observe.js';

const TAU = 2 * Math.PI;
export const wrap = (a) => a - TAU * Math.round(a / TAU);
export const DEG = Math.PI / 180;
export const ARCMIN = DEG / 60;

// Readings at a steady cadence.  `sparse` maps a light id to a function of the
// epoch index saying whether it was seen then.
export function takeRecord({ ids, from, to, perTurn, sigma, relInt = 0.03, salt = 0, sparse = {} }) {
  const steps = [];
  const stride = STEPS_PER_TURN / perTurn;
  for (let k = 0; ; k++) {
    const s = stepOf(from) + Math.round(k * stride);
    if (s > stepOf(to)) break;
    steps.push(s);
  }
  const rec = record({ ids, steps, sigma, relInt, salt });
  return finish(rec.t, rec.series, ids, sparse);
}

// One mean place per bin of `binTurns` clock turns.
export function takeMeans({ ids, from, bins, binTurns = 1, per = 12, sigma, relInt = 0.03, salt = 0, sparse = {} }) {
  const rec = recordMeans({ ids, startStep: stepOf(from), bins, binSteps: Math.round(binTurns * STEPS_PER_TURN), per, sigma, relInt, salt });
  return finish(rec.t, rec.series, ids, sparse);
}

function finish(t, series, ids, sparse) {
  const raw = {}, inten = {};
  for (const id of ids) {
    raw[id] = series[id].bearing; inten[id] = series[id].intensity;
    if (sparse[id]) for (let k = 0; k < t.length; k++) if (!sparse[id](k, t[k])) { raw[id][k] = NaN; inten[id][k] = NaN; }
  }
  return { t, ids: [...ids], raw, inten };
}

// join records end to end (same lights)
export function concat(a, b) {
  const t = Float64Array.of(...a.t, ...b.t);
  const raw = {}, inten = {};
  for (const id of a.ids) {
    raw[id] = Float64Array.of(...a.raw[id], ...(b.raw[id] ?? new Float64Array(b.t.length).fill(NaN)));
    inten[id] = Float64Array.of(...a.inten[id], ...(b.inten[id] ?? new Float64Array(b.t.length).fill(NaN)));
  }
  return { t, ids: [...a.ids], raw, inten };
}

// The angle of the frame at each time of a record.
//   { kind: 'pin', id }            bearings counted from one light
//   { kind: 'canon', places }      places: { id: listed bearing } for lights taken as fixed
export function frameAngles(rec, frame) {
  const n = rec.t.length;
  const out = new Float64Array(n);
  if (frame.kind === 'pin') {
    out.set(rec.raw[frame.id]);
    return out;
  }
  const ids = Object.keys(frame.places).filter((id) => rec.raw[id]);
  for (let k = 0; k < n; k++) {
    let sx = 0, sy = 0;
    for (const id of ids) {
      const d = rec.raw[id][k] - frame.places[id];
      if (Number.isNaN(d)) continue;
      sx += Math.cos(d); sy += Math.sin(d);
    }
    out[k] = Math.atan2(sy, sx);
  }
  return out;
}

// tracks { id, t, y, inten } of a record seen in a frame
export function inFrame(rec, frame, ids = rec.ids) {
  const ref = frameAngles(rec, frame);
  return ids.filter((id) => rec.raw[id]).map((id) => {
    const y = new Float64Array(rec.t.length);
    for (let k = 0; k < y.length; k++) y[k] = wrap(rec.raw[id][k] - ref[k]);
    return { id, t: rec.t, y, inten: rec.inten[id] };
  });
}

// The canon: listed places of the given lights, counted from `prime`, taken as
// circular means over a record.
export function makeCanon(rec, ids, prime) {
  const places = {};
  for (const id of ids) {
    let sx = 0, sy = 0;
    for (let k = 0; k < rec.t.length; k++) {
      const d = rec.raw[id][k] - rec.raw[prime][k];
      if (Number.isNaN(d)) continue;
      sx += Math.cos(d); sy += Math.sin(d);
    }
    places[id] = Math.atan2(sy, sx);
  }
  return { kind: 'canon', prime, places };
}

// how far a track strays from its own mean, radians rms: the plain measure of
// whether a light keeps its place
export function wander(track) {
  let sx = 0, sy = 0, n = 0;
  for (const v of track.y) { if (Number.isNaN(v)) continue; sx += Math.cos(v); sy += Math.sin(v); n++; }
  const mean = Math.atan2(sy, sx);
  let ss = 0;
  for (const v of track.y) { if (Number.isNaN(v)) continue; ss += wrap(v - mean) ** 2; }
  return Math.sqrt(ss / Math.max(1, n));
}

// A light's mean pace: clock turns for it to go once round (signed), from the
// slope of its track.  A light that hardly moves gets a very long round.
export function pace(track) {
  const ts = [], ys = [];
  let prev = NaN, acc = 0;
  for (let k = 0; k < track.t.length; k++) {
    const v = track.y[k];
    if (Number.isNaN(v)) continue;
    if (!Number.isNaN(prev)) acc += wrap(v - prev);
    prev = v; ts.push(track.t[k]); ys.push(acc);
  }
  if (ts.length < 3) return null;
  const n = ts.length, mt = ts.reduce((a, b) => a + b, 0) / n, my = ys.reduce((a, b) => a + b, 0) / n;
  let sxy = 0, sxx = 0;
  for (let k = 0; k < n; k++) { sxy += (ts[k] - mt) * (ys[k] - my); sxx += (ts[k] - mt) ** 2; }
  const slope = sxy / sxx;
  if (Math.abs(slope) < TAU / 1e5) return slope < 0 ? -1e5 : 1e5;
  return TAU / slope;
}
