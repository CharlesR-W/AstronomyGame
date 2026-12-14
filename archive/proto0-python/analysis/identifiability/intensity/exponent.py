"""Q1/Q3 quick study: recover the intensity distance exponent p from the log.

Study world (open, plain kernel, NOT the game): equal home pair (baseline 1),
one near single, three far singles.  Player-visible fit only: bearings
relative to partner, intensity, clock readings.

Estimator (derived in FINDINGS.md): for a near object at distance D seen from
an observer on a circle of radius a, with eps = a/D and beta the
partner-relative bearing,
    psi = beta + Omega t = const - eps sin(beta) + slow terms
    ln I = const - p eps cos(beta) + slow terms
so p = C/A where A, C are the sin(beta), cos(beta) coefficients.
Omega comes from the coherence of the far objects' sweep.
"""

from __future__ import annotations

import json
import os
from pathlib import Path

import numpy as np

from sim.dynamics import PointVortexKernel, integrate
from sim.observer import emit_log, induced_speed_law, power_law

OUT = Path(__file__).parent / "results"
TH = 4 * np.pi**2 / 2.0  # home period, equal pair, d=1, Gamma=1 each


def study_world(D_near=6.0):
    pos = [[-0.5, 0.0], [0.5, 0.0], [D_near * np.cos(1.7), D_near * np.sin(1.7)]]
    g = [1.0, 1.0, 0.05]
    for D, ang in [(60, 0.3), (80, 2.5), (100, 4.4)]:
        pos.append([D * np.cos(ang), D * np.sin(ang)])
        g.append(0.05)
    return np.array(pos), np.array(g)


_TRAJ = {}


def trajectory(D_near=6.0, periods=3.0):
    key = (D_near, periods)
    if key not in _TRAJ:
        pos, g = study_world(D_near)
        _TRAJ[key] = integrate(pos, g, PointVortexKernel(), (0, periods * TH + 1), rtol=1e-9, atol=1e-11)
    return _TRAJ[key]


def predicted_rel_sd(n, p, eps, sig_b, sig_i):
    """Derived first-order formula for sigma_p / p."""
    return np.sqrt(2.0 / n) * np.hypot(sig_i / (p * eps), sig_b / eps)


def table(rows, n):
    t = np.array(sorted({r["time"] for r in rows}))
    k = {v: i for i, v in enumerate(t)}
    B = np.full((len(t), n), np.nan)
    I = np.full((len(t), n), np.nan)
    for r in rows:
        B[k[r["time"]], r["object"]] = r["bearing"]
        I[k[r["time"]], r["object"]] = r["intensity"]
    return t, B, I


def fit_omega(t, B, far):
    def best(grid):
        coh = sum(np.abs(np.exp(1j * (B[:, j][None, :] + grid[:, None] * t[None, :])).mean(1)) for j in far)
        return grid[np.argmax(coh)]

    w = best(np.linspace(0.05, 1.0, 1000))
    return best(np.linspace(w - 0.002, w + 0.002, 401))


def fit_object(t, beta, inten, omega, deg=3):
    psi = np.unwrap(beta + omega * t)
    x = (t - t.mean()) / (np.ptp(t) + 1e-9)
    poly = np.vstack([x**k for k in range(deg + 1)]).T
    s, c = np.sin(beta), np.cos(beta)
    X = np.column_stack([poly, s, c, np.sin(2 * beta), np.cos(2 * beta)])
    cb, *_ = np.linalg.lstsq(X, psi, rcond=None)
    ci, *_ = np.linalg.lstsq(X, np.log(inten), rcond=None)
    def se(y, coef):
        res = y - X @ coef
        s2 = res @ res / max(len(y) - X.shape[1], 1)
        return np.sqrt(np.diag(s2 * np.linalg.inv(X.T @ X)))
    sb, si = se(psi, cb), se(np.log(inten), ci)
    A, C = cb[deg + 1], ci[deg + 2]
    p = C / A
    sp = abs(p) * np.hypot(sb[deg + 1] / A, si[deg + 2] / C)
    return dict(eps=-A, eps_se=sb[deg + 1], p=p, p_se=sp, int_snr=abs(C) / si[deg + 2],
                quad_bearing_cos=cb[deg + 2] / sb[deg + 2], quad_int_sin=ci[deg + 1] / si[deg + 1])


def run(n_epochs=100, periods=3.0, sig_b=0.003, sig_i=0.03, law="induced", seed=0, D_near=6.0):
    _, g = study_world(D_near)
    traj = trajectory(D_near, periods)
    rng = np.random.default_rng(seed)
    tt = np.sort(rng.uniform(0, periods * TH, n_epochs))
    if law == "induced":
        kw = dict(intensity_law=induced_speed_law)
    else:
        p = float(law.split("=")[1])
        lum = rng.lognormal(0, 1, len(g))  # independent of strength
        kw = dict(intensity_law=power_law(p), intensity_strengths=lum)
    rows = emit_log(traj, tt, 0, 1, sigma_bearing=sig_b, sigma_intensity_frac=sig_i, rng=rng, **kw)
    t, B, I = table(rows, len(g))
    om = fit_omega(t, B, [3, 4, 5])
    r = fit_object(t, B[:, 2], I[:, 2], om)
    r.update(omega_hat=om, eps_true=0.5 / D_near)
    return r


SEEDS = 40


def main():
    os.environ.setdefault("OMP_NUM_THREADS", "1")
    OUT.mkdir(exist_ok=True)
    out = []
    truth = {"induced": 1.0, "brightness p=2": 2.0, "brightness p=1.5": 1.5}
    for law in truth:
        for sig_i in [0.01, 0.03, 0.1]:
            for n in [30, 100, 300]:
                ps = [run(n, 3.0, 0.003, sig_i, law, s) for s in range(SEEDS)]
                pv = np.array([q["p"] for q in ps])
                pt = truth[law]
                rec = dict(law=law, p_true=pt, sigma_b=0.003, sigma_i=sig_i, epochs=n, periods=3, D_near=6.0,
                           seeds=SEEDS, p_mean=float(pv.mean()), p_sd=float(pv.std(ddof=1)),
                           bias_in_sd=float((pv.mean() - pt) / (pv.std(ddof=1) / np.sqrt(SEEDS))),
                           rel_sd=float(pv.std(ddof=1) / pt),
                           rel_sd_predicted=float(predicted_rel_sd(n, pt, 0.5 / 6.0, 0.003, sig_i)),
                           p_se_median=float(np.median([q["p_se"] for q in ps])),
                           int_snr_median=float(np.median([q["int_snr"] for q in ps])))
                print(f"{law:17s} sI={sig_i:.2f} N={n:3d} mean={rec['p_mean']:.3f} sd={rec['p_sd']:.3f} "
                      f"bias/se={rec['bias_in_sd']:+.1f} rel={rec['rel_sd']:.3f} pred={rec['rel_sd_predicted']:.3f}",
                      flush=True)
                out.append(rec)
                (OUT / "exponent_grid.json").write_text(json.dumps(out, indent=1))


if __name__ == "__main__":
    main()
