export type ChartTone = "accent" | "ok" | "warn" | "danger" | "info";

function toneToStrokeVar(tone: ChartTone = "accent"): string {
  switch (tone) {
    case "ok":
      return "var(--nm-ok)";
    case "warn":
      return "var(--nm-warn)";
    case "danger":
      return "var(--nm-danger)";
    case "info":
      return "var(--nm-info)";
    default:
      return "var(--nm-primary)";
  }
}

export interface SparklineProps {
  values: readonly number[];
  width?: number;
  height?: number;
  tone?: ChartTone;
  ariaLabel?: string;
}

export function renderSparkline(React: any, props: SparklineProps) {
  const h = React.createElement;
  const width = Math.max(40, props.width ?? 112);
  const height = Math.max(16, props.height ?? 28);
  const pad = 2;
  const clean = (props.values || []).filter((v) => typeof v === "number" && Number.isFinite(v));
  const stroke = toneToStrokeVar(props.tone);

  if (clean.length === 0) {
    return h(
      "svg",
      {
        className: "nm-sparkline",
        viewBox: `0 0 ${width} ${height}`,
        width,
        height,
        role: "img",
        "aria-label": props.ariaLabel ?? "Sem dados",
      },
      h("line", {
        x1: pad,
        y1: height / 2,
        x2: width - pad,
        y2: height / 2,
        stroke: "var(--nm-border-strong)",
        strokeWidth: 1.25,
        strokeDasharray: "3 3",
      })
    );
  }

  const min = Math.min(...clean);
  const max = Math.max(...clean);
  const span = max - min || 1;
  const innerW = width - pad * 2;
  const innerH = height - pad * 2;

  const coords = clean.map((v, i) => {
    const x = clean.length === 1 ? width / 2 : pad + (i / (clean.length - 1)) * innerW;
    const y = pad + (1 - (v - min) / span) * innerH;
    return [Number(x.toFixed(2)), Number(y.toFixed(2))] as const;
  });

  const linePath = coords.map(([x, y], i) => `${i === 0 ? "M" : "L"}${x} ${y}`).join(" ");
  const last = coords[coords.length - 1];
  const first = coords[0];
  const areaPath =
    coords.length > 1
      ? `${linePath} L${last[0]} ${height - pad} L${first[0]} ${height - pad} Z`
      : "";

  return h(
    "svg",
    {
      className: "nm-sparkline",
      viewBox: `0 0 ${width} ${height}`,
      width,
      height,
      role: "img",
      "aria-label": props.ariaLabel ?? "Tendência",
    },
    areaPath &&
      h("path", {
        d: areaPath,
        fill: stroke,
        fillOpacity: 0.14,
      }),
    coords.length > 1 &&
      h("path", {
        d: linePath,
        fill: "none",
        stroke,
        strokeWidth: 1.75,
        strokeLinecap: "round",
        strokeLinejoin: "round",
      }),
    h("circle", {
      cx: last[0],
      cy: last[1],
      r: 2.3,
      fill: stroke,
    })
  );
}

export interface AreaChartPoint {
  label: string;
  value: number;
}

export interface AreaChartProps {
  points: readonly AreaChartPoint[];
  width?: number;
  height?: number;
  tone?: ChartTone;
  formatValue?: (v: number) => string;
  ariaLabel?: string;
}

let areaChartSeq = 0;

export function renderAreaChart(React: any, props: AreaChartProps) {
  const h = React.createElement;
  const width = Math.max(120, props.width ?? 360);
  const height = Math.max(64, props.height ?? 110);
  const padX = 6;
  const padY = 8;
  const clean = (props.points || []).filter(
    (p) => p && typeof p.value === "number" && Number.isFinite(p.value)
  );
  const stroke = toneToStrokeVar(props.tone);
  const fmt = props.formatValue ?? ((v: number) => String(v));

  if (clean.length === 0) {
    return h(
      "div",
      { className: "nm-area-chart", "data-empty": "true" },
      h("div", { className: "nm-kpi-sub" }, "Sem pontos para exibir.")
    );
  }

  const values = clean.map((p) => p.value);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const innerW = width - padX * 2;
  const innerH = height - padY * 2;

  const coords = clean.map((p, i) => {
    const x = clean.length === 1 ? width / 2 : padX + (i / (clean.length - 1)) * innerW;
    const y = padY + (1 - (p.value - min) / span) * innerH;
    return [Number(x.toFixed(2)), Number(y.toFixed(2)), p] as const;
  });

  const linePath = coords.map(([x, y], i) => `${i === 0 ? "M" : "L"}${x} ${y}`).join(" ");
  const first = coords[0];
  const last = coords[coords.length - 1];
  const areaPath =
    coords.length > 1
      ? `${linePath} L${last[0]} ${height - padY} L${first[0]} ${height - padY} Z`
      : "";

  const areaGradId = `nm-area-grad-${++areaChartSeq}`;

  return h(
    "div",
    { className: "nm-area-chart" },
    h(
      "svg",
      {
        className: "nm-area-chart-svg",
        viewBox: `0 0 ${width} ${height}`,
        role: "img",
        "aria-label": props.ariaLabel ?? "Gráfico de área",
      },
      h(
        "defs",
        null,
        h(
          "linearGradient",
          { id: areaGradId, x1: "0", y1: "0", x2: "0", y2: "1" },
          h("stop", { offset: "0%", style: { stopColor: stroke, stopOpacity: 0.24 } }),
          h("stop", { offset: "100%", style: { stopColor: stroke, stopOpacity: 0 } })
        )
      ),
      // Linhas de grade sutis (topo, meio, base)
      [0, 0.5, 1].map((ratio, idx) =>
        h("line", {
          key: idx,
          x1: padX,
          y1: Number((padY + ratio * innerH).toFixed(2)),
          x2: width - padX,
          y2: Number((padY + ratio * innerH).toFixed(2)),
          stroke: "var(--nm-border)",
          style: { strokeWidth: 1 },
        })
      ),
      areaPath &&
        h("path", {
          d: areaPath,
          fill: `url(#${areaGradId})`,
        }),
      coords.length > 1 &&
        h("path", {
          d: linePath,
          fill: "none",
          stroke,
          style: {
            strokeWidth: 2,
            strokeLinecap: "round",
            strokeLinejoin: "round",
          },
        }),
      coords.map(([x, y, pt], idx) =>
        h("circle", {
          key: `${pt.label}-${idx}`,
          cx: x,
          cy: y,
          r: idx === coords.length - 1 ? 3.5 : 2,
          fill: idx === coords.length - 1 ? "var(--nm-card-bg, var(--bg-panel, Canvas))" : stroke,
          stroke: idx === coords.length - 1 ? stroke : undefined,
          style: idx === coords.length - 1 ? { strokeWidth: 2 } : undefined,
        })
      )
    ),
    h(
      "div",
      { className: "nm-area-chart-axis" },
      h("span", null, clean[0].label),
      h("span", null, `mín ${fmt(min)} · máx ${fmt(max)}`),
      h("span", null, clean[clean.length - 1].label)
    )
  );
}

export interface BarListItem {
  id?: string;
  label: string;
  value: number;
  valueLabel?: string;
  secondaryLabel?: string;
  tone?: ChartTone;
  leading?: any;
}

export interface BarListProps {
  items: readonly BarListItem[];
  maxValue?: number;
  ariaLabel?: string;
}

export function renderBarList(React: any, props: BarListProps) {
  const h = React.createElement;
  const items = props.items || [];
  if (items.length === 0) {
    return h(
      "div",
      { className: "nm-bar-list", "data-empty": "true" },
      h("div", { className: "nm-kpi-sub" }, "Sem itens para listar.")
    );
  }

  const computedMax = Math.max(
    props.maxValue ?? 0,
    ...items.map((it) => (Number.isFinite(it.value) ? it.value : 0)),
    1
  );

  return h(
    "div",
    {
      className: "nm-bar-list",
      role: "list",
      "aria-label": props.ariaLabel ?? "Lista de barras",
    },
    items.map((item, idx) => {
      const pct = Math.max(0, Math.min(100, (Math.max(0, item.value) / computedMax) * 100));
      const fill = toneToStrokeVar(item.tone);
      return h(
        "div",
        {
          key: item.id ?? `${item.label}-${idx}`,
          className: "nm-bar-list-item",
          role: "listitem",
        },
        h(
          "div",
          { className: "nm-bar-list-head" },
          h(
            "span",
            {
              className: "nm-bar-list-label",
              style: item.leading
                ? { display: "inline-flex", alignItems: "center", gap: "6px", minWidth: 0 }
                : undefined,
            },
            item.leading || null,
            h("span", { style: { overflow: "hidden", textOverflow: "ellipsis" } }, item.label)
          ),
          h(
            "span",
            {
              className: "nm-bar-list-val",
              style: item.secondaryLabel
                ? {
                    display: "inline-flex",
                    alignItems: "baseline",
                    gap: "8px",
                    flexWrap: "wrap",
                    justifyContent: "flex-end",
                  }
                : undefined,
            },
            h("span", null, item.valueLabel ?? String(item.value)),
            item.secondaryLabel
              ? h(
                  "span",
                  {
                    className: "nm-bar-list-secondary",
                    "data-bar-secondary": "true",
                    style: { fontSize: "11px", fontWeight: 400, color: "var(--nm-muted)" },
                  },
                  item.secondaryLabel
                )
              : null
          )
        ),
        h(
          "svg",
          {
            viewBox: "0 0 100 6",
            width: "100%",
            height: 6,
            preserveAspectRatio: "none",
            "aria-hidden": "true",
          },
          h("rect", {
            x: 0,
            y: 0,
            width: 100,
            height: 6,
            rx: 3,
            fill: "var(--nm-surface)",
          }),
          h("rect", {
            x: 0,
            y: 0,
            width: Number(pct.toFixed(2)),
            height: 6,
            rx: 3,
            fill,
          })
        )
      );
    })
  );
}
