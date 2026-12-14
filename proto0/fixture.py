"""OPEN FIXTURE WORLD - not the game.

A small plain point-vortex world for tests and for trying the harness.
Everything here is open; nothing about it says anything about the game.
"""

from __future__ import annotations

import numpy as np

from sim.dynamics import PointVortexKernel, integrate
from sim.observer import Clock, observe_at_readings, quantize_readings
from sim.protocol import ObservationError

LABELS = ["fx-k", "fx-q", "fx-b", "fx-w", "fx-m", "fx-z"]


class FixtureWorld:
    """Open fixture world (NOT the game) implementing WorldInterface."""

    name = "open fixture world (not the game)"
    tick = 0.01
    reading_min = 0.0
    reading_max = 40.0
    budget = 300

    def __init__(self):
        self._traj = None
        self._clock = Clock(rate=1.0, amp=0.02, period=7.0)

    def _trajectory(self):
        if self._traj is None:
            pos0 = np.array([[0.0, 0.0], [0.5, 0.0], [4.0, 1.0], [-3.0, 5.0], [6.0, -6.0], [-9.0, -2.0]])
            gam = np.array([1.0, 1.0, 0.8, -0.6, 1.5, 2.0])
            self._traj = integrate(pos0, gam, PointVortexKernel(), (0.0, 41.0), rtol=1e-9, atol=1e-11)
        return self._traj

    def observe(self, readings):
        try:
            r = np.asarray(list(readings), dtype=float)
        except (TypeError, ValueError):
            raise ObservationError("readings must be numbers") from None
        if r.size == 0:
            return []
        if not np.all(np.isfinite(r)):
            raise ObservationError("readings must be finite numbers")
        idx = quantize_readings(r, self.tick)
        if idx.min() * self.tick < self.reading_min - 1e-9 or idx.max() * self.tick > self.reading_max + 1e-9:
            raise ObservationError(f"readings must lie in [{self.reading_min}, {self.reading_max}]")
        return observe_at_readings(
            self._trajectory(), r, self.tick, seed=12345, observer=0, partner=1,
            sigma_bearing=1e-3, sigma_intensity_frac=0.02, clock=self._clock, ids=LABELS,
            min_intensity=0.02,
        )

    def public_briefing(self) -> dict:
        return {
            "world": "OPEN FIXTURE WORLD (not the game)",
            "tick": self.tick,
            "reading_min": self.reading_min,
            "reading_max": self.reading_max,
            "budget": self.budget,
            "units": "time in clock readings; bearing in radians in (-pi, pi]; intensity in arbitrary units",
        }


def open_fixture() -> FixtureWorld:
    return FixtureWorld()
