import assert from "node:assert/strict";
import { test } from "node:test";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const _mem = new Map();
Object.defineProperty(globalThis, "localStorage", {
  configurable: true,
  writable: true,
  value: {
    getItem: (k) => (_mem.has(String(k)) ? _mem.get(String(k)) : null),
    setItem: (k, v) => _mem.set(String(k), String(v)),
    removeItem: (k) => _mem.delete(String(k)),
    clear: () => _mem.clear(),
  },
});

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const pluginUrl = pathToFileURL(path.resolve(__dirname, "plugin.js")).href;
const mod = await import(pluginUrl);

// Mock mínimo de React para renderizar árvores de elementos sem dependências externas
function createMockReact() {
  return {
    Fragment: Symbol.for("react.fragment"),
    createElement(type, props, ...children) {
      const flatChildren = children.flat(Infinity).filter((c) => c !== null && c !== undefined && c !== false);
      return {
        type,
        props: props || {},
        children: flatChildren,
      };
    },
    useState(initial) {
      let val = typeof initial === "function" ? initial() : initial;
      return [val, (next) => { val = typeof next === "function" ? next(val) : next; }];
    },
    useMemo(fn) {
      return fn();
    },
  };
}

function collectNodes(tree, out = []) {
  if (!tree || typeof tree !== "object") return out;
  out.push(tree);
  if (Array.isArray(tree.children)) {
    for (const c of tree.children) collectNodes(c, out);
  }
  for (const key of ["title", "icon", "navigation", "actions", "action", "banner"]) {
    if (tree.props && tree.props[key] && typeof tree.props[key] === "object") {
      collectNodes(tree.props[key], out);
    }
  }
  return out;
}

function collectText(tree) {
  if (tree === null || tree === undefined || tree === false) return "";
  if (typeof tree === "string" || typeof tree === "number") return String(tree);
  if (Array.isArray(tree)) return tree.map(collectText).join(" ");
  if (typeof tree === "object") {
    const parts = [];
    if (Array.isArray(tree.children)) parts.push(tree.children.map(collectText).join(" "));
    if (tree.props) {
      for (const k of ["title", "description", "label", "navigation", "actions", "action"]) {
        if (tree.props[k]) parts.push(collectText(tree.props[k]));
      }
    }
    return parts.filter(Boolean).join(" ");
  }
  return "";
}

test("T146: guarda estatica falha se houver cor hex nao semantica em src/ui/ ou src/styles/", () => {
  const allowlist = new Set(
    Object.values(mod.SEMANTIC_HEX_ALLOWLIST).map((hex) => String(hex).toLowerCase())
  );
  assert.equal(allowlist.size, 4, "SEMANTIC_HEX_ALLOWLIST deve conter exatamente ok/warn/danger/info");

  const dirsToScan = [
    path.resolve(__dirname, "src/ui"),
    path.resolve(__dirname, "src/styles"),
  ];
  const hexRegex = /#[0-9a-fA-F]{3,8}\b/g;
  const violations = [];

  for (const dir of dirsToScan) {
    assert.ok(fs.existsSync(dir), `Diretorio esperado nao existe: ${dir}`);
    for (const entry of fs.readdirSync(dir)) {
      if (!entry.endsWith(".ts") && !entry.endsWith(".tsx") && !entry.endsWith(".css")) continue;
      const filePath = path.join(dir, entry);
      const content = fs.readFileSync(filePath, "utf8");
      const lines = content.split("\n");
      lines.forEach((line, idx) => {
        const matches = line.match(hexRegex);
        if (!matches) return;
        for (const raw of matches) {
          const lower = raw.toLowerCase();
          if (!allowlist.has(lower)) {
            violations.push(`${path.relative(__dirname, filePath)}:${idx + 1} -> ${raw}`);
          }
        }
      });
    }
  }

  assert.deepEqual(
    violations,
    [],
    `Encontradas cores hex nao semanticas fora da allowlist:\n${violations.join("\n")}`
  );
});

test("T146: NEXUSMIND_THEME_CSS usa tokens do host Buzz 1.0.14, ui-card 16px, 12px gutter, font inherit, tabular-nums e responsivo 360px", () => {
  const css = mod.NEXUSMIND_THEME_CSS;
  assert.equal(typeof css, "string");
  assert.ok(css.includes("--affordance-accent-prominent"), "Deve usar --affordance-accent-prominent");
  assert.ok(css.includes("--accent-3"), "Deve usar --accent-3");
  assert.ok(css.includes("--accent-7"), "Deve usar --accent-7");
  assert.ok(css.includes("--bg-app"), "Deve usar --bg-app");
  assert.ok(css.includes("--bg-panel"), "Deve usar --bg-panel");
  assert.ok(css.includes("--surface-inset"), "Deve usar --surface-inset");
  assert.ok(css.includes("--text-primary"), "Deve usar --text-primary");
  assert.ok(css.includes("--border-primary"), "Deve usar --border-primary");
  assert.ok(css.includes("--space-panel-inset"), "Deve usar --space-panel-inset");
  assert.ok(css.includes("--space-2"), "Deve usar --space-2");
  assert.ok(css.includes("font-family: inherit"), "Deve herdar fonte do host");
  assert.ok(css.includes("font-variant-numeric: tabular-nums"), "Deve aplicar tabular-nums em numeros");
  assert.ok(css.includes(".ui-card") && css.includes("16px"), "Deve definir ui-card com raio 16px");
  assert.ok(css.includes("12px"), "Deve usar gutter 12px");
  assert.ok(css.includes("@media (max-width: 420px)"), "Deve ter breakpoint responsivo para paineis estreitos ate 360px");
  assert.ok(css.includes("overflow-y: auto"), "Deve suportar scroll interno");
});

test("T146: HOST_UI_AUDIT e resolveHostUI reportam contrato real do @buzz/author e resolvem ctx.ui sem quebrar", () => {
  assert.equal(mod.HOST_UI_AUDIT.contextUiServiceDeclared, false);
  assert.ok(mod.HOST_UI_AUDIT.existsInBuzzAuthorDesignSystem.includes("PanelHeader"));
  assert.ok(mod.HOST_UI_AUDIT.existsInBuzzAuthorDesignSystem.includes("Tabs"));
  assert.ok(mod.HOST_UI_AUDIT.existsInBuzzAuthorDesignSystem.includes("EmptyState"));
  assert.ok(
    mod.HOST_UI_AUDIT.missingFromBuzzAuthorTypes.some((entry) => entry.startsWith("RelativeTime"))
  );
  assert.ok(mod.HOST_UI_AUDIT.missingFromBuzzAuthorTypes.includes("Badge"));

  assert.equal(mod.resolveHostUI(null), null);
  assert.equal(mod.resolveHostUI({}), null);

  const fakeUi = { PanelHeader: () => null, Tabs: () => null };
  assert.equal(mod.resolveHostUI({ ui: fakeUi }), fakeUi);
  assert.equal(
    mod.resolveHostUI({ reflect: { get: (name) => (name === "ui" ? fakeUi : undefined) } }),
    fakeUi
  );
});

test("T146: AppShell renderiza fallback nativo e delega para ctx.ui.PanelHeader + ctx.ui.Tabs respeitando pluginProps", () => {
  const React = createMockReact();
  let changedTo = null;

  const tabs = [
    { id: "catalog", label: "Modelos" },
    { id: "ranking", label: "Ranking" },
  ];

  // 1. Modo fallback (hostUI = null)
  const fallbackTree = mod.renderAppShell(React, {
    title: "NexusMind Gateway",
    tabs,
    activeTab: "catalog",
    onTabChange: (t) => { changedTo = t; },
    tabVariant: "segmented",
    hostUI: null,
    children: React.createElement("div", null, "Corpo"),
  });
  assert.equal(fallbackTree.props["data-host-ui-header"], "false");
  assert.equal(fallbackTree.props["data-host-ui-tabs"], "false");
  const fallbackNodes = collectNodes(fallbackTree);
  const rankingBtn = fallbackNodes.find((n) => n.type === "button" && collectText(n) === "Ranking");
  assert.ok(rankingBtn, "Deve renderizar botao de aba no fallback");
  rankingBtn.props.onClick();
  assert.equal(changedTo, "ranking");

  // 2. Modo host (ctx.ui.PanelHeader + ctx.ui.Tabs)
  function MockPanelHeader(props) { return props; }
  function MockTabs(props) { return props; }
  const hostTree = mod.renderAppShell(React, {
    title: "NexusMind Gateway",
    tabs,
    activeTab: "catalog",
    onTabChange: (t) => { changedTo = t; },
    tabVariant: "navigation",
    hostUI: { PanelHeader: MockPanelHeader, Tabs: MockTabs },
    children: React.createElement("div", null, "Corpo"),
  });
  assert.equal(hostTree.props["data-host-ui-header"], "true");
  assert.equal(hostTree.props["data-host-ui-tabs"], "true");

  const hostNodes = collectNodes(hostTree);
  const panelHeaderNode = hostNodes.find((n) => n.type === MockPanelHeader);
  const tabsNode = hostNodes.find((n) => n.type === MockTabs);
  assert.ok(panelHeaderNode, "Deve delegar para ctx.ui.PanelHeader");
  assert.ok(tabsNode, "Deve delegar para ctx.ui.Tabs");
  // pluginProps: nao passar className/style arbitrarios aos componentes do host
  assert.equal(panelHeaderNode.props.className, undefined);
  assert.equal(panelHeaderNode.props.style, undefined);
  assert.equal(tabsNode.props.className, undefined);
  assert.equal(tabsNode.props.style, undefined);
  assert.equal(tabsNode.props.variant, "navigation");
});

test("T146: DataAge usa ctx.ui.RelativeTime quando disponivel e exibe source + age + live/stale/error", () => {
  const React = createMockReact();
  const now = 1_700_000_000_000;

  function MockRelativeTime(props) { return props; }
  const withHost = mod.renderDataAge(React, {
    source: "control-plane.json",
    updatedAt: now - 15_000,
    nowMs: now,
    state: "live",
    hostUI: { RelativeTime: MockRelativeTime },
  });
  assert.equal(withHost.props["data-state"], "live");
  const nodesWithHost = collectNodes(withHost);
  const relNode = nodesWithHost.find((n) => n.type === MockRelativeTime);
  assert.ok(relNode, "Deve usar ctx.ui.RelativeTime quando disponivel");
  assert.equal(relNode.props.className, undefined);
  assert.ok(collectText(withHost).includes("control-plane.json"));
  assert.ok(collectText(withHost).includes("ao vivo"));

  const staleNode = mod.renderDataAge(React, {
    source: "nm_usage.json",
    updatedAt: now - 420_000,
    nowMs: now,
    state: "stale",
    hostUI: null,
  });
  assert.equal(staleNode.props["data-state"], "stale");
  assert.ok(collectText(staleNode).includes("há 7m"));

  const errNode = mod.renderDataAge(React, {
    source: "router:4199",
    updatedAt: null,
    nowMs: now,
    state: "error",
    hostUI: null,
  });
  assert.equal(errNode.props["data-state"], "error");
  assert.ok(collectText(errNode).includes("erro"));
});

test("T146: KpiTile, MetricChip, StatusBorder, Charts (SVG puro), EmptyState e Skeleton renderizam corretamente", () => {
  const React = createMockReact();

  // KpiTile
  const kpi = mod.renderKpiTile(React, {
    label: "Latência p50",
    value: "412 ms",
    delta: "-12%",
    deltaTone: "ok",
    dataAge: { source: "router:4199", updatedAt: Date.now() - 5000, state: "live" },
    sparkline: { values: [520, 480, 440, 412], tone: "ok" },
  });
  assert.ok(kpi.props.className.includes("ui-card"));
  assert.ok(collectText(kpi).includes("412 ms"));
  assert.ok(collectText(kpi).includes("-12%"));
  assert.ok(collectNodes(kpi).some((n) => n.type === "svg"), "KpiTile com sparkline deve embutir SVG");

  // MetricChip
  const chipLat = mod.renderMetricChip(React, { kind: "latency", value: "380 ms" });
  const chipSuc = mod.renderMetricChip(React, { kind: "success", value: "99.1%", tone: "ok" });
  const chipCost = mod.renderMetricChip(React, { kind: "cost", value: "$1.42", tone: "info" });
  assert.equal(chipLat.props["data-kind"], "latency");
  assert.equal(chipSuc.props["data-tone"], "ok");
  assert.equal(chipCost.props["data-kind"], "cost");

  // StatusBorder (4 estados Hermes-inspired)
  for (const status of ["ok", "degraded", "failover", "idle"]) {
    const sb = mod.renderStatusBorder(React, {
      status,
      children: React.createElement("div", null, `Estado ${status}`),
    });
    assert.equal(sb.props["data-status"], status);
    assert.ok(sb.props.className.includes("nm-status-border"));
  }

  // Sparkline, AreaChart, BarList (SVG puro)
  const sp = mod.renderSparkline(React, { values: [10, 20, 15, 30], tone: "ok" });
  assert.equal(sp.type, "svg");
  assert.ok(collectNodes(sp).some((n) => n.type === "path"));

  const area = mod.renderAreaChart(React, {
    points: [
      { label: "00h", value: 10 },
      { label: "06h", value: 25 },
      { label: "12h", value: 18 },
    ],
    tone: "accent",
  });
  assert.ok(collectNodes(area).some((n) => n.type === "svg"));
  assert.ok(collectNodes(area).filter((n) => n.type === "path").length >= 2);

  const bar = mod.renderBarList(React, {
    items: [
      { label: "tier/code", value: 64, valueLabel: "64%", tone: "accent" },
      { label: "tier/fast", value: 36, valueLabel: "36%", tone: "ok" },
    ],
  });
  assert.ok(collectNodes(bar).some((n) => n.props?.["data-nm-hbar"] === "true"));
  assert.ok(collectText(bar).includes("tier/code"));

  // EmptyState (fallback + ctx.ui.EmptyState)
  const emptyFallback = mod.renderEmptyState(React, {
    title: "Sem eventos",
    description: "Nenhum failover registrado.",
  });
  assert.equal(emptyFallback.props.className, "nm-empty-state");
  function MockEmptyState(props) { return props; }
  const emptyHost = mod.renderEmptyState(React, {
    title: "Sem eventos",
    description: "Nenhum failover registrado.",
    hostUI: { EmptyState: MockEmptyState },
  });
  assert.equal(emptyHost.type, MockEmptyState);
  assert.equal(emptyHost.props.className, undefined);

  // Skeleton
  const sk = mod.renderSkeleton(React, { count: 3, height: 14 });
  assert.equal(sk.props.role, "status");
  assert.equal(sk.children.length, 3);
});

test("T146: DevShowcaseTab marca dados como exemplo explicitamente e isDevShowcaseEnabled detecta flags ?dev / localStorage", () => {
  const React = createMockReact();
  const DevShowcaseTab = mod.createDevShowcaseTabComponent(React);
  const tree = DevShowcaseTab({ hostUI: null });
  const text = collectText(tree);

  assert.ok(
    text.toLowerCase().includes("dados de exemplo"),
    "Vitrine deve rotular explicitamente dados como exemplo"
  );
  assert.ok(text.includes("Vitrine"), "Vitrine deve ter titulo identificavel");
  assert.ok(collectNodes(tree).some((n) => n.type === "svg"), "Vitrine deve exibir graficos SVG");

  // Flag detection
  assert.equal(
    mod.isDevShowcaseEnabled({ location: { search: "", hash: "" }, localStorage: { getItem: () => null } }),
    false
  );
  assert.equal(
    mod.isDevShowcaseEnabled({ location: { search: "?dev=1", hash: "" }, localStorage: { getItem: () => null } }),
    true
  );
  assert.equal(
    mod.isDevShowcaseEnabled({ location: { search: "", hash: "#/nexusmind?dev" }, localStorage: { getItem: () => null } }),
    true
  );
  assert.equal(
    mod.isDevShowcaseEnabled({ location: { search: "", hash: "" }, localStorage: { getItem: () => "1" } }),
    true
  );
});
