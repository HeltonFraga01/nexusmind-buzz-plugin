export type StatusBorderState = "ok" | "degraded" | "failover" | "idle";

export interface StatusBorderProps {
  status: StatusBorderState;
  pulse?: boolean;
  padding?: string;
  ariaLabel?: string;
  children?: any;
}

export function renderStatusBorder(React: any, props: StatusBorderProps) {
  const h = React.createElement;
  return h(
    "div",
    {
      className: "nm-status-border",
      "data-status": props.status,
      "data-pulse": props.pulse ? "true" : "false",
      role: props.ariaLabel ? "region" : undefined,
      "aria-label": props.ariaLabel,
      style: props.padding ? { padding: props.padding } : undefined,
    },
    props.children
  );
}
