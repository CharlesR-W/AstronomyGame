"""SEALED.  Does the hierarchy survive small changes of the initial state?  Writes verify-perturbed-output.txt."""
import dataclasses, shutil, tempfile
from pathlib import Path
import numpy as np
from world.sealed.instance import build_instance
from world.sealed.trajectory import PiecewiseTrajectory, CACHE_ROOT

inst = build_instance(None)
# remove stale caches of earlier provisional instances (keeps sibling seeds out too; they rebuild)
for d in CACHE_ROOT.iterdir():
    if d.is_dir() and d.name != inst.cache_key():
        shutil.rmtree(d)
out = []
for trial, scale in enumerate((1e-6, 1e-3, 1e-2)):
    rng = np.random.default_rng(100 + trial)
    p = dataclasses.replace(inst, pos0=inst.pos0 + scale * rng.standard_normal(inst.pos0.shape), t_end=1.25 * inst.t_end)
    tmp = Path(tempfile.mkdtemp(prefix="sealed-pert-"))
    try:
        tr = PiecewiseTrajectory(p, cache_root=tmp).as_trajectory()
        P = tr.positions(np.linspace(0, p.t_end, 5001))
    finally:
        shutil.rmtree(tmp, ignore_errors=True)
    worst = 0.0
    for name, idx in inst.clusters:
        if len(idx) == 2:
            s = np.hypot(*(P[:, idx[0]] - P[:, idx[1]]).T)
            worst = max(worst, float(np.max(np.abs(s / s[0] - 1))))
    C = np.array([P[:, list(idx)].mean(axis=1) for _, idx in inst.clusters])
    dmin = min(np.hypot(*(C[a] - C[b]).T).min() for a in range(len(C)) for b in range(a))
    out.append(f"perturbation {scale:g}, span x1.25: worst pair separation change {worst:.4f} (fraction), closest cluster-cluster approach {dmin:.2f}")
Path(__file__).with_name("verify-perturbed-output.txt").write_text("\n".join(out) + "\n")
