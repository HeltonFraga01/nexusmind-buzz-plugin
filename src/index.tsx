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
  buildModelRankingSnapshot,
  loadGatewayUsageByModel,
  loadSavedRoutingPolicy,
  persistModelRankingSnapshot,
  type RankingTier,
} from "./services/model-ranking";
import { createModelRankingTabComponent } from "./components/ModelRankingTab";
import { createNexusMindAgentsTabComponent } from "./components/NexusMindAgentsTab";
import { createAutopilotFailoverTabComponent } from "./components/AutopilotFailoverTab";
import { createLocalRouterTabComponent } from "./components/LocalRouterTab";
import { createQualityTabComponent } from "./views/QualityTab";
import { createRoutingTabComponent, renderRoutingSubnav, ROUTING_SUBSECTIONS, type RoutingSubsection } from "./views/RoutingTab";
import { createOverviewTabComponent, OVERVIEW_TAB_CSS, OVERVIEW_SEMANTIC_COLORS } from "./views/OverviewTab";
import {
  loadOverviewData,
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
  resolveLocalTimezone,
  resolveUsagePeriodRange,
  formatUsageNumber,
  formatUsageTokens,
  formatUsageCostUsd,
  formatUsageDurationMs,
  formatUsageDateTimeShort,
  formatUsageErrorTag,
  mapResourceStateToDataAge,
  groupUsageErrorsByStatus,
  mergeApiKeysWithUsage,
  extractTrendPoints,
  extractModelStats,
  fetchUsageTabBundle,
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
  getRouterHealth,
  getRouterMetrics,
  qualifyModelForTier,
  registerRouterProviderViaPlugin,
  resetRouterCircuits,
  testRouterTier,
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
  renderBarList,
  renderMetricChip,
  renderStatusBorder,
  renderDataAge,
  renderEmptyState,
  renderSkeleton,
  createDevShowcaseTabComponent,
  isDevShowcaseEnabled,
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
  buildAccountGroupsFromApi,
  getOfflineFallbackGroups,
  accountGroupsToMap,
  loadAccountGroups,
  buildDynamicSyncProviders,
  type AccountGroup,
  type PlatformPresentation,
  type PlatformLogoKey,
  type DynamicSyncProviderSpec,
} from "./services/account-groups";
export { inferCanonicalGroupForModel } from "./services/model-ranking";

export {
  DECISION_CONTEXT_MAX_CHARS,
  sliceDecisionContext,
  selectBestModelByTier,
  applyBestModelToAgent,
  createNexusMindDecisionProvider,
  scoreModelForTier,
  buildModelRankingSnapshot,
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
  renderBarList,
  renderMetricChip,
  renderStatusBorder,
  renderDataAge,
  renderEmptyState,
  renderSkeleton,
  createDevShowcaseTabComponent,
  isDevShowcaseEnabled,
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
  loadOverviewData,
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
  createRoutingTabComponent,
  renderRoutingSubnav,
  ROUTING_SUBSECTIONS,
  type RoutingSubsection,
  createUsageTabComponent,
  USAGE_PERIOD_OPTIONS,
  resolveLocalTimezone,
  resolveUsagePeriodRange,
  formatUsageNumber,
  formatUsageTokens,
  formatUsageCostUsd,
  formatUsageDurationMs,
  formatUsageDateTimeShort,
  formatUsageErrorTag,
  mapResourceStateToDataAge,
  groupUsageErrorsByStatus,
  mergeApiKeysWithUsage,
  extractTrendPoints,
  extractModelStats,
  fetchUsageTabBundle,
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
  buildAccountGroupsFromApi,
  getOfflineFallbackGroups,
  accountGroupsToMap,
  loadAccountGroups,
  buildDynamicSyncProviders,
  type AccountGroup,
  type PlatformPresentation,
  type PlatformLogoKey,
  type DynamicSyncProviderSpec,
};

export const GOOSE_MAX_MODELS_PER_GROUP = 40;

export function selectTopGooseModelsByGroup(params: {
  groupModelsMap: Record<string, string[]>;
  groups?: Record<string, any>;
  catalogModels?: any[];
  usageByModel?: Record<string, any>;
  usageSampleSize?: number;
  liveProbes?: Record<string, { status: string; latency?: number; errorMsg?: string }>;
  limit?: number;
}): Record<string, string[]> {
  const limit = Math.max(1, params.limit ?? GOOSE_MAX_MODELS_PER_GROUP);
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

    out[pid] = scored.slice(0, limit).map((s) => s.mid);
  }
  return out;
}

export const SESSION_FILE_PATHS = [
  "~/.buzz/.nexusmind_auth_session.json",
  "/Users/heltonfraga/.buzz/.nexusmind_auth_session.json",
];

export async function readPrivateSessionFile(ctx: any): Promise<{ path: string; data: any } | null> {
  if (!ctx?.host?.readFile) return null;
  for (const p of SESSION_FILE_PATHS) {
    try {
      const raw = await ctx.host.readFile(p);
      const text = typeof raw === "string" ? raw : new TextDecoder().decode(raw);
      const data = JSON.parse(text);
      if (data && typeof data === "object") {
        return { path: p, data };
      }
    } catch {}
  }
  return null;
}

export async function writePrivateSessionData(ctx: any, sessionData: any): Promise<boolean> {
  // C2: nunca persiste access_token/refresh_token em localStorage da WebView.
  try {
    if (typeof localStorage !== "undefined") {
      localStorage.removeItem("nexusmind_mcp_token");
      localStorage.removeItem("nexusmind_auth_session");
    }
  } catch {}
  const serialized = JSON.stringify(sessionData, null, 2);
  if (ctx?.host?.spawn) {
    try {
      const pyScript = `
import os, json
path = os.path.expanduser("~/.buzz/.nexusmind_auth_session.json")
os.makedirs(os.path.dirname(path), exist_ok=True)
content = ${JSON.stringify(serialized)}
fd = os.open(path, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
with os.fdopen(fd, "w", encoding="utf-8") as f:
    f.write(content)
os.chmod(path, 0o600)
`;
      const proc = await ctx.host.spawn("python", { args: [pyScript] });
      const code = await proc.exited;
      if (code === 0) return true;
    } catch {}
  }
  for (const p of SESSION_FILE_PATHS) {
    try {
      if ((ctx?.host as any)?.writeFile) {
        await (ctx.host as any).writeFile(p, serialized);
        return true;
      }
    } catch {}
  }
  return false;
}

export async function loadPersistedAccountToken(ctx: any): Promise<string | null> {
  const sess = await readPrivateSessionFile(ctx);
  if (!sess?.data) return null;
  const tok = sess.data.access_token || sess.data.token || sess.data.token_data?.access_token;
  return typeof tok === "string" && tok.trim().length > 0 ? tok.trim() : null;
}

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
// OS 4 GRUPOS CANÔNICOS DO NEXUSMIND (CHAVES LIDAS EM RUNTIME DE ~/.buzz/.pi/auth.json via resolveGroupKey — ZERO HARDCODE SEC-02)
// ─────────────────────────────────────────────────────────────────────────────
export const CANONICAL_GROUPS = {
  nexusmind_openai: {
    id: "nexusmind_openai",
    platformKey: "openai",
    groupName: "Saldo OpenAI",
    displayName: "NexusMind OpenAI",
    defaultKey: "",
    defaultModel: "gpt-6.1-terra",
    defaultCtx: 131072,
    defaultOut: 8192,
    accentColor: "#10a37f",
    logoKey: "openai",
  },
  nexusmind_anthropic: {
    id: "nexusmind_anthropic",
    platformKey: "anthropic",
    groupName: "Saldo Claude",
    displayName: "NexusMind Anthropic",
    defaultKey: "",
    defaultModel: "claude-sonnet-4-6",
    defaultCtx: 200000,
    defaultOut: 8192,
    accentColor: "#d97706",
    logoKey: "claude",
  },
  nexusmind_antigravity: {
    id: "nexusmind_antigravity",
    platformKey: "antigravity",
    groupName: "Antigravity-Saldo",
    displayName: "NexusMind Anti-Gravity",
    defaultKey: "",
    defaultModel: "gemini-2.5-flash",
    defaultCtx: 1048576,
    defaultOut: 65536,
    accentColor: "#0284c7",
    logoKey: "gemini",
  },
  nexusmind_grok: {
    id: "nexusmind_grok",
    platformKey: "grok",
    groupName: "Grok",
    displayName: "NexusMind Grok",
    defaultKey: "",
    defaultModel: "grok-4.5",
    defaultCtx: 131072,
    defaultOut: 8192,
    accentColor: "#a855f7",
    logoKey: "grok",
  },
};

// ─────────────────────────────────────────────────────────────────────────────
// P0-KEYS-RUNTIME: chave de cada grupo lida em runtime de ~/.buzz/.pi/auth.json
// (fallback ~/.buzz/.pi/agent/auth.json) via ctx.host.readFile — zero hardcode (SEC-02/L-41).
// NUNCA logar o valor da chave; apenas o fato de estar vazia ou não.
// ─────────────────────────────────────────────────────────────────────────────
export const NEXUSMIND_AUTH_JSON_PATHS = [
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
          "for p in [os.path.expanduser('~/.buzz/.pi/auth.json'), os.path.expanduser('~/.buzz/.pi/agent/auth.json')]:",
          "  if os.path.exists(p):",
          "    try:",
          "      print(open(p, 'r', encoding='utf-8').read())",
          "      break",
          "    except Exception: pass",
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
  if (Object.keys(out).length === 0 && typeof ctx?.host?.spawn === "function") {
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

export function getModelGroups(m: any, activeGroups?: Record<string, any>): string[] {
  if (!m) return [];
  if (Array.isArray(m.groups) && m.groups.length > 0) return m.groups;
  const rawId = typeof m === "string" ? m : m.id || "";
  const mid = rawId.toLowerCase();
  if (!mid) return [];

  const knownGroups = activeGroups || getActiveGroupsMap();
  const groups: string[] = [];

  if (mid.includes("grok")) {
    groups.push("nexusmind_grok");
  }

  if (mid.includes("gemini")) {
    const geminiGroup = Object.values(knownGroups).find(
      (g: any) => g?.platformKey === "gemini" || g?.id === "nexusmind_gemini"
    ) as any;
    if (geminiGroup && !groups.includes(geminiGroup.id)) {
      groups.push(geminiGroup.id);
    }
    if (!groups.includes("nexusmind_antigravity")) {
      groups.push("nexusmind_antigravity");
    }
  }

  if (
    mid.includes("antigravity") ||
    mid.includes("tab_flash") ||
    mid.includes("gpt-oss") ||
    mid.includes("imagen")
  ) {
    if (!groups.includes("nexusmind_antigravity")) {
      groups.push("nexusmind_antigravity");
    }
  }

  if (mid.includes("claude")) {
    if (
      ANTIGRAVITY_ONLY_CLAUDE.has(rawId) ||
      mid.includes("thinking") ||
      mid.includes("-high") ||
      mid.includes("-low") ||
      mid.includes("-medium")
    ) {
      if (!groups.includes("nexusmind_antigravity")) {
        groups.push("nexusmind_antigravity");
      }
    } else if (
      ANTHROPIC_ONLY_CLAUDE.has(rawId) ||
      mid.includes("2025") ||
      mid.includes("mythos")
    ) {
      if (!groups.includes("nexusmind_anthropic")) {
        groups.push("nexusmind_anthropic");
      }
    } else {
      // Modelos Claude compartilhados operacionais em Anthropic e Antigravity
      if (!groups.includes("nexusmind_anthropic")) {
        groups.push("nexusmind_anthropic");
      }
      if (!groups.includes("nexusmind_antigravity")) {
        groups.push("nexusmind_antigravity");
      }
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
    if (!groups.includes("nexusmind_openai")) {
      groups.push("nexusmind_openai");
    }
  }

  if (groups.length === 0) {
    groups.push("nexusmind_openai");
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
    const handledErrorSigsRef = React.useRef<Set<string>>(new Set());

    const OverviewTab = React.useMemo(
      () => createOverviewTabComponent(ctx),
      []
    );
    const RoutingTab = React.useMemo(
      () => createRoutingTabComponent(ctx),
      []
    );
    // T158: grupos dinâmicos da conta via /keys + /groups/available + /groups/rates
    const [accountGroupsState, setAccountGroupsState] = React.useState<ResourceState<AccountGroup[]>>(() => ({
      status: "empty",
      data: getActiveAccountGroups(),
      fetched_at: null,
      source: "none",
      route: "/groups/available",
    }));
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
      });
    }, [models, activeGroupsMap, usageByModelCache, usageSampleSizeCache, modelTests, disabledModels, vipPolicy, qualityBench, quarantines]);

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
    const buzzAgentsCount = React.useMemo(() => {
      try {
        const snap = (ctx as any)?.agents?.snapshot?.() || {};
        const keys = new Set<string>();
        for (const list of [snap.agents, snap.running]) {
          if (!Array.isArray(list)) continue;
          for (const a of list) if (a?.key) keys.add(String(a.key));
        }
        return keys.size;
      } catch {
        return 0;
      }
    }, [activeSection, models.length]);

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

    // Telemetry & Dynamic Account Groups Loader (T145 + T158)
    const fetchTelemetry = async (tokenToUse: string) => {
      let activeToken = tokenToUse.trim();
      if (!activeToken || activeToken === "connected") return;
      const localKeys = await readAllLocalGroupKeys(ctx).catch(() => ({} as Record<string, string>));

      const runFetch = async (tok: string) => {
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

        setProfileState(profRes);
        setDashboardState(dashRes);
        setAccountGroupsState(groupsRes);
        if (Array.isArray(groupsRes.data) && groupsRes.data.length > 0) {
          setActiveAccountGroups(groupsRes.data);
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

    // Auto-load on mount + hidrata token de sessão 0600 (fora do localStorage)
    React.useEffect(() => {
      if (!isConnected) return;
      if (models.length === 0) {
        handlePullModelsFromNexusMind();
      }
      if (mcpToken && mcpToken !== "connected") {
        fetchTelemetry(mcpToken);
      } else {
        loadPersistedAccountToken(ctx).then((tok) => {
          if (tok) {
            setMcpToken(tok);
            fetchTelemetry(tok);
          }
        }).catch(() => {});
      }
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
                    void writePrivateSessionData(ctx, {
                      status: "authorized",
                      access_token: ev.token,
                      token: ev.token,
                      source: "oauth_pkce",
                      updated_at: Math.floor(Date.now() / 1000),
                    });
                    localStorage.setItem("nexusmind_connected", "true");
                    setIsConnected(true);
                    setAuthInFlight(false);
                    setStatusMessage({
                      type: "success",
                      text: "Autenticação NexusMind concluída com sucesso! Cockpit conectado.",
                    });
                    fetchTelemetry(ev.token);
                  }
                } catch {}
              }
            },
          });

          proc.exited.then(async (code: any) => {
            setAuthInFlight(false);
            if (code === 0) {
              try {
                if (ctx.host.readFile) {
                  const content = await ctx.host.readFile("/Users/heltonfraga/.buzz/.nexusmind_auth_session.json");
                  const text = typeof content === "string" ? content : new TextDecoder().decode(content);
                  const sess = JSON.parse(text);
                  const resolvedToken = sess.access_token || sess.token || sess.token_data?.access_token;
                  if (resolvedToken) {
                    setMcpToken(resolvedToken);
                    try { localStorage.removeItem("nexusmind_mcp_token"); } catch {}
                    localStorage.setItem("nexusmind_connected", "true");
                    setIsConnected(true);
                    fetchTelemetry(resolvedToken);
                  }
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
      await writePrivateSessionData(ctx, {
        status: "authorized",
        access_token: key,
        token: key,
        source: "manual_key",
        updated_at: Math.floor(Date.now() / 1000),
      });
      localStorage.setItem("nexusmind_connected", "true");
      setIsConnected(true);
      fetchTelemetry(key);
      setStatusMessage({
        type: "success",
        text: "Chave vinculada com sucesso e salva em sessão privada (0600)! Cockpit conectado.",
      });
      if (models.length === 0) {
        handlePullModelsFromNexusMind();
      }
    };

    const handleDisconnect = () => {
      setMcpToken("");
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

    // ─────────────────────────────────────────────────────────────────────────
    // PULL MODELS (PARALLEL CANONICAL FETCH - 100% IMMUNE TO 401 ERRORS)
    // ─────────────────────────────────────────────────────────────────────────
    const handlePullModelsFromNexusMind = async () => {
      setLoadingPull(true);
      const localKeys = await readAllLocalGroupKeys(ctx).catch(() => ({} as Record<string, string>));
      const pullTargets: Array<{ gid: string; key: string; baseUrl: string }> = [];
      for (const grp of activeGroups) {
        const resolvedKey = grp.defaultKey || localKeys[grp.id] || (await resolveGroupKey(ctx, grp.id));
        if (!resolvedKey) continue;
        pullTargets.push({
          gid: grp.id,
          key: resolvedKey,
          baseUrl: `${GATEWAY_OPENAI_BASE_URL}/models`,
        });
      }
      setStatusMessage({
        type: "info",
        text: `Consultando catálogo de modelos em tempo real nos ${pullTargets.length} grupos ativos da conta...`,
      });

      try {
        const aggregatedMap = new Map<string, any>();

        const promises = pullTargets.map(async ({ gid, key, baseUrl }) => {
          try {
            const res = await ctx.host.request({
              url: baseUrl,
              method: "GET",
              headers: {
                Authorization: `Bearer ${key}`,
                "User-Agent": "BuzzDesktop/2.3",
              },
              timeoutMs: 14000,
            });

            if (res.status === 200) {
              const body = JSON.parse(res.body);
              const raw = body.data || [];
              for (const m of raw) {
                const mid = m.id;
                if (!mid) continue;
                if (!aggregatedMap.has(mid)) {
                  aggregatedMap.set(mid, {
                    ...m,
                    groups: [gid],
                    primaryGroup: gid,
                  });
                } else {
                  const existing = aggregatedMap.get(mid);
                  if (!existing.groups.includes(gid)) {
                    existing.groups.push(gid);
                  }
                }
              }
            }
          } catch (e) {
            console.warn(`Erro ao puxar grupo ${gid}:`, e);
          }
        });

        await Promise.all(promises);

        const sorted = Array.from(aggregatedMap.values()).sort((a, b) =>
          (a.id || "").localeCompare(b.id || "")
        );

        if (sorted.length > 0) {
          setModels(sorted);
          localStorage.setItem("nexusmind_cached_models", JSON.stringify(sorted));
          setStatusMessage({
            type: "success",
            text: `${sorted.length} modelos recuperados dos ${pullTargets.length} grupos ativos da conta com sucesso!`,
          });
        } else {
          throw new Error("Nenhum modelo foi retornado pelos provedores ativos.");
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

    const handleBatchQualifyVisible = async () => {
      const visible = paginatedModels.filter((m) => !disabledModels.includes(m.id));
      if (visible.length === 0) return;

      setStatusMessage({
        type: "info",
        text: `Rodando teste de qualificação de Tier (Tool-Calling + Schema) em ${visible.length} modelo(s) visíveis...`,
      });

      for (const m of visible) {
        await handleQualifySingleModel(m.id);
      }

      setStatusMessage({
        type: "success",
        text: `Qualificação concluída para os ${visible.length} modelos visíveis. Escadas de Tier atualizadas.`,
      });
    };

    const handleBatchTestVisible = async () => {
      const visible = paginatedModels.filter((m) => !disabledModels.includes(m.id));
      if (visible.length === 0) return;

      setStatusMessage({
        type: "info",
        text: `Executando healthcheck em lote para ${visible.length} modelos visíveis...`,
      });

      for (const m of visible) {
        await handleTestSingleModel(m.id);
      }

      setStatusMessage({
        type: "success",
        text: `Healthcheck concluído para os modelos visíveis.`,
      });
    };

    const handleBatchDisableUnavailable = () => {
      const failed = Object.entries(modelTests)
        .filter(([_, t]) => t.status === "error")
        .map(([mid]) => mid);

      if (failed.length === 0) {
        setStatusMessage({
          type: "info",
          text: "Nenhum modelo com erro identificado nos testes recentes.",
        });
        return;
      }

      const next = Array.from(new Set([...disabledModels, ...failed]));
      setDisabledModels(next);
      localStorage.setItem("nexusmind_disabled_models", JSON.stringify(next));
      setStatusMessage({
        type: "success",
        text: `${failed.length} modelo(s) indisponível(is) foram desativados do catálogo local.`,
      });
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

    const handleEnableFilteredBulk = () => {
      const idsToEnable = new Set(filteredModels.map((m: any) => m.id));
      if (idsToEnable.size === 0) return;
      const next = disabledModels.filter((id: string) => !idsToEnable.has(id));
      setDisabledModels(next);
      localStorage.setItem("nexusmind_disabled_models", JSON.stringify(next));
      setStatusMessage({ type: "success", text: `${idsToEnable.size} modelo(s) filtrado(s) ativados em massa.` });
    };

    const handleDisableFilteredBulk = () => {
      const idsToDisable = filteredModels.map((m: any) => m.id).filter(Boolean);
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
    // SYNC MODELS TO BUZZ DESKTOP (GOOSE & PI - RIGOROUS PURGE OF DISABLED)
    // ─────────────────────────────────────────────────────────────────────────
    const handleSyncModelsToBuzz = async () => {
      setLoadingSync(true);
      setStatusMessage({
        type: "info",
        text: "Sincronizando grupos dinâmicos e modelos validados com Goose e Pi...",
      });

      try {
        const localKeys = await readAllLocalGroupKeys(ctx).catch(() => ({} as Record<string, string>));
        const syncProviders = Object.values(buildDynamicSyncProviders(activeGroups));
        const effectiveKeys: Record<string, string> = {};
        for (const grp of activeGroups) {
          effectiveKeys[grp.id] = grp.defaultKey || localKeys[grp.id] || (await resolveGroupKey(ctx, grp.id));
        }
        // Inclui Responses API se OpenAI estiver ativo
        if (effectiveKeys.nexusmind_openai && !syncProviders.some((p) => p.id === "nexusmind_responses")) {
          syncProviders.push({
            id: "nexusmind_responses",
            groupName: "NexusMind Responses",
            engine: "openai",
            api_key_env: "OPENAI_API_KEY",
            base_url: `${GATEWAY_ANTHROPIC_BASE_URL}/responses`,
            display_name: "NexusMind Responses",
            description: "OpenAI Responses API e WebSocket streaming via NexusMind",
            default_ctx: 131072,
            default_out: 8192,
            default_model: "gpt-5",
            pi_api: "openai-compatible",
            pi_baseUrl: `${GATEWAY_ANTHROPIC_BASE_URL}/responses`,
            platform: "openai",
            rate_multiplier: 1,
            enabled: true,
          });
          effectiveKeys.nexusmind_responses = effectiveKeys.nexusmind_openai;
        }

        // Carrega modelos aprovados no Eval/Control Plane (~/.buzz/.scratch/model-control-plane.json)
        const controlPlaneApproved = new Set<string>();
        const controlPlaneBlocked = new Set<string>();
        if (typeof (ctx as any)?.host?.readFile === "function") {
          for (const cpPath of [
            "~/.buzz/.scratch/model-control-plane.json",
            "/Users/heltonfraga/.buzz/.scratch/model-control-plane.json",
          ]) {
            try {
              const raw = await (ctx as any).host.readFile(cpPath);
              if (!raw) continue;
              const txt = typeof raw === "string" ? raw : new TextDecoder().decode(raw);
              const cp = JSON.parse(txt);
              if (Array.isArray(cp?.models)) {
                for (const m of cp.models) {
                  const mid = String(m?.model || "").trim().toLowerCase();
                  if (!mid) continue;
                  if (m.policyState === "blocked" || m.online === false) {
                    controlPlaneBlocked.add(mid);
                  } else if (m.evalApproved && m.online) {
                    controlPlaneApproved.add(mid);
                  }
                }
                break;
              }
            } catch {}
          }
        }

        const validatedLowerSet = new Set<string>(controlPlaneApproved);
        const failedLowerSet = new Set<string>(controlPlaneBlocked);
        for (const [mid, q] of Object.entries(qualityBench || {})) {
          const low = String(mid || "").trim().toLowerCase();
          if (!low) continue;
          if (q?.online && q?.toolCallOk) validatedLowerSet.add(low);
          else if (q && (!q.online || q.toolCallOk === false)) failedLowerSet.add(low);
        }
        for (const [mid, t] of Object.entries(modelTests || {})) {
          const low = String(mid || "").trim().toLowerCase();
          if (!low) continue;
          if (t?.status === "ok") validatedLowerSet.add(low);
          else if (t?.status === "error") failedLowerSet.add(low);
        }

        const groupModelsMap: Record<string, string[]> = {};
        for (const sp of syncProviders) {
          groupModelsMap[sp.id] = [];
        }

        const candidateIds = new Set<string>();
        for (const item of models) if (item?.id) candidateIds.add(String(item.id));
        for (const mid of Object.keys(qualityBench || {})) candidateIds.add(mid);
        for (const mid of Object.keys(modelTests || {})) candidateIds.add(mid);
        for (const mid of controlPlaneApproved) {
          const exact = models.find((m: any) => String(m?.id || "").toLowerCase() === mid)?.id || mid;
          candidateIds.add(exact);
        }

        for (const mid of candidateIds) {
          if (!mid || disabledModels.includes(mid) || isUnsupportedAgentModel(mid)) continue;
          const low = mid.toLowerCase();
          if (failedLowerSet.has(low)) continue;
          const itemObj = models.find((m: any) => m?.id === mid) || { id: mid };
          const grps = getModelGroups(itemObj, activeGroupsMap);
          const primaryGrp = grps[0];
          if (getModelAccessMode(mid, primaryGrp, vipPolicy, disabledModels) === "blocked") continue;
          // Filtro estrito para o dropdown nativo do Buzz: somente modelos testados e validados
          // (exceto grupos Gemini novos cuja lista ainda não passou pelo Eval, preservando modelos reais do /v1/models)
          const hasExplicitNewGroup = grps.some((g) => activeGroupsMap[g]?.platformKey === "gemini");
          if (validatedLowerSet.size > 0 && !validatedLowerSet.has(low) && !hasExplicitNewGroup) continue;

          for (const g of grps) {
            if (groupModelsMap[g] && !groupModelsMap[g].includes(mid)) {
              groupModelsMap[g].push(mid);
            }
          }
        }

        // Fallback seguro caso algum grupo ainda não tenha nenhum modelo listado
        for (const sp of syncProviders) {
          if (!groupModelsMap[sp.id] || groupModelsMap[sp.id].length === 0) {
            groupModelsMap[sp.id] = [sp.default_model];
          }
        }

        // Ordena os modelos validados por ranking real (uso + qualidade + ping)
        let usageData: { byModel: Record<string, any>; sampleSize: number } = { byModel: {}, sampleSize: 0 };
        try {
          usageData = await loadGatewayUsageByModel(ctx);
        } catch {}
        const gooseModelsMap = selectTopGooseModelsByGroup({
          groupModelsMap,
          groups: activeGroupsMap,
          catalogModels: models,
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
        if (ctx.host && ctx.host.spawn) {
          const proc = await ctx.host.spawn("python", {
            args: [pythonSyncScript],
          });
          await proc.exited;
          await registerRouterProviderViaPlugin(ctx).catch(() => {});
        }

        const now = new Date().toLocaleTimeString("pt-BR", {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        });
        setLastSyncTime(now);
        localStorage.setItem("nexusmind_last_sync_time", now);

        const totalActive = models.filter((m: any) => !disabledModels.includes(m.id)).length;
        const gooseTotal = Object.values(gooseModelsMap).reduce((acc, arr) => acc + arr.length, 0);
        setStatusMessage({
          type: "success",
          text: `Sincronização concluída (${syncProviders.length} provedores)! Goose: ${gooseTotal} modelos (top ${GOOSE_MAX_MODELS_PER_GROUP} por provedor). Pi: ${totalActive} ativos (${disabledModels.length} desativados expurgados).`,
        });
        try {
          (ctx as any)?.notifications?.notify?.({
            title: "NexusMind Gateway",
            body: `Sincronizado (${syncProviders.length} provedores): ${gooseTotal} modelos no Goose e ${totalActive} ativos no Pi.`,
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
                `${profileData?.username || profileData?.email || "Conta NexusMind"} · ${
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
              const activeModelsCount = models.filter((m: any) => !disabledModels.includes(m.id)).length;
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

              const accountName = profileData?.username || profileData?.email || "Conta NexusMind";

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

              // 2. BARRA DE STATUS DISCRETA (logo abaixo da navegação)
              const statusBanner = statusMessage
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
                : null;

              const sectionBody =
                activeSection === "overview"
                  ? h(OverviewTab, {
                      token: mcpToken !== "connected" ? mcpToken : "",
                      loadToken: () => loadPersistedAccountToken(ctx),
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
                      }),
                      routerElement: h(LocalRouterTab, {
                        models,
                        onNotify: setStatusMessage,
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
                    })
                  : h(
                      React.Fragment,
                      null,
            // 3. KPI STRIP 4 CARDS (aba Modelos — sem ALL-CAPS e valores em pt-BR)
            (() => {
              const activeCount = models.filter((m: any) => !disabledModels.includes(m.id)).length;
              const activePct = models.length > 0 ? Math.round((activeCount / models.length) * 100) : 0;
              return h(
                "div",
                { className: "nm-kpi-grid", "data-nexusmind-kpi-grid": "true" },
                h(
                  "div",
                  { className: "nm-kpi-card" },
                  h("span", { className: "nm-kpi-label" }, "Saldo disponível"),
                  h(
                    "div",
                    { className: "nm-kpi-val nm-num" },
                    profileData && typeof profileData.balance === "number"
                      ? formatUsdPtBr(profileData.balance)
                      : "—"
                  ),
                  h(
                    "div",
                    { style: { fontSize: "11px", color: "var(--nm-muted)" } },
                    profileData
                      ? `${profileData.username || profileData.email || "Conta"}${
                          typeof profileData.active_api_keys === "number"
                            ? ` · ${profileData.active_api_keys} chaves ativas`
                            : ""
                        } · ${formatResourceStatusLabel(profileState)}`
                      : formatResourceStatusLabel(profileState)
                  )
                ),
                h(
                  "div",
                  { className: "nm-kpi-card" },
                  h(
                    "div",
                    { style: { display: "flex", justifyContent: "space-between", alignItems: "baseline" } },
                    h("span", { className: "nm-kpi-label" }, "Catálogo ativo"),
                    h("span", { className: "nm-num", style: { fontSize: "11px", color: "var(--nm-primary-text)" } }, `${activePct}%`)
                  ),
                  h(
                    "div",
                    { className: "nm-kpi-val nm-num" },
                    `${activeCount}`,
                    h("span", { style: { fontSize: "12px", fontWeight: 500, color: "var(--nm-muted)" } }, ` / ${models.length}`)
                  ),
                  h("div", { className: "nm-bar-track" }, h("div", { className: "nm-bar-fill", style: { width: `${activePct}%` } }))
                ),
                h(
                  "div",
                  { className: "nm-kpi-card" },
                  h("span", { className: "nm-kpi-label" }, "Consumo hoje"),
                  h(
                    "div",
                    { className: "nm-kpi-val nm-num" },
                    dashboardMetrics && typeof dashboardMetrics.today_tokens === "number"
                      ? formatTokens(dashboardMetrics.today_tokens)
                      : "—"
                  ),
                  h(
                    "div",
                    { className: "nm-num", style: { fontSize: "11px", color: "var(--nm-muted)" } },
                    dashboardMetrics
                      ? `${formatNumber(dashboardMetrics.today_requests)} reqs · ${formatUsdPtBr(
                          typeof dashboardMetrics.today_actual_cost === "number"
                            ? dashboardMetrics.today_actual_cost
                            : dashboardMetrics.today_cost
                        )} · ${formatResourceStatusLabel(dashboardState)}`
                      : formatResourceStatusLabel(dashboardState)
                  )
                ),
                h(
                  "div",
                  { className: "nm-kpi-card", style: { justifyContent: "space-between" } },
                  h(
                    "div",
                    { style: { display: "flex", justifyContent: "space-between", alignItems: "center" } },
                    h("span", { className: "nm-kpi-label" }, "Gateway e endpoints"),
                    h(
                      "span",
                      {
                        className: "nm-pill",
                        "data-tone": isOfflineGroups ? "warning" : "accent",
                        style: { fontSize: "9.5px", padding: "1px 6px" },
                      },
                      `${activeGroups.length} ${activeGroups.length === 1 ? "grupo" : "grupos"}${isOfflineGroups ? " (sem conexão)" : ""}`
                    )
                  ),
                  h(
                    "div",
                    { style: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px", marginTop: "4px" } },
                    h("span", { className: "nm-mono", style: { fontSize: "11px", color: "var(--nm-muted)" } }, lastSyncTime ? `Sync ${lastSyncTime}` : "api.nexusmind.digital"),
                    h(
                      "div",
                      { style: { display: "inline-flex", gap: "4px", alignItems: "center" } },
                      h(
                        "button",
                        {
                          type: "button",
                          className: "nm-btn",
                          "data-variant": "ghost",
                          onClick: handlePullModelsFromNexusMind,
                          disabled: loadingPull,
                          style: { padding: "3px 7px", fontSize: "11px" },
                        },
                        loadingPull ? "Puxando..." : "Atualizar"
                      ),
                      h(
                        "button",
                        {
                          type: "button",
                          className: "nm-btn",
                          "data-variant": "ghost",
                          onClick: () => setShowGatewayDetails((v: boolean) => !v),
                          style: { padding: "3px 7px", fontSize: "11px", color: "var(--nm-primary-text)" },
                        },
                        showGatewayDetails ? "Ocultar ▾" : "Endpoints ▸"
                      )
                    )
                  )
                )
              );
            })(),

            showGatewayDetails &&
              h(
                "div",
                {
                  style: {
                    display: "flex",
                    flexDirection: "column",
                    gap: "10px",
                    padding: "12px",
                    backgroundColor: "var(--bg-panel, #1a1a1a)",
                    border: "1px solid var(--border-primary, #333333)",
                    borderRadius: "8px",
                  },
                },
                h(
                  "div",
                  { style: { display: "flex", gap: "8px", flexWrap: "wrap" } },
                  OFFICIAL_ENDPOINTS.map((ep) => {
                    const isCopied = copiedEndpoint === ep.url;
                    return h(
                      "button",
                      {
                        key: ep.id,
                        onClick: () => handleCopyEndpoint(ep.url, ep.label),
                        title: `${ep.desc} — Clique para copiar`,
                        style: {
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "6px",
                          backgroundColor: "var(--affordance-subtle, #232323)",
                          border: `1px solid ${isCopied ? "var(--green-11, #3dd68c)" : "var(--border-primary, #333333)"}`,
                          borderRadius: "6px",
                          padding: "4px 10px",
                          cursor: "pointer",
                          fontSize: "11px",
                          color: isCopied ? "var(--green-11, #3dd68c)" : "var(--text-secondary, #c7c7c7)",
                        },
                      },
                      h("span", { style: { fontWeight: "600", color: "var(--text-primary, #ffffff)" } }, ep.label),
                      h("code", { style: { fontFamily: "monospace", fontSize: "11px" } }, ep.url)
                    );
                  })
                ),
                h(
                  "div",
                  {
                    style: {
                      display: "grid",
                      gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
                      gap: "8px",
                    },
                  },
                  activeGroups.map((group) =>
                    h(
                      "div",
                      {
                        key: group.id,
                        title: !group.enabled ? (group.disabledReason || "Sem chave ativa na conta") : `${group.groupName} (${group.platformKey})`,
                        style: {
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                          padding: "8px 10px",
                          backgroundColor: "var(--bg-app)",
                          border: "1px solid var(--border-primary)",
                          borderRadius: "6px",
                          fontSize: "11px",
                          opacity: group.enabled ? 1 : 0.6,
                        },
                      },
                      h(
                        "div",
                        null,
                        h(
                          "div",
                          { style: { display: "flex", alignItems: "center", gap: "6px", fontWeight: "600", color: "var(--text-primary)" } },
                          h("span", null, group.groupName),
                          h(
                            "span",
                            { className: "nm-pill", "data-tone": group.enabled ? "accent" : "muted", style: { fontSize: "9px", padding: "0px 5px" } },
                            formatRateMultiplier(group.rateMultiplier)
                          )
                        ),
                        h(
                          "div",
                          { style: { color: "var(--text-tertiary)" } },
                          group.enabled
                            ? `Padrão: ${group.defaultModel.split("/").pop()}`
                            : `Desativado · ${group.disabledReason || "Sem chave ativa"}`
                        )
                      ),
                      h(
                        "span",
                        { style: { color: "var(--text-secondary)", fontFamily: "monospace" } },
                        `${groupCounts[group.id] ?? 0}`
                      )
                    )
                  )
                )
              ),

            // 5. CATALOG WORKSPACE & MODEL MANAGEMENT (FLAT, SEM BONECA RUSSA)
            h(
              "div",
              {
                style: {
                  display: "flex",
                  flexDirection: "column",
                  gap: "12px",
                },
              },
              // Header Controls (Filter Tabs + Search Bar)
              h(
                "div",
                {
                  style: {
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    flexWrap: "wrap",
                    gap: "14px",
                  },
                },
                // Tabs
                h(
                  "div",
                  { style: { display: "flex", gap: "6px", flexWrap: "wrap", alignItems: "center" } },
                  [
                    {
                      id: "all",
                      label: `Todos os Grupos (${groupCounts.all ?? 0})`,
                      enabled: true,
                      disabledReason: undefined as string | undefined,
                    },
                    ...activeGroups.map((g) => ({
                      id: g.id,
                      label: `${g.groupName} (${groupCounts[g.id] ?? 0})`,
                      enabled: g.enabled,
                      disabledReason: g.disabledReason,
                    })),
                  ].map((tab) =>
                    h(
                      "button",
                      {
                        key: tab.id,
                        type: "button",
                        disabled: !tab.enabled,
                        title: !tab.enabled ? (tab.disabledReason || "Sem chave ativa para este grupo") : tab.label,
                        onClick: () => {
                          if (!tab.enabled) return;
                          setSelectedGroupTab(tab.id);
                          setCurrentPage(1);
                        },
                        style: {
                          borderRadius: "6px",
                          padding: "5px 10px",
                          border: "none",
                          backgroundColor:
                            selectedGroupTab === tab.id ? "var(--affordance-selected)" : "transparent",
                          color: !tab.enabled
                            ? "var(--text-tertiary)"
                            : selectedGroupTab === tab.id
                            ? "var(--text-primary)"
                            : "var(--text-tertiary)",
                          opacity: tab.enabled ? 1 : 0.5,
                          cursor: tab.enabled ? "pointer" : "not-allowed",
                          fontSize: "12px",
                          fontWeight: selectedGroupTab === tab.id ? "600" : "500",
                        },
                      },
                      tab.enabled ? tab.label : `${tab.label} · sem chave`
                    )
                  ),
                  isOfflineGroups &&
                    h(
                      "span",
                      {
                        className: "nm-pill",
                        "data-tone": "warning",
                        title: "Usando lista mínima offline porque a API da conta está indisponível",
                        style: { fontSize: "10px", padding: "2px 7px" },
                      },
                      "sem conexão"
                    )
                ),

                // Search Input & Filter Toggles
                h(
                  "div",
                  { style: { display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" } },
                  h(
                    "div",
                    {
                      style: {
                        position: "relative",
                        display: "flex",
                        alignItems: "center",
                      },
                    },
                    h("input", {
                      type: "text",
                      placeholder: "Buscar modelo...",
                      value: searchQuery,
                      onChange: (e: any) => {
                        setSearchQuery(e.target.value);
                        setCurrentPage(1);
                      },
                      style: {
                        borderRadius: "6px",
                        backgroundColor: "var(--surface-inset, #101010)",
                        border: "1px solid var(--border-primary, #333333)",
                        color: "var(--text-primary, #ffffff)",
                        padding: "5px 10px 5px 28px",
                        fontSize: "12px",
                        outline: "none",
                        width: "180px",
                      },
                    }),
                    h(
                      "div",
                      {
                        style: {
                          position: "absolute",
                          left: "9px",
                          color: "var(--text-tertiary, #a4a4a4)",
                          pointerEvents: "none",
                          display: "flex",
                        },
                      },
                      SVG_ICONS.search({ h, width: 13, height: 13 })
                    )
                  ),
                  h(
                    "button",
                    {
                      onClick: () => {
                        setFilterReasoning((v) => !v);
                        setCurrentPage(1);
                      },
                      style: {
                        borderRadius: "6px",
                        padding: "5px 10px",
                        border: `1px solid ${filterReasoning ? "var(--blue-7, #3b6ea5)" : "var(--border-primary, #333333)"}`,
                        backgroundColor: filterReasoning ? "var(--blue-3, #13253a)" : "transparent",
                        color: filterReasoning ? "var(--blue-11, #70b8ff)" : "var(--text-tertiary, #a4a4a4)",
                        cursor: "pointer",
                        fontSize: "11px",
                        fontWeight: "500",
                      },
                    },
                    "Thinking / Reasoning"
                  ),
                  h(
                    "button",
                    {
                      onClick: () => {
                        setFilterFree((v) => !v);
                        setCurrentPage(1);
                      },
                      style: {
                        borderRadius: "6px",
                        padding: "5px 10px",
                        border: `1px solid ${filterFree ? "var(--green-7, #28714f)" : "var(--border-primary, #333333)"}`,
                        backgroundColor: filterFree ? "var(--green-3, #132d21)" : "transparent",
                        color: filterFree ? "var(--green-11, #3dd68c)" : "var(--text-tertiary, #a4a4a4)",
                        cursor: "pointer",
                        fontSize: "11px",
                        fontWeight: "500",
                      },
                    },
                    "Apenas Free"
                  ),
                  (statusFilter !== "all" || selectedGroupTab !== "all" || filterFree || filterReasoning || searchQuery.trim() !== "") &&
                    h(
                      "button",
                      {
                        onClick: () => {
                          setSelectedGroupTab("all");
                          setStatusFilter("all");
                          setFilterFree(false);
                          setFilterReasoning(false);
                          setSearchQuery("");
                          setCurrentPage(1);
                        },
                        style: {
                          borderRadius: "6px",
                          padding: "5px 10px",
                          border: "1px solid var(--border-primary, #333333)",
                          backgroundColor: "var(--affordance-subtle, #232323)",
                          color: "var(--text-secondary, #c7c7c7)",
                          cursor: "pointer",
                          fontSize: "11px",
                          fontWeight: "500",
                        },
                      },
                      "Limpar filtros"
                    )
                )
              ),

              // Status & Healthcheck Segmented Filter Bar
              h(
                "div",
                {
                  style: {
                    display: "flex",
                    alignItems: "center",
                    gap: "6px",
                    flexWrap: "wrap",
                  },
                },
                h(
                  "span",
                  {
                    style: {
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "5px",
                      fontSize: "11px",
                      color: "var(--text-tertiary, #a4a4a4)",
                      marginRight: "4px",
                    },
                  },
                  SVG_ICONS.filter({ h, width: 12, height: 12 }),
                  "Status:"
                ),
                [
                  { id: "all", label: `Todos (${statusCounts.all})`, accent: "var(--text-primary, #ffffff)" },
                  { id: "active", label: `Ativos (${statusCounts.active})`, accent: "var(--green-11, #3dd68c)" },
                  { id: "disabled", label: `Desativados (${statusCounts.disabled})`, accent: "var(--text-secondary, #c7c7c7)" },
                  { id: "online", label: `Online (${statusCounts.online})`, accent: "var(--green-11, #3dd68c)" },
                  { id: "error", label: `Com Erro (${statusCounts.error})`, accent: "var(--red-11, #ff9592)" },
                ].map((st) => {
                  const active = statusFilter === st.id;
                  return h(
                    "button",
                    {
                      key: st.id,
                      onClick: () => {
                        setStatusFilter(st.id as any);
                        setCurrentPage(1);
                      },
                      style: {
                        borderRadius: "6px",
                        padding: "4px 10px",
                        border: `1px solid ${active ? st.accent : "var(--border-primary, #2e2e2e)"}`,
                        backgroundColor: active ? "var(--affordance-selected, #2e2e2e)" : "transparent",
                        color: active ? st.accent : "var(--text-tertiary, #a4a4a4)",
                        cursor: "pointer",
                        fontSize: "11px",
                        fontWeight: active ? "600" : "500",
                      },
                    },
                    st.label
                  );
                })
              ),

              // Batch Action Bar (Seleção & Gestão em Massa — Padrão Buzz)
              (() => {
                const allFilteredActive =
                  filteredModels.length > 0 &&
                  filteredModels.every((m: any) => !disabledModels.includes(m.id));
                const btnNeutral = {
                  borderRadius: "6px",
                  padding: "4px 10px",
                  backgroundColor: "var(--affordance-subtle, #232323)",
                  color: "var(--text-secondary, #c7c7c7)",
                  border: "1px solid var(--border-primary, #333333)",
                  cursor: "pointer",
                  fontSize: "11px",
                  fontWeight: "500",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "5px",
                };
                return h(
                  "div",
                  {
                    style: {
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      flexWrap: "wrap",
                      gap: "10px",
                      backgroundColor: "var(--bg-panel, #1a1a1a)",
                      border: "1px solid var(--border-primary, #333333)",
                      borderRadius: "8px",
                      padding: "8px 12px",
                    },
                  },
                  h(
                    "label",
                    {
                      style: {
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "8px",
                        fontSize: "12px",
                        color: "var(--text-secondary, #c7c7c7)",
                        cursor: "pointer",
                      },
                    },
                    h("input", {
                      type: "checkbox",
                      className: "nm-check",
                      checked: allFilteredActive,
                      onChange: handleToggleAllFiltered,
                    }),
                    h(
                      "span",
                      null,
                      allFilteredActive
                        ? `Todos os ${filteredModels.length} filtrados ativos`
                        : `Selecionar todos os ${filteredModels.length} filtrados`
                    ),
                    disabledModels.length > 0 &&
                      h(
                        "span",
                        { style: { color: "var(--text-tertiary, #a4a4a4)", fontSize: "11px" } },
                        `· ${disabledModels.length} desativados`
                      )
                  ),
                  h(
                    "div",
                    { style: { display: "flex", gap: "6px", flexWrap: "wrap" } },
                    h("button", { onClick: handleEnableFilteredBulk, style: btnNeutral }, "Ativar filtrados"),
                    h("button", { onClick: handleDisableFilteredBulk, style: btnNeutral }, "Desativar filtrados"),
                    h("button", { onClick: handleDisableFreeBulk, style: btnNeutral }, "Desativar :free"),
                    h(
                      "button",
                      { onClick: handleBatchTestVisible, style: btnNeutral },
                      SVG_ICONS.sparkles({ h, width: 12, height: 12 }),
                      "Testar visíveis"
                    ),
                    h(
                      "button",
                      {
                        onClick: handleBatchQualifyVisible,
                        title: "Roda teste real de Tool-Calling + Schema nos modelos visíveis para qualificar nos Tiers",
                        style: {
                          ...btnNeutral,
                          color: "var(--nm-primary-text)",
                          borderColor: "var(--nm-primary-border, var(--border-primary, #333333))",
                        },
                      },
                      SVG_ICONS.shield({ h, width: 12, height: 12 }),
                      "Qualificar visíveis"
                    ),
                    h(
                      "button",
                      {
                        onClick: handleQuickProtectVips,
                        style: {
                          ...btnNeutral,
                          color: "var(--nm-warn)",
                          borderColor: "var(--nm-warn-border)",
                        },
                      },
                      "Proteger VIPs"
                    ),
                    h(
                      "button",
                      {
                        onClick: handleBatchDisableUnavailable,
                        style: {
                          ...btnNeutral,
                          color: "var(--red-11, #ff9592)",
                        },
                      },
                      "Desativar c/ erro"
                    )
                  )
                );
              })(),

              // Ranking Rápido de Healthcheck (apenas quando há modelos testados ao vivo)
              (() => {
                const tested = Object.entries(modelTests).filter(([, t]) => t.status === "ok" || t.status === "error");
                if (tested.length === 0) return null;
                const onlineSorted = tested
                  .filter(([, t]) => t.status === "ok" && typeof t.latency === "number")
                  .sort((a, b) => (a[1].latency ?? 999999) - (b[1].latency ?? 999999));
                const okCount = onlineSorted.length;
                const pct = Math.round((okCount / tested.length) * 100);
                const top3 = onlineSorted.slice(0, 3);
                return h(
                  "div",
                  {
                    style: {
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      flexWrap: "wrap",
                      gap: "10px",
                      padding: "8px 12px",
                      borderRadius: "8px",
                      backgroundColor: "var(--bg-panel, #1a1a1a)",
                      border: "1px solid var(--border-primary, #2e2e2e)",
                      fontSize: "11px",
                    },
                  },
                  h(
                    "div",
                    { style: { display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" } },
                    h("span", { style: { fontWeight: "600", color: "var(--green-11, #3dd68c)" } }, "Ping Real:"),
                    top3.length === 0
                      ? h("span", { style: { color: "var(--red-11, #ff9592)" } }, "Nenhum modelo online nos testes recentes.")
                      : top3.map(([mid, t], idx) =>
                          h(
                            "span",
                            {
                              key: mid,
                              style: {
                                padding: "2px 7px",
                                borderRadius: "5px",
                                backgroundColor: idx === 0 ? "var(--green-3, #132d21)" : "var(--affordance-subtle, #232323)",
                                color: idx === 0 ? "var(--green-11, #3dd68c)" : "var(--text-secondary, #c7c7c7)",
                                fontFamily: "monospace",
                                fontWeight: idx === 0 ? "600" : "500",
                              },
                            },
                            `#${idx + 1} ${mid} (${t.latency}ms)`
                          )
                        )
                  ),
                  h(
                    "span",
                    { style: { color: "var(--text-tertiary, #a4a4a4)", fontFamily: "monospace" } },
                    `Estabilidade: ${okCount}/${tested.length} online (${pct}%)`
                  )
                );
              })(),

              // Model List Rows (Buzz-native flat container)
              h(
                "div",
                {
                  style: {
                    display: "flex",
                    flexDirection: "column",
                    backgroundColor: "var(--bg-panel, #1a1a1a)",
                    border: "1px solid var(--border-primary, #2e2e2e)",
                    borderRadius: "10px",
                    overflow: "hidden",
                  },
                },
                paginatedModels.length === 0
                  ? h(
                      "div",
                      {
                        style: {
                          padding: "28px 16px",
                          textAlign: "center",
                          color: "var(--text-tertiary, #a4a4a4)",
                          fontSize: "12px",
                        },
                      },
                      statusFilter === "online" || statusFilter === "error"
                        ? "Nenhum modelo corresponde a este filtro ainda. Clique em 'Testar visíveis' para rodar o healthcheck."
                        : "Nenhum modelo encontrado com os filtros atuais."
                    )
                  : paginatedModels.map((item: any, idx: number) => {
                  const mid = item.id;
                  const isDisabled = disabledModels.includes(mid);
                  const lower = mid.toLowerCase();
                  const isThinking =
                    lower.includes("reasoning") ||
                    lower.includes("think") ||
                    lower.includes("r1") ||
                    lower.includes("luna");
                  const isFree = lower.includes(":free") || lower.includes("free");
                  const testRes = modelTests[mid];
                  const qualRes = modelQualifications[mid];

                  return h(
                    "div",
                    {
                      key: mid,
                      className: "nm-list-row",
                      style: {
                        opacity: isDisabled ? 0.5 : 1,
                      },
                    },
                    // Left: Toggle Checkbox + Model Name & Badges
                    h(
                      "div",
                      { style: { display: "flex", alignItems: "center", gap: "10px", minWidth: 0 } },
                      h("input", {
                        type: "checkbox",
                        className: "nm-check",
                        checked: !isDisabled,
                        onChange: () => handleToggleModel(mid),
                      }),
                      h(
                        "div",
                        { style: { display: "flex", flexDirection: "column", gap: "2px", minWidth: 0 } },
                        h(
                          "div",
                          { style: { display: "flex", alignItems: "center", gap: "6px", flexWrap: "wrap" } },
                          h(
                            "span",
                            {
                              style: {
                                fontWeight: "500",
                                fontSize: "12px",
                                fontFamily: "monospace",
                                color: isDisabled ? "var(--text-tertiary, #808080)" : "var(--text-primary, #ffffff)",
                                textDecoration: isDisabled ? "line-through" : "none",
                              },
                            },
                            mid
                          ),
                          isThinking &&
                            h(
                              "span",
                              {
                                style: {
                                  fontSize: "9px",
                                  padding: "1px 5px",
                                  borderRadius: "4px",
                                  backgroundColor: "var(--blue-3, #13253a)",
                                  color: "var(--blue-11, #70b8ff)",
                                  fontWeight: "600",
                                },
                              },
                              "THINKING"
                            ),
                          isFree &&
                            h(
                              "span",
                              {
                                style: {
                                  fontSize: "9px",
                                  padding: "1px 5px",
                                  borderRadius: "4px",
                                  backgroundColor: "var(--affordance-subtle, #282828)",
                                  color: "var(--text-secondary, #c7c7c7)",
                                  fontWeight: "600",
                                },
                              },
                              "FREE"
                            )
                        ),
                        h(
                          "div",
                          { style: { fontSize: "11px", color: "var(--text-tertiary, #808080)" } },
                          item.context_window
                            ? `Ctx: ${formatNumber(item.context_window)} tokens`
                            : "Ctx: 128k tokens"
                        )
                      )
                    ),

                    // Right: Test Button + Status Badge + Sync Indicator
                    h(
                      "div",
                      { style: { display: "flex", alignItems: "center", gap: "8px" } },
                      testRes &&
                        h(
                          "span",
                          {
                            style: {
                              fontSize: "11px",
                              padding: "2px 7px",
                              borderRadius: "5px",
                              fontFamily: "monospace",
                              backgroundColor:
                                testRes.status === "ok"
                                  ? "var(--green-3, #132d21)"
                                  : testRes.status === "testing"
                                  ? "var(--blue-3, #13253a)"
                                  : "var(--red-3, #3b1219)",
                              color:
                                testRes.status === "ok"
                                  ? "var(--green-11, #3dd68c)"
                                  : testRes.status === "testing"
                                  ? "var(--blue-11, #70b8ff)"
                                  : "var(--red-11, #ff9592)",
                              fontWeight: "500",
                            },
                          },
                          testRes.status === "testing"
                            ? "Testando..."
                            : testRes.status === "ok"
                            ? `${testRes.latency}ms · OK`
                            : `Erro · ${testRes.errorMsg || "Falha"}`
                        ),
                      qualRes &&
                        h(
                          "span",
                          {
                            title:
                              qualRes.status === "approved"
                                ? qualRes.qualifiedTiers && qualRes.qualifiedTiers.length > 0
                                  ? `Aprovado nos Tiers: ${qualRes.qualifiedTiers.join(", ")}`
                                  : "Aprovado no Eval de Tool-Calling (>= 70 pts)"
                                : qualRes.error || "Reprovado no Eval de Tier",
                            style: {
                              fontSize: "11px",
                              padding: "2px 7px",
                              borderRadius: "5px",
                              fontFamily: "monospace",
                              backgroundColor:
                                qualRes.status === "approved"
                                  ? "var(--green-3, #132d21)"
                                  : qualRes.status === "testing"
                                  ? "var(--blue-3, #13253a)"
                                  : "var(--red-3, #3b1219)",
                              color:
                                qualRes.status === "approved"
                                  ? "var(--green-11, #3dd68c)"
                                  : qualRes.status === "testing"
                                  ? "var(--blue-11, #70b8ff)"
                                  : "var(--red-11, #ff9592)",
                              fontWeight: "600",
                            },
                          },
                          qualRes.status === "testing"
                            ? "Qualificando..."
                            : qualRes.status === "approved"
                            ? `Tier ✓ ${qualRes.score ?? "-"} pts`
                            : `Reprovado · ${qualRes.error || "Eval"}`
                        ),
                      h(
                        "button",
                        {
                          onClick: () => handleTestSingleModel(mid),
                          disabled: testRes?.status === "testing",
                          title: "Ping rápido de conectividade e latência",
                          style: {
                            borderRadius: "6px",
                            padding: "4px 9px",
                            backgroundColor: "var(--affordance-subtle, #232323)",
                            color: "var(--text-secondary, #c7c7c7)",
                            border: "1px solid var(--border-primary, #333333)",
                            fontSize: "11px",
                            fontWeight: "500",
                            cursor: testRes?.status === "testing" ? "not-allowed" : "pointer",
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "4px",
                          },
                        },
                        SVG_ICONS.pulse({ h, width: 11, height: 11 }),
                        "Testar"
                      ),
                      h(
                        "button",
                        {
                          onClick: () => handleQualifySingleModel(mid),
                          disabled: qualRes?.status === "testing",
                          title: "Roda teste real de Tool-Calling + Schema JSON para qualificar o modelo a entrar nos Tiers",
                          style: {
                            borderRadius: "6px",
                            padding: "4px 9px",
                            backgroundColor: "var(--affordance-subtle, #232323)",
                            color: "var(--nm-primary-text)",
                            border: "1px solid var(--border-primary, #333333)",
                            fontSize: "11px",
                            fontWeight: "600",
                            cursor: qualRes?.status === "testing" ? "not-allowed" : "pointer",
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "4px",
                          },
                        },
                        SVG_ICONS.shield({ h, width: 11, height: 11 }),
                        qualRes?.status === "testing" ? "Qualificando..." : "Qualificar"
                      ),
                      (() => {
                        const rowGroup = item.primaryGroup || getModelGroups(item)[0];
                        const mode = getModelAccessMode(mid, rowGroup, vipPolicy, disabledModels);
                        return h(
                          "div",
                          { className: "nm-mode-group" },
                          ([
                            { id: "auto", label: "Auto" },
                            { id: "vip", label: "VIP" },
                            { id: "blocked", label: "Bloq." },
                          ] as Array<{ id: ModelAccessMode; label: string }>).map((opt) =>
                            h(
                              "button",
                              {
                                key: opt.id,
                                type: "button",
                                className: "nm-mode-btn",
                                "data-active": mode === opt.id ? opt.id : undefined,
                                onClick: () => handleSetModelAccessMode(mid, opt.id),
                                title:
                                  opt.id === "auto"
                                    ? "Liberado no pool automático dos agentes"
                                    : opt.id === "vip"
                                    ? "Reservado para Iris e Conselho"
                                    : "Bloqueado para roteamento automático",
                              },
                              opt.label
                            )
                          )
                        );
                      })()
                    )
                  );
                })
              ),

              // Pagination Footer
              h(
                "div",
                {
                  style: {
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    paddingTop: "12px",
                    borderTop: "1px solid var(--border-primary, #2e2e2e)",
                    flexWrap: "wrap",
                    gap: "10px",
                  },
                },
                h(
                  "div",
                  { style: { fontSize: "11px", color: "var(--text-tertiary, #a4a4a4)" } },
                  pageSize === 0
                    ? `Exibindo todos os ${filteredModels.length} modelos`
                    : `Exibindo ${Math.min((currentPage - 1) * pageSize + 1, filteredModels.length)}–${Math.min(
                        currentPage * pageSize,
                        filteredModels.length
                      )} de ${filteredModels.length} modelos`
                ),
                h(
                  "div",
                  { style: { display: "flex", alignItems: "center", gap: "6px" } },
                  h(
                    "button",
                    {
                      onClick: () => setCurrentPage((p: number) => Math.max(1, p - 1)),
                      disabled: currentPage <= 1,
                      style: {
                        borderRadius: "6px",
                        padding: "4px 10px",
                        backgroundColor: "var(--affordance-subtle, #232323)",
                        color: currentPage <= 1 ? "var(--text-tertiary, #666666)" : "var(--text-primary, #ffffff)",
                        border: "1px solid var(--border-primary, #333333)",
                        cursor: currentPage <= 1 ? "not-allowed" : "pointer",
                        fontSize: "11px",
                        display: "flex",
                        alignItems: "center",
                        gap: "4px",
                      },
                    },
                    SVG_ICONS.chevronLeft({ h, width: 13, height: 13 }),
                    "Anterior"
                  ),
                  h(
                    "span",
                    { style: { fontSize: "11px", color: "var(--text-tertiary, #a4a4a4)", padding: "0 6px" } },
                    `Página ${currentPage} de ${totalPages}`
                  ),
                  h(
                    "button",
                    {
                      onClick: () => setCurrentPage((p: number) => Math.min(totalPages, p + 1)),
                      disabled: currentPage >= totalPages,
                      style: {
                        borderRadius: "6px",
                        padding: "4px 10px",
                        backgroundColor: "var(--affordance-subtle, #232323)",
                        color: currentPage >= totalPages ? "var(--text-tertiary, #666666)" : "var(--text-primary, #ffffff)",
                        border: "1px solid var(--border-primary, #333333)",
                        cursor: currentPage >= totalPages ? "not-allowed" : "pointer",
                        fontSize: "11px",
                        display: "flex",
                        alignItems: "center",
                        gap: "4px",
                      },
                    },
                    "Próxima",
                    SVG_ICONS.chevronRight({ h, width: 13, height: 13 })
                  ),
                  h(
                    "div",
                    { style: { display: "flex", alignItems: "center", gap: "4px", marginLeft: "10px" } },
                    h("span", { style: { fontSize: "11px", color: "var(--text-tertiary, #a4a4a4)" } }, "Por página:"),
                    [15, 30, 50, 0].map((sz) =>
                      h(
                        "button",
                        {
                          key: sz,
                          onClick: () => {
                            setPageSize(sz);
                            setCurrentPage(1);
                          },
                          style: {
                            borderRadius: "5px",
                            padding: "2px 7px",
                            border: "none",
                            backgroundColor: pageSize === sz ? "var(--affordance-selected, #333333)" : "transparent",
                            color: pageSize === sz ? "var(--text-primary, #ffffff)" : "var(--text-tertiary, #a4a4a4)",
                            fontSize: "11px",
                            cursor: "pointer",
                          },
                        },
                        sz === 0 ? "Todos" : String(sz)
                      )
                    )
                  )
                )
              )
            )
                    );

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

  const readSessionFile = () => readPrivateSessionFile(ctx);
  const persistSessionData = (sessionData: any, _token: string) => writePrivateSessionData(ctx, sessionData);

  const refreshOAuthSession = async (sessionData: any): Promise<string | null> => {
    const clientId = sessionData?.client_id;
    const refreshToken = sessionData?.token_data?.refresh_token || sessionData?.refresh_token;
    if (!clientId || !refreshToken || !ctx?.host?.request) {
      return null;
    }

    try {
      const formBody = new URLSearchParams({
        grant_type: "refresh_token",
        refresh_token: refreshToken,
        client_id: clientId,
      }).toString();

      const resp = await ctx.host.request({
        url: "https://nexusmind.digital/api/v1/mcp/oauth/token",
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
          Accept: "application/json",
          "User-Agent": "BuzzDesktop/NexusMindPlugin",
        },
        body: formBody,
        timeoutMs: 15000,
      });

      if (resp.status >= 200 && resp.status < 300 && resp.body) {
        const tokenInfo = JSON.parse(resp.body);
        const newAccessToken = tokenInfo.access_token;
        const newRefreshToken = tokenInfo.refresh_token || refreshToken;
        const expiresIn = tokenInfo.expires_in || 600;

        sessionData.access_token = newAccessToken;
        if (!sessionData.token_data) sessionData.token_data = {};
        sessionData.token_data.access_token = newAccessToken;
        sessionData.token_data.refresh_token = newRefreshToken;
        sessionData.token_data.expires_in = expiresIn;
        sessionData.token_data.updated_at = Math.floor(Date.now() / 1000);
        sessionData.status = "authorized";

        await persistSessionData(sessionData, newAccessToken);
        return newAccessToken;
      }
    } catch (err) {
      console.warn("[NEXUSMIND] Falha ao renovar token OAuth:", err);
    }
    return null;
  };

  const resolveLiveAccountToken = async (forceRefresh = false): Promise<string | null> => {
    let sessionObj: any = null;
    const sessResult = await readSessionFile();
    if (sessResult) {
      sessionObj = sessResult.data;
    }

    if (sessionObj) {
      const now = Math.floor(Date.now() / 1000);
      const updatedAt = sessionObj.token_data?.updated_at || sessionObj.started_at || 0;
      const expiresIn = sessionObj.token_data?.expires_in || sessionObj.expires_in || 600;
      const isNearExpiry = (now - updatedAt) >= (expiresIn - 60);

      if (forceRefresh || isNearExpiry) {
        const renewed = await refreshOAuthSession(sessionObj);
        if (renewed) return renewed;
      }

      const tok = sessionObj.access_token || sessionObj.token || sessionObj.token_data?.access_token;
      if (typeof tok === "string" && tok.trim().length > 0) {
        return tok.trim();
      }
    }

    try {
      localStorage.removeItem("nexusmind_mcp_token");
    } catch {}

    return null;
  };

  const fetchLiveQuotaFromApi = async () => {
    let token = await resolveLiveAccountToken(false);
    if (!token) {
      return {
        status: "unavailable",
        source: "unavailable",
        balanceUsd: null,
        currency: "USD",
        accountHolder: null,
        reason: "Nenhum token OAuth/MCP da conta encontrado em localStorage ou ~/.buzz/.nexusmind_auth_session.json",
      };
    }

    const queryQuota = async (tok: string) => {
      const t0 = performance.now();
      const client = createNexusMindApiClient(ctx as any, {
        getToken: () => tok,
        storage: null,
        userAgent: "BuzzDesktop/NexusMindPlugin",
      });
      const res = await client.getUserProfile();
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

    // Se falhou com 401 ou token inválido, tenta auto-renovação silenciosa via refresh_token
    if (!result || result.httpStatus === 401) {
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
