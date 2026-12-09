import io
import json
import os
import stat
import sys
import tempfile
import unittest
from pathlib import Path
from unittest import mock

SCRIPTS_DIR = Path(__file__).resolve().parent.parent / "scripts"
if str(SCRIPTS_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPTS_DIR))

import discover_eval
import sync_providers


GEMINI_MODELS_FIXTURE = {
    "object": "list",
    "data": [
        {"id": "gemini-2.5-pro", "object": "model", "owned_by": "google"},
        {"id": "gemini-2.5-flash", "object": "model", "owned_by": "google"},
        {"id": "gemini-2.0-flash", "object": "model", "owned_by": "google"},
    ],
}

OPENAI_MODELS_FIXTURE = {
    "object": "list",
    "data": [
        {"id": "gpt-5.4", "object": "model", "owned_by": "openai"},
    ],
}


class _FakeHttpResponse:
    def __init__(self, payload: dict, status: int = 200):
        self.status = status
        self._buf = io.BytesIO(json.dumps(payload).encode("utf-8"))

    def read(self) -> bytes:
        return self._buf.read()

    def __enter__(self):
        return self

    def __exit__(self, exc_type, exc, tb):
        return False


def _fake_urlopen(req, timeout=15, context=None):
    url = getattr(req, "full_url", str(req))
    auth = req.get_header("Authorization") if hasattr(req, "get_header") else ""
    if url.endswith("/v1/models"):
        if auth == "Bearer fixture-gemini-token":
            return _FakeHttpResponse(GEMINI_MODELS_FIXTURE)
        if auth == "Bearer fixture-openai-token":
            return _FakeHttpResponse(OPENAI_MODELS_FIXTURE)
        raise RuntimeError("HTTP Error 401: Unauthorized")
    raise RuntimeError(f"Unexpected URL: {url}")


class TestT158GruposDinamicosSync(unittest.TestCase):
    def test_fetch_group_models_gemini_fixture(self):
        with mock.patch("urllib.request.urlopen", side_effect=_fake_urlopen):
            models = sync_providers.fetch_group_models(
                "http://fixture.local/v1",
                "fixture-gemini-token",
                timeout=5,
            )
        self.assertEqual(sorted(models), ["gemini-2.0-flash", "gemini-2.5-flash", "gemini-2.5-pro"])

    def test_sync_providers_to_disk_gemini_goose_and_pi_hermetic(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            goose_custom_dir = root / "goose" / "custom_providers"
            goose_secrets_path = root / "goose" / "secrets.yaml"
            pi_models_path = root / "pi" / "models.json"
            pi_auth_path = root / "pi" / "auth.json"

            goose_secrets_path.parent.mkdir(parents=True, exist_ok=True)
            goose_secrets_path.write_text("EXISTING_KEY: keep-me\n", encoding="utf-8")
            pi_auth_path.parent.mkdir(parents=True, exist_ok=True)
            pi_auth_path.write_text(
                json.dumps({"existing_provider": {"type": "api_key", "key": "keep-pi"}}),
                encoding="utf-8",
            )

            with mock.patch("urllib.request.urlopen", side_effect=_fake_urlopen):
                live_models = sync_providers.fetch_group_models(
                    "http://fixture.local/v1",
                    "fixture-gemini-token",
                    timeout=5,
                )
            self.assertEqual(sorted(live_models), ["gemini-2.0-flash", "gemini-2.5-flash", "gemini-2.5-pro"])

            payload = {
                "providers": [
                    {
                        "id": "nexusmind_gemini",
                        "groupName": "Gemini-Saldo",
                        "platform": "gemini",
                        "engine": "openai",
                        "api_key_env": "GEMINI_API_KEY",
                        "base_url": "http://fixture.local/v1",
                        "display_name": "Gemini-Saldo",
                        "description": "Grupo Gemini-Saldo (1x)",
                        "default_ctx": 1048576,
                        "default_out": 8192,
                        "default_model": "gemini-2.5-pro",
                        "pi_api": "google-generative-ai",
                        "pi_baseUrl": "http://fixture.local/v1beta",
                        "enabled": True,
                    }
                ],
                "effectiveKeys": {"nexusmind_gemini": "fixture-gemini-token"},
                "groupModels": {"nexusmind_gemini": live_models},
                "gooseModels": {"nexusmind_gemini": live_models},
            }

            result = sync_providers.sync_providers_to_disk(
                payload,
                goose_dir=str(goose_custom_dir),
                secrets_path=str(goose_secrets_path),
                pi_models_paths=[str(pi_models_path)],
                pi_auth_paths=[str(pi_auth_path)],
                update_keychain=False,
            )

            self.assertIn("nexusmind_gemini", result["providers_synced"])

            goose_cfg_path = goose_custom_dir / "nexusmind_gemini.json"
            self.assertTrue(goose_cfg_path.exists())
            goose_cfg = json.loads(goose_cfg_path.read_text(encoding="utf-8"))
            self.assertEqual(goose_cfg["engine"], "openai")
            self.assertEqual(goose_cfg["api_key_env"], "GEMINI_API_KEY")
            self.assertNotIn("api_key", goose_cfg)
            self.assertEqual(
                sorted([m["name"] for m in goose_cfg["models"]]),
                ["gemini-2.0-flash", "gemini-2.5-flash", "gemini-2.5-pro"],
            )

            secrets_txt = goose_secrets_path.read_text(encoding="utf-8")
            self.assertIn("EXISTING_KEY: keep-me", secrets_txt)
            self.assertIn("GEMINI_API_KEY: fixture-gemini-token", secrets_txt)
            self.assertEqual(stat.S_IMODE(os.stat(goose_secrets_path).st_mode), 0o600)

            pi_catalog_path = root / "pi" / "packages" / "nexusmind" / "catalog.json"
            self.assertTrue(pi_catalog_path.exists())
            pi_catalog = json.loads(pi_catalog_path.read_text(encoding="utf-8"))
            gem_pi = next(p for p in pi_catalog["providers"] if p["id"] == "nexusmind_gemini")
            self.assertEqual(gem_pi["api"], "google-generative-ai")
            self.assertEqual(gem_pi["baseUrl"], "http://fixture.local/v1beta")
            self.assertEqual(
                sorted(m["id"] for m in gem_pi["models"]),
                ["gemini-2.0-flash", "gemini-2.5-flash", "gemini-2.5-pro"],
            )

            pi_auth = json.loads(pi_auth_path.read_text(encoding="utf-8"))
            self.assertEqual(pi_auth["existing_provider"]["key"], "keep-pi")
            self.assertEqual(pi_auth["nexusmind_gemini"]["key"], "fixture-gemini-token")
            self.assertEqual(stat.S_IMODE(os.stat(pi_auth_path).st_mode), 0o600)

    def test_discover_eval_loads_dynamic_keys_and_discovers_gemini_models(self):
        with tempfile.TemporaryDirectory() as tmp:
            buzz_dir = Path(tmp)
            pi_dir = buzz_dir / ".pi"
            pi_dir.mkdir(parents=True, exist_ok=True)
            (pi_dir / "auth.json").write_text(
                json.dumps(
                    {
                        "nexusmind_openai": {"type": "api_key", "key": "fixture-openai-token"},
                        "nexusmind_gemini": {"type": "api_key", "key": "fixture-gemini-token"},
                        "nexusmind_deepseek": {"type": "api_key", "key": "fixture-deepseek-token"},
                        "nexusmind_router": {"type": "api_key", "key": "ignore-router"},
                    }
                ),
                encoding="utf-8",
            )

            loaded = discover_eval.load_api_keys(buzz_dir)
            self.assertEqual(loaded["nexusmind_openai"], "fixture-openai-token")
            self.assertEqual(loaded["nexusmind_gemini"], "fixture-gemini-token")
            self.assertEqual(loaded["nexusmind_deepseek"], "fixture-deepseek-token")
            self.assertNotIn("nexusmind_router", loaded)

            with mock.patch("urllib.request.urlopen", side_effect=_fake_urlopen):
                catalog, summary = discover_eval.discover_models_from_4_apis(
                    {
                        "nexusmind_openai": "fixture-openai-token",
                        "nexusmind_gemini": "fixture-gemini-token",
                        "nexusmind_anthropic": "",
                    },
                    upstream_base="http://fixture.local",
                )

            self.assertTrue(summary["nexusmind_gemini"]["online"])
            self.assertEqual(summary["nexusmind_gemini"]["platform"], "gemini")
            self.assertEqual(summary["nexusmind_gemini"]["rawCount"], 3)
            self.assertFalse(summary["nexusmind_anthropic"]["online"])
            self.assertEqual(summary["nexusmind_anthropic"]["error"], "missing_api_key")

            self.assertIn("gemini-2.5-pro", catalog)
            self.assertEqual(catalog["gemini-2.5-pro"]["provider"], "nexusmind_gemini")
            self.assertIn("gpt-5.4", catalog)
            self.assertEqual(catalog["gpt-5.4"]["provider"], "nexusmind_openai")


if __name__ == "__main__":
    unittest.main()
