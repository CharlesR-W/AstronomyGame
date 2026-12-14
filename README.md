# AstronomyGame

A game in which the player develops an alien analogue of astronomy: real
measurement, rival theories, and a ladder of effective theories, in a world
whose physics is not ours.

Status (2026-11-24): a first playable Prototype 0 (observation logs plus the
player's own tools) on a provisional sealed world; first studies done and
independently reviewed.  See `HANDOFF.md` for the state, how to play, and
what comes next.

- `docs/00-original-spec.md`: the founding spec written with GPT.  Reference,
  not a goal sheet.
- `docs/01-first-decisions.md`: the ladder and the first decisions.
- `docs/02-codex-critique.md`: adversarial review of 01.
- `docs/03-decisions-record.md`: what was actually decided (authoritative).
- `docs/04-identifiability.md`: can rung 1 be discovered from one station.
  Part 2 spoils rungs 0 and 1 for a blind player.
- `docs/05-rung3-rival-classes.md`: rival model classes for the law of motion.
- `docs/06-codex-review-of-studies.md`: independent review of 04 and 05.
  Spoils rungs 0 and 1.
- `docs/refs/physics-claims.md`: physics claims checked against sources.
- `sim/`, `proto0/`, `search/`, `analysis/`: simulator, player harness,
  configuration search, studies.
- `world/`: the sealed game world.  Do not open.

Run the tests with `uv run pytest -q`.  Start a game with
`uv run python -m proto0 new`, then `uv run python -m proto0 briefing`.
