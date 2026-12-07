#!/usr/bin/env python3
"""Testes TDD para requalificação automática no expurgo de STALLED_THINKING."""
from __future__ import annotations

import json
import sys
import tempfile
import time
import unittest
from datetime import datetime, timezone
from pathlib import Path
from unittest.mock import patch

SCRIPTS_DIR = Path(__file__).resolve().parent.parent / "scripts"
if str(SCRIPTS_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPTS_DIR))

import discover_eval as de  # noqa: E402


def _iso_utc(ts: float) -> str:
    return datetime.fromtimestamp(ts, tz=timezone.utc).isoformat()


class _FakeResp:
    def __init__(self, payload: bytes) -> None:
        self._payload = payload

    def read(self) -> bytes:
        return self._payload

    def __enter__(self):
        return self

    def __exit__(self, *args):
        return False


def _make_fake_urlopen(good_models: set[str], failing_models: set[str]):
    def fake_urlopen(req, timeout=None, context=None):
        raw_body = req.data.decode("utf-8") if isinstance(req.data, (bytes, bytearray)) else str(req.data or "{}")
        body = json.loads(raw_body)
        model = body.get("model", "")
        messages = body.get("messages") or []
        tool_msgs = [m for m in messages if m.get("role") == "tool"]
        tools = body.get("tools") or []
        tool_names = [t.get("function", {}).get("name") for t in tools]

        if tool_names == ["check_service_health"]:
            msg = {
                "role": "assistant",
                "tool_calls": [
                    {
                        "id": "c0",
                        "type": "function",
                        "function": {
                            "name": "check_service_health",
                            "arguments": json.dumps({"service": "orgfy", "check_mode": "quick"}),
                        },
                    }
                ],
            }
        elif model in failing_models:
            # Fica em loop repetindo get_ticket_info na etapa 2 -> falha na sonda multi-step
            msg = {
                "role": "assistant",
                "tool_calls": [
                    {
                        "id": f"c_loop_{len(tool_msgs)}",
                        "type": "function",
                        "function": {
                            "name": "get_ticket_info",
                            "arguments": json.dumps({"ticket_id": "TK-42"}),
                        },
                    }
                ],
            }
        elif model in good_models:
            if len(tool_msgs) == 0:
                msg = {
                    "role": "assistant",
                    "tool_calls": [
                        {
                            "id": "c1",
                            "type": "function",
                            "function": {
                                "name": "get_ticket_info",
                                "arguments": json.dumps({"ticket_id": "TK-42"}),
                            },
                        }
                    ],
                }
            elif len(tool_msgs) == 1:
                tool_res = json.loads(tool_msgs[0]["content"])
                msg = {
                    "role": "assistant",
                    "tool_calls": [
                        {
                            "id": "c2",
                            "type": "function",
                            "function": {
                                "name": "confirm_ticket_update",
                                "arguments": json.dumps({"ticket_id": "TK-42", "code": tool_res["code"]}),
                            },
                        }
                    ],
                }
            else:
                msg = {
                    "role": "assistant",
                    "content": "Ticket TK-42 atualizado e confirmado com código OK-991.",
                }
        else:
            msg = {"role": "assistant", "content": "sem tool call"}

        return _FakeResp(json.dumps({"choices": [{"message": msg}]}).encode("utf-8"))

    return fake_urlopen


class TestPurgeRequalifica(unittest.TestCase):
    def setUp(self) -> None:
        self.tmp = tempfile.TemporaryDirectory()
        self.buzz_dir = Path(self.tmp.name) / ".buzz"
        self.scratch = self.buzz_dir / ".scratch"
        self.scratch.mkdir(parents=True, exist_ok=True)

    def tearDown(self) -> None:
        self.tmp.cleanup()

    def test_01_purge_apply_requalifies_approved_returns_to_ladder_rejected_stays_out_with_reason(self) -> None:
        now = time.time()
        # Simula exatamente o cenário de 07/12 00h35:
        # - 2 modelos em quarentena por STALLED_THINKING pura (1 saudável na sonda real, 1 quebrado em loop)
        # - 1 modelo em quarentena por HTTP 404 (não deve ser expurgado)
        # - model-control-plane.json com tiers vazios e evalApproved=False nos modelos quarentenados
        de.save_quarantine(
            self.scratch,
            {
                "fake-bad-stalled": {
                    "model": "fake-bad-stalled",
                    "provider": "nexusmind_openai",
                    "reason": "radar_loop(STALLED_THINKING) em OrgFy Vera (1 sessao(oes), max 20 shells)",
                    "httpStatus": None,
                    "strikes": 1,
                    "untilTs": now + 7200,
                },
                "fake-good-stalled": {
                    "model": "fake-good-stalled",
                    "provider": "nexusmind_openai",
                    "reason": "radar_loop(STALLED_THINKING) em OrgFy Teo (1 sessao(oes), max 61 shells)",
                    "httpStatus": None,
                    "strikes": 2,
                    "untilTs": now + 7200,
                },
                "http-404-kept": {
                    "model": "http-404-kept",
                    "provider": "nexusmind_grok",
                    "reason": "HTTP 404: Model not found",
                    "httpStatus": 404,
                    "strikes": 1,
                    "untilTs": now + 7200,
                },
            },
        )

        cp_path = self.scratch / "model-control-plane.json"
        cp_init = {
            "evalVersion": "discovery-sota-v3",
            "updatedAt": _iso_utc(now - 600),
            "models": [
                {
                    "model": "fake-bad-stalled",
                    "provider": "nexusmind_openai",
                    "group": "nexusmind_openai",
                    "platform": "openai",
                    "online": True,
                    "evalApproved": False,
                    "toolCallOk": False,
                    "eligibleForAuto": False,
                    "evalScore": 45.0,
                    "qualityScore": 45,
                    "policyState": "auto",
                    "quarantined": True,
                    "quarantineReason": "radar_loop(STALLED_THINKING) em OrgFy Vera",
                    "error": "radar_loop(STALLED_THINKING) em OrgFy Vera",
                },
                {
                    "model": "fake-good-stalled",
                    "provider": "nexusmind_openai",
                    "group": "nexusmind_openai",
                    "platform": "openai",
                    "online": True,
                    "evalApproved": False,
                    "toolCallOk": False,
                    "eligibleForAuto": False,
                    "evalScore": 50.0,
                    "qualityScore": 50,
                    "policyState": "auto",
                    "quarantined": True,
                    "quarantineReason": "radar_loop(STALLED_THINKING) em OrgFy Teo",
                    "error": "radar_loop(STALLED_THINKING) em OrgFy Teo",
                },
                {
                    "model": "http-404-kept",
                    "provider": "nexusmind_grok",
                    "group": "nexusmind_grok",
                    "platform": "grok",
                    "online": False,
                    "evalApproved": False,
                    "toolCallOk": False,
                    "eligibleForAuto": False,
                    "evalScore": 0.0,
                    "qualityScore": 0,
                    "policyState": "auto",
                    "quarantined": True,
                    "quarantineReason": "HTTP 404: Model not found",
                    "error": "HTTP 404: Model not found",
                },
            ],
            "tierFallbackGroups": {
                "group/frontier": [],
                "group/reasoning": [],
                "group/code": [],
                "group/fast": [],
            },
            "summary": {
                "approvedCount": 0,
                "autoEligibleCount": 0,
                "quarantinedCount": 3,
            },
        }
        cp_path.write_text(json.dumps(cp_init, indent=2) + "\n", encoding="utf-8")

        fake_open = _make_fake_urlopen(
            good_models={"fake-good-stalled"},
            failing_models={"fake-bad-stalled"},
        )
        with patch("urllib.request.urlopen", side_effect=fake_open):
            res = de.purge_stalled_thinking_quarantine(
                buzz_dir=self.buzz_dir,
                apply=True,
                upstream_base="http://mock-upstream.local",
                key_override="fake-key",
            )

        self.assertTrue(res["ok"])
        self.assertFalse(res["dry_run"])
        self.assertEqual(res["purged_count"], 2)
        self.assertEqual(res["kept_count"], 1)
        self.assertEqual(res["approved_count"], 1)
        self.assertEqual(res["rejected_count"], 1)

        # Quarentena deve manter apenas o HTTP 404
        q_after = de.load_quarantine(self.scratch)
        self.assertEqual(list(q_after.keys()), ["http-404-kept"])

        # Control Plane deve ter escadas reconstruídas com o modelo aprovado
        cp_after = json.loads(cp_path.read_text(encoding="utf-8"))
        for tier_key in ("group/frontier", "group/reasoning", "group/code", "group/fast"):
            ladder_models = [e["model"] for e in cp_after["tierFallbackGroups"][tier_key]]
            self.assertIn("fake-good-stalled", ladder_models, f"Aprovado não voltou para {tier_key}")
            self.assertNotIn("fake-bad-stalled", ladder_models, f"Reprovado entrou indevidamente em {tier_key}")
            self.assertNotIn("http-404-kept", ladder_models, f"HTTP 404 entrou indevidamente em {tier_key}")

        by_model = {m["model"]: m for m in cp_after["models"]}
        good_row = by_model["fake-good-stalled"]
        self.assertTrue(good_row["evalApproved"])
        self.assertIsNone(good_row.get("error"))
        self.assertFalse(bool(good_row.get("quarantined")))

        bad_row = by_model["fake-bad-stalled"]
        self.assertFalse(bad_row["evalApproved"])
        self.assertTrue(bad_row.get("error"), "Modelo reprovado deve guardar o motivo da reprovação")
        self.assertIn("repeated_step1_tool", str(bad_row.get("error")))

    def test_02_purge_dry_run_does_not_requalify(self) -> None:
        now = time.time()
        de.save_quarantine(
            self.scratch,
            {
                "fake-good-stalled": {
                    "model": "fake-good-stalled",
                    "provider": "nexusmind_openai",
                    "reason": "radar_loop(STALLED_THINKING) em OrgFy Teo",
                    "httpStatus": None,
                    "strikes": 1,
                    "untilTs": now + 7200,
                }
            },
        )
        called: list[str] = []

        def spy_qualify(mid, prov, **kwargs):
            called.append(mid)
            return {"ok": True, "model": mid, "evalApproved": True}

        res = de.purge_stalled_thinking_quarantine(
            buzz_dir=self.buzz_dir,
            apply=False,
            qualify_fn=spy_qualify,
        )
        self.assertTrue(res["dry_run"])
        self.assertEqual(res["purged_count"], 1)
        self.assertEqual(called, [], "dry_run não pode chamar qualify_single_model")
        self.assertEqual(len(de.load_quarantine(self.scratch)), 1)


if __name__ == "__main__":
    unittest.main()
