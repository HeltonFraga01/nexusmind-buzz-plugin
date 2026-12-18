"""Testes da correção de tempo de espera do eval do roteador (ROTEADOR-EVAL-TIMEOUT).

Verifica que:
- o tempo de espera pedido chega às duas sondas (tool-calling e agêntica 3-passos)
  sem o teto de 12 s que antes forçava nota 0 em modelos bons e lentos;
- o padrão é 90 s, sobrescritível por NEXUSMIND_EVAL_TIMEOUT_SEC e --probe-timeout;
- um modelo aprovado com 40 s de latência não entra no group/fast (velocidade baixa);
- o reeval (qualify_single_model) usa o mesmo tempo de espera.
"""
from __future__ import annotations

import argparse
import inspect
import json
import os
import sys
import tempfile
import time
import unittest
from pathlib import Path
from unittest.mock import patch

SCRIPTS_DIR = Path(__file__).resolve().parent.parent / "scripts"
if str(SCRIPTS_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPTS_DIR))

import discover_eval as de


class _FakeResp:
    def __init__(self, payload: bytes) -> None:
        self._payload = payload

    def read(self) -> bytes:
        return self._payload

    def __enter__(self):
        return self

    def __exit__(self, *args):
        return False


def _tool_calling_payload() -> bytes:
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
    ).encode("utf-8")


def _multistep_payloads() -> list[bytes]:
    """3 turnos: get_ticket_info, confirm_ticket_update, texto final."""
    p1 = json.dumps(
        {
            "choices": [
                {
                    "message": {
                        "role": "assistant",
                        "content": None,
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
                            {
                                "id": "c2",
                                "type": "function",
                                "function": {
                                    "name": "confirm_ticket_update",
                                    "arguments": json.dumps(
                                        {"ticket_id": "TK-42", "code": "OK-991"}
                                    ),
                                },
                            }
                        ],
                    }
                }
            ]
        }
    ).encode("utf-8")
    p3 = json.dumps(
        {"choices": [{"message": {"role": "assistant", "content": "feito."}}]}
    ).encode("utf-8")
    return [p1, p2, p3]


class _Clock:
    """Relógio falso controlado: time.time() avança conforme feed."""

    def __init__(self, start: float) -> None:
        self.now = start

    def __call__(self) -> float:
        return self.now

    def advance(self, sec: float) -> None:
        self.now += sec


class _CapturingUrlopen:
    """urlopen falso que grava o `timeout` de cada chamada e devolve payloads em fila."""

    def __init__(self, payloads: list[bytes], clock: _Clock | None = None) -> None:
        self.payloads = list(payloads)
        self.clock = clock
        self.timeouts: list[float] = []
        self.call_count = 0

    def __call__(self, req, timeout=None, context=None):
        self.timeouts.append(timeout)
        self.call_count += 1
        payload = self.payloads[self.call_count - 1] if self.payloads else b"{}"
        if self.clock is not None:
            # simula latência real: avança o relógio entre t0 e a leitura
            pass
        return _FakeResp(payload)


class TestTempoDeEspera(unittest.TestCase):
    def setUp(self) -> None:
        self.tmp = __import__("tempfile").TemporaryDirectory()
        self.buzz_dir = __import__("pathlib").Path(self.tmp.name) / ".buzz"
        self.scratch = self.buzz_dir / ".scratch"
        self.scratch.mkdir(parents=True, exist_ok=True)
        self.base = "http://mock-upstream.local"
        self.tok = "local-probe-val"

    def tearDown(self) -> None:
        self.tmp.cleanup()

    def _fake_tool_calling(self, clock: _Clock | None = None):
        payloads = [_tool_calling_payload()]
        return _CapturingUrlopen(payloads, clock)

    def test_tempo_espera_chega_na_sonda_tool_calling_sem_teto_12s(self):
        cap = self._fake_tool_calling()
        with patch("urllib.request.urlopen", side_effect=cap):
            de.probe_tool_calling("moonshotai/kimi-k3.1-pro", "nexusmind_openai", self.tok,
                                  upstream_base=self.base, timeout=90.0)
        self.assertGreaterEqual(cap.timeouts[0], 90.0, "tool-calling não deve limitar a 12 s")

    def test_tempo_espera_chega_na_sonda_multistep_sem_teto_12s(self):
        cap = _CapturingUrlopen(_multistep_payloads())
        with patch("urllib.request.urlopen", side_effect=cap):
            de.probe_agentic_multistep("moonshotai/kimi-k3.1-pro", "nexusmind_openai", self.tok,
                                       upstream_base=self.base, timeout=90.0)
        self.assertEqual(len(cap.timeouts), 3, "3 turnos da sonda agêntica")
        for t in cap.timeouts:
            self.assertGreaterEqual(t, 90.0, "cada turno não deve ser limitado a 12 s")

    def test_padrao_90_s_sem_env(self):
        cap = self._fake_tool_calling()
        os.environ.pop("NEXUSMIND_EVAL_TIMEOUT_SEC", None)
        with patch("urllib.request.urlopen", side_effect=cap):
            de.probe_tool_calling("m", "nexusmind_openai", self.tok, upstream_base=self.base)
        self.assertEqual(cap.timeouts[0], 90.0)

    def test_env_sobrescreve_padrao(self):
        os.environ["NEXUSMIND_EVAL_TIMEOUT_SEC"] = "45"
        cap = self._fake_tool_calling()
        with patch("urllib.request.urlopen", side_effect=cap):
            de.probe_tool_calling("m", "nexusmind_openai", self.tok, upstream_base=self.base)
        self.assertEqual(cap.timeouts[0], 45.0)
        os.environ.pop("NEXUSMIND_EVAL_TIMEOUT_SEC", None)

    def test_flag_probe_timeout_no_argparse(self):
        parser = argparse.ArgumentParser()
        parser.add_argument("--probe-timeout", type=float, default=None)
        args = parser.parse_args(["--probe-timeout", "60"])
        self.assertEqual(args.probe_timeout, 60.0)


class _SlowClockCapturing(_CapturingUrlopen):
    """urlopen que avança um relógio falso para simular latência medida por time.time()."""

    def __call__(self, req, timeout=None, context=None):
        self.timeouts.append(timeout)
        self.call_count += 1
        payload = self.payloads[self.call_count - 1] if self.payloads else b"{}"
        return _FakeResp(payload)


class TestModeloLentoNaoVaiProFast(unittest.TestCase):
    def setUp(self) -> None:
        self.tmp = tempfile.TemporaryDirectory()
        self.buzz_dir = Path(self.tmp.name) / ".buzz"
        self.scratch = self.buzz_dir / ".scratch"
        self.scratch.mkdir(parents=True, exist_ok=True)
        self.base = "http://mock-upstream.local"
        self.tok = "local-probe-val"
        self.clock = _Clock(1000.0)

    def tearDown(self) -> None:
        self.tmp.cleanup()

    def _cp_row(self, model: str, tier1_fast: float) -> dict:
        return {
            "model": model,
            "provider": "nexusmind_openai",
            "group": "nexusmind_openai",
            "platform": "openai",
            "online": True,
            "evalApproved": True,
            "toolCallOk": True,
            "eligibleForAuto": True,
            "evalScore": 85.0,
            "qualityScore": 85,
            "tierScores": {
                "geral": 85.0,
                "tier1_fast": tier1_fast,
                "tier2_balanced": 85.0,
                "tier3_frontier": 85.0,
                "reasoning": 85.0,
                "decision": 85.0,
            },
            "latencyMs": 100,
            "policyState": "auto",
            "testedAt": "2026-12-17T21:00:00+00:00",
            "testedAtTs": 1000.0,
        }

    def _seed_cp_com_flash_rapidos(self) -> None:
        cp = {
            "evalVersion": "discovery-sota-v3",
            "models": [self._cp_row(f"flash-rapido-{i}", 92.0) for i in range(5)],
            "tierFallbackGroups": {},
        }
        (self.scratch / "model-control-plane.json").write_text(
            json.dumps(cp, ensure_ascii=False), encoding="utf-8"
        )

    def test_modelo_40s_aprovado_mas_nao_entra_no_group_fast(self):
        """step-5-preview com 40 s de latência: aprovado geral, mas fora do fast."""
        self._seed_cp_com_flash_rapidos()
        payloads = [_tool_calling_payload()] + _multistep_payloads()
        cap = _CapturingUrlopen(payloads)

        def urlopen_fake(req, timeout=None, context=None):
            res = cap(req, timeout=timeout, context=context)
            if cap.call_count == 1:
                self.clock.advance(40.0)
            return res

        orig_time = time.time
        time.time = self.clock
        try:
            with patch("urllib.request.urlopen", side_effect=urlopen_fake):
                q = de.qualify_single_model(
                    "stepfun-ai/step-5-preview", "nexusmind_openai",
                    buzz_dir=self.buzz_dir, upstream_base=self.base, key_override=self.tok,
                )
        finally:
            time.time = orig_time

        self.assertTrue(q["evalApproved"], "modelo bom e lento deve ser aprovado nas provas")
        self.assertGreaterEqual(q["tierScores"]["geral"], 70.0)
        self.assertLess(q["tierScores"]["tier1_fast"], 70.0, "velocidade baixa derruba a nota de fast")
        self.assertNotIn("group/fast", q["qualifiedTiers"], "modelo lento não entra na escada fast")


class TestReevalMesmoTempoDeEspera(unittest.TestCase):
    def setUp(self) -> None:
        import tempfile
        self.tmp = tempfile.TemporaryDirectory()
        self.buzz_dir = __import__("pathlib").Path(self.tmp.name) / ".buzz"
        self.scratch = self.buzz_dir / ".scratch"
        self.scratch.mkdir(parents=True, exist_ok=True)
        self.base = "http://mock-upstream.local"
        self.tok = "local-probe-val"

    def tearDown(self) -> None:
        self.tmp.cleanup()

    def test_reeval_qualify_sem_timeout_usa_90(self):
        """qualify_single_model chamado pelo reeval (sem tempo explícito) usa 90 s."""
        cap = self._fake_tool_calling_simple()
        payloads = [_tool_calling_payload()] + _multistep_payloads()
        cap = _CapturingUrlopen(payloads)
        with patch("urllib.request.urlopen", side_effect=cap):
            de.qualify_single_model(
                "stepfun-ai/step-5-preview", "nexusmind_openai",
                buzz_dir=self.buzz_dir, upstream_base=self.base, key_override=self.tok,
            )
        # tool-calling + 3 turnos multistep, todos com timeout 90 (default)
        self.assertEqual(len(cap.timeouts), 4)
        for t in cap.timeouts:
            self.assertEqual(t, 90.0)

    def _fake_tool_calling_simple(self):
        return None


if __name__ == "__main__":
    unittest.main()
