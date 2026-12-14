// First-order transverse dynamics in the plane.
//
// Every body is carried at right angles to the line joining it to each other
// body.  The speed one body gives another depends on the giver's strength and
// on their distance, through a profile supplied by the caller:
//
//   dr_i/dt = sum_j  gamma_j * k(|r_ij|^2) * R(r_i - r_j)
//
// where R turns a vector a quarter turn anticlockwise and k(r2) is the speed
// profile divided by distance.  Nothing here knows which profile the world
// uses.  Positions determine velocities; there is no inertia.

export function deriv(x, gamma, kern, out) {
  const n = gamma.length;
  out.fill(0);
  for (let i = 0; i < n; i++) {
    const xi = x[2 * i], yi = x[2 * i + 1], gi = gamma[i];
    for (let j = i + 1; j < n; j++) {
      const gj = gamma[j];
      if (gi === 0 && gj === 0) continue;
      const dx = xi - x[2 * j], dy = yi - x[2 * j + 1];
      const k = kern(dx * dx + dy * dy);
      // i is carried by j along R(r_i - r_j) = (-dy, dx); j by i along the opposite
      out[2 * i] -= gj * k * dy;
      out[2 * i + 1] += gj * k * dx;
      out[2 * j] += gi * k * dy;
      out[2 * j + 1] -= gi * k * dx;
    }
  }
  return out;
}

export function makeStepper(gamma, kern) {
  const m = gamma.length * 2;
  const k1 = new Float64Array(m), k2 = new Float64Array(m), k3 = new Float64Array(m), k4 = new Float64Array(m);
  const tmp = new Float64Array(m);
  // classical fourth-order Runge-Kutta, in place
  return function step(x, dt) {
    deriv(x, gamma, kern, k1);
    for (let i = 0; i < m; i++) tmp[i] = x[i] + 0.5 * dt * k1[i];
    deriv(tmp, gamma, kern, k2);
    for (let i = 0; i < m; i++) tmp[i] = x[i] + 0.5 * dt * k2[i];
    deriv(tmp, gamma, kern, k3);
    for (let i = 0; i < m; i++) tmp[i] = x[i] + dt * k3[i];
    deriv(tmp, gamma, kern, k4);
    for (let i = 0; i < m; i++) x[i] += (dt / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]);
  };
}

// Conserved by any radial profile: the strength-weighted centroid and second moment.
export function impulses(x, gamma) {
  let px = 0, py = 0, l = 0, g = 0;
  for (let i = 0; i < gamma.length; i++) {
    px += gamma[i] * x[2 * i];
    py += gamma[i] * x[2 * i + 1];
    l += gamma[i] * (x[2 * i] ** 2 + x[2 * i + 1] ** 2);
    g += gamma[i];
  }
  return { px, py, l, g };
}

// A trajectory that can be asked for the state at any multiple of dt, forward
// of the start.  Checkpoints make later requests cheap.
export class Trajectory {
  constructor({ x0, gamma, kern, dt, checkpointEvery = 4096 }) {
    this.gamma = Float64Array.from(gamma);
    this.dt = dt;
    this.step = makeStepper(this.gamma, kern);
    this.every = checkpointEvery;
    this.checkpoints = [Float64Array.from(x0)]; // state at step index k * every
    this.cur = Float64Array.from(x0);
    this.curIndex = 0;
  }

  // state at integer step index (time = index * dt); returns the internal buffer
  at(index) {
    if (index < 0) throw new Error('trajectory runs forward only');
    if (index < this.curIndex) {
      const c = Math.min(Math.floor(index / this.every), this.checkpoints.length - 1);
      this.cur.set(this.checkpoints[c]);
      this.curIndex = c * this.every;
    } else {
      const c = Math.min(Math.floor(index / this.every), this.checkpoints.length - 1);
      if (c * this.every > this.curIndex) {
        this.cur.set(this.checkpoints[c]);
        this.curIndex = c * this.every;
      }
    }
    while (this.curIndex < index) {
      this.step(this.cur, this.dt);
      this.curIndex++;
      if (this.curIndex % this.every === 0 && this.curIndex / this.every === this.checkpoints.length) {
        this.checkpoints.push(Float64Array.from(this.cur));
      }
    }
    return this.cur;
  }
}
