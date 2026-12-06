#!/usr/bin/env python3
"""Testes TDD para saúde comportamental de modelos no NexusMind Local Router."""
from __future__ import annotations

import json
import sqlite3
import sys
import tempfile
import time
import unittest
from datetime import datetime, timezone
from pathlib import Path

SCRIPTS_DIR = Path(__file__).resolve().parent.parent / "scripts"
if str(SCRIPTS_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPTS_DIR))

import discover_eval as de  # noqa: E402
import local_router as lr  # noqa: E402


def _create_goose_db(db_path: Path) -> sqlite3.Connection:
    conn = sqlite3.connect(str(db_path))
    conn.execute(
        """
        CREATE TABLE sessions (
            id TEXT PRIMARY KEY,
            model_config_json TEXT,
            provider_name TEXT,
            created_at TEXT,
            updated_at TEXT
        )
        """
    )
    conn.execute(
        """
        CREATE TABLE messages (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            session_id TEXT NOT NULL,
            role TEXT NOT NULL,
            content_json TEXT NOT NULL,
            created_timestamp INTEGER NOT NULL
        )
        """
    )
    conn.execute(
        "CREATE INDEX idx_messages_session_created ON messages (session_id, created_timestamp, id)"
    )
    conn.commit()
    return conn


def _iso_utc(ts: float) -> str:
    return datetime.fromtimestamp(ts, tz=timezone.utc).isoformat()


def _sqlite_utc(ts: float) -> str:
    return datetime.fromtimestamp(ts, tz=timezone.utc).strftime("%Y-%m-%d %H:%M:%S")


def _write_telemetry(scratch: Path, rows: list[dict]) -> None:
    scratch.mkdir(parents=True, exist_ok=True)
    p = scratch / "router-telemetry.jsonl"
    with p.open("w", encoding="utf-8") as f:
        for r in rows:
            f.write(json.dumps(r, ensure_ascii=False) + "\n")


def _seed_control_plane(buzz_dir: Path, models: list[dict], tiers: dict | None = None) -> Path:
    scratch = buzz_dir / ".scratch"
    scratch.mkdir(parents=True, exist_ok=True)
    cp_path = scratch / "model-control-plane.json"
    cp = {
        "evalVersion": "discovery-sota-v3",
        "updatedAt": _iso_utc(time.time()),
        "models": models,
        "tierFallbackGroups": tiers or {},
        "summary": {"approvedCount": len(models)},
    }
    cp_path.write_text(json.dumps(cp, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    return cp_path


def _make_model_row(model: str, provider: str, score: float, latency_ms: int = 800, policy_state: str = "auto") -> dict:
    return {
        "model": model,
        "provider": provider,
        "group": provider,
        "platform": de.PLATFORM_BY_PROVIDER.get(provider, "openai"),
        "online": True,
        "evalApproved": True,
        "toolCallOk": True,
        "eligibleForAuto": policy_state == "auto",
        "evalScore": score,
        "qualityScore": int(round(score)),
        "tierScores": {
            "geral": score,
            "tier1_fast": score,
            "tier2_balanced": score,
            "tier3_frontier": score,
            "reasoning": score,
            "decision": score,
        },
        "latencyMs": latency_ms,
        "policyState": policy_state,
        "testedAt": _iso_utc(time.time()),
        "testedAtTs": time.time(),
    }


class TestSaudeModelos(unittest.TestCase):
    def setUp(self) -> None:
        self.tmp = tempfile.TemporaryDirectory()
        self.buzz_dir = Path(self.tmp.name) / ".buzz"
        self.scratch = self.buzz_dir / ".scratch"
        self.scratch.mkdir(parents=True, exist_ok=True)
        self.db_path = Path(self.tmp.name) / "sessions.db"

    def tearDown(self) -> None:
        self.tmp.cleanup()

    def test_01_radar_loop_virtual_tier_attributed_to_actual_model(self) -> None:
        now = time.time()
        conn = _create_goose_db(self.db_path)
        conn.execute(
            "INSERT INTO sessions (id, model_config_json, provider_name, created_at, updated_at) VALUES (?, ?, ?, ?, ?)",
            (
                "sess-tier-fast-loop",
                json.dumps({"model_name": "tier/fast"}),
                "nexusmind_router",
                _sqlite_utc(now - 300),
                _sqlite_utc(now - 60),
            ),
        )
        conn.commit()
        conn.close()

        _write_telemetry(
            self.scratch,
            [
                {
                    "ts": _iso_utc(now - 240),
                    "requested_model": "tier/fast",
                    "actual_model": "poolside/laguna-xs-2.1",
                    "provider": "nexusmind_openai",
                    "hop": 2,
                    "status": 200,
                    "latency_ms": 400,
                    "output_tokens": 95,
                },
                {
                    "ts": _iso_utc(now - 180),
                    "requested_model": "tier/fast",
                    "actual_model": "poolside/laguna-xs-2.1",
                    "provider": "nexusmind_openai",
                    "hop": 2,
                    "status": 200,
                    "latency_ms": 420,
                    "output_tokens": 103,
                },
                {
                    "ts": _iso_utc(now - 120),
                    "requested_model": "tier/fast",
                    "actual_model": "gemini-2.5-flash",
                    "provider": "nexusmind_antigravity",
                    "hop": 0,
                    "status": 200,
                    "latency_ms": 300,
                    "output_tokens": 250,
                },
            ],
        )

        radar_path = self.scratch / "goose-loop-radar.json"
        radar_path.write_text(
            json.dumps(
                {
                    "sessoes": [
                        {
                            "session_id": "sess-tier-fast-loop",
                            "agente": "OrgFy Sol PO",
                            "flags": ["COMANDO_REPETIDO"],
                            "severidade": "critica",
                            "shells": 568,
                        }
                    ]
                }
            ),
            encoding="utf-8",
        )

        penalties = de.load_radar_loop_penalties(self.scratch, sessions_db=self.db_path)
        self.assertIn("poolside/laguna-xs-2.1", penalties)
        self.assertEqual(penalties["poolside/laguna-xs-2.1"]["provider"], "nexusmind_openai")
        self.assertNotIn("tier/fast", penalties)

    def test_02_load_prod_24h_aggregates_by_real_actual_model(self) -> None:
        now = time.time()
        conn = _create_goose_db(self.db_path)
        conn.execute(
            "INSERT INTO sessions (id, model_config_json, provider_name, created_at, updated_at) VALUES (?, ?, ?, ?, ?)",
            (
                "sess-prod-1",
                json.dumps({"model_name": "tier/fast"}),
                "nexusmind_router",
                _sqlite_utc(now - 600),
                _sqlite_utc(now - 60),
            ),
        )
        for i in range(4):
            content = json.dumps([{"type": "text", "text": "HTTP 503 error" if i == 0 else "ok"}])
            conn.execute(
                "INSERT INTO messages (session_id, role, content_json, created_timestamp) VALUES (?, 'assistant', ?, ?)",
                ("sess-prod-1", content, int(now - 500 + i * 60)),
            )
        conn.commit()
        conn.close()

        _write_telemetry(
            self.scratch,
            [
                {
                    "ts": _iso_utc(now - 400),
                    "requested_model": "tier/fast",
                    "actual_model": "gemini-3-flash",
                    "provider": "nexusmind_antigravity",
                    "status": 200,
                    "latency_ms": 500,
                    "output_tokens": 300,
                }
            ],
        )

        stats = de.load_prod_24h(scratch_dir=self.scratch, sessions_db=self.db_path)
        self.assertIn("gemini-3-flash", stats)
        self.assertNotIn("tier/fast", stats)
        self.assertEqual(stats["gemini-3-flash"]["turns24h"], 4)
        self.assertEqual(stats["gemini-3-flash"]["errorTurns24h"], 1)
        self.assertAlmostEqual(stats["gemini-3-flash"]["successRate24hPct"], 75.0, places=1)

    def test_03_behavioral_loop_30_identical_calls_quarantines(self) -> None:
        now = time.time()
        conn = _create_goose_db(self.db_path)
        conn.execute(
            "INSERT INTO sessions (id, model_config_json, provider_name, created_at, updated_at) VALUES (?, ?, ?, ?, ?)",
            (
                "sess-loop-30",
                json.dumps({"model_name": "tier/fast"}),
                "nexusmind_router",
                _sqlite_utc(now - 400),
                _sqlite_utc(now - 10),
            ),
        )
        repeated_payload = json.dumps(
            [
                {
                    "type": "toolRequest",
                    "id": "call_1",
                    "toolCall": {
                        "status": "success",
                        "value": {
                            "name": "workspace__read_file",
                            "arguments": {"path": "docs/status.md"},
                        },
                    },
                }
            ]
        )
        for i in range(30):
            conn.execute(
                "INSERT INTO messages (session_id, role, content_json, created_timestamp) VALUES (?, 'assistant', ?, ?)",
                ("sess-loop-30", repeated_payload, int(now - 300 + i * 5)),
            )
        conn.commit()
        conn.close()

        _write_telemetry(
            self.scratch,
            [
                {
                    "ts": _iso_utc(now - 200),
                    "requested_model": "tier/fast",
                    "actual_model": "poolside/laguna-xs-2.1",
                    "provider": "nexusmind_openai",
                    "status": 200,
                    "latency_ms": 350,
                    "output_tokens": 100,
                }
            ],
        )
        _seed_control_plane(
            self.buzz_dir,
            [
                _make_model_row("poolside/laguna-xs-2.1", "nexusmind_openai", 85.0),
                _make_model_row("gemini-2.5-flash", "nexusmind_antigravity", 84.0),
            ],
            tiers={
                "group/fast": [
                    {"model": "poolside/laguna-xs-2.1", "provider": "nexusmind_openai", "score": 85.0},
                    {"model": "gemini-2.5-flash", "provider": "nexusmind_antigravity", "score": 84.0},
                ]
            },
        )

        state = lr.RouterState(buzz_dir=self.buzz_dir)
        res = state.run_auto_reeval_cycle(now_ts=now, sessions_db=self.db_path)
        self.assertTrue(res.get("ok"))

        q = de.load_quarantine(self.scratch)
        self.assertIn("poolside/laguna-xs-2.1", q)
        self.assertIn("loop_comportamental", q["poolside/laguna-xs-2.1"]["reason"])
        self.assertTrue(state.is_circuit_open("poolside/laguna-xs-2.1"))

    def test_04_behavioral_loop_30_varied_calls_no_quarantine(self) -> None:
        now = time.time()
        conn = _create_goose_db(self.db_path)
        conn.execute(
            "INSERT INTO sessions (id, model_config_json, provider_name, created_at, updated_at) VALUES (?, ?, ?, ?, ?)",
            (
                "sess-varied-30",
                json.dumps({"model_name": "tier/fast"}),
                "nexusmind_router",
                _sqlite_utc(now - 400),
                _sqlite_utc(now - 10),
            ),
        )
        for i in range(30):
            varied_payload = json.dumps(
                [
                    {
                        "type": "toolRequest",
                        "id": f"call_{i}",
                        "toolCall": {
                            "status": "success",
                            "value": {
                                "name": "workspace__read_file",
                                "arguments": {"path": f"docs/passo_{i}.md"},
                            },
                        },
                    }
                ]
            )
            conn.execute(
                "INSERT INTO messages (session_id, role, content_json, created_timestamp) VALUES (?, 'assistant', ?, ?)",
                ("sess-varied-30", varied_payload, int(now - 300 + i * 5)),
            )
        conn.commit()
        conn.close()

        _write_telemetry(
            self.scratch,
            [
                {
                    "ts": _iso_utc(now - 200),
                    "requested_model": "tier/fast",
                    "actual_model": "gemini-2.5-flash",
                    "provider": "nexusmind_antigravity",
                    "status": 200,
                    "latency_ms": 350,
                    "output_tokens": 250,
                }
            ],
        )

        res = de.reconcile_behavioral_loop_quarantines(
            buzz_dir=self.buzz_dir,
            sessions_db=self.db_path,
            now_ts=now,
        )
        self.assertEqual(res["quarantined"], [])
        self.assertEqual(de.load_quarantine(self.scratch), {})

    def test_05_small_size_suffix_scores_lower_than_same_family(self) -> None:
        for tier in ("geral", "tier1_fast", "tier2_balanced", "tier3_frontier"):
            xs_score = de.score_for_tier("poolside/laguna-xs-2.1", tier, 600, 100, 95.0)
            full_score = de.score_for_tier("poolside/laguna-2.1", tier, 600, 100, 95.0)
            self.assertLess(
                xs_score,
                full_score,
                f"Expected laguna-xs-2.1 ({xs_score}) < laguna-2.1 ({full_score}) in {tier}",
            )

        small_7b = de.score_for_tier("qwen3-coder-7b", "tier2_balanced", 600, 100, 95.0)
        full_qwen = de.score_for_tier("qwen3-coder-32b", "tier2_balanced", 600, 100, 95.0)
        self.assertLess(small_7b, full_qwen)

        small_e4b = de.score_for_tier("gemma-3-e4b", "tier1_fast", 600, 100, 95.0)
        full_gemma = de.score_for_tier("gemma-3-27b", "tier1_fast", 600, 100, 95.0)
        self.assertLess(small_e4b, full_gemma)

    def test_06_model_with_recent_loop_not_rank_1_in_tier(self) -> None:
        loop_score = de.score_for_tier(
            "gemini-2.5-flash",
            "tier1_fast",
            400,
            500,
            95.0,
            loops_24h=1,
            error_rate_24h=0.0,
            avg_output_tokens_24h=100.0,
        )
        clean_score = de.score_for_tier(
            "grok-composer",
            "tier1_fast",
            700,
            200,
            95.0,
            loops_24h=0,
            error_rate_24h=0.0,
            avg_output_tokens_24h=400.0,
        )
        self.assertLess(loop_score, clean_score)

        auto_pool = [
            _make_model_row("gemini-2.5-flash", "nexusmind_antigravity", loop_score, latency_ms=400),
            _make_model_row("grok-composer", "nexusmind_grok", clean_score, latency_ms=700),
        ]
        ladders = de._build_diverse_tier_ladders(auto_pool, [])
        self.assertEqual(ladders["group/fast"][0]["model"], "grok-composer")

    def test_07_multistep_probe_rejects_looping_and_approves_completing_model(self) -> None:
        from unittest.mock import patch

        class _FakeResp:
            def __init__(self, payload: bytes) -> None:
                self._payload = payload

            def read(self) -> bytes:
                return self._payload

            def __enter__(self):
                return self

            def __exit__(self, *args):
                return False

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
            elif model == "fake-looping-model":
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
            elif len(tool_msgs) == 0:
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
                    "content": "Ticket TK-42 confirmado com código OK-991.",
                }

            return _FakeResp(json.dumps({"choices": [{"message": msg}]}).encode("utf-8"))

        with patch("urllib.request.urlopen", side_effect=fake_urlopen):
            base = "http://mock-upstream.local"
            tok = "local-probe-val"
            fail_probe = de.probe_agentic_multistep("fake-looping-model", "nexusmind_openai", tok, upstream_base=base)
            self.assertFalse(fail_probe["ok"])

            ok_probe = de.probe_agentic_multistep("fake-good-model", "nexusmind_openai", tok, upstream_base=base)
            self.assertTrue(ok_probe["ok"])
            self.assertEqual(ok_probe["stepsCompleted"], 3)

            q_fail = de.qualify_single_model("fake-looping-model", "nexusmind_openai", buzz_dir=self.buzz_dir, upstream_base=base, key_override=tok)
            self.assertFalse(q_fail["evalApproved"])
            self.assertEqual(q_fail["qualifiedTiers"], [])

            q_ok = de.qualify_single_model("fake-good-model", "nexusmind_openai", buzz_dir=self.buzz_dir, upstream_base=base, key_override=tok)
            self.assertTrue(q_ok["evalApproved"])
            self.assertTrue(len(q_ok["qualifiedTiers"]) > 0)

    def test_08_post_quarantine_promotion_rebuilds_tier_immediately(self) -> None:
        now = time.time()
        strong = _make_model_row("gemini-2.5-flash", "nexusmind_antigravity", 92.0, latency_ms=400)
        strong["evalApproved"] = False
        strong["quarantined"] = True
        weak = _make_model_row("weak-backup-model", "nexusmind_openai", 76.0, latency_ms=1200)
        _seed_control_plane(
            self.buzz_dir,
            [strong, weak],
            tiers={
                "group/fast": [
                    {"model": "weak-backup-model", "provider": "nexusmind_openai", "score": 76.0},
                ]
            },
        )
        de.save_quarantine(
            self.scratch,
            {
                "gemini-2.5-flash": {
                    "model": "gemini-2.5-flash",
                    "provider": "nexusmind_antigravity",
                    "reason": "HTTP 503",
                    "strikes": 1,
                    "untilTs": now - 10.0,
                    "ttlSec": 180.0,
                }
            },
        )

        state = lr.RouterState(buzz_dir=self.buzz_dir)

        def fake_qualify(mid, prov, buzz_dir=None, upstream_base=None):
            return {
                "ok": True,
                "model": mid,
                "provider": prov,
                "evalApproved": True,
                "evalScore": 92.0,
                "tierScores": {
                    "geral": 92.0,
                    "tier1_fast": 94.0,
                    "tier2_balanced": 91.0,
                    "tier3_frontier": 88.0,
                    "reasoning": 86.0,
                    "decision": 93.0,
                },
            }

        res = state.run_auto_reeval_cycle(
            now_ts=now,
            qualify_fn=fake_qualify,
            discover_fn=lambda **kw: {"ok": True},
            stale_cp_sec=21600.0,
        )
        self.assertEqual(res["promoted"], 1)
        self.assertFalse(res["discovery_ran"])

        candidates = state.resolve_candidates("tier/fast")
        self.assertEqual(candidates[0]["model"], "gemini-2.5-flash")

    def test_09_sessions_db_query_uses_index_no_scan_messages(self) -> None:
        conn = _create_goose_db(self.db_path)
        cur = conn.cursor()
        cur.execute(
            f"EXPLAIN QUERY PLAN {de.BEHAVIORAL_LOOP_MESSAGES_SQL}",
            ("sess-1", int(time.time() - 600)),
        )
        plan_rows = cur.fetchall()
        conn.close()

        plan_text = " | ".join(str(r[-1]) for r in plan_rows)
        self.assertNotIn("SCAN messages", plan_text, f"Query did full table scan: {plan_text}")
        self.assertIn("idx_messages_session_created", plan_text, f"Expected index usage, got: {plan_text}")


if __name__ == "__main__":
    unittest.main()
