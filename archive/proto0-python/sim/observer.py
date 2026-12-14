"""Observer model and log emitter.

The observer rides object `observer` and measures, for every other object:

- a bearing: the angle of the line of sight minus the angle of the line of
  sight to the `partner` object, wrapped to (-pi, pi].  The partner's own
  bearing is therefore 0 by definition and carries no information.  Note
  that a distant static object's bearing is its inertial direction minus the
  partner's inertial direction, so it sweeps at the home pair's rotation
  rate; any reduction has to model that, using only what the log contains.
- a scalar intensity given by a pluggable law of (strength-like quantity,
  distance).

Two emitters:

- `emit_log`: sampled at given *true* times with an ordinary RNG.  For
  studies.
- `observe_at_readings`: the game protocol (see `sim/protocol.py`).  The
  player schedules observations by *clock reading*; the reported time is
  exactly that reading; noise is a deterministic function of (seed, object,
  reading), so repeats and different batchings return identical rows.
"""

from __future__ import annotations

import csv
from dataclasses import dataclass
from typing import Callable

import numpy as np

from .dynamics import TWO_PI, Kernel, Trajectory

IntensityLaw = Callable[[np.ndarray, np.ndarray], np.ndarray]


def wrap_angle(a):
    """Wrap to (-pi, pi]."""
    return -((-np.asarray(a) + np.pi) % TWO_PI - np.pi)


def true_observables(pos: np.ndarray, observer: int, partner: int):
    """Noise-free bearings and distances.

    pos has shape (T, N, 2).  Returns (bearings, distances), each (T, N).
    The observer's own column is NaN.
    """
    rel = pos - pos[:, observer : observer + 1, :]
    dist = np.hypot(rel[..., 0], rel[..., 1])
    ang = np.arctan2(rel[..., 1], rel[..., 0])
    bearing = wrap_angle(ang - ang[:, partner : partner + 1])
    bearing[:, observer] = np.nan
    dist[:, observer] = np.nan
    return bearing, dist


# ---------------------------------------------------------------- intensity


def induced_speed_law(strength, r):
    """Intensity = speed the object induces at the observer under the plain 1/r law."""
    return np.abs(strength) / (TWO_PI * r)


def induced_speed_law_for(kernel: Kernel) -> IntensityLaw:
    """Intensity = speed the object induces at the observer under `kernel`."""

    def law(strength, r):
        return np.abs(strength * kernel.speed(r))

    return law


def power_law(exponent: float = 2.0) -> IntensityLaw:
    """Generic brightness: luminosity / r**exponent.  Pass luminosities that are
    independent of the dynamical strengths via `intensity_strengths`, otherwise
    the strength-brightness correlation is baked in."""

    def law(strength, r):
        return np.abs(strength) / r**exponent

    return law


# -------------------------------------------------------------------- clock


@dataclass(frozen=True)
class Clock:
    """reading = offset + rate * t + amp * sin(2 pi t / period + phase).

    The default is a perfect clock.  Must be monotone: |amp| 2 pi / period < rate.
    Any object with `read(t)` and `true_time(reading)` can stand in for this.
    """

    rate: float = 1.0
    offset: float = 0.0
    amp: float = 0.0
    period: float = 1.0
    phase: float = 0.0

    def read(self, t):
        t = np.asarray(t, dtype=float)
        return self.offset + self.rate * t + self.amp * np.sin(TWO_PI * t / self.period + self.phase)

    def __post_init__(self):
        if self.rate <= 0 or abs(self.amp) * TWO_PI / abs(self.period) >= self.rate:
            raise ValueError("clock is not monotone")

    def true_time(self, reading):
        """Invert `read` by bracketed bisection, element by element.

        Each reading is solved independently with a fixed number of steps, so
        the answer for one reading never depends on what else is in the batch.
        The bracket is exact: |amp sin(...)| <= |amp| and `read` is monotone.
        """
        reading = np.asarray(reading, dtype=float)
        t = (reading - self.offset) / self.rate
        if self.amp == 0.0:
            return t
        half = abs(self.amp) / self.rate
        lo, hi = t - half, t + half
        for _ in range(100):
            mid = 0.5 * (lo + hi)
            below = self.read(mid) < reading
            lo = np.where(below, mid, lo)
            hi = np.where(below, hi, mid)
        return 0.5 * (lo + hi)


# -------------------------------------------------------------- keyed noise

_M1 = np.uint64(0xBF58476D1CE4E5B9)
_M2 = np.uint64(0x94D049BB133111EB)
_G = np.uint64(0x9E3779B97F4A7C15)


def _mix64(x):
    x = np.asarray(x, dtype=np.uint64)
    with np.errstate(over="ignore"):
        x = x + _G
        x = (x ^ (x >> np.uint64(30))) * _M1
        x = (x ^ (x >> np.uint64(27))) * _M2
        return x ^ (x >> np.uint64(31))


def keyed_normal(seed: int, obj: int, tick_index, stream: int) -> np.ndarray:
    """Standard normal deviates that depend only on (seed, obj, tick_index, stream)."""
    tick_index = np.asarray(tick_index, dtype=np.int64).astype(np.uint64)
    k = _mix64(np.uint64(seed % 2**64))
    k = _mix64(k ^ np.uint64(obj))
    k = _mix64(k ^ tick_index)
    a = _mix64(k ^ np.uint64(2 * stream + 1))
    b = _mix64(k ^ np.uint64(2 * stream + 2))
    u1 = ((a >> np.uint64(11)).astype(float) + 0.5) / 2.0**53
    u2 = (b >> np.uint64(11)).astype(float) / 2.0**53
    return np.sqrt(-2.0 * np.log(u1)) * np.cos(TWO_PI * u2)


# ----------------------------------------------------------------- emitters

LOG_FIELDS = ("time", "object", "bearing", "intensity")


def _rows(n, observer, partner, t_report, bearing, dist, strengths, intensity_law, noise_b, noise_i, ids, min_intensity):
    rows = []
    for j in range(n):
        if j == observer:
            continue
        inten = intensity_law(strengths[j], dist[:, j])
        visible = inten >= min_intensity
        b = bearing[:, j] if j == partner else wrap_angle(bearing[:, j] + noise_b[:, j])
        inten = inten * (1.0 + noise_i[:, j])
        label = j if ids is None else ids[j]
        for k in np.flatnonzero(visible):
            rows.append(
                {"time": float(t_report[k]), "object": label, "bearing": float(b[k]), "intensity": float(inten[k])}
            )
    rows.sort(key=lambda row: (row["time"], str(row["object"])))
    return rows


def emit_log(
    traj: Trajectory,
    t_true,
    observer: int,
    partner: int,
    intensity_law: IntensityLaw = induced_speed_law,
    intensity_strengths=None,
    sigma_bearing: float = 0.0,
    sigma_intensity_frac: float = 0.0,
    clock: Clock = Clock(),
    rng: np.random.Generator | None = None,
    ids=None,
    min_intensity: float = 0.0,
) -> list[dict]:
    """Observation log sampled at true times: rows {time, object, bearing, intensity}.

    `intensity_strengths` defaults to the dynamical strengths; pass another
    array to give objects a luminosity unrelated to their strength.  `ids`
    maps object index to the label written in the log (default: the index).
    Rows whose noise-free intensity is below `min_intensity` are dropped
    (the object is too faint to see).  The partner's bearing is written as 0.
    """
    if rng is None:
        rng = np.random.default_rng(0)
    t_true = np.atleast_1d(np.asarray(t_true, dtype=float))
    bearing, dist = true_observables(traj.positions(t_true), observer, partner)
    strengths = traj.gammas if intensity_strengths is None else np.asarray(intensity_strengths)
    shape = (len(t_true), traj.n)
    noise_b = sigma_bearing * rng.standard_normal(shape)
    noise_i = sigma_intensity_frac * rng.standard_normal(shape)
    return _rows(
        traj.n, observer, partner, clock.read(t_true), bearing, dist, strengths, intensity_law, noise_b, noise_i, ids, min_intensity
    )


def quantize_readings(readings, tick: float) -> np.ndarray:
    """Sorted unique integer tick indices for the requested clock readings."""
    return np.unique(np.rint(np.asarray(readings, dtype=float) / tick).astype(np.int64))


def observe_at_readings(
    traj: Trajectory,
    readings,
    tick: float,
    seed: int,
    observer: int,
    partner: int,
    intensity_law: IntensityLaw = induced_speed_law,
    intensity_strengths=None,
    sigma_bearing: float = 0.0,
    sigma_intensity_frac: float = 0.0,
    clock=Clock(),
    ids=None,
    min_intensity: float = 0.0,
) -> list[dict]:
    """Game-protocol observation: schedule by clock reading, deterministic noise.

    Readings are rounded to integer multiples of `tick` and de-duplicated.
    The reported `time` is the (rounded) reading itself, so timestamps carry
    no information about clock defects.  The true times must lie inside the
    trajectory.  Same (seed, reading, object) always gives the same row.
    """
    idx = quantize_readings(readings, tick)
    reading = idx * tick
    t_true = np.asarray(clock.true_time(reading), dtype=float)
    if len(t_true) and (t_true.min() < traj.t0 - 1e-9 or t_true.max() > traj.t1 + 1e-9):
        raise ValueError("requested readings fall outside the simulated span")
    t_true = np.clip(t_true, traj.t0, traj.t1)
    bearing, dist = true_observables(traj.positions(t_true), observer, partner)
    strengths = traj.gammas if intensity_strengths is None else np.asarray(intensity_strengths)
    noise_b = np.zeros((len(idx), traj.n))
    noise_i = np.zeros((len(idx), traj.n))
    for j in range(traj.n):
        noise_b[:, j] = sigma_bearing * keyed_normal(seed, j, idx, 0)
        noise_i[:, j] = sigma_intensity_frac * keyed_normal(seed, j, idx, 1)
    return _rows(traj.n, observer, partner, reading, bearing, dist, strengths, intensity_law, noise_b, noise_i, ids, min_intensity)


def write_csv(rows: list[dict], path) -> None:
    with open(path, "w", newline="") as fh:
        writer = csv.DictWriter(fh, fieldnames=LOG_FIELDS)
        writer.writeheader()
        writer.writerows(rows)
