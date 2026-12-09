// ─────────────────────────────────────────────────────────────────────────────
// T149 — Aba "Qualidade" (NexusMind Plugin v2)
// Exibe disponibilidade (%) e latência reais (p50/p95) do Sub2API
// (/api/v1/channel-monitor-v2/*), matriz canal × modelo, erros recentes e
// cruza com o benchmark local de tool-calling (quality-bench.ts).
// Componentes isolados com tokens do Buzz (prontos para troca visual na T146).
// ─────────────────────────────────────────────────────────────────────────────

import type { Context } from "@buzz/author";
import type { QualityProbeResult } from "../services/quality-bench";
import {
  CHANNEL_MONITOR_RANGES,
  type ChannelMonitorBundle,
  type ChannelMonitorDataStatus,
  type ChannelMonitorState,
  type ChannelMonitorV2ErrorRow,
  type ChannelMonitorV2GroupBy,
  type ChannelMonitorV2Matrix,
  type ChannelMonitorV2Range,
  type ChannelMonitorV2Snapshot,
  type MergedQualityModelRow,
  buildChannelModelMatrixGrid,
  fetchChannelMonitorBundle,
  formatAvailabilityPct,
  formatErrorRatePct,
  formatLatencyMs,
  formatRelativeAge,
  mergeModelsWithQualityBench,
} from "../services/channel-monitor";

// Hex fixo permitido apenas para estados semânticos ok / alerta / erro
const SEMANTIC_COLORS = {
  ok: "#22c55e",
  warn: "#f59e0b",
  error: "#ef4444",
} as const;

type SemanticTone = "ok" | "warn" | "error" | "neutral";

function healthToTone(band?: string | null): SemanticTone {
  const b = String(band || "").toLowerCase();
  if (b === "healthy" || b === "ok") return "ok";
  if (b === "warning" || b === "degraded") return "warn";
  if (b === "critical" || b === "error") return "error";
  return "neutral";
}

function healthLabelPt(band?: string | null): string {
  const b = String(band || "").toLowerCase();
  if (b === "healthy" || b === "ok") return "Saudável";
  if (b === "warning" || b === "degraded") return "Alerta";
  if (b === "critical" || b === "error") return "Crítico";
  return "Sem amostra";
}

export type QualityAggregateStatus = ChannelMonitorDataStatus | "local_bench";

function statusToTone(status: QualityAggregateStatus): SemanticTone {
  if (status === "live" || status === "local_bench") return "ok";
  if (status === "stale") return "warn";
  if (status === "error") return "error";
  return "neutral";
}

function statusLabelPt(status: QualityAggregateStatus): string {
  if (status === "live") return "Ao vivo";
  if (status === "local_bench") return "Benchmark local";
  if (status === "stale") return "Em cache";
  if (status === "error") return "Erro";
  return "Sem dados";
}

function toneColor(tone: SemanticTone): string {
  if (tone === "ok") return SEMANTIC_COLORS.ok;
  if (tone === "warn") return SEMANTIC_COLORS.warn;
  if (tone === "error") return SEMANTIC_COLORS.error;
  return "var(--text-secondary)";
}

const BASE_CARD_STYLE: Record<string, string | number> = {
  backgroundColor: "var(--bg-panel)",
  border: "1px solid var(--border-primary)",
  borderRadius: "16px",
  padding: "12px 14px",
  fontFamily: "inherit",
};

const TABULAR_STYLE: Record<string, string | number> = {
  fontVariantNumeric: "tabular-nums",
  fontFamily: "inherit",
};

export interface QualityTabProps {
  token?: string;
  loadToken?: () => Promise<string | null>;
  qualityBench?: Record<string, QualityProbeResult>;
  initialBundle?: ChannelMonitorBundle | null;
  onNotify?: (msg: { type: "success" | "error" | "info"; text: string }) => void;
  onMeasureNow?: (onProgress: (text: string) => void) => Promise<void>;
}

export function resolveAggregateStatus(
  bundle: ChannelMonitorBundle | null,
  qualityBench?: Record<string, QualityProbeResult> | null
): {
  status: QualityAggregateStatus;
  fetched_at: string | null;
  error?: string;
  http_status?: number;
} {
  const benchEntries = qualityBench && typeof qualityBench === "object" ? Object.values(qualityBench).filter(Boolean) : [];
  let latestBenchIso: string | null = null;
  let latestBenchMs = 0;
  for (const b of benchEntries) {
    if (b?.testedAt) {
      const ms = Date.parse(b.testedAt);
      if (Number.isFinite(ms) && ms > latestBenchMs) {
        latestBenchMs = ms;
        latestBenchIso = b.testedAt;
      }
    }
  }

  if (!bundle) {
    if (benchEntries.length > 0) {
      return { status: "local_bench", fetched_at: latestBenchIso };
    }
    return { status: "empty", fetched_at: null };
  }
  const primary: Array<ChannelMonitorState<any>> = [
    bundle.models,
    bundle.snapshot,
    bundle.matrix,
    bundle.errors,
  ];
  const liveItem = primary.find((s) => s.status === "live");
  if (liveItem) {
    return { status: "live", fetched_at: liveItem.fetched_at, http_status: liveItem.http_status };
  }
  const staleItem = primary.find((s) => s.status === "stale");
  if (staleItem) {
    return {
      status: "stale",
      fetched_at: staleItem.fetched_at,
      error: staleItem.error,
      http_status: staleItem.http_status,
    };
  }
  const errItem = primary.find((s) => s.status === "error");
  if (errItem) {
    return {
      status: "error",
      fetched_at: errItem.fetched_at,
      error: errItem.error,
      http_status: errItem.http_status,
    };
  }
  if (benchEntries.length > 0) {
    return { status: "local_bench", fetched_at: latestBenchIso || bundle.models.fetched_at || bundle.snapshot.fetched_at };
  }
  return { status: "empty", fetched_at: bundle.models.fetched_at || bundle.snapshot.fetched_at };
}

export function createQualityTabComponent(ctx: Context) {
  const React = ctx.react;
  const h = React.createElement;

  function SemanticBadge(props: { tone: SemanticTone; label: string; title?: string }) {
    const color = toneColor(props.tone);
    return h(
      "span",
      {
        title: props.title,
        style: {
          display: "inline-flex",
          alignItems: "center",
          gap: "5px",
          padding: "2px 8px",
          borderRadius: "999px",
          fontSize: "11px",
          fontWeight: 600,
          lineHeight: "16px",
          color,
          backgroundColor: "var(--affordance-subtle)",
          border: `1px solid ${props.tone === "neutral" ? "var(--border-primary)" : color}`,
          whiteSpace: "nowrap",
          ...TABULAR_STYLE,
        },
      },
      h("span", {
        style: {
          width: "6px",
          height: "6px",
          borderRadius: "50%",
          backgroundColor: color,
          flexShrink: 0,
        },
      }),
      props.label
    );
  }

  function QualityStatusBar(props: {
    range: ChannelMonitorV2Range;
    onChangeRange: (next: ChannelMonitorV2Range) => void;
    platform: string;
    platforms: Array<{ value: string; label: string }>;
    onChangePlatform: (next: string) => void;
    loading: boolean;
    measuring: boolean;
    measureProgress: string | null;
    onMeasureNow: () => void;
    onRefresh: () => void;
    aggStatus: ReturnType<typeof resolveAggregateStatus>;
    measuredCount: number;
    approvedCount: number;
    rejectedCount: number;
    lastMeasuredIso: string | null;
  }) {
    const { aggStatus } = props;
    const tone = statusToTone(aggStatus.status);
    return h(
      "div",
      {
        "data-quality-status-bar": "true",
        className: "ui-card",
        style: {
          ...BASE_CARD_STYLE,
          display: "flex",
          flexDirection: "column",
          gap: "10px",
        },
      },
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
          { style: { display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" } },
          h(
            "span",
            { style: { fontSize: "14px", fontWeight: 600, color: "var(--text-primary)" } },
            "Qualidade do gateway"
          ),
          h(SemanticBadge, {
            tone,
            label: statusLabelPt(aggStatus.status),
            title:
              aggStatus.error ||
              (aggStatus.status === "local_bench"
                ? "Fonte: benchmark local de tool-calling (channel-monitor-v2 indisponível via token MCP)"
                : "Fonte: /api/v1/channel-monitor-v2"),
          }),
          h(
            "span",
            {
              "data-quality-summary-meta": "true",
              title:
                aggStatus.status === "local_bench"
                  ? "Fonte: benchmark local de tool-calling"
                  : "Fonte: /api/v1/channel-monitor-v2",
              style: {
                fontSize: "11.5px",
                color: "var(--text-secondary)",
                ...TABULAR_STYLE,
              },
            },
            `${props.measuredCount} ${props.measuredCount === 1 ? "modelo medido" : "modelos medidos"}, última medição ${props.lastMeasuredIso ? formatRelativeAge(props.lastMeasuredIso) : "nunca"}, ${props.approvedCount} aprovados e ${props.rejectedCount} reprovados`
          )
        ),
        h(
          "div",
          { style: { display: "flex", alignItems: "center", gap: "6px", flexWrap: "wrap" } },
          h(
            "div",
            {
              role: "group",
              "aria-label": "Período",
              style: {
                display: "inline-flex",
                flexWrap: "nowrap",
                overflowX: "auto",
                maxWidth: "100%",
                backgroundColor: "var(--surface-inset)",
                border: "1px solid var(--border-primary)",
                borderRadius: "8px",
                padding: "2px",
                gap: "2px",
              },
            },
            CHANNEL_MONITOR_RANGES.map((opt) => {
              const active = props.range === opt.value;
              return h(
                "button",
                {
                  key: opt.value,
                  type: "button",
                  "data-range": opt.value,
                  "data-active": active ? "true" : "false",
                  onClick: () => props.onChangeRange(opt.value),
                  style: {
                    fontFamily: "inherit",
                    fontSize: "11px",
                    fontWeight: active ? 600 : 500,
                    padding: "4px 8px",
                    borderRadius: "6px",
                    border: "none",
                    cursor: "pointer",
                    whiteSpace: "nowrap",
                    backgroundColor: active ? "var(--affordance-selected)" : "transparent",
                    color: active ? "var(--text-primary)" : "var(--text-secondary)",
                  },
                },
                opt.label
              );
            })
          ),
          props.platforms.length > 0 &&
            h(
              "select",
              {
                "aria-label": "Filtrar plataforma",
                value: props.platform,
                onChange: (e: any) => props.onChangePlatform(String(e.target.value)),
                style: {
                  fontFamily: "inherit",
                  fontSize: "11px",
                  padding: "5px 8px",
                  borderRadius: "8px",
                  backgroundColor: "var(--surface-inset)",
                  color: "var(--text-primary)",
                  border: "1px solid var(--border-primary)",
                },
              },
              h("option", { value: "all" }, "Todas plataformas"),
              props.platforms.map((p) =>
                h("option", { key: p.value, value: p.value }, p.label || p.value)
              )
            ),
          h(
            "button",
            {
              type: "button",
              "data-quality-measure-now": "true",
              disabled: props.measuring,
              onClick: props.onMeasureNow,
              style: {
                fontFamily: "inherit",
                fontSize: "11.5px",
                fontWeight: 600,
                padding: "5px 11px",
                borderRadius: "8px",
                border: "1px solid var(--affordance-accent-prominent, var(--border-primary))",
                backgroundColor: "var(--affordance-accent-prominent, var(--affordance-selected))",
                color: "var(--text-on-accent, var(--text-primary))",
                cursor: props.measuring ? "not-allowed" : "pointer",
                opacity: props.measuring ? 0.65 : 1,
                whiteSpace: "nowrap",
              },
            },
            props.measuring ? (props.measureProgress || "Medindo...") : "Medir agora"
          ),
          h(
            "button",
            {
              type: "button",
              disabled: props.loading || props.measuring,
              onClick: props.onRefresh,
              style: {
                fontFamily: "inherit",
                fontSize: "11px",
                fontWeight: 500,
                padding: "5px 10px",
                borderRadius: "8px",
                border: "1px solid var(--border-primary)",
                backgroundColor: "var(--affordance-subtle)",
                color: "var(--text-primary)",
                cursor: props.loading || props.measuring ? "not-allowed" : "pointer",
              },
            },
            props.loading ? "Atualizando..." : "Atualizar"
          )
        )
      ),
      aggStatus.error &&
        h(
          "div",
          {
            "data-quality-error-banner": "true",
            style: {
              fontSize: "11.5px",
              color: aggStatus.status === "stale" ? SEMANTIC_COLORS.warn : SEMANTIC_COLORS.error,
              backgroundColor: "var(--surface-inset)",
              border: `1px solid ${aggStatus.status === "stale" ? SEMANTIC_COLORS.warn : SEMANTIC_COLORS.error}`,
              borderRadius: "8px",
              padding: "7px 10px",
            },
          },
          aggStatus.status === "stale"
            ? `Exibindo último snapshot em cache (${formatRelativeAge(aggStatus.fetched_at)}) — falha ao atualizar: ${aggStatus.error}`
            : `Não foi possível carregar channel-monitor-v2: ${aggStatus.error}`
        )
    );
  }

  function QualityKpiStrip(props: {
    snapshot: ChannelMonitorState<ChannelMonitorV2Snapshot> | null;
    qualityBench?: Record<string, QualityProbeResult>;
  }) {
    const snap = props.snapshot?.data;
    const m = snap?.metrics;
    const hlt = snap?.health;
    const hasRates =
      Boolean(m) &&
      typeof m?.success_rate === "number" &&
      (m.success_rate > 0 || (typeof m.error_rate === "number" && m.error_rate > 0) || m.request_count > 0);

    const benchList = Object.values(props.qualityBench || {}).filter(Boolean);
    const useLocalBenchFallback = !hasRates && benchList.length > 0;
    const benchApproved = benchList.filter((b) => b.online && b.toolCallOk).length;
    const benchAvailPct = benchList.length > 0 ? (benchApproved / benchList.length) * 100 : null;
    const benchLatencies = benchList
      .map((b) => b.latencyMs)
      .filter((v): v is number => typeof v === "number" && Number.isFinite(v) && v > 0)
      .sort((a, b) => a - b);
    const benchP50 = benchLatencies.length > 0 ? benchLatencies[Math.floor(benchLatencies.length * 0.5)] : null;
    const benchP95 =
      benchLatencies.length > 0
        ? benchLatencies[Math.min(benchLatencies.length - 1, Math.floor(benchLatencies.length * 0.95))]
        : null;
    const benchAvgScore =
      benchList.length > 0
        ? Math.round(benchList.reduce((acc, b) => acc + (Number(b.qualityScore) || 0), 0) / benchList.length)
        : null;
    const benchTone: SemanticTone =
      benchAvailPct === null ? "neutral" : benchAvailPct >= 80 ? "ok" : benchAvailPct >= 50 ? "warn" : "error";

    const tiles: Array<{ label: string; value: string; sub: string; tone?: SemanticTone }> = [
      {
        label: "Disponibilidade",
        value: hasRates
          ? formatAvailabilityPct(m?.success_rate)
          : useLocalBenchFallback && benchAvailPct !== null
            ? `${benchAvailPct.toFixed(1)}%`
            : "—",
        sub: hasRates
          ? `Erro: ${formatErrorRatePct(m?.error_rate)}`
          : useLocalBenchFallback
            ? `${benchApproved}/${benchList.length} aprovados (benchmark local)`
            : "Sem amostras no período",
        tone: hasRates ? healthToTone(hlt?.error_rate) : benchTone,
      },
      {
        label: "TTFT p50 / p95",
        value: m ? `${formatLatencyMs(m.ttft?.p50_ms)} / ${formatLatencyMs(m.ttft?.p95_ms)}` : "—",
        sub:
          m?.ttft?.avg_ms !== null && m?.ttft?.avg_ms !== undefined
            ? `Média: ${formatLatencyMs(m.ttft.avg_ms)}`
            : useLocalBenchFallback
              ? "Indisponível via token MCP"
              : "Primeiro token",
        tone: healthToTone(hlt?.ttft),
      },
      {
        label: "Duração p50 / p95",
        value: m
          ? `${formatLatencyMs(m.duration?.p50_ms)} / ${formatLatencyMs(m.duration?.p95_ms)}`
          : useLocalBenchFallback && benchP50 !== null
            ? `${formatLatencyMs(benchP50)} / ${formatLatencyMs(benchP95)}`
            : "—",
        sub:
          m?.duration?.avg_ms !== null && m?.duration?.avg_ms !== undefined
            ? `Média: ${formatLatencyMs(m.duration.avg_ms)}`
            : useLocalBenchFallback
              ? "Latência do benchmark local"
              : "Resposta completa",
      },
      {
        label: "Saúde geral",
        value:
          typeof hlt?.score === "number"
            ? `${Math.round(hlt.score)}/100`
            : useLocalBenchFallback && benchAvgScore !== null
              ? `${benchAvgScore}/100`
              : healthLabelPt(hlt?.overall),
        sub:
          snap?.coverage && typeof snap.coverage.aggregation_lag_seconds === "number"
            ? `Atraso de agregação: ${snap.coverage.aggregation_lag_seconds}s`
            : useLocalBenchFallback
              ? "Score médio (benchmark local)"
              : "Monitor de canais",
        tone: hasRates ? healthToTone(hlt?.overall) : benchTone,
      },
    ];

    return h(
      "div",
      {
        "data-quality-kpi-strip": "true",
        style: {
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
          gap: "12px",
        },
      },
      tiles.map((t) =>
        h(
          "div",
          {
            key: t.label,
            className: "ui-card",
            style: {
              ...BASE_CARD_STYLE,
              borderLeft: t.tone && t.tone !== "neutral" ? `3px solid ${toneColor(t.tone)}` : "1px solid var(--border-primary)",
              display: "flex",
              flexDirection: "column",
              gap: "4px",
            },
          },
          h(
            "span",
            {
              style: {
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
                fontSize: "11.5px",
                fontWeight: 500,
                color: "var(--text-secondary)",
              },
            },
            t.tone && t.tone !== "neutral"
              ? h("span", {
                  style: {
                    width: "6px",
                    height: "6px",
                    borderRadius: "50%",
                    backgroundColor: toneColor(t.tone),
                    flexShrink: 0,
                  },
                })
              : null,
            t.label
          ),
          h(
            "div",
            {
              style: {
                fontSize: "17px",
                fontWeight: 700,
                color: "var(--text-primary)",
                ...TABULAR_STYLE,
              },
            },
            t.value
          ),
          h(
            "span",
            {
              style: {
                fontSize: "11px",
                color: "var(--text-secondary)",
                ...TABULAR_STYLE,
              },
            },
            t.sub
          )
        )
      )
    );
  }

  function QualityModelsTable(props: {
    rows: MergedQualityModelRow[];
    modelsState: ChannelMonitorState<any> | null;
    measuring: boolean;
    measureProgress: string | null;
    onMeasureNow: () => void;
  }) {
    return h(
      "div",
      {
        "data-quality-models-table": "true",
        className: "ui-card",
        style: {
          ...BASE_CARD_STYLE,
          display: "flex",
          flexDirection: "column",
          gap: "10px",
        },
      },
      h(
        "div",
        {
          style: {
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: "8px",
          },
        },
        h(
          "span",
          { style: { fontSize: "13px", fontWeight: 600, color: "var(--text-primary)" } },
          `Modelos (${props.rows.length})`
        ),
        h(
          "span",
          { style: { fontSize: "11px", color: "var(--text-secondary)" } },
          "Disponibilidade e latência do gateway com benchmark local de tool-calling"
        )
      ),
      props.rows.length === 0
        ? h(
            "div",
            {
              "data-quality-empty-state": "true",
              style: {
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                gap: "10px",
                padding: "24px 16px",
                borderRadius: "12px",
                backgroundColor: "var(--surface-inset)",
                border: "1px dashed var(--border-primary)",
                textAlign: "center",
              },
            },
            h(
              "span",
              { style: { fontSize: "13px", fontWeight: 500, color: "var(--text-primary)" } },
              "Nenhuma medição ainda. Medir agora leva ~1 min."
            ),
            h(
              "button",
              {
                type: "button",
                "data-quality-empty-measure": "true",
                disabled: props.measuring,
                onClick: props.onMeasureNow,
                style: {
                  fontFamily: "inherit",
                  fontSize: "12px",
                  fontWeight: 600,
                  padding: "6px 14px",
                  borderRadius: "8px",
                  border: "1px solid var(--affordance-accent-prominent, var(--border-primary))",
                  backgroundColor: "var(--affordance-accent-prominent, var(--affordance-selected))",
                  color: "var(--text-on-accent, var(--text-primary))",
                  cursor: props.measuring ? "not-allowed" : "pointer",
                },
              },
              props.measuring ? (props.measureProgress || "Medindo...") : "Medir agora"
            )
          )
        : h(
            "div",
            { style: { overflowX: "auto" } },
            h(
              "table",
              {
                style: {
                  width: "100%",
                  borderCollapse: "collapse",
                  fontSize: "12px",
                  ...TABULAR_STYLE,
                },
              },
              h(
                "thead",
                null,
                h(
                  "tr",
                  {
                    style: {
                      textAlign: "left",
                      color: "var(--text-secondary)",
                      borderBottom: "1px solid var(--border-primary)",
                    },
                  },
                  [
                    "Modelo",
                    "Canal",
                    "Score",
                    "Disponibilidade",
                    "TTFT p50 / p95",
                    "Duração p50 / p95",
                    "Erros",
                    "Tool-calling",
                  ].map((col) =>
                    h(
                      "th",
                      {
                        key: col,
                        style: {
                          padding: "7px 8px",
                          fontWeight: 600,
                          fontSize: "11px",
                          whiteSpace: "nowrap",
                        },
                      },
                      col
                    )
                  )
                )
              ),
              h(
                "tbody",
                null,
                props.rows.map((row) => {
                  const tone = healthToTone(row.healthBand);
                  const bench = row.bench;
                  const benchTone: SemanticTone = !bench
                    ? "neutral"
                    : bench.toolCallOk && bench.online
                    ? "ok"
                    : bench.online || bench.errorKind === "auth_error"
                    ? "warn"
                    : "error";
                  const benchLabel = !bench
                    ? "Sem bench"
                    : bench.errorKind === "auth_error"
                    ? "Sem chave local"
                    : bench.toolCallOk
                    ? `OK (${bench.qualityScore}/100)`
                    : `Falha (${bench.qualityScore}/100)`;
                  const barScore = typeof bench?.qualityScore === "number"
                    ? Math.max(0, Math.min(100, Math.round(bench.qualityScore)))
                    : typeof row.healthScore === "number"
                    ? Math.max(0, Math.min(100, Math.round(row.healthScore)))
                    : typeof row.availabilityPct === "number"
                    ? Math.max(0, Math.min(100, Math.round(row.availabilityPct)))
                    : null;
                  const barTone: SemanticTone = barScore === null
                    ? "neutral"
                    : barScore >= 80
                    ? "ok"
                    : barScore >= 50
                    ? "warn"
                    : "error";

                  return h(
                    "tr",
                    {
                      key: row.key,
                      style: {
                        borderBottom: "1px solid var(--border-primary)",
                      },
                    },
                    h(
                      "td",
                      {
                        style: {
                          padding: "8px",
                          fontWeight: 500,
                          color: "var(--text-primary)",
                          whiteSpace: "nowrap",
                        },
                      },
                      row.model
                    ),
                    h(
                      "td",
                      {
                        style: {
                          padding: "8px",
                          color: "var(--text-secondary)",
                          whiteSpace: "nowrap",
                        },
                      },
                      row.platform || "—"
                    ),
                    h(
                      "td",
                      { style: { padding: "8px", whiteSpace: "nowrap", minWidth: "116px" } },
                      h(
                        "div",
                        { style: { display: "flex", alignItems: "center", gap: "8px" } },
                        h(
                          "div",
                          {
                            "data-quality-score-bar": "true",
                            style: {
                              width: "64px",
                              height: "5px",
                              borderRadius: "999px",
                              backgroundColor: "var(--surface-inset)",
                              overflow: "hidden",
                              flexShrink: 0,
                            },
                          },
                          barScore !== null &&
                            h("div", {
                              style: {
                                width: `${Math.max(4, barScore)}%`,
                                height: "100%",
                                borderRadius: "999px",
                                backgroundColor: toneColor(barTone),
                              },
                            })
                        ),
                        h(
                          "span",
                          { style: { fontSize: "11.5px", fontWeight: 600, color: "var(--text-primary)" } },
                          barScore !== null ? `${barScore}` : "—"
                        )
                      )
                    ),
                    h(
                      "td",
                      { style: { padding: "8px", whiteSpace: "nowrap" } },
                      h(
                        "div",
                        { style: { display: "inline-flex", alignItems: "center", gap: "6px" } },
                        h(
                          "span",
                          { style: { fontWeight: 600, color: "var(--text-primary)" } },
                          row.availabilityPct !== null ? `${row.availabilityPct.toFixed(1)}%` : "—"
                        ),
                        row.hasGatewayData &&
                          h(SemanticBadge, {
                            tone,
                            label:
                              row.healthScore !== null
                                ? `${Math.round(row.healthScore)}`
                                : healthLabelPt(row.healthBand),
                          })
                      )
                    ),
                    h(
                      "td",
                      { style: { padding: "8px", color: "var(--text-primary)", whiteSpace: "nowrap" } },
                      `${formatLatencyMs(row.ttftP50Ms)} / ${formatLatencyMs(row.ttftP95Ms)}`
                    ),
                    h(
                      "td",
                      { style: { padding: "8px", color: "var(--text-secondary)", whiteSpace: "nowrap" } },
                      row.durationP50Ms !== null || row.durationP95Ms !== null
                        ? `${formatLatencyMs(row.durationP50Ms)} / ${formatLatencyMs(row.durationP95Ms)}`
                        : typeof bench?.latencyMs === "number" && bench.latencyMs > 0
                          ? `${formatLatencyMs(bench.latencyMs)} (bench)`
                          : "—"
                    ),
                    h(
                      "td",
                      {
                        style: {
                          padding: "8px",
                          color:
                            row.errorRatePct !== null && row.errorRatePct >= 5
                              ? SEMANTIC_COLORS.error
                              : row.errorRatePct !== null && row.errorRatePct > 0
                              ? SEMANTIC_COLORS.warn
                              : "var(--text-secondary)",
                          whiteSpace: "nowrap",
                        },
                      },
                      row.errorRatePct !== null ? `${row.errorRatePct.toFixed(2)}%` : "—"
                    ),
                    h(
                      "td",
                      { style: { padding: "8px", whiteSpace: "nowrap" } },
                      h(SemanticBadge, {
                        tone: benchTone,
                        label: benchLabel,
                        title: bench
                          ? `${bench.errorMsg || "Tool-calling verificado"} (${formatRelativeAge(bench.testedAt)})`
                          : "Execute o benchmark local na aba Ranking ou Autopiloto",
                      })
                    )
                  );
                })
              )
            )
          )
    );
  }

  function QualityMatrixGrid(props: {
    matrixState: ChannelMonitorState<ChannelMonitorV2Matrix> | null;
    groupBy: ChannelMonitorV2GroupBy;
    onChangeGroupBy: (next: ChannelMonitorV2GroupBy) => void;
  }) {
    const grid = buildChannelModelMatrixGrid(props.matrixState?.data);

    return h(
      "div",
      {
        "data-quality-matrix": "true",
        className: "ui-card",
        style: {
          ...BASE_CARD_STYLE,
          display: "flex",
          flexDirection: "column",
          gap: "10px",
        },
      },
      h(
        "div",
        {
          style: {
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: "8px",
          },
        },
        h(
          "span",
          { style: { fontSize: "13px", fontWeight: 600, color: "var(--text-primary)" } },
          "Matriz Canal × Modelo"
        ),
        h(
          "div",
          { style: { display: "inline-flex", gap: "4px" } },
          ([
            { id: "platform_model", label: "Plataforma × Modelo" },
            { id: "platform_group_model", label: "Canal/Grupo × Modelo" },
          ] as Array<{ id: ChannelMonitorV2GroupBy; label: string }>).map((opt) => {
            const active = props.groupBy === opt.id;
            return h(
              "button",
              {
                key: opt.id,
                type: "button",
                onClick: () => props.onChangeGroupBy(opt.id),
                style: {
                  fontFamily: "inherit",
                  fontSize: "11px",
                  fontWeight: active ? 600 : 500,
                  padding: "4px 8px",
                  borderRadius: "6px",
                  border: "1px solid var(--border-primary)",
                  backgroundColor: active ? "var(--affordance-selected)" : "transparent",
                  color: active ? "var(--text-primary)" : "var(--text-secondary)",
                  cursor: "pointer",
                },
              },
              opt.label
            );
          })
        )
      ),
      grid.channels.length === 0 || grid.models.length === 0
        ? h(
            "div",
            { style: { fontSize: "12px", color: "var(--text-secondary)", padding: "10px 0" } },
            "Sem combinações canal × modelo registradas neste período."
          )
        : h(
            "div",
            { style: { overflowX: "auto" } },
            h(
              "table",
              {
                style: {
                  width: "100%",
                  borderCollapse: "separate",
                  borderSpacing: "4px",
                  fontSize: "11.5px",
                  ...TABULAR_STYLE,
                },
              },
              h(
                "thead",
                null,
                h(
                  "tr",
                  null,
                  h(
                    "th",
                    {
                      style: {
                        textAlign: "left",
                        padding: "6px 8px",
                        color: "var(--text-secondary)",
                        fontWeight: 600,
                      },
                    },
                    "Canal"
                  ),
                  grid.models.map((mod) =>
                    h(
                      "th",
                      {
                        key: mod,
                        style: {
                          textAlign: "center",
                          padding: "6px 8px",
                          color: "var(--text-secondary)",
                          fontWeight: 600,
                          whiteSpace: "nowrap",
                        },
                      },
                      mod
                    )
                  )
                )
              ),
              h(
                "tbody",
                null,
                grid.channels.map((ch) =>
                  h(
                    "tr",
                    { key: ch },
                    h(
                      "td",
                      {
                        style: {
                          padding: "6px 8px",
                          fontWeight: 600,
                          color: "var(--text-primary)",
                          whiteSpace: "nowrap",
                        },
                      },
                      ch
                    ),
                    grid.models.map((mod) => {
                      const cell = grid.cells[ch]?.[mod];
                      if (!cell) {
                        return h(
                          "td",
                          {
                            key: `${ch}::${mod}`,
                            style: {
                              textAlign: "center",
                              padding: "6px 8px",
                              borderRadius: "8px",
                              backgroundColor: "var(--surface-inset)",
                              color: "var(--text-secondary)",
                            },
                          },
                          "—"
                        );
                      }
                      const tone = healthToTone(cell.health?.overall);
                      const borderCol = tone === "neutral" ? "var(--border-primary)" : toneColor(tone);
                      return h(
                        "td",
                        {
                          key: `${ch}::${mod}`,
                          title: `${ch} / ${mod} — Saúde: ${healthLabelPt(cell.health?.overall)}`,
                          style: {
                            textAlign: "center",
                            padding: "6px 8px",
                            borderRadius: "8px",
                            backgroundColor: "var(--surface-inset)",
                            border: `1px solid ${borderCol}`,
                            whiteSpace: "nowrap",
                          },
                        },
                        h(
                          "div",
                          { style: { fontWeight: 600, color: "var(--text-primary)" } },
                          formatAvailabilityPct(cell.metrics?.success_rate)
                        ),
                        h(
                          "div",
                          { style: { fontSize: "10.5px", color: "var(--text-secondary)" } },
                          `p50 ${formatLatencyMs(cell.metrics?.ttft?.p50_ms ?? cell.metrics?.duration?.p50_ms)}`
                        )
                      );
                    })
                  )
                )
              )
            )
          )
    );
  }

  function QualityErrorsList(props: {
    errorsState: ChannelMonitorState<{ items: ChannelMonitorV2ErrorRow[] }> | null;
  }) {
    const items = props.errorsState?.data?.items || [];

    return h(
      "div",
      {
        "data-quality-errors": "true",
        className: "ui-card",
        style: {
          ...BASE_CARD_STYLE,
          display: "flex",
          flexDirection: "column",
          gap: "8px",
        },
      },
      h(
        "div",
        {
          style: {
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: "6px",
          },
        },
        h(
          "span",
          { style: { fontSize: "13px", fontWeight: 600, color: "var(--text-primary)" } },
          `Erros recentes (${items.length})`
        ),
        h(
          "span",
          { style: { fontSize: "11px", color: "var(--text-secondary)" } },
          "Taxonomia do monitor de canais"
        )
      ),
      items.length === 0
        ? h(
            "div",
            { style: { fontSize: "12px", color: "var(--text-secondary)", padding: "8px 0" } },
            "Nenhum erro registrado no período."
          )
        : h(
            "div",
            { style: { display: "flex", flexDirection: "column", gap: "6px" } },
            items.map((errRow) =>
              h(
                "div",
                {
                  key: errRow.category,
                  style: {
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    flexWrap: "wrap",
                    gap: "8px",
                    padding: "7px 10px",
                    borderRadius: "8px",
                    backgroundColor: "var(--surface-inset)",
                    border: "1px solid var(--border-primary)",
                    opacity: errRow.ignored ? 0.65 : 1,
                    ...TABULAR_STYLE,
                  },
                },
                h(
                  "div",
                  { style: { display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" } },
                  h(
                    "span",
                    { style: { fontSize: "12px", fontWeight: 600, color: "var(--text-primary)" } },
                    errRow.category
                  ),
                  errRow.ignored &&
                    h(SemanticBadge, { tone: "neutral", label: "Ignorado no score" }),
                  errRow.details &&
                    errRow.details.length > 0 &&
                    h(
                      "span",
                      { style: { fontSize: "11px", color: "var(--text-secondary)" } },
                      errRow.details
                        .slice(0, 2)
                        .map((d) =>
                          [d.platform, d.model, d.status_code ? `HTTP ${d.status_code}` : null]
                            .filter(Boolean)
                            .join(" — ")
                        )
                        .filter(Boolean)
                        .join(", ")
                    )
                ),
                h(
                  "div",
                  { style: { display: "flex", alignItems: "center", gap: "8px" } },
                  errRow.count > 0 &&
                    h(
                      "span",
                      { style: { fontSize: "11px", color: "var(--text-secondary)" } },
                      `${errRow.count}×`
                    ),
                  h(
                    "span",
                    {
                      style: {
                        fontSize: "12px",
                        fontWeight: 600,
                        color: errRow.ignored ? "var(--text-secondary)" : SEMANTIC_COLORS.error,
                      },
                    },
                    formatErrorRatePct(errRow.rate)
                  )
                )
              )
            )
          )
    );
  }

  return function QualityTab(props: QualityTabProps) {
    const [range, setRange] = React.useState<ChannelMonitorV2Range>("24h");
    const [platform, setPlatform] = React.useState<string>("all");
    const [groupBy, setGroupBy] = React.useState<ChannelMonitorV2GroupBy>("platform_model");
    const [loading, setLoading] = React.useState<boolean>(false);
    const [measuring, setMeasuring] = React.useState<boolean>(false);
    const [measureProgress, setMeasureProgress] = React.useState<string | null>(null);
    const [bundle, setBundle] = React.useState<ChannelMonitorBundle | null>(
      () => props.initialBundle ?? null
    );

    const refresh = React.useCallback(async () => {
      if (props.initialBundle && !props.token && !props.loadToken) return;
      setLoading(true);
      try {
        let tok = String(props.token || "").trim();
        if (!tok && typeof props.loadToken === "function") {
          tok = String((await props.loadToken()) || "").trim();
        }
        const filter = {
          range,
          ...(platform !== "all" ? { platforms: [platform] } : {}),
        };
        const res = await fetchChannelMonitorBundle(ctx, tok, filter, groupBy);
        setBundle(res);
      } finally {
        setLoading(false);
      }
    }, [range, platform, groupBy, props.token]);

    const handleMeasureNow = React.useCallback(async () => {
      if (measuring) return;
      setMeasuring(true);
      setMeasureProgress("Medindo...");
      try {
        if (typeof props.onMeasureNow === "function") {
          await props.onMeasureNow((msg: string) => setMeasureProgress(msg));
        } else {
          props.onNotify?.({
            type: "info",
            text: "Medição local indisponível neste contexto.",
          });
        }
        await refresh();
      } catch (err: any) {
        props.onNotify?.({
          type: "error",
          text: `Erro ao medir modelos: ${err?.message || "falha inesperada"}`,
        });
      } finally {
        setMeasuring(false);
        setMeasureProgress(null);
      }
    }, [measuring, props.onMeasureNow, props.onNotify, refresh]);

    React.useEffect(() => {
      if (props.initialBundle) return;
      void refresh();
    }, [refresh, props.initialBundle]);

    const platforms = React.useMemo(() => {
      const fromDims = bundle?.dimensions?.data?.platforms || [];
      if (fromDims.length > 0) {
        return fromDims.map((p) => ({ value: p.value, label: p.label || p.value }));
      }
      const fromModels = Array.from(
        new Set((bundle?.models?.data?.items || []).map((m) => m.platform).filter(Boolean))
      );
      return fromModels.map((p) => ({ value: p, label: p }));
    }, [bundle]);

    const mergedRows = React.useMemo(
      () => mergeModelsWithQualityBench(bundle?.models?.data?.items, props.qualityBench),
      [bundle, props.qualityBench]
    );

    const aggStatus = React.useMemo(
      () => resolveAggregateStatus(bundle, props.qualityBench),
      [bundle, props.qualityBench]
    );

    const summaryStats = React.useMemo(() => {
      let approved = 0;
      let rejected = 0;
      let latestMs = 0;
      let latestIso: string | null = aggStatus.fetched_at || null;
      if (latestIso) {
        const t = Date.parse(latestIso);
        if (Number.isFinite(t)) latestMs = t;
      }
      for (const row of mergedRows) {
        const b = row.bench;
        if (b?.testedAt) {
          const t = Date.parse(b.testedAt);
          if (Number.isFinite(t) && t > latestMs) {
            latestMs = t;
            latestIso = b.testedAt;
          }
        }
        if (b) {
          if (b.online && b.toolCallOk) approved += 1;
          else rejected += 1;
        } else {
          const tone = healthToTone(row.healthBand);
          if (tone === "ok") approved += 1;
          else if (tone === "error") rejected += 1;
        }
      }
      return {
        measuredCount: mergedRows.length,
        approvedCount: approved,
        rejectedCount: rejected,
        lastMeasuredIso: latestIso,
      };
    }, [mergedRows, aggStatus.fetched_at]);

    return h(
      "div",
      {
        "data-quality-tab": "true",
        style: {
          display: "flex",
          flexDirection: "column",
          gap: "12px",
          fontFamily: "inherit",
        },
      },
      h(QualityStatusBar, {
        range,
        onChangeRange: setRange,
        platform,
        platforms,
        onChangePlatform: setPlatform,
        loading,
        measuring,
        measureProgress,
        onMeasureNow: () => void handleMeasureNow(),
        onRefresh: () => void refresh(),
        aggStatus,
        measuredCount: summaryStats.measuredCount,
        approvedCount: summaryStats.approvedCount,
        rejectedCount: summaryStats.rejectedCount,
        lastMeasuredIso: summaryStats.lastMeasuredIso,
      }),
      h(QualityKpiStrip, { snapshot: bundle?.snapshot ?? null, qualityBench: props.qualityBench }),
      h(QualityModelsTable, {
        rows: mergedRows,
        modelsState: bundle?.models ?? null,
        measuring,
        measureProgress,
        onMeasureNow: () => void handleMeasureNow(),
      }),
      h(QualityMatrixGrid, {
        matrixState: bundle?.matrix ?? null,
        groupBy,
        onChangeGroupBy: setGroupBy,
      }),
      h(QualityErrorsList, { errorsState: bundle?.errors ?? null })
    );
  };
}
