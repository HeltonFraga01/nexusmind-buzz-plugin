import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

import {
  MISSING_LOCAL_SECRET_WARNING,
  createModelCatalogService,
  createModelsTabComponent,
  groupsWithModels,
  modelsByGroup,
  priceOf,
  prepareModelsList,
  resolveModelCostPerMillionUsd,
  formatModelCostPerMillionPtBr,
  buildModelRankingSnapshot,
  catalogGroupsToAccountGroups,
} from "./plugin.js";

const VERDADE_PATH = "/Users/heltonfraga/.buzz/PLANS/pi-auditoria/verdade-grupos/VERDADE_POR_GRUPO.json";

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
  };
}

/** Mini React determinístico com suporte a useState, useMemo, useEffect, useRef e React.memo */
function createMiniReact() {
  const states = [];
  let cursor = 0;
  const refs = [];
  let refCursor = 0;
  let lastRender = null;
  let rerenderFn = null;

  const React = {
    createElement(type, props, ...children) {
      return {
        type,
        props: { ...(props || {}), children: children.flat(Infinity).filter((c) => c !== null && c !== undefined && c !== false) },
      };
    },
    Fragment: Symbol("Fragment"),
    memo(Comp) {
      return Comp;
    },
    useState(initial) {
      const idx = cursor++;
      if (!(idx in states)) {
        states[idx] = typeof initial === "function" ? initial() : initial;
      }
      const setState = (val) => {
        const next = typeof val === "function" ? val(states[idx]) : val;
        states[idx] = next;
        if (rerenderFn) lastRender = rerenderFn();
      };
      return [states[idx], setState];
    },
    useMemo(fn) {
      return fn();
    },
    useCallback(fn) {
      return fn;
    },
    useRef(initial) {
      const idx = refCursor++;
      if (!(idx in refs)) refs[idx] = { current: initial };
      return refs[idx];
    },
    useEffect() {},
  };

  function expand(node) {
    if (node === null || node === undefined || typeof node === "boolean") return null;
    if (typeof node === "string" || typeof node === "number") return String(node);
    if (Array.isArray(node)) return node.map(expand).filter((x) => x !== null);
    if (typeof node.type === "function") {
      return expand(node.type(node.props));
    }
    const children = Array.isArray(node.props?.children)
      ? node.props.children.map(expand).flat().filter((x) => x !== null)
      : [];
    return {
      type: node.type,
      props: node.props || {},
      children,
    };
  }

  function render(Component, props) {
    rerenderFn = () => {
      cursor = 0;
      refCursor = 0;
      return expand(Component(props));
    };
    lastRender = rerenderFn();
    return {
      get tree() {
        return lastRender;
      },
      rerender(nextProps = props) {
        props = nextProps;
        lastRender = rerenderFn();
        return lastRender;
      },
    };
  }

  return { React, render };
}

function walkTree(node, fn) {
  if (!node || typeof node === "string") return;
  if (Array.isArray(node)) {
    for (const item of node) walkTree(item, fn);
    return;
  }
  fn(node);
  if (Array.isArray(node.children)) {
    for (const child of node.children) walkTree(child, fn);
  }
}

function collectText(node) {
  if (!node) return "";
  if (typeof node === "string") return node;
  if (Array.isArray(node)) return node.map(collectText).join(" ");
  return (node.children || []).map(collectText).join(" ");
}

/** Constrói um payload MCP realista a partir da fixture real VERDADE_POR_GRUPO.json */
function buildPayloadFromVerdadePorGrupo() {
  const raw = JSON.parse(fs.readFileSync(VERDADE_PATH, "utf8"));
  const meta = {
    "Grok(25)": { id: 25, name: "Grok", provider_id: "nexusmind_grok", platform: "openai" },
    "Saldo Claude(16)": { id: 16, name: "Saldo Claude", provider_id: "nexusmind_anthropic", platform: "anthropic" },
    "Antigravity-Saldo(24)": { id: 24, name: "Antigravity-Saldo", provider_id: "nexusmind_antigravity", platform: "antigravity" },
    "Saldo OpenAI(17)": { id: 17, name: "Saldo OpenAI", provider_id: "nexusmind_openai", platform: "openai" },
    "Gemini-Saldo(30)": { id: 30, name: "Gemini-Saldo", provider_id: "nexusmind_gemini", platform: "gemini" },
  };

  const groups = [];
  const keys = [];
  for (const [label, entry] of Object.entries(raw)) {
    const info = meta[label];
    if (!info) continue;
    const ids = Array.isArray(entry.ids) ? entry.ids : [];
    const models = ids.map((id, idx) => {
      // Mistura realista: alguns modelos com preço conhecido, outros com source: "none" (sem preço)
      const hasKnownPrice = idx === 0 && info.id !== 30;
      return {
        id,
        name: id,
        price: hasKnownPrice
          ? {
              input_per_mtok: 2.5,
              output_per_mtok: 10.0,
              cache_read_per_mtok: null,
              cache_write_per_mtok: null,
              source: "litellm",
              effective_multiplier: 1.0,
            }
          : {
              input_per_mtok: null,
              output_per_mtok: null,
              cache_read_per_mtok: null,
              cache_write_per_mtok: null,
              source: "none",
              effective_multiplier: 1.0,
            },
        context_window: 128000,
        max_output: 8192,
        input: ["text"],
        reasoning: false,
        available: true,
      };
    });
    groups.push({
      id: info.id,
      provider_id: info.provider_id,
      name: info.name,
      platform: info.platform,
      rate_multiplier: 1.0,
      has_key: true,
      accounts: { active: 1, rate_limited: 0, error: 0 },
      models,
    });
    keys.push({
      id: 100 + info.id,
      name: `Chave ${info.name}`,
      status: "active",
      key_hint: `sk-***${info.id}`,
      group_id: info.id,
      expires_at: null,
    });
  }

  return {
    generated_at: "2026-12-09T15:00:00Z",
    hash: "verdade_por_grupo_t189",
    keys,
    groups,
  };
}

async function createLiveCatalogFromVerdade() {
  const payload = buildPayloadFromVerdadePorGrupo();
  const storage = createMemoryStorage();
  // Segredos locais presentes para os 4 provedores locais; Gemini-Saldo (provider_local: null) fica sem segredo local
  const localSecrets = {
    nexusmind_grok: "sk-local-grok-test",
    nexusmind_anthropic: "sk-local-anthropic-test",
    nexusmind_antigravity: "sk-local-antigravity-test",
    nexusmind_openai: "sk-local-openai-test",
  };
  let syncCalls = 0;

  const mcpClient = {
    getModelCatalog: async () => {
      syncCalls += 1;
      return { status: "live", data: payload };
    },
  };

  const service = createModelCatalogService(
    { host: {} },
    {
      mcpClient,
      getToken: () => "session_t189",
      getLocalKeys: () => localSecrets,
      storage,
      piAgentDir: "mem://pi",
      gooseConfigDir: "mem://goose",
      now: () => Date.parse("2026-12-09T15:01:00Z"),
      targetWriter: async ({ gooseProviders }) => ({
        piWritten: true,
        gooseWritten: Object.keys(gooseProviders).length > 0,
        piPath: "mem://pi/catalog.json",
        goosePaths: Object.keys(gooseProviders).map((k) => `mem://goose/${k}.json`),
      }),
    }
  );

  const result = await service.sync({ force: true, reason: "manual" });
  assert.ok(result.snapshot, `Sync deve retornar snapshot válido (erro: ${result.error || "none"})`);
  return { service, snapshot: result.snapshot, getSyncCalls: () => syncCalls };
}

test("T189.1: ModelsTab lista os 5 grupos da fixture real VERDADE_POR_GRUPO.json com contagens exatas (51/25/18/66/51)", async () => {
  assert.ok(fs.existsSync(VERDADE_PATH), `Fixture real ausente em ${VERDADE_PATH}`);
  const { snapshot } = await createLiveCatalogFromVerdade();

  const catGroups = groupsWithModels(snapshot);
  assert.equal(catGroups.length, 5, "Devem existir exatamente 5 grupos com modelos");

  const expectedCountsByProvider = {
    nexusmind_gemini: 51,
    nexusmind_grok: 25,
    nexusmind_anthropic: 18,
    nexusmind_antigravity: 66,
    nexusmind_openai: 51,
  };

  for (const [providerId, expected] of Object.entries(expectedCountsByProvider)) {
    const list = modelsByGroup(providerId, snapshot);
    assert.equal(list.length, expected, `Contagem em model-catalog para ${providerId} deve ser ${expected}`);
  }

  // Verifica prepareModelsList com catalogSnapshot
  const prepared = prepareModelsList({
    models: [],
    disabledModels: [],
    activeGroups: [],
    activeGroupsMap: {},
    getModelGroups: () => [],
    selectedGroup: "all",
    searchQuery: "",
    showDisabled: false,
    catalogSnapshot: snapshot,
  });

  for (const [providerId, expected] of Object.entries(expectedCountsByProvider)) {
    assert.equal(
      prepared.facetCounts.groups[providerId],
      expected,
      `facetCounts.groups[${providerId}] em ModelsTab deve ser exatamente ${expected}`
    );
  }

  // Verifica renderização real do componente ModelsTab
  const { React, render } = createMiniReact();
  const ModelsTab = createModelsTabComponent({ react: React });
  const mounted = render(ModelsTab, {
    models: [],
    disabledModels: [],
    activeGroups: [],
    activeGroupsMap: {},
    getModelGroups: () => [],
    modelTests: {},
    modelQualifications: {},
    qualityBench: {},
    quarantines: {},
    vipPolicy: { vipModels: [], blockedModels: [] },
    catalogSnapshot: snapshot,
    initialFiltersOpen: true,
    persistFilters: false,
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
  });

  const groupChips = [];
  walkTree(mounted.tree, (node) => {
    if (node.props && node.props["data-group-tab"]) {
      groupChips.push({
        id: node.props["data-group-tab"],
        disabled: Boolean(node.props.disabled),
        text: collectText(node),
      });
    }
  });

  for (const [providerId, expected] of Object.entries(expectedCountsByProvider)) {
    const chip = groupChips.find((c) => c.id === providerId);
    assert.ok(chip, `Aba de grupo ${providerId} deve estar renderizada em ModelsTab`);
    assert.ok(
      chip.text.includes(String(expected)),
      `Aba de grupo ${providerId} deve exibir contagem ${expected}, texto obtido: "${chip.text}"`
    );
    assert.equal(chip.disabled, false, `Aba de grupo ${providerId} deve permanecer clicável`);
  }
});

test("T189.2: Gemini-Saldo sem segredo local exibe aviso 'chave sem segredo neste computador' e ação de colar chave", async () => {
  const { snapshot } = await createLiveCatalogFromVerdade();
  const geminiGroup = snapshot.groups.find((g) => g.provider_id === "nexusmind_gemini");
  assert.ok(geminiGroup, "Grupo Gemini-Saldo deve existir no snapshot");
  assert.equal(geminiGroup.needs_key_paste, true, "Gemini-Saldo deve marcar needs_key_paste=true");
  assert.equal(geminiGroup.warning, MISSING_LOCAL_SECRET_WARNING);

  const savedCalls = [];
  const { React, render } = createMiniReact();
  const ModelsTab = createModelsTabComponent({ react: React });
  const mounted = render(ModelsTab, {
    models: [],
    disabledModels: [],
    activeGroups: [],
    activeGroupsMap: {},
    getModelGroups: () => [],
    modelTests: {},
    modelQualifications: {},
    qualityBench: {},
    quarantines: {},
    vipPolicy: { vipModels: [], blockedModels: [] },
    catalogSnapshot: snapshot,
    onSaveGroupLocalSecret: (pid, secret) => {
      savedCalls.push({ pid, secret });
    },
    persistFilters: false,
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
  });

  let warningBanner = null;
  let secretInput = null;
  let saveButton = null;
  walkTree(mounted.tree, (node) => {
    if (node.props?.["data-missing-secret-group"] === "nexusmind_gemini") warningBanner = node;
    if (node.props?.["data-paste-secret-input"] === "nexusmind_gemini") secretInput = node;
    if (node.props?.["data-save-secret-btn"] === "nexusmind_gemini") saveButton = node;
  });

  assert.ok(warningBanner, "Banner de aviso para Gemini-Saldo deve aparecer em ModelsTab");
  assert.ok(
    collectText(warningBanner).includes("chave sem segredo neste computador"),
    "Banner deve conter texto exato 'chave sem segredo neste computador'"
  );
  assert.ok(secretInput, "Campo de colar chave deve estar presente");
  assert.equal(secretInput.props.type, "password", "Campo de chave deve ser type=password");
  assert.ok(saveButton, "Botão Salvar chave deve estar presente");
  assert.equal(saveButton.props.disabled, true, "Botão Salvar chave começa desabilitado com campo vazio");

  // Simula digitar/colar chave e clicar em Salvar chave
  secretInput.props.onChange({ target: { value: "sk-gemini-pasted-key" } });
  let updatedSaveBtn = null;
  walkTree(mounted.tree, (node) => {
    if (node.props?.["data-save-secret-btn"] === "nexusmind_gemini") updatedSaveBtn = node;
  });
  assert.equal(updatedSaveBtn.props.disabled, false, "Botão Salvar chave habilita após colar chave");
  updatedSaveBtn.props.onClick();

  assert.deepEqual(savedCalls, [{ pid: "nexusmind_gemini", secret: "sk-gemini-pasted-key" }]);
});

test("T189.3: zero preços 0 inventados — modelos com source='none' retornam null e formatam como '—'", async () => {
  const { snapshot } = await createLiveCatalogFromVerdade();

  let checkedNone = 0;
  let checkedPriced = 0;
  for (const g of groupsWithModels(snapshot)) {
    for (const m of modelsByGroup(g.provider_id, snapshot)) {
      const p = priceOf(m.id, g.provider_id, snapshot);
      const resolved = resolveModelCostPerMillionUsd(
        { id: m.id, primaryGroup: g.provider_id },
        undefined,
        snapshot,
        g.provider_id
      );
      if (!p || p.source === "none" || p.input_per_mtok === null) {
        if (!m.id.toLowerCase().includes(":free") && !m.id.toLowerCase().endsWith("-free")) {
          assert.equal(
            resolved,
            null,
            `Modelo ${m.id} (${g.provider_id}) sem preço (source=none) NUNCA pode inventar 0 (recebeu ${resolved})`
          );
          assert.equal(formatModelCostPerMillionPtBr(resolved), "—");
          checkedNone += 1;
        }
      } else {
        assert.equal(typeof resolved, "number");
        assert.ok(resolved > 0, `Modelo precificado ${m.id} deve ter custo > 0`);
        assert.ok(formatModelCostPerMillionPtBr(resolved).endsWith("/M"));
        checkedPriced += 1;
      }
    }
  }

  assert.ok(checkedNone > 100, `Deve validar >100 modelos sem preço (validados: ${checkedNone})`);
  assert.equal(checkedPriced, 4, "Os 4 modelos com preço conhecido no fixture devem resolver corretamente");
  assert.equal(formatModelCostPerMillionPtBr(0), "Grátis");
  assert.equal(formatModelCostPerMillionPtBr(null), "—");
});

test("T189.4: ação 'Atualizar catálogo' aciona sincronização forçada no serviço de catálogo", async () => {
  const { service, snapshot, getSyncCalls } = await createLiveCatalogFromVerdade();
  const initialCalls = getSyncCalls();

  const { React, render } = createMiniReact();
  const ModelsTab = createModelsTabComponent({ react: React });
  const mounted = render(ModelsTab, {
    models: [],
    disabledModels: [],
    activeGroups: [],
    activeGroupsMap: {},
    getModelGroups: () => [],
    modelTests: {},
    modelQualifications: {},
    qualityBench: {},
    quarantines: {},
    vipPolicy: { vipModels: [], blockedModels: [] },
    catalogSnapshot: snapshot,
    initialBulkMenuOpen: true,
    persistFilters: false,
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
    onPullModels: async () => {
      await service.sync({ force: true, reason: "manual" });
    },
  });

  let refreshBtn = null;
  walkTree(mounted.tree, (node) => {
    if (node.props?.["data-action-id"] === "refresh_catalog") refreshBtn = node;
  });
  assert.ok(refreshBtn, "Item 'Atualizar catálogo' deve estar presente no menu de ações em massa");
  refreshBtn.props.onClick();
  await new Promise((r) => setTimeout(r, 20));

  assert.equal(
    getSyncCalls(),
    initialCalls + 1,
    "Clicar em 'Atualizar catálogo' deve disparar sync({ force: true, reason: 'manual' })"
  );

  // Confirma ligação estática em src/index.tsx
  const indexSrc = fs.readFileSync(path.resolve("src/index.tsx"), "utf8");
  assert.match(indexSrc, /onPullModels:\s*handleSyncModelsToBuzz/, "ModelsTab deve ligar onPullModels a handleSyncModelsToBuzz");
  assert.match(indexSrc, /catalogService\.sync\(\{\s*force:\s*true,\s*reason:\s*"manual"\s*\}\)/, "handleSyncModelsToBuzz deve acionar sync forçado");
});

test("T189.5: Visão geral e Roteamento consomem src/services/model-catalog.ts", async () => {
  const { snapshot } = await createLiveCatalogFromVerdade();
  const mappedGroups = catalogGroupsToAccountGroups(groupsWithModels(snapshot));
  const groupsMap = Object.fromEntries(mappedGroups.map((g) => [g.id, g]));

  // Roteamento dinâmico via buildModelRankingSnapshot consumindo catalogSnapshot
  const ranking = buildModelRankingSnapshot({
    catalogModels: [],
    groups: groupsMap,
    usageByModel: {},
    usageSampleSize: 0,
    catalogSnapshot: snapshot,
  });

  const providersInRanking = new Set(ranking.models.map((m) => m.group || m.provider || m.groupId));
  for (const expectedProvider of [
    "nexusmind_gemini",
    "nexusmind_grok",
    "nexusmind_anthropic",
    "nexusmind_antigravity",
    "nexusmind_openai",
  ]) {
    assert.ok(
      providersInRanking.has(expectedProvider),
      `Ranking de Roteamento deve incluir modelos do grupo ${expectedProvider} vindo de model-catalog`
    );
  }

  // Auditoria estática das 3 abas (Modelos, Visão geral, Roteamento)
  const overviewDataSrc = fs.readFileSync(path.resolve("src/services/overview-data.ts"), "utf8");
  const modelsTabSrc = fs.readFileSync(path.resolve("src/views/ModelsTab.tsx"), "utf8");
  const modelRankingSrc = fs.readFileSync(path.resolve("src/services/model-ranking.ts"), "utf8");
  const modelRankingTabSrc = fs.readFileSync(path.resolve("src/components/ModelRankingTab.tsx"), "utf8");

  assert.match(overviewDataSrc, /from "\.\/model-catalog"/, "overview-data.ts deve importar model-catalog");
  assert.match(modelsTabSrc, /from "\.\.\/services\/model-catalog"/, "ModelsTab.tsx deve importar model-catalog");
  assert.match(modelRankingSrc, /from "\.\/model-catalog"/, "model-ranking.ts deve importar model-catalog");
  assert.match(modelRankingTabSrc, /from "\.\.\/services\/model-catalog"/, "ModelRankingTab.tsx deve importar model-catalog");
});
