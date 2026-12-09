import { isMcpToken } from "./nexusmind-api";
// ─────────────────────────────────────────────────────────────────────────────
// T149 — Channel Monitor V2 Client (Sub2API /api/v1/channel-monitor-v2/*)
// Arquivo isolado (NÃO edita nexusmind-api.ts da T145).
// Consome dimensões, snapshot, modelos, matriz canal × modelo e erros via
// ctx.host.request com Authorization: Bearer <token>, retornando estado honesto
// { status: "live" | "stale" | "error" | "empty", data, fetched_at, error? }.
// ─────────────────────────────────────────────────────────────────────────────

import type { Context } from "@buzz/author";
import type { QualityProbeResult } from "./quality-bench";

export const CHANNEL_MONITOR_DEFAULT_BASE_URL = "https://nexusmind.digital/api/v1";
export const CHANNEL_MONITOR_CACHE_PREFIX = "nexusmind_channel_monitor_v2_cache:";

export type ChannelMonitorV2Range = "90m" | "24h" | "7d" | "30d";

export const CHANNEL_MONITOR_RANGES: Array<{ value: ChannelMonitorV2Range; label: string }> = [
  { value: "90m", label: "90 min" },
  { value: "24h", label: "24 h" },
  { value: "7d", label: "7 dias" },
  { value: "30d", label: "30 dias" },
];

export type ChannelMonitorV2GroupBy =
  | "platform"
  | "platform_group"
  | "platform_model"
  | "platform_group_model";

export interface ChannelMonitorV2FilterParams {
  range?: ChannelMonitorV2Range;
  platforms?: string[];
  models?: string[];
  group_ids?: number[];
}

export interface ChannelMonitorV2Latency {
  sample_count: number;
  p50_ms: number | null;
  p90_ms: number | null;
  p95_ms: number | null;
  avg_ms: number | null;
}

export interface ChannelMonitorV2Metric {
  success_requests: number;
  error_requests: number;
  request_count: number;
  input_tokens: number;
  output_tokens: number;
  cache_creation_tokens: number;
  cache_read_tokens: number;
  token_count: number;
  rpm: number;
  tpm: number;
  error_rate: number;
  success_rate: number;
  cache_rate: number;
  cache_rate_numerator: number;
  cache_rate_denominator: number;
  ttft: ChannelMonitorV2Latency;
  duration: ChannelMonitorV2Latency;
  upstream_affected_requests?: number | null;
  upstream_attempt_count?: number | null;
}

export interface ChannelMonitorV2HealthThresholds {
  minimum_sample: number;
  warning_error_rate: number;
  critical_error_rate: number;
  target_ttft_ms: number;
  warning_ttft_ms: number;
  critical_ttft_ms: number;
  warning_cache_rate: number;
  critical_cache_rate: number;
  error_weight: number;
  ttft_weight: number;
  cache_weight: number;
}

export type ChannelMonitorHealthBand = "healthy" | "warning" | "critical" | "unknown";

export interface ChannelMonitorV2Health {
  overall: ChannelMonitorHealthBand | string;
  error_rate: ChannelMonitorHealthBand | string;
  ttft: ChannelMonitorHealthBand | string;
  cache: ChannelMonitorHealthBand | string;
  score?: number | null;
  error_rate_score?: number | null;
  ttft_score?: number | null;
  cache_score?: number | null;
  minimum_sample: number;
  thresholds: ChannelMonitorV2HealthThresholds;
}

export interface ChannelMonitorV2Bootstrap {
  active: boolean;
  progress_percent: number;
  covered_from?: string;
  target_start?: string;
}

export interface ChannelMonitorV2Coverage {
  requested_start: string;
  requested_end: string;
  coverage_start: string;
  data_through: string;
  computed_at: string;
  aggregation_lag_seconds: number;
  coverage_complete: boolean;
  bucket_seconds: number;
  bootstrap?: ChannelMonitorV2Bootstrap | null;
}

export interface ChannelMonitorV2TrendPoint {
  bucket_start: string;
  metrics: ChannelMonitorV2Metric;
  health: ChannelMonitorV2Health;
}

export interface ChannelMonitorV2PlatformConfig {
  platform: string;
  enabled: boolean;
  models?: string[] | null;
}

export interface ChannelMonitorV2Config {
  version: number;
  enabled: boolean;
  refresh_interval_seconds: number;
  platforms: ChannelMonitorV2PlatformConfig[];
  group_ids?: number[] | null;
  health_thresholds: ChannelMonitorV2HealthThresholds;
  ignored_error_categories?: string[] | null;
  updated_at: string;
  updated_by?: number | null;
}

export interface ChannelMonitorV2Snapshot {
  config: ChannelMonitorV2Config;
  coverage: ChannelMonitorV2Coverage;
  metrics: ChannelMonitorV2Metric;
  health: ChannelMonitorV2Health;
  trend: ChannelMonitorV2TrendPoint[];
}

export interface ChannelMonitorV2Dimension {
  value: string;
  label: string;
  platform?: string;
  request_count: number;
}

export interface ChannelMonitorV2GroupDimension {
  id: number;
  name: string;
  platform?: string;
  request_count: number;
}

export interface ChannelMonitorV2Dimensions {
  platforms: ChannelMonitorV2Dimension[];
  groups: ChannelMonitorV2GroupDimension[];
  models: ChannelMonitorV2Dimension[];
}

export interface ChannelMonitorV2ModelRow {
  platform: string;
  model: string;
  metrics: ChannelMonitorV2Metric;
  health: ChannelMonitorV2Health;
}

export interface ChannelMonitorV2MatrixRow {
  platform: string;
  group_id?: number | null;
  group_name?: string;
  model?: string;
  metrics: ChannelMonitorV2Metric;
  health: ChannelMonitorV2Health;
  buckets: ChannelMonitorV2TrendPoint[];
}

export interface ChannelMonitorV2Matrix {
  group_by: ChannelMonitorV2GroupBy;
  coverage: ChannelMonitorV2Coverage;
  items: ChannelMonitorV2MatrixRow[];
}

export interface ChannelMonitorV2ErrorDetail {
  platform?: string;
  model?: string;
  error_type?: string;
  status_code?: number;
  upstream_status_code?: number;
  message?: string;
  count: number;
}

export interface ChannelMonitorV2ErrorRow {
  category: string;
  count: number;
  rate: number;
  details?: ChannelMonitorV2ErrorDetail[];
  ignored: boolean;
}

export interface ChannelMonitorV2List<T> {
  coverage: ChannelMonitorV2Coverage;
  items: T[];
}

export type ChannelMonitorDataStatus = "live" | "stale" | "error" | "empty";

export interface ChannelMonitorState<T> {
  status: ChannelMonitorDataStatus;
  data: T | null;
  fetched_at: string;
  http_status?: number;
  error?: string;
  source: "channel-monitor-v2" | "cache" | "none";
}

export interface ChannelMonitorRequestOptions {
  baseUrl?: string;
  timeoutMs?: number;
  useCache?: boolean;
  now?: () => Date;
}

export interface ChannelMonitorBundle {
  dimensions: ChannelMonitorState<ChannelMonitorV2Dimensions>;
  snapshot: ChannelMonitorState<ChannelMonitorV2Snapshot>;
  models: ChannelMonitorState<ChannelMonitorV2List<ChannelMonitorV2ModelRow>>;
  matrix: ChannelMonitorState<ChannelMonitorV2Matrix>;
  errors: ChannelMonitorState<ChannelMonitorV2List<ChannelMonitorV2ErrorRow>>;
}

export interface MergedQualityModelRow {
  key: string;
  platform: string;
  model: string;
  availabilityPct: number | null;
  errorRatePct: number | null;
  ttftP50Ms: number | null;
  ttftP95Ms: number | null;
  durationP50Ms: number | null;
  durationP95Ms: number | null;
  healthBand: ChannelMonitorHealthBand | string;
  healthScore: number | null;
  hasGatewayData: boolean;
  bench: QualityProbeResult | null;
}

export interface ChannelModelMatrixGrid {
  channels: string[];
  models: string[];
  cells: Record<string, Record<string, ChannelMonitorV2MatrixRow>>;
}

export function buildChannelMonitorQuery(
  filter?: ChannelMonitorV2FilterParams,
  groupBy?: ChannelMonitorV2GroupBy
): string {
  const params = new URLSearchParams();
  if (filter?.range) {
    params.set("range", filter.range);
  }
  if (filter?.platforms && filter.platforms.length > 0) {
    const clean = filter.platforms.map((p) => p.trim()).filter(Boolean);
    if (clean.length > 0) params.set("platform", clean.join(","));
  }
  if (filter?.models && filter.models.length > 0) {
    const clean = filter.models.map((m) => m.trim()).filter(Boolean);
    if (clean.length > 0) params.set("model", clean.join(","));
  }
  if (filter?.group_ids && filter.group_ids.length > 0) {
    const clean = filter.group_ids.filter((id) => Number.isInteger(id) && id > 0);
    if (clean.length > 0) params.set("group_id", clean.join(","));
  }
  if (groupBy) {
    params.set("group_by", groupBy);
  }
  const qs = params.toString();
  return qs ? `?${qs}` : "";
}

interface CachedEntry<T> {
  data: T;
  fetched_at: string;
}

function readCache<T>(cacheKey: string): CachedEntry<T> | null {
  try {
    const raw = (globalThis as any)?.localStorage?.getItem?.(cacheKey);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === "object" && "data" in parsed && typeof parsed.fetched_at === "string") {
      return parsed as CachedEntry<T>;
    }
    return null;
  } catch {
    return null;
  }
}

function writeCache<T>(cacheKey: string, data: T, fetchedAt: string): void {
  try {
    (globalThis as any)?.localStorage?.setItem?.(
      cacheKey,
      JSON.stringify({ data, fetched_at: fetchedAt })
    );
  } catch {}
}

function unwrapSub2ApiPayload<T>(rawBody: string): { ok: true; data: T } | { ok: false; error: string } {
  if (!rawBody || !rawBody.trim()) {
    return { ok: false, error: "Resposta vazia do gateway" };
  }
  let parsed: any;
  try {
    parsed = JSON.parse(rawBody);
  } catch {
    return { ok: false, error: "JSON inválido retornado pelo gateway" };
  }
  if (parsed && typeof parsed === "object" && "code" in parsed) {
    if (parsed.code !== 0) {
      const msg = parsed.message || parsed.reason || `Erro API (code=${parsed.code})`;
      return { ok: false, error: String(msg) };
    }
    return { ok: true, data: parsed.data as T };
  }
  return { ok: true, data: parsed as T };
}

async function requestChannelMonitorEndpoint<T>(
  ctx: Context | null | undefined,
  token: string,
  endpoint: "dimensions" | "snapshot" | "models" | "matrix" | "errors",
  query: string,
  isEmpty: (data: T) => boolean,
  opts?: ChannelMonitorRequestOptions
): Promise<ChannelMonitorState<T>> {
  const nowIso = (opts?.now ? opts.now() : new Date()).toISOString();
  const baseUrl = (opts?.baseUrl || CHANNEL_MONITOR_DEFAULT_BASE_URL).replace(/\/+$/, "");
  const url = `${baseUrl}/channel-monitor-v2/${endpoint}${query}`;
  const useCache = opts?.useCache !== false;
  const cacheKey = `${CHANNEL_MONITOR_CACHE_PREFIX}${endpoint}${query}`;

  const fallbackStaleOrError = (errorMsg: string, httpStatus?: number): ChannelMonitorState<T> => {
    if (useCache) {
      const cached = readCache<T>(cacheKey);
      if (cached && cached.data !== null && cached.data !== undefined) {
        return {
          status: "stale",
          data: cached.data,
          fetched_at: cached.fetched_at,
          http_status: httpStatus,
          error: errorMsg,
          source: "cache",
        };
      }
    }
    return {
      status: "error",
      data: null,
      fetched_at: nowIso,
      http_status: httpStatus,
      error: errorMsg,
      source: "none",
    };
  };

  const cleanToken = String(token || "").trim();
  if (!cleanToken) {
    return fallbackStaleOrError("Token de autenticação ausente");
  }

  const host = (ctx as any)?.host;
  if (!host || typeof host.request !== "function") {
    return fallbackStaleOrError("ctx.host.request indisponível neste runtime");
  }

  try {
    const res = await host.request({
      url,
      method: "GET",
      headers: {
        Authorization: `Bearer ${cleanToken}`,
        Accept: "application/json",
        "User-Agent": "BuzzDesktop/NexusMindQualityV2",
      },
      timeoutMs: opts?.timeoutMs ?? 12000,
    });

    const httpStatus = Number(res?.status || 0);
    const bodyText = typeof res?.body === "string" ? res.body : "";

    if (httpStatus < 200 || httpStatus >= 300) {
      let apiMsg = `HTTP ${httpStatus || "ERR"}`;
      try {
        const errJson = bodyText ? JSON.parse(bodyText) : null;
        const detail = errJson?.message || errJson?.error?.message || errJson?.reason;
        if (detail) apiMsg = `HTTP ${httpStatus}: ${String(detail)}`;
      } catch {}
      return fallbackStaleOrError(apiMsg, httpStatus || undefined);
    }

    const unwrapped = unwrapSub2ApiPayload<T>(bodyText);
    if (!unwrapped.ok) {
      return fallbackStaleOrError(unwrapped.error, httpStatus);
    }

    const payload = unwrapped.data;
    if (payload === null || payload === undefined || isEmpty(payload)) {
      return {
        status: "empty",
        data: payload ?? null,
        fetched_at: nowIso,
        http_status: httpStatus,
        source: "channel-monitor-v2",
      };
    }

    if (useCache) {
      writeCache(cacheKey, payload, nowIso);
    }

    return {
      status: "live",
      data: payload,
      fetched_at: nowIso,
      http_status: httpStatus,
      source: "channel-monitor-v2",
    };
  } catch (err: any) {
    const msg = err?.message ? String(err.message) : String(err || "Falha de rede");
    return fallbackStaleOrError(msg);
  }
}

function isSnapshotEmpty(s: ChannelMonitorV2Snapshot): boolean {
  if (!s || typeof s !== "object") return true;
  const hasTrend = Array.isArray(s.trend) && s.trend.length > 0;
  const m = s.metrics;
  const hasRates =
    typeof m?.success_rate === "number" &&
    (m.success_rate > 0 || (typeof m.error_rate === "number" && m.error_rate > 0));
  const hasLatency =
    m?.ttft?.p50_ms !== null && m?.ttft?.p50_ms !== undefined ||
    m?.duration?.p50_ms !== null && m?.duration?.p50_ms !== undefined;
  const hasHealthScore = s.health?.score !== null && s.health?.score !== undefined;
  return !hasTrend && !hasRates && !hasLatency && !hasHealthScore;
}

export async function fetchChannelMonitorDimensions(
  ctx: Context | null | undefined,
  token: string,
  filter?: ChannelMonitorV2FilterParams,
  opts?: ChannelMonitorRequestOptions
): Promise<ChannelMonitorState<ChannelMonitorV2Dimensions>> {
  const query = buildChannelMonitorQuery(filter);
  return requestChannelMonitorEndpoint<ChannelMonitorV2Dimensions>(
    ctx,
    token,
    "dimensions",
    query,
    (d) =>
      (!Array.isArray(d?.platforms) || d.platforms.length === 0) &&
      (!Array.isArray(d?.groups) || d.groups.length === 0) &&
      (!Array.isArray(d?.models) || d.models.length === 0),
    opts
  );
}

export async function fetchChannelMonitorSnapshot(
  ctx: Context | null | undefined,
  token: string,
  filter?: ChannelMonitorV2FilterParams,
  opts?: ChannelMonitorRequestOptions
): Promise<ChannelMonitorState<ChannelMonitorV2Snapshot>> {
  const query = buildChannelMonitorQuery(filter);
  return requestChannelMonitorEndpoint<ChannelMonitorV2Snapshot>(
    ctx,
    token,
    "snapshot",
    query,
    isSnapshotEmpty,
    opts
  );
}

export async function fetchChannelMonitorModels(
  ctx: Context | null | undefined,
  token: string,
  filter?: ChannelMonitorV2FilterParams,
  opts?: ChannelMonitorRequestOptions
): Promise<ChannelMonitorState<ChannelMonitorV2List<ChannelMonitorV2ModelRow>>> {
  const query = buildChannelMonitorQuery(filter);
  return requestChannelMonitorEndpoint<ChannelMonitorV2List<ChannelMonitorV2ModelRow>>(
    ctx,
    token,
    "models",
    query,
    (list) => !Array.isArray(list?.items) || list.items.length === 0,
    opts
  );
}

export async function fetchChannelMonitorMatrix(
  ctx: Context | null | undefined,
  token: string,
  filter?: ChannelMonitorV2FilterParams,
  groupBy: ChannelMonitorV2GroupBy = "platform_model",
  opts?: ChannelMonitorRequestOptions
): Promise<ChannelMonitorState<ChannelMonitorV2Matrix>> {
  const query = buildChannelMonitorQuery(filter, groupBy);
  return requestChannelMonitorEndpoint<ChannelMonitorV2Matrix>(
    ctx,
    token,
    "matrix",
    query,
    (m) => !Array.isArray(m?.items) || m.items.length === 0,
    opts
  );
}

export async function fetchChannelMonitorErrors(
  ctx: Context | null | undefined,
  token: string,
  filter?: ChannelMonitorV2FilterParams,
  opts?: ChannelMonitorRequestOptions
): Promise<ChannelMonitorState<ChannelMonitorV2List<ChannelMonitorV2ErrorRow>>> {
  const query = buildChannelMonitorQuery(filter);
  return requestChannelMonitorEndpoint<ChannelMonitorV2List<ChannelMonitorV2ErrorRow>>(
    ctx,
    token,
    "errors",
    query,
    (list) => !Array.isArray(list?.items) || list.items.length === 0,
    opts
  );
}

export async function fetchChannelMonitorBundle(
  ctx: Context | null | undefined,
  token: string,
  filter?: ChannelMonitorV2FilterParams,
  groupBy: ChannelMonitorV2GroupBy = "platform_model",
  opts?: ChannelMonitorRequestOptions
): Promise<ChannelMonitorBundle> {
  // O token do OAuth do MCP não vale nas rotas REST do channel-monitor-v2 (o
  // middleware JWT recusa com 401) e o catálogo MCP não expõe o monitor. Em vez
  // de mostrar "Invalid token", a aba Qualidade fica só com o benchmark local.
  if (isMcpToken(token)) {
    const nowIso = (opts?.now ? opts.now() : new Date()).toISOString();
    const empty = { status: "empty", data: null, fetched_at: nowIso, source: "none" } as ChannelMonitorState<any>;
    return { dimensions: empty, snapshot: empty, models: empty, matrix: empty, errors: empty };
  }
  const [dimensions, snapshot, models, matrix, errors] = await Promise.all([
    fetchChannelMonitorDimensions(ctx, token, filter, opts),
    fetchChannelMonitorSnapshot(ctx, token, filter, opts),
    fetchChannelMonitorModels(ctx, token, filter, opts),
    fetchChannelMonitorMatrix(ctx, token, filter, groupBy, opts),
    fetchChannelMonitorErrors(ctx, token, filter, opts),
  ]);
  return { dimensions, snapshot, models, matrix, errors };
}

// ─────────────────────────────────────────────────────────────────────────────
// NORMALIZAÇÃO, FORMATAÇÃO HONESTA E JUNÇÃO COM BENCHMARK DE TOOL-CALLING
// ─────────────────────────────────────────────────────────────────────────────

export function rateToPercent(rate: number | null | undefined): number | null {
  if (typeof rate !== "number" || !Number.isFinite(rate)) return null;
  // Sub2API envia taxas em [0, 1]; protege se algum payload já vier em 0..100
  const pct = rate <= 1 && rate >= 0 ? rate * 100 : rate;
  return Math.max(0, Math.min(100, pct));
}

export function formatAvailabilityPct(successRate: number | null | undefined): string {
  const pct = rateToPercent(successRate);
  if (pct === null) return "—";
  return `${pct.toFixed(1)}%`;
}

export function formatErrorRatePct(errorRate: number | null | undefined): string {
  const pct = rateToPercent(errorRate);
  if (pct === null) return "—";
  return `${pct.toFixed(2)}%`;
}

export function formatLatencyMs(ms: number | null | undefined): string {
  if (typeof ms !== "number" || !Number.isFinite(ms)) return "—";
  if (ms >= 1000) return `${(ms / 1000).toFixed(2)}s`;
  return `${Math.round(ms)}ms`;
}

export function formatRelativeAge(isoTimestamp: string | null | undefined, nowMs = Date.now()): string {
  if (!isoTimestamp) return "—";
  const parsed = Date.parse(isoTimestamp);
  if (!Number.isFinite(parsed)) return "—";
  const diffSec = Math.max(0, Math.floor((nowMs - parsed) / 1000));
  if (diffSec < 10) return "agora";
  if (diffSec < 60) return `há ${diffSec}s`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `há ${diffMin}min`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `há ${diffHours}h`;
  const diffDays = Math.floor(diffHours / 24);
  return `há ${diffDays}d`;
}

export function mergeModelsWithQualityBench(
  monitorRows: ChannelMonitorV2ModelRow[] | null | undefined,
  qualityBench: Record<string, QualityProbeResult> | null | undefined
): MergedQualityModelRow[] {
  const benchMap = qualityBench || {};
  const benchByLower = new Map<string, QualityProbeResult>();
  for (const [k, v] of Object.entries(benchMap)) {
    if (v && v.model) {
      benchByLower.set(k.toLowerCase(), v);
      benchByLower.set(v.model.toLowerCase(), v);
    }
  }

  const matchedBenchModels = new Set<string>();
  const rows: MergedQualityModelRow[] = [];

  for (const row of monitorRows || []) {
    if (!row?.model) continue;
    const exactBench = benchMap[row.model] || benchByLower.get(row.model.toLowerCase()) || null;
    if (exactBench?.model) {
      matchedBenchModels.add(exactBench.model.toLowerCase());
    }
    const m = row.metrics;
    const hasRates =
      typeof m?.success_rate === "number" &&
      (m.success_rate > 0 || (typeof m.error_rate === "number" && m.error_rate > 0) || m.request_count > 0);
    rows.push({
      key: `${row.platform || "unknown"}::${row.model}`,
      platform: row.platform || "—",
      model: row.model,
      availabilityPct: hasRates ? rateToPercent(m.success_rate) : null,
      errorRatePct: hasRates ? rateToPercent(m.error_rate) : null,
      ttftP50Ms: typeof m?.ttft?.p50_ms === "number" ? m.ttft.p50_ms : null,
      ttftP95Ms: typeof m?.ttft?.p95_ms === "number" ? m.ttft.p95_ms : null,
      durationP50Ms: typeof m?.duration?.p50_ms === "number" ? m.duration.p50_ms : null,
      durationP95Ms: typeof m?.duration?.p95_ms === "number" ? m.duration.p95_ms : null,
      healthBand: row.health?.overall || "unknown",
      healthScore: typeof row.health?.score === "number" ? row.health.score : null,
      hasGatewayData: true,
      bench: exactBench,
    });
  }

  // Inclui modelos que só têm benchmark local de tool-calling, sem inventar métricas do gateway
  for (const bench of Object.values(benchMap)) {
    if (!bench?.model) continue;
    if (matchedBenchModels.has(bench.model.toLowerCase())) continue;
    rows.push({
      key: `bench::${bench.model}`,
      platform: bench.group ? bench.group.replace(/^nexusmind_/, "") : "local",
      model: bench.model,
      availabilityPct: null,
      errorRatePct: null,
      ttftP50Ms: null,
      ttftP95Ms: null,
      durationP50Ms: null,
      durationP95Ms: null,
      healthBand: "unknown",
      healthScore: null,
      hasGatewayData: false,
      bench,
    });
  }

  return rows;
}

export function formatMatrixChannelLabel(row: ChannelMonitorV2MatrixRow): string {
  const platform = row.platform || "unknown";
  if (row.group_name) return `${platform} · ${row.group_name}`;
  if (row.group_id) return `${platform} #${row.group_id}`;
  return platform;
}

export function buildChannelModelMatrixGrid(
  matrix: ChannelMonitorV2Matrix | null | undefined
): ChannelModelMatrixGrid {
  const channelSet = new Set<string>();
  const modelSet = new Set<string>();
  const cells: Record<string, Record<string, ChannelMonitorV2MatrixRow>> = {};

  for (const item of matrix?.items || []) {
    const channel = formatMatrixChannelLabel(item);
    const model = item.model || "(todos)";
    channelSet.add(channel);
    modelSet.add(model);
    if (!cells[channel]) cells[channel] = {};
    cells[channel][model] = item;
  }

  return {
    channels: Array.from(channelSet).sort((a, b) => a.localeCompare(b)),
    models: Array.from(modelSet).sort((a, b) => a.localeCompare(b)),
    cells,
  };
}
