# Rung 1 bearing identifiability - findings

Reviewed in docs/06-codex-review-of-studies.md; several claims here are corrected there and in docs/04.

Written 2026-11-23.  All worlds here are open study worlds under the plain
kernel, invented for this study.  They are not the game.

Run: `uv run python -m analysis.identifiability.geometry.run_quick`
(about 90 s).  Outputs: `results/quick.json`, `results/map.csv`,
`results/quick_stdout.txt`, `figs/wobble_and_lock.png`,
`figs/budget_map.png`.  Code: `core.py` (models, fits, the `assess`
procedure, worlds), `run_quick.py`.  Test:
`tests/test_identifiability_geometry.py`.

## 1. Analytic statement (derived)

Bearings are relative to the partner.  Let beta_k = m_k + n_k t be the
smooth bearing of object k.  For an observer on a circle of radius a centred
on the line to the partner, and a target at fixed distance D_k from that
centre,

    b_k = beta_k + arg(1 + eps_k exp(-i beta_k)),   eps_k = a / D_k.

The test checks this against the simulator's observation function to 1e-9.

- Period, phase and sign of each wobble follow from that object's own smooth
  bearing.  Only the amplitude is free.  The free-epicycle rival needs a
  period, an amplitude and a phase per object.  The useful test is therefore
  whether the pinned period and phase hold across objects, not which model
  fits better.
- An object's real periodic motion appears in the log at its own frequency
  with arbitrary phase; its parallax appears at its sweep frequency with
  locked phase.
- Drift on a circle concentric with ours changes n_k and keeps the lock.

Exact degeneracies: (1) unrestricted target motion reproduces any log;
(2) a common rotation of the sky is unobservable; (3) observer circle versus
all targets on synchronised epicycles aligned with the partner direction;
(4) overall scale.  With the sign of eps left free, model A1 also fits
epicycles locked with the opposite sign; that is an observer circling a
centre on the far side from the partner.

## 2. Models fitted (all through the partner-relative observable, log only)

A1: observer circle plus concentric drift, 3 parameters per object.
B: static observer, own epicycle per target (trend plus one free sinusoid),
5 per object.  C: A1 plus one free sinusoid, 6 per object.  A (shared sweep
rate, static targets) and B2 (quadratic drift plus sinusoid) are coded;
A was run once, B2 was not run.

The procedure `core.assess` fits A1, B and C, finds objects whose free
wobble frequency matches their own sweep rate within 10 percent (the lock
set), Fisher-combines their phase offsets from the lock against a
uniform-phase null, and compares BIC of B against A1 on the lock set.

## 3. Measured (`results/quick.json` unless stated)

Baseline: 120 epochs over 6 home periods, noise 0.005 rad, 12 catalogued
objects (5 near, 2 members of another pair, 1 mid, 4 far).

- **Lock.**  10 of 12 objects are period-matched; the two pair members are
  not (frequency ratio 0.21, their own pair period) and need model C.  Phase
  offsets of the 5 near objects are at most 0.017 rad.  Lock log10 p is
  -12.2 (all objects) and -8.7 (near only).  BIC favours A1 over B on the
  lock set by 284.  Four more seeds: all pass, log10 p from -9.1 to -10.0.
  See `figs/wobble_and_lock.png`.
- **Static targets are the wrong class.**  Near objects sweep more slowly
  than far ones (rates -0.297 to -0.314 against -0.318).  The deficit is
  4 eps^2 as a fraction, as the plain kernel predicts for an equal pair.
- **Negative controls** (kinematic, rival generates the data):
  independent epicycles - rejected, no period-matched object;
  period-matched with random phases - rejected, log10 p -1.3, BIC favours B
  by 3060; synchronised and partner-aligned ("conspiracy") - accepted, as
  the exact degeneracy requires; locked with opposite sign - rejected by the
  phase test, though A1 fits it.
- **Withheld interval** (fit first 60 percent, forecast the rest, rms in
  rad).  Clean study worlds, near objects, 5 seeds: A1 0.0056 to 0.0153
  (1.1 to 3.1 sigma), never worse than B.  Controls: A1 0.064 and 0.090
  against B 0.008.  So the forecast separates the accounts when the rival is
  true, and does not separate them when observer motion is true: B forecasts
  nearly as well there.  This is the reviewer's point, confirmed.
- **Withheld object.**  Phase: the offsets above are the forecast error of
  the phase predicted from the object's trend alone.  Amplitude: bearings
  give no distance, but the sweep-rate deficit does.  Fitting
  (1 - n_k / n_far) = c eps^2 on the other near objects and predicting the
  held-out one gives eps within about 1 percent (c = 3.99).  One world; the
  rate came from the object's own full series; the relation depends on the
  kernel.
- **Crowded variant** (other pair at 11 to 16 home separations, stronger
  near objects): lock still passes (log10 p -7.7) but the A1 forecast
  degrades to 0.048 rad, about 10 sigma.
- **Budget map** (`results/map.csv`, `figs/budget_map.png`; 5 near objects,
  eps 0.058 to 0.129; one world, one noise realisation per cell).  The
  procedure prefers observer motion in 24 of 24 cells with span of 2 or 4
  home periods (15 to 120 epochs, noise 0.002 to 0.03 rad), in 6 of 12 at
  span 1, and in 1 of 12 at span 0.6.  Span matters far more than epoch
  count.

## 4. Not done

Complication runs (perturbed home pair, clock defect, non-concentric proper
motion); cadence as a separate axis; second-harmonic test; map over several
worlds and noise draws; second opinion.  The first run of the baseline used
a more crowded world; the baseline was then changed to the cleaner one and
the crowded one kept as a variant.

## 5. Verdict

From one station, with bearings alone, the claim a player can justify is:
the wobbles share one cause tied to the partner direction.  It becomes
predictive under the restriction "each target keeps a roughly constant
distance from a centre on the partner line and has no own motion at its
sweep frequency".  A player can justify that restriction from the log:
several objects at different bearings all show the wobble at their own sweep
period, with phase fixed by their own bearing, and objects that do have own
motion (pair members) show it at a different period.  Two home periods of
data suffice in the study worlds.

**Open question for the user.**  The log cannot separate "we circle" from
"everything else circles in step, aligned with the partner".  Is the
common-cause reading acceptable as rung 1, with "it is us" left to
dynamics at a later rung?  If rung 1 must assert observer motion, the
contract's no-discriminator outcome applies.
