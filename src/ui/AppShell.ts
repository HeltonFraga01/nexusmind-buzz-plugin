import type { HostUIRegistry, HostUITabItem } from "./host-ui";

export type GatewayHealthState = "ok" | "degraded" | "down" | "checking";

export interface GatewayHealthInfo {
  state: GatewayHealthState;
  label: string;
  tone: "ok" | "warn" | "danger" | "neutral";
  title?: string;
}

export interface DeriveGatewayHealthInput {
  routerHealth?: { ok?: boolean; status?: string; openCircuits?: number } | null;
  monitorHealth?: string | null;
  profileStatus?: "idle" | "loading" | "live" | "stale" | "error" | "empty";
  dashboardStatus?: "idle" | "loading" | "live" | "stale" | "error" | "empty";
  modelsCount?: number;
  hasError?: boolean;
}

export function deriveGatewayHealth(input: DeriveGatewayHealthInput = {}): GatewayHealthInfo {
  const monitor = String(input.monitorHealth || "").trim().toLowerCase();
  const router = input.routerHealth;
  const prof = input.profileStatus;
  const dash = input.dashboardStatus;
  const modelsCount = Number(input.modelsCount || 0);

  if (monitor === "critical" || monitor === "down" || monitor === "outage") {
    return { state: "down", label: "Fora do ar", tone: "danger", title: "Monitor de canais em estado crítico" };
  }
  if (router && router.ok === false && prof !== "live" && dash !== "live") {
    return { state: "down", label: "Fora do ar", tone: "danger", title: "Roteador local indisponível" };
  }
  if ((prof === "error" && dash === "error") || (input.hasError && prof !== "live" && dash !== "live" && modelsCount === 0)) {
    return { state: "down", label: "Fora do ar", tone: "danger", title: "Gateway sem resposta" };
  }

  if (
    monitor === "warning" ||
    monitor === "degraded" ||
    (router && typeof router.openCircuits === "number" && router.openCircuits > 0) ||
    prof === "stale" ||
    dash === "stale" ||
    prof === "error" ||
    dash === "error" ||
    input.hasError
  ) {
    return { state: "degraded", label: "Instável", tone: "warn", title: "Alguns canais ou dados estão degradados" };
  }

  if (
    monitor === "healthy" ||
    monitor === "ok" ||
    router?.ok === true ||
    prof === "live" ||
    dash === "live" ||
    modelsCount > 0
  ) {
    return { state: "ok", label: "Gateway no ar", tone: "ok", title: "Gateway operacional" };
  }

  return { state: "checking", label: "Verificando", tone: "neutral", title: "Consultando estado do gateway" };
}

export function renderGatewayHealthPill(React: any, health: GatewayHealthInfo) {
  const h = React.createElement;
  return h(
    "span",
    {
      className: "nm-health-pill",
      "data-health": health.state,
      "data-tone": health.tone,
      title: health.title || health.label,
    },
    h("i", { className: "nm-led", "data-tone": health.tone, "aria-hidden": "true" }),
    h("span", null, health.label)
  );
}

export function renderNexusMindLogo(
  React: any,
  opts: { size?: number; className?: string } = {}
) {
  const h = React.createElement;
  const size = opts.size ?? 16;
  return h(
    "svg",
    {
      className: opts.className ? `nm-brand-svg ${opts.className}` : "nm-brand-svg",
      viewBox: "0 0 24 24",
      width: size,
      height: size,
      fill: "none",
      stroke: "currentColor",
      strokeWidth: 2,
      strokeLinecap: "round",
      strokeLinejoin: "round",
      "aria-hidden": "true",
      "data-nm-brand-logo": "true",
    },
    h("path", { d: "M5 18V6l14 12V6" }),
    h("circle", { cx: 5, cy: 6, r: 1.6, fill: "currentColor", stroke: "none" }),
    h("circle", { cx: 19, cy: 18, r: 1.6, fill: "currentColor", stroke: "none" })
  );
}

export interface AppShellTab<Value extends string = string> {
  id: Value;
  label: string;
  count?: number | string;
  disabled?: boolean;
}

export interface AppShellProps<Value extends string = string> {
  title: string;
  icon?: any;
  statusBadge?: any;
  tabs: readonly AppShellTab<Value>[];
  activeTab: Value;
  onTabChange: (tab: Value) => void;
  tabVariant?: "navigation" | "segmented";
  tabsStyle?: "v3" | "host";
  headerStyle?: "v3" | "host";
  headerVariant?: "default" | "compact" | "card";
  navLabel?: string;
  actions?: any;
  banner?: any;
  children?: any;
  hostUI?: HostUIRegistry | null;
}

export function renderAppShell<Value extends string = string>(React: any, props: AppShellProps<Value>) {
  const h = React.createElement;
  const HostPanelHeader = props.hostUI?.PanelHeader;
  const HostTabs = props.hostUI?.Tabs;
  const tabVariant = props.tabVariant ?? "segmented";
  const useHostHeader = typeof HostPanelHeader === "function" && props.headerStyle !== "v3";
  const useHostTabs = typeof HostTabs === "function" && props.tabsStyle !== "v3";

  const tabsItems: HostUITabItem<Value>[] = props.tabs.map((t) => ({
    value: t.id,
    label: t.count !== undefined && t.count !== null && t.count !== "" ? `${t.label} (${t.count})` : t.label,
    disabled: t.disabled,
  }));

  const navigationNode = useHostTabs
    ? h(HostTabs, {
        value: props.activeTab,
        items: tabsItems,
        label: props.navLabel ?? props.title,
        onValueChange: props.onTabChange,
        variant: tabVariant,
      })
    : h(
        "nav",
        {
          className: "nm-tabs",
          role: "tablist",
          "aria-label": props.navLabel ?? props.title,
          "data-variant": tabVariant,
        },
        props.tabs.map((tab) => {
          const active = props.activeTab === tab.id;
          const hasCount = tab.count !== undefined && tab.count !== null && tab.count !== "";
          return h(
            "button",
            {
              key: tab.id,
              type: "button",
              role: "tab",
              "aria-selected": active ? "true" : "false",
              className: "nm-tab",
              "data-active": active ? "true" : "false",
              disabled: Boolean(tab.disabled),
              onClick: () => props.onTabChange(tab.id),
            },
            tab.label,
            hasCount ? h("span", { className: "nm-tab-count nm-num" }, String(tab.count)) : null
          );
        })
      );

  const titleNode = h(
    "span",
    { className: "nm-brand", "data-nm-brand": "true" },
    props.icon ? h("span", { className: "nm-brand-mark", "aria-hidden": "true" }, props.icon) : null,
    h("span", { className: "nm-shell-title" }, props.title),
    props.statusBadge ?? null
  );

  // T160/T207: com headerStyle="v3", renderiza cabeçalho próprio (tokens do host)
  // para garantir logo + "NexusMind" + saúde sempre visíveis à esquerda ao lado das ações.
  const headerNode = useHostHeader
    ? h(HostPanelHeader, {
        title: titleNode,
        actions: props.actions,
        variant: props.headerVariant ?? "default",
      })
    : h(
        "header",
        {
          className: "nm-shell-header nm-top",
          "data-shell-mode": props.headerStyle === "v3" ? "v3" : "fallback",
          "data-nm-header": "true",
        },
        h(
          "div",
          { className: "nm-brand", "data-nm-brand": "true" },
          props.icon ? h("span", { className: "nm-brand-mark", "aria-hidden": "true" }, props.icon) : null,
          h("h1", { className: "nm-shell-title" }, props.title),
          props.statusBadge ?? null
        ),
        props.actions ? h("div", { className: "nm-shell-actions" }, props.actions) : null
      );

  const navWrapNode = useHostTabs
    ? h("div", { className: "nm-shell-nav-wrap" }, navigationNode)
    : navigationNode;

  return h(
    "div",
    {
      className: "nm-shell",
      "data-host-ui-header": useHostHeader ? "true" : "false",
      "data-host-ui-tabs": useHostTabs ? "true" : "false",
    },
    headerNode,
    navWrapNode,
    props.banner ?? null,
    h("div", { className: "nm-shell-body" }, props.children)
  );
}
