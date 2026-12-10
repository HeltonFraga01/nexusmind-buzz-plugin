import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

import {
  PI_RESTART_NOTICE,
  NEXUSMIND_THEME_CSS,
  formatCatalogDiffBanner,
  createDefaultTargetWriter,
  countActiveCatalogModels,
  countBuzzAgentsFromSnapshot,
  prepareModelsList,
  buildV3ShellTabs,
} from "./plugin.js";

const REPO_ROOT = process.cwd();

function makeCatalogSnapshotFixture() {
  return {
    version: "1.1",
    hash: "sha256-t210-fixture",
    fetched_at: "2026-12-09T18:00:00Z",
    groups: [
      {
        id: 1,
        provider_id: "nexusmind_anthropic",
        name: "Anthropic",
        platform: "anthropic",
        rate_multiplier: 1,
        has_key: true,
        keys: [{ id: 101, name: "Anthropic Key", status: "active" }],
        endpoints: { openai: "https://gateway.example.test/v1", anthropic: "https://gateway.example.test" },
        needs_key_paste: false,
        models: [
          { id: "claude-sonnet-4-5", name: "Claude Sonnet 4.5", input_price: 3, output_price: 15 },
          { id: "claude-opus-4-1", name: "Claude Opus 4.1", input_price: 15, output_price: 75 },
        ],
      },
      {
        id: 2,
        provider_id: "nexusmind_openai",
        name: "OpenAI",
        platform: "openai",
        rate_multiplier: 1,
        has_key: true,
        keys: [{ id: 102, name: "OpenAI Key", status: "active" }],
        endpoints: { openai: "https://gateway.example.test/v1" },
        needs_key_paste: false,
        models: [
          { id: "gpt-5", name: "GPT-5", input_price: 5, output_price: 15 },
          { id: "gpt-5-mini", name: "GPT-5 Mini", input_price: 0.4, output_price: 1.6 },
        ],
      },
      {
        id: 3,
        provider_id: "nexusmind_antigravity",
        name: "Antigravity",
        platform: "antigravity",
        rate_multiplier: 1,
        has_key: true,
        keys: [{ id: 103, name: "Antigravity Key", status: "active" }],
        endpoints: { openai: "https://gateway.example.test/antigravity/v1" },
        needs_key_paste: true,
        models: [
          // Shared model id across two groups to verify deduplication parity
          { id: "claude-sonnet-4-5", name: "Claude Sonnet 4.5", input_price: 3, output_price: 15 },
          { id: "gemini-2.5-pro", name: "Gemini 2.5 Pro", input_price: 1.25, output_price: 10 },
        ],
      },
    ],
  };
}

test("T210.1: banner de sincronizacao lista todos os grupos alterados sem truncamento (+N) e sem jargao Pi", () => {
  assert.ok(
    !PI_RESTART_NOTICE.includes("Pi"),
    `PI_RESTART_NOTICE nao deve conter jargao "Pi": ${PI_RESTART_NOTICE}`
  );
  assert.match(PI_RESTART_NOTICE, /reiniciar o Buzz/i);

  const manyGroups = [
    "Anthropic",
    "OpenAI",
    "Gemini",
    "Antigravity",
    "OpenRouter",
    "xAI",
    "DeepSeek",
    "Mistral",
    "Groq",
    "Perplexity",
    "Together",
  ];
  const diff = {
    hasChanges: true,
    affectsPi: true,
    groupsAdded: [],
    groupsRemoved: [],
    keysAdded: [],
    keysRemoved: [],
    groupDiffs: manyGroups.map((g, i) => ({
      providerId: `p_${i}`,
      groupName: g,
      modelsAdded: i < 6 ? [`m-${i}`] : [],
      modelsRemoved: i >= 6 && i < 9 ? [`m-rem-${i}`] : [],
      priceChanges: i >= 9 ? [{ modelId: `m-upd-${i}`, before: 1, after: 2 }] : [],
      becameUnavailable: [],
      becameAvailable: [],
    })),
  };

  const banner = formatCatalogDiffBanner(diff);
  assert.ok(banner, "Banner deve ser gerado quando ha diff");
  assert.ok(!/\(\+\d+\)/.test(banner), `Banner nao deve truncar grupos com (+N): ${banner}`);
  for (const name of manyGroups) {
    assert.ok(banner.includes(name), `Banner deve incluir o grupo "${name}": ${banner}`);
  }
  assert.ok(banner.includes(PI_RESTART_NOTICE), "Banner deve incluir aviso claro de reinicio");
  assert.ok(!/\bPi\b/.test(banner), `Banner nao deve expor jargao tecnico "Pi": ${banner}`);
});

test("T210.2: NEXUSMIND_THEME_CSS estiliza .nm-status-banner warn/info e .nm-status-banner-close sem hex fixo", () => {
  assert.match(NEXUSMIND_THEME_CSS, /\.nm-status-banner\[data-tone="warn"\]/);
  assert.match(NEXUSMIND_THEME_CSS, /\.nm-status-banner\[data-tone="info"\]/);
  assert.match(NEXUSMIND_THEME_CSS, /\.nm-status-banner-close\s*\{/);
  assert.match(NEXUSMIND_THEME_CSS, /\.nm-status-banner-close:hover/);
  assert.match(NEXUSMIND_THEME_CSS, /\.nm-status-banner-close:focus-visible/);
});

test("T210.3: createDefaultTargetWriter grava catalogo do Pi em ~/.pi/agent/packages/nexusmind/catalog.json e Goose em ~/.config/goose/custom_providers", async () => {
  const writes = [];
  const mockCtx = {
    host: {
      writeFile: async (filePath, content) => {
        writes.push({ filePath, content });
      },
    },
  };

  const writer = createDefaultTargetWriter(mockCtx);
  const res = await writer({
    piCatalog: { schema_version: "1.1", providers: [{ id: "nexusmind_anthropic", models: [{ id: "claude-sonnet-4-5" }] }] },
    gooseProviders: {
      custom_nexusmind_anthropic: { name: "nexusmind_anthropic", models: ["claude-sonnet-4-5"] },
    },
  });

  assert.equal(res.piWritten, true);
  assert.equal(res.gooseWritten, true);
  assert.equal(res.piPath, "~/.pi/agent/packages/nexusmind/catalog.json");
  assert.deepEqual(res.goosePaths, ["~/.config/goose/custom_providers/custom_nexusmind_anthropic.json"]);
  assert.equal(writes.length, 2);
  assert.ok(
    !writes.some((w) => w.filePath.includes("~/.buzz/.pi/packages/nexusmind")),
    "Nao deve mais gravar no caminho obsoleto ~/.buzz/.pi/packages/nexusmind"
  );
});

test("T210.4: countActiveCatalogModels tem paridade exata com prepareModelsList e buildV3ShellTabs", () => {
  const snapshot = makeCatalogSnapshotFixture();
  const disabledModels = ["gpt-5-mini"];

  // Mesmo quando props.models esta vazio (ex.: catalogo carregou apenas via MCP snapshot),
  // o contador da aba Modelos e prepareModelsList precisam bater 100%.
  const activeCount = countActiveCatalogModels([], disabledModels, snapshot);
  const prepared = prepareModelsList({
    models: [],
    catalogSnapshot: snapshot,
    disabledModels,
    activeGroups: [],
    selectedGroup: "all",
    searchQuery: "",
    stateFilter: "active",
    sortBy: "name_asc",
  });

  // 5 modelos unicos (claude-sonnet-4-5 aparece em 2 grupos, deduplicado) - 1 desativado = 4 ativos
  assert.equal(prepared.totalCatalogCount, 5);
  assert.equal(prepared.disabledCount, 1);
  assert.equal(prepared.visibleRows.length, 4);
  assert.equal(activeCount, prepared.visibleRows.length);

  const tabs = buildV3ShellTabs({ activeModelsCount: activeCount, agentsCount: 3 });
  const modelsTab = tabs.find((t) => t.id === "models");
  const agentsTab = tabs.find((t) => t.id === "agents");
  assert.equal(modelsTab?.count, 4);
  assert.equal(agentsTab?.count, 3);

  // Fallback quando catalogSnapshot ainda e null: conta a partir da lista models deduplicada
  const fallbackCount = countActiveCatalogModels(
    [
      { id: "gpt-5", name: "GPT-5" },
      { id: "gpt-5", name: "GPT-5" },
      { id: "gpt-5-mini", name: "GPT-5 Mini" },
    ],
    ["gpt-5-mini"],
    null
  );
  assert.equal(fallbackCount, 1);
});

test("T210.5: countBuzzAgentsFromSnapshot bate com lista deduplicada de agentes e trata snapshot vazio", () => {
  const ctxWithAgents = {
    agents: {
      snapshot: () => ({
        agents: [
          { key: "ag-1", name: "Pesquisador", config: { model: "gpt-5", harness: "pi" } },
          { key: "ag-2", name: "Revisor", config: { model: "claude-sonnet-4-5", harness: "goose" } },
        ],
        running: [
          { key: "ag-2", name: "Revisor" },
          { key: "ag-3", name: "Orquestrador", config: { model: "gemini-2.5-pro", harness: "pi" } },
        ],
      }),
    },
  };

  assert.equal(countBuzzAgentsFromSnapshot(ctxWithAgents), 3);
  assert.equal(countBuzzAgentsFromSnapshot({ agents: { snapshot: () => ({ agents: [], running: [] }) } }), 0);
  assert.equal(countBuzzAgentsFromSnapshot({}), 0);
});

test("T210.6: guardas estruturais de ModelsTab e src/index.tsx evitam regressao nos itens auditados", () => {
  const modelsTabSrc = fs.readFileSync(path.join(REPO_ROOT, "src/views/ModelsTab.tsx"), "utf8");
  const indexSrc = fs.readFileSync(path.join(REPO_ROOT, "src/index.tsx"), "utf8");

  // ModelsTab nao usa props.models.length === 0 para estado vazio/skeleton
  assert.ok(
    !modelsTabSrc.includes("props.models.length === 0"),
    "ModelsTab deve usar prepared.totalCatalogCount === 0 em vez de props.models.length === 0"
  );
  assert.ok(
    modelsTabSrc.includes("prepared.totalCatalogCount === 0"),
    "ModelsTab deve checar prepared.totalCatalogCount === 0"
  );

  // src/index.tsx: contador da aba Modelos usa countActiveCatalogModels
  assert.ok(
    indexSrc.includes("countActiveCatalogModels(models, disabledModels, catalogSnapshot)"),
    "activeModelsCount deve usar countActiveCatalogModels"
  );

  // src/index.tsx: contador da aba Agentes assina ctx.agents.subscribe
  assert.ok(
    indexSrc.includes("countBuzzAgentsFromSnapshot(ctx)") && indexSrc.includes("agentsApi?.subscribe"),
    "buzzAgentsCount deve usar countBuzzAgentsFromSnapshot e assinar agents.subscribe"
  );

  // src/index.tsx: handleSaveGroupLocalSecret grava nos dois auth.json e limpa _spawnedAuthCache
  assert.ok(
    indexSrc.includes('PI_CODING_AGENT_DIR') &&
      indexSrc.includes('~/.buzz/.pi/auth.json') &&
      indexSrc.includes('_spawnedAuthCache = null;'),
    "handleSaveGroupLocalSecret deve gravar em PI_CODING_AGENT_DIR/auth.json e ~/.buzz/.pi/auth.json e invalidar cache"
  );

  // src/index.tsx: nao duplica banner global de chave ausente na aba Modelos
  assert.ok(
    indexSrc.includes('activeSection === "models"') && indexSrc.includes("keylessGroups"),
    "Banner global de chave ausente nao deve duplicar o aviso ja presente na aba Modelos"
  );

  // src/index.tsx: handleSyncModelsToBuzz sincroniza estado flat de models e evita jargao Pi no banner
  assert.ok(
    indexSrc.includes('localStorage.setItem("nexusmind_cached_models", JSON.stringify(flat))'),
    "handleSyncModelsToBuzz deve atualizar lista local models apos sync MCP"
  );
  assert.ok(
    !indexSrc.includes("Sincronizando catálogo completo por grupo (/v1/models) com Pi e Goose..."),
    "Mensagem inicial de sync nao deve expor jargao Pi e Goose"
  );
});
