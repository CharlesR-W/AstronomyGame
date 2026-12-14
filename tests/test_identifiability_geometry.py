"""Quick checks of the rung 1 bearing study (study worlds only, not the game)."""

import numpy as np

from analysis.identifiability.geometry import core

P = core.home_period()
T = np.linspace(0, 3 * P, 45)
SIGMA = 0.005


def _near_log(seed=1):
    pos0, gam, cls = core.make_study_world(seed)
    traj = core.simulate(pos0, gam, 3 * P)
    B = core.log_from_positions(traj.positions(T), SIGMA, np.random.default_rng(0))
    near = [k for k, c in enumerate(cls) if c == "near"]
    return B[:, near]


def test_exact_parallax_formula_matches_observation_channel():
    # Observer on a circle about the origin, partner opposite, one static target.
    a, D, phi, om = 0.5, 6.0, 1.1, 2 * np.pi / P
    pos = np.zeros((len(T), 3, 2))
    pos[:, 0] = a * np.stack([np.cos(om * T), np.sin(om * T)], axis=1)
    pos[:, 1] = -pos[:, 0]
    pos[:, 2] = [D * np.cos(phi), D * np.sin(phi)]
    b = core.log_from_positions(pos, 0.0, np.random.default_rng(0))[:, 0]
    model = core.model_A1(T, [phi - np.pi, -om, a / D])
    assert np.max(np.abs(core.wrap(b - model))) < 1e-9


def test_study_world_prefers_observer_motion():
    a = core.assess(T, _near_log())
    assert a["prefers_observer_motion"]
    assert a["n_period_matched"] >= 4
    assert a["max_abs_dchi_matched"] < 0.1


def test_negative_controls_prefer_the_rival():
    rng = np.random.default_rng(1)
    for kind in ("independent", "matched_random"):
        B = core.log_from_positions(core.kinematic_positions(T, kind, 3), SIGMA, rng)
        assert not core.assess(T, B)["prefers_observer_motion"], kind


def test_conspiracy_is_degenerate():
    # Synchronised, partner-aligned epicycles cannot be told from observer motion.
    B = core.log_from_positions(core.kinematic_positions(T, "conspiracy", 3), SIGMA, np.random.default_rng(2))
    assert core.assess(T, B)["prefers_observer_motion"]
