export type MetricChipTone = "neutral" | "accent" | "ok" | "warn" | "danger" | "info";
export type MetricChipKind = "latency" | "success" | "cost" | "custom";

export interface MetricChipProps {
  kind?: MetricChipKind;
  label: string;
  value: string;
  tone?: MetricChipTone;
  title?: string;
}

export function renderMetricChip(React: any, props: MetricChipProps) {
  const h = React.createElement;
  const kind: MetricChipKind = props.kind ?? "custom";
  const tone: MetricChipTone = props.tone ?? "neutral";
  return h(
    "span",
    {
      className: "nm-metric-chip",
      "data-kind": kind,
      "data-tone": tone,
      title: props.title ?? `${props.label}: ${props.value}`,
    },
    h("span", { className: "nm-metric-chip-label" }, props.label),
    h("span", { className: "nm-metric-chip-val" }, props.value)
  );
}
