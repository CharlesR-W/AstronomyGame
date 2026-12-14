# Intensity channel: identifiability study

Reviewed in docs/06-codex-review-of-studies.md; several claims here are corrected there and in docs/04.

Question: what can the player learn from the per-object intensity in the log?
Study world only (open, plain kernel, not the game): equal home pair (baseline 1),
one near single at D = 6 baselines (eps = a/D = 0.083), three far singles.
The fit uses only player-visible columns (partner-relative bearing, intensity, time).

Files:
- `exponent.py`: Q1 fit and grid, result `results/exponent_grid.json`.
- `strength_slope.py`: Q2 Monte Carlo (regression step only, no dynamics), result
  `results/strength_slope.json`.
- `contract_inputs.md`: what a sealed world must satisfy.
- Tests: `tests/test_identifiability_intensity.py` (4 tests, about 1 s).

Labels: **derived** means first-order algebra; **measured** means from the result files.

## Q1. Can the player recover the distance exponent p?

Derived.  To first order in eps, for an observer on a circle of radius a:
bearing psi = beta + Omega t = const - eps sin(beta), and
ln I = const - p eps cos(beta), with I = L r^-p.  So p = (cos-coefficient of ln I) /
(sin-coefficient of psi).  The coefficients a and D cancel.  Intensity alone gives
only p·eps, which is degenerate with distance and with the home orbit size.
Predicted error: sigma_p/p = sqrt(2/N) sqrt((sigma_I/(p eps))^2 + (sigma_b/eps)^2).
Under induced speed p is the local log-slope of the kernel at D (1 for the plain law).

Measured (`results/exponent_grid.json`; 40 seeds per cell, 3 home periods,
sigma_b = 0.003 rad, sigma_I in {1, 3, 10} %, N in {30, 100, 300} epochs, three laws:
induced speed (p = 1), brightness p = 2, and p = 1.5 with luminosity independent of strength):
- **p is recovered without material bias.**  Every mean lies within 2 % of the truth.
  At N = 300 and 1 % noise there is a small systematic of +0.005 to +0.008
  (up to 3.8 standard errors), which I attribute to unmodelled slow motion and
  O(eps^2) terms.  I have not verified this.
- **The scatter is 1.0 to 1.5 times the formula.**  It is about 1.1 to 1.25 times at
  N = 100, about 1.3 times at N = 300, and about 1.45 times at N = 30 (9 regressors
  against few points).  The fit's own standard error tracks the scatter (a 40-seed
  check at N = 100, 300, 1000 gave 0.195/0.197, 0.134/0.113, 0.053/0.061).
  For planning, use 1.5 times the formula.
- Example: 3 % intensity noise with N = 100 gives sigma_p of 0.057 at p = 1.
- Caveat: the three laws reuse the same noise seeds, so they are not independent
  samples, and the absolute sigma_p is the same across laws, as the formula predicts.
- The home sweep rate Omega comes from the coherence of the far objects, to within
  about 1e-5.

## Q2. Does intensity reveal dynamical strength?

Derived.  Under induced speed, for a same-sign pair k: 2 pi sum over members of
I r = kappa S_k, where S_k = 2 pi d_k^2 omega_k comes from period and separation.
So y = ln(sum I r) against x = ln S has slope 1 if intensity tracks strength, and
slope 0 if luminosity is independent of strength.  A second check, within a resolved
pair, needs no global constant: the intensity ratio equals the inverse ratio of the
members' orbit radii.  That check was not simulated.

Measured (`results/strength_slope.json`; 2000 trials, sigma_x = 0.05, criterion: both
hypotheses classified correctly in at least 90 % of trials).  Pairs needed:

| sigma_y | strength range | ln L scatter (independent case) | error budget trusted (chi-square of slope 1) | budget not trusted (OLS t-tests) |
|---|---|---|---|---|
| 0.05 | x2 | 0.3 | 4 | 28 |
| 0.05 | x2 | 1.0 | 3 | 250 |
| 0.05 | x4 | 0.3 | 3 | 11 |
| 0.05 | x4 | 1.0 | 3 | 70 |
| 0.2 | x2 | 0.3 | 11 | 38 |
| 0.2 | x2 | 1.0 | 4 | 270 |
| 0.2 | x4 | 0.3 | 6 | 13 |
| 0.2 | x4 | 1.0 | 3 | 72 |

- A player who trusts their error budget needs only a handful of pairs (3 to 11).
  Without that trust, the number depends mostly on the spread of strengths: a narrow
  spread (x2) with scattered independent luminosities needs hundreds of pairs.
- **Trap (measured):** errors in ln S attenuate the OLS slope by var(x)/(var(x) + sigma_x^2).
  The measured slopes were 0.943 for a x2 spread (0.941 predicted) and 0.985 for x4.
  With many pairs, a naive fit therefore rejects slope 1 even though intensity truly
  tracks strength.  A player who does not correct for errors in variables (for
  example with a Deming fit) will draw the wrong conclusion.
- Correlated luminosity, L = S times scatter sigma_c (strength range x4, budget test,
  rate at which the scatter was detected):
  - sigma_y = 0.05: sigma_c = 0.1 is detected 52 / 78 / 95 % of the time with
    5 / 10 / 20 pairs; sigma_c = 0.05 at most 38 %.
  - sigma_y = 0.2: only sigma_c of 0.4 or more is detected reliably (93 % with 10 pairs).
  - So a hidden scatter much smaller than the per-pair error is invisible.

## Q3. Does intensity help rung 1 (the wobble is our own motion)?

Derived only; not simulated.  Observer motion predicts, for every near object,
a bearing term -eps sin(beta) and an intensity term -p eps cos(beta).  The two are
in quadrature with the same eps, every object is brightest when opposite the
partner, and one p is shared by all objects.  That gives 2N - 1 extra checkable
constraints for N near objects.  How the rival explanations fare:
- Free circular epicycles at the home period reproduce both channels exactly.
  Only economy rejects them (N + 1 parameters against 2N).
- Motion only across the line of sight, at fixed range: rejected by any detected
  intensity modulation.  A 5 sigma detection needs about 50 (sigma_I/(p eps))^2 epochs
  (formula).  Per Q1, multiply by about 2 for the measured excess scatter.
- A common-mode wobble of the reference direction: rejected by the bearings alone.

If p = 0 the intensity channel carries nothing for rung 1.

## Design assessment (the recommendation is mine)

- Induced speed: p and the strength link can both be derived eventually.  The near
  pairs break the rung-2 circularity between strength and distance (3 to 11 pairs
  if the player trusts the error budget).  The cost is that the law is fixed and
  derivable.
- Brightness with independent luminosity: p is learnable in the same way and
  rung 1 is helped equally.  But there are no standard candles, so rung 2 must
  measure every distance geometrically.
- **Recommendation (mine):** use induced speed, or brightness with L proportional
  to |Gamma| times a scatter sigma_c of about 0.1 to 0.2.  The latter gives rung 2
  a real calibration plus an anomaly that becomes measurable with about 10 to 20
  pairs at 5 % per-pair error.  Give at least a x4 spread in strength, because a
  x2 spread makes the slope test slow and the errors-in-variables trap bites harder.
