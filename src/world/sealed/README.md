# Sealed: do not open if you intend to play

`instance.js` is the hidden world: the law of motion, the bodies, their
strengths and places, what shines, the clock.  The game is about finding these
out through the instruments.  Reading the file spoils it.

Rules for agents working in this repository:

- Do not print this file, or values derived from it, into chat, commit
  messages, test output or any doc the project owner reads.
- Tests of the world print summaries only (pass or fail, invariants held).
- Design notes that give away what a player would discover go in
  `docs/sealed/`, which carries the same warning.

The rest of the code reaches the world only through `src/world/observe.js`,
which hands out what an instrument would record.
