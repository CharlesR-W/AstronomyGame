# SEALED: the world and the ladder (spoils the whole game)

Do not read if you intend to play.  For agents: do not quote this into chat.

## The world, structurally

Bodies in a plane, each carried at right angles to the line to every other
body, at speed strength x m(r) / (2 pi r).  m is 1 over the home
neighbourhood and falls away at long range (the reserved twist; the outermost
local wheel already runs a few per cent slow).

The world is a hierarchy of pairs, which is what first-order dynamics makes
long-lived: two clusters turn about their strength-weighted centroid at a rate
set by total strength over separation squared.  So the real kinematics is
circles carried on circles, and the machine's arms are the right language at
leading order.  Perturbations between levels are of order one degree and are
left for later chapters.

- Level 0, the round: the observer's body and its companion (Hearth), one
  length apart.  The observer's own arm is about 0.6 of that.
- Level 1: the home pair and Rook, a few lengths apart, turning in roughly 26
  rounds.
- Level 2: those and Tansy, tens of lengths off, roughly 400 rounds.
- Level 3: all of that against a far group (Brine, a tight double that the
  naked eye sees as one light, and faint Moth circling it), of order 100
  lengths, thousands of rounds.
- Knots: tight doubles and a triple at several hundred to a thousand lengths.
  The naked eye takes them for fixed lights; they are not quite.
- Far lights: fixed for any span the game covers.

Light spreads round a circle in a flat world, so intensity falls as 1/r.

The civil clock was meant to turn once per round and is off by about half a
per cent.

## The ladder

Each chapter: who, instrument, archive, phenomenon, rival, trial, legacy.

**I. The Fixed and the Wandering.**  Keeper of the log; naked eye; bearings
counted from Hearth by custom.  Everything streams.  Pin a far light and most
of the sky stands still; a few lights wander.  First machine: Hearth on one
arm about the eye; find the round.  Rival: the founders' canon (the round is
one clock turn).  Trial: Hearth's place over the next forty rounds.  Legacy:
the frame of fixed lights, the round as the unit of time.  Left in the
residual: Hearth's sweep is uneven by about a degree.

**II. Two Machines, One Sky (built).**  Naked eye, one mean place per turn
(twelve sightings averaged), ninety turns, Hearth left out, bearings from the
inherited canon.  Rook goes round in about 26 turns.  Tansy and Brine rock
with Rook's period.  Rival (Corvane): the eye at rest, Rook on a wheel, Tansy
and Brine each on a slow wheel with a small quick wheel on its tip, all three
quick wheels in step.  Player: give Rook's wheel a second arm and hang the eye
on it; one quick wheel then carries all three lights and the rocking is the
eye's own.  The player may instead hang the slow wheels on an arm of the quick
wheel, which is the same thing seen from the eye; the chapter accepts it.
Trial: forty-five turns of Rook, Tansy and Brine.  The two machines are a
change of frame apart, so the honest outcome is a tie, and the chapter ends
"the log cannot choose".  The player's machine has fewer numbers and gives
distances in units of the eye's arm (Tansy about 10, Brine about 37).  Rook's
own distance is not fixed (it is the partner on the wheel).

Dropped from the plan: forecasting faint Moth from a few sightings.  Moth
circles Brine, and a machine without that wheel forecasts it no better than
drift (about 6 degrees at 60 turns even with every sighting).  Moth is left
"not accounted for" for the glass.

Found while building: the once-per-turn nod of the near wanderers is about a
degree for Rook and smaller for Tansy, so it is already there in chapter I's
raw sightings; the per-turn means of chapter II average it away.  Chapter III
cannot present the nod as something only the glass reveals.  It should be
"the scatter in the old raw sightings was not all the eye's error".

**III. The Glass (built 2026-12-14).**  As built: the glass is 0.03 deg, 12
sightings a turn, 30 turns from turn 335, tref 350.  Brine and Moth are
sighted once a turn at the same hour, so their nod is aliased to a constant
and the record cannot show it.  The inherited machine is the player's
chapter II machine if the eye rode in it and it still holds the three lights
on the 135-turn mean log; otherwise `riders()` builds the settlement's copy.
Steps: a wheel for Hearth about the eye; look at Sabeth (Corvane's machine
plus a Hearth wheel plus a small nod wheel under Rook and Tansy, none under
Brine until a season has been lived); then one quick wheel for every nod,
which is a second arm on Hearth's wheel, opposite Hearth, carrying the eye
(length about 0.21 of the 26-turn arm).  Check: Tansy under 0.1, Rook and
Hearth under 1.0, at most one wheel quicker than 3 turns.  Trial: Brine
only, 12 turns at 12 a turn, fair within 0.15; the bot scores 0.07 against
Sabeth's 0.44.  After the season Sabeth has a wheel for Brine and ties.  Left
over at the end: Hearth 0.73, Rook 0.65 (neither random), Moth unhung.  Rook's
arm becomes determined (about 1.3 of the eye's 26-turn arm).  Not built from
the plan below: the glass splitting Brine in two.

Chapter II as played by a blind tester: the eye left at the ground, Rook on a
wheel about it, and the slow wheels of Tansy and Brine pivoted on the tip of
Rook's arm (Tycho's arrangement).  It is exactly equivalent because Rook's
arm length is not fixed by bearings in chapter II.  `scripts/bot/two-fixed.js`
plays it.  The chapter II ending has a variant for it; `legacy.riding` is
false, so chapter III starts from `riders()` and its brief says so.  The
equivalent in chapter III (every other wheel carried on a second arm of
Hearth's wheel) would need a wheel to be moved to a new pivot, which the
bench cannot do; hence the hand-off to the settlement's copy.

Original plan for III: the glass, many readings per round, a short season.
Starting from the chapter II machine, the residual of every wanderer shows a
small oscillation once per round.  Put the eye on a second arm.  The decisive
test: nod and sway amplitudes stand in the same ratio for every light, so the
nod of Brine and Moth can be forecast before the glass is turned on them.
The dancers have no reason for that.  Legacy: distances in units of the eye's
own arm; the link between the two baselines; Rook's distance, hence the
balance point of the level-1 wheel, hence Rook's strength relative to home.
The glass also splits Brine in two.

**IV. The Law of Wheels.**  Every wheel now has a size and a period: the
level-1 and level-2 wheels, Brine's double, Moth round Brine, and doubles in
the knots once the sway gives their distances.  Period goes as size squared
over total strength; balance points give strength ratios; intensity at known
distance tracks strength.  New part: the governor, an arm whose period is
computed from its size by a rule the player writes.  Payoff: the round and
the law give the distance of Hearth, the nearest light and the last to be
ranged.

**V. The Law.**  Arms are replaced by bodies with strengths and one curve
(speed against distance) that the player sets.  A machine with no periods in
it at all reproduces every wheel, the unevenness of Hearth's sweep left over
from chapter I, and the path of a passing opposite-signed pair, which no
arrangement of arms fits.

**VI. The edge.**  The outermost wheel and the knots do not obey the curve:
the law has a range.  And a close three-body encounter whose forecast fails
though the law is right.  Telling the two failures apart is the last triumph.
