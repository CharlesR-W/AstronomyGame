"""Quick checks for the intensity identifiability study (study world, not the game)."""

import numpy as np

from analysis.identifiability.intensity.exponent import predicted_rel_sd, run
from analysis.identifiability.intensity.strength_slope import budget_pass, ols_decision, simulate


def test_exponent_recovered_induced_and_power():
    r = run(100, 3.0, 0.003, 0.01, "induced", seed=0)
    assert abs(r["p"] - 1.0) < 0.08
    assert abs(r["eps"] - r["eps_true"]) < 0.005
    assert abs(r["omega_hat"] - 1.0 / np.pi) < 1e-3
    r = run(100, 3.0, 0.003, 0.01, "brightness p=2", seed=1)
    assert abs(r["p"] - 2.0) < 0.1


def test_predicted_error_formula():
    assert np.isclose(predicted_rel_sd(100, 1.0, 0.5 / 6, 0.003, 0.03), 0.0511, atol=5e-4)


def test_strength_slope_tests_separate_hypotheses():
    rng = np.random.default_rng(0)
    x1, y1 = simulate(10, "induced", 0.05, 0.05, 4.0, 1.0, rng, 400)
    x0, y0 = simulate(10, "independent", 0.05, 0.05, 4.0, 1.0, rng, 400)
    assert budget_pass(x1, y1, 0.05, 0.05).mean() > 0.9
    assert budget_pass(x0, y0, 0.05, 0.05).mean() < 0.05
    assert ols_decision(x1, y1)[0].mean() > 0.95  # slope 0 rejected under induced


def test_ols_attenuation_matches_prediction():
    rng = np.random.default_rng(1)
    x, y = simulate(200, "induced", 0.05, 0.05, 2.0, 0.0, rng, 200)
    xm, ym = x.mean(1, keepdims=True), y.mean(1, keepdims=True)
    b = (((x - xm) * (y - ym)).sum(1) / ((x - xm) ** 2).sum(1)).mean()
    vx = np.log(2.0) ** 2 / 12
    assert abs(b - vx / (vx + 0.05**2)) < 0.01
