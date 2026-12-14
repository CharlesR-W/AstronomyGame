"""Scoring hook: score(metrics, contract) -> (eligible, score, reasons).

Thresholds are looked up by name (see `lookup`) with defaults, so a contract
written elsewhere only needs to use the names listed in DEFAULT_CONTRACT,
either at top level or inside "eligibility", "thresholds" or "search".
Names that the identifiability contract
(analysis/identifiability/scoring_contract.json, v0.1) uses are read
directly; see search/README.md for the mapping.
"""

from __future__ import annotations

import json
import math

DEFAULT_CONTRACT = {
    # search-side requirements
    "min_lifetime_periods": 1000.0,
    "min_horizon_periods": 50.0,
    "min_pairs": 3,  # co-rotating pairs besides home
    "min_singles": 1,
    "min_strength_classes": 2,
    "max_H_rel_drift": 1e-6,
    "max_home_sep_frac_dev": 0.05,
    # names shared with the identifiability contract
    "sigma_rad": 0.005,
    "epochs": 80,
    "span_in_sweep_periods": 4.0,
    "lock_set_min_objects": 4,
    "lock_snr_min": 8.0,
    "eps_max": 0.3,
    "second_harmonic_objects_min": 1,
    "far_reference_objects_min": 2,
    "max_fractional_distance_change_over_span": 0.2,
    "home_rotation_phase_nonuniformity_max_rad": 0.1,
}


def load_contract(path: str | None) -> dict:
    if not path:
        return dict(DEFAULT_CONTRACT)
    with open(path) as f:
        return json.load(f)


def lookup(contract: dict, name: str):
    for sec in (contract, contract.get("eligibility", {}), contract.get("thresholds", {}), contract.get("search", {})):
        if not (isinstance(sec, dict) and name in sec):
            continue
        v = sec[name]
        if isinstance(v, dict):  # v0.2 style: {"value": x, "basis": ...}
            v = v.get("value")
        if isinstance(v, (int, float)) and not isinstance(v, bool):
            return v
    rb = contract.get("recommended_budget", {})
    # identifiability contract stores budget items as {"min":..,"recommended":..}
    alias = {"sigma_rad": "sigma_rad", "epochs": "epochs", "span_in_sweep_periods": "span_in_sweep_periods"}
    if name in alias and isinstance(rb.get(alias[name]), dict):
        v = rb[alias[name]]
        return v.get("recommended", v.get("min"))
    return DEFAULT_CONTRACT[name]


def score(metrics: dict, contract: dict) -> tuple[bool, float, list[str]]:
    c = lambda k: lookup(contract, k)  # noqa: E731
    reasons: list[str] = []
    sigma, N = float(c("sigma_rad")), float(c("epochs"))
    eps = metrics["parallax_sorted"]
    snr = [e * math.sqrt(N / 2) / sigma for e in eps]
    n_lock = sum(1 for e, s in zip(eps, snr) if s >= c("lock_snr_min") and e <= c("eps_max"))
    n_far = sum(1 for s in snr if s <= 1.0)
    h2 = 4 * sigma * math.sqrt(2 / N)
    n_h2 = sum(1 for e in eps if e * e / 2 >= h2)

    checks = [
        (metrics["lifetime"] >= c("min_lifetime_periods"), f"lifetime {metrics['lifetime']:.0f} < {c('min_lifetime_periods')}"),
        (metrics["horizon"] >= c("min_horizon_periods"), f"horizon {metrics['horizon']:.0f} < {c('min_horizon_periods')}"),
        (metrics["n_pairs"] >= c("min_pairs"), "too few pairs"),
        (metrics["n_singles"] >= c("min_singles"), "too few singles"),
        (metrics["n_strength_classes"] >= c("min_strength_classes"), "too few strength classes"),
        (metrics["drift"]["H_rel"] <= c("max_H_rel_drift"), "H drift too large (integration not trusted)"),
        (metrics["home"]["sep_frac_max_dev"] <= c("max_home_sep_frac_dev"), "home pair perturbed"),
        (n_lock >= c("lock_set_min_objects"), f"lock set {n_lock} < {c('lock_set_min_objects')}"),
        (n_far >= c("far_reference_objects_min"), f"far references {n_far} < {c('far_reference_objects_min')}"),
        (n_h2 >= c("second_harmonic_objects_min"), "no object with detectable second harmonic"),
        (metrics["max_frac_D_change_window"] <= c("max_fractional_distance_change_over_span"), "some distance changes too fast"),
        (metrics["home"]["phase_nonuniformity_window_rad"] <= c("home_rotation_phase_nonuniformity_max_rad"), "home rotation non-uniform"),
    ]
    reasons = [msg for ok, msg in checks if not ok]
    eligible = not reasons
    # continuous score in [0, ~1]: fraction of checks passed, plus bonuses for lifetime, horizon and lock set
    frac = sum(ok for ok, _ in checks) / len(checks)
    life = min(1.0, metrics["lifetime"] / c("min_lifetime_periods"))
    hor = min(1.0, metrics["horizon"] / max(c("min_horizon_periods"), 1e-9))
    s = 0.5 * frac + 0.2 * life + 0.2 * hor + 0.1 * min(1.0, n_lock / max(c("lock_set_min_objects"), 1))
    return eligible, float(s), reasons
