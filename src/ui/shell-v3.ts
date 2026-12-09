import type { AppShellTab } from "./AppShell";

const NEXUSMIND_PORTAL_ORIGIN = "https://nexusmind.digital";
export const NEXUSMIND_RECHARGE_URL = `${NEXUSMIND_PORTAL_ORIGIN}/redeem`;

export type WorkspaceSection =
  | "overview"
  | "usage"
  | "models"
  | "routing"
  | "quality"
  | "agents"
  | "showcase";

export const DEFAULT_WORKSPACE_SECTION: WorkspaceSection = "overview";

export function formatUsdPtBr(value: number): string {
  const safe = Number.isFinite(value) ? value : 0;
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
    .format(safe)
    .replace(/\u00a0/g, " ");
}

export function buildV3ShellTabs(opts: {
  activeModelsCount?: number;
  agentsCount?: number;
  devShowcaseEnabled?: boolean;
} = {}): AppShellTab<WorkspaceSection>[] {
  const activeModelsCount = Number(opts.activeModelsCount || 0);
  const agentsCount = Number(opts.agentsCount || 0);
  return [
    { id: "overview", label: "Visão geral" },
    { id: "usage", label: "Uso" },
    { id: "models", label: "Modelos", count: activeModelsCount > 0 ? activeModelsCount : undefined },
    { id: "routing", label: "Roteamento" },
    { id: "quality", label: "Qualidade" },
    { id: "agents", label: "Agentes", count: agentsCount > 0 ? agentsCount : undefined },
    ...(opts.devShowcaseEnabled ? [{ id: "showcase" as WorkspaceSection, label: "Vitrine (dev)" }] : []),
  ];
}
