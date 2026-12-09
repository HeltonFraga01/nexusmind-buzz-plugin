import test from "node:test";
import assert from "node:assert/strict";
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
  aggregateUsageLogsByApiKey,
  computeCostBarValue,
  createOverviewTabComponent,
  createQualityTabComponent,
  fetchUsageBelowFoldViaMcp,
  mapResourceStateToDataAge,
  mergeApiKeysWithUsage,
  resolveAggregateStatus,
  runModelQualityProbe,
} = mod;

function createFakeReactHarness() {
  const states = [];
  const effects = [];
  const memos = [];
  const refs = [];
  let stateIdx = 0;
  let effectIdx = 0;
  let memoIdx = 0;
  let refIdx = 0;
  let pendingRerender = false;

  const React = {
    Fragment: Symbol("Fragment"),
    createElement(type, props, ...children) {
      return { type, props: props || {}, children: children.flat(Infinity) };
    },
    useState(initial) {
      const i = stateIdx++;
      if (!(i in states)) {
        states[i] = typeof initial === "function" ? initial() : initial;
      }
      const setState = (next) => {
        const prev = states[i];
        states[i] = typeof next === "function" ? next(prev) : next;
        pendingRerender = true;
      };
      return [states[i], setState];
    },
    useRef(initial) {
      const i = refIdx++;
      if (!(i in refs)) {
        refs[i] = { current: initial };
      }
      return refs[i];
    },
    useMemo(fn, deps) {
      const i = memoIdx++;
      const prev = memos[i];
      const changed =
        !prev ||
        !deps ||
        deps.length !== prev.deps.length ||
        deps.some((d, idx) => !Object.is(d, prev.deps[idx]));
      if (changed) {
        memos[i] = { value: fn(), deps: deps || [] };
      }
      return memos[i].value;
    },
    useCallback(fn, deps) {
      return React.useMemo(() => fn, deps);
    },
    useEffect(fn, deps) {
      const i = effectIdx++;
      const prev = effects[i];
      const changed =
        !prev ||
        !deps ||
        deps.length !== prev.deps.length ||
        deps.some((d, idx) => !Object.is(d, prev.deps[idx]));
      if (changed) {
        effects[i] = { fn, deps: deps || [], pending: true, cleanup: prev?.cleanup };
      }
    },
  };

  function expandTree(node) {
    if (node == null || typeof node === "boolean" || typeof node === "string" || typeof node === "number") {
      return node;
    }
    if (Array.isArray(node)) {
      return node.map(expandTree);
    }
    if (typeof node === "object" && typeof node.type === "function") {
      const subProps = { ...(node.props || {}) };
      if (node.children && node.children.length > 0 && subProps.children === undefined) {
        subProps.children = node.children.length === 1 ? node.children[0] : node.children;
      }
      return expandTree(node.type(subProps));
    }
    if (typeof node === "object") {
      return {
        ...node,
        children: Array.isArray(node.children) ? node.children.map(expandTree) : [],
      };
    }
    return node;
  }

  async function renderAndFlush(Component, props) {
    let tree = null;
    for (let pass = 0; pass < 4; pass++) {
      stateIdx = 0;
      effectIdx = 0;
      memoIdx = 0;
      refIdx = 0;
      pendingRerender = false;
      tree = expandTree(Component(props));
      let ranEffect = false;
      for (const eff of effects) {
        if (eff && eff.pending) {
          eff.pending = false;
          ranEffect = true;
          if (typeof eff.cleanup === "function") eff.cleanup();
          eff.cleanup = eff.fn();
        }
      }
      await new Promise((r) => setTimeout(r, 10));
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
    for (const child of node) collectText(child, out);
    return out;
  }
  if (typeof node === "object") {
    if (Array.isArray(node.children)) {
      for (const child of node.children) collectText(child, out);
    } else if (node.props && node.props.children !== undefined) {
      collectText(node.props.children, out);
    }
  }
  return out;
}

function findNodes(node, predicate, out = []) {
  if (!node || typeof node !== "object") return out;
  if (Array.isArray(node)) {
    for (const child of node) findNodes(child, predicate, out);
    return out;
  }
  if (predicate(node)) out.push(node);
  if (Array.isArray(node.children)) {
    for (const child of node.children) findNodes(child, predicate, out);
  }
  if (node.props && node.props.children !== undefined) {
    findNodes(node.props.children, predicate, out);
  }
  return out;
}

test("T205.1: Chaves de API separa Hoje de Acumulado e busca Hoje real de chaves fora da amostra de 500 logs (ex.: AntiGravity)", async () => {
  const now = new Date("2026-12-09T20:10:00-03:00");

  const fakeMcp = {
    async fetchPaginatedUsageLogs() {
      const items = [
        {
          id: 1,
          api_key_id: 10,
          model: "gpt-5.4",
          input_tokens: 1000,
          output_tokens: 200,
          total_tokens: 1200,
          cost: 2.0,
          actual_cost: 2.0,
          created_at: "2026-12-09T19:50:00-03:00",
        },
        {
          id: 2,
          api_key_id: 10,
          model: "gpt-5.4",
          input_tokens: 5000,
          output_tokens: 1000,
          total_tokens: 6000,
          cost: 10.0,
          actual_cost: 10.0,
          created_at: "2026-12-08T15:00:00-03:00",
        },
      ];
      return {
        status: "live",
        data: {
          items,
          total: 2500,
          pagesFetched: 5,
          maxPages: 5,
          pageSize: 100,
          truncated: true,
          sampleSize: items.length,
          notice: "amostra das últimas 2 requisições",
          byModel: [],
          byGroup: [],
          byApiKey: aggregateUsageLogsByApiKey(items, "2026-12-09"),
          byAgent: {
            agents: [],
            totals: {
              total_requests: 2,
              attributed_requests: 0,
              unattributed_requests: 2,
              total_cost: 12,
              actual_cost: 12,
            },
          },
        },
        fetched_at: now.toISOString(),
        source: "mcp",
        route: "mcp:user_list_usage(paginated)",
      };
    },
    async listApiKeys() {
      return {
        status: "live",
        data: {
          items: [
            {
              id: 10,
              name: "OpenAI-Saldo",
              status: "active",
              quota: 0,
              quota_used: 120.0,
              last_used_at: "2026-12-09T19:50:00-03:00",
            },
            {
              id: 20,
              name: "AntiGravity",
              status: "active",
              quota: 0,
              quota_used: 45.5,
              last_used_at: "2026-12-09T20:04:00-03:00",
            },
            {
              id: 30,
              name: "Grok",
              status: "active",
              quota: 0,
              quota_used: 18.0,
              last_used_at: "2026-12-06T12:00:00-03:00",
            },
          ],
          total: 3,
          page: 1,
          page_size: 100,
          pages: 1,
        },
        fetched_at: now.toISOString(),
        source: "mcp",
        route: "mcp:user_list_api_keys",
      };
    },
    async getUsageStats(params) {
      if (params.api_key_id === 10) {
        return {
          status: "live",
          data: {
            total_actual_cost: 38.4,
            total_cost: 38.4,
            total_requests: 120,
            total_tokens: 500000,
            total_input_tokens: 400000,
            total_output_tokens: 100000,
            average_duration_ms: 900,
          },
          fetched_at: now.toISOString(),
          source: "mcp",
          route: "mcp:user_get_usage_stats",
        };
      }
      if (params.api_key_id === 20) {
        return {
          status: "live",
          data: {
            total_actual_cost: 7.25,
            total_cost: 7.25,
            total_requests: 18,
            total_tokens: 80000,
            total_input_tokens: 60000,
            total_output_tokens: 20000,
            average_duration_ms: 700,
          },
          fetched_at: now.toISOString(),
          source: "mcp",
          route: "mcp:user_get_usage_stats",
        };
      }
      return {
        status: "empty",
        data: {
          total_actual_cost: 0,
          total_cost: 0,
          total_requests: 0,
          total_tokens: 0,
          total_input_tokens: 0,
          total_output_tokens: 0,
          average_duration_ms: 0,
        },
        fetched_at: now.toISOString(),
        source: "mcp",
        route: "mcp:user_get_usage_stats",
      };
    },
  };

  const below = await fetchUsageBelowFoldViaMcp(
    {},
    {
      period: "7d",
      start_date: "2026-12-03",
      end_date: "2026-12-09",
      granularity: "day",
      timezone: "America/Sao_Paulo",
    },
    { now, mcpClient: fakeMcp }
  );

  const rows = mergeApiKeysWithUsage(below.apiKeys.data.items, below.apiKeysUsage.data.stats);
  const byName = Object.fromEntries(rows.map((r) => [r.name, r]));

  assert.equal(byName["OpenAI-Saldo"].today_cost, 38.4);
  assert.equal(byName["OpenAI-Saldo"].total_cost, 120.0);
  assert.notEqual(byName["OpenAI-Saldo"].today_cost, byName["OpenAI-Saldo"].total_cost);

  assert.equal(byName["AntiGravity"].today_cost, 7.25);
  assert.equal(byName["AntiGravity"].total_cost, 45.5);

  assert.equal(byName["Grok"].today_cost, 0);
  assert.equal(byName["Grok"].total_cost, 18.0);
});

test("T205.2: Ranking de modelos e Por agente mantêm barra proporcional ao custo (US$ 0,00 nunca ganha barra 100%)", () => {
  const models = [
    { model: "claude-opus-4-6", actual_cost: 2.5, requests: 10 },
    { model: "gpt-5.4", actual_cost: 1.25, requests: 20 },
    { model: "nemotron-3.5-bolt-e4b", actual_cost: 0, requests: 3 },
  ];
  const maxCost = Math.max(...models.map((m) => m.actual_cost));
  const values = models.map((m) => computeCostBarValue(m.actual_cost, maxCost, m.requests));

  assert.deepEqual(values, [2.5, 1.25, 0]);
  assert.ok(values[2] === 0 && values[0] > values[1] && values[1] > values[2]);

  const freeOnly = [
    { model: "m-a:free", actual_cost: 0, requests: 12 },
    { model: "m-b:free", actual_cost: 0, requests: 4 },
  ];
  assert.deepEqual(
    freeOnly.map((m) => computeCostBarValue(m.actual_cost, 0, m.requests)),
    [12, 4]
  );
});

test("T205.3: Selo de origem distingue cache de ao vivo tanto na aba Uso quanto na Visão geral", async () => {
  assert.equal(
    mapResourceStateToDataAge({
      status: "live",
      data: { total_actual_cost: 100 },
      fetched_at: "2026-12-09T19:00:00Z",
      source: "cache",
      route: "mcp:user_get_usage_stats",
    }),
    "stale"
  );
  assert.equal(
    mapResourceStateToDataAge({
      status: "live",
      data: { total_actual_cost: 100 },
      fetched_at: "2026-12-09T20:00:00Z",
      source: "mcp",
      route: "mcp:user_get_usage_stats",
    }),
    "live"
  );

  const { React, renderAndFlush } = createFakeReactHarness();
  const OverviewTab = createOverviewTabComponent({ react: React });
  const nowMs = Date.parse("2026-12-09T20:10:00Z");
  const tree = await renderAndFlush(OverviewTab, {
    nowMs,
    initialSnapshot: {
      generatedAt: "2026-12-09T20:10:00Z",
      todayDateKey: "2026-12-09",
      balance: {
        status: "live",
        data: { balanceUsd: 500, username: "helton", email: null, activeApiKeys: 4 },
        fetched_at: "2026-12-09T20:10:00Z",
        source: "mcp",
        route: "mcp:user_get_profile",
      },
      trend: {
        status: "live",
        data: {
          points: [
            { date: "2026-12-08", labelShort: "8 dez", cost: 58.5, tokens: 100000, requests: 50, isPartialToday: false },
            { date: "2026-12-09", labelShort: "9 dez", cost: 95.6, tokens: 200000, requests: 80, isPartialToday: true },
          ],
          average7d: { avgDailyCost: 58.5, avgDailyTokens: 100000, avgDailyRequests: 50, completeDaysUsed: 7, hasHistory: true },
          runway: {
            days: 8,
            avgDailyCost: 58.5,
            estimatedDateLabel: "17 de dezembro",
            sentence: "No ritmo dos últimos 7 dias (US$ 58,50/dia), dura cerca de 8 dias — até 17 de dezembro.",
            hasHistory: true,
          },
        },
        fetched_at: "2026-12-09T19:00:00Z",
        source: "cache",
        route: "mcp:user_get_usage_stats(daily_curve)",
      },
      today: {
        status: "live",
        data: {
          costUsd: 95.6,
          tokens: 200000,
          requests: 80,
          ttftMs: 850,
          costDelta: { pct: 10, label: "+10% contra o mesmo horário", tone: "warn" },
          tokensDelta: { pct: 5, label: "+5% contra o mesmo horário", tone: "warn" },
          requestsDelta: { pct: 2, label: "+2% contra o mesmo horário", tone: "warn" },
        },
        fetched_at: "2026-12-09T20:10:00Z",
        source: "mcp",
        route: "mcp:user_get_dashboard",
      },
      money: {
        status: "live",
        data: {
          groups: [],
          models: [],
          totalGroupCostUsd: 0,
          totalModelCostUsd: 0,
          sampleNotice: "amostra das últimas 500 requisições",
        },
        fetched_at: "2026-12-09T20:10:00Z",
        source: "mcp",
        route: "mcp:user_list_usage",
      },
      health: {
        status: "empty",
        data: [],
        fetched_at: "2026-12-09T20:10:00Z",
        source: "none",
        route: "local:router-telemetry",
      },
      agents: {
        status: "empty",
        data: {
          report: {
            agents: [],
            totals: {
              total_requests: 0,
              attributed_requests: 0,
              unattributed_requests: 0,
              total_cost: 0,
              actual_cost: 0,
            },
          },
          hasAttributedAgents: false,
        },
        fetched_at: "2026-12-09T20:10:00Z",
        source: "mcp",
        route: "mcp:user_list_usage",
      },
    },
  });

  const text = collectText(tree).join(" ");
  assert.ok(text.includes("Em cache"), "Bloco de curva vindo de source=cache deve exibir 'Em cache'");
  assert.ok(text.includes("Total real do servidor (hoje, parcial)"), "Card Hoje deve explicitar total real do servidor");
  assert.ok(text.includes("Média de 7 dias completos (exclui hoje parcial)"), "Hero deve explicitar janela da média de 7 dias completos");
});

test("T205.4: Qualidade exibe 'Benchmark local' (nunca 'Sem dados') quando há modelos medidos localmente, preenche KPIs e classifica auth_error", async () => {
  const emptyBundle = {
    dimensions: { status: "empty", data: null, fetched_at: null, source: "none" },
    snapshot: { status: "empty", data: null, fetched_at: null, source: "none" },
    models: { status: "empty", data: { items: [] }, fetched_at: null, source: "none" },
    matrix: { status: "empty", data: { items: [] }, fetched_at: null, source: "none" },
    errors: { status: "empty", data: { items: [] }, fetched_at: null, source: "none" },
  };
  const bench = {
    "gpt-5.4": {
      model: "gpt-5.4",
      group: "nexusmind_openai",
      testedAt: "2026-12-09T16:46:42Z",
      online: true,
      toolCallOk: true,
      streamOk: true,
      latencyMs: 1200,
      qualityScore: 95,
      errorKind: "ok",
    },
    "claude-sonnet-4-6": {
      model: "claude-sonnet-4-6",
      group: "nexusmind_anthropic",
      testedAt: "2026-12-09T16:46:42Z",
      online: false,
      toolCallOk: false,
      streamOk: false,
      latencyMs: 180,
      qualityScore: 0,
      httpStatus: 401,
      errorKind: "auth_error",
      errorMsg: "Chave local ausente para este grupo (cole a chave na aba Modelos)",
    },
  };

  const agg = resolveAggregateStatus(emptyBundle, bench);
  assert.equal(agg.status, "local_bench");
  assert.equal(agg.fetched_at, "2026-12-09T16:46:42Z");

  const { React, renderAndFlush } = createFakeReactHarness();
  const QualityTab = createQualityTabComponent({ react: React });
  const tree = await renderAndFlush(QualityTab, {
    initialBundle: emptyBundle,
    qualityBench: bench,
  });

  const text = collectText(tree).join(" ");
  assert.ok(text.includes("Benchmark local"), "Selo deve exibir 'Benchmark local' quando há modelos no bench");
  assert.ok(!text.includes("Sem dados"), "Não pode exibir 'Sem dados' ao lado de modelos medidos");
  assert.ok(text.includes("50.0%"), "Disponibilidade deve refletir 1/2 aprovados do benchmark local");
  assert.ok(text.includes("Indisponível via token MCP"), "TTFT deve informar honestamente indisponibilidade via MCP");
  assert.ok(text.includes("Sem chave local"), "Modelo com auth_error deve exibir 'Sem chave local' em Tool-calling");
  assert.ok(text.includes("(bench)"), "Coluna Duração deve exibir latência do benchmark local quando gateway está vazio");

  const measureBtns = findNodes(
    tree,
    (n) => n.type === "button" && n.props && n.props["data-quality-measure-now"] === "true"
  );
  assert.equal(measureBtns.length, 1, "Botão 'Medir agora' deve estar presente");
  assert.ok(!measureBtns[0].props.disabled, "Botão 'Medir agora' deve estar clicável");
});

test("T205.5: runModelQualityProbe classifica 401 com chave vazia ou API_KEY_REQUIRED como auth_error amigável", async () => {
  const ctx = {
    host: {
      async request() {
        return {
          status: 401,
          body: JSON.stringify({ code: "API_KEY_REQUIRED", message: "API key is required" }),
          headers: {},
        };
      },
    },
  };
  const res = await runModelQualityProbe(ctx, "claude-sonnet-4-6", {
    id: "nexusmind_anthropic",
    defaultKey: "",
  });
  assert.equal(res.online, false);
  assert.equal(res.errorKind, "auth_error");
  assert.ok(
    res.errorMsg.includes("Chave local ausente"),
    `Esperava mensagem clara de chave ausente, recebeu: ${res.errorMsg}`
  );
});

test("T205.6: docs/RASTREIO_DADOS.md existe e documenta todas as 3 abas e os 6 problemas", () => {
  const docPath = path.resolve(__dirname, "docs/RASTREIO_DADOS.md");
  assert.ok(fs.existsSync(docPath), "docs/RASTREIO_DADOS.md deve existir");
  const content = fs.readFileSync(docPath, "utf-8");
  for (const needle of [
    "Visão geral",
    "Uso",
    "Qualidade",
    "Chaves de API",
    "nemotron-3.5-bolt-e4b",
    "buzz-agent:",
    "channel-monitor-v2",
    "claude-sonnet-4-6",
    "claude-opus-4-6",
  ]) {
    assert.ok(content.includes(needle), `docs/RASTREIO_DADOS.md deve cobrir '${needle}'`);
  }
});
