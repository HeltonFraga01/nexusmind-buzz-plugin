import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { cp, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { registerHooks } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import {
  CATALOG_SCHEMA_VERSION,
  GATEWAY_ANTHROPIC_BASE_URL,
  buildAccountGroupsFromApi,
  buildAuthEnvVars,
  buildGooseProviderConfigs,
  buildRealPiCatalogModel,
  buildThinkingLevelMapFromMetadata,
  classifyModelType,
  getGroupCatalog,
  isChatCatalogModel,
  resolveModelApiOverride,
  resolvePiApiAndBaseUrl,
} from "./plugin.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const PI_PACKAGE_SRC = join(__dirname, "pi-package");
const VERDADE_FIXTURE_PATH = "/Users/heltonfraga/.buzz/PLANS/pi-auditoria/verdade-grupos/VERDADE_POR_GRUPO.json";
const PI_HOST_NODE_MODULES =
  process.env.PI_HOST_NODE_MODULES ||
  "/Users/heltonfraga/.buzz/PLANS/pi-auditoria/pi-host-1.8/node_modules";

const PI_HOST_ANCHOR = pathToFileURL(join(PI_HOST_NODE_MODULES, "_anchor.mjs")).href;

let hooked = false;
function ensureHostPackageHooks() {
  if (hooked) return;
  assert.ok(
    existsSync(join(PI_HOST_NODE_MODULES, "@earendil-works/pi-ai/package.json")),
    `Runtime Pi 1.8 não encontrado em ${PI_HOST_NODE_MODULES}`
  );
  registerHooks({
    resolve(specifier, context, nextResolve) {
      if (specifier.startsWith("@earendil-works/")) {
        return nextResolve(specifier, { ...context, parentURL: PI_HOST_ANCHOR });
      }
      return nextResolve(specifier, context);
    },
  });
  hooked = true;
}

async function loadCatalogIntoDurable(catalogObj) {
  ensureHostPackageHooks();
  const base = await mkdtemp(join(tmpdir(), "nexusmind-t190-"));
  const pkgDir = join(base, "pi-package");
  const prevPiDir = process.env.PI_CODING_AGENT_DIR;
  process.env.PI_CODING_AGENT_DIR = join(base, "pi-agent");
  try {
    await cp(PI_PACKAGE_SRC, pkgDir, { recursive: true });
    await writeFile(join(pkgDir, "catalog.json"), JSON.stringify(catalogObj, null, 2), "utf8");
    const mod = await import(`${pathToFileURL(join(pkgDir, "durable.mjs")).href}?t=${Date.now()}-${Math.random()}`);
    const result = (await mod.default()) ?? {};
    const providers = result.providers ?? [];
    for (const p of providers) {
      assert.ok(p.getModels().length > 0, `Provedor ${p.id} não pode ficar vazio no durable.mjs`);
    }
    return providers;
  } finally {
    if (prevPiDir === undefined) delete process.env.PI_CODING_AGENT_DIR;
    else process.env.PI_CODING_AGENT_DIR = prevPiDir;
    await rm(base, { recursive: true, force: true });
  }
}

const FIVE_GROUPS_VERDADE = [
  { id: 30, name: "Gemini-Saldo", platform: "gemini", rate_multiplier: 1, status: "active" },
  { id: 24, name: "Antigravity-Saldo", platform: "antigravity", rate_multiplier: 1, status: "active" },
  { id: 16, name: "Saldo Claude", platform: "anthropic", rate_multiplier: 1, status: "active" },
  { id: 17, name: "Saldo OpenAI", platform: "openai", rate_multiplier: 1, status: "active" },
  { id: 25, name: "Grok", platform: "grok", rate_multiplier: 1, status: "active" },
];

const FIVE_KEYS_VERDADE = [
  { id: 1, name: "k-gemini", key: "sk-t190-gemini-1234567890", status: "active", group_id: 30, group: FIVE_GROUPS_VERDADE[0] },
  { id: 2, name: "k-anti", key: "sk-t190-anti-1234567890", status: "active", group_id: 24, group: FIVE_GROUPS_VERDADE[1] },
  { id: 3, name: "k-claude", key: "sk-t190-claude-1234567890", status: "active", group_id: 16, group: FIVE_GROUPS_VERDADE[2] },
  { id: 4, name: "k-openai", key: "sk-t190-openai-1234567890", status: "active", group_id: 17, group: FIVE_GROUPS_VERDADE[3] },
  { id: 5, name: "k-grok", key: "sk-t190-grok-1234567890", status: "active", group_id: 25, group: FIVE_GROUPS_VERDADE[4] },
];

test("t190: VERDADE_POR_GRUPO.json gera catalog.json v1.1 (TS e Python) e carrega em pi-package/durable.mjs com APIs, baseUrls, tipos, authEnvVars e paridade Goose", async () => {
  assert.ok(existsSync(VERDADE_FIXTURE_PATH), `Fixture não encontrada: ${VERDADE_FIXTURE_PATH}`);
  const verdade = JSON.parse(await readFile(VERDADE_FIXTURE_PATH, "utf8"));

  const groups = buildAccountGroupsFromApi({
    groups: FIVE_GROUPS_VERDADE,
    keys: FIVE_KEYS_VERDADE,
    onlyKeyedGroups: true,
  });
  assert.equal(groups.length, 5);

  const idsByAuth = {
    "Bearer sk-t190-gemini-1234567890": verdade["Gemini-Saldo(30)"].ids,
    "Bearer sk-t190-anti-1234567890": verdade["Antigravity-Saldo(24)"].ids,
    "Bearer sk-t190-claude-1234567890": verdade["Saldo Claude(16)"].ids,
    "Bearer sk-t190-openai-1234567890": verdade["Saldo OpenAI(17)"].ids,
    "Bearer sk-t190-grok-1234567890": verdade["Grok(25)"].ids,
  };

  const mockCtx = {
    host: {
      request: async ({ headers }) => {
        const list = (idsByAuth[headers.Authorization] || []).map((id) => ({ id, object: "model" }));
        return { status: 200, body: JSON.stringify({ object: "list", data: list }) };
      },
    },
  };

  const res = await getGroupCatalog(mockCtx, {
    groups,
    includeRouter: false,
  });

  assert.equal(res.warnings.length, 0);
  assert.equal(res.catalog.version, "1.1");
  assert.equal(CATALOG_SCHEMA_VERSION, "1.1");

  const origin = GATEWAY_ANTHROPIC_BASE_URL;
  const expectedSpec = {
    nexusmind_gemini: {
      api: "google-generative-ai",
      baseUrl: `${origin}/v1beta`,
      authEnvVars: ["NEXUSMIND_GEMINI_SALDO_API_KEY", "NEXUSMIND_API_KEY"],
      chat: 33,
      nonChat: 18,
    },
    nexusmind_antigravity: {
      api: "google-generative-ai",
      baseUrl: `${origin}/antigravity/v1beta`,
      authEnvVars: ["NEXUSMIND_ANTIGRAVITY_SALDO_API_KEY", "NEXUSMIND_API_KEY"],
      chat: 64,
      nonChat: 2,
    },
    nexusmind_anthropic: {
      api: "anthropic-messages",
      baseUrl: origin,
      authEnvVars: ["NEXUSMIND_SALDO_CLAUDE_API_KEY", "NEXUSMIND_API_KEY"],
      chat: 18,
      nonChat: 0,
    },
    nexusmind_openai: {
      api: "openai-responses",
      baseUrl: `${origin}/v1`,
      authEnvVars: ["NEXUSMIND_SALDO_OPENAI_API_KEY", "NEXUSMIND_API_KEY"],
      chat: 45,
      nonChat: 6,
    },
    nexusmind_grok: {
      api: "openai-completions",
      baseUrl: `${origin}/v1`,
      authEnvVars: ["NEXUSMIND_GROK_API_KEY", "NEXUSMIND_API_KEY"],
      chat: 19,
      nonChat: 6,
    },
  };

  // Carrega catalog.json gerado pelo TS no pi-package/durable.mjs real contra pi-host-1.8
  const loadedProviders = await loadCatalogIntoDurable(res.catalog);
  assert.equal(loadedProviders.length, 5);

  const loadedById = Object.fromEntries(loadedProviders.map((p) => [p.id, p]));
  const catalogById = Object.fromEntries(res.catalog.providers.map((p) => [p.id, p]));
  const gooseConfigs = buildGooseProviderConfigs(res.catalog);

  for (const [pid, exp] of Object.entries(expectedSpec)) {
    const catProv = catalogById[pid];
    assert.ok(catProv, `Provedor ${pid} ausente no catalog.json`);
    assert.equal(catProv.api, exp.api);
    assert.equal(catProv.baseUrl, exp.baseUrl);
    assert.deepEqual(catProv.authEnvVars, exp.authEnvVars);

    const chatModels = catProv.models.filter((m) => isChatCatalogModel(m));
    const nonChatModels = catProv.models.filter((m) => !isChatCatalogModel(m));
    assert.equal(chatModels.length, exp.chat, `${pid}: contagem chat inesperada`);
    assert.equal(nonChatModels.length, exp.nonChat, `${pid}: contagem não-chat inesperada`);

    // durable.mjs deve registrar EXATAMENTE os modelos chat
    const durableModels = loadedById[pid].getModels();
    assert.equal(durableModels.length, exp.chat, `${pid}: durable.mjs deve carregar apenas modelos chat`);
    assert.deepEqual(
      durableModels.map((m) => m.id),
      chatModels.map((m) => m.id)
    );
    assert.ok(durableModels.every((m) => m.api === exp.api && m.baseUrl === exp.baseUrl));

    // Paridade Pi x Goose: exatamente os mesmos modelos chat
    assert.deepEqual(
      gooseConfigs[pid].models.map((m) => m.name),
      durableModels.map((m) => m.id),
      `${pid}: Goose deve ter paridade exata com modelos chat do Pi`
    );
  }

  // Nenhum modelo de VERDADE_POR_GRUPO.json (que só tem IDs, incluindo -low/-medium/-high/-xhigh) pode ganhar thinkingLevelMap inventado
  for (const prov of res.catalog.providers) {
    for (const m of prov.models) {
      assert.equal("thinkingLevelMap" in m, false, `${m.id} não pode ter thinkingLevelMap inventado a partir do ID`);
    }
  }

  // Zero chaves em catalog.json
  assert.ok(!JSON.stringify(res.catalog).includes("sk-t190-"));

  // Gera também pelo gerador Python (scripts/sync_providers.py) e valida carregamento no durable.mjs
  const pyTmp = await mkdtemp(join(tmpdir(), "nexusmind-t190-py-"));
  try {
    const pyScript = `
import json, sys
from pathlib import Path
sys.path.insert(0, ${JSON.stringify(join(__dirname, "scripts"))})
import sync_providers
verdade = json.loads(Path(${JSON.stringify(VERDADE_FIXTURE_PATH)}).read_text(encoding="utf-8"))
payload = {
    "effectiveKeys": {
        "nexusmind_gemini": "sk-py-gemini-1234567890",
        "nexusmind_antigravity": "sk-py-anti-1234567890",
        "nexusmind_anthropic": "sk-py-claude-1234567890",
        "nexusmind_openai": "sk-py-openai-1234567890",
        "nexusmind_grok": "sk-py-grok-1234567890",
    },
    "providers": [
        {"id": "nexusmind_gemini", "groupName": "Gemini-Saldo", "platform": "gemini", "display_name": "NexusMind Gemini-Saldo", "engine": "openai", "api_key_env": "GEMINI_API_KEY"},
        {"id": "nexusmind_antigravity", "groupName": "Antigravity-Saldo", "platform": "antigravity", "display_name": "NexusMind Antigravity-Saldo", "engine": "openai", "api_key_env": "ANTIGRAVITY_API_KEY"},
        {"id": "nexusmind_anthropic", "groupName": "Saldo Claude", "platform": "anthropic", "display_name": "NexusMind Saldo Claude", "engine": "anthropic", "api_key_env": "ANTHROPIC_API_KEY"},
        {"id": "nexusmind_openai", "groupName": "Saldo OpenAI", "platform": "openai", "display_name": "NexusMind Saldo OpenAI", "engine": "openai", "api_key_env": "OPENAI_API_KEY"},
        {"id": "nexusmind_grok", "groupName": "Grok", "platform": "grok", "display_name": "NexusMind Grok", "engine": "openai", "api_key_env": "GROK_API_KEY"},
    ],
    "groupModels": {
        "nexusmind_gemini": verdade["Gemini-Saldo(30)"]["ids"],
        "nexusmind_antigravity": verdade["Antigravity-Saldo(24)"]["ids"],
        "nexusmind_anthropic": verdade["Saldo Claude(16)"]["ids"],
        "nexusmind_openai": verdade["Saldo OpenAI(17)"]["ids"],
        "nexusmind_grok": verdade["Grok(25)"]["ids"],
    },
    "includeRouter": False,
}
res = sync_providers.sync_providers_to_disk(
    payload,
    goose_dir=${JSON.stringify(join(pyTmp, "goose"))},
    secrets_path=${JSON.stringify(join(pyTmp, "secrets.yaml"))},
    pi_dir=${JSON.stringify(join(pyTmp, "pi"))},
    update_keychain=False,
)
print(res["catalog_path"])
`;
    const catalogPath = execFileSync("/usr/local/bin/python3", ["-c", pyScript], { encoding: "utf8" }).trim();
    const pyCatalog = JSON.parse(await readFile(catalogPath, "utf8"));
    const pyLoaded = await loadCatalogIntoDurable(pyCatalog);
    assert.equal(pyLoaded.length, 5);
    const pyById = Object.fromEntries(pyLoaded.map((p) => [p.id, p]));
    for (const [pid, exp] of Object.entries(expectedSpec)) {
      assert.equal(pyById[pid].getModels().length, exp.chat, `Python catalog ${pid} deve ter ${exp.chat} modelos chat no durable.mjs`);
    }
  } finally {
    await rm(pyTmp, { recursive: true, force: true });
  }
});

test("t190: Antigravity-Saldo misto (Gemini + Claude) emite override por modelo e carrega ambos adaptadores no durable.mjs", async () => {
  const groups = buildAccountGroupsFromApi({
    groups: [{ id: 24, name: "Antigravity-Saldo", platform: "antigravity", rate_multiplier: 1, status: "active" }],
    keys: [{ id: 2, name: "k-anti", key: "sk-t190-anti-mixed-12345", status: "active", group_id: 24 }],
    onlyKeyedGroups: true,
  });

  const mockCtx = {
    host: {
      request: async () => ({
        status: 200,
        body: JSON.stringify({
          data: [
            { id: "gemini-2.5-pro" },
            { id: "gemini-3-pro-high" },
            { id: "gemini-3-pro-image" },
            { id: "claude-sonnet-4-6" },
            { id: "claude-opus-4-6-thinking" },
          ],
        }),
      }),
    },
  };

  const res = await getGroupCatalog(mockCtx, { groups, includeRouter: false });
  const prov = res.catalog.providers[0];
  const origin = GATEWAY_ANTHROPIC_BASE_URL;

  assert.equal(prov.api, "google-generative-ai");
  assert.equal(prov.baseUrl, `${origin}/antigravity/v1beta`);

  const claudeModel = prov.models.find((m) => m.id === "claude-sonnet-4-6");
  assert.equal(claudeModel.api, "anthropic-messages");
  assert.equal(claudeModel.baseUrl, `${origin}/antigravity`);

  const gemImage = prov.models.find((m) => m.id === "gemini-3-pro-image");
  assert.equal(gemImage.type, "image");

  // Carrega no durable.mjs e verifica os dois adaptadores no mesmo provedor
  const loaded = await loadCatalogIntoDurable(res.catalog);
  assert.equal(loaded.length, 1);
  const models = loaded[0].getModels();
  assert.equal(models.length, 4); // 5 - 1 image
  const loadedGem = models.find((m) => m.id === "gemini-2.5-pro");
  const loadedClaude = models.find((m) => m.id === "claude-sonnet-4-6");
  assert.equal(loadedGem.api, "google-generative-ai");
  assert.equal(loadedGem.baseUrl, `${origin}/antigravity/v1beta`);
  assert.equal(loadedClaude.api, "anthropic-messages");
  assert.equal(loadedClaude.baseUrl, `${origin}/antigravity`);
});

test("t190: classificação de type, authEnvVars, override e thinkingLevelMap apenas de metadados reais", () => {
  // Classificação de tipos
  assert.equal(classifyModelType("veo-3"), "video");
  assert.equal(classifyModelType("grok-imagine-video-1.5"), "video");
  assert.equal(classifyModelType("grok-imagine"), "image");
  assert.equal(classifyModelType("imagen-4"), "image");
  assert.equal(classifyModelType("gemini-nano-banana-3"), "image");
  assert.equal(classifyModelType("gemini-3.8-flash-tts"), "audio");
  assert.equal(classifyModelType("gemini-3.5-transcribe"), "audio");
  assert.equal(classifyModelType("lyria-3.5"), "audio");
  assert.equal(classifyModelType("nvidia/nemotron-3.5-embed-8b"), "embedding");
  assert.equal(classifyModelType("nvidia/llama-3.1-nemotron-safety-guard-8b-v3"), "classifier");
  assert.equal(classifyModelType("gemini-4-argon-xhigh"), "chat");
  assert.equal(classifyModelType("claude-sonnet-4-6"), "chat");
  assert.equal(classifyModelType("gpt-5.4"), "chat");

  // authEnvVars
  assert.deepEqual(buildAuthEnvVars("Gemini-Saldo"), ["NEXUSMIND_GEMINI_SALDO_API_KEY", "NEXUSMIND_API_KEY"]);
  assert.deepEqual(buildAuthEnvVars("Antigravity-Saldo"), ["NEXUSMIND_ANTIGRAVITY_SALDO_API_KEY", "NEXUSMIND_API_KEY"]);
  assert.deepEqual(buildAuthEnvVars("Saldo Claude"), ["NEXUSMIND_SALDO_CLAUDE_API_KEY", "NEXUSMIND_API_KEY"]);
  assert.deepEqual(buildAuthEnvVars("Saldo OpenAI"), ["NEXUSMIND_SALDO_OPENAI_API_KEY", "NEXUSMIND_API_KEY"]);
  assert.deepEqual(buildAuthEnvVars("Grok"), ["NEXUSMIND_GROK_API_KEY", "NEXUSMIND_API_KEY"]);

  // thinkingLevelMap: nunca por sufixo no ID; apenas por metadado real
  const suffixModel = buildRealPiCatalogModel({ id: "gemini-3-pro-high" }, { platform: "antigravity" });
  assert.equal("thinkingLevelMap" in suffixModel, false);
  assert.equal(buildThinkingLevelMapFromMetadata({ id: "gemini-4-argon-xhigh" }), undefined);

  const realMetaModel = buildRealPiCatalogModel(
    { id: "grok-4.20-reasoning", supportsReasoningEffort: true, reasoningEfforts: ["low", "high"] },
    { platform: "grok" }
  );
  assert.equal(realMetaModel.reasoning, true);
  assert.deepEqual(realMetaModel.thinkingLevelMap, { minimal: null, low: "low", medium: null, high: "high" });

  // Override por modelo apenas em Antigravity
  const origin = GATEWAY_ANTHROPIC_BASE_URL;
  assert.deepEqual(resolveModelApiOverride("claude-opus-4-6", "antigravity"), {
    api: "anthropic-messages",
    baseUrl: `${origin}/antigravity`,
  });
  assert.equal(resolveModelApiOverride("gemini-2.5-pro", "antigravity"), null);
  assert.equal(resolveModelApiOverride("claude-opus-4-6", "anthropic"), null);
  assert.equal(resolvePiApiAndBaseUrl("openai", "nexusmind_openai").api, "openai-responses");
});
