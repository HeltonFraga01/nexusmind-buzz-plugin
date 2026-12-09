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
  createNexusMindApiClient,
  createNexusMindMcpClient,
  createTrendMultiplesChartComponent,
  createUsageTabComponent,
  loadOverviewData,
  ALL_USAGE_TREND_METRICS,
  toggleUsageTrendMetric,
  resolvePreviousUsagePeriodRange,
  computePeriodDelta,
  readCachedUsageTabBundle,
  fetchUsageAboveFoldViaMcp,
  buildDailyUsageCacheKey,
  readCachedDailyUsageCurve,
  formatUsageCountPtBr,
  formatUsagePluralWord,
} = mod;

// ── Mini-harness React com suporte a componentes filhos funcionais ───────────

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
      if (node.props && node.props.ref && typeof node.props.ref === "object" && !node.props.ref.current) {
        node.props.ref.current = { __el: node.props["data-below-fold"] ? "below-fold" : node.type };
      }
      const nextChildren = Array.isArray(node.children)
        ? node.children.map((c, idx) => expandTree(c, `${pathPrefix}.${idx}`))
        : node.children;
      return { ...node, children: nextChildren };
    }
    return node;
  }

  async function renderAndFlush(Component, props, passes = 8, waitMs = 15) {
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
    keys: () => Array.from(store.keys()),
    clear: () => store.clear(),
  };
}

// ── Fixtures MCP & REST (zero rede real) ─────────────────────────────────────

const FIXED_NOW = new Date(2026, 11, 9, 14, 30, 0); // 2026-12-09 14:30 local

const DAILY_FIXTURES = {
  "2026-12-03": { total_requests: 190, total_tokens: 820000, total_input_tokens: 520000, total_output_tokens: 180000, total_cache_tokens: 120000, total_cost: 3.1, total_actual_cost: 2.55, average_duration_ms: 1120 },
  "2026-12-04": { total_requests: 245, total_tokens: 1090000, total_input_tokens: 680000, total_output_tokens: 230000, total_cache_tokens: 180000, total_cost: 4.05, total_actual_cost: 3.4, average_duration_ms: 1210 },
  "2026-12-05": { total_requests: 310, total_tokens: 1410000, total_input_tokens: 890000, total_output_tokens: 290000, total_cache_tokens: 230000, total_cost: 5.25, total_actual_cost: 4.35, average_duration_ms: 1340 },
  "2026-12-06": { total_requests: 275, total_tokens: 1180000, total_input_tokens: 740000, total_output_tokens: 250000, total_cache_tokens: 190000, total_cost: 4.4, total_actual_cost: 3.68, average_duration_ms: 1260 },
  "2026-12-07": { total_requests: 390, total_tokens: 1740000, total_input_tokens: 1090000, total_output_tokens: 360000, total_cache_tokens: 290000, total_cost: 6.5, total_actual_cost: 5.42, average_duration_ms: 1410 },
  "2026-12-08": { total_requests: 420, total_tokens: 1950000, total_input_tokens: 1220000, total_output_tokens: 410000, total_cache_tokens: 320000, total_cost: 7.1, total_actual_cost: 6.12, average_duration_ms: 1390 },
  "2026-12-09": { total_requests: 215, total_tokens: 960000, total_input_tokens: 610000, total_output_tokens: 200000, total_cache_tokens: 150000, total_cost: 3.6, total_actual_cost: 2.98, average_duration_ms: 1050 },
};

const PREV_7D_STATS = {
  total_requests: 1700,
  total_tokens: 7800000,
  total_input_tokens: 4900000,
  total_output_tokens: 1600000,
  total_cache_tokens: 1300000,
  total_cost: 38.0,
  total_actual_cost: 32.0,
  average_duration_ms: 1450,
};

const CURRENT_7D_STATS = {
  total_requests: 2045,
  total_tokens: 9150000,
  total_input_tokens: 5750000,
  total_output_tokens: 1920000,
  total_cache_tokens: 1480000,
  total_cost: 34.0,
  total_actual_cost: 28.5,
  average_duration_ms: 1255,
};

function createMcpFixtureHost(options = {}) {
  const calls = [];
  const delayMs = options.delayMs || 0;

  const host = {
    async request(req) {
      if (delayMs > 0) {
        await new Promise((r) => setTimeout(r, delayMs));
      }
      const parsedBody = req.body ? JSON.parse(req.body) : {};
      const toolName = parsedBody?.params?.name || "unknown";
      const args = parsedBody?.params?.arguments || {};
      const q = args.query && typeof args.query === "object" ? args.query : args;
      calls.push({ url: req.url, toolName, args, query: q });

      const wrapToolResult = (data) => ({
        status: 200,
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: parsedBody.id || 1,
          result: {
            content: [{ type: "text", text: JSON.stringify(data) }],
          },
        }),
      });

      if (toolName === "user_get_profile") {
        return wrapToolResult({ username: "helton", email: "helton@cortexx.ai", balance: 142.5 });
      }
      if (toolName === "user_get_dashboard") {
        return wrapToolResult({
          today_requests: 215,
          today_tokens: 960000,
          today_cost: 3.6,
          today_actual_cost: 2.98,
          total_requests: 2045,
          total_tokens: 9150000,
          total_cost: 34.0,
          total_actual_cost: 28.5,
        });
      }
      if (toolName === "user_get_usage_stats") {
        const s = String(q.start_date || "");
        const e = String(q.end_date || "");
        if (s && s === e && DAILY_FIXTURES[s]) {
          return wrapToolResult(DAILY_FIXTURES[s]);
        }
        if (e && e < "2026-12-03") {
          return wrapToolResult(PREV_7D_STATS);
        }
        return wrapToolResult(CURRENT_7D_STATS);
      }
      if (toolName === "user_list_usage") {
        return wrapToolResult({
          items: [
            { id: 1, model: "claude-sonnet-4-6", api_key_id: 101, session_id: "buzz-agent:arquiteto", input_tokens: 450000, output_tokens: 120000, total_tokens: 570000, actual_cost: 14.2, total_cost: 16.5, duration_ms: 1320, created_at: "2026-12-09T11:00:00Z" },
            { id: 2, model: "gpt-5.4", api_key_id: 101, session_id: "buzz-agent:revisor", input_tokens: 320000, output_tokens: 90000, total_tokens: 410000, actual_cost: 9.1, total_cost: 10.8, duration_ms: 1100, created_at: "2026-12-09T11:10:00Z" },
            { id: 3, model: "gemini-2.5-pro", api_key_id: 102, session_id: "buzz-agent:arquiteto", input_tokens: 280000, output_tokens: 75000, total_tokens: 355000, actual_cost: 5.2, total_cost: 6.7, duration_ms: 980, created_at: "2026-12-09T11:20:00Z" },
          ],
          total: 3,
          page: 1,
          page_size: 100,
          pages: 1,
        });
      }
      if (toolName === "user_list_api_keys") {
        return wrapToolResult({
          items: [
            { id: 101, name: "buzz-prod", status: "active", quota: 100, quota_used: 23.3, last_used_at: "2026-12-09T11:10:00Z" },
            { id: 102, name: "buzz-gemini", status: "active", quota: 50, quota_used: 5.2, last_used_at: "2026-12-09T11:20:00Z" },
          ],
          total: 2,
          page: 1,
          page_size: 100,
          pages: 1,
        });
      }
      return wrapToolResult({});
    },
  };

  return { host, calls };
}

// ── Testes T173 ──────────────────────────────────────────────────────────────

test("T173: helpers de seleção múltipla, janela anterior e variação percentual funcionam corretamente", () => {
  assert.deepEqual(ALL_USAGE_TREND_METRICS, ["actual_cost", "requests", "total_tokens"]);

  // T209: clique simples seleciona exclusivamente a métrica clicada
  assert.deepEqual(toggleUsageTrendMetric(ALL_USAGE_TREND_METRICS, "requests"), ["requests"]);

  // ⌘/Ctrl+clique (multi: true) desmarca Tokens -> ficam 2 métricas
  const two = toggleUsageTrendMetric(ALL_USAGE_TREND_METRICS, "total_tokens", { multi: true });
  assert.deepEqual(two, ["actual_cost", "requests"]);

  // ⌘/Ctrl+clique desmarca Requisições -> fica 1 métrica (Custo)
  const one = toggleUsageTrendMetric(two, "requests", { multi: true });
  assert.deepEqual(one, ["actual_cost"]);

  // Não permite desmarcar a última métrica restante
  const stillOne = toggleUsageTrendMetric(one, "actual_cost", { multi: true });
  assert.deepEqual(stillOne, ["actual_cost"]);

  // Clicar em "Todas" volta para as 3 métricas
  const backAll = toggleUsageTrendMetric(one, "all");
  assert.deepEqual(backAll, ["actual_cost", "requests", "total_tokens"]);

  // Janela anterior de 7d (2026-12-03..2026-12-09) deve ser 2026-11-26..2026-12-02
  const prev = resolvePreviousUsagePeriodRange({
    period: "7d",
    start_date: "2026-12-03",
    end_date: "2026-12-09",
    granularity: "day",
    timezone: "America/Sao_Paulo",
  });
  assert.equal(prev.start_date, "2026-11-26");
  assert.equal(prev.end_date, "2026-12-02");

  // Variação de custo (menor é melhor -> negativo fica "ok")
  const costDown = computePeriodDelta(28.5, 32.0, true);
  assert.equal(costDown.pct, -11);
  assert.equal(costDown.tone, "ok");
  assert.match(costDown.label, /−11% vs período anterior/);

  // Variação de requisições (maior é positivo -> "+20% vs período anterior")
  const reqUp = computePeriodDelta(2045, 1700, false);
  assert.equal(reqUp.pct, 20);
  assert.equal(reqUp.tone, "ok");
  assert.match(reqUp.label, /\+20% vs período anterior/);
});

test("T173: modo padrão 'Todas' renderiza 3 pequenos múltiplos empilhados com eixo compartilhado, totais, variações e cursor sincronizado", async () => {
  const storage = makeMemoryStorage();
  const { host } = createMcpFixtureHost();
  const { React, renderAndFlush } = createMiniReactHarness();
  const UsageTab = createUsageTabComponent({ react: React, host });

  const tree = await renderAndFlush(UsageTab, {
    token: "mcp_at_test_173",
    storage,
    now: () => FIXED_NOW,
  });

  // Modo padrão deve ser "multiples" com as 3 métricas selecionadas
  const trendSection = findNodes(tree, (n) => n.props?.["data-section"] === "usage-trend")[0];
  assert.ok(trendSection, "Seção de tendência deve existir");
  assert.equal(trendSection.props["data-trend-mode"], "multiples");
  assert.equal(trendSection.props["data-selected-metrics"], "actual_cost,requests,total_tokens");

  // 3 pequenos múltiplos empilhados (Custo, Requisições, Tokens)
  const multipleRows = findNodes(tree, (n) => Boolean(n.props?.["data-multiple-series"]));
  assert.equal(multipleRows.length, 3, "Modo Todas deve empilhar exatamente 3 pequenos múltiplos");
  assert.deepEqual(
    multipleRows.map((r) => r.props["data-multiple-series"]),
    ["actual_cost", "requests", "total_tokens"]
  );

  // Eixo temporal único compartilhado
  const sharedAxis = findNodes(tree, (n) => n.props?.["data-shared-time-axis"] === "true");
  assert.equal(sharedAxis.length, 1, "Deve haver exatamente 1 eixo temporal compartilhado abaixo dos 3 múltiplos");

  // Totais e variações vs período anterior presentes em cada múltiplo
  const totals = findNodes(tree, (n) => Boolean(n.props?.["data-multiple-total"]));
  const deltas = findNodes(tree, (n) => Boolean(n.props?.["data-multiple-delta"]));
  assert.equal(totals.length, 3);
  assert.equal(deltas.length, 3);
  const fullText = collectText(tree).join(" ");
  assert.match(fullText, /US\$ 28,50/);
  assert.match(fullText, /2\.045/);
  assert.match(fullText, /9,15M/);
  assert.match(fullText, /−11% vs período anterior/);
  assert.match(fullText, /\+20% vs período anterior/);

  // Segmento tracejado para "hoje, parcial" (2026-12-09)
  const partialSegments = findNodes(tree, (n) => n.props?.["data-partial-today-segment"] === "true");
  assert.equal(partialSegments.length, 3, "Cada múltiplo deve tracejar o último trecho (hoje, parcial)");

  // Gradientes SVG distintos nos 3 múltiplos
  const gradients = findNodes(tree, (n) => n.type === "linearGradient" && typeof n.props?.id === "string");
  const gradIds = new Set(gradients.map((g) => g.props.id));
  assert.equal(gradIds.size, 3, "Os 3 pequenos múltiplos devem usar IDs de degradê SVG distintos");

  // Cursor sincronizado: passar o mouse no índice 4 (07/12) destaca o dia nas 3 métricas simultaneamente
  const hitRect = findNodes(
    tree,
    (n) => n.type === "rect" && String(n.props?.["data-multiple-hit-index"]) === "4"
  )[0];
  assert.ok(hitRect, "Área de hit para o dia 4 (07/12) deve existir");
  hitRect.props.onMouseEnter();

  const hoveredTree = await renderAndFlush(UsageTab, {
    token: "mcp_at_test_173",
    storage,
    now: () => FIXED_NOW,
  });

  const syncCursors = findNodes(hoveredTree, (n) => n.props?.["data-sync-cursor"] === "true");
  assert.equal(syncCursors.length, 3, "Cursor sincronizado deve aparecer nos 3 pequenos múltiplos ao mesmo tempo");

  const readout = findNodes(hoveredTree, (n) => n.props?.["data-sync-readout"] === "true")[0];
  assert.ok(readout, "Leitura sincronizada do dia focado deve aparecer");
  const readoutText = collectText(readout).join(" ");
  assert.ok(readoutText.includes("07/12"), `Readout deve citar o dia 07/12, veio: ${readoutText}`);
  assert.ok(readoutText.includes("US$ 5,42"), `Readout deve exibir custo do dia, veio: ${readoutText}`);
  assert.ok(readoutText.includes("390"), `Readout deve exibir requisições do dia, veio: ${readoutText}`);
  assert.ok(readoutText.includes("1,74M"), `Readout deve exibir tokens do dia, veio: ${readoutText}`);
});

test("T173: seleção individual alterna entre 3 múltiplos, 2 múltiplos e 1 TrendAreaChart grande", async () => {
  const storage = makeMemoryStorage();
  const { host } = createMcpFixtureHost();
  const { React, renderAndFlush } = createMiniReactHarness();
  const UsageTab = createUsageTabComponent({ react: React, host });

  let tree = await renderAndFlush(UsageTab, {
    token: "mcp_at_test_173",
    storage,
    now: () => FIXED_NOW,
  });

  // ⌘+clique desmarca Tokens -> 2 pequenos múltiplos
  const tokensChip = findNodes(tree, (n) => n.props?.["data-metric-chip"] === "total_tokens")[0];
  tokensChip.props.onClick({ metaKey: true });
  tree = await renderAndFlush(UsageTab, { token: "mcp_at_test_173", storage, now: () => FIXED_NOW });

  assert.equal(findNodes(tree, (n) => Boolean(n.props?.["data-multiple-series"])).length, 2);
  assert.equal(
    findNodes(tree, (n) => n.props?.["data-section"] === "usage-trend")[0].props["data-trend-mode"],
    "multiples"
  );

  // ⌘+clique desmarca Requisições -> 1 métrica (Custo) em TrendAreaChart grande
  const reqChip = findNodes(tree, (n) => n.props?.["data-metric-chip"] === "requests")[0];
  reqChip.props.onClick({ metaKey: true });
  tree = await renderAndFlush(UsageTab, { token: "mcp_at_test_173", storage, now: () => FIXED_NOW });

  assert.equal(findNodes(tree, (n) => Boolean(n.props?.["data-multiple-series"])).length, 0);
  assert.equal(
    findNodes(tree, (n) => n.props?.["data-section"] === "usage-trend")[0].props["data-trend-mode"],
    "single"
  );
  const trendAreaSvg = findNodes(
    findNodes(tree, (n) => n.props?.["data-section"] === "usage-trend")[0],
    (n) => n.type === "svg" && n.props?.role === "img"
  )[0];
  assert.ok(trendAreaSvg, "Com 1 métrica selecionada deve renderizar TrendAreaChart grande");

  // Clica em "Todas" -> volta para 3 pequenos múltiplos
  const allChip = findNodes(tree, (n) => n.props?.["data-metric-chip"] === "all")[0];
  allChip.props.onClick();
  tree = await renderAndFlush(UsageTab, { token: "mcp_at_test_173", storage, now: () => FIXED_NOW });
  assert.equal(findNodes(tree, (n) => Boolean(n.props?.["data-multiple-series"])).length, 3);
});

test("T173: dia fechado (< hoje) nunca é refetched na segunda carga; somente hoje vai à rede", async () => {
  const storage = makeMemoryStorage();
  const { host, calls } = createMcpFixtureHost();

  // 1ª carga (cache frio) — 7 dias (6 fechados + hoje)
  const mcp1 = createNexusMindMcpClient(
    { host },
    { getToken: () => "mcp_at_test_173", storage, now: () => FIXED_NOW.getTime() }
  );
  const res1 = await mcp1.fetchDailyUsageCurve({
    start_date: "2026-12-03",
    end_date: "2026-12-09",
    timezone: "America/Sao_Paulo",
    todayDateKey: "2026-12-09",
  });
  assert.equal(res1.data.trend.length, 7);
  assert.equal(calls.length, 7, "Na 1ª carga fria deve buscar os 7 dias");

  // 2ª carga 30 minutos depois (mesmo dia): os 6 dias fechados vêm do cache permanente, só hoje (2026-12-09) vai à rede
  calls.length = 0;
  const mcp2 = createNexusMindMcpClient(
    { host },
    {
      getToken: () => "mcp_at_test_173",
      storage,
      now: () => FIXED_NOW.getTime() + 30 * 60_000,
    }
  );
  const res2 = await mcp2.fetchDailyUsageCurve({
    start_date: "2026-12-03",
    end_date: "2026-12-09",
    timezone: "America/Sao_Paulo",
    todayDateKey: "2026-12-09",
  });
  assert.equal(res2.data.trend.length, 7);
  assert.equal(calls.length, 1, `Na 2ª carga só hoje deve ir à rede, foram ${calls.length} chamadas`);
  assert.equal(calls[0].query.start_date, "2026-12-09");
  assert.equal(calls[0].query.end_date, "2026-12-09");
});

test("T173: cache compartilhado entre Visão geral (loadOverviewData) e Uso (SWR imediato + zero refetch de dias fechados)", async () => {
  const storage = makeMemoryStorage();
  const { host, calls } = createMcpFixtureHost();

  // 1. Usuário abre Visão geral primeiro -> aquece cache compartilhado dos 7 dias
  await loadOverviewData(
    { host },
    {
      token: "mcp_at_test_173",
      storage,
      nowMs: FIXED_NOW.getTime(),
    }
  );

  // Confirma que a chave de cache diário é agnóstica de timezone local
  assert.equal(buildDailyUsageCacheKey("2026-12-08"), "nm_mcp_day_v1:2026-12-08");
  const sharedCurve = readCachedDailyUsageCurve(storage, {
    start_date: "2026-12-03",
    end_date: "2026-12-09",
  });
  assert.ok(sharedCurve && sharedCurve.points.length === 7, "Visão geral deve popular os 7 dias no cache compartilhado");

  // 2. Usuário navega para aba Uso -> leitura síncrona SWR retorna imediatamente sem tocar na rede
  calls.length = 0;
  const swrBundle = readCachedUsageTabBundle(storage, "7d", { now: FIXED_NOW });
  assert.ok(swrBundle, "readCachedUsageTabBundle deve devolver bundle imediato do cache compartilhado");
  assert.equal(swrBundle.snapshot.status, "stale");
  assert.equal(swrBundle.snapshot.data.trend.length, 7);
  assert.equal(calls.length, 0, "Leitura SWR não pode disparar nenhuma requisição de rede");

  // 3. Revalidação da aba Uso aproveita os 6 dias fechados da Visão geral (nenhum dia fechado refetched)
  await fetchUsageAboveFoldViaMcp(
    { host },
    "7d",
    {
      now: new Date(FIXED_NOW.getTime() + 10 * 60_000),
      getToken: () => "mcp_at_test_173",
      storage,
    }
  );
  const closedDayCalls = calls.filter(
    (c) =>
      c.toolName === "user_get_usage_stats" &&
      c.query.start_date === c.query.end_date &&
      c.query.start_date < "2026-12-09"
  );
  assert.equal(
    closedDayCalls.length,
    0,
    `Uso não deve refazer fetch dos dias fechados já carregados pela Visão geral (encontrado: ${closedDayCalls.length})`
  );
});

test("T173: IntersectionObserver adia blocos abaixo da dobra (modelos, erros, chaves, agentes) até entrarem no viewport", async () => {
  const storage = makeMemoryStorage();
  const { host, calls } = createMcpFixtureHost();
  const { React, renderAndFlush } = createMiniReactHarness();

  // Mock de IntersectionObserver controlado pelo teste
  let triggerIntersect = null;
  const prevIO = globalThis.IntersectionObserver;
  globalThis.IntersectionObserver = class MockIntersectionObserver {
    constructor(cb) {
      this._cb = cb;
      triggerIntersect = () => cb([{ isIntersecting: true }]);
    }
    observe() {}
    disconnect() {}
  };

  try {
    const UsageTab = createUsageTabComponent({ react: React, host });
    const treeBeforeScroll = await renderAndFlush(UsageTab, {
      token: "mcp_at_test_173",
      storage,
      now: () => FIXED_NOW,
    });

    // Antes da interseção: nenhuma chamada de logs ou api keys deve ter sido disparada
    const belowFoldCallsBefore = calls.filter(
      (c) => c.toolName === "user_list_usage" || c.toolName === "user_list_api_keys"
    );
    assert.equal(
      belowFoldCallsBefore.length,
      0,
      "Blocos abaixo da dobra não devem disparar chamadas antes do IntersectionObserver"
    );
    const belowWrapperBefore = findNodes(treeBeforeScroll, (n) => n.props?.["data-below-fold"] === "true")[0];
    assert.equal(belowWrapperBefore.props["data-below-fold-visible"], "false");

    // Acima da dobra já está pronto (3 pequenos múltiplos visíveis)
    assert.equal(findNodes(treeBeforeScroll, (n) => Boolean(n.props?.["data-multiple-series"])).length, 3);

    // Simula scroll trazendo abaixo da dobra para o viewport
    assert.equal(typeof triggerIntersect, "function");
    triggerIntersect();

    const treeAfterScroll = await renderAndFlush(UsageTab, {
      token: "mcp_at_test_173",
      storage,
      now: () => FIXED_NOW,
    });

    const belowFoldCallsAfter = calls.filter(
      (c) => c.toolName === "user_list_usage" || c.toolName === "user_list_api_keys"
    );
    assert.ok(
      belowFoldCallsAfter.length >= 2,
      "Após interseção deve carregar logs (ranking/agentes) e chaves de API"
    );

    // Ranking de modelos agora renderiza BrandIcon antes de cada modelo
    const modelsSection = findNodes(treeAfterScroll, (n) => n.props?.["data-section"] === "usage-models")[0];
    const brandIcons = findNodes(modelsSection, (n) => Boolean(n.props?.["data-brand"]));
    assert.equal(brandIcons.length, 3, "Cada modelo do ranking deve exibir BrandIcon antes do nome");
    const brandNames = brandIcons.map((n) => n.props["data-brand"]);
    assert.deepEqual(brandNames, ["claude", "openai", "gemini"], "BrandIcon deve corresponder às marcas reais dos modelos no ranking");
  } finally {
    if (prevIO === undefined) {
      delete globalThis.IntersectionObserver;
    } else {
      globalThis.IntersectionObserver = prevIO;
    }
  }
});

test("T173b: degradê translúcido (22% -> 0), chips sem marcar todos em Todas, plural pt-BR e tokens inline sem chips duplicados", async () => {
  // 1. Pluralização pt-BR (Intl.PluralRules)
  assert.equal(formatUsageCountPtBr(1, "requisição", "requisições"), "1 requisição");
  assert.equal(formatUsageCountPtBr(0, "requisição", "requisições"), "0 requisições");
  assert.equal(formatUsageCountPtBr(2, "requisição", "requisições"), "2 requisições");
  assert.equal(formatUsagePluralWord(1, "ocorrência", "ocorrências"), "ocorrência");
  assert.equal(formatUsagePluralWord(3, "ocorrência", "ocorrências"), "ocorrências");

  const storage = makeMemoryStorage();
  const { host } = createMcpFixtureHost();
  const { React, renderAndFlush } = createMiniReactHarness();
  const UsageTab = createUsageTabComponent({ react: React, host });

  let tree = await renderAndFlush(UsageTab, {
    token: "mcp_at_test_173b",
    storage,
    now: () => FIXED_NOW,
  });

  // 2. Degradê translúcido (~22% no topo -> 0 na base) em todos os <stop>
  const stops = findNodes(tree, (n) => n.type === "stop");
  assert.equal(stops.length, 6, "3 pequenos múltiplos devem ter 2 <stop> cada");
  const topStops = stops.filter((s) => s.props?.offset === "0%");
  const bottomStops = stops.filter((s) => s.props?.offset === "100%");
  for (const s of topStops) {
    assert.equal(String(s.props.stopOpacity), "0.22");
    assert.equal(String(s.props.style?.stopOpacity), "0.22");
  }
  for (const s of bottomStops) {
    assert.equal(String(s.props.stopOpacity), "0");
    assert.equal(String(s.props.style?.stopOpacity), "0");
  }

  // 3. Chips: em "Todas", somente o chip "Todas" fica data-active="true"
  const chipAll = findNodes(tree, (n) => n.props?.["data-metric-chip"] === "all")[0];
  const chipCost = findNodes(tree, (n) => n.props?.["data-metric-chip"] === "actual_cost")[0];
  const chipReq = findNodes(tree, (n) => n.props?.["data-metric-chip"] === "requests")[0];
  const chipTok = findNodes(tree, (n) => n.props?.["data-metric-chip"] === "total_tokens")[0];
  assert.equal(chipAll.props["data-active"], "true");
  assert.equal(chipCost.props["data-active"], "false");
  assert.equal(chipReq.props["data-active"], "false");
  assert.equal(chipTok.props["data-active"], "false");

  // Ao desmarcar Tokens com ⌘+clique -> "Todas" fica inativo e somente Custo + Requisições ficam ativos
  chipTok.props.onClick({ metaKey: true });
  tree = await renderAndFlush(UsageTab, { token: "mcp_at_test_173b", storage, now: () => FIXED_NOW });
  assert.equal(findNodes(tree, (n) => n.props?.["data-metric-chip"] === "all")[0].props["data-active"], "false");
  assert.equal(findNodes(tree, (n) => n.props?.["data-metric-chip"] === "actual_cost")[0].props["data-active"], "true");
  assert.equal(findNodes(tree, (n) => n.props?.["data-metric-chip"] === "requests")[0].props["data-active"], "true");
  assert.equal(findNodes(tree, (n) => n.props?.["data-metric-chip"] === "total_tokens")[0].props["data-active"], "false");

  // 4. Ranking de modelos: tokens inline (secondaryLabel) sem linha duplicada de chips + plural singular correto
  const modelsSection = findNodes(tree, (n) => n.props?.["data-section"] === "usage-models")[0];
  const modelsText = collectText(modelsSection).join(" ");
  assert.ok(!modelsText.includes("1 requisições"), `Não deve haver "1 requisições" no Ranking: ${modelsText}`);
  assert.ok(modelsText.includes("1 requisição"), `Deve usar singular "1 requisição": ${modelsText}`);
  const inlineTokens = findNodes(modelsSection, (n) => n.props?.["data-bar-secondary"] === "true");
  assert.equal(inlineTokens.length, 3, "Cada linha do Ranking de modelos deve exibir tokens inline");
  const duplicateChips = findNodes(modelsSection, (n) => n.props?.className === "nm-metric-chip");
  assert.equal(duplicateChips.length, 0, "Linha duplicada de chips de tokens deve ter sido removida do Ranking de modelos");
});

test("T173 GUARDA ESTÁTICA: zero hex em TrendMultiplesChart.ts e UsageTab.tsx, sem gráfico único com 3 escalas sobrepostas", () => {
  const multiplesSrc = fs.readFileSync(path.resolve(__dirname, "src/ui/TrendMultiplesChart.ts"), "utf8");
  const usageSrc = fs.readFileSync(path.resolve(__dirname, "src/views/UsageTab.tsx"), "utf8");

  assert.equal((multiplesSrc.match(/#[0-9a-fA-F]{3,8}\b/g) || []).length, 0, "TrendMultiplesChart.ts não pode ter hex");
  assert.equal((usageSrc.match(/#[0-9a-fA-F]{3,8}\b/g) || []).length, 0, "UsageTab.tsx não pode ter hex");
  assert.ok(usageSrc.includes("createTrendMultiplesChartComponent"), "UsageTab.tsx deve usar TrendMultiplesChart");
  assert.ok(usageSrc.includes("renderBrandIcon"), "UsageTab.tsx deve renderizar BrandIcon no ranking de modelos");
  assert.ok(usageSrc.includes("IntersectionObserver"), "UsageTab.tsx deve usar IntersectionObserver");
});
