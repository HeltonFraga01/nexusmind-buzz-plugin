#!/usr/bin/env python3
"""Testes TDD do loop fechado autonomo de quarentena, rebaixamento de nota,
reconstrucao Top-5 e reavaliacao em background (SPEC-0029).
"""
from __future__ import annotations

import json
import sys
import tempfile
import time
import unittest
from datetime import datetime, timedelta, timezone
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import discover_eval
import local_router


def _seed_buzz_dir(tmp: Path, updated_at_iso: str | None = None) -> Path:
    scratch = tmp / ".scratch"
    scratch.mkdir(parents=True, exist_ok=True)
    pi_dir = tmp / ".pi"
    pi_dir.mkdir(parents=True, exist_ok=True)
    (pi_dir / "auth.json").write_text(
        json.dumps({
            "nexusmind_openai": {"key": "k-openai"},
            "nexusmind_anthropic": {"key": "k-anth"},
            "nexusmind_antigravity": {"key": "k-ag"},
            "nexusmind_grok": {"key": "k-grok"},
        }),
        encoding="utf-8",
    )
    (scratch / "nexusmind-routing-policy.json").write_text(
        json.dumps({"blockedModels": [], "disabledModels": [], "vipModels": ["gpt-6.1-terra"]}),
        encoding="utf-8",
    )

    now_iso = updated_at_iso or datetime.now(timezone.utc).isoformat()
    models = [
        {
            "model": "gemini-3.8-flash-dead",
            "provider": "nexusmind_antigravity",
            "online": True,
            "evalApproved": True,
            "toolCallOk": True,
            "eligibleForAuto": True,
            "policyState": "auto",
            "evalScore": 92.0,
            "qualityScore": 92,
            "tierScores": {"geral": 92.0, "tier1_fast": 95.0, "tier2_balanced": 91.0, "tier3_frontier": 85.0, "reasoning": 80.0},
            "latencyMs": 700,
        },
        {
            "model": "codex-auto-review",
            "provider": "nexusmind_openai",
            "online": True,
            "evalApproved": True,
            "toolCallOk": True,
            "eligibleForAuto": True,
            "policyState": "auto",
            "evalScore": 89.0,
            "qualityScore": 89,
            "tierScores": {"geral": 89.0, "tier1_fast": 84.0, "tier2_balanced": 90.0, "tier3_frontier": 88.0, "reasoning": 85.0},
            "latencyMs": 900,
        },
        {
            "model": "grok-4.20-fast",
            "provider": "nexusmind_grok",
            "online": True,
            "evalApproved": True,
            "toolCallOk": True,
            "eligibleForAuto": True,
            "policyState": "auto",
            "evalScore": 86.0,
            "qualityScore": 86,
            "tierScores": {"geral": 86.0, "tier1_fast": 90.0, "tier2_balanced": 85.0, "tier3_frontier": 86.0, "reasoning": 88.0},
            "latencyMs": 800,
        },
        {
            "model": "gemini-2.5-flash",
            "provider": "nexusmind_antigravity",
            "online": True,
            "evalApproved": True,
            "toolCallOk": True,
            "eligibleForAuto": True,
            "policyState": "auto",
            "evalScore": 84.0,
            "qualityScore": 84,
            "tierScores": {"geral": 84.0, "tier1_fast": 88.0, "tier2_balanced": 84.0, "tier3_frontier": 80.0, "reasoning": 79.0},
            "latencyMs": 600,
        },
    ]
    cp = {
        "evalVersion": "discovery-sota-v3",
        "updatedAt": now_iso,
        "summary": {"approvedCount": len(models), "autoEligibleCount": len(models), "vipApprovedCount": 0},
        "tierFallbackGroups": {
            "group/fast": [
                {"model": "gemini-3.8-flash-dead", "provider": "nexusmind_antigravity", "score": 95.0},
                {"model": "grok-4.20-fast", "provider": "nexusmind_grok", "score": 90.0},
                {"model": "gemini-2.5-flash", "provider": "nexusmind_antigravity", "score": 88.0},
                {"model": "codex-auto-review", "provider": "nexusmind_openai", "score": 84.0},
            ],
            "group/code": [
                {"model": "codex-auto-review", "provider": "nexusmind_openai", "score": 90.0},
                {"model": "gemini-3.8-flash-dead", "provider": "nexusmind_antigravity", "score": 91.0},
                {"model": "grok-4.20-fast", "provider": "nexusmind_grok", "score": 85.0},
            ],
        },
        "models": models,
    }
    (scratch / "model-control-plane.json").write_text(json.dumps(cp, indent=2), encoding="utf-8")
    return tmp


class TestAutoQuarantineClosedLoop(unittest.TestCase):
    def test_01_http_404_immediately_quarantines_demotes_and_evicts_from_tiers(self) -> None:
        with tempfile.TemporaryDirectory() as td:
            bdir = _seed_buzz_dir(Path(td))
            state = local_router.RouterState(buzz_dir=bdir)

            # 1a falha HTTP 404 -> quarentena persistente imediata + nota 0 + expulsao dos tiers
            state.open_circuit(
                "gemini-3.8-flash-dead",
                "HTTP 404: Model not found",
                provider_id="nexusmind_antigravity",
                http_status=404,
            )

            q = discover_eval.load_quarantine(bdir / ".scratch")
            self.assertIn("gemini-3.8-flash-dead", q)
            self.assertEqual(q["gemini-3.8-flash-dead"]["httpStatus"], 404)
            self.assertEqual(state.auto_reeval_stats["demoted"], 1)

            cp = json.loads((bdir / ".scratch" / "model-control-plane.json").read_text(encoding="utf-8"))
            row = next(m for m in cp["models"] if m["model"] == "gemini-3.8-flash-dead")
            self.assertEqual(row["evalScore"], 0.0)
            self.assertFalse(row["evalApproved"])
            self.assertTrue(row["quarantined"])

            # Expulso de todas as escadas Top-5
            for gkey, entries in cp["tierFallbackGroups"].items():
                models_in_tier = [e["model"] for e in entries]
                self.assertNotIn("gemini-3.8-flash-dead", models_in_tier, f"Ainda presente em {gkey}")

            # Proxima resolucao de candidatos ja nao inclui o modelo morto
            cands = [c["model"] for c in state.resolve_candidates("tier/fast")]
            self.assertNotIn("gemini-3.8-flash-dead", cands)
            self.assertGreaterEqual(len(cands), 2)

    def test_02_quarantine_survives_router_restart(self) -> None:
        with tempfile.TemporaryDirectory() as td:
            bdir = _seed_buzz_dir(Path(td))
            state1 = local_router.RouterState(buzz_dir=bdir)
            state1.open_circuit("gemini-3.8-flash-dead", "HTTP 404: gone", provider_id="nexusmind_antigravity", http_status=404)

            # Simula restart completo do processo
            state2 = local_router.RouterState(buzz_dir=bdir)
            self.assertTrue(state2.is_circuit_open("gemini-3.8-flash-dead"))
            q_live = state2.get_quarantined_models()
            self.assertIn("gemini-3.8-flash-dead", q_live)
            cands = [c["model"] for c in state2.resolve_candidates("tier/fast")]
            self.assertNotIn("gemini-3.8-flash-dead", cands)

    def test_03_transient_429_demotes_on_second_strike(self) -> None:
        with tempfile.TemporaryDirectory() as td:
            bdir = _seed_buzz_dir(Path(td))
            state = local_router.RouterState(buzz_dir=bdir)

            # 1o strike 429: apenas circuit breaker curto em memoria (nao quarentena ainda)
            state.open_circuit("grok-4.20-fast", "HTTP 429: rate limit", provider_id="nexusmind_grok", http_status=429)
            self.assertEqual(discover_eval.load_quarantine(bdir / ".scratch"), {})

            # 2o strike 429: entra em quarentena persistente, perde 25 pontos e sai do tier
            state.open_circuit("grok-4.20-fast", "HTTP 429: rate limit", provider_id="nexusmind_grok", http_status=429)
            q = discover_eval.load_quarantine(bdir / ".scratch")
            self.assertIn("grok-4.20-fast", q)
            cp = json.loads((bdir / ".scratch" / "model-control-plane.json").read_text(encoding="utf-8"))
            row = next(m for m in cp["models"] if m["model"] == "grok-4.20-fast")
            self.assertEqual(row["evalScore"], 61.0)  # 86.0 - 25.0
            self.assertFalse(row["evalApproved"])

    def test_04_auto_reeval_promotes_recovered_and_extends_backoff_for_still_broken(self) -> None:
        with tempfile.TemporaryDirectory() as td:
            bdir = _seed_buzz_dir(Path(td))
            state = local_router.RouterState(buzz_dir=bdir)
            state.open_circuit("gemini-3.8-flash-dead", "HTTP 404", provider_id="nexusmind_antigravity", http_status=404)
            state.open_circuit("grok-4.20-fast", "HTTP 429", provider_id="nexusmind_grok", http_status=429)
            state.open_circuit("grok-4.20-fast", "HTTP 429", provider_id="nexusmind_grok", http_status=429)

            # Avanca o relogio para alem da expiracao de ambas as quarentenas
            future_ts = time.time() + 30000.0

            def fake_qualify(mid: str, prov: str, buzz_dir: Path | None = None, upstream_base: str = "") -> dict:
                if mid == "grok-4.20-fast":
                    return {"ok": True, "model": mid, "provider": prov, "evalApproved": True, "evalScore": 88.0}
                return {"ok": True, "model": mid, "provider": prov, "evalApproved": False, "error": "HTTP 404 still dead"}

            called_discovery = {"count": 0}
            def fake_discover(**kwargs):
                called_discovery["count"] += 1
                return {"ok": True}

            res = state.run_auto_reeval_cycle(
                now_ts=future_ts,
                qualify_fn=fake_qualify,
                discover_fn=fake_discover,
                stale_cp_sec=999999.0,  # nao dispara discovery neste teste
            )
            self.assertEqual(res["reevaluated"], 2)
            self.assertEqual(res["promoted"], 1)
            self.assertEqual(res["re_quarantined"], 1)
            self.assertFalse(res["discovery_ran"])

            # grok-4.20-fast foi promovido e removido da quarentena; gemini-3.8-flash-dead renovou com strikes=2
            q_after = discover_eval.load_quarantine(bdir / ".scratch")
            self.assertNotIn("grok-4.20-fast", q_after)
            self.assertIn("gemini-3.8-flash-dead", q_after)
            self.assertEqual(q_after["gemini-3.8-flash-dead"]["strikes"], 2)
            self.assertGreaterEqual(q_after["gemini-3.8-flash-dead"]["ttlSec"], 43000.0)  # backoff 12h+

    def test_05_stale_control_plane_triggers_auto_discovery(self) -> None:
        with tempfile.TemporaryDirectory() as td:
            stale_iso = (datetime.now(timezone.utc) - timedelta(hours=8)).isoformat()
            bdir = _seed_buzz_dir(Path(td), updated_at_iso=stale_iso)
            state = local_router.RouterState(buzz_dir=bdir)

            called = {"count": 0}
            def fake_discover(**kwargs):
                called["count"] += 1
                return {"ok": True}

            res = state.run_auto_reeval_cycle(
                discover_fn=fake_discover,
                stale_cp_sec=21600.0,
            )
            self.assertTrue(res["discovery_ran"])
            self.assertEqual(called["count"], 1)
            self.assertEqual(state.auto_reeval_stats["discovery_runs"], 1)

    def test_06_garbage_and_duplicated_prefix_models_are_filtered_and_purged_from_quarantine(self) -> None:
        self.assertTrue(discover_eval.is_garbage_or_non_agent("open-source"))
        self.assertTrue(discover_eval.is_garbage_or_non_agent("high-availability"))
        self.assertTrue(discover_eval.is_garbage_or_non_agent("novo"))
        self.assertTrue(discover_eval.is_garbage_or_non_agent("raiko"))
        self.assertTrue(discover_eval.is_garbage_or_non_agent("nvidia/nvidia/nemotron-3.5-super-vl-120b-a12b"))
        self.assertFalse(discover_eval.is_garbage_or_non_agent("nvidia/nemotron-3.5-super-vl-120b-a12b"))

        with tempfile.TemporaryDirectory() as td:
            bdir = _seed_buzz_dir(Path(td))
            state = local_router.RouterState(buzz_dir=bdir)
            state.open_circuit("open-source", "HTTP 404", provider_id="nexusmind_openai", http_status=404)
            state.open_circuit("nvidia/nvidia/nemotron-3.5-bolt-e4b", "HTTP 404", provider_id="nexusmind_openai", http_status=404)

            self.assertIn("open-source", discover_eval.load_quarantine(bdir / ".scratch"))
            res = state.run_auto_reeval_cycle(stale_cp_sec=999999.0)
            self.assertEqual(res["reevaluated"], 0)
            q_after = discover_eval.load_quarantine(bdir / ".scratch")
            self.assertNotIn("open-source", q_after)
            self.assertNotIn("nvidia/nvidia/nemotron-3.5-bolt-e4b", q_after)


if __name__ == "__main__":
    unittest.main(verbosity=2)
