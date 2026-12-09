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

const {
  createTrendMultiplesChartComponent,
  createUsageTabComponent,
  ALL_USAGE_TREND_METRICS,
  toggleUsageTrendMetric,
} = mod;

// ── Mini-harness React ───────────────────────────────────────────────────────

function createMiniReactHarness() {
  const componentSlots = new Map();
  let currentCompKey = "root";
  let pendingRerender = false;

  function getSlot(key) {
    if (!componentSlots.has(key)) {
      componentSlots.set(key, {
        states: [],
        effects: [],
        memos: [],
        refs: [],
        stateIdx: 0,
        effectIdx: 0,
        memoIdx: 0,
        refIdx: 0,
      });
    }
    return componentSlots.get(key);
  }

  const React = {
    Fragment: Symbol("Fragment"),
    createElement(type, props, ...children) {
      return { type, props: props || {}, children: children.flat(Infinity) };
    },
    useState(initial) {
      const slot = getSlot(currentCompKey);
      const i = slot.stateIdx++;
      if (!(i in slot.states)) {
        slot.states[i] = typeof initial === "function" ? initial() : initial;
      }
      const setState = (next) => {
        const prev = slot.states[i];
        slot.states[i] = typeof next === "function" ? next(prev) : next;
        pendingRerender = true;
      };
      return [slot.states[i], setState];
    },
    useRef(initial) {
      const slot = getSlot(currentCompKey);
      const i = slot.refIdx++;
      if (!(i in slot.refs)) {
        slot.refs[i] = { current: initial };
      }
      return slot.refs[i];
    },
    useMemo(fn, deps) {
      const slot = getSlot(currentCompKey);
      const i = slot.memoIdx++;
      const prev = slot.memos[i];
      const changed =
        !prev ||
        !deps ||
        deps.length !== prev.deps.length ||
        deps.some((d, idx) => !Object.is(d, prev.deps[idx]));
      if (changed) {
        slot.memos[i] = { value: fn(), deps: deps || [] };
      }
      return slot.memos[i].value;
    },
    useCallback(fn, deps) {
      return React.useMemo(() => fn, deps);
    },
    useEffect(fn, deps) {
      const slot = getSlot(currentCompKey);
      const i = slot.effectIdx++;
      const prev = slot.effects[i];
      const changed =
        !prev ||
        !deps ||
        deps.length !== prev.deps.length ||
        deps.some((d, idx) => !Object.is(d, prev.deps[idx]));
      if (changed) {
        slot.effects[i] = { fn, deps: deps || [], pending: true, cleanup: prev?.cleanup };
      }
    },
  };

  function expandTree(node, pathPrefix = "root") {
    if (node == null || typeof node === "boolean" || typeof node === "string" || typeof node === "number") {
      return node;
    }
    if (Array.isArray(node)) {
      return node.map((child, idx) => expandTree(child, `${pathPrefix}.${idx}`));
    }
    if (typeof node === "object" && typeof node.type === "function") {
      const compKey = `${pathPrefix}:${node.type.name || "Comp"}`;
      const prevKey = currentCompKey;
      currentCompKey = compKey;
      const slot = getSlot(compKey);
      slot.stateIdx = 0;
      slot.effectIdx = 0;
      slot.memoIdx = 0;
      slot.refIdx = 0;
      const rendered = node.type(node.props || {});
      currentCompKey = prevKey;
      return expandTree(rendered, compKey);
    }
    if (typeof node === "object") {
      const nextChildren = Array.isArray(node.children)
        ? node.children.map((c, idx) => expandTree(c, `${pathPrefix}.${idx}`))
        : node.children;
      return { ...node, children: nextChildren };
    }
    return node;
  }

  async function renderAndFlush(Component, props, passes = 8, waitMs = 10) {
    let tree = null;
    for (let pass = 0; pass < passes; pass++) {
      pendingRerender = false;
      tree = expandTree({ type: Component, props: props || {}, children: [] }, "root");
      let ranEffect = false;
      for (const slot of componentSlots.values()) {
        for (const eff of slot.effects) {
          if (eff && eff.pending) {
            eff.pending = false;
            ranEffect = true;
            if (typeof eff.cleanup === "function") eff.cleanup();
            eff.cleanup = eff.fn();
          }
        }
      }
      await new Promise((r) => setTimeout(r, waitMs));
      if (!pendingRerender && !ranEffect) break;
    }
    return tree;
  }

  return { React, renderAndFlush };
}

function collectText(node, out = []) {
  if (node == null || typeof node === "boolean") return out;
  if (typeof node === "string" || typeof node === "number") {
    out.push(String(node));
    return out;
  }
  if (Array.isArray(node)) {
    for (const c of node) collectText(c, out);
    return out;
  }
  if (typeof node === "object") {
    if (Array.isArray(node.children)) {
      for (const c of node.children) collectText(c, out);
    } else if (node.props && node.props.children !== undefined) {
      collectText(node.props.children, out);
    }
  }
  return out;
}

function findNodes(node, predicate, out = []) {
  if (!node || typeof node !== "object") return out;
  if (Array.isArray(node)) {
    for (const c of node) findNodes(c, predicate, out);
    return out;
  }
  if (predicate(node)) out.push(node);
  if (Array.isArray(node.children)) {
    for (const c of node.children) findNodes(c, predicate, out);
  }
  if (node.props && node.props.children !== undefined) {
    findNodes(node.props.children, predicate, out);
  }
  return out;
}

function makeMemoryStorage() {
  const store = new Map();
  return {
    getItem: (k) => (store.has(String(k)) ? store.get(String(k)) : null),
    setItem: (k, v) => store.set(String(k), String(v)),
    removeItem: (k) => store.delete(String(k)),
    clear: () => store.clear(),
  };
}

// ── Fixtures MCP ─────────────────────────────────────────────────────────────

const FIXED_NOW = new Date(2026, 11, 9, 14, 30, 0);

const DAILY_FIXTURES = {
  "2026-12-03": { total_requests: 190, total_tokens: 820000, total_input_tokens: 520000, total_output_tokens: 180000, total_cache_tokens: 120000, total_cost: 3.1, total_actual_cost: 2.55, average_duration_ms: 1120 },
  "2026-12-04": { total_requests: 245, total_tokens: 1090000, total_input_tokens: 680000, total_output_tokens: 230000, total_cache_tokens: 180000, total_cost: 4.05, total_actual_cost: 3.4, average_duration_ms: 1210 },
  "2026-12-05": { total_requests: 310, total_tokens: 1410000, total_input_tokens: 890000, total_output_tokens: 290000, total_cache_tokens: 230000, total_cost: 5.25, total_actual_cost: 4.35, average_duration_ms: 1340 },
  "2026-12-06": { total_requests: 275, total_tokens: 1180000, total_input_tokens: 740000, total_output_tokens: 250000, total_cache_tokens: 190000, total_cost: 4.4, total_actual_cost: 3.68, average_duration_ms: 1260 },
  "2026-12-07": { total_requests: 390, total_tokens: 1740000, total_input_tokens: 1090000, total_output_tokens: 360000, total_cache_tokens: 290000, total_cost: 6.5, total_actual_cost: 5.42, average_duration_ms: 1410 },
  "2026-12-08": { total_requests: 420, total_tokens: 1950000, total_input_tokens: 1220000, total_output_tokens: 410000, total_cache_tokens: 320000, total_cost: 7.1, total_actual_cost: 6.12, average_duration_ms: 1390 },
  "2026-12-09": { total_requests: 215, total_tokens: 960000, total_input_tokens: 610000, total_output_tokens: 200000, total_cache_tokens: 150000, total_cost: 3.6, total_actual_cost: 2.98, average_duration_ms: 1050 },
};

function createMcpFixtureHost() {
  return {
    async request(req) {
      const parsedBody = req.body ? JSON.parse(req.body) : {};
      const toolName = parsedBody?.params?.name || "unknown";
      const args = parsedBody?.params?.arguments || {};
      const q = args.query && typeof args.query === "object" ? args.query : args;

      const wrap = (data) => ({
        status: 200,
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: parsedBody.id || 1,
          result: { content: [{ type: "text", text: JSON.stringify(data) }] },
        }),
      });

      if (toolName === "user_get_usage_stats") {
        const s = String(q.start_date || "");
        const e = String(q.end_date || "");
        if (s && s === e && DAILY_FIXTURES[s]) return wrap(DAILY_FIXTURES[s]);
        if (e && e < "2026-12-03") {
          return wrap({ total_requests: 1700, total_tokens: 7800000, total_cost: 38.0, total_actual_cost: 32.0, average_duration_ms: 1450 });
        }
        return wrap({ total_requests: 2045, total_tokens: 9150000, total_cost: 34.0, total_actual_cost: 28.5, average_duration_ms: 1255 });
      }
      if (toolName === "user_list_usage") {
        return wrap({ items: [], total: 0, page: 1, page_size: 100, pages: 1 });
      }
      if (toolName === "user_list_api_keys") {
        return wrap({ items: [], total: 0, page: 1, page_size: 100, pages: 1 });
      }
      return wrap({});
    },
  };
}

// ── Testes T209 ──────────────────────────────────────────────────────────────

test("T209: clique simples em Requisições a partir de Todas deixa só Requisições; ⌘/Ctrl+clique soma e nunca esvazia", async () => {
  // 1. Testes unitários do helper puro
  assert.deepEqual(toggleUsageTrendMetric(ALL_USAGE_TREND_METRICS, "requests"), ["requests"]);
  assert.deepEqual(toggleUsageTrendMetric(["requests"], "actual_cost"), ["actual_cost"]);
  assert.deepEqual(toggleUsageTrendMetric(["requests"], "total_tokens", { multi: true }), ["requests", "total_tokens"]);
  assert.deepEqual(toggleUsageTrendMetric(["requests", "total_tokens"], "requests", { multi: true }), ["total_tokens"]);
  assert.deepEqual(toggleUsageTrendMetric(["total_tokens"], "total_tokens", { multi: true }), ["total_tokens"]);
  assert.deepEqual(toggleUsageTrendMetric(["total_tokens"], "all"), ["actual_cost", "requests", "total_tokens"]);

  // 2. Fluxo completo no componente UsageTab
  const storage = makeMemoryStorage();
  const host = createMcpFixtureHost();
  const { React, renderAndFlush } = createMiniReactHarness();
  const UsageTab = createUsageTabComponent({ react: React, host });

  let tree = await renderAndFlush(UsageTab, {
    token: "mcp_at_test_209",
    storage,
    now: () => FIXED_NOW,
  });

  // Inicial: Todas ativo
  assert.equal(findNodes(tree, (n) => n.props?.["data-metric-chip"] === "all")[0].props["aria-pressed"], true);
  assert.equal(findNodes(tree, (n) => n.props?.["data-metric-chip"] === "requests")[0].props["aria-pressed"], false);

  // Clique simples em Requisições -> mostra só Requisições
  const reqChip = findNodes(tree, (n) => n.props?.["data-metric-chip"] === "requests")[0];
  reqChip.props.onClick({ metaKey: false, ctrlKey: false });
  tree = await renderAndFlush(UsageTab, { token: "mcp_at_test_209", storage, now: () => FIXED_NOW });

  let trendSec = findNodes(tree, (n) => n.props?.["data-section"] === "usage-trend")[0];
  assert.equal(trendSec.props["data-selected-metrics"], "requests");
  assert.equal(trendSec.props["data-trend-mode"], "single");
  assert.equal(findNodes(tree, (n) => n.props?.["data-metric-chip"] === "requests")[0].props["data-active"], "true");
  assert.equal(findNodes(tree, (n) => n.props?.["data-metric-chip"] === "requests")[0].props["aria-pressed"], true);
  assert.equal(findNodes(tree, (n) => n.props?.["data-metric-chip"] === "all")[0].props["data-active"], "false");
  assert.equal(findNodes(tree, (n) => n.props?.["data-metric-chip"] === "all")[0].props["aria-pressed"], false);

  // Barra de leitura no modo 1 métrica mostra APENAS Requisições
  let readoutMetrics = findNodes(tree, (n) => Boolean(n.props?.["data-sync-metric"]));
  assert.deepEqual(
    readoutMetrics.map((m) => m.props["data-sync-metric"]),
    ["requests"],
    "Com só Requisições selecionada, barra de leitura deve mostrar apenas Requisições"
  );

  // ⌘+clique em Custo -> soma Custo + Requisições (2 múltiplos)
  const costChip = findNodes(tree, (n) => n.props?.["data-metric-chip"] === "actual_cost")[0];
  costChip.props.onClick({ metaKey: true, ctrlKey: false });
  tree = await renderAndFlush(UsageTab, { token: "mcp_at_test_209", storage, now: () => FIXED_NOW });

  trendSec = findNodes(tree, (n) => n.props?.["data-section"] === "usage-trend")[0];
  assert.equal(trendSec.props["data-selected-metrics"], "actual_cost,requests");
  assert.equal(trendSec.props["data-trend-mode"], "multiples");
  assert.equal(findNodes(tree, (n) => n.props?.["data-metric-chip"] === "actual_cost")[0].props["aria-pressed"], true);
  assert.equal(findNodes(tree, (n) => n.props?.["data-metric-chip"] === "requests")[0].props["aria-pressed"], true);
  assert.equal(findNodes(tree, (n) => n.props?.["data-metric-chip"] === "total_tokens")[0].props["aria-pressed"], false);

  // Barra de leitura mostra APENAS as 2 métricas visíveis (Custo e Requisições)
  readoutMetrics = findNodes(tree, (n) => Boolean(n.props?.["data-sync-metric"]));
  assert.deepEqual(
    readoutMetrics.map((m) => m.props["data-sync-metric"]),
    ["actual_cost", "requests"],
    "Barra de leitura deve mostrar apenas as métricas visíveis"
  );

  // Ctrl+clique em Tokens -> soma a 3ª métrica (volta a Todas)
  const tokChip = findNodes(tree, (n) => n.props?.["data-metric-chip"] === "total_tokens")[0];
  tokChip.props.onClick({ metaKey: false, ctrlKey: true });
  tree = await renderAndFlush(UsageTab, { token: "mcp_at_test_209", storage, now: () => FIXED_NOW });
  trendSec = findNodes(tree, (n) => n.props?.["data-section"] === "usage-trend")[0];
  assert.equal(trendSec.props["data-selected-metrics"], "actual_cost,requests,total_tokens");
  assert.equal(findNodes(tree, (n) => n.props?.["data-metric-chip"] === "all")[0].props["aria-pressed"], true);
});

test("T209: barra de leitura existe sem hover com altura constante, mostra último ponto por padrão e com hover troca só o texto", async () => {
  const storage = makeMemoryStorage();
  const host = createMcpFixtureHost();
  const { React, renderAndFlush } = createMiniReactHarness();
  const UsageTab = createUsageTabComponent({ react: React, host });

  // 1. Sem hover: barra já está presente, altura fixa reservada e mostra o último ponto ("09/12 (hoje, parcial)")
  const treeDefault = await renderAndFlush(UsageTab, {
    token: "mcp_at_test_209",
    storage,
    now: () => FIXED_NOW,
  });

  const readoutDefault = findNodes(treeDefault, (n) => n.props?.["data-sync-readout"] === "true")[0];
  assert.ok(readoutDefault, "Barra de leitura deve existir mesmo sem hover");
  assert.equal(readoutDefault.props["data-readout-mode"], "default");
  assert.equal(readoutDefault.props["data-readout-index"], "6");
  assert.equal(readoutDefault.props.style.minHeight, "38px");
  assert.equal(readoutDefault.props.style.fontVariantNumeric, "tabular-nums");

  const defaultText = collectText(readoutDefault).join(" ");
  assert.ok(defaultText.includes("09/12 (hoje, parcial)"), `Sem hover deve mostrar último ponto parcial, veio: ${defaultText}`);
  assert.ok(defaultText.includes("US$ 2,98"), `Sem hover deve mostrar custo do último ponto, veio: ${defaultText}`);
  assert.ok(defaultText.includes("215"), `Sem hover deve mostrar requisições do último ponto, veio: ${defaultText}`);
  assert.ok(defaultText.includes("960,0k"), `Sem hover deve mostrar tokens do último ponto, veio: ${defaultText}`);

  // Valores usam tabular-nums e largura mínima estável
  const valueNodes = findNodes(readoutDefault, (n) => Boolean(n.props?.["data-sync-metric-value"]));
  assert.equal(valueNodes.length, 3);
  for (const vn of valueNodes) {
    assert.equal(vn.props.style.fontVariantNumeric, "tabular-nums");
    assert.ok(vn.props.style.minWidth, "Valor na barra de leitura deve ter largura mínima estável");
  }

  // Sem hover, a linha vertical de cursor não deve aparecer
  assert.equal(findNodes(treeDefault, (n) => n.props?.["data-sync-cursor"] === "true").length, 0);

  // 2. Com hover no índice 4 (07/12): barra mantém altura/estilo e troca só os valores
  const hit4 = findNodes(
    treeDefault,
    (n) => n.type === "rect" && String(n.props?.["data-multiple-hit-index"]) === "4"
  )[0];
  hit4.props.onMouseEnter();

  const treeHover = await renderAndFlush(UsageTab, {
    token: "mcp_at_test_209",
    storage,
    now: () => FIXED_NOW,
  });

  const readoutHover = findNodes(treeHover, (n) => n.props?.["data-sync-readout"] === "true")[0];
  assert.ok(readoutHover, "Barra de leitura permanece montada no hover");
  assert.equal(readoutHover.props["data-readout-mode"], "hover");
  assert.equal(readoutHover.props["data-readout-index"], "4");
  assert.equal(
    readoutHover.props.style.minHeight,
    readoutDefault.props.style.minHeight,
    "Altura reservada da barra não pode mudar entre padrão e hover"
  );
  assert.equal(
    readoutHover.props.style.padding,
    readoutDefault.props.style.padding,
    "Padding da barra não pode mudar entre padrão e hover"
  );

  const hoverText = collectText(readoutHover).join(" ");
  assert.ok(hoverText.includes("07/12"), `Com hover deve mostrar 07/12, veio: ${hoverText}`);
  assert.ok(hoverText.includes("US$ 5,42"), `Com hover deve mostrar custo de 07/12, veio: ${hoverText}`);
  assert.ok(hoverText.includes("390"), `Com hover deve mostrar requisições de 07/12, veio: ${hoverText}`);
  assert.ok(hoverText.includes("1,74M"), `Com hover deve mostrar tokens de 07/12, veio: ${hoverText}`);

  // 3. Mouse leave volta ao último ponto sem desmontar a barra
  const multiplesWrap = findNodes(treeHover, (n) => n.props?.["data-trend-multiples"] === "true")[0];
  multiplesWrap.props.onMouseLeave();

  const treeAfterLeave = await renderAndFlush(UsageTab, {
    token: "mcp_at_test_209",
    storage,
    now: () => FIXED_NOW,
  });
  const readoutAfterLeave = findNodes(treeAfterLeave, (n) => n.props?.["data-sync-readout"] === "true")[0];
  assert.ok(readoutAfterLeave, "Barra de leitura continua montada após mouseLeave");
  assert.equal(readoutAfterLeave.props["data-readout-mode"], "default");
  assert.ok(collectText(readoutAfterLeave).join(" ").includes("09/12 (hoje, parcial)"));
});

test("T209: sem ponto parcial de hoje, barra padrão exibe o último ponto completo", async () => {
  const { React, renderAndFlush } = createMiniReactHarness();
  const TrendMultiplesChart = createTrendMultiplesChartComponent(React);

  const tree = await renderAndFlush(TrendMultiplesChart, {
    series: [
      { id: "actual_cost", label: "Custo", totalLabel: "US$ 10,00", formatValue: (v) => `US$ ${v.toFixed(2)}` },
      { id: "requests", label: "Requisições", totalLabel: "500", formatValue: (v) => String(v) },
    ],
    points: [
      { id: "2026-12-07", label: "07/12", isPartialToday: false, values: { actual_cost: 4, requests: 200 }, formattedValues: { actual_cost: "US$ 4,00", requests: "200" } },
      { id: "2026-12-08", label: "08/12", isPartialToday: false, values: { actual_cost: 6, requests: 300 }, formattedValues: { actual_cost: "US$ 6,00", requests: "300" } },
    ],
  });

  const readout = findNodes(tree, (n) => n.props?.["data-sync-readout"] === "true")[0];
  assert.ok(readout);
  assert.equal(readout.props["data-readout-mode"], "default");
  assert.equal(readout.props["data-readout-index"], "1");
  const text = collectText(readout).join(" ");
  assert.ok(text.includes("08/12"));
  assert.ok(!text.includes("parcial"));
  assert.ok(text.includes("US$ 6,00"));
  assert.ok(text.includes("300"));
});

test("T209: navegação por teclado (foco, ArrowLeft, ArrowRight, Home, End, Escape) atualiza a barra de leitura", async () => {
  const storage = makeMemoryStorage();
  const host = createMcpFixtureHost();
  const { React, renderAndFlush } = createMiniReactHarness();
  const UsageTab = createUsageTabComponent({ react: React, host });

  let tree = await renderAndFlush(UsageTab, {
    token: "mcp_at_test_209",
    storage,
    now: () => FIXED_NOW,
  });

  // Foco no ponto 3 (06/12)
  let hit3 = findNodes(
    tree,
    (n) => n.type === "rect" && String(n.props?.["data-multiple-hit-index"]) === "3"
  )[0];
  assert.ok(hit3);
  hit3.props.onFocus();
  tree = await renderAndFlush(UsageTab, { token: "mcp_at_test_209", storage, now: () => FIXED_NOW });
  let readout = findNodes(tree, (n) => n.props?.["data-sync-readout"] === "true")[0];
  assert.equal(readout.props["data-readout-index"], "3");
  assert.ok(collectText(readout).join(" ").includes("06/12"));

  // ArrowLeft -> ponto 2 (05/12)
  hit3 = findNodes(tree, (n) => n.type === "rect" && String(n.props?.["data-multiple-hit-index"]) === "3")[0];
  hit3.props.onKeyDown({ key: "ArrowLeft", preventDefault() {} });
  tree = await renderAndFlush(UsageTab, { token: "mcp_at_test_209", storage, now: () => FIXED_NOW });
  readout = findNodes(tree, (n) => n.props?.["data-sync-readout"] === "true")[0];
  assert.equal(readout.props["data-readout-index"], "2");
  assert.ok(collectText(readout).join(" ").includes("05/12"));

  // ArrowRight -> volta para ponto 3 (06/12)
  const hit2 = findNodes(tree, (n) => n.type === "rect" && String(n.props?.["data-multiple-hit-index"]) === "2")[0];
  hit2.props.onKeyDown({ key: "ArrowRight", preventDefault() {} });
  tree = await renderAndFlush(UsageTab, { token: "mcp_at_test_209", storage, now: () => FIXED_NOW });
  readout = findNodes(tree, (n) => n.props?.["data-sync-readout"] === "true")[0];
  assert.equal(readout.props["data-readout-index"], "3");

  // Home -> ponto 0 (03/12)
  hit3 = findNodes(tree, (n) => n.type === "rect" && String(n.props?.["data-multiple-hit-index"]) === "3")[0];
  hit3.props.onKeyDown({ key: "Home", preventDefault() {} });
  tree = await renderAndFlush(UsageTab, { token: "mcp_at_test_209", storage, now: () => FIXED_NOW });
  readout = findNodes(tree, (n) => n.props?.["data-sync-readout"] === "true")[0];
  assert.equal(readout.props["data-readout-index"], "0");
  assert.ok(collectText(readout).join(" ").includes("03/12"));

  // Escape -> volta para modo default (último ponto)
  const hit0 = findNodes(tree, (n) => n.type === "rect" && String(n.props?.["data-multiple-hit-index"]) === "0")[0];
  hit0.props.onKeyDown({ key: "Escape", preventDefault() {} });
  tree = await renderAndFlush(UsageTab, { token: "mcp_at_test_209", storage, now: () => FIXED_NOW });
  readout = findNodes(tree, (n) => n.props?.["data-sync-readout"] === "true")[0];
  assert.equal(readout.props["data-readout-mode"], "default");
  assert.equal(readout.props["data-readout-index"], "6");
});

test("T209 GUARDA ESTÁTICA: zero hex em TrendMultiplesChart.ts, TrendAreaChart.ts e UsageTab.tsx", () => {
  for (const rel of ["src/ui/TrendMultiplesChart.ts", "src/ui/TrendAreaChart.ts", "src/views/UsageTab.tsx"]) {
    const src = fs.readFileSync(path.resolve(__dirname, rel), "utf8");
    assert.equal((src.match(/#[0-9a-fA-F]{3,8}\b/g) || []).length, 0, `${rel} não pode conter cor hex fixa`);
  }
});
