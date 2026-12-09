import test from "node:test";
import assert from "node:assert/strict";

function createMockReact() {
  const states = [];
  let cursor = 0;
  let rerenderCount = 0;
  const effects = [];

  const React = {
    Fragment: Symbol.for("react.fragment"),
    createElement(type, props, ...children) {
      const flat = [];
      const push = (c) => {
        if (c === null || c === undefined || c === false || c === true) return;
        if (Array.isArray(c)) c.forEach(push);
        else flat.push(c);
      };
      children.forEach(push);
      return { type, props: props || {}, children: flat };
    },
    useState(init) {
      const idx = cursor++;
      if (states[idx] === undefined) {
        states[idx] = typeof init === "function" ? init() : init;
      }
      const setter = (val) => {
        states[idx] = typeof val === "function" ? val(states[idx]) : val;
        rerenderCount++;
      };
      return [states[idx], setter];
    },
    useMemo(fn) {
      return fn();
    },
    useCallback(fn) {
      return fn;
    },
    useRef(init) {
      const idx = cursor++;
      if (states[idx] === undefined) states[idx] = { current: init };
      return states[idx];
    },
    useEffect(fn) {
      effects.push(fn);
    },
  };

  function renderTree(Component, props = {}) {
    cursor = 0;
    effects.length = 0;
    const expand = (node) => {
      if (!node || typeof node !== "object") return node;
      if (Array.isArray(node)) return node.map(expand);
      if (typeof node.type === "function") {
        const rendered = node.type({ ...(node.props || {}), children: node.children });
        return expand(rendered);
      }
      if (node.children) {
        return { ...node, children: node.children.map(expand) };
      }
      return node;
    };
    const root = expand(React.createElement(Component, props));
    return {
      root,
      runEffects() {
        for (const fn of effects) fn();
      },
      getRerenderCount: () => rerenderCount,
    };
  }

  return { React, renderTree };
}

function walk(node, visitor) {
  if (!node || typeof node !== "object") return;
  if (Array.isArray(node)) {
    for (const item of node) walk(item, visitor);
    return;
  }
  visitor(node);
  if (Array.isArray(node.children)) {
    for (const child of node.children) walk(child, visitor);
  }
}

function collectText(node) {
  if (node === null || node === undefined || typeof node === "boolean") return "";
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(collectText).join(" ");
  if (typeof node === "object" && Array.isArray(node.children)) {
    return node.children.map(collectText).join(" ");
  }
  return "";
}

function findAll(root, predicate) {
  const out = [];
  walk(root, (n) => {
    if (predicate(n)) out.push(n);
  });
  return out;
}

function installMockStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  globalThis.localStorage = {
    getItem(k) {
      return map.has(k) ? map.get(k) : null;
    },
    setItem(k, v) {
      map.set(k, String(v));
    },
    removeItem(k) {
      map.delete(k);
    },
    clear() {
      map.clear();
    },
  };
  return map;
}

const GROUPS = {
  nexusmind_openai: {
    id: "nexusmind_openai",
    platformKey: "openai",
    groupName: "Saldo OpenAI",
    displayName: "NexusMind OpenAI",
    defaultKey: "sk-test",
    defaultModel: "gpt-6.1-terra",
    defaultCtx: 131072,
    defaultOut: 8192,
  },
  nexusmind_anthropic: {
    id: "nexusmind_anthropic",
    platformKey: "anthropic",
    groupName: "Saldo Claude",
    displayName: "NexusMind Anthropic",
    defaultKey: "sk-test",
    defaultModel: "claude-sonnet-4-6",
    defaultCtx: 200000,
    defaultOut: 8192,
  },
  nexusmind_antigravity: {
    id: "nexusmind_antigravity",
    platformKey: "antigravity",
    groupName: "Antigravity-Saldo",
    displayName: "NexusMind Anti-Gravity",
    defaultKey: "sk-test",
    defaultModel: "gemini-2.5-flash",
    defaultCtx: 1048576,
    defaultOut: 65536,
  },
};

test("T206.1: identidade canônica deduplica modelos repetidos (prefixo duplicado + estado conflitante) na tabela e no gráfico", async () => {
  const {
    canonicalizeModelId,
    extractNormalizedModelSlug,
    buildCanonicalModelKey,
    buildModelRankingSnapshot,
    createModelRankingTabComponent,
  } = await import("./plugin.js");

  assert.equal(
    canonicalizeModelId("nvidia/nvidia/nemotron-3.5-super-vl-120b-a12b"),
    "nvidia/nemotron-3.5-super-vl-120b-a12b"
  );
  assert.equal(
    extractNormalizedModelSlug("nvidia/nvidia/nemotron-3.5-super-vl-120b-a12b"),
    extractNormalizedModelSlug("nemotron-3.5-super-vl-120b-a12b")
  );
  assert.equal(
    buildCanonicalModelKey("nvidia/nvidia/nemotron-3.5-super-vl-120b-a12b", "nexusmind_openai"),
    buildCanonicalModelKey("nemotron-3.5-super-vl-120b-a12b", "nexusmind_openai")
  );

  const snap = buildModelRankingSnapshot({
    catalogModels: [
      { id: "nvidia/nvidia/nemotron-3.5-super-vl-120b-a12b", groups: ["nexusmind_openai"] },
      { id: "nvidia/nemotron-3.5-super-vl-120b-a12b", groups: ["nexusmind_openai"] },
      { id: "nemotron-3.5-super-vl-120b-a12b", groups: ["nexusmind_openai"] },
      { id: "nvidia/nemotron-3.5-bolt-e4b", groups: ["nexusmind_openai"] },
      { id: "nemotron-3.5-bolt-e4b", groups: ["nexusmind_openai"] },
    ],
    groups: GROUPS,
    usageByModel: {
      "nvidia/nemotron-3.5-super-vl-120b-a12b": { calls: 12, avgDurationMs: 650, avgCostUsd: 0 },
      "nemotron-3.5-super-vl-120b-a12b": { calls: 8, avgDurationMs: 700, avgCostUsd: 0 },
    },
    controlPlaneModels: [
      {
        model: "nvidia/nvidia/nemotron-3.5-super-vl-120b-a12b",
        provider: "nexusmind_openai",
        online: true,
        evalApproved: true,
        evalScore: 78.3,
        latencyMs: 640,
        toolCallOk: true,
        policyState: "auto",
      },
      {
        model: "nemotron-3.5-super-vl-120b-a12b",
        provider: "nexusmind_openai",
        online: false,
        evalApproved: false,
        evalScore: 11.1,
        latencyMs: 3200,
        toolCallOk: false,
        policyState: "auto",
      },
      {
        model: "nvidia/nemotron-3.5-bolt-e4b",
        provider: "nexusmind_openai",
        online: true,
        evalApproved: true,
        evalScore: 72.9,
        latencyMs: 420,
        toolCallOk: true,
        policyState: "auto",
      },
      {
        model: "nemotron-3.5-bolt-e4b",
        provider: "nexusmind_openai",
        online: true,
        evalApproved: true,
        evalScore: 69.1,
        latencyMs: 490,
        toolCallOk: true,
        policyState: "auto",
      },
    ],
    quarantines: {
      "nemotron-3.5-super-vl-120b-a12b": {
        model: "nemotron-3.5-super-vl-120b-a12b",
        until: Date.now() + 600_000,
        reason: "rate_limit",
      },
    },
    tier: "geral",
  });

  const superRows = snap.models.filter((r) => r.model.toLowerCase().includes("nemotron-3.5-super-vl"));
  const boltRows = snap.models.filter((r) => r.model.toLowerCase().includes("nemotron-3.5-bolt"));

  assert.equal(superRows.length, 1, "nemotron-3.5-super-vl deve aparecer apenas uma única vez");
  assert.equal(boltRows.length, 1, "nemotron-3.5-bolt deve aparecer apenas uma única vez");
  assert.equal(superRows[0].calls, 20, "Chamadas de aliases do mesmo modelo devem ser consolidadas");
  assert.equal(superRows[0].quarantined, true, "Estado de quarentena consolidado deve prevalecer sem duplicar linha");

  // Gráfico "Melhores modelos" também deve deduplicar cpModels por slug
  installMockStorage({});
  const { React, renderTree } = createMockReact();
  const ModelRankingTab = createModelRankingTabComponent(
    { react: React, host: {}, agents: { snapshot: () => ({ agents: [], running: [] }) } },
    GROUPS
  );
  const { root } = renderTree(ModelRankingTab, {
    models: [{ id: "nvidia/nemotron-3.5-super-vl-120b-a12b", groups: ["nexusmind_openai"] }],
    disabledModels: [],
    modelTests: {},
    onTestSingleModel: async () => {},
    onNotify: () => {},
    initialControlPlane: {
      evalVersion: "sota-v2",
      updatedAt: new Date().toISOString(),
      summary: { approvedCount: 2, totalEvaluated: 2, autoEligibleCount: 2, vipCount: 0, blockedCount: 0 },
      models: [
        { model: "nvidia/nvidia/nemotron-3.5-super-vl-120b-a12b", provider: "nexusmind_openai", online: true, evalApproved: true, evalScore: 84, latencyMs: 620 },
        { model: "nemotron-3.5-super-vl-120b-a12b", provider: "nexusmind_openai", online: false, evalApproved: false, evalScore: 11, latencyMs: 3200 },
        { model: "nvidia/nemotron-3.5-bolt-e4b", provider: "nexusmind_openai", online: true, evalApproved: true, evalScore: 73, latencyMs: 410 },
      ],
    },
  });
  const chartRows = findAll(root, (n) => Boolean(n.props?.["data-chart-model-row"]));
  assert.equal(chartRows.length, 2, "Gráfico 'Melhores modelos' deve deduplicar aliases repetidos");
});

test("T206.2: coerência Auto #1 — modelo VIP com nota maior não ocupa linha #1 à frente do Auto #1 eleito", async () => {
  installMockStorage({});
  const { buildModelRankingSnapshot, createModelRankingTabComponent, loadVipPolicy, setModelAccessMode } = await import("./plugin.js");

  let vipPolicy = loadVipPolicy();
  vipPolicy = setModelAccessMode(vipPolicy, "claude-sonnet-4-6", "vip");
  vipPolicy = setModelAccessMode(vipPolicy, "nvidia/nemotron-3.5-super-vl-120b-a12b", "auto");

  const cpFixture = {
    evalVersion: "sota-v2",
    updatedAt: new Date().toISOString(),
    summary: { approvedCount: 2, totalEvaluated: 2, autoEligibleCount: 1, vipCount: 1, blockedCount: 0 },
    bestByTier: { geral: "nvidia/nemotron-3.5-super-vl-120b-a12b" },
    models: [
      {
        model: "claude-sonnet-4-6",
        provider: "nexusmind_anthropic",
        online: true,
        evalApproved: true,
        evalScore: 95,
        latencyMs: 800,
        toolCallOk: true,
        policyState: "vip",
      },
      {
        model: "nvidia/nemotron-3.5-super-vl-120b-a12b",
        provider: "nexusmind_openai",
        online: true,
        evalApproved: true,
        evalScore: 84,
        latencyMs: 620,
        toolCallOk: true,
        policyState: "auto",
      },
    ],
  };

  const snap = buildModelRankingSnapshot({
    catalogModels: [
      { id: "claude-sonnet-4-6", groups: ["nexusmind_anthropic"] },
      { id: "nvidia/nemotron-3.5-super-vl-120b-a12b", groups: ["nexusmind_openai"] },
    ],
    groups: GROUPS,
    vipPolicy,
    controlPlaneModels: cpFixture.models,
    tier: "geral",
  });

  assert.ok(snap.bestByTier.geral, "Deve haver vencedor Auto #1");
  assert.equal(snap.bestByTier.geral.model, "nvidia/nemotron-3.5-super-vl-120b-a12b");
  assert.equal(
    snap.models[0].model,
    snap.bestByTier.geral.model,
    "Linha #1 da lista deve coincidir exatamente com Auto #1 (VIP fica após elegíveis Auto)"
  );

  const { React, renderTree } = createMockReact();
  const ModelRankingTab = createModelRankingTabComponent(
    { react: React, host: {}, agents: { snapshot: () => ({ agents: [], running: [] }) } },
    GROUPS
  );
  const { root } = renderTree(ModelRankingTab, {
    models: [
      { id: "claude-sonnet-4-6", groups: ["nexusmind_anthropic"] },
      { id: "nvidia/nemotron-3.5-super-vl-120b-a12b", groups: ["nexusmind_openai"] },
    ],
    disabledModels: [],
    modelTests: {},
    vipPolicy,
    onTestSingleModel: async () => {},
    onNotify: () => {},
    initialControlPlane: cpFixture,
  });

  const rows = findAll(root, (n) => Boolean(n.props?.["data-ranking-row"]));
  const winnerName = collectText(findAll(root, (n) => n.props?.className === "rt-winner-name")[0]).trim();
  const kpiWrapText = collectText(findAll(root, (n) => n.props?.["data-nm-sota-dashboard"] === "true")[0]);

  assert.equal(rows[0].props["data-ranking-row"], "nvidia/nemotron-3.5-super-vl-120b-a12b");
  assert.equal(winnerName, "nvidia/nemotron-3.5-super-vl-120b-a12b");
  assert.ok(kpiWrapText.includes(`Auto #1: ${winnerName}`), "KPI do topo deve exibir o mesmo Auto #1 da faixa e linha #1");
});

test("T206.3: testar modelo mantém a linha visível no lugar e exibe badge inline de resultado", async () => {
  installMockStorage({});
  const { createModelRankingTabComponent } = await import("./plugin.js");
  const { React, renderTree } = createMockReact();
  const ModelRankingTab = createModelRankingTabComponent(
    { react: React, host: {}, agents: { snapshot: () => ({ agents: [], running: [] }) } },
    GROUPS
  );

  let testedModelId = null;
  const baseProps = {
    models: [
      { id: "nvidia/nemotron-3.5-super-vl-120b-a12b", groups: ["nexusmind_openai"] },
      { id: "gemini-2.5-flash", groups: ["nexusmind_antigravity"] },
    ],
    disabledModels: [],
    onTestSingleModel: async (mid) => {
      testedModelId = mid;
    },
    onNotify: () => {},
  };

  // 1. Estado inicial + clique em Testar na linha 1
  const first = renderTree(ModelRankingTab, { ...baseProps, modelTests: {} });
  const testBtns = findAll(first.root, (n) => n.props?.["data-row-action"] === "test");
  assert.ok(testBtns.length >= 2);
  await testBtns[0].props.onClick();
  assert.ok(testedModelId, "Clique no botão de teste deve disparar onTestSingleModel");

  // 2. Estado durante o teste ("Testando...")
  const testingTree = renderTree(ModelRankingTab, {
    ...baseProps,
    modelTests: { [testedModelId]: { status: "testing" } },
  });
  const testingBadge = findAll(testingTree.root, (n) => n.props?.["data-row-test-status"] === "testing")[0];
  assert.ok(testingBadge, "Deve exibir badge inline 'Testando...' durante o teste");
  assert.equal(collectText(testingBadge).trim(), "Testando...");

  // 3. Estado pós-teste com erro: linha CONTINUA visível no lugar com badge inline "Falha no teste"
  const errorTree = renderTree(ModelRankingTab, {
    ...baseProps,
    modelTests: { [testedModelId]: { status: "error", errorMsg: "HTTP 502 Bad Gateway", latency: 920 } },
  });
  const rowsAfterError = findAll(errorTree.root, (n) => Boolean(n.props?.["data-ranking-row"]));
  assert.equal(rowsAfterError[0].props["data-ranking-row"], testedModelId, "Linha testada não pode sumir nem pular fora do lugar após falha");
  const errorBadge = findAll(errorTree.root, (n) => n.props?.["data-row-test-status"] === "error")[0];
  assert.ok(errorBadge, "Deve exibir badge inline 'Falha no teste'");
  assert.equal(collectText(errorBadge).trim(), "Falha no teste");
  assert.match(String(errorBadge.props?.title || ""), /HTTP 502/);

  // 4. Estado pós-teste OK: badge inline "Teste OK (310 ms)"
  const okTree = renderTree(ModelRankingTab, {
    ...baseProps,
    modelTests: { [testedModelId]: { status: "ok", latency: 310 } },
  });
  const okBadge = findAll(okTree.root, (n) => n.props?.["data-row-test-status"] === "ok")[0];
  assert.ok(okBadge, "Deve exibir badge inline 'Teste OK'");
  assert.match(collectText(okBadge), /Teste OK \(310 ms\)/);
});

test("T206.4: CSS sem sobreposição/truncamento (Custo, Modo, Ações) e seletor de agente com rótulo 'Agente:'", async () => {
  installMockStorage({});
  const { ROUTING_RANKING_CSS, createModelRankingTabComponent } = await import("./plugin.js");

  const costW = Number(ROUTING_RANKING_CSS.match(/\.rt-table\s+col\.rt-col-cost\s*\{\s*width:\s*(\d+)px;/)?.[1] || 0);
  const modeW = Number(ROUTING_RANKING_CSS.match(/\.rt-table\s+col\.rt-col-mode\s*\{\s*width:\s*(\d+)px;/)?.[1] || 0);
  const actionsW = Number(ROUTING_RANKING_CSS.match(/\.rt-table\s+col\.rt-col-actions\s*\{\s*width:\s*(\d+)px;/)?.[1] || 0);

  assert.ok(costW >= 100, `col.rt-col-cost deve ter >= 100px para não truncar 'US$ 0,0045' (atual: ${costW}px)`);
  assert.ok(modeW >= 110, `col.rt-col-mode deve ter >= 110px para 3 IconActions sem sobreposição (atual: ${modeW}px)`);
  assert.ok(actionsW >= 110, `col.rt-col-actions deve ter >= 110px para 3 IconActions sem sobreposição (atual: ${actionsW}px)`);
  assert.match(ROUTING_RANKING_CSS, /\.rt-table\s+td\[data-col="mode"\],\s*\.rt-table\s+td\[data-col="actions"\]\s*\{\s*overflow:\s*visible;/);

  const { React, renderTree } = createMockReact();
  const ModelRankingTab = createModelRankingTabComponent(
    {
      react: React,
      host: {},
      agents: {
        snapshot: () => ({
          agents: [{ key: "claude", name: "Claude", config: { model: "claude-sonnet-4-6", provider: "nexusmind_anthropic" } }],
          running: [],
        }),
      },
    },
    GROUPS
  );
  const { root } = renderTree(ModelRankingTab, {
    models: [{ id: "nvidia/nemotron-3.5-super-vl-120b-a12b", groups: ["nexusmind_openai"] }],
    disabledModels: [],
    modelTests: {},
    onTestSingleModel: async () => {},
    onNotify: () => {},
  });

  const agentWrap = findAll(root, (n) => n.props?.className === "rt-winner-agent-wrap")[0];
  assert.ok(agentWrap, "Container do seletor de agente deve existir");
  assert.ok(collectText(agentWrap).includes("Agente:"), "Deve exibir rótulo explícito 'Agente:' ao lado do seletor");
});

test("T206.5: loadGatewayUsageByModel alinha 'Chamadas' ao cache da Visão geral (30 dias)", async () => {
  installMockStorage({});
  const { writeCachedOverviewSnapshot, loadGatewayUsageByModel } = await import("./plugin.js");

  writeCachedOverviewSnapshot(globalThis.localStorage, {
    generatedAt: new Date().toISOString(),
    todayDateKey: "2026-12-09",
    money: {
      status: "live",
      data: {
        groups: [],
        models: [
          { id: "claude-sonnet-4-6", name: "claude-sonnet-4-6", costUsd: 1.42, requests: 26, tokens: 120000, sharePct: 100, unused: false, subtitle: "" },
          { id: "nvidia/nemotron-3.5-super-vl-120b-a12b", name: "nvidia/nemotron-3.5-super-vl-120b-a12b", costUsd: 0, requests: 84, tokens: 340000, sharePct: 0, unused: false, subtitle: "" },
        ],
        totalGroupCostUsd: 1.42,
        totalModelCostUsd: 1.42,
      },
      fetched_at: new Date().toISOString(),
      source: "mcp",
      route: "mcp:user_list_usage",
    },
  });

  // Mesmo se nm_usage.json local tiver números antigos/divergentes (159), prevalece o snapshot 30d da Visão geral (26)
  const fakeCtx = {
    host: {
      async readFile() {
        return JSON.stringify({
          by_model: {
            "claude-sonnet-4-6": { calls: 159, avg_cost_usd: 0.05 },
          },
        });
      },
    },
  };

  const loaded = await loadGatewayUsageByModel(fakeCtx);
  assert.equal(loaded.byModel["claude-sonnet-4-6"]?.calls, 26, "Chamadas devem bater com a Visão geral (26 em 30d)");
  assert.equal(loaded.byModel["nvidia/nemotron-3.5-super-vl-120b-a12b"]?.calls, 84);
  assert.equal(loaded.sampleSize, 110);
});
