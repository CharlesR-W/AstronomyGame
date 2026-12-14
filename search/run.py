"""Configuration search runner.

    uv run python -m search.run --n-candidates K --seed S --kernel plain --out DIR \
        [--kernel-factory module:callable] [--contract path] [--quiet] [--t-end T]

Writes DIR/candidates.jsonl (one line per candidate: configuration, metrics,
score) and DIR/summary.json.  With --quiet, prints only counts and score
quantiles; errors are reported as a count, never with their messages.

Python use:  from search.run import run_search;  cands, summary = run_search(...)
"""

from __future__ import annotations

import argparse
import importlib
import json
import os
import time

import numpy as np

from sim.dynamics import PointVortexKernel

from .integrate import IntegrationSettings, long_integrate
from .metrics import compute_metrics
from .sampler import SamplerParams, config_to_jsonable, sample_configuration
from .score import load_contract, score


def load_kernel(name: str = "plain", factory: str | None = None):
    if factory:
        mod, fn = factory.split(":")
        return getattr(importlib.import_module(mod), fn)()
    if name == "plain":
        return PointVortexKernel()
    raise ValueError(f"unknown kernel {name!r}")


def _jsonable(x):
    if isinstance(x, dict):
        return {k: _jsonable(v) for k, v in x.items()}
    if isinstance(x, (list, tuple)):
        return [_jsonable(v) for v in x]
    if isinstance(x, (np.floating, np.integer)):
        return x.item()
    if isinstance(x, np.ndarray):
        return x.tolist()
    return x


def summarize(cands: list[dict]) -> dict:
    ok = [c for c in cands if c.get("error") is None]
    scores = np.array([c["score"] for c in ok]) if ok else np.array([np.nan])
    life = np.array([c["metrics"]["lifetime"] for c in ok]) if ok else np.array([np.nan])
    hor = np.array([c["metrics"]["horizon"] for c in ok]) if ok else np.array([np.nan])
    ends: dict[str, int] = {}
    reasons: dict[str, int] = {}
    for c in ok:
        e = c["metrics"]["end_event"] or "survived"
        ends[e] = ends.get(e, 0) + 1
        for r in c["reasons"]:
            key = r.split(" ")[0] if r[0].isalpha() and r.split(" ")[0] in ("lifetime", "horizon", "lock") else r
            reasons[key] = reasons.get(key, 0) + 1
    q = [0.0, 0.25, 0.5, 0.75, 1.0]
    return {
        "n_candidates": len(cands),
        "n_errors": len(cands) - len(ok),
        "n_eligible": sum(c["eligible"] for c in ok),
        "n_survived_full_run": ends.get("survived", 0),
        "end_events": ends,
        "failed_checks": reasons,
        "score_quantiles": dict(zip(map(str, q), np.quantile(scores, q).round(4).tolist())),
        "lifetime_quantiles": dict(zip(map(str, q), np.quantile(life, q).round(2).tolist())),
        "horizon_quantiles": dict(zip(map(str, q), np.quantile(hor, q).round(2).tolist())),
    }


def run_search(
    n_candidates: int,
    seed: int,
    kernel=None,
    contract: dict | None = None,
    sampler: SamplerParams | None = None,
    settings: IntegrationSettings | None = None,
    horizon_tol: float = 0.005,
    keep_errors: bool = True,
    on_candidate=None,
) -> tuple[list[dict], dict]:
    """Sample, integrate, measure and score candidates; returns (candidates, summary).
    `on_candidate(c)` is called after each candidate (for incremental writing)."""
    kernel = kernel or PointVortexKernel()
    contract = contract if contract is not None else load_contract(None)
    sampler = sampler or SamplerParams()
    settings = settings or IntegrationSettings()
    ss = np.random.SeedSequence(seed)
    cands = []
    for k, child in enumerate(ss.spawn(n_candidates)):
        rng = np.random.default_rng(child)
        t0 = time.time()
        try:
            cfg = sample_configuration(sampler, rng, kernel)
            res = long_integrate(cfg, kernel, settings, rng)
            m = compute_metrics(cfg, res, horizon_tol=horizon_tol, window=lookup_window(contract))
            el, sc, reasons = score(m, contract)
            cands.append(_jsonable({"index": k, "config": config_to_jsonable(cfg), "metrics": m,
                                    "eligible": el, "score": sc, "reasons": reasons,
                                    "wall_s": time.time() - t0, "error": None}))
        except Exception as e:  # noqa: BLE001
            if keep_errors:
                cands.append({"index": k, "error": type(e).__name__, "eligible": False, "score": float("nan")})
        if on_candidate and cands and cands[-1]["index"] == k:
            on_candidate(cands[-1])
    return cands, summarize(cands)


def lookup_window(contract):
    from .score import lookup

    return float(lookup(contract, "span_in_sweep_periods"))


def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument("--n-candidates", type=int, default=8)
    ap.add_argument("--seed", type=int, default=0)
    ap.add_argument("--kernel", default="plain")
    ap.add_argument("--kernel-factory", default=None)
    ap.add_argument("--contract", default=None)
    ap.add_argument("--sampler", default=None, help="JSON file of SamplerParams fields")
    ap.add_argument("--t-end", type=float, default=1000.0)
    ap.add_argument("--rtol", type=float, default=1e-9)
    ap.add_argument("--out", required=True)
    ap.add_argument("--quiet", action="store_true")
    a = ap.parse_args(argv)
    if not a.quiet:
        return _main(a)
    try:
        _main(a)
    except BaseException as e:  # noqa: BLE001  quiet-mode error boundary: no message, no traceback
        if isinstance(e, SystemExit) and e.code in (0, None):
            raise
        import builtins

        name = type(e).__name__ if getattr(builtins, type(e).__name__, None) is type(e) else "Exception"
        print(json.dumps({"error": "search failed", "type": name}))
        raise SystemExit(2) from None


def _main(a):
    kernel = load_kernel(a.kernel, a.kernel_factory)
    sampler = SamplerParams.from_dict(json.load(open(a.sampler))) if a.sampler else SamplerParams()
    settings = IntegrationSettings(t_end=a.t_end, rtol=a.rtol, atol=a.rtol * 1e-2)
    os.makedirs(a.out, exist_ok=True)
    with open(os.path.join(a.out, "candidates.jsonl"), "w") as f:

        def write(c):
            f.write(json.dumps(c) + "\n")
            f.flush()

        cands, summary = run_search(a.n_candidates, a.seed, kernel, load_contract(a.contract), sampler, settings,
                                    on_candidate=write)
    summary["settings"] = {"t_end": a.t_end, "rtol": a.rtol, "seed": a.seed}
    with open(os.path.join(a.out, "summary.json"), "w") as f:
        json.dump(summary, f, indent=1)
    if a.quiet:
        print(json.dumps({k: summary[k] for k in ("n_candidates", "n_errors", "n_eligible", "n_survived_full_run",
                                                   "score_quantiles")}))
    else:
        print(json.dumps(summary, indent=1))


if __name__ == "__main__":
    main()
