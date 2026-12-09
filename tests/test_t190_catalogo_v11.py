"""T190 — Gerador Python (scripts/sync_providers.py) emite contrato v1.1 (T176b) com paridade Goose.

Todos os testes rodam exclusivamente em diretórios temporários (tmp_path),
sem nunca tocar ~/.pi/, ~/.config/goose/ ou ~/Library/.
"""

import json
import sys
from pathlib import Path

SCRIPTS_DIR = Path(__file__).resolve().parent.parent / "scripts"
if str(SCRIPTS_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPTS_DIR))

import sync_providers  # noqa: E402

VERDADE_PATH = Path("/Users/heltonfraga/.buzz/PLANS/pi-auditoria/verdade-grupos/VERDADE_POR_GRUPO.json")
GW = sync_providers.GATEWAY_ORIGIN_DEFAULT


def test_t190_verdade_por_grupo_emits_v11_contract_and_goose_chat_parity(tmp_path, monkeypatch):
    """VERDADE_POR_GRUPO.json gera catalog.json v1.1 com APIs, baseUrls, authEnvVars, tipos e paridade Goose nos modelos chat."""
    assert VERDADE_PATH.exists(), f"Fixture ausente: {VERDADE_PATH}"
    verdade = json.loads(VERDADE_PATH.read_text(encoding="utf-8"))

    pi_dir = tmp_path / "pi-agent"
    goose_dir = tmp_path / "goose" / "custom_providers"
    secrets_path = tmp_path / "goose" / "secrets.yaml"
    monkeypatch.setenv("PI_CODING_AGENT_DIR", str(pi_dir))

    payload = {
        "effectiveKeys": {
            "nexusmind_gemini": "sk-t190-gemini-fixture-0123456789",
            "nexusmind_antigravity": "sk-t190-anti-fixture-0123456789",
            "nexusmind_anthropic": "sk-t190-claude-fixture-0123456789",
            "nexusmind_openai": "sk-t190-openai-fixture-0123456789",
            "nexusmind_grok": "sk-t190-grok-fixture-0123456789",
        },
        "providers": [
            {"id": "nexusmind_gemini", "groupName": "Gemini-Saldo", "platform": "gemini", "display_name": "NexusMind Gemini-Saldo", "engine": "openai", "api_key_env": "GEMINI_API_KEY", "base_url": f"{GW}/v1"},
            {"id": "nexusmind_antigravity", "groupName": "Antigravity-Saldo", "platform": "antigravity", "display_name": "NexusMind Antigravity-Saldo", "engine": "openai", "api_key_env": "ANTIGRAVITY_API_KEY", "base_url": f"{GW}/v1"},
            {"id": "nexusmind_anthropic", "groupName": "Saldo Claude", "platform": "anthropic", "display_name": "NexusMind Saldo Claude", "engine": "anthropic", "api_key_env": "ANTHROPIC_API_KEY", "base_url": GW},
            {"id": "nexusmind_openai", "groupName": "Saldo OpenAI", "platform": "openai", "display_name": "NexusMind Saldo OpenAI", "engine": "openai", "api_key_env": "OPENAI_API_KEY", "base_url": f"{GW}/v1"},
            {"id": "nexusmind_grok", "groupName": "Grok", "platform": "grok", "display_name": "NexusMind Grok", "engine": "openai", "api_key_env": "GROK_API_KEY", "base_url": f"{GW}/v1"},
        ],
        "groupModels": {
            "nexusmind_gemini": verdade["Gemini-Saldo(30)"]["ids"],
            "nexusmind_antigravity": verdade["Antigravity-Saldo(24)"]["ids"],
            "nexusmind_anthropic": verdade["Saldo Claude(16)"]["ids"],
            "nexusmind_openai": verdade["Saldo OpenAI(17)"]["ids"],
            "nexusmind_grok": verdade["Grok(25)"]["ids"],
        },
        "includeRouter": False,
    }

    res = sync_providers.sync_providers_to_disk(
        payload,
        goose_dir=str(goose_dir),
        secrets_path=str(secrets_path),
        pi_dir=str(pi_dir),
        update_keychain=False,
    )

    catalog = json.loads((pi_dir / "packages" / "nexusmind" / "catalog.json").read_text(encoding="utf-8"))
    assert catalog["version"] == "1.1"
    by_id = {p["id"]: p for p in catalog["providers"]}

    expected = {
        "nexusmind_gemini": ("google-generative-ai", f"{GW}/v1beta", ["NEXUSMIND_GEMINI_SALDO_API_KEY", "NEXUSMIND_API_KEY"], 33, 18),
        "nexusmind_antigravity": ("google-generative-ai", f"{GW}/antigravity/v1beta", ["NEXUSMIND_ANTIGRAVITY_SALDO_API_KEY", "NEXUSMIND_API_KEY"], 64, 2),
        "nexusmind_anthropic": ("anthropic-messages", GW, ["NEXUSMIND_SALDO_CLAUDE_API_KEY", "NEXUSMIND_API_KEY"], 18, 0),
        "nexusmind_openai": ("openai-responses", f"{GW}/v1", ["NEXUSMIND_SALDO_OPENAI_API_KEY", "NEXUSMIND_API_KEY"], 45, 6),
        "nexusmind_grok": ("openai-completions", f"{GW}/v1", ["NEXUSMIND_GROK_API_KEY", "NEXUSMIND_API_KEY"], 19, 6),
    }

    for pid, (exp_api, exp_base, exp_env, exp_chat, exp_non_chat) in expected.items():
        prov = by_id[pid]
        assert prov["api"] == exp_api
        assert prov["baseUrl"] == exp_base
        assert prov["authEnvVars"] == exp_env

        chat_models = [m for m in prov["models"] if m["type"] == "chat"]
        non_chat_models = [m for m in prov["models"] if m["type"] != "chat"]
        assert len(chat_models) == exp_chat, f"{pid}: chat={len(chat_models)} != {exp_chat}"
        assert len(non_chat_models) == exp_non_chat, f"{pid}: non_chat={len(non_chat_models)} != {exp_non_chat}"

        # Nenhum modelo deve receber thinkingLevelMap inventado a partir de sufixos -low/-medium/-high
        for m in prov["models"]:
            assert "thinkingLevelMap" not in m

        # Paridade Goose: mesmos modelos chat do Pi
        goose_cfg = json.loads((goose_dir / f"{pid}.json").read_text(encoding="utf-8"))
        assert [m["name"] for m in goose_cfg["models"]] == [m["id"] for m in chat_models]
        assert res["providers"][pid]["pi_models"] == exp_chat
        assert res["providers"][pid]["goose_models"] == exp_chat
        assert res["providers"][pid]["non_chat_models"] == exp_non_chat

    # Zero credenciais em catalog.json
    raw = (pi_dir / "packages" / "nexusmind" / "catalog.json").read_text(encoding="utf-8")
    assert "sk-t190-" not in raw


def test_t190_antigravity_mixed_gemini_and_claude_override(tmp_path):
    """Antigravity-Saldo com modelos Gemini e Claude emite override anthropic-messages + /antigravity para Claude."""
    pi_dir = tmp_path / "pi-agent"
    goose_dir = tmp_path / "goose" / "custom_providers"
    secrets_path = tmp_path / "goose" / "secrets.yaml"

    payload = {
        "effectiveKeys": {"nexusmind_antigravity": "sk-t190-anti-mixed-0123456789"},
        "providers": [
            {
                "id": "nexusmind_antigravity",
                "groupName": "Antigravity-Saldo",
                "platform": "antigravity",
                "display_name": "NexusMind Antigravity-Saldo",
                "engine": "openai",
                "api_key_env": "ANTIGRAVITY_API_KEY",
                "base_url": f"{GW}/v1",
            }
        ],
        "groupModels": {
            "nexusmind_antigravity": [
                "gemini-2.5-pro",
                "gemini-3-pro-image",
                "claude-sonnet-4-6",
                "claude-opus-4-6-thinking",
            ]
        },
        "includeRouter": False,
    }

    sync_providers.sync_providers_to_disk(
        payload,
        goose_dir=str(goose_dir),
        secrets_path=str(secrets_path),
        pi_dir=str(pi_dir),
        update_keychain=False,
    )

    catalog = json.loads((pi_dir / "packages" / "nexusmind" / "catalog.json").read_text(encoding="utf-8"))
    prov = catalog["providers"][0]
    assert prov["api"] == "google-generative-ai"
    assert prov["baseUrl"] == f"{GW}/antigravity/v1beta"

    by_mid = {m["id"]: m for m in prov["models"]}
    assert "api" not in by_mid["gemini-2.5-pro"]
    assert by_mid["gemini-3-pro-image"]["type"] == "image"
    assert by_mid["claude-sonnet-4-6"]["api"] == "anthropic-messages"
    assert by_mid["claude-sonnet-4-6"]["baseUrl"] == f"{GW}/antigravity"
    assert by_mid["claude-opus-4-6-thinking"]["api"] == "anthropic-messages"
    assert by_mid["claude-opus-4-6-thinking"]["baseUrl"] == f"{GW}/antigravity"


def test_t190_thinking_level_map_only_from_real_metadata():
    """thinkingLevelMap só é emitido quando há metadados reais; sufixos -low/-medium/-high nunca viram níveis."""
    suffix_model = sync_providers.build_real_catalog_model(
        {"id": "gemini-4-argon-xhigh"},
        platform="antigravity",
    )
    assert suffix_model is not None
    assert "thinkingLevelMap" not in suffix_model

    grok_meta = sync_providers.build_real_catalog_model(
        {"id": "grok-4.20-reasoning", "supportsReasoningEffort": True, "reasoningEfforts": ["low", "high"]},
        platform="grok",
    )
    assert grok_meta is not None
    assert grok_meta["reasoning"] is True
    assert grok_meta["thinkingLevelMap"] == {"minimal": None, "low": "low", "medium": None, "high": "high"}
