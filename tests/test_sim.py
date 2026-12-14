import numpy as np

from sim.dynamics import CallableKernel, PointVortexKernel, integrate, invariants, velocities
from sim.observer import Clock, emit_log, true_observables

PV = PointVortexKernel()


def test_equal_pair_period():
    gamma, d = 1.7, 0.8
    pos0 = np.array([[-d / 2, 0.0], [d / 2, 0.0]])
    period = 4 * np.pi**2 * d**2 / (2 * gamma)
    traj = integrate(pos0, np.array([gamma, gamma]), PV, (0, period))
    assert np.allclose(traj.positions(period), pos0, atol=1e-8)
    assert np.allclose(traj.positions(period / 2), -pos0, atol=1e-8)


def test_unequal_pair_period_depends_on_total_strength():
    d = 1.0
    pos0 = np.array([[0.0, 0.0], [d, 0.0]])
    g = np.array([0.5, 2.5])
    period = 4 * np.pi**2 * d**2 / g.sum()
    traj = integrate(pos0, g, PV, (0, period))
    assert np.allclose(traj.positions(period), pos0, atol=1e-8)


def test_opposite_pair_translates():
    gamma, d = 2.0, 0.5
    pos0 = np.array([[0.0, 0.0], [d, 0.0]])
    traj = integrate(pos0, np.array([gamma, -gamma]), PV, (0, 3.0))
    p = traj.positions(3.0)
    speed = gamma / (2 * np.pi * d)
    assert np.allclose(np.hypot(*(p[0] - pos0[0])), speed * 3.0, rtol=1e-8)
    assert np.allclose(p[1] - p[0], pos0[1] - pos0[0], atol=1e-8)


def test_invariants_conserved_many_body():
    rng = np.random.default_rng(3)
    pos0 = rng.normal(size=(7, 2)) * 3
    g = rng.uniform(0.5, 2.0, size=7) * rng.choice([-1, 1], size=7)
    traj = integrate(pos0, g, PV, (0, 50.0))
    assert traj.success
    drift = traj.invariant_drift()
    assert drift["H_rel"] < 1e-7
    assert max(drift["Px"], drift["Py"], drift["L"]) < 1e-6


def test_custom_kernel_conserves_invariants():
    # f(r) = r^-1.5 / (2 pi), G(r) = -2 r^-0.5 / (2 pi)
    k = CallableKernel(lambda r: r**-1.5 / (2 * np.pi), lambda r: -2 * r**-0.5 / (2 * np.pi))
    rng = np.random.default_rng(5)
    pos0 = rng.normal(size=(5, 2)) * 2
    g = rng.uniform(0.5, 2.0, size=5)
    traj = integrate(pos0, g, k, (0, 30.0))
    drift = traj.invariant_drift()
    assert drift["H_rel"] < 1e-7 and drift["L"] < 1e-6


def test_velocity_is_transverse_for_two_bodies():
    pos = np.array([[0.0, 0.0], [1.0, 0.0]])
    v = velocities(pos, np.array([1.0, 1.0]), PV)
    assert np.allclose(v[:, 0], 0.0) and v[1, 1] > 0 > v[0, 1]


def test_bearings_invariant_under_common_rotation():
    rng = np.random.default_rng(1)
    pos = rng.normal(size=(4, 6, 2))
    c, s = np.cos(0.7), np.sin(0.7)
    rot = pos @ np.array([[c, -s], [s, c]]).T
    b1, d1 = true_observables(pos, 0, 1)
    b2, d2 = true_observables(rot, 0, 1)
    assert np.allclose(np.nan_to_num(b1), np.nan_to_num(b2)) and np.allclose(np.nan_to_num(d1), np.nan_to_num(d2))
    assert np.allclose(b1[:, 1], 0.0)


def test_emit_log_shape_and_clock():
    pos0 = np.array([[-0.5, 0.0], [0.5, 0.0], [6.0, 2.0]])
    traj = integrate(pos0, np.array([1.0, 1.0, 0.3]), PV, (0, 10.0))
    ts = np.linspace(0, 10, 21)
    rows = emit_log(traj, ts, 0, 1, sigma_bearing=1e-3, clock=Clock(rate=1.001, offset=5.0))
    assert len(rows) == 2 * len(ts)
    assert rows[0]["time"] == 5.0 and set(rows[0]) == {"time", "object", "bearing", "intensity"}
    partner_rows = [r for r in rows if r["object"] == 1]
    assert all(r["bearing"] == 0.0 for r in partner_rows)


def test_clock_inverts():
    c = Clock(rate=1.0003, offset=2.0, amp=0.05, period=7.0, phase=0.4)
    t = np.linspace(0, 100, 501)
    assert np.allclose(c.true_time(c.read(t)), t, atol=1e-10)


def test_protocol_observation_is_deterministic_and_batch_independent():
    from sim.observer import observe_at_readings

    pos0 = np.array([[-0.5, 0.0], [0.5, 0.0], [6.0, 2.0], [-9.0, 4.0]])
    traj = integrate(pos0, np.array([1.0, 1.0, 0.3, 0.6]), PV, (0, 40.0))
    kw = dict(tick=0.01, seed=11, observer=0, partner=1, sigma_bearing=1e-3, sigma_intensity_frac=0.02,
              clock=Clock(rate=1.001, amp=0.01, period=5.0))
    whole = observe_at_readings(traj, np.arange(1.0, 30.0, 0.5), **kw)
    part = observe_at_readings(traj, np.arange(10.0, 20.0, 0.5), **kw)
    sub = [r for r in whole if 10.0 - 1e-9 <= r["time"] < 20.0 - 1e-9]
    assert part == sub
    assert observe_at_readings(traj, [3.0, 3.0, 3.004], **kw) == observe_at_readings(traj, [3.0], **kw)
    noisy = np.array([r["bearing"] for r in whole if r["object"] == 2])
    clean = np.array([r["bearing"] for r in observe_at_readings(traj, np.arange(1.0, 30.0, 0.5), **{**kw, "sigma_bearing": 0.0}) if r["object"] == 2])
    resid = noisy - clean
    assert 5e-4 < resid.std() < 2e-3 and abs(resid.mean()) < 5e-4


def test_clock_inversion_is_exact_and_batch_independent():
    c = Clock(amp=0.155)  # strongly non-linear but monotone
    r = np.array([0.535, 0.87, 100.0, -3.2])
    t = c.true_time(r)
    assert np.allclose(c.read(t), r, atol=1e-12)
    for k in range(len(r)):
        assert c.true_time(r[k : k + 1])[0] == t[k]
    import pytest

    with pytest.raises(ValueError):
        Clock(amp=0.2)
