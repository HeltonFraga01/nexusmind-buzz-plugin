// ─────────────────────────────────────────────────────────────────────────────
// NEXUSMIND API CLIENT v2 — Camada de dados honesta (T145)
// 100% tipada a partir dos DTOs reais do Sub2API (backend/internal/handler/dto).
// - Todo recurso retorna ResourceState<T>: live | stale | error | empty + fetched_at
// - Cache persistido em localStorage com fetched_at (retorna stale quando rede falha)
// - Fallback MCP JSON-RPC restrito a HTTP 401/403 com token MCP (mcp_at_*)
// - Zero números literais de métrica ou fallbacks inventados
// ─────────────────────────────────────────────────────────────────────────────

export const NEXUSMIND_API_BASE_URL = "https://nexusmind.digital/api/v1";
export const NEXUSMIND_MCP_ENDPOINT = `${NEXUSMIND_API_BASE_URL}/mcp`;
export const NEXUSMIND_CACHE_PREFIX = "nm_api_cache_v2:";

export type ResourceStatus = "live" | "stale" | "error" | "empty";
export type ResourceSource = "rest" | "mcp" | "cache" | "none";

export interface ResourceError {
  http_status: number | null;
  message: string;
  code?: number;
}

export interface ResourceState<T> {
  status: ResourceStatus;
  data: T | null;
  fetched_at: string | null;
  source: ResourceSource;
  route: string;
  error?: ResourceError;
}

export interface ApiEnvelope<T = unknown> {
  code: number;
  message: string;
  reason?: string;
  metadata?: Record<string, string>;
  data?: T;
}

export interface PaginatedDto<T> {
  items: T[];
  total: number;
  page: number;
  page_size: number;
  pages: number;
}

// ── DTOs reais do Sub2API ────────────────────────────────────────────────────

export interface NotifyEmailEntryDto {
  email: string;
  verified?: boolean;
  disabled?: boolean;
}

export interface GroupDto {
  id: number;
  name: string;
  description: string;
  platform: string;
  rate_multiplier: number;
  is_exclusive: boolean;
  status: string;
  subscription_type: string;
  daily_limit_usd: number | null;
  weekly_limit_usd: number | null;
  monthly_limit_usd: number | null;
  rpm_limit?: number;
  created_at?: string;
  updated_at?: string;
}

export interface ApiKeyDto {
  id: number;
  user_id: number;
  key?: string;
  name: string;
  group_id: number | null;
  status: string;
  ip_whitelist?: string[];
  ip_blacklist?: string[];
  last_used_at: string | null;
  last_used_ip?: string | null;
  quota: number;
  quota_used: number;
  expires_at: string | null;
  created_at: string;
  updated_at: string;
  current_concurrency: number;
  rate_limit_5h: number;
  rate_limit_1d: number;
  rate_limit_7d: number;
  usage_5h: number;
  usage_1d: number;
  usage_7d: number;
  window_5h_start?: string | null;
  window_1d_start?: string | null;
  window_7d_start?: string | null;
  reset_5h_at?: string | null;
  reset_1d_at?: string | null;
  reset_7d_at?: string | null;
  group?: GroupDto | null;
}

export interface UserSubscriptionDto {
  id: number;
  user_id: number;
  group_id: number;
  starts_at: string;
  expires_at: string;
  status: string;
  daily_window_start?: string | null;
  weekly_window_start?: string | null;
  monthly_window_start?: string | null;
  daily_usage_usd: number;
  weekly_usage_usd: number;
  monthly_usage_usd: number;
  created_at: string;
  updated_at: string;
  revoked_at?: string | null;
  group?: GroupDto | null;
}

export interface UserProfileDto {
  id: number;
  email: string;
  username: string;
  role: string;
  balance: number;
  frozen_balance?: number;
  concurrency: number;
  status: string;
  allowed_groups: number[];
  last_active_at?: string | null;
  created_at?: string;
  updated_at?: string;
  balance_notify_enabled?: boolean;
  balance_notify_threshold_type?: string;
  balance_notify_threshold?: number | null;
  balance_notify_extra_emails?: NotifyEmailEntryDto[];
  total_recharged?: number;
  rpm_limit?: number;
  avatar_url?: string;
  api_keys?: ApiKeyDto[];
  subscriptions?: UserSubscriptionDto[];
  active_api_keys?: number;
}

export interface WalletBalanceDto {
  balance_sats: number;
  promo_balance_sats: number;
  usd_rate: number;
  balance_usd: number;
}

export interface PlatformQuotaItemDto {
  platform: string;
  daily_usage_usd: number;
  daily_limit_usd: number | null;
  daily_window_resets_at: string | null;
  weekly_usage_usd: number;
  weekly_limit_usd: number | null;
  weekly_window_resets_at: string | null;
  monthly_usage_usd: number;
  monthly_limit_usd: number | null;
  monthly_window_resets_at: string | null;
}

export interface PlatformQuotasResponseDto {
  platform_quotas: PlatformQuotaItemDto[];
}

export interface PlatformDashboardStatsDto {
  platform: string;
  total_requests: number;
  total_tokens: number;
  total_actual_cost: number;
  today_requests: number;
  today_tokens: number;
  today_actual_cost: number;
}

export interface UserDashboardStatsDto {
  total_api_keys: number;
  active_api_keys: number;
  total_requests: number;
  total_input_tokens: number;
  total_output_tokens: number;
  total_cache_creation_tokens: number;
  total_cache_read_tokens: number;
  total_tokens: number;
  total_cost: number;
  total_actual_cost: number;
  today_requests: number;
  today_input_tokens: number;
  today_output_tokens: number;
  today_cache_creation_tokens: number;
  today_cache_read_tokens: number;
  today_tokens: number;
  today_cost: number;
  today_actual_cost: number;
  average_duration_ms: number;
  rpm: number;
  tpm: number;
  by_platform?: PlatformDashboardStatsDto[];
}

export interface TrendDataPointDto {
  date: string;
  requests: number;
  input_tokens: number;
  output_tokens: number;
  cache_creation_tokens: number;
  cache_read_tokens: number;
  total_tokens: number;
  cost: number;
  actual_cost: number;
}

export interface UserModelStatDto {
  model: string;
  requests: number;
  input_tokens: number;
  output_tokens: number;
  cache_creation_tokens: number;
  cache_read_tokens: number;
  total_tokens: number;
  cost: number;
  actual_cost: number;
}

export interface UserGroupStatDto {
  group_id: number;
  group_name: string;
  requests: number;
  total_tokens: number;
  cost: number;
  actual_cost: number;
}

export interface DashboardTrendResponseDto {
  trend: TrendDataPointDto[];
  start_date: string;
  end_date: string;
  granularity: "hour" | "day" | string;
}

export interface DashboardModelsResponseDto {
  models: UserModelStatDto[];
  start_date: string;
  end_date: string;
}

export interface DashboardSnapshotV2Dto {
  generated_at: string;
  start_date: string;
  end_date: string;
  granularity: "hour" | "day" | string;
  trend?: TrendDataPointDto[];
  models?: UserModelStatDto[];
  groups?: UserGroupStatDto[];
}

export interface UsageStatsDto {
  total_requests: number;
  total_input_tokens: number;
  total_output_tokens: number;
  total_cache_tokens: number;
  total_cache_creation_tokens: number;
  total_cache_read_tokens: number;
  total_tokens: number;
  total_cost: number;
  total_actual_cost: number;
  average_duration_ms: number;
}

export interface UsageLogDto {
  id: number;
  user_id: number;
  api_key_id: number;
  account_id?: number;
  request_id: string;
  model: string;
  response_model?: string | null;
  service_tier?: string | null;
  reasoning_effort?: string | null;
  inbound_endpoint?: string | null;
  group_id: number | null;
  subscription_id?: number | null;
  input_tokens: number;
  output_tokens: number;
  cache_creation_tokens: number;
  cache_read_tokens: number;
  input_cost: number;
  output_cost: number;
  cache_creation_cost: number;
  cache_read_cost: number;
  total_cost: number;
  actual_cost: number;
  rate_multiplier: number;
  billing_type?: number;
  request_type?: string;
  stream: boolean;
  duration_ms: number | null;
  first_token_ms: number | null;
  user_agent?: string | null;
  ip_address?: string | null;
  session_id?: string | null;
  billing_mode?: string | null;
  created_at: string;
  api_key?: ApiKeyDto | null;
  group?: GroupDto | null;
}

export interface UsageErrorLogDto {
  id: number;
  request_id?: string;
  model?: string;
  api_key_id?: number | null;
  group_id?: number | null;
  status_code: number;
  error_type?: string;
  error_phase?: string;
  category?: string;
  message?: string;
  duration_ms?: number | null;
  platform?: string;
  inbound_endpoint?: string;
  key_name?: string;
  key_deleted?: boolean;
  group_name?: string;
  created_at: string;
}

export interface BatchApiKeyUsageStatsDto {
  api_key_id: number;
  today_actual_cost: number;
  total_actual_cost: number;
}

export interface BatchApiKeysUsageResponseDto {
  stats: Record<string, BatchApiKeyUsageStatsDto>;
}

export interface UserAvailableGroupDto {
  id: number;
  name: string;
  platform: string;
  subscription_type: string;
  rate_multiplier: number;
  peak_rate_enabled: boolean;
  peak_start: string;
  peak_end: string;
  peak_rate_multiplier: number;
  is_exclusive: boolean;
}

export interface UserPricingIntervalDto {
  min_tokens: number;
  max_tokens: number | null;
  tier_label?: string;
  input_price: number | null;
  output_price: number | null;
  cache_write_price: number | null;
  cache_read_price: number | null;
  per_request_price: number | null;
}

export interface UserSupportedModelPricingDto {
  billing_mode: string;
  input_price: number | null;
  output_price: number | null;
  cache_write_price: number | null;
  cache_write_1h_price?: number | null;
  cache_write_12h_price?: number | null;
  cache_read_price: number | null;
  reasoning_effort_multipliers?: Record<string, number>;
  image_input_price?: number | null;
  image_output_price?: number | null;
  per_request_price: number | null;
  intervals: UserPricingIntervalDto[];
}

export interface UserSupportedModelDto {
  name: string;
  platform: string;
  pricing: UserSupportedModelPricingDto | null;
}

export interface UserChannelPlatformSectionDto {
  platform: string;
  groups: UserAvailableGroupDto[];
  supported_models: UserSupportedModelDto[];
}

export interface AvailableChannelDto {
  name: string;
  description: string;
  platforms: UserChannelPlatformSectionDto[];
}

export interface SubscriptionSummaryItemDto {
  id: number;
  group_id: number;
  group_name: string;
  status: string;
  daily_used_usd?: number;
  daily_limit_usd?: number;
  weekly_used_usd?: number;
  weekly_limit_usd?: number;
  monthly_used_usd?: number;
  monthly_limit_usd?: number;
  expires_at?: string | null;
}

export interface SubscriptionsSummaryDto {
  active_count: number;
  total_used_usd: number;
  subscriptions: SubscriptionSummaryItemDto[];
}

export interface ChannelMonitorV2LatencyDto {
  sample_count: number;
  p50_ms: number | null;
  p90_ms: number | null;
  p95_ms: number | null;
  avg_ms: number | null;
}

export interface ChannelMonitorV2MetricDto {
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
  ttft: ChannelMonitorV2LatencyDto;
  duration: ChannelMonitorV2LatencyDto;
}

export interface ChannelMonitorV2HealthDto {
  overall: string;
  error_rate: string;
  ttft: string;
  cache: string;
  score?: number | null;
  error_rate_score?: number | null;
  ttft_score?: number | null;
  cache_score?: number | null;
  minimum_sample: number;
}

export interface ChannelMonitorV2CoverageDto {
  requested_start: string;
  requested_end: string;
  coverage_start: string;
  data_through: string;
  computed_at: string;
  aggregation_lag_seconds: number;
  coverage_complete: boolean;
  bucket_seconds: number;
}

export interface ChannelMonitorV2TrendPointDto {
  bucket_start: string;
  metrics: ChannelMonitorV2MetricDto;
  health: ChannelMonitorV2HealthDto;
}

export interface ChannelMonitorV2SnapshotDto {
  config: {
    version: number;
    enabled: boolean;
    refresh_interval_seconds: number;
    updated_at: string;
  };
  coverage: ChannelMonitorV2CoverageDto;
  metrics: ChannelMonitorV2MetricDto;
  health: ChannelMonitorV2HealthDto;
  trend: ChannelMonitorV2TrendPointDto[];
}

// ── Query params por rota ────────────────────────────────────────────────────

export interface DashboardFilterParams {
  granularity?: "hour" | "day";
  start_date?: string;
  end_date?: string;
  timezone?: string;
  period?: "today" | "week" | "month";
  api_key_id?: number;
  group_id?: number;
  model?: string;
  include_trend?: boolean;
  include_model_stats?: boolean;
  include_group_stats?: boolean;
}

export interface UsageListParams {
  page?: number;
  page_size?: number;
  sort_by?: string;
  sort_order?: "asc" | "desc";
  api_key_id?: number;
  group_id?: number;
  model?: string;
  start_date?: string;
  end_date?: string;
  timezone?: string;
  stream?: boolean;
  request_type?: string;
  billing_mode?: string;
}

export interface UsageErrorsParams {
  page?: number;
  page_size?: number;
  sort_by?: string;
  sort_order?: "asc" | "desc";
  start_date?: string;
  end_date?: string;
  timezone?: string;
  model?: string;
  api_key_id?: number;
  status_code?: number;
  category?: string;
}

export interface ApiKeysListParams {
  page?: number;
  page_size?: number;
  sort_by?: string;
  sort_order?: "asc" | "desc";
  search?: string;
  status?: string;
  group_id?: number;
}

export interface CreateApiKeyRequestDto {
  name: string;
  group_id?: number | null;
  custom_key?: string | null;
  ip_whitelist?: string[];
  ip_blacklist?: string[];
  quota?: number | null;
  expires_in_days?: number | null;
  rate_limit_5h?: number | null;
  rate_limit_1d?: number | null;
  rate_limit_7d?: number | null;
}

export interface ChannelMonitorV2Params {
  range?: "90m" | "24h" | "7d" | "30d";
  platform?: string | string[];
  model?: string | string[];
  group_id?: number | number[];
}

// ── Storage / Host abstractions ──────────────────────────────────────────────

export interface KeyValueStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem?(key: string): void;
}

export interface HostRequestOptions {
  url: string;
  method: "GET" | "POST" | "PUT" | "DELETE" | "PATCH";
  headers?: Record<string, string>;
  body?: string;
  timeoutMs?: number;
}

export interface HostRequestResponse {
  status: number;
  body: string;
  headers?: Record<string, string>;
}

export interface NexusMindApiClientOptions {
  baseUrl?: string;
  mcpUrl?: string;
  getToken: () => string | null | Promise<string | null>;
  storage?: KeyValueStorage | null;
  timeoutMs?: number;
  now?: () => Date;
  userAgent?: string;
}

interface CacheEntry<T> {
  data: T;
  fetched_at: string;
  source: "rest" | "mcp";
}

interface McpFallbackSpec {
  toolName: "user_get_profile" | "user_get_dashboard" | "user_get_usage_stats" | "user_list_usage";
  buildArguments?: () => Record<string, unknown>;
}

// ── Helpers puros ────────────────────────────────────────────────────────────

export function isMcpToken(token: string | null | undefined): boolean {
  if (!token) return false;
  const trimmed = token.trim();
  return trimmed.startsWith("mcp_at_") || trimmed.startsWith("mcp_");
}

export function buildQueryString(params?: Record<string, unknown>): string {
  if (!params) return "";
  const parts: string[] = [];
  for (const [key, rawVal] of Object.entries(params)) {
    if (rawVal === undefined || rawVal === null || rawVal === "") continue;
    if (Array.isArray(rawVal)) {
      const cleaned = rawVal.filter((v) => v !== undefined && v !== null && String(v) !== "");
      if (cleaned.length === 0) continue;
      parts.push(`${encodeURIComponent(key)}=${encodeURIComponent(cleaned.map(String).join(","))}`);
    } else {
      parts.push(`${encodeURIComponent(key)}=${encodeURIComponent(String(rawVal))}`);
    }
  }
  return parts.length > 0 ? `?${parts.join("&")}` : "";
}

export function unwrapApiEnvelope<T>(
  rawBody: string,
  httpStatus: number
): { ok: true; data: T } | { ok: false; error: ResourceError } {
  let parsed: any;
  try {
    parsed = rawBody ? JSON.parse(rawBody) : null;
  } catch {
    return {
      ok: false,
      error: {
        http_status: httpStatus,
        message: httpStatus >= 200 && httpStatus < 300 ? "Resposta JSON inválida da API" : `HTTP ${httpStatus}`,
      },
    };
  }

  if (httpStatus < 200 || httpStatus >= 300) {
    const msg =
      (parsed && typeof parsed.message === "string" && parsed.message) ||
      (parsed?.error && typeof parsed.error.message === "string" && parsed.error.message) ||
      `HTTP ${httpStatus}`;
    return {
      ok: false,
      error: {
        http_status: httpStatus,
        message: msg,
        code: typeof parsed?.code === "number" ? parsed.code : undefined,
      },
    };
  }

  if (parsed && typeof parsed === "object" && "code" in parsed) {
    const code = Number(parsed.code);
    if (Number.isFinite(code) && code !== 0) {
      return {
        ok: false,
        error: {
          http_status: httpStatus,
          code,
          message: typeof parsed.message === "string" && parsed.message ? parsed.message : `Erro da API (code ${code})`,
        },
      };
    }
    if ("data" in parsed) {
      return { ok: true, data: parsed.data as T };
    }
  }

  return { ok: true, data: parsed as T };
}

function parseMcpToolResponse<T>(
  rawBody: string,
  httpStatus: number
): { ok: true; data: T } | { ok: false; error: ResourceError } {
  if (httpStatus < 200 || httpStatus >= 300) {
    return {
      ok: false,
      error: { http_status: httpStatus, message: `MCP HTTP ${httpStatus}` },
    };
  }

  let jsonPayloadText = rawBody.trim();
  // Suporta resposta SSE (text/event-stream) com linhas `data: {...}`
  if (jsonPayloadText.startsWith("event:") || jsonPayloadText.startsWith("data:")) {
    const dataLines = jsonPayloadText
      .split(/\r?\n/)
      .filter((line) => line.startsWith("data:"))
      .map((line) => line.slice(5).trim())
      .filter(Boolean);
    if (dataLines.length > 0) {
      jsonPayloadText = dataLines[dataLines.length - 1];
    }
  }

  let rpc: any;
  try {
    rpc = JSON.parse(jsonPayloadText);
  } catch {
    return {
      ok: false,
      error: { http_status: httpStatus, message: "Resposta MCP JSON inválida" },
    };
  }

  if (rpc?.error) {
    return {
      ok: false,
      error: {
        http_status: httpStatus,
        code: typeof rpc.error.code === "number" ? rpc.error.code : undefined,
        message: rpc.error.message || "Erro JSON-RPC MCP",
      },
    };
  }

  if (rpc?.result?.isError) {
    const errText = rpc.result?.content?.[0]?.text || "MCP tool retornou isError";
    return {
      ok: false,
      error: { http_status: httpStatus, message: String(errText) },
    };
  }

  const innerText = rpc?.result?.content?.[0]?.text;
  if (typeof innerText === "string" && innerText.trim()) {
    try {
      const inner = JSON.parse(innerText);
      if (inner && typeof inner === "object") {
        if ("result" in inner && inner.result && typeof inner.result === "object" && "data" in inner.result) {
          return { ok: true, data: inner.result.data as T };
        }
        if ("code" in inner && Number(inner.code) !== 0) {
          return {
            ok: false,
            error: {
              http_status: httpStatus,
              code: Number(inner.code),
              message: inner.message || `MCP erro code ${inner.code}`,
            },
          };
        }
        if ("data" in inner) {
          return { ok: true, data: inner.data as T };
        }
        return { ok: true, data: inner as T };
      }
    } catch {
      return {
        ok: false,
        error: { http_status: httpStatus, message: "Conteúdo interno MCP inválido" },
      };
    }
  }

  if (rpc?.result && typeof rpc.result === "object" && "structuredContent" in rpc.result) {
    const sc = rpc.result.structuredContent;
    if (sc && typeof sc === "object" && "data" in sc) {
      return { ok: true, data: sc.data as T };
    }
    return { ok: true, data: sc as T };
  }

  return {
    ok: false,
    error: { http_status: httpStatus, message: "Resposta MCP sem payload" },
  };
}

export function formatDataAge(fetchedAt: string | null | undefined, nowMs: number = Date.now()): string {
  if (!fetchedAt) return "sem data";
  const parsed = Date.parse(fetchedAt);
  if (!Number.isFinite(parsed)) return "sem data";
  const diffSec = Math.max(0, Math.floor((nowMs - parsed) / 1000));
  if (diffSec < 45) return "agora";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `há ${diffMin} min`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `há ${diffHours} h`;
  const diffDays = Math.floor(diffHours / 24);
  return `há ${diffDays} d`;
}

export function formatResourceStatusLabel(state: ResourceState<unknown>, nowMs: number = Date.now()): string {
  if (state.status === "live") {
    const age = formatDataAge(state.fetched_at, nowMs);
    const via = state.source === "mcp" ? "MCP" : "ao vivo";
    return age === "agora" ? `${via} · agora` : `${via} · ${age}`;
  }
  if (state.status === "stale") {
    const age = formatDataAge(state.fetched_at, nowMs);
    const httpHint = state.error?.http_status ? ` · HTTP ${state.error.http_status}` : "";
    return age === "agora" ? `desatualizado${httpHint}` : `desatualizado ${age}${httpHint}`;
  }
  if (state.status === "empty") {
    const age = formatDataAge(state.fetched_at, nowMs);
    return age === "agora" ? "sem registros · agora" : `sem registros · ${age}`;
  }
  if (state.error?.http_status) {
    return `erro HTTP ${state.error.http_status}`;
  }
  return state.error?.message ? `erro: ${state.error.message}` : "indisponível";
}

export function createInitialResourceState<T>(
  route: string,
  cacheKey?: string,
  storage?: KeyValueStorage | null
): ResourceState<T> {
  const store = resolveStorage(storage);
  if (cacheKey && store) {
    const cached = readCacheEntry<T>(store, cacheKey);
    if (cached) {
      return {
        status: "stale",
        data: cached.data,
        fetched_at: cached.fetched_at,
        source: "cache",
        route,
      };
    }
  }
  return {
    status: "empty",
    data: null,
    fetched_at: null,
    source: "none",
    route,
  };
}

function resolveStorage(explicit?: KeyValueStorage | null): KeyValueStorage | null {
  if (explicit !== undefined) return explicit;
  try {
    if (typeof localStorage !== "undefined") return localStorage;
  } catch {}
  return null;
}

function readCacheEntry<T>(storage: KeyValueStorage | null, cacheKey: string): CacheEntry<T> | null {
  if (!storage) return null;
  try {
    const raw = storage.getItem(`${NEXUSMIND_CACHE_PREFIX}${cacheKey}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === "object" && typeof parsed.fetched_at === "string" && "data" in parsed) {
      return parsed as CacheEntry<T>;
    }
  } catch {}
  return null;
}

function writeCacheEntry<T>(storage: KeyValueStorage | null, cacheKey: string, entry: CacheEntry<T>): void {
  if (!storage) return;
  try {
    storage.setItem(`${NEXUSMIND_CACHE_PREFIX}${cacheKey}`, JSON.stringify(entry));
  } catch {}
}

// ── Factory do Cliente ───────────────────────────────────────────────────────

export function createNexusMindApiClient(
  ctx: { host?: { request?: (opts: HostRequestOptions) => Promise<HostRequestResponse> } },
  options: NexusMindApiClientOptions
) {
  const baseUrl = (options.baseUrl || NEXUSMIND_API_BASE_URL).replace(/\/+$/, "");
  const mcpUrl = options.mcpUrl || `${baseUrl}/mcp`;
  const timeoutMs = options.timeoutMs ?? 10_000;
  const nowFn = options.now || (() => new Date());
  const userAgent = options.userAgent || "BuzzDesktop/NexusMindPlugin-v2";
  const storage = resolveStorage(options.storage);

  async function requestResource<T>(params: {
    method: "GET" | "POST";
    path: string;
    query?: Record<string, unknown>;
    body?: unknown;
    cacheKey: string;
    skipCache?: boolean;
    sanitizeForCache?: (data: T) => T;
    isEmpty?: (data: T) => boolean;
    mcpFallback?: McpFallbackSpec;
  }): Promise<ResourceState<T>> {
    const qs = buildQueryString(params.query);
    const route = `${params.path}${qs}`;
    const fullUrl = `${baseUrl}${route}`;
    const cached = params.skipCache ? null : readCacheEntry<T>(storage, params.cacheKey);

    const buildFailureState = (error: ResourceError): ResourceState<T> => {
      if (cached) {
        return {
          status: "stale",
          data: cached.data,
          fetched_at: cached.fetched_at,
          source: "cache",
          route,
          error,
        };
      }
      return {
        status: "error",
        data: null,
        fetched_at: null,
        source: "none",
        route,
        error,
      };
    };

    const buildSuccessState = (data: T, source: "rest" | "mcp"): ResourceState<T> => {
      const fetched_at = nowFn().toISOString();
      if (!params.skipCache) {
        const toStore = params.sanitizeForCache ? params.sanitizeForCache(data) : data;
        writeCacheEntry<T>(storage, params.cacheKey, { data: toStore, fetched_at, source });
      }
      const empty = data === null || data === undefined || (params.isEmpty ? params.isEmpty(data) : false);
      return {
        status: empty ? "empty" : "live",
        data,
        fetched_at,
        source,
        route,
      };
    };

    if (!ctx?.host?.request) {
      return buildFailureState({ http_status: null, message: "ctx.host.request indisponível" });
    }

    const rawToken = await options.getToken();
    const token = typeof rawToken === "string" ? rawToken.trim() : "";
    if (!token) {
      return buildFailureState({ http_status: 401, message: "Token de autenticação ausente" });
    }

    const headers: Record<string, string> = {
      Authorization: `Bearer ${token}`,
      Accept: "application/json",
      "User-Agent": userAgent,
    };
    let serializedBody: string | undefined;
    if (params.method === "POST" && params.body !== undefined) {
      headers["Content-Type"] = "application/json";
      serializedBody = JSON.stringify(params.body);
    }

    let restError: ResourceError | null = null;
    try {
      const res = await ctx.host.request({
        url: fullUrl,
        method: params.method,
        headers,
        body: serializedBody,
        timeoutMs,
      });

      const unwrapped = unwrapApiEnvelope<T>(res.body, res.status);
      if (unwrapped.ok) {
        return buildSuccessState(unwrapped.data, "rest");
      }
      restError = unwrapped.error;
    } catch (err: any) {
      restError = {
        http_status: null,
        message: err?.message ? String(err.message) : "Erro de rede ao consultar NexusMind",
      };
    }

    // Fallback MCP: SOMENTE quando REST devolve 401 ou 403 E o token é um token MCP
    const shouldTryMcp =
      Boolean(params.mcpFallback) &&
      (restError.http_status === 401 || restError.http_status === 403) &&
      isMcpToken(token);

    if (shouldTryMcp && params.mcpFallback) {
      try {
        const mcpArgs = params.mcpFallback.buildArguments ? params.mcpFallback.buildArguments() : {};
        const mcpRes = await ctx.host.request({
          url: mcpUrl,
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
            Accept: "application/json, text/event-stream",
            "User-Agent": userAgent,
          },
          body: JSON.stringify({
            jsonrpc: "2.0",
            id: 1,
            method: "tools/call",
            params: {
              name: params.mcpFallback.toolName,
              arguments: mcpArgs,
            },
          }),
          timeoutMs,
        });

        const parsedMcp = parseMcpToolResponse<T>(mcpRes.body, mcpRes.status);
        if (parsedMcp.ok) {
          return buildSuccessState(parsedMcp.data, "mcp");
        }
        return buildFailureState(parsedMcp.error);
      } catch (err: any) {
        return buildFailureState({
          http_status: restError.http_status,
          message: err?.message ? String(err.message) : restError.message,
        });
      }
    }

    return buildFailureState(restError);
  }

  return {
    getUserProfile(): Promise<ResourceState<UserProfileDto>> {
      return requestResource<UserProfileDto>({
        method: "GET",
        path: "/user/profile",
        cacheKey: "user_profile",
        mcpFallback: { toolName: "user_get_profile" },
      });
    },

    getWalletBalance(): Promise<ResourceState<WalletBalanceDto>> {
      return requestResource<WalletBalanceDto>({
        method: "GET",
        path: "/wallet/balance",
        cacheKey: "wallet_balance",
      });
    },

    getPlatformQuotas(): Promise<ResourceState<PlatformQuotasResponseDto>> {
      return requestResource<PlatformQuotasResponseDto>({
        method: "GET",
        path: "/user/platform-quotas",
        cacheKey: "user_platform_quotas",
        isEmpty: (d) => !Array.isArray(d?.platform_quotas) || d.platform_quotas.length === 0,
      });
    },

    getDashboardSnapshotV2(params?: DashboardFilterParams): Promise<ResourceState<DashboardSnapshotV2Dto>> {
      const qs = buildQueryString(params as Record<string, unknown>);
      return requestResource<DashboardSnapshotV2Dto>({
        method: "GET",
        path: "/usage/dashboard/snapshot-v2",
        query: params as Record<string, unknown>,
        cacheKey: `dashboard_snapshot_v2:${qs || "default"}`,
      });
    },

    getDashboardStats(): Promise<ResourceState<UserDashboardStatsDto>> {
      return requestResource<UserDashboardStatsDto>({
        method: "GET",
        path: "/usage/dashboard/stats",
        cacheKey: "dashboard_stats",
        mcpFallback: { toolName: "user_get_dashboard" },
      });
    },

    getDashboardTrend(params?: DashboardFilterParams): Promise<ResourceState<DashboardTrendResponseDto>> {
      const qs = buildQueryString(params as Record<string, unknown>);
      return requestResource<DashboardTrendResponseDto>({
        method: "GET",
        path: "/usage/dashboard/trend",
        query: params as Record<string, unknown>,
        cacheKey: `dashboard_trend:${qs || "default"}`,
        isEmpty: (d) => !Array.isArray(d?.trend) || d.trend.length === 0,
      });
    },

    getDashboardModels(params?: DashboardFilterParams): Promise<ResourceState<DashboardModelsResponseDto>> {
      const qs = buildQueryString(params as Record<string, unknown>);
      return requestResource<DashboardModelsResponseDto>({
        method: "GET",
        path: "/usage/dashboard/models",
        query: params as Record<string, unknown>,
        cacheKey: `dashboard_models:${qs || "default"}`,
        isEmpty: (d) => !Array.isArray(d?.models) || d.models.length === 0,
      });
    },

    getUsageStats(params?: DashboardFilterParams): Promise<ResourceState<UsageStatsDto>> {
      const qs = buildQueryString(params as Record<string, unknown>);
      return requestResource<UsageStatsDto>({
        method: "GET",
        path: "/usage/stats",
        query: params as Record<string, unknown>,
        cacheKey: `usage_stats:${qs || "default"}`,
        mcpFallback: {
          toolName: "user_get_usage_stats",
          buildArguments: () => (params ? { query: params } : {}),
        },
      });
    },

    listUsage(params?: UsageListParams): Promise<ResourceState<PaginatedDto<UsageLogDto>>> {
      const qs = buildQueryString(params as Record<string, unknown>);
      return requestResource<PaginatedDto<UsageLogDto>>({
        method: "GET",
        path: "/usage",
        query: params as Record<string, unknown>,
        cacheKey: `usage_list:${qs || "default"}`,
        isEmpty: (d) => !Array.isArray(d?.items) || d.items.length === 0,
        mcpFallback: {
          toolName: "user_list_usage",
          buildArguments: () => (params ? { query: params } : {}),
        },
      });
    },

    listUsageErrors(params?: UsageErrorsParams): Promise<ResourceState<PaginatedDto<UsageErrorLogDto>>> {
      const qs = buildQueryString(params as Record<string, unknown>);
      return requestResource<PaginatedDto<UsageErrorLogDto>>({
        method: "GET",
        path: "/usage/errors",
        query: params as Record<string, unknown>,
        cacheKey: `usage_errors:${qs || "default"}`,
        isEmpty: (d) => !Array.isArray(d?.items) || d.items.length === 0,
      });
    },

    listApiKeys(params?: ApiKeysListParams): Promise<ResourceState<PaginatedDto<ApiKeyDto>>> {
      const qs = buildQueryString(params as Record<string, unknown>);
      return requestResource<PaginatedDto<ApiKeyDto>>({
        method: "GET",
        path: "/keys",
        query: params as Record<string, unknown>,
        cacheKey: `api_keys:${qs || "default"}`,
        // T204: nunca persistir segredo `key` em localStorage
        sanitizeForCache: (d) => ({
          ...d,
          items: Array.isArray(d?.items)
            ? d.items.map(({ key: _secret, ...rest }) => rest)
            : [],
        }),
        isEmpty: (d) => !Array.isArray(d?.items) || d.items.length === 0,
      });
    },

    createApiKey(payload: CreateApiKeyRequestDto): Promise<ResourceState<ApiKeyDto>> {
      return requestResource<ApiKeyDto>({
        method: "POST",
        path: "/keys",
        body: payload,
        cacheKey: "api_keys_create",
        skipCache: true,
      });
    },

    listAvailableGroups(): Promise<ResourceState<GroupDto[]>> {
      return requestResource<GroupDto[]>({
        method: "GET",
        path: "/groups/available",
        cacheKey: "groups_available",
        isEmpty: (d) => !Array.isArray(d) || d.length === 0,
      });
    },

    getUserGroupRates(): Promise<ResourceState<Record<string, number>>> {
      return requestResource<Record<string, number>>({
        method: "GET",
        path: "/groups/rates",
        cacheKey: "groups_rates",
        isEmpty: (d) => !d || typeof d !== "object" || Object.keys(d).length === 0,
      });
    },

    getApiKeysUsage(apiKeyIds: number[]): Promise<ResourceState<BatchApiKeysUsageResponseDto>> {
      const sortedIds = [...apiKeyIds].sort((a, b) => a - b);
      return requestResource<BatchApiKeysUsageResponseDto>({
        method: "POST",
        path: "/usage/dashboard/api-keys-usage",
        body: { api_key_ids: apiKeyIds },
        cacheKey: `api_keys_usage:${sortedIds.join(",") || "empty"}`,
        isEmpty: (d) => !d?.stats || Object.keys(d.stats).length === 0,
      });
    },

    listAvailableChannels(): Promise<ResourceState<AvailableChannelDto[]>> {
      return requestResource<AvailableChannelDto[]>({
        method: "GET",
        path: "/channels/available",
        cacheKey: "channels_available",
        isEmpty: (d) => !Array.isArray(d) || d.length === 0,
      });
    },

    getSubscriptionsSummary(): Promise<ResourceState<SubscriptionsSummaryDto>> {
      return requestResource<SubscriptionsSummaryDto>({
        method: "GET",
        path: "/subscriptions/summary",
        cacheKey: "subscriptions_summary",
        isEmpty: (d) => !Array.isArray(d?.subscriptions) || d.subscriptions.length === 0,
      });
    },

    getChannelMonitorV2Snapshot(
      params?: ChannelMonitorV2Params
    ): Promise<ResourceState<ChannelMonitorV2SnapshotDto>> {
      const qs = buildQueryString(params as Record<string, unknown>);
      return requestResource<ChannelMonitorV2SnapshotDto>({
        method: "GET",
        path: "/channel-monitor-v2/snapshot",
        query: params as Record<string, unknown>,
        cacheKey: `channel_monitor_v2_snapshot:${qs || "default"}`,
      });
    },
  };
}

export type NexusMindApiClient = ReturnType<typeof createNexusMindApiClient>;
