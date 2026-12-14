# Decisions record

Append-only.  Each entry: date, decision, reason, what it rules out.

## 2026-10-25

**D4, player model: the user plays blind for now.**  The user tests the
prototypes themselves.  Consequence for every agent working here: the
concrete world instance (configuration, parameters, intensity law, interaction
kernel at long range, clock defects) must be generated in a sealed module and
never printed into a conversation, commit message, or doc the user reads.
Structure-level docs (`01`, this file) may describe the *class* of hidden
choices but not the choices.  See `.claude/NOTES.md`.

**D1, substrate: point-vortex-like dynamics with an authored interaction
law.  Coupled fields dropped.**  Plain words: the objects are points in a
plane; each one moves sideways (at right angles) to the line joining it to
every other object, at a speed that depends on the other object's strength
and on their distance.  True point vortices use one specific distance law
(speed falling as 1/r).  "Authored" means we choose the distance law ourselves,
keeping it 1/r-like over the range where most of the game happens and letting
it differ elsewhere.  Any such law keeps the conservation laws of the vortex
system, so the mathematics stays tractable, but a player who knows vortex
dynamics still has to measure the law rather than recall it.  The coupled
field model from the original spec is dropped as substrate.  Not in scope:
worldbuilding about the civilisation; the game is about the science.

**D2, one observatory.**  The observer sits on one vortex of a pair and has
no second station.  Harder than two stations, and it keeps the rung 1
discovery (that the near-object wobble is the observer's own motion) alive.
Ruled out for now: triangulation from a second observatory.

**D5, prototype medium: logs plus the player's own tools.**  Accepted,
knowing it biases toward code tools.

**Progression vision (from the user, shaping later prototypes).**  Play
should move through stages in the kind of work the player does:

1. Writing observations down (catalogue, periods, identifications).
2. Making predictions with a toy instrument drawn on the page, an armillary
   analogue, kept simple and low production value.
3. Mathematics.
4. Possibly code.

This is a guide for Prototype 1 onward.  Prototype 0 is logs plus notebook.

## 2026-11-23 (agent session; nothing below is a user decision)

Provisional choices made by agents during an unattended session, recorded so
that the user can confirm or overturn them.  Hidden values are not recorded
here; they are in `world/sealed/DESIGN.md`, which the user does not read.

**Observation protocol (`sim/protocol.py`).**  Observations are scheduled by
clock reading and the reported time is the requested reading, so timestamps
carry no information about clock defects.  One reading is one whole-sky
snapshot.  Observations are deterministic, so repeating an instant cannot
reduce noise.  Object labels are persistent and opaque.  Reason: an
adversarial review of the plan found that scheduling on true time would leak
the clock defect and that undefined repeat behaviour would make studies and
harness disagree.  Rules out: averaging down noise by re-observing.

**Harness rules (`proto0/`).**  One unit of budget per new epoch; repeats
free; time only runs forward by default (a designer flag turns this off).
Reason: makes cadence and span the player's real decisions, as 01 section 5
intends.

**Sealed world, provisional instance.**  Built by construction rather than by
the scored search, because the search and its scoring contract were not ready
in time.  The sealed-world agent chose the kernel, the intensity-law variant,
noise levels, clock defect, budget and reading range.  To be replaced or
confirmed by the scored search (HANDOFF, next tasks 2 and 3).

**Rung 1 reading.**  The identifiability study scored rung 1 as "the wobbles
have one common cause tied to the partner direction", because "the observer
moves" is exactly degenerate with a coherent motion of everything else from
one station.  Whether that weaker reading is acceptable is an open question
for the user (HANDOFF).
