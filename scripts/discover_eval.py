#!/usr/bin/env python3
"""Descoberta Dinâmica + Eval Real de Tool-Calling nas 4 APIs do NexusMind Gateway.

Consulta ao vivo `GET /v1/models` nos 4 grupos canônicos (`nexusmind_openai`,
`nexusmind_anthropic`, `nexusmind_antigravity`, `nexusmind_grok`), extrai todos os
modelos ativos (respeitando `disabledModels`, `blockedModels` e `vipModels` de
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
import sqlite3
import ssl
import time
import urllib.error
import urllib.request
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

UPSTREAM_BASE = "https://api.nexusmind.digital"

CANONICAL_GROUP_KEYS: dict[str, str] = {
    "nexusmind_openai": "",
    "nexusmind_anthropic": "",
    "nexusmind_antigravity": "",
    "nexusmind_grok": "",
}

PLATFORM_BY_PROVIDER: dict[str, str] = {
    "nexusmind_openai": "openai",
    "nexusmind_anthropic": "anthropic",
    "nexusmind_antigravity": "antigravity",
    "nexusmind_grok": "grok",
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
    if real_db.exists():
        return real_db
    return Path.home() / ".local" / "share" / "goose" / "sessions" / "sessions.db"


def _ssl_context() -> ssl.SSLContext | None:
    try:
        import certifi  # type: ignore
        return ssl.create_default_context(cafile=certifi.where())
    except Exception:
        return ssl.create_default_context()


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


def load_api_keys(buzz_dir: Path) -> dict[str, str]:
    keys = dict(CANONICAL_GROUP_KEYS)
    for ap in (buzz_dir / ".pi" / "auth.json", buzz_dir / ".pi" / "agent" / "auth.json"):
        if ap.exists():
            try:
                parsed = json.loads(ap.read_text(encoding="utf-8"))
                if isinstance(parsed, dict):
                    for pid in CANONICAL_GROUP_KEYS:
                        k = (parsed.get(pid) or {}).get("key") if isinstance(parsed.get(pid), dict) else None
                        if isinstance(k, str) and k.strip():
                            keys[pid] = k.strip()
                break
            except Exception:
                pass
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
    q[ml] = {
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
    save_quarantine(scratch, q)

    # Atualiza model-control-plane.json atomicamente e reconstroi os 5 melhores por tier
    cp_path = scratch / "model-control-plane.json"
    rebuilt_tiers: dict[str, int] = {}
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
                tier_groups = _build_diverse_tier_ladders(auto_pool, vip_pool)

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
                tmp_cp = cp_path.with_suffix(".json.tmp")
                tmp_cp.write_text(json.dumps(cp, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
                tmp_cp.replace(cp_path)
                rebuilt_tiers = {k: len(v) for k, v in tier_groups.items()}
        except Exception:
            pass

    return {
        "ok": True,
        "model": mid,
        "provider": prov,
        "strikes": strikes,
        "until": until_iso,
        "rebuiltTiers": rebuilt_tiers,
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


def load_prod_24h() -> dict[str, dict[str, Any]]:
    db = _resolve_sessions_db()
    stats: dict[str, dict[str, Any]] = {}
    if not db.exists():
        return stats
    try:
        conn = sqlite3.connect(f"file:{db}?mode=ro", uri=True)
        cur = conn.cursor()
        cur.execute(
            """
            SELECT s.id, s.model_config_json
            FROM sessions s
            WHERE s.updated_at >= datetime('now', '-24 hours')
            """
        )
        sess_to_model: dict[str, str] = {}
        for sid, mjson in cur.fetchall():
            if not mjson:
                continue
            try:
                mj = json.loads(mjson)
                mname = str(mj.get("model_name") or mj.get("model") or "").strip()
            except Exception:
                continue
            if mname:
                sess_to_model[sid] = mname
                stats.setdefault(mname, {"turns24h": 0, "errorTurns24h": 0})
        if sess_to_model:
            placeholders = ",".join("?" for _ in sess_to_model)
            cur.execute(
                f"SELECT session_id, content_json FROM messages WHERE session_id IN ({placeholders}) AND role = 'assistant'",
                list(sess_to_model.keys()),
            )
            for sid, cjson in cur.fetchall():
                mname = sess_to_model.get(sid)
                if not mname:
                    continue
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


RADAR_LOOP_FLAGS = {"COMANDO_REPETIDO", "LOOP_SUSPEITO", "STALLED_THINKING"}


def load_radar_loop_penalties(
    scratch_dir: Path,
    sessions_db: Path | None = None,
    max_age_sec: float = 86400.0,
) -> dict[str, dict[str, Any]]:
    """Lê ~/.buzz/.scratch/goose-loop-radar.json e mapeia sessões em loop crítico ao modelo real via sessions.db."""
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
        max_rep = int(sess.get("max_repeticao_recente") or 0)
        if not severe_flags and not (sev == "critica" and max_rep >= 4):
            continue
        sid = str(sess.get("session_id") or "").strip()
        if not sid:
            continue
        flagged_sessions[sid] = {
            "session_id": sid,
            "agente": str(sess.get("agente") or ""),
            "flags": severe_flags or flags or ["LOOP_CRITICO"],
            "shells": int(sess.get("shells") or 0),
            "model": str(sess.get("modelo") or sess.get("model") or "").strip(),
            "provider": str(sess.get("provider") or "").strip(),
        }

    if not flagged_sessions:
        return {}

    missing_model_sids = [sid for sid, info in flagged_sessions.items() if not info["model"]]
    db = sessions_db if sessions_db is not None else _resolve_sessions_db()
    if missing_model_sids and db.exists():
        try:
            conn = sqlite3.connect(f"file:{db}?mode=ro", uri=True)
            cur = conn.cursor()
            placeholders = ",".join("?" for _ in missing_model_sids)
            cur.execute(
                f"SELECT id, model_config_json, provider_name FROM sessions WHERE id IN ({placeholders})",
                missing_model_sids,
            )
            for sid, mjson, prov_name in cur.fetchall():
                if sid not in flagged_sessions:
                    continue
                mname = ""
                if mjson:
                    try:
                        mj = json.loads(mjson)
                        mname = str(mj.get("model_name") or mj.get("model") or "").strip()
                    except Exception:
                        pass
                if mname:
                    flagged_sessions[sid]["model"] = mname
                if prov_name and not flagged_sessions[sid]["provider"]:
                    flagged_sessions[sid]["provider"] = str(prov_name).strip()
            conn.close()
        except Exception:
            pass

    by_model: dict[str, dict[str, Any]] = {}
    for sid, info in flagged_sessions.items():
        mid = info["model"]
        if not mid or mid.startswith("group/") or mid.startswith("tier/"):
            continue
        ml = mid.lower()
        prov = info["provider"] or "nexusmind_openai"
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


def reconcile_radar_loop_quarantines(
    buzz_dir: Path | None = None,
    sessions_db: Path | None = None,
    ttl_sec: float = 21600.0,
) -> dict[str, Any]:
    """Quarentena e rebaixa automaticamente modelos flagrados em loop crítico pelo Goose Loop Radar."""
    bdir = buzz_dir or _resolve_buzz_dir()
    scratch = bdir / ".scratch"
    penalties = load_radar_loop_penalties(scratch, sessions_db=sessions_db)
    if not penalties:
        return {"checked": 0, "quarantined": []}
    active_q = get_active_quarantined_keys(scratch)
    newly_quarantined: list[dict[str, Any]] = []
    for ml, info in penalties.items():
        if ml in active_q:
            continue
        res = demote_and_quarantine_model(
            model_id=info["model"],
            provider_id=info["provider"],
            reason=info["reason"],
            ttl_sec=ttl_sec,
            buzz_dir=bdir,
        )
        if res.get("ok"):
            newly_quarantined.append({
                "model": info["model"],
                "provider": info["provider"],
                "reason": info["reason"],
                "until": res.get("until"),
            })
    return {"checked": len(penalties), "quarantined": newly_quarantined}


def discover_models_from_4_apis(api_keys: dict[str, str], upstream_base: str = UPSTREAM_BASE) -> tuple[dict[str, dict[str, Any]], dict[str, dict[str, Any]]]:
    """Consulta GET /v1/models em paralelo nos 4 grupos e retorna (catalog_by_model, api_summary)."""
    ctx_ssl = _ssl_context() if upstream_base.startswith("https://") else None
    catalog: dict[str, dict[str, Any]] = {}
    api_summary: dict[str, dict[str, Any]] = {}

    def _fetch_group(gid: str, key: str) -> tuple[str, list[dict[str, Any]], str | None]:
        req = urllib.request.Request(
            f"{upstream_base.rstrip('/')}/v1/models",
            headers={"Authorization": f"Bearer {key}", "User-Agent": "NexusMindDiscovery/2.0"},
            method="GET",
        )
        try:
            with urllib.request.urlopen(req, timeout=15, context=ctx_ssl) as resp:
                body = json.loads(resp.read().decode("utf-8"))
                items = body.get("data") if isinstance(body, dict) else []
                return gid, items if isinstance(items, list) else [], None
        except Exception as exc:
            return gid, [], str(exc)[:140]

    with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
        futs = [pool.submit(_fetch_group, gid, key) for gid, key in api_keys.items()]
        for fut in concurrent.futures.as_completed(futs):
            gid, items, err = fut.result()
            api_summary[gid] = {
                "provider": gid,
                "platform": PLATFORM_BY_PROVIDER.get(gid, "openai"),
                "online": err is None,
                "rawCount": len(items),
                "error": err,
            }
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

    # Atribuição determinística do provedor canônico (evita race condition de as_completed)
    for mid, meta in catalog.items():
        provs = meta["providers"]
        ml = mid.lower()
        if "nexusmind_grok" in provs and "grok" in ml:
            meta["provider"] = "nexusmind_grok"
        elif "nexusmind_antigravity" in provs and (
            "gemini" in ml or "antigravity" in ml or "thinking" in ml or "gpt-oss" in ml
        ):
            meta["provider"] = "nexusmind_antigravity"
        elif "nexusmind_anthropic" in provs and "claude" in ml:
            meta["provider"] = "nexusmind_anthropic"
        elif "nexusmind_anthropic" in provs:
            meta["provider"] = "nexusmind_anthropic"
        elif "nexusmind_grok" in provs:
            meta["provider"] = "nexusmind_grok"
        elif "nexusmind_antigravity" in provs:
            meta["provider"] = "nexusmind_antigravity"
        else:
            meta["provider"] = provs[0]
    return catalog, api_summary


def probe_tool_calling(
    model_id: str,
    provider_id: str,
    api_key: str,
    upstream_base: str = UPSTREAM_BASE,
    timeout: float = 12.0,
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

    t0 = time.time()
    ctx_ssl = _ssl_context() if url.startswith("https://") else None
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
            "error": f"HTTP {err.code}: {err_txt}".strip(": "),
        }
    except Exception as exc:
        return {
            "online": False,
            "toolCallOk": False,
            "toolCallRate": 0.0,
            "schemaFidelity": 0.0,
            "latencyMs": int((time.time() - t0) * 1000),
            "error": str(exc)[:120],
        }


def score_for_tier(model_id: str, tier: str, latency_ms: int | None, calls: int, prod_pct: float | None) -> float:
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


def _build_diverse_tier_ladders(
    auto_pool: list[dict[str, Any]],
    vip_pool: list[dict[str, Any]],
) -> dict[str, list[dict[str, Any]]]:
    """Constrói escadas de failover garantindo diversidade de provedores e primários distintos entre tiers."""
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
            if ml not in used_primaries and fam not in used_families and (top_score - sc) <= 14.0:
                chosen_idx = idx
                break
        else:
            for idx, cand in enumerate(ladder):
                ml = str(cand["model"]).lower()
                sc = float(cand.get("score") or 0)
                if ml not in used_primaries and (top_score - sc) <= 14.0:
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

    frontier_ladder = _pick_tier(auto_pool, "tier3_frontier", 5)
    code_ladder = _pick_tier(auto_pool, "tier2_balanced", 5)
    reasoning_ladder = _pick_tier(auto_pool, "reasoning", 5)
    fast_ladder = _pick_tier(auto_pool, "tier1_fast", 5)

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


def run_discover_and_eval(
    buzz_dir: Path | None = None,
    upstream_base: str = UPSTREAM_BASE,
    max_models: int = 150,
    force: bool = False,
    workers: int = 6,
) -> dict[str, Any]:
    bdir = buzz_dir or _resolve_buzz_dir()
    scratch = bdir / ".scratch"
    scratch.mkdir(parents=True, exist_ok=True)
    cp_path = scratch / "model-control-plane.json"
    report_path = scratch / "router-discovery-report.json"

    api_keys = load_api_keys(bdir)
    blocked, vip, auto_overrides, auto_protect_anthropic, pol_raw = load_policy(scratch)
    usage_sample, nm_usage = load_nm_usage(scratch)
    prod_24h = load_prod_24h()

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

    catalog, api_summary = discover_models_from_4_apis(api_keys, upstream_base=upstream_base)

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

    # Intercala candidatos pelas 4 APIs para evitar que OpenAI monopolize o lote de testes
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
        prov_order = ["nexusmind_anthropic", "nexusmind_grok", "nexusmind_antigravity", "nexusmind_openai"]
        for p in list(by_prov_cands.keys()):
            if p not in prov_order:
                prov_order.append(p)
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

    now_ts = time.time()
    now_iso = datetime.now(timezone.utc).isoformat()
    evaluated_rows: list[dict[str, Any]] = []
    tested_now = 0
    reused_cached = 0

    def _eval_one(cand: dict[str, Any]) -> tuple[dict[str, Any], bool]:
        mid = cand["model"]
        ml = mid.lower()
        prov = cand["provider"]
        prev = prev_models.get(ml)
        if not force and prev and prev.get("evalApproved") and prev.get("online"):
            prev_ts = prev.get("testedAtTs") or 0
            if now_ts - float(prev_ts) < 21600:
                row = dict(prev)
                row["policyState"] = cand["policyState"]
                row["eligibleForAuto"] = bool(row.get("evalApproved") and cand["policyState"] == "auto")
                return row, False

        key = api_keys.get(prov) or next(iter(api_keys.values()))
        probe = probe_tool_calling(mid, prov, key, upstream_base=upstream_base)
        calls = cand["usageCalls"]
        prod = prod_24h.get(mid) or {}
        prod_pct = prod.get("successRate24hPct")

        tier_scores = {
            t: score_for_tier(mid, t, probe["latencyMs"], calls, prod_pct) if probe["toolCallOk"] else 0.0
            for t in ("geral", "tier1_fast", "tier2_balanced", "tier3_frontier", "reasoning", "decision")
        }
        eval_score = tier_scores["geral"]
        approved = bool(probe["online"] and probe["toolCallOk"] and eval_score >= 70.0)
        row = {
            "model": mid,
            "provider": prov,
            "group": prov,
            "platform": PLATFORM_BY_PROVIDER.get(prov, "openai"),
            "online": probe["online"],
            "evalApproved": approved,
            "toolCallOk": probe["toolCallOk"],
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
            "error": probe["error"],
            "testedAt": now_iso,
            "testedAtTs": now_ts,
        }
        return row, True

    with concurrent.futures.ThreadPoolExecutor(max_workers=max(1, min(6, workers))) as pool:
        futs = [pool.submit(_eval_one, c) for c in to_eval]
        for fut in concurrent.futures.as_completed(futs):
            row, was_tested = fut.result()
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

    active_quarantined = get_active_quarantined_keys(scratch, now_ts)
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

    tier_groups = _build_diverse_tier_ladders(auto_pool, vip_pool)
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

    tmp_cp = cp_path.with_suffix(".json.tmp")
    tmp_cp.write_text(json.dumps(cp_out, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    tmp_cp.replace(cp_path)

    # Relatório detalhado por API para a aba Roteador Local
    approved_by_prov: dict[str, int] = {}
    for r in approved_all:
        p = str(r.get("provider") or "nexusmind_openai")
        approved_by_prov[p] = approved_by_prov.get(p, 0) + 1
    for gid, info in api_summary.items():
        info["approvedCount"] = approved_by_prov.get(gid, 0)

    report = {
        "ok": True,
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
        "tierCounts": {k: len(v) for k, v in tier_groups.items()},
        "topApprovedAuto": [
            {"model": r["model"], "provider": r["provider"], "score": r["evalScore"], "latencyMs": r["latencyMs"]}
            for r in auto_pool[:15]
        ],
    }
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
) -> dict[str, Any]:
    """Roda teste real de qualificação (Tool-Calling + Schema JSON + Score >= 70) em 1 modelo
    e atualiza atomicamente model-control-plane.json + tierFallbackGroups + router-discovery-report.json.
    """
    mid = (model_id or "").strip()
    if not mid:
        return {"ok": False, "error": "model_id vazio"}

    prov = (provider_id or "nexusmind_openai").strip()
    if prov not in PLATFORM_BY_PROVIDER:
        prov = "nexusmind_openai"

    bdir = buzz_dir or _resolve_buzz_dir()
    scratch = bdir / ".scratch"
    scratch.mkdir(parents=True, exist_ok=True)
    cp_path = scratch / "model-control-plane.json"
    report_path = scratch / "router-discovery-report.json"

    api_keys = load_api_keys(bdir)
    key = api_keys.get(prov) or next((v for v in api_keys.values() if v), "")
    if not key:
        return {"ok": False, "model": mid, "provider": prov, "error": f"Chave de API ausente para {prov}"}

    blocked, vip, auto_overrides, auto_protect_anthropic, pol_raw = load_policy(scratch)
    usage_sample, nm_usage = load_nm_usage(scratch)
    prod_24h = load_prod_24h()

    ml = mid.lower()
    is_vip = (ml in vip and ml not in auto_overrides) or (
        auto_protect_anthropic and prov == "nexusmind_anthropic" and ml not in auto_overrides
    )
    policy_state = "vip" if is_vip else "auto"

    probe = probe_tool_calling(mid, prov, key, upstream_base=upstream_base, timeout=timeout)
    calls = int((nm_usage.get(mid) or {}).get("calls") or 0)
    prod = prod_24h.get(mid) or {}
    prod_pct = prod.get("successRate24hPct")

    tier_scores = {
        t: score_for_tier(mid, t, probe["latencyMs"], calls, prod_pct) if probe["toolCallOk"] else 0.0
        for t in ("geral", "tier1_fast", "tier2_balanced", "tier3_frontier", "reasoning", "decision")
    }
    eval_score = tier_scores["geral"]
    approved = bool(probe["online"] and probe["toolCallOk"] and eval_score >= 70.0)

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
        "error": probe["error"],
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
    active_quarantined = get_active_quarantined_keys(scratch, now_ts)
    approved_all = [
        r for r in all_rows
        if r.get("evalApproved")
        and r.get("online")
        and r["model"].lower() not in blocked
        and r["model"].lower() not in active_quarantined
    ]
    auto_pool = [r for r in approved_all if r.get("policyState") == "auto" and r["model"].lower() != "gpt-6.1-terra"]
    vip_pool = [r for r in approved_all if r.get("policyState") == "vip"]

    tier_groups = _build_diverse_tier_ladders(auto_pool, vip_pool)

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

    tmp_cp = cp_path.with_suffix(".json.tmp")
    tmp_cp.write_text(json.dumps(cp_out, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    tmp_cp.replace(cp_path)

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
        "error": probe["error"],
        "testedAt": now_iso,
    }


def main() -> int:
    parser = argparse.ArgumentParser(description="Descoberta e Eval de Tool-Calling nas 4 APIs do NexusMind")
    parser.add_argument("--max-models", type=int, default=80, help="Máximo de modelos ativos para testar (0 = todos)")
    parser.add_argument("--force", action="store_true", help="Ignora cache de 6h e retesta todos os candidatos")
    parser.add_argument("--workers", type=int, default=4, help="Concorrência máxima de sondas (default: 4)")
    parser.add_argument("--qualify-model", nargs=2, metavar=("MODEL", "PROVIDER"), help="Qualifica um único modelo para os Tiers")
    args = parser.parse_args()

    if args.qualify_model:
        res = qualify_single_model(args.qualify_model[0], args.qualify_model[1])
        print(json.dumps(res, indent=2, ensure_ascii=False))
        return 0 if res.get("ok") else 1

    res = run_discover_and_eval(max_models=args.max_models, force=args.force, workers=args.workers)
    print(json.dumps(res, indent=2, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
