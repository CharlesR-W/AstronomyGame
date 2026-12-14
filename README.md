# AstronomyGame ("The Long Watch", working title)

A game in which the player develops an alien analogue of astronomy: real
measurement, rival theories, and a ladder of effective theories, in a world
whose physics is not ours.

Status (2026-12-14): remade as a browser game.  Three chapters are playable
end to end.  See `HANDOFF.md` for the state and what comes next, and
`docs/07-remake.md` for the design.

**Play:** https://charlesr-w.github.io/AstronomyGame/ (GitHub Pages serves
`main`).  Locally, open `index.html` through any file server; on the owner's
laptop it is already served at `http://astronomygame-84471f.localhost:8771/index.html`.
`?ch=two` or `?ch=three` jumps to a later chapter; `&reset` wipes the save.

**If you intend to play, do not open** `src/world/sealed/`, `docs/sealed/`,
`src/game/chapters/`, `scripts/bot/` or `scripts/dev/`.  They hold the hidden
world and the solutions.

```
index.html            the game (plain ES modules, canvas, no build step)
src/world/            dynamics, the observation door, sealed/ (the hidden world)
src/machine/          machines (wheels, arms, posts, the eye), prediction, fitting
src/game/             state, records, chapters
src/ui/               board (ring and plan), chart, panels
styles/, assets/      look
test/                 node --test test/
scripts/shot.mjs      screenshot the page
scripts/bot/          solver bots that play each chapter in the real page (spoilers)
scripts/playtest/     mouse-and-keyboard driver for blind playtests
scripts/dev/          sealed design tools (spoilers)
docs/                 00-06 the earlier design, 07 the remake, sealed/ spoilers
archive/proto0-python Prototype 0 (command line, Python), kept for reference
```

Tests: `node --test test/`.  The screenshot and bot scripts need
`playwright-core` (here `node_modules` is a symlink to another project's) and
`/usr/bin/chromium`.
