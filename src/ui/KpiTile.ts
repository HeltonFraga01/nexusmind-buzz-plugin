import { renderSparkline, type SparklineProps } from "./Charts";
import { renderDataAge, type DataAgeProps } from "./DataAge";
import type { HostUIRegistry } from "./host-ui";
import type { StatusBorderState } from "./StatusBorder";

export type KpiDeltaTone = "neutral" | "ok" | "warn" | "danger" | "info";

export interface KpiTileProps {
  label: string;
  value: string;
  subtitle?: string;
  delta?: string;
  deltaTone?: KpiDeltaTone;
  dataAge?: Omit<DataAgeProps, "hostUI">;
  sparkline?: SparklineProps;
  status?: StatusBorderState;
  hostUI?: HostUIRegistry | null;
}

export function renderKpiTile(React: any, props: KpiTileProps) {
  const h = React.createElement;
  const className = props.status ? "ui-card nm-kpi-tile nm-status-border" : "ui-card nm-kpi-tile";

  return h(
    "div",
    {
      className,
      "data-status": props.status,
    },
    h(
      "div",
      { className: "nm-kpi-head" },
      h("span", { className: "nm-kpi-label" }, props.label),
      props.delta &&
        h(
          "span",
          {
            className: "nm-kpi-delta",
            "data-tone": props.deltaTone ?? "neutral",
          },
          props.delta
        )
    ),
    h(
      "div",
      { className: "nm-kpi-val-row" },
      h("div", { className: "nm-kpi-val" }, props.value),
      props.sparkline ? renderSparkline(React, props.sparkline) : null
    ),
    props.subtitle ? h("div", { className: "nm-kpi-sub" }, props.subtitle) : null,
    props.dataAge
      ? renderDataAge(React, { ...props.dataAge, hostUI: props.hostUI })
      : null
  );
}
