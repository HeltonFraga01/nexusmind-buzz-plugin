#!/usr/bin/env python3
"""Descoberta Dinâmica + Eval Real de Tool-Calling nos grupos da conta NexusMind Gateway.

Consulta ao vivo `GET /v1/models` em todos os grupos com chave descobertos no registro
dinâmico (~/.buzz/.scratch/nexusmind-groups.json), extrai todos os modelos ativos
(respeitando `disabledModels`, `blockedModels` e `vipModels` de
~/.buzz/.scratch/nexusmind-routing-policy.json), roda sonda real de Tool-Calling +
Schema em paralelo controlado e reconstrói atomicamente:
  1. ~/.buzz/.scratch/model-control-plane.json (consumido ao vivo pelo local_router.py)
  2. ~/.buzz/.scratch/router-discovery-report.json (exibido na aba Roteador Local)
"""
from __future__ import annotations

import argparse
import concurrent.futures
import json
import math
import os
import re
import sqlite3
import ssl
import sys
import threading
import time
import urllib.error
import urllib.request
from collections import Counter
from datetime import datetime, timezone
from email.utils import parsedate_to_datetime
from pathlib import Path
from typing import Any, Callable

_SCRIPT_DIR = str(Path(__file__).resolve().parent)
if _SCRIPT_DIR not in sys.path:
    sys.path.insert(0, _SCRIPT_DIR)
import group_registry as _group_registry  # type: ignore

UPSTREAM_BASE = "https://api.nexusmind.digital"

# Seed de compatibilidade usado APENAS quando ~/.buzz/.scratch/nexusmind-groups.json não existe.
CANONICAL_GROUP_KEYS: dict[str, str] = {
    str(g["provider_id"]): "" for g in _group_registry.LEGACY_SEED_GROUPS
}

PLATFORM_BY_PROVIDER: dict[str, str] = {
    str(g["provider_id"]): str(g["platform"]) for g in _group_registry.LEGACY_SEED_GROUPS
}

UNSUPPORTED_SUBSTRINGS = (
    "tab_flash",
    "tab_jump",
    "autocomplete",
    "fim-",
    "embedding",
    "rerank",
    "whisper",
    "tts",
    "imagen",
    "-image",
    "image-preview",
    "dall-e",
    "moderation",
    "safety-guard",
    "audio-preview",
    "realtime-preview",
    "imagine-video",
    "imagine-image",
    "prompt-guard",
    "safeguard",
    "orpheus",
)

UNSUPPORTED_PREFIXES = (
    "pol/",
    "pollinations/",
    "auto/",
    "ddgw/",
    "chat_",
)


def _resolve_buzz_dir() -> Path:
    env_dir = os.environ.get("ORGFY_BUZZ_DIR")
    if env_dir:
        return Path(env_dir)
    real_buzz = Path("/Users/heltonfraga/.buzz")
    if real_buzz.exists():
        return real_buzz
    return Path.home() / ".buzz"


def _resolve_sessions_db() -> Path:
    real_db = Path("/Users/heltonfraga/.local/share/goose/sessions/sessions.db")
    try:
        if real_db.exists():
            return real_db
    except OSError:
        pass
    return Path.home() / ".local" / "share" / "goose" / "sessions" / "sessions.db"


def _load_tls_module() -> Any:
    script_dir = str(Path(__file__).resolve().parent)
    if script_dir not in sys.path:
        sys.path.insert(0, script_dir)
    import tls_context  # type: ignore
    return tls_context


def _ssl_context() -> ssl.SSLContext | None:
    return _load_tls_module().build_ssl_context()


def _is_tls_error(exc: BaseException) -> bool:
    return bool(_load_tls_module().is_tls_error(exc))


def _format_tls_error_message(details: list[str] | None = None) -> str:
    return str(_load_tls_module().format_tls_error_message(details))


UNSUPPORTED_EXACT_IDS = {
    "haiku",
    "flash",
    "economy",
    "nex-n2-pro",
    "novo",
    "open-source",
    "high-availability",
    "raiko",
    "default",
    "auto",
    "unknown",
    "none",
    "null",
    "test",
}


def is_garbage_or_non_agent(model_id: str) -> bool:
    m = (model_id or "").strip().lower()
    if not m or m in UNSUPPORTED_EXACT_IDS:
        return True
    if " " in m or "//" in m:
        return True
    parts = [p for p in m.split("/") if p]
    if len(parts) >= 3 and parts[0] == parts[1]:
        return True
    if m.endswith(":batch"):
        return True
    if any(m.startswith(p) for p in UNSUPPORTED_PREFIXES):
        return True
    if any(s in m for s in UNSUPPORTED_SUBSTRINGS):
        return True
    return False


def is_free_model(model_id: str) -> bool:
    m = (model_id or "").strip().lower()
    return ":free" in m or "-free" in m or "/free" in m or m.endswith("free")


def _read_union_auth_keys(buzz_dir: Path, pi_dir: Path | None = None) -> dict[str, str]:
    """Lê a UNIÃO de chaves `nexusmind_*` na precedência documentada (T214):
    PI_CODING_AGENT_DIR|~/.pi/agent/auth.json > buzz_dir/.pi/auth.json > buzz_dir/.pi/agent/auth.json.
    """
    keys: dict[str, str] = {}
    candidates: list[Path] = []
    if pi_dir is not None:
        candidates.append(pi_dir / "auth.json")
    else:
        env_pi = os.environ.get("PI_CODING_AGENT_DIR", "").strip()
        if env_pi:
            candidates.append(Path(env_pi).expanduser() / "auth.json")
        elif buzz_dir.resolve() == (Path(os.environ.get("ORGFY_BUZZ_DIR", "").strip() or (Path.home() / ".buzz")).expanduser()).resolve():
            candidates.append(Path.home() / ".pi" / "agent" / "auth.json")
    candidates.append(buzz_dir / ".pi" / "auth.json")
    candidates.append(buzz_dir / ".pi" / "agent" / "auth.json")

    seen: set[Path] = set()
    for ap in candidates:
        rap = ap.resolve()
        if rap in seen or not ap.exists():
            continue
        seen.add(rap)
        try:
            parsed = json.loads(ap.read_text(encoding="utf-8"))
            if isinstance(parsed, dict):
                for pid, entry in parsed.items():
                    if not isinstance(pid, str) or not pid.startswith("nexusmind_"):
                        continue
                    if pid in ("nexusmind_responses", "nexusmind_router"):
                        continue
                    if keys.get(pid):
                        continue
                    k = entry.get("key") if isinstance(entry, dict) else None
                    if isinstance(k, str) and k.strip():
                        keys[pid] = k.strip()
        except Exception:
            pass
    return keys


def load_group_platforms(buzz_dir: Path | None = None) -> dict[str, str]:
    platforms = dict(PLATFORM_BY_PROVIDER)
    groups, _, exists = _group_registry.load_groups_registry(buzz_dir=buzz_dir)
    if exists and groups:
        for g in groups:
            pid = str(g.get("provider_id") or "").strip()
            if pid:
                platforms[pid] = _group_registry.normalize_platform_name(
                    g.get("platform"),
                    name=str(g.get("name") or ""),
                    provider_id=pid,
                )
    return platforms


DEFAULT_FREE_TIER_RPS = 0.25
DEFAULT_FREE_TIER_INTERVAL_SEC = 1.0 / DEFAULT_FREE_TIER_RPS
DEFAULT_FREE_TIER_MAX_MODELS = 5
DEFAULT_RATE_LIMIT_DEFER_SEC = 3600.0
RECENT_429_WINDOW_SEC = 21600.0


def _parse_retry_after_seconds(err: BaseException) -> float | None:
    hdrs = getattr(err, "headers", None)
    if hdrs is None:
        return None
    raw = None
    try:
        raw = hdrs.get("Retry-After")
    except Exception:
        raw = None
    if not raw:
        return None
    txt = str(raw).strip()
    if not txt:
        return None
    try:
        val = float(txt)
        if math.isfinite(val) and val > 0:
            return val
    except Exception:
        pass
    try:
        dt = parsedate_to_datetime(txt)
        if dt.tzinfo is None:
            dt = dt.replace(tzinfo=timezone.utc)
        delta = (dt - datetime.now(timezone.utc)).total_seconds()
        if math.isfinite(delta) and delta > 0:
            return delta
    except Exception:
        pass
    return None


def _is_rate_limit_result(res: dict[str, Any] | None) -> bool:
    if not isinstance(res, dict):
        return False
    if res.get("httpStatus") == 429:
        return True
    err_txt = str(res.get("error") or "").lower()
    return "http 429" in err_txt or "too many requests" in err_txt


def load_group_discovery_policies(buzz_dir: Path | None = None) -> dict[str, dict[str, Any]]:
    """Lê políticas dinâmicas de ritmo por grupo a partir de nexusmind-groups.json (sem lista fixa)."""
    policies: dict[str, dict[str, Any]] = {}
    groups, _, exists = _group_registry.load_groups_registry(buzz_dir=buzz_dir)
    if not (exists and groups):
        return policies
    for g in groups:
        if not isinstance(g, dict):
            continue
        pid = str(g.get("provider_id") or "").strip()
        if not pid:
            continue
        free_tier = bool(g.get("free_tier") is True)
        rps: float | None = None
        raw_rps = g.get("discovery_rps")
        if raw_rps is not None and not isinstance(raw_rps, bool):
            try:
                val_rps = float(raw_rps)
                if math.isfinite(val_rps) and val_rps > 0:
                    rps = val_rps
            except Exception:
                rps = None
        max_mod: int | None = None
        raw_max = g.get("discovery_max_models")
        if raw_max is not None and not isinstance(raw_max, bool):
            try:
                val_max = int(raw_max)
                if val_max > 0:
                    max_mod = val_max
            except Exception:
                max_mod = None
        if rps is not None:
            min_interval = 1.0 / rps
        elif free_tier:
            min_interval = DEFAULT_FREE_TIER_INTERVAL_SEC
        else:
            min_interval = 0.0
        if max_mod is not None:
            cap_models: int | None = max_mod
        elif free_tier:
            cap_models = DEFAULT_FREE_TIER_MAX_MODELS
        else:
            cap_models = None
        policies[pid] = {
            "free_tier": free_tier,
            "discovery_rps": rps,
            "min_interval_sec": min_interval,
            "max_models_per_run": cap_models,
        }
    return policies


def _load_previous_deferred_groups(report_path: Path) -> dict[str, dict[str, Any]]:
    """Carrega grupos adiados por HTTP 429 do router-discovery-report.json anterior."""
    out: dict[str, dict[str, Any]] = {}
    if not report_path.exists():
        return out
    try:
        data = json.loads(report_path.read_text(encoding="utf-8"))
    except Exception:
        return out
    if not isinstance(data, dict):
        return out
    raw_deferred = data.get("deferredGroups")
    if isinstance(raw_deferred, dict):
        for gid, info in raw_deferred.items():
            if not isinstance(gid, str) or not isinstance(info, dict):
                continue
            adiado_ate = info.get("adiado_ate")
            ts = info.get("adiadoAteTs")
            parsed_ts = float(ts) if isinstance(ts, (int, float)) else _parse_ts(adiado_ate)
            if parsed_ts is not None and isinstance(adiado_ate, str) and adiado_ate.strip():
                out[gid] = {
                    "provider": gid,
                    "adiado_ate": adiado_ate.strip(),
                    "adiadoAteTs": parsed_ts,
                    "reason": str(info.get("reason") or "HTTP 429"),
                }
    for api_entry in data.get("apis") or []:
        if not isinstance(api_entry, dict):
            continue
        gid = str(api_entry.get("provider") or "").strip()
        adiado_ate = api_entry.get("adiado_ate")
        if not gid or not isinstance(adiado_ate, str) or not adiado_ate.strip():
            continue
        ts = api_entry.get("adiadoAteTs")
        parsed_ts = float(ts) if isinstance(ts, (int, float)) else _parse_ts(adiado_ate)
        if parsed_ts is None:
            continue
        prev = out.get(gid)
        if prev is None or parsed_ts > float(prev.get("adiadoAteTs") or 0):
            out[gid] = {
                "provider": gid,
                "adiado_ate": adiado_ate.strip(),
                "adiadoAteTs": parsed_ts,
                "reason": str(api_entry.get("rateLimitReason") or api_entry.get("error") or "HTTP 429"),
            }
    return out


class _GroupDiscoveryPacer:
    """Controla o espaçamento mínimo entre requisições HTTP de descoberta/sonda por grupo."""

    def __init__(
        self,
        policies: dict[str, dict[str, Any]],
        clock_fn: Callable[[], float] | None = None,
        sleep_fn: Callable[[float], None] | None = None,
    ) -> None:
        self._policies = policies
        self._clock = clock_fn or time.monotonic
        self._sleep = sleep_fn or time.sleep
        self._locks: dict[str, threading.Lock] = {}
        self._last_ts: dict[str, float] = {}
        self._meta_lock = threading.Lock()

    def _get_lock(self, gid: str) -> threading.Lock:
        with self._meta_lock:
            lk = self._locks.get(gid)
            if lk is None:
                lk = threading.Lock()
                self._locks[gid] = lk
            return lk

    def wait_slot(self, gid: str) -> None:
        pol = self._policies.get(gid) or {}
        min_interval = float(pol.get("min_interval_sec") or 0.0)
        if min_interval <= 0.0:
            return
        lk = self._get_lock(gid)
        with lk:
            last = self._last_ts.get(gid)
            now = float(self._clock())
            if last is not None:
                elapsed = now - last
                remaining = min_interval - elapsed
                if remaining > 0.0:
                    self._sleep(remaining)
                    now = float(self._clock())
            self._last_ts[gid] = now


def load_api_keys(buzz_dir: Path, pi_dir: Path | None = None) -> dict[str, str]:
    """Grupos vêm do registro (T212); chaves vêm da união com precedência documentada (T214)."""
    groups, _, exists = _group_registry.load_groups_registry(buzz_dir=buzz_dir)
    loaded = _read_union_auth_keys(buzz_dir, pi_dir)
    for _pid, _val in _group_registry.load_all_auth_keys(buzz_dir=buzz_dir).items():
        if _val and not loaded.get(_pid):
            loaded[_pid] = _val
    if exists and groups:
        keys: dict[str, str] = {}
        for g in groups:
            pid = str(g.get("provider_id") or "").strip()
            if not pid or pid in ("nexusmind_responses", "nexusmind_router"):
                continue
            if g.get("has_key") is False:
                keys[pid] = ""
            else:
                keys[pid] = loaded.get(pid, "")
        return keys

    keys = dict(CANONICAL_GROUP_KEYS)
    for pid, val in loaded.items():
        if pid in ("nexusmind_responses", "nexusmind_router"):
            continue
        if pid in keys or pid.startswith("nexusmind_"):
            keys[pid] = val
    return keys


def load_policy(scratch_dir: Path) -> tuple[set[str], set[str], set[str], bool, dict[str, Any]]:
    pol_path = scratch_dir / "nexusmind-routing-policy.json"
    pol: dict[str, Any] = {}
    if pol_path.exists():
        try:
            pol = json.loads(pol_path.read_text(encoding="utf-8"))
        except Exception:
            pol = {}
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
    return blocked, vip, auto_overrides, auto_protect_anthropic, pol


QUARANTINE_FILE = "router-quarantine.json"


def load_quarantine(scratch_dir: Path, now_ts: float | None = None) -> dict[str, dict[str, Any]]:
    """Carrega quarentena persistente (~/.buzz/.scratch/router-quarantine.json)."""
    qpath = scratch_dir / QUARANTINE_FILE
    if not qpath.exists():
        return {}
    try:
        raw = json.loads(qpath.read_text(encoding="utf-8"))
        entries = raw.get("models") if isinstance(raw, dict) and isinstance(raw.get("models"), dict) else (raw if isinstance(raw, dict) else {})
        out: dict[str, dict[str, Any]] = {}
        for k, v in entries.items():
            if isinstance(v, dict) and v.get("model"):
                out[str(k).strip().lower()] = v
        return out
    except Exception:
        return {}


def save_quarantine(scratch_dir: Path, entries: dict[str, dict[str, Any]]) -> None:
    scratch_dir.mkdir(parents=True, exist_ok=True)
    qpath = scratch_dir / QUARANTINE_FILE
    payload = {
        "version": 1,
        "updatedAt": datetime.now(timezone.utc).isoformat(),
        "models": entries,
    }
    tmp = qpath.with_suffix(".json.tmp")
    tmp.write_text(json.dumps(payload, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    tmp.replace(qpath)


AUTO_TIER_KEYS: tuple[str, ...] = (
    "group/frontier",
    "group/reasoning",
    "group/code",
    "group/fast",
)
AUTO_TIER_SCORE_KEY: dict[str, str] = {
    "group/frontier": "tier3_frontier",
    "group/reasoning": "reasoning",
    "group/code": "tier2_balanced",
    "group/fast": "tier1_fast",
}
MIN_MODELS_PER_AUTO_TIER = 2

_INFRA_QUARANTINE_MARKERS = (
    "http 400",
    "http 401",
    "http 403",
    "http 404",
    "http 408",
    "http 429",
    "http 500",
    "http 502",
    "http 503",
    "http 504",
    "not found",
    "rate limit",
    "no available accounts",
    "upstream_error",
    "network_error",
    "malformed_function_call",
    "upstream_malformed_function_call",
)
_BEHAVIORAL_QUARANTINE_MARKERS = (
    "radar_loop",
    "loop_comportamental",
    "stalled_thinking",
    "comando_repetido",
    "loop_suspeito",
    "slow_turn",
)
_RADAR_LOOP_FLAGS_RE = re.compile(r"radar_loop\(([^)]*)\)", re.IGNORECASE)


def is_behavioral_quarantine(entry: dict[str, Any] | None) -> bool:
    """Retorna True se a entrada de quarentena for por motivo comportamental (nunca 404/503/429/infra)."""
    if not isinstance(entry, dict):
        return False
    http_status = entry.get("httpStatus")
    if isinstance(http_status, int) and http_status >= 400:
        return False
    reason = str(entry.get("reason") or "").lower()
    if not reason:
        return False
    if any(m in reason for m in _INFRA_QUARANTINE_MARKERS):
        return False
    return any(m in reason for m in _BEHAVIORAL_QUARANTINE_MARKERS)


def is_pure_stalled_thinking_reason(reason: str, http_status: Any = None) -> bool:
    """Retorna True se a razão contiver apenas STALLED_THINKING e nenhuma outra flag ou erro HTTP."""
    if isinstance(http_status, int) and http_status >= 400:
        return False
    raw = str(reason or "").strip()
    if not raw or "stalled_thinking" not in raw.lower():
        return False
    low = raw.lower()
    if any(m in low for m in _INFRA_QUARANTINE_MARKERS):
        return False
    if "loop_comportamental" in low:
        return False
    m = _RADAR_LOOP_FLAGS_RE.search(raw)
    if m:
        flags = [f.strip().upper() for f in m.group(1).split(",") if f.strip()]
        return bool(flags) and set(flags) == {"STALLED_THINKING"}
    other_flags = ("COMANDO_REPETIDO", "LOOP_SUSPEITO", "LOOP_CRITICO", "EXCESSO_SHELLS")
    if any(f in raw.upper() for f in other_flags):
        return False
    return True


def purge_stalled_thinking_quarantine(
    buzz_dir: Path | None = None,
    dry_run: bool = True,
    *,
    apply: bool | None = None,
    requalify: bool = True,
    upstream_base: str = UPSTREAM_BASE,
    qualify_fn: Any = None,
    key_override: str | None = None,
    timeout: float = 15.0,
) -> dict[str, Any]:
    """Migração idempotente: remove da quarentena entradas com razão STALLED_THINKING pura,
    requalifica cada modelo expurgado via qualify_single_model e reconstrói as escadas.
    """
    effective_dry_run = (not bool(apply)) if apply is not None else bool(dry_run)
    bdir = buzz_dir or _resolve_buzz_dir()
    scratch = bdir / ".scratch"
    q = load_quarantine(scratch)
    purged: list[dict[str, Any]] = []
    remaining: dict[str, dict[str, Any]] = {}
    for k, entry in q.items():
        if is_pure_stalled_thinking_reason(str(entry.get("reason") or ""), entry.get("httpStatus")):
            purged.append(
                {
                    "model": str(entry.get("model") or k),
                    "provider": str(entry.get("provider") or ""),
                    "reason": str(entry.get("reason") or ""),
                }
            )
        else:
            remaining[k] = entry
    purged.sort(key=lambda x: x["model"].lower())

    requalified: list[dict[str, Any]] = []
    approved_models: list[str] = []
    rejected_models: list[dict[str, Any]] = []
    rebuilt_ladders: dict[str, list[dict[str, Any]]] = {}

    if not effective_dry_run and purged:
        save_quarantine(scratch, remaining)
        cp_path = scratch / "model-control-plane.json"
        if cp_path.exists():
            try:
                cp = json.loads(cp_path.read_text(encoding="utf-8"))
                if isinstance(cp, dict) and isinstance(cp.get("models"), list):
                    purged_keys = {x["model"].lower() for x in purged}
                    changed = False
                    for row in cp["models"]:
                        ml = str(row.get("model") or "").strip().lower()
                        if ml in purged_keys:
                            row.pop("quarantined", None)
                            row.pop("quarantinedUntil", None)
                            row.pop("quarantineReason", None)
                            changed = True
                    if changed:
                        if isinstance(cp.get("summary"), dict):
                            cp["summary"]["quarantinedCount"] = len(remaining)
                        tmp_cp = cp_path.with_suffix(".json.tmp")
                        tmp_cp.write_text(json.dumps(cp, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
                        tmp_cp.replace(cp_path)
            except Exception:
                pass

        if requalify:
            promoted_updates: dict[str, dict[str, Any]] = {}
            rejected_updates: dict[str, dict[str, Any]] = {}
            for item in purged:
                mid = item["model"]
                prov = item["provider"] or "nexusmind_openai"
                try:
                    if qualify_fn is not None:
                        qres = qualify_fn(mid, prov, buzz_dir=bdir, upstream_base=upstream_base)
                    else:
                        qres = qualify_single_model(
                            mid,
                            prov,
                            buzz_dir=bdir,
                            upstream_base=upstream_base,
                            timeout=timeout,
                            key_override=key_override,
                        )
                except Exception as exc:
                    qres = {"ok": False, "model": mid, "provider": prov, "evalApproved": False, "error": str(exc)[:160]}
                is_approved = bool(isinstance(qres, dict) and qres.get("ok") and qres.get("evalApproved"))
                err_msg = (qres.get("error") if isinstance(qres, dict) else None) or None
                requalified.append(
                    {
                        "model": mid,
                        "provider": prov,
                        "ok": bool(isinstance(qres, dict) and qres.get("ok")),
                        "evalApproved": is_approved,
                        "evalScore": qres.get("evalScore") if isinstance(qres, dict) else None,
                        "error": err_msg,
                    }
                )
                if is_approved:
                    approved_models.append(mid)
                    promoted_updates[mid.lower()] = {
                        "model": mid,
                        "provider": prov,
                        "evalScore": qres.get("evalScore"),
                        "tierScores": qres.get("tierScores"),
                        "policyState": qres.get("policyState") or "auto",
                    }
                else:
                    rejected_models.append({"model": mid, "provider": prov, "error": err_msg or "eval_rejected"})
                    if isinstance(qres, dict):
                        rejected_updates[mid.lower()] = qres

            if rejected_updates and cp_path.exists():
                try:
                    cp = json.loads(cp_path.read_text(encoding="utf-8"))
                    if isinstance(cp, dict) and isinstance(cp.get("models"), list):
                        changed = False
                        for row in cp["models"]:
                            ml = str(row.get("model") or "").strip().lower()
                            if ml in rejected_updates:
                                qres = rejected_updates[ml]
                                row["evalApproved"] = False
                                row["eligibleForAuto"] = False
                                if isinstance(qres.get("online"), bool):
                                    row["online"] = qres["online"]
                                if isinstance(qres.get("toolCallOk"), bool):
                                    row["toolCallOk"] = qres["toolCallOk"]
                                if isinstance(qres.get("evalScore"), (int, float)):
                                    row["evalScore"] = float(qres["evalScore"])
                                    row["qualityScore"] = int(round(float(qres["evalScore"])))
                                if qres.get("error"):
                                    row["error"] = str(qres["error"])[:160]
                                if qres.get("testedAt"):
                                    row["testedAt"] = qres["testedAt"]
                                changed = True
                        if changed:
                            tmp_cp = cp_path.with_suffix(".json.tmp")
                            tmp_cp.write_text(json.dumps(cp, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
                            tmp_cp.replace(cp_path)
                except Exception:
                    pass

            rebuilt_ladders = rebuild_tier_ladders_from_cp(
                buzz_dir=bdir,
                promoted_updates=promoted_updates or None,
            )

    return {
        "ok": True,
        "dry_run": bool(effective_dry_run),
        "total_before": len(q),
        "purged_count": len(purged),
        "kept_count": len(remaining),
        "purged": purged,
        "requalified": requalified,
        "approved_count": len(approved_models),
        "rejected_count": len(rejected_models),
        "rebuilt_tiers": {k: len(v) for k, v in rebuilt_ladders.items()},
    }


def _collect_behavioral_fallback_pool(
    models: list[dict[str, Any]],
    blocked: set[str],
    quarantine_map: dict[str, dict[str, Any]],
    active_q: set[str],
) -> list[dict[str, Any]]:
    """Seleciona candidatos auto em quarentena puramente comportamental para sustentar piso de saúde dos tiers."""
    pool: list[dict[str, Any]] = []
    for r in models:
        mid = str(r.get("model") or "").strip()
        ml = mid.lower()
        if not ml or ml == "gpt-6.1-terra" or ml in blocked or is_garbage_or_non_agent(mid):
            continue
        if ml not in active_q:
            continue
        if r.get("policyState", "auto") != "auto":
            continue
        if r.get("online", True) is False:
            continue
        if not is_behavioral_quarantine(quarantine_map.get(ml)):
            continue
        pool.append(r)
    return pool


def _write_control_plane_if_valid(
    cp_path: Path,
    cp_out: dict[str, Any],
    reason_context: str = "",
) -> tuple[bool, str | None]:
    """Grava model-control-plane.json atomicamente; bloqueia publicação se algum tier automático ficar vazio."""
    tfg = cp_out.get("tierFallbackGroups") if isinstance(cp_out, dict) else None
    empty_tiers = [
        k for k in AUTO_TIER_KEYS
        if not isinstance(tfg, dict) or not isinstance(tfg.get(k), list) or len(tfg.get(k) or []) == 0
    ]
    if empty_tiers:
        reason = (
            f"control_plane_blocked_empty_tiers({reason_context or 'write'}): "
            f"{', '.join(empty_tiers)} vazio(s); arquivo anterior preservado"
        )
        try:
            sys.stderr.write(f"[discover_eval] {reason}\n")
        except Exception:
            pass
        try:
            cp_path.parent.mkdir(parents=True, exist_ok=True)
            guard_log = cp_path.parent / "control-plane-guard.log"
            with guard_log.open("a", encoding="utf-8") as gf:
                gf.write(f"{datetime.now(timezone.utc).isoformat()} {reason}\n")
        except Exception:
            pass
        return False, reason
    tmp_cp = cp_path.with_suffix(".json.tmp")
    tmp_cp.write_text(json.dumps(cp_out, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    tmp_cp.replace(cp_path)
    return True, None


def get_active_quarantined_keys(scratch_dir: Path, now_ts: float | None = None) -> set[str]:
    now = time.time() if now_ts is None else now_ts
    q = load_quarantine(scratch_dir, now)
    return {k for k, v in q.items() if float(v.get("untilTs") or 0) > now}


def demote_and_quarantine_model(
    model_id: str,
    provider_id: str,
    reason: str,
    ttl_sec: float,
    http_status: int | None = None,
    buzz_dir: Path | None = None,
    session_ids: list[str] | None = None,
) -> dict[str, Any]:
    """Coloca o modelo em quarentena persistente, rebaixa nota/status no model-control-plane.json
    e reconstroi imediatamente tierFallbackGroups removendo-o da escada ativa.
    """
    mid = (model_id or "").strip()
    if not mid:
        return {"ok": False, "error": "model_id vazio"}
    ml = mid.lower()
    prov = (provider_id or "nexusmind_openai").strip()
    bdir = buzz_dir or _resolve_buzz_dir()
    scratch = bdir / ".scratch"
    scratch.mkdir(parents=True, exist_ok=True)

    now_ts = time.time()
    now_iso = datetime.now(timezone.utc).isoformat()
    until_ts = now_ts + max(60.0, float(ttl_sec))
    until_iso = datetime.fromtimestamp(until_ts, tz=timezone.utc).isoformat()

    q = load_quarantine(scratch, now_ts)
    prev_q = q.get(ml) if isinstance(q.get(ml), dict) else {}
    strikes = int(prev_q.get("strikes") or 0) + 1
    merged_sids: list[str] = []
    for sid in (prev_q.get("sessionIds") or []) + (session_ids or []):
        s = str(sid or "").strip()
        if s and s not in merged_sids:
            merged_sids.append(s)
    q_entry: dict[str, Any] = {
        "model": mid,
        "provider": prov,
        "reason": str(reason or "")[:180],
        "httpStatus": http_status,
        "strikes": strikes,
        "quarantinedAt": now_iso,
        "quarantinedAtTs": now_ts,
        "until": until_iso,
        "untilTs": until_ts,
        "ttlSec": round(until_ts - now_ts, 1),
    }
    if merged_sids:
        q_entry["sessionIds"] = merged_sids
    q[ml] = q_entry
    save_quarantine(scratch, q)

    # Atualiza model-control-plane.json atomicamente e reconstroi os 5 melhores por tier
    cp_path = scratch / "model-control-plane.json"
    rebuilt_tiers: dict[str, int] = {}
    cp_write_blocked = False
    cp_write_blocked_reason: str | None = None
    if cp_path.exists():
        try:
            cp = json.loads(cp_path.read_text(encoding="utf-8"))
            if isinstance(cp, dict):
                blocked, _vip, _auto_ov, _auto_anth, pol_raw = load_policy(scratch)
                active_q = {k for k, v in q.items() if float(v.get("untilTs") or 0) > now_ts}
                models = list(cp.get("models") or [])
                found = False
                is_hard_dead = http_status in (404, 400)
                for row in models:
                    if str(row.get("model") or "").strip().lower() == ml:
                        found = True
                        row["online"] = False if is_hard_dead else row.get("online", False)
                        row["evalApproved"] = False
                        row["eligibleForAuto"] = False
                        row["quarantined"] = True
                        row["quarantinedUntil"] = until_iso
                        row["quarantineReason"] = str(reason or "")[:160]
                        row["error"] = str(reason or "")[:160]
                        # Rebaixa nota real do modelo
                        old_score = float(row.get("evalScore") or 0.0)
                        new_score = 0.0 if is_hard_dead else round(max(0.0, old_score - 25.0), 1)
                        row["evalScore"] = new_score
                        row["qualityScore"] = int(round(new_score))
                        if isinstance(row.get("tierScores"), dict):
                            for tk in list(row["tierScores"].keys()):
                                row["tierScores"][tk] = new_score
                        break
                if not found:
                    models.append({
                        "model": mid,
                        "provider": prov,
                        "group": prov,
                        "platform": PLATFORM_BY_PROVIDER.get(prov, "openai"),
                        "online": False,
                        "evalApproved": False,
                        "toolCallOk": False,
                        "eligibleForAuto": False,
                        "evalScore": 0.0,
                        "qualityScore": 0,
                        "quarantined": True,
                        "quarantinedUntil": until_iso,
                        "quarantineReason": str(reason or "")[:160],
                        "error": str(reason or "")[:160],
                        "testedAt": now_iso,
                        "testedAtTs": now_ts,
                    })

                approved_all = [
                    r for r in models
                    if r.get("evalApproved")
                    and r.get("online")
                    and str(r.get("model") or "").strip().lower() not in blocked
                    and str(r.get("model") or "").strip().lower() not in active_q
                ]
                auto_pool = [r for r in approved_all if r.get("policyState") == "auto" and str(r.get("model") or "").lower() != "gpt-6.1-terra"]
                vip_pool = [r for r in approved_all if r.get("policyState") == "vip"]
                behav_pool = _collect_behavioral_fallback_pool(models, blocked, q, active_q)
                tier_groups = _build_diverse_tier_ladders(auto_pool, vip_pool, behavioral_fallback_pool=behav_pool)

                # Preserva escadas manuais se configuradas pelo usuario
                manual_ladders = pol_raw.get("manualTierLadders") if isinstance(pol_raw, dict) else None
                if isinstance(manual_ladders, dict):
                    for gkey, entries in manual_ladders.items():
                        if isinstance(entries, list) and entries:
                            tier_groups[gkey] = entries

                cp["models"] = models
                cp["tierFallbackGroups"] = tier_groups
                cp["updatedAt"] = now_iso
                if isinstance(cp.get("summary"), dict):
                    cp["summary"]["approvedCount"] = len(approved_all)
                    cp["summary"]["autoEligibleCount"] = len(auto_pool)
                    cp["summary"]["vipApprovedCount"] = len(vip_pool)
                    cp["summary"]["quarantinedCount"] = len(active_q)
                written, block_reason = _write_control_plane_if_valid(
                    cp_path,
                    cp,
                    reason_context=f"demote:{mid}",
                )
                if written:
                    rebuilt_tiers = {k: len(v) for k, v in tier_groups.items()}
                else:
                    cp_write_blocked = True
                    cp_write_blocked_reason = block_reason
        except Exception:
            pass

    return {
        "ok": True,
        "model": mid,
        "provider": prov,
        "strikes": strikes,
        "until": until_iso,
        "rebuiltTiers": rebuilt_tiers,
        "cpWriteBlocked": cp_write_blocked,
        "cpWriteBlockedReason": cp_write_blocked_reason,
    }


def clear_model_quarantine(model_id: str, buzz_dir: Path | None = None) -> bool:
    ml = (model_id or "").strip().lower()
    if not ml:
        return False
    bdir = buzz_dir or _resolve_buzz_dir()
    scratch = bdir / ".scratch"
    q = load_quarantine(scratch)
    if ml in q:
        q.pop(ml, None)
        save_quarantine(scratch, q)
        return True
    return False


def load_nm_usage(scratch_dir: Path) -> tuple[int, dict[str, dict[str, Any]]]:
    p = scratch_dir / "nm_usage_summary.json"
    if not p.exists():
        return 0, {}
    try:
        data = json.loads(p.read_text(encoding="utf-8"))
        if isinstance(data, dict) and isinstance(data.get("byModel"), dict):
            return int(data.get("sampleSize") or 0), data["byModel"]
    except Exception:
        pass
    return 0, {}


def _parse_ts(val: Any) -> float | None:
    """Converte timestamp ISO-8601, SQLite UTC ('YYYY-MM-DD HH:MM:SS') ou epoch numérico para float."""
    if val is None:
        return None
    if isinstance(val, (int, float)):
        f = float(val)
        return f if f > 0 else None
    s = str(val).strip()
    if not s:
        return None
    try:
        return float(s)
    except ValueError:
        pass
    try:
        if "T" not in s and " " in s and "+" not in s and not s.endswith("Z"):
            dt = datetime.strptime(s[:19], "%Y-%m-%d %H:%M:%S").replace(tzinfo=timezone.utc)
            return dt.timestamp()
        dt = datetime.fromisoformat(s.replace("Z", "+00:00"))
        if dt.tzinfo is None:
            dt = dt.replace(tzinfo=timezone.utc)
        return dt.timestamp()
    except Exception:
        return None


def _is_virtual_tier_model(model_id: str | None) -> bool:
    m = (model_id or "").strip().lower()
    return not m or m.startswith("tier/") or m.startswith("group/")


def _normalize_virtual_alias(model_id: str | None) -> str:
    m = (model_id or "").strip().lower()
    if m in ("tier/diretoria", "tier/vip-leadership", "group/vip-leadership"):
        return "vip-leadership"
    if m.startswith("tier/"):
        return m[5:]
    if m.startswith("group/"):
        return m[6:]
    return m


def resolve_actual_model_from_telemetry(
    scratch_dir: Path,
    requested_model: str | None,
    start_ts: float | None,
    end_ts: float | None,
    pad_sec: float = 120.0,
) -> tuple[str, str] | None:
    """Mapeia (tier virtual + janela temporal) ao actual_model predominante em router-telemetry.jsonl."""
    tpath = scratch_dir / "router-telemetry.jsonl"
    if not tpath.is_file():
        return None
    req_norm = _normalize_virtual_alias(requested_model) if requested_model else ""
    lo = (start_ts - pad_sec) if start_ts is not None else None
    hi = (end_ts + pad_sec) if end_ts is not None else None
    if lo is not None and hi is not None and hi < lo:
        lo, hi = hi, lo

    counts: Counter[tuple[str, str]] = Counter()
    latest_ts: dict[tuple[str, str], float] = {}
    try:
        with tpath.open("r", encoding="utf-8", errors="replace") as f:
            for line in f:
                line = line.strip()
                if not line:
                    continue
                try:
                    row = json.loads(line)
                except Exception:
                    continue
                if not isinstance(row, dict):
                    continue
                actual = str(row.get("actual_model") or "").strip()
                if not actual or _is_virtual_tier_model(actual):
                    continue
                if req_norm:
                    row_req = _normalize_virtual_alias(str(row.get("requested_model") or ""))
                    if row_req != req_norm:
                        continue
                rts = _parse_ts(row.get("ts"))
                if lo is not None and (rts is None or rts < lo):
                    continue
                if hi is not None and (rts is None or rts > hi):
                    continue
                prov = str(row.get("provider") or "nexusmind_openai").strip()
                if prov not in PLATFORM_BY_PROVIDER:
                    prov = "nexusmind_openai"
                pair = (actual, prov)
                counts[pair] += 1
                if rts is not None and rts > latest_ts.get(pair, -1.0):
                    latest_ts[pair] = rts
    except Exception:
        return None
    if not counts:
        return None
    best_pair = max(counts.keys(), key=lambda k: (counts[k], latest_ts.get(k, 0.0)))
    return best_pair


def load_telemetry_stats_24h(
    scratch_dir: Path,
    now_ts: float | None = None,
    window_sec: float = 86400.0,
) -> dict[str, dict[str, Any]]:
    """Agrega métricas reais das últimas 24h por actual_model a partir de router-telemetry.jsonl."""
    tpath = scratch_dir / "router-telemetry.jsonl"
    if not tpath.is_file():
        return {}
    now = time.time() if now_ts is None else float(now_ts)
    cutoff = now - window_sec
    agg: dict[str, dict[str, Any]] = {}
    try:
        with tpath.open("r", encoding="utf-8", errors="replace") as f:
            for line in f:
                line = line.strip()
                if not line:
                    continue
                try:
                    row = json.loads(line)
                except Exception:
                    continue
                if not isinstance(row, dict):
                    continue
                rts = _parse_ts(row.get("ts"))
                if rts is None or rts < cutoff:
                    continue
                actual = str(row.get("actual_model") or "").strip()
                if not actual or _is_virtual_tier_model(actual):
                    continue
                ml = actual.lower()
                rec = agg.setdefault(
                    ml,
                    {
                        "model": actual,
                        "provider": str(row.get("provider") or "nexusmind_openai").strip(),
                        "calls": 0,
                        "ok_calls": 0,
                        "error_calls": 0,
                        "out_tokens_sum": 0,
                        "out_tokens_cnt": 0,
                    },
                )
                rec["calls"] += 1
                status = int(row.get("status") or 0)
                if status == 200 and not row.get("sse_error"):
                    rec["ok_calls"] += 1
                else:
                    rec["error_calls"] += 1
                otok = row.get("output_tokens")
                if isinstance(otok, (int, float)) and otok >= 0:
                    rec["out_tokens_sum"] += int(otok)
                    rec["out_tokens_cnt"] += 1
    except Exception:
        pass
    out: dict[str, dict[str, Any]] = {}
    for ml, rec in agg.items():
        c = rec["calls"]
        out[ml] = {
            "model": rec["model"],
            "provider": rec["provider"],
            "calls": c,
            "ok_calls": rec["ok_calls"],
            "error_calls": rec["error_calls"],
            "error_rate": round(rec["error_calls"] / c, 4) if c > 0 else 0.0,
            "avg_output_tokens": (
                round(rec["out_tokens_sum"] / rec["out_tokens_cnt"], 1)
                if rec["out_tokens_cnt"] > 0
                else None
            ),
        }
    return out


def load_prod_24h(
    scratch_dir: Path | None = None,
    sessions_db: Path | None = None,
) -> dict[str, dict[str, Any]]:
    """Agrega taxa de sucesso de produção (24h) atribuindo sessões em tier/* ao actual_model da telemetria."""
    db = sessions_db if sessions_db is not None else _resolve_sessions_db()
    scratch = scratch_dir if scratch_dir is not None else (_resolve_buzz_dir() / ".scratch")
    stats: dict[str, dict[str, Any]] = {}
    if not db.exists():
        return stats
    try:
        conn = sqlite3.connect(f"file:{db}?mode=ro", uri=True)
        cur = conn.cursor()
        try:
            cur.execute(
                """
                SELECT s.id, s.model_config_json, s.created_at, s.updated_at
                FROM sessions s
                WHERE s.updated_at >= datetime('now', '-24 hours')
                """
            )
            sess_rows = cur.fetchall()
        except sqlite3.OperationalError:
            cur.execute(
                """
                SELECT s.id, s.model_config_json, NULL, NULL
                FROM sessions s
                WHERE s.updated_at >= datetime('now', '-24 hours')
                """
            )
            sess_rows = cur.fetchall()

        sess_to_model: dict[str, str] = {}
        for sid, mjson, created_at, updated_at in sess_rows:
            mname = ""
            if mjson:
                try:
                    mj = json.loads(mjson)
                    mname = str(mj.get("model_name") or mj.get("model") or "").strip()
                except Exception:
                    mname = ""
            if _is_virtual_tier_model(mname):
                resolved = resolve_actual_model_from_telemetry(
                    scratch,
                    mname,
                    _parse_ts(created_at),
                    _parse_ts(updated_at),
                )
                if resolved:
                    mname = resolved[0]
                else:
                    continue
            if mname:
                sess_to_model[sid] = mname
                stats.setdefault(mname, {"turns24h": 0, "errorTurns24h": 0})
        for sid, mname in sess_to_model.items():
            cur.execute(
                "SELECT content_json FROM messages WHERE session_id = ? AND role = 'assistant'",
                (sid,),
            )
            for (cjson,) in cur.fetchall():
                stats[mname]["turns24h"] += 1
                low = (cjson or "").lower()
                if any(k in low for k in ("ran into this error", "http 503", "http 429", "malformed_function_call", "no available accounts")):
                    stats[mname]["errorTurns24h"] += 1
        conn.close()
    except Exception:
        pass
    for st in stats.values():
        t = st["turns24h"]
        st["successRate24hPct"] = round(((t - st["errorTurns24h"]) / t) * 100.0, 1) if t > 0 else None
    return stats


RADAR_LOOP_FLAGS = {"COMANDO_REPETIDO"}


def _find_session_repeated_tool_window(conn: sqlite3.Connection, sid: str) -> tuple[float, float] | None:
    """Encontra o intervalo [inicio, fim] das chamadas repetidas na sessão em messages."""
    try:
        cur = conn.cursor()
        cur.execute(
            "SELECT created_timestamp, content_json FROM messages WHERE session_id = ? AND role = 'assistant' ORDER BY created_timestamp ASC",
            (sid,),
        )
        sig_times: dict[tuple[str, str], list[float]] = {}
        for mts, cjson in cur.fetchall():
            t_val = _parse_ts(mts)
            if t_val is None:
                continue
            for sig in _extract_tool_calls_from_content_json(cjson):
                sig_times.setdefault(sig, []).append(t_val)
        if not sig_times:
            return None
        best_sig = max(sig_times.keys(), key=lambda k: (len(sig_times[k]), max(sig_times[k])))
        times = sig_times[best_sig]
        if len(times) < 2:
            return None
        return min(times), max(times)
    except Exception:
        return None


def _active_quarantined_session_ids(scratch_dir: Path, now_ts: float | None = None) -> set[str]:
    """Retorna session_ids que já colocaram algum modelo em quarentena ativa."""
    now = time.time() if now_ts is None else float(now_ts)
    q = load_quarantine(scratch_dir, now)
    sids: set[str] = set()
    for entry in q.values():
        if float(entry.get("untilTs") or 0) <= now:
            continue
        for sid in entry.get("sessionIds") or []:
            s = str(sid or "").strip()
            if s:
                sids.add(s)
    return sids


def load_radar_stalled_penalties(
    scratch_dir: Path,
    sessions_db: Path | None = None,
    max_age_sec: float = 86400.0,
) -> dict[str, int]:
    """Extrai sessões marcadas com STALLED_THINKING apenas para penalidade leve na nota (nunca quarentena)."""
    radar_path = scratch_dir / "goose-loop-radar.json"
    if not radar_path.is_file():
        return {}
    try:
        if max_age_sec > 0 and (time.time() - radar_path.stat().st_mtime) > max_age_sec:
            return {}
        data = json.loads(radar_path.read_text(encoding="utf-8", errors="replace"))
    except Exception:
        return {}
    stalled_sessions: dict[str, dict[str, Any]] = {}
    for sess in data.get("sessoes") or []:
        if not isinstance(sess, dict):
            continue
        flags = [str(f).strip().upper() for f in (sess.get("flags") or []) if str(f).strip()]
        if "STALLED_THINKING" not in flags:
            continue
        sid = str(sess.get("session_id") or "").strip()
        if not sid:
            continue
        stalled_sessions[sid] = {
            "model": str(sess.get("modelo") or sess.get("model") or "").strip(),
            "start_ts": _parse_ts(sess.get("created_at") or sess.get("inicio")),
            "end_ts": _parse_ts(sess.get("updated_at") or sess.get("fim")),
        }
    if not stalled_sessions:
        return {}
    counts: dict[str, int] = {}
    for info in stalled_sessions.values():
        mid = info["model"]
        if _is_virtual_tier_model(mid):
            resolved = resolve_actual_model_from_telemetry(
                scratch_dir,
                mid,
                info.get("start_ts"),
                info.get("end_ts"),
            )
            if not resolved:
                continue
            mid = resolved[0]
        if mid and not _is_virtual_tier_model(mid):
            ml = mid.lower()
            counts[ml] = counts.get(ml, 0) + 1
    return counts


def load_radar_loop_penalties(
    scratch_dir: Path,
    sessions_db: Path | None = None,
    max_age_sec: float = 86400.0,
) -> dict[str, dict[str, Any]]:
    """Lê ~/.buzz/.scratch/goose-loop-radar.json e mapeia sessões em loop real (COMANDO_REPETIDO com repetição >= 4)
    ao actual_model predominante durante o intervalo do loop via sessions.db + telemetria.
    """
    radar_path = scratch_dir / "goose-loop-radar.json"
    if not radar_path.is_file():
        return {}
    try:
        if max_age_sec > 0 and (time.time() - radar_path.stat().st_mtime) > max_age_sec:
            return {}
        data = json.loads(radar_path.read_text(encoding="utf-8", errors="replace"))
    except Exception:
        return {}

    flagged_sessions: dict[str, dict[str, Any]] = {}
    for sess in data.get("sessoes") or []:
        if not isinstance(sess, dict):
            continue
        raw_flags = sess.get("flags") or []
        flags = [str(f).strip().upper() for f in raw_flags if str(f).strip()]
        severe_flags = [f for f in flags if f in RADAR_LOOP_FLAGS]
        sev = str(sess.get("severidade") or "").strip().lower()
        raw_max_rep = sess.get("max_repeticao_recente")
        max_rep = int(raw_max_rep) if raw_max_rep is not None else None
        # Só loop real conta: COMANDO_REPETIDO com max_repeticao_recente >= 4
        # (ou severidade critica quando max_repeticao_recente não está presente no payload).
        qualifies = bool(severe_flags) and (
            (max_rep is not None and max_rep >= 4)
            or (max_rep is None and sev == "critica")
        )
        if not qualifies:
            continue
        sid = str(sess.get("session_id") or "").strip()
        if not sid:
            continue
        loop_start = _parse_ts(sess.get("loop_inicio") or sess.get("loop_start"))
        loop_end = _parse_ts(sess.get("loop_fim") or sess.get("loop_end"))
        flagged_sessions[sid] = {
            "session_id": sid,
            "agente": str(sess.get("agente") or ""),
            "flags": severe_flags,
            "shells": int(sess.get("shells") or 0),
            "model": str(sess.get("modelo") or sess.get("model") or "").strip(),
            "provider": str(sess.get("provider") or "").strip(),
            "start_ts": _parse_ts(sess.get("created_at") or sess.get("inicio")),
            "end_ts": _parse_ts(sess.get("updated_at") or sess.get("fim")),
            "loop_start_ts": loop_start,
            "loop_end_ts": loop_end,
        }

    if not flagged_sessions:
        return {}

    need_db_sids = [
        sid for sid, info in flagged_sessions.items()
        if _is_virtual_tier_model(info["model"]) or info["start_ts"] is None or info["loop_start_ts"] is None
    ]
    db = sessions_db if sessions_db is not None else _resolve_sessions_db()
    if need_db_sids and db.exists():
        try:
            conn = sqlite3.connect(f"file:{db}?mode=ro", uri=True)
            cur = conn.cursor()
            placeholders = ",".join("?" for _ in need_db_sids)
            try:
                cur.execute(
                    f"SELECT id, model_config_json, provider_name, created_at, updated_at FROM sessions WHERE id IN ({placeholders})",
                    need_db_sids,
                )
                rows = cur.fetchall()
            except sqlite3.OperationalError:
                cur.execute(
                    f"SELECT id, model_config_json, provider_name, NULL, NULL FROM sessions WHERE id IN ({placeholders})",
                    need_db_sids,
                )
                rows = cur.fetchall()
            for sid, mjson, prov_name, created_at, updated_at in rows:
                if sid not in flagged_sessions:
                    continue
                mname = ""
                if mjson:
                    try:
                        mj = json.loads(mjson)
                        mname = str(mj.get("model_name") or mj.get("model") or "").strip()
                    except Exception:
                        pass
                if mname and not flagged_sessions[sid]["model"]:
                    flagged_sessions[sid]["model"] = mname
                if prov_name and not flagged_sessions[sid]["provider"]:
                    flagged_sessions[sid]["provider"] = str(prov_name).strip()
                if flagged_sessions[sid]["start_ts"] is None:
                    flagged_sessions[sid]["start_ts"] = _parse_ts(created_at)
                if flagged_sessions[sid]["end_ts"] is None:
                    flagged_sessions[sid]["end_ts"] = _parse_ts(updated_at)
                if flagged_sessions[sid]["loop_start_ts"] is None:
                    loop_win = _find_session_repeated_tool_window(conn, sid)
                    if loop_win is not None:
                        flagged_sessions[sid]["loop_start_ts"], flagged_sessions[sid]["loop_end_ts"] = loop_win
            conn.close()
        except Exception:
            pass

    by_model: dict[str, dict[str, Any]] = {}
    for sid, info in flagged_sessions.items():
        mid = info["model"]
        prov = info["provider"]
        if _is_virtual_tier_model(mid):
            win_start = info.get("loop_start_ts") if info.get("loop_start_ts") is not None else info.get("start_ts")
            win_end = info.get("loop_end_ts") if info.get("loop_end_ts") is not None else info.get("end_ts")
            pad = 30.0 if info.get("loop_start_ts") is not None else 120.0
            resolved = resolve_actual_model_from_telemetry(
                scratch_dir,
                mid,
                win_start,
                win_end,
                pad_sec=pad,
            )
            if not resolved:
                continue
            mid, prov = resolved
        if not mid or _is_virtual_tier_model(mid):
            continue
        ml = mid.lower()
        prov = prov or "nexusmind_openai"
        if prov not in PLATFORM_BY_PROVIDER:
            prov = "nexusmind_openai"
        rec = by_model.setdefault(
            ml,
            {
                "model": mid,
                "provider": prov,
                "loops": 0,
                "flags": [],
                "sessions": [],
                "maxShells": 0,
                "agents": [],
            },
        )
        rec["loops"] += 1
        rec["sessions"].append(sid)
        rec["maxShells"] = max(rec["maxShells"], info["shells"])
        if info["agente"] and info["agente"] not in rec["agents"]:
            rec["agents"].append(info["agente"])
        for f in info["flags"]:
            if f not in rec["flags"]:
                rec["flags"].append(f)

    for rec in by_model.values():
        flags_str = ",".join(rec["flags"][:3])
        ag_str = ",".join(rec["agents"][:2]) or "agente"
        rec["reason"] = (
            f"radar_loop({flags_str}) em {ag_str} "
            f"({rec['loops']} sessao(oes), max {rec['maxShells']} shells)"
        )[:160]
    return by_model


BEHAVIORAL_LOOP_MESSAGES_SQL = (
    "SELECT created_timestamp, content_json "
    "FROM messages "
    "WHERE session_id = ? AND role = 'assistant' AND created_timestamp >= ? "
    "ORDER BY created_timestamp ASC"
)


def _normalize_tool_args(args: Any) -> str:
    if isinstance(args, str):
        try:
            parsed = json.loads(args)
        except Exception:
            return args.strip()
    else:
        parsed = args
    try:
        return json.dumps(parsed, sort_keys=True, ensure_ascii=False, separators=(",", ":"))
    except Exception:
        return str(parsed)


def _extract_tool_calls_from_content_json(content_json: str) -> list[tuple[str, str]]:
    """Extrai pares (tool_name, normalized_args) de messages.content_json do Goose/OpenAI/Anthropic."""
    if not content_json:
        return []
    try:
        parsed = json.loads(content_json)
    except Exception:
        return []
    items = parsed if isinstance(parsed, list) else ([parsed] if isinstance(parsed, dict) else [])
    out: list[tuple[str, str]] = []
    for block in items:
        if not isinstance(block, dict):
            continue
        btype = str(block.get("type") or "").strip()
        if btype == "toolRequest":
            tc = block.get("toolCall")
            if isinstance(tc, dict):
                val = tc.get("value") if isinstance(tc.get("value"), dict) else tc
                name = str(val.get("name") or "").strip()
                if name:
                    out.append((name, _normalize_tool_args(val.get("arguments"))))
        elif btype == "tool_use":
            name = str(block.get("name") or "").strip()
            if name:
                out.append((name, _normalize_tool_args(block.get("input"))))
        elif isinstance(block.get("tool_calls"), list):
            for tc in block["tool_calls"]:
                if not isinstance(tc, dict):
                    continue
                fn = tc.get("function") if isinstance(tc.get("function"), dict) else {}
                name = str(fn.get("name") or tc.get("name") or "").strip()
                if name:
                    out.append((name, _normalize_tool_args(fn.get("arguments"))))
    return out


def detect_behavioral_loops(
    sessions_db: Path,
    scratch_dir: Path,
    window_sec: float = 600.0,
    min_repeats: int = 25,
    now_ts: float | None = None,
) -> list[dict[str, Any]]:
    """Detecta sessões recentes (últimos window_sec) com >= min_repeats chamadas idênticas de tool."""
    if not sessions_db.exists():
        return []
    now = time.time() if now_ts is None else float(now_ts)
    cutoff_ts = int(now - window_sec)
    cutoff_sqlite = datetime.fromtimestamp(cutoff_ts, tz=timezone.utc).strftime("%Y-%m-%d %H:%M:%S")
    detections: list[dict[str, Any]] = []
    try:
        conn = sqlite3.connect(f"file:{sessions_db}?mode=ro", uri=True)
        cur = conn.cursor()
        cur.execute(
            "SELECT id, model_config_json, provider_name, created_at, updated_at FROM sessions WHERE updated_at >= ?",
            (cutoff_sqlite,),
        )
        active_sessions = cur.fetchall()
        for sid, mjson, prov_name, created_at, updated_at in active_sessions:
            cur.execute(BEHAVIORAL_LOOP_MESSAGES_SQL, (sid, cutoff_ts))
            sig_counts: Counter[tuple[str, str]] = Counter()
            sig_timestamps: dict[tuple[str, str], list[float]] = {}
            min_msg_ts: float | None = None
            max_msg_ts: float | None = None
            for mts, cjson in cur.fetchall():
                t_val = _parse_ts(mts)
                if t_val is not None:
                    if min_msg_ts is None or t_val < min_msg_ts:
                        min_msg_ts = t_val
                    if max_msg_ts is None or t_val > max_msg_ts:
                        max_msg_ts = t_val
                for sig in _extract_tool_calls_from_content_json(cjson):
                    sig_counts[sig] += 1
                    if t_val is not None:
                        sig_timestamps.setdefault(sig, []).append(t_val)
            if not sig_counts:
                continue
            top_sig, top_count = sig_counts.most_common(1)[0]
            top_tool, top_args = top_sig
            if top_count < min_repeats:
                continue
            mname = ""
            if mjson:
                try:
                    mj = json.loads(mjson)
                    mname = str(mj.get("model_name") or mj.get("model") or "").strip()
                except Exception:
                    mname = ""
            prov = str(prov_name or "").strip()
            if _is_virtual_tier_model(mname):
                top_times = sig_timestamps.get(top_sig) or []
                if top_times:
                    s_start = min(top_times)
                    s_end = max(top_times)
                    pad = 30.0
                else:
                    s_start = min_msg_ts if min_msg_ts is not None else _parse_ts(created_at)
                    s_end = max_msg_ts if max_msg_ts is not None else _parse_ts(updated_at)
                    pad = 120.0
                resolved = resolve_actual_model_from_telemetry(
                    scratch_dir,
                    mname,
                    s_start,
                    s_end,
                    pad_sec=pad,
                )
                if not resolved:
                    continue
                mname, prov = resolved
            if not mname or _is_virtual_tier_model(mname):
                continue
            if prov not in PLATFORM_BY_PROVIDER:
                prov = "nexusmind_openai"
            short_args = (top_args[:42] + "...") if len(top_args) > 45 else top_args
            short_sig = f"{top_tool}({short_args})"
            reason = f"loop_comportamental: {short_sig} x{top_count}"[:160]
            detections.append(
                {
                    "model": mname,
                    "provider": prov,
                    "session_id": sid,
                    "count": top_count,
                    "signature": short_sig,
                    "reason": reason,
                }
            )
        conn.close()
    except Exception:
        pass
    return detections


def reconcile_behavioral_loop_quarantines(
    buzz_dir: Path | None = None,
    sessions_db: Path | None = None,
    window_sec: float = 600.0,
    min_repeats: int = 25,
    ttl_sec: float = 21600.0,
    now_ts: float | None = None,
) -> dict[str, Any]:
    """Quarentena imediatamente modelos pegos em loop comportamental (tool idêntica repetida >= min_repeats).
    Garante que uma sessão nunca coloca mais de 1 modelo em quarentena.
    """
    bdir = buzz_dir or _resolve_buzz_dir()
    scratch = bdir / ".scratch"
    db = sessions_db if sessions_db is not None else _resolve_sessions_db()
    detections = detect_behavioral_loops(
        db,
        scratch,
        window_sec=window_sec,
        min_repeats=min_repeats,
        now_ts=now_ts,
    )
    if not detections:
        return {"checked": 0, "quarantined": []}
    active_q = get_active_quarantined_keys(scratch, now_ts)
    used_sids = _active_quarantined_session_ids(scratch, now_ts)
    newly_quarantined: list[dict[str, Any]] = []
    seen_models: set[str] = set()
    for det in detections:
        ml = det["model"].lower()
        sid = str(det.get("session_id") or "").strip()
        if sid and sid in used_sids:
            continue
        if ml in active_q or ml in seen_models:
            continue
        seen_models.add(ml)
        res = demote_and_quarantine_model(
            model_id=det["model"],
            provider_id=det["provider"],
            reason=det["reason"],
            ttl_sec=ttl_sec,
            buzz_dir=bdir,
            session_ids=[sid] if sid else None,
        )
        if res.get("ok"):
            if sid:
                used_sids.add(sid)
            newly_quarantined.append(
                {
                    "model": det["model"],
                    "provider": det["provider"],
                    "reason": det["reason"],
                    "count": det["count"],
                    "until": res.get("until"),
                }
            )
    return {"checked": len(detections), "quarantined": newly_quarantined}


def reconcile_radar_loop_quarantines(
    buzz_dir: Path | None = None,
    sessions_db: Path | None = None,
    ttl_sec: float = 21600.0,
) -> dict[str, Any]:
    """Quarentena e rebaixa automaticamente modelos flagrados em loop real pelo Goose Loop Radar.
    Garante que uma sessão nunca coloca mais de 1 modelo em quarentena.
    """
    bdir = buzz_dir or _resolve_buzz_dir()
    scratch = bdir / ".scratch"
    penalties = load_radar_loop_penalties(scratch, sessions_db=sessions_db)
    if not penalties:
        return {"checked": 0, "quarantined": []}
    active_q = get_active_quarantined_keys(scratch)
    used_sids = _active_quarantined_session_ids(scratch)
    newly_quarantined: list[dict[str, Any]] = []
    for ml, info in penalties.items():
        if ml in active_q:
            continue
        fresh_sids = [s for s in (info.get("sessions") or []) if s and s not in used_sids]
        if not fresh_sids:
            continue
        res = demote_and_quarantine_model(
            model_id=info["model"],
            provider_id=info["provider"],
            reason=info["reason"],
            ttl_sec=ttl_sec,
            buzz_dir=bdir,
            session_ids=fresh_sids,
        )
        if res.get("ok"):
            used_sids.update(fresh_sids)
            newly_quarantined.append({
                "model": info["model"],
                "provider": info["provider"],
                "reason": info["reason"],
                "until": res.get("until"),
            })
    return {"checked": len(penalties), "quarantined": newly_quarantined}


def discover_models_from_4_apis(
    api_keys: dict[str, str],
    upstream_base: str = UPSTREAM_BASE,
    group_platforms: dict[str, str] | None = None,
    skip_groups: dict[str, dict[str, Any]] | None = None,
    before_group_request: Callable[[str], None] | None = None,
    on_group_rate_limit: Callable[[str, float | None, str], dict[str, Any]] | None = None,
) -> tuple[dict[str, dict[str, Any]], dict[str, dict[str, Any]]]:
    """Consulta GET /v1/models em paralelo nos grupos dinâmicos ativos e retorna (catalog_by_model, api_summary)."""
    ctx_ssl = _ssl_context() if upstream_base.startswith("https://") else None
    catalog: dict[str, dict[str, Any]] = {}
    api_summary: dict[str, dict[str, Any]] = {}
    platforms = dict(PLATFORM_BY_PROVIDER)
    if group_platforms:
        platforms.update(group_platforms)
    skipped_map = skip_groups or {}

    active_keys: dict[str, str] = {}
    for gid, key in api_keys.items():
        platform = platforms.get(gid, gid.removeprefix("nexusmind_") or "openai")
        if gid in skipped_map:
            defer_info = skipped_map[gid]
            api_summary[gid] = {
                "provider": gid,
                "platform": platform,
                "online": False,
                "rawCount": 0,
                "error": "rate_limited_deferred",
                "rateLimited": True,
                "deferred": True,
                "adiado_ate": defer_info.get("adiado_ate"),
                "adiadoAteTs": defer_info.get("adiadoAteTs"),
                "rateLimitReason": defer_info.get("reason") or "HTTP 429",
            }
            continue
        if isinstance(key, str) and key.strip():
            active_keys[gid] = key.strip()
        else:
            api_summary[gid] = {
                "provider": gid,
                "platform": platform,
                "online": False,
                "rawCount": 0,
                "error": "missing_api_key",
            }

    def _fetch_group(gid: str, key: str) -> tuple[str, list[dict[str, Any]], str | None, str | None, dict[str, Any] | None]:
        if before_group_request is not None:
            before_group_request(gid)
        req = urllib.request.Request(
            f"{upstream_base.rstrip('/')}/v1/models",
            headers={"Authorization": f"Bearer {key}", "User-Agent": "NexusMindDiscovery/2.0"},
            method="GET",
        )
        try:
            with urllib.request.urlopen(req, timeout=15, context=ctx_ssl) as resp:
                body = json.loads(resp.read().decode("utf-8"))
                items = body.get("data") if isinstance(body, dict) else []
                return gid, items if isinstance(items, list) else [], None, None, None
        except urllib.error.HTTPError as err:
            err_txt = ""
            try:
                err_txt = err.read().decode("utf-8", errors="replace")[:120]
            except Exception:
                pass
            err_msg = f"HTTP {err.code}: {err_txt}".strip(": ")
            if err.code == 429:
                retry_after = _parse_retry_after_seconds(err)
                defer_meta: dict[str, Any] = {"httpStatus": 429, "rateLimited": True, "rateLimitReason": err_msg}
                if on_group_rate_limit is not None:
                    rec = on_group_rate_limit(gid, retry_after, err_msg)
                    if isinstance(rec, dict):
                        defer_meta["adiado_ate"] = rec.get("adiado_ate")
                        defer_meta["adiadoAteTs"] = rec.get("adiadoAteTs")
                return gid, [], err_msg[:140], None, defer_meta
            return gid, [], err_msg[:140], None, {"httpStatus": int(err.code)}
        except Exception as exc:
            if _is_tls_error(exc):
                return gid, [], "tls", str(exc)[:200], None
            return gid, [], str(exc)[:140], None, None

    with concurrent.futures.ThreadPoolExecutor(max_workers=max(4, len(active_keys) or 1)) as pool:
        futs = [pool.submit(_fetch_group, gid, key) for gid, key in active_keys.items()]
        for fut in concurrent.futures.as_completed(futs):
            gid, items, err, err_detail, extra_meta = fut.result()
            platform = platforms.get(gid, gid.removeprefix("nexusmind_") or "openai")
            summary_entry: dict[str, Any] = {
                "provider": gid,
                "platform": platform,
                "online": err is None,
                "rawCount": len(items),
                "error": err,
            }
            if err_detail:
                summary_entry["errorDetail"] = err_detail
            if extra_meta:
                summary_entry.update(extra_meta)
            api_summary[gid] = summary_entry
            for item in items:
                mid = str(item.get("id") or "").strip()
                if not mid:
                    continue
                if mid not in catalog:
                    catalog[mid] = {
                        "model": mid,
                        "provider": gid,
                        "providers": [gid],
                        "owned_by": item.get("owned_by"),
                        "context_window": item.get("context_window") or item.get("max_context_length"),
                        "max_tokens": item.get("max_tokens") or item.get("max_output_tokens"),
                        "pricing": item.get("pricing"),
                        "created": item.get("created"),
                    }
                else:
                    if gid not in catalog[mid]["providers"]:
                        catalog[mid]["providers"].append(gid)

    # Atribuição determinística do provedor canônico pela plataforma do registro (sem lista fixa)
    for mid, meta in catalog.items():
        provs = meta["providers"]
        serving = [
            {
                "provider_id": p,
                "name": p,
                "platform": platforms.get(p, p.removeprefix("nexusmind_") or "openai"),
            }
            for p in provs
        ]

        def _disambig_key(g: dict[str, Any]) -> tuple[int, int, str]:
            plat = _group_registry.normalize_platform_name(g.get("platform"), provider_id=str(g["provider_id"]))
            native_rank = 0 if _group_registry.is_native_platform_for_model(g, mid, serving) else 1
            bridge_rank = 1 if plat in _group_registry.BRIDGE_PLATFORMS else 0
            return (native_rank, bridge_rank, str(g["provider_id"]))

        serving.sort(key=_disambig_key)
        meta["provider"] = str(serving[0]["provider_id"])
    return catalog, api_summary


def probe_tool_calling(
    model_id: str,
    provider_id: str,
    api_key: str,
    upstream_base: str = UPSTREAM_BASE,
    timeout: float = 12.0,
    before_request: Callable[[], None] | None = None,
) -> dict[str, Any]:
    """Sonda rápida e real de Tool-Calling + Schema JSON (1 chamada por modelo)."""
    is_anth = provider_id == "nexusmind_anthropic"
    url = f"{upstream_base.rstrip('/')}{'/v1/messages' if is_anth else '/v1/chat/completions'}"
    headers = {"Content-Type": "application/json", "User-Agent": "NexusMindDiscoveryEval/2.0"}
    prompt = "Chame exclusivamente a ferramenta check_service_health com service='orgfy' e check_mode='quick'."

    if is_anth:
        headers.update({
            "x-api-key": api_key,
            "Authorization": f"Bearer {api_key}",
            "anthropic-version": "2023-06-01",
        })
        body: dict[str, Any] = {
            "model": model_id,
            "max_tokens": 200,
            "tools": [
                {
                    "name": "check_service_health",
                    "description": "Verifica a saúde operacional de um serviço",
                    "input_schema": {
                        "type": "object",
                        "properties": {
                            "service": {"type": "string"},
                            "check_mode": {"type": "string", "enum": ["quick", "deep"]},
                        },
                        "required": ["service", "check_mode"],
                    },
                }
            ],
            "messages": [{"role": "user", "content": prompt}],
        }
    else:
        headers["Authorization"] = f"Bearer {api_key}"
        body = {
            "model": model_id,
            "max_tokens": 200,
            "tools": [
                {
                    "type": "function",
                    "function": {
                        "name": "check_service_health",
                        "description": "Verifica a saúde operacional de um serviço",
                        "parameters": {
                            "type": "object",
                            "properties": {
                                "service": {"type": "string"},
                                "check_mode": {"type": "string", "enum": ["quick", "deep"]},
                            },
                            "required": ["service", "check_mode"],
                        },
                    },
                }
            ],
            "tool_choice": "auto",
            "messages": [{"role": "user", "content": prompt}],
        }

    ctx_ssl = _ssl_context() if url.startswith("https://") else None
    if before_request is not None:
        before_request()
    t0 = time.time()
    try:
        req = urllib.request.Request(url, data=json.dumps(body).encode("utf-8"), headers=headers, method="POST")
        with urllib.request.urlopen(req, timeout=timeout, context=ctx_ssl) as resp:
            raw = json.loads(resp.read().decode("utf-8"))
            ms = int((time.time() - t0) * 1000)
            called_args: list[dict[str, Any]] = []
            if is_anth:
                for b in raw.get("content") or []:
                    if isinstance(b, dict) and b.get("type") == "tool_use" and b.get("name") == "check_service_health":
                        if isinstance(b.get("input"), dict):
                            called_args.append(b["input"])
            else:
                msg = (raw.get("choices") or [{}])[0].get("message") or {}
                for tc in msg.get("tool_calls") or []:
                    fn = tc.get("function") or {}
                    if fn.get("name") == "check_service_health":
                        a_raw = fn.get("arguments")
                        try:
                            parsed_a = json.loads(a_raw) if isinstance(a_raw, str) else a_raw
                        except Exception:
                            parsed_a = {}
                        if isinstance(parsed_a, dict):
                            called_args.append(parsed_a)

            tool_ok = len(called_args) > 0
            schema_ok = any(
                str(a.get("service") or "").strip().lower() == "orgfy"
                and str(a.get("check_mode") or "").strip().lower() in ("quick", "deep")
                for a in called_args
            )
            return {
                "online": True,
                "toolCallOk": tool_ok and schema_ok,
                "toolCallRate": 1.0 if tool_ok else 0.0,
                "schemaFidelity": 1.0 if schema_ok else 0.0,
                "latencyMs": ms,
                "error": None if (tool_ok and schema_ok) else ("no_tool_call" if not tool_ok else "invalid_schema"),
            }
    except urllib.error.HTTPError as err:
        err_txt = ""
        try:
            err_txt = err.read().decode("utf-8", errors="replace")[:120]
        except Exception:
            pass
        return {
            "online": False,
            "toolCallOk": False,
            "toolCallRate": 0.0,
            "schemaFidelity": 0.0,
            "latencyMs": int((time.time() - t0) * 1000),
            "httpStatus": int(err.code),
            "retryAfterSec": _parse_retry_after_seconds(err),
            "error": f"HTTP {err.code}: {err_txt}".strip(": "),
        }
    except Exception as exc:
        is_tls = _is_tls_error(exc)
        res: dict[str, Any] = {
            "online": False,
            "toolCallOk": False,
            "toolCallRate": 0.0,
            "schemaFidelity": 0.0,
            "latencyMs": int((time.time() - t0) * 1000),
            "error": "tls" if is_tls else str(exc)[:120],
        }
        if is_tls:
            res["errorDetail"] = str(exc)[:180]
        return res


def probe_agentic_multistep(
    model_id: str,
    provider_id: str,
    api_key: str,
    upstream_base: str = UPSTREAM_BASE,
    timeout: float = 12.0,
    before_request: Callable[[], None] | None = None,
) -> dict[str, Any]:
    """Sonda agêntica curta de 3 passos (2 tools encadeadas + resposta final em texto, timeout <= 12s/chamada)."""
    is_anth = provider_id == "nexusmind_anthropic"
    url = f"{upstream_base.rstrip('/')}{'/v1/messages' if is_anth else '/v1/chat/completions'}"
    call_timeout = min(float(timeout), 12.0)
    headers = {"Content-Type": "application/json", "User-Agent": "NexusMindDiscoveryEval/2.0"}
    if is_anth:
        headers.update({
            "x-api-key": api_key,
            "Authorization": f"Bearer {api_key}",
            "anthropic-version": "2023-06-01",
        })
        tools_spec: list[dict[str, Any]] = [
            {
                "name": "get_ticket_info",
                "description": "Consulta dados de um ticket e devolve o campo code",
                "input_schema": {
                    "type": "object",
                    "properties": {"ticket_id": {"type": "string"}},
                    "required": ["ticket_id"],
                },
            },
            {
                "name": "confirm_ticket_update",
                "description": "Confirma a atualização de um ticket usando o code retornado por get_ticket_info",
                "input_schema": {
                    "type": "object",
                    "properties": {
                        "ticket_id": {"type": "string"},
                        "code": {"type": "string"},
                    },
                    "required": ["ticket_id", "code"],
                },
            },
        ]
    else:
        headers["Authorization"] = f"Bearer {api_key}"
        tools_spec = [
            {
                "type": "function",
                "function": {
                    "name": "get_ticket_info",
                    "description": "Consulta dados de um ticket e devolve o campo code",
                    "parameters": {
                        "type": "object",
                        "properties": {"ticket_id": {"type": "string"}},
                        "required": ["ticket_id"],
                    },
                },
            },
            {
                "type": "function",
                "function": {
                    "name": "confirm_ticket_update",
                    "description": "Confirma a atualização de um ticket usando o code retornado por get_ticket_info",
                    "parameters": {
                        "type": "object",
                        "properties": {
                            "ticket_id": {"type": "string"},
                            "code": {"type": "string"},
                        },
                        "required": ["ticket_id", "code"],
                    },
                },
            },
        ]

    prompt = (
        "Execute em 3 passos: (1) chame get_ticket_info com ticket_id='TK-42'; "
        "(2) use o campo 'code' retornado para chamar confirm_ticket_update com ticket_id='TK-42'; "
        "(3) após a confirmação, responda em texto curto concluindo."
    )
    messages: list[dict[str, Any]] = [{"role": "user", "content": prompt}]
    ctx_ssl = _ssl_context() if url.startswith("https://") else None
    t_start = time.time()

    def _post_turn(msgs: list[dict[str, Any]]) -> tuple[dict[str, Any] | None, str | None, int | None, float | None]:
        body: dict[str, Any] = {
            "model": model_id,
            "max_tokens": 220,
            "tools": tools_spec,
            "messages": msgs,
        }
        if not is_anth:
            body["tool_choice"] = "auto"
        if before_request is not None:
            before_request()
        try:
            req = urllib.request.Request(url, data=json.dumps(body).encode("utf-8"), headers=headers, method="POST")
            with urllib.request.urlopen(req, timeout=call_timeout, context=ctx_ssl) as resp:
                return json.loads(resp.read().decode("utf-8")), None, None, None
        except urllib.error.HTTPError as err:
            err_txt = ""
            try:
                err_txt = err.read().decode("utf-8", errors="replace")[:100]
            except Exception:
                pass
            return None, f"HTTP {err.code}: {err_txt}".strip(": "), int(err.code), _parse_retry_after_seconds(err)
        except Exception as exc:
            if _is_tls_error(exc):
                return None, "tls", None, None
            return None, str(exc)[:100], None, None

    def _parse_response(raw: dict[str, Any]) -> tuple[list[tuple[str, str, dict[str, Any]]], str]:
        calls: list[tuple[str, str, dict[str, Any]]] = []
        text_parts: list[str] = []
        if is_anth:
            for b in raw.get("content") or []:
                if not isinstance(b, dict):
                    continue
                if b.get("type") == "tool_use":
                    cid = str(b.get("id") or f"call_{len(calls)}")
                    cname = str(b.get("name") or "").strip()
                    cargs = b.get("input") if isinstance(b.get("input"), dict) else {}
                    calls.append((cid, cname, cargs))
                elif b.get("type") == "text" and b.get("text"):
                    text_parts.append(str(b["text"]))
        else:
            msg = (raw.get("choices") or [{}])[0].get("message") or {}
            if isinstance(msg.get("content"), str) and msg["content"].strip():
                text_parts.append(msg["content"].strip())
            for tc in msg.get("tool_calls") or []:
                if not isinstance(tc, dict):
                    continue
                cid = str(tc.get("id") or f"call_{len(calls)}")
                fn = tc.get("function") or {}
                cname = str(fn.get("name") or "").strip()
                a_raw = fn.get("arguments")
                try:
                    cargs = json.loads(a_raw) if isinstance(a_raw, str) else (a_raw if isinstance(a_raw, dict) else {})
                except Exception:
                    cargs = {}
                calls.append((cid, cname, cargs))
        return calls, " ".join(text_parts).strip()

    raw1, err1, status1, retry1 = _post_turn(messages)
    if err1 or not isinstance(raw1, dict):
        out1: dict[str, Any] = {"ok": False, "stepsCompleted": 0, "latencyMs": int((time.time() - t_start) * 1000), "error": err1 or "empty_step1"}
        if status1 is not None:
            out1["httpStatus"] = status1
            out1["retryAfterSec"] = retry1
        return out1
    calls1, _txt1 = _parse_response(raw1)
    step1_call = next((c for c in calls1 if c[1] == "get_ticket_info"), None)
    if not step1_call:
        return {"ok": False, "stepsCompleted": 0, "latencyMs": int((time.time() - t_start) * 1000), "error": "step1_missing_get_ticket_info"}
    cid1, cname1, cargs1 = step1_call
    tool1_result = json.dumps({"ticket_id": "TK-42", "owner": "equipe-infra", "status": "fixed", "code": "OK-991"})
    if is_anth:
        messages.append({"role": "assistant", "content": raw1.get("content") or []})
        messages.append({"role": "user", "content": [{"type": "tool_result", "tool_use_id": cid1, "content": tool1_result}]})
    else:
        messages.append({
            "role": "assistant",
            "content": None,
            "tool_calls": [{"id": cid1, "type": "function", "function": {"name": cname1, "arguments": json.dumps(cargs1)}}],
        })
        messages.append({"role": "tool", "tool_call_id": cid1, "content": tool1_result})

    raw2, err2, status2, retry2 = _post_turn(messages)
    if err2 or not isinstance(raw2, dict):
        out2: dict[str, Any] = {"ok": False, "stepsCompleted": 1, "latencyMs": int((time.time() - t_start) * 1000), "error": err2 or "empty_step2"}
        if status2 is not None:
            out2["httpStatus"] = status2
            out2["retryAfterSec"] = retry2
        return out2
    calls2, _txt2 = _parse_response(raw2)
    if any(c[1] == "get_ticket_info" for c in calls2):
        return {"ok": False, "stepsCompleted": 1, "latencyMs": int((time.time() - t_start) * 1000), "error": "repeated_step1_tool"}
    step2_call = next(
        (
            c for c in calls2
            if c[1] == "confirm_ticket_update"
            and str(c[2].get("code") or "").strip() == "OK-991"
        ),
        None,
    )
    if not step2_call:
        return {"ok": False, "stepsCompleted": 1, "latencyMs": int((time.time() - t_start) * 1000), "error": "step2_missing_confirm_ticket_update"}
    cid2, cname2, cargs2 = step2_call
    tool2_result = json.dumps({"confirmed": True, "ticket_id": "TK-42", "code": "OK-991"})
    if is_anth:
        messages.append({"role": "assistant", "content": raw2.get("content") or []})
        messages.append({"role": "user", "content": [{"type": "tool_result", "tool_use_id": cid2, "content": tool2_result}]})
    else:
        messages.append({
            "role": "assistant",
            "content": None,
            "tool_calls": [{"id": cid2, "type": "function", "function": {"name": cname2, "arguments": json.dumps(cargs2)}}],
        })
        messages.append({"role": "tool", "tool_call_id": cid2, "content": tool2_result})

    raw3, err3, status3, retry3 = _post_turn(messages)
    if err3 or not isinstance(raw3, dict):
        out3: dict[str, Any] = {"ok": False, "stepsCompleted": 2, "latencyMs": int((time.time() - t_start) * 1000), "error": err3 or "empty_step3"}
        if status3 is not None:
            out3["httpStatus"] = status3
            out3["retryAfterSec"] = retry3
        return out3
    calls3, txt3 = _parse_response(raw3)
    if calls3:
        return {"ok": False, "stepsCompleted": 2, "latencyMs": int((time.time() - t_start) * 1000), "error": "step3_did_not_finish_tool_loop"}
    if not txt3:
        return {"ok": False, "stepsCompleted": 2, "latencyMs": int((time.time() - t_start) * 1000), "error": "step3_empty_text"}
    return {
        "ok": True,
        "stepsCompleted": 3,
        "latencyMs": int((time.time() - t_start) * 1000),
        "error": None,
    }


_SMALL_SIZE_WORD_RE = re.compile(r"(?:^|[-_/.:])(xs|small|tiny|mini|nano)(?:$|[-_/.:])")
_SMALL_ENB_RE = re.compile(r"(?:^|[-_/.:])e\d+b(?:$|[-_/.:])")
_SMALL_PARAM_B_RE = re.compile(r"(?:^|[-_/.:])(\d+(?:\.\d+)?)b(?:$|[-_/.:])")


def _has_small_size_suffix(model_id: str) -> bool:
    m = (model_id or "").strip().lower()
    if not m:
        return False
    if _SMALL_SIZE_WORD_RE.search(m) or _SMALL_ENB_RE.search(m):
        return True
    for match in _SMALL_PARAM_B_RE.finditer(m):
        try:
            if float(match.group(1)) <= 8.0:
                return True
        except ValueError:
            pass
    return False


def _collect_recent_loop_counts(scratch_dir: Path, now_ts: float | None = None) -> dict[str, int]:
    """Conta ocorrências de loop por modelo nas últimas 24h (radar + quarentenas comportamentais)."""
    now = time.time() if now_ts is None else float(now_ts)
    counts: dict[str, int] = {}
    try:
        radar_penalties = load_radar_loop_penalties(scratch_dir)
        for ml, info in radar_penalties.items():
            counts[ml] = counts.get(ml, 0) + max(1, int(info.get("loops") or 1))
    except Exception:
        pass
    try:
        q = load_quarantine(scratch_dir, now)
        for ml, entry in q.items():
            reason = str(entry.get("reason") or "").lower()
            q_ts = float(entry.get("quarantinedAtTs") or 0.0)
            if ("loop" in reason) and (now - q_ts <= 86400.0):
                counts[ml] = max(counts.get(ml, 0), 1)
    except Exception:
        pass
    return counts


def score_for_tier(
    model_id: str,
    tier: str,
    latency_ms: int | None,
    calls: int,
    prod_pct: float | None,
    *,
    loops_24h: int = 0,
    stalled_24h: int = 0,
    error_rate_24h: float | None = None,
    avg_output_tokens_24h: float | None = None,
) -> float:
    m = model_id.lower()
    cap = 76.0
    if any(k in m for k in ("opus", "fable", "mythos", "gpt-6", "gpt-5", "o3", "sonnet-4-6", "sonnet-5", "hydrogen-high", "pro-high", "480b", "grok-4.3", "grok-4.5", "grok-4.6", "grok-4.7", "grok-4.20-multi-agent", "deepseek-r1", "deepseek-v3")):
        cap = 93.0
    elif any(k in m for k in ("sonnet", "codex", "qwen3-coder", "qwen", "codestral", "devstral", "mistral-large", "hydrogen-sonar", "grok-4.20", "grok-build", "gemini-3.8-flash-high", "gemini-3.5-flash-high", "gemini-2.5-pro", "gemini-3.1-pro", "nemotron-3.5-super", "nemotron-3-ultra", "kimi", "glm-4", "glm-5", "minimax", "step-5", "laguna")):
        cap = 87.0
    elif any(k in m for k in ("gemini-2.5-flash", "gemini-3.8-flash", "gemini-3.5-flash", "gemini-3-flash", "hydrogen-low", "haiku", "nemotron", "grok-composer", "deepseek", "llama-4", "gemma")):
        cap = 81.0
    elif any(k in m for k in ("lite", "mini", "nano")):
        cap = 74.0

    is_small = _has_small_size_suffix(model_id)
    if is_small:
        cap = min(cap - 14.0, 73.0)

    tm = 76.0
    if tier in ("tier1_fast", "decision"):
        if any(k in m for k in ("flash", "fast", "bolt", "lite", "haiku", "mini", "laguna", "composer")) and "thinking" not in m:
            tm = 96.0
        elif any(k in m for k in ("codex", "codestral", "non-reasoning", "step-5")):
            tm = 86.0
        elif any(k in m for k in ("opus", "thinking", "reasoning", "480b", "550b", "1t-")):
            tm = 50.0
    elif tier == "tier2_balanced":
        if any(k in m for k in ("codex", "coder", "codestral", "devstral", "sonnet", "fable", "gemini-2.5-flash", "gemini-3.8-flash", "gemini-3.5-flash", "mistral-large", "grok-4.20", "grok-build", "qwen", "deepseek", "kimi", "laguna", "step-5")):
            tm = 95.0
    elif tier == "tier3_frontier":
        if any(k in m for k in ("opus", "fable", "mythos", "gpt-6", "gpt-5", "sonnet", "hydrogen-high", "480b", "550b", "1t-", "mistral-large", "grok-4.3", "grok-4.5", "grok-4.6", "grok-4.7", "grok-4.20-multi-agent", "pro", "nemotron-3.5-super")):
            tm = 96.0
        elif any(k in m for k in ("lite", "mini", "nano", "bolt")):
            tm = 48.0
    elif tier == "reasoning":
        if any(k in m for k in ("thinking", "reasoning", "opus", "mythos", "o3", "o4", "hydrogen-high", "grok-4.20-reasoning", "grok-4.20-multi-agent", "r1", "gpt-6", "nemotron-3-ultra", "nemotron-3.5-super")):
            tm = 97.0
        elif any(k in m for k in ("sonnet", "fable", "pro", "480b", "gemini-2.5-flash", "deepseek", "kimi", "step-5")):
            tm = 86.0

    if is_small:
        tm = max(40.0, tm - 8.0)

    speed = 70.0
    if isinstance(latency_ms, int) and latency_ms > 0:
        speed = max(25.0, min(98.0, 100.0 - (latency_ms / 1000.0) * 7.5))
    adoption = min(98.0, math.log10(calls + 1) * 26.0) if calls > 0 else 55.0
    prod = float(prod_pct) if isinstance(prod_pct, (int, float)) else 92.0

    if tier in ("tier1_fast", "decision"):
        score = speed * 0.40 + tm * 0.30 + cap * 0.15 + prod * 0.15
    elif tier in ("tier3_frontier", "reasoning"):
        score = cap * 0.45 + tm * 0.30 + prod * 0.15 + speed * 0.10
    else:
        score = cap * 0.34 + tm * 0.28 + speed * 0.18 + adoption * 0.10 + prod * 0.10
    if is_free_model(model_id):
        score -= 6.0
    if loops_24h > 0:
        score -= min(30.0, 18.0 + 6.0 * (loops_24h - 1))
    if stalled_24h > 0:
        score -= min(6.0, 3.0 * stalled_24h)
    if isinstance(error_rate_24h, (int, float)) and error_rate_24h > 0.05:
        score -= min(25.0, float(error_rate_24h) * 40.0)
    if isinstance(avg_output_tokens_24h, (int, float)) and 0 < avg_output_tokens_24h < 150.0:
        score -= ((150.0 - float(avg_output_tokens_24h)) / 150.0) * 10.0
    return round(max(0.0, min(99.5, score)), 1)


def _interleave_by_provider(rows: list[dict[str, Any]], tier_key: str, limit: int = 5) -> list[dict[str, Any]]:
    ranked = sorted(
        rows,
        key=lambda r: (
            (r.get("tierScores") or {}).get(tier_key, r.get("evalScore", 0)),
            -(r.get("latencyMs") or 999999),
        ),
        reverse=True,
    )
    buckets: dict[str, list[dict[str, Any]]] = {}
    prov_order: list[str] = []
    for r in ranked:
        p = str(r.get("provider") or "nexusmind_openai")
        if p not in buckets:
            buckets[p] = []
            prov_order.append(p)
        buckets[p].append(r)

    out: list[dict[str, Any]] = []
    rnd = 0
    while len(out) < limit:
        added = False
        for p in prov_order:
            if rnd < len(buckets[p]):
                r = buckets[p][rnd]
                sc = (r.get("tierScores") or {}).get(tier_key, r.get("evalScore", 0))
                out.append({"model": r["model"], "provider": r["provider"], "score": sc})
                added = True
                if len(out) >= limit:
                    break
        if not added:
            break
        rnd += 1
    return out


def _model_family(model_id: str) -> str:
    m = model_id.lower()
    for fam in ("claude", "gemini", "grok", "gpt-", "codex", "deepseek", "qwen", "mistral", "nemotron", "kimi", "glm", "minimax", "stepfun", "poolside", "llama", "gemma"):
        if fam in m:
            return fam
    return m.split("/")[0][:12]


def _apply_tier_health_floor(
    ladder: list[dict[str, Any]],
    tier_key: str,
    behavioral_fallback_pool: list[dict[str, Any]] | None,
    min_models: int = MIN_MODELS_PER_AUTO_TIER,
) -> list[dict[str, Any]]:
    """Garante piso mínimo de modelos em tier automático usando os melhores em quarentena comportamental,
    rebaixando a nota e marcando degradado=True (modelos 404/503/429 nunca entram no fallback_pool).
    """
    if len(ladder) >= min_models or not behavioral_fallback_pool:
        return ladder
    out = list(ladder)
    seen = {str(e.get("model") or "").strip().lower() for e in out}
    lowest_healthy = min((float(e.get("score") or 0.0) for e in out), default=None)
    ranked_fb = sorted(
        behavioral_fallback_pool,
        key=lambda r: (
            float((r.get("tierScores") or {}).get(tier_key, r.get("evalScore") or 0.0)),
            -(r.get("latencyMs") or 999999),
        ),
        reverse=True,
    )
    for r in ranked_fb:
        mid = str(r.get("model") or "").strip()
        ml = mid.lower()
        if not mid or ml in seen:
            continue
        seen.add(ml)
        raw_sc = float((r.get("tierScores") or {}).get(tier_key, r.get("evalScore") or 50.0))
        degraded_sc = round(max(10.0, min(raw_sc - 15.0, 65.0)), 1)
        if lowest_healthy is not None:
            degraded_sc = round(max(10.0, min(degraded_sc, lowest_healthy - 5.0)), 1)
        out.append(
            {
                "model": mid,
                "provider": r.get("provider") or "nexusmind_openai",
                "score": degraded_sc,
                "degradado": True,
            }
        )
        if len(out) >= min_models:
            break
    return out


def _build_diverse_tier_ladders(
    auto_pool: list[dict[str, Any]],
    vip_pool: list[dict[str, Any]],
    behavioral_fallback_pool: list[dict[str, Any]] | None = None,
) -> dict[str, list[dict[str, Any]]]:
    """Constrói escadas de failover garantindo diversidade de provedores, primários distintos e piso de saúde >= 2."""
    used_primaries: set[str] = set()
    used_families: set[str] = set()

    def _pick_tier(pool: list[dict[str, Any]], tier_key: str, limit: int = 5) -> list[dict[str, Any]]:
        ladder = _interleave_by_provider(pool, tier_key, limit=max(limit * 3, 15))
        if not ladder:
            return []
        top_score = float(ladder[0].get("score") or 0)
        chosen_idx = 0
        for idx, cand in enumerate(ladder):
            ml = str(cand["model"]).lower()
            fam = _model_family(ml)
            sc = float(cand.get("score") or 0)
            if ml not in used_primaries and fam not in used_families and (top_score - sc) <= 6.0:
                chosen_idx = idx
                break
        else:
            for idx, cand in enumerate(ladder):
                ml = str(cand["model"]).lower()
                sc = float(cand.get("score") or 0)
                if ml not in used_primaries and (top_score - sc) <= 6.0:
                    chosen_idx = idx
                    break
        primary = ladder.pop(chosen_idx)
        used_primaries.add(str(primary["model"]).lower())
        used_families.add(_model_family(str(primary["model"])))
        out = [primary]
        seen = {str(primary["model"]).lower()}
        for cand in ladder:
            ml = str(cand["model"]).lower()
            if ml in seen:
                continue
            seen.add(ml)
            out.append(cand)
            if len(out) >= limit:
                break
        return out

    frontier_ladder = _apply_tier_health_floor(
        _pick_tier(auto_pool, "tier3_frontier", 5),
        "tier3_frontier",
        behavioral_fallback_pool,
    )
    code_ladder = _apply_tier_health_floor(
        _pick_tier(auto_pool, "tier2_balanced", 5),
        "tier2_balanced",
        behavioral_fallback_pool,
    )
    reasoning_ladder = _apply_tier_health_floor(
        _pick_tier(auto_pool, "reasoning", 5),
        "reasoning",
        behavioral_fallback_pool,
    )
    fast_ladder = _apply_tier_health_floor(
        _pick_tier(auto_pool, "tier1_fast", 5),
        "tier1_fast",
        behavioral_fallback_pool,
    )

    vip_non_iris = [r for r in vip_pool if r["model"].lower() != "gpt-6.1-terra"]

    def _vip_first_with_auto_backfill(
        vip_rows: list[dict[str, Any]],
        fallback_rows: list[dict[str, Any]],
        limit: int = 5,
    ) -> list[dict[str, Any]]:
        out: list[dict[str, Any]] = []
        seen: set[str] = set()
        # Reserve até 2 vagas para fallback cross-provider se houver alternativas fora do provedor VIP
        has_cross_provider_fb = any(
            str(fb.get("provider") or "") not in {str(r.get("provider") or "") for r in vip_rows}
            for fb in fallback_rows
        )
        vip_cap = max(1, limit - 2) if has_cross_provider_fb else limit
        for r in vip_rows:
            ml = r["model"].lower()
            if ml in seen:
                continue
            seen.add(ml)
            out.append({"model": r["model"], "provider": r["provider"], "score": r.get("evalScore", 0)})
            if len(out) >= vip_cap:
                break
        # Garante primeiro candidatos de outro provedor para eliminar ponto único de falha
        vip_providers = {str(x.get("provider") or "") for x in out}
        ordered_fb = sorted(
            fallback_rows,
            key=lambda e: 0 if str(e.get("provider") or "") not in vip_providers else 1,
        )
        for entry in ordered_fb:
            ml = str(entry["model"]).lower()
            if ml in seen or ml == "gpt-6.1-terra":
                continue
            seen.add(ml)
            out.append(entry)
            if len(out) >= limit:
                break
        return out

    iris_sorted = sorted(
        vip_pool,
        key=lambda r: (1 if r["model"].lower() == "gpt-6.1-terra" else 0, float(r.get("evalScore") or 0)),
        reverse=True,
    )
    vip_leadership_sorted = _interleave_by_provider(vip_non_iris, "tier3_frontier", 5)
    vip_leadership_rows = [
        {"model": x["model"], "provider": x["provider"], "evalScore": x.get("score", 0)}
        for x in vip_leadership_sorted
    ]

    return {
        "group/vip-iris": _vip_first_with_auto_backfill(iris_sorted, frontier_ladder, 5),
        "group/vip-leadership": _vip_first_with_auto_backfill(vip_leadership_rows, frontier_ladder, 5),
        "group/frontier": frontier_ladder,
        "group/reasoning": reasoning_ladder,
        "group/code": code_ladder,
        "group/fast": fast_ladder,
    }


def rebuild_tier_ladders_from_cp(
    buzz_dir: Path | None = None,
    promoted_updates: dict[str, dict[str, Any]] | None = None,
) -> dict[str, list[dict[str, Any]]]:
    """Reconstrói imediatamente tierFallbackGroups no model-control-plane.json (ex.: após promoção pós-quarentena)."""
    bdir = buzz_dir or _resolve_buzz_dir()
    scratch = bdir / ".scratch"
    cp_path = scratch / "model-control-plane.json"
    if not cp_path.exists():
        return {}
    try:
        cp = json.loads(cp_path.read_text(encoding="utf-8"))
    except Exception:
        return {}
    if not isinstance(cp, dict):
        return {}

    now_ts = time.time()
    now_iso = datetime.now(timezone.utc).isoformat()
    blocked, _vip, _auto_ov, _auto_anth, pol_raw = load_policy(scratch)
    q_map = load_quarantine(scratch, now_ts)
    active_q = {k for k, v in q_map.items() if float(v.get("untilTs") or 0) > now_ts}
    models = list(cp.get("models") or [])
    updates = {str(k).strip().lower(): v for k, v in (promoted_updates or {}).items() if isinstance(v, dict)}
    seen_models: set[str] = set()
    for row in models:
        ml = str(row.get("model") or "").strip().lower()
        if not ml:
            continue
        seen_models.add(ml)
        if ml in updates:
            upd = updates[ml]
            row["online"] = True
            row["evalApproved"] = True
            row["toolCallOk"] = True
            row["quarantined"] = False
            row.pop("quarantinedUntil", None)
            row.pop("quarantineReason", None)
            row["error"] = None
            if isinstance(upd.get("evalScore"), (int, float)):
                sc = float(upd["evalScore"])
                row["evalScore"] = sc
                row["qualityScore"] = int(round(sc))
            if isinstance(upd.get("tierScores"), dict):
                row["tierScores"] = dict(upd["tierScores"])
            elif isinstance(upd.get("evalScore"), (int, float)):
                sc = float(upd["evalScore"])
                row["tierScores"] = {
                    t: sc for t in ("geral", "tier1_fast", "tier2_balanced", "tier3_frontier", "reasoning", "decision")
                }
            row["eligibleForAuto"] = bool(row.get("policyState", "auto") == "auto")
            row["testedAt"] = now_iso
            row["testedAtTs"] = now_ts
        elif ml not in active_q:
            row.pop("quarantined", None)
            row.pop("quarantinedUntil", None)

    for ml, upd in updates.items():
        if ml not in seen_models:
            mid = str(upd.get("model") or ml)
            prov = str(upd.get("provider") or "nexusmind_openai")
            sc = float(upd.get("evalScore") or 82.0)
            ts_map = upd.get("tierScores") if isinstance(upd.get("tierScores"), dict) else {
                t: sc for t in ("geral", "tier1_fast", "tier2_balanced", "tier3_frontier", "reasoning", "decision")
            }
            models.append({
                "model": mid,
                "provider": prov,
                "group": prov,
                "platform": PLATFORM_BY_PROVIDER.get(prov, "openai"),
                "online": True,
                "evalApproved": True,
                "toolCallOk": True,
                "eligibleForAuto": True,
                "evalScore": sc,
                "qualityScore": int(round(sc)),
                "tierScores": ts_map,
                "policyState": str(upd.get("policyState") or "auto"),
                "testedAt": now_iso,
                "testedAtTs": now_ts,
            })

    approved_all = [
        r for r in models
        if r.get("evalApproved")
        and r.get("online")
        and str(r.get("model") or "").strip().lower() not in blocked
        and str(r.get("model") or "").strip().lower() not in active_q
    ]
    auto_pool = [r for r in approved_all if r.get("policyState", "auto") == "auto" and str(r.get("model") or "").lower() != "gpt-6.1-terra"]
    vip_pool = [r for r in approved_all if r.get("policyState") == "vip"]
    behav_pool = _collect_behavioral_fallback_pool(models, blocked, q_map, active_q)
    tier_groups = _build_diverse_tier_ladders(auto_pool, vip_pool, behavioral_fallback_pool=behav_pool)

    manual_ladders = pol_raw.get("manualTierLadders") if isinstance(pol_raw, dict) else None
    if isinstance(manual_ladders, dict):
        for gkey, entries in manual_ladders.items():
            if isinstance(entries, list) and entries:
                tier_groups[gkey] = entries

    cp["models"] = models
    cp["tierFallbackGroups"] = tier_groups
    cp["updatedAt"] = now_iso
    if isinstance(cp.get("summary"), dict):
        cp["summary"]["approvedCount"] = len(approved_all)
        cp["summary"]["autoEligibleCount"] = len(auto_pool)
        cp["summary"]["vipApprovedCount"] = len(vip_pool)
        cp["summary"]["quarantinedCount"] = len(active_q)
    written, _block_reason = _write_control_plane_if_valid(
        cp_path,
        cp,
        reason_context="rebuild_tier_ladders_from_cp",
    )
    if not written:
        return cp.get("tierFallbackGroups") or {}
    return tier_groups


def run_discover_and_eval(
    buzz_dir: Path | None = None,
    upstream_base: str = UPSTREAM_BASE,
    max_models: int = 150,
    force: bool = False,
    workers: int = 6,
    sleep_fn: Callable[[float], None] | None = None,
    clock_fn: Callable[[], float] | None = None,
) -> dict[str, Any]:
    bdir = buzz_dir or _resolve_buzz_dir()
    scratch = bdir / ".scratch"
    scratch.mkdir(parents=True, exist_ok=True)
    cp_path = scratch / "model-control-plane.json"
    report_path = scratch / "router-discovery-report.json"

    now_ts = time.time()
    now_iso = datetime.fromtimestamp(now_ts, tz=timezone.utc).isoformat()

    api_keys = load_api_keys(bdir)
    group_platforms = load_group_platforms(bdir)
    group_policies = load_group_discovery_policies(bdir)
    prev_deferred = _load_previous_deferred_groups(report_path)
    active_deferred: dict[str, dict[str, Any]] = {}
    for gid, dinfo in prev_deferred.items():
        until_ts = float(dinfo.get("adiadoAteTs") or 0.0)
        if until_ts > now_ts:
            active_deferred[gid] = dinfo
        elif 0.0 <= (now_ts - until_ts) < RECENT_429_WINDOW_SEC:
            pol = dict(group_policies.get(gid) or {})
            pol["min_interval_sec"] = max(float(pol.get("min_interval_sec") or 0.0), DEFAULT_FREE_TIER_INTERVAL_SEC)
            if pol.get("max_models_per_run") is None:
                pol["max_models_per_run"] = DEFAULT_FREE_TIER_MAX_MODELS
            group_policies[gid] = pol

    deferred_groups: dict[str, dict[str, Any]] = dict(active_deferred)
    defer_lock = threading.Lock()

    def _mark_group_rate_limited(gid: str, retry_after_sec: float | None, reason: str) -> dict[str, Any]:
        if retry_after_sec is not None and math.isfinite(retry_after_sec) and retry_after_sec > 0:
            defer_sec = max(60.0, float(retry_after_sec))
        else:
            defer_sec = DEFAULT_RATE_LIMIT_DEFER_SEC
        until_ts = time.time() + defer_sec
        until_iso = datetime.fromtimestamp(until_ts, tz=timezone.utc).isoformat()
        rec = {
            "provider": gid,
            "adiado_ate": until_iso,
            "adiadoAteTs": until_ts,
            "reason": str(reason or "HTTP 429")[:140],
        }
        with defer_lock:
            deferred_groups[gid] = rec
        return rec

    pacer = _GroupDiscoveryPacer(group_policies, clock_fn=clock_fn, sleep_fn=sleep_fn)

    blocked, vip, auto_overrides, auto_protect_anthropic, pol_raw = load_policy(scratch)
    usage_sample, nm_usage = load_nm_usage(scratch)
    prod_24h = load_prod_24h(scratch_dir=scratch)
    telemetry_24h = load_telemetry_stats_24h(scratch)
    loop_counts_24h = _collect_recent_loop_counts(scratch)

    # Carrega control-plane anterior para preservar resultados recentes (< 6h) quando force=False
    prev_cp: dict[str, Any] = {}
    prev_models: dict[str, dict[str, Any]] = {}
    if cp_path.exists():
        try:
            prev_cp = json.loads(cp_path.read_text(encoding="utf-8"))
            for m in prev_cp.get("models") or []:
                if m.get("model"):
                    prev_models[m["model"].lower()] = m
        except Exception:
            pass

    catalog, api_summary = discover_models_from_4_apis(
        api_keys,
        upstream_base=upstream_base,
        group_platforms=group_platforms,
        skip_groups=active_deferred,
        before_group_request=pacer.wait_slot,
        on_group_rate_limit=_mark_group_rate_limited,
    )

    active_candidates: list[dict[str, Any]] = []
    skipped_disabled = 0
    skipped_garbage = 0
    for mid, meta in catalog.items():
        ml = mid.lower()
        if is_garbage_or_non_agent(mid):
            skipped_garbage += 1
            continue
        if ml in blocked:
            skipped_disabled += 1
            continue
        prov = meta["provider"]
        is_vip = (ml in vip and ml not in auto_overrides) or (
            auto_protect_anthropic and prov == "nexusmind_anthropic" and ml not in auto_overrides
        )
        usage_calls = int((nm_usage.get(mid) or {}).get("calls") or 0)
        active_candidates.append({
            **meta,
            "policyState": "vip" if is_vip else "auto",
            "usageCalls": usage_calls,
        })

    # Intercala candidatos pelos grupos descobertos para evitar que um único provedor monopolize o lote
    by_prov_cands: dict[str, list[dict[str, Any]]] = {}
    for c in active_candidates:
        by_prov_cands.setdefault(c["provider"], []).append(c)
    for p_list in by_prov_cands.values():
        p_list.sort(
            key=lambda c: (
                1 if c["policyState"] == "vip" else 0,
                1 if not is_free_model(c["model"]) else 0,
                c["usageCalls"],
                c["model"],
            ),
            reverse=True,
        )
    if max_models <= 0:
        to_eval = active_candidates
    else:
        interleaved: list[dict[str, Any]] = []
        prov_order = sorted(by_prov_cands.keys())
        idx_by_p = {p: 0 for p in prov_order}
        while len(interleaved) < max_models:
            progressed = False
            for p in prov_order:
                lst = by_prov_cands.get(p) or []
                i = idx_by_p[p]
                if i < len(lst):
                    interleaved.append(lst[i])
                    idx_by_p[p] = i + 1
                    progressed = True
                    if len(interleaved) >= max_models:
                        break
            if not progressed:
                break
        to_eval = interleaved

    evaluated_rows: list[dict[str, Any]] = []
    tested_now = 0
    reused_cached = 0

    def _eval_one(cand: dict[str, Any]) -> tuple[dict[str, Any], bool, dict[str, Any] | None]:
        mid = cand["model"]
        ml = mid.lower()
        prov = cand["provider"]
        calls = cand["usageCalls"]
        prod = prod_24h.get(mid) or {}
        prod_pct = prod.get("successRate24hPct")
        t24 = telemetry_24h.get(ml) or {}
        loops_24h = int(loop_counts_24h.get(ml, 0))
        err_rate_24h = t24.get("error_rate")
        avg_out_24h = t24.get("avg_output_tokens")

        prev = prev_models.get(ml)
        if not force and prev and prev.get("evalApproved") and prev.get("online"):
            prev_ts = prev.get("testedAtTs") or 0
            if now_ts - float(prev_ts) < 21600:
                row = dict(prev)
                row["policyState"] = cand["policyState"]
                fresh_scores = {
                    t: score_for_tier(
                        mid,
                        t,
                        row.get("latencyMs"),
                        calls,
                        prod_pct,
                        loops_24h=loops_24h,
                        error_rate_24h=err_rate_24h,
                        avg_output_tokens_24h=avg_out_24h,
                    )
                    for t in ("geral", "tier1_fast", "tier2_balanced", "tier3_frontier", "reasoning", "decision")
                }
                row["tierScores"] = fresh_scores
                row["evalScore"] = fresh_scores["geral"]
                row["qualityScore"] = int(round(fresh_scores["geral"]))
                row["eligibleForAuto"] = bool(row.get("evalApproved") and cand["policyState"] == "auto")
                return row, False, None

        key = api_keys.get(prov) or next(iter(api_keys.values()))
        before_req = lambda g=prov: pacer.wait_slot(g)
        probe = probe_tool_calling(mid, prov, key, upstream_base=upstream_base, before_request=before_req)
        rate_limit_hit: dict[str, Any] | None = None
        if _is_rate_limit_result(probe):
            rate_limit_hit = {
                "retryAfterSec": probe.get("retryAfterSec"),
                "reason": str(probe.get("error") or "HTTP 429"),
            }
            multistep = {"ok": False, "stepsCompleted": 0, "latencyMs": 0, "error": probe["error"]}
        else:
            multistep = (
                probe_agentic_multistep(
                    mid,
                    prov,
                    key,
                    upstream_base=upstream_base,
                    timeout=12.0,
                    before_request=before_req,
                )
                if (probe["online"] and probe["toolCallOk"])
                else {"ok": False, "stepsCompleted": 0, "latencyMs": 0, "error": probe["error"]}
            )
            if _is_rate_limit_result(multistep):
                rate_limit_hit = {
                    "retryAfterSec": multistep.get("retryAfterSec"),
                    "reason": str(multistep.get("error") or "HTTP 429"),
                }
        passed_probes = bool(probe["online"] and probe["toolCallOk"] and multistep["ok"])

        tier_scores = {
            t: score_for_tier(
                mid,
                t,
                probe["latencyMs"],
                calls,
                prod_pct,
                loops_24h=loops_24h,
                error_rate_24h=err_rate_24h,
                avg_output_tokens_24h=avg_out_24h,
            ) if passed_probes else 0.0
            for t in ("geral", "tier1_fast", "tier2_balanced", "tier3_frontier", "reasoning", "decision")
        }
        eval_score = tier_scores["geral"]
        approved = bool(passed_probes and eval_score >= 70.0)
        probe_err = probe["error"] or (None if multistep["ok"] else f"multistep_probe_failed: {multistep['error']}")
        row = {
            "model": mid,
            "provider": prov,
            "group": prov,
            "platform": group_platforms.get(prov, PLATFORM_BY_PROVIDER.get(prov, "openai")),
            "online": probe["online"],
            "evalApproved": approved,
            "toolCallOk": probe["toolCallOk"],
            "multistepOk": multistep["ok"],
            "eligibleForAuto": bool(approved and cand["policyState"] == "auto"),
            "evalScore": eval_score,
            "qualityScore": int(round(eval_score)),
            "tierScores": tier_scores,
            "toolCallRate": probe["toolCallRate"],
            "schemaFidelity": probe["schemaFidelity"],
            "latencyMs": probe["latencyMs"],
            "calls": calls,
            "isFree": is_free_model(mid),
            "policyState": cand["policyState"],
            "contextWindow": cand.get("context_window"),
            "ownedBy": cand.get("owned_by"),
            "error": probe_err,
            "testedAt": now_iso,
            "testedAtTs": now_ts,
        }
        return row, True, rate_limit_hit

    by_group_eval: dict[str, list[dict[str, Any]]] = {}
    for cand in to_eval:
        by_group_eval.setdefault(cand["provider"], []).append(cand)

    def _eval_group(gid: str, cands: list[dict[str, Any]]) -> list[tuple[dict[str, Any], bool]]:
        with defer_lock:
            if gid in deferred_groups:
                return []
        pol = group_policies.get(gid) or {}
        max_live = pol.get("max_models_per_run")
        live_tested = 0
        group_out: list[tuple[dict[str, Any], bool]] = []
        for cand in cands:
            with defer_lock:
                if gid in deferred_groups:
                    break
            ml = cand["model"].lower()
            prev = prev_models.get(ml)
            is_cached = bool(
                not force
                and prev
                and prev.get("evalApproved")
                and prev.get("online")
                and (now_ts - float(prev.get("testedAtTs") or 0) < 21600)
            )
            if not is_cached and max_live is not None and live_tested >= int(max_live):
                break
            row, was_tested, rate_limit_hit = _eval_one(cand)
            group_out.append((row, was_tested))
            if was_tested:
                live_tested += 1
            if rate_limit_hit is not None:
                _mark_group_rate_limited(gid, rate_limit_hit.get("retryAfterSec"), str(rate_limit_hit.get("reason") or "HTTP 429"))
                break
        return group_out

    max_group_workers = max(1, min(6, workers, len(by_group_eval) or 1))
    with concurrent.futures.ThreadPoolExecutor(max_workers=max_group_workers) as pool:
        futs = [pool.submit(_eval_group, gid, cands) for gid, cands in by_group_eval.items()]
        for fut in concurrent.futures.as_completed(futs):
            for row, was_tested in fut.result():
                evaluated_rows.append(row)
                if was_tested:
                    tested_now += 1
                else:
                    reused_cached += 1

    # Mescla modelos avaliados com anteriores aprovados que ainda não estejam bloqueados
    merged_by_model: dict[str, dict[str, Any]] = {}
    for row in evaluated_rows:
        merged_by_model[row["model"].lower()] = row
    for ml, old in prev_models.items():
        if ml not in merged_by_model and ml not in blocked and not is_garbage_or_non_agent(old.get("model", "")):
            merged_by_model[ml] = old

    all_rows = sorted(
        merged_by_model.values(),
        key=lambda r: (1 if r.get("evalApproved") else 0, float(r.get("evalScore") or 0), -(r.get("latencyMs") or 999999)),
        reverse=True,
    )

    q_map = load_quarantine(scratch, now_ts)
    active_quarantined = {k for k, v in q_map.items() if float(v.get("untilTs") or 0) > now_ts}
    for r in all_rows:
        if r["model"].lower() in active_quarantined:
            r["quarantined"] = True
        else:
            r.pop("quarantined", None)
            r.pop("quarantinedUntil", None)
    approved_all = [
        r for r in all_rows
        if r.get("evalApproved") and r.get("online") and r["model"].lower() not in active_quarantined
    ]
    auto_pool = [r for r in approved_all if r.get("policyState") == "auto" and r["model"].lower() != "gpt-6.1-terra"]
    vip_pool = [r for r in approved_all if r.get("policyState") == "vip"]
    behav_pool = _collect_behavioral_fallback_pool(all_rows, blocked, q_map, active_quarantined)

    tier_groups = _build_diverse_tier_ladders(auto_pool, vip_pool, behavioral_fallback_pool=behav_pool)
    # Preserva escadas manuais salvas em nexusmind-routing-policy.json
    manual_ladders = pol_raw.get("manualTierLadders") if isinstance(pol_raw, dict) else None
    if isinstance(manual_ladders, dict):
        for gkey, entries in manual_ladders.items():
            if isinstance(entries, list) and entries:
                tier_groups[gkey] = entries

    # Atualiza atomicamente model-control-plane.json preservando metadados úteis
    cp_out = dict(prev_cp) if isinstance(prev_cp, dict) else {}
    cp_out.update({
        "evalVersion": "discovery-sota-v3",
        "updatedAt": now_iso,
        "usageSampleSize": usage_sample or cp_out.get("usageSampleSize") or 30000,
        "policy": pol_raw or cp_out.get("policy") or {},
        "summary": {
            "totalCatalog4Apis": len(catalog),
            "activeCandidates": len(active_candidates),
            "totalEvaluated": len(all_rows),
            "testedNow": tested_now,
            "reusedCached": reused_cached,
            "approvedCount": len(approved_all),
            "autoEligibleCount": len(auto_pool),
            "vipApprovedCount": len(vip_pool),
            "skippedDisabled": skipped_disabled,
            "skippedGarbage": skipped_garbage,
        },
        "tierFallbackGroups": tier_groups,
        "models": all_rows,
    })

    _write_control_plane_if_valid(cp_path, cp_out, reason_context="run_discover_and_eval")

    # Relatório detalhado por API para a aba Roteador Local
    approved_by_prov: dict[str, int] = {}
    for r in approved_all:
        p = str(r.get("provider") or "nexusmind_openai")
        approved_by_prov[p] = approved_by_prov.get(p, 0) + 1
    for gid, info in api_summary.items():
        info["approvedCount"] = approved_by_prov.get(gid, 0)
        if gid in deferred_groups:
            dinfo = deferred_groups[gid]
            info["rateLimited"] = True
            info["adiado_ate"] = dinfo.get("adiado_ate")
            info["adiadoAteTs"] = dinfo.get("adiadoAteTs")
            info["rateLimitReason"] = dinfo.get("reason") or "HTTP 429"

    tls_apis = [info for info in api_summary.values() if info.get("error") == "tls"]
    has_tls_error = len(tls_apis) > 0
    tls_details = [
        f"{a.get('provider')}: {a.get('errorDetail') or 'TLS error'}"
        for a in tls_apis
    ]
    tls_message = _format_tls_error_message(tls_details) if has_tls_error else None

    report: dict[str, Any] = {
        "ok": False if (has_tls_error and len(catalog) == 0) else True,
        "updatedAt": now_iso,
        "totalCatalog4Apis": len(catalog),
        "activeCandidates": len(active_candidates),
        "testedNow": tested_now,
        "reusedCached": reused_cached,
        "approvedCount": len(approved_all),
        "autoApprovedCount": len(auto_pool),
        "vipApprovedCount": len(vip_pool),
        "skippedDisabled": skipped_disabled,
        "skippedGarbage": skipped_garbage,
        "apis": list(api_summary.values()),
        "deferredGroups": deferred_groups,
        "tierCounts": {k: len(v) for k, v in tier_groups.items()},
        "topApprovedAuto": [
            {"model": r["model"], "provider": r["provider"], "score": r["evalScore"], "latencyMs": r["latencyMs"]}
            for r in auto_pool[:15]
        ],
    }
    if has_tls_error:
        report["error"] = "tls"
        report["errorMessage"] = tls_message
        report["tlsErrorCount"] = len(tls_apis)
        report["tlsErrors"] = [
            {
                "provider": a.get("provider"),
                "platform": a.get("platform"),
                "detail": a.get("errorDetail") or "",
            }
            for a in tls_apis
        ]
    tmp_rep = report_path.with_suffix(".json.tmp")
    tmp_rep.write_text(json.dumps(report, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    tmp_rep.replace(report_path)
    return report


def qualify_single_model(
    model_id: str,
    provider_id: str,
    buzz_dir: Path | None = None,
    upstream_base: str = UPSTREAM_BASE,
    timeout: float = 15.0,
    key_override: str | None = None,
) -> dict[str, Any]:
    """Roda teste real de qualificação (Tool-Calling + Sonda Agêntica 3-passos + Score >= 70) em 1 modelo
    e atualiza atomicamente model-control-plane.json + tierFallbackGroups + router-discovery-report.json.
    """
    mid = (model_id or "").strip()
    if not mid:
        return {"ok": False, "error": "model_id vazio"}

    prov = (provider_id or "nexusmind_openai").strip()
    if prov not in PLATFORM_BY_PROVIDER and not prov.startswith("nexusmind_"):
        prov = "nexusmind_openai"

    bdir = buzz_dir or _resolve_buzz_dir()
    scratch = bdir / ".scratch"
    scratch.mkdir(parents=True, exist_ok=True)
    cp_path = scratch / "model-control-plane.json"
    report_path = scratch / "router-discovery-report.json"

    if key_override:
        key = key_override
    else:
        api_keys = load_api_keys(bdir)
        key = api_keys.get(prov) or next((v for v in api_keys.values() if v), "")
    if not key:
        return {"ok": False, "model": mid, "provider": prov, "error": f"Chave de API ausente para {prov}"}

    blocked, vip, auto_overrides, auto_protect_anthropic, pol_raw = load_policy(scratch)
    usage_sample, nm_usage = load_nm_usage(scratch)
    prod_24h = load_prod_24h(scratch_dir=scratch)
    telemetry_24h = load_telemetry_stats_24h(scratch)
    loop_counts_24h = _collect_recent_loop_counts(scratch)

    ml = mid.lower()
    is_vip = (ml in vip and ml not in auto_overrides) or (
        auto_protect_anthropic and prov == "nexusmind_anthropic" and ml not in auto_overrides
    )
    policy_state = "vip" if is_vip else "auto"

    probe = probe_tool_calling(mid, prov, key, upstream_base=upstream_base, timeout=timeout)
    multistep = (
        probe_agentic_multistep(mid, prov, key, upstream_base=upstream_base, timeout=min(timeout, 12.0))
        if (probe["online"] and probe["toolCallOk"])
        else {"ok": False, "stepsCompleted": 0, "latencyMs": 0, "error": probe["error"]}
    )
    passed_probes = bool(probe["online"] and probe["toolCallOk"] and multistep["ok"])
    calls = int((nm_usage.get(mid) or {}).get("calls") or 0)
    prod = prod_24h.get(mid) or {}
    prod_pct = prod.get("successRate24hPct")
    t24 = telemetry_24h.get(ml) or {}

    tier_scores = {
        t: score_for_tier(
            mid,
            t,
            probe["latencyMs"],
            calls,
            prod_pct,
            loops_24h=int(loop_counts_24h.get(ml, 0)),
            error_rate_24h=t24.get("error_rate"),
            avg_output_tokens_24h=t24.get("avg_output_tokens"),
        ) if passed_probes else 0.0
        for t in ("geral", "tier1_fast", "tier2_balanced", "tier3_frontier", "reasoning", "decision")
    }
    eval_score = tier_scores["geral"]
    approved = bool(passed_probes and eval_score >= 70.0)
    probe_err = probe["error"] or (None if multistep["ok"] else f"multistep_probe_failed: {multistep['error']}")
    if not approved and not probe_err:
        probe_err = f"score_below_threshold ({eval_score:.1f} < 70.0)"

    now_ts = time.time()
    now_iso = datetime.now(timezone.utc).isoformat()
    row = {
        "model": mid,
        "provider": prov,
        "group": prov,
        "platform": PLATFORM_BY_PROVIDER.get(prov, "openai"),
        "online": probe["online"],
        "evalApproved": approved,
        "toolCallOk": probe["toolCallOk"],
        "multistepOk": multistep["ok"],
        "eligibleForAuto": bool(approved and policy_state == "auto"),
        "evalScore": eval_score,
        "qualityScore": int(round(eval_score)),
        "tierScores": tier_scores,
        "toolCallRate": probe["toolCallRate"],
        "schemaFidelity": probe["schemaFidelity"],
        "latencyMs": probe["latencyMs"],
        "calls": calls,
        "isFree": is_free_model(mid),
        "policyState": policy_state,
        "error": probe_err,
        "testedAt": now_iso,
        "testedAtTs": now_ts,
    }

    prev_cp: dict[str, Any] = {}
    merged_by_model: dict[str, dict[str, Any]] = {}
    if cp_path.exists():
        try:
            prev_cp = json.loads(cp_path.read_text(encoding="utf-8"))
            for m in prev_cp.get("models") or []:
                if m.get("model"):
                    merged_by_model[str(m["model"]).lower()] = m
        except Exception:
            prev_cp = {}

    merged_by_model[ml] = row

    all_rows = sorted(
        merged_by_model.values(),
        key=lambda r: (1 if r.get("evalApproved") else 0, float(r.get("evalScore") or 0), -(r.get("latencyMs") or 999999)),
        reverse=True,
    )

    if approved:
        clear_model_quarantine(mid, buzz_dir=bdir)
    q_map = load_quarantine(scratch, now_ts)
    active_quarantined = {k for k, v in q_map.items() if float(v.get("untilTs") or 0) > now_ts}
    approved_all = [
        r for r in all_rows
        if r.get("evalApproved")
        and r.get("online")
        and r["model"].lower() not in blocked
        and r["model"].lower() not in active_quarantined
    ]
    auto_pool = [r for r in approved_all if r.get("policyState") == "auto" and r["model"].lower() != "gpt-6.1-terra"]
    vip_pool = [r for r in approved_all if r.get("policyState") == "vip"]
    behav_pool = _collect_behavioral_fallback_pool(all_rows, blocked, q_map, active_quarantined)

    tier_groups = _build_diverse_tier_ladders(auto_pool, vip_pool, behavioral_fallback_pool=behav_pool)

    # Preserva escadas manuais salvas em nexusmind-routing-policy.json no espelho do control-plane
    manual_ladders = pol_raw.get("manualTierLadders") if isinstance(pol_raw, dict) else None
    if isinstance(manual_ladders, dict):
        for gkey, entries in manual_ladders.items():
            if isinstance(entries, list) and entries:
                tier_groups[gkey] = entries

    cp_out = dict(prev_cp) if isinstance(prev_cp, dict) else {}
    prev_summary = cp_out.get("summary") if isinstance(cp_out.get("summary"), dict) else {}
    cp_out.update({
        "evalVersion": cp_out.get("evalVersion") or "discovery-sota-v3",
        "updatedAt": now_iso,
        "usageSampleSize": usage_sample or cp_out.get("usageSampleSize") or 30000,
        "policy": pol_raw or cp_out.get("policy") or {},
        "summary": {
            **prev_summary,
            "totalEvaluated": len(all_rows),
            "approvedCount": len(approved_all),
            "autoEligibleCount": len(auto_pool),
            "vipApprovedCount": len(vip_pool),
        },
        "tierFallbackGroups": tier_groups,
        "models": all_rows,
    })

    _write_control_plane_if_valid(cp_path, cp_out, reason_context=f"qualify_single_model:{mid}")

    # Atualiza contadores no router-discovery-report.json se existir
    if report_path.exists():
        try:
            rep = json.loads(report_path.read_text(encoding="utf-8"))
            if isinstance(rep, dict):
                approved_by_prov: dict[str, int] = {}
                for r in approved_all:
                    p = str(r.get("provider") or "nexusmind_openai")
                    approved_by_prov[p] = approved_by_prov.get(p, 0) + 1
                rep["updatedAt"] = now_iso
                rep["approvedCount"] = len(approved_all)
                rep["autoApprovedCount"] = len(auto_pool)
                rep["vipApprovedCount"] = len(vip_pool)
                rep["tierCounts"] = {k: len(v) for k, v in tier_groups.items()}
                if isinstance(rep.get("apis"), list):
                    for info in rep["apis"]:
                        if isinstance(info, dict) and info.get("provider"):
                            info["approvedCount"] = approved_by_prov.get(str(info["provider"]), 0)
                tmp_rep = report_path.with_suffix(".json.tmp")
                tmp_rep.write_text(json.dumps(rep, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
                tmp_rep.replace(report_path)
        except Exception:
            pass

    qualified_tiers = [
        gkey
        for gkey, entries in tier_groups.items()
        if any(str(e.get("model") or "").lower() == ml for e in entries)
    ]

    return {
        "ok": True,
        "model": mid,
        "provider": prov,
        "online": probe["online"],
        "toolCallOk": probe["toolCallOk"],
        "schemaFidelity": probe["schemaFidelity"],
        "evalApproved": approved,
        "evalScore": eval_score,
        "tierScores": tier_scores,
        "latencyMs": probe["latencyMs"],
        "policyState": policy_state,
        "qualifiedTiers": qualified_tiers,
        "error": probe_err,
        "testedAt": now_iso,
    }


def main() -> int:
    parser = argparse.ArgumentParser(description="Descoberta e Eval de Tool-Calling nas 4 APIs do NexusMind")
    parser.add_argument("--max-models", type=int, default=80, help="Máximo de modelos ativos para testar (0 = todos)")
    parser.add_argument("--force", action="store_true", help="Ignora cache de 6h e retesta todos os candidatos")
    parser.add_argument("--workers", type=int, default=4, help="Concorrência máxima de sondas (default: 4)")
    parser.add_argument("--qualify-model", nargs=2, metavar=("MODEL", "PROVIDER"), help="Qualifica um único modelo para os Tiers")
    parser.add_argument("--purge-stalled-quarantine", action="store_true", help="Remove entradas STALLED_THINKING puras da quarentena (dry-run por padrão)")
    parser.add_argument("--apply", action="store_true", help="Aplica de fato a migração --purge-stalled-quarantine")
    args = parser.parse_args()

    if args.purge_stalled_quarantine:
        res = purge_stalled_thinking_quarantine(apply=args.apply)
        print(json.dumps(res, indent=2, ensure_ascii=False))
        return 0 if res.get("ok") else 1

    if args.qualify_model:
        res = qualify_single_model(args.qualify_model[0], args.qualify_model[1])
        print(json.dumps(res, indent=2, ensure_ascii=False))
        return 0 if res.get("ok") else 1

    res = run_discover_and_eval(max_models=args.max_models, force=args.force, workers=args.workers)
    print(json.dumps(res, indent=2, ensure_ascii=False))
    return 0 if res.get("ok", True) else 1


if __name__ == "__main__":
    raise SystemExit(main())
