"""Testes de regressão T212: grupo nexusmind_gemini (Gemini-Saldo) e seleção por catálogo no roteador local."""
from __future__ import annotations

import json
import sys
from pathlib import Path

SCRIPTS_DIR = Path(__file__).resolve().parent.parent / "scripts"
if str(SCRIPTS_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPTS_DIR))

import local_router as lr  # noqa: E402


def _write_auth(buzz_dir: Path, keys: dict[str, str]) -> None:
    auth_path = buzz_dir / ".pi" / "auth.json"
    auth_path.parent.mkdir(parents=True, exist_ok=True)
    payload = {pid: {"type": "api_key", "key": val} for pid, val in keys.items() if val}
    auth_path.write_text(json.dumps(payload, indent=2), encoding="utf-8")


def _write_control_plane(buzz_dir: Path, payload: dict) -> None:
    cp_path = buzz_dir / ".scratch" / "model-control-plane.json"
    cp_path.parent.mkdir(parents=True, exist_ok=True)
    cp_path.write_text(json.dumps(payload, indent=2), encoding="utf-8")


def _write_routing_policy(buzz_dir: Path, payload: dict) -> None:
    pol_path = buzz_dir / ".scratch" / "nexusmind-routing-policy.json"
    pol_path.parent.mkdir(parents=True, exist_ok=True)
    pol_path.write_text(json.dumps(payload, indent=2), encoding="utf-8")


def test_t212_a_nexusmind_gemini_in_canonical_group_keys(tmp_path: Path) -> None:
    """(a) nexusmind_gemini está em CANONICAL_GROUP_KEYS e sua chave é carregada de auth.json."""
    assert "nexusmind_gemini" in lr.CANONICAL_GROUP_KEYS
    _write_auth(
        tmp_path,
        {
            "nexusmind_openai": "sk-openai",
            "nexusmind_anthropic": "sk-anth",
            "nexusmind_antigravity": "sk-ag",
            "nexusmind_grok": "sk-grok",
            "nexusmind_gemini": "sk-gemini",
        },
    )
    loaded = lr.load_api_keys(tmp_path)
    assert loaded["nexusmind_gemini"] == "sk-gemini"
    assert loaded["nexusmind_openai"] == "sk-openai"
    assert loaded["nexusmind_antigravity"] == "sk-ag"


def test_t212_b_gemini_concrete_model_prefers_nexusmind_gemini_with_key(tmp_path: Path) -> None:
    """(b) resolve_candidates('gemini-3.5-flash') tem nexusmind_gemini como 1º candidato quando há chave."""
    _write_auth(
        tmp_path,
        {
            "nexusmind_openai": "sk-openai",
            "nexusmind_antigravity": "sk-ag",
            "nexusmind_gemini": "sk-gemini",
        },
    )
    _write_control_plane(
        tmp_path,
        {
            "models": [
                {
                    "model": "gemini-3.5-flash",
                    "provider": "nexusmind_antigravity",
                    "providers": ["nexusmind_antigravity", "nexusmind_gemini"],
                    "online": True,
                    "evalApproved": True,
                }
            ],
            "tierFallbackGroups": {
                "group/code": [
                    {"model": "gpt-5", "provider": "nexusmind_openai"},
                ]
            },
        },
    )

    state = lr.RouterState(buzz_dir=tmp_path)
    cands = state.resolve_candidates("gemini-3.5-flash")
    assert len(cands) >= 2
    assert cands[0] == {"model": "gemini-3.5-flash", "provider": "nexusmind_gemini"}
    assert cands[1] == {"model": "gemini-3.5-flash", "provider": "nexusmind_antigravity"}

    # Também funciona para gemma* quando não está no catálogo (fallback para infer_provider)
    gemma_cands = state.resolve_candidates("gemma-3-27b-it")
    assert gemma_cands[0] == {"model": "gemma-3-27b-it", "provider": "nexusmind_gemini"}


def test_t212_c_without_gemini_key_falls_back_to_antigravity(tmp_path: Path) -> None:
    """(c) sem a chave gemini, o 1º candidato é o antigravity e nexusmind_gemini não entra na lista."""
    _write_auth(
        tmp_path,
        {
            "nexusmind_openai": "sk-openai",
            "nexusmind_antigravity": "sk-ag",
        },
    )
    _write_control_plane(
        tmp_path,
        {
            "models": [
                {
                    "model": "gemini-3.5-flash",
                    "provider": "nexusmind_gemini",
                    "providers": ["nexusmind_gemini", "nexusmind_antigravity"],
                    "online": True,
                    "evalApproved": True,
                }
            ],
            "tierFallbackGroups": {
                "group/code": [
                    {"model": "gpt-5", "provider": "nexusmind_openai"},
                ]
            },
        },
    )

    state = lr.RouterState(buzz_dir=tmp_path)
    assert state.api_keys["nexusmind_gemini"] == ""
    cands = state.resolve_candidates("gemini-3.5-flash")
    assert cands[0] == {"model": "gemini-3.5-flash", "provider": "nexusmind_antigravity"}
    assert all(c["provider"] != "nexusmind_gemini" for c in cands)

    # Mesmo fora do catálogo, sem chave gemini cai para antigravity (e não inclui provedor sem chave)
    uncataloged = state.resolve_candidates("gemini-3.9-flash-preview")
    assert uncataloged[0] == {"model": "gemini-3.9-flash-preview", "provider": "nexusmind_antigravity"}
    assert all(c["provider"] != "nexusmind_gemini" for c in uncataloged)


def test_t212_d_other_providers_and_antigravity_rules_preserved(tmp_path: Path) -> None:
    """(d) gpt-5, claude-sonnet-4-6 e grok-4 mantêm o provedor de hoje; antigravity mantém suas regras."""
    assert lr.infer_provider("gpt-5") == "nexusmind_openai"
    assert lr.infer_provider("claude-sonnet-4-6") == "nexusmind_anthropic"
    assert lr.infer_provider("grok-4") == "nexusmind_grok"
    assert lr.infer_provider("gemini-3.5-flash") == "nexusmind_gemini"
    assert lr.infer_provider("gemma-3-27b") == "nexusmind_gemini"
    assert lr.infer_provider("antigravity-pro") == "nexusmind_antigravity"
    assert lr.infer_provider("claude-sonnet-4-thinking") == "nexusmind_antigravity"
    assert lr.infer_provider("tab_flash_lite") == "nexusmind_antigravity"
    assert lr.infer_provider("gpt-oss-120b") == "nexusmind_antigravity"

    _write_auth(
        tmp_path,
        {
            "nexusmind_openai": "sk-openai",
            "nexusmind_anthropic": "sk-anth",
            "nexusmind_antigravity": "sk-ag",
            "nexusmind_grok": "sk-grok",
            "nexusmind_gemini": "sk-gemini",
        },
    )
    _write_routing_policy(tmp_path, {"vipPolicy": {"autoProtectAnthropic": False}})

    state = lr.RouterState(buzz_dir=tmp_path)
    assert state.resolve_candidates("gpt-5")[0] == {"model": "gpt-5", "provider": "nexusmind_openai"}
    assert state.resolve_candidates("claude-sonnet-4-6")[0] == {
        "model": "claude-sonnet-4-6",
        "provider": "nexusmind_anthropic",
    }
    assert state.resolve_candidates("grok-4")[0] == {"model": "grok-4", "provider": "nexusmind_grok"}


def test_t212_e_tier_code_unchanged_and_default_ladder_uses_gemini(tmp_path: Path) -> None:
    """(e) tier ('tier/code') não muda; escada padrão sem control plane usa nexusmind_gemini."""
    _write_auth(
        tmp_path,
        {
            "nexusmind_openai": "sk-openai",
            "nexusmind_antigravity": "sk-ag",
            "nexusmind_gemini": "sk-gemini",
        },
    )

    # Sem control plane: escada padrão usa nexusmind_gemini para gemini-2.5-flash e gemini-4-hydrogen-high
    empty_state = lr.RouterState(buzz_dir=tmp_path)
    default_cands = empty_state.resolve_candidates("tier/code")
    by_model = {c["model"]: c["provider"] for c in default_cands}
    assert by_model.get("gemini-2.5-flash") == "nexusmind_gemini"
    assert by_model.get("gemini-4-hydrogen-high") == "nexusmind_gemini"

    # Com control plane populado: tier/code preserva exatamente a escada configurada
    _write_control_plane(
        tmp_path,
        {
            "tierFallbackGroups": {
                "group/code": [
                    {"model": "codex-auto-review", "provider": "nexusmind_openai"},
                    {"model": "nvidia/nemotron-3.5-super-vl-120b-a12b", "provider": "nexusmind_openai"},
                    {"model": "gemini-3.5-flash", "provider": "nexusmind_gemini"},
                ]
            }
        },
    )
    state = lr.RouterState(buzz_dir=tmp_path)
    tier_cands = state.resolve_candidates("tier/code")
    assert [c["model"] for c in tier_cands] == [
        "codex-auto-review",
        "nvidia/nemotron-3.5-super-vl-120b-a12b",
        "gemini-3.5-flash",
    ]
    assert [c["provider"] for c in tier_cands] == [
        "nexusmind_openai",
        "nexusmind_openai",
        "nexusmind_gemini",
    ]
