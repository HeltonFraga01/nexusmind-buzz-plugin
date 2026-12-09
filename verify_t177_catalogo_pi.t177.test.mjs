import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  buildAccountGroupsFromApi,
  getGroupCatalog,
  buildPiCatalog,
  buildGooseProviderConfigs,
  resolvePiApiAndBaseUrl,
  buildRealPiCatalogModel,
  buildVirtualTierEntries,
  selectTopGooseModelsByGroup,
  GOOSE_MAX_MODELS_PER_GROUP,
  CATALOG_SCHEMA_VERSION,
  LOCAL_ROUTER_PROVIDER_ID,
  LOCAL_ROUTER_DEFAULT_BASE_URL,
  getModelGroups,
} from "./plugin.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const ACCOUNT_GROUPS_5 = [
  { id: 30, name: "Gemini-Saldo", platform: "gemini", rate_multiplier: 1, status: "active" },
  { id: 25, name: "Grok", platform: "grok", rate_multiplier: 1, status: "active" },
  { id: 16, name: "Saldo Claude", platform: "anthropic", rate_multiplier: 1, status: "active" },
  { id: 24, name: "Antigravity-Saldo", platform: "antigravity", rate_multiplier: 1, status: "active" },
  { id: 17, name: "Saldo OpenAI", platform: "openai", rate_multiplier: 1, status: "active" },
];

const PUBLIC_EXTRA_GROUPS = [
  { id: 91, name: "Gratuito", platform: "openai", rate_multiplier: 0, status: "active" },
  { id: 92, name: "testeOmni", platform: "openai", rate_multiplier: 1, status: "active" },
  { id: 93, name: "OpenCode", platform: "openai", rate_multiplier: 1, status: "active" },
];

const ACCOUNT_KEYS_5 = [
  { id: 1, name: "k-gemini", key: "sk-key-gemini-1234567890", status: "active", group_id: 30, group: ACCOUNT_GROUPS_5[0] },
  { id: 2, name: "k-grok", key: "sk-key-grok-1234567890", status: "active", group_id: 25, group: ACCOUNT_GROUPS_5[1] },
  { id: 3, name: "k-claude", key: "sk-key-claude-1234567890", status: "active", group_id: 16, group: ACCOUNT_GROUPS_5[2] },
  { id: 4, name: "k-anti", key: "sk-key-antigravity-1234567890", status: "active", group_id: 24, group: ACCOUNT_GROUPS_5[3] },
  { id: 5, name: "k-openai", key: "sk-key-openai-1234567890", status: "active", group_id: 17, group: ACCOUNT_GROUPS_5[4] },
];

const COUNTS = {
  nexusmind_gemini: 51,
  nexusmind_grok: 25,
  nexusmind_anthropic: 18,
  nexusmind_antigravity: 66,
  nexusmind_openai: 51,
};

function makeModelsForPrefix(prefix, count) {
  return Array.from({ length: count }, (_, i) => ({
    id: `${prefix}-m-${String(i + 1).padStart(2, "0")}`,
    object: "model",
  }));
}

test("T177: causa raiz reproduzida (filtro validatedLowerSet + heurística) vs getGroupCatalog preservando 51/25/18/66/51 sem mistura", async () => {
  // 1. Reproduz o bug antigo: se apenas 1 modelo foi validado no eval, o filtro antigo derruba
  //    os 18 modelos do Anthropic e cai no fallback de 1 default_model; e a heurística getModelGroups
  //    mistura claude-sonnet-4-6 nos dois grupos (anthropic + antigravity).
  const legacyValidated = new Set(["gpt-5.4"]);
  const anthropicRaw = makeModelsForPrefix("claude", 18);
  const legacyFiltered = anthropicRaw.filter((m) => legacyValidated.has(m.id.toLowerCase()));
  assert.equal(legacyFiltered.length, 0, "Bug reproduzido: filtro antigo zerava grupo e caia no fallback de 1 modelo");
  assert.ok(
    getModelGroups({ id: "claude-sonnet-4-6" }).includes("nexusmind_antigravity"),
    "Bug reproduzido: heuristica antiga misturava modelos entre grupos"
  );

  // 2. Com T177: onlyKeyedGroups exclui grupos públicos (Gratuito, testeOmni, OpenCode)
  const groups = buildAccountGroupsFromApi({
    groups: [...ACCOUNT_GROUPS_5, ...PUBLIC_EXTRA_GROUPS],
    keys: ACCOUNT_KEYS_5,
    onlyKeyedGroups: true,
  });
  assert.equal(groups.length, 5);
  assert.ok(!groups.some((g) => ["Gratuito", "testeOmni", "OpenCode"].includes(g.groupName)));

  const modelsByKey = {
    "Bearer sk-key-gemini-1234567890": makeModelsForPrefix("gemini", 51),
    "Bearer sk-key-grok-1234567890": [
      { id: "grok-m-01", supportsReasoningEffort: true, reasoningEfforts: ["low", "high"] },
      ...makeModelsForPrefix("grok", 24).map((m, idx) => ({ id: `grok-m-${String(idx + 2).padStart(2, "0")}` })),
    ],
    "Bearer sk-key-claude-1234567890": makeModelsForPrefix("claude", 18),
    "Bearer sk-key-antigravity-1234567890": makeModelsForPrefix("antigravity", 66),
    "Bearer sk-key-openai-1234567890": makeModelsForPrefix("openai", 51),
  };

  const mockCtx = {
    host: {
      request: async ({ headers }) => {
        const list = modelsByKey[headers.Authorization] || [];
        return { status: 200, body: JSON.stringify({ object: "list", data: list }) };
      },
    },
  };

  const res = await getGroupCatalog(mockCtx, {
    groups,
    includeRouter: true,
    controlPlane: {
      tierFallbackGroups: {
        "group/frontier": [{ provider: "nexusmind_anthropic", model: "claude-m-01" }],
      },
    },
  });

  assert.equal(res.warnings.length, 0);
  assert.equal(res.catalog.version, CATALOG_SCHEMA_VERSION);

  const byId = Object.fromEntries(res.catalog.providers.map((p) => [p.id, p]));
  for (const [pid, expected] of Object.entries(COUNTS)) {
    assert.equal(byId[pid].models.length, expected, `${pid} deve ter ${expected} modelos`);
  }

  // APIs e baseUrls conforme contrato v1.1 (Pi 1.8.0 + gateway.go)
  const gw = byId.nexusmind_anthropic.baseUrl;
  assert.equal(byId.nexusmind_anthropic.api, "anthropic-messages");
  assert.ok(gw.endsWith("api.nexusmind.digital"));
  assert.equal(byId.nexusmind_openai.api, "openai-responses");
  assert.equal(byId.nexusmind_openai.baseUrl, `${gw}/v1`);
  assert.equal(byId.nexusmind_gemini.api, "google-generative-ai");
  assert.equal(byId.nexusmind_gemini.baseUrl, `${gw}/v1beta`);
  assert.equal(byId.nexusmind_antigravity.api, "google-generative-ai");
  assert.equal(byId.nexusmind_antigravity.baseUrl, `${gw}/antigravity/v1beta`);
  assert.equal(byId.nexusmind_grok.api, "openai-completions");
  assert.equal(byId.nexusmind_grok.baseUrl, `${gw}/v1`);

  // Metadados reais do Grok preservados em thinkingLevelMap, sem inventar cost
  const grokFirst = byId.nexusmind_grok.models[0];
  assert.equal(grokFirst.reasoning, true);
  assert.deepEqual(grokFirst.thinkingLevelMap, { minimal: null, low: "low", medium: null, high: "high" });
  assert.equal(grokFirst.type, "chat");
  assert.ok(grokFirst.contextWindow > 0);
  assert.equal("cost" in grokFirst, false);

  // Roteador local mostra o modelo real por trás do tier
  const routerProv = byId[LOCAL_ROUTER_PROVIDER_ID];
  assert.ok(routerProv);
  assert.equal(routerProv.baseUrl, LOCAL_ROUTER_DEFAULT_BASE_URL);
  const frontierTier = routerProv.models.find((m) => m.id === "tier/frontier");
  assert.equal(frontierTier.name, "tier/frontier (claude-m-01)");

  // Zero credenciais em catalog.json
  const serialized = JSON.stringify(res.catalog);
  assert.ok(!serialized.includes("sk-key-"));

  // Paridade Goose sem teto de 40 modelos
  assert.equal(GOOSE_MAX_MODELS_PER_GROUP, null);
  const gooseConfigs = buildGooseProviderConfigs(res.catalog);
  assert.equal(gooseConfigs.nexusmind_antigravity.models.length, 66);
  assert.equal(gooseConfigs.nexusmind_gemini.models.length, 51);
  assert.equal(gooseConfigs.nexusmind_openai.models.length, 51);

  const selectedGoose = selectTopGooseModelsByGroup({ groupModelsMap: res.modelsByProvider });
  assert.equal(selectedGoose.nexusmind_antigravity.length, 66);
});

test("T177: grupo com chave ativa mas sem segredo local (ex: MCP mascarado) emite aviso explicito em vez de 0 silencioso", async () => {
  const maskedKeys = ACCOUNT_KEYS_5.map((k) =>
    k.group_id === 30 ? { ...k, key: "sk-***masked***" } : k
  );
  const groups = buildAccountGroupsFromApi({
    groups: ACCOUNT_GROUPS_5,
    keys: maskedKeys,
    onlyKeyedGroups: true,
  });

  const mockCtx = {
    host: {
      request: async () => ({ status: 200, body: JSON.stringify({ data: [{ id: "m-1" }] }) }),
    },
  };

  const res = await getGroupCatalog(mockCtx, { groups });
  const gemWarn = res.warnings.find((w) => w.providerId === "nexusmind_gemini");
  assert.ok(gemWarn, "Deve emitir aviso para Gemini-Saldo sem segredo local");
  assert.equal(gemWarn.code, "missing_local_secret");
  assert.equal(gemWarn.message, "chave Gemini-Saldo sem segredo neste computador");
});

test("T177: resolvePiApiAndBaseUrl e buildRealPiCatalogModel seguem contrato Pi 1.8.0 v1.1", () => {
  const origin = resolvePiApiAndBaseUrl("anthropic", "nexusmind_anthropic").baseUrl;
  assert.equal(resolvePiApiAndBaseUrl("anthropic", "nexusmind_anthropic").api, "anthropic-messages");
  assert.deepEqual(resolvePiApiAndBaseUrl("responses", "nexusmind_responses"), {
    api: "openai-responses",
    baseUrl: `${origin}/v1`,
  });
  assert.deepEqual(resolvePiApiAndBaseUrl("gemini", "nexusmind_gemini"), {
    api: "google-generative-ai",
    baseUrl: `${origin}/v1beta`,
  });

  const priced = buildRealPiCatalogModel(
    { id: "claude-sonnet-4-6" },
    {
      pricing: {
        input_price: 0.000003,
        output_price: 0.000015,
        image_input_price: 0.000003,
      },
      rateMultiplier: 1.0,
      ensureChatLimits: false,
    }
  );
  assert.equal(priced.cost.input, 3);
  assert.equal(priced.cost.output, 15);
  assert.deepEqual(priced.input, ["text", "image"]);
  assert.equal("contextWindow" in priced, false);

  const tiers = buildVirtualTierEntries(null, {
    manualTierLadders: {
      "group/fast": [{ provider: "nexusmind_gemini", model: "gemini-2.5-flash" }],
    },
  });
  const fast = tiers.find((t) => t.id === "tier/fast");
  assert.equal(fast.underlyingModel, "gemini-2.5-flash");
});

test("T177 GUARDA ESTÁTICA: zero openai-compatible em pi-catalog.ts e account-groups.ts", () => {
  for (const rel of ["src/services/pi-catalog.ts", "src/services/account-groups.ts"]) {
    const content = fs.readFileSync(path.join(__dirname, rel), "utf-8");
    assert.ok(!content.includes("openai-compatible"), `${rel} nao pode usar api invalida openai-compatible`);
  }
});
