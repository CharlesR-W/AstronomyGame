"""Tests of the sealed world's public door.

Assertions compare against thresholds through plain booleans, so that a
failure prints no hidden value.  Only the early part of the reading range is
touched, to keep the file quick when the cache is cold.
"""

import math
import time

import numpy as np
import pytest

from sim.protocol import ObservationError, WorldInterface
from world import open_world

EARLY = 6000.0  # readings; a small early stretch of the range


@pytest.fixture(scope="module")
def w():
    return open_world()


def _early(n, seed=0):
    rng = np.random.default_rng(seed)
    return np.sort(rng.uniform(0.0, EARLY, n))


def test_conforms(w):
    assert isinstance(w, WorldInterface)
    b = w.public_briefing()
    assert set(b) >= {"tick", "reading_min", "reading_max", "budget", "columns"}
    assert set(b["columns"]) == {"time", "object", "bearing", "intensity"}
    assert b["tick"] == w.tick and b["budget"] == w.budget
    assert w.reading_max > w.reading_min and w.tick > 0 and w.budget > 0


def test_rows_wellformed(w):
    rows = w.observe(_early(30))
    ok = len(rows) > 0 and all(set(r) == {"time", "object", "bearing", "intensity"} for r in rows)
    assert ok, "rows malformed"
    ok = all(-math.pi < r["bearing"] <= math.pi and r["intensity"] > 0 and math.isfinite(r["intensity"]) for r in rows)
    assert ok, "bearing or intensity out of range"
    ok = all(abs(r["time"] / w.tick - round(r["time"] / w.tick)) < 1e-9 for r in rows)
    assert ok, "time not on the tick grid"
    ok = all(isinstance(r["object"], str) for r in rows)
    assert ok, "labels must be opaque strings"
    zero = [r for r in rows if r["bearing"] == 0.0]
    ok = len({r["object"] for r in zero}) == 1 and len(zero) == len({r["time"] for r in rows})
    assert ok, "exactly one object (the partner) should have bearing 0 at every epoch"


def test_deterministic_and_batch_independent(w):
    r = _early(40, seed=1)
    a = w.observe(r)
    b = w.observe(r[::-1])
    c = w.observe(r[:17]) + w.observe(r[17:])
    d = open_world().observe(list(r) + list(r[:5]))
    key = lambda row: (row["time"], row["object"])
    ok = a == b and sorted(a, key=key) == sorted(c, key=key) and a == d
    assert ok, "observations depend on batching or repetition"


def test_range_errors_do_not_leak(w):
    bad = [[w.reading_min - 10 * w.tick], [w.reading_max + 10 * w.tick], [float("nan")], [float("inf")], [[1.0, 2.0]], ["x"]]
    for req in bad:
        with pytest.raises(ObservationError) as e:
            w.observe(req)
        msg = str(e.value)
        allowed = msg
        toks = sorted((f"{w.reading_min:g}", f"{w.reading_max:g}", f"{w.tick:g}", "200000"), key=len, reverse=True)
        for tok in toks:
            allowed = allowed.replace(tok, "")
        ok = not any(ch.isdigit() for ch in allowed)
        assert ok, "error message contains a number that is not a public limit"
    assert w.observe([]) == []
    ok = len(w.observe([w.reading_min])) > 0
    assert ok, "the first reading should be answerable"


def test_seeded_sibling_differs(w):
    s = open_world(seed=3)
    assert isinstance(s, WorldInterface)
    ok = {r["object"] for r in s.observe([0.0])} != {r["object"] for r in w.observe([0.0])}
    assert ok, "sibling world should not share labels"


def test_invariants_conserved(w):
    from sim.dynamics import invariants

    inst, traj = w._i, w._traj
    t = np.asarray(inst.clock.true_time(np.linspace(0.0, EARLY, 60)))
    vals = [invariants(p, inst.gammas, inst.kernel) for p in traj.positions(t)]
    i, j = np.triu_indices(len(inst.gammas), k=1)
    scale_h = float(np.sum(np.abs(inst.gammas[i] * inst.gammas[j])))
    scale_p = float(np.sum(np.abs(inst.gammas)) * np.max(np.abs(inst.pos0)))
    scale_l = float(np.sum(np.abs(inst.gammas) * (inst.pos0**2).sum(axis=1)))
    for k, scale in (("H", scale_h), ("Px", scale_p), ("Py", scale_p), ("L", scale_l)):
        v = np.array([d[k] for d in vals])
        ok = bool(np.max(np.abs(v - v[0])) < 1e-7 * scale)
        assert ok, f"invariant {k} drifts by more than 1e-7 of its scale"


def test_kernel_potential_matches_speed(w):
    k = w._i.kernel
    r = np.geomspace(1e-2, 1e4, 200)
    h = 1e-5 * r
    num = (k.potential(r + h) - k.potential(r - h)) / (2 * h)
    ok = bool(np.all(np.abs(num / k.speed(r) - 1.0) < 1e-6)) and bool(np.all(k.speed(r) > 0))
    assert ok, "kernel potential is not an antiderivative of a positive speed"


def test_observe_is_fast_once_cached(w):
    r = _early(300, seed=2)
    w.observe(r)
    t0 = time.perf_counter()
    open_world().observe(r)
    ok = time.perf_counter() - t0 < 3.0
    assert ok, "a cached request of 300 epochs took more than 3 s"
