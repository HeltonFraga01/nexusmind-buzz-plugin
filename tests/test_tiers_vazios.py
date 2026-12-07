#!/usr/bin/env python3
"""Testes TDD para correção de tiers vazios e quarentena em cascata (fix/tiers-vazios)."""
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


def _iso_utc(ts: float) -> str:
    return datetime.fromtimestamp(ts, tz=timezone.utc).isoformat()


def _sqlite_utc(ts: float) -> str:
    return datetime.fromtimestamp(ts, tz=timezone.utc).strftime("%Y-%m-%d %H:%M:%S")


def _create_db(db_path: Path) -> sqlite3.Connection:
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
    conn.commit()
    return conn


def _make_model(
    model: str,
    provider: str,
    score: float,
    *,
    latency_ms: int = 700,
    policy_state: str = "auto",
    online: bool = True,
    eval_approved: bool = True,
) -> dict:
    return {
        "model": model,
        "provider": provider,
        "group": provider,
        "platform": de.PLATFORM_BY_PROVIDER.get(provider, "openai"),
        "online": online,
        "evalApproved": eval_approved,
        "toolCallOk": eval_approved,
        "eligibleForAuto": eval_approved and policy_state == "auto",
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


def _write_telemetry(scratch: Path, rows: list[dict]) -> None:
    scratch.mkdir(parents=True, exist_ok=True)
    with (scratch / "router-telemetry.jsonl").open("w", encoding="utf-8") as f:
        for r in rows:
            f.write(json.dumps(r, ensure_ascii=False) + "\n")


class TestTiersVaziosEQuarentenaCascata(unittest.TestCase):
    def setUp(self) -> None:
        self.tmp = tempfile.TemporaryDirectory()
        self.buzz_dir = Path(self.tmp.name) / ".buzz"
        self.scratch = self.buzz_dir / ".scratch"
        self.scratch.mkdir(parents=True, exist_ok=True)
        self.db_path = Path(self.tmp.name) / "sessions.db"

    def tearDown(self) -> None:
        self.tmp.cleanup()

    def test_01_radar_3_sessions_stalled_thinking_zero_quarantines(self) -> None:
        now = time.time()
        conn = _create_db(self.db_path)
        for idx in range(1, 4):
            conn.execute(
                "INSERT INTO sessions VALUES (?, ?, ?, ?, ?)",
                (
                    f"sess-stalled-{idx}",
                    json.dumps({"model_name": "tier/code"}),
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
                    "ts": _iso_utc(now - 200),
                    "requested_model": "tier/code",
                    "actual_model": "nvidia/nemotron-3.5-super-vl-120b-a12b",
                    "provider": "nexusmind_openai",
                    "status": 200,
                },
                {
                    "ts": _iso_utc(now - 150),
                    "requested_model": "tier/code",
                    "actual_model": "stepfun-ai/step-5-preview",
                    "provider": "nexusmind_openai",
                    "status": 200,
                },
            ],
        )

        radar = {
            "sessoes": [
                {
                    "session_id": f"sess-stalled-{idx}",
                    "agente": f"OrgFy Agente {idx}",
                    "severidade": "critica",
                    "flags": ["STALLED_THINKING"],
                    "shells": 15 * idx,
                    "max_repeticao_recente": 1,
                }
                for idx in range(1, 4)
            ]
        }
        (self.scratch / "goose-loop-radar.json").write_text(json.dumps(radar), encoding="utf-8")

        self.assertNotIn("STALLED_THINKING", de.RADAR_LOOP_FLAGS)
        penalties = de.load_radar_loop_penalties(self.scratch, sessions_db=self.db_path)
        self.assertEqual(penalties, {})

        res = de.reconcile_radar_loop_quarantines(buzz_dir=self.buzz_dir, sessions_db=self.db_path)
        self.assertEqual(res["quarantined"], [])
        self.assertEqual(de.load_quarantine(self.scratch), {})

    def test_02_comando_repetido_ge_4_quarantines_only_1_model_in_loop_window(self) -> None:
        now = time.time()
        conn = _create_db(self.db_path)
        # Sessão longa: começou há 1000s, loop aconteceu entre now-220 e now-160
        conn.execute(
            "INSERT INTO sessions VALUES (?, ?, ?, ?, ?)",
            (
                "sess-cmd-rep",
                json.dumps({"model_name": "tier/fast"}),
                "nexusmind_router",
                _sqlite_utc(now - 1000),
                _sqlite_utc(now - 20),
            ),
        )
        # Sessão com repetição < 4 não deve gerar quarentena
        conn.execute(
            "INSERT INTO sessions VALUES (?, ?, ?, ?, ?)",
            (
                "sess-cmd-rep-low",
                json.dumps({"model_name": "tier/fast"}),
                "nexusmind_router",
                _sqlite_utc(now - 500),
                _sqlite_utc(now - 100),
            ),
        )
        # Mensagens do loop repetido em sess-cmd-rep entre now-220 e now-160
        repeated_msg = json.dumps(
            [
                {
                    "type": "toolRequest",
                    "toolCall": {
                        "value": {
                            "name": "developer__shell",
                            "arguments": {"command": "ls -la /tmp"},
                        }
                    },
                }
            ]
        )
        for i in range(6):
            conn.execute(
                "INSERT INTO messages (session_id, role, content_json, created_timestamp) VALUES (?, 'assistant', ?, ?)",
                ("sess-cmd-rep", repeated_msg, int(now - 220 + i * 10)),
            )
        conn.commit()
        conn.close()

        # Telemetria: antes do loop (now-900..now-600), modelo-bom respondeu 10x;
        # durante o loop (now-220..now-160), modelo-loop respondeu 4x.
        t_rows = [
            {
                "ts": _iso_utc(now - 900 + i * 20),
                "requested_model": "tier/fast",
                "actual_model": "modelo-bom-sessao",
                "provider": "nexusmind_antigravity",
                "status": 200,
            }
            for i in range(10)
        ] + [
            {
                "ts": _iso_utc(now - 215 + i * 12),
                "requested_model": "tier/fast",
                "actual_model": "modelo-culpado-loop",
                "provider": "nexusmind_openai",
                "status": 200,
            }
            for i in range(4)
        ]
        _write_telemetry(self.scratch, t_rows)

        radar = {
            "sessoes": [
                {
                    "session_id": "sess-cmd-rep",
                    "agente": "OrgFy Vera",
                    "severidade": "critica",
                    "flags": ["COMANDO_REPETIDO"],
                    "shells": 20,
                    "max_repeticao_recente": 6,
                },
                {
                    "session_id": "sess-cmd-rep-low",
                    "agente": "OrgFy Teo",
                    "severidade": "media",
                    "flags": ["COMANDO_REPETIDO"],
                    "shells": 5,
                    "max_repeticao_recente": 3,
                },
            ]
        }
        (self.scratch / "goose-loop-radar.json").write_text(json.dumps(radar), encoding="utf-8")

        res = de.reconcile_radar_loop_quarantines(buzz_dir=self.buzz_dir, sessions_db=self.db_path)
        self.assertEqual(len(res["quarantined"]), 1)
        self.assertEqual(res["quarantined"][0]["model"], "modelo-culpado-loop")

        # Mesmo se a telemetria depois mudar para outro modelo na mesma sessão, a mesma sessão
        # nunca pode colocar um 2º modelo em quarentena!
        _write_telemetry(
            self.scratch,
            [
                {
                    "ts": _iso_utc(now - 200),
                    "requested_model": "tier/fast",
                    "actual_model": "modelo-inocente-depois",
                    "provider": "nexusmind_grok",
                    "status": 200,
                }
                for _ in range(5)
            ],
        )
        res2 = de.reconcile_radar_loop_quarantines(buzz_dir=self.buzz_dir, sessions_db=self.db_path)
        self.assertEqual(res2["quarantined"], [])
        q = de.load_quarantine(self.scratch)
        self.assertEqual(list(q.keys()), ["modelo-culpado-loop"])

    def test_03_quarantine_that_would_empty_fast_keeps_min_2_with_degradado(self) -> None:
        now = time.time()
        models = [
            _make_model("fast-behav-1", "nexusmind_openai", 91.0, latency_ms=400),
            _make_model("fast-behav-2", "nexusmind_antigravity", 87.0, latency_ms=500),
            _make_model("fast-dead-404", "nexusmind_grok", 95.0, latency_ms=300, online=False, eval_approved=False),
            _make_model("fast-dead-503", "nexusmind_openai", 94.0, latency_ms=350, online=True, eval_approved=False),
        ]
        cp_path = self.scratch / "model-control-plane.json"
        cp_init = {
            "evalVersion": "discovery-sota-v3",
            "updatedAt": _iso_utc(now),
            "models": models,
            "tierFallbackGroups": {
                "group/frontier": [{"model": "fast-behav-1", "provider": "nexusmind_openai", "score": 91.0}],
                "group/reasoning": [{"model": "fast-behav-1", "provider": "nexusmind_openai", "score": 91.0}],
                "group/code": [{"model": "fast-behav-1", "provider": "nexusmind_openai", "score": 91.0}],
                "group/fast": [
                    {"model": "fast-behav-1", "provider": "nexusmind_openai", "score": 91.0},
                    {"model": "fast-behav-2", "provider": "nexusmind_antigravity", "score": 87.0},
                ],
            },
            "summary": {},
        }
        cp_path.write_text(json.dumps(cp_init, indent=2), encoding="utf-8")

        # Quarentena HTTP 404 e 503 (infra -> devem ficar FORA)
        de.save_quarantine(
            self.scratch,
            {
                "fast-dead-404": {
                    "model": "fast-dead-404",
                    "provider": "nexusmind_grok",
                    "reason": "HTTP 404: Model not found",
                    "httpStatus": 404,
                    "strikes": 1,
                    "untilTs": now + 3600,
                },
                "fast-dead-503": {
                    "model": "fast-dead-503",
                    "provider": "nexusmind_openai",
                    "reason": "HTTP 503: service unavailable",
                    "httpStatus": 503,
                    "strikes": 2,
                    "untilTs": now + 3600,
                },
            },
        )

        # Agora quarentena comportamental nos 2 modelos saudáveis -> zeraria group/fast sem o piso!
        de.demote_and_quarantine_model(
            "fast-behav-1",
            "nexusmind_openai",
            "loop_comportamental: developer__shell x30",
            ttl_sec=3600,
            buzz_dir=self.buzz_dir,
        )
        de.demote_and_quarantine_model(
            "fast-behav-2",
            "nexusmind_antigravity",
            "radar_loop(COMANDO_REPETIDO) em OrgFy Vera (1 sessao(oes), max 12 shells)",
            ttl_sec=3600,
            buzz_dir=self.buzz_dir,
        )

        cp_after = json.loads(cp_path.read_text(encoding="utf-8"))
        for tier_key in ("group/fast", "group/code", "group/reasoning", "group/frontier"):
            ladder = cp_after["tierFallbackGroups"][tier_key]
            self.assertGreaterEqual(len(ladder), 2, f"{tier_key} ficou abaixo do piso de 2: {ladder}")
            tier_models = [e["model"] for e in ladder]
            self.assertNotIn("fast-dead-404", tier_models)
            self.assertNotIn("fast-dead-503", tier_models)
            self.assertTrue(any(e.get("degradado") is True for e in ladder), f"Esperado degradado=True em {tier_key}")
            # Melhor degradado vem com nota rebaixada
            for entry in ladder:
                if entry.get("degradado"):
                    self.assertLess(entry["score"], 85.0)

    def test_04_control_plane_with_empty_tier_not_written_keeps_previous(self) -> None:
        now = time.time()
        cp_path = self.scratch / "model-control-plane.json"
        prev_cp = {
            "evalVersion": "discovery-sota-v3",
            "updatedAt": "2026-12-06T20:00:00+00:00",
            "models": [
                _make_model("dead-model-1", "nexusmind_openai", 88.0),
            ],
            "tierFallbackGroups": {
                "group/frontier": [{"model": "prev-healthy-1", "provider": "nexusmind_openai", "score": 90.0}],
                "group/reasoning": [{"model": "prev-healthy-1", "provider": "nexusmind_openai", "score": 90.0}],
                "group/code": [{"model": "prev-healthy-1", "provider": "nexusmind_openai", "score": 90.0}],
                "group/fast": [{"model": "prev-healthy-1", "provider": "nexusmind_openai", "score": 90.0}],
            },
            "summary": {},
        }
        prev_text = json.dumps(prev_cp, indent=2) + "\n"
        cp_path.write_text(prev_text, encoding="utf-8")

        # Quarentena HTTP 404 do único modelo disponível -> deixaria todos os tiers automáticos vazios!
        res = de.demote_and_quarantine_model(
            "dead-model-1",
            "nexusmind_openai",
            "HTTP 404: model not found",
            ttl_sec=3600,
            http_status=404,
            buzz_dir=self.buzz_dir,
        )
        self.assertTrue(res.get("cpWriteBlocked"))
        self.assertTrue(res.get("cpWriteBlockedReason"))

        # O arquivo anterior deve estar 100% preservado
        cp_now = json.loads(cp_path.read_text(encoding="utf-8"))
        self.assertEqual(cp_now["updatedAt"], "2026-12-06T20:00:00+00:00")
        self.assertEqual(cp_now["tierFallbackGroups"]["group/fast"][0]["model"], "prev-healthy-1")

    def test_05_purge_stalled_thinking_migration_idempotent_and_pure_only(self) -> None:
        now = time.time()
        q_init = {
            "nvidia/nemotron-3.5-super-vl-120b-a12b": {
                "model": "nvidia/nemotron-3.5-super-vl-120b-a12b",
                "provider": "nexusmind_openai",
                "reason": "reeval_failed: radar_loop(STALLED_THINKING) em OrgFy Teo (1 sessao(oes), max 61 shells)",
                "httpStatus": None,
                "strikes": 2,
                "untilTs": now + 7200,
            },
            "stepfun-ai/step-5-preview": {
                "model": "stepfun-ai/step-5-preview",
                "provider": "nexusmind_openai",
                "reason": "radar_loop(STALLED_THINKING) em OrgFy Vera (1 sessao(oes), max 10 shells)",
                "httpStatus": None,
                "strikes": 1,
                "untilTs": now + 7200,
            },
            "mixed-flags-model": {
                "model": "mixed-flags-model",
                "provider": "nexusmind_openai",
                "reason": "radar_loop(STALLED_THINKING,COMANDO_REPETIDO) em OrgFy Vera (1 sessao(oes), max 10 shells)",
                "httpStatus": None,
                "strikes": 1,
                "untilTs": now + 7200,
            },
            "real-loop-model": {
                "model": "real-loop-model",
                "provider": "nexusmind_openai",
                "reason": "loop_comportamental: developer__shell x35",
                "httpStatus": None,
                "strikes": 1,
                "untilTs": now + 7200,
            },
            "http-404-model": {
                "model": "http-404-model",
                "provider": "nexusmind_grok",
                "reason": "HTTP 404: Model not found",
                "httpStatus": 404,
                "strikes": 1,
                "untilTs": now + 7200,
            },
        }
        de.save_quarantine(self.scratch, q_init)

        # 1. Dry-run não modifica o arquivo
        dry = de.purge_stalled_thinking_quarantine(buzz_dir=self.buzz_dir, dry_run=True)
        self.assertTrue(dry["ok"])
        self.assertTrue(dry["dry_run"])
        self.assertEqual(dry["purged_count"], 2)
        self.assertEqual(
            sorted(x["model"] for x in dry["purged"]),
            ["nvidia/nemotron-3.5-super-vl-120b-a12b", "stepfun-ai/step-5-preview"],
        )
        self.assertEqual(len(de.load_quarantine(self.scratch)), 5)

        # 2. Apply remove apenas os 2 STALLED_THINKING puros
        applied = de.purge_stalled_thinking_quarantine(buzz_dir=self.buzz_dir, dry_run=False)
        self.assertTrue(applied["ok"])
        self.assertFalse(applied["dry_run"])
        self.assertEqual(applied["purged_count"], 2)
        q_after = de.load_quarantine(self.scratch)
        self.assertEqual(
            sorted(q_after.keys()),
            ["http-404-model", "mixed-flags-model", "real-loop-model"],
        )

        # 3. Idempotência: segunda execução não remove mais nada
        applied2 = de.purge_stalled_thinking_quarantine(buzz_dir=self.buzz_dir, dry_run=False)
        self.assertEqual(applied2["purged_count"], 0)
        self.assertEqual(applied2["purged"], [])
        self.assertEqual(len(de.load_quarantine(self.scratch)), 3)


if __name__ == "__main__":
    unittest.main()
