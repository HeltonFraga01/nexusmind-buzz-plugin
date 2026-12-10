// ─────────────────────────────────────────────────────────────────────────────
// NEXUSMIND MCP CLIENT (T166)
// Cliente JSON-RPC 2.0 sobre HTTPS para /api/v1/mcp usando o token OAuth MCP.
// Elimina chamadas REST (/usage/dashboard/*, /keys, /groups/available, etc.)
// quando o usuário está autenticado via token MCP — fim do HTTP 401 Invalid token.
//
// Ferramentas MCP suportadas (backend/internal/managementmcp/catalog.go):
//  - user_get_profile
//  - user_get_dashboard
//  - user_get_usage_stats (query: start_date, end_date, ...)
//  - user_list_usage (query: page, page_size <= 100, start_date, end_date, ...)
//  - user_list_api_keys (query: page, page_size <= 100, ...)
//  - user_reveal_api_key (id: number) — T216a/T216b (sempre sem cache)
//  - user_create_api_key (idempotency_key, body: { name, group_id, ... }) — T216b (sempre sem cache)
//  - user_list_groups
//  - user_get_platform_quotas
//  - user_get_model_catalog (query: if_none_match)
// ─────────────────────────────────────────────────────────────────────────────

import {
  type ApiKeyDto,
  type CreateApiKeyRequestDto,
  type DashboardTrendResponseDto,
  type HostRequestOptions,
  type HostRequestResponse,
  type KeyValueStorage,
  type PaginatedDto,
  type PlatformQuotaItemDto,
  type PlatformQuotasResponseDto,
  type ResourceState,
  type TrendDataPointDto,
  type UsageListParams,
  type UsageLogDto,
  type UsageStatsDto,
  type UserDashboardStatsDto,
  type UserModelStatDto,
  type UserProfileDto,
  isMcpToken,
} from "./nexusmind-api";
import { aggregateUsageByAgent, type UsageByAgentReport, type UsageLogEntry } from "./usage-by-agent";
import { getRouterMetrics, type RouterTelemetryEvent } from "./local-router";
import { loadSavedQualityBench, type QualityProbeResult } from "./quality-bench";
import { getAccountSessionManager, type AccountSessionManager } from "./account-session";

export type HostRequestContext = {
  host?: {
    request?: (opts: HostRequestOptions) => Promise<HostRequestResponse>;
    readFile?: (path: string) => Promise<string | Uint8Array>;
    spawn?: (...args: any[]) => Promise<any>;
  };
};

export const NEXUSMIND_MCP_API_URL = "https://api.nexusmind.digital/api/v1/mcp";
export const NEXUSMIND_MCP_CACHE_PREFIX = "nm_mcp_v1:";
export const NEXUSMIND_MCP_DAY_CACHE_PREFIX = "nm_mcp_day_v1:";
export const MCP_SESSION_EXPIRED_MESSAGE = "Sessão expirada. Clique em Conectar conta";
export const MCP_EMPTY_HEALTH_MESSAGE = "Sem medição de saúde ainda";
export const MCP_DEFAULT_MAX_CONCURRENCY = 6;
export const MCP_DEFAULT_USAGE_MAX_PAGES = 5;
export const MCP_MAX_PAGE_SIZE = 100;

export interface NexusMindMcpClientOptions {
  mcpUrl?: string;
  getToken: () => string | null | undefined | Promise<string | null | undefined>;
  refreshToken?: (failedToken?: string) => Promise<string | null | undefined>;
  sessionManager?: AccountSessionManager;
  storage?: KeyValueStorage | null;
  timeoutMs?: number;
  userAgent?: string;
  now?: () => number;
}

export type PlatformQuotasDto = PlatformQuotasResponseDto & {
  quotas?: PlatformQuotaItemDto[];
  items?: PlatformQuotaItemDto[];
  [key: string]: unknown;
};

export interface DailyUsageCurveParams {
  start_date: string;
  end_date: string;
  timezone?: string;
  api_key_id?: number;
  group_id?: number;
  model?: string;
  concurrency?: number;
  todayDateKey?: string;
  bypassCache?: boolean;
}

export interface PaginatedUsageLogsParams {
  start_date?: string;
  end_date?: string;
  timezone?: string;
  period?: string;
  api_key_id?: number;
  group_id?: number;
  model?: string;
  stream?: boolean;
  maxPages?: number;
  pageSize?: number;
  bypassCache?: boolean;
}

export interface PaginatedUsageLogsResult {
  items: UsageLogEntry[];
  total: number;
  pagesFetched: number;
  maxPages: number;
  pageSize: number;
  truncated: boolean;
  sampleSize: number;
  notice: string | null;
  byModel: UserModelStatDto[];
  byGroup: UsageGroupBreakdownItem[];
  byApiKey: Record<
    number,
    {
      requests: number;
      tokens: number;
      cost: number;
      actual_cost: number;
      today_requests: number;
      today_actual_cost: number;
    }
  >;
  byAgent: UsageByAgentReport;
}

export interface UsageGroupBreakdownItem {
  group_id: number | null;
  group_name: string;
  requests: number;
  total_tokens: number;
  cost: number;
  actual_cost: number;
}

export interface LocalGroupHealthSample {
  id: string;
  label: string;
  availabilityPct: number | null;
  p50Ms: number | null;
  requests: number;
  source: "local_router" | "quality_bench";
}

interface CacheEnvelope<T> {
  fetched_at: string;
  data: T;
  route: string;
}

function getDefaultStorage(): KeyValueStorage | null {
  try {
    if (typeof localStorage !== "undefined" && localStorage) {
      return localStorage;
    }
  } catch {}
  return null;
}

function readCache<T>(storage: KeyValueStorage | null, key: string): CacheEnvelope<T> | null {
  if (!storage) return null;
  try {
    const raw = storage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === "object" && typeof parsed.fetched_at === "string" && "data" in parsed) {
      return parsed as CacheEnvelope<T>;
    }
  } catch {}
  return null;
}

function writeCache<T>(storage: KeyValueStorage | null, key: string, env: CacheEnvelope<T>): void {
  if (!storage) return;
  try {
    storage.setItem(key, JSON.stringify(env));
  } catch {}
}

/**
 * Normaliza erros vindos do servidor MCP para mensagens amigáveis ao usuário.
 * Nunca expõe "Invalid token" cru; qualquer 401 / token inválido retorna
 * "Sessão expirada. Clique em Conectar conta".
 */
export function normalizeMcpErrorMessage(
  httpStatus: number | null | undefined,
  rawMessage?: string | null
): string {
  const raw = String(rawMessage || "").trim();
  const lower = raw.toLowerCase();
  if (
    httpStatus === 401 ||
    lower.includes("invalid token") ||
    lower.includes("unauthorized") ||
    lower.includes("token expired") ||
    lower.includes("expired token") ||
    lower.includes("missing token") ||
    lower.includes("invalid_token")
  ) {
    return MCP_SESSION_EXPIRED_MESSAGE;
  }
  if (httpStatus === 403) {
    return "Sem permissão para acessar este recurso na conta NexusMind.";
  }
  if (httpStatus && httpStatus >= 500) {
    return `Serviço NexusMind temporariamente indisponível (HTTP ${httpStatus}).`;
  }
  return raw || (httpStatus ? `Falha na consulta MCP (HTTP ${httpStatus}).` : "Falha ao consultar NexusMind via MCP.");
}

export function isMcpUnauthorizedError(
  httpStatus: number | null | undefined,
  rawMessage?: string | null
): boolean {
  if (httpStatus === 401) return true;
  const lower = String(rawMessage || "").toLowerCase();
  return (
    lower.includes("invalid token") ||
    lower.includes("unauthorized") ||
    lower.includes("token expired") ||
    lower.includes("expired token") ||
    lower.includes("invalid_token")
  );
}

export function isMcpToolNotFoundError(
  httpStatus: number | null | undefined,
  rawMessage?: string | null
): boolean {
  if (httpStatus === 404 || httpStatus === 501) return true;
  const lower = String(rawMessage || "").toLowerCase();
  return (
    lower.includes("unknown tool") ||
    lower.includes("tool not found") ||
    lower.includes("method not found") ||
    lower.includes("not found: user_get_model_catalog") ||
    lower.includes("not found: user_reveal_api_key") ||
    (lower.includes("user_reveal_api_key") && lower.includes("not found")) ||
    lower.includes("unrecognized tool") ||
    lower.includes("unsupported tool")
  );
}

export function shouldUseMcp(token: string | null | undefined, explicitPreferMcp?: boolean): boolean {
  if (typeof explicitPreferMcp === "boolean") return explicitPreferMcp;
  return isMcpToken(token);
}

/**
 * Faz o parse de respostas MCP (JSON direto ou SSE text/event-stream) e desembrulha
 * o payload do tool (`structuredContent`, `content[0].text`, `{ code, data }`, `{ result: { data } }`).
 */
export function parseMcpToolResponse<T = any>(
  rawBody: string
): { ok: true; data: T } | { ok: false; message: string; isUnauthorized?: boolean } {
  const text = String(rawBody || "").trim();
  if (!text) {
    return { ok: false, message: "Resposta vazia do servidor MCP" };
  }

  let rpc: any = null;
  try {
    rpc = JSON.parse(text);
  } catch {
    // Suporta respostas SSE (event: message / data: {...})
    const dataLines = text
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => l.startsWith("data:"))
      .map((l) => l.slice(5).trim())
      .filter((l) => l.length > 0 && l !== "[DONE]");
    for (let i = dataLines.length - 1; i >= 0; i--) {
      try {
        rpc = JSON.parse(dataLines[i]);
        break;
      } catch {}
    }
  }

  if (!rpc || typeof rpc !== "object") {
    return { ok: false, message: "Resposta MCP fora do formato JSON-RPC esperado" };
  }

  if (rpc.error) {
    const errMsg = String(rpc.error?.message || "Erro JSON-RPC no servidor MCP");
    const errCode = Number(rpc.error?.code);
    const unauth = errCode === 401 || isMcpUnauthorizedError(null, errMsg);
    return {
      ok: false,
      message: unauth ? MCP_SESSION_EXPIRED_MESSAGE : errMsg,
      isUnauthorized: unauth,
    };
  }

  const result = rpc.result ?? rpc;
  if (result && typeof result === "object" && result.isError) {
    const contentText = Array.isArray(result.content)
      ? result.content.map((c: any) => c?.text || "").join(" ").trim()
      : "";
    const rawMsg = contentText || String(result.message || "Ferramenta MCP retornou erro");
    const unauth = isMcpUnauthorizedError(null, rawMsg);
    return {
      ok: false,
      message: unauth ? MCP_SESSION_EXPIRED_MESSAGE : rawMsg,
      isUnauthorized: unauth,
    };
  }

  let payload: any = null;
  if (result && typeof result === "object" && result.structuredContent !== undefined) {
    payload = result.structuredContent;
  } else if (Array.isArray(result?.content)) {
    const textBlock = result.content.find((c: any) => typeof c?.text === "string" && c.text.trim().length > 0);
    if (textBlock) {
      try {
        payload = JSON.parse(textBlock.text);
      } catch {
        payload = textBlock.text;
      }
    }
  } else {
    payload = result;
  }

  // Desembrulha envelopes comuns da API Sub2API/NexusMind dentro do MCP
  if (payload && typeof payload === "object") {
    if ("code" in payload && typeof payload.code === "number" && payload.code !== 0) {
      const msg = String(payload.message || payload.error || `Erro código ${payload.code}`);
      const unauth = payload.code === 401 || isMcpUnauthorizedError(null, msg);
      return { ok: false, message: unauth ? MCP_SESSION_EXPIRED_MESSAGE : msg, isUnauthorized: unauth };
    }
    if ("result" in payload && payload.result && typeof payload.result === "object" && "data" in payload.result) {
      return { ok: true, data: payload.result.data as T };
    }
    if ("data" in payload && payload.data !== undefined && ("code" in payload || "message" in payload || Object.keys(payload).length <= 3)) {
      return { ok: true, data: payload.data as T };
    }
  }

  return { ok: true, data: payload as T };
}

/**
 * Gera a lista inclusiva de datas YYYY-MM-DD entre start_date e end_date.
 */
export function enumerateDateRange(startDate: string, endDate: string): string[] {
  const s = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(startDate || "").trim());
  const e = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(endDate || "").trim());
  if (!s || !e) return [];

  const startMs = Date.UTC(Number(s[1]), Number(s[2]) - 1, Number(s[3]));
  const endMs = Date.UTC(Number(e[1]), Number(e[2]) - 1, Number(e[3]));
  if (!Number.isFinite(startMs) || !Number.isFinite(endMs) || endMs < startMs) return [];

  const out: string[] = [];
  const DAY_MS = 86_400_000;
  // Limite defensivo de 366 dias para evitar loops patológicos
  const maxDays = 366;
  for (let ms = startMs, count = 0; ms <= endMs && count < maxDays; ms += DAY_MS, count++) {
    const d = new Date(ms);
    const yyyy = d.getUTCFullYear();
    const mm = String(d.getUTCMonth() + 1).padStart(2, "0");
    const dd = String(d.getUTCDate()).padStart(2, "0");
    out.push(`${yyyy}-${mm}-${dd}`);
  }
  return out;
}

export function getTodayDateKey(nowMs: number = Date.now()): string {
  const d = new Date(nowMs);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function resolveLocalTimezone(): string {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (tz) return tz;
  } catch {}
  return "UTC";
}

export interface DailyCacheScope {
  api_key_id?: number;
  group_id?: number;
  model?: string;
  timezone?: string;
}

/**
 * Chave canônica de cache diário compartilhada entre Visão geral e Uso.
 * Omite o sufixo de timezone quando igual ao fuso local padrão para garantir
 * reaproveitamento imediato de dias fechados entre as abas.
 */
export function buildDailyUsageCacheKey(day: string, scope: DailyCacheScope = {}): string {
  const localTz = resolveLocalTimezone();
  const normalizedTz = scope.timezone && scope.timezone !== localTz ? scope.timezone : "";
  const scopeSuffix = [
    scope.api_key_id ? `k${scope.api_key_id}` : "",
    scope.group_id ? `g${scope.group_id}` : "",
    scope.model ? `m${scope.model}` : "",
    normalizedTz ? `tz${normalizedTz}` : "",
  ]
    .filter(Boolean)
    .join("|");
  return `${NEXUSMIND_MCP_DAY_CACHE_PREFIX}${scopeSuffix ? `${scopeSuffix}:` : ""}${day}`;
}

export interface CachedDailyUsageCurve {
  points: TrendDataPointDto[];
  fetched_at: string;
  hitCount: number;
  totalDays: number;
  complete: boolean;
}

/**
 * Lê sincronamente os dias já em cache para stale-while-revalidate imediato.
 */
export function readCachedDailyUsageCurve(
  storage: KeyValueStorage | null | undefined,
  params: { start_date: string; end_date: string } & DailyCacheScope
): CachedDailyUsageCurve | null {
  const store = storage !== undefined ? storage : getDefaultStorage();
  if (!store) return null;
  const days = enumerateDateRange(params.start_date, params.end_date);
  if (days.length === 0) return null;
  const points: TrendDataPointDto[] = [];
  let latestFetchedAt: string | null = null;
  for (const day of days) {
    const key = buildDailyUsageCacheKey(day, params);
    const cached = readCache<TrendDataPointDto>(store, key);
    if (cached?.data) {
      points.push(cached.data);
      if (!latestFetchedAt || cached.fetched_at > latestFetchedAt) {
        latestFetchedAt = cached.fetched_at;
      }
    }
  }
  if (points.length === 0 || !latestFetchedAt) return null;
  return {
    points,
    fetched_at: latestFetchedAt,
    hitCount: points.length,
    totalDays: days.length,
    complete: points.length === days.length,
  };
}

/**
 * Semeia o cache compartilhado de dias a partir de uma curva já carregada (ex.: REST ou Visão geral).
 */
export function seedCachedDailyUsageCurve(
  storage: KeyValueStorage | null | undefined,
  points: readonly TrendDataPointDto[],
  scope: DailyCacheScope = {},
  fetchedAt: string = new Date().toISOString(),
  route = "shared:daily_curve"
): void {
  const store = storage !== undefined ? storage : getDefaultStorage();
  if (!store || !Array.isArray(points)) return;
  for (const point of points) {
    const day = String(point?.date || "").slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) continue;
    const key = buildDailyUsageCacheKey(day, scope);
    writeCache<TrendDataPointDto>(store, key, {
      fetched_at: fetchedAt,
      data: { ...point, date: day },
      route,
    });
  }
}

export function readSharedCacheJson<T>(
  storage: KeyValueStorage | null | undefined,
  cacheKey: string
): CacheEnvelope<T> | null {
  const store = storage !== undefined ? storage : getDefaultStorage();
  if (!store) return null;
  return readCache<T>(store, `${NEXUSMIND_MCP_CACHE_PREFIX}${cacheKey}`);
}

export function writeSharedCacheJson<T>(
  storage: KeyValueStorage | null | undefined,
  cacheKey: string,
  data: T,
  fetchedAt: string = new Date().toISOString(),
  route = "shared:cache"
): void {
  const store = storage !== undefined ? storage : getDefaultStorage();
  if (!store) return;
  writeCache<T>(store, `${NEXUSMIND_MCP_CACHE_PREFIX}${cacheKey}`, {
    fetched_at: fetchedAt,
    data,
    route,
  });
}

/**
 * Executa tarefas assíncronas com limite estrito de concorrência.
 */
export async function runWithConcurrencyLimit<T, R>(
  items: readonly T[],
  limit: number,
  worker: (item: T, index: number) => Promise<R>
): Promise<R[]> {
  const safeLimit = Math.max(1, Math.floor(limit || 1));
  const results: R[] = new Array(items.length);
  let cursor = 0;

  const runners = Array.from({ length: Math.min(safeLimit, items.length) }, async () => {
    while (true) {
      const idx = cursor++;
      if (idx >= items.length) break;
      results[idx] = await worker(items[idx], idx);
    }
  });

  await Promise.all(runners);
  return results;
}

function toFiniteNumber(v: unknown, fallback = 0): number {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

/**
 * Agrega registros individuais de `user_list_usage` por modelo.
 */
export function aggregateUsageLogsByModel(items: readonly UsageLogEntry[]): UserModelStatDto[] {
  const map = new Map<string, UserModelStatDto>();

  for (const item of items || []) {
    const model = String((item as any)?.model || "").trim() || "desconhecido";
    let bucket = map.get(model);
    if (!bucket) {
      bucket = {
        model,
        requests: 0,
        input_tokens: 0,
        output_tokens: 0,
        cache_creation_tokens: 0,
        cache_read_tokens: 0,
        total_tokens: 0,
        cost: 0,
        actual_cost: 0,
      };
      map.set(model, bucket);
    }
    const input = toFiniteNumber((item as any)?.input_tokens);
    const output = toFiniteNumber((item as any)?.output_tokens);
    const cacheRead = toFiniteNumber((item as any)?.cache_read_tokens);
    const cacheCreate = toFiniteNumber((item as any)?.cache_creation_tokens);
    const total = toFiniteNumber((item as any)?.total_tokens, input + output + cacheRead + cacheCreate);
    const cost = toFiniteNumber((item as any)?.total_cost ?? (item as any)?.cost);
    const actualCost = toFiniteNumber((item as any)?.actual_cost, cost);

    bucket.requests += 1;
    bucket.input_tokens += input;
    bucket.output_tokens += output;
    bucket.cache_creation_tokens += cacheCreate;
    bucket.cache_read_tokens += cacheRead;
    bucket.total_tokens += total;
    bucket.cost += cost;
    bucket.actual_cost += actualCost;
  }

  return Array.from(map.values()).sort((a, b) => {
    if (b.actual_cost !== a.actual_cost) return b.actual_cost - a.actual_cost;
    if (b.requests !== a.requests) return b.requests - a.requests;
    return a.model.localeCompare(b.model);
  });
}

/**
 * Agrega registros individuais de `user_list_usage` por grupo (group_id / group_name / platform).
 */
export function aggregateUsageLogsByGroup(
  items: readonly UsageLogEntry[],
  groupNameById: Record<number, string> = {}
): UsageGroupBreakdownItem[] {
  const map = new Map<string, UsageGroupBreakdownItem>();

  for (const item of items || []) {
    const rawGid = (item as any)?.group_id;
    const gid = typeof rawGid === "number" && Number.isFinite(rawGid) ? rawGid : null;
    const explicitName =
      String((item as any)?.group_name || (item as any)?.group?.name || "").trim() ||
      (gid !== null && groupNameById[gid] ? groupNameById[gid] : "") ||
      String((item as any)?.platform || "").trim();
    const label = explicitName || (gid !== null ? `Grupo #${gid}` : "Sem grupo");
    const key = gid !== null ? `id:${gid}` : `name:${label.toLowerCase()}`;

    let bucket = map.get(key);
    if (!bucket) {
      bucket = {
        group_id: gid,
        group_name: label,
        requests: 0,
        total_tokens: 0,
        cost: 0,
        actual_cost: 0,
      };
      map.set(key, bucket);
    }

    const input = toFiniteNumber((item as any)?.input_tokens);
    const output = toFiniteNumber((item as any)?.output_tokens);
    const cacheRead = toFiniteNumber((item as any)?.cache_read_tokens);
    const cacheCreate = toFiniteNumber((item as any)?.cache_creation_tokens);
    const total = toFiniteNumber((item as any)?.total_tokens, input + output + cacheRead + cacheCreate);
    const cost = toFiniteNumber((item as any)?.total_cost ?? (item as any)?.cost);
    const actualCost = toFiniteNumber((item as any)?.actual_cost, cost);

    bucket.requests += 1;
    bucket.total_tokens += total;
    bucket.cost += cost;
    bucket.actual_cost += actualCost;
  }

  return Array.from(map.values()).sort((a, b) => {
    if (b.actual_cost !== a.actual_cost) return b.actual_cost - a.actual_cost;
    if (b.requests !== a.requests) return b.requests - a.requests;
    return a.group_name.localeCompare(b.group_name);
  });
}

/**
 * Agrega registros individuais de `user_list_usage` por `api_key_id`.
 */
export function aggregateUsageLogsByApiKey(
  items: readonly UsageLogEntry[],
  todayDateKey: string = getTodayDateKey()
): Record<
  number,
  {
    requests: number;
    tokens: number;
    cost: number;
    actual_cost: number;
    today_requests: number;
    today_actual_cost: number;
  }
> {
  const out: Record<
    number,
    {
      requests: number;
      tokens: number;
      cost: number;
      actual_cost: number;
      today_requests: number;
      today_actual_cost: number;
    }
  > = {};
  for (const item of items || []) {
    const keyId = Number((item as any)?.api_key_id);
    if (!Number.isFinite(keyId) || keyId <= 0) continue;
    if (!out[keyId]) {
      out[keyId] = {
        requests: 0,
        tokens: 0,
        cost: 0,
        actual_cost: 0,
        today_requests: 0,
        today_actual_cost: 0,
      };
    }
    const input = toFiniteNumber((item as any)?.input_tokens);
    const output = toFiniteNumber((item as any)?.output_tokens);
    const total = toFiniteNumber((item as any)?.total_tokens, input + output);
    const cost = toFiniteNumber((item as any)?.total_cost ?? (item as any)?.cost);
    const actualCost = toFiniteNumber((item as any)?.actual_cost, cost);

    out[keyId].requests += 1;
    out[keyId].tokens += total;
    out[keyId].cost += cost;
    out[keyId].actual_cost += actualCost;

    const createdRaw = String((item as any)?.created_at || "").trim();
    if (createdRaw && todayDateKey) {
      const parsedMs = Date.parse(createdRaw);
      const itemDay = Number.isFinite(parsedMs)
        ? getTodayDateKey(parsedMs)
        : createdRaw.slice(0, 10);
      if (itemDay === todayDateKey) {
        out[keyId].today_requests += 1;
        out[keyId].today_actual_cost += actualCost;
      }
    }
  }
  return out;
}

export function formatTruncationNotice(sampleSize: number): string {
  const n = Math.max(0, Math.floor(sampleSize));
  return `amostra das últimas ${n} requisições`;
}

function cleanQueryObject(raw: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(raw)) {
    if (v === undefined || v === null || v === "") continue;
    out[k] = v;
  }
  return out;
}

export function createNexusMindMcpClient(
  ctx: HostRequestContext | any,
  options: NexusMindMcpClientOptions
) {
  const mcpUrl = (options.mcpUrl || NEXUSMIND_MCP_API_URL).replace(/\/+$/, "");
  const storage = options.storage !== undefined ? options.storage : getDefaultStorage();
  const timeoutMs = options.timeoutMs ?? 15000;
  const userAgent = options.userAgent ?? "BuzzDesktop/2.3";
  const nowFn = options.now ?? (() => Date.now());
  const sessionManager = options.sessionManager ?? getAccountSessionManager(ctx);
  let rpcCounter = 1;

  const resolveToken = async (): Promise<string> => {
    const tok = await options.getToken();
    if (typeof tok === "string" && tok.trim().length > 0) {
      return tok.trim();
    }
    if (ctx?.host?.readFile) {
      const fromSession = await sessionManager.getAccessToken().catch(() => null);
      if (typeof fromSession === "string" && fromSession.trim().length > 0) {
        return fromSession.trim();
      }
    }
    return "";
  };

  /**
   * Invoca uma ferramenta MCP via JSON-RPC 2.0 `tools/call` retornando ResourceState<T> honesto.
   * Em HTTP 401 (ou erro JSON-RPC de token inválido), executa 1 renovação single-flight
   * via `account-session` e 1 única tentativa de retry.
   */
  async function callTool<T>(
    toolName: string,
    args: Record<string, unknown> = {},
    opts: {
      cacheKey?: string;
      bypassCache?: boolean;
      isEmpty?: (data: T) => boolean;
      transform?: (raw: any) => T;
    } = {}
  ): Promise<ResourceState<T>> {
    const route = `mcp:${toolName}`;
    const cacheKey = opts.cacheKey ? `${NEXUSMIND_MCP_CACHE_PREFIX}${opts.cacheKey}` : null;
    const cached = cacheKey && !opts.bypassCache ? readCache<T>(storage, cacheKey) : null;

    const failOrStale = (httpStatus: number | null, rawMsg: string): ResourceState<T> => {
      const friendly = normalizeMcpErrorMessage(httpStatus, rawMsg);
      const unauthorized = isMcpUnauthorizedError(httpStatus, rawMsg);
      // Em 401 (sessão expirada), não mascarar como stale — o usuário precisa reconectar
      if (!unauthorized && cached) {
        return {
          status: "stale",
          data: cached.data,
          fetched_at: cached.fetched_at,
          source: "cache",
          route,
          error: { http_status: httpStatus, message: friendly },
        };
      }
      return {
        status: "error",
        data: null,
        fetched_at: null,
        source: "none",
        route,
        error: { http_status: unauthorized ? 401 : httpStatus, message: friendly },
      };
    };

    if (!ctx?.host?.request) {
      return failOrStale(null, "ctx.host.request indisponível neste runtime");
    }

    const sendRpcRequest = async (bearerToken: string) => {
      const rpcId = rpcCounter++;
      return ctx.host.request({
        url: mcpUrl,
        method: "POST",
        headers: {
          Authorization: `Bearer ${bearerToken}`,
          "Content-Type": "application/json",
          Accept: "application/json, text/event-stream",
          "User-Agent": userAgent,
        },
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: rpcId,
          method: "tools/call",
          params: {
            name: toolName,
            arguments: args,
          },
        }),
        timeoutMs,
      });
    };

    let token = await resolveToken();
    if (!token) {
      return failOrStale(401, MCP_SESSION_EXPIRED_MESSAGE);
    }

    try {
      let didRefreshRetry = false;
      let res = await sendRpcRequest(token);

      const isResUnauthorized = (r: HostRequestResponse): boolean => {
        if (r.status === 401) return true;
        if (r.status >= 200 && r.status < 300) {
          const p = parseMcpToolResponse<any>(r.body);
          if (!p.ok && p.isUnauthorized) return true;
        }
        return false;
      };

      if (isResUnauthorized(res) && !didRefreshRetry) {
        didRefreshRetry = true;
        if (options.refreshToken) {
          const renewed = await options.refreshToken(token).catch(() => null);
          if (typeof renewed === "string" && renewed.trim().length > 0 && renewed.trim() !== token) {
            token = renewed.trim();
            res = await sendRpcRequest(token);
          } else {
            return failOrStale(401, MCP_SESSION_EXPIRED_MESSAGE);
          }
        } else {
          const refreshRes = await sessionManager
            .getAccessTokenResult({ force: true, failedToken: token })
            .catch(() => null);
          if (refreshRes?.expired) {
            return failOrStale(401, MCP_SESSION_EXPIRED_MESSAGE);
          }
          if (refreshRes?.transientError) {
            return failOrStale(
              refreshRes.httpStatus,
              refreshRes.error || "Falha temporária ao renovar sessão"
            );
          }
          if (refreshRes?.token && refreshRes.token !== token) {
            token = refreshRes.token;
            res = await sendRpcRequest(token);
          } else {
            return failOrStale(401, MCP_SESSION_EXPIRED_MESSAGE);
          }
        }
      }

      if (res.status === 401) {
        return failOrStale(401, MCP_SESSION_EXPIRED_MESSAGE);
      }

      if (res.status < 200 || res.status >= 300) {
        let rawErr = `HTTP ${res.status}`;
        try {
          const parsedErr = res.body ? JSON.parse(res.body) : null;
          rawErr =
            parsedErr?.error?.message ||
            parsedErr?.message ||
            parsedErr?.error ||
            rawErr;
        } catch {}
        return failOrStale(res.status, String(rawErr));
      }

      const parsed = parseMcpToolResponse<any>(res.body);
      if (!parsed.ok) {
        return failOrStale(parsed.isUnauthorized ? 401 : res.status, parsed.message);
      }

      const finalData: T = opts.transform ? opts.transform(parsed.data) : (parsed.data as T);
      const fetchedAt = new Date(nowFn()).toISOString();

      if (cacheKey) {
        writeCache<T>(storage, cacheKey, { fetched_at: fetchedAt, data: finalData, route });
      }

      if (opts.isEmpty && opts.isEmpty(finalData)) {
        return {
          status: "empty",
          data: finalData,
          fetched_at: fetchedAt,
          source: "mcp",
          route,
        };
      }

      return {
        status: "live",
        data: finalData,
        fetched_at: fetchedAt,
        source: "mcp",
        route,
      };
    } catch (err: any) {
      return failOrStale(null, err?.message ? String(err.message) : "Erro de rede ao consultar MCP");
    }
  }

  return {
    mcpUrl,
    callTool,

    /** 1. user_get_profile (saldo e dados da conta) */
    getProfile: async (opts?: { bypassCache?: boolean }): Promise<ResourceState<UserProfileDto>> => {
      const profileRes = await callTool<UserProfileDto>("user_get_profile", {}, {
        cacheKey: "user_profile",
        bypassCache: opts?.bypassCache,
        transform: (raw) => {
          const u = raw?.user && typeof raw.user === "object" ? raw.user : raw || {};
          return {
            id: typeof u.id === "number" ? u.id : undefined,
            username: u.username || u.name || undefined,
            email: u.email || undefined,
            balance: typeof u.balance === "number" ? u.balance : undefined,
            role: u.role || undefined,
            status: u.status || undefined,
            allowed_groups: Array.isArray(u.allowed_groups) ? u.allowed_groups : undefined,
            concurrency: typeof u.concurrency === "number" ? u.concurrency : undefined,
          };
        },
      });
      if (profileRes.status === "live" && profileRes.data) {
        void sessionManager.saveAccountIdentity(profileRes.data).catch(() => {});
      }
      return profileRes;
    },

    /** 2. user_get_dashboard (totais de hoje e acumulados) */
    getDashboard: (opts?: { bypassCache?: boolean }): Promise<ResourceState<UserDashboardStatsDto>> =>
      callTool<UserDashboardStatsDto>("user_get_dashboard", {}, {
        cacheKey: "user_dashboard",
        bypassCache: opts?.bypassCache,
        transform: (raw) => {
          const d = raw && typeof raw === "object" ? raw : {};
          return {
            total_api_keys: toFiniteNumber(d.total_api_keys),
            active_api_keys: toFiniteNumber(d.active_api_keys),
            total_requests: toFiniteNumber(d.total_requests),
            total_input_tokens: toFiniteNumber(d.total_input_tokens),
            total_output_tokens: toFiniteNumber(d.total_output_tokens),
            total_cache_creation_tokens: toFiniteNumber(d.total_cache_creation_tokens),
            total_cache_read_tokens: toFiniteNumber(d.total_cache_read_tokens),
            total_cache_tokens: toFiniteNumber(d.total_cache_tokens),
            total_tokens: toFiniteNumber(d.total_tokens),
            total_cost: toFiniteNumber(d.total_cost),
            total_actual_cost: toFiniteNumber(d.total_actual_cost, toFiniteNumber(d.total_cost)),
            today_requests: toFiniteNumber(d.today_requests),
            today_input_tokens: toFiniteNumber(d.today_input_tokens),
            today_output_tokens: toFiniteNumber(d.today_output_tokens),
            today_cache_creation_tokens: toFiniteNumber(d.today_cache_creation_tokens),
            today_cache_read_tokens: toFiniteNumber(d.today_cache_read_tokens),
            today_cache_tokens: toFiniteNumber(d.today_cache_tokens),
            today_tokens: toFiniteNumber(d.today_tokens),
            today_cost: toFiniteNumber(d.today_cost),
            today_actual_cost: toFiniteNumber(d.today_actual_cost, toFiniteNumber(d.today_cost)),
            average_duration_ms: toFiniteNumber(d.average_duration_ms),
            rpm: toFiniteNumber(d.rpm),
            tpm: toFiniteNumber(d.tpm),
          };
        },
      }),

    /** 3. user_get_usage_stats (totais agregados para um intervalo start_date..end_date) */
    getUsageStats: async (
      params: UsageListParams & { period?: string; todayDateKey?: string } = {},
      opts?: { bypassCache?: boolean }
    ): Promise<ResourceState<UsageStatsDto>> => {
      const query = cleanQueryObject({
        api_key_id: params.api_key_id,
        group_id: params.group_id,
        model: params.model,
        start_date: params.start_date,
        end_date: params.end_date,
        timezone: params.timezone,
        period: params.period,
        stream: params.stream,
      });
      const localTz = resolveLocalTimezone();
      const cacheQuery = cleanQueryObject({
        ...query,
        timezone: params.timezone && params.timezone !== localTz ? params.timezone : undefined,
      });
      const cacheKey = `usage_stats:${JSON.stringify(cacheQuery)}`;
      const todayKey = params.todayDateKey || getTodayDateKey(nowFn());
      const isClosedRange = Boolean(params.end_date && params.end_date < todayKey);
      if (isClosedRange && !opts?.bypassCache) {
        const cachedClosed = readCache<UsageStatsDto>(storage, `${NEXUSMIND_MCP_CACHE_PREFIX}${cacheKey}`);
        if (cachedClosed?.data) {
          const d = cachedClosed.data;
          const empty =
            toFiniteNumber(d.total_requests) === 0 &&
            toFiniteNumber(d.total_tokens) === 0 &&
            toFiniteNumber(d.total_actual_cost) === 0;
          return {
            status: empty ? "empty" : "live",
            data: d,
            fetched_at: cachedClosed.fetched_at,
            source: "cache",
            route: "mcp:user_get_usage_stats",
          };
        }
      }
      return callTool<UsageStatsDto>(
        "user_get_usage_stats",
        Object.keys(query).length > 0 ? { query } : {},
        {
          cacheKey,
          bypassCache: opts?.bypassCache,
          transform: (raw) => {
            const d = raw && typeof raw === "object" ? raw : {};
            const totalCost = toFiniteNumber(d.total_cost ?? d.cost);
            const totalActualCost = toFiniteNumber(d.total_actual_cost ?? d.actual_cost, totalCost);
            return {
              ...d,
              total_requests: toFiniteNumber(d.total_requests ?? d.requests),
              total_input_tokens: toFiniteNumber(d.total_input_tokens ?? d.input_tokens),
              total_output_tokens: toFiniteNumber(d.total_output_tokens ?? d.output_tokens),
              total_cache_tokens: toFiniteNumber(d.total_cache_tokens ?? d.cache_tokens),
              total_tokens: toFiniteNumber(d.total_tokens ?? d.tokens),
              total_cost: totalCost,
              total_actual_cost: totalActualCost,
              average_duration_ms: toFiniteNumber(d.average_duration_ms ?? d.avg_duration_ms),
            };
          },
          isEmpty: (d) =>
            toFiniteNumber(d.total_requests) === 0 &&
            toFiniteNumber(d.total_tokens) === 0 &&
            toFiniteNumber(d.total_actual_cost) === 0,
        }
      );
    },

    /** 4. user_list_usage (página única de logs de uso) */
    listUsage: (
      params: UsageListParams & { period?: string } = {},
      opts?: { bypassCache?: boolean }
    ): Promise<ResourceState<PaginatedDto<UsageLogDto>>> => {
      const safePageSize = Math.min(MCP_MAX_PAGE_SIZE, Math.max(1, Number(params.page_size || 100)));
      const query = cleanQueryObject({
        page: params.page ?? 1,
        page_size: safePageSize,
        api_key_id: params.api_key_id,
        group_id: params.group_id,
        model: params.model,
        start_date: params.start_date,
        end_date: params.end_date,
        timezone: params.timezone,
        period: params.period,
        stream: params.stream,
      });
      return callTool<PaginatedDto<UsageLogDto>>(
        "user_list_usage",
        { query },
        {
          cacheKey: `usage_list:${JSON.stringify(query)}`,
          bypassCache: opts?.bypassCache,
          transform: (raw) => {
            const items = Array.isArray(raw)
              ? raw
              : Array.isArray(raw?.items)
              ? raw.items
              : Array.isArray(raw?.data)
              ? raw.data
              : [];
            const total = toFiniteNumber(raw?.total, items.length);
            const pageSizeNum = toFiniteNumber(raw?.page_size, safePageSize) || safePageSize;
            return {
              items,
              total,
              page: toFiniteNumber(raw?.page, Number(params.page || 1)),
              page_size: pageSizeNum,
              pages: raw?.pages !== undefined ? toFiniteNumber(raw.pages) : Math.max(1, Math.ceil(total / pageSizeNum)),
            };
          },
          isEmpty: (d) => !Array.isArray(d.items) || d.items.length === 0,
        }
      );
    },

    /** 5. user_list_api_keys (sanitiza eventuais segredos antes de cachear em localStorage) */
    listApiKeys: (
      params: { page?: number; page_size?: number; search?: string; status?: string; group_id?: number } = {},
      opts?: { bypassCache?: boolean }
    ): Promise<ResourceState<PaginatedDto<ApiKeyDto>>> => {
      const safePageSize = Math.min(MCP_MAX_PAGE_SIZE, Math.max(1, Number(params.page_size || 100)));
      const query = cleanQueryObject({
        page: params.page ?? 1,
        page_size: safePageSize,
        search: params.search,
        status: params.status,
        group_id: params.group_id,
      });
      return callTool<PaginatedDto<ApiKeyDto>>(
        "user_list_api_keys",
        { query },
        {
          cacheKey: `api_keys:${JSON.stringify(query)}`,
          bypassCache: opts?.bypassCache,
          transform: (raw) => {
            const rawItems: ApiKeyDto[] = Array.isArray(raw)
              ? raw
              : Array.isArray(raw?.items)
              ? raw.items
              : Array.isArray(raw?.keys)
              ? raw.keys
              : Array.isArray(raw?.data)
              ? raw.data
              : [];
            // T216b: nunca persistir campo `key` (segredo) no cache de localStorage
            const items: ApiKeyDto[] = rawItems.map((item) => {
              if (!item || typeof item !== "object") return item;
              const { key: _omittedSecret, ...safeItem } = item as any;
              return safeItem as ApiKeyDto;
            });
            const total = toFiniteNumber(raw?.total, items.length);
            const pageSizeNum = toFiniteNumber(raw?.page_size, safePageSize) || safePageSize;
            return {
              items,
              total,
              page: toFiniteNumber(raw?.page, Number(params.page || 1)),
              page_size: pageSizeNum,
              pages: raw?.pages !== undefined ? toFiniteNumber(raw.pages) : Math.max(1, Math.ceil(total / pageSizeNum)),
            };
          },
          isEmpty: (d) => !Array.isArray(d.items) || d.items.length === 0,
        }
      );
    },

    /** 5b. user_reveal_api_key (T216a/T216b: revela o segredo de uma chave ativa — NUNCA cacheado) */
    revealApiKey: (id: number): Promise<ResourceState<ApiKeyDto>> => {
      const numericId = Math.floor(Number(id));
      return callTool<ApiKeyDto>(
        "user_reveal_api_key",
        { id: numericId },
        {
          bypassCache: true,
        }
      );
    },

    /** 5c. user_create_api_key (T216b: cria chave para um grupo via MCP — NUNCA cacheado) */
    createApiKey: (
      payload: CreateApiKeyRequestDto,
      opts?: { idempotencyKey?: string }
    ): Promise<ResourceState<ApiKeyDto>> => {
      const groupPart = typeof payload.group_id === "number" ? `g${payload.group_id}` : "g0";
      const randomPart = Math.random().toString(36).slice(2, 10);
      const idempotencyKey =
        (opts?.idempotencyKey && opts.idempotencyKey.trim()) ||
        `buzz-key-${groupPart}-${nowFn()}-${randomPart}`;
      const body = cleanQueryObject({
        name: payload.name,
        group_id: payload.group_id,
        quota: payload.quota,
        expires_in_days: payload.expires_in_days,
        ip_whitelist: payload.ip_whitelist,
        ip_blacklist: payload.ip_blacklist,
      });
      return callTool<ApiKeyDto>(
        "user_create_api_key",
        { idempotency_key: idempotencyKey, body },
        {
          bypassCache: true,
        }
      );
    },

    /** 6. user_list_groups */
    listGroups: (opts?: { bypassCache?: boolean }): Promise<ResourceState<any[]>> =>
      callTool<any[]>("user_list_groups", {}, {
        cacheKey: "user_groups",
        bypassCache: opts?.bypassCache,
        transform: (raw) => {
          if (Array.isArray(raw)) return raw;
          if (Array.isArray(raw?.groups)) return raw.groups;
          if (Array.isArray(raw?.items)) return raw.items;
          if (Array.isArray(raw?.data)) return raw.data;
          return [];
        },
        isEmpty: (arr) => !Array.isArray(arr) || arr.length === 0,
      }),

    /** 7. user_get_platform_quotas */
    getPlatformQuotas: (opts?: { bypassCache?: boolean }): Promise<ResourceState<PlatformQuotasDto>> =>
      callTool<PlatformQuotasDto>("user_get_platform_quotas", {}, {
        cacheKey: "platform_quotas",
        bypassCache: opts?.bypassCache,
        transform: (raw) => {
          if (Array.isArray(raw)) return { platform_quotas: raw, quotas: raw };
          const obj = raw && typeof raw === "object" ? raw : {};
          const list = Array.isArray(obj.platform_quotas)
            ? obj.platform_quotas
            : Array.isArray(obj.quotas)
            ? obj.quotas
            : Array.isArray(obj.items)
            ? obj.items
            : [];
          return { ...obj, platform_quotas: list } as PlatformQuotasDto;
        },
      }),

    /** 8. user_get_model_catalog (T179/T181: catálogo vivo por chave/grupo com hash e if_none_match) */
    getModelCatalog: (
      params: { if_none_match?: string } = {},
      opts?: { bypassCache?: boolean }
    ): Promise<ResourceState<any>> => {
      const query = cleanQueryObject({
        if_none_match: params.if_none_match,
      });
      return callTool<any>(
        "user_get_model_catalog",
        Object.keys(query).length > 0 ? { query } : {},
        {
          // Não usar cache interno do callTool quando if_none_match é enviado (o service de catálogo gerencia o cache + hash)
          bypassCache: opts?.bypassCache ?? true,
        }
      );
    },

    /**
     * Curva diária de 7 ou 30 dias usando `user_get_usage_stats` (1 chamada por dia),
     * concorrência máxima de 6 em paralelo e cache permanente em localStorage por dia fechado.
     */
    fetchDailyUsageCurve: async (
      params: DailyUsageCurveParams
    ): Promise<ResourceState<DashboardTrendResponseDto>> => {
      const route = "mcp:user_get_usage_stats(daily_curve)";
      const days = enumerateDateRange(params.start_date, params.end_date);
      if (days.length === 0) {
        return {
          status: "empty",
          data: {
            trend: [],
            start_date: params.start_date,
            end_date: params.end_date,
            granularity: "day",
          },
          fetched_at: new Date(nowFn()).toISOString(),
          source: "mcp",
          route,
        };
      }

      const todayKey = params.todayDateKey || getTodayDateKey(nowFn());
      const concurrency = Math.min(
        MCP_DEFAULT_MAX_CONCURRENCY,
        Math.max(1, Number(params.concurrency ?? MCP_DEFAULT_MAX_CONCURRENCY))
      );
      let unauthorizedError: { http_status: number | null; message: string } | null = null;
      let anyLive = false;
      let anyCache = false;
      let anyError: { http_status: number | null; message: string } | null = null;
      let latestFetchedAt: string | null = null;

      const dayResults = await runWithConcurrencyLimit(days, concurrency, async (day) => {
        const isClosedDay = day < todayKey;
        const dayCacheKey = buildDailyUsageCacheKey(day, params);

        if (isClosedDay && !params.bypassCache) {
          const cachedDay = readCache<TrendDataPointDto>(storage, dayCacheKey);
          if (cachedDay?.data) {
            anyCache = true;
            if (!latestFetchedAt || cachedDay.fetched_at > latestFetchedAt) {
              latestFetchedAt = cachedDay.fetched_at;
            }
            return { ok: true as const, point: cachedDay.data };
          }
        }

        // Se já recebemos 401 em outra chamada paralela, aborta novas requisições
        if (unauthorizedError) {
          return { ok: false as const, error: unauthorizedError };
        }

        const query = cleanQueryObject({
          start_date: day,
          end_date: day,
          timezone: params.timezone,
          api_key_id: params.api_key_id,
          group_id: params.group_id,
          model: params.model,
        });

        const res = await callTool<UsageStatsDto>("user_get_usage_stats", { query }, {
          bypassCache: true,
        });

        if (res.status === "error") {
          if (res.error?.http_status === 401) {
            unauthorizedError = res.error;
          } else if (!anyError && res.error) {
            anyError = res.error;
          }
          // Para o dia atual (ou dia fechado sem cache), tenta fallback de cache salvo anteriormente
          if (res.error?.http_status !== 401) {
            const staleDay = readCache<TrendDataPointDto>(storage, dayCacheKey);
            if (staleDay?.data) {
              anyCache = true;
              return { ok: true as const, point: staleDay.data };
            }
          }
          return { ok: false as const, error: res.error || { http_status: null, message: "Erro ao consultar dia" } };
        }

        const stats = res.data || ({} as UsageStatsDto);
        const point: TrendDataPointDto = {
          date: day,
          requests: toFiniteNumber(stats.total_requests),
          input_tokens: toFiniteNumber(stats.total_input_tokens),
          output_tokens: toFiniteNumber(stats.total_output_tokens),
          cache_creation_tokens: toFiniteNumber((stats as any).total_cache_creation_tokens),
          cache_read_tokens: toFiniteNumber((stats as any).total_cache_read_tokens, toFiniteNumber(stats.total_cache_tokens)),
          total_tokens: toFiniteNumber(stats.total_tokens),
          cost: toFiniteNumber(stats.total_cost),
          actual_cost: toFiniteNumber(stats.total_actual_cost, toFiniteNumber(stats.total_cost)),
        };

        const fetchedAt = res.fetched_at || new Date(nowFn()).toISOString();
        anyLive = true;
        if (!latestFetchedAt || fetchedAt > latestFetchedAt) {
          latestFetchedAt = fetchedAt;
        }

        // Cacheia dias fechados permanentemente e também salva snapshot do dia atual para fallback stale
        writeCache<TrendDataPointDto>(storage, dayCacheKey, {
          fetched_at: fetchedAt,
          data: point,
          route,
        });

        return { ok: true as const, point };
      });

      if (unauthorizedError) {
        return {
          status: "error",
          data: null,
          fetched_at: null,
          source: "none",
          route,
          error: unauthorizedError,
        };
      }

      const points: TrendDataPointDto[] = [];
      let failedDays = 0;
      for (const r of dayResults) {
        if (r.ok) {
          points.push(r.point);
        } else {
          failedDays += 1;
        }
      }

      if (points.length === 0) {
        return {
          status: "error",
          data: null,
          fetched_at: null,
          source: "none",
          route,
          error: anyError || { http_status: null, message: "Não foi possível carregar a curva de uso via MCP." },
        };
      }

      const trendDto: DashboardTrendResponseDto = {
        trend: points,
        start_date: params.start_date,
        end_date: params.end_date,
        granularity: "day",
      };

      const hasAnyValue = points.some((p) => p.requests > 0 || p.total_tokens > 0 || p.actual_cost > 0);
      const fetchedAt = latestFetchedAt || new Date(nowFn()).toISOString();

      if (failedDays > 0 && !anyLive) {
        return {
          status: "stale",
          data: trendDto,
          fetched_at: fetchedAt,
          source: "cache",
          route,
          error: anyError || undefined,
        };
      }

      return {
        status: hasAnyValue ? "live" : "empty",
        data: trendDto,
        fetched_at: fetchedAt,
        source: anyLive ? "mcp" : anyCache ? "cache" : "mcp",
        route,
        ...(anyError && failedDays > 0 ? { error: anyError } : {}),
      };
    },

    /**
     * Pagina `user_list_usage` até `maxPages` páginas e agrega por modelo, grupo, chave e agente.
     * Quando truncado pelo limite de páginas, expõe `notice: "amostra das últimas N requisições"`.
     */
    fetchPaginatedUsageLogs: async (
      params: PaginatedUsageLogsParams = {},
      groupNameById: Record<number, string> = {}
    ): Promise<ResourceState<PaginatedUsageLogsResult>> => {
      const route = "mcp:user_list_usage(paginated)";
      const pageSize = Math.min(MCP_MAX_PAGE_SIZE, Math.max(1, Number(params.pageSize ?? MCP_MAX_PAGE_SIZE)));
      const maxPages = Math.max(1, Number(params.maxPages ?? MCP_DEFAULT_USAGE_MAX_PAGES));

      const fetchOnePage = (page: number) =>
        callTool<PaginatedDto<UsageLogDto>>(
          "user_list_usage",
          {
            query: cleanQueryObject({
              page,
              page_size: pageSize,
              start_date: params.start_date,
              end_date: params.end_date,
              timezone: params.timezone,
              period: params.period,
              api_key_id: params.api_key_id,
              group_id: params.group_id,
              model: params.model,
              stream: params.stream,
            }),
          },
          {
            cacheKey: `usage_list_p${page}_${pageSize}_${params.start_date || ""}_${params.end_date || ""}_${params.model || ""}_${params.api_key_id || ""}_${params.group_id || ""}`,
            bypassCache: params.bypassCache,
            transform: (raw) => {
              const items = Array.isArray(raw)
                ? raw
                : Array.isArray(raw?.items)
                ? raw.items
                : Array.isArray(raw?.data)
                ? raw.data
                : [];
              const total = toFiniteNumber(raw?.total, items.length);
              const pageSizeNum = toFiniteNumber(raw?.page_size, pageSize) || pageSize;
              return {
                items,
                total,
                page: toFiniteNumber(raw?.page, page),
                page_size: pageSizeNum,
                pages: raw?.pages !== undefined ? toFiniteNumber(raw.pages) : Math.max(1, Math.ceil(total / pageSizeNum)),
              };
            },
          }
        );

      const allItems: UsageLogEntry[] = [];
      let totalReported = 0;
      let pagesFetched = 0;
      let truncated = false;
      let latestFetchedAt: string | null = null;
      let anyCache = false;

      // Página 1 primeiro para descobrir o total e paralelizar páginas 2..N com limite de concorrência
      const firstRes = await fetchOnePage(1);
      if (firstRes.status === "error") {
        return {
          status: "error",
          data: null,
          fetched_at: null,
          source: "none",
          route,
          error: firstRes.error,
        };
      }

      if (firstRes.status === "stale") anyCache = true;
      if (firstRes.fetched_at) latestFetchedAt = firstRes.fetched_at;
      const firstItems = Array.isArray(firstRes.data?.items) ? (firstRes.data!.items as UsageLogEntry[]) : [];
      allItems.push(...firstItems);
      pagesFetched = 1;
      if (typeof firstRes.data?.total === "number" && firstRes.data.total > totalReported) {
        totalReported = firstRes.data.total;
      }

      const totalPagesKnown =
        typeof firstRes.data?.pages === "number" && firstRes.data.pages > 0
          ? firstRes.data.pages
          : totalReported > 0
          ? Math.ceil(totalReported / pageSize)
          : null;

      if (firstItems.length >= pageSize && maxPages > 1 && (totalPagesKnown === null || totalPagesKnown > 1)) {
        const targetLastPage =
          totalPagesKnown !== null ? Math.min(maxPages, totalPagesKnown) : maxPages;
        const remainingPages: number[] = [];
        for (let p = 2; p <= targetLastPage; p++) remainingPages.push(p);

        if (remainingPages.length > 0) {
          const restResults = await runWithConcurrencyLimit(
            remainingPages,
            MCP_DEFAULT_MAX_CONCURRENCY,
            (p) => fetchOnePage(p)
          );
          for (let i = 0; i < restResults.length; i++) {
            const res = restResults[i];
            if (res.status === "error") {
              if (res.error?.http_status === 401) {
                return {
                  status: "error",
                  data: null,
                  fetched_at: null,
                  source: "none",
                  route,
                  error: res.error,
                };
              }
              truncated = true;
              break;
            }
            if (res.status === "stale") anyCache = true;
            if (res.fetched_at && (!latestFetchedAt || res.fetched_at > latestFetchedAt)) {
              latestFetchedAt = res.fetched_at;
            }
            const pageItems = Array.isArray(res.data?.items) ? (res.data!.items as UsageLogEntry[]) : [];
            allItems.push(...pageItems);
            pagesFetched += 1;
            if (typeof res.data?.total === "number" && res.data.total > totalReported) {
              totalReported = res.data.total;
            }
            if (pageItems.length < pageSize) break;
          }
        }
      }

      if (
        totalReported > allItems.length ||
        (totalPagesKnown !== null && totalPagesKnown > maxPages) ||
        (pagesFetched === maxPages && allItems.length >= maxPages * pageSize)
      ) {
        truncated = true;
      }

      const finalTotal = Math.max(totalReported, allItems.length);
      if (finalTotal > allItems.length) {
        truncated = true;
      }

      const result: PaginatedUsageLogsResult = {
        items: allItems,
        total: finalTotal,
        pagesFetched,
        maxPages,
        pageSize,
        truncated,
        sampleSize: allItems.length,
        notice: truncated && allItems.length > 0 ? formatTruncationNotice(allItems.length) : null,
        byModel: aggregateUsageLogsByModel(allItems),
        byGroup: aggregateUsageLogsByGroup(allItems, groupNameById),
        byApiKey: aggregateUsageLogsByApiKey(allItems, getTodayDateKey(nowFn())),
        byAgent: aggregateUsageByAgent(allItems),
      };

      const fetchedAt = latestFetchedAt || new Date(nowFn()).toISOString();
      if (allItems.length === 0) {
        return {
          status: "empty",
          data: result,
          fetched_at: fetchedAt,
          source: anyCache ? "cache" : "mcp",
          route,
        };
      }

      return {
        status: anyCache ? "stale" : "live",
        data: result,
        fetched_at: fetchedAt,
        source: anyCache ? "cache" : "mcp",
        route,
      };
    },
  };
}

export type NexusMindMcpClient = ReturnType<typeof createNexusMindMcpClient>;

/**
 * Normaliza nome legível de provedor/grupo vindo da telemetria do roteador local.
 */
function formatLocalProviderLabel(rawProvider: string): string {
  const clean = String(rawProvider || "").trim().toLowerCase();
  if (!clean) return "Roteador local";
  if (clean.includes("openai")) return "OpenAI";
  if (clean.includes("anthropic") || clean.includes("claude")) return "Claude";
  if (clean.includes("antigravity")) return "Antigravity";
  if (clean.includes("gemini")) return "Gemini";
  if (clean.includes("grok")) return "Grok";
  return rawProvider.replace(/^nexusmind_/, "");
}

function medianOf(nums: number[]): number | null {
  if (nums.length === 0) return null;
  const sorted = [...nums].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)];
}

/**
 * Saúde dos grupos via telemetria local (router-telemetry.jsonl do Roteador Local
 * + benchmark de qualidade local). Nunca chama /channel-monitor-v2 com token MCP.
 * Se não houver medições locais, retorna status "empty" ("Sem medição de saúde ainda").
 */
export async function loadLocalGroupHealth(
  ctx: any,
  opts: {
    now?: () => number;
    qualityBench?: Record<string, QualityProbeResult>;
  } = {}
): Promise<ResourceState<LocalGroupHealthSample[]>> {
  const nowFn = opts.now ?? (() => Date.now());
  const route = "local:router-telemetry";

  const buckets = new Map<
    string,
    { id: string; label: string; ok: number; total: number; latencies: number[]; source: "local_router" | "quality_bench" }
  >();

  // 1. Telemetria do Roteador Local (router-telemetry.jsonl via getRouterMetrics)
  try {
    const metrics = await getRouterMetrics(ctx);
    const events: RouterTelemetryEvent[] = Array.isArray(metrics?.recent_events) ? metrics.recent_events : [];
    for (const ev of events) {
      const providerKey = String(ev.provider || "nexusmind_router").trim() || "nexusmind_router";
      let b = buckets.get(providerKey);
      if (!b) {
        b = {
          id: providerKey,
          label: formatLocalProviderLabel(providerKey),
          ok: 0,
          total: 0,
          latencies: [],
          source: "local_router",
        };
        buckets.set(providerKey, b);
      }
      b.total += 1;
      if (Number(ev.status) >= 200 && Number(ev.status) < 300) {
        b.ok += 1;
      }
      const lat = Number(ev.latency_ms);
      if (Number.isFinite(lat) && lat > 0) {
        b.latencies.push(lat);
      }
    }
  } catch {}

  // 2. Complemento: benchmark de qualidade local salvo em localStorage
  try {
    const bench = opts.qualityBench ?? loadSavedQualityBench();
    for (const entry of Object.values(bench || {})) {
      if (!entry || typeof entry !== "object") continue;
      const providerKey = String(entry.group || "quality_bench").trim() || "quality_bench";
      let b = buckets.get(providerKey);
      if (!b) {
        b = {
          id: providerKey,
          label: formatLocalProviderLabel(providerKey),
          ok: 0,
          total: 0,
          latencies: [],
          source: "quality_bench",
        };
        buckets.set(providerKey, b);
      }
      b.total += 1;
      if (entry.online && entry.toolCallOk !== false) {
        b.ok += 1;
      }
      if (typeof entry.latencyMs === "number" && Number.isFinite(entry.latencyMs) && entry.latencyMs > 0) {
        b.latencies.push(entry.latencyMs);
      }
    }
  } catch {}

  const samples: LocalGroupHealthSample[] = Array.from(buckets.values())
    .filter((b) => b.total > 0)
    .map((b) => ({
      id: b.id,
      label: b.label,
      availabilityPct: Math.round((b.ok / b.total) * 1000) / 10,
      p50Ms: medianOf(b.latencies),
      requests: b.total,
      source: b.source,
    }))
    .sort((a, b) => b.requests - a.requests);

  const fetchedAt = new Date(nowFn()).toISOString();
  if (samples.length === 0) {
    return {
      status: "empty",
      data: [],
      fetched_at: fetchedAt,
      source: "none",
      route,
    };
  }

  return {
    status: "live",
    data: samples,
    fetched_at: fetchedAt,
    source: "mcp",
    route,
  };
}
