#!/usr/bin/env python3
"""
T177 + T190 — Catálogo unificado v1.1 e instalação do pacote Pi 1.8.0 + paridade Goose.

Contrato v1.1 (`pi-package/README.md` + `gateway.go`):
  - Diretório alvo do Pi: PI_CODING_AGENT_DIR ou ~/.pi/agent (buzz-pi/host.mjs:946-951).
  - Copia `pi-package/` (quando presente no repositório) para `<pi_dir>/packages/nexusmind/`.
  - Remove symlink obsoleto `node_modules` dentro do pacote (host faz hook de @earendil-works/*).
  - Grava `catalog.json` v1.1 atomicamente dentro de `<pi_dir>/packages/nexusmind/` SEM chaves de API:
      * Gemini-Saldo      -> google-generative-ai, <origin>/v1beta (gateway.go:324, 335-338)
      * Antigravity-Saldo -> Gemini: google-generative-ai, <origin>/antigravity/v1beta (gateway.go:462, 473-475)
                             Claude (override por modelo): anthropic-messages, <origin>/antigravity (gateway.go:445, 456)
      * Saldo Claude      -> anthropic-messages, <origin> (gateway.go:200, 213)
      * Saldo OpenAI      -> openai-responses, <origin>/v1 (gateway.go:200, 232-235)
      * Grok              -> openai-completions, <origin>/v1 (gateway.go:200, 243)
  - Classifica `type` por modelo (`chat`, `image`, `video`, `audio`, `embedding`, `classifier`).
  - Emite `authEnvVars` por provedor (`["NEXUSMIND_<GRUPO>_API_KEY", "NEXUSMIND_API_KEY"]`).
  - Emite `thinkingLevelMap` apenas a partir de metadados reais (nunca de sufixos -low/-medium/-high).
  - Garante `"./packages/nexusmind"` em `<pi_dir>/settings.json` preservando todas as demais entradas.
  - Repara `defaultModel` inválido em `settings.json` quando `defaultProvider` for `nexusmind_*`.
  - Grava chaves SOMENTE em `<pi_dir>/auth.json` (0600, `{ "type": "api_key", "key": "..." }`).
  - Migra `<pi_dir>/models.json`: remove `nexusmind_*` com backup datado preservando terceiros.
  - Paridade Goose: gera `custom_providers/<pid>.json` com os MESMOS modelos `chat` por grupo, sem corte de 40.
"""

from __future__ import annotations

import hashlib
import json
import os
import re
import shutil
import subprocess
import sys
import unicodedata
import urllib.request
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

try:
    from scripts import group_registry as _group_registry
except ImportError:
    import group_registry as _group_registry

CATALOG_SCHEMA_VERSION = "1.1"
SUPPORTED_CATALOG_VERSIONS = {1, 1.1, "1", "1.1"}
PACKAGE_REL_ENTRY = "./packages/nexusmind"
LOCAL_ROUTER_PROVIDER_ID = "nexusmind_router"
LOCAL_ROUTER_HOST = ".".join(["127", "0", "0", "1"])
LOCAL_ROUTER_BASE_URL = f"http://{LOCAL_ROUTER_HOST}:4199/v1"
GATEWAY_ORIGIN_DEFAULT = "https://api.nexusmind.digital"

ALLOWED_MODEL_TYPES = {"chat", "image", "video", "audio", "embedding", "classifier"}
STANDARD_THINKING_LEVELS = ("minimal", "low", "medium", "high")
OPT_IN_THINKING_LEVELS = ("xhigh", "max")
ALLOWED_THINKING_KEYS = {"off", "minimal", "low", "medium", "high", "xhigh", "max"}

VIDEO_MODEL_RE = re.compile(r"(?:^|[/_-])(veo|sora|kling|runway|video)(?:[/_.\d-]|$)", re.IGNORECASE)
IMAGE_MODEL_RE = re.compile(
    r"(?:^|[/_-])(imagen|dall-?e|gpt-image|flux|stable-diffusion|midjourney|nano-banana|grok-imagine|image)(?:[/_.\d-]|$)",
    re.IGNORECASE,
)
AUDIO_MODEL_RE = re.compile(
    r"(?:^|[/_-])(tts|whisper|transcribe|transcription|speech|audio|lyria|music|chirp|voice)(?:[/_.\d-]|$)",
    re.IGNORECASE,
)
EMBEDDING_MODEL_RE = re.compile(r"(?:^|[/_-])(embed|embedding|embeddings|bge|e5)(?:[/_.\d-]|$)", re.IGNORECASE)
CLASSIFIER_MODEL_RE = re.compile(
    r"(?:^|[/_-])(safety-guard|guard|moderation|moderator|classifier|shieldgemma|llama-guard)(?:[/_.\d-]|$)",
    re.IGNORECASE,
)

PLATFORM_DEFAULT_LIMITS: Dict[str, Tuple[int, int]] = {
    "openai": (131072, 8192),
    "anthropic": (200000, 8192),
    "claude": (200000, 8192),
    "gemini": (1048576, 65536),
    "antigravity": (1048576, 65536),
    "grok": (131072, 8192),
}

# T177: limite arbitrário de 40 modelos removido (era do commit 4f0cf1c, não do Goose).
GOOSE_MAX_MODELS_PER_GROUP: Optional[int] = None

# Espelho de scripts/local_router.py (VIRTUAL_TIER_SPECS, linhas 260-283).
VIRTUAL_TIER_SPECS: List[Dict[str, Any]] = [
    {"id": "tier/vip-iris", "tier": "vip-iris", "controlPlaneGroup": "group/vip-iris", "ctx": 131072, "max_out": 8192},
    {"id": "tier/diretoria", "tier": "diretoria", "controlPlaneGroup": "group/vip-leadership", "ctx": 200000, "max_out": 8192},
    {"id": "tier/frontier", "tier": "frontier", "controlPlaneGroup": "group/frontier", "ctx": 1048576, "max_out": 65536},
    {"id": "tier/reasoning", "tier": "reasoning", "controlPlaneGroup": "group/reasoning", "ctx": 1048576, "max_out": 65536},
    {"id": "tier/code", "tier": "code", "controlPlaneGroup": "group/code", "ctx": 1048576, "max_out": 65536},
    {"id": "tier/fast", "tier": "fast", "controlPlaneGroup": "group/fast", "ctx": 1048576, "max_out": 65536},
]


def is_usable_secret(raw: Any) -> bool:
    if not isinstance(raw, str):
        return False
    s = raw.strip()
    if len(s) < 8:
        return False
    if "***" in s or "..." in s or "••" in s:
        return False
    return True


def normalize_platform_key(raw_platform: Optional[str], group_name_or_id: Optional[str] = None) -> str:
    p = str(raw_platform or "").strip().lower()
    if p == "claude":
        return "anthropic"
    if p == "xai":
        return "grok"
    if p in ("google", "google-ai", "vertex-gemini"):
        return "gemini"
    if p:
        return p

    n = str(group_name_or_id or "").strip().lower()
    if "antigravity" in n:
        return "antigravity"
    if "gemini" in n:
        return "gemini"
    if "claude" in n or "anthropic" in n:
        return "anthropic"
    if "grok" in n or "xai" in n:
        return "grok"
    if "openai" in n or "gpt" in n:
        return "openai"
    return "custom"


def classify_model_type(raw: Any) -> str:
    """Classifica o tipo do modelo (`chat`, `image`, `video`, `audio`, `embedding`, `classifier`)."""
    if isinstance(raw, dict):
        raw_type = raw.get("type")
        if isinstance(raw_type, str):
            norm = raw_type.strip().lower()
            if norm in ALLOWED_MODEL_TYPES:
                return norm
        mid = str(raw.get("id") or raw.get("name") or "").strip().lower()
    else:
        mid = str(raw or "").strip().lower()

    if not mid:
        return "chat"
    if VIDEO_MODEL_RE.search(mid):
        return "video"
    if IMAGE_MODEL_RE.search(mid):
        return "image"
    if AUDIO_MODEL_RE.search(mid):
        return "audio"
    if EMBEDDING_MODEL_RE.search(mid):
        return "embedding"
    if CLASSIFIER_MODEL_RE.search(mid):
        return "classifier"
    return "chat"


def is_chat_model(model: Any) -> bool:
    if isinstance(model, dict):
        mtype = model.get("type")
        if isinstance(mtype, str) and mtype.strip():
            return mtype.strip().lower() == "chat"
        return classify_model_type(model) == "chat"
    return classify_model_type(model) == "chat"


def build_auth_env_vars(group_name: Optional[str], provider_id: Optional[str] = None) -> List[str]:
    """Deriva `authEnvVars` conforme `pi-package/README.md`: ['NEXUSMIND_<GRUPO>_API_KEY', 'NEXUSMIND_API_KEY']."""
    source = str(group_name or provider_id or "").strip()
    nfd = unicodedata.normalize("NFD", source)
    ascii_str = "".join(ch for ch in nfd if unicodedata.category(ch) != "Mn")
    stripped = re.sub(r"^nexusmind[\s_-]*", "", ascii_str, flags=re.IGNORECASE)
    segment = re.sub(r"[^a-zA-Z0-9]+", "_", stripped).strip("_").upper()
    if not segment:
        return ["NEXUSMIND_API_KEY"]
    group_var = f"NEXUSMIND_{segment}_API_KEY"
    return [group_var] if group_var == "NEXUSMIND_API_KEY" else [group_var, "NEXUSMIND_API_KEY"]


def resolve_pi_dir(explicit_pi_dir: Optional[str] = None) -> str:
    """Resolve o diretório oficial do Pi 1.8.0: PI_CODING_AGENT_DIR ou ~/.pi/agent."""
    if explicit_pi_dir:
        return os.path.expanduser(explicit_pi_dir)
    env_dir = os.environ.get("PI_CODING_AGENT_DIR", "").strip()
    if env_dir:
        return os.path.expanduser(env_dir)
    return os.path.expanduser("~/.pi/agent")


def resolve_buzz_dir(explicit_buzz_dir: Optional[str] = None) -> str:
    """Resolve o diretório base do Buzz: ORGFY_BUZZ_DIR ou ~/.buzz."""
    if explicit_buzz_dir:
        return os.path.expanduser(explicit_buzz_dir)
    env_dir = os.environ.get("ORGFY_BUZZ_DIR", "").strip()
    if env_dir:
        return os.path.expanduser(env_dir)
    return os.path.expanduser("~/.buzz")


def resolve_auth_json_paths(
    pi_dir: Optional[str] = None,
    buzz_dir: Optional[str] = None,
    auth_paths: Optional[List[str]] = None,
    *,
    include_legacy_read: bool = False,
) -> List[str]:
    """Retorna caminhos de auth.json na precedência documentada:
    1. PI_CODING_AGENT_DIR | ~/.pi/agent/auth.json
    2. ORGFY_BUZZ_DIR | ~/.buzz/.pi/auth.json
    3. (somente leitura legada) ORGFY_BUZZ_DIR | ~/.buzz/.pi/agent/auth.json
    """
    if auth_paths:
        candidates = [os.path.expanduser(p) for p in auth_paths if p]
    else:
        target_pi_dir = resolve_pi_dir(pi_dir)
        candidates = [os.path.join(target_pi_dir, "auth.json")]
        env_buzz = os.environ.get("ORGFY_BUZZ_DIR", "").strip()
        env_pi = os.environ.get("PI_CODING_AGENT_DIR", "").strip()
        default_home_pi = os.path.expanduser("~/.pi/agent")
        include_buzz = (
            buzz_dir is not None
            or bool(env_buzz)
            or (pi_dir is None and not env_pi)
            or os.path.realpath(target_pi_dir) == os.path.realpath(default_home_pi)
        )
        if include_buzz:
            target_buzz_dir = resolve_buzz_dir(buzz_dir)
            candidates.append(os.path.join(target_buzz_dir, ".pi", "auth.json"))
            if include_legacy_read:
                candidates.append(os.path.join(target_buzz_dir, ".pi", "agent", "auth.json"))

    deduped: List[str] = []
    seen: set = set()
    for p in candidates:
        norm = os.path.realpath(p)
        if norm not in seen:
            seen.add(norm)
            deduped.append(p)
    return deduped


def read_union_auth_keys(
    pi_dir: Optional[str] = None,
    buzz_dir: Optional[str] = None,
    auth_paths: Optional[List[str]] = None,
) -> Dict[str, str]:
    """Lê a UNIÃO de chaves `nexusmind_*` em todos os auth.json (sem break).
    Precedência documentada: Pi > Buzz (.pi/auth.json) > Buzz legado (.pi/agent/auth.json).
    """
    read_paths = resolve_auth_json_paths(
        pi_dir=pi_dir,
        buzz_dir=buzz_dir,
        auth_paths=auth_paths,
        include_legacy_read=True,
    )
    merged: Dict[str, str] = {}
    for ap in read_paths:
        data = _load_json_safe(ap)
        if not isinstance(data, dict):
            continue
        for pid, entry in data.items():
            if not isinstance(pid, str) or not pid.startswith("nexusmind_"):
                continue
            if pid in merged:
                continue
            if isinstance(entry, dict):
                raw_key = str(entry.get("key") or "").strip()
                if is_usable_secret(raw_key) or (pid == LOCAL_ROUTER_PROVIDER_ID and raw_key):
                    merged[pid] = raw_key
    return merged


def _verify_synced_auth_files(paths: List[str], expected_nexusmind: Dict[str, Dict[str, Any]]) -> None:
    """Verifica pós-escrita que todos os auth.json têm permissão 0600 e entradas `nexusmind_*` idênticas."""
    for p in paths:
        if not os.path.isfile(p):
            raise RuntimeError(f"auth.json ausente após escrita: {p}")
        mode = os.stat(p).st_mode & 0o777
        if mode != 0o600:
            raise RuntimeError(f"auth.json com permissão incorreta ({oct(mode)} != 0o600): {p}")
        loaded = _load_json_safe(p)
        actual_nm = {
            k: v for k, v in loaded.items() if isinstance(k, str) and k.startswith("nexusmind_")
        }
        if actual_nm != expected_nexusmind:
            raise RuntimeError(f"Divergência pós-escrita nas entradas nexusmind_* em {p}")


def write_synced_auth_files(
    updates: Dict[str, str],
    *,
    pi_dir: Optional[str] = None,
    buzz_dir: Optional[str] = None,
    auth_paths: Optional[List[str]] = None,
) -> Dict[str, Any]:
    """Caminho único de escrita atômica (0600) para auth.json (Pi + Buzz).
    Faz união das entradas `nexusmind_*` existentes (precedência Pi > Buzz > legado), aplica `updates`,
    preserva entradas de terceiros por arquivo e verifica igualdade e modo 0600 após gravar.
    """
    write_paths = resolve_auth_json_paths(
        pi_dir=pi_dir,
        buzz_dir=buzz_dir,
        auth_paths=auth_paths,
        include_legacy_read=False,
    )
    read_paths = resolve_auth_json_paths(
        pi_dir=pi_dir,
        buzz_dir=buzz_dir,
        auth_paths=auth_paths,
        include_legacy_read=True,
    )

    merged_nexusmind: Dict[str, Dict[str, Any]] = {}
    for rp in read_paths:
        data = _load_json_safe(rp)
        if not isinstance(data, dict):
            continue
        for k, v in data.items():
            if not isinstance(k, str) or not k.startswith("nexusmind_"):
                continue
            if k in merged_nexusmind:
                continue
            if isinstance(v, dict):
                raw_key = str(v.get("key") or "").strip()
                if is_usable_secret(raw_key) or (k == LOCAL_ROUTER_PROVIDER_ID and raw_key):
                    merged_nexusmind[k] = {"type": str(v.get("type") or "api_key"), "key": raw_key}

    for pid, secret in (updates or {}).items():
        pid_s = str(pid or "").strip()
        sec_s = str(secret or "").strip()
        if not pid_s:
            continue
        if is_usable_secret(sec_s) or (pid_s == LOCAL_ROUTER_PROVIDER_ID and sec_s):
            merged_nexusmind[pid_s] = {"type": "api_key", "key": sec_s}

    for wp in write_paths:
        existing = _load_json_safe(wp)
        third_party = {
            k: v for k, v in existing.items() if not (isinstance(k, str) and k.startswith("nexusmind_"))
        }
        out_data = dict(third_party)
        out_data.update(merged_nexusmind)
        write_private(wp, json.dumps(out_data, indent=2, ensure_ascii=False) + "\n")

    _verify_synced_auth_files(write_paths, merged_nexusmind)
    return {
        "paths": write_paths,
        "verified": True,
        "provider_ids": sorted(merged_nexusmind.keys()),
    }


def _file_sha256(path: str) -> str:
    h = hashlib.sha256()
    with open(path, "rb") as fh:
        for chunk in iter(lambda: fh.read(65536), b""):
            h.update(chunk)
    return h.hexdigest()


def resolve_git_sha() -> str:
    """Obtém SHA curto do repositório do plugin para o campo `source` do catalog.json."""
    repo_root = Path(__file__).resolve().parent.parent
    try:
        res = subprocess.run(
            ["git", "rev-parse", "--short", "HEAD"],
            cwd=str(repo_root),
            capture_output=True,
            text=True,
            timeout=3,
        )
        sha = (res.stdout or "").strip()
        if res.returncode == 0 and sha:
            return sha
    except Exception:
        pass
    return "dev"


def write_private(path: str, content: str) -> None:
    """Grava arquivo atomicamente com permissão 0600."""
    parent = os.path.dirname(path) or "."
    os.makedirs(parent, exist_ok=True)
    tmp_path = os.path.join(parent, f".{os.path.basename(path)}.{os.getpid()}.tmp")
    fd = os.open(tmp_path, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
    try:
        with os.fdopen(fd, "w", encoding="utf-8") as f:
            f.write(content)
        os.chmod(tmp_path, 0o600)
        os.replace(tmp_path, path)
        os.chmod(path, 0o600)
    except Exception:
        try:
            if os.path.exists(tmp_path):
                os.unlink(tmp_path)
        except Exception:
            pass
        raise


def write_atomic(path: str, content: str) -> None:
    """Grava arquivo de configuração não-sensível atomicamente (temp + os.replace)."""
    parent = os.path.dirname(path) or "."
    os.makedirs(parent, exist_ok=True)
    tmp_path = os.path.join(parent, f".{os.path.basename(path)}.{os.getpid()}.tmp")
    try:
        with open(tmp_path, "w", encoding="utf-8") as f:
            f.write(content)
        os.replace(tmp_path, path)
    except Exception:
        try:
            if os.path.exists(tmp_path):
                os.unlink(tmp_path)
        except Exception:
            pass
        raise


def _parse_yaml_scalar(raw_val: str) -> str:
    s = raw_val.strip()
    if not s:
        return ""
    if s[0] == '"':
        out = []
        esc = False
        for ch in s[1:]:
            if esc:
                out.append(ch)
                esc = False
            elif ch == "\\":
                esc = True
            elif ch == '"':
                break
            else:
                out.append(ch)
        return "".join(out)
    if s[0] == "'":
        end = s.find("'", 1)
        return s[1:end] if end != -1 else s[1:]
    idx = s.find(" #")
    if idx != -1:
        s = s[:idx].rstrip()
    return s


def _format_yaml_value(val: Any) -> str:
    s = str(val)
    needs_quote = (
        any(c in s for c in ["#", ":", "'", '"', "\n", "\r"])
        or s.startswith((" ", "-", "?", "!", "*", "&", "{", "["))
        or s.endswith(" ")
    )
    return json.dumps(s, ensure_ascii=False) if needs_quote else s


def merge_goose_secrets(path: str, updates: Dict[str, str]) -> Dict[str, str]:
    try:
        import yaml  # type: ignore

        data: Dict[str, Any] = {}
        if os.path.exists(path):
            with open(path, "r", encoding="utf-8") as f:
                loaded = yaml.safe_load(f)
            if isinstance(loaded, dict):
                data = loaded
        for k, v in updates.items():
            if v:
                data[k] = v
        dumped = yaml.safe_dump(data, sort_keys=False, default_flow_style=False, allow_unicode=True)
        write_private(path, dumped)
        return {str(k): str(v) for k, v in data.items() if v is not None}
    except Exception:
        raw_lines: List[str] = []
        if os.path.exists(path):
            with open(path, "r", encoding="utf-8") as f:
                raw_lines = f.readlines()
        parsed: Dict[str, str] = {}
        seen = set()
        out_lines: List[str] = []
        for line in raw_lines:
            stripped = line.strip()
            if not stripped or stripped.startswith("#"):
                out_lines.append(line)
                continue
            if ":" in line:
                k_part, v_part = line.split(":", 1)
                k = k_part.strip()
                if k and not k.startswith("-") and " " not in k:
                    if k in updates and updates[k]:
                        out_lines.append(f"{k}: {_format_yaml_value(updates[k])}\n")
                        parsed[k] = str(updates[k])
                        seen.add(k)
                    else:
                        out_lines.append(line)
                        parsed[k] = _parse_yaml_scalar(v_part)
                        seen.add(k)
                    continue
            out_lines.append(line)
        for k, v in updates.items():
            if v and k not in seen:
                if out_lines and not out_lines[-1].endswith("\n"):
                    out_lines[-1] = out_lines[-1] + "\n"
                out_lines.append(f"{k}: {_format_yaml_value(v)}\n")
                parsed[k] = str(v)
        write_private(path, "".join(out_lines))
        return parsed


def _strip_gateway_origin(gateway_origin: str) -> str:
    origin = str(gateway_origin or GATEWAY_ORIGIN_DEFAULT).strip().rstrip("/")
    for suffix in ("/antigravity/v1beta", "/antigravity/v1", "/antigravity", "/v1beta", "/v1"):
        if origin.endswith(suffix):
            origin = origin[: -len(suffix)]
            break
    return origin or GATEWAY_ORIGIN_DEFAULT


def resolve_pi_api_and_base_url(
    platform: Optional[str],
    provider_id: Optional[str] = None,
    gateway_origin: str = GATEWAY_ORIGIN_DEFAULT,
    explicit_base_url: Optional[str] = None,
) -> Tuple[str, str]:
    """Mapeia grupo/plataforma -> (api, baseUrl) conforme contrato v1.1 (`pi-package/README.md` + `gateway.go`)."""
    pid = str(provider_id or "").strip().lower()
    plat = normalize_platform_key(platform, pid)
    origin = _strip_gateway_origin(gateway_origin)
    exp = str(explicit_base_url or "").strip().rstrip("/")

    if pid == LOCAL_ROUTER_PROVIDER_ID:
        return ("openai-completions", exp or LOCAL_ROUTER_BASE_URL)
    if pid == "nexusmind_responses" or str(platform or "").strip().lower() == "responses":
        if exp and exp.endswith("/v1"):
            return ("openai-responses", exp)
        return ("openai-responses", f"{origin}/v1")
    if plat == "gemini":
        if exp and exp.endswith("/v1beta") and not exp.endswith("/antigravity/v1beta"):
            return ("google-generative-ai", exp)
        return ("google-generative-ai", f"{origin}/v1beta")
    if plat == "antigravity":
        if exp and exp.endswith("/antigravity/v1beta"):
            return ("google-generative-ai", exp)
        return ("google-generative-ai", f"{origin}/antigravity/v1beta")
    if plat == "anthropic":
        if exp:
            return ("anthropic-messages", exp[:-3] if exp.endswith("/v1") else exp)
        return ("anthropic-messages", origin)
    if plat == "openai":
        if exp and exp.endswith("/v1"):
            return ("openai-responses", exp)
        return ("openai-responses", f"{origin}/v1")
    if plat == "grok":
        if exp and exp.endswith("/v1"):
            return ("openai-completions", exp)
        return ("openai-completions", f"{origin}/v1")
    if exp:
        return ("openai-completions", exp)
    return ("openai-completions", f"{origin}/v1")


def resolve_model_api_override(
    model_id: str,
    platform: Optional[str],
    provider_id: Optional[str] = None,
    gateway_origin: str = GATEWAY_ORIGIN_DEFAULT,
) -> Optional[Tuple[str, str]]:
    """Override por modelo em grupos mistos: Claude em Antigravity-Saldo usa anthropic-messages em <origin>/antigravity."""
    plat = normalize_platform_key(platform, provider_id)
    if plat != "antigravity":
        return None
    if "claude" in str(model_id or "").strip().lower():
        origin = _strip_gateway_origin(gateway_origin)
        return ("anthropic-messages", f"{origin}/antigravity")
    return None


def build_thinking_level_map_from_metadata(item: Dict[str, Any]) -> Optional[Dict[str, Optional[str]]]:
    """
    Constrói `thinkingLevelMap` apenas a partir de metadados reais (`thinkingLevelMap`, `reasoningEfforts`, `thinkingLevels`).
    NUNCA infere níveis a partir de sufixos `-low`/`-medium`/`-high`/`-xhigh` no ID do modelo.
    """
    raw_map = item.get("thinkingLevelMap")
    if isinstance(raw_map, dict):
        out: Dict[str, Optional[str]] = {}
        for k, v in raw_map.items():
            key = str(k or "").strip().lower()
            if key not in ALLOWED_THINKING_KEYS:
                continue
            if v is None or isinstance(v, str):
                out[key] = v
        return out or None

    raw_levels = item.get("reasoningEfforts") if isinstance(item.get("reasoningEfforts"), list) else item.get("thinkingLevels")
    if not isinstance(raw_levels, list) or not raw_levels:
        return None

    supported = {
        str(x or "").strip().lower()
        for x in raw_levels
        if str(x or "").strip().lower() in ALLOWED_THINKING_KEYS
    }
    if not supported:
        return None

    level_map: Dict[str, Optional[str]] = {}
    for lvl in STANDARD_THINKING_LEVELS:
        level_map[lvl] = lvl if lvl in supported else None
    for lvl in OPT_IN_THINKING_LEVELS:
        if lvl in supported:
            level_map[lvl] = lvl
    return level_map or None


def _normalize_models_url(base_url: str) -> str:
    url = str(base_url or "").strip().rstrip("/")
    if not url:
        return ""
    if url.endswith("/models"):
        return url
    if url.endswith("/v1"):
        return f"{url}/models"
    return f"{url}/v1/models"


def _ssl_context():
    script_dir = str(Path(__file__).resolve().parent)
    if script_dir not in sys.path:
        sys.path.insert(0, script_dir)
    from tls_context import build_ssl_context
    return build_ssl_context()


def fetch_group_models_raw(base_url: str, api_key: str, timeout: int = 14) -> List[Dict[str, Any]]:
    """Consulta GET /v1/models com a chave do grupo e devolve objetos brutos sem duplicatas."""
    if not base_url or not is_usable_secret(api_key):
        return []
    url = _normalize_models_url(base_url)
    req = urllib.request.Request(
        url,
        headers={
            "Authorization": f"Bearer {api_key.strip()}",
            "Accept": "application/json",
            "User-Agent": "BuzzDesktop/NexusMindSync",
        },
        method="GET",
    )
    ctx_ssl = _ssl_context() if url.startswith("https://") else None
    with urllib.request.urlopen(req, timeout=timeout, context=ctx_ssl) as resp:
        if resp.status < 200 or resp.status >= 300:
            return []
        body = json.loads(resp.read().decode("utf-8"))
        items = body.get("data") if isinstance(body, dict) else []
        if not isinstance(items, list):
            return []
        out: List[Dict[str, Any]] = []
        seen = set()
        for item in items:
            if not isinstance(item, dict):
                continue
            mid = str(item.get("id") or "").strip()
            if mid and mid not in seen:
                seen.add(mid)
                out.append(item)
        return out


def fetch_group_models(base_url: str, api_key: str, timeout: int = 14) -> List[str]:
    """Consulta GET {base_url}/models e devolve lista ordenada de IDs únicos."""
    return [str(m.get("id")).strip() for m in fetch_group_models_raw(base_url, api_key, timeout=timeout) if m.get("id")]


def _normalize_price_per_million(raw: Any, rate_multiplier: float = 1.0) -> Optional[float]:
    if not isinstance(raw, (int, float)) or raw < 0:
        return None
    mult = rate_multiplier if isinstance(rate_multiplier, (int, float)) and rate_multiplier > 0 else 1.0
    per_million = float(raw) * 1_000_000.0 if (0 < float(raw) < 0.01) else float(raw)
    return round(per_million * mult, 6)


def _resolve_default_limits(platform: Optional[str], provider_id: Optional[str]) -> Tuple[int, int]:
    plat = normalize_platform_key(platform, provider_id)
    return PLATFORM_DEFAULT_LIMITS.get(plat, (131072, 8192))


def build_real_catalog_model(
    raw: Any,
    *,
    pricing: Optional[Dict[str, Any]] = None,
    rate_multiplier: float = 1.0,
    tier: Optional[str] = None,
    platform: Optional[str] = None,
    provider_id: Optional[str] = None,
    gateway_origin: str = GATEWAY_ORIGIN_DEFAULT,
    default_ctx: Optional[int] = None,
    default_out: Optional[int] = None,
    ensure_chat_limits: bool = True,
) -> Optional[Dict[str, Any]]:
    """Constrói entrada de modelo v1.1 com `type`, override de API/baseUrl e metadados reais."""
    if isinstance(raw, str):
        item: Dict[str, Any] = {"id": raw}
    elif isinstance(raw, dict):
        item = raw
    else:
        return None

    mid = str(item.get("id") or "").strip()
    if not mid:
        return None

    display_name = str(item.get("display_name") or item.get("name") or mid).strip() or mid
    model_type = classify_model_type(item)
    model_obj: Dict[str, Any] = {
        "id": mid,
        "name": display_name,
        "type": model_type,
    }

    # Override por modelo (ex.: Claude em Antigravity-Saldo)
    if isinstance(item.get("api"), str) and item["api"].strip() and isinstance(item.get("baseUrl"), str) and item["baseUrl"].strip():
        model_obj["api"] = item["api"].strip()
        model_obj["baseUrl"] = item["baseUrl"].strip()
    elif platform or provider_id:
        override = resolve_model_api_override(mid, platform, provider_id, gateway_origin)
        if override:
            model_obj["api"], model_obj["baseUrl"] = override

    ctx_val = item.get("contextWindow") if item.get("contextWindow") is not None else item.get("context_window")
    max_val = item.get("maxTokens") if item.get("maxTokens") is not None else item.get("max_tokens")
    fallback_ctx, fallback_out = _resolve_default_limits(platform, provider_id)

    if isinstance(ctx_val, (int, float)) and ctx_val > 0:
        model_obj["contextWindow"] = int(ctx_val)
    elif model_type == "chat" and ensure_chat_limits:
        eff_ctx = int(default_ctx) if isinstance(default_ctx, (int, float)) and default_ctx > 0 else fallback_ctx
        model_obj["contextWindow"] = eff_ctx

    if isinstance(max_val, (int, float)) and max_val > 0:
        model_obj["maxTokens"] = int(max_val)
    elif model_type == "chat" and ensure_chat_limits:
        eff_out = int(default_out) if isinstance(default_out, (int, float)) and default_out > 0 else fallback_out
        model_obj["maxTokens"] = eff_out

    # Campos reais do gateway Grok (gateway_handler.go:1553-1556) ou pré-construídos no TS
    if isinstance(item.get("reasoning"), bool):
        model_obj["reasoning"] = item["reasoning"]
    elif isinstance(item.get("supportsReasoningEffort"), bool):
        model_obj["reasoning"] = item["supportsReasoningEffort"]

    # thinkingLevelMap apenas quando houver níveis reais de metadados
    level_map = build_thinking_level_map_from_metadata(item)
    if level_map:
        model_obj["thinkingLevelMap"] = level_map
        model_obj.setdefault("reasoning", True)

    if isinstance(item.get("input"), list):
        in_modes = [str(x).strip() for x in item["input"] if str(x).strip() in ("text", "image")]
        if in_modes:
            model_obj["input"] = list(dict.fromkeys(in_modes))

    if isinstance(item.get("cost"), dict) and item["cost"]:
        clean_cost = {
            k: round(float(v), 6)
            for k, v in item["cost"].items()
            if k in ("input", "output", "cacheRead", "cacheWrite") and isinstance(v, (int, float)) and v >= 0
        }
        if clean_cost:
            model_obj["cost"] = clean_cost
    elif isinstance(pricing, dict):
        cost_map: Dict[str, float] = {}
        inp = _normalize_price_per_million(pricing.get("input_price"), rate_multiplier)
        outp = _normalize_price_per_million(pricing.get("output_price"), rate_multiplier)
        cr = _normalize_price_per_million(pricing.get("cache_read_price"), rate_multiplier)
        cw = _normalize_price_per_million(pricing.get("cache_write_price"), rate_multiplier)
        if inp is not None:
            cost_map["input"] = inp
        if outp is not None:
            cost_map["output"] = outp
        if cr is not None:
            cost_map["cacheRead"] = cr
        if cw is not None:
            cost_map["cacheWrite"] = cw
        if cost_map:
            model_obj["cost"] = cost_map
        if isinstance(pricing.get("image_input_price"), (int, float)):
            model_obj.setdefault("input", ["text", "image"])

    for extra_key in ("compat", "promptCache", "inputLimits", "headers"):
        if isinstance(item.get(extra_key), dict) and item[extra_key]:
            model_obj[extra_key] = dict(item[extra_key])

    eff_tier = tier or item.get("tier")
    if isinstance(eff_tier, str) and eff_tier.strip():
        model_obj["tier"] = eff_tier.strip()

    return model_obj


def _load_json_safe(path: Optional[str]) -> Dict[str, Any]:
    if not path or not os.path.exists(path):
        return {}
    try:
        with open(path, "r", encoding="utf-8") as f:
            loaded = json.load(f)
        return loaded if isinstance(loaded, dict) else {}
    except Exception:
        return {}


def build_virtual_tiers(
    control_plane: Optional[Dict[str, Any]] = None,
    routing_policy: Optional[Dict[str, Any]] = None,
) -> List[Dict[str, Any]]:
    """Monta tiers virtuais do local_router.py mostrando o modelo real subjacente de cada tier."""
    manual_ladders = (
        routing_policy.get("manualTierLadders")
        if isinstance(routing_policy, dict) and isinstance(routing_policy.get("manualTierLadders"), dict)
        else {}
    )
    cp_groups = (
        control_plane.get("tierFallbackGroups")
        if isinstance(control_plane, dict) and isinstance(control_plane.get("tierFallbackGroups"), dict)
        else {}
    )
    out: List[Dict[str, Any]] = []
    for spec in VIRTUAL_TIER_SPECS:
        gkey = spec["controlPlaneGroup"]
        ladder = manual_ladders.get(gkey) if isinstance(manual_ladders.get(gkey), list) and manual_ladders.get(gkey) else cp_groups.get(gkey)
        top_model: Optional[str] = None
        top_provider: Optional[str] = None
        if isinstance(ladder, list):
            for entry in ladder:
                if isinstance(entry, dict) and str(entry.get("model") or "").strip():
                    top_model = str(entry["model"]).strip()
                    top_provider = str(entry.get("provider") or "").strip() or None
                    break
        out.append(
            {
                "id": spec["id"],
                "tier": spec["tier"],
                "controlPlaneGroup": gkey,
                "underlying_model": top_model,
                "underlying_provider": top_provider,
                "contextWindow": spec["ctx"],
                "maxTokens": spec["max_out"],
            }
        )
    return out


def _sanitize_catalog_no_keys(catalog: Dict[str, Any]) -> Dict[str, Any]:
    """Garante invariante absoluta: ZERO apiKey/key dentro de catalog.json e formato v1.1 válido."""
    clean_providers: List[Dict[str, Any]] = []
    for prov in catalog.get("providers") or []:
        if not isinstance(prov, dict):
            continue
        pid = str(prov.get("id") or "").strip()
        if not pid:
            continue
        prov_name = str(prov.get("name") or pid)
        prov_api = str(prov.get("api") or "openai-completions")
        prov_base = str(prov.get("baseUrl") or "")
        plat = normalize_platform_key(None, pid)
        clean_models: List[Dict[str, Any]] = []
        for m in prov.get("models") or []:
            cm = build_real_catalog_model(m, platform=plat, provider_id=pid)
            if cm:
                clean_models.append(cm)
        if not any(is_chat_model(m) for m in clean_models):
            continue

        raw_env = prov.get("authEnvVars")
        if isinstance(raw_env, list) and all(isinstance(x, str) and x.strip() for x in raw_env) and raw_env:
            auth_env_vars = list(dict.fromkeys(x.strip() for x in raw_env))
        else:
            auth_env_vars = build_auth_env_vars(prov_name, pid)

        entry: Dict[str, Any] = {
            "id": pid,
            "name": prov_name,
            "api": prov_api,
            "baseUrl": prov_base,
            "authEnvVars": auth_env_vars,
            "models": clean_models,
        }
        if isinstance(prov.get("headers"), dict) and prov["headers"]:
            entry["headers"] = {
                str(k).strip(): str(v)
                for k, v in prov["headers"].items()
                if str(k).strip().lower() not in ("authorization", "x-api-key", "api-key")
            }
        clean_providers.append(entry)
    return {
        "version": CATALOG_SCHEMA_VERSION,
        "generatedAt": str(catalog.get("generatedAt") or datetime.now(timezone.utc).isoformat()),
        "source": str(catalog.get("source") or f"nexusmind-buzz-plugin@{resolve_git_sha()}"),
        "providers": clean_providers,
    }


def build_goose_provider_config(
    spec: Dict[str, Any],
    models_or_ids: List[Any],
    max_models: Optional[int] = GOOSE_MAX_MODELS_PER_GROUP,
) -> Dict[str, Any]:
    """Gera custom_providers/<pid>.json do Goose com os MESMOS modelos `chat` do Pi, sem corte arbitrário de 40."""
    pid = str(spec["id"])
    default_ctx = spec.get("default_ctx")
    default_out = spec.get("default_out")

    normalized: List[Dict[str, Any]] = []
    seen = set()
    for item in models_or_ids or []:
        if not is_chat_model(item):
            continue
        if isinstance(item, dict):
            mid = str(item.get("id") or item.get("name") or "").strip()
            ctx = item.get("contextWindow") or item.get("context_limit")
            mx = item.get("maxTokens") or item.get("max_tokens")
        else:
            mid = str(item or "").strip()
            ctx = None
            mx = None
        if not mid or mid in seen:
            continue
        seen.add(mid)
        entry: Dict[str, Any] = {"name": mid}
        if isinstance(ctx, (int, float)) and ctx > 0:
            entry["context_limit"] = int(ctx)
        elif isinstance(default_ctx, (int, float)) and default_ctx > 0:
            entry["context_limit"] = int(default_ctx)
        if isinstance(mx, (int, float)) and mx > 0:
            entry["max_tokens"] = int(mx)
        elif isinstance(default_out, (int, float)) and default_out > 0:
            entry["max_tokens"] = int(default_out)
        normalized.append(entry)

    if max_models is not None and max_models > 0:
        normalized = normalized[:max_models]

    base_url = str(spec.get("base_url") or spec.get("baseUrl") or "")
    if not spec.get("base_url") and (base_url.endswith("/v1beta") or base_url.endswith("/antigravity/v1beta")):
        base_url = f"{_strip_gateway_origin(base_url)}/v1"

    return {
        "name": pid,
        "engine": str(spec.get("engine") or "openai"),
        "display_name": str(spec.get("display_name") or spec.get("name") or pid),
        "description": str(spec.get("description") or f"Provedor {pid} via NexusMind"),
        "base_url": base_url,
        "api_key_env": str(spec.get("api_key_env") or "NEXUSMIND_API_KEY"),
        "models": normalized,
    }


def migrate_pi_models_json(pi_dir: str, now: Optional[datetime] = None) -> Dict[str, Any]:
    """Remove entradas `nexusmind_*` antigas de `<pi_dir>/models.json` com backup datado, preservando terceiros."""
    models_path = os.path.join(pi_dir, "models.json")
    if not os.path.exists(models_path):
        return {"performed": False, "removed_providers": [], "backup_path": None}

    try:
        with open(models_path, "r", encoding="utf-8") as f:
            raw_text = f.read()
        data = json.loads(raw_text)
    except Exception:
        return {"performed": False, "removed_providers": [], "backup_path": None}

    if not isinstance(data, dict) or not isinstance(data.get("providers"), dict):
        return {"performed": False, "removed_providers": [], "backup_path": None}

    providers = data["providers"]
    to_remove = sorted([k for k in providers.keys() if str(k).startswith("nexusmind_")])
    if not to_remove:
        return {"performed": False, "removed_providers": [], "backup_path": None}

    stamp = (now or datetime.now(timezone.utc)).strftime("%Y%m%d-%H%M%S")
    backup_path = os.path.join(pi_dir, f"models.json.bak-{stamp}")
    write_atomic(backup_path, raw_text)

    for k in to_remove:
        providers.pop(k, None)
    data["providers"] = providers
    write_atomic(models_path, json.dumps(data, indent=2, ensure_ascii=False) + "\n")

    return {
        "performed": True,
        "removed_providers": to_remove,
        "backup_path": backup_path,
    }


def update_pi_settings(
    pi_dir: str,
    catalog: Dict[str, Any],
    specs_by_id: Dict[str, Dict[str, Any]],
) -> Tuple[str, List[Dict[str, str]]]:
    """Garante `./packages/nexusmind` em settings.json preservando todas as entradas e repara defaultModel inválido."""
    settings_path = os.path.join(pi_dir, "settings.json")
    settings: Dict[str, Any] = _load_json_safe(settings_path)

    packages = settings.get("packages")
    if not isinstance(packages, list):
        packages = []
    if PACKAGE_REL_ENTRY not in packages:
        packages.append(PACKAGE_REL_ENTRY)
    settings["packages"] = packages

    repairs: List[Dict[str, str]] = []
    catalog_by_id = {
        str(p.get("id")): [
            str(m.get("id"))
            for m in (p.get("models") or [])
            if isinstance(m, dict) and m.get("id") and is_chat_model(m)
        ]
        for p in (catalog.get("providers") or [])
        if isinstance(p, dict) and p.get("id")
    }

    def_prov = str(settings.get("defaultProvider") or "").strip()
    def_model = str(settings.get("defaultModel") or "").strip()
    if def_prov.startswith("nexusmind_") and def_prov in catalog_by_id:
        valid_ids = catalog_by_id[def_prov]
        if valid_ids and def_model not in valid_ids:
            spec_default = str((specs_by_id.get(def_prov) or {}).get("default_model") or "").strip()
            replacement = spec_default if spec_default in valid_ids else valid_ids[0]
            settings["defaultModel"] = replacement
            repairs.append(
                {
                    "provider": def_prov,
                    "old_model": def_model,
                    "new_model": replacement,
                    "reason": "defaultModel ausente no catálogo gerado",
                }
            )

    write_atomic(settings_path, json.dumps(settings, indent=2, ensure_ascii=False) + "\n")
    return settings_path, repairs


def install_pi_package(
    pi_dir: str,
    catalog: Optional[Dict[str, Any]] = None,
    package_source_dir: Optional[str] = None,
) -> Dict[str, Any]:
    """Verifica e instala `pi-package/` arquivo por arquivo (versão + SHA-256),
    remove arquivos extras obsoletos (ex.: `index.mjs` antigo) e symlink `node_modules`,
    e grava `catalog.json` atomicamente quando fornecido ou divergente."""
    pkg_dir = os.path.join(pi_dir, "packages", "nexusmind")
    os.makedirs(pkg_dir, exist_ok=True)

    # Remove symlink obsoleto node_modules (host Pi 1.8.0 faz hook de @earendil-works/*)
    stale_nm = os.path.join(pkg_dir, "node_modules")
    removed_stale_nm = False
    if os.path.islink(stale_nm):
        os.unlink(stale_nm)
        removed_stale_nm = True

    copied_files: List[str] = []
    restored_files: List[str] = []
    verified_files: List[str] = []
    removed_stale_files: List[str] = []
    expected_rel_files: set = set()

    src_dir = package_source_dir
    if src_dir is None:
        candidate = Path(__file__).resolve().parent.parent / "pi-package"
        if candidate.is_dir():
            src_dir = str(candidate)

    src_pkg_version: Optional[str] = None
    dst_pkg_version: Optional[str] = None
    if src_dir and os.path.isdir(src_dir):
        src_pkg_json = os.path.join(src_dir, "package.json")
        dst_pkg_json = os.path.join(pkg_dir, "package.json")
        if os.path.isfile(src_pkg_json):
            src_pkg_version = str(_load_json_safe(src_pkg_json).get("version") or "")
        if os.path.isfile(dst_pkg_json):
            dst_pkg_version = str(_load_json_safe(dst_pkg_json).get("version") or "")
        version_mismatch = bool(src_pkg_version and src_pkg_version != dst_pkg_version)

        for root_dir, dirs, files in os.walk(src_dir):
            dirs[:] = [d for d in dirs if d != "node_modules"]
            rel_root = os.path.relpath(root_dir, src_dir)
            dest_root = pkg_dir if rel_root == "." else os.path.join(pkg_dir, rel_root)
            os.makedirs(dest_root, exist_ok=True)
            for fname in files:
                if rel_root == "." and fname == "catalog.json":
                    continue
                src_file = os.path.join(root_dir, fname)
                dst_file = os.path.join(dest_root, fname)
                rel_path = os.path.relpath(dst_file, pkg_dir)
                expected_rel_files.add(rel_path)

                needs_copy = version_mismatch or (not os.path.isfile(dst_file))
                if not needs_copy:
                    try:
                        needs_copy = _file_sha256(src_file) != _file_sha256(dst_file)
                    except Exception:
                        needs_copy = True
                if needs_copy:
                    shutil.copy2(src_file, dst_file)
                    copied_files.append(rel_path)
                    restored_files.append(rel_path)
                else:
                    verified_files.append(rel_path)

        # Remove arquivos extras obsoletos no diretório do pacote (preservando catalog.json)
        allowed_rel = expected_rel_files | {"catalog.json"}
        for root_dir, dirs, files in os.walk(pkg_dir, topdown=False):
            for fname in files:
                full_p = os.path.join(root_dir, fname)
                rel_p = os.path.relpath(full_p, pkg_dir)
                if rel_p not in allowed_rel:
                    try:
                        os.unlink(full_p)
                        removed_stale_files.append(rel_p)
                    except Exception:
                        pass
            for dname in dirs:
                full_d = os.path.join(root_dir, dname)
                if os.path.islink(full_d):
                    try:
                        os.unlink(full_d)
                        removed_stale_files.append(os.path.relpath(full_d, pkg_dir))
                    except Exception:
                        pass
                elif os.path.isdir(full_d) and not os.listdir(full_d):
                    try:
                        os.rmdir(full_d)
                    except Exception:
                        pass

    catalog_path = os.path.join(pkg_dir, "catalog.json")
    catalog_written = False
    if catalog is not None:
        sanitized_catalog = _sanitize_catalog_no_keys(catalog)
        serialized = json.dumps(sanitized_catalog, indent=2, ensure_ascii=False) + "\n"
        existing_bytes = None
        if os.path.isfile(catalog_path):
            try:
                with open(catalog_path, "rb") as fh:
                    existing_bytes = fh.read()
            except Exception:
                existing_bytes = None
        if existing_bytes != serialized.encode("utf-8"):
            write_atomic(catalog_path, serialized)
            catalog_written = True

    package_repaired = bool(restored_files or removed_stale_files or removed_stale_nm or catalog_written)
    return {
        "package_dir": pkg_dir,
        "catalog_path": catalog_path,
        "copied_files": sorted(copied_files),
        "restored_files": sorted(restored_files),
        "verified_files": sorted(verified_files),
        "removed_stale_files": sorted(removed_stale_files),
        "package_repaired": package_repaired,
        "removed_stale_node_modules_symlink": removed_stale_nm,
    }


def save_group_key_to_auth(
    provider_id: str,
    api_key: str,
    *,
    pi_dir: Optional[str] = None,
    buzz_dir: Optional[str] = None,
    goose_secrets_path: Optional[str] = None,
    api_key_env: Optional[str] = None,
) -> Dict[str, Any]:
    """Salva uma chave colada pelo usuário nos arquivos `auth.json` (0600, Pi + Buzz) sem nunca imprimir o valor."""
    pid = str(provider_id or "").strip()
    secret = str(api_key or "").strip()
    if not pid or not is_usable_secret(secret):
        return {"ok": False, "error": "provider_id ou chave inválida"}

    auth_sync = write_synced_auth_files({pid: secret}, pi_dir=pi_dir, buzz_dir=buzz_dir)

    if goose_secrets_path and api_key_env:
        merge_goose_secrets(goose_secrets_path, {api_key_env: secret})

    return {
        "ok": True,
        "provider_id": pid,
        "auth_path": auth_sync["paths"][0],
        "auth_paths": auth_sync["paths"],
        "auth_verified": auth_sync["verified"],
    }


def sync_providers_to_disk(
    payload: Dict[str, Any],
    *,
    goose_dir: str,
    secrets_path: str,
    pi_dir: Optional[str] = None,
    buzz_dir: Optional[str] = None,
    pi_models_paths: Optional[List[str]] = None,
    pi_auth_paths: Optional[List[str]] = None,
    extra_auth_paths: Optional[List[str]] = None,
    groups_registry_path: Optional[str] = None,
    package_source_dir: Optional[str] = None,
    control_plane_path: Optional[str] = None,
    routing_policy_path: Optional[str] = None,
    allow_live_fetch: bool = False,
    update_keychain: bool = False,
    now: Optional[datetime] = None,
) -> Dict[str, Any]:
    """
    Sincroniza catálogo unificado v1.1 para Pi 1.8.0 (`packages/nexusmind/catalog.json` + `settings.json` + `auth.json` 0600 + migração `models.json`),
    registro dinâmico único (`nexusmind-groups.json` sem segredos)
    e Goose (`custom_providers/<pid>.json` com os mesmos modelos `chat` por grupo, sem corte de 40 modelos + `secrets.yaml` 0600).
    """
    # Compatibilidade com chamadores antigos que passavam pi_auth_paths/pi_models_paths sem pi_dir
    if pi_dir:
        target_pi_dir = resolve_pi_dir(pi_dir)
    elif pi_auth_paths:
        target_pi_dir = os.path.dirname(os.path.expanduser(pi_auth_paths[0]))
    elif pi_models_paths:
        target_pi_dir = os.path.dirname(os.path.expanduser(pi_models_paths[0]))
    else:
        target_pi_dir = resolve_pi_dir()

    os.makedirs(target_pi_dir, exist_ok=True)
    auth_path = os.path.join(target_pi_dir, "auth.json")
    # T214: lê a UNIÃO das chaves entre Pi e Buzz (precedência Pi > Buzz > legado)
    union_existing_keys = read_union_auth_keys(
        pi_dir=target_pi_dir,
        buzz_dir=buzz_dir,
        auth_paths=pi_auth_paths,
    )

    # T212: mescla chaves tanto de <target_pi_dir>/auth.json quanto de ~/.buzz/.pi/auth.json (e extras)
    merged_auth_paths: List[Path] = [Path(auth_path)]
    for extra in (extra_auth_paths or []):
        if extra:
            merged_auth_paths.append(Path(os.path.expanduser(extra)))
    for extra in (pi_auth_paths or []):
        if extra:
            merged_auth_paths.append(Path(os.path.expanduser(extra)))
    if extra_auth_paths is None and pi_dir is None:
        merged_auth_paths.extend(_group_registry.default_auth_paths(pi_dir=target_pi_dir))
    merged_disk_keys = _group_registry.load_all_auth_keys(auth_paths=merged_auth_paths, prefix="")

    keys: Dict[str, str] = dict(payload.get("effectiveKeys") or {})
    group_models: Dict[str, List[Any]] = payload.get("groupModels") or {}
    raw_group_models: Dict[str, List[Dict[str, Any]]] = payload.get("rawGroupModels") or {}
    pricing_by_model: Dict[str, Dict[str, Any]] = payload.get("pricingByModel") or {}
    providers_list: List[Dict[str, Any]] = payload.get("providers") or []
    specs_by_id: Dict[str, Dict[str, Any]] = {
        str(s.get("id")).strip(): s for s in providers_list if isinstance(s, dict) and s.get("id")
    }

    # Resolve chaves efetivas (payload + união de auth.json existentes), sem nunca perder chaves já salvas
    effective_keys: Dict[str, str] = {}
    for pid, spec in specs_by_id.items():
        cand = str(keys.get(pid) or spec.get("key") or "").strip()
        if not is_usable_secret(cand):
            ex_key = union_existing_keys.get(pid, "")
            if is_usable_secret(ex_key):
                cand = ex_key
        if not is_usable_secret(cand):
            disk_cand = str(merged_disk_keys.get(pid) or "").strip()
            if is_usable_secret(disk_cand):
                cand = disk_cand
        effective_keys[pid] = cand if is_usable_secret(cand) else ""

    # Carrega tiers reais do Control Plane / Routing Policy
    cp_data = payload.get("controlPlane") if isinstance(payload.get("controlPlane"), dict) else _load_json_safe(control_plane_path)
    rp_data = payload.get("routingPolicy") if isinstance(payload.get("routingPolicy"), dict) else _load_json_safe(routing_policy_path)
    tiers = build_virtual_tiers(cp_data, rp_data)

    warnings: List[Dict[str, str]] = list(payload.get("warnings") or [])
    seen_warning_keys = {(w.get("code"), w.get("provider_id") or w.get("providerId")) for w in warnings if isinstance(w, dict)}

    # Constrói ou usa o catálogo unificado v1.1
    prebuilt_catalog = payload.get("catalog")
    if (
        isinstance(prebuilt_catalog, dict)
        and prebuilt_catalog.get("version") in SUPPORTED_CATALOG_VERSIONS
        and isinstance(prebuilt_catalog.get("providers"), list)
    ):
        catalog = _sanitize_catalog_no_keys(prebuilt_catalog)
    else:
        cat_providers: List[Dict[str, Any]] = []
        gateway_origin = str(payload.get("gatewayOrigin") or GATEWAY_ORIGIN_DEFAULT)

        for spec in providers_list:
            pid = str(spec.get("id") or "").strip()
            if not pid:
                continue
            group_name = str(spec.get("groupName") or spec.get("display_name") or pid).strip()
            platform = normalize_platform_key(spec.get("platform"), pid)
            rate_mult = float(spec.get("rate_multiplier") or 1.0)
            api_kind, pi_base_url = resolve_pi_api_and_base_url(
                platform,
                pid,
                gateway_origin=gateway_origin,
                explicit_base_url=spec.get("pi_baseUrl"),
            )
            prov_key = effective_keys.get(pid, "")
            has_active_key = bool(spec.get("has_active_key", True if prov_key else spec.get("enabled", False)))

            raw_items: List[Any] = []
            if pid in raw_group_models and isinstance(raw_group_models[pid], list):
                raw_items = raw_group_models[pid]
            elif pid in group_models and isinstance(group_models[pid], list):
                raw_items = group_models[pid]
            elif allow_live_fetch and prov_key and pid != LOCAL_ROUTER_PROVIDER_ID:
                try:
                    raw_items = fetch_group_models_raw(str(spec.get("base_url") or f"{gateway_origin}/v1"), prov_key)
                except Exception as exc:
                    wkey = ("fetch_error", pid)
                    if wkey not in seen_warning_keys:
                        seen_warning_keys.add(wkey)
                        warnings.append(
                            {
                                "code": "fetch_error",
                                "provider_id": pid,
                                "group_name": group_name,
                                "message": f"erro ao consultar {group_name}: {str(exc)[:120]}",
                            }
                        )

            if not prov_key and pid != LOCAL_ROUTER_PROVIDER_ID:
                code = "missing_local_secret" if has_active_key else "missing_group_key"
                msg = (
                    f"chave {group_name} sem segredo neste computador"
                    if has_active_key
                    else f"grupo {group_name} sem chave"
                )
                wkey = (code, pid)
                if wkey not in seen_warning_keys:
                    seen_warning_keys.add(wkey)
                    warnings.append(
                        {
                            "code": code,
                            "provider_id": pid,
                            "group_name": group_name,
                            "message": msg,
                        }
                    )
                continue

            built_models: List[Dict[str, Any]] = []
            seen_ids = set()
            for r in raw_items:
                rmid = str(r.get("id") if isinstance(r, dict) else r or "").strip()
                if not rmid or rmid in seen_ids:
                    continue
                seen_ids.add(rmid)
                pricing = pricing_by_model.get(rmid) or pricing_by_model.get(rmid.lower())
                cm = build_real_catalog_model(
                    r,
                    pricing=pricing,
                    rate_multiplier=rate_mult,
                    platform=platform,
                    provider_id=pid,
                    gateway_origin=gateway_origin,
                    default_ctx=spec.get("default_ctx"),
                    default_out=spec.get("default_out"),
                )
                if cm:
                    built_models.append(cm)

            if built_models and any(is_chat_model(m) for m in built_models):
                raw_env = spec.get("authEnvVars")
                auth_env_vars = (
                    list(dict.fromkeys(str(x).strip() for x in raw_env if str(x).strip()))
                    if isinstance(raw_env, list) and raw_env
                    else build_auth_env_vars(group_name, pid)
                )
                cat_providers.append(
                    {
                        "id": pid,
                        "name": str(spec.get("display_name") or group_name),
                        "api": api_kind,
                        "baseUrl": pi_base_url,
                        "authEnvVars": auth_env_vars,
                        "models": built_models,
                    }
                )

        # Inclui roteador local com tiers virtuais se solicitado ou se houver tiers configurados
        include_router = payload.get("includeRouter", False)
        if include_router and tiers and not any(p["id"] == LOCAL_ROUTER_PROVIDER_ID for p in cat_providers):
            cat_providers.append(
                {
                    "id": LOCAL_ROUTER_PROVIDER_ID,
                    "name": "NexusMind Local Router",
                    "api": "openai-completions",
                    "baseUrl": LOCAL_ROUTER_BASE_URL,
                    "authEnvVars": ["NEXUSMIND_ROUTER_API_KEY", "NEXUSMIND_API_KEY"],
                    "models": [
                        {
                            "id": t["id"],
                            "name": f"{t['id']} ({t['underlying_model']})" if t["underlying_model"] else t["id"],
                            "type": "chat",
                            "contextWindow": t["contextWindow"],
                            "maxTokens": t["maxTokens"],
                            "tier": t["tier"],
                        }
                        for t in tiers
                    ],
                }
            )

        catalog = {
            "version": CATALOG_SCHEMA_VERSION,
            "generatedAt": (now or datetime.now(timezone.utc)).isoformat(),
            "source": f"nexusmind-buzz-plugin@{payload.get('sourceSha') or resolve_git_sha()}",
            "providers": cat_providers,
        }

    # 1. Instala pacote Pi + grava catalog.json v1.1 atomicamente (ZERO chaves)
    pkg_info = install_pi_package(target_pi_dir, catalog, package_source_dir=package_source_dir)

    # 2. Atualiza settings.json preservando demais entradas + repara defaultModel inválido
    settings_path, default_model_repairs = update_pi_settings(target_pi_dir, catalog, specs_by_id)

    # 3. Migra models.json (remove nexusmind_* com backup datado, preserva terceiros)
    migration_info = migrate_pi_models_json(target_pi_dir, now=now)

    # 4. Grava auth.json (0600) em caminho único (Pi + Buzz), espelhando união e verificando pós-escrita
    auth_updates: Dict[str, str] = {pid: secret for pid, secret in effective_keys.items() if secret}
    if any(p.get("id") == LOCAL_ROUTER_PROVIDER_ID for p in catalog.get("providers") or []):
        auth_updates.setdefault(LOCAL_ROUTER_PROVIDER_ID, union_existing_keys.get(LOCAL_ROUTER_PROVIDER_ID) or "local-router-key")
    auth_sync_info = write_synced_auth_files(
        auth_updates,
        pi_dir=target_pi_dir,
        buzz_dir=buzz_dir,
        auth_paths=pi_auth_paths,
    )

    # 5. Paridade Goose: gera custom_providers/<pid>.json com os MESMOS modelos `chat` do Pi, SEM corte de 40 modelos
    os.makedirs(goose_dir, exist_ok=True)
    written_goose: List[str] = []
    secrets_map: Dict[str, str] = {}
    provider_summary: Dict[str, Dict[str, Any]] = {}

    catalog_prov_by_id = {
        str(p["id"]): p for p in (catalog.get("providers") or []) if isinstance(p, dict) and p.get("id")
    }

    for pid, prov in catalog_prov_by_id.items():
        spec = specs_by_id.get(pid) or {
            "id": pid,
            "display_name": prov.get("name") or pid,
            "engine": "anthropic" if prov.get("api") == "anthropic-messages" else "openai",
            "base_url": f"{_strip_gateway_origin(str(prov.get('baseUrl') or GATEWAY_ORIGIN_DEFAULT))}/v1"
            if prov.get("api") == "google-generative-ai"
            else (prov.get("baseUrl") or ""),
            "api_key_env": "ANTHROPIC_API_KEY" if prov.get("api") == "anthropic-messages" else "OPENAI_API_KEY",
        }
        models_list = prov.get("models") or []
        chat_models = [m for m in models_list if is_chat_model(m)]
        non_chat_models = [m for m in models_list if not is_chat_model(m)]
        goose_cfg = build_goose_provider_config(spec, chat_models, max_models=None)
        out_path = os.path.join(goose_dir, f"{pid}.json")
        write_private(out_path, json.dumps(goose_cfg, indent=2, ensure_ascii=False) + "\n")
        written_goose.append(out_path)

        prov_key = effective_keys.get(pid, "")
        env_name = str(spec.get("api_key_env") or "").strip()
        if env_name and prov_key:
            secrets_map[env_name] = prov_key
        platform = normalize_platform_key(spec.get("platform"), pid)
        if platform == "grok" and prov_key:
            secrets_map.setdefault("XAI_API_KEY", prov_key)
        elif platform == "gemini" and prov_key:
            secrets_map.setdefault("GEMINI_API_KEY", prov_key)
            secrets_map.setdefault("GOOGLE_API_KEY", prov_key)
        elif platform == "antigravity" and prov_key:
            secrets_map.setdefault("GOOGLE_API_KEY", prov_key)

        provider_summary[pid] = {
            "name": prov.get("name") or pid,
            "api": prov.get("api"),
            "baseUrl": prov.get("baseUrl"),
            "authEnvVars": prov.get("authEnvVars") or [],
            "pi_models": len(chat_models),
            "non_chat_models": len(non_chat_models),
            "goose_models": len(goose_cfg["models"]),
            "has_secret": bool(prov_key) or pid == LOCAL_ROUTER_PROVIDER_ID,
        }

    # Registra também grupos sem segredo/chave no resumo (com 0 modelos e has_secret=False, sempre acompanhados de warning)
    for pid, spec in specs_by_id.items():
        if pid not in provider_summary:
            api_kind, pi_base_url = resolve_pi_api_and_base_url(spec.get("platform"), pid)
            provider_summary[pid] = {
                "name": spec.get("display_name") or spec.get("groupName") or pid,
                "api": api_kind,
                "baseUrl": pi_base_url,
                "authEnvVars": build_auth_env_vars(spec.get("groupName"), pid),
                "pi_models": 0,
                "non_chat_models": 0,
                "goose_models": 0,
                "has_secret": bool(effective_keys.get(pid)),
            }

    # 6. T212: grava registro dinâmico único (~/.buzz/.scratch/nexusmind-groups.json) atomicamente e SEM segredos
    gateway_origin_reg = str(payload.get("gatewayOrigin") or GATEWAY_ORIGIN_DEFAULT)
    registry_entries: List[Dict[str, Any]] = []
    seen_reg_pids = set()
    for spec in providers_list:
        pid = str(spec.get("id") or "").strip()
        if not pid or pid == LOCAL_ROUTER_PROVIDER_ID or pid in seen_reg_pids:
            continue
        seen_reg_pids.add(pid)
        group_name = str(spec.get("groupName") or spec.get("display_name") or pid).strip()
        plat = normalize_platform_key(spec.get("platform"), pid)
        api_kind, pi_base_url = resolve_pi_api_and_base_url(
            plat,
            pid,
            gateway_origin=gateway_origin_reg,
            explicit_base_url=spec.get("pi_baseUrl"),
        )
        has_key_flag = bool(effective_keys.get(pid))
        cat_prov = catalog_prov_by_id.get(pid)
        if cat_prov:
            reg_models = [str(m.get("id")).strip() for m in (cat_prov.get("models") or []) if isinstance(m, dict) and m.get("id")]
        else:
            raw_m = raw_group_models.get(pid) or group_models.get(pid) or []
            reg_models = [
                str(r.get("id") if isinstance(r, dict) else r or "").strip()
                for r in raw_m
                if str(r.get("id") if isinstance(r, dict) else r or "").strip()
            ]
        registry_entries.append(
            {
                "provider_id": pid,
                "group_id": spec.get("group_id") if spec.get("group_id") is not None else spec.get("groupId"),
                "name": group_name,
                "platform": plat,
                "has_key": has_key_flag,
                "endpoints": {
                    "api": api_kind,
                    "base_url": pi_base_url,
                    "openai_base_url": str(spec.get("base_url") or f"{_strip_gateway_origin(gateway_origin_reg)}/v1"),
                },
                "models": reg_models,
            }
        )
    for pid, prov in catalog_prov_by_id.items():
        if pid == LOCAL_ROUTER_PROVIDER_ID or pid in seen_reg_pids:
            continue
        seen_reg_pids.add(pid)
        plat = normalize_platform_key(None, pid)
        reg_models = [str(m.get("id")).strip() for m in (prov.get("models") or []) if isinstance(m, dict) and m.get("id")]
        registry_entries.append(
            {
                "provider_id": pid,
                "group_id": None,
                "name": str(prov.get("name") or pid),
                "platform": plat,
                "has_key": bool(effective_keys.get(pid) or merged_disk_keys.get(pid)),
                "endpoints": {
                    "api": str(prov.get("api") or "openai-completions"),
                    "base_url": str(prov.get("baseUrl") or ""),
                    "openai_base_url": f"{_strip_gateway_origin(gateway_origin_reg)}/v1",
                },
                "models": reg_models,
            }
        )

    resolved_reg_path: Optional[Path] = None
    if groups_registry_path:
        resolved_reg_path = Path(os.path.expanduser(groups_registry_path))
    elif control_plane_path:
        resolved_reg_path = Path(os.path.expanduser(control_plane_path)).parent / _group_registry.REGISTRY_FILENAME
    elif buzz_dir:
        resolved_reg_path = Path(os.path.expanduser(buzz_dir)) / ".scratch" / _group_registry.REGISTRY_FILENAME
    written_registry_path: Optional[str] = None
    # T220: sem caminho explícito (nem control plane nem buzz_dir) não grava no ~/.buzz real.
    if registry_entries and resolved_reg_path is not None:
        written_registry_path = str(_group_registry.write_groups_registry(registry_entries, registry_path=resolved_reg_path))

    existing_secrets = merge_goose_secrets(secrets_path, secrets_map)

    if update_keychain:
        try:
            keyring_json = json.dumps({k: v for k, v in existing_secrets.items() if v})
            cmd_line = f"add-generic-password -U -s goose -a secrets -w {json.dumps(keyring_json)}\n"
            subprocess.run(["security", "-i"], input=cmd_line, text=True, capture_output=True, timeout=5)
        except Exception:
            pass

    return {
        "pi_dir": target_pi_dir,
        "package_dir": pkg_info["package_dir"],
        "catalog_path": pkg_info["catalog_path"],
        "settings_path": settings_path,
        "auth_path": auth_path,
        "groups_registry_path": written_registry_path,
        "auth_paths": auth_sync_info["paths"],
        "auth_verified": auth_sync_info["verified"],
        "providers_synced": sorted(catalog_prov_by_id.keys()),
        "providers": provider_summary,
        "tiers": tiers,
        "warnings": warnings,
        "default_model_repairs": default_model_repairs,
        "migration": migration_info,
        "copied_package_files": pkg_info["copied_files"],
        "restored_package_files": pkg_info["restored_files"],
        "removed_stale_package_files": pkg_info["removed_stale_files"],
        "package_repaired": pkg_info["package_repaired"],
        "removed_stale_node_modules_symlink": pkg_info["removed_stale_node_modules_symlink"],
        "goose_files": written_goose,
        "secrets_keys": sorted(secrets_map.keys()),
    }


def ensure_pi_package_and_auth(
    *,
    pi_dir: Optional[str] = None,
    buzz_dir: Optional[str] = None,
    catalog: Optional[Dict[str, Any]] = None,
    package_source_dir: Optional[str] = None,
) -> Dict[str, Any]:
    """T214: garante integridade arquivo-por-arquivo do pacote Pi + espelhamento 0600 de auth.json
    mesmo quando o hash do catálogo não mudou."""
    target_pi_dir = resolve_pi_dir(pi_dir)
    os.makedirs(target_pi_dir, exist_ok=True)
    pkg_info = install_pi_package(target_pi_dir, catalog, package_source_dir=package_source_dir)
    settings_path, default_model_repairs = update_pi_settings(
        target_pi_dir,
        catalog or _load_json_safe(pkg_info["catalog_path"]),
        {},
    )
    auth_sync_info = write_synced_auth_files({}, pi_dir=target_pi_dir, buzz_dir=buzz_dir)
    return {
        "ok": True,
        "pi_dir": target_pi_dir,
        "package_dir": pkg_info["package_dir"],
        "catalog_path": pkg_info["catalog_path"],
        "settings_path": settings_path,
        "default_model_repairs": default_model_repairs,
        "restored_package_files": pkg_info["restored_files"],
        "removed_stale_package_files": pkg_info["removed_stale_files"],
        "package_repaired": pkg_info["package_repaired"],
        "auth_paths": auth_sync_info["paths"],
        "auth_verified": auth_sync_info["verified"],
    }


def sync_from_payload(payload: Dict[str, Any], update_keychain: bool = True) -> Dict[str, Any]:
    target_buzz_dir = resolve_buzz_dir(payload.get("buzzDir"))
    buzz_scratch = os.path.join(target_buzz_dir, ".scratch")
    buzz_pi_auth = os.path.join(target_buzz_dir, ".pi", "auth.json")
    return sync_providers_to_disk(
        payload,
        goose_dir=os.path.expanduser("~/.config/goose/custom_providers"),
        secrets_path=os.path.expanduser("~/.config/goose/secrets.yaml"),
        pi_dir=resolve_pi_dir(payload.get("piDir")),
        buzz_dir=target_buzz_dir,
        extra_auth_paths=[buzz_pi_auth],
        groups_registry_path=os.path.join(buzz_scratch, _group_registry.REGISTRY_FILENAME),
        control_plane_path=os.path.join(buzz_scratch, "model-control-plane.json"),
        routing_policy_path=os.path.join(buzz_scratch, "nexusmind-routing-policy.json"),
        allow_live_fetch=bool(payload.get("allowLiveFetch", False)),
        update_keychain=update_keychain,
    )


if __name__ == "__main__":
    raw = sys.stdin.read().strip()
    if not raw:
        print(json.dumps({"error": "empty payload"}))
        sys.exit(1)
    parsed = json.loads(raw)
    if parsed.get("action") == "save_group_key":
        res = save_group_key_to_auth(
            parsed.get("providerId", ""),
            parsed.get("apiKey", ""),
            pi_dir=parsed.get("piDir"),
            buzz_dir=parsed.get("buzzDir"),
            goose_secrets_path=os.path.expanduser("~/.config/goose/secrets.yaml"),
            api_key_env=parsed.get("apiKeyEnv"),
        )
        print(json.dumps(res, ensure_ascii=False))
        sys.exit(0 if res.get("ok") else 1)
    if parsed.get("action") == "ensure_package_and_auth":
        res = ensure_pi_package_and_auth(
            pi_dir=parsed.get("piDir"),
            buzz_dir=parsed.get("buzzDir"),
            catalog=parsed.get("catalog") if isinstance(parsed.get("catalog"), dict) else None,
        )
        print(json.dumps(res, ensure_ascii=False))
        sys.exit(0 if res.get("ok") else 1)
    result = sync_from_payload(parsed)
    print(json.dumps({"status": "SYNC_SUCCESS", **result}, ensure_ascii=False))
