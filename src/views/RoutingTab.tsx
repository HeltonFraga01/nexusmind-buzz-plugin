import type { Context } from "@buzz/author";
import type { HostUIRegistry, HostUITabItem } from "../ui";

export type RoutingSubsection = "ranking" | "router" | "autopilot";

export interface RoutingSubsectionDef {
  id: RoutingSubsection;
  label: string;
  title: string;
  description: string;
}

export const ROUTING_SUBSECTIONS: readonly RoutingSubsectionDef[] = [
  {
    id: "ranking",
    label: "Ranking",
    title: "Ranking de modelos",
    description: "Compara disponibilidade, latência, custo e qualidade dos modelos disponíveis para escolha automática.",
  },
  {
    id: "router",
    label: "Roteador Local",
    title: "Roteador Local",
    description: "Gerencia os tiers locais, cobertura das APIs, circuit breakers e registros recentes de failover.",
  },
  {
    id: "autopilot",
    label: "Autopiloto & VIP",
    title: "Autopiloto & VIP",
    description: "Controla a troca automática em caso de falha, proteção prioritária dos agentes VIP e quarentenas ativas.",
  },
];

export interface RoutingSubnavProps {
  active: RoutingSubsection;
  onChange: (next: RoutingSubsection) => void;
  quarantinesCount?: number;
  hostUI?: HostUIRegistry | null;
}

export function renderRoutingSubnav(React: any, props: RoutingSubnavProps) {
  const h = React.createElement;
  const HostTabs = props.hostUI?.Tabs;
  const qCount = Number(props.quarantinesCount || 0);

  const items: HostUITabItem<RoutingSubsection>[] = ROUTING_SUBSECTIONS.map((sub) => ({
    value: sub.id,
    label: sub.id === "autopilot" && qCount > 0 ? `${sub.label} (${qCount})` : sub.label,
  }));

  if (typeof HostTabs === "function") {
    return h(
      "div",
      { className: "nm-routing-subnav", "data-testid": "routing-subnav", "data-host-ui-segmented": "true" },
      h(HostTabs, {
        value: props.active,
        items,
        label: "Subseções de Roteamento",
        onValueChange: props.onChange,
        variant: "segmented",
      })
    );
  }

  return h(
    "div",
    {
      className: "nm-routing-subnav",
      "data-testid": "routing-subnav",
      "data-host-ui-segmented": "false",
    },
    h(
      "div",
      {
        className: "nm-segmented",
        role: "tablist",
        "aria-label": "Subseções de Roteamento",
      },
      items.map((item) => {
        const active = props.active === item.value;
        return h(
          "button",
          {
            key: item.value,
            type: "button",
            role: "tab",
            "aria-selected": active ? "true" : "false",
            "data-active": active ? "true" : "false",
            onClick: () => props.onChange(item.value),
          },
          item.label
        );
      })
    )
  );
}

export interface RoutingTabProps {
  hostUI?: HostUIRegistry | null;
  quarantinesCount?: number;
  initialSubsection?: RoutingSubsection;
  rankingElement: any;
  routerElement: any;
  autopilotElement: any;
}

export function createRoutingTabComponent(ctx: Context) {
  const React = ctx.react;
  const h = React.createElement;

  return function RoutingTab(props: RoutingTabProps) {
    const [sub, setSub] = React.useState<RoutingSubsection>(props.initialSubsection ?? "ranking");

    const activeDef =
      ROUTING_SUBSECTIONS.find((item) => item.id === sub) ?? ROUTING_SUBSECTIONS[0];

    const body =
      sub === "router"
        ? props.routerElement
        : sub === "autopilot"
        ? props.autopilotElement
        : props.rankingElement;

    return h(
      "section",
      {
        className: "nm-routing-tab",
        "data-testid": "routing-tab",
        "data-active-subsection": sub,
        style: { display: "flex", flexDirection: "column", gap: "14px" },
      },
      renderRoutingSubnav(React, {
        active: sub,
        onChange: setSub,
        quarantinesCount: props.quarantinesCount,
        hostUI: props.hostUI,
      }),
      h(
        "header",
        {
          className: "nm-routing-sub-header",
          "data-testid": "routing-subsection-header",
          style: { display: "flex", flexDirection: "column", gap: "2px" },
        },
        h(
          "h3",
          {
            "data-testid": "routing-subsection-title",
            style: {
              margin: 0,
              fontSize: "15px",
              fontWeight: 600,
              lineHeight: "20px",
              color: "var(--text-primary, var(--nm-fg))",
            },
          },
          activeDef.title
        ),
        h(
          "p",
          {
            "data-testid": "routing-subsection-description",
            style: {
              margin: 0,
              fontSize: "12.5px",
              lineHeight: "18px",
              color: "var(--text-secondary, var(--nm-muted))",
            },
          },
          activeDef.description
        )
      ),
      body
    );
  };
}
