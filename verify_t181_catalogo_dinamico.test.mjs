import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

import {
  NEXUSMIND_MCP_API_URL,
  CATALOG_STALE_MS,
  MISSING_LOCAL_SECRET_WARNING,
  PI_RESTART_NOTICE,
  createModelCatalogService,
  normalizeMcpCatalogPayload,
  groupsWithModels,
  modelsByGroup,
  priceOf,
  setActiveCatalogSnapshot,
  loadOverviewData,
} from "./plugin.js";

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

function makeSampleMcpCatalogV1() {
  return {
    generated_at: "2026-12-09T14:00:00Z",
    hash: "catalog_hash_v1",
    keys: [
      { id: 45, name: "Chave Claude", status: "active", key_hint: "mask-ant-1", group_id: 16, expires_at: null },
      { id: 63, name: "Chave Gemini", status: "active", key_hint: "mask-gem-2", group_id: 30, expires_at: null },
    ],
    groups: [
      {
        id: 16,
        provider_id: "nexusmind_anthropic",
        name: "Saldo Claude",
        platform: "anthropic",
        rate_multiplier: 1.0,
        has_key: true,
        accounts: { active: 2, rate_limited: 0, error: 0 },
        models: [
          {
            id: "claude-sonnet-4-6",
            price: { input_per_mtok: 3.0, output_per_mtok: 15.0, cache_read_per_mtok: 0.3, cache_write_per_mtok: 3.75, source: "litellm", effective_multiplier: 1.0 },
            context_window: 200000,
            max_output: 64000,
            input: ["text", "image"],
            reasoning: true,
            available: true,
          },
          {
            id: "claude-haiku-3-5",
            price: { input_per_mtok: 0.8, output_per_mtok: 4.0, cache_read_per_mtok: null, cache_write_per_mtok: null, source: "litellm", effective_multiplier: 1.0 },
            context_window: 200000,
            max_output: 8192,
            input: ["text"],
            reasoning: false,
            available: true,
          },
        ],
      },
      {
        id: 30,
        provider_id: "nexusmind_gemini",
        name: "Gemini-Saldo",
        platform: "gemini",
        rate_multiplier: 1.0,
        has_key: true,
        accounts: { active: 1, rate_limited: 0, error: 0 },
        models: [
          {
            id: "gemini-2.5-pro",
            price: { input_per_mtok: 1.25, output_per_mtok: 10.0, cache_read_per_mtok: null, cache_write_per_mtok: null, source: "models.dev", effective_multiplier: 1.0 },
            context_window: 1048576,
            max_output: 65536,
            input: ["text", "image"],
            reasoning: true,
            available: true,
          },
          {
            id: "gemini-2.0-flash-exp",
            price: { input_per_mtok: null, output_per_mtok: null, cache_read_per_mtok: null, cache_write_per_mtok: null, source: "none", effective_multiplier: 1.0 },
            context_window: null,
            max_output: null,
            input: ["text"],
            reasoning: null,
            available: true,
          },
        ],
      },
    ],
  };
}

function makeSampleMcpCatalogV2() {
  return {
    generated_at: "2026-12-09T14:10:00Z",
    hash: "catalog_hash_v2",
    keys: [
      { id: 45, name: "Chave Claude", status: "active", key_hint: "mask-ant-1", group_id: 16, expires_at: null },
      { id: 63, name: "Chave Gemini", status: "active", key_hint: "mask-gem-2", group_id: 30, expires_at: null },
      { id: 59, name: "Chave Grok", status: "active", key_hint: "mask-grk-3", group_id: 25, expires_at: null },
    ],
    groups: [
      {
        id: 16,
        provider_id: "nexusmind_anthropic",
        name: "Saldo Claude",
        platform: "anthropic",
        rate_multiplier: 1.0,
        has_key: true,
        accounts: { active: 2, rate_limited: 0, error: 0 },
        models: [
          {
            id: "claude-sonnet-4-6",
            price: { input_per_mtok: 2.5, output_per_mtok: 12.5, cache_read_per_mtok: 0.25, cache_write_per_mtok: 3.1, source: "override", effective_multiplier: 1.0 },
            context_window: 200000,
            max_output: 64000,
            input: ["text", "image"],
            reasoning: true,
            available: true,
          },
        ],
      },
      {
        id: 30,
        provider_id: "nexusmind_gemini",
        name: "Gemini-Saldo",
        platform: "gemini",
        rate_multiplier: 1.0,
        has_key: true,
        accounts: { active: 1, rate_limited: 0, error: 0 },
        models: [
          {
            id: "gemini-2.5-pro",
            price: { input_per_mtok: 1.25, output_per_mtok: 10.0, cache_read_per_mtok: null, cache_write_per_mtok: null, source: "models.dev", effective_multiplier: 1.0 },
            context_window: 1048576,
            max_output: 65536,
            input: ["text", "image"],
            reasoning: true,
            available: true,
          },
          {
            id: "gemini-2.0-flash-exp",
            price: { input_per_mtok: null, output_per_mtok: null, cache_read_per_mtok: null, cache_write_per_mtok: null, source: "none", effective_multiplier: 1.0 },
            context_window: null,
            max_output: null,
            input: ["text"],
            reasoning: null,
            available: false,
          },
          {
            id: "gemini-2.5-flash",
            price: { input_per_mtok: 0.15, output_per_mtok: 0.6, cache_read_per_mtok: null, cache_write_per_mtok: null, source: "models.dev", effective_multiplier: 1.0 },
            context_window: 1048576,
            max_output: 65536,
            input: ["text", "image"],
            reasoning: true,
            available: true,
          },
          {
            id: "gemini-2.5-flash-lite",
            price: { input_per_mtok: 0.075, output_per_mtok: 0.3, cache_read_per_mtok: null, cache_write_per_mtok: null, source: "models.dev", effective_multiplier: 1.0 },
            context_window: 1048576,
            max_output: 65536,
            input: ["text"],
            reasoning: false,
            available: true,
          },
          {
            id: "gemini-3-pro-preview",
            price: { input_per_mtok: 2.0, output_per_mtok: 12.0, cache_read_per_mtok: null, cache_write_per_mtok: null, source: "models.dev", effective_multiplier: 1.0 },
            context_window: 1048576,
            max_output: 65536,
            input: ["text", "image"],
            reasoning: true,
            available: true,
          },
        ],
      },
      {
        id: 25,
        provider_id: "nexusmind_grok",
        name: "Grok",
        platform: "openai",
        rate_multiplier: 1.0,
        has_key: true,
        accounts: { active: 1, rate_limited: 0, error: 0 },
        models: [
          {
            id: "grok-4",
            price: { input_per_mtok: 3.0, output_per_mtok: 15.0, cache_read_per_mtok: null, cache_write_per_mtok: null, source: "openrouter", effective_multiplier: 1.0 },
            context_window: 256000,
            max_output: 32000,
            input: ["text"],
            reasoning: true,
            available: true,
          },
        ],
      },
    ],
  };
}

function createFakeCatalogHost({ onMcpCall, onRestCall }) {
  const writtenFiles = new Map();
  const mcpCalls = [];
  const restCalls = [];

  const ctx = {
    host: {
      request: async (req) => {
        if (req.url === NEXUSMIND_MCP_API_URL && req.method === "POST") {
          const parsed = JSON.parse(String(req.body || "{}"));
          const toolName = parsed?.params?.name;
          const args = parsed?.params?.arguments || {};
          mcpCalls.push({ toolName, args });
          return await onMcpCall({ id: parsed.id, toolName, args, req });
        }
        restCalls.push({ url: req.url, method: req.method });
        if (onRestCall) {
          return await onRestCall(req);
        }
        return { status: 404, body: "{}" };
      },
      writeFile: async (filePath, content) => {
        assert.ok(String(filePath).startsWith("mem://"));
        writtenFiles.set(filePath, String(content));
      },
    },
  };

  return { ctx, writtenFiles, mcpCalls, restCalls };
}

test("T181 (1): hash igual NAO reescreve catalog.json do Pi nem provedores Goose", async () => {
  let nowMs = 1_765_000_000_000;
  const v1 = makeSampleMcpCatalogV1();
  let writerCalls = 0;

  const { ctx, mcpCalls } = createFakeCatalogHost({
    onMcpCall: async ({ id, toolName, args }) => {
      assert.equal(toolName, "user_get_model_catalog");
      const inm = args?.query?.if_none_match;
      if (inm && inm === v1.hash) {
        return {
          status: 200,
          body: JSON.stringify({
            jsonrpc: "2.0",
            id,
            result: { structuredContent: { unchanged: true, hash: v1.hash } },
          }),
        };
      }
      return {
        status: 200,
        body: JSON.stringify({
          jsonrpc: "2.0",
          id,
          result: { structuredContent: v1 },
        }),
      };
    },
  });

  const service = createModelCatalogService(ctx, {
    getToken: () => "session_t181",
    getLocalKeys: () => ({ nexusmind_anthropic: "local-ant-fixture" }),
    storage: createMemoryStorage(),
    piAgentDir: "mem://pi",
    gooseConfigDir: "mem://goose",
    now: () => nowMs,
    targetWriter: async ({ gooseProviders }) => {
      writerCalls += 1;
      return {
        piWritten: true,
        gooseWritten: Object.keys(gooseProviders).length > 0,
        piPath: "mem://pi/catalog.json",
        goosePaths: Object.keys(gooseProviders).map((k) => `mem://goose/${k}.json`),
      };
    },
  });

  const r1 = await service.sync({ force: true, reason: "manual" });
  assert.equal(r1.status, "updated");
  assert.equal(r1.filesWritten, true);
  assert.equal(writerCalls, 1);

  nowMs += 10 * 60 * 1000;
  const r2 = await service.sync({ force: false, reason: "interval" });
  assert.equal(r2.status, "unchanged");
  assert.equal(r2.unchanged, true);
  assert.equal(r2.filesWritten, false);
  assert.equal(r2.banner, null);
  assert.equal(writerCalls, 1);
  assert.equal(mcpCalls[1].args?.query?.if_none_match, v1.hash);

  const r3 = await service.sync({ force: true, reason: "manual" });
  assert.equal(r3.status, "unchanged");
  assert.equal(r3.filesWritten, false);
  assert.equal(writerCalls, 1);
});

test("T181 (2): hash diferente gera diff completo, reescreve Pi/Goose e exibe aviso de reinicio do Buzz", async () => {
  let payload = makeSampleMcpCatalogV1();
  const { ctx, writtenFiles } = createFakeCatalogHost({
    onMcpCall: async ({ id }) => ({
      status: 200,
      body: JSON.stringify({
        jsonrpc: "2.0",
        id,
        result: { structuredContent: payload },
      }),
    }),
  });

  const service = createModelCatalogService(ctx, {
    getToken: () => "session_t181",
    getLocalKeys: () => ({ nexusmind_anthropic: "local-ant-fixture", nexusmind_grok: "local-grok-fixture" }),
    storage: createMemoryStorage(),
    piAgentDir: "mem://pi",
    gooseConfigDir: "mem://goose",
  });

  const r1 = await service.sync({ force: true, reason: "manual" });
  assert.equal(r1.status, "updated");

  payload = makeSampleMcpCatalogV2();
  const r2 = await service.sync({ force: true, reason: "manual" });

  assert.equal(r2.status, "updated");
  assert.equal(r2.filesWritten, true);
  assert.equal(r2.diff.hasChanges, true);
  assert.equal(r2.diff.affectsPi, true);

  assert.equal(r2.diff.groupsAdded.length, 1);
  assert.equal(r2.diff.groupsAdded[0].name, "Grok");

  const claudeDiff = r2.diff.groupDiffs.find((g) => g.groupId === 16);
  assert.ok(claudeDiff);
  assert.deepEqual(claudeDiff.modelsRemoved, ["claude-haiku-3-5"]);
  assert.equal(claudeDiff.priceChanges.length, 1);
  assert.equal(claudeDiff.priceChanges[0].modelId, "claude-sonnet-4-6");
  assert.equal(claudeDiff.priceChanges[0].beforeInput, 3.0);
  assert.equal(claudeDiff.priceChanges[0].afterInput, 2.5);

  const geminiDiff = r2.diff.groupDiffs.find((g) => g.groupId === 30);
  assert.ok(geminiDiff);
  assert.equal(geminiDiff.modelsAdded.length, 3);
  assert.deepEqual(geminiDiff.becameUnavailable, ["gemini-2.0-flash-exp"]);

  assert.ok(r2.banner);
  assert.ok(r2.banner.includes("Gemini-Saldo: +3 modelos, 1 indisponível"), `banner inesperado: ${r2.banner}`);
  assert.ok(r2.banner.includes(PI_RESTART_NOTICE), `banner deve conter aviso do Pi: ${r2.banner}`);

  const piCatalogPath = "mem://pi/catalog.json";
  assert.ok(writtenFiles.has(piCatalogPath));
  const piRaw = writtenFiles.get(piCatalogPath);
  assert.ok(!piRaw.includes("local-ant-fixture"));
  const piJson = JSON.parse(piRaw);
  assert.equal(piJson.version, 1);
  assert.equal(piJson.providers.length, 3);

  const piGemini = piJson.providers.find((p) => p.id === "nexusmind_gemini");
  assert.ok(piGemini);
  assert.ok(!piGemini.models.some((m) => m.id === "gemini-2.0-flash-exp"));

  console.log("T181_EXAMPLE_DIFF_BANNER:", r2.banner);
  console.log(
    "T181_EXAMPLE_DIFF_JSON:",
    JSON.stringify({
      groupsAdded: r2.diff.groupsAdded,
      groupDiffs: r2.diff.groupDiffs,
      affectsPi: r2.diff.affectsPi,
    })
  );
});

test("T181 (3): fallback sem user_get_model_catalog usa user_list_api_keys + user_list_groups + GET /v1/models e marca grupo sem segredo local", async () => {
  const { ctx, restCalls } = createFakeCatalogHost({
    onMcpCall: async ({ id, toolName }) => {
      if (toolName === "user_get_model_catalog") {
        return {
          status: 200,
          body: JSON.stringify({
            jsonrpc: "2.0",
            id,
            error: { code: -32601, message: "Unknown tool: user_get_model_catalog" },
          }),
        };
      }
      if (toolName === "user_list_api_keys") {
        return {
          status: 200,
          body: JSON.stringify({
            jsonrpc: "2.0",
            id,
            result: {
              structuredContent: {
                items: [
                  { id: 45, name: "Chave Claude", status: "active", group_id: 16, key_hint: "mask-ant-1" },
                  { id: 63, name: "Chave Gemini", status: "active", group_id: 30, key_hint: "mask-gem-2" },
                ],
              },
            },
          }),
        };
      }
      if (toolName === "user_list_groups") {
        return {
          status: 200,
          body: JSON.stringify({
            jsonrpc: "2.0",
            id,
            result: {
              structuredContent: [
                { id: 16, name: "Saldo Claude", platform: "anthropic", rate_multiplier: 1.0, status: "active" },
                { id: 30, name: "Gemini-Saldo", platform: "gemini", rate_multiplier: 1.0, status: "active" },
              ],
            },
          }),
        };
      }
      return { status: 404, body: "{}" };
    },
    onRestCall: async (req) => {
      const auth = String(req.headers?.Authorization || "");
      if (req.url.endsWith("/v1/models") && auth.includes("local-claude-fixture")) {
        return {
          status: 200,
          body: JSON.stringify({
            data: [
              { id: "claude-opus-4-6" },
              { id: "claude-sonnet-4-6" },
            ],
          }),
        };
      }
      return { status: 401, body: "{}" };
    },
  });

  const service = createModelCatalogService(ctx, {
    getToken: () => "session_t181",
    getLocalKeys: () => ({ nexusmind_anthropic: "local-claude-fixture" }),
    storage: createMemoryStorage(),
    piAgentDir: "mem://pi",
    gooseConfigDir: "mem://goose",
  });

  const res = await service.sync({ force: true, reason: "manual" });
  assert.equal(res.status, "updated");
  assert.equal(res.source, "fallback");
  assert.equal(restCalls.length, 1);

  const groups = service.groupsWithModels();
  assert.equal(groups.length, 2);

  const claude = groups.find((g) => g.id === 16);
  assert.ok(claude);
  assert.equal(claude.has_local_secret, true);
  assert.equal(claude.warning, null);
  assert.equal(claude.needs_key_paste, false);
  assert.equal(claude.models.length, 2);
  assert.equal(claude.models[0].price.source, "none");
  assert.equal(claude.models[0].price.input_per_mtok, null);

  const gemini = groups.find((g) => g.id === 30);
  assert.ok(gemini);
  assert.equal(gemini.has_key, true);
  assert.equal(gemini.has_local_secret, false);
  assert.equal(gemini.needs_key_paste, true);
  assert.equal(gemini.warning, MISSING_LOCAL_SECRET_WARNING);
});

test("T181 (4): concorrencia single-flight + regra de abertura (>5 min) e notifyKeyChanged", async () => {
  let nowMs = 1_765_000_000_000;
  let writerCalls = 0;
  const v1 = makeSampleMcpCatalogV1();

  const { ctx, mcpCalls } = createFakeCatalogHost({
    onMcpCall: async ({ id }) => {
      await new Promise((r) => setTimeout(r, 25));
      return {
        status: 200,
        body: JSON.stringify({
          jsonrpc: "2.0",
          id,
          result: { structuredContent: v1 },
        }),
      };
    },
  });

  const service = createModelCatalogService(ctx, {
    getToken: () => "session_t181",
    storage: createMemoryStorage(),
    now: () => nowMs,
    targetWriter: async () => {
      writerCalls += 1;
      return { piWritten: true, gooseWritten: true };
    },
  });

  const concurrent = await Promise.all(
    Array.from({ length: 6 }, () => service.sync({ force: true, reason: "manual" }))
  );
  assert.equal(mcpCalls.length, 1);
  assert.equal(writerCalls, 1);
  for (const r of concurrent) {
    assert.equal(r.status, "updated");
    assert.equal(r.snapshot?.hash, v1.hash);
  }

  nowMs += 2 * 60 * 1000;
  const freshRes = await service.sync({ force: false, reason: "open" });
  assert.equal(freshRes.status, "fresh");
  assert.equal(mcpCalls.length, 1);

  nowMs += CATALOG_STALE_MS;
  await service.sync({ force: false, reason: "open" });
  assert.equal(mcpCalls.length, 2);
  assert.equal(mcpCalls[1].args?.query?.if_none_match, v1.hash);

  await service.notifyKeyChanged();
  assert.equal(mcpCalls.length, 3);
  assert.equal(mcpCalls[2].args?.query?.if_none_match, undefined);
});

test("T181 (5): fixture real VERDADE_POR_GRUPO.json (5 grupos, contagens exatas e seletores publicos)", async () => {
  const truthPath = "/Users/heltonfraga/.buzz/PLANS/pi-auditoria/verdade-grupos/VERDADE_POR_GRUPO.json";
  let truthData;
  if (fs.existsSync(truthPath)) {
    truthData = JSON.parse(fs.readFileSync(truthPath, "utf8"));
  } else {
    truthData = {
      "Grok(25)": { provider_local: "nexusmind_grok", ids: Array.from({ length: 25 }, (_, i) => `grok-m-${i + 1}`) },
      "Saldo Claude(16)": { provider_local: "nexusmind_anthropic", ids: Array.from({ length: 18 }, (_, i) => `claude-m-${i + 1}`) },
      "Antigravity-Saldo(24)": { provider_local: "nexusmind_antigravity", ids: Array.from({ length: 66 }, (_, i) => `ag-m-${i + 1}`) },
      "Saldo OpenAI(17)": { provider_local: "nexusmind_openai", ids: Array.from({ length: 51 }, (_, i) => `openai-m-${i + 1}`) },
      "Gemini-Saldo(30)": { provider_local: null, ids: Array.from({ length: 51 }, (_, i) => `gemini-m-${i + 1}`) },
    };
  }

  const rawEntries = Object.entries(truthData);
  assert.equal(rawEntries.length, 5);

  const parseGroupId = (label) => {
    const m = /\((\d+)\)$/.exec(label);
    return m ? Number(m[1]) : 0;
  };
  const inferPlatform = (label) => {
    const low = label.toLowerCase();
    if (low.includes("claude")) return "anthropic";
    if (low.includes("gemini")) return "gemini";
    if (low.includes("antigravity")) return "antigravity";
    return "openai";
  };

  const mcpPayload = {
    generated_at: "2026-12-09T14:15:00Z",
    keys: rawEntries.map(([label], idx) => ({
      id: idx + 1,
      name: `Chave ${label}`,
      status: "active",
      key_hint: "mask-***",
      group_id: parseGroupId(label),
      expires_at: null,
    })),
    groups: rawEntries.map(([label, info]) => {
      const gid = parseGroupId(label);
      const modelIds = Array.isArray(info.ids) ? info.ids : [];
      return {
        id: gid,
        provider_id: info.provider_local || undefined,
        name: label.replace(/\(\d+\)$/, ""),
        platform: inferPlatform(label),
        rate_multiplier: 1.0,
        has_key: true,
        accounts: { active: 1, rate_limited: 0, error: 0 },
        models: modelIds.map((mid) => ({
          id: mid,
          price: {
            input_per_mtok: 1.5,
            output_per_mtok: 6.0,
            cache_read_per_mtok: null,
            cache_write_per_mtok: null,
            source: "litellm",
            effective_multiplier: 1.0,
          },
          context_window: 128000,
          max_output: 16384,
          input: ["text"],
          reasoning: false,
          available: true,
        })),
      };
    }),
  };

  const localKeys = {};
  for (const [label, info] of rawEntries) {
    if (info.provider_local) {
      localKeys[info.provider_local] = `local-fixture-${parseGroupId(label)}`;
    }
  }

  const snap = normalizeMcpCatalogPayload(mcpPayload, { localKeys });
  setActiveCatalogSnapshot(snap);

  const allGroups = groupsWithModels();
  assert.equal(allGroups.length, 5);

  const expectedCounts = { 25: 25, 16: 18, 24: 66, 17: 51, 30: 51 };
  for (const [gidStr, count] of Object.entries(expectedCounts)) {
    const gid = Number(gidStr);
    const list = modelsByGroup(gid);
    assert.equal(list.length, count, `grupo ${gid} deve ter exatamente ${count} modelos`);
  }

  const geminiGroup = allGroups.find((g) => g.id === 30);
  assert.ok(geminiGroup);
  assert.equal(geminiGroup.has_local_secret, false);
  assert.equal(geminiGroup.needs_key_paste, true);
  assert.equal(geminiGroup.warning, MISSING_LOCAL_SECRET_WARNING);

  const firstGrokModel = modelsByGroup(25)[0].id;
  const p = priceOf(firstGrokModel, 25);
  assert.ok(p);
  assert.equal(p.input_per_mtok, 1.5);
  assert.equal(p.output_per_mtok, 6.0);
  assert.equal(p.source, "litellm");
});

test("T181 (6): Overview (loadOverviewData) consome o catalogo vivo via groupsWithModels()", async () => {
  const v1 = makeSampleMcpCatalogV1();
  const snap = normalizeMcpCatalogPayload(v1, {
    localKeys: { nexusmind_anthropic: "local-ant-fixture" },
  });

  const ctx = {
    host: {
      request: async (req) => {
        if (req.url === NEXUSMIND_MCP_API_URL) {
          const parsed = JSON.parse(String(req.body || "{}"));
          const name = parsed?.params?.name;
          if (name === "user_get_profile") {
            return {
              status: 200,
              body: JSON.stringify({
                jsonrpc: "2.0",
                id: parsed.id,
                result: { structuredContent: { id: 1, username: "helton", balance: 42.5 } },
              }),
            };
          }
          if (name === "user_get_dashboard_stats") {
            return {
              status: 200,
              body: JSON.stringify({
                jsonrpc: "2.0",
                id: parsed.id,
                result: {
                  structuredContent: {
                    today_requests: 10,
                    today_actual_cost: 1.25,
                    total_requests: 100,
                    total_actual_cost: 12.5,
                  },
                },
              }),
            };
          }
          if (name === "user_get_usage_trend") {
            return {
              status: 200,
              body: JSON.stringify({
                jsonrpc: "2.0",
                id: parsed.id,
                result: { structuredContent: { trend: [] } },
              }),
            };
          }
          if (name === "user_list_usage") {
            return {
              status: 200,
              body: JSON.stringify({
                jsonrpc: "2.0",
                id: parsed.id,
                result: {
                  structuredContent: {
                    items: [
                      { model: "claude-sonnet-4-6", actual_cost: 0.75, input_tokens: 1000, output_tokens: 500 },
                    ],
                  },
                },
              }),
            };
          }
          if (name === "user_list_api_keys") {
            return {
              status: 200,
              body: JSON.stringify({
                jsonrpc: "2.0",
                id: parsed.id,
                result: { structuredContent: { items: [] } },
              }),
            };
          }
          if (name === "user_list_groups") {
            return {
              status: 200,
              body: JSON.stringify({
                jsonrpc: "2.0",
                id: parsed.id,
                result: { structuredContent: [] },
              }),
            };
          }
        }
        return { status: 404, body: "{}" };
      },
    },
  };

  const overview = await loadOverviewData(ctx, {
    token: "mcp_at_session_t181",
    catalogSnapshot: snap,
    storage: createMemoryStorage(),
  });

  assert.equal(overview.balance.status, "live");
  assert.equal(overview.balance.data?.balanceUsd, 42.5);
  assert.equal(overview.money.status, "live");
  assert.ok(overview.money.data?.groups.some((row) => row.name === "Saldo Claude"));
  assert.ok(overview.money.data?.groups.some((row) => row.name === "Gemini-Saldo"));
});

test("T181 GUARDA ESTATICA: re-exports, aviso de reinicio do Pi e zero segredos vazados", () => {
  const indexSrc = fs.readFileSync(path.resolve("src/index.tsx"), "utf8");
  const catalogSrc = fs.readFileSync(path.resolve("src/services/model-catalog.ts"), "utf8");

  assert.ok(indexSrc.includes("groupsWithModels"));
  assert.ok(indexSrc.includes("modelsByGroup"));
  assert.ok(indexSrc.includes("priceOf"));
  assert.ok(indexSrc.includes("MISSING_LOCAL_SECRET_WARNING"));
  assert.ok(catalogSrc.includes("as mudanças nos modelos entram em vigor depois de reiniciar o Buzz"));
  assert.ok(catalogSrc.includes("chave sem segredo neste computador"));
  assert.ok(!catalogSrc.includes("console.log("));
});
