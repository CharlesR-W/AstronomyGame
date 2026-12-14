# Rung 3: the rival model classes, written out

Status: design document, first draft (2026-11-23).  Answers docs/01 section 7
item 4 and the critique in docs/02 section 3.  Three kinds of statement are
kept apart and labelled: **[derived]** (follows from the equations here, by
hand, not checked numerically tonight), **[design]** (a proposal the designer
can reject), and **[numerical]** (section 7 only: a small study-world demonstration).  Nothing here
depends on, or speculates about, the game's actual kernel or configuration.

**Review status (2026-11-23).**  Reviewed by GPT-6.2 Astra in
`docs/06-codex-review-of-studies.md` (findings 5, 6, 7 and 11).  The text
below has not been rewritten yet, apart from one table row in section 7.  A
reader must apply these corrections:

- **"No pairwise central class can equal it" is false as stated.**  There is
  an exact counterexample with a linear radial function, g(d) = k d, which
  reproduces B1 with phi(d) = k^2 G d on the same trajectories.  The
  defensible claim is predictive sufficiency and economy against specified
  rivals over sampled configurations, not exclusion of all pairwise
  second-order laws.
- **Section 7 is not the player's situation.**  It is a reset, oracle-frame,
  known-strength comparison: both classes get the true signed strengths and
  noisy Cartesian positions in an inertial frame, and configuration 2 is a
  fresh start rather than a later stretch of one history.  A single station
  supplies none of these.  A fair test would forecast observable logs along
  one history with the same calibration for both classes; it has not been
  done.
- **The B1 row for the world with the translating pair mixed two runs.**  The
  weaker start gives fit RMS 0.3303, forecast RMS 2.449 in configuration 1 and
  3.381 in configuration 2 (`analysis/rung3/results/demo_full_altstart.json`);
  the configuration 2 forecast did not fail.  The row is now corrected.
  Further: fit RMS there is distance to the noiseless truth, as a
  two-coordinate RMS, not the residual against observations; the reviewer
  found other starts with fit RMS 0.173 and 0.174, still forecasting badly
  (about 3.9).  So the result supports "the B1 fits tried forecast badly", not
  "B1 cannot fit at all".  The factor of about 100 in forecast error holds for
  configuration 1 only; it is about 18 in configuration 2.
- **Class D and zero slip.**  The statement that D predicts like A when slip
  is zero is wrong for finite inertia: started with zero slip on a circular
  orbit of A, D has zero acceleration at that instant while A has centripetal
  acceleration.  A is a limit of D, not generally an exact subset.  Not
  seeing loops does not by itself bound inertia; a bound needs a forward
  calculation showing that larger inertia would have produced a detectable
  departure after fitting the nuisance parameters.
- **Rival table (section 3) needs three qualifications.**  (1) A finite
  pair's centre moves with the strength-weighted average of the external
  velocities at its two members; "the field at the centre" is a tight-pair
  approximation, and a first-order law can still carry the effects of an
  encounter in positions.  (2) B1's circular-orbit condition is
  omega^2 = (Gamma_1 + Gamma_2) phi(d) / d; rejecting positive-total and
  negative-total pairs together needs overlapping separations or a sign
  restriction on phi, an equal-opposite pair in B1 can translate inertially
  if phi(d) = 0, and for B2 the prefactor involves charges and inertias.
  (3) A hidden-centre law needs only the same phi_h(r)/r at the two radii of
  a given unequal pair, not a globally linear law; and an epicycle expansion
  can describe a one-off event on a finite interval, its weakness being
  parameter cost and transfer.

## 1. Setting and notation

Objects are points `r_i` in the plane, `i = 1..N`.  `R` is rotation by +90
degrees.  `s_ij = r_i - r_j`, `d_ij = |s_ij|`, `n_ij = s_ij / d_ij`.

Rung 3 inherits from rung 2: positions in the plane (distances, up to the
noise of the rung 1-2 reconstruction), a clock, the pair periods, and a
strength `Gamma_i` for each object.  Two facts about that inheritance matter
below.  First, strength ratios within a pair are law-independent: they come
from where the centre of rotation sits on the line of the pair.  Second, the
overall scale of strengths is a convention, since only products such as
`Gamma_j g(d)` ever appear; we fix it once and never fit it.

The radial function is unknown throughout.  Every class below carries its
radial function as a free function, represented in practice by `K`
parameters (for example a spline in `ln d` with `K` knots over the sampled
range of separations).  A class "predicts" a configuration when, given its
fitted parameters and the stated initial data, it integrates its equations
forward and returns positions at the requested clock readings; the
comparison with data is then made through the same observation channel
(bearing and intensity), or directly on inherited positions where rung 2 has
already supplied them.

## 2. The classes

### Class A: first-order, pairwise-additive, transverse

    dr_i/dt = sum_{j != i} Gamma_j g(d_ij) R n_ij .                       (A)

- State: the `2N` positions.  No velocities exist as state.
- Free: the function `g` (`K` parameters) and the strengths (`N - 1`
  after the scale convention; mostly inherited from rung 2).
- Initial data: positions at one instant, `2N` numbers, all observed.
- Free parameters per new configuration: zero.

Why someone proposes it: it is the rung 2 pair law, made additive.  Each
same-sign pair rotates rigidly at `omega = (Gamma_1 + Gamma_2) g(d)/d`, and an
equal-and-opposite pair translates at `|Gamma| g(d)` perpendicular to its line
(docs/refs/physics-claims.md section 1, which gives the general-kernel form).

A natural enlargement, **A+**, adds a radial component:
`dr_i/dt = sum_j Gamma_j [g(d_ij) R n_ij + h(d_ij) n_ij]`, `2K` kernel
parameters.  A+ is the honest container for "first order" because it does
not presuppose that motion is transverse; the data then measure `h`.

### Class B: second-order, pairwise central forces

The general member is

    m_i d^2 r_i/dt^2 = - sum_{j != i} q_i q_j phi(d_ij) n_ij ,            (B)

with inertias `m_i`, charges `q_i` and a radial force function `phi`.

- State: `2N` positions and `2N` velocities.
- Free: `phi` (`K` parameters), and inertias and charges (up to `2N - 2`,
  or `N - 1` if both are tied to the inherited strengths).
- Initial data: positions (observed) and `2N` velocities, which are not
  observed and must be fitted from a run-in interval of each configuration.
- Free parameters per new configuration: `2N` (the velocities).

Two sub-cases are the ones a reasonable rival would actually write down.

**B1, gravity-like:** tie both inertia and charge to the inherited strength,
`m_i = Gamma_i`, `q_i = Gamma_i`, so that
`d^2 r_i/dt^2 = -sum_j Gamma_j phi(d_ij) n_ij`.  This is the one-derivative-up
twin of A with `R` removed, and it inherits A's centre of rotation exactly:
`sum_i Gamma_i d^2 r_i/dt^2 = 0`, so the `Gamma`-weighted centre moves
uniformly and can sit outside an opposite-sign pair, as observed.

**B2, positive inertia:** `m_i > 0`, charges signed.  This is what "real
bodies with mass" suggests, and it obeys action and reaction with positive
weights, so the centre of mass lies between the members of any pair.

**Bh, hidden centre(s):** objects do not act on each other; each accelerates
toward one or more unseen centres `X_c` with strengths `Q_c`:

    d^2 r_i/dt^2 = - sum_c Q_c phi_h(|r_i - X_c|) (r_i - X_c)/|r_i - X_c| .

Free: `phi_h` (`K`), `3` per centre (`X_c`, `Q_c`; `5` if centres move
uniformly), and `2N` velocities.  This is the Ptolemaic rival: it is what one
proposes if one doubts that the visible objects are the agents at all.

### Class C: kinematic, no dynamics (epicycles)

Each object's track in the observer's frame is a sum of uniform circular
motions and a uniform drift:

    z_i(t) = a_i + b_i t + sum_{k=1..M} c_ik exp(i w_k t) ,

with complex `a, b, c` and a shared frequency list `w_k`.  Free: `M`
frequencies, plus `4 + 2M` numbers per object.  This is the rung 0 to 1
catalogue raised to a model: the rival who says "we have periods; the rest is
bookkeeping".  It has no notion of cause and nothing to carry to a new
configuration.

### Class D: second-order with a velocity-dependent (Magnus-like) force

    m_i d^2 r_i/dt^2 = Gamma_i R^T ( dr_i/dt - u(r_i) ) ,
    u(r_i) = sum_{j != i} Gamma_j g(d_ij) R n_ij .                          (D)

The force is perpendicular to the object's velocity relative to the local
flow `u`, as a lift force is.  Free: everything in A, plus `N` inertias
(often one ratio `m/Gamma`), plus `2N` initial "slip" velocities
`dr_i/dt - u(r_i)`.  The fluid-mechanics literature calls this a massive
point-vortex model (not re-read tonight).

**[derived]** As `m_i -> 0` the bracket must vanish and D reduces to A.  For
small `m_i`, the slip `w_i = dr_i/dt - u(r_i)` obeys, to leading order,
`dw_i/dt = (Gamma_i/m_i) R^T w_i`, so it gyrates at frequency
`Omega_i = Gamma_i/m_i` with constant amplitude: each object traces small
loops of radius `|w_i|/Omega_i` about its A path.  D is a strict superset of
A, so A-data can only bound `m` and `|w|`, never refute D.

Why it is a real rival: it is the conservative move.  It keeps everything A
explains and keeps the familiar belief that bodies have inertia.

## 3. What each class does with each configuration

The table is **[derived]** unless marked.  "Absorbs" means the class fits the
observation by spending the named parameters; "fails" means no member of
the class fits it.

| Observation | A | B1 | B2 | Bh | C | D |
|---|---|---|---|---|---|---|
| Same-sign pair: rigid rotation, constant `d` | predicts, no tuning | absorbs: 2 relative velocities tuned to a circular orbit, per pair | absorbs, same tuning | absorbs: one centre per pair | absorbs: one term per pair | predicts if slip is zero |
| Period against separation, many pairs | one `g` fits all | one `phi` fits all, but `omega^2` not `omega` scales with `Gamma_1 + Gamma_2` | as B1 | one centre law; unequal pairs need `phi_h(r)` proportional to `r` | one free frequency per pair | as A |
| Sense of rotation | fixed by the sign of `Gamma_1 + Gamma_2` | set by initial velocity: a coincidence if always the same | as B1 | as B1 | free | as A |
| Unequal opposite pair: rotates about a point outside the segment | predicts | predicts the point; pairs with `Gamma_1 + Gamma_2 < 0` cannot orbit if same-sign positive pairs can (needs `(Gamma_1+Gamma_2) phi > 0`) | **fails**: centre of mass lies inside | absorbs with a centre per pair | absorbs | as A |
| Equal-and-opposite pair: steady translation perpendicular to its line | predicts speed `|Gamma| g(d)` | **fails unless `phi(d) = 0`**: the pair accelerates uniformly along its line (the negative-mass runaway) | absorbs: no net relative force needed, so `phi(d)` must vanish there, and the common velocity is free | absorbs: two free velocities, no centre nearby | absorbs: drift term | as A |
| Translation speed against `d`, several such pairs | same `g` as the rotating pairs | (fails above) | free velocity each: the match to `g` is a coincidence | as B2 | free | as A |
| Single passing a pair | single circles the pair's centre (if the pair's total strength is nonzero) at speed set by `g`; pair's centre is displaced, and its drift returns to nearly its old value once the single is far | single deflects; lasting change of velocity (an impulse) in general | as B1 | single is not deflected by the pair and the pair is not disturbed | cannot describe a one-off event | as A, plus slip loops excited if the passage is fast compared with `1/Omega` |
| Drift of a pair's centre in the field of others | velocity is the present field, `sum_k Gamma_k g R n` evaluated at the centre | acceleration is the present field; velocity integrates the past | as B1 | as B1 | linear drift per object | as A |
| Same objects, new configuration, strengths carried over | predicts from one snapshot, nothing refitted | needs `2N` new velocities from a run-in | as B1 | needs new centres and velocities | nothing to carry over | as A, plus new slips |

The non-discriminating observations are the isolated pair ones: rigid
rotation, period against separation, and the location of the centre.  A
single pair is too simple to separate the classes, for a reason worth stating
exactly.

**[derived] The second-order form of A.**  Differentiating (A),

    d^2 r_i/dt^2 = sum_{j != i} Gamma_j Dk(s_ij) (v_i - v_j) ,   v_i = dr_i/dt,

with `k(s) = g(|s|) R s/|s|`.  Substituting (A) for the `v`s gives an
acceleration field `a_i(r)` with no free velocities.  For `N = 2` it is
`a_1 = -omega^2 (r_1 - c)`, central and along the pair's line, so an isolated
pair is reproduced exactly by a pairwise central force (B1 with a suitable
`phi`, given circular-orbit velocities).  For `N >= 3`, `v_i - v_j` contains
`Gamma_k` terms from every third object, so `a_i` contains products
`Gamma_j Gamma_k` depending on two separations at once: **three-body terms**.
No member of B (pairwise, central) equals it.  This is the precise sense in
which the `x'' = DF(x) F(x)` objection of docs/02 is answered by bounding the
class: the second-order rewrite exists, but it lies outside every pairwise
second-order class, and inside it the velocities must still be placed on the
manifold `v = F(x)` by hand.

The discriminating observations, in order of strength:

1. **Memorylessness.**  In A the velocity is a function of the present
   configuration.  In B, Bh and D it is a function of history.  The sharpest
   test is a pair whose drift changes as a single passes and recedes: A says
   the drift returns to its prior value; B says a net impulse remains, in
   general.  The same test in its purest form: two moments at which the same
   objects stand in (nearly) the same relative configuration, reached by
   different histories, must show the same velocities under A.
2. **Translation of equal-and-opposite pairs**, especially several at
   different separations whose speeds fall on the `g` already measured from
   rotating pairs.  B1 fails outright; B2 and Bh absorb each such pair with a
   free velocity and must call the agreement with `g` a coincidence.
3. **Transfer.**  A fitted on one configuration predicts another from a
   single snapshot.  Every second-order class must first watch the new
   configuration long enough to estimate `2N` velocities, and the estimates
   always land on `v = F_A(x)`.
4. **Economy of initial data across many pairs.**  Every pair is circular
   and every pair of a given total sign rotates the same way.  A predicts
   both; B absorbs each instance with tuned velocities.  This is the
   Copernican argument about Mercury and Venus staying near the Sun: the
   rival can fit it, but must enter it by hand each time.
5. **Encounter dynamics** separate A from Bh (no mutual action in Bh) and
   bound D's inertia (fast passages excite slip loops if `m > 0`).

## 4. What can and cannot be concluded

What the player can claim at the end of rung 3, if the data cooperate:

- **Sufficiency within A** (or A+ with `h` measured consistent with zero):
  one radial function and the inherited strengths, given positions alone,
  forecast every configuration seen, within noise, over intervals long
  compared with any fitting window.
- **Economy:** the second-order classes fit only by spending `2N` velocities
  per configuration, and the fitted values are always those A predicts.
- **Transfer:** A carried to a new configuration needs nothing refitted.
- **Memorylessness:** within the precision of the data, no two instances
  of one configuration were ever seen with different velocities.

What cannot be claimed:

- That motion is "really" first order.  D contains A; for any `epsilon`
  there is a D with `m/Gamma < epsilon` and slip below the noise that fits
  everything.  The honest statement is a bound: `m_i/Gamma_i` is less than
  some time `tau` set by the shortest resolved encounter and the noise, and
  the slips are consistent with zero.
- That no second-order law exists.  The three-body acceleration field of
  section 3 always does.  The claim is that no *pairwise* second-order law
  works, and that the one that works carries A inside it plus a condition on
  initial data.
- That `g` has any particular form outside the sampled range of separations.
  Kernel parameters are measured only where pairs and encounters sample them.

The rival's last objection, and the player's answer:

> Rival: "Bodies have inertia; you have only shown it is small, and your
> 'velocities are fixed by positions' is a fact about the initial conditions
> of this sky."
>
> Player: "Then give me the inertia.  Your class predicts loops of frequency
> `Gamma/m` after every close passage; we have watched passages of
> duration `tau` and see none, so `m/Gamma < tau`.  And every configuration I
> have met, including ones I had never seen before, started on the
> manifold `v = F(x)` without exception.  A law that needs that coincidence
> renewed for every configuration explains less than one that makes it
> necessary.  I will commit to the next encounter from a single snapshot;
> you will need to watch it first."

The commitment that ends the rung follows docs/01 D5: a prediction of the
path of a free single, or of a pair's drift through an encounter, filed from
one snapshot before the event, against B fitted to the same pre-event data.

## 5. Requirements on the configuration  [design]

For rung 3 to be playable, the configuration a world designer builds should
pass these checks.  Thresholds are proposals, to be calibrated by the
numerical study in section 7.

1. **Pairs spanning separations.**  At least three same-sign pairs whose
   separations span a factor of at least three, so that `g` is measured over
   a range, and at least one unequal opposite-sign pair whose exterior
   centre is resolvable at the inherited distance noise.
2. **At least one translating pair**, equal-and-opposite to within the
   strength precision of rung 2, observed over a path at least several of
   its own separations long; two at different separations if possible.
3. **Overlap of scales.**  The separations sampled by encounters and drifts
   must overlap the separations sampled by pairs.  Otherwise A must fit `g`
   anew for the far field, loses its transfer advantage, and rung 3 reduces
   to curve fitting.
4. **Non-pair motion.**  At least one pair or single whose drift velocity
   changes by at least five times its velocity-measurement noise within the
   observing window, because of something passing that then recedes, so that
   the memorylessness test (section 3, item 1) can be run on before, during
   and after.
5. **One close encounter** (a single passing a pair within a few pair
   separations, or two pairs) observed through, with a duration short
   enough that the slip loops of D would be visible if `m/Gamma` exceeded
   some stated fraction of the pair periods.
6. **A second configuration of the same objects.**  Either a later epoch at
   which some labelled objects stand in a materially different arrangement,
   or a near recurrence of an earlier arrangement reached by a different
   history.  This is what makes transfer testable.
7. **Stability over the rung.**  The structures above must persist long
   enough to be fitted and then forecast (docs/02 section 3 on rung 4:
   chaotic forecast failure must not be mistaken for a failed law), so the
   forecast interval should be short compared with the configuration's
   predictability horizon.

Each item is checkable from the true trajectory plus the noise model: count
pairs and separations, measure drift changes against noise, and compute the
horizon by perturbing initial positions.

## 6. Open points  [design]

- Whether to offer A+ or A as the player's first-order class.  A+ is more
  honest (the player measures that the radial part is zero) at the cost of
  `K` more parameters.
- Whether B1's failure on translating pairs is too quick a kill.  If so, the
  designer can make B2 the rival to beat and treat B1 as a rung 2 echo.
- Whether rung 2 calibrates strengths across pairs by a law-independent route
  (shared members, or the response of a third body).  If not, the `omega`
  against `omega^2` scaling in section 3 is absorbed into the definition of
  strength and drops out as a discriminator.

## 7. Numerical demonstration  [numerical]

A small first demonstration exists; it is thin (one seed, one noise level,
one or two optimizer starts per case, class B1 only) and should be read as a smoke
test, not a measurement.  Code: `analysis/rung3/demo.py`; results:
`analysis/rung3/results/demo_{noQ,full,full_altstart}.json`; figures:
`figs/rung3_demo_tracks_{noQ,full_altstart}.png`.

Study world (invented here, plain kernel `f = 1/(2 pi r)`, not the game): a
same-sign pair `P` (strengths 1, 1, separation 1), a single `S` (0.5, at
distance 3), and a translating pair `Q` (+0.6, -0.6, separation 0.5) that
passes below `P`.  Configuration 2 puts the same objects elsewhere (`P` at
separation 1.5).  Positions are observed every 0.5 time units with Gaussian
noise 0.01 per coordinate; the pair period of `P` is about 20.  A uses
`g = a d^-p`; B1 uses `phi = b d^-q`; both fit their initial state and two
kernel parameters to `t <= 20` of configuration 1, then forecast to `t = 60`.
In configuration 2 the kernel parameters are frozen and each class refits
only its initial state (A: positions; B1: positions and velocities) on a
run-in `t <= 2`.  Errors are RMS position errors over the forecast interval.

| World | Class | fit RMS | forecast RMS, config 1 | forecast RMS, config 2 |
|---|---|---|---|---|
| `P` + `S` only | A | 0.002 | 0.004 | 0.025 |
| `P` + `S` only | B1 | 0.013 | 0.45 | 0.45 |
| `P` + `S` + `Q` | A | 0.003 | 0.007 | 0.060 |
| `P` + `S` + `Q` | B1 | 0.3303 | 2.449 | 3.381 |

What this shows, so far:

- A recovers the kernel (`a = 0.1595`, `p = 1.0007` against the true
  `1/(2 pi) = 0.159`, `1`) and transfers to the second configuration with
  only positions refitted.
- **Where B1 does well:** without the translating pair it fits the fitting
  window almost to the noise (0.013 against 0.01) with `phi` close to `d^-3`
  (fitted `q = 2.89`), exactly as the circular-orbit argument of section 3
  predicts, and its forecast tracks are visually close for a full revolution
  (`figs/rung3_demo_tracks_noQ.png`).  Its forecast error of 0.45 by `t = 60`
  comes from small mismatches in orbital phase growing secularly; the isolated
  pair alone does not separate the classes, but the pair-plus-single system
  already does at the factor-of-100 level in forecast error.
- With `Q` present B1 cannot fit at all (the translating pair runs away along
  its own line, as derived), and from a physically motivated start (`b =
  0.05`, `q = 3`) the integration blows up before the optimizer can move
  (`demo_full.json`).  The table row uses a weaker start (`b = 0.03`,
  `q = 1.5`, `demo_full_altstart.json`).

Not done: class B2 (positive inertia) and Bh, multiple seeds and noise
levels, forecasts through the observation channel rather than on positions,
a run-in-length study for B, and the memorylessness test of section 3
item 1 as its own experiment.  The B fit failures could partly be optimizer
failures rather than class failures; only the `Q` runaway is backed by the
derivation.
