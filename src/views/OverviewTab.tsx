// ─────────────────────────────────────────────────────────────────────────────
// T161 — Tela "Visão geral" (NexusMind v3)
// Responde em 5 segundos: quanto tenho, quanto estou gastando, por quanto tempo
// dura e para onde vai — com dados reais, estados honestos e zero hardcode.
// ─────────────────────────────────────────────────────────────────────────────

import type { Context } from "@buzz/author";
import { resolveHostUI, type HostUIRegistry } from "../ui/host-ui";
import { formatRelativeAge, toEpochMs } from "../ui/DataAge";
import { UNATTRIBUTED_AGENT } from "../services/usage-by-agent";
import {
  formatBlockErrorMessage,
  formatCompactTokensPtBr,
  formatCurrencyPtBr,
  formatIntegerPtBr,
  formatLatencyPtBr,
  formatPercentPtBr,
  loadOverviewData,
  type OverviewBlockState,
  type OverviewChartMetric,
  type OverviewChartRange,
  type OverviewGroupHealthRow,
  type OverviewMoneyItem,
  type OverviewSnapshot,
  type OverviewTrendPoint,
} from "../services/overview-data";

export interface OverviewTabProps {
  token?: string;
  loadToken?: () => Promise<string | null>;
  initialSnapshot?: OverviewSnapshot | null;
  initialLoading?: boolean;
  nowMs?: number;
  onRefresh?: () => void;
}

// Cores hex fixas permitidas APENAS para estados semânticos ok / warn / err
export const OVERVIEW_SEMANTIC_COLORS = Object.freeze({
  dark: { ok: "#4cc38a", warn: "#e0a43a", err: "#e5484d" },
  light: { ok: "#1f9d63", warn: "#b7791f", err: "#d13438" },
});

export const OVERVIEW_TAB_CSS = `
[data-overview-tab="true"] {
  --ov-ok: var(--green-11, ${OVERVIEW_SEMANTIC_COLORS.dark.ok});
  --ov-warn: var(--amber-11, ${OVERVIEW_SEMANTIC_COLORS.dark.warn});
  --ov-err: var(--red-11, ${OVERVIEW_SEMANTIC_COLORS.dark.err});
  --ov-bg-panel: var(--bg-panel, var(--surface-panel, Canvas));
  --ov-surface-inset: var(--surface-inset, var(--bg-app, Canvas));
  --ov-border: var(--border-primary, var(--border-standard, currentColor));
  --ov-border-strong: var(--border-prominent, var(--border-control, currentColor));
  --ov-fg: var(--text-primary, CanvasText);
  --ov-fg-sec: var(--text-secondary, CanvasText);
  --ov-fg-ter: var(--text-tertiary, GrayText);
  --ov-accent: var(--affordance-accent-prominent, var(--accent-9, AccentColor));
  --ov-accent-soft: var(--accent-3, color-mix(in srgb, var(--ov-accent) 14%, transparent));
  --ov-accent-border: var(--accent-7, color-mix(in srgb, var(--ov-accent) 42%, transparent));
  --ov-on-accent: var(--text-on-accent, Canvas);
  --ov-subtle: var(--affordance-subtle, color-mix(in srgb, currentColor 6%, transparent));
  --ov-selected: var(--affordance-selected, color-mix(in srgb, currentColor 12%, transparent));

  display: flex;
  flex-direction: column;
  gap: 14px;
  font-family: inherit;
  color: var(--ov-fg);
  min-width: 0;
}

@media (prefers-color-scheme: light) {
  [data-overview-tab="true"]:not([data-theme="dark"]) {
    --ov-ok: var(--green-11, ${OVERVIEW_SEMANTIC_COLORS.light.ok});
    --ov-warn: var(--amber-11, ${OVERVIEW_SEMANTIC_COLORS.light.warn});
    --ov-err: var(--red-11, ${OVERVIEW_SEMANTIC_COLORS.light.err});
  }
}

[data-theme="light"] [data-overview-tab="true"],
[data-overview-tab="true"][data-theme="light"] {
  --ov-ok: var(--green-11, ${OVERVIEW_SEMANTIC_COLORS.light.ok});
  --ov-warn: var(--amber-11, ${OVERVIEW_SEMANTIC_COLORS.light.warn});
  --ov-err: var(--red-11, ${OVERVIEW_SEMANTIC_COLORS.light.err});
}

[data-overview-tab="true"] * {
  box-sizing: border-box;
}

[data-overview-tab="true"] button {
  font-family: inherit;
}

.ov-num {
  font-variant-numeric: tabular-nums;
}

.ov-card {
  background: var(--ov-bg-panel);
  border: 1px solid var(--ov-border);
  border-radius: 16px;
  padding: 18px 20px;
  display: flex;
  flex-direction: column;
  gap: 14px;
  min-width: 0;
}

.ov-section-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
}

.ov-section-title {
  margin: 0;
  font-size: 14px;
  font-weight: 600;
  color: var(--ov-fg);
  letter-spacing: -0.01em;
}

.ov-meta-line {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 11.5px;
  color: var(--ov-fg-ter);
  font-variant-numeric: tabular-nums;
}

.ov-dot {
  width: 7px;
  height: 7px;
  border-radius: 999px;
  flex-shrink: 0;
  display: inline-block;
}

.ov-dot[data-tone="ok"] { background: var(--ov-ok); }
.ov-dot[data-tone="warn"] { background: var(--ov-warn); }
.ov-dot[data-tone="err"] { background: var(--ov-err); }
.ov-dot[data-tone="neutral"] { background: var(--ov-fg-ter); }

/* ── Hero de autonomia ────────────────────────────────────────────────────── */
.ov-hero-top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 14px;
  flex-wrap: wrap;
}

.ov-hero-balance-wrap {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}

.ov-hero-kicker {
  font-size: 12.5px;
  color: var(--ov-fg-sec);
  font-weight: 500;
}

.ov-hero-balance {
  font-size: 32px;
  font-weight: 700;
  letter-spacing: -0.03em;
  line-height: 1.1;
  color: var(--ov-fg);
  font-variant-numeric: tabular-nums;
}

.ov-hero-sentence {
  margin: 4px 0 0;
  font-size: 13.5px;
  line-height: 1.45;
  color: var(--ov-fg-sec);
}

.ov-controls-row {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.ov-seg {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  padding: 2px;
  border-radius: 10px;
  background: var(--ov-surface-inset);
  border: 1px solid var(--ov-border);
}

.ov-seg-btn {
  border: none;
  background: transparent;
  color: var(--ov-fg-ter);
  font-size: 12px;
  font-weight: 500;
  padding: 4px 10px;
  border-radius: 7px;
  cursor: pointer;
  white-space: nowrap;
  transition: background 0.12s ease, color 0.12s ease;
}

.ov-seg-btn:hover {
  color: var(--ov-fg);
}

.ov-seg-btn[data-active="true"] {
  background: var(--ov-selected);
  color: var(--ov-fg);
  font-weight: 600;
}

.ov-refresh-btn {
  border: 1px solid var(--ov-border);
  background: var(--ov-subtle);
  color: var(--ov-fg-sec);
  font-size: 12px;
  font-weight: 500;
  padding: 5px 10px;
  border-radius: 9px;
  cursor: pointer;
}

.ov-refresh-btn:hover:not(:disabled) {
  border-color: var(--ov-border-strong);
  color: var(--ov-fg);
}

.ov-refresh-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

/* ── Gráfico SVG de área ──────────────────────────────────────────────────── */
.ov-chart-wrap {
  position: relative;
  width: 100%;
  min-width: 0;
}

.ov-chart-svg {
  width: 100%;
  height: auto;
  display: block;
  overflow: visible;
}

.ov-chart-axis {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 11px;
  color: var(--ov-fg-ter);
  margin-top: 4px;
  font-variant-numeric: tabular-nums;
}

.ov-chart-tooltip {
  position: absolute;
  top: 6px;
  right: 8px;
  background: var(--ov-surface-inset);
  border: 1px solid var(--ov-border-strong);
  border-radius: 10px;
  padding: 7px 10px;
  font-size: 11.5px;
  color: var(--ov-fg);
  pointer-events: none;
  display: flex;
  flex-direction: column;
  gap: 2px;
  z-index: 2;
  font-variant-numeric: tabular-nums;
}

.ov-hero-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
  padding-top: 8px;
  border-top: 1px solid var(--ov-border);
}

/* ── Faixa "Hoje" (1 faixa horizontal com divisórias, não 4 cards) ────────── */
.ov-today-wrap {
  background: var(--ov-bg-panel);
  border: 1px solid var(--ov-border);
  border-radius: 16px;
  overflow: hidden;
  min-width: 0;
}

.ov-today-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 18px 10px;
  border-bottom: 1px solid var(--ov-border);
  gap: 8px;
  flex-wrap: wrap;
}

.ov-today {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
}

.ov-today-cell {
  padding: 14px 18px;
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
  border-right: 1px solid var(--ov-border);
}

.ov-today-cell:last-child {
  border-right: none;
}

.ov-today-label {
  font-size: 12px;
  color: var(--ov-fg-ter);
  font-weight: 500;
}

.ov-today-val {
  font-size: 20px;
  font-weight: 700;
  letter-spacing: -0.02em;
  color: var(--ov-fg);
  line-height: 1.2;
  font-variant-numeric: tabular-nums;
}

.ov-today-delta {
  font-size: 11.5px;
  font-weight: 500;
  font-variant-numeric: tabular-nums;
}

.ov-today-delta[data-tone="ok"] { color: var(--ov-ok); }
.ov-today-delta[data-tone="warn"] { color: var(--ov-warn); }
.ov-today-delta[data-tone="neutral"] { color: var(--ov-fg-ter); }

/* ── Grid 2 colunas (Dinheiro + Saúde) ────────────────────────────────────── */
.ov-grid2 {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
  min-width: 0;
}

/* ── Barras horizontais ("Para onde vai o dinheiro") ──────────────────────── */
.ov-bars {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.ov-bar-row {
  display: flex;
  flex-direction: column;
  gap: 5px;
  min-width: 0;
}

.ov-bar-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 10px;
  font-size: 12.5px;
  min-width: 0;
}

.ov-bar-name {
  color: var(--ov-fg);
  font-weight: 500;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.ov-bar-name[data-unused="true"] {
  color: var(--ov-fg-ter);
}

.ov-bar-right {
  display: inline-flex;
  align-items: baseline;
  gap: 8px;
  flex-shrink: 0;
  font-variant-numeric: tabular-nums;
}

.ov-bar-cost {
  font-weight: 600;
  color: var(--ov-fg);
}

.ov-bar-sub {
  font-size: 11.5px;
  color: var(--ov-fg-ter);
}

.ov-bar-track {
  height: 6px;
  border-radius: 999px;
  background: var(--ov-surface-inset);
  overflow: hidden;
}

.ov-bar-fill {
  height: 100%;
  border-radius: 999px;
  background: var(--ov-accent);
  transition: width 0.2s ease;
}

/* ── Saúde dos grupos ─────────────────────────────────────────────────────── */
.ov-health-list {
  display: flex;
  flex-direction: column;
}

.ov-health-row {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 10px 0;
  border-bottom: 1px solid var(--ov-border);
}

.ov-health-row:first-child { padding-top: 2px; }
.ov-health-row:last-child { border-bottom: none; padding-bottom: 2px; }

.ov-health-main {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
}

.ov-health-name-wrap {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.ov-health-name {
  font-size: 13px;
  font-weight: 500;
  color: var(--ov-fg);
}

.ov-health-metrics {
  display: inline-flex;
  align-items: center;
  gap: 12px;
  font-size: 12px;
  color: var(--ov-fg-sec);
  font-variant-numeric: tabular-nums;
}

.ov-health-cause {
  font-size: 11.5px;
  padding-left: 15px;
  color: var(--ov-warn);
}

.ov-health-cause[data-tone="err"] {
  color: var(--ov-err);
}

/* ── Gasto por agente ─────────────────────────────────────────────────────── */
.ov-root {
  padding-bottom: 36px;
  overflow: visible;
}

.ov-card {
  overflow: visible;
}

.ov-meta-status {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.ov-empty-agents {
  display: flex;
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 16px;
  padding: 14px 16px;
  border-radius: 12px;
  background: var(--ov-surface-inset);
}

.ov-empty-agents p {
  margin: 0;
  font-size: 13.5px;
  line-height: 1.5;
  color: var(--ov-fg-sec);
  max-width: 62ch;
}

.ov-empty-agents p strong {
  color: var(--ov-fg);
  font-weight: 600;
}

.ov-empty-agents-cta {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.ov-btn-disabled {
  border: 1px solid var(--ov-border);
  background: var(--ov-subtle);
  color: var(--ov-fg-ter);
  font-size: 12.5px;
  font-weight: 500;
  padding: 7px 14px;
  border-radius: 9px;
  cursor: not-allowed;
  opacity: 0.65;
}

.ov-hint {
  font-size: 11.5px;
  color: var(--ov-fg-ter);
}

/* ── Erros isolados por bloco e Skeleton ──────────────────────────────────── */
.ov-block-error {
  padding: 11px 13px;
  border-radius: 10px;
  background: var(--ov-surface-inset);
  border: 1px solid var(--ov-err);
  color: var(--ov-err);
  font-size: 12px;
  line-height: 1.45;
}

.ov-stale-note {
  font-size: 11.5px;
  color: var(--ov-warn);
}

@keyframes ov-pulse {
  0% { opacity: 0.45; }
  50% { opacity: 0.85; }
  100% { opacity: 0.45; }
}

.ov-skel {
  display: block;
  background: var(--ov-subtle);
  border-radius: 8px;
  animation: ov-pulse 1.3s ease-in-out infinite;
}

/* ── Responsividade (420px / <= 760px) ────────────────────────────────────── */
@media (max-width: 760px) {
  .ov-grid2 {
    grid-template-columns: 1fr;
  }
  .ov-today {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .ov-today-cell {
    border-right: none;
    border-bottom: 1px solid var(--ov-border);
  }
  .ov-today-cell:nth-child(odd) {
    border-right: 1px solid var(--ov-border);
  }
  .ov-today-cell:nth-last-child(-n+2) {
    border-bottom: none;
  }
  .ov-card {
    padding: 14px 14px;
  }
  .ov-hero-balance {
    font-size: 27px;
  }
}
`;

function renderRelativeAgeNode(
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

function getMetricValue(point: OverviewTrendPoint, metric: OverviewChartMetric): number {
  if (metric === "tokens") return point.tokens;
  if (metric === "requests") return point.requests;
  return point.cost;
}

function formatMetricValue(value: number | null, metric: OverviewChartMetric): string {
  if (metric === "tokens") return formatCompactTokensPtBr(value);
  if (metric === "requests") return formatIntegerPtBr(value);
  return formatCurrencyPtBr(value);
}

function getAverageForMetric(
  snapshot: OverviewSnapshot | null,
  metric: OverviewChartMetric
): number | null {
  const avg = snapshot?.trend.data?.average7d;
  if (!avg) return null;
  if (metric === "tokens") return avg.avgDailyTokens;
  if (metric === "requests") return avg.avgDailyRequests;
  return avg.avgDailyCost;
}

export function createOverviewTabComponent(ctx: Context) {
  const React = ctx.react;
  const h = React.createElement;
  const hostUI = resolveHostUI(ctx);

  function BlockMeta(props: {
    block: OverviewBlockState<any> | null;
    sourceLabel: string;
    nowMs: number;
  }) {
    const status = props.block?.status ?? "empty";
    const tone = status === "live" ? "ok" : status === "stale" ? "warn" : status === "error" ? "err" : "neutral";
    const stateText =
      status === "live"
        ? "Ao vivo"
        : status === "stale"
        ? "Em cache"
        : status === "error"
        ? "Erro"
        : "Sem leitura";

    return h(
      "span",
      { className: "ov-meta-line", "data-block-status": status, title: props.sourceLabel },
      h(
        "span",
        { className: "ov-meta-status" },
        h("span", { className: "ov-dot", "data-tone": tone, "aria-hidden": "true" }),
        h("span", null, stateText)
      ),
      props.block?.fetched_at &&
        h("span", { className: "ov-num" }, renderRelativeAgeNode(React, hostUI, props.block.fetched_at, props.nowMs))
    );
  }

  function SpendAreaChart(props: {
    points: OverviewTrendPoint[];
    metric: OverviewChartMetric;
    range: OverviewChartRange;
    avgValue: number | null;
  }) {
    const [hoveredIdx, setHoveredIdx] = React.useState<number | null>(null);
    const visiblePoints = React.useMemo(() => {
      if (props.points.length <= props.range) return props.points;
      return props.points.slice(-props.range);
    }, [props.points, props.range]);

    if (visiblePoints.length === 0) {
      return h(
        "div",
        {
          style: {
            padding: "20px 12px",
            textAlign: "center",
            fontSize: "12.5px",
            color: "var(--ov-fg-ter)",
            background: "var(--ov-surface-inset)",
            borderRadius: "10px",
          },
        },
        "Sem pontos de uso registrados neste período."
      );
    }

    const width = 680;
    const height = 160;
    const padTop = 16;
    const padBottom = 18;
    const padLeft = 4;
    const padRight = 4;
    const innerW = width - padLeft - padRight;
    const innerH = height - padTop - padBottom;

    const values = visiblePoints.map((p) => getMetricValue(p, props.metric));
    const maxVal = Math.max(
      ...values,
      props.avgValue !== null && Number.isFinite(props.avgValue) ? props.avgValue : 0,
      0.01
    );

    const coords = visiblePoints.map((pt, idx) => {
      const x =
        visiblePoints.length === 1
          ? padLeft + innerW / 2
          : padLeft + (idx / (visiblePoints.length - 1)) * innerW;
      const val = getMetricValue(pt, props.metric);
      const y = padTop + innerH - (val / maxVal) * innerH;
      return { x, y, pt, val };
    });

    const lastPt = coords[coords.length - 1];
    const hasPartialTail = Boolean(lastPt?.pt.isPartialToday && coords.length >= 2);
    const solidCoords = hasPartialTail ? coords.slice(0, -1) : coords;
    const tailFrom = hasPartialTail ? coords[coords.length - 2] : null;
    const tailTo = hasPartialTail ? lastPt : null;

    const solidLinePath = solidCoords
      .map((c, i) => `${i === 0 ? "M" : "L"}${c.x.toFixed(1)},${c.y.toFixed(1)}`)
      .join(" ");

    const areaCoords = solidCoords.length > 0 ? solidCoords : coords;
    const baseY = (padTop + innerH).toFixed(1);
    const areaPath =
      areaCoords.length >= 2
        ? `${areaCoords.map((c, i) => `${i === 0 ? "M" : "L"}${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(" ")} L${areaCoords[areaCoords.length - 1].x.toFixed(1)},${baseY} L${areaCoords[0].x.toFixed(1)},${baseY} Z`
        : "";

    const avgY =
      props.avgValue !== null && Number.isFinite(props.avgValue) && props.avgValue > 0
        ? padTop + innerH - (props.avgValue / maxVal) * innerH
        : null;

    const activeCoord =
      hoveredIdx !== null && coords[hoveredIdx] ? coords[hoveredIdx] : null;

    const firstLabel = visiblePoints[0]?.labelShort || "";
    const midLabel =
      visiblePoints.length >= 3
        ? visiblePoints[Math.floor(visiblePoints.length / 2)]?.labelShort || ""
        : "";
    const lastLabel = lastPt?.pt.isPartialToday
      ? "hoje, parcial"
      : lastPt?.pt.labelShort || "";

    const hitW = visiblePoints.length > 1 ? innerW / (visiblePoints.length - 1) : innerW;

    return h(
      "div",
      {
        className: "ov-chart-wrap",
        "data-overview-chart": "true",
        onMouseLeave: () => setHoveredIdx(null),
      },
      activeCoord &&
        h(
          "div",
          { className: "ov-chart-tooltip", "data-chart-tooltip": "true" },
          h(
            "div",
            { style: { fontWeight: 600 } },
            activeCoord.pt.isPartialToday
              ? `${activeCoord.pt.labelShort} (hoje, parcial)`
              : activeCoord.pt.labelShort
          ),
          h("div", null, formatCurrencyPtBr(activeCoord.pt.cost)),
          h(
            "div",
            { style: { color: "var(--ov-fg-ter)", fontSize: "11px" } },
            `${formatCompactTokensPtBr(activeCoord.pt.tokens)} tokens, ${formatIntegerPtBr(activeCoord.pt.requests)} requisições`
          )
        ),
      h(
        "svg",
        {
          className: "ov-chart-svg",
          viewBox: `0 0 ${width} ${height}`,
          role: "img",
          "aria-label": `Curva de ${props.metric} dos últimos ${props.range} dias`,
        },
        h(
          "defs",
          null,
          h(
            "linearGradient",
            { id: "ov-area-grad", x1: "0", y1: "0", x2: "0", y2: "1" },
            h("stop", { offset: "0%", stopColor: "var(--ov-accent)", stopOpacity: "0.24" }),
            h("stop", { offset: "100%", stopColor: "var(--ov-accent)", stopOpacity: "0.02" })
          )
        ),
        // Linha de base
        h("line", {
          x1: padLeft,
          y1: padTop + innerH,
          x2: width - padRight,
          y2: padTop + innerH,
          stroke: "var(--ov-border)",
          strokeWidth: "1",
        }),
        // Área preenchida (dias completos)
        areaPath &&
          h("path", {
            d: areaPath,
            fill: "url(#ov-area-grad)",
          }),
        // Linha média 7d tracejada
        avgY !== null &&
          h(
            "g",
            { "data-avg-line": "true" },
            h("line", {
              x1: padLeft,
              y1: avgY.toFixed(1),
              x2: width - padRight,
              y2: avgY.toFixed(1),
              stroke: "var(--ov-fg-ter)",
              strokeWidth: "1",
              strokeDasharray: "4 4",
              opacity: "0.75",
            }),
            h(
              "text",
              {
                x: width - padRight - 2,
                y: Math.max(11, avgY - 4).toFixed(1),
                textAnchor: "end",
                fontSize: "10.5",
                fill: "var(--ov-fg-ter)",
              },
              `média 7d ${formatMetricValue(props.avgValue, props.metric)}`
            )
          ),
        // Curva sólida (dias completos)
        solidLinePath &&
          h("path", {
            d: solidLinePath,
            fill: "none",
            stroke: "var(--ov-accent)",
            strokeWidth: "2",
            strokeLinecap: "round",
            strokeLinejoin: "round",
          }),
        // Segmento tracejado para "hoje, parcial"
        tailFrom &&
          tailTo &&
          h(
            "g",
            { "data-partial-today-segment": "true" },
            h("line", {
              x1: tailFrom.x.toFixed(1),
              y1: tailFrom.y.toFixed(1),
              x2: tailTo.x.toFixed(1),
              y2: tailTo.y.toFixed(1),
              stroke: "var(--ov-accent)",
              strokeWidth: "2",
              strokeDasharray: "4 4",
              strokeLinecap: "round",
            }),
            h("circle", {
              cx: tailTo.x.toFixed(1),
              cy: tailTo.y.toFixed(1),
              r: "4",
              fill: "var(--ov-bg-panel)",
              stroke: "var(--ov-accent)",
              strokeWidth: "2",
            })
          ),
        // Ponto destacado no hover
        activeCoord &&
          h(
            "g",
            null,
            h("line", {
              x1: activeCoord.x.toFixed(1),
              y1: padTop,
              x2: activeCoord.x.toFixed(1),
              y2: padTop + innerH,
              stroke: "var(--ov-border-strong)",
              strokeWidth: "1",
              strokeDasharray: "2 2",
            }),
            h("circle", {
              cx: activeCoord.x.toFixed(1),
              cy: activeCoord.y.toFixed(1),
              r: "4.5",
              fill: "var(--ov-accent)",
              stroke: "var(--ov-bg-panel)",
              strokeWidth: "2",
            })
          ),
        // Colunas interativas de hover por dia
        coords.map((c, idx) =>
          h("rect", {
            key: c.pt.date,
            x: Math.max(0, c.x - hitW / 2).toFixed(1),
            y: 0,
            width: Math.max(10, hitW).toFixed(1),
            height,
            fill: "transparent",
            style: { cursor: "crosshair" },
            onMouseEnter: () => setHoveredIdx(idx),
            onFocus: () => setHoveredIdx(idx),
          })
        )
      ),
      h(
        "div",
        { className: "ov-chart-axis" },
        h("span", null, firstLabel),
        midLabel && h("span", null, midLabel),
        h(
          "span",
          {
            style: lastPt?.pt.isPartialToday
              ? { color: "var(--ov-fg-sec)", fontWeight: 500 }
              : undefined,
          },
          lastLabel
        )
      )
    );
  }

  return function OverviewTab(props: OverviewTabProps) {
    const [snapshot, setSnapshot] = React.useState<OverviewSnapshot | null>(
      () => props.initialSnapshot ?? null
    );
    const [loading, setLoading] = React.useState<boolean>(
      () => props.initialLoading ?? (!props.initialSnapshot && Boolean(props.token || props.loadToken))
    );
    const [metric, setMetric] = React.useState<OverviewChartMetric>("cost");
    const [range, setRange] = React.useState<OverviewChartRange>(30);
    const [moneyMode, setMoneyMode] = React.useState<"group" | "model">("group");

    const nowMs = props.nowMs ?? Date.now();

    const refresh = React.useCallback(async () => {
      if (props.initialSnapshot && !props.token && !props.loadToken) return;
      setLoading(true);
      try {
        let tok = String(props.token || "").trim();
        if (!tok && typeof props.loadToken === "function") {
          tok = String((await props.loadToken()) || "").trim();
        }
        const next = await loadOverviewData(ctx, { token: tok, nowMs: props.nowMs });
        setSnapshot(next);
        if (typeof props.onRefresh === "function") props.onRefresh();
      } finally {
        setLoading(false);
      }
    }, [props.token, props.loadToken, props.initialSnapshot, props.nowMs]);

    React.useEffect(() => {
      if (props.initialSnapshot) {
        setSnapshot(props.initialSnapshot);
        setLoading(Boolean(props.initialLoading));
        return;
      }
      if (!props.token && !props.loadToken) return;
      void refresh();
    }, [props.initialSnapshot, props.initialLoading, props.token, refresh]);

    const showSkeleton = loading && !snapshot;

    // ── Bloco 1: Hero de autonomia + Curva de gasto ──────────────────────────
    const balanceBlock = snapshot?.balance ?? null;
    const trendBlock = snapshot?.trend ?? null;
    const avgForMetric = getAverageForMetric(snapshot, metric);
    const runwaySentence =
      trendBlock?.data?.runway.sentence ||
      "Ainda sem histórico para estimar a duração do saldo";

    const heroSection = h(
      "section",
      { className: "ov-card", "data-overview-block": "autonomy" },
      showSkeleton
        ? h(
            React.Fragment,
            null,
            h("span", { className: "ov-skel", style: { width: "120px", height: "14px" } }),
            h("span", { className: "ov-skel", style: { width: "210px", height: "36px" } }),
            h("span", { className: "ov-skel", style: { width: "68%", height: "16px" } }),
            h("span", { className: "ov-skel", style: { width: "100%", height: "148px" } })
          )
        : h(
            React.Fragment,
            null,
            h(
              "div",
              { className: "ov-hero-top" },
              h(
                "div",
                { className: "ov-hero-balance-wrap" },
                h("span", { className: "ov-hero-kicker" }, "Saldo disponível"),
                balanceBlock?.status === "error"
                  ? h(
                      "div",
                      { className: "ov-block-error", "data-block-error": "balance" },
                      formatBlockErrorMessage("o saldo", balanceBlock.error)
                    )
                  : h(
                      "div",
                      { className: "ov-hero-balance", "data-overview-balance": "true" },
                      formatCurrencyPtBr(balanceBlock?.data?.balanceUsd ?? null)
                    ),
                h(
                  "p",
                  { className: "ov-hero-sentence", "data-overview-runway": "true" },
                  runwaySentence
                )
              ),
              h(
                "div",
                { className: "ov-controls-row" },
                h(
                  "div",
                  { className: "ov-seg", role: "group", "aria-label": "Métrica da curva" },
                  ([
                    { id: "cost", label: "Custo" },
                    { id: "tokens", label: "Tokens" },
                    { id: "requests", label: "Requisições" },
                  ] as Array<{ id: OverviewChartMetric; label: string }>).map((opt) =>
                    h(
                      "button",
                      {
                        key: opt.id,
                        type: "button",
                        className: "ov-seg-btn",
                        "data-metric": opt.id,
                        "data-active": metric === opt.id ? "true" : "false",
                        onClick: () => setMetric(opt.id),
                      },
                      opt.label
                    )
                  )
                ),
                h(
                  "div",
                  { className: "ov-seg", role: "group", "aria-label": "Janela da curva" },
                  ([
                    { id: 7, label: "7 dias" },
                    { id: 30, label: "30 dias" },
                  ] as Array<{ id: OverviewChartRange; label: string }>).map((opt) =>
                    h(
                      "button",
                      {
                        key: opt.id,
                        type: "button",
                        className: "ov-seg-btn",
                        "data-range": String(opt.id),
                        "data-active": range === opt.id ? "true" : "false",
                        onClick: () => setRange(opt.id),
                      },
                      opt.label
                    )
                  )
                ),
                h(
                  "button",
                  {
                    type: "button",
                    className: "ov-refresh-btn",
                    disabled: loading,
                    onClick: () => void refresh(),
                  },
                  loading ? "Atualizando..." : "Atualizar"
                )
              )
            ),
            trendBlock?.status === "error"
              ? h(
                  "div",
                  { className: "ov-block-error", "data-block-error": "trend" },
                  formatBlockErrorMessage("a curva de gasto", trendBlock.error)
                )
              : h(SpendAreaChart, {
                  points: trendBlock?.data?.points || [],
                  metric,
                  range,
                  avgValue: avgForMetric,
                }),
            h(
              "div",
              { className: "ov-hero-foot" },
              h(BlockMeta, {
                block: trendBlock ?? balanceBlock,
                sourceLabel: "NexusMind API",
                nowMs,
              }),
              (balanceBlock?.status === "stale" || trendBlock?.status === "stale") &&
                h(
                  "span",
                  { className: "ov-stale-note" },
                  "Exibindo último snapshot em cache enquanto o gateway responde."
                )
            )
          )
    );

    // ── Bloco 2: Faixa "Hoje" ────────────────────────────────────────────────
    const todayBlock = snapshot?.today ?? null;
    const todayData = todayBlock?.data ?? null;

    const todaySection = h(
      "section",
      { className: "ov-today-wrap", "data-overview-block": "today" },
      h(
        "div",
        { className: "ov-today-head" },
        h("h2", { className: "ov-section-title" }, "Hoje"),
        h(BlockMeta, { block: todayBlock, sourceLabel: "dashboard/stats", nowMs })
      ),
      showSkeleton
        ? h(
            "div",
            { style: { padding: "14px 18px", display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "12px" } },
            [0, 1, 2, 3].map((i) =>
              h("span", { key: i, className: "ov-skel", style: { height: "54px" } })
            )
          )
        : todayBlock?.status === "error"
        ? h(
            "div",
            { style: { padding: "14px 18px" } },
            h(
              "div",
              { className: "ov-block-error", "data-block-error": "today" },
              formatBlockErrorMessage("os dados de hoje", todayBlock.error)
            )
          )
        : h(
            "div",
            { className: "ov-today" },
            h(
              "div",
              { className: "ov-today-cell" },
              h("span", { className: "ov-today-label" }, "Gasto até agora"),
              h("span", { className: "ov-today-val" }, formatCurrencyPtBr(todayData?.costUsd ?? null)),
              todayData?.costDelta.label
                ? h(
                    "span",
                    {
                      className: "ov-today-delta",
                      "data-tone": todayData.costDelta.tone,
                    },
                    todayData.costDelta.label
                  )
                : null
            ),
            h(
              "div",
              { className: "ov-today-cell" },
              h("span", { className: "ov-today-label" }, "Tokens"),
              h("span", { className: "ov-today-val" }, formatCompactTokensPtBr(todayData?.tokens ?? null)),
              todayData?.tokensDelta.label
                ? h(
                    "span",
                    {
                      className: "ov-today-delta",
                      "data-tone": todayData.tokensDelta.tone,
                    },
                    todayData.tokensDelta.label
                  )
                : null
            ),
            h(
              "div",
              { className: "ov-today-cell" },
              h("span", { className: "ov-today-label" }, "Requisições"),
              h("span", { className: "ov-today-val" }, formatIntegerPtBr(todayData?.requests ?? null)),
              todayData?.requestsDelta.label
                ? h(
                    "span",
                    {
                      className: "ov-today-delta",
                      "data-tone": todayData.requestsDelta.tone,
                    },
                    todayData.requestsDelta.label
                  )
                : null
            ),
            h(
              "div",
              { className: "ov-today-cell" },
              h("span", { className: "ov-today-label" }, "Até o primeiro token"),
              h("span", { className: "ov-today-val" }, formatLatencyPtBr(todayData?.ttftMs ?? null)),
              h("span", { className: "ov-today-delta", "data-tone": "neutral" }, "mediana p50")
            )
          )
    );

    // ── Bloco 3: "Para onde vai o dinheiro" (30 dias) ────────────────────────
    const moneyBlock = snapshot?.money ?? null;
    const moneyItems: OverviewMoneyItem[] =
      moneyMode === "group"
        ? moneyBlock?.data?.groups || []
        : moneyBlock?.data?.models || [];
    const maxMoneyCost = moneyItems.reduce((m, item) => Math.max(m, item.costUsd), 0);

    const moneyCard = h(
      "section",
      { className: "ov-card", "data-overview-block": "money" },
      h(
        "div",
        { className: "ov-section-head" },
        h(
          "div",
          { style: { display: "flex", flexDirection: "column", gap: "2px" } },
          h("h2", { className: "ov-section-title" }, "Para onde vai o dinheiro"),
          h("span", { className: "ov-hint" }, "Últimos 30 dias")
        ),
        h(
          "div",
          { className: "ov-seg", role: "group", "aria-label": "Agrupar gasto" },
          ([
            { id: "group", label: "Grupo" },
            { id: "model", label: "Modelo" },
          ] as Array<{ id: "group" | "model"; label: string }>).map((opt) =>
            h(
              "button",
              {
                key: opt.id,
                type: "button",
                className: "ov-seg-btn",
                "data-money-mode": opt.id,
                "data-active": moneyMode === opt.id ? "true" : "false",
                onClick: () => setMoneyMode(opt.id),
              },
              opt.label
            )
          )
        )
      ),
      showSkeleton
        ? h(
            "div",
            { style: { display: "flex", flexDirection: "column", gap: "12px" } },
            [0, 1, 2, 3].map((i) =>
              h("span", { key: i, className: "ov-skel", style: { height: "28px" } })
            )
          )
        : moneyBlock?.status === "error"
        ? h(
            "div",
            { className: "ov-block-error", "data-block-error": "money" },
            formatBlockErrorMessage("a distribuição de gasto", moneyBlock.error)
          )
        : moneyItems.length === 0
        ? h(
            "div",
            { style: { fontSize: "12.5px", color: "var(--ov-fg-ter)", padding: "8px 0" } },
            "Nenhum gasto registrado nos últimos 30 dias."
          )
        : h(
            "div",
            { className: "ov-bars" },
            moneyItems.slice(0, 8).map((item) => {
              const barPct =
                maxMoneyCost > 0 && item.costUsd > 0
                  ? Math.max(3, Math.min(100, (item.costUsd / maxMoneyCost) * 100))
                  : 0;
              return h(
                "div",
                { key: item.id, className: "ov-bar-row", "data-money-item": item.name },
                h(
                  "div",
                  { className: "ov-bar-head" },
                  h(
                    "span",
                    { className: "ov-bar-name", "data-unused": item.unused ? "true" : "false" },
                    item.name
                  ),
                  h(
                    "span",
                    { className: "ov-bar-right" },
                    !item.unused &&
                      h("span", { className: "ov-bar-cost" }, formatCurrencyPtBr(item.costUsd)),
                    h("span", { className: "ov-bar-sub" }, item.subtitle)
                  )
                ),
                h(
                  "div",
                  { className: "ov-bar-track" },
                  h("div", {
                    className: "ov-bar-fill",
                    style: { width: `${barPct.toFixed(1)}%` },
                  })
                )
              );
            })
          )
    );

    // ── Bloco 4: "Saúde dos grupos" ──────────────────────────────────────────
    const healthBlock = snapshot?.health ?? null;
    const healthRows: OverviewGroupHealthRow[] = healthBlock?.data || [];

    const healthCard = h(
      "section",
      { className: "ov-card", "data-overview-block": "health" },
      h(
        "div",
        { className: "ov-section-head" },
        h(
          "div",
          { style: { display: "flex", flexDirection: "column", gap: "2px" } },
          h("h2", { className: "ov-section-title" }, "Saúde dos grupos"),
          h("span", { className: "ov-hint" }, "Últimas 24 horas")
        ),
        h(BlockMeta, { block: healthBlock, sourceLabel: "channel-monitor-v2", nowMs })
      ),
      showSkeleton
        ? h(
            "div",
            { style: { display: "flex", flexDirection: "column", gap: "12px" } },
            [0, 1, 2, 3].map((i) =>
              h("span", { key: i, className: "ov-skel", style: { height: "30px" } })
            )
          )
        : healthBlock?.status === "error"
        ? h(
            "div",
            { className: "ov-block-error", "data-block-error": "health" },
            formatBlockErrorMessage("a saúde dos grupos", healthBlock.error)
          )
        : healthRows.length === 0
        ? h(
            "div",
            { style: { fontSize: "12.5px", color: "var(--ov-fg-ter)", padding: "8px 0" } },
            "Sem amostras de disponibilidade nas últimas 24 horas."
          )
        : h(
            "div",
            { className: "ov-health-list" },
            healthRows.map((row) =>
              h(
                "div",
                { key: row.id, className: "ov-health-row", "data-health-group": row.name },
                h(
                  "div",
                  { className: "ov-health-main" },
                  h(
                    "span",
                    { className: "ov-health-name-wrap" },
                    h("span", { className: "ov-dot", "data-tone": row.tone, "aria-hidden": "true" }),
                    h("span", { className: "ov-health-name" }, row.name)
                  ),
                  h(
                    "span",
                    { className: "ov-health-metrics" },
                    h("span", null, formatPercentPtBr(row.availabilityPct, 1)),
                    h("span", { style: { color: "var(--ov-fg-ter)" } }, formatLatencyPtBr(row.ttftP50Ms))
                  )
                ),
                row.cause &&
                  h(
                    "div",
                    { className: "ov-health-cause", "data-tone": row.tone },
                    row.cause
                  )
              )
            )
          )
    );

    // ── Bloco 5: "Gasto por agente" ──────────────────────────────────────────
    const agentsBlock = snapshot?.agents ?? null;
    const agentsData = agentsBlock?.data ?? null;
    const attributedAgents = (agentsData?.report.agents || []).filter(
      (a) => a.agent !== UNATTRIBUTED_AGENT
    );
    const maxAgentCost = attributedAgents.reduce((m, a) => Math.max(m, a.actual_cost), 0);

    const agentsCard = h(
      "section",
      { className: "ov-card", "data-overview-block": "agents" },
      h(
        "div",
        { className: "ov-section-head" },
        h(
          "div",
          { style: { display: "flex", flexDirection: "column", gap: "2px" } },
          h("h2", { className: "ov-section-title" }, "Gasto por agente"),
          h("span", { className: "ov-hint" }, "Quem do Buzz está consumindo o saldo")
        ),
        h(BlockMeta, { block: agentsBlock, sourceLabel: "usage", nowMs })
      ),
      showSkeleton
        ? h("span", { className: "ov-skel", style: { height: "72px" } })
        : agentsBlock?.status === "error"
        ? h(
            "div",
            { className: "ov-block-error", "data-block-error": "agents" },
            formatBlockErrorMessage("o gasto por agente", agentsBlock.error)
          )
        : !agentsData?.hasAttributedAgents || attributedAgents.length === 0
        ? h(
            "div",
            { className: "ov-empty-agents", "data-agents-empty-state": "true" },
            h(
              "p",
              null,
              h("strong", null, "Os agentes ainda não se identificam ao roteador. "),
              "Ative a identificação para ver o gasto de cada agente aqui e nos KPIs do OrgFy. A sincronização grava uma chave local por agente; nada muda na sua conta do NexusMind."
            ),
            h(
              "div",
              { className: "ov-empty-agents-cta" },
              h(
                "button",
                {
                  type: "button",
                  className: "ov-btn-disabled",
                  disabled: true,
                  "aria-disabled": "true",
                },
                "Ativar identificação"
              ),
              h("span", { className: "ov-hint" }, "Aguardando liberação")
            )
          )
        : h(
            "div",
            { className: "ov-bars" },
            attributedAgents.map((ag) => {
              const pct =
                maxAgentCost > 0 && ag.actual_cost > 0
                  ? Math.max(3, Math.min(100, (ag.actual_cost / maxAgentCost) * 100))
                  : 0;
              return h(
                "div",
                { key: ag.agent, className: "ov-bar-row", "data-agent-row": ag.agent },
                h(
                  "div",
                  { className: "ov-bar-head" },
                  h("span", { className: "ov-bar-name" }, ag.agent),
                  h(
                    "span",
                    { className: "ov-bar-right" },
                    h("span", { className: "ov-bar-cost" }, formatCurrencyPtBr(ag.actual_cost)),
                    h(
                      "span",
                      { className: "ov-bar-sub" },
                      `${formatIntegerPtBr(ag.requests)} ${ag.requests === 1 ? "requisição" : "requisições"}`
                    )
                  )
                ),
                h(
                  "div",
                  { className: "ov-bar-track" },
                  h("div", {
                    className: "ov-bar-fill",
                    style: { width: `${pct.toFixed(1)}%` },
                  })
                )
              );
            })
          )
    );

    return h(
      "div",
      { className: "ov-root", "data-overview-tab": "true" },
      h("style", { "data-overview-tab-css": "true" }, OVERVIEW_TAB_CSS),
      heroSection,
      todaySection,
      h("div", { className: "ov-grid2" }, moneyCard, healthCard),
      agentsCard
    );
  };
}
