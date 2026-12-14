# Handoff

Last updated 2026-11-24 (after the unattended multi-agent session of the
evening of 2026-11-23).  Written for the next agent or session.

## Where things stand

There is now code, and a first playable Prototype 0.  Nothing from the session
is committed: the whole tree is untracked or modified, by design, so the user
can decide what goes into git (see "Sealed material and git" below).

Docs, in order of writing:

1. `00-original-spec.md`: founding spec (reference only).
2. `01-first-decisions.md`: the ladder of effective theories.
3. `02-codex-critique.md`: GPT review of 01; physics corrections accepted.
4. `03-decisions-record.md`: what the user decided.  Authoritative.
5. `04-identifiability.md`: result of the identifiability study.  **Part 2
   spoils rungs 0 and 1 for a blind player; Part 1 is safe.**
6. `05-rung3-rival-classes.md`: the rival model classes for rung 3, with a
   review-status block at the top listing corrections.
7. `06-codex-review-of-studies.md`: independent review of 04, 05 and the
   studies behind them, verbatim.  Spoils rungs 0 and 1.
8. `refs/physics-claims.md`: the physics claims in 00 and 01 checked against
   primary sources, with proposed corrections to 01 D1 (not yet applied).

Code (all tests: `uv run pytest -q`, about 6 s):

- `sim/`: dynamics with a pluggable kernel, observer, the observation
  protocol (`sim/protocol.py` is the binding contract between player and
  world).
- `proto0/`: the player harness.  CLI, save state, loopback server and a
  standalone client for blind testers.
- `world/`: **sealed game world.  Do not open.**  Safe to run through
  `proto0` and `tests/test_world.py`.
- `analysis/identifiability/`: bearings study, intensity study, and the
  provisional scoring contract for the configuration search.
- `analysis/rung3/`: a small demonstration for doc 05.
- `search/`: configuration sampler, long integration, metrics, scoring, runner.

## Playing Prototype 0

```
uv run python -m proto0 new          # start a game (add --fixture for the open test world)
uv run python -m proto0 briefing     # what you inherit, the log format, the rules
uv run python -m proto0 status
uv run python -m proto0 observe --from A --to B --step S     # or --at R [R ...]; --dry-run shows cost
uv run python -m proto0 log --out mylog.csv
```

The save lives in `game/` (git-ignored).  One clock reading is one whole-sky
snapshot and costs one unit of budget; time only runs forward; repeats are
free.  Do not delete `world/sealed/cache/` during a game.

The game instance is **provisional**: it was built by construction, not by the
scored search, and verified by its author only (long-lived over the playable
span; rungs 0 and 1 judged reachable through the observation channel).  No
second model has reviewed the sealed design and no blind playtest has run.

## What the session found (spoiler-light)

- **Identifiability (doc 04 Part 1).**  From one station the log can support a
  claim of the kind "the wobbles of many objects share one cause tied to the
  partner direction".  It cannot by itself establish "it is the observer that
  moves": that alternative is exactly degenerate.  The study's diagnostics
  are promising but, after review, there is **no demonstrated end-to-end pass
  rate** for the rung 1 commitment as docs/01 states it.
- **Intensity.**  The distance exponent of the intensity sense looks
  recoverable.  The study author recommends induced speed, or brightness tied
  to strength with small scatter.  The review narrowed several of the
  supporting claims.
- **Search pilot.**  Hierarchical configurations are long-lived (14 of 14
  kept every pair for 1000 home periods).  None met the provisional contract,
  whose requirements pull against each other.
- **Physics claims.**  The fourth-order tight-pair claim in the spec was
  located (Smith and Boghosian) and independently confirmed.  Four wording
  corrections to 01 D1 are proposed in `refs/physics-claims.md`.

## Next tasks, in order

1. **Repair the rung 1 study** per doc 06 findings 1 to 3: fit one common
   sign convention and test phase agreement object by object; fit the exact
   epicycle rival, not a single-harmonic one; select the "near" set from
   training data only; run true withheld-object forecasts from a few early
   epochs; map pass rate over several worlds and noise draws; run the
   complication cases (perturbed home pair, clock defect, proper motion).
   Then revise `analysis/identifiability/scoring_contract.*`, labelling design
   margins as such.
2. **Reconcile the contract with the search** (the second-harmonic
   requirement in the JSON is not in the Markdown or the study and drives the
   clash), wire the search to Modal, and run a few hundred candidates.
3. **Phase 2 of the sealed world**: the sealed-world owner runs the scored
   search with the sealed kernel, revalidates the finalist on the authored
   channel, and freezes the instance.  Then a second-model review of
   `world/sealed/DESIGN.md` under the same seal.
4. **Blind AI playtests**, only once testers can be isolated: a fresh context,
   a scratch directory with `proto0/client.py` and the briefing, the server
   on loopback, and no read access to this repo.  Without enforced isolation
   call it a harness smoke test, not a blind playtest.
5. **Rung 3**: redo the demonstration as a forecast of observable logs along
   one history, with both classes given the same calibration (doc 06 finding
   5); then rewrite doc 05 rather than leaving the corrections block.
6. Apply the wording corrections in `refs/physics-claims.md` to 01 D1.

## Open questions for the user

- **Rung 1 meaning.**  Is the common-cause reading acceptable as rung 1, with
  "it is us" left to dynamics at a later rung?  If rung 1 must assert observer
  motion, it needs an explicitly restricted rival or another measurement.
- **What the rung 1 commitment is scored on**: all targets, a subset chosen
  from early data, or a newly catalogued object.
- **Intensity sense** (01 D2).  The sealed world made a provisional choice.
- **Rung 3 inheritance**: does the player inherit an inertial reconstruction
  and cross-pair strength calibration, or must the comparison be made on logs?
- Still open from before: how rung gates work in practice (01 D5); whether to
  benchmark against a finite-core particle model.

## Sealed material and git

`world/` holds the generator, the design notes and the frozen provisional
instance.  Only `world/sealed/cache/` is git-ignored.  Committing `world/`
puts the hidden instance in the repository history (and on GitHub if pushed);
not committing it means the game exists only on this machine.  That choice is
the user's and has not been made.

## The hidden-instance rule (unchanged, important)

The concrete world (positions, strengths, the long-range form of the
interaction law, intensity law, clock defects, noise, seed) lives only in
`world/` and must never be printed into chat, commit messages, test output,
or any doc the user reads.  Agents other than the sealed-world owner do not
open `world/`.  Docs that describe how a player would reduce the data carry
a spoiler line.

## Lessons from running a swarm on this machine

Seven parallel agents plus other sessions drove the 4-vCPU box to a load of
about 30; every numerical job timed out and the first wave overran by more
than an hour with almost nothing verified.  The same code ran in seconds once
the box was quiet.  Run at most three or four compute-using agents at once
here, set `OMP_NUM_THREADS=1`, and send sweeps to Modal.

## Conventions

Double spaces after periods, hyphens not em dashes, docs numbered in order of
writing, decisions appended to `03-decisions-record.md`.
