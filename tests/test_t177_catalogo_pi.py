"""T177 — Catálogo completo de modelos, instalação correta do pacote Pi e paridade Goose.

Todos os testes rodam exclusivamente em diretórios temporários (tmp_path),
sem nunca tocar ~/.pi/, ~/.config/goose/ ou ~/Library/.
"""

import json
import os
import stat
import sys
from pathlib import Path

SCRIPTS_DIR = Path(__file__).resolve().parent.parent / "scripts"
if str(SCRIPTS_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPTS_DIR))

import sync_providers  # noqa: E402


# Fixture baseada na verdade medida em VERDADE_POR_GRUPO.json:
# 5 grupos da conta do usuário (Gemini-Saldo 51, Grok 25, Saldo Claude 18, Antigravity-Saldo 66, Saldo OpenAI 51)
FIVE_GROUPS_COUNTS = {
    "nexusmind_gemini": ("Gemini-Saldo", "gemini", 51, "openai-completions", "https://api.nexusmind.digital/v1"),
    "nexusmind_grok": ("Grok", "grok", 25, "openai-completions", "https://api.nexusmind.digital/v1"),
    "nexusmind_anthropic": ("Saldo Claude", "anthropic", 18, "anthropic-messages", "https://api.nexusmind.digital"),
    "nexusmind_antigravity": ("Antigravity-Saldo", "antigravity", 66, "openai-completions", "https://api.nexusmind.digital/v1"),
    "nexusmind_openai": ("Saldo OpenAI", "openai", 51, "openai-completions", "https://api.nexusmind.digital/v1"),
}


def _make_five_group_payload(omit_gemini_secret: bool = False):
    providers = []
    effective_keys = {}
    group_models = {}
    for pid, (group_name, platform, count, pi_api, pi_base) in FIVE_GROUPS_COUNTS.items():
        models = [f"{platform}-model-{i:02d}" for i in range(1, count + 1)]
        if omit_gemini_secret and pid == "nexusmind_gemini":
            key_val = ""
            group_models[pid] = []
        else:
            key_val = f"sk-test-fixture-{pid}-0123456789abcdef"
            group_models[pid] = models
        effective_keys[pid] = key_val
        providers.append(
            {
                "id": pid,
                "groupName": group_name,
                "engine": "anthropic" if platform == "anthropic" else "openai",
                "api_key_env": f"{platform.upper()}_API_KEY",
                "base_url": "https://api.nexusmind.digital" if platform == "anthropic" else "https://api.nexusmind.digital/v1",
                "display_name": f"NexusMind {group_name}",
                "description": f"Grupo {group_name}",
                "default_ctx": 200000,
                "default_out": 8192,
                "default_model": models[0],
                "pi_api": pi_api,
                "pi_baseUrl": pi_base,
                "platform": platform,
                "rate_multiplier": 1.0,
                "enabled": bool(key_val),
                "has_active_key": True,
            }
        )
    return {
        "effectiveKeys": effective_keys,
        "providers": providers,
        "groupModels": group_models,
        "includeRouter": True,
    }


def _make_tmp_dirs(monkeypatch, tmp_path: Path):
    pi_dir = tmp_path / "pi-agent"
    goose_dir = tmp_path / "goose-config"
    goose_custom = goose_dir / "custom_providers"
    goose_secrets = goose_dir / "secrets.yaml"
    monkeypatch.setenv("PI_CODING_AGENT_DIR", str(pi_dir))
    return pi_dir, goose_custom, goose_secrets


def test_five_groups_full_catalog_pi_and_goose_parity(tmp_path, monkeypatch):
    """5 grupos com 51/25/18/66/51 modelos entram completos no Pi catalog.json e no Goose (>40 sem corte)."""
    pi_dir, goose_custom, goose_secrets = _make_tmp_dirs(monkeypatch, tmp_path)
    payload = _make_five_group_payload(omit_gemini_secret=False)

    res = sync_providers.sync_providers_to_disk(
        payload,
        goose_dir=str(goose_custom),
        secrets_path=str(goose_secrets),
        pi_dir=str(pi_dir),
        update_keychain=False,
    )

    # 1. catalog.json dentro de <pi>/packages/nexusmind/catalog.json
    catalog_path = pi_dir / "packages" / "nexusmind" / "catalog.json"
    assert catalog_path.exists()
    catalog = json.loads(catalog_path.read_text(encoding="utf-8"))
    assert catalog["version"] == 1
    assert catalog["source"].startswith("nexusmind-buzz-plugin@")
    assert "generatedAt" in catalog

    by_id = {p["id"]: p for p in catalog["providers"]}
    for pid, (_name, platform, expected_count, expected_api, expected_base) in FIVE_GROUPS_COUNTS.items():
        assert pid in by_id, f"provedor {pid} ausente em catalog.json"
        prov = by_id[pid]
        assert prov["api"] == expected_api
        assert prov["baseUrl"] == expected_base
        assert len(prov["models"]) == expected_count
        # Garante que não houve mistura de grupos
        assert all(m["id"].startswith(f"{platform}-model-") for m in prov["models"])
        # Sem campos inventados quando não há fonte real
        for m in prov["models"]:
            assert "contextWindow" not in m
            assert "maxTokens" not in m
            assert "cost" not in m

    # Roteador local com tiers virtuais mostrando modelo real
    assert "nexusmind_router" in by_id
    router_prov = by_id["nexusmind_router"]
    assert router_prov["api"] == "openai-completions"
    assert router_prov["baseUrl"] == f"http://{sync_providers.LOCAL_ROUTER_HOST}:4199/v1"
    assert len(router_prov["models"]) == len(sync_providers.VIRTUAL_TIER_SPECS)
    assert all(m.get("tier") for m in router_prov["models"])

    # 2. ZERO chaves de API em catalog.json
    raw_catalog = catalog_path.read_text(encoding="utf-8")
    assert "sk-test-fixture-" not in raw_catalog
    assert "apiKey" not in raw_catalog

    # 3. Chaves SOMENTE em auth.json com permissão 0600
    auth_path = pi_dir / "auth.json"
    assert auth_path.exists()
    assert stat.S_IMODE(os.stat(auth_path).st_mode) == 0o600
    auth_data = json.loads(auth_path.read_text(encoding="utf-8"))
    for pid in FIVE_GROUPS_COUNTS:
        assert auth_data[pid]["type"] == "api_key"
        assert auth_data[pid]["key"] == f"sk-test-fixture-{pid}-0123456789abcdef"

    # 4. Paridade Goose: sem teto arbitrário de 40 modelos (Antigravity=66, Gemini=51, OpenAI=51)
    assert sync_providers.GOOSE_MAX_MODELS_PER_GROUP is None
    for pid, (_name, _platform, expected_count, _api, _base) in FIVE_GROUPS_COUNTS.items():
        gfile = goose_custom / f"{pid}.json"
        assert gfile.exists(), f"Goose custom provider {pid}.json ausente"
        gdata = json.loads(gfile.read_text(encoding="utf-8"))
        assert len(gdata["models"]) == expected_count
        assert res["providers"][pid]["pi_models"] == expected_count
        assert res["providers"][pid]["goose_models"] == expected_count


def test_missing_local_secret_emits_clear_warning_and_save_key_works(tmp_path, monkeypatch):
    """Grupo sem segredo local (ex: Gemini-Saldo) emite aviso claro em vez de 0 silencioso."""
    pi_dir, goose_custom, goose_secrets = _make_tmp_dirs(monkeypatch, tmp_path)
    payload = _make_five_group_payload(omit_gemini_secret=True)

    res = sync_providers.sync_providers_to_disk(
        payload,
        goose_dir=str(goose_custom),
        secrets_path=str(goose_secrets),
        pi_dir=str(pi_dir),
        update_keychain=False,
    )
    warnings = res.get("warnings", [])
    gemini_warnings = [w for w in warnings if w.get("provider_id") == "nexusmind_gemini"]
    assert len(gemini_warnings) == 1
    assert gemini_warnings[0]["code"] == "missing_local_secret"
    assert "chave Gemini-Saldo sem segredo neste computador" in gemini_warnings[0]["message"]

    # Colar a chave uma vez grava em auth.json 0600 sem imprimir o valor
    secret_val = "sk-gemini-pasted-secret-9999999999"
    saved = sync_providers.save_group_key_to_auth("nexusmind_gemini", secret_val, pi_dir=str(pi_dir))
    assert saved["ok"] is True
    assert secret_val not in json.dumps(saved)
    auth_path = pi_dir / "auth.json"
    assert stat.S_IMODE(os.stat(auth_path).st_mode) == 0o600
    auth_data = json.loads(auth_path.read_text(encoding="utf-8"))
    assert auth_data["nexusmind_gemini"] == {"type": "api_key", "key": secret_val}


def test_settings_json_preserves_existing_packages_and_repairs_invalid_default_model(tmp_path, monkeypatch):
    """settings.json preserva OrgFy/outros campos, adiciona ./packages/nexusmind e repara defaultModel inválido."""
    pi_dir, goose_custom, goose_secrets = _make_tmp_dirs(monkeypatch, tmp_path)
    pi_dir.mkdir(parents=True, exist_ok=True)
    settings_path = pi_dir / "settings.json"
    settings_path.write_text(
        json.dumps(
            {
                "theme": "dark",
                "packages": ["./packages/orgfy-bridge", "npm:some-other-pkg"],
                "defaultProvider": "nexusmind_anthropic",
                "defaultModel": "claude-inexistente-999",
                "customFlag": True,
            },
            indent=2,
        ),
        encoding="utf-8",
    )

    payload = _make_five_group_payload(omit_gemini_secret=False)
    res = sync_providers.sync_providers_to_disk(
        payload,
        goose_dir=str(goose_custom),
        secrets_path=str(goose_secrets),
        pi_dir=str(pi_dir),
        update_keychain=False,
    )

    updated = json.loads(settings_path.read_text(encoding="utf-8"))
    assert updated["theme"] == "dark"
    assert updated["customFlag"] is True
    assert "./packages/orgfy-bridge" in updated["packages"]
    assert "npm:some-other-pkg" in updated["packages"]
    assert "./packages/nexusmind" in updated["packages"]
    assert updated["defaultModel"] == "anthropic-model-01"
    assert len(res["default_model_repairs"]) == 1
    assert res["default_model_repairs"][0]["old_model"] == "claude-inexistente-999"
    assert res["default_model_repairs"][0]["new_model"] == "anthropic-model-01"


def test_models_json_migration_removes_nexusmind_with_backup_and_preserves_third_parties(tmp_path, monkeypatch):
    """Migração de models.json cria backup datado, remove nexusmind_* e preserva provedores de terceiros."""
    pi_dir, goose_custom, goose_secrets = _make_tmp_dirs(monkeypatch, tmp_path)
    pi_dir.mkdir(parents=True, exist_ok=True)
    models_path = pi_dir / "models.json"
    models_path.write_text(
        json.dumps(
            {
                "providers": {
                    "nexusmind_openai": {"api": "openai-compatible", "apiKey": "sk-old", "models": [{"id": "gpt-4"}]},
                    "nexusmind_anthropic": {"api": "anthropic-messages", "apiKey": "sk-old-2", "models": []},
                    "meu_provedor_terceiro": {
                        "api": "openai-completions",
                        "baseUrl": "https://example.com/v1",
                        "models": [{"id": "custom-llm"}],
                    },
                }
            },
            indent=2,
        ),
        encoding="utf-8",
    )

    payload = _make_five_group_payload(omit_gemini_secret=False)
    res = sync_providers.sync_providers_to_disk(
        payload,
        goose_dir=str(goose_custom),
        secrets_path=str(goose_secrets),
        pi_dir=str(pi_dir),
        update_keychain=False,
    )

    mig = res["migration"]
    assert mig["performed"] is True
    assert sorted(mig["removed_providers"]) == ["nexusmind_anthropic", "nexusmind_openai"]
    assert mig["backup_path"] is not None
    assert Path(mig["backup_path"]).exists()

    remaining = json.loads(models_path.read_text(encoding="utf-8"))
    assert "nexusmind_openai" not in remaining["providers"]
    assert "nexusmind_anthropic" not in remaining["providers"]
    assert "meu_provedor_terceiro" in remaining["providers"]
    assert "sk-old" not in models_path.read_text(encoding="utf-8")


def test_install_pi_package_copies_source_and_removes_stale_node_modules_symlink(tmp_path, monkeypatch):
    """Copia pi-package/ se presente e remove symlink velho node_modules dentro de packages/nexusmind/."""
    pi_dir, goose_custom, goose_secrets = _make_tmp_dirs(monkeypatch, tmp_path)
    fake_pkg_src = tmp_path / "pi-package-src"
    fake_pkg_src.mkdir(parents=True)
    (fake_pkg_src / "index.mjs").write_text("export default function() {}\n", encoding="utf-8")
    (fake_pkg_src / "package.json").write_text('{"name":"nexusmind-pi","type":"module"}\n', encoding="utf-8")

    # Simula symlink velho em <pi>/packages/nexusmind/node_modules
    dest_pkg = pi_dir / "packages" / "nexusmind"
    dest_pkg.mkdir(parents=True)
    stale_link = dest_pkg / "node_modules"
    os.symlink("/tmp/nonexistent-stale-nm", stale_link)
    assert stale_link.is_symlink()

    payload = _make_five_group_payload(omit_gemini_secret=False)
    res = sync_providers.sync_providers_to_disk(
        payload,
        goose_dir=str(goose_custom),
        secrets_path=str(goose_secrets),
        pi_dir=str(pi_dir),
        package_source_dir=str(fake_pkg_src),
        update_keychain=False,
    )

    assert sorted(res["copied_package_files"]) == ["index.mjs", "package.json"]
    assert res["removed_stale_node_modules_symlink"] is True
    assert not stale_link.is_symlink()
    assert not stale_link.exists()
    assert (dest_pkg / "index.mjs").exists()
    assert (dest_pkg / "catalog.json").exists()
