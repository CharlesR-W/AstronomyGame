# First decisions

Status: draft for discussion, 2026-10-25, revised the same day after the Codex critique in `02-codex-critique.md` (see section 8).  Nothing here is settled.  The spec in
`00-original-spec.md` is treated as a reference, not a goal sheet.

## 1. The structural claim everything else hangs on

A game of this kind is a **ladder of effective theories**.  Each rung is entered
through a new observable (an instrument or a new way of reducing old data) and
exited through an anomaly that the rung's theory cannot absorb.  The narrative
vignettes, the instruments, the disputes, and the success gates are all indexed
by the rungs.  Discovery fiction, in Nielsen's sense, is exactly the authored
sequence of questions that makes each rung findable.

Consequence: the first thing to fix is the ladder, with four or five rungs
written out.  But the ladder is a property of two things jointly, the physics
substrate and the observational situation (what the observer can sense, from
where).  So decisions D1 to D3 below are one package and should be made together,
before narrative detail, before any UI, and long before an engine.

## 2. What to keep, defer, and drop from the spec

**Keep**

- Vignettes with inheritance (section D of the spec).  The "your result becomes
  the next generation's assumption" loop is the best idea in the document and
  costs nothing to implement.
- Commitment before evidence as the unit of triumph.
- Celestial phenomena becoming instruments (clocks, rulers, calibration).

**Defer** (good ideas that cannot be evaluated until a prototype exists)

- Executable geometry (section E).  High risk of becoming a bad visual
  programming language.  Prototype with plain code or a notebook; decide on an
  in-game modelling interface only after we know which operations players
  actually perform.
- LLM roles.  The only use I currently see is voicing rival scientists.  Decide
  after the debate mechanic exists on paper.
- Engine and platform.

**Drop as substrate, keep as lore** (section B)

- The coupled-field model.  Validating it (stable composites, scale separation,
  long-lived systems) is weeks of PDE numerics with no guarantee, before a
  single design question is answered.  It also makes the simulator expensive,
  which kills iteration speed.  The right place for a field layer, if ever, is
  as *the thing the vortex theory is an effective theory of*: the game's "GR,"
  deliberately beyond the pre-GR horizon the spec sets.  That framing turns a
  liability into a motivated boundary.

## 3. Objections to the spec's framing

1. **The recognition worry is overrated.**  A physicist recognising "these are
   point vortices" is like an Outer Wilds player recognising gravity.  It does
   not shortcut the measurement problem, which is where the game lives.  Nobody
   recognises secular drift rates or three-vortex collapse from the sky.
   Design rule: **put the alienness in the observational situation first and
   the equations second.**  (Point vortices are still alien enough in
   ontology: first-order dynamics, no inertia, no mass, no centre, two signed
   kinds of object, pairs that translate rather than orbit.)

2. **"Discovery not textbook exercise" is a property of the hypothesis space,
   not the physics.**  An exercise has one intended answer and tools shaped to
   find it.  Discovery needs (a) raw data that admits several reductions, (b)
   rival models that fit the same early data, and (c) a scheduled event on
   which the rivals disagree.  That triple is what each rung must contain, and
   it is a writing problem more than a physics problem.

3. **Game-length is the honest risk, not depth.**  The spec's full ambition is a
   multi-year project.  The minimal version that still delivers the central
   experience is 4 to 6 vignettes of data analysis with text and plots, a few
   hours of play.  We should call that the target and treat anything beyond it
   as expansion.

4. **The user is both designer and intended player.**  That is a real conflict:
   whoever specifies the hidden physics cannot be surprised by it.  See D4.

## 4. Decisions, in order

### D1. Substrate: point vortices in the plane, plus one reserved twist

Recommendation: exact point-vortex dynamics for N of order 6 to 12, integrated
accurately (the Smith and Boghosian scheme or simply a high-order adaptive
integrator with energy and momentum checks).  Hold **one** modification in
reserve to supply the top-rung anomaly.  Leading candidate: a short-range
kernel, so the ideal law holds at one range and fails at another.  The kernel
must be specified explicitly (London-type exponential screening and thin-film
Pearl screening have different far tails; do not borrow the analogy loosely).
A bounded domain or a weak finite-core correction are alternatives.

Stronger variant, raised after the critique: author the interaction kernel
from the start.  Any dynamics of the form $\dot{\mathbf r}_i = \sum_j \Gamma_j
R \nabla_i G(|\mathbf r_i - \mathbf r_j|)$ keeps the Hamiltonian structure and
the conservation laws of point vortices for *any* radial $G$.  Choosing a
$G$ that is logarithmic over one range and something else elsewhere means a
player who recognises "vortices" gets the structure (transverse, first order,
additive) but still has to measure the law.  This directly answers the
recognition objection without leaving the tractable class.

What this buys, all known results that we do not have to discover ourselves:

- Any pair: the separation vector rotates at
  $\omega = (\Gamma_1+\Gamma_2)/(2\pi d^2)$, so $T = 4\pi^2 d^2/|\Gamma_1+\Gamma_2|$
  and $T \propto d^2$ at fixed total strength.  (Verified numerically for the
  equal case: $T = 2\pi^2 d^2/\Gamma$.)  Note $T/d^2$ measures the *total*
  strength only; it cannot tell an equal pair from an unequal one.
- Equal-and-opposite pair only: translates at speed $|\Gamma|/(2\pi d)$
  (verified numerically).  Unequal opposite pairs rotate about a
  circulation-weighted centre that lies outside the pair.  No "orbit" in the
  Kepler sense anywhere.
- Three vortices integrable; four or more generically non-integrable, with
  integrable special cases (regular polygons, zero total circulation and
  impulse).  A prediction horizon therefore has to be demonstrated for the
  chosen configuration, not assumed from N.
- Tight pair in a distant field: secular drift and a known averaging problem.
- No inertia: the law is for velocities, not accelerations.  The Newtonian
  moment is realising that.

What we must check ourselves before committing: that a 6 to 12 vortex
configuration exists that is long-lived enough to host a civilisation, has an
observer pair, a few other pairs at a range of distances, and at least one
rogue single, without collapsing or ejecting on the timescale of the game.
This is a one-afternoon numerical search and is **the first calculation** to
run.

### D2. The observational situation: who the observer is and what they sense

This is the main alienness lever and it defines every instrument.  Provisional
proposal:

- The observer rides one vortex of a same-sign pair (the "home pair").
- They sense **directions** to other objects, measured as angles relative to
  the direction of their partner, which is the only fixed thing in their sky.
- They inherit a **clock** from their civilisation of modest, authored
  stability.
- They sense an **intensity** per object with a distance dependence unknown to
  the player.  Open choice, the single most consequential one in this
  document: generic brightness, or the physically grounded reading, the speed
  that object induces at the observer, $\Gamma_j / (2\pi r_j)$.  The grounded
  choice links intensity to strength and distance in a way the player can
  eventually derive rather than calibrate.  Correction after critique: a
  *scalar* speed cannot flip a bearing; only a *vector* reading (transverse to
  the true bearing, reversed for negative strength) does that, and a
  source-resolved vector sense nearly hands the player superposition and the
  velocity law outright.  So the live options are scalar induced speed, or a
  generic brightness.  Either way the sensor model has to be written down
  explicitly, including how sources are separated.
- Objects are **not labelled**.  Identification across nights is the player's
  problem, as it was for comets.  (Prototype may relax this.)

What falls out, stated carefully: bearings relative to the partner are
invariant under any common rotation, so the home pair's spin is *not* visible
as a diurnal sweep in those bearings.  What is visible is that the observer
moves on a circle of radius $d_{\rm home}/2$, so nearby objects show a periodic
bearing wobble of amplitude about $d_{\rm home}/2D$, with the home period and
a fixed phase relation across all near objects.  That is parallax, and it
gives distances in units of the home separation, but only once the wobble
is separated from the objects' own motion.  How well that separation can be
done from one station, and what it assumes, is exactly the identifiability
question that Prototype 0 must answer; see section 8.  An alternative that
makes it easy, perhaps too easy, is a second observatory on the partner
vortex, giving true triangulation.

### D3. The ladder, provisional, five rungs

Each rung lists: inherited / dispute / new measurement / commitment / legacy.

**Rung 0, the catalogue.**  Inherited: clock, direction sense.  Dispute: which
recurrences are real.  Measurement: periods, recurrence ratios, the "day."
Commitment: a recurrence predicted several cycles out.  Legacy: a table of
periods and an identification scheme.

**Rung 1, the wobble is us.**  Inherited: the catalogue.  Dispute: the
period-matched wobbles of the near objects, are they motions of those objects
or of us.  Measurement: the wobbles share one period and a fixed phase
relation to the partner's bearing; attributing them to the observer's own
circular motion gives one consistent set of distances.  Commitment: the
wobble amplitude and phase of a newly catalogued object, predicted from its
intensity or from its membership in a known pair, before a season of data.
(A conjunction time is rotation-invariant and cannot decide this dispute.)
Legacy: a geometric picture with the home baseline as the unit of length.

**Rung 2, families and the ruler.**  Inherited: distances for near objects.
Dispute: are the rotating pairs one kind of thing or several.  Measurement:
pair periods against pair separations, finding $T \propto d^2$ holds within a
family but the constant differs between families; the constant is a property
(total strength) and intensity at known distance correlates with it.  This
calibrates the intensity law, and only then do pairs become transferable
rulers and clocks.  Commitment: the separation of a pair too distant for
parallax, predicted from its period plus its intensity-inferred strength
class, confirmed when a later baseline reaches it.  Legacy: standards of
length and strength, with the circularity (strength needs distance, distance
needs strength) broken by the near-pair calibration and recorded as an
assumption.

**Rung 3, the law of motion.**  Inherited: distances, strengths, periods.
Dispute: what moves things.  The rivals must be *specified model classes*,
not slogans: for example (a) each object's velocity is a sum of pairwise
contributions depending on separation and the partner's strength class, vs
(b) each object accelerates toward a hidden centre with a force law and free
initial velocities.  Measurement: translating opposite pairs, drift of pair
centres in the field of others, additivity across configurations.
Commitment: the path of a free single, or the drift of a pair, over a long
interval.  Triumph: the first-order class predicts across configurations with
no free velocities, and no two objects in the same configuration were ever
seen with different velocities.  This is predictive sufficiency within a
class, not a proof of ontology: any first-order flow is also a trajectory of
some second-order system, so "nothing coasts" is a claim about the data's
economy, Kepler-style, and the game should let a rival say so.  Legacy: an
equation of motion.

**Rung 4, perturbation and standards.**  Inherited: the law.  Dispute: a
standard clock pair that has drifted against the catalogue; is the instrument
broken or the world.  Measurement: secular drift as a function of perturber
distance; a resonance between two pair periods.  Commitment: the drift rate
of a second standard pair.  Legacy: environmental corrections to standards.

**Rung 5, the edge.**  Inherited: corrected standards.  Two distinct
disputes that must not be conflated: a many-body subsystem whose forecast
fails on a demonstrated horizon although the law is right (sensitivity), and
the reserved twist, a range where the law itself is wrong.  Commitment: a
prediction with a stated horizon and tolerance.  Triumph: telling the two
failures apart.  The game ends with the twist open.

Rung 3 is the one I was least sure about; the critique confirmed it needs the
rival classes written out and a configuration with enough non-pair motion.
The original rung 4 is now split in two, since chaotic forecast failure is
not evidence against the law.  The ladder need not be one of overthrow at
every step: rungs 0, 2, and 4 are calibration and unification, and the design
should allow more than one route between rungs.

### D4. Who plays, and what does play look like

Options: (a) the user plays blind and the world is sealed by me or by a
script; (b) the user is the designer and recruits playtesters; (c) hybrid.

Recommendation: hybrid.  The user fixes the structure (D1 to D3 at the level
written here) and never reads the hidden instance: configuration, parameter
values, the intensity law variant, the reserved twist, the clock's defects.
Those live in a sealed module with a seed.  That preserves most of the
surprise at rungs 1, 2, and 4 and all of it at the twist, while rung 3 is
admittedly spoiled for the user.  Other playtesters later.

Play, for the prototype: observation logs produced by the simulator, analysed
with whatever tools the player likes.  No custom UI until the analysis loop is
proven fun.

### D5. How a rung recognises success

Recommendation: not a prediction-error score.  A rung ends when the player
files a **commitment**: a prediction about a scheduled event, with a stated
uncertainty, before the data exists, against a named rival model that
predicts differently.  The game then plays the event.  This is the eclipse
prediction, and it supplies the triumph the spec asks for.  Controversy
machinery beyond one rival per rung is deferred.

## 5. Prototype 0

Purpose: test whether the measurement problem at rungs 0 and 1 engages a
physicist-player, and how long it takes.

- Simulate: N point vortices, exact dynamics, one configuration chosen by the
  D1 search.  Observer on one vortex of a pair.
- Emit: a log of (time, direction, intensity) tuples with authored noise and a
  clock with a small authored defect.  Prototype gives persistent object ids;
  note that as a simplification to remove later.
- Player controls: how often to observe, over what span.  Nothing else.
- Reasoning invited: finding periods, separating the diurnal rotation, parallax.
- Success: the player reaches a de-rotated frame and a distance ladder in a
  few hours and reports it was interesting rather than tedious.  Failure modes
  we would learn from: too easy (ids and clean intensity give it away), too
  tedious (period finding is drudgery; automate it), or the configuration is
  too quiet to motivate rung 1.
- Next question after the playtest: whether the intensity sense should be the
  induced speed, decided by what the playtester reached for.

## 6. Questions for the user

1. Blind player, designer, or the hybrid in D4?
2. Agree to point vortices plus one reserved twist, with fields demoted to lore?
3. Intensity: induced speed, or generic brightness?
4. Is logs plus a notebook acceptable as the prototype medium?

## 7. Next actions (after answers)

1. **Identifiability study** (first, per the critique): one small synthetic
   world, any plausible configuration; emit the proposed observation channel;
   try to reconstruct geometry while fitting rival observer-motion,
   target-motion, and intensity models.  Exhibit what is indistinguishable
   and what extra measurement separates it.  This decides D2 and whether
   rung 1 is a discovery or a script.
2. Configuration search for D1 (second): sample N-vortex systems, integrate
   long, report lifetime, pair census, and the distance distribution from a
   candidate home vortex, scored against the discrimination criteria from 1.
3. Sealed-world module with a seed and an observer log emitter.
4. Written rival model classes for rung 3.

## 8. Revisions after the Codex critique

`02-codex-critique.md` is the full review.  What changed in this document:

- Physics corrected: pair period formula generalised and translation
  restricted to equal-and-opposite pairs (both verified numerically);
  "four or more chaotic" replaced by "generically non-integrable, horizon to
  be demonstrated"; screening kernel to be specified, not borrowed.
- D2 rewritten: partner-relative bearings are rotation-invariant, so the
  observable is the parallax wobble, not a diurnal sweep, and single-station
  parallax needs assumptions about target motion that must be tested.
- Intensity: scalar speed cannot reverse a bearing; vector sense gives too
  much away; sensor model must be explicit.
- Ladder: rung 1 dispute and commitment replaced; rung 2 made honest about
  the strength-distance circularity; rung 3 rivals made into model classes
  with a sufficiency claim; old rung 4 split into 4 and 5.
- First calculation swapped: identifiability before stability search.
- D1 strengthened with the authored-kernel idea, which answers the
  recognition objection inside the tractable class.

Critique points accepted but not yet acted on, for the user to weigh:

- **Recognition is still serious.**  A physicist who recognises vortices gets
  rung 3 nearly for free.  The authored kernel helps; Codex also suggests
  benchmarking against a finite-core particle model before choosing.
- **Two observatories** (one per home vortex) as the observational situation.
  Makes distances easy and gives an instrument-building story; may remove
  the rung 1 discovery.
- **D4 hybrid preserves parameters, not conceptual surprise.**  Codex's
  advice is to recruit a blind physicist playtester now.  I think that is
  right and the hybrid is a fallback.
- **D5 risks a scheduled exam.**  Codex proposes that a rung end requires a
  player-chosen discriminating observation, an answered objection from a
  rival, and transfer of the result to a new case; and that calibration or
  exclusion should count as victories.  I would adopt this as the gate.

Where the critique says this document converted open preferences into
requirements: fair on gates (commitment was an assistant proposal, now
weakened per above), on scope (four to six text vignettes is my proposal,
not a decision), and on notebook-first play biasing toward code tools.
On fields: they were deferred on simulation cost and validation risk, not on
"pre-GR" grounds; the lore framing is optional.
