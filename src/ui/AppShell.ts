import type { HostUIRegistry, HostUITabItem } from "./host-ui";

export interface AppShellTab<Value extends string = string> {
  id: Value;
  label: string;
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

  const tabsItems: HostUITabItem<Value>[] = props.tabs.map((t) => ({
    value: t.id,
    label: t.label,
    disabled: t.disabled,
  }));

  const navigationNode =
    typeof HostTabs === "function"
      ? h(HostTabs, {
          value: props.activeTab,
          items: tabsItems,
          label: props.navLabel ?? props.title,
          onValueChange: props.onTabChange,
          variant: tabVariant,
        })
      : h(
          "div",
          {
            className: "nm-segmented",
            role: "tablist",
            "aria-label": props.navLabel ?? props.title,
            "data-variant": tabVariant,
          },
          props.tabs.map((tab) => {
            const active = props.activeTab === tab.id;
            return h(
              "button",
              {
                key: tab.id,
                type: "button",
                role: "tab",
                "aria-selected": active ? "true" : "false",
                className: "nm-seg-btn",
                "data-active": active ? "true" : "false",
                disabled: Boolean(tab.disabled),
                onClick: () => props.onTabChange(tab.id),
              },
              tab.label
            );
          })
        );

  const titleNode = props.statusBadge
    ? h(
        "span",
        { className: "nm-shell-title-group" },
        h("span", { className: "nm-shell-title" }, props.title),
        props.statusBadge
      )
    : props.title;

  const headerNode =
    typeof HostPanelHeader === "function"
      ? h(HostPanelHeader, {
          title: titleNode,
          icon: props.icon,
          navigation: navigationNode,
          actions: props.actions,
          variant: props.headerVariant ?? "default",
        })
      : h(
          "header",
          { className: "nm-shell-header", "data-shell-mode": "fallback" },
          h(
            "div",
            { className: "nm-shell-header-row" },
            h(
              "div",
              { className: "nm-shell-title-group" },
              props.icon ? h("span", { className: "nm-brand-icon" }, props.icon) : null,
              h("h1", { className: "nm-shell-title" }, props.title),
              props.statusBadge ?? null,
              h("div", { className: "nm-shell-nav-wrap" }, navigationNode)
            ),
            props.actions ? h("div", { className: "nm-shell-actions" }, props.actions) : null
          )
        );

  return h(
    "div",
    {
      className: "nm-shell",
      "data-host-ui-header": typeof HostPanelHeader === "function" ? "true" : "false",
      "data-host-ui-tabs": typeof HostTabs === "function" ? "true" : "false",
    },
    headerNode,
    props.banner ?? null,
    h("div", { className: "nm-shell-body" }, props.children)
  );
}
