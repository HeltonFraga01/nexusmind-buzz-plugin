import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { performance } from "node:perf_hooks";

import {
  createModelsTabComponent,
  prepareModelsList,
  MODELS_FILTERS_STORAGE_KEY,
  FILTER_SEARCH_DEBOUNCE_MS,
  FILTER_BAR_CSS,
  MODELS_TAB_CSS,
  clearModelsMetricsCache,
  getModelsMetricsCacheEntry,
  getCachedOfficialBrandSvg,
  sanitizeModelsFilterState,
  computePagination,
  getModelGroups,
} from "./plugin.js";

function createStatefulFakeReact({ enableMemo = false } = {}) {
  const states = [];
  const memos = [];
  const refs = [];
  const effects = [];
  const effectCleanups = [];
  let stateIdx = 0;
  let memoIdx = 0;
  let refIdx = 0;
  let effectIdx = 0;
  let rerenderCb = null;

  const depsChanged = (prev, next) => {
    if (!prev || !next) return true;
    if (prev.length !== next.length) return true;
    for (let i = 0; i < prev.length; i++) {
      if (!Object.is(prev[i], next[i])) return true;
    }
    return false;
  };

  const React = {
    Fragment: Symbol.for("react.fragment"),
    createElement(type, props, ...children) {
      return {
        type,
        props: props || {},
        children: children.flat(Infinity).filter((c) => c !== null && c !== undefined && c !== false),
      };
    },
    useState(initial) {
      const idx = stateIdx++;
      if (!(idx in states)) {
        states[idx] = typeof initial === "function" ? initial() : initial;
      }
      const setState = (next) => {
        const prev = states[idx];
        states[idx] = typeof next === "function" ? next(prev) : next;
        if (rerenderCb) rerenderCb();
      };
      return [states[idx], setState];
    },
    useMemo(factory, deps) {
      const idx = memoIdx++;
      const prev = memos[idx];
      if (!prev || depsChanged(prev.deps, deps)) {
        const value = factory();
        memos[idx] = { value, deps };
        return value;
      }
      return prev.value;
    },
    useRef(initial) {
      const idx = refIdx++;
      if (!(idx in refs)) {
        refs[idx] = { current: initial };
      }
      return refs[idx];
    },
    useEffect(fn, deps) {
      const idx = effectIdx++;
      const prev = effects[idx];
      if (!prev || depsChanged(prev.deps, deps)) {
        effects[idx] = { fn, deps, pending: true };
      }
    },
  };

  if (enableMemo) {
    React.memo = (Component, areEqual) => {
      const cache = new Map();
      function Memoized(props) {
        const key = props.key ?? props.row?.id ?? "__default__";
        const prev = cache.get(key);
        if (prev && typeof areEqual === "function" && areEqual(prev.props, props)) {
          return prev.result;
        }
        const result = Component(props);
        cache.set(key, { props, result });
        return result;
      }
      Memoized.__isMemo = true;
      Memoized.__cache = cache;
      return Memoized;
    };
  }

  function flushEffects() {
    for (let i = 0; i < effects.length; i++) {
      const eff = effects[i];
      if (eff && eff.pending) {
        eff.pending = false;
        if (typeof effectCleanups[i] === "function") {
          try {
            effectCleanups[i]();
          } catch {}
        }
        const cleanup = eff.fn();
        effectCleanups[i] = typeof cleanup === "function" ? cleanup : null;
      }
    }
  }

  function renderComponent(Comp, props) {
    stateIdx = 0;
    memoIdx = 0;
    refIdx = 0;
    effectIdx = 0;
    const tree = Comp(props);
    flushEffects();
    return tree;
  }

  function expandMemoNodes(node) {
    if (!node || typeof node !== "object") return node;
    if (typeof node.type === "function") {
      return expandMemoNodes(node.type(node.props));
    }
    if (Array.isArray(node.children)) {
      return {
        ...node,
        children: node.children.map(expandMemoNodes),
      };
    }
    return node;
  }

  function cleanupAll() {
    for (let i = 0; i < effectCleanups.length; i++) {
      if (typeof effectCleanups[i] === "function") {
        try {
          effectCleanups[i]();
        } catch {}
        effectCleanups[i] = null;
      }
    }
  }

  return {
    React,
    renderComponent,
    expandMemoNodes,
    cleanupAll,
    setRerender(cb) {
      rerenderCb = cb;
    },
  };
}

function findAll(node, predicate, out = []) {
  if (!node || typeof node !== "object") return out;
  if (predicate(node)) out.push(node);
  if (Array.isArray(node.children)) {
    for (const c of node.children) findAll(c, predicate, out);
  }
  return out;
}

function collectText(node) {
  if (node == null || node === false) return "";
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(collectText).join(" ");
  if (typeof node === "object" && Array.isArray(node.children)) {
    return node.children.map(collectText).join(" ");
  }
  return "";
}

function createMemoryStorage() {
  const map = new Map();
  return {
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
}

const SAMPLE_GROUPS = [
  {
    id: "nexusmind_anthropic",
    groupName: "Saldo Claude",
    platformKey: "anthropic",
    platformLabel: "Claude",
    enabled: true,
    hasActiveKey: true,
    defaultKey: "k-ant",
    defaultModel: "claude-sonnet-4-6",
  },
  {
    id: "nexusmind_openai",
    groupName: "Saldo OpenAI",
    platformKey: "openai",
    platformLabel: "OpenAI",
    enabled: true,
    hasActiveKey: true,
    defaultKey: "k-oai",
    defaultModel: "gpt-5",
  },
  {
    id: "nexusmind_gemini",
    groupName: "Gemini-Saldo",
    platformKey: "gemini",
    platformLabel: "Gemini",
    enabled: true,
    hasActiveKey: true,
    defaultKey: "k-gem",
    defaultModel: "gemini-2.5-flash",
  },
  {
    id: "nexusmind_grok",
    groupName: "Grok",
    platformKey: "grok",
    platformLabel: "Grok",
    enabled: true,
    hasActiveKey: true,
    defaultKey: "k-grok",
    defaultModel: "grok-4",
  },
];

const SAMPLE_GROUPS_MAP = Object.fromEntries(SAMPLE_GROUPS.map((g) => [g.id, g]));

function createSyntheticCatalog(count = 300) {
  const specs = [
    { prefix: "claude-sonnet-4", group: "nexusmind_anthropic", costPerMillion: 3.0 },
    { prefix: "claude-opus-4", group: "nexusmind_anthropic", costPerMillion: 15.0 },
    { prefix: "gpt-5-mini", group: "nexusmind_openai", costPerMillion: 0.4 },
    { prefix: "gpt-5-pro", group: "nexusmind_openai", costPerMillion: 8.5 },
    { prefix: "gemini-2.5-flash", group: "nexusmind_gemini", costPerMillion: 0.25 },
    { prefix: "gemini-2.5-pro", group: "nexusmind_gemini", costPerMillion: 2.5 },
    { prefix: "grok-4-fast", group: "nexusmind_grok", costPerMillion: 0.6 },
    { prefix: "deepseek-r1:free", group: "nexusmind_openai", costPerMillion: 0 },
  ];

  const models = [];
  const disabledModels = [];
  const spendByModel = {};
  const monitorByModel = {};
  const qualityBench = {};
  const vipModels = [];

  for (let i = 0; i < count; i++) {
    const s = specs[i % specs.length];
    const id = `${s.prefix}-${String(i + 1).padStart(3, "0")}${s.costPerMillion === 0 ? ":free" : ""}`;
    models.push({
      id,
      primaryGroup: s.group,
      groups: [s.group],
      costPerMillion: s.costPerMillion,
    });

    if (i % 10 === 9) {
      disabledModels.push(id);
    }
    if (i % 7 === 0) {
      vipModels.push(id);
    }
    spendByModel[id] = Number(((count - i) * 0.42).toFixed(2));
    monitorByModel[id] = {
      p50Ms: 180 + ((i * 37) % 1800),
      health: i % 15 === 0 ? "degraded" : "healthy",
      errorRate: i % 15 === 0 ? 0.08 : 0.005,
    };
    if (i % 3 === 0) {
      qualityBench[id] = {
        model: id,
        group: s.group,
        testedAt: "2026-12-09T10:00:00Z",
        online: true,
        toolCallOk: true,
        streamOk: true,
        latencyMs: 320,
        qualityScore: 80 + (i % 20),
        errorKind: "ok",
      };
    } else if (i % 3 === 1) {
      qualityBench[id] = {
        model: id,
        group: s.group,
        testedAt: "2026-12-09T10:00:00Z",
        online: true,
        toolCallOk: false,
        streamOk: true,
        latencyMs: 900,
        qualityScore: 42,
        errorKind: "malformed_tool",
        errorMsg: "Falhou em tool-calling",
      };
    }
  }

  const vipPolicy = {
    vipModels,
    blockedModels: [],
    vipAgents: ["OrgFy Iris"],
    vipGroups: [],
  };

  return {
    models,
    disabledModels,
    spendByModel,
    monitorByModel,
    qualityBench,
    vipPolicy,
  };
}

function makeBaseProps(overrides = {}) {
  return {
    models: [],
    disabledModels: [],
    activeGroups: SAMPLE_GROUPS,
    activeGroupsMap: SAMPLE_GROUPS_MAP,
    getModelGroups,
    modelTests: {},
    modelQualifications: {},
    qualityBench: {},
    quarantines: {},
    vipPolicy: { vipModels: [], blockedModels: [], vipAgents: [], vipGroups: [] },
    onToggleModel: () => {},
    onTestSingleModel: () => {},
    onQualifySingleModel: () => {},
    onSetModelAccessMode: () => {},
    onEnableFilteredBulk: () => {},
    onDisableFilteredBulk: () => {},
    onDisableFreeBulk: () => {},
    onBatchTestVisible: () => {},
    onBatchQualifyVisible: () => {},
    onQuickProtectVips: () => {},
    onBatchDisableUnavailable: () => {},
    ...overrides,
  };
}

test("T171: combinação de facetas com AND, contagens cross-faceted e ordenações", () => {
  const synth = createSyntheticCatalog(80);
  const baseInput = {
    models: synth.models,
    disabledModels: synth.disabledModels,
    activeGroups: SAMPLE_GROUPS,
    activeGroupsMap: SAMPLE_GROUPS_MAP,
    getModelGroups,
    selectedGroup: "all",
    searchQuery: "",
    showDisabled: false,
    spendByModel: synth.spendByModel,
    monitorByModel: synth.monitorByModel,
    qualityBench: synth.qualityBench,
    vipPolicy: synth.vipPolicy,
  };

  // Padrão: apenas ativos (80 - 8 desativados = 72)
  const resDefault = prepareModelsList(baseInput);
  assert.equal(resDefault.totalCatalogCount, 80);
  assert.equal(resDefault.visibleRows.length, 72);
  assert.equal(resDefault.facetCounts.state.active, 72);
  assert.equal(resDefault.facetCounts.state.disabled, 8);
  assert.equal(resDefault.facetCounts.state.all, 80);

  // Soma das contagens de provedor para ativos deve bater com 72
  const sumProviders = Object.values(resDefault.facetCounts.providers).reduce((a, b) => a + b, 0);
  assert.equal(sumProviders, 72);

  // Combinação AND: Provedor Claude + Qualidade approved + Custo up_to_5
  const resCombined = prepareModelsList({
    ...baseInput,
    selectedProviders: ["claude"],
    qualityFilter: "approved",
    costFilter: "up_to_5",
  });
  assert.ok(resCombined.visibleRows.length > 0);
  for (const row of resCombined.visibleRows) {
    assert.equal(row.brand, "claude");
    assert.equal(row.qualityBucket, "approved");
    assert.equal(row.costBucket, "up_to_5");
    assert.equal(row.isDisabled, false);
  }

  // Designação VIP + Estado Todos
  const resVip = prepareModelsList({
    ...baseInput,
    stateFilter: "all",
    designationFilter: "vip",
  });
  assert.ok(resVip.visibleRows.length > 0);
  for (const row of resVip.visibleRows) {
    assert.equal(row.accessMode, "vip");
  }

  // Ordenações: nome, custo, latência, nota
  const byName = prepareModelsList({ ...baseInput, sortBy: "name" }).visibleRows;
  for (let i = 1; i < byName.length; i++) {
    assert.ok(byName[i - 1].id.localeCompare(byName[i].id) <= 0);
  }

  const byCost = prepareModelsList({ ...baseInput, sortBy: "cost" }).visibleRows;
  for (let i = 1; i < byCost.length; i++) {
    assert.ok((byCost[i - 1].costPerMillionUsd ?? Infinity) <= (byCost[i].costPerMillionUsd ?? Infinity));
  }

  const byLatency = prepareModelsList({ ...baseInput, sortBy: "latency" }).visibleRows;
  for (let i = 1; i < byLatency.length; i++) {
    assert.ok((byLatency[i - 1].latencyP50Ms ?? Infinity) <= (byLatency[i].latencyP50Ms ?? Infinity));
  }

  const byScore = prepareModelsList({ ...baseInput, sortBy: "score" }).visibleRows;
  for (let i = 1; i < byScore.length; i++) {
    const prevScore = byScore[i - 1].qualityScore ?? -Infinity;
    const currScore = byScore[i].qualityScore ?? -Infinity;
    assert.ok(prevScore >= currScore);
  }
});

test("T171: persistência em localStorage com chave versionada e sanitização segura", () => {
  const prevStorage = globalThis.localStorage;
  const mem = createMemoryStorage();
  Object.defineProperty(globalThis, "localStorage", { value: mem, configurable: true });

  try {
    const synth = createSyntheticCatalog(40);
    const fake1 = createStatefulFakeReact();
    const ModelsTab1 = createModelsTabComponent({ react: fake1.React });
    const baseProps = makeBaseProps({
      models: synth.models,
      disabledModels: synth.disabledModels,
      initialSpendByModel: synth.spendByModel,
      initialMonitorByModel: synth.monitorByModel,
      qualityBench: synth.qualityBench,
      vipPolicy: synth.vipPolicy,
      initialFiltersOpen: true,
    });

    let tree = fake1.renderComponent(ModelsTab1, baseProps);
    // Clica no chip do provedor Claude
    const claudeChip = findAll(tree, (n) => n.props?.["data-provider-chip"] === "claude")[0];
    assert.ok(claudeChip, "Chip do provedor Claude deve existir");
    claudeChip.props.onClick();
    tree = fake1.renderComponent(ModelsTab1, baseProps);

    // Muda tamanho da página para 50
    const pageSizeSelect = findAll(tree, (n) => n.props?.["data-pagination-size"] === "true")[0];
    assert.ok(pageSizeSelect);
    pageSizeSelect.props.onChange({ target: { value: "50" } });
    tree = fake1.renderComponent(ModelsTab1, baseProps);

    const persistedRaw = mem.getItem(MODELS_FILTERS_STORAGE_KEY);
    assert.ok(persistedRaw, "Filtros devem estar salvos na chave versionada");
    const persisted = JSON.parse(persistedRaw);
    assert.deepEqual(persisted.providers, ["claude"]);
    assert.equal(persisted.pageSize, 50);
    fake1.cleanupAll();

    // Remonta a aba do zero e confirma que os filtros voltaram persistidos
    const fake2 = createStatefulFakeReact();
    const ModelsTab2 = createModelsTabComponent({ react: fake2.React });
    const tree2 = fake2.renderComponent(ModelsTab2, baseProps);
    const claudeChip2 = findAll(tree2, (n) => n.props?.["data-provider-chip"] === "claude")[0];
    assert.equal(claudeChip2.props["aria-pressed"], "true");
    const pageSizeSelect2 = findAll(tree2, (n) => n.props?.["data-pagination-size"] === "true")[0];
    assert.equal(pageSizeSelect2.props.value, "50");
    fake2.cleanupAll();

    // Sanitização contra dados corrompidos
    const sanitized = sanitizeModelsFilterState({
      providers: ["claude", "inexistente_xyz"],
      state: "invalido",
      pageSize: 999,
      sort: "bogus",
    });
    assert.deepEqual(sanitized.providers, ["claude"]);
    assert.equal(sanitized.state, "active");
    assert.equal(sanitized.pageSize, 25);
    assert.equal(sanitized.sort, "most_used_30d");
  } finally {
    Object.defineProperty(globalThis, "localStorage", { value: prevStorage, configurable: true });
  }
});

test("T171: paginação client-side (300 modelos -> só 25 linhas no DOM, troca de página e 50/100)", () => {
  const synth = createSyntheticCatalog(300);
  const fake = createStatefulFakeReact();
  const ModelsTab = createModelsTabComponent({ react: fake.React });
  const props = makeBaseProps({
    models: synth.models,
    disabledModels: synth.disabledModels,
    initialSpendByModel: synth.spendByModel,
    initialMonitorByModel: synth.monitorByModel,
    qualityBench: synth.qualityBench,
    vipPolicy: synth.vipPolicy,
    persistFilters: false,
  });

  // 300 modelos, 30 desativados -> 270 ativos na página 1
  let tree = fake.renderComponent(ModelsTab, props);
  let rows = findAll(tree, (n) => Boolean(n.props?.["data-model-row"]));
  assert.equal(rows.length, 25, "Apenas 25 linhas devem existir no DOM por padrão");

  let pagSummary = findAll(tree, (n) => n.props?.["data-pagination-summary"] === "true")[0];
  assert.equal(collectText(pagSummary).trim(), "Mostrando 1–25 de 270");

  let filterSummary = findAll(tree, (n) => n.props?.["data-filter-summary"] === "true")[0];
  assert.equal(collectText(filterSummary).trim(), "270 de 300 modelos");

  // Botão "Limpar filtros" não aparece sem filtro ativo
  assert.equal(findAll(tree, (n) => n.props?.["data-filter-clear"] === "true").length, 0);

  // Avança para página 2
  const firstRowPage1 = rows[0].props["data-model-row"];
  const nextBtn = findAll(tree, (n) => n.props?.["data-pagination-next"] === "true")[0];
  nextBtn.props.onClick();
  tree = fake.renderComponent(ModelsTab, props);
  rows = findAll(tree, (n) => Boolean(n.props?.["data-model-row"]));
  assert.equal(rows.length, 25);
  assert.notEqual(rows[0].props["data-model-row"], firstRowPage1);
  pagSummary = findAll(tree, (n) => n.props?.["data-pagination-summary"] === "true")[0];
  assert.equal(collectText(pagSummary).trim(), "Mostrando 26–50 de 270");

  // Muda para 50 por página
  const sizeSel = findAll(tree, (n) => n.props?.["data-pagination-size"] === "true")[0];
  sizeSel.props.onChange({ target: { value: "50" } });
  tree = fake.renderComponent(ModelsTab, props);
  rows = findAll(tree, (n) => Boolean(n.props?.["data-model-row"]));
  assert.equal(rows.length, 50);

  // Muda para 100 por página
  const sizeSel2 = findAll(tree, (n) => n.props?.["data-pagination-size"] === "true")[0];
  sizeSel2.props.onChange({ target: { value: "100" } });
  tree = fake.renderComponent(ModelsTab, props);
  rows = findAll(tree, (n) => Boolean(n.props?.["data-model-row"]));
  assert.equal(rows.length, 100);

  // computePagination com lista vazia
  const emptyPag = computePagination(0, 3, 25);
  assert.equal(emptyPag.summaryText, "Mostrando 0 de 0");
  assert.equal(emptyPag.page, 1);

  fake.cleanupAll();
});

test("T171: zero chamadas ctx.host.request ao mudar filtros, ordenar, paginar ou reabrir com cache", async () => {
  clearModelsMetricsCache();
  const synth = createSyntheticCatalog(80);
  let requestCalls = 0;

  const mockCtx = {
    host: {
      request: async () => {
        requestCalls += 1;
        return {
          status: 200,
          body: JSON.stringify({ code: 0, data: { models: [], items: [] } }),
        };
      },
    },
  };

  const fake = createStatefulFakeReact();
  const ModelsTab = createModelsTabComponent({ ...mockCtx, react: fake.React });
  const props = makeBaseProps({
    models: synth.models,
    disabledModels: synth.disabledModels,
    token: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.test_t171_token",
    initialFiltersOpen: true,
    persistFilters: false,
  });

  // Carga inicial popula o cache de métricas
  let tree = fake.renderComponent(ModelsTab, props);
  await new Promise((r) => setTimeout(r, 20));
  assert.ok(getModelsMetricsCacheEntry(props.token), "Cache de métricas deve ter sido populado");

  // Zera contador: a partir daqui, ZERO chamadas de rede ao filtrar ou paginar
  requestCalls = 0;

  const claudeChip = findAll(tree, (n) => n.props?.["data-provider-chip"] === "claude")[0];
  claudeChip.props.onClick();
  tree = fake.renderComponent(ModelsTab, props);

  const stateSelect = findAll(tree, (n) => n.props?.["data-filter-select"] === "state")[0];
  stateSelect.props.onChange({ target: { value: "all" } });
  tree = fake.renderComponent(ModelsTab, props);

  const sortSelect = findAll(tree, (n) => n.props?.["data-filter-sort"] === "true")[0];
  sortSelect.props.onChange({ target: { value: "latency" } });
  tree = fake.renderComponent(ModelsTab, props);

  const nextBtn = findAll(tree, (n) => n.props?.["data-pagination-next"] === "true")[0];
  if (nextBtn && !nextBtn.props.disabled) {
    nextBtn.props.onClick();
    tree = fake.renderComponent(ModelsTab, props);
  }

  await new Promise((r) => setTimeout(r, 20));
  assert.equal(requestCalls, 0, "Filtrar, ordenar e paginar não podem chamar ctx.host.request");
  fake.cleanupAll();

  // Reabrir a aba com o mesmo token reutiliza o cache em memória sem chamar rede
  const fakeReopen = createStatefulFakeReact();
  const ModelsTabReopen = createModelsTabComponent({ ...mockCtx, react: fakeReopen.React });
  fakeReopen.renderComponent(ModelsTabReopen, props);
  await new Promise((r) => setTimeout(r, 20));
  assert.equal(requestCalls, 0, "Reabrir a aba dentro do TTL não pode chamar ctx.host.request");
  fakeReopen.cleanupAll();
  clearModelsMetricsCache();
});

test("T171: debounce de 150 ms na busca de modelos", async () => {
  assert.equal(FILTER_SEARCH_DEBOUNCE_MS, 150);
  const synth = createSyntheticCatalog(40);
  const fake = createStatefulFakeReact();
  const ModelsTab = createModelsTabComponent({ react: fake.React });
  const props = makeBaseProps({
    models: synth.models,
    disabledModels: synth.disabledModels,
    initialSpendByModel: synth.spendByModel,
    initialMonitorByModel: synth.monitorByModel,
    persistFilters: false,
  });

  let tree = fake.renderComponent(ModelsTab, props);
  const searchInput = findAll(tree, (n) => n.props?.["data-filter-search"] === "true")[0];
  assert.ok(searchInput);

  // Digita "grok": imediatamente (antes dos 150 ms) ainda mostra os 36 ativos
  searchInput.props.onChange({ target: { value: "grok" } });
  tree = fake.renderComponent(ModelsTab, props);
  let summary = findAll(tree, (n) => n.props?.["data-filter-summary"] === "true")[0];
  assert.equal(collectText(summary).trim(), "36 de 40 modelos", "Antes de 150 ms o filtro de busca não deve disparar");

  // Após 175 ms, o debounce aplica a busca
  await new Promise((r) => setTimeout(r, 175));
  tree = fake.renderComponent(ModelsTab, props);
  summary = findAll(tree, (n) => n.props?.["data-filter-summary"] === "true")[0];
  const rows = findAll(tree, (n) => Boolean(n.props?.["data-model-row"]));
  assert.ok(rows.length > 0 && rows.length < 36, "Após 150 ms apenas modelos grok devem permanecer");
  for (const r of rows) {
    assert.ok(r.props["data-model-row"].includes("grok"));
  }
  fake.cleanupAll();
});

test("T171: benchmark de render com 300 modelos < 50 ms, cache de SVG por marca e memoização de linhas", () => {
  const synth = createSyntheticCatalog(300);
  const fake = createStatefulFakeReact({ enableMemo: true });
  const ModelsTab = createModelsTabComponent({ react: fake.React });
  const props = makeBaseProps({
    models: synth.models,
    disabledModels: synth.disabledModels,
    initialSpendByModel: synth.spendByModel,
    initialMonitorByModel: synth.monitorByModel,
    qualityBench: synth.qualityBench,
    vipPolicy: synth.vipPolicy,
    persistFilters: false,
  });

  // Warmup 1x para JIT, depois mede 10 renders e pega mediana e pior caso
  fake.expandMemoNodes(fake.renderComponent(ModelsTab, props));

  const samples = [];
  for (let i = 0; i < 10; i++) {
    const t0 = performance.now();
    const rawTree = fake.renderComponent(ModelsTab, props);
    const expanded = fake.expandMemoNodes(rawTree);
    const elapsed = performance.now() - t0;
    samples.push(elapsed);
    const rows = findAll(expanded, (n) => Boolean(n.props?.["data-model-row"]));
    assert.equal(rows.length, 25);
  }
  samples.sort((a, b) => a - b);
  const medianMs = samples[Math.floor(samples.length / 2)];
  const maxMs = samples[samples.length - 1];
  console.log(
    `[T171 BENCHMARK] Render 300 modelos (25 visíveis/página): mediana=${medianMs.toFixed(2)} ms, max=${maxMs.toFixed(2)} ms`
  );
  assert.ok(medianMs < 50, `Render mediano com 300 modelos deve ser < 50 ms (obtido: ${medianMs.toFixed(2)} ms)`);
  assert.ok(maxMs < 50, `Render máximo com 300 modelos deve ser < 50 ms (obtido: ${maxMs.toFixed(2)} ms)`);

  // Cache de SVG oficial por (h, brand, size): mesma referência de objeto
  const svgA = getCachedOfficialBrandSvg(fake.React.createElement, "claude", 18);
  const svgB = getCachedOfficialBrandSvg(fake.React.createElement, "claude", 18);
  assert.strictEqual(svgA, svgB, "Logo oficial de uma mesma marca e tamanho deve ser reutilizado via cache SVG");

  fake.cleanupAll();
});

test("T171: estado vazio útil ('Nenhum modelo com esses filtros' + 'Limpar filtros' + 'Mostrar desativados')", async () => {
  const synth = createSyntheticCatalog(20);
  const fake = createStatefulFakeReact();
  const ModelsTab = createModelsTabComponent({ react: fake.React });
  const props = makeBaseProps({
    models: synth.models,
    disabledModels: synth.disabledModels,
    initialSpendByModel: synth.spendByModel,
    initialMonitorByModel: synth.monitorByModel,
    persistFilters: false,
  });

  let tree = fake.renderComponent(ModelsTab, props);
  const searchInput = findAll(tree, (n) => n.props?.["data-filter-search"] === "true")[0];
  searchInput.props.onChange({ target: { value: "modelo-que-nao-existe-xyz" } });
  tree = fake.renderComponent(ModelsTab, props);
  await new Promise((r) => setTimeout(r, 175));
  tree = fake.renderComponent(ModelsTab, props);

  const emptyBox = findAll(tree, (n) => n.props?.["data-models-empty"] === "true")[0];
  assert.ok(emptyBox, "Estado vazio deve ser renderizado");
  assert.ok(collectText(emptyBox).includes("Nenhum modelo com esses filtros"));

  const clearBtn = findAll(emptyBox, (n) => n.props?.["data-empty-clear-filters"] === "true")[0];
  assert.ok(clearBtn, "Botão 'Limpar filtros' deve aparecer no estado vazio");

  // Clica em Limpar filtros -> lista volta ao normal
  clearBtn.props.onClick();
  tree = fake.renderComponent(ModelsTab, props);
  const restoredRows = findAll(tree, (n) => Boolean(n.props?.["data-model-row"]));
  assert.ok(restoredRows.length > 0, "Clicar em Limpar filtros deve restaurar a lista");
  fake.cleanupAll();
});

test("T171: higiene estática em FilterBar.tsx e ModelsTab.tsx (zero hex, zero uppercase, quebra só < 600 px)", () => {
  for (const rel of ["src/ui/FilterBar.tsx", "src/views/ModelsTab.tsx"]) {
    const src = fs.readFileSync(path.resolve(rel), "utf8");
    const hexes = src.match(/#[0-9a-fA-F]{3,8}\b/g) || [];
    assert.deepEqual(hexes, [], `${rel} não pode conter cores hex literais`);
    assert.ok(!/text-transform:\s*uppercase/i.test(src), `${rel} não pode usar text-transform: uppercase`);
    assert.ok(!/font-family:\s*[^;]*monospace/i.test(src), `${rel} não pode usar monospace fora de IDs`);
  }
  assert.ok(FILTER_BAR_CSS.includes("@media (max-width: 600px)"), "FilterBar deve quebrar apenas abaixo de 600 px");
  assert.ok(FILTER_BAR_CSS.includes("flex-wrap: nowrap"), "FilterBar deve manter uma linha acima de 600 px");
  assert.ok(MODELS_TAB_CSS.includes("tabular-nums"), "ModelsTab deve manter tabular-nums");
});

test("T171b: cabeçalho da tabela usa a mesma grade fixa das linhas e os 6 títulos exatos", () => {
  const rowGridMatch = MODELS_TAB_CSS.match(/\.nm-models-row\s*\{[^}]*grid-template-columns:\s*([^;]+);/);
  assert.ok(rowGridMatch, "CSS de .nm-models-row deve definir grid-template-columns");
  assert.ok(!/\bauto\b/.test(rowGridMatch[1]), `Coluna 6 não pode usar 'auto' (obtido: ${rowGridMatch[1]})`);
  assert.ok(rowGridMatch[1].includes("12.5rem"), "Coluna 6 deve usar largura fixa 12.5rem compartilhada com o cabeçalho");

  const synth = createSyntheticCatalog(10);
  const fake = createStatefulFakeReact();
  const ModelsTab = createModelsTabComponent({ react: fake.React });
  const tree = fake.renderComponent(
    ModelsTab,
    makeBaseProps({
      models: synth.models,
      disabledModels: synth.disabledModels,
      initialSpendByModel: synth.spendByModel,
      initialMonitorByModel: synth.monitorByModel,
      persistFilters: false,
    })
  );

  const headRow = findAll(tree, (n) => n.props?.["data-models-table-head"] === "true")[0];
  assert.ok(headRow, "Cabeçalho da tabela deve estar presente");
  const headTitles = headRow.children.map((c) => collectText(c).trim());
  assert.deepEqual(
    headTitles,
    ["Modelo", "Grupo", "Gasto 30 d", "Latência", "Estado", "Ações"],
    "Cabeçalho deve exibir exatamente os 6 títulos na ordem esperada"
  );
  fake.cleanupAll();
});

test("T171b: Provedor rotulado visível por padrão e Grupo da conta dentro do painel recolhível Filtros", () => {
  const synth = createSyntheticCatalog(40);
  const fake = createStatefulFakeReact();
  const ModelsTab = createModelsTabComponent({ react: fake.React });
  const props = makeBaseProps({
    models: synth.models,
    disabledModels: synth.disabledModels,
    initialSpendByModel: synth.spendByModel,
    initialMonitorByModel: synth.monitorByModel,
    persistFilters: false,
  });

  // Estado inicial: Filtros fechado -> apenas Provedor visível, Grupo da conta oculto no painel recolhível
  let tree = fake.renderComponent(ModelsTab, props);
  const provLabel = findAll(tree, (n) => n.props?.["data-filter-providers-label"] === "true")[0];
  assert.ok(provLabel, "Rótulo explícito 'Provedor' deve estar visível por padrão");
  assert.equal(collectText(provLabel).trim(), "Provedor");

  let facetsPanel = findAll(tree, (n) => Boolean(n.props?.["data-filter-facets-panel"]))[0];
  assert.ok(facetsPanel, "Painel de facetas deve existir");
  assert.equal(facetsPanel.props["data-filter-facets-panel"], "closed", "Painel Filtros deve começar recolhido");
  assert.equal(facetsPanel.props.hidden, true, "Painel Filtros recolhido deve ter atributo hidden=true");
  assert.ok(
    FILTER_BAR_CSS.includes(".nm-filterbar-facets[hidden]") && FILTER_BAR_CSS.includes("display: none"),
    "CSS deve ocultar .nm-filterbar-facets[hidden] com display: none"
  );

  // Grupo da conta está dentro do painel recolhível, com rótulo explícito
  const groupLabel = findAll(facetsPanel, (n) => n.props?.["data-filter-group-label"] === "true")[0];
  assert.ok(groupLabel, "Rótulo explícito 'Grupo da conta' deve estar dentro do painel Filtros");
  assert.equal(collectText(groupLabel).trim(), "Grupo da conta");

  // Abre o painel Filtros
  const toggleBtn = findAll(tree, (n) => n.props?.["data-filter-toggle-panel"] === "true")[0];
  assert.ok(toggleBtn);
  toggleBtn.props.onClick();
  tree = fake.renderComponent(ModelsTab, props);

  facetsPanel = findAll(tree, (n) => Boolean(n.props?.["data-filter-facets-panel"]))[0];
  assert.equal(facetsPanel.props["data-filter-facets-panel"], "open", "Painel Filtros deve abrir ao clicar");
  assert.equal(facetsPanel.props.hidden, false, "Painel Filtros aberto não pode ter hidden");

  // Seleciona um Grupo da conta -> badge contabiliza o filtro ativo
  const openaiGroupBtn = findAll(facetsPanel, (n) => n.props?.["data-group-tab"] === "nexusmind_openai")[0];
  assert.ok(openaiGroupBtn, "Botão do grupo OpenAI deve estar dentro do painel Filtros");
  openaiGroupBtn.props.onClick();
  tree = fake.renderComponent(ModelsTab, props);

  const badge = findAll(tree, (n) => Boolean(n.props?.["data-active-facets"]))[0];
  assert.ok(badge, "Badge de filtros ativos deve aparecer ao selecionar Grupo da conta");
  assert.equal(badge.props["data-active-facets"], "1");

  // Contagens dos chips de Provedor refletem o conjunto filtrado por Grupo da conta (cross-faceted)
  const claudeChip = findAll(tree, (n) => n.props?.["data-provider-chip"] === "claude")[0];
  assert.ok(claudeChip);
  assert.ok(collectText(claudeChip).includes("0"), "Contagem de Claude deve ser 0 quando filtrado para grupo OpenAI");
  fake.cleanupAll();
});

test("T171b: peso do bundle plugin.js <= 800 kB (sem bibliotecas novas)", () => {
  const bundlePath = path.resolve("plugin.js");
  const stat = fs.statSync(bundlePath);
  const maxBytes = 800 * 1024;
  console.log(`[T171b BUNDLE] plugin.js = ${(stat.size / 1024).toFixed(2)} kB (${stat.size} bytes)`);
  assert.ok(
    stat.size <= maxBytes,
    `plugin.js deve ficar <= 800 kB (819.200 B); obtido ${(stat.size / 1024).toFixed(2)} kB (${stat.size} B)`
  );
});
