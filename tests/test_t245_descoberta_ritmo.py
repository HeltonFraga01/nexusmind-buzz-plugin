"""Testes T245: descoberta de modelos sem rajada que trava conta gratuita.

Cobre:
  (a) grupo gratuito respeita o intervalo conservador (1 req / 4s) e o teto de modelos por rodada,
      enquanto grupos pagos mantem a velocidade atual (sem sleep artificial);
  (b) no 1o HTTP 429 de um grupo, para imediatamente a descoberta desse grupo, marca adiado_ate
      no relatorio/estado e segue normalmente para os outros grupos (e respeita adiado_ate na
      rodada seguinte);
  (c) grupo novo ficticio configurado no nexusmind-groups.json (com free_tier, discovery_rps,
      discovery_max_models) funciona sem mudar codigo e sem lista fixa de grupos.
"""
from __future__ import annotations

import email.message
import io
import json
import os
import sys
import tempfile
import threading
import unittest
import urllib.error
from datetime import datetime, timezone
from pathlib import Path
from typing import Any
from unittest import mock

SCRIPTS_DIR = Path(__file__).resolve().parent.parent / "scripts"
if str(SCRIPTS_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPTS_DIR))

import discover_eval as de  # noqa: E402
import group_registry as gr  # noqa: E402


def _write_json(path: Path, data: dict[str, Any]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(data, indent=2, ensure_ascii=False), encoding="utf-8")


class _FakeClock:
    """Relogio monotonico thread-safe para medir intervalos de ritmo sem lentidao real."""

    def __init__(self, start: float = 1000.0) -> None:
        self._lock = threading.Lock()
        self._now = float(start)
        self.sleeps: list[float] = []

    def now(self) -> float:
        with self._lock:
            return self._now

    def sleep(self, seconds: float) -> None:
        if seconds <= 0:
            return
        with self._lock:
            self.sleeps.append(float(seconds))
            self._now += float(seconds)


class _FakeResponse:
    def __init__(self, payload: dict[str, Any]) -> None:
        self._body = json.dumps(payload).encode("utf-8")

    def read(self) -> bytes:
        return self._body

    def __enter__(self) -> "_FakeResponse":
        return self

    def __exit__(self, exc_type: Any, exc: Any, tb: Any) -> bool:
        return False


class _FakeGateway:
    """Gateway fake sobre urllib.request.urlopen para simular /v1/models e sondas."""

    def __init__(
        self,
        models_by_token: dict[str, list[str]],
        rate_limit_tokens: set[str] | None = None,
        rate_limit_models_tokens: set[str] | None = None,
        retry_after_sec: int | None = None,
        clock: _FakeClock | None = None,
    ) -> None:
        self.models_by_token = models_by_token
        self.rate_limit_tokens = set(rate_limit_tokens or ())
        self.rate_limit_models_tokens = set(rate_limit_models_tokens or ())
        self.retry_after_sec = retry_after_sec
        self.clock = clock
        self.lock = threading.Lock()
        self.requests: list[dict[str, Any]] = []

    def _raise_429(self, url: str, msg: str) -> None:
        hdrs = email.message.Message()
        if self.retry_after_sec is not None:
            hdrs["Retry-After"] = str(self.retry_after_sec)
        body = json.dumps({"error": {"message": msg}}).encode("utf-8")
        raise urllib.error.HTTPError(url, 429, "Too Many Requests", hdrs, io.BytesIO(body))

    def urlopen(self, req: Any, timeout: float = 15, context: Any = None) -> _FakeResponse:
        url = str(req.full_url)
        method = str(req.get_method() or "GET").upper()
        auth_hdr = str(req.get_header("Authorization") or "")
        token = auth_hdr.split(" ", 1)[1].strip() if " " in auth_hdr else auth_hdr.strip()

        body: dict[str, Any] = {}
        if req.data:
            try:
                body = json.loads(req.data.decode("utf-8"))
            except Exception:
                body = {}
        model = str(body.get("model") or "") if method == "POST" else None

        ts = self.clock.now() if self.clock is not None else 0.0
        with self.lock:
            self.requests.append(
                {
                    "method": method,
                    "url": url,
                    "token": token,
                    "model": model,
                    "ts": ts,
                }
            )

        if method == "GET" and url.rstrip("/").endswith("/v1/models"):
            if token in self.rate_limit_models_tokens:
                self._raise_429(url, "rate_limit_exceeded")
            models = self.models_by_token.get(token, [])
            return _FakeResponse({"data": [{"id": m} for m in models]})

        if method == "POST":
            if token in self.rate_limit_tokens:
                self._raise_429(url, "Resource exhausted (quota_dimension: global)")

            messages = body.get("messages") or []
            tools = body.get("tools") or []
            tool_names: list[str] = []
            for t in tools:
                if isinstance(t, dict):
                    fn = t.get("function") if isinstance(t.get("function"), dict) else t
                    if fn.get("name"):
                        tool_names.append(str(fn["name"]))

            if "check_service_health" in tool_names:
                return _FakeResponse(
                    {
                        "choices": [
                            {
                                "message": {
                                    "role": "assistant",
                                    "content": None,
                                    "tool_calls": [
                                        {
                                            "id": "call_health_1",
                                            "type": "function",
                                            "function": {
                                                "name": "check_service_health",
                                                "arguments": json.dumps(
                                                    {"service": "orgfy", "check_mode": "quick"}
                                                ),
                                            },
                                        }
                                    ],
                                }
                            }
                        ]
                    }
                )

            tool_results = [m for m in messages if isinstance(m, dict) and m.get("role") == "tool"]
            if len(tool_results) == 0:
                msg_out: dict[str, Any] = {
                    "role": "assistant",
                    "content": None,
                    "tool_calls": [
                        {
                            "id": "call_step_1",
                            "type": "function",
                            "function": {
                                "name": "get_ticket_info",
                                "arguments": json.dumps({"ticket_id": "TK-42"}),
                            },
                        }
                    ],
                }
            elif len(tool_results) == 1:
                msg_out = {
                    "role": "assistant",
                    "content": None,
                    "tool_calls": [
                        {
                            "id": "call_step_2",
                            "type": "function",
                            "function": {
                                "name": "confirm_ticket_update",
                                "arguments": json.dumps({"ticket_id": "TK-42", "code": "OK-991"}),
                            },
                        }
                    ],
                }
            else:
                msg_out = {
                    "role": "assistant",
                    "content": "Ticket TK-42 atualizado e confirmado com sucesso (OK-991).",
                }
            return _FakeResponse({"choices": [{"message": msg_out}]})

        raise urllib.error.HTTPError(url, 404, "Not Found", email.message.Message(), io.BytesIO(b"{}"))


class TestT245DescobertaRitmo(unittest.TestCase):
    def setUp(self) -> None:
        self._tmp = tempfile.TemporaryDirectory()
        self.root = Path(self._tmp.name)
        self.buzz_dir = self.root / ".buzz"
        self.pi_dir = self.root / ".pi" / "agent"
        self.buzz_dir.mkdir(parents=True, exist_ok=True)
        self.pi_dir.mkdir(parents=True, exist_ok=True)
        self._env_patch = mock.patch.dict(
            os.environ,
            {
                "HOME": str(self.root),
                "ORGFY_BUZZ_DIR": str(self.buzz_dir),
                "PI_CODING_AGENT_DIR": str(self.pi_dir),
                "NEXUSMIND_GROUPS_REGISTRY_PATH": "",
            },
        )
        self._env_patch.start()

    def tearDown(self) -> None:
        self._env_patch.stop()
        self._tmp.cleanup()

    def _write_auth(self, keys: dict[str, str]) -> None:
        _write_json(
            self.buzz_dir / ".pi" / "auth.json",
            {pid: {"type": "api_key", "key": val} for pid, val in keys.items()},
        )

    def test_a_free_tier_respects_4s_interval_and_model_cap_while_paid_stays_fast(self) -> None:
        """(a) Grupo gratuito respeita intervalo de 4s entre requisicoes e limite N de modelos por rodada."""
        groups = [
            {
                "provider_id": "nexusmind_gemini",
                "group_id": 10,
                "name": "Gemini-Free",
                "platform": "gemini",
                "has_key": True,
                "free_tier": True,
                "endpoints": {},
                "models": [],
            },
            {
                "provider_id": "nexusmind_openai",
                "group_id": 1,
                "name": "OpenAI-Paid",
                "platform": "openai",
                "has_key": True,
                "endpoints": {},
                "models": [],
            },
        ]
        gr.write_groups_registry(groups, buzz_dir=self.buzz_dir)
        self._write_auth(
            {
                "nexusmind_gemini": "tok-free-gemini",
                "nexusmind_openai": "tok-paid-openai",
            }
        )

        loaded, _, ok = gr.load_groups_registry(buzz_dir=self.buzz_dir)
        self.assertTrue(ok)
        by_pid = {g["provider_id"]: g for g in (loaded or [])}
        self.assertIs(by_pid["nexusmind_gemini"].get("free_tier"), True)

        clock = _FakeClock(start=5000.0)
        gw = _FakeGateway(
            models_by_token={
                "tok-free-gemini": [
                    "gemini-2.5-flash",
                    "gemini-3.5-flash",
                    "gemini-3.8-flash",
                    "gemini-2.5-pro",
                    "gemini-3.1-pro",
                    "gemini-3.5-pro",
                    "gemini-3.8-pro",
                ],
                "tok-paid-openai": ["gpt-5", "gpt-5-codex"],
            },
            clock=clock,
        )

        with mock.patch.object(de.urllib.request, "urlopen", side_effect=gw.urlopen):
            report = de.run_discover_and_eval(
                buzz_dir=self.buzz_dir,
                upstream_base="http://gateway.fake.local",
                max_models=50,
                force=True,
                workers=4,
                sleep_fn=clock.sleep,
                clock_fn=clock.now,
            )

        self.assertTrue(report["ok"])

        free_reqs = [r for r in gw.requests if r["token"] == "tok-free-gemini"]
        free_post_models = {r["model"] for r in free_reqs if r["method"] == "POST"}
        self.assertGreaterEqual(len(free_reqs), 2)
        for prev, curr in zip(free_reqs, free_reqs[1:]):
            delta = curr["ts"] - prev["ts"]
            self.assertGreaterEqual(
                delta,
                4.0 - 1e-6,
                f"Rajada detectada em grupo gratuito: delta={delta:.3f}s < 4.0s ({prev} -> {curr})",
            )

        self.assertLessEqual(len(free_post_models), de.DEFAULT_FREE_TIER_MAX_MODELS)
        self.assertLess(len(free_post_models), 7)

        paid_post_models = {
            r["model"] for r in gw.requests if r["token"] == "tok-paid-openai" and r["method"] == "POST"
        }
        self.assertEqual(paid_post_models, {"gpt-5", "gpt-5-codex"})

    def test_b_first_429_stops_group_marks_adiado_ate_and_other_groups_continue(self) -> None:
        """(b) No 1o 429 do grupo, interrompe esse grupo, marca adiado_ate, outros seguem e proxima rodada respeita."""
        groups = [
            {
                "provider_id": "nexusmind_gemini",
                "group_id": 10,
                "name": "Gemini-Free",
                "platform": "gemini",
                "has_key": True,
                "free_tier": True,
                "endpoints": {},
                "models": [],
            },
            {
                "provider_id": "nexusmind_openai",
                "group_id": 1,
                "name": "OpenAI-Paid",
                "platform": "openai",
                "has_key": True,
                "endpoints": {},
                "models": [],
            },
        ]
        gr.write_groups_registry(groups, buzz_dir=self.buzz_dir)
        self._write_auth(
            {
                "nexusmind_gemini": "tok-429-gemini",
                "nexusmind_openai": "tok-ok-openai",
            }
        )

        clock = _FakeClock(start=2000.0)
        gw = _FakeGateway(
            models_by_token={
                "tok-429-gemini": [
                    "gemini-2.5-flash",
                    "gemini-3.5-flash",
                    "gemini-2.5-pro",
                    "gemini-3.1-pro",
                ],
                "tok-ok-openai": ["gpt-5", "gpt-5-codex"],
            },
            rate_limit_tokens={"tok-429-gemini"},
            retry_after_sec=1800,
            clock=clock,
        )

        with mock.patch.object(de.urllib.request, "urlopen", side_effect=gw.urlopen):
            report1 = de.run_discover_and_eval(
                buzz_dir=self.buzz_dir,
                upstream_base="http://gateway.fake.local",
                max_models=50,
                force=True,
                workers=4,
                sleep_fn=clock.sleep,
                clock_fn=clock.now,
            )

            gemini_posts_run1 = [
                r for r in gw.requests if r["token"] == "tok-429-gemini" and r["method"] == "POST"
            ]
            self.assertEqual(
                len(gemini_posts_run1),
                1,
                f"Esperava parar no 1o 429, mas houve {len(gemini_posts_run1)} POSTs: {gemini_posts_run1}",
            )

            apis_by_pid = {a["provider"]: a for a in report1["apis"]}
            gem_info = apis_by_pid["nexusmind_gemini"]
            self.assertTrue(gem_info.get("rateLimited"))
            adiado_ate = gem_info.get("adiado_ate")
            self.assertIsInstance(adiado_ate, str)
            self.assertTrue(adiado_ate)
            parsed_until = datetime.fromisoformat(adiado_ate.replace("Z", "+00:00"))
            self.assertGreater(parsed_until, datetime.now(timezone.utc))

            self.assertIn("nexusmind_gemini", report1.get("deferredGroups") or {})
            self.assertEqual(report1["deferredGroups"]["nexusmind_gemini"]["adiado_ate"], adiado_ate)

            openai_posts_run1 = {
                r["model"] for r in gw.requests if r["token"] == "tok-ok-openai" and r["method"] == "POST"
            }
            self.assertEqual(openai_posts_run1, {"gpt-5", "gpt-5-codex"})
            self.assertEqual(apis_by_pid["nexusmind_openai"]["approvedCount"], 2)

            req_count_before_run2 = len(gw.requests)
            report2 = de.run_discover_and_eval(
                buzz_dir=self.buzz_dir,
                upstream_base="http://gateway.fake.local",
                max_models=50,
                force=True,
                workers=4,
                sleep_fn=clock.sleep,
                clock_fn=clock.now,
            )
            reqs_run2 = gw.requests[req_count_before_run2:]
            gemini_reqs_run2 = [r for r in reqs_run2 if r["token"] == "tok-429-gemini"]
            self.assertEqual(
                len(gemini_reqs_run2),
                0,
                f"Grupo adiado nao deveria receber requisicoes enquanto adiado_ate ativo: {gemini_reqs_run2}",
            )
            self.assertIn("nexusmind_gemini", report2.get("deferredGroups") or {})

    def test_c_fictitious_group_works_without_code_changes(self) -> None:
        """(c) Grupo novo ficticio no nexusmind-groups.json funciona com discovery_rps e free_tier sem lista fixa."""
        groups = [
            {
                "provider_id": "nexusmind_aurora_ficticio",
                "group_id": 999,
                "name": "Aurora Labs Free",
                "platform": "aurora",
                "has_key": True,
                "free_tier": True,
                "discovery_rps": 0.5,
                "discovery_max_models": 2,
                "endpoints": {},
                "models": ["aurora-alpha-1", "aurora-alpha-2", "aurora-alpha-3"],
            }
        ]
        gr.write_groups_registry(groups, buzz_dir=self.buzz_dir)
        self._write_auth({"nexusmind_aurora_ficticio": "tok-aurora-999"})

        loaded, _, ok = gr.load_groups_registry(buzz_dir=self.buzz_dir)
        self.assertTrue(ok)
        self.assertEqual(len(loaded or []), 1)
        g = loaded[0]
        self.assertEqual(g["provider_id"], "nexusmind_aurora_ficticio")
        self.assertIs(g.get("free_tier"), True)
        self.assertAlmostEqual(float(g.get("discovery_rps")), 0.5)
        self.assertEqual(int(g.get("discovery_max_models")), 2)

        clock = _FakeClock(start=8000.0)
        gw = _FakeGateway(
            models_by_token={
                "tok-aurora-999": [
                    "aurora-alpha-1",
                    "aurora-alpha-2",
                    "aurora-alpha-3",
                    "aurora-alpha-4",
                ],
            },
            clock=clock,
        )

        with mock.patch.object(de.urllib.request, "urlopen", side_effect=gw.urlopen):
            report = de.run_discover_and_eval(
                buzz_dir=self.buzz_dir,
                upstream_base="http://gateway.fake.local",
                max_models=50,
                force=True,
                workers=4,
                sleep_fn=clock.sleep,
                clock_fn=clock.now,
            )

        self.assertTrue(report["ok"])
        aurora_reqs = [r for r in gw.requests if r["token"] == "tok-aurora-999"]
        aurora_post_models = {r["model"] for r in aurora_reqs if r["method"] == "POST"}

        self.assertEqual(len(aurora_post_models), 2)

        self.assertGreaterEqual(len(aurora_reqs), 2)
        for prev, curr in zip(aurora_reqs, aurora_reqs[1:]):
            delta = curr["ts"] - prev["ts"]
            self.assertGreaterEqual(delta, 2.0 - 1e-6)
            self.assertLess(delta, 4.0, "discovery_rps=0.5 explicito deve prevalecer sobre o padrao de 4.0s")

        apis_by_pid = {a["provider"]: a for a in report["apis"]}
        self.assertIn("nexusmind_aurora_ficticio", apis_by_pid)
        self.assertTrue(apis_by_pid["nexusmind_aurora_ficticio"]["online"])
        self.assertEqual(apis_by_pid["nexusmind_aurora_ficticio"]["approvedCount"], 2)


if __name__ == "__main__":
    unittest.main()
