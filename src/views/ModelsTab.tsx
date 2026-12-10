// ─────────────────────────────────────────────────────────────────────────────
// NEXUSMIND GATEWAY v5 — ABA "MODELOS" (T162 + T167 + T171)
// - Barra de filtros compacta (FilterBar reutilizável): busca com debounce 150 ms,
//   Provedor em chips com BrandIcon + contagem, Grupo dinâmico, Estado (Ativos padrão,
//   Desativados, Todos), Designação (Auto, VIP, Bloqueado), Qualidade (tool-calling),
//   Custo (grátis, até US$ 1/M, até US$ 5/M, acima) e Ordenar por (mais usado 30 d padrão).
// - Facetas combinadas com E lógico, contagens dinâmicas cross-faceted e persistência
//   em localStorage com chave versionada ("nexusmind.models.filters.v1").
// - Paginação client-side (25 padrão; opções 50/100), "Mostrando X–Y de Z",
//   cache de métricas em módulo (zero chamadas de rede ao filtrar ou paginar).
// - Linhas memoizadas por id (React.memo), logos oficiais em cache SVG (brand-icons.ts).
// - 100% tokens do host Buzz, zero hex literais, zero CAIXA ALTA, zero monospace fora de IDs.
// ─────────────────────────────────────────────────────────────────────────────

import type { AccountGroup } from "../services/account-groups";
import {
  catalogGroupsToAccountGroups,
  groupsWithModels,
  MISSING_LOCAL_SECRET_WARNING,
  modelsByGroup,
  priceOf,
  type CatalogGroupEntry,
  type ModelCatalogSnapshot,
} from "../services/model-catalog";
import { fetchChannelMonitorModels } from "../services/channel-monitor";
import {
  formatQuarantineRemaining,
  getRouterMetrics,
  type RouterQuarantineInfo,
} from "../services/local-router";
import { createNexusMindApiClient } from "../services/nexusmind-api";
import { createNexusMindMcpClient, shouldUseMcp } from "../services/nexusmind-mcp";
import { wrapHostContextForChannelMonitor } from "../services/overview-data";
import type { QualityProbeResult } from "../services/quality-bench";
import type { QuarantineEntry } from "../services/agentic-failover";
import { getModelAccessMode, type ModelAccessMode, type VipPolicyConfig } from "../services/vip-policy";
import { formatUsdPtBr } from "../ui/shell-v3";
import type { HostUIRegistry } from "../ui/host-ui";
import {
  BRAND_DISPLAY_NAMES,
  detectHostBrandIcons,
  renderBrandIcon,
  resolveBrandFromModelOrPlatform,
  type BrandKey,
  type HostBrandIconsRegistry,
} from "../ui/brand-icons";
import {
  ICON_ACTION_CSS,
  renderIconAction,
  renderIconActionGroup,
} from "../ui/IconAction";
import {
  DEFAULT_PAGE_SIZE,
  FILTER_BAR_CSS,
  FILTER_SEARCH_DEBOUNCE_MS,
  computePagination,
  loadPersistedFilters,
  renderFilterBar,
  renderPaginationBar,
  savePersistedFilters,
  type FilterChipOption,
  type FilterSelectFacet,
  type PageSizeOption,
} from "../ui/FilterBar";

export const MODELS_FILTERS_STORAGE_KEY = "nexusmind.models.filters.v1";
export const MODELS_METRICS_CACHE_TTL_MS = 5 * 60 * 1000;

export type ModelsStateFilter = "active" | "disabled" | "all";
export type ModelsDesignationFilter = "all" | "auto" | "vip" | "blocked";
export type ModelsQualityFilter = "all" | "approved" | "rejected" | "unmeasured";
export type ModelsCostFilter = "all" | "free" | "up_to_1" | "up_to_5" | "above_5";
export type ModelsSortOption = "most_used_30d" | "name" | "cost" | "latency" | "score";

export interface ModelsFilterState {
  search: string;
  providers: BrandKey[];
  group: string;
  state: ModelsStateFilter;
  designation: ModelsDesignationFilter;
  quality: ModelsQualityFilter;
  cost: ModelsCostFilter;
  sort: ModelsSortOption;
  pageSize: PageSizeOption;
}

export const DEFAULT_MODELS_FILTER_STATE: Readonly<ModelsFilterState> = Object.freeze({
  search: "",
  providers: [],
  group: "all",
  state: "active",
  designation: "all",
  quality: "all",
  cost: "all",
  sort: "most_used_30d",
  pageSize: DEFAULT_PAGE_SIZE,
});

const VALID_STATES = new Set<ModelsStateFilter>(["active", "disabled", "all"]);
const VALID_DESIGNATIONS = new Set<ModelsDesignationFilter>(["all", "auto", "vip", "blocked"]);
const VALID_QUALITIES = new Set<ModelsQualityFilter>(["all", "approved", "rejected", "unmeasured"]);
const VALID_COSTS = new Set<ModelsCostFilter>(["all", "free", "up_to_1", "up_to_5", "above_5"]);
const VALID_SORTS = new Set<ModelsSortOption>(["most_used_30d", "name", "cost", "latency", "score"]);
const VALID_PAGE_SIZES = new Set<PageSizeOption>([25, 50, 100]);

export function sanitizeModelsFilterState(
  raw: Record<string, any>,
  defaults: ModelsFilterState = { ...DEFAULT_MODELS_FILTER_STATE, providers: [] }
): ModelsFilterState {
  const providers = Array.isArray(raw.providers)
    ? Array.from(
        new Set(
          raw.providers
            .map((p: unknown) => String(p || "").trim().toLowerCase() as BrandKey)
            .filter((p: BrandKey) => Boolean(p) && p in BRAND_DISPLAY_NAMES)
        )
      )
    : [...defaults.providers];

  const state = VALID_STATES.has(raw.state) ? (raw.state as ModelsStateFilter) : defaults.state;
  const designation = VALID_DESIGNATIONS.has(raw.designation)
    ? (raw.designation as ModelsDesignationFilter)
    : defaults.designation;
  const quality = VALID_QUALITIES.has(raw.quality)
    ? (raw.quality as ModelsQualityFilter)
    : defaults.quality;
  const cost = VALID_COSTS.has(raw.cost) ? (raw.cost as ModelsCostFilter) : defaults.cost;
  const sort = VALID_SORTS.has(raw.sort) ? (raw.sort as ModelsSortOption) : defaults.sort;
  const rawSize = Number(raw.pageSize);
  const pageSize = VALID_PAGE_SIZES.has(rawSize as PageSizeOption)
    ? (rawSize as PageSizeOption)
    : defaults.pageSize;

  return {
    search: typeof raw.search === "string" ? raw.search : defaults.search,
    providers,
    group: typeof raw.group === "string" && raw.group.trim() ? raw.group.trim() : defaults.group,
    state,
    designation,
    quality,
    cost,
    sort,
    pageSize,
  };
}

export function hasActiveModelsFilters(filters: ModelsFilterState): boolean {
  return (
    filters.search.trim() !== "" ||
    filters.providers.length > 0 ||
    filters.group !== "all" ||
    filters.state !== "active" ||
    filters.designation !== "all" ||
    filters.quality !== "all" ||
    filters.cost !== "all" ||
    filters.sort !== "most_used_30d"
  );
}

export function countActiveSecondaryFacets(filters: ModelsFilterState): number {
  let count = 0;
  if (filters.group !== "all") count += 1;
  if (filters.state !== "active") count += 1;
  if (filters.designation !== "all") count += 1;
  if (filters.quality !== "all") count += 1;
  if (filters.cost !== "all") count += 1;
  return count;
}

export interface ModelsMetricsCacheEntry {
  fetchedAt: number;
  spendByModel: Record<string, number>;
  monitorByModel: Record<string, ModelMonitorMetric>;
  telemetryNote: string | null;
}

const MODELS_METRICS_CACHE = new Map<string, ModelsMetricsCacheEntry>();

function metricsCacheKeyForToken(token: string): string {
  const trimmed = token.trim();
  if (!trimmed) return "";
  return `${trimmed.slice(0, 12)}:${trimmed.length}`;
}

export function getModelsMetricsCacheEntry(
  token: string,
  nowMs: number = Date.now()
): ModelsMetricsCacheEntry | null {
  const key = metricsCacheKeyForToken(token);
  if (!key) return null;
  const entry = MODELS_METRICS_CACHE.get(key);
  if (!entry) return null;
  if (nowMs - entry.fetchedAt > MODELS_METRICS_CACHE_TTL_MS) {
    MODELS_METRICS_CACHE.delete(key);
    return null;
  }
  return entry;
}

export function setModelsMetricsCacheEntry(
  token: string,
  entry: Omit<ModelsMetricsCacheEntry, "fetchedAt">,
  nowMs: number = Date.now()
): void {
  const key = metricsCacheKeyForToken(token);
  if (!key) return;
  MODELS_METRICS_CACHE.set(key, { ...entry, fetchedAt: nowMs });
}

export function clearModelsMetricsCache(): void {
  MODELS_METRICS_CACHE.clear();
}

export interface ModelCatalogItem {
  id: string;
  primaryGroup?: string;
  groups?: string[];
  context_window?: number;
  costPerMillion?: number;
  price_per_m?: number;
  pricing?: {
    prompt?: number | string;
    completion?: number | string;
    per_million?: number | string;
  };
  [key: string]: unknown;
}

export interface ModelTestState {
  status: "testing" | "ok" | "error";
  latency?: number;
  errorMsg?: string;
}

export interface ModelQualificationState {
  status: "testing" | "approved" | "rejected";
  score?: number;
  latencyMs?: number | null;
  qualifiedTiers?: string[];
  error?: string | null;
}

export interface ModelMonitorMetric {
  p50Ms: number | null;
  health?: string | null;
  errorRate?: number | null;
}

export type ModelRowVisualState = "active" | "unstable" | "error" | "testing" | "disabled";
export type ModelQualityBucket = "approved" | "rejected" | "unmeasured";
export type ModelCostBucket = "free" | "up_to_1" | "up_to_5" | "above_5" | "unknown";

export interface ModelRowStatusInfo {
  state: ModelRowVisualState;
  label: string;
  tone: "ok" | "warn" | "danger" | "info" | "disabled";
  detail?: string;
}

export interface PreparedModelRow {
  id: string;
  item: ModelCatalogItem;
  brand: BrandKey;
  isDisabled: boolean;
  groupId: string;
  groups: string[];
  groupLabel: string;
  agentCount: number;
  usageSubtext: string;
  spend30dUsd: number | null;
  costPerMillionUsd: number | null;
  costBucket: ModelCostBucket;
  latencyP50Ms: number | null;
  qualityBucket: ModelQualityBucket;
  qualityScore: number | null;
  status: ModelRowStatusInfo;
  accessMode: ModelAccessMode;
  testRes?: ModelTestState;
  qualRes?: ModelQualificationState;
}

export interface ModelsFacetCounts {
  providers: Record<string, number>;
  groups: Record<string, number>;
  state: Record<ModelsStateFilter, number>;
  designation: Record<ModelsDesignationFilter, number>;
  quality: Record<ModelsQualityFilter, number>;
  cost: Record<ModelsCostFilter, number>;
}

export interface PreparedModelsResult {
  visibleRows: PreparedModelRow[];
  activeRows: PreparedModelRow[];
  disabledRows: PreparedModelRow[];
  activeCount: number;
  disabledCount: number;
  totalInScope: number;
  totalCatalogCount: number;
  groupCounts: Record<string, number>;
  facetCounts: ModelsFacetCounts;
  availableProviders: BrandKey[];
}

export type BulkActionId =
  | "enable_filtered"
  | "disable_filtered"
  | "disable_free"
  | "test_visible"
  | "qualify_visible"
  | "protect_vips"
  | "disable_unavailable"
  | "refresh_catalog";

export interface BulkActionDefinition {
  id: BulkActionId;
  label: string;
  destructive: boolean;
  confirmTitle?: string;
  confirmDescription?: string;
}

export const MODELS_TAB_BULK_ACTIONS: readonly BulkActionDefinition[] = Object.freeze([
  { id: "enable_filtered", label: "Ativar filtrados", destructive: false },
  {
    id: "disable_filtered",
    label: "Desativar filtrados (permanente)",
    destructive: true,
    confirmTitle: "Desativar modelos filtrados permanentemente?",
    confirmDescription: "Desativação manual permanente: os modelos ativos no filtro atual serão ocultados do catálogo até você reativá-los manualmente.",
  },
  {
    id: "disable_free",
    label: "Desativar modelos :free (permanente)",
    destructive: true,
    confirmTitle: "Desativar modelos :free permanentemente?",
    confirmDescription: "Desativação manual permanente: os modelos gratuitos (:free) ficarão ocultos até você reativá-los manualmente.",
  },
  { id: "test_visible", label: "Testar visíveis", destructive: false },
  { id: "qualify_visible", label: "Qualificar visíveis", destructive: false },
  { id: "protect_vips", label: "Proteger VIPs", destructive: false },
  {
    id: "disable_unavailable",
    label: "Quarentenar modelos com erro",
    destructive: true,
    confirmTitle: "Colocar modelos com erro em quarentena temporária?",
    confirmDescription: "Modelos com falha nos testes recentes entram em quarentena com prazo no roteador local (sem desativação permanente) e são reavaliados automaticamente a cada 5 minutos.",
  },
  { id: "refresh_catalog", label: "Atualizar catálogo", destructive: false },
]);

export const MODELS_SORT_OPTIONS: readonly { value: ModelsSortOption; label: string }[] = Object.freeze([
  { value: "most_used_30d", label: "Mais usado (30 d)" },
  { value: "name", label: "Nome" },
  { value: "cost", label: "Custo" },
  { value: "latency", label: "Latência" },
  { value: "score", label: "Nota" },
]);

export function formatModelUsageSubtext(agentCount: number): string {
  const safe = Number.isFinite(agentCount) ? Math.max(0, Math.floor(agentCount)) : 0;
  if (safe === 0) return "Ainda não usado";
  if (safe === 1) return "Usado por 1 agente";
  return `Usado por ${safe} agentes`;
}

export function formatModelSpend30dPtBr(usd: number | null | undefined): string {
  if (typeof usd !== "number" || !Number.isFinite(usd) || usd <= 0) return "—";
  return formatUsdPtBr(usd);
}

export function formatModelCostPerMillionPtBr(usd: number | null | undefined): string {
  if (typeof usd !== "number" || !Number.isFinite(usd) || usd < 0) return "—";
  if (usd === 0) return "Grátis";
  return `${formatUsdPtBr(usd)}/M`;
}

export function formatModelLatencyP50PtBr(ms: number | null | undefined): string {
  if (typeof ms !== "number" || !Number.isFinite(ms) || ms <= 0) return "—";
  if (ms < 1000) return `${Math.round(ms)} ms`;
  return `${(ms / 1000).toLocaleString("pt-BR", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  })} s`;
}

export function formatHiddenDisabledNotice(disabledCount: number, showDisabled: boolean): {
  text: string;
  actionLabel: string;
} {
  const n = Math.max(0, Math.floor(disabledCount));
  if (showDisabled) {
    return {
      text:
        n === 1
          ? "1 modelo desativado exibido ao final da lista."
          : `${n} modelos desativados exibidos ao final da lista.`,
      actionLabel: "Ocultar desativados",
    };
  }
  return {
    text:
      n === 1
        ? "1 modelo desativado está oculto."
        : `${n} modelos desativados estão ocultos.`,
    actionLabel: "Mostrar desativados",
  };
}

export function countAgentsByModelFromSnapshot(ctx: any): Record<string, number> {
  const counts: Record<string, number> = {};
  try {
    const snap = ctx?.agents?.snapshot?.() || {};
    const seenKeys = new Set<string>();
    for (const pool of [snap.agents, snap.running]) {
      if (!Array.isArray(pool)) continue;
      for (const raw of pool) {
        const key = String(raw?.key || "");
        if (!key || seenKeys.has(key)) continue;
        seenKeys.add(key);
        const cfg = raw?.config && typeof raw.config === "object" ? raw.config : {};
        const model = String(cfg?.model || "").trim();
        if (!model) continue;
        counts[model] = (counts[model] ?? 0) + 1;
      }
    }
  } catch {}
  return counts;
}

export function resolveModelCostPerMillionUsd(
  item: ModelCatalogItem,
  cachedUsage?: any,
  catalogSnapshot?: ModelCatalogSnapshot | null,
  groupId?: string
): number | null {
  const mid = String(item?.id || "").trim().toLowerCase();
  if (mid.includes(":free") || mid.endsWith("-free") || mid.endsWith("/free")) {
    return 0;
  }

  if (catalogSnapshot) {
    const p = priceOf(item.id, groupId || item.primaryGroup, catalogSnapshot);
    if (p) {
      if (p.source === "none" || p.input_per_mtok === null) {
        return null;
      }
      return p.output_per_mtok !== null
        ? p.input_per_mtok * 0.7 + p.output_per_mtok * 0.3
        : p.input_per_mtok;
    }
  }

  const direct = [item.costPerMillion, item.price_per_m, item.pricing?.per_million];
  for (const val of direct) {
    const n = typeof val === "string" ? Number(val) : val;
    if (typeof n === "number" && Number.isFinite(n) && n >= 0) {
      return n;
    }
  }

  // Formato OpenRouter/API por token (prompt/completion em USD/token -> multiplicar por 1M)
  if (item.pricing && (item.pricing.prompt !== undefined || item.pricing.completion !== undefined)) {
    const p = Number(item.pricing.prompt ?? 0);
    const c = Number(item.pricing.completion ?? 0);
    if (Number.isFinite(p) && Number.isFinite(c) && p >= 0 && c >= 0) {
      if (p === 0 && c === 0) return 0;
      const blended = c > 0 ? p * 0.7 + c * 0.3 : p;
      // Valores < 0.01 são por token; valores >= 0.01 já estão em USD/1M
      return blended < 0.01 ? blended * 1_000_000 : blended;
    }
  }

  // Custo efetivo observado em telemetria de uso (actual_cost / total_tokens * 1M)
  if (cachedUsage && typeof cachedUsage === "object") {
    const directUsageCost = Number(cachedUsage.costPerMillion ?? cachedUsage.cost_per_m);
    if (Number.isFinite(directUsageCost) && directUsageCost >= 0) return directUsageCost;
    const cost = Number(cachedUsage.actual_cost ?? cachedUsage.cost);
    const tokens = Number(cachedUsage.total_tokens ?? cachedUsage.tokens);
    if (Number.isFinite(cost) && Number.isFinite(tokens) && tokens > 0 && cost >= 0) {
      return (cost / tokens) * 1_000_000;
    }
  }

  return null;
}

export function classifyModelCostBucket(costPerMillionUsd: number | null): ModelCostBucket {
  if (costPerMillionUsd === null || !Number.isFinite(costPerMillionUsd)) return "unknown";
  if (costPerMillionUsd <= 0) return "free";
  if (costPerMillionUsd <= 1) return "up_to_1";
  if (costPerMillionUsd <= 5) return "up_to_5";
  return "above_5";
}

export function resolveModelQualityInfo(
  qualRes?: ModelQualificationState,
  benchEntry?: QualityProbeResult
): { bucket: ModelQualityBucket; score: number | null } {
  const score =
    typeof qualRes?.score === "number" && Number.isFinite(qualRes.score)
      ? qualRes.score
      : typeof benchEntry?.qualityScore === "number" && Number.isFinite(benchEntry.qualityScore)
      ? benchEntry.qualityScore
      : null;

  if (qualRes?.status === "approved" || benchEntry?.toolCallOk === true) {
    return { bucket: "approved", score };
  }
  if (
    qualRes?.status === "rejected" ||
    benchEntry?.toolCallOk === false ||
    (benchEntry && benchEntry.online === false)
  ) {
    return { bucket: "rejected", score };
  }
  return { bucket: "unmeasured", score };
}

export function resolveModelRowStatus(params: {
  isDisabled: boolean;
  testRes?: ModelTestState;
  qualRes?: ModelQualificationState;
  monitor?: ModelMonitorMetric;
  qualityBench?: QualityProbeResult;
  quarantine?: QuarantineEntry;
}): ModelRowStatusInfo {
  if (params.isDisabled) {
    return { state: "disabled", label: "Desativado", tone: "disabled" };
  }
  if (params.testRes?.status === "testing" || params.qualRes?.status === "testing") {
    return { state: "testing", label: "Testando...", tone: "info" };
  }
  if (params.testRes?.status === "error") {
    return {
      state: "error",
      label: "Falha no teste",
      tone: "danger",
      detail: params.testRes.errorMsg || "Falha no teste de conectividade",
    };
  }
  if (params.qualRes?.status === "rejected") {
    return {
      state: "error",
      label: "Falha no teste",
      tone: "danger",
      detail: params.qualRes.error || "Reprovado na qualificação de Tier",
    };
  }

  const monitorHealth = String(params.monitor?.health || "").trim().toLowerCase();
  const monitorErrRate = typeof params.monitor?.errorRate === "number" ? params.monitor.errorRate : 0;
  const quarantineExp = params.quarantine?.expiresAt ? Date.parse(params.quarantine.expiresAt) : NaN;
  const isQuarantined = Boolean(
    params.quarantine && (!Number.isFinite(quarantineExp) || quarantineExp > Date.now())
  );
  const benchDegraded = Boolean(
    params.qualityBench && (!params.qualityBench.online || params.qualityBench.toolCallOk === false)
  );

  if (
    isQuarantined ||
    monitorHealth === "degraded" ||
    monitorHealth === "warning" ||
    monitorHealth === "critical" ||
    monitorErrRate >= 0.05 ||
    benchDegraded
  ) {
    const detail = isQuarantined
      ? params.quarantine?.reason || "Modelo em quarentena temporária"
      : monitorErrRate >= 0.05
      ? `Taxa de erro de ${Math.round(monitorErrRate * 100)}% nas últimas 24 h`
      : benchDegraded
      ? params.qualityBench?.errorMsg || "Instabilidade detectada no benchmark"
      : "Canal degradado nas últimas 24 h";
    return { state: "unstable", label: "Instável", tone: "warn", detail };
  }

  return { state: "active", label: "Ativo", tone: "ok" };
}

export function resolveShortGroupLabel(
  groupId: string,
  activeGroupsMap: Record<string, AccountGroup>
): string {
  const grp = activeGroupsMap[groupId];
  const raw = String(grp?.groupName || grp?.platformLabel || groupId.replace(/^nexusmind_/, "") || "Geral").trim();
  const stripped = raw
    .replace(/^saldo\s+/i, "")
    .replace(/[-\s]+saldo$/i, "")
    .trim();
  return stripped || grp?.platformLabel || raw || "Geral";
}

export interface PrepareModelsListInput {
  models: readonly ModelCatalogItem[];
  disabledModels: readonly string[];
  activeGroups: readonly AccountGroup[];
  activeGroupsMap: Record<string, AccountGroup>;
  getModelGroups: (m: any, groupsMap?: Record<string, any>) => string[];
  selectedGroup: string;
  searchQuery: string;
  showDisabled: boolean;
  // Facetas v5 (T171) — todas opcionais para manter 100% compatibilidade com T162/T167
  selectedProviders?: readonly BrandKey[];
  stateFilter?: ModelsStateFilter;
  designationFilter?: ModelsDesignationFilter;
  qualityFilter?: ModelsQualityFilter;
  costFilter?: ModelsCostFilter;
  sortBy?: ModelsSortOption;
  spendByModel?: Record<string, number>;
  monitorByModel?: Record<string, ModelMonitorMetric>;
  agentCountsByModel?: Record<string, number>;
  usageByModelCache?: Record<string, any>;
  modelTests?: Record<string, ModelTestState>;
  modelQualifications?: Record<string, ModelQualificationState>;
  qualityBench?: Record<string, QualityProbeResult>;
  quarantines?: Record<string, QuarantineEntry>;
  vipPolicy?: VipPolicyConfig;
  catalogSnapshot?: ModelCatalogSnapshot | null;
}

function comparePreparedRows(a: PreparedModelRow, b: PreparedModelRow, sortBy: ModelsSortOption): number {
  switch (sortBy) {
    case "name":
      return a.id.localeCompare(b.id);
    case "cost": {
      const ca = a.costPerMillionUsd === null ? Number.POSITIVE_INFINITY : a.costPerMillionUsd;
      const cb = b.costPerMillionUsd === null ? Number.POSITIVE_INFINITY : b.costPerMillionUsd;
      if (ca !== cb) return ca - cb;
      return a.id.localeCompare(b.id);
    }
    case "latency": {
      const la = a.latencyP50Ms === null ? Number.POSITIVE_INFINITY : a.latencyP50Ms;
      const lb = b.latencyP50Ms === null ? Number.POSITIVE_INFINITY : b.latencyP50Ms;
      if (la !== lb) return la - lb;
      return a.id.localeCompare(b.id);
    }
    case "score": {
      const sa = a.qualityScore === null ? Number.NEGATIVE_INFINITY : a.qualityScore;
      const sb = b.qualityScore === null ? Number.NEGATIVE_INFINITY : b.qualityScore;
      if (sb !== sa) return sb - sa;
      return a.id.localeCompare(b.id);
    }
    case "most_used_30d":
    default: {
      const sa = a.spend30dUsd ?? 0;
      const sb = b.spend30dUsd ?? 0;
      if (sb !== sa) return sb - sa;
      if (b.agentCount !== a.agentCount) return b.agentCount - a.agentCount;
      return a.id.localeCompare(b.id);
    }
  }
}

export function countActiveCatalogModels(
  models: readonly ModelCatalogItem[],
  disabledModels: readonly string[],
  catalogSnapshot?: ModelCatalogSnapshot | null
): number {
  const disabledSet = new Set(disabledModels || []);
  const catGroups = catalogSnapshot ? groupsWithModels(catalogSnapshot) : [];
  const uniqueIds = new Set<string>();
  if (catGroups.length > 0 && catalogSnapshot) {
    for (const g of catGroups) {
      for (const cm of modelsByGroup(g.provider_id, catalogSnapshot)) {
        const mid = String(cm?.id || "").trim();
        if (mid) uniqueIds.add(mid);
      }
    }
  } else {
    for (const item of models || []) {
      const mid = String(item?.id || "").trim();
      if (mid) uniqueIds.add(mid);
    }
  }
  let active = 0;
  for (const mid of uniqueIds) {
    if (!disabledSet.has(mid)) active += 1;
  }
  return active;
}

export function prepareModelsList(input: PrepareModelsListInput): PreparedModelsResult {
  const disabledSet = new Set(input.disabledModels || []);
  const spendMap = input.spendByModel || {};
  const monitorMap = input.monitorByModel || {};
  const agentCounts = input.agentCountsByModel || {};
  const usageCache = input.usageByModelCache || {};
  const tests = input.modelTests || {};
  const quals = input.modelQualifications || {};
  const bench = input.qualityBench || {};
  const quarantines = input.quarantines || {};
  const q = String(input.searchQuery || "").trim().toLowerCase();

  const selectedProviders = Array.isArray(input.selectedProviders) ? input.selectedProviders : [];
  const providerSet = new Set<BrandKey>(selectedProviders);
  const stateFilter: ModelsStateFilter =
    input.stateFilter ?? (input.showDisabled ? "all" : "active");
  const designationFilter: ModelsDesignationFilter = input.designationFilter ?? "all";
  const qualityFilter: ModelsQualityFilter = input.qualityFilter ?? "all";
  const costFilter: ModelsCostFilter = input.costFilter ?? "all";
  const sortBy: ModelsSortOption = input.sortBy ?? "most_used_30d";

  // Quando o catálogo dinâmico vivo (T181/T189) está presente, deriva grupos e modelos dele.
  const catGroups = input.catalogSnapshot ? groupsWithModels(input.catalogSnapshot) : [];
  const hasLiveCatalog = catGroups.length > 0;
  const effectiveActiveGroups: readonly AccountGroup[] = hasLiveCatalog
    ? catalogGroupsToAccountGroups(catGroups)
    : input.activeGroups;
  const effectiveActiveGroupsMap: Record<string, AccountGroup> = hasLiveCatalog
    ? Object.fromEntries(effectiveActiveGroups.map((g) => [g.id, g]))
    : input.activeGroupsMap;
  let effectiveModels: readonly ModelCatalogItem[] = input.models || [];
  if (hasLiveCatalog && input.catalogSnapshot) {
    const byId = new Map<string, ModelCatalogItem>();
    for (const g of catGroups) {
      for (const cm of modelsByGroup(g.provider_id, input.catalogSnapshot)) {
        const existing = byId.get(cm.id);
        if (existing) {
          const grps = Array.isArray(existing.groups) ? [...existing.groups] : [];
          if (!grps.includes(g.provider_id)) grps.push(g.provider_id);
          existing.groups = grps;
        } else {
          byId.set(cm.id, {
            id: cm.id,
            name: cm.name,
            primaryGroup: g.provider_id,
            groups: [g.provider_id],
          });
        }
      }
    }
    effectiveModels = Array.from(byId.values());
  }

  // 1. Constrói todos os registros enriquecidos uma única vez (O(N))
  const allRows: PreparedModelRow[] = [];
  const providerTotals: Record<string, number> = {};

  for (const item of effectiveModels) {
    const mid = String(item?.id || "").trim();
    if (!mid) continue;

    const grps =
      hasLiveCatalog && Array.isArray(item.groups) && item.groups.length > 0
        ? item.groups
        : input.getModelGroups(item, effectiveActiveGroupsMap);
    const isDisabled = disabledSet.has(mid);
    const primaryGroupId =
      (input.selectedGroup !== "all" && grps.includes(input.selectedGroup) ? input.selectedGroup : null) ||
      (item.primaryGroup && effectiveActiveGroupsMap[item.primaryGroup] ? item.primaryGroup : null) ||
      grps[0] ||
      "nexusmind_openai";
    const groupLabel = resolveShortGroupLabel(primaryGroupId, effectiveActiveGroupsMap);
    const primaryGroupObj = effectiveActiveGroupsMap[primaryGroupId];

    const brand = resolveBrandFromModelOrPlatform({
      model: mid,
      platform: primaryGroupObj?.platformKey,
      groupId: primaryGroupId,
      groupLabel,
    });
    providerTotals[brand] = (providerTotals[brand] ?? 0) + 1;

    const agentCount = Number(agentCounts[mid] ?? 0);
    const cachedUsage = usageCache[mid];
    const rawSpend =
      typeof spendMap[mid] === "number"
        ? spendMap[mid]
        : typeof cachedUsage?.actual_cost === "number"
        ? cachedUsage.actual_cost
        : typeof cachedUsage?.cost === "number"
        ? cachedUsage.cost
        : null;
    const spend30dUsd = typeof rawSpend === "number" && Number.isFinite(rawSpend) && rawSpend > 0 ? rawSpend : null;

    const costPerMillionUsd = resolveModelCostPerMillionUsd(
      item,
      cachedUsage,
      input.catalogSnapshot,
      primaryGroupId
    );
    const costBucket = classifyModelCostBucket(costPerMillionUsd);

    const testRes = tests[mid];
    const qualRes = quals[mid];
    const monitor = monitorMap[mid];
    const benchEntry = bench[mid];

    const rawLatency =
      typeof monitor?.p50Ms === "number" && monitor.p50Ms > 0
        ? monitor.p50Ms
        : typeof testRes?.latency === "number" && testRes.latency > 0
        ? testRes.latency
        : typeof benchEntry?.latencyMs === "number" && benchEntry.latencyMs > 0
        ? benchEntry.latencyMs
        : typeof cachedUsage?.avgLatencyMs === "number" && cachedUsage.avgLatencyMs > 0
        ? cachedUsage.avgLatencyMs
        : null;

    const qualityInfo = resolveModelQualityInfo(qualRes, benchEntry);

    const status = resolveModelRowStatus({
      isDisabled,
      testRes,
      qualRes,
      monitor,
      qualityBench: benchEntry,
      quarantine: quarantines[mid],
    });

    const accessMode: ModelAccessMode = input.vipPolicy
      ? getModelAccessMode(mid, primaryGroupId, input.vipPolicy, input.disabledModels as string[])
      : isDisabled
      ? "blocked"
      : "auto";

    allRows.push({
      id: mid,
      item,
      brand,
      isDisabled,
      groupId: primaryGroupId,
      groups: grps,
      groupLabel,
      agentCount,
      usageSubtext: formatModelUsageSubtext(agentCount),
      spend30dUsd,
      costPerMillionUsd,
      costBucket,
      latencyP50Ms: rawLatency,
      qualityBucket: qualityInfo.bucket,
      qualityScore: qualityInfo.score,
      status,
      accessMode,
      testRes,
      qualRes,
    });
  }

  // 2. Predicados individuais por faceta (combinados com AND; contagens cross-faceted)
  const matchesSearch = (r: PreparedModelRow) =>
    !q ||
    r.id.toLowerCase().includes(q) ||
    r.groupLabel.toLowerCase().includes(q) ||
    (BRAND_DISPLAY_NAMES[r.brand] || "").toLowerCase().includes(q);
  const matchesProvider = (r: PreparedModelRow) =>
    providerSet.size === 0 || providerSet.has(r.brand);
  const matchesGroup = (r: PreparedModelRow) =>
    input.selectedGroup === "all" || r.groups.includes(input.selectedGroup);
  const matchesState = (r: PreparedModelRow) =>
    stateFilter === "all" || (stateFilter === "active" ? !r.isDisabled : r.isDisabled);
  const matchesDesignation = (r: PreparedModelRow) =>
    designationFilter === "all" || r.accessMode === designationFilter;
  const matchesQuality = (r: PreparedModelRow) =>
    qualityFilter === "all" || r.qualityBucket === qualityFilter;
  const matchesCost = (r: PreparedModelRow) =>
    costFilter === "all" || r.costBucket === costFilter;

  const facetCounts: ModelsFacetCounts = {
    providers: {},
    groups: { all: 0 },
    state: { active: 0, disabled: 0, all: 0 },
    designation: { all: 0, auto: 0, vip: 0, blocked: 0 },
    quality: { all: 0, approved: 0, rejected: 0, unmeasured: 0 },
    cost: { all: 0, free: 0, up_to_1: 0, up_to_5: 0, above_5: 0 },
  };
  for (const g of effectiveActiveGroups) {
    facetCounts.groups[g.id] = 0;
  }

  const activeRows: PreparedModelRow[] = [];
  const disabledRows: PreparedModelRow[] = [];

  for (const r of allRows) {
    const mSearch = matchesSearch(r);
    const mProv = matchesProvider(r);
    const mGroup = matchesGroup(r);
    const mState = matchesState(r);
    const mDesig = matchesDesignation(r);
    const mQual = matchesQuality(r);
    const mCost = matchesCost(r);

    // Cross-faceted counts: exclui apenas a própria faceta
    if (mSearch && mGroup && mState && mDesig && mQual && mCost) {
      facetCounts.providers[r.brand] = (facetCounts.providers[r.brand] ?? 0) + 1;
    }
    if (mSearch && mProv && mState && mDesig && mQual && mCost) {
      facetCounts.groups.all += 1;
      for (const gid of r.groups) {
        facetCounts.groups[gid] = (facetCounts.groups[gid] ?? 0) + 1;
      }
    }
    if (mSearch && mProv && mGroup && mDesig && mQual && mCost) {
      facetCounts.state.all += 1;
      if (r.isDisabled) facetCounts.state.disabled += 1;
      else facetCounts.state.active += 1;
    }
    if (mSearch && mProv && mGroup && mState && mQual && mCost) {
      facetCounts.designation.all += 1;
      facetCounts.designation[r.accessMode] += 1;
    }
    if (mSearch && mProv && mGroup && mState && mDesig && mCost) {
      facetCounts.quality.all += 1;
      facetCounts.quality[r.qualityBucket] += 1;
    }
    if (mSearch && mProv && mGroup && mState && mDesig && mQual) {
      facetCounts.cost.all += 1;
      if (r.costBucket !== "unknown") {
        facetCounts.cost[r.costBucket] += 1;
      }
    }

    // Escopo sem o filtro de Estado (para saber quantos desativados estão ocultos no rodapé)
    if (mSearch && mProv && mGroup && mDesig && mQual && mCost) {
      if (r.isDisabled) {
        disabledRows.push(r);
      } else {
        activeRows.push(r);
      }
    }
  }

  activeRows.sort((a, b) => comparePreparedRows(a, b, sortBy));
  disabledRows.sort((a, b) =>
    sortBy === "most_used_30d" ? a.id.localeCompare(b.id) : comparePreparedRows(a, b, sortBy)
  );

  let visibleRows: PreparedModelRow[];
  if (stateFilter === "disabled") {
    visibleRows = [...disabledRows];
  } else if (stateFilter === "all") {
    visibleRows = [...activeRows, ...disabledRows];
  } else {
    visibleRows = [...activeRows];
  }

  // Provedores disponíveis ordenados por contagem no catálogo desc -> nome asc
  const availableProviders = (Object.keys(providerTotals) as BrandKey[]).sort((a, b) => {
    const ca = facetCounts.providers[a] ?? 0;
    const cb = facetCounts.providers[b] ?? 0;
    if (cb !== ca) return cb - ca;
    const ta = providerTotals[a] ?? 0;
    const tb = providerTotals[b] ?? 0;
    if (tb !== ta) return tb - ta;
    return (BRAND_DISPLAY_NAMES[a] || a).localeCompare(BRAND_DISPLAY_NAMES[b] || b);
  });

  return {
    visibleRows,
    activeRows,
    disabledRows,
    activeCount: activeRows.length,
    disabledCount: disabledRows.length,
    totalInScope: activeRows.length + disabledRows.length,
    totalCatalogCount: allRows.length,
    groupCounts: facetCounts.groups,
    facetCounts,
    availableProviders,
  };
}

function getLast30DaysRange(now: Date = new Date()): { start_date: string; end_date: string } {
  const end = new Date(now.getTime());
  const start = new Date(now.getTime());
  start.setDate(start.getDate() - 29);
  const fmt = (d: Date) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  return { start_date: fmt(start), end_date: fmt(end) };
}

export const MODELS_TAB_CSS = `
[data-nexusmind-root="true"] .nm-models-wrap {
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-width: 0;
}

[data-nexusmind-root="true"] .nm-models-seg-scroll {
  max-width: 100%;
  overflow-x: auto;
  scrollbar-width: none;
  flex-shrink: 1;
  min-width: 0;
}

[data-nexusmind-root="true"] .nm-models-seg-scroll::-webkit-scrollbar {
  display: none;
}

[data-nexusmind-root="true"] .nm-models-seg {
  display: inline-flex;
  align-items: center;
  flex-wrap: nowrap;
  background: var(--nm-inset);
  border-radius: 10px;
  padding: 3px;
  gap: 2px;
  max-width: 100%;
  overflow-x: auto;
  white-space: nowrap;
  scrollbar-width: none;
}

[data-nexusmind-root="true"] .nm-models-seg::-webkit-scrollbar {
  display: none;
}

[data-nexusmind-root="true"] .nm-models-seg-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  border: 0;
  background: transparent;
  padding: 5px 10px;
  border-radius: 8px;
  color: var(--nm-fg-secondary);
  cursor: pointer;
  font-size: 13px;
  font-weight: 500;
  white-space: nowrap;
  flex-shrink: 0;
  transition: background 0.12s ease, color 0.12s ease;
}

[data-nexusmind-root="true"] .nm-models-seg-count {
  font-size: 11.5px;
  font-weight: 400;
  color: var(--nm-muted);
  font-variant-numeric: tabular-nums;
}

[data-nexusmind-root="true"] .nm-models-seg-btn[aria-pressed="true"] .nm-models-seg-count {
  color: var(--nm-fg-secondary);
}

[data-nexusmind-root="true"] .nm-models-seg-btn:hover:not(:disabled) {
  color: var(--nm-fg);
}

[data-nexusmind-root="true"] .nm-models-seg-btn[aria-pressed="true"] {
  background: var(--nm-card);
  color: var(--nm-fg);
  font-weight: 600;
  box-shadow: 0 0 0 1px var(--nm-border);
}

[data-nexusmind-root="true"] .nm-models-seg-btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

[data-nexusmind-root="true"] .nm-models-actions-anchor {
  position: relative;
  display: inline-flex;
  align-items: center;
  flex-shrink: 0;
}

[data-nexusmind-root="true"] .nm-models-menu-trigger {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  border: 1px solid var(--nm-border);
  background: var(--nm-card);
  color: var(--nm-fg);
  border-radius: 10px;
  padding: 7px 12px;
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  white-space: nowrap;
  transition: background 0.12s ease, border-color 0.12s ease;
}

[data-nexusmind-root="true"] .nm-models-menu-trigger:hover {
  background: var(--nm-surface);
  border-color: var(--nm-border-strong);
}

[data-nexusmind-root="true"] .nm-models-popover {
  position: absolute;
  top: calc(100% + 6px);
  right: 0;
  z-index: 30;
  min-width: 220px;
  padding: 6px;
  border-radius: 12px;
  background: var(--nm-card);
  border: 1px solid var(--nm-border-strong);
  box-shadow: 0 10px 28px color-mix(in srgb, CanvasText 18%, transparent);
  display: flex;
  flex-direction: column;
  gap: 2px;
}

[data-nexusmind-root="true"] .nm-models-menu-item {
  width: 100%;
  border: 0;
  background: transparent;
  color: var(--nm-fg);
  text-align: left;
  padding: 7px 10px;
  border-radius: 8px;
  font-size: 13px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

[data-nexusmind-root="true"] .nm-models-menu-item:hover:not(:disabled) {
  background: var(--nm-surface);
}

[data-nexusmind-root="true"] .nm-models-menu-item[data-destructive="true"] {
  color: var(--nm-danger);
}

[data-nexusmind-root="true"] .nm-models-menu-item:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

[data-nexusmind-root="true"] .nm-models-menu-sep {
  height: 1px;
  background: var(--nm-border);
  margin: 4px 4px;
}

[data-nexusmind-root="true"] .nm-models-confirm {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 10px;
  padding: 12px 16px;
  border-radius: 12px;
  background: var(--nm-danger-soft);
  border: 1px solid var(--nm-danger-border);
  color: var(--nm-fg);
  font-size: 13px;
}

[data-nexusmind-root="true"] .nm-models-confirm-text {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

[data-nexusmind-root="true"] .nm-models-confirm-title {
  font-weight: 600;
  color: var(--nm-danger);
}

[data-nexusmind-root="true"] .nm-models-confirm-desc {
  font-size: 12.5px;
  color: var(--nm-fg-secondary);
}

[data-nexusmind-root="true"] .nm-models-confirm-btns {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}

[data-nexusmind-root="true"] .nm-models-panel {
  background: var(--nm-card);
  border: 1px solid var(--nm-border);
  border-radius: 16px;
  overflow: visible;
  min-width: 0;
}

[data-nexusmind-root="true"] .nm-models-row {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 6.5rem 6.2rem 5rem 6.8rem 12.5rem;
  gap: 10px;
  align-items: center;
  padding: 10px 14px;
  border-top: 1px solid var(--nm-border);
  font-size: 13.5px;
  font-variant-numeric: tabular-nums;
  min-width: 0;
}

[data-nexusmind-root="true"] .nm-models-row.is-head {
  font-size: 12px;
  color: var(--nm-muted);
  border-top: 0;
  padding-top: 12px;
  padding-bottom: 10px;
}

[data-nexusmind-root="true"] .nm-models-head-actions {
  text-align: right;
}

[data-nexusmind-root="true"] .nm-models-row.is-disabled {
  opacity: 0.62;
}

[data-nexusmind-root="true"] .nm-models-name-wrap {
  min-width: 0;
  display: flex;
  align-items: center;
  gap: 10px;
}

[data-nexusmind-root="true"] .nm-models-name-col {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

[data-nexusmind-root="true"] .nm-models-name-line {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
}

[data-nexusmind-root="true"] .nm-models-name {
  font-weight: 550;
  color: var(--nm-fg);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

[data-nexusmind-root="true"] .nm-models-row.is-disabled .nm-models-name {
  color: var(--nm-fg-secondary);
  text-decoration: none;
}

[data-nexusmind-root="true"] .nm-models-sub {
  font-size: 12px;
  color: var(--nm-muted);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

[data-nexusmind-root="true"] .nm-models-cell-muted {
  color: var(--nm-fg-secondary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

[data-nexusmind-root="true"] .nm-models-status {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 12.5px;
  color: var(--nm-fg);
  white-space: nowrap;
}

[data-nexusmind-root="true"] .nm-models-row.is-disabled .nm-models-status {
  color: var(--nm-muted);
}

[data-nexusmind-root="true"] .nm-models-row-actions {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 6px;
  flex-shrink: 0;
}

[data-nexusmind-root="true"] .nm-models-row-confirm {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 3px 6px;
  border-radius: 8px;
  background: var(--nm-danger-soft);
  border: 1px solid var(--nm-danger-border);
  font-size: 12px;
  color: var(--nm-fg);
}

[data-nexusmind-root="true"] .nm-models-footer {
  padding: 12px 16px;
  border-top: 1px solid var(--nm-border);
  font-size: 13px;
  color: var(--nm-fg-secondary);
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}

[data-nexusmind-root="true"] .nm-models-linkbtn {
  border: 0;
  background: none;
  color: var(--nm-primary-text);
  cursor: pointer;
  padding: 0;
  font-size: 13px;
  font-weight: 600;
}

[data-nexusmind-root="true"] .nm-models-linkbtn:hover {
  text-decoration: underline;
}

[data-nexusmind-root="true"] .nm-models-empty {
  padding: 28px 18px;
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  color: var(--nm-fg-secondary);
  font-size: 13.5px;
}

[data-nexusmind-root="true"] .nm-models-empty-title {
  font-weight: 600;
  color: var(--nm-fg);
}

[data-nexusmind-root="true"] .nm-models-source-note {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
  font-size: 12px;
  color: var(--nm-muted);
}

[data-nexusmind-root="true"] .nm-models-skel-row {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 6.5rem 6.2rem 5rem 6.8rem 12.5rem;
  gap: 10px;
  align-items: center;
  padding: 13px 14px;
  border-top: 1px solid var(--nm-border);
}

[data-nexusmind-root="true"] .nm-models-mobile-meta {
  display: none;
}

@media (max-width: 760px) {
  [data-nexusmind-root="true"] .nm-models-row.is-head {
    display: none;
  }
  [data-nexusmind-root="true"] .nm-models-row {
    grid-template-columns: minmax(0, 1fr) auto;
    row-gap: 6px;
    padding: 12px 14px;
  }
  [data-nexusmind-root="true"] .nm-models-col-group,
  [data-nexusmind-root="true"] .nm-models-col-spend,
  [data-nexusmind-root="true"] .nm-models-col-latency,
  [data-nexusmind-root="true"] .nm-models-col-status {
    display: none;
  }
  [data-nexusmind-root="true"] .nm-models-mobile-meta {
    grid-column: 1 / -1;
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 8px 12px;
    font-size: 12.5px;
    color: var(--nm-fg-secondary);
  }
  [data-nexusmind-root="true"] .nm-models-skel-row {
    grid-template-columns: 1fr 4.5rem;
  }
  [data-nexusmind-root="true"] .nm-models-skel-row > :nth-child(n+3) {
    display: none;
  }
}
` + FILTER_BAR_CSS + ICON_ACTION_CSS;

export interface ModelsTabProps {
  models: ModelCatalogItem[];
  disabledModels: string[];
  activeGroups: AccountGroup[];
  activeGroupsMap: Record<string, AccountGroup>;
  isOfflineGroups?: boolean;
  getModelGroups: (m: any, groupsMap?: Record<string, any>) => string[];
  modelTests: Record<string, ModelTestState>;
  modelQualifications: Record<string, ModelQualificationState>;
  qualityBench: Record<string, QualityProbeResult>;
  quarantines: Record<string, QuarantineEntry>;
  vipPolicy: VipPolicyConfig;
  usageByModelCache?: Record<string, any>;
  loadingCatalog?: boolean;
  token?: string;
  loadToken?: () => Promise<string | null>;
  hostUI?: HostUIRegistry | null;
  // Underlying handlers (mesmas funções de antes — preservadas 1:1)
  onToggleModel: (modelId: string) => void;
  onTestSingleModel: (modelId: string) => void | Promise<void>;
  onQualifySingleModel: (modelId: string) => void | Promise<void>;
  onSetModelAccessMode: (modelId: string, mode: ModelAccessMode) => void;
  onEnableFilteredBulk: (modelIds?: string[]) => void;
  onDisableFilteredBulk: (modelIds?: string[]) => void;
  onDisableFreeBulk: () => void;
  onBatchTestVisible: (modelIds?: string[]) => void | Promise<void>;
  onBatchQualifyVisible: (modelIds?: string[]) => void | Promise<void>;
  onQuickProtectVips: () => void;
  onBatchDisableUnavailable: () => void | Promise<void>;
  routerQuarantines?: Record<string, RouterQuarantineInfo>;
  onReleaseRouterQuarantine?: (modelId: string) => void | Promise<void>;
  onPullModels?: () => void | Promise<void>;
  // Catálogo dinâmico vivo (T181/T189/T204)
  catalogSnapshot?: ModelCatalogSnapshot | null;
  isConnected?: boolean;
  onCreateGroupKey?: (group: CatalogGroupEntry) => void | Promise<void>;
  creatingKeyGroup?: string | null;
  onSaveGroupLocalSecret?: (providerId: string, secret: string) => void | Promise<void>;
  savingLocalSecretGroup?: string | null;
  // Opcionais para testes/vitrine determinísticos (nunca preenchidos com números fixos em produção)
  initialSpendByModel?: Record<string, number>;
  initialMonitorByModel?: Record<string, ModelMonitorMetric>;
  initialAgentCountsByModel?: Record<string, number>;
  initialShowDisabled?: boolean;
  initialBulkMenuOpen?: boolean;
  initialOpenRowMenuId?: string | null;
  initialPendingConfirmAction?: BulkActionId | null;
  initialFiltersOpen?: boolean;
  persistFilters?: boolean;
  storageKey?: string;
}

interface ModelRowProps {
  row: PreparedModelRow;
  confirmAction: "toggle" | "block" | null;
  hostIcons: HostBrandIconsRegistry | null;
  hostUI?: HostUIRegistry | null;
  onTest: (modelId: string) => void;
  onQualify: (modelId: string) => void;
  onSetAccessMode: (modelId: string, mode: ModelAccessMode) => void;
  onRequestConfirm: (modelId: string, action: "toggle" | "block") => void;
  onCancelConfirm: () => void;
  onAcceptConfirm: (modelId: string, action: "toggle" | "block") => void;
  onToggleEnable: (modelId: string) => void;
}

function areModelRowPropsEqual(prev: ModelRowProps, next: ModelRowProps): boolean {
  if (prev.confirmAction !== next.confirmAction) return false;
  if (prev.hostUI !== next.hostUI || prev.hostIcons !== next.hostIcons) return false;
  const a = prev.row;
  const b = next.row;
  return (
    a.id === b.id &&
    a.brand === b.brand &&
    a.isDisabled === b.isDisabled &&
    a.groupLabel === b.groupLabel &&
    a.agentCount === b.agentCount &&
    a.spend30dUsd === b.spend30dUsd &&
    a.costPerMillionUsd === b.costPerMillionUsd &&
    a.latencyP50Ms === b.latencyP50Ms &&
    a.status.state === b.status.state &&
    a.status.label === b.status.label &&
    a.status.tone === b.status.tone &&
    a.status.detail === b.status.detail &&
    a.accessMode === b.accessMode &&
    a.testRes === b.testRes &&
    a.qualRes === b.qualRes
  );
}

export function createModelsTabComponent(ctx: any) {
  const React = ctx.react;
  const h = React.createElement;

  function ModelRowImpl(p: ModelRowProps) {
    const { row, confirmAction, hostIcons, hostUI } = p;
    const spendLabel = formatModelSpend30dPtBr(row.spend30dUsd);
    const latencyLabel = formatModelLatencyP50PtBr(row.latencyP50Ms);
    const ledTone =
      row.status.tone === "ok"
        ? "ok"
        : row.status.tone === "warn"
        ? "warn"
        : row.status.tone === "danger"
        ? "danger"
        : undefined;

    return h(
      "div",
      {
        key: row.id,
        className: `nm-models-row nm-num${row.isDisabled ? " is-disabled" : ""}`,
        "data-model-row": row.id,
        "data-model-disabled": row.isDisabled ? "true" : "false",
        "data-model-state": row.status.state,
        "data-model-brand": row.brand,
        "data-model-price": formatModelCostPerMillionPtBr(row.costPerMillionUsd),
      },
      // Coluna 1: BrandIcon (SVG em cache) + Modelo + linha secundária ("Usado por N agentes")
      h(
        "div",
        { className: "nm-models-name-wrap" },
        renderBrandIcon(React, {
          brand: row.brand,
          model: row.id,
          platform: row.groupLabel,
          hostIcons,
          size: 18,
        }),
        h(
          "div",
          { className: "nm-models-name-col" },
          h(
            "div",
            { className: "nm-models-name-line" },
            h("span", { className: "nm-models-name", title: row.id }, row.id),
            row.accessMode === "vip" &&
              !row.isDisabled &&
              h("span", { className: "nm-pill", "data-tone": "warn" }, "VIP")
          ),
          h("span", { className: "nm-models-sub" }, row.usageSubtext)
        )
      ),

      // Coluna 2: Grupo
      h("span", { className: "nm-models-col-group nm-models-cell-muted", title: row.groupLabel }, row.groupLabel),

      // Coluna 3: Gasto 30 dias
      h("span", { className: "nm-models-col-spend" }, spendLabel),

      // Coluna 4: Latência p50
      h("span", { className: "nm-models-col-latency nm-models-cell-muted" }, latencyLabel),

      // Coluna 5: Estado (LED + rótulo)
      h(
        "span",
        {
          className: "nm-models-col-status nm-models-status",
          title: row.status.detail || row.status.label,
        },
        h("i", { className: "nm-led", "data-tone": ledTone, "aria-hidden": "true" }),
        h("span", null, row.status.label)
      ),

      // Coluna 6: Ações diretas em ícone
      h(
        "div",
        { className: "nm-models-row-actions" },
        confirmAction
          ? h(
              "div",
              { className: "nm-models-row-confirm", "data-row-confirm": row.id },
              h("span", null, confirmAction === "block" ? "Bloquear?" : "Desativar?"),
              h(
                "button",
                {
                  type: "button",
                  className: "nm-btn",
                  "data-row-confirm-cancel": "true",
                  onClick: p.onCancelConfirm,
                },
                "Cancelar"
              ),
              h(
                "button",
                {
                  type: "button",
                  className: "nm-btn",
                  "data-variant": "danger",
                  "data-row-confirm-accept": confirmAction,
                  onClick: () => p.onAcceptConfirm(row.id, confirmAction),
                },
                "Confirmar"
              )
            )
          : h(
              React.Fragment,
              null,
              renderIconAction(React, {
                kind: "test",
                "aria-label": row.testRes?.status === "testing" ? "Testando modelo" : "Testar modelo",
                title:
                  row.testRes?.status === "ok" && typeof row.testRes.latency === "number"
                    ? `Testado (${row.testRes.latency} ms)`
                    : row.testRes?.status === "error"
                    ? row.testRes.errorMsg || "Falha no teste"
                    : "Testar modelo",
                active: row.testRes?.status === "ok",
                busy: row.testRes?.status === "testing",
                hostUI,
                dataAttrs: { "data-row-action": "test", "data-model-id": row.id },
                onClick: () => p.onTest(row.id),
              }),
              renderIconAction(React, {
                kind: "qualify",
                "aria-label":
                  row.qualRes?.status === "testing" ? "Qualificando modelo" : "Qualificar modelo",
                title:
                  row.qualRes?.status === "approved"
                    ? `Qualificado (${row.qualRes.score ?? 100} pts)`
                    : row.qualRes?.status === "rejected"
                    ? row.qualRes.error || "Não qualificado"
                    : "Qualificar para Tiers",
                active: row.qualRes?.status === "approved",
                busy: row.qualRes?.status === "testing",
                hostUI,
                dataAttrs: { "data-row-action": "qualify", "data-model-id": row.id },
                onClick: () => p.onQualify(row.id),
              }),
              renderIconActionGroup(React, `Modo de acesso de ${row.id}`, [
                renderIconAction(React, {
                  kind: "auto",
                  "aria-label": "Modo Automático",
                  title: "Modo Automático",
                  active: row.accessMode === "auto",
                  hostUI,
                  dataAttrs: { "data-row-mode": "auto", "data-model-id": row.id },
                  onClick: () => p.onSetAccessMode(row.id, "auto"),
                }),
                renderIconAction(React, {
                  kind: "vip",
                  "aria-label": "Modo VIP",
                  title: "Modo VIP",
                  active: row.accessMode === "vip",
                  hostUI,
                  dataAttrs: { "data-row-mode": "vip", "data-model-id": row.id },
                  onClick: () => p.onSetAccessMode(row.id, "vip"),
                }),
                renderIconAction(React, {
                  kind: "block",
                  "aria-label": "Bloquear modelo",
                  title: "Bloquear modelo",
                  active: row.accessMode === "blocked",
                  destructive: true,
                  hostUI,
                  dataAttrs: { "data-row-mode": "blocked", "data-model-id": row.id },
                  onClick: () => {
                    if (row.accessMode === "blocked") return;
                    p.onRequestConfirm(row.id, "block");
                  },
                }),
              ]),
              renderIconAction(React, {
                kind: "power",
                "aria-label": row.isDisabled ? "Ativar modelo" : "Desativar modelo permanentemente",
                title: row.isDisabled ? "Ativar modelo" : "Desativar modelo permanentemente (manual)",
                active: !row.isDisabled,
                destructive: !row.isDisabled,
                hostUI,
                dataAttrs: { "data-row-action": "toggle", "data-model-id": row.id },
                onClick: () => {
                  if (row.isDisabled) {
                    p.onToggleEnable(row.id);
                  } else {
                    p.onRequestConfirm(row.id, "toggle");
                  }
                },
              })
            )
      ),

      // Resumo compacto para telas <= 760 px
      h(
        "div",
        { className: "nm-models-mobile-meta" },
        h("span", null, row.groupLabel),
        h("span", null, spendLabel),
        h("span", null, latencyLabel),
        h(
          "span",
          { className: "nm-models-status" },
          h("i", { className: "nm-led", "data-tone": ledTone, "aria-hidden": "true" }),
          h("span", null, row.status.label)
        )
      )
    );
  }

  const hasReactMemo = typeof React.memo === "function";
  const ModelRow = hasReactMemo
    ? React.memo(ModelRowImpl, areModelRowPropsEqual)
    : ModelRowImpl;

  return function ModelsTab(props: ModelsTabProps) {
    const storageKey = props.storageKey || MODELS_FILTERS_STORAGE_KEY;
    const shouldPersist = props.persistFilters !== false;

    const [filters, setFilters] = React.useState(() => {
      const defaults: ModelsFilterState = {
        ...DEFAULT_MODELS_FILTER_STATE,
        providers: [],
        state: props.initialShowDisabled ? "all" : "active",
      };
      const loaded = shouldPersist
        ? loadPersistedFilters(storageKey, defaults, sanitizeModelsFilterState)
        : defaults;
      if (typeof props.initialShowDisabled === "boolean") {
        loaded.state = props.initialShowDisabled ? "all" : "active";
      }
      return loaded;
    }) as [
      ModelsFilterState,
      (v: ModelsFilterState | ((prev: ModelsFilterState) => ModelsFilterState)) => void
    ];

    const [searchInput, setSearchInput] = React.useState(filters.search) as [
      string,
      (v: string) => void
    ];
    const [currentPage, setCurrentPage] = React.useState(1) as [
      number,
      (v: number | ((prev: number) => number)) => void
    ];
    const [filtersOpen, setFiltersOpen] = React.useState(() =>
      typeof props.initialFiltersOpen === "boolean"
        ? props.initialFiltersOpen
        : countActiveSecondaryFacets(filters) > 0
    ) as [boolean, (v: boolean | ((prev: boolean) => boolean)) => void];

    const [bulkMenuOpen, setBulkMenuOpen] = React.useState(Boolean(props.initialBulkMenuOpen)) as [
      boolean,
      (v: boolean | ((prev: boolean) => boolean)) => void
    ];
    const [pendingRowConfirm, setPendingRowConfirm] = React.useState(null) as [
      { modelId: string; action: "toggle" | "block" } | null,
      (v: { modelId: string; action: "toggle" | "block" } | null) => void
    ];
    const [pendingConfirm, setPendingConfirm] = React.useState(
      props.initialPendingConfirmAction ?? null
    ) as [BulkActionId | null, (v: BulkActionId | null) => void];

    const hostIcons = React.useMemo(() => detectHostBrandIcons(ctx), []);

    // Debounce de 150 ms na busca (sem disparar chamada de rede)
    React.useEffect(() => {
      if (searchInput === filters.search) return undefined;
      const timer = setTimeout(() => {
        setFilters((prev) => (prev.search === searchInput ? prev : { ...prev, search: searchInput }));
        setCurrentPage(1);
      }, FILTER_SEARCH_DEBOUNCE_MS);
      return () => clearTimeout(timer);
    }, [searchInput, filters.search]);

    // Persiste filtros no localStorage com chave versionada
    React.useEffect(() => {
      if (!shouldPersist) return;
      savePersistedFilters(storageKey, filters);
    }, [shouldPersist, storageKey, filters]);

    const initialCachedMetrics =
      !props.initialSpendByModel && props.token
        ? getModelsMetricsCacheEntry(props.token)
        : null;

    const [spendByModel, setSpendByModel] = React.useState(
      () => props.initialSpendByModel || initialCachedMetrics?.spendByModel || {}
    ) as [Record<string, number>, (v: Record<string, number>) => void];
    const [monitorByModel, setMonitorByModel] = React.useState(
      () => props.initialMonitorByModel || initialCachedMetrics?.monitorByModel || {}
    ) as [Record<string, ModelMonitorMetric>, (v: Record<string, ModelMonitorMetric>) => void];
    const [telemetryNote, setTelemetryNote] = React.useState(
      () => initialCachedMetrics?.telemetryNote ?? null
    ) as [string | null, (v: string | null) => void];
    const [agentCountsByModel, setAgentCountsByModel] = React.useState(
      () => props.initialAgentCountsByModel || countAgentsByModelFromSnapshot(ctx)
    ) as [Record<string, number>, (v: Record<string, number>) => void];

    // Mantém contagem de agentes sincronizada com ctx.agents.snapshot()
    React.useEffect(() => {
      if (props.initialAgentCountsByModel) return;
      setAgentCountsByModel(countAgentsByModelFromSnapshot(ctx));
      const agentsApi = ctx?.agents;
      if (typeof agentsApi?.subscribe === "function") {
        try {
          const unsub = agentsApi.subscribe(() => {
            setAgentCountsByModel(countAgentsByModelFromSnapshot(ctx));
          });
          return () => {
            if (typeof unsub === "function") unsub();
          };
        } catch {}
      }
      return undefined;
    }, [props.initialAgentCountsByModel]);

    // Carrega gasto 30d e latência p50 UMA vez por token (cache TTL em módulo; zero rede ao filtrar/paginar)
    React.useEffect(() => {
      if (props.initialSpendByModel && props.initialMonitorByModel) return;
      let cancelled = false;

      const loadMetrics = async () => {
        let tok = String(props.token || "").trim();
        if (!tok && typeof props.loadToken === "function") {
          try {
            tok = String((await props.loadToken()) || "").trim();
          } catch {}
        }
        if (!tok || cancelled) return;

        const cached = getModelsMetricsCacheEntry(tok);
        if (cached) {
          setSpendByModel(cached.spendByModel);
          setMonitorByModel(cached.monitorByModel);
          setTelemetryNote(cached.telemetryNote);
          return;
        }

        const { start_date, end_date } = getLast30DaysRange();
        let nextSpend: Record<string, number> = {};
        let nextMon: Record<string, ModelMonitorMetric> = {};
        let nextNote: string | null = null;

        if (shouldUseMcp(tok)) {
          const mcpClient = createNexusMindMcpClient(ctx, { getToken: () => tok });
          const [logsAgg, routerMetrics] = await Promise.all([
            mcpClient
              .fetchPaginatedUsageLogs({ start_date, end_date, pageSize: 100, maxPages: 5 })
              .catch(() => null),
            getRouterMetrics(ctx).catch(() => null),
          ]);
          if (cancelled) return;

          if (logsAgg?.data && Array.isArray(logsAgg.data.byModel)) {
            for (const entry of logsAgg.data.byModel) {
              if (!entry?.model) continue;
              const val = typeof entry.actual_cost === "number" ? entry.actual_cost : entry.cost;
              if (typeof val === "number" && Number.isFinite(val)) {
                nextSpend[entry.model] = val;
              }
            }
            if (logsAgg.data.notice) {
              nextNote = `Gasto de 30 dias (${logsAgg.data.notice})`;
            } else if (logsAgg.status === "stale") {
              nextNote = "Gasto de 30 dias em cache local";
            }
          }

          const routerByModel = (routerMetrics as any)?.by_model;
          if (routerByModel && typeof routerByModel === "object") {
            for (const [mid, m] of Object.entries(routerByModel as Record<string, any>)) {
              const p50 = typeof m?.p50_latency_ms === "number" ? m.p50_latency_ms : null;
              const total = typeof m?.total === "number" ? m.total : 0;
              const ok = typeof m?.ok === "number" ? m.ok : total;
              const errRate = total > 0 ? Math.max(0, (total - ok) / total) : null;
              nextMon[mid] = {
                p50Ms: p50,
                health: errRate !== null && errRate >= 0.05 ? "degraded" : "healthy",
                errorRate: errRate,
              };
            }
          }
        } else {
          const apiClient = createNexusMindApiClient(ctx, { getToken: () => tok });
          const wrappedCtx = wrapHostContextForChannelMonitor(ctx);

          const [modelsSpendRes, monitorModelsRes] = await Promise.all([
            apiClient.getDashboardModels({ start_date, end_date }).catch(() => null),
            fetchChannelMonitorModels(wrappedCtx as any, tok, { range: "24h" }).catch(() => null),
          ]);
          if (cancelled) return;

          if (modelsSpendRes?.data && Array.isArray(modelsSpendRes.data.models)) {
            for (const entry of modelsSpendRes.data.models) {
              if (!entry?.model) continue;
              const val = typeof entry.actual_cost === "number" ? entry.actual_cost : entry.cost;
              if (typeof val === "number" && Number.isFinite(val)) {
                nextSpend[entry.model] = val;
              }
            }
            if (modelsSpendRes.status === "stale") {
              nextNote = "Gasto de 30 dias em cache (API indisponível no momento)";
            }
          }

          if (monitorModelsRes?.data && Array.isArray(monitorModelsRes.data.items)) {
            for (const item of monitorModelsRes.data.items) {
              const mid = String(item?.model || "").trim();
              if (!mid) continue;
              const p50 =
                typeof item?.metrics?.ttft?.p50_ms === "number"
                  ? item.metrics.ttft.p50_ms
                  : typeof item?.metrics?.duration?.p50_ms === "number"
                  ? item.metrics.duration.p50_ms
                  : null;
              nextMon[mid] = {
                p50Ms: p50,
                health: item?.health?.overall ?? null,
                errorRate: typeof item?.metrics?.error_rate === "number" ? item.metrics.error_rate : null,
              };
            }
          }
        }

        setModelsMetricsCacheEntry(tok, {
          spendByModel: nextSpend,
          monitorByModel: nextMon,
          telemetryNote: nextNote,
        });
        setSpendByModel(nextSpend);
        setMonitorByModel(nextMon);
        setTelemetryNote(nextNote);
      };

      void loadMetrics();
      return () => {
        cancelled = true;
      };
    }, [props.token]);

    const [keyDrafts, setKeyDrafts] = React.useState({} as Record<string, string>);

    const catalogGroups: CatalogGroupEntry[] = React.useMemo(
      () => (props.catalogSnapshot ? groupsWithModels(props.catalogSnapshot) : []),
      [props.catalogSnapshot]
    );
    const missingSecretGroups: CatalogGroupEntry[] = React.useMemo(
      () => catalogGroups.filter((g: CatalogGroupEntry) => g.needs_key_paste),
      [catalogGroups]
    );
    const keylessGroups: CatalogGroupEntry[] = React.useMemo(
      () => catalogGroups.filter((g: CatalogGroupEntry) => !g.has_key),
      [catalogGroups]
    );
    const missingSecretSet: Set<string> = React.useMemo(
      () => new Set(missingSecretGroups.map((g: CatalogGroupEntry) => g.provider_id)),
      [missingSecretGroups]
    );
    const effectiveActiveGroups: AccountGroup[] = React.useMemo(
      () => (catalogGroups.length > 0 ? catalogGroupsToAccountGroups(catalogGroups) : props.activeGroups),
      [catalogGroups, props.activeGroups]
    );
    const effectiveActiveGroupsMap: Record<string, AccountGroup> = React.useMemo(() => {
      if (catalogGroups.length === 0) return props.activeGroupsMap;
      const out: Record<string, AccountGroup> = {};
      for (const g of effectiveActiveGroups) out[g.id] = g;
      return out;
    }, [catalogGroups.length, effectiveActiveGroups, props.activeGroupsMap]);

    // Filtragem e ordenação 100% em memória com useMemo
    const prepared: PreparedModelsResult = React.useMemo(
      () =>
        prepareModelsList({
          models: props.models,
          disabledModels: props.disabledModels,
          activeGroups: effectiveActiveGroups,
          activeGroupsMap: effectiveActiveGroupsMap,
          getModelGroups: props.getModelGroups,
          selectedGroup: filters.group,
          searchQuery: filters.search,
          showDisabled: filters.state === "all",
          selectedProviders: filters.providers,
          stateFilter: filters.state,
          designationFilter: filters.designation,
          qualityFilter: filters.quality,
          costFilter: filters.cost,
          sortBy: filters.sort,
          spendByModel,
          monitorByModel,
          agentCountsByModel,
          usageByModelCache: props.usageByModelCache,
          modelTests: props.modelTests,
          modelQualifications: props.modelQualifications,
          qualityBench: props.qualityBench,
          quarantines: props.quarantines,
          vipPolicy: props.vipPolicy,
          catalogSnapshot: props.catalogSnapshot,
        }),
      [
        props.models,
        props.disabledModels,
        effectiveActiveGroups,
        effectiveActiveGroupsMap,
        props.getModelGroups,
        filters,
        spendByModel,
        monitorByModel,
        agentCountsByModel,
        props.usageByModelCache,
        props.modelTests,
        props.modelQualifications,
        props.qualityBench,
        props.quarantines,
        props.vipPolicy,
        props.catalogSnapshot,
      ]
    );

    const pagination = React.useMemo(
      () => computePagination(prepared.visibleRows.length, currentPage, filters.pageSize),
      [prepared.visibleRows.length, currentPage, filters.pageSize]
    );

    const paginatedRows = React.useMemo(
      () => prepared.visibleRows.slice(pagination.startIndex, pagination.endIndex),
      [prepared.visibleRows, pagination.startIndex, pagination.endIndex]
    );

    // Callbacks estáveis para não re-renderizar linhas não afetadas do React.memo
    const propsRef = React.useRef(props);
    propsRef.current = props;

    const stableCallbacks = React.useMemo(
      () => ({
        onTest: (modelId: string) => void propsRef.current.onTestSingleModel(modelId),
        onQualify: (modelId: string) => void propsRef.current.onQualifySingleModel(modelId),
        onSetAccessMode: (modelId: string, mode: ModelAccessMode) => {
          setPendingRowConfirm(null);
          propsRef.current.onSetModelAccessMode(modelId, mode);
        },
        onRequestConfirm: (modelId: string, action: "toggle" | "block") => {
          setBulkMenuOpen(false);
          setPendingRowConfirm({ modelId, action });
        },
        onCancelConfirm: () => setPendingRowConfirm(null),
        onAcceptConfirm: (modelId: string, action: "toggle" | "block") => {
          setPendingRowConfirm(null);
          if (action === "block") {
            propsRef.current.onSetModelAccessMode(modelId, "blocked");
          } else {
            propsRef.current.onToggleModel(modelId);
          }
        },
        onToggleEnable: (modelId: string) => {
          setBulkMenuOpen(false);
          propsRef.current.onToggleModel(modelId);
        },
      }),
      []
    );

    const updateFilter = <K extends keyof ModelsFilterState>(
      key: K,
      value: ModelsFilterState[K]
    ) => {
      setFilters((prev) => ({ ...prev, [key]: value }));
      setCurrentPage(1);
    };

    const handleToggleProvider = (provider: string) => {
      const brand = provider as BrandKey;
      setFilters((prev) => {
        const exists = prev.providers.includes(brand);
        const nextProviders = exists
          ? prev.providers.filter((p) => p !== brand)
          : [...prev.providers, brand];
        return { ...prev, providers: nextProviders };
      });
      setCurrentPage(1);
    };

    const handleClearFilters = () => {
      setSearchInput("");
      setFilters((prev) => ({
        ...DEFAULT_MODELS_FILTER_STATE,
        providers: [],
        pageSize: prev.pageSize,
      }));
      setCurrentPage(1);
    };

    const executeBulkAction = (actionId: BulkActionId) => {
      const scopedAllIds = [...prepared.activeRows, ...prepared.disabledRows].map((r) => r.id);
      const visibleActiveIds = prepared.activeRows.map((r) => r.id);

      setBulkMenuOpen(false);
      setPendingConfirm(null);

      switch (actionId) {
        case "enable_filtered":
          props.onEnableFilteredBulk(scopedAllIds);
          break;
        case "disable_filtered":
          props.onDisableFilteredBulk(visibleActiveIds.length > 0 ? visibleActiveIds : scopedAllIds);
          break;
        case "disable_free":
          props.onDisableFreeBulk();
          break;
        case "test_visible":
          void props.onBatchTestVisible(visibleActiveIds);
          break;
        case "qualify_visible":
          void props.onBatchQualifyVisible(visibleActiveIds);
          break;
        case "protect_vips":
          props.onQuickProtectVips();
          break;
        case "disable_unavailable":
          props.onBatchDisableUnavailable();
          break;
        case "refresh_catalog":
          if (props.onPullModels) void props.onPullModels();
          break;
      }
    };

    const handleSelectBulkAction = (action: BulkActionDefinition) => {
      setBulkMenuOpen(false);
      if (action.destructive) {
        setPendingConfirm(action.id);
        return;
      }
      executeBulkAction(action.id);
    };

    const providerChips: FilterChipOption[] = prepared.availableProviders.map((brand) => ({
      value: brand,
      label: BRAND_DISPLAY_NAMES[brand] || brand,
      brand,
      count: prepared.facetCounts.providers[brand] ?? 0,
    }));

    const groupTabs: FilterChipOption[] = [
      { value: "all", label: "Todos", count: prepared.facetCounts.groups.all ?? 0 },
      ...effectiveActiveGroups.map((g: AccountGroup) => {
        const isMissingLocalSecret = missingSecretSet.has(g.id);
        return {
          value: g.id,
          label: resolveShortGroupLabel(g.id, effectiveActiveGroupsMap),
          brand: resolveBrandFromModelOrPlatform({
            platform: g.platformKey,
            groupId: g.id,
            groupLabel: g.groupName,
          }),
          count: prepared.facetCounts.groups[g.id] ?? 0,
          disabled: !g.enabled && !isMissingLocalSecret,
          title: !g.enabled && g.disabledReason
            ? g.disabledReason
            : resolveShortGroupLabel(g.id, effectiveActiveGroupsMap),
        };
      }),
    ];

    const facets: FilterSelectFacet[] = [
      {
        id: "state",
        label: "Estado",
        value: filters.state,
        defaultValue: "active",
        onChange: (val) => updateFilter("state", val as ModelsStateFilter),
        options: [
          { value: "active", label: "Ativos", count: prepared.facetCounts.state.active },
          { value: "disabled", label: "Desativados", count: prepared.facetCounts.state.disabled },
          { value: "all", label: "Todos", count: prepared.facetCounts.state.all },
        ],
      },
      {
        id: "designation",
        label: "Designação",
        value: filters.designation,
        defaultValue: "all",
        onChange: (val) => updateFilter("designation", val as ModelsDesignationFilter),
        options: [
          { value: "all", label: "Todas", count: prepared.facetCounts.designation.all },
          { value: "auto", label: "Auto", count: prepared.facetCounts.designation.auto },
          { value: "vip", label: "VIP", count: prepared.facetCounts.designation.vip },
          { value: "blocked", label: "Bloqueado", count: prepared.facetCounts.designation.blocked },
        ],
      },
      {
        id: "quality",
        label: "Qualidade",
        value: filters.quality,
        defaultValue: "all",
        onChange: (val) => updateFilter("quality", val as ModelsQualityFilter),
        options: [
          { value: "all", label: "Todas", count: prepared.facetCounts.quality.all },
          { value: "approved", label: "Aprovado tool-calling", count: prepared.facetCounts.quality.approved },
          { value: "rejected", label: "Reprovado", count: prepared.facetCounts.quality.rejected },
          { value: "unmeasured", label: "Sem medição", count: prepared.facetCounts.quality.unmeasured },
        ],
      },
      {
        id: "cost",
        label: "Custo",
        value: filters.cost,
        defaultValue: "all",
        onChange: (val) => updateFilter("cost", val as ModelsCostFilter),
        options: [
          { value: "all", label: "Todos", count: prepared.facetCounts.cost.all },
          { value: "free", label: "Grátis", count: prepared.facetCounts.cost.free },
          { value: "up_to_1", label: "Até US$ 1/M", count: prepared.facetCounts.cost.up_to_1 },
          { value: "up_to_5", label: "Até US$ 5/M", count: prepared.facetCounts.cost.up_to_5 },
          { value: "above_5", label: "Acima de US$ 5/M", count: prepared.facetCounts.cost.above_5 },
        ],
      },
    ];

    const filtersActive =
      searchInput.trim() !== "" || hasActiveModelsFilters(filters);

    const trailingActions = h(
      React.Fragment,
      null,
      props.isOfflineGroups &&
        h(
          "span",
          {
            className: "nm-pill",
            "data-tone": "warn",
            title: "Usando lista mínima offline porque a API da conta está indisponível",
          },
          "Sem conexão"
        ),
      h(
        "div",
        { className: "nm-models-actions-anchor" },
        h(
          "button",
          {
            type: "button",
            className: "nm-models-menu-trigger",
            "aria-haspopup": "menu",
            "aria-expanded": bulkMenuOpen ? "true" : "false",
            "data-models-bulk-trigger": "true",
            onClick: () => {
              setPendingRowConfirm(null);
              setBulkMenuOpen((v: boolean) => !v);
            },
          },
          "Ações ▾"
        ),
        bulkMenuOpen &&
          h(
            "div",
            {
              className: "nm-models-popover",
              role: "menu",
              "aria-label": "Ações em massa",
              "data-models-bulk-menu": "true",
            },
            MODELS_TAB_BULK_ACTIONS.map((action, idx) =>
              h(
                React.Fragment,
                { key: action.id },
                idx === 3 || idx === 6 ? h("div", { className: "nm-models-menu-sep" }) : null,
                h(
                  "button",
                  {
                    type: "button",
                    role: "menuitem",
                    className: "nm-models-menu-item",
                    "data-action-id": action.id,
                    "data-destructive": action.destructive ? "true" : undefined,
                    onClick: () => handleSelectBulkAction(action),
                  },
                  action.label
                )
              )
            )
          )
      )
    );

    const pendingDef = pendingConfirm
      ? MODELS_TAB_BULK_ACTIONS.find((a) => a.id === pendingConfirm) || null
      : null;

    const showDisabledFooter = prepared.disabledCount > 0 && filters.state !== "disabled";
    const hiddenNotice = formatHiddenDisabledNotice(
      prepared.disabledCount,
      filters.state === "all"
    );

    return h(
      "div",
      { className: "nm-models-wrap", "data-models-tab-v3": "true" },
      h("style", { "data-models-tab-css": "true" }, MODELS_TAB_CSS),

      // 1. Barra de filtros compacta e reutilizável (FilterBar)
      renderFilterBar(React, {
        dataFilterBarId: "models",
        searchValue: searchInput,
        onSearchChange: (val) => setSearchInput(val),
        searchPlaceholder: "Buscar modelo ou ID",
        searchAriaLabel: "Buscar modelo",
        providerChips,
        selectedProviders: filters.providers,
        onToggleProvider: handleToggleProvider,
        groupTabs,
        selectedGroup: filters.group,
        onSelectGroup: (gid) => updateFilter("group", gid),
        facets,
        filtersOpen,
        onToggleFiltersOpen: () => setFiltersOpen((v: boolean) => !v),
        activeFacetCount: countActiveSecondaryFacets(filters),
        sortValue: filters.sort,
        sortOptions: MODELS_SORT_OPTIONS,
        onSortChange: (val) => updateFilter("sort", val as ModelsSortOption),
        matchedCount: prepared.visibleRows.length,
        totalCount: prepared.totalCatalogCount,
        itemNoun: "modelos",
        hasActiveFilters: filtersActive,
        onClearFilters: handleClearFilters,
        trailingActions,
        hostIcons,
      }),

      // 1b. T204: quando conectado, grupo sem chave oferece 'Criar chave para <grupo>' (sem campo de colar).
      // Quando desconectado, colar chave manual fica recolhido dentro de 'Usar outra chave'.
      props.isConnected &&
        keylessGroups.length > 0 &&
        h(
          "div",
          {
            className: "nm-keyless-groups-list",
            "data-keyless-groups-panel": "true",
            style: { display: "flex", flexDirection: "column", gap: "8px", marginBottom: "10px" },
          },
          ...keylessGroups.map((grp: CatalogGroupEntry) => {
            const isCreating = props.creatingKeyGroup === grp.provider_id;
            return h(
              "div",
              {
                key: `keyless-${grp.provider_id}`,
                className: "nm-status-banner",
                "data-tone": "info",
                "data-keyless-group": grp.provider_id,
                style: {
                  display: "flex",
                  flexWrap: "wrap",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: "10px",
                  padding: "10px 12px",
                  borderRadius: "var(--radius-md, 8px)",
                  border: "1px solid var(--nm-border, currentColor)",
                  background: "var(--nm-surface, transparent)",
                },
              },
              h(
                "div",
                { style: { display: "flex", flexDirection: "column", gap: "2px", minWidth: "220px", flex: "1 1 240px" } },
                h("strong", { style: { fontSize: "13px" } }, grp.name),
                h(
                  "span",
                  { style: { fontSize: "12px", color: "var(--nm-fg-secondary)" } },
                  "Este grupo ainda não tem uma chave ativa na sua conta."
                )
              ),
              h(
                "button",
                {
                  type: "button",
                  className: "nm-btn",
                  "data-variant": "primary",
                  "data-create-key-btn": grp.provider_id,
                  disabled: isCreating,
                  onClick: () => {
                    if (props.onCreateGroupKey) {
                      void props.onCreateGroupKey(grp);
                    }
                  },
                },
                isCreating ? "Criando chave..." : `Criar chave para ${grp.name}`
              )
            );
          })
        ),

      !props.isConnected &&
        missingSecretGroups.length > 0 &&
        h(
          "div",
          {
            className: "nm-missing-secrets-list",
            "data-missing-secrets-panel": "true",
            style: { display: "flex", flexDirection: "column", gap: "8px", marginBottom: "10px" },
          },
          ...missingSecretGroups.map((grp: CatalogGroupEntry) => {
            const draft = keyDrafts[grp.provider_id] || "";
            const isSaving = props.savingLocalSecretGroup === grp.provider_id;
            return h(
              "div",
              {
                key: grp.provider_id,
                className: "nm-status-banner",
                "data-tone": "warn",
                "data-missing-secret-group": grp.provider_id,
                style: {
                  display: "flex",
                  flexWrap: "wrap",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: "10px",
                  padding: "10px 12px",
                  borderRadius: "var(--radius-md, 8px)",
                  border: "1px solid var(--nm-border, currentColor)",
                  background: "var(--nm-surface, transparent)",
                },
              },
              h(
                "div",
                { style: { display: "flex", flexDirection: "column", gap: "2px", minWidth: "220px", flex: "1 1 240px" } },
                h("strong", { style: { fontSize: "13px" } }, grp.name),
                h(
                  "span",
                  { style: { fontSize: "12px", opacity: 0.9 } },
                  `${grp.warning || MISSING_LOCAL_SECRET_WARNING} · ${grp.models.length} modelos no catálogo`
                )
              ),
              h(
                "details",
                { "data-manual-key-fallback": grp.provider_id },
                h(
                  "summary",
                  {
                    style: {
                      cursor: "pointer",
                      fontSize: "12.5px",
                      fontWeight: 500,
                      color: "var(--nm-fg)",
                      userSelect: "none",
                    },
                  },
                  "Usar outra chave"
                ),
                h(
                  "div",
                  { style: { display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap", marginTop: "8px" } },
                  h("input", {
                    type: "password",
                    className: "nm-input",
                    "data-paste-secret-input": grp.provider_id,
                    "aria-label": `Colar chave do grupo ${grp.name}`,
                    placeholder: "Chave de API",
                    value: draft,
                    onChange: (e: any) =>
                      setKeyDrafts((prev: Record<string, string>) => ({
                        ...prev,
                        [grp.provider_id]: String(e?.target?.value ?? ""),
                      })),
                    style: { minWidth: "180px", padding: "6px 10px", fontSize: "12px" },
                  }),
                  h(
                    "button",
                    {
                      type: "button",
                      className: "nm-btn",
                      "data-variant": "primary",
                      "data-save-secret-btn": grp.provider_id,
                      disabled: isSaving || !draft.trim(),
                      onClick: () => {
                        if (props.onSaveGroupLocalSecret && draft.trim()) {
                          void props.onSaveGroupLocalSecret(grp.provider_id, draft.trim());
                        }
                      },
                    },
                    isSaving ? "Salvando..." : "Salvar chave"
                  )
                )
              )
            );
          })
        ),

      // 1c. Modelos em quarentena temporária no roteador local (T215) com tempo restante e 'Soltar agora'
      props.routerQuarantines &&
        Object.keys(props.routerQuarantines).length > 0 &&
        h(
          "div",
          {
            className: "nm-surface",
            "data-models-quarantine-panel": "true",
            style: {
              padding: "10px 12px",
              marginBottom: "10px",
              display: "flex",
              flexDirection: "column",
              gap: "8px",
              border: "1px solid var(--nm-warn, var(--nm-border))",
              borderRadius: "var(--radius-md, 8px)",
              background: "var(--nm-surface, transparent)",
            },
          },
          h(
            "div",
            {
              style: {
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                flexWrap: "wrap",
                gap: "6px",
              },
            },
            h(
              "span",
              { style: { fontSize: "12.5px", fontWeight: 600, color: "var(--nm-warn, var(--nm-fg))" } },
              `Modelos em quarentena temporária (${Object.keys(props.routerQuarantines).length})`
            ),
            h(
              "span",
              { style: { fontSize: "11px", color: "var(--nm-muted)" } },
              "Reavaliação automática a cada 5 min — não altera desativação permanente"
            )
          ),
          h(
            "div",
            { style: { display: "flex", flexDirection: "column", gap: "6px" } },
            ...Object.entries(props.routerQuarantines).map(([qKey, info]) => {
              const modelId = info?.model || qKey;
              const remainingLabel = formatQuarantineRemaining(info?.remaining_sec ?? 0);
              return h(
                "div",
                {
                  key: qKey,
                  "data-quarantined-model-row": modelId,
                  style: {
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    flexWrap: "wrap",
                    gap: "8px",
                    padding: "6px 8px",
                    borderRadius: "6px",
                    background: "var(--nm-inset, transparent)",
                    border: "1px solid var(--nm-border)",
                  },
                },
                h(
                  "div",
                  { style: { display: "flex", flexDirection: "column", gap: "2px", minWidth: 0, flex: "1 1 200px" } },
                  h(
                    "div",
                    { style: { display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" } },
                    h(
                      "span",
                      { style: { fontSize: "12px", fontWeight: 600, color: "var(--nm-fg)" } },
                      modelId
                    ),
                    h(
                      "span",
                      {
                        className: "nm-pill nm-num",
                        "data-tone": "warn",
                        "data-quarantine-remaining": modelId,
                        style: { fontSize: "10.5px" },
                      },
                      `Restam ${remainingLabel}`
                    )
                  ),
                  info?.reason &&
                    h(
                      "span",
                      { style: { fontSize: "11px", color: "var(--nm-muted)" } },
                      info.reason
                    )
                ),
                props.onReleaseRouterQuarantine &&
                  h(
                    "button",
                    {
                      type: "button",
                      className: "nm-btn",
                      "data-release-quarantine": modelId,
                      onClick: () => void props.onReleaseRouterQuarantine?.(modelId),
                      style: { fontSize: "11px", padding: "4px 10px", flexShrink: 0 },
                    },
                    "Soltar agora"
                  )
              );
            })
          )
        ),

      // 2. Confirmação explícita para ações destrutivas em massa
      pendingDef &&
        h(
          "div",
          {
            className: "nm-models-confirm",
            role: "alertdialog",
            "aria-label": pendingDef.confirmTitle || pendingDef.label,
            "data-models-confirm-dialog": pendingDef.id,
          },
          h(
            "div",
            { className: "nm-models-confirm-text" },
            h("span", { className: "nm-models-confirm-title" }, pendingDef.confirmTitle || pendingDef.label),
            h(
              "span",
              { className: "nm-models-confirm-desc" },
              pendingDef.confirmDescription || "Confirme para aplicar esta ação em massa."
            )
          ),
          h(
            "div",
            { className: "nm-models-confirm-btns" },
            h(
              "button",
              {
                type: "button",
                className: "nm-btn",
                "data-confirm-cancel": "true",
                onClick: () => setPendingConfirm(null),
              },
              "Cancelar"
            ),
            h(
              "button",
              {
                type: "button",
                className: "nm-btn",
                "data-variant": "danger",
                "data-confirm-accept": pendingDef.id,
                onClick: () => executeBulkAction(pendingDef.id),
              },
              "Confirmar"
            )
          )
        ),

      // 3. Painel da lista paginada de modelos (linhas memoizadas por id)
      h(
        "section",
        { className: "nm-models-panel", "aria-label": "Lista de modelos" },
        h(
          "div",
          { className: "nm-models-row is-head", role: "row", "data-models-table-head": "true" },
          h("span", null, "Modelo"),
          h("span", null, "Grupo"),
          h("span", null, "Gasto 30 d"),
          h("span", null, "Latência"),
          h("span", null, "Estado"),
          h("span", { className: "nm-models-head-actions" }, "Ações")
        ),

        props.loadingCatalog && prepared.totalCatalogCount === 0
          ? [0, 1, 2, 3, 4].map((idx) =>
              h(
                "div",
                { key: `skel-${idx}`, className: "nm-models-skel-row" },
                h("span", { className: "nm-skeleton", style: { height: "16px", width: "70%" } }),
                h("span", { className: "nm-skeleton", style: { height: "14px", width: "80%" } }),
                h("span", { className: "nm-skeleton", style: { height: "14px", width: "75%" } }),
                h("span", { className: "nm-skeleton", style: { height: "14px", width: "65%" } }),
                h("span", { className: "nm-skeleton", style: { height: "14px", width: "70%" } }),
                h("span", { className: "nm-skeleton", style: { height: "20px", width: "20px" } })
              )
            )
          : paginatedRows.length === 0
          ? h(
              "div",
              { className: "nm-models-empty", "data-models-empty": "true" },
              h(
                "span",
                { className: "nm-models-empty-title" },
                prepared.totalCatalogCount === 0
                  ? "Nenhum modelo carregado ainda."
                  : "Nenhum modelo com esses filtros"
              ),
              h(
                "div",
                { style: { display: "flex", gap: "8px", flexWrap: "wrap", justifyContent: "center" } },
                filtersActive &&
                  h(
                    "button",
                    {
                      type: "button",
                      className: "nm-btn",
                      "data-empty-clear-filters": "true",
                      onClick: handleClearFilters,
                    },
                    "Limpar filtros"
                  ),
                prepared.disabledCount > 0 &&
                  filters.state === "active" &&
                  h(
                    "button",
                    {
                      type: "button",
                      className: "nm-btn",
                      "data-empty-show-disabled": "true",
                      onClick: () => updateFilter("state", "all"),
                    },
                    "Mostrar desativados"
                  ),
                prepared.totalCatalogCount === 0 &&
                  props.onPullModels &&
                  h(
                    "button",
                    {
                      type: "button",
                      className: "nm-btn",
                      "data-variant": "primary",
                      onClick: () => void props.onPullModels?.(),
                    },
                    "Atualizar catálogo"
                  )
              )
            )
          : paginatedRows.map((row: PreparedModelRow) => {
              const rowProps: ModelRowProps = {
                row,
                confirmAction:
                  pendingRowConfirm && pendingRowConfirm.modelId === row.id
                    ? pendingRowConfirm.action
                    : null,
                hostIcons,
                hostUI: props.hostUI,
                onTest: stableCallbacks.onTest,
                onQualify: stableCallbacks.onQualify,
                onSetAccessMode: stableCallbacks.onSetAccessMode,
                onRequestConfirm: stableCallbacks.onRequestConfirm,
                onCancelConfirm: stableCallbacks.onCancelConfirm,
                onAcceptConfirm: stableCallbacks.onAcceptConfirm,
                onToggleEnable: stableCallbacks.onToggleEnable,
              };
              return hasReactMemo ? h(ModelRow, { key: row.id, ...rowProps }) : ModelRowImpl(rowProps);
            }),

        // Barra de paginação client-side ("Mostrando 1–25 de 32" + 25/50/100 + páginas)
        renderPaginationBar(React, {
          pagination,
          onPageChange: (page) => setCurrentPage(page),
          onPageSizeChange: (sz) => updateFilter("pageSize", sz),
        }),

        // Rodapé de desativados ocultos / exibidos ao final
        showDisabledFooter &&
          h(
            "div",
            { className: "nm-models-footer", "data-models-disabled-footer": "true" },
            h("span", { className: "nm-num" }, hiddenNotice.text),
            h(
              "button",
              {
                type: "button",
                className: "nm-models-linkbtn",
                "data-models-toggle-disabled": "true",
                onClick: () =>
                  updateFilter("state", filters.state === "all" ? "active" : "all"),
              },
              hiddenNotice.actionLabel
            )
          )
      ),

      telemetryNote &&
        h("div", { className: "nm-models-source-note" }, telemetryNote)
    );
  };
}
