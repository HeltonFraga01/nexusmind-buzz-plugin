import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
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
  computeTodayDeltaVsAverage,
  aggregateMoneyDistribution,
  createOverviewTabComponent,
  createUsageTabComponent,
  createNexusMindApiClient,
  formatUsageCostUsd,
  formatUsageDurationMs,
} = mod;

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
      const changed = !prev || !deps || deps.length !== prev.deps.length || deps.some((d, idx) => !Object.is(d, prev.deps[idx]));
      if (changed) memos[i] = { value: fn(), deps: deps || [] };
      return memos[i].value;
    },
    useCallback(fn, deps) {
      return React.useMemo(() => fn, deps);
    },
    useEffect(fn, deps) {
      const i = ei++;
      const prev = effects[i];
      const changed = !prev || !deps || deps.length !== prev.deps.length || deps.some((d, idx) => !Object.is(d, prev.deps[idx]));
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

function findNodes(node, predicate, out = []) {
  if (!node || typeof node !== "object") return out;
  if (Array.isArray(node)) {
    for (const c of node) findNodes(c, predicate, out);
    return out;
  }
  if (predicate(node)) out.push(node);
  for (const c of node.children || []) findNodes(c, predicate, out);
  return out;
}

// 1. Teste puro da projeção de hoje até a mesma hora do dia (fuso local)
test("T164: variacao de hoje projeta media 7d ate a mesma hora local e oculta com menos de 2 h", () => {
  // 01:30 local (< 2h decorridas) -> não mostra variação
  const earlyMorning = new Date(2026, 11, 9, 1, 30, 0);
  const earlyRes = computeTodayDeltaVsAverage(10, 100, true, earlyMorning);
  assert.equal(earlyRes.pct, null);
  assert.equal(earlyRes.label, "");
  assert.equal(earlyRes.tone, "neutral");

  // 01:59:59 local (< 2h) -> ainda oculto
  const almostTwo = new Date(2026, 11, 9, 1, 59, 59);
  assert.equal(computeTodayDeltaVsAverage(20, 100, true, almostTwo).label, "");

  // 06:00 local (25% do dia; média 100/dia -> projeção 25)
  // Hoje = 28 -> +12% contra o mesmo horário (warn porque gasto acima)
  const sixAm = new Date(2026, 11, 9, 6, 0, 0);
  const above = computeTodayDeltaVsAverage(28, 100, true, sixAm);
  assert.equal(above.label, "+12% contra o mesmo horário");
  assert.equal(above.tone, "warn");

  // Hoje = 23 -> -8% contra o mesmo horário (ok porque gasto abaixo)
  const below = computeTodayDeltaVsAverage(23, 100, true, sixAm);
  assert.equal(below.label, "−8% contra o mesmo horário");
  assert.equal(below.tone, "ok");

  // 18:00 local (75% do dia; média 100/dia -> projeção 75)
  // Hoje = 75 -> 0% contra o mesmo horário (ok)
  const sixPm = new Date(2026, 11, 9, 18, 0, 0);
  const exact = computeTodayDeltaVsAverage(75, 100, true, sixPm);
  assert.equal(exact.label, "0% contra o mesmo horário");
  assert.equal(exact.tone, "ok");
});

// 2. Metas e barras sem separador "·" em OverviewTab e overview-data
test("T164: OverviewTab e overview-data nao usam separador ponto medio e exibem Gasto por agente inteiro", () => {
  const dist = aggregateMoneyDistribution({
    snapshotGroups: [
      { group_id: 1, group_name: "Antigravity", actual_cost: 1600.73, requests: 18420, total_tokens: 90_000_000 },
    ],
    availableChannels: [{ id: 2, name: "Gemini", platform: "gemini" }],
  });
  assert.equal(dist.groups[0].subtitle, "18.420 requisições");
  assert.equal(dist.groups[0].subtitle.includes("·"), false);
  assert.equal(dist.groups[1].subtitle, "sem uso");

  const { React, expandTree } = createMockReact();
  const OverviewTab = createOverviewTabComponent({ react: React });
  const nowMs = new Date(2026, 11, 9, 12, 0, 0).getTime();
  const fetchedAt = new Date(nowMs - 120_000).toISOString();

  const snapshot = {
    generatedAt: fetchedAt,
    todayDateKey: "2026-12-09",
    balance: { status: "live", fetched_at: fetchedAt, source: "api", route: "/user/profile", data: { balanceUsd: 4151.95, username: "HeltonFraga01", email: null, activeApiKeys: 3 } },
    trend: {
      status: "live",
      fetched_at: fetchedAt,
      source: "api",
      route: "/usage/dashboard/snapshot-v2",
      data: {
        points: [
          { date: "2026-12-08", labelShort: "8 dez", cost: 100, tokens: 1_000_000, requests: 1000, isPartialToday: false },
          { date: "2026-12-09", labelShort: "9 dez", cost: 46, tokens: 480_000, requests: 460, isPartialToday: true },
        ],
        average7d: { avgDailyCost: 100, avgDailyTokens: 1_000_000, avgDailyRequests: 1000, completeDaysUsed: 7, hasHistory: true },
        runway: { days: 41, avgDailyCost: 100, estimatedDateLabel: "19 de janeiro", sentence: "No ritmo dos últimos 7 dias (US$ 100,00/dia), dura cerca de 41 dias — até 19 de janeiro.", hasHistory: true },
      },
    },
    today: {
      status: "live",
      fetched_at: fetchedAt,
      source: "api",
      route: "/usage/dashboard/stats",
      data: {
        costUsd: 46,
        tokens: 480_000,
        requests: 460,
        ttftMs: 1800,
        costDelta: computeTodayDeltaVsAverage(46, 100, true, nowMs),
        tokensDelta: computeTodayDeltaVsAverage(480_000, 1_000_000, true, nowMs),
        requestsDelta: computeTodayDeltaVsAverage(460, 1000, true, nowMs),
      },
    },
    money: { status: "live", fetched_at: fetchedAt, source: "api", route: "/usage/dashboard/snapshot-v2", data: dist },
    health: { status: "live", fetched_at: fetchedAt, source: "channel-monitor-v2", route: "/channel-monitor-v2/matrix", data: [] },
    agents: {
      status: "empty",
      fetched_at: fetchedAt,
      source: "api",
      route: "/usage",
      data: { hasAttributedAgents: false, report: { agents: [], totals: { requests: 10, attributed_requests: 0, unattributed_requests: 10, cost: 5, actual_cost: 5, tokens: { input: 0, output: 0, cache_creation: 0, cache_read: 0, total: 0 } } } },
    },
  };

  const tree = expandTree(React.createElement(OverviewTab, { initialSnapshot: snapshot, nowMs }));
  const text = collectText(tree).join(" ");

  assert.equal(text.includes("·"), false, "Visão geral renderizada não pode conter separador '·'");
  assert.match(text, /−8% contra o mesmo horário/);
  assert.match(text, /Os agentes ainda não se identificam ao roteador/);
  assert.match(text, /Ativar identificação/);
  assert.equal(tree.props.className, "ov-root", "Container raiz deve aplicar classe ov-root (overflow visible + padding-bottom)");
});

// 3. Regras do protótipo na aba Uso (UsageTab.tsx)
test("T164: UsageTab segue regras do prototipo (pt-BR, sem ponto medio, sem mono em custos, hierarquia de resumo)", async () => {
  localStorage.clear();
  assert.equal(formatUsageCostUsd(1234.56), "US$ 1.234,56");
  assert.equal(formatUsageDurationMs(1420), "1,42 s");

  const host = {
    async request(req) {
      const p = new URL(String(req.url)).pathname;
      if (p === "/api/v1/usage/stats") {
        return { status: 200, body: JSON.stringify({ code: 0, data: { total_requests: 1200, total_input_tokens: 400000, total_output_tokens: 100000, total_cache_tokens: 200000, total_tokens: 700000, total_cost: 28, total_actual_cost: 24.5, average_duration_ms: 1350 } }) };
      }
      if (p === "/api/v1/usage/dashboard/snapshot-v2") {
        return { status: 200, body: JSON.stringify({ code: 0, data: { trend: [{ date: "2026-12-08", requests: 600, total_tokens: 350000, actual_cost: 12.2 }, { date: "2026-12-09", requests: 600, total_tokens: 350000, actual_cost: 12.3 }], models: [{ model: "claude-sonnet-4-6", requests: 1200, total_tokens: 700000, actual_cost: 24.5 }] } }) };
      }
      if (p === "/api/v1/keys") {
        return { status: 200, body: JSON.stringify({ code: 0, data: { items: [{ id: 1, name: "chave-principal", status: "active", quota: 100, quota_used: 24.5, last_used_at: "2026-12-09T10:00:00Z" }] } }) };
      }
      if (p === "/api/v1/usage/dashboard/api-keys-usage") {
        return { status: 200, body: JSON.stringify({ code: 0, data: { stats: { "1": { api_key_id: 1, today_actual_cost: 4.5, total_actual_cost: 24.5 } } } }) };
      }
      if (p === "/api/v1/usage/errors") {
        return { status: 200, body: JSON.stringify({ code: 0, data: { items: [{ id: 1, status_code: 429, category: "rate_limit", message: "limit", created_at: "2026-12-09T09:00:00Z" }] } }) };
      }
      if (p === "/api/v1/usage") {
        return { status: 200, body: JSON.stringify({ code: 0, data: { items: [{ id: 1, model: "claude-sonnet-4-6", session_id: "buzz-agent:arquiteto", input_tokens: 1000, output_tokens: 500, actual_cost: 0.45, duration_ms: 900, created_at: "2026-12-09T10:00:00Z" }] } }) };
      }
      return { status: 404, body: JSON.stringify({ code: 404 }) };
    },
  };

  const client = createNexusMindApiClient({ host }, { baseUrl: "https://api.nexusmind.test/api/v1", getToken: () => "tok" });
  const { React, renderAndFlush } = createMockReact();
  const UsageTab = createUsageTabComponent({ react: React });
  const tree = await renderAndFlush(UsageTab, { token: "tok", apiClient: client });
  const text = collectText(tree).join(" ");

  // Nenhum separador '·' nas metas, barras, chips ou erros da aba Uso (exceto eixo interno do AreaChart compartilhado)
  const textWithoutChartAxis = text.replace(/mín\s+[^·]+·\s+máx\s+\S+/g, "");
  assert.equal(textWithoutChartAxis.includes("·"), false, "Aba Uso renderizada não pode conter separador '·' em metas/barras/erros");
  assert.match(text, /US\$ 24,50/);
  assert.match(text, /1,35 s/);

  // Hierarquia: resumo único (.ut-summary) em vez de 4 cartões iguais (.nm-kpi-grid)
  assert.equal(findNodes(tree, (n) => n.props?.className === "ut-summary").length, 1);
  assert.equal(findNodes(tree, (n) => String(n.props?.className || "").includes("nm-kpi-grid")).length, 0);

  // Células de tabela de custos/cotas não devem usar nm-mono
  const monoTds = findNodes(tree, (n) => n.type === "td" && String(n.props?.className || "").includes("nm-mono"));
  assert.equal(monoTds.length, 0, "Custos e cotas na tabela de chaves não devem usar fonte monospace");

  // Guarda estática nos arquivos-fonte T164
  const usageSrc = fs.readFileSync(path.resolve(__dirname, "src/views/UsageTab.tsx"), "utf8");
  const overviewSrc = fs.readFileSync(path.resolve(__dirname, "src/views/OverviewTab.tsx"), "utf8");
  const overviewDataSrc = fs.readFileSync(path.resolve(__dirname, "src/services/overview-data.ts"), "utf8");
  assert.equal(usageSrc.includes("·"), false, "UsageTab.tsx não pode conter separador '·'");
  assert.equal(overviewSrc.includes("·"), false, "OverviewTab.tsx não pode conter separador '·'");
  assert.equal(overviewDataSrc.includes("·"), false, "overview-data.ts não pode conter separador '·'");
  assert.doesNotMatch(usageSrc, /text-transform:\s*uppercase/i);
});

// 4. Regressão T164: componente compartilhado TrendAreaChart (2 instâncias, IDs distintos, stop-color/text-anchor via style, período pt-BR)
test("T164: duas instancias de TrendAreaChart na mesma arvore tem ids de degrade distintos e fill url(#id) correspondente", () => {
  const { React, expandTree } = createMockReact();
  const TrendAreaChart = mod.createTrendAreaChartComponent(React);

  const tree = expandTree(
    React.createElement(
      "div",
      null,
      React.createElement(TrendAreaChart, {
        points: [
          { label: "7 dez", value: 92 },
          { label: "8 dez", value: 100 },
          { label: "9 dez", value: 46, isPartialToday: true },
        ],
        avgValue: 101,
        avgLabel: "média 7d US$ 101,00",
      }),
      React.createElement(TrendAreaChart, {
        points: [
          { label: "07/12", value: 10 },
          { label: "08/12", value: 25 },
          { label: "09/12", value: 18 },
        ],
      })
    )
  );

  const grads = findNodes(tree, (n) => n.type === "linearGradient");
  assert.equal(grads.length, 2, "Deve haver 2 <linearGradient> na árvore");
  const id1 = grads[0].props?.id;
  const id2 = grads[1].props?.id;
  assert.ok(id1 && id2 && id1 !== id2, `IDs de degradê devem ser distintos (${id1} vs ${id2})`);

  const areaPaths = findNodes(
    tree,
    (n) => n.type === "path" && typeof n.props?.fill === "string" && n.props.fill.startsWith("url(#")
  );
  assert.equal(areaPaths.length, 2);
  assert.equal(areaPaths[0].props.fill, `url(#${id1})`);
  assert.equal(areaPaths[1].props.fill, `url(#${id2})`);

  // Stops usam style.stopColor / style.stopOpacity para não ficar preto em HTML estático
  const stops = findNodes(tree, (n) => n.type === "stop");
  assert.equal(stops.length, 4);
  for (const st of stops) {
    assert.ok(st.props?.style?.stopColor, "stop deve definir style.stopColor");
    assert.equal(typeof st.props?.style?.stopOpacity, "number", "stop deve definir style.stopOpacity");
  }

  // Rótulo média 7d ancorado à direita com margem interna
  const avgTexts = findNodes(tree, (n) => n.type === "text");
  assert.equal(avgTexts.length, 1);
  assert.equal(avgTexts[0].props?.style?.textAnchor, "end");
  assert.ok(Number(avgTexts[0].props?.x) <= 670, "x do rótulo deve ter margem interna da borda direita");

  // Período da aba Uso em pt-BR
  assert.equal(mod.formatUsagePeriodLabelPtBr("2026-12-03", "2026-12-09"), "3 a 9 de dez.");
  assert.equal(mod.formatUsagePeriodLabelPtBr("2026-11-28", "2026-12-04"), "28 de nov. a 4 de dez.");
  assert.equal(mod.formatUsagePeriodLabelPtBr("2026-12-09", "2026-12-09"), "9 de dez.");
});

