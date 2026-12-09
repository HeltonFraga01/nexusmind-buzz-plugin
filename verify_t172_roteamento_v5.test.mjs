import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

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

const GROUPS_FIXTURE = {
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
  nexusmind_grok: {
    id: "nexusmind_grok",
    platformKey: "grok",
    groupName: "Grok",
    displayName: "NexusMind Grok",
    defaultKey: "sk-test",
    defaultModel: "grok-4.5",
    defaultCtx: 131072,
    defaultOut: 8192,
  },
};

const MODELS_FIXTURE = [
  { id: "nvidia/nvidia/nemotron-3.5-super-vl-120b-a12b", groups: ["nexusmind_openai"] },
  { id: "nvidia/mistralai/mistral-large-4-1t-a52b", groups: ["nexusmind_openai"] },
  { id: "claude-sonnet-4-6", groups: ["nexusmind_anthropic"] },
  { id: "gemini-2.5-flash", groups: ["nexusmind_antigravity"] },
  { id: "grok-4.5", groups: ["nexusmind_grok"] },
];

const THREE_MIN_AGO_ISO = new Date(Date.now() - 3 * 60 * 1000).toISOString();

const CONTROL_PLANE_FIXTURE = {
  evalVersion: "sota-v2",
  updatedAt: THREE_MIN_AGO_ISO,
  summary: {
    approvedCount: 3,
    totalEvaluated: 4,
    autoEligibleCount: 2,
    vipCount: 1,
    blockedCount: 1,
    prodSuccessRate24hPct: 98.4,
    prodTurns24h: 1420,
    prodErrors24h: 22,
  },
  bestByTier: {
    geral: "nvidia/nvidia/nemotron-3.5-super-vl-120b-a12b",
  },
  providerHealth: [
    { provider: "nexusmind_openai", approved: 1, total: 1, online: 1, healthPct: 100, avgLatencyMs: 640 },
    { provider: "nexusmind_anthropic", approved: 1, total: 1, online: 1, healthPct: 100, avgLatencyMs: 820 },
    { provider: "nexusmind_antigravity", approved: 1, total: 1, online: 1, healthPct: 100, avgLatencyMs: 410 },
    { provider: "nexusmind_grok", approved: 0, total: 1, online: 0, healthPct: 0, avgLatencyMs: 1850 },
  ],
  models: [
    {
      model: "nvidia/nvidia/nemotron-3.5-super-vl-120b-a12b",
      provider: "nexusmind_openai",
      platform: "openai",
      online: true,
      evalApproved: true,
      evalScore: 93,
      latencyMs: 640,
      toolCallOk: true,
      policyState: "auto",
      qualifiedTiers: ["code", "frontier"],
    },
    {
      model: "claude-sonnet-4-6",
      provider: "nexusmind_anthropic",
      platform: "anthropic",
      online: true,
      evalApproved: true,
      evalScore: 96,
      latencyMs: 820,
      toolCallOk: true,
      policyState: "vip",
      qualifiedTiers: ["frontier", "reasoning"],
    },
    {
      model: "gemini-2.5-flash",
      provider: "nexusmind_antigravity",
      platform: "gemini",
      online: true,
      evalApproved: true,
      evalScore: 88,
      latencyMs: 410,
      toolCallOk: true,
      policyState: "auto",
      qualifiedTiers: ["fast", "code"],
    },
    {
      model: "grok-4.5",
      provider: "nexusmind_grok",
      platform: "grok",
      online: false,
      evalApproved: false,
      evalScore: 62,
      latencyMs: 1850,
      toolCallOk: false,
      policyState: "blocked",
      qualifiedTiers: [],
    },
  ],
};

test("T172: sanitizeDisplayModelName limpa prefixos duplicados e preserva IDs simples", async () => {
  const { sanitizeDisplayModelName } = await import("./plugin.js");
  assert.equal(
    sanitizeDisplayModelName("nvidia/nvidia/nemotron-3.5-super-vl-120b-a12b"),
    "nvidia/nemotron-3.5-super-vl-120b-a12b"
  );
  assert.equal(
    sanitizeDisplayModelName("nvidia/NVIDIA/nemotron-3.5-bolt-e4b"),
    "nvidia/nemotron-3.5-bolt-e4b"
  );
  assert.equal(
    sanitizeDisplayModelName("nvidia/mistralai/mistral-large-4-1t-a52b"),
    "nvidia/mistralai/mistral-large-4-1t-a52b"
  );
  assert.equal(sanitizeDisplayModelName("claude-sonnet-4-6"), "claude-sonnet-4-6");
});

test("T172: subnav de Roteamento em 1 linha com rótulos exatos Ranking, Roteador local e Autopiloto e VIP", async () => {
  const { createRoutingTabComponent, ROUTING_SUBSECTIONS } = await import("./plugin.js");
  assert.deepEqual(
    ROUTING_SUBSECTIONS.map((s) => s.label),
    ["Ranking", "Roteador local", "Autopiloto e VIP"]
  );

  const { React, renderTree } = createMockReact();
  let capturedTabsProps = null;
  const hostUI = {
    Tabs(props) {
      capturedTabsProps = props;
      return React.createElement("div", { "data-host-tabs": "true" }, props.children);
    },
  };
  const RoutingTab = createRoutingTabComponent({ react: React });
  const { root } = renderTree(RoutingTab, {
    hostUI,
    rankingElement: React.createElement("div", null, "RankingBody"),
    routerElement: React.createElement("div", null, "RouterBody"),
    autopilotElement: React.createElement("div", null, "AutopilotBody"),
  });

  assert.ok(capturedTabsProps, "RoutingTab deve usar hostUI.Tabs");
  assert.equal(capturedTabsProps.variant, "segmented");
  assert.deepEqual(
    capturedTabsProps.items.map((i) => i.label),
    ["Ranking", "Roteador local", "Autopiloto e VIP"]
  );
  const subnav = findAll(root, (n) => n.props?.className === "nm-routing-subnav")[0];
  assert.ok(subnav, "subnav deve existir");
  assert.equal(subnav.props.style?.flexWrap, "nowrap");
});

test("T172: tabela 2 camadas sem rolagem lateral, logos, gráficos modernos com corte 80, FilterBar local, paginação 25/50 e cache-first", async () => {
  installMockStorage({
    nexusmind_routing_control_plane_cache_v1: JSON.stringify({
      cachedAt: THREE_MIN_AGO_ISO,
      data: CONTROL_PLANE_FIXTURE,
    }),
    nexusmind_routing_usage_cache_v1: JSON.stringify({
      cachedAt: THREE_MIN_AGO_ISO,
      byModel: {
        "claude-sonnet-4-6": { calls: 42, costUsd: 1.85, avgLatencyMs: 820 },
        "nvidia/nvidia/nemotron-3.5-super-vl-120b-a12b": { calls: 120, costUsd: 0, avgLatencyMs: 640 },
      },
      sampleSize: 162,
    }),
  });

  const { createModelRankingTabComponent, ROUTING_RANKING_CSS } = await import("./plugin.js");

  // Regras CSS obrigatórias: table-layout: fixed, <720px vira cartões, grid minmax
  assert.match(ROUTING_RANKING_CSS, /table-layout:\s*fixed/);
  assert.match(ROUTING_RANKING_CSS, /@media\s*\(max-width:\s*719px\)/);
  assert.match(ROUTING_RANKING_CSS, /minmax\(/);

  const { React, renderTree } = createMockReact();
  let readFileResolved = false;
  const ctx = {
    react: React,
    host: {
      async readFile() {
        await new Promise((r) => setTimeout(r, 250));
        readFileResolved = true;
        return JSON.stringify(CONTROL_PLANE_FIXTURE);
      },
    },
    agents: { snapshot: () => ({ agents: [], running: [] }) },
  };

  const ModelRankingTab = createModelRankingTabComponent(ctx, GROUPS_FIXTURE);

  const t0 = performance.now();
  const { root } = renderTree(ModelRankingTab, {
    models: MODELS_FIXTURE,
    disabledModels: [],
    modelTests: {},
    onTestSingleModel: () => {},
    onNotify: () => {},
  });
  const firstRenderMs = performance.now() - t0;

  // 1. Performance: cache-first renderiza topo e gráficos no primeiro frame sem aguardar 250ms de I/O
  assert.equal(readFileResolved, false, "Primeiro gráfico deve renderizar antes de qualquer I/O assíncrono");
  assert.ok(firstRenderMs < 200, `Primeiro render cache-first deve ser mais rápido que I/O (250ms), levou ${firstRenderMs.toFixed(2)}ms`);

  const allText = collectText(root);

  // 2. Idade do snapshot em cache visível ("há 3 min")
  const ageNodes = findAll(root, (n) => n.props?.["data-snapshot-age"] === "true");
  assert.ok(ageNodes.length > 0, "Deve exibir idade do último snapshot em cache");
  assert.match(collectText(ageNodes[0]), /há \d+\s*(min|m|s)|agora/i);

  // 3. Gráficos modernos presentes com corte 80 e nomes limpos
  const bestChart = findAll(root, (n) => n.props?.["data-routing-chart"] === "top-models")[0];
  const healthChart = findAll(root, (n) => n.props?.["data-routing-chart"] === "provider-health")[0];
  assert.ok(bestChart, "Gráfico 'Melhores modelos' deve renderizar imediatamente a partir do cache");
  assert.ok(healthChart, "Gráfico 'Saúde por provedor' deve renderizar imediatamente a partir do cache");

  const thresholdMarker = findAll(bestChart, (n) => n.props?.["data-threshold-marker"] === "80")[0];
  assert.ok(thresholdMarker, "Gráfico 'Melhores modelos' deve marcar o corte de aprovação 80");
  assert.ok(collectText(bestChart).includes("nvidia/nemotron-3.5-super-vl-120b-a12b"), "Nome limpo no gráfico");
  assert.ok(!collectText(bestChart).includes("nvidia/nvidia/"), "Prefixo duplicado não deve aparecer no gráfico");

  const providerLeds = findAll(healthChart, (n) => Boolean(n.props?.["data-provider-led"]));
  assert.equal(providerLeds.length, 4, "Gráfico 'Saúde por provedor' deve renderizar LED online por provedor");

  // 4. FilterBar local com chips de provedor + Só elegíveis + busca
  const filterBar = findAll(root, (n) => n.props?.["data-routing-filter-bar"] === "true")[0];
  assert.ok(filterBar, "FilterBar local deve estar presente");
  assert.ok(allText.includes("Só elegíveis"), "Toggle 'Só elegíveis' deve existir");
  const providerChips = findAll(filterBar, (n) => Boolean(n.props?.["data-provider-chip"]));
  assert.ok(providerChips.length >= 2, "Chips de provedor devem existir na FilterBar");

  // 5. Tabela 2 camadas + BrandIcon + IconAction + aria-sort + paginação 25/50
  const table = findAll(root, (n) => n.type === "table" && n.props?.className === "rt-table")[0];
  assert.ok(table, "Tabela fixa .rt-table deve existir");

  const sortHeaders = findAll(table, (n) => n.type === "th" && n.props?.["aria-sort"]);
  assert.ok(sortHeaders.length >= 5, "Cabeçalhos clicáveis devem expor aria-sort");

  const brandIcons = findAll(root, (n) => Boolean(n.props?.["data-brand"]));
  assert.ok(brandIcons.length >= 4, "Logos de marca (BrandIcon) devem aparecer nos gráficos e linhas");

  const iconActions = findAll(root, (n) => Boolean(n.props?.["data-icon-action"]));
  assert.ok(iconActions.length >= 4, "Ações da tabela devem usar IconAction com tooltip");

  // Verifica nome limpo visível e ID completo no title
  const modelNameCell = findAll(
    table,
    (n) => n.props?.className === "rt-model-name" && n.props?.title === "nvidia/nvidia/nemotron-3.5-super-vl-120b-a12b"
  )[0];
  assert.ok(modelNameCell, "ID completo deve ficar no title da célula");
  assert.equal(collectText(modelNameCell).trim(), "nvidia/nemotron-3.5-super-vl-120b-a12b");

  // Paginação 25 / 50
  const pageBtns = findAll(root, (n) => Boolean(n.props?.["data-page-size"]));
  assert.deepEqual(
    pageBtns.map((b) => String(b.props["data-page-size"])),
    ["25", "50"]
  );
});

test("T172: higiene estática — zero hex fora de semântico, zero ponto médio e TODO explícito para FilterBar T171", () => {
  const filesToCheck = [
    "src/views/RoutingTab.tsx",
    "src/components/ModelRankingTab.tsx",
    "src/components/LocalRouterTab.tsx",
    "src/components/AutopilotFailoverTab.tsx",
  ];
  const hexRe = /#[0-9a-fA-F]{3,8}\b/g;
  for (const rel of filesToCheck) {
    const content = fs.readFileSync(path.join(__dirname, rel), "utf8");
    const hexes = content.match(hexRe) || [];
    assert.equal(hexes.length, 0, `${rel} não deve conter hex literal, encontrados: ${hexes.join(", ")}`);
    assert.equal(content.includes("·"), false, `${rel} não deve usar separador ponto médio (·)`);
  }

  const rankingSrc = fs.readFileSync(path.join(__dirname, "src/components/ModelRankingTab.tsx"), "utf8");
  assert.match(rankingSrc, /TODO\(T171\).*FilterBar/i, "ModelRankingTab deve documentar TODO para trocar para FilterBar da T171");
});

test("T172b: tipografia e altura uniformes (corpo 13px, controles 12px, altura 28-32px) sem reset de especificidade alta", async () => {
  const { NEXUSMIND_THEME_CSS, ROUTING_RANKING_CSS } = await import("./plugin.js");

  assert.match(
    NEXUSMIND_THEME_CSS,
    /:where\(\[data-nexusmind-root="true"\]\)\s*:where\(button,\s*input,\s*select,\s*textarea\)/,
    "Reset global de controles deve usar :where(...) para especificidade 0"
  );
  assert.match(NEXUSMIND_THEME_CSS, /\[data-nexusmind-root="true"\][\s\S]*?font-size:\s*13px;/);
  assert.match(NEXUSMIND_THEME_CSS, /\.nm-seg-btn\s*\{[\s\S]*?height:\s*28px;[\s\S]*?font-size:\s*12px;/);
  assert.match(NEXUSMIND_THEME_CSS, /\.nm-btn\s*\{[\s\S]*?height:\s*30px;[\s\S]*?font-size:\s*12px;/);
  assert.match(NEXUSMIND_THEME_CSS, /\.nm-input,\s*\.nm-select\s*\{[\s\S]*?height:\s*30px;[\s\S]*?font-size:\s*12px;/);

  assert.match(ROUTING_RANKING_CSS, /\[data-routing-ranking="true"\][\s\S]*?font-size:\s*13px;/);
  assert.match(ROUTING_RANKING_CSS, /\.rt-chip\s*\{[\s\S]*?height:\s*30px;[\s\S]*?font-size:\s*12px;/);
  assert.match(ROUTING_RANKING_CSS, /\.rt-toggle-pill\s*\{[\s\S]*?height:\s*30px;[\s\S]*?font-size:\s*12px;/);
});

test("T172b: cabeçalho 'Latência p50' tem largura suficiente (>= 90px) para não truncar", async () => {
  const { ROUTING_RANKING_CSS } = await import("./plugin.js");
  const match = ROUTING_RANKING_CSS.match(/\.rt-table\s+col\.rt-col-lat\s*\{\s*width:\s*(\d+)px;/);
  assert.ok(match, "Deve definir largura explícita para col.rt-col-lat");
  const widthPx = Number(match[1]);
  assert.ok(widthPx >= 90, `col.rt-col-lat deve ter >= 90px para caber 'Latência p50' sem corte (atual: ${widthPx}px)`);
});

test("T172b: seletor de agente em 'Auto #1' exibe apenas o nome do agente e mostra BrandIcon do modelo atual ao lado", async () => {
  installMockStorage({
    nexusmind_routing_control_plane_cache_v1: JSON.stringify({
      cachedAt: THREE_MIN_AGO_ISO,
      data: CONTROL_PLANE_FIXTURE,
    }),
  });
  const { createModelRankingTabComponent } = await import("./plugin.js");
  const { React, renderTree } = createMockReact();
  const ctx = {
    react: React,
    host: {},
    agents: {
      snapshot: () => ({
        agents: [
          {
            key: "orgfy-iris",
            name: "OrgFy Iris",
            config: { model: "claude-sonnet-4-6", provider: "nexusmind_anthropic" },
          },
          {
            key: "orgfy-teo",
            name: "OrgFy Teo",
            config: { model: "nvidia/nvidia/nemotron-3.5-super-vl-120b-a12b", provider: "nexusmind_openai" },
          },
        ],
        running: [],
      }),
    },
  };

  const ModelRankingTab = createModelRankingTabComponent(ctx, GROUPS_FIXTURE);
  const { root } = renderTree(ModelRankingTab, {
    models: MODELS_FIXTURE,
    disabledModels: [],
    modelTests: {},
    onTestSingleModel: () => {},
    onNotify: () => {},
  });

  const winnerBar = findAll(root, (n) => n.props?.["data-routing-winner"] === "true")[0];
  assert.ok(winnerBar, "Faixa Auto #1 deve existir");

  const agentSelect = findAll(winnerBar, (n) => n.props?.["data-winner-agent-select"] === "true")[0];
  assert.ok(agentSelect, "Select de agente deve existir na faixa Auto #1");

  const options = findAll(agentSelect, (n) => n.type === "option");
  assert.deepEqual(
    options.map((o) => collectText(o).trim()),
    ["OrgFy Iris", "OrgFy Teo"],
    "Opções do select devem mostrar apenas o nome do agente, sem parênteses ou ID truncado do modelo"
  );

  const brandWrap = findAll(winnerBar, (n) => n.props?.["data-selected-agent-model-icon"] === "true")[0];
  assert.ok(brandWrap, "Ícone de marca do modelo atual do agente selecionado deve aparecer ao lado do select");
  assert.match(String(brandWrap.props?.title || ""), /claude-sonnet-4-6/);
  const brandSvg = findAll(brandWrap, (n) => Boolean(n.props?.["data-brand"]))[0];
  assert.ok(brandSvg, "Deve renderizar BrandIcon para o modelo atual do agente");
  assert.equal(brandSvg.props["data-brand"], "claude");
});
