"""Per-candidate metrics from a `long_integrate` result.

All lengths in initial home separations, times in home periods.  The
observer is home member `cfg["observer"]`, the bearing reference is
`cfg["partner"]`.
"""

from __future__ import annotations

import numpy as np

from sim.observer import true_observables, wrap_angle


def _ang_rate(dr, dv):
    return (dr[..., 0] * dv[..., 1] - dr[..., 1] * dv[..., 0]) / (dr**2).sum(-1)


def _windows(t, window, eps=1e-9):
    """(start, stop) index slices of every complete window [t_s, t_s + window]
    starting at each sample, using the actual timestamps.  If the run is
    shorter than one window, the whole run is the single window."""
    t = np.asarray(t)
    stops = np.searchsorted(t, t + window + eps, side="right")
    out = [(i, int(e)) for i, e in enumerate(stops) if t[e - 1] >= t[i] + window - eps]
    return out or [(0, len(t))]


def _phase_nonuniformity(t, dr, window):
    ph = np.unwrap(np.arctan2(dr[:, 1], dr[:, 0]))
    worst = 0.0
    for s0, e0 in _windows(t, window):
        tt, pp = t[s0:e0], ph[s0:e0]
        if len(tt) < 3:
            continue
        c = np.polyfit(tt, pp, 1)
        worst = max(worst, float(np.max(np.abs(pp - np.polyval(c, tt)))))
    return worst


def compute_metrics(cfg: dict, res: dict, horizon_tol: float = 0.005, window: float = 4.0) -> dict:
    t, P, Q, V = res["t"], res["pos"], res["twin"], res["vel"]
    o, p = cfg["observer"], cfg["partner"]
    n = P.shape[1]
    groups = cfg["groups"]

    # ---- hierarchy: every co-rotating pair (home included) must stay mutual nearest neighbours
    dist = np.hypot(*(P[:, :, None, :] - P[:, None, :, :]).transpose(3, 0, 1, 2))
    dist[:, np.arange(n), np.arange(n)] = np.inf
    nn = dist.argmin(-1)  # (T, N)
    broken_at, broken_kind = None, None
    for g in groups:
        if g["kind"] not in ("home", "pair"):
            continue
        a, b = g["members"]
        bad = (nn[:, a] != b) | (nn[:, b] != a)
        if bad.any():
            k = int(np.argmax(bad))
            if broken_at is None or t[k] < broken_at:
                broken_at, broken_kind = float(t[k]), "exchange"
    lifetime = res["t_stop"]
    end_event = None if res["reason"] == "completed" else res["reason"]
    if broken_at is not None and broken_at <= lifetime:
        lifetime, end_event = broken_at, broken_kind
    k_life = int(np.searchsorted(t, lifetime, side="right"))  # samples within the intact hierarchy
    k_life = max(k_life, 2)

    # ---- pair census (within lifetime)
    pairs = []
    for g in groups:
        if g["kind"] not in ("home", "pair", "translating"):
            continue
        a, b = g["members"]
        dr = P[:k_life, b] - P[:k_life, a]
        dv = V[:k_life, b] - V[:k_life, a]
        sep = np.hypot(*dr.T)
        om = _ang_rate(dr, dv)
        c = 0.5 * (P[:k_life, a] + P[:k_life, b])
        pairs.append({
            "kind": g["kind"], "class": g["class"], "sign": g["sign"],
            "sep_mean": float(sep.mean()), "sep_frac_var": float((sep.max() - sep.min()) / sep.mean()),
            "period": float(2 * np.pi / abs(om.mean())) if om.mean() != 0 else float("inf"),
            "period_stability": float(om.std() / abs(om.mean())) if om.mean() != 0 else float("nan"),
            "centre_drift": float(np.hypot(*(c[-1] - c[0]))),
        })

    # ---- view from the observer (within lifetime)
    bear, D = true_observables(P[:k_life], o, p)
    rel = P[:k_life] - P[:k_life, o : o + 1]
    relv = V[:k_life] - V[:k_life, o : o + 1]
    with np.errstate(invalid="ignore", divide="ignore"):
        rate_inertial = _ang_rate(rel, relv)  # (T, N)
    rate_rel = rate_inertial - rate_inertial[:, p : p + 1]
    home_sep = np.hypot(*(P[:k_life, p] - P[:k_life, o]).T)
    d_home = float(home_sep.mean())
    tw = t[:k_life]
    wins = _windows(tw, window)
    objects = []
    for j in range(n):
        if j == o:
            continue
        Dj = D[:, j]
        med = float(np.median(Dj))
        # largest fractional distance change over any window of length `window`
        fr = 0.0
        for s0, e0 in wins:
            seg = Dj[s0:e0]
            fr = max(fr, float((seg.max() - seg.min()) / np.median(seg)))
        objects.append({
            "id": j, "D_min": float(Dj.min()), "D_median": med, "D_max": float(Dj.max()),
            "parallax": d_home / (2 * med),
            "frac_D_change_window": fr,
            "rate_inertial_median": float(np.median(rate_inertial[:, j])),
            "rate_rel_partner_q05_q50_q95": [float(x) for x in np.quantile(rate_rel[:, j], [0.05, 0.5, 0.95])],
            "is_partner": j == p,
        })

    # ---- home pair perturbation
    om_h = rate_inertial[:, p]
    s0 = home_sep[0]
    home = {
        "sep_frac_max_dev": float(np.max(np.abs(home_sep - s0)) / s0),
        "sep_frac_std": float(home_sep.std() / home_sep.mean()),
        "rate_frac_std": float(om_h.std() / abs(om_h.mean())),
        # max deviation of the home-pair angle from uniform rotation within any
        # window of `window` periods (linear fit per window, half-overlapping)
        "phase_nonuniformity_window_rad": _phase_nonuniformity(tw, P[:k_life, p] - P[:k_life, o], window),
        "period_mean": float(2 * np.pi / abs(om_h.mean())),
    }

    # ---- prediction horizon from twins (whole run, not just lifetime)
    bP, _ = true_observables(P, o, p)
    bQ, _ = true_observables(Q, o, p)
    db = np.nanmax(np.abs(wrap_angle(bP - bQ)), axis=1)
    over = db > horizon_tol
    horizon = float(t[np.argmax(over)]) if over.any() else float(res["t_stop"])
    horizon_censored = not bool(over.any())
    dpos = np.sqrt(np.mean((P - Q) ** 2, axis=(1, 2)))
    good = dpos > 0
    lyap = float(np.polyfit(t[good], np.log(dpos[good]), 1)[0]) if good.sum() > 3 else float("nan")

    bound_objs = [x for x in objects if not x["is_partner"]]
    return {
        "lifetime": float(lifetime),
        "end_event": end_event,
        "t_run": float(res["t_stop"]),
        "termination": res["reason"],
        "n_objects": int(n),
        "n_pairs": sum(g["kind"] == "pair" for g in groups),
        "n_singles": sum(g["kind"] == "single" for g in groups),
        "n_translating": sum(g["kind"] == "translating" for g in groups),
        "n_strength_classes": len({g["class"] for g in groups if g["kind"] != "home"}),
        "pairs": pairs,
        "objects": objects,
        "home": home,
        "horizon": horizon,
        "horizon_censored": horizon_censored,
        "horizon_tol_rad": horizon_tol,
        "twin_offset": res["twin_offset"],
        "divergence_rate": lyap,
        "parallax_sorted": sorted((x["parallax"] for x in bound_objs), reverse=True),
        "D_median_sorted": sorted(x["D_median"] for x in bound_objs),
        "max_frac_D_change_window": max((x["frac_D_change_window"] for x in bound_objs), default=0.0),
        "drift": res["drift"],
        "nfev": res["nfev"],
    }
