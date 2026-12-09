// ─────────────────────────────────────────────────────────────────────────────
// NEXUSMIND RANKING & ROTEAMENTO TAB (v2.6 — Buzz Native Minimalist Design)
// Visual limpo seguindo os tokens nativos do Buzz (--bg-panel, --border-primary,
// --text-primary, --affordance-subtle), zero "boneca russa":
//   1. Barra compacta de critérios de roteamento (Tier, Estratégia, Teto de Custo, Forçar :free)
//   2. Faixa única do modelo #1 eleito + aplicação direta em agente
//   3. Tabela limpa com toggle 1-clique "Auto ✓ / Manual 🔒" (proibir auto-designação) e Fixar Tier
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

const TIER_OPTIONS: Array<{ id: RankingTier; label: string }> = [
  { id: "geral", label: "Geral" },
  { id: "tier1_fast", label: "Tier 1 Rápido" },
  { id: "tier2_balanced", label: "Tier 2 Código" },
  { id: "tier3_frontier", label: "Tier 3 Frontier" },
  { id: "reasoning", label: "Raciocínio" },
  { id: "decision", label: "Decisão" },
];

const STRATEGY_OPTIONS: Array<{ id: RoutingStrategy; label: string }> = [
  { id: "balanced", label: "Balanceado" },
  { id: "speed", label: "Velocidade" },
  { id: "quality", label: "Máxima qualidade" },
  { id: "cost", label: "Menor custo" },
];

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

export function createModelRankingTabComponent(
  ctx: Context,
  groups: Record<string, CanonicalGroupDef>
) {
  const React = ctx.react;
  const h = React.createElement;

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
  }) {
    const [selectedTier, setSelectedTier] = React.useState<RankingTier>("geral");
    const [policy, setPolicy] = React.useState<RoutingPolicy>(() => loadSavedRoutingPolicy());
    const [usageByModel, setUsageByModel] = React.useState<Record<string, GatewayUsageMetrics>>({});
    const [usageSampleSize, setUsageSampleSize] = React.useState<number>(0);
    const [probingTop, setProbingTop] = React.useState<boolean>(false);
    const [runningEval, setRunningEval] = React.useState<boolean>(false);
    const [evalProgress, setEvalProgress] = React.useState<string | null>(null);
    const [selectedAgentKey, setSelectedAgentKey] = React.useState<string>("");
    const [applyingModel, setApplyingModel] = React.useState<string | null>(null);
    const [onlyAutoEligible, setOnlyAutoEligible] = React.useState<boolean>(false);
    const [searchFilter, setSearchFilter] = React.useState<string>("");
    const [controlPlane, setControlPlane] = React.useState<any>(() => initialControlPlane ?? null);

    const refreshControlPlane = React.useCallback(async () => {
      const host = (ctx as any)?.host;
      if (typeof host?.readFile !== "function") return;
      for (const p of ["~/.buzz/.scratch/model-control-plane.json", "/Users/heltonfraga/.buzz/.scratch/model-control-plane.json"]) {
        try {
          const raw = await host.readFile(p);
          if (!raw) continue;
          const txt = typeof raw === "string" ? raw : new TextDecoder("utf-8").decode(raw instanceof Uint8Array ? raw : new Uint8Array(raw));
          const parsed = JSON.parse(txt);
          if (parsed && Array.isArray(parsed.models)) {
            setControlPlane(parsed);
            return;
          }
        } catch {}
      }
    }, []);

    React.useEffect(() => {
      refreshControlPlane();
    }, [refreshControlPlane]);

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
      setUsageByModel(loaded.byModel);
      setUsageSampleSize(loaded.sampleSize);
    }, []);

    React.useEffect(() => {
      refreshUsageTelemetry();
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
        controlPlaneTierLadders: controlPlane?.tierFallbackGroups && typeof controlPlane.tierFallbackGroups === "object" ? controlPlane.tierFallbackGroups : undefined,
      });
    }, [models, usageByModel, usageSampleSize, modelTests, disabledModels, selectedTier, policy, vipPolicy, qualityBench, quarantines, controlPlane]);

    React.useEffect(() => {
      if (snapshot.models.length === 0) return;
      persistModelRankingSnapshot(ctx, snapshot);
    }, [snapshot]);

    const visibleRows: RankedGatewayModel[] = React.useMemo(() => {
      const q = searchFilter.trim().toLowerCase();
      return snapshot.models
        .filter((r) => {
          if (r.isDisabled) return false;
          if (policy.forceFree && !r.isFree) return false;
          if (onlyAutoEligible && !r.eligibleForAuto) return false;
          if (q && !r.model.toLowerCase().includes(q)) return false;
          return true;
        })
        .slice(0, 40);
    }, [snapshot, policy.forceFree, onlyAutoEligible, searchFilter]);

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
      const topToTest = visibleRows.slice(0, 6);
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
      const topToEval = visibleRows.slice(0, 8);
      if (topToEval.length === 0) return;
      setRunningEval(true);
      setEvalProgress(`Eval 0/${topToEval.length}`);
      onNotify({
        type: "info",
        text: `Rodando Eval de Qualidade & Tool-Calling nos top ${topToEval.length} modelos...`,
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
          text: `Eval concluído: ${approved}/${testedSlice.length} aprovados em Tool-Calling. Ranking e OrgFy atualizados.`,
        });
      } catch (err: any) {
        onNotify({ type: "error", text: `Erro no Eval manual: ${err?.message || err}` });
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
        onNotify({ type: "success", text: `${target.name || target.key} atualizado para ${modelId}.` });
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
    const avgApprovedLat = approvedList.length > 0
      ? Math.round(approvedList.reduce((acc, m) => acc + Number(m.latencyMs || 0), 0) / approvedList.length)
      : null;

    return h(
      "div",
      { style: { display: "flex", flexDirection: "column", gap: "14px" } },

      // 0. Dashboard SOTA Eval-First Control Plane (KPIs + Gráficos SVG nativos)
      cpSummary &&
        h(
          "div",
          { "data-nm-sota-dashboard": "true", style: { display: "flex", flexDirection: "column", gap: "12px" } },
          h(
            "div",
            { style: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: "10px" } },
            [
              {
                label: "Aprovados no eval",
                val: `${safeCount(cpSummary.approvedCount) ?? 0}/${safeCount(cpSummary.totalEvaluated) ?? 0}`,
                sub: formatControlPlaneSummaryBreakdown(cpSummary),
                tone: "ok",
              },
              {
                label: "Sucesso real em 24h",
                val: typeof cpSummary.prodSuccessRate24hPct === "number" && Number.isFinite(cpSummary.prodSuccessRate24hPct)
                  ? `${cpSummary.prodSuccessRate24hPct.toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%`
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
                sub: policy.forceFree ? "Modo :free ativo" : `Auto #1: ${controlPlane?.bestByTier?.geral || "—"}`,
                tone: "accent",
              },
            ].map((k) =>
              h(
                "div",
                { key: k.label, className: "nm-card-pad", style: { padding: "11px 13px" } },
                h("div", { style: { fontSize: "11.5px", fontWeight: 500, color: "var(--nm-muted)" } }, k.label),
                h("div", { className: "nm-num", style: { fontSize: "18px", fontWeight: 700, marginTop: "4px", color: k.tone === "ok" ? "var(--nm-ok)" : k.tone === "warn" ? "var(--nm-warn)" : "var(--nm-fg)" } }, k.val),
                h("div", { style: { fontSize: "11px", color: "var(--nm-muted)", marginTop: "2px" } }, k.sub)
              )
            )
          ),
          h(
            "div",
            { style: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: "12px" } },
            // Gráfico 1: SVG Eval Score × Latência × Sucesso 24h (Top 8)
            h(
              "div",
              { className: "nm-card-pad", style: { display: "flex", flexDirection: "column", gap: "8px", padding: "12px 14px" } },
              h(
                "div",
                { style: { display: "flex", justifyContent: "space-between", alignItems: "center" } },
                h("span", { style: { fontSize: "12.5px", fontWeight: 600 } }, "Eval SOTA v2 (score, latência e prod 24h)"),
                h("span", { className: "nm-num", style: { fontSize: "10.5px", color: "var(--nm-muted)" } }, "0–100 pts")
              ),
              h(
                "svg",
                { viewBox: "0 0 440 212", style: { width: "100%", height: "212px", display: "block" }, role: "img", "aria-label": "Ranking Eval Score por modelo" },
                cpModels.slice(0, 8).map((m, i) => {
                  const y = 8 + i * 25;
                  const score = Math.max(0, Math.min(100, Number(m.evalScore || 0)));
                  const barW = Math.max(4, (score / 100) * 190);
                  const color = !m.online
                    ? "var(--nm-danger)"
                    : m.policyState === "blocked"
                    ? "var(--nm-warn)"
                    : m.policyState === "vip"
                    ? "var(--nm-primary)"
                    : "var(--nm-ok)";
                  const shortName = String(m.model || "").split("/").pop() || m.model;
                  const label = shortName.length > 22 ? shortName.slice(0, 20) + "…" : shortName;
                  const prodPct = m.prod24h?.successRate24hPct;
                  return h(
                    "g",
                    { key: m.model },
                    h("text", { x: 0, y: y + 12, fill: "var(--text-secondary, var(--nm-fg-secondary))", fontSize: "10.5", style: { fontFamily: "inherit" } }, label),
                    h("rect", { x: 150, y: y + 2, width: 190, height: 13, rx: 4, fill: "var(--surface-inset, var(--nm-inset))" }),
                    h("rect", { x: 150, y: y + 2, width: barW, height: 13, rx: 4, fill: color }),
                    h(
                      "text",
                      { x: 348, y: y + 12, fill: "var(--text-primary, var(--nm-fg))", fontSize: "10", style: { fontFamily: "inherit", fontVariantNumeric: "tabular-nums" } },
                      `${score.toFixed(1)}, ${fmtMs(m.latencyMs)}${typeof prodPct === "number" ? `, ${Math.round(prodPct)}%` : ""}`
                    )
                  );
                })
              )
            ),
            // Gráfico 2: Saúde por Provedor (Provider Health Matrix)
            h(
              "div",
              { className: "nm-card-pad", style: { display: "flex", flexDirection: "column", gap: "10px", padding: "12px 14px" } },
              h(
                "div",
                { style: { display: "flex", justifyContent: "space-between", alignItems: "center" } },
                h("span", { style: { fontSize: "12.5px", fontWeight: 600 } }, "Saúde por provedor (API NexusMind)"),
                h("span", { className: "nm-num", style: { fontSize: "10.5px", color: "var(--nm-muted)" } }, `${cpProviders.length} provedores`)
              ),
              cpProviders.map((p) => {
                const pct = Math.max(0, Math.min(100, Number(p.healthPct || 0)));
                const toneColor = pct >= 70 ? "var(--nm-ok)" : pct >= 40 ? "var(--nm-warn)" : "var(--nm-danger)";
                return h(
                  "div",
                  { key: p.provider, style: { display: "flex", flexDirection: "column", gap: "4px" } },
                  h(
                    "div",
                    { style: { display: "flex", justifyContent: "space-between", fontSize: "11.5px" } },
                    h("span", { style: { fontWeight: 600 } }, String(p.provider || "").replace("nexusmind_", "")),
                    h("span", { className: "nm-num", style: { color: "var(--nm-muted)", fontSize: "10.5px" } }, `${safeCount(p.approved) ?? 0}/${safeCount(p.total) ?? 0} aprov., ${safeCount(p.online) ?? 0} online, ${fmtMs(p.avgLatencyMs)}`)
                  ),
                  h(
                    "div",
                    { style: { height: "8px", borderRadius: "999px", backgroundColor: "var(--surface-inset, var(--nm-inset))", overflow: "hidden" } },
                    h("div", { style: { width: `${Math.max(4, pct)}%`, height: "100%", borderRadius: "999px", backgroundColor: toneColor } })
                  )
                );
              }),
              h(
                "div",
                { style: { marginTop: "auto", paddingTop: "8px", borderTop: "1px solid var(--nm-border)", fontSize: "10.5px", color: "var(--nm-muted)", display: "flex", justifyContent: "space-between" } },
                h("span", null, "Hard Gate: Tool Call ≥ 80% + Schema ≥ 80% + Score ≥ 80"),
                h("span", { className: "nm-mono" }, controlPlane?.evalVersion || "sota-v2")
              )
            )
          )
        ),

      // 1. Barra compacta de Tier + Critérios de Roteamento (CodeDen + Buzz Theme)
      h(
        "div",
        {
          className: "nm-card-pad",
          style: { display: "flex", flexDirection: "column", gap: "10px", padding: "12px 14px" },
        },
        // Linha 1: Tiers + Ação de Healthcheck
        h(
          "div",
          { style: { display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "8px" } },
          h(
            "div",
            { className: "nm-segmented", style: { flexWrap: "nowrap", overflowX: "auto", maxWidth: "100%" } },
            TIER_OPTIONS.map((t) => {
              const active = selectedTier === t.id;
              return h(
                "button",
                {
                  key: t.id,
                  type: "button",
                  className: "nm-seg-btn",
                  "data-active": active ? "true" : "false",
                  onClick: () => setSelectedTier(t.id),
                },
                t.label
              );
            })
          ),
          h(
            "div",
            { style: { display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" } },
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
                disabled: runningEval || probingTop || visibleRows.length === 0,
                title: "Testa Tool-Calling, integridade e latência dos top 8 modelos e atualiza o Ranking + OrgFy",
              },
              runningEval ? (evalProgress || "Rodando Eval...") : "Rodar Eval (Top 8)"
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
              probingTop ? "Testando..." : "Testar Top 6"
            )
          )
        ),

        // Linha 2: Critérios de Política (Estratégia, Teto de Custo, Forçar :free, Busca)
        h(
          "div",
          {
            style: {
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              flexWrap: "wrap",
              gap: "10px",
              paddingTop: "8px",
              borderTop: "1px solid var(--border-primary, var(--nm-border))",
            },
          },
          h(
            "div",
            { style: { display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" } },
            // Estratégia
            h(
              "label",
              { style: { display: "inline-flex", alignItems: "center", gap: "6px", fontSize: "11.5px", color: "var(--text-secondary, var(--nm-muted))" } },
              "Critério:",
              h(
                "select",
                {
                  className: "nm-select",
                  value: policy.strategy,
                  onChange: (e: any) => updatePolicy((p) => ({ ...p, strategy: e.target.value as RoutingStrategy })),
                  style: {
                    backgroundColor: "var(--surface-inset, var(--nm-inset))",
                    color: "var(--text-primary, var(--nm-fg))",
                    border: "1px solid var(--border-primary, var(--nm-border))",
                    borderRadius: "6px",
                    padding: "4px 8px",
                    fontSize: "11.5px",
                  },
                },
                STRATEGY_OPTIONS.map((s) => h("option", { key: s.id, value: s.id }, s.label))
              )
            ),
            // Teto de custo por requisição
            h(
              "label",
              { style: { display: "inline-flex", alignItems: "center", gap: "6px", fontSize: "11.5px", color: "var(--text-secondary, var(--nm-muted))" } },
              "Teto custo/req:",
              h(
                "select",
                {
                  className: "nm-select",
                  value: policy.maxCostPerReqUsd === null ? "" : String(policy.maxCostPerReqUsd),
                  onChange: (e: any) => {
                    const v = e.target.value ? Number(e.target.value) : null;
                    updatePolicy((p) => ({ ...p, maxCostPerReqUsd: v }));
                  },
                  style: {
                    backgroundColor: "var(--surface-inset, var(--nm-inset))",
                    color: "var(--text-primary, var(--nm-fg))",
                    border: "1px solid var(--border-primary, var(--nm-border))",
                    borderRadius: "6px",
                    padding: "4px 8px",
                    fontSize: "11.5px",
                  },
                },
                h("option", { value: "" }, "Sem teto"),
                h("option", { value: "0.005" }, "≤ US$ 0,005"),
                h("option", { value: "0.02" }, "≤ US$ 0,020"),
                h("option", { value: "0.05" }, "≤ US$ 0,050")
              )
            ),
            // Toggle Forçar :free (explicitamente pedido)
            h(
              "label",
              {
                style: {
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "6px",
                  fontSize: "11px",
                  padding: "4px 9px",
                  borderRadius: "7px",
                  cursor: "pointer",
                  border: `1px solid ${policy.forceFree ? "var(--nm-primary-border)" : "var(--nm-border)"}`,
                  backgroundColor: policy.forceFree ? "var(--nm-primary-soft)" : "transparent",
                  color: policy.forceFree ? "var(--nm-primary-text)" : "var(--nm-fg-secondary)",
                  fontWeight: policy.forceFree ? "600" : "500",
                },
              },
              h("input", {
                type: "checkbox",
                className: "nm-check",
                checked: policy.forceFree,
                onChange: (e: any) => updatePolicy((p) => ({ ...p, forceFree: Boolean(e.target.checked) })),
              }),
              "Forçar modelos :free"
            ),
            // Filtro elegíveis para auto-designação
            h(
              "label",
              { style: { display: "inline-flex", alignItems: "center", gap: "5px", fontSize: "11px", color: "var(--nm-muted)", cursor: "pointer" } },
              h("input", {
                type: "checkbox",
                className: "nm-check",
                checked: onlyAutoEligible,
                onChange: (e: any) => setOnlyAutoEligible(Boolean(e.target.checked)),
              }),
              "Só elegíveis (Auto)"
            )
          ),
          h("input", {
            type: "text",
            className: "nm-input",
            placeholder: "Filtrar modelo...",
            value: searchFilter,
            onChange: (e: any) => setSearchFilter(e.target.value),
            style: { width: "170px", fontSize: "11.5px" },
          })
        )
      ),

      // 2. Faixa única do Modelo #1 Eleito + Aplicação Direta (com acento herdado do Buzz)
      h(
        "div",
        {
          className: "nm-card-pad",
          style: {
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: "12px",
            padding: "11px 14px",
            borderColor: activeWinner ? "var(--nm-primary-border)" : "var(--nm-border)",
          },
        },
        h(
          "div",
          { style: { display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" } },
          h(
            "span",
            { className: "nm-pill", "data-tone": "accent" },
            activeWinner?.pinned ? "Fixado" : "Auto #1"
          ),
          h(
            "span",
            { className: "nm-mono", style: { fontSize: "13px", fontWeight: "700", color: "var(--nm-fg)" } },
            activeWinner ? activeWinner.model : "Nenhum elegível"
          ),
          activeWinner &&
            h(
              "span",
              { className: "nm-num", style: { fontSize: "11.5px", color: "var(--nm-muted)" } },
              `score ${activeWinner.score}, ${activeWinner.calls.toLocaleString("pt-BR")} reqs, ${fmtCost(activeWinner.avgCostUsd)}`
            ),
          h(
            "span",
            { className: "nm-num", style: { fontSize: "11px", color: "var(--nm-muted)" } },
            `(${usageSampleSize.toLocaleString("pt-BR")} chamadas, ${policy.autoAssignBlocked.length} bloqueados p/ auto)`
          )
        ),
        agentsList.length > 0 &&
          h(
            "div",
            { style: { display: "flex", alignItems: "center", gap: "8px" } },
            h(
              "select",
              {
                className: "nm-select",
                value: selectedAgentKey,
                onChange: (e: any) => setSelectedAgentKey(e.target.value),
                style: { fontSize: "11.5px" },
              },
              agentsList.map((a) =>
                h("option", { key: a.key, value: a.key }, `${a.name || a.key} (${a.config?.model || "padrão"})`)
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
                  style: { padding: "5px 10px", fontSize: "11.5px" },
                },
                "Aplicar #1"
              )
          )
      ),

      // 3. Tabela minimalista de Ranking + Controle de Auto-Designação por Modelo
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
              {
                style: {
                  borderBottom: "1px solid var(--border-primary, var(--nm-border))",
                  textAlign: "left",
                  color: "var(--text-secondary, var(--nm-muted))",
                  fontSize: "11.5px",
                },
              },
              ["#", "Modelo", "Auto-designação", "Score", "Na escada", "Estado", "Chamadas", "Latência p50", "Custo", "Ações"].map((col) =>
                h("th", { key: col, style: { padding: "9px 12px", fontWeight: "600" } }, col)
              )
            )
          ),
          h(
            "tbody",
            null,
            visibleRows.length === 0
              ? h(
                  "tr",
                  null,
                  h(
                    "td",
                    { colSpan: 10, style: { padding: "24px", textAlign: "center", color: "var(--text-secondary, var(--nm-muted))" } },
                    "Nenhum modelo corresponde aos critérios atuais."
                  )
                )
              : visibleRows.map((row, idx) => {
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
                  const healthColor = row.quarantined
                    ? "var(--nm-danger)"
                    : row.online === true
                    ? "var(--nm-ok)"
                    : row.online === false
                    ? "var(--nm-danger)"
                    : "var(--text-secondary, var(--nm-muted))";

                  return h(
                    "tr",
                    {
                      key: row.model,
                      style: {
                        borderBottom: "1px solid var(--border-primary, var(--nm-border))",
                        opacity: row.autoAssignBlocked ? 0.65 : 1,
                      },
                    },
                    h("td", { className: "nm-num", style: { padding: "8px 12px", color: "var(--text-secondary, var(--nm-muted))" } }, `${idx + 1}`),
                    h(
                      "td",
                      { style: { padding: "8px 12px", fontWeight: "500", color: "var(--text-primary, var(--nm-fg))" } },
                      h("span", null, row.model),
                      h(
                        "span",
                        { style: { marginLeft: "6px", fontSize: "11px", color: "var(--text-secondary, var(--nm-muted))" } },
                        row.group.replace("nexusmind_", "")
                      ),
                      row.isFree &&
                        h(
                          "span",
                          { className: "nm-pill", style: { marginLeft: "6px", fontSize: "10px", padding: "1px 6px" } },
                          "Grátis"
                        ),
                      isPinned &&
                        h(
                          "span",
                          { className: "nm-pill", "data-tone": "accent", style: { marginLeft: "6px", fontSize: "10px", padding: "1px 6px" } },
                          "Fixado"
                        )
                    ),
                    // Controle 1-clique em 3 estados: Auto | VIP | Bloq.
                    h(
                      "td",
                      { style: { padding: "8px 12px" } },
                      onSetModelAccessMode
                        ? h(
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
                                  "data-active": row.accessMode === opt.id ? opt.id : undefined,
                                  onClick: () => onSetModelAccessMode(row.model, opt.id),
                                  title:
                                    opt.id === "auto"
                                      ? "Liberado para pool automático dos agentes"
                                      : opt.id === "vip"
                                      ? "Reservado apenas para Iris e Conselho"
                                      : "Bloqueado para roteamento automático",
                                },
                                opt.label
                              )
                            )
                          )
                        : h(
                            "button",
                            {
                              onClick: () => toggleAutoAssignBlock(row.model),
                              className: "nm-btn",
                              style: { padding: "3px 8px", fontSize: "11px" },
                            },
                            row.autoAssignBlocked ? "Bloq." : "Auto"
                          )
                    ),
                    h(
                      "td",
                      { className: "nm-num", style: { padding: "8px 12px", fontWeight: "600", color: "var(--nm-fg)" } },
                      `${row.score}`,
                      row.toolCallOk !== null &&
                        h(
                          "span",
                          {
                            className: "nm-pill",
                            "data-tone": row.toolCallOk ? "ok" : "danger",
                            style: { marginLeft: "6px", fontSize: "9.5px", padding: "1px 5px" },
                            title: row.toolCallOk ? "Tool-Calling validado" : "Falha no Tool-Calling",
                          },
                          row.toolCallOk ? "TC" : "TC!"
                        )
                    ),
                    h(
                      "td",
                      {
                        style: { padding: "8px 12px", fontSize: "11px", maxWidth: "220px" },
                        title: row.inLadder
                          ? `Ativo na escada do Control Plane${row.ladderTiers.length ? ` (${row.ladderTiers.join(", ")})` : ""}`
                          : row.ladderExclusionReason || "Fora da escada",
                      },
                      row.inLadder
                        ? h(
                            "span",
                            { className: "nm-pill", "data-tone": "ok", style: { fontSize: "10px", padding: "1px 6px" } },
                            "Sim"
                          )
                        : h(
                            "div",
                            { style: { display: "flex", flexDirection: "column", gap: "2px", alignItems: "flex-start" } },
                            h(
                              "span",
                              {
                                className: "nm-pill",
                                "data-tone":
                                  row.ladderExclusionReason === "VIP"
                                    ? "accent"
                                    : row.ladderExclusionReason === "bloqueado"
                                    ? "warn"
                                    : "danger",
                                style: { fontSize: "10px", padding: "1px 6px" },
                              },
                              "Não"
                            ),
                            row.ladderExclusionReason &&
                              h(
                                "span",
                                {
                                  style: {
                                    fontSize: "10.5px",
                                    color: "var(--text-secondary, var(--nm-muted))",
                                    whiteSpace: "nowrap",
                                    overflow: "hidden",
                                    textOverflow: "ellipsis",
                                    maxWidth: "200px",
                                    display: "inline-block",
                                  },
                                },
                                row.ladderExclusionReason
                              )
                          )
                    ),
                    h(
                      "td",
                      { className: "nm-num", style: { padding: "8px 12px", fontSize: "11.5px", color: healthColor, whiteSpace: "nowrap" } },
                      h(
                        "span",
                        { style: { display: "inline-flex", alignItems: "center", gap: "6px" } },
                        h("span", { className: "nm-led", "data-tone": ledTone === "idle" ? undefined : ledTone }),
                        healthLabel
                      )
                    ),
                    h("td", { className: "nm-num", style: { padding: "8px 12px", color: "var(--text-secondary, var(--nm-fg-secondary))" } }, row.calls > 0 ? row.calls.toLocaleString("pt-BR") : "—"),
                    h("td", { className: "nm-num", style: { padding: "8px 12px", color: "var(--text-secondary, var(--nm-muted))" } }, fmtMs(row.avgFirstTokenMs ?? row.avgDurationMs ?? row.pingLatencyMs)),
                    h("td", { className: "nm-num", style: { padding: "8px 12px", color: "var(--text-secondary, var(--nm-muted))" } }, fmtCost(row.avgCostUsd, { isFree: row.isFree, estimatedProbeUsd: qualityBench?.[row.model]?.estimatedCostUsd ?? null })),
                    h(
                      "td",
                      { style: { padding: "8px 12px", whiteSpace: "nowrap" } },
                      h(
                        "div",
                        { style: { display: "flex", gap: "5px" } },
                        h(
                          "button",
                          {
                            type: "button",
                            className: "nm-btn",
                            "data-variant": isPinned ? "soft" : "ghost",
                            onClick: () => togglePinForTier(row.model),
                            title: isPinned ? "Desafixar deste tier" : `Fixar como padrão para ${selectedTier}`,
                            style: { padding: "3px 8px", fontSize: "11px" },
                          },
                          isPinned ? "Desafixar" : "Fixar"
                        ),
                        h(
                          "button",
                          {
                            type: "button",
                            className: "nm-btn",
                            "data-variant": "ghost",
                            onClick: () => onTestSingleModel(row.model),
                            style: { padding: "3px 8px", fontSize: "11px" },
                          },
                          "Testar"
                        ),
                        agentsList.length > 0 &&
                          row.accessMode !== "blocked" &&
                          h(
                            "button",
                            {
                              type: "button",
                              className: "nm-btn",
                              "data-variant": "soft",
                              onClick: () => handleApplyModel(row.model, row.group),
                              disabled: applyingModel === row.model,
                              style: { padding: "3px 8px", fontSize: "11px", fontWeight: "600" },
                            },
                            applyingModel === row.model ? "..." : "Aplicar"
                          )
                      )
                    )
                  );
                })
          )
        )
      )
    );
  };
}
