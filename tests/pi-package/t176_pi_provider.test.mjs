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
const FIXTURE_PATH = join(REPO_ROOT, "tests/fixtures/pi-catalog.t176.json");

const PI_HOST_NODE_MODULES =
  process.env.PI_HOST_NODE_MODULES ||
  "/Users/heltonfraga/.buzz/PLANS/pi-auditoria/pi-host-1.8/node_modules";

const PI_HOST_ANCHOR = pathToFileURL(join(PI_HOST_NODE_MODULES, "_anchor.mjs")).href;

// Replica exatamente hookPackages() do host.mjs:1287-1309 para resolver @earendil-works/*
// a partir do runtime real Pi 1.8 sem adicionar dependências ao pi-package.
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

// Replica exatamente isProvider() de host.mjs:1253-1258
function isProvider(provider) {
  return (
    typeof provider?.id === "string" &&
    typeof provider.name === "string" &&
    Boolean(provider.auth?.apiKey || provider.auth?.oauth) &&
    typeof provider.getModels === "function"
  );
}

// Replica exatamente loadPackage() (host.mjs:1261-1281) + validações de loadPackages() (host.mjs:1150-1161)
async function loadBuzzPackage(root) {
  ensureHostPackageHooks();
  const manifest = JSON.parse(await readFile(join(root, "package.json"), "utf8"));
  const entries = manifest.pi?.durable ?? [];
  if (!Array.isArray(entries)) {
    throw new Error("package.json: pi.durable must be a list of file paths");
  }
  const providers = [];
  for (const entry of entries) {
    if (typeof entry !== "string") {
      throw new Error("package.json: pi.durable entries must be strings");
    }
    const mod = await import(pathToFileURL(join(root, entry)).href);
    const setup = mod.default;
    if (typeof setup !== "function") {
      throw new Error(`${entry} has no default export`);
    }
    const result = (await setup()) ?? {};
    const added = result.providers ?? [];
    if (!Array.isArray(added) || !added.every(isProvider)) {
      throw new Error(`${entry}: providers must be a list of Pi providers`);
    }
    const empty = added.find((p) => !p.getModels().length);
    if (empty) {
      throw new Error(`Provider ${empty.id} lists no models, and Buzz doesn't fetch a provider's models`);
    }
    providers.push(...added);
  }
  return { manifest, providers };
}

async function withTempPackageDir(catalogContent, fn) {
  const base = await mkdtemp(join(tmpdir(), "nexusmind-t176-"));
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

test("T176.1: catálogo realista com todas as famílias carrega no runtime real Pi 1.8 e passa isProvider + getModels", async () => {
  const fixture = JSON.parse(await readFile(FIXTURE_PATH, "utf8"));

  await withTempPackageDir(fixture, async (pkgDir) => {
    const { manifest, providers } = await loadBuzzPackage(pkgDir);
    assert.equal(manifest.name, "@nexusmind/pi-provider");
    assert.equal(manifest.type, "module");
    assert.deepEqual(manifest.pi, { durable: ["./durable.mjs"] });
    assert.equal(manifest.dependencies, undefined, "pi-package não deve declarar dependencies próprias");

    assert.equal(providers.length, fixture.providers.length);

    const { createModels, getSupportedThinkingLevels } = await import("@earendil-works/pi-ai");
    const collection = createModels();

    for (const expected of fixture.providers) {
      const prov = providers.find((p) => p.id === expected.id);
      assert.ok(prov, `Provedor ${expected.id} deveria existir`);
      assert.equal(isProvider(prov), true);
      assert.equal(prov.name, expected.name);
      assert.equal(prov.baseUrl, expected.baseUrl);
      assert.ok(prov.auth?.apiKey, `${expected.id} deve declarar auth.apiKey`);

      const models = prov.getModels();
      assert.equal(models.length, expected.models.length);
      assert.deepEqual(
        models.map((m) => m.id),
        expected.models.map((m) => m.id)
      );

      for (const m of models) {
        assert.equal(m.api, expected.api);
        assert.equal(m.provider, expected.id);
        assert.equal(m.baseUrl, expected.baseUrl);
        assert.equal("tier" in m, false, "Campos desconhecidos do catálogo (tier) devem ser ignorados");
        assert.ok(m.compat && typeof m.compat === "object");
      }

      collection.setProvider(prov);
    }

    // Verifica thinkingLevels -> thinkingLevelMap via getSupportedThinkingLevels real do Pi 1.8
    const sonnet = collection.getModel("nexusmind_anthropic", "claude-sonnet-4-6");
    assert.ok(sonnet);
    assert.deepEqual(getSupportedThinkingLevels(sonnet), ["off", "low", "medium", "high"]);
    assert.equal(sonnet.compat?.supportsMessageThreads, false);

    const gpt54 = collection.getModel("nexusmind_openai", "gpt-5.4");
    assert.ok(gpt54);
    assert.deepEqual(getSupportedThinkingLevels(gpt54), ["off", "low", "medium", "high", "xhigh"]);
    assert.equal(gpt54.compat?.supportsStore, false);
    assert.equal(gpt54.compat?.supportsDeveloperRole, false);

    const responsesModel = collection.getModel("nexusmind_responses", "gpt-5.4");
    assert.ok(responsesModel);
    assert.equal(responsesModel.api, "openai-responses");
    assert.equal(responsesModel.compat?.supportsLongCacheRetention, false);

    const opus = collection.getModel("nexusmind_anthropic", "claude-opus-4-6");
    assert.ok(opus);
    assert.deepEqual(getSupportedThinkingLevels(opus), ["off", "low", "medium", "high", "max"]);

    const haiku = collection.getModel("nexusmind_anthropic", "claude-haiku-4-5-20251001");
    assert.ok(haiku);
    assert.deepEqual(getSupportedThinkingLevels(haiku), ["off"]);
  });
});

test("T176.2: catalog.json ausente retorna providers=[] sem lançar erro e emite aviso claro", async () => {
  const warnings = [];
  const origWarn = console.warn;
  console.warn = (...args) => warnings.push(args.join(" "));
  try {
    await withTempPackageDir(null, async (pkgDir) => {
      const { providers } = await loadBuzzPackage(pkgDir);
      assert.deepEqual(providers, []);
    });
  } finally {
    console.warn = origWarn;
  }
  assert.equal(warnings.length, 1);
  assert.match(warnings[0], /catalog\.json not found/i);
});

test("T176.3: provedor com models=[] falha explicitamente citando o id do provedor", async () => {
  const invalidCatalog = {
    version: 1,
    generatedAt: "2026-12-09T14:00:00.000Z",
    source: "test",
    providers: [
      {
        id: "nexusmind_empty_group",
        name: "NexusMind Empty",
        api: "openai-completions",
        baseUrl: "https://api.nexusmind.digital/v1",
        models: [],
      },
    ],
  };

  await withTempPackageDir(invalidCatalog, async (pkgDir) => {
    await assert.rejects(
      () => loadBuzzPackage(pkgDir),
      (err) => {
        assert.ok(err instanceof Error);
        assert.match(err.message, /nexusmind_empty_group/);
        return true;
      }
    );
  });
});

test("T176.4: campo obrigatório ausente em provedor ou modelo lança Error citando o id do provedor", async () => {
  const missingBaseUrl = {
    version: 1,
    providers: [
      {
        id: "nexusmind_sem_url",
        name: "Sem URL",
        api: "openai-completions",
        models: [{ id: "m1", name: "M1", contextWindow: 128000, maxTokens: 8192 }],
      },
    ],
  };

  await withTempPackageDir(missingBaseUrl, async (pkgDir) => {
    await assert.rejects(() => loadBuzzPackage(pkgDir), /nexusmind_sem_url/);
  });

  const missingContextWindow = {
    version: 1,
    providers: [
      {
        id: "nexusmind_sem_ctx",
        name: "Sem Contexto",
        api: "anthropic-messages",
        baseUrl: "https://api.nexusmind.digital",
        models: [{ id: "claude-sonnet-4-6", name: "Sonnet", maxTokens: 8192 }],
      },
    ],
  };

  await withTempPackageDir(missingContextWindow, async (pkgDir) => {
    await assert.rejects(() => loadBuzzPackage(pkgDir), /nexusmind_sem_ctx/);
  });

  const unsupportedApi = {
    version: 1,
    providers: [
      {
        id: "nexusmind_api_invalida",
        name: "API Invalida",
        api: "openai-compatible",
        baseUrl: "https://api.nexusmind.digital/v1",
        models: [{ id: "m1", name: "M1", contextWindow: 128000, maxTokens: 8192 }],
      },
    ],
  };

  await withTempPackageDir(unsupportedApi, async (pkgDir) => {
    await assert.rejects(() => loadBuzzPackage(pkgDir), /nexusmind_api_invalida/);
  });
});

test("T176.5: zero segredos carregados em memória a partir do catalog.json", async () => {
  const sentinelSecret = "sk-nexusmind-never-read-from-catalog-999999";
  const catalogWithLeakedKeys = {
    version: 1,
    providers: [
      {
        id: "nexusmind_anthropic",
        name: "NexusMind Anthropic",
        api: "anthropic-messages",
        baseUrl: "https://api.nexusmind.digital",
        apiKey: sentinelSecret,
        key: sentinelSecret,
        models: [
          {
            id: "claude-sonnet-4-6",
            name: "Claude Sonnet 4.6",
            contextWindow: 200000,
            maxTokens: 64000,
            apiKey: sentinelSecret,
          },
        ],
      },
    ],
  };

  await withTempPackageDir(catalogWithLeakedKeys, async (pkgDir) => {
    const { providers } = await loadBuzzPackage(pkgDir);
    assert.equal(providers.length, 1);
    const prov = providers[0];
    const serialized = JSON.stringify({
      id: prov.id,
      name: prov.name,
      baseUrl: prov.baseUrl,
      headers: prov.headers ?? null,
      models: prov.getModels(),
    });
    assert.equal(serialized.includes(sentinelSecret), false, "Nenhum segredo do catálogo pode vazar para memória");

    const { createModels } = await import("@earendil-works/pi-ai");
    const models = createModels();
    models.setProvider(prov);
    const resolved = await models.getAuth(prov.id, {
      env: { NEXUSMIND_ANTHROPIC_API_KEY: "", NEXUSMIND_API_KEY: "" },
    });
    assert.equal(resolved, undefined, "Sem auth.json nem env var, provedor deve ficar não configurado");
  });
});
