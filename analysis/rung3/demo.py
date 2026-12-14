"""Rung 3 demonstration on an OPEN STUDY WORLD (plain kernel, invented here;
not the game).  Class A (first-order transverse, g = a r^-p) and class B1
(second-order central, a_i = -sum_j Gamma_j phi(d) n_ij, phi = b r^-q, free
initial velocities) are fitted to noisy positions on the first part of
configuration 1, then forecast (i) later in configuration 1 and (ii) in
configuration 2 with strengths and kernel carried over, each class being
allowed a short run-in window of configuration 2 to fix its initial state.

Run:  OMP_NUM_THREADS=1 uv run python -u -m analysis.rung3.demo
"""

from __future__ import annotations

import json
from pathlib import Path

import numpy as np
from scipy.integrate import solve_ivp
from scipy.optimize import least_squares

from sim.dynamics import PointVortexKernel, integrate

OUT = Path(__file__).parent / "results"
FIG = Path(__file__).resolve().parents[2] / "figs"

GAM = np.array([1.0, 1.0, 0.5, 0.6, -0.6])  # pair P, single S, translating pair Q
CONF1 = np.array([[-0.5, 0.0], [0.5, 0.0], [3.0, 0.0], [-5.0, -2.75], [-5.0, -3.25]])
CONF2 = np.array([[0.0, -0.75], [0.0, 0.75], [-3.0, 1.0], [2.75, -5.0], [3.25, -5.0]])
NOISE = 0.01
T_FIT, T_END, T_RUNIN = 20.0, 60.0, 2.0
DT = 0.5


def true_track(pos0, ts):
    tr = integrate(pos0, GAM, PointVortexKernel(), (0.0, ts[-1]), rtol=1e-10, atol=1e-12)
    return tr.positions(ts)


def rhs_a(y, a, p):
    pos = y.reshape(-1, 2)
    d = pos[:, None, :] - pos[None, :, :]
    r = np.hypot(d[..., 0], d[..., 1])
    np.fill_diagonal(r, 1.0)
    w = GAM[None, :] * a * r ** (-p) / r
    np.fill_diagonal(w, 0.0)
    v = np.stack([-(w * d[..., 1]).sum(1), (w * d[..., 0]).sum(1)], axis=1)
    return v.ravel()


def rhs_b(y, b, q):
    n = len(GAM)
    pos, vel = y[: 2 * n].reshape(n, 2), y[2 * n :]
    d = pos[:, None, :] - pos[None, :, :]
    r = np.hypot(d[..., 0], d[..., 1])
    np.fill_diagonal(r, 1.0)
    w = GAM[None, :] * b * r ** (-q) / r
    np.fill_diagonal(w, 0.0)
    acc = -(w[..., None] * d).sum(1)
    return np.concatenate([vel, acc.ravel()])


def run(rhs, y0, ts, *args):
    sol = solve_ivp(lambda t, y: rhs(y, *args), (ts[0], ts[-1]), y0, t_eval=ts,
                    method="DOP853", rtol=1e-8, atol=1e-10)
    if not sol.success or sol.y.shape[1] != len(ts):
        return None
    return sol.y.T


def pos_a(theta, ts):
    a, p, y0 = theta[0], theta[1], theta[2:]
    y = run(rhs_a, y0, ts, a, p)
    return None if y is None else y.reshape(len(ts), -1, 2)


def pos_b(theta, ts):
    b, q, y0 = theta[0], theta[1], theta[2:]
    y = run(rhs_b, y0, ts, b, q)
    n = len(GAM)
    return None if y is None else y[:, : 2 * n].reshape(len(ts), n, 2)


def fit(model, theta0, ts, obs, free_mask=None):
    full = np.array(theta0, float)
    mask = np.ones_like(full, bool) if free_mask is None else free_mask

    def resid(x):
        th = full.copy()
        th[mask] = x
        p = model(th, ts)
        if p is None or not np.all(np.isfinite(p)):
            return np.full(obs.size, 1e3)
        return (p - obs).ravel()

    res = least_squares(resid, full[mask], method="lm", max_nfev=400)
    th = full.copy()
    th[mask] = res.x
    return th


def rms(p, true):
    return float(np.sqrt(np.mean(np.sum((p - true) ** 2, -1)))) if p is not None else float("inf")


def sl(p, idx, objs=slice(None)):
    return None if p is None else p[idx][:, objs]


def main(tag="full"):
    global GAM, CONF1, CONF2
    # tags: "full" (all five objects), "full_altstart" (same, other B start), "noQ" (no translating pair)
    if tag == "noQ":
        GAM, CONF1, CONF2 = GAM[:3], CONF1[:3], CONF2[:3]
    rng = np.random.default_rng(1)
    ts = np.arange(0.0, T_END + 1e-9, DT)
    fit_idx = ts <= T_FIT + 1e-9
    n = len(GAM)
    out = {}

    true1 = true_track(CONF1, ts)
    obs1 = true1 + NOISE * rng.standard_normal(true1.shape)

    # Class A: theta = (a, p, positions)
    tha0 = np.concatenate([[0.1, 0.5], obs1[0].ravel()])
    tha = fit(pos_a, tha0, ts[fit_idx], obs1[fit_idx])
    # Class B1: theta = (b, q, positions, velocities); start velocities from differences
    v0 = (obs1[2] - obs1[0]) / (2 * DT)
    bstart = [0.03, 1.5] if tag == "full_altstart" else [0.05, 3.0]
    thb0 = np.concatenate([bstart, obs1[0].ravel(), v0.ravel()])
    thb = fit(pos_b, thb0, ts[fit_idx], obs1[fit_idx])
    pa, pb = pos_a(tha, ts), pos_b(thb, ts)
    out["fitted"] = {"A_a_p": tha[:2].tolist(), "B_b_q": thb[:2].tolist(),
                     "truth_g": "a=1/(2pi)=0.159, p=1"}
    out["config1"] = {
        "fit_rms_A": rms(sl(pa, fit_idx), true1[fit_idx]), "fit_rms_B": rms(sl(pb, fit_idx), true1[fit_idx]),
        "forecast_rms_A": rms(sl(pa, ~fit_idx), true1[~fit_idx]),
        "forecast_rms_B": rms(sl(pb, ~fit_idx), true1[~fit_idx]),
        "forecast_rms_B_without_Q": rms(sl(pb, ~fit_idx, slice(0, 3)), true1[~fit_idx][:, :3]),
        "forecast_rms_A_without_Q": rms(sl(pa, ~fit_idx, slice(0, 3)), true1[~fit_idx][:, :3]),
    }
    print(json.dumps(out, indent=1), flush=True)

    # Configuration 2: kernel parameters carried over; initial state refitted on run-in.
    true2 = true_track(CONF2, ts)
    obs2 = true2 + NOISE * rng.standard_normal(true2.shape)
    run_idx = ts <= T_RUNIN + 1e-9
    a2 = np.concatenate([tha[:2], obs2[0].ravel()])
    m_a = np.ones_like(a2, bool); m_a[:2] = False
    a2 = fit(pos_a, a2, ts[run_idx], obs2[run_idx], m_a)
    v20 = (obs2[2] - obs2[0]) / (2 * DT)
    b2 = np.concatenate([thb[:2], obs2[0].ravel(), v20.ravel()])
    m_b = np.ones_like(b2, bool); m_b[:2] = False
    b2 = fit(pos_b, b2, ts[run_idx], obs2[run_idx], m_b)
    qa, qb = pos_a(a2, ts), pos_b(b2, ts)
    after = ~run_idx
    out["config2"] = {
        "forecast_rms_A": rms(sl(qa, after), true2[after]), "forecast_rms_B": rms(sl(qb, after), true2[after]),
        "forecast_rms_A_without_Q": rms(sl(qa, after, slice(0, 3)), true2[after][:, :3]),
        "forecast_rms_B_without_Q": rms(sl(qb, after, slice(0, 3)), true2[after][:, :3]),
    }
    out["setup"] = {"gammas": GAM.tolist(), "conf1": CONF1.tolist(), "conf2": CONF2.tolist(),
                    "noise": NOISE, "T_fit": T_FIT, "T_end": T_END, "T_runin": T_RUNIN, "dt": DT,
                    "B_class": "B1: a_i = -sum_j Gamma_j b d^-q n_ij, free initial velocities"}
    print(json.dumps(out["config2"], indent=1), flush=True)
    OUT.mkdir(parents=True, exist_ok=True)
    (OUT / f"demo_{tag}.json").write_text(json.dumps(out, indent=1))

    import matplotlib
    matplotlib.use("Agg")
    import matplotlib.pyplot as plt
    fig, axs = plt.subplots(1, 2, figsize=(11, 5))
    for ax, tru, A, B, title in [(axs[0], true1, pa, pb, "configuration 1 (fit to t<=20)"),
                                 (axs[1], true2, qa, qb, "configuration 2 (run-in t<=2)")]:
        for i in range(n):
            ax.plot(tru[:, i, 0], tru[:, i, 1], color="0.6", lw=2.5, label="true" if i == 0 else None)
            if A is not None:
                ax.plot(A[:, i, 0], A[:, i, 1], color="C0", lw=1, label="class A" if i == 0 else None)
            if B is not None:
                ax.plot(B[:, i, 0], B[:, i, 1], color="C3", lw=1, ls="--", label="class B1" if i == 0 else None)
        ax.set_aspect("equal"); ax.set_title(title); ax.legend(loc="best", fontsize=8)
        ax.set_xlim(-8, 8); ax.set_ylim(-8, 8)
    fig.suptitle("Study world (plain kernel, not the game): forecasts to t=60")
    FIG.mkdir(exist_ok=True)
    fig.savefig(FIG / f"rung3_demo_tracks_{tag}.png", dpi=110, bbox_inches="tight")


if __name__ == "__main__":
    import sys
    main(sys.argv[1] if len(sys.argv) > 1 else "full")
