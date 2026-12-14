# Configuration search (docs/01 section 7, item 2)

Tooling to sample hierarchical configurations, integrate them for a long
time, measure what a designer needs, and score them against a contract.
Everything here takes the kernel and the scoring contract as plug-ins.
All worlds produced here are study worlds under whatever kernel is passed,
not the game.

Units: lengths in initial home-pair separations (d_home = 1), times in home
periods.  For any kernel the home strength is set to G_home = pi / f(1), which
gives an isolated equal home pair a period of exactly 1.

## How to run

    uv run python -m search.run --n-candidates K --seed S --kernel plain --out DIR \
        [--kernel-factory module:callable] [--contract path.json] [--sampler params.json] \
        [--t-end 1000] [--rtol 1e-9] [--quiet]

- `--kernel-factory mod:fn` imports `fn()` and uses the returned Kernel
  (any object with vectorised `speed(r)` and `potential(r)`); this package
  needs to know nothing about it.
- Output: `DIR/candidates.jsonl` (one line per candidate, written as each
  finishes, so a killed run keeps what it did) and `DIR/summary.json`.
- `--quiet` prints only counts and score quantiles.  Per-candidate errors
  are recorded as an exception type name only.  Any failure in set-up or
  execution (for example a missing `--kernel-factory`) prints one line,
  `{"error": "search failed", "type": <built-in exception name or
  "Exception">}`, with no traceback, and exits with status 2.
- From Python: `from search.run import run_search`;
  `cands, summary = run_search(n, seed, kernel, contract, SamplerParams(...), IntegrationSettings(...), on_candidate=None)`
  returns everything in memory.  Nothing is written.
- Tests: `uv run pytest tests/test_search.py -q` (about 2 s).

## Pieces

- `sampler.py`: `SamplerParams` gives the number of co-rotating pairs,
  singles and opposite-sign translating pairs (inclusive ranges), the
  strength classes (multiples of G_home), the separation and distance
  ranges (log-uniform distance), the chance that a group is negative, and
  `hierarchy_ratio`.  Group centres must be further apart than
  hierarchy_ratio times the larger group size.  Defaults: 3-4 pairs, 1-3
  singles, no translating pairs, classes (0.3, 1, 3), separations 0.6-2,
  distances 6-800.
- `integrate.py`: `long_integrate` runs the candidate and a twin (offset
  rms `twin_offset`, default 1e-7 d_home) as one stacked state with
  `solve_ivp` DOP853, in chunks of 25 periods.  It keeps states only every
  `sample_dt` (0.25), so memory is bounded.  Velocities at the samples come
  from `sim.dynamics.velocities`.  It stops early on a close approach (any
  distance below 0.1 of the initial minimum) or an ejection (a bound object
  beyond 3 times the initial radius about the |Gamma|-weighted centre).
  Translating pairs are left out of the ejection test.  Drift of H, P and L
  is checked at every sample.
- `metrics.py`: see below.
- `score.py`: `score(metrics, contract) -> (eligible, score, reasons)`.

## Metric definitions

- `lifetime`: the first sample at which any co-rotating pair, home
  included, stops being mutual nearest neighbours (`end_event =
  "exchange"`), or the early-stop time (`close_approach`, `ejection`), or
  else the run length.  It is checked every 0.25 periods.
- `pairs[]`: for each pair, within the lifetime: mean separation, its
  fractional range, the period from the mean instantaneous angular rate
  (cross(dr, dv) / |dr|^2, computed exactly, so there is no aliasing), the
  period stability (std / mean of that rate), and the net drift of the
  pair centre.
- `objects[]`: for each object, seen from the observer (home member 0):
  distance min, median and max; the parallax amplitude
  `d_home / (2 D_median)`; the largest fractional distance change,
  (max - min) / median, over every complete window of
  `span_in_sweep_periods` (default 4) that starts at a sample (windows are
  chosen from the actual timestamps); and the inertial and
  partner-relative angular rates (quantiles).
- `home`: the largest fractional deviation of the home separation from its
  initial value, its std, the std of the rotation rate, the mean period, and
  `phase_nonuniformity_window_rad`.  That last one is the largest residual
  of the home-pair angle from a straight-line fit, over the same complete
  windows.
- `horizon`: the first sample at which any object's bearing (relative to
  the partner, from the observer) differs between the twins by more than
  `horizon_tol` (0.005 rad, the contract's recommended noise).  The initial
  offset is 1e-7 rms.  If this never happens, the horizon equals the run
  length and `horizon_censored` is true.  `divergence_rate` is the slope of
  log(rms twin separation) against time.  It is a crude Lyapunov estimate,
  floored near 0.003 per period when growth is not exponential.

## Contract names (looked up at top level, then in `eligibility`, `thresholds`, `search`)

Search-side, with defaults: `min_lifetime_periods` 1000,
`min_horizon_periods` 50, `min_pairs` 3, `min_singles` 1,
`min_strength_classes` 2, `max_H_rel_drift` 1e-6, `max_home_sep_frac_dev`
0.05.

Read from `analysis/identifiability/scoring_contract.json` v0.1:
- `sigma_rad`, `epochs` and `span_in_sweep_periods` come from
  `recommended_budget.*.recommended`.
- `lock_set_min_objects` and `lock_snr_min` count objects with
  eps * sqrt(N/2) / sigma >= lock_snr_min and eps <= `eps_max`.  Here eps
  is the parallax.
- `far_reference_objects_min` uses snr <= 1.
- `second_harmonic_objects_min` uses eps^2/2 >= 4 sigma sqrt(2/N).
- `max_fractional_distance_change_over_span` and
  `home_rotation_phase_nonuniformity_max_rad` are read as named.

Not yet mapped: `lock_set_bearing_spread_min_rad`, `period_separation_rule`
and `clock_phase_error_over_span_max_rad`.  I also take the contract's
"sweep period" to equal one home period.  That holds for distant, slow
objects but is an approximation.

The score is 0.5 times the fraction of checks passed, plus 0.2 times
min(1, lifetime / min), plus 0.2 times min(1, horizon / min), plus 0.1
times min(1, lock set / min).  It is a ranking aid only; eligibility is the
real filter.

## Cost (measured, this VPS, one core, plain kernel, rtol 1e-9, twins included)

- A 10-object system takes 0.3 s for 20 home periods (0.2 s at rtol 1e-7)
  and 3-17 s for 200 periods.
- 1000 home periods: 10-47 s per candidate, median 16 s, over 14
  candidates.
- Cost is set by the fastest pair (a strong class at small separation has a
  period of about 0.1 home periods).
- So a local search manages about 5-10 candidates per 150 s job.  A search
  over hundreds needs Modal (embarrassingly parallel by candidate index;
  not yet wired up).  Cheaper options, untried: run at rtol 1e-8, raise the
  lower end of `sep_range`, or drop the twin when the horizon is not needed.

## Pilot (plain kernel, study worlds; `search/pilot/`)

14 candidates (9-13 objects each), 1000 home periods, seeds 1 (7 of 12
completed before the 150 s limit) and 2 (7, scored with the
identifiability contract).  Combined summary in `pilot/pilot_summary.json`.

- **Lifetime:** 14/14 kept every pair intact for 1000 periods, with no
  exchange, close approach or ejection.  At these hierarchy ratios (6 or
  more) the hierarchical samples are long-lived.  The pilot is too small to
  see what limits lifetime.
- **Prediction horizon** (offset 1e-7, tolerance 0.005 rad): 10/14 never
  diverged within 1000 periods.  The other 4 had horizons of 309, 335, 600
  and 652 periods.  Those 4 have the 4 largest home perturbations (1 to 4
  percent separation deviation), and 3 of them have the largest
  fractional distance changes.  I have not checked which neighbour causes
  this.
- **Home pair:** the separation deviates by 0.1 to 4 percent, and the phase
  non-uniformity over 4 periods is 0.001 to 0.07 rad.
- **Invariants:** H_rel drift is 1e-7 to 2e-5 at rtol 1e-9.  4 candidates
  fail the default 1e-6 threshold; either tighten rtol or relax the
  threshold.  L_rel is 1e-11 to 1e-9.
- **Eligibility: 0/14.**  The binding failures are geometric and come from
  the sampler's distance range, not from dynamics:
  - The second harmonic (14/14 fail) needs eps >= 0.08, that is
    D <= 6 d_home.
  - Far references (12/14 fail) need snr <= 1, that is D >= about 630
    d_home at sigma 0.005, N 80.
  - The lock set (8/14 fail) needs D <= about 80.

  With these numbers the contract asks for objects at D <= 6 and D >= 630
  at once, together with at least 4 at D <= 80.  An object at D <= 6
  perturbs the home pair strongly (compare the four short-horizon
  candidates above), so these requirements pull against each other.  The
  next search should widen the distance range (for example 4 to 2000) and
  place singles at the two ends deliberately.

## Known limits

- **The pilot predates fixes and the current contract.**  The seed-1 batch
  was scored with the default contract and the seed-2 batch with contract
  v0.1, while the current contract is v0.2.  v0.2 wraps thresholds as
  `{"value": x}`.  The pilot ran before the lookup understood that format
  and before two review fixes.  The first fix made the distance-change and
  phase windows span the full 4 periods from every sampled start; before,
  they spanned 3.75 periods and skipped starts, so the old values can be
  slightly low.  The second fix made `--quiet` hide set-up errors.  Nothing
  has been re-run, so the eligibility counts above are provisional.
- **The second-harmonic requirement comes only from the contract JSON.**
  `second_harmonic_objects_min` is in the contract JSON, but neither the
  identifiability Markdown nor its study supports it.  It is the check that
  failed in 14 of 14 pilot candidates, so treat that result with caution
  until the identifiability side confirms or drops the rule.
- Not yet mapped from v0.2: `crowding`, `lock_set_bearing_spread_min_rad`,
  `period_separation_rule` and `clock_phase_error_over_span_max_rad`.

- The pilot is small (14 candidates), with no figures yet and one kernel.
- The lifetime and early-stop checks use samples every 0.25 periods, so a
  brief close passage between samples can be missed.
- The horizon is censored at the run length.  Rounding and truncation
  noise set a floor below which the twin offset means nothing (the
  stacked integration shares steps, which helps).
- The mutual-nearest-neighbour test can flag a wide, weak pair passing
  near a single as an "exchange" even when nothing is exchanged.
- Translating pairs are sampled but not yet studied.
