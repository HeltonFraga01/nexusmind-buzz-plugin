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
const GATEWAY_BASE = "https://gateway.example.test";

const PI_HOST_NODE_MODULES =
  process.env.PI_HOST_NODE_MODULES ||
  "/Users/heltonfraga/.buzz/PLANS/pi-auditoria/pi-host-1.8/node_modules";

const PI_HOST_ANCHOR = pathToFileURL(join(PI_HOST_NODE_MODULES, "_anchor.mjs")).href;

const ALL_AGENT_ENV_VARS = [
  "BUZZ_AGENT_SLUG",
  "BUZZ_AGENT_ID",
  "BUZZ_AGENT",
  "NEXUSMIND_AGENT_SLUG",
  "NEXUSMIND_AGENT",
  "ORGFY_AGENT",
];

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

async function withAgentEnv(overrides, fn) {
  const saved = {};
  for (const key of ALL_AGENT_ENV_VARS) {
    saved[key] = process.env[key];
    delete process.env[key];
  }
  for (const [key, val] of Object.entries(overrides || {})) {
    if (val === undefined || val === null) {
      delete process.env[key];
    } else {
      process.env[key] = String(val);
    }
  }
  try {
    return await fn();
  } finally {
    for (const key of ALL_AGENT_ENV_VARS) {
      if (saved[key] === undefined) delete process.env[key];
      else process.env[key] = saved[key];
    }
  }
}

async function withTempPackageDir(catalogContent, fn) {
  const base = await mkdtemp(join(tmpdir(), "nexusmind-t211-"));
  const pkgDir = join(base, "pi-package");
  const prevPiDir = process.env.PI_CODING_AGENT_DIR;
  process.env.PI_CODING_AGENT_DIR = join(base, "pi-agent");
  try {
    await cp(PI_PACKAGE_SRC, pkgDir, { recursive: true });
    await writeFile(
      join(pkgDir, "catalog.json"),
      typeof catalogContent === "string" ? catalogContent : JSON.stringify(catalogContent, null, 2),
      "utf8"
    );
    return await fn(pkgDir, base);
  } finally {
    if (prevPiDir === undefined) delete process.env.PI_CODING_AGENT_DIR;
    else process.env.PI_CODING_AGENT_DIR = prevPiDir;
    await rm(base, { recursive: true, force: true });
  }
}

let importCounter = 0;
async function loadDurableModule(pkgDir) {
  ensureHostPackageHooks();
  const manifest = JSON.parse(await readFile(join(pkgDir, "package.json"), "utf8"));
  const entry = manifest.pi.durable[0];
  const url = `${pathToFileURL(join(pkgDir, entry)).href}?t211=${++importCounter}`;
  const mod = await import(url);
  const result = (await mod.default()) ?? {};
  return { mod, providers: result.providers ?? [] };
}

function normalizeHeaders(rawHeaders) {
  const out = {};
  if (!rawHeaders) return out;
  if (typeof rawHeaders.forEach === "function") {
    rawHeaders.forEach((val, key) => {
      out[String(key).toLowerCase()] = String(val);
    });
    return out;
  }
  if (Array.isArray(rawHeaders)) {
    for (const [key, val] of rawHeaders) {
      out[String(key).toLowerCase()] = String(val);
    }
    return out;
  }
  for (const [key, val] of Object.entries(rawHeaders)) {
    if (val !== undefined && val !== null) {
      out[String(key).toLowerCase()] = String(val);
    }
  }
  return out;
}

async function captureRequestForModel(collection, model, fakeCred) {
  const captured = [];
  const origFetch = globalThis.fetch;
  globalThis.fetch = async (input, init) => {
    const url = typeof input === "string" ? input : input instanceof URL ? input.href : input?.url;
    const headersFromRequest =
      typeof Request !== "undefined" && input instanceof Request ? normalizeHeaders(input.headers) : {};
    const headersFromInit = normalizeHeaders(init?.headers);
    captured.push({
      url: String(url),
      headers: { ...headersFromRequest, ...headersFromInit },
    });
    return new Response(
      JSON.stringify({ error: { message: "offline-t211-intercept" } }),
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

const MULTI_API_CATALOG = {
  version: "1.1",
  generatedAt: "2026-12-09T20:50:00.000Z",
  source: "t211-test",
  providers: [
    {
      id: "nexusmind_anthropic",
      name: "NexusMind Anthropic",
      api: "anthropic-messages",
      baseUrl: GATEWAY_BASE,
      models: [
        {
          id: "claude-sonnet-4-6",
          name: "Claude Sonnet 4.6",
          type: "chat",
          contextWindow: 200000,
          maxTokens: 64000,
        },
      ],
    },
    {
      id: "nexusmind_openai_chat",
      name: "NexusMind OpenAI Chat",
      api: "openai-completions",
      baseUrl: `${GATEWAY_BASE}/v1`,
      models: [
        {
          id: "gpt-5.4",
          name: "GPT-5.4",
          type: "chat",
          contextWindow: 128000,
          maxTokens: 16384,
        },
      ],
    },
    {
      id: "nexusmind_openai_resp",
      name: "NexusMind OpenAI Responses",
      api: "openai-responses",
      baseUrl: `${GATEWAY_BASE}/v1`,
      models: [
        {
          id: "gpt-5.4-codex",
          name: "GPT-5.4 Codex",
          type: "chat",
          contextWindow: 200000,
          maxTokens: 32768,
        },
      ],
    },
    {
      id: "nexusmind_gemini",
      name: "NexusMind Gemini",
      api: "google-generative-ai",
      baseUrl: `${GATEWAY_BASE}/v1beta`,
      models: [
        {
          id: "gemini-2.5-pro",
          name: "Gemini 2.5 Pro",
          type: "chat",
          contextWindow: 1048576,
          maxTokens: 65536,
        },
      ],
    },
  ],
};

test("T211.1: sanitização de slug e buildAgentSessionId têm paridade com local_router.py", async () => {
  await withTempPackageDir(MULTI_API_CATALOG, async (pkgDir) => {
    const { mod } = await loadDurableModule(pkgDir);

    assert.equal(mod.sanitizeAgentSlug("OrgFy Teo"), "orgfy-teo");
    assert.equal(mod.sanitizeAgentSlug("  buzz-agent:OrgFy/Iris:VIP  "), "orgfy-iris-vip");
    assert.equal(mod.sanitizeAgentSlug("sol\x00\x1f_pesquisa"), "sol_pesquisa");
    assert.equal(mod.sanitizeAgentSlug("   ---...___   "), "");
    assert.equal(mod.sanitizeAgentSlug(null), "");
    assert.equal(mod.sanitizeAgentSlug("a".repeat(80)).length, 64);

    assert.equal(mod.buildAgentSessionId("OrgFy Teo"), "buzz-agent:orgfy-teo");
    assert.equal(mod.buildAgentSessionId("buzz-agent:orgfy-iris"), "buzz-agent:orgfy-iris");
    assert.equal(mod.buildAgentSessionId(""), "");

    assert.equal(
      mod.resolveAgentSlugFromEnv({
        ORGFY_AGENT: "fallback-orgfy",
        BUZZ_AGENT: "fallback-buzz",
        BUZZ_AGENT_SLUG: "primary-slug",
      }),
      "primary-slug"
    );
    assert.equal(
      mod.resolveAgentSlugFromEnv({
        ORGFY_AGENT: "orgfy-bento",
      }),
      "orgfy-bento"
    );
    assert.equal(mod.resolveAgentSlugFromEnv({}), "");
  });
});

test("T211.2: requisição Pi com BUZZ_AGENT_SLUG no ambiente leva session_id=buzz-agent:<slug> nas 4 APIs", async () => {
  await withTempPackageDir(MULTI_API_CATALOG, async (pkgDir) => {
    await withAgentEnv({ BUZZ_AGENT_SLUG: "OrgFy Teo" }, async () => {
      const { providers } = await loadDurableModule(pkgDir);
      assert.equal(providers.length, 4);

      const { createModels } = await import("@earendil-works/pi-ai");
      const collection = createModels();
      for (const prov of providers) {
        assert.equal(prov.headers?.session_id, "buzz-agent:orgfy-teo");
        collection.setProvider(prov);
      }

      const targets = [
        ["nexusmind_anthropic", "claude-sonnet-4-6"],
        ["nexusmind_openai_chat", "gpt-5.4"],
        ["nexusmind_openai_resp", "gpt-5.4-codex"],
        ["nexusmind_gemini", "gemini-2.5-pro"],
      ];

      for (const [providerId, modelId] of targets) {
        const model = collection.getModel(providerId, modelId);
        assert.ok(model, `Modelo ${providerId}/${modelId} deveria existir`);
        assert.equal(model.headers?.session_id, "buzz-agent:orgfy-teo");

        const reqs = await captureRequestForModel(collection, model, "fake-t211-key");
        assert.ok(reqs.length >= 1, `Adaptador ${model.api} deveria emitir requisição HTTP`);
        assert.equal(
          reqs[0].headers["session_id"],
          "buzz-agent:orgfy-teo",
          `Requisição ${model.api} deveria carregar session_id=buzz-agent:orgfy-teo (headers: ${JSON.stringify(reqs[0].headers)})`
        );
      }
    });
  });
});

test("T211.3: sem slug no ambiente, requisição Pi segue sem marca session_id e sem quebrar", async () => {
  await withTempPackageDir(MULTI_API_CATALOG, async (pkgDir) => {
    await withAgentEnv({}, async () => {
      const { providers } = await loadDurableModule(pkgDir);
      assert.equal(providers.length, 4);

      const { createModels } = await import("@earendil-works/pi-ai");
      const collection = createModels();
      for (const prov of providers) {
        assert.equal(prov.headers, undefined);
        collection.setProvider(prov);
      }

      const model = collection.getModel("nexusmind_anthropic", "claude-sonnet-4-6");
      assert.ok(model);
      assert.equal(model.headers, undefined);

      const reqs = await captureRequestForModel(collection, model, "fake-t211-key");
      assert.ok(reqs.length >= 1, "Requisição sem slug deve ser emitida normalmente");
      assert.equal(reqs[0].headers["session_id"], undefined);
    });
  });
});

test("T211.4: preserva headers do catálogo ao mesclar session_id e respeita buzz-agent:* explícito", async () => {
  const catalogWithHeaders = {
    version: "1.1",
    providers: [
      {
        id: "nexusmind_custom",
        name: "NexusMind Custom",
        api: "openai-completions",
        baseUrl: `${GATEWAY_BASE}/v1`,
        headers: { "X-NexusMind-Group": "openai-saldo" },
        models: [
          {
            id: "gpt-5.4",
            name: "GPT-5.4",
            type: "chat",
            contextWindow: 128000,
            maxTokens: 16384,
            headers: { "X-Model-Hint": "default" },
          },
          {
            id: "gpt-5.4-vip",
            name: "GPT-5.4 VIP",
            type: "chat",
            contextWindow: 128000,
            maxTokens: 16384,
            headers: { session_id: "buzz-agent:vip-iris" },
          },
        ],
      },
    ],
  };

  await withTempPackageDir(catalogWithHeaders, async (pkgDir) => {
    await withAgentEnv({ BUZZ_AGENT_ID: "orgfy-sol" }, async () => {
      const { providers } = await loadDurableModule(pkgDir);
      const prov = providers[0];
      assert.deepEqual(prov.headers, {
        "X-NexusMind-Group": "openai-saldo",
        session_id: "buzz-agent:orgfy-sol",
      });

      const { createModels } = await import("@earendil-works/pi-ai");
      const collection = createModels();
      collection.setProvider(prov);

      const normalModel = collection.getModel("nexusmind_custom", "gpt-5.4");
      assert.deepEqual(normalModel.headers, {
        "X-Model-Hint": "default",
        session_id: "buzz-agent:orgfy-sol",
      });
      const reqNormal = await captureRequestForModel(collection, normalModel, "fake-t211-key");
      assert.equal(reqNormal[0].headers["x-model-hint"], "default");
      assert.equal(reqNormal[0].headers["session_id"], "buzz-agent:orgfy-sol");

      const vipModel = collection.getModel("nexusmind_custom", "gpt-5.4-vip");
      assert.deepEqual(vipModel.headers, {
        session_id: "buzz-agent:vip-iris",
      });
      const reqVip = await captureRequestForModel(collection, vipModel, "fake-t211-key");
      assert.equal(reqVip[0].headers["session_id"], "buzz-agent:vip-iris");
    });
  });
});
