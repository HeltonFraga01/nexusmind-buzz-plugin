// T173 — Pequenos múltiplos empilhados com eixo temporal compartilhado e cursor sincronizado.
// Nunca sobrepõe 3 escalas diferentes no mesmo gráfico: cada métrica tem seu próprio
// gráfico de área com total do período e variação contra o período anterior.
// Zero hex fixo (100% tokens CSS do host) e IDs de <linearGradient> únicos por série.

import type { ChartTone } from "./Charts";
import { nextTrendGradientId } from "./TrendAreaChart";

export interface TrendMultipleDatum {
  id: string;
  label: string;
  tooltipTitle?: string;
  isPartialToday?: boolean;
  values: Record<string, number>;
  formattedValues?: Record<string, string>;
}

export interface TrendMultipleSeries {
  id: string;
  label: string;
  totalLabel: string;
  deltaLabel?: string | null;
  deltaTone?: "ok" | "warn" | "neutral";
  tone?: ChartTone;
  accentColor?: string;
  formatValue: (value: number) => string;
}

export interface TrendMultiplesChartProps {
  series: readonly TrendMultipleSeries[];
  points: readonly TrendMultipleDatum[];
  width?: number;
  rowHeight?: number;
  activeIndex?: number | null;
  onActiveIndexChange?: (idx: number | null) => void;
  ariaLabel?: string;
  emptyLabel?: string;
  wrapperAttr?: Record<string, string>;
}

function resolveSeriesAccent(series: TrendMultipleSeries): string {
  if (series.accentColor) return series.accentColor;
  switch (series.tone) {
    case "ok":
      return "var(--nm-ok)";
    case "warn":
      return "var(--nm-warn)";
    case "danger":
      return "var(--nm-danger)";
    case "info":
      return "var(--nm-info)";
    default:
      return "var(--ov-accent, var(--affordance-accent-prominent, var(--nm-primary, AccentColor)))";
  }
}

function resolveDeltaColor(tone?: "ok" | "warn" | "neutral"): string {
  if (tone === "ok") return "var(--nm-ok)";
  if (tone === "warn") return "var(--nm-warn)";
  return "var(--ov-fg-ter, var(--nm-muted, var(--text-tertiary)))";
}

export function createTrendMultiplesChartComponent(React: any) {
  const h = React.createElement;

  return function TrendMultiplesChart(props: TrendMultiplesChartProps) {
    const rawReactId = typeof React.useId === "function" ? React.useId() : "";
    const seriesList = (props.series || []).filter(Boolean);
    const points = (props.points || []).filter(Boolean);

    const gradientIds =
      typeof React.useMemo === "function"
        ? React.useMemo(() => {
            const map: Record<string, string> = {};
            for (const s of seriesList) {
              map[s.id] = nextTrendGradientId(`${rawReactId}-${s.id}`);
            }
            return map;
          }, [seriesList.map((s) => s.id).join("|")])
        : (() => {
            const map: Record<string, string> = {};
            for (const s of seriesList) {
              map[s.id] = nextTrendGradientId(`${rawReactId}-${s.id}`);
            }
            return map;
          })();

    const [internalHoveredIdx, setInternalHoveredIdx] = React.useState(null as number | null);
    const hoveredIdx =
      props.activeIndex !== undefined ? props.activeIndex : internalHoveredIdx;

    const setHoveredIdx = (next: number | null) => {
      if (props.onActiveIndexChange) {
        props.onActiveIndexChange(next);
      }
      if (props.activeIndex === undefined) {
        setInternalHoveredIdx(next);
      }
    };

    if (seriesList.length === 0 || points.length === 0) {
      return h(
        "div",
        {
          className: "ov-chart-empty",
          "data-trend-multiples": "true",
          "data-series-count": String(seriesList.length),
          ...(props.wrapperAttr || {}),
        },
        props.emptyLabel || "Sem série temporal disponível para o período."
      );
    }

    const width = Math.max(160, props.width ?? 680);
    const rowHeight = Math.max(56, props.rowHeight ?? 74);
    const padLeft = 6;
    const padRight = 6;
    const padTop = 10;
    const padBottom = 10;
    const innerW = width - padLeft - padRight;
    const innerH = rowHeight - padTop - padBottom;

    const panelBg = "var(--ov-bg-panel, var(--nm-card-bg, var(--bg-panel, Canvas)))";
    const gridColor = "var(--ov-border, var(--nm-border, var(--border-primary)))";
    const mutedColor = "var(--ov-fg-ter, var(--nm-muted, var(--text-tertiary)))";
    const fgPrimary = "var(--ov-fg, var(--nm-fg, var(--text-primary)))";
    const borderStrong = "var(--ov-border-strong, var(--nm-border-strong, var(--border-prominent)))";
    const surfaceInset = "var(--ov-surface-inset, var(--nm-surface-inset, var(--surface-inset, Canvas)))";

    const activeIdx =
      hoveredIdx !== null && hoveredIdx >= 0 && hoveredIdx < points.length
        ? hoveredIdx
        : null;
    const defaultPointIdx = points.length - 1;
    const readoutIdx = activeIdx !== null ? activeIdx : defaultPointIdx;
    const readoutPoint = points[readoutIdx];

    const handlePointKeyDown = (idx: number) => (e: any) => {
      const key = e?.key;
      if (key === "ArrowLeft") {
        if (typeof e?.preventDefault === "function") e.preventDefault();
        setHoveredIdx(Math.max(0, idx - 1));
      } else if (key === "ArrowRight") {
        if (typeof e?.preventDefault === "function") e.preventDefault();
        setHoveredIdx(Math.min(points.length - 1, idx + 1));
      } else if (key === "Home") {
        if (typeof e?.preventDefault === "function") e.preventDefault();
        setHoveredIdx(0);
      } else if (key === "End") {
        if (typeof e?.preventDefault === "function") e.preventDefault();
        setHoveredIdx(points.length - 1);
      } else if (key === "Escape") {
        if (typeof e?.preventDefault === "function") e.preventDefault();
        setHoveredIdx(null);
      }
    };

    const firstLabel = points[0]?.label || "";
    const midLabel = points.length >= 3 ? points[Math.floor(points.length / 2)]?.label || "" : "";
    const lastDatum = points[points.length - 1];
    const lastLabel = lastDatum?.isPartialToday ? "hoje, parcial" : lastDatum?.label || "";
    const hitW = points.length > 1 ? innerW / (points.length - 1) : innerW;

    return h(
      "div",
      {
        className: "nm-trend-multiples",
        "data-trend-multiples": "true",
        "data-series-count": String(seriesList.length),
        "data-active-index": activeIdx !== null ? String(activeIdx) : "",
        role: "group",
        "aria-label": props.ariaLabel || "Tendência em pequenos múltiplos sincronizados",
        style: {
          display: "flex",
          flexDirection: "column",
          gap: "10px",
          width: "100%",
          minWidth: 0,
        },
        onMouseLeave: () => setHoveredIdx(null),
        ...(props.wrapperAttr || {}),
      },
      // Barra fixa de leitura: sempre visível com altura reservada (padrão = último ponto)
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
          readoutPoint.tooltipTitle ||
            (readoutPoint.isPartialToday
              ? `${readoutPoint.label} (hoje, parcial)`
              : readoutPoint.label)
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
          seriesList.map((s) => {
            const rawVal = Number(readoutPoint.values?.[s.id] ?? 0);
            const valText =
              readoutPoint.formattedValues?.[s.id] ?? s.formatValue(Number.isFinite(rawVal) ? rawVal : 0);
            const accent = resolveSeriesAccent(s);
            return h(
              "span",
              {
                key: s.id,
                "data-sync-metric": s.id,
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
              h("span", { style: { color: mutedColor } }, s.label),
              h(
                "strong",
                {
                  "data-sync-metric-value": s.id,
                  style: {
                    display: "inline-block",
                    minWidth: "60px",
                    textAlign: "right",
                    fontWeight: 600,
                    fontVariantNumeric: "tabular-nums",
                  },
                },
                valText
              )
            );
          })
        )
      ),
      // Múltiplos empilhados (cada um com sua escala própria, total e variação)
      seriesList.map((s, sIdx) => {
        const accent = resolveSeriesAccent(s);
        const gradId = gradientIds[s.id] || nextTrendGradientId(s.id);
        const values = points.map((pt) => {
          const v = Number(pt.values?.[s.id] ?? 0);
          return Number.isFinite(v) ? Math.max(0, v) : 0;
        });
        const maxVal = Math.max(...values, 0.01);

        const coords = points.map((pt, idx) => {
          const x =
            points.length === 1
              ? padLeft + innerW / 2
              : padLeft + (idx / (points.length - 1)) * innerW;
          const y = padTop + innerH - (values[idx] / maxVal) * innerH;
          return { x, y, value: values[idx], pt };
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

        const activeCoord =
          hoveredIdx !== null && coords[hoveredIdx] ? coords[hoveredIdx] : null;

        return h(
          "div",
          {
            key: s.id,
            className: "nm-trend-multiple-row",
            "data-multiple-series": s.id,
            style: {
              display: "flex",
              flexDirection: "column",
              gap: "4px",
              paddingTop: sIdx > 0 ? "8px" : "0px",
              borderTop: sIdx > 0 ? `1px solid ${gridColor}` : "none",
              minWidth: 0,
            },
          },
          h(
            "div",
            {
              className: "nm-trend-multiple-head",
              style: {
                display: "flex",
                alignItems: "baseline",
                justifyContent: "space-between",
                flexWrap: "wrap",
                gap: "8px",
                fontVariantNumeric: "tabular-nums",
              },
            },
            h(
              "div",
              {
                style: {
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "7px",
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
                },
              }),
              h(
                "span",
                {
                  style: {
                    fontSize: "12.5px",
                    fontWeight: 600,
                    color: fgPrimary,
                  },
                },
                s.label
              )
            ),
            h(
              "div",
              {
                style: {
                  display: "inline-flex",
                  alignItems: "baseline",
                  gap: "10px",
                },
              },
              h(
                "span",
                {
                  "data-multiple-total": s.id,
                  style: {
                    fontSize: "14px",
                    fontWeight: 600,
                    color: fgPrimary,
                  },
                },
                s.totalLabel
              ),
              s.deltaLabel &&
                h(
                  "span",
                  {
                    "data-multiple-delta": s.id,
                    style: {
                      fontSize: "11.5px",
                      fontWeight: 500,
                      color: resolveDeltaColor(s.deltaTone),
                    },
                  },
                  s.deltaLabel
                )
            )
          ),
          h(
            "svg",
            {
              className: "nm-trend-multiple-svg",
              style: { width: "100%", height: "auto", display: "block", overflow: "visible" },
              viewBox: `0 0 ${width} ${rowHeight}`,
              role: "img",
              "aria-label": `${s.label}: ${s.totalLabel}`,
            },
            h(
              "defs",
              null,
              h(
                "linearGradient",
                { id: gradId, x1: "0", y1: "0", x2: "0", y2: "1" },
                h("stop", { offset: "0%", stopOpacity: 0.22, style: { stopColor: accent, stopOpacity: 0.22 } }),
                h("stop", { offset: "100%", stopOpacity: 0, style: { stopColor: accent, stopOpacity: 0 } })
              )
            ),
            h("line", {
              x1: padLeft,
              y1: padTop + innerH,
              x2: width - padRight,
              y2: padTop + innerH,
              stroke: gridColor,
              style: { strokeWidth: 1 },
            }),
            areaPath &&
              h("path", {
                d: areaPath,
                fill: `url(#${gradId})`,
              }),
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
                  r: "3.5",
                  fill: panelBg,
                  stroke: accent,
                  style: { strokeWidth: 2 },
                })
              ),
            !hasPartialTail &&
              lastPt &&
              h("circle", {
                cx: lastPt.x.toFixed(1),
                cy: lastPt.y.toFixed(1),
                r: "3.5",
                fill: panelBg,
                stroke: accent,
                style: { strokeWidth: 2 },
              }),
            activeCoord &&
              h(
                "g",
                { "data-sync-cursor": "true" },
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
                  r: "4",
                  fill: accent,
                  stroke: panelBg,
                  style: { strokeWidth: 2 },
                })
              ),
            coords.map((c, idx) =>
              h("rect", {
                key: `${s.id}-${c.pt.id}-${idx}`,
                "data-multiple-hit-index": String(idx),
                x: Math.max(0, c.x - hitW / 2).toFixed(1),
                y: 0,
                width: Math.max(10, hitW).toFixed(1),
                height: rowHeight,
                fill: "transparent",
                style: { cursor: "crosshair" },
                onMouseEnter: () => setHoveredIdx(idx),
                onFocus: () => setHoveredIdx(idx),
                onKeyDown: handlePointKeyDown(idx),
                tabIndex: sIdx === 0 ? 0 : -1,
                "aria-label": `${s.label} em ${c.pt.tooltipTitle || c.pt.label}: ${c.pt.formattedValues?.[s.id] ?? s.formatValue(c.value)}`,
              })
            )
          )
        );
      }),
      // Eixo temporal único compartilhado no rodapé
      h(
        "div",
        {
          className: "ov-chart-axis",
          "data-shared-time-axis": "true",
          style: {
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            fontSize: "11px",
            color: mutedColor,
            marginTop: "2px",
            fontVariantNumeric: "tabular-nums",
          },
        },
        h("span", null, firstLabel),
        midLabel ? h("span", null, midLabel) : null,
        h(
          "span",
          {
            style: lastDatum?.isPartialToday
              ? { color: "var(--ov-fg-sec, var(--nm-fg, inherit))", fontWeight: 500 }
              : undefined,
          },
          lastLabel
        )
      )
    );
  };
}
