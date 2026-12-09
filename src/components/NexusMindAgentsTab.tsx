// ─────────────────────────────────────────────────────────────────────────────
// NEXUSMIND AGENTES BUZZ TAB (v2.7 — Buzz Native APIs & Live Sync)
// Integração nativa com:
//   - ctx.agents.snapshot() + ctx.agents.subscribe() (avatares, config, status)
//   - ctx.agents.save(key, { config }) sem `base` vazio (evita erro de sync)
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
import { createNexusAgentActivityDrawer, type NexusAgentActivityTarget } from "./AgentActivityDrawer";

interface BuzzAgentRow {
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

function isFreeModel(modelId: string): boolean {
  const low = String(modelId || "").toLowerCase();
  return low.includes(":free") || low.includes("-free") || low.endsWith("free");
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
        const key = String(raw?.key || "");
        if (!key || seen.has(key)) continue;
        seen.add(key);
        const cfg = raw?.config && typeof raw.config === "object" ? raw.config : {};
        list.push({
          key,
          pubkey: typeof raw?.pubkey === "string" ? raw.pubkey : undefined,
          name: String(raw?.name || cfg?.name || key),
          picture: typeof raw?.picture === "string" ? raw.picture : undefined,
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
      return a.name.localeCompare(b.name);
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
  }: {
    models: any[];
    disabledModels: string[];
    modelTests: Record<string, LiveProbeState>;
    onNotify: (msg: { type: "success" | "error" | "info"; text: string }) => void;
    vipPolicy?: VipPolicyConfig;
    onToggleVipAgent?: (agentName: string) => void;
    onFailoverAgent?: (agentKey: string) => Promise<void>;
  }) {
    const [agents, setAgents] = React.useState<BuzzAgentRow[]>(() => readBuzzAgents(ctx));
    const [search, setSearch] = React.useState<string>("");
    const [filterOnlyFree, setFilterOnlyFree] = React.useState<boolean>(false);
    const [savingKey, setSavingKey] = React.useState<string | null>(null);
    const [draftModelByAgent, setDraftModelByAgent] = React.useState<Record<string, string>>({});
    const [bestModelInfo, setBestModelInfo] = React.useState<{ model: string; group: string } | null>(null);
    const [activityTarget, setActivityTarget] = React.useState<NexusAgentActivityTarget | null>(null);
    const [openMenuAgentKey, setOpenMenuAgentKey] = React.useState<string | null>(null);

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

    const activeCatalogOptions = React.useMemo(() => {
      const disabledSet = new Set(disabledModels);
      const list = models
        .filter((m) => m?.id && !disabledSet.has(m.id))
        .map((m) => ({
          id: String(m.id),
          group: String(m.primaryGroup || (Array.isArray(m.groups) && m.groups[0]) || "nexusmind_openai"),
        }));
      if (list.length > 0) return list;
      return Object.values(groups).map((g) => ({ id: g.defaultModel, group: g.id }));
    }, [models, disabledModels]);

    const filteredAgents = React.useMemo(() => {
      const q = search.trim().toLowerCase();
      return agents.filter((a) => {
        if (filterOnlyFree && !isFreeModel(a.model)) return false;
        if (
          q &&
          !a.name.toLowerCase().includes(q) &&
          !a.model.toLowerCase().includes(q) &&
          !a.provider.toLowerCase().includes(q)
        ) {
          return false;
        }
        return true;
      });
    }, [agents, search, filterOnlyFree]);

    const freeAgentsCount = React.useMemo(
      () => agents.filter((a) => isFreeModel(a.model)).length,
      [agents]
    );
    const runningCount = React.useMemo(
      () => agents.filter((a) => a.running).length,
      [agents]
    );

    const ROUTER_TIER_OPTIONS = [
      { id: "tier/vip-iris", group: "nexusmind_router", label: "tier/vip-iris (VIP Iris, sticky retry)" },
      { id: "tier/diretoria", group: "nexusmind_router", label: "tier/diretoria (Diretoria e Conselho)" },
      { id: "tier/frontier", group: "nexusmind_router", label: "tier/frontier (Frontier / Arquitetura)" },
      { id: "tier/reasoning", group: "nexusmind_router", label: "tier/reasoning (Raciocínio / QA)" },
      { id: "tier/code", group: "nexusmind_router", label: "tier/code (Código / Dev)" },
      { id: "tier/fast", group: "nexusmind_router", label: "tier/fast (Rápido / PO / Ops)" },
    ];

    React.useEffect(() => {
      if (!openMenuAgentKey || typeof document === "undefined") return;
      const onKeyDown = (ev: KeyboardEvent) => {
        if (ev.key === "Escape") setOpenMenuAgentKey(null);
      };
      document.addEventListener("keydown", onKeyDown);
      return () => document.removeEventListener("keydown", onKeyDown);
    }, [openMenuAgentKey]);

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
        // Lê snapshot fresco para preservar todos os campos de config e omite `base`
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

    return h(
      "div",
      { style: { display: "flex", flexDirection: "column", gap: "14px" } },

      // 1. Barra de Resumo & Filtros (CodeDen + Buzz Theme)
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
            padding: "11px 14px",
            fontSize: "12px",
          },
        },
        h(
          "div",
          { style: { display: "flex", alignItems: "center", gap: "12px", flexWrap: "wrap", color: "var(--nm-fg-secondary)" } },
          h(
            "span",
            { className: "nm-num" },
            "Agentes: ",
            h("strong", { style: { color: "var(--nm-fg)" } }, `${agents.length}`)
          ),
          h(
            "span",
            { className: "nm-pill", "data-tone": "ok" },
            `${runningCount} online`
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
            placeholder: "Filtrar agente ou modelo...",
            value: search,
            onChange: (e: any) => setSearch(e.target.value),
            style: { width: "185px", fontSize: "11.5px" },
          }),
          freeAgentsCount > 0 &&
            h(
              "label",
              {
                style: {
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "5px",
                  fontSize: "11px",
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
              title: "Padroniza todos os agentes (incluindo OrgFy Iris) no Roteador Local (nexusmind_router / tier/*)",
              style: { padding: "5px 10px", fontSize: "11.5px" },
            },
            applyingAllTiers ? "Aplicando tiers..." : "Aplicar tiers em todos"
          ),
          h(
            "button",
            {
              type: "button",
              className: "nm-btn",
              onClick: refreshAgents,
              style: { padding: "5px 10px", fontSize: "11.5px" },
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
              style: { padding: "5px 10px", fontSize: "11.5px" },
            },
            "OrgFy Factory ↗"
          )
        )
      ),

      // 2. Tabela limpa de Agentes Buzz com Troca Direta de Modelo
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
              ["Agente", "Estado", "Provedor", "Modelo atual", "Trocar modelo", "Ações"].map((col) =>
                h("th", { key: col }, col)
              )
            )
          ),
          h(
            "tbody",
            null,
            filteredAgents.length === 0
              ? h(
                  "tr",
                  null,
                  h(
                    "td",
                    { colSpan: 6, style: { padding: "24px", textAlign: "center", color: "var(--nm-muted)" } },
                    agents.length === 0
                      ? "Nenhum agente retornado por ctx.agents.snapshot()."
                      : "Nenhum agente corresponde ao filtro atual."
                  )
                )
              : filteredAgents.map((agent) => {
                  const isSaving = savingKey === agent.key;
                  const agentIsFree = isFreeModel(agent.model);
                  const selectedDraft = draftModelByAgent[agent.key] ?? agent.model;
                  const hasPendingChange = Boolean(selectedDraft && selectedDraft !== agent.model);
                  const isVip = Boolean(vipPolicy && isVipAgent(agent.name, vipPolicy));
                  const canUseTop1 = Boolean(
                    bestModelInfo && !isVip && agent.model !== bestModelInfo.model
                  );
                  const isMenuOpen = openMenuAgentKey === agent.key;
                  const menuItemStyle = {
                    width: "100%",
                    textAlign: "left" as const,
                    padding: "6px 10px",
                    borderRadius: "6px",
                    border: "none",
                    backgroundColor: "transparent",
                    color: "var(--text-primary, var(--nm-fg))",
                    fontSize: "12px",
                    fontFamily: "inherit",
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: "8px",
                    whiteSpace: "nowrap" as const,
                  };

                  return h(
                    "tr",
                    { key: agent.key, "data-agent-row": agent.key },
                    // Agente (avatar real do Buzz + nome)
                    h(
                      "td",
                      null,
                      h(
                        "div",
                        { style: { display: "flex", alignItems: "center", gap: "8px" } },
                        agent.picture
                          ? h("img", {
                              src: agent.picture,
                              alt: agent.name,
                              style: {
                                width: "24px",
                                height: "24px",
                                borderRadius: "6px",
                                objectFit: "cover",
                                backgroundColor: "var(--nm-inset)",
                                border: "1px solid var(--nm-border)",
                              },
                            })
                          : h(
                              "div",
                              {
                                style: {
                                  width: "24px",
                                  height: "24px",
                                  borderRadius: "6px",
                                  backgroundColor: "var(--nm-surface)",
                                  color: "var(--nm-fg-secondary)",
                                  display: "flex",
                                  alignItems: "center",
                                  justifyContent: "center",
                                  fontSize: "10px",
                                  fontWeight: "600",
                                },
                              },
                              agent.name.slice(0, 2).toUpperCase()
                            ),
                        h(
                          "div",
                          null,
                          h(
                            "div",
                            { style: { display: "flex", alignItems: "center", gap: "6px" } },
                            h("span", { style: { fontWeight: "600", color: "var(--nm-fg)" } }, agent.name),
                            isVip &&
                              h("span", { className: "nm-pill", "data-tone": "warn", style: { fontSize: "10px", padding: "1px 6px" } }, "VIP")
                          ),
                          h("div", { style: { fontSize: "11px", color: "var(--nm-muted)" } }, agent.harness)
                        )
                      )
                    ),
                    // Estado (LED)
                    h(
                      "td",
                      null,
                      h(
                        "span",
                        {
                          style: {
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "6px",
                            fontSize: "12px",
                            color: agent.running ? "var(--nm-ok)" : "var(--nm-muted)",
                          },
                        },
                        h("span", {
                          "data-agent-led": agent.running ? "online" : "inactive",
                          style: {
                            width: "7px",
                            height: "7px",
                            borderRadius: "50%",
                            backgroundColor: agent.running ? "var(--nm-ok)" : "var(--nm-muted)",
                            flexShrink: 0,
                          },
                        }),
                        agent.running ? "Online" : "Inativo"
                      )
                    ),
                    // Provedor
                    h(
                      "td",
                      { style: { fontSize: "12px", color: "var(--nm-fg-secondary)" } },
                      agent.provider.replace("nexusmind_", "")
                    ),
                    // Modelo atual
                    h(
                      "td",
                      { style: { fontSize: "12px", color: "var(--nm-fg)" } },
                      h("span", null, agent.model),
                      agentIsFree &&
                        h(
                          "span",
                          {
                            className: "nm-pill",
                            "data-tone": "warn",
                            style: { marginLeft: "6px", fontSize: "10px", padding: "1px 6px" },
                          },
                          "Grátis"
                        )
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
                          value: selectedDraft,
                          onChange: (e: any) =>
                            setDraftModelByAgent((prev) => ({ ...prev, [agent.key]: e.target.value })),
                          style: { fontSize: "12px", maxWidth: "220px" },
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
                    // Ações: Salvar apenas com mudança pendente + menu "…"
                    h(
                      "td",
                      { style: { whiteSpace: "nowrap" } },
                      h(
                        "div",
                        { style: { display: "inline-flex", alignItems: "center", gap: "6px", position: "relative" } },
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
                        h(
                          "button",
                          {
                            type: "button",
                            className: "nm-btn",
                            "data-variant": "ghost",
                            "data-agent-menu-trigger": agent.key,
                            "aria-label": `Mais ações para ${agent.name}`,
                            "aria-haspopup": "menu",
                            "aria-expanded": isMenuOpen ? "true" : "false",
                            onClick: () =>
                              setOpenMenuAgentKey((prev) => (prev === agent.key ? null : agent.key)),
                            title: `Mais ações para ${agent.name}`,
                            style: { padding: "4px 9px", fontSize: "14px", lineHeight: "16px", fontWeight: "600" },
                          },
                          "…"
                        ),
                        isMenuOpen &&
                          h(
                            "div",
                            {
                              role: "menu",
                              "aria-label": `Ações para ${agent.name}`,
                              "data-agent-menu-panel": agent.key,
                              style: {
                                position: "absolute",
                                right: 0,
                                top: "calc(100% + 4px)",
                                zIndex: 30,
                                minWidth: "164px",
                                backgroundColor: "var(--bg-panel, var(--nm-surface))",
                                border: "1px solid var(--border-primary, var(--nm-border))",
                                borderRadius: "10px",
                                padding: "4px",
                                boxShadow: "0 8px 24px rgba(0, 0, 0, 0.22)",
                                display: "flex",
                                flexDirection: "column",
                                gap: "2px",
                              },
                            },
                            h(
                              "button",
                              {
                                type: "button",
                                role: "menuitem",
                                "data-agent-action": "activity",
                                style: menuItemStyle,
                                onClick: () => {
                                  setOpenMenuAgentKey(null);
                                  setActivityTarget({
                                    agentKey: agent.key,
                                    pubkey: agent.pubkey,
                                    name: agent.name,
                                    opening: Date.now(),
                                  });
                                },
                                title: `Ver atividade / transcript nativo de ${agent.name}`,
                              },
                              "Atividade"
                            ),
                            onToggleVipAgent && vipPolicy &&
                              h(
                                "button",
                                {
                                  type: "button",
                                  role: "menuitem",
                                  "data-agent-action": "vip",
                                  style: menuItemStyle,
                                  onClick: () => {
                                    setOpenMenuAgentKey(null);
                                    onToggleVipAgent(agent.name);
                                  },
                                  title: isVip
                                    ? "Agente VIP protegido contra troca automática (clique para liberar)"
                                    : "Proteger como agente VIP (Iris/Conselho)",
                                },
                                isVip ? "VIP ✓" : "VIP"
                              ),
                            onFailoverAgent &&
                              h(
                                "button",
                                {
                                  type: "button",
                                  role: "menuitem",
                                  "data-agent-action": "failover",
                                  disabled: isSaving,
                                  style: menuItemStyle,
                                  onClick: async () => {
                                    setOpenMenuAgentKey(null);
                                    setSavingKey(agent.key);
                                    try {
                                      await onFailoverAgent(agent.key);
                                      refreshAgents();
                                    } finally {
                                      setSavingKey(null);
                                    }
                                  },
                                  title: "Executar failover inteligente respeitando isolamento VIP",
                                },
                                "Failover"
                              ),
                            canUseTop1 &&
                              h(
                                "button",
                                {
                                  type: "button",
                                  role: "menuitem",
                                  "data-agent-action": "use-top1",
                                  disabled: isSaving,
                                  style: menuItemStyle,
                                  onClick: () => {
                                    setOpenMenuAgentKey(null);
                                    handleSaveAgentModel(agent, bestModelInfo!.model, bestModelInfo!.group);
                                  },
                                  title: `Aplicar modelo #1 do ranking (${bestModelInfo!.model})`,
                                },
                                "Usar #1"
                              )
                          )
                      )
                    )
                  );
                })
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
