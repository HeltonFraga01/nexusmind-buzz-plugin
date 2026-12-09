import type { Context } from "@buzz/author";
import { renderEmptyState, type HostUIRegistry } from "../ui";

export interface OverviewTabProps {
  hostUI?: HostUIRegistry | null;
  onNavigate?: (section: "usage" | "models" | "routing" | "quality" | "agents") => void;
}

export function renderOverviewStub(React: any, props: OverviewTabProps = {}) {
  const h = React.createElement;
  return h(
    "section",
    {
      className: "nm-overview-stub",
      "data-testid": "overview-tab",
      "aria-label": "Visão geral",
    },
    renderEmptyState(React, {
      title: "Em construção",
      description:
        "A Visão geral reunirá saldo disponível, consumo recente, grupos de saldo e saúde do gateway em uma leitura única.",
      hostUI: props.hostUI,
    })
  );
}

export function createOverviewTabComponent(ctx: Context) {
  const React = ctx.react;
  return function OverviewTab(props: OverviewTabProps) {
    return renderOverviewStub(React, props);
  };
}
