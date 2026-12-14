"""Game state for Prototype 0: budget, arrow of time, cumulative log.

Save directory holds `state.json` (public limits, epochs observed as tick
indices, budget spent) and `log.csv` (every row received, sorted).
"""

from __future__ import annotations

import csv
import json
import math
import os
from pathlib import Path

FIELDS = ("time", "object", "bearing", "intensity")
MAX_REQUEST = 20000  # readings per request
DEFAULT_SAVE = Path(__file__).resolve().parent.parent / "game"


class HarnessError(Exception):
    """A refused request; the message is safe to show the player."""


def open_world(kind: str):
    if kind == "fixture":
        from .fixture import open_fixture

        return open_fixture()
    from world import open_world as _ow  # lazy: only when playing the game world

    return _ow(seed=None)


def _num(x) -> float:
    if isinstance(x, bool):
        raise HarnessError("readings must be numbers")
    try:
        v = float(x)
    except (TypeError, ValueError):
        raise HarnessError("readings must be numbers") from None
    if not math.isfinite(v):
        raise HarnessError("readings must be finite numbers")
    return v


def expand_range(a, b, s) -> list[float]:
    a, b, s = _num(a), _num(b), _num(s)
    if s <= 0:
        raise HarnessError("step must be positive")
    if b < a:
        raise HarnessError("--to must not be earlier than --from")
    n = math.floor((b - a) / s + 1e-9) + 1
    if n > MAX_REQUEST:
        raise HarnessError(f"request too large: {n} readings (at most {MAX_REQUEST} per request)")
    return [a + k * s for k in range(n)]


class Game:
    def __init__(self, save: Path, state: dict, world=None):
        self.save = Path(save)
        self.state = state
        self._world = world
        self.rows = self._read_log()

    # ------------------------------------------------------------ lifecycle
    @classmethod
    def create(cls, save, kind="game", arrow=True, force=False, world=None):
        save = Path(save)
        if (save / "state.json").exists() and not force:
            raise HarnessError("a saved game already exists here; use --force to start over")
        world = world if world is not None else open_world(kind)
        brief = json.loads(json.dumps(world.public_briefing(), default=str))
        state = {
            "version": 1, "world": kind, "arrow": bool(arrow),
            "tick": float(world.tick), "reading_min": float(world.reading_min),
            "reading_max": float(world.reading_max), "budget": int(world.budget),
            "spent": 0, "epochs": [], "latest": None, "briefing": brief,
        }
        save.mkdir(parents=True, exist_ok=True)
        if (save / "log.csv").exists():
            (save / "log.csv").unlink()
        g = cls(save, state, world)
        g._write()
        return g

    @classmethod
    def load(cls, save, world=None):
        p = Path(save) / "state.json"
        if not p.exists():
            raise HarnessError("no saved game here; start one with `new`")
        return cls(save, json.loads(p.read_text()), world)

    @property
    def world(self):
        if self._world is None:
            self._world = open_world(self.state["world"])
        return self._world

    def _read_log(self):
        p = self.save / "log.csv"
        if not p.exists():
            return []
        with open(p, newline="") as fh:
            return [
                {"time": float(r["time"]), "object": r["object"], "bearing": float(r["bearing"]),
                 "intensity": float(r["intensity"])}
                for r in csv.DictReader(fh)
            ]

    def _write(self):
        self._commit(self.state, self.rows)

    def _commit(self, state, rows):
        """Persist (state, rows), then adopt them as the live game.

        `state.json` is the commit point and is replaced first, so a failed
        save can never leave observations on disk that were not charged.  If
        the log replacement then fails, the charge stands and the rows are
        absent; `observe` re-fetches rows for charged epochs that have none,
        free of charge, because observations are deterministic.
        """
        self.save.mkdir(parents=True, exist_ok=True)
        log_tmp = self.save / "log.csv.tmp"
        state_tmp = self.save / "state.json.tmp"
        try:
            with open(log_tmp, "w", newline="") as fh:
                w = csv.DictWriter(fh, fieldnames=FIELDS)
                w.writeheader()
                w.writerows(rows)
            state_tmp.write_text(json.dumps(state, indent=1))
            os.replace(state_tmp, self.save / "state.json")
            self.state = state
            os.replace(log_tmp, self.save / "log.csv")
            self.rows = rows
        except OSError:
            raise HarnessError("could not save the game; nothing new was added to the log") from None

    # ---------------------------------------------------------------- rules
    def fmt(self, idx: int) -> str:
        return repr(round(idx * self.state["tick"], 12))

    def plan(self, readings) -> dict:
        readings = list(readings)
        if not readings:
            raise HarnessError("no readings requested")
        if len(readings) > MAX_REQUEST:
            raise HarnessError(f"request too large: {len(readings)} readings (at most {MAX_REQUEST} per request)")
        st = self.state
        tick = st["tick"]
        idx = sorted({round(_num(r) / tick) for r in readings})
        lo, hi = st["reading_min"], st["reading_max"]
        for i in (idx[0], idx[-1]):
            if not (lo - 1e-9 <= i * tick <= hi + 1e-9):
                raise HarnessError(f"reading {self.fmt(i)} is outside the answerable range [{lo}, {hi}]")
        seen = set(st["epochs"])
        new = [i for i in idx if i not in seen]
        repeat = [i for i in idx if i in seen]
        if st["arrow"] and new and st["latest"] is not None and new[0] < st["latest"]:
            raise HarnessError(
                f"reading {self.fmt(new[0])} is earlier than the latest reading already observed "
                f"({self.fmt(st['latest'])}); time only runs forward"
            )
        left = st["budget"] - st["spent"]
        if len(new) > left:
            raise HarnessError(f"request needs {len(new)} new epochs but only {left} remain")
        return {"epochs": idx, "new": new, "repeat": repeat, "cost": len(new), "budget_left": left}

    def observe(self, readings, dry_run=False) -> dict:
        p = self.plan(readings)
        summary = {"requested": len(p["epochs"]), "new": len(p["new"]), "repeat": len(p["repeat"]),
                   "cost": p["cost"], "budget_left": p["budget_left"], "rows": 0}
        if dry_run:
            return summary
        tick = self.state["tick"]
        logged = {round(r["time"] / tick) for r in self.rows}
        fetch = p["new"] + [i for i in p["repeat"] if i not in logged]  # charged earlier but never logged
        if not fetch:
            return summary
        try:
            got = self.world.observe([i * tick for i in fetch])
        except Exception:
            raise HarnessError("the world did not answer this request") from None
        rows = [{"time": float(r["time"]), "object": str(r["object"]), "bearing": float(r["bearing"]),
                 "intensity": float(r["intensity"])} for r in got]
        new_rows = sorted(self.rows + rows, key=lambda r: (r["time"], r["object"]))
        st = dict(self.state)
        st["epochs"] = sorted(set(st["epochs"]) | set(p["new"]))
        st["spent"] = st["spent"] + p["cost"]
        st["latest"] = st["epochs"][-1]
        self._commit(st, new_rows)
        summary["rows"] = len(rows)
        summary["budget_left"] = st["budget"] - st["spent"]
        return summary

    def status(self) -> dict:
        st = self.state
        return {
            "world": "OPEN FIXTURE WORLD (not the game)" if st["world"] == "fixture" else "game",
            "budget_left": st["budget"] - st["spent"], "budget": st["budget"], "epochs_observed": len(st["epochs"]),
            "latest_reading": None if st["latest"] is None else float(self.fmt(st["latest"])),
            "reading_min": st["reading_min"], "reading_max": st["reading_max"], "tick": st["tick"],
            "arrow_of_time": st["arrow"], "rows": len(self.rows),
        }

    def log_csv(self, obj=None) -> str:
        import io

        buf = io.StringIO()
        w = csv.DictWriter(buf, fieldnames=FIELDS, lineterminator="\n")
        w.writeheader()
        w.writerows(r for r in self.rows if obj is None or r["object"] == obj)
        return buf.getvalue()

    def briefing(self) -> str:
        text = (Path(__file__).parent / "BRIEFING.md").read_text()
        b = dict(self.state["briefing"])
        st = self.state
        vals = {"tick": b.pop("tick", st["tick"]), "reading_min": b.pop("reading_min", st["reading_min"]),
                "reading_max": b.pop("reading_max", st["reading_max"]), "budget": b.pop("budget", st["budget"]),
                "units": b.pop("units", "see the log columns below")}
        for k, v in vals.items():
            text = text.replace("{{" + k + "}}", str(v))
        if b:
            text += "\n## Other facts\n\n" + "".join(f"- {k}: {v}\n" for k, v in b.items())
        return text
