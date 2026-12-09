"""Testes T141 — Probe de qualidade de tier/* no Roteador Local (4199) e escadas VIP em fonte única."""
from __future__ import annotations

import json
import sys
from pathlib import Path

SCRIPTS_DIR = Path(__file__).resolve().parents[1] / "scripts"
if str(SCRIPTS_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPTS_DIR))

import local_router as lr  # noqa: E402


def test_t141_probe_quality_tier_cli_calls_local_router_with_tool_calling_payload(monkeypatch, capsys):
    captured: dict = {}

    def fake_local_http_call(host, port, path, method="GET", payload=None, timeout=5.0):
        captured["host"] = host
        captured["port"] = port
        captured["path"] = path
        captured["method"] = method
        captured["payload"] = payload
        captured["timeout"] = timeout
        return {
            "ok": True,
            "status": 200,
            "latency_ms": 420,
            "headers": {
                "x-nexusmind-actual-model": "gemini-4-hydrogen-sonar",
                "x-nexusmind-provider": "nexusmind_antigravity",
            },
            "body": {
                "model": "gemini-4-hydrogen-sonar",
                "choices": [
                    {
                        "finish_reason": "tool_calls",
                        "message": {
                            "tool_calls": [
                                {
                                    "function": {
                                        "name": "check_status",
                                        "arguments": '{"service":"orgfy"}',
                                    }
                                }
                            ]
                        },
                    }
                ],
            },
        }

    monkeypatch.setattr(lr, "_local_http_call", fake_local_http_call)
    monkeypatch.setattr(sys, "argv", ["local_router.py", "--probe-quality-tier", "tier/vip-iris"])

    rc = lr.main()
    assert rc == 0
    assert captured["host"] == lr.DEFAULT_HOST
    assert captured["port"] == lr.DEFAULT_PORT
    assert captured["path"] == "/v1/chat/completions"
    assert captured["method"] == "POST"
    assert captured["payload"]["model"] == "tier/vip-iris"
    assert captured["payload"]["tools"][0]["function"]["name"] == "check_status"

    out = json.loads(capsys.readouterr().out)
    assert out["ok"] is True
    assert out["status"] == 200
    assert out["headers"]["x-nexusmind-actual-model"] == "gemini-4-hydrogen-sonar"


def test_t141_set_manual_tier_ladder_syncs_vip_ladders_to_control_plane_and_policy(tmp_path: Path):
    buzz_dir = tmp_path / ".buzz"
    scratch = buzz_dir / ".scratch"
    scratch.mkdir(parents=True)

    cp_path = scratch / "model-control-plane.json"
    cp_path.write_text(
        json.dumps(
            {
                "tierFallbackGroups": {
                    "group/vip-iris": [
                        {"model": "gemini-4-hydrogen-sonar", "provider": "nexusmind_antigravity"}
                    ],
                    "group/vip-leadership": [
                        {"model": "gemini-4-hydrogen-high", "provider": "nexusmind_antigravity"}
                    ],
                }
            }
        ),
        encoding="utf-8",
    )

    res_iris = lr.set_manual_tier_ladder(
        "tier/vip-iris",
        [
            {"model": "claude-sonnet-4-6", "provider": "nexusmind_anthropic"},
            {"model": "gemini-4-hydrogen-sonar", "provider": "nexusmind_antigravity"},
        ],
        buzz_dir=buzz_dir,
    )
    assert res_iris["ok"] is True
    assert res_iris["group"] == "group/vip-iris"

    res_dir = lr.set_manual_tier_ladder(
        "tier/diretoria",
        [
            {"model": "gemini-4-hydrogen-high", "provider": "nexusmind_antigravity"},
            {"model": "claude-sonnet-4-6", "provider": "nexusmind_anthropic"},
        ],
        buzz_dir=buzz_dir,
    )
    assert res_dir["ok"] is True
    assert res_dir["group"] == "group/vip-leadership"

    cp_after = json.loads(cp_path.read_text(encoding="utf-8"))
    assert [e["model"] for e in cp_after["tierFallbackGroups"]["group/vip-iris"]] == [
        "claude-sonnet-4-6",
        "gemini-4-hydrogen-sonar",
    ]
    assert [e["model"] for e in cp_after["tierFallbackGroups"]["group/vip-leadership"]] == [
        "gemini-4-hydrogen-high",
        "claude-sonnet-4-6",
    ]

    pol_after = json.loads((scratch / "nexusmind-routing-policy.json").read_text(encoding="utf-8"))
    assert [e["model"] for e in pol_after["manualTierLadders"]["group/vip-iris"]] == [
        "claude-sonnet-4-6",
        "gemini-4-hydrogen-sonar",
    ]
    assert [e["model"] for e in pol_after["manualTierLadders"]["group/vip-leadership"]] == [
        "gemini-4-hydrogen-high",
        "claude-sonnet-4-6",
    ]
