# world/ - DO NOT OPEN: sealed game world

This directory holds the hidden instance of the game: the interaction law,
the configuration of objects, the sensor model and the clock.  The user
plays blind (docs/03, decision D4).  Reading the files under `world/sealed/`
spoils the game, and so does printing anything from them into a chat, a
commit message, a test log or a document.

**If you are the player, or an agent whose messages the player reads: stop
here.**  Only the designated sealed-world agent works inside this directory.

## What is safe

- Importing the public door and using it as a player would:

  ```python
  from world import open_world
  w = open_world()            # the frozen game instance
  w.public_briefing()         # player-safe facts: tick, range, budget, columns
  rows = w.observe([0, 100, 200])   # rows {time, object, bearing, intensity}
  ```

  `open_world()` returns an object satisfying `sim.protocol.WorldInterface`.
  The first request over a new stretch of time integrates and caches that
  stretch (well under a second per stretch on a quiet machine);
  later requests are fast.  `open_world(seed=<int>)` opens a sibling world of
  the same kind for harness tests; it is not the game and is not checked for
  long life.
- Running the tests: `uv run pytest tests/test_world.py -q`.  They assert
  against thresholds and print no hidden values.

## What is not safe

- Opening anything under `world/sealed/` (`instance.py`, `trajectory.py`,
  `DESIGN.md`, `kernel-literature.md`, the cache).
- Inspecting private attributes of the world object (names starting with an
  underscore), or unpickling the cache.
- Running the scripts under `world/sealed/` and reading their output.

The cache under `world/sealed/cache/` is not committed and is rebuilt on
demand (about a quarter of a minute for the whole range on a quiet machine).
**The cache directory must not be deleted in the middle of a game**: a
rebuild on a different machine or library version might differ in the last
digits, and the harness relies on repeat requests returning identical rows.

Nothing under `world/sealed/` is git-ignored except the cache.  The sealed
source, the design notes and the verification outputs are therefore
untracked files that git will offer to add; whether to commit them (they
contain the hidden instance) is the user's decision.
