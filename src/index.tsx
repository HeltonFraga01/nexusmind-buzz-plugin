import type { Context } from "@buzz/author";
import {
  DECISION_CONTEXT_MAX_CHARS,
  sliceDecisionContext,
  selectBestModelByTier,
  applyBestModelToAgent,
  createNexusMindDecisionProvider,
  scoreModelForTier,
  isUnsupportedAgentModel,
} from "./services/smart-router";
import {
  buildCanonicalModelKey,
  buildModelRankingSnapshot,
  canonicalizeModelId,
  extractNormalizedModelSlug,
  loadGatewayUsageByModel,
  loadSavedRoutingPolicy,
  persistModelRankingSnapshot,
  type RankingTier,
} from "./services/model-ranking";
import {
  createModelRankingTabComponent,
  sanitizeDisplayModelName,
  ROUTING_RANKING_CSS,
} from "./components/ModelRankingTab";
import {
  createNexusMindAgentsTabComponent,
  countBuzzAgentsFromSnapshot,
  loadAgentUsage30dFromMcp,
  type AgentUsage30dMetric,
} from "./components/NexusMindAgentsTab";
import { createAutopilotFailoverTabComponent } from "./components/AutopilotFailoverTab";
import { createLocalRouterTabComponent } from "./components/LocalRouterTab";
import { createQualityTabComponent, resolveAggregateStatus } from "./views/QualityTab";
import { createRoutingTabComponent, renderRoutingSubnav, ROUTING_SUBSECTIONS, type RoutingSubsection } from "./views/RoutingTab";
import { createOverviewTabComponent, OVERVIEW_TAB_CSS, OVERVIEW_SEMANTIC_COLORS } from "./views/OverviewTab";
import {
  createModelsTabComponent,
  MODELS_TAB_CSS,
  MODELS_TAB_BULK_ACTIONS,
  MODELS_FILTERS_STORAGE_KEY,
  MODELS_METRICS_CACHE_TTL_MS,
  MODELS_SORT_OPTIONS,
  DEFAULT_MODELS_FILTER_STATE,
  sanitizeModelsFilterState,
  hasActiveModelsFilters,
  countActiveSecondaryFacets,
  getModelsMetricsCacheEntry,
  setModelsMetricsCacheEntry,
  clearModelsMetricsCache,
  resolveModelCostPerMillionUsd,
  classifyModelCostBucket,
  resolveModelQualityInfo,
  prepareModelsList,
  formatModelUsageSubtext,
  formatModelSpend30dPtBr,
  formatModelCostPerMillionPtBr,
  formatModelLatencyP50PtBr,
  formatHiddenDisabledNotice,
  resolveModelRowStatus,
  resolveShortGroupLabel,
  countAgentsByModelFromSnapshot,
  countActiveCatalogModels,
} from "./views/ModelsTab";
import {
  loadOverviewData,
  readCachedOverviewSnapshot,
  writeCachedOverviewSnapshot,
  normalizeTrendPoints,
  computeAverageDailySpend,
  computeBalanceRunway,
  computeTodayDeltaVsAverage,
  aggregateMoneyDistribution,
  buildGroupHealthRows,
  wrapHostContextForChannelMonitor,
  formatBlockErrorMessage,
  formatCurrencyPtBr,
  formatCompactTokensPtBr,
  formatIntegerPtBr,
  formatLatencyPtBr,
  formatPercentPtBr,
  formatDayMonthLongPtBr,
} from "./services/overview-data";
import {
  createUsageTabComponent,
  USAGE_PERIOD_OPTIONS,
  ALL_USAGE_TREND_METRICS,
  toggleUsageTrendMetric,
  resolveLocalTimezone,
  resolveUsagePeriodRange,
  resolvePreviousUsagePeriodRange,
  computePeriodDelta,
  formatUsageNumber,
  formatUsagePluralWord,
  formatUsageCountPtBr,
  formatUsageTokens,
  formatUsageCostUsd,
  formatUsageDurationMs,
  formatUsageDateTimeShort,
  formatUsagePeriodLabelPtBr,
  formatUsageErrorTag,
  mapResourceStateToDataAge,
  computeCostBarValue,
  groupUsageErrorsByStatus,
  mergeApiKeysWithUsage,
  extractTrendPoints,
  extractModelStats,
  readCachedUsageTabBundle,
  fetchUsageAboveFold,
  fetchUsageBelowFold,
  fetchUsageAboveFoldViaMcp,
  fetchUsageBelowFoldViaMcp,
  fetchUsageTabBundle,
  fetchUsageTabBundleViaMcp,
} from "./views/UsageTab";
import {
  CHANNEL_MONITOR_DEFAULT_BASE_URL,
  CHANNEL_MONITOR_CACHE_PREFIX,
  CHANNEL_MONITOR_RANGES,
  buildChannelMonitorQuery,
  fetchChannelMonitorDimensions,
  fetchChannelMonitorSnapshot,
  fetchChannelMonitorModels,
  fetchChannelMonitorMatrix,
  fetchChannelMonitorErrors,
  fetchChannelMonitorBundle,
  rateToPercent,
  formatAvailabilityPct,
  formatErrorRatePct,
  formatLatencyMs,
  formatRelativeAge,
  mergeModelsWithQualityBench,
  formatMatrixChannelLabel,
  buildChannelModelMatrixGrid,
} from "./services/channel-monitor";
import {
  formatDiscoveryTlsError,
  formatQuarantineRemaining,
  getRouterHealth,
  getRouterMetrics,
  qualifyModelForTier,
  quarantineRouterModels,
  registerRouterProviderViaPlugin,
  releaseRouterQuarantine,
  resetRouterCircuits,
  runRouterDiscoveryEval,
  testRouterTier,
  type RouterQuarantineInfo,
} from "./services/local-router";
import { NEXUSMIND_THEME_CSS, SEMANTIC_HEX_ALLOWLIST } from "./styles/nexusmind-theme";
import {
  HOST_UI_AUDIT,
  resolveHostUI,
  renderAppShell,
  deriveGatewayHealth,
  renderGatewayHealthPill,
  NEXUSMIND_RECHARGE_URL,
  DEFAULT_WORKSPACE_SECTION,
  formatUsdPtBr,
  buildV3ShellTabs,
  renderKpiTile,
  renderSparkline,
  renderAreaChart,
  createTrendAreaChartComponent,
  createTrendMultiplesChartComponent,
  nextTrendGradientId,
  renderBarList,
  renderMetricChip,
  renderStatusBorder,
  renderDataAge,
  renderEmptyState,
  renderSkeleton,
  createDevShowcaseTabComponent,
  isDevShowcaseEnabled,
  detectHostBrandIcons,
  getCachedOfficialBrandSvg,
  resolveBrandFromModelOrPlatform,
  renderBrandIcon,
  BRAND_DISPLAY_NAMES,
  OFFICIAL_ARTWORK,
  type OfficialArtworkRenderer,
  ICON_ACTION_CSS,
  renderIconAction,
  renderIconActionGroup,
  FILTER_BAR_CSS,
  FILTER_SEARCH_DEBOUNCE_MS,
  DEFAULT_PAGE_SIZE,
  PAGE_SIZE_OPTIONS,
  computePagination,
  buildVisiblePageNumbers,
  loadPersistedFilters,
  savePersistedFilters,
  renderFilterBar,
  renderPaginationBar,
  type AppShellTab,
  type WorkspaceSection,
  type GatewayHealthState,
  type GatewayHealthInfo,
  type DeriveGatewayHealthInput,
} from "./ui";
import {
  type ModelAccessMode,
  type VipPolicyConfig,
  VIP_TIER_GROUP_MAP,
  applyQuickVipPreset,
  applyVipLaddersToControlPlane,
  extractVipLaddersFromControlPlane,
  getModelAccessMode,
  isVipAgent,
  loadVipLaddersFromControlPlane,
  loadVipPolicy,
  parseVipLadderInput,
  saveVipLadderToControlPlane,
  saveVipPolicy,
  setModelAccessMode,
  toggleVipAgent,
} from "./services/vip-policy";
import {
  type QualityProbeResult,
  LOCAL_ROUTER_BASE_URL,
  classifyGatewayError,
  extractHttpStatusFromText,
  formatTelemetryErrorCause,
  isLocalRouterTierModel,
  loadSavedQualityBench,
  resolveQualityProbeEndpoint,
  runBatchQualityBench,
  runModelQualityProbe,
} from "./services/quality-bench";
import {
  type AutopilotConfig,
  type FailoverEvent,
  type QuarantineEntry,
  executeAgentFailover,
  formatFailoverErrorDisplay,
  loadAutopilotConfig,
  loadFailoverLog,
  loadQuarantines,
  pickFailoverCandidate,
  quarantineModel,
  releaseQuarantine,
  saveAutopilotConfig,
  scanLiveAgentErrors,
} from "./services/agentic-failover";
import {
  NEXUSMIND_API_BASE_URL,
  NEXUSMIND_MCP_ENDPOINT,
  NEXUSMIND_CACHE_PREFIX,
  isMcpToken,
  unwrapApiEnvelope,
  formatDataAge,
  formatResourceStatusLabel,
  createInitialResourceState,
  createNexusMindApiClient,
  type ResourceState,
  type UserProfileDto,
  type UserDashboardStatsDto,
} from "./services/nexusmind-api";
import {
  NEXUSMIND_MCP_API_URL,
  MCP_SESSION_EXPIRED_MESSAGE,
  MCP_EMPTY_HEALTH_MESSAGE,
  normalizeMcpErrorMessage,
  isMcpUnauthorizedError,
  isMcpToolNotFoundError,
  shouldUseMcp,
  parseMcpToolResponse,
  enumerateDateRange,
  getTodayDateKey,
  buildDailyUsageCacheKey,
  readCachedDailyUsageCurve,
  seedCachedDailyUsageCurve,
  runWithConcurrencyLimit,
  aggregateUsageLogsByModel,
  aggregateUsageLogsByGroup,
  aggregateUsageLogsByApiKey,
  formatTruncationNotice,
  createNexusMindMcpClient,
  loadLocalGroupHealth,
} from "./services/nexusmind-mcp";

import {
  type AgentUsageSummary,
  type LatencyPercentiles,
  type TokenBreakdown,
  type UsageByAgentReport,
  type UsageByAgentTotals,
  type UsageLogEntry,
  SESSION_ID_PREFIX,
  UNATTRIBUTED_AGENT,
  aggregateUsageByAgent,
  computePercentile,
  extractAgentFromSessionId,
  isUsageLogError,
} from "./services/usage-by-agent";
import {
  GATEWAY_OPENAI_BASE_URL,
  GATEWAY_ANTHROPIC_BASE_URL,
  GATEWAY_GEMINI_NATIVE_BASE_URL,
  PLATFORM_PRESENTATION_MAP,
  normalizePlatformKey,
  slugifyGroupSegment,
  getPlatformPresentation,
  deriveProviderIdForGroup,
  formatRateMultiplier,
  isUsableApiKeySecret,
  buildAccountGroupsFromApi,
  getOfflineFallbackGroups,
  accountGroupsToMap,
  loadAccountGroups,
  buildDynamicSyncProviders,
  type AccountGroup,
  type PlatformPresentation,
  type PlatformLogoKey,
  type DynamicSyncProviderSpec,
  type PiApiKind,
} from "./services/account-groups";
import {
  CATALOG_SCHEMA_VERSION,
  LOCAL_ROUTER_PROVIDER_ID,
  LOCAL_ROUTER_DEFAULT_BASE_URL,
  VIRTUAL_TIER_SPECS,
  classifyModelType,
  isChatCatalogModel,
  buildAuthEnvVars,
  resolvePiApiAndBaseUrl,
  resolveModelApiOverride,
  buildThinkingLevelMapFromMetadata,
  buildRealPiCatalogModel,
  buildVirtualTierEntries,
  buildRouterCatalogProvider,
  buildPiCatalog,
  buildGooseProviderConfigs,
  getGroupCatalog,
  type PiCatalogModelType,
  type ThinkingLevelKey,
  type PiCatalogModelCost,
  type PiCatalogModel,
  type PiCatalogProvider,
  type PiCatalogV1,
  type PiCatalogV11,
  type CatalogWarning,
  type RawGatewayModelItem,
  type ChannelModelPricingDto,
  type TierCatalogEntry,
  type GroupCatalogEntry,
  type GroupCatalogResult,
  type GooseModelEntry,
  type GooseProviderConfig,
} from "./services/pi-catalog";
import {
  OAUTH_TOKEN_URL,
  PROACTIVE_REFRESH_MARGIN_SEC,
  DEFAULT_TOKEN_LIFETIME_SEC,
  SESSION_EXPIRED_MESSAGE,
  DEFAULT_ACCOUNT_LABEL,
  SESSION_FILE_PATHS,
  readPrivateSessionFile,
  writePrivateSessionData,
  loadPersistedAccountToken,
  extractAccountIdentity,
  resolveAccountDisplayLabel,
  createAccountSessionManager,
  getAccountSessionManager,
  resetAccountSessionManager,
  type AccountSessionIdentity,
  type AccountTokenResult,
  type AccountSessionManager,
} from "./services/account-session";
import {
  MODEL_CATALOG_STORAGE_KEY,
  CATALOG_STALE_MS,
  CATALOG_POLL_INTERVAL_MS,
  MISSING_LOCAL_SECRET_WARNING,
  PI_RESTART_NOTICE,
  createModelCatalogService,
  createDefaultTargetWriter,
  computeCatalogHash,
  computeCatalogDiff,
  formatCatalogDiffBanner,
  buildPiCatalogJson,
  buildGooseProvidersPayload,
  normalizeMcpCatalogPayload,
  catalogGroupsToAccountGroups,
  groupsWithModels,
  modelsByGroup,
  priceOf,
  getActiveCatalogSnapshot,
  setActiveCatalogSnapshot,
  type ModelCatalogSnapshot,
  type ModelCatalogDiff,
  type CatalogGroupEntry,
  type CatalogModelEntry,
  type CatalogModelPrice,
  type CatalogSyncResult,
  type ModelCatalogService,
} from "./services/model-catalog";
import {
  REVEAL_UNSUPPORTED_UI_WARNING,
  PERSIST_GROUP_SECRETS_PY,
  isKeyRevokedOrInactiveError,
  extractActiveGroupSecrets,
  diffNewLocalSecrets,
  persistLocalGroupSecrets,
  syncAccountGroupKeysViaMcp,
  createAndPersistGroupKey,
  type GroupKeyTarget,
  type ActiveGroupDescriptor,
  type ActiveGroupsFilter,
  type McpGroupKeyClient,
  type SyncGroupKeysViaMcpResult,
  type PersistSecretsResult,
  type CreateGroupKeyResult,
} from "./services/group-keys-sync";
export { inferCanonicalGroupForModel } from "./services/model-ranking";

export {
  DECISION_CONTEXT_MAX_CHARS,
  sliceDecisionContext,
  selectBestModelByTier,
  applyBestModelToAgent,
  createNexusMindDecisionProvider,
  scoreModelForTier,
  buildCanonicalModelKey,
  buildModelRankingSnapshot,
  canonicalizeModelId,
  extractNormalizedModelSlug,
  loadGatewayUsageByModel,
  persistModelRankingSnapshot,
  NEXUSMIND_THEME_CSS,
  SEMANTIC_HEX_ALLOWLIST,
  HOST_UI_AUDIT,
  resolveHostUI,
  renderAppShell,
  deriveGatewayHealth,
  renderGatewayHealthPill,
  NEXUSMIND_RECHARGE_URL,
  DEFAULT_WORKSPACE_SECTION,
  formatUsdPtBr,
  buildV3ShellTabs,
  type WorkspaceSection,
  type GatewayHealthState,
  type GatewayHealthInfo,
  type DeriveGatewayHealthInput,
  renderKpiTile,
  renderSparkline,
  renderAreaChart,
  createTrendAreaChartComponent,
  createTrendMultiplesChartComponent,
  nextTrendGradientId,
  renderBarList,
  renderMetricChip,
  renderStatusBorder,
  renderDataAge,
  renderEmptyState,
  renderSkeleton,
  createDevShowcaseTabComponent,
  isDevShowcaseEnabled,
  detectHostBrandIcons,
  getCachedOfficialBrandSvg,
  resolveBrandFromModelOrPlatform,
  renderBrandIcon,
  BRAND_DISPLAY_NAMES,
  OFFICIAL_ARTWORK,
  type OfficialArtworkRenderer,
  ICON_ACTION_CSS,
  renderIconAction,
  renderIconActionGroup,
  FILTER_BAR_CSS,
  FILTER_SEARCH_DEBOUNCE_MS,
  DEFAULT_PAGE_SIZE,
  PAGE_SIZE_OPTIONS,
  computePagination,
  buildVisiblePageNumbers,
  loadPersistedFilters,
  savePersistedFilters,
  renderFilterBar,
  renderPaginationBar,
  loadVipPolicy,
  saveVipPolicy,
  getModelAccessMode,
  setModelAccessMode,
  applyQuickVipPreset,
  isVipAgent,
  toggleVipAgent,
  VIP_TIER_GROUP_MAP,
  extractVipLaddersFromControlPlane,
  applyVipLaddersToControlPlane,
  parseVipLadderInput,
  loadVipLaddersFromControlPlane,
  saveVipLadderToControlPlane,
  LOCAL_ROUTER_BASE_URL,
  isLocalRouterTierModel,
  resolveQualityProbeEndpoint,
  extractHttpStatusFromText,
  formatTelemetryErrorCause,
  classifyGatewayError,
  runModelQualityProbe,
  runBatchQualityBench,
  quarantineModel,
  releaseQuarantine,
  loadQuarantines,
  pickFailoverCandidate,
  executeAgentFailover,
  formatFailoverErrorDisplay,
  scanLiveAgentErrors,
  NEXUSMIND_API_BASE_URL,
  NEXUSMIND_MCP_ENDPOINT,
  NEXUSMIND_CACHE_PREFIX,
  isMcpToken,
  unwrapApiEnvelope,
  formatDataAge,
  formatResourceStatusLabel,
  createInitialResourceState,
  createNexusMindApiClient,
  NEXUSMIND_MCP_API_URL,
  MCP_SESSION_EXPIRED_MESSAGE,
  MCP_EMPTY_HEALTH_MESSAGE,
  normalizeMcpErrorMessage,
  isMcpUnauthorizedError,
  isMcpToolNotFoundError,
  shouldUseMcp,
  parseMcpToolResponse,
  enumerateDateRange,
  getTodayDateKey,
  buildDailyUsageCacheKey,
  readCachedDailyUsageCurve,
  seedCachedDailyUsageCurve,
  runWithConcurrencyLimit,
  aggregateUsageLogsByModel,
  aggregateUsageLogsByGroup,
  aggregateUsageLogsByApiKey,
  formatTruncationNotice,
  createNexusMindMcpClient,
  loadLocalGroupHealth,
  SESSION_ID_PREFIX,
  UNATTRIBUTED_AGENT,
  extractAgentFromSessionId,
  computePercentile,
  isUsageLogError,
  aggregateUsageByAgent,
  type UsageLogEntry,
  type TokenBreakdown,
  type LatencyPercentiles,
  type AgentUsageSummary,
  type UsageByAgentTotals,
  type UsageByAgentReport,
  createOverviewTabComponent,
  OVERVIEW_TAB_CSS,
  OVERVIEW_SEMANTIC_COLORS,
  createNexusMindAgentsTabComponent,
  countBuzzAgentsFromSnapshot,
  loadAgentUsage30dFromMcp,
  type AgentUsage30dMetric,
  createModelsTabComponent,
  MODELS_TAB_CSS,
  MODELS_TAB_BULK_ACTIONS,
  MODELS_FILTERS_STORAGE_KEY,
  MODELS_METRICS_CACHE_TTL_MS,
  MODELS_SORT_OPTIONS,
  DEFAULT_MODELS_FILTER_STATE,
  sanitizeModelsFilterState,
  hasActiveModelsFilters,
  countActiveSecondaryFacets,
  getModelsMetricsCacheEntry,
  setModelsMetricsCacheEntry,
  clearModelsMetricsCache,
  resolveModelCostPerMillionUsd,
  classifyModelCostBucket,
  resolveModelQualityInfo,
  prepareModelsList,
  formatModelUsageSubtext,
  formatModelSpend30dPtBr,
  formatModelCostPerMillionPtBr,
  formatModelLatencyP50PtBr,
  formatHiddenDisabledNotice,
  resolveModelRowStatus,
  resolveShortGroupLabel,
  countAgentsByModelFromSnapshot,
  countActiveCatalogModels,
  loadOverviewData,
  readCachedOverviewSnapshot,
  writeCachedOverviewSnapshot,
  normalizeTrendPoints,
  computeAverageDailySpend,
  computeBalanceRunway,
  computeTodayDeltaVsAverage,
  aggregateMoneyDistribution,
  buildGroupHealthRows,
  wrapHostContextForChannelMonitor,
  formatBlockErrorMessage,
  formatCurrencyPtBr,
  formatCompactTokensPtBr,
  formatIntegerPtBr,
  formatLatencyPtBr,
  formatPercentPtBr,
  formatDayMonthLongPtBr,
  createQualityTabComponent,
  resolveAggregateStatus,
  createRoutingTabComponent,
  createModelRankingTabComponent,
  sanitizeDisplayModelName,
  ROUTING_RANKING_CSS,
  createLocalRouterTabComponent,
  formatDiscoveryTlsError,
  runRouterDiscoveryEval,
  createAutopilotFailoverTabComponent,
  renderRoutingSubnav,
  ROUTING_SUBSECTIONS,
  type RoutingSubsection,
  createUsageTabComponent,
  USAGE_PERIOD_OPTIONS,
  ALL_USAGE_TREND_METRICS,
  toggleUsageTrendMetric,
  resolveLocalTimezone,
  resolveUsagePeriodRange,
  resolvePreviousUsagePeriodRange,
  computePeriodDelta,
  formatUsageNumber,
  formatUsagePluralWord,
  formatUsageCountPtBr,
  formatUsageTokens,
  formatUsageCostUsd,
  formatUsageDurationMs,
  formatUsageDateTimeShort,
  formatUsagePeriodLabelPtBr,
  formatUsageErrorTag,
  mapResourceStateToDataAge,
  computeCostBarValue,
  groupUsageErrorsByStatus,
  mergeApiKeysWithUsage,
  extractTrendPoints,
  extractModelStats,
  readCachedUsageTabBundle,
  fetchUsageAboveFold,
  fetchUsageBelowFold,
  fetchUsageAboveFoldViaMcp,
  fetchUsageBelowFoldViaMcp,
  fetchUsageTabBundle,
  fetchUsageTabBundleViaMcp,
  CHANNEL_MONITOR_DEFAULT_BASE_URL,
  CHANNEL_MONITOR_CACHE_PREFIX,
  CHANNEL_MONITOR_RANGES,
  buildChannelMonitorQuery,
  fetchChannelMonitorDimensions,
  fetchChannelMonitorSnapshot,
  fetchChannelMonitorModels,
  fetchChannelMonitorMatrix,
  fetchChannelMonitorErrors,
  fetchChannelMonitorBundle,
  rateToPercent,
  formatAvailabilityPct,
  formatErrorRatePct,
  formatLatencyMs,
  formatRelativeAge,
  mergeModelsWithQualityBench,
  formatMatrixChannelLabel,
  buildChannelModelMatrixGrid,
  GATEWAY_OPENAI_BASE_URL,
  GATEWAY_ANTHROPIC_BASE_URL,
  GATEWAY_GEMINI_NATIVE_BASE_URL,
  PLATFORM_PRESENTATION_MAP,
  normalizePlatformKey,
  slugifyGroupSegment,
  getPlatformPresentation,
  deriveProviderIdForGroup,
  formatRateMultiplier,
  isUsableApiKeySecret,
  buildAccountGroupsFromApi,
  getOfflineFallbackGroups,
  accountGroupsToMap,
  loadAccountGroups,
  buildDynamicSyncProviders,
  type AccountGroup,
  type PlatformPresentation,
  type PlatformLogoKey,
  type DynamicSyncProviderSpec,
  type PiApiKind,
  CATALOG_SCHEMA_VERSION,
  LOCAL_ROUTER_PROVIDER_ID,
  LOCAL_ROUTER_DEFAULT_BASE_URL,
  VIRTUAL_TIER_SPECS,
  classifyModelType,
  isChatCatalogModel,
  buildAuthEnvVars,
  resolvePiApiAndBaseUrl,
  resolveModelApiOverride,
  buildThinkingLevelMapFromMetadata,
  buildRealPiCatalogModel,
  buildVirtualTierEntries,
  buildRouterCatalogProvider,
  buildPiCatalog,
  buildGooseProviderConfigs,
  getGroupCatalog,
  type PiCatalogModelType,
  type ThinkingLevelKey,
  type PiCatalogModelCost,
  type PiCatalogModel,
  type PiCatalogProvider,
  type PiCatalogV1,
  type PiCatalogV11,
  type CatalogWarning,
  type RawGatewayModelItem,
  type ChannelModelPricingDto,
  type TierCatalogEntry,
  type GroupCatalogEntry,
  type GroupCatalogResult,
  type GooseModelEntry,
  type GooseProviderConfig,
  OAUTH_TOKEN_URL,
  PROACTIVE_REFRESH_MARGIN_SEC,
  DEFAULT_TOKEN_LIFETIME_SEC,
  SESSION_EXPIRED_MESSAGE,
  DEFAULT_ACCOUNT_LABEL,
  SESSION_FILE_PATHS,
  readPrivateSessionFile,
  writePrivateSessionData,
  loadPersistedAccountToken,
  extractAccountIdentity,
  resolveAccountDisplayLabel,
  createAccountSessionManager,
  getAccountSessionManager,
  resetAccountSessionManager,
  type AccountSessionIdentity,
  type AccountTokenResult,
  type AccountSessionManager,
  MODEL_CATALOG_STORAGE_KEY,
  CATALOG_STALE_MS,
  CATALOG_POLL_INTERVAL_MS,
  MISSING_LOCAL_SECRET_WARNING,
  PI_RESTART_NOTICE,
  createModelCatalogService,
  createDefaultTargetWriter,
  computeCatalogHash,
  computeCatalogDiff,
  formatCatalogDiffBanner,
  buildPiCatalogJson,
  buildGooseProvidersPayload,
  normalizeMcpCatalogPayload,
  catalogGroupsToAccountGroups,
  groupsWithModels,
  modelsByGroup,
  priceOf,
  getActiveCatalogSnapshot,
  setActiveCatalogSnapshot,
  type ModelCatalogSnapshot,
  type ModelCatalogDiff,
  type CatalogGroupEntry,
  type CatalogModelEntry,
  type CatalogModelPrice,
  type CatalogSyncResult,
  type ModelCatalogService,
  REVEAL_UNSUPPORTED_UI_WARNING,
  PERSIST_GROUP_SECRETS_PY,
  isKeyRevokedOrInactiveError,
  extractActiveGroupSecrets,
  diffNewLocalSecrets,
  persistLocalGroupSecrets,
  syncAccountGroupKeysViaMcp,
  createAndPersistGroupKey,
  type GroupKeyTarget,
  type ActiveGroupDescriptor,
  type ActiveGroupsFilter,
  type McpGroupKeyClient,
  type SyncGroupKeysViaMcpResult,
  type PersistSecretsResult,
  type CreateGroupKeyResult,
};

export const GOOSE_MAX_MODELS_PER_GROUP: number | null = null;

export function selectTopGooseModelsByGroup(params: {
  groupModelsMap: Record<string, string[]>;
  groups?: Record<string, any>;
  catalogModels?: any[];
  usageByModel?: Record<string, any>;
  usageSampleSize?: number;
  liveProbes?: Record<string, { status: string; latency?: number; errorMsg?: string }>;
  limit?: number | null;
}): Record<string, string[]> {
  const rawLimit = params.limit !== undefined ? params.limit : GOOSE_MAX_MODELS_PER_GROUP;
  const limit = typeof rawLimit === "number" && rawLimit > 0 ? Math.max(1, rawLimit) : null;
  const usageByModel = params.usageByModel || {};
  const liveProbes = params.liveProbes || {};
  const policy = loadSavedRoutingPolicy();
  const effectiveGroups = params.groups && Object.keys(params.groups).length > 0 ? params.groups : getActiveGroupsMap();

  const normalizedProbes: Record<string, { status: "ok" | "error"; latency?: number; errorMsg?: string }> = {};
  for (const [mid, p] of Object.entries(liveProbes)) {
    if (p?.status === "ok" || p?.status === "error") {
      normalizedProbes[mid] = { status: p.status, latency: p.latency, errorMsg: p.errorMsg };
    }
  }

  const snap = buildModelRankingSnapshot({
    catalogModels: params.catalogModels || [],
    groups: effectiveGroups as any,
    usageByModel,
    usageSampleSize: params.usageSampleSize || 0,
    liveProbes: normalizedProbes,
    tier: "geral",
    avoidFree: !policy.forceFree,
    policy,
  });

  const rankScoreByModel = new Map<string, number>();
  const callsByModel = new Map<string, number>();
  for (const row of snap.models || []) {
    if (row?.model) {
      rankScoreByModel.set(row.model, typeof row.score === "number" ? row.score : 0);
      callsByModel.set(row.model, typeof row.calls === "number" ? row.calls : 0);
    }
  }

  const out: Record<string, string[]> = {};
  for (const [pid, rawList] of Object.entries(params.groupModelsMap)) {
    const unique = Array.from(new Set((rawList || []).filter(Boolean)));
    const defModel = (effectiveGroups as Record<string, any>)[pid]?.defaultModel;

    const scored = unique.map((mid) => {
      const low = mid.toLowerCase();
      const probe = normalizedProbes[mid];
      const calls = callsByModel.get(mid) ?? Number(usageByModel[mid]?.calls || 0);
      const fallbackScore = scoreModelForTier(mid, "tier2_balanced");
      const baseRank = rankScoreByModel.get(mid) ?? (fallbackScore.capability + fallbackScore.tierMatch);
      const isFree = low.includes(":free") || low.includes("-free") || low.endsWith("free");

      let priority = baseRank;
      if (defModel && mid === defModel) priority += 80;
      if (probe?.status === "ok") priority += 200;
      else if (probe?.status === "error") priority -= 150;
      if (calls > 0) priority += Math.min(60, Math.log10(calls + 1) * 20);
      if (isFree && !policy.forceFree) priority -= 40;

      return { mid, priority, calls };
    });

    scored.sort((a, b) => {
      if (b.priority !== a.priority) return b.priority - a.priority;
      if (b.calls !== a.calls) return b.calls - a.calls;
      return a.mid.localeCompare(b.mid);
    });

    out[pid] = (limit ? scored.slice(0, limit) : scored).map((s) => s.mid);
  }
  return out;
}

// Sessão privada OAuth/MCP gerenciada em src/services/account-session.ts (T175)

export const GOOSE_SECRETS_MERGE_PY = `
def _parse_yaml_scalar(raw_val):
    s = raw_val.strip()
    if not s:
        return ""
    if s[0] == '"':
        out = []
        esc = False
        for ch in s[1:]:
            if esc:
                out.append(ch)
                esc = False
            elif ch == '\\\\':
                esc = True
            elif ch == '"':
                break
            else:
                out.append(ch)
        return "".join(out)
    if s[0] == "'":
        end = s.find("'", 1)
        return s[1:end] if end != -1 else s[1:]
    idx = s.find(" #")
    if idx != -1:
        s = s[:idx].rstrip()
    return s

def _format_yaml_value(val):
    s = str(val)
    needs_quote = any(c in s for c in ["#", ":", "'", '"', "\\n", "\\r"]) or s.startswith((" ", "-", "?", "!", "*", "&", "{", "[")) or s.endswith(" ")
    return json.dumps(s, ensure_ascii=False) if needs_quote else s

def merge_goose_secrets(path, updates):
    try:
        import yaml
        data = {}
        if os.path.exists(path):
            with open(path, "r", encoding="utf-8") as f:
                loaded = yaml.safe_load(f)
            if isinstance(loaded, dict):
                data = loaded
        for k, v in updates.items():
            if v:
                data[k] = v
        dumped = yaml.safe_dump(data, sort_keys=False, default_flow_style=False, allow_unicode=True)
        write_private(path, dumped)
        return {str(k): str(v) for k, v in data.items() if v is not None}
    except Exception:
        # Fallback preservando comentários, linhas desconhecidas, aspas e '#' em valores
        raw_lines = []
        if os.path.exists(path):
            with open(path, "r", encoding="utf-8") as f:
                raw_lines = f.readlines()
        parsed = {}
        seen = set()
        out_lines = []
        for line in raw_lines:
            stripped = line.strip()
            if not stripped or stripped.startswith("#"): 
                out_lines.append(line)
                continue
            if ":" in line:
                k_part, v_part = line.split(":", 1)
                k = k_part.strip()
                if k and not k.startswith("-") and " " not in k:
                    if k in updates and updates[k]:
                        out_lines.append(f"{k}: {_format_yaml_value(updates[k])}\\n")
                        parsed[k] = str(updates[k])
                        seen.add(k)
                    else:
                        out_lines.append(line)
                        parsed[k] = _parse_yaml_scalar(v_part)
                        seen.add(k)
                    continue
            out_lines.append(line)
        for k, v in updates.items():
            if v and k not in seen:
                if out_lines and not out_lines[-1].endswith("\\n"):
                    out_lines[-1] = out_lines[-1] + "\\n"
                out_lines.append(f"{k}: {_format_yaml_value(v)}\\n")
                parsed[k] = str(v)
        write_private(path, "".join(out_lines))
        return parsed
`;

// ─────────────────────────────────────────────────────────────────────────────
// OFFICIAL BRAND SVGS & MINIMALIST BUZZ UI ICONS (ZERO EMOJIS)
// ─────────────────────────────────────────────────────────────────────────────
const SVG_ICONS = {
  // Official Brand Logos
  openai: (props: any = {}) =>
    props.h("svg", { viewBox: "0 0 24 24", fill: "currentColor", width: 18, height: 18, ...props },
      props.h("path", {
        d: "M22.28 12.06a5.53 5.53 0 0 0-.47-2.92 5.58 5.58 0 0 0-3.32-2.88 5.6 5.6 0 0 0-1.63-.24 5.57 5.57 0 0 0-4.04 1.76l-.42.48-1.78-1.03a5.57 5.57 0 0 0-5.74.52 5.57 5.57 0 0 0-2.3 4.88 5.54 5.54 0 0 0 .46 2.92 5.57 5.57 0 0 0 3.32 2.88c.52.16 1.07.24 1.63.24a5.58 5.58 0 0 0 4.04-1.76l.42-.48 1.78 1.03a5.57 5.57 0 0 0 5.74-.52 5.58 5.58 0 0 0 2.3-4.89zM12 13.5a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3z"
      })
    ),
  claude: (props: any = {}) =>
    props.h("svg", { viewBox: "0 0 24 24", fill: "currentColor", width: 18, height: 18, ...props },
      props.h("path", {
        d: "M13.5 2h-3l-.8 7.2L3.5 6 2 8.6l6.6 3.4L2 15.4 3.5 18l6.2-3.2.8 7.2h3l.8-7.2 6.2 3.2 1.5-2.6-6.6-3.4 6.6-3.4-1.5-2.6-6.2 3.2-.8-7.2z"
      })
    ),
  gemini: (props: any = {}) =>
    props.h("svg", { viewBox: "0 0 24 24", fill: "currentColor", width: 18, height: 18, ...props },
      props.h("path", {
        d: "M12 2C12 7.52 7.52 12 2 12c5.48 0 10 4.48 10 10 0-5.52 4.48-10 10-10-5.52 0-10-4.48-10-10z"
      })
    ),
  grok: (props: any = {}) =>
    props.h("svg", { viewBox: "0 0 24 24", fill: "currentColor", width: 18, height: 18, ...props },
      props.h("path", {
        d: "M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"
      })
    ),
  generic: (props: any = {}) =>
    props.h("svg", { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.75, strokeLinecap: "round", strokeLinejoin: "round", width: 18, height: 18, ...props },
      props.h("polygon", { points: "12 2 2 7 12 12 22 7 12 2" }),
      props.h("polyline", { points: "2 17 12 22 22 17" }),
      props.h("polyline", { points: "2 12 12 17 22 12" })
    ),

  // Minimalist Functional Icons (Buzz UI Standard)
  dashboard: (props: any = {}) =>
    props.h("svg", { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.75, strokeLinecap: "round", strokeLinejoin: "round", width: 16, height: 16, ...props },
      props.h("rect", { x: 3, y: 3, width: 7, height: 7, rx: 1 }),
      props.h("rect", { x: 14, y: 3, width: 7, height: 7, rx: 1 }),
      props.h("rect", { x: 14, y: 14, width: 7, height: 7, rx: 1 }),
      props.h("rect", { x: 3, y: 14, width: 7, height: 7, rx: 1 })
    ),
  sync: (props: any = {}) =>
    props.h("svg", { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.75, strokeLinecap: "round", strokeLinejoin: "round", width: 16, height: 16, ...props },
      props.h("path", { d: "M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.67" })
    ),
  pull: (props: any = {}) =>
    props.h("svg", { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.75, strokeLinecap: "round", strokeLinejoin: "round", width: 16, height: 16, ...props },
      props.h("path", { d: "M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" }),
      props.h("polyline", { points: "7 10 12 15 17 10" }),
      props.h("line", { x1: 12, y1: 15, x2: 12, y2: 3 })
    ),
  search: (props: any = {}) =>
    props.h("svg", { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.75, strokeLinecap: "round", strokeLinejoin: "round", width: 16, height: 16, ...props },
      props.h("circle", { cx: 11, cy: 11, r: 8 }),
      props.h("line", { x1: 21, y1: 21, x2: 16.65, y2: 16.65 })
    ),
  check: (props: any = {}) =>
    props.h("svg", { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round", width: 14, height: 14, ...props },
      props.h("polyline", { points: "20 6 9 17 4 12" })
    ),
  cross: (props: any = {}) =>
    props.h("svg", { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round", width: 14, height: 14, ...props },
      props.h("line", { x1: 18, y1: 6, x2: 6, y2: 18 }),
      props.h("line", { x1: 6, y1: 6, x2: 18, y2: 18 })
    ),
  chevronLeft: (props: any = {}) =>
    props.h("svg", { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round", width: 16, height: 16, ...props },
      props.h("polyline", { points: "15 18 9 12 15 6" })
    ),
  chevronRight: (props: any = {}) =>
    props.h("svg", { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round", width: 16, height: 16, ...props },
      props.h("polyline", { points: "9 18 15 12 9 6" })
    ),
  external: (props: any = {}) =>
    props.h("svg", { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.75, strokeLinecap: "round", strokeLinejoin: "round", width: 14, height: 14, ...props },
      props.h("path", { d: "M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" }),
      props.h("polyline", { points: "15 3 21 3 21 9" }),
      props.h("line", { x1: 10, y1: 14, x2: 21, y2: 3 })
    ),
  copy: (props: any = {}) =>
    props.h("svg", { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.75, strokeLinecap: "round", strokeLinejoin: "round", width: 14, height: 14, ...props },
      props.h("rect", { x: 9, y: 9, width: 13, height: 13, rx: 2, ry: 2 }),
      props.h("path", { d: "M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" })
    ),
  plug: (props: any = {}) =>
    props.h("svg", { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.75, strokeLinecap: "round", strokeLinejoin: "round", width: 16, height: 16, ...props },
      props.h("path", { d: "M12 2v6m0 8v6M5 9h14M7 9v4a5 5 0 0 0 10 0V9" })
    ),
  shield: (props: any = {}) =>
    props.h("svg", { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.75, strokeLinecap: "round", strokeLinejoin: "round", width: 16, height: 16, ...props },
      props.h("path", { d: "M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" })
    ),
  pulse: (props: any = {}) =>
    props.h("svg", { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.75, strokeLinecap: "round", strokeLinejoin: "round", width: 16, height: 16, ...props },
      props.h("polyline", { points: "22 12 18 12 15 21 9 3 6 12 2 12" })
    ),
  wallet: (props: any = {}) =>
    props.h("svg", { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.75, strokeLinecap: "round", strokeLinejoin: "round", width: 16, height: 16, ...props },
      props.h("rect", { x: 2, y: 4, width: 20, height: 16, rx: 2 }),
      props.h("line", { x1: 2, y1: 10, x2: 22, y2: 10 })
    ),
  sparkles: (props: any = {}) =>
    props.h("svg", { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.75, strokeLinecap: "round", strokeLinejoin: "round", width: 14, height: 14, ...props },
      props.h("path", { d: "m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z" })
    ),
  user: (props: any = {}) =>
    props.h("svg", { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.75, strokeLinecap: "round", strokeLinejoin: "round", width: 15, height: 15, ...props },
      props.h("path", { d: "M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" }),
      props.h("circle", { cx: 12, cy: 7, r: 4 })
    ),
  filter: (props: any = {}) =>
    props.h("svg", { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.75, strokeLinecap: "round", strokeLinejoin: "round", width: 14, height: 14, ...props },
      props.h("polygon", { points: "22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" })
    ),
  power: (props: any = {}) =>
    props.h("svg", { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.75, strokeLinecap: "round", strokeLinejoin: "round", width: 14, height: 14, ...props },
      props.h("path", { d: "M18.36 6.64a9 9 0 1 1-12.73 0" }),
      props.h("line", { x1: 12, y1: 2, x2: 12, y2: 12 })
    ),
};

export const inject = ["react", "pages", "settingsCards", "host", "agents", "decisions", "navigation", "notifications", "shortcuts", "relay"];

// Ícone monocromático padrão Buzz com currentColor (branco inativo, preto quando selecionado)
const ICON =
  "data:image/svg+xml;base64," +
  btoa(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M5 18V6l14 12V6"/><circle cx="5" cy="6" r="1.5" fill="currentColor" stroke="none"/><circle cx="19" cy="18" r="1.5" fill="currentColor" stroke="none"/></svg>'
  );

// ─────────────────────────────────────────────────────────────────────────────
// GRUPOS CANÔNICOS (SEED DE COMPATIBILIDADE DERIVADO DE account-groups.ts — ZERO LISTA FIXA SEC-02/T212)
// ─────────────────────────────────────────────────────────────────────────────
export const CANONICAL_GROUPS: Record<string, any> = accountGroupsToMap(getOfflineFallbackGroups());

// ─────────────────────────────────────────────────────────────────────────────
// P0-KEYS-RUNTIME: chave de cada grupo lida em runtime de ~/.buzz/.pi/auth.json
// (fallback ~/.buzz/.pi/agent/auth.json) via ctx.host.readFile — zero hardcode (SEC-02/L-41).
// NUNCA logar o valor da chave; apenas o fato de estar vazia ou não.
// ─────────────────────────────────────────────────────────────────────────────
export const NEXUSMIND_AUTH_JSON_PATHS = [
  "~/.pi/agent/auth.json",
  "/Users/heltonfraga/.pi/agent/auth.json",
  "/Users/heltonfraga/.buzz/.pi/auth.json",
  "~/.buzz/.pi/auth.json",
  "/Users/heltonfraga/.buzz/.pi/agent/auth.json",
  "~/.buzz/.pi/agent/auth.json",
];

let _spawnedAuthCache: { ts: number; data: Record<string, any> } | null = null;

export async function resolveGroupKey(ctx: any, grupo: string): Promise<string> {
  if (!grupo) return "";
  if (typeof ctx?.host?.readFile === "function") {
    for (const p of NEXUSMIND_AUTH_JSON_PATHS) {
      try {
        const raw = await ctx.host.readFile(p);
        if (!raw) continue;
        const text = typeof raw === "string" ? raw : new TextDecoder().decode(raw);
        const data = JSON.parse(text);
        const entry = data?.[grupo];
        const key = entry && typeof entry.key === "string" ? entry.key : "";
        if (key) return key;
      } catch {}
    }
  }
  // Fallback via host.spawn("python") quando readFile não resolve ~/.buzz/.pi/auth.json no sandbox da WebView
  if (typeof ctx?.host?.spawn === "function") {
    try {
      const now = Date.now();
      if (!_spawnedAuthCache || now - _spawnedAuthCache.ts > 60_000) {
        const py = [
          "import os, json",
          "merged = {}",
          "pi_dir = os.path.expanduser(os.environ.get('PI_CODING_AGENT_DIR') or '~/.pi/agent')",
          "buzz_dir = os.path.expanduser(os.environ.get('ORGFY_BUZZ_DIR') or '~/.buzz')",
          "for p in [os.path.join(pi_dir, 'auth.json'), os.path.join(buzz_dir, '.pi', 'auth.json'), os.path.join(buzz_dir, '.pi', 'agent', 'auth.json')]:",
          "  if os.path.exists(p):",
          "    try:",
          "      data = json.loads(open(p, 'r', encoding='utf-8').read())",
          "      if isinstance(data, dict):",
          "        for k, v in data.items():",
          "          if k not in merged and isinstance(v, dict) and isinstance(v.get('key'), str) and v.get('key').strip():",
          "            merged[k] = v",
          "    except Exception: pass",
          "if merged: print(json.dumps(merged))",
        ].join("\n");
        let stdout = "";
        const proc = await ctx.host.spawn("python", {
          args: [py],
          onStdout: (chunk: string) => {
            stdout += chunk;
          },
        });
        await proc.exited;
        const parsed = stdout.trim() ? JSON.parse(stdout.trim()) : null;
        if (parsed && typeof parsed === "object") {
          _spawnedAuthCache = { ts: now, data: parsed };
        }
      }
      const entry = _spawnedAuthCache?.data?.[grupo];
      const key = entry && typeof entry.key === "string" ? entry.key : "";
      if (key) return key;
    } catch {}
  }
  return "";
}

// T158: registro dinâmico de grupos ativos da conta (substitui lista fixa em runtime).
let _liveAccountGroups: AccountGroup[] = getOfflineFallbackGroups();

export function getActiveAccountGroups(): AccountGroup[] {
  return _liveAccountGroups;
}

export function getActiveGroupsMap(): Record<string, AccountGroup> {
  return accountGroupsToMap(_liveAccountGroups);
}

export function setActiveAccountGroups(groups: AccountGroup[]): void {
  if (!Array.isArray(groups) || groups.length === 0) return;
  _liveAccountGroups = groups;
  for (const g of groups) {
    const canon = (CANONICAL_GROUPS as Record<string, any>)[g.id];
    if (canon && g.defaultKey) {
      canon.defaultKey = g.defaultKey;
    }
  }
}

export async function readAllLocalGroupKeys(ctx: any): Promise<Record<string, string>> {
  const out: Record<string, string> = {};
  if (typeof ctx?.host?.readFile === "function") {
    for (const p of NEXUSMIND_AUTH_JSON_PATHS) {
      try {
        const raw = await ctx.host.readFile(p);
        if (!raw) continue;
        const text = typeof raw === "string" ? raw : new TextDecoder().decode(raw);
        const data = JSON.parse(text);
        if (data && typeof data === "object") {
          for (const [k, v] of Object.entries(data)) {
            const key = v && typeof (v as any).key === "string" ? (v as any).key : "";
            if (key && !out[k]) out[k] = key;
          }
        }
      } catch {}
    }
  }
  if (typeof ctx?.host?.spawn === "function") {
    try {
      await resolveGroupKey(ctx, "nexusmind_openai");
      if (_spawnedAuthCache?.data) {
        for (const [k, v] of Object.entries(_spawnedAuthCache.data)) {
          const key = v && typeof (v as any).key === "string" ? (v as any).key : "";
          if (key && !out[k]) out[k] = key;
        }
      }
    } catch {}
  }
  return out;
}

// Hidrata chaves locais dos grupos ativos (e CANONICAL_GROUPS legado) em runtime.
export async function hydrateCanonicalGroupKeys(ctx: any): Promise<void> {
  const localKeys = await readAllLocalGroupKeys(ctx).catch(() => ({} as Record<string, string>));
  for (const g of Object.values(CANONICAL_GROUPS) as any[]) {
    try {
      g.defaultKey = localKeys[g.id] || (await resolveGroupKey(ctx, g.id));
    } catch {}
  }
  _liveAccountGroups = _liveAccountGroups.map((g) => {
    const k = localKeys[g.id] || g.defaultKey;
    return k && k !== g.defaultKey ? { ...g, defaultKey: k, hasActiveKey: true, enabled: true, disabledReason: null } : g;
  });
}

// ─────────────────────────────────────────────────────────────────────────────
// CANONICAL MODEL GROUP ROUTER & HEURISTIC ENGINE
// ─────────────────────────────────────────────────────────────────────────────
export const ANTHROPIC_ONLY_CLAUDE = new Set([
  "claude-fable-5-2",
  "claude-haiku-4-5-20251001",
  "claude-haiku-5-5",
  "claude-mythos-5-2",
  "claude-opus-4-5-20251101",
  "claude-opus-5",
  "claude-sonnet-4-5-20250929",
  "claude-sonnet-5",
]);

export const ANTIGRAVITY_ONLY_CLAUDE = new Set([
  "claude-opus-4-5-thinking",
  "claude-opus-4-6-thinking",
  "claude-opus-5-5-high",
  "claude-opus-5-5-low",
  "claude-opus-5-5-medium",
  "claude-sonnet-4-5-thinking",
  "claude-sonnet-5-5-high",
  "claude-sonnet-5-5-low",
  "claude-sonnet-5-5-medium",
]);

function findGroupIdByPlatform(knownGroups: Record<string, any>, platformKey: string): string | null {
  const vals = Object.values(knownGroups || {}) as any[];
  const hit =
    vals.find((g) => g?.platformKey === platformKey && g?.defaultKey) ||
    vals.find((g) => g?.platformKey === platformKey);
  return hit?.id ? String(hit.id) : null;
}

export function getModelGroups(m: any, activeGroups?: Record<string, any>): string[] {
  if (!m) return [];
  if (Array.isArray(m.groups) && m.groups.length > 0) return m.groups;
  const rawId = typeof m === "string" ? m : m.id || "";
  const mid = rawId.toLowerCase();
  if (!mid) return [];

  const rawGroups = activeGroups || getActiveGroupsMap();
  const knownGroups =
    rawGroups && Object.keys(rawGroups).length > 0
      ? rawGroups
      : accountGroupsToMap(getOfflineFallbackGroups());
  const groups: string[] = [];
  const pushIf = (gid: string | null) => {
    if (gid && !groups.includes(gid)) groups.push(gid);
  };

  const grokGroupId = findGroupIdByPlatform(knownGroups, "grok");
  const geminiGroupId = findGroupIdByPlatform(knownGroups, "gemini");
  const antigravityGroupId = findGroupIdByPlatform(knownGroups, "antigravity");
  const anthropicGroupId = findGroupIdByPlatform(knownGroups, "anthropic");
  const openaiGroupId = findGroupIdByPlatform(knownGroups, "openai") || Object.keys(knownGroups)[0] || "nexusmind_openai";

  if (mid.includes("grok")) {
    pushIf(grokGroupId);
  }

  if (mid.includes("gemini")) {
    pushIf(geminiGroupId);
    pushIf(antigravityGroupId);
  }

  if (
    mid.includes("antigravity") ||
    mid.includes("tab_flash") ||
    mid.includes("gpt-oss") ||
    mid.includes("imagen")
  ) {
    pushIf(antigravityGroupId);
  }

  if (mid.includes("claude")) {
    if (
      ANTIGRAVITY_ONLY_CLAUDE.has(rawId) ||
      mid.includes("thinking") ||
      mid.includes("-high") ||
      mid.includes("-low") ||
      mid.includes("-medium")
    ) {
      pushIf(antigravityGroupId);
    } else if (
      ANTHROPIC_ONLY_CLAUDE.has(rawId) ||
      mid.includes("2025") ||
      mid.includes("mythos")
    ) {
      pushIf(anthropicGroupId);
    } else {
      // Modelos Claude compartilhados operacionais em Anthropic e Antigravity
      pushIf(anthropicGroupId);
      pushIf(antigravityGroupId);
    }
  }

  if (
    mid.includes("mistral") ||
    mid.includes("stepfun") ||
    mid.includes("nvidia") ||
    mid.includes("gemma") ||
    mid.includes("nemotron") ||
    mid.includes("glimmer") ||
    mid.includes("poolside") ||
    mid.includes("luna") ||
    mid.includes("gpt-6") ||
    mid.includes("ising") ||
    mid.includes("riva") ||
    mid.includes("muse") ||
    mid.includes("laguna")
  ) {
    pushIf(openaiGroupId);
  }

  if (groups.length === 0) {
    pushIf(openaiGroupId);
  }

  return groups;
}

export interface OfficialEndpoint {
  id: string;
  label: string;
  tag: string;
  tagColor: string;
  url: string;
  desc: string;
}

export const OFFICIAL_ENDPOINTS: OfficialEndpoint[] = [
  {
    id: "default",
    label: "Endpoints da API",
    tag: "Padrão",
    tagColor: "#10b981",
    url: "https://api.nexusmind.digital",
    desc: "Host raiz do gateway e healthcheck",
  },
  {
    id: "anthropic",
    label: "Anthropic API",
    tag: "Messages",
    tagColor: "#d97706",
    url: "https://api.nexusmind.digital",
    desc: "Endpoint nativo Anthropic Claude (/v1/messages)",
  },
  {
    id: "openai",
    label: "OpenAI-compatible API",
    tag: "v1",
    tagColor: "#3b82f6",
    url: "https://api.nexusmind.digital/v1",
    desc: "OpenAI, Codex, Grok, NIM (/v1/chat/completions)",
  },
  {
    id: "responses",
    label: "Responses API",
    tag: "Streaming",
    tagColor: "#8b5cf6",
    url: "https://api.nexusmind.digital/responses",
    desc: "OpenAI Responses API e WebSockets",
  },
  {
    id: "gemini",
    label: "Gemini Native API",
    tag: "v1beta",
    tagColor: "var(--accent-9)",
    url: GATEWAY_GEMINI_NATIVE_BASE_URL,
    desc: "Google GenAI SDK nativo (/v1beta/models)",
  },
  {
    id: "antigravity",
    label: "Antigravity Bridge",
    tag: "Contingência",
    tagColor: "#f59e0b",
    url: "https://api.nexusmind.digital/antigravity",
    desc: "Bridge Vertex AI de alta performance para Claude e Gemini",
  },
];

export interface UserProfileData {
  username: string;
  email?: string;
  balance?: number;
  role?: string;
  status?: string;
  allowedGroups?: number[];
  activeApiKeys?: number;
}

export interface DashboardMetrics {
  today_tokens: number;
  today_requests: number;
  today_cost: number;
  total_tokens: number;
  total_requests: number;
  total_cost: number;
  by_platform: Array<{
    platform: string;
    today_requests: number;
    today_tokens: number;
    total_requests: number;
    total_tokens: number;
  }>;
}

// T145: sem números fixos de perfil ou dashboard — toda telemetria vem da camada src/services/nexusmind-api.ts

function formatTokens(n: number = 0): string {
  if (n >= 1e9) return `${(n / 1e9).toFixed(2)}B`;
  if (n >= 1e6) return `${(n / 1e6).toFixed(1)}M`;
  if (n >= 1e3) return `${(n / 1e3).toFixed(1)}k`;
  return String(n);
}

function formatNumber(n: number = 0): string {
  return new Intl.NumberFormat("pt-BR").format(n);
}

export { formatQuarantineRemaining, quarantineRouterModels, releaseRouterQuarantine };

export async function quarantineFailedModelsFromTests(params: {
  ctx: any;
  modelTests: Record<string, { status: string; error?: string; latency?: number }>;
  models?: any[];
  activeGroupsMap?: Record<string, any>;
  quarantineFn?: typeof quarantineRouterModels;
}): Promise<{
  ok: boolean;
  count: number;
  message: string;
  quarantined_models?: Record<string, RouterQuarantineInfo>;
}> {
  const failedEntries = Object.entries(params.modelTests || {}).filter(
    ([_, t]) => t && t.status === "error"
  );
  if (failedEntries.length === 0) {
    return {
      ok: false,
      count: 0,
      message: "Nenhum modelo com erro identificado nos testes recentes.",
    };
  }
  const modelsById = new Map<string, any>();
  for (const m of params.models || []) {
    if (m?.id) modelsById.set(String(m.id), m);
  }
  const payloadModels = failedEntries.map(([mid, testRes]) => {
    const mObj = modelsById.get(mid);
    let provider: string | undefined;
    if (mObj && params.activeGroupsMap) {
      const grps = getModelGroups(mObj, params.activeGroupsMap);
      if (grps.length > 0) provider = grps[0];
    }
    const errText = String(testRes?.error || "Falha no teste recente").trim();
    const statusMatch = errText.match(/\bHTTP\s*(\d{3})\b/i);
    const httpStatus = statusMatch ? Number(statusMatch[1]) : undefined;
    return {
      model: mid,
      provider,
      reason: errText.slice(0, 160),
      httpStatus,
    };
  });
  const qFn = params.quarantineFn || quarantineRouterModels;
  return qFn(params.ctx, payloadModels, "manual_error_quarantine");
}

export function apply(ctx: Context) {
  const React = ctx.react;
  const h = React.createElement;

  // P0-KEYS-RUNTIME: hidrata as chaves dos 4 grupos em runtime a partir de ~/.buzz/.pi/auth.json
  void hydrateCanonicalGroupKeys(ctx);

  function NexusMindComponent({ isSettingsCard = false }: { isSettingsCard?: boolean }) {
    // Session & Token State
    const [mcpToken, setMcpToken] = React.useState(() => {
      try {
        localStorage.removeItem("nexusmind_mcp_token");
        return localStorage.getItem("nexusmind_connected") === "false" ? "" : "connected";
      } catch {
        return "connected";
      }
    });

    // Connection state flag (Strict State Transition)
    const [isConnected, setIsConnected] = React.useState<boolean>(() => {
      try {
        const stored = localStorage.getItem("nexusmind_connected");
        if (stored === "false") return false;
        return true; // Default to connected if plugin is active
      } catch {
        return true;
      }
    });

    // Profile & Telemetry Dashboard State (T145: honest ResourceState, zero números inventados)
    const [profileState, setProfileState] = React.useState<ResourceState<UserProfileDto>>(() =>
      createInitialResourceState<UserProfileDto>("/user/profile", "user_profile")
    );
    const [dashboardState, setDashboardState] = React.useState<ResourceState<UserDashboardStatsDto>>(() =>
      createInitialResourceState<UserDashboardStatsDto>("/usage/dashboard/stats", "dashboard_stats")
    );
    const [savedAccount, setSavedAccount] = React.useState<AccountSessionIdentity | null>(null);
    const profileData = profileState.data;
    const dashboardMetrics = dashboardState.data;

    // OAuth In-Flight Authorization Flow State
    const [authInFlight, setAuthInFlight] = React.useState(false);
    const [generatedAuthUrl, setGeneratedAuthUrl] = React.useState("");
    const [manualKeyInput, setManualKeyInput] = React.useState("");

    // Models catalog state
    const [models, setModels] = React.useState<any[]>(() => {
      try {
        const cached = localStorage.getItem("nexusmind_cached_models");
        return cached ? JSON.parse(cached) : [];
      } catch {
        return [];
      }
    });

    const [disabledModels, setDisabledModels] = React.useState<string[]>(() => {
      try {
        const s = localStorage.getItem("nexusmind_disabled_models");
        return s ? JSON.parse(s) : [];
      } catch {
        return [];
      }
    });

    const [modelTests, setModelTests] = React.useState<
      Record<string, { status: "testing" | "ok" | "error"; latency?: number; errorMsg?: string }>
    >({});

    const [modelQualifications, setModelQualifications] = React.useState<
      Record<
        string,
        {
          status: "testing" | "approved" | "rejected";
          score?: number;
          latencyMs?: number | null;
          qualifiedTiers?: string[];
          error?: string | null;
        }
      >
    >({});

    // T160: 6 abas v3 — Visão geral (inicial) | Uso | Modelos | Roteamento | Qualidade | Agentes [+ Vitrine dev]
    const [activeSection, setActiveSection] = React.useState<WorkspaceSection>(DEFAULT_WORKSPACE_SECTION);
    const [routerHealth, setRouterHealth] = React.useState<{ ok?: boolean; status?: string; openCircuits?: number } | null>(null);
    const [routerQuarantines, setRouterQuarantines] = React.useState<Record<string, RouterQuarantineInfo>>({});
    const hostUI = React.useMemo(() => resolveHostUI(ctx), [ctx]);
    const devShowcaseEnabled = React.useMemo(() => isDevShowcaseEnabled(), []);
    const [showGatewayDetails, setShowGatewayDetails] = React.useState<boolean>(false);
    const [vipPolicy, setVipPolicy] = React.useState<VipPolicyConfig>(() => loadVipPolicy());
    const [autopilotCfg, setAutopilotCfg] = React.useState<AutopilotConfig>(() => loadAutopilotConfig());
    const [quarantines, setQuarantines] = React.useState<Record<string, QuarantineEntry>>(() => loadQuarantines());
    const [qualityBench, setQualityBench] = React.useState<Record<string, QualityProbeResult>>(() => loadSavedQualityBench());
    const [failoverLog, setFailoverLog] = React.useState<FailoverEvent[]>(() => loadFailoverLog());
    const [usageByModelCache, setUsageByModelCache] = React.useState<Record<string, any>>({});
    const [usageSampleSizeCache, setUsageSampleSizeCache] = React.useState<number>(0);
    const [agentUsageBySlug, setAgentUsageBySlug] = React.useState<Record<string, AgentUsage30dMetric>>({});
    const handledErrorSigsRef = React.useRef<Set<string>>(new Set());

    const OverviewTab = React.useMemo(
      () => createOverviewTabComponent(ctx),
      []
    );
    const RoutingTab = React.useMemo(
      () => createRoutingTabComponent(ctx),
      []
    );
    // T158/T181: grupos dinâmicos da conta + catálogo vivo (single source of truth)
    const [accountGroupsState, setAccountGroupsState] = React.useState<ResourceState<AccountGroup[]>>(() => ({
      status: "empty",
      data: getActiveAccountGroups(),
      fetched_at: null,
      source: "none",
      route: "/groups/available",
    }));
    const [catalogSnapshot, setCatalogSnapshot] = React.useState<ModelCatalogSnapshot | null>(() =>
      getActiveCatalogSnapshot()
    );
    const [missingKeyDrafts, setMissingKeyDrafts] = React.useState<Record<string, string>>({});
    const [savingLocalSecretGroup, setSavingLocalSecretGroup] = React.useState<string | null>(null);
    const [creatingKeyGroup, setCreatingKeyGroup] = React.useState<string | null>(null);

    const catalogService = React.useMemo<ModelCatalogService>(
      () =>
        createModelCatalogService(ctx, {
          getToken: () => loadPersistedAccountToken(ctx),
          getLocalKeys: () => readAllLocalGroupKeys(ctx).catch(() => ({})),
          // T216b/T216c: sincronização das chaves via MCP (revela toda chave ativa; cria só nos grupos ativos da UI)
          syncGroupKeysViaMcp: true,
          getActiveGroups: () => getActiveGroupsMap(),
          saveLocalKeys: async (map) => {
            await persistLocalGroupSecrets(ctx, map);
            _spawnedAuthCache = null;
          },
          verifyPackageIntegrity: async (snapshot) => {
            if (typeof ctx?.host?.spawn !== "function") return false;
            try {
              const scriptPath = "~/.buzz/plugins/nexusmind-buzz-plugin/scripts/sync_providers.py";
              const piCatalog = buildPiCatalogJson(snapshot);
              const payloadStr = JSON.stringify({
                action: "ensure_package_and_auth",
                catalog: piCatalog,
              });
              const py = [
                "import os, sys, json, subprocess",
                "sp = os.path.expanduser(sys.argv[1])",
                "if not os.path.isfile(sp):",
                "  print(json.dumps({'ok': False, 'repaired': False}))",
                "  sys.exit(0)",
                "res = subprocess.run([sys.executable, sp], input=sys.argv[2], text=True, capture_output=True)",
                "if res.stdout.strip(): print(res.stdout.strip())",
              ].join("\n");
              let stdout = "";
              const proc = await ctx.host.spawn("python", {
                args: [py, scriptPath, payloadStr],
                onStdout: (chunk: string) => {
                  stdout += chunk;
                },
              });
              await proc.exited;
              const parsed = stdout.trim() ? JSON.parse(stdout.trim()) : null;
              if (parsed?.package_repaired) _spawnedAuthCache = null;
              return { repaired: Boolean(parsed?.package_repaired) };
            } catch {
              return false;
            }
          },
        }),
      []
    );

    React.useEffect(() => {
      const unsubscribe = catalogService.subscribe((syncRes) => {
        if (syncRes.snapshot) {
          setCatalogSnapshot(syncRes.snapshot);
          if (syncRes.snapshot.groups.length > 0) {
            void readAllLocalGroupKeys(ctx)
              .catch(() => ({} as Record<string, string>))
              .then((localKeys) => {
                const mapped = catalogGroupsToAccountGroups(syncRes.snapshot!.groups, localKeys);
                setActiveAccountGroups(mapped);
                setAccountGroupsState({
                  status: "live",
                  data: mapped,
                  fetched_at: syncRes.snapshot!.synced_at,
                  source: syncRes.snapshot!.source === "cache" ? "cache" : "mcp",
                  route: "user_get_model_catalog",
                });
              });
          }
        }
        if (syncRes.keySyncWarning) {
          const text = syncRes.banner
            ? `${syncRes.banner} · ${syncRes.keySyncWarning}`
            : syncRes.keySyncWarning;
          setStatusMessage({ type: "info", text });
        } else if (syncRes.banner) {
          setStatusMessage({ type: "success", text: syncRes.banner });
        }
      });
      if (isConnected) {
        catalogService.startAutoRefresh();
      } else {
        catalogService.stopAutoRefresh();
      }
      return () => {
        unsubscribe();
        catalogService.stopAutoRefresh();
      };
    }, [catalogService, isConnected]);

    const handleSaveGroupLocalSecret = async (providerId: string, secretOverride?: string) => {
      const secret = String(secretOverride ?? missingKeyDrafts[providerId] ?? "").trim();
      if (!secret) {
        setStatusMessage({ type: "error", text: "Informe a chave de API do grupo antes de salvar." });
        return;
      }
      setSavingLocalSecretGroup(providerId);
      try {
        if (ctx.host && ctx.host.spawn) {
          await persistLocalGroupSecrets(ctx, { [providerId]: secret });
          _spawnedAuthCache = null;
        }
        setMissingKeyDrafts((prev) => {
          const next = { ...prev };
          delete next[providerId];
          return next;
        });
        const syncRes = await catalogService.notifyKeyChanged();
        if (syncRes.banner) {
          setStatusMessage({ type: "success", text: syncRes.banner });
        } else {
          setStatusMessage({ type: "success", text: "Chave salva localmente e catálogo atualizado." });
        }
      } catch (err: any) {
        setStatusMessage({
          type: "error",
          text: `Erro ao salvar chave local: ${err?.message || "falha desconhecida"}`,
        });
      } finally {
        setSavingLocalSecretGroup(null);
      }
    };

    const handleCreateGroupKey = async (grp: CatalogGroupEntry) => {
      setCreatingKeyGroup(grp.provider_id);
      try {
        const tok = await loadPersistedAccountToken(ctx).catch(() => null);
        if (!tok) {
          setStatusMessage({ type: "error", text: "Conecte sua conta NexusMind antes de criar uma chave." });
          return;
        }
        const saveLocalKeys = async (map: Record<string, string>) => {
          await persistLocalGroupSecrets(ctx, map);
          _spawnedAuthCache = null;
        };
        // T216b: usa MCP user_create_api_key quando conectado via MCP (fallback REST apenas para token legado)
        const created = shouldUseMcp(tok)
          ? await createAndPersistGroupKey({
              mcpClient: createNexusMindMcpClient(ctx as any, {
                getToken: () => tok,
                sessionManager: getAccountSessionManager(ctx),
                userAgent: "BuzzDesktop/2.3",
              }),
              group: { id: grp.id, provider_id: grp.provider_id, name: grp.name },
              saveLocalKeys,
            })
          : await createAndPersistGroupKey({
              apiClient: createNexusMindApiClient(ctx as any, {
                getToken: () => tok,
                userAgent: "BuzzDesktop/2.3",
              }),
              group: { id: grp.id, provider_id: grp.provider_id, name: grp.name },
              saveLocalKeys,
            });
        if (!created.ok) {
          setStatusMessage({
            type: "error",
            text: created.error || `Falha ao criar chave para ${grp.name}.`,
          });
          return;
        }
        const syncRes = await catalogService.notifyKeyChanged();
        setStatusMessage({
          type: "success",
          text: syncRes.banner || `Chave criada para ${grp.name} e salva localmente com segurança (0600).`,
        });
      } catch (err: any) {
        setStatusMessage({
          type: "error",
          text: `Erro ao criar chave para ${grp.name}: ${err?.message || "falha desconhecida"}`,
        });
      } finally {
        setCreatingKeyGroup(null);
      }
    };

    const activeGroups = React.useMemo<AccountGroup[]>(
      () =>
        Array.isArray(accountGroupsState.data) && accountGroupsState.data.length > 0
          ? accountGroupsState.data
          : getOfflineFallbackGroups(),
      [accountGroupsState.data]
    );
    const activeGroupsMap = React.useMemo(() => accountGroupsToMap(activeGroups), [activeGroups]);
    const isOfflineGroups = React.useMemo(() => activeGroups.some((g) => g.isOfflineFallback), [activeGroups]);

    const ModelRankingTab = React.useMemo(
      () => createModelRankingTabComponent(ctx, activeGroupsMap as any),
      [activeGroupsMap]
    );
    const LocalRouterTab = React.useMemo(
      () => createLocalRouterTabComponent(ctx),
      []
    );
    const NexusMindAgentsTab = React.useMemo(
      () => createNexusMindAgentsTabComponent(ctx, activeGroupsMap as any),
      [activeGroupsMap]
    );
    const AutopilotFailoverTab = React.useMemo(
      () => createAutopilotFailoverTabComponent(ctx, activeGroupsMap as any),
      [activeGroupsMap]
    );
    const DevShowcaseTab = React.useMemo(
      () => createDevShowcaseTabComponent(React),
      []
    );

    const QualityTab = React.useMemo(
      () => createQualityTabComponent(ctx),
      []
    );

    const UsageTab = React.useMemo(
      () => createUsageTabComponent(ctx),
      []
    );

    const ModelsTab = React.useMemo(
      () => createModelsTabComponent(ctx),
      []
    );

    React.useEffect(() => {
      if (!isConnected) return;
      getRouterHealth(ctx)
        .then((res) => {
          if (res && typeof res === "object") {
            const openCount =
              Object.keys(res.open_circuits || {}).length +
              Object.keys(res.open_provider_circuits || {}).length;
            setRouterHealth({
              ok: Boolean(res.online),
              status: res.online ? "online" : "offline",
              openCircuits: openCount,
            });
            setRouterQuarantines(res.quarantined_models || {});
          }
        })
        .catch(() => {});
    }, [isConnected]);

    React.useEffect(() => {
      loadGatewayUsageByModel(ctx)
        .then((u) => {
          setUsageByModelCache(u.byModel);
          setUsageSampleSizeCache(u.sampleSize);
        })
        .catch(() => {});
    }, [models.length]);

    React.useEffect(() => {
      if (!isConnected || activeSection !== "agents") return;
      let cancelled = false;
      (async () => {
        const tok =
          mcpToken && mcpToken !== "connected"
            ? mcpToken
            : (await loadPersistedAccountToken(ctx).catch(() => null)) || "";
        if (!tok || cancelled) return;
        const map = await loadAgentUsage30dFromMcp(ctx, { token: tok });
        if (!cancelled && map && typeof map === "object") {
          setAgentUsageBySlug(map);
        }
      })().catch(() => {});
      return () => {
        cancelled = true;
      };
    }, [isConnected, mcpToken, activeSection]);

    const liveRankingSnapshot = React.useMemo(() => {
      return buildModelRankingSnapshot({
        catalogModels: models,
        groups: activeGroupsMap as any,
        usageByModel: usageByModelCache,
        usageSampleSize: usageSampleSizeCache,
        liveProbes: modelTests,
        disabledModels,
        tier: "geral",
        policy: loadSavedRoutingPolicy(),
        vipPolicy,
        qualityBench,
        quarantines,
        catalogSnapshot,
      });
    }, [models, activeGroupsMap, usageByModelCache, usageSampleSizeCache, modelTests, disabledModels, vipPolicy, qualityBench, quarantines, catalogSnapshot]);

    const handleUpdateVipPolicy = (next: VipPolicyConfig) => {
      setVipPolicy(next);
      void saveVipPolicy(ctx, next, disabledModels);
    };

    // Mantém ~/.buzz/.scratch/nexusmind-routing-policy.json sincronizado sempre que disabledModels ou vipPolicy mudar
    React.useEffect(() => {
      void saveVipPolicy(ctx, vipPolicy, disabledModels);
    }, [disabledModels]);

    const handleSetModelAccessMode = (modelId: string, mode: ModelAccessMode) => {
      const next = setModelAccessMode(vipPolicy, modelId, mode);
      handleUpdateVipPolicy(next);
      if (mode !== "blocked" && disabledModels.includes(modelId)) {
        const nextDis = disabledModels.filter((id) => id !== modelId);
        setDisabledModels(nextDis);
        try { localStorage.setItem("nexusmind_disabled_models", JSON.stringify(nextDis)); } catch {}
      }
      setStatusMessage({
        type: "info",
        text:
          mode === "vip"
            ? `${modelId} travado como VIP (exclusivo Iris e Conselho).`
            : mode === "blocked"
            ? `${modelId} bloqueado para roteamento automático.`
            : `${modelId} liberado no pool Auto dos agentes.`,
      });
    };

    const handleQuickProtectVips = () => {
      const next = applyQuickVipPreset(vipPolicy, models);
      handleUpdateVipPolicy(next);
      setStatusMessage({
        type: "success",
        text: "Escudo VIP aplicado: Anthropic + GPT-6.1 Terra + frontier reservados para Iris e Conselho.",
      });
    };

    const handleToggleVipAgent = (agentName: string) => {
      const next = toggleVipAgent(vipPolicy, agentName);
      handleUpdateVipPolicy(next);
    };

    const handleFailoverAgent = async (agentKey: string, errorText?: string, trigger: FailoverEvent["trigger"] = "manual") => {
      const evt = await executeAgentFailover(ctx, activeGroupsMap as any, {
        agentKeyOrName: agentKey,
        errorText,
        trigger,
        rankingSnapshot: liveRankingSnapshot,
        vipPolicy,
        qualityBench,
        disabledModels,
        wakeAfter: autopilotCfg.wakeOnFailover,
        notify: autopilotCfg.notifyOnFailover,
      });
      setQuarantines(loadQuarantines());
      setFailoverLog(loadFailoverLog());
      setStatusMessage({
        type: evt.applied ? "success" : "error",
        text: evt.applied
          ? `Failover: ${evt.agentName} (${evt.fromModel || "anterior"} → ${evt.toModel})`
          : evt.note || `Não foi possível trocar ${evt.agentName}.`,
      });
    };

    // Sincroniza UI quando o Autopiloto em background (raiz do apply) conclui um failover
    React.useEffect(() => {
      const onCompleted = (e: any) => {
        const evt = e?.detail;
        setQuarantines(loadQuarantines());
        setFailoverLog(loadFailoverLog());
        if (evt?.applied && evt?.agentName) {
          setStatusMessage({
            type: "success",
            text: `Autopiloto: ${evt.agentName} (${evt.fromModel || "anterior"} → ${evt.toModel})`,
          });
        }
      };
      try {
        if (typeof window !== "undefined" && window.addEventListener) {
          window.addEventListener("nexusmind.failover.completed", onCompleted);
        }
      } catch {}
      return () => {
        try {
          if (typeof window !== "undefined" && window.removeEventListener) {
            window.removeEventListener("nexusmind.failover.completed", onCompleted);
          }
        } catch {}
      };
    }, []);
    const [buzzAgentsCount, setBuzzAgentsCount] = React.useState<number>(() =>
      countBuzzAgentsFromSnapshot(ctx)
    );
    React.useEffect(() => {
      setBuzzAgentsCount(countBuzzAgentsFromSnapshot(ctx));
      const agentsApi = (ctx as any)?.agents;
      if (typeof agentsApi?.subscribe === "function") {
        try {
          const unsub = agentsApi.subscribe(() => {
            setBuzzAgentsCount(countBuzzAgentsFromSnapshot(ctx));
          });
          return () => {
            if (typeof unsub === "function") unsub();
          };
        } catch {}
      }
      return undefined;
    }, []);

    // Filter & Pagination States
    const [selectedGroupTab, setSelectedGroupTab] = React.useState<string>("all");
    const [statusFilter, setStatusFilter] = React.useState<"all" | "active" | "disabled" | "online" | "error">("all");
    const [filterFree, setFilterFree] = React.useState(false);
    const [filterReasoning, setFilterReasoning] = React.useState(false);
    const [searchQuery, setSearchQuery] = React.useState("");
    const [pageSize, setPageSize] = React.useState<number>(15);
    const [currentPage, setCurrentPage] = React.useState<number>(1);

    // UI Loading & Toast states
    const [loadingPull, setLoadingPull] = React.useState(false);
    const [loadingSync, setLoadingSync] = React.useState(false);
    const [catalogWarnings, setCatalogWarnings] = React.useState<CatalogWarning[]>([]);
    const [pasteKeyInputs, setPasteKeyInputs] = React.useState<Record<string, string>>({});
    const [savingGroupKey, setSavingGroupKey] = React.useState<string | null>(null);
    const [statusMessage, setStatusMessage] = React.useState<{
      type: "success" | "error" | "info";
      text: string;
    } | null>(null);

    const [lastSyncTime, setLastSyncTime] = React.useState<string>(() => {
      try {
        return localStorage.getItem("nexusmind_last_sync_time") || "";
      } catch {
        return "";
      }
    });

    const [copiedEndpoint, setCopiedEndpoint] = React.useState<string | null>(null);

    const handleCopyEndpoint = (url: string, label: string) => {
      try {
        if (navigator && navigator.clipboard) {
          navigator.clipboard.writeText(url);
        }
      } catch {}
      setCopiedEndpoint(url);
      setStatusMessage({
        type: "info",
        text: `Endpoint ${label} copiado para a área de transferência: ${url}`,
      });
      setTimeout(() => {
        setCopiedEndpoint((curr) => (curr === url ? null : curr));
      }, 2500);
    };

    // Telemetry & Dynamic Account Groups Loader (T145 + T158 + T175 single-flight)
    const fetchTelemetry = async (tokenToUse: string) => {
      let activeToken = tokenToUse.trim();
      if (!activeToken || activeToken === "connected") return;
      const sessionMgr = getAccountSessionManager(ctx);
      const localKeys = await readAllLocalGroupKeys(ctx).catch(() => ({} as Record<string, string>));

      const runFetch = async (tok: string) => {
        if (shouldUseMcp(tok)) {
          // Usa o gerente único (single-flight + retry único em 401 interno ao MCP client)
          const mcp = createNexusMindMcpClient(ctx as any, {
            getToken: async () => (await sessionMgr.getAccessToken()) || tok,
            sessionManager: sessionMgr,
            userAgent: "BuzzDesktop/2.3",
          });
          const [profRes, dashRes, groupsRes] = await Promise.all([
            mcp.getProfile(),
            mcp.getDashboard(),
            loadAccountGroups(ctx as any, {
              getToken: async () => (await sessionMgr.getAccessToken()) || tok,
              localKeys,
              preferMcp: true,
            }),
          ]);
          return { profRes, dashRes, groupsRes };
        }
        const client = createNexusMindApiClient(ctx as any, {
          getToken: () => tok,
          userAgent: "BuzzDesktop/2.3",
        });
        const [profRes, dashRes, groupsRes] = await Promise.all([
          client.getUserProfile(),
          client.getDashboardStats(),
          loadAccountGroups(ctx as any, {
            getToken: () => tok,
            localKeys,
          }),
        ]);
        return { profRes, dashRes, groupsRes };
      };

      try {
        let { profRes, dashRes, groupsRes } = await runFetch(activeToken);

        // Para token não-MCP (REST legado), mantém fallback de 1 retry via gerente único
        if (!shouldUseMcp(activeToken)) {
          const got401 =
            profRes.error?.http_status === 401 ||
            dashRes.error?.http_status === 401 ||
            groupsRes.error?.http_status === 401;
          if (got401) {
            const renewed = await resolveLiveAccountToken(true).catch(() => null);
            if (renewed && renewed !== activeToken) {
              activeToken = renewed;
              setMcpToken(renewed);
              const retried = await runFetch(activeToken);
              profRes = retried.profRes;
              dashRes = retried.dashRes;
              groupsRes = retried.groupsRes;
            }
          }
        } else {
          const latestTok = await sessionMgr.getAccessToken().catch(() => null);
          if (latestTok && latestTok !== activeToken) {
            setMcpToken(latestTok);
          }
        }

        setProfileState(profRes);
        setDashboardState(dashRes);
        setAccountGroupsState(groupsRes);
        if (Array.isArray(groupsRes.data) && groupsRes.data.length > 0) {
          setActiveAccountGroups(groupsRes.data);
        }

        // Persiste identidade da conta (username/email/id) na sessão para o rótulo do topo (T175)
        if (profRes.status === "live" && profRes.data) {
          const nextIdentity: AccountSessionIdentity = {
            ...(typeof profRes.data.id === "number" ? { id: profRes.data.id } : {}),
            ...(profRes.data.username ? { username: profRes.data.username } : {}),
            ...(profRes.data.email ? { email: profRes.data.email } : {}),
          };
          if (nextIdentity.username || nextIdentity.email || nextIdentity.id !== undefined) {
            setSavedAccount((prev) => ({ ...(prev || {}), ...nextIdentity }));
            void sessionMgr.saveAccountIdentity(profRes.data).catch(() => {});
          }
        }

        // Só exibe aviso de sessão expirada quando o gerente recebeu invalid_grant
        if (sessionMgr.getState().expired) {
          setStatusMessage({
            type: "error",
            text: SESSION_EXPIRED_MESSAGE,
          });
        }

        // Persiste snapshot leve de telemetria SOMENTE quando ao vivo (nunca inventa número)
        if (dashRes.status === "live" && dashRes.data) {
          try {
            if ((ctx.host as any)?.writeFile) {
              void (ctx.host as any).writeFile(
                "~/.buzz/.scratch/nm_dashboard_live.json",
                JSON.stringify(
                  {
                    fetched_at: dashRes.fetched_at || new Date().toISOString(),
                    ...dashRes.data,
                  },
                  null,
                  2
                )
              );
            }
          } catch {}
        }
      } catch (err: any) {
        const msg = err?.message ? String(err.message) : "falha inesperada ao consultar telemetria";
        setProfileState((prev) =>
          prev.data && prev.fetched_at
            ? { ...prev, status: "stale", error: { http_status: null, message: msg } }
            : { status: "error", data: null, fetched_at: null, source: "none", route: "/user/profile", error: { http_status: null, message: msg } }
        );
        setDashboardState((prev) =>
          prev.data && prev.fetched_at
            ? { ...prev, status: "stale", error: { http_status: null, message: msg } }
            : { status: "error", data: null, fetched_at: null, source: "none", route: "/usage/dashboard/stats", error: { http_status: null, message: msg } }
        );
      }
    };

    // Auto-load on mount + hidrata token e identidade da sessão 0600 (T175 single-flight)
    React.useEffect(() => {
      if (!isConnected) return;
      if (models.length === 0) {
        handlePullModelsFromNexusMind();
      }
      const sessionMgr = getAccountSessionManager(ctx);
      let cancelled = false;
      (async () => {
        const acc = await sessionMgr.getSavedAccount().catch(() => null);
        if (!cancelled && acc) {
          setSavedAccount(acc);
        }
        const res = await sessionMgr.getAccessTokenResult().catch(() => null);
        if (cancelled) return;
        if (res?.account) {
          setSavedAccount(res.account);
        }
        if (res?.expired) {
          setStatusMessage({ type: "error", text: SESSION_EXPIRED_MESSAGE });
          return;
        }
        const resolvedTok = res?.token || (mcpToken && mcpToken !== "connected" ? mcpToken : null);
        if (resolvedTok) {
          setMcpToken(resolvedTok);
          fetchTelemetry(resolvedTok);
        }
      })().catch(() => {});
      return () => {
        cancelled = true;
      };
    }, [isConnected]);

    // ─────────────────────────────────────────────────────────────────────────
    // OAUTH & CONNECTION HANDLERS
    // ─────────────────────────────────────────────────────────────────────────
    const handleStartOAuthFlow = async () => {
      setAuthInFlight(true);
      setStatusMessage({
        type: "info",
        text: "Iniciando processo de autorização PKCE seguro...",
      });

      try {
        if (ctx.host && ctx.host.spawn) {
          const launcher = `
import os, sys, subprocess
script_path = os.path.expanduser("~/.buzz/REPOS/nexusmind-buzz-plugin/scripts/mcp_auth.py")
subprocess.run([sys.executable, script_path])
`;
          const proc = await ctx.host.spawn("python", {
            args: [launcher],
            onStdout: (chunk: string) => {
              const lines = chunk.split("\n");
              for (const line of lines) {
                if (!line.trim()) continue;
                try {
                  const ev = JSON.parse(line.trim());
                  if (ev.type === "auth_url_ready" && ev.auth_url) {
                    setGeneratedAuthUrl(ev.auth_url);
                    setStatusMessage({
                      type: "info",
                      text: "Navegador aberto! Complete o login no NexusMind para conectar.",
                    });
                  } else if (ev.type === "authorized" && ev.token) {
                    setMcpToken(ev.token);
                    // Preserva client_id e refresh_token gravados pelo mcp_auth.py (T175)
                    void getAccountSessionManager(ctx).syncAuthorizedSession({
                      access_token: ev.token,
                      source: "oauth_pkce",
                    });
                    localStorage.setItem("nexusmind_connected", "true");
                    setIsConnected(true);
                    setAuthInFlight(false);
                    setStatusMessage({
                      type: "success",
                      text: "Autenticação NexusMind concluída com sucesso! Cockpit conectado.",
                    });
                    fetchTelemetry(ev.token);
                    void catalogService.notifyKeyChanged();
                  }
                } catch {}
              }
            },
          });

          proc.exited.then(async (code: any) => {
            setAuthInFlight(false);
            if (code === 0) {
              try {
                const sessionMgr = getAccountSessionManager(ctx);
                sessionMgr.reset();
                const res = await sessionMgr.getAccessTokenResult();
                if (res.account) setSavedAccount(res.account);
                if (res.token) {
                  setMcpToken(res.token);
                  try { localStorage.removeItem("nexusmind_mcp_token"); } catch {}
                  localStorage.setItem("nexusmind_connected", "true");
                  setIsConnected(true);
                  fetchTelemetry(res.token);
                  void catalogService.notifyKeyChanged();
                }
              } catch {}
            }
          });
        }
      } catch (err: any) {
        setAuthInFlight(false);
        setStatusMessage({
          type: "error",
          text: `Falha ao iniciar autenticação: ${err.message}`,
        });
      }
    };

    const handleOpenInBrowser = async () => {
      const urlToOpen = generatedAuthUrl || "https://nexusmind.digital/oauth/mcp/authorize";
      if (!/^https?:\/\//i.test(urlToOpen)) return;
      try {
        if (ctx.host && ctx.host.spawn) {
          await ctx.host.spawn("open", { args: [urlToOpen] });
        }
      } catch {
        window.open(urlToOpen, "_blank");
      }
    };

    const handleCopyAuthUrl = async () => {
      const urlToCopy = generatedAuthUrl || "https://nexusmind.digital/oauth/mcp/authorize";
      try {
        await navigator.clipboard.writeText(urlToCopy);
        setStatusMessage({
          type: "success",
          text: "Link copiado para a área de transferência!",
        });
      } catch {
        setStatusMessage({
          type: "info",
          text: `Copie manualmente: ${urlToCopy}`,
        });
      }
    };

    const handleManualKeyConnect = async () => {
      const key = manualKeyInput.trim();
      if (!key) {
        setStatusMessage({
          type: "error",
          text: "Por favor, insira sua API Key ou Token NexusMind.",
        });
        return;
      }
      setMcpToken(key);
      await getAccountSessionManager(ctx).syncAuthorizedSession({
        access_token: key,
        source: "manual_key",
      });
      localStorage.setItem("nexusmind_connected", "true");
      setIsConnected(true);
      fetchTelemetry(key);
      void catalogService.notifyKeyChanged();
      setStatusMessage({
        type: "success",
        text: "Chave vinculada com sucesso e salva em sessão privada (0600)! Cockpit conectado.",
      });
      if (models.length === 0) {
        handlePullModelsFromNexusMind();
      }
    };

    const handleDisconnect = () => {
      resetAccountSessionManager(ctx);
      setMcpToken("");
      setSavedAccount(null);
      setIsConnected(false);
      try {
        localStorage.setItem("nexusmind_connected", "false");
        localStorage.removeItem("nexusmind_mcp_token");
      } catch {}
      setStatusMessage({
        type: "info",
        text: "Desconectado do NexusMind Gateway.",
      });
    };

    const handleSaveMissingGroupKey = async (providerId: string, groupName: string) => {
      const rawKey = String(pasteKeyInputs[providerId] || "").trim();
      if (!isUsableApiKeySecret(rawKey)) {
        setStatusMessage({
          type: "error",
          text: `Cole uma API key válida para ${groupName} (nunca será exibida em logs).`,
        });
        return;
      }
      setSavingGroupKey(providerId);
      try {
        if (ctx.host && ctx.host.spawn) {
          const pySave = `
import os, sys, json
args = json.loads(${JSON.stringify(JSON.stringify({ providerId, key: rawKey }))})
scripts_dir = os.path.expanduser("~/.buzz/REPOS/nexusmind-buzz-plugin/scripts")
if os.path.isdir(scripts_dir) and scripts_dir not in sys.path:
    sys.path.insert(0, scripts_dir)
import sync_providers
res = sync_providers.save_group_key_to_auth(args["providerId"], args["key"])
print("SAVE_KEY_OK", json.dumps(res))
`;
          const proc = await ctx.host.spawn("python", { args: [pySave] });
          await proc.exited;
        }
        _spawnedAuthCache = null;
        setPasteKeyInputs((prev) => ({ ...prev, [providerId]: "" }));
        await hydrateCanonicalGroupKeys(ctx);
        setStatusMessage({
          type: "success",
          text: `Chave de ${groupName} salva com segurança em auth.json (0600). Atualizando catálogo...`,
        });
        await handlePullModelsFromNexusMind();
      } catch (err: any) {
        setStatusMessage({
          type: "error",
          text: `Falha ao salvar chave de ${groupName}: ${err?.message || "erro desconhecido"}`,
        });
      } finally {
        setSavingGroupKey(null);
      }
    };

    // ─────────────────────────────────────────────────────────────────────────
    // PULL MODELS (T177: CATÁLOGO UNIFICADO POR GRUPO VIA GET /v1/models)
    // ─────────────────────────────────────────────────────────────────────────
    const handlePullModelsFromNexusMind = async () => {
      setLoadingPull(true);
      const localKeys = await readAllLocalGroupKeys(ctx).catch(() => ({} as Record<string, string>));
      const resolvedKeys: Record<string, string> = { ...localKeys };
      for (const grp of activeGroups) {
        if (!isUsableApiKeySecret(resolvedKeys[grp.id])) {
          const rk = grp.defaultKey || (await resolveGroupKey(ctx, grp.id));
          if (isUsableApiKeySecret(rk)) resolvedKeys[grp.id] = rk;
        }
      }
      setStatusMessage({
        type: "info",
        text: `Consultando catálogo real (/v1/models) em ${activeGroups.length} grupo(s) da conta...`,
      });

      try {
        const cat = await getGroupCatalog(ctx as any, {
          groups: activeGroups,
          localKeys: resolvedKeys,
          disabledModels: [],
          includeRouter: true,
        });
        setCatalogWarnings(cat.warnings);
        const okGroups = cat.groups.filter((g) => g.status === "ok");
        const warnSuffix = cat.warnings.length > 0 ? ` Avisos: ${cat.warnings.map((w) => w.message).join("; ")}.` : "";

        if (cat.flatModels.length > 0) {
          setModels(cat.flatModels);
          localStorage.setItem("nexusmind_cached_models", JSON.stringify(cat.flatModels));
          setStatusMessage({
            type: cat.warnings.length > 0 ? "info" : "success",
            text: `${cat.flatModels.length} modelos recuperados de ${okGroups.length}/${activeGroups.length} grupo(s) da conta.${warnSuffix}`,
          });
        } else {
          throw new Error(cat.warnings.length > 0 ? cat.warnings.map((w) => w.message).join("; ") : "Nenhum modelo foi retornado pelos provedores ativos.");
        }
      } catch (err: any) {
        setStatusMessage({
          type: "error",
          text: `Erro ao buscar modelos do NexusMind: ${err.message}`,
        });
      } finally {
        setLoadingPull(false);
      }
    };

    const pickTargetGroupForModel = (grps: string[]): string => {
      if (selectedGroupTab !== "all" && selectedGroupTab in activeGroupsMap && grps.includes(selectedGroupTab)) {
        return selectedGroupTab;
      }
      const enabledMatch = grps.find((gid) => activeGroupsMap[gid]?.enabled);
      if (enabledMatch) return enabledMatch;
      const anyMatch = grps.find((gid) => gid in activeGroupsMap);
      if (anyMatch) return anyMatch;
      return activeGroups.find((g) => g.enabled)?.id || activeGroups[0]?.id || "nexusmind_openai";
    };

    // ─────────────────────────────────────────────────────────────────────────
    // MODEL HEALTHCHECK PING (ROTEAMENTO PRECISO POR GRUPO + ANTHROPIC /v1/messages)
    // ─────────────────────────────────────────────────────────────────────────
    const handleTestSingleModel = async (mid: string) => {
      if (isLocalRouterTierModel(mid)) {
        setModelTests((prev: any) => ({
          ...prev,
          [mid]: { status: "testing" },
        }));
        const res = await testRouterTier(ctx, mid);
        if (res.ok) {
          setModelTests((prev: any) => ({
            ...prev,
            [mid]: { status: "ok", latency: res.latencyMs },
          }));
        } else {
          setModelTests((prev: any) => ({
            ...prev,
            [mid]: {
              status: "error",
              errorMsg: res.error || `HTTP ${res.status || "ERR"}`,
              latency: res.latencyMs,
            },
          }));
        }
        return;
      }
      const modelObj = models.find((m) => m.id === mid);
      const grps = getModelGroups(modelObj || mid, activeGroupsMap);
      const targetGroup = pickTargetGroupForModel(grps);
      const targetDef = activeGroupsMap[targetGroup];

      const keyToUse = targetDef?.defaultKey || (await resolveGroupKey(ctx, targetGroup));
      const isAnthropic = targetDef?.platformKey === "anthropic" || targetGroup === "nexusmind_anthropic";
      const endpointUrl = isAnthropic
        ? `${GATEWAY_ANTHROPIC_BASE_URL}/v1/messages`
        : `${GATEWAY_OPENAI_BASE_URL}/chat/completions`;
      const reqHeaders: Record<string, string> = isAnthropic
        ? {
            "x-api-key": keyToUse,
            Authorization: `Bearer ${keyToUse}`,
            "anthropic-version": "2023-06-01",
            "Content-Type": "application/json",
            "User-Agent": "BuzzDesktop/2.3",
          }
        : {
            Authorization: `Bearer ${keyToUse}`,
            "Content-Type": "application/json",
            "User-Agent": "BuzzDesktop/2.3",
          };

      setModelTests((prev: any) => ({
        ...prev,
        [mid]: { status: "testing" },
      }));

      const t0 = Date.now();
      try {
        const res = await ctx.host.request({
          url: endpointUrl,
          method: "POST",
          headers: reqHeaders,
          body: JSON.stringify({
            model: mid,
            messages: [{ role: "user", content: "oi" }],
            max_tokens: isAnthropic ? 16 : 5,
          }),
          timeoutMs: 14000,
        });

        const latency = Date.now() - t0;
        if (res.status === 200) {
          setModelTests((prev: any) => ({
            ...prev,
            [mid]: { status: "ok", latency },
          }));
        } else {
          let errText = `Status ${res.status}`;
          try {
            const parsed = JSON.parse(res.body);
            const rawMsg = parsed.error?.message || parsed.message;
            if (rawMsg) errText = `HTTP ${res.status}: ${rawMsg}`;
          } catch {}
          setModelTests((prev: any) => ({
            ...prev,
            [mid]: { status: "error", errorMsg: errText, latency },
          }));
        }
      } catch (err: any) {
        const latency = Date.now() - t0;
        setModelTests((prev: any) => ({
          ...prev,
          [mid]: { status: "error", errorMsg: err.message, latency },
        }));
      }
    };

    const handleQualifySingleModel = async (mid: string) => {
      const modelObj = models.find((m) => m.id === mid);
      const grps = getModelGroups(modelObj || mid, activeGroupsMap);
      const targetGroup = pickTargetGroupForModel(grps);

      setModelQualifications((prev: any) => ({
        ...prev,
        [mid]: { status: "testing" },
      }));

      const res = await qualifyModelForTier(ctx, mid, targetGroup);
      if (res.ok && res.evalApproved) {
        setModelQualifications((prev: any) => ({
          ...prev,
          [mid]: {
            status: "approved",
            score: res.evalScore,
            latencyMs: res.latencyMs,
            qualifiedTiers: res.qualifiedTiers,
            error: null,
          },
        }));
        setModelTests((prev: any) => ({
          ...prev,
          [mid]: { status: "ok", latency: res.latencyMs ?? undefined },
        }));
        const tiersTxt =
          res.qualifiedTiers.length > 0
            ? ` Entrou nos Tiers: ${res.qualifiedTiers.join(", ")}.`
            : " Aprovado no catálogo de Tiers (pronto para uso no Roteador Local).";
        setStatusMessage({
          type: "success",
          text: `${mid} qualificado com ${res.evalScore} pts (${res.latencyMs ?? "-"}ms).${tiersTxt}`,
        });
      } else {
        const errReason =
          res.error ||
          (!res.online ? "offline" : !res.toolCallOk ? "falhou em tool-calling/schema" : `score ${res.evalScore} < 70`);
        setModelQualifications((prev: any) => ({
          ...prev,
          [mid]: {
            status: "rejected",
            score: res.evalScore,
            latencyMs: res.latencyMs,
            qualifiedTiers: [],
            error: errReason,
          },
        }));
        if (!res.online) {
          setModelTests((prev: any) => ({
            ...prev,
            [mid]: { status: "error", errorMsg: errReason, latency: res.latencyMs ?? undefined },
          }));
        }
        setStatusMessage({
          type: "error",
          text: `${mid} não qualificado para Tier: ${errReason}.`,
        });
      }
    };

    const handleBatchQualifyVisible = async (targetIds?: string[]) => {
      const ids = Array.isArray(targetIds)
        ? targetIds.filter((id) => id && !disabledModels.includes(id))
        : paginatedModels.filter((m) => !disabledModels.includes(m.id)).map((m) => m.id);
      if (ids.length === 0) return;

      setStatusMessage({
        type: "info",
        text: `Rodando teste de qualificação de Tier (Tool-Calling + Schema) em ${ids.length} modelo(s) visíveis...`,
      });

      for (const mid of ids) {
        await handleQualifySingleModel(mid);
      }

      setStatusMessage({
        type: "success",
        text: `Qualificação concluída para os ${ids.length} modelos visíveis. Escadas de Tier atualizadas.`,
      });
    };

    const handleBatchTestVisible = async (targetIds?: string[]) => {
      const ids = Array.isArray(targetIds)
        ? targetIds.filter((id) => id && !disabledModels.includes(id))
        : paginatedModels.filter((m) => !disabledModels.includes(m.id)).map((m) => m.id);
      if (ids.length === 0) return;

      setStatusMessage({
        type: "info",
        text: `Executando healthcheck em lote para ${ids.length} modelos visíveis...`,
      });

      for (const mid of ids) {
        await handleTestSingleModel(mid);
      }

      setStatusMessage({
        type: "success",
        text: `Healthcheck concluído para os modelos visíveis.`,
      });
    };

    const handleBatchDisableUnavailable = async () => {
      const res = await quarantineFailedModelsFromTests({
        ctx,
        modelTests,
        models,
        activeGroupsMap: getActiveGroupsMap(),
      });
      if (res.count === 0 && !res.ok) {
        setStatusMessage({
          type: "info",
          text: res.message,
        });
        return;
      }
      if (res.ok) {
        if (res.quarantined_models) {
          setRouterQuarantines(res.quarantined_models);
        }
        setStatusMessage({
          type: "success",
          text: res.message,
        });
      } else {
        setStatusMessage({
          type: "error",
          text: res.message,
        });
      }
    };

    const handleReleaseRouterQuarantine = async (modelId: string) => {
      const res = await releaseRouterQuarantine(ctx, modelId);
      if (res.ok) {
        if (res.quarantined_models) {
          setRouterQuarantines(res.quarantined_models);
        } else {
          setRouterQuarantines((prev) => {
            const next = { ...prev };
            delete next[modelId.toLowerCase()];
            delete next[modelId];
            return next;
          });
        }
        setStatusMessage({ type: "success", text: res.message });
      } else {
        setStatusMessage({ type: "error", text: res.message });
      }
    };

    const handleToggleModel = (mid: string) => {
      let next: string[];
      if (disabledModels.includes(mid)) {
        next = disabledModels.filter((id) => id !== mid);
      } else {
        next = [...disabledModels, mid];
      }
      setDisabledModels(next);
      localStorage.setItem("nexusmind_disabled_models", JSON.stringify(next));
    };

    const handleEnableFilteredBulk = (targetIds?: string[]) => {
      const idsToEnable = new Set(
        Array.isArray(targetIds) ? targetIds.filter(Boolean) : filteredModels.map((m: any) => m.id)
      );
      if (idsToEnable.size === 0) return;
      const next = disabledModels.filter((id: string) => !idsToEnable.has(id));
      setDisabledModels(next);
      localStorage.setItem("nexusmind_disabled_models", JSON.stringify(next));
      setStatusMessage({ type: "success", text: `${idsToEnable.size} modelo(s) filtrado(s) ativados em massa.` });
    };

    const handleDisableFilteredBulk = (targetIds?: string[]) => {
      const idsToDisable = (
        Array.isArray(targetIds) ? targetIds : filteredModels.map((m: any) => m.id)
      ).filter(Boolean);
      if (idsToDisable.length === 0) return;
      const next = Array.from(new Set([...disabledModels, ...idsToDisable]));
      setDisabledModels(next);
      localStorage.setItem("nexusmind_disabled_models", JSON.stringify(next));
      setStatusMessage({ type: "info", text: `${idsToDisable.length} modelo(s) filtrado(s) desativados em massa.` });
    };

    const handleDisableFreeBulk = () => {
      const freeIds = models
        .map((m: any) => m.id)
        .filter((id: string) => {
          const low = String(id || "").toLowerCase();
          return low.includes(":free") || low.includes("-free") || low.endsWith("free");
        });
      if (freeIds.length === 0) return;
      const next = Array.from(new Set([...disabledModels, ...freeIds]));
      setDisabledModels(next);
      localStorage.setItem("nexusmind_disabled_models", JSON.stringify(next));
      setStatusMessage({ type: "info", text: `${freeIds.length} modelo(s) :free desativados em massa.` });
    };

    const handleToggleAllFiltered = () => {
      const allActive = filteredModels.length > 0 && filteredModels.every((m: any) => !disabledModels.includes(m.id));
      if (allActive) handleDisableFilteredBulk();
      else handleEnableFilteredBulk();
    };

    // ─────────────────────────────────────────────────────────────────────────
    // SYNC MODELS TO BUZZ DESKTOP (T177: CATÁLOGO COMPLETO PI + PARIDADE GOOSE)
    // ─────────────────────────────────────────────────────────────────────────
    const handleSyncModelsToBuzz = async () => {
      setLoadingSync(true);
      setStatusMessage({
        type: "info",
        text: "Sincronizando catálogo de modelos por grupo...",
      });

      try {
        // T181: sincronização dinâmica via user_get_model_catalog (com fallback + single-flight)
        const catalogSync = await catalogService.sync({ force: true, reason: "manual" });
        if (catalogSync.snapshot && catalogSync.status !== "error") {
          setCatalogSnapshot(catalogSync.snapshot);
          const flatMap = new Map<string, any>();
          for (const g of catalogSync.snapshot.groups || []) {
            const gid = String(g?.provider_id || "").trim();
            if (!gid) continue;
            for (const cm of g.models || []) {
              const mid = String(cm?.id || "").trim();
              if (!mid) continue;
              const existing = flatMap.get(mid);
              if (existing) {
                if (!existing.groups.includes(gid)) existing.groups.push(gid);
              } else {
                flatMap.set(mid, {
                  id: mid,
                  name: cm.name || mid,
                  primaryGroup: gid,
                  groups: [gid],
                });
              }
            }
          }
          const flat = Array.from(flatMap.values());
          if (flat.length > 0) {
            setModels(flat);
            try {
              localStorage.setItem("nexusmind_cached_models", JSON.stringify(flat));
            } catch {}
          }
          const now = new Date().toLocaleTimeString("pt-BR", {
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
          });
          setLastSyncTime(now);
          try {
            localStorage.setItem("nexusmind_last_sync_time", now);
          } catch {}
          if (catalogSync.banner) {
            setStatusMessage({ type: "success", text: catalogSync.banner });
          } else if (catalogSync.unchanged) {
            setStatusMessage({
              type: "info",
              text: "Catálogo já está sincronizado (sem mudanças no hash).",
            });
          } else {
            setStatusMessage({
              type: "success",
              text: "Catálogo de modelos sincronizado.",
            });
          }
          setLoadingSync(false);
          return;
        }

        const localKeys = await readAllLocalGroupKeys(ctx).catch(() => ({} as Record<string, string>));
        const syncProviders = Object.values(buildDynamicSyncProviders(activeGroups));
        const effectiveKeys: Record<string, string> = {};
        for (const grp of activeGroups) {
          const k = grp.defaultKey || localKeys[grp.id] || (await resolveGroupKey(ctx, grp.id));
          effectiveKeys[grp.id] = isUsableApiKeySecret(k) ? k : "";
        }

        // Busca catálogo real por grupo direto do GET /v1/models (sem truncamento de 1 modelo e sem mistura)
        const cat = await getGroupCatalog(ctx as any, {
          groups: activeGroups,
          localKeys: effectiveKeys,
          disabledModels,
          includeRouter: true,
        });
        setCatalogWarnings(cat.warnings);
        if (cat.flatModels.length > 0) {
          setModels(cat.flatModels);
          try { localStorage.setItem("nexusmind_cached_models", JSON.stringify(cat.flatModels)); } catch {}
        }

        const groupModelsMap: Record<string, string[]> = {};
        for (const sp of syncProviders) {
          const fromGroup = (cat.modelsByProvider[sp.id] || []).filter(
            (mid) => mid && !disabledModels.includes(mid) && !isUnsupportedAgentModel(mid)
          );
          groupModelsMap[sp.id] = fromGroup;
        }

        // Inclui Responses API se OpenAI estiver ativo (Pi 1.8.0: api=openai-responses, baseUrl=/v1)
        if (effectiveKeys.nexusmind_openai && !syncProviders.some((p) => p.id === "nexusmind_responses")) {
          syncProviders.push({
            id: "nexusmind_responses",
            groupName: "NexusMind Responses",
            engine: "openai",
            api_key_env: "OPENAI_API_KEY",
            base_url: GATEWAY_OPENAI_BASE_URL,
            display_name: "NexusMind Responses",
            description: "OpenAI Responses API via NexusMind",
            default_ctx: 131072,
            default_out: 8192,
            default_model: groupModelsMap.nexusmind_openai?.[0] || "gpt-5",
            pi_api: "openai-responses",
            pi_baseUrl: GATEWAY_OPENAI_BASE_URL,
            platform: "responses",
            rate_multiplier: 1,
            enabled: true,
          });
          effectiveKeys.nexusmind_responses = effectiveKeys.nexusmind_openai;
          groupModelsMap.nexusmind_responses = [...(groupModelsMap.nexusmind_openai || [])];
        }

        // Ordena modelos por ranking mantendo 100% do catálogo (sem teto arbitrário de 40 no Goose)
        let usageData: { byModel: Record<string, any>; sampleSize: number } = { byModel: {}, sampleSize: 0 };
        try {
          usageData = await loadGatewayUsageByModel(ctx);
        } catch {}
        const gooseModelsMap = selectTopGooseModelsByGroup({
          groupModelsMap,
          groups: activeGroupsMap,
          catalogModels: cat.flatModels.length > 0 ? cat.flatModels : models,
          usageByModel: usageData.byModel,
          usageSampleSize: usageData.sampleSize,
          liveProbes: modelTests,
          limit: GOOSE_MAX_MODELS_PER_GROUP,
        });

        const syncPayload = {
          effectiveKeys,
          providers: syncProviders,
          groupModels: groupModelsMap,
          gooseModels: gooseModelsMap,
          catalog: cat.catalog,
          includeRouter: true,
        };

        const pythonSyncScript = `
import os, sys, json
payload = json.loads(${JSON.stringify(JSON.stringify(syncPayload))})
scripts_dir = os.path.expanduser("~/.buzz/REPOS/nexusmind-buzz-plugin/scripts")
if os.path.isdir(scripts_dir) and scripts_dir not in sys.path:
    sys.path.insert(0, scripts_dir)
import sync_providers
res = sync_providers.sync_from_payload(payload, update_keychain=True)
print("SYNC_SUCCESS", json.dumps(res))
`;
        let syncResult: any = null;
        if (ctx.host && ctx.host.spawn) {
          let stdout = "";
          const proc = await ctx.host.spawn("python", {
            args: [pythonSyncScript],
            onStdout: (chunk: string) => {
              stdout += chunk;
            },
          });
          await proc.exited;
          const markerIdx = stdout.lastIndexOf("SYNC_SUCCESS ");
          if (markerIdx !== -1) {
            try {
              syncResult = JSON.parse(stdout.slice(markerIdx + "SYNC_SUCCESS ".length).trim());
            } catch {}
          }
          await registerRouterProviderViaPlugin(ctx).catch(() => {});
        }

        const now = new Date().toLocaleTimeString("pt-BR", {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        });
        setLastSyncTime(now);
        localStorage.setItem("nexusmind_last_sync_time", now);

        const piTotal = Object.values(groupModelsMap).reduce((acc, arr) => acc + arr.length, 0);
        const gooseTotal = Object.values(gooseModelsMap).reduce((acc, arr) => acc + arr.length, 0);
        const allWarnings = [...cat.warnings];
        if (Array.isArray(syncResult?.warnings)) {
          for (const w of syncResult.warnings) {
            if (w?.message && !allWarnings.some((x) => x.providerId === w.provider_id && x.code === w.code)) {
              allWarnings.push({
                code: w.code,
                providerId: w.provider_id,
                groupName: w.group_name,
                message: w.message,
              });
            }
          }
        }
        setCatalogWarnings(allWarnings);
        const warnText = allWarnings.length > 0 ? ` Avisos: ${allWarnings.map((w) => w.message).join("; ")}.` : "";
        setStatusMessage({
          type: allWarnings.length > 0 ? "info" : "success",
          text: `Sincronização concluída (${syncProviders.length} provedores): ${piTotal} modelos atualizados — ${PI_RESTART_NOTICE}${warnText}`,
        });
        try {
          (ctx as any)?.notifications?.notify?.({
            title: "NexusMind Gateway",
            body: `Catálogo atualizado com ${piTotal} modelos (${syncProviders.length} provedores).${warnText}`,
          });
        } catch {}
      } catch (err: any) {
        setStatusMessage({
          type: "error",
          text: `Erro ao sincronizar com Buzz: ${err.message}`,
        });
      } finally {
        setLoadingSync(false);
      }
    };

    // ─────────────────────────────────────────────────────────────────────────
    // FILTERING & PAGINATION (DYNAMIC ACCOUNT GROUP ROUTING & COUNTS)
    // ─────────────────────────────────────────────────────────────────────────
    const groupCounts = React.useMemo(() => {
      const counts: Record<string, number> = { all: models.length };
      for (const g of activeGroups) {
        counts[g.id] = 0;
      }
      for (const m of models) {
        const grps = getModelGroups(m, activeGroupsMap);
        for (const g of grps) {
          counts[g] = (counts[g] ?? 0) + 1;
        }
      }
      return counts;
    }, [models, activeGroups, activeGroupsMap]);

    const statusCounts = React.useMemo(() => {
      const scoped = models.filter((m: any) => {
        if (selectedGroupTab !== "all") {
          const grps = getModelGroups(m);
          if (!grps.includes(selectedGroupTab)) return false;
        }
        return true;
      });
      let active = 0;
      let disabled = 0;
      let online = 0;
      let error = 0;
      for (const m of scoped) {
        const mid = m.id || "";
        if (disabledModels.includes(mid)) disabled++;
        else active++;
        const t = modelTests[mid];
        if (t?.status === "ok") online++;
        else if (t?.status === "error") error++;
      }
      return { all: scoped.length, active, disabled, online, error };
    }, [models, selectedGroupTab, disabledModels, modelTests]);

    const filteredModels = React.useMemo(() => {
      return models.filter((m: any) => {
        const mid = m.id || "";
        const lower = mid.toLowerCase();

        // Group tab filter via canonical model groups
        if (selectedGroupTab !== "all") {
          const grps = getModelGroups(m);
          if (!grps.includes(selectedGroupTab)) return false;
        }

        // Status & healthcheck filter
        const isDisabled = disabledModels.includes(mid);
        const testStatus = modelTests[mid]?.status;
        if (statusFilter === "active" && isDisabled) return false;
        if (statusFilter === "disabled" && !isDisabled) return false;
        if (statusFilter === "online" && testStatus !== "ok") return false;
        if (statusFilter === "error" && testStatus !== "error") return false;

        // Feature filters
        if (filterFree && !lower.includes(":free") && !lower.includes("free")) return false;
        if (
          filterReasoning &&
          !lower.includes("reasoning") &&
          !lower.includes("think") &&
          !lower.includes("r1") &&
          !lower.includes("luna")
        ) {
          return false;
        }

        // Search query
        if (searchQuery.trim() && !lower.includes(searchQuery.trim().toLowerCase())) {
          return false;
        }

        return true;
      });
    }, [models, selectedGroupTab, statusFilter, disabledModels, modelTests, filterFree, filterReasoning, searchQuery]);

    const totalPages = pageSize === 0 ? 1 : Math.max(1, Math.ceil(filteredModels.length / (pageSize || 15)));

    // Clamping: ensure currentPage never exceeds totalPages on filter/page size changes
    React.useEffect(() => {
      if (currentPage > totalPages) {
        setCurrentPage(totalPages);
      }
    }, [totalPages, currentPage]);

    const paginatedModels =
      pageSize === 0
        ? filteredModels
        : filteredModels.slice((currentPage - 1) * pageSize, currentPage * pageSize);

    // ─────────────────────────────────────────────────────────────────────────
    // RENDER: SETTINGS CARD (COMPACT VIEW FOR BUZZ PREFERENCES)
    // ─────────────────────────────────────────────────────────────────────────
    if (isSettingsCard) {
      const openFullPage = () => {
        try {
          if ((ctx as any).navigation?.open) {
            (ctx as any).navigation.open({
              version: 1,
              kind: "page",
              pluginId: "digital.nexusmind.buzz",
              pageId: "nexusmind",
            });
            return;
          }
          if ((ctx as any).navigation?.navigate) {
            (ctx as any).navigation.navigate("nexusmind");
            return;
          }
        } catch {}
        window.location.hash = "#/nexusmind";
      };

      return h(
        "div",
        {
          "data-nexusmind-root": "true",
          className: "nm-card-pad",
          style: { display: "flex", flexDirection: "column", gap: "12px" },
        },
        h("style", { "data-nexusmind-theme": "true" }, NEXUSMIND_THEME_CSS),
        h(
          "div",
          {
            style: {
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "10px",
              flexWrap: "wrap",
            },
          },
          h(
            "div",
            { style: { display: "flex", alignItems: "center", gap: "10px" } },
            h("div", { className: "nm-brand-icon", style: { width: "32px", height: "32px" } }, SVG_ICONS.dashboard({ h, width: 16, height: 16 })),
            h(
              "div",
              null,
              h(
                "div",
                { style: { display: "flex", alignItems: "center", gap: "6px" } },
                h("span", { style: { fontWeight: "600", fontSize: "13px", color: "var(--nm-fg)" } }, "NexusMind Gateway"),
                h("span", { className: "nm-pill", "data-tone": "accent", style: { fontSize: "10px" } }, "v2.8")
              ),
              h(
                "div",
                { className: "nm-num", style: { fontSize: "11px", color: "var(--nm-muted)" } },
                `${resolveAccountDisplayLabel(profileData, savedAccount)} · ${
                  profileData && typeof profileData.balance === "number"
                    ? `$${profileData.balance.toFixed(2)}${profileState.status === "stale" ? ` (${formatResourceStatusLabel(profileState)})` : ""}`
                    : formatResourceStatusLabel(profileState)
                } · ${models.length} modelos`
              )
            )
          ),
          h(
            "button",
            { type: "button", className: "nm-btn", onClick: openFullPage },
            "Abrir Cockpit ↗"
          )
        ),
        h(
          "div",
          { style: { display: "flex", gap: "8px", flexWrap: "wrap" } },
          h(
            "button",
            { type: "button", className: "nm-btn", onClick: handlePullModelsFromNexusMind, disabled: loadingPull },
            loadingPull ? "Puxando..." : "Puxar Modelos"
          ),
          h(
            "button",
            { type: "button", className: "nm-btn", "data-variant": "primary", onClick: handleSyncModelsToBuzz, disabled: loadingSync },
            loadingSync ? "Sincronizando..." : "Sincronizar no Buzz"
          )
        )
      );
    }

    // ─────────────────────────────────────────────────────────────────────────
    // RENDER: DISCONNECTED HERO VIEW (CLEAN, FOCUSED, NO CLUTTER)
    // ─────────────────────────────────────────────────────────────────────────
    const renderDisconnectedHero = () => {
      return h(
        "div",
        {
          style: {
            maxWidth: "520px",
            margin: "48px auto",
            backgroundColor: "var(--bg-panel, #1a1a1a)",
            border: "1px solid var(--border-primary, #2e2e2e)",
            borderRadius: "12px",
            padding: "28px 32px",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            textAlign: "center",
          },
        },
        h(
          "div",
          {
            style: {
              width: "44px",
              height: "44px",
              borderRadius: "10px",
              backgroundColor: "var(--affordance-subtle, #282828)",
              border: "1px solid var(--border-primary, #333333)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "var(--text-primary, #ffffff)",
              marginBottom: "14px",
            },
          },
          SVG_ICONS.plug({ h, width: 22, height: 22 })
        ),
        h(
          "h1",
          { style: { fontSize: "18px", fontWeight: "600", margin: "0 0 6px", color: "var(--text-primary, #ffffff)" } },
          "NexusMind Gateway"
        ),
        h(
          "p",
          {
            style: {
              fontSize: "13px",
              color: "var(--text-tertiary, #a4a4a4)",
              lineHeight: "1.5",
              margin: "0 0 22px",
            },
          },
          "Conecte sua conta NexusMind para sincronizar modelos OpenAI, Anthropic Claude, Google Gemini e xAI Grok com os agentes do Buzz Desktop."
        ),
        h(
          "button",
          {
            type: "button",
            className: "nm-btn",
            "data-variant": "primary",
            onClick: handleStartOAuthFlow,
            disabled: authInFlight,
            style: { width: "100%", padding: "10px 18px", fontSize: "13px", marginBottom: "10px" },
          },
          SVG_ICONS.plug({ h, width: 15, height: 15 }),
          authInFlight ? "Aguardando no Navegador..." : "Conectar via OAuth / MCP"
        ),
        h(
          "div",
          { style: { display: "flex", gap: "8px", width: "100%", marginBottom: "20px" } },
          h(
            "button",
            {
              onClick: handleOpenInBrowser,
              style: {
                flex: "1",
                borderRadius: "6px",
                padding: "8px 12px",
                backgroundColor: "var(--affordance-subtle, #232323)",
                color: "var(--text-primary, #ffffff)",
                border: "1px solid var(--border-primary, #333333)",
                cursor: "pointer",
                fontSize: "12px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "6px",
              },
            },
            SVG_ICONS.external({ h, width: 13, height: 13 }),
            "Abrir no Navegador"
          ),
          h(
            "button",
            {
              onClick: handleCopyAuthUrl,
              style: {
                flex: "1",
                borderRadius: "6px",
                padding: "8px 12px",
                backgroundColor: "var(--affordance-subtle, #232323)",
                color: "var(--text-primary, #ffffff)",
                border: "1px solid var(--border-primary, #333333)",
                cursor: "pointer",
                fontSize: "12px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "6px",
              },
            },
            SVG_ICONS.copy({ h, width: 13, height: 13 }),
            "Copiar Link"
          )
        ),
        h(
          "div",
          {
            style: {
              width: "100%",
              height: "1px",
              backgroundColor: "var(--border-primary, #2e2e2e)",
              marginBottom: "16px",
            },
          }
        ),
        h(
          "div",
          { style: { width: "100%", textAlign: "left" } },
          h(
            "label",
            { style: { fontSize: "11px", color: "var(--text-tertiary, #a4a4a4)", display: "block", marginBottom: "6px" } },
            "Ou conecte manualmente com API Key (sk-...) ou Token:"
          ),
          h(
            "div",
            { style: { display: "flex", gap: "8px" } },
            h("input", {
              type: "password",
              placeholder: "sk-... ou mcp_at_...",
              value: manualKeyInput,
              onChange: (e: any) => setManualKeyInput(e.target.value),
              style: {
                flex: "1",
                backgroundColor: "var(--surface-inset, #101010)",
                border: "1px solid var(--border-primary, #333333)",
                borderRadius: "6px",
                padding: "8px 12px",
                color: "var(--text-primary, #ffffff)",
                fontSize: "12px",
                outline: "none",
              },
            }),
            h(
              "button",
              {
                type: "button",
                className: "nm-btn",
                "data-variant": "primary",
                onClick: handleManualKeyConnect,
                style: { padding: "8px 14px" },
              },
              "Conectar"
            )
          )
        )
      );
    };

    // ─────────────────────────────────────────────────────────────────────────
    // RENDER: NATIVE CONNECTED COCKPIT (FULL-WIDTH RESPONSIVE WORKSPACE)
    // ─────────────────────────────────────────────────────────────────────────
    return h(
      "div",
      {
        "data-nexusmind-root": "true",
        className: "nm-workspace",
      },
      h("style", { "data-nexusmind-theme": "true" }, NEXUSMIND_THEME_CSS),
      !isConnected
        ? h("div", { className: "nm-container" }, renderDisconnectedHero())
        : h(
            "div",
            { className: "nm-container" },
            // 1. CASCA V3 DO NEXUSMIND (T160: marca + saúde + ações + 6 abas em uma linha)
            (() => {
              const activeModelsCount = countActiveCatalogModels(models, disabledModels, catalogSnapshot);
              const shellTabs = buildV3ShellTabs({
                activeModelsCount,
                agentsCount: buzzAgentsCount,
                devShowcaseEnabled,
              });

              const gatewayHealth = deriveGatewayHealth({
                routerHealth,
                profileStatus: profileState.status,
                dashboardStatus: dashboardState.status,
                modelsCount: models.length,
              });

              const handleOpenRecharge = async () => {
                try {
                  if (ctx.host && ctx.host.spawn) {
                    await ctx.host.spawn("open", { args: [NEXUSMIND_RECHARGE_URL] });
                    return;
                  }
                } catch {}
                try {
                  if (typeof window !== "undefined" && window.open) {
                    window.open(NEXUSMIND_RECHARGE_URL, "_blank");
                  }
                } catch {}
              };

              const accountName = resolveAccountDisplayLabel(profileData, savedAccount);

              const shellActions = h(
                "div",
                { className: "nm-shell-actions" },
                h(
                  "span",
                  { className: "nm-account", title: accountName },
                  accountName,
                  h(
                    "button",
                    {
                      type: "button",
                      className: "nm-btn",
                      "data-variant": "ghost",
                      onClick: handleDisconnect,
                      title: "Desconectar conta",
                      "aria-label": "Desconectar conta",
                      style: { padding: "0 4px", fontSize: "11px" },
                    },
                    "✕"
                  )
                ),
                h(
                  "button",
                  {
                    type: "button",
                    className: "nm-btn",
                    onClick: handleOpenRecharge,
                    title: `Abrir recarga (${NEXUSMIND_RECHARGE_URL})`,
                  },
                  "Recarregar saldo"
                ),
                h(
                  "button",
                  {
                    type: "button",
                    className: "nm-btn",
                    "data-variant": "primary",
                    onClick: handleSyncModelsToBuzz,
                    disabled: loadingSync,
                  },
                  SVG_ICONS.sync({ h, width: 13, height: 13 }),
                  loadingSync ? "Sincronizando..." : "Sincronizar modelos"
                )
              );

              // 2. BARRA DE STATUS DISCRETA (T204: conectado nunca pede colar chave; grupo sem chave oferece 'Criar chave para <grupo>')
              const keylessGroups =
                activeSection === "models" ? [] : (catalogSnapshot?.groups || []).filter((g) => !g.has_key);
              const statusBanner =
                statusMessage || keylessGroups.length > 0
                  ? h(
                      "div",
                      { style: { display: "flex", flexDirection: "column", gap: "8px" } },
                      statusMessage
                        ? h(
                            "div",
                            {
                              className: "nm-status-banner",
                              role: "status",
                              "data-tone":
                                statusMessage.type === "success"
                                  ? "ok"
                                  : statusMessage.type === "error"
                                  ? "danger"
                                  : "info",
                            },
                            h("span", null, statusMessage.text),
                            h(
                              "button",
                              {
                                type: "button",
                                className: "nm-status-banner-close",
                                onClick: () => setStatusMessage(null),
                                "aria-label": "Fechar mensagem",
                              },
                              "✕"
                            )
                          )
                        : null,
                      ...keylessGroups.map((grp) =>
                        h(
                          "div",
                          {
                            key: `keyless-group-${grp.id}`,
                            className: "nm-status-banner",
                            role: "status",
                            "data-tone": "info",
                            "data-keyless-banner": grp.provider_id,
                          },
                          h(
                            "span",
                            null,
                            `${grp.name}: sem chave ativa na sua conta.`
                          ),
                          h(
                            "button",
                            {
                              type: "button",
                              className: "nm-btn",
                              "data-variant": "primary",
                              "data-create-key-btn": grp.provider_id,
                              disabled: creatingKeyGroup === grp.provider_id,
                              onClick: () => void handleCreateGroupKey(grp),
                              style: { padding: "4px 10px", fontSize: "12px" },
                            },
                            creatingKeyGroup === grp.provider_id
                              ? "Criando chave..."
                              : `Criar chave para ${grp.name}`
                          )
                        )
                      )
                    )
                  : null;

              const sectionBody =
                activeSection === "overview"
                  ? h(OverviewTab, {
                      token: mcpToken !== "connected" ? mcpToken : "",
                      loadToken: () => loadPersistedAccountToken(ctx),
                      catalogSnapshot,
                    })
                  : activeSection === "showcase" && devShowcaseEnabled
                  ? h(DevShowcaseTab, { hostUI })
                  : activeSection === "routing"
                  ? h(RoutingTab, {
                      hostUI,
                      quarantinesCount: Object.keys(quarantines).length,
                      rankingElement: h(ModelRankingTab, {
                        models,
                        disabledModels,
                        modelTests,
                        onTestSingleModel: handleTestSingleModel,
                        onNotify: setStatusMessage,
                        vipPolicy,
                        onSetModelAccessMode: handleSetModelAccessMode,
                        onQuickProtectVips: handleQuickProtectVips,
                        qualityBench,
                        onUpdateQualityBench: setQualityBench,
                        quarantines,
                        catalogSnapshot,
                        hostUI,
                      }),
                      routerElement: h(LocalRouterTab, {
                        models,
                        activeGroups,
                        onNotify: setStatusMessage,
                        hostUI,
                      }),
                      autopilotElement: h(AutopilotFailoverTab, {
                        models,
                        disabledModels,
                        vipPolicy,
                        onUpdateVipPolicy: handleUpdateVipPolicy,
                        autopilotCfg,
                        onUpdateAutopilotCfg: (next: AutopilotConfig) => {
                          setAutopilotCfg(next);
                          saveAutopilotConfig(next);
                        },
                        quarantines,
                        onRefreshQuarantines: () => setQuarantines(loadQuarantines()),
                        qualityBench,
                        onUpdateQualityBench: setQualityBench,
                        failoverLog,
                        onRefreshFailoverLog: () => setFailoverLog(loadFailoverLog()),
                        rankingSnapshot: liveRankingSnapshot,
                        onNotify: setStatusMessage,
                        hostUI,
                      }),
                    })
                  : activeSection === "usage"
                  ? h(UsageTab, {
                      token: mcpToken !== "connected" ? mcpToken : "",
                      loadToken: () => loadPersistedAccountToken(ctx),
                      hostUI,
                      onNotify: (text: string) => setStatusMessage({ type: "info", text }),
                    })
                  : activeSection === "quality"
                  ? h(QualityTab, {
                      token: mcpToken !== "connected" ? mcpToken : "",
                      loadToken: () => loadPersistedAccountToken(ctx),
                      qualityBench,
                      onNotify: setStatusMessage,
                      onMeasureNow: async (onProgress: (msg: string) => void) => {
                        await hydrateCanonicalGroupKeys(ctx).catch(() => {});
                        const localKeys = await readAllLocalGroupKeys(ctx).catch(() => ({} as Record<string, string>));
                        const resolveGroupWithKey = (groupId?: string) => {
                          const base = (groupId && (activeGroupsMap as any)[groupId]) || activeGroups[0] || CANONICAL_GROUPS.nexusmind_openai;
                          const hydratedKey = localKeys[base.id] || base.defaultKey || "";
                          return { ...base, defaultKey: hydratedKey };
                        };

                        let candidates = (liveRankingSnapshot?.models || [])
                          .filter((r) => !r.isDisabled && r.model)
                          .slice(0, 8)
                          .map((r) => ({
                            model: r.model,
                            group: resolveGroupWithKey(r.group),
                          }));

                        if (candidates.length === 0 && Array.isArray(models) && models.length > 0) {
                          candidates = models
                            .filter((m: any) => m?.id && !disabledModels.includes(m.id))
                            .slice(0, 8)
                            .map((m: any) => {
                              const grps = getModelGroups(m, activeGroupsMap);
                              return {
                                model: m.id,
                                group: resolveGroupWithKey(grps[0]),
                              };
                            });
                        }

                        if (candidates.length === 0) {
                          candidates = activeGroups
                            .filter((g) => g?.defaultModel)
                            .slice(0, 8)
                            .map((g) => ({
                              model: g.defaultModel,
                              group: resolveGroupWithKey(g.id),
                            }));
                        }

                        if (candidates.length === 0) {
                          setStatusMessage({
                            type: "error",
                            text: "Nenhum modelo ativo encontrado para medir. Sincronize o catálogo primeiro.",
                          });
                          return;
                        }

                        onProgress(`Medindo 0/${candidates.length}...`);
                        const updated = await runBatchQualityBench(
                          ctx,
                          candidates,
                          (done, total) => onProgress(`Medindo ${done}/${total}...`)
                        );
                        setQualityBench(updated);
                        const testedResults = candidates.map((c) => updated[c.model]).filter(Boolean);
                        const passed = testedResults.filter((r) => r.online && r.toolCallOk).length;
                        const missingKeyCount = testedResults.filter((r) => r.errorKind === "auth_error").length;
                        setStatusMessage({
                          type: passed > 0 ? "success" : "info",
                          text:
                            missingKeyCount > 0
                              ? `Medição concluída (${candidates.length} modelos): ${passed} aprovados, ${missingKeyCount} sem chave local.`
                              : `Medição concluída para ${candidates.length} modelos (${passed} aprovados).`,
                        });
                      },
                    })
                  : activeSection === "agents"
                  ? h(NexusMindAgentsTab, {
                      models,
                      disabledModels,
                      modelTests,
                      onNotify: setStatusMessage,
                      vipPolicy,
                      onToggleVipAgent: handleToggleVipAgent,
                      onFailoverAgent: (agentKey: string) =>
                        handleFailoverAgent(agentKey, "Failover manual pela aba Agentes", "manual"),
                      agentUsageBySlug,
                      hostUI,
                      renderModelMark: (modelId: string, groupId?: string) =>
                        renderBrandIcon(React, {
                          model: modelId,
                          groupId,
                          size: 16,
                          hostUI,
                        }),
                    })
                  : h(ModelsTab, {
                      models,
                      disabledModels,
                      activeGroups,
                      activeGroupsMap,
                      isOfflineGroups,
                      getModelGroups,
                      modelTests,
                      modelQualifications,
                      qualityBench,
                      quarantines,
                      vipPolicy,
                      usageByModelCache,
                      loadingCatalog: loadingPull,
                      token: mcpToken !== "connected" ? mcpToken : "",
                      loadToken: () => loadPersistedAccountToken(ctx),
                      hostUI,
                      onToggleModel: handleToggleModel,
                      onTestSingleModel: handleTestSingleModel,
                      onQualifySingleModel: handleQualifySingleModel,
                      onSetModelAccessMode: handleSetModelAccessMode,
                      onEnableFilteredBulk: handleEnableFilteredBulk,
                      onDisableFilteredBulk: handleDisableFilteredBulk,
                      onDisableFreeBulk: handleDisableFreeBulk,
                      onBatchTestVisible: handleBatchTestVisible,
                      onBatchQualifyVisible: handleBatchQualifyVisible,
                      onQuickProtectVips: handleQuickProtectVips,
                      onBatchDisableUnavailable: handleBatchDisableUnavailable,
                      routerQuarantines,
                      onReleaseRouterQuarantine: handleReleaseRouterQuarantine,
                      onPullModels: handleSyncModelsToBuzz,
                      catalogSnapshot,
                      isConnected,
                      onCreateGroupKey: handleCreateGroupKey,
                      creatingKeyGroup,
                      onSaveGroupLocalSecret: (pid: string, secret: string) =>
                        handleSaveGroupLocalSecret(pid, secret),
                      savingLocalSecretGroup,
                    });

                            return renderAppShell(React, {
                title: "NexusMind",
                icon: "N",
                statusBadge: renderGatewayHealthPill(React, gatewayHealth),
                tabs: shellTabs,
                activeTab: activeSection,
                onTabChange: (tab) => setActiveSection(tab),
                tabVariant: "navigation",
                tabsStyle: "v3",
                navLabel: "Navegação do NexusMind",
                actions: shellActions,
                banner: statusBanner,
                hostUI,
                children: sectionBody,
              });
            })()
          )
    );
  }

  // Register Buzz Page (Workspace Layout fills full width without document-style margins)
  ctx.pages.register({
    id: "nexusmind",
    title: "NexusMind Gateway",
    layout: "workspace",
    primary: true,
    placement: "topbar",
    icon: ICON,
    component: function NexusMindMainPage() {
      return h(NexusMindComponent, { isSettingsCard: false });
    },
  });

  // Register Settings Card
  if (ctx.settingsCards) {
    ctx.settingsCards.register({
      id: "nexusmind-settings",
      title: "NexusMind Gateway",
      group: "AI Models & Gateways",
      component: function NexusMindSettings() {
        return h(NexusMindComponent, { isSettingsCard: true });
      },
    });
  }

  // ── AUTOPILOTO & LISTENER DE FAILOVER EM BACKGROUND (RAIZ DO PLUGIN — INDEPENDE DA ABA ABERTA) ──
  const bgHandledErrorSigs = new Set<string>();
  const bgInFlightAgents = new Set<string>();

  const runBackgroundFailover = async (
    agentKeyOrName: string,
    errorText: string,
    trigger: FailoverEvent["trigger"],
    httpStatus?: number
  ) => {
    const dedup = String(agentKeyOrName || "").trim().toLowerCase();
    if (!dedup || bgInFlightAgents.has(dedup)) return;
    bgInFlightAgents.add(dedup);
    try {
      const cfg = loadAutopilotConfig();
      const vipPol = loadVipPolicy();
      const qBench = loadSavedQualityBench();
      let cachedModels: any[] = [];
      let disabledList: string[] = [];
      try {
        const rawM = localStorage.getItem("nexusmind_cached_models");
        if (rawM) cachedModels = JSON.parse(rawM);
        const rawD = localStorage.getItem("nexusmind_disabled_models");
        if (rawD) disabledList = JSON.parse(rawD);
      } catch {}
      const usage = await loadGatewayUsageByModel(ctx).catch(() => ({ byModel: {}, sampleSize: 0 }));
      const dynamicGroupsMap = getActiveGroupsMap() as any;
      const rankSnap = buildModelRankingSnapshot({
        catalogModels: cachedModels,
        groups: dynamicGroupsMap,
        usageByModel: usage.byModel,
        usageSampleSize: usage.sampleSize,
        disabledModels: disabledList,
        tier: "geral",
        policy: loadSavedRoutingPolicy(),
        vipPolicy: vipPol,
        qualityBench: qBench,
        quarantines: loadQuarantines(),
      });
      await executeAgentFailover(ctx, dynamicGroupsMap, {
        agentKeyOrName,
        errorText,
        httpStatus,
        trigger,
        rankingSnapshot: rankSnap,
        vipPolicy: vipPol,
        qualityBench: qBench,
        disabledModels: disabledList,
        wakeAfter: cfg.wakeOnFailover,
        notify: cfg.notifyOnFailover,
      });
    } catch (err) {
      console.warn("[NEXUSMIND] Falha no failover em background:", err);
    } finally {
      bgInFlightAgents.delete(dedup);
    }
  };

  const onBgOrgfyFailover = (e: any) => {
    const detail = e?.detail || e || {};
    const target = detail.agentKey || detail.agente || detail.agentName || detail.agent_pubkey;
    if (!target) return;
    const rawStatus = Number(detail.httpStatus ?? detail.status ?? detail.statusCode);
    const httpStatus = Number.isFinite(rawStatus) && rawStatus >= 100 && rawStatus <= 599 ? rawStatus : undefined;
    void runBackgroundFailover(
      String(target),
      String(detail.error || detail.reason || "orgfy.failover.requested"),
      "orgfy_event",
      httpStatus
    );
  };

  try {
    if (typeof window !== "undefined" && window.addEventListener) {
      window.addEventListener("orgfy.failover.requested", onBgOrgfyFailover);
    }
    const bus = (ctx as any)?.events || (ctx as any)?.bus;
    if (typeof bus?.on === "function") {
      bus.on("orgfy.failover.requested", onBgOrgfyFailover);
    }
  } catch {}

  let bgAutopilotTimer: any = null;
  const startBgAutopilotTimer = () => {
    if (bgAutopilotTimer) clearInterval(bgAutopilotTimer);
    const cfg = loadAutopilotConfig();
    const intervalMs = Math.max(5, cfg.pollIntervalSec || 12) * 1000;
    bgAutopilotTimer = setInterval(() => {
      const liveCfg = loadAutopilotConfig();
      if (!liveCfg.enabled) return;
      const detected = scanLiveAgentErrors(ctx);
      for (const err of detected) {
        if (bgHandledErrorSigs.has(err.signature)) continue;
        bgHandledErrorSigs.add(err.signature);
        void runBackgroundFailover(err.agentKey, err.errorText, "watchdog");
      }
    }, intervalMs);
    if (typeof bgAutopilotTimer?.unref === "function") {
      bgAutopilotTimer.unref();
    }
  };
  startBgAutopilotTimer();

  if (typeof (ctx as any)?.on === "function") {
    (ctx as any).on("dispose", () => {
      if (bgAutopilotTimer) {
        clearInterval(bgAutopilotTimer);
        bgAutopilotTimer = null;
      }
      try {
        if (typeof window !== "undefined" && window.removeEventListener) {
          window.removeEventListener("orgfy.failover.requested", onBgOrgfyFailover);
        }
        const bus = (ctx as any)?.events || (ctx as any)?.bus;
        if (typeof bus?.off === "function") {
          bus.off("orgfy.failover.requested", onBgOrgfyFailover);
        }
      } catch {}
    });
  }

  // ── HELPERS DE REDE OFICIAIS DO BUZZ HOST (CSP-SAFE VIA ctx.host.request) ──
  const hostGetJson = async (url: string, bearerToken: string, timeoutMs = 10000) => {
    if (!ctx?.host?.request) {
      throw new Error("ctx.host.request indisponível neste runtime do Buzz");
    }
    const t0 = performance.now();
    const res = await ctx.host.request({
      url,
      method: "GET",
      headers: {
        Authorization: `Bearer ${bearerToken}`,
        Accept: "application/json",
        "User-Agent": "BuzzDesktop/NexusMindPlugin",
      },
      timeoutMs,
    });
    const latencyMs = Math.round(performance.now() - t0);
    let parsed: any = null;
    try {
      parsed = res.body ? JSON.parse(res.body) : null;
    } catch {
      parsed = null;
    }
    return { status: res.status, body: res.body, json: parsed, latencyMs };
  };

  // T175: caminho único de token/refresh via account-session (remove refreshOAuthSession paralelo)
  const resolveLiveAccountToken = async (forceRefresh = false): Promise<string | null> => {
    try {
      localStorage.removeItem("nexusmind_mcp_token");
    } catch {}
    return getAccountSessionManager(ctx).getAccessToken({ force: forceRefresh });
  };

  const fetchLiveQuotaFromApi = async () => {
    const sessionMgr = getAccountSessionManager(ctx);
    let token = await resolveLiveAccountToken(false);
    if (!token) {
      return {
        status: "unavailable",
        source: "unavailable",
        balanceUsd: null,
        currency: "USD",
        accountHolder: null,
        reason: sessionMgr.getState().expired
          ? SESSION_EXPIRED_MESSAGE
          : "Nenhum token OAuth/MCP da conta encontrado em ~/.buzz/.nexusmind_auth_session.json",
      };
    }

    const queryQuota = async (tok: string) => {
      const t0 = performance.now();
      const res = shouldUseMcp(tok)
        ? await createNexusMindMcpClient(ctx as any, {
            getToken: () => tok,
            sessionManager: sessionMgr,
            storage: null,
            userAgent: "BuzzDesktop/NexusMindPlugin",
          }).getProfile()
        : await createNexusMindApiClient(ctx as any, {
            getToken: () => tok,
            storage: null,
            userAgent: "BuzzDesktop/NexusMindPlugin",
          }).getUserProfile();
      const latencyMs = Math.round(performance.now() - t0);

      if (res.status === "live" && res.data) {
        const u = res.data;
        const rawBalance = typeof u.balance === "number" ? u.balance : null;
        return {
          status: rawBalance !== null ? "active" : "partial",
          source: res.source === "mcp" ? "live_mcp" : "live_api",
          httpStatus: 200,
          latencyMs,
          balanceUsd: rawBalance,
          currency: "USD",
          accountHolder: u.username || u.email || null,
          role: u.role || null,
        };
      }

      return {
        status: res.error?.http_status === 401 ? "unauthorized" : "error",
        httpStatus: res.error?.http_status ?? null,
        error: res.error?.message || "Erro ao consultar perfil",
      };
    };

    let result: any = await queryQuota(token);

    // Para MCP, o próprio client já faz 1 refresh single-flight + 1 retry em 401;
    // para REST legado, mantém 1 tentativa de renovação via gerente único.
    if (!shouldUseMcp(token) && (!result || result.httpStatus === 401)) {
      const renewedToken = await resolveLiveAccountToken(true);
      if (renewedToken && renewedToken !== token) {
        token = renewedToken;
        result = await queryQuota(token);
      }
    }

    if (result && (result.status === "active" || result.status === "partial")) {
      return result;
    }

    return {
      status: "unavailable",
      source: "live_api_error",
      httpStatus: result?.httpStatus ?? null,
      balanceUsd: null,
      currency: "USD",
      accountHolder: null,
      error: result?.error || "Sessão expirada ou sem permissão de leitura de saldo",
    };
  };

  // ── INJEÇÃO DE INSTRUÇÕES DE AGENTE (<plugin-instructions>) ──
  // ── REGISTRO DE DECISION PROVIDER NATIVO DO NEXUSMIND (Settings > Decisions API) ──
  if ((ctx as any).decisions?.registerProvider) {
    try {
      const disposeDecisionProvider = (ctx as any).decisions.registerProvider(
        createNexusMindDecisionProvider(ctx, getActiveGroupsMap() as any)
      );
      if ((ctx as any).on && typeof disposeDecisionProvider === "function") {
        (ctx as any).on("dispose", () => {
          try {
            disposeDecisionProvider();
          } catch {}
        });
      }
      console.log("[NEXUSMIND] DecisionProvider 'nexusmind-fast' registrado em ctx.decisions.");
    } catch (err) {
      console.warn("[NEXUSMIND] Falha ao registrar DecisionProvider:", err);
    }
  }

  if ((ctx.agents as any)?.addInstructions) {
    try {
      (ctx.agents as any).addInstructions({
        id: "nexusmind-gateway-v2",
        text: `NexusMind AI Gateway (Cortexx Platform) — Roteamento Unificado & Melhor Modelo por Tier:
Acesso dinâmico a todos os grupos de modelos LLM ativos na conta NexusMind (OpenAI, Claude, Gemini-Saldo, Antigravity, Grok e novos grupos) com roteamento inteligente, ping real e DecisionProvider nativo.
Ferramentas nativas do Gateway:
1. nexusmind_models({ group? }): Consulta modelos disponíveis em tempo real (/v1/models) via host bridge com latência real.
2. nexusmind_status(): Ping HTTP real nos grupos ativos da conta e consulta ao vivo de saldo/perfil (/api/v1/user/profile).
3. nexusmind_best_model({ tier?, exclude_models?, prefer_free?, avoid_free?, max_probes? }): Faz ping real em paralelo e elege o melhor modelo saudável para o tier ('tier1_fast' | 'tier2_balanced' | 'tier3_frontier' | 'reasoning' | 'decision'), evitando modelos :free com rate limit por padrão.
4. nexusmind_apply_best_model({ agente, tier?, exclude_models?, prefer_free? }): Seleciona o melhor modelo saudável para o tier e já aplica diretamente no agente via ctx.agents.save().
5. nexusmind_model_ranking({ tier?, live_probe?, avoid_free?, limit? }): Retorna o ranking real de modelos combinando telemetria do Gateway (nm_usage.json) + ping ao vivo, e atualiza ~/.buzz/.scratch/nexusmind-model-ranking.json para todo o ecossistema.
Use nexusmind_model_ranking, nexusmind_best_model ou nexusmind_apply_best_model sempre que precisar garantir o melhor modelo online para um card ou recuperar de erro 429/502.`
      });
      console.log("[NEXUSMIND] ctx.agents.addInstructions registrado com sucesso.");
    } catch (err) {
      console.warn("[NEXUSMIND] Falha ao registrar addInstructions:", err);
    }
  }

  // ── REGISTRO DE AGENT TOOLS NATIVAS NO HARNESS DO BUZZ (ctx.agents.addTool) ──
  if ((ctx.agents as any)?.addTool) {
    try {
      (ctx.agents as any).addTool({
        name: "nexusmind_models",
        description: "Lista todos os modelos de IA disponíveis em tempo real no gateway NexusMind via ctx.host.request, com provedores, grupos, latência real e endpoints.",
        inputSchema: {
          type: "object",
          properties: {
            group: {
              type: "string",
              description: "Filtrar por grupo dinâmico da conta (ex: 'nexusmind_openai', 'nexusmind_anthropic', 'nexusmind_gemini', 'nexusmind_antigravity', 'nexusmind_grok') ou 'all' (default: 'all')",
            },
          },
        },
        call: async (_client: any, _context: any, args: any) => {
          const groupFilter = args?.group || "all";
          const groups = getActiveGroupsMap() as Record<string, any>;
          const selectedEntries = Object.entries(groups).filter(
            ([key, grp]) => groupFilter === "all" || key === groupFilter || grp.platformKey === groupFilter
          );

          const groupResults: Record<string, any> = {};
          const dedupedModels = new Map<string, any>();

          await Promise.all(
            selectedEntries.map(async ([key, grp]) => {
              const t0 = performance.now();
              const apiKey = grp.defaultKey || (await resolveGroupKey(ctx, grp.id || key));
              if (!apiKey) {
                groupResults[key] = {
                  status: "disabled",
                  reason: grp.disabledReason || "Sem chave ativa configurada",
                };
                return;
              }
              try {
                const res = await hostGetJson(`${GATEWAY_OPENAI_BASE_URL}/models`, apiKey, 10000);
                if (res.status < 200 || res.status >= 300) {
                  const apiErr = res.json?.error?.message || res.json?.message || `HTTP ${res.status}`;
                  groupResults[key] = {
                    status: "error",
                    httpStatus: res.status,
                    error: apiErr,
                    latencyMs: res.latencyMs,
                  };
                  return;
                }

                const liveModels = Array.isArray(res.json?.data) ? res.json.data : [];
                groupResults[key] = {
                  status: "operational",
                  httpStatus: res.status,
                  latencyMs: res.latencyMs,
                  totalModels: liveModels.length,
                };

                for (const m of liveModels) {
                  const mid = m?.id;
                  if (!mid) continue;
                  const existing = dedupedModels.get(mid);
                  if (!existing) {
                    dedupedModels.set(mid, {
                      id: mid,
                      displayName: m.display_name || mid,
                      group: key,
                      groups: [key],
                      platform: grp.platformKey,
                      baseUrl: GATEWAY_OPENAI_BASE_URL,
                      status: "active",
                      latencyMs: res.latencyMs,
                      createdAt: m.created_at ?? m.created ?? null,
                    });
                  } else {
                    if (!existing.groups.includes(key)) existing.groups.push(key);
                    existing.latencyMs = Math.min(existing.latencyMs, res.latencyMs);
                  }
                }
              } catch (err: any) {
                const latencyMs = Math.round(performance.now() - t0);
                groupResults[key] = {
                  status: "error",
                  httpStatus: null,
                  error: err?.message || String(err),
                  latencyMs,
                };
              }
            })
          );

          const modelsList = Array.from(dedupedModels.values()).sort((a, b) => a.id.localeCompare(b.id));
          const resultValues = Object.values(groupResults);
          const hasErrors = resultValues.some((r: any) => r.status === "error");
          const allErrors = resultValues.length === 0 || resultValues.every((r: any) => r.status === "error");

          return JSON.stringify({
            gateway: "https://api.nexusmind.digital",
            transport: "ctx.host.request",
            protocol: "OpenAI-compatible /v1",
            fetchedAt: new Date().toISOString(),
            status: allErrors ? "error" : hasErrors ? "degraded" : "operational",
            filter: groupFilter,
            totalGroups: selectedEntries.length,
            groups: groupResults,
            totalModels: modelsList.length,
            models: modelsList,
          }, null, 2);
        },
      });

      (ctx.agents as any).addTool({
        name: "nexusmind_status",
        description: "Retorna a telemetria ao vivo do gateway NexusMind via ctx.host.request nos grupos ativos da conta e consulta real de saldo/quota na API do usuário (sem valores hardcoded).",
        inputSchema: {
          type: "object",
          properties: {},
        },
        call: async (_client: any, _context: any) => {
          const groups = getActiveGroupsMap() as Record<string, any>;
          const groupsTelemetry: Record<string, any> = {};
          let totalLatency = 0;
          let successfulGroups = 0;

          const [, quota] = await Promise.all([
            Promise.all(
              Object.entries(groups).map(async ([key, grp]) => {
                const t0 = performance.now();
                const apiKey = grp.defaultKey || (await resolveGroupKey(ctx, grp.id || key));
                if (!apiKey) {
                  groupsTelemetry[key] = {
                    groupName: grp.groupName,
                    platform: grp.platformKey,
                    status: "disabled",
                    reason: grp.disabledReason || "Sem chave ativa configurada",
                  };
                  return;
                }
                try {
                  const res = await hostGetJson(`${GATEWAY_OPENAI_BASE_URL}/models`, apiKey, 10000);
                  if (res.status >= 200 && res.status < 300) {
                    const modelsCount = Array.isArray(res.json?.data) ? res.json.data.length : 0;
                    groupsTelemetry[key] = {
                      groupName: grp.groupName,
                      platform: grp.platformKey,
                      status: "operational",
                      httpStatus: res.status,
                      latencyMs: res.latencyMs,
                      activeModels: modelsCount,
                      defaultModel: grp.defaultModel,
                    };
                    totalLatency += res.latencyMs;
                    successfulGroups++;
                  } else {
                    const apiErr = res.json?.error?.message || res.json?.message || `HTTP ${res.status}`;
                    groupsTelemetry[key] = {
                      groupName: grp.groupName,
                      platform: grp.platformKey,
                      status: "error",
                      httpStatus: res.status,
                      error: apiErr,
                      latencyMs: res.latencyMs,
                    };
                  }
                } catch (err: any) {
                  const latencyMs = Math.round(performance.now() - t0);
                  groupsTelemetry[key] = {
                    groupName: grp.groupName,
                    platform: grp.platformKey,
                    status: "offline",
                    httpStatus: null,
                    error: err?.message || String(err),
                    latencyMs,
                  };
                }
              })
            ),
            fetchLiveQuotaFromApi(),
          ]);

          const isOnline = successfulGroups > 0;
          const avgLatency = successfulGroups > 0 ? Math.round(totalLatency / successfulGroups) : null;
          const systemStatus = successfulGroups === Object.keys(groups).length
            ? "operational"
            : successfulGroups > 0
            ? "degraded"
            : "outage";

          return JSON.stringify({
            gateway: "https://api.nexusmind.digital",
            transport: "ctx.host.request",
            online: isOnline,
            status: systemStatus,
            protocol: "OpenAI-compatible /v1",
            measuredAt: new Date().toISOString(),
            averageLatencyMs: avgLatency,
            activeGroupsCount: `${successfulGroups}/${Object.keys(groups).length}`,
            groups: groupsTelemetry,
            syncedWithHarness: true,
            quota,
          }, null, 2);
        },
      });

      (ctx.agents as any).addTool({
        name: "nexusmind_best_model",
        description: "Faz ping real em paralelo nos melhores candidatos do NexusMind para o tier solicitado ('tier1_fast' | 'tier2_balanced' | 'tier3_frontier' | 'reasoning' | 'decision') e retorna o melhor modelo online (capacidade + menor latência), evitando modelos :free instáveis por padrão.",
        inputSchema: {
          type: "object",
          properties: {
            tier: {
              type: "string",
              enum: ["tier1_fast", "tier2_balanced", "tier3_frontier", "reasoning", "decision"],
              description: "Tier desejado para a tarefa (default: 'tier2_balanced')",
            },
            exclude_models: {
              type: "array",
              items: { type: "string" },
              description: "Lista de modelos em erro/rate-limit a excluir do ranking",
            },
            prefer_free: {
              type: "boolean",
              description: "Se true, restringe a candidatos FREE (default: false)",
            },
            avoid_free: {
              type: "boolean",
              description: "Se true (padrão), evita modelos :free propensos a HTTP 429",
            },
            max_probes: {
              type: "number",
              description: "Quantidade máxima de modelos testados ao vivo (1..8, default: 5)",
            },
          },
        },
        call: async (_client: any, _context: any, args: any) => {
          const res = await selectBestModelByTier(ctx, getActiveGroupsMap() as any, {
            tier: args?.tier,
            exclude_models: Array.isArray(args?.exclude_models) ? args.exclude_models : undefined,
            prefer_free: Boolean(args?.prefer_free),
            avoid_free: args?.avoid_free !== false,
            max_probes: typeof args?.max_probes === "number" ? args.max_probes : undefined,
          });
          return JSON.stringify(res, null, 2);
        },
      });

      (ctx.agents as any).addTool({
        name: "nexusmind_apply_best_model",
        description: "Elege ao vivo o melhor modelo saudável no NexusMind para o tier solicitado e atualiza automaticamente a configuração do agente alvo no Buzz Desktop via ctx.agents.save().",
        inputSchema: {
          type: "object",
          properties: {
            agente: {
              type: "string",
              description: "Nome ou key do agente alvo no Buzz (ex: 'OrgFy Teo', 'OrgFy Val')",
            },
            tier: {
              type: "string",
              enum: ["tier1_fast", "tier2_balanced", "tier3_frontier", "reasoning", "decision"],
              description: "Tier desejado (default: 'tier2_balanced')",
            },
            exclude_models: {
              type: "array",
              items: { type: "string" },
              description: "Modelos a excluir do ranking (ex: modelo com 429)",
            },
            prefer_free: {
              type: "boolean",
              description: "Se true, prioriza modelos FREE (default: false)",
            },
          },
          required: ["agente"],
        },
        call: async (_client: any, _context: any, args: any) => {
          const res = await applyBestModelToAgent(ctx, getActiveGroupsMap() as any, {
            agente: String(args?.agente || ""),
            tier: args?.tier,
            exclude_models: Array.isArray(args?.exclude_models) ? args.exclude_models : undefined,
            prefer_free: Boolean(args?.prefer_free),
          });
          return JSON.stringify(res, null, 2);
        },
      });

      (ctx.agents as any).addTool({
        name: "nexusmind_model_ranking",
        description: "Retorna o ranking real de modelos do NexusMind Gateway combinando telemetria de uso real (nm_usage.json), latência, cache hit, custo e opcionalmente ping HTTP 200 ao vivo, persistindo o snapshot compartilhado em ~/.buzz/.scratch/nexusmind-model-ranking.json.",
        inputSchema: {
          type: "object",
          properties: {
            tier: {
              type: "string",
              enum: ["geral", "tier1_fast", "tier2_balanced", "tier3_frontier", "reasoning", "decision"],
              description: "Tier do ranking desejado (default: 'geral')",
            },
            live_probe: {
              type: "boolean",
              description: "Se true, faz ping HTTP 200 ao vivo nos top candidatos antes de ranquear (default: false)",
            },
            avoid_free: {
              type: "boolean",
              description: "Se true (padrão), penaliza modelos :free propensos a HTTP 429",
            },
            limit: {
              type: "number",
              description: "Quantidade de modelos retornados no ranking (default: 15)",
            },
          },
        },
        call: async (_client: any, _context: any, args: any) => {
          const tier = (args?.tier || "geral") as RankingTier;
          const avoidFree = args?.avoid_free !== false;
          const limit = Math.max(1, Math.min(50, Number(args?.limit || 15)));
          const usage = await loadGatewayUsageByModel(ctx);
          const liveProbes: Record<string, { status: "ok" | "error"; latency?: number; errorMsg?: string }> = {};
          const dynamicGroupsMap = getActiveGroupsMap() as any;
          if (args?.live_probe) {
            const probeRes = await selectBestModelByTier(ctx, dynamicGroupsMap, {
              tier: tier === "geral" ? "tier2_balanced" : tier,
              avoid_free: avoidFree,
              max_probes: 6,
            });
            for (const cand of probeRes.ranking) {
              liveProbes[cand.model] = {
                status: cand.online ? "ok" : "error",
                latency: cand.latencyMs ?? undefined,
                errorMsg: cand.error,
              };
            }
          }
          let cachedModels: any[] = [];
          try {
            const raw = localStorage.getItem("nexusmind_cached_models");
            if (raw) cachedModels = JSON.parse(raw);
          } catch {}
          const savedPolicy = loadSavedRoutingPolicy();
          const snap = buildModelRankingSnapshot({
            catalogModels: cachedModels,
            groups: dynamicGroupsMap,
            usageByModel: usage.byModel,
            usageSampleSize: usage.sampleSize,
            liveProbes,
            tier,
            avoidFree: savedPolicy.forceFree ? false : avoidFree,
            policy: savedPolicy,
          });
          await persistModelRankingSnapshot(ctx, snap);
          return JSON.stringify(
            {
              ...snap,
              models: snap.models.slice(0, limit),
            },
            null,
            2
          );
        },
      });

      (ctx.agents as any).addTool({
        name: "nexusmind_failover_agent",
        description: "Executa failover inteligente com Circuit Breaker e proteção estrita VIP: coloca o modelo que falhou em quarentena (TTL por classe de erro) e troca o agente para o melhor candidato saudável do pool apropriado (Auto para workers, cadeia VIP para Iris/Conselho).",
        inputSchema: {
          type: "object",
          properties: {
            agente: { type: "string", description: "Nome ou key do agente alvo no Buzz" },
            erro: { type: "string", description: "Mensagem de erro observada (ex: weekly limit, 404, malformed_function_call, stream ended)" },
            wake: { type: "boolean", description: "Se true, acorda o agente após aplicar o novo modelo (default: true)" },
          },
          required: ["agente"],
        },
        call: async (_client: any, _context: any, args: any) => {
          const usage = await loadGatewayUsageByModel(ctx);
          let cachedModels: any[] = [];
          try {
            const raw = localStorage.getItem("nexusmind_cached_models");
            if (raw) cachedModels = JSON.parse(raw);
          } catch {}
          const vipPol = loadVipPolicy();
          const qBench = loadSavedQualityBench();
          const dynamicGroupsMap = getActiveGroupsMap() as any;
          const rankSnap = buildModelRankingSnapshot({
            catalogModels: cachedModels,
            groups: dynamicGroupsMap,
            usageByModel: usage.byModel,
            usageSampleSize: usage.sampleSize,
            tier: "geral",
            policy: loadSavedRoutingPolicy(),
            vipPolicy: vipPol,
            qualityBench: qBench,
            quarantines: loadQuarantines(),
          });
          const evt = await executeAgentFailover(ctx, dynamicGroupsMap, {
            agentKeyOrName: String(args?.agente || ""),
            errorText: args?.erro ? String(args.erro) : undefined,
            trigger: "tool",
            rankingSnapshot: rankSnap,
            vipPolicy: vipPol,
            qualityBench: qBench,
            wakeAfter: args?.wake !== false,
            notify: true,
          });
          return JSON.stringify(evt, null, 2);
        },
      });

      (ctx.agents as any).addTool({
        name: "nexusmind_quality_bench",
        description: "Roda sonda real de qualidade (Tool-Calling Fidelity + integridade de resposta + latência) nos modelos informados ou nos principais do catálogo, salvando o resultado em ~/.buzz/.scratch/nexusmind-quality-bench.json.",
        inputSchema: {
          type: "object",
          properties: {
            modelos: { type: "array", items: { type: "string" }, description: "Lista opcional de modelos a testar" },
          },
        },
        call: async (_client: any, _context: any, args: any) => {
          const dynamicGroupsMap = getActiveGroupsMap() as Record<string, any>;
          const dynamicList = Object.values(dynamicGroupsMap);
          const fallbackGroup = dynamicGroupsMap.nexusmind_openai || dynamicList[0] || CANONICAL_GROUPS.nexusmind_openai;
          const list: string[] =
            Array.isArray(args?.modelos) && args.modelos.length > 0
              ? args.modelos.map(String)
              : dynamicList.filter((g) => g.enabled !== false).map((g) => g.defaultModel);
          const candidates = list.slice(0, 8).map((m) => ({
            model: m,
            group: dynamicGroupsMap[getModelGroups(m)[0]] || fallbackGroup,
          }));
          const results = await runBatchQualityBench(ctx, candidates);
          return JSON.stringify({ tested: candidates.length, results }, null, 2);
        },
      });

      (ctx.agents as any).addTool({
        name: "nexusmind_vip_policy",
        description: "Consulta ou atualiza a política de proteção VIP (3 estados: auto | vip | blocked) e agentes protegidos (OrgFy Iris, Conselho).",
        inputSchema: {
          type: "object",
          properties: {
            action: { type: "string", enum: ["get", "set_model_mode", "toggle_vip_agent"], description: "Ação (default: 'get')" },
            model: { type: "string", description: "ID do modelo quando action='set_model_mode'" },
            mode: { type: "string", enum: ["auto", "vip", "blocked"], description: "Novo modo do modelo" },
            agent: { type: "string", description: "Nome do agente quando action='toggle_vip_agent'" },
          },
        },
        call: async (_client: any, _context: any, args: any) => {
          let pol = loadVipPolicy();
          if (args?.action === "set_model_mode" && args?.model && args?.mode) {
            pol = setModelAccessMode(pol, String(args.model), args.mode as ModelAccessMode);
            await saveVipPolicy(ctx, pol);
          } else if (args?.action === "toggle_vip_agent" && args?.agent) {
            pol = toggleVipAgent(pol, String(args.agent));
            await saveVipPolicy(ctx, pol);
          }
          return JSON.stringify(pol, null, 2);
        },
      });

      (ctx.agents as any).addTool({
        name: "nexusmind_router_status",
        description: "Consulta saúde, métricas reais (taxa de sucesso, hops, latência p50, circuitos abertos) ou reseta os Circuit Breakers do Roteador Local NexusMind (porta 4199).",
        inputSchema: {
          type: "object",
          properties: {
            action: {
              type: "string",
              enum: ["status", "metrics", "reset_circuits"],
              description: "Ação desejada (default: 'status')",
            },
          },
        },
        call: async (_client: any, _context: any, args: any) => {
          const action = String(args?.action || "status");
          if (action === "reset_circuits") {
            return JSON.stringify(await resetRouterCircuits(ctx), null, 2);
          }
          if (action === "metrics") {
            return JSON.stringify(await getRouterMetrics(ctx), null, 2);
          }
          const [health, metrics] = await Promise.all([getRouterHealth(ctx), getRouterMetrics(ctx)]);
          return JSON.stringify({ health, metrics }, null, 2);
        },
      });

      console.log("[NEXUSMIND] 9 agentTools + DecisionProvider registrados com sucesso no harness do Buzz.");
    } catch (err) {
      console.warn("[NEXUSMIND] Falha ao registrar agentTools:", err);
    }
  }
}
