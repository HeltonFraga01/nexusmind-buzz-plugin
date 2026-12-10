#!/usr/bin/env python3
"""
Contexto TLS compartilhado para todas as chamadas HTTP(S) dos scripts do roteador.

Regras:
  1. Usa certifi.where() se o pacote `certifi` estiver instalado e o arquivo existir.
  2. Caso contrário, usa ssl.create_default_context().
  3. No macOS (darwin), se o store padrão não carregar CAs (comum no Python.org
     framework build sem "Install Certificates.command") ou como reforço seguro,
     faz fallback para /opt/homebrew/etc/openssl@3/cert.pem e /etc/ssl/cert.pem.
  4. Nunca desabilita verificação de certificado (jamais usa CERT_NONE).
"""

from __future__ import annotations

import os
import ssl
import sys
import urllib.error
from typing import Iterable, Optional

MACOS_CA_FALLBACKS: tuple[str, ...] = (
    "/opt/homebrew/etc/openssl@3/cert.pem",
    "/etc/ssl/cert.pem",
)

_TLS_ERROR_MARKERS: tuple[str, ...] = (
    "certificate_verify_failed",
    "certificate verify failed",
    "ssl:",
    "sslerror",
    "sslcertverificationerror",
    "tlsv1_alert",
    "self signed certificate",
    "self-signed certificate",
    "unable to get local issuer certificate",
    "hostname mismatch",
    "certificate has expired",
)


def _find_macos_ca_bundle(fallbacks: Iterable[str] = MACOS_CA_FALLBACKS) -> Optional[str]:
    for candidate in fallbacks:
        if candidate and os.path.isfile(candidate):
            return candidate
    return None


def build_ssl_context() -> ssl.SSLContext:
    """Constrói um SSLContext verificado com fallback confiável no macOS."""
    try:
        import certifi  # type: ignore

        cafile = certifi.where()
        if cafile and os.path.isfile(cafile):
            return ssl.create_default_context(cafile=cafile)
    except Exception:
        pass

    ctx = ssl.create_default_context()

    if sys.platform == "darwin":
        env_cert = os.environ.get("SSL_CERT_FILE", "").strip()
        has_valid_env_cert = bool(env_cert and os.path.isfile(env_cert))
        ca_count = 0
        try:
            stats = ctx.cert_store_stats()
            ca_count = int(stats.get("x509_ca", 0))
        except Exception:
            ca_count = 0

        if not has_valid_env_cert and ca_count == 0:
            fallback_ca = _find_macos_ca_bundle()
            if fallback_ca:
                ctx.load_verify_locations(cafile=fallback_ca)
        elif not has_valid_env_cert:
            # Mesmo com CAs carregadas, garante que o bundle do sistema/Homebrew
            # esteja presente caso o Python tenha um store parcial.
            fallback_ca = _find_macos_ca_bundle()
            if fallback_ca:
                try:
                    ctx.load_verify_locations(cafile=fallback_ca)
                except Exception:
                    pass

    return ctx


def is_tls_error(exc: BaseException) -> bool:
    """Retorna True se a exceção (ou sua cadeia de causas) for erro TLS/certificado."""
    seen: set[int] = set()
    cur: Optional[BaseException] = exc
    while cur is not None and id(cur) not in seen:
        seen.add(id(cur))
        if isinstance(cur, (ssl.SSLCertVerificationError, ssl.SSLError)):
            return True
        if isinstance(cur, urllib.error.URLError):
            reason = getattr(cur, "reason", None)
            if isinstance(reason, BaseException):
                if is_tls_error(reason):
                    return True
            elif isinstance(reason, str):
                low_reason = reason.lower()
                if any(marker in low_reason for marker in _TLS_ERROR_MARKERS):
                    return True
        low = str(cur).lower()
        if any(marker in low for marker in _TLS_ERROR_MARKERS):
            return True
        cur = getattr(cur, "__cause__", None) or getattr(cur, "__context__", None)
    return False


def format_tls_error_message(details: Optional[list[str]] = None) -> str:
    """Mensagem amigável para relatório e UI quando há erro de certificado TLS."""
    base = (
        "Falha de certificado TLS ao conectar ao gateway NexusMind. "
        "Verifique os certificados CA do Python (certifi ou /etc/ssl/cert.pem no macOS)."
    )
    if details:
        sample = "; ".join(d for d in details[:2] if d)
        if sample:
            return f"{base} Detalhe: {sample[:180]}"
    return base
