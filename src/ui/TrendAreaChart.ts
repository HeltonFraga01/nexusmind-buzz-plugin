// T164 — Componente compartilhado de gráfico de área com degradê por instância
// Usado por OverviewTab ("Visão geral") e UsageTab ("Uso").
// Regras: zero hex fixo, id de <linearGradient> único por instância,
// stop-color/stop-opacity/text-anchor via CSS inline (style) para compatibilidade
// 1:1 com ReactDOM e serialização HTML estática.

import type { ChartTone } from "./Charts";

export interface TrendAreaPoint {
  id?: string;
  label: string;
  value: number;
  isPartialToday?: boolean;
  tooltipTitle?: string;
  tooltipValue?: string;
  tooltipSub?: string;
}

export interface TrendAreaChartProps {
  points: readonly TrendAreaPoint[];
  width?: number;
  height?: number;
  tone?: ChartTone;
  accentColor?: string;
  panelBgColor?: string;
  gridColor?: string;
  mutedColor?: string;
  borderStrongColor?: string;
  surfaceInsetColor?: string;
  avgValue?: number | null;
  avgLabel?: string;
  ariaLabel?: string;
  emptyLabel?: string;
  fixedReadout?: boolean;
  readoutMetricId?: string;
  readoutMetricLabel?: string;
  wrapperAttr?: Record<string, string>;
}

let trendAreaGradSeq = 0;

export function nextTrendGradientId(reactId?: string): string {
  trendAreaGradSeq += 1;
  const clean = String(reactId || "").replace(/[^a-zA-Z0-9_-]/g, "");
  return clean ? `nm-trend-grad-${clean}-${trendAreaGradSeq}` : `nm-trend-grad-${trendAreaGradSeq}`;
}

function resolveToneAccent(tone?: ChartTone): string {
  if (tone === "ok") return "var(--nm-ok)";
  if (tone === "warn") return "var(--nm-warn)";
  if (tone === "danger") return "var(--nm-danger)";
  if (tone === "info") return "var(--nm-info)";
  return "var(--ov-accent, var(--affordance-accent-prominent, var(--nm-primary, AccentColor)))";
}

export function createTrendAreaChartComponent(React: any) {
  const h = React.createElement;

  return function TrendAreaChart(props: TrendAreaChartProps) {
    const rawReactId = typeof React.useId === "function" ? React.useId() : "";
    const gradientId =
      typeof React.useMemo === "function"
        ? React.useMemo(() => nextTrendGradientId(rawReactId), [])
        : nextTrendGradientId(rawReactId);

    const [hoveredIdx, setHoveredIdx] = React.useState(null as number | null);

    const clean = (props.points || []).filter(
      (p) => p && typeof p.value === "number" && Number.isFinite(p.value)
    );

    if (clean.length === 0) {
      return h(
        "div",
        {
          className: "ov-chart-empty",
          ...(props.wrapperAttr || {}),
        },
        props.emptyLabel || "Sem série temporal disponível para o período."
      );
    }

    const width = Math.max(160, props.width ?? 680);
    const height = Math.max(80, props.height ?? 160);
    const padLeft = 6;
    const padRight = 6;
    const padTop = 18;
    const padBottom = 18;
    const innerW = width - padLeft - padRight;
    const innerH = height - padTop - padBottom;

    const accent = props.accentColor || resolveToneAccent(props.tone);
    const panelBg = props.panelBgColor || "var(--ov-bg-panel, var(--nm-card-bg, var(--bg-panel, Canvas)))";
    const gridColor = props.gridColor || "var(--ov-border, var(--nm-border, var(--border-primary)))";
    const mutedColor = props.mutedColor || "var(--ov-fg-ter, var(--nm-muted, var(--text-tertiary)))";
    const borderStrong = props.borderStrongColor || "var(--ov-border-strong, var(--nm-border-strong, var(--border-prominent)))";
    const surfaceInset = props.surfaceInsetColor || "var(--ov-surface-inset, var(--nm-surface-inset, var(--surface-inset, Canvas)))";

    const values = clean.map((p) => p.value);
    const avgVal =
      typeof props.avgValue === "number" && Number.isFinite(props.avgValue) && props.avgValue > 0
        ? props.avgValue
        : null;
    const maxVal = Math.max(...values, avgVal ?? 0, 0.01);

    const coords = clean.map((pt, idx) => {
      const x =
        clean.length === 1
          ? padLeft + innerW / 2
          : padLeft + (idx / (clean.length - 1)) * innerW;
      const y = padTop + innerH - (pt.value / maxVal) * innerH;
      return { x, y, pt };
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

    const avgY = avgVal !== null ? padTop + innerH - (avgVal / maxVal) * innerH : null;

    const activeIdx =
      hoveredIdx !== null && hoveredIdx >= 0 && hoveredIdx < coords.length
        ? hoveredIdx
        : null;
    const activeCoord = activeIdx !== null ? coords[activeIdx] : null;
    const defaultPointIdx = coords.length - 1;
    const readoutIdx = activeIdx !== null ? activeIdx : defaultPointIdx;
    const readoutCoord = coords[readoutIdx];
    const fgPrimary = "var(--ov-fg, var(--nm-fg, var(--text-primary)))";

    const handlePointKeyDown = (idx: number) => (e: any) => {
      const key = e?.key;
      if (key === "ArrowLeft") {
        if (typeof e?.preventDefault === "function") e.preventDefault();
        setHoveredIdx(Math.max(0, idx - 1));
      } else if (key === "ArrowRight") {
        if (typeof e?.preventDefault === "function") e.preventDefault();
        setHoveredIdx(Math.min(coords.length - 1, idx + 1));
      } else if (key === "Home") {
        if (typeof e?.preventDefault === "function") e.preventDefault();
        setHoveredIdx(0);
      } else if (key === "End") {
        if (typeof e?.preventDefault === "function") e.preventDefault();
        setHoveredIdx(coords.length - 1);
      } else if (key === "Escape") {
        if (typeof e?.preventDefault === "function") e.preventDefault();
        setHoveredIdx(null);
      }
    };

    const firstLabel = clean[0]?.label || "";
    const midLabel = clean.length >= 3 ? clean[Math.floor(clean.length / 2)]?.label || "" : "";
    const lastLabel = lastPt?.pt.isPartialToday ? "hoje, parcial" : lastPt?.pt.label || "";

    const hitW = clean.length > 1 ? innerW / (clean.length - 1) : innerW;

    return h(
      "div",
      {
        className: "ov-chart-wrap",
        "data-active-index": activeIdx !== null ? String(activeIdx) : "",
        style: {
          position: "relative",
          display: "flex",
          flexDirection: "column",
          gap: props.fixedReadout ? "10px" : "0px",
          width: "100%",
          minWidth: 0,
        },
        onMouseLeave: () => setHoveredIdx(null),
        ...(props.wrapperAttr || {}),
      },
      props.fixedReadout &&
        readoutCoord &&
        h(
          "div",
          {
            className: "nm-trend-sync-readout",
            "data-sync-readout": "true",
            "data-readout-mode": activeIdx !== null ? "hover" : "default",
            "data-readout-index": String(readoutIdx),
            role: "status",
            "aria-live": "polite",
            style: {
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "10px",
              minHeight: "38px",
              boxSizing: "border-box",
              padding: "8px 12px",
              borderRadius: "10px",
              background: surfaceInset,
              border: `1px solid ${borderStrong}`,
              fontSize: "12px",
              lineHeight: "1.25",
              fontVariantNumeric: "tabular-nums",
            },
          },
          h(
            "span",
            {
              "data-sync-readout-date": "true",
              style: {
                fontWeight: 600,
                color: fgPrimary,
                minWidth: "136px",
                whiteSpace: "nowrap",
                fontVariantNumeric: "tabular-nums",
              },
            },
            readoutCoord.pt.tooltipTitle ||
              (readoutCoord.pt.isPartialToday
                ? `${readoutCoord.pt.label} (hoje, parcial)`
                : readoutCoord.pt.label)
          ),
          h(
            "div",
            {
              style: {
                display: "flex",
                flexWrap: "wrap",
                alignItems: "center",
                gap: "14px",
              },
            },
            h(
              "span",
              {
                "data-sync-metric": props.readoutMetricId || "value",
                style: {
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "6px",
                  color: fgPrimary,
                  whiteSpace: "nowrap",
                },
              },
              h("span", {
                "aria-hidden": "true",
                style: {
                  width: "8px",
                  height: "8px",
                  borderRadius: "999px",
                  background: accent,
                  display: "inline-block",
                  flexShrink: 0,
                },
              }),
              props.readoutMetricLabel
                ? h("span", { style: { color: mutedColor } }, props.readoutMetricLabel)
                : null,
              h(
                "strong",
                {
                  "data-sync-metric-value": props.readoutMetricId || "value",
                  style: {
                    display: "inline-block",
                    minWidth: "60px",
                    textAlign: "right",
                    fontWeight: 600,
                    fontVariantNumeric: "tabular-nums",
                  },
                },
                readoutCoord.pt.tooltipValue || String(readoutCoord.pt.value)
              )
            )
          )
        ),
      !props.fixedReadout &&
        activeCoord &&
        h(
          "div",
          {
            className: "ov-chart-tooltip",
            "data-chart-tooltip": "true",
            style: {
              position: "absolute",
              top: "6px",
              right: "8px",
              background: surfaceInset,
              border: `1px solid ${borderStrong}`,
              borderRadius: "10px",
              padding: "6px 10px",
              fontSize: "12px",
              pointerEvents: "none",
              zIndex: 2,
              fontVariantNumeric: "tabular-nums",
            },
          },
          h(
            "div",
            { style: { fontWeight: 600 } },
            activeCoord.pt.tooltipTitle ||
              (activeCoord.pt.isPartialToday
                ? `${activeCoord.pt.label} (hoje, parcial)`
                : activeCoord.pt.label)
          ),
          activeCoord.pt.tooltipValue && h("div", null, activeCoord.pt.tooltipValue),
          activeCoord.pt.tooltipSub &&
            h(
              "div",
              { style: { color: mutedColor, fontSize: "11px" } },
              activeCoord.pt.tooltipSub
            )
        ),
      h(
        "svg",
        {
          className: "ov-chart-svg",
          style: { width: "100%", height: "auto", display: "block", overflow: "visible" },
          viewBox: `0 0 ${width} ${height}`,
          role: "img",
          "aria-label": props.ariaLabel || "Gráfico de tendência",
        },
        h(
          "defs",
          null,
          h(
            "linearGradient",
            { id: gradientId, x1: "0", y1: "0", x2: "0", y2: "1" },
            h("stop", {
              offset: "0%",
              stopOpacity: 0.22,
              style: { stopColor: accent, stopOpacity: 0.22 },
            }),
            h("stop", {
              offset: "100%",
              stopOpacity: 0,
              style: { stopColor: accent, stopOpacity: 0 },
            })
          )
        ),
        // Linha de base
        h("line", {
          x1: padLeft,
          y1: padTop + innerH,
          x2: width - padRight,
          y2: padTop + innerH,
          stroke: gridColor,
          style: { strokeWidth: 1 },
        }),
        // Área com degradê do acento
        areaPath &&
          h("path", {
            d: areaPath,
            fill: `url(#${gradientId})`,
          }),
        // Linha média tracejada opcional
        avgY !== null &&
          h(
            "g",
            { "data-avg-line": "true" },
            h("line", {
              x1: padLeft,
              y1: avgY.toFixed(1),
              x2: width - padRight,
              y2: avgY.toFixed(1),
              stroke: mutedColor,
              style: { strokeWidth: 1, strokeDasharray: "4 4", opacity: 0.75 },
            }),
            props.avgLabel &&
              h(
                "text",
                {
                  x: (width - padRight - 6).toFixed(1),
                  y: Math.max(12, avgY - 5).toFixed(1),
                  textAnchor: "end",
                  style: {
                    textAnchor: "end",
                    fontSize: "10.5px",
                    fill: mutedColor,
                  },
                },
                props.avgLabel
              )
          ),
        // Curva sólida (2 px)
        solidLinePath &&
          h("path", {
            d: solidLinePath,
            fill: "none",
            stroke: accent,
            style: {
              strokeWidth: 2,
              strokeLinecap: "round",
              strokeLinejoin: "round",
            },
          }),
        // Segmento tracejado para "hoje, parcial" + ponto final vazado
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
              stroke: accent,
              style: {
                strokeWidth: 2,
                strokeDasharray: "4 4",
                strokeLinecap: "round",
              },
            }),
            h("circle", {
              cx: tailTo.x.toFixed(1),
              cy: tailTo.y.toFixed(1),
              r: "4",
              fill: panelBg,
              stroke: accent,
              style: { strokeWidth: 2 },
            })
          ),
        // Ponto final vazado quando série não tem segmento parcial tracejado
        !hasPartialTail &&
          lastPt &&
          h("circle", {
            cx: lastPt.x.toFixed(1),
            cy: lastPt.y.toFixed(1),
            r: "4",
            fill: panelBg,
            stroke: accent,
            style: { strokeWidth: 2 },
          }),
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
              stroke: borderStrong,
              style: { strokeWidth: 1, strokeDasharray: "2 2" },
            }),
            h("circle", {
              cx: activeCoord.x.toFixed(1),
              cy: activeCoord.y.toFixed(1),
              r: "4.5",
              fill: accent,
              stroke: panelBg,
              style: { strokeWidth: 2 },
            })
          ),
        // Colunas interativas de hover/focus por ponto
        coords.map((c, idx) =>
          h("rect", {
            key: c.pt.id || `${c.pt.label}-${idx}`,
            "data-area-hit-index": String(idx),
            x: Math.max(0, c.x - hitW / 2).toFixed(1),
            y: 0,
            width: Math.max(10, hitW).toFixed(1),
            height,
            fill: "transparent",
            style: { cursor: "crosshair" },
            onMouseEnter: () => setHoveredIdx(idx),
            onFocus: () => setHoveredIdx(idx),
            onKeyDown: handlePointKeyDown(idx),
            tabIndex: 0,
            "aria-label": c.pt.tooltipValue
              ? `${c.pt.tooltipTitle || c.pt.label}: ${c.pt.tooltipValue}`
              : c.pt.label,
          })
        )
      ),
      h(
        "div",
        {
          className: "ov-chart-axis",
          style: {
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            fontSize: "11px",
            color: mutedColor,
            marginTop: "4px",
            fontVariantNumeric: "tabular-nums",
          },
        },
        h("span", null, firstLabel),
        midLabel ? h("span", null, midLabel) : null,
        h(
          "span",
          {
            style: lastPt?.pt.isPartialToday
              ? { color: "var(--ov-fg-sec, var(--nm-fg, inherit))", fontWeight: 500 }
              : undefined,
          },
          lastLabel
        )
      )
    );
  };
}
