// ─────────────────────────────────────────────────────────────────────────────
// NEXUSMIND USAGE TAB (T148 / T164 / T173) — Aba "Uso" v5
//   - Modo padrão "Todas": 3 pequenos múltiplos empilhados (Custo, Requisições, Tokens)
//     com eixo temporal único, cursor sincronizado e variação vs. período anterior.
//   - Seleção múltipla: 1 métrica -> TrendAreaChart grande; 2 ou 3 -> TrendMultiplesChart.
//   - Desempenho: stale-while-revalidate com cache compartilhado com Visão geral,
//     dias fechados em cache permanente, carregamento acima/abaixo da dobra com
//     IntersectionObserver e BrandIcon no ranking de modelos.
//   - Zero hex fixo, zero números inventados, 100% tokens do host.
// ─────────────────────────────────────────────────────────────────────────────

import {
  createNexusMindApiClient,
  type ApiKeyDto,
  type BatchApiKeyUsageStatsDto,
  type BatchApiKeysUsageResponseDto,
  type DashboardSnapshotV2Dto,
  type DashboardTrendResponseDto,
  type KeyValueStorage,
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
  readCachedDailyUsageCurve,
  readSharedCacheJson,
  runWithConcurrencyLimit,
  seedCachedDailyUsageCurve,
  shouldUseMcp,
  writeSharedCacheJson,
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
  createTrendMultiplesChartComponent,
  formatRelativeAge,
  renderBarList,
  renderBrandIcon,
  renderEmptyState,
  renderMetricChip,
  renderSkeleton,
  toEpochMs,
  type ChartTone,
  type DataAgeState,
  type HostUIRegistry,
  type MetricChipTone,
  type TrendMultipleDatum,
  type TrendMultipleSeries,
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

.ut-metric-chips {
  display: inline-flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 4px;
}

.ut-below-fold {
  display: flex;
  flex-direction: column;
  gap: 14px;
  min-width: 0;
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

// ── Tipos & constantes de período e métricas ─────────────────────────────────

export type UsagePeriod = "today" | "7d" | "30d";
export type UsageGranularity = "hour" | "day";
export type UsageTrendMetric = "actual_cost" | "requests" | "total_tokens";

export const ALL_USAGE_TREND_METRICS: readonly UsageTrendMetric[] = [
  "actual_cost",
  "requests",
  "total_tokens",
];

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

export interface UsagePeriodDelta {
  pct: number | null;
  label: string | null;
  tone: "ok" | "warn" | "neutral";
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
  previousStats?: ResourceState<UsageStatsDto> | null;
  snapshot: ResourceState<DashboardSnapshotV2Dto>;
  trendFallback: ResourceState<DashboardTrendResponseDto> | null;
  apiKeys: ResourceState<PaginatedDto<ApiKeyDto>>;
  apiKeysUsage: ResourceState<BatchApiKeysUsageResponseDto>;
  errors: ResourceState<PaginatedDto<UsageErrorLogDto>>;
  logs: ResourceState<PaginatedDto<UsageLogDto>>;
  logsNotice?: string | null;
  belowFoldLoaded?: boolean;
}

export interface UsageAboveFoldResult {
  period: UsagePeriod;
  granularity: UsageGranularity;
  range: UsagePeriodRange;
  stats: ResourceState<UsageStatsDto>;
  previousStats: ResourceState<UsageStatsDto> | null;
  snapshot: ResourceState<DashboardSnapshotV2Dto>;
  trendFallback: ResourceState<DashboardTrendResponseDto> | null;
}

export interface UsageBelowFoldResult {
  models: UserModelStatDto[];
  apiKeys: ResourceState<PaginatedDto<ApiKeyDto>>;
  apiKeysUsage: ResourceState<BatchApiKeysUsageResponseDto>;
  errors: ResourceState<PaginatedDto<UsageErrorLogDto>>;
  logs: ResourceState<PaginatedDto<UsageLogDto>>;
  logsNotice: string | null;
  fetchedAt: string | null;
}

// ── Helpers puros de seleção múltipla, datas, variação e formatação ──────────

export function toggleUsageTrendMetric(
  current: readonly UsageTrendMetric[],
  clicked: "all" | UsageTrendMetric,
  options?: { multi?: boolean }
): UsageTrendMetric[] {
  if (clicked === "all") {
    return [...ALL_USAGE_TREND_METRICS];
  }
  if (!options?.multi) {
    // T209: clique simples mostra apenas a métrica clicada
    return [clicked];
  }
  const active = new Set<UsageTrendMetric>(current.length > 0 ? current : ALL_USAGE_TREND_METRICS);
  if (active.has(clicked)) {
    if (active.size === 1) {
      // Mantém pelo menos 1 métrica selecionada
      return [clicked];
    }
    active.delete(clicked);
  } else {
    active.add(clicked);
  }
  return ALL_USAGE_TREND_METRICS.filter((m) => active.has(m));
}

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

/**
 * Calcula a janela imediatamente anterior com a mesma duração em dias (sem sobreposição).
 */
export function resolvePreviousUsagePeriodRange(range: UsagePeriodRange): UsagePeriodRange {
  const s = parseYmdParts(range.start_date);
  const e = parseYmdParts(range.end_date);
  if (!s || !e) return { ...range };
  const startMs = Date.UTC(s.year, s.month - 1, s.day);
  const endMs = Date.UTC(e.year, e.month - 1, e.day);
  const spanDays = Math.max(1, Math.round((endMs - startMs) / 86_400_000) + 1);
  const prevEndMs = startMs - 86_400_000;
  const prevStartMs = prevEndMs - (spanDays - 1) * 86_400_000;
  const fmtUtc = (ms: number) => {
    const d = new Date(ms);
    return `${d.getUTCFullYear()}-${pad2(d.getUTCMonth() + 1)}-${pad2(d.getUTCDate())}`;
  };
  return {
    period: range.period,
    start_date: fmtUtc(prevStartMs),
    end_date: fmtUtc(prevEndMs),
    granularity: range.granularity,
    timezone: range.timezone,
  };
}

export function computePeriodDelta(
  current: number | null | undefined,
  previous: number | null | undefined,
  lowerIsBetter = true
): UsagePeriodDelta {
  if (
    typeof current !== "number" ||
    !Number.isFinite(current) ||
    typeof previous !== "number" ||
    !Number.isFinite(previous) ||
    previous <= 0
  ) {
    return { pct: null, label: null, tone: "neutral" };
  }
  const pct = Math.round(((current - previous) / previous) * 100);
  const sign = pct > 0 ? "+" : pct < 0 ? "−" : "";
  const label = `${sign}${Math.abs(pct)}% vs período anterior`;
  const tone: "ok" | "warn" | "neutral" =
    pct === 0
      ? "neutral"
      : lowerIsBetter
        ? pct < 0
          ? "ok"
          : "warn"
        : pct > 0
          ? "ok"
          : "warn";
  return { pct, label, tone };
}

const PT_BR_PLURAL_RULES = new Intl.PluralRules("pt-BR");

export function formatUsageNumber(value: number | null | undefined): string {
  if (typeof value !== "number" || !Number.isFinite(value)) return "—";
  return Math.round(value).toLocaleString("pt-BR");
}

export function formatUsagePluralWord(
  count: number | null | undefined,
  singular: string,
  plural: string
): string {
  const n = typeof count === "number" && Number.isFinite(count) ? Math.abs(Math.round(count)) : 0;
  const cat = PT_BR_PLURAL_RULES.select(n);
  return cat === "one" && n === 1 ? singular : plural;
}

export function formatUsageCountPtBr(
  count: number | null | undefined,
  singular: string,
  plural: string
): string {
  return `${formatUsageNumber(count)} ${formatUsagePluralWord(count, singular, plural)}`;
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
  if (state.status === "error") return "error";
  if (state.status === "stale" || state.source === "cache") return "stale";
  if (state.status === "live" || state.status === "empty") return "live";
  return "error";
}

/**
 * T205: Calcula o valor numérico da barra horizontal mantendo escala única.
 * Quando há qualquer custo positivo no ranking, usa exclusivamente o custo
 * (modelos de US$ 0,00 ficam com barra 0% em vez de misturar custo com contagem).
 */
export function computeCostBarValue(actualCost: number, maxCost: number, requests: number): number {
  if (maxCost > 0) {
    return Number.isFinite(actualCost) && actualCost > 0 ? actualCost : 0;
  }
  return Number.isFinite(requests) && requests > 0 ? requests : 0;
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
      const keyUsage1d = typeof (key as any).usage_1d === "number" && Number.isFinite((key as any).usage_1d)
        ? Number((key as any).usage_1d)
        : null;
      const quota = typeof key.quota === "number" && Number.isFinite(key.quota) ? key.quota : null;
      const quotaUsed = typeof key.quota_used === "number" && Number.isFinite(key.quota_used) ? key.quota_used : null;
      const todayCost =
        stat && typeof stat.today_actual_cost === "number" && Number.isFinite(stat.today_actual_cost)
          ? stat.today_actual_cost
          : keyUsage1d;
      const totalCost =
        stat && typeof stat.total_actual_cost === "number" && Number.isFinite(stat.total_actual_cost)
          ? stat.total_actual_cost
          : quotaUsed !== null && quotaUsed > 0
            ? quotaUsed
            : null;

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
    revalidating?: boolean;
    hostUI?: HostUIRegistry | null;
  }
) {
  const tone = opts.state === "live" ? "ok" : opts.state === "stale" ? "warn" : "danger";
  const stateLabel =
    opts.label ||
    (opts.state === "live"
      ? "Ao vivo"
      : opts.state === "stale"
        ? opts.revalidating
          ? "Em cache (atualizando…)"
          : "Em cache"
        : "Erro");
  const ts = toEpochMs(opts.updatedAt);
  const HostRel = opts.hostUI?.RelativeTime;
  const ageNode =
    opts.updatedAt && typeof HostRel === "function" && ts !== null
      ? React.createElement(HostRel, { timestamp: ts })
      : opts.updatedAt
        ? `atualizado ${formatRelativeAge(opts.updatedAt)}`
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

// ── Cache síncrono stale-while-revalidate compartilhado com Visão geral ──────

function buildUsageSummaryCacheKey(period: UsagePeriod, startDate: string, endDate: string): string {
  return `usage_above_fold_v1:${period}:${startDate}:${endDate}`;
}

function createPendingEmptyState<T>(route: string, data: T): ResourceState<T> {
  return {
    status: "empty",
    data,
    fetched_at: null,
    source: "none",
    route,
  };
}

function sumStatsFromTrendPoints(points: readonly TrendDataPointDto[]): UsageStatsDto {
  let total_requests = 0;
  let total_input_tokens = 0;
  let total_output_tokens = 0;
  let total_cache_creation_tokens = 0;
  let total_cache_read_tokens = 0;
  let total_cache_tokens = 0;
  let total_tokens = 0;
  let total_cost = 0;
  let total_actual_cost = 0;
  for (const p of points) {
    const cacheCreation = Number(p.cache_creation_tokens || 0);
    const cacheRead = Number(p.cache_read_tokens || 0);
    total_requests += Number(p.requests || 0);
    total_input_tokens += Number(p.input_tokens || 0);
    total_output_tokens += Number(p.output_tokens || 0);
    total_cache_creation_tokens += cacheCreation;
    total_cache_read_tokens += cacheRead;
    total_cache_tokens += cacheCreation + cacheRead;
    total_tokens += Number(p.total_tokens || 0);
    total_cost += Number(p.cost || 0);
    total_actual_cost += Number(p.actual_cost ?? p.cost ?? 0);
  }
  return {
    total_requests,
    total_input_tokens,
    total_output_tokens,
    total_cache_creation_tokens,
    total_cache_read_tokens,
    total_cache_tokens,
    total_tokens,
    total_cost,
    total_actual_cost,
    average_duration_ms: 0,
  };
}

/**
 * Lê sincronamente os dados acima da dobra (curva diária compartilhada com Visão geral +
 * resumo de estatísticas) para renderização imediata stale-while-revalidate.
 */
export function readCachedUsageTabBundle(
  storage: KeyValueStorage | null | undefined,
  period: UsagePeriod,
  options?: { granularity?: UsageGranularity; now?: Date; timezone?: string }
): UsageTabBundle | null {
  const now = options?.now || new Date();
  const range = resolveUsagePeriodRange(period, now, options?.timezone);
  const granularity: UsageGranularity = options?.granularity || range.granularity;

  const cachedCurve = readCachedDailyUsageCurve(storage, {
    start_date: range.start_date,
    end_date: range.end_date,
    timezone: range.timezone,
  });
  const cachedSummary = readSharedCacheJson<{
    stats?: UsageStatsDto | null;
    previousStats?: UsageStatsDto | null;
    models?: UserModelStatDto[];
  }>(storage, buildUsageSummaryCacheKey(period, range.start_date, range.end_date));

  if (!cachedCurve && !cachedSummary?.data) {
    return null;
  }

  const trendPoints = cachedCurve?.points || [];
  const fetchedAt = cachedCurve?.fetched_at || cachedSummary?.fetched_at || now.toISOString();
  const statsData =
    cachedSummary?.data?.stats ??
    (trendPoints.length > 0 ? sumStatsFromTrendPoints(trendPoints) : null);
  const prevStatsData = cachedSummary?.data?.previousStats ?? null;
  const cachedModels = Array.isArray(cachedSummary?.data?.models) ? cachedSummary!.data.models! : [];

  return {
    period,
    granularity,
    range,
    stats: {
      status: statsData ? "stale" : "empty",
      data: statsData,
      fetched_at: fetchedAt,
      source: "cache",
      route: "cache:shared",
    },
    previousStats: prevStatsData
      ? {
          status: "stale",
          data: prevStatsData,
          fetched_at: fetchedAt,
          source: "cache",
          route: "cache:shared",
        }
      : null,
    snapshot: {
      status: trendPoints.length > 0 || cachedModels.length > 0 ? "stale" : "empty",
      data: {
        generated_at: fetchedAt,
        start_date: range.start_date,
        end_date: range.end_date,
        granularity,
        trend: trendPoints,
        models: cachedModels,
      },
      fetched_at: fetchedAt,
      source: "cache",
      route: "cache:shared_daily_curve",
    },
    trendFallback: null,
    apiKeys: createPendingEmptyState("lazy:api_keys", { items: [], total: 0, page: 1, page_size: 100, pages: 0 }),
    apiKeysUsage: createPendingEmptyState("lazy:api_keys_usage", { stats: {} }),
    errors: createPendingEmptyState("lazy:errors", { items: [], total: 0, page: 1, page_size: 100, pages: 0 }),
    logs: createPendingEmptyState("lazy:logs", { items: [], total: 0, page: 1, page_size: 100, pages: 0 }),
    logsNotice: null,
    belowFoldLoaded: false,
  };
}

// ── Coleta acima da dobra (rápida) e abaixo da dobra (lazy) ──────────────────

export async function fetchUsageAboveFoldViaMcp(
  ctx: any,
  period: UsagePeriod,
  options?: {
    granularity?: UsageGranularity;
    now?: Date;
    timezone?: string;
    getToken?: () => string | null | Promise<string | null>;
    mcpClient?: NexusMindMcpClient;
    storage?: KeyValueStorage | null;
    maxConcurrency?: number;
  }
): Promise<UsageAboveFoldResult> {
  const now = options?.now || new Date();
  const range = resolveUsagePeriodRange(period, now, options?.timezone);
  const prevRange = resolvePreviousUsagePeriodRange(range);
  const granularity: UsageGranularity = options?.granularity || range.granularity;
  const mcp =
    options?.mcpClient ||
    createNexusMindMcpClient(ctx, {
      getToken: options?.getToken || (() => null),
      storage: options?.storage,
      now: () => now.getTime(),
    });

  const filterParams = {
    start_date: range.start_date,
    end_date: range.end_date,
    timezone: range.timezone,
  };
  const todayKey = getTodayDateKey(now.getTime());

  const [stats, curve, previousStats] = await Promise.all([
    mcp.getUsageStats({ ...filterParams, todayDateKey: todayKey }),
    mcp.fetchDailyUsageCurve({
      start_date: range.start_date,
      end_date: range.end_date,
      timezone: range.timezone,
      concurrency: options?.maxConcurrency ?? 6,
      todayDateKey: todayKey,
    }),
    mcp.getUsageStats({
      start_date: prevRange.start_date,
      end_date: prevRange.end_date,
      timezone: prevRange.timezone,
      todayDateKey: todayKey,
    }),
  ]);

  const trendPoints: TrendDataPointDto[] = curve.data?.trend || [];
  const snapshotStatus: ResourceState<DashboardSnapshotV2Dto>["status"] =
    curve.status === "error"
      ? "error"
      : curve.status === "stale"
        ? "stale"
        : trendPoints.length > 0
          ? "live"
          : "empty";

  const snapshot: ResourceState<DashboardSnapshotV2Dto> = {
    status: snapshotStatus,
    data:
      snapshotStatus === "error"
        ? null
        : {
            generated_at: curve.fetched_at || now.toISOString(),
            start_date: range.start_date,
            end_date: range.end_date,
            granularity,
            trend: trendPoints,
            models: [],
          },
    fetched_at: curve.fetched_at || stats.fetched_at,
    source: curve.source,
    route: "mcp:user_get_usage_stats(above_fold)",
    error: snapshotStatus === "error" ? curve.error : undefined,
  };

  if (stats.data || previousStats.data) {
    writeSharedCacheJson(
      options?.storage,
      buildUsageSummaryCacheKey(period, range.start_date, range.end_date),
      {
        stats: stats.data,
        previousStats: previousStats.data,
      },
      stats.fetched_at || curve.fetched_at || now.toISOString(),
      "mcp:above_fold"
    );
  }

  return {
    period,
    granularity,
    range,
    stats,
    previousStats,
    snapshot,
    trendFallback: null,
  };
}

export async function fetchUsageBelowFoldViaMcp(
  ctx: any,
  range: UsagePeriodRange,
  options?: {
    now?: Date;
    getToken?: () => string | null | Promise<string | null>;
    mcpClient?: NexusMindMcpClient;
    storage?: KeyValueStorage | null;
    maxLogPages?: number;
  }
): Promise<UsageBelowFoldResult> {
  const now = options?.now || new Date();
  const mcp =
    options?.mcpClient ||
    createNexusMindMcpClient(ctx, {
      getToken: options?.getToken || (() => null),
      storage: options?.storage,
      now: () => now.getTime(),
    });

  const filterParams = {
    start_date: range.start_date,
    end_date: range.end_date,
    timezone: range.timezone,
  };

  const [logsAgg, apiKeys] = await Promise.all([
    mcp.fetchPaginatedUsageLogs({
      ...filterParams,
      pageSize: 100,
      maxPages: options?.maxLogPages ?? 5,
    }),
    mcp.listApiKeys({ page: 1, page_size: 100 }),
  ]);

  const modelStats: UserModelStatDto[] = logsAgg.data?.byModel || [];

  const todayKey = getTodayDateKey(now.getTime());
  const apiKeysUsageStats: Record<string, BatchApiKeyUsageStatsDto> = {};
  const byApiKey = logsAgg.data?.byApiKey || {};
  const keyItems: ApiKeyDto[] = Array.isArray(apiKeys.data?.items) ? apiKeys.data!.items : [];

  const isKeyUsedToday = (lastUsedAt?: string | null): boolean => {
    if (!lastUsedAt) return false;
    const ms = Date.parse(lastUsedAt);
    if (Number.isFinite(ms)) return getTodayDateKey(ms) === todayKey;
    return String(lastUsedAt).slice(0, 10) === todayKey;
  };

  // T205: Busca gasto real de HOJE por chave via user_get_usage_stats para chaves usadas hoje
  // (inclui chaves que ficaram fora da amostra de 500 logs, ex.: AntiGravity).
  const keysNeedingTodayStats = keyItems
    .filter((k) => {
      if (typeof (k as any).usage_1d === "number" && Number.isFinite((k as any).usage_1d)) return false;
      return isKeyUsedToday(k.last_used_at) || Boolean(byApiKey[k.id]);
    })
    .slice(0, 12);

  const todayStatsByKeyId = new Map<number, number>();
  if (keysNeedingTodayStats.length > 0 && typeof mcp.getUsageStats === "function") {
    await runWithConcurrencyLimit(keysNeedingTodayStats, 4, async (k) => {
      try {
        const res = await mcp.getUsageStats({
          api_key_id: k.id,
          start_date: todayKey,
          end_date: todayKey,
          timezone: range.timezone,
          todayDateKey: todayKey,
        });
        if (res.status !== "error" && res.data && typeof res.data.total_actual_cost === "number" && Number.isFinite(res.data.total_actual_cost)) {
          todayStatsByKeyId.set(k.id, res.data.total_actual_cost);
        }
      } catch {}
    });
  }

  const seenKeyIds = new Set<number>();
  for (const k of keyItems) {
    seenKeyIds.add(k.id);
    const entry = byApiKey[k.id];
    const usage1d = typeof (k as any).usage_1d === "number" && Number.isFinite((k as any).usage_1d)
      ? Number((k as any).usage_1d)
      : null;
    const serverToday = todayStatsByKeyId.has(k.id) ? todayStatsByKeyId.get(k.id)! : null;
    const sampleToday =
      entry && typeof entry.today_actual_cost === "number" && (entry.today_requests > 0 || range.start_date === todayKey)
        ? entry.today_actual_cost
        : null;
    const usedToday = isKeyUsedToday(k.last_used_at);
    const todayActualCost =
      usage1d ??
      serverToday ??
      sampleToday ??
      (k.last_used_at && !usedToday ? 0 : null);

    const quotaUsed = typeof k.quota_used === "number" && Number.isFinite(k.quota_used) ? k.quota_used : null;
    const periodSampleCost = entry && Number.isFinite(entry.actual_cost) ? entry.actual_cost : null;
    let totalActualCost: number | null = null;
    if (quotaUsed !== null && quotaUsed > 0) {
      totalActualCost = Math.max(quotaUsed, todayActualCost ?? 0);
    } else if (periodSampleCost !== null) {
      totalActualCost = Math.max(periodSampleCost, todayActualCost ?? 0);
    } else if (todayActualCost !== null) {
      totalActualCost = todayActualCost;
    }

    if (todayActualCost !== null || totalActualCost !== null) {
      apiKeysUsageStats[String(k.id)] = {
        api_key_id: k.id,
        today_actual_cost: (todayActualCost ?? null) as any,
        total_actual_cost: (totalActualCost ?? null) as any,
      };
    }
  }

  for (const [keyId, entry] of Object.entries(byApiKey)) {
    const numId = Number(keyId);
    if (seenKeyIds.has(numId)) continue;
    apiKeysUsageStats[keyId] = {
      api_key_id: numId,
      today_actual_cost: entry.today_requests > 0 || range.start_date === todayKey ? entry.today_actual_cost : 0,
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
    fetched_at: logsAgg.fetched_at || apiKeys.fetched_at,
    source: logsAgg.source,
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
    models: modelStats,
    apiKeys,
    apiKeysUsage,
    errors,
    logs: logsState,
    logsNotice: logsAgg.data?.notice ?? null,
    fetchedAt: logsAgg.fetched_at || apiKeys.fetched_at || now.toISOString(),
  };
}

export async function fetchUsageAboveFold(
  client: NexusMindApiClient,
  period: UsagePeriod,
  options?: {
    granularity?: UsageGranularity;
    now?: Date;
    timezone?: string;
    storage?: KeyValueStorage | null;
  }
): Promise<UsageAboveFoldResult> {
  const now = options?.now || new Date();
  const range = resolveUsagePeriodRange(period, now, options?.timezone);
  const prevRange = resolvePreviousUsagePeriodRange(range);
  const granularity: UsageGranularity = options?.granularity || range.granularity;

  const filterParams = {
    start_date: range.start_date,
    end_date: range.end_date,
    timezone: range.timezone,
  };

  const [stats, snapshot, previousStats] = await Promise.all([
    client.getUsageStats(filterParams),
    client.getDashboardSnapshotV2({
      ...filterParams,
      granularity,
      include_trend: true,
      include_model_stats: true,
      include_group_stats: false,
    }),
    client.getUsageStats({
      start_date: prevRange.start_date,
      end_date: prevRange.end_date,
      timezone: prevRange.timezone,
    }),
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

  const trendToSeed = snapshot.data?.trend?.length ? snapshot.data.trend : trendFallback?.data?.trend;
  if (granularity === "day" && Array.isArray(trendToSeed) && trendToSeed.length > 0) {
    seedCachedDailyUsageCurve(
      options?.storage,
      trendToSeed,
      { timezone: range.timezone },
      snapshot.fetched_at || trendFallback?.fetched_at || now.toISOString(),
      snapshot.route
    );
  }
  if (stats.data || previousStats.data) {
    writeSharedCacheJson(
      options?.storage,
      buildUsageSummaryCacheKey(period, range.start_date, range.end_date),
      {
        stats: stats.data,
        previousStats: previousStats.data,
        models: snapshot.data?.models || [],
      },
      stats.fetched_at || snapshot.fetched_at || now.toISOString(),
      "rest:above_fold"
    );
  }

  return {
    period,
    granularity,
    range,
    stats,
    previousStats,
    snapshot,
    trendFallback,
  };
}

export async function fetchUsageBelowFold(
  client: NexusMindApiClient,
  range: UsagePeriodRange
): Promise<UsageBelowFoldResult> {
  const filterParams = {
    start_date: range.start_date,
    end_date: range.end_date,
    timezone: range.timezone,
  };

  const [apiKeys, errors, logs] = await Promise.all([
    client.listApiKeys({ page: 1, page_size: 100 }),
    client.listUsageErrors({ ...filterParams, page: 1, page_size: 100 }),
    client.listUsage({ ...filterParams, page: 1, page_size: 100 }),
  ]);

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
    models: [],
    apiKeys,
    apiKeysUsage,
    errors,
    logs,
    logsNotice: null,
    fetchedAt: apiKeysUsage.fetched_at || logs.fetched_at || errors.fetched_at,
  };
}

// ── Coleta coordenada completa (compatível com T148 e T166) ──────────────────

export async function fetchUsageTabBundle(
  client: NexusMindApiClient,
  period: UsagePeriod,
  options?: {
    granularity?: UsageGranularity;
    now?: Date;
    timezone?: string;
    storage?: KeyValueStorage | null;
  }
): Promise<UsageTabBundle> {
  const range = resolveUsagePeriodRange(period, options?.now, options?.timezone);
  const [above, below] = await Promise.all([
    fetchUsageAboveFold(client, period, options),
    fetchUsageBelowFold(client, range),
  ]);

  return {
    period: above.period,
    granularity: above.granularity,
    range: above.range,
    stats: above.stats,
    previousStats: above.previousStats,
    snapshot: above.snapshot,
    trendFallback: above.trendFallback,
    apiKeys: below.apiKeys,
    apiKeysUsage: below.apiKeysUsage,
    errors: below.errors,
    logs: below.logs,
    logsNotice: below.logsNotice,
    belowFoldLoaded: true,
  };
}

/**
 * T166/T173: Coleta completa da aba "Uso" exclusivamente via MCP JSON-RPC 2.0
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
    storage?: KeyValueStorage | null;
    maxLogPages?: number;
    maxConcurrency?: number;
  }
): Promise<UsageTabBundle> {
  const now = options?.now || new Date();
  const range = resolveUsagePeriodRange(period, now, options?.timezone);
  const mcp =
    options?.mcpClient ||
    createNexusMindMcpClient(ctx, {
      getToken: options?.getToken || (() => null),
      storage: options?.storage,
      now: () => now.getTime(),
    });

  const [above, below] = await Promise.all([
    fetchUsageAboveFoldViaMcp(ctx, period, {
      granularity: options?.granularity,
      now,
      timezone: options?.timezone,
      mcpClient: mcp,
      storage: options?.storage,
      maxConcurrency: options?.maxConcurrency,
    }),
    fetchUsageBelowFoldViaMcp(ctx, range, {
      now,
      mcpClient: mcp,
      storage: options?.storage,
      maxLogPages: options?.maxLogPages,
    }),
  ]);

  const trendPoints = above.snapshot.data?.trend || [];
  const modelStats = below.models;
  const snapshotStatus: ResourceState<DashboardSnapshotV2Dto>["status"] =
    above.snapshot.status === "error" && below.logs.status === "error"
      ? "error"
      : above.snapshot.status === "stale" || below.logs.status === "stale"
        ? "stale"
        : trendPoints.length > 0 || modelStats.length > 0
          ? "live"
          : "empty";

  const mergedSnapshot: ResourceState<DashboardSnapshotV2Dto> = {
    status: snapshotStatus,
    data:
      snapshotStatus === "error"
        ? null
        : {
            generated_at: above.snapshot.fetched_at || below.fetchedAt || now.toISOString(),
            start_date: above.range.start_date,
            end_date: above.range.end_date,
            granularity: above.granularity,
            trend: trendPoints,
            models: modelStats,
          },
    fetched_at: above.snapshot.fetched_at || below.fetchedAt || above.stats.fetched_at,
    source: above.snapshot.source !== "none" ? above.snapshot.source : below.logs.source,
    route: "mcp:user_get_usage_stats+user_list_usage",
    error: snapshotStatus === "error" ? above.snapshot.error || below.logs.error : undefined,
  };

  return {
    period: above.period,
    granularity: above.granularity,
    range: above.range,
    stats: above.stats,
    previousStats: above.previousStats,
    snapshot: mergedSnapshot,
    trendFallback: null,
    apiKeys: below.apiKeys,
    apiKeysUsage: below.apiKeysUsage,
    errors: below.errors,
    logs: below.logs,
    logsNotice: below.logsNotice,
    belowFoldLoaded: true,
  };
}

// ── Componente React da aba "Uso" ────────────────────────────────────────────

export interface UsageTabProps {
  token?: string;
  loadToken?: () => Promise<string | null>;
  hostUI?: HostUIRegistry | null;
  apiClient?: NexusMindApiClient;
  mcpClient?: NexusMindMcpClient;
  storage?: KeyValueStorage | null;
  now?: () => Date;
  onNotify?: (msg: string) => void;
}

export function createUsageTabComponent(ctx: any) {
  const React = ctx?.react;
  const SharedTrendAreaChart = createTrendAreaChartComponent(React);
  const SharedTrendMultiplesChart = createTrendMultiplesChartComponent(React);

  return function UsageTab(props: UsageTabProps) {
    const { token, loadToken, hostUI = null, apiClient, mcpClient, storage, now } = props;
    const nowFn = now || (() => new Date());

    const [period, setPeriod] = React.useState("7d" as UsagePeriod);
    const [granularityOverride, setGranularityOverride] = React.useState(null as UsageGranularity | null);
    const [selectedMetrics, setSelectedMetrics] = React.useState(
      () => [...ALL_USAGE_TREND_METRICS] as UsageTrendMetric[]
    );
    const [bundle, setBundle] = React.useState(() =>
      readCachedUsageTabBundle(storage, "7d", { now: nowFn() })
    );
    const [loadingAbove, setLoadingAbove] = React.useState(false);
    const [loadingBelow, setLoadingBelow] = React.useState(false);
    const [belowFoldVisible, setBelowFoldVisible] = React.useState(
      () => typeof IntersectionObserver === "undefined"
    );

    const belowFoldRef = React.useRef(null as any);
    const loadSeqRef = React.useRef(0);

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
          storage,
        });
    } else if (apiClient && clientRef.current !== apiClient) {
      clientRef.current = apiClient;
    }

    // IntersectionObserver para carregar blocos abaixo da dobra apenas ao entrarem no viewport
    React.useEffect(() => {
      if (belowFoldVisible) return;
      if (typeof IntersectionObserver === "undefined") {
        setBelowFoldVisible(true);
        return;
      }
      const el = belowFoldRef.current;
      if (!el) return;
      const observer = new IntersectionObserver(
        (entries) => {
          if (entries.some((e) => e.isIntersecting)) {
            setBelowFoldVisible(true);
            observer.disconnect();
          }
        },
        { rootMargin: "120px 0px" }
      );
      observer.observe(el);
      return () => observer.disconnect();
    }, [belowFoldVisible]);

    const loadBelowFold = React.useCallback(
      async (targetRange: UsagePeriodRange, reqSeq: number) => {
        setLoadingBelow(true);
        try {
          let below: UsageBelowFoldResult;
          if (!apiClient && (mcpClient || shouldUseMcp(await resolveToken()))) {
            const tok = mcpClient ? null : await resolveToken();
            below = await fetchUsageBelowFoldViaMcp(ctx, targetRange, {
              now: nowFn(),
              getToken: () => tok,
              mcpClient,
              storage,
            });
          } else if (clientRef.current) {
            below = await fetchUsageBelowFold(clientRef.current, targetRange);
          } else {
            return;
          }

          if (loadSeqRef.current !== reqSeq) return;
          setBundle((prev: UsageTabBundle | null) => {
            if (!prev) return prev;
            const prevModels = prev.snapshot.data?.models || [];
            const nextModels = below.models.length > 0 ? below.models : prevModels;
            const nextSnapshotData = prev.snapshot.data
              ? { ...prev.snapshot.data, models: nextModels }
              : nextModels.length > 0
                ? {
                    generated_at: below.fetchedAt || nowFn().toISOString(),
                    start_date: prev.range.start_date,
                    end_date: prev.range.end_date,
                    granularity: prev.granularity,
                    trend: [],
                    models: nextModels,
                  }
                : null;
            return {
              ...prev,
              snapshot: {
                ...prev.snapshot,
                data: nextSnapshotData,
              },
              apiKeys: below.apiKeys,
              apiKeysUsage: below.apiKeysUsage,
              errors: below.errors,
              logs: below.logs,
              logsNotice: below.logsNotice,
              belowFoldLoaded: true,
            };
          });
        } finally {
          if (loadSeqRef.current === reqSeq) {
            setLoadingBelow(false);
          }
        }
      },
      [apiClient, mcpClient, resolveToken, storage]
    );

    const loadAboveFold = React.useCallback(
      async (targetPeriod: UsagePeriod, targetGranularity: UsageGranularity) => {
        const reqSeq = ++loadSeqRef.current;
        const currentNow = nowFn();

        // Stale-while-revalidate imediato: pinta cache compartilhado antes da rede
        const cached = readCachedUsageTabBundle(storage, targetPeriod, {
          granularity: targetGranularity,
          now: currentNow,
        });
        if (cached) {
          setBundle(cached);
        }

        setLoadingAbove(true);
        try {
          let above: UsageAboveFoldResult;
          if (!apiClient && (mcpClient || shouldUseMcp(await resolveToken()))) {
            const tok = mcpClient ? null : await resolveToken();
            above = await fetchUsageAboveFoldViaMcp(ctx, targetPeriod, {
              granularity: targetGranularity,
              now: currentNow,
              getToken: () => tok,
              mcpClient,
              storage,
            });
          } else if (clientRef.current) {
            above = await fetchUsageAboveFold(clientRef.current, targetPeriod, {
              granularity: targetGranularity,
              now: currentNow,
              storage,
            });
          } else {
            return;
          }

          if (loadSeqRef.current !== reqSeq) return;
          setBundle((prev: UsageTabBundle | null) => ({
            period: above.period,
            granularity: above.granularity,
            range: above.range,
            stats: above.stats,
            previousStats: above.previousStats,
            snapshot: above.snapshot,
            trendFallback: above.trendFallback,
            apiKeys:
              prev?.belowFoldLoaded && prev.period === above.period
                ? prev.apiKeys
                : createPendingEmptyState("lazy:api_keys", { items: [], total: 0, page: 1, page_size: 100, pages: 0 }),
            apiKeysUsage:
              prev?.belowFoldLoaded && prev.period === above.period
                ? prev.apiKeysUsage
                : createPendingEmptyState("lazy:api_keys_usage", { stats: {} }),
            errors:
              prev?.belowFoldLoaded && prev.period === above.period
                ? prev.errors
                : createPendingEmptyState("lazy:errors", { items: [], total: 0, page: 1, page_size: 100, pages: 0 }),
            logs:
              prev?.belowFoldLoaded && prev.period === above.period
                ? prev.logs
                : createPendingEmptyState("lazy:logs", { items: [], total: 0, page: 1, page_size: 100, pages: 0 }),
            logsNotice: prev?.belowFoldLoaded && prev.period === above.period ? prev.logsNotice : null,
            belowFoldLoaded: false,
          }));

          if (belowFoldVisible) {
            void loadBelowFold(above.range, reqSeq);
          }
        } finally {
          if (loadSeqRef.current === reqSeq) {
            setLoadingAbove(false);
          }
        }
      },
      [apiClient, mcpClient, resolveToken, storage, belowFoldVisible, loadBelowFold]
    );

    React.useEffect(() => {
      void loadAboveFold(period, effectiveGranularity);
    }, [period, effectiveGranularity, loadAboveFold]);

    React.useEffect(() => {
      if (!belowFoldVisible || !bundle || bundle.belowFoldLoaded || loadingBelow) return;
      void loadBelowFold(bundle.range, loadSeqRef.current);
    }, [belowFoldVisible, bundle?.range.start_date, bundle?.range.end_date, bundle?.belowFoldLoaded, loadingBelow, loadBelowFold]);

    const handlePeriodChange = (nextPeriod: string) => {
      const valid: UsagePeriod = nextPeriod === "today" || nextPeriod === "30d" ? nextPeriod : "7d";
      setPeriod(valid);
      setGranularityOverride(null);
    };

    const statsState = bundle?.stats || null;
    const prevStatsData = bundle?.previousStats?.data || null;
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
    const todayKey = getTodayDateKey(nowFn().getTime());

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
          revalidating: loadingAbove && headerState === "stale",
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
            disabled: loadingAbove,
            onClick: () => void loadAboveFold(period, effectiveGranularity),
          },
          loadingAbove ? "Atualizando…" : "Atualizar"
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
      loadingAbove && !bundle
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
                    ? `Preço de tabela: ${formatUsageCostUsd(statsData.total_cost)} (total real do servidor)`
                    : bundle
                      ? `Janela ${formatUsagePeriodLabelPtBr(bundle.range.start_date, bundle.range.end_date)} (total real do servidor)`
                      : "Sem leitura no período"
                )
              ),
              bundle
                ? React.createElement(
                    "span",
                    { className: "ut-strip-sub" },
                    bundle.period === "7d" && bundle.range.end_date === todayKey
                      ? `${formatUsagePeriodLabelPtBr(bundle.range.start_date, bundle.range.end_date)} (6 dias completos + hoje parcial)`
                      : bundle.period === "today"
                        ? `${formatUsagePeriodLabelPtBr(bundle.range.start_date, bundle.range.end_date)} (hoje, parcial)`
                        : formatUsagePeriodLabelPtBr(bundle.range.start_date, bundle.range.end_date)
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

    // ── Tendência v5: "Todas" (3 múltiplos empilhados) ou seleção individual ─
    const trendErrorTag =
      formatUsageErrorTag(snapshotState) || formatUsageErrorTag(bundle?.trendFallback);

    const isAllSelected = selectedMetrics.length === ALL_USAGE_TREND_METRICS.length;
    const isSingleMetric = selectedMetrics.length === 1;
    const singleMetric: UsageTrendMetric = selectedMetrics[0] || "actual_cost";

    const periodCostTotal =
      statsData && typeof statsData.total_actual_cost === "number"
        ? statsData.total_actual_cost
        : trendPoints.reduce((acc, p) => acc + Number(p.actual_cost || 0), 0);
    const periodReqTotal =
      statsData && typeof statsData.total_requests === "number"
        ? statsData.total_requests
        : trendPoints.reduce((acc, p) => acc + Number(p.requests || 0), 0);
    const periodTokTotal =
      statsData && typeof statsData.total_tokens === "number"
        ? statsData.total_tokens
        : trendPoints.reduce((acc, p) => acc + Number(p.total_tokens || 0), 0);

    const costDelta = computePeriodDelta(periodCostTotal, prevStatsData?.total_actual_cost, true);
    const reqDelta = computePeriodDelta(periodReqTotal, prevStatsData?.total_requests, false);
    const tokDelta = computePeriodDelta(periodTokTotal, prevStatsData?.total_tokens, false);

    const multipleSeriesAll: Record<UsageTrendMetric, TrendMultipleSeries> = {
      actual_cost: {
        id: "actual_cost",
        label: "Custo",
        totalLabel: formatUsageCostUsd(periodCostTotal),
        deltaLabel: costDelta.label,
        deltaTone: costDelta.tone,
        tone: "accent",
        accentColor: "var(--affordance-accent-prominent, var(--nm-primary, AccentColor))",
        formatValue: formatUsageCostUsd,
      },
      requests: {
        id: "requests",
        label: "Requisições",
        totalLabel: formatUsageNumber(periodReqTotal),
        deltaLabel: reqDelta.label,
        deltaTone: reqDelta.tone,
        tone: "info",
        formatValue: formatUsageNumber,
      },
      total_tokens: {
        id: "total_tokens",
        label: "Tokens",
        totalLabel: formatUsageTokens(periodTokTotal),
        deltaLabel: tokDelta.label,
        deltaTone: tokDelta.tone,
        tone: "ok",
        formatValue: formatUsageTokens,
      },
    };

    const activeMultipleSeries = (selectedMetrics as UsageTrendMetric[]).map(
      (m: UsageTrendMetric) => multipleSeriesAll[m]
    );

    const multipleData: TrendMultipleDatum[] = trendPoints.map((pt) => {
      const label = formatTrendAxisLabel(pt.date, effectiveGranularity);
      const isPartialToday = effectiveGranularity === "day" && String(pt.date || "").slice(0, 10) === todayKey;
      return {
        id: pt.date,
        label,
        tooltipTitle: isPartialToday ? `${label} (hoje, parcial)` : label,
        isPartialToday,
        values: {
          actual_cost: Number(pt.actual_cost || 0),
          requests: Number(pt.requests || 0),
          total_tokens: Number(pt.total_tokens || 0),
        },
        formattedValues: {
          actual_cost: formatUsageCostUsd(pt.actual_cost),
          requests: formatUsageNumber(pt.requests),
          total_tokens: formatUsageTokens(pt.total_tokens),
        },
      };
    });

    const formatSingleVal = (v: number): string => {
      if (singleMetric === "requests") return formatUsageNumber(v);
      if (singleMetric === "total_tokens") return formatUsageTokens(v);
      return formatUsageCostUsd(v);
    };

    const singleAreaPoints = trendPoints.map((pt) => {
      const label = formatTrendAxisLabel(pt.date, effectiveGranularity);
      const isPartialToday = effectiveGranularity === "day" && String(pt.date || "").slice(0, 10) === todayKey;
      const val =
        singleMetric === "requests"
          ? pt.requests
          : singleMetric === "total_tokens"
            ? pt.total_tokens
            : pt.actual_cost;
      return {
        id: pt.date,
        label,
        value: val,
        isPartialToday,
        tooltipTitle: isPartialToday ? `${label} (hoje, parcial)` : label,
        tooltipValue: formatSingleVal(val),
        tooltipSub: `${formatUsageTokens(pt.total_tokens)} ${formatUsagePluralWord(pt.total_tokens, "token", "tokens")}, ${formatUsageCountPtBr(pt.requests, "requisição", "requisições")}`,
      };
    });

    const trendCard = React.createElement(
      "section",
      {
        className: "ui-card-pad",
        "data-section": "usage-trend",
        "data-trend-mode": isSingleMetric ? "single" : "multiples",
        "data-selected-metrics": selectedMetrics.join(","),
      },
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
            {
              className: "nm-segmented ut-metric-chips",
              role: "group",
              "aria-label": "Métricas da tendência",
            },
            React.createElement(
              "button",
              {
                key: "all",
                type: "button",
                className: "nm-seg-btn",
                "data-metric-chip": "all",
                "data-active": isAllSelected ? "true" : "false",
                "aria-pressed": isAllSelected,
                onClick: () => setSelectedMetrics((curr: UsageTrendMetric[]) => toggleUsageTrendMetric(curr, "all")),
              },
              "Todas"
            ),
            ...(
              [
                { id: "actual_cost", label: "Custo" },
                { id: "requests", label: "Requisições" },
                { id: "total_tokens", label: "Tokens" },
              ] as const
            ).map((m) => {
              // Com "Todas" ativo, apenas o atalho "Todas" fica visualmente marcado;
              // os chips individuais só mostram estado ativo quando filtrados individualmente.
              const chipActive = !isAllSelected && selectedMetrics.includes(m.id);
              return React.createElement(
                "button",
                {
                  key: m.id,
                  type: "button",
                  className: "nm-seg-btn",
                  "data-metric-chip": m.id,
                  "data-active": chipActive ? "true" : "false",
                  "aria-pressed": chipActive,
                  title: `Mostrar só ${m.label} (⌘ ou Ctrl+clique para combinar)`,
                  onClick: (e?: any) =>
                    setSelectedMetrics((curr: UsageTrendMetric[]) =>
                      toggleUsageTrendMetric(curr, m.id, {
                        multi: Boolean(e?.metaKey || e?.ctrlKey),
                      })
                    ),
                },
                m.label
              );
            })
          ),
          React.createElement(
            "div",
            { className: "nm-segmented", role: "group", "aria-label": "Granularidade da tendência" },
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
                  "data-granularity-btn": g.id,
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
        : loadingAbove && trendPoints.length === 0
          ? renderSkeleton(React, { count: 3, height: 68 })
          : trendPoints.length > 0
            ? isSingleMetric
              ? React.createElement(SharedTrendAreaChart, {
                  points: singleAreaPoints,
                  width: 680,
                  height: 160,
                  tone:
                    singleMetric === "actual_cost"
                      ? "accent"
                      : singleMetric === "requests"
                        ? "info"
                        : "ok",
                  accentColor:
                    singleMetric === "actual_cost"
                      ? "var(--affordance-accent-prominent, var(--nm-primary, AccentColor))"
                      : undefined,
                  panelBgColor: "var(--nm-card-bg, var(--bg-panel, Canvas))",
                  gridColor: "var(--nm-border, var(--border-primary))",
                  mutedColor: "var(--nm-muted, var(--text-tertiary))",
                  borderStrongColor: "var(--nm-border-strong, var(--border-prominent))",
                  surfaceInsetColor: "var(--nm-surface-inset, var(--surface-inset, Canvas))",
                  fixedReadout: true,
                  readoutMetricId: singleMetric,
                  readoutMetricLabel: multipleSeriesAll[singleMetric].label,
                  ariaLabel: `Gráfico de tendência de ${multipleSeriesAll[singleMetric].label}`,
                })
              : React.createElement(SharedTrendMultiplesChart, {
                  series: activeMultipleSeries,
                  points: multipleData,
                  width: 680,
                  rowHeight: 74,
                  ariaLabel: "Tendência em pequenos múltiplos sincronizados",
                })
            : renderEmptyState(React, {
                title: "Sem série temporal no período",
                description: "Nenhum ponto de consumo retornado pelo gateway para esta janela.",
                hostUI,
              })
    );

    // ── Ranking de modelos (com BrandIcon antes de cada modelo) ──────────────
    const belowFoldPending = !belowFoldVisible || (loadingBelow && !bundle?.belowFoldLoaded);

    const visibleModels = modelStats.slice(0, 12);
    const maxModelCost = visibleModels.reduce((mx, m) => Math.max(mx, Number(m.actual_cost || 0)), 0);
    const logsTotalCount = bundle?.logs.data?.total ?? 0;
    const logsSampleCount = bundle?.logs.data?.items?.length ?? 0;
    const sampleBadgeText = bundle?.logsNotice
      ? logsTotalCount > logsSampleCount
        ? `${bundle.logsNotice} de ${formatUsageNumber(logsTotalCount)}`
        : bundle.logsNotice
      : null;
    const modelsSampleCostSum = visibleModels.reduce((acc, m) => acc + Number(m.actual_cost || 0), 0);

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
          sampleBadgeText
            ? React.createElement("span", { className: "nm-pill" }, sampleBadgeText)
            : null
        ),
        renderUsageMeta(React, {
          source: bundle?.logsNotice ? "mcp:user_list_usage" : "snapshot-v2",
          updatedAt: bundle?.logs.fetched_at || snapshotState?.fetched_at || null,
          state: mapResourceStateToDataAge(bundle?.logsNotice ? bundle?.logs : snapshotState),
          label: formatUsageErrorTag(snapshotState) || undefined,
          hostUI,
        })
      ),
      sampleBadgeText && visibleModels.length > 0
        ? React.createElement(
            "div",
            { className: "ut-strip-sub", style: { marginBottom: "8px" } },
            `Subtotal na amostra: ${formatUsageCostUsd(modelsSampleCostSum)} (não inclui requisições mais antigas fora da amostra)`
          )
        : null,
      belowFoldPending && modelStats.length === 0
        ? renderSkeleton(React, { count: 4, height: 32 })
        : formatUsageErrorTag(snapshotState)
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
            : renderBarList(React, {
                items: visibleModels.map((m) => ({
                  id: m.model,
                  label: m.model,
                  leading: renderBrandIcon(React, { model: m.model, size: 16, hostUI }),
                  value: computeCostBarValue(m.actual_cost, maxModelCost, m.requests),
                  valueLabel: `${formatUsageCostUsd(m.actual_cost)} (${formatUsageCountPtBr(m.requests, "requisição", "requisições")})`,
                  secondaryLabel: `${formatUsageTokens(m.total_tokens)} ${formatUsagePluralWord(m.total_tokens, "token", "tokens")}`,
                  tone: "accent" as ChartTone,
                })),
                ariaLabel: maxModelCost > 0 ? "Ranking de modelos por custo cobrado" : "Ranking de modelos por requisições",
              })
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
      belowFoldPending && keyRows.length === 0
        ? React.createElement(
            "div",
            { style: { padding: "0 16px 16px" } },
            renderSkeleton(React, { count: 3, height: 34 })
          )
        : formatUsageErrorTag(bundle?.apiKeys)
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
      belowFoldPending && errorGroups.length === 0
        ? renderSkeleton(React, { count: 3, height: 32 })
        : errorsErrorTag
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
                      label: formatUsagePluralWord(grp.count, "ocorrência", "ocorrências"),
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

    const maxAgentCost = agentReport.agents.reduce((mx, ag) => Math.max(mx, Number(ag.actual_cost || 0)), 0);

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
          sampleBadgeText
            ? React.createElement("span", { className: "nm-pill" }, sampleBadgeText)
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
      belowFoldPending && !hasAttributedAgents
        ? renderSkeleton(React, { count: 3, height: 32 })
        : logsErrorTag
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
                    ? `${formatUsageCountPtBr(agentReport.totals.unattributed_requests, "requisição", "requisições")} no período ${agentReport.totals.unattributed_requests === 1 ? "chegou" : "chegaram"} sem session_id "${SESSION_ID_PREFIX}<slug>". Assim que os agentes enviarem o cabeçalho de sessão, o custo por agente aparece aqui.`
                    : `Nenhuma requisição identificada com session_id "${SESSION_ID_PREFIX}<slug>" neste período.`,
                hostUI,
              })
            : React.createElement(
                "div",
                { style: { display: "flex", flexDirection: "column", gap: "12px" } },
                agentReport.totals.unattributed_requests > 0
                  ? React.createElement(
                      "div",
                      { className: "ut-strip-sub" },
                      `${formatUsageCountPtBr(agentReport.totals.unattributed_requests, "requisição", "requisições")} sem session_id (chamadas diretas ao gateway fora do Roteador Local).`
                    )
                  : null,
                renderBarList(React, {
                  items: agentReport.agents.map((ag) => {
                    const isAttributed = ag.agent !== UNATTRIBUTED_AGENT;
                    return {
                      id: ag.agent,
                      label: ag.agent,
                      value: computeCostBarValue(ag.actual_cost, maxAgentCost, ag.requests),
                      valueLabel: `${formatUsageCostUsd(ag.actual_cost)} (${formatUsageCountPtBr(ag.requests, "requisição", "requisições")})`,
                      secondaryLabel: `${formatUsageTokens(ag.tokens.total)} ${formatUsagePluralWord(ag.tokens.total, "token", "tokens")}, p50 ${formatUsageDurationMs(ag.duration_ms.p50)}`,
                      tone: (isAttributed ? "accent" : "info") as ChartTone,
                    };
                  }),
                  ariaLabel: maxAgentCost > 0 ? "Consumo agrupado por agente" : "Requisições agrupadas por agente",
                })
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
      React.createElement(
        "div",
        {
          ref: belowFoldRef,
          className: "ut-below-fold",
          "data-below-fold": "true",
          "data-below-fold-visible": belowFoldVisible ? "true" : "false",
          "data-below-fold-loaded": bundle?.belowFoldLoaded ? "true" : "false",
        },
        React.createElement("div", { className: "ut-grid2" }, modelsCard, errorsCard),
        apiKeysCard,
        byAgentCard
      )
    );
  };
}
