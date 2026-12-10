#!/usr/bin/env python3
"""T213 — Testes de contexto TLS compartilhado, guarda AST em scripts/ e reporte explícito de erro TLS."""
from __future__ import annotations

import ast
import builtins
import json
import ssl
import sys
import urllib.error
from pathlib import Path
from unittest import mock

import pytest

REPO_ROOT = Path(__file__).resolve().parent.parent
SCRIPTS_DIR = REPO_ROOT / "scripts"
if str(SCRIPTS_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPTS_DIR))

import discover_eval  # type: ignore  # noqa: E402
import tls_context  # type: ignore  # noqa: E402


def _iter_script_py_files() -> list[Path]:
    return sorted(
        p for p in SCRIPTS_DIR.glob("*.py")
        if not p.name.startswith("test_")
    )


def _call_target_name(node: ast.Call) -> str:
    func = node.func
    if isinstance(func, ast.Name):
        return func.id
    if isinstance(func, ast.Attribute):
        return func.attr
    return ""


def test_ast_all_urlopen_and_httpsconnection_in_scripts_pass_context() -> None:
    """Garante via AST que toda chamada urlopen e HTTPSConnection em scripts/ passa context=."""
    py_files = _iter_script_py_files()
    assert py_files, "Nenhum script Python encontrado em scripts/"

    violations: list[str] = []
    checked_calls = 0

    for path in py_files:
        tree = ast.parse(path.read_text(encoding="utf-8"), filename=str(path))
        for node in ast.walk(tree):
            if not isinstance(node, ast.Call):
                continue
            name = _call_target_name(node)
            if name in ("urlopen", "HTTPSConnection"):
                checked_calls += 1
                kw_names = {kw.arg for kw in node.keywords if kw.arg is not None}
                if "context" not in kw_names:
                    violations.append(f"{path.name}:{node.lineno} chama {name}() sem context=")

    assert checked_calls >= 6, f"Esperava auditar >= 6 chamadas HTTP em scripts/, encontrou {checked_calls}"
    assert not violations, "Chamadas HTTP sem context=:\n" + "\n".join(violations)


def test_ast_no_cert_none_anywhere_in_scripts() -> None:
    """Garante que nenhum script em scripts/ desabilita verificação TLS com CERT_NONE."""
    py_files = _iter_script_py_files()
    violations: list[str] = []

    for path in py_files:
        tree = ast.parse(path.read_text(encoding="utf-8"), filename=str(path))
        for node in ast.walk(tree):
            if isinstance(node, ast.Attribute) and node.attr == "CERT_NONE":
                violations.append(f"{path.name}:{node.lineno} referencia CERT_NONE")
            elif isinstance(node, ast.Name) and node.id == "CERT_NONE":
                violations.append(f"{path.name}:{node.lineno} referencia CERT_NONE")
            elif isinstance(node, ast.Assign):
                for target in node.targets:
                    if isinstance(target, ast.Attribute) and target.attr == "check_hostname":
                        if isinstance(node.value, ast.Constant) and node.value.value is False:
                            violations.append(f"{path.name}:{node.lineno} desabilita check_hostname")

    assert not violations, "Desabilitação de verificação TLS encontrada:\n" + "\n".join(violations)


def test_build_ssl_context_uses_certifi_when_available(tmp_path: Path) -> None:
    fake_ca = tmp_path / "certifi.pem"
    fake_ca.write_text("dummy", encoding="utf-8")

    fake_certifi = mock.MagicMock()
    fake_certifi.where.return_value = str(fake_ca)
    fake_ctx = mock.MagicMock(spec=ssl.SSLContext)

    with mock.patch.dict(sys.modules, {"certifi": fake_certifi}):
        with mock.patch.object(ssl, "create_default_context", return_value=fake_ctx) as mock_create:
            ctx = tls_context.build_ssl_context()

    assert ctx is fake_ctx
    mock_create.assert_called_once_with(cafile=str(fake_ca))


def test_build_ssl_context_macos_fallback_without_certifi() -> None:
    """Sem certifi e com store vazio no macOS, carrega fallback /opt/homebrew/etc/openssl@3/cert.pem ou /etc/ssl/cert.pem."""
    real_import = builtins.__import__

    def _no_certifi_import(name: str, *args, **kwargs):
        if name == "certifi":
            raise ImportError("No module named 'certifi'")
        return real_import(name, *args, **kwargs)

    fake_ctx = mock.MagicMock(spec=ssl.SSLContext)
    fake_ctx.cert_store_stats.return_value = {"x509_ca": 0}

    with mock.patch.dict(sys.modules, {"certifi": None}):
        with mock.patch.object(builtins, "__import__", side_effect=_no_certifi_import):
            with mock.patch.object(sys, "platform", "darwin"):
                with mock.patch.dict("os.environ", {"SSL_CERT_FILE": ""}, clear=False):
                    with mock.patch.object(ssl, "create_default_context", return_value=fake_ctx):
                        with mock.patch.object(
                            tls_context.os.path,
                            "isfile",
                            side_effect=lambda p: p == "/etc/ssl/cert.pem",
                        ):
                            ctx = tls_context.build_ssl_context()

    assert ctx is fake_ctx
    fake_ctx.load_verify_locations.assert_called_once_with(cafile="/etc/ssl/cert.pem")


def test_is_tls_error_detects_ssl_and_urlerror_wrapped_ssl() -> None:
    ssl_exc = ssl.SSLCertVerificationError(1, "[SSL: CERTIFICATE_VERIFY_FAILED] certificate verify failed")
    wrapped = urllib.error.URLError(ssl_exc)
    non_tls = urllib.error.URLError(TimeoutError("timed out"))

    assert tls_context.is_tls_error(ssl_exc) is True
    assert tls_context.is_tls_error(wrapped) is True
    assert tls_context.is_tls_error(RuntimeError("unable to get local issuer certificate")) is True
    assert tls_context.is_tls_error(non_tls) is False


def test_discover_eval_reports_explicit_tls_error_never_silent_zero_models(tmp_path: Path) -> None:
    """Quando urlopen falha com SSLCertVerificationError, router-discovery-report.json traz error='tls' e ok=False."""
    buzz_dir = tmp_path / ".buzz"
    pi_dir = buzz_dir / ".pi"
    pi_dir.mkdir(parents=True, exist_ok=True)
    (pi_dir / "auth.json").write_text(
        json.dumps(
            {
                "nexusmind_openai": {"type": "api_key", "key": "sk-test-openai-key"},
                "nexusmind_anthropic": {"type": "api_key", "key": "sk-test-anthropic-key"},
            }
        ),
        encoding="utf-8",
    )

    ssl_err = urllib.error.URLError(
        ssl.SSLCertVerificationError(1, "[SSL: CERTIFICATE_VERIFY_FAILED] unable to get local issuer certificate")
    )

    with mock.patch.object(discover_eval.urllib.request, "urlopen", side_effect=ssl_err):
        report = discover_eval.run_discover_and_eval(
            buzz_dir=buzz_dir,
            upstream_base="https://api.nexusmind.digital",
            max_models=10,
            force=True,
            workers=2,
        )

    assert report["ok"] is False
    assert report["error"] == "tls"
    assert report["tlsErrorCount"] >= 2
    assert "TLS" in (report.get("errorMessage") or "")
    assert len(report.get("tlsErrors") or []) >= 2

    disk_report_path = buzz_dir / ".scratch" / "router-discovery-report.json"
    assert disk_report_path.exists()
    disk_report = json.loads(disk_report_path.read_text(encoding="utf-8"))
    assert disk_report["ok"] is False
    assert disk_report["error"] == "tls"
    assert disk_report["tlsErrorCount"] >= 2

    tls_apis = [a for a in disk_report["apis"] if a.get("error") == "tls"]
    assert len(tls_apis) >= 2
    assert all(a.get("errorDetail") for a in tls_apis)
