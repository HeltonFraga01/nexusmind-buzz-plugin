#!/usr/bin/env python3
"""NexusMind Local LLM Router (127.0.0.1:4199) — Zero Dependências Externas.

Integrado nativamente ao `nexusmind-buzz-plugin`.
Lê dinamicamente `tierFallbackGroups` de ~/.buzz/.scratch/model-control-plane.json e expõe
aliases virtuais de Tier para Goose e Pi (`tier/vip-iris`, `tier/diretoria`, `tier/frontier`,
`tier/reasoning`, `tier/code`, `tier/fast`):
  1. Estratégia Priority (preserva Prompt Cache): mantém sempre o #1 enquanto responder HTTP 200.
  2. Failover in-flight (antes do primeiro token): em 503/502/504/429/404/401/403/timeout ou 400
     de tool-calling, abre Circuit Breaker (nível modelo + nível provedor) e tenta #2 -> #5.
  3. VIP Sticky Retry para OrgFy Iris (`tier/vip-iris`): tenta até 2 retries curtos (5s + 5s) no
     próprio `gpt-6.1-terra` antes de acionar a escada fechada VIP. `gpt-6.1-terra` NUNCA vaza
     para tiers não-VIP.
  4. SSE Keepalive + Cancelamento limpo: envia `: keepalive\\n\\n` a cada 15s durante TTFT silencioso
     de modelos de raciocínio e encerra o upstream imediatamente se o cliente desconectar.
  5. Observabilidade + Rotação: `/health`, `/metrics`, `/circuits/reset` e rotação automática de
     ~/.buzz/.scratch/router-telemetry.jsonl (máx 10 MB).
"""
from __future__ import annotations

import argparse
import hashlib
import json
import os
import plistlib
import queue
import re
import signal
import ssl
import subprocess
import sys
import threading
import time
import urllib.error
import urllib.parse
import urllib.request
from collections import Counter
from datetime import datetime, timezone
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from typing import Any

_SCRIPT_DIR = str(Path(__file__).resolve().parent)
if _SCRIPT_DIR not in sys.path:
    sys.path.insert(0, _SCRIPT_DIR)
import group_registry as _group_registry  # type: ignore

DEFAULT_HOST = "127.0.0.1"
DEFAULT_PORT = 4199
UPSTREAM_BASE = "https://api.nexusmind.digital"
LAUNCHAGENT_LABEL = "com.cortexx.nexusmind.local-router"
MAX_TELEMETRY_BYTES = 10 * 1024 * 1024  # 10 MB

# T147 — Atribuição de custo por agente via header session_id do Sub2API
SESSION_ID_PREFIX = "buzz-agent:"
MAX_SESSION_ID_LENGTH = 255  # Alinhado a maxPersistedSessionIDLength (sub2api service/session_id.go:13)
MAX_AGENT_SLUG_LENGTH = 64
AGENT_HEADER_NAMES = (
    "x-buzz-agent",
    "x-agent-id",
    "x-agent-slug",
    "x-orgfy-agent",
)
# Mesma ordem de precedência de clientSessionIDHeaders + Grok no Sub2API (session_id.go:18-51)
CLIENT_SESSION_ID_HEADERS = (
    "session-id",
    "session_id",
    "conversation_id",
    "x-session-affinity",
    "x-session-id",
    "x-opencode-session",
    "x-conversation-id",
    "x-claude-code-session-id",
    "x-grok-conv-id",
)
_AGENT_PATH_RE = re.compile(r"^/(?:agents|agent)/([^/]+)(/.*)$", re.IGNORECASE)
_SLUG_INVALID_RE = re.compile(r"[^a-z0-9._-]+")
_SLUG_MULTI_DASH_RE = re.compile(r"-{2,}")


def sanitize_agent_slug(raw: Any, max_len: int = MAX_AGENT_SLUG_LENGTH) -> str:
    """Normaliza identificador de agente para slug seguro [a-z0-9._-] em minúsculas."""
    if raw is None:
        return ""
    s = str(raw).strip().lower()
    if not s:
        return ""
    # Remove caracteres de controle
    s = "".join(ch for ch in s if ord(ch) >= 0x20 and ord(ch) != 0x7F)
    s = s.replace(" ", "-").replace("/", "-").replace(":", "-")
    s = _SLUG_INVALID_RE.sub("-", s)
    s = _SLUG_MULTI_DASH_RE.sub("-", s).strip("-._")
    if max_len > 0 and len(s) > max_len:
        s = s[:max_len].rstrip("-._")
    return s


def sanitize_session_id_value(raw: Any) -> str:
    """Remove caracteres de controle e espaços nas pontas para compatibilidade com Sub2API sanitizeSessionID."""
    if raw is None:
        return ""
    s = str(raw).strip()
    if not s:
        return ""
    s = "".join(ch for ch in s if ord(ch) >= 0x20 and ord(ch) != 0x7F)
    return s.strip()


def extract_agent_path(path: str) -> tuple[str, str]:
    """Extrai slug de rota prefixada /agents/<slug>/v1/... ou /agent/<slug>/v1/..."""
    clean = (path or "").split("?", 1)[0]
    m = _AGENT_PATH_RE.match(clean)
    if not m:
        return clean, ""
    raw_slug, rest = m.group(1), m.group(2)
    return rest, raw_slug


def _lookup_header_ci(headers: Any, name: str) -> str:
    if headers is None:
        return ""
    # http.client.HTTPMessage já é case-insensitive; dict comum pode não ser
    if hasattr(headers, "get") and not isinstance(headers, dict):
        val = headers.get(name)
        return str(val).strip() if val is not None else ""
    target = name.lower()
    for k, v in dict(headers).items():
        if str(k).lower() == target and v is not None:
            return str(v).strip()
    return ""


def extract_agent_from_auth_header(headers: Any) -> str:
    """Extrai slug de chave no formato local-router-key:<slug>, buzz-agent:<slug> ou agent:<slug>."""
    candidates: list[str] = []
    auth = _lookup_header_ci(headers, "authorization")
    if auth:
        if auth.lower().startswith("bearer "):
            candidates.append(auth[7:].strip())
        else:
            candidates.append(auth)
    xkey = _lookup_header_ci(headers, "x-api-key")
    if xkey:
        candidates.append(xkey)
    for tok in candidates:
        low = tok.lower()
        for prefix in ("local-router-key:", "buzz-agent:", "agent:"):
            if low.startswith(prefix):
                rest = tok[len(prefix):].strip()
                if rest:
                    return rest
    return ""


def extract_client_session_id(headers: Any) -> str:
    """Lê o primeiro header de sessão enviado pelo cliente na mesma ordem de prioridade do Sub2API."""
    for hname in CLIENT_SESSION_ID_HEADERS:
        val = sanitize_session_id_value(_lookup_header_ci(headers, hname))
        if val:
            return val
    return ""


def extract_agent_slug(
    headers: Any,
    path: str,
    req_json: dict[str, Any] | None,
    requested_model: str = "",
) -> tuple[str, str]:
    """Identifica o agente Buzz por ordem de confiabilidade: header > path > api_key > payload > tier VIP exclusivo."""
    # 1. Headers explícitos de agente
    for hname in AGENT_HEADER_NAMES:
        raw = _lookup_header_ci(headers, hname)
        slug = sanitize_agent_slug(raw)
        if slug:
            return slug, f"header:{hname}"

    # 2. Prefixo de path dedicado (/agents/<slug>/v1/... ou /agent/<slug>/v1/...)
    _, path_raw = extract_agent_path(path)
    slug = sanitize_agent_slug(path_raw)
    if slug:
        return slug, "path"

    # 3. Sufixo na API key (local-router-key:<slug>)
    auth_raw = extract_agent_from_auth_header(headers)
    slug = sanitize_agent_slug(auth_raw)
    if slug:
        return slug, "api_key"

    # 4. Campos explícitos no payload JSON (metadata.agent_id / metadata.agent_slug / metadata.agent / user)
    if isinstance(req_json, dict):
        meta = req_json.get("metadata")
        if isinstance(meta, dict):
            for mk in ("agent_id", "agent_slug", "agent", "buzz_agent"):
                slug = sanitize_agent_slug(meta.get(mk))
                if slug:
                    return slug, f"payload:metadata.{mk}"
        user_field = str(req_json.get("user") or "").strip()
        if user_field:
            low_u = user_field.lower()
            for upref in ("buzz-agent:", "agent:"):
                if low_u.startswith(upref):
                    slug = sanitize_agent_slug(user_field[len(upref):])
                    if slug:
                        return slug, "payload:user"

    # 5. Tier VIP exclusivo (tier/vip-iris pertence exclusivamente à OrgFy Iris)
    req_low = (requested_model or "").strip().lower()
    if req_low in ("tier/vip-iris", "group/vip-iris"):
        return "vip-iris", "tier_vip"

    return "", ""


def build_attributed_session_id(
    agent_slug: str,
    client_session_id: str = "",
    max_len: int = MAX_SESSION_ID_LENGTH,
) -> str:
    """Constrói session_id sanitizado <= max_len preservando isolamento por conversa quando o cliente já envia sessão.

    - Sem agent_slug: preserva client_session_id sanitizado (até max_len), sem inventar agente.
    - Com agent_slug e sem client_session_id: retorna `buzz-agent:<slug>`.
    - Com agent_slug e client_session_id: prefixa `buzz-agent:<slug>:<client_session>` (evitando duplicação se já
      começar com `buzz-agent:`). Se ultrapassar max_len, preserva `buzz-agent:<slug>:` + trecho + hash curto
      SHA-256 (8 hex) para manter unicidade de sticky routing / prompt cache dentro do limite de 255 chars.
    """
    limit = max(16, int(max_len))
    slug = sanitize_agent_slug(agent_slug)
    client_clean = sanitize_session_id_value(client_session_id)

    if not slug:
        return client_clean[:limit]

    if client_clean.lower().startswith(SESSION_ID_PREFIX):
        # Já atribuído pelo cliente: apenas sanitiza e garante <= max_len
        if len(client_clean) <= limit:
            return client_clean
        digest = hashlib.sha256(client_clean.encode("utf-8")).hexdigest()[:8]
        return f"{client_clean[: limit - 9]}-{digest}"

    base = f"{SESSION_ID_PREFIX}{slug}"
    if not client_clean:
        return base[:limit]

    combined = f"{base}:{client_clean}"
    if len(combined) <= limit:
        return combined

    # Trunca preservando o prefixo buzz-agent:<slug>: e unicidade via hash curto
    prefix = f"{base}:"
    digest = hashlib.sha256(client_clean.encode("utf-8")).hexdigest()[:8]
    avail = limit - len(prefix) - 9  # '-' + 8 hex chars
    if avail > 0:
        return f"{prefix}{client_clean[:avail]}-{digest}"
    # Fallback extremo se limit for muito pequeno
    return f"{prefix}{digest}"[:limit]

# Seed de compatibilidade usado APENAS quando ~/.buzz/.scratch/nexusmind-groups.json não existe.
CANONICAL_GROUP_KEYS: dict[str, str] = {
    str(g["provider_id"]): "" for g in _group_registry.LEGACY_SEED_GROUPS
}
_SEED_PROVIDER_BY_PLATFORM: dict[str, str] = {
    str(g["platform"]): str(g["provider_id"]) for g in _group_registry.LEGACY_SEED_GROUPS
}

TIER_ALIAS_TO_GROUP: dict[str, str] = {
    "tier/vip-iris": "group/vip-iris",
    "group/vip-iris": "group/vip-iris",
    "tier/diretoria": "group/vip-leadership",
    "tier/vip-leadership": "group/vip-leadership",
    "group/vip-leadership": "group/vip-leadership",
    "tier/frontier": "group/frontier",
    "group/frontier": "group/frontier",
    "tier/reasoning": "group/reasoning",
    "group/reasoning": "group/reasoning",
    "tier/code": "group/code",
    "group/code": "group/code",
    "tier/fast": "group/fast",
    "group/fast": "group/fast",
}

VIRTUAL_TIER_SPECS = [
    {"id": "tier/vip-iris", "ctx": 131072, "max_out": 8192},
    {"id": "tier/diretoria", "ctx": 200000, "max_out": 8192},
    {"id": "tier/frontier", "ctx": 1048576, "max_out": 65536},
    {"id": "tier/reasoning", "ctx": 1048576, "max_out": 65536},
    {"id": "tier/code", "ctx": 1048576, "max_out": 65536},
    {"id": "tier/fast", "ctx": 1048576, "max_out": 65536},
]

RETRIABLE_HTTP_CODES = {401, 403, 404, 408, 429, 500, 502, 503, 504}
PROVIDER_OUTAGE_CODES = {401, 403, 502, 503, 504}
VIP_STICKY_TRANSIENT_CODES = {408, 429, 500, 502, 503, 504}


def _resolve_buzz_dir() -> Path:
    env_dir = os.environ.get("ORGFY_BUZZ_DIR")
    if env_dir:
        return Path(env_dir)
    real_buzz = Path("/Users/heltonfraga/.buzz")
    if real_buzz.exists():
        return real_buzz
    return Path.home() / ".buzz"


def _resolve_real_home() -> Path:
    if Path("/Users/heltonfraga/.buzz").exists():
        return Path("/Users/heltonfraga")
    return Path.home()


def _ssl_context() -> ssl.SSLContext | None:
    try:
        script_dir = str(Path(__file__).resolve().parent)
        if script_dir not in sys.path:
            sys.path.insert(0, script_dir)
        from tls_context import build_ssl_context
        return build_ssl_context()
    except Exception:
        pass
    try:
        import certifi  # type: ignore
        return ssl.create_default_context(cafile=certifi.where())
    except Exception:
        pass
    ctx = ssl.create_default_context()
    if sys.platform == "darwin":
        for ca_path in ("/opt/homebrew/etc/openssl@3/cert.pem", "/etc/ssl/cert.pem"):
            if os.path.isfile(ca_path):
                try:
                    ctx.load_verify_locations(cafile=ca_path)
                    return ctx
                except Exception:
                    continue
    return ctx


def _auth_read_candidates(buzz_dir: Path, pi_dir: Path | None = None) -> list[Path]:
    """Precedência documentada (T214):
    1. PI_CODING_AGENT_DIR | ~/.pi/agent/auth.json
    2. ORGFY_BUZZ_DIR | ~/.buzz/.pi/auth.json
    3. ORGFY_BUZZ_DIR | ~/.buzz/.pi/agent/auth.json
    """
    candidates: list[Path] = []
    if pi_dir is not None:
        candidates.append(pi_dir / "auth.json")
    else:
        env_pi = os.environ.get("PI_CODING_AGENT_DIR", "").strip()
        if env_pi:
            candidates.append(Path(env_pi).expanduser() / "auth.json")
        elif buzz_dir.resolve() == (_resolve_real_home() / ".buzz").resolve():
            candidates.append(_resolve_real_home() / ".pi" / "agent" / "auth.json")
    candidates.append(buzz_dir / ".pi" / "auth.json")
    candidates.append(buzz_dir / ".pi" / "agent" / "auth.json")
    deduped: list[Path] = []
    seen: set[Path] = set()
    for p in candidates:
        rp = p.resolve()
        if rp not in seen:
            seen.add(rp)
            deduped.append(p)
    return deduped


def _write_private_json(path: Path, data: dict[str, Any]) -> None:
    """Escreve JSON atomicamente com permissão 0600 (stdlib-only)."""
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.parent / f".{path.name}.tmp.{os.getpid()}"
    payload = json.dumps(data, indent=2, ensure_ascii=False) + "\n"
    fd = os.open(str(tmp), os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
    try:
        with os.fdopen(fd, "w", encoding="utf-8") as fh:
            fh.write(payload)
        os.chmod(tmp, 0o600)
        os.replace(tmp, path)
        os.chmod(path, 0o600)
    finally:
        if tmp.exists():
            try:
                tmp.unlink()
            except OSError:
                pass


def _read_union_auth_keys(buzz_dir: Path, pi_dir: Path | None = None) -> dict[str, str]:
    """T214: união de todos os auth.json na precedência de `_auth_read_candidates` (a primeira chave não vazia vence)."""
    keys: dict[str, str] = {}
    for ap in _auth_read_candidates(buzz_dir, pi_dir=pi_dir):
        try:
            if not ap.exists():
                continue
            parsed = json.loads(ap.read_text(encoding="utf-8"))
        except Exception:
            continue
        if not isinstance(parsed, dict):
            continue
        for pid, entry in parsed.items():
            if not isinstance(pid, str) or not pid.startswith("nexusmind_") or keys.get(pid):
                continue
            k = entry.get("key") if isinstance(entry, dict) else None
            if isinstance(k, str) and k.strip():
                keys[pid] = k.strip()
    return keys


def load_api_keys(
    buzz_dir: Path,
    registry_groups: list[dict[str, Any]] | None = None,
    pi_dir: Path | None = None,
) -> dict[str, str]:
    """Grupos vêm do registro (T212); chaves vêm da união com precedência documentada (T214)."""
    loaded = _read_union_auth_keys(buzz_dir, pi_dir=pi_dir)
    for pid, val in _group_registry.load_all_auth_keys(buzz_dir=buzz_dir).items():
        if val and not loaded.get(pid):
            loaded[pid] = val

    groups = registry_groups
    if groups is None:
        groups, _, exists = _group_registry.load_groups_registry(buzz_dir=buzz_dir)
        if not exists:
            groups = None

    if groups:
        keys: dict[str, str] = {str(g["provider_id"]): "" for g in groups if g.get("provider_id")}
    else:
        keys = dict(CANONICAL_GROUP_KEYS)
    for pid, val in loaded.items():
        if pid in keys or pid.startswith("nexusmind_"):
            keys[pid] = val
    return keys


def infer_provider(model_id: str) -> str:
    m = (model_id or "").strip().lower()
    if "grok" in m and "/" not in m:
        return _SEED_PROVIDER_BY_PLATFORM["grok"]
    if "antigravity" in m or "thinking" in m or "tab_" in m or "gpt-oss" in m:
        return _SEED_PROVIDER_BY_PLATFORM["antigravity"]
    if "gemini" in m or "gemma" in m:
        return _SEED_PROVIDER_BY_PLATFORM["gemini"]
    if "claude" in m:
        return _SEED_PROVIDER_BY_PLATFORM["anthropic"]
    return _SEED_PROVIDER_BY_PLATFORM["openai"]


def is_retriable_error(status: int, body_text: str) -> bool:
    if status in RETRIABLE_HTTP_CODES:
        return True
    low = body_text.lower()
    if any(
        k in low
        for k in (
            "upstream_error",
            "upstream access forbidden",
            "upstream_malformed_function_call",
            "malformed_function_call",
            "no available accounts",
            "ambiguous model",
        )
    ):
        return True
    if status == 400:
        if any(k in low for k in ("tool calling", "no target in combo", "not supported", "unsupported model", "degraded function")):
            return True
    return False


def is_provider_wide_error(status: int, body_text: str) -> bool:
    if status in PROVIDER_OUTAGE_CODES:
        return True
    low = body_text.lower()
    return any(
        k in low
        for k in (
            "no available accounts",
            "upstream access forbidden",
            "service unavailable",
            "bad gateway",
            "gateway timeout",
        )
    )


def _import_discover_eval() -> Any | None:
    try:
        script_dir = str(Path(__file__).resolve().parent)
        if script_dir not in sys.path:
            sys.path.insert(0, script_dir)
        import discover_eval  # type: ignore
        return discover_eval
    except Exception:
        return None


class RouterState:
    """Mantém cache mtime do Control Plane, Circuit Breaker (modelo + provedor), quarentena persistente, auto-reavaliação e telemetria."""

    def __init__(
        self,
        buzz_dir: Path | None = None,
        upstream_base: str = UPSTREAM_BASE,
        circuit_ttl_sec: float = 180.0,
        not_found_ttl_sec: float = 21600.0,
        provider_circuit_ttl_sec: float = 180.0,
        provider_trip_threshold: int = 2,
        request_timeout_sec: float = 90.0,
        sse_keepalive_sec: float = 15.0,
        vip_sticky_retries: int = 2,
        vip_sticky_delay_sec: float = 5.0,
    ) -> None:
        self.buzz_dir = buzz_dir or _resolve_buzz_dir()
        self.scratch_dir = self.buzz_dir / ".scratch"
        self.control_plane_path = self.scratch_dir / "model-control-plane.json"
        self.groups_registry_path = _group_registry.get_registry_path(buzz_dir=self.buzz_dir)
        self.routing_policy_path = self.scratch_dir / "nexusmind-routing-policy.json"
        self.quarantine_path = self.scratch_dir / "router-quarantine.json"
        self.telemetry_path = self.scratch_dir / "router-telemetry.jsonl"
        self.upstream_base = upstream_base.rstrip("/")
        self.circuit_ttl_sec = circuit_ttl_sec
        self.not_found_ttl_sec = not_found_ttl_sec
        self.provider_circuit_ttl_sec = provider_circuit_ttl_sec
        self.provider_trip_threshold = max(1, provider_trip_threshold)
        self.request_timeout_sec = request_timeout_sec
        self.sse_keepalive_sec = sse_keepalive_sec
        self.vip_sticky_retries = max(0, vip_sticky_retries)
        self.vip_sticky_delay_sec = max(0.0, vip_sticky_delay_sec)
        self.started_at = time.time()

        self._lock = threading.Lock()
        self._reeval_lock = threading.Lock()
        self._cp_mtime: float = 0.0
        self._cp_cache: dict[str, Any] = {}
        self._groups_mtime: float = -1.0
        self._groups_cache: list[dict[str, Any]] | None = None
        self._model_groups_index: dict[str, list[dict[str, Any]]] = {}
        self._policy_mtime: float = 0.0
        self._policy_cache: dict[str, Any] = {}
        self._pi_models_mtime: float = 0.0
        self._pi_models_cache: dict[str, list[str]] = {}
        self._circuit_open_until: dict[str, float] = {}
        self._circuit_reasons: dict[str, str] = {}
        self._circuit_strikes: dict[str, int] = {}
        self._malformed_tool_hits: dict[str, list[float]] = {}
        self._provider_open_until: dict[str, float] = {}
        self._provider_reasons: dict[str, str] = {}
        self._provider_recent_failed_models: dict[str, dict[str, float]] = {}
        self._consecutive_slow_turns: dict[str, int] = {}
        self.slow_turn_threshold_ms: int = 60_000
        self.extreme_turn_threshold_ms: int = 120_000
        self.api_keys: dict[str, str] = {}
        self.get_groups_registry(force=True)
        self.api_keys = load_api_keys(self.buzz_dir, registry_groups=self._groups_cache)
        self.stats = {
            "total_requests": 0,
            "ok_requests": 0,
            "fallback_recoveries": 0,
            "vip_sticky_recoveries": 0,
            "failed_requests": 0,
        }
        self.auto_reeval_stats: dict[str, Any] = {
            "demoted": 0,
            "reevaluated": 0,
            "promoted": 0,
            "re_quarantined": 0,
            "discovery_runs": 0,
            "last_reeval_at": None,
        }
        self._load_persistent_quarantine()

    def _load_persistent_quarantine(self) -> None:
        """Recarrega quarentenas ativas do disco ao iniciar o roteador (sobrevive a restarts)."""
        de = _import_discover_eval()
        if de is None:
            return
        now_t = time.time()
        try:
            entries = de.load_quarantine(self.scratch_dir, now_t)
            with self._lock:
                for k, v in entries.items():
                    until_ts = float(v.get("untilTs") or 0.0)
                    if until_ts > now_t:
                        self._circuit_open_until[k] = until_ts
                        self._circuit_reasons[k] = str(v.get("reason") or "quarantined")[:160]
                        self._circuit_strikes[k] = max(1, int(v.get("strikes") or 1))
        except Exception:
            pass

    def get_quarantined_models(self) -> dict[str, dict[str, Any]]:
        """Retorna modelos atualmente em quarentena persistente (ativos no disco)."""
        de = _import_discover_eval()
        if de is None:
            return {}
        now_t = time.time()
        out: dict[str, dict[str, Any]] = {}
        try:
            entries = de.load_quarantine(self.scratch_dir, now_t)
            for k, v in entries.items():
                until_ts = float(v.get("untilTs") or 0.0)
                if until_ts > now_t:
                    out[k] = {
                        "model": v.get("model", k),
                        "provider": v.get("provider", ""),
                        "reason": v.get("reason", ""),
                        "httpStatus": v.get("httpStatus"),
                        "strikes": int(v.get("strikes") or 1),
                        "remaining_sec": round(until_ts - now_t, 1),
                        "until": v.get("until"),
                    }
        except Exception:
            pass
        return out

    def get_groups_registry(self, force: bool = False) -> tuple[list[dict[str, Any]] | None, dict[str, list[dict[str, Any]]]]:
        """Carrega ~/.buzz/.scratch/nexusmind-groups.json com cache por mtime e reconstrói índice model -> [grupos]."""
        exists_on_disk = self.groups_registry_path.exists()
        current_mtime = float(self.groups_registry_path.stat().st_mtime) if exists_on_disk else 0.0
        with self._lock:
            if not force and current_mtime == self._groups_mtime:
                return self._groups_cache, self._model_groups_index

        if not exists_on_disk:
            with self._lock:
                self._groups_cache = None
                self._model_groups_index = {}
                self._groups_mtime = 0.0
            return None, {}

        groups, mtime, ok = _group_registry.load_groups_registry(self.groups_registry_path)
        if not ok or groups is None:
            with self._lock:
                return self._groups_cache, self._model_groups_index

        index = _group_registry.build_model_groups_index(groups)
        disk_keys = load_api_keys(self.buzz_dir, registry_groups=groups)
        with self._lock:
            self._groups_cache = groups
            self._model_groups_index = index
            self._groups_mtime = mtime
            if self.api_keys:
                for pid, val in disk_keys.items():
                    if val:
                        self.api_keys[pid] = val
                    elif pid not in self.api_keys:
                        self.api_keys[pid] = ""
        return groups, index

    def quarantine_models(
        self,
        models: list[Any],
        reason: str = "manual_error_quarantine",
        ttl_sec: float | None = None,
        http_status: int | None = None,
    ) -> dict[str, Any]:
        """Coloca um ou mais modelos em quarentena persistente com prazo (sem desativação permanente)."""
        de = _import_discover_eval()
        now_t = time.time()
        existing_disk = de.load_quarantine(self.scratch_dir, now_t) if de is not None else {}
        results: list[dict[str, Any]] = []
        seen: set[str] = set()

        for item in models or []:
            if isinstance(item, str):
                mid = item.strip()
                prov = None
                item_reason = reason
                item_status = http_status
                item_ttl = ttl_sec
            elif isinstance(item, dict):
                mid = str(item.get("model") or item.get("id") or "").strip()
                prov = str(item.get("provider") or "").strip() or None
                item_reason = str(item.get("reason") or reason or "manual_error_quarantine").strip()
                raw_st = item.get("httpStatus") if "httpStatus" in item else item.get("http_status", http_status)
                try:
                    item_status = int(raw_st) if raw_st is not None else None
                except Exception:
                    item_status = None
                raw_ttl = item.get("ttlSec") if "ttlSec" in item else item.get("ttl_sec", ttl_sec)
                try:
                    item_ttl = float(raw_ttl) if raw_ttl is not None and float(raw_ttl) > 0 else None
                except Exception:
                    item_ttl = None
            else:
                continue

            if not mid:
                continue
            key = mid.lower()
            if key in seen:
                continue
            seen.add(key)
            eff_prov = prov or infer_provider(mid)
            eff_reason = (item_reason or "manual_error_quarantine")[:160]
            low_reason = eff_reason.lower()

            with self._lock:
                prev_mem_strikes = int(self._circuit_strikes.get(key) or 0)
            prev_disk_strikes = int((existing_disk.get(key) or {}).get("strikes") or 0)
            prev_strikes = max(prev_mem_strikes, prev_disk_strikes)

            if item_ttl is not None and item_ttl > 0:
                eff_ttl = float(item_ttl)
            elif item_status in (404, 400) or "http 404" in low_reason or "not found" in low_reason:
                eff_ttl = float(self.not_found_ttl_sec)
            else:
                # Backoff progressivo alinhado ao circuit breaker: 15m -> 30m -> 1h -> 2h -> 4h
                eff_ttl = min(14400.0, 900.0 * (2 ** min(prev_strikes, 4)))

            res_disk: dict[str, Any] = {}
            if de is not None:
                try:
                    res_disk = de.demote_and_quarantine_model(
                        model_id=mid,
                        provider_id=eff_prov,
                        reason=eff_reason,
                        ttl_sec=eff_ttl,
                        http_status=item_status,
                        buzz_dir=self.buzz_dir,
                    )
                except Exception:
                    res_disk = {}

            new_strikes = max(1, int(res_disk.get("strikes") or (prev_strikes + 1)))
            until_ts = now_t + eff_ttl
            with self._lock:
                self._circuit_open_until[key] = until_ts
                self._circuit_reasons[key] = eff_reason
                self._circuit_strikes[key] = new_strikes
                self._cp_mtime = 0.0
                self.auto_reeval_stats["demoted"] += 1

            results.append(
                {
                    "model": mid,
                    "provider": eff_prov,
                    "reason": eff_reason,
                    "httpStatus": item_status,
                    "strikes": new_strikes,
                    "ttl_sec": round(eff_ttl, 1),
                    "until": res_disk.get("until") or datetime.fromtimestamp(until_ts, timezone.utc).isoformat(),
                }
            )

        return {
            "ok": True,
            "quarantined": results,
            "count": len(results),
            "quarantined_models": self.get_quarantined_models(),
        }

    def release_quarantined_model(self, model_id: str, provider_id: str | None = None) -> dict[str, Any]:
        """Solta imediatamente um modelo específico da quarentena (disco + memória) e reconstrói escadas."""
        mid = str(model_id or "").strip()
        if not mid:
            return {"ok": False, "error": "model_id vazio", "released": False}
        key = mid.lower()
        de = _import_discover_eval()
        was_in_disk = False
        prov = provider_id
        if de is not None:
            try:
                disk_q = de.load_quarantine(self.scratch_dir)
                if key in disk_q:
                    was_in_disk = True
                    if not prov:
                        prov = str(disk_q[key].get("provider") or "") or None
            except Exception:
                pass
        with self._lock:
            was_in_mem = key in self._circuit_open_until
        self.close_circuit(mid, prov)
        if de is not None:
            try:
                de.clear_model_quarantine(mid, buzz_dir=self.buzz_dir)
                if hasattr(de, "rebuild_tier_ladders_from_cp"):
                    de.rebuild_tier_ladders_from_cp(buzz_dir=self.buzz_dir)
            except Exception:
                pass
        with self._lock:
            self._cp_mtime = 0.0
        return {
            "ok": True,
            "model": mid,
            "released": bool(was_in_disk or was_in_mem),
            "quarantined_models": self.get_quarantined_models(),
        }

    def get_control_plane(self) -> dict[str, Any]:
        if not self.control_plane_path.exists():
            return {}
        reloaded = False
        try:
            mtime = self.control_plane_path.stat().st_mtime
            with self._lock:
                if mtime != self._cp_mtime or not self._cp_cache:
                    self._cp_cache = json.loads(self.control_plane_path.read_text(encoding="utf-8"))
                    self._cp_mtime = mtime
                    reloaded = True
                cp = self._cp_cache
            if reloaded:
                self.get_groups_registry(force=True)
            return cp
        except Exception:
            return self._cp_cache

    def is_session_header_attribution_enabled(self) -> bool:
        """Retorna True se attribution.session_header estiver ligado no model-control-plane.json (padrão: True)."""
        cp = self.get_control_plane()
        if not isinstance(cp, dict):
            return True
        attr = cp.get("attribution")
        if isinstance(attr, dict) and "session_header" in attr and attr["session_header"] is not None:
            return bool(attr["session_header"])
        return True

    def get_routing_policy(self) -> dict[str, Any]:
        if not self.routing_policy_path.exists():
            return {}
        try:
            mtime = self.routing_policy_path.stat().st_mtime
            with self._lock:
                if mtime != self._policy_mtime or not self._policy_cache:
                    self._policy_cache = json.loads(self.routing_policy_path.read_text(encoding="utf-8"))
                    self._policy_mtime = mtime
                return self._policy_cache
        except Exception:
            return self._policy_cache

    def _extract_policy_sets(self) -> tuple[set[str], set[str], set[str], bool]:
        """Retorna (blocked_or_disabled, vip_models, explicit_auto_overrides, auto_protect_anthropic)."""
        pol = self.get_routing_policy()
        vp = pol.get("vipPolicy") if isinstance(pol.get("vipPolicy"), dict) else {}
        blocked: set[str] = set()
        for arr in (pol.get("blockedModels"), pol.get("disabledModels"), vp.get("blockedModels")):
            if isinstance(arr, list):
                for x in arr:
                    s = str(x or "").strip().lower()
                    if s:
                        blocked.add(s)
        vip: set[str] = set()
        for arr in (pol.get("vipModels"), vp.get("vipModels")):
            if isinstance(arr, list):
                for x in arr:
                    s = str(x or "").strip().lower()
                    if s:
                        vip.add(s)
        auto_overrides: set[str] = set()
        for arr in (pol.get("explicitAutoOverrides"), vp.get("explicitAutoOverrides")):
            if isinstance(arr, list):
                for x in arr:
                    s = str(x or "").strip().lower()
                    if s:
                        auto_overrides.add(s)
        auto_protect_anthropic = vp.get("autoProtectAnthropic", True) is not False
        return blocked, vip, auto_overrides, auto_protect_anthropic

    def _is_model_allowed_in_group(self, model_id: str, provider_id: str, group_key: str) -> bool:
        ml = model_id.strip().lower()
        if not ml:
            return False
        is_iris = group_key == "group/vip-iris"
        is_vip_group = group_key in ("group/vip-iris", "group/vip-leadership")
        if not is_iris and ml == "gpt-6.1-terra":
            return False
        blocked, vip, auto_overrides, auto_protect_anthropic = self._extract_policy_sets()
        # Modelos desativados ou bloqueados nunca entram em nenhum tier
        if ml in blocked:
            return False
        # Em tiers de workers (Pool Auto), exclui modelos marcados como VIP
        if not is_vip_group:
            if ml in vip and ml not in auto_overrides:
                return False
            if auto_protect_anthropic and provider_id == "nexusmind_anthropic" and ml not in auto_overrides:
                return False
        return True

    def get_manual_tier_ladders(self) -> dict[str, list[dict[str, Any]]]:
        pol = self.get_routing_policy()
        raw = pol.get("manualTierLadders")
        if not isinstance(raw, dict):
            return {}
        out: dict[str, list[dict[str, Any]]] = {}
        for gkey, entries in raw.items():
            if not isinstance(entries, list) or len(entries) == 0:
                continue
            cleaned: list[dict[str, Any]] = []
            seen: set[tuple[str, str]] = set()
            for entry in entries:
                if not isinstance(entry, dict):
                    continue
                m = str(entry.get("model") or "").strip()
                if not m:
                    continue
                p = str(entry.get("provider") or infer_provider(m)).strip()
                sig = (m.lower(), p.lower())
                if sig in seen:
                    continue
                seen.add(sig)
                cleaned.append({"model": m, "provider": p, "manual": True})
            if cleaned:
                out[str(gkey)] = cleaned
        return out

    def get_effective_tier_groups(self) -> dict[str, list[dict[str, Any]]]:
        """Retorna tierFallbackGroups já filtrados ao vivo por blockedModels, disabledModels e vipModels.

        Se o usuário definiu uma escada manual em `manualTierLadders` (nexusmind-routing-policy.json),
        a ordem e o par (modelo, API) escolhidos manualmente têm precedência absoluta naquele tier,
        independente da classificação automática ou proteção VIP/Anthropic.
        """
        cp = self.get_control_plane()
        raw_groups = cp.get("tierFallbackGroups") or {}
        manual_ladders = self.get_manual_tier_ladders()
        out: dict[str, list[dict[str, Any]]] = {}
        all_keys = list(raw_groups.keys())
        for mk in manual_ladders.keys():
            if mk not in all_keys:
                all_keys.append(mk)

        for gkey in all_keys:
            if gkey in manual_ladders:
                out[gkey] = list(manual_ladders[gkey])
                continue
            entries = raw_groups.get(gkey)
            if not isinstance(entries, list):
                continue
            filtered: list[dict[str, Any]] = []
            seen: set[str] = set()
            for entry in entries:
                m = str(entry.get("model") or "").strip()
                p = str(entry.get("provider") or infer_provider(m)).strip()
                ml = m.lower()
                if not m or ml in seen:
                    continue
                if not self._is_model_allowed_in_group(m, p, gkey):
                    continue
                seen.add(ml)
                filtered.append(entry)
            out[gkey] = filtered

        # Backfill de segurança nos tiers VIP apenas quando NÃO estiverem em modo manual
        safety_pool = (out.get("group/frontier") or []) + (out.get("group/code") or [])
        for vip_key in ("group/vip-leadership", "group/vip-iris"):
            if vip_key in manual_ladders:
                continue
            cur = out.get(vip_key)
            if isinstance(cur, list):
                seen_v = {str(x.get("model") or "").strip().lower() for x in cur}
                cur_providers = {str(x.get("provider") or infer_provider(str(x.get("model") or ""))).strip() for x in cur}
                # Garante pelo menos 2 backups cross-provider DENTRO dos primeiros 5 slots (evita corte em [:5])
                if len(cur_providers) < 2:
                    cross_backups: list[dict[str, Any]] = []
                    for cand in safety_pool:
                        cm = str(cand.get("model") or "").strip()
                        cpv = str(cand.get("provider") or infer_provider(cm)).strip()
                        cl = cm.lower()
                        if not cm or cl in seen_v or cl == "gpt-6.1-terra" or cpv in cur_providers:
                            continue
                        if not self._is_model_allowed_in_group(cm, cpv, vip_key):
                            continue
                        seen_v.add(cl)
                        cross_backups.append(cand)
                        if len(cross_backups) >= 2:
                            break
                    if cross_backups:
                        keep_head = max(1, 5 - len(cross_backups))
                        cur = cur[:keep_head] + cross_backups
                if len(cur) < 5:
                    for cand in safety_pool:
                        cm = str(cand.get("model") or "").strip()
                        cpv = str(cand.get("provider") or infer_provider(cm)).strip()
                        cl = cm.lower()
                        if not cm or cl in seen_v or cl == "gpt-6.1-terra":
                            continue
                        if not self._is_model_allowed_in_group(cm, cpv, vip_key):
                            continue
                        seen_v.add(cl)
                        cur.append(cand)
                        if len(cur) >= 5:
                            break
                out[vip_key] = cur
        return out

    def is_circuit_open(self, model_id: str, now: float | None = None) -> bool:
        now_t = time.time() if now is None else now
        key = model_id.strip().lower()
        with self._lock:
            exp = self._circuit_open_until.get(key)
            if exp is None:
                return False
            if exp <= now_t:
                self._circuit_open_until.pop(key, None)
                self._circuit_reasons.pop(key, None)
                return False
            return True

    def is_provider_circuit_open(self, provider_id: str, now: float | None = None) -> bool:
        now_t = time.time() if now is None else now
        key = provider_id.strip().lower()
        with self._lock:
            exp = self._provider_open_until.get(key)
            if exp is None:
                return False
            if exp <= now_t:
                self._provider_open_until.pop(key, None)
                self._provider_reasons.pop(key, None)
                return False
            return True

    def open_circuit(
        self,
        model_id: str,
        reason: str,
        provider_id: str | None = None,
        provider_wide: bool = False,
        http_status: int | None = None,
    ) -> None:
        now_t = time.time()
        key = model_id.strip().lower()
        low_reason = (reason or "").lower()
        is_hard_dead = (
            http_status in (404, 400)
            or "http 404" in low_reason
            or "not found" in low_reason
        )
        is_malformed_tool = "malformed_function_call" in low_reason
        should_quarantine = False
        quarantine_ttl = 0.0
        with self._lock:
            strikes = self._circuit_strikes.get(key, 0) + 1
            self._circuit_strikes[key] = strikes
            malformed_hits = 0
            if is_malformed_tool:
                recent_hits = [t for t in self._malformed_tool_hits.get(key, []) if now_t - t <= 3600.0]
                recent_hits.append(now_t)
                self._malformed_tool_hits[key] = recent_hits
                malformed_hits = len(recent_hits)
            if is_hard_dead:
                ttl = self.not_found_ttl_sec
                should_quarantine = True
                quarantine_ttl = ttl
            elif is_malformed_tool:
                if malformed_hits >= 2:
                    # 2+ erros de tool-calling em 1h (mesmo com 200 OK no meio): quarentena persistente (2h -> 4h)
                    ttl = min(14400.0, 7200.0 * (2 ** min(malformed_hits - 2, 1)))
                    should_quarantine = True
                    quarantine_ttl = ttl
                else:
                    # 1o erro de tool-calling: afasta por 15 min (em vez de 3 min)
                    ttl = max(self.circuit_ttl_sec, 900.0)
            elif strikes >= 2:
                # Reincidencia (>=2 falhas): quarentena persistente progressiva (15m -> 30m -> 1h -> 2h -> 4h)
                ttl = min(14400.0, 900.0 * (2 ** min(strikes - 2, 4)))
                should_quarantine = True
                quarantine_ttl = ttl
            else:
                ttl = self.circuit_ttl_sec
            self._circuit_open_until[key] = now_t + ttl
            self._circuit_reasons[key] = reason[:160]
            if provider_id and provider_wide:
                pkey = provider_id.strip().lower()
                bucket = self._provider_recent_failed_models.setdefault(pkey, {})
                # Expira registros antigos (> provider_circuit_ttl_sec)
                bucket = {m: ts for m, ts in bucket.items() if now_t - ts <= self.provider_circuit_ttl_sec}
                bucket[key] = now_t
                self._provider_recent_failed_models[pkey] = bucket
                if len(bucket) >= self.provider_trip_threshold:
                    self._provider_open_until[pkey] = now_t + self.provider_circuit_ttl_sec
                    self._provider_reasons[pkey] = (
                        f"Pool outage ({len(bucket)} models): {reason[:120]}"
                    )

        # Loop fechado autonomo: persiste quarentena, rebaixa nota e reconstroi Top-5 imediatamente
        if should_quarantine:
            de = _import_discover_eval()
            if de is not None:
                try:
                    de.demote_and_quarantine_model(
                        model_id=model_id,
                        provider_id=provider_id or infer_provider(model_id),
                        reason=reason,
                        ttl_sec=quarantine_ttl,
                        http_status=http_status,
                        buzz_dir=self.buzz_dir,
                    )
                    with self._lock:
                        self._cp_mtime = 0.0
                        self.auto_reeval_stats["demoted"] += 1
                except Exception:
                    pass

    def close_circuit(self, model_id: str, provider_id: str | None = None) -> None:
        key = model_id.strip().lower()
        with self._lock:
            self._circuit_open_until.pop(key, None)
            self._circuit_reasons.pop(key, None)
            self._circuit_strikes.pop(key, None)
            if provider_id:
                pkey = provider_id.strip().lower()
                self._provider_open_until.pop(pkey, None)
                self._provider_reasons.pop(pkey, None)
                bucket = self._provider_recent_failed_models.get(pkey)
                if bucket:
                    bucket.pop(key, None)

    def record_latency(self, model_id: str, latency_ms: int) -> None:
        """Circuit breaker de latência: abre circuito se um modelo travar >=120s ou >=60s 2x seguidas."""
        key = model_id.strip().lower()
        if not key or latency_ms <= 0:
            return
        if latency_ms >= self.extreme_turn_threshold_ms:
            self._consecutive_slow_turns[key] = 0
            self.open_circuit(model_id, f"slow_turn_extreme ({latency_ms}ms >= {self.extreme_turn_threshold_ms}ms)")
            return
        if latency_ms >= self.slow_turn_threshold_ms:
            cnt = self._consecutive_slow_turns.get(key, 0) + 1
            self._consecutive_slow_turns[key] = cnt
            if cnt >= 2:
                self._consecutive_slow_turns[key] = 0
                self.open_circuit(model_id, f"slow_turn_2x ({latency_ms}ms >= {self.slow_turn_threshold_ms}ms)")
        else:
            self._consecutive_slow_turns.pop(key, None)

    def reset_all_circuits(self) -> dict[str, int]:
        with self._lock:
            m_count = len(self._circuit_open_until)
            p_count = len(self._provider_open_until)
            self._circuit_open_until.clear()
            self._circuit_reasons.clear()
            self._circuit_strikes.clear()
            self._malformed_tool_hits.clear()
            self._provider_open_until.clear()
            self._provider_reasons.clear()
            self._provider_recent_failed_models.clear()
            self._consecutive_slow_turns.clear()
            self._cp_mtime = 0.0
        de = _import_discover_eval()
        q_cleared = 0
        if de is not None:
            try:
                q = de.load_quarantine(self.scratch_dir)
                q_cleared = len(q)
                if q_cleared:
                    de.save_quarantine(self.scratch_dir, {})
            except Exception:
                pass
        return {"models_cleared": m_count, "providers_cleared": p_count, "quarantine_cleared": q_cleared}

    def run_auto_reeval_cycle(
        self,
        now_ts: float | None = None,
        qualify_fn: Any = None,
        discover_fn: Any = None,
        stale_cp_sec: float = 21600.0,
        sessions_db: Path | None = None,
    ) -> dict[str, Any]:
        """Ciclo autonomo de deteccao de loops comportamentais, reavaliacao de quarentenas expiradas e refresh periodico (>6h)."""
        if not self._reeval_lock.acquire(blocking=False):
            return {"skipped": True, "reason": "already_running"}
        try:
            de = _import_discover_eval()
            if de is None:
                return {"skipped": True, "reason": "discover_eval_unavailable"}
            now = time.time() if now_ts is None else float(now_ts)
            q_fn = qualify_fn or de.qualify_single_model
            d_fn = discover_fn or de.run_discover_and_eval

            reevaluated = 0
            promoted = 0
            re_quarantined = 0
            radar_quarantined = 0
            behavioral_quarantined = 0
            discovery_ran = False
            promoted_updates: dict[str, dict[str, Any]] = {}

            # 0a. Reconcilia loops criticos do Goose Loop Radar (COMANDO_REPETIDO / LOOP_SUSPEITO / STALLED_THINKING)
            if hasattr(de, "reconcile_radar_loop_quarantines"):
                try:
                    rq = de.reconcile_radar_loop_quarantines(buzz_dir=self.buzz_dir, sessions_db=sessions_db)
                    for item in (rq or {}).get("quarantined") or []:
                        rmid = str(item.get("model") or "").strip()
                        if not rmid:
                            continue
                        with self._lock:
                            self._circuit_open_until[rmid.lower()] = time.time() + 21600.0
                            self._circuit_reasons[rmid.lower()] = str(item.get("reason") or "radar_loop")[:160]
                            self._cp_mtime = 0.0
                        radar_quarantined += 1
                except Exception:
                    pass

            # 0b. Detector comportamental nativo (ultimos 10 min, mesma tool + args repetida >= 25x)
            if hasattr(de, "reconcile_behavioral_loop_quarantines"):
                try:
                    bq = de.reconcile_behavioral_loop_quarantines(
                        buzz_dir=self.buzz_dir,
                        sessions_db=sessions_db,
                        window_sec=600.0,
                        min_repeats=25,
                        ttl_sec=21600.0,
                        now_ts=now,
                    )
                    for item in (bq or {}).get("quarantined") or []:
                        bmid = str(item.get("model") or "").strip()
                        if not bmid:
                            continue
                        with self._lock:
                            self._circuit_open_until[bmid.lower()] = time.time() + 21600.0
                            self._circuit_reasons[bmid.lower()] = str(item.get("reason") or "loop_comportamental")[:160]
                            self._cp_mtime = 0.0
                        behavioral_quarantined += 1
                except Exception:
                    pass

            # 1. Reavalia modelos cuja quarentena expirou
            q_entries = de.load_quarantine(self.scratch_dir, now)
            garbage_purged = False
            for key, entry in list(q_entries.items()):
                mid = str(entry.get("model") or key)
                if hasattr(de, "is_garbage_or_non_agent") and de.is_garbage_or_non_agent(mid):
                    self.close_circuit(mid, entry.get("provider"))
                    q_entries.pop(key, None)
                    garbage_purged = True
                    continue
                until_ts = float(entry.get("untilTs") or 0.0)
                if until_ts > now:
                    continue
                prov = str(entry.get("provider") or infer_provider(mid))
                prev_strikes = max(1, int(entry.get("strikes") or 1))
                prev_ttl = float(entry.get("ttlSec") or self.not_found_ttl_sec)
                http_status = entry.get("httpStatus")
                reevaluated += 1
                try:
                    res = q_fn(mid, prov, buzz_dir=self.buzz_dir, upstream_base=self.upstream_base)
                except Exception as exc:
                    res = {"ok": False, "evalApproved": False, "error": str(exc)[:140]}

                if isinstance(res, dict) and res.get("ok") and res.get("evalApproved"):
                    self.close_circuit(mid, prov)
                    de.clear_model_quarantine(mid, buzz_dir=self.buzz_dir)
                    promoted_updates[mid.lower()] = {
                        "model": mid,
                        "provider": prov,
                        "evalScore": res.get("evalScore"),
                        "tierScores": res.get("tierScores"),
                        "policyState": res.get("policyState"),
                    }
                    with self._lock:
                        self._cp_mtime = 0.0
                    promoted += 1
                else:
                    # Ainda falhando -> renova quarentena com backoff progressivo (ate 24h)
                    backoff_ttl = min(86400.0, max(1800.0, prev_ttl * 2.0, self.not_found_ttl_sec if http_status in (404, 400) else 1800.0))
                    err_reason = str((res or {}).get("error") or entry.get("reason") or "reeval_failed")
                    de.demote_and_quarantine_model(
                        model_id=mid,
                        provider_id=prov,
                        reason=f"reeval_failed: {err_reason}"[:160],
                        ttl_sec=backoff_ttl,
                        http_status=http_status,
                        buzz_dir=self.buzz_dir,
                    )
                    with self._lock:
                        self._circuit_open_until[mid.lower()] = time.time() + backoff_ttl
                        self._circuit_reasons[mid.lower()] = f"reeval_failed: {err_reason}"[:160]
                        self._circuit_strikes[mid.lower()] = prev_strikes + 1
                        self._cp_mtime = 0.0
                    re_quarantined += 1

            if garbage_purged:
                de.save_quarantine(self.scratch_dir, q_entries)

            # 1b. Quando um modelo sai da quarentena, reconstroi imediatamente tierFallbackGroups (sem esperar 6h)
            if promoted > 0 and hasattr(de, "rebuild_tier_ladders_from_cp"):
                try:
                    de.rebuild_tier_ladders_from_cp(buzz_dir=self.buzz_dir, promoted_updates=promoted_updates)
                    with self._lock:
                        self._cp_mtime = 0.0
                except Exception:
                    pass

            # 2. Refresh periodico do Control Plane se estiver mais velho que stale_cp_sec (padrao 6h)
            cp_is_stale = False
            if not self.control_plane_path.exists():
                cp_is_stale = True
            else:
                try:
                    cp_age = now - self.control_plane_path.stat().st_mtime
                    cp_data = self.get_control_plane()
                    upd = cp_data.get("updatedAt")
                    if isinstance(upd, str) and upd:
                        try:
                            upd_ts = datetime.fromisoformat(upd.replace("Z", "+00:00")).timestamp()
                            cp_age = max(0.0, now - upd_ts)
                        except Exception:
                            pass
                    if cp_age >= stale_cp_sec:
                        cp_is_stale = True
                except Exception:
                    cp_is_stale = False

            if cp_is_stale:
                try:
                    d_fn(buzz_dir=self.buzz_dir, upstream_base=self.upstream_base, max_models=80, force=False, workers=4)
                    with self._lock:
                        self._cp_mtime = 0.0
                    discovery_ran = True
                except Exception:
                    pass

            with self._lock:
                self.auto_reeval_stats["reevaluated"] += reevaluated
                self.auto_reeval_stats["promoted"] += promoted
                self.auto_reeval_stats["re_quarantined"] += re_quarantined
                if discovery_ran:
                    self.auto_reeval_stats["discovery_runs"] += 1
                self.auto_reeval_stats["last_reeval_at"] = datetime.now(timezone.utc).isoformat()

            return {
                "ok": True,
                "reevaluated": reevaluated,
                "promoted": promoted,
                "re_quarantined": re_quarantined,
                "discovery_ran": discovery_ran,
            }
        finally:
            self._reeval_lock.release()

    def get_open_circuits(self) -> dict[str, dict[str, Any]]:
        now_t = time.time()
        out: dict[str, dict[str, Any]] = {}
        with self._lock:
            for k, exp in list(self._circuit_open_until.items()):
                if exp <= now_t:
                    self._circuit_open_until.pop(k, None)
                    self._circuit_reasons.pop(k, None)
                else:
                    out[k] = {
                        "remaining_sec": round(exp - now_t, 1),
                        "reason": self._circuit_reasons.get(k, ""),
                    }
        return out

    def get_open_provider_circuits(self) -> dict[str, dict[str, Any]]:
        now_t = time.time()
        out: dict[str, dict[str, Any]] = {}
        with self._lock:
            for k, exp in list(self._provider_open_until.items()):
                if exp <= now_t:
                    self._provider_open_until.pop(k, None)
                    self._provider_reasons.pop(k, None)
                else:
                    out[k] = {
                        "remaining_sec": round(exp - now_t, 1),
                        "reason": self._provider_reasons.get(k, ""),
                    }
        return out

    def has_api_key(self, provider_id: str) -> bool:
        """Retorna True se o provedor possui chave de API carregada e não vazia."""
        pid = (provider_id or "").strip()
        if not pid:
            return False
        val = self.api_keys.get(pid)
        return isinstance(val, str) and bool(val.strip())

    def _get_pi_models_catalog(self) -> dict[str, list[str]]:
        """Indexa {model_lower: [provider_ids]} a partir de .pi/models.json (cache por mtime)."""
        target_path: Path | None = None
        for cand in (self.buzz_dir / ".pi" / "models.json", self.buzz_dir / ".pi" / "agent" / "models.json"):
            if cand.exists():
                target_path = cand
                break
        if target_path is None:
            return {}
        try:
            mtime = target_path.stat().st_mtime
            with self._lock:
                if mtime == self._pi_models_mtime and self._pi_models_cache:
                    return self._pi_models_cache
            parsed = json.loads(target_path.read_text(encoding="utf-8"))
            providers_obj = parsed.get("providers") if isinstance(parsed, dict) else None
            index: dict[str, list[str]] = {}
            if isinstance(providers_obj, dict):
                for pid, pdata in providers_obj.items():
                    if not isinstance(pid, str) or pid in ("nexusmind_router", "nexusmind_responses"):
                        continue
                    if not isinstance(pdata, dict):
                        continue
                    pmodels = pdata.get("models")
                    model_ids: list[str] = []
                    if isinstance(pmodels, dict):
                        model_ids = [str(k).strip() for k in pmodels.keys() if str(k).strip()]
                    elif isinstance(pmodels, list):
                        for item in pmodels:
                            if isinstance(item, str) and item.strip():
                                model_ids.append(item.strip())
                            elif isinstance(item, dict):
                                mid = str(item.get("id") or item.get("name") or "").strip()
                                if mid:
                                    model_ids.append(mid)
                    for mid in model_ids:
                        ml = mid.lower()
                        lst = index.setdefault(ml, [])
                        if pid not in lst:
                            lst.append(pid)
            with self._lock:
                self._pi_models_cache = index
                self._pi_models_mtime = mtime
            return index
        except Exception:
            return self._pi_models_cache

    def get_catalog_providers_for_model(self, model_id: str) -> list[str]:
        """Retorna todos os provedores que servem `model_id` segundo o control plane e catálogo local."""
        ml = (model_id or "").strip().lower()
        if not ml:
            return []
        found: list[str] = []

        def _add(pid: Any) -> None:
            p = str(pid or "").strip()
            if p and p not in ("nexusmind_router", "nexusmind_responses") and p not in found:
                found.append(p)

        cp = self.get_control_plane()
        if isinstance(cp, dict):
            for entry in cp.get("models") or []:
                if not isinstance(entry, dict):
                    continue
                if str(entry.get("model") or "").strip().lower() != ml:
                    continue
                _add(entry.get("provider"))
                if isinstance(entry.get("providers"), list):
                    for p in entry["providers"]:
                        _add(p)
            tfg = cp.get("tierFallbackGroups")
            if isinstance(tfg, dict):
                for entries in tfg.values():
                    if not isinstance(entries, list):
                        continue
                    for entry in entries:
                        if not isinstance(entry, dict):
                            continue
                        if str(entry.get("model") or "").strip().lower() == ml:
                            _add(entry.get("provider"))

        pi_catalog = self._get_pi_models_catalog()
        for p in pi_catalog.get(ml) or []:
            _add(p)

        return found

    def get_discovery_score_for_model(self, model_id: str, provider_id: str) -> float:
        """Retorna score de discovery/eval do par (model_id, provider_id) no control plane."""
        ml = (model_id or "").strip().lower()
        pid = (provider_id or "").strip()
        if not ml:
            return 0.0
        cp = self.get_control_plane()
        if not isinstance(cp, dict):
            return 0.0
        fallback_score = 0.0
        for entry in cp.get("models") or []:
            if not isinstance(entry, dict):
                continue
            if str(entry.get("model") or "").strip().lower() != ml:
                continue
            sc = float(entry.get("evalScore") or entry.get("qualityScore") or 0.0)
            if str(entry.get("provider") or "").strip() == pid:
                return sc
            fallback_score = max(fallback_score, sc)
        return fallback_score

    def resolve_concrete_model_providers(self, model_id: str) -> list[str]:
        """Resolve os provedores válidos (com chave carregada) para um modelo concreto.

        Quando ~/.buzz/.scratch/nexusmind-groups.json existe, consulta o índice dinâmico
        model -> [grupos] e ordena por: circuito fechado -> plataforma nativa -> score de discovery.
        Grupos sem chave (has_key=false ou sem chave carregada) nunca entram como candidatos.
        Só recorre a `infer_provider` se o modelo não estiver em nenhum grupo do registro.
        """
        ml = (model_id or "").strip().lower()
        if not ml:
            return []

        groups, model_index = self.get_groups_registry()
        if groups is not None:
            serving = list(model_index.get(ml) or [])
            if serving:
                ranked = _group_registry.rank_groups_for_model(
                    model_id,
                    serving,
                    self.api_keys,
                    is_circuit_open=self.is_provider_circuit_open,
                    get_discovery_score=self.get_discovery_score_for_model,
                    respect_has_key_flag=True,
                )
                return [str(g["provider_id"]) for g in ranked]

            groups_by_pid = {str(g["provider_id"]): g for g in groups if g.get("provider_id")}
            catalog_providers = self.get_catalog_providers_for_model(model_id)
            if catalog_providers:
                cat_groups = [
                    groups_by_pid.get(
                        p,
                        {"provider_id": p, "name": p, "platform": p.removeprefix("nexusmind_") or "openai", "has_key": True},
                    )
                    for p in catalog_providers
                ]
                ranked = _group_registry.rank_groups_for_model(
                    model_id,
                    cat_groups,
                    self.api_keys,
                    is_circuit_open=self.is_provider_circuit_open,
                    get_discovery_score=self.get_discovery_score_for_model,
                    respect_has_key_flag=True,
                )
                return [str(g["provider_id"]) for g in ranked]

            native = infer_provider(model_id)
            native_grp = groups_by_pid.get(native)
            if native_grp is not None and native_grp.get("has_key") is False:
                return []
            return [native] if self.has_api_key(native) else []

        # Seed de compatibilidade quando nexusmind-groups.json não existe
        seed_by_pid = {str(g["provider_id"]): g for g in _group_registry.LEGACY_SEED_GROUPS}
        native = infer_provider(model_id)
        catalog_providers = self.get_catalog_providers_for_model(model_id)
        if catalog_providers:
            cat_groups = [
                dict(seed_by_pid.get(p) or {"provider_id": p, "name": p, "platform": p.removeprefix("nexusmind_") or "openai"}, has_key=True)
                for p in catalog_providers
            ]
            ranked = _group_registry.rank_groups_for_model(
                model_id,
                cat_groups,
                self.api_keys,
                is_circuit_open=self.is_provider_circuit_open,
                get_discovery_score=self.get_discovery_score_for_model,
                respect_has_key_flag=False,
            )
            return [str(g["provider_id"]) for g in ranked]

        fallback_provs = [native]
        gemini_seed = _SEED_PROVIDER_BY_PLATFORM["gemini"]
        bridge_seed = _SEED_PROVIDER_BY_PLATFORM["antigravity"]
        if native == gemini_seed and not self.has_api_key(gemini_seed):
            fallback_provs.append(bridge_seed)
        return [p for p in fallback_provs if self.has_api_key(p)]

    def _default_provider_for(self, model_id: str) -> str:
        provs = self.resolve_concrete_model_providers(model_id)
        if provs:
            return provs[0]
        return infer_provider(model_id)

    def resolve_candidates(self, requested_model: str) -> list[dict[str, str]]:
        """Retorna lista ordenada de candidatos [{model, provider}] respeitando VIP, bloqueios ao vivo e Circuit Breakers."""
        req = (requested_model or "").strip()
        req_low = req.lower()
        groups = self.get_effective_tier_groups()
        is_iris_req = req_low in ("tier/vip-iris", "group/vip-iris", "gpt-6.1-terra")
        effective_group = TIER_ALIAS_TO_GROUP.get(req_low) or ("group/vip-iris" if is_iris_req else "group/code")

        raw_ladder: list[dict[str, str]] = []
        group_key = TIER_ALIAS_TO_GROUP.get(req_low)
        if group_key and isinstance(groups.get(group_key), list):
            for entry in groups[group_key]:
                m = str(entry.get("model") or "").strip()
                p = str(entry.get("provider") or infer_provider(m)).strip()
                if m:
                    raw_ladder.append({"model": m, "provider": p})
        elif req and not group_key:
            for p in self.resolve_concrete_model_providers(req):
                raw_ladder.append({"model": req, "provider": p})
            fallback_group = "group/vip-iris" if is_iris_req else "group/code"
            for entry in groups.get(fallback_group) or []:
                m = str(entry.get("model") or "").strip()
                p = str(entry.get("provider") or infer_provider(m)).strip()
                if m and m.lower() != req_low:
                    raw_ladder.append({"model": m, "provider": p})

        if not raw_ladder:
            if is_iris_req:
                raw_ladder = [
                    {"model": "gpt-6.1-terra", "provider": "nexusmind_openai"},
                    {"model": "gpt-6.2-sol", "provider": "nexusmind_openai"},
                    {"model": "claude-sonnet-4-6", "provider": "nexusmind_anthropic"},
                ]
            else:
                raw_ladder = [
                    {"model": "codex-auto-review", "provider": self._default_provider_for("codex-auto-review")},
                    {"model": "gemini-2.5-flash", "provider": self._default_provider_for("gemini-2.5-flash")},
                    {"model": "gemini-4-hydrogen-high", "provider": self._default_provider_for("gemini-4-hydrogen-high")},
                ]

        manual_ladders = self.get_manual_tier_ladders()
        is_manual_group = bool(group_key and group_key in manual_ladders)

        # Em modo manual, respeita exatamente os modelos/APIs escolhidos pelo usuário.
        # Em modo automático, filtra contra VIP, blockedModels e disabledModels ao vivo.
        filtered: list[dict[str, str]] = []
        seen: set[tuple[str, str]] = set()
        for c in raw_ladder:
            sig = (c["model"].lower(), c["provider"].lower())
            if sig in seen:
                continue
            if not is_manual_group and not self._is_model_allowed_in_group(c["model"], c["provider"], effective_group):
                continue
            seen.add(sig)
            filtered.append(c)

        now_t = time.time()
        healthy = [
            c
            for c in filtered
            if not self.is_circuit_open(c["model"], now_t)
            and not self.is_provider_circuit_open(c["provider"], now_t)
        ]
        # Backfill cross-tier automatico quando o tier primario perde modelos saudaveis (ex.: 404/429 em cascata)
        if not is_manual_group and len(healthy) < 2:
            backfill_order = ("group/reasoning", "group/frontier", "group/code", "group/fast")
            seen_h = {(c["model"].lower(), c["provider"].lower()) for c in healthy}
            for bgrp in backfill_order:
                if bgrp == effective_group:
                    continue
                for entry in groups.get(bgrp) or []:
                    bm = str(entry.get("model") or "").strip()
                    bp = str(entry.get("provider") or infer_provider(bm)).strip()
                    if not bm:
                        continue
                    sig = (bm.lower(), bp.lower())
                    if sig in seen_h:
                        continue
                    if not self._is_model_allowed_in_group(bm, bp, effective_group):
                        continue
                    if self.is_circuit_open(bm, now_t) or self.is_provider_circuit_open(bp, now_t):
                        continue
                    seen_h.add(sig)
                    healthy.append({"model": bm, "provider": bp})
                    if len(healthy) >= 3:
                        break
                if len(healthy) >= 3:
                    break
        cooled = [c for c in filtered if c not in healthy]
        max_len = 8 if is_manual_group else 5
        return (healthy + cooled[:1])[:max_len] if healthy else cooled[:3]

    def _rotate_telemetry_if_needed(self) -> None:
        try:
            if self.telemetry_path.exists() and self.telemetry_path.stat().st_size >= MAX_TELEMETRY_BYTES:
                backup = self.telemetry_path.with_suffix(".jsonl.1")
                if backup.exists():
                    backup.unlink()
                self.telemetry_path.rename(backup)
        except Exception:
            pass

    def record_telemetry(self, entry: dict[str, Any]) -> None:
        try:
            self.telemetry_path.parent.mkdir(parents=True, exist_ok=True)
            line = json.dumps(entry, ensure_ascii=False) + "\n"
            with self._lock:
                self._rotate_telemetry_if_needed()
                with self.telemetry_path.open("a", encoding="utf-8") as f:
                    f.write(line)
        except Exception:
            pass

    def build_metrics_summary(self, max_rows: int = 500, recent_limit: int = 20) -> dict[str, Any]:
        rows: list[dict[str, Any]] = []
        if self.telemetry_path.exists():
            try:
                lines = self.telemetry_path.read_text(encoding="utf-8", errors="replace").splitlines()
                for line in lines[-max_rows:]:
                    line = line.strip()
                    if not line:
                        continue
                    try:
                        rows.append(json.loads(line))
                    except Exception:
                        pass
            except Exception:
                pass

        total = len(rows)
        ok_count = sum(1 for r in rows if int(r.get("status") or 0) == 200)
        failed_count = total - ok_count
        hops_recovered = sum(1 for r in rows if int(r.get("status") or 0) == 200 and int(r.get("hop") or 0) > 0)
        latencies = sorted(int(r.get("latency_ms") or 0) for r in rows if int(r.get("latency_ms") or 0) > 0)
        p50 = latencies[len(latencies) // 2] if latencies else 0

        by_tier: Counter[str] = Counter()
        by_model: Counter[str] = Counter()
        absorbed: Counter[str] = Counter()
        for r in rows:
            by_tier[str(r.get("requested_model") or "unknown")] += 1
            if r.get("actual_model"):
                key = f"{r['actual_model']} ({r.get('provider') or 'nexusmind'})"
                by_model[key] += 1
            for fa in r.get("failed_attempts") or []:
                absorbed[f"{fa.get('model')} HTTP {fa.get('status')}"] += 1

        return {
            "ok": True,
            "service": "nexusmind-local-router",
            "uptime_sec": round(time.time() - self.started_at, 1),
            "process_stats": dict(self.stats),
            "window_size": total,
            "ok_count": ok_count,
            "failed_count": failed_count,
            "success_rate_pct": round((ok_count / total) * 100.0, 2) if total else 100.0,
            "hops_recovered": hops_recovered,
            "p50_latency_ms": p50,
            "by_tier": dict(by_tier.most_common(12)),
            "by_model": dict(by_model.most_common(12)),
            "absorbed_errors": dict(absorbed.most_common(12)),
            "open_circuits": self.get_open_circuits(),
            "open_provider_circuits": self.get_open_provider_circuits(),
            "quarantined_models": self.get_quarantined_models(),
            "auto_reeval_stats": dict(self.auto_reeval_stats),
            "recent_events": list(reversed(rows[-recent_limit:])),
        }


def _extract_usage_from_obj(obj: Any) -> dict[str, int] | None:
    """Extrai métricas normalizadas de tokens de payloads OpenAI ou Anthropic (stream ou JSON)."""
    if not isinstance(obj, dict):
        return None
    u = obj.get("usage")
    if not isinstance(u, dict):
        msg = obj.get("message")
        if isinstance(msg, dict) and isinstance(msg.get("usage"), dict):
            u = msg["usage"]
    if not isinstance(u, dict):
        return None

    in_tok = int(u.get("prompt_tokens") or u.get("input_tokens") or 0)
    out_tok = int(u.get("completion_tokens") or u.get("output_tokens") or 0)
    p_details = u.get("prompt_tokens_details") if isinstance(u.get("prompt_tokens_details"), dict) else {}
    cache_read = int(
        u.get("cache_read_input_tokens")
        or u.get("cache_read_tokens")
        or p_details.get("cached_tokens")
        or 0
    )
    cache_write = int(
        u.get("cache_creation_input_tokens")
        or u.get("cache_write_tokens")
        or 0
    )
    tot_tok = int(u.get("total_tokens") or (in_tok + out_tok + cache_read + cache_write))
    if tot_tok <= 0 and in_tok <= 0 and out_tok <= 0:
        return None
    return {
        "input_tokens": in_tok,
        "output_tokens": out_tok,
        "cache_read_tokens": cache_read,
        "cache_write_tokens": cache_write,
        "total_tokens": tot_tok,
    }


def _extract_usage_from_sse_block(block: bytes) -> dict[str, int] | None:
    if b'"usage"' not in block:
        return None
    latest: dict[str, int] | None = None
    for raw_line in block.splitlines():
        line = raw_line.strip()
        if not line.startswith(b"data:"):
            continue
        payload = line[5:].strip()
        if not payload or payload == b"[DONE]" or b'"usage"' not in payload:
            continue
        try:
            parsed = json.loads(payload.decode("utf-8", errors="replace"))
            u = _extract_usage_from_obj(parsed)
            if u:
                latest = u
        except Exception:
            continue
    return latest


def _extract_error_from_sse_block(block: bytes) -> str | None:
    """Detecta erro fatal de upstream embutido em stream HTTP 200 SSE (ex.: upstream_malformed_function_call).

    Ignora chunks normais (`chat.completion.chunk` com `choices` e sem chave `error`) para evitar
    falsos positivos quando o assistente cita nomes de erro no texto.
    """
    if not block:
        return None
    low = block.lower()
    markers = (
        b"upstream_malformed_function_call",
        b"malformed_function_call",
        b"upstream_error",
        b"no available accounts",
        b"overloaded_error",
        b"rate limit exceeded",
    )
    has_event_error = False
    saw_valid_completion_chunk = False
    for raw_line in block.splitlines():
        line = raw_line.strip()
        if line.lower() == b"event: error":
            has_event_error = True
            continue
        if line.startswith(b"data:"):
            payload = line[5:].strip()
            if payload and payload != b"[DONE]":
                try:
                    parsed = json.loads(payload.decode("utf-8", errors="replace"))
                    if isinstance(parsed, dict):
                        err = parsed.get("error")
                        if isinstance(err, dict):
                            msg = str(err.get("message") or err.get("code") or err.get("type") or "")
                            if msg:
                                return msg[:160]
                            return "sse_upstream_error"
                        elif isinstance(err, str) and err:
                            return err[:160]
                        if str(parsed.get("type") or "").lower() == "error":
                            msg = str(parsed.get("message") or "sse_upstream_error")
                            return msg[:160]
                        if "choices" in parsed or parsed.get("object") in ("chat.completion.chunk", "chat.completion"):
                            saw_valid_completion_chunk = True
                except Exception:
                    pass
    # Tenta JSON direto (para respostas não-SSE)
    stripped = block.strip()
    if stripped.startswith(b"{"):
        try:
            parsed = json.loads(stripped.decode("utf-8", errors="replace"))
            if isinstance(parsed, dict):
                err = parsed.get("error")
                if isinstance(err, dict):
                    msg = str(err.get("message") or err.get("code") or err.get("type") or "")
                    return msg[:160] if msg else "upstream_error"
                if isinstance(err, str) and err:
                    return err[:160]
                if "choices" in parsed or parsed.get("object") in ("chat.completion", "chat.completion.chunk"):
                    return None
        except Exception:
            pass
    if saw_valid_completion_chunk and not has_event_error:
        return None
    if has_event_error or any(m in low for m in markers):
        text = block.decode("utf-8", errors="replace").strip()
        return text[:160] if text else "sse_upstream_error"
    return None


def _read_first_sse_block(upstream_resp: Any) -> bytes:
    """Lê o primeiro bloco de evento SSE (até linha vazia) antes de enviar HTTP 200 ao cliente."""
    buf: list[bytes] = []
    while True:
        line = upstream_resp.readline()
        if not line:
            break
        buf.append(line)
        if line in (b"\n", b"\r\n"):
            # Ignora comentários/keepalives iniciais vazios e continua até o primeiro evento real
            block = b"".join(buf)
            if block.strip().startswith(b":"):
                buf.clear()
                continue
            return block
    return b"".join(buf)


def _stream_with_keepalive(
    upstream_resp: Any,
    wfile: Any,
    keepalive_sec: float = 15.0,
    usage_out: dict[str, int] | None = None,
    error_out: list[str] | None = None,
) -> bool:
    """Repassa SSE do upstream em fronteiras completas de evento (`\\n\\n`), enviando `: keepalive\\n\\n`
    apenas entre eventos completos (nunca no meio de um chunk JSON parcial).

    Retorna True se terminou normalmente, False se o cliente desconectou (abortando o upstream).
    """
    q: queue.Queue[bytes | None | Exception] = queue.Queue(maxsize=64)
    stop_evt = threading.Event()

    def _reader() -> None:
        buf: list[bytes] = []
        try:
            while not stop_evt.is_set():
                line = upstream_resp.readline()
                if not line:
                    if buf:
                        q.put(b"".join(buf))
                        buf.clear()
                    q.put(None)
                    return
                buf.append(line)
                # Emite somente em fronteira completa de evento SSE (linha vazia)
                if line in (b"\n", b"\r\n"):
                    q.put(b"".join(buf))
                    buf.clear()
        except Exception as exc:
            if not stop_evt.is_set():
                if buf:
                    try:
                        q.put(b"".join(buf))
                    except Exception:
                        pass
                q.put(exc)

    t = threading.Thread(target=_reader, daemon=True)
    t.start()
    try:
        while True:
            try:
                item = q.get(timeout=keepalive_sec)
            except queue.Empty:
                try:
                    wfile.write(b": keepalive\n\n")
                    wfile.flush()
                except (BrokenPipeError, ConnectionResetError, OSError):
                    stop_evt.set()
                    try:
                        upstream_resp.close()
                    except Exception:
                        pass
                    return False
                continue

            if item is None:
                return True
            if isinstance(item, Exception):
                return False
            if usage_out is not None:
                found_usage = _extract_usage_from_sse_block(item)
                if found_usage:
                    usage_out.clear()
                    usage_out.update(found_usage)
            if error_out is not None:
                found_err = _extract_error_from_sse_block(item)
                if found_err:
                    error_out.append(found_err)
            try:
                wfile.write(item)
                wfile.flush()
            except (BrokenPipeError, ConnectionResetError, OSError):
                stop_evt.set()
                try:
                    upstream_resp.close()
                except Exception:
                    pass
                return False
    finally:
        stop_evt.set()
        try:
            upstream_resp.close()
        except Exception:
            pass


def make_handler(state: RouterState):
    class LocalRouterHandler(BaseHTTPRequestHandler):
        protocol_version = "HTTP/1.1"

        def log_message(self, format: str, *args: Any) -> None:
            if os.environ.get("ORGFY_ROUTER_DEBUG") == "1":
                super().log_message(format, *args)

        def _send_json(self, status: int, payload: Any, extra_headers: dict[str, str] | None = None) -> None:
            body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
            self.send_response(status)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(body)))
            self.send_header("Access-Control-Allow-Origin", "*")
            for k, v in (extra_headers or {}).items():
                self.send_header(k, v)
            self.end_headers()
            self.wfile.write(body)

        def do_OPTIONS(self) -> None:
            self.send_response(204)
            self.send_header("Access-Control-Allow-Origin", "*")
            self.send_header("Access-Control-Allow-Methods", "GET, POST, DELETE, OPTIONS")
            self.send_header(
                "Access-Control-Allow-Headers",
                "Authorization, Content-Type, X-Local-Router-Token, X-Buzz-Agent, X-Agent-Id, X-Agent-Slug, X-OrgFy-Agent, session_id, X-Session-Id",
            )
            self.end_headers()

        def do_DELETE(self) -> None:
            raw_path = self.path.split("?", 1)[0]
            path, _ = extract_agent_path(raw_path)
            for prefix in ("/quarantine/", "/v1/quarantine/"):
                if path.startswith(prefix):
                    raw_model = urllib.parse.unquote(path[len(prefix):]).strip()
                    if not raw_model:
                        self._send_json(400, {"ok": False, "error": {"message": "Modelo não informado"}})
                        return
                    res = state.release_quarantined_model(raw_model)
                    self._send_json(200, res)
                    return
            self._send_json(404, {"error": {"message": f"Not found: {raw_path}"}})

        def do_GET(self) -> None:
            path = self.path.split("?", 1)[0]
            if path in ("/quarantine", "/v1/quarantine"):
                self._send_json(200, {"ok": True, "quarantined_models": state.get_quarantined_models()})
                return
            if path in ("/health", "/v1/health"):
                disc_report = None
                rep_path = state.scratch_dir / "router-discovery-report.json"
                if rep_path.exists():
                    try:
                        disc_report = json.loads(rep_path.read_text(encoding="utf-8"))
                    except Exception:
                        disc_report = None
                self._send_json(
                    200,
                    {
                        "ok": True,
                        "service": "nexusmind-local-router",
                        "version": "2.4.0",
                        "pid": os.getpid(),
                        "uptime_sec": round(time.time() - state.started_at, 1),
                        "stats": state.stats,
                        "attribution": {
                            "session_header": state.is_session_header_attribution_enabled(),
                        },
                        "open_circuits": state.get_open_circuits(),
                        "open_provider_circuits": state.get_open_provider_circuits(),
                        "quarantined_models": state.get_quarantined_models(),
                        "auto_reeval_stats": dict(state.auto_reeval_stats),
                        "vip_sticky_policy": {
                            "tier": "tier/vip-iris",
                            "retries": state.vip_sticky_retries,
                            "delay_sec": state.vip_sticky_delay_sec,
                        },
                        "discovery_report": disc_report,
                        "manualTierGroups": list(state.get_manual_tier_ladders().keys()),
                        "tierFallbackGroups": state.get_effective_tier_groups(),
                    },
                )
                return
            if path in ("/metrics", "/v1/metrics"):
                self._send_json(200, state.build_metrics_summary())
                return
            if path in ("/v1/models", "/models"):
                now_ts = int(time.time())
                models_out = [
                    {
                        "id": spec["id"],
                        "object": "model",
                        "created": now_ts,
                        "owned_by": "nexusmind-local-router",
                    }
                    for spec in VIRTUAL_TIER_SPECS
                ]
                cp = state.get_control_plane()
                for m in cp.get("models") or []:
                    if m.get("evalApproved") and m.get("online"):
                        models_out.append(
                            {
                                "id": m["model"],
                                "object": "model",
                                "created": now_ts,
                                "owned_by": m.get("provider", "nexusmind"),
                            }
                        )
                self._send_json(200, {"object": "list", "data": models_out})
                return
            self._send_json(404, {"error": {"message": f"Not found: {path}"}})

        def do_POST(self) -> None:
            raw_path = self.path.split("?", 1)[0]
            path, _ = extract_agent_path(raw_path)
            if path in ("/circuits/reset", "/v1/circuits/reset"):
                cleared = state.reset_all_circuits()
                self._send_json(200, {"ok": True, **cleared})
                return
            if path in ("/quarantine", "/v1/quarantine"):
                content_len = int(self.headers.get("Content-Length") or 0)
                raw_body = self.rfile.read(content_len) if content_len > 0 else b"{}"
                try:
                    body = json.loads(raw_body.decode("utf-8"))
                except Exception as exc:
                    self._send_json(400, {"ok": False, "error": {"message": f"Invalid JSON body: {exc}"}})
                    return
                if not isinstance(body, dict):
                    self._send_json(400, {"ok": False, "error": {"message": "JSON body must be an object"}})
                    return
                models_list = body.get("models")
                if models_list is None and body.get("model"):
                    models_list = [body.get("model")]
                if not isinstance(models_list, list) or len(models_list) == 0:
                    self._send_json(400, {"ok": False, "error": {"message": "Informe ao menos um modelo em 'models' ou 'model'"}})
                    return
                reason = str(body.get("reason") or "manual_error_quarantine")
                ttl_raw = body.get("ttl_sec") if "ttl_sec" in body else body.get("ttlSec")
                try:
                    ttl_val = float(ttl_raw) if ttl_raw is not None and float(ttl_raw) > 0 else None
                except Exception:
                    ttl_val = None
                st_raw = body.get("http_status") if "http_status" in body else body.get("httpStatus")
                try:
                    st_val = int(st_raw) if st_raw is not None else None
                except Exception:
                    st_val = None
                res = state.quarantine_models(models_list, reason=reason, ttl_sec=ttl_val, http_status=st_val)
                self._send_json(200, res)
                return
            if path in ("/quarantine/release", "/v1/quarantine/release"):
                content_len = int(self.headers.get("Content-Length") or 0)
                raw_body = self.rfile.read(content_len) if content_len > 0 else b"{}"
                try:
                    body = json.loads(raw_body.decode("utf-8"))
                except Exception as exc:
                    self._send_json(400, {"ok": False, "error": {"message": f"Invalid JSON body: {exc}"}})
                    return
                if not isinstance(body, dict):
                    self._send_json(400, {"ok": False, "error": {"message": "JSON body must be an object"}})
                    return
                raw_models = body.get("models")
                if isinstance(raw_models, list) and len(raw_models) > 0:
                    released_list = []
                    for item in raw_models:
                        m_str = item.get("model") if isinstance(item, dict) else str(item or "")
                        if m_str and str(m_str).strip():
                            r = state.release_quarantined_model(str(m_str).strip())
                            released_list.append({"model": r.get("model"), "released": r.get("released")})
                    self._send_json(200, {"ok": True, "released": released_list, "quarantined_models": state.get_quarantined_models()})
                    return
                single_model = str(body.get("model") or "").strip()
                if not single_model:
                    self._send_json(400, {"ok": False, "error": {"message": "Informe 'model' ou 'models' para soltar da quarentena"}})
                    return
                res = state.release_quarantined_model(single_model)
                self._send_json(200, res)
                return

            if path not in ("/v1/chat/completions", "/chat/completions", "/v1/messages", "/messages"):
                self._send_json(404, {"error": {"message": f"Unsupported endpoint: {raw_path}"}})
                return

            content_len = int(self.headers.get("Content-Length") or 0)
            raw_body = self.rfile.read(content_len) if content_len > 0 else b"{}"
            try:
                req_json = json.loads(raw_body.decode("utf-8"))
            except Exception as exc:
                self._send_json(400, {"error": {"message": f"Invalid JSON body: {exc}"}})
                return

            requested_model = str(req_json.get("model") or "tier/code")
            req_low = requested_model.strip().lower()
            is_vip_iris = req_low in ("tier/vip-iris", "group/vip-iris", "gpt-6.1-terra")
            is_stream = bool(req_json.get("stream"))
            attribution_enabled = state.is_session_header_attribution_enabled()
            client_session_id = extract_client_session_id(self.headers)
            if attribution_enabled:
                agent_slug, agent_source = extract_agent_slug(self.headers, raw_path, req_json, requested_model)
                upstream_session_id = build_attributed_session_id(agent_slug, client_session_id)
            else:
                agent_slug, agent_source = "", ""
                upstream_session_id = sanitize_session_id_value(client_session_id)[:MAX_SESSION_ID_LENGTH]
            candidates = state.resolve_candidates(requested_model)
            state.stats["total_requests"] += 1

            t_start = time.time()
            failed_attempts: list[dict[str, Any]] = []
            last_status = 503
            last_err_body = b'{"error":{"message":"All tier fallback candidates failed"}}'
            last_ct = "application/json"

            for hop_idx, cand in enumerate(candidates):
                cand_model = cand["model"]
                cand_prov = cand["provider"]
                if hop_idx > 0 and state.is_provider_circuit_open(cand_prov):
                    continue
                api_key = state.api_keys.get(cand_prov) or next((v for v in state.api_keys.values() if v), "")

                # VIP Sticky Retry: para Iris no modelo primário (hop 0), tenta até N retries antes de trocar
                max_attempts_this_hop = (
                    1 + state.vip_sticky_retries
                    if (is_vip_iris and hop_idx == 0)
                    else 1
                )

                for attempt_idx in range(max_attempts_this_hop):
                    forward_body = dict(req_json)
                    forward_body["model"] = cand_model
                    is_anthropic_endpoint = path.endswith("/messages")
                    target_path = "/v1/messages" if is_anthropic_endpoint else "/v1/chat/completions"
                    upstream_url = f"{state.upstream_base}{target_path}"

                    headers = {
                        "Content-Type": "application/json",
                        "User-Agent": "NexusMindLocalRouter/2.0",
                        "Authorization": f"Bearer {api_key}",
                    }
                    if upstream_session_id:
                        headers["session_id"] = upstream_session_id
                    if is_anthropic_endpoint or cand_prov == "nexusmind_anthropic":
                        headers["x-api-key"] = api_key
                        headers["anthropic-version"] = self.headers.get("anthropic-version") or "2023-06-01"

                    hop_t0 = time.time()
                    req = urllib.request.Request(
                        upstream_url,
                        data=json.dumps(forward_body, ensure_ascii=False).encode("utf-8"),
                        headers=headers,
                        method="POST",
                    )

                    try:
                        ctx_ssl = _ssl_context() if upstream_url.startswith("https://") else None
                        with urllib.request.urlopen(req, timeout=state.request_timeout_sec, context=ctx_ssl) as resp:
                            resp_status = int(resp.status)
                            resp_ct = resp.headers.get("Content-Type") or "application/json"

                            extra_headers = {
                                "X-NexusMind-Requested-Model": requested_model,
                                "X-NexusMind-Actual-Model": cand_model,
                                "X-NexusMind-Provider": cand_prov,
                                "X-NexusMind-Fallback-Hop": str(hop_idx),
                                "X-NexusMind-Sticky-Attempt": str(attempt_idx),
                            }
                            if agent_slug:
                                extra_headers["X-NexusMind-Agent"] = agent_slug

                            captured_usage: dict[str, int] = {}
                            stream_errors: list[str] = []
                            if is_stream or "text/event-stream" in resp_ct.lower():
                                first_block = _read_first_sse_block(resp)
                                first_err = _extract_error_from_sse_block(first_block)
                                if first_err:
                                    # Erro já no 1º bloco SSE antes de enviar HTTP 200: faz failover in-flight para o próximo modelo!
                                    failed_attempts.append(
                                        {
                                            "model": cand_model,
                                            "provider": cand_prov,
                                            "status": 502,
                                            "attempt": attempt_idx,
                                            "error": f"sse_first_block: {first_err}"[:140],
                                            "latency_ms": int((time.time() - hop_t0) * 1000),
                                        }
                                    )
                                    last_status = 502
                                    last_err_body = first_block or json.dumps({"error": {"message": first_err}}).encode("utf-8")
                                    last_ct = resp_ct
                                    state.open_circuit(
                                        cand_model,
                                        f"sse_error: {first_err}",
                                        provider_id=cand_prov,
                                        provider_wide=is_provider_wide_error(500, first_err),
                                        http_status=500,
                                    )
                                    break
                                self.send_response(resp_status)
                                self.send_header("Content-Type", resp_ct)
                                self.send_header("Cache-Control", "no-cache")
                                self.send_header("Connection", "close")
                                for k, v in extra_headers.items():
                                    self.send_header(k, v)
                                self.end_headers()
                                if first_block:
                                    u0 = _extract_usage_from_sse_block(first_block)
                                    if u0:
                                        captured_usage.update(u0)
                                    self.wfile.write(first_block)
                                    self.wfile.flush()
                                _stream_with_keepalive(
                                    resp,
                                    self.wfile,
                                    keepalive_sec=state.sse_keepalive_sec,
                                    usage_out=captured_usage,
                                    error_out=stream_errors,
                                )
                                self.close_connection = True
                            else:
                                resp_bytes = resp.read()
                                body_err = _extract_error_from_sse_block(resp_bytes)
                                if body_err:
                                    failed_attempts.append(
                                        {
                                            "model": cand_model,
                                            "provider": cand_prov,
                                            "status": 502,
                                            "attempt": attempt_idx,
                                            "error": f"body_error: {body_err}"[:140],
                                            "latency_ms": int((time.time() - hop_t0) * 1000),
                                        }
                                    )
                                    last_status = 502
                                    last_err_body = resp_bytes
                                    last_ct = resp_ct
                                    state.open_circuit(
                                        cand_model,
                                        f"sse_error: {body_err}",
                                        provider_id=cand_prov,
                                        provider_wide=is_provider_wide_error(500, body_err),
                                        http_status=500,
                                    )
                                    break
                                try:
                                    u = _extract_usage_from_obj(json.loads(resp_bytes.decode("utf-8", errors="replace")))
                                    if u:
                                        captured_usage.update(u)
                                except Exception:
                                    pass
                                self.send_response(resp_status)
                                self.send_header("Content-Type", resp_ct)
                                self.send_header("Content-Length", str(len(resp_bytes)))
                                for k, v in extra_headers.items():
                                    self.send_header(k, v)
                                self.end_headers()
                                self.wfile.write(resp_bytes)

                            hop_latency_ms = int((time.time() - hop_t0) * 1000)
                            if stream_errors:
                                sse_err = stream_errors[0]
                                state.stats["failed_requests"] += 1
                                state.open_circuit(
                                    cand_model,
                                    f"sse_error: {sse_err}",
                                    provider_id=cand_prov,
                                    provider_wide=is_provider_wide_error(500, sse_err),
                                    http_status=500,
                                )
                            else:
                                state.close_circuit(cand_model, cand_prov)
                                state.stats["ok_requests"] += 1
                                if hop_idx > 0:
                                    state.stats["fallback_recoveries"] += 1
                                elif attempt_idx > 0:
                                    state.stats["vip_sticky_recoveries"] += 1
                                state.record_latency(cand_model, hop_latency_ms)
                            telemetry_entry: dict[str, Any] = {
                                "ts": datetime.now(timezone.utc).isoformat(),
                                "requested_model": requested_model,
                                "actual_model": cand_model,
                                "provider": cand_prov,
                                "hop": hop_idx,
                                "sticky_attempt": attempt_idx,
                                "status": 502 if stream_errors else resp_status,
                                "sse_error": stream_errors[0] if stream_errors else None,
                                "stream": is_stream,
                                "latency_ms": hop_latency_ms,
                                "total_latency_ms": int((time.time() - t_start) * 1000),
                                "failed_attempts": failed_attempts,
                            }
                            if agent_slug:
                                telemetry_entry["agent_slug"] = agent_slug
                                telemetry_entry["agent_source"] = agent_source
                            if upstream_session_id:
                                telemetry_entry["session_id"] = upstream_session_id
                            if captured_usage:
                                telemetry_entry.update(captured_usage)
                            state.record_telemetry(telemetry_entry)
                            return

                    except urllib.error.HTTPError as http_err:
                        err_status = int(http_err.code)
                        err_bytes = http_err.read() if hasattr(http_err, "read") else b""
                        err_text = err_bytes.decode("utf-8", errors="replace")
                        err_ct = http_err.headers.get("Content-Type") if http_err.headers else "application/json"
                        failed_attempts.append(
                            {
                                "model": cand_model,
                                "provider": cand_prov,
                                "status": err_status,
                                "attempt": attempt_idx,
                                "error": err_text[:140],
                                "latency_ms": int((time.time() - hop_t0) * 1000),
                            }
                        )
                        last_status = err_status
                        last_err_body = err_bytes or json.dumps({"error": {"message": f"HTTP {err_status}"}}).encode("utf-8")
                        last_ct = err_ct or "application/json"

                        # Se for VIP Sticky Retry e erro transitório, espera curto e tenta novamente o mesmo modelo
                        if (
                            attempt_idx + 1 < max_attempts_this_hop
                            and err_status in VIP_STICKY_TRANSIENT_CODES
                        ):
                            if state.vip_sticky_delay_sec > 0:
                                time.sleep(state.vip_sticky_delay_sec)
                            continue

                        if is_retriable_error(err_status, err_text):
                            state.open_circuit(
                                cand_model,
                                f"HTTP {err_status}: {err_text[:100]}",
                                provider_id=cand_prov,
                                provider_wide=is_provider_wide_error(err_status, err_text),
                                http_status=err_status,
                            )
                            break  # passa para o próximo hop
                        # Erro 4xx determinístico do cliente -> devolve imediatamente
                        state.stats["failed_requests"] += 1
                        state.record_telemetry(
                            {
                                "ts": datetime.now(timezone.utc).isoformat(),
                                "requested_model": requested_model,
                                "actual_model": None,
                                "provider": None,
                                "hop": len(failed_attempts),
                                "status": last_status,
                                "stream": is_stream,
                                "latency_ms": int((time.time() - t_start) * 1000),
                                "failed_attempts": failed_attempts,
                            }
                        )
                        self.send_response(last_status)
                        self.send_header("Content-Type", last_ct)
                        self.send_header("Content-Length", str(len(last_err_body)))
                        self.end_headers()
                        self.wfile.write(last_err_body)
                        return

                    except Exception as exc:
                        err_msg = str(exc)[:140]
                        failed_attempts.append(
                            {
                                "model": cand_model,
                                "provider": cand_prov,
                                "status": 502,
                                "attempt": attempt_idx,
                                "error": err_msg,
                                "latency_ms": int((time.time() - hop_t0) * 1000),
                            }
                        )
                        last_status = 502
                        last_err_body = json.dumps({"error": {"message": f"Upstream unreachable: {err_msg}"}}).encode("utf-8")

                        if attempt_idx + 1 < max_attempts_this_hop:
                            if state.vip_sticky_delay_sec > 0:
                                time.sleep(state.vip_sticky_delay_sec)
                            continue

                        state.open_circuit(
                            cand_model,
                            f"network_error: {err_msg}",
                            provider_id=cand_prov,
                            provider_wide=True,
                        )
                        break

            state.stats["failed_requests"] += 1
            state.record_telemetry(
                {
                    "ts": datetime.now(timezone.utc).isoformat(),
                    "requested_model": requested_model,
                    "actual_model": None,
                    "provider": None,
                    "hop": len(failed_attempts),
                    "status": last_status,
                    "stream": is_stream,
                    "latency_ms": int((time.time() - t_start) * 1000),
                    "failed_attempts": failed_attempts,
                }
            )
            try:
                self.send_response(last_status)
                self.send_header("Content-Type", last_ct)
                self.send_header("Content-Length", str(len(last_err_body)))
                self.send_header("X-NexusMind-Requested-Model", requested_model)
                self.send_header("X-NexusMind-Fallback-Hop", str(len(failed_attempts)))
                self.end_headers()
                self.wfile.write(last_err_body)
            except (BrokenPipeError, ConnectionResetError):
                pass

    return LocalRouterHandler


def register_router_provider(host: str = DEFAULT_HOST, port: int = DEFAULT_PORT, buzz_dir: Path | None = None) -> dict[str, str]:
    """Registra `nexusmind_router` no Goose custom_providers e no Pi models.json/auth.json."""
    bdir = buzz_dir or _resolve_buzz_dir()
    base_url = f"http://{host}:{port}/v1"
    real_home = _resolve_real_home()

    goose_dir = real_home / ".config" / "goose" / "custom_providers"
    goose_dir.mkdir(parents=True, exist_ok=True)
    goose_provider = {
        "name": "nexusmind_router",
        "engine": "openai",
        "display_name": "NexusMind Local Router (Auto-Fallback)",
        "description": "Roteador local in-flight integrado ao NexusMind Gateway com Top-5 por Tier, VIP Sticky Retry e Circuit Breaker",
        "base_url": base_url,
        "api_key_env": "OPENAI_API_KEY",
        "models": [
            {"name": spec["id"], "context_limit": spec["ctx"], "max_tokens": spec["max_out"]}
            for spec in VIRTUAL_TIER_SPECS
        ],
    }
    goose_path = goose_dir / "nexusmind_router.json"
    goose_path.write_text(json.dumps(goose_provider, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

    pi_models_updated = []
    for p in (bdir / ".pi" / "models.json", bdir / ".pi" / "agent" / "models.json"):
        if not p.parent.exists():
            continue
        try:
            data = json.loads(p.read_text(encoding="utf-8")) if p.exists() else {"providers": {}}
        except Exception:
            data = {"providers": {}}
        data.setdefault("providers", {})
        data["providers"]["nexusmind_router"] = {
            "baseUrl": base_url,
            "apiKey": "local-router-key",
            "api": "openai-compatible",
            "models": {
                spec["id"]: {"name": spec["id"], "contextWindow": spec["ctx"], "maxTokens": spec["max_out"]}
                for spec in VIRTUAL_TIER_SPECS
            },
        }
        p.write_text(json.dumps(data, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
        pi_models_updated.append(str(p))

    auth_targets: list[Path] = []
    env_pi = os.environ.get("PI_CODING_AGENT_DIR", "").strip()
    if env_pi:
        auth_targets.append(Path(env_pi).expanduser() / "auth.json")
    elif bdir.resolve() == (real_home / ".buzz").resolve():
        auth_targets.append(real_home / ".pi" / "agent" / "auth.json")
    auth_targets.extend([bdir / ".pi" / "auth.json", bdir / ".pi" / "agent" / "auth.json"])

    seen_ap: set[Path] = set()
    for ap in auth_targets:
        rap = ap.resolve()
        if rap in seen_ap or not ap.parent.exists():
            continue
        seen_ap.add(rap)
        try:
            adata = json.loads(ap.read_text(encoding="utf-8")) if ap.exists() else {}
        except Exception:
            adata = {}
        if not isinstance(adata, dict):
            adata = {}
        adata["nexusmind_router"] = {"type": "api_key", "key": "local-router-key"}
        _write_private_json(ap, adata)

    return {"goose_provider": str(goose_path), "pi_models": ", ".join(pi_models_updated)}


def build_launchagent_plist(
    script_path: Path | None = None,
    host: str = DEFAULT_HOST,
    port: int = DEFAULT_PORT,
    buzz_dir: Path | None = None,
) -> dict[str, Any]:
    bdir = buzz_dir or _resolve_buzz_dir()
    script = (script_path or Path(__file__).resolve()).resolve()
    log_path = str(bdir / ".scratch" / "local-router.log")
    python_bin = "/usr/bin/python3"
    for cand in ("/opt/homebrew/bin/python3", "/usr/local/bin/python3", "/usr/bin/python3"):
        if Path(cand).exists():
            python_bin = cand
            break
    return {
        "Label": LAUNCHAGENT_LABEL,
        "ProgramArguments": [python_bin, str(script), "--host", host, "--port", str(port)],
        "RunAtLoad": True,
        "KeepAlive": True,
        "ThrottleInterval": 5,
        "EnvironmentVariables": {
            "ORGFY_BUZZ_DIR": str(bdir),
            "PYTHONUNBUFFERED": "1",
        },
        "StandardOutPath": log_path,
        "StandardErrorPath": log_path,
    }


def install_launchagent(
    host: str = DEFAULT_HOST,
    port: int = DEFAULT_PORT,
    buzz_dir: Path | None = None,
) -> dict[str, Any]:
    real_home = _resolve_real_home()
    agents_dir = real_home / "Library" / "LaunchAgents"
    agents_dir.mkdir(parents=True, exist_ok=True)
    plist_path = agents_dir / f"{LAUNCHAGENT_LABEL}.plist"
    plist_data = build_launchagent_plist(host=host, port=port, buzz_dir=buzz_dir)
    with plist_path.open("wb") as f:
        plistlib.dump(plist_data, f)

    uid = os.getuid()
    loaded = False
    load_note = ""
    try:
        subprocess.run(
            ["launchctl", "bootout", f"gui/{uid}/{LAUNCHAGENT_LABEL}"],
            capture_output=True,
            text=True,
            timeout=5,
        )
        res = subprocess.run(
            ["launchctl", "bootstrap", f"gui/{uid}", str(plist_path)],
            capture_output=True,
            text=True,
            timeout=5,
        )
        loaded = res.returncode == 0
        load_note = (res.stdout or res.stderr or "").strip()
    except Exception as exc:
        load_note = str(exc)

    return {
        "ok": True,
        "label": LAUNCHAGENT_LABEL,
        "plist_path": str(plist_path),
        "loaded": loaded,
        "note": load_note,
    }


def _pid_file(buzz_dir: Path | None = None) -> Path:
    bdir = buzz_dir or _resolve_buzz_dir()
    return bdir / ".scratch" / "local-router.pid"


class ReusableThreadingHTTPServer(ThreadingHTTPServer):
    allow_reuse_address = True
    daemon_threads = True


def _pids_listening_on_port(port: int) -> list[int]:
    pids: list[int] = []
    try:
        res = subprocess.run(
            ["lsof", "-ti", f"tcp:{port}", "-sTCP:LISTEN"],
            capture_output=True,
            text=True,
            timeout=3,
        )
        if res.returncode == 0:
            for line in (res.stdout or "").splitlines():
                s = line.strip()
                if s.isdigit():
                    pid = int(s)
                    if pid != os.getpid() and pid not in pids:
                        pids.append(pid)
    except Exception:
        pass
    return pids


def _pid_is_alive(pid: int) -> bool:
    try:
        os.kill(pid, 0)
        return True
    except ProcessLookupError:
        return False
    except PermissionError:
        return True
    except Exception:
        return False


def stop_daemon(buzz_dir: Path | None = None, port: int = DEFAULT_PORT) -> dict[str, Any]:
    pfile = _pid_file(buzz_dir)
    target_pids: list[int] = []
    if pfile.exists():
        try:
            pid = int(pfile.read_text(encoding="utf-8").strip())
            if pid != os.getpid():
                target_pids.append(pid)
        except Exception:
            pass
    for lpid in _pids_listening_on_port(port):
        if lpid not in target_pids:
            target_pids.append(lpid)

    stopped_pids: list[int] = []
    for pid in target_pids:
        try:
            os.kill(pid, signal.SIGTERM)
            stopped_pids.append(pid)
        except Exception:
            pass

    if stopped_pids:
        deadline = time.time() + 2.0
        while time.time() < deadline:
            alive = [p for p in stopped_pids if _pid_is_alive(p)]
            if not alive:
                break
            time.sleep(0.1)
        for pid in [p for p in stopped_pids if _pid_is_alive(p)]:
            try:
                os.kill(pid, signal.SIGKILL)
            except Exception:
                pass
        time.sleep(0.15)

    try:
        pfile.unlink(missing_ok=True)
    except Exception:
        pass
    return {
        "ok": True,
        "stopped_pid": stopped_pids[0] if stopped_pids else None,
        "stopped_pids": stopped_pids,
    }


def _try_launchd_kickstart() -> bool:
    uid = os.getuid()
    target = f"gui/{uid}/{LAUNCHAGENT_LABEL}"
    try:
        chk = subprocess.run(
            ["launchctl", "print", target],
            capture_output=True,
            text=True,
            timeout=3,
        )
        if chk.returncode != 0:
            return False
        res = subprocess.run(
            ["launchctl", "kickstart", "-k", target],
            capture_output=True,
            text=True,
            timeout=5,
        )
        return res.returncode == 0
    except Exception:
        return False


def start_daemon(
    host: str = DEFAULT_HOST,
    port: int = DEFAULT_PORT,
    buzz_dir: Path | None = None,
) -> dict[str, Any]:
    bdir = buzz_dir or _resolve_buzz_dir()
    log_path = bdir / ".scratch" / "local-router.log"
    log_path.parent.mkdir(parents=True, exist_ok=True)
    started_via = "daemon"
    launched_pid: int | None = None

    if _try_launchd_kickstart():
        started_via = "launchd"
    else:
        stop_daemon(bdir, port=port)
        script = Path(__file__).resolve()
        env = dict(os.environ)
        env["ORGFY_BUZZ_DIR"] = str(bdir)
        env["PYTHONUNBUFFERED"] = "1"
        with log_path.open("a", encoding="utf-8") as logf:
            proc = subprocess.Popen(
                [sys.executable, str(script), "--host", host, "--port", str(port)],
                stdout=logf,
                stderr=logf,
                stdin=subprocess.DEVNULL,
                start_new_session=True,
                env=env,
            )
        launched_pid = proc.pid
        _pid_file(bdir).write_text(f"{proc.pid}\n", encoding="utf-8")

    health_body: dict[str, Any] = {}
    deadline = time.time() + 3.0
    while time.time() < deadline:
        h = _local_http_call(host, port, "/health", "GET", timeout=1.0)
        if h.get("ok") and isinstance(h.get("body"), dict):
            health_body = h["body"]
            break
        time.sleep(0.15)

    live_pid = health_body.get("pid") or launched_pid
    return {
        "ok": bool(health_body.get("ok")) or bool(live_pid),
        "pid": live_pid,
        "version": health_body.get("version"),
        "started_via": started_via,
        "log_path": str(log_path),
    }


def start_auto_reeval_worker(
    state: RouterState,
    interval_sec: float = 300.0,
    initial_delay_sec: float = 15.0,
) -> threading.Thread:
    """Thread daemon em background que reavalia quarentenas expiradas e atualiza scores/tiers (>6h) sem intervencao humana."""
    def _loop() -> None:
        if initial_delay_sec > 0:
            time.sleep(initial_delay_sec)
        while True:
            try:
                state.run_auto_reeval_cycle()
            except Exception:
                pass
            time.sleep(max(10.0, float(interval_sec)))

    t = threading.Thread(target=_loop, name="nexusmind-auto-reeval", daemon=True)
    t.start()
    return t


def create_server(
    host: str = DEFAULT_HOST,
    port: int = DEFAULT_PORT,
    state: RouterState | None = None,
) -> ThreadingHTTPServer:
    st = state or RouterState()
    return ReusableThreadingHTTPServer((host, port), make_handler(st))


def _local_http_call(
    host: str,
    port: int,
    path: str,
    method: str = "GET",
    payload: dict[str, Any] | None = None,
    timeout: float = 5.0,
) -> dict[str, Any]:
    url = f"http://{host}:{port}{path}"
    data = json.dumps(payload, ensure_ascii=False).encode("utf-8") if payload is not None else None
    headers = {"Accept": "application/json"}
    if data is not None:
        headers["Content-Type"] = "application/json"
        headers["Authorization"] = "Bearer local-router-key"
    req = urllib.request.Request(url, data=data, headers=headers, method=method)
    t0 = time.time()
    try:
        ctx_ssl = _ssl_context() if url.startswith("https://") else None
        with urllib.request.urlopen(req, timeout=timeout, context=ctx_ssl) as resp:
            raw = resp.read().decode("utf-8", errors="replace")
            try:
                body = json.loads(raw)
            except Exception:
                body = raw
            return {
                "ok": True,
                "status": int(resp.status),
                "latency_ms": int((time.time() - t0) * 1000),
                "headers": {k.lower(): v for k, v in resp.headers.items()},
                "body": body,
            }
    except urllib.error.HTTPError as err:
        raw = err.read().decode("utf-8", errors="replace") if hasattr(err, "read") else ""
        return {
            "ok": False,
            "status": int(err.code),
            "latency_ms": int((time.time() - t0) * 1000),
            "headers": {},
            "error": raw[:200] or f"HTTP {err.code}",
        }
    except Exception as exc:
        return {
            "ok": False,
            "status": 0,
            "latency_ms": int((time.time() - t0) * 1000),
            "headers": {},
            "error": str(exc)[:200],
        }


def set_manual_tier_ladder(
    group_key: str,
    entries: list[dict[str, Any]],
    buzz_dir: Path | None = None,
) -> dict[str, Any]:
    """Salva escada manual (modelo + API + ordem exata) em nexusmind-routing-policy.json e model-control-plane.json."""
    bdir = buzz_dir or _resolve_buzz_dir()
    scratch = bdir / ".scratch"
    scratch.mkdir(parents=True, exist_ok=True)
    gkey = TIER_ALIAS_TO_GROUP.get(group_key.strip().lower(), group_key.strip())
    if not gkey:
        return {"ok": False, "error": "group_key vazio"}

    cleaned: list[dict[str, Any]] = []
    seen: set[tuple[str, str]] = set()
    for e in entries:
        if not isinstance(e, dict):
            continue
        m = str(e.get("model") or "").strip()
        if not m:
            continue
        p = str(e.get("provider") or infer_provider(m)).strip()
        sig = (m.lower(), p.lower())
        if sig in seen:
            continue
        seen.add(sig)
        cleaned.append({"model": m, "provider": p, "manual": True})

    if not cleaned:
        return {"ok": False, "error": "A escada precisa ter pelo menos 1 modelo."}

    pol_path = scratch / "nexusmind-routing-policy.json"
    pol: dict[str, Any] = {}
    if pol_path.exists():
        try:
            pol = json.loads(pol_path.read_text(encoding="utf-8"))
        except Exception:
            pol = {}
    if not isinstance(pol, dict):
        pol = {}
    manual_map = pol.get("manualTierLadders")
    if not isinstance(manual_map, dict):
        manual_map = {}
    manual_map[gkey] = cleaned
    pol["manualTierLadders"] = manual_map
    pol["updatedAt"] = datetime.now(timezone.utc).isoformat()
    pol_path.write_text(json.dumps(pol, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

    # Espelha também no model-control-plane.json para consistência visual imediata
    cp_path = scratch / "model-control-plane.json"
    if cp_path.exists():
        try:
            cp = json.loads(cp_path.read_text(encoding="utf-8"))
            if isinstance(cp, dict):
                tfg = cp.get("tierFallbackGroups")
                if not isinstance(tfg, dict):
                    tfg = {}
                tfg[gkey] = cleaned
                cp["tierFallbackGroups"] = tfg
                cp["updatedAt"] = datetime.now(timezone.utc).isoformat()
                cp_path.write_text(json.dumps(cp, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
        except Exception:
            pass

    return {"ok": True, "group": gkey, "count": len(cleaned), "entries": cleaned}


def clear_manual_tier_ladder(group_key: str, buzz_dir: Path | None = None) -> dict[str, Any]:
    """Remove o override manual de um tier para voltar à ordenação automática do Control Plane."""
    bdir = buzz_dir or _resolve_buzz_dir()
    pol_path = bdir / ".scratch" / "nexusmind-routing-policy.json"
    gkey = TIER_ALIAS_TO_GROUP.get(group_key.strip().lower(), group_key.strip())
    if pol_path.exists():
        try:
            pol = json.loads(pol_path.read_text(encoding="utf-8"))
            if isinstance(pol, dict) and isinstance(pol.get("manualTierLadders"), dict):
                pol["manualTierLadders"].pop(gkey, None)
                pol["updatedAt"] = datetime.now(timezone.utc).isoformat()
                pol_path.write_text(json.dumps(pol, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
        except Exception as exc:
            return {"ok": False, "error": str(exc)}
    return {"ok": True, "group": gkey, "manual": False}


def main() -> int:
    parser = argparse.ArgumentParser(description="NexusMind Local LLM Router (porta 4199)")
    parser.add_argument("--host", default=DEFAULT_HOST)
    parser.add_argument("--port", type=int, default=DEFAULT_PORT)
    parser.add_argument("--upstream", default=UPSTREAM_BASE)
    parser.add_argument("--circuit-ttl", type=float, default=180.0)
    parser.add_argument("--vip-sticky-retries", type=int, default=2)
    parser.add_argument("--vip-sticky-delay", type=float, default=5.0)
    parser.add_argument("--register-provider", action="store_true", help="Registra nexusmind_router no Goose e no Pi e encerra")
    parser.add_argument("--install-launchagent", action="store_true", help="Instala e carrega o LaunchAgent do macOS e encerra")
    parser.add_argument("--start-daemon", action="store_true", help="Inicia ou reinicia o roteador em background via PID file")
    parser.add_argument("--stop-daemon", action="store_true", help="Para o roteador em background via PID file")
    parser.add_argument("--health-json", action="store_true", help="Consulta /health do roteador local e imprime JSON")
    parser.add_argument("--metrics-json", action="store_true", help="Consulta /metrics do roteador local e imprime JSON")
    parser.add_argument("--reset-circuits", action="store_true", help="Reseta circuitos via POST /circuits/reset e imprime JSON")
    parser.add_argument("--quarantine-models", default="", metavar="JSON", help="Coloca modelos em quarentena via POST /quarantine (com fallback offline em disco)")
    parser.add_argument("--release-quarantine", default="", metavar="MODEL", help="Solta um modelo específico da quarentena via POST /quarantine/release (com fallback offline)")
    parser.add_argument("--probe-tier", default="", help="Envia probe de 4 tokens para o tier informado e imprime JSON")
    parser.add_argument("--probe-quality-tier", default="", help="Envia sonda de Tool-Calling (Quality Bench) para o tier informado no roteador local e imprime JSON")
    parser.add_argument("--set-tier-ladder", nargs=2, metavar=("GROUP", "JSON"), help="Define escada manual (modelo+API+ordem) para um tier")
    parser.add_argument("--clear-tier-ladder", default="", metavar="GROUP", help="Remove escada manual de um tier (volta ao automático)")
    parser.add_argument("--qualify-model", nargs=2, metavar=("MODEL", "PROVIDER"), help="Roda teste real de qualificação (Tool-Calling + Schema + Score) em um modelo e atualiza os Tiers")
    parser.add_argument("--discover-and-eval", action="store_true", help="Descobre todos os modelos ativos nas 4 APIs, roda Eval de tool-calling e atualiza escadas")
    parser.add_argument("--max-models", type=int, default=80, help="Limite de modelos no --discover-and-eval (0 = todos)")
    parser.add_argument("--force", action="store_true", help="Força reteste ignorando cache de 6h no --discover-and-eval")
    args = parser.parse_args()

    if args.set_tier_ladder:
        grp, raw_json = args.set_tier_ladder
        try:
            entries = json.loads(raw_json)
            if not isinstance(entries, list):
                raise ValueError("JSON deve ser uma lista de {model, provider}")
            res = set_manual_tier_ladder(grp, entries)
        except Exception as exc:
            res = {"ok": False, "error": str(exc)}
        print(json.dumps(res, ensure_ascii=False))
        return 0 if res.get("ok") else 1

    if args.clear_tier_ladder:
        res = clear_manual_tier_ladder(args.clear_tier_ladder)
        print(json.dumps(res, ensure_ascii=False))
        return 0 if res.get("ok") else 1

    if args.register_provider:
        res = register_router_provider(host=args.host, port=args.port)
        print(json.dumps({"ok": True, **res}, indent=2, ensure_ascii=False))
        return 0

    if args.install_launchagent:
        res = install_launchagent(host=args.host, port=args.port)
        print(json.dumps(res, indent=2, ensure_ascii=False))
        return 0

    if args.stop_daemon:
        res = stop_daemon(port=args.port)
        print(json.dumps(res, indent=2, ensure_ascii=False))
        return 0

    if args.start_daemon:
        res = start_daemon(host=args.host, port=args.port)
        print(json.dumps(res, indent=2, ensure_ascii=False))
        return 0

    if args.health_json:
        res = _local_http_call(args.host, args.port, "/health", "GET", timeout=3.0)
        print(json.dumps(res, ensure_ascii=False))
        return 0

    if args.metrics_json:
        res = _local_http_call(args.host, args.port, "/metrics", "GET", timeout=4.0)
        print(json.dumps(res, ensure_ascii=False))
        return 0

    if args.reset_circuits:
        res = _local_http_call(args.host, args.port, "/circuits/reset", "POST", payload={}, timeout=4.0)
        print(json.dumps(res, ensure_ascii=False))
        return 0

    if args.quarantine_models:
        try:
            parsed = json.loads(args.quarantine_models)
            if isinstance(parsed, list):
                payload = {"models": parsed, "reason": "manual_error_quarantine"}
            elif isinstance(parsed, dict):
                payload = parsed
            else:
                raise ValueError("JSON deve ser um objeto ou lista de modelos")
        except Exception as exc:
            print(json.dumps({"ok": False, "status": 400, "error": str(exc)}, ensure_ascii=False))
            return 1
        res = _local_http_call(args.host, args.port, "/quarantine", "POST", payload=payload, timeout=5.0)
        if not res.get("ok") and int(res.get("status") or 0) == 0:
            st_local = RouterState()
            models_arg = payload.get("models") if isinstance(payload.get("models"), list) else ([payload.get("model")] if payload.get("model") else [])
            body_local = st_local.quarantine_models(
                models_arg,
                reason=str(payload.get("reason") or "manual_error_quarantine"),
                ttl_sec=payload.get("ttl_sec") if "ttl_sec" in payload else payload.get("ttlSec"),
                http_status=payload.get("http_status") if "http_status" in payload else payload.get("httpStatus"),
            )
            res = {"ok": True, "status": 200, "offline_fallback": True, "body": body_local}
        print(json.dumps(res, ensure_ascii=False))
        return 0 if res.get("ok") else 1

    if args.release_quarantine:
        target_model = str(args.release_quarantine).strip()
        res = _local_http_call(args.host, args.port, "/quarantine/release", "POST", payload={"model": target_model}, timeout=5.0)
        if not res.get("ok") and int(res.get("status") or 0) == 0:
            st_local = RouterState()
            body_local = st_local.release_quarantined_model(target_model)
            res = {"ok": True, "status": 200, "offline_fallback": True, "body": body_local}
        print(json.dumps(res, ensure_ascii=False))
        return 0 if res.get("ok") else 1

    if args.probe_tier:
        res = _local_http_call(
            args.host,
            args.port,
            "/v1/chat/completions",
            "POST",
            payload={
                "model": args.probe_tier,
                "messages": [{"role": "user", "content": "Responda apenas OK"}],
                "max_tokens": 4,
            },
            timeout=25.0,
        )
        print(json.dumps(res, ensure_ascii=False))
        return 0

    if args.probe_quality_tier:
        res = _local_http_call(
            args.host,
            args.port,
            "/v1/chat/completions",
            "POST",
            payload={
                "model": args.probe_quality_tier,
                "max_tokens": 120,
                "temperature": 0,
                "messages": [
                    {
                        "role": "user",
                        "content": 'Chame a ferramenta check_status com {"service":"orgfy"} agora.',
                    }
                ],
                "tools": [
                    {
                        "type": "function",
                        "function": {
                            "name": "check_status",
                            "description": "Verifica o status de um serviço da fábrica",
                            "parameters": {
                                "type": "object",
                                "properties": {"service": {"type": "string"}},
                                "required": ["service"],
                            },
                        },
                    }
                ],
                "tool_choice": "auto",
            },
            timeout=25.0,
        )
        print(json.dumps(res, ensure_ascii=False))
        return 0

    if args.qualify_model:
        sys.path.insert(0, str(Path(__file__).resolve().parent))
        import discover_eval  # type: ignore
        res = discover_eval.qualify_single_model(args.qualify_model[0], args.qualify_model[1], upstream_base=args.upstream)
        print(json.dumps(res, ensure_ascii=False))
        return 0 if res.get("ok") else 1

    if args.discover_and_eval:
        sys.path.insert(0, str(Path(__file__).resolve().parent))
        import discover_eval  # type: ignore
        res = discover_eval.run_discover_and_eval(max_models=args.max_models, force=args.force)
        print(json.dumps(res, ensure_ascii=False))
        return 0

    state = RouterState(
        upstream_base=args.upstream,
        circuit_ttl_sec=args.circuit_ttl,
        vip_sticky_retries=args.vip_sticky_retries,
        vip_sticky_delay_sec=args.vip_sticky_delay,
    )
    try:
        _pid_file(state.buzz_dir).write_text(f"{os.getpid()}\n", encoding="utf-8")
    except Exception:
        pass
    start_auto_reeval_worker(state, interval_sec=300.0)
    server = create_server(host=args.host, port=args.port, state=state)
    print(f"[nexusmind-local-router] Listening on http://{args.host}:{args.port} -> {args.upstream} (auto-reeval 5m)", flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
