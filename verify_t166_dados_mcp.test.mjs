import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const _globalMem = new Map();
if (!globalThis.localStorage) {
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    writable: true,
    value: {
      getItem: (k) => (_globalMem.has(String(k)) ? _globalMem.get(String(k)) : null),
      setItem: (k, v) => _globalMem.set(String(k), String(v)),
      removeItem: (k) => _globalMem.delete(String(k)),
      clear: () => _globalMem.clear(),
    },
  });
}

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const pluginUrl = pathToFileURL(path.resolve(__dirname, "plugin.js")).href;
const plugin = await import(pluginUrl);

function createMockReact() {
  const states = [];
  const effects = [];
  const memos = [];
  const refs = [];
  let si = 0;
  let ei = 0;
  let mi = 0;
  let ri = 0;
  let dirty = false;

  const React = {
    Fragment: Symbol.for("react.fragment"),
    createElement(type, props, ...children) {
      return { type, props: props || {}, children: children.flat(Infinity) };
    },
    useState(initial) {
      const i = si++;
      if (!(i in states)) states[i] = typeof initial === "function" ? initial() : initial;
      return [
        states[i],
        (next) => {
          states[i] = typeof next === "function" ? next(states[i]) : next;
          dirty = true;
        },
      ];
    },
    useRef(initial) {
      const i = ri++;
      if (!(i in refs)) refs[i] = { current: initial };
      return refs[i];
    },
    useMemo(fn, deps) {
      const i = mi++;
      const prev = memos[i];
      const changed =
        !prev || !deps || deps.length !== prev.deps.length || deps.some((d, idx) => !Object.is(d, prev.deps[idx]));
      if (changed) memos[i] = { value: fn(), deps: deps || [] };
      return memos[i].value;
    },
    useCallback(fn, deps) {
      return React.useMemo(() => fn, deps);
    },
    useEffect(fn, deps) {
      const i = ei++;
      const prev = effects[i];
      const changed =
        !prev || !deps || deps.length !== prev.deps.length || deps.some((d, idx) => !Object.is(d, prev.deps[idx]));
      if (changed) effects[i] = { fn, deps: deps || [], pending: true };
    },
  };

  function expandTree(node) {
    if (node == null || typeof node === "boolean") return null;
    if (typeof node === "string" || typeof node === "number") return node;
    if (Array.isArray(node)) return node.map(expandTree);
    if (typeof node.type === "function") {
      return expandTree(node.type({ ...(node.props || {}), children: node.children }));
    }
    return {
      type: node.type,
      props: node.props || {},
      children: (node.children || []).map(expandTree).filter((c) => c != null),
    };
  }

  async function renderAndFlush(Component, props) {
    let tree = null;
    for (let pass = 0; pass < 6; pass++) {
      si = 0;
      ei = 0;
      mi = 0;
      ri = 0;
      dirty = false;
      tree = expandTree(Component(props));
      let ran = false;
      for (const eff of effects) {
        if (eff && eff.pending) {
          eff.pending = false;
          ran = true;
          eff.fn();
        }
      }
      await new Promise((r) => setTimeout(r, 15));
      if (!dirty && !ran) break;
    }
    return tree;
  }

  return { React, expandTree, renderAndFlush };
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
  if (Array.isArray(node.children)) {
    for (const c of node.children) collectText(c, out);
  }
  return out;
}

const MCP_TOKEN = "mcp_at_test_t166_valid_token_999";
const MCP_URL = "https://api.nexusmind.digital/api/v1/mcp";

const FORBIDDEN_REST_FRAGMENTS = [
  "/api/v1/usage",
  "/api/v1/keys",
  "/api/v1/groups",
  "/api/v1/wallet",
  "/api/v1/user/profile",
  "/api/v1/channel-monitor-v2",
];

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => {
      map.set(k, String(v));
    },
    removeItem: (k) => {
      map.delete(k);
    },
    clear: () => map.clear(),
    _map: map,
  };
}

function mcpJsonRpcOk(id, data, { asSse = false } = {}) {
  const payload = {
    jsonrpc: "2.0",
    id,
    result: {
      content: [{ type: "text", text: JSON.stringify({ code: 0, data }) }],
    },
  };
  if (asSse) {
    return `event: message\ndata: ${JSON.stringify(payload)}\n\n`;
  }
  return JSON.stringify(payload);
}

/**
 * Cria um mock de ctx.host.request que:
 * - FALHA IMEDIATAMENTE se qualquer URL REST proibida for chamada com token MCP
 * - Mede concorrência máxima simultânea (maxInFlight)
 * - Roteia tools/call do JSON-RPC 2.0 para handlers de fixture
 */
function createFakeMcpHost(toolHandlers, opts = {}) {
  const calls = [];
  let inFlight = 0;
  let maxInFlight = 0;
  const delayMs = opts.delayMs ?? 0;
  const { React, expandTree, renderAndFlush } = createMockReact();

  const ctx = {
    react: React,
    host: {
      request: async (req) => {
        const url = String(req?.url || "");
        for (const forbidden of FORBIDDEN_REST_FRAGMENTS) {
          if (url.includes(forbidden)) {
            throw new Error(`REST PROIBIDO com token MCP: ${req.method} ${url}`);
          }
        }
        assert.equal(url, MCP_URL, `Esperava apenas ${MCP_URL}, recebeu ${url}`);
        assert.equal(req.method, "POST");
        assert.equal(req.headers?.Authorization, `Bearer ${opts.expectedToken ?? MCP_TOKEN}`);

        const body = JSON.parse(req.body || "{}");
        assert.equal(body.jsonrpc, "2.0");
        assert.equal(body.method, "tools/call");

        const toolName = body.params?.name;
        const toolArgs = body.params?.arguments || {};

        inFlight += 1;
        if (inFlight > maxInFlight) maxInFlight = inFlight;
        calls.push({ toolName, toolArgs, url });

        try {
          if (delayMs > 0) {
            await new Promise((r) => setTimeout(r, delayMs));
          }
          if (opts.forceHttpStatus) {
            return {
              status: opts.forceHttpStatus,
              body: opts.forceBody ?? JSON.stringify({ error: { message: "Invalid token" } }),
            };
          }
          const handler = toolHandlers[toolName];
          if (!handler) {
            return {
              status: 200,
              body: JSON.stringify({
                jsonrpc: "2.0",
                id: body.id,
                error: { code: -32601, message: `Unknown tool: ${toolName}` },
              }),
            };
          }
          const result = await handler(toolArgs, body.id);
          if (result && typeof result === "object" && "__rawResponse" in result) {
            return result.__rawResponse;
          }
          return {
            status: 200,
            body: mcpJsonRpcOk(body.id, result, { asSse: Boolean(opts.asSse) }),
          };
        } finally {
          inFlight -= 1;
        }
      },
      readFile: opts.readFile,
    },
  };

  return {
    ctx,
    React,
    expandTree,
    renderAndFlush,
    calls,
    getMaxInFlight: () => maxInFlight,
  };
}

test("T166: todas as 7 ferramentas MCP funcionam via JSON-RPC 2.0 (JSON e SSE) sem nenhuma chamada REST", async () => {
  const storage = createMemoryStorage();
  const { ctx, calls } = createFakeMcpHost(
    {
      user_get_profile: () => ({ id: 42, username: "helton", email: "helton@cortexx.ai", balance: 123.45 }),
      user_get_dashboard: () => ({
        total_api_keys: 4,
        active_api_keys: 3,
        total_requests: 1200,
        total_tokens: 9000000,
        total_cost: 80,
        total_actual_cost: 64.5,
        today_requests: 55,
        today_tokens: 420000,
        today_cost: 4.1,
        today_actual_cost: 3.25,
        average_duration_ms: 820,
      }),
      user_get_usage_stats: ({ query }) => ({
        total_requests: 12,
        total_input_tokens: 10000,
        total_output_tokens: 2500,
        total_tokens: 12500,
        total_cost: 1.5,
        total_actual_cost: 1.2,
        average_duration_ms: 740,
        _echo: query,
      }),
      user_list_usage: () => ({
        items: [{ id: 1, model: "claude-sonnet-4-6", actual_cost: 0.42, total_tokens: 4000 }],
        total: 1,
        page: 1,
        page_size: 100,
        pages: 1,
      }),
      user_list_api_keys: () => ({
        items: [{ id: 10, name: "Chave Principal", status: "active", group_id: 2, group: { id: 2, name: "Saldo Claude" } }],
        total: 1,
        page: 1,
        page_size: 100,
        pages: 1,
      }),
      user_list_groups: () => [
        { id: 1, name: "Saldo OpenAI", platform: "openai", rate_multiplier: 1 },
        { id: 2, name: "Saldo Claude", platform: "anthropic", rate_multiplier: 1.2 },
      ],
      user_get_platform_quotas: () => [{ platform: "anthropic", quota: 100, used: 22.5 }],
    },
    { asSse: true }
  );

  const mcp = plugin.createNexusMindMcpClient(ctx, {
    getToken: () => MCP_TOKEN,
    storage,
  });

  const [prof, dash, stats, usage, keys, groups, quotas] = await Promise.all([
    mcp.getProfile(),
    mcp.getDashboard(),
    mcp.getUsageStats({ start_date: "2026-12-01", end_date: "2026-12-08" }),
    mcp.listUsage({ page: 1, page_size: 100 }),
    mcp.listApiKeys({ page: 1, page_size: 100 }),
    mcp.listGroups(),
    mcp.getPlatformQuotas(),
  ]);

  assert.equal(prof.status, "live");
  assert.equal(prof.data.balance, 123.45);
  assert.equal(dash.status, "live");
  assert.equal(dash.data.today_actual_cost, 3.25);
  assert.equal(stats.status, "live");
  assert.equal(stats.data.total_requests, 12);
  assert.equal(usage.status, "live");
  assert.equal(usage.data.items.length, 1);
  assert.equal(keys.status, "live");
  assert.equal(keys.data.items[0].name, "Chave Principal");
  assert.equal(groups.status, "live");
  assert.equal(groups.data.length, 2);
  assert.equal(quotas.status, "live");
  assert.equal(quotas.data.platform_quotas.length, 1);

  assert.equal(calls.length, 7);
});

test("T166: curva de 30 dias via user_get_usage_stats respeita concorrência <= 6 e cache permanente para dias fechados", async () => {
  const storage = createMemoryStorage();
  const { ctx, calls, getMaxInFlight } = createFakeMcpHost(
    {
      user_get_usage_stats: ({ query }) => {
        const dayNum = Number(String(query.start_date).slice(-2));
        return {
          total_requests: dayNum,
          total_input_tokens: dayNum * 1000,
          total_output_tokens: dayNum * 250,
          total_tokens: dayNum * 1250,
          total_cost: dayNum * 0.2,
          total_actual_cost: dayNum * 0.15,
        };
      },
    },
    { delayMs: 5 }
  );

  const mcp = plugin.createNexusMindMcpClient(ctx, {
    getToken: () => MCP_TOKEN,
    storage,
    now: () => Date.UTC(2026, 11, 30, 14, 0, 0),
  });

  // 1a chamada: 30 dias (2026-12-01 até 2026-12-30)
  const first = await mcp.fetchDailyUsageCurve({
    start_date: "2026-12-01",
    end_date: "2026-12-30",
    todayDateKey: "2026-12-30",
    concurrency: 6,
  });

  assert.equal(first.status, "live");
  assert.equal(first.data.trend.length, 30);
  assert.equal(calls.length, 30);
  assert.ok(
    getMaxInFlight() <= 6,
    `Concorrência máxima deveria ser <= 6, foi ${getMaxInFlight()}`
  );
  assert.equal(first.data.trend[0].date, "2026-12-01");
  assert.equal(first.data.trend[29].date, "2026-12-30");

  // 2a chamada: 29 dias fechados vêm do localStorage; apenas hoje (2026-12-30) chama o MCP
  const callsBeforeSecond = calls.length;
  const second = await mcp.fetchDailyUsageCurve({
    start_date: "2026-12-01",
    end_date: "2026-12-30",
    todayDateKey: "2026-12-30",
    concurrency: 6,
  });

  assert.equal(second.status, "live");
  assert.equal(second.data.trend.length, 30);
  assert.equal(calls.length - callsBeforeSecond, 1, "Somente o dia de hoje deve ir à rede na segunda leitura");
  assert.equal(calls[calls.length - 1].toolArgs.query.start_date, "2026-12-30");
});

test("T166: agregação paginada de user_list_usage por modelo, grupo, chave e agente + aviso de truncamento", async () => {
  const storage = createMemoryStorage();
  const pagesData = {
    1: [
      {
        id: 1,
        model: "claude-sonnet-4-6",
        group_id: 2,
        api_key_id: 101,
        session_id: "buzz-agent:iris",
        input_tokens: 2000,
        output_tokens: 500,
        total_tokens: 2500,
        total_cost: 0.6,
        actual_cost: 0.5,
        duration_ms: 900,
      },
      {
        id: 2,
        model: "gpt-5",
        group_id: 1,
        api_key_id: 102,
        session_id: "buzz-agent:teo",
        input_tokens: 1000,
        output_tokens: 400,
        total_tokens: 1400,
        total_cost: 0.3,
        actual_cost: 0.25,
        duration_ms: 600,
      },
    ],
    2: [
      {
        id: 3,
        model: "claude-sonnet-4-6",
        group_id: 2,
        api_key_id: 101,
        session_id: "buzz-agent:iris",
        input_tokens: 3000,
        output_tokens: 700,
        total_tokens: 3700,
        total_cost: 0.9,
        actual_cost: 0.75,
        duration_ms: 1100,
      },
      {
        id: 4,
        model: "gemini-2.5-flash",
        group_id: 3,
        api_key_id: 103,
        session_id: "",
        input_tokens: 500,
        output_tokens: 100,
        total_tokens: 600,
        total_cost: 0.05,
        actual_cost: 0.05,
        duration_ms: 350,
      },
    ],
  };

  const { ctx } = createFakeMcpHost({
    user_list_usage: ({ query }) => ({
      items: pagesData[query.page] || [],
      total: 250,
      page: query.page,
      page_size: query.page_size,
      pages: 125,
    }),
  });

  const mcp = plugin.createNexusMindMcpClient(ctx, {
    getToken: () => MCP_TOKEN,
    storage,
  });

  const res = await mcp.fetchPaginatedUsageLogs(
    { start_date: "2026-12-01", end_date: "2026-12-08", pageSize: 2, maxPages: 2 },
    { 1: "Saldo OpenAI", 2: "Saldo Claude", 3: "Antigravity-Saldo" }
  );

  assert.equal(res.status, "live");
  assert.equal(res.data.sampleSize, 4);
  assert.equal(res.data.truncated, true);
  assert.equal(res.data.notice, "amostra das últimas 4 requisições");

  // Por modelo
  assert.equal(res.data.byModel[0].model, "claude-sonnet-4-6");
  assert.equal(res.data.byModel[0].requests, 2);
  assert.equal(Number(res.data.byModel[0].actual_cost.toFixed(2)), 1.25);

  // Por grupo
  assert.equal(res.data.byGroup[0].group_name, "Saldo Claude");
  assert.equal(Number(res.data.byGroup[0].actual_cost.toFixed(2)), 1.25);

  // Por chave
  assert.equal(res.data.byApiKey[101].requests, 2);
  assert.equal(Number(res.data.byApiKey[101].actual_cost.toFixed(2)), 1.25);

  // Por agente (buzz-agent:<slug>)
  assert.equal(res.data.byAgent.totals.attributed_requests, 3);
  assert.equal(res.data.byAgent.totals.unattributed_requests, 1);
  assert.equal(res.data.byAgent.agents[0].agent, "iris");
});

test("T166: HTTP 401 do MCP vira 'Sessão expirada. Clique em Conectar conta' e nunca expõe 'Invalid token'", async () => {
  const storage = createMemoryStorage();
  const { ctx } = createFakeMcpHost(
    {},
    {
      forceHttpStatus: 401,
      forceBody: JSON.stringify({ error: { message: "Invalid token" } }),
    }
  );

  const mcp = plugin.createNexusMindMcpClient(ctx, {
    getToken: () => MCP_TOKEN,
    storage,
  });

  const prof = await mcp.getProfile();
  assert.equal(prof.status, "error");
  assert.equal(prof.error.http_status, 401);
  assert.equal(prof.error.message, "Sessão expirada. Clique em Conectar conta");
  assert.ok(!prof.error.message.toLowerCase().includes("invalid token"));

  assert.equal(
    plugin.formatUsageErrorTag(prof),
    "Sessão expirada. Clique em Conectar conta"
  );
  assert.equal(
    plugin.formatBlockErrorMessage("saldo", { http_status: 401, message: "Invalid token" }),
    "Sessão expirada. Clique em Conectar conta"
  );

  const overview = await plugin.loadOverviewData(ctx, {
    token: MCP_TOKEN,
    storage,
    nowMs: Date.UTC(2026, 11, 9, 15, 0, 0),
  });
  assert.equal(overview.balance.status, "error");
  assert.equal(overview.balance.error.message, "Sessão expirada. Clique em Conectar conta");

  const usageBundle = await plugin.fetchUsageTabBundleViaMcp(ctx, "7d", {
    getToken: () => MCP_TOKEN,
    now: new Date(Date.UTC(2026, 11, 9, 15, 0, 0)),
  });
  assert.equal(usageBundle.stats.status, "error");
  assert.equal(usageBundle.stats.error.message, "Sessão expirada. Clique em Conectar conta");
});

test("T166: loadOverviewData, loadAccountGroups e fetchUsageTabBundleViaMcp rodam 100% via MCP + saúde local honesta", async () => {
  const storage = createMemoryStorage();
  const telemetryJsonl = [
    JSON.stringify({ ts: "2026-12-09T12:00:00Z", provider: "nexusmind_anthropic", status: 200, latency_ms: 480 }),
    JSON.stringify({ ts: "2026-12-09T12:01:00Z", provider: "nexusmind_anthropic", status: 200, latency_ms: 520 }),
    JSON.stringify({ ts: "2026-12-09T12:02:00Z", provider: "nexusmind_openai", status: 500, latency_ms: 1400 }),
    JSON.stringify({ ts: "2026-12-09T12:03:00Z", provider: "nexusmind_openai", status: 200, latency_ms: 700 }),
  ].join("\n");

  const handlers = {
    user_get_profile: () => ({ id: 1, username: "helton", balance: 45.0 }),
    user_get_dashboard: () => ({
      active_api_keys: 2,
      today_actual_cost: 2.4,
      today_tokens: 180000,
      today_requests: 32,
      average_duration_ms: 610,
    }),
    user_get_usage_stats: ({ query }) => ({
      total_requests: query.start_date === "2026-12-09" ? 32 : 20,
      total_input_tokens: 80000,
      total_output_tokens: 20000,
      total_tokens: 100000,
      total_cost: 2.0,
      total_actual_cost: 1.5,
    }),
    user_list_groups: () => [
      { id: 1, name: "Saldo OpenAI", platform: "openai", rate_multiplier: 1 },
      { id: 2, name: "Saldo Claude", platform: "anthropic", rate_multiplier: 1.2 },
    ],
    user_list_api_keys: () => ({
      items: [
        { id: 11, name: "Key OpenAI", status: "active", group_id: 1, group: { id: 1, name: "Saldo OpenAI" } },
        { id: 12, name: "Key Claude", status: "active", group_id: 2, group: { id: 2, name: "Saldo Claude" } },
      ],
      total: 2,
      page: 1,
      page_size: 100,
      pages: 1,
    }),
    user_list_usage: () => ({
      items: [
        {
          id: 1,
          model: "claude-sonnet-4-6",
          group_id: 2,
          api_key_id: 12,
          session_id: "buzz-agent:iris",
          input_tokens: 5000,
          output_tokens: 1000,
          total_tokens: 6000,
          total_cost: 1.2,
          actual_cost: 1.0,
          duration_ms: 750,
        },
      ],
      total: 1,
      page: 1,
      page_size: 100,
      pages: 1,
    }),
  };

  // Cenário A: com telemetria local no roteador
  const hostWithHealth = createFakeMcpHost(handlers, {
    readFile: async (p) => {
      if (String(p).includes("router-telemetry.jsonl")) return telemetryJsonl;
      throw new Error("not found");
    },
  });

  const groupsRes = await plugin.loadAccountGroups(hostWithHealth.ctx, {
    getToken: () => MCP_TOKEN,
    storage,
  });
  assert.equal(groupsRes.status, "live");
  assert.equal(groupsRes.data.length, 2);

  const overviewWithHealth = await plugin.loadOverviewData(hostWithHealth.ctx, {
    token: MCP_TOKEN,
    storage,
    nowMs: Date.UTC(2026, 11, 9, 16, 0, 0),
  });
  assert.equal(overviewWithHealth.balance.status, "live");
  assert.equal(overviewWithHealth.balance.data.balanceUsd, 45);
  assert.equal(overviewWithHealth.trend.data.points.length, 30);
  assert.equal(overviewWithHealth.health.status, "live");
  assert.ok(overviewWithHealth.health.data.length >= 2);
  assert.equal(overviewWithHealth.agents.data.hasAttributedAgents, true);

  const usageBundle = await plugin.fetchUsageTabBundleViaMcp(hostWithHealth.ctx, "7d", {
    getToken: () => MCP_TOKEN,
    now: new Date(Date.UTC(2026, 11, 9, 16, 0, 0)),
  });
  assert.equal(usageBundle.stats.status, "live");
  assert.equal(usageBundle.snapshot.data.trend.length, 7);
  assert.equal(usageBundle.apiKeys.data.items.length, 2);

  // Cenário B: sem medições locais -> "Sem medição de saúde ainda" (zero 401)
  const hostWithoutHealth = createFakeMcpHost(handlers, {
    readFile: async () => {
      throw new Error("ENOENT");
    },
  });
  const overviewNoHealth = await plugin.loadOverviewData(hostWithoutHealth.ctx, {
    token: MCP_TOKEN,
    storage: createMemoryStorage(),
    nowMs: Date.UTC(2026, 11, 9, 16, 0, 0),
  });
  assert.equal(overviewNoHealth.health.status, "empty");
  assert.equal(overviewNoHealth.health.data.length, 0);

  const OverviewTab = plugin.createOverviewTabComponent(hostWithoutHealth.ctx);
  const tree = hostWithoutHealth.expandTree(
    hostWithoutHealth.React.createElement(OverviewTab, {
      token: MCP_TOKEN,
      initialSnapshot: overviewNoHealth,
    })
  );
  const text = collectText(tree).join(" ");
  assert.ok(
    text.includes("Sem medição de saúde ainda"),
    "OverviewTab deve exibir 'Sem medição de saúde ainda' quando não houver telemetria local"
  );
  assert.ok(!text.includes("401"), "Não deve exibir 401 na tela");
  assert.ok(!text.includes("Invalid token"), "Não deve exibir Invalid token na tela");
});

test("T166: UsageTab não dispara mais banner genérico 'Uso: erro: 401'", async () => {
  const { ctx, renderAndFlush } = createFakeMcpHost(
    {},
    {
      forceHttpStatus: 401,
      forceBody: JSON.stringify({ error: { message: "Invalid token" } }),
    }
  );
  const notifications = [];
  const UsageTab = plugin.createUsageTabComponent(ctx);
  const tree = await renderAndFlush(UsageTab, {
    token: MCP_TOKEN,
    onNotify: (msg) => notifications.push(msg),
  });
  const text = collectText(tree).join(" ");
  assert.equal(tree?.props?.["data-usage-tab"], "true");
  assert.ok(text.includes("Sessão expirada. Clique em Conectar conta"));
  assert.equal(
    notifications.filter((m) => String(m).includes("Uso: erro:")).length,
    0,
    "UsageTab não pode disparar banner 'Uso: erro: 401'"
  );
});
