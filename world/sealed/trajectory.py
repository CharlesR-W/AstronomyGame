"""SEALED.  Lazy piecewise integration with an on-disk cache of dense pieces."""

from __future__ import annotations

import os
import pickle
import tempfile
from pathlib import Path

import numpy as np

from sim.dynamics import Trajectory, integrate

from .instance import ATOL, RTOL, Instance

CACHE_ROOT = Path(__file__).resolve().parent / "cache"


class PiecewiseTrajectory:
    """Pieces of fixed length in true time, integrated in order on demand.

    Piece k covers [k L, (k+1) L] and starts from the end state of piece k-1,
    so the result does not depend on which requests came first.  Each piece
    (dense solution plus end state) is pickled under cache/<key>/.
    """

    def __init__(self, inst: Instance, cache_root: Path = CACHE_ROOT, max_in_memory: int = 80):
        self.inst = inst
        self.dir = Path(cache_root) / inst.cache_key()
        self.L = inst.piece_len
        self.n_pieces = int(np.ceil(inst.t_end / self.L))
        self._mem: dict[int, tuple] = {}
        self._max = max_in_memory

    # -- pieces
    def _path(self, k: int) -> Path:
        return self.dir / f"piece_{k:05d}.pkl"

    def _load(self, k: int):
        if k in self._mem:
            return self._mem[k]
        p = self._path(k)
        piece = None
        if p.exists():
            try:
                with open(p, "rb") as fh:
                    piece = pickle.load(fh)
            except Exception:
                piece = None
        if piece is None:
            piece = self._compute(k)
        if len(self._mem) >= self._max:
            self._mem.pop(next(iter(self._mem)))
        self._mem[k] = piece
        return piece

    def _compute(self, k: int):
        start = self.inst.pos0 if k == 0 else self._load(k - 1)[1]
        tr = integrate(start, self.inst.gammas, self.inst.kernel, (k * self.L, (k + 1) * self.L), rtol=RTOL, atol=ATOL)
        if not tr.success:
            raise RuntimeError("world integration failed")
        end = tr.positions(tr.t1)
        piece = (tr._sol, np.array(end))
        self.dir.mkdir(parents=True, exist_ok=True)
        fd, tmp = tempfile.mkstemp(dir=self.dir, suffix=".tmp")
        with os.fdopen(fd, "wb") as fh:
            pickle.dump(piece, fh, protocol=pickle.HIGHEST_PROTOCOL)
        os.replace(tmp, self._path(k))
        return piece

    # -- dense evaluation
    def sol(self, t):
        t = np.asarray(t, dtype=float)
        scalar = t.ndim == 0
        tt = np.atleast_1d(t)
        ks = np.clip(np.floor(tt / self.L).astype(int), 0, self.n_pieces - 1)
        out = np.empty((2 * len(self.inst.gammas), len(tt)))
        for k in np.unique(ks):
            m = ks == k
            out[:, m] = self._load(int(k))[0](tt[m])
        return out[:, 0] if scalar else out

    def as_trajectory(self) -> Trajectory:
        return Trajectory(
            t0=0.0,
            t1=self.n_pieces * self.L,
            gammas=self.inst.gammas,
            kernel=self.inst.kernel,
            _sol=self.sol,
            success=True,
            message="piecewise",
        )
