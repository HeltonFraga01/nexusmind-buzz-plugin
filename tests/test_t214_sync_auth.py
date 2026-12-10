"""T214 hermetic tests."""

from __future__ import annotations

import json
import os
import stat
import subprocess
import sys
from pathlib import Path

import pytest

REPO_ROOT = Path(__file__).resolve().parent.parent
SCRIPTS_DIR = REPO_ROOT / "scripts"
if str(SCRIPTS_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPTS_DIR))

import discover_eval  # noqa: E402
import local_router  # noqa: E402
import sync_providers  # noqa: E402


TOK_OPENAI = "fixture-openai-t214-alpha"
TOK_GEMINI = "fixture-gemini-t214-bravo"
TOK_GROK = "fixture-grok-t214-charlie"
TOK_LEGACY = "fixture-legacy-t214-delta"
TOK_THIRD_PI = "fixture-third-party-pi-001"
TOK_THIRD_BUZZ = "fixture-third-party-buzz-002"


def _make_sample_payload(effective_keys=None):
    base = sync_providers.GATEWAY_ORIGIN_DEFAULT
    providers = [
        {
            "id": "nexusmind_openai",
            "groupName": "NexusMind OpenAI",
            "platform": "openai",
            "engine": "openai",
            "api_key_env": "OPENAI_API_KEY",
            "base_url": f"{base}/v1",
            "display_name": "NexusMind OpenAI",
        },
        {
            "id": "nexusmind_gemini",
            "groupName": "NexusMind Gemini",
            "platform": "gemini",
            "engine": "openai",
            "api_key_env": "GEMINI_API_KEY",
            "base_url": f"{base}/v1beta",
            "display_name": "NexusMind Gemini",
        },
    ]
    return {
        "providers": providers,
        "effectiveKeys": effective_keys or {},
        "groupModels": {
            "nexusmind_openai": ["gpt-5.4"],
            "nexusmind_gemini": ["gemini-2.5-pro"],
        },
    }


def test_t214_a_restores_deleted_and_diverged_durable_mjs(tmp_path: Path):
    pi_dir = tmp_path / "pi-agent"
    buzz_dir = tmp_path / "buzz"
    goose_dir = tmp_path / "goose" / "custom_providers"
    secrets_path = tmp_path / "goose" / "secrets.yaml"
    src_pkg = REPO_ROOT / "pi-package"
    assert (src_pkg / "durable.mjs").is_file()

    payload = _make_sample_payload(effective_keys={"nexusmind_openai": TOK_OPENAI})
    res1 = sync_providers.sync_providers_to_disk(
        payload,
        goose_dir=str(goose_dir),
        secrets_path=str(secrets_path),
        pi_dir=str(pi_dir),
        buzz_dir=str(buzz_dir),
    )
    pkg_dir = Path(res1["package_dir"])
    durable_dst = pkg_dir / "durable.mjs"
    assert durable_dst.is_file()
    expected_bytes = (src_pkg / "durable.mjs").read_bytes()
    assert durable_dst.read_bytes() == expected_bytes

    durable_dst.unlink()
    assert not durable_dst.exists()

    repaired = sync_providers.ensure_pi_package_and_auth(
        pi_dir=str(pi_dir),
        buzz_dir=str(buzz_dir),
    )
    assert repaired["ok"] is True
    assert repaired["package_repaired"] is True
    assert "durable.mjs" in repaired["restored_package_files"]
    assert durable_dst.is_file()
    assert durable_dst.read_bytes() == expected_bytes

    durable_dst.write_text("// corrompido\n", encoding="utf-8")
    repaired2 = sync_providers.ensure_pi_package_and_auth(
        pi_dir=str(pi_dir),
        buzz_dir=str(buzz_dir),
    )
    assert repaired2["package_repaired"] is True
    assert "durable.mjs" in repaired2["restored_package_files"]
    assert durable_dst.read_bytes() == expected_bytes

    clean = sync_providers.ensure_pi_package_and_auth(
        pi_dir=str(pi_dir),
        buzz_dir=str(buzz_dir),
    )
    assert clean["package_repaired"] is False
    assert clean["restored_package_files"] == []


def test_t214_b_removes_stale_index_mjs_and_preserves_catalog(tmp_path: Path):
    pi_dir = tmp_path / "pi-agent"
    buzz_dir = tmp_path / "buzz"
    goose_dir = tmp_path / "goose" / "custom_providers"
    secrets_path = tmp_path / "goose" / "secrets.yaml"

    payload = _make_sample_payload(effective_keys={"nexusmind_openai": TOK_OPENAI})
    res1 = sync_providers.sync_providers_to_disk(
        payload,
        goose_dir=str(goose_dir),
        secrets_path=str(secrets_path),
        pi_dir=str(pi_dir),
        buzz_dir=str(buzz_dir),
    )
    pkg_dir = Path(res1["package_dir"])
    catalog_path = Path(res1["catalog_path"])
    assert catalog_path.is_file()

    stale_index = pkg_dir / "index.mjs"
    stale_index.write_text("export default function old() {}\n", encoding="utf-8")
    stale_sub = pkg_dir / "legacy_sub"
    stale_sub.mkdir()
    (stale_sub / "obsolete.js").write_text("// stale\n", encoding="utf-8")
    stale_nm = pkg_dir / "node_modules"
    stale_nm.symlink_to(tmp_path)

    res2 = sync_providers.ensure_pi_package_and_auth(
        pi_dir=str(pi_dir),
        buzz_dir=str(buzz_dir),
    )
    assert res2["package_repaired"] is True
    assert not stale_index.exists()
    assert not stale_sub.exists()
    assert not stale_nm.is_symlink()
    assert "index.mjs" in res2["removed_stale_package_files"]
    assert catalog_path.is_file()
    cat_data = json.loads(catalog_path.read_text(encoding="utf-8"))
    assert any(p["id"] == "nexusmind_openai" for p in cat_data.get("providers", []))


@pytest.mark.parametrize("seed_side", ["pi_only", "buzz_only"])
def test_t214_c_mirrors_single_side_auth_and_includes_group_in_catalog(
    tmp_path: Path, seed_side: str
):
    pi_dir = tmp_path / "pi-agent"
    buzz_dir = tmp_path / "buzz"
    goose_dir = tmp_path / "goose" / "custom_providers"
    secrets_path = tmp_path / "goose" / "secrets.yaml"

    pi_auth = pi_dir / "auth.json"
    buzz_auth = buzz_dir / ".pi" / "auth.json"
    pi_auth.parent.mkdir(parents=True, exist_ok=True)
    buzz_auth.parent.mkdir(parents=True, exist_ok=True)

    if seed_side == "pi_only":
        pi_auth.write_text(
            json.dumps(
                {
                    "anthropic_personal": {"type": "api_key", "key": TOK_THIRD_PI},
                    "nexusmind_gemini": {"type": "api_key", "key": TOK_GEMINI},
                }
            ),
            encoding="utf-8",
        )
        buzz_auth.write_text(
            json.dumps({"openai_personal": {"type": "api_key", "key": TOK_THIRD_BUZZ}}),
            encoding="utf-8",
        )
    else:
        pi_auth.write_text(
            json.dumps({"anthropic_personal": {"type": "api_key", "key": TOK_THIRD_PI}}),
            encoding="utf-8",
        )
        buzz_auth.write_text(
            json.dumps(
                {
                    "openai_personal": {"type": "api_key", "key": TOK_THIRD_BUZZ},
                    "nexusmind_gemini": {"type": "api_key", "key": TOK_GEMINI},
                }
            ),
            encoding="utf-8",
        )

    payload = _make_sample_payload(effective_keys={})
    res = sync_providers.sync_providers_to_disk(
        payload,
        goose_dir=str(goose_dir),
        secrets_path=str(secrets_path),
        pi_dir=str(pi_dir),
        buzz_dir=str(buzz_dir),
    )

    assert res["auth_verified"] is True
    assert str(pi_auth) in res["auth_paths"]
    assert str(buzz_auth) in res["auth_paths"]

    assert stat.S_IMODE(pi_auth.stat().st_mode) == 0o600
    assert stat.S_IMODE(buzz_auth.stat().st_mode) == 0o600

    pi_data = json.loads(pi_auth.read_text(encoding="utf-8"))
    buzz_data = json.loads(buzz_auth.read_text(encoding="utf-8"))

    pi_nm = {k: v for k, v in pi_data.items() if k.startswith("nexusmind_")}
    buzz_nm = {k: v for k, v in buzz_data.items() if k.startswith("nexusmind_")}
    assert pi_nm == buzz_nm
    assert pi_nm["nexusmind_gemini"]["key"] == TOK_GEMINI

    assert pi_data["anthropic_personal"]["key"] == TOK_THIRD_PI
    assert buzz_data["openai_personal"]["key"] == TOK_THIRD_BUZZ

    cat_raw = Path(res["catalog_path"]).read_text(encoding="utf-8")
    assert TOK_GEMINI not in cat_raw
    cat_data = json.loads(cat_raw)
    provider_ids = [p["id"] for p in cat_data.get("providers", [])]
    assert "nexusmind_gemini" in provider_ids


def test_t214_d_zero_secrets_in_stdout_stderr(tmp_path: Path):
    pi_dir = tmp_path / "pi-agent"
    buzz_dir = tmp_path / "buzz"
    env = dict(os.environ)
    env["PI_CODING_AGENT_DIR"] = str(pi_dir)
    env["ORGFY_BUZZ_DIR"] = str(buzz_dir)

    p1 = subprocess.run(
        [sys.executable, str(SCRIPTS_DIR / "sync_providers.py")],
        input=json.dumps(
            {
                "action": "save_group_key",
                "providerId": "nexusmind_openai",
                "apiKey": TOK_OPENAI,
                "piDir": str(pi_dir),
                "buzzDir": str(buzz_dir),
            }
        ),
        text=True,
        capture_output=True,
        env=env,
        check=True,
    )
    assert TOK_OPENAI not in p1.stdout
    assert TOK_OPENAI not in p1.stderr
    assert json.loads(p1.stdout)["ok"] is True

    p2 = subprocess.run(
        [sys.executable, str(SCRIPTS_DIR / "sync_providers.py")],
        input=json.dumps(
            {
                "action": "ensure_package_and_auth",
                "piDir": str(pi_dir),
                "buzzDir": str(buzz_dir),
            }
        ),
        text=True,
        capture_output=True,
        env=env,
        check=True,
    )
    assert TOK_OPENAI not in p2.stdout
    assert TOK_OPENAI not in p2.stderr
    assert json.loads(p2.stdout)["ok"] is True

    pi_auth = pi_dir / "auth.json"
    buzz_auth = buzz_dir / ".pi" / "auth.json"
    assert stat.S_IMODE(pi_auth.stat().st_mode) == 0o600
    assert stat.S_IMODE(buzz_auth.stat().st_mode) == 0o600
    pi_data = json.loads(pi_auth.read_text(encoding="utf-8"))
    buzz_data = json.loads(buzz_auth.read_text(encoding="utf-8"))
    assert pi_data == buzz_data
    assert pi_data["nexusmind_openai"]["key"] == TOK_OPENAI


def test_t214_e_union_read_and_precedence_all_readers(tmp_path: Path, monkeypatch):
    pi_dir = tmp_path / "pi-agent"
    buzz_dir = tmp_path / "buzz"
    pi_auth = pi_dir / "auth.json"
    buzz_auth = buzz_dir / ".pi" / "auth.json"
    legacy_auth = buzz_dir / ".pi" / "agent" / "auth.json"

    for p in (pi_auth, buzz_auth, legacy_auth):
        p.parent.mkdir(parents=True, exist_ok=True)

    pi_auth.write_text(
        json.dumps({"nexusmind_openai": {"type": "api_key", "key": TOK_OPENAI}}),
        encoding="utf-8",
    )
    buzz_auth.write_text(
        json.dumps(
            {
                "nexusmind_openai": {"type": "api_key", "key": TOK_LEGACY},
                "nexusmind_gemini": {"type": "api_key", "key": TOK_GEMINI},
            }
        ),
        encoding="utf-8",
    )
    legacy_auth.write_text(
        json.dumps(
            {
                "nexusmind_gemini": {"type": "api_key", "key": TOK_LEGACY},
                "nexusmind_grok": {"type": "api_key", "key": TOK_GROK},
            }
        ),
        encoding="utf-8",
    )

    monkeypatch.setenv("PI_CODING_AGENT_DIR", str(pi_dir))
    monkeypatch.setenv("ORGFY_BUZZ_DIR", str(buzz_dir))

    sp_keys = sync_providers.read_union_auth_keys(pi_dir=str(pi_dir), buzz_dir=str(buzz_dir))
    assert sp_keys["nexusmind_openai"] == TOK_OPENAI
    assert sp_keys["nexusmind_gemini"] == TOK_GEMINI
    assert sp_keys["nexusmind_grok"] == TOK_GROK

    lr_keys = local_router.load_api_keys(buzz_dir)
    assert lr_keys["nexusmind_openai"] == TOK_OPENAI
    assert lr_keys["nexusmind_gemini"] == TOK_GEMINI
    assert lr_keys["nexusmind_grok"] == TOK_GROK

    de_keys = discover_eval.load_api_keys(buzz_dir)
    assert de_keys["nexusmind_openai"] == TOK_OPENAI
    assert de_keys["nexusmind_gemini"] == TOK_GEMINI
    assert de_keys["nexusmind_grok"] == TOK_GROK

    fake_home = tmp_path / "fake-home"
    fake_home.mkdir()
    monkeypatch.setattr(local_router, "_resolve_real_home", lambda: fake_home)
    local_router.register_router_provider(buzz_dir=buzz_dir)
    assert stat.S_IMODE(pi_auth.stat().st_mode) == 0o600
    assert stat.S_IMODE(buzz_auth.stat().st_mode) == 0o600
    assert json.loads(pi_auth.read_text(encoding="utf-8"))["nexusmind_router"]["key"] == "local-router-key"
    assert json.loads(buzz_auth.read_text(encoding="utf-8"))["nexusmind_router"]["key"] == "local-router-key"
