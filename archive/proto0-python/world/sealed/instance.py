"""SEALED.  The hidden game instance: kernel, configuration, sensor model.

Do not read this file unless you are the sealed-world agent.  All reasoning
is in DESIGN.md beside it.  Everything here is provisional (phase 1).
"""

from __future__ import annotations

import hashlib
from dataclasses import dataclass

import numpy as np

from sim.dynamics import TWO_PI
from sim.observer import Clock

FROZEN_SEED = 0x5EA1ED_A57_2026  # noise and label seed of the frozen instance


@dataclass(frozen=True)
class AuthoredKernel:
    """f(r) = 1 / (2 pi r sqrt(1 + (r/R)^2)),  G(r) = -asinh(R/r) / (2 pi).

    1/r for r << R (relative departure -(r/R)^2/2), 1/r^2 for r >> R.
    G' = f exactly; G -> ln(r)/(2 pi) - ln(2R)/(2 pi) as r -> 0.
    """

    R: float

    def speed(self, r):
        r = np.asarray(r, dtype=float)
        return 1.0 / (TWO_PI * r * np.sqrt(1.0 + (r / self.R) ** 2))

    def potential(self, r):
        r = np.asarray(r, dtype=float)
        return -np.arcsinh(self.R / r) / TWO_PI


KERNEL_R = 50.0

# (name, centre distance, centre angle deg, [(gamma, offset along pair axis)], pair axis angle deg)
# The first object listed is the observer, the second its partner.
_CLUSTERS = [
    ("home", 0.0, 0.0, [1.0, 1.4], 1.0, 10.0),
    ("near_single", 9.0, 40.0, [0.12], 0.0, 0.0),
    ("pairA", 24.0, 150.0, [1.0, 1.0], 1.2, 70.0),
    ("pairB", 38.0, 265.0, [2.0, 2.0], 1.9, 200.0),
    ("pairC", 55.0, 20.0, [1.0, 1.0], 1.9, 310.0),
    ("pairE_opp", 75.0, 200.0, [1.5, -1.1], 1.2, 120.0),
    ("pairD", 100.0, 95.0, [2.0, 2.0], 2.6, 45.0),
    ("wideW", 170.0, 320.0, [2.0, 1.0], 12.0, 250.0),
    ("far1", 260.0, 60.0, [3.0], 0.0, 0.0),
    ("far2", 330.0, 230.0, [2.0], 0.0, 0.0),
    ("far3", 420.0, 140.0, [4.0], 0.0, 0.0),
]

OBSERVER = 0
PARTNER = 1

# Sensor model
SIGMA_BEARING = 3.0e-3  # rad
SIGMA_INTENSITY_FRAC = 0.02
MIN_INTENSITY = 0.0  # no visibility threshold in phase 1
INTENSITY_VARIANT = "induced_speed_authored_kernel"

# Clock: reading = offset + rate t + amp sin(2 pi t / period + phase)
CLOCK_RATE = 23.7  # ticks per unit of true time
CLOCK_DEFECT_FRAC_OF_HOME = 0.01  # amplitude in true time, as a fraction of the home period
CLOCK_DEFECT_PERIOD_HOME = 91.3  # defect period in home periods
CLOCK_PHASE = 1.1
T_START_MARGIN = 2.0  # true time of reading 0 is about this

TICK = 1.0
READING_MIN = 0.0
READING_MAX = 400_000.0
BUDGET = 3000

RTOL = 1e-10
ATOL = 1e-12
PIECE_HOME_PERIODS = 20.0


@dataclass(frozen=True)
class Instance:
    pos0: np.ndarray
    gammas: np.ndarray
    kernel: AuthoredKernel
    clusters: tuple  # (name, index tuple)
    clock: Clock
    noise_seed: int
    labels: tuple
    home_period: float
    t_end: float
    piece_len: float

    def cache_key(self) -> str:
        h = hashlib.sha256()
        h.update(np.ascontiguousarray(self.pos0).tobytes())
        h.update(np.ascontiguousarray(self.gammas).tobytes())
        h.update(repr((self.kernel.R, RTOL, ATOL, self.piece_len)).encode())
        return h.hexdigest()[:16]


def _labels(n: int, rng: np.random.Generator) -> tuple:
    alphabet = "BCDFGHJKLMNPQRSTVWXZ"
    out: set[str] = set()
    while len(out) < n:
        out.add("".join(rng.choice(list(alphabet), size=4)))
    labs = sorted(out)
    rng.shuffle(labs)
    return tuple(labs)


def build_instance(seed=None) -> Instance:
    """seed=None: the frozen game instance.  Any integer: a jittered sibling
    (same kernel and sensor model, different geometry, labels and noise);
    siblings are NOT verified long-lived."""
    frozen = seed is None
    noise_seed = FROZEN_SEED if frozen else int(seed)
    rng = np.random.default_rng([noise_seed & 0xFFFFFFFF, 7919])
    kernel = AuthoredKernel(KERNEL_R)
    pos, gam, clusters = [], [], []
    for name, D, ang, gs, sep, axis in _CLUSTERS:
        if not frozen and name != "home":
            ang = rng.uniform(0.0, 360.0)
            D = D * rng.uniform(0.92, 1.08)
            axis = rng.uniform(0.0, 360.0)
        c = D * np.array([np.cos(np.radians(ang)), np.sin(np.radians(ang))])
        idx = []
        if len(gs) == 1:
            idx.append(len(gam))
            pos.append(c)
            gam.append(gs[0])
        else:
            u = np.array([np.cos(np.radians(axis)), np.sin(np.radians(axis))])
            # place so that the strength-weighted centre is at c (for net-nonzero pairs)
            g1, g2 = gs
            w = g2 / (g1 + g2)
            idx += [len(gam), len(gam) + 1]
            pos.append(c - w * sep * u)
            pos.append(c + (1.0 - w) * sep * u)
            gam += [g1, g2]
        clusters.append((name, tuple(idx)))
    pos0 = np.array(pos)
    gammas = np.array(gam, dtype=float)
    d_home = float(np.hypot(*(pos0[PARTNER] - pos0[OBSERVER])))
    home_period = float(TWO_PI * d_home / ((gammas[OBSERVER] + gammas[PARTNER]) * kernel.speed(d_home)))
    amp_t = CLOCK_DEFECT_FRAC_OF_HOME * home_period
    clock = Clock(
        rate=CLOCK_RATE,
        offset=-CLOCK_RATE * T_START_MARGIN,
        amp=CLOCK_RATE * amp_t,
        period=CLOCK_DEFECT_PERIOD_HOME * home_period,
        phase=CLOCK_PHASE,
    )
    t_end = float(clock.true_time(READING_MAX)) + 1.0
    return Instance(
        pos0=pos0,
        gammas=gammas,
        kernel=kernel,
        clusters=tuple(clusters),
        clock=clock,
        noise_seed=noise_seed,
        labels=_labels(len(gammas), rng),
        home_period=home_period,
        t_end=t_end,
        piece_len=PIECE_HOME_PERIODS * home_period,
    )
