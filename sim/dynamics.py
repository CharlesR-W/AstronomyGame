"""First-order transverse dynamics of N point objects with a pluggable radial kernel.

Equation of motion (R rotates a vector by +90 degrees, r_ij = |r_i - r_j|):

    d r_i / dt = sum_{j != i} Gamma_j * f(r_ij) * R (r_i - r_j) / r_ij

`f(r)` is the speed that a unit-strength object induces at distance r.  The
plain point vortex has f(r) = 1 / (2 pi r).  For any radial f the system is
Hamiltonian with

    H = - sum_{i<j} Gamma_i Gamma_j G(r_ij),     G'(r) = f(r)

and conserves H, the linear impulse P = sum Gamma_i r_i and the angular
impulse L = sum Gamma_i |r_i|^2.  Those three are the integration checks.

A kernel is any object with vectorised methods `speed(r)` (= f) and
`potential(r)` (= G).
"""

from __future__ import annotations

from dataclasses import dataclass
from typing import Callable, Protocol

import numpy as np
from scipy.integrate import solve_ivp

TWO_PI = 2.0 * np.pi


class Kernel(Protocol):
    def speed(self, r: np.ndarray) -> np.ndarray: ...

    def potential(self, r: np.ndarray) -> np.ndarray: ...


@dataclass(frozen=True)
class PointVortexKernel:
    """The plain law: f(r) = 1/(2 pi r), G(r) = ln(r)/(2 pi)."""

    def speed(self, r):
        return 1.0 / (TWO_PI * r)

    def potential(self, r):
        return np.log(r) / TWO_PI


@dataclass(frozen=True)
class CallableKernel:
    """Wrap two callables.  `potential_fn` must be an antiderivative of `speed_fn`."""

    speed_fn: Callable[[np.ndarray], np.ndarray]
    potential_fn: Callable[[np.ndarray], np.ndarray]

    def speed(self, r):
        return self.speed_fn(r)

    def potential(self, r):
        return self.potential_fn(r)


def velocities(pos: np.ndarray, gammas: np.ndarray, kernel: Kernel) -> np.ndarray:
    """Velocities of all objects.  pos has shape (N, 2); returns (N, 2)."""
    d = pos[:, None, :] - pos[None, :, :]  # d[i, j] = r_i - r_j
    r = np.hypot(d[..., 0], d[..., 1])
    np.fill_diagonal(r, 1.0)
    w = gammas[None, :] * kernel.speed(r) / r
    np.fill_diagonal(w, 0.0)
    v = np.empty_like(pos)
    v[:, 0] = -(w * d[..., 1]).sum(axis=1)
    v[:, 1] = (w * d[..., 0]).sum(axis=1)
    return v


def invariants(pos: np.ndarray, gammas: np.ndarray, kernel: Kernel) -> dict[str, float]:
    """H, linear impulse (Px, Py) and angular impulse L for one configuration."""
    i, j = np.triu_indices(len(gammas), k=1)
    r = np.hypot(*(pos[i] - pos[j]).T)
    H = -np.sum(gammas[i] * gammas[j] * kernel.potential(r))
    P = (gammas[:, None] * pos).sum(axis=0)
    L = np.sum(gammas * (pos**2).sum(axis=1))
    return {"H": float(H), "Px": float(P[0]), "Py": float(P[1]), "L": float(L)}


@dataclass
class Trajectory:
    """Dense solution of one integration."""

    t0: float
    t1: float
    gammas: np.ndarray
    kernel: Kernel
    _sol: Callable[[np.ndarray], np.ndarray]
    success: bool
    message: str

    @property
    def n(self) -> int:
        return len(self.gammas)

    def positions(self, t) -> np.ndarray:
        """Positions at times t.  Returns shape (len(t), N, 2); scalar t gives (N, 2)."""
        t = np.asarray(t, dtype=float)
        y = self._sol(t)
        if t.ndim == 0:
            return y.reshape(self.n, 2)
        return np.moveaxis(y, -1, 0).reshape(len(t), self.n, 2)

    def invariant_drift(self, samples: int = 200) -> dict[str, float]:
        """Largest absolute drift of each invariant over the run, plus a relative
        drift for H scaled by sum |Gamma_i Gamma_j| (H itself can be near zero)."""
        ts = np.linspace(self.t0, self.t1, samples)
        ps = self.positions(ts)
        vals = [invariants(p, self.gammas, self.kernel) for p in ps]
        out = {k: float(max(abs(v[k] - vals[0][k]) for v in vals)) for k in vals[0]}
        i, j = np.triu_indices(self.n, k=1)
        scale = float(np.sum(np.abs(self.gammas[i] * self.gammas[j])))
        out["H_rel"] = out["H"] / scale if scale > 0 else float("nan")
        return out


def integrate(
    pos0: np.ndarray,
    gammas: np.ndarray,
    kernel: Kernel,
    t_span: tuple[float, float],
    rtol: float = 1e-10,
    atol: float = 1e-12,
    method: str = "DOP853",
    max_step: float = np.inf,
) -> Trajectory:
    """Integrate with an adaptive high-order scheme and dense output.

    For very long runs where dense output is too heavy, call `integrate`
    piecewise and restart from `positions(t1)`.
    """
    pos0 = np.asarray(pos0, dtype=float)
    gammas = np.asarray(gammas, dtype=float)
    n = len(gammas)

    def rhs(_t, y):
        return velocities(y.reshape(n, 2), gammas, kernel).ravel()

    res = solve_ivp(
        rhs,
        t_span,
        pos0.ravel(),
        method=method,
        rtol=rtol,
        atol=atol,
        dense_output=True,
        max_step=max_step,
    )
    return Trajectory(
        t0=float(t_span[0]),
        t1=float(res.t[-1]),
        gammas=gammas,
        kernel=kernel,
        _sol=res.sol,
        success=bool(res.success),
        message=str(res.message),
    )
