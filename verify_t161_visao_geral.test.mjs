import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import test from "node:test";

const __dirname = dirname(fileURLToPath(import.meta.url));
const pluginModule = await import("./plugin.js");
const {
  createOverviewTabComponent,
  OVERVIEW_SEMANTIC_COLORS,
  OVERVIEW_TAB_CSS,
  normalizeTrendPoints,
  computeAverageDailySpend,
  computeBalanceRunway,
  computeTodayDeltaVsAverage,
  aggregateMoneyDistribution,
  buildGroupHealthRows,
  wrapHostContextForChannelMonitor,
  loadOverviewData,
  formatCurrencyPtBr,
  formatCompactTokensPtBr,
  formatLatencyPtBr,
} = pluginModule;

// Mini runtime React para renderizar o componente em árvore de objetos sem DOM
function createMockReact() {
  const React = {
    Fragment: Symbol.for("react.fragment"),
    createElement(type, props, ...children) {
      return { type, props: props || {}, children: children.flat(Infinity) };
    },
    useState(initial) {
      const val = typeof initial === "function" ? initial() : initial;
      return [val, () => {}];
    },
    useMemo(fn) {
      return fn();
    },
    useCallback(fn) {
      return fn;
    },
    useEffect() {},
  };
  return React;
}

function renderTree(node) {
  if (node === null || node === undefined || typeof node === "boolean") return null;
  if (typeof node === "string" || typeof node === "number") return node;
  if (Array.isArray(node)) return node.map(renderTree);
  if (typeof node.type === "function") {
    return renderTree(node.type({ ...(node.props || {}), children: node.children }));
  }
  return {
    type: node.type,
    props: node.props || {},
    children: (node.children || []).map(renderTree).filter((c) => c !== null && c !== undefined),
  };
}

function collectText(node) {
  if (node === null || node === undefined || typeof node === "boolean") return "";
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(collectText).join(" ");
  return (node.children || []).map(collectText).join(" ");
}

function findNodes(node, predicate, out = []) {
  if (!node || typeof node !== "object") return out;
  if (Array.isArray(node)) {
    for (const item of node) findNodes(item, predicate, out);
    return out;
  }
  if (predicate(node)) out.push(node);
  for (const child of node.children || []) findNodes(child, predicate, out);
  return out;
}

// 1. Cálculos puros: exclusão do dia parcial na média de 7 dias e autonomia
test("T161: média diária exclui hoje (parcial) e autonomia formata pt-BR corretamente", () => {
  const today = "2026-12-08";
  const nowMs = Date.UTC(2026, 11, 8, 15, 0, 0);
  const raw = [
    { date: "2026-12-01", actual_cost: 10, total_tokens: 100_000, requests: 20 },
    { date: "2026-12-02", actual_cost: 10, total_tokens: 100_000, requests: 20 },
    { date: "2026-12-03", actual_cost: 10, total_tokens: 100_000, requests: 20 },
    { date: "2026-12-04", actual_cost: 10, total_tokens: 100_000, requests: 20 },
    { date: "2026-12-05", actual_cost: 10, total_tokens: 100_000, requests: 20 },
    { date: "2026-12-06", actual_cost: 10, total_tokens: 100_000, requests: 20 },
    { date: "2026-12-07", actual_cost: 10, total_tokens: 100_000, requests: 20 },
    // Hoje parcial com pico anômalo que NÃO pode contaminar a média de 7 dias completos
    { date: "2026-12-08", actual_cost: 999, total_tokens: 9_000_000, requests: 900 },
  ];

  const points = normalizeTrendPoints(raw, today);
  assert.equal(points.length, 8);
  assert.equal(points[7].isPartialToday, true);
  assert.equal(points[6].isPartialToday, false);

  const avg = computeAverageDailySpend(points, today, 7);
  assert.equal(avg.completeDaysUsed, 7);
  assert.equal(avg.avgDailyCost, 10);
  assert.equal(avg.avgDailyTokens, 100_000);
  assert.equal(avg.avgDailyRequests, 20);

  const runway = computeBalanceRunway(100, avg.avgDailyCost, nowMs);
  assert.equal(runway.hasHistory, true);
  assert.equal(runway.days, 10);
  assert.equal(runway.estimatedDateLabel, "18 de dezembro");
  assert.match(runway.sentence, /US\$ 10,00\/dia/);
  assert.match(runway.sentence, /10 dias/);
  assert.match(runway.sentence, /18 de dezembro/);

  const noHistory = computeBalanceRunway(100, 0, nowMs);
  assert.equal(noHistory.hasHistory, false);
  assert.equal(noHistory.sentence, "Ainda sem histórico para estimar a duração do saldo");
});

// 2. Delta de hoje vs média 7d projetada no mesmo horário e formatadores pt-BR
test("T161: delta hoje vs média 7d e formatadores pt-BR", () => {
  // Meio-dia local (12:00 -> 50% do dia decorrido; projeção de 10/dia = 5)
  const noon = new Date(2026, 11, 8, 12, 0, 0);
  const below = computeTodayDeltaVsAverage(4, 10, true, noon);
  assert.equal(below.tone, "ok");
  assert.equal(below.label, "−20% contra o mesmo horário");

  const above = computeTodayDeltaVsAverage(6.5, 10, true, noon);
  assert.equal(above.tone, "warn");
  assert.equal(above.label, "+30% contra o mesmo horário");

  const empty = computeTodayDeltaVsAverage(5, null, true, noon);
  assert.equal(empty.tone, "neutral");
  assert.equal(empty.label, "");

  assert.equal(formatCurrencyPtBr(1234.56), "US$ 1.234,56");
  assert.equal(formatCompactTokensPtBr(1_500_000), "1,5M");
  assert.equal(formatLatencyPtBr(620), "620 ms");
  assert.equal(formatLatencyPtBr(1450), "1,5 s");
});

// 3. Distribuição de dinheiro inclui grupos com gasto zero como "sem uso"
test("T161: aggregateMoneyDistribution marca grupos sem gasto como 'sem uso'", () => {
  const dist = aggregateMoneyDistribution({
    snapshotGroups: [
      { group_id: 1, group_name: "Anthropic", actual_cost: 60, requests: 120, total_tokens: 500_000 },
      { group_id: 2, group_name: "OpenAI", actual_cost: 40, requests: 80, total_tokens: 300_000 },
    ],
    snapshotModels: [
      { model: "claude-sonnet-4-5", actual_cost: 60, requests: 120, total_tokens: 500_000 },
    ],
    availableChannels: [
      { id: 3, name: "Gemini", platform: "gemini" },
    ],
  });

  assert.equal(dist.groups.length, 3);
  assert.equal(dist.groups[0].name, "Anthropic");
  assert.equal(dist.groups[0].unused, false);
  const gemini = dist.groups.find((g) => g.name === "Gemini");
  assert.ok(gemini);
  assert.equal(gemini.unused, true);
  assert.equal(gemini.subtitle, "sem uso");
});

// 4. Saúde dos grupos inclui causa para canais degradados
test("T161: buildGroupHealthRows gera LED, disponibilidade, TTFT e causa", () => {
  const rows = buildGroupHealthRows({
    range: "24h",
    groupBy: "platform_group_model",
    snapshot: { status: "live", data: null, fetched_at: "2026-12-08T15:00:00Z" },
    models: { status: "empty", data: null, fetched_at: null },
    matrix: {
      status: "live",
      fetched_at: "2026-12-08T15:00:00Z",
      data: {
        items: [
          {
            group_id: 1,
            group_name: "Anthropic",
            platform: "anthropic",
            metrics: { request_count: 100, success_rate: 0.998, error_rate: 0.002, ttft: { p50_ms: 480 } },
            health: { overall: "healthy" },
          },
          {
            group_id: 2,
            group_name: "OpenAI",
            platform: "openai",
            metrics: { request_count: 50, success_rate: 0.96, error_rate: 0.04, ttft: { p50_ms: 1120 } },
            health: { overall: "degraded" },
          },
        ],
      },
    },
    errors: {
      status: "live",
      fetched_at: "2026-12-08T15:00:00Z",
      data: {
        items: [
          {
            category: "rate_limit",
            rate: 0.04,
            ignored: false,
            details: [{ platform: "openai", status_code: 429 }],
          },
        ],
      },
    },
  });

  assert.equal(rows.length, 2);
  assert.equal(rows[0].name, "OpenAI");
  assert.equal(rows[0].tone, "warn");
  assert.match(rows[0].cause || "", /rate_limit \(HTTP 429\)/);
  assert.equal(rows[1].name, "Anthropic");
  assert.equal(rows[1].tone, "ok");
  assert.equal(rows[1].cause, null);
});

// 5. Wrapper local preserva binding de `this` ao desestruturar ctx.host.request
test("T161: wrapHostContextForChannelMonitor preserva binding de this em ctx.host.request", async () => {
  const hostObj = {
    marker: "bound-ok",
    async request(opts) {
      if (this !== hostObj) throw new TypeError("lost this binding");
      return { ok: true, marker: this.marker, url: opts.url };
    },
  };
  const wrapped = wrapHostContextForChannelMonitor({ host: hostObj });
  const detached = wrapped.host.request;
  const res = await detached({ url: "/api/v1/channel-monitor-v2/snapshot" });
  assert.equal(res.ok, true);
  assert.equal(res.marker, "bound-ok");
});

// 6. Carregador paralelo isola falhas por bloco
test("T161: loadOverviewData isola erro de stats/health sem quebrar saldo, curva, dinheiro e agentes", async () => {
  const nowMs = Date.UTC(2026, 11, 8, 15, 0, 0);
  const fetchedAt = "2026-12-08T14:59:30.000Z";

  const mockClient = {
    async getUserProfile() {
      return {
        status: "live",
        source: "api",
        route: "/user/profile",
        fetched_at: fetchedAt,
        data: { id: 1, username: "helton", email: "h@example.com", balance: 250.5, active_api_keys: 2 },
      };
    },
    async getWalletBalance() {
      return { status: "live", source: "api", route: "/wallet/balance", fetched_at: fetchedAt, data: { balance_usd: 250.5 } };
    },
    async getDashboardStats() {
      return {
        status: "error",
        source: "none",
        route: "/usage/dashboard/stats",
        fetched_at: null,
        data: null,
        error: { http_status: 502, message: "Bad Gateway" },
      };
    },
    async getDashboardSnapshotV2() {
      return {
        status: "live",
        source: "api",
        route: "/usage/dashboard/snapshot-v2",
        fetched_at: fetchedAt,
        data: {
          trend: [
            { date: "2026-12-06", actual_cost: 20, total_tokens: 200_000, requests: 40 },
            { date: "2026-12-07", actual_cost: 30, total_tokens: 300_000, requests: 60 },
          ],
          groups: [{ group_id: 1, group_name: "Anthropic", actual_cost: 50, requests: 100, total_tokens: 500_000 }],
          models: [{ model: "claude-sonnet-4-5", actual_cost: 50, requests: 100, total_tokens: 500_000 }],
        },
      };
    },
    async listApiKeys() {
      return { status: "live", source: "api", route: "/keys", fetched_at: fetchedAt, data: { items: [] } };
    },
    async listAvailableChannels() {
      return { status: "live", source: "api", route: "/groups/available", fetched_at: fetchedAt, data: [{ id: 2, name: "Google" }] };
    },
    async listUsage() {
      return {
        status: "live",
        source: "api",
        route: "/usage",
        fetched_at: fetchedAt,
        data: { items: [{ id: 1, model: "claude-sonnet-4-5", actual_cost: 1.2, input_tokens: 1000, output_tokens: 500 }] },
      };
    },
  };

  const snap = await loadOverviewData(
    { host: { request: async () => ({}) } },
    {
      token: "fixture-session-id",
      nowMs,
      client: mockClient,
      channelMonitorFetcher: async () => {
        throw new Error("HTTP 503");
      },
    }
  );

  assert.equal(snap.balance.status, "live");
  assert.equal(snap.balance.data.balanceUsd, 250.5);
  assert.equal(snap.trend.status, "live");
  assert.equal(snap.trend.data.runway.days, 10);
  assert.equal(snap.today.status, "error");
  assert.equal(snap.today.error.http_status, 502);
  assert.equal(snap.money.status, "live");
  assert.equal(snap.money.data.groups.length, 2);
  assert.equal(snap.health.status, "error");
  assert.equal(snap.agents.status, "empty");
  assert.equal(snap.agents.data.hasAttributedAgents, false);
});

// 7. Renderização do componente OverviewTab (estados completo, vazio de agentes, erro isolado e skeleton)
test("T161: OverviewTab renderiza autonomia, SVG com média/hoje parcial, Hoje, Dinheiro, Saúde e CTA desabilitado de agentes", () => {
  const React = createMockReact();
  const OverviewTab = createOverviewTabComponent({ react: React });
  const nowMs = Date.UTC(2026, 11, 8, 15, 0, 0);
  const fetchedAt = "2026-12-08T14:58:00.000Z";

  const snapshot = {
    generatedAt: fetchedAt,
    todayDateKey: "2026-12-08",
    balance: {
      status: "live",
      fetched_at: fetchedAt,
      source: "api",
      route: "/user/profile",
      data: { balanceUsd: 1234.56, username: "helton", email: "h@example.com", activeApiKeys: 3 },
    },
    trend: {
      status: "live",
      fetched_at: fetchedAt,
      source: "api",
      route: "/usage/dashboard/snapshot-v2",
      data: {
        points: [
          { date: "2026-12-06", labelShort: "6 dez", cost: 14, tokens: 120_000, requests: 40, isPartialToday: false },
          { date: "2026-12-07", labelShort: "7 dez", cost: 16, tokens: 140_000, requests: 50, isPartialToday: false },
          { date: "2026-12-08", labelShort: "8 dez", cost: 6, tokens: 55_000, requests: 18, isPartialToday: true },
        ],
        average7d: { avgDailyCost: 15, avgDailyTokens: 130_000, avgDailyRequests: 45, completeDaysUsed: 2, hasHistory: true },
        runway: {
          days: 82,
          avgDailyCost: 15,
          estimatedDateLabel: "28 de fevereiro",
          sentence: "No ritmo dos últimos 7 dias (US$ 15,00/dia), dura cerca de 82 dias — até 28 de fevereiro.",
          hasHistory: true,
        },
      },
    },
    today: {
      status: "live",
      fetched_at: fetchedAt,
      source: "api",
      route: "/usage/dashboard/stats",
      data: {
        costUsd: 6,
        tokens: 55_000,
        requests: 18,
        ttftMs: 520,
        costDelta: { pct: -60, label: "-60% vs média 7d", tone: "ok" },
        tokensDelta: { pct: -58, label: "-58% vs média 7d", tone: "ok" },
        requestsDelta: { pct: -60, label: "-60% vs média 7d", tone: "ok" },
      },
    },
    money: {
      status: "live",
      fetched_at: fetchedAt,
      source: "api",
      route: "/usage/dashboard/snapshot-v2",
      data: {
        groups: [
          { id: "1", name: "Anthropic", costUsd: 90, requests: 180, tokens: 800_000, sharePct: 100, unused: false, subtitle: "100% · 180 reqs" },
          { id: "2", name: "OpenAI", costUsd: 0, requests: 0, tokens: 0, sharePct: 0, unused: true, subtitle: "sem uso" },
        ],
        models: [],
        totalGroupCostUsd: 90,
        totalModelCostUsd: 0,
      },
    },
    health: {
      status: "error",
      fetched_at: null,
      source: "none",
      route: "/channel-monitor-v2/matrix",
      data: null,
      error: { http_status: 502, message: "upstream offline" },
    },
    agents: {
      status: "empty",
      fetched_at: fetchedAt,
      source: "api",
      route: "/usage",
      data: {
        hasAttributedAgents: false,
        report: { agents: [], totals: { requests: 10, attributed_requests: 0, unattributed_requests: 10, cost: 5, actual_cost: 5, tokens: { input: 0, output: 0, cache_creation: 0, cache_read: 0, total: 0 } } },
      },
    },
  };

  const tree = renderTree(React.createElement(OverviewTab, { initialSnapshot: snapshot, nowMs }));
  const text = collectText(tree);

  assert.match(text, /US\$ 1\.234,56/);
  assert.match(text, /dura cerca de 82 dias/);
  assert.match(text, /hoje, parcial/);
  assert.match(text, /Hoje/);
  assert.match(text, /Para onde vai o dinheiro/);
  assert.match(text, /sem uso/);
  assert.match(text, /Não foi possível carregar a saúde dos grupos: HTTP 502/);
  assert.match(text, /Ativar identificação/);
  assert.match(text, /Aguardando liberação/);

  assert.equal(findNodes(tree, (n) => n.props?.["data-avg-line"] === "true").length, 1);
  assert.equal(findNodes(tree, (n) => n.props?.["data-partial-today-segment"] === "true").length, 1);
  const disabledBtns = findNodes(tree, (n) => n.type === "button" && n.props?.disabled === true);
  assert.ok(disabledBtns.length >= 1);

  // Skeleton quando initialLoading=true e sem snapshot
  const skelTree = renderTree(React.createElement(OverviewTab, { initialLoading: true, initialSnapshot: null, nowMs }));
  const skels = findNodes(skelTree, (n) => String(n.props?.className || "").includes("ov-skel"));
  assert.ok(skels.length >= 6);
});

// 8. Auditoria estática: zero hardcode de protótipo, zero uppercase, zero monospace, hex só semântico
test("T161: auditoria estática de higiene visual e zero números fixos", () => {
  const dataSrc = readFileSync(join(__dirname, "src/services/overview-data.ts"), "utf8");
  const viewSrc = readFileSync(join(__dirname, "src/views/OverviewTab.tsx"), "utf8");

  for (const forbidden of ["142.80", "142,80", "12.40", "12,40", "text-transform: uppercase", "textTransform: \"uppercase\"", "ui-monospace", "monospace"]) {
    assert.equal(dataSrc.includes(forbidden), false, `Encontrado proibido '${forbidden}' em overview-data.ts`);
    assert.equal(viewSrc.includes(forbidden), false, `Encontrado proibido '${forbidden}' em OverviewTab.tsx`);
  }

  const allowedHex = new Set(
    [
      ...Object.values(OVERVIEW_SEMANTIC_COLORS.dark),
      ...Object.values(OVERVIEW_SEMANTIC_COLORS.light),
    ].map((c) => c.toLowerCase())
  );
  const foundHex = viewSrc.match(/#[0-9a-fA-F]{3,8}\b/g) || [];
  for (const hex of foundHex) {
    assert.ok(allowedHex.has(hex.toLowerCase()), `Cor hex não semântica encontrada em OverviewTab.tsx: ${hex}`);
  }
  assert.ok(OVERVIEW_TAB_CSS.includes("tabular-nums"));
});
