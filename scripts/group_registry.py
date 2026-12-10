#!/usr/bin/env python3
"""
Registro dinâmico único de grupos da conta NexusMind (~/.buzz/.scratch/nexusmind-groups.json).

Módulo compartilhado (stdlib pura) usado por:
  - scripts/sync_providers.py  (escrita atômica sem segredos + leitura de chaves)
  - scripts/local_router.py    (roteamento dinâmico por modelo + recarga por mtime)
  - scripts/discover_eval.py   (descoberta e desambiguação de provedores por plataforma)
"""

from __future__ import annotations

import datetime
import json
import math
import os
import re
from pathlib import Path
from typing import Any, Callable, Iterable, Optional

REGISTRY_FILENAME = "nexusmind-groups.json"
AUTH_STORE_FILE = "auth.json"
BRIDGE_PLATFORMS = {"antigravity"}

# Seed de compatibilidade usado APENAS quando o registro dinâmico ainda não existe em disco.
LEGACY_SEED_GROUPS: list[dict[str, Any]] = [
    {"provider_id": "nexusmind_anthropic", "group_id": None, "name": "Anthropic", "platform": "anthropic", "has_key": False, "endpoints": {}, "models": []},
    {"provider_id": "nexusmind_openai", "group_id": None, "name": "OpenAI", "platform": "openai", "has_key": False, "endpoints": {}, "models": []},
    {"provider_id": "nexusmind_antigravity", "group_id": None, "name": "Antigravity", "platform": "antigravity", "has_key": False, "endpoints": {}, "models": []},
    {"provider_id": "nexusmind_grok", "group_id": None, "name": "Grok", "platform": "grok", "has_key": False, "endpoints": {}, "models": []},
    {"provider_id": "nexusmind_gemini", "group_id": None, "name": "Gemini", "platform": "gemini", "has_key": False, "endpoints": {}, "models": []},
]

PLATFORM_FAMILY_TOKENS: dict[str, tuple[str, ...]] = {
    "gemini": ("gemini", "gemma", "imagen", "veo"),
    "anthropic": ("claude", "anthropic"),
    "openai": ("gpt-", "gpt4", "gpt5", "o1", "o3", "o4", "codex", "openai", "chatgpt"),
    "grok": ("grok", "xai"),
    "xai": ("grok", "xai"),
    "deepseek": ("deepseek",),
    "mistral": ("mistral", "codestral", "devstral", "mixtral", "pixtral"),
    "qwen": ("qwen", "qwq"),
    "meta": ("llama",),
    "cohere": ("command", "cohere"),
}


def get_registry_path(override: Optional[Path] = None, buzz_dir: Optional[Path] = None) -> Path:
    if override is not None:
        return Path(override)
    env_path = os.environ.get("NEXUSMIND_GROUPS_REGISTRY_PATH", "").strip()
    if env_path:
        return Path(env_path).expanduser()
    base_buzz = Path(buzz_dir) if buzz_dir is not None else (Path.home() / ".buzz")
    return base_buzz / ".scratch" / REGISTRY_FILENAME


def resolve_pi_agent_dir(explicit_pi_dir: Optional[str] = None) -> Path:
    if explicit_pi_dir:
        return Path(explicit_pi_dir).expanduser()
    env_dir = os.environ.get("PI_CODING_AGENT_DIR", "").strip()
    if env_dir:
        return Path(env_dir).expanduser()
    return Path.home() / ".pi" / "agent"


def default_auth_paths(buzz_dir: Optional[Path] = None, pi_dir: Optional[str] = None) -> list[Path]:
    """
    Ordem de precedência (primeiro ganha em caso de conflito, mas TODOS são lidos e mesclados):
      1. <buzz_dir>/.pi/auth.json
      2. <pi_dir>/auth.json (PI_CODING_AGENT_DIR, ou <buzz_dir>/../.pi/agent, ou ~/.pi/agent)
      3. <buzz_dir>/.pi/agent/auth.json
    """
    base_buzz = Path(buzz_dir) if buzz_dir is not None else (Path.home() / ".buzz")
    env_pi_dir = os.environ.get("PI_CODING_AGENT_DIR", "").strip()
    candidates: list[Path] = [base_buzz / ".pi" / AUTH_STORE_FILE]
    if pi_dir:
        candidates.append(Path(pi_dir).expanduser() / AUTH_STORE_FILE)
    elif env_pi_dir:
        candidates.append(Path(env_pi_dir).expanduser() / AUTH_STORE_FILE)
    else:
        candidates.append(base_buzz.parent / ".pi" / "agent" / AUTH_STORE_FILE)
        if buzz_dir is None:
            candidates.append(Path.home() / ".pi" / "agent" / AUTH_STORE_FILE)
    candidates.append(base_buzz / ".pi" / "agent" / AUTH_STORE_FILE)

    deduped: list[Path] = []
    seen: set[str] = set()
    for p in candidates:
        key = str(p)
        if key not in seen:
            seen.add(key)
            deduped.append(p)
    return deduped


def extract_key_from_auth_entry(entry: Any) -> str:
    if isinstance(entry, dict):
        return str(entry.get("key") or entry.get("api_key") or entry.get("apiKey") or "").strip()
    if isinstance(entry, str):
        return entry.strip()
    return ""


def load_all_auth_keys(
    provider_ids: Optional[Iterable[str]] = None,
    auth_paths: Optional[Iterable[Path]] = None,
    *,
    buzz_dir: Optional[Path] = None,
    pi_dir: Optional[str] = None,
    prefix: str = "nexusmind_",
) -> dict[str, str]:
    """
    Lê provider_id -> api_key mesclando TODOS os arquivos auth.json configurados
    (~/.buzz/.pi/auth.json e $PI_CODING_AGENT_DIR|~/.pi/agent/auth.json).
    Nunca interrompe no primeiro arquivo encontrado.
    """
    paths = (
        [Path(p) for p in auth_paths]
        if auth_paths is not None
        else default_auth_paths(buzz_dir=buzz_dir, pi_dir=pi_dir)
    )
    wanted: Optional[set[str]] = None
    if provider_ids is not None:
        wanted = {str(pid).strip() for pid in provider_ids if str(pid).strip()}

    keys: dict[str, str] = {}
    for auth_path in paths:
        if not auth_path.exists():
            continue
        try:
            data = json.loads(auth_path.read_text(encoding="utf-8"))
        except Exception:
            continue
        if not isinstance(data, dict):
            continue
        for pid, entry in data.items():
            pid_str = str(pid or "").strip()
            if not pid_str:
                continue
            if wanted is not None:
                if pid_str not in wanted:
                    continue
            elif prefix and not pid_str.startswith(prefix):
                continue
            if pid_str in keys and keys[pid_str]:
                continue
            val = extract_key_from_auth_entry(entry)
            if val:
                keys[pid_str] = val
    return keys


def normalize_platform_name(raw_platform: Any, name: str = "", provider_id: str = "") -> str:
    plat = str(raw_platform or "").strip().lower()
    if plat in ("claude", "anthropic"):
        return "anthropic"
    if plat in ("google", "google-gemini", "gemini"):
        return "gemini"
    if plat in ("antigravity",):
        return "antigravity"
    if plat in ("xai", "grok"):
        return "grok"
    if plat in ("openai", "gpt"):
        return "openai"
    if plat:
        return plat

    hint = f"{name} {provider_id}".lower()
    if "antigravity" in hint:
        return "antigravity"
    if "gemini" in hint:
        return "gemini"
    if "anthropic" in hint or "claude" in hint:
        return "anthropic"
    if "grok" in hint or "xai" in hint:
        return "grok"
    if "openai" in hint or "gpt" in hint:
        return "openai"
    return "openai"


def sanitize_group_entry(raw: dict[str, Any]) -> Optional[dict[str, Any]]:
    """Extrai exclusivamente campos públicos do grupo (NUNCA grava chaves/segredos)."""
    provider_id = str(raw.get("provider_id") or "").strip()
    if not provider_id:
        return None
    name = str(raw.get("name") or provider_id).strip()
    platform = normalize_platform_name(raw.get("platform"), name=name, provider_id=provider_id)
    group_id = raw.get("group_id")
    if isinstance(group_id, bool):
        group_id = None
    has_key = bool(raw.get("has_key", False))

    raw_ep = raw.get("endpoints") if isinstance(raw.get("endpoints"), dict) else {}
    endpoints: dict[str, str] = {}
    for ep_key in ("api", "base_url", "openai_base_url", "anthropic_base_url", "gemini_base_url"):
        val = raw_ep.get(ep_key)
        if isinstance(val, str) and val.strip():
            endpoints[ep_key] = val.strip()

    models_clean: list[str] = []
    seen_models: set[str] = set()
    for m in raw.get("models") or []:
        mid = str(m or "").strip()
        if mid and mid not in seen_models:
            seen_models.add(mid)
            models_clean.append(mid)

    entry: dict[str, Any] = {
        "provider_id": provider_id,
        "group_id": group_id,
        "name": name,
        "platform": platform,
        "has_key": has_key,
        "endpoints": endpoints,
        "models": models_clean,
    }

    if "free_tier" in raw and raw.get("free_tier") is not None:
        entry["free_tier"] = bool(raw.get("free_tier"))

    if "discovery_rps" in raw and raw.get("discovery_rps") is not None:
        raw_rps = raw.get("discovery_rps")
        if not isinstance(raw_rps, bool):
            try:
                rps_val = float(raw_rps)
                if math.isfinite(rps_val) and rps_val > 0:
                    entry["discovery_rps"] = rps_val
            except (TypeError, ValueError):
                pass

    if "discovery_max_models" in raw and raw.get("discovery_max_models") is not None:
        raw_max = raw.get("discovery_max_models")
        if not isinstance(raw_max, bool):
            try:
                max_val = int(raw_max)
                if max_val > 0:
                    entry["discovery_max_models"] = max_val
            except (TypeError, ValueError):
                pass

    return entry


def write_groups_registry(
    groups: Iterable[dict[str, Any]],
    registry_path: Optional[Path] = None,
    *,
    buzz_dir: Optional[Path] = None,
) -> Path:
    """Escreve ~/.buzz/.scratch/nexusmind-groups.json de forma atômica, sem segredos."""
    target = get_registry_path(registry_path, buzz_dir=buzz_dir)
    target.parent.mkdir(parents=True, exist_ok=True)

    sanitized: list[dict[str, Any]] = []
    seen_pids: set[str] = set()
    for raw in groups:
        if not isinstance(raw, dict):
            continue
        entry = sanitize_group_entry(raw)
        if not entry or entry["provider_id"] in seen_pids:
            continue
        seen_pids.add(entry["provider_id"])
        sanitized.append(entry)

    payload = {
        "version": 1,
        "updatedAt": datetime.datetime.now(datetime.timezone.utc).isoformat().replace("+00:00", "Z"),
        "groups": sanitized,
    }
    tmp = target.parent / f".{target.name}.tmp.{os.getpid()}"
    tmp.write_text(json.dumps(payload, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    os.replace(tmp, target)
    return target


def load_groups_registry(
    registry_path: Optional[Path] = None,
    *,
    buzz_dir: Optional[Path] = None,
) -> tuple[Optional[list[dict[str, Any]]], float, bool]:
    """
    Retorna (groups, mtime, exists_and_valid).
    Quando o arquivo não existe ou é inválido, retorna (None, 0.0, False).
    """
    target = get_registry_path(registry_path, buzz_dir=buzz_dir)
    if not target.exists():
        return None, 0.0, False
    try:
        mtime = float(target.stat().st_mtime)
        data = json.loads(target.read_text(encoding="utf-8"))
        raw_groups = data.get("groups") if isinstance(data, dict) else None
        if not isinstance(raw_groups, list):
            return None, mtime, False
        groups: list[dict[str, Any]] = []
        for raw in raw_groups:
            if not isinstance(raw, dict):
                continue
            entry = sanitize_group_entry(raw)
            if entry:
                groups.append(entry)
        return groups, mtime, True
    except Exception:
        return None, 0.0, False


def build_model_groups_index(groups: Iterable[dict[str, Any]]) -> dict[str, list[dict[str, Any]]]:
    """Constrói índice model_id (lowercase) -> [grupos que servem esse modelo]."""
    index: dict[str, list[dict[str, Any]]] = {}
    for grp in groups:
        if not isinstance(grp, dict):
            continue
        pid = str(grp.get("provider_id") or "").strip()
        if not pid:
            continue
        for mid in grp.get("models") or []:
            key = str(mid or "").strip().lower()
            if not key:
                continue
            bucket = index.setdefault(key, [])
            if all(existing.get("provider_id") != pid for existing in bucket):
                bucket.append(grp)
    return index


def _provider_slug_token(provider_id: str) -> str:
    low = str(provider_id or "").strip().lower()
    if low.startswith("nexusmind_"):
        low = low[len("nexusmind_") :]
    low = re.sub(r"[_-]?(saldo|balance|main|default|api|key)$", "", low)
    return low.strip("_- ")


def is_native_platform_for_model(
    group: dict[str, Any],
    model_id: str,
    serving_groups: Optional[list[dict[str, Any]]] = None,
) -> bool:
    """
    Determina se o grupo é plataforma nativa para `model_id` usando os metadados do registro
    (platform e provider_id), sem lista fixa de nomes de grupo.
    """
    ml = str(model_id or "").strip().lower()
    plat = normalize_platform_name(
        group.get("platform"),
        name=str(group.get("name") or ""),
        provider_id=str(group.get("provider_id") or ""),
    )

    if plat in BRIDGE_PLATFORMS:
        if serving_groups:
            has_non_bridge = any(
                normalize_platform_name(
                    g.get("platform"),
                    name=str(g.get("name") or ""),
                    provider_id=str(g.get("provider_id") or ""),
                )
                not in BRIDGE_PLATFORMS
                for g in serving_groups
            )
            if has_non_bridge:
                return False
        return True

    slug = _provider_slug_token(str(group.get("provider_id") or ""))
    if slug and len(slug) >= 3 and slug in ml:
        return True

    tokens = PLATFORM_FAMILY_TOKENS.get(plat, ())
    if any(tok in ml for tok in tokens):
        return True

    if plat and len(plat) >= 3 and plat in ml:
        return True

    return False


def rank_groups_for_model(
    model_id: str,
    serving_groups: list[dict[str, Any]],
    api_keys: dict[str, str],
    *,
    is_circuit_open: Optional[Callable[[str], bool]] = None,
    get_discovery_score: Optional[Callable[[str, str], float]] = None,
    respect_has_key_flag: bool = True,
) -> list[dict[str, Any]]:
    """
    Filtra grupos com chave e ordena por:
      1. circuito do provedor fechado primeiro;
      2. plataforma nativa compatível com a família do modelo;
      3. maior score de discovery/eval;
      4. desempate determinístico por provider_id.
    """
    eligible: list[dict[str, Any]] = []
    for grp in serving_groups:
        pid = str(grp.get("provider_id") or "").strip()
        if not pid:
            continue
        if respect_has_key_flag and grp.get("has_key") is False:
            continue
        if not api_keys.get(pid):
            continue
        eligible.append(grp)

    def sort_key(grp: dict[str, Any]) -> tuple[int, int, float, str]:
        pid = str(grp.get("provider_id") or "")
        circ_open = 1 if (is_circuit_open is not None and is_circuit_open(pid)) else 0
        native_rank = 0 if is_native_platform_for_model(grp, model_id, eligible) else 1
        score = float(get_discovery_score(model_id, pid)) if get_discovery_score is not None else 0.0
        return (circ_open, native_rank, -score, pid)

    return sorted(eligible, key=sort_key)
