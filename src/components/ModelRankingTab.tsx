// ─────────────────────────────────────────────────────────────────────────────
// NEXUSMIND RANKING & ROTEAMENTO TAB (T172 — NexusMind v5)
// - Tabela sem rolagem horizontal (420 / 760 / 1100 px): duas camadas à esquerda
//   (BrandIcon + nome limpo sem prefixo repetido + ID completo no title; grupo + TC + estado),
//   colunas numéricas compactas com tabular-nums, ações (Fixar, Testar, Aplicar) e
//   Auto/VIP/Bloq como IconAction com dica. Abaixo de 720 px vira lista de cartões.
// - Gráficos modernos alinhados à Visão geral (Melhores modelos com limiar 80 e tooltip;
//   Saúde por provedor com logo, barra aprovados/total, LED online e tooltip).
// - FilterBar local (contrato compatível com T171 + TODO), ordenação por cabeçalho e paginação 25/50.
// - Desempenho cache-first: topo e gráficos renderizam imediatamente do último snapshot em cache
//   com idade relativa ("há X min") e atualizam em segundo plano sem bloquear.
// ─────────────────────────────────────────────────────────────────────────────

import type { Context } from "@buzz/author";
import type { CanonicalGroupDef } from "../services/smart-router";
import {
  type GatewayUsageMetrics,
  type LiveProbeState,
  type ModelRankingSnapshot,
  type RankedGatewayModel,
  type RankingTier,
  type RoutingPolicy,
  type RoutingStrategy,
  buildModelRankingSnapshot,
  extractNormalizedModelSlug,
  inferCanonicalGroupForModel,
  loadGatewayUsageByModel,
  loadSavedRoutingPolicy,
  persistModelRankingSnapshot,
  saveRoutingPolicy,
} from "../services/model-ranking";
import type { ModelAccessMode, VipPolicyConfig } from "../services/vip-policy";
import {
  type QualityProbeResult,
  runBatchQualityBench,
  syncQualityBenchToOrgfyEval,
} from "../services/quality-bench";
import type { QuarantineEntry } from "../services/agentic-failover";
import {
  BRAND_DISPLAY_NAMES,
  detectHostBrandIcons,
  renderBrandIcon,
  resolveBrandFromModelOrPlatform,
  type BrandKey,
} from "../ui/brand-icons";
import {
  ICON_ACTION_CSS,
  renderIconAction,
  renderIconActionGroup,
} from "../ui/IconAction";
import { formatRelativeAge, toEpochMs } from "../ui/DataAge";
import { resolveHostUI, type HostUIRegistry } from "../ui/host-ui";
import type { ModelCatalogSnapshot } from "../services/model-catalog";

export const CONTROL_PLANE_CACHE_KEY = "nexusmind_routing_control_plane_cache_v1";
export const USAGE_SUMMARY_CACHE_KEY = "nexusmind_routing_usage_cache_v1";
export const MODEL_RANKING_APPROVAL_THRESHOLD = 80;

export type RankingSortKey = "rank" | "model" | "score" | "latency" | "calls" | "cost";
export type RankingSortDir = "asc" | "desc";
export type RankingPageSize = 25 | 50;

const TIER_OPTIONS: Array<{ id: RankingTier; label: string }> = [
  { id: "geral", label: "Geral" },
  { id: "tier1_fast", label: "Tier 1 rápido" },
  { id: "tier2_balanced", label: "Tier 2 código" },
  { id: "tier3_frontier", label: "Tier 3 frontier" },
  { id: "reasoning", label: "Raciocínio" },
  { id: "decision", label: "Decisão" },
];

const STRATEGY_OPTIONS: Array<{ id: RoutingStrategy; label: string }> = [
  { id: "balanced", label: "Balanceado" },
  { id: "speed", label: "Velocidade" },
  { id: "quality", label: "Máxima qualidade" },
  { id: "cost", label: "Menor custo" },
];

const PAGE_SIZE_OPTIONS: readonly RankingPageSize[] = [25, 50];

/**
 * Remove prefixos de organização repetidos consecutivamente (ex.: "nvidia/nvidia/nemotron-..." -> "nvidia/nemotron-...").
 * O ID completo original deve ser preservado no atributo `title`.
 */
export function sanitizeDisplayModelName(modelId: string): string {
  const raw = String(modelId || "").trim();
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

export function formatProviderDisplayName(rawProvider: string): string {
  const clean = String(rawProvider || "").trim().replace(/^nexusmind_/i, "");
  if (!clean) return "Provedor";
  const brand = resolveBrandFromModelOrPlatform({ platform: clean, groupId: rawProvider });
  if (brand !== "unknown" && BRAND_DISPLAY_NAMES[brand]) {
    return BRAND_DISPLAY_NAMES[brand];
  }
  return clean.charAt(0).toUpperCase() + clean.slice(1);
}

export function loadCachedControlPlane(): { data: any; cachedAt: string } | null {
  try {
    const raw = (globalThis as any)?.localStorage?.getItem?.(CONTROL_PLANE_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && parsed.data && Array.isArray(parsed.data.models)) {
      return {
        data: parsed.data,
        cachedAt: typeof parsed.cachedAt === "string" ? parsed.cachedAt : new Date().toISOString(),
      };
    }
  } catch {}
  return null;
}

export function saveCachedControlPlane(data: any, cachedAt?: string): void {
  if (!data || !Array.isArray(data.models)) return;
  try {
    (globalThis as any)?.localStorage?.setItem?.(
      CONTROL_PLANE_CACHE_KEY,
      JSON.stringify({
        data,
        cachedAt: cachedAt || data.updatedAt || new Date().toISOString(),
      })
    );
  } catch {}
}

export function loadCachedUsageSummary(): {
  sampleSize: number;
  byModel: Record<string, GatewayUsageMetrics>;
  cachedAt: string;
} | null {
  try {
    const raw = (globalThis as any)?.localStorage?.getItem?.(USAGE_SUMMARY_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed.byModel === "object") {
      return {
        sampleSize: Number(parsed.sampleSize || 0),
        byModel: parsed.byModel,
        cachedAt: typeof parsed.cachedAt === "string" ? parsed.cachedAt : new Date().toISOString(),
      };
    }
  } catch {}
  return null;
}

export function saveCachedUsageSummary(
  sampleSize: number,
  byModel: Record<string, GatewayUsageMetrics>,
  cachedAt?: string
): void {
  try {
    (globalThis as any)?.localStorage?.setItem?.(
      USAGE_SUMMARY_CACHE_KEY,
      JSON.stringify({
        sampleSize,
        byModel,
        cachedAt: cachedAt || new Date().toISOString(),
      })
    );
  } catch {}
}

function safeCount(val: unknown): number | null {
  if (typeof val === "number" && Number.isFinite(val)) return Math.max(0, Math.round(val));
  return null;
}

export function formatControlPlaneSummaryBreakdown(summary: Record<string, unknown> | null | undefined): string {
  if (!summary || typeof summary !== "object") return "0 auto, 0 VIP, 0 bloq.";
  const autoCount = safeCount(summary.autoEligibleCount);
  const vipCount = safeCount(summary.vipCount);
  const blockedCount = safeCount(summary.blockedCount);
  const parts: string[] = [];
  if (autoCount !== null) parts.push(`${autoCount} auto`);
  if (vipCount !== null) parts.push(`${vipCount} VIP`);
  if (blockedCount !== null) parts.push(`${blockedCount} bloq.`);
  if (parts.length === 0) return "Sem classificação ainda";
  return parts.join(", ");
}

function fmtMs(ms: number | null | undefined): string {
  if (ms === null || ms === undefined || !Number.isFinite(ms)) return "—";
  if (ms >= 1000) {
    return `${(ms / 1000).toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 })} s`;
  }
  return `${Math.round(ms)} ms`;
}

function fmtScorePtBr(score: number | null | undefined): string {
  if (score === null || score === undefined || !Number.isFinite(score) || score < 0) return "—";
  return score.toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
}

function fmtUsdPtBr(val: number, decimals: number): string {
  return `US$ ${val.toLocaleString("pt-BR", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })}`;
}

function fmtCost(usd: number, opts?: { isFree?: boolean; estimatedProbeUsd?: number | null }): string {
  if (opts?.isFree) return "Grátis";
  if (Number.isFinite(usd) && usd > 0) {
    if (usd < 0.001) return `${fmtUsdPtBr(usd * 1000, 2)}/1k`;
    return fmtUsdPtBr(usd, 4);
  }
  if (typeof opts?.estimatedProbeUsd === "number" && opts.estimatedProbeUsd > 0) {
    return `~${fmtUsdPtBr(opts.estimatedProbeUsd, 4)}`;
  }
  return "—";
}

function resolveRowLatencyMs(row: RankedGatewayModel): number | null {
  return row.avgFirstTokenMs ?? row.avgDurationMs ?? row.pingLatencyMs ?? null;
}

export function sortRankedModels(
  rows: RankedGatewayModel[],
  sortKey: RankingSortKey,
  sortDir: RankingSortDir
): RankedGatewayModel[] {
  const factor = sortDir === "asc" ? 1 : -1;
  return [...rows].sort((a, b) => {
    let diff = 0;
    switch (sortKey) {
      case "model":
        diff = sanitizeDisplayModelName(a.model).localeCompare(sanitizeDisplayModelName(b.model), "pt-BR");
        break;
      case "score":
        diff = (a.score ?? -1) - (b.score ?? -1);
        break;
      case "latency": {
        const la = resolveRowLatencyMs(a);
        const lb = resolveRowLatencyMs(b);
        if (la === null && lb === null) diff = 0;
        else if (la === null) return 1;
        else if (lb === null) return -1;
        else diff = la - lb;
        break;
      }
      case "calls":
        diff = (a.calls ?? 0) - (b.calls ?? 0);
        break;
      case "cost": {
        const ca = a.isFree ? 0 : a.avgCostUsd ?? Number.POSITIVE_INFINITY;
        const cb = b.isFree ? 0 : b.avgCostUsd ?? Number.POSITIVE_INFINITY;
        diff = ca - cb;
        break;
      }
      case "rank":
      default:
        diff = (a.rank ?? 0) - (b.rank ?? 0);
        break;
    }
    if (diff !== 0) return diff * factor;
    return (a.rank ?? 0) - (b.rank ?? 0);
  });
}

export function paginateRankedModels<T>(
  rows: T[],
  page: number,
  pageSize: RankingPageSize
): {
  items: T[];
  page: number;
  totalPages: number;
  startIdx: number;
  endIdx: number;
  total: number;
} {
  const total = rows.length;
  const safeSize = pageSize === 50 ? 50 : 25;
  const totalPages = Math.max(1, Math.ceil(total / safeSize));
  const safePage = Math.max(1, Math.min(totalPages, Math.trunc(page) || 1));
  const start = (safePage - 1) * safeSize;
  const items = rows.slice(start, start + safeSize);
  return {
    items,
    page: safePage,
    totalPages,
    startIdx: total === 0 ? 0 : start + 1,
    endIdx: start + items.length,
    total,
  };
}

export const ROUTING_RANKING_CSS = `
${ICON_ACTION_CSS}

[data-routing-ranking="true"] {
  display: flex;
  flex-direction: column;
  gap: 14px;
  min-width: 0;
  max-width: 100%;
  font-family: inherit;
  font-size: 13px;
  line-height: 1.4;
  color: var(--nm-fg);
}

[data-routing-ranking="true"] .nm-btn,
[data-routing-ranking="true"] .nm-select,
[data-routing-ranking="true"] .nm-input {
  font-family: inherit;
  font-size: 12px;
  line-height: 1.2;
  height: 30px;
}

[data-routing-ranking="true"] .nm-seg-btn {
  font-family: inherit;
  font-size: 12px;
  line-height: 1.2;
  height: 28px;
}

[data-routing-ranking="true"] * {
  box-sizing: border-box;
}

/* ── Faixa de KPIs unificada (espelha OverviewTab .ov-today) ─────────────── */
.rt-kpi-wrap {
  background: var(--nm-card);
  border: 1px solid var(--nm-border);
  border-radius: 16px;
  overflow: hidden;
  min-width: 0;
}

.rt-kpi-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
  padding: 11px 16px 9px;
  border-bottom: 1px solid var(--nm-border);
}

.rt-section-title {
  margin: 0;
  font-size: 14px;
  font-weight: 600;
  color: var(--nm-fg);
  letter-spacing: -0.01em;
}

.rt-section-sub {
  font-size: 11.5px;
  color: var(--nm-muted);
}

.rt-meta-age {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 11.5px;
  color: var(--nm-muted);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.rt-dot {
  width: 7px;
  height: 7px;
  border-radius: 999px;
  flex-shrink: 0;
  display: inline-block;
  background: var(--nm-muted);
}
.rt-dot[data-tone="ok"] { background: var(--nm-ok); }
.rt-dot[data-tone="warn"] { background: var(--nm-warn); }
.rt-dot[data-tone="danger"] { background: var(--nm-danger); }

.rt-kpi-strip {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
}

.rt-kpi-cell {
  padding: 13px 16px;
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
  border-right: 1px solid var(--nm-border);
}

.rt-kpi-cell:last-child {
  border-right: none;
}

.rt-kpi-label {
  font-size: 12px;
  color: var(--nm-muted);
  font-weight: 500;
}

.rt-kpi-val {
  font-size: 19px;
  font-weight: 700;
  letter-spacing: -0.02em;
  line-height: 1.2;
  color: var(--nm-fg);
  font-variant-numeric: tabular-nums;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.rt-kpi-val[data-tone="ok"] { color: var(--nm-ok); }
.rt-kpi-val[data-tone="warn"] { color: var(--nm-warn); }

.rt-kpi-sub {
  font-size: 11.5px;
  color: var(--nm-muted);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}

/* ── Gráficos modernos (espelha OverviewTab .ov-grid2 e .ov-card) ────────── */
.rt-charts-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
  min-width: 0;
}

.rt-chart-card {
  position: relative;
  background: var(--nm-card);
  border: 1px solid var(--nm-border);
  border-radius: 16px;
  padding: 16px 18px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-width: 0;
}

.rt-chart-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
}

.rt-chart-tooltip {
  position: absolute;
  top: 12px;
  right: 14px;
  background: var(--nm-inset);
  border: 1px solid var(--nm-border-strong);
  border-radius: 10px;
  padding: 7px 10px;
  font-size: 11.5px;
  color: var(--nm-fg);
  pointer-events: none;
  display: flex;
  flex-direction: column;
  gap: 2px;
  z-index: 3;
  max-width: 240px;
  font-variant-numeric: tabular-nums;
  box-shadow: 0 4px 14px color-mix(in srgb, currentColor 12%, transparent);
}

.rt-chart-tooltip-title {
  font-weight: 600;
  color: var(--nm-fg);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.rt-chart-tooltip-sub {
  font-size: 11px;
  color: var(--nm-fg-secondary);
}

/* Gráfico 1: Melhores modelos */
.rt-bar-list {
  display: flex;
  flex-direction: column;
  gap: 9px;
  min-width: 0;
}

.rt-model-bar-row {
  display: grid;
  grid-template-columns: minmax(0, 1.35fr) minmax(80px, 1.45fr) 44px 56px;
  align-items: center;
  gap: 8px;
  padding: 4px 6px;
  margin: 0 -6px;
  border-radius: 8px;
  cursor: default;
  transition: background 0.12s ease;
  min-width: 0;
}

.rt-model-bar-row:hover,
.rt-model-bar-row[data-hovered="true"] {
  background: var(--nm-surface);
}

.rt-model-bar-id {
  display: flex;
  align-items: center;
  gap: 7px;
  min-width: 0;
}

.rt-model-bar-name {
  font-size: 12.5px;
  font-weight: 500;
  color: var(--nm-fg);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  min-width: 0;
}

.rt-track-wrap {
  position: relative;
  height: 9px;
  border-radius: 999px;
  background: var(--nm-inset);
  overflow: hidden;
  min-width: 0;
}

.rt-track-approved-zone {
  position: absolute;
  top: 0;
  bottom: 0;
  left: 80%;
  right: 0;
  background: color-mix(in srgb, var(--nm-ok) 12%, transparent);
  pointer-events: none;
}

.rt-track-threshold {
  position: absolute;
  top: 0;
  bottom: 0;
  left: 80%;
  width: 1.5px;
  background: var(--nm-fg-secondary);
  opacity: 0.65;
  pointer-events: none;
  z-index: 2;
}

.rt-track-fill {
  position: relative;
  height: 100%;
  border-radius: 999px;
  background: var(--nm-ok);
  transition: width 0.2s ease;
  z-index: 1;
}

.rt-track-fill[data-tone="accent"] { background: var(--nm-primary); }
.rt-track-fill[data-tone="warn"] { background: var(--nm-warn); }
.rt-track-fill[data-tone="danger"] { background: var(--nm-danger); }

.rt-bar-score {
  font-size: 12px;
  font-weight: 600;
  text-align: right;
  color: var(--nm-fg);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.rt-bar-lat {
  font-size: 11.5px;
  text-align: right;
  color: var(--nm-muted);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.rt-threshold-legend {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
  padding-top: 8px;
  border-top: 1px solid var(--nm-border);
  font-size: 11px;
  color: var(--nm-muted);
}

/* Gráfico 2: Saúde por provedor */
.rt-prov-row {
  display: flex;
  flex-direction: column;
  gap: 5px;
  padding: 5px 6px;
  margin: 0 -6px;
  border-radius: 8px;
  transition: background 0.12s ease;
  min-width: 0;
}

.rt-prov-row:hover,
.rt-prov-row[data-hovered="true"] {
  background: var(--nm-surface);
}

.rt-prov-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  min-width: 0;
}

.rt-prov-left {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  min-width: 0;
}

.rt-prov-name {
  font-size: 12.5px;
  font-weight: 600;
  color: var(--nm-fg);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.rt-prov-metrics {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  font-size: 11.5px;
  color: var(--nm-muted);
  font-variant-numeric: tabular-nums;
  flex-shrink: 0;
  white-space: nowrap;
}

.rt-prov-approved {
  color: var(--nm-fg);
  font-weight: 600;
}

/* ── FilterBar local (contrato T171) ─────────────────────────────────────── */
.rt-filter-bar {
  background: var(--nm-card);
  border: 1px solid var(--nm-border);
  border-radius: 16px;
  padding: 12px 14px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  min-width: 0;
}

.rt-filter-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
  min-width: 0;
}

.rt-provider-chips {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
  min-width: 0;
}

.rt-chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 30px;
  padding: 0 10px;
  border-radius: 999px;
  border: 1px solid var(--nm-border);
  background: var(--nm-inset);
  color: var(--nm-fg-secondary);
  font-family: inherit;
  font-size: 12px;
  line-height: 1.2;
  font-weight: 500;
  cursor: pointer;
  white-space: nowrap;
  transition: background 0.12s ease, border-color 0.12s ease, color 0.12s ease;
}

.rt-chip:hover {
  border-color: var(--nm-border-strong);
  color: var(--nm-fg);
}

.rt-chip[data-active="true"] {
  background: var(--nm-primary-soft);
  border-color: var(--nm-primary-border);
  color: var(--nm-primary-text);
  font-weight: 600;
}

.rt-chip-count {
  font-size: 11px;
  opacity: 0.78;
  font-variant-numeric: tabular-nums;
}

.rt-filter-controls {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
  gap: 8px;
  padding-top: 8px;
  border-top: 1px solid var(--nm-border);
  align-items: center;
  min-width: 0;
}

.rt-field {
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
}

.rt-field-label {
  font-size: 12px;
  color: var(--nm-muted);
  font-weight: 500;
}

.rt-field select,
.rt-field input {
  width: 100%;
  min-width: 0;
}

.rt-toggles {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  min-width: 0;
}

.rt-toggle-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 30px;
  font-family: inherit;
  font-size: 12px;
  line-height: 1.2;
  padding: 0 10px;
  border-radius: 8px;
  cursor: pointer;
  border: 1px solid var(--nm-border);
  background: var(--nm-inset);
  color: var(--nm-fg-secondary);
  white-space: nowrap;
}

.rt-toggle-pill[data-active="true"] {
  border-color: var(--nm-primary-border);
  background: var(--nm-primary-soft);
  color: var(--nm-primary-text);
  font-weight: 600;
}

/* ── Faixa do Modelo #1 eleito ───────────────────────────────────────────── */
.rt-winner-bar {
  background: var(--nm-card);
  border: 1px solid var(--nm-border);
  border-radius: 16px;
  padding: 11px 14px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 10px;
  min-width: 0;
}

.rt-winner-bar[data-has-winner="true"] {
  border-color: var(--nm-primary-border);
}

.rt-winner-left {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  min-width: 0;
  flex: 1 1 240px;
}

.rt-winner-name {
  font-size: 13px;
  font-weight: 600;
  color: var(--nm-fg);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  max-width: 100%;
}

.rt-winner-apply {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  min-width: 0;
}

.rt-winner-agent-wrap {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
}

.rt-winner-agent-label {
  font-size: 11.5px;
  color: var(--nm-muted);
  white-space: nowrap;
}

.rt-winner-agent-brand {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 18px;
  height: 18px;
  flex-shrink: 0;
}

.rt-winner-apply select {
  max-width: 200px;
  min-width: 0;
}

/* ── Tabela sem rolagem horizontal (table-layout: fixed + cards < 720px) ─── */
.rt-table-card {
  background: var(--nm-card);
  border: 1px solid var(--nm-border);
  border-radius: 16px;
  overflow: hidden;
  min-width: 0;
}

.rt-table {
  width: 100%;
  table-layout: fixed;
  border-collapse: collapse;
  font-size: 12.5px;
  font-variant-numeric: tabular-nums;
}

.rt-table col.rt-col-rank { width: 32px; }
.rt-table col.rt-col-model { width: auto; }
.rt-table col.rt-col-score { width: 56px; }
.rt-table col.rt-col-lat { width: 96px; }
.rt-table col.rt-col-calls { width: 78px; }
.rt-table col.rt-col-cost { width: 102px; }
.rt-table col.rt-col-mode { width: 112px; }
.rt-table col.rt-col-actions { width: 114px; }

.rt-table td[data-col="mode"],
.rt-table td[data-col="actions"] {
  overflow: visible;
}

.rt-table thead tr {
  border-bottom: 1px solid var(--nm-border);
}

.rt-table th {
  padding: 9px 6px;
  text-align: left;
  font-size: 11.5px;
  font-weight: 500;
  color: var(--nm-muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.rt-table th:first-child { padding-left: 12px; }
.rt-table th:last-child { padding-right: 12px; text-align: right; }
.rt-table th[data-align="right"] { text-align: right; }

.rt-sort-btn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  border: none;
  background: transparent;
  padding: 0;
  color: inherit;
  font-size: inherit;
  font-weight: inherit;
  cursor: pointer;
  max-width: 100%;
}

.rt-sort-btn:hover,
.rt-sort-btn[data-active="true"] {
  color: var(--nm-fg);
  font-weight: 600;
}

.rt-table td {
  padding: 9px 6px;
  border-bottom: 1px solid var(--nm-border);
  vertical-align: middle;
  min-width: 0;
}

.rt-table td:first-child { padding-left: 12px; }
.rt-table td:last-child { padding-right: 12px; }

.rt-table tbody tr:last-child td {
  border-bottom: none;
}

.rt-table tbody tr:hover {
  background: var(--nm-surface);
}

.rt-table tbody tr[data-blocked="true"] {
  opacity: 0.65;
}

.rt-cell-num {
  text-align: right;
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
  overflow: hidden;
  text-overflow: ellipsis;
}

.rt-cell-score {
  font-weight: 600;
  color: var(--nm-fg);
}

.rt-cell-muted {
  color: var(--nm-fg-secondary);
}

.rt-model-cell {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  min-width: 0;
}

.rt-model-icon {
  margin-top: 2px;
  flex-shrink: 0;
}

.rt-model-layers {
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
  flex: 1;
}

.rt-model-top {
  display: flex;
  align-items: center;
  gap: 5px;
  min-width: 0;
}

.rt-model-name {
  font-weight: 600;
  color: var(--nm-fg);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  min-width: 0;
}

.rt-model-sub {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
  font-size: 11px;
  color: var(--nm-muted);
  min-width: 0;
}

.rt-status-inline {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  white-space: nowrap;
}

.rt-status-inline[data-tone="ok"] { color: var(--nm-ok); }
.rt-status-inline[data-tone="danger"] { color: var(--nm-danger); }
.rt-status-inline[data-tone="warn"] { color: var(--nm-warn); }

.rt-tc-badge {
  display: inline-flex;
  align-items: center;
  padding: 0 5px;
  border-radius: 999px;
  font-size: 10px;
  font-weight: 600;
  border: 1px solid var(--nm-ok-border);
  background: var(--nm-ok-soft);
  color: var(--nm-ok);
  white-space: nowrap;
}

.rt-tc-badge[data-ok="false"] {
  border-color: var(--nm-danger-border);
  background: var(--nm-danger-soft);
  color: var(--nm-danger);
}

.rt-mini-tag {
  display: inline-flex;
  align-items: center;
  padding: 0 5px;
  border-radius: 999px;
  font-size: 10px;
  font-weight: 500;
  border: 1px solid var(--nm-border);
  background: var(--nm-surface);
  color: var(--nm-fg-secondary);
  white-space: nowrap;
}

.rt-mini-tag[data-tone="accent"] {
  border-color: var(--nm-primary-border);
  background: var(--nm-primary-soft);
  color: var(--nm-primary-text);
}

.rt-test-badge {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 0 6px;
  border-radius: 999px;
  font-size: 10.5px;
  font-weight: 600;
  border: 1px solid var(--nm-border);
  background: var(--nm-surface);
  color: var(--nm-fg-secondary);
  white-space: nowrap;
}

.rt-test-badge[data-tone="ok"] {
  border-color: var(--nm-ok-border);
  background: var(--nm-ok-soft);
  color: var(--nm-ok);
}

.rt-test-badge[data-tone="danger"] {
  border-color: var(--nm-danger-border);
  background: var(--nm-danger-soft);
  color: var(--nm-danger);
}

.rt-test-badge[data-tone="info"] {
  border-color: var(--nm-primary-border);
  background: var(--nm-primary-soft);
  color: var(--nm-primary-text);
}

.rt-cell-actions {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 3px;
  flex-wrap: nowrap;
}

/* ── Paginação 25/50 ─────────────────────────────────────────────────────── */
.rt-pagination {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
  padding: 10px 14px;
  border-top: 1px solid var(--nm-border);
  font-size: 12px;
  color: var(--nm-muted);
  font-variant-numeric: tabular-nums;
}

.rt-page-controls {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

/* ── Responsivo <= 760px: gráficos e KPIs em coluna única / 2x2 ─────────── */
@media (max-width: 760px) {
  .rt-charts-grid {
    grid-template-columns: minmax(0, 1fr);
  }
  .rt-kpi-strip {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .rt-kpi-cell {
    border-right: none;
    border-bottom: 1px solid var(--nm-border);
  }
  .rt-kpi-cell:nth-child(odd) {
    border-right: 1px solid var(--nm-border);
  }
  .rt-kpi-cell:nth-last-child(-n+2) {
    border-bottom: none;
  }
}

/* ── Abaixo de 720px: tabela vira lista de cartões sem rolagem horizontal ── */
@media (max-width: 719px) {
  .rt-table,
  .rt-table thead,
  .rt-table tbody,
  .rt-table tr,
  .rt-table td {
    display: block;
    width: 100%;
  }

  .rt-table colgroup,
  .rt-table thead {
    display: none;
  }

  .rt-table tbody {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 10px;
    padding: 10px;
  }

  .rt-table tbody tr {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 8px;
    padding: 12px;
    border-radius: 12px;
    border: 1px solid var(--nm-border);
    background: var(--nm-inset);
  }

  .rt-table tbody tr.rt-empty-row {
    display: block;
    border: none;
    background: transparent;
  }

  .rt-table td {
    padding: 0;
    border-bottom: none;
  }

  .rt-table td:first-child {
    padding-left: 0;
    display: none;
  }

  .rt-table td:last-child {
    padding-right: 0;
  }

  .rt-table td[data-col="model"] {
    grid-column: 1 / -1;
    padding-bottom: 6px;
    border-bottom: 1px solid var(--nm-border);
  }

  .rt-table td[data-col="score"],
  .rt-table td[data-col="latency"],
  .rt-table td[data-col="calls"],
  .rt-table td[data-col="cost"] {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    text-align: left;
    gap: 2px;
  }

  .rt-table td[data-col="score"]::before,
  .rt-table td[data-col="latency"]::before,
  .rt-table td[data-col="calls"]::before,
  .rt-table td[data-col="cost"]::before {
    content: attr(data-label);
    font-size: 10.5px;
    font-weight: 500;
    color: var(--nm-muted);
  }

  .rt-table td[data-col="mode"],
  .rt-table td[data-col="actions"] {
    padding-top: 6px;
    border-top: 1px solid var(--nm-border);
    display: flex;
    align-items: center;
  }

  .rt-table td[data-col="actions"] {
    justify-content: flex-end;
  }

  .rt-model-bar-row {
    grid-template-columns: minmax(0, 1fr) 42px 52px;
  }

  .rt-model-bar-row .rt-track-wrap {
    grid-column: 1 / -1;
    order: 4;
  }
}
`;

function renderAgeText(
  React: any,
  hostUI: HostUIRegistry | null,
  fetchedAt: string | null | undefined,
  nowMs: number
) {
  const h = React.createElement;
  const ts = toEpochMs(fetchedAt);
  const HostRel = hostUI?.RelativeTime;
  if (typeof HostRel === "function" && ts !== null) {
    return h(HostRel, { timestamp: ts });
  }
  return formatRelativeAge(fetchedAt, nowMs);
}

export function createModelRankingTabComponent(
  ctx: Context,
  groups: Record<string, CanonicalGroupDef>
) {
  const React = ctx.react;
  const h = React.createElement;
  const defaultHostUI = resolveHostUI(ctx);

  return function ModelRankingTab({
    models,
    disabledModels,
    modelTests,
    onTestSingleModel,
    onNotify,
    vipPolicy,
    onSetModelAccessMode,
    onQuickProtectVips,
    qualityBench,
    onUpdateQualityBench,
    quarantines,
    initialControlPlane,
    catalogSnapshot,
    hostUI: propHostUI,
    nowMs: propNowMs,
  }: {
    models: any[];
    disabledModels: string[];
    modelTests: Record<string, LiveProbeState>;
    onTestSingleModel: (mid: string) => Promise<void>;
    onNotify: (msg: { type: "success" | "error" | "info"; text: string }) => void;
    vipPolicy?: VipPolicyConfig;
    onSetModelAccessMode?: (modelId: string, mode: ModelAccessMode) => void;
    onQuickProtectVips?: () => void;
    qualityBench?: Record<string, QualityProbeResult>;
    onUpdateQualityBench?: (next: Record<string, QualityProbeResult>) => void;
    quarantines?: Record<string, QuarantineEntry>;
    initialControlPlane?: any;
    catalogSnapshot?: ModelCatalogSnapshot | null;
    hostUI?: HostUIRegistry | null;
    nowMs?: number;
  }) {
    const hostUI = propHostUI !== undefined ? propHostUI : defaultHostUI;
    const hostIcons = React.useMemo(() => detectHostBrandIcons(ctx), []);
    const nowMs = propNowMs ?? Date.now();

    // Cache-first síncrono: renderiza topo + gráficos no primeiro frame sem bloquear
    const initialCpCache = React.useMemo(() => {
      if (initialControlPlane) {
        return {
          data: initialControlPlane,
          status: "live" as const,
          fetchedAt:
            typeof initialControlPlane.updatedAt === "string"
              ? initialControlPlane.updatedAt
              : new Date(nowMs).toISOString(),
        };
      }
      const cached = loadCachedControlPlane();
      if (cached) {
        return {
          data: cached.data,
          status: "stale" as const,
          fetchedAt: cached.cachedAt,
        };
      }
      return {
        data: null,
        status: "loading" as const,
        fetchedAt: null as string | null,
      };
    }, [initialControlPlane]);

    const initialUsageCache = React.useMemo(() => loadCachedUsageSummary(), []);

    const [selectedTier, setSelectedTier] = React.useState<RankingTier>("geral");
    const [selectedProvider, setSelectedProvider] = React.useState<string>("all");
    const [policy, setPolicy] = React.useState<RoutingPolicy>(() => loadSavedRoutingPolicy());
    const [usageByModel, setUsageByModel] = React.useState<Record<string, GatewayUsageMetrics>>(
      () => initialUsageCache?.byModel || {}
    );
    const [usageSampleSize, setUsageSampleSize] = React.useState<number>(
      () => initialUsageCache?.sampleSize || 0
    );
    const [probingTop, setProbingTop] = React.useState<boolean>(false);
    const [runningEval, setRunningEval] = React.useState<boolean>(false);
    const [evalProgress, setEvalProgress] = React.useState<string | null>(null);
    const [selectedAgentKey, setSelectedAgentKey] = React.useState<string>("");
    const [applyingModel, setApplyingModel] = React.useState<string | null>(null);
    const [onlyAutoEligible, setOnlyAutoEligible] = React.useState<boolean>(false);
    const [searchFilter, setSearchFilter] = React.useState<string>("");
    const [sortKey, setSortKey] = React.useState<RankingSortKey>("rank");
    const [sortDir, setSortDir] = React.useState<RankingSortDir>("asc");
    const [pageSize, setPageSize] = React.useState<RankingPageSize>(25);
    const [currentPage, setCurrentPage] = React.useState<number>(1);
    const [hoveredModel, setHoveredModel] = React.useState<any | null>(null);
    const [hoveredProvider, setHoveredProvider] = React.useState<any | null>(null);

    const [controlPlane, setControlPlane] = React.useState<any>(() => initialCpCache.data);
    const [cpStatus, setCpStatus] = React.useState<"live" | "stale" | "loading">(
      () => initialCpCache.status
    );
    const [cpFetchedAt, setCpFetchedAt] = React.useState<string | null>(() => initialCpCache.fetchedAt);

    const refreshControlPlane = React.useCallback(async () => {
      const host = (ctx as any)?.host;
      if (typeof host?.readFile !== "function") return;
      for (const p of [
        "~/.buzz/.scratch/model-control-plane.json",
        "/Users/heltonfraga/.buzz/.scratch/model-control-plane.json",
      ]) {
        try {
          const raw = await host.readFile(p);
          if (!raw) continue;
          const txt =
            typeof raw === "string"
              ? raw
              : new TextDecoder("utf-8").decode(raw instanceof Uint8Array ? raw : new Uint8Array(raw));
          const parsed = JSON.parse(txt);
          if (parsed && Array.isArray(parsed.models)) {
            const ts = typeof parsed.updatedAt === "string" ? parsed.updatedAt : new Date().toISOString();
            setControlPlane(parsed);
            setCpStatus("live");
            setCpFetchedAt(ts);
            saveCachedControlPlane(parsed, ts);
            return;
          }
        } catch {}
      }
    }, []);

    React.useEffect(() => {
      if (!initialControlPlane) {
        void refreshControlPlane();
      }
    }, [refreshControlPlane, initialControlPlane]);

    const updatePolicy = (updater: (prev: RoutingPolicy) => RoutingPolicy) => {
      setPolicy((prev: RoutingPolicy) => {
        const next = updater(prev);
        saveRoutingPolicy(next);
        return next;
      });
    };

    const agentsList = React.useMemo(() => {
      try {
        const snap = (ctx as any)?.agents?.snapshot?.() || {};
        const pool: any[] = [];
        const seen = new Set<string>();
        for (const list of [snap.running, snap.agents]) {
          if (!Array.isArray(list)) continue;
          for (const a of list) {
            if (!a?.key || seen.has(a.key)) continue;
            seen.add(a.key);
            pool.push(a);
          }
        }
        return pool.sort((a, b) => String(a.name || a.key).localeCompare(String(b.name || b.key)));
      } catch {
        return [];
      }
    }, [models.length, applyingModel]);

    React.useEffect(() => {
      if (!selectedAgentKey && agentsList.length > 0) {
        setSelectedAgentKey(agentsList[0].key);
      }
    }, [agentsList, selectedAgentKey]);

    const refreshUsageTelemetry = React.useCallback(async () => {
      const loaded = await loadGatewayUsageByModel(ctx);
      if (loaded.sampleSize > 0 || Object.keys(loaded.byModel).length > 0) {
        setUsageByModel(loaded.byModel);
        setUsageSampleSize(loaded.sampleSize);
        saveCachedUsageSummary(loaded.sampleSize, loaded.byModel);
      }
    }, []);

    React.useEffect(() => {
      void refreshUsageTelemetry();
    }, [refreshUsageTelemetry]);

    const snapshot: ModelRankingSnapshot = React.useMemo(() => {
      return buildModelRankingSnapshot({
        catalogModels: models,
        groups,
        usageByModel,
        usageSampleSize,
        liveProbes: modelTests,
        disabledModels,
        tier: selectedTier,
        policy,
        vipPolicy,
        qualityBench,
        quarantines,
        controlPlaneModels: Array.isArray(controlPlane?.models) ? controlPlane.models : undefined,
        controlPlaneTierLadders:
          controlPlane?.tierFallbackGroups && typeof controlPlane.tierFallbackGroups === "object"
            ? controlPlane.tierFallbackGroups
            : undefined,
        catalogSnapshot,
      });
    }, [
      models,
      usageByModel,
      usageSampleSize,
      modelTests,
      disabledModels,
      selectedTier,
      policy,
      vipPolicy,
      qualityBench,
      quarantines,
      controlPlane,
      catalogSnapshot,
    ]);

    React.useEffect(() => {
      if (snapshot.models.length === 0) return;
      void persistModelRankingSnapshot(ctx, snapshot);
    }, [snapshot]);

    // Chips de provedor (derivados dos modelos ativos no snapshot)
    const providerChipOptions = React.useMemo(() => {
      const counts = new Map<string, { id: string; label: string; brand: BrandKey; count: number }>();
      let totalActive = 0;
      for (const r of snapshot.models) {
        if (r.isDisabled) continue;
        totalActive += 1;
        const gid = r.group || "nexusmind_openai";
        const cur = counts.get(gid);
        if (cur) {
          cur.count += 1;
        } else {
          const grpDef = groups[gid];
          const label = formatProviderDisplayName(grpDef?.groupName || gid);
          const brand = resolveBrandFromModelOrPlatform({
            platform: r.platform || grpDef?.platformKey,
            groupId: gid,
            groupLabel: label,
          });
          counts.set(gid, { id: gid, label, brand, count: 1 });
        }
      }
      return {
        totalActive,
        providers: Array.from(counts.values()).sort((a, b) => b.count - a.count || a.label.localeCompare(b.label)),
      };
    }, [snapshot.models, groups]);

    // T206: âncora de ordem e retenção de linhas testadas na sessão para evitar desaparecimento ao testar
    const [sessionTestedSlugs, setSessionTestedSlugs] = React.useState<Record<string, true>>({});
    const anchoredOrderRef = React.useRef<string[] | null>(null);

    React.useEffect(() => {
      anchoredOrderRef.current = null;
    }, [selectedTier, selectedProvider, sortKey, sortDir, searchFilter, onlyAutoEligible, policy.forceFree]);

    const filteredRows: RankedGatewayModel[] = React.useMemo(() => {
      const q = searchFilter.trim().toLowerCase();
      return snapshot.models.filter((r) => {
        if (r.isDisabled) return false;
        if (selectedProvider !== "all" && r.group !== selectedProvider) return false;
        if (policy.forceFree && !r.isFree) return false;
        const slug = extractNormalizedModelSlug(r.model);
        const keepTested = Boolean(sessionTestedSlugs[slug]);
        if (onlyAutoEligible && !r.eligibleForAuto && !keepTested) return false;
        if (q) {
          const clean = sanitizeDisplayModelName(r.model).toLowerCase();
          if (!r.model.toLowerCase().includes(q) && !clean.includes(q)) return false;
        }
        return true;
      });
    }, [snapshot.models, selectedProvider, policy.forceFree, onlyAutoEligible, searchFilter, sessionTestedSlugs]);

    const sortedRows = React.useMemo(() => {
      const base = sortRankedModels(filteredRows, sortKey, sortDir);
      if (sortKey === "rank" && Array.isArray(anchoredOrderRef.current) && anchoredOrderRef.current.length > 0) {
        const idxMap = new Map<string, number>();
        anchoredOrderRef.current.forEach((k, i) => idxMap.set(k, i));
        return [...base].sort((a, b) => {
          const ka = a.canonicalKey || extractNormalizedModelSlug(a.model);
          const kb = b.canonicalKey || extractNormalizedModelSlug(b.model);
          const ia = idxMap.has(ka) ? idxMap.get(ka)! : Number.MAX_SAFE_INTEGER;
          const ib = idxMap.has(kb) ? idxMap.get(kb)! : Number.MAX_SAFE_INTEGER;
          if (ia !== ib) return ia - ib;
          return (a.rank ?? 0) - (b.rank ?? 0);
        });
      }
      return base;
    }, [filteredRows, sortKey, sortDir]);

    const handleTestRow = async (row: RankedGatewayModel) => {
      if (sortKey === "rank" && !anchoredOrderRef.current) {
        anchoredOrderRef.current = sortedRows.map((r) => r.canonicalKey || extractNormalizedModelSlug(r.model));
      }
      const slug = extractNormalizedModelSlug(row.model);
      setSessionTestedSlugs((prev: Record<string, true>) => (prev[slug] ? prev : { ...prev, [slug]: true }));
      await onTestSingleModel(row.model);
    };

    const paged = React.useMemo(
      () => paginateRankedModels(sortedRows, currentPage, pageSize),
      [sortedRows, currentPage, pageSize]
    );

    React.useEffect(() => {
      if (currentPage > paged.totalPages) {
        setCurrentPage(paged.totalPages);
      }
    }, [currentPage, paged.totalPages]);

    const handleSortColumn = (key: RankingSortKey) => {
      anchoredOrderRef.current = null;
      if (sortKey === key) {
        setSortDir((prev: RankingSortDir) => (prev === "asc" ? "desc" : "asc"));
      } else {
        setSortKey(key);
        setSortDir(key === "model" || key === "latency" || key === "cost" || key === "rank" ? "asc" : "desc");
      }
      setCurrentPage(1);
    };

    const activeWinner = snapshot.bestByTier[selectedTier] || null;
    const pinnedForTier = policy.tierPins[selectedTier] || null;

    const toggleAutoAssignBlock = (modelId: string) => {
      updatePolicy((prev) => {
        const lower = modelId.toLowerCase();
        const exists = prev.autoAssignBlocked.some((m) => m.toLowerCase() === lower);
        const nextBlocked = exists
          ? prev.autoAssignBlocked.filter((m) => m.toLowerCase() !== lower)
          : [...prev.autoAssignBlocked, modelId];
        return { ...prev, autoAssignBlocked: nextBlocked };
      });
    };

    const togglePinForTier = (modelId: string) => {
      updatePolicy((prev) => {
        const nextPins = { ...prev.tierPins };
        if (nextPins[selectedTier] === modelId) {
          delete nextPins[selectedTier];
        } else {
          nextPins[selectedTier] = modelId;
        }
        return { ...prev, tierPins: nextPins };
      });
    };

    const handleProbeTopCandidates = async () => {
      const topToTest = paged.items.slice(0, 6);
      if (topToTest.length === 0) return;
      setProbingTop(true);
      onNotify({ type: "info", text: `Testando saúde HTTP 200 dos top ${topToTest.length} modelos...` });
      try {
        await Promise.all(topToTest.map((row) => onTestSingleModel(row.model)));
        await refreshUsageTelemetry();
        onNotify({ type: "success", text: `Ranking e políticas sincronizados com o OrgFy e agentes.` });
      } finally {
        setProbingTop(false);
      }
    };

    const handleRunManualEval = async () => {
      const topToEval = paged.items.slice(0, 8);
      if (topToEval.length === 0) return;
      setRunningEval(true);
      setEvalProgress(`Eval 0/${topToEval.length}`);
      onNotify({
        type: "info",
        text: `Rodando Eval de qualidade e tool-calling nos top ${topToEval.length} modelos...`,
      });
      try {
        const candidates = topToEval.map((row) => ({
          model: row.model,
          group: groups[row.group] || inferCanonicalGroupForModel(row.model, groups),
        }));
        const updated = await runBatchQualityBench(ctx, candidates, (done, total) => {
          setEvalProgress(`Eval ${done}/${total}`);
        });
        onUpdateQualityBench?.(updated);
        await syncQualityBenchToOrgfyEval(ctx, updated);
        await refreshUsageTelemetry();
        const testedSlice = topToEval.map((r) => updated[r.model]).filter(Boolean);
        const approved = testedSlice.filter((r) => r.online && r.toolCallOk).length;
        onNotify({
          type: "success",
          text: `Eval concluído: ${approved}/${testedSlice.length} aprovados em tool-calling. Ranking e OrgFy atualizados.`,
        });
      } catch (err: any) {
        onNotify({ type: "error", text: `Erro no eval manual: ${err?.message || err}` });
      } finally {
        setRunningEval(false);
        setEvalProgress(null);
      }
    };

    const handleApplyModel = async (modelId: string, groupId: string) => {
      const agentsApi = (ctx as any)?.agents;
      const target = agentsList.find((a) => a.key === selectedAgentKey);
      if (!target || typeof agentsApi?.save !== "function") {
        onNotify({ type: "error", text: "Selecione um agente para aplicar o modelo." });
        return;
      }
      setApplyingModel(modelId);
      try {
        const nextCfg = {
          ...(target.config && typeof target.config === "object" ? target.config : {}),
          model: modelId,
          provider: groupId,
        };
        await agentsApi.save(target.key, { config: nextCfg });
        onNotify({ type: "success", text: `${target.name || target.key} atualizado para ${sanitizeDisplayModelName(modelId)}.` });
      } catch (err: any) {
        onNotify({ type: "error", text: `Falha ao aplicar: ${err?.message || err}` });
      } finally {
        setApplyingModel(null);
      }
    };

    const cpSummary = controlPlane?.summary || null;
    const cpModels: any[] = Array.isArray(controlPlane?.models) ? controlPlane.models : [];
    const cpProviders: any[] = Array.isArray(controlPlane?.providerHealth) ? controlPlane.providerHealth : [];
    const hasDecisionApi = typeof (ctx as any)?.decisions?.decide === "function";
    const approvedList = cpModels.filter((m) => m.evalApproved);
    const avgApprovedLat =
      approvedList.length > 0
        ? Math.round(approvedList.reduce((acc, m) => acc + Number(m.latencyMs || 0), 0) / approvedList.length)
        : null;

    // Fallback imediato dos gráficos a partir do ranking em memória quando ainda não há controlPlane
    const topChartModels = React.useMemo(() => {
      if (cpModels.length > 0) {
        const dedupedCp: any[] = [];
        const seenSlugs = new Set<string>();
        for (const m of cpModels) {
          const slug = extractNormalizedModelSlug(String(m?.model || ""));
          if (!slug || seenSlugs.has(slug)) continue;
          seenSlugs.add(slug);
          dedupedCp.push(m);
          if (dedupedCp.length >= 8) break;
        }
        return dedupedCp.map((m) => ({
          model: String(m.model || ""),
          displayName: sanitizeDisplayModelName(String(m.model || "")),
          provider: String(m.provider || ""),
          score: Math.max(0, Math.min(100, Number(m.evalScore ?? 0))),
          latencyMs: typeof m.latencyMs === "number" ? m.latencyMs : null,
          online: m.online !== false,
          evalApproved: Boolean(m.evalApproved),
          policyState: String(m.policyState || "auto"),
          prodSuccessPct:
            typeof m.prod24h?.successRate24hPct === "number" ? m.prod24h.successRate24hPct : null,
        }));
      }
      return snapshot.models
        .filter((r) => !r.isDisabled)
        .slice(0, 8)
        .map((r) => ({
          model: r.model,
          displayName: sanitizeDisplayModelName(r.model),
          provider: r.group,
          score: Math.max(0, Math.min(100, Number(r.score ?? 0))),
          latencyMs: resolveRowLatencyMs(r),
          online: r.online !== false,
          evalApproved: r.score >= MODEL_RANKING_APPROVAL_THRESHOLD && r.toolCallOk !== false,
          policyState: r.accessMode,
          prodSuccessPct: null as number | null,
        }));
    }, [cpModels, snapshot.models]);

    const providerHealthItems = React.useMemo(() => {
      if (cpProviders.length > 0) {
        return cpProviders.map((p) => {
          const total = safeCount(p.total) ?? 0;
          const approved = safeCount(p.approved) ?? 0;
          const online = safeCount(p.online) ?? 0;
          const pct =
            total > 0
              ? Math.round((approved / total) * 100)
              : Math.max(0, Math.min(100, Number(p.healthPct ?? 0)));
          return {
            provider: String(p.provider || ""),
            displayName: formatProviderDisplayName(String(p.provider || "")),
            approved,
            total,
            online,
            healthPct: pct,
            avgLatencyMs: typeof p.avgLatencyMs === "number" ? p.avgLatencyMs : null,
          };
        });
      }
      // Fallback derivado dos modelos visíveis por grupo
      const byGroup = new Map<string, { total: number; approved: number; online: number; latSum: number; latN: number }>();
      for (const r of snapshot.models) {
        if (r.isDisabled) continue;
        const g = r.group || "nexusmind_openai";
        const st = byGroup.get(g) || { total: 0, approved: 0, online: 0, latSum: 0, latN: 0 };
        st.total += 1;
        if (r.score >= MODEL_RANKING_APPROVAL_THRESHOLD && r.toolCallOk !== false) st.approved += 1;
        if (r.online === true) st.online += 1;
        const lat = resolveRowLatencyMs(r);
        if (typeof lat === "number" && lat > 0) {
          st.latSum += lat;
          st.latN += 1;
        }
        byGroup.set(g, st);
      }
      return Array.from(byGroup.entries()).map(([provider, st]) => ({
        provider,
        displayName: formatProviderDisplayName(provider),
        approved: st.approved,
        total: st.total,
        online: st.online,
        healthPct: st.total > 0 ? Math.round((st.approved / st.total) * 100) : 0,
        avgLatencyMs: st.latN > 0 ? Math.round(st.latSum / st.latN) : null,
      }));
    }, [cpProviders, snapshot.models]);

    const ageStatusLabel =
      cpStatus === "live" ? "Ao vivo" : cpStatus === "stale" ? "Em cache" : "Atualizando";
    const ageTone = cpStatus === "live" ? "ok" : cpStatus === "stale" ? "warn" : "neutral";

    const renderSortHeader = (label: string, key: RankingSortKey, align?: "right", tooltip?: string) => {
      const active = sortKey === key;
      const ariaSort = active ? (sortDir === "asc" ? "ascending" : "descending") : "none";
      const arrow = active ? (sortDir === "asc" ? "↑" : "↓") : "";
      return h(
        "th",
        {
          key,
          "aria-sort": ariaSort,
          "data-align": align,
          "data-sort-col": key,
        },
        h(
          "button",
          {
            type: "button",
            className: "rt-sort-btn",
            "data-active": active ? "true" : "false",
            onClick: () => handleSortColumn(key),
            title: tooltip || `Ordenar por ${label}`,
          },
          h("span", null, label),
          arrow ? h("span", { "aria-hidden": "true" }, arrow) : null
        )
      );
    };

    const showCharts = topChartModels.length > 0 || providerHealthItems.length > 0;

    return h(
      "div",
      { "data-routing-ranking": "true" },
      h("style", { "data-routing-ranking-css": "true" }, ROUTING_RANKING_CSS),

      // 0. Card do topo (KPIs + idade do snapshot em cache/ao vivo — renderiza imediatamente)
      cpSummary &&
        h(
          "section",
          { className: "rt-kpi-wrap", "data-nm-sota-dashboard": "true" },
          h(
            "div",
            { className: "rt-kpi-head" },
            h(
              "div",
              { style: { display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" } },
              h("h4", { className: "rt-section-title" }, "Resumo do roteamento"),
              h("span", { className: "rt-section-sub" }, controlPlane?.evalVersion ? `Eval ${controlPlane.evalVersion}` : "Eval ativo")
            ),
            h(
              "span",
              { className: "rt-meta-age", "data-snapshot-status": cpStatus },
              h("span", { className: "rt-dot", "data-tone": ageTone, "aria-hidden": "true" }),
              h("span", null, ageStatusLabel),
              cpFetchedAt
                ? h("span", { "data-snapshot-age": "true" }, renderAgeText(React, hostUI, cpFetchedAt, nowMs))
                : null
            )
          ),
          h(
            "div",
            { className: "rt-kpi-strip" },
            [
              {
                label: "Aprovados no eval",
                val: `${safeCount(cpSummary.approvedCount) ?? 0}/${safeCount(cpSummary.totalEvaluated) ?? 0}`,
                sub: formatControlPlaneSummaryBreakdown(cpSummary),
                tone: "ok",
              },
              {
                label: "Sucesso real em 24h",
                val:
                  typeof cpSummary.prodSuccessRate24hPct === "number" &&
                  Number.isFinite(cpSummary.prodSuccessRate24hPct)
                    ? `${cpSummary.prodSuccessRate24hPct.toLocaleString("pt-BR", {
                        minimumFractionDigits: 1,
                        maximumFractionDigits: 1,
                      })}%`
                    : "—",
                sub: `${(safeCount(cpSummary.prodTurns24h) ?? 0).toLocaleString("pt-BR")} turnos, ${safeCount(cpSummary.prodErrors24h) ?? 0} erros`,
                tone: (cpSummary.prodSuccessRate24hPct ?? 100) >= 95 ? "ok" : "warn",
              },
              {
                label: "Latência média (aprovados)",
                val: fmtMs(avgApprovedLat),
                sub: "12 ferramentas, schema ≥ 80%",
                tone: "neutral",
              },
              {
                label: "Roteamento e decisão",
                val: hasDecisionApi ? "Decision API" : "Eval-First",
                sub: policy.forceFree
                  ? "Modo :free ativo"
                  : `Auto #1: ${activeWinner ? sanitizeDisplayModelName(activeWinner.model) : (controlPlane?.bestByTier?.geral ? sanitizeDisplayModelName(String(controlPlane.bestByTier.geral)) : "—")}`,
                tone: "neutral",
              },
            ].map((k) =>
              h(
                "div",
                { key: k.label, className: "rt-kpi-cell" },
                h("span", { className: "rt-kpi-label" }, k.label),
                h("span", { className: "rt-kpi-val", "data-tone": k.tone }, k.val),
                h("span", { className: "rt-kpi-sub", title: k.sub }, k.sub)
              )
            )
          )
        ),

      // 1. Gráficos modernos (espelhando OverviewTab: logos, barras limpas, limiar 80, LED e tooltip no hover)
      showCharts &&
        h(
          "div",
          { className: "rt-charts-grid", "data-routing-charts": "true" },

          // Gráfico 1: Melhores modelos
          h(
            "section",
            {
              className: "rt-chart-card",
              "data-routing-chart": "top-models",
              onMouseLeave: () => setHoveredModel(null),
            },
            h(
              "div",
              { className: "rt-chart-head" },
              h(
                "div",
                { style: { display: "flex", flexDirection: "column", gap: "2px", minWidth: 0 } },
                h("h4", { className: "rt-section-title" }, "Melhores modelos"),
                h("span", { className: "rt-section-sub" }, "Nota de avaliação e latência (limiar de aprovação em 80)")
              ),
              !cpSummary &&
                h(
                  "span",
                  { className: "rt-meta-age", "data-snapshot-status": cpStatus },
                  h("span", { className: "rt-dot", "data-tone": ageTone, "aria-hidden": "true" }),
                  h("span", null, ageStatusLabel),
                  cpFetchedAt
                    ? h("span", { "data-snapshot-age": "true" }, renderAgeText(React, hostUI, cpFetchedAt, nowMs))
                    : null
                )
            ),
            hoveredModel &&
              h(
                "div",
                { className: "rt-chart-tooltip", role: "status", "data-chart-tooltip": "top-models" },
                h("span", { className: "rt-chart-tooltip-title" }, hoveredModel.displayName),
                h(
                  "span",
                  { className: "rt-chart-tooltip-sub" },
                  `Nota ${fmtScorePtBr(hoveredModel.score)} / 100 (${hoveredModel.score >= MODEL_RANKING_APPROVAL_THRESHOLD ? "acima do limiar 80" : "abaixo do limiar 80"})`
                ),
                h(
                  "span",
                  { className: "rt-chart-tooltip-sub" },
                  `Latência ${fmtMs(hoveredModel.latencyMs)}${
                    typeof hoveredModel.prodSuccessPct === "number"
                      ? `, sucesso 24h ${Math.round(hoveredModel.prodSuccessPct)}%`
                      : ""
                  }`
                )
              ),
            h(
              "div",
              { className: "rt-bar-list", role: "list", "aria-label": "Melhores modelos por nota" },
              topChartModels.map((m) => {
                const tone = !m.online
                  ? "danger"
                  : m.policyState === "blocked"
                  ? "warn"
                  : m.policyState === "vip"
                  ? "accent"
                  : m.score >= MODEL_RANKING_APPROVAL_THRESHOLD
                  ? "ok"
                  : "warn";
                const isHovered = hoveredModel?.model === m.model;
                return h(
                  "div",
                  {
                    key: m.model,
                    className: "rt-model-bar-row",
                    role: "listitem",
                    tabIndex: 0,
                    "data-hovered": isHovered ? "true" : "false",
                    "data-chart-model-row": m.model,
                    onMouseEnter: () => setHoveredModel(m),
                    onFocus: () => setHoveredModel(m),
                    onBlur: () => setHoveredModel(null),
                  },
                  h(
                    "div",
                    { className: "rt-model-bar-id", title: m.model },
                    renderBrandIcon(React, {
                      model: m.model,
                      groupId: m.provider,
                      size: 16,
                      hostIcons,
                    }),
                    h("span", { className: "rt-model-bar-name" }, m.displayName)
                  ),
                  h(
                    "div",
                    {
                      className: "rt-track-wrap",
                      title: `Nota ${fmtScorePtBr(m.score)} (limiar de aprovação: ${MODEL_RANKING_APPROVAL_THRESHOLD})`,
                    },
                    h("div", { className: "rt-track-approved-zone", "aria-hidden": "true" }),
                    h("div", {
                      className: "rt-track-threshold",
                      "data-threshold-marker": String(MODEL_RANKING_APPROVAL_THRESHOLD),
                      "aria-hidden": "true",
                    }),
                    h("div", {
                      className: "rt-track-fill",
                      "data-tone": tone,
                      style: { width: `${Math.max(3, Math.min(100, m.score))}%` },
                    })
                  ),
                  h("span", { className: "rt-bar-score" }, fmtScorePtBr(m.score)),
                  h("span", { className: "rt-bar-lat" }, fmtMs(m.latencyMs))
                );
              })
            ),
            h(
              "div",
              { className: "rt-threshold-legend" },
              h("span", null, `Faixa de aprovação marcada em ${MODEL_RANKING_APPROVAL_THRESHOLD} pontos`),
              h("span", { className: "nm-num" }, "Escala 0–100")
            )
          ),

          // Gráfico 2: Saúde por provedor
          h(
            "section",
            {
              className: "rt-chart-card",
              "data-routing-chart": "provider-health",
              onMouseLeave: () => setHoveredProvider(null),
            },
            h(
              "div",
              { className: "rt-chart-head" },
              h(
                "div",
                { style: { display: "flex", flexDirection: "column", gap: "2px", minWidth: 0 } },
                h("h4", { className: "rt-section-title" }, "Saúde por provedor"),
                h("span", { className: "rt-section-sub" }, "Aprovados sobre total e estado online")
              ),
              h("span", { className: "rt-section-sub nm-num" }, `${providerHealthItems.length} provedores`)
            ),
            hoveredProvider &&
              h(
                "div",
                { className: "rt-chart-tooltip", role: "status", "data-chart-tooltip": "provider-health" },
                h("span", { className: "rt-chart-tooltip-title" }, hoveredProvider.displayName),
                h(
                  "span",
                  { className: "rt-chart-tooltip-sub" },
                  `${hoveredProvider.approved}/${hoveredProvider.total} aprovados (${hoveredProvider.healthPct}%), ${hoveredProvider.online} online`
                ),
                h(
                  "span",
                  { className: "rt-chart-tooltip-sub" },
                  `Latência média ${fmtMs(hoveredProvider.avgLatencyMs)}`
                )
              ),
            h(
              "div",
              { className: "rt-bar-list", role: "list", "aria-label": "Saúde por provedor" },
              providerHealthItems.map((p) => {
                const pct = Math.max(0, Math.min(100, p.healthPct));
                const ledTone = p.online > 0 && pct >= 70 ? "ok" : p.online > 0 || pct >= 40 ? "warn" : "danger";
                const barTone = pct >= 70 ? "ok" : pct >= 40 ? "warn" : "danger";
                const isHovered = hoveredProvider?.provider === p.provider;
                return h(
                  "div",
                  {
                    key: p.provider,
                    className: "rt-prov-row",
                    role: "listitem",
                    tabIndex: 0,
                    "data-hovered": isHovered ? "true" : "false",
                    "data-chart-provider-row": p.provider,
                    onMouseEnter: () => setHoveredProvider(p),
                    onFocus: () => setHoveredProvider(p),
                    onBlur: () => setHoveredProvider(null),
                  },
                  h(
                    "div",
                    { className: "rt-prov-head" },
                    h(
                      "span",
                      { className: "rt-prov-left" },
                      renderBrandIcon(React, {
                        platform: p.provider,
                        groupId: p.provider,
                        groupLabel: p.displayName,
                        size: 16,
                        hostIcons,
                      }),
                      h("span", { className: "rt-prov-name" }, p.displayName),
                      h("span", {
                        className: "nm-led",
                        "data-tone": ledTone,
                        "data-provider-led": p.provider,
                        title: `${p.online} online`,
                        "aria-label": `${p.online} online`,
                      })
                    ),
                    h(
                      "span",
                      { className: "rt-prov-metrics" },
                      h("span", { className: "rt-prov-approved" }, `${p.approved}/${p.total} aprov.`),
                      h("span", null, fmtMs(p.avgLatencyMs))
                    )
                  ),
                  h(
                    "div",
                    { className: "rt-track-wrap", title: `${p.approved} de ${p.total} aprovados (${pct}%)` },
                    h("div", {
                      className: "rt-track-fill",
                      "data-tone": barTone,
                      style: { width: `${Math.max(pct > 0 ? 4 : 0, pct)}%` },
                    })
                  )
                );
              })
            ),
            h(
              "div",
              { className: "rt-threshold-legend" },
              h("span", null, "Corte: tool-calling ≥ 80%, schema ≥ 80% e nota ≥ 80"),
              h("span", { className: "nm-mono" }, controlPlane?.evalVersion || "sota-v2")
            )
          )
        ),

      // 2. FilterBar local
      // TODO(T171): substituir esta barra local pelo componente compartilhado src/ui/FilterBar.tsx
      // quando a entrega T171 entrar na base, mantendo o mesmo contrato de filtros.
      h(
        "section",
        { className: "rt-filter-bar", "data-routing-filter-bar": "true" },
        // Linha 1: Chips de provedor com logo + ações rápidas
        h(
          "div",
          { className: "rt-filter-row" },
          h(
            "div",
            { className: "rt-provider-chips", role: "group", "aria-label": "Filtrar por provedor" },
            h(
              "button",
              {
                type: "button",
                className: "rt-chip",
                "data-provider-chip": "all",
                "data-active": selectedProvider === "all" ? "true" : "false",
                onClick: () => {
                  setSelectedProvider("all");
                  setCurrentPage(1);
                },
              },
              h("span", null, "Todos"),
              h("span", { className: "rt-chip-count" }, String(providerChipOptions.totalActive))
            ),
            providerChipOptions.providers.map((prov) =>
              h(
                "button",
                {
                  key: prov.id,
                  type: "button",
                  className: "rt-chip",
                  "data-provider-chip": prov.id,
                  "data-active": selectedProvider === prov.id ? "true" : "false",
                  onClick: () => {
                    setSelectedProvider(prov.id);
                    setCurrentPage(1);
                  },
                },
                renderBrandIcon(React, {
                  brand: prov.brand,
                  groupId: prov.id,
                  groupLabel: prov.label,
                  size: 14,
                  hostIcons,
                }),
                h("span", null, prov.label),
                h("span", { className: "rt-chip-count" }, String(prov.count))
              )
            )
          ),
          h(
            "div",
            { style: { display: "flex", alignItems: "center", gap: "6px", flexWrap: "wrap" } },
            onQuickProtectVips &&
              h(
                "button",
                {
                  type: "button",
                  className: "nm-btn",
                  "data-variant": "soft",
                  onClick: onQuickProtectVips,
                },
                "Proteger VIPs"
              ),
            h(
              "button",
              {
                type: "button",
                className: "nm-btn",
                "data-variant": "soft",
                "data-run-manual-eval": "true",
                onClick: handleRunManualEval,
                disabled: runningEval || probingTop || paged.items.length === 0,
                title: "Testa tool-calling, integridade e latência dos top 8 modelos e atualiza o Ranking e o OrgFy",
              },
              runningEval ? evalProgress || "Rodando eval..." : "Rodar eval (top 8)"
            ),
            h(
              "button",
              {
                type: "button",
                className: "nm-btn",
                "data-variant": "primary",
                onClick: handleProbeTopCandidates,
                disabled: probingTop || runningEval,
              },
              probingTop ? "Testando..." : "Testar top 6"
            )
          )
        ),

        // Linha 2: Tier, Critério, Teto de custo, Busca e toggles
        h(
          "div",
          { className: "rt-filter-controls" },
          h(
            "label",
            { className: "rt-field" },
            h("span", { className: "rt-field-label" }, "Tier"),
            h(
              "select",
              {
                className: "nm-select",
                "data-filter-tier": "true",
                value: selectedTier,
                onChange: (e: any) => {
                  setSelectedTier(e.target.value as RankingTier);
                  setCurrentPage(1);
                },
              },
              TIER_OPTIONS.map((t) => h("option", { key: t.id, value: t.id }, t.label))
            )
          ),
          h(
            "label",
            { className: "rt-field" },
            h("span", { className: "rt-field-label" }, "Critério"),
            h(
              "select",
              {
                className: "nm-select",
                "data-filter-strategy": "true",
                value: policy.strategy,
                onChange: (e: any) => {
                  updatePolicy((p) => ({ ...p, strategy: e.target.value as RoutingStrategy }));
                  setCurrentPage(1);
                },
              },
              STRATEGY_OPTIONS.map((s) => h("option", { key: s.id, value: s.id }, s.label))
            )
          ),
          h(
            "label",
            { className: "rt-field" },
            h("span", { className: "rt-field-label" }, "Teto custo/req"),
            h(
              "select",
              {
                className: "nm-select",
                "data-filter-cost-cap": "true",
                value: policy.maxCostPerReqUsd === null ? "" : String(policy.maxCostPerReqUsd),
                onChange: (e: any) => {
                  const v = e.target.value ? Number(e.target.value) : null;
                  updatePolicy((p) => ({ ...p, maxCostPerReqUsd: v }));
                  setCurrentPage(1);
                },
              },
              h("option", { value: "" }, "Sem teto"),
              h("option", { value: "0.005" }, "≤ US$ 0,005"),
              h("option", { value: "0.02" }, "≤ US$ 0,020"),
              h("option", { value: "0.05" }, "≤ US$ 0,050")
            )
          ),
          h(
            "label",
            { className: "rt-field" },
            h("span", { className: "rt-field-label" }, "Buscar"),
            h("input", {
              type: "text",
              className: "nm-input",
              "data-filter-search": "true",
              placeholder: "Filtrar modelo...",
              value: searchFilter,
              onChange: (e: any) => {
                setSearchFilter(e.target.value);
                setCurrentPage(1);
              },
            })
          )
        ),

        // Linha 3: Toggles compactos
        h(
          "div",
          { className: "rt-toggles" },
          h(
            "label",
            {
              className: "rt-toggle-pill",
              "data-active": onlyAutoEligible ? "true" : "false",
            },
            h("input", {
              type: "checkbox",
              className: "nm-check",
              "data-filter-only-eligible": "true",
              checked: onlyAutoEligible,
              onChange: (e: any) => {
                setOnlyAutoEligible(Boolean(e.target.checked));
                setCurrentPage(1);
              },
            }),
            "Só elegíveis"
          ),
          h(
            "label",
            {
              className: "rt-toggle-pill",
              "data-active": policy.forceFree ? "true" : "false",
            },
            h("input", {
              type: "checkbox",
              className: "nm-check",
              "data-filter-force-free": "true",
              checked: policy.forceFree,
              onChange: (e: any) => {
                updatePolicy((p) => ({ ...p, forceFree: Boolean(e.target.checked) }));
                setCurrentPage(1);
              },
            }),
            "Forçar modelos :free"
          )
        )
      ),

      // 3. Faixa única do Modelo #1 eleito + aplicação direta em agente
      h(
        "div",
        {
          className: "rt-winner-bar",
          "data-has-winner": activeWinner ? "true" : "false",
          "data-routing-winner": "true",
        },
        h(
          "div",
          { className: "rt-winner-left" },
          h(
            "span",
            { className: "nm-pill", "data-tone": "accent" },
            activeWinner?.pinned ? "Fixado" : "Auto #1"
          ),
          activeWinner &&
            renderBrandIcon(React, {
              model: activeWinner.model,
              platform: activeWinner.platform,
              groupId: activeWinner.group,
              size: 16,
              hostIcons,
            }),
          h(
            "span",
            {
              className: "rt-winner-name",
              title: activeWinner ? activeWinner.model : undefined,
            },
            activeWinner ? sanitizeDisplayModelName(activeWinner.model) : "Nenhum elegível"
          ),
          activeWinner &&
            h(
              "span",
              { className: "nm-num", style: { fontSize: "11.5px", color: "var(--nm-muted)" } },
              `nota ${fmtScorePtBr(activeWinner.score)}, ${activeWinner.calls.toLocaleString("pt-BR")} reqs, ${fmtCost(activeWinner.avgCostUsd)}`
            )
        ),
        agentsList.length > 0 &&
          (() => {
            const selectedAgent = agentsList.find((a) => a.key === selectedAgentKey) || agentsList[0];
            const selectedAgentModel = String(selectedAgent?.config?.model || "").trim();
            const selectedAgentProvider = String(selectedAgent?.config?.provider || "").trim();
            return h(
              "div",
              { className: "rt-winner-apply" },
              h(
                "div",
                { className: "rt-winner-agent-wrap" },
                h("span", { className: "rt-winner-agent-label" }, "Agente:"),
                h(
                  "span",
                  {
                    className: "rt-winner-agent-brand",
                    "data-selected-agent-model-icon": "true",
                    title: selectedAgentModel
                      ? `Modelo atual do agente: ${selectedAgentModel}`
                      : "Modelo padrão do agente",
                  },
                  renderBrandIcon(React, {
                    model: selectedAgentModel || undefined,
                    groupId: selectedAgentProvider || undefined,
                    size: 15,
                    hostIcons,
                  })
                ),
                h(
                  "select",
                  {
                    className: "nm-select",
                    "data-winner-agent-select": "true",
                    "aria-label": "Selecionar agente para aplicar modelo",
                    value: selectedAgentKey,
                    onChange: (e: any) => setSelectedAgentKey(e.target.value),
                  },
                  agentsList.map((a) =>
                    h("option", { key: a.key, value: a.key }, a.name || a.key)
                  )
                )
              ),
              activeWinner &&
                h(
                  "button",
                  {
                    type: "button",
                    className: "nm-btn",
                    "data-variant": "soft",
                    onClick: () => handleApplyModel(activeWinner.model, activeWinner.group),
                    disabled: applyingModel !== null,
                  },
                  "Aplicar #1"
                )
            );
          })()
      ),

      // 4. Tabela de duas camadas sem rolagem horizontal (cartões abaixo de 720 px)
      h(
        "section",
        { className: "rt-table-card" },
        h(
          "table",
          { className: "rt-table", "data-testid": "routing-ranking-table" },
          h(
            "colgroup",
            null,
            h("col", { className: "rt-col-rank" }),
            h("col", { className: "rt-col-model" }),
            h("col", { className: "rt-col-score" }),
            h("col", { className: "rt-col-lat" }),
            h("col", { className: "rt-col-calls" }),
            h("col", { className: "rt-col-cost" }),
            h("col", { className: "rt-col-mode" }),
            h("col", { className: "rt-col-actions" })
          ),
          h(
            "thead",
            null,
            h(
              "tr",
              null,
              h("th", { key: "rank" }, "#"),
              renderSortHeader("Modelo", "model"),
              renderSortHeader("Nota", "score", "right"),
              renderSortHeader("Latência p50", "latency", "right"),
              renderSortHeader("Chamadas", "calls", "right", "Chamadas nos últimos 30 dias (alinhado à Visão geral)"),
              renderSortHeader("Custo", "cost", "right"),
              h("th", { key: "mode" }, "Modo"),
              h("th", { key: "actions", "data-align": "right" }, "Ações")
            )
          ),
          h(
            "tbody",
            null,
            paged.items.length === 0
              ? h(
                  "tr",
                  { className: "rt-empty-row" },
                  h(
                    "td",
                    {
                      colSpan: 8,
                      style: {
                        padding: "24px 16px",
                        textAlign: "center",
                        color: "var(--nm-muted)",
                      },
                    },
                    "Nenhum modelo corresponde aos critérios atuais."
                  )
                )
              : paged.items.map((row, idx) => {
                  const displayRank = (paged.page - 1) * pageSize + idx + 1;
                  const cleanName = sanitizeDisplayModelName(row.model);
                  const isPinned = pinnedForTier === row.model;
                  const ledTone = row.quarantined
                    ? "danger"
                    : row.online === true
                    ? "ok"
                    : row.online === false
                    ? "danger"
                    : "idle";
                  const healthLabel = row.quarantined
                    ? "Quarentena"
                    : row.online === true
                    ? "Online"
                    : row.online === false
                    ? "Erro"
                    : "Sem teste";
                  const groupShort = formatProviderDisplayName(row.group);
                  const latMs = resolveRowLatencyMs(row);
                  const rowSlug = extractNormalizedModelSlug(row.model);
                  const rowProbe =
                    modelTests[row.model] ||
                    Object.entries(modelTests || {}).find(([k]) => extractNormalizedModelSlug(k) === rowSlug)?.[1] ||
                    null;
                  const costLabel = fmtCost(row.avgCostUsd, {
                    isFree: row.isFree,
                    estimatedProbeUsd: qualityBench?.[row.model]?.estimatedCostUsd ?? null,
                  });

                  const modeControl = onSetModelAccessMode
                    ? renderIconActionGroup(React, `Modo de acesso de ${cleanName}`, [
                        renderIconAction(React, {
                          kind: "auto",
                          "aria-label": `Auto para ${cleanName}`,
                          title: "Auto: liberado para pool automático dos agentes",
                          active: row.accessMode === "auto",
                          hostUI,
                          onClick: () => onSetModelAccessMode(row.model, "auto"),
                          dataAttrs: { "data-row-mode": "auto", "data-model": row.model },
                        }),
                        renderIconAction(React, {
                          kind: "vip",
                          "aria-label": `VIP para ${cleanName}`,
                          title: "VIP: reservado para Iris e Conselho",
                          active: row.accessMode === "vip",
                          hostUI,
                          onClick: () => onSetModelAccessMode(row.model, "vip"),
                          dataAttrs: { "data-row-mode": "vip", "data-model": row.model },
                        }),
                        renderIconAction(React, {
                          kind: "block",
                          "aria-label": `Bloquear ${cleanName}`,
                          title: "Bloqueado para roteamento automático",
                          active: row.accessMode === "blocked",
                          destructive: true,
                          hostUI,
                          onClick: () => onSetModelAccessMode(row.model, "blocked"),
                          dataAttrs: { "data-row-mode": "blocked", "data-model": row.model },
                        }),
                      ])
                    : renderIconAction(React, {
                        kind: row.autoAssignBlocked ? "block" : "auto",
                        "aria-label": row.autoAssignBlocked
                          ? `Desbloquear ${cleanName}`
                          : `Bloquear ${cleanName} para auto`,
                        title: row.autoAssignBlocked
                          ? "Bloqueado para auto (clique para liberar)"
                          : "Liberado para auto (clique para bloquear)",
                        active: !row.autoAssignBlocked,
                        destructive: row.autoAssignBlocked,
                        hostUI,
                        onClick: () => toggleAutoAssignBlock(row.model),
                      });

                  return h(
                    "tr",
                    {
                      key: row.model,
                      "data-ranking-row": row.model,
                      "data-blocked": row.autoAssignBlocked ? "true" : "false",
                    },
                    h("td", { className: "rt-cell-muted nm-num" }, String(displayRank)),
                    // Coluna Modelo em 2 camadas
                    h(
                      "td",
                      { "data-col": "model" },
                      h(
                        "div",
                        { className: "rt-model-cell" },
                        h(
                          "span",
                          { className: "rt-model-icon" },
                          renderBrandIcon(React, {
                            model: row.model,
                            platform: row.platform,
                            groupId: row.group,
                            size: 16,
                            hostIcons,
                          })
                        ),
                        h(
                          "div",
                          { className: "rt-model-layers" },
                          h(
                            "div",
                            { className: "rt-model-top" },
                            h(
                              "span",
                              { className: "rt-model-name", title: row.model, "data-model-display": "true" },
                              cleanName
                            ),
                            isPinned &&
                              h("span", { className: "rt-mini-tag", "data-tone": "accent" }, "Fixado"),
                            row.isFree && h("span", { className: "rt-mini-tag" }, "Grátis")
                          ),
                          h(
                            "div",
                            { className: "rt-model-sub", "data-model-sub": "true" },
                            h("span", null, groupShort),
                            row.toolCallOk !== null &&
                              h(
                                "span",
                                {
                                  className: "rt-tc-badge",
                                  "data-ok": row.toolCallOk ? "true" : "false",
                                  title: row.toolCallOk ? "Tool-calling validado" : "Falha no tool-calling",
                                },
                                row.toolCallOk ? "TC" : "TC!"
                              ),
                            h(
                              "span",
                              {
                                className: "rt-status-inline",
                                "data-tone": ledTone === "idle" ? undefined : ledTone,
                                title: row.inLadder
                                  ? `Ativo na escada${row.ladderTiers.length ? ` (${row.ladderTiers.join(", ")})` : ""}`
                                  : row.ladderExclusionReason || healthLabel,
                              },
                              h("span", { className: "nm-led", "data-tone": ledTone === "idle" ? undefined : ledTone }),
                              healthLabel
                            ),
                            rowProbe?.status === "testing" &&
                              h(
                                "span",
                                { className: "rt-test-badge", "data-tone": "info", "data-row-test-status": "testing" },
                                "Testando..."
                              ),
                            rowProbe?.status === "ok" &&
                              h(
                                "span",
                                { className: "rt-test-badge", "data-tone": "ok", "data-row-test-status": "ok" },
                                typeof rowProbe.latency === "number" ? `Teste OK (${fmtMs(rowProbe.latency)})` : "Teste OK"
                              ),
                            rowProbe?.status === "error" &&
                              h(
                                "span",
                                {
                                  className: "rt-test-badge",
                                  "data-tone": "danger",
                                  "data-row-test-status": "error",
                                  title: rowProbe.errorMsg || "Falha no teste de saúde",
                                },
                                "Falha no teste"
                              )
                          )
                        )
                      )
                    ),
                    // Colunas numéricas compactas
                    h(
                      "td",
                      { className: "rt-cell-num rt-cell-score", "data-col": "score", "data-label": "Nota" },
                      fmtScorePtBr(row.score)
                    ),
                    h(
                      "td",
                      { className: "rt-cell-num rt-cell-muted", "data-col": "latency", "data-label": "Latência p50" },
                      fmtMs(latMs)
                    ),
                    h(
                      "td",
                      { className: "rt-cell-num rt-cell-muted", "data-col": "calls", "data-label": "Chamadas" },
                      row.calls > 0 ? row.calls.toLocaleString("pt-BR") : "—"
                    ),
                    h(
                      "td",
                      { className: "rt-cell-num rt-cell-muted", "data-col": "cost", "data-label": "Custo" },
                      costLabel
                    ),
                    // Modo Auto/VIP/Bloq como IconAction
                    h("td", { "data-col": "mode" }, modeControl),
                    // Ações Fixar, Testar, Aplicar como IconAction
                    h(
                      "td",
                      { "data-col": "actions" },
                      h(
                        "div",
                        { className: "rt-cell-actions" },
                        renderIconAction(React, {
                          kind: "pin",
                          "aria-label": isPinned ? `Desafixar ${cleanName}` : `Fixar ${cleanName} neste tier`,
                          title: isPinned ? "Desafixar deste tier" : `Fixar como padrão para ${selectedTier}`,
                          active: isPinned,
                          hostUI,
                          onClick: () => togglePinForTier(row.model),
                          dataAttrs: { "data-row-action": "pin", "data-model": row.model },
                        }),
                        renderIconAction(React, {
                          kind: "test",
                          "aria-label": `Testar ${cleanName}`,
                          title: "Testar latência e resposta HTTP 200",
                          busy: rowProbe?.status === "testing",
                          hostUI,
                          onClick: () => void handleTestRow(row),
                          dataAttrs: { "data-row-action": "test", "data-model": row.model },
                        }),
                        renderIconAction(React, {
                          kind: "apply",
                          "aria-label": `Aplicar ${cleanName} no agente`,
                          title:
                            agentsList.length === 0
                              ? "Nenhum agente selecionado"
                              : row.accessMode === "blocked"
                              ? "Modelo bloqueado"
                              : "Aplicar este modelo no agente selecionado",
                          disabled: agentsList.length === 0 || row.accessMode === "blocked" || applyingModel === row.model,
                          busy: applyingModel === row.model,
                          hostUI,
                          onClick: () => void handleApplyModel(row.model, row.group),
                          dataAttrs: { "data-row-action": "apply", "data-model": row.model },
                        })
                      )
                    )
                  );
                })
          )
        ),

        // Rodapé de paginação 25/50
        h(
          "div",
          { className: "rt-pagination", "data-routing-pagination": "true" },
          h(
            "span",
            null,
            paged.total === 0
              ? "0 modelos"
              : `Mostrando ${paged.startIdx}–${paged.endIdx} de ${paged.total.toLocaleString("pt-BR")} modelos`
          ),
          h(
            "div",
            { className: "rt-page-controls" },
            h(
              "div",
              { className: "nm-segmented", role: "group", "aria-label": "Itens por página" },
              PAGE_SIZE_OPTIONS.map((sz) =>
                h(
                  "button",
                  {
                    key: sz,
                    type: "button",
                    className: "nm-seg-btn",
                    "data-page-size": String(sz),
                    "data-active": pageSize === sz ? "true" : "false",
                    onClick: () => {
                      setPageSize(sz);
                      setCurrentPage(1);
                    },
                  },
                  `${sz}/pág`
                )
              )
            ),
            h(
              "button",
              {
                type: "button",
                className: "nm-btn",
                "data-page-nav": "prev",
                disabled: paged.page <= 1,
                onClick: () => setCurrentPage((p: number) => Math.max(1, p - 1)),
              },
              "Anterior"
            ),
            h("span", { className: "nm-num" }, `${paged.page}/${paged.totalPages}`),
            h(
              "button",
              {
                type: "button",
                className: "nm-btn",
                "data-page-nav": "next",
                disabled: paged.page >= paged.totalPages,
                onClick: () => setCurrentPage((p: number) => Math.min(paged.totalPages, p + 1)),
              },
              "Próxima"
            )
          )
        )
      )
    );
  };
}
