// ─────────────────────────────────────────────────────────────────────────────
// T161 — Camada de dados e cálculos puros da tela "Visão geral" (NexusMind v3)
//
// Contratos Sub2API verificados (leitura somente em /Users/heltonfraga/.buzz/REPOS/nexusmind/backend):
//   - GET  /api/v1/user/profile                  -> internal/handler/user_handler.go:109-111 (UserHandler.GetProfile)
//   - GET  /api/v1/wallet/balance                -> internal/handler/wallet_handler.go:49,127-129 (BalanceResponse, GetBalance)
//   - GET  /api/v1/usage/dashboard/stats         -> internal/handler/usage_handler.go:494 (DashboardStats),
//                                                   internal/pkg/usagestats/usage_log_types.go:224 (UserDashboardStats)
//   - GET  /api/v1/usage/dashboard/trend         -> internal/handler/usage_handler.go:509 (DashboardTrend),
//                                                   internal/pkg/usagestats/usage_log_types.go:83 (TrendDataPoint)
//   - GET  /api/v1/usage/dashboard/snapshot-v2   -> internal/handler/usage_handler.go:25-44,554-615 (DashboardSnapshotV2),
//                                                   internal/pkg/usagestats/usage_log_types.go:96,128 (ModelStat, GroupStat)
//   - POST /api/v1/usage/dashboard/api-keys-usage-> internal/handler/usage_handler.go:665 (DashboardAPIKeysUsage),
//                                                   internal/pkg/usagestats/usage_log_types.go:328 (BatchAPIKeyUsageStats)
//   - GET  /api/v1/usage                         -> internal/handler/usage_handler.go:271 (UsageHandler.List)
//   - GET  /api/v1/channel-monitor-v2/*          -> internal/handler/channel_monitor_v2_handler.go (via channel-monitor.ts)
//
// Regras T145/T161:
//   - Zero números fixos de negócio.
//   - Reutiliza src/services/nexusmind-api.ts sem alterá-lo.
//   - Carregamento paralelo com isolamento de erro por bloco (live | stale | error | empty).
//   - Corrige localmente a perda de binding de ctx.host.request ao chamar channel-monitor.ts.
// ─────────────────────────────────────────────────────────────────────────────

import {
  createNexusMindApiClient,
  type ApiKeyDto,
  type AvailableChannelDto,
  type BatchApiKeysUsageResponseDto,
  type DashboardSnapshotV2Dto,
  type NexusMindApiClient,
  type NexusMindApiClientOptions,
  type ResourceError,
  type ResourceSource,
  type ResourceState,
  type ResourceStatus,
  type TrendDataPointDto,
  type UsageLogDto,
  type UserDashboardStatsDto,
  type UserGroupStatDto,
  type UserModelStatDto,
  type UserProfileDto,
  type WalletBalanceDto,
} from "./nexusmind-api";
import {
  fetchChannelMonitorBundle,
  rateToPercent,
  type ChannelMonitorBundle,
  type ChannelMonitorV2ErrorDetail,
  type ChannelMonitorV2ErrorRow,
  type ChannelMonitorV2MatrixRow,
  type ChannelMonitorV2ModelRow,
} from "./channel-monitor";
import {
  aggregateUsageByAgent,
  type UsageByAgentReport,
} from "./usage-by-agent";
import {
  createNexusMindMcpClient,
  loadLocalGroupHealth,
  resolveLocalTimezone,
  shouldUseMcp,
  isMcpUnauthorizedError,
  MCP_SESSION_EXPIRED_MESSAGE,
  seedCachedDailyUsageCurve,
  readSharedCacheJson,
  writeSharedCacheJson,
  type LocalGroupHealthSample,
} from "./nexusmind-mcp";
import {
  getActiveCatalogSnapshot,
  groupsWithModels,
  type CatalogGroupEntry,
  type ModelCatalogSnapshot,
} from "./model-catalog";

export const OVERVIEW_SNAPSHOT_CACHE_KEY = "overview_snapshot_v1";

export function readCachedOverviewSnapshot(
  storage?: NexusMindApiClientOptions["storage"]
): { snapshot: OverviewSnapshot; fetched_at: string } | null {
  const cached = readSharedCacheJson<OverviewSnapshot>(storage, OVERVIEW_SNAPSHOT_CACHE_KEY);
  if (!cached?.data) return null;
  return { snapshot: cached.data, fetched_at: cached.fetched_at };
}

export function writeCachedOverviewSnapshot(
  storage: NexusMindApiClientOptions["storage"],
  snapshot: OverviewSnapshot
): void {
  writeSharedCacheJson(storage, OVERVIEW_SNAPSHOT_CACHE_KEY, snapshot, snapshot.generatedAt, "overview:snapshot");
}

export type OverviewChartMetric = "cost" | "tokens" | "requests";
export type OverviewChartRange = 7 | 30;
export type OverviewDeltaTone = "ok" | "warn" | "neutral";
export type OverviewHealthTone = "ok" | "warn" | "err";

export interface OverviewBlockState<T> {
  status: ResourceStatus;
  data: T | null;
  fetched_at: string | null;
  source: ResourceSource | "channel-monitor-v2";
  route: string;
  error?: ResourceError;
}

export interface OverviewBalanceData {
  balanceUsd: number | null;
  username: string | null;
  email: string | null;
  activeApiKeys: number | null;
}

export interface OverviewTrendPoint {
  date: string;
  labelShort: string;
  cost: number;
  tokens: number;
  requests: number;
  isPartialToday: boolean;
}

export interface OverviewAverageStats {
  avgDailyCost: number | null;
  avgDailyTokens: number | null;
  avgDailyRequests: number | null;
  completeDaysUsed: number;
  hasHistory: boolean;
}

export interface OverviewRunway {
  days: number | null;
  avgDailyCost: number | null;
  estimatedDateLabel: string | null;
  sentence: string;
  hasHistory: boolean;
}

export interface OverviewDelta {
  pct: number | null;
  label: string;
  tone: OverviewDeltaTone;
}

export interface OverviewTodaySummary {
  costUsd: number | null;
  tokens: number | null;
  requests: number | null;
  ttftMs: number | null;
  costDelta: OverviewDelta;
  tokensDelta: OverviewDelta;
  requestsDelta: OverviewDelta;
}

export interface OverviewMoneyItem {
  id: string;
  name: string;
  costUsd: number;
  requests: number;
  tokens: number;
  sharePct: number;
  unused: boolean;
  subtitle: string;
}

export interface OverviewMoneyDistribution {
  groups: OverviewMoneyItem[];
  models: OverviewMoneyItem[];
  totalGroupCostUsd: number;
  totalModelCostUsd: number;
  sampleNotice?: string | null;
}

export interface OverviewGroupHealthRow {
  id: string;
  name: string;
  tone: OverviewHealthTone;
  statusLabel: string;
  availabilityPct: number | null;
  ttftP50Ms: number | null;
  errorRatePct: number | null;
  cause: string | null;
}

export interface OverviewAgentData {
  report: UsageByAgentReport;
  hasAttributedAgents: boolean;
  sampleNotice?: string | null;
}

export interface OverviewSnapshot {
  generatedAt: string;
  todayDateKey: string;
  balance: OverviewBlockState<OverviewBalanceData>;
  trend: OverviewBlockState<{
    points: OverviewTrendPoint[];
    average7d: OverviewAverageStats;
    runway: OverviewRunway;
  }>;
  today: OverviewBlockState<OverviewTodaySummary>;
  money: OverviewBlockState<OverviewMoneyDistribution>;
  health: OverviewBlockState<OverviewGroupHealthRow[]>;
  agents: OverviewBlockState<OverviewAgentData>;
}

export interface LoadOverviewDataOptions {
  token: string;
  baseUrl?: string;
  mcpUrl?: string;
  preferMcp?: boolean;
  usageMaxPages?: number;
  storage?: NexusMindApiClientOptions["storage"];
  nowMs?: number;
  client?: NexusMindApiClient;
  channelMonitorFetcher?: typeof fetchChannelMonitorBundle;
  catalogSnapshot?: ModelCatalogSnapshot | null;
}

const MONTHS_PT_BR = [
  "janeiro",
  "fevereiro",
  "março",
  "abril",
  "maio",
  "junho",
  "julho",
  "agosto",
  "setembro",
  "outubro",
  "novembro",
  "dezembro",
] as const;

const MONTHS_SHORT_PT_BR = [
  "jan",
  "fev",
  "mar",
  "abr",
  "mai",
  "jun",
  "jul",
  "ago",
  "set",
  "out",
  "nov",
  "dez",
] as const;

function toFiniteNumber(val: unknown): number | null {
  if (typeof val === "number" && Number.isFinite(val)) return val;
  if (typeof val === "string" && val.trim() !== "") {
    const n = Number(val);
    if (Number.isFinite(n)) return n;
  }
  return null;
}

// ── Formatadores pt-BR (para uso com tabular-nums) ────────────────────────────

export function formatCurrencyPtBr(value: number | null | undefined): string {
  const n = toFiniteNumber(value);
  if (n === null) return "—";
  const abs = Math.abs(n);
  const formatted = new Intl.NumberFormat("pt-BR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(abs);
  return n < 0 ? `-US$ ${formatted}` : `US$ ${formatted}`;
}

export function formatIntegerPtBr(value: number | null | undefined): string {
  const n = toFiniteNumber(value);
  if (n === null) return "—";
  return new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 0 }).format(Math.round(n));
}

export function formatCompactTokensPtBr(value: number | null | undefined): string {
  const n = toFiniteNumber(value);
  if (n === null) return "—";
  const abs = Math.abs(n);
  const sign = n < 0 ? "-" : "";
  if (abs >= 1e9) {
    return `${sign}${new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 2 }).format(abs / 1e9)}B`;
  }
  if (abs >= 1e6) {
    return `${sign}${new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 }).format(abs / 1e6)}M`;
  }
  if (abs >= 1e3) {
    return `${sign}${new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 }).format(abs / 1e3)}k`;
  }
  return formatIntegerPtBr(n);
}

export function formatLatencyPtBr(ms: number | null | undefined): string {
  const n = toFiniteNumber(ms);
  if (n === null || n < 0) return "—";
  if (n >= 1000) {
    return `${new Intl.NumberFormat("pt-BR", {
      minimumFractionDigits: 1,
      maximumFractionDigits: 1,
    }).format(n / 1000)} s`;
  }
  return `${Math.round(n)} ms`;
}

export function formatPercentPtBr(pct: number | null | undefined, digits = 1): string {
  const n = toFiniteNumber(pct);
  if (n === null) return "—";
  return `${new Intl.NumberFormat("pt-BR", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(n)}%`;
}

export function formatDayMonthLongPtBr(date: Date): string {
  const day = date.getUTCDate();
  const month = MONTHS_PT_BR[date.getUTCMonth()] ?? "";
  return `${day} de ${month}`;
}

export function formatDateShortPtBr(dateKey: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(dateKey || "").trim());
  if (!m) return String(dateKey || "");
  const day = Number(m[3]);
  const monthIdx = Number(m[2]) - 1;
  const mon = MONTHS_SHORT_PT_BR[monthIdx] ?? m[2];
  return `${day} ${mon}`;
}

export function toUtcDateKey(ms: number): string {
  const d = new Date(ms);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, "0");
  const day = String(d.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function addUtcDaysToDateKey(dateKey: string, deltaDays: number): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(dateKey);
  if (!m) return dateKey;
  const base = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return toUtcDateKey(base + deltaDays * 86_400_000);
}

export function formatBlockErrorMessage(
  blockName: string,
  error?: ResourceError | { http_status?: number | null; message?: string } | null
): string {
  const status = error?.http_status ?? null;
  const msg = String(error?.message || "").trim();
  if (isMcpUnauthorizedError(status, msg) || msg === MCP_SESSION_EXPIRED_MESSAGE) {
    return MCP_SESSION_EXPIRED_MESSAGE;
  }
  if (status === 403) {
    return `Não foi possível carregar ${blockName}: sem permissão (HTTP 403).`;
  }
  if (typeof status === "number" && status > 0) {
    return `Não foi possível carregar ${blockName}: HTTP ${status}.`;
  }
  if (msg) {
    return `Não foi possível carregar ${blockName}: ${msg}.`;
  }
  return `Não foi possível carregar ${blockName}.`;
}

// ── Cálculos puros (testáveis sem rede) ───────────────────────────────────────

export function normalizeTrendPoints(
  rawPoints: readonly TrendDataPointDto[] | null | undefined,
  todayDateKey: string
): OverviewTrendPoint[] {
  if (!Array.isArray(rawPoints) || rawPoints.length === 0) return [];
  const byDate = new Map<string, OverviewTrendPoint>();
  for (const raw of rawPoints) {
    const key = String(raw?.date || "").slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(key)) continue;
    // Ignora datas futuras além de hoje
    if (key > todayDateKey) continue;
    const cost = Math.max(0, toFiniteNumber(raw.actual_cost) ?? toFiniteNumber(raw.cost) ?? 0);
    const tokens = Math.max(
      0,
      toFiniteNumber(raw.total_tokens) ??
        ((toFiniteNumber(raw.input_tokens) ?? 0) + (toFiniteNumber(raw.output_tokens) ?? 0))
    );
    const requests = Math.max(0, toFiniteNumber(raw.requests) ?? 0);
    const existing = byDate.get(key);
    if (existing) {
      existing.cost += cost;
      existing.tokens += tokens;
      existing.requests += requests;
    } else {
      byDate.set(key, {
        date: key,
        labelShort: formatDateShortPtBr(key),
        cost,
        tokens,
        requests,
        isPartialToday: key === todayDateKey,
      });
    }
  }
  return Array.from(byDate.values()).sort((a, b) => a.date.localeCompare(b.date));
}

/**
 * Calcula a média diária dos últimos N dias COMPLETOS (padrão: 7),
 * excluindo rigorosamente o dia de hoje (parcial).
 */
export function computeAverageDailySpend(
  points: readonly OverviewTrendPoint[],
  todayDateKey: string,
  windowDays = 7
): OverviewAverageStats {
  const complete = points
    .filter((p) => !p.isPartialToday && p.date < todayDateKey)
    .sort((a, b) => a.date.localeCompare(b.date));

  if (complete.length === 0) {
    return {
      avgDailyCost: null,
      avgDailyTokens: null,
      avgDailyRequests: null,
      completeDaysUsed: 0,
      hasHistory: false,
    };
  }

  const slice = complete.slice(-Math.max(1, windowDays));
  const count = slice.length;
  const totalCost = slice.reduce((acc, p) => acc + p.cost, 0);
  const totalTokens = slice.reduce((acc, p) => acc + p.tokens, 0);
  const totalRequests = slice.reduce((acc, p) => acc + p.requests, 0);

  const avgDailyCost = totalCost / count;
  const avgDailyTokens = totalTokens / count;
  const avgDailyRequests = totalRequests / count;

  return {
    avgDailyCost,
    avgDailyTokens,
    avgDailyRequests,
    completeDaysUsed: count,
    hasHistory: avgDailyCost > 0,
  };
}

/**
 * Calcula autonomia do saldo em dias e data estimada (pt-BR).
 * Quando não há histórico/média positiva, devolve a frase honesta da especificação.
 */
export function computeBalanceRunway(
  balanceUsd: number | null,
  avgDailyCost: number | null,
  nowMs: number = Date.now()
): OverviewRunway {
  if (balanceUsd === null || !Number.isFinite(balanceUsd)) {
    return {
      days: null,
      avgDailyCost,
      estimatedDateLabel: null,
      sentence: "Ainda sem histórico para estimar a duração do saldo",
      hasHistory: false,
    };
  }

  if (avgDailyCost === null || !Number.isFinite(avgDailyCost) || avgDailyCost <= 0) {
    return {
      days: null,
      avgDailyCost: null,
      estimatedDateLabel: null,
      sentence: "Ainda sem histórico para estimar a duração do saldo",
      hasHistory: false,
    };
  }

  const safeBalance = Math.max(0, balanceUsd);
  const rawDays = safeBalance / avgDailyCost;
  const days = Math.floor(rawDays);
  const avgFormatted = formatCurrencyPtBr(avgDailyCost);

  if (days <= 0) {
    return {
      days: 0,
      avgDailyCost,
      estimatedDateLabel: formatDayMonthLongPtBr(new Date(nowMs)),
      sentence: `No ritmo dos últimos 7 dias (${avgFormatted}/dia), o saldo deve se esgotar hoje.`,
      hasHistory: true,
    };
  }

  const estimatedDate = new Date(nowMs + days * 86_400_000);
  const estimatedDateLabel = formatDayMonthLongPtBr(estimatedDate);
  const dayUnit = days === 1 ? "dia" : "dias";

  return {
    days,
    avgDailyCost,
    estimatedDateLabel,
    sentence: `No ritmo dos últimos 7 dias (${avgFormatted}/dia), dura cerca de ${formatIntegerPtBr(days)} ${dayUnit} — até ${estimatedDateLabel}.`,
    hasHistory: true,
  };
}

const TWO_HOURS_MS = 2 * 60 * 60 * 1000;
const FULL_DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Delta de hoje versus média dos últimos 7 dias completos projetada até a mesma hora do dia (fuso local).
 * Com menos de 2 h decorridas no dia local, não exibe variação (label vazio).
 * Para gasto (lowerIsBetter = true): abaixo/igual à projeção -> verde (ok), acima -> âmbar (warn).
 */
export function computeTodayDeltaVsAverage(
  todayValue: number | null,
  avg7dValue: number | null,
  lowerIsBetter = true,
  nowInput: Date | number = new Date()
): OverviewDelta {
  const nowDate = nowInput instanceof Date ? nowInput : new Date(nowInput);
  if (!Number.isFinite(nowDate.getTime())) {
    return { pct: null, label: "", tone: "neutral" };
  }
  const elapsedMs =
    ((nowDate.getHours() * 60 + nowDate.getMinutes()) * 60 + nowDate.getSeconds()) * 1000 +
    nowDate.getMilliseconds();
  if (elapsedMs < TWO_HOURS_MS) {
    return { pct: null, label: "", tone: "neutral" };
  }

  if (
    todayValue === null ||
    avg7dValue === null ||
    !Number.isFinite(todayValue) ||
    !Number.isFinite(avg7dValue) ||
    avg7dValue <= 0
  ) {
    return { pct: null, label: "", tone: "neutral" };
  }

  const dayFraction = Math.min(1, elapsedMs / FULL_DAY_MS);
  const projectedAvg = avg7dValue * dayFraction;
  if (projectedAvg <= 0) {
    return { pct: null, label: "", tone: "neutral" };
  }

  const pct = ((todayValue - projectedAvg) / projectedAvg) * 100;
  const rounded = Math.round(pct);
  const sign = rounded > 0 ? "+" : rounded < 0 ? "−" : "";
  const label = `${sign}${Math.abs(rounded)}% contra o mesmo horário`;

  let tone: OverviewDeltaTone = "neutral";
  if (lowerIsBetter) {
    tone = rounded <= 0 ? "ok" : "warn";
  } else {
    tone = rounded >= 0 ? "ok" : "warn";
  }

  return { pct, label, tone };
}

/**
 * Agrega "Para onde vai o dinheiro" (30 dias) por Grupo e por Modelo.
 * Grupos com gasto 0 aparecem explicitamente como "sem uso".
 */
export function aggregateMoneyDistribution(params: {
  snapshotGroups?: readonly UserGroupStatDto[] | null;
  snapshotModels?: readonly UserModelStatDto[] | null;
  apiKeys?: readonly ApiKeyDto[] | null;
  apiKeysUsage?: BatchApiKeysUsageResponseDto | null;
  availableChannels?: readonly AvailableChannelDto[] | null;
  catalogGroups?: readonly CatalogGroupEntry[] | null;
}): OverviewMoneyDistribution {
  // 1. Grupos
  const groupMap = new Map<
    string,
    { id: string; name: string; costUsd: number; requests: number; tokens: number }
  >();

  const ensureGroup = (id: string, name: string) => {
    const cleanName = String(name || id).trim() || id;
    const key = cleanName.toLowerCase();
    let entry = groupMap.get(key);
    if (!entry) {
      entry = { id, name: cleanName, costUsd: 0, requests: 0, tokens: 0 };
      groupMap.set(key, entry);
    }
    return entry;
  };

  if (Array.isArray(params.snapshotGroups) && params.snapshotGroups.length > 0) {
    for (const g of params.snapshotGroups) {
      const name = String(g.group_name || (g.group_id ? `Grupo #${g.group_id}` : "Sem grupo")).trim();
      const entry = ensureGroup(String(g.group_id ?? name), name);
      entry.costUsd += Math.max(0, toFiniteNumber(g.actual_cost) ?? toFiniteNumber(g.cost) ?? 0);
      entry.requests += Math.max(0, toFiniteNumber(g.requests) ?? 0);
      entry.tokens += Math.max(0, toFiniteNumber(g.total_tokens) ?? 0);
    }
  } else if (Array.isArray(params.apiKeys) && params.apiKeys.length > 0 && params.apiKeysUsage?.stats) {
    for (const k of params.apiKeys) {
      const grpName = String(k.group?.name || (k.group_id ? `Grupo #${k.group_id}` : k.name || `Chave #${k.id}`));
      const entry = ensureGroup(String(k.group_id ?? k.id), grpName);
      const stat = params.apiKeysUsage.stats[String(k.id)];
      if (stat) {
        entry.costUsd += Math.max(0, toFiniteNumber(stat.total_actual_cost) ?? 0);
      }
    }
  }

  // T181: Garante que grupos do catálogo dinâmico apareçam mesmo com gasto 0 ("sem uso")
  if (Array.isArray(params.catalogGroups)) {
    for (const cg of params.catalogGroups) {
      const cgName = String(cg?.name || "").trim();
      if (cgName) {
        ensureGroup(String(cg.id ?? cg.provider_id ?? cgName), cgName);
      }
    }
  }
  // Garante que grupos existentes em apiKeys ou availableChannels apareçam mesmo com gasto 0 ("sem uso")
  if (Array.isArray(params.apiKeys)) {
    for (const k of params.apiKeys) {
      if (k.group?.name) {
        ensureGroup(String(k.group_id ?? k.group.id ?? k.group.name), k.group.name);
      }
    }
  }
  if (Array.isArray(params.availableChannels)) {
    for (const ch of params.availableChannels) {
      const chName = String(ch.name || ch.platform || "").trim();
      if (chName) {
        ensureGroup(String(ch.id ?? chName), chName);
      }
    }
  }

  const groupRowsRaw = Array.from(groupMap.values()).sort((a, b) => {
    if (b.costUsd !== a.costUsd) return b.costUsd - a.costUsd;
    return a.name.localeCompare(b.name);
  });
  const totalGroupCostUsd = groupRowsRaw.reduce((acc, g) => acc + g.costUsd, 0);

  const groups: OverviewMoneyItem[] = groupRowsRaw.map((g) => {
    const unused = g.costUsd <= 0 && g.requests <= 0;
    const sharePct = totalGroupCostUsd > 0 ? (g.costUsd / totalGroupCostUsd) * 100 : 0;
    return {
      id: g.id,
      name: g.name,
      costUsd: g.costUsd,
      requests: g.requests,
      tokens: g.tokens,
      sharePct,
      unused,
      subtitle: unused
        ? "sem uso"
        : g.requests > 0
        ? `${formatIntegerPtBr(g.requests)} ${g.requests === 1 ? "requisição" : "requisições"}`
        : "",
    };
  });

  // 2. Modelos
  const modelMap = new Map<
    string,
    { id: string; name: string; costUsd: number; requests: number; tokens: number }
  >();
  if (Array.isArray(params.snapshotModels)) {
    for (const m of params.snapshotModels) {
      const name = String(m.model || "").trim();
      if (!name) continue;
      const key = name.toLowerCase();
      let entry = modelMap.get(key);
      if (!entry) {
        entry = { id: name, name, costUsd: 0, requests: 0, tokens: 0 };
        modelMap.set(key, entry);
      }
      entry.costUsd += Math.max(0, toFiniteNumber(m.actual_cost) ?? toFiniteNumber(m.cost) ?? 0);
      entry.requests += Math.max(0, toFiniteNumber(m.requests) ?? 0);
      entry.tokens += Math.max(0, toFiniteNumber(m.total_tokens) ?? 0);
    }
  }

  const modelRowsRaw = Array.from(modelMap.values()).sort((a, b) => {
    if (b.costUsd !== a.costUsd) return b.costUsd - a.costUsd;
    return a.name.localeCompare(b.name);
  });
  const totalModelCostUsd = modelRowsRaw.reduce((acc, m) => acc + m.costUsd, 0);

  const models: OverviewMoneyItem[] = modelRowsRaw.map((m) => {
    const unused = m.costUsd <= 0 && m.requests <= 0;
    const sharePct = totalModelCostUsd > 0 ? (m.costUsd / totalModelCostUsd) * 100 : 0;
    return {
      id: m.id,
      name: m.name,
      costUsd: m.costUsd,
      requests: m.requests,
      tokens: m.tokens,
      sharePct,
      unused,
      subtitle: unused
        ? "sem uso"
        : m.requests > 0
        ? `${formatIntegerPtBr(m.requests)} ${m.requests === 1 ? "requisição" : "requisições"}`
        : "",
    };
  });

  return {
    groups,
    models,
    totalGroupCostUsd,
    totalModelCostUsd,
  };
}

// ── Saúde dos grupos (channel-monitor-v2) ─────────────────────────────────────

function healthBandToTone(band?: string | null, availabilityPct?: number | null): OverviewHealthTone {
  const b = String(band || "").toLowerCase();
  if (b === "critical" || b === "error") return "err";
  if (b === "warning" || b === "degraded") return "warn";
  if (b === "healthy" || b === "ok") return "ok";
  if (typeof availabilityPct === "number") {
    if (availabilityPct < 95) return "err";
    if (availabilityPct < 99) return "warn";
    return "ok";
  }
  return "ok";
}

function toneToLabelPt(tone: OverviewHealthTone): string {
  if (tone === "err") return "Crítico";
  if (tone === "warn") return "Instável";
  return "Estável";
}

function findCauseForPlatform(
  platform: string,
  errors: readonly ChannelMonitorV2ErrorRow[] | undefined,
  errorRatePct: number | null,
  ttftP50Ms: number | null
): string | null {
  const platLower = platform.toLowerCase();
  if (Array.isArray(errors) && errors.length > 0) {
    for (const row of errors) {
      if (row.ignored) continue;
      const matchedDetail = (row.details || []).find(
        (d: ChannelMonitorV2ErrorDetail) => d.platform && d.platform.toLowerCase() === platLower
      );
      if (matchedDetail) {
        const statusPart = matchedDetail.status_code ? `HTTP ${matchedDetail.status_code}` : "";
        const catPart = row.category || "erro upstream";
        return statusPart ? `${catPart} (${statusPart})` : catPart;
      }
    }
    const topErr = errors.find((r) => !r.ignored);
    if (topErr && errorRatePct !== null && errorRatePct > 0) {
      return `${topErr.category} (${formatPercentPtBr(rateToPercent(topErr.rate), 1)})`;
    }
  }
  if (errorRatePct !== null && errorRatePct >= 1) {
    return `Taxa de erro elevada (${formatPercentPtBr(errorRatePct, 1)})`;
  }
  if (ttftP50Ms !== null && ttftP50Ms >= 2500) {
    return `Latência inicial alta (TTFT p50 ${formatLatencyPtBr(ttftP50Ms)})`;
  }
  return null;
}

export function buildGroupHealthRows(bundle: ChannelMonitorBundle | null): OverviewGroupHealthRow[] {
  if (!bundle) return [];
  const errors = bundle.errors?.data?.items || [];

  // Agrupa por canal/grupo a partir da matriz (preferencial) ou da lista de modelos
  const matrixRows: ChannelMonitorV2MatrixRow[] = bundle.matrix?.data?.items || [];
  const modelRows: ChannelMonitorV2ModelRow[] = bundle.models?.data?.items || [];

  const grouped = new Map<
    string,
    {
      id: string;
      name: string;
      platform: string;
      weightSum: number;
      successWeighted: number;
      errorWeighted: number;
      ttftValues: number[];
      worstTone: OverviewHealthTone;
    }
  >();

  const toneRank: Record<OverviewHealthTone, number> = { ok: 0, warn: 1, err: 2 };

  const ingest = (
    id: string,
    name: string,
    platform: string,
    reqCount: number,
    successRate: number | null | undefined,
    errorRate: number | null | undefined,
    ttftP50: number | null | undefined,
    healthOverall: string | null | undefined
  ) => {
    const key = name.toLowerCase();
    const w = Math.max(1, reqCount || 1);
    const succPct = rateToPercent(successRate);
    const errPct = rateToPercent(errorRate);
    const tone = healthBandToTone(healthOverall, succPct);

    let entry = grouped.get(key);
    if (!entry) {
      entry = {
        id,
        name,
        platform,
        weightSum: 0,
        successWeighted: 0,
        errorWeighted: 0,
        ttftValues: [],
        worstTone: tone,
      };
      grouped.set(key, entry);
    }
    entry.weightSum += w;
    if (succPct !== null) entry.successWeighted += succPct * w;
    if (errPct !== null) entry.errorWeighted += errPct * w;
    if (typeof ttftP50 === "number" && Number.isFinite(ttftP50)) entry.ttftValues.push(ttftP50);
    if (toneRank[tone] > toneRank[entry.worstTone]) entry.worstTone = tone;
  };

  if (matrixRows.length > 0) {
    for (const r of matrixRows) {
      const label = r.group_name || r.platform || "Grupo";
      ingest(
        String(r.group_id ?? r.platform ?? label),
        label,
        r.platform || label,
        r.metrics?.request_count || 0,
        r.metrics?.success_rate,
        r.metrics?.error_rate,
        r.metrics?.ttft?.p50_ms,
        r.health?.overall
      );
    }
  } else if (modelRows.length > 0) {
    for (const r of modelRows) {
      const label = r.platform || "Gateway";
      ingest(
        label,
        label,
        label,
        r.metrics?.request_count || 0,
        r.metrics?.success_rate,
        r.metrics?.error_rate,
        r.metrics?.ttft?.p50_ms,
        r.health?.overall
      );
    }
  }

  return Array.from(grouped.values())
    .map((g) => {
      const availabilityPct = g.weightSum > 0 ? g.successWeighted / g.weightSum : null;
      const errorRatePct = g.weightSum > 0 ? g.errorWeighted / g.weightSum : null;
      const ttftP50Ms =
        g.ttftValues.length > 0
          ? g.ttftValues.reduce((a, b) => a + b, 0) / g.ttftValues.length
          : null;
      const cause =
        g.worstTone !== "ok"
          ? findCauseForPlatform(g.platform, errors, errorRatePct, ttftP50Ms)
          : null;

      return {
        id: g.id,
        name: g.name,
        tone: g.worstTone,
        statusLabel: toneToLabelPt(g.worstTone),
        availabilityPct,
        ttftP50Ms,
        errorRatePct,
        cause,
      };
    })
    .sort((a, b) => {
      if (toneRank[b.tone] !== toneRank[a.tone]) return toneRank[b.tone] - toneRank[a.tone];
      return a.name.localeCompare(b.name);
    });
}

/**
 * Wrapper local para contornar o bug de perda de `this` em channel-monitor.ts:379
 * (`const hostRequest = ctx.host.request; await hostRequest(...)`) sem modificar channel-monitor.ts.
 */
export function wrapHostContextForChannelMonitor(ctx: any): any {
  if (!ctx || typeof ctx !== "object") return ctx;
  const origHost = ctx.host;
  if (!origHost || typeof origHost.request !== "function") return ctx;
  return {
    ...ctx,
    host: {
      ...origHost,
      request: (opts: any) => origHost.request(opts),
    },
  };
}

// ── Carregador paralelo honesto da tela "Visão geral" ─────────────────────────

function toBlockError<T>(route: string, err: unknown): OverviewBlockState<T> {
  const message = err instanceof Error ? err.message : String(err || "Erro inesperado");
  return {
    status: "error",
    data: null,
    fetched_at: null,
    source: "none",
    route,
    error: { http_status: null, message },
  };
}

function mapState<A, B>(
  state: ResourceState<A>,
  transform: (data: A) => B
): OverviewBlockState<B> {
  return {
    status: state.status,
    data: state.data ? transform(state.data) : null,
    fetched_at: state.fetched_at,
    source: state.source,
    route: state.route,
    error: state.error,
  };
}

function mapLocalHealthSamplesToRows(samples: readonly LocalGroupHealthSample[]): OverviewGroupHealthRow[] {
  return samples.map((s) => {
    const avail = s.availabilityPct;
    const tone: OverviewHealthTone = avail === null ? "ok" : avail < 95 ? "err" : avail < 99 ? "warn" : "ok";
    const errRatePct = avail !== null ? Math.max(0, Math.round((100 - avail) * 10) / 10) : null;
    return {
      id: s.id,
      name: s.label,
      tone,
      statusLabel: toneToLabelPt(tone),
      availabilityPct: avail,
      ttftP50Ms: s.p50Ms,
      errorRatePct: errRatePct,
      cause: tone !== "ok" && errRatePct !== null ? `Taxa de erro local de ${formatPercentPtBr(errRatePct, 1)}` : null,
    };
  });
}

async function loadOverviewDataViaMcp(
  ctx: any,
  opts: LoadOverviewDataOptions,
  nowMs: number,
  todayDateKey: string,
  startDate30d: string,
  token: string
): Promise<OverviewSnapshot> {
  const mcp = createNexusMindMcpClient(ctx, {
    mcpUrl: opts.mcpUrl,
    getToken: () => token,
    storage: opts.storage,
    now: () => nowMs,
    userAgent: "BuzzDesktop/3.0",
  });

  const localTz = resolveLocalTimezone();
  // Todas as leituras em paralelo via MCP + telemetria local (ZERO chamadas REST)
  const [profileRes, dashboardRes, curveRes, groupsRes, keysRes, logsRes, localHealthRes] = await Promise.all([
    mcp.getProfile().catch((e) => toBlockError<UserProfileDto>("mcp:user_get_profile", e)),
    mcp.getDashboard().catch((e) => toBlockError<UserDashboardStatsDto>("mcp:user_get_dashboard", e)),
    mcp
      .fetchDailyUsageCurve({
        start_date: startDate30d,
        end_date: todayDateKey,
        timezone: localTz,
        todayDateKey,
      })
      .catch((e) => toBlockError<any>("mcp:user_get_usage_stats", e)),
    mcp.listGroups().catch((e) => toBlockError<any[]>("mcp:user_list_groups", e)),
    mcp.listApiKeys({ page: 1, page_size: 100 }).catch((e) => toBlockError<any>("mcp:user_list_api_keys", e)),
    mcp
      .fetchPaginatedUsageLogs({
        start_date: startDate30d,
        end_date: todayDateKey,
        timezone: localTz,
        maxPages: opts.usageMaxPages ?? 5,
        pageSize: 100,
      })
      .catch((e) => toBlockError<any>("mcp:user_list_usage", e)),
    loadLocalGroupHealth(ctx, { now: () => nowMs }).catch((e) =>
      toBlockError<LocalGroupHealthSample[]>("local:router-telemetry", e)
    ),
  ]);

  // 1. Saldo
  const profBalance = toFiniteNumber(profileRes.data?.balance);
  const balanceBlock: OverviewBlockState<OverviewBalanceData> =
    profBalance !== null && profileRes.data
      ? mapState(profileRes as ResourceState<UserProfileDto>, (u) => ({
          balanceUsd: profBalance,
          username: u.username ?? null,
          email: u.email ?? null,
          activeApiKeys: toFiniteNumber(dashboardRes.data?.active_api_keys ?? u.active_api_keys),
        }))
      : profileRes.status === "error"
      ? {
          status: "error",
          data: null,
          fetched_at: profileRes.fetched_at,
          source: profileRes.source,
          route: profileRes.route,
          error: profileRes.error,
        }
      : {
          status: "empty",
          data: { balanceUsd: null, username: null, email: null, activeApiKeys: null },
          fetched_at: profileRes.fetched_at,
          source: profileRes.source,
          route: "mcp:user_get_profile",
        };

  // 2. Curva & Autonomia
  const normalizedTrend = normalizeTrendPoints(curveRes.data?.trend, todayDateKey);
  const average7d = computeAverageDailySpend(normalizedTrend, todayDateKey, 7);
  const runway = computeBalanceRunway(balanceBlock.data?.balanceUsd ?? null, average7d.avgDailyCost, nowMs);

  const trendBlock: OverviewBlockState<{
    points: OverviewTrendPoint[];
    average7d: OverviewAverageStats;
    runway: OverviewRunway;
  }> =
    curveRes.status === "error" && normalizedTrend.length === 0
      ? {
          status: "error",
          data: null,
          fetched_at: curveRes.fetched_at,
          source: curveRes.source,
          route: curveRes.route,
          error: curveRes.error,
        }
      : {
          status: normalizedTrend.length === 0 && curveRes.status === "live" ? "empty" : curveRes.status,
          data: { points: normalizedTrend, average7d, runway },
          fetched_at: curveRes.fetched_at,
          source: curveRes.source,
          route: curveRes.route,
          error: curveRes.error,
        };

  // 3. Hoje
  const todayPoint = normalizedTrend.find((p) => p.isPartialToday) ?? null;
  const todayBlock: OverviewBlockState<OverviewTodaySummary> =
    dashboardRes.status === "error" && !todayPoint
      ? {
          status: "error",
          data: null,
          fetched_at: dashboardRes.fetched_at,
          source: dashboardRes.source,
          route: dashboardRes.route,
          error: dashboardRes.error,
        }
      : (() => {
          const s = dashboardRes.data;
          const costUsd =
            toFiniteNumber(s?.today_actual_cost) ??
            toFiniteNumber(s?.today_cost) ??
            (todayPoint ? todayPoint.cost : null);
          const tokens = toFiniteNumber(s?.today_tokens) ?? (todayPoint ? todayPoint.tokens : null);
          const requests = toFiniteNumber(s?.today_requests) ?? (todayPoint ? todayPoint.requests : null);
          const ttftMs = toFiniteNumber(s?.average_duration_ms);
          return {
            status: dashboardRes.status === "error" ? "stale" : dashboardRes.status,
            data: {
              costUsd,
              tokens,
              requests,
              ttftMs,
              costDelta: computeTodayDeltaVsAverage(costUsd, average7d.avgDailyCost, true, nowMs),
              tokensDelta: computeTodayDeltaVsAverage(tokens, average7d.avgDailyTokens, true, nowMs),
              requestsDelta: computeTodayDeltaVsAverage(requests, average7d.avgDailyRequests, true, nowMs),
            },
            fetched_at: dashboardRes.fetched_at ?? trendBlock.fetched_at,
            source: dashboardRes.source,
            route: dashboardRes.route,
            error: dashboardRes.error,
          };
        })();

  // 4. Para onde vai o dinheiro (agregado dos logs paginados + grupos do catálogo vivo T181)
  const catalogGroups = groupsWithModels(opts.catalogSnapshot ?? getActiveCatalogSnapshot());
  const groupNameById: Record<number, string> = {};
  const availableChannels: AvailableChannelDto[] = [];
  for (const cg of catalogGroups) {
    if (typeof cg.id === "number" && cg.name) groupNameById[cg.id] = cg.name;
  }
  for (const g of Array.isArray(groupsRes.data) ? groupsRes.data : []) {
    if (g && typeof g.id === "number" && g.name && !groupNameById[g.id]) groupNameById[g.id] = String(g.name);
    if (g && (g.name || g.platform)) {
      availableChannels.push({
        name: String(g.name || g.platform),
        description: String(g.description || ""),
        platforms: [],
      });
    }
  }
  const apiKeysList: ApiKeyDto[] = Array.isArray(keysRes.data?.items) ? keysRes.data.items : [];
  const logsData = logsRes.data;
  const snapshotGroups: UserGroupStatDto[] = (logsData?.byGroup || []).map((g: any) => ({
    group_id: g.group_id ?? 0,
    group_name: (g.group_id && groupNameById[g.group_id]) || g.group_name,
    requests: g.requests,
    total_tokens: g.total_tokens,
    cost: g.cost,
    actual_cost: g.actual_cost,
  }));
  const snapshotModels: UserModelStatDto[] = logsData?.byModel || [];

  const moneyDistribution: OverviewMoneyDistribution = {
    ...aggregateMoneyDistribution({
      snapshotGroups,
      snapshotModels,
      apiKeys: apiKeysList,
      availableChannels,
      catalogGroups,
    }),
    sampleNotice: logsData?.notice ?? null,
  };
  const moneyHasData = moneyDistribution.groups.length > 0 || moneyDistribution.models.length > 0;
  const moneyBlock: OverviewBlockState<OverviewMoneyDistribution> =
    logsRes.status === "error" && !moneyHasData
      ? {
          status: "error",
          data: null,
          fetched_at: logsRes.fetched_at,
          source: logsRes.source,
          route: logsRes.route,
          error: logsRes.error,
        }
      : {
          status: !moneyHasData ? "empty" : logsRes.status === "error" ? "stale" : logsRes.status,
          data: moneyDistribution,
          fetched_at: logsRes.fetched_at ?? groupsRes.fetched_at,
          source: logsRes.source !== "none" ? logsRes.source : groupsRes.source,
          route: "mcp:user_list_usage",
          error: logsRes.error,
        };

  // 5. Saúde dos grupos (telemetria local do roteador + benchmark; nunca 401)
  const localSamples = Array.isArray(localHealthRes.data) ? localHealthRes.data : [];
  const healthRows = mapLocalHealthSamplesToRows(localSamples);
  const healthBlock: OverviewBlockState<OverviewGroupHealthRow[]> = {
    status: healthRows.length > 0 ? "live" : "empty",
    data: healthRows,
    fetched_at: localHealthRes.fetched_at,
    source: healthRows.length > 0 ? "mcp" : "none",
    route: "local:router-telemetry",
  };

  // 6. Gasto por agente (via session_id buzz-agent:<slug>)
  let agentsBlock: OverviewBlockState<OverviewAgentData>;
  if (logsRes.status === "error" && !logsData) {
    agentsBlock = {
      status: "error",
      data: null,
      fetched_at: logsRes.fetched_at,
      source: logsRes.source,
      route: logsRes.route,
      error: logsRes.error,
    };
  } else {
    const report = logsData?.byAgent ?? aggregateUsageByAgent([]);
    const hasAttributedAgents = report.totals.attributed_requests > 0;
    agentsBlock = {
      status: hasAttributedAgents ? (logsRes.status === "stale" ? "stale" : "live") : "empty",
      data: {
        report,
        hasAttributedAgents,
        sampleNotice: logsData?.notice ?? null,
      },
      fetched_at: logsRes.fetched_at,
      source: logsRes.source,
      route: "mcp:user_list_usage",
      error: logsRes.error,
    };
  }

  const snapshot: OverviewSnapshot = {
    generatedAt: new Date(nowMs).toISOString(),
    todayDateKey,
    balance: balanceBlock,
    trend: trendBlock,
    today: todayBlock,
    money: moneyBlock,
    health: healthBlock,
    agents: agentsBlock,
  };
  writeCachedOverviewSnapshot(opts.storage, snapshot);
  return snapshot;
}

export async function loadOverviewData(
  ctx: any,
  opts: LoadOverviewDataOptions
): Promise<OverviewSnapshot> {
  const nowMs = opts.nowMs ?? Date.now();
  const todayDateKey = toUtcDateKey(nowMs);
  const startDate30d = addUtcDaysToDateKey(todayDateKey, -29);
  const token = String(opts.token || "").trim();

  if (!opts.client && shouldUseMcp(token, opts.preferMcp)) {
    return loadOverviewDataViaMcp(ctx, opts, nowMs, todayDateKey, startDate30d, token);
  }

  const client =
    opts.client ??
    createNexusMindApiClient(ctx, {
      getToken: () => token,
      baseUrl: opts.baseUrl,
      storage: opts.storage,
      now: () => new Date(nowMs),
      userAgent: "BuzzDesktop/3.0",
    });

  const safeChannelCtx = wrapHostContextForChannelMonitor(ctx);
  const fetchMonitor = opts.channelMonitorFetcher ?? fetchChannelMonitorBundle;

  // Dispara todas as leituras em paralelo; cada bloco isola seu próprio erro.
  const [
    profileRes,
    walletRes,
    statsRes,
    snapshotRes,
    keysRes,
    channelsRes,
    usageRes,
    monitorRes,
  ] = await Promise.all([
    client.getUserProfile().catch((e) => toBlockError<UserProfileDto>("/user/profile", e)),
    client.getWalletBalance().catch((e) => toBlockError<WalletBalanceDto>("/wallet/balance", e)),
    client.getDashboardStats().catch((e) => toBlockError<UserDashboardStatsDto>("/usage/dashboard/stats", e)),
    client
      .getDashboardSnapshotV2({
        start_date: startDate30d,
        end_date: todayDateKey,
        granularity: "day",
        include_trend: true,
        include_model_stats: true,
        include_group_stats: true,
      })
      .catch((e) => toBlockError<DashboardSnapshotV2Dto>("/usage/dashboard/snapshot-v2", e)),
    client
      .listApiKeys({ page: 1, page_size: 100 })
      .catch((e) => toBlockError<any>("/keys", e)),
    client
      .listAvailableChannels()
      .catch((e) => toBlockError<AvailableChannelDto[]>("/groups/available", e)),
    client
      .listUsage({
        start_date: startDate30d,
        end_date: todayDateKey,
        page: 1,
        page_size: 200,
      })
      .catch((e) => toBlockError<any>("/usage", e)),
    fetchMonitor(safeChannelCtx, token, { range: "24h" }, "platform_group_model").catch(
      (e) => ({ __error: e } as any)
    ),
  ]);

  // Fallback opcional: se snapshot-v2 falhou ou não trouxe trend, busca /usage/dashboard/trend
  let trendFallbackRes: ResourceState<{ trend: TrendDataPointDto[] }> | null = null;
  if (
    snapshotRes.status === "error" ||
    !snapshotRes.data ||
    !Array.isArray(snapshotRes.data.trend)
  ) {
    trendFallbackRes = await client
      .getDashboardTrend({
        start_date: startDate30d,
        end_date: todayDateKey,
        granularity: "day",
      })
      .catch(() => null);
  }

  // Fallback opcional: se snapshot-v2 não trouxe grupos mas temos chaves, consulta POST /usage/dashboard/api-keys-usage
  const apiKeysList: ApiKeyDto[] = Array.isArray(keysRes.data?.items) ? keysRes.data.items : [];
  let apiKeysUsageData: BatchApiKeysUsageResponseDto | null = null;
  if (
    (!snapshotRes.data?.groups || snapshotRes.data.groups.length === 0) &&
    apiKeysList.length > 0
  ) {
    const ids = apiKeysList.map((k) => k.id).filter((id) => typeof id === "number" && id > 0).slice(0, 100);
    if (ids.length > 0) {
      const usageBatch = await client.getApiKeysUsage(ids).catch(() => null);
      if (usageBatch?.data) apiKeysUsageData = usageBatch.data;
    }
  }

  // 1. Bloco Saldo
  let balanceBlock: OverviewBlockState<OverviewBalanceData>;
  const profBalance = toFiniteNumber(profileRes.data?.balance);
  const walletBalance = toFiniteNumber(walletRes.data?.balance_usd);
  if (profBalance !== null && profileRes.data) {
    balanceBlock = mapState(profileRes as ResourceState<UserProfileDto>, (u) => ({
      balanceUsd: profBalance,
      username: u.username ?? null,
      email: u.email ?? null,
      activeApiKeys: toFiniteNumber(u.active_api_keys),
    }));
  } else if (walletBalance !== null && walletRes.data) {
    balanceBlock = mapState(walletRes as ResourceState<WalletBalanceDto>, () => ({
      balanceUsd: walletBalance,
      username: profileRes.data?.username ?? null,
      email: profileRes.data?.email ?? null,
      activeApiKeys: toFiniteNumber(profileRes.data?.active_api_keys),
    }));
  } else if (profileRes.status === "error") {
    balanceBlock = {
      status: "error",
      data: null,
      fetched_at: profileRes.fetched_at,
      source: profileRes.source,
      route: profileRes.route,
      error: profileRes.error,
    };
  } else if (walletRes.status === "error") {
    balanceBlock = {
      status: "error",
      data: null,
      fetched_at: walletRes.fetched_at,
      source: walletRes.source,
      route: walletRes.route,
      error: walletRes.error,
    };
  } else {
    balanceBlock = {
      status: "empty",
      data: { balanceUsd: null, username: null, email: null, activeApiKeys: null },
      fetched_at: profileRes.fetched_at ?? walletRes.fetched_at,
      source: profileRes.source,
      route: "/user/profile",
    };
  }

  // 2. Bloco Curva & Autonomia
  const rawTrend =
    snapshotRes.data?.trend && snapshotRes.data.trend.length > 0
      ? snapshotRes.data.trend
      : trendFallbackRes?.data?.trend ?? null;
  const trendSourceState =
    snapshotRes.data?.trend && snapshotRes.data.trend.length > 0
      ? snapshotRes
      : trendFallbackRes ?? snapshotRes;

  if (Array.isArray(rawTrend) && rawTrend.length > 0) {
    seedCachedDailyUsageCurve(
      opts.storage,
      rawTrend,
      {},
      trendSourceState.fetched_at || new Date(nowMs).toISOString(),
      trendSourceState.route
    );
  }
  const normalizedTrend = normalizeTrendPoints(rawTrend, todayDateKey);
  const average7d = computeAverageDailySpend(normalizedTrend, todayDateKey, 7);
  const runway = computeBalanceRunway(
    balanceBlock.data?.balanceUsd ?? null,
    average7d.avgDailyCost,
    nowMs
  );

  const trendBlock: OverviewBlockState<{
    points: OverviewTrendPoint[];
    average7d: OverviewAverageStats;
    runway: OverviewRunway;
  }> =
    trendSourceState.status === "error" && normalizedTrend.length === 0
      ? {
          status: "error",
          data: null,
          fetched_at: trendSourceState.fetched_at,
          source: trendSourceState.source,
          route: trendSourceState.route,
          error: trendSourceState.error,
        }
      : {
          status:
            normalizedTrend.length === 0 && trendSourceState.status === "live"
              ? "empty"
              : trendSourceState.status,
          data: { points: normalizedTrend, average7d, runway },
          fetched_at: trendSourceState.fetched_at,
          source: trendSourceState.source,
          route: trendSourceState.route,
          error: trendSourceState.error,
        };

  // 3. Bloco "Hoje"
  const todayPoint = normalizedTrend.find((p) => p.isPartialToday) ?? null;
  const todayBlock: OverviewBlockState<OverviewTodaySummary> =
    statsRes.status === "error" && !todayPoint
      ? {
          status: "error",
          data: null,
          fetched_at: statsRes.fetched_at,
          source: statsRes.source,
          route: statsRes.route,
          error: statsRes.error,
        }
      : (() => {
          const s = statsRes.data;
          const costUsd =
            toFiniteNumber(s?.today_actual_cost) ??
            toFiniteNumber(s?.today_cost) ??
            (todayPoint ? todayPoint.cost : null);
          const tokens =
            toFiniteNumber(s?.today_tokens) ?? (todayPoint ? todayPoint.tokens : null);
          const requests =
            toFiniteNumber(s?.today_requests) ?? (todayPoint ? todayPoint.requests : null);

          // TTFT p50 global vindo do channel-monitor-v2 ou fallback average_duration_ms
          const monitorTtft =
            monitorRes && !monitorRes.__error
              ? toFiniteNumber(monitorRes.snapshot?.data?.metrics?.ttft?.p50_ms)
              : null;
          const ttftMs = monitorTtft ?? toFiniteNumber(s?.average_duration_ms);

          return {
            status: statsRes.status === "error" ? "stale" : statsRes.status,
            data: {
              costUsd,
              tokens,
              requests,
              ttftMs,
              costDelta: computeTodayDeltaVsAverage(costUsd, average7d.avgDailyCost, true, nowMs),
              tokensDelta: computeTodayDeltaVsAverage(tokens, average7d.avgDailyTokens, true, nowMs),
              requestsDelta: computeTodayDeltaVsAverage(requests, average7d.avgDailyRequests, true, nowMs),
            },
            fetched_at: statsRes.fetched_at ?? trendBlock.fetched_at,
            source: statsRes.source,
            route: statsRes.route,
            error: statsRes.error,
          };
        })();

  // 4. Bloco "Para onde vai o dinheiro"
  const moneyDistribution = aggregateMoneyDistribution({
    snapshotGroups: snapshotRes.data?.groups,
    snapshotModels: snapshotRes.data?.models,
    apiKeys: apiKeysList,
    apiKeysUsage: apiKeysUsageData,
    availableChannels: channelsRes.data ?? undefined,
  });

  const moneyHasData =
    moneyDistribution.groups.length > 0 || moneyDistribution.models.length > 0;
  const moneyBlock: OverviewBlockState<OverviewMoneyDistribution> =
    snapshotRes.status === "error" && !moneyHasData
      ? {
          status: "error",
          data: null,
          fetched_at: snapshotRes.fetched_at,
          source: snapshotRes.source,
          route: snapshotRes.route,
          error: snapshotRes.error,
        }
      : {
          status: !moneyHasData ? "empty" : snapshotRes.status,
          data: moneyDistribution,
          fetched_at: snapshotRes.fetched_at ?? keysRes.fetched_at,
          source: snapshotRes.source,
          route: snapshotRes.route,
          error: snapshotRes.error,
        };

  // 5. Bloco "Saúde dos grupos"
  let healthBlock: OverviewBlockState<OverviewGroupHealthRow[]>;
  if (monitorRes && monitorRes.__error) {
    healthBlock = toBlockError<OverviewGroupHealthRow[]>(
      "/channel-monitor-v2/matrix",
      monitorRes.__error
    );
  } else {
    const bundle = monitorRes as ChannelMonitorBundle;
    const rows = buildGroupHealthRows(bundle);
    const primary = bundle.matrix?.status !== "empty" ? bundle.matrix : bundle.models;
    const healthRoute = bundle.matrix?.status !== "empty" ? "/channel-monitor-v2/matrix" : "/channel-monitor-v2/models";
    if (rows.length === 0 && primary?.status === "error") {
      healthBlock = {
        status: "error",
        data: null,
        fetched_at: primary.fetched_at,
        source: "none",
        route: healthRoute,
        error: {
          http_status: primary.http_status ?? null,
          message: primary.error || "Falha ao carregar saúde dos grupos",
        },
      };
    } else {
      healthBlock = {
        status:
          rows.length === 0
            ? "empty"
            : primary?.status === "stale"
            ? "stale"
            : "live",
        data: rows,
        fetched_at: primary?.fetched_at ?? bundle.snapshot?.fetched_at ?? null,
        source: primary?.status === "stale" ? "cache" : "channel-monitor-v2",
        route: healthRoute,
        error: primary?.error
          ? { http_status: primary.http_status ?? null, message: primary.error }
          : undefined,
      };
    }
  }

  // 6. Bloco "Gasto por agente" (via aggregateUsageByAgent da T147)
  let agentsBlock: OverviewBlockState<OverviewAgentData>;
  if (usageRes.status === "error" && !usageRes.data) {
    agentsBlock = {
      status: "error",
      data: null,
      fetched_at: usageRes.fetched_at,
      source: usageRes.source,
      route: usageRes.route,
      error: usageRes.error,
    };
  } else {
    const items: UsageLogDto[] = Array.isArray(usageRes.data?.items) ? usageRes.data.items : [];
    const report = aggregateUsageByAgent(items);
    const hasAttributedAgents = report.totals.attributed_requests > 0;
    agentsBlock = {
      status: hasAttributedAgents
        ? usageRes.status === "stale"
          ? "stale"
          : "live"
        : "empty",
      data: {
        report,
        hasAttributedAgents,
      },
      fetched_at: usageRes.fetched_at,
      source: usageRes.source,
      route: usageRes.route,
      error: usageRes.error,
    };
  }

  const snapshot: OverviewSnapshot = {
    generatedAt: new Date(nowMs).toISOString(),
    todayDateKey,
    balance: balanceBlock,
    trend: trendBlock,
    today: todayBlock,
    money: moneyBlock,
    health: healthBlock,
    agents: agentsBlock,
  };
  writeCachedOverviewSnapshot(opts.storage, snapshot);
  return snapshot;
}
