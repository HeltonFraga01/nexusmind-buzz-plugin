// ─────────────────────────────────────────────────────────────────────────────
// NEXUSMIND AGENTES BUZZ TAB (v5 — T174: layout responsivo em 2 camadas,
// seletor curto com logo do provedor e filtros leves sem rolagem lateral)
// Integração nativa com:
//   - ctx.agents.snapshot() + ctx.agents.subscribe() (avatares, config, status)
//   - ctx.agents.save(key, { config }) sem `base` vazio (evita erro de sync)
//   - Gasto 30 d injetado via serviço MCP (user_list_usage compartilhado com Visão geral)
//   - IconAction (T167) para Atividade, VIP, Failover e Usar #1 — zero menu "…"
//   - BrandIcon (T167) 16 px no modelo atual, no seletor e nos chips de provedor
//   - ctx.navigation.open() para deep-link direto ao OrgFy Factory
//   - ctx.notifications.notify() para confirmação nativa no Buzz Desktop
// ─────────────────────────────────────────────────────────────────────────────

import type { Context } from "@buzz/author";
import type { CanonicalGroupDef } from "../services/smart-router";
import {
  buildModelRankingSnapshot,
  loadGatewayUsageByModel,
  loadSavedRoutingPolicy,
  type LiveProbeState,
} from "../services/model-ranking";
import { type VipPolicyConfig, isVipAgent } from "../services/vip-policy";
import {
  NEXUSMIND_MCP_CACHE_PREFIX,
  createNexusMindMcpClient,
  shouldUseMcp,
} from "../services/nexusmind-mcp";
import type { KeyValueStorage } from "../services/nexusmind-api";
import {
  UNATTRIBUTED_AGENT,
  extractAgentFromSessionId,
  type UsageLogEntry,
} from "../services/usage-by-agent";
import {
  BRAND_DISPLAY_NAMES,
  detectHostBrandIcons,
  renderBrandIcon,
  resolveBrandFromModelOrPlatform,
  type BrandKey,
} from "../ui/brand-icons";
import { ICON_ACTION_CSS, renderIconAction } from "../ui/IconAction";
import { createNexusAgentActivityDrawer, type NexusAgentActivityTarget } from "./AgentActivityDrawer";

export interface BuzzAgentRow {
  key: string;
  pubkey?: string;
  name: string;
  picture?: string;
  running: boolean;
  provider: string;
  model: string;
  harness: string;
  config: Record<string, any>;
}

export interface AgentUsage30dMetric {
  cost30dUsd: number;
  requests30d: number;
  lastUsedAt: string | null;
}

export type RenderModelMarkFn = (modelId: string, group?: string) => any;
export type AgentStatusFilter = "all" | "online" | "inactive";
export type AgentSortOption = "spend" | "name" | "last_used";

export interface NexusMindAgentsTabProps {
  models: any[];
  disabledModels: string[];
  modelTests: Record<string, LiveProbeState>;
  onNotify: (msg: { type: "success" | "error" | "info"; text: string }) => void;
  vipPolicy?: VipPolicyConfig;
  onToggleVipAgent?: (agentName: string) => void;
  onFailoverAgent?: (agentKey: string) => Promise<void>;
  agentUsageBySlug?: Record<string, AgentUsage30dMetric>;
  renderModelMark?: RenderModelMarkFn;
  hostUI?: any;
  nowMs?: number;
}

export const AGENTS_V5_CSS = `
[data-agents-tab="true"] {
  width: 100%;
  max-width: 100%;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 12px;
  container-type: inline-size;
  container-name: nm-agents;
  --nm-seg-font-size: var(--text-size-sm, 12px);
  --nm-seg-font-size-compact: var(--text-size-xs, 11.5px);
  --nm-seg-font-weight: 500;
  --nm-seg-font-weight-active: 600;
}

[data-agents-tab="true"] .nm-segmented {
  background: var(--nm-inset);
  border: 1px solid var(--nm-border);
  border-radius: var(--nm-radius-control, 10px);
  padding: 2px;
  gap: 2px;
}

[data-agents-tab="true"] .nm-segmented .nm-seg-btn {
  padding: 5px 11px;
  border-radius: 8px;
  border: none;
  background: transparent;
  color: var(--nm-muted);
  font-size: var(--nm-seg-font-size);
  font-weight: var(--nm-seg-font-weight);
  line-height: 1.25;
  cursor: pointer;
  white-space: nowrap;
  transition: background 0.12s ease, color 0.12s ease;
}

[data-agents-tab="true"] .nm-segmented .nm-seg-btn:hover {
  color: var(--nm-fg);
}

[data-agents-tab="true"] .nm-segmented .nm-seg-btn[data-active="true"] {
  background: var(--nm-selected);
  color: var(--nm-fg);
  font-weight: var(--nm-seg-font-weight-active);
}

[data-agents-tab="true"] .nm-agents-summary {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 10px;
  padding: 12px 14px;
  font-size: 12.5px;
  min-width: 0;
}

[data-agents-tab="true"] .nm-agents-summary-stats {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px 10px;
  min-width: 0;
  color: var(--text-secondary, var(--nm-fg-secondary));
}

[data-agents-tab="true"] .nm-agents-summary-actions {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
  min-width: 0;
}

[data-agents-tab="true"] .nm-agents-top1-pill {
  max-width: 220px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

[data-agents-tab="true"] .nm-agents-filterbar {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 10px 14px;
  min-width: 0;
}

[data-agents-tab="true"] .nm-agents-filter-row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  min-width: 0;
}

[data-agents-tab="true"] .nm-agents-search {
  flex: 1 1 180px;
  min-width: 0;
  width: 100%;
  max-width: 100%;
}

[data-agents-tab="true"] .nm-agents-sort {
  flex: 0 1 auto;
  min-width: 0;
  max-width: 100%;
}

[data-agents-tab="true"] .nm-agents-chips {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
  min-width: 0;
}

[data-agents-tab="true"] .nm-filter-chip {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 4px 9px;
  border-radius: var(--nm-radius-pill, 9999px);
  border: 1px solid var(--nm-border);
  background: var(--nm-surface);
  color: var(--nm-fg-secondary);
  font-size: 11.5px;
  font-weight: 500;
  line-height: 1.2;
  cursor: pointer;
  white-space: nowrap;
  max-width: 100%;
  transition: background 0.12s ease, border-color 0.12s ease, color 0.12s ease;
}

[data-agents-tab="true"] .nm-filter-chip:hover {
  background: var(--nm-surface-hover);
  border-color: var(--nm-border-strong);
  color: var(--nm-fg);
}

[data-agents-tab="true"] .nm-filter-chip[data-active="true"] {
  background: var(--nm-primary-soft);
  border-color: var(--nm-primary-border);
  color: var(--nm-primary-text);
  font-weight: 600;
}

[data-agents-tab="true"] .nm-filter-chip:focus-visible {
  outline: 2px solid var(--nm-primary);
  outline-offset: 2px;
}

[data-agents-tab="true"] .nm-filter-chip-count {
  color: var(--nm-muted);
  font-variant-numeric: tabular-nums;
  font-weight: 500;
}

[data-agents-tab="true"] .nm-filter-chip[data-active="true"] .nm-filter-chip-count {
  color: inherit;
  opacity: 0.85;
}

[data-agents-tab="true"] .nm-agents-list {
  display: flex;
  flex-direction: column;
  width: 100%;
  min-width: 0;
}

[data-agents-tab="true"] .nm-agent-row {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(168px, 210px) auto;
  grid-template-areas: "main picker actions";
  align-items: center;
  gap: 10px 12px;
  padding: 10px 14px;
  border-top: 1px solid var(--border-primary, var(--nm-border));
  min-width: 0;
  transition: background 0.12s ease;
}

[data-agents-tab="true"] .nm-agent-row:first-child {
  border-top: none;
}

[data-agents-tab="true"] .nm-agent-row:hover {
  background: var(--nm-surface);
}

[data-agents-tab="true"] .nm-agent-main {
  grid-area: main;
  display: flex;
  align-items: flex-start;
  gap: 10px;
  min-width: 0;
}

[data-agents-tab="true"] .nm-agent-layers {
  display: flex;
  flex-direction: column;
  gap: 4px;
  flex: 1 1 auto;
  min-width: 0;
}

[data-agents-tab="true"] .nm-agent-top {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  flex-wrap: nowrap;
}

[data-agents-tab="true"] .nm-agent-name {
  font-size: 13px;
  font-weight: 600;
  color: var(--text-primary, var(--nm-fg));
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  min-width: 0;
}

[data-agents-tab="true"] .nm-agent-status {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 11.5px;
  color: var(--text-secondary, var(--nm-muted));
  white-space: nowrap;
  flex-shrink: 0;
}

[data-agents-tab="true"] .nm-agent-bottom {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 3px 10px;
  min-width: 0;
  font-size: 12px;
  color: var(--text-secondary, var(--nm-fg-secondary));
}

[data-agents-tab="true"] .nm-agent-model {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  min-width: 0;
  max-width: 100%;
  flex: 0 1 auto;
  overflow: hidden;
}

[data-agents-tab="true"] .nm-agent-model-name {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  min-width: 0;
  color: var(--text-primary, var(--nm-fg));
}

[data-agents-tab="true"] .nm-agent-metrics {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  flex-shrink: 0;
  white-space: nowrap;
}

[data-agents-tab="true"] .nm-agent-picker-wrap {
  grid-area: picker;
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  width: 100%;
}

[data-agents-tab="true"] .nm-agent-model-picker {
  display: flex;
  align-items: center;
  gap: 6px;
  width: 100%;
  min-width: 0;
  padding: 0 8px;
  height: 30px;
  border-radius: 8px;
  background: var(--nm-inset);
  border: 1px solid var(--nm-border);
  transition: border-color 0.12s ease;
}

[data-agents-tab="true"] .nm-agent-model-picker:focus-within {
  border-color: var(--nm-primary-border);
}

[data-agents-tab="true"] .nm-agent-model-picker select {
  flex: 1 1 auto;
  width: 100%;
  min-width: 0;
  border: none;
  background: transparent;
  color: var(--nm-fg);
  font-size: 12px;
  padding: 4px 0;
  outline: none;
  text-overflow: ellipsis;
  cursor: pointer;
}

[data-agents-tab="true"] .nm-agent-actions-wrap {
  grid-area: actions;
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 4px;
  flex-shrink: 0;
}

@container nm-agents (max-width: 720px) {
  [data-agents-tab="true"] .nm-agent-row {
    grid-template-columns: minmax(0, 1fr) auto;
    grid-template-areas:
      "main actions"
      "picker picker";
    align-items: start;
    gap: 8px 8px;
    padding: 11px 12px;
  }

  [data-agents-tab="true"] .nm-agent-picker-wrap {
    width: 100%;
  }

  [data-agents-tab="true"] .nm-agents-summary {
    padding: 10px 12px;
  }

  [data-agents-tab="true"] .nm-agents-filterbar {
    padding: 10px 12px;
  }
}

@media (max-width: 720px) {
  [data-agents-tab="true"] .nm-agent-row {
    grid-template-columns: minmax(0, 1fr) auto;
    grid-template-areas:
      "main actions"
      "picker picker";
    align-items: start;
    gap: 8px 8px;
    padding: 11px 12px;
  }

  [data-agents-tab="true"] .nm-agent-picker-wrap {
    width: 100%;
  }

  [data-agents-tab="true"] .nm-agents-summary {
    padding: 10px 12px;
  }

  [data-agents-tab="true"] .nm-agents-filterbar {
    padding: 10px 12px;
  }
}

@container nm-agents (max-width: 420px) {
  [data-agents-tab="true"] .nm-segmented .nm-seg-btn {
    padding: 5px 8px;
    font-size: var(--nm-seg-font-size-compact);
  }
}

@media (max-width: 420px) {
  [data-agents-tab="true"] .nm-segmented .nm-seg-btn {
    padding: 5px 8px;
    font-size: var(--nm-seg-font-size-compact);
  }
}
`;

function isFreeModel(modelId: string): boolean {
  const low = String(modelId || "").toLowerCase();
  return low.includes(":free") || low.includes("-free") || low.endsWith("free");
}

function normalizeSlug(raw: string | null | undefined): string {
  return String(raw || "")
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function toUtcDateKey(ms: number): string {
  const d = new Date(ms);
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}-${String(d.getUTCDate()).padStart(2, "0")}`;
}

function addUtcDays(dateKey: string, deltaDays: number): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey);
  if (!m) return dateKey;
  const base = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return toUtcDateKey(base + deltaDays * 86_400_000);
}

const SHARED_USAGE_CACHE_TTL_MS = 5 * 60 * 1000;

function readSharedPaginatedUsageCache(
  storage: KeyValueStorage | null,
  startDate30d: string,
  todayDateKey: string,
  pageSize: number,
  maxPages: number,
  nowMs: number,
  ttlMs: number
): UsageLogEntry[] | null {
  if (!storage) return null;
  const collected: UsageLogEntry[] = [];
  for (let page = 1; page <= maxPages; page++) {
    const key = `${NEXUSMIND_MCP_CACHE_PREFIX}usage_list_p${page}_${pageSize}_${startDate30d}_${todayDateKey}___`;
    let raw: string | null = null;
    try {
      raw = storage.getItem(key);
    } catch {
      return null;
    }
    if (!raw) {
      return page === 1 ? null : collected;
    }
    try {
      const env = JSON.parse(raw);
      const fetchedMs = Date.parse(env?.fetched_at || "");
      if (!Number.isFinite(fetchedMs) || Math.abs(nowMs - fetchedMs) > ttlMs) {
        return null;
      }
      const pageItems: UsageLogEntry[] = Array.isArray(env?.data?.items) ? env.data.items : [];
      collected.push(...pageItems);
      const totalPages = typeof env?.data?.pages === "number" ? env.data.pages : null;
      if (pageItems.length < pageSize || (totalPages !== null && page >= totalPages)) {
        break;
      }
    } catch {
      return null;
    }
  }
  return collected;
}

/**
 * Carrega gasto 30 d por agente via serviço MCP da T166 (`user_list_usage`),
 * reutilizando exatamente a mesma chave de cache (start_date/end_date/pageSize/maxPages)
 * que a tela Visão geral (`overview-data.ts`). Em caso de ausência de dados ou erro,
 * retorna mapa vazio para exibir "Sem uso nos últimos 30 dias" (nunca erro 401).
 */
export async function loadAgentUsage30dFromMcp(
  ctx: any,
  opts: {
    token: string;
    nowMs?: number;
    storage?: KeyValueStorage | null;
    maxPages?: number;
    preferMcp?: boolean;
    cacheTtlMs?: number;
  }
): Promise<Record<string, AgentUsage30dMetric>> {
  const tok = String(opts.token || "").trim();
  if (!tok || tok === "connected") return {};
  if (!shouldUseMcp(tok, opts.preferMcp)) return {};
  try {
    const nowMs = opts.nowMs ?? Date.now();
    const todayDateKey = toUtcDateKey(nowMs);
    const startDate30d = addUtcDays(todayDateKey, -29);
    const maxPages = opts.maxPages ?? 5;
    const pageSize = 100;
    const storage: KeyValueStorage | null =
      opts.storage !== undefined
        ? opts.storage
        : typeof localStorage !== "undefined" && localStorage
        ? localStorage
        : null;
    const cachedItems = readSharedPaginatedUsageCache(
      storage,
      startDate30d,
      todayDateKey,
      pageSize,
      maxPages,
      nowMs,
      opts.cacheTtlMs ?? SHARED_USAGE_CACHE_TTL_MS
    );
    if (cachedItems !== null) {
      return cachedItems.length > 0 ? buildAgentUsage30dMap(cachedItems) : {};
    }
    const mcp = createNexusMindMcpClient(ctx, {
      getToken: () => tok,
      storage,
      now: () => nowMs,
      userAgent: "BuzzDesktop/3.0",
    });
    const res = await mcp.fetchPaginatedUsageLogs({
      start_date: startDate30d,
      end_date: todayDateKey,
      maxPages,
      pageSize,
    });
    const items = Array.isArray(res.data?.items) ? res.data!.items : [];
    return items.length > 0 ? buildAgentUsage30dMap(items) : {};
  } catch {
    return {};
  }
}

export function getAgentInitials(name: string | null | undefined): string {
  const clean = String(name || "").trim();
  if (!clean) return "AG";
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0].charAt(0)}${parts[1].charAt(0)}`.toUpperCase();
  }
  return clean.slice(0, 2).toUpperCase();
}

export function formatAgentSpendPtBr(usd: number | null | undefined): string {
  if (typeof usd !== "number" || !Number.isFinite(usd) || usd <= 0) return "—";
  return `US$ ${usd.toLocaleString("pt-BR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatAgentRequestsPtBr(requests: number | null | undefined): string {
  if (typeof requests !== "number" || !Number.isFinite(requests) || requests <= 0) return "—";
  return Math.trunc(requests).toLocaleString("pt-BR");
}

export function formatAgentRelativeUsage(
  iso: string | null | undefined,
  nowMs: number = Date.now()
): string {
  if (!iso) return "—";
  const parsed = Date.parse(iso);
  if (!Number.isFinite(parsed)) return "—";
  const diffSec = Math.max(0, Math.floor((nowMs - parsed) / 1000));
  if (diffSec < 60) return "agora";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `há ${diffMin} min`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `há ${diffHours} h`;
  const diffDays = Math.floor(diffHours / 24);
  return diffDays === 1 ? "há 1 dia" : `há ${diffDays} dias`;
}

export function formatShortModelOptionLabel(modelId: string): string {
  const clean = String(modelId || "").trim();
  if (!clean) return "padrão";
  return clean.replace(/\s*\([^)]*\)\s*$/g, "").trim() || clean;
}

export function resolveAgentProviderBrand(modelId: string, providerId?: string): BrandKey {
  const lowModel = String(modelId || "").trim().toLowerCase();
  if (lowModel.startsWith("tier/")) return "unknown";
  return resolveBrandFromModelOrPlatform({
    model: modelId,
    groupId: providerId,
  });
}

export function resolveAgentProviderLabel(brand: BrandKey, modelId?: string, providerId?: string): string {
  const lowModel = String(modelId || "").trim().toLowerCase();
  const lowProv = String(providerId || "").trim().toLowerCase();
  if (lowModel.startsWith("tier/") || lowProv === "nexusmind_router") {
    return "Roteador";
  }
  return BRAND_DISPLAY_NAMES[brand] || "Outros";
}

export function buildAgentUsage30dMap(logs: readonly UsageLogEntry[]): Record<string, AgentUsage30dMetric> {
  const map: Record<string, AgentUsage30dMetric> = {};
  for (const entry of logs || []) {
    if (!entry || typeof entry !== "object") continue;
    const slug = extractAgentFromSessionId(entry.session_id);
    if (!slug || slug === UNATTRIBUTED_AGENT) continue;
    const key = normalizeSlug(slug);
    if (!key) continue;
    if (!map[key]) {
      map[key] = { cost30dUsd: 0, requests30d: 0, lastUsedAt: null };
    }
    const bucket = map[key];
    bucket.requests30d += 1;
    const costRaw = entry.actual_cost ?? entry.total_cost;
    const cost = typeof costRaw === "number" && Number.isFinite(costRaw) && costRaw > 0 ? costRaw : 0;
    bucket.cost30dUsd += cost;
    if (typeof entry.created_at === "string" && entry.created_at.trim()) {
      const ts = Date.parse(entry.created_at);
      const prevTs = bucket.lastUsedAt ? Date.parse(bucket.lastUsedAt) : NaN;
      if (Number.isFinite(ts) && (!Number.isFinite(prevTs) || ts > prevTs)) {
        bucket.lastUsedAt = entry.created_at;
      }
    }
  }
  return map;
}

export function resolveAgentUsageMetric(
  agent: Pick<BuzzAgentRow, "key" | "name">,
  usageMap: Record<string, AgentUsage30dMetric>
): AgentUsage30dMetric {
  if (!usageMap || typeof usageMap !== "object") {
    return { cost30dUsd: 0, requests30d: 0, lastUsedAt: null };
  }
  const candidates = new Set<string>();
  const keyNorm = normalizeSlug(agent.key);
  const nameNorm = normalizeSlug(agent.name);
  if (agent.key) candidates.add(agent.key);
  if (keyNorm) candidates.add(keyNorm);
  if (nameNorm) candidates.add(nameNorm);
  for (const base of [keyNorm, nameNorm]) {
    if (!base) continue;
    if (base.startsWith("orgfy-")) candidates.add(base.slice("orgfy-".length));
    if (base.startsWith("agent-")) candidates.add(base.slice("agent-".length));
  }
  for (const cand of candidates) {
    const direct = usageMap[cand];
    if (direct) return direct;
  }
  for (const [slug, metric] of Object.entries(usageMap)) {
    const slugNorm = normalizeSlug(slug);
    if (slugNorm && candidates.has(slugNorm)) return metric;
  }
  return { cost30dUsd: 0, requests30d: 0, lastUsedAt: null };
}

function readBuzzAgents(ctx: any): BuzzAgentRow[] {
  try {
    const snap = ctx?.agents?.snapshot?.() || {};
    const runningKeys = new Set<string>(
      Array.isArray(snap.running) ? snap.running.map((a: any) => String(a?.key || "")) : []
    );
    const seen = new Set<string>();
    const list: BuzzAgentRow[] = [];

    for (const pool of [snap.agents, snap.running]) {
      if (!Array.isArray(pool)) continue;
      for (const raw of pool) {
        const key = String(raw?.key || "").trim();
        if (!key || seen.has(key)) continue;
        seen.add(key);
        const cfg = raw?.config && typeof raw.config === "object" ? raw.config : {};
        const name = String(raw?.name || cfg?.name || key).trim() || key;
        const picture = typeof raw?.picture === "string" && raw.picture.trim() ? raw.picture.trim() : undefined;
        list.push({
          key,
          pubkey: typeof raw?.pubkey === "string" ? raw.pubkey : undefined,
          name,
          picture,
          running: runningKeys.has(key) || raw?.status === "running",
          provider: String(cfg?.provider || "padrão"),
          model: String(cfg?.model || "padrão"),
          harness: String(cfg?.harness || "goose"),
          config: cfg,
        });
      }
    }

    return list.sort((a, b) => {
      if (a.running !== b.running) return a.running ? -1 : 1;
      return a.name.localeCompare(b.name, "pt-BR");
    });
  } catch {
    return [];
  }
}

export function countBuzzAgentsFromSnapshot(ctx: any): number {
  return readBuzzAgents(ctx).length;
}

// TODO(T171): substituir esta barra local por `src/ui/FilterBar.tsx` quando T171 entrar na main.
interface LocalFilterChip {
  id: string;
  label: string;
  count?: number;
  icon?: any;
  active: boolean;
  onClick: () => void;
  dataAttrs?: Record<string, string>;
}

interface LocalFilterBarProps {
  search: string;
  onSearchChange: (val: string) => void;
  searchPlaceholder: string;
  statusFilter: AgentStatusFilter;
  onStatusFilterChange: (val: AgentStatusFilter) => void;
  totalCount: number;
  onlineCount: number;
  inactiveCount: number;
  sortBy: AgentSortOption;
  onSortChange: (val: AgentSortOption) => void;
  chips: LocalFilterChip[];
  hasActiveFilters: boolean;
  onClearFilters: () => void;
}

function renderLocalFilterBar(React: any, props: LocalFilterBarProps) {
  const h = React.createElement;
  return h(
    "div",
    { className: "nm-card nm-agents-filterbar", "data-agents-filterbar": "true" },
    h(
      "div",
      { className: "nm-agents-filter-row" },
      h("input", {
        type: "search",
        className: "nm-input nm-agents-search",
        placeholder: props.searchPlaceholder,
        "aria-label": props.searchPlaceholder,
        "data-agent-search": "true",
        value: props.search,
        onChange: (e: any) => props.onSearchChange(e.target.value),
      }),
      h(
        "div",
        { className: "nm-segmented", role: "group", "aria-label": "Filtrar por estado" },
        (
          [
            { id: "all", label: `Todos (${props.totalCount})` },
            { id: "online", label: `Online (${props.onlineCount})` },
            { id: "inactive", label: `Inativo (${props.inactiveCount})` },
          ] as Array<{ id: AgentStatusFilter; label: string }>
        ).map((st) =>
          h(
            "button",
            {
              key: st.id,
              type: "button",
              className: "nm-seg-btn",
              "data-active": props.statusFilter === st.id ? "true" : "false",
              "data-agent-filter-status": st.id,
              "aria-pressed": props.statusFilter === st.id ? "true" : "false",
              onClick: () => props.onStatusFilterChange(st.id),
            },
            st.label
          )
        )
      ),
      h(
        "select",
        {
          className: "nm-select nm-agents-sort",
          "aria-label": "Ordenar agentes",
          "data-agent-sort": "true",
          value: props.sortBy,
          onChange: (e: any) => props.onSortChange(e.target.value as AgentSortOption),
        },
        h("option", { value: "spend" }, "Ordenar: gasto 30 d"),
        h("option", { value: "name" }, "Ordenar: nome"),
        h("option", { value: "last_used" }, "Ordenar: último uso")
      )
    ),
    h(
      "div",
      { className: "nm-agents-chips", role: "group", "aria-label": "Filtros por uso e provedor" },
      props.chips.map((chip) =>
        h(
          "button",
          {
            key: chip.id,
            type: "button",
            className: "nm-filter-chip",
            "data-active": chip.active ? "true" : "false",
            "aria-pressed": chip.active ? "true" : "false",
            onClick: chip.onClick,
            ...(chip.dataAttrs || {}),
          },
          chip.icon || null,
          h("span", null, chip.label),
          typeof chip.count === "number" &&
            h("span", { className: "nm-filter-chip-count" }, `${chip.count}`)
        )
      ),
      props.hasActiveFilters &&
        h(
          "button",
          {
            type: "button",
            className: "nm-btn",
            "data-variant": "ghost",
            "data-agent-clear-filters": "true",
            onClick: props.onClearFilters,
            style: { padding: "4px 8px", fontSize: "11.5px" },
          },
          "Limpar filtros"
        )
    )
  );
}

export function createNexusMindAgentsTabComponent(
  ctx: Context,
  groups: Record<string, CanonicalGroupDef>
) {
  const React = ctx.react;
  const h = React.createElement;
  const NexusAgentActivityDrawer = createNexusAgentActivityDrawer(ctx);

  return function NexusMindAgentsTab({
    models,
    disabledModels,
    modelTests,
    onNotify,
    vipPolicy,
    onToggleVipAgent,
    onFailoverAgent,
    agentUsageBySlug,
    renderModelMark,
    hostUI,
    nowMs,
  }: NexusMindAgentsTabProps) {
    const [agents, setAgents] = React.useState<BuzzAgentRow[]>(() => readBuzzAgents(ctx));
    const [search, setSearch] = React.useState<string>("");
    const [statusFilter, setStatusFilter] = React.useState<AgentStatusFilter>("all");
    const [filterOnlyUsed30d, setFilterOnlyUsed30d] = React.useState<boolean>(false);
    const [filterProvider, setFilterProvider] = React.useState<string>("all");
    const [filterOnlyFree, setFilterOnlyFree] = React.useState<boolean>(false);
    const [sortBy, setSortBy] = React.useState<AgentSortOption>("spend");
    const [savingKey, setSavingKey] = React.useState<string | null>(null);
    const [draftModelByAgent, setDraftModelByAgent] = React.useState<Record<string, string>>({});
    const [bestModelInfo, setBestModelInfo] = React.useState<{ model: string; group: string } | null>(null);
    const [activityTarget, setActivityTarget] = React.useState<NexusAgentActivityTarget | null>(null);
    const [unusedExpanded, setUnusedExpanded] = React.useState<boolean>(false);

    const refreshAgents = React.useCallback(() => {
      setAgents(readBuzzAgents(ctx));
    }, []);

    // Live subscription to Buzz agents state
    React.useEffect(() => {
      refreshAgents();
      const agentsApi = (ctx as any)?.agents;
      if (typeof agentsApi?.subscribe === "function") {
        try {
          const unsub = agentsApi.subscribe(() => {
            refreshAgents();
          });
          return () => {
            if (typeof unsub === "function") unsub();
          };
        } catch {}
      }
      return undefined;
    }, [refreshAgents]);

    // Compute best ranked model for 1-click assignment
    React.useEffect(() => {
      let active = true;
      loadGatewayUsageByModel(ctx)
        .then((loaded) => {
          if (!active) return;
          const policy = loadSavedRoutingPolicy();
          const snap = buildModelRankingSnapshot({
            catalogModels: models,
            groups,
            usageByModel: loaded.byModel,
            usageSampleSize: loaded.sampleSize,
            liveProbes: modelTests,
            disabledModels,
            tier: "tier2_balanced",
            policy,
          });
          const top = snap.bestByTier.tier2_balanced || snap.bestByTier.geral;
          if (top?.model && top?.group) {
            setBestModelInfo({ model: top.model, group: top.group });
          }
        })
        .catch(() => {});
      return () => {
        active = false;
      };
    }, [models, disabledModels, modelTests]);

    const hostIcons = React.useMemo(() => {
      const fromCtx = detectHostBrandIcons(ctx);
      if (fromCtx.foundNames.length > 0 || !hostUI) return fromCtx;
      return detectHostBrandIcons(hostUI);
    }, [hostUI]);

    const safeHostUI = React.useMemo(() => {
      if (!hostUI || typeof hostUI !== "object") return null;
      const safeRead = (obj: any, key: string) => {
        try {
          return obj[key];
        } catch {
          return undefined;
        }
      };
      const IconButton = safeRead(hostUI, "IconButton");
      const Tooltip = safeRead(hostUI, "Tooltip");
      if (typeof IconButton !== "function" && typeof Tooltip !== "function") return null;
      return {
        IconButton: typeof IconButton === "function" ? IconButton : undefined,
        Tooltip: typeof Tooltip === "function" ? Tooltip : undefined,
      };
    }, [hostUI]);

    const effectiveUsageMap = agentUsageBySlug ?? {};

    const activeCatalogOptions = React.useMemo(() => {
      const disabledSet = new Set(disabledModels || []);
      const list = (models || [])
        .filter((m) => m?.id && !disabledSet.has(m.id))
        .map((m) => ({
          id: String(m.id),
          group: String(m.primaryGroup || (Array.isArray(m.groups) && m.groups[0]) || ""),
        }));
      if (list.length > 0) return list;
      return Object.values(groups || {}).map((g) => ({ id: g.defaultModel, group: g.id }));
    }, [models, disabledModels]);

    const enrichedAgents = React.useMemo(() => {
      return agents.map((agent) => {
        const usage = resolveAgentUsageMetric(agent, effectiveUsageMap);
        const hasUsage = usage.cost30dUsd > 0 || usage.requests30d > 0 || Boolean(usage.lastUsedAt);
        const brand = resolveAgentProviderBrand(agent.model, agent.provider);
        const isRouterTier =
          agent.model.toLowerCase().startsWith("tier/") ||
          agent.provider.toLowerCase() === "nexusmind_router";
        const providerBucket = isRouterTier ? "router" : brand;
        const providerLabel = resolveAgentProviderLabel(brand, agent.model, agent.provider);
        const lastUsedMs = usage.lastUsedAt ? Date.parse(usage.lastUsedAt) : NaN;
        return {
          agent,
          usage,
          hasUsage,
          brand,
          providerBucket,
          providerLabel,
          lastUsedMs: Number.isFinite(lastUsedMs) ? lastUsedMs : 0,
        };
      });
    }, [agents, effectiveUsageMap]);

    const providerChipStats = React.useMemo(() => {
      const counts = new Map<
        string,
        { key: string; brand: BrandKey; label: string; count: number; sampleModel: string }
      >();
      for (const item of enrichedAgents) {
        const cur = counts.get(item.providerBucket);
        if (cur) {
          cur.count += 1;
        } else {
          counts.set(item.providerBucket, {
            key: item.providerBucket,
            brand: item.brand,
            label: item.providerLabel,
            count: 1,
            sampleModel: item.agent.model,
          });
        }
      }
      return Array.from(counts.values()).sort((a, b) => {
        if (b.count !== a.count) return b.count - a.count;
        return a.label.localeCompare(b.label, "pt-BR");
      });
    }, [enrichedAgents]);

    const filteredEnriched = React.useMemo(() => {
      const q = search.trim().toLowerCase();
      const filtered = enrichedAgents.filter((item) => {
        const { agent, hasUsage, providerBucket, providerLabel } = item;
        if (statusFilter === "online" && !agent.running) return false;
        if (statusFilter === "inactive" && agent.running) return false;
        if (filterOnlyUsed30d && !hasUsage) return false;
        if (filterProvider !== "all" && providerBucket !== filterProvider) return false;
        if (filterOnlyFree && !isFreeModel(agent.model)) return false;
        if (
          q &&
          !agent.name.toLowerCase().includes(q) &&
          !agent.model.toLowerCase().includes(q) &&
          !agent.provider.toLowerCase().includes(q) &&
          !providerLabel.toLowerCase().includes(q)
        ) {
          return false;
        }
        return true;
      });

      return filtered.sort((a, b) => {
        if (sortBy === "name") {
          return a.agent.name.localeCompare(b.agent.name, "pt-BR");
        }
        if (sortBy === "last_used") {
          if (b.lastUsedMs !== a.lastUsedMs) return b.lastUsedMs - a.lastUsedMs;
          if (b.usage.cost30dUsd !== a.usage.cost30dUsd) {
            return b.usage.cost30dUsd - a.usage.cost30dUsd;
          }
          return a.agent.name.localeCompare(b.agent.name, "pt-BR");
        }
        if (b.usage.cost30dUsd !== a.usage.cost30dUsd) {
          return b.usage.cost30dUsd - a.usage.cost30dUsd;
        }
        if (b.usage.requests30d !== a.usage.requests30d) {
          return b.usage.requests30d - a.usage.requests30d;
        }
        if (a.agent.running !== b.agent.running) {
          return a.agent.running ? -1 : 1;
        }
        return a.agent.name.localeCompare(b.agent.name, "pt-BR");
      });
    }, [enrichedAgents, search, statusFilter, filterOnlyUsed30d, filterProvider, filterOnlyFree, sortBy]);

    const hasActiveFilters =
      search.trim().length > 0 ||
      statusFilter !== "all" ||
      filterOnlyUsed30d ||
      filterProvider !== "all" ||
      filterOnlyFree;

    const usedAgents = React.useMemo(
      () => filteredEnriched.filter((item) => item.hasUsage),
      [filteredEnriched]
    );
    const unusedAgents = React.useMemo(
      () => filteredEnriched.filter((item) => !item.hasUsage),
      [filteredEnriched]
    );

    const shouldCollapseUnused =
      !hasActiveFilters && sortBy === "spend" && usedAgents.length > 0 && unusedAgents.length > 0;
    const primaryRows = shouldCollapseUnused ? usedAgents : filteredEnriched;
    const collapsibleUnusedRows = shouldCollapseUnused ? unusedAgents : [];
    const showUnusedRows = unusedExpanded;

    const freeAgentsCount = React.useMemo(
      () => agents.filter((a) => isFreeModel(a.model)).length,
      [agents]
    );
    const runningCount = React.useMemo(
      () => agents.filter((a) => a.running).length,
      [agents]
    );
    const inactiveCount = Math.max(0, agents.length - runningCount);
    const used30dTotalCount = React.useMemo(
      () => enrichedAgents.filter((item) => item.hasUsage).length,
      [enrichedAgents]
    );
    const totalSpend30d = React.useMemo(
      () => enrichedAgents.reduce((acc, item) => acc + item.usage.cost30dUsd, 0),
      [enrichedAgents]
    );

    const ROUTER_TIER_OPTIONS = [
      { id: "tier/vip-iris", group: "nexusmind_router", label: "tier/vip-iris" },
      { id: "tier/diretoria", group: "nexusmind_router", label: "tier/diretoria" },
      { id: "tier/frontier", group: "nexusmind_router", label: "tier/frontier" },
      { id: "tier/reasoning", group: "nexusmind_router", label: "tier/reasoning" },
      { id: "tier/code", group: "nexusmind_router", label: "tier/code" },
      { id: "tier/fast", group: "nexusmind_router", label: "tier/fast" },
    ];

    const resolveDefaultTierForAgent = (agentName: string): string => {
      const low = String(agentName || "").toLowerCase();
      if (/\biris\b/.test(low)) return "tier/vip-iris";
      if (/(\bbento\b(?!\s*arquit)|conselho|board|\bcoo\b|\bceo\b|\bcfo\b|\bcto\b|\bcro\b|\bcpo\b|\bcgo\b|lara)/.test(low) && !/arquit/.test(low)) {
        return "tier/diretoria";
      }
      if (/(arquit|teo|vera|hugo|revis|\bqa\b|segur|secur)/.test(low)) return "tier/reasoning";
      if (/(\bpo\b|or[aá]culo|scout|cron|pesquisa|\bsol\b)/.test(low)) return "tier/fast";
      return "tier/code";
    };

    const resolveBrandHintGroup = (
      modelId: string,
      currentAgentModel?: string,
      currentAgentProvider?: string
    ): string | undefined => {
      const low = String(modelId || "").toLowerCase();
      if (low.startsWith("tier/")) return "nexusmind_router";
      const found = activeCatalogOptions.find((o) => o.id === modelId);
      if (found?.group) return found.group;
      if (currentAgentModel && modelId === currentAgentModel && currentAgentProvider) {
        return currentAgentProvider;
      }
      return undefined;
    };

    const findGroupByPlatform = (platform: string): string | null => {
      const vals = Object.values(groups || {});
      const hit =
        vals.find((g) => g?.platformKey === platform && g?.defaultKey) ||
        vals.find((g) => g?.platformKey === platform);
      return hit?.id || null;
    };

    const resolveGroupForModel = (modelId: string): string => {
      const low = String(modelId || "").toLowerCase();
      if (low.startsWith("tier/")) return "nexusmind_router";
      const found = activeCatalogOptions.find((o) => o.id === modelId);
      if (found?.group) return found.group;
      if (low.includes("grok")) return findGroupByPlatform("grok") || "nexusmind_openai";
      if (low.includes("gemini")) {
        return findGroupByPlatform("gemini") || findGroupByPlatform("antigravity") || "nexusmind_openai";
      }
      if (low.includes("thinking") || low.includes("antigravity")) {
        return findGroupByPlatform("antigravity") || "nexusmind_openai";
      }
      if (low.includes("claude")) return findGroupByPlatform("anthropic") || "nexusmind_openai";
      return findGroupByPlatform("openai") || Object.keys(groups || {})[0] || "nexusmind_openai";
    };

    const [applyingAllTiers, setApplyingAllTiers] = React.useState<boolean>(false);

    const handleApplyTiersToAll = async () => {
      const agentsApi = (ctx as any)?.agents;
      if (typeof agentsApi?.save !== "function") {
        onNotify({ type: "error", text: "API ctx.agents.save() indisponível neste runtime." });
        return;
      }
      setApplyingAllTiers(true);
      let updated = 0;
      try {
        const currentList = readBuzzAgents(ctx);
        for (const ag of currentList) {
          const targetTier = resolveDefaultTierForAgent(ag.name);
          const alreadyOnTier =
            ag.provider.toLowerCase() === "nexusmind_router" &&
            ag.model.toLowerCase() === targetTier;
          if (alreadyOnTier) continue;
          const nextCfg = {
            ...(ag.config && typeof ag.config === "object" ? ag.config : {}),
            provider: "nexusmind_router",
            model: targetTier,
          };
          try {
            await agentsApi.save(ag.key, { config: nextCfg });
            updated += 1;
          } catch {}
        }
        refreshAgents();
        onNotify({
          type: "success",
          text: updated > 0
            ? `${updated} agente(s) migrado(s) para nexusmind_router / tier/* com sucesso.`
            : "Todos os agentes já estão padronizados no Roteador Local (tier/*).",
        });
      } finally {
        setApplyingAllTiers(false);
      }
    };

    const handleSaveAgentModel = async (agent: BuzzAgentRow, targetModel: string, targetGroup?: string) => {
      const agentsApi = (ctx as any)?.agents;
      if (typeof agentsApi?.save !== "function") {
        onNotify({ type: "error", text: "API ctx.agents.save() indisponível neste runtime." });
        return;
      }
      const providerId = targetGroup || resolveGroupForModel(targetModel);
      setSavingKey(agent.key);
      try {
        const fresh = readBuzzAgents(ctx).find((a) => a.key === agent.key) || agent;
        const nextCfg = {
          ...(fresh.config && typeof fresh.config === "object" ? fresh.config : {}),
          provider: providerId,
          model: targetModel,
        };
        await agentsApi.save(agent.key, { config: nextCfg });
        refreshAgents();
        onNotify({
          type: "success",
          text: `${agent.name} atualizado para ${targetModel} (${providerId.replace("nexusmind_", "")}).`,
        });
        try {
          (ctx as any)?.notifications?.notify?.({
            title: "NexusMind Gateway",
            body: `${agent.name} → ${targetModel}`,
          });
        } catch {}
      } catch (err: any) {
        onNotify({
          type: "error",
          text: `Falha ao atualizar ${agent.name}: ${err?.message || err}`,
        });
      } finally {
        setSavingKey(null);
      }
    };

    const handleOpenOrgfyFactory = () => {
      try {
        (ctx as any)?.navigation?.open?.({
          version: 1,
          kind: "page",
          pluginId: "digital.cortexx.orgfy",
          pageId: "orgfy",
        });
      } catch {}
    };

    const renderMark = (modelId: string, groupId?: string, size: number = 16) => {
      if (size === 16 && typeof renderModelMark === "function") {
        return renderModelMark(modelId, groupId);
      }
      const brand = resolveAgentProviderBrand(modelId, groupId);
      const label = resolveAgentProviderLabel(brand, modelId, groupId);
      const isRouterTier =
        String(modelId || "").toLowerCase().startsWith("tier/") ||
        String(groupId || "").toLowerCase() === "nexusmind_router";
      return renderBrandIcon(React, {
        brand,
        model: isRouterTier ? label : modelId,
        groupId,
        groupLabel: label,
        size,
        hostIcons,
        title: label,
      });
    };

    const renderAgentRow = (item: {
      agent: BuzzAgentRow;
      usage: AgentUsage30dMetric;
      hasUsage: boolean;
    }) => {
      const { agent, usage } = item;
      const isSaving = savingKey === agent.key;
      const agentIsFree = isFreeModel(agent.model);
      const selectedDraft = draftModelByAgent[agent.key] ?? agent.model;
      const pickerHintGroup = resolveBrandHintGroup(selectedDraft, agent.model, agent.provider);
      const hasPendingChange = Boolean(selectedDraft && selectedDraft !== agent.model);
      const isVip = Boolean(vipPolicy && isVipAgent(agent.name, vipPolicy));
      const canUseTop1 = Boolean(
        bestModelInfo && !isVip && agent.model !== bestModelInfo.model
      );
      const modelMark = renderMark(agent.model, agent.provider, 16);
      const pickerBrand = resolveAgentProviderBrand(selectedDraft, pickerHintGroup);
      const pickerLabel = resolveAgentProviderLabel(pickerBrand, selectedDraft, pickerHintGroup);
      const pickerIsRouterTier =
        String(selectedDraft || "").toLowerCase().startsWith("tier/") ||
        String(pickerHintGroup || "").toLowerCase() === "nexusmind_router";
      const pickerMark = renderBrandIcon(React, {
        brand: pickerBrand,
        model: pickerIsRouterTier ? pickerLabel : selectedDraft,
        groupId: pickerHintGroup,
        groupLabel: pickerLabel,
        size: 16,
        hostIcons,
        title: pickerLabel,
      });
      const spendLabel = formatAgentSpendPtBr(usage.cost30dUsd);
      const reqLabel = formatAgentRequestsPtBr(usage.requests30d);
      const lastUsedLabel = formatAgentRelativeUsage(usage.lastUsedAt, nowMs);

      return h(
        "div",
        {
          key: agent.key,
          className: "nm-agent-row",
          role: "listitem",
          "data-agent-row": agent.key,
        },
        // Bloco principal em 2 camadas:
        //   Camada 1: avatar sem fundo + nome + VIP + LED
        //   Camada 2: BrandIcon + modelo em 1 linha (reticências + title) + gasto 30 d + último uso
        h(
          "div",
          { className: "nm-agent-main" },
          agent.picture
            ? h("img", {
                src: agent.picture,
                alt: agent.name,
                "data-agent-avatar": "image",
                style: {
                  width: "30px",
                  height: "30px",
                  objectFit: "contain",
                  display: "block",
                  flexShrink: 0,
                  marginTop: "2px",
                },
              })
            : h(
                "span",
                {
                  "data-agent-avatar": "initials",
                  "aria-hidden": "true",
                  style: {
                    width: "30px",
                    height: "30px",
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: "12px",
                    fontWeight: 600,
                    color: "var(--text-secondary, var(--nm-fg-secondary))",
                    flexShrink: 0,
                    marginTop: "2px",
                  },
                },
                getAgentInitials(agent.name)
              ),
          h(
            "div",
            { className: "nm-agent-layers" },
            h(
              "div",
              { className: "nm-agent-top" },
              h("span", { className: "nm-agent-name", title: agent.name }, agent.name),
              isVip &&
                h(
                  "span",
                  {
                    className: "nm-pill",
                    "data-tone": "warn",
                    style: { fontSize: "10px", padding: "1px 6px", flexShrink: 0 },
                  },
                  "VIP"
                ),
              h(
                "span",
                { className: "nm-agent-status" },
                h("span", {
                  "data-agent-led": agent.running ? "online" : "inactive",
                  style: {
                    width: "6px",
                    height: "6px",
                    borderRadius: "50%",
                    backgroundColor: agent.running ? "var(--nm-ok)" : "var(--nm-muted)",
                    flexShrink: 0,
                  },
                }),
                agent.running ? "Online" : "Inativo"
              )
            ),
            h(
              "div",
              { className: "nm-agent-bottom" },
              h(
                "span",
                { className: "nm-agent-model" },
                modelMark
                  ? h(
                      "span",
                      {
                        "data-agent-model-mark": "true",
                        style: { display: "inline-flex", alignItems: "center", flexShrink: 0 },
                      },
                      modelMark
                    )
                  : null,
                h(
                  "span",
                  {
                    className: "nm-agent-model-name",
                    "data-agent-model-name": agent.key,
                    title: agent.model,
                  },
                  agent.model
                ),
                agentIsFree &&
                  h(
                    "span",
                    {
                      className: "nm-pill",
                      "data-tone": "warn",
                      style: { fontSize: "10px", padding: "1px 6px", flexShrink: 0 },
                    },
                    "Grátis"
                  )
              ),
              h(
                "span",
                { className: "nm-agent-metrics" },
                h(
                  "span",
                  {
                    className: "nm-num",
                    "data-agent-spend": agent.key,
                    title: usage.requests30d > 0 ? `${spendLabel} em 30 d (${reqLabel} req)` : "Gasto nos últimos 30 dias",
                    style: {
                      fontWeight: usage.cost30dUsd > 0 ? 600 : 400,
                      color:
                        usage.cost30dUsd > 0
                          ? "var(--text-primary, var(--nm-fg))"
                          : "var(--text-tertiary, var(--nm-muted))",
                    },
                  },
                  spendLabel
                ),
                h(
                  "span",
                  {
                    className: "nm-num",
                    "data-agent-last-used": agent.key,
                    title: usage.lastUsedAt ? `Último uso: ${usage.lastUsedAt}` : "Sem uso recente",
                    style: { color: "var(--text-secondary, var(--nm-muted))" },
                  },
                  lastUsedLabel
                )
              )
            )
          )
        ),

        // Seletor "Trocar modelo" com logo do provedor do item escolhido e rótulos curtos
        h(
          "div",
          { className: "nm-agent-picker-wrap" },
          h(
            "div",
            {
              className: "nm-agent-model-picker",
              "data-agent-picker-wrap": agent.key,
              "data-agent-picker-brand": pickerBrand,
            },
            h(
              "span",
              {
                "data-agent-picker-mark": agent.key,
                style: { display: "inline-flex", alignItems: "center", flexShrink: 0 },
              },
              pickerMark
            ),
            h(
              "select",
              {
                "data-agent-model-select": agent.key,
                "aria-label": `Modelo de ${agent.name}`,
                title: selectedDraft,
                value: selectedDraft,
                onChange: (e: any) =>
                  setDraftModelByAgent((prev) => ({ ...prev, [agent.key]: e.target.value })),
              },
              !ROUTER_TIER_OPTIONS.some((o) => o.id === agent.model) &&
                !activeCatalogOptions.some((o) => o.id === agent.model) &&
                h(
                  "option",
                  { key: "__current", value: agent.model },
                  formatShortModelOptionLabel(agent.model)
                ),
              h(
                "optgroup",
                { key: "__tiers", label: "Roteador local" },
                ROUTER_TIER_OPTIONS.map((opt) =>
                  h("option", { key: opt.id, value: opt.id }, formatShortModelOptionLabel(opt.label))
                )
              ),
              h(
                "optgroup",
                { key: "__models", label: "Modelos diretos" },
                activeCatalogOptions.slice(0, 80).map((opt) =>
                  h("option", { key: opt.id, value: opt.id }, formatShortModelOptionLabel(opt.id))
                )
              )
            )
          ),
          hasPendingChange &&
            h(
              "button",
              {
                type: "button",
                className: "nm-btn",
                "data-variant": "primary",
                "data-agent-save": agent.key,
                onClick: () => handleSaveAgentModel(agent, selectedDraft),
                disabled: isSaving,
                style: { padding: "5px 10px", fontSize: "11.5px", flexShrink: 0 },
              },
              isSaving ? "Salvando..." : "Salvar"
            )
        ),

        // Ações visíveis em ícones IconAction (16 px com aria-label e tooltip)
        h(
          "div",
          { className: "nm-agent-actions-wrap" },
          h(
            "div",
            { className: "nm-icon-action-bar", "data-agent-actions": agent.key },
            renderIconAction(React, {
              kind: "test",
              "aria-label": `Atividade de ${agent.name}`,
              title: `Atividade — ver histórico de ${agent.name}`,
              hostUI: safeHostUI,
              onClick: () => {
                setActivityTarget({
                  agentKey: agent.key,
                  pubkey: agent.pubkey,
                  name: agent.name,
                  opening: Date.now(),
                });
              },
              dataAttrs: {
                "data-agent-action": "activity",
                "data-agent-key": agent.key,
              },
            }),
            onToggleVipAgent &&
              vipPolicy &&
              renderIconAction(React, {
                kind: "vip",
                "aria-label": isVip
                  ? `Remover proteção VIP de ${agent.name}`
                  : `Proteger ${agent.name} como VIP`,
                title: isVip
                  ? "VIP ativo — protegido contra troca automática"
                  : "Proteger como agente VIP",
                active: isVip,
                hostUI: safeHostUI,
                onClick: () => onToggleVipAgent(agent.name),
                dataAttrs: {
                  "data-agent-action": "vip",
                  "data-agent-key": agent.key,
                },
              }),
            onFailoverAgent &&
              renderIconAction(React, {
                kind: "power",
                "aria-label": `Failover de ${agent.name}`,
                title: `Failover — trocar modelo de ${agent.name} respeitando isolamento VIP`,
                disabled: isSaving,
                busy: isSaving,
                hostUI: safeHostUI,
                onClick: async () => {
                  setSavingKey(agent.key);
                  try {
                    await onFailoverAgent(agent.key);
                    refreshAgents();
                  } finally {
                    setSavingKey(null);
                  }
                },
                dataAttrs: {
                  "data-agent-action": "failover",
                  "data-agent-key": agent.key,
                },
              }),
            canUseTop1 &&
              renderIconAction(React, {
                kind: "qualify",
                "aria-label": `Usar modelo #1 em ${agent.name}`,
                title: `Usar #1 (${bestModelInfo!.model})`,
                disabled: isSaving,
                busy: isSaving,
                hostUI: safeHostUI,
                onClick: () =>
                  handleSaveAgentModel(agent, bestModelInfo!.model, bestModelInfo!.group),
                dataAttrs: {
                  "data-agent-action": "use-top1",
                  "data-agent-key": agent.key,
                },
              })
          )
        )
      );
    };

    const filterChips: LocalFilterChip[] = [
      {
        id: "used-30d",
        label: "Com uso em 30 d",
        count: used30dTotalCount,
        active: filterOnlyUsed30d,
        onClick: () => setFilterOnlyUsed30d((prev) => !prev),
        dataAttrs: { "data-agent-filter-used30d": "true" },
      },
      ...(freeAgentsCount > 0
        ? [
            {
              id: "only-free",
              label: "Só :free",
              count: freeAgentsCount,
              active: filterOnlyFree,
              onClick: () => setFilterOnlyFree((prev) => !prev),
              dataAttrs: { "data-agent-filter-free": "true" },
            },
          ]
        : []),
      ...providerChipStats.map((prov) => ({
        id: `prov:${prov.key}`,
        label: prov.label,
        count: prov.count,
        icon: renderBrandIcon(React, {
          brand: prov.brand,
          model: prov.key === "router" ? prov.label : prov.sampleModel,
          groupLabel: prov.label,
          size: 14,
          hostIcons,
          title: prov.label,
        }),
        active: filterProvider === prov.key,
        onClick: () => setFilterProvider((prev) => (prev === prov.key ? "all" : prov.key)),
        dataAttrs: { "data-agent-provider-chip": prov.key },
      })),
    ];

    const handleClearFilters = () => {
      setSearch("");
      setStatusFilter("all");
      setFilterOnlyUsed30d(false);
      setFilterProvider("all");
      setFilterOnlyFree(false);
    };

    return h(
      "div",
      { "data-agents-tab": "true" },
      h("style", { "data-nm-agents-icon-actions": "true" }, ICON_ACTION_CSS),
      h("style", { "data-nm-agents-v5": "true" }, AGENTS_V5_CSS),

      // 1. Barra de Resumo e Ações globais
      h(
        "div",
        { className: "nm-card nm-agents-summary" },
        h(
          "div",
          { className: "nm-agents-summary-stats" },
          h(
            "span",
            { className: "nm-num" },
            "Agentes: ",
            h("strong", { style: { color: "var(--text-primary, var(--nm-fg))" } }, `${agents.length}`)
          ),
          h(
            "span",
            { className: "nm-pill", "data-tone": "ok" },
            `${runningCount} online`
          ),
          totalSpend30d > 0
            ? h(
                "span",
                { className: "nm-num" },
                "Gasto 30 d: ",
                h("strong", { style: { color: "var(--text-primary, var(--nm-fg))" } }, formatAgentSpendPtBr(totalSpend30d))
              )
            : agents.length > 0 &&
              h(
                "span",
                { "data-agents-empty-usage": "true", style: { color: "var(--text-secondary, var(--nm-muted))" } },
                "Sem uso nos últimos 30 dias"
              ),
          freeAgentsCount > 0 &&
            h(
              "span",
              { className: "nm-pill", "data-tone": "warn" },
              `${freeAgentsCount} usando :free`
            ),
          bestModelInfo &&
            h(
              "span",
              {
                className: "nm-pill nm-agents-top1-pill",
                "data-tone": "accent",
                title: `Modelo #1 no ranking: ${bestModelInfo.model}`,
              },
              `#1 ${bestModelInfo.model}`
            )
        ),
        h(
          "div",
          { className: "nm-agents-summary-actions" },
          h(
            "button",
            {
              type: "button",
              className: "nm-btn",
              "data-variant": "primary",
              disabled: applyingAllTiers,
              onClick: handleApplyTiersToAll,
              title: "Padroniza todos os agentes no Roteador Local (nexusmind_router / tier/*)",
              style: { padding: "5px 10px", fontSize: "12px" },
            },
            applyingAllTiers ? "Aplicando tiers..." : "Aplicar tiers em todos"
          ),
          h(
            "button",
            {
              type: "button",
              className: "nm-btn",
              onClick: refreshAgents,
              style: { padding: "5px 10px", fontSize: "12px" },
            },
            "Atualizar"
          ),
          h(
            "button",
            {
              type: "button",
              className: "nm-btn",
              "data-variant": "soft",
              onClick: handleOpenOrgfyFactory,
              title: "Abrir OrgFy Factory via navegação nativa do Buzz",
              style: { padding: "5px 10px", fontSize: "12px" },
            },
            "OrgFy Factory ↗"
          )
        )
      ),

      // 2. Filtros leves (busca, estado, uso em 30 d, chips de provedor com logo e contagem, ordenação)
      renderLocalFilterBar(React, {
        search,
        onSearchChange: setSearch,
        searchPlaceholder: "Buscar agente ou modelo",
        statusFilter,
        onStatusFilterChange: setStatusFilter,
        totalCount: agents.length,
        onlineCount: runningCount,
        inactiveCount,
        sortBy,
        onSortChange: setSortBy,
        chips: filterChips,
        hasActiveFilters,
        onClearFilters: handleClearFilters,
      }),

      // 3. Lista responsiva em 2 camadas (sem rolagem lateral em 420 / 760 / 1100 px)
      h(
        "div",
        { className: "nm-card", "data-agents-card": "true" },
        h(
          "div",
          { className: "nm-agents-list", role: "list", "aria-label": "Lista de agentes" },
          primaryRows.length === 0
            ? h(
                "div",
                {
                  style: {
                    padding: "24px 16px",
                    textAlign: "center",
                    fontSize: "12.5px",
                    color: "var(--nm-muted)",
                  },
                },
                agents.length === 0
                  ? "Nenhum agente retornado por ctx.agents.snapshot()."
                  : "Nenhum agente corresponde ao filtro atual."
              )
            : primaryRows.map(renderAgentRow)
        ),

        // 4. Agentes sem uso nos últimos 30 dias (recolhido por padrão quando sem filtros)
        collapsibleUnusedRows.length > 0 &&
          h(
            "div",
            {
              "data-agents-unused-group": "true",
              style: {
                borderTop: "1px solid var(--border-primary, var(--nm-border))",
              },
            },
            h(
              "button",
              {
                type: "button",
                "data-agents-unused-toggle": "true",
                "aria-expanded": showUnusedRows ? "true" : "false",
                onClick: () => setUnusedExpanded((prev) => !prev),
                style: {
                  width: "100%",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  padding: "11px 14px",
                  border: "none",
                  backgroundColor: "transparent",
                  color: "var(--text-secondary, var(--nm-fg-secondary))",
                  fontSize: "12.5px",
                  fontWeight: 500,
                  cursor: "pointer",
                  textAlign: "left",
                },
              },
              h(
                "span",
                { className: "nm-num" },
                `Sem uso nos últimos 30 dias (${collapsibleUnusedRows.length})`
              ),
              h(
                "span",
                { style: { color: "var(--affordance-accent-prominent, var(--nm-primary-text))", fontWeight: 600 } },
                showUnusedRows ? "Ocultar" : "Mostrar"
              )
            ),
            showUnusedRows &&
              h(
                "div",
                {
                  className: "nm-agents-list",
                  role: "list",
                  "data-agents-unused-list": "true",
                  style: { borderTop: "1px solid var(--border-primary, var(--nm-border))" },
                },
                collapsibleUnusedRows.map(renderAgentRow)
              )
          )
      ),
      h(NexusAgentActivityDrawer, {
        target: activityTarget,
        onClose: () => setActivityTarget(null),
      })
    );
  };
}
