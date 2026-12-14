// SEALED design tool: prints properties of the hidden world.  Output spoils the game.
// usage: node scripts/dev/explore-world.mjs [units]
import { _truth } from '../../src/world/observe.js';
import { impulses } from '../../src/world/dynamics.js';
import { STEPS_PER_UNIT } from '../../src/world/sealed/instance.js';

const span = +(process.argv[2] || 600);
const { trajectory: tr, BODIES } = _truth();
const idx = Object.fromEntries(BODIES.map((b, i) => [b.name, i]));
const g = BODIES.map((b) => b.gamma);
const pos = (x, i) => [x[2 * i], x[2 * i + 1]];
const cen = (x, names) => { let sx = 0, sy = 0, s = 0; for (const n of names) { const i = idx[n]; sx += g[i] * x[2 * i]; sy += g[i] * x[2 * i + 1]; s += g[i]; } return [sx / s, sy / s]; };
const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
const len = (a) => Math.hypot(a[0], a[1]);

const pairs = {
  home: [['eye'], ['hearth']],
  court: [['eye', 'hearth'], ['rook']],
  yard: [['eye', 'hearth', 'rook'], ['tansy']],
  brine: [['brineA'], ['brineB']],
  far3: [['brineA', 'brineB'], ['moth']],
  local: [['eye', 'hearth', 'rook', 'tansy'], ['brineA', 'brineB', 'moth']],
  cairn: [['cairnA'], ['cairnB']],
  gorse: [['gorseA'], ['gorseB']],
  quern: [['quernA'], ['quernB']],
  quernC: [['quernA', 'quernB'], ['quernC']],
};
const stat = {};
for (const k in pairs) stat[k] = { min: Infinity, max: 0, ang0: null, unwrapped: 0, last: null, resid: [] };
const i0 = impulses(tr.at(0), g);
const t0 = Date.now();
const every = 16;
const samples = [];
for (let s = 0; s <= span * STEPS_PER_UNIT; s += every) {
  const x = tr.at(s);
  for (const k in pairs) {
    const d = sub(cen(x, pairs[k][1]), cen(x, pairs[k][0]));
    const r = len(d), a = Math.atan2(d[1], d[0]);
    const st = stat[k];
    st.min = Math.min(st.min, r); st.max = Math.max(st.max, r);
    if (st.last !== null) { let da = a - st.last; da -= 2 * Math.PI * Math.round(da / (2 * Math.PI)); st.unwrapped += da; }
    st.last = a;
    st.resid.push(st.unwrapped);
  }
  samples.push(s / STEPS_PER_UNIT);
}
const ms = Date.now() - t0;
const i1 = impulses(tr.at(span * STEPS_PER_UNIT), g);
console.log(`integrated ${span} units in ${ms} ms; impulse drift`, (i1.px - i0.px).toExponential(2), (i1.py - i0.py).toExponential(2), 'L rel', ((i1.l - i0.l) / i0.l).toExponential(2));
for (const k in pairs) {
  const st = stat[k];
  // linear fit of unwrapped angle: mean rate, and rms/max departure from uniform turning
  const n = samples.length; let sx = 0, sy = 0, sxx = 0, sxy = 0;
  for (let i = 0; i < n; i++) { sx += samples[i]; sy += st.resid[i]; sxx += samples[i] ** 2; sxy += samples[i] * st.resid[i]; }
  const rate = (n * sxy - sx * sy) / (n * sxx - sx * sx), b = (sy - rate * sx) / n;
  let mx = 0, ss = 0; for (let i = 0; i < n; i++) { const e = st.resid[i] - rate * samples[i] - b; mx = Math.max(mx, Math.abs(e)); ss += e * e; }
  console.log(k.padEnd(7), 'sep', st.min.toFixed(3), '-', st.max.toFixed(3), ' period', (2 * Math.PI / Math.abs(rate)).toFixed(3), ' turns', (st.unwrapped / 2 / Math.PI).toFixed(2), ' non-uniform rms', (Math.sqrt(ss / n) * 180 / Math.PI).toFixed(3), 'deg max', (mx * 180 / Math.PI).toFixed(3));
}
