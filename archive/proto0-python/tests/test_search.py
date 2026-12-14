import json

import numpy as np

from search.integrate import IntegrationSettings, long_integrate
from search.metrics import compute_metrics
from search.run import load_kernel, run_search
from search.sampler import SamplerParams, home_gamma, sample_configuration
from search.score import DEFAULT_CONTRACT, lookup, score
from sim.dynamics import PointVortexKernel

PV = PointVortexKernel()


def test_home_gamma_gives_unit_period():
    cfg = {"pos": np.array([[-0.5, 0.0], [0.5, 0.0]]), "gammas": np.full(2, home_gamma(PV)),
           "groups": [{"kind": "home", "members": [0, 1], "class": 1.0, "sign": 1}], "observer": 0, "partner": 1}
    res = long_integrate(cfg, PV, IntegrationSettings(t_end=1.0, sample_dt=0.25, chunk=1.0))
    assert np.allclose(res["pos"][-1], cfg["pos"], atol=1e-7)


def test_sampler_is_hierarchical_and_seeded():
    p = SamplerParams()
    a = sample_configuration(p, np.random.default_rng(3), PV)
    b = sample_configuration(p, np.random.default_rng(3), PV)
    assert np.array_equal(a["pos"], b["pos"])
    kinds = [g["kind"] for g in a["groups"]]
    assert kinds[0] == "home" and "single" in kinds and kinds.count("pair") >= p.n_pairs[0]


def test_metrics_and_score_short_run():
    cfg = sample_configuration(SamplerParams(n_pairs=(2, 2), n_singles=(1, 1), dist_range=(10, 40)),
                               np.random.default_rng(0), PV)
    res = long_integrate(cfg, PV, IntegrationSettings(t_end=5.0))
    m = compute_metrics(cfg, res)
    assert m["lifetime"] == 5.0 and m["end_event"] is None
    assert m["drift"]["H_rel"] < 1e-7
    assert abs(m["home"]["period_mean"] - 1) < 0.1
    el, s, reasons = score(m, DEFAULT_CONTRACT)
    assert not el and any("lifetime" in r for r in reasons) and 0 <= s <= 1


def test_early_termination():
    # an opposite-sign pair labelled as bound translates away: the run must stop early
    g = home_gamma(PV)
    pos = np.array([[-0.5, 0.0], [0.5, 0.0], [20.0, -0.5], [20.0, 0.5], [20.0, -5.0]])
    cfg = {"pos": pos, "gammas": np.array([g, g, g, -g, 0.01 * g]),
           "groups": [{"kind": "home", "members": [0, 1]}, {"kind": "pair", "members": [2, 3]},
                      {"kind": "single", "members": [4]}], "observer": 0, "partner": 1}
    res = long_integrate(cfg, PV, IntegrationSettings(t_end=50.0, close_frac=0.3))
    assert res["reason"] in ("close_approach", "ejection") and res["t_stop"] < 50.0


def test_contract_lookup_reads_nested_and_budget():
    c = {"eligibility": {"lock_snr_min": 3.0}, "recommended_budget": {"epochs": {"min": 40, "recommended": 60}}}
    assert lookup(c, "lock_snr_min") == 3.0
    assert lookup(c, "epochs") == 60
    assert lookup(c, "min_lifetime_periods") == DEFAULT_CONTRACT["min_lifetime_periods"]


def test_runner_function_and_factory(tmp_path):
    k = load_kernel(factory="sim.dynamics:PointVortexKernel")
    cands, summary = run_search(2, 0, k, settings=IntegrationSettings(t_end=2.0),
                                sampler=SamplerParams(n_pairs=(1, 1), dist_range=(10, 30)))
    assert summary["n_candidates"] == 2 and summary["n_errors"] == 0
    json.dumps(cands)


def test_windows_cover_every_start_with_full_span():
    from search.metrics import _windows

    t = np.arange(0, 20.0001, 0.25)
    w = _windows(t, 4.0)
    assert len(w) == len(t) - 16  # every start that has a complete window
    assert all(abs(t[e - 1] - t[s] - 4.0) < 1e-9 for s, e in w)


def test_distance_change_metric_matches_brute_force():
    cfg = sample_configuration(SamplerParams(n_pairs=(2, 2), n_singles=(1, 1), dist_range=(8, 20)),
                               np.random.default_rng(3), PV)
    res = long_integrate(cfg, PV, IntegrationSettings(t_end=12.0))
    m = compute_metrics(cfg, res, window=4.0)
    t, P = res["t"], res["pos"]
    best = 0.0
    for j in range(2, P.shape[1]):  # skip observer (0) and partner (1)
        D = np.hypot(*(P[:, j] - P[:, 0]).T)
        for i in range(len(t)):
            sel = (t >= t[i]) & (t <= t[i] + 4.0 + 1e-9)
            if t[sel][-1] < t[i] + 4.0 - 1e-9:
                continue
            seg = D[sel]
            best = max(best, (seg.max() - seg.min()) / np.median(seg))
    assert abs(m["max_frac_D_change_window"] - best) < 1e-12


def test_quiet_mode_hides_setup_errors(tmp_path):
    import subprocess
    import sys

    r = subprocess.run([sys.executable, "-m", "search.run", "--quiet", "--n-candidates", "1",
                        "--kernel-factory", "no_such_module_xyz:make", "--out", str(tmp_path / "o")],
                       capture_output=True, text=True, cwd=str(__import__("pathlib").Path(__file__).parents[1]))
    out = r.stdout + r.stderr
    assert r.returncode != 0
    assert "Traceback" not in out and "no_such_module_xyz" not in out and str(tmp_path) not in out
    assert len(out.strip().splitlines()) == 1


def test_contract_lookup_reads_value_objects():
    c = {"eligibility": {"lock_snr_min": {"value": 6.0, "basis": "measured"}}}
    assert lookup(c, "lock_snr_min") == 6.0
