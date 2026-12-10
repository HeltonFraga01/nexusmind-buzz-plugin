"""Testes T212: descoberta dinâmica de grupos da conta (registro único sem lista fixa)."""
from __future__ import annotations

import json
import os
import sys
import tempfile
import unittest
from pathlib import Path
from unittest import mock

SCRIPTS_DIR = Path(__file__).resolve().parent.parent / "scripts"
if str(SCRIPTS_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPTS_DIR))

import discover_eval as de  # noqa: E402
import group_registry as gr  # noqa: E402
import local_router as lr  # noqa: E402
import sync_providers as sp  # noqa: E402


def _write_json(path: Path, data: dict) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(data, indent=2, ensure_ascii=False), encoding="utf-8")


def _six_groups_fixture() -> list[dict]:
    return [
        {
            "provider_id": "nexusmind_openai",
            "group_id": 1,
            "name": "Saldo OpenAI",
            "platform": "openai",
            "has_key": True,
            "endpoints": {"api": "openai-completions", "base_url": "https://gateway.example.test/v1"},
            "models": ["gpt-5", "gpt-5-mini"],
        },
        {
            "provider_id": "nexusmind_anthropic",
            "group_id": 2,
            "name": "Saldo Claude",
            "platform": "anthropic",
            "has_key": True,
            "endpoints": {"api": "anthropic-messages", "base_url": "https://gateway.example.test"},
            "models": ["claude-sonnet-4-6", "claude-opus-4-6"],
        },
        {
            "provider_id": "nexusmind_gemini",
            "group_id": 3,
            "name": "Gemini-Saldo",
            "platform": "gemini",
            "has_key": True,
            "endpoints": {"api": "google-generative-ai", "base_url": "https://gateway.example.test/v1beta"},
            "models": ["gemini-3.5-flash", "gemini-2.5-pro"],
        },
        {
            "provider_id": "nexusmind_antigravity",
            "group_id": 4,
            "name": "Antigravity-Saldo",
            "platform": "antigravity",
            "has_key": True,
            "endpoints": {"api": "openai-completions", "base_url": "https://gateway.example.test/v1"},
            "models": ["gemini-3.5-flash", "claude-opus-4-6-thinking"],
        },
        {
            "provider_id": "nexusmind_grok",
            "group_id": 5,
            "name": "Grok",
            "platform": "grok",
            "has_key": True,
            "endpoints": {"api": "openai-completions", "base_url": "https://gateway.example.test/v1"},
            "models": ["grok-4", "grok-4.1"],
        },
        {
            "provider_id": "nexusmind_deepseek",
            "group_id": 6,
            "name": "DeepSeek-Saldo",
            "platform": "openai",
            "has_key": True,
            "endpoints": {"api": "openai-completions", "base_url": "https://gateway.example.test/v1"},
            "models": ["deepseek-v4", "deepseek-r2"],
        },
    ]


class TestT212GruposDinamicos(unittest.TestCase):
    def setUp(self) -> None:
        self._tmp = tempfile.TemporaryDirectory()
        self.root = Path(self._tmp.name)
        self.buzz_dir = self.root / ".buzz"
        self.pi_dir = self.root / ".pi" / "agent"
        self.buzz_dir.mkdir(parents=True, exist_ok=True)
        self.pi_dir.mkdir(parents=True, exist_ok=True)
        self._env_patch = mock.patch.dict(
            os.environ,
            {
                "PI_CODING_AGENT_DIR": str(self.pi_dir),
                "NEXUSMIND_GROUPS_REGISTRY_PATH": "",
            },
        )
        self._env_patch.start()

    def tearDown(self) -> None:
        self._env_patch.stop()
        self._tmp.cleanup()

    def _write_auth_files(self, buzz_keys: dict[str, str], pi_keys: dict[str, str] | None = None) -> None:
        _write_json(
            self.buzz_dir / ".pi" / "auth.json",
            {pid: {"type": "api_key", "key": val} for pid, val in buzz_keys.items()},
        )
        if pi_keys is not None:
            _write_json(
                self.pi_dir / "auth.json",
                {pid: {"type": "api_key", "key": val} for pid, val in pi_keys.items()},
            )

    def test_a_six_groups_including_fictitious_deepseek_resolves_dynamically(self) -> None:
        """(a) 6 grupos incl. nexusmind_deepseek (platform openai) resolve deepseek-v4 -> nexusmind_deepseek."""
        gr.write_groups_registry(_six_groups_fixture(), buzz_dir=self.buzz_dir)
        self._write_auth_files(
            {
                "nexusmind_openai": "sk-openai",
                "nexusmind_anthropic": "sk-anth",
                "nexusmind_gemini": "sk-gemini",
                "nexusmind_antigravity": "sk-ag",
            },
            pi_keys={
                "nexusmind_grok": "sk-grok",
                "nexusmind_deepseek": "sk-deepseek",
            },
        )

        state = lr.RouterState(buzz_dir=self.buzz_dir)
        self.assertEqual(state.api_keys.get("nexusmind_deepseek"), "sk-deepseek")
        self.assertEqual(state.api_keys.get("nexusmind_grok"), "sk-grok")

        cands = state.resolve_candidates("deepseek-v4")
        self.assertGreaterEqual(len(cands), 1)
        self.assertEqual(cands[0], {"model": "deepseek-v4", "provider": "nexusmind_deepseek"})

    def test_b_gemini_native_priority_and_circuit_breaker_failover(self) -> None:
        """(b) gemini-3.5-flash servido por gemini e antigravity: #1 gemini; com circuito aberto -> #1 antigravity."""
        gr.write_groups_registry(_six_groups_fixture(), buzz_dir=self.buzz_dir)
        self._write_auth_files(
            {
                "nexusmind_openai": "sk-openai",
                "nexusmind_gemini": "sk-gemini",
                "nexusmind_antigravity": "sk-ag",
            }
        )

        state = lr.RouterState(buzz_dir=self.buzz_dir, provider_trip_threshold=1)
        cands = state.resolve_candidates("gemini-3.5-flash")
        self.assertEqual(cands[0], {"model": "gemini-3.5-flash", "provider": "nexusmind_gemini"})
        self.assertEqual(cands[1], {"model": "gemini-3.5-flash", "provider": "nexusmind_antigravity"})

        # Abre circuit breaker do provedor nexusmind_gemini -> antigravity assume #1
        state.open_circuit("gemini-2.5-pro", "http_503_test", provider_id="nexusmind_gemini", provider_wide=True)
        self.assertTrue(state.is_provider_circuit_open("nexusmind_gemini"))
        cands_after = state.resolve_candidates("gemini-3.5-flash")
        self.assertEqual(cands_after[0], {"model": "gemini-3.5-flash", "provider": "nexusmind_antigravity"})

    def test_c_keyless_group_never_enters_candidates(self) -> None:
        """(c) grupo sem chave (has_key=false ou ausente em auth.json) NUNCA entra como candidato."""
        groups = _six_groups_fixture()
        for g in groups:
            if g["provider_id"] == "nexusmind_gemini":
                g["has_key"] = False
        gr.write_groups_registry(groups, buzz_dir=self.buzz_dir)

        # Mesmo que exista chave residual para gemini, has_key=false exclui do roteamento;
        # e deepseek está ausente do auth.json -> também nunca entra.
        self._write_auth_files(
            {
                "nexusmind_openai": "sk-openai",
                "nexusmind_gemini": "sk-stale-gemini",
                "nexusmind_antigravity": "sk-ag",
            }
        )

        state = lr.RouterState(buzz_dir=self.buzz_dir)
        gemini_cands = state.resolve_candidates("gemini-3.5-flash")
        self.assertEqual(gemini_cands[0], {"model": "gemini-3.5-flash", "provider": "nexusmind_antigravity"})
        self.assertTrue(all(c["provider"] != "nexusmind_gemini" for c in gemini_cands))

        deepseek_cands = state.resolve_candidates("deepseek-v4")
        self.assertTrue(all(c["provider"] != "nexusmind_deepseek" for c in deepseek_cands))

    def test_d_standard_models_resolve_to_serving_groups_in_registry(self) -> None:
        """(d) gpt-5, claude-sonnet-4-6 e grok-4 resolvem para os grupos que os servem no registro."""
        gr.write_groups_registry(_six_groups_fixture(), buzz_dir=self.buzz_dir)
        self._write_auth_files(
            {
                "nexusmind_openai": "sk-openai",
                "nexusmind_anthropic": "sk-anth",
                "nexusmind_grok": "sk-grok",
                "nexusmind_antigravity": "sk-ag",
                "nexusmind_gemini": "sk-gemini",
            }
        )
        _write_json(
            self.buzz_dir / ".scratch" / "nexusmind-routing-policy.json",
            {"vipPolicy": {"autoProtectAnthropic": False}},
        )

        state = lr.RouterState(buzz_dir=self.buzz_dir)
        self.assertEqual(state.resolve_candidates("gpt-5")[0], {"model": "gpt-5", "provider": "nexusmind_openai"})
        self.assertEqual(
            state.resolve_candidates("claude-sonnet-4-6")[0],
            {"model": "claude-sonnet-4-6", "provider": "nexusmind_anthropic"},
        )
        self.assertEqual(state.resolve_candidates("grok-4")[0], {"model": "grok-4", "provider": "nexusmind_grok"})

    def test_e_without_registry_file_falls_back_to_legacy_seed(self) -> None:
        """(e) sem arquivo nexusmind-groups.json, roteador cai no seed legado."""
        self._write_auth_files(
            {
                "nexusmind_openai": "sk-openai",
                "nexusmind_anthropic": "sk-anth",
                "nexusmind_gemini": "sk-gemini",
                "nexusmind_antigravity": "sk-ag",
                "nexusmind_grok": "sk-grok",
            }
        )
        _write_json(
            self.buzz_dir / ".scratch" / "nexusmind-routing-policy.json",
            {"vipPolicy": {"autoProtectAnthropic": False}},
        )

        state = lr.RouterState(buzz_dir=self.buzz_dir)
        self.assertEqual(state.resolve_candidates("gpt-5")[0]["provider"], "nexusmind_openai")
        self.assertEqual(state.resolve_candidates("claude-sonnet-4-6")[0]["provider"], "nexusmind_anthropic")
        self.assertEqual(state.resolve_candidates("grok-4")[0]["provider"], "nexusmind_grok")
        self.assertEqual(state.resolve_candidates("gemini-3.5-flash")[0]["provider"], "nexusmind_gemini")

    def test_f_tiers_unchanged(self) -> None:
        """(f) tier/* permanece inalterado com registro dinâmico presente."""
        gr.write_groups_registry(_six_groups_fixture(), buzz_dir=self.buzz_dir)
        self._write_auth_files(
            {
                "nexusmind_openai": "sk-openai",
                "nexusmind_gemini": "sk-gemini",
                "nexusmind_deepseek": "sk-deepseek",
            }
        )
        _write_json(
            self.buzz_dir / ".scratch" / "model-control-plane.json",
            {
                "tierFallbackGroups": {
                    "group/code": [
                        {"model": "gpt-5", "provider": "nexusmind_openai"},
                        {"model": "deepseek-v4", "provider": "nexusmind_deepseek"},
                    ]
                }
            },
        )
        state = lr.RouterState(buzz_dir=self.buzz_dir)
        cands = state.resolve_candidates("tier/code")
        self.assertEqual(
            cands,
            [
                {"model": "gpt-5", "provider": "nexusmind_openai"},
                {"model": "deepseek-v4", "provider": "nexusmind_deepseek"},
            ],
        )

    def test_discovery_iterates_all_six_groups_from_registry(self) -> None:
        """Discovery itera todos os 6 grupos do registro (sem chamadas reais) e desambigua por plataforma."""
        gr.write_groups_registry(_six_groups_fixture(), buzz_dir=self.buzz_dir)
        self._write_auth_files(
            {
                "nexusmind_openai": "sk-openai",
                "nexusmind_anthropic": "sk-anth",
                "nexusmind_gemini": "sk-gemini",
                "nexusmind_antigravity": "sk-ag",
                "nexusmind_grok": "sk-grok",
                "nexusmind_deepseek": "sk-deepseek",
            }
        )

        keys = de.load_api_keys(self.buzz_dir)
        self.assertEqual(len(keys), 6)
        self.assertIn("nexusmind_deepseek", keys)

        fake_models_by_key = {
            "sk-openai": ["gpt-5"],
            "sk-anth": ["claude-sonnet-4-6"],
            "sk-gemini": ["gemini-3.5-flash"],
            "sk-ag": ["gemini-3.5-flash", "claude-opus-4-6-thinking"],
            "sk-grok": ["grok-4"],
            "sk-deepseek": ["deepseek-v4"],
        }

        class _FakeResponse:
            def __init__(self, models: list[str]) -> None:
                self._body = json.dumps({"data": [{"id": m} for m in models]}).encode("utf-8")

            def read(self) -> bytes:
                return self._body

            def __enter__(self) -> "_FakeResponse":
                return self

            def __exit__(self, exc_type, exc, tb) -> bool:
                return False

        def _fake_urlopen(req, timeout=20, context=None):
            auth = req.get_header("Authorization") or ""
            token = auth.replace("Bearer ", "").strip()
            return _FakeResponse(fake_models_by_key.get(token, []))

        group_platforms = de.load_group_platforms(self.buzz_dir)
        with mock.patch.object(de.urllib.request, "urlopen", side_effect=_fake_urlopen):
            catalog, api_summary = de.discover_models_from_4_apis(
                keys,
                upstream_base="https://gateway.example.test",
                group_platforms=group_platforms,
            )

        self.assertEqual(len(api_summary), 6)
        self.assertIn("nexusmind_deepseek", api_summary)
        self.assertIn("nexusmind_gemini", api_summary)
        self.assertTrue(all(info["online"] for info in api_summary.values()))

        self.assertEqual(catalog["deepseek-v4"]["provider"], "nexusmind_deepseek")
        # gemini-3.5-flash servido por gemini e antigravity deve preferir gemini nativo
        self.assertEqual(catalog["gemini-3.5-flash"]["provider"], "nexusmind_gemini")
        self.assertIn("nexusmind_antigravity", catalog["gemini-3.5-flash"]["providers"])

    def test_sync_writes_catalog_and_registry_without_secrets_and_excludes_keyless(self) -> None:
        """Sync gera catalog.json com todos os grupos com chave (Gemini incl.), grava nexusmind-groups.json sem segredos e exclui grupo sem chave do catalog.json."""
        goose_dir = self.root / ".config" / "goose" / "custom_providers"
        goose_secrets = self.root / ".config" / "goose" / "secrets.yaml"
        registry_path = self.buzz_dir / ".scratch" / "nexusmind-groups.json"

        payload = {
            "effectiveKeys": {
                "nexusmind_openai": "sk-secret-openai-999",
                "nexusmind_gemini": "sk-secret-gemini-888",
                "nexusmind_deepseek": "sk-secret-deepseek-777",
                "nexusmind_grok": "",  # grupo sem chave!
            },
            "providers": [
                {
                    "id": "nexusmind_openai",
                    "group_id": 1,
                    "groupName": "Saldo OpenAI",
                    "platform": "openai",
                    "engine": "openai",
                    "api_key_env": "OPENAI_API_KEY",
                    "base_url": "https://gateway.example.test/v1",
                    "pi_api": "openai-completions",
                    "pi_baseUrl": "https://gateway.example.test/v1",
                    "display_name": "NexusMind OpenAI",
                    "default_model": "gpt-5",
                    "enabled": True,
                },
                {
                    "id": "nexusmind_gemini",
                    "group_id": 3,
                    "groupName": "Gemini-Saldo",
                    "platform": "gemini",
                    "engine": "openai",
                    "api_key_env": "GEMINI_API_KEY",
                    "base_url": "https://gateway.example.test/v1beta",
                    "pi_api": "google-generative-ai",
                    "pi_baseUrl": "https://gateway.example.test/v1beta",
                    "display_name": "NexusMind Gemini",
                    "default_model": "gemini-3.5-flash",
                    "enabled": True,
                },
                {
                    "id": "nexusmind_deepseek",
                    "group_id": 6,
                    "groupName": "DeepSeek-Saldo",
                    "platform": "openai",
                    "engine": "openai",
                    "api_key_env": "OPENAI_API_KEY",
                    "base_url": "https://gateway.example.test/v1",
                    "pi_api": "openai-completions",
                    "pi_baseUrl": "https://gateway.example.test/v1",
                    "display_name": "NexusMind DeepSeek",
                    "default_model": "deepseek-v4",
                    "enabled": True,
                },
                {
                    "id": "nexusmind_grok",
                    "group_id": 5,
                    "groupName": "Grok",
                    "platform": "grok",
                    "engine": "openai",
                    "api_key_env": "XAI_API_KEY",
                    "base_url": "https://gateway.example.test/v1",
                    "pi_api": "openai-completions",
                    "pi_baseUrl": "https://gateway.example.test/v1",
                    "display_name": "NexusMind Grok",
                    "default_model": "grok-4",
                    "enabled": False,
                },
            ],
            "groupModels": {
                "nexusmind_openai": ["gpt-5"],
                "nexusmind_gemini": ["gemini-3.5-flash"],
                "nexusmind_deepseek": ["deepseek-v4"],
                "nexusmind_grok": ["grok-4"],
            },
            "gooseModels": {
                "nexusmind_openai": ["gpt-5"],
                "nexusmind_gemini": ["gemini-3.5-flash"],
                "nexusmind_deepseek": ["deepseek-v4"],
                "nexusmind_grok": ["grok-4"],
            },
            "includeRouter": False,
        }

        res = sp.sync_providers_to_disk(
            payload,
            goose_dir=str(goose_dir),
            secrets_path=str(goose_secrets),
            pi_dir=str(self.pi_dir),
            extra_auth_paths=[str(self.buzz_dir / ".pi" / "auth.json")],
            groups_registry_path=str(registry_path),
            update_keychain=False,
        )

        self.assertIn("catalog_path", res)
        pi_catalog_path = Path(res["catalog_path"])
        self.assertTrue(pi_catalog_path.exists())
        self.assertTrue(registry_path.exists())

        catalog_raw = pi_catalog_path.read_text(encoding="utf-8")
        catalog_data = json.loads(catalog_raw)
        cat_provider_ids = {p["id"] for p in catalog_data["providers"]}
        self.assertIn("nexusmind_openai", cat_provider_ids)
        self.assertIn("nexusmind_gemini", cat_provider_ids)
        self.assertIn("nexusmind_deepseek", cat_provider_ids)
        # Grupo sem chave NÃO entra no catalog.json
        self.assertNotIn("nexusmind_grok", cat_provider_ids)

        # Registro dinâmico contém TODOS os grupos (incl. sem chave com has_key=false) e ZERO segredos
        reg_raw = registry_path.read_text(encoding="utf-8")
        for secret in ("sk-secret-openai-999", "sk-secret-gemini-888", "sk-secret-deepseek-777"):
            self.assertNotIn(secret, reg_raw)
            self.assertNotIn(secret, catalog_raw)

        reg_data = json.loads(reg_raw)
        by_pid = {g["provider_id"]: g for g in reg_data["groups"]}
        self.assertEqual(set(by_pid.keys()), {"nexusmind_openai", "nexusmind_gemini", "nexusmind_deepseek", "nexusmind_grok"})
        self.assertTrue(by_pid["nexusmind_openai"]["has_key"])
        self.assertTrue(by_pid["nexusmind_gemini"]["has_key"])
        self.assertTrue(by_pid["nexusmind_deepseek"]["has_key"])
        self.assertFalse(by_pid["nexusmind_grok"]["has_key"])
        self.assertEqual(by_pid["nexusmind_deepseek"]["models"], ["deepseek-v4"])


if __name__ == "__main__":
    unittest.main()
