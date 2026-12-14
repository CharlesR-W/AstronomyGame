// Comparing a machine with the record, and truing it up.
//
// A record is a list of tracks: { id, t, y } with y the observed bearing
// (radians, in the frame the chart shows) at clock times t.  NaN marks a time
// the light was not seen.

import { compile, knobs } from './model.js';

const TAU = 2 * Math.PI;
const wrap = (a) => a - TAU * Math.round(a / TAU);

// observed minus computed for every reading of every light the machine carries
export function residuals(m, tracks, out) {
  const c = compile(m);
  let n = 0;
  for (const tr of tracks) {
    if (!c.lights.includes(tr.id)) continue;
    for (let k = 0; k < tr.t.length; k++) {
      if (Number.isNaN(tr.y[k])) continue;
      const r = wrap(tr.y[k] - c.bearing(tr.id, tr.t[k]));
      if (out) out[n] = r;
      n++;
    }
  }
  return n;
}

// root-mean-square residual per light and overall, radians
export function misfit(m, tracks) {
  const c = compile(m);
  const per = {};
  let ss = 0, n = 0;
  for (const tr of tracks) {
    if (!c.lights.includes(tr.id)) continue;
    let s = 0, k0 = 0;
    for (let k = 0; k < tr.t.length; k++) {
      if (Number.isNaN(tr.y[k])) continue;
      const r = wrap(tr.y[k] - c.bearing(tr.id, tr.t[k]));
      s += r * r; k0++;
    }
    if (k0) per[tr.id] = Math.sqrt(s / k0);
    ss += s; n += k0;
  }
  return { per, rms: n ? Math.sqrt(ss / n) : NaN, n };
}

// Levenberg-Marquardt over the machine's unlocked numbers, starting from where
// the builder left them.  It finds the nearest good setting; it does not
// rearrange anything.  Lengths and periods are varied in proportion.
export function trueUp(m, tracks, { maxIter = 60, only = null } = {}) {
  // Bearings do not change if every length in the machine is scaled together, so
  // one length is only a unit.  When the eye rides, the arm about the ground that
  // carries it is the unit and is left alone; otherwise steps are kept from scaling
  // the whole machine.
  // A length the player has locked already serves as the unit.
  const held = knobs(m).some((k) => k.kind === 'length' && m.locks?.[k.key]);
  let unit = null;
  if (!held && m.eye !== 'origin') {
    // the arm about the ground that carries the eye, however many wheels up the eye sits
    let s = m.spokes.find((x) => x.id === m.eye);
    for (let guard = 0; s && guard < 32; guard++) {
      const w = m.wheels.find((x) => x.id === s.wheel);
      if (!w || w.pivot === 'origin') break;
      s = m.spokes.find((x) => x.id === w.pivot);
    }
    unit = s ? `${s.id}.r` : null;
  }
  const ks = knobs(m).filter((k) => k.key !== unit && !m.locks?.[k.key] && (!only || only.includes(k.key)));
  const lens = unit || held ? [] : ks.map((k, i) => (k.kind === 'length' ? i : -1)).filter((i) => i >= 0);
  const n = residuals(m, tracks, null);
  if (!ks.length || n < ks.length) return { ok: false, reason: n < ks.length ? 'too few readings' : 'nothing free', ...misfit(m, tracks) };

  const enc = (k, v) => (k.kind === 'angle' ? v : Math.log(Math.max(Math.abs(v), 1e-9)));
  const dec = (k, p, sign) => (k.kind === 'angle' ? p : sign * Math.exp(p));
  const signs = ks.map((k) => (k.kind === 'period' && k.get() < 0 ? -1 : 1));
  let p = ks.map((k) => enc(k, k.get()));
  const apply = (q) => ks.forEach((k, i) => k.set(dec(k, q[i], signs[i])));
  const r = new Float64Array(n), r2 = new Float64Array(n);
  // A faint pull of every length toward where it was set keeps numbers the sky
  // barely depends on from wandering off; it is far too weak to move the rest.
  const p0 = p.slice(), mu = 1e-6 * n;
  const isLen = ks.map((k) => k.kind === 'length');
  const pull = (q) => { let s = 0; for (let j = 0; j < q.length; j++) if (isLen[j]) s += mu * (q[j] - p0[j]) ** 2; return s; };
  const cost = (q, buf) => { apply(q); residuals(m, tracks, buf); let s = 0; for (let i = 0; i < n; i++) s += buf[i] * buf[i]; return s + pull(q); };

  let c0 = cost(p, r);
  const start = c0;
  let lambda = 1e-3;
  const np = ks.length;
  const J = Array.from({ length: np }, () => new Float64Array(n));
  let it = 0;
  for (; it < maxIter; it++) {
    for (let j = 0; j < np; j++) {
      const h = 1e-6;
      const q = p.slice(); q[j] += h;
      cost(q, r2);
      for (let i = 0; i < n; i++) J[j][i] = (r2[i] - r[i]) / h;
    }
    const A = Array.from({ length: np }, () => new Float64Array(np));
    const g = new Float64Array(np);
    for (let a = 0; a < np; a++) {
      for (let b = a; b < np; b++) { let s = 0; for (let i = 0; i < n; i++) s += J[a][i] * J[b][i]; A[a][b] = A[b][a] = s; }
      let s = 0; for (let i = 0; i < n; i++) s += J[a][i] * r[i]; g[a] = -s;
      if (isLen[a]) { A[a][a] += mu; g[a] -= mu * (p[a] - p0[a]); }
    }
    // a number the sky does not depend on (the size of a lone wheel, say) is left where it is
    for (let a = 0; a < np; a++) {
      if (A[a][a] > 1e-13 * n) continue;
      for (let b = 0; b < np; b++) { A[a][b] = 0; A[b][a] = 0; }
      A[a][a] = 1; g[a] = 0;
    }
    let improved = false;
    for (let tries = 0; tries < 12; tries++) {
      const M = A.map((row, a) => { const x = Float64Array.from(row); x[a] += lambda * (row[a] + 1e-12); return x; });
      const d = solve(M, g);
      if (!d) { lambda *= 10; continue; }
      // keep steps modest: a machine should not jump to another arrangement
      if (lens.length > 1) { let mean = 0; for (const i of lens) mean += d[i] / lens.length; for (const i of lens) d[i] -= mean; }
      const q = p.map((v, i) => v + Math.max(-0.5, Math.min(0.5, d[i])));
      const c1 = cost(q, r2);
      if (c1 < c0) {
        const gain = (c0 - c1) / c0;
        p = q; c0 = c1; r.set(r2); lambda = Math.max(lambda / 4, 1e-9); improved = true;
        if (gain < 1e-10) { it = maxIter; }
        break;
      }
      lambda *= 6;
    }
    if (!improved) break;
  }
  apply(p);
  // tidy angles into (-pi, pi]
  for (const k of ks) if (k.kind === 'angle') k.set(wrap(k.get()));
  return { ok: true, before: Math.sqrt(start / n), ...misfit(m, tracks) };
}

// Gaussian elimination with partial pivoting; null if singular
function solve(A, b) {
  const n = b.length;
  const M = A.map((row, i) => { const x = new Float64Array(n + 1); x.set(row); x[n] = b[i]; return x; });
  for (let c = 0; c < n; c++) {
    let piv = c;
    for (let i = c + 1; i < n; i++) if (Math.abs(M[i][c]) > Math.abs(M[piv][c])) piv = i;
    if (Math.abs(M[piv][c]) < 1e-300) return null;
    [M[c], M[piv]] = [M[piv], M[c]];
    for (let i = c + 1; i < n; i++) {
      const f = M[i][c] / M[c][c];
      if (f === 0) continue;
      for (let j = c; j <= n; j++) M[i][j] -= f * M[c][j];
    }
  }
  const x = new Float64Array(n);
  for (let i = n - 1; i >= 0; i--) {
    let s = M[i][n];
    for (let j = i + 1; j < n; j++) s -= M[i][j] * x[j];
    x[i] = s / M[i][i];
    if (!Number.isFinite(x[i])) return null;
  }
  return x;
}
