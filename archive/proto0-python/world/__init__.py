"""The sealed game world.  Public door: `open_world`.

Do not read anything under `world/sealed/`; see `world/README.md`.
"""

from __future__ import annotations

import math
from typing import Sequence

import numpy as np

from sim.observer import induced_speed_law_for, observe_at_readings
from sim.protocol import ObservationError

__all__ = ["open_world"]

_MAX_BATCH = 200_000


class _World:
    """Implements `sim.protocol.WorldInterface`."""

    def __init__(self, seed=None):
        from .sealed import instance as _inst
        from .sealed.trajectory import PiecewiseTrajectory

        self._i = _inst.build_instance(seed)
        self._m = _inst
        self._traj = PiecewiseTrajectory(self._i).as_trajectory()
        self._law = induced_speed_law_for(self._i.kernel)
        self.tick = float(_inst.TICK)
        self.reading_min = float(_inst.READING_MIN)
        self.reading_max = float(_inst.READING_MAX)
        self.budget = int(_inst.BUDGET)

    def __repr__(self):
        return "<sealed world>"

    def observe(self, readings: Sequence[float]) -> list[dict]:
        try:
            arr = np.atleast_1d(np.asarray(readings, dtype=float))
        except (TypeError, ValueError):
            raise ObservationError("readings must be a sequence of numbers") from None
        if arr.ndim != 1:
            raise ObservationError("readings must be a flat sequence of numbers")
        if arr.size == 0:
            return []
        if arr.size > _MAX_BATCH:
            raise ObservationError(f"at most {_MAX_BATCH} readings per request")
        if not np.all(np.isfinite(arr)):
            raise ObservationError("readings must be finite numbers")
        q = np.rint(arr / self.tick) * self.tick
        if q.min() < self.reading_min or q.max() > self.reading_max:
            raise ObservationError(
                f"readings must lie in [{self.reading_min:g}, {self.reading_max:g}] after rounding to the tick ({self.tick:g})"
            )
        m = self._m
        try:
            return observe_at_readings(
                self._traj,
                q,
                self.tick,
                self._i.noise_seed,
                m.OBSERVER,
                m.PARTNER,
                intensity_law=self._law,
                sigma_bearing=m.SIGMA_BEARING,
                sigma_intensity_frac=m.SIGMA_INTENSITY_FRAC,
                clock=self._i.clock,
                ids=self._i.labels,
                min_intensity=m.MIN_INTENSITY,
            )
        except ObservationError:
            raise
        except Exception:
            raise ObservationError("the world could not answer this request (internal error; nothing about the request is at fault)") from None

    def public_briefing(self) -> dict:
        return {
            "tick": self.tick,
            "reading_min": self.reading_min,
            "reading_max": self.reading_max,
            "budget": self.budget,
            "columns": {
                "time": "the clock reading you asked for, rounded to a whole number of ticks; it is your clock's reading, not a guaranteed uniform time",
                "object": "a persistent label for one object; labels are arbitrary and carry no meaning or ordering",
                "bearing": "direction to the object in radians in (-pi, pi], measured from the direction of your partner (the partner's own bearing is 0 by definition); the sense of positive angle is fixed but not told",
                "intensity": "a positive scalar strength of the object's signal as received, in arbitrary fixed units; how it depends on the object and its distance is not told",
            },
            "notes": [
                "One reading gives one whole-sky snapshot: one row per object visible at that moment.",
                "The same reading always returns the same rows; repeating a reading does not reduce noise.",
                "The budget is the suggested number of distinct readings for one game; the harness enforces it.",
            ],
        }


def open_world(seed=None):
    """Open a world.  `seed=None` is the frozen game instance; an integer
    opens a sibling world of the same kind (for harness tests), which is not
    the game."""
    if seed is not None and not (isinstance(seed, (int, np.integer)) and not isinstance(seed, bool)):
        raise ObservationError("seed must be None or an integer")
    return _World(seed)
