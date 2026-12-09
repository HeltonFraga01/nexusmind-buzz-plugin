import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  fetchChannelMonitorSnapshot,
  fetchChannelMonitorBundle,
  renderAppShell,
  deriveGatewayHealth,
  renderGatewayHealthPill,
  NEXUSMIND_THEME_CSS,
  NEXUSMIND_RECHARGE_URL,
  DEFAULT_WORKSPACE_SECTION,
  formatUsdPtBr,
  buildV3ShellTabs,
  renderRoutingSubnav,
  createRoutingTabComponent,
  ROUTING_SUBSECTIONS,
} from "./plugin.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function createMockReact() {
  const h = (type, props, ...children) => ({
    type,
    props: {
      ...(props || {}),
      children: children.length === 0 ? undefined : children.length === 1 ? children[0] : children,
    },
  });
  let states = [];
  let cursor = 0;
  return {
    createElement: h,
    Fragment: Symbol.for("react.fragment"),
    _reset() {
      states = [];
      cursor = 0;
    },
    _beginRender() {
      cursor = 0;
    },
    useState(initial) {
      const idx = cursor++;
      if (!(idx in states)) {
        states[idx] = typeof initial === "function" ? initial() : initial;
      }
      const setState = (val) => {
        states[idx] = typeof val === "function" ? val(states[idx]) : val;
      };
      return [states[idx], setState];
    },
  };
}

function collectNodes(node, predicate, out = []) {
  if (!node || typeof node !== "object") return out;
  if (Array.isArray(node)) {
    for (const item of node) collectNodes(item, predicate, out);
    return out;
  }
  if (predicate(node)) out.push(node);
  const children = node.props?.children;
  if (children !== undefined) collectNodes(children, predicate, out);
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
  if (typeof node === "object" && node.props) {
    if (node.props.title && typeof node.props.title !== "string") {
      collectText(node.props.title, out);
    }
    if (node.props.children !== undefined) {
      collectText(node.props.children, out);
    }
  }
  return out;
}

test("T160: channel-monitor preserva this em ctx.host.request (objeto com estado proprio)", async () => {
  const memStorage = new Map();
  const prevStorage = globalThis.localStorage;
  globalThis.localStorage = {
    getItem: (k) => (memStorage.has(k) ? memStorage.get(k) : null),
    setItem: (k, v) => memStorage.set(k, String(v)),
    removeItem: (k) => memStorage.delete(k),
    clear: () => memStorage.clear(),
  };

  try {
    class StatefulHost {
      constructor() {
        this._marker = "buzz-host-ok";
        this.calls = 0;
      }
      async request(opts) {
        // Falha imediatamente com TypeError se chamada desacoplada (const fn = host.request; fn(...))
        if (!this || this._marker !== "buzz-host-ok") {
          throw new TypeError("Illegal invocation: host.request perdeu this");
        }
        this.calls += 1;
        const url = String(opts.url || "");
        let payload = { code: 0, message: "success", data: {} };
        if (url.includes("/snapshot")) {
          payload = {
            code: 0,
            message: "success",
            data: {
              coverage: { total_channels: 4, active_channels: 4 },
              metrics: {
                total_requests: 120,
                success_requests: 118,
                error_requests: 2,
                success_rate: 0.9833,
                error_rate: 0.0167,
                avg_latency_ms: 410,
                p95_latency_ms: 820,
              },
              health: { overall: "healthy", score: 96 },
              trend: [{ bucket: "2026-12-08T10:00:00Z", success_rate: 0.9833, total_requests: 120 }],
            },
          };
        } else if (url.includes("/dimensions")) {
          payload = { code: 0, message: "success", data: { platforms: ["openai"], groups: [], channels: [], models: [] } };
        } else if (url.includes("/models")) {
          payload = { code: 0, message: "success", data: { items: [] } };
        } else if (url.includes("/matrix")) {
          payload = { code: 0, message: "success", data: { items: [] } };
        } else if (url.includes("/errors")) {
          payload = { code: 0, message: "success", data: { items: [] } };
        }
        return { status: 200, body: JSON.stringify(payload) };
      }
    }

    const host = new StatefulHost();
    const ctx = { host };

    const snap = await fetchChannelMonitorSnapshot(ctx, "test-token", { range: "24h" });
    assert.equal(snap.status, "live");
    assert.equal(snap.data.health.overall, "healthy");
    assert.equal(host.calls, 1);

    const bundle = await fetchChannelMonitorBundle(ctx, "test-token", { range: "24h" }, "platform_model");
    assert.equal(bundle.snapshot.status, "live");
    assert.ok(host.calls >= 6, `Esperado >= 6 chamadas com this preservado, recebeu ${host.calls}`);
  } finally {
    if (prevStorage === undefined) {
      delete globalThis.localStorage;
    } else {
      globalThis.localStorage = prevStorage;
    }
  }
});

test("T160: AppShell exibe marca NexusMind + pilula de saude e NUNCA passa navigation ao PanelHeader", () => {
  const React = createMockReact();
  function MockPanelHeader(props) {
    return React.createElement("div", { "data-mock-panel-header": "true" }, props.title, props.actions);
  }
  function MockTabs(props) {
    return React.createElement("div", { "data-mock-tabs": "true" }, props.items);
  }

  const health = deriveGatewayHealth({
    routerHealth: { ok: true, openCircuits: 0 },
    profileStatus: "live",
  });
  assert.equal(health.state, "ok");
  assert.equal(health.label, "Gateway no ar");

  const tabs = buildV3ShellTabs({ activeModelsCount: 42, agentsCount: 8 });
  const tree = renderAppShell(React, {
    title: "NexusMind",
    icon: "N",
    statusBadge: renderGatewayHealthPill(React, health),
    tabs,
    activeTab: DEFAULT_WORKSPACE_SECTION,
    onTabChange: () => {},
    tabVariant: "navigation",
    tabsStyle: "v3",
    actions: React.createElement("button", { type: "button" }, "Sincronizar modelos"),
    hostUI: { PanelHeader: MockPanelHeader, Tabs: MockTabs },
    children: React.createElement("div", { "data-testid": "conteudo-visao-geral" }),
  });

  const panelHeaders = collectNodes(tree, (n) => n.type === MockPanelHeader);
  assert.equal(panelHeaders.length, 1, "Deve delegar para HostPanelHeader");
  const phProps = panelHeaders[0].props;
  assert.equal(phProps.navigation, undefined, "PanelHeader NUNCA pode receber navigation (senao a marca some)");

  const headerText = collectText(phProps.title).join(" ");
  assert.match(headerText, /NexusMind/, "Cabecalho deve exibir a marca NexusMind");
  assert.match(headerText, /Gateway no ar/, "Cabecalho deve exibir a pilula de saude");

  // Garante tambem que o codigo-fonte de AppShell.ts nao passa navigation ao HostPanelHeader
  const appShellSrc = fs.readFileSync(path.join(__dirname, "src/ui/AppShell.ts"), "utf8");
  assert.doesNotMatch(
    appShellSrc,
    /h\(HostPanelHeader,\s*\{[\s\S]*?\bnavigation\s*:/,
    "AppShell.ts nao pode passar prop navigation ao HostPanelHeader"
  );
});

test("T160: 6 abas curtas em linha unica sem quebra e Visao geral como aba inicial", () => {
  const React = createMockReact();
  assert.equal(DEFAULT_WORKSPACE_SECTION, "overview");
  assert.equal(NEXUSMIND_RECHARGE_URL, new URL("/redeem", "https://nexusmind.digital").toString());
  const expectedPtBr = new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "USD",
  })
    .format(1234.56)
    .replace(/\u00a0/g, " ");
  assert.equal(formatUsdPtBr(1234.56), expectedPtBr);

  const tabs = buildV3ShellTabs({ activeModelsCount: 158, agentsCount: 6, devShowcaseEnabled: false });
  assert.equal(tabs.length, 6);
  assert.deepEqual(
    tabs.map((t) => t.id),
    ["overview", "usage", "models", "routing", "quality", "agents"]
  );
  assert.deepEqual(
    tabs.map((t) => t.label),
    ["Visão geral", "Uso", "Modelos", "Roteamento", "Qualidade", "Agentes"]
  );
  assert.equal(tabs[2].count, 158);
  assert.equal(tabs[5].count, 6);

  const tree = renderAppShell(React, {
    title: "NexusMind",
    icon: "N",
    statusBadge: renderGatewayHealthPill(React, deriveGatewayHealth()),
    tabs,
    activeTab: DEFAULT_WORKSPACE_SECTION,
    onTabChange: () => {},
    tabVariant: "navigation",
    tabsStyle: "v3",
    children: React.createElement("div", { "data-testid": "conteudo-visao-geral" }),
  });

  const navNodes = collectNodes(tree, (n) => n.type === "nav" && n.props?.className === "nm-tabs");
  assert.equal(navNodes.length, 1);
  const tabButtons = collectNodes(navNodes[0], (n) => n.type === "button" && n.props?.role === "tab");
  assert.equal(tabButtons.length, 6);
  assert.equal(tabButtons[0].props["aria-selected"], "true", "Visao geral deve estar selecionada por padrao");
  assert.equal(tabButtons[0].props["data-active"], "true");

  // CSS garante uma linha so com rolagem horizontal quando estreito
  assert.match(NEXUSMIND_THEME_CSS, /\.nm-tabs\s*\{[^}]*flex-wrap:\s*nowrap/s);
  assert.match(NEXUSMIND_THEME_CSS, /\.nm-tabs\s*\{[^}]*overflow-x:\s*auto/s);
  assert.match(NEXUSMIND_THEME_CSS, /\.nm-tab\s*\{[^}]*white-space:\s*nowrap/s);
});

test("T160: deriveGatewayHealth cobre os 4 estados honestos (ok, instavel, fora do ar, verificando)", () => {
  assert.equal(deriveGatewayHealth({}).state, "checking");
  assert.equal(deriveGatewayHealth({}).label, "Verificando");

  assert.equal(deriveGatewayHealth({ routerHealth: { ok: true, openCircuits: 0 } }).label, "Gateway no ar");
  assert.equal(deriveGatewayHealth({ profileStatus: "live" }).label, "Gateway no ar");

  assert.equal(deriveGatewayHealth({ routerHealth: { ok: true, openCircuits: 2 } }).label, "Instável");
  assert.equal(deriveGatewayHealth({ profileStatus: "stale" }).label, "Instável");
  assert.equal(deriveGatewayHealth({ monitorHealth: "degraded" }).label, "Instável");

  assert.equal(deriveGatewayHealth({ monitorHealth: "critical" }).label, "Fora do ar");
  assert.equal(deriveGatewayHealth({ profileStatus: "error", dashboardStatus: "error" }).label, "Fora do ar");
  assert.equal(deriveGatewayHealth({ routerHealth: { ok: false } }).label, "Fora do ar");
});

test("T160: Roteamento agrupa Ranking, Roteador Local e Autopiloto & VIP em Tabs segmentado", () => {
  const React = createMockReact();
  assert.deepEqual(
    ROUTING_SUBSECTIONS.map((s) => s.id),
    ["ranking", "router", "autopilot"]
  );
  assert.deepEqual(
    ROUTING_SUBSECTIONS.map((s) => s.label),
    ["Ranking", "Roteador Local", "Autopiloto & VIP"]
  );

  // 1) Com HostUI.Tabs -> delega com variant="segmented"
  function MockTabs(props) {
    return React.createElement("div", { "data-mock-segmented": props.variant });
  }
  const hostNav = renderRoutingSubnav(React, {
    active: "ranking",
    onChange: () => {},
    quarantinesCount: 2,
    hostUI: { Tabs: MockTabs },
  });
  const hostTabsNodes = collectNodes(hostNav, (n) => n.type === MockTabs);
  assert.equal(hostTabsNodes.length, 1);
  assert.equal(hostTabsNodes[0].props.variant, "segmented");
  assert.equal(hostTabsNodes[0].props.items.length, 3);
  assert.equal(hostTabsNodes[0].props.items[2].label, "Autopiloto & VIP (2)");

  // 2) Fallback nativo e troca de subsecao no RoutingTab
  React._reset();
  const RoutingTab = createRoutingTabComponent({ react: React });
  const renderTab = () => {
    React._beginRender();
    return RoutingTab({
      hostUI: null,
      quarantinesCount: 0,
      rankingElement: React.createElement("div", { "data-sub": "ranking" }, "RANKING_BODY"),
      routerElement: React.createElement("div", { "data-sub": "router" }, "ROUTER_BODY"),
      autopilotElement: React.createElement("div", { "data-sub": "autopilot" }, "AUTOPILOT_BODY"),
    });
  };

  let tree = renderTab();
  assert.equal(tree.props["data-active-subsection"], "ranking");
  assert.match(collectText(tree).join(" "), /RANKING_BODY/);

  const buttons = collectNodes(tree, (n) => n.type === "button" && n.props?.role === "tab");
  assert.equal(buttons.length, 3);

  // Clica em Roteador Local
  buttons[1].props.onClick();
  tree = renderTab();
  assert.equal(tree.props["data-active-subsection"], "router");
  assert.match(collectText(tree).join(" "), /ROUTER_BODY/);

  // Clica em Autopiloto & VIP
  buttons[2].props.onClick();
  tree = renderTab();
  assert.equal(tree.props["data-active-subsection"], "autopilot");
  assert.match(collectText(tree).join(" "), /AUTOPILOT_BODY/);
});

test("T160: tipografia remove ALL-CAPS e mono de labels e pilulas comuns, mantendo tabular-nums", () => {
  assert.doesNotMatch(
    NEXUSMIND_THEME_CSS,
    /\.nm-kpi-label\s*\{[^}]*text-transform:\s*uppercase/s,
    ".nm-kpi-label nao deve usar ALL-CAPS"
  );
  assert.doesNotMatch(
    NEXUSMIND_THEME_CSS,
    /\.nm-table th\s*\{[^}]*text-transform:\s*uppercase/s,
    ".nm-table th nao deve usar ALL-CAPS"
  );
  assert.doesNotMatch(
    NEXUSMIND_THEME_CSS,
    /\.nm-pill\s*\{[^}]*font-family:\s*var\(--nm-font-mono\)/s,
    ".nm-pill nao deve usar fonte monospace"
  );
  assert.match(NEXUSMIND_THEME_CSS, /font-variant-numeric:\s*tabular-nums/);
});
