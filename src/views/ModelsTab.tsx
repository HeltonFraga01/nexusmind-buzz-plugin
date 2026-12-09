// ─────────────────────────────────────────────────────────────────────────────
// NEXUSMIND GATEWAY v3 — ABA "MODELOS" (T162)
// - Filtro padrão: Ativos primeiro; desativados ocultos atrás do rodapé
//   "N modelos desativados estão ocultos" + "Mostrar desativados".
// - Quando exibidos, desativados vão ao FINAL da lista, sem texto riscado
//   (opacidade reduzida + estado "Desativado").
// - Grupos dinâmicos vindos da conta (T158) em Tabs segmentado (ctx.ui.Tabs ou fallback).
// - Colunas: Modelo (+ "Usado por N agentes" / "Ainda não usado"), Grupo,
//   Gasto 30 dias (/usage/dashboard/models, pt-BR tabular-nums), Latência p50, Estado.
// - Ações em massa consolidadas num único menu "Ações" com confirmação em ações destrutivas.
// - Ações diretas por linha em ícones (Testar, Qualificar, Auto/VIP/Bloq., Ativar/Desativar).
// - 100% tokens do host Buzz, zero CAIXA ALTA, zero monospace fora de IDs.
// ─────────────────────────────────────────────────────────────────────────────

import type { AccountGroup } from "../services/account-groups";
import { fetchChannelMonitorModels } from "../services/channel-monitor";
import { getRouterMetrics } from "../services/local-router";
import { createNexusMindApiClient } from "../services/nexusmind-api";
import { createNexusMindMcpClient, shouldUseMcp } from "../services/nexusmind-mcp";
import { wrapHostContextForChannelMonitor } from "../services/overview-data";
import type { QualityProbeResult } from "../services/quality-bench";
import type { QuarantineEntry } from "../services/agentic-failover";
import { getModelAccessMode, type ModelAccessMode, type VipPolicyConfig } from "../services/vip-policy";
import { formatUsdPtBr } from "../ui/shell-v3";
import type { HostUIRegistry, HostUITabItem } from "../ui/host-ui";
import {
  detectHostBrandIcons,
  renderBrandIcon,
  type BrandKey,
} from "../ui/brand-icons";
import {
  ICON_ACTION_CSS,
  renderIconAction,
  renderIconActionGroup,
} from "../ui/IconAction";

export interface ModelCatalogItem {
  id: string;
  primaryGroup?: string;
  groups?: string[];
  context_window?: number;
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

export interface ModelRowStatusInfo {
  state: ModelRowVisualState;
  label: string;
  tone: "ok" | "warn" | "danger" | "info" | "disabled";
  detail?: string;
}

export interface PreparedModelRow {
  id: string;
  item: ModelCatalogItem;
  isDisabled: boolean;
  groupId: string;
  groupLabel: string;
  agentCount: number;
  usageSubtext: string;
  spend30dUsd: number | null;
  latencyP50Ms: number | null;
  status: ModelRowStatusInfo;
  accessMode: ModelAccessMode;
  testRes?: ModelTestState;
  qualRes?: ModelQualificationState;
}

export interface PreparedModelsResult {
  visibleRows: PreparedModelRow[];
  activeRows: PreparedModelRow[];
  disabledRows: PreparedModelRow[];
  activeCount: number;
  disabledCount: number;
  totalInScope: number;
  groupCounts: Record<string, number>;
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
    label: "Desativar filtrados",
    destructive: true,
    confirmTitle: "Desativar modelos filtrados?",
    confirmDescription: "Os modelos ativos no filtro atual serão ocultados do catálogo e removidos na próxima sincronização.",
  },
  {
    id: "disable_free",
    label: "Desativar modelos :free",
    destructive: true,
    confirmTitle: "Desativar modelos :free?",
    confirmDescription: "Todos os modelos gratuitos (:free) do catálogo serão desativados para evitar limites de taxa.",
  },
  { id: "test_visible", label: "Testar visíveis", destructive: false },
  { id: "qualify_visible", label: "Qualificar visíveis", destructive: false },
  { id: "protect_vips", label: "Proteger VIPs", destructive: false },
  {
    id: "disable_unavailable",
    label: "Desativar com erro",
    destructive: true,
    confirmTitle: "Desativar modelos com falha no teste?",
    confirmDescription: "Modelos que falharam nos testes recentes serão desativados do catálogo local.",
  },
  { id: "refresh_catalog", label: "Atualizar catálogo", destructive: false },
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
  spendByModel?: Record<string, number>;
  monitorByModel?: Record<string, ModelMonitorMetric>;
  agentCountsByModel?: Record<string, number>;
  usageByModelCache?: Record<string, any>;
  modelTests?: Record<string, ModelTestState>;
  modelQualifications?: Record<string, ModelQualificationState>;
  qualityBench?: Record<string, QualityProbeResult>;
  quarantines?: Record<string, QuarantineEntry>;
  vipPolicy?: VipPolicyConfig;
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

  // Contagem de modelos ATIVOS por grupo (para manter consistência com o filtro padrão "Ativos")
  const groupCounts: Record<string, number> = { all: 0 };
  for (const g of input.activeGroups) {
    groupCounts[g.id] = 0;
  }

  const activeRows: PreparedModelRow[] = [];
  const disabledRows: PreparedModelRow[] = [];

  for (const item of input.models || []) {
    const mid = String(item?.id || "").trim();
    if (!mid) continue;

    const grps = input.getModelGroups(item, input.activeGroupsMap);
    const isDisabled = disabledSet.has(mid);

    if (!isDisabled) {
      groupCounts.all += 1;
      for (const gid of grps) {
        groupCounts[gid] = (groupCounts[gid] ?? 0) + 1;
      }
    }

    // Filtro por grupo selecionado
    if (input.selectedGroup !== "all" && !grps.includes(input.selectedGroup)) {
      continue;
    }

    const primaryGroupId =
      (input.selectedGroup !== "all" && grps.includes(input.selectedGroup) ? input.selectedGroup : null) ||
      (item.primaryGroup && input.activeGroupsMap[item.primaryGroup] ? item.primaryGroup : null) ||
      grps[0] ||
      "nexusmind_openai";
    const groupLabel = resolveShortGroupLabel(primaryGroupId, input.activeGroupsMap);

    // Filtro de busca por ID ou nome do grupo
    if (q && !mid.toLowerCase().includes(q) && !groupLabel.toLowerCase().includes(q)) {
      continue;
    }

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

    const row: PreparedModelRow = {
      id: mid,
      item,
      isDisabled,
      groupId: primaryGroupId,
      groupLabel,
      agentCount,
      usageSubtext: formatModelUsageSubtext(agentCount),
      spend30dUsd,
      latencyP50Ms: rawLatency,
      status,
      accessMode,
      testRes,
      qualRes,
    };

    if (isDisabled) {
      disabledRows.push(row);
    } else {
      activeRows.push(row);
    }
  }

  // Ordenação dos ativos: maior gasto 30d primeiro, depois mais agentes usando, depois alfabético
  activeRows.sort((a, b) => {
    const sa = a.spend30dUsd ?? 0;
    const sb = b.spend30dUsd ?? 0;
    if (sb !== sa) return sb - sa;
    if (b.agentCount !== a.agentCount) return b.agentCount - a.agentCount;
    return a.id.localeCompare(b.id);
  });

  // Desativados ordenados alfabeticamente, SEMPRE ao final
  disabledRows.sort((a, b) => a.id.localeCompare(b.id));

  const visibleRows = input.showDisabled ? [...activeRows, ...disabledRows] : [...activeRows];

  return {
    visibleRows,
    activeRows,
    disabledRows,
    activeCount: activeRows.length,
    disabledCount: disabledRows.length,
    totalInScope: activeRows.length + disabledRows.length,
    groupCounts,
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

[data-nexusmind-root="true"] .nm-models-toolbar {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  min-width: 0;
}

[data-nexusmind-root="true"] .nm-models-search {
  flex: 1 1 210px;
  min-width: 150px;
  border: 1px solid var(--nm-border);
  background: var(--nm-card);
  color: var(--nm-fg);
  border-radius: 10px;
  padding: 7px 12px;
  font-size: 13.5px;
  outline: none;
  transition: border-color 0.12s ease;
}

[data-nexusmind-root="true"] .nm-models-search::placeholder {
  color: var(--nm-muted);
}

[data-nexusmind-root="true"] .nm-models-search:focus {
  border-color: var(--nm-primary-border);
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

[data-nexusmind-root="true"] .nm-models-menu-section-label {
  font-size: 11.5px;
  color: var(--nm-muted);
  padding: 4px 10px 2px;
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
  grid-template-columns: minmax(0, 1fr) 6.5rem 6.2rem 5rem 6.8rem auto;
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
  grid-template-columns: minmax(0, 1fr) 6.5rem 6.2rem 5rem 6.8rem 8.5rem;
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
` + ICON_ACTION_CSS;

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
  onBatchDisableUnavailable: () => void;
  onPullModels?: () => void | Promise<void>;
  // Opcionais para testes/vitrine determinísticos (nunca preenchidos com números fixos em produção)
  initialSpendByModel?: Record<string, number>;
  initialMonitorByModel?: Record<string, ModelMonitorMetric>;
  initialAgentCountsByModel?: Record<string, number>;
  initialShowDisabled?: boolean;
  initialBulkMenuOpen?: boolean;
  initialOpenRowMenuId?: string | null;
  initialPendingConfirmAction?: BulkActionId | null;
}

export function createModelsTabComponent(ctx: any) {
  const React = ctx.react;
  const h = React.createElement;

  return function ModelsTab(props: ModelsTabProps) {
    const [selectedGroup, setSelectedGroup] = React.useState("all") as [string, (v: string) => void];
    const [searchQuery, setSearchQuery] = React.useState("") as [string, (v: string) => void];
    const [showDisabled, setShowDisabled] = React.useState(Boolean(props.initialShowDisabled)) as [
      boolean,
      (v: boolean | ((prev: boolean) => boolean)) => void
    ];
    const [bulkMenuOpen, setBulkMenuOpen] = React.useState(Boolean(props.initialBulkMenuOpen)) as [
      boolean,
      (v: boolean | ((prev: boolean) => boolean)) => void
    ];
    const [pendingRowConfirm, setPendingRowConfirm] = React.useState(null) as [
      { modelId: string; action: "toggle" | "block" } | null,
      (v: { modelId: string; action: "toggle" | "block" } | null) => void
    ];
    const hostIcons = React.useMemo(() => detectHostBrandIcons(ctx), []);
    const [pendingConfirm, setPendingConfirm] = React.useState(
      props.initialPendingConfirmAction ?? null
    ) as [BulkActionId | null, (v: BulkActionId | null) => void];

    const [spendByModel, setSpendByModel] = React.useState(
      () => props.initialSpendByModel || {}
    ) as [Record<string, number>, (v: Record<string, number>) => void];
    const [monitorByModel, setMonitorByModel] = React.useState(
      () => props.initialMonitorByModel || {}
    ) as [Record<string, ModelMonitorMetric>, (v: Record<string, ModelMonitorMetric>) => void];
    const [telemetryNote, setTelemetryNote] = React.useState(null) as [
      string | null,
      (v: string | null) => void
    ];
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

    // Carrega gasto 30d (/usage/dashboard/models) e latência p50 (channel-monitor) sem travar a renderização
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

        const { start_date, end_date } = getLast30DaysRange();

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
            const nextSpend: Record<string, number> = {};
            for (const entry of logsAgg.data.byModel) {
              if (!entry?.model) continue;
              const val = typeof entry.actual_cost === "number" ? entry.actual_cost : entry.cost;
              if (typeof val === "number" && Number.isFinite(val)) {
                nextSpend[entry.model] = val;
              }
            }
            setSpendByModel(nextSpend);
            if (logsAgg.data.notice) {
              setTelemetryNote(`Gasto de 30 dias (${logsAgg.data.notice})`);
            } else if (logsAgg.status === "stale") {
              setTelemetryNote("Gasto de 30 dias em cache local");
            }
          }

          const routerByModel = (routerMetrics as any)?.by_model;
          if (routerByModel && typeof routerByModel === "object") {
            const nextMon: Record<string, ModelMonitorMetric> = {};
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
            setMonitorByModel(nextMon);
          }
          return;
        }

        const apiClient = createNexusMindApiClient(ctx, { getToken: () => tok });
        const wrappedCtx = wrapHostContextForChannelMonitor(ctx);

        const [modelsSpendRes, monitorModelsRes] = await Promise.all([
          apiClient.getDashboardModels({ start_date, end_date }).catch(() => null),
          fetchChannelMonitorModels(wrappedCtx as any, tok, { range: "24h" }).catch(() => null),
        ]);
        if (cancelled) return;

        if (modelsSpendRes?.data && Array.isArray(modelsSpendRes.data.models)) {
          const nextSpend: Record<string, number> = {};
          for (const entry of modelsSpendRes.data.models) {
            if (!entry?.model) continue;
            const val = typeof entry.actual_cost === "number" ? entry.actual_cost : entry.cost;
            if (typeof val === "number" && Number.isFinite(val)) {
              nextSpend[entry.model] = val;
            }
          }
          setSpendByModel(nextSpend);
          if (modelsSpendRes.status === "stale") {
            setTelemetryNote("Gasto de 30 dias em cache (API indisponível no momento)");
          }
        }

        if (monitorModelsRes?.data && Array.isArray(monitorModelsRes.data.items)) {
          const nextMon: Record<string, ModelMonitorMetric> = {};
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
          setMonitorByModel(nextMon);
        }
      };

      void loadMetrics();
      return () => {
        cancelled = true;
      };
    }, [props.token, props.models.length]);

    const prepared: PreparedModelsResult = React.useMemo(
      () =>
        prepareModelsList({
          models: props.models,
          disabledModels: props.disabledModels,
          activeGroups: props.activeGroups,
          activeGroupsMap: props.activeGroupsMap,
          getModelGroups: props.getModelGroups,
          selectedGroup,
          searchQuery,
          showDisabled,
          spendByModel,
          monitorByModel,
          agentCountsByModel,
          usageByModelCache: props.usageByModelCache,
          modelTests: props.modelTests,
          modelQualifications: props.modelQualifications,
          qualityBench: props.qualityBench,
          quarantines: props.quarantines,
          vipPolicy: props.vipPolicy,
        }),
      [
        props.models,
        props.disabledModels,
        props.activeGroups,
        props.activeGroupsMap,
        props.getModelGroups,
        selectedGroup,
        searchQuery,
        showDisabled,
        spendByModel,
        monitorByModel,
        agentCountsByModel,
        props.usageByModelCache,
        props.modelTests,
        props.modelQualifications,
        props.qualityBench,
        props.quarantines,
        props.vipPolicy,
      ]
    );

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

    const groupTabItems: Array<{ value: string; label: string; brand?: BrandKey; count: number; disabled?: boolean }> = [
      { value: "all", label: "Todos", count: prepared.groupCounts.all ?? 0 },
      ...props.activeGroups.map((g) => ({
        value: g.id,
        label: resolveShortGroupLabel(g.id, props.activeGroupsMap),
        brand: (g.platformKey || g.id) as BrandKey,
        count: prepared.groupCounts[g.id] ?? 0,
        disabled: !g.enabled,
      })),
    ];

    const groupTabsNode = h(
      "div",
      { className: "nm-models-seg-scroll" },
      h(
        "div",
        {
          className: "nm-models-seg",
          role: "group",
          "aria-label": "Grupo",
          "data-models-group-tabs": "true",
        },
        groupTabItems.map((item) => {
          const active = selectedGroup === item.value;
          const grpObj = item.value === "all" ? null : props.activeGroupsMap[item.value];
          return h(
            "button",
            {
              key: item.value,
              type: "button",
              className: "nm-models-seg-btn",
              "aria-pressed": active ? "true" : "false",
              disabled: Boolean(item.disabled),
              title:
                item.disabled && grpObj?.disabledReason
                  ? grpObj.disabledReason
                  : item.label,
              onClick: () => {
                if (item.disabled) return;
                setSelectedGroup(item.value);
              },
            },
            item.brand
              ? renderBrandIcon(React, {
                  platform: item.brand,
                  hostIcons,
                  size: 16,
                })
              : null,
            h("span", null, item.label),
            h("span", { className: "nm-models-seg-count" }, String(item.count))
          );
        })
      )
    );

    const pendingDef = pendingConfirm
      ? MODELS_TAB_BULK_ACTIONS.find((a) => a.id === pendingConfirm) || null
      : null;

    const hiddenNotice = formatHiddenDisabledNotice(prepared.disabledCount, showDisabled);

    return h(
      "div",
      { className: "nm-models-wrap", "data-models-tab-v3": "true" },
      h("style", { "data-models-tab-css": "true" }, MODELS_TAB_CSS),

      // 1. Barra superior: busca + grupos dinâmicos em Tabs segmentado + menu "Ações"
      h(
        "div",
        { className: "nm-models-toolbar" },
        h("input", {
          type: "search",
          className: "nm-models-search",
          placeholder: "Buscar modelo",
          "aria-label": "Buscar modelo",
          value: searchQuery,
          onChange: (e: any) => setSearchQuery(String(e?.target?.value ?? "")),
        }),
        groupTabsNode,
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

      // 3. Painel da lista de modelos (ativos primeiro; desativados ocultos ou ao final sem riscado)
      h(
        "section",
        { className: "nm-models-panel", "aria-label": "Lista de modelos" },
        h(
          "div",
          { className: "nm-models-row is-head", role: "row" },
          h("span", null, "Modelo"),
          h("span", null, "Grupo"),
          h("span", null, "30 dias"),
          h("span", null, "Latência"),
          h("span", null, "Estado"),
          h("span", { "aria-hidden": "true" }, "")
        ),

        props.loadingCatalog && props.models.length === 0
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
          : prepared.visibleRows.length === 0
          ? h(
              "div",
              { className: "nm-models-empty" },
              h(
                "span",
                null,
                props.models.length === 0
                  ? "Nenhum modelo carregado ainda."
                  : prepared.disabledCount > 0 && !showDisabled
                  ? "Nenhum modelo ativo corresponde ao filtro atual."
                  : "Nenhum modelo encontrado para esta busca."
              ),
              h(
                "div",
                { style: { display: "flex", gap: "8px", flexWrap: "wrap", justifyContent: "center" } },
                (searchQuery.trim() !== "" || selectedGroup !== "all") &&
                  h(
                    "button",
                    {
                      type: "button",
                      className: "nm-btn",
                      onClick: () => {
                        setSearchQuery("");
                        setSelectedGroup("all");
                      },
                    },
                    "Limpar filtros"
                  ),
                prepared.disabledCount > 0 &&
                  !showDisabled &&
                  h(
                    "button",
                    {
                      type: "button",
                      className: "nm-btn",
                      onClick: () => setShowDisabled(true),
                    },
                    "Mostrar desativados"
                  ),
                props.models.length === 0 &&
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
          : prepared.visibleRows.map((row) => {
              const rowConfirm =
                pendingRowConfirm && pendingRowConfirm.modelId === row.id ? pendingRowConfirm : null;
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
                },
                // Coluna 1: BrandIcon + Modelo + linha secundária ("Usado por N agentes" / "Ainda não usado")
                h(
                  "div",
                  { className: "nm-models-name-wrap" },
                  renderBrandIcon(React, {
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

                // Coluna 6: Ações diretas em ícone (Testar, Qualificar, Auto/VIP/Bloq., Ativar/Desativar)
                h(
                  "div",
                  { className: "nm-models-row-actions" },
                  rowConfirm
                    ? h(
                        "div",
                        { className: "nm-models-row-confirm", "data-row-confirm": row.id },
                        h(
                          "span",
                          null,
                          rowConfirm.action === "block" ? "Bloquear?" : "Desativar?"
                        ),
                        h(
                          "button",
                          {
                            type: "button",
                            className: "nm-btn",
                            "data-row-confirm-cancel": "true",
                            onClick: () => setPendingRowConfirm(null),
                          },
                          "Cancelar"
                        ),
                        h(
                          "button",
                          {
                            type: "button",
                            className: "nm-btn",
                            "data-variant": "danger",
                            "data-row-confirm-accept": rowConfirm.action,
                            onClick: () => {
                              const act = rowConfirm.action;
                              setPendingRowConfirm(null);
                              if (act === "block") {
                                props.onSetModelAccessMode(row.id, "blocked");
                              } else {
                                props.onToggleModel(row.id);
                              }
                            },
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
                          hostUI: props.hostUI,
                          dataAttrs: { "data-row-action": "test", "data-model-id": row.id },
                          onClick: () => void props.onTestSingleModel(row.id),
                        }),
                        renderIconAction(React, {
                          kind: "qualify",
                          "aria-label":
                            row.qualRes?.status === "testing"
                              ? "Qualificando modelo"
                              : "Qualificar modelo",
                          title:
                            row.qualRes?.status === "approved"
                              ? `Qualificado (${row.qualRes.score ?? 100} pts)`
                              : row.qualRes?.status === "rejected"
                              ? row.qualRes.error || "Não qualificado"
                              : "Qualificar para Tiers",
                          active: row.qualRes?.status === "approved",
                          busy: row.qualRes?.status === "testing",
                          hostUI: props.hostUI,
                          dataAttrs: { "data-row-action": "qualify", "data-model-id": row.id },
                          onClick: () => void props.onQualifySingleModel(row.id),
                        }),
                        renderIconActionGroup(React, `Modo de acesso de ${row.id}`, [
                          renderIconAction(React, {
                            kind: "auto",
                            "aria-label": "Modo Automático",
                            title: "Modo Automático",
                            active: row.accessMode === "auto",
                            hostUI: props.hostUI,
                            dataAttrs: { "data-row-mode": "auto", "data-model-id": row.id },
                            onClick: () => {
                              setPendingRowConfirm(null);
                              props.onSetModelAccessMode(row.id, "auto");
                            },
                          }),
                          renderIconAction(React, {
                            kind: "vip",
                            "aria-label": "Modo VIP",
                            title: "Modo VIP",
                            active: row.accessMode === "vip",
                            hostUI: props.hostUI,
                            dataAttrs: { "data-row-mode": "vip", "data-model-id": row.id },
                            onClick: () => {
                              setPendingRowConfirm(null);
                              props.onSetModelAccessMode(row.id, "vip");
                            },
                          }),
                          renderIconAction(React, {
                            kind: "block",
                            "aria-label": "Bloquear modelo",
                            title: "Bloquear modelo",
                            active: row.accessMode === "blocked",
                            destructive: true,
                            hostUI: props.hostUI,
                            dataAttrs: { "data-row-mode": "blocked", "data-model-id": row.id },
                            onClick: () => {
                              if (row.accessMode === "blocked") return;
                              setBulkMenuOpen(false);
                              setPendingRowConfirm({ modelId: row.id, action: "block" });
                            },
                          }),
                        ]),
                        renderIconAction(React, {
                          kind: "power",
                          "aria-label": row.isDisabled ? "Ativar modelo" : "Desativar modelo",
                          title: row.isDisabled ? "Ativar modelo" : "Desativar modelo",
                          active: !row.isDisabled,
                          destructive: !row.isDisabled,
                          hostUI: props.hostUI,
                          dataAttrs: { "data-row-action": "toggle", "data-model-id": row.id },
                          onClick: () => {
                            setBulkMenuOpen(false);
                            if (row.isDisabled) {
                              props.onToggleModel(row.id);
                            } else {
                              setPendingRowConfirm({ modelId: row.id, action: "toggle" });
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
            }),

        // Rodapé de desativados ocultos / exibidos ao final
        prepared.disabledCount > 0 &&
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
                onClick: () => setShowDisabled((v: boolean) => !v),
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
