#!/usr/bin/env python3
"""Testes TDD: aprovação por nota do tier e entrada na escada pelo tier (ROTEADOR-APROVACAO-POR-TIER).

Verifica as 3 decisões do card:
1. aprovado = passou nas duas provas E a maior nota entre tier2_balanced, tier3_frontier
   e reasoning >= 70 (a nota geral sozinha nunca aprova);
2. _pick_tier coloca na escada apenas quem tem tierScores[tier_key] >= 70;
3. o piso de saúde (< 2 modelos) continua sendo aplicado pelo _apply_tier_health_floor.
"""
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


def _tier_scores(**overrides) -> dict[str, float]:
    base = {
        "geral": 60.0,
        "tier1_fast": 50.0,
        "tier2_balanced": 60.0,
        "tier3_frontier": 60.0,
        "reasoning": 75.0,
        "decision": 60.0,
    }
    base.update(overrides)
    return base


def _cp_row(
    model: str,
    *,
    tier1_fast: float = 50.0,
    tier2_balanced: float = 60.0,
    tier3_frontier: float = 60.0,
    reasoning: float = 75.0,
    geral: float = 60.0,
    latency_ms: int = 1000,
    provider: str = "nexusmind_openai",
    policy_state: str = "auto",
) -> dict:
    ts = {
        "geral": geral,
        "tier1_fast": tier1_fast,
        "tier2_balanced": tier2_balanced,
        "tier3_frontier": tier3_frontier,
        "reasoning": reasoning,
        "decision": geral,
    }
    return {
        "model": model,
        "provider": provider,
        "group": provider,
        "platform": de.PLATFORM_BY_PROVIDER.get(provider, "openai"),
        "online": True,
        "evalApproved": True,
        "toolCallOk": True,
        "eligibleForAuto": policy_state == "auto",
        "evalScore": geral,
        "qualityScore": int(round(geral)),
        "tierScores": ts,
        "latencyMs": latency_ms,
        "policyState": policy_state,
        "testedAt": _iso_utc(time.time()),
        "testedAtTs": time.time(),
    }


class TestAprovacaoPorTier(unittest.TestCase):
    def test_nao_aprova_sem_passar_as_provas(self):
        aprovado, score = de.modelo_aprovado_por_tier(False, _tier_scores(reasoning=95.0))
        self.assertFalse(aprovado)
        self.assertEqual(score, 95.0)

    def test_aprovacao_usa_melhor_nota_de_tier_e_nao_geral(self):
        # geral 60 (reprovava antes) com reasoning 75 -> aprovado agora
        aprovado, score = de.modelo_aprovado_por_tier(True, _tier_scores(geral=60.0, reasoning=75.0))
        self.assertTrue(aprovado)
        self.assertEqual(score, 75.0)

    def test_reprovado_quando_nenhum_tier_atinge_70(self):
        aprovado, score = de.modelo_aprovado_por_tier(
            True, _tier_scores(geral=90.0, reasoning=69.0, tier3_frontier=69.0, tier2_balanced=69.0)
        )
        self.assertFalse(aprovado)
        self.assertEqual(score, 69.0)

    def test_limite_70_aprova(self):
        # tier2_balanced=70, outros tiers <=70 -> score=70
        aprovado, score = de.modelo_aprovado_por_tier(True, _tier_scores(geral=60.0, tier2_balanced=70.0, reasoning=70.0, tier3_frontier=70.0))
        self.assertTrue(aprovado)
        self.assertEqual(score, 70.0)


class _Base(unittest.TestCase):
    def setUp(self) -> None:
        self.tmp = tempfile.TemporaryDirectory()
        self.buzz_dir = Path(self.tmp.name) / ".buzz"
        self.scratch = self.buzz_dir / ".scratch"
        self.scratch.mkdir(parents=True, exist_ok=True)

    def tearDown(self) -> None:
        self.tmp.cleanup()


class TestEntradaNaEscadaPorTier(_Base):
    def test_modelo_geral_60_reasoning_75_entra_em_reasoning_e_nao_no_fast(self):
        auto_pool = [
            _cp_row(
                "moonshotai/kimi-k3.1-pro",
                tier1_fast=50.0,
                tier3_frontier=60.0,
                reasoning=75.0,
                geral=60.0,
            )
        ]
        ladders = de._build_diverse_tier_ladders(auto_pool, [])
        modelos = {g: [e["model"] for e in ladders.get(g, [])] for g in de.AUTO_TIER_KEYS}
        self.assertIn("moonshotai/kimi-k3.1-pro", modelos["group/reasoning"])
        self.assertNotIn("moonshotai/kimi-k3.1-pro", modelos["group/fast"])
        self.assertNotIn("moonshotai/kimi-k3.1-pro", modelos["group/frontier"])
        self.assertNotIn("moonshotai/kimi-k3.1-pro", modelos["group/code"])

    def test_tier_com_apenas_um_modelo_acima_70_recebe_piso_de_saude(self):
        auto_pool = [
            _cp_row(
                "stepfun-ai/step-5-preview",
                tier1_fast=50.0,
                tier2_balanced=60.0,
                tier3_frontier=80.0,
                reasoning=80.0,
                geral=60.0,
            )
        ]
        # Modelo em quarentena comportamental ativa: candidato a completar o piso de saude
        fb_pool = [
            _cp_row(
                "nvidia/nemotron-3.5-lightning",
                tier1_fast=90.0,
                tier2_balanced=60.0,
                tier3_frontier=85.0,
                reasoning=60.0,
                geral=60.0,
                latency_ms=200,
            )
        ]
        de.save_quarantine(
            self.scratch,
            {
                "nvidia/nemotron-3.5-lightning": {
                    "model": "nvidia/nemotron-3.5-lightning",
                    "provider": "nexusmind_openai",
                    "reason": "loop_comportamental: developer__shell x30",
                    "httpStatus": None,
                    "strikes": 1,
                    "untilTs": time.time() + 3600,
                }
            },
        )
        ladders = de._build_diverse_tier_ladders(auto_pool, [], behavioral_fallback_pool=fb_pool)
        frontier = ladders.get("group/frontier", [])
        self.assertGreaterEqual(len(frontier), 2, f"frontier abaixo do piso de 2: {frontier}")
        frontier_models = [e["model"] for e in frontier]
        self.assertIn("stepfun-ai/step-5-preview", frontier_models)
        self.assertTrue(any(e.get("degradado") is True for e in frontier), f"esperado degradado=True: {frontier}")


class _FakeResp:
    def __init__(self, payload: bytes) -> None:
        self._payload = payload

    def read(self) -> bytes:
        return self._payload

    def __enter__(self):
        return self

    def __exit__(self, *args):
        return False


def _tc_payload() -> bytes:
    return json.dumps(
        {
            "choices": [
                {
                    "message": {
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
                }
            ]
        }
    ).encode("utf-8")


def _ms_payloads() -> list[bytes]:
    p1 = json.dumps(
        {
            "choices": [
                {
                    "message": {
                        "role": "assistant",
                        "content": None,
                        "tool_calls": [
                            {"id": "c1", "type": "function", "function": {"name": "get_ticket_info", "arguments": json.dumps({"ticket_id": "TK-42"})}}
                        ],
                    }
                }
            ]
        }
    ).encode("utf-8")
    p2 = json.dumps(
        {
            "choices": [
                {
                    "message": {
                        "role": "assistant",
                        "content": None,
                        "tool_calls": [
                            {"id": "c2", "type": "function", "function": {"name": "confirm_ticket_update", "arguments": json.dumps({"ticket_id": "TK-42", "code": "OK-991"})}}
                        ],
                    }
                }
            ]
        }
    ).encode("utf-8")
    p3 = json.dumps({"choices": [{"message": {"role": "assistant", "content": "feito."}}]}).encode("utf-8")
    return [p1, p2, p3]


class TestQualifySingleModelPorTier(_Base):
    def _qualify(self, canned: dict[str, float]):
        base = "http://mock-upstream.local"
        tok = "local-probe-val"
        with patch.object(
            de,
            "probe_tool_calling",
            return_value={
                "online": True,
                "toolCallOk": True,
                "toolCallRate": 1.0,
                "schemaFidelity": 1.0,
                "latencyMs": 5000,
                "error": None,
            },
        ), patch.object(
            de,
            "probe_agentic_multistep",
            return_value={"ok": True, "stepsCompleted": 3, "latencyMs": 15000, "error": None},
        ), patch.object(
            de,
            "score_for_tier",
            side_effect=lambda model, tier, *a, **k: float(canned.get(tier, 60.0)),
        ):
            return de.qualify_single_model(
                "moonshotai/kimi-k3.1-pro",
                "nexusmind_openai",
                buzz_dir=self.buzz_dir,
                upstream_base=base,
                key_override=tok,
            )

    def test_aprova_por_reasoning_75_com_geral_60_e_qualified_tiers_citam_o_tier(self):
        q = self._qualify(
            {
                "geral": 60.0,
                "tier1_fast": 50.0,
                "tier2_balanced": 60.0,
                "tier3_frontier": 60.0,
                "reasoning": 75.0,
                "decision": 60.0,
            }
        )
        self.assertTrue(q["evalApproved"], q)
        self.assertEqual(q["evalScore"], 75.0)
        self.assertEqual(q["tierScores"]["geral"], 60.0)
        self.assertEqual(q["tierScores"]["reasoning"], 75.0)
        self.assertIn("group/reasoning", q["qualifiedTiers"])
        self.assertNotIn("group/fast", q["qualifiedTiers"])
        self.assertNotIn("group/frontier", q["qualifiedTiers"])
        self.assertNotIn("group/code", q["qualifiedTiers"])

    def test_reprovado_quando_todos_os_tiers_estao_abaixo_de_70(self):
        q = self._qualify(
            {
                "geral": 90.0,
                "tier1_fast": 60.0,
                "tier2_balanced": 60.0,
                "tier3_frontier": 60.0,
                "reasoning": 69.0,
                "decision": 60.0,
            }
        )
        self.assertFalse(q["evalApproved"], q)
        self.assertEqual(q["evalScore"], 69.0)
        self.assertEqual(q["qualifiedTiers"], [])
        self.assertIn("score_below_threshold (69.0 < 70.0)", q["error"])

if __name__ == "__main__":
    unittest.main()
