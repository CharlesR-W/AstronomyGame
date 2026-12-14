"""SEALED.  Player-view checks through the public door.  Writes playercheck-output.txt."""
import json, time
from pathlib import Path
import numpy as np
from world import open_world
from world.sealed import instance as I
from analysis.identifiability.geometry import core

out = []
w = open_world()
inst = w._i
rng = np.random.default_rng(5)
r = np.sort(rng.uniform(w.reading_min, w.reading_max, 300))
t0 = time.perf_counter(); w.observe(r); out.append(f"full-range 300 epochs, fresh process (disk cache): {time.perf_counter()-t0:.2f}s")
t0 = time.perf_counter(); w.observe(r); out.append(f"repeat in process: {time.perf_counter()-t0:.2f}s")
t0 = time.perf_counter(); open_world().observe([w.reading_max]); out.append(f"single far reading, new world object: {time.perf_counter()-t0:.2f}s")

Th = inst.home_period * I.CLOCK_RATE  # ticks
names = {}
for name, idx in inst.clusters:
    for j in idx:
        names[inst.labels[j]] = f"{name}[{j}]"

def table(readings):
    rows = w.observe(readings)
    ts = sorted({x["time"] for x in rows}); labs = sorted({x["object"] for x in rows})
    B = np.full((len(ts), len(labs)), np.nan); Im = B.copy()
    ti = {t: i for i, t in enumerate(ts)}; li = {l: i for i, l in enumerate(labs)}
    for x in rows:
        B[ti[x["time"]], li[x["object"]]] = x["bearing"]; Im[ti[x["time"]], li[x["object"]]] = x["intensity"]
    return np.array(ts), labs, B, Im

# rung 1: 80 epochs over 4 home periods
t, labs, B, Im = table(np.arange(0, 4 * Th, 4 * Th / 80))
keep = [i for i, l in enumerate(labs) if l != inst.labels[I.PARTNER]]
t0 = time.perf_counter()
res = core.assess(t, B[:, keep])
out.append(f"assess wall {time.perf_counter()-t0:.1f}s; N={len(t)}")
po = res.pop("per_object")
out.append(json.dumps(res, indent=1))
amp_se = res["sigma_est"] * np.sqrt(2 / len(t))
for k, i in enumerate(keep):
    j = inst.labels.index(labs[i]); D = np.hypot(*(inst.pos0[j] - inst.pos0[0]))
    out.append(f"{names[labs[i]]:18s} D0={D:7.1f} eps_expected={0.583/D:.4f} eps_A1={po['eps_A1'][k]:+.4f} ampB/se={po['amp_B'][k]/amp_se:6.1f} freq_ratio={po['freq_ratio'][k]:.3f} dchi={po['dchi'][k]:+.2f} rmsA1={po['rms_A1'][k]:.4f} rmsC={po['rms_C'][k]:.4f} Imean={np.nanmean(Im[:, i]):.3e} Imod={np.nanstd(Im[:, i])/np.nanmean(Im[:, i]):.3f}")

# rung 0: the day (sweep period from far objects) and pair periods from bearing differences
t, labs, B, Im = table(np.arange(0, 12 * Th, 12 * Th / 240))
for name, idx in inst.clusters:
    if len(idx) == 1 and name.startswith("far"):
        b = np.unwrap(B[:, labs.index(inst.labels[idx[0]])])
        n = np.polyfit(t, b, 1)[0]
        out.append(f"{name}: sweep period {2*np.pi/abs(n):.2f} ticks (home period {Th:.2f} ticks)")
    if len(idx) == 2 and name != "home":
        d = core.wrap(B[:, labs.index(inst.labels[idx[0]])] - B[:, labs.index(inst.labels[idx[1]])])
        f = np.linspace(0.02, 6, 3000) / Th
        z = np.abs(np.exp(-2j * np.pi * f[:, None] * t[None, :]) @ (d - d.mean())) * 2 / len(t)
        k = int(np.argmax(z))
        g = inst.gammas[list(idx)].sum(); s = np.hypot(*(inst.pos0[idx[0]] - inst.pos0[idx[1]]))
        Tp = 2 * np.pi * s / (abs(g) * inst.kernel.speed(s)) * I.CLOCK_RATE
        out.append(f"{name}: peak period {1/f[k]:.1f} ticks amp {z[k]:.4f} rad ({z[k]/(I.SIGMA_BEARING*np.sqrt(2)*np.sqrt(2/len(t))):.0f} sigma); expected pair period {Tp:.1f} ticks ({Tp/Th:.2f} home)")
Path(__file__).with_name("playercheck-output.txt").write_text("\n".join(out) + "\n")
