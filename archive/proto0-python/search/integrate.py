"""Piecewise long integration with twin trajectories and early termination.

Builds on `sim.dynamics.velocities` and `sim.dynamics.invariants` for any
Kernel.  The main trajectory and a "twin" (same initial state plus a small
offset) are integrated together as one stacked state, so both use the same
step sequence; the difference between them then measures dynamical
divergence rather than different truncation errors.

Memory is bounded: solve_ivp runs one chunk at a time without dense output
and keeps only states at the sample times (sample_dt apart).  Velocities at
the samples are evaluated exactly with `velocities`, so angular rates are
not aliased by coarse sampling.
"""

from __future__ import annotations

from dataclasses import dataclass

import numpy as np
from scipy.integrate import solve_ivp

from sim.dynamics import invariants, velocities


@dataclass
class IntegrationSettings:
    t_end: float = 1000.0  # home periods
    sample_dt: float = 0.25
    chunk: float = 25.0
    rtol: float = 1e-9
    atol: float = 1e-11
    method: str = "DOP853"
    twin_offset: float = 1e-7  # rms size of the initial twin offset, in d_home
    close_frac: float = 0.1  # stop if any pair distance < close_frac * initial min distance
    eject_factor: float = 3.0  # stop if a bound object goes beyond eject_factor * initial radius


def long_integrate(cfg: dict, kernel, s: IntegrationSettings, rng: np.random.Generator | None = None) -> dict:
    pos0 = np.asarray(cfg["pos"], float)
    gam = np.asarray(cfg["gammas"], float)
    n = len(gam)
    rng = rng or np.random.default_rng(0)
    off = rng.normal(size=pos0.shape)
    off *= s.twin_offset / np.sqrt(np.mean(off**2))
    y0 = np.concatenate([pos0.ravel(), (pos0 + off).ravel()])

    def rhs(_t, y):
        a = velocities(y[: 2 * n].reshape(n, 2), gam, kernel).ravel()
        b = velocities(y[2 * n :].reshape(n, 2), gam, kernel).ravel()
        return np.concatenate([a, b])

    # objects not in translating pairs are "bound" for the ejection test
    bound = np.ones(n, bool)
    for g in cfg["groups"]:
        if g["kind"] == "translating":
            bound[g["members"]] = False
    w = np.abs(gam)
    centre0 = (w[:, None] * pos0).sum(0) / w.sum()
    radius0 = np.max(np.hypot(*(pos0[bound] - centre0).T))
    iu = np.triu_indices(n, 1)
    dmin0 = np.min(np.hypot(*(pos0[iu[0]] - pos0[iu[1]]).T))

    ts, Ys = [0.0], [y0]
    t, y = 0.0, y0
    reason, nfev, ok = "completed", 0, True
    while t < s.t_end - 1e-12:
        t1 = min(t + s.chunk, s.t_end)
        n_s = max(1, int(round((t1 - t) / s.sample_dt)))
        t_eval = np.linspace(t, t1, n_s + 1)[1:]
        res = solve_ivp(rhs, (t, t1), y, method=s.method, rtol=s.rtol, atol=s.atol, t_eval=t_eval)
        nfev += res.nfev
        if not res.success:
            reason, ok = "integrator_failure", False
            break
        stop_at = None
        for k in range(len(res.t)):
            p = res.y[: 2 * n, k].reshape(n, 2)
            dmin = np.min(np.hypot(*(p[iu[0]] - p[iu[1]]).T))
            rad = np.max(np.hypot(*(p[bound] - centre0).T))
            if dmin < s.close_frac * dmin0:
                reason, stop_at = "close_approach", k
                break
            if rad > s.eject_factor * radius0:
                reason, stop_at = "ejection", k
                break
        if stop_at is not None:
            ts += list(res.t[: stop_at + 1])
            Ys += list(res.y[:, : stop_at + 1].T)
            break
        ts += list(res.t)
        Ys += list(res.y.T)
        t, y = float(res.t[-1]), res.y[:, -1]

    Y = np.array(Ys)
    T = np.array(ts)
    P = Y[:, : 2 * n].reshape(len(T), n, 2)
    Q = Y[:, 2 * n :].reshape(len(T), n, 2)
    V = np.array([velocities(p, gam, kernel) for p in P])

    inv = [invariants(p, gam, kernel) for p in P]
    drift = {k: float(max(abs(v[k] - inv[0][k]) for v in inv)) for k in inv[0]}
    scale = float(np.sum(np.abs(gam[iu[0]] * gam[iu[1]])))
    drift["H_rel"] = drift["H"] / scale
    pscale = float(np.sum(np.abs(gam)) * max(radius0, 1.0))
    drift["P_rel"] = float(np.hypot(drift["Px"], drift["Py"]) / pscale)
    drift["L_rel"] = drift["L"] / float(np.sum(np.abs(gam)) * max(radius0, 1.0) ** 2)

    return {
        "t": T,
        "pos": P,
        "twin": Q,
        "vel": V,
        "reason": reason,
        "ok": ok,
        "t_stop": float(T[-1]),
        "nfev": int(nfev),
        "drift": drift,
        "twin_offset": s.twin_offset,
    }
