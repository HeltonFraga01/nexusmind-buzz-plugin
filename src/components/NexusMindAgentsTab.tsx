// ─────────────────────────────────────────────────────────────────────────────
// NEXUSMIND AGENTES BUZZ TAB (v4 — T168b: IconAction sem menu "…", BrandIcon e MCP)
// Integração nativa com:
//   - ctx.agents.snapshot() + ctx.agents.subscribe() (avatares, config, status)
//   - ctx.agents.save(key, { config }) sem `base` vazio (evita erro de sync)
//   - Gasto 30 d injetado via serviço MCP (user_list_usage compartilhado com Visão geral)
//   - IconAction (T167) para Atividade, VIP, Failover e Usar #1 — zero menu "…"
//   - BrandIcon (T167) 16 px antes do nome do modelo atual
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
import { renderBrandIcon } from "../ui/brand-icons";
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
    const [filterOnlyFree, setFilterOnlyFree] = React.useState<boolean>(false);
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

    const effectiveUsageMap = agentUsageBySlug ?? {};

    const activeCatalogOptions = React.useMemo(() => {
      const disabledSet = new Set(disabledModels || []);
      const list = (models || [])
        .filter((m) => m?.id && !disabledSet.has(m.id))
        .map((m) => ({
          id: String(m.id),
          group: String(m.primaryGroup || (Array.isArray(m.groups) && m.groups[0]) || "nexusmind_openai"),
        }));
      if (list.length > 0) return list;
      return Object.values(groups || {}).map((g) => ({ id: g.defaultModel, group: g.id }));
    }, [models, disabledModels]);

    const enrichedAgents = React.useMemo(() => {
      return agents
        .map((agent) => {
          const usage = resolveAgentUsageMetric(agent, effectiveUsageMap);
          const hasUsage = usage.cost30dUsd > 0 || usage.requests30d > 0 || Boolean(usage.lastUsedAt);
          return { agent, usage, hasUsage };
        })
        .sort((a, b) => {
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
    }, [agents, effectiveUsageMap]);

    const filteredEnriched = React.useMemo(() => {
      const q = search.trim().toLowerCase();
      return enrichedAgents.filter(({ agent }) => {
        if (filterOnlyFree && !isFreeModel(agent.model)) return false;
        if (
          q &&
          !agent.name.toLowerCase().includes(q) &&
          !agent.model.toLowerCase().includes(q) &&
          !agent.provider.toLowerCase().includes(q)
        ) {
          return false;
        }
        return true;
      });
    }, [enrichedAgents, search, filterOnlyFree]);

    const usedAgents = React.useMemo(
      () => filteredEnriched.filter((item) => item.hasUsage),
      [filteredEnriched]
    );
    const unusedAgents = React.useMemo(
      () => filteredEnriched.filter((item) => !item.hasUsage),
      [filteredEnriched]
    );

    const hasAnyUsed = usedAgents.length > 0;
    const primaryRows = hasAnyUsed ? usedAgents : filteredEnriched;
    const collapsibleUnusedRows = hasAnyUsed ? unusedAgents : [];
    const showUnusedRows = unusedExpanded || search.trim().length > 0;

    const freeAgentsCount = React.useMemo(
      () => agents.filter((a) => isFreeModel(a.model)).length,
      [agents]
    );
    const runningCount = React.useMemo(
      () => agents.filter((a) => a.running).length,
      [agents]
    );
    const totalSpend30d = React.useMemo(
      () => enrichedAgents.reduce((acc, item) => acc + item.usage.cost30dUsd, 0),
      [enrichedAgents]
    );

    const ROUTER_TIER_OPTIONS = [
      { id: "tier/vip-iris", group: "nexusmind_router", label: "tier/vip-iris (VIP Iris, sticky retry)" },
      { id: "tier/diretoria", group: "nexusmind_router", label: "tier/diretoria (Diretoria e Conselho)" },
      { id: "tier/frontier", group: "nexusmind_router", label: "tier/frontier (Frontier / Arquitetura)" },
      { id: "tier/reasoning", group: "nexusmind_router", label: "tier/reasoning (Raciocínio / QA)" },
      { id: "tier/code", group: "nexusmind_router", label: "tier/code (Código / Dev)" },
      { id: "tier/fast", group: "nexusmind_router", label: "tier/fast (Rápido / PO / Ops)" },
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

    const resolveGroupForModel = (modelId: string): string => {
      const low = String(modelId || "").toLowerCase();
      if (low.startsWith("tier/")) return "nexusmind_router";
      const found = activeCatalogOptions.find((o) => o.id === modelId);
      if (found) return found.group;
      if (low.includes("grok")) return "nexusmind_grok";
      if (low.includes("gemini") || low.includes("thinking")) return "nexusmind_antigravity";
      if (low.includes("claude")) return "nexusmind_anthropic";
      return "nexusmind_openai";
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

    const renderAgentRow = (item: { agent: BuzzAgentRow; usage: AgentUsage30dMetric; hasUsage: boolean }) => {
      const { agent, usage } = item;
      const isSaving = savingKey === agent.key;
      const agentIsFree = isFreeModel(agent.model);
      const selectedDraft = draftModelByAgent[agent.key] ?? agent.model;
      const hasPendingChange = Boolean(selectedDraft && selectedDraft !== agent.model);
      const isVip = Boolean(vipPolicy && isVipAgent(agent.name, vipPolicy));
      const canUseTop1 = Boolean(
        bestModelInfo && !isVip && agent.model !== bestModelInfo.model
      );
      const modelMark =
        typeof renderModelMark === "function"
          ? renderModelMark(agent.model, agent.provider)
          : renderBrandIcon(React, {
              model: agent.model,
              groupId: agent.provider,
              size: 16,
              hostUI,
            });

      return h(
        "tr",
        { key: agent.key, "data-agent-row": agent.key },
        // Agente: avatar direto sem caixa/fundo/borda/border-radius + nome + estado LED
        h(
          "td",
          null,
          h(
            "div",
            { style: { display: "flex", alignItems: "center", gap: "10px", minWidth: 0 } },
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
                  },
                })
              : h(
                  "span",
                  {
                    "data-agent-avatar": "initials",
                    "aria-hidden": "true",
                    style: {
                      width: "30px",
                      display: "inline-block",
                      textAlign: "center",
                      fontSize: "12px",
                      fontWeight: 600,
                      color: "var(--text-secondary, var(--nm-fg-secondary))",
                      flexShrink: 0,
                    },
                  },
                  getAgentInitials(agent.name)
                ),
            h(
              "div",
              { style: { minWidth: 0 } },
              h(
                "div",
                { style: { display: "flex", alignItems: "center", gap: "6px" } },
                h("span", { style: { fontWeight: 600, color: "var(--text-primary, var(--nm-fg))" } }, agent.name),
                isVip &&
                  h("span", { className: "nm-pill", "data-tone": "warn", style: { fontSize: "10px", padding: "1px 6px" } }, "VIP")
              ),
              h(
                "div",
                {
                  style: {
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "5px",
                    fontSize: "11.5px",
                    color: "var(--text-secondary, var(--nm-muted))",
                  },
                },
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
            )
          )
        ),
        // Modelo atual com BrandIcon 16 px antes do nome do modelo
        h(
          "td",
          { style: { fontSize: "12.5px", color: "var(--text-primary, var(--nm-fg))" } },
          h(
            "div",
            { style: { display: "inline-flex", alignItems: "center", gap: "6px", flexWrap: "nowrap" } },
            modelMark ? h("span", { "data-agent-model-mark": "true", style: { display: "inline-flex", alignItems: "center" } }, modelMark) : null,
            h("span", null, agent.model),
            agentIsFree &&
              h(
                "span",
                {
                  className: "nm-pill",
                  "data-tone": "warn",
                  style: { fontSize: "10px", padding: "1px 6px" },
                },
                "Grátis"
              )
          )
        ),
        // Gasto 30 d em US$ pt-BR
        h(
          "td",
          {
            className: "nm-num",
            "data-agent-spend": agent.key,
            style: {
              fontSize: "12.5px",
              fontWeight: usage.cost30dUsd > 0 ? 600 : 400,
              color: usage.cost30dUsd > 0 ? "var(--text-primary, var(--nm-fg))" : "var(--text-tertiary, var(--nm-muted))",
              whiteSpace: "nowrap",
            },
          },
          formatAgentSpendPtBr(usage.cost30dUsd)
        ),
        // Requisições 30 d
        h(
          "td",
          {
            className: "nm-num",
            "data-agent-requests": agent.key,
            style: {
              fontSize: "12.5px",
              color: usage.requests30d > 0 ? "var(--text-secondary, var(--nm-fg-secondary))" : "var(--text-tertiary, var(--nm-muted))",
              whiteSpace: "nowrap",
            },
          },
          formatAgentRequestsPtBr(usage.requests30d)
        ),
        // Último uso relativo
        h(
          "td",
          {
            className: "nm-num",
            "data-agent-last-used": agent.key,
            style: {
              fontSize: "12px",
              color: "var(--text-secondary, var(--nm-muted))",
              whiteSpace: "nowrap",
            },
          },
          formatAgentRelativeUsage(usage.lastUsedAt, nowMs)
        ),
        // Select para trocar modelo
        h(
          "td",
          null,
          h(
            "select",
            {
              className: "nm-select",
              "data-agent-model-select": agent.key,
              "aria-label": `Modelo de ${agent.name}`,
              value: selectedDraft,
              onChange: (e: any) =>
                setDraftModelByAgent((prev) => ({ ...prev, [agent.key]: e.target.value })),
              style: { fontSize: "12px", maxWidth: "200px" },
            },
            !ROUTER_TIER_OPTIONS.some((o) => o.id === agent.model) &&
              !activeCatalogOptions.some((o) => o.id === agent.model) &&
              h("option", { key: "__current", value: agent.model }, agent.model),
            h(
              "optgroup",
              { key: "__tiers", label: "Roteador local (auto-fallback)" },
              ROUTER_TIER_OPTIONS.map((opt) =>
                h("option", { key: opt.id, value: opt.id }, opt.label)
              )
            ),
            h(
              "optgroup",
              { key: "__models", label: "Modelos diretos (catálogo)" },
              activeCatalogOptions.slice(0, 80).map((opt) =>
                h(
                  "option",
                  { key: opt.id, value: opt.id },
                  `${opt.id} (${opt.group.replace("nexusmind_", "")})`
                )
              )
            )
          )
        ),
        // Ações visíveis em ícones IconAction (16 px com aria-label e dica) + Salvar condicional
        h(
          "td",
          { style: { whiteSpace: "nowrap" } },
          h(
            "div",
            { className: "nm-icon-action-bar", "data-agent-actions": agent.key },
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
                  style: { padding: "4px 10px", fontSize: "11.5px" },
                },
                isSaving ? "Salvando..." : "Salvar"
              ),
            renderIconAction(React, {
              kind: "test",
              "aria-label": `Atividade de ${agent.name}`,
              title: `Atividade — ver histórico de ${agent.name}`,
              hostUI,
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
                hostUI,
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
                hostUI,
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
                hostUI,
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

    const TABLE_COLUMNS = [
      "Agente",
      "Modelo atual",
      "Gasto 30 d",
      "Requisições",
      "Último uso",
      "Trocar modelo",
      "Ações",
    ];

    return h(
      "div",
      { "data-agents-tab": "true", style: { display: "flex", flexDirection: "column", gap: "14px" } },
      h("style", { "data-nm-agents-icon-actions": "true" }, ICON_ACTION_CSS),

      // 1. Barra de Resumo & Filtros
      h(
        "div",
        {
          className: "nm-card-pad",
          style: {
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: "10px",
            padding: "12px 16px",
            fontSize: "12.5px",
          },
        },
        h(
          "div",
          { style: { display: "flex", alignItems: "center", gap: "12px", flexWrap: "wrap", color: "var(--text-secondary, var(--nm-fg-secondary))" } },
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
                { className: "nm-num", style: { color: "var(--text-secondary, var(--nm-fg-secondary))" } },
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
              { className: "nm-pill", "data-tone": "accent" },
              `#1 ${bestModelInfo.model}`
            )
        ),
        h(
          "div",
          { style: { display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" } },
          h("input", {
            type: "text",
            className: "nm-input",
            placeholder: "Buscar agente ou modelo",
            "aria-label": "Buscar agente ou modelo",
            value: search,
            onChange: (e: any) => setSearch(e.target.value),
            style: { width: "185px", fontSize: "12px" },
          }),
          freeAgentsCount > 0 &&
            h(
              "label",
              {
                style: {
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "5px",
                  fontSize: "11.5px",
                  color: filterOnlyFree ? "var(--nm-warn)" : "var(--nm-muted)",
                  cursor: "pointer",
                },
              },
              h("input", {
                type: "checkbox",
                className: "nm-check",
                checked: filterOnlyFree,
                onChange: (e: any) => setFilterOnlyFree(Boolean(e.target.checked)),
              }),
              "Só :free"
            ),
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

      // 2. Tabela principal de agentes (ordenados por gasto 30 d)
      h(
        "div",
        { className: "nm-card", style: { overflowX: "auto" } },
        h(
          "table",
          { className: "nm-table" },
          h(
            "thead",
            null,
            h(
              "tr",
              null,
              TABLE_COLUMNS.map((col) => h("th", { key: col }, col))
            )
          ),
          h(
            "tbody",
            null,
            primaryRows.length === 0
              ? h(
                  "tr",
                  null,
                  h(
                    "td",
                    { colSpan: TABLE_COLUMNS.length, style: { padding: "24px", textAlign: "center", color: "var(--nm-muted)" } },
                    agents.length === 0
                      ? "Nenhum agente retornado por ctx.agents.snapshot()."
                      : "Nenhum agente corresponde ao filtro atual."
                  )
                )
              : primaryRows.map(renderAgentRow)
          )
        ),

        // 3. Agentes sem uso nos últimos 30 dias (recolhido por padrão)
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
                  padding: "11px 16px",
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
                "table",
                { className: "nm-table", "data-agents-unused-table": "true" },
                h("tbody", null, collapsibleUnusedRows.map(renderAgentRow))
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
