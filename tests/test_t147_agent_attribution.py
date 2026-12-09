"""Testes herméticos T147 — Atribuição de custo por agente via session_id no Roteador Local e agregador usage_by_agent."""
from __future__ import annotations

import email.parser
import io
import json
import sys
import tempfile
import threading
import time
import unittest
import urllib.parse
import urllib.request
from contextlib import redirect_stdout
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from typing import Any
from unittest import mock

SCRIPTS_DIR = Path(__file__).resolve().parents[1] / "scripts"
if str(SCRIPTS_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPTS_DIR))

import local_router as lr  # noqa: E402
import usage_by_agent as uba  # noqa: E402


def _wait_telemetry_lines(path: Path, expected: int, timeout_s: float = 5.0) -> list[str]:
    """O roteador grava a telemetria depois de responder (a duração inclui o envio).

    O teste espera a linha aparecer, com prazo, em vez de ler o arquivo logo após a resposta.
    """
    deadline = time.monotonic() + timeout_s
    lines: list[str] = []
    while time.monotonic() < deadline:
        if path.exists():
            lines = path.read_text(encoding="utf-8").splitlines()
            if len(lines) >= expected:
                return lines
        time.sleep(0.02)
    return lines


def _loopback_bind_allowed() -> bool:
    import socket

    s = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
    try:
        s.bind(("127.0.0.1", 0))
        return True
    except PermissionError:
        return False
    finally:
        s.close()


_CAN_BIND_LOOPBACK = _loopback_bind_allowed()


class _FakeHTTPResponse:
    """Resposta compatível com urllib.request.urlopen para fallback in-process em sandboxes sem socket.bind."""

    def __init__(self, status: int, body_bytes: bytes, headers: dict[str, str] | None = None) -> None:
        self.status = status
        self._buf = io.BytesIO(body_bytes)
        raw_headers = headers or {"Content-Type": "application/json"}
        msg = email.parser.Parser().parsestr(
            "".join(f"{k}: {v}\r\n" for k, v in raw_headers.items())
        )
        self.headers = msg

    def read(self, n: int = -1) -> bytes:
        return self._buf.read(n)

    def readline(self) -> bytes:
        return self._buf.readline()

    def close(self) -> None:
        self._buf.close()

    def __enter__(self) -> "_FakeHTTPResponse":
        return self

    def __exit__(self, *args: Any) -> None:
        self.close()


class _FakeUpstreamServer:
    """Servidor HTTP fake em porta efêmera (ou fallback in-process em sandbox sem bind) que captura headers, path e body."""

    def __init__(self) -> None:
        self.received: list[dict[str, Any]] = []
        self._server: ThreadingHTTPServer | None = None
        self._thread: threading.Thread | None = None
        parent = self

        if _CAN_BIND_LOOPBACK:

            class Handler(BaseHTTPRequestHandler):
                protocol_version = "HTTP/1.1"

                def log_message(self, format: str, *args: Any) -> None:
                    return

                def do_POST(self) -> None:
                    length = int(self.headers.get("Content-Length") or 0)
                    raw = self.rfile.read(length) if length > 0 else b"{}"
                    parsed = json.loads(raw.decode("utf-8"))
                    parent.received.append(
                        {
                            "path": self.path,
                            "headers": {k.lower(): v for k, v in self.headers.items()},
                            "body": parsed,
                        }
                    )
                    resp_payload = parent._build_response_payload(parsed)
                    body = json.dumps(resp_payload).encode("utf-8")
                    self.send_response(200)
                    self.send_header("Content-Type", "application/json")
                    self.send_header("Content-Length", str(len(body)))
                    self.end_headers()
                    self.wfile.write(body)

            self._server = ThreadingHTTPServer(("127.0.0.1", 0), Handler)
            self.port = self._server.server_address[1]
            self.base_url = f"http://127.0.0.1:{self.port}"
            self._thread = threading.Thread(target=self._server.serve_forever, daemon=True)
            self._thread.start()
        else:
            self.port = 0
            self.base_url = "http://fake-upstream.local"

    @staticmethod
    def _build_response_payload(parsed: dict[str, Any]) -> dict[str, Any]:
        return {
            "id": "chatcmpl-t147",
            "object": "chat.completion",
            "model": parsed.get("model", "mock-model"),
            "choices": [
                {
                    "index": 0,
                    "message": {"role": "assistant", "content": "ok"},
                    "finish_reason": "stop",
                }
            ],
            "usage": {
                "prompt_tokens": 12,
                "completion_tokens": 4,
                "total_tokens": 16,
            },
        }

    def handle_inprocess_urlopen(self, req: urllib.request.Request, *args: Any, **kwargs: Any) -> _FakeHTTPResponse:
        parsed_url = urllib.parse.urlparse(req.full_url)
        raw = req.data or b"{}"
        parsed = json.loads(raw.decode("utf-8"))
        headers_ci = {k.lower(): v for k, v in req.header_items()}
        self.received.append(
            {
                "path": parsed_url.path,
                "headers": headers_ci,
                "body": parsed,
            }
        )
        body = json.dumps(self._build_response_payload(parsed)).encode("utf-8")
        return _FakeHTTPResponse(200, body, {"Content-Type": "application/json"})

    def close(self) -> None:
        if self._server is not None:
            self._server.shutdown()
            self._server.server_close()


class _FakeUsageApiServer:
    """Servidor HTTP fake que implementa GET /api/v1/usage paginado no formato do Sub2API."""

    def __init__(self, items: list[dict[str, Any]], expected_token: str = "tok-t147") -> None:
        self.items = items
        self.expected_token = expected_token
        self.calls: list[dict[str, Any]] = []
        self._server: ThreadingHTTPServer | None = None
        self._thread: threading.Thread | None = None
        parent = self

        if _CAN_BIND_LOOPBACK:

            class Handler(BaseHTTPRequestHandler):
                protocol_version = "HTTP/1.1"

                def log_message(self, format: str, *args: Any) -> None:
                    return

                def do_GET(self) -> None:
                    status, body = parent._dispatch_get(self.path, self.headers.get("Authorization") or "")
                    self.send_response(status)
                    self.send_header("Content-Type", "application/json")
                    self.send_header("Content-Length", str(len(body)))
                    self.end_headers()
                    self.wfile.write(body)

            self._server = ThreadingHTTPServer(("127.0.0.1", 0), Handler)
            self.port = self._server.server_address[1]
            self.base_url = f"http://127.0.0.1:{self.port}"
            self._thread = threading.Thread(target=self._server.serve_forever, daemon=True)
            self._thread.start()
        else:
            self.port = 0
            self.base_url = "http://fake-usage-api.local"

    def _dispatch_get(self, raw_path: str, auth: str) -> tuple[int, bytes]:
        parsed = urllib.parse.urlparse(raw_path)
        qs = urllib.parse.parse_qs(parsed.query)
        self.calls.append({"path": parsed.path, "query": qs, "auth": auth})
        if auth != f"Bearer {self.expected_token}":
            return 401, json.dumps({"code": 401, "message": "unauthorized"}).encode("utf-8")

        page = int((qs.get("page") or ["1"])[0])
        page_size = int((qs.get("page_size") or ["20"])[0])
        total = len(self.items)
        pages = max(1, (total + page_size - 1) // page_size)
        start = (page - 1) * page_size
        chunk = self.items[start : start + page_size]
        envelope = {
            "code": 0,
            "message": "success",
            "data": {
                "items": chunk,
                "total": total,
                "page": page,
                "page_size": page_size,
                "pages": pages,
            },
        }
        return 200, json.dumps(envelope).encode("utf-8")

    def handle_inprocess_urlopen(self, req: urllib.request.Request, *args: Any, **kwargs: Any) -> _FakeHTTPResponse:
        parsed_url = urllib.parse.urlparse(req.full_url)
        raw_path = parsed_url.path + (f"?{parsed_url.query}" if parsed_url.query else "")
        headers_ci = {k.lower(): v for k, v in req.header_items()}
        status, body = self._dispatch_get(raw_path, headers_ci.get("authorization") or "")
        return _FakeHTTPResponse(status, body, {"Content-Type": "application/json"})

    def close(self) -> None:
        if self._server is not None:
            self._server.shutdown()
            self._server.server_close()


class _RouterHarness:
    """Encapsula chamada ao local_router via HTTP real em loopback ou execução direta do Handler em sandbox sem bind."""

    def __init__(
        self,
        tmp_dir: Path,
        upstream: _FakeUpstreamServer,
        control_plane_extra: dict[str, Any] | None = None,
    ) -> None:
        buzz_dir = tmp_dir / ".buzz"
        scratch = buzz_dir / ".scratch"
        pi_dir = buzz_dir / ".pi"
        scratch.mkdir(parents=True, exist_ok=True)
        pi_dir.mkdir(parents=True, exist_ok=True)

        (pi_dir / "auth.json").write_text(
            json.dumps(
                {
                    "nexusmind_openai": {"type": "api_key", "key": "sk-test-openai"},
                    "nexusmind_anthropic": {"type": "api_key", "key": "sk-test-anthropic"},
                    "nexusmind_antigravity": {"type": "api_key", "key": "sk-test-antigravity"},
                    "nexusmind_grok": {"type": "api_key", "key": "sk-test-grok"},
                }
            ),
            encoding="utf-8",
        )

        cp: dict[str, Any] = {
            "tierFallbackGroups": {
                "group/code": [{"model": "mock-coder", "provider": "nexusmind_openai"}],
                "group/vip-iris": [{"model": "mock-iris", "provider": "nexusmind_openai"}],
            }
        }
        if control_plane_extra:
            cp.update(control_plane_extra)
        (scratch / "model-control-plane.json").write_text(json.dumps(cp), encoding="utf-8")

        self.upstream = upstream
        self.state = lr.RouterState(buzz_dir=buzz_dir, upstream_base=upstream.base_url)
        self._server: ThreadingHTTPServer | None = None
        self.port = 0

        if _CAN_BIND_LOOPBACK:
            self._server = lr.create_server(host="127.0.0.1", port=0, state=self.state)
            self.port = self._server.server_address[1]
            self._thread = threading.Thread(target=self._server.serve_forever, daemon=True)
            self._thread.start()

    def post(
        self,
        path: str,
        payload: dict[str, Any],
        headers: dict[str, str] | None = None,
    ) -> tuple[int, dict[str, str], dict[str, Any]]:
        if self._server is not None:
            req_headers = {"Content-Type": "application/json"}
            if headers:
                req_headers.update(headers)
            req = urllib.request.Request(
                f"http://127.0.0.1:{self.port}{path}",
                data=json.dumps(payload).encode("utf-8"),
                headers=req_headers,
                method="POST",
            )
            with urllib.request.urlopen(req, timeout=5.0) as resp:
                resp_headers = {k.lower(): v for k, v in resp.headers.items()}
                body = json.loads(resp.read().decode("utf-8"))
                return int(resp.status), resp_headers, body

        # Fallback in-process executando o mesmo LocalRouterHandler.do_POST real
        handler_cls = lr.make_handler(self.state)
        body_bytes = json.dumps(payload).encode("utf-8")
        req_headers = {"Content-Type": "application/json", "Content-Length": str(len(body_bytes))}
        if headers:
            req_headers.update(headers)

        h = handler_cls.__new__(handler_cls)
        h.path = path
        h.command = "POST"
        h.request_version = "HTTP/1.1"
        h.headers = email.parser.Parser().parsestr(
            "".join(f"{k}: {v}\r\n" for k, v in req_headers.items())
        )
        h.rfile = io.BytesIO(body_bytes)
        h.wfile = io.BytesIO()
        h.close_connection = False
        h._headers_buffer = []

        captured_status = {"code": 0}
        captured_headers: dict[str, str] = {}

        def _send_response(code: int, message: str | None = None) -> None:
            captured_status["code"] = int(code)

        def _send_header(keyword: str, value: str) -> None:
            captured_headers[keyword.lower()] = str(value)

        def _end_headers() -> None:
            return

        h.send_response = _send_response  # type: ignore[method-assign]
        h.send_header = _send_header  # type: ignore[method-assign]
        h.end_headers = _end_headers  # type: ignore[method-assign]

        with mock.patch.object(lr.urllib.request, "urlopen", side_effect=self.upstream.handle_inprocess_urlopen):
            h.do_POST()

        raw_out = h.wfile.getvalue().decode("utf-8")
        return captured_status["code"], captured_headers, json.loads(raw_out)

    def close(self) -> None:
        if self._server is not None:
            self._server.shutdown()
            self._server.server_close()


class TestT147LocalRouterSessionAttribution(unittest.TestCase):
    def setUp(self) -> None:
        self._tmp = tempfile.TemporaryDirectory()
        self.tmp_path = Path(self._tmp.name)
        self.upstream = _FakeUpstreamServer()

    def tearDown(self) -> None:
        self.upstream.close()
        self._tmp.cleanup()

    def test_t147_router_forwards_session_id_from_agent_header(self) -> None:
        harness = _RouterHarness(self.tmp_path, self.upstream)
        try:
            status, resp_headers, _ = harness.post(
                "/v1/chat/completions",
                {"model": "tier/code", "messages": [{"role": "user", "content": "oi"}]},
                headers={"X-Buzz-Agent": "OrgFy Teo"},
            )
            self.assertEqual(status, 200)
            self.assertEqual(resp_headers.get("x-nexusmind-agent"), "orgfy-teo")
            self.assertEqual(len(self.upstream.received), 1)
            up_headers = self.upstream.received[0]["headers"]
            self.assertEqual(up_headers.get("session_id"), "buzz-agent:orgfy-teo")

            telemetry_lines = _wait_telemetry_lines(harness.state.telemetry_path, 1)
            self.assertEqual(len(telemetry_lines), 1)
            ev = json.loads(telemetry_lines[0])
            self.assertEqual(ev["agent_slug"], "orgfy-teo")
            self.assertEqual(ev["session_id"], "buzz-agent:orgfy-teo")
        finally:
            harness.close()

    def test_t147_router_forwards_session_id_from_path_and_api_key(self) -> None:
        harness = _RouterHarness(self.tmp_path, self.upstream)
        try:
            # 1. Via path prefix /agents/<slug>/v1/chat/completions
            status1, _, _ = harness.post(
                "/agents/OrgFy_Bento/v1/chat/completions",
                {"model": "tier/code", "messages": [{"role": "user", "content": "oi"}]},
            )
            self.assertEqual(status1, 200)
            self.assertEqual(self.upstream.received[0]["path"], "/v1/chat/completions")
            self.assertEqual(self.upstream.received[0]["headers"].get("session_id"), "buzz-agent:orgfy_bento")

            # 2. Via API key suffix local-router-key:<slug>
            status2, _, _ = harness.post(
                "/v1/chat/completions",
                {"model": "tier/code", "messages": [{"role": "user", "content": "oi"}]},
                headers={"Authorization": "Bearer local-router-key:orgfy-val"},
            )
            self.assertEqual(status2, 200)
            self.assertEqual(self.upstream.received[1]["headers"].get("session_id"), "buzz-agent:orgfy-val")

            # 3. Via VIP exclusive tier (tier/vip-iris) without explicit header
            status3, _, _ = harness.post(
                "/v1/chat/completions",
                {"model": "tier/vip-iris", "messages": [{"role": "user", "content": "oi"}]},
            )
            self.assertEqual(status3, 200)
            self.assertEqual(self.upstream.received[2]["headers"].get("session_id"), "buzz-agent:vip-iris")
        finally:
            harness.close()

    def test_t147_router_prefixes_existing_client_session_id_without_breaking_it(self) -> None:
        harness = _RouterHarness(self.tmp_path, self.upstream)
        try:
            # Cliente já envia session_id -> prefixa para preservar sticky routing e prompt cache por conversa
            status1, _, _ = harness.post(
                "/v1/chat/completions",
                {"model": "tier/code", "messages": [{"role": "user", "content": "oi"}]},
                headers={"X-Buzz-Agent": "orgfy-teo", "session_id": "conv-abc-123"},
            )
            self.assertEqual(status1, 200)
            self.assertEqual(
                self.upstream.received[0]["headers"].get("session_id"),
                "buzz-agent:orgfy-teo:conv-abc-123",
            )

            # Cliente já envia session_id com prefixo buzz-agent: -> não duplica prefixo
            status2, _, _ = harness.post(
                "/v1/chat/completions",
                {"model": "tier/code", "messages": [{"role": "user", "content": "oi"}]},
                headers={"X-Buzz-Agent": "orgfy-teo", "X-Session-Id": "buzz-agent:orgfy-teo:conv-xyz"},
            )
            self.assertEqual(status2, 200)
            self.assertEqual(
                self.upstream.received[1]["headers"].get("session_id"),
                "buzz-agent:orgfy-teo:conv-xyz",
            )
        finally:
            harness.close()

    def test_t147_router_sanitizes_and_caps_session_id_to_255_chars(self) -> None:
        long_a = "sess-" + ("a" * 300) + "-1"
        long_b = "sess-" + ("a" * 300) + "-2"
        res_a = lr.build_attributed_session_id("OrgFy / Teo\x00\x1f!!", f"\x07{long_a}\x7f")
        res_b = lr.build_attributed_session_id("OrgFy / Teo", long_b)

        self.assertTrue(res_a.startswith("buzz-agent:orgfy-teo:"))
        self.assertLessEqual(len(res_a), 255)
        self.assertLessEqual(len(res_b), 255)
        self.assertNotEqual(res_a, res_b)
        self.assertTrue(all(ord(ch) >= 0x20 and ord(ch) != 0x7F for ch in res_a))

        harness = _RouterHarness(self.tmp_path, self.upstream)
        try:
            status, _, _ = harness.post(
                "/v1/chat/completions",
                {"model": "tier/code", "messages": [{"role": "user", "content": "oi"}]},
                headers={"X-Buzz-Agent": "OrgFy Teo!!!", "session_id": long_a},
            )
            self.assertEqual(status, 200)
            forwarded = self.upstream.received[0]["headers"].get("session_id") or ""
            self.assertTrue(forwarded.startswith("buzz-agent:orgfy-teo:"))
            self.assertLessEqual(len(forwarded), 255)
        finally:
            harness.close()

    def test_t147_router_respects_attribution_session_header_flag_off(self) -> None:
        harness = _RouterHarness(
            self.tmp_path,
            self.upstream,
            control_plane_extra={"attribution": {"session_header": False}},
        )
        try:
            self.assertFalse(harness.state.is_session_header_attribution_enabled())

            # Sem session_id do cliente -> não envia header session_id
            status1, resp_headers1, _ = harness.post(
                "/v1/chat/completions",
                {"model": "tier/code", "messages": [{"role": "user", "content": "oi"}]},
                headers={"X-Buzz-Agent": "orgfy-teo"},
            )
            self.assertEqual(status1, 200)
            self.assertIsNone(resp_headers1.get("x-nexusmind-agent"))
            self.assertNotIn("session_id", self.upstream.received[0]["headers"])

            # Com session_id do cliente -> preserva bruto sem prefixar buzz-agent:
            status2, _, _ = harness.post(
                "/v1/chat/completions",
                {"model": "tier/code", "messages": [{"role": "user", "content": "oi"}]},
                headers={"X-Buzz-Agent": "orgfy-teo", "session_id": "raw-client-sess"},
            )
            self.assertEqual(status2, 200)
            self.assertEqual(self.upstream.received[1]["headers"].get("session_id"), "raw-client-sess")
        finally:
            harness.close()

    def test_t147_router_does_not_invent_agent_when_unidentifiable(self) -> None:
        harness = _RouterHarness(self.tmp_path, self.upstream)
        try:
            status, resp_headers, _ = harness.post(
                "/v1/chat/completions",
                {"model": "tier/code", "messages": [{"role": "user", "content": "oi"}]},
            )
            self.assertEqual(status, 200)
            self.assertIsNone(resp_headers.get("x-nexusmind-agent"))
            self.assertNotIn("session_id", self.upstream.received[0]["headers"])
        finally:
            harness.close()


SAMPLE_USAGE_FIXTURE: list[dict[str, Any]] = [
    {
        "id": 1,
        "session_id": "buzz-agent:orgfy-teo:conv-1",
        "input_tokens": 1000,
        "output_tokens": 200,
        "cache_creation_tokens": 100,
        "cache_read_tokens": 400,
        "actual_cost": 0.12,
        "total_cost": 0.15,
        "duration_ms": 1200,
        "first_token_ms": 300,
    },
    {
        "id": 2,
        "session_id": "buzz-agent:orgfy-teo:conv-2",
        "input_tokens": 2000,
        "output_tokens": 500,
        "cache_creation_tokens": 0,
        "cache_read_tokens": 1500,
        "actual_cost": 0.28,
        "total_cost": 0.35,
        "duration_ms": 3000,
        "first_token_ms": 900,
    },
    {
        "id": 3,
        "session_id": "buzz-agent:orgfy-teo",
        "input_tokens": 500,
        "output_tokens": 0,
        "cache_creation_tokens": 0,
        "cache_read_tokens": 0,
        "actual_cost": 0.0,
        "total_cost": 0.0,
        "duration_ms": 5000,
        "first_token_ms": None,
        "status_code": 502,
    },
    {
        "id": 4,
        "session_id": "buzz-agent:vip-iris:sess-99",
        "input_tokens": 4000,
        "output_tokens": 1000,
        "cache_creation_tokens": 500,
        "cache_read_tokens": 2500,
        "actual_cost": 0.85,
        "total_cost": 1.0,
        "duration_ms": 2100,
        "first_token_ms": 450,
    },
    {
        "id": 5,
        "session_id": None,
        "input_tokens": 300,
        "output_tokens": 100,
        "cache_creation_tokens": 0,
        "cache_read_tokens": 0,
        "actual_cost": 0.04,
        "total_cost": 0.05,
        "duration_ms": 800,
        "first_token_ms": 200,
    },
    {
        "id": 6,
        "session_id": "external-client-session-xyz",
        "input_tokens": 700,
        "output_tokens": 200,
        "cache_creation_tokens": 50,
        "cache_read_tokens": 50,
        "actual_cost": 0.06,
        "total_cost": 0.08,
        "duration_ms": 1600,
        "first_token_ms": 400,
        "is_error": True,
    },
]


class TestT147UsageByAgentAggregator(unittest.TestCase):
    def test_t147_usage_by_agent_aggregation_and_unattributed_bucket(self) -> None:
        report = uba.aggregate_usage_by_agent(SAMPLE_USAGE_FIXTURE)
        by_agent = {a["agent"]: a for a in report["agents"]}

        self.assertEqual([a["agent"] for a in report["agents"]], ["vip-iris", "orgfy-teo", "não atribuído"])

        teo = by_agent["orgfy-teo"]
        self.assertEqual(teo["requests"], 3)
        self.assertEqual(teo["error_count"], 1)
        self.assertAlmostEqual(teo["error_rate"], 0.333333, places=6)
        self.assertEqual(teo["tokens"]["input"], 3500)
        self.assertEqual(teo["tokens"]["output"], 700)
        self.assertEqual(teo["tokens"]["cache_creation"], 100)
        self.assertEqual(teo["tokens"]["cache_read"], 1900)
        self.assertEqual(teo["tokens"]["cache"], 2000)
        self.assertEqual(teo["tokens"]["total"], 6200)
        self.assertAlmostEqual(teo["actual_cost"], 0.4, places=6)
        self.assertAlmostEqual(teo["total_cost"], 0.5, places=6)
        self.assertEqual(teo["duration_ms"], {"p50": 3000, "p95": 5000})
        self.assertEqual(teo["first_token_ms"], {"p50": 300, "p95": 900})

        unattr = by_agent["não atribuído"]
        self.assertEqual(unattr["requests"], 2)
        self.assertEqual(unattr["error_count"], 1)
        self.assertAlmostEqual(unattr["error_rate"], 0.5, places=6)
        self.assertAlmostEqual(unattr["actual_cost"], 0.1, places=6)
        self.assertEqual(unattr["tokens"]["cache"], 100)

        totals = report["totals"]
        self.assertEqual(totals["requests"], 6)
        self.assertEqual(totals["attributed_requests"], 4)
        self.assertEqual(totals["unattributed_requests"], 2)
        self.assertEqual(totals["error_count"], 2)
        self.assertAlmostEqual(totals["actual_cost"], 1.35, places=6)
        self.assertAlmostEqual(totals["total_cost"], 1.63, places=6)

    def test_t147_usage_by_agent_paginated_http_fetch_and_cli(self) -> None:
        api = _FakeUsageApiServer(SAMPLE_USAGE_FIXTURE, expected_token="tok-t147")
        try:
            buf = io.StringIO()
            if _CAN_BIND_LOOPBACK:
                with redirect_stdout(buf):
                    rc = uba.main(
                        [
                            "--base-url",
                            api.base_url,
                            "--token",
                            "tok-t147",
                            "--page-size",
                            "2",
                        ]
                    )
            else:
                with (
                    mock.patch.object(uba.urllib.request, "urlopen", side_effect=api.handle_inprocess_urlopen),
                    redirect_stdout(buf),
                ):
                    rc = uba.main(
                        [
                            "--base-url",
                            api.base_url,
                            "--token",
                            "tok-t147",
                            "--page-size",
                            "2",
                        ]
                    )
            self.assertEqual(rc, 0)
            self.assertEqual(len(api.calls), 3)
            self.assertEqual([c["query"]["page"][0] for c in api.calls], ["1", "2", "3"])

            out = json.loads(buf.getvalue())
            self.assertEqual(out["totals"]["requests"], 6)
            self.assertEqual(len(out["agents"]), 3)
        finally:
            api.close()

    def test_t147_usage_by_agent_cli_offline_input_fixture(self) -> None:
        with tempfile.TemporaryDirectory() as td:
            fx = Path(td) / "usage.json"
            fx.write_text(json.dumps({"data": {"items": SAMPLE_USAGE_FIXTURE}}), encoding="utf-8")
            buf = io.StringIO()
            with redirect_stdout(buf):
                rc = uba.main(["--input", str(fx), "--compact"])
            self.assertEqual(rc, 0)
            parsed = json.loads(buf.getvalue())
            self.assertEqual(parsed["totals"]["requests"], 6)
            self.assertEqual(parsed["agents"][0]["agent"], "vip-iris")


if __name__ == "__main__":
    unittest.main()
