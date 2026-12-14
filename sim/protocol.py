"""The observation protocol: the only door between the player and a world.

Everything the player (or the Prototype 0 harness, or a study that wants to
mimic play) learns about a world comes through `WorldInterface.observe`.
The sealed game world in `world/` and any open fixture world implement it.

Semantics, fixed here so that studies, harness and sealed world agree:

1. **Scheduling is by clock reading.**  The player owns one clock and asks
   for observations at readings of that clock.  A world maps readings to
   true times internally.  The `time` column of every returned row is the
   requested reading, rounded to the world's `tick`.  Timestamps therefore
   reveal nothing about the clock's defects; only the sky can.
2. **An epoch is one whole-sky snapshot.**  One reading gives one row per
   currently visible object (including the partner, whose bearing is 0 by
   definition): `{time, object, bearing, intensity}`.  Bearings are in
   radians in (-pi, pi], relative to the partner.  Objects that are too
   faint at that moment are simply absent.
3. **Observations are deterministic.**  The same reading always returns the
   same rows, however requests are batched.  Re-observing an instant cannot
   beat down noise; only new instants can.
4. **Object labels are persistent and opaque** (a Prototype 0
   simplification).  Labels carry no ordering or meaning.
5. **Budget and the arrow of time belong to the harness, not the world.**
   A world answers any reading inside `[reading_min, reading_max]`.  The
   harness charges one unit of `budget` per new epoch, never charges for a
   repeat, and (by default) refuses readings earlier than the latest one
   already observed.
6. **Errors must not leak.**  A world raises `ObservationError` with a
   message that mentions only the request and the public limits.
"""

from __future__ import annotations

from typing import Protocol, Sequence, runtime_checkable


class ObservationError(ValueError):
    """A request the world will not answer (out of range, malformed)."""


@runtime_checkable
class WorldInterface(Protocol):
    tick: float  # clock quantum; readings are rounded to multiples of this
    reading_min: float  # earliest reading the world will answer
    reading_max: float  # latest reading the world will answer
    budget: int  # suggested number of epochs for one game

    def observe(self, readings: Sequence[float]) -> list[dict]:
        """Rows {time, object, bearing, intensity} for the given clock readings."""
        ...

    def public_briefing(self) -> dict:
        """Player-safe facts only: units, limits, what each column means."""
        ...
