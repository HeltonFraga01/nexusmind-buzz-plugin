import type { HostUIRegistry } from "./host-ui";

export interface EmptyStateProps {
  title: string;
  description?: string;
  icon?: any;
  action?: any;
  level?: 3 | 4;
  hostUI?: HostUIRegistry | null;
}

export function renderEmptyState(React: any, props: EmptyStateProps) {
  const h = React.createElement;
  const HostEmptyState = props.hostUI?.EmptyState;

  if (typeof HostEmptyState === "function") {
    // Passa apenas as props oficiais do contrato EmptyState do @buzz/author
    return h(HostEmptyState, {
      icon: props.icon,
      title: props.title,
      description: props.description,
      action: props.action,
      level: props.level ?? 3,
    });
  }

  const HeadingTag = props.level === 4 ? "h4" : "h3";
  return h(
    "div",
    { className: "nm-empty-state", role: "status" },
    props.icon ? h("div", { className: "nm-empty-icon", "aria-hidden": "true" }, props.icon) : null,
    h(HeadingTag, { className: "nm-empty-title" }, props.title),
    props.description ? h("p", { className: "nm-empty-desc" }, props.description) : null,
    props.action ? h("div", null, props.action) : null
  );
}
