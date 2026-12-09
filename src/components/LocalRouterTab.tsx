import type { Context } from "@buzz/author";
import {
  LOCAL_ROUTER_BASE_URL,
  type RouterHealthResponse,
  type RouterMetricsResponse,
  type TierProbeResult,
  clearManualTierLadder,
  getRouterHealth,
  getRouterMetrics,
  installRouterLaunchAgent,
  registerRouterProviderViaPlugin,
  resetRouterCircuits,
  runRouterDiscoveryEval,
  saveManualTierLadder,
  startOrRestartLocalRouter,
  stopLocalRouter,
  testRouterTier,
} from "../services/local-router";

const TIER_DISPLAY: Array<{ alias: string; groupKey: string; label: string; badge?: string }> = [
  { alias: "tier/vip-iris", groupKey: "group/vip-iris", label: "VIP Iris (CEO)", badge: "VIP · Sticky Retry 2×5s" },
  { alias: "tier/diretoria", groupKey: "group/vip-leadership", label: "Diretoria & Conselho", badge: "VIP" },
  { alias: "tier/frontier", groupKey: "group/frontier", label: "Frontier / Arquitetura (Pool Auto)" },
  { alias: "tier/reasoning", groupKey: "group/reasoning", label: "Raciocínio / QA (Pool Auto)" },
  { alias: "tier/code", groupKey: "group/code", label: "Código / Dev (Pool Auto)" },
  { alias: "tier/fast", groupKey: "group/fast", label: "Rápido / Operações (Pool Auto)" },
];

const API_PROVIDERS: Array<{ id: string; shortLabel: string; label: string }> = [
  { id: "nexusmind_openai", shortLabel: "OpenAI", label: "OpenAI / Nvidia / Mistral (nexusmind_openai)" },
  { id: "nexusmind_anthropic", shortLabel: "Anthropic", label: "Anthropic Claude (nexusmind_anthropic)" },
  { id: "nexusmind_antigravity", shortLabel: "Antigravity", label: "Antigravity / Gemini (nexusmind_antigravity)" },
  { id: "nexusmind_grok", shortLabel: "Grok", label: "xAI Grok (nexusmind_grok)" },
];

function providerShortLabel(providerId?: string | null): string {
  const found = API_PROVIDERS.find((p) => p.id === providerId);
  if (found) return found.shortLabel;
  return String(providerId || "OpenAI").replace(/^nexusmind_/, "");
}

function formatUptime(sec?: number): string {
  if (!sec || sec < 0) return "—";
  if (sec < 60) return `${Math.round(sec)}s`;
  if (sec < 3600) return `${Math.floor(sec / 60)}m ${Math.round(sec % 60)}s`;
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  return `${h}h ${m}m`;
}

function formatShortTime(ts?: string): string {
  if (!ts) return "—";
  try {
    return new Date(ts).toLocaleTimeString("pt-BR", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
  } catch {
    return ts.slice(11, 19) || "—";
  }
}

export function createLocalRouterTabComponent(ctx: Context) {
  const React = ctx.react;
  const h = React.createElement;

  return function LocalRouterTab(props: {
    models?: any[];
    onNotify?: (msg: { type: "success" | "error" | "info"; text: string }) => void;
  }) {
    const [health, setHealth] = React.useState<RouterHealthResponse | null>(null);
    const [metrics, setMetrics] = React.useState<RouterMetricsResponse | null>(null);
    const [busyAction, setBusyAction] = React.useState<string | null>(null);
    const [tierProbes, setTierProbes] = React.useState<Record<string, TierProbeResult>>({});
    const [testingTier, setTestingTier] = React.useState<string | null>(null);

    // Estado do editor manual de escadas (escolher API + modelo + posição em qualquer tier)
    const [editingTier, setEditingTier] = React.useState<string | null>(null);
    const [draftApi, setDraftApi] = React.useState<string>("nexusmind_anthropic");
    const [draftModel, setDraftModel] = React.useState<string>("");
    const [draftCustomModel, setDraftCustomModel] = React.useState<string>("");
    const [draftPosition, setDraftPosition] = React.useState<string>("0");
    const [savingTier, setSavingTier] = React.useState<string | null>(null);

    const catalogModels = React.useMemo(() => {
      if (Array.isArray(props.models) && props.models.length > 0) return props.models;
      try {
        const cached = localStorage.getItem("nexusmind_cached_models");
        return cached ? JSON.parse(cached) : [];
      } catch {
        return [];
      }
    }, [props.models]);

    const modelsForDraftApi = React.useMemo(() => {
      const list: string[] = catalogModels
        .filter((m: any) => {
          const grps: string[] = Array.isArray(m?.groups) ? m.groups : m?.primaryGroup ? [m.primaryGroup] : [];
          return grps.includes(draftApi);
        })
        .map((m: any) => String(m?.id || "").trim())
        .filter(Boolean);
      const unique: string[] = Array.from(new Set<string>(list)).sort((a, b) => a.localeCompare(b));
      if (unique.length > 0) return unique;
      if (draftApi === "nexusmind_anthropic") {
        return ["claude-sonnet-4-6", "claude-opus-4-6", "claude-sonnet-5-5", "claude-opus-5-5", "claude-haiku-5-5"];
      }
      if (draftApi === "nexusmind_antigravity") {
        return ["gemini-2.5-flash", "gemini-2.5-pro", "gemini-3.8-flash", "claude-opus-4-6-thinking"];
      }
      if (draftApi === "nexusmind_grok") {
        return ["grok-4.5", "grok-4", "grok-3"];
      }
      return [
        "nvidia/nvidia/nemotron-3.5-super-vl-120b-a12b",
        "nvidia/nvidia/nemotron-3.5-bolt-e4b",
        "nvidia/mistralai/mistral-large-4-1t-a52b",
        "gpt-6.1-terra",
        "gpt-6.2-sol",
      ];
    }, [catalogModels, draftApi]);

    React.useEffect(() => {
      if (!modelsForDraftApi.includes(draftModel)) {
        setDraftModel(modelsForDraftApi[0] || "");
      }
    }, [modelsForDraftApi, draftModel]);

    const refreshAll = React.useCallback(async () => {
      const [hRes, mRes] = await Promise.all([getRouterHealth(ctx), getRouterMetrics(ctx)]);
      setHealth(hRes);
      setMetrics(mRes);
    }, []);

    React.useEffect(() => {
      void refreshAll();
      const timer = setInterval(() => {
        void refreshAll();
      }, 8000);
      return () => clearInterval(timer);
    }, [refreshAll]);

    const runAction = async (
      actionId: string,
      fn: () => Promise<{ ok: boolean; message: string }>
    ) => {
      setBusyAction(actionId);
      try {
        const res = await fn();
        props.onNotify?.({ type: res.ok ? "success" : "error", text: res.message });
        await refreshAll();
      } finally {
        setBusyAction(null);
      }
    };

    const handleProbeTier = async (tierAlias: string) => {
      setTestingTier(tierAlias);
      try {
        const res = await testRouterTier(ctx, tierAlias);
        setTierProbes((prev) => ({ ...prev, [tierAlias]: res }));
        props.onNotify?.({
          type: res.ok ? "success" : "error",
          text: res.ok
            ? `${tierAlias} → ${res.actualModel || "OK"} (${res.provider || "router"}, hop ${res.hop}, ${res.latencyMs}ms)`
            : `${tierAlias} falhou: ${res.error || `HTTP ${res.status}`}`,
        });
        await refreshAll();
      } finally {
        setTestingTier(null);
      }
    };

    const persistTierEntries = async (
      groupKey: string,
      nextEntries: Array<{ model: string; provider: string }>
    ) => {
      setSavingTier(groupKey);
      try {
        const res = await saveManualTierLadder(ctx, groupKey, nextEntries);
        props.onNotify?.({ type: res.ok ? "success" : "error", text: res.message });
        await refreshAll();
      } finally {
        setSavingTier(null);
      }
    };

    const handleMoveModel = async (
      groupKey: string,
      currentLadder: Array<{ model: string; provider: string }>,
      idx: number,
      delta: -1 | 1
    ) => {
      const targetIdx = idx + delta;
      if (targetIdx < 0 || targetIdx >= currentLadder.length) return;
      const next = currentLadder.map((x) => ({ model: x.model, provider: x.provider }));
      const [moved] = next.splice(idx, 1);
      next.splice(targetIdx, 0, moved);
      await persistTierEntries(groupKey, next);
    };

    const handleRemoveModel = async (
      groupKey: string,
      currentLadder: Array<{ model: string; provider: string }>,
      idx: number
    ) => {
      if (currentLadder.length <= 1) {
        props.onNotify?.({ type: "error", text: "Mantenha pelo menos 1 modelo no tier ou clique em 'Voltar p/ Auto'." });
        return;
      }
      const next = currentLadder
        .filter((_, i) => i !== idx)
        .map((x) => ({ model: x.model, provider: x.provider }));
      await persistTierEntries(groupKey, next);
    };

    const handleAddModelToTier = async (
      groupKey: string,
      currentLadder: Array<{ model: string; provider: string }>
    ) => {
      const chosenModel = (draftCustomModel.trim() || draftModel.trim());
      if (!chosenModel) {
        props.onNotify?.({ type: "error", text: "Selecione ou digite um modelo para adicionar." });
        return;
      }
      const base = currentLadder
        .filter((x) => !(x.model.toLowerCase() === chosenModel.toLowerCase() && x.provider.toLowerCase() === draftApi.toLowerCase()))
        .map((x) => ({ model: x.model, provider: x.provider }));

      const newEntry = { model: chosenModel, provider: draftApi };
      if (draftPosition === "last") {
        base.push(newEntry);
      } else {
        const pos = Math.max(0, Math.min(base.length, Number(draftPosition) || 0));
        base.splice(pos, 0, newEntry);
      }
      setDraftCustomModel("");
      await persistTierEntries(groupKey, base);
    };

    const handleClearManualTier = async (groupKey: string) => {
      setSavingTier(groupKey);
      try {
        const res = await clearManualTierLadder(ctx, groupKey);
        props.onNotify?.({ type: res.ok ? "success" : "error", text: res.message });
        await refreshAll();
      } finally {
        setSavingTier(null);
      }
    };

    const isOnline = Boolean(health?.online);
    const openModelCircuits = health?.open_circuits || {};
    const openProviderCircuits = health?.open_provider_circuits || {};
    const manualTierGroups = new Set(health?.manualTierGroups || []);
    const totalOpenCircuits =
      Object.keys(openModelCircuits).length + Object.keys(openProviderCircuits).length;
    const absorbedEntries = Object.entries(metrics?.absorbed_errors || {});
    const totalAbsorbed = absorbedEntries.reduce((acc, [, n]) => acc + Number(n || 0), 0);

    return h(
      "div",
      { style: { display: "flex", flexDirection: "column", gap: "14px" } },

      // 1. Barra de Controle do Daemon Local
      h(
        "div",
        {
          className: "nm-surface",
          style: {
            padding: "12px 14px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: "10px",
          },
        },
        h(
          "div",
          { style: { display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" } },
          h(
            "span",
            {
              className: "nm-pill",
              "data-tone": isOnline ? "ok" : "err",
              style: { fontSize: "11px", fontWeight: 600 },
            },
            isOnline ? "Online" : "Offline"
          ),
          h(
            "span",
            { className: "nm-mono", style: { fontSize: "12px", fontWeight: 600, color: "var(--nm-fg)" } },
            LOCAL_ROUTER_BASE_URL
          ),
          isOnline &&
            h(
              "span",
              { className: "nm-num", style: { fontSize: "11.5px", color: "var(--nm-muted)" } },
              `v${health?.version || "2.0"}, PID ${health?.pid || "—"}, uptime ${formatUptime(health?.uptime_sec)}`
            )
        ),
        h(
          "div",
          { style: { display: "flex", gap: "6px", flexWrap: "wrap" } },
          h(
            "button",
            {
              type: "button",
              className: "nm-btn",
              "data-variant": "primary",
              disabled: busyAction !== null,
              onClick: () => runAction("start", () => startOrRestartLocalRouter(ctx)),
            },
            busyAction === "start" ? "Iniciando..." : isOnline ? "Reiniciar" : "Iniciar Roteador"
          ),
          isOnline &&
            h(
              "button",
              {
                type: "button",
                className: "nm-btn",
                disabled: busyAction !== null,
                onClick: () => runAction("stop", () => stopLocalRouter(ctx)),
              },
              busyAction === "stop" ? "Parando..." : "Parar"
            ),
          h(
            "button",
            {
              type: "button",
              className: "nm-btn",
              disabled: busyAction !== null || !isOnline,
              onClick: () => runAction("reset", () => resetRouterCircuits(ctx)),
            },
            busyAction === "reset" ? "Limpando..." : "Resetar Circuitos"
          ),
          h(
            "button",
            {
              type: "button",
              className: "nm-btn",
              disabled: busyAction !== null,
              onClick: () => runAction("register", () => registerRouterProviderViaPlugin(ctx)),
            },
            busyAction === "register" ? "Registrando..." : "Registrar Goose & Pi"
          ),
          h(
            "button",
            {
              type: "button",
              className: "nm-btn",
              disabled: busyAction !== null,
              onClick: () => runAction("discover", () => runRouterDiscoveryEval(ctx, { maxModels: 80 })),
            },
            busyAction === "discover" ? "Testando 4 APIs..." : "Descobrir & Testar (4 APIs)"
          ),
          h(
            "button",
            {
              type: "button",
              className: "nm-btn",
              disabled: busyAction !== null,
              onClick: () => runAction("launchagent", () => installRouterLaunchAgent(ctx)),
            },
            busyAction === "launchagent" ? "Instalando..." : "Auto-Start macOS"
          ),
          h(
            "button",
            {
              type: "button",
              className: "nm-btn",
              "data-variant": "ghost",
              onClick: () => void refreshAll(),
            },
            "Atualizar"
          )
        )
      ),

      // 2. KPI Strip (4 cards)
      h(
        "div",
        { className: "nm-kpi-grid" },
        h(
          "div",
          { className: "nm-kpi-card" },
          h("span", { className: "nm-kpi-label" }, "Taxa de sucesso"),
          h("div", { className: "nm-kpi-val nm-num" }, `${(metrics?.success_rate_pct ?? 100).toFixed(1)}%`),
          h(
            "div",
            { className: "nm-num", style: { fontSize: "11px", color: "var(--nm-muted)" } },
            `${metrics?.ok_count ?? 0}/${metrics?.window_size ?? 0} HTTP 200, ${metrics?.failed_count ?? 0} falhas`
          )
        ),
        h(
          "div",
          { className: "nm-kpi-card" },
          h("span", { className: "nm-kpi-label" }, "Recuperações em voo"),
          h("div", { className: "nm-kpi-val nm-num" }, String(metrics?.hops_recovered ?? 0)),
          h(
            "div",
            { className: "nm-num", style: { fontSize: "11px", color: "var(--nm-muted)" } },
            `${totalAbsorbed} erro(s) upstream absorvidos`
          )
        ),
        h(
          "div",
          { className: "nm-kpi-card" },
          h("span", { className: "nm-kpi-label" }, "Latência mediana (p50)"),
          h(
            "div",
            { className: "nm-kpi-val nm-num" },
            metrics?.p50_latency_ms ? `${(metrics.p50_latency_ms / 1000).toFixed(2)}s` : "—"
          ),
          h(
            "div",
            { className: "nm-num", style: { fontSize: "11px", color: "var(--nm-muted)" } },
            "Circuit breaker de latência ativo (60s/120s)"
          )
        ),
        h(
          "div",
          { className: "nm-kpi-card" },
          h("span", { className: "nm-kpi-label" }, "Circuitos abertos"),
          h("div", { className: "nm-kpi-val nm-num" }, String(totalOpenCircuits)),
          h(
            "div",
            { className: "nm-num", style: { fontSize: "11px", color: "var(--nm-muted)" } },
            `${Object.keys(openModelCircuits).length} modelo(s), ${Object.keys(openProviderCircuits).length} provedor(es)`
          )
        )
      ),

      // 3. Circuitos Abertos
      totalOpenCircuits > 0 &&
        h(
          "div",
          {
            className: "nm-surface",
            style: {
              padding: "12px 14px",
              borderColor: "var(--nm-warn-border)",
              display: "flex",
              flexDirection: "column",
              gap: "8px",
            },
          },
          h(
            "div",
            { style: { fontSize: "12px", fontWeight: 600, color: "var(--nm-warn)" } },
            "Circuit breakers ativos (cooldown 180s)"
          ),
          h(
            "div",
            { style: { display: "flex", flexWrap: "wrap", gap: "8px" } },
            ...Object.entries(openProviderCircuits).map(([prov, info]) =>
              h(
                "span",
                { key: `prov-${prov}`, className: "nm-pill nm-num", "data-tone": "err", title: info.reason },
                `Provedor ${prov} (${Math.round(info.remaining_sec)}s)`
              )
            ),
            ...Object.entries(openModelCircuits).map(([mod, info]) =>
              h(
                "span",
                { key: `mod-${mod}`, className: "nm-pill nm-num", "data-tone": "warn", title: info.reason },
                `${mod} (${Math.round(info.remaining_sec)}s)`
              )
            )
          )
        ),

      // 3.5 Cobertura das 4 APIs
      health?.discovery_report &&
        h(
          "div",
          {
            className: "nm-surface",
            style: {
              padding: "10px 14px",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              flexWrap: "wrap",
              gap: "8px",
              fontSize: "11.5px",
            },
          },
          h(
            "div",
            { style: { display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" } },
            h("span", { style: { fontWeight: 600, color: "var(--nm-fg)" } }, "Cobertura 4 APIs:"),
            ...(health.discovery_report.apis || []).map((a) =>
              h(
                "span",
                {
                  key: a.provider,
                  className: "nm-pill nm-num",
                  "data-tone": (a.approvedCount || 0) > 0 ? "ok" : a.online ? undefined : "err",
                  style: { fontSize: "10.5px" },
                },
                `${a.platform}: ${a.approvedCount ?? 0} aprov. / ${a.rawCount} cat.`
              )
            )
          ),
          h(
            "span",
            { className: "nm-num", style: { fontSize: "11px", color: "var(--nm-muted)" } },
            `${health.discovery_report.autoApprovedCount ?? 0} auto, ${health.discovery_report.vipApprovedCount ?? 0} VIP (${formatShortTime(health.discovery_report.updatedAt)})`
          )
        ),

      // 4. Escadas Ativas por Tier (com Editor Manual de API + Modelo + Posição)
      h(
        "div",
        {
          className: "nm-surface",
          "data-tier-ladder-editor": "true",
          style: { padding: "12px 14px", display: "flex", flexDirection: "column", gap: "10px" },
        },
        h(
          "div",
          { style: { display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "6px" } },
          h(
            "span",
            { style: { fontSize: "13px", fontWeight: 600, color: "var(--nm-fg)" } },
            "Escadas de Failover por Tier (model-control-plane.json)"
          ),
          h(
            "span",
            { style: { fontSize: "11px", color: "var(--nm-muted)" } },
            "Clique em Editar em qualquer tier para escolher API, modelo e posição (#1 ao último)"
          )
        ),
        h(
          "div",
          { style: { display: "flex", flexDirection: "column", gap: "8px" } },
          TIER_DISPLAY.map((tier) => {
            const ladder = health?.tierFallbackGroups?.[tier.groupKey] || [];
            const probe = tierProbes[tier.alias];
            const isTesting = testingTier === tier.alias;
            const isEditing = editingTier === tier.groupKey;
            const isManual = manualTierGroups.has(tier.groupKey);
            const isSaving = savingTier === tier.groupKey;

            return h(
              "div",
              {
                key: tier.alias,
                style: {
                  display: "flex",
                  flexDirection: "column",
                  gap: "8px",
                  padding: "10px 12px",
                  borderRadius: "8px",
                  backgroundColor: "var(--surface-inset, var(--nm-inset))",
                  border: `1px solid ${isEditing ? "var(--nm-primary)" : "var(--border-primary, var(--nm-border))"}`,
                },
              },
              // Linha principal do Tier
              h(
                "div",
                {
                  style: {
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    flexWrap: "wrap",
                    gap: "10px",
                  },
                },
                h(
                  "div",
                  { style: { display: "flex", flexDirection: "column", gap: "6px", minWidth: "240px", flex: 1 } },
                  h(
                    "div",
                    { style: { display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" } },
                    h(
                      "code",
                      { className: "nm-mono", style: { fontSize: "12px", fontWeight: 600, color: "var(--nm-fg)" } },
                      tier.alias
                    ),
                    h("span", { style: { fontSize: "11px", color: "var(--nm-muted)" } }, tier.label),
                    tier.badge &&
                      h(
                        "span",
                        { className: "nm-pill", "data-tone": "accent", style: { fontSize: "10px" } },
                        tier.badge
                      ),
                    isManual &&
                      h(
                        "span",
                        { className: "nm-pill", "data-tone": "ok", style: { fontSize: "10px" } },
                        "Ordem Manual"
                      )
                  ),
                  h(
                    "div",
                    { style: { display: "flex", gap: "6px", flexWrap: "wrap" } },
                    ladder.length === 0
                      ? h("span", { style: { fontSize: "11px", color: "var(--nm-muted)" } }, "Aguardando Control Plane...")
                      : ladder.slice(0, 8).map((item, idx) => {
                          const modOpen = Boolean(openModelCircuits[item.model.toLowerCase()]);
                          const provOpen = Boolean(openProviderCircuits[item.provider.toLowerCase()]);
                          const tone = modOpen || provOpen ? "warn" : idx === 0 ? "ok" : undefined;
                          return h(
                            "span",
                            {
                              key: `${tier.alias}-${item.provider}-${item.model}-${idx}`,
                              className: "nm-pill nm-mono",
                              "data-tone": tone,
                              style: {
                                fontSize: "10.5px",
                                display: "inline-flex",
                                alignItems: "center",
                                gap: "5px",
                                padding: isEditing ? "2px 6px" : undefined,
                              },
                              title: `API: ${item.provider}${modOpen ? " (circuito modelo aberto)" : provOpen ? " (circuito provedor aberto)" : ""}`,
                            },
                            h("span", null, `#${idx + 1} ${item.model}`),
                            h(
                              "span",
                              { style: { opacity: 0.72, fontSize: "9.5px" } },
                              `· ${providerShortLabel(item.provider)}`
                            ),
                            isEditing &&
                              h(
                                "span",
                                { style: { display: "inline-flex", alignItems: "center", gap: "2px", marginLeft: "3px" } },
                                h(
                                  "button",
                                  {
                                    type: "button",
                                    disabled: isSaving || idx === 0,
                                    onClick: () => void handleMoveModel(tier.groupKey, ladder, idx, -1),
                                    title: "Subir colocação",
                                    style: {
                                      background: "transparent",
                                      border: "none",
                                      color: "inherit",
                                      cursor: idx === 0 ? "default" : "pointer",
                                      opacity: idx === 0 ? 0.3 : 0.9,
                                      padding: "0 2px",
                                      fontSize: "10px",
                                    },
                                  },
                                  "◀"
                                ),
                                h(
                                  "button",
                                  {
                                    type: "button",
                                    disabled: isSaving || idx === ladder.length - 1,
                                    onClick: () => void handleMoveModel(tier.groupKey, ladder, idx, 1),
                                    title: "Descer colocação",
                                    style: {
                                      background: "transparent",
                                      border: "none",
                                      color: "inherit",
                                      cursor: idx === ladder.length - 1 ? "default" : "pointer",
                                      opacity: idx === ladder.length - 1 ? 0.3 : 0.9,
                                      padding: "0 2px",
                                      fontSize: "10px",
                                    },
                                  },
                                  "▶"
                                ),
                                h(
                                  "button",
                                  {
                                    type: "button",
                                    disabled: isSaving,
                                    onClick: () => void handleRemoveModel(tier.groupKey, ladder, idx),
                                    title: "Remover deste tier",
                                    style: {
                                      background: "transparent",
                                      border: "none",
                                      color: "var(--nm-danger)",
                                      cursor: "pointer",
                                      padding: "0 2px",
                                      fontSize: "11px",
                                      fontWeight: 700,
                                    },
                                  },
                                  "×"
                                )
                              )
                          );
                        })
                  )
                ),
                h(
                  "div",
                  { style: { display: "flex", alignItems: "center", gap: "6px", flexWrap: "wrap" } },
                  probe &&
                    h(
                      "span",
                      {
                        className: "nm-pill nm-num",
                        "data-tone": probe.ok ? "ok" : "err",
                        style: { fontSize: "10.5px" },
                      },
                      probe.ok
                        ? `${probe.actualModel || "OK"} (hop ${probe.hop}, ${probe.latencyMs}ms)`
                        : `HTTP ${probe.status || "erro"}`
                    ),
                  isManual &&
                    h(
                      "button",
                      {
                        type: "button",
                        className: "nm-btn",
                        "data-variant": "ghost",
                        disabled: isSaving,
                        onClick: () => void handleClearManualTier(tier.groupKey),
                        style: { fontSize: "10.5px", padding: "4px 8px" },
                      },
                      "Voltar p/ Auto"
                    ),
                  h(
                    "button",
                    {
                      type: "button",
                      className: "nm-btn",
                      "data-variant": isEditing ? "primary" : undefined,
                      onClick: () => setEditingTier(isEditing ? null : tier.groupKey),
                      style: { fontSize: "11px", padding: "4px 10px" },
                    },
                    isEditing ? "Concluir" : "Editar"
                  ),
                  h(
                    "button",
                    {
                      type: "button",
                      className: "nm-btn",
                      disabled: !isOnline || isTesting,
                      onClick: () => void handleProbeTier(tier.alias),
                      style: { fontSize: "11px", padding: "4px 10px" },
                    },
                    isTesting ? "Testando..." : "Testar"
                  )
                )
              ),

              // Painel Inline de Adição (API + Modelo + Posição) quando o Tier está em edição
              isEditing &&
                h(
                  "div",
                  {
                    style: {
                      display: "flex",
                      flexWrap: "wrap",
                      alignItems: "center",
                      gap: "8px",
                      paddingTop: "8px",
                      borderTop: "1px dashed var(--border-primary, var(--nm-border))",
                    },
                  },
                  h(
                    "select",
                    {
                      className: "nm-select",
                      value: draftApi,
                      onChange: (e: any) => setDraftApi(String(e.target.value)),
                      title: "API / Provedor",
                      style: {
                        backgroundColor: "var(--bg-panel, var(--nm-surface))",
                        border: "1px solid var(--border-primary, var(--nm-border))",
                        color: "var(--text-primary, var(--nm-fg))",
                        borderRadius: "6px",
                        padding: "5px 8px",
                        fontSize: "11.5px",
                      },
                    },
                    API_PROVIDERS.map((ap) => h("option", { key: ap.id, value: ap.id }, ap.label))
                  ),
                  h(
                    "select",
                    {
                      className: "nm-select",
                      value: draftModel,
                      onChange: (e: any) => setDraftModel(String(e.target.value)),
                      title: "Modelo do catálogo desta API",
                      style: {
                        backgroundColor: "var(--bg-panel, var(--nm-surface))",
                        border: "1px solid var(--border-primary, var(--nm-border))",
                        color: "var(--text-primary, var(--nm-fg))",
                        borderRadius: "6px",
                        padding: "5px 8px",
                        fontSize: "11.5px",
                        minWidth: "220px",
                        maxWidth: "320px",
                      },
                    },
                    modelsForDraftApi.map((mid: string) => h("option", { key: mid, value: mid }, mid))
                  ),
                  h("input", {
                    type: "text",
                    className: "nm-input",
                    placeholder: "ou digite ID exato do modelo...",
                    value: draftCustomModel,
                    onChange: (e: any) => setDraftCustomModel(String(e.target.value)),
                    style: {
                      backgroundColor: "var(--bg-panel, var(--nm-surface))",
                      border: "1px solid var(--border-primary, var(--nm-border))",
                      color: "var(--text-primary, var(--nm-fg))",
                      borderRadius: "6px",
                      padding: "5px 8px",
                      fontSize: "11.5px",
                      width: "190px",
                    },
                  }),
                  h(
                    "select",
                    {
                      className: "nm-select",
                      value: draftPosition,
                      onChange: (e: any) => setDraftPosition(String(e.target.value)),
                      title: "Posição na escada",
                      style: {
                        backgroundColor: "var(--bg-panel, var(--nm-surface))",
                        border: "1px solid var(--border-primary, var(--nm-border))",
                        color: "var(--text-primary, var(--nm-fg))",
                        borderRadius: "6px",
                        padding: "5px 8px",
                        fontSize: "11.5px",
                      },
                    },
                    [
                      { v: "0", label: "#1 (Primeiro)" },
                      ...Array.from({ length: Math.max(4, ladder.length) }, (_, i) => ({
                        v: String(i + 1),
                        label: `#${i + 2}`,
                      })),
                      { v: "last", label: "Último" },
                    ].map((opt) => h("option", { key: opt.v, value: opt.v }, opt.label))
                  ),
                  h(
                    "button",
                    {
                      type: "button",
                      className: "nm-btn",
                      "data-variant": "primary",
                      disabled: isSaving,
                      onClick: () => void handleAddModelToTier(tier.groupKey, ladder),
                      style: { fontSize: "11px", padding: "5px 12px" },
                    },
                    isSaving ? "Salvando..." : "+ Adicionar na Posição"
                  )
                )
            );
          })
        )
      ),

      // 5. Telemetria Recente (Últimas Requisições)
      h(
        "div",
        {
          className: "nm-surface",
          style: { padding: "12px 14px", display: "flex", flexDirection: "column", gap: "8px" },
        },
        h(
          "div",
          { style: { display: "flex", justifyContent: "space-between", alignItems: "center" } },
          h(
            "span",
            { style: { fontSize: "13px", fontWeight: 600, color: "var(--nm-fg)" } },
            "Últimas Requisições no Roteador"
          ),
          absorbedEntries.length > 0 &&
            h(
              "span",
              { className: "nm-num", style: { fontSize: "11px", color: "var(--nm-muted)" } },
              `Erros absorvidos: ${absorbedEntries.slice(0, 3).map(([k, v]) => `${k} (${v}×)`).join(", ")}`
            )
        ),
        (metrics?.recent_events || []).length === 0
          ? h(
              "div",
              { style: { fontSize: "12px", color: "var(--nm-muted)", padding: "12px 0" } },
              "Nenhuma requisição registrada ainda em router-telemetry.jsonl."
            )
          : h(
              "div",
              { style: { overflowX: "auto" } },
              h(
                "table",
                { style: { width: "100%", borderCollapse: "collapse", fontSize: "12px" } },
                h(
                  "thead",
                  null,
                  h(
                    "tr",
                    { style: { textAlign: "left", color: "var(--nm-muted)", borderBottom: "1px solid var(--border-primary, var(--nm-border))" } },
                    ["Hora", "Tier", "Modelo real", "Provedor", "Hop", "Estado", "Latência"].map((col) =>
                      h("th", { key: col, style: { padding: "6px 8px", fontWeight: 500 } }, col)
                    )
                  )
                ),
                h(
                  "tbody",
                  null,
                  (metrics?.recent_events || []).slice(0, 15).map((ev, idx) =>
                    h(
                      "tr",
                      {
                        key: `${ev.ts}-${idx}`,
                        style: { borderBottom: "1px solid var(--border-primary, var(--nm-border))" },
                      },
                      h("td", { className: "nm-num", style: { padding: "6px 8px", color: "var(--nm-muted)" } }, formatShortTime(ev.ts)),
                      h("td", { className: "nm-mono", style: { padding: "6px 8px", color: "var(--nm-fg)" } }, ev.requested_model),
                      h("td", { className: "nm-mono", style: { padding: "6px 8px", color: "var(--nm-fg-secondary)" } }, ev.actual_model || "—"),
                      h("td", { style: { padding: "6px 8px", color: "var(--nm-muted)" } }, ev.provider || "—"),
                      h(
                        "td",
                        { style: { padding: "6px 8px" } },
                        h(
                          "span",
                          {
                            className: "nm-pill nm-num",
                            "data-tone": ev.hop > 0 ? "warn" : "ok",
                            style: { fontSize: "10.5px" },
                          },
                          ev.sticky_attempt && ev.sticky_attempt > 0
                            ? `sticky #${ev.sticky_attempt}`
                            : `hop ${ev.hop}`
                        )
                      ),
                      h(
                        "td",
                        { style: { padding: "6px 8px" } },
                        h(
                          "span",
                          {
                            className: "nm-pill nm-num",
                            "data-tone": ev.status === 200 ? "ok" : "err",
                            style: { fontSize: "10.5px" },
                          },
                          String(ev.status)
                        )
                      ),
                      h(
                        "td",
                        { className: "nm-num", style: { padding: "6px 8px", color: "var(--nm-muted)" } },
                        `${ev.latency_ms}ms`
                      )
                    )
                  )
                )
              )
            )
      )
    );
  };
}
