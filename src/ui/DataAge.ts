import type { HostUIRegistry } from "./host-ui";

export type DataAgeState = "live" | "stale" | "error";

export interface DataAgeProps {
  source: string;
  updatedAt?: number | string | Date | null;
  state?: DataAgeState;
  nowMs?: number;
  label?: string;
  hostUI?: HostUIRegistry | null;
}

const STATE_LABELS: Record<DataAgeState, string> = {
  live: "ao vivo",
  stale: "desatualizado",
  error: "erro",
};

export function toEpochMs(value?: number | string | Date | null): number | null {
  if (value === null || value === undefined) return null;
  if (value instanceof Date) {
    const t = value.getTime();
    return Number.isFinite(t) ? t : null;
  }
  if (typeof value === "number") {
    if (!Number.isFinite(value)) return null;
    // Se vier em segundos Unix (< 10^12), converte para ms
    return value < 1e12 ? value * 1000 : value;
  }
  if (typeof value === "string" && value.trim()) {
    const parsed = Date.parse(value);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

export function formatRelativeAge(updatedAt?: number | string | Date | null, nowMs: number = Date.now()): string {
  const ts = toEpochMs(updatedAt);
  if (ts === null) return "sem leitura";
  const diffSec = Math.max(0, Math.floor((nowMs - ts) / 1000));
  if (diffSec < 5) return "agora";
  if (diffSec < 60) return `há ${diffSec}s`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `há ${diffMin}m`;
  const diffHour = Math.floor(diffMin / 60);
  if (diffHour < 24) return `há ${diffHour}h`;
  const diffDay = Math.floor(diffHour / 24);
  return `há ${diffDay}d`;
}

export function renderDataAge(React: any, props: DataAgeProps) {
  const h = React.createElement;
  const state: DataAgeState = props.state ?? "live";
  const tsMs = toEpochMs(props.updatedAt);
  const HostRelativeTime = props.hostUI?.RelativeTime;

  let ageNode: any;
  if (typeof HostRelativeTime === "function" && tsMs !== null) {
    // Respeita pluginProps: passa apenas timestamp sem className/style customizados
    ageNode = h(HostRelativeTime, { timestamp: tsMs });
  } else {
    ageNode = props.label ?? formatRelativeAge(props.updatedAt, props.nowMs);
  }

  return h(
    "span",
    {
      className: "nm-data-age",
      "data-state": state,
      "data-source": props.source,
      title: `${props.source} · ${STATE_LABELS[state]}`,
    },
    h("span", { className: "nm-data-age-dot", "aria-hidden": "true" }),
    h("span", { className: "nm-data-age-state" }, STATE_LABELS[state]),
    h("span", { "aria-hidden": "true" }, "·"),
    h("span", null, props.source),
    h("span", { "aria-hidden": "true" }, "·"),
    h("span", { className: "nm-num" }, ageNode)
  );
}
