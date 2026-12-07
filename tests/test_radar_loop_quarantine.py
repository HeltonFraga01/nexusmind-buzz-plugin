"""Testes TDD da integração Goose Loop Radar -> Quarentena Automática do Roteador Local."""
from __future__ import annotations

import json
import sqlite3
import sys
from pathlib import Path

SCRIPTS_DIR = Path(__file__).resolve().parents[1] / "scripts"
if str(SCRIPTS_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPTS_DIR))

import discover_eval as de  # noqa: E402


def _setup_fake_env(tmp_path: Path):
    buzz_dir = tmp_path / ".buzz"
    scratch = buzz_dir / ".scratch"
    scratch.mkdir(parents=True)

    db_path = tmp_path / "sessions.db"
    conn = sqlite3.connect(db_path)
    conn.execute("CREATE TABLE sessions (id TEXT PRIMARY KEY, model_config_json TEXT, provider_name TEXT)")
    conn.execute(
        "INSERT INTO sessions VALUES (?, ?, ?)",
        (
            "20261202_439",
            json.dumps({"model_name": "poolside/laguna-xs-2.1"}),
            "nexusmind_openai",
        ),
    )
    conn.commit()
    conn.close()

    radar = {
        "ok": True,
        "sessoes": [
            {
                "session_id": "20261202_439",
                "agente": "OrgFy Cron",
                "severidade": "critica",
                "flags": ["COMANDO_REPETIDO", "EXCESSO_SHELLS"],
                "shells": 83,
                "max_repeticao_recente": 12,
            }
        ],
    }
    (scratch / "goose-loop-radar.json").write_text(json.dumps(radar), encoding="utf-8")

    cp = {
        "models": [
            {
                "model": "poolside/laguna-xs-2.1",
                "provider": "nexusmind_openai",
                "online": True,
                "evalApproved": True,
                "eligibleForAuto": True,
                "policyState": "auto",
                "evalScore": 90.8,
                "tierScores": {"tier1_fast": 90.8, "geral": 90.8},
            },
            {
                "model": "gemini-2.5-flash",
                "provider": "nexusmind_antigravity",
                "online": True,
                "evalApproved": True,
                "eligibleForAuto": True,
                "policyState": "auto",
                "evalScore": 89.2,
                "tierScores": {"tier1_fast": 89.2, "geral": 89.2},
            },
            {
                "model": "grok-composer",
                "provider": "nexusmind_grok",
                "online": True,
                "evalApproved": True,
                "eligibleForAuto": True,
                "policyState": "auto",
                "evalScore": 87.5,
                "tierScores": {"tier1_fast": 87.5, "geral": 87.5},
            },
        ],
        "tierFallbackGroups": {
            "group/fast": [
                {"model": "poolside/laguna-xs-2.1", "provider": "nexusmind_openai", "score": 90.8},
                {"model": "gemini-2.5-flash", "provider": "nexusmind_antigravity", "score": 89.2},
                {"model": "grok-composer", "provider": "nexusmind_grok", "score": 87.5},
            ]
        },
        "summary": {},
    }
    (scratch / "model-control-plane.json").write_text(json.dumps(cp), encoding="utf-8")
    return buzz_dir, scratch, db_path


def test_reconcile_radar_loop_quarantines_demotes_looping_model_and_promotes_healthy(tmp_path: Path):
    buzz_dir, scratch, db_path = _setup_fake_env(tmp_path)

    res = de.reconcile_radar_loop_quarantines(buzz_dir=buzz_dir, sessions_db=db_path, ttl_sec=21600.0)
    assert res["checked"] == 1
    assert len(res["quarantined"]) == 1
    assert res["quarantined"][0]["model"] == "poolside/laguna-xs-2.1"

    cp_after = json.loads((scratch / "model-control-plane.json").read_text(encoding="utf-8"))
    fast_ladder = cp_after["tierFallbackGroups"]["group/fast"]
    assert fast_ladder[0]["model"] == "gemini-2.5-flash"
    assert all(e["model"] != "poolside/laguna-xs-2.1" for e in fast_ladder)

    # Idempotente na segunda chamada enquanto a quarentena está ativa
    res2 = de.reconcile_radar_loop_quarantines(buzz_dir=buzz_dir, sessions_db=db_path, ttl_sec=21600.0)
    assert res2["quarantined"] == []
