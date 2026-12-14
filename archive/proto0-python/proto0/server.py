"""Loopback HTTP server holding one game, for blind playtests (127.0.0.1 only)."""

from __future__ import annotations

import json
from http.server import BaseHTTPRequestHandler, HTTPServer
from urllib.parse import parse_qs, urlparse

from .game import Game, HarnessError, expand_range

MAX_BODY = 1_000_000


def make_handler(game: Game):
    class H(BaseHTTPRequestHandler):
        def log_message(self, *a):  # quiet
            pass

        def _send(self, code, body, ctype="application/json"):
            data = (json.dumps(body) if ctype == "application/json" else body).encode()
            self.send_response(code)
            self.send_header("Content-Type", ctype)
            self.send_header("Content-Length", str(len(data)))
            self.end_headers()
            self.wfile.write(data)

        def _guard(self, fn):
            try:
                fn()
            except HarnessError as e:
                self._send(400, {"error": str(e)})
            except Exception:
                self._send(400, {"error": "request not understood"})

        def do_GET(self):
            def go():
                u = urlparse(self.path)
                if u.path == "/status":
                    self._send(200, game.status())
                elif u.path == "/briefing":
                    self._send(200, game.briefing(), "text/plain; charset=utf-8")
                elif u.path == "/log":
                    obj = parse_qs(u.query).get("object", [None])[0]
                    self._send(200, game.log_csv(obj), "text/csv; charset=utf-8")
                else:
                    self._send(404, {"error": "unknown endpoint; use /status, /briefing, /log, /observe"})

            self._guard(go)

        def do_POST(self):
            def go():
                if urlparse(self.path).path != "/observe":
                    self._send(404, {"error": "unknown endpoint"})
                    return
                n = int(self.headers.get("Content-Length") or 0)
                if n > MAX_BODY:
                    raise HarnessError("request too large")
                try:
                    req = json.loads(self.rfile.read(n) or b"{}")
                    assert isinstance(req, dict)
                except Exception:
                    raise HarnessError("body must be a JSON object") from None
                if "at" in req:
                    if not isinstance(req["at"], list):
                        raise HarnessError("'at' must be a list of readings")
                    readings = req["at"]
                elif {"from", "to", "step"} <= req.keys():
                    readings = expand_range(req["from"], req["to"], req["step"])
                else:
                    raise HarnessError("give 'at' (list) or 'from', 'to' and 'step'")
                self._send(200, game.observe(readings, dry_run=bool(req.get("dry_run"))))

            self._guard(go)

    return H


def serve(game: Game, port: int):
    httpd = HTTPServer(("127.0.0.1", port), make_handler(game))
    print(f"serving on http://127.0.0.1:{httpd.server_address[1]}", flush=True)
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        httpd.server_close()
