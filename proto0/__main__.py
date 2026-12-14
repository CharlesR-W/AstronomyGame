"""Prototype 0 player harness.  `python -m proto0 --help`."""

from __future__ import annotations

import argparse
import sys
from pathlib import Path

from .game import DEFAULT_SAVE, Game, HarnessError, expand_range


def _summary(s: dict, dry: bool) -> str:
    head = "would cost" if dry else "cost"
    tail = "" if dry else f", {s['rows']} rows added"
    return f"{s['requested']} epochs ({s['new']} new, {s['repeat']} repeat): {head} {s['cost']}, budget left {s['budget_left']}{tail}"


def main(argv=None) -> int:
    common = argparse.ArgumentParser(add_help=False)
    common.add_argument("--save", type=Path, default=DEFAULT_SAVE, help="save directory (default: game/)")
    p = argparse.ArgumentParser(prog="proto0", description="Prototype 0 observing harness")
    sub = p.add_subparsers(dest="cmd", required=True)
    n = sub.add_parser("new", parents=[common], help="start a game")
    n.add_argument("--fixture", action="store_true", help="use the open fixture world (not the game)")
    n.add_argument("--force", action="store_true", help="overwrite an existing save")
    n.add_argument("--no-arrow", action="store_true", help="designer only: allow observing earlier readings")
    sub.add_parser("status", parents=[common])
    o = sub.add_parser("observe", parents=[common])
    o.add_argument("--at", type=float, nargs="+")
    o.add_argument("--from", dest="frm", type=float)
    o.add_argument("--to", type=float)
    o.add_argument("--step", type=float)
    o.add_argument("--dry-run", action="store_true")
    lg = sub.add_parser("log", parents=[common])
    lg.add_argument("--object")
    lg.add_argument("--out", type=Path)
    sub.add_parser("briefing", parents=[common])
    sv = sub.add_parser("serve", parents=[common])
    sv.add_argument("--port", type=int, default=8765)
    sv.add_argument("--fixture", action="store_true")
    a = p.parse_args(argv)
    try:
        if a.cmd == "new":
            g = Game.create(a.save, "fixture" if a.fixture else "game", arrow=not a.no_arrow, force=a.force)
            st = g.status()
            print(f"new game ({st['world']}): budget {st['budget']}, readings {st['reading_min']} to {st['reading_max']}")
        elif a.cmd == "serve":
            if (a.save / "state.json").exists():
                g = Game.load(a.save)
                if a.fixture != (g.state["world"] == "fixture"):
                    raise HarnessError("existing save is for a different world; use another --save")
            else:
                g = Game.create(a.save, "fixture" if a.fixture else "game")
            from .server import serve

            serve(g, a.port)
        else:
            g = Game.load(a.save)
            if a.cmd == "status":
                for k, v in g.status().items():
                    print(f"{k}: {v}")
            elif a.cmd == "observe":
                if a.at:
                    readings = a.at
                elif None not in (a.frm, a.to, a.step):
                    readings = expand_range(a.frm, a.to, a.step)
                else:
                    raise HarnessError("give --at R [R ...] or --from A --to B --step S")
                print(_summary(g.observe(readings, dry_run=a.dry_run), a.dry_run))
            elif a.cmd == "log":
                text = g.log_csv(a.object)
                if a.out:
                    a.out.write_text(text)
                    print(f"{text.count(chr(10)) - 1} rows written")
                else:
                    sys.stdout.write(text)
            elif a.cmd == "briefing":
                sys.stdout.write(g.briefing())
    except HarnessError as e:
        print(f"refused: {e}", file=sys.stderr)
        return 2
    except Exception:
        print("error: the request could not be completed", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
