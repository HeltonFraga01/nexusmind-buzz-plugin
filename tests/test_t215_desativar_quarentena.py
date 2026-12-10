#!/usr/bin/env python3
"""Testes T215: 'Desativar modelos com erro' vira quarentena com prazo, nao desativacao permanente.

Cobre:
1. Endpoint HTTP POST /quarantine (e /v1/quarantine) + GET /quarantine + GET /health.
2. Persistencia em router-quarantine.json sobrevivendo a restart (novo RouterState).
3. Soltar individualmente via POST /quarantine/release e DELETE /quarantine/<model>.
4. Liberacao automatica pelo loop de auto-reavaliacao (run_auto_reeval_cycle) quando o modelo volta.
5. Re-quarentena com backoff progressivo quando o modelo continua falhando.
6. CLI --quarantine-models e --release-quarantine (online e fallback offline em disco).
"""
from __future__ import annotations

import contextlib
import email.message
import io
import json
import os
import sys
import tempfile
import time
import unittest
import urllib.parse
from pathlib import Path
from unittest import mock

SCRIPTS_DIR = Path(__file__).resolve().parent.parent / "scripts"
if str(SCRIPTS_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPTS_DIR))

import local_router as lr  # type: ignore


def _dispatch_handler(
    state: lr.RouterState,
    method: str,
    path: str,
    payload: dict | None = None,
) -> tuple[int, dict]:
    """Invoca o handler HTTP do local_router em memoria (sem socket.bind)."""
    handler_cls = lr.make_handler(state)
    h = object.__new__(handler_cls)
    body_bytes = json.dumps(payload).encode("utf-8") if payload is not None else b""
    h.path = path
    h.command = method.upper()
    h.request_version = "HTTP/1.1"
    h.headers = email.message.Message()
    h.headers["Content-Length"] = str(len(body_bytes))
    if payload is not None:
        h.headers["Content-Type"] = "application/json"
    h.rfile = io.BytesIO(body_bytes)
    h.wfile = io.BytesIO()
    h.client_address = ("localhost", 0)
    captured: dict = {"status": 0}

    def _send_response(code: int, message: str | None = None) -> None:
        captured["status"] = int(code)

    def _send_header(key: str, value: str) -> None:
        pass

    def _end_headers() -> None:
        pass

    h.send_response = _send_response
    h.send_header = _send_header
    h.end_headers = _end_headers
    h.log_message = lambda *args, **kwargs: None

    fn = getattr(h, f"do_{method.upper()}")
    fn()
    raw = h.wfile.getvalue().decode("utf-8", errors="replace")
    try:
        parsed = json.loads(raw)
    except Exception:
        parsed = {"raw": raw}
    return captured["status"], parsed


def _seed_buzz_dir(tmp: Path) -> Path:
    scratch = tmp / ".scratch"
    scratch.mkdir(parents=True, exist_ok=True)
    cp = {
        "updatedAt": "2026-12-09T00:00:00+00:00",
        "models": [
            {
                "model": "model-flaky-a",
                "provider": "nexusmind_openai",
                "online": True,
                "evalApproved": True,
                "evalScore": 90,
                "tierScores": {"code": 90, "fast": 85},
                "policyState": "auto",
            },
            {
                "model": "model-dead-404",
                "provider": "nexusmind_antigravity",
                "online": True,
                "evalApproved": True,
                "evalScore": 85,
                "tierScores": {"code": 85, "fast": 80},
                "policyState": "auto",
            },
            {
                "model": "model-healthy-b",
                "provider": "nexusmind_openai",
                "online": True,
                "evalApproved": True,
                "evalScore": 80,
                "tierScores": {"code": 80, "fast": 80},
                "policyState": "auto",
            },
        ],
        "tierFallbackGroups": {
            "group/code": [
                {"model": "model-flaky-a", "provider": "nexusmind_openai", "score": 90},
                {"model": "model-dead-404", "provider": "nexusmind_antigravity", "score": 85},
                {"model": "model-healthy-b", "provider": "nexusmind_openai", "score": 80},
            ]
        },
    }
    (scratch / "model-control-plane.json").write_text(json.dumps(cp, indent=2), encoding="utf-8")
    return tmp


class TestT215QuarantineEndpointAndLifecycle(unittest.TestCase):
    def setUp(self) -> None:
        self._td = tempfile.TemporaryDirectory()
        self.buzz_dir = _seed_buzz_dir(Path(self._td.name))
        self.state = lr.RouterState(buzz_dir=self.buzz_dir, upstream_base="http://localhost:9")

    def tearDown(self) -> None:
        self._td.cleanup()

    def test_post_quarantine_persists_and_survives_restart(self) -> None:
        status, body = _dispatch_handler(
            self.state,
            "POST",
            "/quarantine",
            payload={
                "models": [
                    {
                        "model": "model-flaky-a",
                        "provider": "nexusmind_openai",
                        "reason": "HTTP 503 upstream_error",
                        "httpStatus": 503,
                    },
                    {
                        "model": "model-dead-404",
                        "provider": "nexusmind_antigravity",
                        "reason": "HTTP 404 model not found",
                        "httpStatus": 404,
                    },
                ],
                "reason": "manual_error_quarantine",
            },
        )
        self.assertEqual(status, 200)
        self.assertTrue(body.get("ok"))
        self.assertEqual(body.get("count"), 2)

        by_model = {item["model"]: item for item in body["quarantined"]}
        self.assertAlmostEqual(by_model["model-flaky-a"]["ttl_sec"], 900.0, delta=5.0)
        self.assertAlmostEqual(by_model["model-dead-404"]["ttl_sec"], 21600.0, delta=5.0)

        q_status, q_body = _dispatch_handler(self.state, "GET", "/quarantine")
        self.assertEqual(q_status, 200)
        self.assertIn("model-flaky-a", q_body["quarantined_models"])
        self.assertIn("model-dead-404", q_body["quarantined_models"])
        self.assertGreater(q_body["quarantined_models"]["model-flaky-a"]["remaining_sec"], 0)

        h_status, h_body = _dispatch_handler(self.state, "GET", "/health")
        self.assertEqual(h_status, 200)
        self.assertIn("model-flaky-a", h_body["quarantined_models"])

        q_file = self.buzz_dir / ".scratch" / "router-quarantine.json"
        self.assertTrue(q_file.exists())
        disk_data = json.loads(q_file.read_text(encoding="utf-8"))
        disk_models = disk_data.get("models", disk_data)
        self.assertIn("model-flaky-a", disk_models)
        self.assertIn("model-dead-404", disk_models)
        self.assertFalse((self.buzz_dir / ".scratch" / "nexusmind-routing-policy.json").exists())

        # Simula restart criando novo RouterState no mesmo buzz_dir
        restarted = lr.RouterState(buzz_dir=self.buzz_dir, upstream_base="http://localhost:9")
        self.assertTrue(restarted.is_circuit_open("model-flaky-a"))
        self.assertTrue(restarted.is_circuit_open("model-dead-404"))
        self.assertFalse(restarted.is_circuit_open("model-healthy-b"))
        restarted_q = restarted.get_quarantined_models()
        self.assertIn("model-flaky-a", restarted_q)
        self.assertIn("model-dead-404", restarted_q)

        cands = restarted.resolve_candidates("tier/code")
        self.assertTrue(len(cands) >= 1)
        self.assertEqual(cands[0]["model"], "model-healthy-b")

    def test_release_individual_via_post_and_delete(self) -> None:
        _dispatch_handler(
            self.state,
            "POST",
            "/v1/quarantine",
            payload={"models": ["model-flaky-a", "vendor/model-slash"]},
        )
        self.assertTrue(self.state.is_circuit_open("model-flaky-a"))
        self.assertTrue(self.state.is_circuit_open("vendor/model-slash"))

        r_status, r_body = _dispatch_handler(
            self.state,
            "POST",
            "/quarantine/release",
            payload={"model": "model-flaky-a"},
        )
        self.assertEqual(r_status, 200)
        self.assertTrue(r_body.get("ok"))
        self.assertTrue(r_body.get("released"))
        self.assertFalse(self.state.is_circuit_open("model-flaky-a"))
        self.assertNotIn("model-flaky-a", r_body.get("quarantined_models", {}))
        self.assertTrue(self.state.is_circuit_open("vendor/model-slash"))
        self.assertIn("vendor/model-slash", r_body.get("quarantined_models", {}))

        encoded = urllib.parse.quote("vendor/model-slash", safe="")
        d_status, d_body = _dispatch_handler(self.state, "DELETE", f"/quarantine/{encoded}")
        self.assertEqual(d_status, 200)
        self.assertTrue(d_body.get("ok"))
        self.assertTrue(d_body.get("released"))
        self.assertFalse(self.state.is_circuit_open("vendor/model-slash"))
        self.assertEqual(d_body.get("quarantined_models"), {})

    def test_auto_reeval_releases_recovered_model_and_keeps_failing_model(self) -> None:
        _dispatch_handler(
            self.state,
            "POST",
            "/quarantine",
            payload={
                "models": [
                    {"model": "model-flaky-a", "provider": "nexusmind_openai", "reason": "HTTP 503", "ttlSec": 60},
                    {"model": "model-dead-404", "provider": "nexusmind_antigravity", "reason": "HTTP 404", "httpStatus": 404, "ttlSec": 60},
                ]
            },
        )
        self.assertTrue(self.state.is_circuit_open("model-flaky-a"))
        self.assertTrue(self.state.is_circuit_open("model-dead-404"))

        future_now = time.time() + 120.0

        def fake_qualify(mid: str, prov: str, buzz_dir=None, upstream_base=None):
            if mid == "model-flaky-a":
                return {
                    "ok": True,
                    "evalApproved": True,
                    "evalScore": 92,
                    "tierScores": {"code": 92, "fast": 88},
                    "policyState": "auto",
                }
            return {"ok": False, "evalApproved": False, "error": "HTTP 404 still dead"}

        def fake_discover(**kwargs):
            return {"ok": True}

        cycle = self.state.run_auto_reeval_cycle(
            now_ts=future_now,
            qualify_fn=fake_qualify,
            discover_fn=fake_discover,
            stale_cp_sec=99999999.0,
        )
        self.assertTrue(cycle.get("ok"))
        self.assertEqual(cycle.get("reevaluated"), 2)
        self.assertEqual(cycle.get("promoted"), 1)
        self.assertEqual(cycle.get("re_quarantined"), 1)

        self.assertFalse(self.state.is_circuit_open("model-flaky-a"))
        self.assertTrue(self.state.is_circuit_open("model-dead-404"))
        q_after = self.state.get_quarantined_models()
        self.assertNotIn("model-flaky-a", q_after)
        self.assertIn("model-dead-404", q_after)

    def test_post_quarantine_validation_errors(self) -> None:
        st1, body1 = _dispatch_handler(self.state, "POST", "/quarantine", payload={})
        self.assertEqual(st1, 400)
        self.assertFalse(body1.get("ok"))

        st2, body2 = _dispatch_handler(self.state, "POST", "/quarantine/release", payload={})
        self.assertEqual(st2, 400)
        self.assertFalse(body2.get("ok"))

    def test_cli_quarantine_and_release_flags_online_and_offline(self) -> None:
        def fake_local_http_call(host: str, port: int, path: str, method: str = "GET", payload: dict | None = None, timeout: float = 5.0):
            status, body = _dispatch_handler(self.state, method, path, payload)
            return {"ok": 200 <= status < 300, "status": status, "body": body}

        buf_q = io.StringIO()
        argv_q = [
            "local_router.py",
            "--quarantine-models",
            json.dumps({"models": [{"model": "model-flaky-a", "reason": "HTTP 502"}], "reason": "ui_error_btn"}),
        ]
        with mock.patch.dict(os.environ, {"ORGFY_BUZZ_DIR": str(self.buzz_dir)}), mock.patch.object(
            lr, "_local_http_call", side_effect=fake_local_http_call
        ):
            with mock.patch.object(sys, "argv", argv_q), contextlib.redirect_stdout(buf_q):
                rc_q = lr.main()
        self.assertEqual(rc_q, 0)
        out_q = json.loads(buf_q.getvalue())
        self.assertTrue(out_q.get("ok"))
        self.assertIn("model-flaky-a", out_q["body"]["quarantined_models"])

        buf_r = io.StringIO()
        argv_r = [
            "local_router.py",
            "--release-quarantine",
            "model-flaky-a",
        ]
        with mock.patch.dict(os.environ, {"ORGFY_BUZZ_DIR": str(self.buzz_dir)}), mock.patch.object(
            lr, "_local_http_call", side_effect=fake_local_http_call
        ):
            with mock.patch.object(sys, "argv", argv_r), contextlib.redirect_stdout(buf_r):
                rc_r = lr.main()
        self.assertEqual(rc_r, 0)
        out_r = json.loads(buf_r.getvalue())
        self.assertTrue(out_r.get("ok"))
        self.assertTrue(out_r["body"].get("released"))
        self.assertNotIn("model-flaky-a", out_r["body"]["quarantined_models"])

        # Fallback offline quando o servidor local nao esta de pe (status == 0)
        buf_off = io.StringIO()
        with mock.patch.dict(os.environ, {"ORGFY_BUZZ_DIR": str(self.buzz_dir)}), mock.patch.object(
            lr, "_local_http_call", return_value={"ok": False, "status": 0, "error": "connection refused"}
        ):
            with mock.patch.object(sys, "argv", argv_q), contextlib.redirect_stdout(buf_off):
                rc_off = lr.main()
        self.assertEqual(rc_off, 0)
        out_off = json.loads(buf_off.getvalue())
        self.assertTrue(out_off.get("ok"))
        self.assertTrue(out_off.get("offline_fallback"))
        self.assertIn("model-flaky-a", out_off["body"]["quarantined_models"])


if __name__ == "__main__":
    unittest.main()
