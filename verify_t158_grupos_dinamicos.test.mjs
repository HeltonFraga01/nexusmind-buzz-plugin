import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  buildAccountGroupsFromApi,
  buildDynamicSyncProviders,
  formatRateMultiplier,
  getOfflineFallbackGroups,
  getPlatformPresentation,
  loadAccountGroups,
  accountGroupsToMap,
  inferCanonicalGroupForModel,
} from "./plugin.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const FIVE_GROUPS_FIXTURE = [
  {
    id: 1,
    name: "Saldo OpenAI",
    description: "Grupo OpenAI principal",
    platform: "openai",
    rate_multiplier: 1.0,
    status: "active",
    subscription_type: "standard",
    is_exclusive: false,
  },
  {
    id: 2,
    name: "Saldo Claude",
    description: "Grupo Anthropic Claude",
    platform: "anthropic",
    rate_multiplier: 1.0,
    status: "active",
    subscription_type: "standard",
    is_exclusive: false,
  },
  {
    id: 3,
    name: "Antigravity-Saldo",
    description: "Grupo Antigravity",
    platform: "antigravity",
    rate_multiplier: 1.0,
    status: "active",
    subscription_type: "standard",
    is_exclusive: false,
  },
  {
    id: 4,
    name: "Grok",
    description: "Grupo xAI Grok",
    platform: "grok",
    rate_multiplier: 1.0,
    status: "active",
    subscription_type: "standard",
    is_exclusive: false,
  },
  {
    id: 5,
    name: "Gemini-Saldo",
    description: "Grupo Gemini com saldo 1x",
    platform: "gemini",
    rate_multiplier: 1.0,
    status: "active",
    subscription_type: "standard",
    is_exclusive: false,
  },
];

const FIVE_KEYS_FIXTURE = [
  { id: 101, name: "OpenAI", key: "sk-openai-fixture", status: "active", group_id: 1, group: FIVE_GROUPS_FIXTURE[0] },
  { id: 102, name: "Claude", key: "sk-claude-fixture", status: "active", group_id: 2, group: FIVE_GROUPS_FIXTURE[1] },
  { id: 103, name: "Antigravity", key: "sk-antigravity-fixture", status: "active", group_id: 3, group: FIVE_GROUPS_FIXTURE[2] },
  { id: 104, name: "Grok", key: "sk-grok-fixture", status: "active", group_id: 4, group: FIVE_GROUPS_FIXTURE[3] },
  { id: 105, name: "Gemini", key: "sk-gemini-fixture", status: "active", group_id: 5, group: FIVE_GROUPS_FIXTURE[4] },
];

test("T158: fixture com 5 grupos da conta gera 5 grupos dinamicos incluindo Gemini-Saldo 1x", () => {
  const groups = buildAccountGroupsFromApi({
    groups: FIVE_GROUPS_FIXTURE,
    keys: FIVE_KEYS_FIXTURE,
    rates: { "5": 1.0 },
  });

  assert.equal(groups.length, 5, "Deve gerar exatamente 5 grupos/abas");
  const ids = groups.map((g) => g.id);
  assert.deepEqual(
    ids,
    [
      "nexusmind_openai",
      "nexusmind_anthropic",
      "nexusmind_antigravity",
      "nexusmind_grok",
      "nexusmind_gemini",
    ]
  );

  const gemini = groups.find((g) => g.id === "nexusmind_gemini");
  assert.ok(gemini, "Grupo nexusmind_gemini deve existir");
  assert.equal(gemini.groupName, "Gemini-Saldo");
  assert.equal(gemini.platformKey, "gemini");
  assert.equal(gemini.rateMultiplier, 1);
  assert.equal(formatRateMultiplier(gemini.rateMultiplier), "1x");
  assert.equal(gemini.enabled, true);
  assert.equal(gemini.hasActiveKey, true);
  assert.equal(gemini.activeKeyName, "Gemini");
  assert.equal(gemini.defaultKey, "sk-gemini-fixture");
  assert.equal(gemini.engine, "openai");
  assert.equal(gemini.piApi, "google-generative-ai");
  assert.equal(gemini.apiKeyEnv, "GEMINI_API_KEY");
  assert.ok(gemini.baseUrl.endsWith("/v1"), `baseUrl deve terminar em /v1, obtido: ${gemini.baseUrl}`);
  assert.ok(gemini.nativeBaseUrl && gemini.nativeBaseUrl.endsWith("/v1beta"), "nativeBaseUrl deve expor /v1beta");
  assert.equal(gemini.isGenericPlatform, false);
  assert.equal(gemini.isOfflineFallback, false);
});

test("T158: grupo novo desconhecido aparece como generico usando tokens do host Buzz", () => {
  const groups = buildAccountGroupsFromApi({
    groups: [
      ...FIVE_GROUPS_FIXTURE,
      {
        id: 99,
        name: "DeepSeek-Saldo",
        description: "Grupo novo de terceiros",
        platform: "deepseek",
        rate_multiplier: 0.5,
        status: "active",
      },
    ],
    keys: [
      ...FIVE_KEYS_FIXTURE,
      { id: 199, name: "DeepSeek", key: "sk-deepseek-fixture", status: "active", group_id: 99 },
    ],
  });

  assert.equal(groups.length, 6, "Deve incluir o 6o grupo novo sem lista hardcoded");
  const deepseek = groups.find((g) => g.groupName === "DeepSeek-Saldo");
  assert.ok(deepseek, "Grupo novo DeepSeek-Saldo deve aparecer");
  assert.equal(deepseek.id, "nexusmind_deepseek_saldo");
  assert.equal(deepseek.isGenericPlatform, true);
  assert.equal(deepseek.logoKey, "generic");
  assert.equal(deepseek.enabled, true);
  assert.equal(deepseek.rateMultiplier, 0.5);
  assert.ok(deepseek.accentToken.startsWith("var(--"), "accentToken deve usar token CSS do host");
  assert.ok(!/#[0-9a-fA-F]{3,8}/.test(deepseek.accentToken), "accentToken nao pode conter hex");
});

test("T158: grupo sem chave ativa aparece desativado com motivo explicito", () => {
  const groups = buildAccountGroupsFromApi({
    groups: FIVE_GROUPS_FIXTURE,
    keys: FIVE_KEYS_FIXTURE.filter((k) => k.group_id !== 5),
  });

  const gemini = groups.find((g) => g.id === "nexusmind_gemini");
  assert.ok(gemini);
  assert.equal(gemini.hasActiveKey, false);
  assert.equal(gemini.enabled, false);
  assert.ok(typeof gemini.disabledReason === "string" && gemini.disabledReason.length > 0, "Deve informar motivo de desativacao");
});

test("T158: loadAccountGroups retorna ResourceState honesto (live -> stale -> error) via /groups/available + /keys + /groups/rates", async () => {
  const mem = new Map();
  const storage = {
    getItem: (k) => (mem.has(k) ? mem.get(k) : null),
    setItem: (k, v) => {
      mem.set(k, String(v));
    },
    removeItem: (k) => {
      mem.delete(k);
    },
  };

  const liveCtx = {
    host: {
      request: async ({ url }) => {
        if (url.includes("/groups/available")) {
          return { status: 200, body: JSON.stringify({ code: 0, data: FIVE_GROUPS_FIXTURE }) };
        }
        if (url.includes("/keys")) {
          return { status: 200, body: JSON.stringify({ code: 0, data: { items: FIVE_KEYS_FIXTURE, total: 5 } }) };
        }
        if (url.includes("/groups/rates")) {
          return { status: 200, body: JSON.stringify({ code: 0, data: { "5": 1.0 } }) };
        }
        return { status: 404, body: "{}" };
      },
    },
  };

  const liveRes = await loadAccountGroups(liveCtx, {
    getToken: () => "jwt-fixture",
    storage,
    now: () => new Date("2026-12-08T20:00:00Z"),
  });

  assert.equal(liveRes.status, "live");
  assert.equal(liveRes.source, "rest");
  assert.equal(liveRes.fetched_at, "2026-12-08T20:00:00.000Z");
  assert.equal(liveRes.data?.length, 5);

  const failingCtx = {
    host: {
      request: async () => {
        throw new Error("network down");
      },
    },
  };

  const staleRes = await loadAccountGroups(failingCtx, {
    getToken: () => "jwt-fixture",
    storage,
  });
  assert.equal(staleRes.status, "stale");
  assert.equal(staleRes.data?.length, 5);
  assert.equal(staleRes.fetched_at, "2026-12-08T20:00:00.000Z");

  const emptyStorage = {
    getItem: () => null,
    setItem: () => {},
    removeItem: () => {},
  };
  const errRes = await loadAccountGroups(failingCtx, {
    getToken: () => "jwt-fixture",
    storage: emptyStorage,
  });
  assert.equal(errRes.status, "error");
});

test("T158: fallback offline minimo marca todos os grupos como isOfflineFallback", () => {
  const offline = getOfflineFallbackGroups();
  assert.ok(offline.length >= 4);
  for (const g of offline) {
    assert.equal(g.isOfflineFallback, true);
  }
});

test("T158: buildDynamicSyncProviders gera spec do nexusmind_gemini e inferCanonicalGroupForModel roteia Gemini", () => {
  const groups = buildAccountGroupsFromApi({
    groups: FIVE_GROUPS_FIXTURE,
    keys: FIVE_KEYS_FIXTURE,
  });
  const specs = buildDynamicSyncProviders(groups);
  assert.ok(specs.nexusmind_gemini, "Deve gerar spec para nexusmind_gemini");
  assert.equal(specs.nexusmind_gemini.engine, "openai");
  assert.equal(specs.nexusmind_gemini.pi_api, "google-generative-ai");
  assert.equal(specs.nexusmind_gemini.api_key_env, "GEMINI_API_KEY");
  assert.ok(specs.nexusmind_gemini.base_url.endsWith("/v1"));

  const groupsMap = accountGroupsToMap(groups);
  const routed = inferCanonicalGroupForModel("gemini-2.5-pro", groupsMap);
  assert.equal(routed.id, "nexusmind_gemini");
});

test("T158 GUARDA ESTÁTICA: zero cores hex novas em src/services/account-groups.ts e apresentacao usa tokens --accent-*", () => {
  const src = fs.readFileSync(path.join(__dirname, "src", "services", "account-groups.ts"), "utf-8");
  const hexMatches = src.match(/#[0-9a-fA-F]{3,8}\b/g) || [];
  assert.deepEqual(hexMatches, [], `Encontradas cores hex proibidas em src/services/account-groups.ts: ${hexMatches.join(", ")}`);

  for (const plat of ["openai", "anthropic", "gemini", "antigravity", "grok", "desconhecido"]) {
    const pres = getPlatformPresentation(plat);
    assert.ok(pres.accentToken.includes("--accent-"), `Plataforma ${plat} deve usar token --accent-*: ${pres.accentToken}`);
  }
});
