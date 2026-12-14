"""Quick checks of the rung 3 demo models (study world, plain kernel)."""

import numpy as np

from analysis.rung3 import demo
from sim.dynamics import PointVortexKernel, velocities


def test_class_a_matches_sim_for_plain_kernel():
    rng = np.random.default_rng(0)
    pos = rng.normal(size=(5, 2)) * 3
    v = demo.rhs_a(pos.ravel(), 1 / (2 * np.pi), 1.0).reshape(5, 2)
    assert np.allclose(v, velocities(pos, demo.GAM, PointVortexKernel()))


def test_class_b1_equal_opposite_pair_runs_away_along_its_line():
    gam_saved = demo.GAM
    try:
        demo.GAM = np.array([1.0, -1.0])
        y = np.array([0.0, 0.0, 1.0, 0.0, 0, 0, 0, 0])
        acc = demo.rhs_b(y, 1.0, 2.0)[4:].reshape(2, 2)
        assert np.allclose(acc[0], acc[1])  # same acceleration: separation fixed
        assert abs(acc[0, 1]) < 1e-12 and abs(acc[0, 0]) > 0  # along the line
    finally:
        demo.GAM = gam_saved
