import test from "node:test";
import assert from "node:assert/strict";
import { cp, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { registerHooks } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = resolve(__dirname, "../..");
const PI_PACKAGE_SRC = join(REPO_ROOT, "pi-package");
const V1_FIXTURE_PATH = join(REPO_ROOT, "tests/fixtures/pi-catalog.t176.json");
const GATEWAY_BASE = "https://gateway.example.test";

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

function isProvider(provider) {
  return (
    typeof provider?.id === "string" &&
    typeof provider.name === "string" &&
    Boolean(provider.auth?.apiKey || provider.auth?.oauth) &&
    typeof provider.getModels === "function"
  );
}

async function loadBuzzPackage(root) {
  ensureHostPackageHooks();
  const manifest = JSON.parse(await readFile(join(root, "package.json"), "utf8"));
  const entries = manifest.pi?.durable ?? [];
  const providers = [];
  for (const entry of entries) {
    const mod = await import(pathToFileURL(join(root, entry)).href);
    const result = (await mod.default()) ?? {};
    const added = result.providers ?? [];
    if (!Array.isArray(added) || !added.every(isProvider)) {
      throw new Error(`${entry}: providers must be a list of Pi providers`);
    }
    const empty = added.find((p) => !p.getModels().length);
    if (empty) {
      throw new Error(`Provider ${empty.id} lists no models`);
    }
    providers.push(...added);
  }
  return { manifest, providers };
}

async function withTempPackageDir(catalogContent, fn) {
  const base = await mkdtemp(join(tmpdir(), "nexusmind-t176b-"));
  const pkgDir = join(base, "pi-package");
  const prevPiDir = process.env.PI_CODING_AGENT_DIR;
  process.env.PI_CODING_AGENT_DIR = join(base, "pi-agent");
  try {
    await cp(PI_PACKAGE_SRC, pkgDir, { recursive: true });
    if (catalogContent !== null) {
      const raw = typeof catalogContent === "string" ? catalogContent : JSON.stringify(catalogContent, null, 2);
      await writeFile(join(pkgDir, "catalog.json"), raw, "utf8");
    }
    return await fn(pkgDir, base);
  } finally {
    if (prevPiDir === undefined) delete process.env.PI_CODING_AGENT_DIR;
    else process.env.PI_CODING_AGENT_DIR = prevPiDir;
    await rm(base, { recursive: true, force: true });
  }
}

async function captureRequestUrlForModel(collection, model, fakeCred) {
  const captured = [];
  const origFetch = globalThis.fetch;
  globalThis.fetch = async (input, init) => {
    const url = typeof input === "string" ? input : input instanceof URL ? input.href : input?.url;
    captured.push({ url: String(url), headers: init?.headers });
    return new Response(
      JSON.stringify({ error: { message: "offline-test-intercept" } }),
      { status: 500, headers: { "content-type": "application/json" } }
    );
  };
  try {
    const stream = collection.stream(
      model,
      { messages: [{ role: "user", content: "ping", timestamp: Date.now() }] },
      { apiKey: fakeCred, maxTokens: 16 }
    );
    await stream.result().catch(() => {});
  } finally {
    globalThis.fetch = origFetch;
  }
  return captured;
}

test("T176b.1: provedor google-generative-ai carrega no Pi 1.8 e constrói URLs /v1beta e /antigravity/v1beta reais", async () => {
  const catalog = {
    version: "1.1",
    generatedAt: "2026-12-09T15:00:00.000Z",
    source: "t176b-test",
    providers: [
      {
        id: "nexusmind_gemini_saldo",
        name: "NexusMind Gemini Saldo",
        api: "google-generative-ai",
        baseUrl: `${GATEWAY_BASE}/v1beta`,
        authEnvVars: ["NEXUSMIND_GEMINI_SALDO_API_KEY", "NEXUSMIND_API_KEY"],
        models: [
          {
            id: "gemini-2.5-pro",
            name: "Gemini 2.5 Pro",
            type: "chat",
            reasoning: true,
            input: ["text", "image"],
            contextWindow: 1048576,
            maxTokens: 65536,
            cost: { input: 1.25, output: 10, cacheRead: 0.31, cacheWrite: 0 },
          },
        ],
      },
      {
        id: "nexusmind_antigravity_gemini",
        name: "NexusMind Antigravity Gemini",
        api: "google-generative-ai",
        baseUrl: `${GATEWAY_BASE}/antigravity/v1beta`,
        models: [
          {
            id: "gemini-2.5-flash",
            name: "Gemini 2.5 Flash",
            reasoning: true,
            input: ["text", "image"],
            contextWindow: 1048576,
            maxTokens: 65536,
          },
        ],
      },
    ],
  };

  await withTempPackageDir(catalog, async (pkgDir) => {
    const { providers } = await loadBuzzPackage(pkgDir);
    assert.equal(providers.length, 2);

    const { createModels } = await import("@earendil-works/pi-ai");
    const collection = createModels();
    for (const p of providers) {
      assert.equal(isProvider(p), true);
      collection.setProvider(p);
    }

    const gemPro = collection.getModel("nexusmind_gemini_saldo", "gemini-2.5-pro");
    assert.ok(gemPro);
    assert.equal(gemPro.api, "google-generative-ai");
    assert.equal(gemPro.baseUrl, `${GATEWAY_BASE}/v1beta`);

    const gemAnti = collection.getModel("nexusmind_antigravity_gemini", "gemini-2.5-flash");
    assert.ok(gemAnti);
    assert.equal(gemAnti.api, "google-generative-ai");
    assert.equal(gemAnti.baseUrl, `${GATEWAY_BASE}/antigravity/v1beta`);

    const reqsSaldo = await captureRequestUrlForModel(collection, gemPro, "fake-val-1");
    assert.ok(reqsSaldo.length >= 1, "Adaptador google-generative-ai deveria emitir requisição HTTP");
    assert.match(
      reqsSaldo[0].url,
      /^https:\/\/gateway\.example\.test\/v1beta\/models\/gemini-2\.5-pro:streamGenerateContent/,
      `URL inesperada para Gemini-Saldo: ${reqsSaldo[0].url}`
    );

    const reqsAnti = await captureRequestUrlForModel(collection, gemAnti, "fake-val-2");
    assert.ok(reqsAnti.length >= 1, "Adaptador Antigravity Gemini deveria emitir requisição HTTP");
    assert.match(
      reqsAnti[0].url,
      /^https:\/\/gateway\.example\.test\/antigravity\/v1beta\/models\/gemini-2\.5-flash:streamGenerateContent/,
      `URL inesperada para Antigravity Gemini: ${reqsAnti[0].url}`
    );
  });
});

test("T176b.2: provedor misto (Antigravity) com override de api e baseUrl por modelo usa o adaptador certo para cada modelo", async () => {
  const catalog = {
    version: "1.1",
    providers: [
      {
        id: "nexusmind_antigravity_saldo",
        name: "NexusMind Antigravity Saldo",
        api: "google-generative-ai",
        baseUrl: `${GATEWAY_BASE}/antigravity/v1beta`,
        authEnvVars: ["NEXUSMIND_ANTIGRAVITY_SALDO_API_KEY", "NEXUSMIND_API_KEY"],
        models: [
          {
            id: "gemini-2.5-pro",
            name: "Antigravity Gemini 2.5 Pro",
            type: "chat",
            reasoning: true,
            contextWindow: 1048576,
            maxTokens: 65536,
          },
          {
            id: "claude-sonnet-4-6",
            name: "Antigravity Claude Sonnet 4.6",
            type: "chat",
            api: "anthropic-messages",
            baseUrl: `${GATEWAY_BASE}/antigravity`,
            reasoning: true,
            contextWindow: 200000,
            maxTokens: 64000,
          },
        ],
      },
    ],
  };

  await withTempPackageDir(catalog, async (pkgDir) => {
    const { providers } = await loadBuzzPackage(pkgDir);
    assert.equal(providers.length, 1);

    const { createModels } = await import("@earendil-works/pi-ai");
    const collection = createModels();
    collection.setProvider(providers[0]);

    const gem = collection.getModel("nexusmind_antigravity_saldo", "gemini-2.5-pro");
    const claude = collection.getModel("nexusmind_antigravity_saldo", "claude-sonnet-4-6");
    assert.equal(gem.api, "google-generative-ai");
    assert.equal(gem.baseUrl, `${GATEWAY_BASE}/antigravity/v1beta`);
    assert.equal(claude.api, "anthropic-messages");
    assert.equal(claude.baseUrl, `${GATEWAY_BASE}/antigravity`);
    assert.equal(claude.compat?.supportsMessageThreads, false);

    const gemReqs = await captureRequestUrlForModel(collection, gem, "fake-val-3");
    assert.ok(gemReqs.length >= 1);
    assert.match(gemReqs[0].url, /^https:\/\/gateway\.example\.test\/antigravity\/v1beta\/models\/gemini-2\.5-pro:/);

    const claudeReqs = await captureRequestUrlForModel(collection, claude, "fake-val-4");
    assert.ok(claudeReqs.length >= 1);
    assert.match(claudeReqs[0].url, /^https:\/\/gateway\.example\.test\/antigravity\/v1\/messages(\?|$)/);
  });
});

test("T176b.3: filtragem por type mantém apenas chat (ou ausente) e ignora video/image/audio/embedding/classifier", async () => {
  const catalog = {
    version: "1.1",
    providers: [
      {
        id: "nexusmind_multimodal_filter",
        name: "NexusMind Filter",
        api: "google-generative-ai",
        baseUrl: `${GATEWAY_BASE}/v1beta`,
        models: [
          { id: "chat-explicit", name: "Chat Explicit", type: "chat", contextWindow: 128000, maxTokens: 8192 },
          { id: "chat-implicit", name: "Chat Implicit", contextWindow: 128000, maxTokens: 8192 },
          { id: "veo-3", name: "Veo 3", type: "video" },
          { id: "imagen-4", name: "Imagen 4", type: "image" },
          { id: "tts-1", name: "TTS 1", type: "audio" },
          { id: "text-embedding-004", name: "Embedding", type: "embedding" },
          { id: "moderation-1", name: "Classifier", type: "classifier" },
        ],
      },
    ],
  };

  await withTempPackageDir(catalog, async (pkgDir) => {
    const { providers } = await loadBuzzPackage(pkgDir);
    assert.equal(providers.length, 1);
    const ids = providers[0].getModels().map((m) => m.id);
    assert.deepEqual(ids, ["chat-explicit", "chat-implicit"]);
  });

  const onlyVideoCatalog = {
    version: "1.1",
    providers: [
      {
        id: "nexusmind_only_video",
        name: "Only Video",
        api: "google-generative-ai",
        baseUrl: `${GATEWAY_BASE}/v1beta`,
        models: [{ id: "veo-3", name: "Veo 3", type: "video" }],
      },
    ],
  };

  await withTempPackageDir(onlyVideoCatalog, async (pkgDir) => {
    await assert.rejects(() => loadBuzzPackage(pkgDir), /nexusmind_only_video/);
  });

  const badTypeCatalog = {
    version: "1.1",
    providers: [
      {
        id: "nexusmind_bad_type",
        name: "Bad Type",
        api: "google-generative-ai",
        baseUrl: `${GATEWAY_BASE}/v1beta`,
        models: [{ id: "x1", name: "X1", type: "3d-mesh", contextWindow: 1000, maxTokens: 100 }],
      },
    ],
  };

  await withTempPackageDir(badTypeCatalog, async (pkgDir) => {
    await assert.rejects(() => loadBuzzPackage(pkgDir), /nexusmind_bad_type/);
  });
});

test("T176b.4: authEnvVars customizado por grupo e headers são respeitados sem vazar valores", async () => {
  const catalog = {
    version: "1.1",
    providers: [
      {
        id: "nexusmind_gemini_saldo",
        name: "NexusMind Gemini Saldo",
        api: "google-generative-ai",
        baseUrl: `${GATEWAY_BASE}/v1beta`,
        authEnvVars: ["NEXUSMIND_GEMINI_SALDO_API_KEY", "NEXUSMIND_API_KEY"],
        headers: { "X-NexusMind-Group": "gemini-saldo" },
        models: [
          {
            id: "gemini-2.5-pro",
            name: "Gemini 2.5 Pro",
            contextWindow: 1048576,
            maxTokens: 65536,
            headers: { "X-Model-Hint": "pro" },
          },
        ],
      },
    ],
  };

  await withTempPackageDir(catalog, async (pkgDir) => {
    const { providers } = await loadBuzzPackage(pkgDir);
    const prov = providers[0];
    assert.deepEqual(prov.headers, { "X-NexusMind-Group": "gemini-saldo" });
    assert.deepEqual(prov.getModels()[0].headers, { "X-Model-Hint": "pro" });

    const { createModels } = await import("@earendil-works/pi-ai");
    const collection = createModels();
    collection.setProvider(prov);

    const authGroup = await collection.getAuth("nexusmind_gemini_saldo", {
      env: {
        NEXUSMIND_GEMINI_SALDO_API_KEY: "fake-group-val",
        NEXUSMIND_API_KEY: "fake-fallback-val",
      },
    });
    assert.equal(authGroup?.auth?.apiKey, "fake-group-val");
    assert.equal(authGroup?.source, "NEXUSMIND_GEMINI_SALDO_API_KEY");

    const authFallback = await collection.getAuth("nexusmind_gemini_saldo", {
      env: {
        NEXUSMIND_API_KEY: "fake-fallback-val",
      },
    });
    assert.equal(authFallback?.auth?.apiKey, "fake-fallback-val");
    assert.equal(authFallback?.source, "NEXUSMIND_API_KEY");

    const authNone = await collection.getAuth("nexusmind_gemini_saldo", { env: {} });
    assert.equal(authNone, undefined);
  });
});

test("T176b.5: thinkingLevelMap tem precedência sobre thinkingLevels; compat faz merge; promptCache e inputLimits passam intactos", async () => {
  const catalog = {
    version: "1.1",
    providers: [
      {
        id: "nexusmind_advanced",
        name: "NexusMind Advanced",
        api: "openai-completions",
        baseUrl: `${GATEWAY_BASE}/v1`,
        models: [
          {
            id: "reasoning-custom",
            name: "Reasoning Custom",
            reasoning: true,
            contextWindow: 256000,
            maxTokens: 32768,
            thinkingLevels: ["low"],
            thinkingLevelMap: {
              minimal: null,
              low: "low",
              medium: "medium",
              high: "high",
              max: "max",
            },
            compat: {
              supportsDeveloperRole: true,
            },
            promptCache: {
              minTokens: 1024,
              retention: "ephemeral",
            },
            inputLimits: {
              maxImages: 16,
              maxImageBytes: 20971520,
            },
          },
        ],
      },
    ],
  };

  await withTempPackageDir(catalog, async (pkgDir) => {
    const { providers } = await loadBuzzPackage(pkgDir);
    const { createModels, getSupportedThinkingLevels } = await import("@earendil-works/pi-ai");
    const collection = createModels();
    collection.setProvider(providers[0]);

    const model = collection.getModel("nexusmind_advanced", "reasoning-custom");
    assert.ok(model);

    assert.deepEqual(getSupportedThinkingLevels(model), ["off", "low", "medium", "high", "max"]);
    assert.equal(model.compat?.supportsStore, false);
    assert.equal(model.compat?.supportsUsageInStreaming, true);
    assert.equal(model.compat?.supportsDeveloperRole, true);
    assert.deepEqual(model.promptCache, { minTokens: 1024, retention: "ephemeral" });
    assert.deepEqual(model.inputLimits, { maxImages: 16, maxImageBytes: 20971520 });
  });
});

test("T176b.6: catálogo v1 do T176 continua carregando sem regressão no durable.mjs v1.1", async () => {
  const v1Fixture = JSON.parse(await readFile(V1_FIXTURE_PATH, "utf8"));
  assert.equal(v1Fixture.version, 1);

  await withTempPackageDir(v1Fixture, async (pkgDir) => {
    const { providers } = await loadBuzzPackage(pkgDir);
    assert.equal(providers.length, v1Fixture.providers.length);
    for (const expected of v1Fixture.providers) {
      const actual = providers.find((p) => p.id === expected.id);
      assert.ok(actual);
      assert.equal(actual.getModels().length, expected.models.length);
    }
  });
});
