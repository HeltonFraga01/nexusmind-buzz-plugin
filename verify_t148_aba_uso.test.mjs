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
  createUsageTabComponent,
  resolveUsagePeriodRange,
  groupUsageErrorsByStatus,
  mergeApiKeysWithUsage,
  extractTrendPoints,
  extractModelStats,
  fetchUsageTabBundle,
  formatUsageCostUsd,
  formatUsageErrorTag,
} = mod;

// ── Fixtures Sub2API reais (zero rede) ───────────────────────────────────────

const FIXTURE_STATS_7D = {
  total_requests: 1842,
  total_input_tokens: 4120500,
  total_output_tokens: 985200,
  total_cache_tokens: 2150000,
  total_cache_creation_tokens: 310000,
  total_cache_read_tokens: 1840000,
  total_tokens: 7255700,
  total_cost: 29.84,
  total_actual_cost: 24.675,
  average_duration_ms: 1420,
};

const FIXTURE_STATS_TODAY = {
  total_requests: 215,
  total_input_tokens: 480000,
  total_output_tokens: 112000,
  total_cache_tokens: 260000,
  total_cache_creation_tokens: 40000,
  total_cache_read_tokens: 220000,
  total_tokens: 852000,
  total_cost: 3.45,
  total_actual_cost: 2.91,
  average_duration_ms: 890,
};

const FIXTURE_STATS_30D = {
  total_requests: 9410,
  total_input_tokens: 21500000,
  total_output_tokens: 5100000,
  total_cache_tokens: 10200000,
  total_cache_creation_tokens: 1400000,
  total_cache_read_tokens: 8800000,
  total_tokens: 36800000,
  total_cost: 142.1,
  total_actual_cost: 118.42,
  average_duration_ms: 1680,
};

const FIXTURE_SNAPSHOT_V2 = {
  generated_at: "2026-12-09T10:15:00Z",
  start_date: "2026-12-03",
  end_date: "2026-12-09",
  granularity: "day",
  trend: [
    {
      date: "2026-12-07",
      requests: 520,
      input_tokens: 1200000,
      output_tokens: 310000,
      cache_creation_tokens: 90000,
      cache_read_tokens: 540000,
      total_tokens: 2140000,
      cost: 8.9,
      actual_cost: 7.42,
    },
    {
      date: "2026-12-08",
      requests: 690,
      input_tokens: 1520500,
      output_tokens: 365200,
      cache_creation_tokens: 120000,
      cache_read_tokens: 680000,
      total_tokens: 2685700,
      cost: 11.4,
      actual_cost: 9.15,
    },
    {
      date: "2026-12-09",
      requests: 632,
      input_tokens: 1400000,
      output_tokens: 310000,
      cache_creation_tokens: 100000,
      cache_read_tokens: 620000,
      total_tokens: 2430000,
      cost: 9.54,
      actual_cost: 8.105,
    },
  ],
  models: [
    {
      model: "claude-sonnet-4-6",
      requests: 1020,
      input_tokens: 2400000,
      output_tokens: 580000,
      cache_creation_tokens: 200000,
      cache_read_tokens: 1200000,
      total_tokens: 4380000,
      cost: 18.2,
      actual_cost: 15.12,
    },
    {
      model: "gpt-5.4",
      requests: 822,
      input_tokens: 1720500,
      output_tokens: 405200,
      cache_creation_tokens: 110000,
      cache_read_tokens: 640000,
      total_tokens: 2875700,
      cost: 11.64,
      actual_cost: 9.555,
    },
  ],
  groups: [],
};

const FIXTURE_API_KEYS = {
  items: [
    {
      id: 101,
      user_id: 7,
      name: "buzz-desktop-prod",
      status: "active",
      quota: 50,
      quota_used: 21.45,
      last_used_at: "2026-12-09T10:12:00Z",
      group: { id: 1, name: "VIP Pro", platform: "anthropic" },
    },
    {
      id: 102,
      user_id: 7,
      name: "ci-eval-key",
      status: "inactive",
      quota: 0,
      quota_used: 0,
      last_used_at: "2026-12-06T18:30:00Z",
      group: { id: 2, name: "OpenAI Pool", platform: "openai" },
    },
  ],
  total: 2,
  page: 1,
  page_size: 50,
};

const FIXTURE_KEYS_USAGE = {
  stats: {
    "101": { api_key_id: 101, today_actual_cost: 2.91, total_actual_cost: 21.45 },
    "102": { api_key_id: 102, today_actual_cost: 0, total_actual_cost: 3.225 },
  },
};

const FIXTURE_ERRORS = {
  items: [
    {
      id: 9001,
      model: "claude-sonnet-4-6",
      status_code: 429,
      category: "rate_limit",
      platform: "anthropic",
      message: "upstream rate limit exceeded",
      key_name: "buzz-desktop-prod",
      created_at: "2026-12-09T09:50:00Z",
    },
    {
      id: 9002,
      model: "claude-sonnet-4-6",
      status_code: 429,
      category: "rate_limit",
      platform: "anthropic",
      message: "upstream rate limit exceeded",
      key_name: "buzz-desktop-prod",
      created_at: "2026-12-09T09:51:00Z",
    },
    {
      id: 9003,
      model: "gpt-5.4",
      status_code: 502,
      category: "upstream_error",
      platform: "openai",
      message: "bad gateway from upstream",
      key_name: "ci-eval-key",
      created_at: "2026-12-09T08:15:00Z",
    },
  ],
  total: 3,
  page: 1,
  page_size: 50,
};

const FIXTURE_LOGS_ATTRIBUTED = {
  items: [
    {
      id: 1,
      model: "claude-sonnet-4-6",
      session_id: "buzz-agent:arquiteto",
      input_tokens: 12000,
      output_tokens: 3400,
      cache_creation_tokens: 500,
      cache_read_tokens: 4000,
      total_cost: 0.42,
      actual_cost: 0.35,
      duration_ms: 1200,
      created_at: "2026-12-09T10:01:00Z",
    },
    {
      id: 2,
      model: "gpt-5.4",
      session_id: "buzz-agent:revisor",
      input_tokens: 8000,
      output_tokens: 2100,
      cache_creation_tokens: 0,
      cache_read_tokens: 1000,
      total_cost: 0.25,
      actual_cost: 0.19,
      duration_ms: 950,
      created_at: "2026-12-09T10:05:00Z",
    },
    {
      id: 3,
      model: "gpt-5.4",
      session_id: null,
      input_tokens: 2000,
      output_tokens: 500,
      cache_creation_tokens: 0,
      cache_read_tokens: 0,
      total_cost: 0.05,
      actual_cost: 0.04,
      duration_ms: 600,
      created_at: "2026-12-09T10:08:00Z",
    },
  ],
  total: 3,
  page: 1,
  page_size: 100,
};

const FIXTURE_LOGS_UNATTRIBUTED = {
  items: [
    {
      id: 11,
      model: "claude-sonnet-4-6",
      session_id: "plain-session-123",
      input_tokens: 5000,
      output_tokens: 1200,
      cache_creation_tokens: 0,
      cache_read_tokens: 0,
      total_cost: 0.18,
      actual_cost: 0.15,
      duration_ms: 1100,
      created_at: "2026-12-09T10:01:00Z",
    },
    {
      id: 12,
      model: "gpt-5.4",
      session_id: null,
      input_tokens: 3000,
      output_tokens: 900,
      cache_creation_tokens: 0,
      cache_read_tokens: 0,
      total_cost: 0.09,
      actual_cost: 0.07,
      duration_ms: 820,
      created_at: "2026-12-09T10:03:00Z",
    },
  ],
  total: 2,
  page: 1,
  page_size: 100,
};

// ── Mock fetch & mini-harness React ──────────────────────────────────────────

function makeHostResponse(payload, status = 200) {
  return {
    status,
    body: JSON.stringify(payload),
  };
}

function createFixtureHost(options = {}) {
  const calls = [];
  const {
    logsFixture = FIXTURE_LOGS_ATTRIBUTED,
    statsStatus = 200,
    errorsStatus = 200,
  } = options;

  const host = {
    async request(req) {
      const parsed = new URL(String(req.url));
      calls.push({
        method: req.method || "GET",
        pathname: parsed.pathname,
        searchParams: Object.fromEntries(parsed.searchParams.entries()),
        auth: req.headers?.Authorization || req.headers?.authorization || "",
      });

      if (parsed.pathname === "/api/v1/usage/stats") {
        if (statsStatus !== 200) {
          return makeHostResponse({ code: statsStatus, message: "service unavailable" }, statsStatus);
        }
        const start = parsed.searchParams.get("start_date") || "";
        const end = parsed.searchParams.get("end_date") || "";
        if (start && end && start === end) {
          return makeHostResponse({ code: 0, message: "ok", data: FIXTURE_STATS_TODAY });
        }
        if (start && end) {
          const diffDays = Math.round((new Date(end) - new Date(start)) / 86400000);
          if (diffDays >= 20) {
            return makeHostResponse({ code: 0, message: "ok", data: FIXTURE_STATS_30D });
          }
        }
        return makeHostResponse({ code: 0, message: "ok", data: FIXTURE_STATS_7D });
      }

      if (parsed.pathname === "/api/v1/usage/dashboard/snapshot-v2") {
        const gran = parsed.searchParams.get("granularity") || "day";
        return makeHostResponse({
          code: 0,
          message: "ok",
          data: { ...FIXTURE_SNAPSHOT_V2, granularity: gran },
        });
      }

      if (parsed.pathname === "/api/v1/keys") {
        return makeHostResponse({ code: 0, message: "ok", data: FIXTURE_API_KEYS });
      }

      if (parsed.pathname === "/api/v1/usage/dashboard/api-keys-usage") {
        return makeHostResponse({ code: 0, message: "ok", data: FIXTURE_KEYS_USAGE });
      }

      if (parsed.pathname === "/api/v1/usage/errors") {
        if (errorsStatus !== 200) {
          return makeHostResponse({ code: errorsStatus, message: "error view disabled" }, errorsStatus);
        }
        return makeHostResponse({ code: 0, message: "ok", data: FIXTURE_ERRORS });
      }

      if (parsed.pathname === "/api/v1/usage") {
        return makeHostResponse({ code: 0, message: "ok", data: logsFixture });
      }

      return makeHostResponse({ code: 404, message: "not found" }, 404);
    },
  };

  return { host, calls };
}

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
      const changed = !prev || !deps || deps.length !== prev.deps.length || deps.some((d, idx) => !Object.is(d, prev.deps[idx]));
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
      const changed = !prev || !deps || deps.length !== prev.deps.length || deps.some((d, idx) => !Object.is(d, prev.deps[idx]));
      if (changed) {
        effects[i] = { fn, deps: deps || [], pending: true, cleanup: prev?.cleanup };
      }
    },
  };

  async function renderAndFlush(Component, props) {
    let tree = null;
    for (let pass = 0; pass < 8; pass++) {
      stateIdx = 0;
      effectIdx = 0;
      memoIdx = 0;
      refIdx = 0;
      pendingRerender = false;
      tree = Component(props);
      let ranEffect = false;
      for (const eff of effects) {
        if (eff && eff.pending) {
          eff.pending = false;
          ranEffect = true;
          if (typeof eff.cleanup === "function") eff.cleanup();
          eff.cleanup = eff.fn();
        }
      }
      await new Promise((r) => setTimeout(r, 15));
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

// ── Testes ───────────────────────────────────────────────────────────────────

test("T148: resolveUsagePeriodRange calcula janelas today (hour), 7d (day) e 30d (day)", () => {
  const ref = new Date(2026, 11, 9, 14, 30, 0); // 2026-12-09 local
  const today = resolveUsagePeriodRange("today", ref);
  assert.equal(today.start_date, "2026-12-09");
  assert.equal(today.end_date, "2026-12-09");
  assert.equal(today.granularity, "hour");

  const d7 = resolveUsagePeriodRange("7d", ref);
  assert.equal(d7.start_date, "2026-12-03");
  assert.equal(d7.end_date, "2026-12-09");
  assert.equal(d7.granularity, "day");

  const d30 = resolveUsagePeriodRange("30d", ref);
  assert.equal(d30.start_date, "2026-11-10");
  assert.equal(d30.end_date, "2026-12-09");
  assert.equal(d30.granularity, "day");
});

test("T148: helpers puros agregam erros por HTTP status, fundem API keys com uso e extraem trend/modelos", () => {
  const grouped = groupUsageErrorsByStatus(FIXTURE_ERRORS.items);
  assert.equal(grouped.length, 2);
  assert.equal(grouped[0].status_code, 429);
  assert.equal(grouped[0].count, 2);
  assert.equal(grouped[0].categories.rate_limit, 2);
  assert.equal(grouped[1].status_code, 502);
  assert.equal(grouped[1].count, 1);

  const mergedKeys = mergeApiKeysWithUsage(FIXTURE_API_KEYS.items, FIXTURE_KEYS_USAGE.stats);
  assert.equal(mergedKeys.length, 2);
  assert.equal(mergedKeys[0].name, "buzz-desktop-prod");
  assert.equal(mergedKeys[0].today_cost, 2.91);
  assert.equal(mergedKeys[0].total_cost, 21.45);
  assert.equal(mergedKeys[0].quota, 50);
  assert.equal(mergedKeys[1].name, "ci-eval-key");
  assert.equal(mergedKeys[1].total_cost, 3.225);

  const fakeBundle = { snapshot: { status: "live", data: FIXTURE_SNAPSHOT_V2 } };
  assert.equal(extractTrendPoints(fakeBundle).length, 3);
  assert.equal(extractModelStats(fakeBundle).length, 2);
  assert.equal(formatUsageCostUsd(24.675), "US$ 24,68");
  assert.equal(formatUsageCostUsd(null), "—");
  assert.equal(formatUsageErrorTag({ status: "error", error: { http_status: 503, message: "upstream" } }), "erro: 503");
});

test("T148: fetchUsageTabBundle consulta endpoints reais com Authorization Bearer e retorna dados live das fixtures", async () => {
  localStorage.clear();
  const { host, calls } = createFixtureHost();
  const client = createNexusMindApiClient({ host }, {
    baseUrl: "https://api.nexusmind.test/api/v1",
    getToken: () => "sk-test-token",
  });

  const bundle = await fetchUsageTabBundle(client, "7d", undefined, "America/Sao_Paulo");

  assert.equal(bundle.stats.status, "live");
  assert.equal(bundle.stats.data.total_requests, 1842);
  assert.equal(bundle.stats.data.total_actual_cost, 24.675);
  assert.equal(bundle.snapshot.status, "live");
  assert.equal(bundle.apiKeys.status, "live");
  assert.equal(bundle.apiKeysUsage.status, "live");
  assert.equal(bundle.errors.status, "live");
  assert.equal(bundle.logs.status, "live");

  const paths = calls.map((c) => `${c.method} ${c.pathname}`);
  assert.ok(paths.includes("GET /api/v1/usage/stats"));
  assert.ok(paths.includes("GET /api/v1/usage/dashboard/snapshot-v2"));
  assert.ok(paths.includes("GET /api/v1/keys"));
  assert.ok(paths.includes("POST /api/v1/usage/dashboard/api-keys-usage"));
  assert.ok(paths.includes("GET /api/v1/usage/errors"));
  assert.ok(paths.includes("GET /api/v1/usage"));
  assert.ok(calls.every((c) => c.auth === "Bearer sk-test-token"));
});

test("T148: UsageTab renderiza KPIs reais, tendência SVG, modelos, chaves, erros por status e Por agente com fixtures", async () => {
  localStorage.clear();
  const { host } = createFixtureHost({ logsFixture: FIXTURE_LOGS_ATTRIBUTED });
  const client = createNexusMindApiClient({ host }, { baseUrl: "https://api.nexusmind.test/api/v1", getToken: () => "sk-live-token" });
  const { React, renderAndFlush } = createFakeReactHarness();
  const UsageTab = createUsageTabComponent({ react: React });

  const tree = await renderAndFlush(UsageTab, { token: "sk-live-token", apiClient: client });
  const text = collectText(tree).join(" ");

  // KPIs reais vindos da fixture 7d (formato pt-BR)
  assert.match(text, /1\.842|1,842/);
  assert.match(text, /US\$ 24,68/);
  assert.match(text, /1,42 s/);
  assert.match(text, /ao vivo/i);

  // Gráfico SVG de tendência (AreaChart)
  const svgs = findNodes(tree, (n) => n.type === "svg");
  assert.ok(svgs.length >= 1, "Deve renderizar SVG de tendência via AreaChart");

  // Ranking de modelos
  assert.ok(text.includes("claude-sonnet-4-6"));
  assert.ok(text.includes("gpt-5.4"));

  // Tabela de chaves API
  assert.ok(text.includes("buzz-desktop-prod"));
  assert.ok(text.includes("ci-eval-key"));
  assert.match(text, /US\$ 21,45/);

  // Erros agrupados por status_code HTTP
  assert.ok(text.includes("HTTP 429"));
  assert.ok(text.includes("HTTP 502"));
  assert.ok(text.includes("rate_limit"));

  // Bloco "Por agente" atribuído via T147 (buzz-agent:<slug>)
  assert.ok(text.includes("arquiteto"));
  assert.ok(text.includes("revisor"));
});

test("T148: troca de período (7 d -> Hoje -> 30 d) refaz chamadas com start_date/end_date/granularity corretos e atualiza KPIs", async () => {
  localStorage.clear();
  const { host, calls } = createFixtureHost();
  const client = createNexusMindApiClient({ host }, { baseUrl: "https://api.nexusmind.test/api/v1", getToken: () => "sk-live-token" });
  const { React, renderAndFlush } = createFakeReactHarness();
  const UsageTab = createUsageTabComponent({ react: React });

  let tree = await renderAndFlush(UsageTab, { token: "sk-live-token", apiClient: client });
  assert.match(collectText(tree).join(" "), /US\$ 24,68/);

  // Clicar no botão "Hoje"
  const todayBtn = findNodes(
    tree,
    (n) => n.type === "button" && collectText(n).join("").trim() === "Hoje"
  )[0];
  assert.ok(todayBtn, "Botão Hoje deve existir");
  todayBtn.props.onClick();

  tree = await renderAndFlush(UsageTab, { token: "sk-live-token", apiClient: client });
  const todayText = collectText(tree).join(" ");
  assert.match(todayText, /US\$ 2,91/, "KPI de custo deve atualizar para fixture Hoje");
  assert.match(todayText, /215/, "KPI de requisições deve atualizar para fixture Hoje");
  assert.ok(
    calls.some((c) => c.pathname === "/api/v1/usage/dashboard/snapshot-v2" && c.searchParams.granularity === "hour"),
    "Período Hoje deve requisitar granularity=hour"
  );

  // Clicar no botão "30 d"
  const d30Btn = findNodes(
    tree,
    (n) => n.type === "button" && collectText(n).join("").trim() === "30 d"
  )[0];
  assert.ok(d30Btn, "Botão 30 d deve existir");
  d30Btn.props.onClick();

  tree = await renderAndFlush(UsageTab, { token: "sk-live-token", apiClient: client });
  const d30Text = collectText(tree).join(" ");
  assert.match(d30Text, /US\$ 118,42/, "KPI de custo deve atualizar para fixture 30 d");
});

test("T148: bloco Por agente mostra EmptyState honesto quando nenhum log traz prefixo buzz-agent:", async () => {
  localStorage.clear();
  const { host } = createFixtureHost({ logsFixture: FIXTURE_LOGS_UNATTRIBUTED });
  const client = createNexusMindApiClient({ host }, { baseUrl: "https://api.nexusmind.test/api/v1", getToken: () => "sk-live-token" });
  const { React, renderAndFlush } = createFakeReactHarness();
  const UsageTab = createUsageTabComponent({ react: React });

  const tree = await renderAndFlush(UsageTab, { token: "sk-live-token", apiClient: client });
  const text = collectText(tree).join(" ");

  assert.match(text, /agentes ainda não se identificam/i);
  assert.match(text, /buzz-agent:/);
  assert.ok(!text.includes("arquiteto"), "Não deve inventar nomes de agentes");
});

test("T148: erro HTTP (503 em stats e 403 em errors) exibe erro: <status> honesto sem inventar números", async () => {
  localStorage.clear();
  const { host } = createFixtureHost({ statsStatus: 503, errorsStatus: 403 });
  const client = createNexusMindApiClient({ host }, { baseUrl: "https://api.nexusmind.test/api/v1", getToken: () => "sk-live-token" });
  const { React, renderAndFlush } = createFakeReactHarness();
  const UsageTab = createUsageTabComponent({ react: React });

  const tree = await renderAndFlush(UsageTab, { token: "sk-live-token", apiClient: client });
  const text = collectText(tree).join(" ");

  assert.ok(text.includes("erro: 503"), "Deve exibir erro: 503 para /usage/stats");
  assert.ok(text.includes("erro: 403"), "Deve exibir erro: 403 para /usage/errors");
  assert.ok(!text.includes("US$ 24,68"), "Não deve inventar custo quando /usage/stats falhou");
});

test("T148 GUARDA ESTÁTICA: UsageTab.tsx sem cores hex fixas, sem números inventados e usando componentes T146/T147", () => {
  const src = fs.readFileSync(path.resolve(__dirname, "src/views/UsageTab.tsx"), "utf8");

  // Nenhuma cor hex fixa em UsageTab.tsx (tudo via tokens CSS do host / componentes T146)
  const hexMatches = src.match(/#[0-9a-fA-F]{3,8}\b/g) || [];
  assert.equal(
    hexMatches.length,
    0,
    `UsageTab.tsx não pode conter cores hex fixas, encontrado: ${hexMatches.join(", ")}`
  );

  // Componentes nativos T146/T164 + agregador T147 obrigatórios
  for (const sym of [
    "renderBarList",
    "renderMetricChip",
    "renderEmptyState",
    "renderSkeleton",
    "aggregateUsageByAgent",
  ]) {
    assert.ok(src.includes(sym), `UsageTab.tsx deve usar ${sym}`);
  }
  assert.ok(
    src.includes("renderAreaChart") || src.includes("createTrendAreaChartComponent"),
    "UsageTab.tsx deve usar renderAreaChart ou createTrendAreaChartComponent"
  );

  // Sem fallback numérico falso de negócio (ex: ?? 123 ou || 45.6) em métricas
  assert.doesNotMatch(
    src,
    /\b(?:total_requests|total_tokens|total_actual_cost|actual_cost|average_duration_ms)\s*(?:\?\?|\|\|)\s*[1-9]\d*/,
    "Não pode haver fallback numérico não-zero para métricas de negócio"
  );
});
