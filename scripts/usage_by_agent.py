#!/usr/bin/env python3
"""T147 — Agregador de custo e latência por agente a partir de GET /api/v1/usage do NexusMind (Sub2API).

Zero dependências externas (apenas stdlib Python).
Suporta:
  - Leitura paginada de `GET /api/v1/usage` com token Bearer (`--token`, `NEXUSMIND_TOKEN` ou sessão local)
  - Leitura offline de fixture/JSON local (`--input`)
  - Função pura `aggregate_usage_by_agent(logs)` com paridade exata com `src/services/usage-by-agent.ts`
"""
from __future__ import annotations

import argparse
import json
import math
import os
import ssl
import sys
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path
from typing import Any, Iterable

DEFAULT_BASE_URL = "https://nexusmind.digital"
SESSION_ID_PREFIX = "buzz-agent:"
UNATTRIBUTED_AGENT = "não atribuído"


def _ssl_context() -> ssl.SSLContext | None:
    script_dir = str(Path(__file__).resolve().parent)
    if script_dir not in sys.path:
        sys.path.insert(0, script_dir)
    from tls_context import build_ssl_context
    return build_ssl_context()


def extract_agent_from_session_id(session_id: Any) -> str:
    """Extrai o slug do agente de `buzz-agent:<slug>` ou `buzz-agent:<slug>:<client_session>`.

    Logs sem `session_id` ou sem prefixo `buzz-agent:` retornam `"não atribuído"`.
    """
    if not isinstance(session_id, str):
        return UNATTRIBUTED_AGENT
    raw = session_id.strip()
    if not raw or not raw.lower().startswith(SESSION_ID_PREFIX):
        return UNATTRIBUTED_AGENT
    rest = raw[len(SESSION_ID_PREFIX) :]
    slug = rest.split(":", 1)[0].strip().lower()
    return slug if slug else UNATTRIBUTED_AGENT


def compute_percentile(values: list[float], p: float) -> float | None:
    """Calcula percentil nearest-rank determinístico (paridade exata com TypeScript)."""
    if not values:
        return None
    ordered = sorted(values)
    n = len(ordered)
    idx = max(0, min(n - 1, math.ceil((p / 100.0) * n) - 1))
    val = ordered[idx]
    return int(val) if float(val).is_integer() else round(float(val), 3)


def _to_nonneg_int(value: Any) -> int:
    if value is None or isinstance(value, bool):
        return 0
    try:
        num = int(float(value))
        return num if num > 0 else 0
    except (TypeError, ValueError):
        return 0


def _to_nonneg_float(value: Any) -> float:
    if value is None or isinstance(value, bool):
        return 0.0
    try:
        num = float(value)
        return num if math.isfinite(num) and num > 0.0 else 0.0
    except (TypeError, ValueError):
        return 0.0


def _to_optional_ms(value: Any) -> float | None:
    if value is None or isinstance(value, bool):
        return None
    try:
        num = float(value)
        if not math.isfinite(num) or num < 0.0:
            return None
        return num
    except (TypeError, ValueError):
        return None


def is_error_log(entry: dict[str, Any]) -> bool:
    """Identifica se um registro de uso representa erro (suporta status_code/http_status/status/error/is_error)."""
    if not isinstance(entry, dict):
        return False
    if entry.get("is_error") is True:
        return True
    err_val = entry.get("error")
    if isinstance(err_val, str) and err_val.strip():
        return True
    if isinstance(err_val, dict) and len(err_val) > 0:
        return True
    status_str = str(entry.get("status") or "").strip().lower()
    if status_str in ("error", "failed", "failure"):
        return True
    for code_key in ("status_code", "http_status"):
        raw_code = entry.get(code_key)
        if raw_code is not None and not isinstance(raw_code, bool):
            try:
                if int(raw_code) >= 400:
                    return True
            except (TypeError, ValueError):
                pass
    return False


def _new_bucket() -> dict[str, Any]:
    return {
        "requests": 0,
        "error_count": 0,
        "input_tokens": 0,
        "output_tokens": 0,
        "cache_creation_tokens": 0,
        "cache_read_tokens": 0,
        "actual_cost": 0.0,
        "total_cost": 0.0,
        "durations": [],
        "first_tokens": [],
    }


def _accumulate(bucket: dict[str, Any], entry: dict[str, Any]) -> None:
    bucket["requests"] += 1
    if is_error_log(entry):
        bucket["error_count"] += 1

    bucket["input_tokens"] += _to_nonneg_int(entry.get("input_tokens"))
    bucket["output_tokens"] += _to_nonneg_int(entry.get("output_tokens"))
    bucket["cache_creation_tokens"] += _to_nonneg_int(entry.get("cache_creation_tokens"))
    bucket["cache_read_tokens"] += _to_nonneg_int(entry.get("cache_read_tokens"))
    bucket["actual_cost"] += _to_nonneg_float(entry.get("actual_cost"))
    bucket["total_cost"] += _to_nonneg_float(entry.get("total_cost"))

    dur = _to_optional_ms(entry.get("duration_ms"))
    if dur is not None:
        bucket["durations"].append(dur)
    ft = _to_optional_ms(entry.get("first_token_ms"))
    if ft is not None:
        bucket["first_tokens"].append(ft)


def _finalize_bucket(bucket: dict[str, Any], agent: str | None = None) -> dict[str, Any]:
    reqs = bucket["requests"]
    errs = bucket["error_count"]
    cache_total = bucket["cache_creation_tokens"] + bucket["cache_read_tokens"]
    total_tokens = bucket["input_tokens"] + bucket["output_tokens"] + cache_total
    out: dict[str, Any] = {
        "requests": reqs,
        "error_count": errs,
        "error_rate": round(errs / reqs, 6) if reqs > 0 else 0.0,
        "tokens": {
            "input": bucket["input_tokens"],
            "output": bucket["output_tokens"],
            "cache_creation": bucket["cache_creation_tokens"],
            "cache_read": bucket["cache_read_tokens"],
            "cache": cache_total,
            "total": total_tokens,
        },
        "actual_cost": round(bucket["actual_cost"], 6),
        "total_cost": round(bucket["total_cost"], 6),
        "duration_ms": {
            "p50": compute_percentile(bucket["durations"], 50),
            "p95": compute_percentile(bucket["durations"], 95),
        },
        "first_token_ms": {
            "p50": compute_percentile(bucket["first_tokens"], 50),
            "p95": compute_percentile(bucket["first_tokens"], 95),
        },
    }
    if agent is not None:
        return {"agent": agent, **out}
    return out


def aggregate_usage_by_agent(logs: Iterable[dict[str, Any]]) -> dict[str, Any]:
    """Agrega lista de UsageLogs do Sub2API por agente (`session_id` com prefixo `buzz-agent:`)."""
    buckets: dict[str, dict[str, Any]] = {}
    overall = _new_bucket()
    attributed_requests = 0
    unattributed_requests = 0

    for entry in logs:
        if not isinstance(entry, dict):
            continue
        agent = extract_agent_from_session_id(entry.get("session_id"))
        if agent == UNATTRIBUTED_AGENT:
            unattributed_requests += 1
        else:
            attributed_requests += 1

        bucket = buckets.setdefault(agent, _new_bucket())
        _accumulate(bucket, entry)
        _accumulate(overall, entry)

    agents = [_finalize_bucket(b, agent=name) for name, b in buckets.items()]
    agents.sort(key=lambda item: (-item["actual_cost"], -item["requests"], item["agent"]))

    totals = _finalize_bucket(overall)
    totals["attributed_requests"] = attributed_requests
    totals["unattributed_requests"] = unattributed_requests

    return {
        "agents": agents,
        "totals": totals,
    }


def _resolve_usage_endpoint(base_url: str) -> str:
    clean = (base_url or DEFAULT_BASE_URL).strip().rstrip("/")
    if clean.endswith("/usage"):
        return clean
    if clean.endswith("/api/v1"):
        return f"{clean}/usage"
    return f"{clean}/api/v1/usage"


def _load_default_token() -> str:
    for env_key in ("NEXUSMIND_TOKEN", "NEXUSMIND_ACCESS_TOKEN", "NEXUSMIND_JWT"):
        val = (os.environ.get(env_key) or "").strip()
        if val:
            return val
    for candidate in (
        Path("/Users/heltonfraga/.buzz/.nexusmind_auth_session.json"),
        Path.home() / ".buzz" / ".nexusmind_auth_session.json",
    ):
        if candidate.exists():
            try:
                data = json.loads(candidate.read_text(encoding="utf-8"))
                tok = (
                    data.get("access_token")
                    or data.get("token")
                    or (data.get("token_data") or {}).get("access_token")
                )
                if isinstance(tok, str) and tok.strip():
                    return tok.strip()
            except Exception:
                pass
    return ""


def fetch_usage_logs(
    base_url: str = DEFAULT_BASE_URL,
    token: str = "",
    start_date: str = "",
    end_date: str = "",
    timezone: str = "",
    model: str = "",
    api_key_id: int | None = None,
    group_id: int | None = None,
    page_size: int = 100,
    max_pages: int = 100,
    timeout: float = 15.0,
) -> list[dict[str, Any]]:
    """Lê `GET /api/v1/usage` paginado no Sub2API e retorna a lista concatenada de UsageLogs."""
    endpoint = _resolve_usage_endpoint(base_url)
    eff_page_size = max(1, min(1000, int(page_size)))
    eff_max_pages = max(1, int(max_pages))
    ctx_ssl = _ssl_context() if endpoint.startswith("https://") else None

    all_items: list[dict[str, Any]] = []
    page = 1

    while page <= eff_max_pages:
        params: dict[str, str] = {
            "page": str(page),
            "page_size": str(eff_page_size),
        }
        if start_date:
            params["start_date"] = start_date
        if end_date:
            params["end_date"] = end_date
        if timezone:
            params["timezone"] = timezone
        if model:
            params["model"] = model
        if api_key_id is not None:
            params["api_key_id"] = str(api_key_id)
        if group_id is not None:
            params["group_id"] = str(group_id)

        url = f"{endpoint}?{urllib.parse.urlencode(params)}"
        headers = {
            "Accept": "application/json",
            "User-Agent": "NexusMindUsageByAgent/1.0",
        }
        if token:
            headers["Authorization"] = f"Bearer {token}"

        req = urllib.request.Request(url, headers=headers, method="GET")
        with urllib.request.urlopen(req, timeout=timeout, context=ctx_ssl) as resp:
            raw = resp.read().decode("utf-8", errors="replace")
            payload = json.loads(raw)

        # Envelope Sub2API: {"code": 0, "message": "success", "data": {"items": [...], "total": N, "pages": K}}
        data = payload.get("data") if isinstance(payload, dict) and isinstance(payload.get("data"), dict) else payload
        if not isinstance(data, dict):
            break
        items = data.get("items")
        if not isinstance(items, list) or len(items) == 0:
            break

        for it in items:
            if isinstance(it, dict):
                all_items.append(it)

        total_pages = int(data.get("pages") or 0)
        total_items = int(data.get("total") or 0)
        if total_pages > 0 and page >= total_pages:
            break
        if total_items > 0 and len(all_items) >= total_items:
            break
        if len(items) < eff_page_size and total_pages == 0:
            break
        page += 1

    return all_items


def _load_logs_from_file(path: Path) -> list[dict[str, Any]]:
    raw = json.loads(path.read_text(encoding="utf-8"))
    if isinstance(raw, list):
        return [x for x in raw if isinstance(x, dict)]
    if isinstance(raw, dict):
        if isinstance(raw.get("items"), list):
            return [x for x in raw["items"] if isinstance(x, dict)]
        data = raw.get("data")
        if isinstance(data, dict) and isinstance(data.get("items"), list):
            return [x for x in data["items"] if isinstance(x, dict)]
    raise ValueError(f"Formato JSON não suportado em {path}")


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(
        description="Agrega uso, custo e latência por agente a partir de GET /api/v1/usage do NexusMind."
    )
    parser.add_argument("--base-url", default=os.environ.get("NEXUSMIND_BASE_URL", DEFAULT_BASE_URL))
    parser.add_argument("--token", default="", help="Bearer token (fallback: NEXUSMIND_TOKEN ou sessão local)")
    parser.add_argument("--input", default="", help="Arquivo JSON local com logs de uso (modo offline)")
    parser.add_argument("--start-date", default="", help="Data inicial YYYY-MM-DD")
    parser.add_argument("--end-date", default="", help="Data final YYYY-MM-DD")
    parser.add_argument("--timezone", default="", help="Timezone IANA opcional")
    parser.add_argument("--model", default="", help="Filtrar por modelo")
    parser.add_argument("--api-key-id", type=int, default=None, help="Filtrar por api_key_id")
    parser.add_argument("--group-id", type=int, default=None, help="Filtrar por group_id")
    parser.add_argument("--page-size", type=int, default=100, help="Itens por página (1..1000)")
    parser.add_argument("--max-pages", type=int, default=100, help="Limite de páginas a buscar")
    parser.add_argument("--timeout", type=float, default=15.0, help="Timeout HTTP por página em segundos")
    parser.add_argument("--compact", action="store_true", help="Imprime JSON compacto em uma linha")
    args = parser.parse_args(argv)

    try:
        if args.input:
            logs = _load_logs_from_file(Path(args.input))
        else:
            token = (args.token or "").strip() or _load_default_token()
            if not token:
                print(
                    json.dumps(
                        {
                            "error": "Token de autenticação ausente. Informe --token, NEXUSMIND_TOKEN ou --input.",
                        },
                        ensure_ascii=False,
                    ),
                    file=sys.stderr,
                )
                return 2
            logs = fetch_usage_logs(
                base_url=args.base_url,
                token=token,
                start_date=args.start_date,
                end_date=args.end_date,
                timezone=args.timezone,
                model=args.model,
                api_key_id=args.api_key_id,
                group_id=args.group_id,
                page_size=args.page_size,
                max_pages=args.max_pages,
                timeout=args.timeout,
            )

        report = aggregate_usage_by_agent(logs)
        indent = None if args.compact else 2
        print(json.dumps(report, indent=indent, ensure_ascii=False))
        return 0
    except urllib.error.HTTPError as err:
        body = err.read().decode("utf-8", errors="replace") if hasattr(err, "read") else ""
        print(
            json.dumps({"error": f"HTTP {err.code}", "detail": body[:300]}, ensure_ascii=False),
            file=sys.stderr,
        )
        return 1
    except Exception as exc:
        print(json.dumps({"error": str(exc)}, ensure_ascii=False), file=sys.stderr)
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
