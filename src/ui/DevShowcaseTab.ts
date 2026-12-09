import { renderAreaChart, renderBarList, renderSparkline } from "./Charts";
import { renderDataAge, type DataAgeState } from "./DataAge";
import { renderEmptyState } from "./EmptyState";
import { HOST_UI_AUDIT, getAvailableHostUINames, type HostUIRegistry } from "./host-ui";
import { renderKpiTile } from "./KpiTile";
import { renderMetricChip } from "./MetricChip";
import { renderSkeleton } from "./Skeleton";
import { renderStatusBorder, type StatusBorderState } from "./StatusBorder";

export const DEV_SHOWCASE_STORAGE_KEY = "nexusmind_dev_showcase";

export function isDevShowcaseEnabled(win?: {
  location?: { search?: string; hash?: string };
  localStorage?: { getItem?: (k: string) => string | null };
}): boolean {
  const target: any = win ?? (typeof window !== "undefined" ? window : null);
  if (!target) return false;
  try {
    const search = String(target.location?.search || "");
    const hash = String(target.location?.hash || "");
    if (/(?:^|[?&])dev(?:=1|=true|&|$)/i.test(search)) return true;
    if (/(?:[?&]|#.*(?:[?&]|\/))dev(?:=1|=true|&|$)/i.test(hash)) return true;
  } catch {}
  try {
    if (target.localStorage?.getItem?.(DEV_SHOWCASE_STORAGE_KEY) === "1") return true;
  } catch {}
  return false;
}

// Dados sintéticos EXPLICITAMENTE rotulados como exemplo (nunca apresentados como métricas reais).
const EXAMPLE_SPARKLINE_SERIES = Object.freeze([180, 210, 195, 160, 172, 154, 148]);
const EXAMPLE_AREA_POINTS = Object.freeze([
  { label: "Ex. T-5", value: 42 },
  { label: "Ex. T-4", value: 58 },
  { label: "Ex. T-3", value: 51 },
  { label: "Ex. T-2", value: 74 },
  { label: "Ex. T-1", value: 68 },
  { label: "Ex. T0", value: 82 },
]);
const EXAMPLE_BAR_ITEMS = Object.freeze([
  { id: "ex-1", label: "Modelo Exemplo A (ilustrativo)", value: 86, valueLabel: "86% (exemplo)", tone: "ok" as const },
  { id: "ex-2", label: "Modelo Exemplo B (ilustrativo)", value: 64, valueLabel: "64% (exemplo)", tone: "accent" as const },
  { id: "ex-3", label: "Modelo Exemplo C (ilustrativo)", value: 38, valueLabel: "38% (exemplo)", tone: "warn" as const },
]);

export interface DevShowcaseTabProps {
  hostUI?: HostUIRegistry | null;
  nowMs?: number;
}

export function createDevShowcaseTabComponent(React: any) {
  const h = React.createElement;

  return function DevShowcaseTab(props: DevShowcaseTabProps) {
    const [demoAgeState, setDemoAgeState] = React.useState("live" as DataAgeState);
    const [demoStatus, setDemoStatus] = React.useState("ok" as StatusBorderState);
    const [showSkeleton, setShowSkeleton] = React.useState(false);

    const nowMs = props.nowMs ?? Date.now();
    const ageOffsetMs = demoAgeState === "live" ? 12_000 : demoAgeState === "stale" ? 9 * 60_000 : 45 * 60_000;
    const sampleTimestamp = nowMs - ageOffsetMs;
    const hostNames = getAvailableHostUINames(props.hostUI ?? null);

    return h(
      "div",
      { className: "nm-shell-body", "data-dev-showcase": "true" },

      // Banner explícito de dados de exemplo
      h(
        "div",
        { className: "nm-showcase-banner", role: "note" },
        h(
          "div",
          null,
          h("strong", null, "Vitrine Dev (Design System Nativo Buzz 1.0.14) — "),
          h(
            "span",
            null,
            "Todos os valores abaixo são dados de exemplo ilustrativos para validação visual; nenhuma métrica real de conta ou gateway é exibida aqui."
          )
        ),
        h(
          "div",
          { style: { display: "flex", gap: "6px", flexWrap: "wrap", alignItems: "center" } },
          (["live", "stale", "error"] as DataAgeState[]).map((st) =>
            h(
              "button",
              {
                key: st,
                type: "button",
                className: "nm-btn",
                "data-variant": demoAgeState === st ? "primary" : undefined,
                onClick: () => setDemoAgeState(st),
              },
              `DataAge: ${st}`
            )
          ),
          h(
            "button",
            {
              type: "button",
              className: "nm-btn",
              "data-variant": showSkeleton ? "soft" : undefined,
              onClick: () => setShowSkeleton((v: boolean) => !v),
            },
            showSkeleton ? "Mostrar conteúdo" : "Simular Skeleton"
          )
        )
      ),

      // 1. KpiTiles + Sparkline + DataAge (Exemplo)
      showSkeleton
        ? h(
            "div",
            { className: "nm-kpi-grid" },
            [0, 1, 2].map((idx) =>
              h(
                "div",
                { key: idx, className: "ui-card-pad" },
                renderSkeleton(React, { count: 3, height: 14, gap: 10 })
              )
            )
          )
        : h(
            "div",
            { className: "nm-kpi-grid" },
            renderKpiTile(React, {
              label: "EXEMPLO · LATÊNCIA P50",
              value: "148 ms",
              delta: "-12% (ex.)",
              deltaTone: "ok",
              subtitle: "Dado ilustrativo de demonstração",
              sparkline: { values: EXAMPLE_SPARKLINE_SERIES, tone: "ok", ariaLabel: "Sparkline de exemplo" },
              dataAge: { source: "exemplo", updatedAt: sampleTimestamp, state: demoAgeState, nowMs },
              status: "ok",
              hostUI: props.hostUI,
            }),
            renderKpiTile(React, {
              label: "EXEMPLO · TAXA DE SUCESSO",
              value: "98.4%",
              delta: "estável (ex.)",
              deltaTone: "info",
              subtitle: "Dado ilustrativo de demonstração",
              sparkline: { values: [96, 97, 98, 97.5, 98.4], tone: "info", ariaLabel: "Sparkline de exemplo" },
              dataAge: { source: "exemplo", updatedAt: sampleTimestamp, state: demoAgeState, nowMs },
              status: "degraded",
              hostUI: props.hostUI,
            }),
            renderKpiTile(React, {
              label: "EXEMPLO · CUSTO ESTIMADO",
              value: "$0.0042",
              delta: "amostra",
              deltaTone: "warn",
              subtitle: "Dado ilustrativo de demonstração",
              sparkline: { values: [50, 48, 45, 44, 42], tone: "accent", ariaLabel: "Sparkline de exemplo" },
              dataAge: { source: "exemplo", updatedAt: sampleTimestamp, state: demoAgeState, nowMs },
              status: "failover",
              hostUI: props.hostUI,
            })
          ),

      // 2. MetricChips + StatusBorder (Hermes LED)
      h(
        "div",
        { className: "nm-showcase-grid" },
        renderStatusBorder(React, {
          status: demoStatus,
          pulse: demoStatus === "failover",
          padding: "14px 16px",
          ariaLabel: "Exemplo StatusBorder",
          children: h(
            "div",
            { style: { display: "flex", flexDirection: "column", gap: "10px" } },
            h(
              "div",
              { style: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px", flexWrap: "wrap" } },
              h("span", { className: "nm-kpi-label" }, `EXEMPLO · STATUSBORDER (${demoStatus})`),
              h(
                "div",
                { style: { display: "flex", gap: "4px", flexWrap: "wrap" } },
                (["ok", "degraded", "failover", "idle"] as StatusBorderState[]).map((st) =>
                  h(
                    "button",
                    {
                      key: st,
                      type: "button",
                      className: "nm-seg-btn",
                      "data-active": demoStatus === st ? "true" : "false",
                      onClick: () => setDemoStatus(st),
                    },
                    st
                  )
                )
              )
            ),
            h(
              "div",
              { style: { display: "flex", gap: "6px", flexWrap: "wrap" } },
              renderMetricChip(React, { kind: "latency", label: "Latência (ex.)", value: "148ms", tone: "ok" }),
              renderMetricChip(React, { kind: "success", label: "Sucesso (ex.)", value: "98.4%", tone: "info" }),
              renderMetricChip(React, { kind: "cost", label: "Custo (ex.)", value: "$0.004", tone: "warn" }),
              renderMetricChip(React, { kind: "custom", label: "Fallback (ex.)", value: "1 hop", tone: "danger" })
            ),
            renderDataAge(React, {
              source: "vitrine-exemplo",
              updatedAt: sampleTimestamp,
              state: demoAgeState,
              nowMs,
              hostUI: props.hostUI,
            })
          ),
        }),

        // 3. AreaChart SVG puro
        h(
          "div",
          { className: "ui-card-pad", style: { display: "flex", flexDirection: "column", gap: "10px" } },
          h("span", { className: "nm-kpi-label" }, "EXEMPLO · AREACHART (SVG PURO)"),
          renderAreaChart(React, {
            points: EXAMPLE_AREA_POINTS,
            tone: "accent",
            formatValue: (v) => `${v} (ex.)`,
            ariaLabel: "Gráfico de área de exemplo",
          })
        ),

        // 4. BarList SVG puro
        h(
          "div",
          { className: "ui-card-pad", style: { display: "flex", flexDirection: "column", gap: "10px" } },
          h("span", { className: "nm-kpi-label" }, "EXEMPLO · BARLIST (SVG PURO)"),
          renderBarList(React, {
            items: EXAMPLE_BAR_ITEMS,
            maxValue: 100,
            ariaLabel: "Lista de barras de exemplo",
          })
        )
      ),

      // 5. EmptyState + Inventário real de ctx.ui
      h(
        "div",
        { className: "nm-showcase-grid" },
        renderEmptyState(React, {
          title: "Exemplo de EmptyState",
          description: "Quando ctx.ui.EmptyState existir no host, delega automaticamente; senão usa este fallback nativo.",
          action: h(
            "button",
            { type: "button", className: "nm-btn", "data-variant": "soft", onClick: () => setDemoStatus("ok") },
            "Ação de exemplo"
          ),
          hostUI: props.hostUI,
        }),
        h(
          "div",
          { className: "ui-card-pad", style: { display: "flex", flexDirection: "column", gap: "8px", fontSize: "12px" } },
          h("span", { className: "nm-kpi-label" }, "AUDITORIA RUNTIME · CTX.UI"),
          h(
            "div",
            { className: "nm-kpi-sub" },
            `Pacote @buzz/author: ${HOST_UI_AUDIT.packageVersion} · ctx.ui em runtime: ${
              hostNames.length > 0 ? hostNames.join(", ") : "ausente (usando fallback nativo)"
            }`
          ),
          h(
            "div",
            { className: "nm-kpi-sub" },
            `Design System no pacote (${HOST_UI_AUDIT.existsInBuzzAuthorDesignSystem.length}): PanelHeader, Tabs, EmptyState, Button, InlineChip, Tooltip...`
          )
        )
      )
    );
  };
}
