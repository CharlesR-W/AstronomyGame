"""Quick pass of the rung 1 bearing study: baseline study world, negative
controls, withheld-interval forecast, and a small data-budget map.

    uv run python -m analysis.identifiability.geometry.run_quick

Writes results/quick.json and results/map.csv next to this file.
Study worlds only (plain kernel, invented here); not the game.
"""

from __future__ import annotations

import csv
import json
import pathlib
import sys

import numpy as np

from . import core

HERE = pathlib.Path(__file__).parent
RES = HERE / "results"
RES.mkdir(exist_ok=True)


def strip(a):
    return {k: v for k, v in a.items() if k != "per_object"}


def forecast(t, B, frac=0.6):
    """Fit on the first `frac` of epochs, predict the rest.  rms per model."""
    n = int(frac * len(t))
    out = {}
    for name in ("A1", "B", "C"):
        fun = core.MODELS[name][0]
        ps, _ = core.fit_all(t[:n], B[:n], name)
        r = [core.wrap(B[n:, k] - fun(t[n:], ps[k])) for k in range(B.shape[1])]
        out[name] = float(np.sqrt(np.mean(np.square(r))))
    return out


def main(fast=False):
    P = core.home_period()
    sigma = 0.005
    out = {"home_period": P, "sigma": sigma, "note": "study worlds, plain kernel, not the game"}

    # ---- baseline dynamical study world
    pos0, gam, cls = core.make_study_world(1)
    traj = core.simulate(pos0, gam, 8 * P)
    rng = np.random.default_rng(10)
    t = np.linspace(0, 6 * P, 120)
    B = core.log_from_positions(traj.positions(t), sigma, rng)
    a = core.assess(t, B)
    a["classes"] = cls
    out["baseline"] = a
    out["dchi_baseline"] = [a["per_object"]["dchi"][k] for k in a["lock_set"]]
    out["baseline_forecast_rms"] = forecast(t, B)
    near = [k for k, c in enumerate(cls) if c == "near"]
    out["baseline_near_only"] = strip(core.assess(t, B[:, near]))
    out["baseline_near_forecast_rms"] = forecast(t, B[:, near])
    pS, rS = core.fit_A_shared(t, B[:, near])
    out["baseline_near_shared_rate_rms"] = float(np.sqrt(rS.sum() / B[:, near].size))
    (RES / "quick.json").write_text(json.dumps(out, indent=1))

    # ---- withheld object, amplitude: leave-one-out use of the empirical
    # relation (1 - n_k / n_far) = c * eps_k^2 seen among the other objects.
    # Uses only fitted trend rates and amplitudes from the log.
    po = a["per_object"]
    rate, eps = np.array(po["rate_A1"]), np.array(po["eps_A1"])
    far = [k for k, c in enumerate(cls) if c == "far"]
    n_far = np.median(rate[far])
    y = 1.0 - rate / n_far
    loo = []
    for k in near:
        others = [j for j in near if j != k]
        c_fit = float(np.sum(y[others] * eps[others] ** 2) / np.sum(eps[others] ** 4))
        pred = float(np.sqrt(max(y[k], 0.0) / c_fit))
        loo.append({"object": k, "eps_pred": pred, "eps_fit": float(eps[k]), "c_fit": c_fit})
    out["withheld_object_amplitude_loo"] = loo
    out["withheld_object_phase_dchi_near"] = [po["dchi"][k] for k in near]

    # ---- crowded variant: other pair close (11-16 d), stronger near objects
    p2, g2, c2 = core.make_study_world(1, pair_dist=(11.0, 16.0), near_gamma=(0.005, 0.03))
    tr2 = core.simulate(p2, g2, 8 * P)
    B2 = core.log_from_positions(tr2.positions(t), sigma, rng)[:, near]
    out["crowded_near_only"] = strip(core.assess(t, B2))
    out["crowded_near_forecast_rms"] = forecast(t, B2)

    # ---- other seeds of the baseline world (near objects only)
    out["baseline_seeds"] = []
    for sd in (2, 3, 4, 5):
        ps_, gs_, cs_ = core.make_study_world(sd)
        trs = core.simulate(ps_, gs_, 8 * P)
        nr = [k for k, c in enumerate(cs_) if c == "near"]
        Bs = core.log_from_positions(trs.positions(t), sigma, rng)[:, nr]
        s_ = strip(core.assess(t, Bs))
        s_["seed"] = sd
        s_["forecast_rms"] = forecast(t, Bs)
        out["baseline_seeds"].append(s_)

    # ---- negative controls (kinematic)
    for kind in ("independent", "matched_random", "conspiracy", "antiphase"):
        Bk = core.log_from_positions(core.kinematic_positions(t, kind, 3), sigma, rng)
        ak = core.assess(t, Bk)
        out["control_" + kind] = strip(ak)
        out["dchi_control_" + kind] = [ak["per_object"]["dchi"][k] for k in ak["lock_set"]]
        out["control_" + kind + "_forecast_rms"] = forecast(t, Bk)
    (RES / "quick.json").write_text(json.dumps(out, indent=1))

    # ---- small data-budget map on the near objects of the baseline world
    rows = []
    spans = (1.0, 3.0) if fast else (0.6, 1.0, 2.0, 4.0)
    Ns = (30,) if fast else (15, 30, 60, 120)
    sigs = (0.005,) if fast else (0.002, 0.01, 0.03)
    for span in spans:
        for N in Ns:
            for sg in sigs:
                tt = np.linspace(0, span * P, N)
                Bm = core.log_from_positions(traj.positions(tt), sg, np.random.default_rng(N))[:, near]
                try:
                    s = strip(core.assess(tt, Bm))
                except Exception as e:  # keep the map going
                    s = {"error": type(e).__name__}
                rows.append({"span_periods": span, "n_epochs": N, "sigma": sg, **s})
        with open(RES / "map.csv", "w", newline="") as f:
            keys = sorted({k for r in rows for k in r})
            w = csv.DictWriter(f, fieldnames=keys)
            w.writeheader()
            w.writerows(rows)
    (RES / "quick.json").write_text(json.dumps(out, indent=1))
    if not fast:
        figures(out, t, B, cls)
    return out


def figures(out, t, B, cls):
    import matplotlib

    matplotlib.use("Agg")
    import matplotlib.pyplot as plt
    import pandas as pd

    FIG = HERE / "figs"
    FIG.mkdir(exist_ok=True)
    fig, ax = plt.subplots(1, 2, figsize=(10, 3.6))
    P = out["home_period"]
    for k, col in ((0, "C0"), (3, "C1")):
        pA, _ = core.fit_object(t, B[:, k], "A1")
        trend = pA[0] + pA[1] * t
        ax[0].plot(t / P, core.wrap(B[:, k] - trend), ".", color=col, ms=4, label=f"object {k} data minus trend")
        ax[0].plot(t / P, core.model_A1(t, pA) - trend, "-", color=col, lw=1)
    ax[0].set_xlabel("time / home period")
    ax[0].set_ylabel("bearing wobble (rad)")
    ax[0].set_title("Study world: wobble and locked model A1 (lines)")
    ax[0].legend(fontsize=7)
    names = ["baseline", "control_matched_random", "control_conspiracy", "control_antiphase"]
    for i, nm in enumerate(names):
        d = out["dchi_" + nm]
        ax[1].plot(np.full(len(d), i), d, "o", ms=5)
    ax[1].set_xticks(range(len(names)))
    ax[1].set_xticklabels(["study world", "matched,\nrandom phase", "conspiracy", "antiphase"], fontsize=8)
    ax[1].set_ylabel("phase offset from lock, dchi (rad)")
    ax[1].set_ylim(-3.3, 3.3)
    ax[1].set_title("Period-matched objects: phase offset from lock")
    fig.tight_layout()
    fig.savefig(FIG / "wobble_and_lock.png", dpi=130)
    plt.close(fig)

    df = pd.read_csv(RES / "map.csv")
    sigs = sorted(df["sigma"].unique())
    fig, ax = plt.subplots(1, len(sigs), figsize=(4 * len(sigs), 3.4), squeeze=False)
    for i, sg in enumerate(sigs):
        d = df[df["sigma"] == sg]
        piv = d.pivot(index="n_epochs", columns="span_periods", values="lock_log10p")
        ok = d.pivot(index="n_epochs", columns="span_periods", values="prefers_observer_motion")
        im = ax[0, i].imshow(piv.values, origin="lower", aspect="auto", cmap="viridis_r", vmin=-10, vmax=0)
        for (r_, c_), v in np.ndenumerate(ok.values):
            ax[0, i].text(c_, r_, "yes" if str(v) == "True" else "no", ha="center", va="center", color="w", fontsize=8)
        ax[0, i].set_xticks(range(len(piv.columns)))
        ax[0, i].set_xticklabels(piv.columns)
        ax[0, i].set_yticks(range(len(piv.index)))
        ax[0, i].set_yticklabels(piv.index)
        ax[0, i].set_xlabel("span (home periods)")
        ax[0, i].set_ylabel("epochs")
        ax[0, i].set_title(f"sigma = {sg} rad")
        fig.colorbar(im, ax=ax[0, i], label="log10 p (phase lock)")
    fig.suptitle("Study world, 5 near objects: lock significance; text = procedure prefers observer motion", fontsize=9)
    fig.tight_layout()
    fig.savefig(FIG / "budget_map.png", dpi=130)
    plt.close(fig)


if __name__ == "__main__":
    o = main(fast="--fast" in sys.argv)
    for k in ("baseline", "baseline_near_only", "crowded_near_only", "control_independent", "control_matched_random", "control_conspiracy", "control_antiphase"):
        v = o[k]
        print(k, v["prefers_observer_motion"], v["n_detected"], v["n_period_matched"],
              round(v["lock_log10p"], 1), round(v["dBIC_B_minus_A1_lockset"], 1), round(v["rms_A1"], 4), round(v["rms_B"], 4))
    for k, v in o.items():
        if "forecast" in k:
            print(k, {a: round(b, 4) for a, b in v.items()})
    for s_ in o["baseline_seeds"]:
        print("seed", s_["seed"], s_["prefers_observer_motion"], s_["n_period_matched"], round(s_["lock_log10p"], 1),
              round(s_["dBIC_B_minus_A1"], 1), round(s_["rms_A1"], 4), {a: round(b, 4) for a, b in s_["forecast_rms"].items()})
    for l in o["withheld_object_amplitude_loo"]:
        print("loo amplitude", l["object"], round(l["eps_pred"], 4), round(l["eps_fit"], 4), round(l["c_fit"], 3))
    po = o["baseline"]["per_object"]
    print(o["baseline"]["classes"])
    for k in po:
        print(k, np.round(po[k], 4).tolist())
