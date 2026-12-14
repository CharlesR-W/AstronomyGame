# Handoff

Last updated 2026-12-14, after the remake session.  Written for the next
agent or session.  The handoff for the Python Prototype 0 is in git history
(this file at commit `1829a18`) and its code is in `archive/proto0-python/`.

## Where things stand

The project was remade as a browser game, working title "The Long Watch".
Design: `docs/07-remake.md` (no spoilers).  Decisions taken by the agent
under the user's free hand: last entry of `docs/03-decisions-record.md`.

Three chapters are playable end to end, each proved winnable by a solver bot
that acts through the same actions as the page:

- **I. The Fixed and the Wandering.**  Find a frame in which the sky stands
  still, mark the wanderers, build the first machine, stand trial against the
  founders' almanac.
- **II. Two Machines, One Sky.**  A rival's intricate machine, a simpler one
  to find, and a trial that the log cannot decide.

- **III. The Glass.**  A finer instrument, the machine handed down from
  chapter II, and a trial that one machine wins: a forecast of something
  nobody has yet looked at.

Chapters IV to VI exist only as a plan in `docs/sealed/ladder.md` (spoilers).

The remake is committed and published (2026-12-14).  `main` and `remake` are
the same commit on GitHub; the repository is public and GitHub Pages serves
`main` at https://charlesr-w.github.io/AstronomyGame/, so a push to `main`
publishes.  The game has a card on the user's site (`crw-blog`,
`_data/games.yml`, id `long-watch`).  See "Sealed material and git".

## Playing

Served on the owner's laptop at
`http://astronomygame-84471f.localhost:8771/index.html`.  `?ch=one|two|three` picks
a chapter, `&fresh` ignores the save, `&reset` wipes it.  Saves are in the
browser's local storage.  Designed for a window of 1366 by 768 or larger.

## Code map

```
src/world/dynamics.js, rng.js   the substrate (first-order transverse motion)
src/world/observe.js            the only door from the world to the game
src/world/sealed/               the instance and baked checkpoints.  Do not open.
src/machine/model.js            wheels, arms, posts, the eye; compile to bearings
src/machine/fit.js              misfit; True up (Levenberg-Marquardt)
src/game/data.js                records, per-turn means, frames, the canon, pace
src/game/state.js               the one mutable game state `G` and every action `act.*`
src/game/chapters/*.js          one file per chapter (spoilers)
src/ui/board.js                 the ring and the plan of the machine
src/ui/chart.js                 bearing against time, the left-over strip, trial plot
src/ui/panels.js                objectives, lights, machine numbers, trial card
```

A chapter file is data plus a few functions: `load`, `season`, `rival`,
`objectives` (each with a `check(G)`), `trial`, `outro`, `legacy`, and a `kit`
of flags saying which parts are on the bench.  Adding a chapter is adding a
file and listing it in `src/main.js`.

Tools:

- `node --test test/` (18 tests, under a second).
- `node scripts/shot.mjs out.png [--url '?ch=two&fresh'] [--eval 'js']`
  screenshots the page.
- `node scripts/bot/play.mjs one|two|three [--upto step] [--shot out.png]`
  plays a chapter in the real page by the intended route.  `--bot two-fixed`
  plays chapter II by its other valid route.  Its output spoils.
- `node scripts/playtest/drive.mjs start|do|stop` drives the page by mouse
  and keyboard only and returns screenshots, for blind playtests by an agent
  that is told not to read the repository.
- `node scripts/dev/bake.mjs 1600` rebuilds the sealed checkpoints.  Re-run
  after any change to the sealed instance.
- `scripts/dev/*.mjs` are sealed design tools; their output spoils.

## What the session found (spoiler-light)

- Chapter II ends in a declared tie, which is the answer the
  identifiability study (doc 04) pointed to.  Why it is a tie is in
  `docs/sealed/findings.md`.
- A planned wager on forecasting a faint light from few sightings was dropped:
  no machine on the chapter II bench can win it.  Details in the sealed ladder.
- A blind playtester solved chapter II by a route the design had not
  planned.  It is a true equivalent of the intended one, so the game accepts
  it and has an ending written for it; chapter III then starts from the
  settlement's copy of the machine, and says so.  Details in the sealed
  ladder.
- True up needed two rules beyond least squares to be fair to a player; both
  are described in `docs/sealed/findings.md` because they give away what a
  player finds.
- Wheels in one machine differ in size by a factor of forty.  The board draws
  the middle to scale and squeezes what lies beyond a dotted line.

## Blind playtests

Agents that may not read the repository and see only screenshots played
chapters I and II (round one, 2026-12-14).  Both finished without hints.

What they said, in short: the look is "considered, not generic" but
"dashboard-dense"; each chapter has one or two real discoveries and the rest
"is a guided tour" because the checklist names every click and True up does
the fitting.  The weakest things on screen were the bearing chart (a tangle
with no legend), the crowded left column, and colliding labels on the ring.

Fixed after round one:

- Chapter I's wheel step was a trap: a wheel with the right time and the
  wrong setting looked like nothing.  A lone arm is now set to its light at
  the middle of the record, so a wrong time shows as a slope through zero.
- Lights were missing from the ring at the first instant of chapter II.
- Prompts and the rival's marks appeared steps before they meant anything.
- Selecting an arm or wheel now turns the chart and strip to its light.
- The chart names its lines, fades the ones not chosen, and in Follow draws
  only the followed light's.
- Labels no longer clip or sit on one another; the scale bar and the board
  prompt no longer overlap; arms are straight across the squeeze line.
- Marking fixed lights: the canon button stays in view, and the rest that
  stray as little can be entered at a stroke.
- A drag from the ring pauses the clock and prefers a light not yet hung.
- The playtest driver no longer loads browser extensions (one stole the tab).

Not fixed, and still true:

- The checklist tells the player each step.  Whether the game should say
  less is a design question for the user, not a bug.
- True up makes hand-tuning optional once the structure is right.
- The left column is crowded at 1366 by 768.
- Vocabulary (canon, strays, left over, true up, turn and round) is learnt by
  guessing.  The "?" card covers some of it.
- Small wheels in the rival's machine are only ringed, not magnified.

Round two (chapter I again, chapter III for the first time): see the end of
this section if it was filled in; otherwise it was still running when the
session ended.

Round two (same day): chapter I again after the fixes, and chapter III for the
first time.  Both finished without hints (43 and about 50 actions).

Fixed from round two:

- Rows of the lights list moved under the cursor when buttons appeared, and
  the click-to-cycle mark mis-marked a light.  Everything above the rows now
  keeps its height, the bulk button sits at the bottom edge, and each row has
  `fixed` and `wanders` to click.  The Strays column sorts.
- A step was credited while a number was dragged past the right value.  Steps
  are now checked on release.
- The list of steps: only the step in hand is spelled out, later ones are a
  count, the procedure is behind "How".  The lights list went from 6 visible
  rows to about 14.
- Chapter I's ending described the left-over wrongly.  Corrected, and the
  strip joins its readings when zoomed in.
- Chapter III: a step with several measures shows each with its live value;
  the ground is marked and every pivot is ringed while the Wheel tool is in
  hand; the plan changes scale over a few frames; the machine list sits above
  the chosen part's numbers; True up names any wheel whose time it moved by
  more than about 15%; a step before the trial has the player compare the
  two forecasts; the step text no longer gives the idea away.
- The "clicks on the ring ignored until hovered" report was the playtest
  driver (viewport override lapsing between connections), now fixed there.

Not fixed: the first step of chapter I asks for no search (any fixed light
works first try); Hearth's dots on the all-sky chart read as several objects;
"Follow" on a light that goes round is a sawtooth; names still pile up at the
middle of a crowded plan; the driver honours one `--shot` per command.

## Next tasks, in order

1. The user plays the chapters and says what is wrong.  Nothing below
   should run far ahead of that.
2. Act on the blind-playtest findings not yet fixed (list above).
3. Chapter IV (sealed ladder).  Check feasibility with a script under
   `scripts/dev/` before writing the chapter, as was done for III.
4. Sound and motion: the page is silent and nothing eases.
5. A second-model review of the sealed world and ladder under the seal.  The
   earlier review is `docs/sealed/08-gpt-critique-of-remake.md`.

## Open questions for the user

1. Does the remake's form (ring, chart, machine, trial) suit, or is it the
   wrong game?
2. Is a declared tie an acceptable end for chapter II?  (Chapter III's trial
   is decisive.)
   Should the checklist say less, so that more is found than followed?
3. May sealed material go into git (see below)?
4. Title and names are placeholders.

## Sealed material and git

`src/world/sealed/` holds the world; `docs/sealed/`, `src/game/chapters/`,
`scripts/bot/` and `scripts/dev/` spoil it.  Committing them puts the hidden
instance and the solutions in the repository history (and on GitHub if
pushed).  The user chose on 2026-12-14 to commit them and to make the whole
repository public, so the sealed files are public too.  The rule about what
may be printed into chat and into docs the user reads is unchanged.  The
history also holds the old prototype's sealed world under
`archive/proto0-python/world/sealed/`; that world is no longer the game's.

The copy on the VPS (`~/code/AstronomyGame`) still has the Prototype 0 session
uncommitted and will conflict with a pull of `main`.

## The hidden-instance rule (unchanged, important)

The concrete world (positions, strengths, the long-range form of the
interaction law, intensity law, clock defects, noise, seed) and what a player
would discover in each chapter must never be printed into chat, commit
messages, or any doc the user reads.  Tool output in an agent session is
visible to the user if they expand it: say so when it holds spoilers.
Screenshots sent to the user should show only what a player sees in the first
minutes of a chapter.

## Lessons from running a swarm on the VPS

Seven parallel agents plus other sessions drove the 4-vCPU box to a load of
about 30; every numerical job timed out.  Run at most three or four
compute-using agents at once there, set `OMP_NUM_THREADS=1`, and send sweeps
to Modal.

## Conventions

Double spaces after periods, hyphens not em dashes, docs numbered in order of
writing, decisions appended to `03-decisions-record.md`.
