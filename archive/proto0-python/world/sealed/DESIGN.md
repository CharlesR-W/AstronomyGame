# SEALED - design notes for the hidden instance (phase 1, provisional)

Do not read unless you are the sealed-world agent.  Written 2026-11-23.

**Status (23:35, 2026-11-23): verified numerically on a quiet box.**  The
phase 1 text below was written before any run finished; the section
"Verification and changes, second pass" at the end is the authority where
the two differ (pair separations, near single strength, noise levels, clock
defect amplitude and one more far single all changed).  The scored search
did not happen; this constructed instance is the game instance for now.

## Kernel (instance.py, `AuthoredKernel`)

    f(r) = 1 / (2 pi r sqrt(1 + (r/R)^2)),   G(r) = -asinh(R/r) / (2 pi),   R = 50

- Derived: G' = f exactly.  f > 0, smooth for r > 0.  For r << R, f is the
  plain law with relative departure -(r/R)^2 / 2; for r >> R, f = R/(2 pi r^2)
  (a Pearl-like tail: logarithmic potential near, 1/r potential far).  The
  departure is at long range only; there is no core modification.
- Why long range only: rungs 1 to 3 run on tight pairs (separations 0.8 to
  2.2, so departure below 0.1 percent in pair period), which keeps
  T proportional to d^2 clean.  The departure shows (a) in the intensity
  against distance relation once parallax distances reach 15 to 60 (15
  percent low at r = 24, 29 percent at r = R), (b) in the period of the wide
  pair (separation 12: about 3 percent long), (c) in the slow motion of
  cluster centres about one another (rung 4, drift against perturber
  distance).  So it is discoverable at rung 2 as a bend in the intensity
  calibration and confirmed dynamically at rungs 4 and 5.
- Laws under this kernel (derived): a pair at separation d rotates at
  omega = (G1+G2) f(d)/d, so T = 4 pi^2 d^2 sqrt(1+(d/R)^2) / (G1+G2);
  an equal-and-opposite pair translates at |Gamma| f(d).  H, P and L are
  conserved for any radial G (sim/dynamics.py).
- Same-sign bound (derived): -G > 0 everywhere and diverges only as r -> 0,
  so for all-positive strengths H >= Gi Gj (-G(r_ij)) bounds every separation
  from below.  One object here is negative, so the bound is a guide only.
- Not done: comparison with `kernel-literature.md` (not present in phase 1).

## Configuration (instance.py, `_CLUSTERS`), built by construction

Length unit: home separation = 1.  18 objects (table updated to the second-pass values).  Columns: distance of the
cluster centre from home, strengths, pair separation.

| cluster | D | strengths | sep | role |
|---|---|---|---|---|
| home | 0 | 1.0 (observer), 1.4 (partner) | 1.0 | observer circle radius 0.583 |
| near single | 9 | 0.12 | - | large wobble (0.065 rad), lone single |
| pair A | 24 | 1, 1 | 1.2 | family "2", near |
| pair B | 38 | 2, 2 | 1.9 | family "4" |
| pair C | 55 | 1, 1 | 1.9 | family "2", second separation |
| pair E | 75 | +1.5, -1.1 | 1.2 | opposite unequal pair, loops on circles of radius about 3.3 and 4.5 |
| pair D | 100 | 2, 2 | 2.6 | family "4", second separation |
| wide W | 170 | 2, 1 | 12 | wide pair, period about 115 home periods, shows the kernel |
| far 1 | 260 | 3 | - | reference |
| far 2 | 330 | 2 | - | reference |
| far 3 | 420 | 4 | - | reference |

Home period (derived): 4 pi^2 sqrt(1 + 1/2500) / 2.4 = 16.45 time units.
Expected wobble amplitude 0.583/D rad: 0.024 at pair A, 0.015 at B, 0.011 at
C, 0.006 at D, 0.002 at the far singles (about one noise sigma: references).

Longevity argument (the a priori reasoning; measured results are in the last section): every cluster has positive
net strength, pair sizes are 2 to 7 percent of the distance to the nearest
other cluster, and the long-range tail weakens cluster-cluster motion.  Weak
points to check first: pair E (net strength 0.4, dipole-like, most easily
sheared), the near single with the home pair (three-body, tide of order
(1/9)^2), and wide W.  No exact translating dipole is included because it
would leave the system; pair E stands in for "translating opposite pair"
at rung 3.  Phase 2 should score that choice.

## Sensor model

- Intensity: scalar induced speed under the authored kernel
  (`induced_speed_law_for`), strengths = dynamical strengths.  Chosen
  provisionally because it makes intensity derivable (rung 2 calibration)
  and makes the kernel departure visible in the intensity ladder; to be
  revisited when the intensity study reports.
- Bearing noise 3.0e-3 rad; intensity noise 2 percent (fractional); no
  visibility threshold (a hard cut on noise-free intensity would leak a
  distance at each crossing).
- Clock: `sim.observer.Clock`, rate 23.7 ticks per time unit (home period
  about 390 ticks), sinusoidal defect of amplitude 0.01 home periods in true
  time and period 91.3 home periods, phase 1.1; reading 0 is true time about
  2.  Monotone by a wide margin.  The defect should appear as a common
  timing residual of all sky clocks (rung 4).
- Labels: random four-consonant strings from the seed, shuffled; rows are
  sorted by label, so order carries no index information.

## Public numbers

tick 1, readings 0 to 400000 (about 1025 home periods), budget 3000.
Budget reasoning: uniform use gives about 3 epochs per home period, too few
to resolve the wobble comfortably, so the player must choose between dense
bursts (say 20 per period for 20 periods = 400 epochs, enough for rung 1)
and a sparse long baseline for pair periods and slow motion (rung 0 and 2).

## Implementation

- `trajectory.py`: pieces of 20 home periods, integrated in order
  (DOP853, rtol 1e-10, atol 1e-12), dense solution pickled under
  `cache/<hash of initial state, kernel, tolerances>/`.
- `open_world(seed=int)` gives a jittered sibling (random angles, distances
  within 8 percent); not checked for long life; it shares the kernel and
  sensor model, so siblings are also sealed.

## Open for phase 2

1. Run verify.py; replace the instance by the scored search result.
2. Decide on a second, short-range departure (none now).
3. Intensity variant after the intensity study.
4. Whether full-span first-call cost is acceptable (estimated about a minute
   on a quiet box, unmeasured); pre-warm the cache if so.

## Verification and changes, second pass (measured unless marked)

Outputs kept beside this file: `verify-output.txt`, `verify-perturbed-output.txt`,
`playercheck-output.txt`, `playercheck2-output.txt`.

### Changes made, and why

| what | before | now | reason |
|---|---|---|---|
| pair A separation | 0.8 | 1.2 | own period 0.77 home periods was too near the home period (intensity contract: 20 percent rule); now 1.73 |
| pair B separation | 1.3 | 1.9 | own period was within 1.4 percent of the home period; now 2.17 |
| pair C separation | 1.5 | 1.9 | keeps two separations per family (ratio 2.5 in period within family "2"); period 4.33 |
| pair D separation | 2.2 | 2.6 | period 4.06 home periods |
| near single strength | 0.7 | 0.12 | at 0.7 its tide on the home pair put a common wobble of about 0.003 rad at twice the sweep rate on every object, far references included, which made the rung 1 contract verdict fail; at 0.12 the term is about 0.0005 rad, a later discovery (needs of order 1000 epochs) |
| far single 3 | - | strength 4 at D = 420 | intensity contract wants 3 distant objects for the sweep rate |
| bearing noise | 1.5e-3 | 3.0e-3 rad | far references should show no wobble at 60 to 80 epochs (contract); 5 near objects still pass SNR 8 |
| intensity noise | 3 percent | 2 percent | three near objects reach the intensity-modulation threshold by about 85 epochs |
| clock defect amplitude | 0.03 | 0.01 home periods | keeps the sweep phase error under the contract's 0.1 rad (now 0.063 rad peak) so rung 1 windows are not bent; still plain over a long baseline |

Now 18 objects.  Home period 16.4526 time units = 389.9 ticks.

### Longevity (measured)

Whole span (16880 time units, 1026 home periods), 52 pieces, 13 s on a quiet
box.  Every pair separation stays within 0.2 percent of its initial value
except pair E (0.8 percent) and wide W (1.2 percent).  Drift of H 6e-7
(value 22.3), of L 3e-6 (value 1.27e6), of P 5e-12.  Closest approach of any
two cluster centres: 7.46 (the near single and pair A).  Three perturbed
copies (random displacements of 1e-6, 1e-3 and 1e-2 per coordinate),
integrated to 1.25 times the span: worst pair separation change 1.25
percent, closest approach 7.45 to 7.46.  So the hierarchy is not marginal,
and the cluster-level motion is not sensitive on this span.

What moves: the near single does not stay with the home pair.  Its
distance from home ranges from 8.9 to 55; pair A from 22 to 146; pair E
from 29 to 91; pair B from 29 to 51; D from 76 to 142; C from 55 to 157.
So the set of "near" objects changes over the game.  That is intended
material for rungs 3 and 4 but it means a distance measured early is not a
distance for ever.  (With the earlier strength 0.7 the single stayed at 8.4
to 10.4; phase 2 may prefer a captive near object.)

### Speed (measured)

300 epochs spread over the whole range from a fresh process with the disk
cache: 0.18 s; repeat 0.02 s.  The whole range is now cached (33 MB, not
committed).  A cold cache costs about 13 s once for the whole range on a
quiet box.  The cache is deterministic on one machine; rebuilding on a
different machine or library version could differ in the last bits, so do
not delete it in the middle of a game.

### Rung 0 through the channel (measured)

240 epochs over 12 home periods: the sweep period from the three far
singles' bearing rates is 390.2 ticks against 389.9 true (the 0.07 percent
difference is the clock defect over that window).  The bearing difference
of the two members of each tight pair shows a periodogram peak within 1
percent of the pair period for A, B, C and D at 67 to 130 sigma, and within
5 percent for E (39 sigma; 12 home periods is 1.4 of its periods).  The wide
pair's period (118 home periods) is not resolved in such a window, as
intended.

### Rung 1 through the channel (measured, with `core.assess`)

On raw objects (80 epochs over 4 home periods) the contract verdict is
False: pair members carry their own orbital motion, of the same size as the
parallax, at their own periods, and `assess` picks that up.  Fitted eps_A1
still matches a/D for every object to about 10 percent.

On the catalogue a player would form (singles, and the mid-bearing of each
equal pair; W and E left out) the verdict is True in all four windows
tried: 60 epochs over 3 periods, 80 over 4 (early and at reading 250000),
160 over 8.  5 to 7 objects period-matched, combined phase-lock log10 p
between -6.5 and -11.7, BIC of the free-epicycle rival worse by 55 to 148.
Negative controls of the contract were not run here (they belong to the
geometry study).  So rung 1 needs one player step that the contract does
not mention: reduce each pair to its centre first.

### Contract eligibility (checked by hand against measured numbers)

Bearing contract: lock set of 5 with SNR above 8 at 80 epochs (single, A,
B, C, D: 162, 61, 39, 26, 15); far 2 and far 3 not detected, far 1
marginal (7 to 8); largest eps 0.065; second harmonic of the near single
0.0021 against a threshold of 0.0019 at 80 epochs (marginal pass); clock
phase error 0.063 rad.  Intensity contract: pair periods 1.73, 2.17, 4.33,
4.06, 8.64 home periods (none within 20 percent of 1 or 0.5); three distant
singles; four same-sign pairs in two strength classes of ratio 2;
intensity modulation threshold met by the single and A at 80 epochs, B at
about 85, C at about 180.

### Not done

- No second opinion from another model.
- Rung 2 (period against separation, intensity calibration) not simulated
  as a player would do it; only the inputs were checked.
- `kernel-literature.md` was only skimmed (general facts and section 4).
  It agrees with the choice here: the authored kernel is an explicit
  algebraic law with the same two limits as the thin-film (Pearl) kernel of
  that section (Euler near, 1/r^2 speed far), not the Struve-function form
  itself; the note's scaling remark confirms that T proportional to d^2
  fails once d approaches R.
- Sibling seeds are not verified for long life.

### Third pass (23:51)

`sim.observer.Clock.true_time` was changed by the orchestrator to bracketed,
per-reading bisection.  The world uses that class.  Re-checked: 8 tests
pass; for 406 readings over the full range (both end points, half-tick
values, large readings) a singleton request equals the same reading inside
a mixed batch exactly, permuted and split batches agree exactly, every
`time` is a Python float equal to the requested reading rounded to the tick
(a whole number), and rows survive a JSON round trip unchanged.
