# 04 - Identifiability of rung 1

Status: 2026-11-23, provisional.  Written by agents during an unattended
session from the study files named below, then revised the same night after
an independent review by GPT-6.2 Astra, reproduced in
`docs/06-codex-review-of-studies.md` (cited below as "review" with its
finding number).  Not yet reviewed by the user.  Every world used here is an
open study world under the plain 1/r kernel, invented for the study.  None is
the game world, whose kernel differs somewhere.  Labels: **derived**
(algebra), **measured** (on study worlds, from a result file), **assumed** or
**design margin** (chosen, not tested or deduced).

## Part 1 - safe to read before playing

### The question

Rung 1 is the claim that the wobble in the bearings of nearby objects is the
observer's own motion.  The study asked whether a player with one station and
the log alone can reach that claim as a discovery, or whether it has to be
handed over as a script (`HANDOFF.md`, `docs/01` section 7 item 1).

### Verdict

Promising, not established.  In the study worlds, several objects have
wobbles whose period and timing can be predicted from their own slow drift
across the sky, which is evidence for one compact geometric description
(`geometry/README.md`; review, opening summary).  What was actually shown is
a promising retrospective diagnostic and a successful forecast of a withheld
time interval on objects selected as clean using the simulator's own labels.
There is no demonstrated end-to-end pass rate for what the player would
commit to, for the minimum observing budget, or for forecasting a newly
catalogued object (review 2).  The score used would also accept a sky that no
single geometry explains, so it shows evidence against unrelated wobbles, not
proof of one common cause (review 1).  The stronger claim "it is we who move"
cannot be supported by the log at all (`scoring_contract.md`; review 3).

### Exactly indistinguishable from one station (derived)

From `geometry/README.md` section 1, `scoring_contract.md` and review 3:

1. Unrestricted motion of the targets can reproduce any log.
2. A common rotation of the whole sky cannot be seen.
3. "We move" and "everything else moves in step with us": subtract the
   observer's path from every position and all relative directions and
   distances are unchanged.  Neither the intensity channel nor even a
   perfectly calibrated distance law breaks this (review 3).
4. Overall scale: only ratios of sizes to distances are measured.

So the measurement that `docs/02` section 4 asked for, one that separates
item 3, does not exist in these channels.  Economy of description can favour
"we move"; the data cannot force it.

### What was and was not tested

Tested (measured): the bearing argument on five seeds and a crowded variant,
four kinds of rival-generated control log, a forecast of a withheld time
interval, a 48-cell budget map of one procedure (`geometry/results/`);
recovery of an intensity exponent and a regression-only study of an
intensity-strength link (`intensity/results/`).

Not tested: the full scoring contract on any world; a forecast of a new
object from its first few observations; a perturbed home pair, a clock
defect, non-concentric proper motion; more than one world or noise draw per
map cell; any game kernel; the intensity channel's help to rung 1 (derived
only).

### How much observing it takes (measured, with limits)

In the one mapped world, span mattered far more than the number of epochs:
with two or more home periods the lock procedure passed every cell, at one
period half the cells (`map.csv`).  But only that one procedure was mapped,
on one world and one noise draw per cell; the reviewer reran one two-period
cell with new noise and saw one failure in six.  Two periods is a working
guess, neither a guarantee nor a hard boundary (review 2).

### Decisions for you

**(a) What rung 1 asserts** (review, open decision 1).
- Success is predicting the locking of bearings (and intensity).  Cost: the
  rung is weaker than its original wording; "it is us" moves to dynamics.
- Success is asserting observer motion.  Cost: the log cannot support it, so
  rung 1 becomes scripted, postponed, or needs a restricted rival stated in
  advance or a new kind of information.

**(b) What the scoring contract predicts** (review, open decision 2): all
targets; a subset chosen from early data only; or a new object after a fixed
number of early observations.  These are different experiments with
different budgets, and the existing results cannot set all three.

**(c) The intensity sense** (open since `docs/01` D2).
- Induced speed: the exponent and a strength link are both derivable.  Cost:
  the law is fixed and fully derivable.
- Brightness with luminosity independent of strength: the exponent is
  learnable.  Cost: no standard candles, so every distance must be geometric.
- Brightness tied to strength plus a small scatter: a calibration and a later
  anomaly.  Cost: the scatter is hard to see unless it exceeds the per-pair
  error and there are many pairs.

  The study author recommends induced speed, or brightness tied to strength
  with log scatter 0.1 to 0.2 and at least a fourfold strength spread
  (`intensity/README.md`).  That is the author's view.  The review adds that
  the pair counts behind it are not classification accuracy, and that the
  calibration depends on the exponent, kernel and distance errors (review 4,
  8).

**(d) Requirements that pull against each other.**  The configuration search
pilot found no eligible world among 14 long-lived candidates
(`search/pilot/pilot_summary.json`): the contract asked at once for objects
very close to the home pair, very far away, and in between, and very close
objects disturb the home pair (`search/README.md`).  The requirement that
forces very close objects appears only in the machine-readable contract and
rests on a test never run (review 10).  Options: drop it; place objects at
both distance extremes by design, as `search/README.md` proposes; or accept
a disturbed home pair, which the contract does not cover.  Each needs a new
search run.

**(e) Rung 3 information** (review, open decision 3): does the player
inherit a justified inertial frame and cross-pair strength calibration, with
genuine fresh starts?  If not, rung 3 must be tested by forecasting
observable logs along one history, which has not been done (see the review
status in `docs/05`).

---

**Part 2 spoils rungs 0 and 1 of Prototype 0.  Stop here if you intend to play blind.**

---

## Part 2 - method and numbers

### Observation model (derived)

Bearings are relative to the partner.  Write the smooth bearing of object k
as beta_k = m_k + n_k t.  For an observer on a circle of radius a centred on
the partner line and a target at fixed distance D_k from that centre,

    b_k = beta_k + arg(1 + eps_k exp(-i beta_k)),   eps_k = a / D_k
        = beta_k - eps_k sin(beta_k) + (eps_k^2 / 2) sin(2 beta_k) - ...

(`geometry/README.md` section 1; confirmed by the review.)  Period, phase and
sign of each wobble follow from the object's own smooth bearing, and with
the centre towards the partner every eps_k is positive.  Near objects sweep
more slowly than far ones (rates -0.2967 to -0.3138 against about -0.318,
`quick_stdout.txt`); the deficit fits 4 eps^2, the leading-order prediction
for a weak tracer near an equal pair, not an exact law (review, sound claims).

### Rivals and the lock procedure

A1: observer circle plus concentric drift, 3 parameters per object.  B: a
trend plus one sinusoid added to the angle, 5 per object.  C: A1 plus one
free sinusoid, 6 per object (`geometry/README.md` section 2).  B is only a
first-order approximation to a real circular epicycle, which adds tied
higher harmonics; an exact epicycle also takes 5 parameters and contains A1
(review 3).  So the large BIC margins measure the approximation, not the
power to separate observer motion from that rival: on the aligned control
the margin was 632, while an exact epicycle could lose by at most 79 under
the same formula.

`assess` fits eps with free sign per object, takes as the lock set the
objects whose wobble frequency is within 10 percent of their sweep rate, and
Fisher-combines phase offsets against independent uniform phases.  That
rejects "independent random phases", not "one geometry": the reviewer mixed
three aligned and three antiphase targets and `assess` still preferred
observer motion (log10 p -5.43, BIC margin +634; review 1).  A sign-consistent
fit with a stated number of allowed exceptions is needed.  The review also
found a sign bug when the fitted frequency comes out negative, not shown to
affect published numbers.

### Baseline and controls (measured, `quick.json`)

Baseline: 120 epochs over 6 home periods, noise 0.005 rad, 12 objects.  Ten
are period-matched; two members of another pair (frequency ratios 0.21,
0.22) are not.  Lock log10 p -12.2 (all) and -8.7 (near only); four more
seeds -9.1 to -10.0.  On the whole catalogue, C beats A1 by about 1159 BIC
units, so the data favour observer motion plus other motions, not A1 for
every object (review 2).  Controls: independent epicycles and
period-matched random phases rejected; synchronised aligned control
accepted, as degeneracy 3 requires; pure antiphase rejected.  The controls
are examples, not a null distribution (review, lesser issues).

### Forecasts (measured, with the review's reading)

- **Withheld interval** (fit the first 60 percent, forecast the rest): a
  genuine forecast.  On the five near objects A1 gives 0.0137 rad (0.0056 to
  0.0153 over five seeds), passing the contract.  On the full catalogue it
  gives 0.0249 rad, above the limit of 4 sigma = 0.0197, so it fails
  (`quick.json`; review 2).  The near set was chosen from simulator labels; a
  player's subset must be chosen from training data.  When a rival generates
  the data, A1 forecasts 8 to 11 times worse than B; when observer motion is
  true, B forecasts nearly as well.  The crowded variant gives 0.048 rad.
- **Withheld phase**: the near-object offsets (at most 0.0163 rad) are
  in-sample agreement of a fit to each object's full series, not a forecast
  of a new object.
- **Withheld amplitude**: a leave-one-out calibration of the rate-deficit
  coefficient, using each held-out object's full-series rate.  The 1 percent
  agreement (for example 0.1288 against 0.1302) is real but retrospective,
  in one world.

### Budget map (measured, `map.csv`)

Five near objects chosen from labels, eps 0.058 to 0.129, one world, one
noise draw per cell; spans 0.6, 1, 2, 4 home periods; epochs 15 to 120;
noise 0.002 to 0.03 rad.  `assess` alone preferred observer motion in 12/12
cells at spans 4 and 2, 6/12 at span 1, 1/12 at 0.6.  Forecasts, controls
and eligibility were not run per cell.  The reviewer's reseeded runs found a
failure at span 2, 15 epochs, 0.03 rad (review 2).

### Intensity (`intensity/README.md`, `results/`)

Model I = L r^-p.  To first order the intensity wobble is in quadrature with
the bearing wobble and their ratio gives p (derived; confirmed by review).

- **Exponent** (measured, 27 cells of 40 seeds): recovery works in the
  tested world, but the README's "within 2 percent" is false; means range
  0.9644 to 1.0268 for p = 1 and include 1.4587 for p = 1.5
  (`exponent_grid.json`; review 9).  Scatter is 1.07 to 1.46 times the
  first-order formula in this grid only; the reviewer's 25 fresh seeds at
  p = 1, N = 100, 3 percent noise gave SD 0.073 against the saved 0.057.  The
  1.5 planning factor is not a general bound.  The absolute error depends on
  p.  The far-object rate estimate does not affect p in this estimator, so
  far references are not an established prerequisite (review 9).
- **Strength link** (regression only, starting after reconstruction): with
  a trusted Gaussian error budget, 3 to 11 pairs suffice to show
  compatibility with a unit slope at known error variance, not proof of the
  induced-speed mechanism.  The least-squares counts (11 to 270) are sample
  sizes at which two separate rejection tests each passed 90 percent, scored
  using the true hypothesis; at 250 pairs, 77 percent of induced trials
  rejected both slopes (review 4).  The statistic log sum I r is
  distance-free only for p = 1, and shared distance errors were not modelled
  (review 8).  Within a pair, it is the range-corrected intensity ratio, not
  the raw one, that equals the inverse ratio of orbit radii (review 8).
- **Help to rung 1** (derived only): the 2N - 1 extra constraints are
  relative to unrestricted intensity amplitudes and phases, not independent
  tests against a physical epicycle, which already ties range to bearing.
  "Intensity alone gives only p eps" is first-order (review, lesser issues).

### Scoring contract in brief (`scoring_contract.md`, `.json` v0.2-provisional)

Pass rules: at least 3 period-matched objects and 60 percent of detected
wobbles; lock log10 p below -3; lock-set BIC margin above 10; A1 interval
forecast within 4 sigma and 1.2 times B; withheld phase within 3/SNR; both
rival controls rejected.  Given reviews 1 to 3, the lock and BIC rules are
too permissive, and the contract was never run end to end.

Measured means only the particular operating points.  The following are
design margins, not measured or derived (review 10): crowding radius of
about 20 home separations (the crowded run changed distance, strengths and
noise together); bearing spread 1.5 rad; distance change 20 percent; clock
and rotation error 0.1 rad; the 20 percent period exclusion; four lock-set
objects; signal-to-noise 6 per object; minimum noise 0.001 rad (the map used
0.002 to 0.03).  "3.75 epochs per period" is 3.5 sampling intervals per
period.  The second-harmonic requirement is in the JSON only.

### Not done

- The full contract on any world; a new-object forecast from early rows.
- Complication runs: perturbed home pair, clock defect, non-concentric
  proper motion.
- Several worlds and noise draws per map cell; cadence as its own axis.
- A sign-consistent lock score; an exact epicycle rival; model B2.
- The second-harmonic test; intensity help to rung 1 simulated; a
  classification rule with a confusion matrix for the strength test.
- Any game kernel; a configuration search beyond the 14-candidate pilot,
  whose distance-change check covered incomplete windows (`docs/06` code
  review, item 3).

### Corrections and discrepancies

The first version of this document listed four discrepancies; the review
settles them as follows.

- Exponent means "within 2 percent": false; worst 3.6 percent (review 9).
- Least-squares pair counts 28, 250, 70, 270 in `intensity/README.md` versus
  `null` in `strength_slope.json`: the current code reproduces the README;
  the saved file probably came from a stricter earlier rule, provenance
  unknown (review 4).  Either way they are not classification counts.
- Phase offset 0.017 rad (READMEs) versus 0.0163 (`quick.json`): rounding,
  and in-sample in any case (review 2).
- The pilot mixed a default contract and v0.1; its binding failure, the
  second harmonic, is in the JSON but not the Markdown or the geometry code
  (review 10).
