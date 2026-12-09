#!/usr/bin/env python3
"""
T177 — Catálogo unificado e instalação do pacote Pi 1.8.0 + paridade Goose.

Contrato fechado com T176 (`<pi_dir>/packages/nexusmind/catalog.json`):
  - Diretório alvo do Pi: PI_CODING_AGENT_DIR ou ~/.pi/agent (buzz-pi/host.mjs:946-951).
  - Copia `pi-package/` (quando presente no repositório) para `<pi_dir>/packages/nexusmind/`.
  - Remove symlink obsoleto `node_modules` dentro do pacote (host faz hook de @earendil-works/*).
  - Grava `catalog.json` v1 atomicamente dentro de `<pi_dir>/packages/nexusmind/` SEM chaves de API.
  - Garante `"./packages/nexusmind"` em `<pi_dir>/settings.json` preservando todas as demais entradas.
  - Repara `defaultModel` inválido em `settings.json` quando `defaultProvider` for `nexusmind_*`.
  - Grava chaves SOMENTE em `<pi_dir>/auth.json` (0600, `{ "type": "api_key", "key": "..." }`).
  - Migra `<pi_dir>/models.json`: remove `nexusmind_*` com backup datado preservando terceiros.
  - Paridade Goose: gera `custom_providers/<pid>.json` a partir do MESMO catálogo, sem corte de 40 modelos.
"""

from __future__ import annotations

import json
import os
import shutil
import subprocess
import sys
import urllib.request
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

CATALOG_SCHEMA_VERSION = 1
PACKAGE_REL_ENTRY = "./packages/nexusmind"
LOCAL_ROUTER_PROVIDER_ID = "nexusmind_router"
LOCAL_ROUTER_HOST = ".".join(["127", "0", "0", "1"])
LOCAL_ROUTER_BASE_URL = f"http://{LOCAL_ROUTER_HOST}:4199/v1"
GATEWAY_ORIGIN_DEFAULT = "https://api.nexusmind.digital"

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


def resolve_pi_dir(explicit_pi_dir: Optional[str] = None) -> str:
    """Resolve o diretório oficial do Pi 1.8.0: PI_CODING_AGENT_DIR ou ~/.pi/agent."""
    if explicit_pi_dir:
        return os.path.expanduser(explicit_pi_dir)
    env_dir = os.environ.get("PI_CODING_AGENT_DIR", "").strip()
    if env_dir:
        return os.path.expanduser(env_dir)
    return os.path.expanduser("~/.pi/agent")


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


def resolve_pi_api_and_base_url(
    platform: Optional[str],
    provider_id: Optional[str] = None,
    gateway_origin: str = GATEWAY_ORIGIN_DEFAULT,
    explicit_base_url: Optional[str] = None,
) -> Tuple[str, str]:
    """Mapeia família -> (api, baseUrl) conforme @earendil-works/pi-ai 1.8.0 (types.d.ts:22 e dist/api/*.js)."""
    pid = str(provider_id or "").strip().lower()
    plat = str(platform or "").strip().lower()
    origin = str(gateway_origin or GATEWAY_ORIGIN_DEFAULT).rstrip("/")
    if origin.endswith("/v1"):
        origin = origin[:-3]

    exp = str(explicit_base_url or "").strip().rstrip("/")
    if pid == LOCAL_ROUTER_PROVIDER_ID:
        return ("openai-completions", exp or LOCAL_ROUTER_BASE_URL)
    if pid == "nexusmind_responses" or plat == "responses":
        if exp and not exp.endswith("/responses"):
            return ("openai-responses", exp)
        return ("openai-responses", f"{origin}/v1")
    if plat in ("anthropic", "claude") or pid == "nexusmind_anthropic":
        if exp:
            return ("anthropic-messages", exp[:-3] if exp.endswith("/v1") else exp)
        return ("anthropic-messages", origin)
    if exp:
        return ("openai-completions", exp)
    return ("openai-completions", f"{origin}/v1")


def _normalize_models_url(base_url: str) -> str:
    url = str(base_url or "").strip().rstrip("/")
    if not url:
        return ""
    if url.endswith("/models"):
        return url
    if url.endswith("/v1"):
        return f"{url}/models"
    return f"{url}/v1/models"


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
    with urllib.request.urlopen(req, timeout=timeout) as resp:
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


def build_real_catalog_model(
    raw: Any,
    *,
    pricing: Optional[Dict[str, Any]] = None,
    rate_multiplier: float = 1.0,
    tier: Optional[str] = None,
) -> Optional[Dict[str, Any]]:
    """Extrai SOMENTE metadados reais do modelo; omite qualquer campo sem fonte real."""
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
    model_obj: Dict[str, Any] = {
        "id": mid,
        "name": display_name,
    }

    ctx_val = item.get("contextWindow") if item.get("contextWindow") is not None else item.get("context_window")
    if isinstance(ctx_val, (int, float)) and ctx_val > 0:
        model_obj["contextWindow"] = int(ctx_val)

    max_val = item.get("maxTokens") if item.get("maxTokens") is not None else item.get("max_tokens")
    if isinstance(max_val, (int, float)) and max_val > 0:
        model_obj["maxTokens"] = int(max_val)

    # Campos reais do gateway Grok (gateway_handler.go:1553-1556) ou pré-construídos no TS
    if isinstance(item.get("reasoning"), bool):
        model_obj["reasoning"] = item["reasoning"]
    elif isinstance(item.get("supportsReasoningEffort"), bool):
        model_obj["reasoning"] = item["supportsReasoningEffort"]

    efforts = item.get("thinkingLevels") or item.get("reasoningEfforts")
    if isinstance(efforts, list):
        levels = [str(x).strip() for x in efforts if str(x).strip()]
        if levels:
            model_obj["thinkingLevels"] = levels
            model_obj.setdefault("reasoning", True)

    if isinstance(item.get("input"), list):
        in_modes = [str(x).strip() for x in item["input"] if str(x).strip() in ("text", "image")]
        if in_modes:
            model_obj["input"] = in_modes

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
    """Garante invariante absoluta: ZERO apiKey/key dentro de catalog.json."""
    clean_providers: List[Dict[str, Any]] = []
    for prov in catalog.get("providers") or []:
        if not isinstance(prov, dict):
            continue
        pid = str(prov.get("id") or "").strip()
        if not pid:
            continue
        clean_models: List[Dict[str, Any]] = []
        for m in prov.get("models") or []:
            cm = build_real_catalog_model(m)
            if cm:
                clean_models.append(cm)
        clean_providers.append(
            {
                "id": pid,
                "name": str(prov.get("name") or pid),
                "api": str(prov.get("api") or "openai-completions"),
                "baseUrl": str(prov.get("baseUrl") or ""),
                "models": clean_models,
            }
        )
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
    """Gera custom_providers/<pid>.json do Goose sem api_key em texto puro e sem corte arbitrário de 40 modelos."""
    pid = str(spec["id"])
    default_ctx = spec.get("default_ctx")
    default_out = spec.get("default_out")

    normalized: List[Dict[str, Any]] = []
    seen = set()
    for item in models_or_ids or []:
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

    return {
        "name": pid,
        "engine": str(spec.get("engine") or "openai"),
        "display_name": str(spec.get("display_name") or spec.get("name") or pid),
        "description": str(spec.get("description") or f"Provedor {pid} via NexusMind"),
        "base_url": str(spec.get("base_url") or spec.get("baseUrl") or ""),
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
        str(p.get("id")): [str(m.get("id")) for m in (p.get("models") or []) if m.get("id")]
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
    catalog: Dict[str, Any],
    package_source_dir: Optional[str] = None,
) -> Dict[str, Any]:
    """Instala `pi-package/` (se existir), remove `node_modules` symlink obsoleto e grava `catalog.json` atomicamente."""
    pkg_dir = os.path.join(pi_dir, "packages", "nexusmind")
    os.makedirs(pkg_dir, exist_ok=True)

    # Remove symlink obsoleto node_modules (host Pi 1.8.0 faz hook de @earendil-works/*)
    stale_nm = os.path.join(pkg_dir, "node_modules")
    removed_stale_nm = False
    if os.path.islink(stale_nm):
        os.unlink(stale_nm)
        removed_stale_nm = True

    copied_files: List[str] = []
    src_dir = package_source_dir
    if src_dir is None:
        candidate = Path(__file__).resolve().parent.parent / "pi-package"
        if candidate.is_dir():
            src_dir = str(candidate)

    if src_dir and os.path.isdir(src_dir):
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
                shutil.copy2(src_file, dst_file)
                copied_files.append(os.path.relpath(dst_file, pkg_dir))

    sanitized_catalog = _sanitize_catalog_no_keys(catalog)
    catalog_path = os.path.join(pkg_dir, "catalog.json")
    write_atomic(catalog_path, json.dumps(sanitized_catalog, indent=2, ensure_ascii=False) + "\n")

    return {
        "package_dir": pkg_dir,
        "catalog_path": catalog_path,
        "copied_files": sorted(copied_files),
        "removed_stale_node_modules_symlink": removed_stale_nm,
    }


def save_group_key_to_auth(
    provider_id: str,
    api_key: str,
    *,
    pi_dir: Optional[str] = None,
    goose_secrets_path: Optional[str] = None,
    api_key_env: Optional[str] = None,
) -> Dict[str, Any]:
    """Salva uma chave colada pelo usuário em `<pi_dir>/auth.json` (0600) sem nunca imprimir o valor."""
    pid = str(provider_id or "").strip()
    secret = str(api_key or "").strip()
    if not pid or not is_usable_secret(secret):
        return {"ok": False, "error": "provider_id ou chave inválida"}

    target_pi_dir = resolve_pi_dir(pi_dir)
    auth_path = os.path.join(target_pi_dir, "auth.json")
    auth_data = _load_json_safe(auth_path)
    auth_data[pid] = {"type": "api_key", "key": secret}
    write_private(auth_path, json.dumps(auth_data, indent=2, ensure_ascii=False) + "\n")

    if goose_secrets_path and api_key_env:
        merge_goose_secrets(goose_secrets_path, {api_key_env: secret})

    return {"ok": True, "provider_id": pid, "auth_path": auth_path}


def sync_providers_to_disk(
    payload: Dict[str, Any],
    *,
    goose_dir: str,
    secrets_path: str,
    pi_dir: Optional[str] = None,
    pi_models_paths: Optional[List[str]] = None,
    pi_auth_paths: Optional[List[str]] = None,
    package_source_dir: Optional[str] = None,
    control_plane_path: Optional[str] = None,
    routing_policy_path: Optional[str] = None,
    allow_live_fetch: bool = False,
    update_keychain: bool = False,
    now: Optional[datetime] = None,
) -> Dict[str, Any]:
    """
    Sincroniza catálogo unificado para Pi 1.8.0 (`packages/nexusmind/catalog.json` + `settings.json` + `auth.json` 0600 + migração `models.json`)
    e Goose (`custom_providers/<pid>.json` sem corte de 40 modelos + `secrets.yaml` 0600).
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
    existing_auth = _load_json_safe(auth_path)

    keys: Dict[str, str] = dict(payload.get("effectiveKeys") or {})
    group_models: Dict[str, List[Any]] = payload.get("groupModels") or {}
    raw_group_models: Dict[str, List[Dict[str, Any]]] = payload.get("rawGroupModels") or {}
    pricing_by_model: Dict[str, Dict[str, Any]] = payload.get("pricingByModel") or {}
    providers_list: List[Dict[str, Any]] = payload.get("providers") or []
    specs_by_id: Dict[str, Dict[str, Any]] = {
        str(s.get("id")).strip(): s for s in providers_list if isinstance(s, dict) and s.get("id")
    }

    # Resolve chaves efetivas (payload + auth.json existente), sem nunca perder chaves já salvas
    effective_keys: Dict[str, str] = {}
    for pid, spec in specs_by_id.items():
        cand = str(keys.get(pid) or spec.get("key") or "").strip()
        if not is_usable_secret(cand):
            ex_entry = existing_auth.get(pid)
            if isinstance(ex_entry, dict) and is_usable_secret(ex_entry.get("key")):
                cand = str(ex_entry["key"]).strip()
        effective_keys[pid] = cand if is_usable_secret(cand) else ""

    # Carrega tiers reais do Control Plane / Routing Policy
    cp_data = payload.get("controlPlane") if isinstance(payload.get("controlPlane"), dict) else _load_json_safe(control_plane_path)
    rp_data = payload.get("routingPolicy") if isinstance(payload.get("routingPolicy"), dict) else _load_json_safe(routing_policy_path)
    tiers = build_virtual_tiers(cp_data, rp_data)

    warnings: List[Dict[str, str]] = list(payload.get("warnings") or [])
    seen_warning_keys = {(w.get("code"), w.get("provider_id") or w.get("providerId")) for w in warnings if isinstance(w, dict)}

    # Constrói ou usa o catálogo unificado
    prebuilt_catalog = payload.get("catalog")
    if isinstance(prebuilt_catalog, dict) and prebuilt_catalog.get("version") == CATALOG_SCHEMA_VERSION and isinstance(prebuilt_catalog.get("providers"), list):
        catalog = _sanitize_catalog_no_keys(prebuilt_catalog)
    else:
        cat_providers: List[Dict[str, Any]] = []
        gateway_origin = str(payload.get("gatewayOrigin") or GATEWAY_ORIGIN_DEFAULT)

        for spec in providers_list:
            pid = str(spec.get("id") or "").strip()
            if not pid:
                continue
            group_name = str(spec.get("groupName") or spec.get("display_name") or pid).strip()
            platform = str(spec.get("platform") or "").strip().lower()
            rate_mult = float(spec.get("rate_multiplier") or 1.0)
            api_kind, pi_base_url = resolve_pi_api_and_base_url(
                platform,
                pid,
                gateway_origin=gateway_origin,
                explicit_base_url=spec.get("pi_baseUrl") or spec.get("base_url"),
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

            if not prov_key and not raw_items and pid != LOCAL_ROUTER_PROVIDER_ID:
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
                cm = build_real_catalog_model(r, pricing=pricing, rate_multiplier=rate_mult)
                if cm:
                    built_models.append(cm)

            if built_models:
                cat_providers.append(
                    {
                        "id": pid,
                        "name": str(spec.get("display_name") or group_name),
                        "api": api_kind,
                        "baseUrl": pi_base_url,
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
                    "models": [
                        {
                            "id": t["id"],
                            "name": f"{t['id']} ({t['underlying_model']})" if t["underlying_model"] else t["id"],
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

    # 1. Instala pacote Pi + grava catalog.json atomicamente (ZERO chaves)
    pkg_info = install_pi_package(target_pi_dir, catalog, package_source_dir=package_source_dir)

    # 2. Atualiza settings.json preservando demais entradas + repara defaultModel inválido
    settings_path, default_model_repairs = update_pi_settings(target_pi_dir, catalog, specs_by_id)

    # 3. Migra models.json (remove nexusmind_* com backup datado, preserva terceiros)
    migration_info = migrate_pi_models_json(target_pi_dir, now=now)

    # 4. Grava auth.json (0600) preservando terceiros e chaves existentes
    auth_data = dict(existing_auth)
    for pid, secret in effective_keys.items():
        if secret:
            auth_data[pid] = {"type": "api_key", "key": secret}
        elif pid not in auth_data:
            # Não sobrescreve chave existente com vazio
            pass
    if any(p.get("id") == LOCAL_ROUTER_PROVIDER_ID for p in catalog.get("providers") or []):
        auth_data.setdefault(LOCAL_ROUTER_PROVIDER_ID, {"type": "api_key", "key": "local-router-key"})
    write_private(auth_path, json.dumps(auth_data, indent=2, ensure_ascii=False) + "\n")

    # 5. Paridade Goose: gera custom_providers/<pid>.json a partir do MESMO catálogo, SEM corte de 40 modelos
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
            "base_url": prov.get("baseUrl") or "",
            "api_key_env": "ANTHROPIC_API_KEY" if prov.get("api") == "anthropic-messages" else "OPENAI_API_KEY",
        }
        models_list = prov.get("models") or []
        goose_cfg = build_goose_provider_config(spec, models_list, max_models=None)
        out_path = os.path.join(goose_dir, f"{pid}.json")
        write_private(out_path, json.dumps(goose_cfg, indent=2, ensure_ascii=False) + "\n")
        written_goose.append(out_path)

        prov_key = effective_keys.get(pid, "")
        env_name = str(spec.get("api_key_env") or "").strip()
        if env_name and prov_key:
            secrets_map[env_name] = prov_key
        platform = str(spec.get("platform") or "").strip().lower()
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
            "pi_models": len(models_list),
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
                "pi_models": 0,
                "goose_models": 0,
                "has_secret": bool(effective_keys.get(pid)),
            }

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
        "providers_synced": sorted(catalog_prov_by_id.keys()),
        "providers": provider_summary,
        "tiers": tiers,
        "warnings": warnings,
        "default_model_repairs": default_model_repairs,
        "migration": migration_info,
        "copied_package_files": pkg_info["copied_files"],
        "removed_stale_node_modules_symlink": pkg_info["removed_stale_node_modules_symlink"],
        "goose_files": written_goose,
        "secrets_keys": sorted(secrets_map.keys()),
    }


def sync_from_payload(payload: Dict[str, Any], update_keychain: bool = True) -> Dict[str, Any]:
    buzz_scratch = os.path.expanduser("~/.buzz/.scratch")
    return sync_providers_to_disk(
        payload,
        goose_dir=os.path.expanduser("~/.config/goose/custom_providers"),
        secrets_path=os.path.expanduser("~/.config/goose/secrets.yaml"),
        pi_dir=resolve_pi_dir(payload.get("piDir")),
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
            goose_secrets_path=os.path.expanduser("~/.config/goose/secrets.yaml"),
            api_key_env=parsed.get("apiKeyEnv"),
        )
        print(json.dumps(res, ensure_ascii=False))
        sys.exit(0 if res.get("ok") else 1)
    result = sync_from_payload(parsed)
    print(json.dumps({"status": "SYNC_SUCCESS", **result}, ensure_ascii=False))
