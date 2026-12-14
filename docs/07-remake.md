# The remake: a game built from its mechanisms

Written 2026-12-14 by the agent given a free hand to remake the project.
Supersedes the *form* chosen in 01 to 06 (logs plus the player's own tools, a
budget of observations, rung gates as filed commitments).  Keeps the vision in
`00-original-spec.md` section 1 and decision D1 (first-order transverse
dynamics with an authored distance law) and D4 (the owner plays blind).

No spoilers here.  What a player would discover is in `docs/sealed/`.

## 1. Why remake

Prototype 0 was a command line that printed CSV.  It had no sky, nothing to
do with one's hands, and its design was worked out as a list of what the
player should come to believe.  The remake starts from the other end: what
is on the screen, what the player manipulates, and what the game can check.

## 2. The four mechanisms

**The sky is a ring.**  The world is a plane, so the sky is the circle of
directions round the observer.  Lights sit on a ring.  That is drawn
literally, and it is the first alien thing the player sees.

**The chart.**  Bearing against time for every light: the record an observer
keeps.  It zooms and pans.  Data are points; a model is a curve through them.
Under it runs a residual strip (observed minus computed) for the selected
light.  The residual strip is where discovery happens: a model is finished
when what it leaves is noise, and whatever structure it leaves is the next
chapter's subject.

**The machine.**  The player explains the sky by building a drawn instrument
on a plan of the world: posts (fixed points), arms (a point carried round
another at a set length, period and phase), lights hung on them, and the eye
placed wherever the player thinks the observer is.  The machine predicts what
the eye would see, and that is drawn on the ring and the chart.  This is the
armillary of decision record "progression vision" stage 2, made the centre of
the game.  It is deliberately general (any periodic motion can be built), so
the parts do not give the theory away: where the eye goes and what shares an
arm is the player's theory.  Rival theories are other machines for the same
sky.  Routine work is automated: a "true up" button refines the numbers of a
machine the player has already brought near; the structure is never chosen
for them.  Later chapters add parts that replace free numbers with rules (an
arm whose period follows from its size), and finally a law in place of arms.

**The trial.**  A chapter is a dispute.  It gives an archive (what earlier
observers left), a question, and a rival's published machine.  The player
builds, then commits the machine to a forecast of a season nobody has seen.
The season is then played: the points land, on the player's curve or the
rival's.  A failed trial costs nothing but the season: it joins the archive
and the next trial is a later season, so a forecast is always of unseen sky.
Machines are also compared for economy (parts and free numbers).  Where two
theories forecast equally well the game says so and leaves the dispute open
for a later chapter to settle; that is the honest position and the spec asks
for it.

## 3. Inheritance

Each chapter is a different observer in a later generation with a better
instrument.  What the player established becomes equipment: the frame of
fixed lights, the unit of time, the previous machine as the starting point,
and its residual as the new phenomenon.  Earlier approximations come back as
anomalies.

## 4. What is kept from the earlier design

- The substrate (D1) and the sealed-instance rule (D4).
- One observatory (D2).
- The ladder of effective theories as the spine, re-derived for a world
  chosen so that the machine's parts match its real kinematics at leading
  order.
- Commitment before evidence, in the form of the trial.

Dropped: observation budgets, the log-file medium, gates scored against a
contract, and the Python search for configurations (the new world is built by
construction and checked by long integration).  The Python work is in
`archive/proto0-python/`.

## 5. Form

A static web page: plain ES modules, canvas, no build step, no server beyond a
file server.  Engine code (world, machines, fitting, chapters) runs under
Node for tests and for solver bots that play each chapter by the intended
route to prove it can be won and to tune tolerances.

```
index.html            the game
src/world/            dynamics, the observation door, sealed/ (hidden world)
src/machine/          machines (posts, arms, eye), prediction, fitting
src/game/             chapters, trials, save
src/ui/               board (ring and plan), chart, panels
test/                 node --test
scripts/              screenshots, solver bots, blind-playtest driver, sealed design tools
```

## 6. What is built (2026-12-14)

Chapters I, II and III, each won by a solver bot in the real page.  Two
things were added to the mechanisms while building them:

**Pace.**  From chapter II a new wheel takes its period from the mean pace of
the first light hung on it.  Finding a period by hand is the lesson of
chapter I and a chore afterwards.

**The far zone.**  One machine can hold wheels that differ in size by a
factor of forty.  The plan is drawn to scale out to a dotted line and
squeezed beyond it, so a small wheel under the eye and a far light share one
board.  The squeeze is of the drawing only.

Also: bearings fix a machine only up to its overall scale, so True up holds
the eye's arm as the unit of length when the eye rides one.

Tested by solver bots (winnable, tolerances) and by blind playtests: an agent
that sees only screenshots and acts only by mouse and keyboard
(`scripts/playtest/drive.mjs`).

**What the trials are for.**  Chapter I's trial is won outright, chapter II's
is an honest tie, and chapter III's is won by forecasting something neither
machine has been shown.  That third kind is the one the design was reaching
for in section 2: a machine earns belief by saying what will be seen before
it is seen, and a machine that has to be told cannot.

**More than one right machine.**  A blind playtester solved chapter II with a
machine the design had not planned and which is exactly equivalent to the
intended one.  A chapter's check therefore tests what a machine does (which
lights it holds, how closely, with how many quick wheels) and never how it is
built, and the ending is written for each build that can pass.

