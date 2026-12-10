// T207 — Marca NexusMind no cabeçalho e barras horizontais unificadas com o acabamento da home
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

import * as mod from "./plugin.js";

function createStubReact() {
  return {
    Fragment: Symbol.for("react.fragment"),
    createElement(type, props, ...children) {
      return {
        type,
        props: {
          ...(props || {}),
          children: children.length === 1 ? children[0] : children,
        },
      };
    },
    useState(init) {
      const val = typeof init === "function" ? init() : init;
      return [val, () => {}];
    },
    useMemo(fn) {
      return fn();
    },
    useCallback(fn) {
      return fn;
    },
    useEffect() {},
    useRef(val) {
      return { current: val };
    },
  };
}

function collectNodes(node, out = []) {
  if (!node || typeof node !== "object") return out;
  if (Array.isArray(node)) {
    for (const item of node) collectNodes(item, out);
    return out;
  }
  out.push(node);
  if (typeof node.type === "function") {
    try {
      const rendered = node.type(node.props || {});
      collectNodes(rendered, out);
    } catch {}
  }
  const ch = node.props?.children;
  if (Array.isArray(ch)) {
    for (const c of ch) collectNodes(c, out);
  } else if (ch && typeof ch === "object") {
    collectNodes(ch, out);
  }
  return out;
}

function collectText(node, out = []) {
  if (node === null || node === undefined || typeof node === "boolean") return out;
  if (typeof node === "string" || typeof node === "number") {
    out.push(String(node));
    return out;
  }
  if (Array.isArray(node)) {
    for (const item of node) collectText(item, out);
    return out;
  }
  if (typeof node === "object") {
    if (typeof node.type === "function") {
      try {
        collectText(node.type(node.props || {}), out);
      } catch {}
    }
    collectText(node.props?.children, out);
  }
  return out;
}

test("T207: renderNexusMindLogo emite o monograma oficial em SVG usando currentColor", () => {
  const React = createStubReact();
  const logo = mod.renderNexusMindLogo(React, { size: 16 });
  assert.equal(logo.type, "svg");
  assert.equal(logo.props["data-nm-brand-logo"], "true");
  assert.equal(logo.props.stroke, "currentColor");
  assert.equal(logo.props.width, 16);
  assert.equal(logo.props.height, 16);
  const nodes = collectNodes(logo);
  assert.ok(nodes.some((n) => n.type === "path" && n.props?.d === "M5 18V6l14 12V6"));
  assert.equal(nodes.filter((n) => n.type === "circle").length, 2);
});

test("T207: AppShell com headerStyle='v3' exibe marca NexusMind à esquerda mesmo com PanelHeader do host", () => {
  const React = createStubReact();
  const h = React.createElement;
  let hostHeaderCalled = false;
  const FakeHostPanelHeader = (p) => {
    hostHeaderCalled = true;
    return h("div", { "data-fake-host-header": "true" }, p.actions);
  };

  const tree = mod.renderAppShell(React, {
    title: "NexusMind",
    icon: mod.renderNexusMindLogo(React, { size: 16 }),
    statusBadge: mod.renderGatewayHealthPill(React, { state: "ok", label: "Gateway no ar", tone: "ok" }),
    tabs: mod.buildV3ShellTabs({ activeModelsCount: 12, agentsCount: 4 }),
    activeTab: "overview",
    onTabChange: () => {},
    tabsStyle: "v3",
    headerStyle: "v3",
    actions: h(
      "div",
      { className: "nm-shell-actions" },
      h("span", { className: "nm-account" }, "conta@teste.dev"),
      h("button", { type: "button", className: "nm-btn" }, "Recarregar saldo"),
      h("button", { type: "button", className: "nm-btn", "data-variant": "primary" }, "Sincronizar modelos")
    ),
    hostUI: { PanelHeader: FakeHostPanelHeader },
    children: h("div", null, "conteúdo"),
  });

  assert.equal(hostHeaderCalled, false, "headerStyle='v3' não deve delegar ao PanelHeader que omite a marca");
  const nodes = collectNodes(tree);
  const header = nodes.find((n) => n.type === "header" && n.props?.["data-nm-header"] === "true");
  assert.ok(header, "deve renderizar <header data-nm-header='true'>");
  assert.equal(header.props["data-shell-mode"], "v3");

  const brand = nodes.find((n) => n.props?.["data-nm-brand"] === "true");
  assert.ok(brand, "bloco de marca deve existir no cabeçalho");
  assert.ok(nodes.some((n) => n.props?.["data-nm-brand-logo"] === "true"), "logo SVG deve estar presente");

  const txt = collectText(header).join(" ");
  assert.ok(txt.includes("NexusMind"), "título NexusMind deve aparecer no cabeçalho");
  assert.ok(txt.includes("Gateway no ar"), "pílula de saúde deve aparecer ao lado da marca");
  assert.ok(txt.includes("Recarregar saldo"), "botão Recarregar saldo deve estar alinhado no cabeçalho");
  assert.ok(txt.includes("Sincronizar modelos"), "botão Sincronizar modelos deve estar alinhado no cabeçalho");
});

test("T207: renderHorizontalBar e renderBarList usam barra em pílula CSS sem SVG esticado (sem ponta de lança)", () => {
  const React = createStubReact();

  assert.equal(mod.resolveHorizontalBarPct({ pct: 0 }), 0);
  assert.equal(mod.resolveHorizontalBarPct({ pct: 0.5, minVisiblePct: 3 }), 3);
  assert.equal(mod.resolveHorizontalBarPct({ pct: 140 }), 100);

  const single = mod.renderHorizontalBar(React, {
    pct: 62.5,
    tone: "ok",
    thresholdPct: 80,
    title: "Nota 62,5",
  });
  const singleNodes = collectNodes(single);
  assert.ok(singleNodes.some((n) => n.props?.["data-nm-hbar"] === "true"));
  assert.ok(singleNodes.some((n) => n.props?.["data-nm-hbar-fill"] === "true" && n.props?.style?.width === "62.5%"));
  assert.ok(singleNodes.some((n) => n.props?.["data-threshold-marker"] === "80"));
  assert.equal(singleNodes.filter((n) => n.type === "svg").length, 0, "barra horizontal não deve usar SVG");

  const barList = mod.renderBarList(React, {
    items: [
      { label: "claude-sonnet-4-6", value: 12.5, valueLabel: "US$ 12,50" },
      { label: "gpt-5", value: 4.2, valueLabel: "US$ 4,20" },
    ],
  });
  const listNodes = collectNodes(barList);
  assert.equal(listNodes.filter((n) => n.props?.["data-nm-hbar"] === "true").length, 2);
  assert.equal(
    listNodes.filter((n) => n.type === "svg" && n.props?.preserveAspectRatio === "none").length,
    0,
    "renderBarList não pode emitir <svg preserveAspectRatio='none'>"
  );
});

test("T207: todas as telas com barras horizontais (Overview, Usage, ModelRanking, Quality, DevShowcase) usam o componente compartilhado", () => {
  const React = createStubReact();
  const stubCtx = { react: React, host: {} };

  // 1. OverviewTab ("Para onde vai o dinheiro" + "Gasto por agente")
  const OverviewTab = mod.createOverviewTabComponent(stubCtx);
  const overviewTree = OverviewTab({
    initialSnapshot: {
      balance: { status: "live", data: { balanceUsd: 42.5 }, fetched_at: "2026-12-09T12:00:00Z" },
      trend: { status: "live", data: { points: [], runway: { sentence: "Dura 10 dias" }, average7d: null }, fetched_at: "2026-12-09T12:00:00Z" },
      today: { status: "live", data: { costUsd: 1.2, tokens: 12000, requests: 14, ttftMs: 420, costDelta: {}, tokensDelta: {}, requestsDelta: {} }, fetched_at: "2026-12-09T12:00:00Z" },
      money: {
        status: "live",
        data: {
          groups: [{ id: "g1", name: "Saldo Claude", costUsd: 18.4, subtitle: "65%" }],
          models: [{ id: "m1", name: "claude-sonnet-4-6", costUsd: 18.4, subtitle: "65%" }],
        },
        fetched_at: "2026-12-09T12:00:00Z",
      },
      health: { status: "live", data: [], fetched_at: "2026-12-09T12:00:00Z" },
      agents: {
        status: "live",
        data: {
          hasAttributedAgents: true,
          report: {
            agents: [{ agent: "orgfy-iris", actual_cost: 9.2, requests: 21 }],
          },
        },
        fetched_at: "2026-12-09T12:00:00Z",
      },
    },
  });
  const overviewNodes = collectNodes(overviewTree);
  assert.ok(overviewNodes.filter((n) => n.props?.["data-nm-hbar"] === "true").length >= 2);
  assert.equal(overviewNodes.filter((n) => n.type === "svg" && n.props?.preserveAspectRatio === "none").length, 0);

  // 2. ModelRankingTab ("Melhores modelos" + "Saúde por provedor")
  const ModelRankingTab = mod.createModelRankingTabComponent(stubCtx, mod.CANONICAL_GROUPS);
  const rankingTree = ModelRankingTab({
    models: [{ id: "claude-sonnet-4-6" }, { id: "gpt-6.1-terra" }],
    disabledModels: [],
    modelTests: {},
    onTestSingleModel: async () => {},
    onNotify: () => {},
    initialControlPlane: {
      updatedAt: "2026-12-09T12:00:00Z",
      summary: { approvedCount: 2, totalEvaluated: 2, autoEligibleCount: 2, vipCount: 0, blockedCount: 0 },
      models: [
        { model: "claude-sonnet-4-6", provider: "nexusmind_anthropic", evalScore: 92, latencyMs: 650, online: true, evalApproved: true },
        { model: "gpt-6.1-terra", provider: "nexusmind_openai", evalScore: 84, latencyMs: 510, online: true, evalApproved: true },
      ],
      providerHealth: [
        { provider: "nexusmind_anthropic", approved: 1, total: 1, online: 1, healthPct: 100, avgLatencyMs: 650 },
        { provider: "nexusmind_openai", approved: 1, total: 1, online: 1, healthPct: 100, avgLatencyMs: 510 },
      ],
    },
  });
  const rankingNodes = collectNodes(rankingTree);
  assert.ok(rankingNodes.filter((n) => n.props?.["data-nm-hbar"] === "true").length >= 4);
  assert.ok(rankingNodes.some((n) => n.props?.["data-threshold-marker"] === "80"));

  // 3. QualityTab (Score bar na tabela de modelos)
  const QualityTab = mod.createQualityTabComponent(stubCtx);
  const qualityTree = QualityTab({
    initialBundle: {
      models: {
        status: "live",
        fetched_at: "2026-12-09T12:00:00Z",
        data: {
          items: [
            {
              model: "claude-sonnet-4-6",
              platform: "anthropic",
              metrics: { success_rate: 0.99, error_rate: 0.01, request_count: 42 },
              health: { overall: "healthy", score: 95 },
            },
          ],
        },
      },
      snapshot: { status: "live", fetched_at: "2026-12-09T12:00:00Z", data: null },
      matrix: { status: "live", fetched_at: "2026-12-09T12:00:00Z", data: null },
      errors: { status: "live", fetched_at: "2026-12-09T12:00:00Z", data: { items: [] } },
      dimensions: { status: "live", fetched_at: "2026-12-09T12:00:00Z", data: { platforms: [] } },
    },
  });
  const qualityNodes = collectNodes(qualityTree);
  assert.ok(
    qualityNodes.some(
      (n) => n.props?.["data-nm-hbar"] === "true" && n.props?.["data-quality-score-bar"] === "true"
    ),
    "QualityTab deve usar a barra horizontal compartilhada preservando data-quality-score-bar"
  );

  // 4. DevShowcaseTab ("Distribuição por tier")
  const DevShowcaseTab = mod.createDevShowcaseTabComponent(React);
  const showcaseTree = DevShowcaseTab({});
  const showcaseNodes = collectNodes(showcaseTree);
  assert.ok(showcaseNodes.filter((n) => n.props?.["data-nm-hbar"] === "true").length >= 3);
  assert.equal(showcaseNodes.filter((n) => n.type === "svg" && n.props?.preserveAspectRatio === "none").length, 0);
});

test("T207: CSS do tema define marca e barra compartilhada com tokens do host e suporte responsivo a 420px", () => {
  const css = mod.NEXUSMIND_THEME_CSS;
  assert.ok(css.includes(".nm-brand-svg"), "CSS deve definir .nm-brand-svg");
  assert.ok(css.includes(".nm-hbar-track"), "CSS deve definir .nm-hbar-track");
  assert.ok(css.includes(".nm-hbar-fill"), "CSS deve definir .nm-hbar-fill");
  assert.ok(css.includes(".nm-hbar-threshold"), "CSS deve definir .nm-hbar-threshold");
  assert.ok(css.includes("@media (max-width: 420px)"), "CSS deve cobrir viewport estreita de 420px");

  // Garante que nenhuma barra horizontal em src/ volte a usar preserveAspectRatio: "none" em renderBarList
  const chartsSrc = fs.readFileSync(path.resolve("src/ui/Charts.ts"), "utf8");
  assert.ok(!chartsSrc.includes('preserveAspectRatio: "none"'), "Charts.ts não deve usar preserveAspectRatio: none");
});
