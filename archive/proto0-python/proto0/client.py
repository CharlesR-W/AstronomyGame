#!/usr/bin/env python3
"""Observing client.  Standard library only.

  python client.py --server http://127.0.0.1:PORT status
  python client.py --server ... briefing
  python client.py --server ... observe --at 1.0 2.5
  python client.py --server ... observe --from 0 --to 10 --step 0.5 [--dry-run]
  python client.py --server ... log [--object X] [--out FILE]
"""

import argparse
import json
import sys
import urllib.error
import urllib.parse
import urllib.request


def call(server, path, body=None):
    url = server.rstrip("/") + path
    data = None if body is None else json.dumps(body).encode()
    req = urllib.request.Request(url, data=data, headers={"Content-Type": "application/json"})
    try:
        with urllib.request.urlopen(req, timeout=120) as r:
            return r.headers.get("Content-Type", ""), r.read().decode()
    except urllib.error.HTTPError as e:
        try:
            msg = json.loads(e.read().decode()).get("error", "refused")
        except Exception:
            msg = "refused"
        sys.exit(f"refused: {msg}")
    except urllib.error.URLError:
        sys.exit("cannot reach the server")


def main():
    p = argparse.ArgumentParser(description="Observing client")
    p.add_argument("--server", required=True)
    sub = p.add_subparsers(dest="cmd", required=True)
    sub.add_parser("status")
    sub.add_parser("briefing")
    o = sub.add_parser("observe")
    o.add_argument("--at", type=float, nargs="+")
    o.add_argument("--from", dest="frm", type=float)
    o.add_argument("--to", type=float)
    o.add_argument("--step", type=float)
    o.add_argument("--dry-run", action="store_true")
    lg = sub.add_parser("log")
    lg.add_argument("--object")
    lg.add_argument("--out")
    a = p.parse_args()
    if a.cmd == "status":
        for k, v in json.loads(call(a.server, "/status")[1]).items():
            print(f"{k}: {v}")
    elif a.cmd == "briefing":
        sys.stdout.write(call(a.server, "/briefing")[1])
    elif a.cmd == "observe":
        if a.at:
            body = {"at": a.at}
        elif None not in (a.frm, a.to, a.step):
            body = {"from": a.frm, "to": a.to, "step": a.step}
        else:
            sys.exit("give --at R [R ...] or --from A --to B --step S")
        body["dry_run"] = a.dry_run
        s = json.loads(call(a.server, "/observe", body)[1])
        head = "would cost" if a.dry_run else "cost"
        tail = "" if a.dry_run else f", {s['rows']} rows added"
        print(f"{s['requested']} epochs ({s['new']} new, {s['repeat']} repeat): {head} {s['cost']}, "
              f"budget left {s['budget_left']}{tail}")
    elif a.cmd == "log":
        q = "?" + urllib.parse.urlencode({"object": a.object}) if a.object else ""
        text = call(a.server, "/log" + q)[1]
        if a.out:
            with open(a.out, "w") as fh:
                fh.write(text)
            print(f"{text.count(chr(10)) - 1} rows written")
        else:
            sys.stdout.write(text)


if __name__ == "__main__":
    main()
