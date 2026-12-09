// ─────────────────────────────────────────────────────────────────────────────
// NEXUSMIND GATEWAY v3 — BOTÕES DE AÇÃO POR ÍCONE (T167)
// - Usa `ctx.ui.IconButton` (e `ctx.ui.Tooltip`) do host Buzz quando disponíveis,
//   sem passar `className` ou `style` arbitrários ao componente do host (`pluginProps`).
// - Fallback nativo 100% em tokens CSS (`--nm-*`) com alvo >= 28 px, ícone 16 px,
//   `aria-label`, tooltip, estado ativo visível e anel de foco por teclado.
// ─────────────────────────────────────────────────────────────────────────────

export type IconActionKind = "test" | "qualify" | "auto" | "vip" | "block" | "power" | "pin" | "apply";

export interface IconActionProps {
  kind: IconActionKind;
  "aria-label": string;
  title?: string;
  active?: boolean;
  disabled?: boolean;
  destructive?: boolean;
  busy?: boolean;
  onClick?: () => void;
  hostUI?: {
    IconButton?: (props: Record<string, any>) => any;
    Tooltip?: (props: Record<string, any>) => any;
  } | null;
  dataAttrs?: Record<string, string | undefined>;
}

export const ICON_ACTION_CSS = `
[data-nexusmind-root="true"] .nm-icon-action {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  min-width: 28px;
  min-height: 28px;
  padding: 0;
  border-radius: 8px;
  border: 1px solid transparent;
  background: transparent;
  color: var(--nm-fg-secondary);
  cursor: pointer;
  flex-shrink: 0;
  transition: background 0.12s ease, color 0.12s ease, border-color 0.12s ease, opacity 0.12s ease;
}

[data-nexusmind-root="true"] .nm-icon-action:hover:not(:disabled) {
  background: var(--nm-surface);
  border-color: var(--nm-border);
  color: var(--nm-fg);
}

[data-nexusmind-root="true"] .nm-icon-action[data-active="true"] {
  background: var(--nm-primary-soft);
  border-color: var(--nm-primary-border);
  color: var(--nm-primary-text);
}

[data-nexusmind-root="true"] .nm-icon-action[data-destructive="true"]:hover:not(:disabled) {
  background: var(--nm-danger-soft);
  border-color: var(--nm-danger-border);
  color: var(--nm-danger);
}

[data-nexusmind-root="true"] .nm-icon-action[data-destructive="true"][data-active="true"] {
  background: var(--nm-danger-soft);
  border-color: var(--nm-danger-border);
  color: var(--nm-danger);
}

[data-nexusmind-root="true"] .nm-icon-action:focus-visible {
  outline: 2px solid var(--nm-primary, var(--affordance-accent-prominent));
  outline-offset: 2px;
}

[data-nexusmind-root="true"] .nm-icon-action:disabled {
  opacity: 0.42;
  cursor: not-allowed;
}

[data-nexusmind-root="true"] .nm-icon-action-group {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  padding: 2px;
  border-radius: 9px;
  background: var(--nm-inset);
  border: 1px solid var(--nm-border);
  flex-shrink: 0;
}

[data-nexusmind-root="true"] .nm-icon-action-group .nm-icon-action {
  width: 28px;
  height: 28px;
  border-radius: 7px;
}

[data-nexusmind-root="true"] .nm-icon-action-bar {
  display: inline-flex;
  align-items: center;
  justify-content: flex-end;
  gap: 4px;
  flex-wrap: nowrap;
  flex-shrink: 0;
}
`;

export function renderActionGlyphSvg(React: any, kind: IconActionKind, size: number = 16) {
  const h = React.createElement;
  const base = {
    viewBox: "0 0 24 24",
    width: size,
    height: size,
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.75,
    strokeLinecap: "round",
    strokeLinejoin: "round",
    "aria-hidden": "true",
    focusable: "false",
    style: { display: "block", flexShrink: 0 },
  };

  switch (kind) {
    case "test":
      return h(
        "svg",
        base,
        h("polyline", { points: "22 12 18 12 15 21 9 3 6 12 2 12" })
      );
    case "qualify":
      return h(
        "svg",
        base,
        h("path", {
          d: "m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z",
        })
      );
    case "auto":
      return h(
        "svg",
        base,
        h("circle", { cx: 12, cy: 12, r: 3 }),
        h("path", {
          d: "M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.78 1 1.51 1H21a2 2 0 1 1 0 4h-.09c-.73 0-1.25.4-1.51 1z",
        })
      );
    case "vip":
      return h(
        "svg",
        base,
        h("path", { d: "M3 18h18l-1.5-9-4.5 4-3-6-3 6-4.5-4L3 18z" })
      );
    case "block":
      return h(
        "svg",
        base,
        h("circle", { cx: 12, cy: 12, r: 9 }),
        h("line", { x1: 5.6, y1: 5.6, x2: 18.4, y2: 18.4 })
      );
    case "pin":
      return h(
        "svg",
        base,
        h("line", { x1: 12, y1: 17, x2: 12, y2: 22 }),
        h("path", { d: "M5 17h14v-1.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V6h1a2 2 0 0 0 0-4H8a2 2 0 0 0 0 4h1v4.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24Z" })
      );
    case "apply":
      return h(
        "svg",
        base,
        h("polyline", { points: "20 6 9 17 4 12" })
      );
    case "power":
    default:
      return h(
        "svg",
        base,
        h("path", { d: "M18.36 6.64a9 9 0 1 1-12.73 0" }),
        h("line", { x1: 12, y1: 2, x2: 12, y2: 12 })
      );
  }
}

export function renderIconAction(React: any, props: IconActionProps) {
  const h = React.createElement;
  const label = props["aria-label"];
  const tooltipText = props.title || label;
  const iconEl = renderActionGlyphSvg(React, props.kind, 16);
  const HostIconButton = props.hostUI?.IconButton;
  const HostTooltip = props.hostUI?.Tooltip;

  let buttonNode: any;
  if (typeof HostIconButton === "function") {
    const variant = props.destructive
      ? "destructive-quiet"
      : props.active
      ? "tint"
      : "bare";
    buttonNode = h(HostIconButton, {
      "aria-label": label,
      "aria-pressed": props.active !== undefined ? (props.active ? "true" : "false") : undefined,
      icon: iconEl,
      variant,
      size: "xs",
      shape: "control",
      disabled: Boolean(props.disabled || props.busy),
      title: tooltipText,
      onClick: props.onClick,
      ...(props.dataAttrs || {}),
    });
  } else {
    buttonNode = h(
      "button",
      {
        type: "button",
        className: "nm-icon-action",
        "aria-label": label,
        "aria-pressed": props.active !== undefined ? (props.active ? "true" : "false") : undefined,
        "data-active": props.active ? "true" : "false",
        "data-destructive": props.destructive ? "true" : undefined,
        "data-busy": props.busy ? "true" : undefined,
        "data-icon-action": props.kind,
        title: tooltipText,
        disabled: Boolean(props.disabled || props.busy),
        onClick: props.onClick,
        ...(props.dataAttrs || {}),
      },
      iconEl
    );
  }

  if (typeof HostTooltip === "function" && tooltipText) {
    return h(HostTooltip, { content: tooltipText }, buttonNode);
  }

  return buttonNode;
}

export function renderIconActionGroup(
  React: any,
  label: string,
  children: any[]
) {
  const h = React.createElement;
  return h(
    "div",
    {
      className: "nm-icon-action-group",
      role: "group",
      "aria-label": label,
    },
    ...children
  );
}

export function createIconActionComponent(React: any) {
  return function IconAction(props: IconActionProps) {
    return renderIconAction(React, props);
  };
}
