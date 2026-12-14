"""Samplers for hierarchical configurations.

Units: lengths in home-pair separations (d_home = 1), times in home periods.
The home strength is chosen per kernel so that an isolated home pair has
period exactly 1: for two equal strengths G at separation d the pair turns at
Omega = 2 G f(d) / d, so G_home = pi d / f(d) with d = 1.

A configuration is a dict with
    pos     (N, 2) float array
    gammas  (N,) float array
    groups  list of dicts {"kind": "home"|"pair"|"translating"|"single",
                           "members": [i, ...], "class": float, "sign": +1|-1}
    observer, partner : ints (members 0 and 1, the home pair)
"""

from __future__ import annotations

from dataclasses import asdict, dataclass, field

import numpy as np


@dataclass
class SamplerParams:
    n_pairs: tuple[int, int] = (3, 4)  # inclusive range of co-rotating non-home pairs
    n_singles: tuple[int, int] = (1, 3)
    n_translating: tuple[int, int] = (0, 0)  # opposite-sign pairs that drift away
    strength_classes: tuple[float, ...] = (0.3, 1.0, 3.0)  # multiples of G_home
    sep_range: tuple[float, float] = (0.6, 2.0)  # pair separations, d_home units
    dist_range: tuple[float, float] = (6.0, 800.0)  # group-centre distance from home centre
    p_negative: float = 0.3  # probability a non-home group has negative sign
    hierarchy_ratio: float = 6.0  # min (centre gap) / (larger group size) between groups
    max_tries: int = 2000

    def to_dict(self):
        return asdict(self)

    @classmethod
    def from_dict(cls, d):
        d = dict(d)
        for k, v in list(d.items()):
            if isinstance(v, list):
                d[k] = tuple(v)
        return cls(**d)


def home_gamma(kernel) -> float:
    """Strength giving an equal-strength pair at unit separation a unit period."""
    return float(np.pi / kernel.speed(np.array(1.0)))


def sample_configuration(params: SamplerParams, rng: np.random.Generator, kernel) -> dict:
    g0 = home_gamma(kernel)
    p = params
    n_pairs = int(rng.integers(p.n_pairs[0], p.n_pairs[1] + 1))
    n_singles = int(rng.integers(p.n_singles[0], p.n_singles[1] + 1))
    n_trans = int(rng.integers(p.n_translating[0], p.n_translating[1] + 1))

    # groups: (kind, centre, size)
    kinds = ["pair"] * n_pairs + ["translating"] * n_trans + ["single"] * n_singles
    centres = [np.zeros(2)]
    sizes = [1.0]
    specs = []
    logd = np.log(p.dist_range)
    for kind in kinds:
        size = 0.0 if kind == "single" else float(rng.uniform(*p.sep_range))
        for _ in range(p.max_tries):
            D = float(np.exp(rng.uniform(*logd)))
            th = float(rng.uniform(0, 2 * np.pi))
            c = D * np.array([np.cos(th), np.sin(th)])
            ok = all(
                np.hypot(*(c - c2)) > p.hierarchy_ratio * max(size, s2, 0.5)
                for c2, s2 in zip(centres, sizes)
            )
            if ok:
                break
        else:
            raise RuntimeError("could not place groups; loosen hierarchy_ratio or widen dist_range")
        centres.append(c)
        sizes.append(size)
        specs.append((kind, c, size))

    pos = [[-0.5, 0.0], [0.5, 0.0]]
    gammas = [g0, g0]
    groups = [{"kind": "home", "members": [0, 1], "class": 1.0, "sign": 1}]
    for kind, c, size in specs:
        cls = float(rng.choice(p.strength_classes))
        sign = -1 if rng.random() < p.p_negative else 1
        G = sign * cls * g0
        idx = len(pos)
        if kind == "single":
            pos.append(list(c))
            gammas.append(G)
            groups.append({"kind": kind, "members": [idx], "class": cls, "sign": sign})
        else:
            phi = float(rng.uniform(0, 2 * np.pi))
            h = 0.5 * size * np.array([np.cos(phi), np.sin(phi)])
            pos += [list(c - h), list(c + h)]
            if kind == "pair":
                gammas += [G, G]
            else:  # opposite-sign translating pair
                gammas += [G, -G]
            groups.append({"kind": kind, "members": [idx, idx + 1], "class": cls, "sign": sign})
    return {
        "pos": np.array(pos, dtype=float),
        "gammas": np.array(gammas, dtype=float),
        "groups": groups,
        "observer": 0,
        "partner": 1,
        "g_home": g0,
    }


def config_to_jsonable(cfg: dict) -> dict:
    return {
        "pos": np.asarray(cfg["pos"]).tolist(),
        "gammas": np.asarray(cfg["gammas"]).tolist(),
        "groups": cfg["groups"],
        "observer": cfg["observer"],
        "partner": cfg["partner"],
        "g_home": cfg["g_home"],
    }
