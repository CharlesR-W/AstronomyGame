import json
import threading
import urllib.error
import urllib.request
from http.server import HTTPServer

import pytest

from proto0.fixture import FixtureWorld
from proto0.game import Game, HarnessError, expand_range
from proto0.server import make_handler
from sim.protocol import WorldInterface

W = FixtureWorld()  # shared: integrates once


def new(tmp_path, name="g", arrow=True):
    return Game.create(tmp_path / name, "fixture", arrow=arrow, world=W)


def test_fixture_satisfies_protocol():
    assert isinstance(W, WorldInterface)


def test_batch_vs_overlapping_batches(tmp_path):
    a = new(tmp_path, "a")
    a.observe(expand_range(1, 3, 0.1))
    b = new(tmp_path, "b")
    b.observe(expand_range(1, 2, 0.1))
    b.observe(expand_range(1.5, 2.5, 0.1))
    b.observe(expand_range(2.2, 3, 0.1))
    assert a.log_csv() == b.log_csv()
    assert a.state["spent"] == b.state["spent"] == 21
    assert (tmp_path / "a" / "log.csv").read_text() == (tmp_path / "b" / "log.csv").read_text()


def test_repeat_free_and_arrow(tmp_path):
    g = new(tmp_path)
    g.observe([5.0, 6.0])
    s = g.observe([5.0])
    assert s["cost"] == 0 and g.state["spent"] == 2
    with pytest.raises(HarnessError, match="earlier"):
        g.observe([4.0])
    g2 = new(tmp_path, "na", arrow=False)
    g2.observe([5.0]); g2.observe([4.0])
    assert g2.state["spent"] == 2


def test_refusals_charge_nothing(tmp_path):
    g = new(tmp_path)
    g.observe([1.0])
    before = (g.state["spent"], len(g.rows))
    for bad in ([1e9], [-1.0], ["x"], [float("nan")], [], [2.0, 99.0]):
        with pytest.raises(HarnessError):
            g.observe(bad)
    with pytest.raises(HarnessError, match="remain"):
        g.observe(expand_range(2, 2 + 0.01 * 400, 0.01))
    with pytest.raises(HarnessError):
        expand_range(0, 1e6, 1e-3)
    assert (g.state["spent"], len(g.rows)) == before
    g2 = Game.load(tmp_path / "g", world=W)
    assert g2.state["spent"] == 1 and len(g2.rows) == len(g.rows)


def test_new_refuses_overwrite(tmp_path):
    new(tmp_path)
    with pytest.raises(HarnessError):
        new(tmp_path)


def test_briefing_merged_and_clean(tmp_path):
    t = new(tmp_path).briefing()
    assert "{{" not in t and "300" in t
    for w in ("vortex", "parallax", "strength", "kernel"):
        assert w not in t.lower()


def test_server_errors_sanitised(tmp_path):
    g = new(tmp_path)
    httpd = HTTPServer(("127.0.0.1", 0), make_handler(g))
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    base = f"http://127.0.0.1:{httpd.server_address[1]}"

    def post(body):
        req = urllib.request.Request(base + "/observe", data=body, headers={"Content-Type": "application/json"})
        try:
            with urllib.request.urlopen(req) as r:
                return r.status, r.read().decode()
        except urllib.error.HTTPError as e:
            return e.code, e.read().decode()

    try:
        assert post(json.dumps({"at": [1.0]}).encode())[0] == 200
        bads = [json.dumps({"at": [1e9]}), json.dumps({"at": [-5]}), "not json", json.dumps([1, 2]),
                json.dumps({"at": "x"}), json.dumps({"at": [None]}), json.dumps({"from": 0, "to": 1e7, "step": 1e-4}),
                json.dumps({"at": list(range(30000))}), json.dumps({"from": "a", "to": 1, "step": 1}),
                json.dumps({"at": [0.5]})]
        for b in bads:
            code, text = post(b.encode())
            assert code == 400, b
            low = text.lower()
            for leak in ("traceback", "/home", "proto0", ".py", "seed", "gamma", "fixture", "line "):
                assert leak not in low, (b, text)
        assert g.state["spent"] == 1
    finally:
        httpd.shutdown()


def test_failed_save_never_leaves_uncharged_rows(tmp_path, monkeypatch):
    import os

    import proto0.game as gm

    g = new(tmp_path)
    g.observe([1.0, 2.0])
    real, calls = os.replace, {"n": 0}

    def flaky(src, dst):
        calls["n"] += 1
        if calls["n"] == 2:  # state committed, log replacement fails
            raise OSError("disk")
        return real(src, dst)

    monkeypatch.setattr(gm.os, "replace", flaky)
    with pytest.raises(HarnessError):
        g.observe([3.0])
    monkeypatch.setattr(gm.os, "replace", real)
    g2 = Game.load(tmp_path / "g", world=W)
    assert g2.state["spent"] == 3  # the charge stands
    assert all(r["time"] < 2.5 for r in g2.rows)  # and no uncharged rows are on disk
    s = g2.observe([3.0])  # the repeat is free and restores the rows exactly once
    assert s["cost"] == 0 and s["rows"] > 0 and g2.state["spent"] == 3
    again = g2.observe([3.0])
    assert again["rows"] == 0
    times = [r["time"] for r in g2.rows if r["time"] == 3.0]
    assert len(times) == len({r["object"] for r in g2.rows if r["time"] == 3.0})
