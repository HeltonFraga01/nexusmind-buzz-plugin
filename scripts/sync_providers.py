#!/usr/bin/env python3
"""
T158 — Sincronização dinâmica de provedores NexusMind para Goose e Pi.
Recebe lista dinâmica de provedores (ex.: OpenAI, Anthropic, Antigravity, Grok, Gemini-Saldo
ou qualquer grupo futuro da conta) e grava:
  1. ~/.config/goose/custom_providers/<pid>.json (sem api_key em texto puro, <= 40 modelos)
  2. ~/.config/goose/secrets.yaml (chmod 0600, preservando chaves existentes)
  3. Pi models.json e auth.json (preservando chaves existentes quando vazio)
"""

import json
import os
import subprocess
import sys
import urllib.request
from typing import Any, Dict, List, Optional


GOOSE_MAX_MODELS_PER_GROUP = 40


def write_private(path: str, content: str) -> None:
    os.makedirs(os.path.dirname(path), exist_ok=True)
    fd = os.open(path, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
    with os.fdopen(fd, "w", encoding="utf-8") as f:
        f.write(content)
    os.chmod(path, 0o600)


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


def fetch_group_models(base_url: str, api_key: str, timeout: int = 14) -> List[str]:
    """Consulta GET {base_url}/models (OpenAI-compatible) e devolve lista ordenada de IDs."""
    if not base_url or not api_key:
        return []
    url = base_url.rstrip("/")
    if not url.endswith("/models"):
        url = f"{url}/models"
    req = urllib.request.Request(
        url,
        headers={
            "Authorization": f"Bearer {api_key}",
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
        ids: List[str] = []
        seen = set()
        for item in items:
            mid = str(item.get("id") or "").strip() if isinstance(item, dict) else ""
            if mid and mid not in seen:
                seen.add(mid)
                ids.append(mid)
        return ids


def build_goose_provider_config(
    spec: Dict[str, Any],
    model_ids: List[str],
    max_models: int = GOOSE_MAX_MODELS_PER_GROUP,
) -> Dict[str, Any]:
    pid = str(spec["id"])
    default_model = str(spec.get("default_model") or "gemini-2.5-flash")
    default_ctx = int(spec.get("default_ctx") or 131072)
    default_out = int(spec.get("default_out") or 8192)
    cleaned = [str(m).strip() for m in (model_ids or []) if str(m).strip()][:max_models]
    if not cleaned:
        cleaned = [default_model]
    return {
        "name": pid,
        "engine": str(spec.get("engine") or "openai"),
        "display_name": str(spec.get("display_name") or pid),
        "description": str(spec.get("description") or f"Provedor {pid} via NexusMind"),
        "base_url": str(spec.get("base_url") or ""),
        "api_key_env": str(spec.get("api_key_env") or "NEXUSMIND_API_KEY"),
        "models": [
            {
                "name": mid,
                "context_limit": default_ctx,
                "max_tokens": default_out,
            }
            for mid in cleaned
        ],
    }


def sync_providers_to_disk(
    payload: Dict[str, Any],
    *,
    goose_dir: str,
    secrets_path: str,
    pi_models_paths: List[str],
    pi_auth_paths: List[str],
    update_keychain: bool = False,
) -> Dict[str, Any]:
    keys: Dict[str, str] = payload.get("effectiveKeys") or {}
    group_models: Dict[str, List[str]] = payload.get("groupModels") or {}
    goose_models: Dict[str, List[str]] = payload.get("gooseModels") or group_models
    providers_list: List[Dict[str, Any]] = payload.get("providers") or []

    os.makedirs(goose_dir, exist_ok=True)
    written_goose: List[str] = []
    secrets_map: Dict[str, str] = {}

    for spec in providers_list:
        pid = str(spec.get("id") or "").strip()
        if not pid:
            continue
        m_list = goose_models.get(pid) or group_models.get(pid) or [spec.get("default_model") or ""]
        provider_json = build_goose_provider_config(spec, m_list)
        out_path = os.path.join(goose_dir, f"{pid}.json")
        write_private(out_path, json.dumps(provider_json, indent=2))
        written_goose.append(out_path)

        prov_key = str(keys.get(pid) or spec.get("key") or "").strip()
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

    existing_secrets = merge_goose_secrets(secrets_path, secrets_map)

    if update_keychain:
        try:
            keyring_json = json.dumps({k: v for k, v in existing_secrets.items() if v})
            cmd_line = f"add-generic-password -U -s goose -a secrets -w {json.dumps(keyring_json)}\n"
            subprocess.run(["security", "-i"], input=cmd_line, text=True, capture_output=True, timeout=5)
        except Exception:
            pass

    for p in pi_models_paths:
        os.makedirs(os.path.dirname(p), exist_ok=True)
        pi_data: Dict[str, Any] = {"providers": {}}
        if os.path.exists(p):
            try:
                with open(p, "r", encoding="utf-8") as f:
                    loaded = json.load(f)
                if isinstance(loaded, dict):
                    pi_data = loaded
            except Exception:
                pass
        if not isinstance(pi_data.get("providers"), dict):
            pi_data["providers"] = {}

        for spec in providers_list:
            pid = str(spec.get("id") or "").strip()
            if not pid:
                continue
            default_model = str(spec.get("default_model") or "gemini-2.5-flash")
            default_ctx = int(spec.get("default_ctx") or 131072)
            default_out = int(spec.get("default_out") or 8192)
            m_list = group_models.get(pid) or [default_model]
            pi_models = {
                mid: {
                    "name": mid,
                    "contextWindow": default_ctx,
                    "maxTokens": default_out,
                }
                for mid in m_list
                if mid
            }
            prov_key = str(keys.get(pid) or spec.get("key") or "").strip()
            if not prov_key:
                existing_prov = pi_data["providers"].get(pid)
                if isinstance(existing_prov, dict):
                    prov_key = str(existing_prov.get("apiKey") or "")
            pi_data["providers"][pid] = {
                "baseUrl": str(spec.get("pi_baseUrl") or spec.get("base_url") or ""),
                "apiKey": prov_key,
                "api": str(spec.get("pi_api") or "openai-compatible"),
                "models": pi_models,
            }

        with open(p, "w", encoding="utf-8") as f:
            json.dump(pi_data, f, indent=2)

    for ap in pi_auth_paths:
        os.makedirs(os.path.dirname(ap), exist_ok=True)
        auth_data: Dict[str, Any] = {}
        if os.path.exists(ap):
            try:
                with open(ap, "r", encoding="utf-8") as f:
                    loaded = json.load(f)
                if isinstance(loaded, dict):
                    auth_data = loaded
            except Exception:
                pass
        for spec in providers_list:
            pid = str(spec.get("id") or "").strip()
            if not pid:
                continue
            new_key = str(keys.get(pid) or spec.get("key") or "").strip()
            if not new_key:
                existing_entry = auth_data.get(pid)
                if isinstance(existing_entry, dict):
                    new_key = str(existing_entry.get("key") or "")
            auth_data[pid] = {
                "type": "api_key",
                "key": new_key,
            }
        write_private(ap, json.dumps(auth_data, indent=2))

    return {
        "providers_synced": [str(s.get("id")) for s in providers_list if s.get("id")],
        "goose_files": written_goose,
        "secrets_keys": sorted(secrets_map.keys()),
    }


def sync_from_payload(payload: Dict[str, Any], update_keychain: bool = True) -> Dict[str, Any]:
    return sync_providers_to_disk(
        payload,
        goose_dir=os.path.expanduser("~/.config/goose/custom_providers"),
        secrets_path=os.path.expanduser("~/.config/goose/secrets.yaml"),
        pi_models_paths=[
            os.path.expanduser("~/.buzz/.pi/models.json"),
            os.path.expanduser("~/.buzz/.pi/agent/models.json"),
            os.path.expanduser("~/.pi/agent/models.json"),
            os.path.expanduser("~/Library/Application Support/Buzz/pi/models.json"),
        ],
        pi_auth_paths=[
            os.path.expanduser("~/.buzz/.pi/auth.json"),
            os.path.expanduser("~/.buzz/.pi/agent/auth.json"),
            os.path.expanduser("~/.pi/agent/auth.json"),
            os.path.expanduser("~/.pi/auth.json"),
        ],
        update_keychain=update_keychain,
    )


if __name__ == "__main__":
    raw = sys.stdin.read().strip()
    if not raw:
        print(json.dumps({"error": "empty payload"}))
        sys.exit(1)
    result = sync_from_payload(json.loads(raw))
    print(json.dumps({"status": "SYNC_SUCCESS", **result}))
