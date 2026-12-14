# Rung 1 scoring contract (bearings) - provisional v0.2

Reviewed in docs/06-codex-review-of-studies.md; several claims here are corrected there and in docs/04.

Machine-readable twin: `scoring_contract.json` (same directory; it is the
authority for numbers and tags every threshold as measured or analytic).
Written 2026-11-23.  "Measured" means measured on open plain-kernel study
worlds invented for this study, not on the game.  Evidence is in
`geometry/results/quick.json` and `geometry/results/map.csv`; the write-up is
`geometry/README.md`.  The budget map has one world and one noise
realisation per cell, so treat measured thresholds as first estimates.

## What rung 1 can and cannot mean

Bearings are measured relative to the partner.  Write the smooth bearing of
object k as beta_k(t) = m_k + n_k t.  If the observer rides a circle of
radius a whose centre lies on the line to the partner, and object k stays at
distance D_k from that centre, then exactly

    b_k = beta_k + arg(1 + eps_k exp(-i beta_k)),   eps_k = a / D_k
        = beta_k - eps_k sin(beta_k) + (eps_k^2 / 2) sin(2 beta_k) - ...

So the observer-motion account fixes three things per object with no free
parameter: the wobble period equals that object's own sweep period; the
wobble phase is locked to the object's own bearing (zero when the object is
in line with the partner or opposite it); the sign pulls the object towards
the partner direction.  Only the amplitude eps_k is free.

Exactly degenerate, not removable with this channel:

1. Unrestricted target motion reproduces any log.
2. A common rotation of the whole sky is unobservable.
3. "We circle" versus "every target rides a synchronised epicycle aligned
   with the partner direction".  Measured: the procedure accepts this
   control as observer motion, as it must.
4. Overall scale: only a / D_k is measured.

So the discoverable statement is: **the wobbles of many objects have one
common cause tied to the partner direction**, against the restricted rival
"each object wobbles on its own" (free period, amplitude, phase per object).
If the rung must mean literally "the observer moves", that is the
no-discriminator outcome below.

## What a world needs (eligibility)

| Requirement | Value | Basis |
|---|---|---|
| Objects in the lock set | at least 4 (3 for the lock, 1 withheld) | analytic; worlds with 5 passed |
| Wobble signal-to-noise eps sqrt(N/2) / sigma of each | at least 6 | measured (passes down to about 5 at span 2 or more; first guess was 8) |
| Spread of their mean bearings | at least 1.5 rad | analytic |
| Largest eps | at most 0.3 | analytic |
| Far reference objects with weak wobble | at least 2 | analytic |
| Own periodic motion of a lock-set object | abs(1/P_own - 1/P_s) * span at least 1.5 cycles, else exclude it | analytic; one measured point |
| Crowding | no object of strength comparable to the home pair within about 20 home separations of the lock set | measured, two points |
| Distance change over the span | under 20 percent | analytic, untested |
| Home rotation and clock phase error over the span | under 0.1 rad each | analytic, untested |

Note for the configuration search: under the plain kernel a weak near object
is carried round the home pair, and its sweep rate falls short of the far
rate by the fraction 4 eps^2 (measured coefficient 3.99 in an equal-pair
study world).  Strictly static targets do not exist.  Score against
"observer circle plus concentric drift" (model A1, 3 parameters per object).

## Budget and noise

| Quantity | Minimum | Recommended | Basis |
|---|---|---|---|
| Span in sweep periods | 2 | 4 | measured: 24 of 24 cells pass at span 2 and 4, 6 of 12 at span 1, 1 of 12 at 0.6 |
| Epochs | 15 | 60 | measured for the lock; 60 so the forecast split has data on both sides |
| Epochs per sweep period | 4 | 6 or more | measured at 3.75; more than 2 is the alias limit |
| Bearing noise (rad) | 0.001 | 0.005, up to 0.03 | measured for eps of 0.058 or more |

## Validation protocol for a candidate world

Run `analysis.identifiability.geometry.core.assess(t, B)` on a log taken
through `sim.observer.observe_at_readings` at the budget.  It uses the log
only.  Pass requires all of:

- at least 3 period-matched objects, and at least 60 percent of detected
  wobbles period-matched;
- Fisher-combined phase-lock log10 p below -3 (measured: study worlds -7.7
  to -12.2; random-phase control -1.3);
- on the lock set, BIC of the free-epicycle model B worse than A1 by more
  than 10 (measured: +82 to +365; random-phase control -3060);
- withheld interval: fit the first 60 percent, forecast the rest; rms of A1
  at most 4 sigma and at most 1.2 times that of B (measured: 1.1 to 3.1
  sigma in clean worlds; in rival-generated controls A1 is 8 to 11 times
  worse than B);
- withheld object, phase: offset from the lock at most 3 / signal-to-noise
  (measured: 0.017 rad at most for near objects);
- negative controls `independent` and `matched_random` from
  `core.kinematic_positions`, at the same budget and noise, must not prefer
  observer motion (measured: both rejected).

Optional, withheld object, amplitude: predict eps from the object's
sweep-rate deficit with the relation fitted on the other objects.  Measured
leave-one-out error 1 percent in one clean plain-kernel world.  The relation
depends on the kernel and was not checked in crowded worlds.

## No-discriminator outcome

Declare it when: fewer than 3 lockable objects at the allowed budget; or the
budget cannot cover 2 sweep periods; or lock-set bearings span under 1 rad;
or the home rotation or clock is too irregular and no far reference exists;
or the rung is required to assert that the observer, rather than everything
else coherently, moves.  Then rung 1 is scripted, postponed until dynamics
supplies the tie-break, or needs an extra measurement.

## What would revise this

A budget map over several worlds and noise realisations; the complication
runs not done (perturbed home pair, clock defect, non-concentric proper
motion); the intensity stream's result; a far-reference re-timing version of
the lock test; the game kernel's long-range form.
