// ─────────────────────────────────────────────────────────────────────────────
// NEXUSMIND USAGE TAB (T148 / T164) — Aba "Uso" (consumo, custo e tendência reais)
// Alinhada ao protótipo v3:
//   - Hierarquia visual clara (faixa de resumo com custo em destaque + divisórias,
//     em vez de 4 cartões idênticos).
//   - Zero rótulos em caixa alta, zero fonte mono fora de IDs, zero ponto médio em metas.
//   - Valores em pt-BR (US$ 1.234,56) com tabular-nums e 100% tokens do host.
//   - Zero números inventados, 100% alimentada por nexusmind-api.ts e usage-by-agent.ts.
// ─────────────────────────────────────────────────────────────────────────────

import {
  createNexusMindApiClient,
  type ApiKeyDto,
  type BatchApiKeyUsageStatsDto,
  type BatchApiKeysUsageResponseDto,
  type DashboardSnapshotV2Dto,
  type DashboardTrendResponseDto,
  type NexusMindApiClient,
  type PaginatedDto,
  type ResourceState,
  type TrendDataPointDto,
  type UsageErrorLogDto,
  type UsageLogDto,
  type UsageStatsDto,
  type UserModelStatDto,
} from "../services/nexusmind-api";
import {
  MCP_SESSION_EXPIRED_MESSAGE,
  createNexusMindMcpClient,
  getTodayDateKey,
  isMcpUnauthorizedError,
  shouldUseMcp,
  type NexusMindMcpClient,
} from "../services/nexusmind-mcp";
import {
  SESSION_ID_PREFIX,
  UNATTRIBUTED_AGENT,
  aggregateUsageByAgent,
  type UsageByAgentReport,
} from "../services/usage-by-agent";
import {
  createTrendAreaChartComponent,
  formatRelativeAge,
  renderBarList,
  renderEmptyState,
  renderMetricChip,
  renderSkeleton,
  toEpochMs,
  type ChartTone,
  type DataAgeState,
  type HostUIRegistry,
  type MetricChipTone,
} from "../ui";

// ── Estilos locais da aba Uso (100% tokens do host Buzz, zero hex fixo) ──────

export const USAGE_TAB_CSS = `
[data-usage-tab="true"] {
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding-bottom: 36px;
  font-family: inherit;
  min-width: 0;
}

.ut-meta {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 11.5px;
  color: var(--nm-muted);
  font-variant-numeric: tabular-nums;
}

.ut-meta-status {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.ut-dot {
  width: 7px;
  height: 7px;
  border-radius: 9999px;
  flex-shrink: 0;
  display: inline-block;
  background: var(--nm-muted);
}

.ut-dot[data-tone="ok"] { background: var(--nm-ok); }
.ut-dot[data-tone="warn"] { background: var(--nm-warn); }
.ut-dot[data-tone="danger"] { background: var(--nm-danger); }

.ut-summary {
  background: var(--nm-card);
  border: 1px solid var(--nm-border);
  border-radius: 16px;
  overflow: hidden;
  min-width: 0;
}

.ut-summary-hero {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px;
  padding: 18px 20px 14px;
  border-bottom: 1px solid var(--nm-border);
}

.ut-summary-kicker {
  font-size: 12.5px;
  color: var(--nm-fg-secondary);
  font-weight: 500;
}

.ut-summary-cost {
  font-size: 30px;
  font-weight: 700;
  letter-spacing: -0.03em;
  line-height: 1.1;
  color: var(--nm-fg);
  font-variant-numeric: tabular-nums;
  margin-top: 4px;
}

.ut-summary-sub {
  font-size: 12.5px;
  color: var(--nm-muted);
  margin-top: 4px;
  font-variant-numeric: tabular-nums;
}

.ut-summary-strip {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
}

.ut-strip-cell {
  padding: 14px 20px;
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
  border-right: 1px solid var(--nm-border);
}

.ut-strip-cell:last-child {
  border-right: none;
}

.ut-strip-label {
  font-size: 12px;
  font-weight: 500;
  color: var(--nm-muted);
}

.ut-strip-val {
  font-size: 19px;
  font-weight: 650;
  letter-spacing: -0.02em;
  color: var(--nm-fg);
  font-variant-numeric: tabular-nums;
  line-height: 1.2;
}

.ut-strip-sub {
  font-size: 11.5px;
  color: var(--nm-muted);
  font-variant-numeric: tabular-nums;
}

.ut-grid2 {
  display: grid;
  grid-template-columns: 1.2fr 1fr;
  gap: 14px;
  min-width: 0;
}

.ut-section-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 12px;
}

.ut-section-title {
  margin: 0;
  font-size: 14px;
  font-weight: 600;
  color: var(--nm-fg);
}

@media (max-width: 760px) {
  .ut-grid2 {
    grid-template-columns: 1fr;
  }
  .ut-summary-strip {
    grid-template-columns: 1fr;
  }
  .ut-strip-cell {
    border-right: none;
    border-bottom: 1px solid var(--nm-border);
    padding: 12px 16px;
  }
  .ut-strip-cell:last-child {
    border-bottom: none;
  }
}
`;

// ── Tipos & constantes de período ────────────────────────────────────────────

export type UsagePeriod = "today" | "7d" | "30d";
export type UsageGranularity = "hour" | "day";
export type UsageTrendMetric = "actual_cost" | "requests" | "total_tokens";

export interface UsagePeriodOption {
  id: UsagePeriod;
  label: string;
}

export const USAGE_PERIOD_OPTIONS: readonly UsagePeriodOption[] = [
  { id: "today", label: "Hoje" },
  { id: "7d", label: "7 d" },
  { id: "30d", label: "30 d" },
];

export interface UsagePeriodRange {
  period: UsagePeriod;
  start_date: string;
  end_date: string;
  granularity: UsageGranularity;
  timezone: string;
}

export interface UsageErrorGroup {
  status_code: number;
  count: number;
  categories: Record<string, number>;
  latest_at: string | null;
  sample_message: string | null;
}

export interface UsageApiKeyRow {
  id: number;
  name: string;
  status: string;
  group_name: string | null;
  today_cost: number | null;
  total_cost: number | null;
  quota: number | null;
  quota_used: number | null;
  last_used_at: string | null;
}

export interface UsageTabBundle {
  period: UsagePeriod;
  granularity: UsageGranularity;
  range: UsagePeriodRange;
  stats: ResourceState<UsageStatsDto>;
  snapshot: ResourceState<DashboardSnapshotV2Dto>;
  trendFallback: ResourceState<DashboardTrendResponseDto> | null;
  apiKeys: ResourceState<PaginatedDto<ApiKeyDto>>;
  apiKeysUsage: ResourceState<BatchApiKeysUsageResponseDto>;
  errors: ResourceState<PaginatedDto<UsageErrorLogDto>>;
  logs: ResourceState<PaginatedDto<UsageLogDto>>;
  logsNotice?: string | null;
}

// ── Helpers puros de data, agregação e formatação honesta ────────────────────

function pad2(n: number): string {
  return n < 10 ? `0${n}` : String(n);
}

function formatYmdLocal(d: Date): string {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

export function resolveLocalTimezone(): string {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (tz && typeof tz === "string") return tz;
  } catch {}
  return "UTC";
}

export function resolveUsagePeriodRange(
  period: UsagePeriod,
  now: Date = new Date(),
  timezone: string = resolveLocalTimezone()
): UsagePeriodRange {
  const end = new Date(now.getTime());
  const start = new Date(now.getTime());
  let granularity: UsageGranularity = "day";

  if (period === "today") {
    granularity = "hour";
  } else if (period === "7d") {
    start.setDate(start.getDate() - 6);
    granularity = "day";
  } else {
    start.setDate(start.getDate() - 29);
    granularity = "day";
  }

  return {
    period,
    start_date: formatYmdLocal(start),
    end_date: formatYmdLocal(end),
    granularity,
    timezone,
  };
}

export function formatUsageNumber(value: number | null | undefined): string {
  if (typeof value !== "number" || !Number.isFinite(value)) return "—";
  return Math.round(value).toLocaleString("pt-BR");
}

export function formatUsageTokens(value: number | null | undefined): string {
  if (typeof value !== "number" || !Number.isFinite(value)) return "—";
  const abs = Math.abs(value);
  const sign = value < 0 ? "-" : "";
  if (abs >= 1_000_000_000) {
    return `${sign}${new Intl.NumberFormat("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(abs / 1_000_000_000)}B`;
  }
  if (abs >= 1_000_000) {
    return `${sign}${new Intl.NumberFormat("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(abs / 1_000_000)}M`;
  }
  if (abs >= 1_000) {
    return `${sign}${new Intl.NumberFormat("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(abs / 1_000)}k`;
  }
  return formatUsageNumber(value);
}

export function formatUsageCostUsd(value: number | null | undefined): string {
  if (typeof value !== "number" || !Number.isFinite(value)) return "—";
  const abs = Math.abs(value);
  const digits = abs > 0 && abs < 0.01 ? 4 : 2;
  const formatted = new Intl.NumberFormat("pt-BR", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(abs);
  return value < 0 ? `-US$ ${formatted}` : `US$ ${formatted}`;
}

export function formatUsageDurationMs(value: number | null | undefined): string {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0) return "—";
  if (value >= 1000) {
    const formatted = new Intl.NumberFormat("pt-BR", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(value / 1000);
    return `${formatted} s`;
  }
  return `${Math.round(value)} ms`;
}

export function formatUsageDateTimeShort(iso: string | null | undefined): string {
  if (!iso) return "—";
  const ms = Date.parse(iso);
  if (!Number.isFinite(ms)) return "—";
  try {
    return new Date(ms).toLocaleString("pt-BR", {
      day: "2-digit",
      month: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return iso.slice(0, 16).replace("T", " ");
  }
}

const PT_BR_MONTHS_SHORT = [
  "jan.", "fev.", "mar.", "abr.", "mai.", "jun.",
  "jul.", "ago.", "set.", "out.", "nov.", "dez.",
];

function parseYmdParts(ymd: string): { year: number; month: number; day: number } | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(ymd || "").trim());
  if (!m) return null;
  return { year: Number(m[1]), month: Number(m[2]), day: Number(m[3]) };
}

export function formatUsagePeriodLabelPtBr(startDate: string, endDate: string): string {
  const s = parseYmdParts(startDate);
  const e = parseYmdParts(endDate);
  if (!s || !e) {
    if (startDate && endDate && startDate === endDate) return startDate;
    return `${startDate} a ${endDate}`;
  }
  const sMonth = PT_BR_MONTHS_SHORT[s.month - 1] || String(s.month);
  const eMonth = PT_BR_MONTHS_SHORT[e.month - 1] || String(e.month);
  if (s.year === e.year && s.month === e.month && s.day === e.day) {
    return `${s.day} de ${sMonth}`;
  }
  if (s.year === e.year && s.month === e.month) {
    return `${s.day} a ${e.day} de ${eMonth}`;
  }
  if (s.year === e.year) {
    return `${s.day} de ${sMonth} a ${e.day} de ${eMonth}`;
  }
  return `${s.day} de ${sMonth} de ${s.year} a ${e.day} de ${eMonth} de ${e.year}`;
}

export function formatUsageErrorTag(state: ResourceState<unknown> | null | undefined): string | null {
  if (!state || state.status !== "error") return null;
  if (isMcpUnauthorizedError(state.error?.http_status, state.error?.message)) {
    return MCP_SESSION_EXPIRED_MESSAGE;
  }
  if (state.error?.http_status) {
    return `erro: ${state.error.http_status}`;
  }
  return `erro: ${state.error?.message || "indisponível"}`;
}

export function mapResourceStateToDataAge(state: ResourceState<unknown> | null | undefined): DataAgeState {
  if (!state) return "stale";
  if (state.status === "live" || state.status === "empty") return "live";
  if (state.status === "stale") return "stale";
  return "error";
}

export function groupUsageErrorsByStatus(items: readonly UsageErrorLogDto[] | null | undefined): UsageErrorGroup[] {
  if (!Array.isArray(items) || items.length === 0) return [];
  const map = new Map<number, UsageErrorGroup>();

  for (const item of items) {
    const code = typeof item?.status_code === "number" && Number.isFinite(item.status_code) ? item.status_code : 0;
    let bucket = map.get(code);
    if (!bucket) {
      bucket = {
        status_code: code,
        count: 0,
        categories: {},
        latest_at: null,
        sample_message: null,
      };
      map.set(code, bucket);
    }
    bucket.count += 1;

    const category = (item?.category || item?.error_type || item?.error_phase || "outro").trim() || "outro";
    bucket.categories[category] = (bucket.categories[category] || 0) + 1;

    if (item?.created_at && (!bucket.latest_at || item.created_at > bucket.latest_at)) {
      bucket.latest_at = item.created_at;
    }
    if (!bucket.sample_message && item?.message && item.message.trim()) {
      bucket.sample_message = item.message.trim();
    }
  }

  return Array.from(map.values()).sort((a, b) => b.count - a.count || b.status_code - a.status_code);
}

export function mergeApiKeysWithUsage(
  keys: readonly ApiKeyDto[] | null | undefined,
  usageStats: Record<string, BatchApiKeyUsageStatsDto> | null | undefined
): UsageApiKeyRow[] {
  if (!Array.isArray(keys) || keys.length === 0) return [];
  const statsMap = usageStats && typeof usageStats === "object" ? usageStats : null;

  return keys
    .map((key) => {
      const stat = statsMap ? statsMap[String(key.id)] : undefined;
      const todayCost =
        stat && typeof stat.today_actual_cost === "number" && Number.isFinite(stat.today_actual_cost)
          ? stat.today_actual_cost
          : null;
      const totalCost =
        stat && typeof stat.total_actual_cost === "number" && Number.isFinite(stat.total_actual_cost)
          ? stat.total_actual_cost
          : null;
      const quota = typeof key.quota === "number" && Number.isFinite(key.quota) ? key.quota : null;
      const quotaUsed = typeof key.quota_used === "number" && Number.isFinite(key.quota_used) ? key.quota_used : null;

      return {
        id: key.id,
        name: key.name || `Chave #${key.id}`,
        status: key.status || "unknown",
        group_name: key.group?.name || null,
        today_cost: todayCost,
        total_cost: totalCost,
        quota,
        quota_used: quotaUsed,
        last_used_at: key.last_used_at || null,
      };
    })
    .sort((a, b) => {
      const costA = a.total_cost ?? -1;
      const costB = b.total_cost ?? -1;
      if (costB !== costA) return costB - costA;
      const todayA = a.today_cost ?? -1;
      const todayB = b.today_cost ?? -1;
      if (todayB !== todayA) return todayB - todayA;
      return a.name.localeCompare(b.name);
    });
}

export function extractTrendPoints(bundle: UsageTabBundle | null): TrendDataPointDto[] {
  if (!bundle) return [];
  const fromSnapshot = bundle.snapshot.data?.trend;
  if (Array.isArray(fromSnapshot) && fromSnapshot.length > 0) return fromSnapshot;
  const fromFallback = bundle.trendFallback?.data?.trend;
  if (Array.isArray(fromFallback) && fromFallback.length > 0) return fromFallback;
  return [];
}

export function extractModelStats(bundle: UsageTabBundle | null): UserModelStatDto[] {
  const models = bundle?.snapshot.data?.models;
  if (!Array.isArray(models) || models.length === 0) return [];
  return [...models].sort((a, b) => (b.actual_cost || 0) - (a.actual_cost || 0) || (b.requests || 0) - (a.requests || 0));
}

function formatTrendAxisLabel(rawDate: string, granularity: UsageGranularity): string {
  if (!rawDate) return "";
  if (granularity === "hour") {
    const match = rawDate.match(/(\d{2}:\d{2})/);
    if (match) return match[1];
    return rawDate.slice(-5);
  }
  const dayMatch = rawDate.match(/(\d{4})-(\d{2})-(\d{2})/);
  if (dayMatch) return `${dayMatch[3]}/${dayMatch[2]}`;
  return rawDate;
}

function toneForHttpStatus(code: number): MetricChipTone & ChartTone {
  if (code >= 500) return "danger";
  if (code === 429) return "warn";
  if (code >= 400) return "warn";
  return "info";
}

function toneForKeyStatus(status: string): MetricChipTone {
  const norm = status.toLowerCase();
  if (norm === "active") return "ok";
  if (norm === "inactive" || norm === "disabled") return "warn";
  if (norm === "revoked" || norm === "expired") return "danger";
  return "neutral";
}

function renderUsageMeta(
  React: any,
  opts: {
    source: string;
    updatedAt?: string | null;
    state: DataAgeState;
    label?: string;
    hostUI?: HostUIRegistry | null;
  }
) {
  const tone = opts.state === "live" ? "ok" : opts.state === "stale" ? "warn" : "danger";
  const stateLabel =
    opts.label ||
    (opts.state === "live" ? "Ao vivo" : opts.state === "stale" ? "Em cache" : "Erro");
  const ts = toEpochMs(opts.updatedAt);
  const HostRel = opts.hostUI?.RelativeTime;
  const ageNode =
    opts.updatedAt && typeof HostRel === "function" && ts !== null
      ? React.createElement(HostRel, { timestamp: ts })
      : opts.updatedAt
        ? formatRelativeAge(opts.updatedAt)
        : null;

  return React.createElement(
    "span",
    { className: "ut-meta", "data-state": opts.state, title: opts.source },
    React.createElement(
      "span",
      { className: "ut-meta-status" },
      React.createElement("span", { className: "ut-dot", "data-tone": tone, "aria-hidden": "true" }),
      React.createElement("span", null, stateLabel)
    ),
    ageNode ? React.createElement("span", { className: "nm-num" }, ageNode) : null
  );
}

// ── Coleta coordenada do bundle da aba Uso ───────────────────────────────────

export async function fetchUsageTabBundle(
  client: NexusMindApiClient,
  period: UsagePeriod,
  options?: {
    granularity?: UsageGranularity;
    now?: Date;
    timezone?: string;
  }
): Promise<UsageTabBundle> {
  const range = resolveUsagePeriodRange(period, options?.now, options?.timezone);
  const granularity: UsageGranularity = options?.granularity || range.granularity;

  const filterParams = {
    start_date: range.start_date,
    end_date: range.end_date,
    timezone: range.timezone,
  };

  const [stats, snapshot, apiKeys, errors, logs] = await Promise.all([
    client.getUsageStats(filterParams),
    client.getDashboardSnapshotV2({
      ...filterParams,
      granularity,
      include_trend: true,
      include_model_stats: true,
      include_group_stats: false,
    }),
    client.listApiKeys({ page: 1, page_size: 100 }),
    client.listUsageErrors({ ...filterParams, page: 1, page_size: 100 }),
    client.listUsage({ ...filterParams, page: 1, page_size: 100 }),
  ]);

  let trendFallback: ResourceState<DashboardTrendResponseDto> | null = null;
  if (
    snapshot.status !== "error" &&
    (!Array.isArray(snapshot.data?.trend) || snapshot.data.trend.length === 0)
  ) {
    trendFallback = await client.getDashboardTrend({
      ...filterParams,
      granularity,
    });
  }

  let apiKeysUsage: ResourceState<BatchApiKeysUsageResponseDto>;
  const keyIds = Array.isArray(apiKeys.data?.items)
    ? apiKeys.data.items.map((k) => k.id).filter((id) => typeof id === "number" && Number.isFinite(id))
    : [];

  if (keyIds.length > 0) {
    apiKeysUsage = await client.getApiKeysUsage(keyIds);
  } else {
    apiKeysUsage = {
      status: apiKeys.status === "error" ? "error" : "empty",
      data: apiKeys.status === "error" ? null : { stats: {} },
      fetched_at: apiKeys.fetched_at,
      source: apiKeys.source,
      route: "/usage/dashboard/api-keys-usage",
      error: apiKeys.error,
    };
  }

  return {
    period,
    granularity,
    range,
    stats,
    snapshot,
    trendFallback,
    apiKeys,
    apiKeysUsage,
    errors,
    logs,
    logsNotice: null,
  };
}

/**
 * T166: Coleta completa da aba "Uso" exclusivamente via MCP JSON-RPC 2.0
 * (POST /api/v1/mcp), sem nenhuma chamada REST com token MCP.
 */
export async function fetchUsageTabBundleViaMcp(
  ctx: any,
  period: UsagePeriod,
  options?: {
    granularity?: UsageGranularity;
    now?: Date;
    timezone?: string;
    getToken?: () => string | null | Promise<string | null>;
    mcpClient?: NexusMindMcpClient;
    maxLogPages?: number;
    maxConcurrency?: number;
  }
): Promise<UsageTabBundle> {
  const now = options?.now || new Date();
  const range = resolveUsagePeriodRange(period, now, options?.timezone);
  const granularity: UsageGranularity = options?.granularity || range.granularity;
  const mcp =
    options?.mcpClient ||
    createNexusMindMcpClient(ctx, {
      getToken: options?.getToken || (() => null),
      now: () => now.getTime(),
    });

  const filterParams = {
    start_date: range.start_date,
    end_date: range.end_date,
    timezone: range.timezone,
  };

  const todayKey = getTodayDateKey(now.getTime());

  const [stats, curve, logsAgg, apiKeys] = await Promise.all([
    mcp.getUsageStats(filterParams),
    mcp.fetchDailyUsageCurve({
      start_date: range.start_date,
      end_date: range.end_date,
      timezone: range.timezone,
      concurrency: options?.maxConcurrency ?? 6,
      todayDateKey: todayKey,
    }),
    mcp.fetchPaginatedUsageLogs({
      ...filterParams,
      pageSize: 100,
      maxPages: options?.maxLogPages ?? 5,
    }),
    mcp.listApiKeys({ page: 1, page_size: 100 }),
  ]);

  const trendPoints: TrendDataPointDto[] = curve.data?.trend || [];
  const modelStats: UserModelStatDto[] = logsAgg.data?.byModel || [];
  const snapshotStatus: ResourceState<DashboardSnapshotV2Dto>["status"] =
    curve.status === "error" && logsAgg.status === "error"
      ? "error"
      : curve.status === "stale" || logsAgg.status === "stale"
        ? "stale"
        : trendPoints.length > 0 || modelStats.length > 0
          ? "live"
          : "empty";

  const snapshot: ResourceState<DashboardSnapshotV2Dto> = {
    status: snapshotStatus,
    data:
      snapshotStatus === "error"
        ? null
        : {
            generated_at: curve.fetched_at || logsAgg.fetched_at || now.toISOString(),
            start_date: range.start_date,
            end_date: range.end_date,
            granularity,
            trend: trendPoints,
            models: modelStats,
          },
    fetched_at: curve.fetched_at || logsAgg.fetched_at || stats.fetched_at,
    source: curve.source !== "none" ? curve.source : logsAgg.source,
    route: "mcp:user_get_usage_stats+user_list_usage",
    error: snapshotStatus === "error" ? curve.error || logsAgg.error : undefined,
  };

  const apiKeysUsageStats: Record<string, BatchApiKeyUsageStatsDto> = {};
  const byApiKey = logsAgg.data?.byApiKey || {};
  for (const [keyId, entry] of Object.entries(byApiKey)) {
    apiKeysUsageStats[keyId] = {
      api_key_id: Number(keyId),
      today_actual_cost: entry.actual_cost,
      total_actual_cost: entry.actual_cost,
    };
  }

  const apiKeysUsage: ResourceState<BatchApiKeysUsageResponseDto> = {
    status:
      apiKeys.status === "error"
        ? "error"
        : Object.keys(apiKeysUsageStats).length > 0
          ? logsAgg.status === "stale"
            ? "stale"
            : "live"
          : "empty",
    data: apiKeys.status === "error" ? null : { stats: apiKeysUsageStats },
    fetched_at: logsAgg.fetched_at || apiKeys.fetched_at,
    source: logsAgg.source,
    route: "mcp:user_list_usage",
    error: apiKeys.status === "error" ? apiKeys.error : undefined,
  };

  const errors: ResourceState<PaginatedDto<UsageErrorLogDto>> = {
    status: "empty",
    data: { items: [], total: 0, page: 1, page_size: 100, pages: 0 },
    fetched_at: stats.fetched_at,
    source: stats.source,
    route: "mcp:unavailable",
  };

  const logsState: ResourceState<PaginatedDto<UsageLogDto>> =
    logsAgg.status === "error"
      ? {
          status: "error",
          data: null,
          fetched_at: logsAgg.fetched_at,
          source: logsAgg.source,
          route: logsAgg.route,
          error: logsAgg.error,
        }
      : {
          status: logsAgg.status,
          data: {
            items: ((logsAgg.data?.items || []) as unknown) as UsageLogDto[],
            total: logsAgg.data?.total || 0,
            page: 1,
            page_size: logsAgg.data?.pageSize || 100,
            pages: logsAgg.data?.pagesFetched || 1,
          },
          fetched_at: logsAgg.fetched_at,
          source: logsAgg.source,
          route: logsAgg.route,
          error: logsAgg.error,
        };

  return {
    period,
    granularity,
    range,
    stats,
    snapshot,
    trendFallback: null,
    apiKeys,
    apiKeysUsage,
    errors,
    logs: logsState,
    logsNotice: logsAgg.data?.notice ?? null,
  };
}

// ── Componente React da aba "Uso" ────────────────────────────────────────────

export interface UsageTabProps {
  token?: string;
  loadToken?: () => Promise<string | null>;
  hostUI?: HostUIRegistry | null;
  apiClient?: NexusMindApiClient;
  onNotify?: (msg: string) => void;
}

export function createUsageTabComponent(ctx: any) {
  const React = ctx?.react;
  const SharedTrendAreaChart = createTrendAreaChartComponent(React);

  return function UsageTab(props: UsageTabProps) {
    const { token, loadToken, hostUI = null, apiClient } = props;

    const [period, setPeriod] = React.useState("7d" as UsagePeriod);
    const [granularityOverride, setGranularityOverride] = React.useState(null as UsageGranularity | null);
    const [trendMetric, setTrendMetric] = React.useState("actual_cost" as UsageTrendMetric);
    const [bundle, setBundle] = React.useState(null as UsageTabBundle | null);
    const [loading, setLoading] = React.useState(false);

    const effectiveGranularity: UsageGranularity =
      granularityOverride || (period === "today" ? "hour" : "day");

    const resolveToken = React.useCallback(async (): Promise<string | null> => {
      if (token && token.trim()) return token.trim();
      if (loadToken) return loadToken();
      return null;
    }, [token, loadToken]);

    const clientRef = React.useRef(null as NexusMindApiClient | null);
    if (!clientRef.current) {
      clientRef.current =
        apiClient ||
        createNexusMindApiClient(ctx, {
          getToken: resolveToken,
        });
    } else if (apiClient && clientRef.current !== apiClient) {
      clientRef.current = apiClient;
    }

    const loadBundle = React.useCallback(
      async (targetPeriod: UsagePeriod, targetGranularity: UsageGranularity) => {
        setLoading(true);
        try {
          if (!apiClient) {
            const tok = await resolveToken();
            if (shouldUseMcp(tok)) {
              const next = await fetchUsageTabBundleViaMcp(ctx, targetPeriod, {
                granularity: targetGranularity,
                getToken: () => tok,
              });
              setBundle(next);
              return;
            }
          }
          if (!clientRef.current) return;
          const next = await fetchUsageTabBundle(clientRef.current, targetPeriod, {
            granularity: targetGranularity,
          });
          setBundle(next);
        } finally {
          setLoading(false);
        }
      },
      [apiClient, resolveToken]
    );

    React.useEffect(() => {
      loadBundle(period, effectiveGranularity);
    }, [period, effectiveGranularity, loadBundle]);

    const handlePeriodChange = (nextPeriod: string) => {
      const valid: UsagePeriod = nextPeriod === "today" || nextPeriod === "30d" ? nextPeriod : "7d";
      setPeriod(valid);
      setGranularityOverride(null);
    };

    const statsState = bundle?.stats || null;
    const snapshotState = bundle?.snapshot || null;
    const statsData = statsState?.data || null;
    const trendPoints = extractTrendPoints(bundle);
    const modelStats = extractModelStats(bundle);
    const keyRows = mergeApiKeysWithUsage(bundle?.apiKeys.data?.items, bundle?.apiKeysUsage.data?.stats);
    const errorGroups = groupUsageErrorsByStatus(bundle?.errors.data?.items);
    const agentReport: UsageByAgentReport = React.useMemo(
      () => aggregateUsageByAgent(bundle?.logs.data?.items || []),
      [bundle?.logs.data?.items]
    );

    const primaryErrorTag = formatUsageErrorTag(statsState) || formatUsageErrorTag(snapshotState);
    const headerState: DataAgeState = primaryErrorTag
      ? "error"
      : mapResourceStateToDataAge(statsState || snapshotState);
    const headerUpdatedAt = statsState?.fetched_at || snapshotState?.fetched_at || null;

    // ── Controle segmentado de período (usa ctx.ui.Tabs quando disponível) ──
    const periodControl = hostUI?.Tabs
      ? React.createElement(hostUI.Tabs, {
          items: USAGE_PERIOD_OPTIONS.map((o) => ({ id: o.id, label: o.label })),
          value: period,
          onChange: handlePeriodChange,
          variant: "segmented",
        })
      : React.createElement(
          "div",
          { className: "nm-segmented", role: "tablist", "aria-label": "Período de uso" },
          ...USAGE_PERIOD_OPTIONS.map((opt) =>
            React.createElement(
              "button",
              {
                key: opt.id,
                type: "button",
                role: "tab",
                "aria-selected": period === opt.id,
                className: "nm-seg-btn",
                "data-active": period === opt.id ? "true" : "false",
                onClick: () => handlePeriodChange(opt.id),
              },
              opt.label
            )
          )
        );

    // ── Cabeçalho da aba ─────────────────────────────────────────────────────
    const headerBar = React.createElement(
      "div",
      {
        className: "nm-shell-header-row",
        style: {
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: "12px",
        },
      },
      React.createElement(
        "div",
        { style: { display: "flex", flexDirection: "column", gap: "4px", minWidth: 0 } },
        React.createElement(
          "div",
          { style: { display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" } },
          React.createElement("h3", { className: "nm-shell-title" }, "Uso"),
          primaryErrorTag
            ? React.createElement("span", { className: "nm-pill", "data-tone": "danger" }, primaryErrorTag)
            : null
        ),
        renderUsageMeta(React, {
          source: "Sub2API",
          updatedAt: headerUpdatedAt,
          state: headerState,
          label: primaryErrorTag || undefined,
          hostUI,
        })
      ),
      React.createElement(
        "div",
        { style: { display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" } },
        periodControl,
        React.createElement(
          "button",
          {
            type: "button",
            className: "nm-btn",
            disabled: loading,
            onClick: () => loadBundle(period, effectiveGranularity),
          },
          loading ? "Atualizando…" : "Atualizar"
        )
      )
    );

    // ── Resumo hierárquico do período (custo em destaque + faixa horizontal) ─
    const cacheTokensTotal =
      statsData && typeof statsData.total_cache_tokens === "number"
        ? statsData.total_cache_tokens
        : statsData &&
            (typeof statsData.total_cache_creation_tokens === "number" ||
              typeof statsData.total_cache_read_tokens === "number")
          ? (statsData.total_cache_creation_tokens || 0) + (statsData.total_cache_read_tokens || 0)
          : null;

    const kpiSection =
      loading && !bundle
        ? renderSkeleton(React, { count: 4, height: 76 })
        : React.createElement(
            "section",
            { className: "ut-summary", "data-section": "usage-kpis" },
            React.createElement(
              "div",
              { className: "ut-summary-hero" },
              React.createElement(
                "div",
                null,
                React.createElement("div", { className: "ut-summary-kicker" }, "Custo cobrado no período"),
                React.createElement("div", { className: "ut-summary-cost" }, formatUsageCostUsd(statsData?.total_actual_cost)),
                React.createElement(
                  "div",
                  { className: "ut-summary-sub" },
                  statsData && typeof statsData.total_cost === "number"
                    ? `Preço de tabela: ${formatUsageCostUsd(statsData.total_cost)}`
                    : bundle
                      ? `Janela ${formatUsagePeriodLabelPtBr(bundle.range.start_date, bundle.range.end_date)}`
                      : "Sem leitura no período"
                )
              ),
              bundle
                ? React.createElement(
                    "span",
                    { className: "ut-strip-sub" },
                    formatUsagePeriodLabelPtBr(bundle.range.start_date, bundle.range.end_date)
                  )
                : null
            ),
            React.createElement(
              "div",
              { className: "ut-summary-strip" },
              React.createElement(
                "div",
                { className: "ut-strip-cell" },
                React.createElement("span", { className: "ut-strip-label" }, "Requisições"),
                React.createElement("span", { className: "ut-strip-val" }, formatUsageNumber(statsData?.total_requests)),
                React.createElement(
                  "span",
                  { className: "ut-strip-sub" },
                  statsState?.status === "stale" ? "Cache local" : "Chamadas contabilizadas"
                )
              ),
              React.createElement(
                "div",
                { className: "ut-strip-cell" },
                React.createElement("span", { className: "ut-strip-label" }, "Tokens"),
                React.createElement("span", { className: "ut-strip-val" }, formatUsageTokens(statsData?.total_tokens)),
                React.createElement(
                  "span",
                  { className: "ut-strip-sub" },
                  statsData
                    ? `Entrada ${formatUsageTokens(statsData.total_input_tokens)}, saída ${formatUsageTokens(statsData.total_output_tokens)}, cache ${formatUsageTokens(cacheTokensTotal)}`
                    : "Entrada, saída e cache"
                )
              ),
              React.createElement(
                "div",
                { className: "ut-strip-cell" },
                React.createElement("span", { className: "ut-strip-label" }, "Duração média"),
                React.createElement("span", { className: "ut-strip-val" }, formatUsageDurationMs(statsData?.average_duration_ms)),
                React.createElement(
                  "span",
                  { className: "ut-strip-sub" },
                  statsState?.status === "stale" ? "Cache local" : "Tempo médio por resposta"
                )
              )
            )
          );

    // ── Tendência (hora / dia) ───────────────────────────────────────────────
    const trendErrorTag =
      formatUsageErrorTag(snapshotState) || formatUsageErrorTag(bundle?.trendFallback);

    const formatTrendVal = (v: number): string => {
      if (trendMetric === "requests") return formatUsageNumber(v);
      if (trendMetric === "total_tokens") return formatUsageTokens(v);
      return formatUsageCostUsd(v);
    };

    const areaPoints = trendPoints.map((pt) => {
      const label = formatTrendAxisLabel(pt.date, effectiveGranularity);
      const val =
        trendMetric === "requests"
          ? pt.requests
          : trendMetric === "total_tokens"
            ? pt.total_tokens
            : pt.actual_cost;
      return {
        id: pt.date,
        label,
        value: val,
        tooltipTitle: label,
        tooltipValue: formatTrendVal(val),
        tooltipSub: `${formatUsageTokens(pt.total_tokens)} tokens, ${formatUsageNumber(pt.requests)} requisições`,
      };
    });

    const trendCard = React.createElement(
      "section",
      { className: "ui-card-pad", "data-section": "usage-trend" },
      React.createElement(
        "div",
        { className: "ut-section-head" },
        React.createElement(
          "div",
          { style: { display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" } },
          React.createElement("h4", { className: "ut-section-title" }, "Tendência"),
          React.createElement(
            "span",
            { className: "nm-pill" },
            effectiveGranularity === "hour" ? "por hora" : "por dia"
          ),
          trendErrorTag
            ? React.createElement("span", { className: "nm-pill", "data-tone": "danger" }, trendErrorTag)
            : null
        ),
        React.createElement(
          "div",
          { style: { display: "flex", alignItems: "center", gap: "6px", flexWrap: "wrap" } },
          React.createElement(
            "div",
            { className: "nm-segmented" },
            ...(
              [
                { id: "actual_cost", label: "Custo" },
                { id: "requests", label: "Requisições" },
                { id: "total_tokens", label: "Tokens" },
              ] as const
            ).map((m) =>
              React.createElement(
                "button",
                {
                  key: m.id,
                  type: "button",
                  className: "nm-seg-btn",
                  "data-active": trendMetric === m.id ? "true" : "false",
                  onClick: () => setTrendMetric(m.id),
                },
                m.label
              )
            )
          ),
          React.createElement(
            "div",
            { className: "nm-segmented" },
            ...(
              [
                { id: "hour", label: "Hora" },
                { id: "day", label: "Dia" },
              ] as const
            ).map((g) =>
              React.createElement(
                "button",
                {
                  key: g.id,
                  type: "button",
                  className: "nm-seg-btn",
                  "data-active": effectiveGranularity === g.id ? "true" : "false",
                  onClick: () => setGranularityOverride(g.id),
                },
                g.label
              )
            )
          )
        )
      ),
      trendErrorTag
        ? renderEmptyState(React, {
            title: `Falha ao carregar tendência (${trendErrorTag})`,
            description: snapshotState?.error?.message || "A API não respondeu para o período selecionado.",
            hostUI,
          })
        : areaPoints.length > 0
          ? React.createElement(SharedTrendAreaChart, {
              points: areaPoints,
              width: 680,
              height: 160,
              tone: trendMetric === "actual_cost" ? "accent" : trendMetric === "requests" ? "info" : "ok",
              accentColor:
                trendMetric === "actual_cost"
                  ? "var(--affordance-accent-prominent, var(--nm-primary, AccentColor))"
                  : undefined,
              panelBgColor: "var(--nm-card-bg, var(--bg-panel, Canvas))",
              gridColor: "var(--nm-border, var(--border-primary))",
              mutedColor: "var(--nm-muted, var(--text-tertiary))",
              borderStrongColor: "var(--nm-border-strong, var(--border-prominent))",
              surfaceInsetColor: "var(--nm-surface-inset, var(--surface-inset, Canvas))",
              ariaLabel: "Gráfico de tendência de uso",
            })
          : renderEmptyState(React, {
              title: "Sem série temporal no período",
              description: "Nenhum ponto de consumo retornado pelo gateway para esta janela.",
              hostUI,
            })
    );

    // ── Ranking de modelos ───────────────────────────────────────────────────
    const modelsCard = React.createElement(
      "section",
      { className: "ui-card-pad", "data-section": "usage-models" },
      React.createElement(
        "div",
        { className: "ut-section-head" },
        React.createElement(
          "div",
          { style: { display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" } },
          React.createElement("h4", { className: "ut-section-title" }, "Ranking de modelos"),
          bundle?.logsNotice
            ? React.createElement("span", { className: "nm-pill" }, bundle.logsNotice)
            : null
        ),
        renderUsageMeta(React, {
          source: "snapshot-v2",
          updatedAt: snapshotState?.fetched_at || null,
          state: mapResourceStateToDataAge(snapshotState),
          label: formatUsageErrorTag(snapshotState) || undefined,
          hostUI,
        })
      ),
      formatUsageErrorTag(snapshotState)
        ? renderEmptyState(React, {
            title: `Ranking indisponível (${formatUsageErrorTag(snapshotState)})`,
            description: snapshotState?.error?.message,
            hostUI,
          })
        : modelStats.length === 0
          ? renderEmptyState(React, {
              title: "Sem consumo por modelo",
              description: "Nenhuma requisição registrada no período selecionado.",
              hostUI,
            })
          : React.createElement(
              "div",
              { style: { display: "flex", flexDirection: "column", gap: "12px" } },
              renderBarList(React, {
                items: modelStats.slice(0, 12).map((m) => ({
                  id: m.model,
                  label: m.model,
                  value: m.actual_cost > 0 ? m.actual_cost : m.requests,
                  valueLabel: `${formatUsageCostUsd(m.actual_cost)} (${formatUsageNumber(m.requests)} requisições)`,
                  tone: "accent" as ChartTone,
                })),
                ariaLabel: "Ranking de modelos por custo cobrado",
              }),
              React.createElement(
                "div",
                { style: { display: "flex", flexWrap: "wrap", gap: "6px" } },
                ...modelStats.slice(0, 6).map((m) =>
                  renderMetricChip(React, {
                    kind: "cost",
                    label: m.model,
                    value: `${formatUsageTokens(m.total_tokens)} tokens`,
                    tone: "info",
                  })
                )
              )
            )
    );

    // ── Tabela de chaves de API ──────────────────────────────────────────────
    const keysErrorTag =
      formatUsageErrorTag(bundle?.apiKeys) || formatUsageErrorTag(bundle?.apiKeysUsage);

    const apiKeysCard = React.createElement(
      "section",
      { className: "ui-card", "data-section": "usage-api-keys" },
      React.createElement(
        "div",
        {
          style: {
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: "8px",
            padding: "14px 16px 10px",
          },
        },
        React.createElement(
          "div",
          { style: { display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" } },
          React.createElement("h4", { className: "ut-section-title" }, "Chaves de API"),
          keysErrorTag
            ? React.createElement("span", { className: "nm-pill", "data-tone": "danger" }, keysErrorTag)
            : null
        ),
        renderUsageMeta(React, {
          source: "api-keys-usage",
          updatedAt: bundle?.apiKeysUsage.fetched_at || bundle?.apiKeys.fetched_at || null,
          state: keysErrorTag ? "error" : mapResourceStateToDataAge(bundle?.apiKeys),
          label: keysErrorTag || undefined,
          hostUI,
        })
      ),
      formatUsageErrorTag(bundle?.apiKeys)
        ? React.createElement(
            "div",
            { style: { padding: "0 16px 16px" } },
            renderEmptyState(React, {
              title: `Chaves indisponíveis (${formatUsageErrorTag(bundle?.apiKeys)})`,
              description: bundle?.apiKeys.error?.message,
              hostUI,
            })
          )
        : keyRows.length === 0
          ? React.createElement(
              "div",
              { style: { padding: "0 16px 16px" } },
              renderEmptyState(React, {
                title: "Nenhuma chave de API encontrada",
                description: "Crie ou vincule uma chave na conta NexusMind para acompanhar o consumo por chave.",
                hostUI,
              })
            )
          : React.createElement(
              "div",
              { style: { width: "100%", overflowX: "auto" } },
              React.createElement(
                "table",
                { className: "nm-table" },
                React.createElement(
                  "thead",
                  null,
                  React.createElement(
                    "tr",
                    null,
                    React.createElement("th", null, "Chave"),
                    React.createElement("th", null, "Status"),
                    React.createElement("th", null, "Hoje"),
                    React.createElement("th", null, "Acumulado"),
                    React.createElement("th", null, "Cota"),
                    React.createElement("th", null, "Último uso")
                  )
                ),
                React.createElement(
                  "tbody",
                  null,
                  ...keyRows.map((row) => {
                    const quotaLabel =
                      row.quota !== null && row.quota > 0
                        ? `${formatUsageCostUsd(row.quota_used)} / ${formatUsageCostUsd(row.quota)}`
                        : row.quota === 0
                          ? "ilimitada"
                          : "—";
                    return React.createElement(
                      "tr",
                      { key: row.id },
                      React.createElement(
                        "td",
                        null,
                        React.createElement("div", { style: { fontWeight: 600 } }, row.name),
                        row.group_name
                          ? React.createElement(
                              "div",
                              { style: { fontSize: "11.5px", color: "var(--nm-muted)" } },
                              row.group_name
                            )
                          : null
                      ),
                      React.createElement(
                        "td",
                        null,
                        React.createElement(
                          "span",
                          { className: "nm-pill", "data-tone": toneForKeyStatus(row.status) },
                          row.status
                        )
                      ),
                      React.createElement("td", { className: "nm-num" }, formatUsageCostUsd(row.today_cost)),
                      React.createElement("td", { className: "nm-num" }, formatUsageCostUsd(row.total_cost)),
                      React.createElement("td", { className: "nm-num" }, quotaLabel),
                      React.createElement("td", { className: "nm-num" }, formatUsageDateTimeShort(row.last_used_at))
                    );
                  })
                )
              )
            )
    );

    // ── Erros agrupados por status_code ──────────────────────────────────────
    const errorsErrorTag = formatUsageErrorTag(bundle?.errors);

    const errorsCard = React.createElement(
      "section",
      { className: "ui-card-pad", "data-section": "usage-errors" },
      React.createElement(
        "div",
        { className: "ut-section-head" },
        React.createElement(
          "div",
          { style: { display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" } },
          React.createElement("h4", { className: "ut-section-title" }, "Erros por status HTTP"),
          errorsErrorTag
            ? React.createElement("span", { className: "nm-pill", "data-tone": "danger" }, errorsErrorTag)
            : null
        ),
        renderUsageMeta(React, {
          source: "/usage/errors",
          updatedAt: bundle?.errors.fetched_at || null,
          state: mapResourceStateToDataAge(bundle?.errors),
          label: errorsErrorTag || undefined,
          hostUI,
        })
      ),
      errorsErrorTag
        ? renderEmptyState(React, {
            title: `Falha ao consultar erros (${errorsErrorTag})`,
            description:
              bundle?.errors.error?.http_status === 403
                ? "Visualização de erros por usuário desabilitada no servidor ou sem permissão."
                : bundle?.errors.error?.message,
            hostUI,
          })
        : errorGroups.length === 0
          ? renderEmptyState(React, {
              title: "Nenhum erro no período",
              description: "Nenhuma requisição com falha retornada por /usage/errors nesta janela.",
              hostUI,
            })
          : React.createElement(
              "div",
              { style: { display: "flex", flexDirection: "column", gap: "8px" } },
              ...errorGroups.map((grp) => {
                const catSummary = Object.entries(grp.categories)
                  .sort((a, b) => b[1] - a[1])
                  .map(([cat, count]) => `${cat} (${count})`)
                  .join(", ");
                return React.createElement(
                  "div",
                  {
                    key: grp.status_code,
                    className: "nm-list-row",
                    style: { padding: "8px 0" },
                  },
                  React.createElement(
                    "div",
                    { style: { display: "flex", flexDirection: "column", gap: "2px", minWidth: 0 } },
                    React.createElement(
                      "div",
                      { style: { display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" } },
                      React.createElement(
                        "span",
                        { className: "nm-pill", "data-tone": toneForHttpStatus(grp.status_code) },
                        `HTTP ${grp.status_code}`
                      ),
                      React.createElement(
                        "span",
                        { style: { fontSize: "12px", color: "var(--nm-fg-secondary)" } },
                        catSummary
                      )
                    ),
                    grp.sample_message
                      ? React.createElement(
                          "span",
                          {
                            style: {
                              fontSize: "11.5px",
                              color: "var(--nm-muted)",
                              overflow: "hidden",
                              textOverflow: "ellipsis",
                              whiteSpace: "nowrap",
                            },
                          },
                          grp.sample_message
                        )
                      : null
                  ),
                  renderMetricChip(React, {
                    kind: "custom",
                    label: "ocorrências",
                    value: formatUsageNumber(grp.count),
                    tone: toneForHttpStatus(grp.status_code),
                  })
                );
              })
            )
    );

    // ── Bloco "Por agente" (T147: session_id buzz-agent:<slug>) ──────────────
    const logsErrorTag = formatUsageErrorTag(bundle?.logs);
    const hasAttributedAgents = agentReport.totals.attributed_requests > 0;

    const byAgentCard = React.createElement(
      "section",
      { className: "ui-card-pad", "data-section": "usage-by-agent" },
      React.createElement(
        "div",
        { className: "ut-section-head" },
        React.createElement(
          "div",
          { style: { display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" } },
          React.createElement("h4", { className: "ut-section-title" }, "Por agente"),
          React.createElement("span", { className: "nm-pill nm-mono" }, `${SESSION_ID_PREFIX}<slug>`),
          bundle?.logsNotice
            ? React.createElement("span", { className: "nm-pill" }, bundle.logsNotice)
            : null,
          logsErrorTag
            ? React.createElement("span", { className: "nm-pill", "data-tone": "danger" }, logsErrorTag)
            : null
        ),
        renderUsageMeta(React, {
          source: "/usage",
          updatedAt: bundle?.logs.fetched_at || null,
          state: mapResourceStateToDataAge(bundle?.logs),
          label: logsErrorTag || undefined,
          hostUI,
        })
      ),
      logsErrorTag
        ? renderEmptyState(React, {
            title: `Logs de uso indisponíveis (${logsErrorTag})`,
            description: bundle?.logs.error?.message,
            hostUI,
          })
        : !hasAttributedAgents
          ? renderEmptyState(React, {
              title: "Agentes ainda não se identificam nas requisições",
              description:
                agentReport.totals.unattributed_requests > 0
                  ? `${formatUsageNumber(agentReport.totals.unattributed_requests)} requisições no período chegaram sem session_id "${SESSION_ID_PREFIX}<slug>". Assim que os agentes enviarem o cabeçalho de sessão, o custo por agente aparece aqui.`
                  : `Nenhuma requisição identificada com session_id "${SESSION_ID_PREFIX}<slug>" neste período.`,
              hostUI,
            })
          : React.createElement(
              "div",
              { style: { display: "flex", flexDirection: "column", gap: "12px" } },
              renderBarList(React, {
                items: agentReport.agents.map((ag) => {
                  const isAttributed = ag.agent !== UNATTRIBUTED_AGENT;
                  return {
                    id: ag.agent,
                    label: ag.agent,
                    value: ag.actual_cost > 0 ? ag.actual_cost : ag.requests,
                    valueLabel: `${formatUsageCostUsd(ag.actual_cost)} (${formatUsageNumber(ag.requests)} requisições)`,
                    tone: (isAttributed ? "accent" : "info") as ChartTone,
                  };
                }),
                ariaLabel: "Consumo agrupado por agente",
              }),
              React.createElement(
                "div",
                { style: { display: "flex", flexWrap: "wrap", gap: "6px" } },
                ...agentReport.agents.map((ag) => {
                  const isAttributed = ag.agent !== UNATTRIBUTED_AGENT;
                  return renderMetricChip(React, {
                    kind: "cost",
                    label: ag.agent,
                    value: `${formatUsageTokens(ag.tokens.total)} tokens, p50 ${formatUsageDurationMs(ag.duration_ms.p50)}`,
                    tone: isAttributed ? "ok" : "neutral",
                  });
                })
              )
            )
    );

    return React.createElement(
      "div",
      {
        className: "nm-shell-body",
        "data-usage-tab": "true",
        "data-usage-period": period,
      },
      React.createElement("style", { "data-usage-tab-css": "true" }, USAGE_TAB_CSS),
      headerBar,
      kpiSection,
      trendCard,
      React.createElement("div", { className: "ut-grid2" }, modelsCard, errorsCard),
      apiKeysCard,
      byAgentCard
    );
  };
}
