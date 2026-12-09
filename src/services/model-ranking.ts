// ─────────────────────────────────────────────────────────────────────────────
// NEXUSMIND MODEL RANKING & POLICY ROUTING ENGINE (v2.6)
// Combina telemetria real do Gateway (~/.buzz/.scratch/nm_usage_summary.json),
// healthcheck ao vivo (ctx.host.request), capacidade por tier e políticas do usuário:
//   - strategy: balanced | speed | quality | cost
//   - forceFree: forçar modelos :free na seleção automática
//   - maxCostPerReqUsd: teto de custo por requisição (evita modelos caros em tarefas simples)
//   - autoAssignBlocked: modelos proibidos para designação automática (uso apenas manual)
//   - tierPins: modelo fixado manualmente por tier
// Persiste snapshot em ~/.buzz/.scratch/nexusmind-model-ranking.json para OrgFy e agentes.
// ─────────────────────────────────────────────────────────────────────────────

import type { Context } from "@buzz/author";
import {
  type CanonicalGroupDef,
  type NexusTier,
  isFreeModel,
  isUnsupportedAgentModel,
  scoreModelForTier,
} from "./smart-router";
import {
  type ModelAccessMode,
  type VipPolicyConfig,
  getModelAccessMode,
} from "./vip-policy";
import type { QualityProbeResult } from "./quality-bench";
import type { QuarantineEntry } from "./agentic-failover";
import {
  catalogGroupsToAccountGroups,
  groupsWithModels,
  modelsByGroup,
  type ModelCatalogSnapshot,
} from "./model-catalog";
import { readCachedOverviewSnapshot } from "./overview-data";

export type RankingTier = "geral" | NexusTier;
export type RoutingStrategy = "balanced" | "speed" | "quality" | "cost";

export interface RoutingPolicy {
  strategy: RoutingStrategy;
  forceFree: boolean;
  maxCostPerReqUsd: number | null;
  autoAssignBlocked: string[];
  tierPins: Partial<Record<RankingTier, string>>;
}

export const DEFAULT_ROUTING_POLICY: RoutingPolicy = {
  strategy: "balanced",
  forceFree: false,
  maxCostPerReqUsd: null,
  autoAssignBlocked: [],
  tierPins: {},
};

export interface GatewayUsageMetrics {
  calls: number;
  avgDurationMs: number | null;
  avgFirstTokenMs: number | null;
  totalCostUsd: number;
  avgCostUsd: number;
  cacheHitPct: number | null;
  lastSeenAt: string | null;
}

export interface LiveProbeState {
  status: "testing" | "ok" | "error";
  latency?: number;
  errorMsg?: string;
}

export interface RankedGatewayModel {
  rank: number;
  model: string;
  canonicalKey?: string;
  group: string;
  platform: string;
  isFree: boolean;
  isDisabled: boolean;
  autoAssignBlocked: boolean;
  accessMode: ModelAccessMode;
  quarantined: boolean;
  quarantineReason?: string;
  inLadder: boolean;
  ladderTiers: string[];
  ladderExclusionReason: string | null;
  qualityScore: number | null;
  toolCallOk: boolean | null;
  eligibleForAuto: boolean;
  score: number;
  capabilityScore: number;
  tierMatchScore: number;
  adoptionScore: number;
  speedScore: number;
  online: boolean | null;
  probeStatus?: "testing" | "ok" | "error" | null;
  pingLatencyMs: number | null;
  pingError?: string;
  calls: number;
  avgDurationMs: number | null;
  avgFirstTokenMs: number | null;
  cacheHitPct: number | null;
  avgCostUsd: number;
  totalCostUsd: number;
}

export interface BestTierSummary {
  model: string;
  group: string;
  platform: string;
  score: number;
  pingLatencyMs: number | null;
  calls: number;
  online: boolean | null;
  avgCostUsd: number;
  cacheHitPct: number | null;
  pinned?: boolean;
}

export interface ModelRankingSnapshot {
  version: 2;
  generatedAt: string;
  source: "gateway_usage+live_probe" | "gateway_usage" | "live_probe" | "catalog";
  usageSampleSize: number;
  tier: RankingTier;
  policy: RoutingPolicy;
  bestByTier: Record<RankingTier, BestTierSummary | null>;
  models: RankedGatewayModel[];
}

export const SHARED_RANKING_PATH = "/Users/heltonfraga/.buzz/.scratch/nexusmind-model-ranking.json";
export const SHARED_USAGE_SUMMARY_PATHS = [
  "/Users/heltonfraga/.buzz/.scratch/nm_usage_summary.json",
  "~/.buzz/.scratch/nm_usage_summary.json",
];
export const SHARED_USAGE_PATHS = [
  "/Users/heltonfraga/.buzz/.scratch/nm_usage.json",
  "~/.buzz/.scratch/nm_usage.json",
];
export const LOCAL_STORAGE_RANKING_KEY = "nexusmind_model_ranking";
export const LOCAL_STORAGE_POLICY_KEY = "nexusmind_routing_policy";

export function loadSavedRoutingPolicy(): RoutingPolicy {
  try {
    const raw = (globalThis as any)?.localStorage?.getItem?.(LOCAL_STORAGE_POLICY_KEY);
    if (!raw) return { ...DEFAULT_ROUTING_POLICY };
    const p = JSON.parse(raw);
    return {
      strategy: ["balanced", "speed", "quality", "cost"].includes(p?.strategy) ? p.strategy : "balanced",
      forceFree: Boolean(p?.forceFree),
      maxCostPerReqUsd: typeof p?.maxCostPerReqUsd === "number" && p.maxCostPerReqUsd > 0 ? p.maxCostPerReqUsd : null,
      autoAssignBlocked: Array.isArray(p?.autoAssignBlocked) ? p.autoAssignBlocked.map(String) : [],
      tierPins: p?.tierPins && typeof p.tierPins === "object" ? { ...p.tierPins } : {},
    };
  } catch {
    return { ...DEFAULT_ROUTING_POLICY };
  }
}

export function saveRoutingPolicy(policy: RoutingPolicy): void {
  try {
    (globalThis as any)?.localStorage?.setItem?.(LOCAL_STORAGE_POLICY_KEY, JSON.stringify(policy));
  } catch {}
}

function decodeFileContent(raw: unknown): string {
  if (typeof raw === "string") return raw;
  if (raw instanceof Uint8Array) return new TextDecoder("utf-8").decode(raw);
  if (raw instanceof ArrayBuffer) return new TextDecoder("utf-8").decode(new Uint8Array(raw));
  if (ArrayBuffer.isView(raw)) {
    return new TextDecoder("utf-8").decode(new Uint8Array(raw.buffer, raw.byteOffset, raw.byteLength));
  }
  return String(raw ?? "");
}

/**
 * Normaliza um ID de modelo removendo prefixos de organização repetidos consecutivamente
 * (ex.: "nvidia/nvidia/nemotron-3.5-super-vl-120b-a12b" -> "nvidia/nemotron-3.5-super-vl-120b-a12b").
 */
export function canonicalizeModelId(rawId: string): string {
  const raw = String(rawId || "").trim();
  if (!raw) return "";
  const parts = raw.split("/").filter((seg) => seg.length > 0);
  if (parts.length <= 1) return raw;
  const deduped: string[] = [];
  for (const seg of parts) {
    const prev = deduped[deduped.length - 1];
    if (prev && prev.toLowerCase() === seg.toLowerCase()) continue;
    deduped.push(seg);
  }
  return deduped.join("/");
}

/**
 * Extrai o slug canônico em minúsculas (sem prefixos de vendor/namespace), para
 * unificar variantes como "nvidia/nvidia/nemotron-3.5-super-vl-120b-a12b",
 * "nvidia/nemotron-3.5-super-vl-120b-a12b" e "nemotron-3.5-super-vl-120b-a12b".
 */
export function extractNormalizedModelSlug(rawId: string): string {
  const clean = canonicalizeModelId(rawId).toLowerCase();
  if (!clean) return "";
  const parts = clean.split("/").filter(Boolean);
  if (parts.length <= 1) return clean;
  if (parts[0] === "tier" || parts[0] === "vip" || parts[0] === "group") {
    return parts.join("/");
  }
  return parts[parts.length - 1] || clean;
}

/**
 * Chave canônica única por modelo (provedor + id normalizado) para evitar duplicatas
 * na tabela de Ranking, nos gráficos e na consolidação de telemetria/quarentena.
 */
export function buildCanonicalModelKey(rawId: string, providerId?: string | null): string {
  const slug = extractNormalizedModelSlug(rawId);
  if (!slug) return "";
  const normProv = String(providerId || "").trim().toLowerCase();
  return normProv ? `${normProv}::${slug}` : slug;
}

export function inferCanonicalGroupForModel(
  modelId: string,
  groups: Record<string, CanonicalGroupDef>
): CanonicalGroupDef {
  const m = String(modelId || "").toLowerCase();
  const values = Object.values(groups);
  const findByPlatform = (platform: string) =>
    values.find((g) => g.platformKey === platform && g.defaultKey) ||
    values.find((g) => g.platformKey === platform);

  if (m.includes("grok")) {
    const g = groups.nexusmind_grok || findByPlatform("grok");
    if (g) return g;
  }
  if (m.includes("/") || m.includes(":free")) {
    const g = groups.nexusmind_openai || findByPlatform("openai");
    if (g) return g;
  }
  if (
    m.includes("antigravity") ||
    m.includes("thinking") ||
    m.includes("-high") ||
    m.includes("-medium") ||
    m.includes("-low")
  ) {
    const g = groups.nexusmind_antigravity || findByPlatform("antigravity");
    if (g) return g;
  }
  if (m.includes("gemini")) {
    const g =
      groups.nexusmind_gemini ||
      findByPlatform("gemini") ||
      groups.nexusmind_antigravity ||
      findByPlatform("antigravity");
    if (g) return g;
  }
  if (m.includes("claude")) {
    const g = groups.nexusmind_anthropic || findByPlatform("anthropic");
    if (g) return g;
  }
  if (groups.nexusmind_openai) return groups.nexusmind_openai;
  return values.find((g) => Boolean(g.defaultKey)) || values[0];
}

/**
 * Lê telemetria real de uso do Gateway NexusMind (T206: coerência com a aba Visão geral):
 * 1. Prioriza o snapshot de 30 dias da Visão geral (overview_snapshot_v1) quando disponível
 * 2. Fallback para ~/.buzz/.scratch/nm_usage_summary.json (~42 KB, instantâneo na WebView)
 * 3. Fallback para ~/.buzz/.scratch/nm_usage.json (para execução em Node/testes)
 */
export async function loadGatewayUsageByModel(
  ctx: Context
): Promise<{ sampleSize: number; byModel: Record<string, GatewayUsageMetrics>; source?: "overview_30d" | "summary" | "raw" }> {
  // 1. Snapshot de 30 dias da aba Visão geral (mesma fonte/janela de "Chamadas" da Visão geral)
  try {
    const overviewCached = readCachedOverviewSnapshot();
    const overviewModels = overviewCached?.snapshot?.money?.data?.models;
    if (Array.isArray(overviewModels) && overviewModels.length > 0) {
      const byModel: Record<string, GatewayUsageMetrics> = {};
      let totalReqs = 0;
      for (const m of overviewModels) {
        const mid = String(m?.id || m?.name || "").trim();
        const reqs = Number(m?.requests || 0);
        const costUsd = Number(m?.costUsd || 0);
        if (!mid || reqs <= 0) continue;
        totalReqs += reqs;
        const existing = byModel[mid];
        if (existing) {
          const nextCalls = existing.calls + reqs;
          const nextCost = existing.totalCostUsd + costUsd;
          existing.calls = nextCalls;
          existing.totalCostUsd = Number(nextCost.toFixed(4));
          existing.avgCostUsd = nextCalls > 0 ? Number((nextCost / nextCalls).toFixed(6)) : 0;
        } else {
          byModel[mid] = {
            calls: reqs,
            avgDurationMs: null,
            avgFirstTokenMs: null,
            totalCostUsd: Number(costUsd.toFixed(4)),
            avgCostUsd: reqs > 0 ? Number((costUsd / reqs).toFixed(6)) : 0,
            cacheHitPct: null,
            lastSeenAt: overviewCached?.fetched_at || null,
          };
        }
      }
      if (totalReqs > 0) {
        return { sampleSize: totalReqs, byModel, source: "overview_30d" };
      }
    }
  } catch {}

  const host = (ctx as any)?.host;
  if (typeof host?.readFile !== "function") {
    return { sampleSize: 0, byModel: {} };
  }

  // 2. Leitura ultrarrápida do resumo pré-agregado (~42 KB)
  for (const path of SHARED_USAGE_SUMMARY_PATHS) {
    try {
      const raw = await host.readFile(path);
      if (!raw) continue;
      const parsed = JSON.parse(decodeFileContent(raw));
      if (parsed && typeof parsed.byModel === "object" && parsed.sampleSize > 0) {
        return {
          sampleSize: Number(parsed.sampleSize || 0),
          byModel: parsed.byModel as Record<string, GatewayUsageMetrics>,
          source: "summary",
        };
      }
    } catch {}
  }

  // 2. Fallback para arquivo bruto (ignora arquivos > 12 MB para não travar a WebView)
  for (const path of SHARED_USAGE_PATHS) {
    try {
      const raw = await host.readFile(path);
      if (!raw) continue;
      const byteLen = typeof raw === "string" ? raw.length : (raw as any)?.byteLength ?? 0;
      if (byteLen > 12_000_000) continue;
      const parsed = JSON.parse(decodeFileContent(raw));
      const items: any[] = Array.isArray(parsed?.data?.items)
        ? parsed.data.items
        : Array.isArray(parsed?.items)
        ? parsed.items
        : Array.isArray(parsed)
        ? parsed
        : [];
      if (items.length === 0) continue;

      const acc = new Map<
        string,
        {
          calls: number;
          durSum: number;
          durN: number;
          ttftSum: number;
          ttftN: number;
          cost: number;
          inputTok: number;
          cacheReadTok: number;
          lastSeen: string | null;
        }
      >();

      for (const it of items) {
        const mid = String(it?.model || "").trim();
        if (!mid) continue;
        let cur = acc.get(mid);
        if (!cur) {
          cur = { calls: 0, durSum: 0, durN: 0, ttftSum: 0, ttftN: 0, cost: 0, inputTok: 0, cacheReadTok: 0, lastSeen: null };
          acc.set(mid, cur);
        }
        cur.calls += 1;
        const cost = Number(it?.actual_cost ?? it?.total_cost ?? 0);
        if (Number.isFinite(cost) && cost >= 0) cur.cost += cost;
        const dur = Number(it?.duration_ms);
        if (Number.isFinite(dur) && dur > 0 && dur < 600000) {
          cur.durSum += dur;
          cur.durN += 1;
        }
        const ttft = Number(it?.first_token_ms);
        if (Number.isFinite(ttft) && ttft > 0 && ttft < 120000) {
          cur.ttftSum += ttft;
          cur.ttftN += 1;
        }
        const inp = Number(it?.input_tokens ?? 0);
        const cr = Number(it?.cache_read_tokens ?? 0);
        if (Number.isFinite(inp) && inp > 0) cur.inputTok += inp;
        if (Number.isFinite(cr) && cr > 0) cur.cacheReadTok += cr;
        if (typeof it?.created_at === "string" && (!cur.lastSeen || it.created_at > cur.lastSeen)) {
          cur.lastSeen = it.created_at;
        }
      }

      const byModel: Record<string, GatewayUsageMetrics> = {};
      for (const [mid, st] of acc.entries()) {
        const totalIn = st.inputTok + st.cacheReadTok;
        byModel[mid] = {
          calls: st.calls,
          avgDurationMs: st.durN > 0 ? Math.round(st.durSum / st.durN) : null,
          avgFirstTokenMs: st.ttftN > 0 ? Math.round(st.ttftSum / st.ttftN) : null,
          totalCostUsd: Number(st.cost.toFixed(4)),
          avgCostUsd: st.calls > 0 ? Number((st.cost / st.calls).toFixed(6)) : 0,
          cacheHitPct: totalIn > 0 ? Number(((st.cacheReadTok / totalIn) * 100).toFixed(1)) : null,
          lastSeenAt: st.lastSeen,
        };
      }
      return { sampleSize: items.length, byModel };
    } catch {}
  }

  return { sampleSize: 0, byModel: {} };
}

function computeModelRowScore(
  modelId: string,
  tier: RankingTier,
  usage: GatewayUsageMetrics | undefined,
  probe: LiveProbeState | undefined,
  policy: RoutingPolicy
): {
  score: number;
  capabilityScore: number;
  tierMatchScore: number;
  adoptionScore: number;
  speedScore: number;
} {
  const effectiveTier: NexusTier = tier === "geral" ? "tier2_balanced" : tier;
  const { capability, tierMatch } = scoreModelForTier(modelId, effectiveTier);
  const calls = usage?.calls ?? 0;
  const adoptionScore = calls > 0 ? Math.min(100, Math.round(Math.log10(calls + 1) * 26)) : 0;

  let speedScore = 60;
  if (probe?.status === "ok" && typeof probe.latency === "number") {
    speedScore = Math.max(15, Math.min(100, Math.round(100 - (probe.latency / 1000) * 12)));
  } else if (usage?.avgFirstTokenMs && usage.avgFirstTokenMs > 0) {
    speedScore = Math.max(20, Math.min(98, Math.round(100 - (usage.avgFirstTokenMs / 1000) * 8)));
  } else if (usage?.avgDurationMs && usage.avgDurationMs > 0) {
    speedScore = Math.max(20, Math.min(95, Math.round(100 - (usage.avgDurationMs / 1000) * 1.4)));
  }

  const avgCost = usage?.avgCostUsd ?? 0;
  const costScore = avgCost <= 0 ? 100 : Math.max(10, Math.round(100 - Math.min(90, avgCost * 1800)));

  let rawScore: number;
  if (policy.strategy === "speed" || tier === "tier1_fast" || tier === "decision") {
    rawScore = speedScore * 0.4 + tierMatch * 0.3 + adoptionScore * 0.15 + capability * 0.15;
  } else if (policy.strategy === "quality" || tier === "tier3_frontier" || tier === "reasoning") {
    rawScore = capability * 0.48 + tierMatch * 0.32 + adoptionScore * 0.1 + speedScore * 0.1;
  } else if (policy.strategy === "cost") {
    rawScore = costScore * 0.4 + tierMatch * 0.25 + adoptionScore * 0.2 + capability * 0.15;
  } else {
    rawScore = capability * 0.32 + tierMatch * 0.28 + adoptionScore * 0.22 + speedScore * 0.18;
  }

  if (usage?.cacheHitPct && usage.cacheHitPct >= 50) {
    rawScore += Math.min(5, (usage.cacheHitPct - 40) / 12);
  }

  const free = isFreeModel(modelId);
  if (policy.forceFree) {
    rawScore += free ? 18 : -25;
  } else if (free) {
    rawScore -= 20;
  }

  if (probe?.status === "ok") {
    rawScore += 8;
  } else if (probe?.status === "error") {
    rawScore -= 60;
  }

  return {
    score: Number(Math.max(0, Math.min(100, rawScore)).toFixed(1)),
    capabilityScore: capability,
    tierMatchScore: tierMatch,
    adoptionScore,
    speedScore,
  };
}

const AUTO_LADDER_GROUPS: readonly string[] = [
  "group/frontier",
  "group/reasoning",
  "group/code",
  "group/fast",
];

const RANKING_TIER_TO_LADDER_GROUP: Partial<Record<RankingTier, string>> = {
  tier1_fast: "group/fast",
  decision: "group/fast",
  tier2_balanced: "group/code",
  tier3_frontier: "group/frontier",
  reasoning: "group/reasoning",
};

export interface ControlPlaneModelRow {
  model: string;
  provider?: string;
  online?: boolean;
  evalApproved?: boolean;
  evalScore?: number;
  qualityScore?: number;
  toolCallOk?: boolean;
  latencyMs?: number | null;
  calls?: number;
  avgCostUsd?: number;
  policyState?: string;
  tierScores?: Record<string, number>;
  quarantined?: boolean;
  quarantineReason?: string;
  error?: string | null;
}

export interface ControlPlaneTierEntry {
  model: string;
  provider?: string;
  score?: number;
  degradado?: boolean;
}

export function resolveLadderStatusFromControlPlane(params: {
  modelId: string;
  targetTier: RankingTier;
  isDisabled: boolean;
  accessMode: ModelAccessMode;
  cpRow?: ControlPlaneModelRow;
  qEntry?: QuarantineEntry;
  controlPlaneTierLadders?: Record<string, ControlPlaneTierEntry[]>;
}): { inLadder: boolean; ladderTiers: string[]; ladderExclusionReason: string | null } {
  const { modelId, targetTier, isDisabled, accessMode, cpRow, qEntry, controlPlaneTierLadders } = params;
  const ml = modelId.toLowerCase();
  const ladders = controlPlaneTierLadders;
  const ladderTiers: string[] = [];
  if (ladders && typeof ladders === "object") {
    for (const gkey of AUTO_LADDER_GROUPS) {
      const entries = ladders[gkey];
      if (Array.isArray(entries) && entries.some((e) => String(e?.model || "").trim().toLowerCase() === ml)) {
        ladderTiers.push(gkey);
      }
    }
  }

  if (isDisabled || accessMode === "blocked" || cpRow?.policyState === "blocked") {
    return { inLadder: false, ladderTiers, ladderExclusionReason: "bloqueado" };
  }

  const cpQuarantined = Boolean(cpRow?.quarantined) || Boolean(cpRow?.quarantineReason);
  if (cpQuarantined || Boolean(qEntry)) {
    const reason = String(cpRow?.quarantineReason || qEntry?.reason || "quarentena ativa").trim();
    return { inLadder: false, ladderTiers, ladderExclusionReason: `quarentena: ${reason}` };
  }

  if (accessMode === "vip" || cpRow?.policyState === "vip") {
    return { inLadder: false, ladderTiers, ladderExclusionReason: "VIP" };
  }

  if (!cpRow) {
    return {
      inLadder: false,
      ladderTiers,
      ladderExclusionReason: "eval reprovado: sem eval no Control Plane",
    };
  }

  if (cpRow.evalApproved === false) {
    const err = String(
      cpRow.error ||
        (cpRow.toolCallOk === false
          ? "tool-calling falhou"
          : cpRow.online === false
          ? "offline no eval"
          : "nota abaixo do corte")
    ).trim();
    return { inLadder: false, ladderTiers, ladderExclusionReason: `eval reprovado: ${err}` };
  }

  if (cpRow.online === false) {
    const err = String(cpRow.error || "offline no eval").trim();
    return { inLadder: false, ladderTiers, ladderExclusionReason: `eval reprovado: ${err}` };
  }

  if (ladders && typeof ladders === "object") {
    const targetGroup = RANKING_TIER_TO_LADDER_GROUP[targetTier];
    const inTarget = targetGroup ? ladderTiers.includes(targetGroup) : ladderTiers.length > 0;
    if (inTarget) {
      return { inLadder: true, ladderTiers, ladderExclusionReason: null };
    }
    if (ladderTiers.length > 0) {
      const others = ladderTiers.map((g) => g.replace("group/", "tier/")).join(", ");
      return { inLadder: false, ladderTiers, ladderExclusionReason: `fora deste tier (em ${others})` };
    }
    return { inLadder: false, ladderTiers, ladderExclusionReason: "fora da escada do Control Plane" };
  }

  return {
    inLadder: cpRow.evalApproved === true,
    ladderTiers,
    ladderExclusionReason: cpRow.evalApproved === true ? null : "eval reprovado: sem aprovação no Control Plane",
  };
}

/**
 * Monta o ranking completo combinando catálogo, uso real, ping ao vivo e política do usuário.
 */
export function buildModelRankingSnapshot(params: {
  catalogModels: Array<{ id: string; primaryGroup?: string; groups?: string[] }>;
  groups: Record<string, CanonicalGroupDef>;
  usageByModel: Record<string, GatewayUsageMetrics>;
  usageSampleSize: number;
  liveProbes?: Record<string, LiveProbeState>;
  disabledModels?: string[];
  tier?: RankingTier;
  avoidFree?: boolean;
  policy?: Partial<RoutingPolicy>;
  vipPolicy?: VipPolicyConfig;
  qualityBench?: Record<string, QualityProbeResult>;
  quarantines?: Record<string, QuarantineEntry>;
  controlPlaneModels?: ControlPlaneModelRow[];
  controlPlaneTierLadders?: Record<string, ControlPlaneTierEntry[]>;
  catalogSnapshot?: ModelCatalogSnapshot | null;
}): ModelRankingSnapshot {
  const tier: RankingTier = params.tier || "geral";
  const policy: RoutingPolicy = {
    ...DEFAULT_ROUTING_POLICY,
    ...(params.policy || {}),
    forceFree: params.policy?.forceFree ?? (params.avoidFree === false ? true : false),
    autoAssignBlocked: Array.isArray(params.policy?.autoAssignBlocked) ? params.policy!.autoAssignBlocked : [],
    tierPins: params.policy?.tierPins ? { ...params.policy.tierPins } : {},
  };

  const disabledSet = new Set(params.disabledModels || []);
  const disabledSlugSet = new Set(
    (params.disabledModels || []).map((m) => extractNormalizedModelSlug(m)).filter(Boolean)
  );
  const blockedSet = new Set(policy.autoAssignBlocked.map((m) => m.toLowerCase()));
  const blockedSlugSet = new Set(
    policy.autoAssignBlocked.map((m) => extractNormalizedModelSlug(m)).filter(Boolean)
  );
  const liveProbes = params.liveProbes || {};
  const qualityBench = params.qualityBench || {};
  const quarantines = params.quarantines || {};

  // Índices por slug normalizado para consolidar aliases (ex.: nvidia/nvidia/x, nvidia/x, x)
  const mergeControlPlaneRow = (
    prev: ControlPlaneModelRow | undefined,
    next: ControlPlaneModelRow
  ): ControlPlaneModelRow => {
    if (!prev) return { ...next };
    const quarantined = Boolean(prev.quarantined || next.quarantined || prev.quarantineReason || next.quarantineReason);
    const quarantineReason = prev.quarantineReason || next.quarantineReason;
    const policyState =
      prev.policyState === "blocked" || next.policyState === "blocked"
        ? "blocked"
        : prev.policyState === "vip" || next.policyState === "vip"
        ? "vip"
        : prev.policyState || next.policyState;
    const online = quarantined
      ? false
      : prev.online === true || next.online === true
      ? true
      : prev.online ?? next.online;
    const evalApproved = quarantined
      ? false
      : prev.evalApproved === true || next.evalApproved === true
      ? true
      : prev.evalApproved ?? next.evalApproved;
    const toolCallOk =
      prev.toolCallOk === true || next.toolCallOk === true
        ? true
        : prev.toolCallOk === false || next.toolCallOk === false
        ? false
        : prev.toolCallOk ?? next.toolCallOk;
    const evalScore =
      typeof prev.evalScore === "number" && typeof next.evalScore === "number"
        ? Math.max(prev.evalScore, next.evalScore)
        : prev.evalScore ?? next.evalScore;
    const qualityScore =
      typeof prev.qualityScore === "number" && typeof next.qualityScore === "number"
        ? Math.max(prev.qualityScore, next.qualityScore)
        : prev.qualityScore ?? next.qualityScore;
    const latencyMs =
      typeof prev.latencyMs === "number" && typeof next.latencyMs === "number"
        ? Math.min(prev.latencyMs, next.latencyMs)
        : prev.latencyMs ?? next.latencyMs;
    const calls = Math.max(Number(prev.calls || 0), Number(next.calls || 0));
    const avgCostUsd =
      typeof prev.avgCostUsd === "number" && prev.avgCostUsd > 0
        ? prev.avgCostUsd
        : next.avgCostUsd;
    return {
      ...prev,
      ...next,
      model: prev.model || next.model,
      provider: prev.provider || next.provider,
      online,
      evalApproved,
      evalScore,
      qualityScore,
      toolCallOk,
      latencyMs,
      calls,
      avgCostUsd,
      policyState,
      quarantined,
      quarantineReason,
      tierScores: { ...(prev.tierScores || {}), ...(next.tierScores || {}) },
    };
  };

  const cpByKey = new Map<string, ControlPlaneModelRow>();
  const cpBySlug = new Map<string, ControlPlaneModelRow>();
  const pool = new Map<string, { id: string; canonicalKey: string; slug: string; aliases: Set<string>; group: CanonicalGroupDef }>();

  const registerPoolItem = (mid: string, grp: CanonicalGroupDef) => {
    if (!mid || isUnsupportedAgentModel(mid)) return;
    const slug = extractNormalizedModelSlug(mid);
    if (!slug) return;
    const key = buildCanonicalModelKey(mid, grp?.id);
    const existing = pool.get(key);
    if (existing) {
      existing.aliases.add(mid);
      existing.aliases.add(canonicalizeModelId(mid));
      return;
    }
    const aliases = new Set<string>([mid, canonicalizeModelId(mid)]);
    pool.set(key, { id: mid, canonicalKey: key, slug, aliases, group: grp });
  };

  for (const cm of params.controlPlaneModels || []) {
    const mid = String(cm?.model || "").trim();
    if (!mid || isUnsupportedAgentModel(mid)) continue;
    const grp =
      (cm.provider && params.groups[cm.provider]) ||
      inferCanonicalGroupForModel(mid, params.groups);
    const key = buildCanonicalModelKey(mid, grp?.id);
    const slug = extractNormalizedModelSlug(mid);
    cpByKey.set(key, mergeControlPlaneRow(cpByKey.get(key), cm));
    if (slug) cpBySlug.set(slug, mergeControlPlaneRow(cpBySlug.get(slug), cm));
    registerPoolItem(mid, grp);
  }
  if (params.catalogSnapshot) {
    const catGroups = groupsWithModels(params.catalogSnapshot);
    for (const g of catGroups) {
      const mapped = catalogGroupsToAccountGroups([g])[0];
      const grpDef: CanonicalGroupDef =
        params.groups[g.provider_id] || {
          id: g.provider_id,
          platformKey: mapped?.platformKey || g.platform || "openai",
          groupName: mapped?.groupName || g.name,
          displayName: mapped?.displayName || g.name,
          defaultKey: mapped?.defaultKey || "",
          defaultModel: g.models[0]?.id || "",
          defaultCtx: mapped?.defaultCtx || 128000,
          defaultOut: mapped?.defaultOut || 8192,
        };
      for (const cm of modelsByGroup(g.provider_id, params.catalogSnapshot)) {
        const mid = String(cm?.id || "").trim();
        registerPoolItem(mid, grpDef);
      }
    }
  }
  for (const m of params.catalogModels || []) {
    const mid = String(m?.id || "").trim();
    if (!mid || isUnsupportedAgentModel(mid)) continue;
    const grp =
      (m.primaryGroup && params.groups[m.primaryGroup]) ||
      (Array.isArray(m.groups) && m.groups[0] && params.groups[m.groups[0]]) ||
      inferCanonicalGroupForModel(mid, params.groups);
    registerPoolItem(mid, grp);
  }
  for (const mid of Object.keys(params.usageByModel || {})) {
    if (!isUnsupportedAgentModel(mid)) {
      registerPoolItem(mid, inferCanonicalGroupForModel(mid, params.groups));
    }
  }
  for (const grp of Object.values(params.groups)) {
    if (grp.defaultModel && !isUnsupportedAgentModel(grp.defaultModel)) {
      registerPoolItem(grp.defaultModel, grp);
    }
  }

  // Consolida mapas auxiliares por slug normalizado para que todos os aliases de um modelo
  // compartilhem uso, probe ao vivo, benchmark de qualidade e quarentena.
  const usageBySlug = new Map<string, GatewayUsageMetrics>();
  for (const [rawMid, u] of Object.entries(params.usageByModel || {})) {
    if (!u) continue;
    const slug = extractNormalizedModelSlug(rawMid);
    if (!slug) continue;
    const prev = usageBySlug.get(slug);
    if (!prev) {
      usageBySlug.set(slug, { ...u });
    } else {
      const nextCalls = (prev.calls || 0) + (u.calls || 0);
      const nextTotalCost = Number(((prev.totalCostUsd || 0) + (u.totalCostUsd || 0)).toFixed(4));
      usageBySlug.set(slug, {
        calls: nextCalls,
        avgDurationMs: prev.avgDurationMs ?? u.avgDurationMs ?? null,
        avgFirstTokenMs: prev.avgFirstTokenMs ?? u.avgFirstTokenMs ?? null,
        totalCostUsd: nextTotalCost,
        avgCostUsd: nextCalls > 0 ? Number((nextTotalCost / nextCalls).toFixed(6)) : (prev.avgCostUsd || u.avgCostUsd || 0),
        cacheHitPct: prev.cacheHitPct ?? u.cacheHitPct ?? null,
        lastSeenAt: prev.lastSeenAt && u.lastSeenAt
          ? (prev.lastSeenAt > u.lastSeenAt ? prev.lastSeenAt : u.lastSeenAt)
          : (prev.lastSeenAt ?? u.lastSeenAt ?? null),
      });
    }
  }

  const probeBySlug = new Map<string, LiveProbeState>();
  for (const [rawMid, p] of Object.entries(liveProbes)) {
    if (!p) continue;
    const slug = extractNormalizedModelSlug(rawMid);
    if (!slug) continue;
    const prev = probeBySlug.get(slug);
    if (!prev || p.status === "testing" || prev.status !== "ok") {
      probeBySlug.set(slug, p);
    }
  }

  const qBenchBySlug = new Map<string, QualityProbeResult>();
  for (const [rawMid, q] of Object.entries(qualityBench)) {
    if (!q) continue;
    const slug = extractNormalizedModelSlug(rawMid);
    if (!slug) continue;
    if (!qBenchBySlug.has(slug)) qBenchBySlug.set(slug, q);
  }

  const quarantineBySlug = new Map<string, QuarantineEntry>();
  for (const [rawMid, qe] of Object.entries(quarantines)) {
    if (!qe) continue;
    const slug = extractNormalizedModelSlug(rawMid);
    if (!slug) continue;
    if (!quarantineBySlug.has(slug)) quarantineBySlug.set(slug, qe);
  }

  const rankForTier = (targetTier: RankingTier): RankedGatewayModel[] => {
    const pinnedModel = policy.tierPins[targetTier];
    const pinnedSlug = pinnedModel ? extractNormalizedModelSlug(pinnedModel) : "";
    const rows: RankedGatewayModel[] = [];
    for (const item of pool.values()) {
      const usage = params.usageByModel?.[item.id] ?? usageBySlug.get(item.slug);
      const probe = liveProbes[item.id] ?? probeBySlug.get(item.slug);
      const qBench = qualityBench[item.id] ?? qBenchBySlug.get(item.slug);
      const cpRow = cpByKey.get(item.canonicalKey) ?? cpBySlug.get(item.slug);
      const qEntry = quarantines[item.id] ?? quarantineBySlug.get(item.slug);
      const isDisabled = disabledSet.has(item.id) || disabledSlugSet.has(item.slug);
      const unsupported = isUnsupportedAgentModel(item.id);
      if (unsupported) continue;
      const cpPolicyBlocked = cpRow?.policyState === "blocked";
      const isPolicyBlocked = blockedSet.has(item.id.toLowerCase()) || blockedSlugSet.has(item.slug);
      const accessMode: ModelAccessMode = params.vipPolicy
        ? getModelAccessMode(item.id, item.group.id, params.vipPolicy, params.disabledModels)
        : isDisabled || cpPolicyBlocked || isPolicyBlocked
        ? "blocked"
        : cpRow?.policyState === "vip"
        ? "vip"
        : "auto";
      const isBlocked = unsupported || cpPolicyBlocked || isPolicyBlocked || accessMode !== "auto";
      const cpQuarantined = Boolean(cpRow?.quarantined) || Boolean(cpRow?.quarantineReason);
      const quarantined = Boolean(qEntry) || cpQuarantined;
      const quarantineReason = cpRow?.quarantineReason || qEntry?.reason;
      const ladderStatus = resolveLadderStatusFromControlPlane({
        modelId: item.id,
        targetTier,
        isDisabled,
        accessMode,
        cpRow,
        qEntry,
        controlPlaneTierLadders: params.controlPlaneTierLadders,
      });
      const free = isFreeModel(item.id);
      const avgCost = usage?.avgCostUsd ?? cpRow?.avgCostUsd ?? 0;
      const exceedsCostCap =
        policy.maxCostPerReqUsd !== null && avgCost > 0 && avgCost > policy.maxCostPerReqUsd;
      const freeMismatch = policy.forceFree ? !free : false;
      const effectiveOnline =
        probe?.status === "ok"
          ? true
          : probe?.status === "error"
          ? false
          : typeof cpRow?.online === "boolean"
          ? cpRow.online
          : qBench
          ? qBench.online
          : null;
      const effectiveToolCallOk =
        typeof cpRow?.toolCallOk === "boolean"
          ? cpRow.toolCallOk
          : qBench
          ? qBench.toolCallOk
          : null;
      const eligibleForAuto =
        !isDisabled &&
        !isBlocked &&
        !quarantined &&
        effectiveOnline !== false &&
        effectiveToolCallOk !== false &&
        !exceedsCostCap &&
        !freeMismatch;

      const scored = computeModelRowScore(item.id, targetTier, usage, probe, policy);
      let blendedScore = scored.score;
      if (cpRow && typeof cpRow.evalScore === "number") {
        const tierSpecific = cpRow.tierScores?.[targetTier];
        blendedScore = Number(
          Math.max(0, Math.min(100, typeof tierSpecific === "number" ? tierSpecific : cpRow.evalScore)).toFixed(1)
        );
      } else if (qBench) {
        blendedScore = qBench.online
          ? Number(Math.max(0, Math.min(100, scored.score * 0.55 + qBench.qualityScore * 0.45 + (qBench.toolCallOk ? 6 : -10))).toFixed(1))
          : Math.max(0, Number((scored.score - 50).toFixed(1)));
      }
      if (quarantined) {
        blendedScore = Math.max(0, Number((blendedScore - 45).toFixed(1)));
      }
      if (accessMode === "blocked") {
        blendedScore = 0;
      }

      rows.push({
        rank: 0,
        model: item.id,
        canonicalKey: item.canonicalKey,
        group: item.group.id,
        platform: item.group.platformKey,
        isFree: free,
        isDisabled,
        autoAssignBlocked: isBlocked,
        accessMode,
        quarantined,
        quarantineReason,
        inLadder: ladderStatus.inLadder,
        ladderTiers: ladderStatus.ladderTiers,
        ladderExclusionReason: ladderStatus.ladderExclusionReason,
        qualityScore: typeof cpRow?.qualityScore === "number" ? cpRow.qualityScore : qBench ? qBench.qualityScore : null,
        toolCallOk: effectiveToolCallOk,
        eligibleForAuto,
        score: isDisabled ? -1 : blendedScore,
        capabilityScore: scored.capabilityScore,
        tierMatchScore: scored.tierMatchScore,
        adoptionScore: scored.adoptionScore,
        speedScore: scored.speedScore,
        online: effectiveOnline,
        probeStatus: probe?.status ?? null,
        pingLatencyMs: typeof probe?.latency === "number" ? probe.latency : (cpRow?.latencyMs ?? qBench?.latencyMs ?? null),
        pingError: probe?.errorMsg || (!qBench?.online ? qBench?.errorMsg : undefined),
        calls: usage?.calls ?? cpRow?.calls ?? 0,
        avgDurationMs: usage?.avgDurationMs ?? null,
        avgFirstTokenMs: usage?.avgFirstTokenMs ?? null,
        cacheHitPct: usage?.cacheHitPct ?? null,
        avgCostUsd: avgCost,
        totalCostUsd: usage?.totalCostUsd ?? 0,
      });
    }

    const rowPriorityBand = (r: RankedGatewayModel): number => {
      if (r.isDisabled) return 6;
      if (r.accessMode === "blocked") return 5;
      const isPinnedEligible =
        Boolean(pinnedSlug) &&
        extractNormalizedModelSlug(r.model) === pinnedSlug &&
        !r.autoAssignBlocked &&
        r.online !== false &&
        !r.quarantined;
      if (isPinnedEligible) return 0;
      if (r.eligibleForAuto) return 1;
      if (r.accessMode === "vip" && !r.quarantined && r.online !== false) return 2;
      if (!r.quarantined && r.online !== false) return 3;
      return 4;
    };

    rows.sort((a, b) => {
      const bandA = rowPriorityBand(a);
      const bandB = rowPriorityBand(b);
      if (bandA !== bandB) return bandA - bandB;
      const aEvaluated = a.toolCallOk === true;
      const bEvaluated = b.toolCallOk === true;
      if (aEvaluated !== bEvaluated) return aEvaluated ? -1 : 1;
      if (b.score !== a.score) return b.score - a.score;
      if (b.calls !== a.calls) return b.calls - a.calls;
      return (a.pingLatencyMs ?? 999999) - (b.pingLatencyMs ?? 999999);
    });

    rows.forEach((r, idx) => {
      r.rank = idx + 1;
    });
    return rows;
  };

  const tiers: RankingTier[] = ["geral", "tier1_fast", "tier2_balanced", "tier3_frontier", "reasoning", "decision"];
  const bestByTier = {} as Record<RankingTier, BestTierSummary | null>;
  let selectedRows: RankedGatewayModel[] = [];

  for (const t of tiers) {
    const ranked = rankForTier(t);
    if (t === tier) selectedRows = ranked;

    const pinnedModel = policy.tierPins[t];
    const pinnedSlug = pinnedModel ? extractNormalizedModelSlug(pinnedModel) : "";
    const pinnedRow = pinnedSlug
      ? ranked.find(
          (r) =>
            extractNormalizedModelSlug(r.model) === pinnedSlug &&
            !r.isDisabled &&
            !r.autoAssignBlocked &&
            !r.quarantined &&
            r.online !== false
        )
      : undefined;
    const winner =
      pinnedRow ||
      ranked.find((r) => r.eligibleForAuto) ||
      ranked.find((r) => !r.isDisabled && !r.autoAssignBlocked && !r.quarantined && r.online !== false) ||
      null;

    bestByTier[t] = winner
      ? {
          model: winner.model,
          group: winner.group,
          platform: winner.platform,
          score: winner.score,
          pingLatencyMs: winner.pingLatencyMs,
          calls: winner.calls,
          online: winner.online,
          avgCostUsd: winner.avgCostUsd,
          cacheHitPct: winner.cacheHitPct,
          pinned: Boolean(pinnedRow),
        }
      : null;
  }

  const hasUsage = params.usageSampleSize > 0;
  const hasProbes = Object.values(liveProbes).some((p) => p.status === "ok" || p.status === "error");
  const source: ModelRankingSnapshot["source"] =
    hasUsage && hasProbes
      ? "gateway_usage+live_probe"
      : hasUsage
      ? "gateway_usage"
      : hasProbes
      ? "live_probe"
      : "catalog";

  return {
    version: 2,
    generatedAt: new Date().toISOString(),
    source,
    usageSampleSize: params.usageSampleSize,
    tier,
    policy,
    bestByTier,
    models: selectedRows,
  };
}

export async function persistModelRankingSnapshot(
  ctx: Context,
  snapshot: ModelRankingSnapshot
): Promise<boolean> {
  const payload = JSON.stringify(
    {
      ...snapshot,
      models: snapshot.models.slice(0, 80),
    },
    null,
    2
  );

  try {
    (globalThis as any)?.localStorage?.setItem?.(LOCAL_STORAGE_RANKING_KEY, payload);
  } catch {}

  const host = (ctx as any)?.host;
  if (typeof host?.writeFile === "function") {
    try {
      await host.writeFile(SHARED_RANKING_PATH, payload);
      return true;
    } catch {}
  }

  if (typeof host?.spawn === "function") {
    try {
      const b64 = btoa(unescape(encodeURIComponent(payload)));
      const py = `import base64, os; p=${JSON.stringify(SHARED_RANKING_PATH)}; os.makedirs(os.path.dirname(p), exist_ok=True); open(p, 'wb').write(base64.b64decode(${JSON.stringify(b64)}))`;
      const proc = await host.spawn("python", { args: [py] });
      await proc.exited;
      return true;
    } catch {}
  }

  return false;
}
