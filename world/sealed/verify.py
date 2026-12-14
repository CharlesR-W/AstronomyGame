"""SEALED.  Longevity and invariant check of the frozen instance.  Writes verify-output.txt."""
import time
from pathlib import Path
import numpy as np
from sim.dynamics import invariants
from world.sealed.instance import build_instance
from world.sealed.trajectory import PiecewiseTrajectory

inst = build_instance(None)
pt = PiecewiseTrajectory(inst)
tr = pt.as_trajectory()
t0 = time.time()
out = [f"N={len(inst.gammas)} home_period={inst.home_period:.4f} t_end={inst.t_end:.1f} pieces={pt.n_pieces}"]
ts = np.linspace(0.0, inst.t_end, 4001)
P = tr.positions(ts)
out.append(f"integration wall time {time.time()-t0:.1f}s")
inv = [invariants(p, inst.gammas, inst.kernel) for p in P[::20]]
for k in inv[0]:
    v = np.array([d[k] for d in inv]); out.append(f"drift {k}: {np.max(np.abs(v-v[0])):.3e} (value {v[0]:.4f})")
for name, idx in inst.clusters:
    if len(idx) == 2:
        s = np.hypot(*(P[:, idx[0]] - P[:, idx[1]]).T)
        out.append(f"{name}: sep min {s.min():.4f} max {s.max():.4f} initial {s[0]:.4f}")
# centres and minimum inter-cluster distance
cents = []
for name, idx in inst.clusters:
    cents.append(P[:, list(idx)].mean(axis=1))
C = np.array(cents)
for a in range(len(C)):
    dmin = min(np.hypot(*(C[a] - C[b]).T).min() for b in range(len(C)) if b != a)
    dh = np.hypot(*(C[a] - C[0]).T)
    out.append(f"{inst.clusters[a][0]}: nearest other cluster ever {dmin:.2f}; distance from home min {dh.min():.2f} max {dh.max():.2f}")
Path(__file__).with_name("verify-output.txt").write_text("\n".join(out) + "\n")
