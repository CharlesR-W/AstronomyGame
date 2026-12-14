"""SEALED.  Rung 1 check on catalogue objects a player would form: singles and the
mid-bearings of equal pairs.  Writes playercheck2-output.txt."""
import json
from pathlib import Path
import numpy as np
from world import open_world
from world.sealed import instance as I
from analysis.identifiability.geometry import core

w = open_world(); inst = w._i; Th = inst.home_period * I.CLOCK_RATE
out = []
for label, n_ep, n_per, start in (("80 epochs / 4 periods", 80, 4, 0), ("60 epochs / 3 periods", 60, 3, 0), ("80 epochs / 4 periods, late start", 80, 4, 250000), ("160 epochs / 8 periods", 160, 8, 0)):
    rows = w.observe(start + np.arange(0, n_per * Th, n_per * Th / n_ep))
    ts = sorted({x["time"] for x in rows}); ti = {t: i for i, t in enumerate(ts)}
    b = {l: np.zeros(len(ts)) for l in inst.labels}
    for x in rows:
        b[x["object"]][ti[x["time"]]] = x["bearing"]
    cols, nm = [], []
    for name, idx in inst.clusters:
        if name in ("home", "wideW", "pairE_opp"):
            continue
        if len(idx) == 1:
            cols.append(b[inst.labels[idx[0]]])
        else:
            b1, b2 = b[inst.labels[idx[0]]], b[inst.labels[idx[1]]]
            cols.append(core.wrap(b1 + 0.5 * core.wrap(b2 - b1)))
        nm.append(name)
    t = np.array(ts) - ts[0]
    res = core.assess(t, np.array(cols).T)
    po = res.pop("per_object")
    out.append(f"== {label}")
    out.append(json.dumps({k: res[k] for k in ("sigma_est", "n_detected", "n_period_matched", "lock_log10p", "dBIC_B_minus_A1", "dBIC_C_minus_A1", "rms_A1", "rms_C", "prefers_observer_motion")}))
    se = res["sigma_est"] * np.sqrt(2 / len(t))
    for k, n in enumerate(nm):
        out.append(f"  {n:12s} eps_A1={po['eps_A1'][k]:+.4f} ampB/se={po['amp_B'][k]/se:6.1f} freq_ratio={po['freq_ratio'][k]:.3f} dchi={po['dchi'][k]:+.2f} rmsA1={po['rms_A1'][k]:.4f}")
Path(__file__).with_name("playercheck2-output.txt").write_text("\n".join(out) + "\n")
